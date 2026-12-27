/* =====================================================================================================================
 * [258ª] DIRIGIR TODOS OS VEÍCULOS · ANDAR DE ÔNIBUS COMO PASSAGEIRO · PEGAR TÁXI PARA UM DESTINO · CARTEIRA DO JOGADOR
 *
 * Pedido: "Deve ser possível dirigir todos os veículos, inclusive ônibus (além de pegar) e táxi (além de pegar o táxi para ir a algum
 * destino, faça a sistemática para isto)."
 *
 * 1. DIRIGIR (window.ODDirigir): o sistema do carro (od-carro-sistema.js — dinâmica de pneus, câmeras, HUD, entrar/sair com E) passa a
 *    aceitar o ÔNIBUS (todos os modelos) e as MÁQUINAS DE OBRA, com ficha própria (massa, potência, 0–100, velocidade máxima, entre-eixos)
 *    e a câmera "dentro" no banco do motorista do modelo. No ônibus: F abre/fecha as portas (parado), a linha automática para enquanto
 *    você dirige e volta ao sair (desce pela porta da frente). Viaturas, ambulância e bombeiros: H liga o sinalizador e a sirene.
 * 2. ÔNIBUS COMO PASSAGEIRO (window.ODPassageiro): no ponto, com as portas abertas, chegue a uma porta e aperte E — paga a tarifa
 *    (R$ 5,30), passa a catraca e senta (câmera no banco; o mouse olha em volta). Andando: E aperta o botão de parada ("PARADA
 *    SOLICITADA" acende) e você desce no próximo ponto; parado no ponto com as portas abertas: E desce na hora.
 * 3. TÁXI (window.ODTaxi): T abre "Chamar táxi" — escolha o destino (objetos do mapa com nome ou grandes; busca por texto). O táxi livre
 *    mais perto (o luminoso aceso = livre) vem pela ROTA mais curta no grafo das ruas (Dijkstra sobre estados "segmento + sentido", com as
 *    manobras que o trânsito sabe fazer: seguir reto, virar à direita e retorno — como na mão de direção brasileira); se não houver
 *    táxi no mapa, um é colocado na rua mais próxima. Ele para na faixa ao seu lado; aperte E perto dele para embarcar (banco de trás,
 *    luminoso apagado = ocupado). O taxímetro corre (tarifa de São Paulo: bandeirada R$ 6,55 + R$ 4,80/km, hora parada R$ 55,50; bandeira 2 à noite); no destino
 *    ele para, cobra e você desce do lado da calçada. E durante a corrida: "pode parar aqui". Fora da rota (desvio forçado), recalcula.
 * 4. CARTEIRA: saldo do jogador guardado no navegador (começa com R$ 150,00); aparece no taxímetro, no ônibus e no painel do carro.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)), V3 = () => window.View3D;
  const toast = (t, d) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: d || 2200 }); } catch (e) { /* ignora */ } };
  const lerLS = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const gravarLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const alturaPiso = () => ((V3() && V3()._map && V3()._map.alturaPiso) || 2.8);
  const baseY = (o) => (o.piso || 0) * alturaPiso() + (o.elevacao || 0);
  const reais = (v) => 'R$ ' + (Math.round(v * 100) / 100).toFixed(2).replace('.', ',');
  /** local do veículo (x = frente, z = direita) → mundo (x, z do mapa). */
  const mundo = (o, lx, lz) => { const a = o.angulo || 0, c = Math.cos(a), s = Math.sin(a); return { x: o.x + c * lx - s * lz, z: o.y + s * lx + c * lz }; };

  // ─────────────────────────── 1. fichas dos veículos que não são "carro" ───────────────────────────
  const DIRIGIVEIS = { onibus: 1, 'maquina-obra': 1 };
  /* máquinas: velocidades de jogo (as reais de esteira são ~5 km/h) e massas aproximadas dos catálogos */
  const MAQ = {
    escavadeira: { vmax: 12, t100: 140, massa: 21000, cv: 160, wb: 3.6 }, motoniveladora: { vmax: 42, t100: 70, massa: 15000, cv: 185, wb: 6.0 },
    basculante: { vmax: 85, t100: 45, massa: 12000, cv: 280, wb: 4.2 }, rolo: { vmax: 11, t100: 150, massa: 11000, cv: 130, wb: 2.9 },
    vibroacabadora: { vmax: 8, t100: 160, massa: 16000, cv: 175, wb: 2.8 }, guindaste: { vmax: 70, t100: 60, massa: 36000, cv: 380, wb: 6.0 },
    autoLinha: { vmax: 30, t100: 120, massa: 60000, cv: 400, wb: 11 }, catenaria: { vmax: 50, t100: 90, massa: 40000, cv: 350, wb: 9 },
  };
  const cacheEsp = new Map();
  function espec(o) {
    if (!o) return null; const k = o.tipo + ':' + OD.modeloDe(o); if (cacheEsp.has(k)) return cacheEsp.get(k); let e = null;
    if (o.tipo === 'onibus' && window.ODOnibus) {
      const m = ODOnibus.MODELOS[OD.modeloDe(o)] || ODOnibus.MODELOS.padron, micro = m.tipo === 'micro', rod = m.tipo === 'rodoviario';
      e = { L: m.L, W: m.W, H: m.H, wb: m.eixos[0] - m.eixos[1], massa: micro ? 7800 : m.art ? 17500 : rod ? 16000 : 13500, cv: m.art ? 360 : micro ? 180 : rod ? 420 : 280, t100: micro ? 24 : m.art ? 38 : 32, vmax: rod ? 110 : micro ? 90 : 80,
        pneu: '275/80 R22.5', estilo: 'onibus', motorTraseiro: m.motor === 'traseiro', nome: m.nome, fl: m.fl, motor: { cil: 6, turbo: true, comb: 'Diesel', desc: '6 cilindros turbodiesel (' + (m.chassi || 'chassi de ônibus') + ')' } };
    } else if (o.tipo === 'maquina-obra') {
      const mo = OD.modeloDe(o), d = OD.REG['maquina-obra'] && OD.REG['maquina-obra'].modelos[mo]; if (d) { const x = MAQ[mo] || {}; e = Object.assign({ L: d.w, W: d.d, H: d.h, wb: d.w * 0.55, massa: 15000, cv: 200, t100: 60, vmax: 40, pneu: '', estilo: 'maquina', nome: d.rotulo, motor: { cil: 6, turbo: true, comb: 'Diesel', desc: 'diesel de máquina pesada (aprox.)' } }, x); }
    }
    cacheEsp.set(k, e); return e;
  }
  /** Banco do motorista (local: x frente, y altura do olho a partir da base, z direita) para a câmera "dentro". */
  function posMotorista(o) {
    if (o.tipo === 'onibus' && window.ODOnibus) { const m = ODOnibus.MODELOS[OD.modeloDe(o)] || ODOnibus.MODELOS.padron, L = +o.largura || m.L, W = +o.profundidade || m.W; return { x: L / 2 - 1.05, z: -W / 2 + 0.62, y: Math.max(0.28, m.fl - 0.3) + 1.22 }; }
    if (o.tipo === 'maquina-obra') { const e = espec(o); return e ? { x: e.L * 0.08, z: -e.W * 0.15, y: e.H * 0.78 } : null; }
    return null;
  }
  /* máquinas de obra: o grupo 3D acompanha a posição enquanto alguém a opera (o carro e o ônibus já fazem isso no próprio quadro) */
  const GRUPOS = new Map();
  (function ganchoMaquinas() {
    const d = OD.REG['maquina-obra']; if (!d || d._odDirigir) return; d._odDirigir = true;
    Object.values(d.modelos).forEach((md) => { const d0 = md.depois; md.depois = function (g, c) { if (d0) d0.apply(this, arguments); if (!c.wf && c.obj) GRUPOS.set(c.obj.id, { g, eng: c.engine, pick: null }); }; });
  })();
  function sincronizarMaquina(view) {
    const o = view && view._carroControlado; if (!o || o.tipo !== 'maquina-obra') return; const R = GRUPOS.get(o.id); if (!R || !R.g.parent) return;
    R.g.position.set(o.x, baseY(o), o.y); R.g.rotation.y = -(o.angulo || 0);
    if (!R.pick) R.pick = ((R.eng && R.eng.pickables) || []).find((k) => k.ref === o) || null;
    if (R.pick) { R.pick.pos.x = o.x; R.pick.pos.z = o.y; if (R.pick.center && R.pick.center !== R.pick.pos) { R.pick.center.x = o.x; R.pick.center.z = o.y; } if (R.pick.obb) R.pick.obb.rotY = -(o.angulo || 0); }
  }

  // ─────────────────────────── 2. carteira ───────────────────────────
  const Carteira = {
    saldo() { return +lerLS('carteiraJogador', 150) || 0; },
    definir(v) { gravarLS('carteiraJogador', Math.round(v * 100) / 100); },
    pagar(v, motivo) { const s = this.saldo(); if (s + 1e-6 < v) { toast('💸 Saldo insuficiente (' + reais(s) + ') para ' + motivo + ' — ' + reais(v) + '.', 2600); return false; } this.definir(s - v); toast('💳 ' + motivo + ': ' + reais(v) + ' · saldo ' + reais(s - v), 2400); return true; },
    receber(v) { this.definir(this.saldo() + v); },
    texto() { return reais(this.saldo()); },
  };

  // ─────────────────────────── 3. modo passageiro (câmera presa ao banco do veículo) ───────────────────────────
  /* view._passageiro = { o, tipo: 'onibus'|'taxi', seat: { x, y, z } (local), ang } */
  function embarcar(view, o, tipo, seat) { EST.tEmbarque = performance.now();
    const cam = view._camera; if (!cam) return;
    if (document.pointerLockElement == null && view._container) { /* sem trava: tudo bem, o mouse continua livre */ }
    view._passageiro = { o, tipo, seat, ang: o.angulo || 0 };
    cam.yaw = (o.angulo || 0) - Math.PI / 2; cam.pitch = -0.05;
    posicionarPassageiro(view);
  }
  function desembarcar(view, lx, lz) {
    const P = view._passageiro; if (!P) return; const o = P.o; view._passageiro = null;
    const p = mundo(o, lx, lz), cam = view._camera, y = view._surfaceHeightAt ? view._surfaceHeightAt(p.x, p.z, baseY(o) + 0.5) : baseY(o);
    cam.x = p.x; cam.z = p.z; cam.y = (isFinite(y) ? y : baseY(o)) + (view.EYE_HEIGHT || 1.65); cam.yaw = (o.angulo || 0) - Math.PI / 2; cam.pitch = 0;
    if (view._vel) { view._vel.x = 0; view._vel.y = 0; view._vel.z = 0; } view._grounded = true;
    esconderHud(view);
  }
  function posicionarPassageiro(view) {
    const P = view._passageiro; if (!P) return; const o = P.o, cam = view._camera;
    const extra = P.tipo === 'onibus' && window.ODOnibus ? ((ODOnibus.onibus.get(o.id) || {}).corpo || { position: { y: 0 } }).position.y : 0;
    const a = o.angulo || 0, d = ((a - P.ang + Math.PI * 3) % TAU) - Math.PI; P.ang = a;
    if (P.cam === 1) {   /* câmera de fora: atrás e acima do veículo, olhando para ele */
      const e = espec(o) || {}, L = Math.max(+o.largura || 0, +o.profundidade || 0) || e.L || 4.5, H = +o.altura || e.H || 1.5, dd = L * 0.9 + 4.5;
      P.cA = P.cA == null ? a : P.cA + (((a - P.cA + Math.PI * 3) % TAU) - Math.PI) * 0.08;
      cam.x = o.x - Math.cos(P.cA) * dd; cam.z = o.y - Math.sin(P.cA) * dd; cam.y = baseY(o) + H + 2.2;
      const tx = o.x + Math.cos(P.cA) * 3, tz = o.y + Math.sin(P.cA) * 3, ty = baseY(o) + H * 0.6; cam.yaw = Math.atan2(tz - cam.z, tx - cam.x) - Math.PI / 2; cam.pitch = Math.atan2(cam.y - ty, Math.hypot(tx - cam.x, tz - cam.z));
    } else {
      const p = mundo(o, P.seat.x, P.seat.z); cam.x = p.x; cam.z = p.z; cam.y = baseY(o) + P.seat.y + extra; cam.yaw += d;   /* o olhar gira junto com o veículo */
    }
    if (view._vel) { view._vel.x = 0; view._vel.y = 0; view._vel.z = 0; } view._grounded = true;
  }

  // ─────────────────────────── 4. ônibus: embarcar no ponto, pedir parada, descer ───────────────────────────
  const TARIFA_ONIBUS = 5.3;   /* tarifa dos ônibus municipais de São Paulo desde 06/01/2026 */
  function portasDe(o) { const m = ODOnibus.modeloDe(o), sx = (+o.largura || m.L) / m.L, W = +o.profundidade || m.W; return { xs: m.portas.map((x) => x * sx).concat(m.art && m.portaReb != null ? [] : []), W, m, sx }; }
  function busNaPorta(view) {
    if (!window.ODOnibus) return null; const cam = view._camera; let melhor = null, bd = 2.0;
    ODOnibus.onibus.forEach((B) => {
      const o = B.o; if (!o || (B.fase !== 'parado' && B.fase !== 'abrindo') || (B.abert || 0) < 0.4 || o === view._carroControlado) return;
      const { xs, W } = portasDe(o); xs.forEach((x, i) => { const p = mundo(o, x, W / 2 + 0.6), d = Math.hypot(p.x - cam.x, p.z - cam.z); if (d < bd) { bd = d; melhor = { B, o, i, x }; } });
    });
    return melhor;
  }
  function assentoOnibus(B, o) {
    const m = ODOnibus.modeloDe(o), sx = (+o.largura || m.L) / m.L, W = +o.profundidade || m.W;
    if (B.assentos && B.assentos.length) {
      const ordem = B.assentos.map((a, i) => i).sort((a, b) => ((a * 7919) % 101) - ((b * 7919) % 101)), lista = ordem.map((i) => B.assentos[i]).filter((a) => (a[4] || 0) === 0);
      const a = lista[lista.length - 1]; if (a) return { x: a[0] - 0.1, y: a[1] + 0.78, z: a[2] };   /* o último banco a ser ocupado pelos passageiros simulados */
    }
    return { x: m.portas[0] * sx - 2.2, y: m.fl + 1.2, z: W * 0.25 };
  }
  function embarcarOnibus(view, r) {
    const { B, o } = r; if (!Carteira.pagar(TARIFA_ONIBUS, 'Passagem de ônibus (linha ' + ((ODOnibus.cfgDe(o) || {}).linha || '') + ')')) return;
    B.catAlvo += Math.PI / 2; ODOnibus.setPass(o, +1);
    embarcar(view, o, 'onibus', assentoOnibus(B, o)); EST.desce = false;
    toast('🚌 A bordo da linha ' + ODOnibus.cfgDe(o).linha + ' — E aperta o botão de parada (desce no próximo ponto).', 3200);
  }
  function descerOnibus(view) {
    const P = view._passageiro, o = P.o, { xs, W } = portasDe(o), x = xs.length > 1 ? xs[xs.length - 1] : xs[0];
    ODOnibus.setPass(o, -1); EST.desce = false; const B = ODOnibus.onibus.get(o.id); if (B) B.solicitada = false;
    desembarcar(view, x, W / 2 + 1.2); toast('🚏 Você desceu do ônibus.', 1600);
  }

  // ─────────────────────────── 5. táxi: rota no grafo das ruas ───────────────────────────
  const BANDEIRADA = 6.55, POR_KM = 4.8, POR_HORA = 55.5, BANDEIRA2 = 1.3;   /* tarifa oficial de São Paulo (vigente desde 11/08/2025): bandeirada R$ 6,55, R$ 4,80/km, hora parada R$ 55,50 (abaixo de 15 km/h); bandeira 2 = +30 % (20h–6h) */
  const horaJogo = () => { try { return window.TimeManager && TimeManager.hora ? TimeManager.hora() : new Date().getHours(); } catch (e) { return 12; } };
  const tarifa = (R) => (BANDEIRADA + (POR_KM * (R.bandeira === 2 ? BANDEIRA2 : 1)) * (R.dist / 1000) + POR_HORA * (R.tParado || 0) / 3600);
  const TX = { corrida: null };   /* corrida = { taxi, fase: 'indo'|'esperando'|'levando'|'chegou', destino: { nome, x, z }, pegar, alvoD, rota, dist, t0, tFase } */
  const EST = { desce: false, dicaAtiva: false };
  const chave = (Gr, s, dir) => Gr.segs.indexOf(s) + ':' + dir;
  /** Ponto da rede mais próximo de (x, z): { s, t, d }. */
  function pontoRede(Gr, x, z) {
    let melhor = null; Gr.segs.forEach((s) => { const p = ODTransito.projetar(s, x, z), t = cl(p.t, 0.5, s.len - 0.5), px = s.A.x + s.u.x * t, pz = s.A.z + s.u.z * t, d = Math.hypot(px - x, pz - z); if (!melhor || d < melhor.d) melhor = { s, t, d, x: px, z: pz, dir: p.l >= 0 ? 1 : -1 }; });   /* dir: o sentido cuja faixa fica do lado do ponto (mão direita) */
    return melhor;
  }
  /** Saídas de um cruzamento para quem chega pelo fim de (s, dir): reto, direita e retorno (as manobras do trânsito). */
  function saidas(s, dir) {
    const fim = s.fim[dir > 0 ? 'B' : 'A'], out = [];
    if (!fim) { out.push({ mv: 'retorno', s, dir: -dir, custo: 30 }); return out; }
    const C = fim.C, ops = C.segs.filter((x) => x.s !== s), hin = { x: s.u.x * dir, z: s.u.z * dir };
    const reto = ops.find((x) => x.eixo === fim.eixo && x.lado === -fim.lado); if (reto) out.push({ mv: 'reto', s: reto.s, dir: reto.ponta === 'A' ? 1 : -1, custo: 4 });
    const dir_ = ops.find((x) => { if (x.eixo === fim.eixo) return false; const ho = { x: x.s.u.x * (x.ponta === 'A' ? 1 : -1), z: x.s.u.z * (x.ponta === 'A' ? 1 : -1) }; return hin.x * ho.z - hin.z * ho.x > 0; });
    if (dir_) out.push({ mv: 'direita', s: dir_.s, dir: dir_.ponta === 'A' ? 1 : -1, custo: 8 });
    if (!C.emenda) out.push({ mv: 'retorno', s, dir: -dir, custo: 30 });   /* [379ª] emenda de duas ruas: só se segue em frente */
    return out;
  }
  /** Dijkstra sobre estados (segmento, sentido): do estado atual até um ponto { s, t } da rede. Devolve { mapa chave → manobra, dist }. */
  function planejar(Gr, de, alvo, livre) {
    const lado = livre ? 0 : (alvo.dir || 0), aceita = (d) => !lado || d === lado;   /* chegar pelo lado do passageiro/destino (faixa junto à calçada certa) */
    const fr = de.dir > 0 ? (alvo.t >= de.t - 0.5) : (alvo.t <= de.t + 0.5);
    if (de.s === alvo.s && fr && aceita(de.dir)) return { rota: new Map(), dist: Math.abs(alvo.t - de.t), outro: !!livre };
    const dist = new Map(), prev = new Map(), fila = [], k0 = chave(Gr, de.s, de.dir);
    dist.set(k0, de.dir > 0 ? de.s.len - de.t : de.t); fila.push({ k: k0, s: de.s, dir: de.dir, c: dist.get(k0) });
    let fimK = null, fimC = 1e12, visit = 0;
    while (fila.length && visit < 5000) {
      visit++; let bi = 0; for (let i = 1; i < fila.length; i++) if (fila[i].c < fila[bi].c) bi = i; const cur = fila.splice(bi, 1)[0];
      if (cur.c > (dist.get(cur.k) || 1e12) + 1e-6 || cur.c >= fimC) continue;
      saidas(cur.s, cur.dir).forEach((sd) => {
        const k = chave(Gr, sd.s, sd.dir);
        if (sd.s === alvo.s && aceita(sd.dir)) {   /* chega ao segmento do alvo pela ponta de entrada: o alvo está sempre à frente */
          const cT = cur.c + sd.custo + (sd.dir > 0 ? alvo.t : sd.s.len - alvo.t);
          if (cT < fimC) { fimC = cT; fimK = k; prev.set('#fim', { k: cur.k, mv: sd.mv, alvoK: k }); }
        }
        const c = cur.c + sd.custo + sd.s.len; if (c < (dist.get(k) || 1e12)) { dist.set(k, c); prev.set(k, { k: cur.k, mv: sd.mv }); fila.push({ k, s: sd.s, dir: sd.dir, c }); }
      });
    }
    if (!fimK) return lado ? planejar(Gr, de, alvo, true) : null;   /* sem rota pelo lado certo: aceita o outro lado */
    const rota = new Map(); let p = prev.get('#fim'); rota.set(p.k, p.mv); let k = p.k, guard = 0;
    while (k !== k0 && guard++ < 2000) { const q = prev.get(k); if (!q) break; rota.set(q.k, q.mv); k = q.k; }
    return { rota, dist: fimC, outro: !!livre };
  }
  const iaDe = (o) => (window.ODTransito && ODTransito.ia.get(o.id)) || null;
  function estadoAtual(Gr, o) { const ia = iaDe(o); if (ia && ia.modo === 'via') return { s: ia.s, dir: ia.dir, t: ia.t }; if (ia && ia.modo === 'cruz' && ia.prox) return { s: ia.prox.s, dir: ia.prox.dir, t: ia.prox.t }; const r = ODTransito.iniciarCarro ? ODTransito.iniciarCarro(Gr, o) : null; return r ? { s: r.s, dir: r.dir, t: r.t } : null; }
  function replanejar(R) {
    if (R && R.modoEst) return true;   /* [366ª] pelas estradas: a rota é dos trechos (dirigirEst366) */
    const Gr = ODTransito.grafo(); if (!Gr) return false; const de = estadoAtual(Gr, R.taxi); if (!de) return false;
    if (R.sig && R.sig !== Gr.sig) { const a = pontoRede(Gr, R.pegarXZ.x, R.pegarXZ.z), b = pontoRede(Gr, R.alvoXZ.x, R.alvoXZ.z); if (a) R.pegar = { s: a.s, t: a.t, dir: a.dir }; if (b) R.alvoD = { s: b.s, t: b.t, dir: b.dir }; }   /* ruas mudaram: os pontos voltam a ser projetados */
    const alvo = R.fase === 'indo' ? R.pegar : R.alvoD, pl = planejar(Gr, de, alvo); if (!pl) return false;
    R.rota = pl.rota; R.sig = Gr.sig; R.restante = pl.dist; R._outroLado = pl.outro && !!alvo.dir; const ia = iaDe(R.taxi); if (ia) ia.plano = null; return true;
  }
  /** Manobra planejada para o cruzamento no fim do segmento atual (chamada pelo trânsito). */
  function manobra(o, C, ia) { const R = o._taxiCorrida; if (!R || !R.rota) return null; const Gr = ODTransito.grafo(); return (Gr && R.rota.get(chave(Gr, ia.s, ia.dir))) || null; }
  /** Limite de velocidade do táxi (parar no passageiro e no destino); fora da rota → recalcula. */
  function limite(o, ia, dt) {
    const R = o._taxiCorrida; if (!R) return null;
    if (R.fase === 'esperando' || R.fase === 'chegou') { ia.v = 0; return -1; }
    if (R.fase === 'levando') { if (Math.abs(ia.v) < 4.17) R.tParado = (R.tParado || 0) + dt; else R.dist += Math.abs(ia.v) * dt; }   /* abaixo de 15 km/h o taxímetro conta tempo, não distância */
    if (ia.modo !== 'via') return null;
    if (ia.k !== ia.s.faixas.length - 1 && !R._faixaOk) { ia.k = ia.s.faixas.length - 1; R._faixaOk = true; }   /* começa já na faixa da direita */
    const alvo = R.fase === 'indo' ? R.pegar : R.alvoD;
    if (ia.s === alvo.s && (!alvo.dir || ia.dir === alvo.dir || R._outroLado)) {
      const d = (alvo.t - ia.t) * ia.dir;
      if (d > -1.5) { if (d < 0.9 && ia.v < 0.6) chegou(R); return Math.sqrt(2 * 2.2 * Math.max(0, d)); }
    }
    const Gr = ODTransito.grafo(); if (Gr && (R.sig !== Gr.sig || (!R.rota.has(chave(Gr, ia.s, ia.dir)) && (performance.now() - (R._tRep || 0) > 1000)))) { R._tRep = performance.now(); replanejar(R); }
    return null;
  }
  function chegou(R) {
    const view = V3();
    if (R.fase === 'indo') { R.fase = 'esperando'; R.tFase = performance.now(); toast('🚕 O táxi chegou — vá até ele e aperte E para embarcar.', 3600); return; }
    if (R.fase === 'levando') {
      R.fase = 'chegou'; R.tFase = performance.now(); const km = R.dist / 1000, total = tarifa(R); R.total = total;
      const s = Carteira.saldo(), pago = Math.min(s, total); Carteira.definir(s - pago);
      toast('🚕 Chegamos: ' + R.destino.nome + ' — ' + (Math.round(km * 100) / 100).toFixed(2).replace('.', ',') + ' km · ' + reais(total) + (pago + 1e-6 < total ? ' (pagou ' + reais(pago) + ' — saldo zerado)' : ' · saldo ' + reais(s - pago)), 4200);
      setTimeout(() => { if (view && view._passageiro && view._passageiro.o === R.taxi) sairDoTaxi(view); encerrar(R); }, 1300);
    }
  }
  function sairDoTaxi(view) { const P = view._passageiro, o = P.o, W = (+o.profundidade || 1.78); desembarcar(view, -0.5, W / 2 + 0.9); }   /* desce do lado direito (calçada) */
  /** A corrida fica numa propriedade NÃO enumerável do objeto: não vai para o mapa salvo nem para cópias JSON (tem referência circular). */
  function marcar(o, R) { if (!Object.getOwnPropertyDescriptor(o, '_taxiCorrida')) Object.defineProperty(o, '_taxiCorrida', { value: null, writable: true, configurable: true, enumerable: false }); o._taxiCorrida = R; }
  function encerrar(R) { if (!R) return; const o = R.taxi; if (o && R.modoEst && R._autoAntes != null && o.veiculo) o.veiculo.autonomo = R._autoAntes; if (o) { marcar(o, null); o._taxiOcupado = false; o._rodandoSozinho = true; } if (TX.corrida === R) TX.corrida = null; const v = V3(); if (v) esconderHud(v); }
  function cancelar() { const R = TX.corrida; if (!R) return; const v = V3(); if (v && v._passageiro && v._passageiro.o === R.taxi) { if (Math.abs(R.taxi._velocidade || 0) > 0.5) { toast('Espere o táxi parar.', 1200); return; } sairDoTaxi(v); } encerrar(R); toast('Corrida cancelada.', 1400); }

  /** Escolhe (ou coloca) um táxi e manda buscar o jogador. */
  function chamar(dest) {
    const view = V3(), map = view && view._map, Gr = window.ODTransito && ODTransito.grafo();
    if (!view || !map || !view._camera) return;
    /* [366ª] "Táxi (T) diz 'Não há ruas...' mesmo havendo estradas — qualquer rua/estrada/avenida/estrada de chão deve funcionar": as estradas
       em traçado livre (rua, avenida, rodovia, rodovia duplicada, estrada de chão) não entravam no grafo das Vias urbanas. Agora, se o jogador
       está mais perto de uma estrada (ou não há Vias urbanas), o táxi anda pelas estradas — ver chamarEst366. */
    { const cam0 = view._camera, pr = Gr && Gr.segs.length ? pontoRede(Gr, cam0.x, cam0.z) : null, ne = noEst366(map, cam0.x, cam0.z);
      if (ne && (!pr || ne.d + 0.5 < pr.d || pr.d > 60)) { if (TX.corrida) cancelar(); chamarEst366(view, map, dest, ne); return; } }
    if (!Gr || !Gr.segs.length) { toast('🚕 Não há ruas nem estradas no mapa para o táxi andar (Vias urbanas: rua/avenida e cruzamentos; ou Estrada em traçado livre).', 3600); return; }
    if (TX.corrida) cancelar();
    const cam = view._camera, pegar = pontoRede(Gr, cam.x, cam.z), alvoD = pontoRede(Gr, dest.x, dest.z);
    if (!pegar || pegar.d > 60) { toast('🚕 Vá até uma rua (a menos de 60 m) para chamar o táxi.', 2600); return; }
    if (!alvoD) { toast('🚕 O destino não tem rua por perto.', 2400); return; }
    const VE = window.ObjDetVeiculos, livres = (map.objects || []).filter((o) => o.tipo === 'carro' && OD.modeloDe(o) === 'taxi' && o !== view._carroControlado && !o._taxiCorrida && !(VE && VE.estadoDe(o).nivel >= 3) && ODTransito.segDe(Gr, o.x, o.y));
    let taxi = null, bd = 1e12; livres.forEach((o) => { const d = Math.hypot(o.x - cam.x, o.y - cam.z); if (d < bd) { bd = d; taxi = o; } });
    const plano = { destino: dest, pegar: { s: pegar.s, t: pegar.t, dir: pegar.dir }, alvoD: { s: alvoD.s, t: alvoD.t, dir: alvoD.dir }, pegarXZ: { x: pegar.x, z: pegar.z }, alvoXZ: { x: alvoD.x, z: alvoD.z } };
    if (taxi) { iniciarCorrida(taxi, plano); toast('🚕 Táxi a caminho (' + Math.round(bd) + ' m) — destino: ' + dest.nome, 3000); return; }
    const id = colocarTaxi(Gr, pegar, map); if (!id) { toast('🚕 Não consegui colocar um táxi na rua.', 2400); return; }
    TX.espera = { id, plano, t: performance.now() };   /* o 3D recria a cena com o táxi novo; a corrida começa quando ele aparecer (quadro) */
  }
  function iniciarCorrida(taxi, plano) {
    const R = Object.assign({ taxi, fase: 'indo', rota: new Map(), dist: 0, t0: performance.now(), tFase: performance.now() }, plano);
    marcar(taxi, R); taxi._taxiOcupado = true; taxi._rodandoSozinho = false; TX.corrida = R;
    if (window.ODTransito) ODTransito.ia.delete(taxi.id);   /* a IA recomeça na faixa atual, já com a rota */
    if (R.modoEst) { iniciarEst366(R); return R; }   /* [366ª] pelas estradas em traçado livre */
    replanejar(R);
    return R;
  }
  function colocarTaxi(Gr, pegar, map) {
    if (!window.app || !app.ops || !app.ops.object) return null;
    /* um segmento a 40–250 m do passageiro (senão, o mesmo segmento, 40 m antes) */
    let s = null, t = 0; const cand = Gr.segs.filter((q) => q !== pegar.s && q.len > 12).map((q) => ({ q, d: Math.hypot((q.A.x + q.B.x) / 2 - pegar.x, (q.A.z + q.B.z) / 2 - pegar.z) })).filter((c) => c.d > 40 && c.d < 250).sort((a, b) => a.d - b.d);
    if (cand.length) { s = cand[0].q; t = s.len / 2; } else { s = pegar.s; t = pegar.t > s.len / 2 ? Math.max(1, pegar.t - 40) : Math.min(s.len - 1, pegar.t + 40); }
    const dir = 1, k = s.faixas.length - 1, p = ODTransito.pontoFaixa(s, dir, k, t);
    let px; try { px = app.ops.object.add('carro', { modelo: 'taxi', location: [p.x, -p.z], name: 'Táxi' }); } catch (e) { return null; }
    const o = px && (px._r || px._ref0), id = (o && o.id) || (px && px.id); if (!id) return null; const ang = Math.atan2(s.u.z * dir, s.u.x * dir);
    if (o) o.angulo = ang; if (window.InfraTipos && InfraTipos.paraTodos) InfraTipos.paraTodos(id, (x) => { x.angulo = ang; });
    TX.anguloNovo = { id, ang };
    toast('🚕 Um táxi foi colocado na rua mais próxima e vem buscar você (fica no mapa; pode apagar depois).', 3200);
    return id;
  }
  function embarcarTaxi(view, R) {
    const o = R.taxi, VS = window.CarroSistema && CarroSistema.S && CarroSistema.S.vPorId && CarroSistema.S.vPorId.get(o.id), G = VS && VS.G, W = +o.profundidade || 1.78;
    const seat = G ? { x: G.xb - 0.52, y: G.yb + 1.1, z: G.W * 0.2 } : { x: -0.55, y: 1.25, z: W * 0.2 };
    embarcar(view, o, 'taxi', seat); R.fase = 'levando'; R.dist = 0; R.tParado = 0; R.tFase = performance.now(); R._faixaOk = false; const h = horaJogo(); R.bandeira = h >= 20 || h < 6 ? 2 : 1;
    replanejar(R); toast('🚕 Embarcou. Destino: ' + R.destino.nome + ' — E: "pode parar aqui".', 3000);
  }

  // ─────────────────────────── 5b. [366ª] táxi pelas estradas em traçado livre ───────────────────────────
  const TRc = () => window.Tracado, ESc = () => window.Estradas;
  const estradas366 = (map) => (map && map.objects || []).filter((o) => o.tipo === 'estrada' && !o.oculto && OD.modeloDe(o) !== 'ferrovia');
  /** Ponto de estrada mais próximo de (x, z), em até meia largura + 60 m: { e, s, d } */
  function noEst366(map, x, z, folga) {
    const T = TRc(), E = ESc(); if (!T || !E || !map) return null; let best = null;
    estradas366(map).forEach((e) => { let r = null; try { r = T.maisProximoMundo(e, x, z); } catch (er) { r = null; } if (!r) return; const d = Math.max(0, r.d - E.larguraDe(e) / 2); if (d <= (folga == null ? 60 : folga) && (!best || d < best.d)) best = { e, s: r.s, d }; });
    return best;
  }
  function pontaEst366(e, fim) { const T = TRc(), A = T.amostrar(e, 1), p = T.noS(A, fim ? A.L : 0); return T.paraMundo(e, p.x, p.z); }
  /** Trechos (legs) de (e0, s0) até (eT, sT), passando pelas estradas ligadas pelas pontas (até 6 m), como o trânsito das estradas. */
  function rotaEst366(map, e0, s0, eT, sT) {
    const T = TRc(), Ls = (e) => T.amostrar(e, 1).L;
    if (e0 === eT) return [{ e: e0, s0, s1: sT, dir: sT >= s0 ? 1 : -1 }];
    const ests = estradas366(map), pontas = new Map(); ests.forEach((e) => pontas.set(e, [pontaEst366(e, false), pontaEst366(e, true)]));
    const viz = (e) => { const out = [], pe = pontas.get(e); ests.forEach((e2) => { if (e2 === e) return; const p2 = pontas.get(e2); [0, 1].forEach((a) => [0, 1].forEach((b) => { if (Math.hypot(pe[a].x - p2[b].x, pe[a].z - p2[b].z) < 6) out.push({ e2, sai: a, entra: b }); })); }); return out; };
    const prev = new Map([[e0, null]]), fila = [e0];
    while (fila.length) { const e = fila.shift(); if (e === eT) break; viz(e).forEach((v) => { if (!prev.has(v.e2)) { prev.set(v.e2, { e, sai: v.sai, entra: v.entra }); fila.push(v.e2); } }); }
    if (!prev.has(eT)) return null;
    const cad = []; let e = eT; while (e !== e0) { const p = prev.get(e); cad.unshift({ e, de: p.e, sai: p.sai, entra: p.entra }); e = p.e; }
    const legs = []; let sCur = s0, eCur = e0;
    cad.forEach((c) => { const sFim = c.sai ? Ls(eCur) : 0; legs.push({ e: eCur, s0: sCur, s1: sFim, dir: sFim >= sCur ? 1 : -1 }); eCur = c.e; sCur = c.entra ? Ls(eCur) : 0; });
    legs.push({ e: eCur, s0: sCur, s1: sT, dir: sT >= sCur ? 1 : -1 });
    return legs;
  }
  function chamarEst366(view, map, dest, pegarE) {
    const alvoE = noEst366(map, dest.x, dest.z, 200); if (!alvoE) { toast('🚕 O destino não tem rua nem estrada por perto (até 200 m).', 2600); return; }
    if (pegarE.d > 60) { toast('🚕 Vá até uma rua ou estrada (a menos de 60 m) para chamar o táxi.', 2600); return; }
    const plano = { destino: dest, modoEst: true, pegarE: { e: pegarE.e, s: pegarE.s }, alvoE: { e: alvoE.e, s: alvoE.s } };
    /* táxi livre numa estrada ligada */
    const VE = window.ObjDetVeiculos, livres = (map.objects || []).filter((o) => o.tipo === 'carro' && OD.modeloDe(o) === 'taxi' && o !== view._carroControlado && !o._taxiCorrida && !(VE && VE.estadoDe(o).nivel >= 3));
    let taxi = null, bd = 1e12; livres.forEach((o) => { const n = noEst366(map, o.x, o.y, 3); if (!n) return; const d = Math.hypot(o.x - view._camera.x, o.y - view._camera.z); if (d < bd && rotaEst366(map, n.e, n.s, pegarE.e, pegarE.s)) { bd = d; taxi = o; } });
    if (taxi) { iniciarCorrida(taxi, plano); toast('🚕 Táxi a caminho pela estrada (' + Math.round(bd) + ' m) — destino: ' + dest.nome, 3000); return; }
    if (!window.app || !app.ops || !app.ops.object) { toast('🚕 Não consegui colocar um táxi na estrada.', 2400); return; }
    const T = TRc(), A = T.amostrar(pegarE.e, 1), sT = pegarE.s > 120 ? pegarE.s - 120 : Math.min(A.L, pegarE.s + 120), q = T.noS(A, sT), w = T.paraMundo(pegarE.e, q.x, q.z);
    let px; try { px = app.ops.object.add('carro', { modelo: 'taxi', location: [w.x, -w.z], name: 'Táxi' }); } catch (e) { px = null; }
    const o = px && (px._r || px._ref0), id = (o && o.id) || (px && px.id); if (!id) { toast('🚕 Não consegui colocar um táxi na estrada.', 2400); return; }
    TX.espera = { id, plano, t: performance.now() };
    toast('🚕 Um táxi foi colocado na estrada e vem buscar você (fica no mapa; pode apagar depois).', 3200);
  }
  function iniciarEst366(R) {
    const map = V3() && V3()._map, o = R.taxi, n = noEst366(map, o.x, o.y, 8);
    if (!n) { toast('🚕 O táxi não está numa estrada.', 2400); encerrar(R); return; }
    const legs = rotaEst366(map, n.e, n.s, R.pegarE.e, R.pegarE.s); if (!legs) { toast('🚕 O táxi não tem caminho pelas estradas até você.', 2600); encerrar(R); return; }
    R.legs = legs; R.li = 0; R.s = n.s; R.v = 0; R.rota = new Map([['estrada', 'est']]);
    if (o.veiculo) { R._autoAntes = !!o.veiculo.autonomo; o.veiculo.autonomo = false; }
    try { const E = ESc(); if (E && E.ia) E.ia.delete(o.id); } catch (e) { /* ignora */ }
  }
  function dirigirEst366(R, dt, view) {
    const T = TRc(), E = ESc(), o = R.taxi; if (!T || !E || !R.legs) return;
    dt = Math.min(dt || 0.016, 0.1);
    if (R.fase === 'esperando' || R.fase === 'chegou') { R.v = 0; o._velocidade = 0; return; }
    if (R.fase === 'levando' && !R._rotaDest) {   /* embarcou: rota até o destino */
      const map = view._map, legs = rotaEst366(map, R.legs[R.li].e, R.s, R.alvoE.e, R.alvoE.s); R._rotaDest = true;
      if (!legs) { toast('🚕 Sem caminho pelas estradas até o destino.', 2400); R.fase = 'chegou'; chegou(Object.assign(R, { fase: 'levando' })); return; }
      R.legs = legs; R.li = 0;
    }
    let L = R.legs[R.li]; const e = L.e, A = T.amostrar(e, 1), S = E.secao(e), p = T.noS(A, R.s), pf = T.noS(A, R.s + L.dir * 25);
    const resto = (L.s1 - R.s) * L.dir, restoTotal = resto + R.legs.slice(R.li + 1).reduce((a, x) => a + Math.abs(x.s1 - x.s0), 0);
    let vmax = Math.min(S.vmax, Math.sqrt(2.2 * Math.max(8, p.R)), Math.sqrt(2.2 * Math.max(8, pf.R)) + 1.5, Math.sqrt(2 * 2.2 * Math.max(0, restoTotal)));
    R.v = R.v < vmax ? Math.min(vmax, R.v + 2.4 * dt) : Math.max(vmax, R.v - 7 * dt);
    R.s += L.dir * R.v * dt; if (R.fase === 'levando') { if (R.v < 4.17) R.tParado = (R.tParado || 0) + dt; else R.dist += R.v * dt; }
    if ((L.s1 - R.s) * L.dir <= 0) {
      if (R.li < R.legs.length - 1) { R.li++; L = R.legs[R.li]; R.s = L.s0; }
      else { R.s = L.s1; R.v = 0; o._velocidade = 0; chegou(R); if (R.fase === 'esperando') R._rotaDest = false; }
    }
    const A2 = T.amostrar(L.e, 1), q = T.noS(A2, R.s), dl = L.dir, t = (() => { const a = L.e.angulo || 0, tx = q.tx * dl, tz = q.tz * dl; return { x: tx * Math.cos(a) - tz * Math.sin(a), z: tx * Math.sin(a) + tz * Math.cos(a) }; })();
    const n = { x: -t.z, z: t.x }, off = (E.secao(L.e).faixas || [1.75])[0], w = T.paraMundo(L.e, q.x, q.z);
    const ang = Math.atan2(t.z, t.x), dA = ((ang - (o.angulo || 0) + Math.PI * 3) % TAU) - Math.PI;
    o.x = w.x + n.x * off; o.y = w.z + n.z * off; o.angulo = (o.angulo || 0) + dA; o._velocidade = R.v; o._direcao = cl(dA / Math.max(dt, 1e-3) * 0.25, -0.5, 0.5);
    const yEl = q.y + (+L.e.elevacao || 0); o.elevacao = Math.abs(yEl) > 0.05 ? +yEl.toFixed(3) : 0; o._arfagem = Math.atan(q.rampa * dl);
  }

  // ─────────────────────────── 6. escolha do destino ───────────────────────────
  const SEM_DESTINO = { 'via-urbana': 1, carro: 1, onibus: 1, pedestre: 1, semaforo: 1, poste: 1, 'vaga-estacionamento': 1, piso: 1, telha: 1, arvore: 1, 'folha-papel': 1, 'robo-policial': 1, 'drone-patrulha': 1 };
  function rotuloDe(o) {
    if (o.nome) return String(o.nome); const d = OD.REG[o.tipo], m = d && d.modelos && d.modelos[OD.modeloDe(o)];
    const r = (m && m.rotulo) || (d && d.rotulo) || (window.InfraTipos && InfraTipos.get && (InfraTipos.get(o.tipo) || {}).rotulo) || o.tipo; return String(r).split(' — ')[0].split(' · ').pop();
  }
  function destinos(map, cam) {
    return (map.objects || []).filter((o) => !SEM_DESTINO[o.tipo] && !o.oculto && (o.nome || (+o.largura || 0) * (+o.profundidade || 0) >= 30)).map((o) => ({ o, nome: rotuloDe(o), x: o.x, z: o.y, d: Math.hypot(o.x - cam.x, o.y - cam.z) })).sort((a, b) => a.d - b.d);
  }
  function abrirEscolha(view) {
    const w = wrapDe(view); if (!w || !view._map) return; if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) { /* ignora */ }
    let el = w.querySelector('.taxi-escolha'); if (el) el.remove(); el = document.createElement('div'); el.className = 'taxi-escolha';
    el.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);z-index:60;width:min(420px,92%);max-height:70%;display:flex;flex-direction:column;gap:6px;background:rgba(17,24,39,.94);color:#f9fafb;border:1px solid #facc15;border-radius:10px;padding:10px;font:13px system-ui,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.5)';
    const lista = destinos(view._map, view._camera);
    el.innerHTML = '<div style="display:flex;align-items:center;gap:8px"><b style="font-size:15px">🚕 Chamar táxi — para onde?</b><span style="flex:1"></span><span style="opacity:.8">💰 ' + Carteira.texto() + '</span><button type="button" data-x style="background:none;border:0;color:#f9fafb;font-size:18px;cursor:pointer">×</button></div>'
      + '<input type="text" placeholder="Buscar destino (nome ou tipo)…" style="padding:6px 8px;border-radius:6px;border:1px solid #4b5563;background:#111827;color:#f9fafb">'
      + '<div data-l style="overflow:auto;display:flex;flex-direction:column;gap:2px"></div>'
      + '<div style="font-size:11px;opacity:.75">Bandeirada ' + reais(BANDEIRADA) + ' + ' + reais(POR_KM) + '/km (bandeira 2, das 20h às 6h: +30 %) + ' + reais(POR_HORA) + '/h abaixo de 15 km/h. O táxi vem pela rota mais curta das ruas e para ao seu lado; aperte E perto dele para embarcar.</div>';
    w.appendChild(el);
    const inp = el.querySelector('input'), L = el.querySelector('[data-l]');
    const desenhar = () => {
      const q = inp.value.trim().toLowerCase(), it = lista.filter((x) => !q || x.nome.toLowerCase().includes(q) || x.o.tipo.toLowerCase().includes(q)).slice(0, 60);
      L.innerHTML = it.length ? it.map((x, i) => '<button type="button" data-i="' + lista.indexOf(x) + '" style="text-align:left;padding:6px 8px;border-radius:6px;border:0;background:' + (i % 2 ? '#1f2937' : '#273244') + ';color:#f9fafb;cursor:pointer;display:flex;gap:8px"><span style="flex:1">' + esc(x.nome) + '</span><span style="opacity:.7">' + (x.d >= 1000 ? (x.d / 1000).toFixed(1).replace('.', ',') + ' km' : Math.round(x.d) + ' m') + '</span></button>').join('') : '<div style="opacity:.7;padding:8px">Nenhum destino. Dê um nome a um objeto do mapa (painel do objeto) para ele aparecer aqui.</div>';
    };
    desenhar(); inp.addEventListener('input', desenhar); setTimeout(() => inp.focus(), 30);
    inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') el.remove(); if (e.key === 'Enter') { const b = L.querySelector('[data-i]'); if (b) b.click(); } });
    el.querySelector('[data-x]').onclick = () => el.remove();
    L.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (!b) return; const x = lista[+b.dataset.i]; el.remove(); chamar({ nome: x.nome, x: x.x, z: x.z, id: x.o.id }); });
  }

  // ─────────────────────────── 7. HUD (taxímetro / ônibus) e dica de embarque ───────────────────────────
  const wrapDe = (view) => view && view._container && (view._container.querySelector('.view3d-wrap') || view._container);
  function hud(view) { const w = wrapDe(view); if (!w) return null; let h = w.querySelector('.pass-hud'); if (!h) { h = document.createElement('div'); h.className = 'pass-hud'; h.style.cssText = 'position:absolute;left:12px;top:56px;z-index:40;min-width:210px;max-width:280px;background:rgba(17,24,39,.85);color:#f9fafb;border-left:3px solid #facc15;border-radius:8px;padding:8px 10px;font:12px/1.45 system-ui,sans-serif;pointer-events:auto'; w.appendChild(h); h.addEventListener('click', (e) => { if (e.target.closest('[data-cancelar]')) cancelar(); }); } h.style.display = ''; return h; }
  function esconderHud(view) { const w = wrapDe(view), h = w && w.querySelector('.pass-hud'); if (h) h.style.display = 'none'; }
  function atualizarHud(view) {
    const P = view._passageiro, R = TX.corrida;
    if (P && P.tipo === 'onibus') {
      const o = P.o, B = window.ODOnibus && ODOnibus.onibus.get(o.id), c = ODOnibus.cfgDe(o), h = hud(view); if (!h) return;
      h.innerHTML = '<b>🚌 Linha ' + esc(c.linha) + ' — ' + esc(c.nome) + '</b><br>' + Math.round(Math.abs(o._velocidade || 0) * 3.6) + ' km/h · ' + (c.passageiros || 0) + ' passageiros' + (B && B.fase !== 'rodando' ? ' · no ponto' : '')
        + '<br>' + (EST.desce ? '🔔 <b>PARADA SOLICITADA</b> — desce no próximo ponto' : 'E: apertar o botão de parada') + '<br>💰 ' + Carteira.texto() + '<br><span style="opacity:.75">C: câmera de fora / no banco</span>';
      return;
    }
    if (R) {
      const h = hud(view); if (!h) return; const km = R.dist / 1000, fase = { indo: '🚕 Táxi a caminho', esperando: '🚕 Táxi esperando você (E perto dele)', levando: '🚕 Em corrida', chegou: '🚕 Chegou' }[R.fase];
      const d = Math.hypot(R.taxi.x - view._camera.x, R.taxi.y - view._camera.z);
      h.innerHTML = '<b>' + fase + '</b><br>Destino: ' + esc(R.destino.nome) + (R.fase === 'indo' || R.fase === 'esperando' ? '<br>Táxi a ' + Math.round(d) + ' m' : '<br>Taxímetro: ' + (Math.round(km * 100) / 100).toFixed(2).replace('.', ',') + ' km · <b>' + reais(R.total != null ? R.total : tarifa(R)) + '</b> · bandeira ' + (R.bandeira || 1))
        + '<br>💰 ' + Carteira.texto() + (R.fase !== 'chegou' ? ' · <a href="#" data-cancelar style="color:#fca5a5">cancelar</a>' : '') + (R.fase === 'levando' ? '<br><span style="opacity:.75">E: "pode parar aqui" · C: câmera de fora / no banco</span>' : '');
      return;
    }
    esconderHud(view);
  }
  function dica(view) {
    const w = wrapDe(view); if (!w) return; let d = w.querySelector('.pass-dica'); let txt = null;
    if (!view._carroControlado && !view._passageiro && view._dicaE318 !== 'interacao') {   /* [318ª] uma opção de E por vez */
      const r = busNaPorta(view); if (r) txt = 'Embarcar na linha ' + esc(ODOnibus.cfgDe(r.o).linha) + ' (' + reais(TARIFA_ONIBUS) + ')';
      const R = TX.corrida; if (!txt && R && R.fase === 'esperando' && window.CarroSistema && CarroSistema.distCaixa(R.taxi, view._camera.x, view._camera.z) < 2.5) txt = 'Embarcar no táxi';
    }
    EST.dicaAtiva = !!txt;
    if (!txt) { if (d) d.style.display = 'none'; return; }
    if (!d) { d = document.createElement('div'); d.className = 'pass-dica'; d.style.cssText = 'position:absolute;left:50%;top:64%;transform:translateX(-50%);z-index:41;background:rgba(17,24,39,.85);color:#fff;padding:5px 10px;border-radius:6px;font:13px system-ui,sans-serif;pointer-events:none'; w.appendChild(d); }
    d.innerHTML = '<kbd style="background:#facc15;color:#111;border-radius:4px;padding:0 5px;margin-right:6px;font-weight:700">E</kbd>' + txt; d.style.display = '';
  }

  // ─────────────────────────── 8. teclas ───────────────────────────
  /** E a pé (chamado pelo sistema do carro antes de procurar carro para dirigir): ônibus no ponto ou táxi esperando. */
  function tentarE(view) {
    if (view._carroControlado || view._passageiro) return false;
    const r = busNaPorta(view); if (r) { embarcarOnibus(view, r); return true; }
    const R = TX.corrida; if (R && R.fase === 'esperando' && window.CarroSistema && CarroSistema.distCaixa(R.taxi, view._camera.x, view._camera.z) < 2.5) { embarcarTaxi(view, R); return true; }
    return false;
  }
  window.addEventListener('keydown', (e) => {
    const view = V3(); if (!view || !view._engine || e.ctrlKey || e.altKey || e.metaKey) return; if (window.Foco3D && Foco3D.ativo) return;   /* [377ª] com o foco numa máquina (pilotando o drone, no computador…) o T não chama táxi */
    const tag = (e.target && e.target.tagName) || ''; if (/INPUT|TEXTAREA|SELECT/.test(tag) || (e.target && e.target.isContentEditable)) return;
    if (!view._container || !view._container.isConnected || view._container.offsetParent === null) return;
    const P = view._passageiro, para = () => { e.preventDefault(); e.stopPropagation(); };
    if (P) {
      if (/^Key[WASD]$|^Space$|^Arrow/.test(e.code)) { para(); return; }   /* sentado no veículo: não anda */
      if (e.code === 'KeyC' && !e.repeat) { para(); P.cam = P.cam === 1 ? 0 : 1; P.cA = null; if (!P.cam) { view._camera.yaw = (P.o.angulo || 0) - Math.PI / 2; view._camera.pitch = -0.05; } toast(P.cam ? '📷 Câmera de fora' : '📷 Câmera no banco', 1000); return; }
      if (e.code !== 'KeyE' || e.repeat) return; para();
      /* [379ª] CAUSA de a corrida acabar na hora em que começava: o mesmo aperto do E que embarca (js/objetos/od-carro-sistema.js, também na janela) chegava aqui
         já com o passageiro sentado e valia como "pode parar aqui" no táxi, ou como descer, no ônibus com a porta aberta. */
      if (performance.now() - (EST.tEmbarque || 0) < 350) return;
      if (P.tipo === 'onibus') {
        const B = ODOnibus.onibus.get(P.o.id);
        if (B && (B.fase === 'parado' || B.fase === 'abrindo') && B.abert > 0.5) descerOnibus(view);
        else { EST.desce = !EST.desce; if (B) B.solicitada = EST.desce; toast(EST.desce ? '🔔 Parada solicitada — você desce no próximo ponto.' : 'Parada cancelada.', 1800); }
      } else if (P.tipo === 'taxi') {
        const R = TX.corrida; if (R && R.fase === 'levando' && R.modoEst) { const L = R.legs && R.legs[R.li]; if (L) { const d = Math.max(6, (R.v * R.v) / (2 * 2.2) + 2); L.s1 = R.s + L.dir * d; R.legs.length = R.li + 1; R.destino = Object.assign({}, R.destino, { nome: R.destino.nome + ' (parou antes)' }); toast('🚕 "Pode parar aqui."', 1400); } }
        else if (R && R.fase === 'levando') { R.alvoD = (() => { const ia = iaDe(R.taxi); if (!ia || ia.modo !== 'via') return R.alvoD; const t = cl(ia.t + ia.dir * Math.max(6, (ia.v * ia.v) / (2 * 2.2) + 2), 0.5, ia.s.len - 0.5); R.alvoXZ = { x: ia.s.A.x + ia.s.u.x * t, z: ia.s.A.z + ia.s.u.z * t }; return { s: ia.s, t }; })(); R.rota = new Map(); R.destino = Object.assign({}, R.destino, { nome: R.destino.nome + ' (parou antes)' }); toast('🚕 "Pode parar aqui."', 1400); }
      }
      return;
    }
    if (e.code === 'KeyT' && !e.repeat && !view._carroControlado && !view._sentado) { para(); abrirEscolha(view); }
  }, true);

  // ─────────────────────────── 9. por quadro ───────────────────────────
  function ganchoUpdate() {
    const V = V3(); if (!V || !V._update || V._passTaxi) return; V._passTaxi = true;
    const u0 = V._update; V._update = function () { const r = u0.apply(this, arguments); try { if (this._passageiro) posicionarPassageiro(this); sincronizarMaquina(this); } catch (e) { /* nunca derruba o 3D */ } return r; };
    const s0 = V._sairDoCarro; V._sairDoCarro = function () {   /* desce do lado certo: ônibus pela porta da frente (direita); veículos largos um pouco mais longe */
      const o = this._carroControlado, r = s0.apply(this, arguments);
      try {
        if (o && o.tipo === 'onibus' && window.ODOnibus) { const { xs, W } = portasDe(o), p = mundo(o, xs[0], W / 2 + 0.9), y = this._surfaceHeightAt ? this._surfaceHeightAt(p.x, p.z, baseY(o) + 0.5) : baseY(o); Object.assign(this._camera, { x: p.x, z: p.z, y: y + (this.EYE_HEIGHT || 1.65) }); o._portaAberta = false; }
        else if (o) { const W = Math.min(+o.largura || 2, +o.profundidade || 2); if (W > 1.95) { const p = mundo(o, 0, -(W / 2 + 0.8)), y = this._surfaceHeightAt ? this._surfaceHeightAt(p.x, p.z, baseY(o) + 0.5) : baseY(o); Object.assign(this._camera, { x: p.x, z: p.z, y: y + (this.EYE_HEIGHT || 1.65) }); } }
      } catch (e) { /* ignora */ }
      return r;
    };
  }
  let tDica = 0;
  function quadro(dt, view) {
    if (!view) return; ganchoUpdate();
    const P = view._passageiro;
    if (P && (!P.o || !(view._map && (view._map.objects || []).includes(P.o)))) { view._passageiro = null; esconderHud(view); }   /* veículo apagado */
    if (P && P.tipo === 'onibus' && window.ODOnibus) {
      const B = ODOnibus.onibus.get(P.o.id);
      if (B && EST.desce) { B.solicitada = true; if ((B.fase === 'parado') && B.abert > 0.8) descerOnibus(view); }
    }
    if (TX.espera) {
      const o = view._map && (view._map.objects || []).find((q) => q.id === TX.espera.id);
      if (o) { if (TX.anguloNovo && TX.anguloNovo.id === o.id) o.angulo = TX.anguloNovo.ang; const pl = TX.espera.plano; TX.espera = null; iniciarCorrida(o, pl); }
      else if (performance.now() - TX.espera.t > 12000) { TX.espera = null; toast('🚕 O táxi novo não apareceu no 3D.', 2200); }
    }
    const R = TX.corrida;
    if (R && R.modoEst && R.taxi) { try { dirigirEst366(R, dt, view); } catch (e) { console.warn('[taxi estrada]', e); } }
    if (R) {
      if (!R.taxi || !(view._map && (view._map.objects || []).includes(R.taxi))) { TX.corrida = null; }
      else if (R.fase === 'esperando' && performance.now() - R.tFase > 120000) { toast('🚕 O táxi cansou de esperar e foi embora.', 2400); encerrar(R); }
      else if (R.fase === 'indo' && !R.rota.size && R.taxi._velocidade === 0 && performance.now() - R.t0 > 4000 && !iaDe(R.taxi)) { toast('🚕 O táxi não está numa faixa de rua — não consegue sair.', 2600); encerrar(R); }
    }
    const ag = performance.now(); if (ag - tDica > 120) { tDica = ag; dica(view); atualizarHud(view); }
  }
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro);
  else { const t = setInterval(() => { if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) { EnvironmentTimeSystem.porQuadro.push(quadro); clearInterval(t); } }, 500); }

  window.ODDirigir = { DIRIGIVEIS, espec, posMotorista, GRUPOS };
  window.ODPassageiro = { Carteira, tentarE, embarcar, desembarcar, EST, get dicaAtiva() { return EST.dicaAtiva; }, TARIFA_ONIBUS };
  /** [259ª] Sair do 3D ou trocar de mapa: encerra corrida, espera de táxi novo e o pedido de parada (nada fica pendurado no mapa seguinte). */
  function limparTudo() { const R = TX.corrida; if (R && R.taxi) { marcar(R.taxi, null); R.taxi._taxiOcupado = false; } TX.corrida = null; TX.espera = null; EST.desce = false; EST.dicaAtiva = false; }
  window.ODTaxi = { limparTudo, chamar, cancelar, manobra, limite, planejar, pontoRede, abrirEscolha, TX, BANDEIRADA, POR_KM, POR_HORA, tarifa };
})();
