/* =====================================================================================================================
 * js/eletronica/bancada-reles-368.js — [368ª rodada, lote 5] BANCADA DE ELETRÔNICA (window.Bancada368): relés de vários modelos (5/12/24 V,
 * automotivo, sinal DPDT, estado sólido), LEDs, resistores, diodos, botões, bornes, barras de pinos e fontes montados em placas de fenolite,
 * ligados por fios/jumpers/trilhas — com simulação LÓGICA (padrão) ou ELÉTRICA (tensões, correntes, queda de tensão, acionamento da bobina).
 *
 * Pedido (resumido): "Relé: adicione um modelo de 12 V e outros [...] muitos relés podem ser ligados para funcionar juntos numa placa ou bancada,
 * com botões [...] otimizado para 2000 relés; só roda quando ativo [...] LEDs, placas de fenolite, fios: um sistema como o da maquete, mas para
 * eletrônica [...] Som do contato otimizado para milhares [...] lógica simples por padrão, com opção de cálculos elétricos (queda de tensão,
 * corrente, resistência, acionamento da bobina) [...] Ligação fácil dos terminais no 2D e no 3D [...] barra de pinos [...] exemplo: uma placa com
 * 8 relés + 8 LEDs (5 mm), 2 bornes de alimentação e 8 pinos; uma segunda placa com 8 botões; 8 fios entre as duas placas."
 *
 * OBJETO 'bancada-eletronica368' (categoria Eletrônica) — obj.circ368 = {
 *   placas: [{ id, x, y, w, h, mat:'fenolite'|'fibra'|'perfurada', nome }]   (mm, vista de cima; y para baixo como no 2D)
 *   comps:  [{ id, t:'rele'|'led'|'res'|'dio'|'bot'|'borne'|'pinos'|'fonte', m (modelo), x, y (mm, relativos à placa pl, ou à bancada), r (0–3 ×90°),
 *              pl (id da placa ou null), v (valor: Ω do resistor, V da fonte, nº de pinos/vias), cor (LED), em (id da barra macho em que esta fêmea encaixa), nome }]
 *   fios:   [{ id, a:{c,p}, b:{c,p}, cor, tipo:'fio'|'jumper'|'trilha' }]   (c = id do componente, p = nome do pino)
 *   modo: 'logico'|'eletrico', fiosR (resistência dos fios no modo elétrico), som (bool) }
 * SIMULAÇÃO (Sim368): só roda quando algo muda (botão, fonte, relé com tempo de operação pendente) — sem nada pendente, não gasta nada.
 *   Lógico: as redes saem de um union-find (fios, contatos fechados, botões apertados, encaixes); "+" e "−" das fontes se espalham pelos
 *   resistores e diodos (no sentido direto); bobina acende com um lado no + e o outro no − (e tensão da fonte ≥ 75 % da nominal); LED com
 *   ânodo no + e cátodo no −. Elétrico: análise nodal (eliminação de Gauss) com resistores, bobinas (resistência real), contatos (50 mΩ),
 *   fios (opcional, 0,05 Ω/m + contato), diodos/LEDs (Vf + Rs, conjunto ativo iterado) e fontes (Norton); bobina opera com ≥ 75 % e solta
 *   com < 30 % da nominal; LED com brilho pela corrente e aviso acima do máximo. Tempos de operação/soltura por modelo (10/5 ms…).
 *   Som: um único clique sintetizado por quadro, volume pela quantidade de relés que bateram (log), no máximo 1 a cada 25 ms.
 * 3D: placas, ilhas de cobre, corpos, pinos e fios numa malha por material; LEDs numa InstancedMesh (cor por instância, só muda quando o estado
 *   muda) — 2000 relés = poucas chamadas de desenho. E na bancada: aperta o botão mirado (ou abre o editor).
 * EDITOR (Bancada368.abrir): vista de cima (2D) com zoom/arrasto, paleta, ligar fios clicando pino → pino, simular clicando nos botões, e
 *   vista 3D com órbita onde também se liga clicando nos pinos.
 * JavaScript global puro; file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MM = 0.001, TIPO = 'bancada-eletronica368';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, ty) => { try { Utils.toast(t, { type: ty || 'info', duration: 2600 }); } catch (e) { /* ignora */ } };
  const clone = (o) => JSON.parse(JSON.stringify(o));

  /* ═════════════════════════════ BIBLIOTECA ═════════════════════════════ */
  /** relés: v nominal, rb = resistência da bobina (Ω), tipo de contato, tempos (ms), corpo [x,y,z] (mm), cor */
  const RELES = {
    r5: { rot: 'Relé 5 V SRD-05VDC-SL-C (SPDT 10 A)', v: 5, rb: 70, tipo: 'spdt', ton: 10, toff: 5, corpo: [19, 15.5, 15.3], cor: 0x1d4ed8 },
    r12: { rot: 'Relé 12 V SRD-12VDC-SL-C (SPDT 10 A)', v: 12, rb: 400, tipo: 'spdt', ton: 10, toff: 5, corpo: [19, 15.5, 15.3], cor: 0x1d4ed8 },
    r24: { rot: 'Relé 24 V SRD-24VDC-SL-C (SPDT 10 A)', v: 24, rb: 1600, tipo: 'spdt', ton: 10, toff: 5, corpo: [19, 15.5, 15.3], cor: 0x1d4ed8 },
    sinal5: { rot: 'Relé de sinal 5 V DPDT (HK19F, 1 A)', v: 5, rb: 125, tipo: 'dpdt', ton: 6, toff: 3, corpo: [20.2, 10, 11.2], cor: 0x1e1e22 },
    auto12: { rot: 'Relé automotivo 12 V (5 terminais 85/86/30/87/87a, 40 A)', v: 12, rb: 85, tipo: 'spdt', ton: 7, toff: 3, corpo: [28, 28, 25], cor: 0x111111, auto: true },
    ssr: { rot: 'Relé de estado sólido SSR-25DA (entrada 3–32 V ⎓)', v: 3.2, rb: 1500, tipo: 'ssr', ton: 1, toff: 10, corpo: [58, 45, 23], cor: 0xf4f4f0 },
  };
  const LEDS = { vermelho: [0xff2a1a, 1.9], verde: [0x22dd44, 2.1], amarelo: [0xffd21a, 2.0], azul: [0x2a7bff, 3.0], branco: [0xf6f8ff, 3.1] };
  const BOTOES = { tatil: 'Botão táctil 6 × 6 mm (pulsador)', grande: 'Botão 12 × 12 mm com capa (pulsador)', chave: 'Chave alavanca (liga/desliga, trava)' };
  const PINOS = { macho_reta: 'Barra de pinos macho reta', macho_90: 'Barra de pinos macho 90°', femea_reta: 'Barra de pinos fêmea reta', femea_90: 'Barra de pinos fêmea 90°', mm: 'Barra macho-macho (pino longo dos dois lados)', mf: 'Barra macho-fêmea (empilhável)' };
  const BORNES = { kf301: 'Borne KF301 (parafuso, passo 5,08 mm)', mola: 'Borne de mola push-in (passo 5,0 mm)' };

  /** pinos de um componente (mm, locais, antes do giro) */
  function pinosLocais(c) {
    const P = [], p = (n, x, y) => P.push({ n, x, y });
    if (c.t === 'rele') {
      const R = RELES[c.m] || RELES.r5;
      if (R.tipo === 'dpdt') { p('A1', 0, 0); p('A2', 0, 7.62); p('COM1', 5.08, 0); p('COM2', 5.08, 7.62); p('NF1', 10.16, 0); p('NF2', 10.16, 7.62); p('NA1', 15.24, 0); p('NA2', 15.24, 7.62); }
      else if (R.tipo === 'ssr') { p('+', 0, 0); p('−', 0, 10.16); p('L1', 40.64, 0); p('L2', 40.64, 10.16); }
      else if (R.auto) { p('A1', 0, 0); p('A2', 0, 20.32); p('COM', 10.16, 10.16); p('NA', 20.32, 0); p('NF', 20.32, 20.32); }
      else { p('COM', 0, 6.35); p('A1', 2.54, 0); p('A2', 2.54, 12.7); p('NA', 15.24, 0); p('NF', 15.24, 12.7); }
    } else if (c.t === 'led') { p('A', 0, 0); p('K', 2.54, 0); }
    else if (c.t === 'res' || c.t === 'dio') { p(c.t === 'dio' ? 'A' : '1', 0, 0); p(c.t === 'dio' ? 'K' : '2', 10.16, 0); }
    else if (c.t === 'bot') { p('1', 0, 0); p('2', c.m === 'grande' ? 10.16 : 5.08, 0); }
    else if (c.t === 'borne') { const n = Math.max(2, Math.min(12, +c.v || 2)), pas = c.m === 'mola' ? 5 : 5.08; for (let i = 0; i < n; i++) p(String(i + 1), i * pas, 0); }
    else if (c.t === 'pinos') { const n = Math.max(1, Math.min(40, +c.v || 8)); for (let i = 0; i < n; i++) p(String(i + 1), i * 2.54, 0); }
    else if (c.t === 'fonte') { p('+', 0, 0); p('−', 12, 0); }
    return P;
  }
  /** caixa do corpo (mm, locais): [x0, y0, x1, y1, altura] */
  function corpoLocal(c) {
    if (c.t === 'rele') { const R = RELES[c.m] || RELES.r5; if (R.tipo === 'dpdt') return [-2.5, -1.2, 17.7, 8.8, R.corpo[2]]; if (R.tipo === 'ssr') return [-8.7, -17.4, 49.3, 27.6, R.corpo[2]]; if (R.auto) return [-3.8, -3.8, 24.2, 24.2, R.corpo[2]]; return [-1.9, -1.4, 17.1, 14.1, R.corpo[2]]; }
    if (c.t === 'led') return [-1.2, -2.5, 3.8, 2.5, 8.6];
    if (c.t === 'res') return [1.9, -1.25, 8.2, 1.25, 2.5];
    if (c.t === 'dio') return [2.3, -1.4, 7.9, 1.4, 2.8];
    if (c.t === 'bot') return c.m === 'grande' ? [-1, -6, 11.2, 6, 9] : c.m === 'chave' ? [-1.5, -4, 6.6, 4, 9] : [-0.5, -3, 5.6, 3, 5];
    if (c.t === 'borne') { const n = Math.max(2, +c.v || 2), pas = c.m === 'mola' ? 5 : 5.08; return [-pas / 2, -3.8, (n - 0.5) * pas, 3.8, 10]; }
    if (c.t === 'pinos') { const n = Math.max(1, +c.v || 8); return [-1.27, -1.27, n * 2.54 - 1.27, 1.27, /femea/.test(c.m) ? 8.5 : 2.5]; }
    if (c.t === 'fonte') return [-24, -40, 36, -4, 45];
    return [-2, -2, 2, 2, 2];
  }
  const ROT = (x, y, r) => { r = ((r || 0) % 4 + 4) % 4; return r === 0 ? [x, y] : r === 1 ? [-y, x] : r === 2 ? [-x, -y] : [y, -x]; };
  /** origem do componente na bancada (mm) */
  function origem(circ, c) { const pl = c.pl && circ.placas.find((p) => p.id === c.pl); return [(pl ? pl.x : 0) + (+c.x || 0), (pl ? pl.y : 0) + (+c.y || 0)]; }
  function pinosGlobais(circ, c) { const [ox, oy] = origem(circ, c); return pinosLocais(c).map((p) => { const [x, y] = ROT(p.x, p.y, c.r); return { n: p.n, x: ox + x, y: oy + y }; }); }
  function corpoGlobal(circ, c) { const [ox, oy] = origem(circ, c), b = corpoLocal(c), a = ROT(b[0], b[1], c.r), d = ROT(b[2], b[3], c.r); return [ox + Math.min(a[0], d[0]), oy + Math.min(a[1], d[1]), ox + Math.max(a[0], d[0]), oy + Math.max(a[1], d[1]), b[4]]; }
  function rotuloComp(c) {
    if (c.t === 'rele') return (RELES[c.m] || RELES.r5).rot; if (c.t === 'led') return 'LED 5 mm ' + (c.cor || 'vermelho'); if (c.t === 'res') return 'Resistor ' + fmtOhm(+c.v || 1000);
    if (c.t === 'dio') return 'Diodo 1N4007'; if (c.t === 'bot') return BOTOES[c.m] || BOTOES.tatil; if (c.t === 'borne') return (BORNES[c.m] || BORNES.kf301) + ' — ' + (c.v || 2) + ' vias';
    if (c.t === 'pinos') return (PINOS[c.m] || PINOS.macho_reta) + ' — ' + (c.v || 8) + ' pinos'; if (c.t === 'fonte') return 'Fonte de bancada ' + (+c.v || 5) + ' V'; return c.t;
  }
  function fmtOhm(r) { return r >= 1e6 ? (r / 1e6).toFixed(r % 1e6 ? 1 : 0) + ' MΩ' : r >= 1000 ? (r / 1000).toFixed(r % 1000 ? 1 : 0) + ' kΩ' : r + ' Ω'; }

  /* ═════════════════════════════ EXEMPLOS ═════════════════════════════ */
  let _n = 0; const nid = (p) => (p || 'c') + Date.now().toString(36) + (_n++).toString(36);
  /** pedido: placa com 8 relés + 8 LEDs + 2 bornes de alimentação + 8 pinos; 2ª placa com 8 botões; 8 fios entre as placas */
  function exemplo8(volt) {
    const m = volt === 12 ? 'r12' : 'r5', V = volt || 5, R = { placas: [{ id: 'pA', x: 0, y: 0, w: 200, h: 90, mat: 'fenolite', nome: 'Placa de relés' }, { id: 'pB', x: 0, y: 120, w: 110, h: 40, mat: 'fenolite', nome: 'Placa de botões' }], comps: [], fios: [], modo: 'logico', fiosR: false, som: true };
    const C = (o) => { o.id = o.id || nid(); R.comps.push(o); return o; }, F = (a, pa, b, pb, cor, tipo) => R.fios.push({ id: nid('f'), a: { c: a.id, p: pa }, b: { c: b.id, p: pb }, cor: cor || '#d32f2f', tipo: tipo || 'fio' });
    const fonte = C({ id: 'fonte', t: 'fonte', m: 'bancada', x: -60, y: 40, r: 0, pl: null, v: V });
    const bAl = C({ id: 'bAl', t: 'borne', m: 'kf301', x: 6, y: 8, r: 1, pl: 'pA', v: 2, nome: 'Alimentação' });
    const pin = C({ id: 'pinA', t: 'pinos', m: 'macho_reta', x: 30, y: 82, r: 0, pl: 'pA', v: 8, nome: 'Entradas' });
    const bAlB = C({ id: 'bAlB', t: 'borne', m: 'kf301', x: 6, y: 14, r: 1, pl: 'pB', v: 2, nome: 'Alimentação' });
    const pinB = C({ id: 'pinB', t: 'pinos', m: 'macho_reta', x: 30, y: 6, r: 0, pl: 'pB', v: 8, nome: 'Saídas' });
    F(fonte, '+', bAl, '1', '#d32f2f'); F(fonte, '−', bAl, '2', '#111111'); F(fonte, '+', bAlB, '1', '#d32f2f');
    for (let i = 0; i < 8; i++) {
      const x = 20 + i * 22;
      const rl = C({ id: 'K' + (i + 1), t: 'rele', m, x, y: 10, r: 0, pl: 'pA', nome: 'K' + (i + 1) });
      const led = C({ id: 'L' + (i + 1), t: 'led', m: '5mm', cor: ['vermelho', 'verde', 'amarelo', 'azul', 'branco', 'vermelho', 'verde', 'amarelo'][i], x: x + 2, y: 40, r: 0, pl: 'pA' });
      const res = C({ id: 'R' + (i + 1), t: 'res', m: '1/4W', v: V >= 12 ? 1000 : 330, x: x + 1, y: 52, r: 1, pl: 'pA' });
      const dio = C({ id: 'D' + (i + 1), t: 'dio', m: '1n4007', x: x + 8, y: 30, r: 1, pl: 'pA' });
      const bt = C({ id: 'S' + (i + 1), t: 'bot', m: 'tatil', x: 8 + i * 12, y: 26, r: 1, pl: 'pB', nome: 'S' + (i + 1) });
      /* bobina: A1 ← pino i (vem do botão), A2 → −; diodo de roda-livre na bobina; contato COM ← +, NA → resistor → LED → − */
      F(pin, String(i + 1), rl, 'A1', '#f59e0b', 'trilha'); F(rl, 'A2', bAl, '2', '#111111', 'trilha'); F(dio, 'K', rl, 'A1', '#b45309', 'trilha'); F(dio, 'A', rl, 'A2', '#b45309', 'trilha');
      F(bAl, '1', rl, 'COM', '#d32f2f', 'trilha'); F(rl, 'NA', res, '1', '#b45309', 'trilha'); F(res, '2', led, 'A', '#b45309', 'trilha'); F(led, 'K', bAl, '2', '#111111', 'trilha');
      F(bAlB, '1', bt, '1', '#d32f2f', 'trilha'); F(bt, '2', pinB, String(i + 1), '#b45309', 'trilha');
      F(pinB, String(i + 1), pin, String(i + 1), ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#8b5cf6', '#6b7280', '#f5f5f5'][i], 'jumper');   /* os 8 fios entre as placas */
    }
    return R;
  }
  /** teste de desempenho: N relés em cadeia (cada relé liga o próximo pelo NA) com um botão no início — liga tudo em cascata */
  function exemploCadeia(N) {
    N = N || 2000; const R = { placas: [], comps: [], fios: [], modo: 'logico', fiosR: false, som: true }, col = 50, pw = col * 24 + 20;
    const nPl = Math.ceil(N / col); for (let p = 0; p < nPl; p++) R.placas.push({ id: 'p' + p, x: 0, y: p * 26, w: pw, h: 24, mat: 'fenolite', nome: 'Placa ' + (p + 1) });
    const fonte = { id: 'fonte', t: 'fonte', m: 'bancada', x: -60, y: 0, r: 0, pl: null, v: 5 }; R.comps.push(fonte);
    const bt = { id: 'S1', t: 'bot', m: 'grande', x: -40, y: 40, r: 0, pl: null, nome: 'Início' }; R.comps.push(bt);
    R.fios.push({ id: 'f0', a: { c: 'fonte', p: '+' }, b: { c: 'S1', p: '1' }, cor: '#d32f2f', tipo: 'fio' });
    let prev = { c: 'S1', p: '2' };
    for (let i = 0; i < N; i++) {
      const pl = 'p' + Math.floor(i / col), x = 6 + (i % col) * 24, id = 'K' + (i + 1);
      R.comps.push({ id, t: 'rele', m: 'r5', x, y: 4, r: 0, pl });
      R.fios.push({ id: 'fa' + i, a: prev, b: { c: id, p: 'A1' }, cor: '#f59e0b', tipo: i % col ? 'trilha' : 'fio' });
      R.fios.push({ id: 'fb' + i, a: { c: id, p: 'A2' }, b: { c: 'fonte', p: '−' }, cor: '#111', tipo: 'fio', oculto: true });
      R.fios.push({ id: 'fc' + i, a: { c: id, p: 'COM' }, b: { c: 'fonte', p: '+' }, cor: '#d32f2f', tipo: 'fio', oculto: true });
      prev = { c: id, p: 'NA' };
    }
    return R;
  }
  function vazio() { return { placas: [{ id: 'p1', x: 0, y: 0, w: 100, h: 70, mat: 'fenolite', nome: 'Placa 1' }], comps: [{ id: 'fonte', t: 'fonte', m: 'bancada', x: -60, y: 40, r: 0, pl: null, v: 5 }], fios: [], modo: 'logico', fiosR: false, som: true }; }
  const MODELOS_PAD = { exemplo8: () => exemplo8(5), exemplo8_12: () => exemplo8(12), vazia: vazio, cadeia2000: () => exemploCadeia(2000) };
  function circDe(o) { if (o && o.circ368 && Array.isArray(o.circ368.comps)) return o.circ368; const f = MODELOS_PAD[(o && o.modelo) || 'exemplo8'] || MODELOS_PAD.exemplo8; const c = f(); if (o) Object.defineProperty(o, '_circPad368', { value: c, enumerable: false, configurable: true, writable: true }); return (o && o._circPad368) || c; }

  /* ═════════════════════════════ SIMULAÇÃO ═════════════════════════════ */
  /** compila a topologia (índices de pinos e listas de elementos) — refeita só quando o circuito muda */
  function compilar(circ) {
    const idx = new Map(), comps = new Map(); let n = 0; const pinoDe = (cid, p) => idx.get(cid + '|' + p);
    circ.comps.forEach((c) => { comps.set(c.id, c); pinosLocais(c).forEach((p) => idx.set(c.id + '|' + p.n, n++)); });
    const E = { n, idx, comps, fios: [], res: [], dio: [], rel: [], bot: [], fon: [], led: [], plug: [] };
    circ.fios.forEach((f) => { const a = pinoDe(f.a.c, f.a.p), b = pinoDe(f.b.c, f.b.p); if (a != null && b != null) E.fios.push([a, b, f]); });
    circ.comps.forEach((c) => {
      const P = (p) => pinoDe(c.id, p);
      if (c.t === 'res') E.res.push({ c, a: P('1'), b: P('2'), r: Math.max(0.01, +c.v || 1000) });
      else if (c.t === 'dio') E.dio.push({ c, a: P('A'), k: P('K'), vf: 0.7, rs: 0.5 });
      else if (c.t === 'led') { const L = LEDS[c.cor] || LEDS.vermelho; const d = { c, a: P('A'), k: P('K'), vf: L[1], rs: 15, led: true }; E.dio.push(d); E.led.push(d); }
      else if (c.t === 'bot') E.bot.push({ c, a: P('1'), b: P('2') });
      else if (c.t === 'fonte') E.fon.push({ c, p: P('+'), m: P('−'), v: +c.v || 5 });
      else if (c.t === 'rele') {
        const R = RELES[c.m] || RELES.r5, r = { c, R, cont: [] };
        if (R.tipo === 'ssr') { r.a = P('+'); r.b = P('−'); r.polar = true; r.cont.push([P('L1'), P('L2'), null]); }
        else { r.a = P('A1'); r.b = P('A2'); if (R.tipo === 'dpdt') { r.cont.push([P('COM1'), P('NA1'), P('NF1')]); r.cont.push([P('COM2'), P('NA2'), P('NF2')]); } else r.cont.push([P('COM'), P('NA'), P('NF')]); }
        E.rel.push(r);
      } else if (c.t === 'pinos' && c.em) { const o = circ.comps.find((x) => x.id === c.em); if (o) { const k = Math.min(+c.v || 8, +o.v || 8); for (let i = 1; i <= k; i++) E.plug.push([P(String(i)), pinoDe(o.id, String(i))]); } }
    });
    return E;
  }
  function uf(n) { const p = new Int32Array(n); for (let i = 0; i < n; i++) p[i] = i; const f = (x) => { while (p[x] !== x) { p[x] = p[p[x]]; x = p[x]; } return x; }; return { f, u: (a, b) => { a = f(a); b = f(b); if (a !== b) p[a] = b; } }; }

  /** estado de execução por circuito (não vai para o mapa): relés ligados, botões apertados, eventos pendentes */
  class Sim {
    constructor(obj) { this.obj = obj; this.sujo = true; this.on = new Map(); this.bt = new Map(); this.pend = new Map(); this.t = 0; this.led = new Map(); this.avisos = []; this.V = null; this.I = new Map(); this.sig = ''; this.ouvintes = new Set(); this.trocas = 0; this.ultMs = 0; }
    circ() { return circDe(this.obj); }
    topo() { const c = this.circ(), s = c.comps.length + '|' + c.fios.length + '|' + (c._ver || 0); if (!this.E || s !== this.sig) { this.E = compilar(c); this.sig = s; } return this.E; }
    invalidar() { this.sig = ''; this.sujo = true; this.agendar(); }
    apertar(id, v) { const c = this.circ().comps.find((x) => x.id === id); if (!c) return; if (c.m === 'chave') { if (v) this.bt.set(id, !this.bt.get(id)); } else this.bt.set(id, !!v); this.sujo = true; this.agendar(); }
    agendar() { Agenda.marcar(this); }
    /** um passo: aplica os eventos vencidos e reavalia */
    passo(dt) {
      const t0 = performance.now(); this.t += dt; let bateram = 0;
      this.pend.forEach((ev, id) => { if (ev.t <= this.t) { this.pend.delete(id); if (!!this.on.get(id) !== ev.v) { this.on.set(id, ev.v); bateram++; } } });
      if (!bateram && !this.sujo) return this.pend.size > 0;   /* nada mudou: só o relógio anda (sem reavaliar) */
      this.sujo = false; const circ = this.circ(), E = this.topo();
      const r = circ.modo === 'eletrico' && E.n <= 1500 ? this.eletrico(E, circ) : this.logico(E);
      r.quer.forEach((v, id) => { const ag = !!this.on.get(id); const p = this.pend.get(id); if (v === ag) { if (p) this.pend.delete(id); return; } if (p && p.v === v) return; const R = (E.rel.find((x) => x.c.id === id) || {}).R || RELES.r5; this.pend.set(id, { v, t: this.t + (v ? R.ton : R.toff) }); });
      let mudouLed = false; r.led.forEach((b, id) => { if ((this.led.get(id) || 0) !== b) { this.led.set(id, b); mudouLed = true; } });
      this.trocas += bateram; this.ultMs = performance.now() - t0;
      if (bateram) Som.clique(bateram, this.obj);
      if (bateram || mudouLed) this.ouvintes.forEach((f) => { try { f(this); } catch (e) { /* ignora */ } });
      return this.pend.size > 0;
    }
    redes(E, extra) {
      const U = uf(E.n); E.fios.forEach(([a, b]) => U.u(a, b)); E.plug.forEach(([a, b]) => { if (a != null && b != null) U.u(a, b); });
      E.bot.forEach((b) => { if (this.bt.get(b.c.id)) U.u(b.a, b.b); });
      E.rel.forEach((r) => { const on = !!this.on.get(r.c.id); r.cont.forEach(([com, na, nf]) => { if (on) U.u(com, na); else if (nf != null) U.u(com, nf); }); });
      if (extra) extra(U); return U;
    }
    logico(E) {
      const U = this.redes(E), f = U.f, POS = new Map(), NEG = new Set(); this.avisos = [];
      /* + e − se espalham pelos resistores e diodos (sentido direto) */
      const adjR = new Map(), add = (m, a, b) => { let l = m.get(a); if (!l) m.set(a, l = []); l.push(b); };
      E.res.forEach((r) => { const a = f(r.a), b = f(r.b); add(adjR, a, b); add(adjR, b, a); });
      const adjP = new Map(adjR), adjN = new Map(); adjR.forEach((l, k) => { adjP.set(k, l.slice()); adjN.set(k, l.slice()); });
      E.dio.forEach((d) => { if (d.led) return; add(adjP, f(d.a), f(d.k)); add(adjN, f(d.k), f(d.a)); });
      const fila = []; E.fon.forEach((s) => { const p = f(s.p); if (s.v > (POS.get(p) || 0)) { POS.set(p, s.v); fila.push(p); } });
      while (fila.length) { const a = fila.pop(), v = POS.get(a); (adjP.get(a) || []).forEach((b) => { if ((POS.get(b) || 0) < v) { POS.set(b, v); fila.push(b); } }); }
      E.fon.forEach((s) => { const m = f(s.m); if (!NEG.has(m)) { NEG.add(m); fila.push(m); } });
      while (fila.length) { const a = fila.pop(); (adjN.get(a) || []).forEach((b) => { if (!NEG.has(b)) { NEG.add(b); fila.push(b); } }); }
      E.fon.forEach((s) => { if (f(s.p) === f(s.m)) this.avisos.push('⚠️ Curto-circuito na fonte ' + (s.c.nome || s.c.id) + '!'); });
      const quer = new Map(), led = new Map();
      E.rel.forEach((r) => { const a = f(r.a), b = f(r.b), va = POS.get(a) || 0, vb = POS.get(b) || 0; let ok = (va > 0 && NEG.has(b) && !NEG.has(a)) || (!r.polar && vb > 0 && NEG.has(a) && !NEG.has(b)); const v = ok ? Math.max(va, vb) : 0; ok = ok && v >= r.R.v * 0.75; quer.set(r.c.id, ok); });
      E.led.forEach((d) => { const a = f(d.a), k = f(d.k); led.set(d.c.id, (POS.get(a) || 0) > d.vf * 0.9 && NEG.has(k) && !NEG.has(a) ? 1 : 0); });
      this.POS = POS; this.NEG = NEG; this.U = U; this.V = null;
      return { quer, led };
    }
    /** análise nodal: nós = redes (fios ideais) ou pinos (fios com resistência) */
    eletrico(E, circ) {
      const fiosR = !!circ.fiosR, U = uf(E.n); E.plug.forEach(([a, b]) => { if (a != null && b != null) U.u(a, b); }); if (!fiosR) E.fios.forEach(([a, b]) => U.u(a, b));
      const f = U.f, raiz = new Map(); for (let i = 0; i < E.n; i++) { const r = f(i); if (!raiz.has(r)) raiz.set(r, raiz.size); }
      const N = raiz.size, terra = E.fon.length ? raiz.get(f(E.fon[0].m)) : 0, no = (i) => raiz.get(f(i));
      this.avisos = [];
      if (N > 400) { this.avisos.push('Modo elétrico: ' + N + ' nós (máx. 400) — usando a lógica simples.'); return this.logico(E); }
      const G = [], els = [];
      const R = (a, b, r, tag) => els.push({ k: 'R', a: no(a), b: no(b), g: 1 / Math.max(1e-4, r), tag });
      E.res.forEach((x) => R(x.a, x.b, x.r, x.c.id));
      E.rel.forEach((x) => { R(x.a, x.b, x.R.rb, x.c.id + ':bob'); const on = !!this.on.get(x.c.id); x.cont.forEach(([com, na, nf], i) => { if (on) R(com, na, 0.05, x.c.id + ':c' + i); else if (nf != null) R(com, nf, 0.05, x.c.id + ':c' + i); }); });
      E.bot.forEach((b) => { if (this.bt.get(b.c.id)) R(b.a, b.b, 0.03, b.c.id); });
      if (fiosR) E.fios.forEach(([a, b, fio]) => { const A = this.posPino(fio.a), B = this.posPino(fio.b), L = A && B ? Math.hypot(A.x - B.x, A.y - B.y) * MM * 1.3 : 0.1; R(a, b, (fio.tipo === 'trilha' ? 0.5 : 0.053) * L + 0.01, fio.id); });
      E.fon.forEach((s) => els.push({ k: 'V', a: no(s.p), b: no(s.m), v: s.v, g: 1 / 0.05, tag: s.c.id }));
      const dios = E.dio.map((d) => ({ d, a: no(d.a), k: no(d.k), on: false }));
      const resolver = () => {
        const n = N; for (let i = 0; i < n; i++) { G[i] = new Float64Array(n + 1); G[i][i] = 1e-9; }
        const st = (a, b, g) => { G[a][a] += g; G[b][b] += g; G[a][b] -= g; G[b][a] -= g; }, inj = (a, i) => { G[a][n] += i; };
        els.forEach((e) => { st(e.a, e.b, e.g); if (e.k === 'V') { inj(e.a, e.v * e.g); inj(e.b, -e.v * e.g); } });
        dios.forEach((x) => { if (x.on) { const g = 1 / x.d.rs; st(x.a, x.k, g); inj(x.a, x.d.vf * g); inj(x.k, -x.d.vf * g); } else st(x.a, x.k, 1e-9); });
        /* terra fixa: linha do nó terra vira V = 0 */
        for (let j = 0; j <= n; j++) G[terra][j] = 0; G[terra][terra] = 1;
        for (let c = 0; c < n; c++) { let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(G[r][c]) > Math.abs(G[p][c])) p = r; if (p !== c) { const t = G[p]; G[p] = G[c]; G[c] = t; } const piv = G[c][c]; if (Math.abs(piv) < 1e-15) continue; for (let r = c + 1; r < n; r++) { const fct = G[r][c] / piv; if (!fct) continue; const Gr = G[r], Gc = G[c]; for (let j = c; j <= n; j++) Gr[j] -= fct * Gc[j]; } }
        const V = new Float64Array(n); for (let r = n - 1; r >= 0; r--) { let s = G[r][n]; for (let j = r + 1; j < n; j++) s -= G[r][j] * V[j]; V[r] = Math.abs(G[r][r]) > 1e-15 ? s / G[r][r] : 0; } return V;
      };
      let V = resolver(); for (let it = 0; it < 10; it++) { let mud = false; dios.forEach((x) => { const vd = V[x.a] - V[x.k]; const quer = x.on ? (vd - x.d.vf) / x.d.rs > 0 : vd > x.d.vf; if (quer !== x.on) { x.on = quer; mud = true; } }); if (!mud) break; V = resolver(); }
      this.V = { V, no, N }; this.I = new Map();
      els.forEach((e) => { const i = (V[e.a] - V[e.b] - (e.k === 'V' ? e.v : 0)) * e.g; this.I.set(e.tag, Math.abs(i)); });
      const quer = new Map(), led = new Map();
      E.rel.forEach((x) => { const vb = V[no(x.a)] - V[no(x.b)], av = x.polar ? vb : Math.abs(vb), on = !!this.on.get(x.c.id); quer.set(x.c.id, on ? av >= x.R.v * 0.3 : av >= x.R.v * 0.75); this.I.set(x.c.id, Math.abs(vb) / x.R.rb); });
      dios.forEach((x) => { const i = x.on ? Math.max(0, (V[x.a] - V[x.k] - x.d.vf) / x.d.rs) : 0; this.I.set(x.d.c.id, i); if (x.d.led) { led.set(x.d.c.id, Math.min(1, i / 0.015)); if (i > 0.03) this.avisos.push('🔥 ' + (x.d.c.nome || x.d.c.id) + ': ' + (i * 1000).toFixed(0) + ' mA no LED (máx. ~20 mA) — falta resistor?'); } });
      E.fon.forEach((s) => { const i = this.I.get(s.c.id) || 0; if (i > 5) this.avisos.push('⚠️ Fonte ' + (s.c.nome || s.c.id) + ' fornecendo ' + i.toFixed(1) + ' A (curto?)'); });
      return { quer, led };
    }
    posPino(ref) { const c = this.circ(), k = c.comps.find((x) => x.id === ref.c); if (!k) return null; return pinosGlobais(c, k).find((p) => p.n === ref.p) || null; }
    /** tensão de um pino (modo elétrico) */
    tensao(cid, p) { if (!this.V || !this.E) return null; const i = this.E.idx.get(cid + '|' + p); return i == null ? null : this.V.V[this.V.no(i)]; }
  }
  const SIMS = new Map();
  function simDe(obj) { let s = SIMS.get(obj.id); if (!s) { s = new Sim(obj); SIMS.set(obj.id, s); s.agendar(); } else s.obj = obj; return s; }
  /** agenda única: roda os circuitos marcados em passos de 1 ms simulado (até 40 por quadro); sem pendências, para */
  const Agenda = {
    marcados: new Set(), rodando: false,
    marcar(s) { this.marcados.add(s); if (!this.rodando) { this.rodando = true; setTimeout(() => this.laco(), 0); } },
    laco() {
      const t0 = performance.now(), lista = [...this.marcados], kmax = Math.max(1, Math.min(40, Math.round(t0 - (this.ult || t0 - 16)))); this.ult = t0; this.marcados.clear();   /* passos de 1 ms no ritmo do relógio real */
      lista.forEach((s) => { let pend = true, k = 0; while (pend && k < kmax && performance.now() - t0 < 12) { pend = s.passo(1); k++; } if (pend) this.marcados.add(s); });
      if (this.marcados.size) setTimeout(() => this.laco(), 16); else { this.rodando = false; this.ult = 0; }
    },
  };

  /* ═════════════════════════════ SOM (um clique por quadro, volume pela quantidade) ═════════════════════════════ */
  const Som = {
    ctx: null, buf: null, ult: 0, desligado: false,
    clique(n, obj) {
      try {
        if (this.desligado || (obj && obj.circ368 && obj.circ368.som === false)) return; const agora = performance.now(); if (agora - this.ult < 25) return; this.ult = agora;
        if (!longe(obj)) { /* perto da câmera ou com o editor aberto */ } else return;
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; if (!this.ctx) this.ctx = new AC(); const c = this.ctx; if (c.state === 'suspended') c.resume();
        if (!this.buf) { const L = Math.round(c.sampleRate * 0.018), b = c.createBuffer(1, L, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < L; i++) { const t = i / c.sampleRate; d[i] = ((Math.random() * 2 - 1) * Math.exp(-t / 0.0022) * 0.9 + Math.sin(t * 2 * Math.PI * 1900) * Math.exp(-t / 0.004) * 0.5); } this.buf = b; }
        const vol = Math.min(1, 0.22 + 0.13 * Math.log2(n + 1)), voz = Math.min(3, 1 + Math.floor(Math.log10(n + 1)));
        for (let k = 0; k < voz; k++) { const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.buf; s.playbackRate.value = 0.85 + Math.random() * 0.3; g.gain.value = vol / voz; s.connect(g).connect(c.destination); s.start(c.currentTime + k * 0.004); }
      } catch (e) { /* ignora */ }
    },
  };
  function longe(obj) {
    if (Editor.aberto) return false;
    try { const V = window.View3D, cam = V && V._camera; if (!cam || !V._container || !V._container.isConnected) return true; return Math.hypot(cam.position.x - obj.x, cam.position.z - obj.y) > 15; } catch (e) { return true; }
  }

  /* ═════════════════════════════ 3D ═════════════════════════════ */
  const MATS = {};
  function cobre(K) { return K.metal(0xd08a4a, 0.3); }
  function limites(circ) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; const ex = (a, b, c, d) => { x0 = Math.min(x0, a); y0 = Math.min(y0, b); x1 = Math.max(x1, c); y1 = Math.max(y1, d); };
    circ.placas.forEach((p) => ex(p.x, p.y, p.x + p.w, p.y + p.h)); circ.comps.forEach((c) => { const b = corpoGlobal(circ, c); ex(b[0], b[1], b[2], b[3]); });
    if (x0 > x1) { x0 = y0 = 0; x1 = y1 = 50; } return [x0, y0, x1, y1];
  }
  /** monta a bancada; devolve { leds: InstancedMesh, ledIdx, pinos3D } */
  function montar(P, T, K, circ, opc) {
    opc = opc || {}; const [x0, y0, x1, y1] = limites(circ), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, X = (x) => (x - cx) * MM, Z = (y) => (y - cy) * MM, esp = 1.6;
    const mPl = { fenolite: K.plastico(0xb98a4e, 0.8), fibra: K.plastico(0x2f6b3a, 0.4), perfurada: K.plastico(0xc9a165, 0.8) }, mCu = cobre(K), mSolda = K.metal(0xc9ccd1, 0.25), mPino = K.metal(0xd9b44a, 0.3), mPreto = K.plastico(0x18181b, 0.5), mFio = {};
    const yTop = (c) => (c.pl ? esp : c.t === 'fonte' ? 0 : 3) * MM;   /* peça solta: de pé nas pernas */
    circ.placas.forEach((p) => {
      P.caixa(p.w * MM, esp * MM, p.h * MM, X(p.x + p.w / 2), esp / 2 * MM, Z(p.y + p.h / 2), mPl[p.mat] || mPl.fenolite, { semArred: true });
      const F = p.fab; if (!F) return;   /* [368ª, lote 6] placa da Fábrica de placas: cobre inteiro até a isolação; depois, as trilhas roteadas */
      if (!F.isolada) P.caixa(p.w * MM, 0.035 * MM, p.h * MM, X(p.x + p.w / 2), (esp + 0.02) * MM, Z(p.y + p.h / 2), mCu, { semArred: true });
      else (F.trilhas || []).forEach((t) => { for (let i = 1; i < t.pts.length; i++) { const [ax, ay] = t.pts[i - 1], [bx, by] = t.pts[i], L = Math.hypot(bx - ax, by - ay); if (L < 1e-4) continue; P.caixa((L + 1) * MM, 0.035 * MM, 1 * MM, X(p.x + (ax + bx) / 2), (esp + 0.02) * MM, Z(p.y + (ay + by) / 2), mCu, { semArred: true, ry: -Math.atan2(by - ay, bx - ax) }); } });
    });
    const fabDe = (c) => { const p = c.pl && circ.placas.find((q) => q.id === c.pl); return p && p.fab ? p.fab : null; };
    const pinos3D = [], ledsPos = [], ledIdx = new Map(), nPinos = circ.comps.reduce((s, c) => s + pinosLocais(c).length, 0), simples = nPinos > 3000;
    circ.comps.forEach((c) => {
      const b = corpoGlobal(circ, c), yb = yTop(c), bx = X((b[0] + b[2]) / 2), bz = Z((b[1] + b[3]) / 2), bw = (b[2] - b[0]) * MM, bd = (b[3] - b[1]) * MM, h = b[4] * MM;
      const pins = pinosGlobais(circ, c);
      if (!c.pl && c.t !== 'fonte') pins.forEach((p) => P.caixa(0.5 * MM, 3 * MM, 0.5 * MM, X(p.x), 1.5 * MM, Z(p.y), c.t === 'pinos' ? mPino : mSolda, { semArred: true }));
      if (c.pl) pins.forEach((p) => { P.cil(0.9 * MM, 0.9 * MM, 0.05 * MM, X(p.x), yb + 0.03 * MM, Z(p.y), mCu, { seg: simples ? 5 : 8 }); const Fb = fabDe(c); if (!simples && (!Fb || (Fb.soldas && Fb.soldas[c.id + '|' + p.n]))) P.cil(0.55 * MM, 0.8 * MM, 0.8 * MM, X(p.x), yb + 0.4 * MM, Z(p.y), mSolda, { seg: 6 }); });
      if (c.t === 'rele') { const R = RELES[c.m] || RELES.r5; P.caixa(bw, h, bd, bx, yb + h / 2 + 0.3 * MM, bz, K.plastico(R.cor, 0.35), { semArred: true }); if (!simples) P.caixa(bw * 0.6, 0.2 * MM, bd * 0.35, bx, yb + h + 0.3 * MM, bz, K.plastico(0xe5e7eb, 0.6), { semArred: true }); }
      else if (c.t === 'led') { const ab = c.r % 2 ? 0 : 1; void ab; ledsPos.push([X((b[0] + b[2]) / 2), yb, Z((b[1] + b[3]) / 2)]); ledIdx.set(c.id, ledsPos.length - 1); pins.forEach((p) => P.cil(0.25 * MM, 0.25 * MM, 3 * MM, X(p.x), yb + 1.5 * MM, Z(p.y), mSolda, { seg: 4 })); }
      else if (c.t === 'res') { P.cil(1.2 * MM, 1.2 * MM, bw > bd ? bw : bd, bx, yb + 1.5 * MM, bz, K.plastico(0xd9c7a0, 0.6), { seg: 8, rz: Math.PI / 2, ry: bw > bd ? 0 : Math.PI / 2 }); }
      else if (c.t === 'dio') { P.cil(1.3 * MM, 1.3 * MM, bw > bd ? bw : bd, bx, yb + 1.5 * MM, bz, mPreto, { seg: 8, rz: Math.PI / 2, ry: bw > bd ? 0 : Math.PI / 2 }); }
      else if (c.t === 'bot') { P.caixa(bw, h * 0.55, bd, bx, yb + h * 0.275, bz, mPreto, { semArred: true }); P.cil(Math.min(bw, bd) * 0.3, Math.min(bw, bd) * 0.3, h * 0.45, bx, yb + h * 0.775, bz, K.plastico(c.m === 'grande' ? 0xdc2626 : c.m === 'chave' ? 0xc0c4c8 : 0x27272a, 0.5), { seg: 12 }); }
      else if (c.t === 'borne') { P.caixa(bw, h, bd, bx, yb + h / 2, bz, K.plastico(c.m === 'mola' ? 0xf4f4f5 : 0x2563eb, 0.45), { semArred: true }); pins.forEach((p) => { const [dx, dz] = ROT(0, -2, c.r); P.cil(1.4 * MM, 1.4 * MM, 0.6 * MM, X(p.x + dx), yb + h + 0.3 * MM, Z(p.y + dz), K.metal(0xc0c4c8, 0.3), { seg: 10 });
        if (simples) return; const [ux, uz] = ROT(0, -1, c.r), px = Math.abs(uz) > 0.5, fx = px ? X(p.x) : bx + ux * bw / 2, fz = px ? bz + uz * bd / 2 : Z(p.y), chapa = (l, a, dy, e, mt) => P.caixa(px ? l * MM : e * MM, a * MM, px ? e * MM : l * MM, fx, yb + dy * MM, fz, mt, { semArred: true });   /* [378ª] a boca de cada via, com o grampo dentro, e a fenda do parafuso (o borne era um bloco liso) */
        chapa(3.4, 3.8, 3.2, 0.6, mPreto); chapa(2.6, 0.9, 2.1, 1.1, mSolda); if (c.m !== 'mola') P.caixa(2.3 * MM, 0.12 * MM, 0.5 * MM, X(p.x + dx), yb + h + 0.62 * MM, Z(p.y + dz), mPreto, { semArred: true, ry: 0.5 }); }); }
      else if (c.t === 'pinos') { const fem = /femea/.test(c.m); P.caixa(bw, (fem ? 8.5 : 2.5) * MM, bd, bx, yb + (fem ? 4.25 : 1.25) * MM, bz, mPreto, { semArred: true }); if (!fem) pins.forEach((p) => P.caixa(0.64 * MM, 6 * MM, 0.64 * MM, X(p.x), yb + 5.5 * MM, Z(p.y), mPino, { semArred: true })); }
      else if (c.t === 'fonte') { P.caixa(bw, h, bd, bx, h / 2, bz, K.plastico(0x334155, 0.5), { semArred: true }); P.caixa(bw * 0.4, h * 0.25, 0.4 * MM, bx - bw * 0.15, h * 0.65, bz + bd / 2 + 0.2 * MM, K.plastico(0x0f172a, 0.3), { semArred: true }); pins.forEach((p, i) => P.cil(2 * MM, 2 * MM, 6 * MM, X(p.x), 3 * MM, Z(p.y), K.plastico(i ? 0x111111 : 0xdc2626, 0.4), { seg: 10 })); }
      pins.forEach((p) => pinos3D.push({ c: c.id, p: p.n, x: X(p.x), y: yb + (c.t === 'pinos' && !/femea/.test(c.m) ? 8.5 : c.t === 'borne' ? 10 : c.t === 'fonte' ? 6 : 1) * MM, z: Z(p.y) }));
    });
    /* fios: trilhas de cobre rentes à placa; fios/jumpers em arco */
    const posP = new Map(); pinos3D.forEach((p) => posP.set(p.c + '|' + p.p, p));
    circ.fios.forEach((f) => {
      if (f.oculto && simples) return; const A = posP.get(f.a.c + '|' + f.a.p), B = posP.get(f.b.c + '|' + f.b.p); if (!A || !B) return;
      if (f.tipo === 'trilha' && (fabDe(circ.comps.find((c) => c.id === f.a.c) || {}) || {}).trilhas) return;   /* a placa fabricada já desenha as trilhas roteadas */
      if (f.tipo === 'trilha') { const ca = circ.comps.find((c) => c.id === f.a.c), y = yTop(ca) + 0.04 * MM; const L = Math.hypot(B.x - A.x, B.z - A.z); if (L < 1e-5) return; P.caixa(L, 0.035 * MM, 1 * MM, (A.x + B.x) / 2, y, (A.z + B.z) / 2, mCu, { semArred: true, ry: -Math.atan2(B.z - A.z, B.x - A.x) }); return; }
      const cor = f.cor || '#d32f2f'; if (!mFio[cor]) mFio[cor] = K.plastico(parseInt(cor.slice(1).padEnd(6, '0').slice(0, 6), 16), 0.55);
      const L = Math.hypot(B.x - A.x, B.z - A.z), hA = Math.max(A.y, B.y) + Math.min(0.03, 0.005 + L * 0.25);
      P.tubo([[A.x, A.y, A.z], [A.x, A.y + 0.004, A.z], [(A.x * 2 + B.x) / 3, hA, (A.z * 2 + B.z) / 3], [(A.x + B.x * 2) / 3, hA, (A.z + B.z * 2) / 3], [B.x, B.y + 0.004, B.z], [B.x, B.y, B.z]], (f.tipo === 'jumper' ? 0.65 : 0.5) * MM, mFio[cor], { cabo: 1, seg: simples ? 3 : 5 });
    });
    /* [368ª, lote 6] jumpers das placas fabricadas (ligações que não couberam em face simples) */
    circ.placas.forEach((pl) => ((pl.fab && pl.fab.jumpers) || []).forEach((j) => { const A = posP.get(j.a.c + '|' + j.a.p), Bp = posP.get(j.b.c + '|' + j.b.p); if (!A || !Bp) return; const h = esp * MM + 0.004; if (!mFio.j) mFio.j = K.plastico(0x2563eb, 0.5); P.tubo([[A.x, esp * MM, A.z], [A.x, h, A.z], [Bp.x, h, Bp.z], [Bp.x, esp * MM, Bp.z]], 0.35 * MM, mFio.j, { cabo: 1, seg: 4 }); }));
    /* LEDs: uma InstancedMesh (cúpula 5 mm) com cor por instância */
    let leds = null;
    if (ledsPos.length) {
      const g = new T.LatheGeometry([[0.0001, 0], [2.5 * MM, 0], [2.9 * MM, 0.1 * MM], [2.9 * MM, 1 * MM], [2.5 * MM, 1.1 * MM], [2.5 * MM, 5.8 * MM], [2.1 * MM, 7.4 * MM], [1.2 * MM, 8.3 * MM], [0.0001, 8.6 * MM]].map(([x, y]) => new T.Vector2(x, y)), 12);
      const m = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 });
      leds = new T.InstancedMesh(g, m, ledsPos.length); const M4 = new T.Matrix4(); ledsPos.forEach((p, i) => { M4.makeTranslation(p[0], p[1] + 3 * MM, p[2]); leds.setMatrixAt(i, M4); });
      leds.userData.semAssar = true; leds.userData.leds368 = true; leds.frustumCulled = false;
      const cores = new Float32Array(ledsPos.length * 3); leds.instanceColor = new T.InstancedBufferAttribute(cores, 3);
      P.soltas.push(leds);
    }
    return { leds, ledIdx, pinos3D, cx, cy, x0, y0, x1, y1 };
  }
  const CO = {}; function corLed(T, nome, b) { const k = nome + b; if (CO[k]) return CO[k]; const L = LEDS[nome] || LEDS.vermelho, c = new T.Color(L[0]); const off = c.clone().multiplyScalar(0.28).lerp(new T.Color(0x333333), 0.3); return (CO[k] = off.lerp(c, b)); }
  function pintarLeds(T, circ, sim, M) {
    if (!M || !M.leds) return; const at = M.leds.instanceColor; circ.comps.forEach((c) => { const i = M.ledIdx.get(c.id); if (i == null) return; const col = corLed(T, c.cor || 'vermelho', Math.round((sim.led.get(c.id) || 0) * 4) / 4); at.setXYZ(i, col.r, col.g, col.b); }); at.needsUpdate = true;
  }
  const VIVOS = new Map();   /* obj.id → { M, T, ouvinte } (3D do cenário) */
  function build(P, ctx) {
    const { T, K, obj, engine } = ctx, circ = circDe(obj), M = montar(P, T, K, circ);
    if (!engine) return;
    const sim = simDe(obj), ant = VIVOS.get(obj.id); if (ant) sim.ouvintes.delete(ant.ouvinte);
    const ouvinte = () => pintarLeds(T, circDe(sim.obj), sim, M); sim.ouvintes.add(ouvinte); VIVOS.set(obj.id, { M, T, ouvinte });
    pintarLeds(T, circ, sim, M); sim.invalidar();
  }

  /* ═════════════════════════════ EDITOR (2D + 3D) ═════════════════════════════ */
  const Editor = { aberto: null };
  const PALETA = [
    ['placa', 'fenolite', '🟫 Placa de fenolite'], ['placa', 'fibra', '🟩 Placa de fibra de vidro'], ['placa', 'perfurada', '🟨 Placa perfurada'],
    ...Object.keys(RELES).map((k) => ['rele', k, '🔁 ' + RELES[k].rot]),
    ...Object.keys(LEDS).map((k) => ['led', k, '💡 LED 5 mm ' + k]),
    ['res', '330', '▭ Resistor 330 Ω'], ['res', '1000', '▭ Resistor 1 kΩ'], ['res', '10000', '▭ Resistor 10 kΩ'], ['dio', '1n4007', '▷| Diodo 1N4007'],
    ...Object.keys(BOTOES).map((k) => ['bot', k, '🔘 ' + BOTOES[k]]),
    ['borne', 'kf301:2', '🔩 Borne KF301 2 vias'], ['borne', 'kf301:3', '🔩 Borne KF301 3 vias'], ['borne', 'mola:2', '🔩 Borne de mola 2 vias'],
    ...Object.keys(PINOS).map((k) => ['pinos', k, '⋮ ' + PINOS[k] + ' (8)']),
    ['fonte', '5', '🔋 Fonte 5 V'], ['fonte', '12', '🔋 Fonte 12 V'], ['fonte', '24', '🔋 Fonte 24 V'],
  ];
  function abrir(obj, salvar) {
    if (Editor.aberto) Editor.aberto.fechar();
    const circ = clone(circDe(obj)), objSim = { id: 'ed368_' + obj.id, x: obj.x, y: obj.y, circ368: circ }, sim = new Sim(objSim);
    let vis = { x: 0, y: 0, z: 2.2 }, sel = null, ferr = 'mover', fioA = null, corFio = '#d32f2f', tipoFio = 'fio', arr = null, mouse = null, add = null;
    const J = document.createElement('div'); J.className = 'bc368';
    J.innerHTML = '<style>.bc368{position:fixed;inset:0;z-index:2147482900;background:#0b1220;color:#e2e8f0;display:flex;flex-direction:column;font:13px system-ui,sans-serif}.bc368 .cab{display:flex;gap:6px;align-items:center;padding:6px 10px;border-bottom:1px solid #334155;flex-wrap:wrap}.bc368 .corpo{flex:1;display:flex;min-height:0}.bc368 .esq{width:250px;overflow:auto;border-right:1px solid #334155;padding:6px}.bc368 .meio{flex:1;position:relative;min-width:0}.bc368 .dir{width:300px;overflow:auto;border-left:1px solid #334155;padding:8px}.bc368 button,.bc368 select{background:#1e293b;color:inherit;border:1px solid #475569;border-radius:6px;padding:3px 8px;cursor:pointer;font:inherit;width:auto}.bc368 button.on{background:#1d4ed8;border-color:#60a5fa}.bc368 .pal{display:block;width:100%;text-align:left;margin:2px 0;font-size:12px}.bc368 canvas{position:absolute;inset:0;width:100%;height:100%}.bc368 .v3{position:absolute;right:8px;bottom:8px;width:42%;height:46%;border:1px solid #475569;border-radius:8px;overflow:hidden;background:#111827}.bc368 .dica{font-size:11px;opacity:.75;margin:4px 0}.bc368 label{display:flex;flex-direction:column;gap:2px;margin:4px 0;font-size:12px}.bc368 input{background:#0f172a;color:inherit;border:1px solid #475569;border-radius:5px;padding:3px 5px}.bc368 .av{color:#fca5a5;font-size:12px}</style>'
      + '<div class="cab"><b style="font-size:15px">🔁 Bancada de eletrônica</b>'
      + '<button data-f="mover" class="on" title="Selecionar e arrastar (R gira, Delete apaga)">✋ Mover</button><button data-f="fio" title="Clique num pino e depois noutro">〰 Fio</button><button data-f="simular" title="Clique nos botões para apertar (segure)">▶ Simular</button><button data-f="apagar">🗑 Apagar</button>'
      + '<select data-a="tipoFio" title="Tipo de ligação"><option value="fio">Fio flexível</option><option value="jumper">Jumper (Dupont)</option><option value="trilha">Trilha de cobre (na placa)</option></select><input type="color" data-a="cor" value="#d32f2f" title="Cor do fio" style="width:36px;padding:0">'
      + '<select data-a="modo"><option value="logico">Lógica simples</option><option value="eletrico">Cálculo elétrico</option></select><label style="flex-direction:row;align-items:center;margin:0"><input type="checkbox" data-a="fiosR"> fios com resistência</label><label style="flex-direction:row;align-items:center;margin:0"><input type="checkbox" data-a="som" checked> som</label>'
      + '<select data-a="exemplo"><option value="">📋 Exemplo…</option><option value="exemplo8">8 relés 5 V + 8 LEDs + placa de 8 botões</option><option value="exemplo8_12">o mesmo com relés de 12 V</option><option value="cadeia200">cadeia de 200 relés</option><option value="cadeia2000">cadeia de 2000 relés (desempenho)</option><option value="vazia">vazia</option></select>'
      + '<button data-a="v3">🧊 3D</button><button data-a="fab" title="Fábrica de placas: trilhas, fresar ou corroer, furar, soldar e testar a placa selecionada">🛠️ Fabricar placa</button><span style="flex:1"></span><span data-a="st" class="dica"></span><button data-a="salvar" style="background:#15803d">✔ Aplicar</button><button data-a="fechar">✕ Fechar</button></div>'
      + '<div class="corpo"><div class="esq"><div class="dica">Clique num item e depois na bancada (numa placa, ele fica preso a ela).</div>' + PALETA.map(([t, m, r], i) => '<button class="pal" data-p="' + i + '">' + esc(r) + '</button>').join('') + '</div><div class="meio"><canvas></canvas><div class="v3" style="display:none"></div></div><div class="dir"></div></div>';
    document.body.appendChild(J);
    const cv = J.querySelector('.meio canvas'), g = cv.getContext('2d'), dir = J.querySelector('.dir'), st = J.querySelector('[data-a="st"]');
    J.querySelector('[data-a="modo"]').value = circ.modo || 'logico'; J.querySelector('[data-a="fiosR"]').checked = !!circ.fiosR; J.querySelector('[data-a="som"]').checked = circ.som !== false;
    const enquadrar = () => { const [x0, y0, x1, y1] = limites(circ), r = cv.getBoundingClientRect(); vis.z = Math.min(r.width / Math.max(20, x1 - x0 + 40), r.height / Math.max(20, y1 - y0 + 40)); vis.x = (x0 + x1) / 2; vis.y = (y0 + y1) / 2; };
    const W2S = (x, y) => { const r = cv.width / devicePixelRatio, h = cv.height / devicePixelRatio; return [(x - vis.x) * vis.z + r / 2, (y - vis.y) * vis.z + h / 2]; };
    const S2W = (sx, sy) => { const r = cv.width / devicePixelRatio, h = cv.height / devicePixelRatio; return [(sx - r / 2) / vis.z + vis.x, (sy - h / 2) / vis.z + vis.y]; };
    let pinCache = null; const pinosTodos = () => { if (pinCache) return pinCache; pinCache = []; circ.comps.forEach((c) => pinosGlobais(circ, c).forEach((p) => pinCache.push({ c: c.id, p: p.n, x: p.x, y: p.y }))); return pinCache; };
    const mudou = () => { pinCache = null; circ._ver = (circ._ver || 0) + 1; sim.invalidar(); desenhar(); refazer3D(); };
    const pinoEm = (wx, wy) => { let b = null, bd = Math.max(1.6, 6 / vis.z); pinosTodos().forEach((p) => { const d = Math.hypot(p.x - wx, p.y - wy); if (d < bd) { bd = d; b = p; } }); return b; };
    const compEm = (wx, wy) => { for (let i = circ.comps.length - 1; i >= 0; i--) { const c = circ.comps[i], b = corpoGlobal(circ, c); if (wx >= b[0] - 1 && wx <= b[2] + 1 && wy >= b[1] - 1 && wy <= b[3] + 1) return { k: 'c', o: c }; } for (let i = circ.placas.length - 1; i >= 0; i--) { const p = circ.placas[i]; if (wx >= p.x && wx <= p.x + p.w && wy >= p.y && wy <= p.y + p.h) return { k: 'p', o: p }; } return null; };
    const fioEm = (wx, wy) => { const tol = 4 / vis.z; let best = null, bd = tol; circ.fios.forEach((f) => { const A = sim.posPino(f.a), B = sim.posPino(f.b); if (!A || !B) return; const dx = B.x - A.x, dy = B.y - A.y, L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((wx - A.x) * dx + (wy - A.y) * dy) / L2)), d = Math.hypot(A.x + t * dx - wx, A.y + t * dy - wy); if (d < bd) { bd = d; best = f; } }); return best; };
    let pend = false;
    function desenhar() {
      if (pend) return; pend = true; requestAnimationFrame(() => {
        pend = false; const r = cv.getBoundingClientRect(), dpr = devicePixelRatio || 1; if (cv.width !== Math.round(r.width * dpr) || cv.height !== Math.round(r.height * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
        g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#1a2333'; g.fillRect(0, 0, r.width, r.height);
        const [vx0, vy0] = S2W(0, 0), [vx1, vy1] = S2W(r.width, r.height), dentro = (b) => b[2] >= vx0 && b[0] <= vx1 && b[3] >= vy0 && b[1] <= vy1;
        const corPl = { fenolite: '#b98a4e', fibra: '#2f6b3a', perfurada: '#c9a165' };
        circ.placas.forEach((p) => { if (!dentro([p.x, p.y, p.x + p.w, p.y + p.h])) return; const [a, b] = W2S(p.x, p.y); g.fillStyle = corPl[p.mat] || corPl.fenolite; g.fillRect(a, b, p.w * vis.z, p.h * vis.z); if (sel === p) { g.strokeStyle = '#ff2fd0'; g.lineWidth = 2; g.strokeRect(a, b, p.w * vis.z, p.h * vis.z); } if (vis.z > 1.2) { g.fillStyle = 'rgba(0,0,0,.45)'; g.font = '11px system-ui'; g.fillText(p.nome || '', a + 3, b + 12); } });
        /* fios */
        circ.fios.forEach((f) => { if (f.oculto && circ.fios.length > 3000) return; const A = sim.posPino(f.a), B = sim.posPino(f.b); if (!A || !B) return; if (!dentro([Math.min(A.x, B.x), Math.min(A.y, B.y), Math.max(A.x, B.x), Math.max(A.y, B.y)])) return; const [a, b] = W2S(A.x, A.y), [c, d] = W2S(B.x, B.y); g.strokeStyle = f.tipo === 'trilha' ? '#d08a4a' : (f.cor || '#d32f2f'); g.lineWidth = f.tipo === 'trilha' ? Math.max(1, vis.z * 1) : Math.max(1.2, vis.z * 0.7); g.globalAlpha = f.oculto ? 0.25 : 1; g.beginPath(); g.moveTo(a, b); if (f.tipo === 'trilha') g.lineTo(c, d); else { const mx = (a + c) / 2, my = (b + d) / 2 - Math.min(40, Math.hypot(c - a, d - b) * 0.15); g.quadraticCurveTo(mx, my, c, d); } g.stroke(); g.globalAlpha = 1; if (sel === f) { g.strokeStyle = '#ff2fd0'; g.lineWidth = 1; g.setLineDash([4, 3]); g.stroke(); g.setLineDash([]); } });
        /* componentes */
        circ.comps.forEach((c) => {
          const b = corpoGlobal(circ, c); if (!dentro(b)) return; const [a, bb] = W2S(b[0], b[1]), w = (b[2] - b[0]) * vis.z, h = (b[3] - b[1]) * vis.z;
          let cor = '#475569';
          if (c.t === 'rele') { const R = RELES[c.m] || RELES.r5; cor = '#' + R.cor.toString(16).padStart(6, '0'); }
          else if (c.t === 'led') { const L = LEDS[c.cor] || LEDS.vermelho, on = sim.led.get(c.id) || 0; cor = on ? '#' + L[0].toString(16).padStart(6, '0') : '#3a2f2f'; }
          else if (c.t === 'bot') cor = sim.bt.get(c.id) ? '#16a34a' : '#27272a'; else if (c.t === 'borne') cor = c.m === 'mola' ? '#e5e7eb' : '#2563eb'; else if (c.t === 'pinos') cor = '#111'; else if (c.t === 'res') cor = '#d9c7a0'; else if (c.t === 'dio') cor = '#111'; else if (c.t === 'fonte') cor = '#334155';
          g.fillStyle = cor; if (c.t === 'led') { g.beginPath(); g.arc(a + w / 2, bb + h / 2, Math.min(w, h) / 2, 0, 6.283); g.fill(); if (sim.led.get(c.id)) { g.shadowColor = cor; g.shadowBlur = 12; g.fill(); g.shadowBlur = 0; } } else g.fillRect(a, bb, w, h);
          if (c.t === 'rele' && sim.on.get(c.id)) { g.strokeStyle = '#fde047'; g.lineWidth = 2; g.strokeRect(a + 1, bb + 1, w - 2, h - 2); }
          if (sel === c) { g.strokeStyle = '#ff2fd0'; g.lineWidth = 2; g.strokeRect(a - 2, bb - 2, w + 4, h + 4); }
          if (vis.z > 2.2 && (c.nome || c.t === 'fonte' || c.t === 'res')) { g.fillStyle = c.t === 'res' ? '#111' : '#fff'; g.font = Math.min(12, 3 * vis.z).toFixed(0) + 'px system-ui'; g.textAlign = 'center'; g.fillText(c.t === 'fonte' ? (+c.v || 5) + ' V' : c.t === 'res' ? fmtOhm(+c.v || 1000) : c.nome, a + w / 2, bb + h / 2 + 4); g.textAlign = 'left'; }
          if (vis.z > 2.5) pinosGlobais(circ, c).forEach((p) => { const [px, py] = W2S(p.x, p.y); g.fillStyle = '#e8b04a'; g.beginPath(); g.arc(px, py, Math.max(1.5, 0.8 * vis.z), 0, 6.283); g.fill(); if (vis.z > 5) { g.fillStyle = '#cbd5e1'; g.font = '9px system-ui'; g.fillText(p.n, px + 3, py - 3); } const V = sim.tensao(c.id, p.n); if (V != null && vis.z > 6) { g.fillStyle = '#86efac'; g.fillText(V.toFixed(2) + 'V', px + 3, py + 9); } });
        });
        if (fioA && mouse) { const A = pinosTodos().find((p) => p.c === fioA.c && p.p === fioA.p); if (A) { const [a, b] = W2S(A.x, A.y); g.strokeStyle = corFio; g.setLineDash([5, 4]); g.lineWidth = 2; g.beginPath(); g.moveTo(a, b); g.lineTo(mouse[0], mouse[1]); g.stroke(); g.setLineDash([]); } }
        if (mouse && (ferr === 'fio' || add)) { const [wx, wy] = S2W(mouse[0], mouse[1]), p = pinoEm(wx, wy); if (p) { const [a, b] = W2S(p.x, p.y); g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.arc(a, b, Math.max(4, vis.z), 0, 6.283); g.stroke(); g.fillStyle = '#fff'; g.font = '12px system-ui'; g.fillText((circ.comps.find((c) => c.id === p.c) || {}).nome || p.c, a + 8, b - 8); g.fillText('pino ' + p.p, a + 8, b + 6); } }
        status();
      });
    }
    function status() { st.textContent = circ.comps.length + ' componentes · ' + circ.fios.length + ' ligações · ' + [...sim.on.values()].filter(Boolean).length + ' relés ligados · ' + sim.ultMs.toFixed(1) + ' ms/passo'; painel(); }
    let painelSel = undefined;
    function painel() {
      const av = (sim.avisos || []).slice(0, 6).map((a) => '<div class="av">' + esc(a) + '</div>').join('');
      if (painelSel === sel && dir.dataset.av === av) return; painelSel = sel; dir.dataset.av = av;
      let h = av;
      if (!sel) h += '<div class="dica">Selecione uma peça. Ferramentas: ✋ mover/arrastar (roda = zoom, botão do meio = arrastar a vista), 〰 fio (pino → pino), ▶ simular (segure o botão; a chave trava).</div><div class="dica">Modo <b>lógico</b>: + e − passam por resistores e diodos; bobina liga com ≥ 75 % da tensão nominal. Modo <b>elétrico</b>: tensões nos pinos (zoom), correntes, queda nos fios (opção) e avisos.</div>';
      else if (sel.t) {
        const c = sel, I = sim.I.get(c.id); h += '<div><b>' + esc(rotuloComp(c)) + '</b></div>' + '<label>Nome<input data-k="nome" value="' + esc(c.nome || '') + '"></label>';
        if (c.t === 'rele') h += '<label>Modelo<select data-k="m">' + Object.keys(RELES).map((k) => '<option value="' + k + '"' + (k === c.m ? ' selected' : '') + '>' + esc(RELES[k].rot) + '</option>').join('') + '</select></label><div class="dica">Bobina ' + RELES[c.m].rb + ' Ω · ' + (sim.on.get(c.id) ? '🟡 ligado' : 'desligado') + (I != null ? ' · ' + (I * 1000).toFixed(1) + ' mA' : '') + '</div>';
        if (c.t === 'led') h += '<label>Cor<select data-k="cor">' + Object.keys(LEDS).map((k) => '<option' + (k === c.cor ? ' selected' : '') + '>' + k + '</option>').join('') + '</select></label>' + (I != null ? '<div class="dica">' + (I * 1000).toFixed(1) + ' mA</div>' : '');
        if (c.t === 'res') h += '<label>Resistência (Ω)<input type="number" data-k="v" value="' + (+c.v || 1000) + '"></label>';
        if (c.t === 'fonte') h += '<label>Tensão (V)<input type="number" step="0.1" data-k="v" value="' + (+c.v || 5) + '"></label>' + (I != null ? '<div class="dica">' + I.toFixed(3) + ' A</div>' : '');
        if (c.t === 'borne' || c.t === 'pinos') h += '<label>' + (c.t === 'borne' ? 'Vias' : 'Pinos') + '<input type="number" min="1" max="40" data-k="v" value="' + (+c.v || 2) + '"></label>';
        if (c.t === 'pinos') h += '<label>Tipo<select data-k="m">' + Object.keys(PINOS).map((k) => '<option value="' + k + '"' + (k === c.m ? ' selected' : '') + '>' + PINOS[k] + '</option>').join('') + '</select></label>' + (/femea|mf/.test(c.m) ? '<label>Encaixada na barra macho<select data-k="em"><option value="">(solta)</option>' + circ.comps.filter((x) => x.t === 'pinos' && x !== c && /macho|mm/.test(x.m)).map((x) => '<option value="' + x.id + '"' + (x.id === c.em ? ' selected' : '') + '>' + esc(x.nome || x.id) + '</option>').join('') + '</select></label>' : '');
        if (c.t === 'bot') h += '<label>Tipo<select data-k="m">' + Object.keys(BOTOES).map((k) => '<option value="' + k + '"' + (k === c.m ? ' selected' : '') + '>' + BOTOES[k] + '</option>').join('') + '</select></label>';
        h += '<div style="display:flex;gap:4px;margin-top:6px"><button data-a="girar">⟳ Girar (R)</button><button data-a="del">🗑 Apagar</button></div>';
      } else if (sel.w) { h += '<div><b>Placa</b></div><label>Nome<input data-k="nome" value="' + esc(sel.nome || '') + '"></label><label>Largura (mm)<input type="number" data-k="w" value="' + sel.w + '"></label><label>Altura (mm)<input type="number" data-k="h" value="' + sel.h + '"></label><label>Material<select data-k="mat"><option value="fenolite">Fenolite</option><option value="fibra"' + (sel.mat === 'fibra' ? ' selected' : '') + '>Fibra de vidro</option><option value="perfurada"' + (sel.mat === 'perfurada' ? ' selected' : '') + '>Perfurada</option></select></label><button data-a="del">🗑 Apagar a placa (e o que está nela)</button>'; }
      else if (sel.a) h += '<div><b>Ligação</b> ' + esc(sel.a.c + '.' + sel.a.p + ' → ' + sel.b.c + '.' + sel.b.p) + '</div><label>Cor<input type="color" data-k="cor" value="' + (sel.cor || '#d32f2f') + '"></label><label>Tipo<select data-k="tipo"><option value="fio">Fio</option><option value="jumper"' + (sel.tipo === 'jumper' ? ' selected' : '') + '>Jumper</option><option value="trilha"' + (sel.tipo === 'trilha' ? ' selected' : '') + '>Trilha</option></select></label>' + (sim.I.get(sel.id) != null ? '<div class="dica">' + (sim.I.get(sel.id) * 1000).toFixed(1) + ' mA</div>' : '') + '<button data-a="del">🗑 Apagar</button>';
      dir.innerHTML = h;
    }
    dir.addEventListener('change', (e) => { const k = e.target.dataset.k; if (!k || !sel) return; let v = e.target.value; if (e.target.type === 'number') v = +v; if (k === 'em') v = v || null; sel[k] = v; painelSel = undefined; mudou(); });
    dir.addEventListener('click', (e) => { const a = e.target.dataset.a; if (a === 'del') apagar(sel); if (a === 'girar' && sel && sel.t) { sel.r = ((sel.r || 0) + 1) % 4; mudou(); } });
    function apagar(o) {
      if (!o) return;
      if (o.t) { circ.comps.splice(circ.comps.indexOf(o), 1); circ.fios = circ.fios.filter((f) => f.a.c !== o.id && f.b.c !== o.id); }
      else if (o.w) { const ids = new Set(circ.comps.filter((c) => c.pl === o.id).map((c) => c.id)); circ.comps = circ.comps.filter((c) => !ids.has(c.id)); circ.fios = circ.fios.filter((f) => !ids.has(f.a.c) && !ids.has(f.b.c)); circ.placas.splice(circ.placas.indexOf(o), 1); }
      else if (o.a) circ.fios.splice(circ.fios.indexOf(o), 1);
      sel = null; painelSel = undefined; mudou();
    }
    const snap = (v) => Math.round(v / 1.27) * 1.27;
    cv.addEventListener('pointerdown', (e) => {
      const r = cv.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top, [wx, wy] = S2W(sx, sy);
      if (e.button === 1 || (e.button === 0 && e.altKey)) { arr = { pan: true, sx, sy, vx: vis.x, vy: vis.y }; cv.setPointerCapture(e.pointerId); return; }
      if (add) { colocar(add, wx, wy); if (!e.shiftKey) { add = null; J.querySelectorAll('.pal').forEach((b) => b.classList.remove('on')); } return; }
      if (ferr === 'fio') { const p = pinoEm(wx, wy); if (!p) { fioA = null; desenhar(); return; } if (!fioA) { fioA = p; } else { if (!(p.c === fioA.c && p.p === fioA.p)) { circ.fios.push({ id: nid('f'), a: { c: fioA.c, p: fioA.p }, b: { c: p.c, p: p.p }, cor: corFio, tipo: tipoFio }); mudou(); } fioA = e.shiftKey ? p : null; } desenhar(); return; }
      if (ferr === 'simular') { const h = compEm(wx, wy); if (h && h.o.t === 'bot') { sim.apertar(h.o.id, true); arr = { bot: h.o.id }; cv.setPointerCapture(e.pointerId); desenhar(); } return; }
      if (ferr === 'apagar') { const f = fioEm(wx, wy), h = compEm(wx, wy); apagar(h && h.k === 'c' ? h.o : f || (h && h.o)); return; }
      const f = fioEm(wx, wy), h = compEm(wx, wy); sel = h && h.k === 'c' ? h.o : f || (h ? h.o : null); painelSel = undefined;
      if (sel && (sel.t || sel.w)) { arr = { o: sel, wx, wy, x: sel.x, y: sel.y }; cv.setPointerCapture(e.pointerId); }
      desenhar();
    });
    cv.addEventListener('pointermove', (e) => {
      const r = cv.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top; mouse = [sx, sy];
      if (arr && arr.pan) { vis.x = arr.vx - (sx - arr.sx) / vis.z; vis.y = arr.vy - (sy - arr.sy) / vis.z; desenhar(); return; }
      if (arr && arr.o) { const [wx, wy] = S2W(sx, sy); arr.o.x = snap(arr.x + wx - arr.wx); arr.o.y = snap(arr.y + wy - arr.wy); arr.mov = true; pinCache = null; desenhar(); return; }
      if (ferr === 'fio' || add || fioA) desenhar();
    });
    cv.addEventListener('pointerup', () => {
      if (arr && arr.bot) { sim.apertar(arr.bot, false); }
      if (arr && arr.o && arr.mov) { const o = arr.o; if (o.t && !o.pl) { const b = corpoGlobal(circ, o), p = circ.placas.find((q) => b[0] >= q.x && b[2] <= q.x + q.w && b[1] >= q.y && b[3] <= q.y + q.h); if (p && o.t !== 'fonte') { o.x = snap(o.x - p.x); o.y = snap(o.y - p.y); o.pl = p.id; } } mudou(); }
      arr = null; desenhar();
    });
    cv.addEventListener('wheel', (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(), sx = e.clientX - r.left, sy = e.clientY - r.top, [wx, wy] = S2W(sx, sy); vis.z = Math.max(0.05, Math.min(40, vis.z * (e.deltaY < 0 ? 1.15 : 1 / 1.15))); const [nx, ny] = S2W(sx, sy); vis.x += wx - nx; vis.y += wy - ny; desenhar(); }, { passive: false });
    function colocar(it, wx, wy) {
      const [t, m] = it; let o;
      if (t === 'placa') { o = { id: nid('p'), x: snap(wx - 40), y: snap(wy - 30), w: 80, h: 60, mat: m, nome: 'Placa ' + (circ.placas.length + 1) }; circ.placas.push(o); }
      else {
        o = { id: nid(t === 'rele' ? 'K' : t === 'led' ? 'L' : t === 'bot' ? 'S' : t === 'res' ? 'R' : 'X'), t, m, x: 0, y: 0, r: 0, pl: null };
        if (t === 'led') { o.m = '5mm'; o.cor = m; } if (t === 'res') { o.m = '1/4W'; o.v = +m; } if (t === 'fonte') { o.m = 'bancada'; o.v = +m; } if (t === 'borne') { const [mm, n] = m.split(':'); o.m = mm; o.v = +n; } if (t === 'pinos') o.v = 8;
        const p = t !== 'fonte' && circ.placas.find((q) => wx >= q.x && wx <= q.x + q.w && wy >= q.y && wy <= q.y + q.h);
        if (p) { o.pl = p.id; o.x = snap(wx - p.x); o.y = snap(wy - p.y); } else { o.x = snap(wx); o.y = snap(wy); }
        o.nome = o.id.replace(/[0-9a-z]{6,}$/, '') + (circ.comps.filter((c) => c.t === t).length + 1); circ.comps.push(o);
      }
      sel = o; painelSel = undefined; mudou();
    }
    J.querySelector('.esq').addEventListener('click', (e) => { const b = e.target.closest('.pal'); if (!b) return; J.querySelectorAll('.pal').forEach((x) => x.classList.remove('on')); add = PALETA[+b.dataset.p]; b.classList.add('on'); });
    J.querySelector('.cab').addEventListener('click', (e) => {
      const f = e.target.dataset.f; if (f) { ferr = f; fioA = null; add = null; J.querySelectorAll('[data-f]').forEach((b) => b.classList.toggle('on', b.dataset.f === f)); desenhar(); }
      const a = e.target.dataset.a;
      if (a === 'fechar') fechar(); if (a === 'salvar') { delete circ._ver; salvar({ circ368: clone(circ) }); toast('🔁 Bancada aplicada.', 'ok'); }
      if (a === 'fab') { if (!window.Fabrica368) return; const pl = sel && sel.w ? sel : sel && sel.pl ? circ.placas.find((p) => p.id === sel.pl) : null; Fabrica368.abrir({ circ, placa: pl && pl.id, aoMudar: () => mudou() }); }
      if (a === 'v3') { const v = J.querySelector('.v3'); v.style.display = v.style.display === 'none' ? '' : 'none'; e.target.classList.toggle('on', v.style.display !== 'none'); if (v.style.display !== 'none') iniciar3D(v); }
    });
    J.querySelector('.cab').addEventListener('change', (e) => {
      const a = e.target.dataset.a; if (a === 'tipoFio') tipoFio = e.target.value; if (a === 'cor') corFio = e.target.value; if (a === 'modo') { circ.modo = e.target.value; mudou(); } if (a === 'fiosR') { circ.fiosR = e.target.checked; mudou(); } if (a === 'som') circ.som = e.target.checked;
      if (a === 'exemplo' && e.target.value) { const v = e.target.value, n = v === 'cadeia200' ? exemploCadeia(200) : (MODELOS_PAD[v] || vazio)(); Object.keys(circ).forEach((k) => delete circ[k]); Object.assign(circ, n); sim.on.clear(); sim.bt.clear(); sim.pend.clear(); sim.led.clear(); sel = null; e.target.value = ''; enquadrar(); mudou(); }
    });
    const tecla = (e) => { if (!J.isConnected) return; if (e.target.closest && e.target.closest('input,select,textarea')) return; if (e.key === 'Escape') { if (add || fioA) { add = null; fioA = null; desenhar(); } else fechar(); } if ((e.key === 'r' || e.key === 'R') && sel && sel.t) { sel.r = ((sel.r || 0) + 1) % 4; mudou(); } if (e.key === 'Delete' && sel) apagar(sel); };
    document.addEventListener('keydown', tecla, true);
    sim.ouvintes.add(() => { desenhar(); pintar3D(); });
    /* ── vista 3D do editor (órbita; clique nos pinos liga fios) ── */
    let V3 = null;
    function iniciar3D(box) {
      if (V3) { refazer3D(); return; } const T = window.THREE; if (!T) { const E3 = window.Engine3D; if (E3 && E3._loadThree) { box.textContent = 'carregando o 3D…'; E3._loadThree().then(() => { box.textContent = ''; if (window.THREE) iniciar3D(box); }).catch(() => { box.textContent = 'O 3D não carregou.'; }); } return; }
      const R = new T.WebGLRenderer({ antialias: true }); R.setPixelRatio(devicePixelRatio || 1); box.appendChild(R.domElement); const cam = new T.PerspectiveCamera(45, 1, 0.002, 50), cena = new T.Scene(); cena.background = new T.Color(0x111827);
      cena.add(new T.HemisphereLight(0xffffff, 0x334155, 2.2)); const dl = new T.DirectionalLight(0xffffff, 1.4); dl.position.set(0.3, 1, 0.4); cena.add(dl);
      const orb = { az: 0.6, el: 0.9, d: 0.5, alvo: new T.Vector3() };
      V3 = { T, R, cam, cena, orb, box, g: null, M: null, ray: new T.Raycaster() };
      const pos = () => { const o = orb; cam.position.set(o.alvo.x + o.d * Math.cos(o.el) * Math.sin(o.az), o.alvo.y + o.d * Math.sin(o.el), o.alvo.z + o.d * Math.cos(o.el) * Math.cos(o.az)); cam.lookAt(o.alvo); };
      let dr = null; R.domElement.addEventListener('pointerdown', (e) => { dr = { x: e.clientX, y: e.clientY, az: orb.az, el: orb.el, mov: false }; R.domElement.setPointerCapture(e.pointerId); });
      R.domElement.addEventListener('pointermove', (e) => { if (!dr) return; const dx = e.clientX - dr.x, dy = e.clientY - dr.y; if (Math.abs(dx) + Math.abs(dy) > 3) dr.mov = true; orb.az = dr.az - dx * 0.008; orb.el = Math.max(0.05, Math.min(1.55, dr.el + dy * 0.008)); pos(); render3D(); });
      R.domElement.addEventListener('pointerup', (e) => { const d0 = dr; dr = null; if (!d0 || d0.mov) return; clique3D(e); });
      R.domElement.addEventListener('wheel', (e) => { e.preventDefault(); orb.d = Math.max(0.03, Math.min(20, orb.d * (e.deltaY < 0 ? 0.88 : 1.14))); pos(); render3D(); }, { passive: false });
      V3.pos = pos; refazer3D();
    }
    function refazer3D() {
      if (!V3) return; const { T, cena } = V3; if (V3.g) { cena.remove(V3.g); V3.g.traverse((m) => { if (m.geometry) m.geometry.dispose(); }); }
      const K = (window.ObjDet && ObjDet.kit) ? ObjDet.kit({ THREE: T }) : null; if (!K) return; const P = new ObjDet.Pecas(T, K), M = montar(P, T, K, circ), g = new T.Group(); P.finalizar(g); cena.add(g); V3.g = g; V3.M = M;
      const pts = new T.Group(); const geo = new T.SphereGeometry(0.0009, 6, 4), mat = new T.MeshBasicMaterial({ color: 0xffd166 }); if (M.pinos3D.length <= 3000) M.pinos3D.forEach((p) => { const s = new T.Mesh(geo, mat); s.position.set(p.x, p.y, p.z); s.userData.pino = p; pts.add(s); }); g.add(pts); V3.pts = pts;
      const span = Math.max((M.x1 - M.x0), (M.y1 - M.y0)) * MM; if (!V3.ok) { V3.orb.d = Math.max(0.08, span * 1.3); V3.ok = true; } V3.pos(); pintar3D(); render3D();
    }
    function pintar3D() { if (!V3 || !V3.M) return; pintarLeds(V3.T, circ, sim, V3.M); render3D(); }
    function render3D() { if (!V3) return; const r = V3.box.getBoundingClientRect(); V3.R.setSize(r.width, r.height, false); V3.R.domElement.style.width = '100%'; V3.R.domElement.style.height = '100%'; V3.cam.aspect = r.width / Math.max(1, r.height); V3.cam.updateProjectionMatrix(); V3.R.render(V3.cena, V3.cam); }
    function clique3D(e) {
      const r = V3.R.domElement.getBoundingClientRect(), m = new V3.T.Vector2((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); V3.ray.setFromCamera(m, V3.cam); V3.ray.params.Points = { threshold: 0.002 };
      /* pino mais perto do raio (tolerância de 4 mm) */
      let best = null, bd = 0.004; (V3.M.pinos3D || []).forEach((p) => { const d = V3.ray.ray.distanceToPoint(new V3.T.Vector3(p.x, p.y, p.z)); if (d < bd) { bd = d; best = p; } });
      if (ferr === 'simular' || !best) { const h = V3.ray.intersectObject(V3.g, true)[0]; if (h && ferr === 'simular') { const p = h.point, wx = p.x / MM + V3.M.cx, wy = p.z / MM + V3.M.cy, c = compEm(wx, wy); if (c && c.o.t === 'bot') { sim.apertar(c.o.id, true); setTimeout(() => sim.apertar(c.o.id, false), 350); } } return; }
      if (!fioA) { fioA = { c: best.c, p: best.p }; toast('〰 Pino ' + best.c + '.' + best.p + ' — agora clique no outro pino.'); }
      else { if (!(best.c === fioA.c && best.p === fioA.p)) { circ.fios.push({ id: nid('f'), a: fioA, b: { c: best.c, p: best.p }, cor: corFio, tipo: tipoFio }); mudou(); } fioA = null; }
    }
    function fechar() { document.removeEventListener('keydown', tecla, true); if (V3) { try { V3.R.dispose(); } catch (e) { /* ignora */ } } J.remove(); Editor.aberto = null; }
    Editor.aberto = { fechar, circ, sim, J, desenhar, apertar: (id, v) => sim.apertar(id, v), get sel() { return sel; } };
    requestAnimationFrame(() => { enquadrar(); desenhar(); sim.invalidar(); });
    return Editor.aberto;
  }

  /* ═════════════════════════════ OBJETOS AVULSOS (catálogo) ═════════════════════════════ */
  function avulso(c) { return { placas: [], comps: [Object.assign({ id: 'x', x: 0, y: 0, r: 0, pl: null }, c)], fios: [] }; }
  function buildAvulso(fn) { return (P, ctx) => { const { T, K, obj } = ctx, c = fn(obj); montar(P, T, K, avulso(c)); }; }
  function buildCabo(P, ctx) {
    const { K, obj } = ctx, m = (obj && obj.modelo) || 'jumper_mm', L = (obj && +obj.comprimentoCm || (/20/.test(m) ? 20 : 10)) / 100, cor = K.plastico(parseInt(String(obj && obj.corFio || '#ef4444').slice(1), 16), 0.55), pts = [];
    for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push([(t - 0.5) * L * 0.8, 0.0015 + Math.sin(t * Math.PI) * 0.004, Math.sin(t * Math.PI * 2) * L * 0.08]); }
    P.tubo(pts, 0.0007, cor, { cabo: 1, seg: 6 });
    const ponta = (x, fem) => { P.caixa(0.014, 0.0026, 0.0026, x, 0.0015, 0, K.plastico(0x111111, 0.5), { semArred: true }); if (!fem) P.caixa(0.006, 0.0006, 0.0006, x + Math.sign(x) * 0.01, 0.0015, 0, K.metal(0xd9b44a, 0.3), { semArred: true }); };
    if (/^jumper/.test(m)) { ponta(-L * 0.4 - 0.007, m === 'jumper_ff'); ponta(L * 0.4 + 0.007, m !== 'jumper_mm'); }
    else if (m === 'banana_jacare') { P.cil(0.003, 0.003, 0.03, -L * 0.4 - 0.015, 0.003, 0, K.plastico(0xdc2626, 0.5), { seg: 10, rz: Math.PI / 2 }); P.caixa(0.035, 0.006, 0.008, L * 0.4 + 0.018, 0.003, 0, K.plastico(0xdc2626, 0.5), { semArred: true }); }
    else { P.cil(0.0012, 0.0012, 0.008, -L * 0.4 - 0.004, 0.0015, 0, K.metal(0xd08a4a, 0.3), { seg: 6, rz: Math.PI / 2 }); P.cil(0.0012, 0.0012, 0.008, L * 0.4 + 0.004, 0.0015, 0, K.metal(0xd08a4a, 0.3), { seg: 6, rz: Math.PI / 2 }); }
  }
  /* [378ª] terminais: a chapa sai de dentro da luva (olhal e garfo ficavam soltos na frente), garra jacaré com mandíbulas e dentes, luva isolante oca */
  const chapa = (P, K, sh, furo) => { if (furo) { const h = new P.T.Path(); h.absarc(furo[0], furo[1], furo[2], 0, Math.PI * 2, true); sh.holes.push(h); } const g = new P.T.ExtrudeGeometry(sh, { depth: 0.0008, bevelEnabled: false, curveSegments: 14 }); g.rotateX(Math.PI / 2); P.add(g, K.metal(0xd9b44a, 0.3), 0, 0.0031, 0); };
  const luva = (P, K, cor, z, k) => { k = k || 1; P.torno([[0.0012 * k, 0], [0.0021 * k, 0], [0.0021 * k, 0.0062], [0.0026 * k, 0.0072], [0.0026 * k, 0.0112], [0.0019 * k, 0.0112], [0.0016 * k, 0.0066], [0.0012 * k, 0]], 0, 0.0027, z, K.plastico(cor, 0.5), { rx: Math.PI / 2, seg: 16 }); };
  /** terminais (pesquisa: tipos mais usados em eletrônica e painéis) */
  const TERMINAIS = {
    kf301_2: ['Borne KF301 2 vias (parafuso, PCI, passo 5,08 mm)', (P, K) => montar(P, P.T, K, avulso({ t: 'borne', m: 'kf301', v: 2 }))],
    kf301_3: ['Borne KF301 3 vias', (P, K) => montar(P, P.T, K, avulso({ t: 'borne', m: 'kf301', v: 3 }))],
    mola_2: ['Borne de mola push-in 2 vias (PCI)', (P, K) => montar(P, P.T, K, avulso({ t: 'borne', m: 'mola', v: 2 }))],
    wago221: ['Conector de alavanca tipo 221 (3 polos)', (P, K) => { P.caixa(0.018, 0.0085, 0.013, 0, 0.00425, 0, K.plastico(0xe9eef2, 0.3), { semArred: true }); for (let i = 0; i < 3; i++) P.caixa(0.0045, 0.002, 0.011, -0.006 + i * 0.006, 0.0095, 0.0005, K.plastico(0xf59e0b, 0.4), { semArred: true }); }],
    olhal: ['Terminal olhal pré-isolado (anel, M4)', (P, K) => { const sh = new P.T.Shape(); sh.moveTo(-0.0013, 0.0085); sh.lineTo(-0.0013, 0.004); sh.absarc(0, 0, 0.0043, Math.PI / 2 + 0.31, Math.PI / 2 - 0.31 + 2 * Math.PI, false); sh.lineTo(0.0013, 0.0085); sh.lineTo(-0.0013, 0.0085); chapa(P, K, sh, [0, 0, 0.0021]); luva(P, K, 0xdc2626, 0.006); }],
    forquilha: ['Terminal forquilha/garfo pré-isolado (M4)', (P, K) => { const sh = new P.T.Shape(); [[-0.0034, -0.0052], [-0.0021, -0.0052], [-0.0021, 0]].forEach((q, n) => (n ? sh.lineTo(q[0], q[1]) : sh.moveTo(q[0], q[1]))); sh.absarc(0, 0, 0.0021, Math.PI, 0, true); [[0.0021, -0.0052], [0.0034, -0.0052], [0.0034, 0.0016], [0.0013, 0.0045], [0.0013, 0.0085], [-0.0013, 0.0085], [-0.0013, 0.0045], [-0.0034, 0.0016], [-0.0034, -0.0052]].forEach((q) => sh.lineTo(q[0], q[1])); chapa(P, K, sh); luva(P, K, 0x2563eb, 0.006); }],
    pino: ['Terminal pino pré-isolado', (P, K) => { P.cil(0.00095, 0.00095, 0.0125, 0, 0.0027, -0.0045, K.metal(0xd9b44a, 0.3), { seg: 10, rx: Math.PI / 2 }); luva(P, K, 0xdc2626, 0); }],
    faston: ['Terminal faston fêmea 6,3 mm (isolado)', (P, K) => { const m = K.metal(0xd9b44a, 0.3); P.caixa(0.0068, 0.0006, 0.0078, 0, 0.0016, -0.0045, m, { semArred: true }); [-1, 1].forEach((q) => { P.cilDeitado(0.0011, 0.0078, 'z', q * 0.0029, 0.0027, -0.0045, m, { seg: 10 }); P.caixa(0.0018, 0.0005, 0.0078, q * 0.0018, 0.0036, -0.0045, m, { semArred: true }); }); P.caixa(0.003, 0.0008, 0.004, 0, 0.0022, 0.001, m, { semArred: true }); luva(P, K, 0x2563eb, 0.001, 1.2); }],
    ponteira: ['Ponteira tubular (ilhós) 1,0 mm²', (P, K) => { P.torno([[0.0006, 0], [0.0009, 0], [0.0009, 0.0085], [0.0006, 0.0085], [0.0006, 0]], 0, 0.002, -0.0095, K.metal(0xc0c4c8, 0.3), { rx: Math.PI / 2, seg: 12 }); P.torno([[0.0009, 0], [0.0012, 0], [0.0014, 0.003], [0.002, 0.006], [0.0017, 0.006], [0.0009, 0]], 0, 0.002, -0.0012, K.plastico(0xdc2626, 0.5), { rx: Math.PI / 2, seg: 14 }); }],
    banana: ['Borne banana 4 mm (painel)', (P, K) => { const met = K.metal(0xd9b44a, 0.3), pl = K.plastico(0xdc2626, 0.4); P.torno([[0.002, 0.018], [0.0056, 0.018], [0.0056, 0.0105], [0.0066, 0.0095], [0.0066, 0.008], [0.002, 0.008]], 0, 0, 0, pl, { seg: 18 }); P.cil(0.0021, 0.0021, 0.006, 0, 0.0108, 0, met, { seg: 12 }); P.cil(0.002, 0.002, 0.009, 0, 0.0045, 0, met, { seg: 12 }); P.cil(0.0045, 0.0045, 0.0022, 0, 0.0052, 0, met, { seg: 6 }); }],
    jacare: ['Garra jacaré isolada', (P, K) => { const T = P.T, m = K.metal(0xc0c4c8, 0.3), mand = (d) => { const sh = new T.Shape(); sh.moveTo(-0.021, 0.0009); for (let n = 0; n < 5; n++) { sh.lineTo(-0.0205 + n * 0.0018, 0.0003); sh.lineTo(-0.0193 + n * 0.0018, 0.0011); } sh.lineTo(-0.004, 0.0014); sh.lineTo(0.012, 0.0036); sh.lineTo(0.012, 0.0044); sh.lineTo(-0.003, 0.0034); sh.lineTo(-0.012, 0.0036); sh.lineTo(-0.0195, 0.0022); sh.lineTo(-0.021, 0.0009); const g = new T.ExtrudeGeometry(sh, { depth: 0.0056, bevelEnabled: false }); g.translate(0, 0, -0.0028); if (d < 0) g.rotateX(Math.PI); return g; };
      P.add(mand(1), m, 0, 0.0046, 0); P.add(mand(-1), m, 0, 0.0046, 0); P.cilDeitado(0.0013, 0.0066, 'z', -0.002, 0.0046, 0, m, { seg: 10 });   /* mandíbulas com dentes e o pino da mola */
      P.torno([[0.0012, 0.0265], [0.0018, 0.0265], [0.0026, 0.02], [0.0046, 0.013], [0.0046, 0.003], [0.0041, 0.003], [0.0041, 0.0125]], 0, 0.0046, 0, K.plastico(0x111111, 0.5), { rz: -Math.PI / 2, seg: 14 }); P.cilDeitado(0.0011, 0.014, 'x', 0.032, 0.0046, 0, K.plastico(0x18181b, 0.6), { seg: 8 }); }],
    dupont: ['Terminal Dupont (crimpado, fêmea 2,54 mm)', (P, K) => { const m = K.metal(0xd9b44a, 0.3); P.caixa(0.0025, 0.0025, 0.014, 0, 0.00125, 0, K.plastico(0x111111, 0.5), { semArred: true }); P.caixa(0.0013, 0.0013, 0.0001, 0, 0.00125, -0.00705, m, { semArred: true }); P.caixa(0.0011, 0.0001, 0.0035, 0, 0.00255, -0.001, m, { semArred: true }); P.cilDeitado(0.00075, 0.014, 'z', 0, 0.00125, 0.0135, K.plastico(0xdc2626, 0.55), { seg: 8 }); }],   /* boca do contato, janela da trava e o fio */
  };

  /* ═════════════════════════════ registro ═════════════════════════════ */
  function registrar(n) {
    const CC = window.CatalogoCasa, OD = window.ObjDet; if (!CC || !CC.reg || !OD) { if (n < 200) setTimeout(() => registrar(n + 1), 250); return; } if (OD.REG[TIPO]) return;
    const dims = (c) => { const [x0, y0, x1, y1] = limites(c); return { w: Math.max(0.02, (x1 - x0) * MM), d: Math.max(0.02, (y1 - y0) * MM) }; };
    const mods = {}; [['exemplo8', '8 relés 5 V + 8 LEDs + placa de 8 botões (8 jumpers entre as placas)'], ['exemplo8_12', 'O mesmo com relés de 12 V'], ['vazia', 'Placa vazia + fonte'], ['cadeia2000', 'Cadeia de 2000 relés (teste de desempenho)']].forEach(([k, r]) => { const d = dims(MODELOS_PAD[k]()); mods[k] = { rotulo: r, w: d.w, d: d.d, h: 0.05, semProto353: true, build }; });
    CC.reg(TIPO, { rotulo: 'Bancada de eletrônica (relés, LEDs, botões, bornes, barras de pinos, fios — simulada)', icone: '🔁', cat: 'eletronica', semEmpilhar: false, semProto353: true, modelos: mods,
      painelExtra: (o) => { const c = circDe(o); return '<div class="map-panel-section" id="bc368"><div class="map-panel-section-title">🔁 Bancada de eletrônica</div><div style="font-size:11px;opacity:.8">' + c.comps.filter((x) => x.t === 'rele').length + ' relés, ' + c.comps.filter((x) => x.t === 'led').length + ' LEDs, ' + c.comps.filter((x) => x.t === 'bot').length + ' botões, ' + c.fios.length + ' ligações · modo ' + (c.modo === 'eletrico' ? 'elétrico' : 'lógico') + '. No 3D: E aperta o botão mirado.</div><button type="button" class="btn sm" data-bc368="abrir" style="margin-top:4px">🔁 Abrir a bancada (montar, ligar, simular)…</button></div>'; },
      wireExtra: (pn, o, ctx, salvar) => { const b = pn.querySelector('[data-bc368="abrir"]'); if (b) b.addEventListener('click', () => abrir(o, (p) => { salvar(p); const s = SIMS.get(o.id); if (s) { s.obj = o; s.invalidar(); } })); } });
    CC.reg('rele368', { rotulo: 'Relé (5/12/24 V, sinal DPDT, automotivo, estado sólido)', icone: '🔁', cat: 'eletronica', mao: true, nomeMao: 'o relé', modelos: Object.fromEntries(Object.keys(RELES).map((k) => { const R = RELES[k]; return [k, { rotulo: R.rot, w: R.corpo[0] * MM, d: R.corpo[1] * MM, h: R.corpo[2] * MM, build: buildAvulso(() => ({ t: 'rele', m: k })) }]; })) });
    CC.reg('terminal368', { rotulo: 'Terminal / borne (KF301, mola, alavanca, olhal, forquilha, pino, faston, ponteira, banana, jacaré, Dupont)', icone: '🔩', cat: 'eletronica', mao: true, nomeMao: 'o terminal', modelos: Object.fromEntries(Object.entries(TERMINAIS).map(([k, [r, f]]) => [k, { rotulo: r, w: 0.02, d: 0.02, h: 0.012, build: (P, ctx) => f(P, ctx.K) }])) });
    CC.reg('barra-pinos368', { rotulo: 'Barra de pinos (macho/fêmea, reta/90°, macho-macho, macho-fêmea)', icone: '⋮', cat: 'eletronica', mao: true, nomeMao: 'a barra de pinos', modelos: Object.fromEntries(Object.keys(PINOS).map((k) => [k, { rotulo: PINOS[k], w: 0.0203, d: 0.0025, h: 0.0085, build: buildAvulso((o) => ({ t: 'pinos', m: k, v: Math.max(1, Math.min(40, +(o && o.nPinos368) || 8)) })) }])),
      painelExtra: (o) => '<div class="map-panel-section" id="bp368"><div class="map-panel-section-title">⋮ Barra de pinos</div><label class="map-panel-field"><span>Número de pinos</span><input type="number" min="1" max="40" data-bp368 value="' + (+o.nPinos368 || 8) + '"></label><div style="font-size:11px;opacity:.75">Na Bancada de eletrônica a barra é soldada na placa, recebe jumpers e a fêmea encaixa na macho.</div></div>', wireExtra: (pn, o, ctx, s) => { const i = pn.querySelector('[data-bp368]'); if (i) i.addEventListener('change', () => s({ nPinos368: Math.max(1, Math.min(40, Math.round(+i.value) || 8)) })); } });
    CC.reg('cabo368', { rotulo: 'Cabo / jumper de eletrônica (Dupont, fio, banana-jacaré)', icone: '〰', cat: 'eletronica', mao: true, nomeMao: 'o cabo', modelos: { jumper_mm: { rotulo: 'Jumper Dupont macho-macho 10 cm', w: 0.12, d: 0.02, h: 0.006, build: buildCabo }, jumper_mf: { rotulo: 'Jumper Dupont macho-fêmea 10 cm', w: 0.12, d: 0.02, h: 0.006, build: buildCabo }, jumper_ff: { rotulo: 'Jumper Dupont fêmea-fêmea 20 cm', w: 0.22, d: 0.03, h: 0.006, build: buildCabo }, fio_flex: { rotulo: 'Fio flexível 0,5 mm² (pontas estanhadas)', w: 0.22, d: 0.03, h: 0.005, build: buildCabo }, banana_jacare: { rotulo: 'Cabo banana–jacaré 50 cm', w: 0.5, d: 0.06, h: 0.008, build: buildCabo } } });
    /* E na bancada: aperta o botão mirado ou abre o editor */
    (function inter(k) { const I = window.Interacao; if (!I || !I.registrar) { if (k < 120) setTimeout(() => inter(k + 1), 500); return; }
      I.registrar({ id: 'bancada368', prioridade: 34, alvo(m) {
        if (!m.obj || m.obj.tipo !== TIPO || !m.raiz || !m.ponto) return null; const circ = circDe(m.obj), loc = m.raiz.worldToLocal(m.ponto.clone()), [x0, y0, x1, y1] = limites(circ), wx = loc.x / MM + (x0 + x1) / 2, wy = loc.z / MM + (y0 + y1) / 2;
        let best = null, bd = 9; circ.comps.forEach((c) => { if (c.t !== 'bot') return; const b = corpoGlobal(circ, c), d = Math.hypot((b[0] + b[2]) / 2 - wx, (b[1] + b[3]) / 2 - wy); if (d < bd) { bd = d; best = c; } });
        const sim = simDe(m.obj);
        if (best) return { rotulo: (best.m === 'chave' ? 'virar a chave ' : 'apertar o botão ') + (best.nome || best.id), executar: () => { if (best.m === 'chave') sim.apertar(best.id, true); else { sim.apertar(best.id, true); setTimeout(() => sim.apertar(best.id, false), 400); } } };
        return { rotulo: 'abrir a bancada de eletrônica', executar: () => abrir(m.obj, (p) => { try { const CCs = window.CatalogoCasa; if (CCs && CCs.gravarObj) CCs.gravarObj(m.obj, p); else Object.assign(m.obj, p); } catch (e) { Object.assign(m.obj, p); } sim.invalidar(); }) };
      } }); })(0);
  }
  registrar(0);
  window.Bancada368 = { RELES, LEDS, PINOS, BORNES, TERMINAIS, abrir, simDe, Sim, compilar, exemplo8, exemploCadeia, circDe, pinosGlobais, corpoGlobal, montar, Som, Agenda, Editor };
})();
