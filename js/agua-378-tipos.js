/* ============================================================================================================================================
 * js/agua-378-tipos.js — [378ª rodada, lote 8] TODOS OS OBJETOS DO CATÁLOGO QUE TÊM ÁGUA OU ESGOTO: quanto cabe em cada compartimento, por onde
 * entra, por onde sai e o que cada controle faz.
 *
 * Pedido (verbatim): "… use todos os elementos que envolvem água e esgoto, deste conexões, tubos, vaso sanitário, caixa de água, todos devem ser
 * funcionais e ter água dentro, esvaziando e enchendo os compartimentos."
 *
 * CAUSA de não funcionarem: mictório, ralo, caixa de inspeção, caixa de gordura, fossa, filtro, biodigestor, filtro de barro, purificador,
 * mangueira, hidrante, caixa de hidrante, caixa d'água, reservatório, calhas, grelha, bueiro, torre de resfriamento, chiller e fancoil eram só a
 * forma por fora: não tinham um "por dentro" com volume, nem entrada, nem saída.
 *
 * COMO LER: cada tipo é registrado em Agua378 (js/agua-378.js) com
 *   comps  → os compartimentos: V (litros), ini (cheio no começo, 0 a 1), linha (cor), formas (a água por dentro, em metros, no referencial do
 *            objeto: cil = cilindro ou cone em pé, cx = caixa, dei = cilindro deitado, tor = perfil girado, tubo = cano por pontos);
 *   passo  → o que acontece com a água a cada fração de segundo;
 *   acoes  → o que a tecla E oferece a mais;
 *   portas → os pontos de água e de esgoto, para encaixar os canos de js/hidraulica-364f.js.
 * As medidas de volume e vazão seguem as usadas em projeto: caixa acoplada de 6 L, válvula de descarga 1,7 L/s, lavatório 0,15 L/s, pia 0,25 L/s,
 * chuveiro 0,1 a 0,2 L/s, mictório 0,15 L/s, tanque 0,25 L/s (NBR 5626), ramais de esgoto DN 40 a 100 com caimento de 1 a 2 % (NBR 8160).
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  const A = window.Agua378; if (!A || A._tipos) return; A._tipos = true;
  const REG = A.registrar, num = A.API.num, cl = A.API.cl, TAU = Math.PI * 2, OD = () => window.ObjDet;
  /* ── formas da água ── */
  const cil = (x, z, y0, y1, r, r1) => ({ t: 'cil', x, z, y0, y1, r, r1: r1 == null ? r : r1 });            /* r embaixo, r1 em cima */
  const cx = (x, z, y0, y1, w, d, w1, d1) => ({ t: 'cx', x, z, y0, y1, w, d, w1: w1 == null ? w : w1, d1: d1 == null ? d : d1 });
  const dei = (x, y, z, r, L, eixo) => ({ t: 'dei', x, y, z, r, L, eixo: eixo || 'x' });
  const tor = (x, z, perfil) => ({ t: 'tor', x, z, perfil });                                              /* perfil = [[raio, y] …] de baixo para cima */
  const tub = (pts, r) => ({ t: 'tubo', pts, r });
  const volCil = (r, h, r1) => Math.PI * h / 3 * (r * r + r * (r1 == null ? r : r1) + (r1 == null ? r : r1) * (r1 == null ? r : r1)) * 1000;
  A.formas = { cil, cx, dei, tor, tub };
  /* ── portas para o encaixe dos canos ── */
  const PORTAS = {}; A.PORTAS = PORTAS;
  const pt = (id, p, n, dn, u, ponta) => ({ id, p, n, dn: String(dn), ponta: ponta || 'sold', u });
  /** registra os pontos de água/esgoto de um tipo no sistema de encaixe */
  let ligou = false;
  function portas(tipos, f) { [].concat(tipos).forEach((t) => { PORTAS[t] = f; if (ligou) ligarTipo(window.Hidraulica364, t); }); }
  A.portas = portas;
  function ligarTipo(H, t) { if (H.externos[t]) return; H.externos[t] = (o) => { const k = A.modelo(o), d = A.medidas(o, k); let L = null; try { L = PORTAS[t](o, k, d); } catch (e) { L = null; } if (!L) return null; return Array.isArray(L) ? { portas: L, cam: [], consumo: true, fixo378: true } : Object.assign({ cam: [], fixo378: true }, L); }; }
  (function ligarExternos(n) {
    const H = window.Hidraulica364; if (!H || !H.externos) { if (n < 200) setTimeout(() => ligarExternos(n + 1), 200); return; }
    ligou = true; Object.keys(PORTAS).forEach((t) => ligarTipo(H, t)); if (H.refazer) H.refazer();
  })(0);

  /* ── o que quase todos fazem ── */
  /** boia: pede água até o nível; fecha aos poucos perto do fim, como a boia de verdade */
  function boia(ap, c, Q, dt, api, linha) { const n = ap.comps[c]; if (!n || (n.man && n.man < 0)) return 0; const falta = n.V * (n.s.nivel || 0.95) - n.q; if (falta <= n.V * 1e-5) return 0; const q = Math.min(falta / dt, Q * cl(falta / (n.V * 0.06), 0.08, 1)); api.pede(ap, linha || 'entra', q, (L) => { n.q += L; n.vaz += L; }, dt); return 0; }
  /** o que passa do nível do ladrão desce para o esgoto */
  function ladrao(ap, c, api, linha) { const n = ap.comps[c]; if (n && n.q > n.V) { const s = n.q - n.V; n.q = n.V; api.drena(ap, s, linha); return s; } return 0; }
  /** registro de limpeza aberto e sem cano: a água da caixa sai pelo fundo, perto dela */
  function limpeza(ap, c, dt) { const n = ap.comps[c]; if (!A.API.aberto(ap.o, 'limpeza378') || !n) { ap.est.jato = 0; return 0; } const p = ap.pc && ap.pc.portas.find((x) => A.uDe(x.pt) === 'limpeza'); if (p && p.lig) { ap.est.jato = 0; return 0; } const s = Math.min(n.q, (0.15 + 1.1 * Math.sqrt(n.q / n.V)) * dt); n.q -= s; n.vaz -= s; ap.est.jato = s / dt; const r = A.raloPerto(ap, 2.6); if (r) r.ent = (r.ent || 0) + s; else A.rede().tot.chao += s; return s; }
  A.limpeza = limpeza;
  /** cuba com torneira, ralo e tampão */
  function cuba(ap, c, Q, chT, chP, dt, api, auto) {
    const n = ap.comps[c], o = ap.o, ab = auto || [].concat(chT).some((k) => api.aberto(o, k)); if (!n) return 0; let m = 0;
    if (ab) { api.pede(ap, 'fria', Q, (L) => { n.q += L; n.vaz += L; ap.est.jato = L / dt; }, dt); } else ap.est.jato = 0;
    if (![].concat(chP).some((k) => api.aberto(o, k))) { const s = Math.min(n.q, (0.12 + 0.6 * Math.sqrt(n.q / n.V)) * dt); if (s > 0) { n.q -= s; n.vaz -= s; api.drena(ap, s); m += s; } }
    return m + ladrao(ap, c, api);
  }
  const chavesT = (o, pre) => Object.keys(o.abertos || {}).filter((k) => k.indexOf(pre) === 0);
  const soma = (o, pre) => { let s = 0; chavesT(o, pre).forEach((k) => { if (o.abertos[k]) s++; }); return s; };
  let tGr = 0; const gravar = (o, p) => {   /* grava nas cópias do mapa (2D e 3D) e na própria peça; sem o 3D aberto, salva o mapa do 2D */
    try { const I = window.Interacao; if (I && I.gravarObj) I.gravarObj(o.id, p); } catch (e) { /* ignora */ } Object.keys(p).forEach((k) => { if (p[k] === undefined) delete o[k]; else o[k] = p[k]; });
    clearTimeout(tGr); tGr = setTimeout(() => { try { const V = window.View3D, M = window.MapView; if (!(V && V._map) && M && M._map && window.DB) DB.saveMap(M._map); } catch (e) { /* ignora */ } }, 700); A.acordar();
  };
  const alterna = (o, ch, pad) => { const a = Object.assign({}, o.abertos || {}); a[ch] = !A.API.aberto(o, ch, pad); gravar(o, { abertos: a }); if (window.AguaPorque380 && /^(limpeza378|saida378|registro378|torneira)/.test(ch)) AguaPorque380.mexeu(o, a[ch]); return a[ch]; };
  A.alterna = alterna; A.gravarObj = gravar;
  /** refaz a malha do objeto (tampa aberta, registro girado…) */
  const refaz = (o) => { try { const E = window.View3D && View3D._engine; if (E && E.rebuildObjectIncremental) E.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } }; A.refaz = refaz;
  const tampa = (rA, rF) => (ap) => { const ab = A.API.aberto(ap.o, 'tampa378'); return { rot: ab ? (rF || 'fechar a tampa') : (rA || 'abrir a tampa'), ex: () => { alterna(ap.o, 'tampa378'); refaz(ap.o); } }; };

  /* ═════════════════════════════════════════════ 1. CAIXAS D'ÁGUA E RESERVATÓRIOS ═════════════════════════════════════════════ */
  const CXA = { 310: [0.69, 1.04, 0.75], 500: [0.72, 1.24, 0.95], 1000: [0.97, 1.52, 1.16], 1500: [1.05, 1.77, 1.43], 2000: [1.12, 2.0, 1.66], 5000: [2.0, 2.45, 1.85] };   /* altura, Ø em cima, Ø embaixo (js/cabletray/ct-tubos.js) */
  const passoCaixa = (Q) => function (ap, dt, api) { boia(ap, 'agua', Q, dt, api); return ladrao(ap, 'agua', api, 'servida'); };
  /** [380ª V8] o registro de limpeza da caixa é o mesmo que está no cano dela, quando há um (js/agua-378.js) */
  const acaoLimpeza = A.acaoLimpeza = (ap) => { const ab = A.limpezaLigada(ap), n = (ap.regLimpeza || []).length; return { rot: (ab ? 'fechar o registro de limpeza' : 'abrir o registro de limpeza (esvazia)') + (n ? ' que está no cano' : ''), ex: () => A.alternaLimpeza(ap) }; };
  const acoesCaixa = (ap) => [tampa()(ap)].concat(ap.comps.celB ? [{ rot: A.API.aberto(ap.o, 'tampa378b') ? 'fechar a tampa da célula 2' : 'abrir a tampa da célula 2', ex: () => { alterna(ap.o, 'tampa378b'); refaz(ap.o); } }] : [], { rot: A.API.aberto(ap.o, 'boia378', true) ? 'fechar a entrada (registro da boia)' : 'abrir a entrada (registro da boia)', ex: () => alterna(ap.o, 'boia378', true) }, acaoLimpeza(ap));
  function caixaPoli(o, L) { const [H, dT, dB] = CXA[L] || CXA[1000], hc = H * 0.82, e = 0.012, y0 = e, y1 = hc * 0.93; const rA = (y) => dB / 2 + (dT / 2 - dB / 2) * (y / hc) - e; return [{ id: 'agua', rot: "caixa d'água", V: L, ini: 0.95, nivel: 0.95, saida: 0.03, y0, y1, linha: 'fria', formas: [cil(0, 0, y0, y1, rA(y0), rA(y1))] }]; }
  const litrosDe = (t) => +(String(t).match(/(\d+)$/) || [0, 1000])[1];
  REG(Object.keys(CXA).map((l) => 'ct-ha-caixa-dagua-' + l), {
    comps: (o) => caixaPoli(o, litrosDe(o.tipo)), tanque: 'agua', serveSe: () => true, acoes: acoesCaixa,
    passo(ap, dt, api) { if (api.aberto(ap.o, 'boia378', true)) boia(ap, 'agua', 0.35 + litrosDe(ap.o.tipo) / 6000, dt, api); return limpeza(ap, 'agua', dt) + ladrao(ap, 'agua', api); },
  });
  portas(Object.keys(CXA).map((l) => 'ct-ha-caixa-dagua-' + l), (o) => { const [H, dT, dB] = CXA[litrosDe(o.tipo)], hc = H * 0.82, yE = hc * 0.95, rE = dB / 2 + (dT / 2 - dB / 2) * 0.95, dn = litrosDe(o.tipo) >= 1500 ? '50' : '32'; return [pt('saida', [dB / 2 + 0.06, 0.09, 0], [1, 0, 0], dn, 'sai'), pt('entrada', [-rE - 0.05, yE, 0], [-1, 0, 0], '25', 'entra'), pt('limpeza', [0, 0.05, dB / 2 + 0.05], [0, 0, 1], '32', 'limpeza'), pt('ladrao', [0, yE, -rE - 0.05], [0, 0, -1], '32', 'dreno')]; });
  const RAG = (o, k, d) => {
    if (k === 'concreto_superior') { const w = d.W / 2 - 0.3, dd = d.D - 0.3, y0 = 0.2, y1 = d.H - 0.35, V = w * dd * (y1 - y0) * 1000; return [-1, 1].map((s, i) => ({ id: i ? 'celB' : 'agua', rot: i ? 'célula 2' : 'célula 1', V, ini: 0.93, nivel: 0.95, saida: 0.04, y0, y1, linha: 'fria', formas: [cx(s * d.W / 4, 0, y0, y1, w, dd)] })); }
    const L = k === 'polietileno_5000' ? 5000 : 1000, r = Math.min(d.W, d.D) / 2, e = 0.014, y0 = e, y1 = d.H * 0.78; return [{ id: 'agua', rot: "caixa d'água", V: L, ini: 0.94, nivel: 0.95, saida: 0.04, y0, y1, linha: 'fria', formas: [cil(0, 0, y0, y1, r * 0.87 - e, r * 0.99 - e)] }];
  };
  REG('reservatorio-agua', { comps: RAG, tanque: 'agua', acoes: acoesCaixa, passo(ap, dt, api) {
    const a = ap.comps.agua, b = ap.comps.celB, ab = api.aberto(ap.o, 'boia378', true), Q = a.V > 3000 ? 1.6 : 0.6; if (ab) { boia(ap, 'agua', Q, dt, api); if (b) boia(ap, 'celB', Q, dt, api); }
    let m = 0; if (b) { const d = (a.q / a.V - b.q / b.V) * a.V * 0.5, v = Math.sign(d) * Math.min(Math.abs(d), 4 * dt); if (Math.abs(v) > 1e-6) { a.q -= v; b.q += v; m = Math.abs(v); } m += ladrao(ap, 'celB', api); }   /* as duas células são vasos comunicantes pelo barrilete */
    return m + limpeza(ap, 'agua', dt) + ladrao(ap, 'agua', api);
  } });
  portas('reservatorio-agua', (o, k, d) => (window.Bombas378 ? Bombas378.bocasReserva(k, d.W, d.H, d.D).map((b) => pt(b[0], b[1], b[2], b[3], b[4])) : null));

  /* tanque364 = tanques de lavar roupa, de leite, de fluidos, IBC, pipa e reservatórios da 364ª/375ª */
  const LAVA = { plastico_coluna: [26], plastico_parede: [18], sintetico: [32], inox_lavanderia: [105], inox_cuba_dupla: [55, 55], lavadora_caixas: [180] };
  const TQ = {
    resfriador_leite: [2000, 'leite', (d) => [dei(0, 0.86, 0, 0.55, 1.9, 'x')], 0.6], agricola_pe: [5000, 'água', () => [cil(0, 0, 0.03, 1.78, 0.92)], 0.6], agua_vertical_pe: [10000, 'água', () => [cil(0, 0, 0.03, 2.35, 1.17)], 0.6],
    carreta_pipa: [4000, 'água', (d) => [dei(0, 1.25, 0, 0.62, 3.1, 'x')], 0.7], ibc_1000: [1000, 'água', (d) => [cx(0, 0, 0.17, d.H * 0.93, d.W * 0.9, d.D * 0.9)], 0.8], fluidos_vertical: [10000, 'produto', (d) => [cil(0, 0, d.H * 0.06, d.H * 0.9, Math.min(d.W, d.D) * 0.38)], 0.6],
    reservatorio_taca: [18000, 'água', () => [tor(0, 0, [[0.55, 12.07], [1.2, 12.55], [1.93, 13.24], [1.93, 15.0]])], 0.8],
  };
  REG('tanque364', {
    tanque: 'agua', serveSe: (t) => /^(agricola_pe|agua_vertical_pe|reservatorio_taca)$/.test(t.k), portaAberta: (t, p) => p.pt.id !== 'saida' || A.API.aberto(t.o, 'saida375'), saidaAberta: (t) => A.API.aberto(t.o, 'saida375', true),
    comps(o, k, d) {
      if (LAVA[k]) return LAVA[k].map((V, i) => ({ id: i ? 'cuba' + i : 'agua', rot: LAVA[k].length > 1 ? 'cuba ' + (i + 1) : 'bacia do tanque', V, ini: 0, linha: 'fria', proprio: true }));
      const m = TQ[k]; if (!m) { const V = Math.max(20, d.W * d.D * d.H * 600); return [{ id: 'agua', rot: 'tanque', V, ini: 0.6, formas: [cil(0, 0, d.H * 0.06, d.H * 0.88, Math.min(d.W, d.D) * 0.4)], y0: d.H * 0.06, y1: d.H * 0.88 }]; }
      const nv = o.tq364u && o.tq364u.nivel != null ? cl(+o.tq364u.nivel / 100, 0, 1) : m[3], f = m[2](d); return [{ id: 'agua', rot: m[1] === 'água' ? 'tanque' : 'tanque (' + m[1] + ')', V: m[0], ini: nv, saida: 0.02, linha: m[1] === 'leite' ? 'leite' : m[1] === 'produto' ? 'produto' : 'fria', formas: f, y0: f[0].y0 != null ? f[0].y0 : f[0].t === 'dei' ? f[0].y - f[0].r : 12.07, y1: f[0].y1 != null ? f[0].y1 : f[0].t === 'dei' ? f[0].y + f[0].r : 15 }];
    },
    passo(ap, dt, api) {
      if (LAVA[ap.k]) { if (ap.k === 'lavadora_caixas') return cuba(ap, 'agua', 0.9, ['torneira', 'registro', 'alavanca'], 'tampao', dt, api); return LAVA[ap.k].reduce((s, V, i) => s + cuba(ap, i ? 'cuba' + i : 'agua', 0.25, i ? 'torneira:' + i : 'torneira', i ? 'tampao:' + i : 'tampao', dt, api), 0); }
      if (/^(agricola_pe|agua_vertical_pe|reservatorio_taca)$/.test(ap.k)) boia(ap, 'agua', 1.5, dt, api); const v = ap.comps.agua.q / ap.comps.agua.V * 100; ap.o.tq364u = Object.assign(ap.o.tq364u || {}, { nivel: +v.toFixed(2) });
      if (api.aberto(ap.o, 'saida378')) { const n = ap.comps.agua, s = Math.min(n.q, 3 * dt); n.q -= s; ap.est.jato = s / dt; api.drena(ap, s); return s; } ap.est.jato = 0; return ladrao(ap, 'agua', api);
    },
    acoes: (ap) => (LAVA[ap.k] || /^(agricola_pe|agua_vertical_pe|reservatorio_taca)$/.test(ap.k) ? [] : [{ rot: A.API.aberto(ap.o, 'saida378') ? 'fechar a válvula de saída' : 'abrir a válvula de saída', ex: () => alterna(ap.o, 'saida378') }]),
  });
  A.LINHA.leite = { cor: 0xf4f1e6, rot: 'leite' }; A.LINHA.produto = { cor: 0xb7c94a, rot: 'produto' };

  /* ═════════════════════════════════════════════ 2. BANHEIRO ═════════════════════════════════════════════ */
  /* vaso: a caixa enche pela boia; a descarga despeja na bacia, a bacia enche acima do sifão, o sifão puxa tudo e o fecho hídrico volta */
  const VASO = { vaso_caixa_acoplada: 6, vaso_caixa_elevada: 9, vaso_caixa_externa: 9, vaso_valvula: 0 }, SELO = 2.4, BAC = 6;
  REG(Object.keys(VASO).concat('vaso-sanitario'), {
    comps(o) { const c = VASO[o.tipo] == null ? 6 : VASO[o.tipo], r = []; if (c) r.push({ id: 'caixa', rot: 'caixa de descarga', V: c, ini: 1, nivel: 1, linha: 'fria', proprio: true }); r.push({ id: 'bacia', rot: 'bacia (fecho hídrico)', V: BAC, ini: SELO / BAC, linha: 'fria', proprio: true }); return r; },
    passo(ap, dt, api) {
      const e = ap.est, c = ap.comps.caixa, b = ap.comps.bacia, sx = ap.o.semEsgoto; let m = 0;
      if (e.ev && e.ev.descarga) { e.desc = +e.ev.descarga || 6; e.ev.descarga = 0; }
      if (e.desc > 0) {
        if (c) { const v = Math.min(e.desc, c.q, 2.2 * dt); c.q -= v; c.vaz -= v; b.q += v; e.desc -= v; m += v; if (c.q < 0.02 * c.V || e.desc < 1e-3) e.desc = 0; }
        else { const v = Math.min(e.desc / dt, 1.7); api.pede(ap, 'fria', v, (L) => { b.q += L; e.desc = Math.max(0, e.desc - L); }, dt); e.esp = (e.esp || 0) + dt; if (e.esp > 12) { e.desc = 0; e.esp = 0; } }
      } else { e.esp = 0; if (c) boia(ap, 'caixa', 0.15, dt, api, 'fria'); }
      if (!sx) { if (b.q > SELO + 1.1) e.sifao = true; if (e.sifao) { const v = Math.min(b.q - SELO * 0.22, 2.9 * dt); if (v > 0) { b.q -= v; b.vaz -= v; api.drena(ap, v, 'esgoto'); m += v; } if (b.q <= SELO * 0.25 && !(e.desc > 0)) e.sifao = false; } else if (b.q > SELO) { const v = Math.min(b.q - SELO, 0.8 * dt); b.q -= v; api.drena(ap, v, 'esgoto'); m += v; } }
      if (!e.sifao && !(e.desc > 0) && b.q < SELO - 1e-3) { const v = Math.min(SELO - b.q, (c ? 0.05 : 0.35) * dt); if (c ? c.q > v : !ap.seca.fria) { if (c) c.q -= v; b.q += v; m += v; } }   /* o tubinho da boia repõe o fecho hídrico */
      if (b.q > BAC) { ap.est.derrama = b.q - BAC; b.q = BAC; A.rede().tot.chao += ap.est.derrama; } else ap.est.derrama = 0;
      return m;
    },
  });
  const Z2 = (d) => -d.D / 2;
  portas(Object.keys(VASO), (o, k, d) => (o.tipo === 'vaso_valvula' ? [pt('agua', [0, 1.09, Z2(d) - 0.02], [0, 1, 0], '40', 'fria'), pt('esgoto', [0, -0.02, 0.0], [0, -1, 0], '100', 'dreno')] : [pt('agua', [0.17, 0.25, Z2(d) - 0.01], [0, 0, -1], 'r12', 'fria', 'rosca'), pt('esgoto', [0, -0.02, 0.0], [0, -1, 0], '100', 'dreno')]));
  /* mictórios: o fecho hídrico fica no sifão; a descarga lava 1 L (individual) ou 2 L (calha) */
  REG(['mictorio_louca', 'mictorio', 'mictorio_coletivo'], {
    vis: true,
    comps(o, k, d) { const col = o.tipo === 'mictorio_coletivo' || k === 'coletivo'; if (col) { const L = +o.largura || d.W || 1.5; return [{ id: 'calha', rot: 'calha de inox', V: L * 0.26 * 0.18 * 1000, ini: 0.01, linha: 'servida', formas: [cx(0, -0.03, 0.013, 0.2, L - 0.01, 0.27, L - 0.01, 0.32)] }, { id: 'sifao', rot: 'sifão', V: 0.35, ini: 1, linha: 'servida', fixo: true }]; } return [{ id: 'bojo', rot: 'fundo da louça (fecho hídrico)', V: 1.2, ini: 0.4, linha: 'servida', formas: [cil(0, Z2(d) + 0.13, 0.03, 0.15, 0.055, 0.115)] }]; },
    passo(ap, dt, api) {
      const e = ap.est, n = ap.lista[0], col = !!ap.comps.calha; let m = 0; if (e.ev && e.ev.descarga) { e.desc = col ? 2 : 1; e.ev.descarga = 0; } if (e.ev && e.ev.registro != null) { e.cont = !!+e.ev.registro; e.ev.registro = null; } if (e.cont && !(e.desc > 0)) e.desc = 0.3;   /* registro aberto: água contínua */
      if (e.desc > 0) { api.pede(ap, 'fria', col ? 0.25 : 0.15, (L) => { n.q += L; e.desc -= L; e.jato = L / dt; }, dt); e.esp = (e.esp || 0) + dt; if (e.esp > 20) { e.desc = 0; } if (e.desc <= 0.001) e.desc = 0; } else { e.esp = 0; e.jato = 0; }
      const piso = col ? n.V * 0.004 : n.V * 0.4; if (n.q > piso && !ap.o.semEsgoto) { const v = Math.min(n.q - piso, (0.05 + (n.q - piso) * 0.9) * dt); n.q -= v; api.drena(ap, v, 'esgoto'); m = v; } return m + ladrao(ap, col ? 'calha' : 'bojo', api, 'esgoto');
    },
    acoes: (ap) => (/^mictorio(_louca)?$/.test(ap.o.tipo) ? [{ rot: 'dar descarga no mictório', ex: () => A.evento(ap.o, 'descarga', 1) }] : []),
  });
  portas(['mictorio_louca', 'mictorio_coletivo'], (o, k, d) => (o.tipo === 'mictorio_louca' ? [pt('agua', [0, 0.76, Z2(d) - 0.01], [0, 0, -1], '25', 'fria'), pt('esgoto', [0, 0.06, Z2(d) - 0.15], [0, 0, -1], '50', 'dreno')] : [pt('agua', [-0.18, 0.64, Z2(d) - 0.01], [0, 0, -1], '25', 'fria')]));
  portas('mictorio', (o, k, d) => (k === 'coletivo' ? [pt('agua', [-0.18, 0.64, Z2(d) - 0.01], [0, 0, -1], '25', 'fria')] : [pt('agua', [0, 0.76, Z2(d) - 0.01], [0, 0, -1], '25', 'fria'), pt('esgoto', [0, 0.06, Z2(d) - 0.15], [0, 0, -1], '50', 'dreno')]));
  /* [378ª] "use todos os elementos que envolvem água e esgoto, deste conexões, tubos, vaso sanitário, caixa de água, todos devem ser funcionais": pias, lavatórios
     e tanques só tinham a ponta do esgoto; a água fria chegava sem cano. O ponto fica na parede, atrás da peça: na altura do engate flexível (sob a bancada) ou no
     niple da torneira de parede. x e y no referencial da peça (y0 = altura do modelo em que a medida foi tirada). */
  const FRIA = {
    'pia|cozinha': [[-0.41, 0.54]], 'pia|cozinha_160': [[-0.12, 0.54]], 'pia|lavatorio': [[0.06, -0.08]], 'lavatorio_suspenso|': [[0.06, -0.08]], 'pia|bancada': [[0.06, -0.02]], 'bancada_cubas|': [[0.06, -0.02]],
    'pia|tanque': [[0, 1.05]], 'pia|canto_alvenaria': [[0.1, 0.55]], 'pia|lowpoly': [[0.1, 0.55]], 'pia-gabinete-357|': [[-0.277, 0.99]],
    'tanque364|inox_cuba_dupla': [[-0.45, 0.86], [0.02, 0.86]], 'tanque364|inox_lavanderia': [[0, 0.86]], 'tanque364|sintetico': [[0, 1.01]], 'tanque364|plastico_coluna': [[0, 0.98]], 'tanque364|plastico_parede': [[0, 0.4]],
  };
  portas(['pia', 'lavatorio_suspenso', 'bancada_cubas', 'pia-gabinete-357', 'tanque364'], (o, k, d) => {
    const L = FRIA[o.tipo + '|' + (k || '')] || FRIA[o.tipo + '|']; if (!L) return null;
    return { portas: L.map(([x, y], i) => pt(i ? 'agua' + (i + 1) : 'agua', [x, y, -d.D / 2 - 0.01], [0, 0, -1], 'r12', 'fria', 'rosca')), consumo: true, pia378: true };
  });
  /* lavatórios, bancadas, pias e gabinetes: a água aparece pela própria peça (js/objetos/pias-363.js), com o nível contado aqui */
  const CUBAS = (o, k) => { if (o.tipo === 'bancada_cubas' || (o.tipo === 'pia' && k === 'bancada')) return { n: cl((o.sanit && +o.sanit.cubas) | 0 || 2, 1, 6), V: 6, Q: 0.12, pre: 1 }; if (o.tipo === 'lavatorio_suspenso' || (o.tipo === 'pia' && k === 'lavatorio')) return { n: 1, V: 5, Q: 0.12 }; if (o.tipo === 'pia' && k === 'tanque') return { n: 1, V: 32, Q: 0.25 }; if (o.tipo === 'pia') return { n: 1, V: 18, Q: 0.2 }; return { n: 1, V: 22, Q: 0.2 }; };
  REG(['pia', 'lavatorio_suspenso', 'bancada_cubas', 'pia-gabinete-357'], {
    comps(o, k) { const c = CUBAS(o, k), r = []; for (let i = 0; i < c.n; i++) r.push({ id: 'cuba' + i, rot: c.n > 1 ? 'cuba ' + (i + 1) : 'cuba', V: c.V, ini: 0, linha: 'fria', proprio: true }); r.push({ id: 'sifao', rot: 'sifão (fecho hídrico)', V: 0.3, ini: 1, linha: 'servida', fixo: true }); return r; },
    passo(ap, dt, api) {
      const c = CUBAS(ap.o, ap.k), e = ap.est; let m = 0; if (e.ev && e.ev.torneira) { e.auto = +e.ev.torneira || 4; e.autoI = c.n > 1 ? ((e.autoI || 0) + 1) % c.n : 0; e.ev.torneira = 0; } if (e.auto > 0) e.auto = Math.max(0, e.auto - dt);   /* sensor, ou alguém do cenário lavando as mãos: abre sozinha por alguns segundos */
      for (let i = 0; i < c.n; i++) { const suf = c.n > 1 ? ':' + i : ''; m += cuba(ap, 'cuba' + i, c.Q, c.n > 1 ? ['torneira' + suf] : ['torneira', 'torneira:0'], c.n > 1 ? 'tampao' + suf : ['tampao', 'tampao:0'], dt, api, e.auto > 0 && (e.autoI || 0) === i); } return m;
    },
    /* o tanque já tem o tampão com corrente; as outras cubas ganham um tampão de borracha */
    acoes(ap, m) {
      if (ap.o.tipo === 'pia' && ap.k === 'tanque') return []; const c = CUBAS(ap.o, ap.k); let i = 0; if (c.n > 1 && m && m.ponto) { const dx = m.ponto.x - ap.x, dz = m.ponto.z - ap.z, lx = dx * Math.cos(ap.ry) - dz * Math.sin(ap.ry); i = cl(Math.floor((lx + ap.d.W / 2) / (ap.d.W / c.n)), 0, c.n - 1); }
      const ch = c.n > 1 ? 'tampao:' + i : 'tampao', ab = A.API.aberto(ap.o, ch); return [{ rot: (ab ? 'tirar o tampão do ralo' : 'pôr o tampão no ralo') + (c.n > 1 ? ' (cuba ' + (i + 1) + ')' : ''), ex: () => alterna(ap.o, ch) }];
    },
  });
  /* ralo: caixa sifonada enterrada; recebe o chuveiro e o que cai no piso perto dele */
  REG('ralo_sifonado', {
    comps: () => [{ id: 'caixa', rot: 'caixa sifonada', V: 2.9, ini: 0.55, linha: 'servida', formas: [cil(0, 0, -0.205, -0.015, 0.066, 0.071)] }],
    passo(ap, dt, api) { const n = ap.comps.caixa, ent = ap.ent || 0; ap.ent = 0; n.q += ent; const ent2 = (ap.o.sanit && ap.o.sanit.entupido) || ap.o.semEsgoto; let m = ent; const lim = n.V * 0.55; if (!ent2 && n.q > lim) { const v = Math.min(n.q - lim, 1.2 * dt); n.q -= v; api.drena(ap, v, 'servida'); m += v; } if (n.q > n.V) { const s = n.q - n.V; n.q = n.V; A.rede().tot.chao += s; ap.est.derrama = s / dt; } else ap.est.derrama = 0; return m; },
    recebe(ap, L) { ap.ent = (ap.ent || 0) + L; return true; },
    acoes: (ap) => [{ rot: 'despejar 5 L no ralo', ex: () => { ap.ent = (ap.ent || 0) + 5; A.acordar(); } }, { rot: ap.o.sanit && ap.o.sanit.entupido ? 'desentupir o ralo' : 'entupir o ralo (teste)', ex: () => gravar(ap.o, { sanit: Object.assign({}, ap.o.sanit || {}, { entupido: !(ap.o.sanit && ap.o.sanit.entupido) }) }) }],
  });
  portas('ralo_sifonado', () => [pt('esgoto', [0, -0.13, -0.12], [0, 0, -1], '50', 'dreno')]);
  /* chuveiros: a água desce para o ralo mais próximo */
  const raloPerto = (ap, r) => { const R = A.rede(); if (ap.est.ralo !== undefined && ap.est.raloV === R) return ap.est.ralo; ap.est.raloV = R; let b = null, bd = r; R.aps.forEach((x) => { if (x.o.tipo !== 'ralo_sifonado' || Math.abs(x.y - ap.y) > 2.6) return; const d = Math.hypot(x.x - ap.x, x.z - ap.z); if (d < bd) { bd = d; b = x; } }); A.ralos().forEach((c) => { const q = c.pc.ps, d = Math.hypot(q.x - ap.x, q.z - ap.z); if (d < bd && Math.abs(q.y - ap.y) < 2.6) { bd = d; b = c; } }); ap.est.ralo = b; return b; };
  A.raloPerto = raloPerto;
  /** quem recebe o que cai aqui: ralo, boca de lobo, grelha, cisterna de chuva (o mais perto, abaixo deste ponto) */
  /** quem recebe a água que sai desta peça (até r metros da borda dela, não do centro: a calha de 6 m escoa pela ponta). Primeiro quem está mais baixo; entre
      calhas da mesma altura a água só segue num sentido, senão uma devolveria para a outra. */
  const noRet = (ap, x, z) => { const c = Math.cos(ap.o.angulo || 0), s = Math.sin(ap.o.angulo || 0), dx = x - ap.x, dz = z - ap.z, u = dx * c + dz * s, v = -dx * s + dz * c, a = cl(u, -ap.d.W / 2, ap.d.W / 2), b = cl(v, -ap.d.D / 2, ap.d.D / 2); return [ap.x + a * c - b * s, ap.z + a * s + b * c, Math.hypot(u - a, v - b)]; };   /* ponto da peça mais perto de (x, z) e a distância até ele */
  const recebePerto = (ap, r) => { const R = A.rede(); if (ap.est.rcV === R) return ap.est.rc; ap.est.rcV = R; let b = null; for (const nivel of [0, 1]) { let bd = r, eu = R.aps.indexOf(ap); R.aps.forEach((x, i) => { if (x === ap || !x.def.recebe || x.y > ap.y + 0.2 || ap.y - x.y > 12) return; const igual = x.y > ap.y - 0.05; if (nivel === 0 ? igual : !igual || i < eu) return; const q = noRet(ap, x.x, x.z), d = noRet(x, q[0], q[1])[2] + 0.001 * Math.hypot(x.x - ap.x, x.z - ap.z); if (d < bd) { bd = d; b = x; } }); if (b) break; } ap.est.rc = b; return b; };
  /** cano de chuva com a boca aberta para cima debaixo da calha e ligado em quem recebe: a água entra por ele */
  const bocaDeChuva = (ap, r) => { const R = A.rede(); if (ap.est.bcV === R.verH && ap.est.bcR === R) return ap.est.bc; ap.est.bcV = R.verH; ap.est.bcR = R; let b = null, bd = 0.6; if (r.pc) R.canos.forEach((c) => { if (!c.desce || c.linha !== 'pluvial') return; c.pc.portas.forEach((p) => { if (p.lig || p.n[1] < 0.7 || p.w[1] > ap.y + ap.d.H || p.w[1] < ap.y - 0.6) return; const d = noRet(ap, p.w[0], p.w[2])[2]; if (d < bd) { bd = d; b = c; } }); }); ap.est.bc = b; return b; };
  const VCH = { eletrico: 5, ducha: 6, economico360: 4, cano360: 5, plastico360: 5, teto: 14, redondo360: 11, barra360: 8, piscina360: 12 };
  REG('chuveiro-eletrico', {
    comps: (o, k, d) => [{ id: 'corpo', rot: /^(eletrico|ducha|economico360)$/.test(k) ? 'câmara da resistência' : 'corpo do chuveiro', V: /^(teto|redondo360)$/.test(k) ? 1.2 : 0.35, ini: 0, linha: 'fria', saida: 0 }],
    passo(ap, dt, api) {
      const n = ap.comps.corpo, o = ap.o, ab = (api.aberto(o, 'registro') ? 1 : 0) + (api.aberto(o, 'quente') ? 1 : 0) + (api.aberto(o, 'lavapes') ? 1 : 0) + (o.ligado && !o.abertos ? 1 : 0), Q = (num((o.chuv376 || {}).vazao, VCH[ap.k] || 5) / 60) * Math.min(1, ab * 0.62 + (ab ? 0.38 : 0));
      let m = 0; if (ab) { if (api.aberto(o, 'quente') && !api.aberto(o, 'registro')) api.pede(ap, 'quente', Q, (L) => { n.q += L; }, dt); else api.pede(ap, 'fria', Q, (L) => { n.q += L; }, dt); }
      const sai = ab ? Math.min(n.q, Math.max(0, n.q - n.V * 0.9) + (n.q > n.V * 0.5 ? Q * dt : 0)) : Math.min(n.q, 0.02 * dt); if (sai > 0) { n.q -= sai; n.vaz -= sai; ap.est.jato = sai / dt; m += sai; const r = raloPerto(ap, 2.4); if (r) r.ent = (r.ent || 0) + sai; else api.drena(ap, sai, 'servida'); } else ap.est.jato = 0;
      return m + ladrao(ap, 'corpo', api);
    },
  });

  /* ═════════════════════════════════════════════ 3. ESGOTO (caixas, fossa, filtro, biodigestor, rede) ═════════════════════════════════════════════ */
  const fundoDe = (o, p) => { const f = o.esgoto && Number.isFinite(+o.esgoto.fundo) ? +o.esgoto.fundo : p; return Math.min(-0.25, f); };
  /** segura até o nível da saída; o que passa segue (a vazão cresce com a lâmina acima da saída) */
  const vert = (sel, Q) => function (n, ent, dt) { const c = n.lista[0], lim = c.V * sel; c.q += ent; const s = Math.min(Math.max(0, c.q - lim), Math.max(0.02, (c.q - lim) * 0.6 + Q * 0.15) * dt * 4); if (s > 0) { c.q -= s; c.vaz -= s; } if (c.q > c.V) { const x = c.q - c.V; c.q = c.V; A.rede().tot.chao += x; A.rede().transborda.add(n); } return s; };
  const cheiaE = (ap) => ap.lista[0].q > ap.lista[0].V * 0.985;
  const ESG = (o, rot, V, ini, formas, linha) => [{ id: 'agua', rot, V, ini, linha: linha || 'esgoto', formas, saida: 0 }];
  const tampaE = (ap) => [tampa('abrir a tampa da caixa', 'fechar a tampa da caixa')(ap), { rot: 'despejar um balde (10 L)', ex: () => { ap.ent = (ap.ent || 0) + 10; A.acordar(); } }];
  REG('caixa_inspecao', { comps: (o) => { const f = fundoDe(o, -0.8); return ESG(o, 'caixa de inspeção', 0.36 * (-f) * 1000, 0.05, [cx(0, 0, f, -0.06, 0.58, 0.58)]); }, esgoto: vert(0.05, 6), cheia: cheiaE, acoes: tampaE });
  REG('caixa_gordura', { comps: (o) => { const f = fundoDe(o, -0.7), h = -f - 0.08; return ESG(o, 'caixa de gordura', volCil(0.27, h), 0.72, [cil(0, 0, f, f + h, 0.27)], 'servida').concat([{ id: 'gordura', rot: 'gordura retida', V: volCil(0.27, h) * 0.2, ini: 0.25, linha: 'gordura', fixo: false }]); }, esgoto(n, ent, dt) { const g = n.comps.gordura, r = Math.min(ent * 0.004, g.V - g.q); if (r > 0) g.q += r; return vert(0.72, 3)(n, ent - Math.max(0, r), dt); }, cheia: cheiaE, acoes: (ap) => tampaE(ap).concat([{ rot: 'retirar a gordura', ex: () => A.encher(ap.id, 'gordura', -1) }]) });
  A.LINHA.gordura = { cor: 0xe5c55a, rot: 'gordura' }; A.LINHA.lodo = { cor: 0x4a3621, rot: 'lodo' };
  REG('fossa_septica', { comps: (o) => { const f = fundoDe(o, -1.85), h = -f - 0.12, V = volCil(0.72, h); return ESG(o, 'fossa séptica (líquido)', V, 0.82, [cil(0, 0, f, f + h, 0.72)]).concat([{ id: 'lodo', rot: 'lodo no fundo', V: V * 0.35, ini: 0.3, linha: 'lodo' }]); }, esgoto(n, ent, dt) { const l = n.comps.lodo, r = Math.min(ent * 0.003, l.V - l.q); if (r > 0) l.q += r; return vert(0.82, 4)(n, ent - Math.max(0, r), dt); }, cheia: cheiaE, acoes: (ap) => tampaE(ap).concat([{ rot: 'esgotar com o caminhão limpa-fossa', ex: () => { A.encher(ap.id, 'agua', -1); A.encher(ap.id, 'lodo', -1); } }]) });
  REG('filtro_anaerobio', { comps: (o) => { const f = fundoDe(o, -1.85), h = -f - 0.12; return ESG(o, 'filtro anaeróbio (água entre as britas)', volCil(0.72, h) * 0.5, 0.85, [cil(0, 0, f, f + h, 0.72)], 'servida'); }, esgoto: vert(0.85, 4), cheia: cheiaE, acoes: tampaE });
  REG('biodigestor', { comps: (o) => { const f = fundoDe(o, -1.95), h = -f - 0.12; return ESG(o, 'biodigestor', volCil(0.12, 0.45, 0.55) + volCil(0.55, Math.max(0.3, h - 0.45)), 0.86, [cil(0, 0, f, f + 0.45, 0.12, 0.55), cil(0, 0, f + 0.45, f + h, 0.55)]).concat([{ id: 'lodo', rot: 'lodo digerido (cone)', V: volCil(0.12, 0.45, 0.55), ini: 0.35, linha: 'lodo' }]); }, esgoto(n, ent, dt) { const l = n.comps.lodo, r = Math.min(ent * 0.002, l.V - l.q); if (r > 0) l.q += r; return vert(0.86, 4)(n, ent - Math.max(0, r), dt); }, cheia: cheiaE, acoes: (ap) => tampaE(ap).concat([{ rot: 'abrir a descarga do lodo', ex: () => A.encher(ap.id, 'lodo', -1) }]) });
  REG('rede_publica', { comps: (o) => { const f = fundoDe(o, -1.65); return ESG(o, 'poço de visita da rua', volCil(0.5, -f - 0.05), 0.06, [cil(0, 0, f, -0.05, 0.5)]); }, esgoto(n, ent, dt) { const s = vert(0.06, 20)(n, ent, dt), ete = A.rede().ete; if (ete) { ete.ent = (ete.ent || 0) + s; } return ete ? (A.rede().tot.esgoto += s, 0) : s; }, cheia: () => false, acoes: tampaE });
  portas(['caixa_inspecao', 'caixa_gordura', 'fossa_septica', 'filtro_anaerobio', 'biodigestor'], (o) => { const r = { caixa_inspecao: 0.33, caixa_gordura: 0.31, biodigestor: 0.6 }[o.tipo] || 0.78, f = fundoDe(o, -0.8); return [pt('ent', [0, f + 0.42 > -0.12 ? f + 0.2 : f + 0.42, -r], [0, 0, -1], '100', 'recebe')]; });

  /* poço de visita sob o tampão, e boca de lobo sob a grelha: a de águas pluviais recebe a chuva */
  REG('tampa-bueiro', {
    comps: (o, k) => { const q = /quadrada/.test(k), h = q ? 0.9 : 1.6; return [{ id: 'poco', rot: k === 'grelha_quadrada' ? 'boca de lobo' : k === 'concreto_quadrada' ? 'caixa de inspeção' : 'poço de visita', V: q ? 0.55 * 0.55 * h * 1000 : volCil(0.5, h), ini: 0.05, linha: k === 'redonda_60' || k === 'concreto_quadrada' ? 'esgoto' : 'pluvial', formas: q ? [cx(0, 0, -h - 0.05, -0.05, 0.55, 0.55)] : [cil(0, 0, -h - 0.05, -0.05, 0.5, 0.3)], saida: 0 }]; },
    passo(ap, dt, api) { const n = ap.comps.poco, ch = /grelha|agua/.test(ap.k) ? A.chuva() : 0, ent = ch * (ap.k === 'grelha_quadrada' ? 60 : 20) / 3600 * dt; n.q += ent + (ap.ent || 0); if (ent) A.rede().tot.chuva += ent; ap.ent = 0; const lim = n.V * 0.05, s = Math.min(Math.max(0, n.q - lim), ((n.q - lim) * 0.25 + 0.05) * dt); if (s > 0) { n.q -= s; api.drena(ap, s, n.s.linha); } if (n.q > n.V) n.q = n.V; return ent + Math.max(0, s); },
    recebe(ap, L) { ap.ent = (ap.ent || 0) + L; return true; }, acoes: (ap) => [tampa('abrir o tampão', 'fechar o tampão')(ap), { rot: 'despejar um balde (10 L)', ex: () => { ap.ent = (ap.ent || 0) + 10; A.acordar(); } }],
  });

  /* ═════════════════════════════════════════════ 4. ÁGUA DE BEBER ═════════════════════════════════════════════ */
  const GAL = (d) => { const hc = d.H - 0.5; return [tor(0, 0, [[0.028, hc + 0.005], [0.028, hc + 0.06], [0.126, hc + 0.13], [0.13, hc + 0.42], [0.105, hc + 0.475]])]; };
  function passoBeb(ap, dt, api) {
    const o = ap.o, be = o.beb374 || {}, n = ap.comps.gelada, g = ap.comps.galao, b = ap.comps.bandeja, bicas = soma(o, 'torneira:'); let m = 0;
    if (g) { const v = Math.min(g.q, Math.max(0, n.V - n.q), 0.12 * dt); if (be.entrada !== false && v > 0) { g.q -= v; n.q += v; m += v; } } else if (be.entrada !== false) boia(ap, 'gelada', 0.06, dt, api, 'fria');
    if (bicas && n.q > 1e-4) { const v = Math.min(n.q, bicas * 0.035 * dt); n.q -= v; n.vaz -= v; b.q += v * (be.copo === false ? 1 : 0.35); m += v; ap.est.jato = v / dt; A.rede().tot.bebida = (A.rede().tot.bebida || 0) + v * 0.65; } else ap.est.jato = 0;
    if (!g && be.dreno !== false && b.q > 0.005) { const v = Math.min(b.q, 0.05 * dt); b.q -= v; api.drena(ap, v); m += v; } if (b.q > b.V) { A.rede().tot.chao += b.q - b.V; b.q = b.V; } return m;
  }
  const BEBV = { garrafao: 2, industrial_inox: 25, purificador: 1.5, coluna: 3, colunaDupla: 5, parede: 3, bancada: 2, industrial: 50 };
  REG(['bebedouro', 'bebedouro369'], {
    comps(o, k, d) { const V = BEBV[k] || 2, gal = k === 'garrafao', r = [], hc = gal ? d.H - 0.5 : d.H; if (gal) r.push({ id: 'galao', rot: 'galão de 20 L', V: 20, ini: 0.8, linha: 'fria', formas: o.tipo === 'bebedouro' ? GAL(d) : [tor(0, 0, [[0.03, hc], [0.125, hc + 0.1], [0.13, hc + 0.4], [0.1, hc + 0.46]])] }); r.push({ id: 'gelada', rot: V >= 20 ? 'reservatório de água gelada' : 'serpentina de água gelada', V, ini: 1, nivel: 1, linha: 'gelada', formas: [cil(0, 0, hc * 0.38, hc * 0.38 + Math.min(hc * 0.4, V / 1000 / (Math.PI * Math.pow(Math.min(d.W, d.D) * 0.3, 2))), Math.min(d.W, d.D) * 0.3)] }, { id: 'bandeja', rot: 'bandeja de respingos', V: 0.8, ini: 0, linha: 'servida' }); return r; },
    passo: passoBeb, acoes: (ap) => (ap.comps.galao ? [{ rot: 'trocar por um galão cheio', ex: () => A.definir(ap.id, 'galao', 1) }] : []).concat(ap.comps.bandeja.q > 0.05 ? [{ rot: 'esvaziar a bandeja', ex: () => A.encher(ap.id, 'bandeja', -1) }] : []),
  });
  portas(['bebedouro', 'bebedouro369'], (o, k, d) => (k === 'garrafao' ? null : [pt('agua', [0.05, Math.min(0.45, d.H * 0.5), -d.D / 2 - 0.01], [0, 0, -1], 'r12', 'fria', 'rosca'), pt('esgoto', [-0.05, Math.min(0.35, d.H * 0.35), -d.D / 2 - 0.01], [0, 0, -1], '40', 'dreno')]));
  const TALHA = { barro_2v: [0.13, 0.26, 0.24, 2], barro_3v: [0.15, 0.3, 0.28, 3], barro_plastico: [0.13, 0.26, 0.24, 2], plastico: [0.125, 0.24, 0.22, 1] };
  REG('filtro-agua', {
    comps(o, k, d) { const t = TALHA[k]; if (!t) return [{ id: 'refil', rot: 'refil de carvão', V: 0.6, ini: 1, nivel: 1, linha: 'fria', formas: [cx(0, 0, 0.1, 0.3, 0.12, 0.08)] }]; const [R, Hi, Hs] = t; return [{ id: 'cima', rot: 'pote de cima (a filtrar)', V: volCil(R * 0.8, Hs * 0.9, R * 0.87), ini: 0.7, linha: 'fria', formas: [cil(0, 0, Hi + 0.012, Hi + Hs * 0.92, R * 0.78, R * 0.86)] }, { id: 'baixo', rot: 'pote de baixo (filtrada)', V: volCil(R * 0.86, Hi * 0.85, R * 0.88), ini: 0.5, linha: 'gelada', formas: [cil(0, 0, 0.02, Hi * 0.93, R * 0.82, R * 0.86)] }]; },
    passo(ap, dt, api) {
      const c = ap.comps.cima, b = ap.comps.baixo, ab = api.aberto(ap.o, 'torneira378'); let m = 0;
      if (c) { const vel = (TALHA[ap.k][3]) * 1.1 / 3600 * (0.35 + 0.65 * c.q / c.V), v = Math.min(c.q, b.V - b.q, vel * dt); if (v > 0) { c.q -= v; b.q += v; c.vaz -= v; b.vaz += v; m += v; } if (ab) { const s = Math.min(b.q, 0.03 * dt); b.q -= s; ap.est.jato = s / dt; A.rede().tot.bebida = (A.rede().tot.bebida || 0) + s; m += s; } else ap.est.jato = 0; return m; }
      boia(ap, 'refil', 0.05, dt, api, 'fria'); const r = ap.comps.refil; if (ab) { const s = Math.min(r.q, 0.03 * dt); r.q -= s; ap.est.jato = s / dt; A.rede().tot.bebida = (A.rede().tot.bebida || 0) + s; m += s; } else ap.est.jato = 0; return m;
    },
    acoes: (ap) => [{ rot: A.API.aberto(ap.o, 'torneira378') ? 'fechar a torneirinha' : 'abrir a torneirinha', ex: () => alterna(ap.o, 'torneira378') }].concat(ap.comps.cima ? [{ rot: 'encher o pote de cima', ex: () => A.encher(ap.id, 'cima', 1) }] : []),
  });
  portas('filtro-agua', (o, k, d) => (k === 'purificador' ? [pt('agua', [0, 0.05, -d.D / 2 - 0.01], [0, 0, -1], 'r12', 'fria', 'rosca')] : null));
  /* recipientes que já guardam o líquido no próprio objeto (obj.liquido): o nível é o mesmo dos dois lados */
  const Liq = () => window.Liquido, REC = (cap, rot) => ({
    comps(o) { const L = Liq(), l = L && L.liqDe ? L.liqDe(o, o.tipo) : o.liquido, c = L && L.capDe ? num(L.capDe(o.tipo, A.modelo(o)), cap) : cap; return [{ id: 'agua', rot, V: Math.max(0.05, c || cap), ini: l && l.nivel != null ? cl(+l.nivel, 0, 1) : 0, linha: 'fria', proprio: true }]; },
    passo(ap, dt, api) { const n = ap.comps.agua, L = Liq(), l = L && L.liqDe ? L.liqDe(ap.o, ap.o.tipo) : ap.o.liquido, lido = l && l.nivel != null ? cl(+l.nivel, 0, 1) : 0; if (ap.est.nl == null || Math.abs(lido - ap.est.nl) > 1e-4) { n.q = lido * n.V; ap.est.nl = lido; }
      let m = 0; if (api.aberto(ap.o, 'regar378')) { const s = Math.min(n.q, 0.09 * dt); n.q -= s; ap.est.jato = s / dt; A.rede().tot.jardim += s; m = s; if (n.q < 1e-3) ap.o.abertos.regar378 = false; } else ap.est.jato = 0;
      const f = n.q / n.V; if (Math.abs(f - (ap.est.nl || 0)) > 0.002 || (f === 0 && ap.est.nl > 0)) { ap.est.nl = f; const liq = Object.assign({ tipo: 'agua' }, l || {}, { nivel: +f.toFixed(4) }); ap.o.liquido = liq; if (!ap.est.tr || performance.now() - ap.est.tr > 500) { ap.est.tr = performance.now(); refaz(ap.o); } } return m; },
  });
  REG('garrafa-agua', REC(1, 'garrafa')); REG('regador', Object.assign(REC(5, 'regador'), { acoes: (ap) => [{ rot: A.API.aberto(ap.o, 'regar378') ? 'parar de regar' : 'regar', ex: () => alterna(ap.o, 'regar378') }] }));
  REG('jarra-cafe', REC(1.2, 'jarra'));

  /* ═════════════════════════════════════════════ 5. JARDIM E INCÊNDIO ═════════════════════════════════════════════ */
  /** com mangueira engatada a água passa pela torneira e entra nela; mangueira cheia com o gatilho solto segura a água, mesmo com a torneira aberta */
  REG('torneira-jardim', { comps: () => [{ id: 'corpo', rot: 'torneira', V: 0.05, ini: 1, nivel: 1, linha: 'fria' }], passo(ap, dt, api) { const n = ap.comps.corpo, mg = ap.est.mangueira && ap.est.mangueira.est.tor === ap && A.rede().ap.get(ap.est.mangueira.id) === ap.est.mangueira ? ap.est.mangueira : null; ap.est.jato = 0; if (!ap.o.ligado || (mg && mg.est.segura)) { boia(ap, 'corpo', 0.1, dt, api, 'fria'); return 0; } api.pede(ap, 'fria', 0.25, (L) => { ap.q += L; if (mg) { mg.ent = (mg.ent || 0) + L; return; } const r = raloPerto(ap, 0.9); ap.est.jato = L / dt; if (r) r.ent = (r.ent || 0) + L; else A.rede().tot.jardim += L; }, dt); return 0; } });
  portas('torneira-jardim', (o, k, d) => [pt('agua', [0, d.H * 0.7, -d.D / 2 - 0.01], [0, 0, -1], 'r12', 'fria', 'rosca')]);
  const MANG = { suporte_15: 15, suporte_30: 30 };
  REG('mangueira', {
    comps: (o, k) => { const L = MANG[k] || +(String(k).match(/(\d+)$/) || [0, 15])[1] || 15; return [{ id: 'dentro', rot: 'mangueira de ' + L + ' m', V: L * A.area(12.5 / 0.95) * 1000, ini: 0, linha: 'fria', formas: [cil(0, 0, 0.12, 0.34, 0.1)] }]; },
    passo(ap, dt, api) { const n = ap.comps.dentro, R = A.rede(), ab = api.aberto(ap.o, 'esguicho378'); if (ap.est.tv !== R) { ap.est.tv = R; let b = null, bd = 3; R.aps.forEach((x) => { if (x.o.tipo !== 'torneira-jardim') return; const d = Math.hypot(x.x - ap.x, x.z - ap.z); if (d < bd && Math.abs(x.y - ap.y) < 3) { bd = d; b = x; } }); ap.est.tor = b; }
      const t = ap.est.tor; if (t) { if (!t.est.mangueira || t.est.mangueira === ap || t.est.mangueira.est.tor !== t) t.est.mangueira = ap; ap.est.segura = n.q >= n.V * 0.999 && !ab; n.q += ap.ent || 0; ap.ent = 0; } else if (ab || api.aberto(ap.o, 'registro378')) api.pede(ap, 'fria', 0.25, (L) => { n.q += L; }, dt);
      let s = 0; if (ab && n.q > 1e-4) { s = Math.min(n.q, n.q >= n.V * 0.98 ? Math.max(0.02 * dt, n.q - n.V * 0.98 + 0.001) : 0.03 * dt); n.q -= s; R.tot.jardim += s; ap.est.jato = s / dt; } else ap.est.jato = 0; if (n.q > n.V) n.q = n.V; return s; },
    acoes: (ap) => [{ rot: A.API.aberto(ap.o, 'esguicho378') ? 'soltar o gatilho do esguicho' : 'apertar o gatilho do esguicho', ex: () => alterna(ap.o, 'esguicho378') }],
  });
  REG('aspersor', { comps: () => [{ id: 'corpo', rot: 'corpo do aspersor', V: 0.25, ini: 0, linha: 'fria', formas: [cil(0, 0, 0.005, 0.05, 0.04)] }], passo(ap, dt, api) { const n = ap.comps.corpo, Q = ap.k === 'oscilante' ? 0.24 : 0.2; if (ap.o.ligado) api.pede(ap, 'fria', Q, (L) => { n.q += L; }, dt); const s = ap.o.ligado ? Math.max(0, n.q - n.V * 0.9) : Math.min(n.q, 0.02 * dt); n.q -= s; A.rede().tot.jardim += s; ap.est.jato = 0; ap.est.vaz = s / dt; return s; } });
  REG('caixa-hidrante', {
    comps: (o, k, d) => [{ id: 'mangueira', rot: 'mangueira de 1½" × 15 m', V: 17, ini: 0, linha: 'incendio', formas: [dei(0, d.H * 0.52, k.indexOf('sobrepor') === 0 ? 0 : -0.08, Math.min(d.W, d.H) * 0.28, 0.05, 'z')] }], serve: false,
    passo(ap, dt, api) { const n = ap.comps.mangueira, reg = api.aberto(ap.o, 'registro378'), bico = api.aberto(ap.o, 'esguicho378'); if (reg) api.pede(ap, 'incendio', 2.2, (L) => { n.q += L; }, dt); let s = 0; if (bico) { s = reg ? Math.max(0, n.q - n.V * 0.95) : Math.min(n.q, 0.9 * dt); n.q -= s; A.rede().tot.chao += s; } ap.est.jato = s / dt; if (n.q > n.V) n.q = n.V; return s; },
    acoes: (ap) => [{ rot: A.API.aberto(ap.o, 'registro378') ? 'fechar o registro do hidrante' : 'abrir o registro do hidrante', ex: () => alterna(ap.o, 'registro378') }, { rot: A.API.aberto(ap.o, 'esguicho378') ? 'fechar o esguicho' : 'abrir o esguicho', ex: () => alterna(ap.o, 'esguicho378') }],
  });
  portas('caixa-hidrante', (o, k, d) => [pt('agua', [d.W * 0.3, d.H * 0.8, -(d.D / 2 + (k.indexOf('sobrepor') === 0 ? 0.01 : 0.17))], [0, 0, -1], '60', 'incendio')]);
  REG('hidrante', { comps: () => [{ id: 'coluna', rot: 'coluna', V: 7.5, ini: 0, linha: 'incendio', formas: [cil(0, 0, 0.05, 0.7, 0.105)] }], passo(ap, dt, api) { const n = ap.comps.coluna, ab = api.aberto(ap.o, 'registro378'); if (ab) api.pede(ap, 'incendio', 12, (L) => { n.q += L; }, dt); const s = ab ? Math.max(0, n.q - n.V * 0.93) : Math.min(n.q, 1.5 * dt); n.q -= s; ap.est.jato = ab ? s / dt : 0; if (ab) A.rede().tot.chao += s; else api.drena(ap, s, 'pluvial'); return s; }, acoes: (ap) => [{ rot: A.API.aberto(ap.o, 'registro378') ? 'fechar o hidrante' : 'abrir o hidrante', ex: () => alterna(ap.o, 'registro378') }] });
  portas('hidrante', () => [pt('agua', [0, -0.02, 0], [0, -1, 0], '100', 'incendio')]);

  /* ═════════════════════════════════════════════ 6. LAVANDERIA E COZINHA ═════════════════════════════════════════════ */
  const estMaq = (o) => { try { const E = window.Eletrodomesticos, r = E && (E.garantirRT ? E.garantirRT(o) : E.RT && E.RT.get(o.id)); return r && r.est && r.est.lav || null; } catch (e) { return null; } };
  function maquina(ap, V, nivel, dt, api) { const n = ap.comps.tambor, alvo = V * cl(nivel, 0, 1); let m = 0; if (alvo > n.q + 0.02) api.pede(ap, 'fria', Math.min((alvo - n.q) / dt, 0.6 * Math.max(1, A.cfg().vel / 20)), (L) => { n.q += L; n.vaz += L; }, dt); else if (alvo < n.q - 0.02) { const v = Math.min(n.q - alvo, 0.8 * Math.max(1, A.cfg().vel / 20) * dt); n.q -= v; n.vaz -= v; api.drena(ap, v, 'servida'); m = v; } return m; }
  REG('maquina-lavar', { comps: (o, k, d) => { const fr = /frontal|lava_seca/.test(k), H = d.H || 0.95; return [{ id: 'tambor', rot: 'tanque da lavadora', V: fr ? 45 : 70, ini: 0, linha: 'fria', formas: fr ? [dei(0, H * 0.48, 0, Math.min(d.W, d.H) * 0.34, d.D * 0.6, 'z')] : [cil(0, 0, H * 0.24, H * 0.72, Math.min(d.W, d.D) * 0.38)] }]; }, passo(ap, dt, api) { const S = estMaq(ap.o); return maquina(ap, ap.comps.tambor.V, S && S.estado !== 'parada' ? num(S.agua, 0) : 0, dt, api); }, sinal: (ap) => { const S = estMaq(ap.o); return S ? Math.round(num(S.agua, 0) * 200) : 0; } });
  REG('lava-loucas', { comps: (o, k, d) => [{ id: 'tambor', rot: 'cuba da lava-louças', V: 5, ini: 0, linha: 'fria', formas: [cx(0, 0, 0.16, 0.16 + 0.05, d.W * 0.82, d.D * 0.78)] }], passo(ap, dt, api) { const lig = !!ap.o.ligado || api.aberto(ap.o, 'lavar378'); if (lig) { ap.est.t = ((ap.est.t || 0) + dt) % 240; } else ap.est.t = 0; const t = ap.est.t; return maquina(ap, 5, !lig ? 0 : (t % 80) < 62 ? 0.9 : 0.02, dt, api); }, acoes: (ap) => [{ rot: A.API.aberto(ap.o, 'lavar378') ? 'parar a lavagem' : 'lavar a louça', ex: () => alterna(ap.o, 'lavar378') }] });
  /** nível da água de cada lavadora da loja (mesmas fases de js/objetos/od-lavanderia.js: enche, lava, enxágua, centrifuga) */
  const nivelLav = (q) => { if (q.tipo !== 'lavadora' || !/lavando|pausa|alerta/.test(q.estado)) return 0; const p = +q.prog || 0; return p < 0.1 ? 0.75 * p / 0.1 : p < 0.55 ? 0.75 : p < 0.7 ? 0.68 : p < 0.75 ? 0.68 * (0.75 - p) / 0.05 : 0; };
  const maqLav = (ap) => { const t = performance.now(); if (ap.est.mqT && t - ap.est.mqT < 400) return ap.est.mq; ap.est.mqT = t; let L = []; try { const S = window.Lavanderia && Lavanderia.estado(ap.id); L = S ? S.maquinas.filter((q) => q.tipo === 'lavadora') : []; } catch (e) { L = []; } ap.est.mq = L; return L; };
  const lavInd = (n) => ({ comps: (o, k, d) => { const r = []; for (let i = 0; i < n; i++) r.push({ id: i ? 'tambor' + i : 'tambor', rot: n > 1 ? 'lavadora ' + (i + 1) : 'cesto', V: 60, ini: 0, linha: 'fria', formas: n > 1 ? [] : [dei(0, d.H * (o.tipo === 'lava-seca-empilhada' ? 0.25 : 0.45), 0, Math.min(d.W, 1) * 0.33, d.D * 0.55, 'z')] }); return r; },
    passo(ap, dt, api) { const L = maqLav(ap); if (api.aberto(ap.o, 'lavar378')) ap.est.t = ((ap.est.t || 0) + dt) % 600; else ap.est.t = 0; let m = 0; ap.lista.forEach((c, i) => { let nv = L[i] ? nivelLav(L[i]) : 0; if (!nv && api.aberto(ap.o, 'lavar378')) nv = ((ap.est.t + i * 40) % 200) < 150 ? 0.7 : 0; const alvo = c.V * nv; if (alvo > c.q + 0.02) api.pede(ap, 'fria', Math.min((alvo - c.q) / dt, 0.7), (v) => { c.q += v; c.vaz += v; }, dt); else if (alvo < c.q - 0.02) { const v = Math.min(c.q - alvo, 1.2 * dt); c.q -= v; c.vaz -= v; api.drena(ap, v, 'servida'); m += v; } }); return m; },
    sinal: (ap) => { let s = 0; maqLav(ap).forEach((q) => { s = s * 5 + Math.round(nivelLav(q) * 20); }); return s; },
    acoes: (ap) => [{ rot: A.API.aberto(ap.o, 'lavar378') ? 'parar o ciclo com água' : 'fazer um ciclo com água', ex: () => alterna(ap.o, 'lavar378') }] });
  REG(['lavadora-industrial', 'lava-seca-empilhada'], lavInd(1)); REG('lavanderia', lavInd(6));
  portas(['maquina-lavar', 'lava-loucas', 'lavadora-industrial', 'lava-seca-empilhada'], (o, k, d) => [pt('agua', [0.1, Math.min(0.8, d.H * 0.8), -d.D / 2 - 0.01], [0, 0, -1], 'r34', 'fria', 'rosca'), pt('esgoto', [-0.1, Math.min(0.6, d.H * 0.6), -d.D / 2 - 0.01], [0, 0, -1], '40', 'dreno')]);

  /* ═════════════════════════════════════════════ 7. ÁGUA QUENTE E AR CENTRAL ═════════════════════════════════════════════ */
  REG('aquecedor-solar-363', {
    quente: true, tanque: 'boiler', serve: false,
    comps(o, k, d) { if (k === 'pvt') return [{ id: 'trocador', rot: 'trocador de calor da placa', V: 1.8, ini: 1, nivel: 1, linha: 'quente' }]; if (k === 'hidropainel') return [{ id: 'boiler', rot: 'reservatório de água potável', V: 30, ini: cl(num(o.agua363, 0) / 30, 0, 1), linha: 'gelada' }]; const V = k === 'tubos_vacuo' ? 150 : 200, y = d.H - 0.32; return [{ id: 'boiler', rot: 'boiler', V, ini: 1, nivel: 1, saida: 0.1, linha: 'quente', formas: [dei(0, y, -0.7, 0.23, 1.25, 'x')], y0: y - 0.23, y1: y + 0.23 }, { id: 'coletor', rot: k === 'tubos_vacuo' ? 'tubos a vácuo' : 'serpentina do coletor', V: k === 'tubos_vacuo' ? 28 : 1.6, ini: 1, nivel: 1, linha: 'fria' }]; },
    passo(ap, dt, api) { let m = 0; const b = ap.comps.boiler, c = ap.comps.coletor, t = ap.comps.trocador; if (ap.k === 'hidropainel') { ap.o.agua363 = +(b.q).toFixed(3); if (api.aberto(ap.o, 'torneira378')) { const s = Math.min(b.q, 0.03 * dt); b.q -= s; ap.est.jato = s / dt; A.rede().tot.bebida = (A.rede().tot.bebida || 0) + s; m = s; } else ap.est.jato = 0; return m; } if (t) { boia(ap, 'trocador', 0.05, dt, api, 'fria'); return 0; } if (c.q < c.V && b.q > 0) m += api.move(b, c, Math.min(c.V - c.q, 0.4 * dt)); boia(ap, 'boiler', 0.25, dt, api, 'entra'); if (api.aberto(ap.o, 'torneira378')) { const s = Math.min(Math.max(0, b.q - b.V * 0.1), 0.15 * dt); b.q -= s; ap.est.jato = s / dt; api.drena(ap, s); m += s; } else ap.est.jato = 0; return m; },
    acoes: (ap) => (ap.k === 'pvt' ? [] : [{ rot: A.API.aberto(ap.o, 'torneira378') ? 'fechar a torneira de prova' : 'abrir a torneira de prova', ex: () => alterna(ap.o, 'torneira378') }]),
  });
  portas('aquecedor-solar-363', (o, k, d) => (/pvt|hidropainel/.test(k) ? null : [pt('quente', [0.66, d.H - 0.32, -0.7], [1, 0, 0], '25', 'sai'), pt('entrada', [-0.66, d.H - 0.32, -0.7], [-1, 0, 0], '25', 'entra')]));
  /** há uma torneira de boia mecânica posta dentro deste tanque? então é ela que repõe a água */
  const temBoia = (ap) => { const R = A.rede(); if (ap.est.tbR !== R) { ap.est.tbR = R; const r = Math.max(ap.d.W, ap.d.D) / 2 * 1.05; ap.est.tb = R.aps.some((x) => x.o.tipo === 'boia-caixa378' && x.k !== 'eletrica' && Math.hypot(x.x - ap.x, x.z - ap.z) < r && x.y > ap.y - 0.3 && x.y < ap.y + ap.d.H); } return ap.est.tb; };
  REG('torre_resfriamento', { tanque: 'bacia', serve: false, comps: () => [{ id: 'bacia', rot: 'bacia da torre', V: 900, ini: 0.8, nivel: 0.82, linha: 'fria', formas: [cil(0, 0, 0.05, 0.32, 1.17, 1.13)] }], passo(ap, dt, api) { const n = ap.comps.bacia, on = (ap.o.hvac || {}).ligado !== false && A.arLigado(); let m = 0; if (on) { const ev = Math.min(n.q, 0.04 * dt); n.q -= ev; A.rede().tot.vapor = (A.rede().tot.vapor || 0) + ev; ap.est.chuva = 1; if (A.cfg().vel > 30) m = ev; } else ap.est.chuva = 0; if (!temBoia(ap)) boia(ap, 'bacia', 0.5, dt, api, 'fria'); return m + ladrao(ap, 'bacia', api, 'servida'); } });
  REG('chiller_ar', { comps: () => [{ id: 'evaporador', rot: 'evaporador (água gelada)', V: 62, ini: 1, nivel: 1, linha: 'gelada', formas: [dei(0, 0.5, 0, 0.2, 1.9, 'x')] }], passo(ap, dt, api) { const on = (ap.o.hvac || {}).ligado !== false && A.arLigado(); ap.est.circula = on ? 9 : 0; boia(ap, 'evaporador', 0.2, dt, api, 'fria'); return 0; } });
  REG('fancoil', { comps: () => [{ id: 'serpentina', rot: 'serpentina de água gelada', V: 1.6, ini: 1, nivel: 1, linha: 'gelada', formas: [cx(0, 0, 0.12, 0.2, 0.6, 0.6)] }, { id: 'bandeja', rot: 'bandeja de condensado', V: 1.2, ini: 0.08, linha: 'servida', formas: [cx(0, 0, 0.045, 0.075, 0.76, 0.76)] }], passo(ap, dt, api) { const b = ap.comps.bandeja, on = (ap.o.hvac || {}).ligado !== false && A.arLigado() && !(ap.o.hvac || {}).semAguaGelada; let m = 0; if (on) { b.q += 0.0004 * dt; if (A.cfg().vel > 30) m += 0.0004 * dt; } const lim = b.V * 0.12; if (b.q > lim && !ap.o.semEsgoto) { const v = Math.min(b.q - lim, 0.03 * dt); b.q -= v; api.drena(ap, v, 'servida'); m += v; } boia(ap, 'serpentina', 0.05, dt, api, 'fria'); return m + ladrao(ap, 'bandeja', api, 'servida'); } });

  /* ═════════════════════════════════════════════ 8. CHUVA: CALHAS, GRELHAS ═════════════════════════════════════════════ */
  /** calha: recebe a chuva do telhado e o balde; escoa pela ponta */
  const calha = (dims, vis) => ({
    vis: vis !== false,
    comps(o, k, d) { const g = dims(o, k, d); return [{ id: 'canal', rot: g.rot || 'canal da calha', V: g.V, ini: 0, linha: 'pluvial', formas: g.formas }]; },
    passo(ap, dt, api) { const n = ap.comps.canal, d = ap.d, ar = Math.max(1, d.W * 4), ent = A.chuva() * ar / 3600 * dt; if (ent) { n.q += ent; A.rede().tot.chuva += ent; } n.q += ap.ent || 0; const m0 = ent + (ap.ent || 0); ap.ent = 0; const s = Math.min(n.q, (n.q * 0.35 + (n.q > 0.02 ? 0.03 : 0.004)) * dt); n.q -= s; ap.est.jato = s / dt; if (s > 0) { const r = recebePerto(ap, 1.2), bc = r && bocaDeChuva(ap, r); if (bc) { bc.q += s; bc.vaz += s; } else if (r) r.ent = (r.ent || 0) + s; else api.drena(ap, s, 'pluvial'); } if (n.q > n.V) { A.rede().tot.chao += n.q - n.V; n.q = n.V; } return m0 + s; },
    recebe(ap, L) { ap.ent = (ap.ent || 0) + L; return true; }, acoes: (ap) => [{ rot: 'despejar um balde na calha (10 L)', ex: () => { ap.ent = (ap.ent || 0) + 10; A.acordar(); } }],
  });
  REG('calha-cocho', calha((o, k, d) => { const e = 0.05, w = Math.max(0.05, d.W - 2 * e), fv = k.indexOf('v_') === 0 ? 0.03 : k === 'trapezio' || k === 'vale_longa' ? w * 0.5 : k === 'meia_cana' ? w * 0.45 : w, L = d.D - 0.02, h = Math.max(0.04, d.H - e); return { V: (w + fv) / 2 * h * L * 1000, formas: [cx(0, 0, e, e + h * 0.96, fv, L, w, L)] }; }));
  REG('viga-calha', calha((o, k, d) => { const L = Math.max(d.W, d.D), aoX = d.W >= d.D, b = Math.min(d.W, d.D) - 0.16, h = d.H * 0.9, fv = 0.24; return { rot: 'canal da viga-calha', V: (b + fv) / 2 * h * L * 1000, formas: [aoX ? cx(0, 0, 0.01, h, L, fv, L, b) : cx(0, 0, 0.01, h, fv, L, b, L)] }; }));
  REG('emenda-calha', calha((o, k, d) => { const L = Math.max(d.W, d.D), aoX = d.W >= d.D, b = Math.max(0.05, Math.min(d.W, d.D) - 0.16); return { rot: 'fundo da emenda', V: Math.max(0.3, b * 0.05 * L * 1000), formas: [aoX ? cx(0, 0, 0.006, 0.05, L, b * 0.5) : cx(0, 0, 0.006, 0.05, b * 0.5, L)] }; }));
  REG(['grelha-canaleta368', 'cantoneira-canaleta368'], calha((o, k, d) => { const L = Math.max(d.W, d.D), aoX = d.W >= d.D, b = o.tipo === 'grelha-canaleta368' ? Math.max(0.08, Math.min(d.W, d.D) - 0.02) : 0.12; return { rot: 'canaleta embaixo', V: L * b * 0.14 * 1000, formas: [aoX ? cx(0, 0, -0.17, -0.03, L, b) : cx(0, 0, -0.17, -0.03, b, L)] }; }, false));

  /* ═════════════════════════════════════════════ 9. ESTAÇÕES E OBRAS GRANDES ═════════════════════════════════════════════ */
  REG('eta', {
    foraConta: true, longe: 160, vis: true,
    comps(o, k, d) { const W = d.W, D = d.D, r = [{ id: 'bruta', rot: 'chegada de água bruta', V: 9900, ini: 0.9, linha: 'bruta', formas: [cx(-W / 2 + 5.5, -D * 0.25, 0.1, 0.97, 8.6, 1.2)] }]; r.push({ id: 'floc', rot: 'floculadores', V: 4 * 3.4 * 3.4 * 2.7 * 1000, ini: 0.98, linha: 'bruta', formas: [0, 1, 2, 3].map((i) => cx(-W / 2 + 13 + i * 4, -D * 0.25, 0.2, 2.95, 3.4, 3.4)) }); r.push({ id: 'dec', rot: 'decantadores', V: 2 * 19.4 * 5.4 * 2.9 * 1000, ini: 0.98, linha: 'fria', formas: [-1, 1].map((s) => cx(W * 0.08, D * 0.12 + s * 3.4, 0.2, 3.15, 19.4, 5.4)) }); const f = []; for (let i = 0; i < 6; i++) f.push(cx(W * 0.3 + (i % 3) * 3.4 - 3.4, -D * 0.25 + Math.floor(i / 3) * 3.6 - 1.8, 0.2, 2.55, 2.6, 2.8)); r.push({ id: 'filt', rot: 'filtros de areia', V: 6 * 2.6 * 2.8 * 2.3 * 1000, ini: 0.95, linha: 'fria', formas: f }); r.push({ id: 'res', rot: 'reservatório de água tratada', V: volCil(5.8, 6.7), ini: 0.8, nivel: 0.96, linha: 'fria', formas: [cil(W / 2 - 9, D * 0.22, 0.2, 6.9, 5.8)] }); return r; },
    passo(ap, dt, api) { const C = ap.comps, R = A.rede(), ab = api.aberto(ap.o, 'captacao378', true), sai = Math.max(0, R.tot.rua - (ap.est.rua || 0)); ap.est.rua = R.tot.rua; let m = 0; const gasto = Math.min(C.res.q, sai); C.res.q -= gasto; m += gasto; const Q = 60 * dt; if (ab && C.res.q < C.res.V * 0.95) { const v = Math.min(Q, C.bruta.V - C.bruta.q + Q); C.bruta.q += v; [['bruta', 'floc'], ['floc', 'dec'], ['dec', 'filt'], ['filt', 'res']].forEach(([a, b]) => { m += api.move(C[a], C[b], Math.min(Q, Math.max(0, C[a].q - C[a].V * 0.88), C[b].V * (b === 'res' ? 0.96 : 0.99) - C[b].q + Q)); }); ap.lista.forEach((n) => { if (n.q > n.V) n.q = n.V; }); if (C.bruta.q > C.bruta.V * 0.9) C.bruta.q = C.bruta.V * 0.9; } return m; },
    acoes: (ap) => [{ rot: A.API.aberto(ap.o, 'captacao378', true) ? 'fechar a captação de água bruta' : 'abrir a captação de água bruta', ex: () => alterna(ap.o, 'captacao378', true) }],
  });
  A.LINHA.bruta = { cor: 0x8a7a52, rot: 'água bruta' };
  REG('ete', {
    longe: 160, vis: true, esgoto(n, ent) { n.ent2 = (n.ent2 || 0) + ent; return 0; },
    comps(o, k, d) { const W = d.W, D = d.D, R = Math.min(7, D * 0.2) - 0.2; return [{ id: 'grade', rot: 'grade e caixa de areia', V: 7.6 * 1.6 * 0.9 * 1000, ini: 0.85, linha: 'esgoto', formas: [cx(-W / 2 + 6, 0, 0.12, 1.02, 7.6, 1.6)] }, { id: 'uasb', rot: 'reatores UASB', V: 2 * volCil(4.8, 5.7), ini: 0.95, linha: 'esgoto', formas: [-1, 1].map((s) => cil(-W * 0.18, s * D * 0.22, 0.2, 5.9, 4.8)) }, { id: 'filtro', rot: 'filtro biológico', V: volCil(5.8, 3.2) * 0.4, ini: 0.5, linha: 'servida', formas: [cil(W * 0.08, 0, 0.1, 3.4, 5.8)] }, { id: 'dec', rot: 'decantadores secundários', V: 2 * volCil(R, 1.2), ini: 0.92, linha: 'servida', formas: [-1, 1].map((s) => cil(W * 0.3, s * D * 0.25, 0.1, 1.28, R)) }, { id: 'lodo', rot: 'leitos de secagem de lodo', V: 4 * 5.6 * 3.2 * 0.45 * 1000, ini: 0.3, linha: 'lodo', formas: [0, 1, 2, 3].map((i) => cx(W / 2 - 4, -D / 2 + 4 + i * 4.2, 0.1, 0.55, 5.6, 3.2)) }]; },
    passo(ap, dt, api) { const C = ap.comps, e = (ap.ent2 || 0) + (ap.ent || 0); ap.ent2 = 0; ap.ent = 0; C.grade.q += e; let m = e; [['grade', 'uasb', 0.85], ['uasb', 'filtro', 0.95], ['filtro', 'dec', 0.5]].forEach(([a, b, l]) => { const v = Math.max(0, Math.min((C[a].q - C[a].V * l), 80 * dt)); if (v > 0) { C[a].q -= v; const ld = a === 'uasb' ? v * 0.004 : 0; C.lodo.q = Math.min(C.lodo.V, C.lodo.q + ld); C[b].q += v - ld; m += v; } }); const s = Math.max(0, Math.min(C.dec.q - C.dec.V * 0.92, 80 * dt)); if (s > 0) { C.dec.q -= s; A.rede().tot.tratado = (A.rede().tot.tratado || 0) + s; m += s; } ap.est.jato = s / dt; return m; },
    acoes: (ap) => [{ rot: 'retirar o lodo seco', ex: () => A.encher(ap.id, 'lodo', -1) }],
  });
  REG('roda-dagua-363', { foraConta: true, longe: 40, comps(o, k) { const p = k === 'pequena'; return [{ id: 'canaleta', rot: 'canaleta de madeira', V: p ? 18 : 70, ini: 0.6, linha: 'fria' }, { id: 'cacambas', min: 0.15, rot: 'caçambas cheias', V: p ? 16 * 1.2 : 24 * 6, ini: 0, linha: 'fria' }, { id: 'poca', rot: 'canal de baixo', V: p ? 60 : 320, ini: 0.4, linha: 'fria' }]; }, passo(ap, dt, api) { const p = ap.k === 'pequena', Q = p ? 4 : 28, ab = ap.o.agua363 !== false, C = ap.comps; let m = 0; const e = Math.min(C.canaleta.V - C.canaleta.q + (ab ? Q * dt : 0), Q * dt); if (e > 0) { C.canaleta.q += e; m += e; } if (ab) { const v = Math.min(C.canaleta.q, Q * dt); C.canaleta.q -= v; C.cacambas.q += v; } const lim = C.cacambas.V * 0.35, s = Math.max(0, Math.min(C.cacambas.q - (ab ? lim : 0), Q * 1.3 * dt)); C.cacambas.q -= s; C.poca.q += s; m += s; const t = Math.max(0, C.poca.q - C.poca.V * 0.4), u = Math.min(t, (t * 0.5 + 1) * dt); C.poca.q -= u; m += u; ap.est.rpm = ab ? 21 / Math.sqrt(p ? 1.6 : 3) : 0; return ab ? m : (m > 1e-3 ? m : 0); } });
  REG('usina-hidreletrica', { foraConta: true, longe: 900, comps() { return [{ id: 'lago', min: 0.2, rot: 'reservatório da barragem', V: 4e9, ini: 0.86, linha: 'fria' }]; }, passo(ap, dt) { const n = ap.comps.lago, u = window.Usinas && Usinas.cfgDe ? Usinas.cfgDe(ap.o) : ap.o.usina || {}, qM = num(u.mw, 2000) * 1e6 / (1000 * 9.81 * num(u.queda, 90) * 0.9), qR = num(u.vazaoRio, 0) || qM * 1.25, qT = u.ligada === false ? 0 : Math.min(qR, qM), vert = Math.max(0, qR - qM) * (n.q > n.V * 0.985 ? 1 : 0), d = (qR - qT - vert) * 1000 * dt; n.q = cl(n.q + d, n.V * 0.2, n.V * 0.99); ap.est.vaz = (qT + vert) * 1000; return 0; } });
  /* o carro que está sendo lavado traz a marca "🧽 Lavando" (js/objetos/od-oficina.js) */
  const lavaJato = (ap) => { const t = performance.now(); if (ap.est.ljT && t - ap.est.ljT < 500) return ap.est.lj; ap.est.ljT = t; const r = Math.max(ap.d.W, ap.d.D) / 2 + 2; ap.est.lj = (A.rede().map.objects || []).some((o) => o._servico && /Lavando/.test(o._servico.rot || '') && Math.hypot(o.x - ap.x, o.y - ap.z) < r); return ap.est.lj; };
  REG('lava-jato', { longe: 60, comps(o, k, d) { return [{ id: 'cisterna', rot: 'cisterna enterrada', V: 3000, ini: 0.85, nivel: 0.9, linha: 'fria', formas: [cx(d.W * 0.36, d.D * 0.32, -1.45, -0.15, 2.4, 1.2)] }, { id: 'reuso', rot: 'caixa separadora (reúso)', V: 2000, ini: 0.5, linha: 'servida', formas: [cx(-d.W * 0.36, d.D * 0.32, -1.35, -0.15, 1.7, 1.0)] }]; }, passo(ap, dt, api) { const C = ap.comps, lava = lavaJato(ap) || api.aberto(ap.o, 'lavar378'); boia(ap, 'cisterna', 0.6, dt, api, 'fria'); let m = 0; if (lava) { const v = Math.min(C.cisterna.q, 5 * dt); C.cisterna.q -= v; C.reuso.q += v * 0.9; A.rede().tot.chao += v * 0.1; m = v; ap.est.jato = v / dt; } else ap.est.jato = 0; const r = Math.min(Math.max(0, C.reuso.q - C.reuso.V * 0.5), 0.8 * dt); if (r > 0 && C.cisterna.q < C.cisterna.V * 0.9) m += api.move(C.reuso, C.cisterna, r); return m + ladrao(ap, 'reuso', api, 'servida'); }, acoes: (ap) => [{ rot: A.API.aberto(ap.o, 'lavar378') ? 'desligar os bicos' : 'ligar os bicos (sem carro)', ex: () => alterna(ap.o, 'lavar378') }] });
  /* ═════════════════════════════════════════════ 10. TUBOS E CONEXÕES (água fria, água quente e acessórios) ═════════════════════════════════════════════ */
  /* CAUSA de não passarem água: as famílias ct-af, ct-aq e ct-ha só tinham desenho; nenhuma peça dizia onde são as suas bocas. As bocas vêm do próprio
     construtor da peça (mb.portas378 em js/cabletray/ct-tubos.js); a rota tem uma em cada ponta e um tê onde outra rota encosta no meio dela. */
  const CTS = () => window.CableTraySystem, ROSCA = { '1/2': 'r12', '3/4': 'r34', '1': 'r1', '1.1/4': 'r114', '1 1/4': 'r114', '1.1/2': 'r112', '1 1/2': 'r112' }, SOLD = [20, 25, 32, 40, 50, 60, 75];
  const dnMm = (mm) => { if (mm >= 100) return '100'; let b = SOLD[0]; SOLD.forEach((v) => { if (Math.abs(v - mm) < Math.abs(b - mm)) b = v; }); return Math.abs(b - mm) <= 3.5 ? String(b) : String(Math.round(mm)); };
  const roscaDe = (m) => ROSCA[String(m || '').replace(/["”]/g, '').trim()] || null;
  const linhaCT = (t) => (/^ct-aq/.test(t) ? 'quente' : 'fria');
  function portasCT(o) {
    const S = CTS(); if (!S || !S.mbPeca) return null; const mb = S.mbPeca(o), Q = mb && mb.portas378; if (!Q || !Q.length) return null; const cal = S.cfgDe(o), rm = roscaDe(cal.medida), conex = !/-reta$|abracadeira/.test(o.tipo);
    const L = Q.map((q) => ({ id: q.id, p: q.p, n: q.n, dn: q.rosca ? roscaDe(q.rosca) : rm && !/azul/.test(o.tipo) ? rm : dnMm(q.de), ponta: q.rosca ? 'roscaF' : rm && !/azul/.test(o.tipo) ? (conex ? 'roscaF' : 'rosca') : 'sold' }));
    const c = L.length > 1 ? centro(L) : null, cam = L.length === 1 ? [[L[0].p, somaV(L[0].p, L[0].n, -0.02)]] : L.length === 2 ? [[L[0].p, c, L[1].p]] : [[L[0].p, c, L[1].p], [c, L[2].p]];
    return { portas: L, cam, linha378: linhaCT(o.tipo), papel378: /registro/.test(o.tipo) ? 'registro' : /retencao/.test(o.tipo) ? 'retencao' : /-cap$/.test(o.tipo) ? 'tampao' : /descarga/.test(o.tipo) ? 'registro' : '', fechado378: /descarga/.test(o.tipo), fixo378: false };
  }
  const somaV = (p, n, k) => [p[0] + n[0] * k, p[1] + n[1] * k, p[2] + n[2] * k];
  /** nó da peça: onde os eixos das bocas se encontram */
  function centro(L) { const a = L[0], b = L[1], d = [b.p[0] - a.p[0], b.p[1] - a.p[1], b.p[2] - a.p[2]], na = a.n, nb = b.n, c = na[0] * nb[0] + na[1] * nb[1] + na[2] * nb[2]; if (Math.abs(c) > 0.999) return [(a.p[0] + b.p[0]) / 2, (a.p[1] + b.p[1]) / 2, (a.p[2] + b.p[2]) / 2]; const da = d[0] * na[0] + d[1] * na[1] + d[2] * na[2], db = d[0] * nb[0] + d[1] * nb[1] + d[2] * nb[2], t = (da - c * db) / (1 - c * c); return somaV(a.p, na, t); }
  /* rotas: bocas nas pontas e tês onde outra rota chega no meio do trecho (o desenho já faz o tê: CTTubos.relacoes) */
  const RT = { mapa: null, n: -1, tk: 0, L: [] };
  function rotas() { const H = window.Hidraulica364, m = H && H.est.mapa, S = CTS(); if (!m || !S) return []; const n = (m.objects || []).length, t = performance.now(); if (RT.mapa === m && RT.n === n && t - RT.tk < 60) return RT.L; RT.mapa = m; RT.n = n; RT.tk = t; RT.L = m.objects.filter((o) => /^ct-(af|aq)-rota$/.test(o.tipo)).map((o) => { let W = []; try { W = S.pontosMundo(o).map((p) => [p.x, p.y, p.z]); } catch (e) { W = []; } const bx = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; W.forEach((p) => { for (let i = 0; i < 3; i++) { bx[i] = Math.min(bx[i], p[i]); bx[i + 3] = Math.max(bx[i + 3], p[i]); } }); return { o, W, bx }; }).filter((r) => r.W.length > 1); return RT.L; }
  const dirV = (a, b) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1; return [d[0] / l, d[1] / l, d[2] / l]; };
  function portasRota(o) {
    const S = CTS(); if (!S || !S.pontosLocais) return null; const P = S.pontosLocais(o).map((p) => [p[0], p[1], p[2]]); if (P.length < 2) return null; const cal = o.calha || {}, bt = cal.bitolas || [], N = P.length, med = S.cfgDe(o).medida, dnDe = (m) => { const r = roscaDe(m); return r || dnMm(+String(m).replace(',', '.') || 25); };
    const dnI = dnDe(bt[1] || med), dnF = dnDe(bt[N - 1] || med), L = []; /* a ponta livre de uma rota de água leva tampão, a não ser que a pessoa escolha "livre" ou "consumo" (é assim que ela é desenhada): encaixa normalmente e, sem nada ligado, não pinga */
    const fecha = (q) => (cal[q] || cal.pontas || 'cap') === 'cap'; const eu = rotas().find((r) => r.o === o);
    L.push({ id: 'a', p: P[0], n: dirV(P[1], P[0]), dn: dnI, ponta: 'sold', cap: fecha('pontaInicio') }); L.push({ id: 'b', p: P[N - 1], n: dirV(P[N - 2], P[N - 1]), dn: dnF, ponta: 'sold', cap: fecha('pontaFim') });
    if (eu) { const W = eu.W, a = +o.angulo || 0, c = Math.cos(a), s = Math.sin(a), loc = (v) => [v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]; let k = 0;
      rotas().forEach((r) => { if (r === eu) return; const m = r.W.length; [[0, 1], [m - 1, m - 2]].forEach(([i, j]) => { const E = r.W[i]; for (let q = 0; q < 3; q++) if (E[q] < eu.bx[q] - 0.05 || E[q] > eu.bx[q + 3] + 0.05) return;
        for (let t = 0; t < W.length - 1; t++) { const A0 = W[t], d = dirV(W[t], W[t + 1]), Ls = Math.hypot(W[t + 1][0] - A0[0], W[t + 1][1] - A0[1], W[t + 1][2] - A0[2]), e = [E[0] - A0[0], E[1] - A0[1], E[2] - A0[2]], x = e[0] * d[0] + e[1] * d[1] + e[2] * d[2]; if (x < 0.02 || x > Ls - 0.02) continue; if (Math.hypot(e[0] - d[0] * x, e[1] - d[1] * x, e[2] - d[2] * x) > 0.035) continue;
          const nO = dirV(r.W[j], r.W[i]), cr = r.o.calha || {}, br = cr.bitolas || [], dn = dnDe(br[i ? m - 1 : 1] || S.cfgDe(r.o).medida), rel = loc([E[0] - (+o.x || 0), 0, E[2] - (+o.y || 0)]); L.push({ id: 'd' + (k++), p: [rel[0], P[0][1] + (E[1] - W[0][1]), rel[2]], n: loc([-nO[0], -nO[1], -nO[2]]), dn, ponta: 'sold' }); break; } }); }); }
    return L.length ? { portas: L, cam: [P], linha378: linhaCT(o.tipo), papel378: '' } : null;
  }
  /* peça que ficou de uma rota desligada: as bocas saem da receita gravada */
  function portasReceita(o) {
    const S = CTS(), rc = o.calha && o.calha.receita; if (!rc || !/^tb\.(tubo|joelho|te|luva|reducao|cap)$/.test(rc.f)) return null; const t = rc.t || [0, 0, 0], a = rc.a || [], f = rc.f.slice(3), mv = (p) => somaV(p, t, 1), num3 = (v) => Array.isArray(v) && v.length === 3 && v.every((x) => typeof x === 'number'); const V3 = a.filter(num3); if (!V3.length) return null;
    const d = dnMm(S.cfgDe(o).medida * 1 || 25), L = []; const mais = (id, p, n) => L.push({ id, p: mv(p), n, dn: d, ponta: 'sold' });
    if (f === 'tubo' && V3[1]) { mais('a', V3[0], dirV(V3[1], V3[0])); mais('b', V3[1], dirV(V3[0], V3[1])); } else if (f === 'joelho' && V3[2]) { const T = 0.02 + (+d) * 0.0006; mais('a', somaV(V3[0], V3[1], -T), V3[1].map((x) => -x)); mais('b', somaV(V3[0], V3[2], T), V3[2]); } else if (V3[1]) { mais('a', somaV(V3[0], V3[1], -0.013), V3[1].map((x) => -x)); if (f !== 'cap') mais('b', somaV(V3[0], V3[1], 0.013), V3[1]); }
    return L.length ? { portas: L, cam: L.length > 1 ? [[L[0].p, centro(L), L[1].p]] : [], linha378: linhaCT(o.tipo), papel378: f === 'cap' ? 'tampao' : '', fixo378: true } : null;
  }
  ['af', 'aq'].forEach((f) => { ['reta', 'joelho-90', 'joelho-45', 'te', 'luva', 'bucha-reducao', 'cap'].concat(f === 'af' ? ['abracadeira-d', 'abracadeira-u'] : []).forEach((k) => portas('ct-' + f + '-' + k, portasCT)); portas('ct-' + f + '-rota', portasRota); portas('ct-' + f + '-peca', portasReceita); });
  ['registro-gaveta', 'registro-esfera', 'valvula-retencao', 'valvula-descarga', 'joelho-azul-20x12', 'joelho-azul-25x12', 'joelho-azul-25x34', 'luva-azul-25x12', 'te-azul-25x12'].forEach((k) => portas('ct-ha-' + k, portasCT));
  A.CANOS = ['hidraulica364', 'tubo-agua', 'adaptador', 'esgoto_tubo'].concat(Object.keys(PORTAS).filter((t) => /^ct-(af|aq|ha)-(?!caixa)/.test(t)));
  A.aposTipos && A.aposTipos();
})();
