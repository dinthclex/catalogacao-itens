/* js/ar-condicionado-380.js — [380ª rodada] AR-CONDICIONADO: SIMPLIFICADO E DETALHADO EM TODOS, ALETAS E FLUXO DE AR (window.ArCond380)
 *
 * Pedido (verbatim): "Sobre os objetos ar condicionado, certifique-se de que todos tem suas versões 'Simplificado' e 'Detalhado'. Além de funcionarem de
 *   verdade. Os que tem hélice, a hélice deve girar. Os que tem a aleta que se movimenta para ir espalhando o ar devem funcionar de verdade sua
 *   movimentação (ao ligar, ao desligar e em funcionamento com as dinâmicas de ir espalhando o fluxo de ar). Certifique-se de que o modelo 'Simplificado'
 *   preserva as principais características e formas, recortes e posições das partes do modelo 'Detalhado'."
 *
 * O QUE ESTAVA ERRADO (fotografado na v1334):
 *  • cassete e piso-teto tinham um modelo só, com as aletas coladas (caixas fixas); o portátil não tinha interior nem grade, e as rodas não apareciam;
 *  • dutado: serpentina, turbinas e motor ficavam dentro de uma caixa maciça, e a boca de saída era um bloco fechado;
 *  • ar de janela: a frente era uma placa inteira com ripas em cima — o ar não tinha por onde sair;
 *  • split: a aleta fechada ficava deitada, 4 cm para fora da carcaça, e a boca do Simplificado era um desenho embaixo de uma caixa cheia;
 *  • Simplificados com outra cara: redonda sem a caixa lateral e sem as mãos-francesas, vertical sem as colunas e o painel, tampa das válvulas em outro lugar;
 *  • a aleta ia direto ao ângulo pedido, sem partida nem fim de curso, e o ar não aparecia.
 * COMO FICOU: cassete, piso-teto, portátil, dutado e split saem da MESMA função nos dois níveis (leve = sem interior e com menos faces), então as medidas, os
 *  recortes e a posição de cada parte são iguais por construção. As aletas têm motor de passo (velocidade constante): ao ligar, abrem e só então começam a
 *  varrer; ao desligar, a turbina perde embalo, as aletas voltam e fecham rente à carcaça. As verticais varrem para os lados. "Mostrar o fluxo de ar"
 *  desenha o ar saindo pela boca no ângulo em que a aleta estava quando ele saiu, por isso dá para ver o jato varrendo o ambiente.
 * CUSTO: as lâminas de um conjunto são UMA malha, inclinada por cisalhamento (não uma malha por lâmina); a mais de 20 m elas param; o fluxo só existe quando
 *  ligado e a menos de 14 m. JavaScript global puro; funciona em file:///. */
(function () {
  'use strict';
  const TAU = Math.PI * 2, PI = Math.PI, cl = (v, a, b) => Math.max(a, Math.min(b, v)), A2 = () => window.ArCond362, RAD = PI / 180;
  const plano = (P, T, w, h, mat, x, y, z, opc) => P.add(new T.PlaneGeometry(w, h), mat, x, y, z, opc || {});
  const hex = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0');
  /* ───────── texturas ───────── */
  const texAl = (K) => K.textura('ac380_al', (g, w, h) => { g.fillStyle = '#9aa1a8'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(40,44,48,0.55)'; for (let x = 0; x < w; x += 3) g.fillRect(x, 0, 1, h); g.fillStyle = 'rgba(140,96,60,0.4)'; for (let y = 10; y < h; y += 22) g.fillRect(0, y, w, 1); }, 128, 128, { roughness: 0.6, metalness: 0.3 });
  const texRipas = (K, chave, fundo, sombra, n) => K.textura('ac380_rp' + chave, (g, w, h) => { g.fillStyle = fundo; g.fillRect(0, 0, w, h); g.fillStyle = sombra; for (let i = 0; i < n; i++) g.fillRect(0, (i + 0.55) * h / n, w, h / n * 0.42); }, 64, 128);
  const texLos = (K) => K.textura('ac380_los', (g, w, h) => { g.fillStyle = '#7f868d'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1b1d20'; g.lineWidth = 3; for (let i = -w; i < w * 2; i += 12) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); } }, 256, 256, { roughness: 0.6 });
  const texGrade = (K, chave, fundo, rr, quad) => K.textura('ac380_gr' + chave, (g, w, h) => { if (quad) { g.fillStyle = fundo; g.fillRect(0, 0, w, h); } else g.clearRect(0, 0, w, h); const c = w / 2, R = rr * w; g.save(); g.beginPath(); g.arc(c, c, R, 0, TAU); g.clip(); g.clearRect(0, 0, w, h); g.restore(); g.strokeStyle = quad === 'claro' ? fundo : '#2f3337'; g.lineWidth = 2.5; for (let i = 1; i <= 8; i++) { g.beginPath(); g.arc(c, c, R * i / 8, 0, TAU); g.stroke(); } for (let i = 0; i < 12; i++) { const a = i * TAU / 12; g.beginPath(); g.moveTo(c, c); g.lineTo(c + Math.cos(a) * R, c + Math.sin(a) * R); g.stroke(); } g.fillStyle = quad === 'claro' ? fundo : '#2f3337'; g.beginPath(); g.arc(c, c, R * 0.13, 0, TAU); g.fill(); }, 256, 256, { alphaTest: 0.5, roughness: 0.5 });
  const texMarca = (K, nome, fundo, cor) => K.textura('ac380_mk' + nome + fundo, (g, w, h) => { g.fillStyle = fundo; g.fillRect(0, 0, w, h); g.fillStyle = cor; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nome, w / 2, h / 2 + 2); }, 160, 48);
  /* ───────── aletas: peça que gira (eixo x) ou conjunto de lâminas inclinado por cisalhamento ───────── */
  /** aleta motorizada: origem no eixo de giro; estende-se em +z. cfg = { fech, min, max } em rad (rotation.x) */
  function aleta(P, s, x, y, z, L, corda, mat, cfg, fora) {
    const q = P.sub(x, y, z, fora ? {} : { parte: 'aleta' }, (R) => { R.caixa(L, 0.004, corda, 0, 0, corda / 2, mat, { semArred: true, tinta: true }); });
    q.rotation.x = fora ? cfg.fech : s.ligado ? angDe(s, cfg) : cfg.fech; if (!fora) { q.userData.ac362 = 'flap'; q.userData.flap380 = cfg; } return q;
  }
  const angDe = (s, c) => c.min + (cl(+s.aleta || 45, 10, 85) - 10) / 75 * (c.max - c.min);
  /** lâminas verticais (varrem para os lados): uma malha só; a inclinação é x += k·z */
  function laminas(P, x, y, z, larg, h, prof, n, mat, fora) {
    const q = P.sub(x, y, z, fora ? {} : { parte: 'laminas' }, (R) => { for (let i = 0; i < n; i++) R.caixa(0.0025, h, prof, -larg / 2 + (i + 0.5) * larg / n, 0, 0, mat, { semArred: true }); });
    if (!fora) { q.userData.ac362 = 'laminas'; q.userData.flap380 = { cis: 'x', max: 0.7 }; } return q;
  }
  function cisalhar(n, k) { n.rotation.y = k * 1e-3; n.updateMatrix(); const e = n.matrix.elements; e[8] = k; n.matrixAutoUpdate = false; n.matrixWorldNeedsUpdate = true; }
  function helS(P, R, x, y, z, eixo, mat, vel, n) {
    P.sub(x, y, z, { gira: { eixo, vel }, parte: 'helice' }, (Q) => Q.sub(0, 0, 0, eixo === 'y' ? { rx: -PI / 2 } : {}, (q) => { n = n || 3; for (let i = 0; i < n; i++) { const a = i * TAU / n; q.caixa(R * 0.86, R * 0.52, 0.003, Math.cos(a) * R * 0.55, Math.sin(a) * R * 0.55, 0, mat, { rz: a, rx: 0, semArred: true }); } q.cil(R * 0.19, R * 0.19, 0.035, 0, 0, 0, mat, { rx: PI / 2, seg: 10 }); }));
  }
  /** retângulo com furos retangulares [[cx, cy, w, h]…] */
  function chapa(T, w, h, furos, r) { const s = new T.Shape(), x = w / 2, y = h / 2; if (r) { s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); } else { s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); s.closePath(); } (furos || []).forEach(([cx, cy, a, b]) => { const f = new T.Path(); f.moveTo(cx - a / 2, cy - b / 2); f.lineTo(cx - a / 2, cy + b / 2); f.lineTo(cx + a / 2, cy + b / 2); f.lineTo(cx + a / 2, cy - b / 2); f.closePath(); s.holes.push(f); }); return s; }
  /** perfil [[z, y]…] extrudado em x */
  function perfilX(P, T, pts, larg, x, mat, opc) { const s = new T.Shape(); pts.forEach(([z, y], i) => (i ? s.lineTo(z, y) : s.moveTo(z, y))); s.closePath(); const g = new T.ExtrudeGeometry(s, { depth: larg, bevelEnabled: false }); g.translate(0, 0, -larg / 2); g.rotateY(-PI / 2); P.add(g, mat, x, 0, 0, opc || {}); }

  /* ═════════ SPLIT (as duas versões usam esta boca e estas laterais) ═════════ */
  const bocaSplit = (H, D) => { const zb = D / 2 - 0.062, yb = 0.012, yt = H * 0.27; return { zb, yb, yt, corda: Math.hypot(D / 2 - 0.004 - zb, yt - yb), fech: -Math.atan2(yt - yb, D / 2 - 0.004 - zb), min: -0.2, max: 0.95 }; };
  function lateralSplit(P, c, mat) { const { T, W, H, D } = c, b = bocaSplit(H, D); [-1, 1].forEach((sx) => perfilX(P, T, [[-D / 2, 0], [b.zb, 0], [D / 2, b.yt], [D / 2, H], [-D / 2, H]], 0.014, sx * (W / 2 - 0.007), mat, { tinta: true })); }
  function splitS(P, c) {
    const { K, T, W, H, D } = c, s = A2().st(c.obj), branco = K.plastico(c.cor || 0xf3f4f3, 0.35), esc = K.plastico(0x2a2d31, 0.7), b = bocaSplit(H, D), w = W - 0.028;
    lateralSplit(P, c, branco);
    P.caixa(w, H - b.yt - 0.004, D - 0.004, 0, (H + b.yt) / 2, -0.002, branco, { semArred: true, tinta: true });          /* corpo, acima da boca */
    P.caixa(w, 0.018, D * 0.5, 0, 0.009, -D / 4, branco, { semArred: true, tinta: true });                                    /* fundo */
    P.caixa(w, b.yt - 0.014, 0.012, 0, (b.yt + 0.022) / 2, -D / 2 + 0.006, branco, { semArred: true });                       /* costas */
    plano(P, T, w, b.yt * 0.9, esc, 0, b.yt * 0.5, D * 0.02);                                                                /* fundo escuro da boca */
    plano(P, T, W - 0.06, 0.004, K.plastico(0xc3c8cc, 0.4), 0, H * 0.9, D / 2 - 0.0008);                                      /* emenda da tampa */
    plano(P, T, W - 0.06, D * 0.6, texRipas(K, 'spl', '#e9ebec', '#8f959b', 9), 0, H - 0.0014, D * 0.05, { rx: -PI / 2 });      /* grade de cima */
    plano(P, T, 0.06, 0.018, texMarca(K, 'Brisa', '#f3f4f3', '#7a8188'), -W / 2 + 0.07, H * 0.42, D / 2 + 0.0006);
    const vi = P.sub(W / 2 - 0.12, H * 0.45, D / 2 + 0.0008, {}, (R) => R.add(new T.PlaneGeometry(0.075, 0.028), K.tela(0x0b0f14), 0, 0, 0)); vi.userData.ac362 = 'visor';
    laminas(P, 0, 0.05, D * 0.16, W - 0.14, 0.05, 0.04, 7, K.plastico(0xdfe2e4, 0.4));
    aleta(P, s, 0, b.yb, b.zb, W - 0.04, b.corda, branco, b);
    P.tubo([[W / 2 - 0.12, H * 0.3, -D / 2 - 0.004], [W / 2 + 0.05, 0.04, -D / 2 - 0.012]], 0.011, K.plastico(0x2b2b2b, 0.9), { seg: 5 });   /* linhas de cobre isoladas */
    P.tubo([[-W / 2 + 0.05, 0.05, -D / 2 - 0.006], [-W / 2 + 0.03, -0.3, -D / 2 - 0.006]], 0.008, K.plastico(0x9aa0a6, 0.6), { seg: 5 });       /* dreno */
  }

  /* ═════════ CASSETE 4 VIAS ═════════ */
  const ORD_CAS = ['grelha', 'filtros', 'painel', 'bandeja', 'turbina'];
  function cassete(P, c, leve) {
    const { K, T, W, H, D } = c, s = A2().st(c.obj), k = A2()._kit, corpo = K.plastico(c.cor || 0xf4f5f5, 0.35), galv = K.pintado(0xa9afb5), esc = K.plastico(0x24272a, 0.8), Wc = W * 0.86, e = 0.004, yP = 0.03, hC = H - yP, lb = W * 0.6, r0 = W * 0.36, lv = 0.075, gr = W * 0.42;
    const peca = leve ? (n, f) => f(P, false) : k.Montador(P, c, ORD_CAS, s);
    /* gabinete de chapa: quatro lados e o fundo de cima (oco) */
    [0, 1, 2, 3].forEach((i) => { const a = i * PI / 2; P.caixa(Wc - (i % 2 ? 0 : 2 * e), hC, e, Math.sin(a) * (Wc / 2 - e / 2), yP + hC / 2, Math.cos(a) * (Wc / 2 - e / 2), galv, { ry: a, semArred: true }); });
    P.caixa(Wc - 2 * e, e, Wc - 2 * e, 0, H - e / 2, 0, galv, { semArred: true });
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { P.caixa(0.05, 0.02, 0.05, a * (Wc / 2 + 0.02), H * 0.7, b * Wc * 0.36, galv, { semArred: true }); P.cil(0.005, 0.005, 0.2, a * (Wc / 2 + 0.03), H * 0.7 + 0.1, b * Wc * 0.36, K.metal(0xb4b9bf, 0.45), { seg: 5 }); });   /* orelhas e tirantes da laje */
    P.caixa(0.05, 0.12, 0.16, Wc / 2 + 0.024, H * 0.55, 0, galv, { semArred: true });                                                    /* caixa das conexões */
    peca('painel', (Q) => {
      Q.extrudar(chapa(T, W, D, [[0, r0, lb, lv], [0, -r0, lb, lv], [r0, 0, lv, lb], [-r0, 0, lv, lb], [0, 0, gr, gr]], 0.03), yP, 0, yP / 2, 0, corpo, { rx: PI / 2, curva: leve ? 2 : 5, tinta: true });
      [0, 1, 2, 3].forEach((i) => { const a = i * PI / 2; plano(Q, T, lb, lv, esc, Math.sin(a) * r0, yP + 0.012, Math.cos(a) * r0, { rx: PI / 2, rz: -a }); });   /* garganta escura de cada saída */
      Q.sub(W * 0.27, -0.0006, D * 0.415, {}, (R) => R.add(new T.PlaneGeometry(0.075, 0.028), K.tela(0x0b0f14), 0, 0, 0, { rx: PI / 2 })).userData.ac362 = 'visor';
    });
    /* quatro aletas: eixo no lado de dentro da saída; fechadas ficam rentes ao painel */
    [0, 1, 2, 3].forEach((i) => { const a = i * PI / 2; P.sub(Math.sin(a) * (r0 - lv / 2 + 0.003), 0.004, Math.cos(a) * (r0 - lv / 2 + 0.003), { ry: a }, (Q) => { aleta(Q, s, 0, 0, 0, lb - 0.008, lv - 0.006, K.plastico(0xe3e6e8, 0.4), { fech: 0, min: 0.3, max: 1.05, fase: (i % 2) * PI }, !leve && s.desm > 2); }); });
    peca('grelha', (Q) => { if (leve) plano(Q, T, gr, gr, texRipas(K, 'cas', '#e6e8ea', '#8a9096', 16), 0, 0.003, 0, { rx: PI / 2 }); else { [0, 1, 2, 3].forEach((i) => { const a = i * PI / 2; Q.caixa(gr, 0.012, 0.014, Math.sin(a) * (gr / 2 - 0.007), 0.007, Math.cos(a) * (gr / 2 - 0.007), corpo, { ry: a, semArred: true }); }); for (let i = 0; i < 18; i++) Q.caixa(gr - 0.03, 0.002, 0.018, 0, 0.009, -gr / 2 + 0.03 + i * (gr - 0.06) / 17, corpo, { rx: 0.7, semArred: true }); } });
    if (leve) { P.caixa(gr, 0.002, gr, 0, 0.012, 0, esc, { semArred: true }); return; }
    peca('filtros', (Q) => Q.add(k.planoUV(T, gr - 0.01, gr - 0.01, 0.05, 0.05), k.texMalhaFiltro(K, T), 0, 0.021, 0, { rx: PI / 2 }));
    peca('turbina', (Q, fora) => {   /* turbina centrífuga (puxa por baixo, joga para os quatro lados) e o motor no teto do gabinete */
      const R = W * 0.2, hy = 0.12; k.motor(Q, c, 0.06, 0.07, 0, H - 0.056, 0, 'y');
      Q.sub(0, yP + 0.09, 0, fora ? {} : { gira: { eixo: 'y', vel: 12 }, parte: 'turbina' }, (q) => { const m = K.plastico(0x3a4046, 0.6); q.cil(R, R, 0.004, 0, hy / 2, 0, m, { seg: 28 }); q.toro(R, 0.006, 0, -hy / 2, 0, m, { rx: PI / 2, seg: 28, segT: 5 }); for (let i = 0; i < 9; i++) { const a = i * TAU / 9; q.caixa(0.003, hy, 0.09, Math.cos(a) * R * 0.8, 0, Math.sin(a) * R * 0.8, m, { ry: -a + 0.6, semArred: true }); } q.cil(0.03, 0.045, hy * 0.7, 0, hy * 0.15, 0, m, { seg: 14 }); });
      Q.cil(R * 0.95, R * 0.8, 0.03, 0, yP + 0.017, 0, K.plastico(0x55595e, 0.7), { aberto: true, seg: 28 });   /* bocal da entrada */
    });
    [0, 1, 2, 3].forEach((i) => { const a = i * PI / 2; k.serpentina(P, c, s, W * 0.52, hC * 0.72, 0.026, Math.sin(a) * W * 0.28, yP + hC * 0.52, Math.cos(a) * W * 0.28, { ry: a, ladoU: 1 }); });
    peca('bandeja', (Q) => [0, 1, 2, 3].forEach((i) => { const a = i * PI / 2; Q.caixa(W * 0.59 - (i % 2 ? 0.06 : 0), 0.016, 0.055, Math.sin(a) * W * 0.28, yP + 0.012, Math.cos(a) * W * 0.28, K.plastico(0xd8dadb, 0.8), { ry: a, semArred: true }); }));
    k.caixaEletrica(P, c, 0.14, 0.09, 0.05, -W * 0.27, yP + 0.08, Wc / 2 - 0.036); k.capacitor(P, c, -W * 0.36, yP + 0.09, Wc / 2 - 0.04);
  }

  /* ═════════ PISO-TETO ═════════ */
  const ORD_PT = ['grelha', 'filtros', 'tampa', 'bandeja', 'turbina'];
  function pisoteto(P, c, leve) {
    const { K, T, W, H, D } = c, s = A2().st(c.obj), k = A2()._kit, corpo = K.plastico(c.cor || 0xf4f5f5, 0.35), cinza = K.plastico(0xdfe2e4, 0.4), esc = K.plastico(0x24272a, 0.8), zb = D / 2 - 0.14, yn = 0.09, w = W - 0.05, corda = Math.hypot(0.138, yn), inc = Math.atan2(yn, 0.138);
    const peca = leve ? (n, f) => f(P, false) : k.Montador(P, c, ORD_PT, s), perf = [[-D / 2, 0.012], [-D / 2 + 0.03, 0], [zb, 0], [D / 2, yn], [D / 2, H - 0.05], [D / 2 - 0.05, H], [-D / 2, H]];
    [-1, 1].forEach((sx) => perfilX(P, T, perf, 0.025, sx * (W / 2 - 0.0125), corpo, { tinta: true }));                             /* tampas laterais */
    P.caixa(w, 0.005, D - 0.05, 0, H - 0.0025, -0.025, corpo, { semArred: true, tinta: true });                                      /* em cima (contra o teto) */
    P.caixa(w, H - 0.017, 0.005, 0, H / 2 + 0.0035, -D / 2 + 0.0025, corpo, { semArred: true });                                    /* costas */
    P.caixa(w, H - 0.05 - yn, 0.005, 0, (H - 0.05 + yn) / 2, D / 2 - 0.0025, corpo, { semArred: true, tinta: true });               /* frente */
    P.caixa(w, 0.005, 0.0707, 0, H - 0.0268, D / 2 - 0.0268, corpo, { rx: PI / 4, semArred: true, tinta: true });                    /* quina de cima */
    [-1, 1].forEach((sx) => P.caixa(0.05, 0.2, 0.05, sx * W * 0.4, H + 0.1, -D * 0.2, K.metal(0xb4b9bf, 0.45), { semArred: true }));   /* tirantes até a laje */
    const zg0 = -D / 2 + 0.05, zg1 = zg0 + D * 0.4;
    peca('tampa', (Q) => { Q.caixa(w, 0.005, zb - zg1, 0, 0.0025, (zb + zg1) / 2, corpo, { semArred: true, tinta: true }); Q.caixa(w, 0.005, zg0 + D / 2 - 0.028, 0, 0.0025, (zg0 - D / 2 + 0.028) / 2, corpo, { semArred: true, tinta: true });
      plano(Q, T, 0.08, 0.024, texMarca(K, 'Ártico', '#f4f5f5', '#7a8188'), -W / 2 + 0.14, H * 0.62, D / 2 + 0.0008); Q.sub(W / 2 - 0.14, H * 0.62, D / 2 + 0.0008, {}, (R) => R.add(new T.PlaneGeometry(0.075, 0.028), K.tela(0x0b0f14), 0, 0, 0)).userData.ac362 = 'visor'; });
    peca('grelha', (Q) => { if (leve) plano(Q, T, w, zg1 - zg0, texRipas(K, 'pt', '#e9ebec', '#7f858b', 12), 0, 0.003, (zg0 + zg1) / 2, { rx: PI / 2 }); else { const n = 14; for (let i = 0; i < n; i++) Q.caixa(w, 0.002, 0.016, 0, 0.008, zg0 + (i + 0.5) * (zg1 - zg0) / n, corpo, { rx: 0.7, semArred: true }); [-0.5, -0.17, 0.17, 0.5].forEach((f) => Q.caixa(0.012, 0.012, zg1 - zg0, f * (w - 0.012), 0.007, (zg0 + zg1) / 2, corpo, { semArred: true })); } });
    if (leve) P.caixa(w, 0.002, zg1 - zg0, 0, 0.014, (zg0 + zg1) / 2, esc, { semArred: true });
    perfilX(P, T, [[zb - 0.012, 0.005], [zb - 0.004, 0.005], [zb - 0.004, H * 0.5], [zb - 0.012, H * 0.5]], w, 0, esc);              /* fundo da boca */
    laminas(P, 0, yn * 0.62, zb + 0.055, w - 0.04, yn * 0.7, 0.05, leve ? 9 : 16, cinza);
    aleta(P, s, 0, 0.002, zb, w - 0.006, corda - 0.004, corpo, { fech: -inc, min: -inc + 0.25, max: 0.75 });
    if (leve) return;
    peca('filtros', (Q) => { const lw = w / 3 - 0.012; [-1, 0, 1].forEach((i) => Q.add(k.planoUV(T, lw, zg1 - zg0 - 0.02, 0.05, 0.05), k.texMalhaFiltro(K, T), i * w / 3, 0.022, (zg0 + zg1) / 2, { rx: PI / 2 })); });
    peca('turbina', (Q, fora) => {   /* dois caracóis com turbina de dupla entrada no mesmo eixo do motor */
      const y = H * 0.55, z = -D * 0.2, R = 0.075; k.motor(Q, c, 0.045, 0.12, 0, y, z, 'x'); Q.cil(0.007, 0.007, W * 0.72, 0, y, z, K.metal(0xb4b9bf, 0.35), { rz: PI / 2, seg: 8 });
      [-1, 1].forEach((sx) => { const x = sx * W * 0.24, Lc = W * 0.26; Q.add(new T.CylinderGeometry(R + 0.02, R + 0.02, Lc, 18, 1, true, PI * 0.35, PI * 1.45), K.pintado(0xc3c8cd), x, y, z, { rz: PI / 2 });
        Q.sub(x, y, z, fora ? {} : { gira: { eixo: 'x', vel: 18 }, parte: 'turbina' }, (q) => { const m = K.plastico(0x4b5157, 0.6); for (let i = 0; i < 18; i++) { const a = i * TAU / 18; q.caixa(Lc - 0.02, 0.0015, 0.028, 0, Math.cos(a) * R * 0.85, Math.sin(a) * R * 0.85, m, { rx: a + 0.6, semArred: true }); } [-0.5, 0, 0.5].forEach((f) => q.cil(R, R, 0.002, f * (Lc - 0.02), 0, 0, m, { rz: PI / 2, seg: 18 })); }); });
    });
    k.serpentina(P, c, s, W * 0.86, H * 0.82, 0.04, 0, H * 0.5, D * 0.1, { rx: -0.35, ladoU: 1 });
    peca('bandeja', (Q) => Q.caixa(w - 0.02, 0.012, 0.11, 0, 0.016, D * 0.12 - 0.03, K.plastico(0xd8dadb, 0.8), { semArred: true }));
    k.caixaEletrica(P, c, 0.05, 0.12, 0.14, W / 2 - 0.06, H * 0.55, -D * 0.28); k.capacitor(P, c, W / 2 - 0.06, H * 0.55 + 0.02, -D * 0.12);
  }

  /* ═════════ PORTÁTIL ═════════ */
  const ORD_POR = ['tampa', 'filtros', 'frente', 'traseira'];
  function portatil(P, c, leve) {
    const { K, T, W, H, D } = c, s = A2().st(c.obj), k = A2()._kit, corpo = K.plastico(c.cor || 0xf4f5f5, 0.35), cinza = K.plastico(0x9aa0a6, 0.5), esc = K.plastico(0x24272a, 0.8), yb = 0.045, e = 0.006, yS0 = H * 0.76, yS1 = H - 0.035, wS = W * 0.74;
    const peca = leve ? (n, f) => f(P, false) : k.Montador(P, c, ORD_POR, s);
    [[-1, 1], [1, 1], [1, -1], [-1, -1]].forEach(([a, b]) => { const x = a * (W / 2 - 0.05), z = b * (D / 2 - 0.05); P.cil(0.022, 0.022, 0.018, x, 0.022, z, K.borracha(), { rz: PI / 2, seg: leve ? 8 : 14 }); P.caixa(0.012, 0.02, 0.03, x + a * -0.017, 0.035, z, cinza, { semArred: true }); });   /* rodízios */
    P.caixa(W, 0.012, D, 0, yb + 0.006, 0, corpo, { semArred: true, tinta: true });
    [-1, 1].forEach((sx) => { P.caixa(e, H - yb - 0.012, D, sx * (W / 2 - e / 2), (H + yb + 0.012) / 2, 0, corpo, { semArred: true, tinta: true }); P.caixa(0.008, 0.03, 0.12, sx * (W / 2 + 0.003), H * 0.86, 0, cinza, { semArred: true }); });   /* lados e pegas */
    peca('frente', (Q) => { const hF = H - yb - 0.012; Q.extrudar(chapa(T, W - 2 * e, hF, [[0, (yS0 + yS1) / 2 - (H + yb + 0.012) / 2, wS, yS1 - yS0]]), e, 0, (H + yb + 0.012) / 2, D / 2 - e / 2, corpo, { tinta: true });
      plano(Q, T, 0.07, 0.021, texMarca(K, 'Polar', '#f4f5f5', '#7a8188'), 0, H * 0.62, D / 2 + 0.0008); plano(Q, T, W * 0.6, 0.004, cinza, 0, H * 0.56, D / 2 + 0.0008); });
    peca('traseira', (Q) => { const hF = H - yb - 0.012, yc = (H + yb + 0.012) / 2; if (leve) { Q.caixa(W - 2 * e, hF, e, 0, yc, -D / 2 + e / 2, corpo, { semArred: true, tinta: true }); [0.76, 0.19].forEach((f, i) => plano(Q, T, W * 0.72, H * (i ? 0.2 : 0.24), texRipas(K, 'por', '#e9ebec', '#7f858b', 9), 0, H * f + (i ? 0.03 : 0), -D / 2 - 0.0008, { ry: PI })); }
      else { Q.extrudar(chapa(T, W - 2 * e, hF, [[0, H * 0.76 - yc, W * 0.72, H * 0.24], [0, H * 0.19 + 0.03 - yc, W * 0.72, H * 0.2]]), e, 0, yc, -D / 2 + e / 2, corpo, { tinta: true }); [[0.76, 0.24, 0], [0.19, 0.2, 0.03]].forEach(([f, h, d]) => { for (let i = 0; i < 9; i++) Q.caixa(W * 0.72, 0.002, 0.014, 0, H * f + d - H * h / 2 + (i + 0.5) * H * h / 9, -D / 2 + 0.006, corpo, { rx: 0.6, semArred: true }); }); } });
    peca('tampa', (Q) => { Q.caixa(W - 2 * e, 0.012, D - 2 * e, 0, H - 0.008, 0, corpo, { semArred: true, tinta: true }); Q.caixa(W * 0.62, 0.006, D * 0.34, 0, H + 0.0006, -D * 0.1, cinza, { semArred: true }); Q.sub(0, H + 0.0042, -D * 0.12, {}, (R) => R.add(new T.PlaneGeometry(0.075, 0.028), K.tela(0x0b0f14), 0, 0, 0, { rx: -PI / 2 })).userData.ac362 = 'visor'; for (let i = 0; i < 4; i++) Q.caixa(0.018, 0.003, 0.012, -0.05 + i * 0.033, H + 0.0046, -D * 0.02, K.plastico(0xe5e7eb), { semArred: true }); });
    /* boca de saída (em cima, na frente): garganta, lâminas verticais e a aleta que fecha rente à frente */
    P.caixa(wS, yS1 - yS0 + 0.02, 0.004, 0, (yS0 + yS1) / 2, D / 2 - 0.075, esc, { semArred: true });
    laminas(P, 0, (yS0 + yS1) / 2, D / 2 - 0.045, wS - 0.03, yS1 - yS0 - 0.01, 0.035, leve ? 5 : 9, K.plastico(0xdfe2e4, 0.4));
    aleta(P, s, 0, yS0 + 0.003, D / 2 - 0.004, wS - 0.006, yS1 - yS0 - 0.006, corpo, { fech: -PI / 2, min: -1.05, max: 0.1 });
    /* mangueira do ar quente: sai por trás, com anéis */
    const pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8; pts.push([0, H * 0.45 + Math.sin(t * PI) * 0.38, -D / 2 - t * 0.8]); } const m = K.plastico(0xe0e2e3, 0.7); P.tubo(pts, 0.062, m, { curvo: true, seg: leve ? 8 : 14 }); P.cil(0.078, 0.078, 0.02, 0, H * 0.45, -D / 2 - 0.01, cinza, { rx: PI / 2, seg: leve ? 10 : 20 });
    if (leve) return;
    const V = pts.map((p) => new T.Vector3(...p)), cu = new T.CatmullRomCurve3(V); for (let i = 1; i < 30; i++) { const p = cu.getPointAt(i / 30), t = cu.getTangentAt(i / 30), g = new T.TorusGeometry(0.063, 0.004, 5, 16); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), t)); P.add(g, m, p.x, p.y, p.z); }
    peca('filtros', (Q) => [[0.76, 0.24, 0], [0.19, 0.2, 0.03]].forEach(([f, h, d]) => Q.add(k.planoUV(T, W * 0.72, H * h, 0.05, 0.05), k.texMalhaFiltro(K, T), 0, H * f + d, -D / 2 + 0.022, {})));
    P.caixa(W - 0.02, 0.006, D - 0.02, 0, H * 0.52, 0, K.plastico(0x7a8088, 0.7), { semArred: true });                                 /* divisória: frio em cima, quente embaixo */
    k.serpentina(P, c, s, W - 0.1, H * 0.34, 0.03, 0, H * 0.74, -D / 2 + 0.05, { ladoU: 1 }); k.serpentina(P, c, s, W - 0.1, H * 0.28, 0.03, 0, H * 0.22 + 0.02, -D / 2 + 0.05, { ladoU: -1 });
    k.motor(P, c, 0.035, 0.05, W * 0.36, H * 0.68, 0.01, 'x'); P.sub(-0.02, H * 0.68, 0.01, { gira: { eixo: 'x', vel: 20 }, parte: 'turbina' }, (q) => { const mm = K.plastico(0x4b5157, 0.6), R = 0.06, L = W * 0.6; for (let i = 0; i < 20; i++) { const a = i * TAU / 20; q.caixa(L, 0.0015, 0.024, 0, Math.cos(a) * R * 0.85, Math.sin(a) * R * 0.85, mm, { rx: a + 0.6, semArred: true }); } [-0.5, 0, 0.5].forEach((f) => q.cil(R, R, 0.002, f * L, 0, 0, mm, { rz: PI / 2, seg: 18 })); });
    k.motor(P, c, 0.035, 0.05, -W * 0.12, H * 0.27, 0.03, 'z'); P.sub(-W * 0.12, H * 0.27, -0.03, { gira: { eixo: 'z', vel: 16 }, parte: 'helice' }, (q) => k.helice(q, c, 0.1, 5, 'z', K.plastico(0x2b2d31, 0.5)));
    k.compressor(P, c, 0.055, 0.17, W * 0.27, yb + 0.012, 0.05, { descarga: [W * 0.3, H * 0.4, -D / 2 + 0.06] }); k.capacitor(P, c, W * 0.38, H * 0.58, D * 0.25); k.caixaEletrica(P, c, 0.12, 0.08, 0.05, -W * 0.28, H * 0.6, D * 0.18);
  }

  /* ═════════ DUTADO ═════════ */
  const ORD_DUT = ['filtros', 'tampa'];
  function dutado(P, c, leve) {
    const { K, T, W, H, D } = c, s = A2().st(c.obj), k = A2()._kit, galv = K.pintado(0xc3c8cd), esc = K.plastico(0x1d1f22, 0.9), e = 0.004, wB = W * 0.8, hB = H * 0.6;
    const peca = leve ? (n, f) => f(P, false) : k.Montador(P, c, ORD_DUT, s);
    P.caixa(W, e, D, 0, H - e / 2, 0, galv, { semArred: true }); [-1, 1].forEach((sx) => P.caixa(e, H - 2 * e, D, sx * (W / 2 - e / 2), H / 2, 0, galv, { semArred: true }));
    peca('tampa', (Q) => Q.caixa(W, e, D, 0, e / 2, 0, galv, { semArred: true }));                                                       /* fundo (tampa de serviço) */
    P.extrudar(chapa(T, W - 2 * e, H - 2 * e, [[0, 0, wB, hB]]), e, 0, H / 2, D / 2 - e / 2, galv, {}); P.extrudar(chapa(T, W - 2 * e, H - 2 * e, [[0, 0, wB, H * 0.7]]), e, 0, H / 2, -D / 2 + e / 2, galv, {});
    [[0, hB / 2, wB + 2 * e, e], [0, -hB / 2, wB + 2 * e, e], [wB / 2 + e / 2, 0, e, hB - e], [-wB / 2 - e / 2, 0, e, hB - e]].forEach(([x, y, a, b]) => P.caixa(a, b, 0.06, x, H / 2 + y, D / 2 + 0.03, galv, { semArred: true }));   /* colarinho oco */
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([a, b]) => { P.caixa(0.04, e, 0.05, a * (W / 2 + 0.02), H - 0.02, b * D * 0.38, galv, { semArred: true }); P.cil(0.005, 0.005, 0.2, a * (W / 2 + 0.025), H + 0.08, b * D * 0.38, K.metal(0xb4b9bf, 0.45), { seg: 5 }); });
    P.caixa(0.05, 0.12, 0.16, W / 2 + 0.024, H * 0.55, -D * 0.2, galv, { semArred: true }); [0, 0.04].forEach((d) => P.cil(0.009, 0.009, 0.06, W / 2 + 0.03, H * 0.28 + d, D * 0.1, K.metal(0xc8a246, 0.32), { rz: PI / 2, seg: 8 })); P.cil(0.012, 0.012, 0.05, -W / 2 - 0.024, 0.05, D * 0.1, K.plastico(0x9aa0a6), { rz: PI / 2, seg: 8 });
    peca('filtros', (Q) => Q.add(k.planoUV(T, wB, H * 0.7, 0.05, 0.05), k.texMalhaFiltro(K, T), 0, H / 2, -D / 2 - 0.002, { ry: PI }));
    const tur = (x, L, n, seg) => P.sub(x, H * 0.5, -D * 0.2, { gira: { eixo: 'x', vel: 20 }, parte: 'turbina' }, (q) => { const m = K.plastico(0x4b5157, 0.6), R = H * 0.3; for (let i = 0; i < n; i++) { const a = i * TAU / n; q.caixa(L, 0.0015, R * 0.4, 0, Math.cos(a) * R * 0.85, Math.sin(a) * R * 0.85, m, { rx: a + 0.6, semArred: true }); } [-0.5, 0.5].forEach((f) => q.cil(R, R, 0.002, f * L, 0, 0, m, { rz: PI / 2, seg })); });
    if (leve) { plano(P, T, W - 0.02, H - 0.02, texAl(K), 0, H / 2, D * 0.1); plano(P, T, W - 0.02, H - 0.02, esc, 0, H / 2, D * 0.1 - 0.002, { ry: PI }); [-1, 1].forEach((sx) => tur(sx * W * 0.22, W * 0.25, 8, 10)); P.cil(0.05, 0.05, 0.12, 0, H * 0.5, -D * 0.2, K.pintado(0x3a3e42), { rz: PI / 2, seg: 10 }); return; }
    k.serpentina(P, c, s, W * 0.9, H * 0.84, 0.04, 0, H / 2, D * 0.1, {}); [-1, 1].forEach((sx) => { tur(sx * W * 0.22, W * 0.25, 20, 20); P.add(new T.CylinderGeometry(H * 0.36, H * 0.36, W * 0.27, 18, 1, true, PI * 0.35, PI * 1.4), galv, sx * W * 0.22, H * 0.5, -D * 0.2, { rz: PI / 2 }); });
    k.motor(P, c, 0.05, 0.12, 0, H * 0.5, -D * 0.2, 'x'); P.cil(0.007, 0.007, W * 0.7, 0, H * 0.5, -D * 0.2, K.metal(0xb4b9bf, 0.35), { rz: PI / 2, seg: 8 }); k.caixaEletrica(P, c, 0.12, 0.1, 0.05, W / 2 - 0.09, H * 0.5, -D / 2 + 0.05); k.capacitor(P, c, W / 2 - 0.05, H * 0.4, -D * 0.1); P.caixa(W * 0.92, 0.012, 0.1, 0, 0.012, D * 0.1, K.plastico(0x7a8088, 0.7), { semArred: true });
  }

  /* ═════════ JANELA: frente com as duas bocas (entra embaixo, sai em cima) ═════════ */
  function frenteJanela(P, c, leve) {
    const { K, T, W, H, D } = c, corpo = K.plastico(c.cor || 0xf1f0ea, 0.4), wB = W * 0.6, xB = -W * 0.14, yE = H * 0.36, hE = H * 0.54, yS = H * 0.79, hS = H * 0.2, z = D / 2 - 0.006, lis = K.plastico(0xdcdfe1);
    P.extrudar(chapa(T, W - 0.01, H - 0.01, [[xB, yE - H / 2, wB, hE], [xB, yS - H / 2, wB, hS]], 0.012), 0.028, 0, H / 2, z, corpo, { curva: 2, tinta: true });
    if (leve) plano(P, T, wB, hE, texRipas(K, 'jan', '#e9ebec', '#80868c', 12), xB, yE, z + 0.006); else for (let i = 0; i < 12; i++) P.caixa(wB, 0.004, 0.016, xB, yE - hE / 2 + (i + 0.5) * hE / 12, z + 0.004, lis, { rx: -0.5, semArred: true });
    P.caixa(wB, hS, 0.003, xB, yS, z - 0.012, K.plastico(0x24272a, 0.8), { semArred: true }); laminas(P, xB, yS, z + 0.004, wB - 0.02, hS - 0.008, 0.018, leve ? 7 : 12, lis);
    P.caixa(W * 0.22, H * 0.7, 0.008, W * 0.33, H * 0.55, D / 2 + 0.011, K.plastico(0xe9ebec), { semArred: true }); [0, 1].forEach((i) => P.cilDeitado(0.016, 0.014, 'z', W * 0.33, H * 0.72 - i * H * 0.22, D / 2 + 0.02, K.plastico(0x9aa0a6), { seg: leve ? 10 : 18 }));
    plano(P, T, 0.07, 0.02, texMarca(K, 'Brisa', '#e9ebec', '#7a8188'), W * 0.33, H * 0.27, D / 2 + 0.0156);
  }
  function janelaS(P, c, o) {
    const { K, T, W, H, D } = c, gab = K.pintado(0xd7dbde); frenteJanela(P, c, true);
    P.caixa(W, 0.008, D - 0.02, 0, H - 0.004, -0.01, gab, { semArred: true, tinta: true }); P.caixa(W - 0.016, 0.012, D - 0.02, 0, 0.006, -0.01, K.metal(0xa9aeb4, 0.5), { semArred: true });
    [-1, 1].forEach((sx) => { P.caixa(0.008, H - 0.008, D - 0.02, sx * (W / 2 - 0.004), H / 2 - 0.004, -0.01, gab, { semArred: true, tinta: true }); plano(P, T, D * 0.35, 0.27, K.textura('ac380_vent', (g, w, h) => { g.fillStyle = '#d7dbde'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b2d2e'; for (let i = 0; i < 6; i++) g.fillRect(0, h * (0.07 + i * 0.166), w, h * 0.06); }, 64, 128), sx * (W / 2 + 0.0008), H * 0.25 + 0.112, -D * 0.22, { ry: sx * PI / 2 }); });
    plano(P, T, W - 0.02, H - 0.024, texAl(K), 0, H / 2 + 0.002, -D / 2 + 0.014, { ry: PI });
    P.caixa(W - 0.02, H - 0.03, 0.004, 0, H / 2, D * 0.08, K.plastico(0x2f3337, 0.8), { semArred: true });
    helS(P, Math.min(H * 0.4, W * 0.3), -W * 0.12, H * 0.5, -D / 2 + 0.09, 'z', K.metal(0x9aa0a6, 0.4), 15, 4);
    if (o && o.caixa) P.caixa(W + 0.1, 0.025, 0.32, 0, -0.0125, -D / 2 + 0.12, K.madeira(0x6b4a2e), { semArred: true });
  }

  /* ═════════ CONDENSADORAS (simplificadas) ═════════ */
  function suporteS(P, K, W, D) { const m = K.pintado(0x6b6f74), zW = -D / 2 - 0.05, L = D + 0.07, hm = 0.4, t = 0.03; [-1, 1].forEach((sx) => { const x = sx * (W / 2 - 0.1), a = Math.atan2(hm - t, L - 0.08); P.caixa(t, t, L, x, -t / 2, zW + L / 2, m, { semArred: true }); P.caixa(t, hm - t, t, x, -t - (hm - t) / 2, zW + t / 2, m, { semArred: true }); P.caixa(t * 0.8, t * 0.8, Math.hypot(hm - t, L - 0.08), x, -hm / 2, zW + (L - 0.08) / 2, m, { rx: -a, semArred: true }); }); }
  function condS(P, c, o) {
    const { K, T, W, H, D } = c, corp = c.cor || 0xeceeee, css = hex(corp), corpo = K.plastico(corp, 0.45), galv = K.metal(0xb4b9bf, 0.45), hb = 0.045, nH = o.helices || 1, s = A2().st(c.obj);
    const xDiv = W / 2 - Math.max(0.18, W * 0.3), Wf = xDiv + W / 2, hInt = H - hb - 0.012, alt = hInt / nH, al = texAl(K);
    P.caixa(W, 0.012, D, 0, hb - 0.006, 0, galv, { semArred: true }); [-1, 1].forEach((sx) => P.caixa(0.06, hb - 0.012, D + 0.04, sx * (W / 2 - 0.09), (hb - 0.012) / 2, 0, K.pintado(0x5c6167), { semArred: true }));
    P.caixa(W + 0.006, 0.012, D + 0.006, 0, H - 0.006, 0, corpo, { semArred: true, tinta: true });
    P.caixa(W / 2 - xDiv, hInt, D, (xDiv + W / 2) / 2, hb + hInt / 2, 0, corpo, { semArred: true, tinta: true });
    P.caixa(Wf - 0.004, hInt, 0.02, -W / 2 + Wf / 2 + 0.002, hb + hInt / 2, -D / 2 + 0.012, al, { semArred: true }); P.caixa(0.02, hInt, D - 0.03, -W / 2 + 0.012, hb + hInt / 2, 0.007, al, { semArred: true });   /* serpentina em L */
    for (let k = 0; k < nH; k++) {
      const yc = hb + alt * (k + 0.5), xg = -W / 2 + Wf / 2 + 0.01, R = Math.min(alt, Wf) * 0.39, sh = new T.Shape(), ho = new T.Path(), a = Wf / 2, b = alt / 2; sh.moveTo(-a - 0.01, -b); sh.lineTo(a - 0.01, -b); sh.lineTo(a - 0.01, b); sh.lineTo(-a - 0.01, b); sh.closePath(); ho.absarc(0, 0, R + 0.014, 0, TAU, true); sh.holes.push(ho);
      P.extrudar(sh, 0.008, xg, yc, D / 2 - 0.004, corpo, { curva: 9, tinta: true }); plano(P, T, 2 * R + 0.028, 2 * R + 0.028, texGrade(K, 'c', '#2a2c30', 0.5), xg, yc, D / 2 + 0.003);
      const esc = K.plastico(0x2b2d31, 0.5); P.cil(0.012, 0.012, D * 0.4, xg, yc, -D * 0.12, galv, { rx: PI / 2, seg: 6 }); P.caixa(0.012, alt * 0.9, 0.012, xg, yc, -D * 0.3, galv, { semArred: true });
      helS(P, R, xg, yc, D / 2 - 0.05, 'z', esc, 13);
    }
    plano(P, T, 0.1, 0.03, texMarca(K, o.marca || 'Polar', css, '#5b6168'), W / 2 - 0.12, hb + hInt - 0.06, D / 2 + 0.0008);
    P.caixa(0.016, 0.14, 0.11, W / 2 + 0.006, hb + 0.09, D / 2 - 0.07, corpo, { semArred: true, tinta: true }); P.caixa(0.01, 0.03, 0.08, W / 2 + 0.003, H * 0.7, 0, K.plastico(0x9aa0a6), { semArred: true });   /* tampa das válvulas e pega, na lateral */
    if (o.suporte || s.suporte) suporteS(P, K, W, D);
  }
  function vertS(P, c) {
    const { K, T, W, H, D } = c, corpo = K.pintado(0xd8d6cf), hb = 0.06, hT = 0.1, hC = H - hb - hT - 0.02, R = Math.min(W, D) * 0.42, los = texLos(K);
    P.caixa(W, 0.02, D, 0, hb - 0.01, 0, K.metal(0xb4b9bf, 0.45), { semArred: true }); [-1, 1].forEach((sx) => P.caixa(0.06, hb - 0.02, D, sx * (W / 2 - 0.05), (hb - 0.02) / 2, 0, K.pintado(0x6b4f3a), { semArred: true }));
    [[0, D / 2, 0, W], [0, -D / 2, PI, W], [W / 2, 0, PI / 2, D], [-W / 2, 0, -PI / 2, D]].forEach(([x, z, ry, l]) => P.caixa(l - 0.036, hC, 0.012, x * 0.98, hb + hC / 2 + 0.01, z * 0.98, los, { ry, semArred: true }));
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => P.caixa(0.035, H - hb - 0.012, 0.035, a * (W / 2 - 0.0175), hb + (H - hb - 0.012) / 2, b * (D / 2 - 0.0175), corpo, { semArred: true }));
    P.caixa(0.2, H - hb - 0.02, 0.012, W / 2 - 0.12, hb + (H - hb) / 2, D / 2 + 0.008, corpo, { semArred: true, tinta: true }); plano(P, T, 0.12, 0.035, texMarca(K, 'Ártico', '#d8d6cf', '#8a2b20'), W / 2 - 0.12, H - 0.12, D / 2 + 0.0148);
    [0, 0.05].forEach((d) => P.cil(0.01, 0.01, 0.05, W / 2 + 0.024, hb + 0.08 + d, D / 2 - 0.06, K.metal(0xc8a246, 0.32), { rz: PI / 2, seg: 6 }));
    const sh = chapa(T, W, D), ho = new T.Path(); ho.absarc(0, 0, R + 0.02, 0, TAU, true); sh.holes.push(ho); P.extrudar(sh, 0.012, 0, H - 0.006, 0, corpo, { rx: PI / 2, curva: 9, tinta: true });
    P.cil(R + 0.02, R + 0.03, hT, 0, H - hT / 2 - 0.012, 0, corpo, { aberto: true, seg: 18 }); plano(P, T, 2 * R + 0.06, 2 * R + 0.06, texGrade(K, 'v', '#2a2c2e', 0.5), 0, H + 0.004, 0, { rx: -PI / 2 });
    P.caixa(W * 0.9, 0.004, D * 0.9, 0, hb + 0.03, 0, K.plastico(0x1d1f22, 0.9), { semArred: true }); P.cil(0.07, 0.07, 0.09, 0, H - 0.06, 0, K.pintado(0x3a3e42), { seg: 10 }); helS(P, R, 0, H - 0.15, 0, 'y', K.metal(0x8f969c, 0.4), 11);
  }
  function redS(P, c) {
    const { K, T, W, H, D } = c, r = Math.min(W - 0.12, D) / 2, xc = -0.06, branco = K.plastico(c.cor || 0xeeeeec, 0.45), hC = H - 0.14;
    P.cil(r + 0.01, r + 0.01, 0.05, xc, 0.025, 0, branco, { seg: 18 }); P.add(new T.CylinderGeometry(r, r, hC, 18, 1, true), texLos(K), xc, 0.05 + hC / 2, 0, {});
    P.cil(r + 0.012, r + 0.012, 0.09, xc, H - 0.05, 0, branco, { aberto: true, seg: 18, tinta: true }); P.cil(r - 0.004, r - 0.004, 0.004, xc, H - 0.16, 0, K.plastico(0x1d1f22, 0.9), { seg: 18 });
    P.add(new T.CircleGeometry(r + 0.01, 18), texGrade(K, 'r' + hex(c.cor || 0xeeeeec), hex(c.cor || 0xeeeeec), 0.5, 'claro'), xc, H - 0.012, 0, { rx: -PI / 2 });
    P.cil(0.045, 0.045, 0.06, xc, H - 0.05, 0, K.pintado(0x3a3e42), { seg: 10 }); helS(P, r - 0.04, xc, H - 0.12, 0, 'y', K.plastico(0x2b2d31), 12);
    P.caixa(0.13, H - 0.1, 0.18, W / 2 - 0.065, (H - 0.1) / 2 + 0.05, 0, branco, { semArred: true, tinta: true }); [0, 0.05].forEach((d) => P.cil(0.01, 0.01, 0.05, W / 2 + 0.024, 0.12 + d, 0.04, K.metal(0xc8a246, 0.32), { rz: PI / 2, seg: 6 }));
    suporteS(P, K, W * 0.8, D);
  }

  /* ═════════ quem usa o quê ═════════ */
  const SIMPLES = {
    condensadora_vertical: vertS, condensadora_redonda: redS, condensadora_suporte: (P, c) => condS(P, c, { suporte: true }), vrf2: (P, c) => condS(P, c, { helices: 2, marca: 'Polar VRF' }), condensadora12: (P, c) => condS(P, c, {}),
    janela_caixa: (P, c) => janelaS(P, c, { caixa: true }), janela10: (P, c) => janelaS(P, c, {}), dutado: (P, c) => dutado(P, c, true), portatil: (P, c) => portatil(P, c, true), cassete: (P, c) => cassete(P, c, true), pisoteto36: (P, c) => pisoteto(P, c, true),
  };
  const DETALHADOS = { cassete: { build: (P, c) => cassete(P, c, false), tipo362: 'cassete' }, pisoteto36: { build: (P, c) => pisoteto(P, c, false), tipo362: 'pisoteto' }, portatil: { build: (P, c) => portatil(P, c, false), tipo362: 'portatil' }, dutado: { build: (P, c) => dutado(P, c, false), tipo362: 'dutado' } };
  const ORDENS = { cassete: ORD_CAS, pisoteto36: ORD_PT, portatil: ORD_POR, dutado: ORD_DUT };
  const simplesDe = (k) => (/^split/.test(k) ? splitS : SIMPLES[k] || null);

  /* ═════════ movimento das aletas: abre, varre, volta e fecha ═════════ */
  const PASSO = 0.42;   /* rad/s do motor de passo (uns 24° por segundo) */
  const SITU = new WeakMap();
  function situacao(o, s, dt) { let S = SITU.get(o); if (!S) { S = { k: s.ligado ? 1 : 0, t: 0, q: 0 }; SITU.set(o, S); } const q = Math.floor(performance.now() / 8); if (S.q !== q) { S.q = q; S.t += dt; S.lig = s.ligado; if (s.ligado) S.fim = 1.6; else S.fim = Math.max(0, (S.fim || 0) - dt); } return S; }
  /** e = { x: nó, o: objeto } — chamado a cada quadro por js/ar-condicionado-362.js */
  function animar(e, s, dt) {
    const n = e.x, c = n.userData.flap380, S = situacao(e.o, s, dt), aberta = s.ligado || S.fim > 0;   /* ao desligar, espera a turbina perder embalo (1,6 s) e só então fecha */
    if (c.cis) { const alvo = !s.ligado ? 0 : s.swingH !== false && s.swing ? c.max * Math.sin(S.t * 0.55 + (c.fase || 0)) : 0; const k0 = e.k == null ? 0 : e.k; let k = k0 + cl(alvo - k0, -0.6 * dt, 0.6 * dt); if (Math.abs(k - k0) < 1e-5 && e.k != null) return; e.k = k; cisalhar(n, k); return; }
    const r = n.rotation.x; let alvo = c.fech; if (aberta) { if (s.ligado && s.swing) { if (!e.varre && Math.abs(r - angDe(s, c)) > 0.02) alvo = angDe(s, c); else { if (!e.varre) { e.varre = true; e.t = Math.asin(cl(2 * (r - c.min) / (c.max - c.min) - 1, -1, 1)); } e.t += dt * 2 * PASSO / (c.max - c.min) * 1.4; alvo = c.min + (c.max - c.min) * (0.5 + 0.5 * Math.sin(e.t)); } } else { e.varre = false; alvo = s.ligado ? angDe(s, c) : r; } } else e.varre = false;
    const v = e.varre ? 1.2 : PASSO * (aberta ? 1 : 1.3), d = cl(alvo - r, -v * dt, v * dt); if (Math.abs(d) > 1e-5) n.rotation.x = r + d;
  }

  /* ═════════ fluxo de ar (opcional) ═════════ */
  const FX = new Map(); let TXF = null;
  const texF = (T) => { if (TXF) return TXF; const cv = document.createElement('canvas'); cv.width = cv.height = 32; const g = cv.getContext('2d'), r = g.createRadialGradient(16, 16, 1, 16, 16, 15); r.addColorStop(0, 'rgba(255,255,255,.9)'); r.addColorStop(0.5, 'rgba(255,255,255,.35)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); cv._fica379 = true; return (TXF = new T.CanvasTexture(cv)); };
  /** bocas de cada modelo: [centro, direção base (yaw), largura, altura do vão, alcance, aleta?] no espaço do objeto */
  function bocas(o, W, H, D) {
    const t = A2().tipoDe(o), m = o.modelo; if (t === 'split') return [{ p: [0, 0.05, D / 2], ry: 0, w: W * 0.85, v: 2.6 }]; if (t === 'pisoteto') return [{ p: [0, 0.03, D / 2 - 0.05], ry: 0, w: W * 0.85, v: 3.4 }]; if (t === 'cassete') return [0, 1, 2, 3].map((i) => ({ p: [Math.sin(i * PI / 2) * W * 0.4, -0.02, Math.cos(i * PI / 2) * W * 0.4], ry: i * PI / 2, w: W * 0.55, v: 2.2, i }));
    if (t === 'portatil') return [{ p: [0, H * 0.87, D / 2], ry: 0, w: W * 0.7, v: 2.4 }, { p: [0, H * 0.45, -D / 2 - 0.82], ry: PI, w: 0.08, v: 1.4, quente: 1, ang: 0.5 }]; if (t === 'janela') return [{ p: [-W * 0.14, H * 0.79, D / 2 + 0.02], ry: 0, w: W * 0.58, v: 2.4, ang: 0 }, { p: [-W * 0.12, H * 0.5, -D / 2 - 0.02], ry: PI, w: W * 0.5, v: 1.6, quente: 1, ang: 0 }]; if (t === 'dutado') return [{ p: [0, H / 2, D / 2 + 0.06], ry: 0, w: W * 0.76, v: 3, ang: 0 }];
    if (m === 'condensadora_vertical' || m === 'condensadora_redonda') return [{ p: [m === 'condensadora_redonda' ? -0.06 : 0, H, 0], ry: 0, w: W * 0.6, v: 2.2, quente: 1, ang: -PI / 2 }]; return [{ p: [-0.1, H * 0.55, D / 2 + 0.01], ry: 0, w: H * 0.5, v: 2.2, quente: 1, ang: 0 }];
  }
  function criarFluxo(eng, o, g, B) {
    const T = eng.THREE, N = 46 * B.length, geo = new T.BufferGeometry(), F = { o, g, B, N, eng, pos: new Float32Array(N * 3), cor: new Float32Array(N * 4), q: [], f: 0 }; for (let i = 0; i < N; i++) F.q.push({ t: -Math.random() * 1.1, b: i % B.length, u: 0, d: null });
    geo.setAttribute('position', new T.BufferAttribute(F.pos, 3)); geo.setAttribute('color', new T.BufferAttribute(F.cor, 4)); geo.boundingSphere = new T.Sphere(new T.Vector3(), 6);
    F.pts = new T.Points(geo, new T.PointsMaterial({ size: 0.13, map: texF(T), vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false })); F.pts.userData.semAssar = true; F.pts.raycast = () => {}; F.pts.matrixAutoUpdate = false; F.pts.frustumCulled = false; F.pts.name = 'fluxo380'; eng.scene.add(F.pts); FX.set(o.id, F); return F;
  }
  function tirarFluxo(F) { if (F.pts.parent) F.pts.parent.remove(F.pts); F.pts.geometry.dispose(); F.pts.material.dispose(); FX.delete(F.o.id); }
  function passoFluxo(F, s, dt) {
    const S = SITU.get(F.o); F.f += ((s.ligado ? 1 : 0) - F.f) * Math.min(1, dt * 2.2); if (F.f < 0.02 && !s.ligado) { F.pts.visible = false; return; } F.pts.visible = true;
    if (!F.nos) { F.nos = []; F.g.traverse((n) => { if (n.userData && n.userData.ac362 === 'flap') F.nos.push(n); if (n.userData && n.userData.ac362 === 'laminas') F.lam = n; }); } F.g.updateMatrixWorld(); F.pts.matrix.copy(F.g.matrixWorld); F.pts.matrixWorldNeedsUpdate = true;
    const vel = { auto: 1, baixa: 0.6, media: 0.85, alta: 1.25 }[s.vent] || 1, h = s.modo === 'quente', cF = h ? [1, 0.55, 0.25] : s.modo === 'ventilar' ? [0.75, 0.85, 0.9] : [0.4, 0.75, 1], cQ = h ? [0.4, 0.75, 1] : [1, 0.5, 0.25]; void S;
    for (let i = 0; i < F.N; i++) { const q = F.q[i], B = F.B[q.b]; q.t += dt; if (q.t >= 0 && (!q.d || q.t > q.v)) { if (!s.ligado) { q.d = null; q.t = -0.1; F.cor[i * 4 + 3] = 0; continue; }
        const no = F.nos[B.i || 0], a = B.ang != null ? B.ang : no ? Math.max(0.08, no.rotation.x + 0.1) : 0.4, k = F.lam && !B.quente ? F.lam.matrix.elements[8] : 0, dx = k * 0.9 + (Math.random() - 0.5) * 0.16, cy = Math.cos(a), cr = Math.cos(B.ry), sr = Math.sin(B.ry), u = (Math.random() - 0.5) * B.w;
        q.d = [dx * cr + cy * sr, -Math.sin(a), -dx * sr + cy * cr]; q.p = [B.p[0] + u * cr, B.p[1], B.p[2] - u * sr]; q.t = q.t > 1 || q.t < 0 ? 0 : q.t % 0.05; q.v = 0.8 + Math.random() * 0.5; }
      if (!q.d) continue; const t = Math.max(0, q.t), f = t / q.v, s1 = B.v * vel * t * (1 - 0.32 * f); F.pos[i * 3] = q.p[0] + q.d[0] * s1; F.pos[i * 3 + 1] = q.p[1] + q.d[1] * s1; F.pos[i * 3 + 2] = q.p[2] + q.d[2] * s1; const l = Math.min(1, t * 8) * (1 - f) * F.f, C = B.quente ? cQ : cF; F.cor[i * 4] = C[0]; F.cor[i * 4 + 1] = C[1]; F.cor[i * 4 + 2] = C[2]; F.cor[i * 4 + 3] = l; }
    F.pts.geometry.attributes.position.needsUpdate = true; F.pts.geometry.attributes.color.needsUpdate = true;
  }
  let tL = 0;
  function quadroFluxo(dt, view, eng) {
    const cam = view && view._camera, m = view && view._map; if (!eng || !cam || !m) return; const t = performance.now(), d2 = (o) => Math.hypot(o.x - cam.x, o.y - cam.z);
    if (t - tL > 500) { tL = t; const L = window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(m, 'ar-condicionado') : []; const quer = new Set(); for (let i = 0; i < L.length && quer.size < 6; i++) { const o = L[i]; if (o.ac362 && o.ac362.fluxo && d2(o) < 14) quer.add(o.id); }
      FX.forEach((F, id) => { if (!quer.has(id) || F.eng !== eng || !F.g.parent) tirarFluxo(F); });
      quer.forEach((id) => { if (FX.has(id)) return; const o = L.find((x) => x.id === id), g = eng._group.children.find((n) => n.userData && n.userData.odObjId === id); if (!g) return; const R = ObjDet.REG['ar-condicionado'], md = R.modelos[o.modelo] || R.modelos[R.padrao]; criarFluxo(eng, o, g, bocas(Object.assign({}, o, { modelo: o.modelo || R.padrao }), +o.largura || md.w, +o.altura || md.h, +o.profundidade || md.d)); }); }
    FX.forEach((F) => passoFluxo(F, A2().st(F.o), Math.min(dt || 0.016, 0.1)));
  }
  window.addEventListener('od:motor-fechado', () => { FX.forEach(tirarFluxo); });
  (function tq(n) { const E = window.EnvironmentTimeSystem; if (E && E.porQuadro) { if (!E._ac380) { E._ac380 = true; E.porQuadro.push((dt, v, e) => { try { quadroFluxo(dt, v, e); } catch (er) { if (!quadroFluxo.av) { quadroFluxo.av = 1; console.warn('[Ar 380] fluxo', er); } } }); } } else if (n < 160) setTimeout(() => tq(n + 1), 250); })(0);

  window.ArCond380 = { SIMPLES, DETALHADOS, ORDENS, simplesDe, animar, angDe, bocaSplit, lateralSplit, laminas, aleta, frenteJanela, bocas, FX, SITU, criarFluxo, passoFluxo, tirarFluxo };
})();
