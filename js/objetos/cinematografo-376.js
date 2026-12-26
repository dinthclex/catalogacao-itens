/* js/objetos/cinematografo-376.js — [376ª] CINEMATÓGRAFOS: MECANISMO LIGADO À MANIVELA, FILME QUE VAI PARA ALGUM LUGAR E FILMAGEM (window.Cine376)
 *
 * Pedidos: "Sobre os objetos 'Cinématographe Lumière (1895)', 'Cinématographe Lumière como câmera, no tripé (filmagem)' e 'Projetor de cinema 35 mm
 * de duas bobinas (300 m), no pedestal', deve haver ligação mecânica entre a manivela e as demais peças móveis. Deve haver coerências entre as
 * peças e a passagem da luz no filme. O filme deve ir para algum lugar de verdade. Para ver o filme novamente, deve ser rebobinado. Uma opção de
 * interação ('E') para rebobinar deve aparecer." e "No modelo 'Projetor de cinema 35 mm de duas bobinas (300 m), no pedestal', uma das rodas esta
 * dentro da haste vertical. Elas devem girar sembarreiras, o filme deve passar por eleas. Deve ser possível colocar um filme 'virgem' e poder
 * gravar verdadeiramente o que estiver a frente da câmera. Os outros dois modelos devem ter essa capacidade também. Ao gravar, deve permanecer no
 * rolo do cenário. Deve haver esse objeto rolo de filme para que se possa gravar nele."
 *
 * CAUSAS: a manivela, a garra, o obturador e a cruz de malta giravam soltos, sem nenhum eixo entre eles; a bobina de baixo do projetor tinha 15 cm
 * de raio e o centro dela ficava a 5 cm do eixo do pedestal; os dois braços passavam pelo miolo das bobinas; o filme do Lumière acabava no ar, em
 * cima de um pano; a frente, o fundo e a casa da lâmpada eram blocos maciços no caminho da luz; ao acabar, o filme recomeçava sozinho.
 *
 * MECANISMO (tudo com a mesma medida de dente, 1 mm de módulo):
 *  • LUMIÈRE: manivela (1 volta = 8 quadros) → 64:16 → 32:16 → eixo do came (1 volta = 1 quadro). O came é um triângulo curvo de largura constante
 *    (19 mm) que gira pela ponta dentro de um quadro: em 1/3 da volta o quadro desce 19 mm e a garra leva o filme; em 2/3 o filme fica parado. O
 *    mesmo eixo, por um par cônico, move o eixo do obturador, que tapa a luz justamente no terço em que o filme anda.
 *  • 35 MM: manivela → 64:16 → 32:16 → eixo vertical (1 volta = 1 quadro) → dois sem-fins (roletes dentados de entrada e de saída, 4 quadros por
 *    volta), a cruz de malta (90° por quadro, em 1/4 da volta) e o obturador de duas pás. Uma correia leva a força à bobina de baixo.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, PASSO = 0.019, G = Math.PI / 180;
  /* ═════════ 1) MOVIMENTO DO FILME DENTRO DE CADA QUADRO (fase 0 a 1) ═════════ */
  /** altura (0 a 1) do quadro que abraça o came de largura constante; f em graus */
  function came(f) { f = ((f % 360) + 360) % 360; if (f > 180) f = 360 - f; if (f <= 30) return 1; if (f <= 90) return Math.cos((f - 30) * G); if (f < 150) return 1 + Math.cos((f + 30) * G); return 0; }
  const altGarra = (fase) => came(30 + fase * 360);
  const puxaLumiere = (fase) => (fase >= 1 / 3 ? 1 : 1 - altGarra(fase));
  const puxaMalta = (fase) => { if (fase >= 0.25) return 1; const a = (fase * 360 - 45) * G, r = Math.SQRT1_2; return (Math.atan2(r * Math.sin(a), 1 - r * Math.cos(a)) / G + 45) / 90; };
  const puxa = (modelo, fase) => (modelo === 'projetor_35mm' ? puxaMalta(fase) : puxaLumiere(fase));
  /** a luz passa pelo obturador nesta fase? */
  const aberto = (modelo, fase) => (modelo === 'projetor_35mm' ? !(fase < 0.27 || (fase > 0.48 && fase < 0.77)) : fase > 0.36 && fase < 0.97);
  /** peças ligadas à manivela: eixo e voltas por quadro (o sinal é o sentido, que se inverte a cada par de dentes) */
  const GIROS = {
    lumiere: { manivela: ['x', -1 / 8], engA376: ['x', -1 / 8], engB376: ['x', 0.5], excentrico375: ['x', -1], eixoObt376: ['z', -1], obturador375: ['z', 1] },
    projetor_35mm: { manivela: ['x', 1 / 8], engA376: ['x', 1 / 8], engB376: ['x', -0.5], engD376: ['x', 1], eixoV376: ['y', -1], pinoMalta376: ['x', -1], eixoObt376: ['z', 1], obturador375: ['z', -1], dentadoA376: ['x', 0.25], dentadoB376: ['x', 0.25] },
  };

  /* ═════════ 2) PEÇAS ═════════ */
  /** engrenagem de n dentes (raio primitivo r) em torno de X; fase = ângulo de um dente (no plano y-z, a partir de +y para +z) */
  function engrenagem(T, n, r, esp, fase, furo, janelas) {
    const m = 2 * r / n, re = r + m * 0.85, ri = r - m, sh = new T.Shape(), p = TAU / n;
    for (let i = 0; i < n; i++) { const a = i * p; [[-0.31, ri], [-0.14, re], [0.14, re], [0.31, ri]].forEach(([k, R], j) => { const x = Math.cos(a + k * p) * R, y = Math.sin(a + k * p) * R; i || j ? sh.lineTo(x, y) : sh.moveTo(x, y); }); }
    const fu = (x, y, R) => { const h = new T.Path(); h.absarc(x, y, R, 0, TAU, true); sh.holes.push(h); }; fu(0, 0, furo || 0.003); if (janelas) for (let i = 0; i < janelas; i++) { const a = (i + 0.5) / janelas * TAU; fu(Math.cos(a) * r * 0.58, Math.sin(a) * r * 0.58, r * 0.22); }
    const g = new T.ExtrudeGeometry(sh, { depth: esp, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -esp / 2);
    const M = new T.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1); g.applyMatrix4(M); g.rotateX(fase || 0); return g;   /* (x,y,z) → (z,x,y): ângulo 0 aponta para +y e cresce para +z */
  }
  const engZ = (T, n, r, esp, fase, furo, jan) => { const g = engrenagem(T, n, r, esp, 0, furo, jan); g.applyMatrix4(new T.Matrix4().set(0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1)); g.rotateZ(fase || 0); return g; };   /* em torno de Z, ângulo a partir de +x */
  /** engrenagem cônica de 45° em torno de X, com a face larga em −X */
  function conica(T, r, esp, n) { const g = new T.CylinderGeometry(r - esp, r, esp, n * 2, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), k = Math.round(a / (Math.PI / n)); if (((k % 2) + 2) % 2 && Math.hypot(p.getX(i), p.getZ(i)) > 1e-5) { p.setX(i, p.getX(i) * 0.84); p.setZ(i, p.getZ(i) * 0.84); } } g.rotateZ(-Math.PI / 2); const h = g.toNonIndexed(); h.computeVertexNormals(); return h; }
  /** chapa w × h (plano x-y) com furo retangular ou redondo: a luz passa por aqui */
  function chapa(T, w, h, esp, f) { const sh = new T.Shape(); sh.moveTo(-w / 2, -h / 2); sh.lineTo(w / 2, -h / 2); sh.lineTo(w / 2, h / 2); sh.lineTo(-w / 2, h / 2); sh.closePath(); (f || []).forEach((q) => { const k = new T.Path(); if (q.r) k.absarc(q.x || 0, q.y || 0, q.r, 0, TAU, true); else { const a = (q.x || 0) - q.w / 2, b = (q.x || 0) + q.w / 2, c = (q.y || 0) - q.h / 2, d = (q.y || 0) + q.h / 2; k.moveTo(a, c); k.lineTo(a, d); k.lineTo(b, d); k.lineTo(b, c); k.closePath(); } sh.holes.push(k); }); const g = new T.ExtrudeGeometry(sh, { depth: esp, bevelEnabled: false, curveSegments: 24 }); g.translate(0, 0, -esp / 2); return g; }
  function setor(Q, T, R, pas, esp, mat) { pas.forEach(([a, b]) => { const sh = new T.Shape(); sh.moveTo(0, 0); sh.absarc(0, 0, R, a * G, b * G, false); sh.lineTo(0, 0); const g = new T.ExtrudeGeometry(sh, { depth: esp, bevelEnabled: false, curveSegments: 20 }); g.translate(0, 0, -esp / 2); Q.add(g, mat, 0, 0, 0); }); }
  /** rolete de 16 dentes (4 quadros por volta) que entra nas perfurações: uma coroa de cada lado do filme */
  function dentado(Q, T, K, mat) { Q.cil(0.0104, 0.0104, 0.022, 0, 0, 0, mat, { rz: Math.PI / 2, seg: 20 }); [-1, 1].forEach((s) => { Q.cil(0.0121, 0.0121, 0.005, s * 0.0135, 0, 0, mat, { rz: Math.PI / 2, seg: 24 }); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; Q.caixa(0.0019, 0.0022, 0.0016, s * 0.0149, Math.cos(a) * 0.0127, Math.sin(a) * 0.0127, mat, { rx: a, semArred: true }); } }); }
  /** eixo entre dois pontos (barra redonda) */
  const eixoX = (P, x0, x1, y, z, r, mat) => P.cil(r, r, Math.abs(x1 - x0), (x0 + x1) / 2, y, z, mat, { rz: Math.PI / 2, seg: 12 });
  const eixoZ = (P, z0, z1, x, y, r, mat) => P.cil(r, r, Math.abs(z1 - z0), x, y, (z0 + z1) / 2, mat, { rx: Math.PI / 2, seg: 12 });
  /** tira de latão que segura as pontas dos eixos (plano y-z) */
  function ponte(P, x, esp, pts, larg, mat) { for (let i = 0; i < pts.length; i++) { const [y, z] = pts[i]; P.cil(larg * 0.75, larg * 0.75, esp, x, y, z, mat, { rz: Math.PI / 2, seg: 14 }); if (i) { const [ya, za] = pts[i - 1], L = Math.hypot(y - ya, z - za); P.caixa(esp * 0.96, L, larg, x, (y + ya) / 2, (z + za) / 2, mat, { rx: Math.atan2(z - za, y - ya), semArred: true }); } } }
  /** ponto a rA de A e a rD de D (o de cima) */
  function encontro(A, rA, D, rD, lado) { const dy = D[0] - A[0], dz = D[1] - A[1], d = Math.hypot(dy, dz), a = (rA * rA - rD * rD + d * d) / (2 * d), h = Math.sqrt(Math.max(0, rA * rA - a * a)), my = A[0] + dy * a / d, mz = A[1] + dz * a / d; const p = [[my + dz / d * h, mz - dy / d * h], [my - dz / d * h, mz + dy / d * h]]; return p.sort((u, v) => (v[0] - u[0]) * (lado || 1))[0]; }
  const ang = (A, B) => Math.atan2(B[1] - A[1], B[0] - A[0]);   /* de +y para +z */
  /** as quatro rodas entre a manivela (A) e o eixo de uma volta por quadro (D): 64:16 e 32:16. xA = plano do 1º par, xC = plano do 2º */
  function trem(P, T, A, D, xA, xC, xD, lado, m1, m2) {
    const B = encontro(A, 0.040, D, 0.024, lado), ab = ang(A, B), bd = ang(B, D), p = (n) => TAU / n;
    P.sub(xA, A[0], A[1], { parte: 'engA376' }, (Q) => Q.add(engrenagem(T, 64, 0.032, 0.004, ab, 0.003, 5), m1, 0, 0, 0));
    P.sub(xA, B[0], B[1], { parte: 'engB376' }, (Q) => { Q.add(engrenagem(T, 16, 0.008, 0.0042, ab + Math.PI + p(16) / 2, 0.002), m2, 0, 0, 0); Q.add(engrenagem(T, 32, 0.016, 0.004, bd, 0.002, 4), m1, xC - xA, 0, 0); eixoX(Q, Math.min(0, xC - xA) - 0.003, Math.max(0, xC - xA) + 0.0045, 0, 0, 0.0021, m2); });
    return { B, faseD: bd + Math.PI + p(16) / 2 - (xD || 0) };
  }

  /* ═════════ 3) CINÉMATOGRAPHE LUMIÈRE ═════════ */
  function lumiere(P, c, s, kit) {
    const { K, T, obj } = c, filma = kit.modo(obj) === 'filmar', lig = !!(obj && obj.ligado) && !filma, mad = K.madeira(0x8a5a2b), lat = K.metal(0xc9a24a, 0.28), aco = K.pintado(0xc3cad2), preto = K.plastico(0x111111, 0.6), r = kit.roloDe(obj && obj.rolo ? obj : null), H0 = s.camera ? 1.05 : 0, y0 = H0, e = 0.008, fw = 0.13, visor = !(obj && obj.cineVisor316 === false);
    if (s.camera) { [0, 1, 2].forEach((i) => { const a = i / 3 * TAU + 0.3; P.tubo([[0, H0, 0], [Math.cos(a) * 0.38, 0.0, Math.sin(a) * 0.38]], 0.012, K.madeira(0x6b4423)); }); P.cil(0.08, 0.08, 0.03, 0, H0 - 0.015, 0, K.madeira(0x6b4423), { seg: 18 }); }
    /* caixa oca: base, tampo com a fenda do filme, frente com o furo da objetiva, fundo com a janela da luz */
    const inox = K.pintado(0xcfc6b0);
    P.caixa(fw, e, 0.21, 0, y0 + e / 2, 0, mad, { semArred: true });
    P.caixa(fw, e, 0.166, 0, y0 + 0.18 - e / 2, -0.022, mad, { semArred: true }); P.caixa(fw, e, 0.022, 0, y0 + 0.18 - e / 2, 0.094, mad, { semArred: true }); [-1, 1].forEach((k) => P.caixa(0.042, e, 0.022, k * 0.044, y0 + 0.18 - e / 2, 0.072, mad, { semArred: true }));
    if (s.camera) P.add(chapa(T, fw, 0.164, e, [{ r: 0.0165, y: 0.01 }]), mad, 0, y0 + 0.09, 0.105 - e / 2); else P.add(chapa(T, fw, 0.164, e, [{ r: 0.0165, y: 0.01 }, { w: 0.042, h: 0.019, y: -0.0725 }]), mad, 0, y0 + 0.09, 0.105 - e / 2);   /* frente: no aparelho de projetar o filme sai por baixo */
    if (s.camera) P.caixa(fw, 0.164, e, 0, y0 + 0.09, -0.105 + e / 2, mad, { semArred: true }); else P.add(chapa(T, fw, 0.164, e, [{ w: 0.06, h: 0.06, y: 0.008 }]), mad, 0, y0 + 0.09, -0.105 + e / 2);   /* fundo: fechado para filmar (nada de luz), com a janela da lâmpada para projetar */
    P.caixa(fw - 0.004, 0.002, 0.19, 0, y0 + e + 0.001, 0, inox, { semArred: true }); P.add(chapa(T, fw - 0.004, 0.145, 0.002, [{ r: 0.0165, y: 0.002 }]), inox, 0, y0 + 0.098, 0.105 - e - 0.001);
    P.add(chapa(T, 0.05, 0.05, 0.003, [{ w: 0.026, h: 0.02 }]), K.metal(0x374151, 0.4), 0, y0 + 0.1, 0.0655); [-1, 1].forEach((k) => P.caixa(0.004, 0.012, 0.03, k * 0.0232, y0 + 0.12, 0.0815, aco, { semArred: true }));   /* placa da janela, com o furo do quadro */
    [-1, 1].forEach((k) => { P.caixa(e, 0.18, 0.014, k * (fw / 2 - e / 2), y0 + 0.09, 0.098, mad, { semArred: true }); P.caixa(e, 0.18, 0.014, k * (fw / 2 - e / 2), y0 + 0.09, -0.098, mad, { semArred: true }); P.caixa(0.002, 0.164, 0.182, k * 0.0635, y0 + 0.09, 0, visor ? K.vidro(0xe6eef4, 0.12) : mad, { semArred: true }); });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => P.caixa(0.012, 0.012, 0.212, a * 0.06, H0 + 0.09 + b * 0.085, 0, lat, { semArred: true }));
    P.sub(0, H0 + 0.1, 0.105, { parte: 'lente' }, (Q) => { Q.cil(0.022, 0.022, 0.012, 0, 0, 0.006, lat, { rx: Math.PI / 2, seg: 20 }); Q.cil(0.017, 0.017, 0.05, 0, 0, 0.035, lat, { rx: Math.PI / 2, seg: 20 }); Q.cil(0.0145, 0.0145, 0.002, 0, 0, 0.061, lig ? K.emissor(0xfff1c4, 1.6) : K.vidro(0x9fb7c8), { rx: Math.PI / 2, seg: 20 }); });
    /* mecanismo */
    const A = [H0 + 0.08, -0.02], D = [H0 + 0.07, 0.03], xz = 0.0371, yz = D[0], tr = trem(P, T, A, D, 0.043, 0.0495, 0, 1, lat, aco);
    P.sub(0.072, A[0], A[1], { parte: 'manivela' }, (Q) => { eixoX(Q, -0.034, 0.024, 0, 0, 0.003, aco); Q.cil(0.007, 0.007, 0.008, -0.002, 0, 0, lat, { rz: Math.PI / 2, seg: 16 }); Q.caixa(0.006, 0.07, 0.01, 0.022, 0.03, 0, lat); Q.cil(0.006, 0.006, 0.035, 0.04, 0.062, 0, K.madeira(0x3b2412), { rz: Math.PI / 2, seg: 14 }); Q.cil(0.0025, 0.0025, 0.006, 0.0605, 0.062, 0, lat, { rz: Math.PI / 2, seg: 10 }); });
    /* eixo do came: roda de 16 dentes, engrenagem cônica, came de largura constante e o disco que empurra os dentes para dentro do filme */
    P.sub(0, D[0], D[1], { parte: 'excentrico375' }, (Q) => {
      eixoX(Q, -0.058, 0.054, 0, 0, 0.0032, aco); Q.add(engrenagem(T, 16, 0.008, 0.0045, tr.faseD, 0.002), aco, 0.0495, 0, 0); Q.add(conica(T, 0.009, 0.004, 12), lat, xz - 0.007, 0, 0);
      const w = PASSO, sh = new T.Shape(), pB = [Math.cos(30 * G) * w, Math.sin(30 * G) * w], pC = [pB[0], -pB[1]]; sh.moveTo(0, 0); const arco = (cx, cy, a0, a1) => { for (let i = 1; i <= 10; i++) { const a = (a0 + (a1 - a0) * i / 10) * G; sh.lineTo(cx + Math.cos(a) * w, cy + Math.sin(a) * w); } }; arco(pB[0], pB[1], 210, 270); arco(0, 0, -30, 30); arco(pC[0], pC[1], 90, 150);
      const g = new T.ExtrudeGeometry(sh, { depth: 0.006, bevelEnabled: false }); g.translate(0, 0, -0.003); g.applyMatrix4(new T.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1)); Q.add(g, lat, 0, 0, 0);
      Q.cil(0.011, 0.011, 0.002, -0.0065, 0, 0, aco, { rz: Math.PI / 2, seg: 20 }); Q.cil(0.0065, 0.0065, 0.006, -0.05, 0, 0, lat, { rz: Math.PI / 2, seg: 14 });
    });
    /* quadro que abraça o came + placa com os dois dentes: uma peça só, que sobe e desce */
    P.sub(0, H0 + 0.1, 0.06, { parte: 'garra375' }, (Q) => {
      const yc = -0.0300, zc = -0.03; [-1, 1].forEach((k) => Q.caixa(0.007, 0.003, 0.046, 0, yc + k * 0.011, zc, aco, { semArred: true })); [-1, 1].forEach((k) => Q.caixa(0.007, 0.025, 0.003, 0, yc, zc + k * 0.0215, aco, { semArred: true }));   /* moldura */
      Q.caixa(0.007, 0.003, 0.01, 0, yc + 0.011, -0.0045, aco, { semArred: true }); Q.caixa(0.007, 0.014, 0.002, 0, yc + 0.0165, 0, aco, { semArred: true });
      Q.caixa(0.034, 0.004, 0.002, 0, -0.0125, 0, aco, { semArred: true }); [-1, 1].forEach((k) => { Q.caixa(0.0035, 0.026, 0.002, k * 0.0153, -0.0015, 0, aco, { semArred: true }); Q.caixa(0.0018, 0.0022, 0.007, k * 0.0152, 0.0095, 0.0045, lat, { semArred: true }); });   /* garfo: a luz passa entre os dois dentes */
    });
    /* eixo do obturador: cônica, eixo e roda de 38 dentes, que move a roda igual presa ao disco */
    { const d = Math.hypot(xz, H0 + 0.062 - yz), a = Math.atan2(H0 + 0.062 - yz, -xz);
      P.sub(xz, yz, 0.0625, { parte: 'eixoObt376' }, (Q) => { eixoZ(Q, -0.0265, 0.034, 0, 0, 0.0025, aco); const cg = conica(T, 0.009, 0.004, 12); cg.rotateY(Math.PI / 2); Q.add(cg, lat, 0, 0, -0.0255); Q.add(engZ(T, 38, d / 2, 0.003, a, 0.002, 4), lat, 0, 0, 0.0305); });
      P.sub(0, H0 + 0.062, 0.088, { parte: 'obturador375' }, (Q) => { setor(Q, T, 0.05, [[-50, 110]], 0.0012, K.pintado(0x1f2937)); Q.add(engZ(T, 38, d / 2, 0.003, a + Math.PI + Math.PI / 38, 0.002, 4), aco, 0, 0, 0.005); eixoZ(Q, -0.002, 0.0095, 0, 0, 0.0025, aco); }); }
    ponte(P, 0.0555, 0.002, [[A[0], A[1]], tr.B, [D[0], D[1]]], 0.008, lat); P.caixa(0.002, A[0] - H0 - 0.008, 0.008, 0.0555, (A[0] + H0 + 0.008) / 2, A[1], lat, { semArred: true }); P.caixa(0.002, D[0] - H0 - 0.008, 0.008, 0.0555, (D[0] + H0 + 0.008) / 2, D[1], lat, { semArred: true }); P.caixa(0.003, D[0] - H0 - 0.008, 0.01, -0.057, (D[0] + H0 + 0.008) / 2, D[1], lat, { semArred: true });
    /* carretel de cima */
    const garfo = (yc, zc, ya, x) => [-1, 1].forEach((k) => P.caixa(0.003, Math.abs(yc - ya) + 0.006, 0.01, k * x, (yc + ya) / 2, zc, lat, { semArred: true }));
    garfo(H0 + 0.25, 0.05, H0 + 0.18, 0.0265); if (!s.camera) P.caixa(0.056, 0.003, 0.012, 0, H0 + 0.1815, 0.05, lat, { semArred: true });
    P.sub(0, H0 + 0.25, 0.05, { parte: 'rolo' }, (Q) => { kit.carretel(Q, c, r ? 0.032 : 0.011, 0.045, 0.036, { madeira: true }); eixoX(Q, -0.031, s.camera ? 0.066 : 0.04, 0, 0, 0.003, aco); const x = s.camera ? 0.066 : 0.04; Q.caixa(0.003, 0.03, 0.007, x, 0.012, 0, lat, { semArred: true }); Q.cil(0.0035, 0.0035, 0.014, x + 0.008, 0.024, 0, K.madeira(0x3b2412), { rz: Math.PI / 2, seg: 12 }); });   /* manivelinha de rebobinar no próprio carretel */
    if (s.camera) {
      /* câmara escura: caixa do filme virgem em cima e carretel que recolhe o filme exposto, dentro da caixa */
      const y1 = H0 + 0.18, h = 0.122; [[0.0], [0.1]].forEach(([z]) => P.caixa(0.116, h, 0.006, 0, y1 + h / 2, z, mad, { semArred: true })); P.caixa(0.116, 0.006, 0.106, 0, y1 + h + 0.003, 0.05, mad, { semArred: true }); [-1, 1].forEach((k) => P.caixa(0.002, h, 0.094, k * 0.056, y1 + h / 2, 0.05, visor ? K.vidro(0xe6eef4, 0.12) : mad, { semArred: true }));
      const E = [H0 + 0.05, -0.045]; garfo(E[0], E[1], H0 + 0.008, 0.0245);
      P.sub(0, E[0], E[1], { parte: 'recolhe' }, (Q) => { kit.carretel(Q, c, r ? 0.032 : 0.011, 0.036, 0.036, { madeira: true, papel: 'rec' }); });
      P.sub(0.043, E[0], E[1], { parte: 'friccao376' }, (Q) => { Q.add(engrenagem(T, 14, 0.0072, 0.0042, ang(E, A) + Math.PI / 14, 0.002), aco, 0, 0, 0); eixoX(Q, -0.019, 0.003, 0, 0, 0.0022, aco); Q.cil(0.0085, 0.0085, 0.0025, -0.0145, 0, 0, K.tecido(0x7f1d1d), { rz: Math.PI / 2, seg: 18 }); });   /* embreagem de fricção: a roda gira sempre igual, o carretel escorrega conforme enche */
      if (filma) P.esfera(0.004, 0.03, H0 + 0.165, 0.107, obj && obj.ligado ? K.emissor(0xef4444, 2) : K.plastico(0x7f1d1d, 0.4));
    }
    if (s.lanterna) {
      const ch = K.pintado(0x1f2937), lz = -0.27, yh = H0 + 0.1;
      P.add(chapa(T, 0.22, 0.26, 0.006, [{ r: 0.05, y: -0.03 }]), ch, 0, H0 + 0.13, lz + 0.117); P.caixa(0.22, 0.26, 0.006, 0, H0 + 0.13, lz - 0.117, ch, { semArred: true }); P.caixa(0.22, 0.006, 0.228, 0, H0 + 0.003, lz, ch, { semArred: true }); P.add((() => { const g = chapa(T, 0.22, 0.228, 0.006, [{ r: 0.036 }]); g.rotateX(Math.PI / 2); return g; })(), ch, 0, H0 + 0.257, lz);
      [-1, 1].forEach((k) => P.add((() => { const g = chapa(T, 0.228, 0.248, 0.004, [{ w: 0.07, h: 0.06, y: -0.028 }]); g.rotateY(Math.PI / 2); return g; })(), ch, k * 0.107, H0 + 0.13, lz)); [-1, 1].forEach((k) => P.caixa(0.002, 0.064, 0.074, k * 0.1035, H0 + 0.102, lz, K.vidro(0x7c2d12, 0.45), { semArred: true }));   /* janelinhas de vidro vermelho: vê-se a lâmpada acesa */
      { const pc = [[0.05, 0], [0.04, 0.12]].map(([a, b]) => new T.Vector2(a, b)); P.add(new T.LatheGeometry(pc, 16), ch, 0, H0 + 0.26, lz); } P.caixa(0.1, 0.012, 0.1, 0, H0 + 0.395, lz, ch); [-1, 1].forEach((k) => P.caixa(0.006, 0.014, 0.006, k * 0.037, H0 + 0.384, lz, ch, { semArred: true }));
      { const an = [[0.05, 0], [0.056, 0], [0.056, 0.04], [0.05, 0.04]].map(([a, b]) => new T.Vector2(a, b)), g = new T.LatheGeometry(an, 28); g.rotateX(Math.PI / 2); P.add(g, lat, 0, yh, lz + 0.112); } [[0.122, 0.004], [0.143, 0.004]].forEach(([z, q]) => { const g = new T.SphereGeometry(0.05, 24, 8); g.scale(1, 1, 0.12); P.add(g, K.vidro(0xd7e5ee, 0.35), 0, yh, lz + z); });   /* condensador: duas lentes grossas */
      P.esfera(0.028, 0, yh, lz, lig ? K.emissor(0xffe6a8, 3) : K.vidro(0xeeeeee, 0.5)); P.cil(0.013, 0.015, 0.03, 0, yh - 0.04, lz, lat, { seg: 16 }); P.cil(0.006, 0.006, 0.04, 0, H0 + 0.026, lz, aco, { seg: 10 }); { const g = new T.SphereGeometry(0.05, 18, 8, 0, TAU, 0, 0.9); g.rotateX(-Math.PI / 2); P.add(g, K.metal(0xe5e7eb, 0.2), 0, yh, lz - 0.008); P.caixa(0.012, yh - H0 - 0.004, 0.004, 0, (yh + H0) / 2, lz - 0.0585, aco); }   /* [378ª] haste do refletor */
      P.caixa(0.5, 0.02, 0.74, 0, -0.01, -0.07, mad, { semArred: true });
      /* caixa que recebe o filme: naquele aparelho não havia bobina de baixo, o filme caía num cesto */
      P.sub(0, 0, 0.198, { parte: 'saco' }, (Q) => { const ma = K.madeira(0x7a4b26), pan = K.tecido(0xd6cfc0); Q.caixa(0.154, 0.004, 0.182, 0, 0.002, 0, ma, { semArred: true }); [-1, 1].forEach((k) => { Q.caixa(0.005, 0.05, 0.182, k * 0.0745, 0.029, 0, ma, { semArred: true }); Q.caixa(0.002, 0.046, 0.174, k * 0.0705, 0.027, 0, pan, { semArred: true }); }); Q.caixa(0.144, 0.05, 0.005, 0, 0.029, 0.0885, ma, { semArred: true }); Q.caixa(0.139, 0.046, 0.002, 0, 0.027, 0.0845, pan, { semArred: true }); Q.caixa(0.139, 0.002, 0.172, 0, 0.005, 0, pan, { semArred: true }); });
    }
    P.caixa(0.11, 0.004, 0.17, 0, H0 + 0.001, 0, preto, { semArred: true });
  }

  /* ═════════ 4) PROJETOR DE 35 MM ═════════ */
  const P35 = { rolo: [1.6, 0.06], rec: [0.74, 0.24], entra: [1.2, 0.093], malta: [1.085, 0.093], sai: [1.02, 0.093] };
  function projetor35(P, c, kit) {
    const { K, T, obj } = c, filma = kit.modo(obj) === 'filmar', lig = !!(obj && obj.ligado) && !filma, ferro = K.pintado(0x334155), claro = K.pintado(0xaeb6c2), aco = K.pintado(0xccd2d8), lat = K.metal(0xc9a24a, 0.28), r = kit.roloDe(obj && obj.rolo ? obj : null), visor = !(obj && obj.cineVisor316 === false);
    P.cil(0.05, 0.07, 0.91, 0, 0.495, 0, ferro, { seg: 20 }); P.caixa(0.5, 0.04, 0.6, 0, 0.02, 0.04, ferro, { r: 0.01 }); P.cil(0.085, 0.085, 0.012, 0, 0.046, 0, ferro, { seg: 24 });
    /* corpo oco: tampo e base com a passagem do filme, frente e fundo com o furo da luz, lados de vidro */
    const zf = 0.108; [[1.26, 0.034], [0.96, 0.03]].forEach(([y, l]) => { const g = chapa(T, 0.22, 0.3, 0.02, [{ w: 0.044, h: l, y: -zf }]); g.rotateX(Math.PI / 2); g.rotateY(Math.PI); g.scale(1, 1, 1); P.add(g, ferro, 0, y, 0); });
    P.add(chapa(T, 0.22, 0.28, 0.02, [{ r: 0.026, y: 0.02 }]), ferro, 0, 1.11, 0.14); P.add(chapa(T, 0.22, 0.28, 0.02, [{ r: 0.03, y: 0.02 }]), ferro, 0, 1.11, -0.14);
    P.add(chapa(T, 0.214, 0.278, 0.002, [{ r: 0.026, y: 0.02 }]), claro, 0, 1.11, 0.129); P.add(chapa(T, 0.214, 0.278, 0.002, [{ r: 0.03, y: 0.02 }]), claro, 0, 1.11, -0.129);
    P.add(chapa(T, 0.05, 0.06, 0.006, [{ w: 0.022, h: 0.016 }]), K.metal(0x374151, 0.4), 0, 1.13, 0.0995); [-1, 1].forEach((k) => P.caixa(0.0035, 0.06, 0.0025, k * 0.0215, 1.13, 0.1055, aco, { semArred: true })); P.add(chapa(T, 0.05, 0.05, 0.003, [{ w: 0.026, h: 0.02 }]), aco, 0, 1.13, 0.112); [-1, 1].forEach((k) => P.caixa(0.006, 0.01, 0.015, k * 0.0215, 1.15, 0.1205, aco, { semArred: true }));   /* janela (atrás) e porta de pressão (na frente), com o quadro entre as duas */
    [-1, 1].forEach((k) => P.caixa(0.002, 0.28, 0.26, k * 0.1105, 1.11, 0, visor ? K.vidro(0xdbe7f0, 0.18) : K.pintado(0x475569), { semArred: true }));
    P.caixa(0.05, 0.012, 0.012, 0.02, 1.095, 0.0985 - 0.03, aco, { semArred: true });
    /* placa do mecanismo e o eixo vertical (1 volta por quadro) */
    const xv = -0.065, zv = 0.063, xp = -0.1005; P.caixa(0.003, 0.262, 0.13, xp, 1.11, 0.058, K.pintado(0x64748b), { semArred: true });
    const mancal = (y, z, x0) => P.caixa(Math.abs(x0 - xp), 0.009, 0.009, (x0 + xp) / 2, y, z, claro, { semArred: true });
    P.sub(xv, 1.11, zv, { parte: 'eixoV376' }, (Q) => {
      Q.cil(0.003, 0.003, 0.252, 0, 0, 0, aco, { seg: 12 }); const conV = (y, cima) => { const g = conica(T, 0.009, 0.004, 12); g.rotateZ(cima ? Math.PI / 2 : -Math.PI / 2); Q.add(g, lat, 0, y - 1.11, 0); };
      conV(1.078, true); conV(1.055, true); conV(0.997, false);
      [P35.entra[0], P35.sai[0]].forEach((y) => { Q.cil(0.0058, 0.0058, 0.022, 0, y - 1.11, 0, aco, { seg: 14 }); const pts = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU * 4; pts.push(new T.Vector3(Math.cos(a) * 0.0066, y - 1.11 - 0.010 + i / 48 * 0.02, Math.sin(a) * 0.0066)); } Q.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 72, 0.0014, 5, false), lat, 0, 0, 0); });
    });
    mancal(1.226, zv, xv - 0.0035); mancal(1.14, zv, xv - 0.0035);
    [['dentadoA376', P35.entra], ['dentadoB376', P35.sai]].forEach(([k, [y, z]]) => { P.sub(0, y, z, { parte: k }, (Q) => { dentado(Q, T, K, aco); eixoX(Q, xp, 0.024, 0, 0, 0.0032, aco); Q.add(engrenagem(T, 36, 0.022, 0.006, 0, 0.003, 4), lat, xv, 0, 0); if (k === 'dentadoB376') { Q.cil(0.008, 0.008, 0.006, -0.04, 0, 0, lat, { rz: Math.PI / 2, seg: 18 }); } }); });
    /* cruz de malta: o pino entra na ranhura e gira a cruz 90°; no resto da volta o disco redondo a deixa travada */
    const d = 0.03, ra = d * Math.SQRT1_2, xm = -0.034;
    P.sub(0, P35.malta[0], P35.malta[1], { parte: 'cruz316' }, (Q) => {
      dentado(Q, T, K, aco); eixoX(Q, xm - 0.004, 0.02, 0, 0, 0.003, aco); const sh = new T.Shape(), n = 4, rt = 0.0124, dsc = d; let ini = true; const pt = (x, y) => { ini ? sh.moveTo(x, y) : sh.lineTo(x, y); ini = false; };
      for (let i = 0; i < n; i++) { const a = (i * 90 + 45) * G, L = (rr, t) => pt(Math.cos(a) * rr - Math.sin(a) * t, Math.sin(a) * rr + Math.cos(a) * t), w = 0.0019; L(ra, -w - 0.0015); L(ra, -w); L(0.0075, -w); L(0.0065, 0); L(0.0075, w); L(ra, w); L(ra, w + 0.0015); const b = (i * 90 + 90) * G, cx = Math.cos(b) * dsc, cy = Math.sin(b) * dsc, a0 = Math.atan2(Math.sin(a) * ra + Math.cos(a) * 0.0034 - cy, Math.cos(a) * ra - Math.sin(a) * 0.0034 - cx), m = b + Math.PI; let da = a0 - m; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU; for (let k = 1; k < 8; k++) { const q = m + da * (1 - k / 4); pt(cx + Math.cos(q) * Math.max(rt, Math.hypot(Math.cos(a) * ra - cx, Math.sin(a) * ra - cy) * 0.86), cy + Math.sin(q) * Math.max(rt, Math.hypot(Math.cos(a) * ra - cx, Math.sin(a) * ra - cy) * 0.86)); } }
      sh.closePath(); const g = new T.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: false, curveSegments: 8 }); g.translate(0, 0, -0.002); g.applyMatrix4(new T.Matrix4().set(0, 0, 1, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 1)); Q.add(g, lat, xm, 0, 0);
    });
    P.sub(0, P35.malta[0], zv, { parte: 'pinoMalta376' }, (Q) => {   /* no começo do quadro (fase 0) o pino está a 45° antes da linha dos centros (+z) */
      eixoX(Q, xv + 0.005, xm - 0.0045, 0, 0, 0.003, aco); { const g = conica(T, 0.009, 0.004, 12); g.rotateY(Math.PI); Q.add(g, lat, xv + 0.0075, 0, 0); }
      const a = 135 * G; Q.cil(0.0075, 0.0075, 0.004, xm - 0.0065, 0, 0, aco, { rz: Math.PI / 2, seg: 20 }); Q.caixa(0.003, ra + 0.004, 0.007, xm - 0.0065, Math.cos(a) * ra / 2, Math.sin(a) * ra / 2, aco, { rx: a, semArred: true }); Q.cil(0.0016, 0.0016, 0.0085, xm - 0.0015, Math.cos(a) * ra, Math.sin(a) * ra, lat, { rz: Math.PI / 2, seg: 10 });
    });
    P.caixa(0.005, 0.007, 0.03, -0.0485, P35.malta[0], zv - 0.016, claro, { semArred: true }); P.caixa(0.052, 0.007, 0.005, -0.0745, P35.malta[0], zv - 0.031, claro, { semArred: true });
    /* obturador de duas pás, atrás da janela */
    P.sub(xv, 1.062, 0.0, { parte: 'eixoObt376' }, (Q) => { eixoZ(Q, -0.024, zv - 0.006, 0, 0, 0.0028, aco); const g = conica(T, 0.009, 0.004, 12); g.rotateY(-Math.PI / 2); g.rotateY(Math.PI); g.rotateY(Math.PI); Q.add(g, lat, 0, 0, zv - 0.0075); Q.add(engZ(T, 65, 0.0325, 0.004, 0, 0.002, 5), lat, 0, 0, -0.02); }); mancal(1.062, 0.02, xv - 0.003);
    P.sub(0, 1.062, -0.035, { parte: 'obturador375' }, (Q) => { setor(Q, T, 0.086, [[77, 193], [257, 373]], 0.0015, K.pintado(0x0f172a)); Q.cil(0.011, 0.011, 0.006, 0, 0, 0, aco, { rx: Math.PI / 2, seg: 16 }); Q.add(engZ(T, 65, 0.0325, 0.004, Math.PI + Math.PI / 65, 0.002, 5), aco, 0, 0, 0.015); eixoZ(Q, -0.004, 0.034, 0, 0, 0.003, aco); }); P.caixa(0.012, 0.099, 0.008, 0, 1.0195, -0.005, claro, { semArred: true });
    /* manivela e rodas de redução, do lado do visor */
    { const A = [1.02, 0.012], D = [0.99, zv], tr = trem(P, T, A, D, 0.092, 0.084, 0, -1, lat, aco);
      P.sub(0, D[0], D[1], { parte: 'engD376' }, (Q) => { eixoX(Q, xv + 0.004, 0.09, 0, 0, 0.003, aco); const g = conica(T, 0.009, 0.004, 12); g.rotateY(Math.PI); Q.add(g, lat, xv + 0.0075, 0, 0); Q.add(engrenagem(T, 16, 0.008, 0.0045, tr.faseD, 0.002), aco, 0.084, 0, 0); });
      P.sub(0.118, A[0], A[1], { parte: 'manivela' }, (Q) => { eixoX(Q, -0.03, 0.024, 0, 0, 0.0035, aco); Q.cil(0.011, 0.011, 0.008, -0.002, 0, 0, aco, { rz: Math.PI / 2, seg: 18 }); Q.caixa(0.007, 0.11, 0.014, 0.022, 0.048, 0, aco, { r: 0.003 }); Q.cil(0.0095, 0.0095, 0.055, 0.053, 0.096, 0, K.madeira(0x3b2412), { rz: Math.PI / 2, seg: 16 }); Q.cil(0.004, 0.004, 0.004, 0.0825, 0.096, 0, aco, { rz: Math.PI / 2, seg: 12 }); });
      ponte(P, 0.0985, 0.0025, [A, tr.B, D], 0.009, claro); P.caixa(0.0025, D[0] - 0.97, 0.009, 0.0985, (D[0] + 0.97) / 2, D[1], claro, { semArred: true }); P.caixa(0.0025, A[0] - 0.97, 0.009, 0.0985, (A[0] + 0.97) / 2, A[1], claro, { semArred: true }); }
    /* casa da lâmpada: caixa oca, espelho atrás e condensador na frente */
    { const lz = -0.3; P.add(chapa(T, 0.24, 0.3, 0.01, [{ r: 0.045, y: 0.01 }]), ferro, 0, 1.12, lz + 0.145); P.caixa(0.24, 0.3, 0.01, 0, 1.12, lz - 0.145, ferro, { semArred: true }); P.caixa(0.24, 0.01, 0.28, 0, 0.975, lz, ferro, { semArred: true }); { const g = chapa(T, 0.24, 0.28, 0.01, [{ r: 0.046 }]); g.rotateX(Math.PI / 2); P.add(g, ferro, 0, 1.265, lz); }
      [-1, 1].forEach((k) => { const g = chapa(T, 0.28, 0.28, 0.006, [{ w: 0.09, h: 0.08, y: 0.01 }]); g.rotateY(Math.PI / 2); P.add(g, ferro, k * 0.117, 1.12, lz); P.caixa(0.002, 0.084, 0.094, k * 0.113, 1.13, lz, K.vidro(0x14532d, 0.45), { semArred: true }); });
      P.add(new T.LatheGeometry([[0.05, 0], [0.05, 0.15]].map(([a, b]) => new T.Vector2(a, b)), 18), ferro, 0, 1.27, lz); P.cil(0.066, 0.066, 0.006, 0, 1.44, lz, ferro, { seg: 20 }); [-1, 1].forEach((k) => P.caixa(0.006, 0.02, 0.006, k * 0.047, 1.428, lz, ferro, { semArred: true }));
      P.esfera(0.026, 0, 1.13, lz, lig ? K.emissor(0xfff1c4, 2.4) : K.vidro(0xd1d5db, 0.5)); P.cil(0.014, 0.016, 0.04, 0, 1.09, lz, lat, { seg: 16 }); P.cil(0.006, 0.006, 0.095, 0, 1.026, lz, aco, { seg: 10 }); { const g = new T.SphereGeometry(0.07, 20, 8, 0, TAU, 0, 0.85); g.rotateX(-Math.PI / 2); P.add(g, K.metal(0xe5e7eb, 0.2), 0, 1.13, lz - 0.02); P.caixa(0.014, 0.156, 0.004, 0, 1.055, lz - 0.0905, aco); }
      const g = new T.SphereGeometry(0.045, 24, 8); g.scale(1, 1, 0.14); P.add(g, K.vidro(0xd7e5ee, 0.35), 0, 1.13, lz + 0.137); P.add(g.clone(), K.vidro(0xd7e5ee, 0.35), 0, 1.13, lz + 0.124); }
    P.sub(0, 1.13, 0.15, { parte: 'lente' }, (Q) => { const g = new T.LatheGeometry([[0.0255, 0], [0.032, 0], [0.032, 0.13], [0.034, 0.13], [0.034, 0.14], [0.0265, 0.14], [0.0255, 0]].map(([a, b]) => new T.Vector2(a, b)), 28); g.rotateX(Math.PI / 2); Q.add(g, K.plastico(0x111111, 0.5), 0, 0, 0); [0.02, 0.13].forEach((z) => Q.cil(0.026, 0.026, 0.002, 0, 0, z, lig ? K.emissor(0xfff1c4, 1.4) : K.vidro(0x9fb7c8, 0.5), { rx: Math.PI / 2, seg: 24 })); [0.05, 0.06, 0.07].forEach((z) => Q.cil(0.0335, 0.0335, 0.004, 0, 0, z, aco, { rx: Math.PI / 2, seg: 28 })); });
    /* braços AO LADO das bobinas: elas giram livres, só o eixo as atravessa */
    const xb = -0.05, [ya, za] = P35.rolo, [yr, zr] = P35.rec; P.caixa(0.014, ya - 1.26, 0.03, xb, (ya + 1.27) / 2 + 0.002, za, aco, { r: 0.003 }); P.cil(0.02, 0.02, 0.016, xb, ya, za, aco, { rz: Math.PI / 2, seg: 20 });
    ponte(P, xb, 0.014, [[0.945, 0.1], [0.86, 0.2], [yr, zr]], 0.024, aco); P.caixa(0.014, 0.022, 0.05, xb, 0.942, 0.095, aco, { semArred: true });
    const bob = (Q, papel) => { kit.carretel(Q, c, r ? 0.12 : 0.03, 0.15, 0.04, { raios: true, papel }); eixoX(Q, xb, 0.034, 0, 0, 0.0045, aco); Q.cil(0.009, 0.007, 0.012, 0.036, 0, 0, aco, { rz: Math.PI / 2, seg: 16 }); };
    P.sub(0, ya, za, { parte: 'rolo' }, (Q) => { bob(Q, 'alim'); Q.caixa(0.005, 0.06, 0.01, 0.045, 0.025, 0, aco, { semArred: true }); Q.cil(0.006, 0.006, 0.024, 0.059, 0.05, 0, K.madeira(0x3b2412), { rz: Math.PI / 2, seg: 14 }); });
    P.sub(0, yr, zr, { parte: 'recolhe' }, (Q) => { bob(Q, 'rec'); Q.cil(0.016, 0.016, 0.006, -0.036, 0, 0, lat, { rz: Math.PI / 2, seg: 22 }); });
    /* correia do rolete de saída até a bobina de baixo */
    { const x = -0.038, A = P35.sai, B = P35.rec, a = Math.atan2(B[1] - A[1], B[0] - A[0]), n = a + Math.PI / 2, ln = (s) => { const p = [[A[0] + Math.cos(n) * s * 0.0088, A[1] + Math.sin(n) * s * 0.0088], [B[0] + Math.cos(n) * s * 0.0168, B[1] + Math.sin(n) * s * 0.0168]]; return p; }; const p = [], [a1, b1] = ln(1), [a2, b2] = ln(-1), arco = (C, R, f0, f1) => { for (let i = 1; i < 8; i++) { const f = f0 + (f1 - f0) * i / 8; p.push([C[0] + Math.cos(f) * R, C[1] + Math.sin(f) * R]); } }; p.push(a1); for (let i = 1; i < 6; i++) p.push([a1[0] + (b1[0] - a1[0]) * i / 6, a1[1] + (b1[1] - a1[1]) * i / 6]); p.push(b1); arco(B, 0.0168, n, n - Math.PI); p.push(b2); for (let i = 1; i < 6; i++) p.push([b2[0] + (a2[0] - b2[0]) * i / 6, b2[1] + (a2[1] - b2[1]) * i / 6]); p.push(a2); arco(A, 0.0088, n + Math.PI, n);
      P.add(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(([y, z]) => new T.Vector3(x, y, z)), true), 72, 0.0016, 6, true), K.borracha ? K.borracha(0x1c1917) : K.plastico(0x1c1917, 0.8), 0, 0, 0); }
    P.sub(0.119, 1.2, -0.08, { parte: 'ligar' }, (Q) => { Q.caixa(0.016, 0.04, 0.03, 0, 0, 0, K.plastico(0x111111, 0.5)); Q.caixa(0.008, 0.02, 0.01, 0.01, 0, 0, obj && obj.ligado ? K.emissor(filma ? 0xef4444 : 0x22c55e) : K.plastico(0xb91c1c, 0.4)); });
  }

  /* ═════════ 5) MONTE DE FILME DENTRO DA CAIXA (Lumière projetando) ═════════ */
  /** fita dobrada em vai e vem que enche a caixa; devolve { geo, tris }: o que aparece é a parte já caída */
  function monte(T) {
    const pos = [], uv = [], idx = [], larg = 0.0175, voltas = 46, seg = 10; let sd = 7; const rn = () => { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }; let k = 0, s = 0, zA = -0.07, xA = 0, fA = 0;
    for (let v = 0; v < voltas; v++) {
      const ida = v % 2 === 0, zB = (ida ? 1 : -1) * (0.052 + rn() * 0.022), xB = (rn() - 0.5) * 0.085, fB = (rn() - 0.5) * 0.7, y0 = 0.007 + v / voltas * 0.033, on = 0.002 + rn() * 0.004, vz = rn() * TAU;
      for (let i = 0; i <= seg; i++) { const t = i / seg, z = zA + (zB - zA) * t, x = xA + (xB - xA) * t, f = fA + (fB - fA) * t, y = y0 + Math.sin(t * Math.PI) * on + Math.sin(t * 9 + vz) * 0.001 + t * 0.0007, cx = Math.cos(f) * larg, cz = Math.sin(f) * larg, L = (q) => Math.max(-0.068, Math.min(0.068, q)); pos.push(L(x - cx), y, Math.max(-0.082, Math.min(0.082, z - cz)), L(x + cx), y + (rn() - 0.5) * 0.001, Math.max(-0.082, Math.min(0.082, z + cz))); uv.push(0, s, 1, s); s += Math.abs(zB - zA) / seg / PASSO / 6; if (i < seg) idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); else if (v < voltas - 1) idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); k += 2; }
      zA = zB; xA = xB; fA = fB;
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return { geo: g, tris: idx.length };
  }
  window.Cine376 = { PASSO, puxa, puxaLumiere, puxaMalta, altGarra, aberto, GIROS, lumiere, projetor35, P35, monte, engrenagem, engZ, conica, chapa };
})();
