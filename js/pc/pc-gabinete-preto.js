/* =====================================================================================================================
 * js/pc/pc-gabinete-preto.js — [263ª rodada, 20/10/2026] Gabinete de casa PRETO das fotos (window.PCGabPreto), chamado pelo construirDesktop
 * de js/pc/pc-3d.js quando o gabinete tem estilo 'brilho' / grelhaTraseira 'redonda' / gaiola.
 *
 * Pedido (verbatim): "implemente este novo pc. Observe a estrutura interna os furos na carcaça, o posicionamento da fonte (em cima, atrás),
 * o painel frontal, a posição do SSD e driver de disco, além de todo o resto."
 *
 *   • FRENTE: moldura preta fosca de 18 mm; área das baias em preto brilhante com 2 tampas de 5,25" (a de cima é o gravador de DVD, com o
 *     botão de ejetar); baia de 3,5" com o LEITOR DE CARTÕES (XD, SD/MMC, CF, MS/MS Duo, LED verde, "Hi-SPEED"), a USB e os anéis rosa
 *     (microfone) e verde (fone); embaixo, faixa central brilhante com o logotipo aceso; POWER redondo com LED azul na coluna da direita;
 *     dois selos pequenos embaixo; frestas verticais nas laterais da moldura.
 *   • TRASEIRA: aço galvanizado; no lugar da ventoinha de 120 mm, grade de furos redondos (Ø 5 mm, passo 7 mm) com o anel prensado e os 4
 *     furos de fixação; etiqueta de código de barras; a fonte em cima tem a própria ventoinha de 80 mm com grade de arame (pc-pecas-detalhe).
 *   • DENTRO: bandeja galvanizada; GAIOLA DE BAIAS na frente (chapas laterais com rasgos e furos, prateleira) com o DVD na 1ª baia de 5,25",
 *     a 2ª vazia; SSD 2,5" num ADAPTADOR preto na 1ª baia de 3,5" (como nas fotos) e o HD 3,5" logo abaixo; cabos SATA VERMELHOS dos 4
 *     conectores do canto da placa até as baias; tomada de ar perfurada embaixo, atrás da moldura; placa com 4 slots DDR3 (azul/preto), 2 PCI
 *     brancos, bateria CR2032 e bipe; fundo com 2 grupos de 3 × 3 furos.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const _tx = {};
  function tex(T, chave, w, h, desenhar) {
    if (_tx[chave]) return _tx[chave]; const cv = document.createElement('canvas'); cv.width = w; cv.height = h; desenhar(cv.getContext('2d'), w, h);
    const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.userData = { compartilhado: true }; _tx[chave] = t; return t;
  }
  const brilho = (T, cor) => new T.MeshPhongMaterial({ color: cor, specular: 0x3a3d44, shininess: 95 });
  const plano = (T, map, w, h, basic) => new T.Mesh(new T.PlaneGeometry(w, h), basic ? new T.MeshBasicMaterial({ map, transparent: true, toneMapped: false }) : new T.MeshLambertMaterial({ map, transparent: true }));
  /** chapa galvanizada com furos redondos (furo r m, passo pa m), w × h m — para grades e tomadas de ar */
  function chapaFuros(T, chave, w, h, r, pa, fundo, furo, anel) {
    return tex(T, chave, Math.round(w * 1500), Math.round(h * 1500), (c, cw, ch) => {
      c.fillStyle = fundo; c.fillRect(0, 0, cw, ch); const k = 1500, R = r * k, P = pa * k; c.fillStyle = furo;
      const cx = cw / 2, cy = ch / 2, lim = anel ? Math.min(cw, ch) / 2 - P * 0.6 : 1e9;
      for (let j = 0, y = P / 2; y < ch - R; y += P * 0.866, j++) for (let x = P / 2 + (j % 2) * P / 2; x < cw - R; x += P) { if (Math.hypot(x - cx, y - cy) > lim) continue; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill(); }
      if (anel) { c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = P * 0.25; c.beginPath(); c.arc(cx, cy, lim + P * 0.35, 0, 7); c.stroke(); c.fillStyle = furo; [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => { c.beginPath(); c.arc(cx + a * cw * 0.43, cy + b * ch * 0.43, R * 1.2, 0, 7); c.fill(); }); }
    });
  }

  // ─────────────────────────── FRENTE ───────────────────────────
  function frente(X) {
    const { T, mk, add, caixa, pos, gab, lay, p } = X, { L, A, P } = lay, z = P / 2, fosco = 0x101114;
    add(pos(caixa(T, mk, L, A, 0.018, fosco), 0, A / 2, z - 0.009), 'frente');                                                         /* moldura */
    const yTopo = A - 0.012, hBaias = (gab.baias525 || 0) * 0.043 + 0.036;
    const pb = new T.Mesh(new T.BoxGeometry(L - 0.022, hBaias, 0.002), brilho(T, 0x07080a)); pb.position.set(0, yTopo - hBaias / 2, z + 0.001); add(pb, 'frente');
    for (let i = 0; i < (gab.baias525 || 0); i++) {
      if (p && (p.optico || [])[i]) continue;   /* [273ª] com o drive na baia, a frente é a do próprio drive (js/pc/pc-optico.js) */
      const y = A - 0.014 - i * 0.043 - 0.0205, t = new T.Mesh(new T.BoxGeometry(L - 0.034, 0.039, 0.003), brilho(T, 0x0b0c0f)); t.position.set(0, y, z + 0.0035); add(t, 'frente');
      add(pos(caixa(T, mk, L - 0.034, 0.0008, 0.0006, 0x2a2c31), 0, y + 0.0196, z + 0.0052), 'frente');
      add(pos(caixa(T, mk, 0.016, 0.0045, 0.0018, 0x1c1d21), L / 2 - 0.034, y - 0.012, z + 0.0055), 'frente');                           /* ejetar / fresta do botão */
    }
    /* baia de 3,5": leitor de cartões + USB + fone/microfone */
    const yR = lay.yFrente;
    add(pos(caixa(T, mk, L - 0.034, 0.03, 0.002, 0x0c0d10), 0, yR, z + 0.001), 'frente');
    const lt = tex(T, 'gabpreto_leitor', 512, 140, (c, w, h) => {
      c.fillStyle = '#0d0e11'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3a3d44'; c.lineWidth = 3; c.strokeRect(2, 2, w - 4, h - 4);
      const slot = (x, y, ww, hh, rot) => { c.fillStyle = '#000'; c.fillRect(x, y, ww, hh); c.fillStyle = '#5b5f66'; c.fillRect(x, y + hh - 3, ww, 3); c.fillStyle = '#d1d5db'; c.font = 'bold 15px Arial'; c.fillText(rot, x + ww / 2 - c.measureText(rot).width / 2, y - 6); };
      slot(20, 34, 92, 16, '▢ XD'); slot(170, 34, 130, 14, '▢ SD/MMC'); slot(20, 90, 200, 18, '▢ CF'); slot(260, 92, 120, 14, '▢ MS/MS Duo');
      c.fillStyle = '#22c55e'; c.beginPath(); c.arc(330, 40, 5, 0, 7); c.fill(); c.fillStyle = '#e5e7eb'; c.font = 'bold 18px Arial'; c.fillText('Hi-SPEED', 380, 72);
    });
    const pl = plano(T, lt, 0.095, 0.026); pl.position.set(-0.03, yR, z + 0.0022); add(pl, 'frente');
    const fr = gab.frontal || {}, xP2 = fr.xP2 != null ? fr.xP2 : 0.058;
    [[0xec4899, 0.007], [0x22c55e, -0.007]].forEach(([cor, dy]) => { const a = new T.Mesh(new T.TorusGeometry(0.0042, 0.0011, 6, 20), mk(cor)); a.position.set(xP2, yR + dy, z + 0.0026); add(a, 'frente'); if (dy > 0) add(pos(caixa(T, mk, 0.004, 0.004, 0.003, 0x050505), xP2, yR + dy, z + 0.0016), 'frente'); });
    /* parte de baixo: faixa central brilhante com o logotipo aceso */
    const hB = yR - 0.017 - 0.012, fx = new T.Mesh(new T.BoxGeometry(0.062, hB, 0.003), brilho(T, 0x08090b)); fx.position.set(0, 0.012 + hB / 2, z + 0.0015); add(fx, 'frente');
    [-1, 1].forEach((sx) => add(pos(caixa(T, mk, 0.0012, hB, 0.0006, 0x26282d), sx * 0.0315, 0.012 + hB / 2, z + 0.0032), 'frente'));
    add(pos(caixa(T, mk, L - 0.02, 0.0012, 0.0008, 0x26282d), 0, yR - 0.017, z + 0.0006), 'frente');
    const logo = tex(T, 'gabpreto_logo_' + (gab.marca || ''), 256, 96, (c, w, h) => { c.clearRect(0, 0, w, h); c.shadowColor = '#a78bfa'; c.shadowBlur = 16; c.fillStyle = '#ddd6fe'; c.font = 'bold 64px Arial Rounded MT Bold, Arial, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(gab.marca || 'Sino+', w / 2, h / 2 + 4); });
    const lg = plano(T, logo, 0.042, 0.016, true); lg.position.set(0, 0.052, z + 0.0032); add(lg, 'frente');
    /* selos genéricos (sem marcas) e frestas verticais nas laterais da moldura */
    [[-0.062, 0x1e293b, 0.016, 0.02], [0.062, 0x1d4ed8, 0.017, 0.021]].forEach(([x, cor, w, h]) => add(pos(caixa(T, mk, w, h, 0.0006, cor), x, 0.035, z + 0.0004), 'frente'));
    [-1, 1].forEach((sx) => { for (let y = 0.04; y < A * 0.72; y += 0.0125) add(pos(caixa(T, mk, 0.0012, 0.0032, 0.011, 0x040405), sx * (L / 2 + 0.0004), y, z - 0.009), 'frente'); });
  }

  // ─────────────────────────── TRASEIRA ───────────────────────────
  function traseira(X) {
    const { T, mk, add, caixa, pos, lay } = X, { P } = lay, zT = -P / 2 - 0.0006, lado = 0.115;
    /* [276ª] a grade de furos agora é recortada de verdade na chapa traseira (pc-3d.js) — vista por dentro e por fora; aqui fica só a etiqueta */
    void lado; void caixa;
    const bc = tex(T, 'gabpreto_cod', 256, 64, (c, w, h) => { c.fillStyle = '#f8fafc'; c.fillRect(0, 0, w, h); c.fillStyle = '#111'; for (let x = 10; x < w - 10; x += 3) if ((x * 7) % 5 < 3) c.fillRect(x, 8, (x % 4) + 1, 34); c.font = 'bold 13px monospace'; c.fillText('NS 1A385FL1S  110-240V', 10, 58); });
    const et = plano(T, bc, 0.046, 0.012); et.rotation.y = Math.PI; et.position.set(-0.022, lay.yT - 0.078 + 0.0575 + 0.0085, zT - 0.0004);   /* [276ª] entre a grade e a fonte, como na foto */ add(et, 'traseira');
  }

  // ─────────────────────────── INTERIOR ───────────────────────────
  function interior(X) {
    const { T, mk, add, caixa, cil, pos, gab, lay, p, d, tubo } = X, { L, A, P } = lay, galv = 0xa9aeb4, z0 = P / 2 - 0.018;
    add(pos(caixa(T, mk, 0.0008, A - 0.012, P - 0.04, galv), L / 2 - 0.0046, A / 2, -0.005), 'carcaca');                               /* bandeja da placa (lado de dentro) */
    /* gaiola: chapas laterais com rasgos, prateleira, trilhos */
    const yG0 = A - 0.014 - (gab.baias525 || 0) * 0.043 - 0.024, nS = gab.baias25 + gab.baias35, yBase = yG0 - (nS - 1) * 0.03 - 0.022, hC = A - 0.01 - yBase, prof = 0.175, zc = z0 - prof / 2;
    const tg = tex(T, 'gabpreto_gaiola', 350, 400, (c, w, h) => {
      c.fillStyle = '#aeb3b9'; c.fillRect(0, 0, w, h); c.fillStyle = '#1a1b1e';
      const rasgo = (x, y, ww, hh) => { c.beginPath(); c.roundRect ? c.roundRect(x, y, ww, hh, hh / 2) : c.rect(x, y, ww, hh); c.fill(); };
      for (let i = 0; i < 2; i++) { rasgo(40, 30 + i * 85, 90, 14); rasgo(210, 30 + i * 85, 90, 14); c.beginPath(); c.arc(160, 60 + i * 85, 9, 0, 7); c.fill(); }
      for (let i = 0; i < 3; i++) { rasgo(60, 210 + i * 58, 70, 10); c.beginPath(); c.arc(230, 215 + i * 58, 7, 0, 7); c.fill(); c.beginPath(); c.arc(280, 215 + i * 58, 7, 0, 7); c.fill(); }
      c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(0, 186, w, 4);
    });
    [-0.077, 0.073].forEach((x) => { const m = caixa(T, mk, 0.001, hC, prof, 0xffffff, { map: tg }); m.position.set(x, yBase + hC / 2, zc); add(m, 'carcaca'); });
    add(pos(caixa(T, mk, 0.15, 0.001, prof, galv), -0.002, A - 0.014 - (gab.baias525 || 0) * 0.043 - 0.003, zc), 'carcaca');           /* prateleira 5,25" / 3,5" */
    add(pos(caixa(T, mk, 0.15, 0.001, prof, galv), -0.002, yBase, zc), 'carcaca');
    for (let k = 0; k < nS; k++) [-0.0745, 0.0705].forEach((x) => add(pos(caixa(T, mk, 0.004, 0.0015, prof * 0.9, 0x8f949a), x, yG0 - k * 0.03 - 0.0135, zc), 'carcaca'));
    /* [273ª] o gravador de DVD saiu daqui: virou peça (família 'optico', js/pc/pc-optico.js) — sai e entra pela baia */
    /* adaptador 2,5" → 3,5" (o SSD das fotos fica nele, na 1ª baia de 3,5") */
    if (gab.baias25 > 0) { const e = lay.enc.find((q) => q.familia === 'sata' && q.slot === 0); if (e) { [-1, 1].forEach((sx) => add(pos(caixa(T, mk, 0.012, 0.011, 0.145, 0x111214), e.p[0] + sx * 0.045, e.p[1], e.p[2]), 'peca:sata:0')); add(pos(caixa(T, mk, 0.1, 0.003, 0.012, 0x111214), e.p[0], e.p[1] - 0.004, e.p[2] - 0.065), 'peca:sata:0'); add(pos(caixa(T, mk, 0.1, 0.003, 0.012, 0x111214), e.p[0], e.p[1] - 0.004, e.p[2] + 0.06), 'peca:sata:0'); } }
    /* tomada de ar perfurada embaixo, atrás da moldura */
    const ta = chapaFuros(T, 'gabpreto_tomada', L - 0.022, 0.12, 0.003, 0.0085, '#a9aeb4', '#0b0c0e', false);
    add(pos(caixa(T, mk, L - 0.022, 0.12, 0.001, 0xffffff, { map: ta }), 0, 0.075, z0 - 0.0006), 'carcaca');
    /* fundo: 2 grupos de 3 × 3 furos (vistos por baixo) */
    for (let gI = 0; gI < 2; gI++) for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) add(pos(cil(T, mk, 0.0035, 0.0035, 0.0006, 10, 0x050505), -0.02 + i * 0.02, -0.0004, P / 2 - 0.06 - gI * 0.075 - j * 0.02), 'carcaca');
    /* placa-mãe das fotos: slots DDR3 azul/preto, 2 PCI brancos, SATA vermelhos, bateria, bipe */
    const mb = lay.mb; if (!mb) return;
    const uR = lay.sock.u + 0.06, cores = mb.corSlotsRam || [0x2f3e2f];
    for (let i = 0; i < mb.slotsRam; i++) { const b = lay.B(uR + i * 0.0095, 0.085, 0.0032); add(pos(caixa(T, mk, 0.0068, 0.1416, 0.0068, cores[i % cores.length]), b[0], b[1], b[2]), 'peca:placaMae:0'); [-1, 1].forEach((s) => add(pos(caixa(T, mk, 0.0075, 0.006, 0.007, 0xf1ead2), b[0], b[1] + s * 0.0735, b[2]), 'peca:placaMae:0')); }
    for (let i = 0; i < (mb.pci || 0); i++) { const vP = lay.vS + (2 + i) * lay.PASSO, b = lay.B(0.0176 + 0.0425, vP, 0.0045); if (vP < lay.hv - 0.006)   /* [276ª] PCI brancos nos slots 2 e 3 (passo de 20,32 mm), alinhados às aberturas da traseira */ add(pos(caixa(T, mk, 0.009, 0.0075, 0.085, 0xf1ead2), b[0], b[1], b[2]), 'peca:placaMae:0'); }
    { const b = lay.B(0.128, 0.13, 0.0016); const bat = cil(T, mk, 0.01, 0.01, 0.0032, 20, 0xcfd3d8); bat.rotation.z = Math.PI / 2; bat.position.set(b[0], b[1], b[2]); add(bat, 'peca:placaMae:0'); }
    { const b = lay.B(lay.wu - 0.05, 0.16, 0.004); const bp = cil(T, mk, 0.006, 0.006, 0.008, 14, 0x111111); bp.rotation.z = Math.PI / 2; bp.position.set(b[0], b[1], b[2]); add(bp, 'peca:placaMae:0'); }
    const nSata = mb.sata || 4, portaSata = (i) => lay.B(lay.wu - 0.014 - (i % 2) * 0.012, lay.hv - 0.05 - Math.floor(i / 2) * 0.015, 0.004);
    if (mb.sataVermelhos) for (let i = 0; i < nSata; i++) { const b = portaSata(i); add(pos(caixa(T, mk, 0.008, 0.009, 0.011, 0xc81e2f), b[0], b[1], b[2]), 'peca:placaMae:0'); }
    /* cabos SATA de dados vermelhos: da placa até a traseira de cada disco (descem, correm pelo fundo e sobem até a gaiola) */
    if (!d.cabosInternos || d.cabosInternos.sata !== false) (p.sata || []).forEach((k, i) => {
      if (!k) return; const e = lay.enc.find((q) => q.familia === 'sata' && q.slot === i); if (!e) return; const b = portaSata(i), zc2 = e.p[2] - 0.0735 - 0.006, xc = e.p[0] - 0.025;
      const rp = X.recep && X.recep('sata', i, 'dados');   /* [299ª] plugue de dados de verdade encaixado no receptáculo do disco */
      if (rp && X.plugar) { X.plugar(rp, 'dados', [[b[0] - 0.006, b[1], b[2]], [b[0] - 0.03, b[1], b[2]], [b[0] - 0.03, 0.035 + i * 0.006, b[2] + 0.01], [rp[0], 0.035 + i * 0.006, rp[2] - 0.07]], 0.0026, 0xd11a3a, 'peca:sata:' + i, 0x8f101e); return; }
      tubo([[b[0] - 0.006, b[1], b[2]], [b[0] - 0.03, b[1], b[2]], [b[0] - 0.03, 0.035 + i * 0.006, b[2] + 0.01], [xc, 0.035 + i * 0.006, zc2 - 0.03], [xc, e.p[1] - 0.005, zc2 - 0.012], [xc, e.p[1] - 0.005, zc2]], 0.0026, 0xd11a3a);
      add(pos(caixa(T, mk, 0.012, 0.007, 0.008, 0x8f101e), xc, e.p[1] - 0.005, zc2), 'peca:sata:' + i);
    });
  }
  window.PCGabPreto = { frente, traseira, interior, chapaFuros };
})();
