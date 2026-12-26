/* =====================================================================================================================
 * js/objetos/od-robos-programas.js — [260ª rodada, 20/10/2026] PROGRAMAS PARA OS ROBÔS + APP "ROBÔS" NO PC E NO CELULAR
 *
 * Pedido: "Sobre os robôs, deve ser possível definir programas para eles. Por exemplo, para os robôs de limpeza, deve ter um app no
 * sistema de simulação de pc/celular para ver o que ele está fazendo, programar seu trajeto. Para outros robôs, poder programar que
 * devem 'pegar as cadeiras caídas de uma sala e arrumá-las' ou 'arrumar a sala' ou 'faça todos os PCs funcionarem'. Podendo dizer se
 * é da sala ou do prédio ou alguma outra região."
 *
 * PROGRAMA (gravado no objeto: obj.programa = { tarefas: [...], modoLimpeza, trajeto: [{x,y}], base: {x,y} }):
 *   cada tarefa = { tipo, escopo: { tipo: 'sala'|'andar'|'predio'|'raio'|'mapa', comodoId?, raio? }, repetir: 'uma'|'sempre'|'intervalo', intervaloMin }
 *   TIPOS DE TAREFA
 *     limpar   — cobre a área do escopo célula a célula (grade de 35 cm dentro dos cômodos, desviando dos móveis no chão), no modo
 *                escolhido: zigue-zague (boustrofédon), espiral de fora para dentro, perímetro + zigue-zague, ou o TRAJETO desenhado no app;
 *     cadeiras — pega as cadeiras caídas (obj.tombado, física od-fisica.js) e as levanta (Interacao.levantarCadeira);
 *     arrumar  — levanta as caídas, recoloca cada cadeira na borda da mesa mais perto (de frente para ela, alinhada) e fecha portas e
 *                gavetas de móveis que ficaram abertas;
 *     pcs      — vai a cada computador do escopo e faz o diagnóstico (PCSim.checkSystemFunctionality): liga a chave I/O da fonte, fecha a
 *                tampa, liga o PC, reinicia o que travou / superaqueceu / deu erro de POST e confere de novo — o que precisa de peça
 *                (fonte, memória, cabo solto, sem tomada…) fica no relatório;
 *     ir / base — vai a um ponto / volta à base (estação de recarga 'casa-robo' mais perto, ou o ponto onde estava ao receber o programa).
 *   ESCOPO: a sala (cômodo) onde o robô está ou uma escolhida, o andar, o prédio (todos os cômodos de todos os andares — troca de andar
 *   "pelo elevador"), um raio em metros, ou o mapa inteiro.
 *   Rotas pelo A* de 30 cm do robô operário (paredes com vãos de porta e móveis como obstáculos); bateria (recarrega na base abaixo de 15 %).
 *
 * COMANDO EM TEXTO: "arrume a sala", "pegue as cadeiras caídas do prédio", "faça todos os PCs funcionarem no andar", "limpe a sala em
 * espiral", "volte para a base" → tarefa + escopo.
 *
 * APP "🤖 Robôs": no PC (OSComum, todos os sistemas), no celular (PhoneOS — vem instalado nos celulares novos; nos outros, pela Loja) e
 * numa janela flutuante (E perto de um robô no 3D). Lista os robôs com estado, bateria e tarefa; mapa ao vivo do escopo (cômodos, móveis,
 * células já limpas, rota, alvo), desenho do trajeto de limpeza com cliques, montagem do programa e caixa de comando.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TIPOS = new Set(['robo', 'robo-limpeza', 'robo-copa', 'robo-recepcionista']);
  const V3 = () => window.View3D, MV = () => window.MapView, eng = () => (window.View3D && View3D._engine) || null;
  const mapa = () => (V3() && V3()._engine && V3()._map) || (MV() && MV()._map) || null;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const toast = (t, ms) => { try { if (window.Utils && Utils.toast) Utils.toast(t, ms || 2400); } catch (e) { /* ignora */ } };
  const andarDe = (o) => (window.Mapping && Mapping.andarEfetivo ? Mapping.andarEfetivo(o) : (o && o.piso) || 0);
  const ehCadeira = (o) => /^(cadeira|poltrona|banqueta)/.test(o.tipo || '');
  const ehMesa = (o) => /^(mesa|escrivaninha|bancada)/.test(o.tipo || '');
  const ehPC = (o) => !!(window.PCSim && PCSim.classeDe && /^(desktop|notebook)$/.test(PCSim.classeDe(o.tipo) || ''));
  const TAREFAS = { limpar: '🧹 Limpar', cadeiras: '🪑 Levantar cadeiras caídas', arrumar: '🧺 Arrumar (cadeiras, portas e gavetas)', pcs: '💻 Fazer os PCs funcionarem', ir: '📍 Ir até um ponto', base: '🏠 Voltar à base' };
  const ESCOPOS = { sala: 'na sala', andar: 'no andar', predio: 'no prédio', raio: 'num raio', mapa: 'no mapa todo' };
  const MODOS = { zigue: 'Zigue-zague', espiral: 'Espiral (de fora para dentro)', perimetro: 'Perímetro + zigue-zague', trajeto: 'Trajeto desenhado' };
  const S = { rt: new Map(), vel: 1, sel: null, desenhar: false };
  const EXT_ROBOS = { planejar: {}, app: [] };   /* [361ª, lote H] extensões */

  // ─────────────────────────── geometria / cômodos ───────────────────────────
  function pip(x, z, pts) { let d = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j], ax = a[0] != null ? a[0] : a.x, az = a[1] != null ? a[1] : a.y, bx = b[0] != null ? b[0] : b.x, bz = b[1] != null ? b[1] : b.y; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) d = !d; } return d; }
  const P2 = (p) => (Array.isArray(p) ? { x: p[0], z: p[1] } : { x: p.x, z: p.y != null ? p.y : p.z });
  function comodos(m) { try { if (window.HVACSystem && HVACSystem.comodos) return HVACSystem.comodos(m) || []; } catch (e) { /* ignora */ } return (m.eletrica && m.eletrica.comodos) || []; }
  function comodoEm(m, x, z, andar) { return comodos(m).find((c) => (c.piso || 0) === andar && c.pontos && c.pontos.length > 2 && pip(x, z, c.pontos)) || null; }
  const nomeComodo = (c) => (c ? (c.rotulo || c.nome || 'Cômodo') : '—');
  /** Polígonos (e/ou círculo) que formam a área de um escopo para o robô. */
  function areas(m, o, esc_) {
    const e = esc_ || { tipo: 'sala' }, an = andarDe(o);
    if (e.tipo === 'sala') { const c = (e.comodoId && comodos(m).find((k) => k.id === e.comodoId)) || comodoEm(m, o.x, o.y, an); return c ? [{ pts: c.pontos.map(P2), andar: c.piso || 0, nome: nomeComodo(c) }] : [{ circ: { x: o.x, z: o.y, r: 4 }, andar: an, nome: 'arredores (4 m — sem cômodo)' }]; }
    if (e.tipo === 'andar') { const cs = comodos(m).filter((c) => (c.piso || 0) === an); return cs.length ? cs.map((c) => ({ pts: c.pontos.map(P2), andar: an, nome: nomeComodo(c) })) : [{ circ: { x: o.x, z: o.y, r: 15 }, andar: an, nome: 'andar (15 m)' }]; }
    if (e.tipo === 'predio') { const cs = comodos(m); return cs.length ? cs.map((c) => ({ pts: c.pontos.map(P2), andar: c.piso || 0, nome: nomeComodo(c) })) : [{ circ: { x: o.x, z: o.y, r: 25 }, andar: an, nome: 'prédio (25 m)' }]; }
    if (e.tipo === 'raio') return [{ circ: { x: o.x, z: o.y, r: cl(+e.raio || 8, 1, 200) }, andar: an, nome: 'raio de ' + (+e.raio || 8) + ' m' }];
    return [{ circ: { x: o.x, z: o.y, r: 1e6 }, andar: null, nome: 'mapa todo' }];
  }
  function dentro(A, x, z, andar) { return A.some((a) => (a.andar == null || andar === a.andar) && (a.pts ? pip(x, z, a.pts.map((p) => [p.x, p.z])) : Math.hypot(x - a.circ.x, z - a.circ.z) <= a.circ.r)); }
  function objetosNoEscopo(m, o, esc_, filtro) { const A = areas(m, o, esc_); return (m.objects || []).filter((q) => q !== o && filtro(q) && dentro(A, q.x, q.y, andarDe(q))); }
  function descreverEscopo(m, o, e) { if (!e) return 'na sala'; if (e.tipo === 'sala') { const c = e.comodoId ? comodos(m).find((k) => k.id === e.comodoId) : comodoEm(m, o.x, o.y, andarDe(o)); return 'na sala ' + (c ? '"' + nomeComodo(c) + '"' : '(onde o robô estiver)'); } if (e.tipo === 'raio') return 'num raio de ' + (+e.raio || 8) + ' m'; return ESCOPOS[e.tipo] || ''; }

  // ─────────────────────────── células de limpeza ───────────────────────────
  const CEL = 0.35;
  function obstaculo(q) { return (+q.elevacao || 0) < 0.12 && (+q.altura || 0) > 0.15 && !ehMesa(q) && !TIPOS.has(q.tipo) && !/robo|piso|tapete|tijolo|telha|laje|pintura|vaga|forro|parede|janela|porta|casa-robo|via-|calcada/.test(q.tipo || ''); }
  function celulasLimpeza(m, o, esc_, modo) {
    const A = areas(m, o, esc_), an = andarDe(o), out = [];
    A.forEach((a, ai) => {
      if (a.andar != null && a.andar !== an && esc_ && esc_.tipo !== 'predio') return;
      let x0, x1, z0, z1; if (a.pts) { x0 = Math.min(...a.pts.map((p) => p.x)); x1 = Math.max(...a.pts.map((p) => p.x)); z0 = Math.min(...a.pts.map((p) => p.z)); z1 = Math.max(...a.pts.map((p) => p.z)); } else { const r = Math.min(a.circ.r, 30); x0 = a.circ.x - r; x1 = a.circ.x + r; z0 = a.circ.z - r; z1 = a.circ.z + r; }
      const obs = (m.objects || []).filter((q) => andarDe(q) === (a.andar == null ? an : a.andar) && obstaculo(q) && q.x > x0 - 3 && q.x < x1 + 3 && q.y > z0 - 3 && q.y < z1 + 3);
      const bloq = (x, z) => obs.some((q) => { const W = (+q.largura || 0.5) / 2 + 0.12, D = (+q.profundidade || 0.5) / 2 + 0.12, c = Math.cos(q.angulo || 0), s = Math.sin(q.angulo || 0), dx = x - q.x, dz = z - q.y; return Math.abs(dx * c + dz * s) < W && Math.abs(-dx * s + dz * c) < D; });
      const naBorda = (x, z) => { if (!a.pts) return false; for (let i = 0, j = a.pts.length - 1; i < a.pts.length; j = i++) { const p = a.pts[i], q = a.pts[j], dx = q.x - p.x, dz = q.z - p.z, L2 = dx * dx + dz * dz || 1, t = cl(((x - p.x) * dx + (z - p.z) * dz) / L2, 0, 1); if (Math.hypot(x - p.x - t * dx, z - p.z - t * dz) < 0.2) return true; } return false; };
      for (let k = 0, z = z0 + CEL / 2; z < z1; k++, z += CEL) for (let i = 0, x = x0 + CEL / 2; x < x1; i++, x += CEL) {
        if (a.pts ? !pip(x, z, a.pts.map((p) => [p.x, p.z])) : Math.hypot(x - a.circ.x, z - a.circ.z) > a.circ.r) continue;
        if (naBorda(x, z) || bloq(x, z)) continue;
        out.push({ x, z, i, k, a: ai, andar: a.andar == null ? an : a.andar });
      }
    });
    if (!out.length) return out;
    const cx = out.reduce((s, c) => s + c.x, 0) / out.length, cz = out.reduce((s, c) => s + c.z, 0) / out.length;
    const zigue = (l) => l.sort((p, q) => (p.andar - q.andar) || (p.a - q.a) || (p.k - q.k) || ((p.k % 2 ? -1 : 1) * (p.i - q.i)));
    if (modo === 'espiral') { const anel = (c) => Math.max(Math.abs(c.x - cx), Math.abs(c.z - cz)); return out.sort((p, q) => (p.andar - q.andar) || (Math.round((anel(q) - anel(p)) / CEL)) || (Math.atan2(p.z - cz, p.x - cx) - Math.atan2(q.z - cz, q.x - cx))); }
    if (modo === 'perimetro') { const borda = out.filter((c) => !out.some((d) => d !== c && false) && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([di, dk]) => !out.some((d) => d.a === c.a && d.i === c.i + di && d.k === c.k + dk))); const sb = new Set(borda); borda.sort((p, q) => (p.a - q.a) || (Math.atan2(p.z - cz, p.x - cx) - Math.atan2(q.z - cz, q.x - cx))); return borda.concat(zigue(out.filter((c) => !sb.has(c)))); }
    return zigue(out);
  }

  // ─────────────────────────── runtime de cada robô ───────────────────────────
  function rtDe(o) { let r = S.rt.get(o.id); if (!r || r.o !== o) { const ant = r; r = { o, fila: [], acoes: [], tarefa: null, status: 'Parado — aguardando programa', prog: 0, log: [], caminho: null, cobertos: new Set(), celulas: [], bateria: ant ? ant.bateria : 100, pausado: false, carregando: null, relatorio: ant ? ant.relatorio : [] }; S.rt.set(o.id, r); } return r; }
  function registrar(r, txt) { const h = window.TimeManager && TimeManager.hora ? TimeManager.hora() : new Date().getHours() + new Date().getMinutes() / 60; r.log.push((String(Math.floor(h) % 24).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0')) + ' ' + txt); if (r.log.length > 60) r.log.shift(); }
  function programaDe(o) { return Object.assign({ tarefas: [], modoLimpeza: 'zigue', trajeto: [] }, o.programa || {}); }
  function gravarPrograma(o, patch) {
    const p = Object.assign(programaDe(o), patch);
    try { if (window.InfraTipos && InfraTipos.paraTodos) InfraTipos.paraTodos(o.id, (x) => { x.programa = JSON.parse(JSON.stringify(p)); }); else o.programa = p; } catch (e) { o.programa = p; }
    if (o.programa !== p && !o.programa) o.programa = p;
    try { if (window.InfraTipos && InfraTipos.salvar) InfraTipos.salvar(null, { simulacao: true }); } catch (e) { /* ignora */ }
    return p;
  }
  function gravarPos(o) { try { if (window.InfraTipos && InfraTipos.paraTodos) InfraTipos.paraTodos(o.id, (x) => { if (x !== o) { x.x = o.x; x.y = o.y; x.angulo = o.angulo; x.piso = o.piso; } }); } catch (e) { /* ignora */ } clearTimeout(gravarPos._t); gravarPos._t = setTimeout(() => { try { InfraTipos.salvar(null, { simulacao: true }); } catch (e) { /* ignora */ } }, 1500); }
  function baseDe(m, o) {
    const p = programaDe(o); if (p.base) return { x: p.base.x, z: p.base.y, andar: p.base.andar != null ? p.base.andar : andarDe(o) };
    const cs = (m.objects || []).filter((q) => q.tipo === 'casa-robo' && andarDe(q) === andarDe(o)).sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y))[0];
    return cs ? { x: cs.x, z: cs.y, andar: andarDe(cs), casa: cs } : { x: o.x, z: o.y, andar: andarDe(o) };
  }

  /** Transforma uma tarefa em ações concretas (calculadas no início dela). */
  function planejar(m, r, t) {
    /* [361ª, lote H] tarefas de outros módulos (limpador, copeiro, sequência de instruções, ir pelo grafo de pontos): EXT.planejar[tipo] devolve
       a lista de ações (ou null para seguir o planejamento daqui) */
    { const EXT = EXT_ROBOS.planejar[t.tipo]; if (EXT) { try { const res = EXT(m, r, t, { registrar, objetosNoEscopo, areas, baseDe, andarDe, descreverEscopo, programaDe }); if (res) return res; } catch (e) { console.warn('[RobosProgramas] ext', e); registrar(r, '⚠️ ' + (e.message || e)); return []; } } }
    const o = r.o, A = [], an0 = andarDe(o), irAte = (q, perto, rot) => { if (andarDe(q) !== an0 || A.some((a) => a.elevador)) A.push({ elevador: andarDe(q) }); A.push({ ir: { x: q.x, z: q.y }, perto: perto || 0.7, alvoId: q.id, rot: rot || 'indo até ' + (q.nome || q.tipo) }); };
    if (t.tipo === 'limpar') {
      const p = programaDe(o);
      if (p.modoLimpeza === 'trajeto' && p.trajeto && p.trajeto.length) { r.celulas = p.trajeto.map((q) => ({ x: q.x, z: q.y, andar: an0 })); }
      else r.celulas = celulasLimpeza(m, o, t.escopo, p.modoLimpeza);
      r.cobertos = new Set(); let an = an0;
      r.celulas.forEach((c, i) => { if (c.andar !== an) { A.push({ elevador: c.andar }); an = c.andar; } A.push({ ir: { x: c.x, z: c.z }, perto: 0.06, limpa: i, rot: 'limpando' }); });
      if (!r.celulas.length) registrar(r, '⚠️ Nada para limpar ' + descreverEscopo(m, o, t.escopo) + '.');
    } else if (t.tipo === 'cadeiras' || t.tipo === 'arrumar') {
      const cads = objetosNoEscopo(m, o, t.escopo, ehCadeira), caidas = cads.filter((q) => q.tombado);
      caidas.forEach((q) => { irAte(q, 0.75, 'indo até a cadeira caída'); A.push({ esperar: 1.4, rot: 'levantando a cadeira' }); A.push({ fazer: () => { try { if (window.Interacao && Interacao.levantarCadeira) Interacao.levantarCadeira(q); else delete q.tombado; } catch (e) { delete q.tombado; } registrar(r, '🪑 Levantou ' + (q.nome || 'cadeira')); } }); });
      if (t.tipo === 'arrumar') {
        const mesas = objetosNoEscopo(m, o, t.escopo, ehMesa);
        const ocup = [];   /* lugares já tomados (as cadeiras mais perto da mesa escolhem primeiro) */
        cads.slice().sort((p1, p2) => Math.min(...mesas.map((t) => Math.hypot(p1.x - t.x, p1.y - t.y)), 99) - Math.min(...mesas.map((t) => Math.hypot(p2.x - t.x, p2.y - t.y)), 99)).forEach((q) => { const alvo = lugarNaMesa(q, mesas, ocup); if (!alvo) return; if (Math.hypot(alvo.x - q.x, alvo.z - q.y) < 0.12 && Math.abs(((alvo.ang - (q.angulo || 0) + Math.PI * 3) % (Math.PI * 2)) - Math.PI) < 0.2) return;
          irAte(q, 0.75, 'indo buscar a cadeira'); A.push({ pegar: q.id }); A.push({ ir: { x: alvo.x - alvo.hx * 0.7, z: alvo.z - alvo.hz * 0.7 }, perto: 0.2, rot: 'levando a cadeira para a mesa', ignorar: q.id }); A.push({ soltar: q.id, x: alvo.x, z: alvo.z, ang: alvo.ang }); });
        objetosNoEscopo(m, o, t.escopo, (q) => q.abertos && Object.values(q.abertos).some(Boolean)).forEach((q) => { irAte(q, 0.9, 'indo fechar ' + (q.nome || q.tipo)); A.push({ esperar: 0.8, rot: 'fechando portas e gavetas' }); A.push({ fazer: () => { const ab = {}; Object.keys(q.abertos || {}).forEach((k) => { ab[k] = false; }); try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(q.id, { abertos: ab }); else q.abertos = ab; } catch (e) { q.abertos = ab; } registrar(r, '🚪 Fechou portas/gavetas de ' + (q.nome || q.tipo)); } }); });
      }
      if (!A.length) registrar(r, '✅ Nada para arrumar ' + descreverEscopo(m, o, t.escopo) + '.');
    } else if (t.tipo === 'pcs') {
      const pcs = objetosNoEscopo(m, o, t.escopo, ehPC); r.relatorio = [];
      pcs.forEach((q) => { irAte(q, 0.9, 'indo ao computador ' + (q.nome || q.tipo)); A.push({ esperar: 1.2, rot: 'diagnosticando' }); A.push({ fazer: () => consertarPC(m, r, q, 1) }); A.push({ esperar: 3.5, rot: 'esperando o PC ligar' }); A.push({ fazer: () => consertarPC(m, r, q, 2) }); });
      if (!pcs.length) registrar(r, '⚠️ Nenhum computador ' + descreverEscopo(m, o, t.escopo) + '.');
    } else if (t.tipo === 'ir' && t.ponto) A.push({ ir: { x: t.ponto.x, z: t.ponto.y }, perto: 0.3, rot: 'indo ao ponto' });
    if (t.tipo === 'base' || t.tipo === 'limpar') { const b = baseDe(m, o); if (b.andar !== (A.length ? (A.filter((a) => a.elevador != null).pop() || { elevador: an0 }).elevador : an0)) A.push({ elevador: b.andar }); A.push({ ir: { x: b.x, z: b.z }, perto: 0.25, rot: 'voltando à base' }); }
    return A;
  }
  /** Lugar "arrumado" de uma cadeira: um dos LUGARES da mesa mais perto (até 3,5 m) — cada lado da mesa tem lugares a cada 60 cm —,
   *  o livre mais perto da cadeira (de preferência do lado em que ela já está), virada de frente para a mesa. `ocupados` evita que duas
   *  cadeiras vão para o mesmo lugar. */
  function lugarNaMesa(q, mesas, ocupados) {
    let best = null; mesas.forEach((t) => { const d = Math.hypot(q.x - t.x, q.y - t.y); if (d < 3.5 && (!best || d < best.d)) best = { t, d }; }); if (!best) return null;
    const t = best.t, a = t.angulo || 0, c = Math.cos(a), s = Math.sin(a), W = (+t.largura || 1.2) / 2, D = (+t.profundidade || 0.7) / 2, lugares = [];
    const lado = (comp, fixo, eixo, sinal) => { const n = Math.max(1, Math.floor((comp * 2 - 0.1) / 0.6)); for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 0.6; const lx = eixo === 'x' ? sinal * (fixo + 0.32) : u, lz = eixo === 'x' ? u : sinal * (fixo + 0.32), fx = eixo === 'x' ? -sinal : 0, fz = eixo === 'x' ? 0 : -sinal; lugares.push({ x: t.x + lx * c - lz * s, z: t.y + lx * s + lz * c, hx: fx * c - fz * s, hz: fx * s + fz * c }); } };
    lado(W, D, 'z', 1); lado(W, D, 'z', -1); lado(D, W, 'x', 1); lado(D, W, 'x', -1);
    const livre = lugares.filter((L) => !(ocupados || []).some((o2) => Math.hypot(o2.x - L.x, o2.z - L.z) < 0.45)).sort((p1, p2) => Math.hypot(p1.x - q.x, p1.z - q.y) - Math.hypot(p2.x - q.x, p2.z - q.y));
    const L = livre[0]; if (!L) return null; if (ocupados) ocupados.push(L);
    return { x: L.x, z: L.z, ang: Math.atan2(-L.hx, L.hz), hx: L.hx, hz: L.hz, mesa: t };   /* frente da cadeira (+z local) = (−sen a, cos a) = (hx, hz) → de frente para a mesa */
  }
  /** Diagnóstico e conserto de um PC (passo 1: age; passo 2: confere). */
  function consertarPC(m, r, q, passo) {
    const P = window.PCSim; if (!P) return; const nome = q.nome || q.tipo; let ch = null; try { ch = P.checkSystemFunctionality(m, q); } catch (e) { ch = null; }
    const rt = P.rt && P.rt[q.id], fase = rt && rt.fase, d = q.pc || {};
    if (passo === 1) {
      const feito = [];
      if (d.tampaAberta) { try { P.gravarPC(q.id, { tampaAberta: false }, { rebuild: true }); feito.push('fechou a tampa'); } catch (e) { /* ignora */ } }
      if (d.chavePsu === false) { try { P.gravarPC(q.id, { chavePsu: true }, { rebuild: false }); feito.push('ligou a chave I/O da fonte'); } catch (e) { /* ignora */ } }
      if (/travado|erroPost|semPost|superaquecido|semDisco/.test(fase || '')) { try { P.alternarEnergia(q.id); P.alternarEnergia(q.id); feito.push('desligou e religou (estava ' + fase + ')'); } catch (e) { /* ignora */ } }
      else if (!P.rodando(q)) { try { P.alternarEnergia(q.id); feito.push('apertou o POWER'); } catch (e) { /* ignora */ } }
      try { if (window.RoboAjudante366) RoboAjudante366.consertar(m, r, q, feito); } catch (e) { /* ignora */ }   /* [366ª] o ajudante também liga os cabos e corrige o vídeo */
      registrar(r, '💻 ' + nome + ': ' + (feito.length ? feito.join(', ') : 'já estava ligado'));
      return;
    }
    let ok = false; try { ch = P.checkSystemFunctionality(m, q); ok = !!(ch && ch.podeBootar) && P.rodando(q) && !/travado|erroPost|semPost|superaquecido/.test((P.rt[q.id] || {}).fase || ''); } catch (e) { ok = false; }
    const mot = ch && ch.motivos && ch.motivos.length ? ch.motivos.join(' ') : '';
    r.relatorio.push({ id: q.id, nome, ok, mot }); registrar(r, ok ? '✅ ' + nome + ' funcionando' : '❌ ' + nome + ' não funciona: ' + (mot || 'fase ' + ((P.rt[q.id] || {}).fase || 'desligado')) + ' (precisa de alguém trocar/ligar a peça)');
  }

  // ─────────────────────────── movimento ───────────────────────────
  function rota(m, an, o, x, z, ign) { try { if (window.RobosOperarios && RobosOperarios.rota) { const p = RobosOperarios.rota(m, an, o.x, o.y, x, z, ign); if (p) return p; } } catch (e) { /* ignora */ } return [{ x: o.x, z: o.y }, { x, z }]; }
  /** [363ª, lote I] suavização da rota (Chaikin, 2 passadas): corta os cantos da escada de células do A* sem mexer no começo nem no fim. */
  function suavizar(c) {
    if (!c || c.length < 3) return c; let P = c.map((p) => ({ x: p.x, z: p.z }));
    for (let it = 0; it < 2; it++) { const Q = [P[0]]; for (let i = 0; i < P.length - 1; i++) { const a = P[i], b = P[i + 1]; if (i > 0) Q.push({ x: a.x * 0.75 + b.x * 0.25, z: a.z * 0.75 + b.z * 0.25 }); if (i < P.length - 2) Q.push({ x: a.x * 0.25 + b.x * 0.75, z: a.z * 0.25 + b.z * 0.75 }); } Q.push(P[P.length - 1]); P = Q; }
    return P;
  }
  function passo(m, r, dt) {
    const o = r.o; if (r.pausado) return;
    /* bateria */
    if (r.bateria < 15 && !r.recarregar && r.tarefa && r.tarefa.tipo !== 'base') { r.recarregar = { volta: r.acoes.slice() }; registrar(r, '🔋 Bateria fraca: indo recarregar'); const b = baseDe(m, o); r.acoes = [{ ir: { x: b.x, z: b.z }, perto: 0.25, rot: 'indo recarregar' }, { recarga: true }]; r.caminho = null; }
    const a = r.acoes[0];
    if (!a) { terminarTarefa(m, r); return; }
    if (a.ir) {
      if (!r.caminho && a.caminho) { r.caminho = a.caminho.slice(); r.ci = 0; }   /* [361ª] caminho já calculado (grafo de pontos) */
      if (!r.caminho) { const ign = new Set([o.id]); if (a.alvoId) ign.add(a.alvoId); if (a.ignorar) ign.add(a.ignorar); if (r.carregando) ign.add(r.carregando); r.caminho = a.perto < 0.1 && Math.hypot(a.ir.x - o.x, a.ir.z - o.y) < CEL * 1.6 ? [{ x: o.x, z: o.y }, { x: a.ir.x, z: a.ir.z }] : suavizar(rota(m, andarDe(o), o, a.ir.x, a.ir.z, ign)); r.ci = 1; }
      r.status = (a.rot || 'andando');
      /* [363ª, lote I] "A movimentação do robô não está fluida, acaba por ficar saltando": o passo agora roda a cada quadro (não mais a 10 Hz),
       *  a rota do A* vem suavizada (cantos cortados) e o robô GIRA com velocidade limitada, desacelerando nas curvas e acelerando na saída
       *  (antes a direção trocava de uma vez a cada célula de 30 cm e a malha 3D corria atrás da posição com atraso). */
      const vMax = (o.tipo === 'robo-limpeza' ? 0.35 : 0.75) * (a.vel || 1), angAlvo0 = r.angAlvo != null ? r.angAlvo : (o.angulo || 0); let dAng = Math.atan2(Math.sin(angAlvo0 - (o.angulo || 0)), Math.cos(angAlvo0 - (o.angulo || 0)));
      r.v = Math.min(vMax * Math.max(0.2, Math.cos(Math.min(Math.PI / 2, Math.abs(dAng)))), (r.v || 0) + vMax * 2.5 * dt);   /* acelera em ~0,4 s; numa curva fechada anda a 20 % */
      const vel = r.v * dt; let resta = vel;
      while (resta > 0 && r.ci < r.caminho.length) {
        const p = r.caminho[r.ci], dx = p.x - o.x, dz = p.z - o.y, d = Math.hypot(dx, dz), fim = r.ci === r.caminho.length - 1, dAlvo = Math.hypot(a.ir.x - o.x, a.ir.z - o.y);
        if (fim && dAlvo <= a.perto) break;
        if (d < 1e-4) { r.ci++; continue; }
        const k = Math.min(1, resta / d); o.x += dx * k; o.y += dz * k; resta -= d * k; r.angAlvo = Math.atan2(-dx, dz);   /* frente do objeto = +z local → (−sen a, cos a) */
        r.bateria = Math.max(0, r.bateria - d * k * 0.05);
        if (k >= 1) r.ci++;
      }
      if (r.angAlvo != null) { dAng = Math.atan2(Math.sin(r.angAlvo - (o.angulo || 0)), Math.cos(r.angAlvo - (o.angulo || 0))); const giro = 4.5 * dt; o.angulo = (o.angulo || 0) + Math.max(-giro, Math.min(giro, dAng)); }
      if (Math.hypot(a.ir.x - o.x, a.ir.z - o.y) <= Math.max(a.perto, 0.02) || r.ci >= r.caminho.length) { if (a.limpa != null) r.cobertos.add(a.limpa); r.acoes.shift(); r.caminho = null; const prox = r.acoes[0]; if (!prox || !prox.ir) r.v = 0; }
      if (r.carregando) { const c = (m.objects || []).find((q) => q.id === r.carregando); if (c) { c.x = o.x - Math.sin(o.angulo) * 0.7; c.y = o.y + Math.cos(o.angulo) * 0.7; c.angulo = o.angulo + Math.PI; }   /* à frente do robô, virada para ele */ }
      r.dirty = true; return;
    }
    /* [361ª, lote H] ação animada genérica: { cada(u, a, dt), dur, rot, fim() } — u vai de 0 a 1 (animações do limpador/copeiro, subir escada…) */
    if (a.cada) { a.t = (a.t || 0) + dt; r.status = a.rot || 'trabalhando'; r.anim = a.anim || null; r.animU = Math.min(1, a.t / (a.dur || 1)); try { a.cada(r.animU, a, dt, r); } catch (e) { console.warn('[RobosProgramas] cada', e); a.t = a.dur; }
      r.bateria = Math.max(0, r.bateria - dt * 0.02); if (a.t >= (a.dur || 1)) { r.anim = null; try { if (a.fim) a.fim(r); } catch (e) { console.warn('[RobosProgramas] fim', e); } r.acoes.shift(); } return; }
    if (a.esperar != null) { r.status = a.rot || 'trabalhando'; a.t = (a.t || 0) + dt; r.bateria = Math.max(0, r.bateria - dt * 0.02); if (a.t >= a.esperar) r.acoes.shift(); return; }
    if (a.fazer) { try { a.fazer(); } catch (e) { console.warn('[RobosProgramas]', e); } r.acoes.shift(); return; }
    if (a.pegar) { const cq = (m.objects || []).find((q) => q.id === a.pegar); r.pose0 = r.pose0 || {}; if (cq) r.pose0[cq.id] = { x: cq.x, z: cq.y, a: cq.angulo || 0 }; r.carregando = a.pegar; r.status = 'pegou a cadeira'; r.acoes.shift(); return; }
    if (a.soltar) { const c = (m.objects || []).find((q) => q.id === a.soltar); r.carregando = null; if (c) { c.x = a.x; c.y = a.z; c.angulo = a.ang; try { if (window.InfraTipos && InfraTipos.paraTodos) InfraTipos.paraTodos(c.id, (x) => { x.x = a.x; x.y = a.z; x.angulo = a.ang; }); } catch (e) { /* ignora */ } const E = eng(); const pv = r.pv && r.pv.get(c.id); try { E && E.rebuildObjectIncremental && E.rebuildObjectIncremental(c); } catch (e) { /* ignora */ } if (pv && pv.parent && !pv.children.length) pv.parent.remove(pv); if (r.pv) r.pv.delete(c.id); if (r.pose0) delete r.pose0[c.id]; registrar(r, '🪑 Cadeira arrumada na mesa'); } r.acoes.shift(); return; }
    if (a.elevador != null) { r.status = '🛗 elevador para o ' + (a.elevador ? a.elevador + 'º andar' : 'térreo'); a.t = (a.t || 0) + dt; if (a.t >= 3) { if (andarDe(o) !== a.elevador) { o.piso = a.elevador; const E = eng(); try { E && E.rebuildObjectIncremental && E.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } if (r.pv) { const pv = r.pv.get(o.id); if (pv && pv.parent) pv.parent.remove(pv); r.pv.delete(o.id); } r.pose0 = r.pose0 || {}; r.pose0[o.id] = { x: o.x, z: o.y, a: o.angulo || 0 }; registrar(r, '🛗 Trocou para o andar ' + a.elevador); } r.acoes.shift(); } return; }
    if (a.recarga) { r.status = '🔌 recarregando (' + Math.round(r.bateria) + ' %)'; r.bateria = Math.min(100, r.bateria + dt * 1.5); if (r.bateria >= 99) { r.acoes = r.recarregar ? r.recarregar.volta : []; r.recarregar = null; r.caminho = null; registrar(r, '🔋 Recarregado'); } }
  }
  function iniciarTarefa(m, r, t) {
    r.tarefa = t; r.acoes = planejar(m, r, t); r.caminho = null; r.prog = 0; r.total = r.acoes.length; r.t0 = performance.now(); registrar(r, '▶ ' + (TAREFAS[t.tipo] || t.tipo) + ' ' + descreverEscopo(m, r.o, t.escopo));
  }
  function terminarTarefa(m, r) {
    const t = r.tarefa; if (!t) return;
    registrar(r, '🏁 Fim: ' + (TAREFAS[t.tipo] || t.tipo) + (t.tipo === 'limpar' && r.celulas.length ? ' — ' + Math.round(100 * r.cobertos.size / r.celulas.length) + ' % da área' : ''));
    if (t.tipo === 'base' || t.tipo === 'limpar') r.bateria = Math.max(r.bateria, r.bateria);
    r.tarefa = null; r.status = 'Parado'; gravarPos(r.o);
    if (t.repetir === 'sempre') r.fila.push(t); else if (t.repetir === 'intervalo') r.agenda = (r.agenda || []).concat({ t, em: performance.now() + cl(+t.intervaloMin || 30, 1, 1440) * 60000 / S.vel });
  }

  // ─────────────────────────── laço (10 Hz, no 2D e no 3D) ───────────────────────────
  let _tAnt = performance.now();
  function tique() {
    const agora = performance.now(), dtReal = Math.min(0.5, (agora - _tAnt) / 1000); _tAnt = agora; const m = mapa(); if (!m) return;
    const dt = dtReal * S.vel; let algum = false;
    S.rt.forEach((r, id) => {
      if (!(m.objects || []).includes(r.o)) { const o2 = (m.objects || []).find((q) => q.id === id); if (o2) r.o = o2; else { S.rt.delete(id); return; } }
      if (r.agenda) { r.agenda = r.agenda.filter((g) => { if (g.em <= agora) { r.fila.push(g.t); return false; } return true; }); }
      if (!r.tarefa && r.fila.length && !r.pausado) iniciarTarefa(m, r, r.fila.shift());
      if (r.tarefa) { passo(m, r, dt); algum = true; if (r.total) r.prog = 1 - r.acoes.length / r.total; }
    });
    if (algum && !(V3() && V3()._engine) && agora - _t2D > 40) { _t2D = agora; try { MV() && (MV()._redrawDirty = true); } catch (e) { /* ignora */ } }
  }
  /* [363ª, lote I] o laço roda a cada quadro de tela (requestAnimationFrame) — antes era a 10 Hz e o robô "pulava" 7,5 cm por vez; com a aba
   *  em segundo plano (sem quadros) um relógio de 250 ms continua o trabalho. O desenho 2D é pedido no máximo a ~25 Hz. */
  let _tRaf = 0, _t2D = 0;
  function laco() { _tRaf = performance.now(); try { tique(); } catch (e) { console.warn('[RobosProgramas] tique', e); } if (!window.Repouso378) requestAnimationFrame(laco); }
  /* [378ª] só enquanto existir algum robô programado (o relógio de 250 ms abaixo continua servindo à aba em segundo plano) */
  if (window.Repouso378) Repouso378.laco('robôs programados', laco, () => S.rt.size > 0); else requestAnimationFrame(laco);
  setInterval(() => { if (performance.now() - _tRaf > 240) tique(); }, 250);
  /** 3D: a malha acompanha o objeto suavemente (e a cadeira carregada). Algumas malhas do catálogo vêm com a posição "assada" nos vértices
   *  (grupo na origem do mundo): para mover e girar em torno do próprio objeto, o grupo é posto dentro de um PIVÔ no centro dele (attach
   *  preserva a transformação), e o pivô é que anda/gira. Guardamos a pose de quando a malha foi montada (pos0/ang0). */
  function pivoDe(E, o, r) {
    r.pv = r.pv || new Map(); let pv = r.pv.get(o.id);
    if (pv && pv.parent === E._group && pv.children.length) return pv;
    if (pv && pv.parent) pv.parent.remove(pv);
    let alvo = null; E._group.traverse((x) => { if (!alvo && x.userData && x.userData.pick && x.userData.pick.ref === o && !(x.userData._pivoRobo)) alvo = x; }); if (!alvo) return null;
    while (alvo.parent && alvo.parent !== E._group) alvo = alvo.parent; if (alvo.parent !== E._group) return null;
    const T = E.THREE || window.THREE; if (!T) return null; const p0 = (r.pose0 && r.pose0[o.id]) || { x: o.x, z: o.y, a: o.angulo || 0 };
    pv = new T.Group(); pv.userData._pivoRobo = true; pv.position.set(p0.x, 0, p0.z); pv.rotation.y = -p0.a; E._group.add(pv); pv.updateMatrixWorld(true); pv.attach(alvo);
    r.pv.set(o.id, pv); return pv;
  }
  function quadro3D(dt, view, E) {
    if (!E || !E._group || !S.rt.size) return;
    S.rt.forEach((r) => {
      if (!r.tarefa && !r.carregando && !(r.pv && r.pv.size)) return;
      const ids = [r.o]; if (r.carregando) { const c = (view._map.objects || []).find((q) => q.id === r.carregando); if (c) ids.push(c); }
      ids.forEach((o) => {
        const g = pivoDe(E, o, r); if (!g) return; const k = Math.min(1, dt * 30);   /* [363ª I] a posição já anda a cada quadro: a malha só amacia o resto */
        g.position.x += (o.x - g.position.x) * k; g.position.z += (o.y - g.position.z) * k; const ry = -(o.angulo || 0); let d = ry - g.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); g.rotation.y += d * k;
      });
    });
  }
  // ─────────────────────────── API ───────────────────────────
  function robos(m) { return ((m && m.objects) || []).filter((o) => TIPOS.has(o.tipo)); }
  function obj(id) { const m = mapa(); return m && (m.objects || []).find((q) => q.id === id); }
  function executar(id, t) { const o = obj(id); if (!o) return false; const r = rtDe(o); r.pose0 = r.pose0 || {}; if (!r.pose0[o.id]) r.pose0[o.id] = { x: o.x, z: o.y, a: o.angulo || 0 }; const p = programaDe(o); if (!p.base) gravarPrograma(o, { base: { x: o.x, y: o.y, andar: andarDe(o) } }); r.fila.push(Object.assign({ escopo: { tipo: 'sala' }, repetir: 'uma' }, t)); r.pausado = false; return true; }
  function rodarPrograma(id) { const o = obj(id); if (!o) return false; const p = programaDe(o); if (!p.tarefas.length) return false; p.tarefas.forEach((t) => executar(id, t)); return true; }
  function parar(id) { const o = obj(id); if (!o) return; const r = rtDe(o); r.fila = []; r.acoes = []; r.agenda = []; r.carregando = null; r.tarefa = null; r.status = 'Parado'; registrar(r, '⏹ Parado pelo usuário'); gravarPos(o); }
  /** Comando em português → tarefa (null se não entendeu). */
  function interpretar(txt, o) {
    const t = String(txt || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); if (!t.trim()) return null;
    let tipo = null;
    if (/cadeira/.test(t) && /(caid|tombad|levant|pegu|peg)/.test(t) && !/arrum/.test(t)) tipo = 'cadeiras';
    else if (/arrum|organiz/.test(t)) tipo = 'arrumar';
    else if (/(pc|computador|micro)s?\b/.test(t) && /(funcion|liga|conserta|arrum)/.test(t)) tipo = 'pcs';
    else if (/limp|aspir|varr/.test(t)) tipo = 'limpar';
    else if (/(volt|base|recarreg|carreg)/.test(t)) tipo = 'base';
    if (!tipo) return null;
    let escopo = { tipo: 'sala' };
    const mr = t.match(/raio de (\d+(?:[.,]\d+)?)\s*m/); if (mr) escopo = { tipo: 'raio', raio: +mr[1].replace(',', '.') };
    else if (/predio|edificio|todas as salas|todo o predio/.test(t)) escopo = { tipo: 'predio' };
    else if (/andar|piso/.test(t)) escopo = { tipo: 'andar' };
    else if (/mapa|cidade|tudo|todo lugar/.test(t)) escopo = { tipo: 'mapa' };
    else { const m = mapa(); if (m && o) { const c = comodos(m).find((k) => { const n = nomeComodo(k).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); return n.length > 2 && t.includes(n); }); if (c) escopo = { tipo: 'sala', comodoId: c.id }; } }
    const modo = /espiral/.test(t) ? 'espiral' : /perimetro|borda|canto/.test(t) ? 'perimetro' : /zigue|zig/.test(t) ? 'zigue' : /trajeto|rota desenhada/.test(t) ? 'trajeto' : null;
    return { tipo, escopo, modo };
  }

  // ─────────────────────────── app (PC, celular e janela) ───────────────────────────
  const CSS = '.rbApp{display:flex;gap:8px;height:100%;min-height:0;font:12.5px system-ui,sans-serif;color:inherit}.rbApp .rbL{width:200px;flex:none;overflow:auto;border-right:1px solid rgba(127,127,127,.3);padding-right:6px}.rbApp .rbR{flex:1;min-width:0;overflow:auto;display:flex;flex-direction:column;gap:6px}.rbApp .rbIt{padding:6px;border-radius:6px;cursor:pointer;margin-bottom:4px;border:1px solid transparent}.rbApp .rbIt.sel{border-color:#22c55e;background:rgba(34,197,94,.12)}.rbApp .rbBar{height:6px;border-radius:3px;background:rgba(127,127,127,.3);overflow:hidden}.rbApp .rbBar>i{display:block;height:100%;background:#22c55e}.rbApp canvas{width:100%;height:240px;border-radius:6px;background:#0b1220;cursor:crosshair}.rbApp .rbRow{display:flex;gap:4px;flex-wrap:wrap;align-items:center}.rbApp select,.rbApp input{font:inherit;padding:3px 4px;max-width:100%}.rbApp button{font:inherit;padding:4px 8px;border-radius:6px;border:1px solid rgba(127,127,127,.45);background:rgba(127,127,127,.15);color:inherit;cursor:pointer}.rbApp button.pri{background:#16a34a;color:#fff;border-color:#16a34a}.rbApp .rbLog{font:11px ui-monospace,monospace;max-height:110px;overflow:auto;opacity:.9;white-space:pre-wrap}.rbApp.compacto{flex-direction:column}.rbApp.compacto .rbL{width:auto;border:0;max-height:120px}.rbApp .rbTar{display:flex;gap:4px;align-items:center;padding:2px 0;border-bottom:1px dashed rgba(127,127,127,.25)}.rbApp .rbRow select,.rbApp .rbRow input{width:auto!important;flex:none;margin:0}.rbApp .rbRow input[data-cmd]{flex:1 1 200px!important}.rbApp canvas{height:280px}';
  function css() { if (document.getElementById('rbAppCss')) return; const s = document.createElement('style'); s.id = 'rbAppCss'; s.textContent = CSS; document.head.appendChild(s); }
  const icone = (o) => ({ 'robo-limpeza': '🧹', 'robo-copa': '☕', 'robo-recepcionista': '🛎️' }[o.tipo] || '🤖');
  function renderApp(el, opc) {
    css(); const m = mapa(); el.innerHTML = ''; el.classList.add('rbApp'); if (opc && opc.compacto) el.classList.add('compacto');
    const rs = robos(m); if (!rs.length) { el.innerHTML = '<div style="padding:16px;opacity:.85">Nenhum robô no mapa. Coloque um robô (Objetos › Robótica: robô de limpeza, de copa, recepcionista ou genérico).</div>'; return; }
    if (opc && opc.id) S.sel = opc.id; if (!S.sel || !rs.some((o) => o.id === S.sel)) S.sel = rs[0].id;
    el.innerHTML = '<div class="rbL" data-lista></div><div class="rbR" data-dir></div>';
    el._rb = { opc: opc || {} }; montarDireita(el); atualizarApp(el);
    el.addEventListener('click', (e) => onClique(el, e)); el.addEventListener('change', (e) => onMuda(el, e));
    ['keydown', 'keyup', 'wheel', 'pointerdown'].forEach((ev) => el.addEventListener(ev, (e) => e.stopPropagation()));
  }
  function montarDireita(el) {
    const m = mapa(), o = obj(S.sel); const D = el.querySelector('[data-dir]'); if (!o || !D) return; const p = programaDe(o), cs = comodos(m).filter((c) => (c.piso || 0) === andarDe(o));
    const optEsc = '<option value="sala">a sala onde ele está</option>' + cs.map((c) => '<option value="sala:' + esc(c.id) + '">sala "' + esc(nomeComodo(c)) + '"</option>').join('') + '<option value="andar">o andar</option><option value="predio">o prédio todo</option><option value="raio">um raio (m)</option><option value="mapa">o mapa todo</option>';
    D.innerHTML = '<div><b>' + icone(o) + ' ' + esc(o.nome || o.tipo) + '</b> <span data-st style="opacity:.85"></span></div><div class="rbBar"><i data-prog style="width:0"></i></div>'
      + '<canvas data-cv width="640" height="300" title="Mapa ao vivo. Com ✏️ ligado, clique para acrescentar pontos ao trajeto de limpeza."></canvas>'
      + '<div class="rbRow"><input data-cmd placeholder="Diga o que fazer: arrume a sala · pegue as cadeiras caídas do prédio · faça todos os PCs funcionarem no andar · limpe a sala em espiral" style="flex:1;min-width:180px"><button class="pri" data-a="cmd">▶ Fazer</button></div>'
      + '<div class="rbRow"><select data-tipo>' + Object.keys(TAREFAS).filter((k) => k !== 'ir').map((k) => '<option value="' + k + '"' + (k === (o.tipo === 'robo-limpeza' ? 'limpar' : 'arrumar') ? ' selected' : '') + '>' + TAREFAS[k] + '</option>').join('') + '</select><select data-esc>' + optEsc + '</select><input data-raio type="number" min="1" max="200" value="8" style="width:56px" title="raio (m)"><select data-rep><option value="uma">uma vez</option><option value="intervalo">a cada N min</option><option value="sempre">sempre (em ciclo)</option></select><input data-int type="number" min="1" max="1440" value="30" style="width:56px" title="intervalo (min)"><button data-a="add">+ No programa</button><button data-a="ja">▶ Agora</button></div>'
      + '<div class="rbRow">🧹 Modo de limpeza <select data-modo>' + Object.keys(MODOS).map((k) => '<option value="' + k + '"' + (p.modoLimpeza === k ? ' selected' : '') + '>' + MODOS[k] + '</option>').join('') + '</select><button data-a="desenhar" title="Clique no mapa para acrescentar pontos ao trajeto">✏️ Desenhar trajeto</button><button data-a="limparTraj">🗑 Trajeto</button><button data-a="baseAqui" title="A base passa a ser onde o robô está agora">📌 Base aqui</button></div>'
      + '<div data-prog-lista></div>'
      + '<div class="rbRow"><button class="pri" data-a="rodar">▶ Rodar programa</button><button data-a="pausar">⏸ Pausar/continuar</button><button data-a="parar">⏹ Parar</button><button data-a="base">🏠 Base</button><span style="flex:1"></span>Velocidade <select data-vel>' + [1, 2, 4, 8].map((v) => '<option value="' + v + '"' + (S.vel === v ? ' selected' : '') + '>' + v + '×</option>').join('') + '</select></div>'
      + '<div class="rbLog" data-log></div>';
    const cv = D.querySelector('[data-cv]'); cv.addEventListener('click', (e) => { if (!S.desenhar) return; const w = cv._w2s; if (!w) return; const rc = cv.getBoundingClientRect(), sx = (e.clientX - rc.left) * cv.width / rc.width, sy = (e.clientY - rc.top) * cv.height / rc.height, x = w.x0 + sx / w.k, z = w.z0 + sy / w.k; const oo = obj(S.sel); if (!oo) return; const pp = programaDe(oo); gravarPrograma(oo, { trajeto: (pp.trajeto || []).concat({ x: +x.toFixed(2), y: +z.toFixed(2) }), modoLimpeza: 'trajeto' }); const sm = D.querySelector('[data-modo]'); if (sm) sm.value = 'trajeto'; desenharMapa(el); });
    listaPrograma(el);
    EXT_ROBOS.app.forEach((f) => { try { f(el, D, o); } catch (e) { console.warn('[RobosProgramas] app ext', e); } });   /* [361ª, lote H] seções extras do app */
  }
  function listaPrograma(el) {
    const o = obj(S.sel), box = el.querySelector('[data-prog-lista]'), m = mapa(); if (!o || !box) return; const p = programaDe(o);
    box.innerHTML = '<div style="font-weight:600">Programa (' + p.tarefas.length + ' tarefa' + (p.tarefas.length === 1 ? '' : 's') + ')</div>' + (p.tarefas.length ? p.tarefas.map((t, i) => '<div class="rbTar">' + (i + 1) + '. ' + (TAREFAS[t.tipo] || t.tipo) + ' ' + esc(descreverEscopo(m, o, t.escopo)) + ' · ' + ({ uma: 'uma vez', sempre: 'sempre', intervalo: 'a cada ' + (t.intervaloMin || 30) + ' min' }[t.repetir] || '') + (t.passos ? ' <i style="opacity:.75">(' + t.passos.length + ' instruções)</i>' : '') + '<span style="flex:1"></span><button data-a="subTar" data-i="' + i + '" title="Subir">↑</button><button data-a="desTar" data-i="' + i + '" title="Descer">↓</button><button data-a="delTar" data-i="' + i + '">🗑</button></div>').join('') : '<div style="opacity:.7">Vazio — monte acima ("+ No programa") e clique em ▶ Rodar programa.</div>');
  }
  function lerTarefaUI(el) {
    const q = (s) => el.querySelector(s), ev = q('[data-esc]').value, escopo = ev.startsWith('sala:') ? { tipo: 'sala', comodoId: ev.slice(5) } : ev === 'raio' ? { tipo: 'raio', raio: +q('[data-raio]').value || 8 } : { tipo: ev };
    return { tipo: q('[data-tipo]').value, escopo, repetir: q('[data-rep]').value, intervaloMin: +q('[data-int]').value || 30 };
  }
  function onClique(el, e) {
    const b = e.target.closest('[data-a],[data-rb]'); if (!b) return; e.stopPropagation();
    if (b.dataset.rb) { S.sel = b.dataset.rb; S.desenhar = false; montarDireita(el); atualizarApp(el); return; }
    const o = obj(S.sel); if (!o) return; const a = b.dataset.a, r = rtDe(o), m = mapa();
    if (a === 'cmd') { const txt = el.querySelector('[data-cmd]').value; if (window.RoboAjudante366 && RoboAjudante366.pergunta(el, o, txt)) return;   /* [366ª] perguntas vão ao buscador */
      const it = interpretar(txt, o); if (!it) { registrar(r, '❓ Não entendi: "' + txt + '"'); toast('🤖 Não entendi o comando. Ex.: "arrume a sala", "pegue as cadeiras caídas do prédio", "faça todos os PCs funcionarem no andar".', 3600); } else { if (it.modo) gravarPrograma(o, { modoLimpeza: it.modo }); executar(o.id, { tipo: it.tipo, escopo: it.escopo }); toast('🤖 ' + (o.nome || 'Robô') + ': ' + TAREFAS[it.tipo] + ' ' + descreverEscopo(m, o, it.escopo), 2600); } }
    if (a === 'add') { const t = lerTarefaUI(el), p = programaDe(o); gravarPrograma(o, { tarefas: p.tarefas.concat(t), base: p.base || { x: o.x, y: o.y, andar: andarDe(o) } }); listaPrograma(el); }
    if (a === 'ja') executar(o.id, lerTarefaUI(el));
    if (a === 'subTar' || a === 'desTar') { const p = programaDe(o), i = +b.dataset.i, j = a === 'subTar' ? i - 1 : i + 1; if (j >= 0 && j < p.tarefas.length) { const t = p.tarefas[i]; p.tarefas[i] = p.tarefas[j]; p.tarefas[j] = t; gravarPrograma(o, { tarefas: p.tarefas }); } listaPrograma(el); return; }   /* [361ª] reordenar */
    if (a === 'delTar') { const p = programaDe(o); p.tarefas.splice(+b.dataset.i, 1); gravarPrograma(o, { tarefas: p.tarefas }); listaPrograma(el); }
    if (a === 'rodar') { if (!rodarPrograma(o.id)) toast('O programa está vazio.'); }
    if (a === 'pausar') { r.pausado = !r.pausado; registrar(r, r.pausado ? '⏸ Pausado' : '▶ Continuando'); }
    if (a === 'parar') parar(o.id);
    if (a === 'base') { parar(o.id); executar(o.id, { tipo: 'base' }); }
    if (a === 'desenhar') { S.desenhar = !S.desenhar; b.style.background = S.desenhar ? '#f59e0b' : ''; }
    if (a === 'limparTraj') { gravarPrograma(o, { trajeto: [] }); desenharMapa(el); }
    if (a === 'baseAqui') { gravarPrograma(o, { base: { x: o.x, y: o.y, andar: andarDe(o) } }); registrar(r, '📌 Base marcada aqui'); }
    atualizarApp(el);
  }
  function onMuda(el, e) { const t = e.target, o = obj(S.sel); if (!o) return; if (t.dataset.modo != null) gravarPrograma(o, { modoLimpeza: t.value }); if (t.dataset.vel != null) S.vel = +t.value || 1; }
  function atualizarApp(el) {
    if (!el || !el.isConnected || !el._rb) return; const m = mapa(); const L = el.querySelector('[data-lista]'); if (!L) return;
    L.innerHTML = robos(m).map((o) => { const r = S.rt.get(o.id), c = comodoEm(m, o.x, o.y, andarDe(o)); return '<div class="rbIt' + (o.id === S.sel ? ' sel' : '') + '" data-rb="' + esc(o.id) + '"><b>' + icone(o) + ' ' + esc(o.nome || o.tipo) + '</b><br><span style="opacity:.8">' + esc(r ? r.status : 'Parado') + '</span><br><span style="opacity:.7">🔋 ' + Math.round(r ? r.bateria : 100) + ' % · ' + esc(nomeComodo(c)) + (andarDe(o) ? ' · ' + andarDe(o) + 'º andar' : '') + '</span></div>'; }).join('');
    const o = obj(S.sel); if (!o) return; const r = S.rt.get(o.id);
    const st = el.querySelector('[data-st]'); if (st) st.textContent = '— ' + (r ? (r.pausado ? '⏸ ' : '') + r.status + (r.tarefa ? ' · ' + (TAREFAS[r.tarefa.tipo] || '') : '') + (r.fila.length ? ' · +' + r.fila.length + ' na fila' : '') : 'Parado') + ' · 🔋 ' + Math.round(r ? r.bateria : 100) + ' %';
    const pg = el.querySelector('[data-prog]'); if (pg) pg.style.width = Math.round(100 * (r && r.tarefa ? (r.tarefa.tipo === 'limpar' && r.celulas.length ? r.cobertos.size / r.celulas.length : r.prog) : 0)) + '%';
    const lg = el.querySelector('[data-log]'); if (lg && r) { const txt = r.log.slice(-14).reverse().join('\n') + (r.relatorio && r.relatorio.length ? '\n— Relatório dos PCs —\n' + r.relatorio.map((x) => (x.ok ? '✅ ' : '❌ ') + x.nome + (x.ok ? '' : ': ' + x.mot)).join('\n') : ''); if (lg.textContent !== txt) lg.textContent = txt; }
    desenharMapa(el);
  }
  function desenharMapa(el) {
    const cv = el.querySelector('[data-cv]'), o = obj(S.sel), m = mapa(); if (!cv || !o || !m) return;
    if (cv.clientWidth > 0) { const hh = Math.round(cv.width * cv.clientHeight / cv.clientWidth); if (hh > 50 && Math.abs(hh - cv.height) > 2) cv.height = hh; }   /* mesma proporção da tela (sem achatar) */
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, r = S.rt.get(o.id), an = andarDe(o), p = programaDe(o);
    const c0 = comodoEm(m, o.x, o.y, an); let x0, x1, z0, z1;
    const pts = c0 ? c0.pontos.map(P2) : [{ x: o.x - 5, z: o.y - 5 }, { x: o.x + 5, z: o.y + 5 }];
    (r && r.celulas || []).forEach((c) => pts.push({ x: c.x, z: c.z })); (p.trajeto || []).forEach((q) => pts.push({ x: q.x, z: q.y }));
    x0 = Math.min(...pts.map((q) => q.x)) - 1.5; x1 = Math.max(...pts.map((q) => q.x)) + 1.5; z0 = Math.min(...pts.map((q) => q.z)) - 1.5; z1 = Math.max(...pts.map((q) => q.z)) + 1.5;
    const k = Math.min(W / (x1 - x0), H / (z1 - z0)), ox = (W - (x1 - x0) * k) / 2, oz = (H - (z1 - z0) * k) / 2, X = (x) => ox + (x - x0) * k, Z = (z) => oz + (z - z0) * k;
    cv._w2s = { x0: x0 - ox / k, z0: z0 - oz / k, k };
    g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
    comodos(m).filter((c) => (c.piso || 0) === an).forEach((c) => { g.beginPath(); c.pontos.map(P2).forEach((q, i) => (i ? g.lineTo(X(q.x), Z(q.z)) : g.moveTo(X(q.x), Z(q.z)))); g.closePath(); g.fillStyle = c === c0 ? '#16233a' : '#111a2b'; g.fill(); g.strokeStyle = '#64748b'; g.lineWidth = 2; g.stroke(); const cc = c.pontos.map(P2).reduce((s, q) => ({ x: s.x + q.x, z: s.z + q.z }), { x: 0, z: 0 }); g.fillStyle = '#94a3b8'; g.font = '11px system-ui'; g.textAlign = 'center'; g.fillText(nomeComodo(c), X(cc.x / c.pontos.length), Z(cc.z / c.pontos.length)); });
    (m.walls || []).filter((w) => (w.piso || 0) === an).forEach((w) => { g.beginPath(); g.moveTo(X(w.x1), Z(w.y1)); g.lineTo(X(w.x2), Z(w.y2)); g.strokeStyle = '#cbd5e1'; g.lineWidth = Math.max(2, (w.espessura || 0.12) * k); g.stroke(); });
    if (r && r.celulas && r.celulas.length) { r.celulas.forEach((c, i) => { if (c.andar !== an) return; g.fillStyle = r.cobertos.has(i) ? 'rgba(34,197,94,.55)' : 'rgba(148,163,184,.12)'; g.fillRect(X(c.x - CEL / 2) + 0.5, Z(c.z - CEL / 2) + 0.5, CEL * k - 1, CEL * k - 1); }); }
    (m.objects || []).filter((q) => q !== o && andarDe(q) === an && q.x > x0 - 2 && q.x < x1 + 2 && q.y > z0 - 2 && q.y < z1 + 2 && !/piso|tapete|forro|laje|telha|parede/.test(q.tipo || '')).forEach((q) => {
      g.save(); g.translate(X(q.x), Z(q.y)); g.rotate(q.angulo || 0); const w = (+q.largura || 0.4) * k, d = (+q.profundidade || 0.4) * k;
      g.fillStyle = q.tombado ? '#ef4444' : ehPC(q) ? '#3b82f6' : ehCadeira(q) ? '#a3a3a3' : ehMesa(q) ? '#78716c' : '#475569'; g.fillRect(-w / 2, -d / 2, w, d); g.restore();
    });
    if (p.trajeto && p.trajeto.length) { g.strokeStyle = '#f59e0b'; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); p.trajeto.forEach((q, i) => (i ? g.lineTo(X(q.x), Z(q.y)) : g.moveTo(X(q.x), Z(q.y)))); g.stroke(); g.setLineDash([]); p.trajeto.forEach((q, i) => { g.fillStyle = '#f59e0b'; g.beginPath(); g.arc(X(q.x), Z(q.y), 6, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = 'bold 9px system-ui'; g.textAlign = 'center'; g.fillText(i + 1, X(q.x), Z(q.y) + 3); }); }
    if (r && r.caminho) { g.strokeStyle = '#22d3ee'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(o.x), Z(o.y)); r.caminho.slice(r.ci || 1).forEach((q) => g.lineTo(X(q.x), Z(q.z))); g.stroke(); }
    const base = baseDe(m, o); g.fillStyle = '#a855f7'; g.font = '14px system-ui'; g.textAlign = 'center'; g.fillText('🏠', X(base.x), Z(base.z) + 5);
    g.save(); g.translate(X(o.x), Z(o.y)); g.rotate(o.angulo || 0); g.fillStyle = '#22c55e'; g.beginPath(); g.arc(0, 0, Math.max(6, 0.2 * k), 0, 7); g.fill(); g.fillStyle = '#fff'; g.fillRect(0, -1.5, Math.max(9, 0.3 * k), 3); g.restore();
    g.fillStyle = '#e2e8f0'; g.font = '11px system-ui'; g.textAlign = 'left'; g.fillText((c0 ? nomeComodo(c0) : 'sem cômodo') + (r && r.tarefa && r.tarefa.tipo === 'limpar' && r.celulas.length ? ' · ' + Math.round(100 * r.cobertos.size / r.celulas.length) + ' % limpo' : '') + (S.desenhar ? ' · ✏️ clique para pôr pontos' : ''), 8, 14);
  }
  let _jan = null;
  function abrirJanela(id) {
    if (_jan) { _jan.remove(); _jan = null; }
    const j = _jan = document.createElement('div'); j.className = 'rbJanela';
    j.style.cssText = 'position:fixed;right:16px;top:80px;z-index:10045;width:min(860px,96vw);height:min(600px,86vh);background:var(--panel-bg,#1f2430);color:var(--text,#e5e7eb);border:1px solid var(--border,#3a4250);border-radius:10px;box-shadow:0 12px 40px rgba(0,0,0,.45);padding:8px 10px;display:flex;flex-direction:column';
    j.innerHTML = '<div data-cab style="display:flex;align-items:center;gap:6px;cursor:move;margin-bottom:6px"><b>🤖 Robôs — ver e programar</b><span style="flex:1"></span><button type="button" class="btn btn-sm" data-x>✕</button></div><div data-app style="flex:1;min-height:0"></div>';
    document.body.appendChild(j); const app = j.querySelector('[data-app]'); renderApp(app, { id });
    const h = setInterval(() => { if (!j.isConnected) { clearInterval(h); return; } atualizarApp(app); }, 400);
    j.querySelector('[data-x]').addEventListener('click', () => { j.remove(); _jan = null; });
    const cab = j.querySelector('[data-cab]'); let arr = null;
    cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const rc = j.getBoundingClientRect(); arr = { dx: e.clientX - rc.left, dy: e.clientY - rc.top }; j.style.right = 'auto'; cab.setPointerCapture(e.pointerId); });
    cab.addEventListener('pointermove', (e) => { if (!arr) return; j.style.left = Math.max(0, e.clientX - arr.dx) + 'px'; j.style.top = Math.max(0, e.clientY - arr.dy) + 'px'; });
    cab.addEventListener('pointerup', () => { arr = null; });
    ['pointerdown', 'mousedown', 'wheel', 'keydown', 'keyup'].forEach((ev) => j.addEventListener(ev, (e) => e.stopPropagation()));
    return j;
  }

  // ─────────────────────────── 2D: área, células e rota dos robôs com tarefa ───────────────────────────
  function desenhar2D(ctx, R) {
    if (!S.rt.size) return; let algo = false;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    S.rt.forEach((r) => {
      if (!r.tarefa) return; algo = true; const o = r.o, z = R.view.zoom, s = Math.max(1, CEL * z);
      if (r.celulas && r.celulas.length && s > 1.5) r.celulas.forEach((c, i) => { const p = R.worldToScreen(c.x, c.z); ctx.fillStyle = r.cobertos.has(i) ? 'rgba(34,197,94,0.35)' : 'rgba(148,163,184,0.10)'; ctx.fillRect(p.x - s / 2, p.y - s / 2, s, s); });
      if (r.caminho) { ctx.strokeStyle = '#22d3ee'; ctx.lineWidth = 2; ctx.beginPath(); const p0 = R.worldToScreen(o.x, o.y); ctx.moveTo(p0.x, p0.y); r.caminho.slice(r.ci || 1).forEach((q) => { const p = R.worldToScreen(q.x, q.z); ctx.lineTo(p.x, p.y); }); ctx.stroke(); }
      const p = R.worldToScreen(o.x, o.y); ctx.fillStyle = '#e2e8f0'; ctx.font = 'bold 11px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.fillText('🤖 ' + r.status, p.x, p.y - 16);
    });
    ctx.restore();
  }
  (window.Desenho2DExtra = window.Desenho2DExtra || []).push(desenhar2D);

  // ─────────────────────────── registro: E no 3D, app no PC e no celular ───────────────────────────
  function regE() { const I = window.Interacao; if (!I || !I.registrar || regE.feito) return; regE.feito = true; I.registrar({ id: 'robo-programa', prioridade: 12, alvo(mm) { if (!mm.obj || !TIPOS.has(mm.obj.tipo)) return null; return { rotulo: 'ver e programar o robô (app Robôs)', executar: () => abrirJanela(mm.obj.id) }; } }); }
  function regApps() {
    if (window.OSComum && OSComum.registrarApp && !regApps.pc) { regApps.pc = true; OSComum.registrarApp('robos', { titulo: 'Robôs', icone: '🤖', w: 880, h: 600, render(c, j, extra, ctx) { c.style.height = '100%'; renderApp(c, {}); if (ctx && ctx.loop) ctx.loop(j, () => atualizarApp(c), 400); else { const h = setInterval(() => { if (!c.isConnected) clearInterval(h); else atualizarApp(c); }, 400); } } }); }
    if (window.PhoneOS && PhoneOS.registrarApp && !regApps.cel) { regApps.cel = PhoneOS.registrarApp('robos', { nome: 'Robôs', ic: '🤖', cor: '#0f766e', padrao: true, mb: 5, desc: 'Veja o que os robôs estão fazendo e programe: limpeza com trajeto, arrumar a sala, cadeiras caídas, PCs.' }, (Sx, b) => { b.style.color = '#0f172a'; renderApp(b, { compacto: true }); Sx.timers.push(setInterval(() => atualizarApp(b), 500)); }); }
  }
  function instalar() { regE(); regApps(); if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro && !instalar._q) { instalar._q = true; EnvironmentTimeSystem.porQuadro.push(quadro3D); } return !!(regE.feito && regApps.pc && regApps.cel && instalar._q); }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 500); setTimeout(() => clearInterval(t), 30000); }
  document.addEventListener('DOMContentLoaded', instalar);

  window.RobosProgramas = { ext: EXT_ROBOS, registrar, objetosNoEscopo, baseDe, andarDe, rota, S, TIPOS, TAREFAS, ESCOPOS, MODOS, executar, rodarPrograma, parar, interpretar, gravarPrograma, programaDe, celulasLimpeza, areas, comodoEm, lugarNaMesa, renderApp, atualizarApp, abrirJanela, tique, rtDe, planejar, suavizar, iniciarTarefa };
})();
