/* =====================================================================================================================
 * js/objetos/od-bancada-hardware.js — OBJETOS DE BANCADA DE HARDWARE (fotos da pasta "fotos")
 *
 * [296ª rodada, 27/10/2026] Pedido (verbatim, parte): "Também há fotos de um testador de fontes de alimentação, case de HD, parafuso de fonte e
 * chassi de gabinete, placa de vídeo, [...] conector de teclado. Observe todas as fotos, estruture, pesquise por referências e métodos de
 * implementação e, depois, implemente no nosso projeto."
 *
 * [297ª rodada, 28/10/2026] Pedidos (verbatim):
 *   • "Detalhe mais o testador de fonte de alimentação, faça pesquisa buscando por formato, tipo, modelo, medida e implemente os detalhes no
 *     modelo do nosso projeto. De um lado, é para ligar o conector de 20/24 pinos da fonte. Do outro lado, é para ligar o conector de 4/8 pinos
 *     da fonte. Deve ser possível usá-lo com uma fonte para testar a fonte."
 *   • "Sobre o case de HD, deve ser possível interagir com ele, podendo colocar/tirar o HD/SSD, colocar/retirar aquele painel removível,
 *     colocar/retirar o suporte, pegar, levar e colar em um novo lugar no mapa cada parte."
 *
 * TESTADOR DE FONTE ('testador-fonte-atx') — 3 modelos (marcas fictícias; medidas dos testadores de mercado):
 *   • 'lcd' (o das fotos) 106 × 56 × 22 mm, plástico preto de laterais côncavas; 'aluminio' 127 × 64 × 16 mm (5" × 2,5" × 5/8"), alumínio
 *     escovado; 'led' 92 × 46 × 20 mm, só LEDs (+12 V, +5 V, +3,3 V, −12 V, 5VSB, PG).
 *   • Numa ponta o CABEÇOTE de 20/24 pinos e na outra o de 4/8 pinos (EPS/P4), no padrão Mini-Fit Jr (passo 4,2 mm): carcaça de náilon
 *     natural com a rampa da trava, as cavidades quadradas e "D" (polarização: só entra de um jeito) e os pinos; no lado comprido, PCIe 6,
 *     SATA (15 vias, chave em "L") e Molex de 4 vias (cantos chanfrados).
 *   • FUNCIONA com uma fonte ATX AVULSA do cenário (peça 'pc_peca_psu', "Fonte de alimentação com cabos"): com a fonte a até 1 m, E no
 *     cabeçote de 24 (ou 8) pinos liga os DOIS plugues da fonte no testador (os cabos aparecem da fonte até o testador, com os fios nas cores
 *     do padrão ATX: amarelo 12 V, vermelho 5 V, laranja 3,3 V, azul −12 V, roxo 5VSB, cinza PWR_OK, verde PS_ON, preto terra); E no corpo
 *     liga/desliga a chave I/O da fonte: o testador aterra o PS_ON, a ventoinha da fonte gira, o visor acende e, passado o atraso do PWR_OK
 *     (100–500 ms, ATX12V), mostra +12 V1, +12 V2 (EPS), +5 V, +3,3 V, −12 V, 5VSB e o valor do PG em ms (bipe de "fonte OK"); E nos plugues
 *     desconecta. Se a fonte for retirada, o testador desliga e os cabos somem.
 *
 * CASE DE HD ('case-hd-externo') — obj.caseHd = { painel: true|false, disco: id do HD/SSD (catálogo do PC) | null } — [300ª] + tampa (da frente),
 *   parafP/parafT (os 4 parafusos M3) e fonte12 (fonte 12 V ligada no pino P4); peças novas 'case-hd-tampa' e 'parafuso-case-hd':
 *   • E na tampa de trás tira o PAINEL (tampa + placa-ponte SATA↔USB 3.0 + o disco encaixado nela) para a mão ('case-hd-painel');
 *     com o painel na mão, mirando a boca de trás de um case sem painel, E encaixa; E longe deixa o painel no cenário.
 *   • No painel solto, E no disco tira o HD/SSD (vai para a mão como a peça do PC — pode ir para um PC ou para outro painel); com um HD/SSD
 *     na mão, mirando o conector SATA de um painel sem disco, E encaixa.
 *   • Case em pé no suporte: E no suporte tira o suporte (o case fica deitado no lugar); suporte na mão + case deitado: E põe o case em pé;
 *     case na mão + suporte solto: E encaixa o case no suporte. E no corpo do case pega o case inteiro (com o que estiver dentro).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const OD = window.ObjDet; if (!OD) return;
  const reg = window.CatalogoCasa ? window.CatalogoCasa.reg : (t, d) => OD.registrar(t, Object.assign({ padrao: Object.keys(d.modelos)[0] }, d));
  const MM = 0.001;
  const toast = (t, ty) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { type: ty || 'ok', duration: 2400 }); } catch (e) { /* ignora */ } };
  const V3 = () => window.View3D;

  // ─────────────────────────── conectores Mini-Fit Jr (passo 4,2 mm) ───────────────────────────
  /* polarização das cavidades (Q = quadrada, D = cantos redondos em cima) — padrão ilustrativo por conector; cada um encaixa só no seu */
  const CHAVE = { 24: 'QDQDDQQDQDDQDQDQQDDQDQQD', 20: 'QDQDDQQDQDQDQQDDQDQQ', 8: 'DQQDQDDQ', 6: 'QDQDQD', 4: 'DQQD' };
  /* cores dos fios, pino a pino (ATX 24: 1–12 na fileira de cima, 13–24 na de baixo; EPS 8: 1–4 terra, 5–8 +12 V) */
  const CORES24 = [0xf97316, 0xf97316, 0x111111, 0xdc2626, 0x111111, 0xdc2626, 0x111111, 0x9ca3af, 0x7c3aed, 0xfacc15, 0xfacc15, 0xf97316, 0xf97316, 0x2563eb, 0x111111, 0x16a34a, 0x111111, 0x111111, 0x111111, 0xf3f4f6, 0xdc2626, 0xdc2626, 0xdc2626, 0x111111];
  const CORES8 = [0x111111, 0x111111, 0x111111, 0x111111, 0xfacc15, 0xfacc15, 0xfacc15, 0xfacc15];
  /**
   * Cabeçote macho (o do testador) com a abertura para `dir` (+1 = +x, −1 = −x): colunas ao longo de z, 2 fileiras em y.
   * (cx, cy, cz) = centro da base, na face do corpo. Devolve a altura do cabeçote (m).
   */
  function cabecote(Q, K, n, cx, cy, cz, dir, metalPino) {
    const p = 4.2 * MM, nCol = n / 2, hS = 9.0 * MM, oz = nCol * p + 1.8 * MM, inY = 2 * p, nat = K.plastico(0xf0efe6, 0.6), esc = K.plastico(0x2a2a2a, 0.7), pino = metalPino || K.metal(0xd9dde2, 0.3);
    const X = (d) => cx + dir * d, o = { semArred: true };
    [-1, 1].forEach((s) => Q.caixa(hS, 0.9 * MM, oz, X(hS / 2), cy + s * (p + 0.45 * MM), cz, nat, o));                        /* paredes de cima/baixo */
    [-1, 1].forEach((s) => Q.caixa(hS, inY, 0.9 * MM, X(hS / 2), cy, cz + s * (nCol * p / 2 + 0.45 * MM), nat, o));           /* paredes das pontas */
    Q.caixa(1.0 * MM, inY, nCol * p, X(0.5 * MM), cy, cz, esc, o);                                                             /* fundo */
    for (let i = 1; i < nCol; i++) Q.caixa(hS - 2.2 * MM, inY, 0.5 * MM, X(1.0 * MM + (hS - 2.2 * MM) / 2), cy, cz - nCol * p / 2 + i * p, nat, o);   /* divisórias */
    Q.caixa(hS - 2.2 * MM, 0.5 * MM, nCol * p, X(1.0 * MM + (hS - 2.2 * MM) / 2), cy, cz, nat, o);
    const ch = CHAVE[n] || '';
    for (let r = 0; r < 2; r++) for (let i = 0; i < nCol; i++) {
      const y = cy + (r ? -p / 2 : p / 2), z = cz - nCol * p / 2 + (i + 0.5) * p;
      Q.caixa(hS - 3.5 * MM, 1.0 * MM, 1.0 * MM, X(1.0 * MM + (hS - 3.5 * MM) / 2), y, z, pino, o);                            /* pino */
      if (ch[r * nCol + i] === 'D') [-1, 1].forEach((sz) => Q.caixa(hS - 2.4 * MM, 1.0 * MM, 1.0 * MM, X(1.0 * MM + (hS - 2.4 * MM) / 2), y + (r ? -1 : 1) * (p / 2 - 0.75 * MM), z + sz * (p / 2 - 0.75 * MM), nat, { semArred: true, rx: Math.PI / 4 }));   /* cantos "D" */
    }
    Q.caixa(3.0 * MM, 1.4 * MM, 4.0 * MM, X(hS - 2.5 * MM), cy + p + 0.9 * MM + 0.7 * MM, cz, nat, o);                          /* rampa da trava */
    return hS;
  }
  /** plugue fêmea da fonte encaixado no cabeçote: carcaça, alavanca da trava, fios coloridos saindo e a malha; devolve a ponta da malha (local) */
  function plugueFemea(Q, K, n, cores, cx, cy, cz, dir) {
    const p = 4.2 * MM, nCol = n / 2, hS = 9.0 * MM, X = (d) => cx + dir * d, nat = K.plastico(0xf3f1e7, 0.55), o = { semArred: true };
    Q.caixa(hS - 1.6 * MM + 10 * MM, 2 * p - 0.3 * MM, nCol * p - 0.3 * MM, X(1.6 * MM + (hS - 1.6 * MM + 10 * MM) / 2), cy, cz, nat, o);   /* carcaça (entra no cabeçote e sai 10 mm) */
    Q.caixa(13 * MM, 1.0 * MM, 4.0 * MM, X(hS + 2.5 * MM), cy + p + 1.9 * MM, cz, nat, o);                                    /* alavanca da trava */
    Q.caixa(1.5 * MM, 2.2 * MM, 4.0 * MM, X(hS - 3.6 * MM), cy + p + 1.3 * MM, cz, nat, o);                                    /* gancho sobre a rampa */
    Q.caixa(2.5 * MM, 2.6 * MM, 4.0 * MM, X(hS + 8.0 * MM), cy + p + 1.6 * MM, cz, nat, o);                                    /* ponto de apertar */
    for (let r = 0; r < 2; r++) for (let i = 0; i < nCol; i++) {
      const y = cy + (r ? -p / 2 : p / 2), z = cz - nCol * p / 2 + (i + 0.5) * p, cor = cores[r * nCol + i] != null ? cores[r * nCol + i] : 0x111111;
      Q.cil(0.85 * MM, 0.85 * MM, 6 * MM, X(hS + 10 * MM + 3 * MM), y, z, K.plastico(cor, 0.5), { rz: Math.PI / 2, seg: 8 });
    }
    const xM = hS + 16 * MM; Q.cil(Math.min(nCol * p, 2 * p) * 0.55, Math.min(nCol * p, 2 * p) * 0.45, 8 * MM, X(xM + 4 * MM), cy, cz, K.plastico(0x111111, 0.8), { rz: Math.PI / 2, seg: 10 });   /* malha (sleeve) */
    return [X(xM + 8 * MM), cy, cz];
  }
  /** soquetes de periféricos no lado comprido (+z): abertura para +z */
  function soquetesLado(Q, K, xs, y, zF) {
    const nat = K.plastico(0xf0efe6, 0.6), esc = K.plastico(0x1b1b1b, 0.7), o = { semArred: true };
    /* PCIe 6 (Mini-Fit 2 × 3) — gira o cabeçote para abrir para +z */
    Q.sub(xs[0], y, zF, { ry: -Math.PI / 2 }, (R) => cabecote(R, K, 6, 0, 0, 0, 1));
    /* SATA 15 vias: fenda em "L" */
    Q.caixa(25 * MM, 6.5 * MM, 6 * MM, xs[1], y, zF + 3 * MM, K.plastico(0x111111, 0.6), o); Q.caixa(21 * MM, 1.2 * MM, 6.2 * MM, xs[1] + 0.6 * MM, y + 0.6 * MM, zF + 3 * MM, K.plastico(0x050505, 0.8), o); Q.caixa(1.2 * MM, 3.2 * MM, 6.2 * MM, xs[1] - 10.6 * MM, y - 0.4 * MM, zF + 3 * MM, K.plastico(0x050505, 0.8), o);
    /* Molex 4 vias (periférico): cantos de cima chanfrados, 4 pinos redondos */
    Q.caixa(21 * MM, 7.5 * MM, 7 * MM, xs[2], y, zF + 3.5 * MM, nat, o); [-1, 1].forEach((s) => Q.caixa(2.4 * MM, 2.4 * MM, 7.1 * MM, xs[2] + s * 9.6 * MM, y + 3.4 * MM, zF + 3.5 * MM, esc, { semArred: true, rz: Math.PI / 4 }));
    for (let i = 0; i < 4; i++) Q.cil(0.8 * MM, 0.8 * MM, 6 * MM, xs[2] + (i - 1.5) * 5.08 * MM, y - 0.4 * MM, zF + 3.6 * MM, K.metal(0xd9dde2, 0.3), { rx: Math.PI / 2, seg: 8 });
  }

  // ─────────────────────────── visor LCD (dinâmico, por objeto) ───────────────────────────
  const LCDS = new Map();
  function lcdDe(T, id, azul) {
    let L = LCDS.get(id); if (L && L.T === T) return L;
    const cv = document.createElement('canvas'); cv.width = 512; cv.height = 224;
    const tex = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const mat = new T.MeshBasicMaterial({ map: tex }); mat.userData.lcd297 = true;
    L = { T, cv, tex, mat, azul: !!azul, sig: '' }; LCDS.set(id, L); pintarLcd(L, null); return L;
  }
  /** v = null (apagado) | { fase: 'pg'|'ok'|'semEps', leit } */
  function pintarLcd(L, v) {
    const sig = v ? v.fase + JSON.stringify(v.leit || {}) : 'off'; if (sig === L.sig) return; L.sig = sig;
    const c = L.cv.getContext('2d'), w = L.cv.width, h = L.cv.height, on = !!v;
    c.fillStyle = on ? (L.azul ? '#1d4ed8' : '#b9c7a1') : (L.azul ? '#0b1430' : '#7c8670'); c.fillRect(0, 0, w, h);
    const tinta = on ? (L.azul ? '#f8fafc' : '#14190f') : 'rgba(20,25,15,.12)'; c.fillStyle = tinta; c.font = 'bold 30px monospace';
    const lin = [['+12V1', 'v12'], ['+12V2', 'v12b'], ['+5V', 'v5'], ['+3.3V', 'v33'], ['-12V', 'vm12'], ['5VSB', 'vsb']];
    lin.forEach(([n, k], i) => { const x = i < 3 ? 14 : 262, y = 46 + (i % 3) * 52; c.font = 'bold 22px monospace'; c.fillText(n, x, y); c.font = 'bold 34px monospace'; const val = on && v.fase !== 'pg' && v.leit[k] != null ? (k === 'vm12' ? v.leit[k].toFixed(1) : v.leit[k].toFixed(2)) : (on ? '--.-' : '88.8'); c.fillText(val, x + 98, y + 2); });
    c.font = 'bold 22px monospace'; c.fillText('PG', 14, 206); c.font = 'bold 30px monospace'; c.fillText(on && v.fase !== 'pg' ? String(v.leit.pg) + 'ms' : (on ? '---' : '888'), 60, 208);
    if (on && v.fase === 'semEps') { c.font = 'bold 18px monospace'; c.fillText('EPS: --', 262, 206); }
    if (on && v.fase === 'ok') { c.font = 'bold 20px Arial'; c.fillText('PASS', 400, 206); }
    L.tex.needsUpdate = true;
  }

  // ─────────────────────────── leituras da fonte ───────────────────────────
  function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function leituras(psuObj) {
    const id = (psuObj && psuObj.peca && psuObj.peca.id) || 'psu', it = window.PCCatalogo ? PCCatalogo.get('psu', id) : null, h = hash(String(id) + (psuObj && psuObj.id));
    const bom = it && it.selo && it.selo !== '—';
    return { v12: 12.0 + (h % 9) * 0.02 + (bom ? 0.02 : 0), v12b: 12.0 + ((h >> 3) % 9) * 0.02, v5: 4.98 + (h % 6) * 0.01, v33: 3.30 + ((h >> 5) % 5) * 0.01, vm12: -11.8 - ((h >> 7) % 6) * 0.05, vsb: 5.0 + ((h >> 9) % 5) * 0.01, pg: 160 + ((h >> 11) % 18) * 15, watts: it ? it.watts : null };
  }

  // ─────────────────────────── testador de fonte ATX ───────────────────────────
  function corpoLcd(P, c) {
    const { K, T } = c, W = 0.106, D = 0.056, H = 0.022, preto = K.plastico(0x15161a, 0.5);
    const s = new T.Shape(), a = W / 2, b = D / 2, cv = 0.0035;
    s.moveTo(-a + 0.004, -b); s.quadraticCurveTo(0, -b + cv, a - 0.004, -b); s.quadraticCurveTo(a, -b, a, -b + 0.004); s.lineTo(a, b - 0.004); s.quadraticCurveTo(a, b, a - 0.004, b);
    s.quadraticCurveTo(0, b - cv, -a + 0.004, b); s.quadraticCurveTo(-a, b, -a, b - 0.004); s.lineTo(-a, -b + 0.004); s.quadraticCurveTo(-a, -b, -a + 0.004, -b);
    P.extrudar(s, H, 0, H / 2, 0, preto, { rx: -Math.PI / 2 });   /* [367ª] o extrudar centra a espessura: o corpo ficava meio enterrado e o tampo, o visor e os LEDs voando 1,1 cm acima */
    const topo = K.textura('testadorAtx297', (g, w, h) => {
      g.fillStyle = '#16171b'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#e5e7eb'; g.font = 'italic 15px Arial'; g.fillText('Easy to read power voltage', 150, 22);
      g.strokeStyle = '#0b0b0c'; g.lineWidth = 6; g.strokeRect(147, 30, 216, 102);
      g.fillStyle = '#f8fafc'; g.font = 'bold 22px Arial'; g.fillText('POWER SUPPLY TESTER', 120, 166);
      ['+12V', '+3.3V', '+5V'].forEach((t, i) => { g.strokeStyle = '#16a34a'; g.lineWidth = 2; g.beginPath(); g.arc(70, 60 + i * 28, 8, 0, 7); g.stroke(); g.fillStyle = '#e5e7eb'; g.font = '13px Arial'; g.fillText(t, 84, 65 + i * 28); });
      g.save(); g.translate(30, 30); g.rotate(Math.PI / 2); g.font = '14px Arial'; g.fillText('Use correct connector', 0, 0); g.restore();
      g.strokeStyle = '#e5e7eb'; g.lineWidth = 1.5; g.font = 'bold 11px Arial'; g.fillText('24P', 470, 96); g.fillText('8P/4P', 6, 186); g.fillText('6P   SATA   MOLEX', 230, 186);
    }, 512, 192);
    P.plano(W - 0.006, D - 0.008, 0, H + 0.0003, 0, topo, { rx: -Math.PI / 2 });
    return { W, D, H, lcd: [0.044, 0.0195, -0.002, -0.0055], leds: [[-0.039, -0.0082], [-0.039, 0.0], [-0.039, 0.0082]], corpo: preto };
  }
  function corpoAluminio(P, c) {
    const { K } = c, W = 0.127, D = 0.064, H = 0.016, alu = K.metal(0xb8bdc4, 0.35);
    P.caixa(W, H, D, 0, H / 2, 0, alu, { r: 0.004 });
    const topo = K.textura('testadorAlu297', (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#aeb3ba'); gr.addColorStop(0.5, '#d5d9de'); gr.addColorStop(1, '#a8adb4'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.18)'; for (let y = 0; y < h; y += 2) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.fillStyle = '#1f2937'; g.font = 'bold 20px Arial'; g.fillText('VOLTARA  PST-3', 16, 28); g.font = '13px Arial'; g.fillText('DIGITAL LCD POWER SUPPLY TESTER', 16, h - 14); g.fillText('20/24P', w - 70, 28); g.fillText('4/8P', 10, h / 2); }, 512, 256);
    P.plano(W - 0.008, D - 0.008, 0, H + 0.0003, 0, topo, { rx: -Math.PI / 2 });
    return { W, D, H, lcd: [0.05, 0.026, 0.004, 0.002], leds: [], corpo: alu };
  }
  function corpoLed(P, c) {
    const { K } = c, W = 0.092, D = 0.046, H = 0.02, cor = K.plastico(0xe7e5e4, 0.55);
    P.caixa(W, H, D, 0, H / 2, 0, cor, { r: 0.003 });
    const topo = K.textura('testadorLed297', (g, w, h) => { g.fillStyle = '#e7e5e4'; g.fillRect(0, 0, w, h); g.fillStyle = '#111827'; g.font = 'bold 18px Arial'; g.fillText('ATX POWER TESTER', 120, 30); g.font = '14px Arial'; ['+12V', '+5V', '+3.3V', '-12V', '5VSB', 'PG'].forEach((t, i) => g.fillText(t, 64 + i * 66, 150)); }, 512, 256);
    P.plano(W - 0.006, D - 0.006, 0, H + 0.0003, 0, topo, { rx: -Math.PI / 2 });
    return { W, D, H, lcd: null, leds: [-0.031, -0.0185, -0.006, 0.0065, 0.019, 0.0315].map((x) => [x, 0.002]), corpo: cor };
  }
  function testador(P, c, modelo) {
    const { K, T, obj, g } = c;
    const B = modelo === 'aluminio' ? corpoAluminio(P, c) : modelo === 'led' ? corpoLed(P, c) : corpoLcd(P, c), { W, D, H } = B;
    const st = (obj && obj.testador) || {}, ligadoNaFonte = !!st.fonte;
    const yC = modelo === 'aluminio' ? H / 2 : H / 2 + 0.0005;
    /* cabeçote de 24 pinos numa ponta (+x) e o de 8 (4 + 4) na outra (−x) — cada um num sub-grupo com a parte nomeada (E liga a fonte) */
    P.sub(0, 0, 0, { parte: 'soquete24' }, (Q) => cabecote(Q, K, 24, W / 2, yC, 0, 1));
    P.sub(0, 0, 0, { parte: 'soquete8' }, (Q) => cabecote(Q, K, 8, -W / 2, yC, modelo === 'lcd' ? -0.008 : 0, -1));
    if (modelo === 'lcd') P.caixa(0.026, H * 0.55, 0.005, 0.002, yC, D / 2 - 0.0026, B.corpo, { semArred: true });   /* [378ª] a lateral é côncava: sem o calço, o soquete do meio ficava solto */
    if (modelo !== 'led') soquetesLado(P, K, [-W * 0.28, 0.002, W * 0.3], yC, D / 2);
    else { P.caixa(25 * MM, 6.5 * MM, 6 * MM, 0.02, yC, D / 2 + 3 * MM, K.plastico(0x111111, 0.6), { semArred: true }); P.caixa(21 * MM, 7.5 * MM, 7 * MM, -0.02, yC, D / 2 + 3.5 * MM, K.plastico(0xf0efe6, 0.6), { semArred: true }); }
    /* visor (material dinâmico, aceso pelo gerente) e LEDs (verdes quando aceso) */
    const est = estadoVivo(obj);
    if (B.lcd) { const L = lcdDe(T, (obj && obj.id) || '_mao', modelo === 'aluminio'); const [lw, ld, lx, lz] = B.lcd; const m = new T.Mesh(new T.PlaneGeometry(lw, ld), L.mat); m.rotation.x = -Math.PI / 2; m.position.set(lx, H + 0.0007, lz); m.userData.lcd297 = true; g.add(m); /* [367ª] visor e vidro no mesmo plano (H + 0,6 mm) davam z-fighting no tampo */ P.caixa(lw + 0.002, 0.0008, ld + 0.002, lx, H + 0.0014, lz, K.vidro(0xc9d6c0, 0.25), { semArred: true }); }
    B.leds.forEach(([x, z]) => { const m = new T.Mesh(new T.CylinderGeometry(0.0028, 0.0028, 0.0018, 14), new T.MeshBasicMaterial({ color: est ? 0x22c55e : 0x14301e })); m.position.set(x, H + 0.0009, z); m.userData.led297 = true; g.add(m); });
    /* plugues da fonte encaixados (só ligado a uma fonte): fios coloridos e a malha — a parte 'cabosFonte' (E desconecta) */
    const anc = {};
    if (ligadoNaFonte) P.sub(0, 0, 0, { parte: 'cabosFonte' }, (Q) => { anc.a24 = plugueFemea(Q, K, 24, CORES24, W / 2, yC, 0, 1); anc.a8 = plugueFemea(Q, K, 8, CORES8, -W / 2, yC, modelo === 'lcd' ? -0.008 : 0, -1); });
    g.userData.testador297 = { ancoras: anc, modelo };
    /* pés de borracha */
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => P.cil(0.003, 0.003, 0.001, x * (W / 2 - 0.01), 0.0005, z * (D / 2 - 0.008), K.borracha()));
  }
  function estadoVivo(obj) { const st = obj && obj.testador; return !!(st && st.fonte && st.ligado && fonteDe(st.fonte)); }
  function mapa() { const v = V3(); return v && v._map; }
  function fonteDe(id) { const m = mapa(); return m && (m.objects || []).find((o) => o.id === id && o.tipo === 'pc_peca_psu') || null; }
  function gravarT(o, patch) {
    const antes = o.testador && o.testador.fonte;
    if (window.InfraTipos && InfraTipos.gravar) InfraTipos.gravar(o.id, 'testador', patch); else { o.testador = Object.assign({}, o.testador || {}, patch); if (window.DB && mapa()) DB.saveMap(mapa()); }
    /* a fonte avulsa redesenha os chicotes (os de 24 e 8 pinos vão até o testador quando ligada) */
    if ('fonte' in patch && window.InfraTipos && InfraTipos.refazer) [antes, patch.fonte].forEach((id) => { if (id) InfraTipos.refazer(id); });
  }
  function fontePerto(o, lim) { const m = mapa(); let best = null; (m && m.objects || []).forEach((q) => { if (q.tipo !== 'pc_peca_psu' || !(window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(q, o) : (q.piso || 0) === (o.piso || 0))) return; const d = Math.hypot(q.x - o.x, q.y - o.y); if (d <= (lim || 1.0) && (!best || d < best.d)) best = { q, d }; }); return best && best.q; }
  /** a fonte está ligada a algum testador? (a fonte avulsa esconde os chicotes de 24 e 8 pinos — eles vão até o testador) */
  function fonteEmUso(psuId) { const m = mapa(); return !!(m && (m.objects || []).some((o) => o.tipo === 'testador-fonte-atx' && o.testador && o.testador.fonte === psuId)); }

  // ─────────────────────────── bipe ───────────────────────────
  let _ac = null;
  function bipe(n) { try { _ac = _ac || new (window.AudioContext || window.webkitAudioContext)(); const t0 = _ac.currentTime; for (let i = 0; i < (n || 1); i++) { const o = _ac.createOscillator(), gn = _ac.createGain(); o.type = 'square'; o.frequency.value = 2700; gn.gain.setValueAtTime(0.0001, t0 + i * 0.16); gn.gain.exponentialRampToValueAtTime(0.06, t0 + i * 0.16 + 0.01); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.16 + 0.09); o.connect(gn).connect(_ac.destination); o.start(t0 + i * 0.16); o.stop(t0 + i * 0.16 + 0.1); } } catch (e) { /* sem áudio */ } }

  // ─────────────────────────── gerente (por quadro): cabos, visor, LEDs, ventoinha ───────────────────────────
  const VIVO = new Map();   /* id do testador → { t0 (ligou), bipou } */
  function quadro(dt, view, eng) {
    if (!eng || !eng._group || !view || !view._map || (window.Desempenho && Desempenho.semTipo && Desempenho.semTipo(view._map, 'testador-fonte-atx'))) return;
    const T = eng.THREE, agora = performance.now(), vistos = new Set();
    eng._group.children.forEach((root) => {
      const o = root.userData && (root.userData.objRef || null); if (!o || o.tipo !== 'testador-fonte-atx') return;
      vistos.add(o.id); const st = o.testador || {}, psu = st.fonte ? fonteDe(st.fonte) : null;
      if (st.fonte && !psu) { gravarT(o, { fonte: null, ligado: false }); return; }   /* a fonte saiu do cenário: desliga */
      /* visor e LEDs */
      let v = null; const ud = root.userData; let tr = null; root.traverse((x) => { if (!tr && x.userData && x.userData.testador297) tr = x.userData.testador297; });
      if (psu && st.ligado) {
        let s = VIVO.get(o.id); if (!s) { s = { t0: agora, bipou: false }; VIVO.set(o.id, s); }
        const lt = leituras(psu), fase = agora - s.t0 < lt.pg + 250 ? 'pg' : 'ok'; v = { fase, leit: lt };
        if (fase === 'ok' && !s.bipou) { s.bipou = true; bipe(2); }
      } else VIVO.delete(o.id);
      const L = LCDS.get(o.id); if (L) pintarLcd(L, v);
      root.traverse((x) => { if (x.userData && x.userData.led297 && x.material) x.material.color.setHex(v && v.fase === 'ok' ? 0x22c55e : 0x14301e); });
      /* ventoinha da fonte gira com ela ligada */
      if (psu && st.ligado && eng._pcRuntime) { const rt = eng._pcRuntime.get(psu.id); if (rt && rt.fans) rt.fans.forEach((f) => { f.rotation.z += Math.min(dt || 0.016, 0.2) * 60; }); }
      /* cabos da fonte até os plugues do testador */
      cabos(eng, T, root, o, psu, tr);
      void ud;
    });
    /* cabos de testadores que sumiram */
    (eng._testCabos297 || new Map()).forEach((m, id) => { if (!vistos.has(id)) { removerCabos(eng, id); } });
  }
  function removerCabos(eng, id) { const M = eng._testCabos297; if (!M || !M.has(id)) return; const g = M.get(id); if (g.parent) g.parent.remove(g); g.traverse((x) => { if (x.isMesh) { x.geometry.dispose(); } }); M.delete(id); }
  function cabos(eng, T, root, o, psu, tr) {
    const M = eng._testCabos297 = eng._testCabos297 || new Map();
    if (!psu || !tr || !tr.ancoras || !tr.ancoras.a24) { removerCabos(eng, o.id); return; }
    const rt = eng._pcRuntime && eng._pcRuntime.get(psu.id);
    root.updateMatrixWorld(true); if (rt) rt.grupo.updateMatrixWorld(true);
    const A24 = root.localToWorld(new T.Vector3(...tr.ancoras.a24)), A8 = root.localToWorld(new T.Vector3(...tr.ancoras.a8));
    /* saída dos cabos: na caixa da fonte (sem os chicotes), na face virada para o testador, a 2/3 da altura */
    let F24, F8, nSaida299 = null;
    if (rt && rt.grupo) {
      const bb = new T.Box3().setFromObject(rt.grupo), c = bb.getCenter(new T.Vector3()), hs = bb.getSize(new T.Vector3()).multiplyScalar(0.5), mid = A24.clone().lerp(A8, 0.5), d = mid.clone().sub(c); d.y = 0;
      const n = Math.abs(d.x) / Math.max(1e-6, hs.x) > Math.abs(d.z) / Math.max(1e-6, hs.z) ? new T.Vector3(Math.sign(d.x), 0, 0) : new T.Vector3(0, 0, Math.sign(d.z));
      const lado = new T.Vector3(-n.z, 0, n.x), base = c.clone().add(new T.Vector3(n.x * hs.x, 0, n.z * hs.z)); base.y = bb.min.y + Math.min(0.035, hs.y);   /* [299ª] saída do chicote (passa-cabo) embaixo, rente à face */
      nSaida299 = n;
      F24 = base.clone().addScaledVector(lado, 0.012); F8 = base.clone().addScaledVector(lado, -0.02);
    } else { F24 = new T.Vector3(psu.x, (psu.elevacao || 0) + 0.06, psu.y); F8 = F24.clone().add(new T.Vector3(0.02, 0, 0)); }
    /* [299ª] a fonte marca onde cada chicote sai (24 pinos e EPS, na face dos cabos): o cabo parte EXATAMENTE dali, saindo reto da face */
    if (rt && rt.grupo) { const m24 = [], q = new T.Quaternion(); rt.grupo.traverse((x) => { if (x.userData && x.userData.saidaChicote299) m24.push(x); });
      const s24 = m24.find((x) => x.userData.saidaChicote299 === 24), s8 = m24.find((x) => x.userData.saidaChicote299 === 8);
      if (s24 && s8) { F24 = s24.getWorldPosition(new T.Vector3()); F8 = s8.getWorldPosition(new T.Vector3()); s24.parent.getWorldQuaternion(q); nSaida299 = new T.Vector3(0, 0, 1).applyQuaternion(q).setY(0).normalize(); } }
    const sig = [A24, A8, F24, F8].map((v) => v.toArray().map((n) => n.toFixed(3)).join(',')).join('|');
    const velho = M.get(o.id); if (velho && velho.userData.sig === sig) return; removerCabos(eng, o.id);
    const g = new T.Group(); g.userData.sig = sig; g.userData.rr296Ignorar = false;
    const matC = new T.MeshLambertMaterial({ color: 0x111111 });
    /* [299ª] Pedido (verbatim): "Sobre o testador, ao ligar os cabos da fonte nele, não devem ficar voando, devem verdadeiramente ligar os
       cabos da fonte ao testador." Antes: uma Catmull-Rom com um ponto 4 cm ACIMA da ponta e outro abaixo do meio — o cabo fazia laços no ar.
       Agora o chicote sai reto do plugue (no eixo do soquete), desce até a mesa, corre DEITADO sobre ela (cantos arredondados, sem passar
       do ponto) até a frente da fonte e sobe reto até o passa-cabo dela. A fonte ligada não desenha os próprios chicotes de 24 e 8 pinos
       (são estes). */
    const yMesa = Math.min(root.getWorldPosition(new T.Vector3()).y, rt && rt.grupo ? new T.Box3().setFromObject(rt.grupo).min.y : root.getWorldPosition(new T.Vector3()).y);
    const cantos = (pts, R) => { const cp = new T.CurvePath(); let atual = pts[0].clone();
      for (let i = 1; i < pts.length; i++) { const b = pts[i], prox = pts[i + 1];
        if (!prox) { if (atual.distanceTo(b) > 1e-5) cp.add(new T.LineCurve3(atual.clone(), b.clone())); break; }
        const d1 = b.clone().sub(atual), d2 = prox.clone().sub(b), r = Math.min(R, d1.length() * 0.45, d2.length() * 0.45); if (r < 1e-4) { if (atual.distanceTo(b) > 1e-5) cp.add(new T.LineCurve3(atual.clone(), b.clone())); atual = b.clone(); continue; }
        const e = b.clone().addScaledVector(d1.normalize(), -r), s = b.clone().addScaledVector(d2.normalize(), r);
        if (atual.distanceTo(e) > 1e-5) cp.add(new T.LineCurve3(atual.clone(), e)); cp.add(new T.QuadraticBezierCurve3(e, b.clone(), s)); atual = s; }
      return cp; };
    const rota = (a, b, dirA, r) => {
      const yd = yMesa + r + 0.0005, p1 = a.clone().addScaledVector(dirA, 0.03), p2 = a.clone().addScaledVector(dirA, 0.06); p2.y = yd;
      const nF = nSaida299 || b.clone().sub(a).setY(0).normalize().negate(), q1 = b.clone().addScaledVector(nF, 0.03), q2 = b.clone().addScaledVector(nF, 0.07); q2.y = yd;
      const meio = p2.clone().lerp(q2, 0.5); meio.y = yd;
      const cp = cantos([a, p1, p2, meio, q2, q1, b], 0.025), n = Math.max(48, Math.round(cp.getLength() / 0.006));
      g.add(new T.Mesh((window.Cabos378 ? Cabos378.tubo(T, cp, n, r, 8) : new T.TubeGeometry(cp, n, r, 8, false)), matC)); };   /* [378ª] desenho simples dos cabos */
    const dirLocal = (s) => { const q = root.getWorldQuaternion(new T.Quaternion()); return new T.Vector3(s, 0, 0).applyQuaternion(q); };
    rota(A24, F24, dirLocal(1), 0.0055); rota(A8, F8, dirLocal(-1), 0.0035);
    eng._group.add(g); M.set(o.id, g);
  }

  // ─────────────────────────── case de HD externo 3,5" ───────────────────────────
  /* [300ª] "Sobre o case, deve ser possível interagir com todas as peças e montá-las uma com a outra, assim como os snaps de peças do gabinete."
     Estado do case (obj.caseHd): painel (bool), disco (id | null), tampa (bool — a tampa da FRENTE, com o LED), parafP/parafT ([1|0, 1|0] — os 2
     parafusos M3 do painel de trás e os 2 da tampa da frente), fonte12 ({ modelo, nome } | null — a fonte 12 V ligada no pino P4 do painel).
     Painel solto (obj.painelHd): disco, paraf, fonte12 · tampa solta (obj.tampaHd): paraf. Cada peça sai para a mão e encaixa de volta (alvos
     verdes) — ver regInteracoes() e alvosMao(). */
  const caseEst = (o) => { const e = Object.assign({ painel: true, disco: 'hdd_1t_7200', tampa: true, parafP: [1, 1], parafT: [1, 1], fonte12: null }, (o && o.caseHd) || {}); e.parafP = [0, 1].map((i) => (e.parafP && e.parafP[i] != null ? +!!e.parafP[i] : 1)); e.parafT = [0, 1].map((i) => (e.parafT && e.parafT[i] != null ? +!!e.parafT[i] : 1)); return e; };
  const painelEst = (o) => { const e = Object.assign({ disco: null, paraf: [1, 1], fonte12: null }, (o && o.painelHd) || {}); e.paraf = [0, 1].map((i) => (e.paraf && e.paraf[i] != null ? +!!e.paraf[i] : 1)); return e; };
  const tampaEst = (o) => { const e = Object.assign({ paraf: [1, 1] }, (o && o.tampaHd) || {}); e.paraf = [0, 1].map((i) => (e.paraf && e.paraf[i] != null ? +!!e.paraf[i] : 1)); return e; };
  const CW = 0.125, CH = 0.034, CD = 0.188;   /* tubo: largura, altura, comprimento */
  const XP = (i) => (i ? 1 : -1) * (CW / 2 - 0.009);   /* x dos 2 parafusos das tampas */
  const DISCO_Y = 0.0168;   /* [300ª] centro do disco no tubo: o HD (−14,4…+14,8 mm) fica apoiado no fundo e abaixo da chapa de cima (antes 18,5 mm: a etiqueta do HD aparecia por cima do tubo) */
  function matPC(T) { return (cor, ex) => { const e = Object.assign({ color: cor }, ex || {}); delete e.roughness; delete e.metalness; return new T.MeshLambertMaterial(e); }; }
  /** disco (HD 3,5" / SSD 2,5") deitado, centrado em (x, y, z), comprimento em z — o desenho é o da peça do PC */
  function desenharDisco(c, discoId, x, y, z) {
    const { T, g } = c; if (!discoId || !window.PCSim3D || !PCSim3D.malhaPeca) return null;
    try { const { g: d } = PCSim3D.malhaPeca(T, matPC(T), 'sata', discoId, {}); d.position.set(x, y, z); d.traverse((m) => { if (m.isMesh) m.userData.parte = 'discoNoPainel'; }); const wrap = new T.Group(); wrap.userData.parte = 'discoNoPainel'; wrap.add(d); g.add(wrap); return wrap; } catch (e) { return null; }
  }
  /** [300ª] parafuso M3 de cabeça chata (preto, Phillips) numa tampa; s = −1 (face para −z) | +1 (face para +z); sem ele: o furo rosqueado */
  function parafusoCase(Q, c, x, y, z, s, parte, presente) {
    const { K } = c;
    if (!presente) { Q.cil(0.0011, 0.0011, 0.0005, x, y, z + s * 0.0001, K.plastico(0x050505), { rx: Math.PI / 2, seg: 10 }); Q.cil(0.0016, 0.0016, 0.0002, x, y, z, K.metal(0x5b6168), { rx: Math.PI / 2, seg: 12 }); return; }
    Q.sub(x, y, z, { parte }, (G) => {
      G.cil(0.0019, 0.0019, 0.0011, 0, 0, s * 0.00045, K.metal(0x26282c, 0.35), { rx: Math.PI / 2, seg: 16 });
      G.caixa(0.0026, 0.0005, 0.0004, 0, 0, s * 0.001, K.plastico(0x050505), { semArred: true }); G.caixa(0.0005, 0.0026, 0.0004, 0, 0, s * 0.001, K.plastico(0x050505), { semArred: true });
    });
  }
  /** [300ª] tampa da FRENTE (z = zf é a face de fora, voltada para +z): moldura com o lábio que entra no tubo, janela do LED e 2 parafusos */
  function tampaFrente(Q, c, W, H, zf, paraf, pref) {
    const { K } = c, cap = K.plastico(0x131416, 0.5);
    Q.caixa(W - 0.001, H - 0.001, 0.006, 0, H / 2, zf - 0.003, cap, { r: 0.003 });
    Q.caixa(W - 0.0036, H - 0.0036, 0.004, 0, H / 2, zf - 0.008, K.plastico(0x0e0f11, 0.6), { semArred: true });            /* lábio que entra no tubo */
    Q.caixa(0.007, 0.0018, 0.0006, -W / 2 + 0.02, H * 0.3, zf + 0.0002, K.plastico(0x38bdf8, 0.15), { semArred: true });     /* janela do LED (luz azul) */
    [0, 1].forEach((i) => parafusoCase(Q, c, XP(i), H / 2, zf + 0.0002, 1, pref + i, !!(paraf || [1, 1])[i]));
  }
  /** painel de trás (tampa + placa-ponte); z0 = face de fora da tampa; a placa vai para +z. pe: { paraf, fonte12, pref } */
  function painelCase(Q, c, W, H, z0, discoId, parte, pe) {
    const { K, T } = c, cap = K.plastico(0x131416, 0.5), o = { semArred: true }; pe = pe || {};
    Q.caixa(W - 0.001, H - 0.001, 0.006, 0, H / 2, z0 + 0.003, cap, { r: 0.003 });
    [0, 1].forEach((i) => parafusoCase(Q, c, XP(i), H / 2, z0 - 0.0002, -1, (pe.pref || 'parafP') + i, !!(pe.paraf || [1, 1])[i]));   /* [300ª] parafusos removíveis */
    Q.cil(0.0034, 0.0034, 0.002, -0.034, H / 2, z0 - 0.0005, K.plastico(0x050505), { rx: Math.PI / 2 }); Q.cil(0.001, 0.001, 0.003, -0.034, H / 2, z0 - 0.0008, K.metal(0xd8dde2), { rx: Math.PI / 2, seg: 8 });   /* pino 12 V */
    Q.cil(0.0042, 0.0042, 0.002, -0.006, H / 2, z0 - 0.0006, K.plastico(0x1d1e22, 0.3), { rx: Math.PI / 2 });                                  /* botão */
    Q.caixa(0.0124, 0.0112, 0.002, 0.026, H / 2, z0 - 0.0004, K.metal(0xc7ccd2), o); Q.caixa(0.0092, 0.0068, 0.0024, 0.026, H / 2, z0 - 0.0004, K.plastico(0x1d4ed8), o);   /* USB 3.0 B */
    /* placa-ponte (preta) com o conector SATA (dados + força), indutor, capacitores, cristal e a etiqueta */
    Q.caixa(W - 0.016, 0.0016, 0.03, 0, 0.006, z0 + 0.021, K.plastico(0x0b0b0c), o);
    Q.caixa(0.05, 0.007, 0.006, 0.006, 0.01, z0 + 0.036, K.plastico(0x111111), o);
    Q.caixa(0.04, 0.0012, 0.0012, 0.006, 0.0115, z0 + 0.0395, K.metal(0xd4af37, 0.3), o);   /* contatos do SATA */
    Q.cil(0.004, 0.004, 0.005, -0.02, 0.0095, z0 + 0.018, K.plastico(0x3a3a3a), { seg: 10 }); [0.012, -0.03].forEach((x) => Q.cil(0.003, 0.003, 0.006, x, 0.0098, z0 + 0.018, K.metal(0xb9bec4), { seg: 12 }));
    Q.caixa(0.012, 0.0004, 0.012, 0.042, 0.0069, z0 + 0.02, K.papel(), o);
    /* [300ª] plugue P4 (5,5 × 2,1 mm) da fonte 12 V encaixado no pino */
    if (pe.fonte12) Q.sub(-0.034, H / 2, z0, { parte: 'plugue12v' }, (G) => {
      G.cil(0.0047, 0.0047, 0.011, 0, 0, -0.0075, K.plastico(0x0d0d0f, 0.5), { rx: Math.PI / 2, seg: 18 });
      G.cil(0.0034, 0.0021, 0.012, 0, 0, -0.019, K.plastico(0x0d0d0f, 0.5), { rx: Math.PI / 2, seg: 12 });
      for (let i = 0; i < 4; i++) G.toro(0.0047, 0.0004, 0, 0, -0.004 - i * 0.002, K.plastico(0x1a1b1e), { rx: 0, segT: 4, seg: 16 });
    });
    void T; void parte; void discoId;
  }
  /** [300ª] corpo da fonte de parede 12 V (sem o cabo) — usado pela peça solta e pela fonte ligada no case */
  function corpoFonte12(Q, c) {
    const { K } = c, pr = K.plastico(0x111214, 0.6);
    Q.caixa(0.072, 0.036, 0.046, 0, 0.018, 0, pr, { r: 0.005 });
    Q.caixa(0.05, 0.0006, 0.026, 0.004, 0.0362, 0.004, K.plastico(0x1d1e22, 0.35), { r: 0.004 });
    Q.cil(0.017, 0.017, 0.004, -0.02, 0.018, -0.0245, pr, { rx: Math.PI / 2, seg: 24 });
    [-1, 1].forEach((s) => Q.caixa(0.0016, 0.012, 0.016, -0.02 + s * 0.0063, 0.018, -0.034, K.metal(0xd8dde2), { semArred: true }));
  }
  /** [300ª] fonte 12 V ligada: o cabo sai do plugue (jx, jy, jz = boca do pino), desce até a mesa e vai à fonte deitada atrás do case */
  function fonteLigada(P, c, jx, jy, jz) {
    const { K } = c, cabo = K.plastico(0x0d0d0f);
    P.sub(0, 0, 0, { parte: 'plugue12v' }, (G) => {
      G.tubo([[jx, jy, jz - 0.025], [jx, jy - 0.004, jz - 0.04], [jx + 0.004, 0.003, jz - 0.07], [0.03, 0.003, jz - 0.106], [0.064, 0.012, jz - 0.116]], 0.0016, cabo, { cabo: 1, curvo: true });
      G.sub(0.1, 0, jz - 0.106, { ry: Math.PI }, (F) => corpoFonte12(F, c));
    });
  }
  function caseHd(P, c, emPe) {
    const { K, T, obj } = c, W = CW, H = CH, D = CD, alu = K.metal(0x1b1c20, 0.42), est = caseEst(obj);
    const montar = (Q, cc) => {
      const s = new T.Shape(), r = 0.006; s.moveTo(-W / 2 + r, 0); s.lineTo(W / 2 - r, 0); s.quadraticCurveTo(W / 2, 0, W / 2, r); s.lineTo(W / 2, H - r); s.quadraticCurveTo(W / 2, H, W / 2 - r, H); s.lineTo(-W / 2 + r, H); s.quadraticCurveTo(-W / 2, H, -W / 2, H - r); s.lineTo(-W / 2, r); s.quadraticCurveTo(-W / 2, 0, -W / 2 + r, 0);
      const fu = new T.Path(), ri = 0.0045, e = 0.0016; fu.moveTo(-W / 2 + e + ri, e); fu.lineTo(W / 2 - e - ri, e); fu.quadraticCurveTo(W / 2 - e, e, W / 2 - e, e + ri); fu.lineTo(W / 2 - e, H - e - ri); fu.quadraticCurveTo(W / 2 - e, H - e, W / 2 - e - ri, H - e); fu.lineTo(-W / 2 + e + ri, H - e); fu.quadraticCurveTo(-W / 2 + e, H - e, -W / 2 + e, H - e - ri); fu.lineTo(-W / 2 + e, e + ri); fu.quadraticCurveTo(-W / 2 + e, e, -W / 2 + e + ri, e); s.holes.push(fu);   /* [297ª] tubo OCO (vê-se o vão sem o painel) */
      Q.extrudar(s, D - 0.012, 0, 0, 0, alu);   /* [297ª] o extrudar já centra a profundidade em z — antes o tubo ficava deslocado meio comprimento para trás */
      Q.caixa(W - 0.006, 0.0008, D - 0.02, 0, 0.0018, 0, K.plastico(0x0a0a0b), { semArred: true });   /* fundo interno escuro */
      const lg = K.textura('caseHdLogo', (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#c9cdd3'; g.font = 'bold 40px Arial'; g.textAlign = 'center'; g.fillText('ARQUIVA', w / 2, 52); g.font = '15px Arial'; g.fillText('STORAGE  ·  USB 3.0', w / 2, 78); }, 256, 96, { transparent: true, alphaTest: 0.1 });
      Q.plano(0.06, 0.022, 0, H + 0.0002, 0.03, lg, { rx: -Math.PI / 2 });
      /* [300ª] tampa da frente removível (parte 'tampaFrente', com os parafusos 'parafT0/1'); sem ela, a boca da frente fica aberta */
      if (est.tampa) Q.sub(0, 0, 0, { parte: 'tampaFrente' }, (G) => tampaFrente(G, cc, W, H, D / 2, est.parafT, 'parafT'));
      else [[0, 0], [1, 0]].forEach(([i]) => Q.cil(0.0012, 0.0012, 0.006, XP(i), H / 2, D / 2 - 0.007, K.metal(0x8a9097), { rx: Math.PI / 2, seg: 10 }));   /* canais dos parafusos no alumínio */
      /* trilhos internos onde a placa-ponte corre */
      [-1, 1].forEach((sx) => Q.caixa(0.003, 0.002, D - 0.03, sx * (W / 2 - 0.0045), 0.0058, 0, alu, { semArred: true }));
      /* painel de trás (tampa + placa) com o disco: parte 'painelCase' — E tira para a mão */
      if (est.painel) Q.sub(0, 0, 0, { parte: 'painelCase' }, (G) => { painelCase(G, cc, W, H, -D / 2, est.disco, 'painelCase', { paraf: est.parafP, fonte12: est.fonte12, pref: 'parafP' }); });
      return est;
    };
    if (!emPe) { montar(P, c); if (est.painel && est.disco) desenharDisco(c, est.disco, 0, DISCO_Y, -D / 2 + 0.039 + 0.0735); if (est.painel && est.fonte12) fonteLigada(P, c, -0.034, H / 2, -D / 2); return; }
    /* em pé no suporte: base com as duas abas (parte 'suporteCase'); o case fica de lado entre elas */
    P.sub(0, 0, 0, { parte: 'suporteCase' }, (Q) => suporte(Q, c));
    P.sub(H / 2, 0.004 + W / 2, 0, { rz: Math.PI / 2 }, (Q) => montar(Q, c));
    if (est.painel && est.disco) { const d = desenharDisco(c, est.disco, 0, DISCO_Y, -D / 2 + 0.039 + 0.0735); if (d) { d.rotation.z = Math.PI / 2; d.position.set(H / 2, 0.004 + W / 2, 0); } }
    if (est.painel && est.fonte12) fonteLigada(P, c, 0, 0.004 + W / 2 - 0.034, -D / 2);
  }
  function suporte(P, c) {
    const { K } = c, sup = K.plastico(0x141517, 0.55);
    P.caixa(0.065, 0.004, 0.11, 0, 0.002, 0, sup, { r: 0.004 });
    [-1, 1].forEach((sx) => P.caixa(0.0025, 0.03, 0.1, sx * 0.0185, 0.019, 0, sup, { semArred: true }));
    [-1, 1].forEach((sx) => P.caixa(0.0025, 0.004, 0.1, sx * 0.0168, 0.032, 0, sup, { semArred: true }));   /* lábios das abas */
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([x, z]) => P.cil(0.004, 0.004, 0.0008, x * 0.024, 0.0042, z * 0.045, K.plastico(0x0a0a0a)));
  }
  /** painel solto (peça 'case-hd-painel'): deitado como sai do case (tampa em z = −0,094), disco encaixado se houver */
  function painelSolto(P, c) {
    const { obj } = c, W = CW, H = CH, pe = painelEst(obj);
    P.sub(0, 0, 0, { parte: 'painelSolto' }, (G) => painelCase(G, c, W, H, -0.094, pe.disco, 'painelSolto', { paraf: pe.paraf, fonte12: pe.fonte12, pref: 'parafS' }));
    if (pe.disco) desenharDisco(c, pe.disco, 0, DISCO_Y, -0.094 + 0.039 + 0.0735);
    if (pe.fonte12) fonteLigada(P, c, -0.034, H / 2, -0.094);
  }
  /** [300ª] tampa da frente solta (peça 'case-hd-tampa'): como sai do case (face de fora em z = +0,094) */
  function tampaSolta(P, c) { const te = tampaEst(c.obj); P.sub(0, 0, 0, { parte: 'tampaSolta' }, (G) => tampaFrente(G, c, CW, CH, CD / 2, te.paraf, 'parafS')); }
  /** [300ª] parafuso M3 × 4 mm solto (deitado, eixo em z) */
  function parafusoSolto(P, c) {
    const { K } = c, me = K.metal(0x26282c, 0.35);
    P.cil(0.0019, 0.0019, 0.0011, 0, 0.0019, -0.0021, me, { rx: Math.PI / 2, seg: 16 });
    P.caixa(0.0026, 0.0005, 0.0003, 0, 0.0019, -0.0028, K.plastico(0x050505), { semArred: true }); P.caixa(0.0005, 0.0026, 0.0003, 0, 0.0019, -0.0028, K.plastico(0x050505), { semArred: true });
    P.cil(0.0015, 0.0015, 0.004, 0, 0.0019, 0.0004, me, { rx: Math.PI / 2, seg: 12 });
    for (let i = 0; i < 6; i++) P.toro(0.0015, 0.00025, 0, 0.0019, -0.0012 + i * 0.0006, me, { segT: 4, seg: 12 });
  }

  // ─────────────────────────── fonte de parede 12 V ───────────────────────────
  function fonte12(P, c) {
    const { K } = c, pr = K.plastico(0x111214, 0.6);
    corpoFonte12(P, c);   /* [300ª] o corpo é o mesmo da fonte ligada no case */
    P.tubo([[0.036, 0.012, 0.01], [0.05, 0.006, 0.02], [0.07, 0.004, 0.0], [0.09, 0.004, -0.03], [0.11, 0.005, -0.01]], 0.0016, K.plastico(0x0d0d0f), { cabo: 1, curvo: true });
    P.cil(0.004, 0.0028, 0.014, 0.117, 0.005, -0.01, K.plastico(0x0d0d0f), { rz: Math.PI / 2 });
    P.cil(0.00275, 0.00275, 0.009, 0.128, 0.005, -0.01, K.metal(0xd4d8dd), { rz: Math.PI / 2 });
    void pr;
  }
  // ─────────────────────────── parafuso 6-32 ───────────────────────────
  function parafuso(P, c, cor) {
    const { K } = c, me = K.metal(cor, 0.3);
    P.cil(0.0046, 0.0046, 0.0007, 0, 0.00035, 0, me, { seg: 20 });
    P.cil(0.0032, 0.0032, 0.0026, 0, 0.002, 0, me, { seg: 6 });
    P.caixa(0.0036, 0.0003, 0.00075, 0, 0.0033, 0, K.plastico(0x2a2a2a), { semArred: true }); P.caixa(0.00075, 0.0003, 0.0036, 0, 0.0033, 0, K.plastico(0x2a2a2a), { semArred: true });
    P.cil(0.0017, 0.0017, 0.0064, 0, 0.0025, -0.0035, me, { rx: Math.PI / 2, seg: 12 });
    for (let i = 0; i < 7; i++) P.toro(0.0017, 0.00035, 0, 0.0025, -0.0008 - i * 0.00079, me, { segT: 4, seg: 12 });
  }

  // ─────────────────────────── registro ───────────────────────────
  reg('testador-fonte-atx', { rotulo: 'Testador de fonte ATX (24/20 pinos numa ponta, 8/4 na outra; PCIe, SATA, Molex) — funciona com a fonte avulsa', icone: '🔋', cat: 'eletronica', mao: true, nomeMao: 'o testador de fonte',
    modelos: {
      lcd: { rotulo: 'Testador com LCD (10,6 × 5,6 × 2,2 cm)', info: 'Fonte avulsa a até 1 m: E no cabeçote liga os plugues; E no corpo liga a chave I/O.', w: 0.15, d: 0.064, h: 0.023, build: (P, c) => testador(P, c, 'lcd') },
      aluminio: { rotulo: 'Testador de alumínio com LCD azul (12,7 × 6,4 × 1,6 cm)', info: 'Mostra +12 V1, +12 V2, +5 V, +3,3 V, −12 V, 5VSB e o PG (ms).', w: 0.17, d: 0.072, h: 0.017, build: (P, c) => testador(P, c, 'aluminio') },
      led: { rotulo: 'Testador simples de LEDs (9,2 × 4,6 × 2 cm)', info: 'Um LED por tensão (acende com a tensão presente) e o do PG.', w: 0.135, d: 0.054, h: 0.021, build: (P, c) => testador(P, c, 'led') },
    } });
  reg('case-hd-externo', { rotulo: 'Case de HD externo 3,5" USB 3.0 (alumínio; painel, disco e suporte removíveis)', icone: '💽', cat: 'eletronica', mao: true, nomeMao: 'o case de HD',
    modelos: {
      deitado: { rotulo: 'Case de HD 3,5" deitado (12,5 × 3,4 × 18,8 cm)', info: 'E na tampa de trás tira o painel (placa + disco).', w: 0.125, d: 0.19, h: 0.035, build: (P, c) => caseHd(P, c, false) },
      em_pe: { rotulo: 'Case de HD 3,5" em pé no suporte', info: 'E no suporte tira o suporte; E na tampa de trás tira o painel.', w: 0.065, d: 0.19, h: 0.13, build: (P, c) => caseHd(P, c, true) },
    } });
  reg('case-hd-painel', { rotulo: 'Painel do case de HD (tampa + placa-ponte SATA↔USB 3.0, com ou sem o disco)', icone: '🧩', cat: 'eletronica', mao: true, nomeMao: 'o painel do case de HD',
    modelos: { padrao: { rotulo: 'Painel do case de HD (12,5 × 3,4 cm)', info: 'E no disco tira o HD/SSD; com um HD/SSD na mão, E no conector SATA encaixa.', w: 0.125, d: 0.2, h: 0.034, build: (P, c) => painelSolto(P, c) } } });
  reg('suporte-case-hd', { rotulo: 'Suporte do case de HD (base com duas abas)', icone: '🧱', cat: 'eletronica', mao: true, nomeMao: 'o suporte',
    modelos: { padrao: { rotulo: 'Suporte de plástico (6,5 × 11 cm)', w: 0.065, d: 0.11, h: 0.034, build: (P, c) => suporte(P, c) } } });
  /* [300ª] peças novas do case: a tampa da frente e o parafuso M3 das tampas */
  reg('case-hd-tampa', { rotulo: 'Tampa da frente do case de HD (com a janela do LED e 2 parafusos M3)', icone: '🔲', cat: 'eletronica', mao: true, nomeMao: 'a tampa da frente do case',
    modelos: { padrao: { rotulo: 'Tampa da frente (12,5 × 3,4 cm)', info: 'E num parafuso desparafusa; com ela na mão, mire a frente aberta de um case (ou, com um case sem tampa na mão, mire a tampa).', w: 0.125, d: 0.2, h: 0.034, build: (P, c) => tampaSolta(P, c) } } });
  reg('parafuso-case-hd', { rotulo: 'Parafuso M3 × 4 mm de cabeça chata Phillips (tampas do case de HD)', icone: '🔩', cat: 'ferramentas', mao: true, nomeMao: 'o parafuso M3',
    modelos: { preto: { rotulo: 'Preto (o das tampas do case)', w: 0.004, d: 0.006, h: 0.004, build: (P, c) => parafusoSolto(P, c) } } });
  reg('fonte-12v-adaptador', { rotulo: 'Fonte de parede 12 V 2 A (plugue P4 5,5 × 2,1 mm)', icone: '🔌', cat: 'eletronica', mao: true, nomeMao: 'a fonte 12 V',
    modelos: { padrao: { rotulo: 'Fonte 12 V 2 A com cabo', w: 0.14, d: 0.06, h: 0.037, build: (P, c) => fonte12(P, c) } } });
  reg('parafuso-6-32', { rotulo: 'Parafuso 6-32 de fonte e chassi (cabeça sextavada com arruela, Phillips)', icone: '🔩', cat: 'ferramentas', mao: true, nomeMao: 'o parafuso',
    modelos: { zincado: { rotulo: 'Zincado amarelo', w: 0.0095, d: 0.012, h: 0.0045, build: (P, c) => parafuso(P, c, 0xc9b06a) }, niquelado: { rotulo: 'Niquelado', w: 0.0095, d: 0.012, h: 0.0045, build: (P, c) => parafuso(P, c, 0xc6cbd1) } } });

  // ─────────────────────────── interações (E) ───────────────────────────
  function caseObj(id) { const m = mapa(); return m && (m.objects || []).find((o) => o.id === id) || null; }
  function gravarCase(o, patch) { if (window.InfraTipos && InfraTipos.gravar) InfraTipos.gravar(o.id, 'caseHd', patch); }
  function regInteracoes() {
    const I = window.Interacao; if (!I || !I.registrar || I._bancada297) return !!(I && I._bancada297); I._bancada297 = true;
    I.registrar({ id: 'testador-fonte', prioridade: 32, alvo(m) {
      const o = m.obj; if (!o || o.tipo !== 'testador-fonte-atx' || m.dist > 2.6) return null; const st = o.testador || {};
      if (m.parte === 'cabosFonte' && st.fonte) return { rotulo: 'desconectar os plugues da fonte do testador', executar: () => { gravarT(o, { fonte: null, ligado: false }); toast('🔌 Plugues de 24 e de 8 pinos desconectados do testador.'); } };
      if ((m.parte === 'soquete24' || m.parte === 'soquete8') && !st.fonte) {
        const f = fontePerto(o, 1.0);
        if (!f) return { rotulo: 'ligar uma fonte (aproxime uma fonte ATX avulsa a até 1 m)', executar: () => toast('Ponha uma fonte ATX avulsa ("Fonte de alimentação com cabos") a até 1 m do testador — ou tire a fonte de um PC (E nela, pela traseira).', 'error') };
        return { rotulo: 'ligar o plugue de 24 pinos e o EPS de 8 pinos da fonte no testador', executar: () => { gravarT(o, { fonte: f.id, ligado: false }); toast('🔌 Fonte "' + (f.nome || 'ATX') + '" ligada ao testador (24 pinos numa ponta, 8 pinos na outra). E no testador liga a chave I/O.'); } };
      }
      if (st.fonte) return { rotulo: st.ligado ? 'desligar a fonte (chave I/O)' : 'ligar a fonte (chave I/O) e testar', executar: () => { gravarT(o, { ligado: !st.ligado }); if (!st.ligado) toast('⚡ O testador aterra o PS_ON: a fonte parte, a ventoinha gira e, depois do atraso do PWR_OK, o visor mostra as tensões.'); } };
      return null;
    } });
    I.registrar({ id: 'case-hd-partes', prioridade: 32, alvo(m, view) {
      const o = m.obj; if (!o || m.dist > 2.6) return null; const MI = window.MaoItens; if (!MI) return null; const v = view || V3();
      /* [300ª] parafuso de uma tampa (case, painel solto ou tampa solta) → mão */
      const pm = /^paraf([PTS])([01])$/.exec(m.parte || '');
      if (pm && /^case-hd-(externo|painel|tampa)$/.test(o.tipo)) {
        const i = +pm[2], ler = () => { const ox = caseObj(o.id) || o; return o.tipo === 'case-hd-externo' ? caseEst(ox)[pm[1] === 'P' ? 'parafP' : 'parafT'] : (o.tipo === 'case-hd-painel' ? painelEst(ox) : tampaEst(ox)).paraf; };
        const gravarP = (ox, val) => { const a = ler().slice(); a[i] = val; if (ox.tipo === 'case-hd-externo') gravarCase(ox, { [pm[1] === 'P' ? 'parafP' : 'parafT']: a }); else InfraTipos.gravar(ox.id, ox.tipo === 'case-hd-painel' ? 'painelHd' : 'tampaHd', { paraf: a }); };
        if (!ler()[i]) return null;
        return { rotulo: 'desparafusar o parafuso M3 da tampa ' + (pm[1] === 'T' || o.tipo === 'case-hd-tampa' ? 'da frente' : 'de trás'), executar: () => { gravarP(o, 0); MI.segurar(v, 'parafuso-case-hd', { modelo: 'preto', nome: 'Parafuso M3 do case de HD' }, { desfazer: () => { const ox = caseObj(o.id); if (ox) gravarP(ox, 1); } }); toast('🔩 Parafuso na mão — mire um furo vazio de uma tampa do case (alvo verde) e aperte E.'); } };
      }
      /* [300ª] plugue da fonte 12 V (no case ou no painel solto) → a fonte vai para a mão */
      if (m.parte === 'plugue12v' && (o.tipo === 'case-hd-externo' || o.tipo === 'case-hd-painel')) {
        const f = o.tipo === 'case-hd-externo' ? caseEst(o).fonte12 : painelEst(o).fonte12; if (!f) return null;
        const gravarF = (ox, val) => { if (ox.tipo === 'case-hd-externo') gravarCase(ox, { fonte12: val }); else InfraTipos.gravar(ox.id, 'painelHd', { fonte12: val }); };
        return { rotulo: 'tirar o plugue da fonte 12 V do pino P4', executar: () => { gravarF(o, null); MI.segurar(v, 'fonte-12v-adaptador', { modelo: f.modelo || 'padrao', nome: f.nome || 'Fonte 12 V' }, { desfazer: () => { const ox = caseObj(o.id); if (ox) gravarF(ox, f); } }); toast('🔌 Fonte 12 V na mão — mire o pino P4 de um painel de case (alvo verde) e aperte E.'); } };
      }
      if (o.tipo === 'case-hd-externo' && m.parte === 'painelCase') { const est = caseEst(o); if (!est.painel) return null;
        const leva = { disco: est.disco || null, paraf: est.parafP, fonte12: est.fonte12 || null };
        return { rotulo: 'tirar o painel de trás (placa-ponte' + (est.disco ? ' + disco' : '') + (est.fonte12 ? ' + fonte ligada' : '') + ')', executar: () => { gravarCase(o, { painel: false, disco: null, fonte12: null }); MI.segurar(v, 'case-hd-painel', { modelo: 'padrao', painelHd: leva, nome: 'Painel do case de HD' }, { desfazer: () => { const ox = caseObj(o.id); if (ox) gravarCase(ox, { painel: true, disco: leva.disco, parafP: leva.paraf, fonte12: leva.fonte12 }); } }); toast('🧩 Painel retirado — E deixa no cenário; mirando a boca de trás de um case sem painel, encaixa.'); } }; }
      /* [300ª] tampa da frente → mão */
      if (o.tipo === 'case-hd-externo' && m.parte === 'tampaFrente') { const est = caseEst(o); if (!est.tampa) return null;
        return { rotulo: 'tirar a tampa da frente', executar: () => { gravarCase(o, { tampa: false }); MI.segurar(v, 'case-hd-tampa', { modelo: 'padrao', tampaHd: { paraf: est.parafT }, nome: 'Tampa da frente do case de HD' }, { desfazer: () => { const ox = caseObj(o.id); if (ox) gravarCase(ox, { tampa: true, parafT: est.parafT }); } }); toast('🔲 Tampa da frente na mão — a frente do case fica aberta (dá para ver o disco). Mirando a frente aberta de um case, E encaixa.'); } }; }
      /* [300ª] disco dentro do case (visto pela frente aberta) → mão do PC */
      if (o.tipo === 'case-hd-externo' && m.parte === 'discoNoPainel' && window.PCSim3D) { const est = caseEst(o); if (!est.painel || !est.disco) return null; const disco = est.disco;
        return { rotulo: 'tirar o ' + (/ssd/.test(disco) ? 'SSD' : 'HD') + ' do conector SATA do painel', executar: () => { gravarCase(o, { disco: null }); PCSim3D.segurar(v, null, 'sata', disco, { tipo: 'externo', desfazer: () => { const ox = caseObj(o.id); if (ox) gravarCase(ox, { disco }); } }); } }; }
      if (o.tipo === 'case-hd-externo' && m.parte === 'suporteCase' && OD.modeloDe(o) === 'em_pe') return { rotulo: 'tirar o suporte (o case fica deitado)', executar: () => { mudarModelo(o, 'deitado'); MI.segurar(v, 'suporte-case-hd', { modelo: 'padrao', nome: 'Suporte do case de HD' }, { desfazer: () => { const ox = caseObj(o.id); if (ox) mudarModelo(ox, 'em_pe'); } }); toast('🧱 Suporte na mão — com um case deitado na mira, E põe o case em pé.'); } };
      if (o.tipo === 'case-hd-painel' && m.parte === 'discoNoPainel' && o.painelHd && o.painelHd.disco && window.PCSim3D) { const disco = o.painelHd.disco;
        return { rotulo: 'tirar o ' + (/ssd/.test(disco) ? 'SSD' : 'HD') + ' do conector SATA da placa', executar: () => { InfraTipos.gravar(o.id, 'painelHd', { disco: null }); PCSim3D.segurar(v, null, 'sata', disco, { tipo: 'externo', desfazer: () => { const ox = caseObj(o.id); if (ox) InfraTipos.gravar(ox.id, 'painelHd', { disco }); } }); } }; }
      return null;
    } });
    return true;
  }
  function mudarModelo(o, modelo) {
    const md = OD.REG[o.tipo] && OD.REG[o.tipo].modelos[modelo]; if (!md) return;
    const fn = (x) => { x.modelo = modelo; x.largura = md.w; x.profundidade = md.d; x.altura = md.h; };
    if (window.InfraTipos && InfraTipos.paraTodos) InfraTipos.paraTodos(o.id, fn); else fn(o);
    if (window.InfraTipos && InfraTipos.refazer) InfraTipos.refazer(o.id); if (window.InfraTipos && InfraTipos.salvar) InfraTipos.salvar();
  }
  /* encaixes para a mão (MaoItens) — [300ª] todas as peças do case montam umas nas outras (como os encaixes do gabinete):
       painel → boca de trás de um case sem painel · case → painel solto · tampa da frente → frente aberta · case → tampa solta ·
       suporte → case deitado · case → suporte solto · parafuso M3 → furo vazio (case, painel ou tampa soltos) · fonte 12 V → pino P4 livre.
     `w` = onde mirar; `pos`/`q` = onde o fantasma da peça fica (a origem do desenho dela) */
  function alvosMao(view, tipo) {
    const TIPOS = ['case-hd-painel', 'suporte-case-hd', 'case-hd-externo', 'case-hd-tampa', 'parafuso-case-hd', 'fonte-12v-adaptador'];
    const eng = view && view._engine, out = []; if (!eng || !eng._group || !TIPOS.includes(tipo)) return out; const T = eng.THREE;
    const maoD = window.MaoItens && MaoItens._m ? MaoItens._m.dados || {} : {};
    eng._group.children.forEach((root) => {
      const o = root.userData && root.userData.objRef; if (!o || !/^(case-hd-externo|case-hd-painel|case-hd-tampa|suporte-case-hd)$/.test(o.tipo)) return; root.updateMatrixWorld(true); const q = root.getWorldQuaternion(new T.Quaternion());
      const emPe = o.tipo === 'case-hd-externo' && OD.modeloDe(o) === 'em_pe';
      /* ponto do desenho do tubo (x, y, z) → local do objeto (em pé: o tubo está girado 90° em z dentro do suporte) */
      const L = (x, y, z) => emPe ? new T.Vector3(CH / 2 - y, 0.004 + CW / 2 + x, z) : new T.Vector3(x, y, z);
      const W_ = (x, y, z) => root.localToWorld(L(x, y, z)), qT = emPe ? q.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(0, 0, Math.PI / 2))) : q, origemT = root.localToWorld(L(0, 0, 0));
      if (o.tipo === 'case-hd-externo') {
        const est = caseEst(o);
        if (tipo === 'case-hd-painel' && !est.painel) out.push({ w: W_(0, CH / 2, -CD / 2), pos: origemT, q: qT, rotulo: 'boca de trás do case', acao: 'Encaixar o painel no case (a placa entra pelos trilhos)', encaixar: (d) => { const pe = painelEst(d); gravarCase(o, { painel: true, disco: pe.disco || null, parafP: pe.paraf, fonte12: pe.fonte12 || null }); toast('🧩 Painel encaixado no case' + (pe.disco ? ' (o disco entrou junto)' : '') + '.'); } });
        if (tipo === 'case-hd-tampa' && !est.tampa) out.push({ w: W_(0, CH / 2, CD / 2), pos: origemT, q: qT, rotulo: 'frente aberta do case', acao: 'Encaixar a tampa da frente (o lábio entra no tubo)', encaixar: (d) => { gravarCase(o, { tampa: true, parafT: tampaEst(d).paraf }); toast('🔲 Tampa da frente encaixada.'); } });
        if (tipo === 'parafuso-case-hd') {
          if (est.painel) est.parafP.forEach((p, i) => { if (!p) out.push({ w: W_(XP(i), CH / 2, -CD / 2 - 0.002), pos: W_(XP(i), CH / 2 - 0.0019, -CD / 2 + 0.0016), q: qT, rotulo: 'furo do parafuso do painel', acao: 'Parafusar no painel de trás', encaixar: () => { const a = caseEst(caseObj(o.id) || o).parafP.slice(); a[i] = 1; gravarCase(o, { parafP: a }); toast('🔩 Parafuso apertado no painel de trás.'); } }); });
          if (est.tampa) est.parafT.forEach((p, i) => { if (!p) out.push({ w: W_(XP(i), CH / 2, CD / 2 + 0.002), pos: W_(XP(i), CH / 2 - 0.0019, CD / 2 - 0.0016), q: qT.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(0, Math.PI, 0))), rotulo: 'furo do parafuso da tampa da frente', acao: 'Parafusar na tampa da frente', encaixar: () => { const a = caseEst(caseObj(o.id) || o).parafT.slice(); a[i] = 1; gravarCase(o, { parafT: a }); toast('🔩 Parafuso apertado na tampa da frente.'); } }); });
        }
        if (tipo === 'fonte-12v-adaptador' && est.painel && !est.fonte12) out.push({ w: W_(-0.034, CH / 2, -CD / 2 - 0.004), pos: W_(-0.034, CH / 2, -CD / 2 - 0.03), q, livre: true, rotulo: 'pino P4 de 12 V do case', acao: 'Ligar a fonte 12 V no pino P4 do painel', encaixar: (d) => { gravarCase(o, { fonte12: { modelo: d.modelo || 'padrao', nome: d.nome || 'Fonte 12 V' } }); toast('🔌 Fonte 12 V ligada no case.'); } });
        if (tipo === 'suporte-case-hd' && !emPe) out.push({ w: root.localToWorld(new T.Vector3(0, 0.02, 0)), q, rotulo: 'case deitado', acao: 'Pôr o case em pé no suporte', livre: true, encaixar: () => { mudarModelo(o, 'em_pe'); toast('🧱 Case em pé no suporte.'); } });
      }
      if (o.tipo === 'case-hd-painel') {
        const pe = painelEst(o);
        if (tipo === 'parafuso-case-hd') pe.paraf.forEach((p, i) => { if (!p) out.push({ w: root.localToWorld(new T.Vector3(XP(i), CH / 2, -0.096)), pos: root.localToWorld(new T.Vector3(XP(i), CH / 2 - 0.0019, -0.094 + 0.0016)), q, rotulo: 'furo do parafuso do painel', acao: 'Parafusar no painel', encaixar: () => { const a = painelEst(caseObj(o.id) || o).paraf.slice(); a[i] = 1; InfraTipos.gravar(o.id, 'painelHd', { paraf: a }); toast('🔩 Parafuso no painel.'); } }); });
        if (tipo === 'fonte-12v-adaptador' && !pe.fonte12) out.push({ w: root.localToWorld(new T.Vector3(-0.034, CH / 2, -0.098)), pos: root.localToWorld(new T.Vector3(-0.034, CH / 2, -0.124)), q, livre: true, rotulo: 'pino P4 do painel', acao: 'Ligar a fonte 12 V no pino P4 do painel', encaixar: (d) => { InfraTipos.gravar(o.id, 'painelHd', { fonte12: { modelo: d.modelo || 'padrao', nome: d.nome || 'Fonte 12 V' } }); toast('🔌 Fonte 12 V ligada no painel.'); } });
        if (tipo === 'case-hd-externo' && maoD.caseHd && maoD.caseHd.painel === false) out.push({ w: root.localToWorld(new T.Vector3(0, CH / 2, -0.094)), pos: root.localToWorld(new T.Vector3(0, 0, 0)), q, rotulo: 'painel solto', acao: 'Vestir o case no painel (a placa entra pelos trilhos)', encaixar: (d) => juntarCase(view, d, o, { painel: true, disco: pe.disco || null, parafP: pe.paraf, fonte12: pe.fonte12 || null }, '🧩 Case montado no painel.') });
      }
      if (o.tipo === 'case-hd-tampa') {
        const te = tampaEst(o);
        if (tipo === 'parafuso-case-hd') te.paraf.forEach((p, i) => { if (!p) out.push({ w: root.localToWorld(new T.Vector3(XP(i), CH / 2, CD / 2 + 0.002)), pos: root.localToWorld(new T.Vector3(XP(i), CH / 2 - 0.0019, CD / 2 - 0.0016)), q: q.clone().multiply(new T.Quaternion().setFromEuler(new T.Euler(0, Math.PI, 0))), rotulo: 'furo do parafuso da tampa', acao: 'Parafusar na tampa', encaixar: () => { const a = tampaEst(caseObj(o.id) || o).paraf.slice(); a[i] = 1; InfraTipos.gravar(o.id, 'tampaHd', { paraf: a }); toast('🔩 Parafuso na tampa.'); } }); });
        if (tipo === 'case-hd-externo' && maoD.caseHd && maoD.caseHd.tampa === false) out.push({ w: root.localToWorld(new T.Vector3(0, CH / 2, CD / 2)), pos: root.localToWorld(new T.Vector3(0, 0, 0)), q, rotulo: 'tampa solta', acao: 'Vestir o case na tampa da frente', encaixar: (d) => juntarCase(view, d, o, { tampa: true, parafT: te.paraf }, '🔲 Case montado na tampa da frente.') });
      }
      if (tipo === 'case-hd-externo' && o.tipo === 'suporte-case-hd') out.push({ w: root.localToWorld(new T.Vector3(0, 0.004, 0)), q, rotulo: 'suporte', acao: 'Encaixar o case no suporte', encaixar: (d) => { const v = view; MaoItens.tirarObjeto(v, o); const md = OD.REG['case-hd-externo'].modelos.em_pe; MaoItens.criarObjeto(v, Object.assign({}, JSON.parse(JSON.stringify(d)), { tipo: 'case-hd-externo', modelo: 'em_pe', x: o.x, y: o.y, piso: o.piso || 0, elevacao: o.elevacao || 0, angulo: o.angulo || 0, largura: md.w, profundidade: md.d, altura: md.h, nome: d.nome || 'Case de HD externo' })); toast('💽 Case encaixado no suporte.'); } });
    });
    return out;
  }
  /** [300ª] o case na mão "veste" uma peça solta (painel ou tampa): a peça sai do cenário e o case fica no lugar dela, com o estado juntado */
  function juntarCase(view, d, peca, patch, msg) {
    const v = view, md = OD.REG['case-hd-externo'].modelos[d.modelo === 'em_pe' ? 'em_pe' : 'deitado'];
    MaoItens.tirarObjeto(v, peca);
    MaoItens.criarObjeto(v, Object.assign({}, JSON.parse(JSON.stringify(d)), { tipo: 'case-hd-externo', modelo: d.modelo === 'em_pe' ? 'em_pe' : 'deitado', x: peca.x, y: peca.y, piso: peca.piso || 0, elevacao: peca.elevacao || 0, angulo: peca.angulo || 0, largura: md.w, profundidade: md.d, altura: md.h, nome: d.nome || 'Case de HD externo', caseHd: Object.assign({}, d.caseHd || {}, patch) }));
    toast(msg);
  }
  /* encaixes para a mão do PC (PCSim3D): HD/SSD → conector SATA de um painel sem disco (solto ou… só solto: o disco entra com o painel fora do case) */
  function encaixesDisco(m, view) {
    if (!m || m.familia !== 'sata') return []; const eng = view && view._engine, out = []; if (!eng || !eng._group) return out; const T = eng.THREE;
    const it = window.PCCatalogo && PCCatalogo.get('armaz', m.id); if (!it || (it.tipo !== 'hdd35' && it.tipo !== 'sata25' && it.tipo !== 'hdd25')) return out;
    eng._group.children.forEach((root) => { const o = root.userData && root.userData.objRef; if (!o || o.tipo !== 'case-hd-painel' || (o.painelHd && o.painelHd.disco)) return; root.updateMatrixWorld(true);
      out.push({ w: root.localToWorld(new T.Vector3(0, 0.0185, -0.094 + 0.039 + 0.0735)), q: root.getWorldQuaternion(new T.Quaternion()), rotulo: 'conector SATA do painel do case', aplicar: () => { InfraTipos.gravar(o.id, 'painelHd', { disco: m.id }); toast('💾 Disco encaixado no conector SATA da placa-ponte.'); } }); });
    /* [299ª] "Deve ser possível encaixar o HD/SSD ao painel do case. Não somente o painel do case ao case." — também com o painel JÁ dentro do
       case (sem disco): o disco entra pelo tubo e liga no conector da placa-ponte do painel */
    eng._group.children.forEach((root) => { const o = root.userData && root.userData.objRef; if (!o || o.tipo !== 'case-hd-externo') return; const est = caseEst(o); if (!est.painel || est.disco) return;
      root.updateMatrixWorld(true); const bb = new T.Box3().setFromObject(root); if (bb.isEmpty()) return;
      out.push({ w: bb.getCenter(new T.Vector3()), q: root.getWorldQuaternion(new T.Quaternion()), rotulo: 'dentro do case (conector SATA do painel)', aplicar: () => { gravarCase(o, { disco: m.id }); toast('💾 Disco encaixado no case (ligado no conector SATA do painel).'); } }); });
    return out;
  }

  function instalar() {
    const ok1 = regInteracoes();
    let ok2 = false; if (window.MaoItens && !MaoItens._bancada297) { MaoItens._bancada297 = true; MaoItens.registrarAlvos((v, tipo) => alvosMao(v, tipo)); ok2 = true; } else ok2 = !!(window.MaoItens && MaoItens._bancada297);
    let ok3 = false; if (window.PCSim3D) { PCSim3D.encaixesExternos = PCSim3D.encaixesExternos || []; if (!PCSim3D._bancada297) { PCSim3D._bancada297 = true; PCSim3D.encaixesExternos.push(encaixesDisco); } ok3 = true; }
    let ok4 = false; const E = window.EnvironmentTimeSystem; if (E && E.porQuadro) { if (!E._testador297) { E._testador297 = true; E.porQuadro.push((dt, v, eng) => { try { quadro(dt, v || V3(), eng || (V3() && V3()._engine)); } catch (e) { /* nunca derruba o laço */ } }); } ok4 = true; }
    return ok1 && ok2 && ok3 && ok4;
  }
  if (!instalar()) { document.addEventListener('DOMContentLoaded', instalar); setTimeout(instalar, 1500); setTimeout(instalar, 4000); }

  /* documentação (Objetos › documentação) */
  const DOCS = {
    'testador-fonte-atx': { r: 'Testador de fonte ATX (LCD, alumínio ou LEDs; marcas fictícias).', u: 'Os cabos de 24 e de 8 pinos saem da própria fonte (do passa-cabo) e correm DEITADOS na mesa até os plugues encaixados no testador. Com uma fonte ATX avulsa a até 1 m: E no cabeçote de 24 (ou de 8) pinos liga os dois plugues da fonte; E no corpo liga/desliga a chave I/O (o testador aterra o PS_ON); E nos plugues desconecta. Sem fonte por perto, E pega o testador.', m: 'LCD 10,6 × 5,6 × 2,2 cm; alumínio 12,7 × 6,4 × 1,6 cm; LEDs 9,2 × 4,6 × 2 cm. Cabeçotes Mini-Fit Jr (passo 4,2 mm).', faz: 'Cabeçotes 24 e 8 pinos com rampa da trava, cavidades quadradas/"D" e pinos; PCIe 6, SATA e Molex no lado; visor com +12 V1, +12 V2, +5 V, +3,3 V, −12 V, 5VSB e PG (ms); fios nas cores ATX; bipe de "fonte OK".' },
    'case-hd-externo': { r: 'Case de HD 3,5" USB 3.0 de alumínio (deitado ou em pé no suporte).', u: 'Todas as peças saem e encaixam umas nas outras (alvo verde, como no gabinete): E na tampa de trás tira o PAINEL (placa-ponte + disco + fonte ligada); E na tampa da frente tira a TAMPA DA FRENTE (a frente fica aberta e dá para tirar o disco por ela); E num parafuso desparafusa o PARAFUSO M3; E no plugue tira a FONTE 12 V; E no suporte tira o SUPORTE; E no corpo pega o case. Encaixes: painel → boca de trás; tampa → frente aberta; parafuso → furo vazio; fonte 12 V → pino P4; HD/SSD → dentro do case (conector SATA do painel); suporte → case deitado; e, com o CASE na mão, mire um suporte, um painel solto ou uma tampa solta.', m: '12,5 × 3,4 × 18,8 cm; HD 3,5" de 10,16 × 2,6 × 14,7 cm; parafusos M3 × 4 mm.', faz: 'Tubo de alumínio oco com trilhos e canais dos parafusos, tampa da frente com o lábio e a janela do LED, painel de trás com pino P4 12 V, botão, USB 3.0 tipo B e a placa-ponte com o conector SATA; 4 parafusos M3 de cabeça chata.' },
    'case-hd-painel': { r: 'Painel de trás do case de HD com a placa-ponte SATA↔USB 3.0.', u: 'E no disco tira o HD/SSD (vai para a mão como peça de PC); E num parafuso desparafusa; E no plugue tira a fonte 12 V. Com um HD/SSD na mão, mire o conector SATA; com um parafuso, um furo vazio; com a fonte 12 V, o pino P4. Com o painel na mão, mire a boca de trás de um case sem painel (ou, com o case na mão, mire o painel).', m: '12,5 × 3,4 cm (tampa) + placa de 3 cm.' },
    'case-hd-tampa': { r: 'Tampa da frente do case de HD (moldura com o lábio que entra no tubo, janela do LED e 2 parafusos M3).', u: 'E num parafuso desparafusa; com um parafuso na mão, mire o furo vazio. Com a tampa na mão, mire a frente aberta de um case; com um case sem tampa na mão, mire a tampa.', m: '12,5 × 3,4 × 0,6 cm + lábio de 4 mm.' },
    'parafuso-case-hd': { r: 'Parafuso M3 × 4 mm de cabeça chata Phillips, preto, das tampas do case de HD.', u: 'Com ele na mão, mire um furo vazio de uma tampa (no case, no painel solto ou na tampa solta) e aperte E.', m: 'Cabeça Ø 3,8 mm; rosca M3 (Ø 3 mm) × 4 mm.' },
    'suporte-case-hd': { r: 'Suporte de plástico do case de HD (base com duas abas).', u: 'Com ele na mão, E num case deitado põe o case em pé; com o case na mão, E no suporte encaixa.' },
    'fonte-12v-adaptador': { r: 'Fonte de parede 12 V 2 A com plugue P4 (5,5 × 2,1 mm).', u: 'Com ela na mão, mire o pino P4 do painel de um case de HD (no case ou solto) e aperte E: o plugue encaixa e o cabo corre até a fonte deitada atrás. E no plugue (ou no cabo) tira de novo.', m: '7,2 × 4,6 × 3,6 cm; plugue P4 Ø 5,5 mm.' },
    'parafuso-6-32': { r: 'Parafuso 6-32 UNC × 1/4" de fonte, tampa lateral e tampa de slot.', u: 'Peça miúda da bancada.', m: 'Cabeça sextavada de 1/4" (6,35 mm) com arruela de 9 mm; rosca de 3,5 mm × 6,4 mm.' },
  };
  const docs = () => { const D_ = window.ObjDocsDados && ObjDocsDados.D; if (!D_) return false; Object.keys(DOCS).forEach((k) => { D_[k] = Object.assign({}, D_[k] || {}, DOCS[k]); }); return true; };
  if (!docs()) { setTimeout(docs, 1500); document.addEventListener('DOMContentLoaded', () => setTimeout(docs, 600)); }
  window.ODBancadaHardware = { testador, caseHd, fonte12, parafuso, leituras, fonteEmUso, CORES24, CORES8, cabecote };
  window.TestadorFonte = { leituras, fonteEmUso, LCDS };
  void MM;
})();
