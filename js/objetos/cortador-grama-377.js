/* js/objetos/cortador-grama-377.js — [377ª, lote 3] CORTADORES DE GRAMA refeitos (window.CortadorGrama377; usado por od-casa.js).
 *
 * Pedido (verbatim): "Sobre os objtos 'Cortador de grama', não devem ter peças voando. Os que tiverem rodas devem ter os eixos das rodas. Cuide o
 *   z-fighting. Não devem ter faces invertidas ou invisíveis."
 *
 * Causas: as rodas ficavam ao lado do deck sem nada que as segurasse; o cabo do acelerador (e o cabo laranja do elétrico) terminava no ar, entre
 *   os tubos do guidão; o cesto não encostava no deck; no flutuante os tubos começavam 3 cm acima da carcaça; os cravos dos pneus e as calotas
 *   dividiam o plano com a roda (z-fighting); a carcaça era uma casca com o lado de dentro virado para fora.
 *
 * Agora: carcaça fechada (chapa de 3 mm com os dois lados), eixo de aço passante em cada par de rodas (mancais, arruelas e porcas), rodas com
 *   aro, cubo e raios, motor com cilindro aletado/vela/escapamento/filtro/tanque/partida retrátil, cabos que saem do motor, seguem o tubo do
 *   guidão por presilhas e chegam à alavanca, calha que leva a grama ao cesto e lâmina presa ao eixo do motor. Frente = +z.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  /** casca de planta retangular arredondada (superelipse): perfil = [[recuo, y] | null (quina viva)…], de volta fechada ou de eixo a eixo */
  function casca(T, a, b, n, perfil, seg) {
    seg = seg || 56; const pos = [], idx = [], linhas = [];
    const anel = (rec, y) => { const i0 = pos.length / 3, A = Math.max(0, a - rec), B = Math.max(0, b - rec); for (let i = 0; i < seg; i++) { const t = i / seg * TAU, c = Math.cos(t), s = Math.sin(t); pos.push(A * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), y, B * Math.sign(s) * Math.pow(Math.abs(s), 2 / n)); } return i0; };
    let ant = null, ultimo = null; perfil.forEach((p) => { if (!p) { ant = ultimo ? anel(ultimo[0], ultimo[1]) : null; return; } const i = anel(p[0], p[1]); if (ant != null) linhas.push([ant, i]); ant = i; ultimo = p; });
    linhas.forEach(([p, q]) => { for (let i = 0; i < seg; i++) { const j = (i + 1) % seg; idx.push(p + i, q + j, q + i, p + i, p + j, q + j); } });
    let vol = 0; for (let k = 0; k < idx.length; k += 3) { const [A, B, C] = [idx[k] * 3, idx[k + 1] * 3, idx[k + 2] * 3]; vol += pos[A] * (pos[B + 1] * pos[C + 2] - pos[B + 2] * pos[C + 1]) - pos[A + 1] * (pos[B] * pos[C + 2] - pos[B + 2] * pos[C]) + pos[A + 2] * (pos[B] * pos[C + 1] - pos[B + 1] * pos[C]); }
    if (vol < 0) for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }   /* faces sempre para fora */
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  /** silhueta [[z, y]…] extrudada na largura (eixo x) */
  function perfilX(P, T, pts, larg, x, mat, opc) { const s = new T.Shape(); pts.forEach(([z, y], i) => (i ? s.lineTo(-z, y) : s.moveTo(-z, y))); s.closePath(); P.extrudar(s, larg, x, 0, 0, mat, Object.assign({ ry: Math.PI / 2 }, opc || {})); }

  /** roda completa (eixo em x) centrada em (x, y, z): pneu com cravos embutidos, aro, disco com raios e cubo */
  function roda(P, M, x, y, z, r, fora) {
    P.sub(x, y, z, {}, (Q) => {
      const h = 0.021, ro = r - 0.0025, rz = -Math.PI / 2;
      Q.torno([[ro - 0.02, -h], [ro - 0.006, -h], [ro - 0.001, -h * 0.75], [ro, -h * 0.45], [ro, h * 0.45], [ro - 0.001, h * 0.75], [ro - 0.006, h], [ro - 0.02, h], [ro - 0.02, -h]], 0, 0, 0, M.borracha, { rz, seg: 40 });
      for (let k = 0; k < 20; k++) { const a = k / 20 * TAU; Q.caixa(0.034, 0.005, 0.009, (k % 2 ? 1 : -1) * 0.0022, Math.cos(a) * ro, Math.sin(a) * ro, M.borracha, { rx: a }); }
      Q.torno([[ro - 0.0245, -0.0165], [ro - 0.0195, -0.0165], [ro - 0.0195, 0.0165], [ro - 0.0245, 0.0165], [ro - 0.0245, -0.0165]], 0, 0, 0, M.aro, { rz, seg: 32 });
      Q.torno([[0, -0.003], [ro - 0.022, -0.003], [ro - 0.022, 0.003], [0, 0.003]], 0, 0, 0, M.aro, { rz, seg: 32 });
      for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, c = (ro - 0.012) / 2; Q.caixa(0.023, ro - 0.034, 0.0042, 0, Math.cos(a) * c, Math.sin(a) * c, M.aro, { rx: a }); }
      Q.cilDeitado(0.0165, 0.043, 'x', 0, 0, 0, M.aro, { seg: 20 });
      Q.cilDeitado(0.0125, 0.002, 'x', fora * 0.0225, 0, 0, M.aco, { seg: 18 }); Q.cilDeitado(0.0095, 0.006, 'x', fora * 0.0265, 0, 0, M.aco2, { seg: 6 });   /* arruela e porca */
    });
  }
  /** par de rodas no mesmo eixo de aço passante, com os dois mancais presos à carcaça (de zc até o eixo) */
  function eixo(P, M, z, r, zc) {
    const y = r; P.cilDeitado(0.006, 0.57, 'x', 0, y, z, M.aco, { seg: 14 });
    [-1, 1].forEach((s) => { roda(P, M, s * 0.255, y, z, r, s); const z0 = Math.min(z - 0.011, zc), z1 = Math.max(z + 0.011, zc); P.caixa(0.005, 0.036, z1 - z0, s * 0.15, y, (z0 + z1) / 2, M.preto); P.cilDeitado(0.0105, 0.014, 'x', s * 0.15, y, z, M.aco2, { seg: 16 }); });
  }
  /** guidão em U: de (±x, y0, z0) a (±x, y1, z1); devolve o ponto na altura t (0…1), recuado n para a frente do tubo e d para dentro */
  function guidao(P, M, g, tubo) {
    const L = Math.hypot(g.y1 - g.y0, g.z1 - g.z0), u = [(g.y1 - g.y0) / L, (g.z1 - g.z0) / L], N = [-u[1], u[0]];
    const pt = (s, t, n, d) => [s * (g.x - (d || 0)), g.y0 + (g.y1 - g.y0) * t + N[0] * (n || 0), g.z0 + (g.z1 - g.z0) * t + N[1] * (n || 0)];
    P.tuboDobrado([pt(-1, 0), pt(-1, 1), pt(1, 1), pt(1, 0)], g.r, tubo, { raio: 0.045, seg: 14 });
    P.cilDeitado(g.r + 0.005, g.x * 2 - 0.12, 'x', 0, g.y1, g.z1, M.espuma, { seg: 16 });   /* punho de espuma */
    const rx = Math.atan2(u[1], u[0]);
    [-1, 1].forEach((s) => { const p = pt(s, 0.47); P.add(new P.T.CylinderGeometry(g.r + 0.0022, g.r + 0.0022, 0.075, 14), M.preto, p[0], p[1], p[2], { rx }); P.cilDeitado(0.004, 0.04, 'x', s * (g.x + 0.008), p[1], p[2], M.aco, { seg: 8 }); P.cilDeitado(0.014, 0.012, 'x', s * (g.x + g.r + 0.013), p[1], p[2], M.preto, { seg: 6 }); });   /* luva da dobra e manípulo */
    return { pt, rx, N, u, L };
  }
  /** cabo que sai de `de`, encosta no tubo do lado s e sobe por presilhas até a altura t1 */
  function cabo(P, M, G, g, s, de, t1, r, mat, fim) {
    const n = g.r * 0.4, d = g.r + r, pts = de.concat([G.pt(s, 0.1, n, d + 0.004), G.pt(s, 0.2, n, d), G.pt(s, t1, n, d)]).concat(fim || []); P.tuboDobrado(pts, r, mat, { cabo: 1, raio: 0.03, seg: 8 });
    for (let t = 0.24; t < t1 - 0.02; t += 0.2) { const p = G.pt(s, t, n * 0.5, d * 0.5); P.add(new P.T.TorusGeometry(g.r + r + 0.0015, 0.0016, 6, 20), M.preto, p[0], p[1], p[2], { rx: G.rx + Math.PI / 2 }); }
  }
  /** alavanca de segurança: arame em U articulado nos tubos; ligada, fica junto do punho */
  function alavanca(P, M, G, g, lig, cor) {
    const L = G.L * 0.14, k = lig ? [L - 0.002, g.r + 0.0105] : [L * 0.86, 0.062], q = (s) => { const p = G.pt(s, 0.86, 0, g.r + 0.007); return [p[0], p[1] + G.u[0] * k[0] + G.N[0] * k[1], p[2] + G.u[1] * k[0] + G.N[1] * k[1]]; };
    P.tuboDobrado([G.pt(-1, 0.86, 0, g.r + 0.007), q(-1), q(1), G.pt(1, 0.86, 0, g.r + 0.007)], 0.004, cor, { raio: 0.02, seg: 10 });
    [-1, 1].forEach((s) => { const p = G.pt(s, 0.86); P.cilDeitado(0.0085, 0.02, 'x', s * (g.x - g.r - 0.004), p[1], p[2], M.preto, { seg: 14 }); });
  }
  /** lâmina no eixo do motor: barra com pontas afiadas e aletas de sucção, cubo e parafuso */
  function lamina(P, M, y, z, comp, lig, vel) {
    P.sub(0, y, z, { gira: lig ? { eixo: 'y', vel } : null, parte: 'ligar' }, (Q) => {
      Q.caixa(comp, 0.0035, 0.048, 0, 0, 0, M.aco); [-1, 1].forEach((s) => { Q.caixa(comp * 0.17, 0.003, 0.022, s * comp * 0.41, 0.0065, -s * 0.021, M.aco, { rx: s * 0.62 }); Q.caixa(comp * 0.2, 0.0012, 0.008, s * comp * 0.395, 0.0004, s * 0.0265, M.fio); });
      Q.cil(0.026, 0.026, 0.006, 0, 0.0045, 0, M.aco2, { seg: 24 }); Q.cil(0.0175, 0.0175, 0.003, 0, -0.0032, 0, M.aco2, { seg: 20 }); Q.cil(0.011, 0.011, 0.007, 0, -0.008, 0, M.aco2, { seg: 6 });
    });
  }
  const etiqueta = (K, chave, l1, l2, fundo) => K.textura('cort377' + chave, (g, w, h) => { g.fillStyle = fundo; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 46px Arial'; g.fillText(l1, w / 2, h * 0.36); g.font = '28px Arial'; g.fillText(l2, w / 2, h * 0.76); }, 384, 128, { roughness: 0.6 });

  function motorGasolina(P, M, K, T, z, lig) {
    P.caixa(0.2, 0.012, 0.2, 0, 0.171, z, M.preto, { r: 0.004 }); P.caixa(0.166, 0.092, 0.156, 0, 0.222, z, M.alu, { r: 0.014 });   /* base e cárter */
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => P.cil(0.007, 0.007, 0.006, a * 0.09, 0.18, z + b * 0.09, M.aco2, { seg: 6 }));
    P.caixa(0.068, 0.066, 0.098, 0, 0.225, z + 0.122, M.alu); for (let i = 0; i < 7; i++) P.caixa(0.11, 0.088, 0.0036, 0, 0.225, z + 0.088 + i * 0.0125, M.alu);   /* cilindro com aletas */
    P.cilDeitado(0.007, 0.018, 'z', 0, 0.225, z + 0.178, M.branco, { seg: 14 }); P.cilDeitado(0.0105, 0.024, 'z', 0, 0.225, z + 0.194, M.preto, { seg: 14 });   /* vela e cachimbo */
    P.tuboDobrado([[0, 0.225, z + 0.2], [0, 0.262, z + 0.2], [0.035, 0.29, z + 0.14], [0.05, 0.292, z + 0.07]], 0.0034, M.preto, { raio: 0.015, seg: 8 });
    P.cilDeitado(0.013, 0.07, 'x', 0.065, 0.225, z + 0.113, M.aco2, { seg: 16 }); P.caixa(0.044, 0.068, 0.092, 0.115, 0.225, z + 0.113, M.escape, { r: 0.008 });   /* escapamento + protetor perfurado */
    { const s = new T.Shape(); s.moveTo(-0.05, -0.037); s.lineTo(0.05, -0.037); s.lineTo(0.05, 0.037); s.lineTo(-0.05, 0.037); s.closePath(); for (let i = -3; i <= 3; i++) { const f = new T.Path(); f.moveTo(i * 0.013 - 0.003, -0.026); f.lineTo(i * 0.013 - 0.003, 0.026); f.lineTo(i * 0.013 + 0.003, 0.026); f.lineTo(i * 0.013 + 0.003, -0.026); f.closePath(); s.holes.push(f); } P.extrudar(s, 0.002, 0.146, 0.225, z + 0.113, M.aco2, { ry: Math.PI / 2 }); [-1, 1].forEach((k) => P.cilDeitado(0.004, 0.014, 'x', 0.1405, 0.225 + k * 0.03, z + 0.113 + k * 0.042, M.aco2, { seg: 6 })); }
    P.cilDeitado(0.014, 0.05, 'x', -0.075, 0.235, z + 0.1, M.aco2, { seg: 16 }); P.caixa(0.048, 0.078, 0.1, -0.12, 0.236, z + 0.09, M.preto, { r: 0.01 }); P.caixa(0.006, 0.01, 0.05, -0.1445, 0.25, z + 0.09, M.vermelho);   /* carburador e filtro de ar */
    P.caixa(0.15, 0.076, 0.064, 0, 0.222, z - 0.107, M.preto, { r: 0.014 }); P.cil(0.02, 0.021, 0.016, 0.035, 0.267, z - 0.113, M.vermelho, { seg: 20 });   /* tanque e tampa */
    P.cil(0.009, 0.009, 0.03, -0.055, 0.277, z - 0.108, M.amarelo, { seg: 14 });   /* vareta do óleo */
    P.torno([[0, 0.075], [0.03, 0.0745], [0.06, 0.068], [0.081, 0.046], [0.0875, 0.014], [0.0875, 0], [0, 0]], 0, 0.266, z, M.carenagem, { seg: 40 });   /* carenagem da partida */
    for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; P.caixa(0.024, 0.0022, 0.005, Math.cos(a) * 0.044, 0.3387 - 0.0004, z + Math.sin(a) * 0.044, M.escuro, { ry: -a, rz: -0.12 }); } P.cil(0.017, 0.019, 0.004, 0, 0.3425, z, M.vermelho, { seg: 24 });
    P.caixa(0.03, 0.024, 0.03, 0.074, 0.298, z - 0.045, M.carenagem, { r: 0.005 });   /* saída da corda */
    P.cil(0.0125, 0.0125, 0.125, 0, 0.1085, z, M.aco, { seg: 18 });   /* eixo do motor até a lâmina */
    void lig; void K;
  }
  function motorEletrico(P, M, K, T, z) {
    P.add(casca(T, 0.128, 0.142, 3.4, [[0.128, 0.018], [0.004, 0.018], null, [0, 0.016], [0, 0], null, [0.128, 0]], 48), M.preto, 0, 0.1645, z);
    P.add(casca(T, 0.118, 0.132, 3.4, [[0.118, 0.13], [0.05, 0.128], [0.02, 0.115], [0.006, 0.09], [0, 0.05], [0, 0], null, [0.118, 0]], 48), M.carcacaE, 0, 0.1815, z);
    for (let i = -3; i <= 3; i++) [-1, 1].forEach((s) => P.caixa(0.008, 0.044, 0.0065, s * 0.1155, 0.226, z + i * 0.0135, M.escuro)); for (let i = -2; i <= 2; i++) P.caixa(0.1, 0.004, 0.006, 0, 0.3105, z + i * 0.014 - 0.02, M.escuro);   /* entradas de ar */
    P.cil(0.0125, 0.0125, 0.125, 0, 0.1085, z, M.aco, { seg: 18 });
  }
  function comRodas(P, c, s, M) {
    const { K } = c, T = P.T, o = c.obj || {}, lig = !!o.ligado, zD = 0.35, a = 0.225, b = 0.25, gas = s.tipo === 'gasolina';
    P.add(casca(T, a, b, 4, [[a, 0.165], [0.08, 0.165], [0.05, 0.1635], [0.025, 0.157], [0.01, 0.145], [0.002, 0.13], [0, 0.115], [0, 0.051], null, [-0.008, 0.047], [-0.008, 0.043], null, [0.003, 0.043], null, [0.003, 0.115], [0.005, 0.1285], [0.0125, 0.1425], [0.027, 0.154], [0.051, 0.1605], [0.08, 0.162], [a, 0.162]], 72), M.deck, 0, 0, zD, { tinta: true });
    eixo(P, M, zD + b + 0.012, 0.09, zD + b - 0.016); eixo(P, M, zD - b - 0.012, 0.1, zD - b + 0.016);
    { const x = -0.2965; P.cilDeitado(0.006, 0.02, 'x', -0.286, 0.1, 0.088, M.aco, { seg: 12 }); P.caixa(0.004, 0.115, 0.016, x, 0.147, 0.099, M.aco2, { rx: 0.2, r: 0.0015 }); P.esfera(0.0115, x, 0.207, 0.111, M.vermelho, { seg: 14 }); }   /* alavanca da altura de corte, no próprio eixo */
    lamina(P, M, 0.056, zD, 0.428, lig, 70);
    if (gas) motorGasolina(P, M, K, T, zD, lig); else motorEletrico(P, M, K, T, zD);
    /* calha de saída (da carcaça ao cesto), tampa traseira e cesto */
    perfilX(P, T, [[0.205, 0.1642], [0.17, 0.232], [0.06, 0.334], [0.06, 0.128], [0.101, 0.128], [0.111, 0.1455], [0.126, 0.1562], [0.151, 0.162]], 0.29, 0, M.deck, { tinta: true });
    P.cilDeitado(0.005, 0.32, 'x', 0, 0.342, 0.066, M.aco, { seg: 12 }); [-1, 1].forEach((k) => P.caixa(0.006, 0.026, 0.02, k * 0.13, 0.334, 0.069, M.preto)); P.caixa(0.31, 0.006, 0.095, 0, 0.3665, 0.022, M.preto, { rx: 0.275 });
    perfilX(P, T, [[0.054, 0.155], [0.054, 0.33], [0.028, 0.35], [-0.36, 0.459], [-0.395, 0.442], [-0.412, 0.25], [-0.375, 0.185], [-0.3, 0.163]], 0.33, 0, M.tecido, { bisel: 0.008 });
    P.caixa(0.27, 0.007, 0.3, 0, 0.4245, -0.196, M.preto, { rx: 0.275, r: 0.003 }); P.tuboDobrado([[-0.06, 0.41, -0.15], [-0.06, 0.462, -0.165], [0.06, 0.462, -0.165], [0.06, 0.41, -0.15]], 0.0065, M.preto, { raio: 0.018, seg: 10 });   /* tampa dura e alça do cesto */
    [-1, 1].forEach((k) => P.plano(0.17, 0.057, k * 0.1738, 0.31, -0.2, etiqueta(K, s.tipo, gas ? 'CAMPOVERDE' : 'CAMPOVERDE E', gas ? '46 cm · 4 tempos · 55 L' : '46 cm · 1800 W · 55 L', gas ? '#14532d' : '#1e3a8a'), { ry: k * Math.PI / 2 }));
    /* guidão preso aos lados da carcaça */
    const g = { x: 0.2035, y0: 0.185, z0: 0.175, y1: 0.99, z1: -0.56, r: 0.011 };
    [-1, 1].forEach((k) => { P.caixa(0.0045, 0.15, 0.075, k * 0.2185, 0.143, 0.186, M.preto, { r: 0.002 }); [[0.09, 0.2], [0.125, 0.205]].forEach(([y, z]) => { P.cilDeitado(0.0055, 0.022, 'x', k * 0.2145, y, z, M.aco2, { seg: 6 }); }); P.cilDeitado(0.0055, 0.042, 'x', k * 0.206, 0.198, 0.163, M.aco2, { seg: 6 }); });
    const G = guidao(P, M, g, M.tubo); alavanca(P, M, G, g, lig, M.vermelho);
    if (gas) {
      cabo(P, M, G, g, -1, [[-0.06, 0.255, zD - 0.06], [-0.1, 0.262, zD - 0.09], [-0.17, 0.27, 0.16]], 0.85, 0.0026, M.preto);
      const e = G.pt(1, 0.42, 0, 0.026), i = [0.082, 0.3, zD - 0.058]; P.add(new T.TorusGeometry(0.0085, 0.0022, 8, 18), M.aco2, e[0], e[1], e[2], { rx: G.rx + Math.PI / 2 }); P.cilDeitado(0.0025, 0.014, 'x', e[0] + 0.0125, e[1], e[2], M.aco2, { seg: 8 });   /* olhal da corda no tubo direito */
      P.tuboDobrado([i, e], 0.0022, M.corda, { seg: 7 }); const u = [e[0] - i[0], e[1] - i[1], e[2] - i[2]], n = Math.hypot(...u), q = u.map((v) => v / n); P.caixa(0.05, 0.016, 0.014, e[0] + q[0] * 0.016 - 0.012, e[1] + q[1] * 0.016, e[2] + q[2] * 0.016, M.preto, { r: 0.005 });   /* punho da partida */
    } else {
      const p = G.pt(1, 0.93, 0, 0.055), q0 = [p[0], p[1] - 0.02, p[2] + 0.005];
      P.caixa(0.088, 0.07, 0.048, p[0], p[1], p[2], M.preto, { rx: G.rx, r: 0.008 }); { const f = [p[0], p[1] + G.N[0] * 0.026, p[2] + G.N[1] * 0.026]; P.add(new T.CylinderGeometry(0.011, 0.011, 0.012, 20), M.amarelo, f[0], f[1], f[2], { rx: G.rx + Math.PI / 2 }); }   /* caixa do interruptor, presa ao tubo direito, com o botão de partida */
      cabo(P, M, G, g, 1, [[0.05, 0.22, zD - 0.12], [0.05, 0.235, zD - 0.17], [0.15, 0.29, 0.13]], 0.86, 0.0042, M.laranja, [q0]);
      P.tuboDobrado([[p[0] - 0.02, p[1] - 0.03, p[2] - 0.012], [p[0] - 0.02, p[1] - 0.1, p[2] - 0.022], [p[0] - 0.02, p[1] - 0.25, p[2] - 0.022]], 0.0042, M.laranja, { cabo: 1, raio: 0.03, seg: 8 }); P.cil(0.008, 0.006, 0.02, p[0] - 0.02, p[1] - 0.04, p[2] - 0.013, M.preto, { seg: 12 });   /* rabicho com o plugue, pendurado no prensa-cabo */
      P.cil(0.012, 0.017, 0.045, p[0] - 0.02, p[1] - 0.27, p[2] - 0.022, M.laranja, { seg: 16 }); [-1, 1].forEach((k) => P.cil(0.0024, 0.0024, 0.02, p[0] - 0.02 + k * 0.0095, p[1] - 0.3015, p[2] - 0.022, M.aco, { seg: 10 }));
    }
  }
  function flutuante(P, c, s, M) {
    const { K } = c, o = c.obj || {}, lig = !!o.ligado, T = P.T;
    const sobe = P.sub(0, 0, 0, { parte: 'ligar' }, (Q) => {
      Q.torno([[0, 0.108], [0.09, 0.108], [0.135, 0.097], [0.168, 0.074], [0.188, 0.042], [0.197, 0.012], [0.2, 0.004], [0.2, 0], [0.194, 0], [0.191, 0.012], [0.182, 0.041], [0.163, 0.071], [0.132, 0.093], [0.088, 0.104], [0, 0.104]], 0, 0, 0, M.deck, { seg: 56, tinta: true });
      Q.torno([[0, 0.075], [0.045, 0.073], [0.066, 0.06], [0.074, 0.03], [0.078, 0], [0, 0]], 0, 0.107, 0, M.preto, { seg: 36 });   /* capa do motor */
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; Q.caixa(0.005, 0.03, 0.007, Math.cos(a) * 0.0745, 0.135, Math.sin(a) * 0.0745, M.escuro, { ry: -a, rz: 0.13 }); }
      Q.cil(0.028, 0.03, 0.006, 0, 0.183, 0, M.deck, { seg: 24 }); Q.cil(0.009, 0.009, 0.085, 0, 0.067, 0, M.aco, { seg: 14 });
      Q.sub(0, 0.062, 0, { gira: lig ? { eixo: 'y', vel: 60 } : null }, (L) => { L.cil(0.105, 0.105, 0.003, 0, 0.012, 0, M.preto, { seg: 40 }); for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; L.caixa(0.062, 0.022, 0.0025, Math.cos(a) * 0.07, 0, Math.sin(a) * 0.07, M.preto, { ry: -a + 0.35 }); } });   /* ventoinha do colchão de ar */
      lamina(Q, M, 0.032, 0, 0.32, lig, 60);
      [-1, 1].forEach((k) => { Q.caixa(0.006, 0.085, 0.056, k * 0.158, 0.103, -0.03, M.preto, { r: 0.002 }); Q.cilDeitado(0.005, 0.034, 'x', k * 0.166, 0.13, -0.03, M.aco2, { seg: 6 }); });   /* orelhas da articulação do guidão */
      const g = { x: 0.1715, y0: 0.115, z0: -0.018, y1: 0.95, z1: -0.7, r: 0.01 }, G = guidao(Q, M, g, M.tubo), p = G.pt(1, 0.93, 0, 0.052);
      Q.caixa(0.084, 0.07, 0.046, p[0], p[1], p[2], M.deck, { rx: G.rx, r: 0.008 }); alavanca(Q, M, G, g, lig, M.vermelho);
      cabo(Q, M, G, g, 1, [[0.04, 0.15, -0.045], [0.05, 0.165, -0.1], [0.12, 0.185, -0.1]], 0.86, 0.004, M.laranja, [[p[0], p[1] - 0.02, p[2] + 0.005]]);
      Q.tuboDobrado([[p[0] - 0.02, p[1] - 0.03, p[2] - 0.012], [p[0] - 0.02, p[1] - 0.1, p[2] - 0.022], [p[0] - 0.02, p[1] - 0.25, p[2] - 0.022]], 0.004, M.laranja, { cabo: 1, raio: 0.03, seg: 8 }); Q.cil(0.012, 0.017, 0.045, p[0] - 0.02, p[1] - 0.27, p[2] - 0.022, M.laranja, { seg: 16 }); [-1, 1].forEach((k) => Q.cil(0.0024, 0.0024, 0.02, p[0] - 0.02 + k * 0.0095, p[1] - 0.3015, p[2] - 0.022, M.aco, { seg: 10 }));
    });
    if (sobe) sobe.userData.odSobe = { dy: 0.012, vel: 4, ativo: lig };   /* colchão de ar: ergue 12 mm ligado */
    void K; void T; void s;
  }
  function build(P0, c, s) {
    const K = c.K, pl = (cor, r) => K.plastico(cor, r == null ? 0.5 : r);
    const M = { deck: s.tipo === 'flutuante' ? pl(s.cor || 0xf97316, 0.4) : K.pintado(s.cor || 0x16a34a), preto: pl(0x1b1c1f), escuro: pl(0x0c0d0f, 0.8), aco: pl(0xaab0b7, 0.35), aco2: pl(0x7f868e, 0.4), fio: pl(0xdfe3e8, 0.25), alu: pl(0x9a9fa6, 0.5), escape: pl(0x5b554f, 0.7), aro: pl(0xe5e7eb, 0.45), borracha: K.borracha(0x17181a), espuma: pl(0x101113, 0.95), tubo: pl(s.tipo === 'flutuante' ? 0xc0c4c8 : 0x33373d, 0.35), vermelho: pl(0xdc2626, 0.4), amarelo: pl(0xfacc15, 0.45), laranja: pl(0xf97316, 0.55), branco: pl(0xf4f4f1, 0.3), corda: pl(0x26282c, 0.9), carenagem: pl(0x24272c, 0.4), carcacaE: pl(0x1e293b, 0.4), tecido: K.tecido(0x374151) };
    P0.sub(0, 0, s.tipo === 'flutuante' ? 0.256 : -0.064, {}, (P) => (s.tipo === 'flutuante' ? flutuante(P, c, s, M) : comRodas(P, c, s, M)));   /* centrado no lugar do objeto */
  }
  window.CortadorGrama377 = { build, casca };
})();
