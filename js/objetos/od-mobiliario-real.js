/* =====================================================================================================================
 * [218ª] MOBILIÁRIO REAL (medido pelo usuário, com fotos) — 6 mesas, 7 armários/estantes e o banco regulável.
 *
 * Pedido verbatim: "Para adicionar ao catálogo de objetos ou variações de objetos: Mesa 1 [...] Mesa 6, armário metálico 1/2/3, armário de
 * madeira 1 (com portas) e 2/3/4 (sem portas), mesa 3 (bancada), cadeira regulável [...] Faça os armários com a possibilidade de
 * colocar/retirar suas estantes internas, colocar/retirar as portas (os que tiverem). Há imagens nas pastas com os nomes correspondentes."
 *
 * Entram como MODELOS dos tipos que já existem (Objetos › Mobiliário): mesas em 'mesa', armários/estantes em 'armario', o banco em
 * 'cadeira' — escolhidos no campo "Modelo" da janela de propriedades (e no cabeçalho da ferramenta Objetos).
 * Convenções do ObjDet: frente = +z local (quem usa), base em y = 0, x = largura (esquerda → direita), z = profundidade.
 * Medidas: as do usuário, em metros. Quando o objeto é esticado (Largura/Profundidade/Altura do painel → "✏️ Personalizado"), as peças
 * acompanham proporcionalmente (escala sx/sy/sz sobre o desenho medido).
 * ESTIMATIVAS (o usuário pediu "estime pela foto"): largura do armário metálico 2 e 3 (100 cm) e do armário de madeira 2 (140 cm);
 * as divisórias verticais do armário de madeira 3 (3, a cada ~62 cm) e a posição das gavetas/caixas de tomada da bancada vêm das fotos.
 * ESTANTES E PORTAS REMOVÍVEIS: obj.estantesRetiradas = [índices] (cada estante interna tem a sua caixa no painel), obj.semPortas = true
 * (retira as portas), obj.portasAbertas = true (portas abertas a ~100°). No banco: obj.semAssento = true (assento retirado do encaixe).
 * [219ª] Mesas 7 a 10 (balcões curvos e mesinhas de metal): desenhadas em planta (x, z) e extrudadas na vertical (contornoPlanta /
 * deslocar / extPlanta / paredePlanta). A Mesa 10 tem 3 estantes removíveis (mesmo painel dos armários). Mesas 11 e 12 e as 4 cadeiras
 * das fotos (giratória azul, longarina de 2 lugares, cadeira azul de tecido, cadeira vermelha empilhável).
 * JavaScript global, sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet;

  /** Desenho em medidas reais (w0 × h0 × d0) com escala para as medidas do objeto (c.W, c.H, c.D). Coordenadas: x centrado, y do chão,
   *  z centrado (−d/2 = fundo, +d/2 = frente). */
  function mk(P, c, w0, h0, d0) {
    const sx = c.W / w0, sy = c.H / h0, sz = c.D / d0;
    const box = (x0, x1, y0, y1, z0, z1, mat, o) => {
      const w = Math.abs(x1 - x0) * sx, h = Math.abs(y1 - y0) * sy, d = Math.abs(z1 - z0) * sz;
      if (!(w > 1e-4 && h > 1e-4 && d > 1e-4)) return;
      P.caixa(w, h, d, (x0 + x1) / 2 * sx, (y0 + y1) / 2 * sy, (z0 + z1) / 2 * sz, mat, o);
    };
    const boxC = (cx, cy, cz, w, h, d, mat, o) => box(cx - w / 2, cx + w / 2, cy - h / 2, cy + h / 2, cz - d / 2, cz + d / 2, mat, o);
    /** caixa girada (opc.rx/ry/rz) — tamanhos e centro em medidas reais */
    const boxR = (cx, cy, cz, w, h, d, mat, o) => P.caixa(w * sx, h * sy, d * sz, cx * sx, cy * sy, cz * sz, mat, o);
    const cilV = (cx, y0, y1, cz, r, mat, o) => P.cil(r * Math.min(sx, sz), r * Math.min(sx, sz), (y1 - y0) * sy, cx * sx, (y0 + y1) / 2 * sy, cz * sz, mat, o);
    const cilZ = (cx, cy, z0, z1, r, mat) => P.cilDeitado(r * Math.min(sx, sy), (z1 - z0) * sz, 'z', cx * sx, cy * sy, (z0 + z1) / 2 * sz, mat);
    const cilX = (x0, x1, cy, cz, r, mat) => P.cilDeitado(r * Math.min(sy, sz), (x1 - x0) * sx, 'x', (x0 + x1) / 2 * sx, cy * sy, cz * sz, mat);
    return { box, boxC, boxR, cilV, cilZ, cilX, sx, sy, sz };
  }
  const retirada = (obj, i) => Array.isArray(obj && obj.estantesRetiradas) && obj.estantesRetiradas.indexOf(i) >= 0;

  // ═══════════════════════════════════════════ MESAS ═══════════════════════════════════════════
  /* Mesa 1 — tampo 155 × 75 × 3,5 cm, 73,7 cm até o topo; estrutura de metal pintado de preto: em cada lado 2 hastes (5 × 3 cm) a 29,5 cm uma
   * da outra até o pé (71 × 3 × 5 cm); haste central ligando os pés (130 cm entre eles); retângulo rente ao tampo (seção 2,5 × 2,5, lado menor
   * 40 cm); haste frontal de 5 cm × 130 cm ligando as hastes da frente, 22,5 cm abaixo do tampo.
   * Obs.: o usuário chamou os 75 cm de "largura" e os 155 cm de "profundidade"; no app a Largura é o eixo esquerda→direita, por isso o
   * modelo fica 155 (largura) × 75 (profundidade) — a mesma mesa, com a frente (haste frontal) voltada para quem senta. */
  function mesa1(P, c) {
    const { K, cor } = c, M = mk(P, c, 1.55, 0.737, 0.75), H = 0.737, esp = 0.035;
    const tampo = K.madeira(cor || 0xc8a46a, 'mdf'), est = K.pintado(0x1c1c1e);
    M.box(-0.775, 0.775, H - esp, H, -0.375, 0.375, tampo, { r: 0.003, tinta: true });
    const xf = 0.665, zp = 0.295 / 2 + 0.025, yT = H - esp;
    [-1, 1].forEach((s) => {
      M.boxC(s * xf, 0.025, 0, 0.03, 0.05, 0.71, est);                                                    /* pé (71 × 3 × 5) */
      [-zp, zp].forEach((z) => M.box(s * xf - 0.015, s * xf + 0.015, 0.05, yT - 0.025, z - 0.025, z + 0.025, est));   /* hastes 5 × 3 */
      M.box(s * xf - 0.0125, s * xf + 0.0125, yT - 0.025, yT, -0.2, 0.2, est);                           /* lado menor do retângulo (40 cm) */
    });
    [-0.2 + 0.0125, 0.2 - 0.0125].forEach((z) => M.box(-xf - 0.0125, xf + 0.0125, yT - 0.025, yT, z - 0.0125, z + 0.0125, est));   /* lados maiores */
    M.box(-xf + 0.015, xf - 0.015, 0.01, 0.05, -0.015, 0.015, est);                                     /* haste central entre os pés (130 cm) */
    const yF = yT - 0.225; M.box(-xf + 0.015, xf - 0.015, yF - 0.05, yF, zp - 0.015, zp + 0.015, est); /* haste frontal (5 cm, 22,5 cm abaixo do tampo) */
  }

  /* Mesa 2 — tampo 120 × 60 × 2,5, 73,7 cm até o topo; pernas de metal 2 × 2 cm (110,7 × 45 cm de fora a fora); 3 tábuas paralelas de 1,5 cm
   * × 30,3 cm (as das pontas com 45 cm, a do gaveteiro com 39 cm); gaveteiro à direita, 40 × 39 × 30,3, com 3 gavetas de 36,4 × 38 × 7,8
   * (laterais 0,9, traseira 1,3 com 5,8 de altura, frente 1,5). */
  function mesa2(P, c) {
    const { K, cor } = c, M = mk(P, c, 1.20, 0.737, 0.60), H = 0.737, esp = 0.025;
    const mad = K.madeira(cor || 0xb4783f), madG = K.madeira(0xd9b27a, 'mdf'), met = K.pintado(0x17181a), puxa = K.metal(0xb8a46a, 0.3);
    M.box(-0.6, 0.6, H - esp, H, -0.3, 0.3, mad, { r: 0.003, tinta: true });
    const xl = 1.107 / 2 - 0.01, zl = 0.45 / 2 - 0.01, yT = H - esp, yB = yT - 0.303;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => M.boxC(a * xl, yT / 2, b * zl, 0.02, yT, 0.02, met));
    const xin = xl - 0.01;   /* face interna das pernas */
    M.box(-xin, -xin + 0.015, yB, yT, -0.225, 0.225, mad, { tinta: true });          /* tábua da ponta esquerda (45 cm) */
    M.box(xin - 0.015, xin, yB, yT, -0.225, 0.225, mad, { tinta: true });            /* tábua da ponta direita (45 cm) — lateral do gaveteiro */
    const xg0 = xin - 0.40;                                                          /* gaveteiro: 40 cm de largura (tábuas de 1,5 incluídas) */
    M.box(xg0, xg0 + 0.015, yB, yT, 0.225 - 0.39, 0.225, mad, { tinta: true });      /* tábua interna do gaveteiro (39 cm) */
    M.box(-xin + 0.015, xin - 0.015, yB, yT, -0.225, -0.21, mad, { tinta: true });   /* fundo (privacidade) */
    M.box(xg0 + 0.015, xin - 0.015, yB, yB + 0.012, 0.225 - 0.39, 0.225, mad);       /* base do gaveteiro */
    const gx0 = xg0 + 0.015, gx1 = xin - 0.015, pitch = (0.303 - 0.012) / 3;
    for (let i = 0; i < 3; i++) {
      const y0 = yB + 0.012 + i * pitch + 0.003, yf1 = y0 + pitch - 0.006, cx = (gx0 + gx1) / 2, bw = 0.364, bx0 = cx - bw / 2, bx1 = cx + bw / 2, zb0 = 0.21 - 0.38 + 0.015;
      /* [222ª] cada gaveta é uma parte móvel (desliza 30 cm para a frente; guarda objetos) */
      P.sub(0, 0, 0, { movel: { chave: 'gaveta:' + i, tipo: 'gaveta', curso: [0, 0, 0.30 * M.sz], interior: [(bx0 + 0.009) * M.sx, (bx1 - 0.009) * M.sx, (y0 + 0.008) * M.sy, (y0 + 0.078) * M.sy, (zb0 + 0.013) * M.sz, 0.21 * M.sz] } }, (Q) => {
        const G = mk(Q, c, 1.20, 0.737, 0.60);
        G.box(gx0 + 0.002, gx1 - 0.002, y0, yf1, 0.21, 0.225, mad, { tinta: true });  /* frente 1,5 cm */
        G.box(bx0, bx0 + 0.009, y0 + 0.004, y0 + 0.078, zb0, 0.21, madG); G.box(bx1 - 0.009, bx1, y0 + 0.004, y0 + 0.078, zb0, 0.21, madG);   /* laterais 0,9 */
        G.box(bx0 + 0.009, bx1 - 0.009, y0 + 0.004, y0 + 0.062, zb0, zb0 + 0.013, madG);   /* traseira 1,3 × 5,8 */
        G.box(bx0 + 0.009, bx1 - 0.009, y0 + 0.004, y0 + 0.008, zb0 + 0.013, 0.21, K.madeira(0xc49a63, 'mdf'));   /* fundo da gaveta */
        G.cilZ(cx, (y0 + yf1) / 2, 0.225, 0.238, 0.007, puxa);                         /* puxador (botão) */
        if (i === 2) G.cilZ(cx, (y0 + yf1) / 2 - 0.022, 0.225, 0.229, 0.006, K.metal(0xc9b26e, 0.3));   /* fechadura */
      });
    }
  }

  /* Mesa 3 — bancada de laboratório: tampo azul 229,2 × 148 × 5,7 (borda de madeira de 3,4 cm), 89,3 cm até o topo; 3 apoios de concreto
   * (85,5 × 14,3 × 140; o da esquerda com 10 cm); 2 vãos com piso de 6,5 × 92,5 × 59 e mureta central 48 × 92,5 × 15; caixa da gaveta
   * 48 × 18 × 48 (2 cm) com gaveta (frente 45,9 × 16 × 0,9, laterais 13,6 × 45,2 × 1,3) e puxador Ø 1,1 × 5,7 × 3,3; caixa metálica de
   * tomadas 42 × 17,5 × 10 com a caixa de liga/desliga embaixo; tábua de 2 × 8,2 × 148 encostada na parede.
   * [222ª] Pedido: "o conjunto gaveta, caixa metálica com tomadas e caixa de liga/desliga deve ter nas quatro aberturas (antes só 2, do mesmo
   * lado). A caixa de tomadas deve ter 8 tomadas (4 em cima e 4 embaixo, 6 'tipo B' à esquerda e 2 'tipo I' à direita). A caixa com os botões
   * liga/desliga ativa/desativa a energização das tomadas daquela caixa. Considerando a tábua de cima como referência, com a mesa disposta de
   * modo que a tábua fique à esquerda: na frente, gaveta à esquerda e caixa de tomadas à direita; atrás, gaveta à esquerda e caixa à direita
   * também (mesma referência)." → A tábua fica em +x (local). Olhando com a tábua à ESQUERDA, quem olha está no lado −z (frente) virado para +z;
   * a esquerda dele é +x. Em cada vão, nos dois lados (−z e +z): gaveta na ponta +x do vão, caixa de tomadas na ponta −x. As 4 caixas
   * (k = vão·2 + lado) são régua de energia no simulador de PC (js/interacao.js): a bancada recebe um cabo de força numa tomada de parede
   * (entrada na lateral do apoio da direita, junto da tábua) e cada caixa só energiza as suas 8 tomadas com o botão ligado.
   * Tipo B (NEMA 5-15): 2 fendas verticais paralelas + terra redondo embaixo. Tipo I (AS/NZS 3112): 2 fendas inclinadas em "V" invertido +
   * terra vertical embaixo. Gavetas abrem/fecham (E ou duplo clique) e guardam objetos (obj.abertos['gaveta:k']). */
  const BANC = { w: 2.292, d: 1.48, h: 0.893, et: 0.057, vaos: [[-1.018, -0.0935], [0.0495, 0.9755]], zf: 0.70, entrada: [1.1185, 0.30, 0.0] };
  /** Caixas de tomadas da bancada (coordenadas do MODELO): k, lado (−1 = frente/−z, +1 = trás/+z), x0/x1 (caixa), yc (base), face z, tomadas. */
  function bancadaCaixas() {
    const out = [], H = BANC.h, et = BANC.et;
    BANC.vaos.forEach(([a], v) => [-1, 1].forEach((lado, li) => {
      const k = v * 2 + li, x0 = a, x1 = a + 0.42, yc = H - et - 0.175, zFace = lado * BANC.zf;
      /* esquerda→direita de quem olha a caixa de fora: lado −z (olha para +z) a esquerda é +x; lado +z (olha para −z) a esquerda é −x */
      const xsOrdem = [0, 1, 2, 3].map((c) => (lado < 0 ? x1 - 0.065 - c * 0.0967 : x0 + 0.065 + c * 0.0967));
      const tomadas = [];
      [yc + 0.0875 + 0.042, yc + 0.0875 - 0.042].forEach((ty, row) => xsOrdem.forEach((tx, col) => tomadas.push({ n: row * 4 + col, x: tx, y: ty, tipo: col < 3 ? 'B' : 'I' })));
      out.push({ k, lado, x0, x1, yc, zFace, tomadas, chave: { x0: lado < 0 ? x0 + 0.01 : x0 + 0.01, x1: x0 + 0.12 } });
    }));
    return out;
  }
  function mesa3(P, c) {
    const { K, cor, obj } = c, M = mk(P, c, BANC.w, BANC.h, BANC.d), H = BANC.h, et = BANC.et;
    const madT = K.madeira(0x6b3a1e), azul = K.plastico(cor || 0x2b9fc9, 0.45), conc = K.pintado(0xd9d3c5), conc2 = K.pintado(0xbdb6a7);
    const madG = K.madeira(0xd8ad6a, 'mdf'), madC = K.madeira(0x7a4321), caixaMet = K.pintado(0x3a3d42), preto = K.plastico(0x141414), bege = K.plastico(0xe5dcc4), fenda = K.plastico(0x0b0b0b), metalP = K.metal(0xc8ccd0, 0.3);
    M.box(-1.146, 1.146, H - et, H - 0.002, -0.74, 0.74, madT);                                        /* tampo (madeira) */
    M.box(-1.146 + 0.034, 1.146 - 0.034, H - 0.004, H, -0.74 + 0.034, 0.74 - 0.034, azul, { tinta: true });   /* laminado azul */
    const piers = [[-1.118, -1.018], [-0.0935, 0.0495], [0.9755, 1.1185]];
    piers.forEach(([a, b]) => M.box(a, b, 0, 0.855, -0.70, 0.70, conc));
    BANC.vaos.forEach(([a, b]) => {
      M.box(a, b, 0, 0.065, 0.075, 0.665, conc2); M.box(a, b, 0, 0.065, -0.665, -0.075, conc2);       /* pisos dos vãos (frente e fundo) */
      M.box(a, b, 0, 0.48, -0.075, 0.075, conc);                                                      /* mureta central */
    });
    const aberto = (ch, leg) => { const ab = obj && obj.abertos; return ab && Object.prototype.hasOwnProperty.call(ab, ch) ? !!ab[ch] : !!leg; };
    bancadaCaixas().forEach((cx) => {
      const lado = cx.lado, zf = cx.zFace, v = Math.floor(cx.k / 2), b = BANC.vaos[v][1];
      /* ── caixa da gaveta (ponta +x do vão) — z de dentro (zi) até a face (zf) ── */
      const yb = H - et - 0.18, zi = zf - lado * 0.48, zA = Math.min(zi, zf), zB = Math.max(zi, zf), gx0 = b - 0.48, gx1 = b;
      M.box(gx0, gx1, yb, yb + 0.02, zA, zB, madC); M.box(gx0, gx0 + 0.02, yb, H - et, zA, zB, madC); M.box(gx1 - 0.02, gx1, yb, H - et, zA, zB, madC);
      M.box(gx0, gx1, yb, H - et, lado < 0 ? zB - 0.02 : zA, lado < 0 ? zB : zA + 0.02, madC);   /* fundo da caixa (lado de dentro) */
      /* gaveta: sub-conjunto que desliza para fora (33 cm) */
      const gx = (gx0 + gx1) / 2, gy0 = yb + 0.02 + 0.002, ch = 'gaveta:' + cx.k;
      P.sub(0, 0, 0, { movel: { chave: ch, tipo: 'gaveta', rotulo: 'gaveta', curso: [0, 0, lado * 0.33 * M.sz], interior: [(gx - 0.2) * M.sx, (gx + 0.2) * M.sx, (gy0 + 0.004) * M.sy, (gy0 + 0.13) * M.sy, Math.min(zf - lado * 0.439, zf - lado * 0.013) * M.sz, Math.max(zf - lado * 0.439, zf - lado * 0.013) * M.sz] } }, (Q) => {
        const G = mk(Q, c, BANC.w, BANC.h, BANC.d), zo = (z0, z1) => [Math.min(z0, z1), Math.max(z0, z1)];
        let z = zo(zf, zf + lado * 0.009); G.box(gx - 0.2295, gx + 0.2295, gy0, gy0 + 0.156, z[0], z[1], madC);           /* frente externa 45,9 × 16 × 0,9 */
        z = zo(zf - lado * 0.452, zf); G.box(gx - 0.213, gx - 0.2, gy0, gy0 + 0.136, z[0], z[1], madG); G.box(gx + 0.2, gx + 0.213, gy0, gy0 + 0.136, z[0], z[1], madG);   /* laterais */
        z = zo(zf - lado * 0.452, zf - lado * 0.439); G.box(gx - 0.2, gx + 0.2, gy0, gy0 + 0.115, z[0], z[1], madG);      /* traseira */
        z = zo(zf - lado * 0.013, zf); G.box(gx - 0.2, gx + 0.2, gy0, gy0 + 0.136, z[0], z[1], madG);                    /* frente interna */
        z = zo(zf - lado * 0.439, zf - lado * 0.013); G.box(gx - 0.2, gx + 0.2, gy0, gy0 + 0.004, z[0], z[1], madG);      /* fundo da gaveta */
        const zp = zf + lado * (0.009 + 0.033);
        G.cilX(gx - 0.0285, gx + 0.0285, gy0 + 0.08, zp, 0.0055, metalP);                                              /* puxador Ø 1,1 × 5,7 */
        [-1, 1].forEach((sg) => { const zz = zo(zf + lado * 0.009, zp); G.cilZ(gx + sg * 0.0285, gy0 + 0.08, zz[0], zz[1], 0.004, metalP); });
      });
      if (aberto(ch)) { /* a pose inicial é aplicada pelo ObjDet (obj.abertos) */ }
      /* ── caixa metálica de tomadas (ponta −x do vão): 42 × 17,5 × 10, 8 tomadas na face ── */
      const yc = cx.yc, zc = [Math.min(zf, zf - lado * 0.10), Math.max(zf, zf - lado * 0.10)];
      M.box(cx.x0, cx.x1, yc, H - et, zc[0], zc[1], caixaMet);
      /* [335ª] "o raycaster deve ser mais certeiro quanto a desligar a caixa das tomadas e usar uma tomada das 8 de cada caixa" — cada tomada é
         uma parte própria ('bancada-tomada:caixa:n'), mirável sozinha */
      cx.tomadas.forEach((t, iT) => P.sub(0, 0, 0, { parte: 'bancada-tomada:' + cx.k + ':' + (t.n != null ? t.n : iT) }, (Q) => {
        const MM = mk(Q, c, BANC.w, BANC.h, BANC.d);
        const placa = bege, zP = [Math.min(zf, zf + lado * 0.004), Math.max(zf, zf + lado * 0.004)], zS = zf + lado * 0.0045;
        MM.box(t.x - 0.033, t.x + 0.033, t.y - 0.033, t.y + 0.033, zP[0], zP[1], placa);                                    /* espelho da tomada */
        const fz = [Math.min(zS, zS + lado * 0.0015), Math.max(zS, zS + lado * 0.0015)];
        if (t.tipo === 'B') {   /* NEMA 5-15: 2 fendas verticais (6,3 × 1,6 mm de face, 12,7 mm entre centros) + terra redondo */
          [-0.0063, 0.0063].forEach((dx) => MM.box(t.x + dx - 0.0009, t.x + dx + 0.0009, t.y + 0.004, t.y + 0.0115, fz[0], fz[1], fenda));
          MM.cilZ(t.x, t.y - 0.011, fz[0], fz[1], 0.0024, fenda);
        } else {                /* AS/NZS 3112: fendas a ±30° formando um "V" invertido + terra vertical embaixo */
          [-1, 1].forEach((sg) => Q.caixa(0.0018 * MM.sx, 0.0075 * MM.sy, 0.0015 * MM.sz, (t.x + sg * 0.0068) * MM.sx, (t.y + 0.006) * MM.sy, (fz[0] + fz[1]) / 2 * MM.sz, fenda, { rz: sg * Math.PI / 6 }));
          MM.box(t.x - 0.0009, t.x + 0.0009, t.y - 0.0155, t.y - 0.0065, fz[0], fz[1], fenda);
        }
      }));
      /* ── caixa de liga/desliga embaixo da caixa de tomadas: parte preta + frente clara com botão verde (liga) e vermelho (desliga) + lâmpada ── */
      const sx0 = cx.chave.x0, sx1 = cx.chave.x1, zk = [Math.min(zf - lado * 0.10, zf - lado * 0.055), Math.max(zf - lado * 0.10, zf - lado * 0.055)], zk2 = [Math.min(zf - lado * 0.09, zf), Math.max(zf - lado * 0.09, zf)];
      P.sub(0, 0, 0, { parte: 'bancada-chave:' + cx.k }, (Q) => {
        const G = mk(Q, c, BANC.w, BANC.h, BANC.d);
        G.box(sx0, sx1, yc - 0.175, yc, zk[0], zk[1], preto);                                        /* parte preta 11 × 17,5 × 4,5 */
        G.box(sx0 + 0.0025, sx1 - 0.0025, yc - 0.168, yc - 0.008, zk2[0], zk2[1], bege);              /* parte clara 10,5 × 16 × 9 */
      });
      const bx = (sx0 + sx1) / 2, zB0 = [Math.min(zf, zf + lado * 0.008), Math.max(zf, zf + lado * 0.008)];
      P.sub(0, 0, 0, { parte: 'bancada-liga:' + cx.k }, (Q) => { const G = mk(Q, c, BANC.w, BANC.h, BANC.d); G.cilZ(bx, yc - 0.06, zB0[0], zB0[1], 0.012, K.plastico(0x2ba84a)); });   /* verde: liga */
      P.sub(0, 0, 0, { parte: 'bancada-desliga:' + cx.k }, (Q) => { const G = mk(Q, c, BANC.w, BANC.h, BANC.d); G.cilZ(bx, yc - 0.11, zB0[0], zB0[1], 0.012, K.plastico(0xd62828)); });   /* vermelho: desliga */
      /* lâmpada-piloto (material próprio: acende quando as tomadas da caixa têm energia) */
      const lamp = new c.T.MeshStandardMaterial({ color: 0x5a3d00, emissive: 0x000000, roughness: 0.4 });
      P.sub(0, 0, 0, { parte: 'bancada-lampada:' + cx.k }, (Q) => { const G = mk(Q, c, BANC.w, BANC.h, BANC.d); G.cilZ(bx, yc - 0.025, zB0[0], zB0[1], 0.006, lamp); });
    });
    M.box(1.146 - 0.02, 1.146, H, H + 0.082, -0.74, 0.74, madT);                                       /* tábua encostada na parede (+x) */
    M.box(BANC.entrada[0] - 0.004, BANC.entrada[0] + 0.006, BANC.entrada[1] - 0.03, BANC.entrada[1] + 0.03, -0.04, 0.04, preto);   /* entrada do cabo de força (IEC) na lateral do apoio da direita */
  }
  window.ODBancada = { BANC, caixas: bancadaCaixas };

  /* Mesa 4 — tampo branco 99 × 74 × 1,5 (borda escura), 72,5 cm até o topo; pés 60 × 5 × 2 (72,6 cm de fora a fora); perna de 2 barras
   * de 5 cm com vão de 1,5 cm, inclinada, presa ao metal rente ao tampo (5 cm de altura, a partir de 6 cm da frente) a 28,6 cm do início
   * dele; tábua branca entre as pernas com 17,5 × 1,5 cm. */
  function mesa4(P, c) {
    const { K, cor } = c, M = mk(P, c, 0.99, 0.725, 0.74), H = 0.725, esp = 0.015;
    const branco = K.plastico(cor || 0xefeee9, 0.5), borda = K.plastico(0x1d1d1f, 0.4), met = K.pintado(0x1a1b1d);
    M.box(-0.495 + 0.003, 0.495 - 0.003, H - esp, H, -0.37 + 0.003, 0.37 - 0.003, branco, { tinta: true });
    M.box(-0.495, 0.495, H - esp, H, 0.367, 0.37, borda); M.box(-0.495, 0.495, H - esp, H, -0.37, -0.367, borda); M.box(-0.495, -0.492, H - esp, H, -0.37, 0.37, borda); M.box(0.492, 0.495, H - esp, H, -0.37, 0.37, borda);
    const xp = 0.726 / 2 - 0.01, yT = H - esp, zR0 = 0.37 - 0.06, zTop = zR0 - 0.286, zBot = -0.12, dy = (yT - 0.05) - 0.05, dz = zTop - zBot;
    const ang = Math.atan2(dz, dy), L = Math.hypot(dy, dz);
    [-1, 1].forEach((s) => {
      M.boxC(s * xp, 0.025, -0.0, 0.02, 0.05, 0.60, met);                                             /* pé */
      M.box(s * xp - 0.01, s * xp + 0.01, yT - 0.05, yT, zR0 - 0.62, zR0, met);                         /* metal rente ao tampo */
      /* [272ª] as barras passam um pouco por dentro do pé e do metal rente ao tampo (o corte reto da barra inclinada deixava uma fresta
         triangular na emenda): + 5 cm × tg(ângulo) em cada ponta, escondidos dentro das peças horizontais */
      const Lx = L + 2 * 0.05 * Math.abs(Math.tan(ang)) + 0.004;
      [-0.0325, 0.0325].forEach((o) => M.boxR(s * xp, 0.05 + dy / 2, (zBot + zTop) / 2 + o, 0.02, Lx, 0.05, met, { rx: ang }));   /* 2 barras da perna */
    });
    /* [272ª] tábua branca inclinada como as pernas, no vão de 1,5 cm entre as duas barras de cada perna (as pontas entram no vão), com a
       borda de cima encostada no metal rente ao tampo (frente–trás) */
    /* [275ª] medidas do usuário: a chapa tem 17,5 cm de altura (na inclinação) × 1,5 cm de espessura, encaixada no vão entre as pernas duplas
       dos dois lados, e as LATERAIS (o topo de 1,5 cm) são pretas: miolo com a fita de borda preta e as duas faces brancas (0,6 mm) por cima */
    /* [278ª] a tábua é um pouco mais comprida: passa pelo vão das pernas e AVANÇA 1,5 cm para fora delas dos dois lados (face de fora da perna
       em ±(xp + 1 cm) → a tábua vai de −(xp + 2,5 cm) a +(xp + 2,5 cm)) */
    { const ep = 0.015, Lt = 0.175, yB = yT - 0.05, cs = Math.cos(ang), sn = Math.abs(Math.sin(ang)), yA = yB - Lt * cs - ep * sn, yC = yA + Lt * cs / 2 + ep * sn / 2;
      const zC = zBot + (yC - 0.05) / dy * dz, wT = 2 * (xp + 0.01 + 0.015), ef = 0.0006, nY = -Math.sin(ang), nZ = Math.cos(ang);   /* normal da face (rotação em x) */
      M.boxR(0, yC, zC, wT, Lt, ep - 2 * ef, borda, { rx: ang });
      [-1, 1].forEach((k) => { const o = k * (ep / 2 - ef / 2); M.boxR(0, yC + nY * o, zC + nZ * o, wT, Lt, ef, branco, { rx: ang, tinta: true }); }); }
  }

  /* Mesa 5 — madeira: tampo 120 × 76 × 3, 74 cm até o topo; pernas 5,8 × 2,9 (70 cm de fora a fora na lateral); travessas laterais 5,8 × 2,9;
   * tábua central 103 × 39,5 cm embaixo do tampo. */
  function mesa5(P, c) {
    const { K, cor } = c, M = mk(P, c, 1.20, 0.74, 0.76), H = 0.74, esp = 0.03, mad = K.madeira(cor || 0x7a4426);
    M.box(-0.6, 0.6, H - esp, H, -0.38, 0.38, mad, { r: 0.004, tinta: true });
    const xl = 0.515 + 0.0145, zl = 0.35 - 0.029, yT = H - esp;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => M.boxC(a * xl, yT / 2, b * zl, 0.029, yT, 0.058, mad, { tinta: true }));
    [-1, 1].forEach((s) => M.box(s * xl - 0.0145, s * xl + 0.0145, yT - 0.058, yT, -zl + 0.029, zl - 0.029, mad, { tinta: true }));   /* travessas laterais */
    /* [272ª] haste de 5,8 × 2 cm entre a perna da frente e a de trás de cada lado (forma o "H"), com a face de cima a 38,5 cm do chão */
    [-1, 1].forEach((s) => M.box(s * xl - 0.01, s * xl + 0.01, 0.385 - 0.058, 0.385, -zl + 0.029, zl - 0.029, mad, { tinta: true }));
    M.box(-0.515, 0.515, yT - 0.395, yT, -0.0075, 0.0075, mad, { tinta: true });                         /* tábua central */
  }

  /* Mesa 6 — tampo 100,3 × 75,5 × 1,5, 72,8 cm até o topo; pernas de metal 5 × 3,5 (89,8 cm de fora a fora); pé 61,5 × 5,8 × 3,5 (perna a
   * 38,5 cm da frente do pé); metal rente ao tampo 61 × 4 × 3,1 a 7 cm da frente; tábua de 35,5 cm entre as pernas. */
  function mesa6(P, c) {
    const { K, cor } = c, M = mk(P, c, 1.003, 0.728, 0.755), H = 0.728, esp = 0.015;
    const tampo = K.plastico(cor || 0xe6e4df, 0.5), met = K.pintado(0x2a2b2e), borda = K.plastico(0x3a3a3c, 0.4);
    /* [334ª] "Sobre a 'Mesa 6', os cantos do tampo da mesa são arredondados. Atualmente, estão com quinas retas." — tampo e filete de baixo
       extrudados da planta com os 4 cantos arredondados (raio de 5 cm, estimado pela foto) */
    const rT = 0.05, pl = arredondarPoligono([[-0.5015, -0.3775], [0.5015, -0.3775], [0.5015, 0.3775], [-0.5015, 0.3775]], rT, 8);
    if (c.T) { extPlanta(P, M, c.T, pl, H - esp, H, tampo, { tinta: true }); extPlanta(P, M, c.T, deslocar(pl, 0.0005, true), H - esp - 0.002, H - esp, borda); }
    else { M.box(-0.5015, 0.5015, H - esp, H, -0.3775, 0.3775, tampo, { tinta: true }); M.box(-0.5015, 0.5015, H - esp - 0.002, H - esp, -0.3775, 0.3775, borda); }
    const xl = 0.898 / 2 - 0.0175, yT = H - esp, zF = 0.3775 - 0.07, zLeg = zF - 0.385 - 0.025;
    [-1, 1].forEach((s) => {
      M.box(s * xl - 0.0175, s * xl + 0.0175, 0, 0.058, zF - 0.615, zF, met);                          /* pé */
      M.box(s * xl - 0.0175, s * xl + 0.0175, 0.058, yT - 0.04, zLeg - 0.025, zLeg + 0.025, met);      /* perna 5 × 3,5 */
      M.box(s * xl - 0.0155, s * xl + 0.0155, yT - 0.04, yT - 0.0025, zF - 0.61, zF, met);             /* metal rente ao tampo ([221ª] termina sob a borda: sem face coplanar) */
    });
    M.box(-xl + 0.0175, xl - 0.0175, yT - 0.04 - 0.355, yT - 0.04, zLeg - 0.0075, zLeg + 0.0075, K.plastico(0xe9e3d3, 0.6));   /* tábua 35,5 cm */
  }

  // ═══════════════════════════════════════════ [219ª] MESAS 7 A 10 ═══════════════════════════════════════════
  /* [219ª] Ferramentas de planta (vista de cima): o desenho é feito em (x, z) reais e extrudado na vertical.
   * contornoPlanta → polilinha ABERTA que dá a volta no retângulo de cantos arredondados (raios [rx, rz] próprios, até elípticos),
   * começando no canto frente-esquerda e terminando no canto frente-direita (o lado da frente, +z, fica de fora).
   * Cantos: fe = frente-esq., te = trás-esq., td = trás-dir., fd = frente-dir. */
  function contornoPlanta(x0, x1, z0, z1, R, n) {
    n = n || 10; const pts = [];
    const arco = (cx, cz, rx, rz, a0, a1) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push([cx + rx * Math.cos(a), cz + rz * Math.sin(a)]); } };
    const g = Math.PI / 180;
    arco(x0 + R.fe[0], z1 - R.fe[1], R.fe[0], R.fe[1], 90 * g, 180 * g);
    arco(x0 + R.te[0], z0 + R.te[1], R.te[0], R.te[1], 180 * g, 270 * g);
    arco(x1 - R.td[0], z0 + R.td[1], R.td[0], R.td[1], 270 * g, 360 * g);
    arco(x1 - R.fd[0], z1 - R.fd[1], R.fd[0], R.fd[1], 0, 90 * g);
    return pts.filter((p, i) => i === 0 || Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) > 1e-6);
  }
  /** desloca a polilinha `t` para o lado de dentro (normal = (−dz, dx) no sentido do percurso); fechada → trata a volta */
  function deslocar(pts, t, fechada) {
    const N = pts.length, nrm = (a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; return [-dz / L, dx / L]; };
    return pts.map((p, i) => {
      const ant = i > 0 ? nrm(pts[i - 1], p) : (fechada ? nrm(pts[N - 1], p) : null);
      const seg = i < N - 1 ? nrm(p, pts[i + 1]) : (fechada ? nrm(p, pts[0]) : null);
      let nx, nz;
      if (ant && seg) { nx = ant[0] + seg[0]; nz = ant[1] + seg[1]; const L = Math.hypot(nx, nz) || 1; nx /= L; nz /= L; const cs = Math.max(0.5, nx * seg[0] + nz * seg[1]); nx /= cs; nz /= cs; }
      else { const u = ant || seg; nx = u[0]; nz = u[1]; }
      return [p[0] + nx * t, p[1] + nz * t];
    });
  }
  /** extruda um polígono de planta [(x, z)…] entre y0 e y1 (medidas reais; segue a escala do objeto) */
  function extPlanta(P, M, T, poli, y0, y1, mat, o) {
    const sh = new T.Shape(); poli.forEach((p, i) => (i ? sh.lineTo(p[0], -p[1]) : sh.moveTo(p[0], -p[1])));
    P.extrudar(sh, y1 - y0, 0, (y0 + y1) / 2 * M.sy, 0, mat, Object.assign({ rx: -Math.PI / 2, sx: M.sx, sy: M.sz, sz: M.sy }, o || {}));
  }
  /** parede curva: polilinha aberta com espessura `t` (para dentro) entre y0 e y1 */
  function paredePlanta(P, M, T, pts, t, y0, y1, mat, o) { extPlanta(P, M, T, pts.concat(deslocar(pts, t, false).reverse()), y0, y1, mat, o); }
  /** [219ª] arredonda os cantos de um polígono convexo [(x, z)…] com raio r (n segmentos por canto) */
  function arredondarPoligono(pts, r, n) {
    n = n || 6; const N = pts.length, out = [];
    pts.forEach((p, i) => {
      const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N];
      const u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(u[0], u[1]), lv = Math.hypot(v[0], v[1]);
      u[0] /= lu; u[1] /= lu; v[0] /= lv; v[1] /= lv;
      const ang = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1]))), dist = Math.min(r / Math.tan(ang / 2), lu * 0.45, lv * 0.45);
      const rr = dist * Math.tan(ang / 2), bi = [u[0] + v[0], u[1] + v[1]], lb = Math.hypot(bi[0], bi[1]) || 1, cd = rr / Math.sin(ang / 2);
      const c = [p[0] + bi[0] / lb * cd, p[1] + bi[1] / lb * cd], t0 = [p[0] + u[0] * dist, p[1] + u[1] * dist], t1 = [p[0] + v[0] * dist, p[1] + v[1] * dist];
      let a0 = Math.atan2(t0[1] - c[1], t0[0] - c[0]), a1 = Math.atan2(t1[1] - c[1], t1[0] - c[0]), da = a1 - a0;
      while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
      for (let k = 0; k <= n; k++) { const t = a0 + da * k / n; out.push([c[0] + rr * Math.cos(t), c[1] + rr * Math.sin(t)]); }
    });
    return out;
  }
  /** arco de "barriga" entre (xa, z) e (xb, z), recuando `flecha` no meio (parábola) — n segmentos */
  function curvaFrente(xa, xb, z, flecha, n) { const pts = []; n = n || 16; for (let i = 0; i <= n; i++) { const u = i / n, x = xa + (xb - xa) * u; pts.push([x, z - flecha * 4 * u * (1 - u)]); } return pts; }

  /* Mesa 7 — mesa com contorno de madeira curvada (balcão): contorno de 2,7 cm de espessura e 78,2 cm de altura, a 5,3 cm do chão
   * (rodapé recuado); 71,2 cm de frente a trás por fora; 271 cm entre os contornos (276,4 por fora). Tampo 7,2 cm abaixo do topo do
   * contorno; na parte de trás (lado de quem senta = frente do modelo) o tampo mostra uma borda de 8 cm. Vista de quem senta: à esquerda
   * o fim é como o lado de um quadrado de cantos arredondados; à direita, um arredondamento grande. O lado de quem senta é aberto.
   * Raios dos cantos estimados pelas fotos (12 cm à esquerda; 78 × 60 cm no canto grande da direita; 10 cm na ponta direita). */
  const M7 = { w: 2.764, d: 0.712, h: 0.835 };
  function mesa7(P, c) {
    const { K, cor, T } = c, M = mk(P, c, M7.w, M7.h, M7.d), t = 0.027, yC0 = 0.053, yTopo = 0.835, yTampo = yTopo - 0.072;
    const mad = K.madeira(0x8a4526), rod = K.pintado(0x3a2418), lam = K.plastico(cor || 0xe9d7b3, 0.6);
    const x0 = -M7.w / 2, x1 = M7.w / 2, z0 = -M7.d / 2, z1 = M7.d / 2, R = { fe: [0.12, 0.12], te: [0.12, 0.12], td: [0.78, 0.60], fd: [0.10, 0.10] };
    const volta = contornoPlanta(x0, x1, z0, z1, R, 12);
    paredePlanta(P, M, T, volta, t, yC0, yTopo, mad, { tinta: true });                                   /* contorno de madeira (78,2 cm) */
    paredePlanta(P, M, T, deslocar(volta, 0.03, false), 0.022, 0, yC0, rod);                            /* rodapé recuado (5,3 cm) */
    const dentro = deslocar(volta, t, false);                                                          /* tampo: preenche o contorno por dentro */
    extPlanta(P, M, T, dentro, yTampo - 0.025, yTampo, lam, { tinta: true });
    const zF = z1 - 0.005;
    M.box(x0 + t + 0.10, x1 - t - 0.08, yTampo - 0.08, yTampo - 0.025, zF - 0.022, zF, lam);           /* borda de 8 cm do lado de quem senta */
  }

  /* Mesa 8 — tampo em trapézio de cantos arredondados (raio ~3 cm, estimado pela foto) (base maior 72,5, menor 41, lados 42 → 38,9 cm de
   * frente a trás), 73,5 cm até o topo; pernas de metal
   * 2 × 2 cm nos cantos; haste da frente com o topo a 12,5 cm do chão e hastes dos lados com o topo a 30,5 cm (seção 2 × 2). */
  const M8 = { w: 0.725, d: Math.sqrt(0.42 * 0.42 - 0.1575 * 0.1575), h: 0.735 };
  function mesa8(P, c) {
    const { K, cor, T } = c, M = mk(P, c, M8.w, M8.h, M8.d), H = 0.735, esp = 0.02, D2 = M8.d / 2;
    const branco = K.plastico(cor || 0xeeeae0, 0.5), borda = K.plastico(0x1b1b1d, 0.4), met = K.pintado(0x1d1e20);
    const trap0 = (m) => arredondarPoligono([[-0.3625 + m, D2 - m], [0.3625 - m, D2 - m], [0.205 - m * 0.6, -D2 + m], [-0.205 + m * 0.6, -D2 + m]], 0.03 - m, 6);   /* cantos arredondados */
    const b0 = trap0(0), lx = Math.max(...b0.map((p) => p[0])) * 2, lz = Math.max(...b0.map((p) => p[1])) - Math.min(...b0.map((p) => p[1]));
    const fx = 0.725 / lx, fz = M8.d / lz, trap = (m) => trap0(m).map((p) => [p[0] * fx, p[1] * fz]);   /* mantém 72,5 × 38,9 de fora a fora */
    extPlanta(P, M, T, trap(0), H - esp, H - 0.001, borda);                                             /* tampo com borda escura */
    extPlanta(P, M, T, trap(0.003), H - 0.002, H, branco, { tinta: true });                             /* face branca */
    const pf = [0.3625 - 0.03, D2 - 0.025], pt = [0.205 - 0.022, -D2 + 0.025], yT = H - esp;
    [-1, 1].forEach((s) => {
      M.boxC(s * pf[0], yT / 2, pf[1], 0.02, yT, 0.02, met); M.boxC(s * pt[0], yT / 2, pt[1], 0.02, yT, 0.02, met);   /* pernas */
      const dx = (pf[0] - pt[0]) * s, dz = pf[1] - pt[1], L = Math.hypot(dx * M.sx, dz * M.sz);
      P.caixa(0.02 * M.sx, 0.02 * M.sy, L, s * (pf[0] + pt[0]) / 2 * M.sx, 0.295 * M.sy, (pf[1] + pt[1]) / 2 * M.sz, met, { ry: Math.atan2(dx * M.sx, dz * M.sz) });   /* haste lateral (topo a 30,5) */
    });
    M.box(-pf[0] + 0.01, pf[0] - 0.01, 0.105, 0.125, pf[1] - 0.01, pf[1] + 0.01, met);                  /* haste da frente (topo a 12,5) */
  }

  /* Mesa 9 — tampo 60 × 40 × 2 cm, 73 cm até o topo; pernas e hastes cilíndricas Ø 2,5 cm; hastes laterais com o topo a 23 cm do chão;
   * quadro de hastes rente ao tampo (visto na foto). */
  function mesa9(P, c) {
    const { K, cor } = c, M = mk(P, c, 0.60, 0.73, 0.40), H = 0.73, esp = 0.02, r = 0.0125;
    const tampo = K.plastico(cor || 0xece6d6, 0.5), borda = K.madeira(0x7a4a2a), met = K.pintado(0x1d1e20);
    M.box(-0.30, 0.30, H - esp, H, -0.20, 0.20, borda);
    M.box(-0.298, 0.298, H - 0.0015, H + 0.0015, -0.198, 0.198, tampo, { tinta: true });   /* [221ª] 1,5 mm acima da borda (antes 0,5 mm: Z-fighting com o topo da borda visto de longe) */
    const xp = 0.30 - 0.035, zp = 0.20 - 0.03, yT = H - esp;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => M.cilV(a * xp, 0, yT, b * zp, r, met));   /* pernas */
    [-1, 1].forEach((a) => {
      M.cilZ(a * xp, 0.23 - r, -zp, zp, r, met);                                                        /* haste lateral (topo a 23 cm) */
      M.cilZ(a * xp, yT - r, -zp, zp, r, met); M.cilX(-xp, xp, yT - r, a * zp, r, met);                  /* quadro rente ao tampo */
    });
  }

  /* Mesa 10 — balcão EM L de 3 blocos de tampo (vista de frente = lado de quem usa, +z). O retângulo e o quadrado NÃO ficam na mesma
   * linha: o retângulo fica atrás, à esquerda, e o quadrado à direita, avançado para a frente; o tampo do meio ocupa o canto do L.
   *  • retângulo: 98,2 × 51,2 cm, cantos de raio 14, 88,5 cm de altura a 5 cm do chão (rodapé recuado);
   *  • quadrado: 51,5 × 51,5 cm, cantos de raio 14, mesma altura;
   *  • meio: tampo 15 cm abaixo dos blocos; a frente curva (borda de 7,5 cm) liga a quina do retângulo à lateral do quadrado;
   *    painel de baixo curvo e recuado; atrás do quadrado o tampo continua até o fundo, com contorno de 11,5 × 2,7 cm a 73 cm do chão
   *    no fundo e na lateral direita (quina traseira direita arredondada), 2 madeiras verticais de 11 cm junto dessa quina e 3 estantes
   *    embaixo (topos a 6, 26 e 57 cm; a 2ª com 39,5 cm de profundidade e 1,5 de espessura), abertas na lateral direita e no fundo.
   *  ESTIMADOS pelas fotos: vão entre os blocos (60 cm), quanto o quadrado avança (até o fundo das estantes + contorno) e o
   *  comprimento das estantes (~107 cm). */
  const M10 = { w: 0.982 + 0.60 + 0.515, d: 0.515 + 0.395 + 0.027 + 0.003, h: 0.05 + 0.885,
    estantes: [{ top: 0.06, esp: 0.02 }, { top: 0.26, esp: 0.015 }, { top: 0.57, esp: 0.015 }] };
  /** pontos de uma curva quadrática A → B com controle C */
  const quad = (A, C, B, n) => { const o = []; for (let i = 0; i <= n; i++) { const u = i / n, a = (1 - u) * (1 - u), b = 2 * u * (1 - u), d = u * u; o.push([a * A[0] + b * C[0] + d * B[0], a * A[1] + b * C[1] + d * B[1]]); } return o; };
  function mesa10(P, c) {
    const { K, cor, T, obj } = c, M = mk(P, c, M10.w, M10.h, M10.d), H = M10.h, ePl = 0.022;
    const mad = K.madeira(0x8a4526), rod = K.pintado(0x2e1d14), lam = K.plastico(cor || 0xe9d7b3, 0.6), branco = K.madeira(0xeeeae2, 'mdf');
    const X0 = -M10.w / 2, X1 = M10.w / 2, Z0 = -M10.d / 2, Z1 = M10.d / 2;
    const xLe = X0 + 0.982, xRd = X1 - 0.515, yMeio = H - 0.15, rC = 0.14;
    const bloco = (xa, xb, za, zb) => {
      const R = { fe: [rC, rC], te: [rC, rC], td: [rC, rC], fd: [rC, rC] }, volta = contornoPlanta(xa, xb, za, zb, R, 8);
      extPlanta(P, M, T, volta, 0.05, H - ePl, mad, { tinta: true });                                   /* corpo de madeira */
      extPlanta(P, M, T, volta, H - ePl, H, lam);                                                       /* tampo do bloco */
      extPlanta(P, M, T, deslocar(volta, 0.03, true), 0, 0.05, rod);                                    /* rodapé recuado */
    };
    const zA = Z0 + 0.512, zSq = Z1 - 0.515;                                                            /* frente do retângulo / fundo do quadrado */
    bloco(X0, xLe, Z0, zA); bloco(xRd, X1, zSq, Z1);
    /* tampo do meio (no canto do L) — a frente curva entra um pouco nos blocos (aparece nos cantos arredondados, como na foto) */
    const A = [xLe - 0.06, zA - 0.004], B = [xRd + 0.06, zA + 0.10], frente = quad(A, [xRd, zA], B, 20);
    const rI = rC - 0.027, xR = X1 - 0.027, zR = Z0 + 0.027;
    const canto = []; for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 * (1 - i / 8); canto.push([xR - rI + rI * Math.cos(a), zR + rI + rI * Math.sin(a)]); }
    const tampoL = frente.concat([[xRd + 0.06, zSq + 0.02], [xR, zSq + 0.02]], canto.slice().reverse(), [[xLe - 0.06, zR]]);
    extPlanta(P, M, T, tampoL, yMeio - ePl, yMeio, lam, { tinta: true });
    paredePlanta(P, M, T, frente, -0.02, yMeio - 0.075, yMeio, lam);                                   /* borda curva de 7,5 cm */
    const painel = quad([xLe - 0.015, zA - 0.077], [(xLe + xRd) / 2 + 0.05, zA - 0.05], [xRd, zSq + 0.15], 16);   /* painel de baixo, curvo e recuado */
    paredePlanta(P, M, T, painel, 0.022, 0.05, yMeio - 0.075, mad);
    paredePlanta(P, M, T, deslocar(painel, -0.03, false), 0.02, 0, 0.05, rod);
    /* contorno (11,5 × 2,7 a 73 cm do chão) no fundo e na lateral direita do retorno, com a quina traseira direita arredondada */
    const aro = [[xLe, Z0]]; for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + Math.PI / 2 * i / 8; aro.push([X1 - rC + rC * Math.cos(a), Z0 + rC + rC * Math.sin(a)]); } aro.push([X1, zSq]);
    paredePlanta(P, M, T, aro, 0.027, 0.73, 0.845, mad, { tinta: true });
    /* apoios: as 2 madeiras de 11 cm junto da quina traseira direita (a lateral esquerda é o próprio retângulo) */
    M.box(X1 - rC - 0.11, X1 - rC, 0, 0.73, Z0, Z0 + 0.018, mad); M.box(X1 - 0.018, X1, 0, 0.73, Z0 + rC, Z0 + rC + 0.11, mad);
    M.box(xLe, X1 - 0.02, 0, 0.012, Z0 + 0.02, zSq, rod);                                      /* base sob as estantes */
    /* estantes (removíveis) — 39,5 cm de profundidade, canto traseiro direito acompanhando o arredondado */
    const zE0 = Z0 + 0.027 + 0.002, zE1 = zE0 + 0.395, xE0 = xLe + 0.002, xE1 = X1 - 0.022, rE = rC - 0.03;
    const prat = [[xE0, zE1], [xE1, zE1]]; for (let i = 0; i <= 8; i++) { const a = Math.PI / 2 * (i / 8); prat.push([xE1 - rE + rE * Math.cos(a), zE0 + rE - rE * Math.sin(a)]); } prat.push([xE0, zE0]);
    M10.estantes.forEach((e, i) => { if (!retirada(obj, i)) extPlanta(P, M, T, prat, e.top - e.esp, e.top, branco, { tinta: true }); });
  }

  /* [219ª] Mesa 11 — mesinha de apoio (prancheta) de plástico amarelo: tampo em trapézio de cantos arredondados com as bases curvas
   * (base maior 66 na frente, menor 58 atrás, 43 de frente a trás), superfície a 77,7 cm do chão, borda levantada; pés de 44,5 cm com
   * seção 2 × 5 cm, haste metálica ligando os pés atrás; pernas que partem de baixo, atrás, e sobem inclinadas até o tampo.
   * Estimados pela foto: raio dos cantos (5 cm), curvatura das bases (1,5 cm), borda de 1 cm e a posição dos pés. */
  const M11 = { w: 0.66, d: 0.445, h: 0.787, dTampo: 0.43 };   /* d = pés de 44,5 (o tampo tem 43) */
  function mesa11(P, c) {
    const { K, cor, T } = c, M = mk(P, c, M11.w, M11.h, M11.d), ySup = 0.777, fl = 0.015, hz = M11.dTampo / 2 - fl;
    const amarelo = K.plastico(cor || 0xf1dc8c, 0.5), bege = K.pintado(0xd9d0b0), preto = K.plastico(0x161616, 0.6);
    const base = arredondarPoligono([[-0.33, hz], [0.33, hz], [0.29, -hz], [-0.29, -hz]], 0.05, 6);
    const forma = base.map(([x, z]) => { const hw = z > 0 ? 0.33 : 0.29, u = Math.max(0, 1 - (x / hw) * (x / hw)); return [x, z + Math.sign(z) * fl * u]; });   /* bases curvas */
    extPlanta(P, M, T, forma, ySup - 0.02, ySup, amarelo, { tinta: true });                             /* bandeja */
    paredePlanta(P, M, T, forma.concat([forma[0]]).reverse(), 0.012, ySup, ySup + 0.01, amarelo, { tinta: true }); /* borda levantada */
    M.cilV(0.2, ySup, ySup + 0.001, -0.12, 0.045, K.plastico(0xe2cb78, 0.5));                          /* rebaixo redondo (porta-copo) */
    const xp = 0.25, zT = -M11.d / 2, zF = M11.d / 2;   /* pés de 44,5 cm centrados */
    [-1, 1].forEach((sx) => {
      M.box(sx * xp - 0.01, sx * xp + 0.01, 0, 0.05, zT, zF, bege);                                      /* pé 44,5 × 2 × 5 */
      M.box(sx * xp - 0.011, sx * xp + 0.011, 0, 0.052, zF - 0.025, zF, preto);                          /* ponteira */
      const y0 = 0.05, y1 = ySup - 0.02, z0 = zT + 0.02, z1 = 0.03, L = Math.hypot((y1 - y0) * M.sy, (z1 - z0) * M.sz);
      P.caixa(0.022 * M.sx, L, 0.022 * M.sz, sx * xp * M.sx, (y0 + y1) / 2 * M.sy, (z0 + z1) / 2 * M.sz, bege, { rx: Math.atan2((z1 - z0) * M.sz, (y1 - y0) * M.sy) });   /* perna inclinada */
      M.box(sx * xp - 0.011, sx * xp + 0.011, y1 - 0.02, y1, -0.14, 0.16, bege);                         /* apoio sob a bandeja */
    });
    M.box(-xp, xp, 0.005, 0.025, zT, zT + 0.02, bege);                                                 /* haste que liga os pés atrás */
  }

  /* [219ª] Mesa 12 — mesa de reunião de madeira: tampo 250,5 × 110 × 3 cm, 74,5 cm até o topo; pernas de madeira com 3,2 cm (a outra
   * medida = 6,8, como a haste) a 15 cm da frente; haste lateral 3,2 × 6,8 cm com a face de baixo a 32,9 cm do chão; tábua sob o tampo da
   * haste lateral esquerda até a direita. Estimados pela foto: recuo das pernas nas pontas (10 cm) e a altura da tábua (12 cm). */
  function mesa12(P, c) {
    const { K, cor } = c, M = mk(P, c, 2.505, 0.745, 1.10), H = 0.745, esp = 0.03, mad = K.madeira(cor || 0x5a2e18);
    M.box(-1.2525, 1.2525, H - esp, H, -0.55, 0.55, mad, { r: 0.004, tinta: true });
    const yT = H - esp, xL = 1.2525 - 0.10, zL = 0.55 - 0.15 - 0.034;
    [-1, 1].forEach((sx) => {
      /* [275ª] "as partes verticais do 'H' têm a dimensão maior alinhada com a dimensão maior do tampo": 6,8 cm no comprimento (x) e 3,2 cm
         na largura (z); o topo fica 0,5 mm abaixo do tampo (sem z-fighting com a face de baixo dele) */
      [-1, 1].forEach((sz) => M.boxC(sx * xL, (yT - 0.0005) / 2, sz * zL, 0.068, yT - 0.0005, 0.032, mad, { tinta: true }));   /* pernas 6,8 × 3,2 */
      M.box(sx * xL - 0.016, sx * xL + 0.016, 0.329, 0.397, -zL + 0.0005, zL - 0.0005, mad, { tinta: true });   /* haste lateral (pontas dentro das pernas) */
    });
    /* [272ª] "a tábua do meio deve se estender até o meio do 'H' das pernas": vai de um "H" ao outro (pontas no plano das pernas) e desce até
       a haste lateral, apoiada no meio dela */
    /* [275ª] "a tábua encosta na parte horizontal do 'H' pela parte de dentro, não fica em cima dele": as pontas encostam na face de dentro
       da haste lateral (x = ±(xL − 1,6 cm)) e a tábua desce até a parte de baixo da haste; o topo, 0,5 mm abaixo do tampo */
    M.box(-(xL - 0.016) - 0.0003, xL - 0.016 + 0.0003, 0.329 + 0.0005, yT - 0.0005, -0.01, 0.01, mad, { tinta: true });   /* tábua sob o tampo */
  }

  // ═══════════════════════════════════════════ [219ª] CADEIRAS DAS FOTOS ═══════════════════════════════════════════
  /* As 4 cadeiras das fotos do usuário (auditório e antessala). Sem medidas do usuário: medidas típicas de mercado (seção 33 da pesquisa)
   * conferidas pela proporção nas fotos. A Altura do objeto é a altura total (como nas outras cadeiras do catálogo).
   * As de tecido são curvilíneas (pedido do usuário): almofadas boleadas, encosto em faixa curva e tubos em curva contínua. */
  /** alça de braço fechada (loop) no plano y-z, em x — pontos já em metros do objeto */
  function alca(P, x, y0, y1, z0, z1, r, mat) {
    const pts = [[x, y0, z0 + 0.03], [x, y1 - 0.02, z0], [x, y1, z0 + 0.06], [x, y1, z1 - 0.06], [x, y1 - 0.03, z1], [x, (y0 + y1) / 2, z1 - 0.01], [x, y0, z1 - 0.05], [x, y0 - 0.005, (z0 + z1) / 2], [x, y0, z0 + 0.03]];
    P.tubo(pts, r, mat, { curvo: true, seg: 8 });
  }
  /** assento/encosto estofados em courvin com o perfil preto do encosto */
  function assentoCourvin(P, K, x, w, ya, pa, zc, cor, sx, sy, sz) {
    const vin = K.plastico(cor || 0x37a7c6, 0.42), preto = K.plastico(0x18191b, 0.6);
    P.caixa(w * sx, 0.075 * sy, pa * sz, x * sx, ya * sy, zc * sz, vin, { r: 0.035, chanfro: 0.02, tinta: true });
    P.caixa((w - 0.02) * sx, 0.015 * sy, (pa - 0.02) * sz, x * sx, (ya - 0.045) * sy, zc * sz, preto);              /* contra-assento */
  }
  function encostoCourvin(P, K, x, w, y0, h, z, cor, sx, sy, sz) {
    const vin = K.plastico(cor || 0x37a7c6, 0.42), preto = K.plastico(0x18191b, 0.6);
    P.caixa(w * sx, h * sy, 0.06 * sz, x * sx, (y0 + h / 2) * sy, z * sz, vin, { r: 0.04, chanfro: 0.02, rx: -0.1, tinta: true });
    P.caixa((w + 0.012) * sx, (h + 0.012) * sy, 0.02 * sz, x * sx, (y0 + h / 2) * sy, (z - 0.035) * sz, preto, { r: 0.045, rx: -0.1 });   /* capa de trás preta */
  }
  /* Cadeira giratória com rodinhas (courvin azul, braços em alça preta) — 64,5 × 67 × 98 cm de fora a fora (base de 5 pontas Ø 62 com
   * rodízios), assento 47 × 46 a 48 cm. */
  const CGA = { w: 0.645, d: 0.67, h: 0.98 };
  function cadGiratoriaAzul(P, c) {
    const { K, cor, W, H, D } = c, sx = W / CGA.w, sy = H / CGA.h, sz = D / CGA.d, preto = K.plastico(0x1a1b1d, 0.5), ya = 0.48;
    for (let i = 0; i < 5; i++) {
      const a = i * TAU5, R = 0.31 * Math.min(sx, sz), x = Math.sin(a) * R, z = Math.cos(a) * R;
      P.caixa(0.045, 0.035, R, x / 2, 0.075, z / 2, preto, { ry: a, r: 0.01 });
      P.cil(0.025, 0.025, 0.022, x, 0.03, z, K.borracha(), { rz: Math.PI / 2, ry: a });                 /* rodízio */
      P.cil(0.007, 0.007, 0.03, x, 0.06, z, K.metal(0x333539));
    }
    P.cil(0.045, 0.055, 0.05, 0, 0.09, 0, preto);
    P.cil(0.025, 0.025, (ya - 0.2) * sy, 0, (0.12 + (ya - 0.2) * sy / 2), 0, preto);                    /* coluna a gás (capa preta) */
    P.caixa(0.2, 0.04, 0.2, 0, (ya - 0.065) * sy, 0, preto, { r: 0.01 });                               /* mecanismo */
    assentoCourvin(P, K, 0, 0.47, ya, 0.46, 0.02, cor, sx, sy, sz);
    P.caixa(0.05 * sx, 0.03 * sy, 0.16 * sz, 0, (ya - 0.06) * sy, -0.2 * sz, preto);                    /* lâmina do encosto */
    P.caixa(0.05 * sx, 0.24 * sy, 0.03 * sz, 0, (ya + 0.05) * sy, -0.28 * sz, preto, { rx: -0.08 });
    encostoCourvin(P, K, 0, 0.42, ya + 0.1, 0.4, -0.27, cor, sx, sy, sz);
    [-1, 1].forEach((k) => alca(P, k * 0.27 * sx, (ya - 0.02) * sy, (ya + 0.21) * sy, -0.16 * sz, 0.17 * sz, 0.016, preto));
  }
  /* Cadeira fixa (as "2 cadeiras fixas" da foto): assentos de courvin azul lado a lado numa viga preta com pés em T e braços em alça
   * entre eles — a quantidade junta (obj.lugares: 1, 2 ou mais) é escolhida no painel; a Largura acompanha (58 cm por lugar + 3,2 das alças das pontas).
   * Pés em T a cada 3 lugares. Assento a 46 cm; 59 × 90,5 cm (P × A). */
  const FIXA = { passo: 0.58, borda: 0.032, d: 0.59, h: 0.905 };   /* borda = espessura das alças das pontas */
  const larguraFixa = (n) => n * FIXA.passo + FIXA.borda;
  const lugaresDe = (obj) => Math.max(1, Math.min(12, Math.round(+((obj && obj.lugares) || 2)) || 2));
  function cadeiraFixaAzul(P, c) {
    const { K, cor, W, H, D, obj } = c, n = lugaresDe(obj), W0 = larguraFixa(n), sx = W / W0, sy = H / FIXA.h, sz = D / FIXA.d;
    const preto = K.pintado(0x1b1c1e), ya = 0.46, x0 = -W0 / 2 + FIXA.borda / 2;
    P.caixa((W0 - 0.02) * sx, 0.05 * sy, 0.05 * sz, 0, 0.36 * sy, -0.04 * sz, preto);                     /* viga — [378ª] vai até debaixo das alças das pontas */
    const nPes = 2 + Math.floor((n - 1) / 3), xa = -W0 / 2 + 0.11, xb = W0 / 2 - 0.11;
    for (let i = 0; i < nPes; i++) {
      const x = (nPes === 1 ? 0 : xa + (xb - xa) * i / (nPes - 1)) * sx;
      P.caixa(0.05 * sx, 0.35 * sy, 0.05 * sz, x, 0.175 * sy, -0.04 * sz, preto);                         /* coluna */
      P.caixa(0.05 * sx, 0.03 * sy, 0.56 * sz, x, 0.015 * sy, -0.02 * sz, preto);                         /* pé em T */
      [-0.29, 0.25].forEach((z) => P.caixa(0.055 * sx, 0.012 * sy, 0.05 * sz, x, 0.006 * sy, z * sz, K.borracha()));
    }
    for (let i = 0; i < n; i++) {
      const x = x0 + FIXA.passo * (i + 0.5);
      P.caixa(0.06 * sx, 0.05 * sy, 0.48 * sz, x * sx, 0.41 * sy, -0.04 * sz, preto);                     /* suporte do assento — [378ª] alcança a coluna do encosto (estava 6 cm curto e o encosto ficava solto) */
      assentoCourvin(P, K, x, 0.47, ya, 0.46, 0.02, cor, sx, sy, sz);
      P.caixa(0.05 * sx, 0.3 * sy, 0.03 * sz, x * sx, (ya + 0.06) * sy, -0.26 * sz, preto, { rx: -0.08 });
      encostoCourvin(P, K, x, 0.44, ya + 0.08, 0.36, -0.25, cor, sx, sy, sz);
    }
    for (let i = 0; i <= n; i++) { const xA = (x0 + FIXA.passo * i) * sx; alca(P, xA, (ya - 0.02) * sy, (ya + 0.2) * sy, -0.16 * sz, 0.17 * sz, 0.016, preto); P.caixa(0.03 * sx, 0.07 * sy, 0.045 * sz, xA, 0.405 * sy, -0.04 * sz, preto); }   /* [378ª] a alça se apoia na viga */
  }
  /** almofada de cantos arredondados (planta w × d, espessura e), com as bordas boleadas — deitada */
  function almofada(P, T, w, d, e, r, x, y, z, mat, o) {
    const sh = new T.Shape(), a = w / 2, b = d / 2, rr = Math.min(r, a - 0.002, b - 0.002), bis = Math.min(0.012, e / 3);
    sh.moveTo(-a + rr, -b); sh.lineTo(a - rr, -b); sh.quadraticCurveTo(a, -b, a, -b + rr); sh.lineTo(a, b - rr); sh.quadraticCurveTo(a, b, a - rr, b); sh.lineTo(-a + rr, b); sh.quadraticCurveTo(-a, b, -a, b - rr); sh.lineTo(-a, -b + rr); sh.quadraticCurveTo(-a, -b, -a + rr, -b);
    P.extrudar(sh, Math.max(0.002, e - 2 * bis), x, y, z, mat, Object.assign({ rx: -Math.PI / 2, bisel: bis, curva: 8 }, o || {}));
  }
  /** encosto curvo (envolve quem senta): faixa de arco de raio R (centro à frente), largura w (corda), altura h, espessura e,
   *  reclinado δ — x, y0 (base), zc (ponto mais de trás da face da frente) */
  function encostoCurvo(P, T, w, h, e, R, x, y0, zc, delta, mat, o) {
    const a = Math.asin(Math.min(0.95, w / 2 / R)), N = 14, sh = new T.Shape(), pts = [];
    for (let i = 0; i <= N; i++) { const f = -a + 2 * a * i / N; pts.push([R * Math.sin(f), -(R - R * Math.cos(f))]); }
    for (let i = N; i >= 0; i--) { const f = -a + 2 * a * i / N; pts.push([(R + e) * Math.sin(f), -(R - (R + e) * Math.cos(f))]); }
    pts.forEach((p, i) => (i ? sh.lineTo(p[0], p[1]) : sh.moveTo(p[0], p[1])));
    const bis = Math.min(0.01, e / 3);
    P.extrudar(sh, Math.max(0.01, h - 2 * bis), x, y0 + h / 2 * Math.cos(delta), zc - h / 2 * Math.sin(delta), mat, Object.assign({ rx: -Math.PI / 2 - delta, bisel: bis, curva: 8 }, o || {}));
  }
  /* Cadeira azul de tecido com braços — CURVILÍNEA (como na foto): assento de almofada com a frente arredondada, encosto que envolve
   * as costas (faixa curva) com casca de madeira atrás, estrutura de tubo cromado em curva contínua (pé da frente → braço → pé de trás)
   * e apoio de braço estofado boleado — 62,7 × 60,2 × 86,8 cm de fora a fora, assento a 45 cm. */
  const CTA = { w: 0.627, d: 0.602, h: 0.868 };
  function cadTecidoAzul(P, c) {
    const { K, cor, W, H, D, T } = c, sx = W / CTA.w, sy = H / CTA.h, sz = D / CTA.d, cromo = K.cromo(), tec = K.tecido(cor || 0x3f7fa6), casca = K.madeira(0x7a4a26), ya = 0.45;
    const esc = { sx, sy: sz, sz: sy };   /* escala para peças deitadas (rx −90°): local y → z, local z → y */
    [-1, 1].forEach((k) => {
      const x = k * 0.272 * sx, f = (p) => [p[0], p[1] * sy, p[2] * sz];
      P.tubo([[x, 0.0, 0.255], [x, 0.3, 0.245], [x, 0.56, 0.225], [x, 0.635, 0.17], [x, 0.645, 0.06], [x, 0.635, -0.08], [x, 0.58, -0.17], [x, 0.4, -0.235], [x, 0.0, -0.265]].map(f), 0.011, cromo, { curvo: true, seg: 8 });
      almofada(P, T, 0.06, 0.28, 0.035, 0.028, x, 0.668 * sy, 0.03 * sz, tec, Object.assign({ tinta: true }, esc));   /* apoio do braço */
      P.tubo([[k * 0.245, ya - 0.06, 0.2], [k * 0.25, ya - 0.065, 0.0], [k * 0.245, ya - 0.06, -0.2]].map((p) => [p[0] * sx, p[1] * sy, p[2] * sz]), 0.01, cromo, { curvo: true });   /* travessa do assento */
    });
    almofada(P, T, 0.5, 0.47, 0.085, 0.12, 0, ya * sy, 0.02 * sz, tec, Object.assign({ tinta: true }, esc));   /* assento (frente boleada) */
    encostoCurvo(P, T, 0.5, 0.38, 0.07, 0.42, 0, 0.47 * sy, -0.18 * sz, 0.16, tec, { tinta: true, sx, sy: sz, sz: sy });
    encostoCurvo(P, T, 0.52, 0.4, 0.015, 0.49, 0, 0.46 * sy, -0.18 * sz - 0.072 * sz, 0.16, casca, { sx, sy: sz, sz: sy });   /* casca de madeira */
  }
  /* Cadeira vermelha (vinho) empilhável de tecido: tubo de aço preto Ø 2,2; assento-almofada boleado 42 × 42 a 46 cm; encosto estofado
   * levemente curvo, cantos arredondados, com moldura preta — 44,4 × 59,4 × 88 cm de fora a fora (padrão das cadeiras de hotelaria). */
  const CEV = { w: 0.444, d: 0.594, h: 0.88 };
  function cadEmpilhavelVermelha(P, c) {
    const { K, cor, W, H, D, T } = c, sx = W / CEV.w, sy = H / CEV.h, sz = D / CEV.d, aco = K.pintado(0x141416), tec = K.tecido(cor || 0x8f2433), ya = 0.46;
    const esc = { sx, sy: sz, sz: sy }, f = (p) => [p[0] * sx, p[1] * sy, p[2] * sz];
    [-1, 1].forEach((k) => {
      const x = k * 0.2;
      P.tubo([[x, 0.011, 0.25], [x, ya - 0.05, 0.205]].map(f), 0.011, aco);                                   /* pé da frente */
      P.tubo([[x, 0.011, -0.255], [x, ya - 0.05, -0.17], [x, 0.7, -0.215], [x * 0.98, 0.86, -0.245]].map(f), 0.011, aco, { curvo: true });   /* pé de trás + montante */
      P.tubo([[x, ya - 0.05, 0.205], [x, ya - 0.05, -0.17]].map(f), 0.009, aco);                             /* lateral do assento */
    });
    P.tubo([[-0.196, 0.86, -0.245], [-0.1, 0.875, -0.255], [0.1, 0.875, -0.255], [0.196, 0.86, -0.245]].map(f), 0.011, aco, { curvo: true });   /* travessa de cima, em arco */
    almofada(P, T, 0.42, 0.42, 0.06, 0.07, 0, ya * sy, 0.015 * sz, tec, Object.assign({ tinta: true }, esc));
    encostoCurvo(P, T, 0.38, 0.32, 0.045, 0.75, 0, 0.53 * sy, -0.205 * sz, 0.2, tec, { tinta: true, sx, sy: sz, sz: sy });
    encostoCurvo(P, T, 0.395, 0.335, 0.012, 0.79, 0, 0.525 * sy, -0.252 * sz, 0.2, aco, { sx, sy: sz, sz: sy });   /* moldura/costas preta */
  }
  const TAU5 = Math.PI * 2 / 5;

  // ═══════════════════════════════════════════ ARMÁRIOS / ESTANTES ═══════════════════════════════════════════
  /** cantoneira (L) vertical num canto: abas de `a` (frente/trás) e `b` (laterais), chapa `t` */
  function cantoneira(M, x, z, sxSinal, szSinal, a, b, t, y0, y1, mat, matA) {
    M.box(x, x + sxSinal * b, y0, y1, z, z + szSinal * t, mat, { tinta: true });   /* aba voltada para a frente/trás */
    M.box(x, x + sxSinal * t, y0, y1, z, z + szSinal * a, matA || mat, { tinta: true });   /* aba voltada para a lateral ([339ª] material próprio: a largura da aba muda o desenho do furo) */
  }
  /** prateleira de chapa dobrada (tampo + abas) com a superfície de cima em yTop e altura total `e` */
  function prateleiraAco(M, x0, x1, z0, z1, yTop, e, mat) {
    M.box(x0, x1, yTop - 0.0015, yTop, z0, z1, mat, { tinta: true });
    M.box(x0, x1, yTop - e, yTop, z1 - 0.0015, z1, mat, { tinta: true }); M.box(x0, x1, yTop - e, yTop, z0, z0 + 0.0015, mat, { tinta: true });
    M.box(x0, x0 + 0.0015, yTop - e, yTop, z0, z1, mat, { tinta: true }); M.box(x1 - 0.0015, x1, yTop - e, yTop, z0, z1, mat, { tinta: true });
  }
  /* [335ª] Armários metálicos — pedidos (verbatim, 334ª): "Sobre os armários metálicos, deveria ter uma opção para habilitar os furos que tem
   * nas hastes verticais para colocação de parafusos/rebites. Assim como os próprios parafusos/rebites." · "Sobre o 'Armário metálico 2', deve
   * ter alguma sistemática interativa para a colocação de suas hastes diagonais. Por padrão, considerando as estantes crescentes de baixo para
   * cima: entre a estante 4 e a 3, deve ter apenas uma haste diagonal partindo da frente em um movimento descendente para trás (tanto na
   * partida quanto na chegada é um pouco afastado das quinas das estantes), em ambos lados; entre as estantes 3 e 2, são duas hastes que se
   * cruzam formando um X em cada lado; entre a estante 2 e 1, deve ter apenas uma haste diagonal partindo da frente em um movimento ascendente
   * para trás [...] Na parte de trás não tem hastes diagonais [...] na última estante (na mais alta), na parte de baixo dela, há 3 hastes ocas
   * com seção transversal retangular, implemente isso no modelo o coloque como opção para cada estante, por padrão habilitada."
   *   obj.diagonais335 = ['sobe'|'desce'|'x'|'nenhuma', …] — um valor por vão entre estantes, de baixo para cima (lados esquerdo e direito);
   *   obj.diagonaisFundo335 = true → as mesmas também no fundo (padrão: sem); obj.reforcos335 = [bool por estante] (3 tubos 3 × 1,5 cm sob a
   *   estante, padrão: ligados nas de cima do Metálico 2); obj.furos335 (furos oblongos nas cantoneiras, a cada 5 cm); obj.parafusos335
   *   (parafusos de cabeça sextavada em cada encontro estante × cantoneira). */
  const DIAG_PADRAO = { real_metal2: ['sobe', 'x', 'desce'] };
  /* [339ª] Pedidos (verbatim): "Sobre o 'Armário 6 - metálico 2', as hastes diagonais devem ir até as hastes verticais. Atualmente, estão 'no
   * ar'. Sobre o campo 'Furos nas hastes verticais', devem ser furos (de verdade ou textura). Sobre o campo 'Parafusos / rebites', devem ter um
   * para cada furo em que se precisar ter um (não dois em cima do mesmo furo, como ficou atualmente). Na parte em que dá para controlar as
   * hastes diagonais, deve ser possível definir (em cada extremidade) em qual furo das hastes verticais ficará a posição (furo nas hastes
   * verticais) de cada estante também. O tamanho das hastes verticais pela quantidade de furos também. Como as estantes são todas iguais
   * (inclusive a mais de cima), deve ser possível colocá-la mais abaixo do que as hastes verticais, não apenas no furo mais acima."
   * A ESTRUTURA PASSA A SER PELA FURAÇÃO: as cantoneiras têm um furo a cada 5 cm (PASSO_FURO), o 1º a 2,5 cm do chão; a altura das hastes é
   * quantidade de furos × 5 cm (obj.furosQtd339). Cada estante é parafusada num furo (obj.estantesFuro339[i], contado de baixo, a partir de 0):
   * o parafuso fica no meio da aba da estante, no furo — então o topo da estante fica meia aba acima do furo. Cada ponta de diagonal também
   * fica num furo (obj.diagFuros339[i] = { fb, ft, tb, tt }: frente embaixo / frente em cima / fundo embaixo / fundo em cima) e a fita vai
   * por fora da aba lateral da cantoneira, de furo a furo. Parafusos: um por furo usado (estante e diagonal no mesmo furo = um parafuso só).
   * Furos: a textura com os furos é usada como máscara (alphaMap + alphaTest) — o furo é vazado de verdade, dá para ver através dele. */
  const PASSO_FURO = 0.05;
  function layoutAco(s, obj) {
    const nPad = Math.max(4, Math.round(s.h / PASSO_FURO)), N = Math.max(4, Math.min(200, Math.round(+(obj && obj.furosQtd339) || nPad)));
    const furoY = (n) => (n + 0.5) * PASSO_FURO, cl = (n) => Math.max(0, Math.min(N - 1, Math.round(n)));
    const fs = Array.isArray(obj && obj.estantesFuro339) ? obj.estantesFuro339 : [];
    const furos = s.prateleiras.map((y, i) => cl(Number.isFinite(+fs[i]) && fs[i] !== null && fs[i] !== '' ? +fs[i] : (y - s.esp / 2) / PASSO_FURO - 0.5));
    const prateleiras = furos.map((n) => Math.min(N * PASSO_FURO, furoY(n) + s.esp / 2));
    const df = Array.isArray(obj && obj.diagFuros339) ? obj.diagFuros339 : [];
    const diag = [];
    for (let i = 0; i < furos.length - 1; i++) {
      const a = Math.min(furos[i], furos[i + 1]), b = Math.max(furos[i], furos[i + 1]), d = df[i] || {}, lo = cl(a + 1), hi = cl(Math.max(a + 2, b - 1));
      const v = (k, p) => (Number.isFinite(+d[k]) && d[k] !== null && d[k] !== '' ? cl(+d[k]) : p);
      diag.push({ fb: v('fb', lo), ft: v('ft', hi), tb: v('tb', lo), tt: v('tt', hi) });
    }
    return { N, h: N * PASSO_FURO, furoY, furos, prateleiras, diag };
  }
  /* [339ª] Pedido (verbatim): "Os furos das hastes verticais do armário deve ser oval, circular, quadrado ou retangular. Por padrão, deve ser
   * circular. Se houver parafusos e rebites especiais, devem ter como opção também. Todo essa sistemática do 'Armário 6' deve funcionar nos
   * demais armários metálicos."
   * FORMAS DO FURO (obj.furoForma339; medidas reais, centradas na aba, um furo a cada 5 cm): circular Ø 7 mm (passa o parafuso de 1/4" das
   * estantes de aço) · oval/oblongo 7 × 16 mm · quadrado 7 × 7 mm (o do parafuso francês, de pescoço quadrado) · retangular 6 × 14 mm.
   * FIXADORES (obj.fixacao339): parafuso sextavado 1/4" (padrão), francês (cabeça abaulada, pescoço quadrado), Philips de cabeça panela,
   * Allen de cabeça abaulada, com porca borboleta (montagem sem ferramenta), rebite de repuxo (pop) e rebite maciço de cabeça redonda. */
  const FORMAS_FURO = { circular: { rot: 'Circular (Ø 7 mm)', w: 0.007, h: 0.007 }, oval: { rot: 'Oval / oblongo (7 × 16 mm)', w: 0.007, h: 0.016 }, quadrado: { rot: 'Quadrado (7 × 7 mm)', w: 0.007, h: 0.007 }, retangular: { rot: 'Retangular (6 × 14 mm)', w: 0.006, h: 0.014 } };
  const FIXADORES = { sextavado: 'Parafuso sextavado 1/4" com porca', frances: 'Parafuso francês (cabeça abaulada, pescoço quadrado)', philips: 'Parafuso Philips de cabeça panela', allen: 'Parafuso Allen de cabeça abaulada', borboleta: 'Parafuso com porca borboleta (sem ferramenta)', pino: 'Pino suporte de prateleira (em L, de encaixe)', rebite_pop: 'Rebite de repuxo (pop)', rebite_macico: 'Rebite maciço de cabeça redonda' };
  const formaFuro = (obj) => (obj && FORMAS_FURO[obj.furoForma339]) ? obj.furoForma339 : 'circular';
  const fixacaoDe = (obj, padrao) => (obj && FIXADORES[obj.fixacao339]) ? obj.fixacao339 : (padrao || 'sextavado');
  /** [339ª] armário de aço FECHADO: cremalheiras por linha de portas (furos a cada 5 cm, centradas na altura da linha), N furos; as prateleiras
   *  (obj.prateleirasQtd339 por linha; padrão do modelo) ficam nos furos obj.estantesFuro339[i] (iguais em todas as linhas) */
  function layoutFechado(g, obj) {
    const hl = (g.hc - 2 * g.e) / g.linhas, N = Math.max(3, Math.floor((hl - 0.03) / PASSO_FURO)), cl = (n) => Math.max(0, Math.min(N - 1, Math.round(n)));
    const linhas = Array.from({ length: g.linhas }, (_, li) => { const y0 = g.rodape + g.e + li * hl, yc0 = y0 + (hl - N * PASSO_FURO) / 2; return { y0, hl, yc0, furoY: (n) => yc0 + (n + 0.5) * PASSO_FURO }; });
    const q = Number.isFinite(+(obj && obj.prateleirasQtd339)) && obj.prateleirasQtd339 !== null && obj.prateleirasQtd339 !== '' ? Math.max(0, Math.min(N - 1, Math.round(+obj.prateleirasQtd339))) : g.nPrat;
    const fs = Array.isArray(obj && obj.estantesFuro339) ? obj.estantesFuro339 : [], R0 = linhas[0];
    const furos = Array.from({ length: q }, (_, k) => cl(Number.isFinite(+fs[k]) && fs[k] !== null && fs[k] !== '' ? +fs[k] : ((R0.y0 + hl * (k + 1) / (q + 1) - 0.0045 - g.e / 2) - R0.yc0) / PASSO_FURO - 0.5));
    return { N, linhas, furos, qtd: q, hl };
  }
  /** máscara de UM período (5 cm de altura × largura da aba): branco = chapa, preto = furo — desenhada nas medidas reais da forma escolhida */
  const _texFuro = {};
  function texFuros(T, forma, larg) {
    forma = FORMAS_FURO[forma] ? forma : 'circular'; larg = Math.max(0.008, larg || 0.037); const k = forma + '|' + Math.round(larg * 1000); if (_texFuro[k]) return _texFuro[k];
    const R = 64, cv = document.createElement('canvas'); cv.width = R; cv.height = R; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, R, R);
    const F = FORMAS_FURO[forma], fw = Math.min(larg * 0.7, F.w) / larg * R / 2, fh = F.h / PASSO_FURO * R / 2;   /* semi-eixos em pixels */
    g.fillStyle = '#000'; g.beginPath();
    if (forma === 'quadrado' || forma === 'retangular') g.rect(R / 2 - fw, R / 2 - fh, 2 * fw, 2 * fh);
    else if (forma === 'oval') { const r = fw; g.moveTo(R / 2 - r, R / 2 - fh + r); g.arc(R / 2, R / 2 - fh + r, r, Math.PI, 0); g.lineTo(R / 2 + r, R / 2 + fh - r); g.arc(R / 2, R / 2 + fh - r, r, 0, Math.PI); g.closePath(); }
    else g.ellipse(R / 2, R / 2, fw, fh, 0, 0, Math.PI * 2);
    g.fill();
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.generateMipmaps = false; t.minFilter = T.LinearFilter; _texFuro[k] = t; return t;
  }
  /** material da aba furada (vazada de verdade: alphaMap + alphaTest), compartilhado por cor × forma × largura × nº de furos */
  function matFurado(c, mat, forma, larg, N) {
    if (!c.T || !mat || !mat.clone) return mat;
    const C = c.engine && c.engine._odMats, k = 'furo339|' + (mat.uuid || '') + '|' + forma + '|' + Math.round(larg * 1000) + '|' + N;
    if (C && C.has(k)) return C.get(k);
    const m = mat.clone(), tx = texFuros(c.T, forma, larg).clone(); tx.needsUpdate = true; tx.repeat.set(1, N);
    m.alphaMap = tx; m.alphaTest = 0.5; m.side = c.T.DoubleSide; m.needsUpdate = true; m.userData.odCompartilhado = true;
    if (C) C.set(k, m); return m;
  }
  /** um fixador no furo: eixo 'x' ou 'z', sinal = para que lado a cabeça sai (+1/−1); (x, y, z) = centro do furo na face da chapa (medidas reais) */
  function fixador(P, M, K, tipo, eixo, sinal, x, y, z) {
    const aco = K.metal ? K.metal(0x8f949a, 0.35) : K.pintado(0x8f949a), zinc = K.metal ? K.metal(0xc4c8cc, 0.3) : aco, esc = K.plastico ? K.plastico(0x141518) : aco;
    const sm = Math.min(M.sx, M.sy, M.sz), X = (v) => v * M.sx, Y = (v) => v * M.sy, Z = (v) => v * M.sz;
    const em = (d) => (eixo === 'x' ? [x + sinal * d, y, z] : [x, y, z + sinal * d]);   /* ponto a d metros para fora da chapa */
    const rotCil = eixo === 'x' ? { rz: Math.PI / 2 } : { rx: Math.PI / 2 };
    const cil = (r, h, d0, mat, seg) => { const q = em(d0 + h / 2); P.cil(r * sm, r * sm, h * sm, X(q[0]), Y(q[1]), Z(q[2]), mat, Object.assign({ seg: seg || 16 }, rotCil)); };
    /* cúpula (calota de esfera) virada para fora: raio R, ângulo th (mais baixo = mais achatada) */
    const cupula = (R, th, d0, mat) => { const q = em(d0 - R * Math.cos(th)), o = eixo === 'x' ? { rz: -sinal * Math.PI / 2 } : { rx: sinal * Math.PI / 2 }; P.esfera(R * sm, X(q[0]), Y(q[1]), Z(q[2]), mat, Object.assign({ seg: 16, segV: 6, thetaL: th }, o)); };
    const fenda = (w, h, d0, ang) => { const q = em(d0); const o = eixo === 'x' ? { rx: ang } : { rz: ang }; const dims = eixo === 'x' ? [0.0008 * sm, h * sm, w * sm] : [w * sm, h * sm, 0.0008 * sm]; P.caixa(dims[0], dims[1], dims[2], X(q[0]), Y(q[1]), Z(q[2]), esc, o); };
    if (tipo === 'frances') { cupula(0.0085, 0.8, 0.0005, zinc); }
    else if (tipo === 'philips') { cil(0.0055, 0.0032, 0, zinc, 20); fenda(0.006, 0.0012, 0.0033, 0); fenda(0.0012, 0.006, 0.0033, 0); }
    else if (tipo === 'allen') { cupula(0.0075, 0.95, 0.0005, aco); cil(0.0019, 0.0008, 0.0034, esc, 6); }
    else if (tipo === 'borboleta') {
      cil(0.0042, 0.006, 0, zinc, 16);
      const q = em(0.004), ab = eixo === 'x' ? [0.003 * sm, 0.006 * sm, 0.0075 * sm] : [0.0075 * sm, 0.006 * sm, 0.003 * sm];
      [-1, 1].forEach((sd) => { const off = 0.0075 * sd; if (eixo === 'x') P.caixa(ab[0], ab[1], ab[2], X(q[0]), Y(q[1] + 0.001), Z(q[2] + off), zinc, { r: 0.001 }); else P.caixa(ab[0], ab[1], ab[2], X(q[0] + off), Y(q[1] + 0.001), Z(q[2]), zinc, { r: 0.001 }); });
    }
    else if (tipo === 'rebite_pop') { cupula(0.0065, 0.9, 0.0003, K.metal ? K.metal(0xd7dade, 0.25) : zinc); cil(0.0013, 0.0006, 0.0033, esc, 10); }
    else if (tipo === 'rebite_macico') { cupula(0.005, 1.25, 0.0003, aco); }
    else if (tipo === 'pino') {   /* pino de prateleira em L: haste que entra no furo + aba de apoio (a prateleira deita em cima) */
      cil(0.0025, 0.012, 0, zinc, 12);
      const q = em(0.006), o = eixo === 'x' ? [0.012 * sm, 0.0015 * sm, 0.008 * sm] : [0.008 * sm, 0.0015 * sm, 0.012 * sm]; P.caixa(o[0], o[1], o[2], X(q[0]), Y(q[1] + 0.0028), Z(q[2]), zinc);
    }
    else { cil(0.0062, 0.0042, 0, aco, 6); cil(0.0072, 0.0009, 0, zinc, 18); }   /* sextavado 1/4" (7/16" entre faces) com arruela */
  }
  function estanteAco(P, c, s0) {
    const { K, cor, obj } = c, L = layoutAco(s0, obj), s = Object.assign({}, s0, { h: L.h, prateleiras: L.prateleiras });
    const M = mk(P, c, s.w, s.h, s.d), mat = K.pintado(cor || s.cor || 0xb3b9be);
    const W2 = s.w / 2, D2 = s.d / 2, t = 0.0015, modelo = (obj && obj.modelo) || '';
    let matPostF = mat, matPostL = mat;
    if (obj && obj.furos335) { const fo = formaFuro(obj); matPostF = matFurado(c, mat, fo, s.abaFrente, L.N); matPostL = matFurado(c, mat, fo, s.abaLado, L.N); }   /* [339ª] forma escolhida (padrão circular) */
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => cantoneira(M, a * W2, b * D2, -a, -b, s.abaLado, s.abaFrente, t, 0, s.h, matPostF, matPostL));
    s.prateleiras.forEach((y, i) => { if (!retirada(obj, i)) prateleiraAco(M, -W2 + t, W2 - t, -D2 + t, D2 - t, y, s.esp, mat); });
    /* reforços: 3 tubos retangulares ocos (3 × 1,5 cm) sob a estante, de lado a lado */
    const ref = (obj && Array.isArray(obj.reforcos335)) ? obj.reforcos335 : null;
    s.prateleiras.forEach((y, i) => {
      const on = ref ? ref[i] !== false : modelo === 'real_metal2'; if (!on || retirada(obj, i)) return;
      [-0.25, 0, 0.25].forEach((fz) => { const z = fz * (s.d - 0.06); M.box(-W2 + s.abaFrente, W2 - s.abaFrente, y - s.esp - 0.015, y - s.esp, z - 0.015, z + 0.015, mat); M.box(-W2 + s.abaFrente - 0.001, -W2 + s.abaFrente, y - s.esp - 0.012, y - s.esp - 0.003, z - 0.012, z + 0.012, K.pintado(0x111214)); M.box(W2 - s.abaFrente, W2 - s.abaFrente + 0.001, y - s.esp - 0.012, y - s.esp - 0.003, z - 0.012, z + 0.012, K.pintado(0x111214)); });
    });
    /* furos usados (um parafuso por furo): chave = canto|aba|furo */
    const usados = new Map(), usar = (a, b, aba, n, dentro) => { const k = a + '|' + b + '|' + aba + '|' + n; if (!usados.has(k)) usados.set(k, { a, b, aba, n, fora: !dentro }); };
    s.prateleiras.forEach((y, i) => { if (retirada(obj, i)) return; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { usar(a, b, 'frente', L.furos[i], true); usar(a, b, 'lado', L.furos[i], true); }); });
    /* hastes diagonais por vão: de furo a furo, por fora da aba lateral das cantoneiras (fundo opcional, por fora das abas de trás) */
    const vaos = Array.isArray(obj && obj.diagonais335) ? obj.diagonais335 : (DIAG_PADRAO[modelo] || null);
    if (vaos) {
      const zF = D2 - s.abaLado / 2, xF = W2 - s.abaFrente / 2, ext = 0.012;
      const fitaZ = (z0, y0, z1, y1, x) => { const dz = (z1 - z0) * M.sz, dy = (y1 - y0) * M.sy, Lh = Math.hypot(dz, dy) + 2 * ext; P.caixa(0.003, 0.02 * M.sy, Lh, x * M.sx, (y0 + y1) / 2 * M.sy, (z0 + z1) / 2 * M.sz, mat, { rx: -Math.atan2(dy, dz) }); };
      const fita = (x0, y0, x1, y1, z) => { const dx = (x1 - x0) * M.sx, dy = (y1 - y0) * M.sy, Lh = Math.hypot(dx, dy) + 2 * ext; P.caixa(Lh, 0.02 * M.sy, 0.003, (x0 + x1) / 2 * M.sx, (y0 + y1) / 2 * M.sy, z * M.sz, mat, { rz: Math.atan2(dy, dx) }); };
      for (let i = 0; i < s.prateleiras.length - 1; i++) {
        const tp = vaos[i] || 'nenhuma'; if (tp === 'nenhuma') continue; const d = L.diag[i], Y = L.furoY;
        [-1, 1].forEach((a) => { const x = a * (W2 + 0.003);
          if (tp === 'sobe' || tp === 'x') { fitaZ(zF, Y(d.fb), -zF, Y(d.tt), x); usar(a, 1, 'lado', d.fb, false); usar(a, -1, 'lado', d.tt, false); }      /* da frente, embaixo, subindo para trás */
          if (tp === 'desce' || tp === 'x') { fitaZ(zF, Y(d.ft), -zF, Y(d.tb), x); usar(a, 1, 'lado', d.ft, false); usar(a, -1, 'lado', d.tb, false); }    /* da frente, em cima, descendo para trás */
        });
        if (obj && obj.diagonaisFundo335) { const z = -(D2 + 0.003);
          if (tp === 'sobe' || tp === 'x') { fita(-xF, Y(d.fb), xF, Y(d.tt), z); usar(-1, -1, 'frente', d.fb, false); usar(1, -1, 'frente', d.tt, false); }
          if (tp === 'desce' || tp === 'x') { fita(-xF, Y(d.ft), xF, Y(d.tb), z); usar(-1, -1, 'frente', d.ft, false); usar(1, -1, 'frente', d.tb, false); } }
      }
    }
    /* parafusos de cabeça sextavada: um em cada furo usado (estante e diagonal no mesmo furo dividem o parafuso) */
    if (obj && obj.parafusos335) {
      const tipo = fixacaoDe(obj);   /* [339ª] parafuso ou rebite escolhido; a cabeça sai por fora da chapa (por fora da fita, quando há diagonal no furo) */
      usados.forEach(({ a, b, aba, n, fora }) => {
        const yy = L.furoY(n), sobre = fora ? 0.0045 : 0;
        if (aba === 'frente') fixador(P, M, K, tipo, 'z', b, a * (W2 - s.abaFrente / 2), yy, b * (D2 + sobre));
        else fixador(P, M, K, tipo, 'x', a, a * (W2 + sobre), yy, b * (D2 - s.abaLado / 2));
      });
    }
    if (s.cruzes && !vaos) {   /* barras cruzadas (contraventamento) no fundo e nas laterais */
      const fita = (x0, y0, x1, y1, z) => { const dx = (x1 - x0) * M.sx, dy = (y1 - y0) * M.sy, Lh = Math.hypot(dx, dy); P.caixa(Lh, 0.02 * M.sy, 0.003, (x0 + x1) / 2 * M.sx, (y0 + y1) / 2 * M.sy, z * M.sz, mat, { rz: Math.atan2(dy, dx) }); };
      const fitaZ = (z0, y0, z1, y1, x) => { const dz = (z1 - z0) * M.sz, dy = (y1 - y0) * M.sy, Lh = Math.hypot(dz, dy); P.caixa(0.003, 0.02 * M.sy, Lh, x * M.sx, (y0 + y1) / 2 * M.sy, (z0 + z1) / 2 * M.sz, mat, { rx: -Math.atan2(dy, dz) }); };
      const ys = [0.02].concat(s.prateleiras);
      for (let i = 0; i < ys.length - 1; i += 2) {
        const y0 = ys[i], y1 = ys[Math.min(ys.length - 1, i + 2)];
        fita(-W2, y0, W2, y1, -D2 + 0.004); fita(-W2, y1, W2, y0, -D2 + 0.004);
        [-1, 1].forEach((a) => { fitaZ(-D2, y0, D2, y1, a * (W2 - 0.004)); fitaZ(-D2, y1, D2, y0, a * (W2 - 0.004)); });
      }
    }
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => M.boxC(a * (W2 - s.abaFrente / 2), 0.004, b * (D2 - s.abaLado / 2), s.abaFrente + 0.002, 0.008, s.abaLado + 0.002, K.plastico(0x1d1e20)));   /* sapatas ([221ª] 1 mm maiores que a cantoneira: a face de fora não coincide com a dela — Z-fighting) */
  }


  /** armário/estante de madeira: laterais, fundo recuado, prateleiras (removíveis), divisórias, portas (removíveis/abrem) */
  function armarioMadeira(P, c, s) {
    const { K, cor, obj } = c, M = mk(P, c, s.w, s.h, s.d), mad = K.madeira(cor || s.cor || 0x6b3f22), madF = K.madeira(s.corFundo || 0x4a2a17, 'mdf');
    const W2 = s.w / 2, D2 = s.d / 2, el = s.espLat;
    M.box(-W2, -W2 + el, 0, s.h, -D2, D2, mad, { tinta: true }); M.box(W2 - el, W2, 0, s.h, -D2, D2, mad, { tinta: true });   /* laterais */
    const zFundo = -D2 + (s.recuoFundo || 0);
    M.box(-W2 + el, W2 - el, 0, s.h - (s.folgaFundoTopo || 0), zFundo, zFundo + s.espFundo, madF);                          /* fundo */
    const zP0 = zFundo + s.espFundo, xIn0 = -W2 + el, xIn1 = W2 - el;
    const divs = s.divisorias || [];
    s.prateleiras.forEach((p, i) => {
      if (p.removivel !== false && retirada(obj, p.idx != null ? p.idx : i)) return;
      const z1 = Math.min(D2, zP0 + (p.prof || (D2 - zP0)));
      M.box(xIn0, xIn1, p.top - p.esp, p.top, zP0, z1, mad, { tinta: true });
    });
    divs.forEach((d) => M.box(d.x - d.esp / 2, d.x + d.esp / 2, d.y0, d.y1, zP0, d.prof ? zP0 + d.prof : D2, mad, { tinta: true }));
    if (s.rodape) M.box(xIn0, xIn1, 0, s.rodape.h, D2 - s.rodape.recuo - 0.018, D2 - s.rodape.recuo, mad);              /* rodapé recuado */
    /* [334ª] "Prolongue a parte de cima (até a medida das tábuas laterais do armário, de modo que fiquem coplanares na frente do armário) para
       que cubra as portas. As portas, ao serem fechadas, devem encaixar-se logo abaixo dessa parte de cima" — tampo entre as laterais, da
       parede do fundo até a frente (coplanar com as laterais); as portas (2 mm mais baixas) fecham logo abaixo dele */
    if (s.tampoFrente) M.box(xIn0, xIn1, s.tampoFrente.y0, s.tampoFrente.y1, zFundo, D2, mad, { tinta: true });
    if (s.portas && !(obj && obj.semPortas)) {
      const pr = s.portas, puxa = K.metal(0x9a8a62, 0.35);
      [-1, 1].forEach((lado, iP) => {
        /* lado −1 = porta esquerda (dobradiça na lateral esquerda); +1 = direita.
         * [222ª] cada porta é uma parte móvel: grupo com o pivô na dobradiça (quina da frente) que gira 100° para fora — abre/fecha sozinha (E). */
        const hx = lado < 0 ? xIn0 : xIn1, wd = pr.w, y0 = pr.y0, h = pr.h, dir = lado < 0 ? 1 : -1;
        const offX = pr.puxX + pr.puxD / 2;   /* distância da dobradiça até o eixo do puxador — [334ª] "o puxador da porta direita (olhando de frente) está do lado da dobradiça": as duas portas medem a partir da própria dobradiça (os puxadores ficam no meio, junto da junta) */
        const yTop = y0 + h - pr.puxTopo, yc = yTop - pr.puxH / 2, sai = pr.esp / 2 + pr.puxProf - pr.puxD / 2;
        P.sub(hx * M.sx, 0, D2 * M.sz, { movel: { chave: 'porta:' + iP, tipo: 'porta', eixo: 'y', angulo: (lado < 0 ? -1 : 1) * 100 * Math.PI / 180, legado: !!(obj && obj.portasAbertas) } }, (Q) => {
          Q.caixa(wd * M.sx, h * M.sy, pr.esp * M.sz, dir * wd / 2 * M.sx, (y0 + h / 2) * M.sy, -pr.esp / 2 * M.sz, mad, { tinta: true });
          Q.cil(pr.puxD / 2 * M.sx, pr.puxD / 2 * M.sx, pr.puxH * M.sy, dir * offX * M.sx, yc * M.sy, (-pr.esp / 2 + sai) * M.sz, puxa);
          [yTop - 0.01, yTop - pr.puxH + 0.01].forEach((yy) => Q.caixa(0.008 * M.sx, 0.008 * M.sy, sai * M.sz, dir * offX * M.sx, yy * M.sy, (-pr.esp / 2 + sai / 2) * M.sz, puxa));
        });
      });
    }
  }

  // ═══════════════════════════════════════════ BANCO REGULÁVEL ═══════════════════════════════════════════
  /* Base em trapézio (base maior 41,6, menor 25) com 2 hastes de pé (50 × 4 × 2), haste traseira que liga os pés (5 × 4), 2 hastes centrais
   * (44 cm, 2 × 4 cada, 6,2 cm de fora a fora) formando o encaixe; assento removível: haste 36 × 4 × 2, chapa 18 × 16 × 0,3, assento em
   * trapézio (35 cm frente-trás; 31 atrás, 33,3 na frente). A altura do objeto é a do assento (o encaixe desliza no canal). */
  function bancoRegulavel(P, c) {
    const { K, cor, obj, T } = c, W = c.W, D = c.D, H = c.H, sx = W / 0.416, sz = D / 0.50;
    const met = K.pintado(0x18191b), zinco = K.metal(0xb9bec2, 0.4), mad = K.madeira(cor || 0xb06a2a);
    const xr = 0.125 - 0.01, xf = 0.208 - 0.01, zr = -0.25, zfr = 0.25, zPost = -0.20;
    [-1, 1].forEach((s) => {
      const x0 = s * xr * sx, x1 = s * xf * sx, z0 = zr * sz, z1 = zfr * sz, L = Math.hypot(x1 - x0, z1 - z0);
      P.caixa(0.02, 0.04, L, (x0 + x1) / 2, 0.02, (z0 + z1) / 2, met, { ry: Math.atan2(x1 - x0, z1 - z0) });   /* hastes do pé */
    });
    P.caixa((xr * 2 + 0.02) * sx, 0.04, 0.05 * sz, 0, 0.02, zPost * sz, met);                                 /* haste que liga os pés */
    [-1, 1].forEach((s) => P.caixa(0.02, 0.44, 0.04, s * 0.021, 0.04 + 0.22, zPost * sz, met));                 /* 2 hastes centrais (canal) */
    if (obj && obj.semAssento) return;
    const yTopo = Math.max(0.5, H), yTubo1 = yTopo - 0.015 - 0.003, yTubo0 = Math.max(0.10, yTubo1 - 0.36);
    P.caixa(0.02, yTubo1 - yTubo0, 0.04, 0, (yTubo0 + yTubo1) / 2, zPost * sz, zinco);                          /* haste do assento (zincada) */
    P.caixa(0.18, 0.003, 0.16, 0, yTubo1 + 0.0015, (zPost + 0.06) * sz, K.metal(0xe7e9ea, 0.5));               /* chapa */
    const sh = new T.Shape(), f = 0.333 / 2, b = 0.31 / 2, p = 0.35 / 2, r = 0.03;
    sh.moveTo(-f + r, -p); sh.lineTo(f - r, -p); sh.quadraticCurveTo(f, -p, f, -p + r); sh.lineTo(b, p - r); sh.quadraticCurveTo(b, p, b - r, p); sh.lineTo(-b + r, p); sh.quadraticCurveTo(-b, p, -b, p - r); sh.lineTo(-f, -p + r); sh.quadraticCurveTo(-f, -p, -f + r, -p);
    P.extrudar(sh, 0.015, 0, yTopo - 0.0075, (zPost + 0.06) * sz, mad, { rx: -Math.PI / 2, bisel: 0.002, tinta: true });   /* assento (frente = −y da forma → +z) */
  }

  // ═══════════════════════════════════════════ REGISTRO ═══════════════════════════════════════════
  const REG = OD.REG;
  function addModelos(tipo, modelos) { const d = REG[tipo]; if (!d) return; Object.assign(d.modelos, modelos); }

  addModelos('mesa', {
    real_mesa1: { rotulo: 'Mesa 1 — tampo de madeira 155 × 75 cm, estrutura preta (hastes duplas, pés em T)', info: 'Medida pelo usuário; altura 73,7 cm', w: 1.55, d: 0.75, h: 0.737, build: mesa1 },
    real_mesa2: { rotulo: 'Mesa 2 — escrivaninha 120 × 60 cm com gaveteiro de 3 gavetas à direita, pernas de metal', w: 1.20, d: 0.60, h: 0.737, build: mesa2 },
    real_mesa3: { rotulo: 'Mesa 3 — bancada de laboratório 229,2 × 148 cm (tampo azul, apoios de concreto, 4 gavetas e 4 caixas com 8 tomadas e liga/desliga)', w: 2.292, d: 1.48, h: 0.893, build: mesa3 },
    real_mesa4: { rotulo: 'Mesa 4 — tampo branco 99 × 74 cm, pernas inclinadas de barras duplas', w: 0.99, d: 0.74, h: 0.725, build: mesa4 },
    real_mesa5: { rotulo: 'Mesa 5 — madeira 120 × 76 cm com tábua central', w: 1.20, d: 0.76, h: 0.74, build: mesa5 },
    real_mesa6: { rotulo: 'Mesa 6 — tampo claro 100,3 × 75,5 cm, pernas de metal com pé corrido', w: 1.003, d: 0.755, h: 0.728, build: mesa6 },
    /* [219ª] */
    real_mesa7: { rotulo: 'Mesa 7 — balcão com contorno de madeira curvada, 276,4 × 71,2 cm (ponta direita bem arredondada)', info: 'Raios dos cantos estimados pela foto', w: M7.w, d: M7.d, h: M7.h, build: mesa7 },
    real_mesa8: { rotulo: 'Mesa 8 — tampo em trapézio de cantos arredondados 72,5/41 × 38,9 cm, pernas de metal 2 × 2 cm', info: 'Raio dos cantos estimado pela foto', w: M8.w, d: M8.d, h: M8.h, build: mesa8 },
    real_mesa9: { rotulo: 'Mesa 9 — tampo 60 × 40 cm, pernas e hastes cilíndricas Ø 2,5 cm', w: 0.60, d: 0.40, h: 0.73, build: mesa9 },
    real_mesa10: { rotulo: 'Mesa 10 — balcão em L de 3 blocos (98,2 × 51,2 e 51,5 × 51,5 cm, tampo do meio 15 cm abaixo), 3 estantes', info: 'Vão entre os blocos, avanço do quadrado e comprimento das estantes estimados pela foto', w: M10.w, d: M10.d, h: M10.h, build: mesa10,
      estantes: M10.estantes.map((e, i) => ({ idx: i, rotulo: (i + 1) + 'ª estante (topo a ' + (Math.round(e.top * 1000) / 10).toString().replace('.', ',') + ' cm)' })) },
    real_mesa11: { rotulo: 'Mesa 11 — mesinha de apoio de plástico amarelo, tampo em trapézio 66/58 × 43 cm de cantos arredondados (bases curvas)', info: 'Raio dos cantos e curvatura das bases estimados pela foto', w: M11.w, d: M11.d, h: M11.h, build: mesa11 },
    real_mesa12: { rotulo: 'Mesa 12 — mesa de reunião de madeira 250,5 × 110 cm, hastes laterais e tábua sob o tampo', info: 'Recuo das pernas nas pontas estimado pela foto', w: 2.505, d: 1.10, h: 0.745, build: mesa12 },
  });

  /* especificações dos armários (as listas de estantes também alimentam o painel "Estantes / portas") */
  const AM1 = { w: 0.925, h: 1.97, d: 0.305, abaFrente: 0.037, abaLado: 0.037, esp: 0.025, prateleiras: [0.075, 0.27, 0.77, 1.32, 1.57, 1.97], cor: 0xb7bcc0 };
  const AM2 = { w: 1.00, h: 2.44, d: 0.635, abaFrente: 0.018, abaLado: 0.04, esp: 0.03, prateleiras: [0.23, 0.933, 1.636, 2.439], cruzes: true, cor: 0xb3b8bd };
  const AM3 = { w: 1.00, h: 1.98, d: 0.45, abaFrente: 0.04, abaLado: 0.04, esp: 0.029, prateleiras: [0.126, 0.776, 1.326, 1.876, 1.976], cor: 0xb9bec2 };
  const AW1 = { w: 0.801, h: 1.509, d: 0.451, espLat: 0.019, espFundo: 0.006, recuoFundo: 0.02, cor: 0x6a2c17, tampoFrente: { y0: 1.429, y1: 1.448 },   /* [334ª] tom pela foto (mogno avermelhado); tampo até a frente das laterais. [336ª] "ele tinha abas na parte de cima que era o prolongamento das tábuas laterais e de trás. Elas devem voltar. [...] Entre a parte de dentro do armário e a parte de cima (onde ficam as abas), só há uma tábua, não caixa (como está atualmente)." — o tampo volta a ser UMA tábua de 1,9 cm (a da estante de cima, de 1,429 a 1,448 m), agora até a frente; acima dela as laterais e o fundo sobem 6,1 cm (as abas) */
    prateleiras: [{ top: 0.127, esp: 0.019, prof: 0.398, idx: 0 }, { top: 0.474, esp: 0.019, prof: 0.398, idx: 1 }, { top: 0.802, esp: 0.019, prof: 0.398, idx: 2 }, { top: 1.199, esp: 0.019, prof: 0.398, idx: 3 }],   /* [336ª] a estante de cima É o tampo (tampoFrente), não uma tábua a mais */
    rodape: { h: 0.108, recuo: 0.02 },
    portas: { w: 0.379, h: 1.304,   /* [336ª] fecham logo abaixo do tampo (topo a 1,427 m) */ esp: 0.019, y0: 0.123, puxTopo: 0.49, puxX: 0.323, puxD: 0.011, puxH: 0.105, puxProf: 0.032 } };
  const AW2 = { w: 1.40, h: 2.092, d: 0.45, espLat: 0.019, espFundo: 0.02, cor: 0x8a5a32,
    prateleiras: [0.10, 0.43, 0.75, 1.07, 1.39, 1.71, 2.03].map((t, i) => ({ top: t, esp: 0.02, idx: i })),
    divisorias: [{ x: 0, esp: 0.008, y0: 0, y1: 2.092 }] };
  const AW3 = { w: 2.50, h: 1.80, d: 0.447, espLat: 0.02, espFundo: 0.01, cor: 0x7a4a28,
    prateleiras: [{ top: 0.10, esp: 0.058, idx: 0 }, { top: 0.71, esp: 0.02, idx: 1 }, { top: 1.037, esp: 0.02, idx: 2 }, { top: 1.457, esp: 0.02, idx: 3 }, { top: 1.745, esp: 0.022, idx: 4 }],
    divisorias: [-0.625, 0, 0.625].map((x) => ({ x, esp: 0.02, y0: 0.10, y1: 1.723 })) };
  const AW4 = { w: 0.801, h: 1.51, d: 0.45, espLat: 0.018, espFundo: 0.006, recuoFundo: 0.0, cor: 0x6b3f22,
    prateleiras: [{ top: 0.13, esp: 0.019, idx: 0 }, { top: 0.452, esp: 0.019, idx: 1 }, { top: 0.715, esp: 0.019, idx: 2 }, { top: 1.115, esp: 0.019, idx: 3 }, { top: 1.457, esp: 0.019, prof: 0.413, removivel: false }] };
  const cm = (v) => (Math.round(v * 1000) / 10).toString().replace('.', ',');
  window.EstanteAco339 = { layoutAco, layoutFechado, FECHADOS: { aco2p: { rodape: 0.05, e: 0.008, linhas: 1, nPrat: 3 }, aco_baixo: { rodape: 0.05, e: 0.008, linhas: 1, nPrat: 1 }, vestiario8: { rodape: 0.05, e: 0.008, linhas: 2, nPrat: 0 } }, PASSO_FURO, FORMAS_FURO, FIXADORES, formaFuro, fixacaoDe, texFuros, matFurado, fixador, spec: (modelo) => ({ real_metal1: AM1, real_metal2: AM2, real_metal3: AM3 })[modelo] || null };   /* [339ª] a janela do objeto lê a furação daqui */
  const listaAco = (s) => s.prateleiras.map((y, i) => ({ idx: i, rotulo: (i + 1) + 'ª estante (topo a ' + cm(y) + ' cm)' }));
  const listaMad = (s) => s.prateleiras.filter((p) => p.removivel !== false).map((p) => ({ idx: p.idx, rotulo: (p.idx + 1) + 'ª estante (topo a ' + cm(p.top) + ' cm)' }));

  addModelos('armario', {
    real_metal1: { rotulo: 'Armário metálico 1 — estante de aço 92,5 × 30,5 × 197 cm, 6 estantes', info: 'Colunas em cantoneira 3,7 × 3,7 cm', w: AM1.w, d: AM1.d, h: AM1.h, build: (P, c) => estanteAco(P, c, AM1), estantes: listaAco(AM1) },
    real_metal2: { rotulo: 'Armário metálico 2 — estante de aço 100 × 63,5 × 244 cm, 4 estantes, barras cruzadas', info: 'Largura estimada pela foto', w: AM2.w, d: AM2.d, h: AM2.h, build: (P, c) => estanteAco(P, c, AM2), estantes: listaAco(AM2) },
    real_metal3: { rotulo: 'Armário metálico 3 — estante de aço 100 × 45 × 198 cm, 5 estantes', info: 'Largura estimada pela foto', w: AM3.w, d: AM3.d, h: AM3.h, build: (P, c) => estanteAco(P, c, AM3), estantes: listaAco(AM3) },
    real_madeira1: { rotulo: 'Armário de madeira 1 — 80,1 × 45,1 × 150,9 cm, 2 portas com puxador, 4 estantes', w: AW1.w, d: AW1.d, h: AW1.h, build: (P, c) => armarioMadeira(P, c, AW1), estantes: listaMad(AW1), temPortas: true },
    real_madeira2: { rotulo: 'Armário de madeira 2 (sem portas) — 140 × 45 × 209,2 cm, 7 estantes, divisória central', info: 'Largura estimada pela foto', w: AW2.w, d: AW2.d, h: AW2.h, build: (P, c) => armarioMadeira(P, c, AW2), estantes: listaMad(AW2) },
    real_madeira3: { rotulo: 'Armário de madeira 3 (sem portas) — 250 × 44,7 × 180 cm, 5 estantes', info: 'Divisórias estimadas pela foto', w: AW3.w, d: AW3.d, h: AW3.h, build: (P, c) => armarioMadeira(P, c, AW3), estantes: listaMad(AW3) },
    real_madeira4: { rotulo: 'Armário de madeira 4 (sem portas) — 80,1 × 45 × 151 cm, 5 estantes', w: AW4.w, d: AW4.d, h: AW4.h, build: (P, c) => armarioMadeira(P, c, AW4), estantes: listaMad(AW4) },
  });
  addModelos('cadeira', {
    /* [219ª] cadeiras das fotos (medidas típicas de mercado, conferidas pela proporção nas fotos) */
    real_giratoria_azul: { rotulo: 'Cadeira giratória com rodinhas — courvin azul, braços em alça preta (64,5 × 67 × 98 cm)', info: 'Assento 47 × 46 cm a 48 cm; base de 5 pontas Ø 62', w: CGA.w, d: CGA.d, h: CGA.h, build: cadGiratoriaAzul },
    real_fixa_azul: { rotulo: 'Cadeira fixa — courvin azul, braços em alça, 1, 2 ou mais lugares juntos (viga com pés em T)', info: 'Escolha a quantidade em "Lugares juntos"; 58 cm por lugar; assento a 46 cm', w: larguraFixa(2), d: FIXA.d, h: FIXA.h, build: cadeiraFixaAzul,
      lugares: true, medidasPara: (obj) => ({ w: larguraFixa(lugaresDe(obj)) }) },
    real_tecido_azul: { rotulo: 'Cadeira azul de tecido com braços — curvilínea, tubo cromado e casca de madeira (62,7 × 60,2 × 86,8 cm)', info: 'Assento a 45 cm; braços com apoio estofado', w: CTA.w, d: CTA.d, h: CTA.h, build: cadTecidoAzul },
    real_empilhavel_vermelha: { rotulo: 'Cadeira vermelha empilhável de tecido — tubo de aço preto, encosto curvo (44,4 × 59,4 × 88 cm)', info: 'Assento 42 × 42 cm a 46 cm', w: CEV.w, d: CEV.d, h: CEV.h, build: cadEmpilhavelVermelha },
    real_banco: { rotulo: 'Banco regulável com assento removível — base em trapézio 41,6/25 × 50 cm', info: 'A Altura é a do assento; o assento sai do encaixe', w: 0.416, d: 0.50, h: 0.66, build: bancoRegulavel, temAssento: true },
  });

  /* ── painel "Estantes / portas" (armário) e "Assento" (banco) — juntado ao painel extra que o tipo já tiver ── */
  function encadear(tipo, html, wire) {
    const d = REG[tipo]; if (!d) return;
    const h0 = d.painelExtra, w0 = d.wireExtra;
    d.painelExtra = (obj) => (h0 ? (h0(obj) || '') : '') + (html(obj) || '');
    d.wireExtra = (panel, obj, ctx, salvar) => { if (w0) w0(panel, obj, ctx, salvar); wire(panel, obj, ctx, salvar); };
  }
  const modeloAtual = (obj) => { const d = REG[obj.tipo]; return d && d.modelos[OD.modeloDe(obj)]; };
  /* [219ª] o mesmo painel serve à Mesa 10 (estantes sob o tampo) — título sem "portas" quando o modelo não tem portas */
  const htmlEstantes = (obj) => {
    const m = modeloAtual(obj); if (!m || (!m.estantes && !m.temPortas)) return '';
    const ret = Array.isArray(obj.estantesRetiradas) ? obj.estantesRetiradas : [];
    return '<div class="map-panel-section od-arm-sec"><div class="map-panel-section-title">🗄️ ' + (m.temPortas ? 'Estantes e portas' : 'Estantes') + '</div>'
      + (m.estantes || []).map((e) => '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Desmarque para retirar esta estante (prateleira) do armário"><input type="checkbox" class="od-arm-est" data-idx="' + e.idx + '" style="width:auto"' + (ret.indexOf(e.idx) >= 0 ? '' : ' checked') + '><span>' + e.rotulo + '</span></label>').join('')
      + (m.temPortas ? '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Desmarque para retirar as portas"><input type="checkbox" id="od-arm-portas" style="width:auto"' + (obj.semPortas ? '' : ' checked') + '><span>Portas colocadas</span></label>'
        + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="od-arm-abertas" style="width:auto"' + (obj.portasAbertas ? ' checked' : '') + (obj.semPortas ? ' disabled' : '') + '><span>Portas abertas</span></label>' : '')
      + '</div>';
  };
  const wireEstantes = (panel, obj, ctx, salvar) => {
    panel.querySelectorAll('.od-arm-est').forEach((cb) => cb.addEventListener('change', () => {
      const lista = []; panel.querySelectorAll('.od-arm-est').forEach((x) => { if (!x.checked) lista.push(+x.dataset.idx); });
      salvar({ estantesRetiradas: lista.length ? lista : undefined });
    }));
    const pt = panel.querySelector('#od-arm-portas'), ab = panel.querySelector('#od-arm-abertas');
    if (pt) pt.addEventListener('change', () => { salvar({ semPortas: pt.checked ? undefined : true }); if (ab) ab.disabled = !pt.checked; });
    if (ab) ab.addEventListener('change', () => salvar({ portasAbertas: ab.checked ? true : undefined, abertos: Object.assign({}, obj.abertos || {}, { 'porta:0': ab.checked, 'porta:1': ab.checked }) }));   /* [222ª] as duas portas (cada uma também abre sozinha com E) */
  };
  encadear('armario', htmlEstantes, wireEstantes);
  encadear('mesa', htmlEstantes, wireEstantes);
  /* [222ª] Mesa 3 (bancada): painel "🔌 Bancada" — energia (cabo de força numa tomada) e o botão de cada uma das 4 caixas de tomadas */
  encadear('mesa', (obj) => {
    if (OD.modeloDe(obj) !== 'real_mesa3') return '';
    const cx = (obj.bancada && obj.bancada.caixas) || [], V = window.View3D, map = (V && V._map) || (window.MapView && MapView._map), e = (window.PCSim && map && PCSim.fonteDeEnergia) ? PCSim.fonteDeEnergia(map, obj) : null;
    const nomes = ['Frente — vão 1', 'Trás — vão 1', 'Frente — vão 2', 'Trás — vão 2'];
    return '<div class="map-panel-section od-banc-sec"><div class="map-panel-section-title">🔌 Bancada (tomadas)</div>'
      + '<div style="font-size:11.5px;opacity:.8;margin:2px 0 4px" title="Ligue o cabo de força da bancada (entrada na lateral do apoio junto da tábua) numa tomada de parede: no 3D, mire a entrada e aperte E">' + (e ? (e.ok ? '🟢 Bancada ligada na energia' : '🔴 ' + e.motivo) : '') + '</div>'
      + [0, 1, 2, 3].map((k) => '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Botões verde/vermelho da caixa: energizam só as 8 tomadas desta caixa (6 tipo B + 2 tipo I)"><input type="checkbox" class="od-banc-cx" data-k="' + k + '" style="width:auto"' + (cx[k] === false ? '' : ' checked') + '><span>Caixa ' + (k + 1) + ' ligada (' + nomes[k] + ')</span></label>').join('')
      + '</div>';
  }, (panel, obj, ctx, salvar) => {
    panel.querySelectorAll('.od-banc-cx').forEach((c) => c.addEventListener('change', () => { const v = ((obj.bancada && obj.bancada.caixas) || [true, true, true, true]).slice(); v[+c.dataset.k] = c.checked; salvar({ bancada: Object.assign({}, obj.bancada || {}, { caixas: v }) }); try { if (window.PCSim) PCSim.atualizar(PCSim.mapaAtivo(), { forcar: true }); if (window.Interacao) Interacao.atualizarLampadas(true); } catch (e) { /* ignora */ } }));
  });
  /* [219ª] cadeira fixa: quantos lugares ficam juntos na mesma viga (1, 2 ou mais) — a Largura acompanha */
  encadear('cadeira', (obj) => {
    const m = modeloAtual(obj); if (!m || !m.lugares) return '';
    return '<div class="map-panel-section"><div class="map-panel-section-title">💺 Lugares juntos</div><label class="map-panel-field" title="Quantas cadeiras ficam juntas na mesma viga (1, 2 ou mais)"><span>Quantidade</span><input type="number" id="od-fixa-lugares" min="1" max="12" step="1" value="' + lugaresDe(obj) + '"></label></div>';
  }, (panel, obj, ctx, salvar) => {
    const inp = panel.querySelector('#od-fixa-lugares'); if (!inp) return;
    inp.addEventListener('change', () => {
      const n = Math.max(1, Math.min(12, Math.round(+inp.value) || 1)); inp.value = n;
      const L = larguraFixa(n); obj.lugares = n; obj.largura = L;
      const fl = panel.querySelector('#obj-largura'); if (fl) fl.value = L.toFixed(2);
      salvar({ lugares: n, largura: L });
    });
  });
  encadear('cadeira', (obj) => {
    const m = modeloAtual(obj); if (!m || !m.temAssento) return '';
    return '<div class="map-panel-section"><div class="map-panel-section-title">🪑 Assento</div><label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Desmarque para tirar o assento do encaixe (fica só a base)"><input type="checkbox" id="od-banco-assento" style="width:auto"' + (obj.semAssento ? '' : ' checked') + '><span>Assento encaixado</span></label></div>';
  }, (panel, obj, ctx, salvar) => {
    const cb = panel.querySelector('#od-banco-assento'); if (cb) cb.addEventListener('change', () => salvar({ semAssento: cb.checked ? undefined : true }));
  });

  window.MobiliarioReal = { mesa1, mesa2, mesa3, mesa4, mesa5, mesa6, mesa7, mesa8, mesa9, mesa10, mesa11, mesa12, cadGiratoriaAzul, cadeiraFixaAzul, cadTecidoAzul, cadEmpilhavelVermelha, M7, M8, M10, contornoPlanta, deslocar, arredondarPoligono, estanteAco, armarioMadeira, bancoRegulavel, AM1, AM2, AM3, AW1, AW2, AW3, AW4 };
})();
