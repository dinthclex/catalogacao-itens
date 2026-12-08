/* =====================================================================================================================
 * js/pc/pc-plugues-detalhados.js — PLUGUES DOS CABOS COM FORMATO DE VERDADE (window.PCPlugues)
 *
 * [296ª rodada, 27/10/2026] Pedido (verbatim, parte): "Os conectores e os encaixes devem ser detalhados. [...] conector de teclado." — plugue VGA
 * (capa azul com nervuras, rebaixo, parafusos de dedo serrilhados, alívio com anéis), PS/2 de teclado e USB 3.0 tipo B do case de HD.
 *
 * [297ª rodada, 28/10/2026] Pedido (verbatim): "Pesquise sobre os conectores VGA, DVI (tipos), HDMI, PS2 (teclado e mouse), RJ45, Display Port,
 * DB-9 (RS 232), DB 25 (porta paralela), USB (2.0 e 3.0) etc. Observe formatos, medidas, saliências, detalhes nos conectores macho e fêmea de
 * cada um. Verifique documentações disponíveis e implemente os detalhes nas conexões da placa mãe em os encaixes entre o macho e o fêmea de cada
 * ligação." — agora todos os plugues têm o desenho próprio e ENCAIXAM nas portas de js/pc/pc-conectores.js:
 *   • USB-A (macho) 12,0 × 4,5 mm, 12 mm de encaixe: carcaça com as 2 janelas de trava em cima e embaixo, isolante na metade de cima com os
 *     4 contatos (USB 2.0, isolante branco/preto) ou 4 + 5 contatos (USB 3.0, isolante azul), corpo injetado com o tridente e alívio;
 *   • HDMI tipo A (macho) 13,9 × 4,45 mm, cantos de baixo chanfrados, fenda com os 19 contatos (10 + 9) que recebe a língua da porta;
 *   • DisplayPort (macho) 16,1 × 4,76 mm, UM canto chanfrado (só entra de um jeito), 20 contatos, as 2 garras de trava em cima e o botão de
 *     soltar no corpo;
 *   • RJ45 8P8C (macho) 11,68 mm: corpo transparente com as 8 lâminas douradas, os 8 fios coloridos na ordem T568B, a lingueta de trava
 *     embaixo e a capa (bota) colorida;
 *   • D-sub: o plugue VGA (DE-15 macho, 15 pinos em 3 fileiras, passo 2,29 mm), DVI (24 pinos + lâmina chata; DVI-I com os 4 pinos
 *     analógicos em volta da lâmina), serial DB-9 FÊMEA (a porta da placa é macho) e paralela DB-25 MACHO (a porta é fêmea). Nas D-sub a
 *     carcaça em "D" do plugue VESTE a carcaça da porta (a da fêmea entra na do macho) e os parafusos de dedo 4-40 entram nas colunas
 *     sextavadas da porta (25 mm na DE, 47 mm na DB-25);
 *   • P2 3,5 mm (TRS): ponta, anel e corpo separados pelos isolantes pretos; USB-C; PS/2 e USB-B da 296ª.
 * Contrato (o mesmo do plugue() de js/pc/pc-3d.js): eixo em +z, para FORA da porta; o plano da face da porta é z = 0; o que entra na porta
 * fica em z < 0 (nas D-sub e no DVI, a carcaça da porta sai da chapa e o plugue a envolve de z ≈ 0 até 6 mm). Devolve g.userData.compPlugue
 * (onde o cabo começa). Tipos sem desenho próprio devolvem null (o pc-3d usa o plugue simples).
 * [300ª rodada, 29/10/2026] VGA (DE-15 macho), serial (DE-9 fêmea) e paralela (DB-25 macho) com o "D", a flange e a capa de cantos
 * arredondados, nas medidas das cascas E/B (dsubArred + js/pc/pc-dsub-formas.js).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MM = 0.001, _m = {};
  const mat = (T, cor, ex) => { const k = cor + JSON.stringify(ex || {}); if (_m[k] && _m[k]._T === T) return _m[k]; const m = new T.MeshLambertMaterial(Object.assign({ color: cor }, ex || {})); m.userData.compartilhado = true; m._T = T; _m[k] = m; return m; };
  const metal = (T) => { const k = 'met'; if (_m[k] && _m[k]._T === T) return _m[k]; const m = new T.MeshPhongMaterial({ color: 0xc7ccd2, specular: 0xffffff, shininess: 70 }); m.userData.compartilhado = true; m._T = T; _m[k] = m; return m; };
  const ouro = (T) => { const k = 'ouro'; if (_m[k] && _m[k]._T === T) return _m[k]; const m = new T.MeshPhongMaterial({ color: 0xd4af37, specular: 0xfff2b0, shininess: 80 }); m.userData.compartilhado = true; m._T = T; _m[k] = m; return m; };
  const vidroCla = (T) => { const k = 'rjclaro'; if (_m[k] && _m[k]._T === T) return _m[k]; const m = new T.MeshPhongMaterial({ color: 0xe8f2f7, transparent: true, opacity: 0.38, specular: 0xffffff, shininess: 90, depthWrite: false }); m.userData.compartilhado = true; m._T = T; _m[k] = m; return m; };
  const box = (T, w, h, d, m, x, y, z) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x || 0, y || 0, z || 0); return o; };
  const cilZ = (T, rt, rb, h, seg, m, x, y, z) => { const o = new T.Mesh(new T.CylinderGeometry(rt, rb, h, seg || 16), m); o.rotation.x = Math.PI / 2; o.position.set(x || 0, y || 0, z || 0); return o; };
  /** caixa com afinamento: a face de trás (+z) encolhe para k da de frente */
  function capa(T, w, h, d, k, m) { const g = new T.BoxGeometry(w, h, d, 1, 1, 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const t = (p.getZ(i) + d / 2) / d, s = 1 - (1 - k) * t; p.setX(i, p.getX(i) * s); p.setY(i, p.getY(i) * (1 - (1 - k) * 0.6 * t)); } g.computeVertexNormals(); return new T.Mesh(g, m); }
  /** alívio de tensão: cone com anéis */
  function alivio(T, g, z0, comp, r0, r1, m, aneis) {
    g.add(cilZ(T, r1, r0, comp, 16, m, 0, 0, z0 + comp / 2));
    for (let i = 0; i < (aneis || 4); i++) { const t = (i + 0.5) / (aneis || 4), r = r0 + (r1 - r0) * (1 - t) + 0.0004; const a = new T.Mesh(new T.TorusGeometry(r, 0.0006, 6, 16), m); a.position.z = z0 + comp * t; g.add(a); }
  }
  /** contorno retangular com chanfros [se, sd, id, ie] */
  function contorno(T, w, h, ch) { const s = new T.Shape(), x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2, [a, b, c, d] = ch || [0, 0, 0, 0]; s.moveTo(x0 + d, y0); s.lineTo(x1 - c, y0); s.lineTo(x1, y0 + c); s.lineTo(x1, y1 - b); s.lineTo(x1 - b, y1); s.lineTo(x0 + a, y1); s.lineTo(x0, y1 - a); s.lineTo(x0, y0 + d); s.closePath(); return s; }
  const trapezio = (T, wT, wB, h) => { const s = new T.Shape(); s.moveTo(-wB / 2, -h / 2); s.lineTo(wB / 2, -h / 2); s.lineTo(wT / 2, h / 2); s.lineTo(-wT / 2, h / 2); s.closePath(); return s; };
  /** casca oca (contorno externo com o interno como furo) extrudada de z0 até z0 + prof */
  function casca(T, ext, int, prof, m, z0) { ext.holes.push(new T.Path(int.getPoints(12))); const ge = new T.ExtrudeGeometry(ext, { depth: prof, bevelEnabled: false, curveSegments: 8 }); const o = new T.Mesh(ge, m); o.position.z = z0; return o; }
  function macico(T, shape, prof, m, z0) { const o = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: prof, bevelEnabled: false, curveSegments: 8 }), m); o.position.z = z0; return o; }
  function parafusosDedo(T, g, dx, cor, zCab) {
    [-dx, dx].forEach((x) => {
      g.add(cilZ(T, 1.4 * MM, 1.4 * MM, 6.5 * MM, 8, metal(T), x, 0, 1.6 * MM));                                   /* rosca 4-40 que entra na coluna sextavada da porta */
      g.add(cilZ(T, 3.2 * MM, 3.2 * MM, 12 * MM, 12, mat(T, cor), x, 0, (zCab || 7) * MM + 6 * MM));             /* cabeça serrilhada */
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; g.add(box(T, 0.5 * MM, 0.5 * MM, 10 * MM, mat(T, cor), x + Math.cos(a) * 3.25 * MM, Math.sin(a) * 3.25 * MM, (zCab || 7) * MM + 6 * MM)); }
    });
  }
  /** pinos (macho) ou furos (fêmea) num grupo de linhas; z = face */
  function campoPinos(T, g, linhas, passo, dyLinha, offsets, macho, z, comp) {
    linhas.forEach((k, r) => { const yy = ((linhas.length - 1) / 2 - r) * dyLinha; for (let i = 0; i < k; i++) { const x = (i - (k - 1) / 2) * passo + (offsets ? offsets[r] : 0);
      if (macho) g.add(cilZ(T, 0.5 * MM, 0.5 * MM, comp || 5 * MM, 8, ouro(T), x, yy, z - (comp || 5 * MM) / 2));
      else g.add(cilZ(T, 0.6 * MM, 0.6 * MM, 0.3 * MM, 8, mat(T, 0x050506), x, yy, z - 0.16 * MM)); } });
  }
  /** plugue D-sub: carcaça em D que envolve a da porta (z ∈ [−0.3, 6] mm), flange, capa, parafusos */
  function dsub(T, g, o) {
    const { wT, wB, h, fl, fh, col, cor, macho, linhas, passo, dy, offs, comp, nerv } = o;
    /* carcaça em "D" do plugue: macho = maior (veste a da porta fêmea); fêmea = menor (entra na da porta macho) */
    const k = macho ? 1.0 : -1.0, eT = wT + k * 1.2, eB = wB + k * 1.2, eh = h + k * 1.0;
    g.add(casca(T, trapezio(T, eT * MM, eB * MM, eh * MM), trapezio(T, (eT - 0.7) * MM, (eB - 0.7) * MM, (eh - 0.7) * MM), 6.0 * MM, metal(T), 0.1 * MM));
    /* covinhas de aterramento (saliências) nos lados longos da carcaça do macho */
    if (macho) [-1, 1].forEach((s) => [-0.25, 0.25].forEach((f) => g.add(box(T, 1.2 * MM, 0.35 * MM, 1.4 * MM, metal(T), f * eT * MM, s * (eh / 2 + 0.12) * MM, 2.0 * MM))));
    /* isolante (fundo do D) com os pinos ou furos */
    const ins = macico(T, trapezio(T, (eT - 0.8) * MM, (eB - 0.8) * MM, (eh - 0.8) * MM), 1.2 * MM, mat(T, macho ? 0x1b1b1d : 0x16181b), 5.2 * MM); g.add(ins);
    campoPinos(T, g, linhas, passo * MM, dy * MM, offs && offs.map((v) => v * MM), macho, 5.2 * MM, 5 * MM);
    g.add(box(T, fl * MM, fh * MM, 0.8 * MM, metal(T), 0, 0, 6.6 * MM));                                            /* flange */
    const c = capa(T, (fl + 2) * MM, (fh + 2.5) * MM, comp * MM, 0.62, mat(T, cor)); c.position.z = 7.0 * MM + comp * MM / 2; g.add(c);
    if (nerv) for (let i = 0; i < 5; i++) g.add(box(T, 0.9 * MM, 0.8 * MM, 9 * MM, mat(T, cor === 0xeceae2 ? 0xd6d3c8 : 0x1f3c9e), (-4 + i * 2) * MM, (fh + 2.5) / 2 * MM * 0.86, (15 + i * 0.4) * MM));
    parafusosDedo(T, g, col / 2 * MM, cor, 7);
    alivio(T, g, 7.0 * MM + comp * MM, 16 * MM, 3.2 * MM, 5.2 * MM, mat(T, cor), 5);
    g.userData.compPlugue = 7.0 * MM + comp * MM + 0.017;
  }
  /** [300ª] capa (sobremoldagem) de cantos ARREDONDADOS que afina para trás (k = escala da face de trás); r em m */
  function capaArred(T, w, h, d, k, r, m) {
    const D = window.PCDsub; if (!D) return capa(T, w, h, d, k, m);
    const g = new T.ExtrudeGeometry(D.retArred(T, w / MM, h / MM, r / MM), { depth: d, bevelEnabled: true, bevelThickness: 0.6 * MM, bevelSize: 0.6 * MM, bevelSegments: 2, curveSegments: 8 });
    g.translate(0, 0, -d / 2); const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const t = Math.max(0, Math.min(1, (p.getZ(i) + d / 2) / d)), sx = 1 - (1 - k) * t, sy = 1 - (1 - k) * 0.6 * t; p.setX(i, p.getX(i) * sx); p.setY(i, p.getY(i) * sy); }
    g.computeVertexNormals(); return new T.Mesh(g, m);
  }
  /** [300ª] "Os conectores VGA, DB25 e RS232 devem ter arredondamentos nos cantos, assim como o DVI já tem. Pesquise sobre eles e refine seus
   *  modelos e formatos (macho e fêmea)." — plugue D-sub com o "D" de cantos arredondados nas medidas das cascas E/B (js/pc/pc-dsub-formas.js):
   *  o plugue é do gênero OPOSTO ao da porta. MACHO (VGA e paralela): a casca do macho VESTE a da porta fêmea, isolante logo além da boca da
   *  porta e os pinos de ponta redonda entrando nos soquetes. FÊMEA (serial): a casca menor ENTRA na casca da porta macho até perto do
   *  isolante dela, com os soquetes chanfrados recebendo os pinos. Flange e capa de cantos arredondados; covinhas no macho. */
  function dsubArred(T, g, tipo, o) {
    const D = window.PCDsub, tp = D.TIPOS[tipo], macho = !!tp.portaFemea,   /* porta fêmea → plugue macho */ C = D.CASCA[tp.casca], met = metal(T);
    if (macho) {
      g.add(D.casca(T, met, tp.casca, true, 0.1, 6.3));
      [-1, 1].forEach((sy) => [-0.25, 0.25].forEach((f) => { const cv = new T.Mesh(new T.SphereGeometry(0.75 * MM, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), met); cv.scale.set(1.3, 0.45, 1); cv.rotation.x = sy > 0 ? 0 : Math.PI; cv.position.set(f * C.ma[0] * MM, sy * C.ma[1] / 2 * MM, 2.6 * MM); g.add(cv); }));   /* covinhas de aterramento */
      g.add(D.isolante(T, mat(T, 0x1b1b1d), tp.casca, true, 5.45, 0.95));
      D.contatos(T, g, tp, true, 5.45, 3.9, ouro(T), null, null, -1);
    } else {
      g.add(D.casca(T, met, tp.casca, false, 1.4, 4.9));
      g.add(D.isolante(T, mat(T, 0x16181b), tp.casca, false, 1.5, 4.9));
      D.contatos(T, g, tp, false, 1.5, 0, null, mat(T, 0x050506), new T.MeshLambertMaterial({ color: 0x2a2d33, side: T.DoubleSide }), -1);
    }
    const fora = macho ? C.ma : C.fe; g.add(D.flange(T, met, tp.casca, 6.4, 0.8, [fora[0] + 0.05, fora[1] + 0.05, macho ? 1.0 : 0.7]));   /* flange de cantos arredondados (z 6,4…7,2 mm) */
    const comp = o.comp, c = capaArred(T, (C.fl[0] + 2) * MM, (C.fl[1] + 2.5) * MM, comp * MM, 0.62, 2.2 * MM, mat(T, o.cor)); c.position.z = (7.2 + comp / 2) * MM; g.add(c);
    if (o.nerv) for (let i = 0; i < 5; i++) g.add(box(T, 0.9 * MM, 0.8 * MM, 9 * MM, mat(T, 0x1f3c9e), (-4 + i * 2) * MM, (C.fl[1] + 2.5) / 2 * MM * 0.86, (15.2 + i * 0.4) * MM));
    parafusosDedo(T, g, C.furos / 2 * MM, o.cor, 7.2);
    alivio(T, g, (7.2 + comp) * MM, 16 * MM, 3.2 * MM, 5.2 * MM, mat(T, o.cor), 5);
    g.userData.compPlugue = (7.2 + comp) * MM + 0.017;
  }
  function criar(T, tipo, op) {
    op = op || {}; const g = new T.Group();
    switch (tipo) {
      case 'vga': if (window.PCDsub) { dsubArred(T, g, 'vga', { cor: 0x2647b8, comp: 16, nerv: true }); return g; } dsub(T, g, { wT: 16.9, wB: 14.6, h: 8.3, fl: 31, fh: 12.5, col: 25, cor: 0x2647b8, macho: true, linhas: [5, 5, 5], passo: 2.29, dy: 2.01, offs: [0, -1.14, 0], comp: 16, nerv: true }); return g;
      case 'serial': if (window.PCDsub) { dsubArred(T, g, 'serial', { cor: 0x6b7280, comp: 15 }); return g; } dsub(T, g, { wT: 16.9, wB: 14.6, h: 7.9, fl: 31, fh: 12.5, col: 25, cor: 0x6b7280, macho: false, linhas: [5, 4], passo: 2.77, dy: 2.84, comp: 15 }); return g;
      case 'paralela': if (window.PCDsub) { dsubArred(T, g, 'paralela', { cor: 0x5a5f66, comp: 17 }); return g; } dsub(T, g, { wT: 38.96, wB: 36.4, h: 7.9, fl: 53, fh: 12.5, col: 47.04, cor: 0x5a5f66, macho: true, linhas: [13, 12], passo: 2.77, dy: 2.84, comp: 17 }); return g;
      case 'dvi': {   /* DVI-D dual link (24 + 1) ou DVI-I (24 + 5): carcaça em D de cantos chanfrados que veste a da porta */
        const dviI = op.variante !== 'dvi-d', cor = 0xeceae2;
        g.add(casca(T, contorno(T, 27.8 * MM, 10.0 * MM, [1.9 * MM, 1.9 * MM, 1.9 * MM, 1.9 * MM]), contorno(T, 27.0 * MM, 9.2 * MM, [1.6 * MM, 1.6 * MM, 1.6 * MM, 1.6 * MM]), 5.6 * MM, metal(T), 0.1 * MM));
        g.add(macico(T, contorno(T, 26.8 * MM, 9.0 * MM, [1.5 * MM, 1.5 * MM, 1.5 * MM, 1.5 * MM]), 1.0 * MM, mat(T, 0xf2f2ee), 5.0 * MM));
        for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) g.add(box(T, 0.6 * MM, 0.6 * MM, 5 * MM, ouro(T), (-11.5 + i * 1.905 - 1.5) * MM, (1.905 - r * 1.905) * MM, 2.5 * MM));   /* 24 pinos chatos */
        g.add(box(T, 4.4 * MM, 0.9 * MM, 5 * MM, ouro(T), 9.6 * MM, 0, 2.5 * MM));                                        /* lâmina chata (terra do analógico / chave) */
        if (dviI) [[8.3, 1.9], [10.9, 1.9], [8.3, -1.9], [10.9, -1.9]].forEach(([x, y]) => g.add(cilZ(T, 0.45 * MM, 0.45 * MM, 5 * MM, 8, ouro(T), x * MM, y * MM, 2.5 * MM)));   /* C1–C4 (analógico) */
        g.add(box(T, 39 * MM, 15 * MM, 0.8 * MM, metal(T), 0, 0, 6.4 * MM));
        const c = capa(T, 39 * MM, 15 * MM, 18 * MM, 0.62, mat(T, cor)); c.position.z = 6.8 * MM + 9 * MM; g.add(c);
        for (let i = 0; i < 5; i++) g.add(box(T, 0.9 * MM, 0.8 * MM, 9 * MM, mat(T, 0xd6d3c8), (-4 + i * 2) * MM, 7.5 * MM * 0.86, (15 + i * 0.4) * MM));
        parafusosDedo(T, g, 16.25 * MM, cor, 7);
        alivio(T, g, 24.8 * MM, 16 * MM, 3.2 * MM, 5.2 * MM, mat(T, cor), 5);
        g.userData.compPlugue = 0.0418; return g;
      }
      case 'usb': {   /* USB-A macho: 12,0 × 4,5 mm, 12 mm de encaixe */
        const usb3 = op.usb3 !== false, w = 12.0 * MM, h = 4.5 * MM, L = 12 * MM;
        g.add(casca(T, contorno(T, w, h), contorno(T, w - 0.5 * MM, h - 0.5 * MM), L, metal(T), -L));
        [-1, 1].forEach((s) => [-3.0, 3.0].forEach((x) => g.add(box(T, 2.0 * MM, 0.2 * MM, 2.6 * MM, mat(T, 0x050506), x * MM, s * (h / 2 + 0.02 * MM), -7.4 * MM))));   /* janelas das travas */
        g.add(box(T, w - 0.6 * MM, 1.9 * MM, L - 0.6 * MM, mat(T, usb3 ? 0x1d4ed8 : (op.cor20 || 0xf4f4f0)), 0, 1.05 * MM, -L / 2 - 0.3 * MM));   /* isolante (metade de cima) */
        for (let i = 0; i < 4; i++) g.add(box(T, (i === 0 || i === 3 ? 1.0 : 1.0) * MM, 0.12 * MM, (i === 0 || i === 3 ? 9.0 : 8.0) * MM, ouro(T), (-3.5 + i * 2.33) * MM, 0.04 * MM, -L / 2 + (i === 0 || i === 3 ? 0.5 : 1.0) * MM));   /* 4 contatos (VBUS e GND mais compridos) */
        if (usb3) for (let i = 0; i < 5; i++) g.add(box(T, 0.75 * MM, 0.15 * MM, 1.4 * MM, ouro(T), (-4.0 + i * 2.0) * MM, 0.04 * MM, -2.2 * MM));   /* + 5 contatos SuperSpeed (lá no fundo) */
        const corpo = new T.Mesh(new T.BoxGeometry(16 * MM, 8 * MM, 22 * MM), mat(T, 0x141414)); corpo.position.z = 11 * MM; g.add(corpo);
        g.add(box(T, 6 * MM, 0.3 * MM, 6 * MM, mat(T, usb3 ? 0x2563eb : 0x6b7280), 0, 4.05 * MM, 8 * MM));   /* tridente (marca em relevo) */
        alivio(T, g, 22 * MM, 9 * MM, 2.2 * MM, 3.6 * MM, mat(T, 0x141414), 4);
        g.userData.compPlugue = 0.031; return g;
      }
      case 'hdmi': {   /* HDMI tipo A macho 13,9 × 4,45 mm: cantos de baixo chanfrados; fenda com 19 contatos */
        const w = 13.9 * MM, h = 4.45 * MM, L = 9.5 * MM;
        g.add(casca(T, contorno(T, w, h, [0, 0, 1.3 * MM, 1.3 * MM]), contorno(T, w - 0.5 * MM, h - 0.5 * MM, [0, 0, 1.1 * MM, 1.1 * MM]), L, metal(T), -L));
        [-1, 1].forEach((s) => g.add(box(T, 1.6 * MM, 0.2 * MM, 2.2 * MM, mat(T, 0x050506), s * 4.2 * MM, h / 2 + 0.02 * MM, -6.0 * MM)));   /* molas de aterramento (janelas) */
        g.add(box(T, w - 0.6 * MM, 0.9 * MM, L - 0.5 * MM, mat(T, 0x111111), 0, 1.25 * MM, -L / 2)); g.add(box(T, w - 1.8 * MM, 0.9 * MM, L - 0.5 * MM, mat(T, 0x111111), 0, -1.25 * MM, -L / 2));   /* paredes da fenda */
        for (let i = 0; i < 10; i++) g.add(box(T, 0.3 * MM, 0.12 * MM, 6 * MM, ouro(T), (-4.5 + i) * MM * 1.0, 0.75 * MM, -L / 2));   /* 10 em cima */
        for (let i = 0; i < 9; i++) g.add(box(T, 0.3 * MM, 0.12 * MM, 6 * MM, ouro(T), (-4.0 + i) * MM * 1.0, -0.75 * MM, -L / 2));  /* 9 embaixo */
        const c = capa(T, 21 * MM, 9 * MM, 24 * MM, 0.72, mat(T, 0x1b1b1b)); c.position.z = 12 * MM; g.add(c);
        for (let i = 0; i < 6; i++) g.add(box(T, 0.6 * MM, 0.5 * MM, 12 * MM, mat(T, 0x2a2a2a), (-5 + i * 2) * MM, 4.4 * MM, 12 * MM));   /* frisos de pegar */
        alivio(T, g, 24 * MM, 10 * MM, 3.0 * MM, 4.4 * MM, mat(T, 0x1b1b1b), 4);
        g.userData.compPlugue = 0.034; return g;
      }
      case 'dp': {   /* DisplayPort macho 16,1 × 4,76 mm: um canto chanfrado, 20 contatos, garras de trava + botão */
        const w = 16.1 * MM, h = 4.76 * MM, L = 9.4 * MM;
        g.add(casca(T, contorno(T, w, h, [0, 0, 0, 1.8 * MM]), contorno(T, w - 0.5 * MM, h - 0.5 * MM, [0, 0, 0, 1.6 * MM]), L, metal(T), -L));
        g.add(box(T, w - 0.8 * MM, 0.9 * MM, L - 0.5 * MM, mat(T, 0x111111), 0.3 * MM, 1.3 * MM, -L / 2)); g.add(box(T, w - 2.4 * MM, 0.9 * MM, L - 0.5 * MM, mat(T, 0x111111), 0.6 * MM, -1.3 * MM, -L / 2));
        for (let i = 0; i < 10; i++) { g.add(box(T, 0.35 * MM, 0.12 * MM, 6 * MM, ouro(T), (-5.4 + i * 1.2) * MM, 0.8 * MM, -L / 2)); g.add(box(T, 0.35 * MM, 0.12 * MM, 6 * MM, ouro(T), (-4.8 + i * 1.2) * MM, -0.8 * MM, -L / 2)); }
        [-1, 1].forEach((s) => { g.add(box(T, 1.2 * MM, 0.8 * MM, 2.0 * MM, metal(T), s * 5.6 * MM, h / 2 + 0.3 * MM, -7.6 * MM)); g.add(box(T, 1.2 * MM, 0.5 * MM, 8 * MM, metal(T), s * 5.6 * MM, h / 2 + 0.15 * MM, -3.2 * MM)); });   /* garras de trava (ganchos) */
        const c = capa(T, 20 * MM, 9.5 * MM, 26 * MM, 0.72, mat(T, 0x1b1b1b)); c.position.z = 13 * MM; g.add(c);
        g.add(box(T, 9 * MM, 1.2 * MM, 7 * MM, mat(T, 0x2a2a2a), 0, 4.9 * MM, 8 * MM));   /* botão de soltar */
        alivio(T, g, 26 * MM, 10 * MM, 3.0 * MM, 4.4 * MM, mat(T, 0x1b1b1b), 4);
        g.userData.compPlugue = 0.036; return g;
      }
      case 'rj45': {   /* RJ45 macho 8P8C: corpo transparente, 8 lâminas, fios T568B, trava embaixo, bota */
        const w = 11.68 * MM, h = 8.0 * MM, L = 21 * MM, z0 = -14 * MM;
        const corpo = new T.Mesh(new T.BoxGeometry(w, h, L), vidroCla(T)); corpo.position.set(0, 0.8 * MM, z0 + L / 2); corpo.renderOrder = 3; g.add(corpo);
        for (let i = 0; i < 8; i++) g.add(box(T, 0.3 * MM, 1.6 * MM, 3.2 * MM, ouro(T), (i - 3.5) * 1.02 * MM, 4.2 * MM, z0 + 1.9 * MM));   /* lâminas dos contatos */
        const T568B = [0xf6c48f, 0xf97316, 0xb7e4b5, 0x2563eb, 0xbfdbfe, 0x16a34a, 0xd6b38a, 0x7c4a1d];
        T568B.forEach((c2, i) => g.add(cilZ(T, 0.45 * MM, 0.45 * MM, 12 * MM, 6, mat(T, c2), (i - 3.5) * 1.02 * MM, 2.3 * MM, z0 + 9 * MM)));   /* 8 fios na ordem T568B */
        g.add(box(T, w - 1 * MM, 1.0 * MM, 4 * MM, vidroCla(T), 0, -0.8 * MM, z0 + 12 * MM));   /* cunha que prende a capa do cabo */
        const lg = new T.Mesh(new T.BoxGeometry(6.0 * MM, 0.8 * MM, 12 * MM), vidroCla(T)); lg.rotation.x = -0.18; lg.position.set(0, -4.4 * MM, z0 + 7 * MM); g.add(lg);   /* lingueta da trava */
        g.add(box(T, 6.0 * MM, 1.6 * MM, 1.2 * MM, vidroCla(T), 0, -3.6 * MM, z0 + 2.4 * MM));   /* dente que prende na porta */
        const bota = capa(T, 13.5 * MM, 11 * MM, 16 * MM, 0.5, mat(T, op.cor || 0x2f7fd1)); bota.position.z = z0 + L + 6 * MM; g.add(bota);
        alivio(T, g, z0 + L + 14 * MM, 6 * MM, 2.8 * MM, 3.4 * MM, mat(T, op.cor || 0x2f7fd1), 3);
        g.userData.compPlugue = (z0 + L + 20 * MM); return g;
      }
      case 'p2': {   /* P2 3,5 mm TRS: ponta, anel e corpo com os isolantes pretos; capa */
        const r = 1.75 * MM; g.add(cilZ(T, r * 0.65, r, 2.2 * MM, 14, metal(T), 0, 0, -13.0 * MM)); g.add(cilZ(T, r * 0.98, r * 0.98, 1.0 * MM, 14, mat(T, 0x0b0b0b), 0, 0, -11.4 * MM));
        g.add(cilZ(T, r, r, 3.6 * MM, 14, metal(T), 0, 0, -9.1 * MM)); g.add(cilZ(T, r * 0.98, r * 0.98, 1.0 * MM, 14, mat(T, 0x0b0b0b), 0, 0, -6.8 * MM)); g.add(cilZ(T, r, r, 6.3 * MM, 14, metal(T), 0, 0, -3.15 * MM));
        g.add(cilZ(T, 3.8 * MM, 3.4 * MM, 14 * MM, 16, mat(T, op.cor || 0x2e7d32), 0, 0, 7 * MM));
        alivio(T, g, 14 * MM, 8 * MM, 1.8 * MM, 2.8 * MM, mat(T, op.cor || 0x2e7d32), 3);
        g.userData.compPlugue = 0.022; return g;
      }
      case 'usbc': {   /* USB-C macho 8,25 × 2,4 mm (estádio), 6,65 mm de encaixe */
        const s = new T.Shape(), w = 8.25 * MM, h = 2.4 * MM, r = h / 2; s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.absarc(w / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2); s.lineTo(-w / 2 + r, h / 2); s.absarc(-w / 2 + r, 0, r, Math.PI / 2, Math.PI * 1.5);
        g.add(macico(T, s, 6.65 * MM, metal(T), -6.65 * MM)); g.add(box(T, 6.0 * MM, 0.5 * MM, 0.4 * MM, mat(T, 0x050506), 0, 0, -6.7 * MM));
        const c = capa(T, 12 * MM, 6.5 * MM, 20 * MM, 0.75, mat(T, 0xd8d8d8)); c.position.z = 10 * MM; g.add(c);
        alivio(T, g, 20 * MM, 8 * MM, 1.8 * MM, 2.8 * MM, mat(T, 0xd8d8d8), 3);
        g.userData.compPlugue = 0.03; return g;
      }
      case 'ps2': {
        const cor = op.cor || 0x7c3aed, comp = 20 * MM;
        g.add(cilZ(T, 4.6 * MM, 4.6 * MM, 6 * MM, 24, metal(T), 0, 0, -3 * MM));                                    /* blindagem que entra na porta */
        g.add(cilZ(T, 3.6 * MM, 3.6 * MM, 0.4 * MM, 20, mat(T, 0x111111), 0, 0, -6.1 * MM));
        [[-2.0, 1.3], [2.0, 1.3], [-3.0, -0.6], [3.0, -0.6], [-1.3, -2.6], [1.3, -2.6]].forEach(([x, y]) => g.add(cilZ(T, 0.4 * MM, 0.4 * MM, 1.4 * MM, 6, ouro(T), x * MM, y * MM, -6.6 * MM)));
        g.add(box(T, 1.6 * MM, 1.4 * MM, 6 * MM, metal(T), 0, 4.9 * MM, -3 * MM));                                    /* chave (guia) */
        [-1, 1].forEach((s) => g.add(box(T, 1.0 * MM, 0.3 * MM, 3 * MM, metal(T), s * 3.3 * MM, -3.4 * MM, -2.0 * MM)));   /* molas de aterramento */
        g.add(cilZ(T, 6.8 * MM, 6.8 * MM, comp, 28, mat(T, cor), 0, 0, comp / 2));
        g.add(box(T, 2.5 * MM, 0.6 * MM, 6 * MM, mat(T, 0x5b21b6), 0, 6.8 * MM, 4 * MM));                              /* marca de "para cima" */
        alivio(T, g, comp, 12 * MM, 2.6 * MM, 4.4 * MM, mat(T, cor), 5);
        g.userData.compPlugue = comp + 0.013; return g;
      }
      case 'usbb': {   /* USB 3.0 tipo B (case de HD externo) */
        const s = new T.Shape(); s.moveTo(-6 * MM, -5.5 * MM); s.lineTo(6 * MM, -5.5 * MM); s.lineTo(6 * MM, 2.3 * MM); s.lineTo(4 * MM, 2.3 * MM); s.lineTo(4 * MM, 5.5 * MM); s.lineTo(-4 * MM, 5.5 * MM); s.lineTo(-4 * MM, 2.3 * MM); s.lineTo(-6 * MM, 2.3 * MM); s.closePath();
        const sh = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 10 * MM, bevelEnabled: false }), metal(T)); sh.position.z = -10 * MM; g.add(sh);
        const ins = new T.Mesh(new T.ExtrudeGeometry(s, { depth: 0.4 * MM, bevelEnabled: false }), mat(T, 0x1d4ed8)); ins.scale.set(0.86, 0.86, 1); ins.position.z = -10.2 * MM; g.add(ins);
        const corpo = new T.Mesh(new T.BoxGeometry(15 * MM, 13 * MM, 26 * MM), mat(T, 0x141414)); corpo.position.z = 13 * MM; g.add(corpo);
        alivio(T, g, 26 * MM, 8 * MM, 2.4 * MM, 3.6 * MM, mat(T, 0x141414), 3);
        g.userData.compPlugue = 0.036; return g;
      }
      default: return null;
    }
  }
  window.PCPlugues = { criar };
})();
