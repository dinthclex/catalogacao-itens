/* =====================================================================================================================
 * js/eletronica/circuito-core.js — [280ª rodada, 23/10/2026] NÚCLEO DO CIRCUITO (window.CircuitoCore) — compartilhado pelos 4 modos
 * (Protoboard, Esquemático, PCB e PCB 3D) e pelo 3D do cenário.
 *
 * Pedido: "Protoboard [...] deve ter toda uma sistemática de colocação e retirada dos componentes, um modo de funcionamento à parte" e
 * "os componentes eletrônicos devem poder ser ligados na matriz de contatos funcionalmente". Referência anexada (prompt-IA.txt): gerenciador
 * de footprints com validação, fios flexíveis/rígidos, núcleo único para esquemático/protoboard/PCB/3D.
 *
 *   • MATRIZ DE CONTATOS: modelos 830, 400 e 170 pontos (passo 2,54 mm). Grade unificada (coluna c, linha r): r = 0..4 → a..e, 7..11 → f..j
 *     (canal central de 7,62 mm entre e/f, onde o CI DIP se encaixa), −3/−2 → trilhos de cima (− e +), 13/14 → trilhos de baixo (+ e −).
 *     Cada coluna a–e é um nó; f–j outro; cada trilho é um nó contínuo. Furos dos trilhos em grupos de 5.
 *   • BIBLIOTECA de componentes com pinos, footprint (deslocamentos em furos, giro 0/90/180/270), modelo elétrico e símbolo de esquemático:
 *     resistor (código de cores), capacitor cerâmico/poliéster/eletrolítico (polarizado), indutor, diodo 1N4007, LED (5 cores, Vf e Imáx),
 *     transistores NPN BC548 / PNP BC558 (Ebers-Moll), CI 555 (comportamental: comparadores 1/3 e 2/3 Vcc, flip-flop, descarga), CI 74HC00
 *     (4 NAND), regulador 7805, botão tátil, chave HH, potenciômetro, relé 5 V (bobina + COM/NA/NF), motor CC, servo SG90, bateria 9 V,
 *     buzzer, jumpers.
 *   • VALIDAÇÃO de colocação: todos os pinos em furos existentes e livres; CI DIP obrigatoriamente atravessando o canal (pinos em e/f).
 *   • SIMULADOR: análise nodal modificada (MNA) com Newton-Raphson para os não lineares (diodo/LED/BJT, com limitação de passo) e
 *     transitório por Euler implícito (capacitor/indutor como modelos companheiros) — o 555 astável pisca LED de verdade.
 *     Resultados: tensão por nó, corrente/potência por componente, brilho dos LEDs, avisos (LED/resistor queimando, curto na fonte).
 *   • [281ª] VÁRIAS PROTOBOARDS no mesmo circuito (circ.placas = [{ id, placa, x, y }] em mm; componente com k.pb; ponta de fio com p.pb):
 *     cada placa tem os próprios nós (prefixo do id da placa) e os fios podem ligar furos de placas diferentes; várias FONTES (circ.fontes —
 *     a 1ª define o terra); mesclar(objs) junta as protoboards do cenário ligadas entre si num circuito só (e separar() devolve a cada uma).
 *     Netlist em CACHE por assinatura (o transitório não refaz a lista de nós a cada passo) e matriz reaproveitada entre as iterações.
 *   • [281ª] Transistores de GERMÂNIO (AC127 NPN, AC128 PNP: Vbe ≈ 0,2–0,3 V, β ≈ 90, fuga maior) além dos de silício; ENTRADAS LÓGICAS com
 *     os limiares do CMOS (VIL = 0,3·Vcc, VIH = 0,7·Vcc): entre os dois o nível é INDEFINIDO e entrada FLUTUANTE (sem caminho em CC até a
 *     fonte/terra — ex.: só um botão aberto) gera aviso pedindo resistor de PULL-UP ou PULL-DOWN; a porta mantém o último estado nesses casos.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const PASSO = 2.54;   /* mm */

  // ═════════════════════════════════════ MATRIZ DE CONTATOS ═════════════════════════════════════
  const PLACAS = {
    p830: { rot: 'Protoboard 830 pontos (165 × 55 mm)', cols: 63, trilhos: true, w: 165.1, h: 54.6 },
    p400: { rot: 'Protoboard 400 pontos (83 × 55 mm)', cols: 30, trilhos: true, w: 83.0, h: 54.6 },
    p170: { rot: 'Mini protoboard 170 pontos (46 × 35 mm)', cols: 17, trilhos: false, w: 46.0, h: 35.0 },
  };
  const LETRAS = 'abcdefghij';
  const linhaRotulo = (r) => (r >= 0 && r <= 4 ? LETRAS[r] : r >= 7 && r <= 11 ? LETRAS[r - 2] : r === -3 ? '−(cima)' : r === -2 ? '+(cima)' : r === 13 ? '+(baixo)' : r === 14 ? '−(baixo)' : '?');
  function existeFuro(pl, c, r) {
    const P = PLACAS[pl] || PLACAS.p830; if (c < 1 || c > P.cols) return false;
    if ((r >= 0 && r <= 4) || (r >= 7 && r <= 11)) return true;
    if (!P.trilhos) return false;
    if (r === -3 || r === -2 || r === 13 || r === 14) return ((c - 1) % 6) !== 5 && c >= 2 && c <= P.cols - 1;   /* grupos de 5 */
    return false;
  }
  function noDoFuro(c, r) { if (r >= 0 && r <= 4) return 'A' + c; if (r >= 7 && r <= 11) return 'B' + c; return ({ '-3': 'TN', '-2': 'TP', 13: 'BP', 14: 'BN' })[r] || null; }
  /* [281ª] várias placas: lista normalizada (dados antigos = 1 placa 'P1' na origem) */
  function placasDe(circ) { if (circ && Array.isArray(circ.placas) && circ.placas.length) return circ.placas; return [{ id: 'P1', placa: (circ && circ.placa) || 'p830', x: 0, y: 0 }]; }
  function placaPorId(circ, id) { const L = placasDe(circ); return L.find((p) => p.id === id) || L[0]; }
  const pbDe = (circ, x) => (x && x.pb) || placasDe(circ)[0].id;
  /** nó elétrico de um furo de uma placa ('P1:A10') */
  function noDe(pb, c, r) { const n = noDoFuro(c, r); return n ? pb + ':' + n : null; }
  /** fontes de bancada: circ.fontes (várias) ou circ.fonte (uma, id 'F') */
  function fontesDe(circ) { if (circ && Array.isArray(circ.fontes) && circ.fontes.length) return circ.fontes; return [Object.assign({ id: 'F', v: 5, ilim: 1, ligada: true }, (circ && circ.fonte) || {}, { id: 'F' })]; }
  const termNo = (p, circ) => { const f = p.fonte || fontesDe(circ)[0].id; return p.term + (f === 'F' ? '' : '#' + f); };
  /** posição do furo em mm (origem no canto superior esquerdo da placa; y para baixo) */
  function posFuro(pl, c, r) { const P = PLACAS[pl] || PLACAS.p830, y0 = P.trilhos ? 13.0 : 6.0; return { x: (P.w - (P.cols - 1) * PASSO) / 2 + (c - 1) * PASSO, y: y0 + r * PASSO }; }
  function furos(pl) { const P = PLACAS[pl] || PLACAS.p830, out = []; for (let c = 1; c <= P.cols; c++) for (let r = -3; r <= 14; r++) if (existeFuro(pl, c, r)) out.push([c, r]); return out; }

  // ═════════════════════════════════════ BIBLIOTECA ═════════════════════════════════════
  /* footprint: lista de [dc, dr] (giro 0); vao: o 1º/último pino podem afastar (resistor "deitado" de 3 a 10 furos) */
  const COR_RES = ['#111111', '#7a4a1a', '#d32f2f', '#f57c00', '#fbc02d', '#2e7d32', '#1565c0', '#7b1fa2', '#9e9e9e', '#fafafa'];
  const LEDS = { vermelho: { vf: 1.9, cor: '#ff2a2a', n: 1.9 }, verde: { vf: 2.1, cor: '#28e05a', n: 2.0 }, amarelo: { vf: 2.0, cor: '#ffd21f', n: 1.95 }, azul: { vf: 3.0, cor: '#2a8bff', n: 2.6 }, branco: { vf: 3.1, cor: '#f4f7ff', n: 2.7 } };
  const LIB = {
    resistor: { rot: 'Resistor ¼ W', pinos: ['1', '2'], fp: (v) => [[0, 0], [v || 4, 0]], vao: [2, 10], valor: 1000, un: 'Ω', sim: 'R', sym: 'R' },
    pot: { rot: 'Potenciômetro 10 kΩ (linear)', pinos: ['1', 'cursor', '3'], fp: () => [[0, 0], [2, 0], [4, 0]], valor: 10000, un: 'Ω', pos: 0.5, sim: 'POT', sym: 'POT' },
    cap_ceramico: { rot: 'Capacitor cerâmico', pinos: ['1', '2'], fp: () => [[0, 0], [2, 0]], valor: 100e-9, un: 'F', sim: 'C', sym: 'C' },
    cap_poliester: { rot: 'Capacitor de poliéster', pinos: ['1', '2'], fp: () => [[0, 0], [2, 0]], valor: 470e-9, un: 'F', sim: 'C', sym: 'C' },
    cap_eletrolitico: { rot: 'Capacitor eletrolítico (polarizado)', pinos: ['+', '−'], fp: () => [[0, 0], [1, 0]], valor: 10e-6, un: 'F', sim: 'C', polar: true, vmax: 25, sym: 'CE' },
    indutor: { rot: 'Indutor (choque axial)', pinos: ['1', '2'], fp: (v) => [[0, 0], [v || 4, 0]], vao: [3, 8], valor: 100e-6, un: 'H', sim: 'L', sym: 'L' },
    diodo: { rot: 'Diodo retificador 1N4007', pinos: ['A', 'K'], fp: (v) => [[0, 0], [v || 4, 0]], vao: [3, 8], sim: 'D', is: 1e-9, n: 1.8, sym: 'D' },
    led: { rot: 'LED 5 mm', pinos: ['A', 'K'], fp: () => [[0, 0], [1, 0]], cor: 'vermelho', sim: 'LED', imax: 0.03, sym: 'LED' },
    npn: { rot: 'Transistor NPN BC548 (TO-92: C B E)', pinos: ['C', 'B', 'E'], fp: () => [[0, 0], [1, 0], [2, 0]], sim: 'NPN', beta: 200, sym: 'NPN' },
    pnp: { rot: 'Transistor PNP BC558 (TO-92: C B E)', pinos: ['C', 'B', 'E'], fp: () => [[0, 0], [1, 0], [2, 0]], sim: 'PNP', beta: 200, sym: 'PNP' },
    /* [281ª] germânio: corrente de saturação muito maior (Vbe ≈ 0,25 V a 1 mA) e β menor */
    npn_ge: { rot: 'Transistor NPN germânio AC127 (C B E)', pinos: ['C', 'B', 'E'], fp: () => [[0, 0], [1, 0], [2, 0]], sim: 'NPN', beta: 90, is: 2e-7, ge: true, sym: 'NPN' },
    pnp_ge: { rot: 'Transistor PNP germânio AC128 (C B E)', pinos: ['C', 'B', 'E'], fp: () => [[0, 0], [1, 0], [2, 0]], sim: 'PNP', beta: 90, is: 2e-7, ge: true, sym: 'PNP' },
    diodo_ge: { rot: 'Diodo de germânio 1N60 (Vf ≈ 0,3 V)', pinos: ['A', 'K'], fp: (v) => [[0, 0], [v || 4, 0]], vao: [3, 8], sim: 'D', is: 2e-7, n: 1.3, sym: 'D' },
    ci555: { rot: 'CI 555 (temporizador, DIP-8)', pinos: ['GND', 'TRIG', 'OUT', 'RESET', 'CTRL', 'THR', 'DIS', 'VCC'], fp: () => [[0, 0], [1, 0], [2, 0], [3, 0], [3, -3], [2, -3], [1, -3], [0, -3]], dip: true, sim: '555', sym: 'IC' },
    ci7400: { rot: 'CI 74HC00 (4 portas NAND, DIP-14)', pinos: ['1A', '1B', '1Y', '2A', '2B', '2Y', 'GND', '3Y', '3A', '3B', '4Y', '4A', '4B', 'VCC'], fp: () => { const p = []; for (let i = 0; i < 7; i++) p.push([i, 0]); for (let i = 6; i >= 0; i--) p.push([i, -3]); return p; }, dip: true, sim: 'NAND4', sym: 'IC' },
    reg7805: { rot: 'Regulador de tensão 7805 (TO-220: E T S)', pinos: ['IN', 'GND', 'OUT'], fp: () => [[0, 0], [1, 0], [2, 0]], sim: 'REG', vout: 5, sym: 'REG' },
    botao: { rot: 'Botão tátil 6 × 6 mm (NA)', pinos: ['1', '2'], fp: () => [[0, 0], [2, 0]], sim: 'SW', na: true, sym: 'SW' },
    chave_hh: { rot: 'Chave HH (1 polo, 2 posições)', pinos: ['1', 'C', '2'], fp: () => [[0, 0], [1, 0], [2, 0]], sim: 'SPDT', sym: 'SPDT' },
    rele: { rot: 'Relé 5 V (SRD-05VDC: bobina, COM, NA, NF)', pinos: ['B1', 'B2', 'COM', 'NA', 'NF'], fp: () => [[0, 0], [0, 4], [3, 2], [6, 0], [6, 4]], sim: 'RELE', rbob: 70, sym: 'RELE' },
    motor: { rot: 'Motor CC 3–6 V', pinos: ['+', '−'], fp: () => [[0, 0], [2, 0]], sim: 'R', valorFixo: 12, sym: 'M' },
    buzzer: { rot: 'Buzzer ativo 5 V', pinos: ['+', '−'], fp: () => [[0, 0], [3, 0]], sim: 'R', valorFixo: 200, sym: 'BZ' },
    servo: { rot: 'Servo SG90 (GND, V+, sinal)', pinos: ['GND', 'V+', 'SIN'], fp: () => [[0, 0], [1, 0], [2, 0]], sim: 'SERVO', sym: 'SERVO' },
    bateria9v: { rot: 'Bateria 9 V (clipe com fios)', pinos: ['+', '−'], fp: () => [[0, 0], [1, 0]], sim: 'V', valor: 9, sym: 'BAT' },
  };
  function codigoCores(ohm) { let v = Math.max(1, ohm), e = 0; while (v >= 100) { v /= 10; e++; } const d = Math.round(v); const d1 = Math.floor(d / 10), d2 = d % 10; return [d1, d2, e].map((i) => COR_RES[Math.min(9, i)]); }
  function fmt(v, un) { const a = Math.abs(v); const P = [[1e9, 'G'], [1e6, 'M'], [1e3, 'k'], [1, ''], [1e-3, 'm'], [1e-6, 'µ'], [1e-9, 'n'], [1e-12, 'p']]; for (const [k, s] of P) if (a >= k * 0.9995 || k === 1e-12) return (Math.round(v / k * 100) / 100).toString().replace('.', ',') + ' ' + s + un; return v + un; }
  /** pinos (furos) ocupados por um componente posto: { tipo, c, r, rot (0..3), vao } */
  function pinosDe(comp) {
    const L = LIB[comp.tipo]; if (!L) return []; const fp = L.fp(comp.vao), rot = (comp.rot || 0) & 3;
    return fp.map(([dc, dr]) => { let x = dc, y = dr; for (let i = 0; i < rot; i++) { const t = x; x = -y; y = t; } return [comp.c + x, comp.r + y]; });
  }
  /** validação: { ok, motivo, pinos } */
  function validar(circ, comp, ignorarId) {
    const pb = pbDe(circ, comp), pl = placaPorId(circ, pb).placa || 'p830', pins = pinosDe(comp), ocup = ocupados(circ, ignorarId);
    for (const [c, r] of pins) { if (!existeFuro(pl, c, r)) return { ok: false, motivo: 'pino fora de um furo', pinos: pins }; const ch = pb + ':' + c + ',' + r; if (ocup[ch]) return { ok: false, motivo: 'furo ocupado (' + ocup[ch] + ')', pinos: pins }; }
    const L = LIB[comp.tipo]; if (L && L.dip) { const rs = new Set(pins.map((p) => p[1])); if (!(rs.has(4) && rs.has(7)) || rs.size !== 2) return { ok: false, motivo: 'o CI DIP tem de atravessar o canal central (pinos nas linhas e e f)', pinos: pins }; }
    const nos = new Set(pins.map(([c, r]) => noDoFuro(c, r))); if (pins.length > 1 && nos.size === 1 && L && L.sim !== 'V') return { ok: true, aviso: 'todos os pinos no mesmo nó (componente em curto)', pinos: pins };
    return { ok: true, pinos: pins };
  }
  /** furos ocupados: chave 'pb:c,r' (e 'c,r' para a 1ª placa — compatível com o código antigo) */
  function ocupados(circ, ignorarId) { const o = {}, p0 = placasDe(circ)[0].id, marca = (pb, c, r, v) => { o[pb + ':' + c + ',' + r] = v; if (pb === p0) o[c + ',' + r] = v; };
    (circ.comps || []).forEach((k) => { if (k.id === ignorarId) return; const pb = pbDe(circ, k); pinosDe(k).forEach(([c, r]) => marca(pb, c, r, (LIB[k.tipo] || {}).rot || k.tipo)); });
    (circ.fios || []).forEach((f) => { if (f.id === ignorarId) return; [f.a, f.b].forEach((p) => { if (p && p.c != null && !p.ext) marca(pbDe(circ, p), p.c, p.r, 'fio'); }); }); return o; }

  // ═════════════════════════════════════ NETLIST ═════════════════════════════════════
  /** une nós ligados por fios (union-find) → mapa furo/nó → índice de nó elétrico; terminais da fonte: 'F+' e 'F-' */
  function netlist(circ) {
    const pai = {}, ach = (x) => { if (pai[x] == null) pai[x] = x; while (pai[x] !== x) { pai[x] = pai[pai[x]]; x = pai[x]; } return x; }, une = (a, b) => { a = ach(a); b = ach(b); if (a !== b) pai[a] = b; };
    const p0 = placasDe(circ)[0].id, FS = fontesDe(circ);
    const noP = (p) => (p.term ? termNo(p, circ) : p.ext ? null : noDe(pbDe(circ, p), p.c, p.r));   /* [281ª] nós por placa; fio para outra protoboard (ext) é resolvido em mesclar() */
    (circ.fios || []).forEach((f) => { const a = noP(f.a), b = noP(f.b); if (a && b) une(a, b); });
    FS.forEach((F) => { ach(termNo({ term: 'F+', fonte: F.id }, circ)); ach(termNo({ term: 'F-', fonte: F.id }, circ)); });
    const idx = {}; let n = 0; const raiz = (x) => ach(x);
    const terra = raiz(termNo({ term: 'F-', fonte: FS[0].id }, circ)); idx[terra] = 0;   /* nó 0 = negativo da 1ª fonte (terra) */
    /* nomes antigos ('A10', 'TP', 'F+') valem para a 1ª placa/fonte */
    const nome = (x) => (typeof x === 'string' && x.indexOf(':') < 0 && !/^F[+-]/.test(x) ? p0 + ':' + x : x);
    const no = (x) => { const r = raiz(nome(x)); if (idx[r] == null) idx[r] = ++n; return idx[r]; };
    const comps = (circ.comps || []).map((k) => { const pb = pbDe(circ, k); return { k, L: LIB[k.tipo], nos: pinosDe(k).map(([c, r]) => no(noDe(pb, c, r))) }; }).filter((x) => x.L);
    const fontes = FS.map((F) => ({ F, a: no(termNo({ term: 'F+', fonte: F.id }, circ)), b: no(termNo({ term: 'F-', fonte: F.id }, circ)) }));
    const fPos = fontes[0].a;
    return { comps, n: n + 1, fPos, no, raiz, fontes };
  }
  /** [281ª] assinatura barata do circuito (componentes, giros, fios, placas, fontes ligadas) — chave do cache da netlist */
  function assinatura(circ) {
    let s = (circ.comps || []).length + '|' + (circ.fios || []).length + '|';
    (circ.comps || []).forEach((k) => { s += k.id + k.tipo + (k.pb || '') + k.c + ',' + k.r + ',' + (k.rot || 0) + ',' + (k.vao || '') + ';'; });
    (circ.fios || []).forEach((f) => { const q = (p) => (p.term ? p.term + (p.fonte || '') : (p.pb || '') + p.c + ',' + p.r); s += q(f.a) + '>' + q(f.b) + ';'; });
    placasDe(circ).forEach((p) => { s += p.id + p.placa; }); fontesDe(circ).forEach((F) => { s += F.id + (F.ligada === false ? '0' : '1'); });
    return s;
  }
  function netCache(circ, estado) { const sg = assinatura(circ); if (estado && estado._net && estado._sig === sg) return estado._net; const n = netlist(circ); if (estado) { estado._net = n; estado._sig = sg; estado.x = null; } return n; }

  // ═════════════════════════════════════ SIMULADOR (MNA) ═════════════════════════════════════
  const VT = 0.025852;
  function resolver(A, b) {   /* eliminação de Gauss com pivotamento parcial (denso) */
    const n = b.length; for (let i = 0; i < n; i++) {
      let p = i, mx = Math.abs(A[i][i]); for (let r = i + 1; r < n; r++) if (Math.abs(A[r][i]) > mx) { mx = Math.abs(A[r][i]); p = r; }
      if (mx < 1e-18) { A[i][i] += 1e-12; } else if (p !== i) { const t = A[i]; A[i] = A[p]; A[p] = t; const tb = b[i]; b[i] = b[p]; b[p] = tb; }
      for (let r = i + 1; r < n; r++) { const f = A[r][i] / A[i][i]; if (!f) continue; for (let c = i; c < n; c++) A[r][c] -= f * A[i][c]; b[r] -= f * b[i]; }
    }
    const x = new Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = b[i]; for (let c = i + 1; c < n; c++) s -= A[i][c] * x[c]; x[i] = s / A[i][i]; } return x;
  }
  /** limitação de passo da junção (SPICE pnjlim) — nvt = n·Vt da junção */
  function limitarV(vNovo, vVelho, vcrit, nvt) { nvt = nvt || VT; if (vNovo > vcrit && Math.abs(vNovo - vVelho) > 2 * nvt) { if (vVelho > 0) { const arg = 1 + (vNovo - vVelho) / nvt; vNovo = arg > 0 ? vVelho + nvt * Math.log(arg) : vcrit; } else vNovo = nvt * Math.log(vNovo / nvt); } return vNovo; }
  /**
   * Simula: circ { placa, comps, fios, fonte: { v, ilim, ligada } }, estado (persistente entre passos: tensões dos capacitores, 555…), dt (s; 0 = DC).
   * → { v: [tensão por nó], comp: { id: { i, p, brilho, aviso } }, avisos: [], fonteI }
   */
  function simular(circ, estado, dt) {
    estado = estado || {}; const net = netCache(circ, estado), N = net.n;
    const vs = [];   /* fontes de tensão: { a, b, v, id, rs? } */
    net.fontes.forEach((fo, i) => { if (fo.F.ligada !== false) vs.push({ a: fo.a, b: fo.b, v: +fo.F.v || 0, id: i ? '_fonte#' + fo.F.id : '_fonte', ilim: fo.F.ilim }); });   /* [281ª] várias fontes */
    net.comps.forEach(({ k, L, nos }) => { if (L.sim === 'V') vs.push({ a: nos[0], b: nos[1], v: k.valor != null ? +k.valor : L.valor, id: k.id }); });
    /* 555, 74HC00 e 7805 entram como fontes controladas (decididas a cada iteração) */
    net.comps.forEach(({ k, L, nos }) => { if (L.sim === '555') vs.push({ a: nos[2], b: 0, v: 0, id: k.id + ':out', rs: 15 }); if (L.sim === 'NAND4') [2, 5, 7, 10].forEach((pi, g) => vs.push({ a: nos[pi], b: 0, v: 0, id: k.id + ':y' + g, rs: 40 })); if (L.sim === 'REG') vs.push({ a: nos[2], b: nos[1], v: 0, id: k.id + ':reg', rs: 0.2 }); });
    const M = N + vs.length; let x = new Array(M).fill(0); if (estado.x && estado.x.length === M) x = estado.x.slice();
    const V = (i) => (i > 0 ? x[i] : 0);
    const st = estado.c || (estado.c = {});
    const flut = nosFlutuantes(net, estado);   /* [281ª] nós sem caminho em CC até a fonte/terra (entradas lógicas "no ar") */
    let conv = false;
    for (let it = 0; it < 150; it++) {
      let mudouJ = false;   /* alguma junção ainda mudou (o x pode parecer parado com o diodo "aberto") */
      /* [281ª] matriz reaproveitada (zera em vez de alocar a cada iteração) */
      if (!estado._A || estado._A.length !== M) { estado._A = Array.from({ length: M }, () => new Float64Array(M)); estado._b = new Float64Array(M); }
      const A = estado._A, b = estado._b; for (let i = 0; i < M; i++) A[i].fill(0); b.fill(0);
      const G = (a, c, g) => { if (a > 0) A[a][a] += g; if (c > 0) A[c][c] += g; if (a > 0 && c > 0) { A[a][c] -= g; A[c][a] -= g; } };
      const I = (a, c, i) => { if (a > 0) b[a] -= i; if (c > 0) b[c] += i; };   /* corrente i saindo de a para c */
      for (let i = 1; i < N; i++) A[i][i] += 1e-9;   /* nós flutuantes */
      net.comps.forEach(({ k, L, nos }) => {
        const [a, c, d] = nos, s = st[k.id] || (st[k.id] = {});
        switch (L.sim) {
          case 'R': G(a, c, 1 / Math.max(0.01, L.valorFixo || +k.valor || L.valor)); break;
          case 'POT': { const R = +k.valor || L.valor, p = Math.max(0.001, Math.min(0.999, k.pos != null ? +k.pos : L.pos)); G(a, nos[1], 1 / (R * p)); G(nos[1], nos[2], 1 / (R * (1 - p))); break; }
          case 'C': { const C = +k.valor || L.valor; if (dt > 0) { const g = C / dt, v0 = s.v || 0; G(a, c, g); I(a, c, -g * v0); } else G(a, c, 1e-12); break; }
          case 'L': { const Lh = +k.valor || L.valor; if (dt > 0) { const g = dt / Lh, i0 = s.i || 0; G(a, c, g); I(a, c, i0); } else G(a, c, 1e3); break; }
          case 'D': case 'LED': { const pr = L.sim === 'LED' ? LEDS[k.cor || L.cor] || LEDS.vermelho : null, n = pr ? pr.n : L.n, Is = pr ? 0.02 / Math.exp(pr.vf / (n * VT)) : L.is, nVt = n * VT; if (k.queimado) break;
            let vd = V(a) - V(c); const vcrit = nVt * Math.log(nVt / (Math.SQRT2 * Is)), v0 = s.vd == null ? 0.6 : s.vd; vd = limitarV(vd, v0, vcrit, nVt); if (Math.abs(vd - v0) > 1e-6) mudouJ = true; s.vd = vd;
            const ex = Math.exp(Math.min(vd / nVt, 80)), id = Is * (ex - 1), gd = Is / nVt * ex + 1e-12; G(a, c, gd); I(a, c, id - gd * vd); break; }
          case 'NPN': case 'PNP': { const sg = L.sim === 'NPN' ? 1 : -1, C = nos[0], B = nos[1], E = nos[2], Is = L.is || 1e-14, bf = +k.beta || L.beta, br = L.ge ? 2 : 1;   /* [281ª] germânio: Is maior */
            let vbe = sg * (V(B) - V(E)), vbc = sg * (V(B) - V(C)); const vcrit = VT * Math.log(VT / (Math.SQRT2 * Is)); const be0 = s.vbe == null ? (L.ge ? 0.2 : 0.6) : s.vbe, bc0 = s.vbc == null ? -5 : s.vbc; vbe = limitarV(vbe, be0, vcrit); vbc = limitarV(vbc, bc0, vcrit); if (Math.abs(vbe - be0) > 1e-6 || Math.abs(vbc - bc0) > 1e-6) mudouJ = true; s.vbe = vbe; s.vbc = vbc;
            const ebe = Math.exp(Math.min(vbe / VT, 80)), ebc = Math.exp(Math.min(vbc / VT, 80)), ifw = Is * (ebe - 1), irv = Is * (ebc - 1), gf = Is / VT * ebe + 1e-12, gr = Is / VT * ebc + 1e-12;
            /* Ebers-Moll (transporte): Ic = If − Ir/αr… linearizado em torno de (vbe, vbc) */
            const ic = ifw - irv * (1 + 1 / br), ib = ifw / bf + irv / br;
            const dic_dvbe = gf, dic_dvbc = -gr * (1 + 1 / br), dib_dvbe = gf / bf, dib_dvbc = gr / br;
            /* correntes entrando no coletor e na base (sentido NPN; sg inverte para PNP) */
            /* corrente que SAI do nó para o terminal = sg·f(vbe, vbc), com vbe = sg·(VB − VE): linearizada, as derivadas em relação às tensões
               de nó não levam sg (sg² = 1); o termo independente leva. */
            const stamp = (no, f0, dbe, dbc) => { if (no <= 0) return; b[no] -= sg * (f0 - dbe * vbe - dbc * vbc); if (B > 0) A[no][B] += dbe + dbc; if (E > 0) A[no][E] -= dbe; if (C > 0) A[no][C] -= dbc; };
            stamp(C, ic, dic_dvbe, dic_dvbc); stamp(B, ib, dib_dvbe, dib_dvbc); stamp(E, -(ic + ib), -(dic_dvbe + dib_dvbe), -(dic_dvbc + dib_dvbc));
            if (L.ge) G(C, B, 1 / 2e6);   /* [281ª] fuga coletor–base do germânio (ICBO de alguns µA) */
            break; }
          case 'SW': G(a, c, k.fechado ? 1e3 : 1e-9); break;   /* botão NA: conduz só apertado */
          case 'SPDT': { const p = k.pos ? 1 : 0; G(nos[1], p ? nos[2] : nos[0], 1e3); G(nos[1], p ? nos[0] : nos[2], 1e-9); break; }
          case 'RELE': { G(nos[0], nos[1], 1 / L.rbob); const ib = Math.abs((V(nos[0]) - V(nos[1])) / L.rbob), lig = s.lig ? ib > 0.025 : ib > 0.045; s.lig = lig; G(nos[2], lig ? nos[3] : nos[4], 1e3); G(nos[2], lig ? nos[4] : nos[3], 1e-9); break; }
          case 'SERVO': G(nos[1], nos[0], 1 / 50); G(nos[2], nos[0], 1e-5); break;
          case '555': { G(nos[7], nos[0], 1 / 10000); G(nos[1], nos[0], 1e-7); G(nos[5], nos[0], 1e-7); G(nos[4], nos[0], 1 / 15000); G(nos[3], nos[0], 1e-6);
            const vcc = V(nos[7]) - V(nos[0]), vtr = V(nos[1]) - V(nos[0]), vth = V(nos[5]) - V(nos[0]), rst = V(nos[3]) - V(nos[0]); let q = s.q || 0;
            if (rst < 0.7 || vcc < 3) q = 0; else if (vtr < vcc / 3) q = 1; else if (vth > vcc * 2 / 3) q = 0; s.qNovo = q;
            G(nos[6], nos[0], q ? 1e-9 : 1 / 8); s.vcc = vcc; break; }
          case 'NAND4': { G(nos[13], nos[6], 1 / 20000); for (let g = 0; g < 4; g++) { const ia = [0, 3, 8, 11][g], ib = [1, 4, 9, 12][g]; G(nos[ia], nos[6], 1e-7); G(nos[ib], nos[6], 1e-7); } s.vcc = V(nos[13]) - V(nos[6]); break; }
          case 'REG': G(nos[0], nos[1], 1 / 2000); break;
          default: break;
        }
      });
      /* fontes de tensão (incl. controladas) */
      vs.forEach((f, j) => { const r = N + j; let v = f.v; const comp = f.id.split(':')[0], s = st[comp] || {};
        if (f.id.endsWith(':out')) v = (s.qNovo != null ? s.qNovo : s.q) ? Math.max(0, (s.vcc || 0) - 1.5) : 0.05;
        else if (f.id.includes(':y')) { const g = +f.id.slice(-1), kk = net.comps.find((q) => q.k.id === comp); if (kk) { const nn = kk.nos, vcc = s.vcc || 0;
          /* [281ª] limiares CMOS (HC): ≤ 0,3·Vcc = 0; ≥ 0,7·Vcc = 1; entre os dois ou flutuante = INDEFINIDO (mantém o último nível lido) */
          const le = (pino, q) => { const vi = V(nn[pino]) - V(nn[6]), mem = (s.ent = s.ent || {}); if (flut[nn[pino]]) return mem[q] || 0; if (vi <= 0.3 * vcc) mem[q] = 0; else if (vi >= 0.7 * vcc) mem[q] = 1; return mem[q] || 0; };
          const a1 = le([0, 3, 8, 11][g], 'a' + g), b1 = le([1, 4, 9, 12][g], 'b' + g); v = vcc > 2 && a1 && b1 ? V(nn[6]) : V(nn[6]) + Math.max(0, vcc); } }
        else if (f.id.endsWith(':reg')) { const kk = net.comps.find((q) => q.k.id === comp); if (kk) { const vin = V(kk.nos[0]) - V(kk.nos[1]); v = Math.max(0, Math.min(LIB.reg7805.vout, vin - 2)); } }
        if (f.a > 0) { A[f.a][r] += 1; A[r][f.a] += 1; } if (f.b > 0) { A[f.b][r] -= 1; A[r][f.b] -= 1; } A[r][r] -= f.rs || 0; b[r] += v; });
      const xn = resolver(A, b); let dmax = 0; for (let i = 0; i < M; i++) { const d = Math.abs(xn[i] - x[i]); if (i < N && d > dmax) dmax = d; } x = xn;
      net.comps.forEach(({ k, L }) => { if (L.sim === '555') { const s = st[k.id]; if (s && s.qNovo !== s.q) { s.q = s.qNovo; dmax = 1; } } });
      if (dmax < 1e-6 && it > 1 && !mudouJ) { conv = true; break; }
    }
    estado.x = x;
    /* resultados por componente + atualização dos estados dos reativos */
    const res = { v: x.slice(0, N), comp: {}, avisos: [], conv, net };
    net.comps.forEach(({ k, L, nos }) => {
      const [a, c] = nos, s = st[k.id] || {}, vab = V(a) - V(c), r = { v: vab };
      if (L.sim === 'R') { const R = L.valorFixo || +k.valor || L.valor; r.i = vab / R; r.p = vab * vab / R; if (r.p > 0.25 && !L.valorFixo) res.avisos.push('⚠ ' + (k.nome || 'Resistor') + ' dissipando ' + fmt(r.p, 'W') + ' (> ¼ W): vai queimar'); if (k.tipo === 'motor') r.giro = Math.min(1, Math.abs(r.i) / 0.25); if (k.tipo === 'buzzer') r.som = Math.abs(vab) > 2.5; }
      if (L.sim === 'C') { if (dt > 0) s.v = vab; r.i = 0; if (L.polar && vab < -0.5) res.avisos.push('⚠ Eletrolítico com polaridade invertida'); if (L.vmax && Math.abs(vab) > L.vmax) res.avisos.push('⚠ Capacitor acima da tensão máxima'); }
      if (L.sim === 'L') { const g = dt > 0 ? dt / (+k.valor || L.valor) : 0; if (dt > 0) s.i = (s.i || 0) + g * vab; r.i = s.i || 0; }
      if (L.sim === 'D' || L.sim === 'LED') { const pr = L.sim === 'LED' ? LEDS[k.cor || L.cor] || LEDS.vermelho : null, n = pr ? pr.n : L.n, Is = pr ? 0.02 / Math.exp(pr.vf / (n * VT)) : L.is; r.i = k.queimado ? 0 : Is * (Math.exp(Math.min(Math.min(vab, s.vd != null ? s.vd + 0.05 : vab) / (n * VT), 80)) - 1); r.p = r.i * vab;
        if (L.sim === 'LED') { r.brilho = Math.max(0, Math.min(1.3, r.i / 0.02)); if (r.i > (L.imax || 0.03) * 1.6) { r.queima = true; res.avisos.push('🔥 LED ' + (k.cor || '') + ' com ' + fmt(r.i, 'A') + ' — sem resistor limitador: queimou'); } } }
      if (L.sim === 'NPN' || L.sim === 'PNP') { r.vbe = V(nos[1]) - V(nos[2]); r.vce = V(nos[0]) - V(nos[2]); }
      if (L.sim === '555') { r.saida = s.q ? 1 : 0; }
      if (L.sim === 'NAND4') { const vcc = s.vcc || 0; r.entradas = {}; [[0, '1A'], [1, '1B'], [3, '2A'], [4, '2B'], [8, '3A'], [9, '3B'], [11, '4A'], [12, '4B']].forEach(([pi, nm]) => { const no = nos[pi], vi = V(no) - V(nos[6]);
        if (vcc < 2) return; if (flut[no]) { r.entradas[nm] = 'flutuante'; if (usado(net, no, k.id)) res.avisos.push('⚠ ' + k.id + ' entrada ' + nm + ' FLUTUANDO (sem ligação em CC): coloque um resistor de pull-down (ao GND) ou pull-up (ao +' + fmt(vcc, 'V') + '), ex.: 10 kΩ'); }
        else if (vi > 0.3 * vcc && vi < 0.7 * vcc) { r.entradas[nm] = 'indefinido'; res.avisos.push('⚠ ' + k.id + ' entrada ' + nm + ' em nível INDEFINIDO (' + fmt(vi, 'V') + ', entre ' + fmt(0.3 * vcc, 'V') + ' e ' + fmt(0.7 * vcc, 'V') + '): reveja o divisor/pull-up/pull-down'); }
        else r.entradas[nm] = vi >= 0.7 * vcc ? 1 : 0; }); }
      if (L.sim === 'RELE') { r.ligado = !!s.lig; }
      if (L.sim === 'SERVO') { r.ang = 90; }
      res.comp[k.id] = r;
    });
    res.fontesI = {};
    vs.forEach((f, j) => { if (f.id.indexOf('_fonte') !== 0) return; const I = -x[N + j], fid = f.id === '_fonte' ? net.fontes[0].F.id : f.id.split('#')[1]; res.fontesI[fid] = I; if (f.id === '_fonte') res.fonteI = I; const lim = f.ilim || 1; if (Math.abs(I) > lim) res.avisos.push('⛔ Fonte' + (f.id === '_fonte' ? '' : ' ' + fid) + ' em limitação de corrente (' + fmt(Math.abs(I), 'A') + ' > ' + fmt(lim, 'A') + ') — curto-circuito?'); });
    /* [281ª] queda de tensão em cada resistor (painel e esquemático) */
    net.comps.forEach(({ k, L }) => { const r = res.comp[k.id]; if (r && (L.sim === 'R' || L.sim === 'POT')) r.queda = Math.abs(r.v); });
    return res;
  }
  /** [281ª] nós FLUTUANTES: sem caminho em CC (resistor, diodo, junção, chave fechada, fonte, saída de CI…) até a fonte ou o terra. Os
   *  capacitores e as entradas CMOS não contam (alta impedância). Cache por estado (refeito quando a netlist ou uma chave muda). */
  function nosFlutuantes(net, estado) {
    const chaveSig = net.comps.filter(({ L }) => L.sim === 'SW' || L.sim === 'SPDT' || L.sim === 'RELE').map(({ k }) => (k.fechado ? 1 : 0) + '' + (k.pos || 0) + ((estado.c || {})[k.id] && estado.c[k.id].lig ? 1 : 0)).join('');
    if (estado._flut && estado._flutNet === net && estado._flutSig === chaveSig) return estado._flut;
    const adj = Array.from({ length: net.n }, () => []), liga = (a, b) => { if (a == null || b == null || a === b) return; adj[a].push(b); adj[b].push(a); };
    net.comps.forEach(({ k, L, nos }) => {
      switch (L.sim) {
        case 'R': case 'D': case 'LED': case 'L': case 'V': liga(nos[0], nos[1]); break;
        case 'POT': liga(nos[0], nos[1]); liga(nos[1], nos[2]); break;
        case 'NPN': case 'PNP': liga(nos[0], nos[1]); liga(nos[1], nos[2]); break;
        case 'SW': if (k.fechado) liga(nos[0], nos[1]); break;
        case 'SPDT': liga(nos[1], k.pos ? nos[2] : nos[0]); break;
        case 'RELE': { liga(nos[0], nos[1]); const s = (estado.c || {})[k.id] || {}; liga(nos[2], s.lig ? nos[3] : nos[4]); break; }
        case '555': [2, 6, 7, 4].forEach((i) => liga(nos[i], nos[0])); break;   /* saída, descarga, VCC e CTRL têm caminho interno */
        case 'NAND4': liga(nos[13], nos[6]); [2, 5, 7, 10].forEach((i) => liga(nos[i], nos[6])); break;
        case 'REG': liga(nos[0], nos[1]); liga(nos[2], nos[1]); break;
        case 'SERVO': liga(nos[1], nos[0]); break;
        default: break;
      }
    });
    net.fontes.forEach((f) => liga(f.a, f.b));
    const vis = new Uint8Array(net.n), fila = [0]; vis[0] = 1; net.fontes.forEach((f) => { [f.a, f.b].forEach((x) => { if (!vis[x]) { vis[x] = 1; fila.push(x); } }); });
    while (fila.length) { const a = fila.pop(); adj[a].forEach((b) => { if (!vis[b]) { vis[b] = 1; fila.push(b); } }); }
    const flut = {}; for (let i = 1; i < net.n; i++) if (!vis[i]) flut[i] = true;
    estado._flut = flut; estado._flutNet = net; estado._flutSig = chaveSig; return flut;
  }
  /** a entrada está ligada a algo além do próprio CI (fio ou componente)? Pino simplesmente vazio também flutua, mas o aviso é para o que foi ligado */
  function usado(net, no, idCI) { return net.comps.some(({ k, nos }) => k.id !== idCI && nos.indexOf(no) >= 0); }
  /** avança o transitório por t segundos em passos de dt (padrão 0,5 ms); devolve o último resultado */
  function avancar(circ, estado, t, dtp) { const dt = dtp || 5e-4; let r = null; const n = Math.max(1, Math.min(400, Math.round(t / dt))); for (let i = 0; i < n; i++) r = simular(circ, estado, dt); return r; }
  /** medida do multímetro entre dois pontos (furos ou terminais) */
  function medir(circ, res, pA, pB) { const net = res.net, nm = (p) => (p.term ? termNo(p, circ) : noDe(pbDe(circ, p), p.c, p.r)), nA = net.no(nm(pA)), nB = net.no(nm(pB)); const v = (i) => (i > 0 && i < res.v.length ? res.v[i] : 0); return v(nA) - v(nB); }   /* [281ª] várias placas/fontes */

  // ═════════════════════════════════════ circuito de exemplo ═════════════════════════════════════
  const EXEMPLOS = {
    /* [281ª] botão com resistor de PULL-DOWN de 10 kΩ numa entrada do 74HC00 (a outra entrada no +5 V): o LED na saída apaga ao apertar */
    pulldown: { rot: 'Botão com pull-down (10 kΩ) numa porta NAND 74HC00 + LED (apaga ao apertar)', placa: 'p830', fonte: { v: 5, ilim: 0.5, ligada: true },
      comps: [{ id: 'U1', tipo: 'ci7400', c: 20, r: 7, rot: 0 }, { id: 'S1', tipo: 'botao', c: 15, r: 8, rot: 0 }, { id: 'R1', tipo: 'resistor', c: 17, r: 11, rot: 1, vao: 3, valor: 10000 }, { id: 'R2', tipo: 'resistor', c: 22, r: 10, rot: 0, vao: 6, valor: 330 }, { id: 'D1', tipo: 'led', c: 28, r: 11, rot: 0, cor: 'vermelho' }],
      fios: [{ id: 'f1', a: { term: 'F+' }, b: { c: 2, r: -2 }, cor: '#d32f2f', flex: true }, { id: 'f2', a: { term: 'F-' }, b: { c: 2, r: 14 }, cor: '#111111', flex: true },
        { id: 'w1', a: { c: 20, r: 0 }, b: { c: 20, r: -2 }, cor: '#d32f2f' }, { id: 'w2', a: { c: 26, r: 11 }, b: { c: 26, r: 14 }, cor: '#111111' },
        { id: 'w3', a: { c: 15, r: 11 }, b: { c: 15, r: -2 }, cor: '#d32f2f', flex: true }, { id: 'w4', a: { c: 17, r: 9 }, b: { c: 20, r: 9 }, cor: '#f57c00' },
        { id: 'w5', a: { c: 21, r: 11 }, b: { c: 21, r: -2 }, cor: '#d32f2f', flex: true }, { id: 'w6', a: { c: 29, r: 9 }, b: { c: 29, r: 14 }, cor: '#111111' }] },
    led: { rot: 'LED com resistor de 330 Ω (5 V)', placa: 'p830', fonte: { v: 5, ilim: 0.5, ligada: true }, comps: [{ id: 'R1', tipo: 'resistor', c: 10, r: 2, rot: 0, vao: 4, valor: 330 }, { id: 'D1', tipo: 'led', c: 14, r: 1, rot: 0, cor: 'vermelho' }], fios: [{ id: 'w1', a: { term: 'F+' }, b: { c: 3, r: -2 }, cor: '#d32f2f', flex: true }, { id: 'w2', a: { term: 'F-' }, b: { c: 3, r: -3 }, cor: '#111111', flex: true }, { id: 'w3', a: { c: 10, r: -2 }, b: { c: 10, r: 0 }, cor: '#d32f2f' }, { id: 'w4', a: { c: 15, r: 0 }, b: { c: 15, r: -3 }, cor: '#111111' }] },
    pisca555: { rot: '555 astável piscando um LED (~1,5 Hz)', placa: 'p830', fonte: { v: 9, ilim: 0.5, ligada: true },
      comps: [{ id: 'U1', tipo: 'ci555', c: 20, r: 7, rot: 0 }, { id: 'R1', tipo: 'resistor', c: 21, r: 0, rot: 3, vao: 2, valor: 1000 }, { id: 'R2', tipo: 'resistor', c: 21, r: 2, rot: 0, vao: 4, valor: 47000 },
        { id: 'C1', tipo: 'cap_eletrolitico', c: 25, r: 8, rot: 0, valor: 10e-6 }, { id: 'R3', tipo: 'resistor', c: 22, r: 11, rot: 0, vao: 6, valor: 470 }, { id: 'D1', tipo: 'led', c: 28, r: 9, rot: 0, cor: 'verde' }],
      fios: [{ id: 'f1', a: { term: 'F+' }, b: { c: 2, r: -2 }, cor: '#d32f2f', flex: true }, { id: 'f2', a: { term: 'F-' }, b: { c: 2, r: 14 }, cor: '#111111', flex: true }, { id: 'f3', a: { c: 3, r: -2 }, b: { c: 3, r: 13 }, cor: '#d32f2f', flex: true }, { id: 'f4', a: { c: 3, r: 14 }, b: { c: 3, r: -3 }, cor: '#111111', flex: true },
        { id: 'w1', a: { c: 20, r: 1 }, b: { c: 20, r: -2 }, cor: '#d32f2f' }, { id: 'w2', a: { c: 20, r: 11 }, b: { c: 20, r: 14 }, cor: '#111111' }, { id: 'w3', a: { c: 23, r: 10 }, b: { c: 23, r: 13 }, cor: '#d32f2f' },
        { id: 'w4', a: { c: 25, r: 3 }, b: { c: 22, r: 3 }, cor: '#f57c00' }, { id: 'w5', a: { c: 22, r: 2 }, b: { c: 21, r: 8 }, cor: '#1565c0' }, { id: 'w6', a: { c: 25, r: 10 }, b: { c: 25, r: 0 }, cor: '#2e7d32' },
        { id: 'w7', a: { c: 26, r: 11 }, b: { c: 26, r: 14 }, cor: '#111111' }, { id: 'w8', a: { c: 29, r: 10 }, b: { c: 29, r: 14 }, cor: '#111111' }] },
  };

  /** [281ª] Junta as protoboards do CENÁRIO ligadas entre si (fios com ponta { ext: idDoObjeto, pb, c, r }) num circuito só.
   *  objs = [{ id, x, y, circuito }] (x, y em metros no mapa); a 1ª fonte vira o terra. Ids dos componentes: 'idObjeto/idComp'.
   *  → { circ, dono: { idMesclado: { obj, id } } } */
  function mesclar(objs) {
    const o0 = objs[0], circ = { placas: [], fontes: [], comps: [], fios: [] }, dono = {}, p0De = {};
    objs.forEach((o, i) => { const c = o.circuito || {}, pls = placasDe(c), dx = ((+o.x || 0) - (+o0.x || 0)) * 1000, dy = ((+o.y || 0) - (+o0.y || 0)) * 1000; p0De[o.id] = pls[0].id;
      pls.forEach((p) => circ.placas.push({ id: o.id + '|' + p.id, placa: p.placa, x: (+p.x || 0) + dx, y: (+p.y || 0) + dy, dono: o.id }));
      const F = fontesDe(c)[0]; circ.fontes.push(Object.assign({}, F, { id: i ? 'F_' + o.id : 'F' })); });
    objs.forEach((o, i) => { const c = o.circuito || {}, fid = i ? 'F_' + o.id : 'F';
      (c.comps || []).forEach((k) => { const id = o.id + '/' + k.id; dono[id] = { obj: o.id, id: k.id }; circ.comps.push(Object.assign({}, k, { id, pb: o.id + '|' + (k.pb || p0De[o.id]) })); });
      const ponta = (p) => (p.term ? { term: p.term, fonte: fid } : p.ext ? (p0De[p.ext] ? { pb: p.ext + '|' + (p.pb || p0De[p.ext]), c: p.c, r: p.r } : null) : { pb: o.id + '|' + (p.pb || p0De[o.id]), c: p.c, r: p.r });
      (c.fios || []).forEach((f) => { const a = ponta(f.a), b = ponta(f.b); if (a && b) circ.fios.push({ id: o.id + '/' + f.id, a, b }); }); });
    return { circ, dono };
  }
  /** [281ª] grupos de protoboards do cenário ligadas por fios externos (union-find pelos ids) */
  function gruposLigados(objs) {
    const pai = {}, ach = (x) => { if (pai[x] == null) pai[x] = x; while (pai[x] !== x) { pai[x] = pai[pai[x]]; x = pai[x]; } return x; }, ids = new Set(objs.map((o) => o.id));
    objs.forEach((o) => { ach(o.id); ((o.circuito && o.circuito.fios) || []).forEach((f) => [f.a, f.b].forEach((p) => { if (p && p.ext && ids.has(p.ext)) pai[ach(p.ext)] = ach(o.id); })); });
    const G = {}; objs.forEach((o) => { const r = ach(o.id); (G[r] = G[r] || []).push(o); }); return Object.values(G);
  }
  window.CircuitoCore = { PASSO, PLACAS, LIB, LEDS, COR_RES, LETRAS, linhaRotulo, existeFuro, noDoFuro, posFuro, furos, pinosDe, validar, ocupados, netlist, simular, avancar, medir, codigoCores, fmt, EXEMPLOS,
    placasDe, placaPorId, pbDe, noDe, fontesDe, assinatura, netCache, nosFlutuantes, mesclar, gruposLigados };   /* [281ª] */
})();
