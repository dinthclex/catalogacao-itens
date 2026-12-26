/* =====================================================================================================================
 * js/objetos/od-perseguicao.js — [239ª rodada, 13/10/2026] PERSEGUIÇÃO POLICIAL (window.PerseguicaoPolicial).
 *
 * Pedido: "Sistemática de carros como no jogo World's Scariest Police Chases."
 *
 * O que o jogo (PS1, 2001) tinha e como ficou aqui (inspiração na SISTEMÁTICA; textos, falas e nomes são originais):
 *   • Missões em viatura numa cidade: PERSEGUIÇÃO (parar o suspeito), CORRIDA ATÉ A OCORRÊNCIA (chegar a tempo), ESCOLTA DE AUTORIDADE
 *     (proteger um carro de um atacante) e PATRULHA LIVRE (rodar a cidade recebendo chamados da Central) → os 4 modos do botão
 *     "🚓 Perseguição" no cabeçalho do "Ver em 3D".
 *   • Várias viaturas com dirigibilidade diferente → viatura sedã, SUV, interceptor esportivo e picape (os modelos de carro do app, cada um
 *     com a sua física: potência, peso, entre-eixos; os que não são viatura ganham um giroflex no teto).
 *   • Parceiro atirando pela janela → tecla F (ou botão 🔫): espingarda com munição e recarga; acerto cai com a distância; tiro no pneu
 *     reduz a velocidade máxima do suspeito.
 *   • Abalroar / "PIT" → bater na lateral TRASEIRA do suspeito o faz rodar e parar alguns segundos; batidas acumulam dano.
 *   • Dano do carro degradando o desempenho → o dano da viatura (o mesmo sistema de dano dos carros do app: 0–100 %, fumaça, fogo) aparece
 *     no canto superior esquerdo; acima de 80 % a viatura para (missão perdida). O suspeito com dano ≥ 80 % tem o motor inutilizado.
 *   • HUD: dano (sup. esq.), arma/munição (sup. dir.), tempo/distância/situação (topo), minimapa com o suspeito (o minimapa 2D desta mesma
 *     rodada é ligado durante a missão), mensagens de rádio da Central e legendas do NARRADOR (estilo programa de TV — com voz sintetizada
 *     do navegador, opcional).
 *   • Câmeras (tecla C ou 🎥): perseguição (atrás), helicóptero (do alto, seguindo o suspeito), painel (de dentro) e rua (câmera fixa de TV
 *     na calçada, que troca de ponto quando o suspeito passa).
 *   • Sirene (tecla H ou 🚨): sinalizador piscando + som de sirene (WebAudio, gerado na hora); com a sirene ligada os carros do trânsito
 *     à frente da viatura encostam à direita e reduzem.
 *   • Noite e chuva opcionais (o relógio e o clima do cenário voltam ao que eram ao terminar).
 *   • REPLAY: a missão é gravada (10 amostras/s) e pode ser revista no fim, com as mesmas câmeras.
 * IA do suspeito: dirige pelo grafo de ruas do trânsito (od-transito: vias e cruzamentos), na faixa, a 70/90/115 km/h conforme a
 * dificuldade, freando para as curvas; nos cruzamentos escolhe a saída que mais o afasta da viatura (com um pouco de acaso); fura o
 * trânsito batendo; ignora semáforos. Sem ruas no mapa: foge "em campo aberto", desviando do que bate.
 * Os carros da missão são objetos TEMPORÁRIOS (marca temporarioPerseguicao): nunca vão para o arquivo do mapa (o salvamento os filtra) e são
 * removidos ao encerrar, ao fechar o 3D e, se sobrar algum, ao abrir o 3D de novo.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const angNorm = (a) => ((a % TAU) + TAU * 1.5) % TAU - PI;
  const MODOS = { perseguicao: 'Perseguição', corrida: 'Corrida até a ocorrência', escolta: 'Escolta de autoridade', patrulha: 'Patrulha livre' };
  const VEICULOS = { viatura: 'Viatura sedã', suv: 'SUV policial', esportivo: 'Interceptor esportivo', picape: 'Picape policial' };
  const DIFS = { facil: { rot: 'Fácil', v: 70 / 3.6, tempo: 300, mira: 1.15 }, normal: { rot: 'Normal', v: 90 / 3.6, tempo: 240, mira: 1 }, dificil: { rot: 'Difícil', v: 115 / 3.6, tempo: 180, mira: 0.8 } };
  const CORES = [['#7f1d1d', 'vermelho'], ['#111827', 'preto'], ['#d1d5db', 'prata'], ['#1e3a8a', 'azul'], ['#14532d', 'verde'], ['#f5f5f4', 'branco'], ['#a16207', 'amarelo-escuro']];
  const MODELOS_SUSP = [['sedan', 'sedã'], ['hatch', 'hatch'], ['esportivo', 'esportivo'], ['picape', 'picape'], ['popular', 'carro popular'], ['suv', 'SUV']];
  const CAMS = ['Perseguição', 'Helicóptero', 'Painel', 'Rua (TV)'];
  const FALAS = {
    inicio: ['Era para ser só uma abordagem de rotina. O motorista tinha outros planos.', 'A viatura dá o sinal de parada — e o carro dispara pela avenida.', 'Placa com restrição, motorista nervoso: começa mais uma fuga pelas ruas da cidade.'],
    perto: ['A viatura cola no para-choque do fugitivo.', 'A distância diminui a cada esquina.', 'O policial não dá espaço para o suspeito respirar.'],
    longe: ['O suspeito abre vantagem e some entre os carros.', 'A fuga ganha distância — a Central pede apoio.', 'Cada segundo perdido deixa o fugitivo mais longe.'],
    batida: ['Contato! O fugitivo leva uma pancada na lateral.', 'Lataria contra lataria — a perseguição fica física.'],
    pit: ['Manobra de contenção! O carro do suspeito roda no meio da pista.', 'Um toque preciso na traseira e o fugitivo perde o controle.'],
    pneu: ['Tiro no pneu: o carro do suspeito começa a perder rendimento.', 'O parceiro acerta a roda; o fugitivo já não acelera como antes.'],
    preso: ['Fim de linha: o suspeito é detido sem ninguém ferido.', 'Algemas no pulso — mais uma fuga que termina na delegacia.'],
    fugiu: ['Desta vez o fugitivo levou a melhor.', 'O suspeito desaparece na cidade. A busca continua por outras equipes.'],
    corrida: ['Chamado urgente: cada segundo conta até a ocorrência.', 'Sirene ligada, trânsito abrindo caminho: a viatura corre contra o relógio.'],
    chegou: ['A viatura chega a tempo à ocorrência.', 'Missão cumprida: apoio no local dentro do prazo.'],
    atrasou: ['O tempo acabou antes de a viatura chegar.'],
    escolta: ['Escolta iniciada: a autoridade precisa chegar inteira ao destino.', 'Comboio formado. Olhos abertos para qualquer aproximação suspeita.'],
    ataque: ['Um carro suspeito encosta no comboio!', 'Atenção: veículo hostil se aproximando da autoridade.'],
    escoltaOk: ['A autoridade chega em segurança. Escolta concluída.'],
    escoltaFalhou: ['O comboio foi alcançado. A escolta falhou.'],
    viaturaMorta: ['A viatura não aguenta mais: missão interrompida.'],
  };
  const BATE = { carro: 1, onibus: 1, 'carro-visitante': 1, trem: 1, caminhao: 1 };
  const sorteia = (a) => a[Math.floor(Math.random() * a.length)];
  const PP = { MODOS, VEICULOS, DIFS, CAMS, ativo: false, estado: null, cam: 0, rec: [], replay: null, estat: { quadros: 0, tiros: 0 }, _opcoes: { modo: 'perseguicao', veiculo: 'viatura', dif: 'normal', noite: false, chuva: false, falar: true } };
  const V3 = () => window.View3D, eng = () => (window.View3D && View3D._engine) || null;
  const REGC = () => (window.ObjDet && ObjDet.REG.carro) || null;
  const espec = (o) => { const d = REGC(), m = d && d.modelos[(o && o.modelo) || 'sedan']; return m || { L: 4.3, W: 1.78, H: 1.45, wb: 2.6 }; };
  const danoDe = (o) => (window.ObjDetVeiculos ? ObjDetVeiculos.estadoDe(o).dano : +((o.veiculo || {}).dano || 0));
  const somaDano = (o, q) => { o.veiculo = Object.assign({}, o.veiculo || {}, { dano: Math.round(cl(danoDe(o) + q, 0, 100)) }); };
  function rumo(hx, hz) { const g = ((Math.atan2(hx, -hz) * 180 / PI) + 360) % 360; return ['norte', 'nordeste', 'leste', 'sudeste', 'sul', 'sudoeste', 'oeste', 'noroeste'][Math.round(g / 45) % 8]; }

  // ─────────────────────────── grafo de ruas + motorista (IA) ───────────────────────────
  const G = () => { try { const g = window.ODTransito && ODTransito.grafo(); return g && g.segs && g.segs.length ? g : null; } catch (e) { return null; } };
  const PF = (s, dir, k, t) => ODTransito.pontoFaixa(s, dir, Math.min(k, s.faixas.length - 1), t);
  function segMaisPerto(Gr, x, z, minLen) {
    let melhor = null, bd = Infinity;
    Gr.segs.forEach((s) => { if (minLen && s.len < minLen) return; const p = ODTransito.projetar(s, x, z), t = cl(p.t, 0, s.len), qx = s.A.x + s.u.x * t, qz = s.A.z + s.u.z * t, d = Math.hypot(x - qx, z - qz); if (d < bd) { bd = d; melhor = { s, t, d }; } });
    return melhor;
  }
  /** Caminho (curva de Bézier quadrática amostrada) entre o fim de uma via e o começo da próxima. */
  function caminho(p0, h0, p2, h2) {
    let c = null; const den = h0.x * (-h2.z) - h0.z * (-h2.x), dx = p2.x - p0.x, dz = p2.z - p0.z;
    if (h0.x * h2.x + h0.z * h2.z > 0.94) c = { x: (p0.x + p2.x) / 2, z: (p0.z + p2.z) / 2 };
    else if (Math.abs(den) > 1e-3) { const a = (dx * (-h2.z) - dz * (-h2.x)) / den; if (a > 0 && a < 40) c = { x: p0.x + h0.x * a, z: p0.z + h0.z * a }; }
    if (!c) { const r = Math.hypot(dx, dz); c = { x: (p0.x + p2.x) / 2 + h0.x * r * 0.7, z: (p0.z + p2.z) / 2 + h0.z * r * 0.7 }; }
    const pts = [], acc = [0]; for (let i = 0; i <= 14; i++) { const t = i / 14, a = (1 - t) * (1 - t), b = 2 * (1 - t) * t, e = t * t; pts.push({ x: a * p0.x + b * c.x + e * p2.x, z: a * p0.z + b * c.z + e * p2.z }); if (i) acc.push(acc[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z)); }
    return { pts, acc, total: acc[acc.length - 1], curva: h0.x * h2.x + h0.z * h2.z < 0.9 };
  }
  function noCaminho(cam, d) {
    let i = 1; while (i < cam.acc.length - 1 && cam.acc[i] < d) i++;
    const a = cam.pts[i - 1], b = cam.pts[i], L = (cam.acc[i] - cam.acc[i - 1]) || 1e-6, t = cl((d - cam.acc[i - 1]) / L, 0, 1), hx = b.x - a.x, hz = b.z - a.z, n = Math.hypot(hx, hz) || 1;
    return { x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t), hx: hx / n, hz: hz / n };
  }
  /** Escolhe a saída no fim da via: fugir (longe da viatura), alvo (perto de um ponto) ou ao acaso. */
  function planejar(Gr, ia) {
    const s = ia.s, dir = ia.dir, tEnd = dir > 0 ? s.len : 0, pIn = PF(s, dir, ia.k, tEnd), hIn = { x: s.u.x * dir, z: s.u.z * dir }, fim = s.fim[dir > 0 ? 'B' : 'A'];
    let ops = [];
    if (fim) ops = fim.C.segs.filter((q) => q.s !== s).map((q) => ({ s: q.s, dir: q.ponta === 'A' ? 1 : -1 }));
    else { const P = dir > 0 ? s.B : s.A; Gr.segs.forEach((q) => { if (q === s) return; if (Math.hypot(q.A.x - P.x, q.A.z - P.z) < 4) ops.push({ s: q, dir: 1 }); else if (Math.hypot(q.B.x - P.x, q.B.z - P.z) < 4) ops.push({ s: q, dir: -1 }); }); }
    let esc = null;
    if (ops.length) {
      const pontua = (op) => { const far = op.dir > 0 ? op.s.B : op.s.A, h = { x: op.s.u.x * op.dir, z: op.s.u.z * op.dir }, volta = hIn.x * h.x + hIn.z * h.z < -0.8 ? -60 : 0; let v = Math.random() * (ia.acaso || 30) + volta;
        if (ia.fugirDe) { const f = ia.fugirDe(); if (f) v += Math.hypot(far.x - f.x, far.z - f.z); }
        if (ia.alvo) { const a = ia.alvo(); if (a) v -= Math.hypot(far.x - a.x, far.z - a.z) * 1.5; }
        return v; };
      esc = ops.map((op) => ({ op, v: pontua(op) })).sort((a, b) => b.v - a.v)[0].op;
    } else esc = { s, dir: -dir };   /* rua sem saída: retorno */
    const k = Math.min(ia.k, esc.s.faixas.length - 1), t0 = esc.dir > 0 ? 0 : esc.s.len, pOut = PF(esc.s, esc.dir, k, t0), hOut = { x: esc.s.u.x * esc.dir, z: esc.s.u.z * esc.dir };
    return { cam: caminho(pIn, hIn, pOut, hOut), prox: { s: esc.s, dir: esc.dir, k, t: t0 } };
  }
  function novoMotorista(Gr, o, opc) {
    const ia = Object.assign({ v: 0, vAlvo: 20, k: 0, modo: 'via', acaso: 30, giro: null, parado: 0, fura: 0, preso: 0, desvio: 0, pneu: 1 }, opc || {});
    if (Gr) {
      const sp = segMaisPerto(Gr, o.x, o.y); if (sp && sp.d < 25) { ia.s = sp.s; ia.t = sp.t; ia.dir = (Math.cos(o.angulo || 0) * sp.s.u.x + Math.sin(o.angulo || 0) * sp.s.u.z) >= 0 ? 1 : -1; ia.k = Math.min(ia.k, sp.s.faixas.length - 1); }
    }
    if (!ia.s) { ia.livre = true; ia.ang = o.angulo || 0; }
    return ia;
  }
  /** Um passo do motorista (cinemático): devolve {x, z, ang} — a colisão é conferida por quem chama. */
  function passoMotorista(Gr, ia, o, dt) {
    const vMax = ia.vAlvo * ia.pneu * (1 - cl(danoDe(o) - 30, 0, 70) / 140);
    if (ia.giro) {   /* rodando (PIT) */
      ia.giro.t -= dt; ia.v = Math.max(0, ia.v - 9 * dt); const a = (o.angulo || 0) + ia.giro.w * dt;
      const x = o.x + ia.giro.hx * ia.v * dt, z = o.y + ia.giro.hz * ia.v * dt;
      if (ia.giro.t <= 0) { ia.giro = null; ia.parado = 2.5; ia.desvio = 1; ia.off = { x, z, a }; ia.v = 0; }
      return { x, z, ang: a };
    }
    if (ia.parado > 0) { ia.parado -= dt; ia.v = 0; return { x: o.x, z: o.y, ang: o.angulo || 0 }; }
    if (ia.livre) {   /* sem ruas: foge em campo aberto */
      ia.tAlvo = (ia.tAlvo || 0) - dt; const f = ia.fugirDe && ia.fugirDe();
      if (ia.tAlvo <= 0 || !ia.meta) { ia.tAlvo = 3; let ax = o.x + Math.cos(ia.ang) * 60, az = o.y + Math.sin(ia.ang) * 60; if (f) { const dx = o.x - f.x, dz = o.y - f.z, n = Math.hypot(dx, dz) || 1; ax = o.x + dx / n * 60 + (Math.random() - 0.5) * 50; az = o.y + dz / n * 60 + (Math.random() - 0.5) * 50; } ia.meta = { x: ax, z: az }; }
      const alvoA = Math.atan2(ia.meta.z - o.y, ia.meta.x - o.x), d = angNorm(alvoA - ia.ang); ia.ang += cl(d, -1.6 * dt, 1.6 * dt);
      ia.v = ia.v < vMax * 0.7 ? Math.min(vMax * 0.7, ia.v + 5 * dt) : Math.max(vMax * 0.7, ia.v - 8 * dt);
      if (ia.re > 0) { ia.re -= dt; return { x: o.x - Math.cos(ia.ang) * 4 * dt, z: o.y - Math.sin(ia.ang) * 4 * dt, ang: ia.ang }; }
      return { x: o.x + Math.cos(ia.ang) * ia.v * dt, z: o.y + Math.sin(ia.ang) * ia.v * dt, ang: ia.ang };
    }
    let x, z, hx, hz;
    if (ia.modo === 'via') {
      const d = ia.dir > 0 ? ia.s.len - ia.t : ia.t; if (!ia.plano && d < 70) ia.plano = planejar(Gr, ia);
      let lim = vMax; if (ia.plano && ia.plano.cam.curva) lim = Math.min(lim, Math.sqrt(ia.vCurva * ia.vCurva + 2 * 7 * Math.max(0, d - 3)));
      ia.v = ia.v < lim ? Math.min(lim, ia.v + 6 * dt) : Math.max(lim, ia.v - 10 * dt);
      ia.t += ia.dir * ia.v * dt;
      if ((ia.dir > 0 && ia.t >= ia.s.len) || (ia.dir < 0 && ia.t <= 0)) { ia.t = ia.dir > 0 ? ia.s.len : 0; if (!ia.plano) ia.plano = planejar(Gr, ia); ia.modo = 'cruz'; ia.d = 0; }
      const p = PF(ia.s, ia.dir, ia.k, ia.t); x = p.x; z = p.z; hx = ia.s.u.x * ia.dir; hz = ia.s.u.z * ia.dir;
    }
    if (ia.modo === 'cruz') {
      const cam = ia.plano.cam, lim = cam.curva ? Math.min(vMax, ia.vCurva) : vMax; ia.v = ia.v < lim ? Math.min(lim, ia.v + 6 * dt) : Math.max(lim, ia.v - 10 * dt); ia.d += ia.v * dt;
      if (ia.d >= cam.total) { Object.assign(ia, ia.plano.prox); ia.modo = 'via'; ia.plano = null; const p = PF(ia.s, ia.dir, ia.k, ia.t); x = p.x; z = p.z; hx = ia.s.u.x * ia.dir; hz = ia.s.u.z * ia.dir; }
      else { const p = noCaminho(cam, ia.d); x = p.x; z = p.z; hx = p.hx; hz = p.hz; }
    }
    let ang = Math.atan2(hz, hx);
    if (ia.desvio > 0 && ia.off) { ia.desvio = Math.max(0, ia.desvio - dt * 0.8); const k = ia.desvio; x = lerp(x, ia.off.x, k); z = lerp(z, ia.off.z, k); ang = ang + angNorm(ia.off.a - ang) * k; }
    return { x, z, ang };
  }

  // ─────────────────────────── carros temporários ───────────────────────────
  function criarCarro(x, z, ang, modelo, extra) {
    const V = V3(), E = eng(); if (!V || !V._map || !window.Mapping) return null;
    const o = Mapping.addObject(V._map, x, z, 'carro', Object.assign({ modelo, angulo: ang, piso: 0, elevacao: 0, temporarioPerseguicao: true, veiculo: { dano: 0 } }, extra || {}));
    const m = espec(o); o.largura = m.L; o.profundidade = m.W; o.altura = m.H; o._velocidade = 0;
    try { E && E.addObjectIncremental(o); } catch (e) { console.warn('[Perseguição] malha:', e); }
    return o;
  }
  function removerMalha(E, o) {
    if (!E || !o) return; const b = E._buildOneObjectMesh; E._buildOneObjectMesh = function () { /* só remove */ };
    try { E.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } finally { if (Object.prototype.hasOwnProperty.call(E, '_buildOneObjectMesh')) delete E._buildOneObjectMesh; if (E._buildOneObjectMesh !== b) E._buildOneObjectMesh = b; }
    try { E._liveBase && E._liveBase.delete(o); } catch (e) { /* ignora */ }
  }
  function removerCarro(o) {
    const V = V3(); if (!o) return; removerMalha(eng(), o);
    if (V && V._map && window.Mapping) Mapping.removeObject(V._map, o.id);
    try { window.MapView && MapView._map && MapView._map !== (V && V._map) && Mapping.removeObject(MapView._map, o.id); } catch (e) { /* ignora */ }
  }
  function limparSobras() {
    const V = V3(); const m = V && V._map; if (!m || !m.objects) return 0; const sobra = m.objects.filter((o) => o.temporarioPerseguicao); sobra.forEach(removerCarro); return sobra.length;
  }
  /* o salvamento do mapa nunca leva os carros da missão */
  function protegerSalvar() {
    const D = window.DB; if (!D || !D.saveMap || D.saveMap._pp) return; const s0 = D.saveMap;
    D.saveMap = function (map) { const a = [].slice.call(arguments); if (map && Array.isArray(map.objects) && map.objects.some((o) => o && o.temporarioPerseguicao)) a[0] = Object.assign({}, map, { objects: map.objects.filter((o) => !(o && o.temporarioPerseguicao)) }); return s0.apply(this, a); };
    D.saveMap._pp = true;
  }

  // ─────────────────────────── som (WebAudio, gerado na hora) ───────────────────────────
  const SOM = {
    ctx() { if (this._c) return this._c; try { const AC = window.AudioContext || window.webkitAudioContext; this._c = AC ? new AC() : null; } catch (e) { this._c = null; } return this._c; },
    sirene(on) {
      const c = this.ctx(); if (!c) return; try { c.resume && c.resume(); } catch (e) { /* ignora */ }
      if (!this._s) { const o = c.createOscillator(), lfo = c.createOscillator(), lg = c.createGain(), g = c.createGain(); o.type = 'triangle'; o.frequency.value = 950; lfo.type = 'sine'; lfo.frequency.value = 0.35; lg.gain.value = 330; lfo.connect(lg); lg.connect(o.frequency); g.gain.value = 0; o.connect(g); g.connect(c.destination); o.start(); lfo.start(); this._s = { o, lfo, g }; }
      this._s.g.gain.setTargetAtTime(on ? 0.035 : 0, c.currentTime, 0.08);
    },
    tiro() {
      const c = this.ctx(); if (!c) return; const n = Math.floor(c.sampleRate * 0.18), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3);
      const s = c.createBufferSource(), g = c.createGain(); s.buffer = b; g.gain.value = 0.25; s.connect(g); g.connect(c.destination); s.start();
    },
    parar() { if (this._s) { try { this._s.o.stop(); this._s.lfo.stop(); } catch (e) { /* ignora */ } this._s = null; } },
  };

  // ─────────────────────────── narrador e rádio ───────────────────────────
  function narrar(chave, forcar) {
    const st = PP.estado; if (!st) return; const agora = performance.now(); if (!forcar && agora - (st.tNarr || 0) < 7000) return; st.tNarr = agora;
    const txt = typeof chave === 'string' && FALAS[chave] ? sorteia(FALAS[chave]) : String(chave); st.legenda = txt; st.tLegenda = agora;
    if (st.op.falar && window.speechSynthesis && window.SpeechSynthesisUtterance) { try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(txt); u.lang = 'pt-BR'; u.rate = 1.02; u.pitch = 0.8; speechSynthesis.speak(u); } catch (e) { /* ignora */ } }
  }
  function radio(txt) { const st = PP.estado; if (!st) return; st.radio.unshift({ txt, t: performance.now() }); st.radio.length = Math.min(st.radio.length, 3); }

  // ─────────────────────────── HUD ───────────────────────────
  function hudEl() {
    const V = V3(); const wrap = V && V._container && (V._container.querySelector('.view3d-wrap') || V._container); if (!wrap) return null;
    let h = wrap.querySelector('#perseguicao-hud'); if (h) return h;
    h = document.createElement('div'); h.id = 'perseguicao-hud'; h.className = 'perseguicao-hud';
    h.innerHTML = '<div class="perseguicao-dano"><div class="perseguicao-rot">VIATURA</div><div class="perseguicao-barra"><i></i></div><div class="perseguicao-pct"></div></div>'
      + '<div class="perseguicao-arma"><div class="perseguicao-rot">🔫 ESPINGARDA</div><div class="perseguicao-mun"></div></div>'
      + '<div class="perseguicao-topo"><div class="perseguicao-missao"></div><div class="perseguicao-info"></div></div>'
      + '<div class="perseguicao-radio"></div><div class="perseguicao-legenda"></div>'
      + '<div class="perseguicao-botoes"><button type="button" data-pp="tiro" title="Parceiro atira (F)">🔫</button><button type="button" data-pp="sirene" title="Sirene (H)">🚨</button><button type="button" data-pp="cam" title="Câmera (C)">🎥</button><button type="button" data-pp="fim" title="Encerrar a missão">⏹</button></div>';
    h.addEventListener('click', (e) => { const b = e.target.closest('[data-pp]'); if (!b) return; e.stopPropagation(); const a = b.dataset.pp; if (a === 'tiro') atirar(); else if (a === 'sirene') alternarSirene(); else if (a === 'cam') trocarCamera(); else if (a === 'fim') { if (PP.replay) sairReplay(); else if (PP.estado && PP.estado.fim) encerrar(); else terminar('abandonou'); } });
    wrap.appendChild(h); return h;
  }
  const fmtT = (s) => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  function atualizarHud() {
    const st = PP.estado, h = hudEl(); if (!st || !h) return; const agora = performance.now(); if (agora - (st.tHud || 0) < 120) return; st.tHud = agora;
    const dP = danoDe(st.pol); h.querySelector('.perseguicao-barra i').style.width = (100 - dP) + '%'; h.querySelector('.perseguicao-barra i').style.background = dP > 60 ? '#ef4444' : dP > 30 ? '#f59e0b' : '#22c55e'; h.querySelector('.perseguicao-pct').textContent = 'Dano ' + Math.round(dP) + '%';
    h.querySelector('.perseguicao-mun').textContent = st.recarga > 0 ? 'Recarregando…' : st.pente + ' / ' + st.reserva;
    let info = ''; const alvo = st.susp || st.atac;
    if (PP.replay) info = '▶ REPLAY ' + fmtT(PP.replay.t) + ' / ' + fmtT(PP.replay.dur) + ' · câmera: ' + CAMS[PP.cam];
    else if (st.fim) info = st.fimTxt;
    else {
      if (st.limite) info += '⏱ ' + fmtT(st.limite - st.t) + ' · ';
      if (alvo) info += (st.susp ? 'Suspeito' : 'Atacante') + ' a ' + Math.round(Math.hypot(alvo.x - st.pol.x, alvo.y - st.pol.y)) + ' m · dano ' + Math.round(danoDe(alvo)) + '%';
      else if (st.alvoPt) info += 'Ocorrência a ' + Math.round(Math.hypot(st.alvoPt.x - st.pol.x, st.alvoPt.z - st.pol.y)) + ' m';
      else if (st.vip) info += 'Autoridade a ' + Math.round(Math.hypot(st.vip.x - st.pol.x, st.vip.y - st.pol.y)) + ' m';
      else if (st.op.modo === 'patrulha') info += 'Patrulhando · próximo chamado em breve';
      if (st.vip) info += ' · trajeto ' + Math.round(st.vipDist) + ' / ' + st.vipMeta + ' m';
      info += ' · ' + Math.round(Math.abs(st.pol._velocidade || 0) * 3.6) + ' km/h · pontos ' + st.pontos + (st.sirene ? ' · 🚨' : '');
    }
    h.querySelector('.perseguicao-missao').textContent = (PP.replay ? 'Replay — ' : '') + MODOS[st.op.modo] + (st.sub ? ' › ' + MODOS[st.sub] : '') + ' · ' + DIFS[st.op.dif].rot;
    h.querySelector('.perseguicao-info').textContent = info;
    h.querySelector('.perseguicao-radio').innerHTML = st.radio.filter((r) => agora - r.t < 14000).map((r) => '<div>📻 ' + r.txt.replace(/[<>&]/g, '') + '</div>').join('');
    const lg = h.querySelector('.perseguicao-legenda'); lg.textContent = st.legenda && agora - st.tLegenda < 6500 ? st.legenda : ''; lg.style.display = lg.textContent ? '' : 'none';
  }

  // ─────────────────────────── ações do jogador ───────────────────────────
  function alternarSirene(on) {
    const st = PP.estado; if (!st) return; st.sirene = on != null ? !!on : !st.sirene; st.pol.veiculo = Object.assign({}, st.pol.veiculo || {}, { sirene: st.sirene }); SOM.sirene(st.sirene && !PP.replay);
  }
  function trocarCamera(i) { PP.cam = i != null ? i : (PP.cam + 1) % CAMS.length; PP._rua = null; if (window.Utils && Utils.toast) Utils.toast('🎥 Câmera: ' + CAMS[PP.cam], { duration: 1000 }); }
  function alvoDoTiro(st) { return [st.susp, st.atac].filter((o) => o && !st.fim).sort((a, b) => Math.hypot(a.x - st.pol.x, a.y - st.pol.y) - Math.hypot(b.x - st.pol.x, b.y - st.pol.y))[0] || null; }
  function atirar() {
    const st = PP.estado; if (!st || st.fim || PP.replay) return false; const agora = performance.now(); if (st.recarga > 0 || agora - (st.tTiro || 0) < 650) return false;
    if (st.pente <= 0) { if (st.reserva > 0) { st.recarga = 2.5; radio('Parceiro: recarregando!'); } else radio('Parceiro: sem munição!'); return false; }
    st.tTiro = agora; st.pente--; PP.estat.tiros++; if (window.Acess376) Acess376.som(st.pol, { rotulo: 'tiro', cat: 'impacto' }); SOM.tiro(); if (st.pente <= 0 && st.reserva > 0) st.recarga = 2.5;
    const a = alvoDoTiro(st); if (!a) return true; const d = Math.hypot(a.x - st.pol.x, a.y - st.pol.y); tracer(st.pol, a, d < 55);
    if (d > 55) return true;
    const p = cl((1 - d / 60) * DIFS[st.op.dif].mira, 0.12, 0.88);
    if (Math.random() < p) { const ia = a === st.susp ? st.iaS : st.iaA; somaDano(a, 4 + Math.random() * 5); st.acertos++; if (ia && Math.random() < 0.2 && ia.pneu > 0.5) { ia.pneu = Math.max(0.45, ia.pneu - 0.18); narrar('pneu', true); } }
    return true;
  }
  function tracer(de, para, ok) {
    const E = eng(); if (!E || !E.THREE || !E.scene) return; const T = E.THREE;
    const g = new T.BufferGeometry().setFromPoints([new T.Vector3(de.x, 1.3, de.y), new T.Vector3(para.x + (ok ? 0 : (Math.random() - 0.5) * 6), 0.9, para.y + (ok ? 0 : (Math.random() - 0.5) * 6))]);
    const l = new T.Line(g, new T.LineBasicMaterial({ color: 0xfff3a0, transparent: true, opacity: 0.9 })); E.scene.add(l); setTimeout(() => { E.scene.remove(l); g.dispose(); l.material.dispose(); }, 90);
  }

  // ─────────────────────────── giroflex (viaturas que não são o modelo "viatura") ───────────────────────────
  function grupoDo(o) { const E = eng(); if (!E || !E._odVeiculos) return null; for (const g of E._odVeiculos) if (g.userData.veiculo && g.userData.veiculo.obj === o) return g; return null; }
  function giroflex(st) {
    if (st.pol.modelo === 'viatura') return; const g = grupoDo(st.pol), E = eng(); if (!g || !E) return;
    let b = g.getObjectByName('giroflexLuz');
    if (!b) { const T = E.THREE, m = espec(st.pol); b = new T.Group(); b.name = 'giroflexLuz'; const geo = new T.BoxGeometry(0.28, 0.1, 0.42); const r = new T.MeshStandardMaterial({ color: 0x7f1d1d, emissive: 0xff1a1a, emissiveIntensity: 0.3 }), az = new T.MeshStandardMaterial({ color: 0x1e3a8a, emissive: 0x2563eb, emissiveIntensity: 0.3 }); const a1 = new T.Mesh(geo, r), a2 = new T.Mesh(geo, az); a1.position.z = -0.23; a2.position.z = 0.23; b.add(a1, a2); b.position.set(-m.L * 0.08, m.H + 0.05, 0); b.userData.mats = [r, az]; g.add(b); }
    const f = Math.floor(performance.now() / 250) % 2, on = st.sirene; b.userData.mats[0].emissiveIntensity = on ? (f ? 3 : 0.2) : 0.3; b.userData.mats[1].emissiveIntensity = on ? (f ? 0.2 : 3) : 0.3;
  }

  // ─────────────────────────── câmeras ───────────────────────────
  function olhar(cam, x, y, z, tx, ty, tz) { const dx = tx - x, dz = tz - z, h = Math.hypot(dx, dz) || 1e-3; cam.x = x; cam.y = y; cam.z = z; cam.yaw = Math.atan2(-dx, dz); cam.pitch = Math.atan2(y - ty, h); }
  function camera(V) {
    const st = PP.estado; if (!st || !PP.cam) return false; const cam = V._camera, p = st.pol, a = st.susp || st.atac || st.vip || p;
    if (PP.cam === 1) {   /* helicóptero */
      const mx = (p.x + a.x) / 2, mz = (p.y + a.y) / 2, d = Math.hypot(p.x - a.x, p.y - a.y), alt = 32 + d * 0.5, ox = mx - 18, oz = mz + 26;
      const h = PP._heli || (PP._heli = { x: ox, y: alt, z: oz }); const k = 0.08; h.x = lerp(h.x, ox, k); h.y = lerp(h.y, alt, k); h.z = lerp(h.z, oz, k); olhar(cam, h.x, h.y, h.z, mx, 0.5, mz); return true;
    }
    if (PP.cam === 2) { const an = p.angulo || 0, fx = Math.cos(an), fz = Math.sin(an); cam.x = p.x + fx * 0.35; cam.z = p.y + fz * 0.35; cam.y = (p.elevacao || 0) + 1.22; cam.yaw = an - PI / 2; cam.pitch = 0.04; return true; }
    if (PP.cam === 3) {   /* câmera de rua: fixa na calçada à frente do alvo; troca quando ele passa */
      const an = a.angulo || 0, fx = Math.cos(an), fz = Math.sin(an);
      if (!PP._rua || Math.hypot(PP._rua.x - a.x, PP._rua.z - a.y) > 70) PP._rua = { x: a.x + fx * 45 - fz * 9, z: a.y + fz * 45 + fx * 9 };
      olhar(cam, PP._rua.x, 3.2, PP._rua.z, a.x, 0.8, a.y); return true;
    }
    return false;
  }
  function ganchos() {
    const V = V3(); if (!V || V._pp) return; V._pp = true;
    const c0 = V._updateCarroCamera; V._updateCarroCamera = function () { if (PP.estado && PP.estado.pol === this._carroControlado && camera(this)) return; return c0.apply(this, arguments); };
    const d0 = V._updateCarrosControlados; V._updateCarrosControlados = function () { if (PP.replay && PP.estado && PP.estado.pol === this._carroControlado) return; return d0 ? d0.apply(this, arguments) : undefined; };   /* no replay a viatura segue a gravação */
    window.addEventListener('keydown', (e) => {
      const st = PP.estado, Vv = V3(); if (!st || !Vv || Vv._carroControlado !== st.pol || e.ctrlKey || e.altKey || e.metaKey) return;
      const tag = (e.target && e.target.tagName) || ''; if (/INPUT|TEXTAREA|SELECT/.test(tag)) return;
      if (e.code === 'KeyF') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) atirar(); }
      else if (e.code === 'KeyH') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) alternarSirene(); }
      else if (e.code === 'KeyC') { e.preventDefault(); e.stopPropagation(); if (!e.repeat) trocarCamera(); }
      else if (e.code === 'KeyE') { e.preventDefault(); e.stopPropagation(); if (!e.repeat && window.Utils && Utils.toast) Utils.toast('Durante a missão, use ⏹ para encerrar.', { duration: 1600 }); }
    }, true);
  }

  // ─────────────────────────── início / missões ───────────────────────────
  function pontoInicial(Gr) {
    const V = V3(), c = V._camera; let s = null;
    if (Gr) { s = segMaisPerto(Gr, c.x, c.z, 30) || segMaisPerto(Gr, c.x, c.z, 0); }
    if (s) { const dir = 1, k = s.s.faixas.length - 1, tP = cl(s.t, 0, Math.max(0, s.s.len - 30)); return { seg: s.s, dir, k, tP, pol: PF(s.s, dir, k, tP), ang: Math.atan2(s.s.u.z, s.s.u.x) }; }
    const fx = -Math.sin(c.yaw || 0), fz = Math.cos(c.yaw || 0); return { pol: { x: c.x, z: c.z }, ang: Math.atan2(fz, fx) };
  }
  function criarSuspeito(st, opc) {
    const Gr = st.Gr, dif = DIFS[st.op.dif], mod = sorteia(MODELOS_SUSP), cor = sorteia(CORES); let x, z, ang;
    if (opc && opc.longe && Gr) { const cands = Gr.segs.filter((s) => { const d = Math.hypot((s.A.x + s.B.x) / 2 - st.pol.x, (s.A.z + s.B.z) / 2 - st.pol.y); return d > 70 && d < 180 && s.len > 15; }); const s = cands.length ? sorteia(cands) : sorteia(Gr.segs), p = PF(s, 1, 0, s.len / 2); x = p.x; z = p.z; ang = Math.atan2(s.u.z, s.u.x); }
    else if (st.ini.seg) { const s = st.ini.seg, t = Math.min(s.len, st.ini.tP + 26), p = PF(s, 1, 0, t); x = p.x; z = p.z; ang = st.ini.ang; }
    else { x = st.pol.x + Math.cos(st.ini.ang) * 26; z = st.pol.y + Math.sin(st.ini.ang) * 26; ang = st.ini.ang; }
    const o = criarCarro(x, z, ang, mod[0], { cor: cor[0], nome: 'Suspeito (' + mod[1] + ' ' + cor[1] + ')' });
    st.susp = o; st.suspDesc = mod[1] + ' ' + cor[1];
    st.iaS = novoMotorista(Gr, o, { vAlvo: dif.v, vCurva: 11 + (st.op.dif === 'dificil' ? 2 : 0), k: 0, acaso: 45, fugirDe: () => ({ x: st.pol.x, z: st.pol.y }) });
    st.longeT = 0; st.pertoT = 0; st.paradoT = 0;
    radio('Central: suspeito em ' + st.suspDesc + ', rumo ' + rumo(Math.cos(ang), Math.sin(ang)) + '. Autorizado o acompanhamento.');
    return o;
  }
  function iniciar(opc) {
    const V = V3(); if (!V || !V._map || !V._engine || !window.Mapping || !REGC()) return false;
    if (PP.estado) encerrar();
    protegerSalvar(); ganchos(); limparSobras();
    if (V._carroControlado) try { V._sairDoCarro(); } catch (e) { /* ignora */ }
    const op = Object.assign({}, PP._opcoes, opc || {}); if (!MODOS[op.modo]) op.modo = 'perseguicao'; if (!VEICULOS[op.veiculo]) op.veiculo = 'viatura'; if (!DIFS[op.dif]) op.dif = 'normal'; PP._opcoes = Object.assign({}, op);
    const Gr = G(), ini = pontoInicial(Gr);
    const pol = criarCarro(ini.pol.x, ini.pol.z, ini.ang, op.veiculo, { nome: VEICULOS[op.veiculo] + ' (missão)', veiculo: { dano: 0, sirene: false } }); if (!pol) return false;
    const st = PP.estado = { op, Gr, ini, pol, t: 0, pontos: 0, radio: [], legenda: '', tLegenda: 0, pente: 6, reserva: 30, recarga: 0, acertos: 0, rams: 0, sirene: false, vPrev: 0, fim: null, rec: [], tRec: 0, chamadoEm: 15 + Math.random() * 20 };
    PP.cam = 0; PP._heli = null; PP._rua = null; PP.ativo = true; PP.replay = null;
    /* clima e hora (restaurados no fim) */
    try { const TM = window.TimeManager, W = window.WeatherEnvironmentSystem; st.restaura = { fonte: TM && TM.fonte, hora: TM && TM.gameTime, clima: W && W.estado }; if (op.noite && TM && TM.setHora) TM.setHora(22.5); if (op.chuva && W && W.setEstado) W.setEstado('RAIN', { salvar: false }); } catch (e) { /* ignora */ }
    /* minimapa ligado durante a missão */
    if (window.Minimapa3D) { st.mm0 = Minimapa3D._forcar; Minimapa3D._forcar = Object.assign({}, Minimapa3D._forcar || {}, { ativo: true, raio: 70 }); Minimapa3D.refazer(); }
    V._entrarNoCarro(pol);
    iniciarModo(st, op.modo);
    alternarSirene(op.modo !== 'patrulha');
    hudEl(); return true;
  }
  function iniciarModo(st, modo) {
    st.sub = st.op.modo === 'patrulha' && modo !== 'patrulha' ? modo : null; st.limite = 0; const dif = DIFS[st.op.dif];
    if (modo === 'perseguicao') { criarSuspeito(st, st.sub ? { longe: true } : null); st.limite = st.t + dif.tempo; narrar('inicio', true); }
    else if (modo === 'corrida') {
      let pt = null; const Gr = st.Gr;
      if (Gr) { const cs = Gr.segs.map((s) => { const m = PF(s, 1, 0, s.len / 2); return { p: m, d: Math.hypot(m.x - st.pol.x, m.z - st.pol.y) }; }).sort((a, b) => b.d - a.d); const bom = cs.filter((c) => c.d > 220 && c.d < 700); pt = (bom.length ? sorteia(bom) : cs[0]).p; }
      else pt = { x: st.pol.x + Math.cos(st.ini.ang) * 300, z: st.pol.y + Math.sin(st.ini.ang) * 300 };
      st.alvoPt = pt; const d = Math.hypot(pt.x - st.pol.x, pt.z - st.pol.y); st.limite = st.t + Math.round(d / (st.op.dif === 'dificil' ? 17 : st.op.dif === 'facil' ? 11 : 14)) + 15;
      farol(st, pt); radio('Central: ocorrência em andamento a ' + Math.round(d) + ' m, rumo ' + rumo(pt.x - st.pol.x, pt.z - st.pol.y) + '. Prioridade máxima.'); narrar('corrida', true);
    } else if (modo === 'escolta') {
      const Gr = st.Gr, ang = st.ini.ang; let x = st.pol.x + Math.cos(ang) * 14, z = st.pol.y + Math.sin(ang) * 14;
      if (st.ini.seg) { const p = PF(st.ini.seg, 1, st.ini.k, Math.min(st.ini.seg.len, st.ini.tP + 14)); x = p.x; z = p.z; }
      st.vip = criarCarro(x, z, ang, 'sedan', { cor: '#0b0b0f', nome: 'Autoridade (escolta)' }); st.vipDist = 0; st.vipMeta = 1500; st.atacT = 0; st.ataqueEm = st.t + 18;
      st.iaV = novoMotorista(Gr, st.vip, { vAlvo: 45 / 3.6, vCurva: 7, k: st.ini.seg ? st.ini.k : 0, acaso: 20 }); st.limite = st.t + 260;
      radio('Central: escolta da autoridade. Mantenha-se a menos de 60 m do carro preto.'); narrar('escolta', true);
    } else { st.limite = 0; radio('Central: viatura em patrulha. Aguarde chamados.'); }
  }
  function farol(st, pt) {
    const E = eng(); if (!E || !E.THREE || !E.scene) return; const T = E.THREE;
    const m = new T.Mesh(new T.CylinderGeometry(2.5, 2.5, 70, 20, 1, true), new T.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.28, depthWrite: false, side: T.DoubleSide })); m.position.set(pt.x, 35, pt.z); m.name = 'perseguicao-farol'; E.scene.add(m); st.farol = m;
  }
  function tirarFarol(st) { const E = eng(); if (st.farol && E && E.scene) { E.scene.remove(st.farol); st.farol.geometry.dispose(); st.farol.material.dispose(); } st.farol = null; }

  // ─────────────────────────── por quadro ───────────────────────────
  function moverIA(st, o, ia, dt) {
    if (!o || !ia) return; const V = V3(), r = passoMotorista(st.Gr, ia, o, dt);
    if (ia.fura > 0) ia.fura -= dt;
    let hit = null; st._par = !st._par;
    if (ia.fura <= 0 && !ia.giro && window.ObjDetVeiculos && (st._par || ia.v > 15) && Math.hypot(r.x - o.x, r.z - o.y) > 1e-4) {
      try { hit = ObjDetVeiculos.colisao(V, o, r.x, r.z, r.ang, espec(o)); } catch (e) { hit = null; }
      if (hit && hit.ref && (hit.ref === st.pol || hit.ref.temporarioPerseguicao)) hit = null;   /* contato com a viatura/outros da missão: tratado à parte */
      if (hit && hit.tipo !== 'parede' && !(hit.ref && BATE[hit.ref.tipo])) hit = null;   /* árvores, postes, placas (a copa/caixa invade a pista): o fugitivo passa raspando */
    }
    if (hit) {
      const kmh = ia.v * 3.6; if (kmh > 15) { somaDano(o, kmh * 0.08); if (hit.ref && hit.ref.tipo === 'carro') somaDano(hit.ref, kmh * 0.05); }
      ia.v *= 0.25; ia.preso += Math.max(dt, 0.2); if (ia.livre) { ia.ang += PI * (0.5 + Math.random() * 0.5) * (Math.random() < 0.5 ? -1 : 1); ia.re = 0.6; }
      if (ia.preso > 0.8) { ia.fura = 1.5; ia.preso = 0; }   /* fura o bloqueio (atravessa a batida) */
      return;
    }
    ia.preso = Math.max(0, ia.preso - dt * 0.3);
    const da = angNorm(r.ang - (o.angulo || 0)); o.x = r.x; o.y = r.z; o.angulo = (o.angulo || 0) + da; o._velocidade = ia.giro ? ia.v * 0.6 : ia.v; o._direcao = cl(da / Math.max(dt, 1e-3) * 0.25, -0.5, 0.5); o._freando = ia.v < ia.vAlvo * 0.6 && ia.v > 0.5;
    if (danoDe(o) >= 80 && !ia.morto) { ia.morto = true; ia.vAlvo = 0; ia.parado = 999; }
  }
  /** Contato viatura × carro (batida / PIT): a direção do carro (od-veiculos) já faz a viatura quicar e aplica dano nos dois. */
  function contato(st, o, ia) {
    if (!o || !ia) return; const p = st.pol, v = p._velocidade || 0, vAnt = st.vPrev, d = Math.hypot(o.x - p.x, o.y - p.y), mO = espec(o), mP = espec(p);
    const quicou = vAnt > 4 && v < vAnt * 0.5, agora = performance.now(); if (!quicou || d > (mO.L + mP.L) / 2 + 2 || agora - (st.tRam || 0) < 900) return;
    st.tRam = agora; st.rams++;
    const ca = Math.cos(o.angulo || 0), sa = Math.sin(o.angulo || 0), fx = p.x + Math.cos(p.angulo || 0) * mP.L / 2 - o.x, fz = p.y + Math.sin(p.angulo || 0) * mP.L / 2 - o.y;
    const lx = fx * ca + fz * sa, lz = -fx * sa + fz * ca, lateral = Math.abs(Math.sin(angNorm((p.angulo || 0) - (o.angulo || 0))));
    if (lx < -mO.L * 0.12 && (lateral > 0.25 || Math.abs(lz) > mO.W * 0.3) && vAnt > 6 && !ia.giro) {
      const w = (lz > 0 ? -1 : 1) * (3.2 + Math.random()); ia.giro = { t: 1.3, w, hx: ca, hz: sa }; ia.v = Math.max(ia.v, vAnt * 0.6); somaDano(o, 6); st.pontos += 150; narrar('pit', true); radio('Parceiro: manobra de contenção — ele rodou!');
    } else { ia.v = Math.max(0, ia.v - 5); st.pontos += 40; narrar('batida'); }
  }
  function terminar(motivo) {
    const st = PP.estado; if (!st || st.fim) return; st.fim = motivo;
    const txt = { preso: '🚔 SUSPEITO PRESO!', fugiu: '💨 O suspeito fugiu', tempo: '⏱ Tempo esgotado', chegou: '✅ Chegou à ocorrência', atrasou: '⏱ Não chegou a tempo', escoltaOk: '✅ Escolta concluída', escoltaFalhou: '❌ Escolta falhou', viaturaMorta: '🛑 Viatura inutilizada', abandonou: '⏹ Missão encerrada' }[motivo] || motivo;
    if (motivo === 'preso') st.pontos += 1000 + Math.max(0, Math.round((st.limite - st.t) * 4)); if (motivo === 'chegou') st.pontos += 600 + Math.max(0, Math.round((st.limite - st.t) * 8)); if (motivo === 'escoltaOk') st.pontos += 900;
    st.pontos = Math.max(0, st.pontos - Math.round(danoDe(st.pol) * 3)); st.fimTxt = txt + ' · ' + st.pontos + ' pontos';
    narrar({ preso: 'preso', fugiu: 'fugiu', tempo: 'fugiu', chegou: 'chegou', atrasou: 'atrasou', escoltaOk: 'escoltaOk', escoltaFalhou: 'escoltaFalhou', viaturaMorta: 'viaturaMorta' }[motivo] || txt, true);
    if (st.op.modo === 'patrulha' && st.sub && motivo !== 'abandonou' && motivo !== 'viaturaMorta') { setTimeout(() => voltarPatrulha(st), 4000); return; }
    setTimeout(() => { if (PP.estado === st && !PP.replay) resultado(st); }, motivo === 'abandonou' ? 0 : 2200);
  }
  function voltarPatrulha(st) {
    if (PP.estado !== st) return; [st.susp, st.atac, st.vip].forEach((o) => o && removerCarro(o)); st.susp = st.atac = st.vip = null; st.iaS = st.iaA = st.iaV = null; tirarFarol(st); st.alvoPt = null;
    st.fim = null; st.sub = null; st.limite = 0; st.chamadoEm = st.t + 30 + Math.random() * 40; alternarSirene(false); radio('Central: viatura liberada. Retorne à patrulha.');
  }
  function quadro(dt, view) {
    const st = PP.estado, V = view || V3(); if (!st || !V) return;
    if (!V._map || !(V._map.objects || []).includes(st.pol)) { encerrar(); return; }
    PP.estat.quadros++; dt = Math.min(dt || 0.016, 0.25);
    if (PP.replay) { passoReplay(dt); atualizarHud(); giroflex(st); return; }
    st.t += dt; if (st.recarga > 0) { st.recarga -= dt; if (st.recarga <= 0) { const n = Math.min(6, st.reserva); st.pente = n; st.reserva -= n; } }
    if (!st.fim) {
      [[st.susp, st.iaS], [st.atac, st.iaA], [st.vip, st.iaV]].forEach(([o, ia]) => moverIA(st, o, ia, dt));
      contato(st, st.susp, st.iaS); contato(st, st.atac, st.iaA);
      const dP = danoDe(st.pol); if (dP >= 80) terminar('viaturaMorta');
      const modo = st.sub || st.op.modo;
      if (modo === 'perseguicao' && st.susp && !st.fim) {
        const d = Math.hypot(st.susp.x - st.pol.x, st.susp.y - st.pol.y), vP = Math.abs(st.pol._velocidade || 0), parado = st.iaS.v < 1;
        if (d < 25) { st.pertoT += dt; if (st.pertoT > 6) { narrar('perto'); st.pertoT = 0; } } else st.pertoT = 0;
        if (d > 120) narrar('longe');
        if (d > 220) { st.longeT += dt; if (st.longeT > 12) terminar('fugiu'); } else st.longeT = Math.max(0, st.longeT - dt * 2);
        if (parado && d < (st.iaS.morto ? 14 : 9) && vP < 3) { st.paradoT += dt; if (st.paradoT > (st.iaS.morto ? 1.5 : 3)) terminar('preso'); } else st.paradoT = Math.max(0, st.paradoT - dt);
        if (st.limite && st.t > st.limite) terminar('tempo');
        if ((st.tRadio = (st.tRadio || 0) + dt) > 20) { st.tRadio = 0; radio('Central: suspeito segue rumo ' + rumo(Math.cos(st.susp.angulo || 0), Math.sin(st.susp.angulo || 0)) + ', a ' + Math.round(d) + ' m da viatura.'); }
      } else if (modo === 'corrida' && st.alvoPt) {
        const d = Math.hypot(st.alvoPt.x - st.pol.x, st.alvoPt.z - st.pol.y); if (d < 16) terminar('chegou'); else if (st.t > st.limite) terminar('atrasou');
      } else if (modo === 'escolta' && st.vip) {
        const ia = st.iaV; st.vipDist += ia.v * dt; const dV = Math.hypot(st.vip.x - st.pol.x, st.vip.y - st.pol.y);
        st.longeT = dV > 60 ? (st.longeT || 0) + dt : Math.max(0, (st.longeT || 0) - dt); if (st.longeT > 10) terminar('escoltaFalhou');
        ia.vAlvo = dV > 45 ? 25 / 3.6 : 45 / 3.6;   /* a autoridade espera a viatura */
        if (!st.atac && st.t > st.ataqueEm) { const o = criarSuspeito(st, { longe: true }); st.atac = o; st.susp = null; st.iaA = st.iaS; st.iaS = null; st.iaA.fugirDe = null; st.iaA.alvo = () => ({ x: st.vip.x, z: st.vip.y }); st.iaA.vAlvo = 75 / 3.6; st.iaA.acaso = 10; o.nome = 'Atacante'; radio('Central: veículo hostil se aproximando da autoridade!'); narrar('ataque', true); }
        if (st.atac) { const dA = Math.hypot(st.atac.x - st.vip.x, st.atac.y - st.vip.y); if (dA < 9 && !st.iaA.morto) { st.atacT += dt; if (st.atacT > 6) terminar('escoltaFalhou'); } if (st.iaA.morto || st.iaA.giro) { if (!st.atacNeut) { st.atacNeut = true; st.pontos += 500; radio('Parceiro: atacante neutralizado!'); } } }
        if (!st.fim && (st.vipDist >= st.vipMeta || st.t > st.limite)) terminar(st.vipDist >= st.vipMeta * 0.6 ? 'escoltaOk' : 'escoltaFalhou');
      } else if (st.op.modo === 'patrulha' && !st.sub && st.t > st.chamadoEm) {
        const m = Math.random() < 0.7 ? 'perseguicao' : 'corrida'; radio(m === 'perseguicao' ? 'Central: veículo em fuga nas proximidades. Viatura, assuma!' : 'Central: chamado urgente, apoio necessário!'); alternarSirene(true); iniciarModo(st, m);
      }
    }
    st.vPrev = st.pol._velocidade || 0; giroflex(st);
    /* gravação para o replay (10 amostras/s) */
    st.tRec += dt; if (st.tRec >= 0.1 && st.rec.length < 7200) { st.tRec = 0; const q = (o) => (o ? [+o.x.toFixed(2), +o.y.toFixed(2), +(o.angulo || 0).toFixed(3), +(o._velocidade || 0).toFixed(1)] : null); st.rec.push({ t: +st.t.toFixed(2), p: q(st.pol), s: q(st.susp), a: q(st.atac), v: q(st.vip), si: st.sirene ? 1 : 0 }); }
    atualizarHud();
  }

  // ─────────────────────────── replay ───────────────────────────
  function replay() {
    const st = PP.estado; if (!st || st.rec.length < 2) return false; fecharModal();
    const r = st.rec; PP.replay = { i: 0, t: 0, t0: r[0].t, dur: r[r.length - 1].t - r[0].t, objs: { p: st.pol, s: st.susp, a: st.atac, v: st.vip } };
    SOM.sirene(false); PP.cam = 1; PP._heli = null; return true;
  }
  function passoReplay(dt) {
    const R = PP.replay, st = PP.estado, rec = st.rec; R.t += dt; if (R.t > R.dur) { R.t = R.dur; if (!R.acabou) { R.acabou = true; setTimeout(() => { if (PP.replay === R) { sairReplay(); } }, 1500); } }
    const tt = R.t0 + R.t; while (R.i < rec.length - 2 && rec[R.i + 1].t < tt) R.i++; while (R.i > 0 && rec[R.i].t > tt) R.i--;
    const A = rec[R.i], B = rec[Math.min(rec.length - 1, R.i + 1)], k = B.t > A.t ? cl((tt - A.t) / (B.t - A.t), 0, 1) : 0;
    [['p', 'p'], ['s', 's'], ['a', 'a'], ['v', 'v']].forEach(([c, ob]) => { const o = R.objs[ob], a = A[c], b = B[c] || a; if (!o || !a) return; o.x = lerp(a[0], b[0], k); o.y = lerp(a[1], b[1], k); o.angulo = a[2] + angNorm(b[2] - a[2]) * k; o._velocidade = lerp(a[3], b[3], k); });
    st.sirene = !!A.si; st.pol.veiculo = Object.assign({}, st.pol.veiculo || {}, { sirene: st.sirene });
  }
  function sairReplay() { PP.replay = null; PP.cam = 0; const st = PP.estado; if (st) resultado(st); }

  // ─────────────────────────── encerrar ───────────────────────────
  function encerrar() {
    const st = PP.estado; PP.ativo = false; PP.replay = null; fecharModal(); if (!st) return;
    PP.estado = null; SOM.sirene(false); SOM.parar(); try { window.speechSynthesis && speechSynthesis.cancel(); } catch (e) { /* ignora */ }
    const V = V3(); if (V && V._carroControlado === st.pol) { try { V._sairDoCarro(); } catch (e) { V._carroControlado = null; } }
    [st.pol, st.susp, st.atac, st.vip].forEach((o) => o && removerCarro(o)); limparSobras(); tirarFarol(st);
    try { const TM = window.TimeManager, W = window.WeatherEnvironmentSystem, r = st.restaura || {}; if (st.op.noite && TM) { if (r.fonte === 'relogio') TM.setFonte('relogio'); else if (r.hora != null) TM.setHora(r.hora); } if (st.op.chuva && W && r.clima) W.setEstado(r.clima, { salvar: false }); } catch (e) { /* ignora */ }
    if (window.Minimapa3D) { Minimapa3D._forcar = st.mm0 || null; Minimapa3D.refazer(); }
    const h = document.getElementById('perseguicao-hud'); if (h) h.remove();
  }

  // ─────────────────────────── janelas (início e resultado) ───────────────────────────
  function fecharModal() { const m = document.getElementById('perseguicao-modal'); if (m) m.remove(); }
  function modal(html, wire) {
    fecharModal(); const d = document.createElement('div'); d.id = 'perseguicao-modal'; d.className = 'perseguicao-modal'; d.setAttribute('role', 'dialog');
    d.innerHTML = '<div class="perseguicao-caixa"><button type="button" class="perseguicao-x" data-fechar title="Fechar">✕</button>' + html + '</div>';
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-fechar]')) { e.stopPropagation(); fecharModal(); } });
    d.addEventListener('keydown', (e) => e.stopPropagation()); document.body.appendChild(d); if (wire) wire(d); return d;
  }
  const sel = (id, obj, v) => '<select id="' + id + '">' + Object.keys(obj).map((k) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + (obj[k].rot || obj[k]) + '</option>').join('') + '</select>';
  function abrir() {
    const o = PP._opcoes, temRua = !!G();
    modal('<h3>🚓 Perseguição policial</h3><p class="perseguicao-sub">Missões de viatura pelas ruas do mapa' + (temRua ? '' : ' — <b>este mapa não tem ruas (vias urbanas)</b>: o suspeito foge em campo aberto') + '.</p>'
      + '<label>Missão ' + sel('pp-modo', MODOS, o.modo) + '</label><label>Viatura ' + sel('pp-veic', VEICULOS, o.veiculo) + '</label><label>Dificuldade ' + sel('pp-dif', DIFS, o.dif) + '</label>'
      + '<label class="perseguicao-chk"><input type="checkbox" id="pp-noite"' + (o.noite ? ' checked' : '') + '> Noite</label><label class="perseguicao-chk"><input type="checkbox" id="pp-chuva"' + (o.chuva ? ' checked' : '') + '> Chuva</label><label class="perseguicao-chk"><input type="checkbox" id="pp-falar"' + (o.falar ? ' checked' : '') + '> Narrador com voz</label>'
      + '<div class="perseguicao-ajuda"><b>Comandos:</b> W/S/A/D dirige · <b>F</b> parceiro atira · <b>H</b> sirene · <b>C</b> câmera · ⏹ encerra. Pare o suspeito batendo na <b>lateral traseira</b> dele (ele roda), atirando nos pneus ou deixando o carro dele sem motor (dano ≥ 80 %), e pare do lado para prender. Se ele abrir mais de 220 m por 12 s, foge.</div>'
      + '<div class="perseguicao-acoes"><button type="button" class="btn primary" id="pp-ir">Começar</button></div>', (d) => {
      d.querySelector('#pp-ir').addEventListener('click', () => { const op = { modo: d.querySelector('#pp-modo').value, veiculo: d.querySelector('#pp-veic').value, dif: d.querySelector('#pp-dif').value, noite: d.querySelector('#pp-noite').checked, chuva: d.querySelector('#pp-chuva').checked, falar: d.querySelector('#pp-falar').checked }; fecharModal(); if (!iniciar(op) && window.Utils && Utils.toast) Utils.toast('Não foi possível iniciar a missão aqui.', { duration: 2000 }); });
    });
  }
  function resultado(st) {
    modal('<h3>' + st.fimTxt.split(' · ')[0] + '</h3><p class="perseguicao-sub">' + MODOS[st.op.modo] + ' · ' + DIFS[st.op.dif].rot + ' · ' + fmtT(st.t) + '</p>'
      + '<ul class="perseguicao-res"><li>Pontos: <b>' + st.pontos + '</b></li><li>Dano da viatura: ' + Math.round(danoDe(st.pol)) + ' %</li><li>Tiros: ' + (36 - st.pente - st.reserva) + ' · acertos: ' + st.acertos + '</li><li>Batidas no suspeito: ' + st.rams + '</li></ul>'
      + '<div class="perseguicao-acoes"><button type="button" class="btn" id="pp-replay"' + (st.rec.length > 2 ? '' : ' disabled') + '>▶ Replay</button><button type="button" class="btn" id="pp-denovo">Jogar de novo</button><button type="button" class="btn primary" id="pp-sair">Encerrar</button></div>', (d) => {
      d.querySelector('#pp-replay').addEventListener('click', (e) => { e.stopPropagation(); replay(); });
      d.querySelector('#pp-denovo').addEventListener('click', (e) => { e.stopPropagation(); const op = st.op; encerrar(); iniciar(op); });
      d.querySelector('#pp-sair').addEventListener('click', (e) => { e.stopPropagation(); encerrar(); });
    });
    const m = document.getElementById('perseguicao-modal'); if (m) m.querySelector('[data-fechar]').addEventListener('click', () => { setTimeout(() => { if (PP.estado === st && !PP.replay && !document.getElementById('perseguicao-modal')) encerrar(); }, 0); });
  }

  // ─────────────────────────── trânsito encosta com a sirene (gancho do od-transito) ───────────────────────────
  /** Chamado pelo od-transito para cada carro autônomo: 0 (normal) a 1 (encostar à direita e quase parar). */
  function encostar(o) {
    const st = PP.estado; if (!st || !st.sirene || st.fim || PP.replay) return 0; const p = st.pol, dx = o.x - p.x, dz = o.y - p.y, d = Math.hypot(dx, dz); if (d > 45) return 0;
    const fr = dx * Math.cos(p.angulo || 0) + dz * Math.sin(p.angulo || 0); return fr > -4 ? 1 : 0;
  }

  // ─────────────────────────── instalação ───────────────────────────
  function instalar() {
    const V = V3(); if (!V || V._perseguicaoBtn) return !!V; V._perseguicaoBtn = true;
    if (Array.isArray(V._FERRAMENTAS_CABECALHO) && !V._FERRAMENTAS_CABECALHO.includes('v3d-perseguicao')) V._FERRAMENTAS_CABECALHO = V._FERRAMENTAS_CABECALHO.concat('v3d-perseguicao');
    const mount = V.mount;
    V.mount = async function () {
      const r = await mount.apply(this, arguments);
      try {
        const c = this._container, bar = this._v3dTopbar || c, ref = (bar && (bar.querySelector('#v3d-hud') || bar.querySelector('#v3d-subsolo'))) || document.getElementById('v3d-subsolo');
        if (ref && !document.getElementById('v3d-perseguicao')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn sm v3d-btn-ferr'; b.id = 'v3d-perseguicao'; b.title = 'Perseguição policial: missões de viatura (perseguir, correr até a ocorrência, escoltar, patrulhar) pelas ruas do mapa'; b.textContent = '🚓 Perseguição'; ref.insertAdjacentElement('afterend', b); }
        if (limparSobras()) console.info('[Perseguição] carros temporários de uma missão anterior removidos');
      } catch (e) { console.warn('[Perseguição]', e); }
      return r;
    };
    const unmount = V.unmount; V.unmount = function () { try { encerrar(); } catch (e) { /* ignora */ } return unmount.apply(this, arguments); };
    document.addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('#v3d-perseguicao'); if (!b) return; e.stopPropagation(); abrir(); }, true);
    const E = window.EnvironmentTimeSystem; if (E && E.porQuadro) E.porQuadro.push(quadro);
    if (window.Minimapa3D) Minimapa3D.marcadores.push(() => { const st = PP.estado; if (!st) return []; const L = []; if (st.susp) L.push({ x: st.susp.x, z: st.susp.y, cor: '#ef4444', rotulo: 'Suspeito' }); if (st.atac) L.push({ x: st.atac.x, z: st.atac.y, cor: '#ef4444', rotulo: 'Atacante' }); if (st.vip) L.push({ x: st.vip.x, z: st.vip.y, cor: '#22c55e', rotulo: 'Autoridade' }); if (st.alvoPt) L.push({ x: st.alvoPt.x, z: st.alvoPt.z, cor: '#facc15', rotulo: 'Ocorrência' }); return L; });
    protegerSalvar();
    return true;
  }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 200); setTimeout(() => clearInterval(t), 20000); }
  Object.assign(PP, { iniciar, encerrar, abrir, atirar, alternarSirene, trocarCamera, replay, sairReplay, terminar, encostar, quadro, limparSobras, _novoMotorista: novoMotorista, _passo: passoMotorista });
  window.PerseguicaoPolicial = PP;
})();
