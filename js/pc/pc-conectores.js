/* =====================================================================================================================
 * js/pc/pc-conectores.js — [280ª rodada, 23/10/2026] CONECTORES DETALHADOS (window.PCConectores)
 *
 * Pedido: "As conexões USB/HDMI/DISPLAY PORT, VGA, DVI, serial, paralela, MICROFONE, ALTO FALANTE, REDE e outras devem ter formatos e detalhes
 * (não apenas uma caixa volumétrica)."
 *
 * Cada conector é um grupo com a FACE virada para −z (para fora da traseira) e o corpo entrando em +z, nas medidas das normas:
 *   • USB-A 12,5 × 5,12 mm: carcaça metálica oca, língua de plástico (azul = USB 3.x, preta = 2.0) e as janelas das travas;
 *   • USB-C 8,34 × 2,56 mm: boca em "estádio" (cantos redondos) com a língua central;
 *   • HDMI tipo A 14 × 4,55 mm: carcaça com os dois chanfros de baixo + língua;
 *   • DisplayPort 16,1 × 4,76 mm: um só chanfro (assimétrico) + língua;
 *   • VGA DE-15 fêmea: carcaça em "D" (trapézio), isolante azul com 15 furos em 3 fileiras, flange e 2 colunas sextavadas (4-40, 25 mm);
 *   • DVI-I fêmea: isolante branco com 24 furos (3 × 8) + lâmina chata e 4 furos analógicos, flange e parafusos;
 *   • SERIAL DB-9 macho (verde-azulado PC99) e PARALELA DB-25 fêmea (vinho PC99);
 *   • PS/2 mini-DIN 6 (roxo = teclado, verde = mouse) com a chave e os 6 furos;
 *   • P2 3,5 mm: anel colorido (verde-limão = alto-falante, rosa = microfone, azul = entrada de linha) e o furo;
 *   • RJ45 8P8C: boca com o rasgo da trava, 8 contatos dourados, 2 LEDs (verde/âmbar) e blindagem;
 *   • IEC C14 (entrada de força): rebaixo com os cantos de cima chanfrados e as 3 lâminas.
 * [297ª rodada, 28/10/2026] "Observe formatos, medidas, saliências, detalhes nos conectores macho e fêmea de cada um [...] implemente os detalhes
 * nas conexões da placa mãe": contatos nas línguas (USB 4 + 5, HDMI 19, DisplayPort 20), molas de aterramento, janelas das garras do DP,
 * covinhas da carcaça do DB-9 macho, fenda em cruz do DVI-I (o.variante 'dvi-d' = só a fenda reta). Os plugues que encaixam aqui estão em
 * js/pc/pc-plugues-detalhados.js.
 * [300ª rodada, 29/10/2026] VGA, serial e paralela com o "D" de cantos arredondados (macho e fêmea) — js/pc/pc-dsub-formas.js.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MM = 0.001;
  /** contorno de retângulo com chanfros (cantos: [se, sd, id, ie] em mm) */
  function contorno(T, w, h, ch, raio) {
    const s = new T.Shape(), x0 = -w / 2, x1 = w / 2, y0 = -h / 2, y1 = h / 2, [a, b, c, d] = ch || [0, 0, 0, 0];
    if (raio) { const r = Math.min(raio, h / 2, w / 2); s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.absarc(x1 - r, y0 + r, r, -Math.PI / 2, 0); s.lineTo(x1, y1 - r); s.absarc(x1 - r, y1 - r, r, 0, Math.PI / 2); s.lineTo(x0 + r, y1); s.absarc(x0 + r, y1 - r, r, Math.PI / 2, Math.PI); s.lineTo(x0, y0 + r); s.absarc(x0 + r, y0 + r, r, Math.PI, Math.PI * 1.5); return s; }
    s.moveTo(x0 + d, y0); s.lineTo(x1 - c, y0); s.lineTo(x1, y0 + c); s.lineTo(x1, y1 - b); s.lineTo(x1 - b, y1); s.lineTo(x0 + a, y1); s.lineTo(x0, y1 - a); s.lineTo(x0, y0 + d); s.closePath(); return s;
  }
  function trapezio(T, wT, wB, h, r) { const s = new T.Shape(); s.moveTo(-wB / 2, -h / 2); s.lineTo(wB / 2, -h / 2); s.lineTo(wT / 2, h / 2); s.lineTo(-wT / 2, h / 2); s.closePath(); return s; }
  /** casca: contorno externo com o mesmo contorno encolhido como furo, extrudada na profundidade */
  function casca(T, mat, ext, int, prof) { const s = ext.clone ? ext : ext; const furo = new T.Path(int.getPoints(16)); s.holes.push(furo); const g = new T.ExtrudeGeometry(s, { depth: prof, bevelEnabled: false, curveSegments: 10 }); return new T.Mesh(g, mat); }
  /** [299ª] anel plano (coroa) virado para −z: o anel colorido do P2 e a face do PS/2 eram DISCOS cheios por cima da boca (o furo sumia) */
  function coroa(T, mat, rOut, rIn, esp) { const s = new T.Shape(); s.absarc(0, 0, rOut, 0, Math.PI * 2, false); const f = new T.Path(); f.absarc(0, 0, rIn, 0, Math.PI * 2, true); s.holes.push(f); const m = new T.Mesh(new T.ExtrudeGeometry(s, { depth: esp, bevelEnabled: false, curveSegments: 28 }), mat); return m; }
  const placa = (T, mat, w, h, z, x, y) => { const m = new T.Mesh(new T.BoxGeometry(w, h, z), mat); m.position.set(x || 0, y || 0, z / 2); return m; };
  function furos(T, g, mat, pts, r, z) { const geo = new T.CylinderGeometry(r, r, 0.0004, 8); geo.rotateX(Math.PI / 2); pts.forEach(([x, y]) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); }); }
  function colunas(T, g, mk, dx) { [-dx, dx].forEach((x) => { const m = new T.Mesh(new T.CylinderGeometry(2.4 * MM, 2.4 * MM, 4.6 * MM, 6), mk(0xb8bdc4, { metalness: 0.85, roughness: 0.3 })); m.rotation.x = Math.PI / 2; m.position.set(x, 0, -2.3 * MM); g.add(m); const f = new T.Mesh(new T.CylinderGeometry(1.4 * MM, 1.4 * MM, 0.3 * MM, 10), mk(0x111111)); f.rotation.x = Math.PI / 2; f.position.set(x, 0, -4.65 * MM); g.add(f); }); }
  /**
   * criar(T, mk, tipo, { ativa, prof, cor }) → Group (face em z = 0 virada para −z; corpo até +prof)
   * mk(cor, extra) é a fábrica de material do pc-3d.
   */
  function criar(T, mk, tipo, o) {
    o = o || {}; const g = new T.Group(), P = (o.prof || 0.012), at = o.ativa !== false, met = mk(0xc9ced4, { metalness: 0.85, roughness: 0.28 }), preto = mk(0x0d0d0f), escuro = mk(0x050506);
    const face = (m) => { m.position.z += 0; g.add(m); return m; };
    const fundo = (w, h) => { const m = new T.Mesh(new T.BoxGeometry(w, h, 0.0006), escuro); m.position.z = P * 0.85; g.add(m); };
    switch (tipo) {
      case 'usb': { const w = 12.5 * MM, h = 5.12 * MM; const c = casca(T, met, contorno(T, w, h), contorno(T, w - 0.6 * MM, h - 0.6 * MM), P); c.position.z = 0; face(c); fundo(w, h);
        const tg = new T.Mesh(new T.BoxGeometry(11 * MM, 1.84 * MM, P * 0.8), mk(o.usb3 === false ? 0x111111 : (o.cor != null ? o.cor : 0x1d4ed8))); tg.position.set(0, 0.95 * MM, P * 0.42); g.add(tg);
        [-3.5, 3.5].forEach((x) => { const j = new T.Mesh(new T.BoxGeometry(1.6 * MM, 0.35 * MM, 2 * MM), escuro); j.position.set(x * MM, h / 2 - 0.1 * MM, 2.2 * MM); g.add(j); });
        /* [297ª] contatos na face de baixo da língua: 4 molas (USB 2.0; VBUS e GND mais compridos) e, no USB 3.x, + 5 contatos SuperSpeed lá no fundo */
        const au = mk(0xd4af37, { metalness: 0.9, roughness: 0.25 }); for (let i = 0; i < 4; i++) { const ct = new T.Mesh(new T.BoxGeometry(1.0 * MM, 0.12 * MM, (i === 0 || i === 3 ? 6.5 : 5.5) * MM), au); ct.position.set((-3.5 + i * 2.33) * MM, 0.0, P * 0.42 + (i === 0 || i === 3 ? -0.5 : 0) * MM); g.add(ct); }
        if (o.usb3 !== false && o.cor !== 0x111111) for (let i = 0; i < 5; i++) { const ct = new T.Mesh(new T.BoxGeometry(0.75 * MM, 0.15 * MM, 1.6 * MM), au); ct.position.set((-4.0 + i * 2.0) * MM, 0.0, P * 0.42 - 3.2 * MM); g.add(ct); }
        [-1, 1].forEach((sx) => { const ml = new T.Mesh(new T.BoxGeometry(1.2 * MM, 0.25 * MM, 2.6 * MM), met); ml.rotation.x = 0.25; ml.position.set(sx * 4.6 * MM, -h / 2 + 0.45 * MM, 1.6 * MM); g.add(ml); });   /* molas de aterramento embaixo */
        break; }
      case 'usbc': { const w = 8.34 * MM, h = 2.56 * MM; face(casca(T, met, contorno(T, w, h, null, h / 2), contorno(T, w - 0.5 * MM, h - 0.5 * MM, null, h / 2 - 0.25 * MM), P)); fundo(w, h); const tg = new T.Mesh(new T.BoxGeometry(6.7 * MM, 0.7 * MM, P * 0.8), mk(0x111111)); tg.position.set(0, 0, P * 0.45); g.add(tg); break; }
      case 'hdmi': { const w = 14 * MM, h = 4.55 * MM; face(casca(T, met, contorno(T, w, h, [0, 0, 1.3 * MM, 1.3 * MM]), contorno(T, w - 0.6 * MM, h - 0.6 * MM, [0, 0, 1.1 * MM, 1.1 * MM]), P)); fundo(w, h); const tg = new T.Mesh(new T.BoxGeometry(10.4 * MM, 1.0 * MM, P * 0.8), preto); tg.position.set(0, 0.45 * MM, P * 0.45); g.add(tg);
        /* [297ª] 19 contatos na língua (10 em cima, 9 embaixo, alternados) e as molas de aterramento na carcaça */
        { const au = mk(0xd4af37, { metalness: 0.9, roughness: 0.25 }); for (let i = 0; i < 10; i++) { const c1 = new T.Mesh(new T.BoxGeometry(0.28 * MM, 0.1 * MM, P * 0.6), au); c1.position.set((-4.5 + i) * MM, 0.98 * MM, P * 0.45); g.add(c1); } for (let i = 0; i < 9; i++) { const c2 = new T.Mesh(new T.BoxGeometry(0.28 * MM, 0.1 * MM, P * 0.6), au); c2.position.set((-4.0 + i) * MM, -0.08 * MM, P * 0.45); g.add(c2); } }
        [-1, 1].forEach((sx) => { const ml = new T.Mesh(new T.BoxGeometry(1.4 * MM, 0.25 * MM, 2.2 * MM), met); ml.rotation.x = -0.25; ml.position.set(sx * 4.2 * MM, h / 2 - 0.4 * MM, 1.4 * MM); g.add(ml); });
        break; }
      case 'dp': { const w = 16.1 * MM, h = 4.76 * MM; face(casca(T, met, contorno(T, w, h, [0, 0, 0, 1.8 * MM]), contorno(T, w - 0.6 * MM, h - 0.6 * MM, [0, 0, 0, 1.6 * MM]), P)); fundo(w, h); const tg = new T.Mesh(new T.BoxGeometry(11.6 * MM, 1.0 * MM, P * 0.8), preto); tg.position.set(0.6 * MM, 0.35 * MM, P * 0.45); g.add(tg);
        /* [297ª] 20 contatos (10 + 10) na língua e as 2 janelas onde entram as garras do plugue */
        { const au = mk(0xd4af37, { metalness: 0.9, roughness: 0.25 }); for (let i = 0; i < 10; i++) [0.9, -0.2].forEach((y, k) => { const c1 = new T.Mesh(new T.BoxGeometry(0.32 * MM, 0.1 * MM, P * 0.6), au); c1.position.set((-4.8 + i * 1.08 + k * 0.54 + 0.6) * MM, y * MM, P * 0.45); g.add(c1); }); }
        [-1, 1].forEach((sx) => { const j = new T.Mesh(new T.BoxGeometry(1.4 * MM, 0.35 * MM, 2.0 * MM), escuro); j.position.set(sx * 5.6 * MM, h / 2 - 0.1 * MM, 2.2 * MM); g.add(j); });
        break; }
      case 'vga': case 'serial': case 'paralela': {
        /* [300ª] "Os conectores VGA, DB25 e RS232 devem ter arredondamentos nos cantos, assim como o DVI já tem. Pesquise sobre eles e refine seus
           modelos e formatos (macho e fêmea)." — o "D" de cantos arredondados, medidas das cascas E/B, soquetes chanfrados, pinos de ponta
           redonda, ressalto da flange e colunas sextavadas: js/pc/pc-dsub-formas.js (o desenho antigo abaixo fica só como reserva) */
        if (window.PCDsub && PCDsub.porta(T, mk, tipo, o, g)) break;
        const D = tipo === 'paralela' ? { wT: 38.96, wB: 36.4, h: 7.9, fl: 53, fh: 12.5, col: 23.5, cor: 0x7a1f3d, n: [13, 12], femea: true } : tipo === 'serial' ? { wT: 16.9, wB: 14.6, h: 7.9, fl: 31, fh: 12.5, col: 12.5, cor: 0x0f766e, n: [5, 4], femea: false } : { wT: 16.9, wB: 14.6, h: 8.3, fl: 31, fh: 12.5, col: 12.5, cor: 0x1d3f8a, n: [5, 5, 5], femea: true };
        g.add(placa(T, met, D.fl * MM, D.fh * MM, 0.6 * MM));   /* flange */
        const sh = casca(T, met, trapezio(T, D.wT * MM, D.wB * MM, D.h * MM), trapezio(T, (D.wT - 1) * MM, (D.wB - 1) * MM, (D.h - 1) * MM), 6 * MM); sh.position.z = -5.4 * MM; g.add(sh);
        const ins = new T.Mesh(new T.ExtrudeGeometry(trapezio(T, (D.wT - 1.1) * MM, (D.wB - 1.1) * MM, (D.h - 1.1) * MM), { depth: P, bevelEnabled: false }), mk(D.cor)); ins.position.z = D.femea ? -4.6 * MM : -1.0 * MM; g.add(ins);
        const pts = []; const linhas = D.n; linhas.forEach((k, r) => { const yy = ((linhas.length - 1) / 2 - r) * (linhas.length === 3 ? 2.01 : 2.84) * MM, passo = linhas.length === 3 ? 2.29 : 2.77; for (let i = 0; i < k; i++) pts.push([(i - (k - 1) / 2) * passo * MM - (linhas.length === 3 && r === 1 ? 1.14 * MM : 0), yy]); });
        /* [297ª] macho (serial): covinhas de aterramento na carcaça em D */
        if (!D.femea) [-1, 1].forEach((sy) => [-0.25, 0.25].forEach((f) => { const cv = new T.Mesh(new T.BoxGeometry(1.2 * MM, 0.35 * MM, 1.4 * MM), met); cv.position.set(f * D.wT * MM, sy * (D.h / 2 + 0.05) * MM, -3.6 * MM); g.add(cv); }));
        if (D.femea) furos(T, g, escuro, pts, 0.55 * MM, -4.82 * MM); else pts.forEach(([x, y]) => { const pn = new T.Mesh(new T.CylinderGeometry(0.5 * MM, 0.5 * MM, 4 * MM, 8), mk(0xd4af37, { metalness: 0.9, roughness: 0.25 })); pn.rotation.x = Math.PI / 2; pn.position.set(x, y, -3.0 * MM); g.add(pn); });
        colunas(T, g, mk, D.col / 2 * MM); break; }
      case 'dvi': {
        g.add(placa(T, met, 39 * MM, 13.5 * MM, 0.6 * MM)); const sh = casca(T, met, contorno(T, 26.5 * MM, 8.7 * MM, [1.6 * MM, 1.6 * MM, 1.6 * MM, 1.6 * MM]), contorno(T, 25.5 * MM, 7.7 * MM, [1.3 * MM, 1.3 * MM, 1.3 * MM, 1.3 * MM]), 5 * MM); sh.position.z = -4.4 * MM; g.add(sh);
        const ins = new T.Mesh(new T.BoxGeometry(25.2 * MM, 7.4 * MM, P), mk(0xf2f2ee)); ins.position.z = -3.8 * MM + P / 2; g.add(ins);
        const pts = []; for (let r = 0; r < 3; r++) for (let i = 0; i < 8; i++) pts.push([(-11.5 + i * 1.905 * 1.0 - 1.5) * MM, (1.9 - r * 1.9) * MM]); furos(T, g, escuro, pts, 0.5 * MM, -3.85 * MM);
        const bl = new T.Mesh(new T.BoxGeometry(4.2 * MM, 0.8 * MM, 0.3 * MM), escuro); bl.position.set(9.5 * MM, 0, -3.85 * MM); g.add(bl);
        /* [297ª] DVI-I: a fenda da lâmina é uma CRUZ ("+") com os 4 furos analógicos (C1–C4) em volta; DVI-D: só a fenda reta (24 + 1) */
        if (o.variante !== 'dvi-d') { const vt = new T.Mesh(new T.BoxGeometry(0.8 * MM, 3.0 * MM, 0.3 * MM), escuro); vt.position.set(9.5 * MM, 0, -3.85 * MM); g.add(vt); furos(T, g, escuro, [[8.3 * MM, 1.9 * MM], [10.7 * MM, 1.9 * MM], [8.3 * MM, -1.9 * MM], [10.7 * MM, -1.9 * MM]], 0.5 * MM, -3.85 * MM); }
        colunas(T, g, mk, 16.25 * MM); break; }
      case 'ps2': { const r = 4.75 * MM, cor = o.cor != null ? o.cor : 0x6b21a8; const anel = coroa(T, mk(cor), r + 0.8 * MM, r, 1.0 * MM); anel.position.z = -1.0 * MM; g.add(anel);   /* [299ª] coroa (antes um disco tampando a boca) */
        { const sb = coroa(T, met, r + 0.05 * MM, r - 0.35 * MM, 0.5 * MM); sb.position.z = -0.2 * MM; g.add(sb); }   /* borda da blindagem metálica aparecendo na boca */
        const cv = new T.Mesh(new T.CylinderGeometry(r, r, P, 28, 1, true), met); cv.rotation.x = Math.PI / 2; cv.position.z = P / 2; g.add(cv); const ins = new T.Mesh(new T.CylinderGeometry(r - 0.8 * MM, r - 0.8 * MM, P * 0.6, 24), mk(cor)); ins.rotation.x = Math.PI / 2; ins.position.z = P * 0.5; g.add(ins);
        furos(T, g, escuro, [[-2.0, 1.3], [2.0, 1.3], [-3.0, -0.6], [3.0, -0.6], [-1.3, -2.6], [1.3, -2.6]].map(([x, y]) => [x * MM, y * MM]), 0.45 * MM, P * 0.2 - 0.0002); const ch = new T.Mesh(new T.BoxGeometry(1.4 * MM, 1.4 * MM, 0.4 * MM), escuro); ch.position.set(0, -3.4 * MM, P * 0.2 - 0.0002); g.add(ch); break; }
      case 'svideo': {   /* [296ª] S-Video (mini-DIN 4, na placa de vídeo das fotos): isolante preto com 4 furos, a chave retangular e a blindagem redonda */
        const r = 4.6 * MM; const cv = new T.Mesh(new T.CylinderGeometry(r, r, P, 24, 1, true), met); cv.rotation.x = Math.PI / 2; cv.position.z = P / 2; g.add(cv);
        const ins = new T.Mesh(new T.CylinderGeometry(r - 0.7 * MM, r - 0.7 * MM, P * 0.6, 24), mk(0x111111)); ins.rotation.x = Math.PI / 2; ins.position.z = P * 0.5; g.add(ins);
        const fl = new T.Mesh(new T.CylinderGeometry(r + 1.4 * MM, r + 1.4 * MM, 0.8 * MM, 24), mk(0x0d0d0f)); fl.rotation.x = Math.PI / 2; fl.position.z = -0.4 * MM; g.add(fl);
        furos(T, g, escuro, [[-1.7, 0.9], [1.7, 0.9], [-1.2, -1.8], [1.2, -1.8]].map(([x, y]) => [x * MM, y * MM]), 0.45 * MM, P * 0.2 - 0.0002);
        const ch = new T.Mesh(new T.BoxGeometry(2.2 * MM, 1.2 * MM, 0.4 * MM), escuro); ch.position.set(0, 3.0 * MM, P * 0.2 - 0.0002); g.add(ch); break; }
      case 'p2': { const cor = o.cor != null ? o.cor : 0x84cc16; const anel = coroa(T, mk(cor), 3.2 * MM, 1.85 * MM, 1.2 * MM); anel.position.z = -1.0 * MM; g.add(anel);   /* [299ª] coroa colorida em volta do furo de 3,5 mm (antes o disco tampava o furo) */
        { const ct = new T.Mesh(new T.BoxGeometry(0.6 * MM, 1.2 * MM, P * 0.5), mk(0xc9ced4, { metalness: 0.85, roughness: 0.3 })); ct.position.set(0, 1.25 * MM, P * 0.45); g.add(ct); }   /* lâmina de contato (ponta) lá dentro */ const cv = new T.Mesh(new T.CylinderGeometry(1.8 * MM, 1.8 * MM, P, 20, 1, true), mk(0x111111)); cv.rotation.x = Math.PI / 2; cv.position.z = P / 2 - 0.9 * MM; g.add(cv); const fd = new T.Mesh(new T.CylinderGeometry(1.75 * MM, 1.75 * MM, 0.2 * MM, 20), escuro); fd.rotation.x = Math.PI / 2; fd.position.z = P * 0.8; g.add(fd); const corpo = new T.Mesh(new T.BoxGeometry(6.5 * MM, 6.5 * MM, P * 0.9), mk(0x1a1a1a)); corpo.position.z = P * 0.5; g.add(corpo); break; }
      case 'rj45': { const w = 15.9 * MM, h = 13.5 * MM; face(casca(T, met, contorno(T, w, h), contorno(T, 11.7 * MM, 10.3 * MM), P)); const fd = new T.Mesh(new T.BoxGeometry(11.7 * MM, 10.3 * MM, 0.5 * MM), mk(0x1a1a1a)); fd.position.z = P * 0.9; g.add(fd);
        const tr = new T.Mesh(new T.BoxGeometry(5.8 * MM, 3.2 * MM, P * 0.8), mk(0x0d0d0f)); tr.position.set(0, -5.2 * MM, P * 0.45); g.add(tr);   /* rasgo da trava */
        for (let i = 0; i < 8; i++) { const ct = new T.Mesh(new T.BoxGeometry(0.4 * MM, 0.4 * MM, P * 0.7), mk(0xd4af37, { metalness: 0.9, roughness: 0.25 })); ct.position.set((i - 3.5) * 1.02 * MM, 4.6 * MM, P * 0.5); ct.rotation.x = 0.35; g.add(ct); }
        [[-1, 0x22c55e], [1, 0xf59e0b]].forEach(([k, cor]) => { const l = new T.Mesh(new T.BoxGeometry(2.6 * MM, 1.6 * MM, 0.6 * MM), at ? new T.MeshBasicMaterial({ color: cor }) : mk(0x2a2a2a)); l.position.set(k * 5.6 * MM, 5.6 * MM, -0.2 * MM); g.add(l); }); break; }
      case 'ac': { const w = 24 * MM, h = 16 * MM; const shM = contorno(T, w + 4 * MM, h + 4 * MM, [3.5 * MM, 3.5 * MM, 0, 0]); shM.holes.push(new T.Path(contorno(T, w, h, [3.2 * MM, 3.2 * MM, 0, 0]).getPoints(12)));   /* [299ª] moldura VAZADA (antes uma placa cheia tampava o rebaixo e as lâminas) */
        const mold = new T.Mesh(new T.ExtrudeGeometry(shM, { depth: 1 * MM, bevelEnabled: false }), mk(0x111111)); mold.position.z = -1 * MM; g.add(mold);
        const rb = casca(T, mk(0x0a0a0a), contorno(T, w, h, [3.2 * MM, 3.2 * MM, 0, 0]), contorno(T, w - 1.5 * MM, h - 1.5 * MM, [2.8 * MM, 2.8 * MM, 0, 0]), P); g.add(rb); const fd = new T.Mesh(new T.BoxGeometry(w - 1.5 * MM, h - 1.5 * MM, 0.5 * MM), mk(0x161616)); fd.position.z = P * 0.85; g.add(fd);
        [[-7 * MM, -2 * MM], [7 * MM, -2 * MM], [0, 4 * MM]].forEach(([x, y]) => { const l = new T.Mesh(new T.BoxGeometry(2.0 * MM, 4.0 * MM, P * 0.7), mk(0xd8dde2, { metalness: 0.9, roughness: 0.25 })); l.position.set(x, y, P * 0.5); g.add(l); }); break; }
      default: { const m = new T.Mesh(new T.BoxGeometry(0.01, 0.006, P), mk(o.cor || 0x222222)); m.position.z = P / 2; g.add(m); }
    }
    if (!at) g.traverse((m) => { if (m.isMesh && m.material && m.material.color && !(m.material.isMeshBasicMaterial)) { m.material = m.material.clone(); m.material.color.multiplyScalar(0.55); } });
    return g;
  }
  /** orienta o grupo para a normal da porta: face (−z) → n */
  function orientar(gr, n) { gr.rotation.y = Math.atan2(-(n[0] || 0), -(n[2] == null ? -1 : n[2])); return gr; }
  window.PCConectores = { criar, orientar, contorno };
})();
