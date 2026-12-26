/* js/objetos/objetos-362h.js — [362ª, lote H] PARÓQUIA, PISO MODULAR ELEVADO, TAMPA DE VISITA, BANCO DE JARDIM, COMPRESSOR DE AR A PISTÃO E
 * CHILLER COMPACTO (window.Objetos362H).
 *
 * Pedidos (verbatim, resumidos; texto completo em claude/rodada-362-pedido.md):
 *  • Paróquia (como a São Francisco Solano, fotos do Google Maps): arcos, tijolos, pilares cilíndricos com base e capitel quadrados, elevação do
 *    chão do presbitério (púlpito/ambão e altar). Por fora: torre com janelas em andares; no alto, além das colunas de quina, mais duas colunas
 *    em cada lado com arcos em cima; guarda-corpo simples preto; sino; escada interna da torre; telhado de telha cerâmica.
 *  • Piso modular (de sala de servidores): armar a estrutura, definir as dimensões, recortes com adaptação dos módulos, retirar e recolocar os
 *    módulos, módulos perfurados (ar) e com abertura para a mão.
 *  • Tampa de visita (caixa de inspeção/ventilação de galeria): concreto com moldura de cantoneira, aço enferrujado conforme a ação do tempo,
 *    114,9 × 114,9 × 39,8 cm, cantoneiras de cima/baixo 3,6 cm e verticais 3,2 cm, dois pés de concreto 10,3 (altura) × 15,4 cm.
 *  • Pé de banco de jardim: "L" invertido; de cima, trapézio isósceles de 11,3 cm de altura com bases de 31 e 28 cm; 12 cm de altura na ponta e
 *    17 cm junto da haste; haste vertical de seção trapezoidal (bases 11 e 13,5 cm) com a face lateral alinhada; e o banco com ripas ou pedra.
 *  • Compressor de ar estacionário a pistão (foto: roda de 32 cm × 3,9 cm com o sulco da correia, caixa metálica de 56,1 cm) e outros modelos.
 *  • Chiller compacto (foto): compressor hermético, condensador a ar, reservatório térmico/tanque de expansão, bomba de circulação, tubos e
 *    conexões; e outros tipos.
 * Piso modular — padrão de mercado (pesquisa): placas de 600 × 600 mm (há 615 e 620), ~30 mm, aço com concreto celular ou aglomerado/sulfato de
 * cálcio com HPL; pedestais reguláveis; longarinas formando a grelha de 600; placas removíveis uma a uma com ventosa (sucção); placas de
 * insuflamento perfuradas para o ar-condicionado. Aqui: E num módulo → retirar/recolocar/trocar o tipo; recortes (pilar, shaft) cortam os
 * módulos em volta e tiram os pedestais de dentro; as bordas que não fecham 60 cm viram módulos cortados.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d), cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const OD = () => window.ObjDet;

  /* ═════════════ texturas ═════════════ */
  const texTijolo = (K) => K.textura('tijolo362h', (g, w, h) => { g.fillStyle = '#d8d0c4'; g.fillRect(0, 0, w, h); for (let y = 0, r = 0; y < h; y += 16, r++) for (let x = (r % 2) * 16 - 16; x < w; x += 32) { g.fillStyle = ['#9a3b26', '#a4432b', '#8e3522', '#b04c30'][(x * 7 + y * 3 & 0xff) % 4]; g.fillRect(x + 1, y + 1, 30, 14); } }, 128, 128, { roughness: 0.9 });
  const texTelha = (K) => K.textura('telhaCer362h', (g, w, h) => { g.fillStyle = '#9c4a2a'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, '#7a3218'); gr.addColorStop(0.5, '#c0663a'); gr.addColorStop(1, '#7a3218'); g.fillStyle = gr; g.fillRect(x, 0, 16, h); } g.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 3); }, 64, 64, { roughness: 0.85 });
  const texPisoIgreja = (K) => K.textura('pisoIgr362h', (g, w, h) => { g.fillStyle = '#d9c9b0'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(80,60,40,.35)'; g.lineWidth = 2; for (let i = 0; i <= w; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(w, i); g.stroke(); } }, 64, 64, { roughness: 0.4 });
  const texAzulejo = (K) => K.textura('azulejo362h', (g, w, h) => { g.fillStyle = '#e8eef6'; g.fillRect(0, 0, w, h); g.fillStyle = '#2d4f9a'; for (let i = 0; i < 6; i++) { g.beginPath(); g.ellipse(w / 2, h * 0.55, w * 0.18, h * 0.32, 0, 0, TAU); g.fill(); } g.fillStyle = '#e8eef6'; g.beginPath(); g.ellipse(w / 2, h * 0.55, w * 0.1, h * 0.22, 0, 0, TAU); g.fill(); g.strokeStyle = '#2d4f9a'; g.lineWidth = 4; g.strokeRect(6, 6, w - 12, h - 12); }, 128, 256, { roughness: 0.3 });
  function texFerrugem(K, tempo, base) {
    const k = Math.round(cl(tempo, 0, 1) * 10); return K.textura('ferr362h' + k + base, (g, w, h) => { const r0 = (base >> 16) & 255, g0 = (base >> 8) & 255, b0 = base & 255; g.fillStyle = 'rgb(' + r0 + ',' + g0 + ',' + b0 + ')'; g.fillRect(0, 0, w, h); let s = 99; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      for (let i = 0; i < 260 * k / 10; i++) { const a = 0.25 + R() * 0.55; g.fillStyle = 'rgba(' + (120 + R() * 60 | 0) + ',' + (50 + R() * 30 | 0) + ',20,' + a + ')'; g.beginPath(); g.ellipse(R() * w, R() * h, 2 + R() * 10, 2 + R() * 6, R() * 3, 0, TAU); g.fill(); }
      if (k > 6) { g.fillStyle = 'rgba(90,38,14,.45)'; g.fillRect(0, 0, w, h); } }, 64, 64, { roughness: 0.9, metalness: 0.2 });
  }
  const texAletasCh = (K) => K.textura('aletasCh362', (g, w, h) => { g.fillStyle = '#4a5056'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = '#cfd4d8'; g.fillRect(x, 0, 3, h); } }, 64, 64, { roughness: 0.5, metalness: 0.35 });
  function texConcretoManchado(K, tempo) { const k = Math.round(cl(tempo, 0, 1) * 10); return K.textura('concM362h' + k, (g, w, h) => { g.fillStyle = '#b9b5ac'; g.fillRect(0, 0, w, h); let s = 7; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; for (let i = 0; i < 400; i++) { g.fillStyle = 'rgba(0,0,0,' + (0.03 + R() * 0.05) + ')'; g.fillRect(R() * w, R() * h, 2, 2); } for (let i = 0; i < 30 * k / 10; i++) { const x = R() * w; const gr = g.createLinearGradient(0, h * 0.2, 0, h); gr.addColorStop(0, 'rgba(110,60,25,0)'); gr.addColorStop(1, 'rgba(110,60,25,.35)'); g.fillStyle = gr; g.fillRect(x, h * 0.2, 3 + R() * 8, h); } }, 128, 128, { roughness: 0.95 }); }

  /* ═════════════ peças de arquitetura ═════════════ */
  function arcoVolta(T, R, b) { const Ri = Math.max(0.01, R - 0.012), s = new T.Shape(); s.absarc(0, 0, R + b, 0, Math.PI, false); s.lineTo(-Ri, 0); s.absarc(0, 0, Ri, Math.PI, 0, true); s.closePath(); return s; }   /* [365ª] intradorso 1,2 cm dentro do vão: antes coincidia com a face do vão da parede (z-fighting em todos os arcos) */
  /** parede com vãos em arco (retângulo w × h, com vãos [cx, larg, alturaDoPé, alturaDaNascença]) */
  function paredeArcos(T, w, h, vaos) {
    const s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.closePath();
    vaos.forEach(([cx, lg, y0, yn]) => { const p = new T.Path(), r = lg / 2; p.moveTo(cx - r, y0); p.lineTo(cx + r, y0); p.lineTo(cx + r, yn); p.absarc(cx, yn, r, 0, Math.PI, false); p.lineTo(cx - r, y0); s.holes.push(p); });
    return s;
  }
  function coluna(P, K, x, y, z, h, r, mats) {   /* pilar cilíndrico com base e capitel quadrados */
    const { fuste, base } = mats; P.caixa(r * 2.75, h * 0.08, r * 2.75, x, y + h * 0.04, z, base, { semArred: true }); P.caixa(r * 2.3, h * 0.03, r * 2.3, x, y + h * 0.095, z, base, { semArred: true });
    P.cil(r, r * 1.05, h * 0.78, x, y + h * 0.11 + h * 0.39, z, fuste, { seg: 20 }); P.caixa(r * 2.4, h * 0.06, r * 2.4, x, y + h * 0.92, z, base, { semArred: true }); P.caixa(r * 2.7, h * 0.05, r * 2.7, x, y + h * 0.975, z, base, { semArred: true });
  }
  function guardaCorpo(P, K, x0, z0, x1, z1, y, h, mat) {   /* guarda-corpo simples preto: corrimão, travessa e montantes */
    const L = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(z1 - z0, x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    P.caixa(L, 0.04, 0.04, cx, y + h, cz, mat, { ry: -a, semArred: true }); P.caixa(L, 0.025, 0.025, cx, y + 0.12, cz, mat, { ry: -a, semArred: true });
    const n = Math.max(2, Math.round(L / 0.12)); for (let i = 0; i <= n; i++) { const u = i / n; P.cil(0.008, 0.008, h - 0.12, x0 + (x1 - x0) * u, y + 0.12 + (h - 0.12) / 2, z0 + (z1 - z0) * u, mat, { seg: 6 }); }
  }
  function sino(P, K, x, y, z, s) {   /* sino de bronze (perfil de torno), badalo e corda */
    /* [369ª lote 8] "o sino tem a textura/faces invertidas (um contorno escuro grosso)": o perfil do torno descia por fora e subia por dentro, e o torno
       (LatheGeometry) virava as normais de fora para DENTRO — de fora via-se o avesso (escuro) com a borda clara; e o metal de 85 % ficava quase
       preto sem mapa de ambiente. Agora o perfil vai na ordem certa (de dentro para fora, subindo por fora) e o bronze é fosco/acetinado. */
    const T3 = window.THREE, br = (T3 && (sino._br || (sino._br = new T3.MeshStandardMaterial({ color: 0x9a7a45, metalness: 0.45, roughness: 0.42 })))) || K.metal(0x6b5a3a, 0.45); if (br.userData) br.userData.odCompartilhado = true;
    P.torno([[0, 0.5], [0.12, 0.5], [0.2, 0.42], [0.24, 0.25], [0.3, 0.08], [0.38, 0], [0.36, -0.02], [0.28, 0.03], [0.21, 0.2], [0.17, 0.38], [0.08, 0.46], [0, 0.46]].reverse().map(([r, yy]) => [r * s, yy * s]), x, y - 0.5 * s, z, br, { seg: 28 });
    P.cil(0.02 * s, 0.02 * s, 0.35 * s, x, y - 0.2 * s, z, K.metal(0x4a3a2a, 0.6), { seg: 8 }); P.esfera(0.05 * s, x, y - 0.4 * s, z, K.metal(0x4a3a2a, 0.6), { seg: 10, segV: 8 });
    P.caixa(0.12 * s, 0.1 * s, 0.25 * s, x, y + 0.02 * s, z, K.madeira(0x5a3a22), { semArred: true });
  }

  /** [365ª] janela de 2 folhas que ABREM (para dentro, juntas), bandeira fixa no arco e peitoril no estilo do arco. Sub no centro da parede
   *  (x, z), girado ry de modo que o +z local aponte para FORA; vão de largura lg, do peitoril y0 até a nascença do arco yn; parede de espessura th. */
  function janela365(P, K, T, x, z, ry, lg, y0, yn, th, chave, m) {
    const cx = K.pintado(0xf3efe6), caix = K.madeira(0xe9e4d8), zi = -th / 2 + 0.05;
    P.sub(x, 0, z, { ry }, (Q) => {
      Q.caixa(lg + 0.24, 0.1, th + 0.08, 0, y0 - 0.045, 0, m.verm, { semArred: true });   /* peitoril: mesma faixa do arco (0,12), saliente nos 2 lados */
      Q.caixa(lg + 0.3, 0.04, th + 0.12, 0, y0 - 0.1, 0, m.verm, { semArred: true });   /* pingadeira */
      Q.caixa(lg - 0.004, 0.05, 0.06, 0, yn - 0.025, zi, caix, { semArred: true });   /* travessa sob a bandeira */
      Q.add(new T.CircleGeometry(lg / 2 - 0.006, 18, 0, Math.PI), m.vid, 0, yn, zi, {});   /* bandeira fixa (vidro no arco) */
      [-1, 1].forEach((k) => Q.sub(k * (lg / 2 - 0.003), y0 + 0.006, zi, { parte: 'janela365', movel: { chave, tipo: 'porta', eixo: 'y', angulo: -k * 1.35, rotulos: ['abrir a janela', 'fechar a janela'] } }, (F) => {
        const fw = lg / 2 - 0.006, fh = yn - y0 - 0.06, b = 0.045; void cx;
        F.caixa(fw, b, 0.045, -k * fw / 2, b / 2, 0, caix, { semArred: true }); F.caixa(fw, b, 0.045, -k * fw / 2, fh - b / 2, 0, caix, { semArred: true });
        F.caixa(b, fh - 2 * b, 0.045, -k * b / 2, fh / 2, 0, caix, { semArred: true }); F.caixa(b, fh - 2 * b, 0.045, -k * (fw - b / 2), fh / 2, 0, caix, { semArred: true });
        F.caixa(fw - 2 * b, 0.025, 0.03, -k * fw / 2, fh / 2, 0, caix, { semArred: true });   /* travessa do meio */
        F.caixa(fw - 2 * b + 0.01, fh - 2 * b + 0.01, 0.006, -k * fw / 2, fh / 2, 0, m.vid, { semArred: true });
      }));
    });
  }
  /** [365ª] porta de 1 folha num vão em arco (passagem torre ↔ nave): sub no centro da parede, ry com +z local para o lado de quem abre */
  function porta365(P, K, x, z, lg, yn, th, chave, mad, ry) {
    P.sub(x, 0, z, { ry }, (Q) => {
      Q.add(new Q.T.CircleGeometry(lg / 2 - 0.004, 16, 0, Math.PI), mad, 0, yn, th / 2 - 0.05, {});   /* bandeira de madeira no arco */
      Q.sub(-lg / 2 + 0.004, 0.12, th / 2 - 0.05, { parte: 'porta365', movel: { chave, tipo: 'porta', eixo: 'y', angulo: -1.5, rotulos: ['abrir a porta da torre', 'fechar a porta da torre'] } }, (F) => {
        const fw = lg - 0.008, fh = yn - 0.13; F.caixa(fw, fh, 0.05, fw / 2, fh / 2, 0, mad, { semArred: true }); F.cil(0.01, 0.01, 0.1, fw - 0.07, fh * 0.48, 0.045, K.metal(0x2a2a2a, 0.4), { rx: Math.PI / 2, seg: 8 }); });
    });
  }

  /* ═════════════ PARÓQUIA ═════════════ */
  function paroquia(P, c) {
    const { K, T, W, D, H } = c, kx = W / 14, kz = D / 26, ky = H / 20, X = (v) => v * kx, Z = (v) => v * kz, Y = (v) => v * ky;
    const reb = K.pintado(0xf3efe6), verm = K.pintado(0x8a3324), tij = texTijolo(K), telha = texTelha(K), mad = K.madeira(0x6b4527), preto = K.pintado(0x151515), vid = K.vidro(0x8fb0c0, 0.5), pis = texPisoIgreja(K), forro = K.madeira(0x9a7650, 'tabua');
    const e = 0.3, hN = Y(7), x0 = X(-3), x1 = X(7), zf = Z(9), zb = Z(-12), xc = (x0 + x1) / 2, wN = x1 - x0, lN = zf - zb;
    /* piso e paredes da nave (caixas: aparecem por dentro e por fora) */
    P.caixa(wN, 0.12, lN, xc, 0.06, (zf + zb) / 2, pis, { semArred: true });
    const zcN = (zf + zb) / 2, zJan = Array.from({ length: 5 }, (_, i) => zb + lN * (0.15 + i * 0.17)), lgJ = X(0.9), y0J = Y(3.0), ynJ = Y(4.4);
    const zPassagem = zf - e - 0.42;   /* [365ª] passagem nave ↔ torre (canto da frente, sob o patamar da escada) */
    [[x0, true], [x1, false]].forEach(([xw, comPorta]) => { const vaos = zJan.map((z) => [-(z - zcN), lgJ, y0J, ynJ]); if (comPorta) vaos.push([-(zPassagem - zcN), 0.76, 0.02, 2.05]);
      P.extrudar(paredeArcos(T, lN, hN, vaos), e, xw + (comPorta ? e / 2 : -e / 2), 0, zcN, reb, { ry: Math.PI / 2 }); });
    [x0 - 0.01, x1 + 0.01].forEach((x) => P.caixa(0.02, 0.6, lN, x, 0.3, (zf + zb) / 2, verm, { semArred: true }));   /* barrado vermelho */
    /* janelas em arco das laterais */
    zJan.forEach((z, i) => [x0, x1].forEach((x) => { const s = x < xc ? -1 : 1; P.extrudar(arcoVolta(T, lgJ / 2, 0.12), e + 0.02, x - s * e / 2, ynJ, z, verm, { ry: Math.PI / 2 }); janela365(P, K, T, x - s * e / 2, z, s < 0 ? -Math.PI / 2 : Math.PI / 2, lgJ, y0J, ynJ, e, 'jan365:' + (s < 0 ? 'e' : 'd') + i, { verm, vid }); }));
    porta365(P, K, x0 + e / 2, zPassagem, 0.76, 2.05, e, 'passagem365', mad, Math.PI / 2);
    /* fachada: parede com a porta e o frontão com o óculo */
    const fac = new T.Shape(); fac.moveTo(-wN / 2, 0); fac.lineTo(wN / 2, 0); fac.lineTo(wN / 2, hN); fac.lineTo(0, hN + Y(3)); fac.lineTo(-wN / 2, hN); fac.closePath();
    const porta = new T.Path(); porta.moveTo(-X(1.1), 0.12); porta.lineTo(X(1.1), 0.12); porta.lineTo(X(1.1), Y(3.1)); porta.lineTo(-X(1.1), Y(3.1)); porta.closePath(); fac.holes.push(porta);
    const oc = new T.Path(); oc.absarc(0, Y(7.6), Y(1.25), 0, TAU, true); fac.holes.push(oc);
    P.extrudar(fac, e, xc, 0, zf - e / 2, reb, {});
    P.extrudar((() => { const s = new T.Shape(); s.absarc(0, 0, Y(1.6), 0, TAU, false); const h = new T.Path(); h.absarc(0, 0, Y(1.25), 0, TAU, true); s.holes.push(h); return s; })(), 0.12, xc, Y(7.6), zf + 0.06, verm, {});
    P.cil(Y(1.25), Y(1.25), 0.02, xc, Y(7.6), zf - e / 2, vid, { rx: Math.PI / 2, seg: 32 }); for (let i = 0; i < 4; i++) P.caixa(Y(2.5), 0.05, 0.05, xc, Y(7.6), zf - e / 2, preto, { rz: i * Math.PI / 4, semArred: true });
    [-1, 1].forEach((k) => P.sub(xc + k * X(1.1) - k * 0.005, 0.12, zf - e / 2 - e / 2 + 0.06, { parte: 'porta365', movel: { chave: 'portaEntrada365', tipo: 'porta', eixo: 'y', angulo: -k * 1.45, rotulos: ['abrir a porta da igreja', 'fechar a porta da igreja'] } }, (Q) => {   /* [365ª] porta de 2 folhas que abre (para dentro) */
      const lw = X(1.1) - 0.012, lh = Y(3.1) - 0.13; Q.caixa(lw, lh, 0.07, -k * lw / 2, lh / 2, 0, mad, { semArred: true }); [0.3, 0.7].forEach((f) => Q.caixa(lw * 0.78, lh * 0.32, 0.012, -k * lw / 2, lh * f, 0.04, K.madeira(0x5a3a20), { semArred: true }));
      Q.cil(0.012, 0.012, 0.14, -k * (lw - 0.08), lh * 0.48, 0.07, K.metal(0x2a2a2a, 0.4), { seg: 8 }); }));
    P.caixa(0.12, Y(1.2), 0.12, xc, hN + Y(3.6), zf - e / 2, reb, { semArred: true }); P.caixa(Y(0.7), 0.12, 0.12, xc, hN + Y(3.75), zf - e / 2, reb, { semArred: true });   /* cruz */
    /* parede do fundo + abside semicircular com meia-cúpula */
    const fun = new T.Shape(); fun.moveTo(-wN / 2, 0); fun.lineTo(wN / 2, 0); fun.lineTo(wN / 2, hN); fun.lineTo(0, hN + Y(3)); fun.lineTo(-wN / 2, hN); fun.closePath(); const ab = new T.Path(), rA = X(3); ab.moveTo(-rA, 0.12); ab.lineTo(rA, 0.12); ab.lineTo(rA, Y(4.5)); ab.absarc(0, Y(4.5), rA, 0, Math.PI, false); ab.closePath(); fun.holes.push(ab);
    P.extrudar(fun, e, xc, 0, zb + e / 2, reb, {});
    P.extrudar(arcoVolta(T, rA, 0.25), e + 0.04, xc, Y(4.5), zb + e / 2, tij, {});
    { const sm = reb.clone(); sm.side = T.DoubleSide; P.add(new T.CylinderGeometry(rA + e, rA + e, Y(4.5), 28, 1, true, Math.PI / 2, Math.PI), sm, xc, Y(2.25), zb, {}); P.add(new T.CylinderGeometry(rA, rA, Y(4.5), 28, 1, true, Math.PI / 2, Math.PI), sm, xc, Y(2.25), zb, {}); P.add(new T.SphereGeometry(rA + e * 0.5, 24, 10, Math.PI, Math.PI, 0, Math.PI / 2), sm, xc, Y(4.5), zb, {}); }
    /* presbitério elevado (3 degraus, borda escura), altar, ambão, cruz e medalhão */
    const zP0 = zb - rA, zP1 = zb + Z(4.5);
    for (let i = 0; i < 3; i++) P.caixa(wN - 2 * e, 0.15, zP1 - zP0 + (2 - i) * 0.3, xc, 0.12 + 0.075 + i * 0.15, (zP0 + zP1 + (2 - i) * 0.3) / 2, i === 2 ? K.pintado(0xece6da) : K.pintado(0x2a2624), { semArred: true });
    const yP = 0.12 + 0.45; P.caixa(X(2.1), 0.95, 0.85, xc, yP + 0.475, zb + Z(1.6), mad, { semArred: true }); P.caixa(X(2.3), 0.06, 1.0, xc, yP + 0.98, zb + Z(1.6), mad, { semArred: true }); P.caixa(0.4, 0.4, 0.02, xc, yP + 0.5, zb + Z(1.6) + 0.43, K.pintado(0xa01818), { semArred: true }); P.caixa(X(2.0), 0.01, 0.8, xc, yP + 1.015, zb + Z(1.6), K.tecido(0xf2f0ea), { semArred: true });
    P.cil(0.2, 0.25, 1.1, xc - X(2.6), yP + 0.55, zb + Z(3.4), mad, { seg: 8 }); P.caixa(0.6, 0.05, 0.45, xc - X(2.6), yP + 1.12, zb + Z(3.4), mad, { rx: -0.3, semArred: true });   /* ambão (púlpito) */
    P.caixa(0.08, 1.6, 0.08, xc, Y(3.4), zb - rA + 0.05, mad, { semArred: true }); P.caixa(0.9, 0.08, 0.08, xc, Y(3.8), zb - rA + 0.05, mad, { semArred: true });
    P.add(new T.CircleGeometry(1, 28).scale(Y(0.9), Y(1.4), 1), K.textura('medalhao362h', (g, w, h) => { g.fillStyle = '#c9a85a'; g.fillRect(0, 0, w, h); const cs = ['#2f6f73', '#9b2d2d', '#d9b14a', '#4a6aa8', '#2f2f2f']; for (let i = 0; i < 160; i++) { g.fillStyle = cs[i % 5]; g.fillRect((i * 37) % w, (i * 53) % h, 10, 10); } }, 64, 96), xc, Y(6.2), zb - rA + 0.08, {});
    for (let i = 0; i < 3; i++) P.caixa(0.5, 0.95, 0.5, xc + (i - 1) * 0.8, yP + 0.47, zb - rA * 0.55, K.tecido(0x8b1d24), { semArred: true });
    /* arcadas internas: colunas cilíndricas com base/capitel quadrados e arcos de tijolo aparente */
    const xa = [x0 + X(1.5), x1 - X(1.5)], nA = 5, zA0 = zP1 + Z(1), zA1 = zf - Z(2.5), passo = (zA1 - zA0) / nA, hc = Y(3.4), rc = X(0.22);
    xa.forEach((x) => { for (let i = 0; i <= nA; i++) coluna(P, K, x, 0.12, zA0 + passo * i, hc, rc, { fuste: reb, base: reb });
      const s = paredeArcos(T, zA1 - zA0 + rc * 3, Y(5.6), Array.from({ length: nA }, (_, i) => [-(zA1 - zA0) / 2 + passo * (i + 0.5), passo - rc * 2.6, 0.02, hc])); P.extrudar(s, 0.35, x, 0.12, (zA0 + zA1) / 2, reb, { ry: Math.PI / 2 });
      for (let i = 0; i < nA; i++) P.extrudar(arcoVolta(T, (passo - rc * 2.6) / 2, 0.22), 0.37, x, 0.12 + hc, zA0 + passo * (i + 0.5), tij, { ry: Math.PI / 2 }); });
    /* bancos (2 colunas) */
    for (let r = 0; r < 9; r++) [-1, 1].forEach((k) => { const bx = xc + k * X(1.9), bz = zA0 + 1.2 + r * 0.95, bw = X(2.6); P.caixa(bw, 0.05, 0.38, bx, 0.12 + 0.45, bz, mad, { semArred: true }); P.caixa(bw, 0.45, 0.04, bx, 0.12 + 0.75, bz - 0.2, mad, { rx: 0.1, semArred: true }); [-1, 1].forEach((q) => P.caixa(0.05, 0.85, 0.45, bx + q * bw / 2, 0.12 + 0.425, bz - 0.02, mad, { semArred: true })); P.caixa(bw, 0.03, 0.12, bx, 0.12 + 0.2, bz + 0.25, mad, { semArred: true }); });
    /* telhado: telha cerâmica nas 2 águas (forro de madeira por baixo) */
    const inc = Math.atan2(Y(3), wN / 2), Lr = Math.hypot(Y(3), wN / 2) + 0.5;
    [-1, 1].forEach((k) => { const cx = xc + k * wN / 4, cy = hN + Y(1.5); P.caixa(Lr, 0.12, lN + 0.6, cx, cy + 0.12, (zf + zb) / 2, telha, { rz: -k * inc, semArred: true }); P.caixa(Lr - 0.4, 0.03, lN - 0.4, cx, cy - 0.02, (zf + zb) / 2, forro, { rz: -k * inc, semArred: true }); });
    P.cil(0.12, 0.12, lN + 0.6, xc, hN + Y(3) + 0.2, (zf + zb) / 2, telha, { rx: Math.PI / 2, seg: 10 });   /* cumeeira */
    /* alpendre de 3 arcos com pilares e azulejos */
    const zp = zf + Z(2.4), wp = X(8), hp = Y(4.4), xp = xc;
    P.extrudar(paredeArcos(T, wp, hp, [[-wp / 3, X(2.1), 0.02, Y(2.9)], [0, X(2.2), 0.02, Y(3.0)], [wp / 3, X(2.1), 0.02, Y(2.9)]]), 0.35, xp, 0, zp, reb, {});
    [[-wp / 3, X(2.1), Y(2.9)], [0, X(2.2), Y(3.0)], [wp / 3, X(2.1), Y(2.9)]].forEach(([cx, lg, yn]) => P.extrudar(arcoVolta(T, lg / 2, 0.25), 0.4, xp + cx, yn, zp, verm, {}));
    [-1, 1].forEach((k) => { P.caixa(X(1.6), Y(2.6), 0.04, xp + k * wp / 3, Y(1.55), zf + 0.03, texAzulejo(K), { semArred: true }); guardaCorpo(P, K, xp + k * wp / 3 - X(0.9), zp, xp + k * wp / 3 + X(0.9), zp, 0.15, 1.0, preto); });
    P.caixa(wp, 0.25, zp - zf + 0.2, xp, hp + 0.12, (zp + zf) / 2, reb, { semArred: true }); P.caixa(wp, 0.15, zp - zf, xp, 0.075, (zp + zf) / 2, K.pintado(0x9a9286), { semArred: true });
    P.caixa(wp + 0.02, 0.5, 0.37, xp, 0.25, zp, verm, { semArred: true });
    /* TORRE (quina da frente, à esquerda): andares com janelas em arco, campanário com colunas e arcos, guarda-corpo, sino e escada interna */
    const tx0 = X(-7), tx1 = X(-3), tz0 = Z(5), tz1 = zf, tw = tx1 - tx0, td = tz1 - tz0, tcx = (tx0 + tx1) / 2, tcz = (tz0 + tz1) / 2, hT = Y(14.2), hS = Y(3.4);
    /* [365ª] paredes da torre com VÃOS de verdade: janelas (frente e lado de fora) que abrem e a passagem para a nave (parede de dentro).
       Pedido: "as janelas mais em baixo na torre ficam mais embaixo" — as janelas sobem (5,0 / 8,2 / 11,4 m) e ficam acima dos lances. */
    const yJT = [Y(5.0), Y(8.2), Y(11.4)], lgT = X(0.64), hJ = Y(1.0);
    P.extrudar(paredeArcos(T, tw, hT, yJT.map((y) => [0, lgT, y - hJ / 2, y + hJ / 2])), e, tcx, 0, tz1 - e / 2, reb, {});   /* frente */
    P.caixa(tw, hT, e, tcx, hT / 2, tz0 + e / 2, reb, { semArred: true });   /* fundo */
    P.extrudar(paredeArcos(T, td - 2 * e, hT, yJT.map((y) => [0, lgT, y - hJ / 2, y + hJ / 2])), e, tx0 + e / 2, 0, tcz, reb, { ry: Math.PI / 2 });   /* lado de fora */
    P.extrudar(paredeArcos(T, td - 2 * e, hT, [[-(zPassagem - tcz), 0.76, 0.02, 2.05]]), e, tx1 - e / 2, 0, tcz, reb, { ry: Math.PI / 2 });   /* lado da nave, com a passagem */
    P.caixa(tw - 2 * e - 0.004, 0.12, td - 2 * e - 0.004, tcx, 0.06, tcz, pis, { semArred: true });   /* piso térreo da torre */
    P.caixa(tw + 0.02, 0.6, td + 0.02, tcx, 0.3, tcz, verm, { semArred: true });
    yJT.forEach((y, i) => { P.extrudar(arcoVolta(T, lgT / 2, 0.1), e + 0.06, tcx, y + hJ / 2, tz1 - e / 2, verm, {}); janela365(P, K, T, tcx, tz1 - e / 2, 0, lgT, y - hJ / 2, y + hJ / 2, e, 'janT365:f' + i, { verm, vid });
      P.extrudar(arcoVolta(T, lgT / 2, 0.1), e + 0.06, tx0 + e / 2, y + hJ / 2, tcz, verm, { ry: Math.PI / 2 }); janela365(P, K, T, tx0 + e / 2, tcz, -Math.PI / 2, lgT, y - hJ / 2, y + hJ / 2, e, 'janT365:l' + i, { verm, vid }); });
    const yS = hT + 0.25, cq = X(0.42);
    /* ── escada interna: lances encostados nas 4 paredes, PATAMAR em cada canto, longarinas e pilares de madeira, corrimão do lado do vão ── */
    const ix0 = tx0 + e, ix1 = tx1 - e, iz0 = tz0 + e, iz1 = tz1 - e, larg = 0.8, espT = 0.05, madE = K.madeira(0x5b3a1e), madC = K.madeira(0x7a5230);
    const Ec = [[ix1, iz0], [ix1, iz1], [ix0, iz1], [ix0, iz0]], Ic = [[ix1 - larg, iz0 + larg], [ix1 - larg, iz1 - larg], [ix0 + larg, iz1 - larg], [ix0 + larg, iz0 + larg]];   /* canto no FIM de cada lado (lado 0 = fundo, 1 = nave, 2 = frente, 3 = fora) */
    const compL = (w) => (w % 2 ? (iz1 - iz0) : (ix1 - ix0)) - 2 * larg, nDe = (w) => Math.max(2, Math.round(compL(w) / 0.29));
    const Ht = yS - 0.12; let nLados = 1, melhor = 1e9; for (let m = 1; m < 40; m++) { let k = 0; for (let s2 = 0; s2 < m; s2++) k += nDe(s2 % 4) + 1; const r0 = Ht / k; if (Math.abs(r0 - 0.185) < melhor) { melhor = Math.abs(r0 - 0.185); nLados = m; } }
    let nEsp = 0; for (let s2 = 0; s2 < nLados; s2++) nEsp += nDe(s2 % 4) + 1; const esp = Ht / nEsp;
    /* ponto (u ao longo da parede, v = distância da parede) do lado w → mundo */
    const pt = (w, u, v) => w === 0 ? [ix0 + larg + u, iz0 + v] : w === 1 ? [ix1 - v, iz0 + larg + u] : w === 2 ? [ix1 - larg - u, iz1 - v] : [ix0 + v, iz1 - larg - u];
    const ultimoPatamar = {}; let k = 0;
    for (let s2 = 0; s2 < nLados; s2++) {
      const w = s2 % 4, n = nDe(w), L = compL(w), pis0 = L / n, y0 = 0.12 + k * esp;
      for (let i = 1; i <= n; i++) { const yy = y0 + i * esp, [cx, cz] = pt(w, (i - 0.5) * pis0, larg / 2), al = w % 2 === 0; P.caixa(al ? pis0 + 0.012 : larg - 0.006, espT, al ? larg - 0.006 : pis0 + 0.012, cx, yy - espT / 2, cz, madC, { semArred: true }); }
      /* longarinas (do lado da parede e do vão), inclinadas sob os degraus */
      const run = L, rise = n * esp, ang = Math.atan2(rise, run), Lg = Math.hypot(run, rise) + 0.1, ym = y0 + rise / 2 + esp / 2 - espT - 0.11 - (0.1 / Math.cos(ang) - 0.1) - esp / 2;   /* [369ª lote 8] "subir e descer as escadas não deve travar": a quina de cima da longarina passava ~5 cm acima do fundo de cada degrau e o personagem tropeçava; agora ela fica toda sob os degraus */
      [0.045, larg - 0.045].forEach((v) => { const [cx, cz] = pt(w, L / 2, v), al = w % 2 === 0, sg = (w === 0 || w === 1) ? 1 : -1;
        P.caixa(al ? Lg : 0.06, 0.2, al ? 0.06 : Lg, cx, ym, cz, madE, al ? { rz: sg * ang, semArred: true } : { rx: -sg * ang, semArred: true }); });
      k += n + 1; const yP = 0.12 + k * esp, [ex, ez] = Ec[w], sx = ex > tcx ? -1 : 1, sz = ez > tcz ? -1 : 1;
      P.caixa(larg - 0.006, espT, larg - 0.006, ex + sx * larg / 2, yP - espT / 2, ez + sz * larg / 2, madC, { semArred: true });   /* patamar do canto */
      [0.2, larg - 0.2].forEach((f) => P.caixa(0.08, 0.12, larg - 0.01, ex + sx * f, yP - espT - 0.06, ez + sz * larg / 2, madE, { semArred: true }));   /* vigotas do patamar, chumbadas na parede */
      /* corrimão do lado do vão (sobe junto com o lance) */
      const [a0x, a0z] = Ic[(w + 3) % 4], [a1x, a1z] = Ic[w]; P.tubo([[a0x, y0 + 0.95, a0z], [a1x, yP - esp + 0.95, a1z]], 0.025, madE, { seg: 8 });
      ultimoPatamar[w] = yP;
    }
    /* pilares nos cantos de dentro (sustentam patamares e corrimão), do piso até o último patamar daquele canto (ou até a laje) */
    Ic.forEach(([x, z], w) => { if (ultimoPatamar[w] == null) return; const sx = x > tcx ? 1 : -1, sz = z > tcz ? 1 : -1, top = Math.min(hT - 0.005, ultimoPatamar[w] + 1.0); P.caixa(0.1, top - 0.12, 0.1, x - sx * 0.05, 0.12 + (top - 0.12) / 2, z - sz * 0.05, madE, { semArred: true }); });   /* [369ª lote 8] o pilar ficava DENTRO da faixa da escada, na curva do patamar (o personagem enroscava); agora fica do lado do vão */
    /* ── laje do campanário com a ABERTURA da escada (os 2 últimos lados) e o furo da corda do sino ── */
    const wB = (nLados - 1) % 4, wA = (nLados + 2) % 4, corda = [tcx, tcz + 0.5];
    const ox0 = tcx - (tw + 0.3) / 2, ox1 = tcx + (tw + 0.3) / 2, oz0 = tcz - (td + 0.3) / 2, oz1 = tcz + (td + 0.3) / 2;
    const banda = (w) => w === 0 ? [ix0, ix1, iz0, iz0 + larg] : w === 1 ? [ix1 - larg, ix1, iz0, iz1] : w === 2 ? [ix0, ix1, iz1 - larg, iz1] : [ix0, ix0 + larg, iz0, iz1];
    const furos = [banda(wA), banda(wB), [corda[0] - 0.12, corda[0] + 0.12, corda[1] - 0.12, corda[1] + 0.12]];
    const xs = [...new Set([ox0, ox1, ...furos.flatMap((f) => [f[0], f[1]])])].sort((a, b) => a - b), zs = [...new Set([oz0, oz1, ...furos.flatMap((f) => [f[2], f[3]])])].sort((a, b) => a - b);
    for (let a = 0; a < xs.length - 1; a++) { let b0 = -1; for (let b = 0; b <= zs.length - 1; b++) {   /* células da grade fora dos furos, juntando as vizinhas em z */
      const ok = b < zs.length - 1 && !furos.some((f) => (xs[a] + xs[a + 1]) / 2 > f[0] && (xs[a] + xs[a + 1]) / 2 < f[1] && (zs[b] + zs[b + 1]) / 2 > f[2] && (zs[b] + zs[b + 1]) / 2 < f[3]);
      if (ok && b0 < 0) b0 = b; if (!ok && b0 >= 0) { P.caixa(xs[a + 1] - xs[a], 0.25, zs[b] - zs[b0], (xs[a] + xs[a + 1]) / 2, hT + 0.125, (zs[b0] + zs[b]) / 2, reb, { semArred: true }); b0 = -1; } } }
    /* guarda-corpo em volta da abertura (menos na saída da escada, que é a borda do último patamar com o piso) */
    { const [pAx, pAz] = Ic[(wA + 3) % 4], [pBx, pBz] = Ic[wA], [pCx, pCz] = Ic[wB]; guardaCorpo(P, K, pAx, pAz, pBx, pBz, yS, 1.0, preto); guardaCorpo(P, K, pBx, pBz, pCx, pCz, yS, 1.0, preto);
      const wq = (wA + 3) % 4, [qx, qz] = Ic[wq], pw = wq % 2 === 0 ? [qx, wq === 0 ? iz0 : iz1] : [wq === 1 ? ix1 : ix0, qz]; guardaCorpo(P, K, qx, qz, pw[0], pw[1], yS, 1.0, preto); }
    [[tx0, tz0], [tx1, tz0], [tx0, tz1], [tx1, tz1]].forEach(([x, z]) => P.caixa(cq, hS, cq, x + (x < tcx ? cq / 2 : -cq / 2), yS + hS / 2, z + (z < tcz ? cq / 2 : -cq / 2), reb, { semArred: true }));
    [['x', tz1 - cq / 2], ['x', tz0 + cq / 2], ['z', tx0 + cq / 2], ['z', tx1 - cq / 2]].forEach(([eixo, f]) => {
      const L = (eixo === 'x' ? tw : td) - 2 * cq, nV = 3, vl = (L - 2 * X(0.24)) / nV, alt = hS * 0.62; void vl;
      for (let i = 1; i < nV; i++) { const u = -L / 2 + i * (L / nV); if (eixo === 'x') P.cil(X(0.12), X(0.12), alt, tcx + u, yS + alt / 2, f, reb, { seg: 14 }); else P.cil(X(0.12), X(0.12), alt, f, yS + alt / 2, tcz + u, reb, { seg: 14 }); }
      const s = paredeArcos(T, L, hS, Array.from({ length: nV }, (_, i) => [-L / 2 + (i + 0.5) * (L / nV), L / nV - X(0.24), 0.02, alt]));
      if (eixo === 'x') P.extrudar(s, cq, tcx, yS, f, reb, {}); else P.extrudar(s, cq, f, yS, tcz, reb, { ry: Math.PI / 2 });
      for (let i = 0; i < nV; i++) { const u = -L / 2 + (i + 0.5) * (L / nV), r = (L / nV - X(0.24)) / 2; if (eixo === 'x') P.extrudar(arcoVolta(T, r, 0.08), cq + 0.03, tcx + u, yS + alt, f, verm, {}); else P.extrudar(arcoVolta(T, r, 0.08), cq + 0.03, f, yS + alt, tcz + u, verm, { ry: Math.PI / 2 }); }
      if (eixo === 'x') guardaCorpo(P, K, tx0 + cq, f, tx1 - cq, f, yS, 1.0, preto); else guardaCorpo(P, K, f, tz0 + cq, f, tz1 - cq, yS, 1.0, preto);
    });
    P.caixa(tw + 0.4, 0.35, td + 0.4, tcx, yS + hS + 0.175, tcz, reb, { semArred: true }); P.caixa(tw - 0.2, 0.5, td - 0.2, tcx, yS + hS + 0.6, tcz, reb, { semArred: true });
    P.caixa(0.1, Y(1.0), 0.1, tcx, yS + hS + 1.3, tcz, preto, { semArred: true }); P.caixa(Y(0.5), 0.1, 0.1, tcx, yS + hS + 1.5, tcz, preto, { semArred: true });
    /* [365ª] sino que TOCA: viga de madeira, mancais, sino com cabeçote e alavanca (sub 'sino365', balança no eixo x) e a corda (sub 'corda365')
       que desce pelo furo da laje até 1 m do piso da torre — E na corda ou no sino toca (js/objetos/paroquia-365.js) */
    const yEixo = yS + hS - 0.72, sS = Y(1.6);
    [-1, 1].forEach((k2) => { P.caixa(0.18, 0.18, td - 0.5, tcx + k2 * 0.5 * sS, yEixo - 0.17, tcz, mad, { semArred: true });   /* 2 vigas, uma de cada lado do sino (ele balança entre elas) */
      P.caixa(0.1, 0.22, 0.12, tcx + k2 * 0.5 * sS, yEixo + 0.03, tcz, K.metal(0x3a3a3a, 0.5), { semArred: true }); });   /* mancais */
    P.sub(tcx, yEixo, tcz, { parte: 'sino365' }, (Q) => { sino(Q, K, 0, 0, 0, sS); Q.cil(0.025, 0.025, sS * 1.1, 0, 0.02 * sS, 0, K.metal(0x2a2a2a, 0.4), { rz: Math.PI / 2, seg: 10 });   /* eixo */
      Q.caixa(0.06, 0.06, 0.5, 0, 0.06 * sS, 0.25, mad, { semArred: true }); Q.esfera(0.035, 0, 0.06 * sS, 0.5, K.metal(0x3a3a3a, 0.5), { seg: 10, segV: 8 }); });   /* alavanca da corda */
    P.sub(corda[0], 1.0, corda[1], { parte: 'corda365' }, (Q) => { const yt = yEixo + 0.06 * sS - 1.0; Q.cil(0.014, 0.014, yt, 0, yt / 2, 0, K.tecido(0xc8b48a), { seg: 8 }); Q.cil(0.03, 0.03, 0.35, 0, 0.6, 0, K.tecido(0xa8322a), { seg: 10 }); });   /* corda + pega de lã */
  }

  /* ═════════════ PISO MODULAR ELEVADO ═════════════ */
  const MOD = 0.6;
  function pmCfg(o) { return Object.assign({ estrutura: true, removidos: [], tipos: {}, recortes: [], esp: 0.03, padrao: 'auto' }, (o && o.pm362) || {}); }
  function celulas(W, D, rec) {   /* módulos (com os cortados nas bordas e em volta dos recortes) */
    const out = [], ni = Math.ceil(W / MOD - 1e-6), nj = Math.ceil(D / MOD - 1e-6);
    for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
      const x0 = -W / 2 + i * MOD, z0 = -D / 2 + j * MOD, x1 = Math.min(W / 2, x0 + MOD), z1 = Math.min(D / 2, z0 + MOD); let pecas = [[x0, x1, z0, z1]];
      rec.forEach(([rx, rz, rw, rd]) => { const a0 = rx - rw / 2, a1 = rx + rw / 2, b0 = rz - rd / 2, b1 = rz + rd / 2; const nv = []; pecas.forEach(([p0, p1, q0, q1]) => { if (a1 <= p0 || a0 >= p1 || b1 <= q0 || b0 >= q1) { nv.push([p0, p1, q0, q1]); return; }
        if (a0 > p0) nv.push([p0, a0, q0, q1]); if (a1 < p1) nv.push([a1, p1, q0, q1]); const m0 = Math.max(p0, a0), m1 = Math.min(p1, a1); if (b0 > q0) nv.push([m0, m1, q0, b0]); if (b1 < q1) nv.push([m0, m1, b1, q1]); }); pecas = nv.filter(([p0, p1, q0, q1]) => p1 - p0 > 0.02 && q1 - q0 > 0.02); });
      pecas.forEach((p) => out.push({ i, j, k: i + ',' + j, r: p, cortado: Math.abs(p[1] - p[0] - MOD) > 0.002 || Math.abs(p[3] - p[2] - MOD) > 0.002 }));
    }
    return out;
  }
  const tipoPad = (i, j) => ((i + 2 * j) % 7 === 3 ? 'perf' : (i * 3 + j) % 11 === 5 ? 'abert' : 'lisa');
  const PM364 = () => window.PisoModulos364;
  /** [364ª G] altura de flutuação (acima do topo do piso): configurável, até 3 m e até o teto do andar (pé-direito do mapa − elevação) */
  function altFlut(o, s, hT, esp) { const m = (window.View3D && View3D._map) || (window.MapView && MapView._map) || {}, pd = +m.alturaPiso || 2.8, livre = pd - (+(o && o.elevacao) || 0) - hT - esp - 0.02; return Math.max(0.05, Math.min(3, livre, Number.isFinite(+s.altFlut364) ? +s.altFlut364 : 1.2)); }
  const tipoCel = (s, cel) => cel.cortado ? 'lisa' : (s.tipos[cel.k] || (s.padrao === 'auto' || !s.padrao ? tipoPad(cel.i, cel.j) : s.padrao));
  function pisoModular(P, c) {
    const { K, T, W, D, H } = c, s = pmCfg(c.obj), esp = s.esp, hT = Math.max(0.08, H), galv = K.metal(0xb4b9bf, 0.45), rem = new Set(s.removidos || []), rec = (s.recortes || []).filter((r) => Array.isArray(r) && r.length === 4);
    const lisa = K.textura('pmLisa362', (g, w, h) => { g.fillStyle = '#d9dad6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 600; i++) { g.fillStyle = 'rgba(0,0,0,' + (Math.random() * 0.05) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.strokeStyle = '#8a8c88'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4); }, 128, 128, { roughness: 0.6 });
    const perf = K.textura('pmPerf362', (g, w, h) => { g.fillStyle = '#c9cbc7'; g.fillRect(0, 0, w, h); g.fillStyle = '#26282a'; for (let y = 10; y < h - 6; y += 8) for (let x = 10; x < w - 6; x += 8) { g.beginPath(); g.arc(x, y, 2.6, 0, TAU); g.fill(); } g.strokeStyle = '#8a8c88'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4); }, 128, 128, { roughness: 0.55, metalness: 0.3 });
    const corte = K.pintado(0x9a9c98), escuro = K.plastico(0x1a1a1a, 0.8), uv = (g, w, d) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * (w / MOD), a.getY(i) * (d / MOD)); return g; };
    /* pedestais nos nós da grade (menos dentro dos recortes) */
    const ni = Math.ceil(W / MOD - 1e-6), nj = Math.ceil(D / MOD - 1e-6), dentroRec = (x, z) => rec.some(([rx, rz, rw, rd]) => Math.abs(x - rx) < rw / 2 - 0.01 && Math.abs(z - rz) < rd / 2 - 0.01);
    for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) { const x = Math.min(W / 2, -W / 2 + i * MOD), z = Math.min(D / 2, -D / 2 + j * MOD); if (dentroRec(x, z)) continue;
      P.caixa(0.1, 0.004, 0.1, x, 0.002, z, galv, { semArred: true }); P.cil(0.011, 0.011, hT - esp - 0.03, x, (hT - esp - 0.03) / 2 + 0.004, z, galv, { seg: 8 }); P.cil(0.018, 0.018, 0.02, x, hT * 0.55, z, galv, { seg: 6 });   /* base, haste rosqueada e porca */
      P.caixa(0.09, 0.006, 0.09, x, hT - esp - 0.009, z, galv, { semArred: true }); P.caixa(0.06, 0.004, 0.06, x, hT - esp - 0.004, z, escuro, { semArred: true }); }   /* cabeça + junta */
    if (s.estrutura !== false) { for (let j = 0; j <= nj; j++) { const z = Math.min(D / 2, -D / 2 + j * MOD); P.caixa(W, 0.03, 0.02, 0, hT - esp - 0.027, z, galv, { semArred: true }); } for (let i = 0; i <= ni; i++) { const x = Math.min(W / 2, -W / 2 + i * MOD); P.caixa(0.02, 0.03, D, x, hT - esp - 0.027, 0, galv, { semArred: true }); } }   /* longarinas */
    celulas(W, D, rec).forEach((cel) => { if (rem.has(cel.k)) return; const [x0, x1, z0, z1] = cel.r, w = x1 - x0 - 0.002, d = z1 - z0 - 0.002, tp = cel.cortado ? 'lisa' : (s.tipos[cel.k] || (s.padrao === 'auto' || !s.padrao ? tipoPad(cel.i, cel.j) : s.padrao));
      if (PM364() && !cel.cortado) PM364().desenhar(P, K, T, tp, (x0 + x1) / 2, hT - esp / 2, (z0 + z1) / 2, w, d, esp);   /* [364ª G] todos os tipos de módulo */
      else { const g = uv(new T.BoxGeometry(w, esp, d), w, d); P.add(g, tp === 'perf' ? perf : lisa, (x0 + x1) / 2, hT - esp / 2, (z0 + z1) / 2, {}); }
      if (cel.cortado) P.caixa(w, esp * 0.9, 0.003, (x0 + x1) / 2, hT - esp / 2, z1 - 0.003, corte, { semArred: true });
      if (tp === 'abert' && !PM364()) { P.caixa(0.13, 0.002, 0.035, (x0 + x1) / 2, hT + 0.0005, z0 + 0.06, escuro, { semArred: true }); P.caixa(0.1, 0.002, 0.012, (x0 + x1) / 2, hT + 0.0008, z0 + 0.06, K.plastico(0x050505), { semArred: true }); } });
    /* [363ª, lote J] limitação da 362ª: "os módulos retirados do piso modular não aparecem largados ao lado" — cada módulo retirado fica
       deitado no chão da sala, do lado de fora do piso, na borda mais perta do buraco de onde saiu (empilhados quando caem no mesmo lugar),
       com a mesma face (lisa, perfurada ou com abertura) e um leve giro, como quem tira com a ventosa e larga ao lado. */
    /* [364ª, lote G] "Ao apontar para o objeto e selecionar a opção 2 ('retirar o módulo (ventosa)'), o módulo não deve desaparecer. Deve ter
       uma opção para que os módulos vão para o lado ou subam e fiquem flutuando (até 3 m ou o teto do lugar). A altura de flutuação deve ser
       configurável." → s.destino364: 'lado' (deitado em cima do módulo vizinho, empilhando), 'flutuar' (acima do próprio vão, na altura
       s.altFlut364, limitada a 3 m e ao teto do andar) ou 'chao' (como na 363ª: no chão, fora da borda do piso). Os módulos que foram para a
       MÃO (E "fica na mão") não ficam aqui: s.parados364 lista os que estão largados/flutuando (mapas antigos: todos os retirados). */
    const parados = Array.isArray(s.parados364) ? new Set(s.parados364) : rem, destino = s.destino364 || 'lado', altF = altFlut(c.obj, s, hT, esp);
    const pilhas = {}, todas = celulas(W, D, rec), porK = {}; todas.forEach((q) => { porK[q.k] = q; });
    todas.forEach((cel) => { if (!rem.has(cel.k) || !parados.has(cel.k)) return; const [x0, x1, z0, z1] = cel.r, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0 - 0.002, d = z1 - z0 - 0.002;
      const tp = cel.cortado ? 'lisa' : (s.tipos[cel.k] || (s.padrao === 'auto' || !s.padrao ? tipoPad(cel.i, cel.j) : s.padrao)), tag = { parte: 'pm364:' + cel.k };
      const desenhaEm = (Q, ry) => { if (PM364()) PM364().desenhar(Q, K, T, tp, 0, 0, 0, w, d, esp, { ry }); else Q.add(uv(new T.BoxGeometry(w, esp, d), w, d), tp === 'perf' ? perf : lisa, 0, 0, 0, { ry }); };
      if (destino === 'flutuar') { P.sub(cx, hT + altF + esp / 2, cz, tag, (Q) => desenhaEm(Q, 0)); return; }
      if (destino === 'lado') {
        const viz = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([di, dj]) => porK[(cel.i + di) + ',' + (cel.j + dj)]).find((q) => q && !rem.has(q.k));
        if (viz) { const vx = (viz.r[0] + viz.r[1]) / 2, vz = (viz.r[2] + viz.r[3]) / 2, n = pilhas[viz.k] = (pilhas[viz.k] || 0) + 1;
          P.sub(vx + (cx - vx) * 0.12 + (n - 1) * 0.012, hT + esp / 2 + 0.001 + (n - 1) * (esp + 0.002) + 0.0015, vz + (cz - vz) * 0.12 - (n - 1) * 0.01, Object.assign({ ry: 0.06 * ((n % 3) - 1) + 0.04 }, tag), (Q) => desenhaEm(Q, 0)); return; }
      }
      const dist = [[W / 2 - x1, 'x+'], [x0 + W / 2, 'x-'], [D / 2 - z1, 'z+'], [z0 + D / 2, 'z-']].sort((a, b) => a[0] - b[0])[0][1];
      const px = dist === 'x+' ? W / 2 + MOD * 0.56 : dist === 'x-' ? -W / 2 - MOD * 0.56 : cx, pz = dist === 'z+' ? D / 2 + MOD * 0.56 : dist === 'z-' ? -D / 2 - MOD * 0.56 : cz;
      const kp = Math.round(px / MOD) + '_' + Math.round(pz / MOD), n = pilhas[kp] = (pilhas[kp] || 0) + 1;
      P.sub(px + (n - 1) * 0.015, esp / 2 + (n - 1) * (esp + 0.001), pz - (n - 1) * 0.012, Object.assign({ ry: 0.09 * ((n % 3) - 1) + 0.05 }, tag), (Q) => desenhaEm(Q, 0)); });
    rec.forEach(([rx, rz, rw, rd]) => { [[rw, 0.004, rx, rz - rd / 2], [rw, 0.004, rx, rz + rd / 2]].forEach(([w, d, x, z]) => P.caixa(w, esp, d, x, hT - esp / 2, z, corte, { semArred: true })); [[0.004, rd, rx - rw / 2, rz], [0.004, rd, rx + rw / 2, rz]].forEach(([w, d, x, z]) => P.caixa(w, esp, d, x, hT - esp / 2, z, corte, { semArred: true })); });   /* acabamento do recorte */
  }
  function celulaEm(o, lx, lz) { const W = num(o.largura, 3), D = num(o.profundidade, 3), s = pmCfg(o), rec = (s.recortes || []).filter((r) => Array.isArray(r) && r.length === 4); return celulas(W, D, rec).find((c) => lx >= c.r[0] && lx <= c.r[1] && lz >= c.r[2] && lz <= c.r[3]) || null; }

  /* ═════════════ TAMPA DE VISITA ═════════════ */
  function tampaVisita(P, c) {
    const { K, W, D, H } = c, o = c.obj || {}, tempo = num(o.tempo362, 0.6), hP = Math.min(0.103, H * 0.25), hB = H - hP, conc = texConcretoManchado(K, tempo), aco = texFerrugem(K, tempo, 0x5a5e62), cs = 0.036, cv = 0.032, t = 0.005;
    [-1, 1].forEach((k) => P.caixa(W * 0.92, hP, 0.154, 0, hP / 2, k * (D / 2 - 0.154 / 2 - 0.08), conc, { semArred: true }));   /* 2 pés */
    P.caixa(W - 0.01, hB - 0.01, D - 0.01, 0, hP + hB / 2, 0, conc, { semArred: true });
    const cant = (L, perna, x, y, z, eixo, sy, sx) => { if (eixo === 'x') { P.caixa(L, perna, t, x, y, z + sx * (t / 2), aco, { semArred: true }); P.caixa(L, t, perna, x, y + sy * (perna / 2 - t / 2), z - sx * (perna / 2 - t), aco, { semArred: true }); } else { P.caixa(t, perna, L, x + sx * (t / 2), y, z, aco, { semArred: true }); P.caixa(perna, t, L, x - sx * (perna / 2 - t), y + sy * (perna / 2 - t / 2), z, aco, { semArred: true }); } };
    [[hP + hB - cs / 2, 1], [hP + cs / 2, -1]].forEach(([y, sy]) => { [-1, 1].forEach((k) => { cant(W, cs, 0, y, k * D / 2, 'x', sy, k); cant(D, cs, k * W / 2, y, 0, 'z', sy, k); }); });   /* cantoneiras de cima e de baixo (3,6 cm) */
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => { P.caixa(cv, hB - 2 * cs, t, sx * (W / 2 - cv / 2), hP + hB / 2, sz * (D / 2 + t / 2), aco, { semArred: true }); P.caixa(t, hB - 2 * cs, cv, sx * (W / 2 + t / 2), hP + hB / 2, sz * (D / 2 - cv / 2), aco, { semArred: true }); });   /* verticais (3,2 cm) */
    P.caixa(W - 2 * cs, 0.004, D - 2 * cs, 0, hP + hB + 0.001, 0, texConcretoManchado(K, Math.min(1, tempo + 0.2)), { semArred: true });
  }

  /* ═════════════ BANCO DE JARDIM (pé em "L" invertido) ═════════════ */
  const DS = new WeakMap();
  function peL(P, K, x0, z0, s, mat, hTot, vira) {   /* pé com o braço apontando +x (vira = -1 → -x) */
    const { T } = K, ds = DS.get(mat) || (DS.set(mat, (() => { const ud = mat.userData; mat.userData = {}; const m2 = mat.clone(); mat.userData = ud; m2.side = T.DoubleSide; return m2; })()), DS.get(mat)), aB = 0.31, aM = 0.28, larg = 0.113, h1 = 0.17, h0 = 0.12, b1 = 0.135, b0 = 0.11, v = vira || 1;
    /* braço: de cima, trapézio (31 cm numa borda, 28 na outra, 11,3 de largura); de lado, 17 cm junto da haste e 12 na ponta */
    const pts = [[0, -larg / 2, h1], [aB, -larg / 2, h0], [aM, larg / 2, h0], [0, larg / 2, h1]].map(([x, z, h]) => [x * v, z, h]);
    const g = new T.BufferGeometry(), V = [], yT = hTot; const top = pts.map(([x, z]) => [x, yT, z]), bot = pts.map(([x, z, h]) => [x, yT - h, z]);
    const quad = (a, b, c2, d) => { V.push(...a, ...b, ...c2, ...a, ...c2, ...d); };
    quad(top[0], top[3], top[2], top[1]); quad(bot[0], bot[1], bot[2], bot[3]); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad(top[i], top[j], bot[j], bot[i]); }
    g.setAttribute('position', new T.Float32BufferAttribute(V, 3)); if (v < 0) { const p = g.attributes.position; for (let i = 0; i < p.count; i += 3) { const a = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)]; p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, a[0], a[1], a[2]); } } g.computeVertexNormals();
    P.add(g, ds, x0, 0, z0, {});
    /* haste: seção trapezoidal (bases 13,5 e 11 cm, 11,3 cm entre elas), face lateral alinhada com a do braço (x = 0) */
    const sh = new T.Shape([[0, -larg / 2], [b1 * v, -larg / 2], [b0 * v, larg / 2], [0, larg / 2]].map(([x, z]) => new T.Vector2(x, z))); const hh = yT - h1 + 0.02;
    const ge = new T.ExtrudeGeometry(sh, { depth: hh + 0.25, bevelEnabled: false }); ge.rotateX(Math.PI / 2); ge.translate(0, hh, 0); if (v < 0) { const p = ge.attributes.position; for (let i = 0; i < p.count; i += 3) { const a = [p.getX(i + 1), p.getY(i + 1), p.getZ(i + 1)]; p.setXYZ(i + 1, p.getX(i + 2), p.getY(i + 2), p.getZ(i + 2)); p.setXYZ(i + 2, a[0], a[1], a[2]); } ge.computeVertexNormals(); }
    P.add(ge, ds, x0, 0, z0, {}); void s;
  }
  function bancoJardim(P, c, o) {
    const { K, W, D, H } = c, conc = K.textura('concBanco362', (g, w, h) => { g.fillStyle = '#8f8b84'; g.fillRect(0, 0, w, h); for (let i = 0; i < 700; i++) { g.fillStyle = 'rgba(' + (Math.random() < 0.5 ? '0,0,0' : '255,255,255') + ',' + Math.random() * 0.08 + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.fillStyle = 'rgba(60,70,40,.18)'; g.fillRect(0, h * 0.7, w, h * 0.3); }, 128, 128, { roughness: 0.95 });
    const K2 = Object.assign({}, K, { T: c.T });
    if (o.so) { peL(P, K2, -0.31 / 2 + 0.07, 0, 1, conc, H, 1); return; }
    const n = o.pes || 2, hTot = H - (o.pedra ? 0.08 : 0.035);
    for (let i = 0; i < n; i++) { const z = -W / 2 + 0.25 + i * (W - 0.5) / (n - 1); peL(P, K2, -0.155, z, 1, conc, hTot, 1); }   /* a coordenada z do banco é o comprimento; o braço aponta +x */
    void D;
  }
  function bancoTampo(P, c, o) {   /* ripas de madeira ou bloco de pedra sobre os braços */
    const { K, W, H } = c, hTot = H - (o.pedra ? 0.08 : 0.035);
    if (o.pedra) P.caixa(0.36, 0.08, W, 0, hTot + 0.04, 0, K.textura('granito362h', (g, w, h) => { g.fillStyle = '#9a958d'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = ['#5a5650', '#c9c4ba', '#2e2c29', '#b39c84'][i % 4]; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, 128, 128, { roughness: 0.5 }), { r: 0.01 });
    else for (let i = 0; i < 4; i++) P.caixa(0.075, 0.035, W, -0.13 + i * 0.087, hTot + 0.0175, 0, K.madeira(0x7a5230), { r: 0.006 });
  }

  /* ═════════════ COMPRESSOR DE AR A PISTÃO ═════════════ */
  /* [377ª] refeito: volante livre, cano encaixado no tanque, nada solto → js/objetos/compressor-ar-377.js */
  function compressorAr(P, c, o) { window.CompressorAr377.build(P, c, o); }

  /* ═════════════ CHILLER COMPACTO ═════════════ */
  function chiller(P, c, o) {
    const { K, T, W, D, H } = c, az = K.pintado(0x1d5fb0), mad = K.madeira(0x8a6a42), aco = K.pintado(0x6f7579), cob = K.metal(0xb87333, 0.35), iso = K.plastico(0x1a1a1a, 0.9), metal = K.metal(0xa0a4a8, 0.4);
    if (o.gabinete) {   /* chiller fechado com ventilador no topo (5 TR) */
      P.caixa(W, H * 0.92, D, 0, H * 0.46, 0, K.pintado(0xe6e8e8), { r: 0.01, tinta: true }); P.cil(Math.min(W, D) * 0.38, Math.min(W, D) * 0.38, H * 0.08, 0, H * 0.96, 0, K.plastico(0x2b2d31), { seg: 28 });
      for (let i = 0; i < 8; i++) P.toro(Math.min(W, D) * 0.05 * (i + 1) * 0.9, 0.002, 0, H + 0.002, 0, K.metal(0x8a8f96), { rx: Math.PI / 2, seg: 30 });
      P.add((() => { const g = new T.PlaneGeometry(W * 0.9, H * 0.7), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * W * 0.9 / 0.016, uv.getY(i) * 6); return g; })(), texAletasCh(K), 0, H * 0.45, D / 2 + 0.001, {});
      [-0.15, 0.15].forEach((x) => P.cilDeitado(0.025, 0.12, 'z', x, 0.25, -D / 2 - 0.06, iso, { seg: 12 })); P.caixa(0.22, 0.3, 0.01, W / 2 - 0.15, H * 0.7, D / 2 + 0.006, K.plastico(0x2b2d31), { semArred: true });
      return; }
    /* foto: estrutura com prateleiras, compressor hermético (scroll, azul), condensador a ar com ventilador, tanque de expansão e reservatório térmico,
       bomba de circulação, tubos de cobre e de água isolados, registros */
    const pe = 0.03;
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => P.caixa(pe, H, pe, sx * (W / 2 - pe / 2), H / 2, sz * (D / 2 - pe / 2), aco, { semArred: true }));
    [0.08, H * 0.42, H * 0.95].forEach((y) => P.caixa(W - 0.02, 0.025, D - 0.02, 0, y, 0, mad, { semArred: true }));   /* prateleiras de madeira */
    P.cil(0.12, 0.12, 0.34, -W * 0.18, 0.1 + 0.17, 0, az, { seg: 22 }); P.esfera(0.12, -W * 0.18, 0.44, 0, az, { seg: 22, segV: 8, thetaL: Math.PI / 2 }); P.caixa(0.08, 0.06, 0.05, -W * 0.18 + 0.1, 0.38, 0.06, K.plastico(0x222222), { semArred: true });   /* compressor hermético */
    P.cil(0.1, 0.1, 0.26, W * 0.2, 0.1 + 0.13, 0.05, az, { seg: 20 }); P.esfera(0.1, W * 0.2, 0.36, 0.05, az, { seg: 20, segV: 8, thetaL: Math.PI / 2 }); P.esfera(0.1, W * 0.2, 0.1, 0.05, az, { seg: 20, segV: 8, theta0: Math.PI / 2, thetaL: Math.PI / 2 });   /* tanque de expansão */
    P.cil(0.16, 0.16, 0.5, 0, H * 0.43 + 0.27, -0.02, az, { seg: 24 }); P.esfera(0.16, 0, H * 0.43 + 0.52, -0.02, az, { seg: 24, segV: 8, thetaL: Math.PI / 2 });   /* reservatório térmico */
    P.cilDeitado(0.06, 0.14, 'x', W * 0.28, H * 0.43 + 0.08, 0.15, K.pintado(0x2f5f3a), { seg: 16 }); P.cil(0.05, 0.05, 0.08, W * 0.36, H * 0.43 + 0.08, 0.15, K.pintado(0x5a5f63), { seg: 12 });   /* bomba de circulação */
    /* condensador a ar no fundo (serpentina + ventilador) */
    P.caixa(W - 0.08, H * 0.35, 0.06, 0, H * 0.75, -D / 2 + 0.05, texAletasCh(K), { semArred: true });
    P.sub(0, H * 0.75, -D / 2 + 0.11, { gira: { eixo: 'z', vel: 12 }, parte: 'helice' }, (Q) => { const A = window.ArCond362; if (A && A.geoPa) { const pa = A.geoPa(T, 0.035, 0.22, 0.13, 0.42, 0.04); for (let i = 0; i < 4; i++) { const g = pa.geo.clone(); g.rotateZ(i * TAU / 4); Q.add(g, K.plastico(0x2b2d31), 0, 0, 0, {}); } } Q.cilDeitado(0.04, 0.05, 'z', 0, 0, 0, K.plastico(0x2b2d31), { seg: 12 }); });
    P.toro(0.25, 0.008, 0, H * 0.75, -D / 2 + 0.14, metal, { seg: 30 });
    P.tubo([[-W * 0.18, 0.46, 0], [-W * 0.18, H * 0.6, -0.1], [-W * 0.3, H * 0.75, -D / 2 + 0.08]], 0.007, cob); P.tubo([[W * 0.38, H * 0.75, -D / 2 + 0.08], [W * 0.3, H * 0.3, 0.05], [-W * 0.18 + 0.1, 0.3, 0.06]], 0.006, cob);
    P.tubo([[W * 0.36, H * 0.43 + 0.12, 0.15], [W * 0.36, H * 0.9, 0.15], [0, H * 0.43 + 0.55, -0.02]], 0.022, iso); P.tubo([[W * 0.2, 0.36, 0.05], [W * 0.25, H * 0.43 + 0.05, 0.12]], 0.015, iso); P.tubo([[0, H * 0.43 + 0.03, -0.02], [-W * 0.4, H * 0.43, D / 2], [-W * 0.45, 0.05, D / 2 + 0.05]], 0.022, iso);
    [[W * 0.36, H * 0.6, 0.15], [-W * 0.4, H * 0.3, D / 2]].forEach(([x, y, z]) => { P.cil(0.03, 0.03, 0.05, x, y, z, K.metal(0xc8a246, 0.3), { seg: 10 }); P.caixa(0.08, 0.01, 0.02, x + 0.03, y + 0.03, z, K.pintado(0xc81e1e), { semArred: true }); });   /* registros */
    P.caixa(0.15, 0.2, 0.08, W / 2 - 0.1, H * 0.65, D / 2 - 0.05, K.pintado(0x8c9196), { semArred: true });   /* quadro elétrico */
    if (o.abrigo) {   /* abrigo de alvenaria com porta de grade (como na foto) */
      const a = 0.12, Wa = W + 0.3, Da = D + 0.3, Ha = H + 0.35, reb = K.pintado(0xeeece6);
      [-1, 1].forEach((k) => P.caixa(a, Ha, Da, k * (Wa / 2 + a / 2), Ha / 2, 0, reb, { semArred: true })); P.caixa(Wa + 2 * a, a, Da, 0, Ha + a / 2, 0, reb, { semArred: true }); P.caixa(Wa + 2 * a + 0.2, 0.08, Da + 0.2, 0, Ha + a + 0.04, 0, K.pintado(0xa8a59d), { semArred: true }); P.caixa(Wa, Ha, a * 0.6, 0, Ha / 2, -Da / 2 - a * 0.3, reb, { semArred: true });
      const gr = K.pintado(0x5a6066), zg = Da / 2; P.caixa(Wa, 0.03, 0.03, 0, 0.05, zg, gr, { semArred: true }); P.caixa(Wa, 0.03, 0.03, 0, Ha - 0.05, zg, gr, { semArred: true }); [Ha * 0.45, Ha * 0.62].forEach((y) => P.caixa(Wa, 0.02, 0.02, 0, y, zg, gr, { semArred: true }));
      for (let i = 0; i <= 9; i++) P.cil(0.008, 0.008, Ha - 0.1, -Wa / 2 + i * Wa / 9, Ha / 2, zg, gr, { seg: 6 }); [-1, 1].forEach((k) => P.caixa(0.03, Ha, 0.03, k * (Wa / 2 - 0.015), Ha / 2, zg, gr, { semArred: true }));
    }
  }

  /** [364ª G] "na janela de propriedades, deve ser possível selecionar o tipo de módulo usado": tipo de todos os módulos (ou misto), destino do
   *  módulo retirado (ao lado / flutuando / no chão), altura de flutuação e um mapa dos módulos: escolha o "pincel" e clique num módulo. */
  function painelTipos364(o, s) {
    const PM = PM364(), TT = PM ? PM.TIPOS : { lisa: { rot: 'Liso', sim: '□', cor: '#ddd' }, perf: { rot: 'Perfurado', sim: '⠿', cor: '#aaa' }, abert: { rot: 'Com abertura', sim: '▭', cor: '#ccc' } };
    const op = (v, t, sel) => '<option value="' + v + '"' + (sel ? ' selected' : '') + '>' + t + '</option>', pad = s.padrao || 'auto';
    const W = num(o.largura, 3), D = num(o.profundidade, 3), rec = (s.recortes || []).filter((r) => Array.isArray(r) && r.length === 4), cels = celulas(W, D, rec), rem = new Set(s.removidos || []);
    const ni = Math.ceil(W / MOD - 1e-6), nj = Math.ceil(D / MOD - 1e-6), mp = {}; cels.forEach((c) => { if (!mp[c.k]) mp[c.k] = c; });
    let grade = '';
    if (ni * nj <= 120) { grade = '<div style="display:grid;grid-template-columns:repeat(' + ni + ',1fr);gap:2px;margin-top:3px">';
      for (let j = 0; j < nj; j++) for (let i = 0; i < ni; i++) { const c = mp[i + ',' + j]; if (!c) { grade += '<span></span>'; continue; } const tp = tipoCel(s, c), t = TT[tp] || TT.lisa, fora = rem.has(c.k);
        grade += '<button type="button" data-pmcel="' + c.k + '" title="' + (fora ? 'RETIRADO — ' : '') + (c.cortado ? 'cortado (liso) — ' : '') + (t.rot || tp) + '" style="padding:0;height:20px;font-size:11px;border:1px solid #555;border-radius:3px;cursor:pointer;background:' + (fora ? '#111' : t.cor) + ';color:#111;opacity:' + (c.cortado ? 0.6 : 1) + '">' + (fora ? '·' : t.sim) + '</button>'; }
      grade += '</div>'; }
    return '<label class="map-panel-field"><span>Tipo dos módulos</span><select data-pm="padrao">' + op('auto', 'Misto (lisos, perfurados, com abertura)', pad === 'auto') + Object.keys(TT).map((k) => op(k, 'Todos: ' + TT[k].rot, pad === k)).join('') + '</select></label>'
      + '<div style="font-size:11.5px;margin:4px 0 2px">Trocar um módulo: escolha o tipo e clique no módulo (vista de cima, x → direita, z ↓)</div>'
      + '<select data-pm="pincel364" style="width:100%">' + op('auto', '↺ Voltar ao tipo padrão', false) + Object.keys(TT).map((k) => op(k, TT[k].sim + ' ' + TT[k].rot, k === 'perf')).join('') + '</select>' + grade
      + '<label class="map-panel-field" style="margin-top:4px"><span>Módulo retirado (ventosa) vai</span><select data-pm="destino364">' + op('lado', 'Para o lado (em cima do vizinho)', (s.destino364 || 'lado') === 'lado') + op('flutuar', 'Para cima, flutuando', s.destino364 === 'flutuar') + op('chao', 'Para o chão, fora do piso', s.destino364 === 'chao') + '</select></label>'
      + '<label class="map-panel-field"><span>Altura de flutuação (m, até 3 m ou o teto)</span><input type="number" min="0.05" max="3" step="0.1" data-pm="altFlut364" value="' + (Number.isFinite(+s.altFlut364) ? +s.altFlut364 : 1.2) + '"></label>';
  }

  /* ═════════════ registro ═════════════ */
  function registrar() {
    const O = OD(); if (!O || !O.registrar) return false; if (O.REG.paroquia362) return true;
    O.registrar('paroquia362', { rotulo: 'Paróquia (igreja com torre do sino, alpendre de arcos e presbitério)', padrao: 'solano', icone: '⛪', naoApoio: true, semEmpilhar: true, modelos: {
      solano: { rotulo: 'Paróquia como a São Francisco Solano — nave 10 × 21 m, alpendre de 3 arcos, torre de 17,5 m com campanário de arcos, sino e escada interna', info: 'Por dentro: arcadas com colunas cilíndricas (base e capitel quadrados) e arcos de tijolo aparente, presbitério elevado com altar e ambão, abside com meia-cúpula, bancos', w: 14, d: 26, h: 20, semProto353: true, build: paroquia },
    } });
    O.registrar('piso-modular362', { rotulo: 'Piso modular elevado (sala de servidores) — módulos 60 × 60 cm removíveis, pedestais e longarinas', padrao: 'p30', icone: '▦', naoApoio: false, modelos: {
      p30: { rotulo: 'Piso elevado 30 cm — 3,6 × 3,6 m, módulos lisos, perfurados (insuflamento) e com abertura', w: 3.6, d: 3.6, h: 0.3, semProto353: true, build: pisoModular },
      p15: { rotulo: 'Piso elevado 15 cm (escritório) — 3,6 × 2,4 m', w: 3.6, d: 2.4, h: 0.15, semProto353: true, build: pisoModular },
      p60: { rotulo: 'Piso elevado 60 cm (data center) — 4,8 × 3,6 m', w: 4.8, d: 3.6, h: 0.6, semProto353: true, build: pisoModular },
    }, painelExtra: (o) => { const s = pmCfg(o), r = (s.recortes || [])[0] || ['', '', '', ''];
      return '<div class="map-panel-section pm362"><div class="map-panel-section-title">▦ Piso modular</div><label style="display:flex;gap:6px;font-size:12px"><input type="checkbox" data-pm="estrutura"' + (s.estrutura !== false ? ' checked' : '') + '> Longarinas (estrutura armada)</label>'
        + painelTipos364(o, s)
        + '<div style="font-size:11.5px;margin:4px 0 2px">Recorte (pilar, shaft) — centro x, z e medidas, em cm (vazio = sem)</div><div style="display:grid;grid-template-columns:repeat(4,1fr);gap:3px">' + ['x', 'z', 'larg.', 'prof.'].map((t, i) => '<input type="number" placeholder="' + t + '" data-pmr="' + i + '" value="' + (r[i] === '' ? '' : Math.round(r[i] * 100)) + '" style="width:100%">').join('') + '</div>'
        + '<div style="font-size:11px;opacity:.75;margin-top:4px">Módulos retirados: ' + (s.removidos || []).length + ' · E num módulo (Ver em 3D): retirar com a ventosa, recolocar ou trocar o tipo.</div><button type="button" class="btn sm" data-pmrec>Recolocar todos</button></div>'; },
    wireExtra: (panel, o, ctx, salvar) => { const box = panel.querySelector('.pm362'); if (!box) return; const up = (p) => salvar({ pm362: Object.assign({}, pmCfg(o), p) });
      box.addEventListener('change', (e) => { const k = e.target.dataset.pm; if (k === 'estrutura') return up({ estrutura: e.target.checked }); if (k === 'padrao') return up({ padrao: e.target.value }); if (k === 'destino364') return up({ destino364: e.target.value }); if (k === 'altFlut364') { const v = parseFloat(String(e.target.value).replace(',', '.')); return up({ altFlut364: Number.isFinite(v) ? Math.max(0.05, Math.min(3, v)) : 1.2 }); } if (k === 'pincel364') { box._pincel = e.target.value; return; }
        if (e.target.dataset.pmr != null) { const v = [...box.querySelectorAll('[data-pmr]')].map((x) => parseFloat(String(x.value).replace(',', '.')) / 100); up({ recortes: v.every(Number.isFinite) && v[2] > 0 && v[3] > 0 ? [v] : [] }); } });
      box.querySelector('[data-pmrec]').addEventListener('click', () => up({ removidos: [], parados364: [] }));
      box.addEventListener('click', (e) => { const b = e.target.closest('[data-pmcel]'); if (!b) return; const pin = box._pincel || (box.querySelector('[data-pm="pincel364"]') || {}).value || 'lisa', s2 = pmCfg(o), tp = Object.assign({}, s2.tipos); if (pin === 'auto') delete tp[b.dataset.pmcel]; else tp[b.dataset.pmcel] = pin; up({ tipos: tp }); }); } });
    O.registrar('tampa-visita362', { rotulo: 'Tampa de visita / caixa de inspeção de galeria (concreto com cantoneiras)', padrao: 'foto', icone: '⬛', modelos: {
      foto: { rotulo: 'Tampa de visita 114,9 × 114,9 × 39,8 cm em concreto com moldura de cantoneira, sobre 2 pés', info: 'Cantoneiras de cima/baixo 3,6 cm, verticais 3,2 cm; pés 10,3 × 15,4 cm; ferrugem pela ação do tempo', w: 1.149, d: 1.149, h: 0.501, build: tampaVisita },
      pequena: { rotulo: 'Caixa de inspeção 60 × 60 × 30 cm com cantoneiras', w: 0.6, d: 0.6, h: 0.4, build: tampaVisita },
    }, painelExtra: (o) => '<div class="map-panel-section tv362"><label class="map-panel-field"><span>Ação do tempo (ferrugem e manchas): ' + Math.round(num(o.tempo362, 0.6) * 100) + '%</span><input type="range" min="0" max="100" step="10" data-tv="1" value="' + Math.round(num(o.tempo362, 0.6) * 100) + '"></label></div>',
    wireExtra: (panel, o, ctx, salvar) => { const r = panel.querySelector('.tv362 [data-tv]'); if (r) r.addEventListener('change', () => salvar({ tempo362: +r.value / 100 })); } });
    const tampo = (o) => (P, c) => { bancoJardim(P, c, o); if (!o.so) bancoTampo(P, c, o); };
    O.registrar('banco-jardim362', { rotulo: 'Banco de jardim com pés de concreto em "L" invertido', padrao: 'ripas', icone: '🪑', modelos: {
      pe: { rotulo: 'Pé de banco de jardim em "L" invertido (concreto) — braço de 31/28 × 11,3 cm, 17→12 cm de altura, haste trapezoidal 13,5/11 cm', w: 0.31, d: 0.113, h: 0.45, build: tampo({ so: true }) },
      ripas: { rotulo: 'Banco de jardim 1,6 m — 2 pés em "L" e 4 ripas de madeira', w: 0.36, d: 1.6, h: 0.48, build: tampo({ pes: 2 }) },
      ripas3: { rotulo: 'Banco de jardim 2,4 m — 3 pés em "L" e 4 ripas de madeira', w: 0.36, d: 2.4, h: 0.48, build: tampo({ pes: 3 }) },
      pedra: { rotulo: 'Banco de jardim 1,6 m — 2 pés em "L" e bloco de pedra (granito)', w: 0.36, d: 1.6, h: 0.5, build: tampo({ pes: 2, pedra: true }) },
    } });
    /* banco: o comprimento fica no z (W do construtor é a largura; troca para o tampo seguir o comprimento) */
    Object.values(O.REG['banco-jardim362'].modelos).forEach((m) => { const b0 = m.build; m.build = (P, c) => b0(P, Object.assign({}, c, { W: c.D, D: c.W })); });
    O.registrar('compressor-ar362', { rotulo: 'Compressor de ar estacionário a pistão', padrao: 'foto', icone: '🛢️', ligaDesliga: 'Ligado (volante girando)', modelos: {
      foto: { rotulo: 'Compressor a pistão com reservatório horizontal — volante Ø 32 × 3,9 cm com sulco, base de 56,1 cm', w: 1.5, d: 0.5, h: 0.95, build: (P, c) => compressorAr(P, c, {}) },
      monofasico50: { rotulo: 'Compressor 10 pés³ / 50 L com motor e correia', w: 0.95, d: 0.38, h: 0.75, build: (P, c) => compressorAr(P, c, { motor: true, base: 0.45, volante: 0.12, cor: 0xb3261e }) },
      duplo250: { rotulo: 'Compressor 2 estágios (cilindros em V) 250 L com motor', w: 1.8, d: 0.6, h: 1.15, build: (P, c) => compressorAr(P, c, { motor: true, cilindros: 2, base: 0.7, volante: 0.2, cor: 0x2f5aa0 }) },
      vertical100: { rotulo: 'Compressor vertical 100 L', w: 0.55, d: 0.55, h: 1.5, build: (P, c) => compressorAr(P, c, { vertical: true, motor: true, base: 0.45, volante: 0.12, cor: 0x3a6b3a }) },
    } });
    O.registrar('chiller362', { rotulo: 'Chiller compacto (água gelada) — compressor hermético, condensador a ar, tanque, bomba', padrao: 'foto', icone: '❄️', ligaDesliga: 'Ligado', modelos: {
      foto: { rotulo: 'Chiller compacto aberto — compressor hermético, condensador a ar, reservatório térmico, tanque de expansão, bomba, tubos e registros', w: 0.9, d: 0.6, h: 1.45, build: (P, c) => chiller(P, c, {}) },
      foto_abrigo: { rotulo: 'Chiller compacto no abrigo de alvenaria com porta de grade', w: 1.44, d: 1.14, h: 1.92, build: (P, c) => chiller(P, Object.assign({}, c, { W: c.W - 0.54, D: c.D - 0.54, H: c.H - 0.47 }), { abrigo: true }) },
      gabinete5: { rotulo: 'Chiller fechado 5 TR (17,6 kW) — descarga para cima, 1,0 × 0,6 × 1,25 m', w: 1.0, d: 0.6, h: 1.25, build: (P, c) => chiller(P, c, { gabinete: true }) },
    } });
    return true;
  }

  /* ═════════════ E no piso modular ═════════════ */
  function regE() {
    const I = window.Interacao; if (!I || !I.registrar) return false; if (I._pm362) return true; I._pm362 = true;
    const alvo = (m) => { if (!m || !m.obj || m.obj.tipo !== 'piso-modular362' || m.dist > 3.5 || !m.raiz || !m.ponto) return null; const p = m.raiz.worldToLocal(m.ponto.clone()); const c0 = celulaEm(m.obj, p.x, p.z); return c0 ? { c: c0, p } : null; };
    const gravar = (o, s) => { const patch = { pm362: s }; if (I.gravarObj) I.gravarObj(o.id, patch); try { const E = window.View3D && View3D._engine, oe = E && (E.mapData.objects || []).find((x) => x.id === o.id); if (oe) { oe.pm362 = JSON.parse(JSON.stringify(s)); if (window.InfraTipos && InfraTipos.refazer) InfraTipos.refazer(o.id); else E.rebuildObjectIncremental(oe); } } catch (e) { /* ignora */ } };
    I.registrar({ id: 'pm362-modulo', prioridade: 24, alvo(m) {
      /* [364ª G] mirando um módulo largado/flutuando (parte 'pm364:k'): recolocar no vão */
      if (m && m.obj && m.obj.tipo === 'piso-modular362' && m.parte && String(m.parte).indexOf('pm364:') === 0 && m.dist <= 3.5) { const k = String(m.parte).slice(6), s = pmCfg(m.obj);
        return { rotulo: 'recolocar o módulo no vão', executar: () => { const r = new Set(s.removidos || []), pq = new Set(Array.isArray(s.parados364) ? s.parados364 : s.removidos || []); r.delete(k); pq.delete(k); gravar(m.obj, Object.assign({}, s, { removidos: [...r], parados364: [...pq] })); } }; }
      const a = alvo(m); if (!a) return null; const s = pmCfg(m.obj), fora = (s.removidos || []).includes(a.c.k);
      return { rotulo: fora ? 'recolocar o módulo' : 'retirar o módulo (ventosa)' + ({ lado: ' — vai para o lado', flutuar: ' — sobe e flutua', chao: ' — vai para o chão' }[s.destino364 || 'lado']), executar: () => {
        const r = new Set(s.removidos || []), pq = new Set(Array.isArray(s.parados364) ? s.parados364 : s.removidos || []);
        if (fora) { r.delete(a.c.k); pq.delete(a.c.k); } else { r.add(a.c.k); pq.add(a.c.k); }
        gravar(m.obj, Object.assign({}, s, { removidos: [...r], parados364: [...pq] })); } }; } });
    I.registrar({ id: 'pm362-tipo', prioridade: 23, alvo(m) { if (m && m.parte && String(m.parte).indexOf('pm364:') === 0) return null; const a = alvo(m); if (!a || a.c.cortado) return null; const s = pmCfg(m.obj); if ((s.removidos || []).includes(a.c.k)) return null;
      const ord = PM364() ? PM364().ORDEM : ['lisa', 'perf', 'abert'], at = tipoCel(s, a.c), prox = ord[(ord.indexOf(at) + 1) % ord.length], nome = PM364() ? PM364().TIPOS[prox].curto : ({ lisa: 'liso', perf: 'perfurado (insuflamento)', abert: 'com abertura para a mão' }[prox]);
      return { rotulo: 'trocar o módulo por ' + nome, executar: () => { const tp = Object.assign({}, s.tipos, { [a.c.k]: prox }); gravar(m.obj, Object.assign({}, s, { tipos: tp })); } }; } });
    return true;
  }
  (function t1(n) { if (!registrar() && n < 160) setTimeout(() => t1(n + 1), 250); })(0);
  (function t2(n) { if (!regE() && n < 160) setTimeout(() => t2(n + 1), 250); })(0);
  window.Objetos362H = { celulas, celulaEm, pmCfg, tipoPad, tipoCel, altFlut };
})();
