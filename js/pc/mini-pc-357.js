/* js/pc/mini-pc-357.js — [357ª, lote C3] MINI PC "TINY" DAS FOTOS (tipo 'pc_mini', window.MiniPC357) e a FONTE EXTERNA dele.
 *
 * Pedido (verbatim, trechos): "Sobre um novo mini pc, o pc da foto é um Lenovo ThinkCentre. Dimensões totais: 17,9cm (lado-lado) x 18,2cm
 * (frente-trás) x 3,4cm (altura). A medida da carcaça metálica tem 17cm (na direção frente-trás). Esse mini pc tem um parafuso único (preto e
 * philips) atrás, removendo-o, é possível abri-lo. A carcaça (da parte de cima) sai junto com o painel ... dividida em duas com o formato de um
 * 'U' ... As laterais do 'U' de cima são menores em relçaão as laterais do 'U' de baixo ... Há 4 pezinhos de borracha na parte de baixo no
 * formato de cápsula achatada. Este mini pc é deitado. Sobre as conexões da parte de trás (de um lado para o outro): fonte, display port, USB (1),
 * display port, USB (2), USB (3), USB (4) e RJ-45. Em cima das USB '2' e '3', tem uma conexão vga (DB-15). Em cima da USB '4' e do RJ45, há uma
 * salieência indicando a possibilidade de se colocar mais uma VGA ... saídas de vento da parte de cima à esquerda na parte de trás. O ventilador
 * interno desse mini pc é como o de notebook. Implemente as partes internas. Deve ser funcional assim como os demais pcs. No painel frontal, da
 * esquerda para a direita: botão liga/desliga, entrada para microfone, saída para autofalante, USB (1), USB (2), LOGO da marca, saída de ar (com
 * furos circulares e intercalados). Há saída de ar na parte de baixo do painel frontal com 16 entradas retangulares posicionadas mais à
 * esquerda. Implemente o painel e a marca fictícia ... A fonte é externa, um lado da para ligar um cabo de energia e removê-lo."
 * O que faz: o tipo 'pc_mini' entra no simulador de PCs como um PC de mesa (classe 'desktop' — liga, dá boot, vai no monitor pelo cabo, rede,
 * USB), com a peça inicial do catálogo (placa compacta, processador com vídeo, 1 pente, SSD M.2; js/pc/pc-catalogo.js › PRESETS.pc_mini), as
 * portas na posição das fotos (MiniPC357.portas) e o 3D próprio (MiniPC357.construir): os dois "U" da carcaça, o painel da frente com a marca
 * fictícia "Orvento" (série "OrbiCentre"), a traseira com as portas, a grade e o parafuso, os pezinhos em cápsula e, com a tampa aberta (painel do
 * PC › tampa), a placa, o cooler de notebook (ventoinha radial + tubo de calor + aletas), o pente SO-DIMM e o SSD M.2. A fonte externa é o tipo
 * 'fonte-mini-pc-357' (tijolo com o cabo DC e a entrada do cabo de força, que liga/desliga no painel).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const W = 0.179, H = 0.034, D = 0.182, PI = Math.PI;
  /* portas: x = largura (de trás, da esquerda para a direita = de +x para −x), y = altura, z = profundidade (traseira = −D/2) */
  const TRAS = [['ac', 'ac', 'Entrada DC da fonte externa (65 W)', 0.072, 0.009], ['dp_mb', 'dp', 'DisplayPort 1', 0.052, 0.009], ['usb1', 'usb', 'USB 1 (traseira)', 0.034, 0.009], ['dp2_mb', 'dp', 'DisplayPort 2', 0.016, 0.009], ['usb2', 'usb', 'USB 2 (traseira)', -0.002, 0.009], ['usb3', 'usb', 'USB 3 (traseira)', -0.02, 0.009], ['usb4', 'usb', 'USB 4 (traseira)', -0.038, 0.009], ['rj45', 'rj45', 'Rede RJ45 (1G)', -0.058, 0.01], ['vga_mb', 'vga', 'VGA (DB-15)', -0.011, 0.024]];
  const FRENTE = [['p2_mic', 'p2', 'Microfone P2 (frente)', -0.045, 0.019], ['fp2', 'p2', 'Fone/autofalante P2 (frente)', -0.033, 0.019], ['fusb1', 'usb', 'USB 1 frontal (USB 3.0)', -0.017, 0.019], ['fusb2', 'usb', 'USB 2 frontal (USB 3.0, carrega)', 0.002, 0.019]];
  function portas(obj) {
    const out = [], P = (l, z, n) => out.push({ id: l[0], tipo: l[1], rotulo: l[2], local: [l[3], l[4], z], normal: [0, 0, n], ativa: true });
    TRAS.forEach((l) => P(l, -D / 2 - 0.003, -1)); FRENTE.forEach((l) => P(l, D / 2 + 0.002, 1)); void obj; return out;
  }
  /* ── texturas (canvas) ── */
  const _tx = {};
  function tex(T, k, w, h, fn) { if (_tx[k]) return _tx[k]; const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.userData = { compartilhado: true }; return (_tx[k] = t); }
  const frenteTex = (T) => tex(T, 'mini357frente', 1024, 196, (g, w, h) => {
    g.fillStyle = '#121315'; g.fillRect(0, 0, w, h); const kx = w / W;   /* 1 m = kx px */
    const X = (x) => (x + W / 2) * kx, Y = (y) => h - y / H * h;
    /* furos circulares intercalados (à direita) */
    g.fillStyle = '#050505'; for (let r = 0; r < 9; r++) for (let c = 0; c < 26; c++) { const x = X(0.024) + c * 15 + (r % 2) * 7.5, y = 18 + r * 18; if (x < w - 10) { g.beginPath(); g.arc(x, y, 5.5, 0, 7); g.fill(); } }
    g.fillStyle = '#ececec'; g.font = '700 30px Arial'; g.textAlign = 'right'; g.fillText('OrbiCentre', w - 26, 56);
    /* faixa vermelha vertical com a marca deitada */
    g.fillStyle = '#d4202a'; g.fillRect(X(0.0105), 0, 26, h); g.save(); g.translate(X(0.0105) + 13, h / 2); g.rotate(-PI / 2); g.fillStyle = '#fff'; g.font = '700 22px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Orvento', 0, 0); g.restore();
    /* 16 entradas retangulares de ar embaixo, mais à esquerda */
    g.fillStyle = '#050505'; for (let i = 0; i < 16; i++) g.fillRect(X(-0.084) + i * 21, h - 36, 11, 26);
    /* ícones: liga, HDD, microfone, fone, SS⇆ */
    g.strokeStyle = '#9ca3af'; g.lineWidth = 2; g.beginPath(); g.arc(X(-0.078), 30, 7, -1.1, 4.2); g.stroke(); g.beginPath(); g.moveTo(X(-0.078), 20); g.lineTo(X(-0.078), 30); g.stroke();
    g.strokeRect(X(-0.064) - 5, 24, 10, 12); g.fillStyle = '#9ca3af'; g.font = '600 15px Arial'; g.textAlign = 'center'; g.fillText('🎤', X(-0.045), 34); g.fillText('🎧', X(-0.033), 34); g.fillText('SS⇆', X(-0.017), 34); g.fillText('SS⇆ ⚡', X(0.002), 34);
  });
  const trasTex = (T) => tex(T, 'mini357tras', 1024, 196, (g, w, h) => {
    g.fillStyle = '#141517'; g.fillRect(0, 0, w, h); const X = (x) => (W / 2 - x) / W * w, Y = (y) => h - y / H * h;   /* visto de trás: +x à esquerda */
    g.fillStyle = '#030303'; for (let r = 0; r < 2; r++) for (let c = 0; c < 9; c++) g.fillRect(X(0.086) + c * 30, Y(0.031) + r * 34, 22, 26);   /* grade de saída de ar (em cima, à esquerda) */
    g.strokeStyle = '#2b2d31'; g.lineWidth = 6; g.beginPath(); g.moveTo(X(-0.046) - 26, Y(0.024)); g.lineTo(X(-0.046) + 26, Y(0.024)); g.moveTo(X(-0.046), Y(0.024) - 26); g.lineTo(X(-0.046), Y(0.024) + 26); g.stroke();   /* saliência "+" da 2ª VGA */
    g.fillStyle = '#9ca3af'; g.font = '600 12px Arial'; g.textAlign = 'center'; [['⎓', 0.072], ['DP', 0.052], ['SS', 0.034], ['DP', 0.016], ['', -0.002], ['', -0.02], ['', -0.038], ['品', -0.058]].forEach(([t, x]) => g.fillText(t, X(x), Y(0.0175)));
  });
  /* ── 3D ── */
  function construir(engine, obj, perfil, baseY, wf, cw) {
    const T = engine.THREE, mk = (cor, ex) => (wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : new T.MeshStandardMaterial(Object.assign({ color: cor, roughness: 0.5, metalness: 0.2 }, ex || {})));
    const g = new T.Group(); g.position.set(obj.x, baseY + (obj.semY0 ? 0 : (perfil.y0 || 0)), obj.y); g.rotation.y = -(obj.angulo || 0);
    const rt = { tipo: 'desktop', obj, grupo: g, fans: [], leds: [], snaps: [], partes: [], tela: null, luz: null, vel: 0 };
    const caixa = (w, h, d, x, y, z, m, parte, pai) => { const ms = new T.Mesh(new T.BoxGeometry(w, h, d), m); ms.position.set(x, y, z); ms.castShadow = ms.receiveShadow = true; if (parte) ms.userData.pcParte = parte; (pai || g).add(ms); return ms; };
    const cil = (r, h, x, y, z, m, rx, rz, pai, seg) => { const ms = new T.Mesh(new T.CylinderGeometry(r, r, h, seg || 16), m); ms.position.set(x, y, z); if (rx) ms.rotation.x = rx; if (rz) ms.rotation.z = rz; (pai || g).add(ms); return ms; };
    const preto = mk(0x16171a, { metalness: 0.45, roughness: 0.45 }), pl = mk(0x101113, { roughness: 0.55 }), e = 0.0008, Dm = 0.17, zc = -(D - Dm) / 2;   /* carcaça metálica de 17 cm; a frente plástica completa os 18,2 */
    const pe = 0.003, aberta = !!(obj.pc && obj.pc.tampaAberta);
    /* "U" de baixo: fundo + laterais mais altas + traseira com as portas */
    caixa(W, e, Dm, 0, pe + e / 2, zc, preto, 'carcaca'); [-1, 1].forEach((s) => caixa(e, 0.022, Dm, s * (W / 2 - e / 2), pe + 0.011, zc, preto, 'carcaca'));
    const tras = caixa(W - 2 * e, H - pe - 0.001, 0.0012, 0, pe + (H - pe) / 2, -D / 2 + 0.0006, wf ? preto : new T.MeshStandardMaterial({ map: trasTex(T), roughness: 0.6, metalness: 0.2 }), 'carcaca');
    void tras;
    /* pezinhos de borracha (cápsula achatada) */
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const f = cil(0.004, 0.014, a * (W / 2 - 0.012), pe / 2, b * (Dm / 2 - 0.02) + zc, mk(0x0a0a0a, { roughness: 0.9 }), PI / 2, 0, g, 12); f.scale.set(1, 1, pe / 0.008); });
    /* portas da traseira (corpos dos conectores) e o parafuso Philips preto */
    const cor = { ac: 0xf2c200, dp: 0x0c0c0c, usb: 0x1d4ed8, rj45: 0x0c0c0c, vga: 0x1e3a8a };
    TRAS.forEach((l) => { const t = l[1], w = t === 'rj45' ? 0.016 : t === 'vga' ? 0.031 : t === 'dp' ? 0.017 : t === 'ac' ? 0.011 : 0.013, h = t === 'rj45' ? 0.013 : t === 'vga' ? 0.011 : t === 'ac' ? 0.005 : 0.006; const m = caixa(w, h, 0.004, l[3], l[4], -D / 2 - 0.001, mk(cor[t] || 0x111111), 'porta'); m.userData.pcPorta = l[0]; if (t === 'vga') { cil(0.0022, 0.004, l[3] - 0.0205, l[4], -D / 2 - 0.002, mk(0xc9ced3, { metalness: 0.8 }), PI / 2); cil(0.0022, 0.004, l[3] + 0.0205, l[4], -D / 2 - 0.002, mk(0xc9ced3, { metalness: 0.8 }), PI / 2); } });
    const paraf = cil(0.0042, 0.004, 0.01, 0.026, -D / 2 - 0.002, mk(0x0a0a0a, { metalness: 0.6 }), PI / 2, 0, g, 16); paraf.userData.pcParte = 'parafuso';
    /* tampa: "U" de cima (laterais menores) + painel da frente — sai junto (painel do PC › tampa aberta) */
    const tampa = new T.Group(); g.add(tampa); if (aberta) { tampa.position.set(0, 0.07, 0.09); tampa.rotation.x = -0.18; }
    caixa(W + 0.001, e, Dm, 0, H - e / 2, zc, preto, 'carcaca', tampa); [-1, 1].forEach((s) => caixa(e, 0.011, Dm, s * (W / 2 + 0.0002), H - 0.0055, zc, preto, 'carcaca', tampa));
    const fz = D / 2 - (D - Dm) / 2, frente = caixa(W, H - pe, D - Dm, 0, pe + (H - pe) / 2, fz, wf ? pl : new T.MeshStandardMaterial({ map: frenteTex(T), roughness: 0.55, metalness: 0.15 }), 'carcaca', tampa);
    /* a frente plástica tem textura só na face da frente: as outras faces ficam pretas */
    if (!wf) frente.material = [pl, pl, pl, pl, frente.material, pl];
    const bt = cil(0.0058, 0.0025, -0.078, 0.0225, D / 2 + 0.0008, mk(0x0b0b0b, { roughness: 0.3 }), PI / 2, 0, tampa, 24); bt.userData.pcParte = 'power';
    const led = cil(0.0012, 0.0026, -0.078, 0.0225, D / 2 + 0.0011, mk(0x222222, { emissive: 0x000000 }), PI / 2, 0, tampa, 10); led.userData.pcLed = 'power'; led.userData.pcParte = 'power';
    FRENTE.forEach((l) => { const usb = l[1] === 'usb', m = usb ? caixa(0.013, 0.0055, 0.003, l[3], l[4], D / 2 + 0.0002, mk(0x1d4ed8), 'porta', tampa) : cil(0.0026, 0.003, l[3], l[4], D / 2 + 0.0002, mk(0x050505), PI / 2, 0, tampa, 12); m.userData.pcPorta = l[0]; });
    /* por dentro (aparece com a tampa aberta): placa, cooler de notebook, pente SO-DIMM, SSD M.2, baia de 2,5" */
    const dentro = new T.Group(); g.add(dentro); dentro.visible = aberta;
    caixa(W - 0.008, 0.0016, Dm - 0.012, 0, pe + 0.003, zc + 0.002, mk(0x0e3b2c, { roughness: 0.6 }), 'placa', dentro);
    caixa(0.03, 0.002, 0.03, -0.02, pe + 0.0048, -0.01, mk(0x2b2d31), 'cpu', dentro);
    const cobre = mk(0xb87333, { metalness: 0.85, roughness: 0.3 }); caixa(0.024, 0.0025, 0.024, -0.02, pe + 0.0065, -0.01, cobre, 'cooler', dentro);
    const tubo = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(-0.02, pe + 0.0078, -0.01), new T.Vector3(0.01, pe + 0.0078, -0.035), new T.Vector3(0.045, pe + 0.0078, -0.06)]), 16, 0.0025, 8), cobre); dentro.add(tubo);
    for (let i = 0; i < 14; i++) caixa(0.0006, 0.012, 0.016, 0.03 + i * 0.0035, pe + 0.01, -D / 2 + 0.014, mk(0xa9a9a9, { metalness: 0.8 }), 'aletas', dentro);   /* aletas junto da grade de trás */
    const carc = mk(0x1b1c1f); caixa(0.055, 0.012, 0.05, 0.045, pe + 0.01, -0.035, carc, 'cooler', dentro);   /* caixa da ventoinha radial */
    const eixo = new T.Group(); eixo.position.set(0.045, pe + 0.0165, -0.035); eixo.rotation.x = -PI / 2; dentro.add(eixo);
    const rotor = new T.Group(); eixo.add(rotor); for (let i = 0; i < 24; i++) { const pa = new T.Mesh(new T.BoxGeometry(0.0007, 0.016, 0.009), mk(0x2a2b2e)); pa.position.set(Math.cos(i / 24 * 2 * PI) * 0.014, Math.sin(i / 24 * 2 * PI) * 0.014, 0); pa.rotation.z = i / 24 * 2 * PI + 0.5; rotor.add(pa); } rt.fans.push(rotor);
    caixa(0.07, 0.0045, 0.03, -0.035, pe + 0.006, 0.04, mk(0x0f5132), 'ram', dentro); for (let i = 0; i < 4; i++) caixa(0.011, 0.0012, 0.011, -0.06 + i * 0.016, pe + 0.0088, 0.04, mk(0x111111), 'ram', dentro);   /* pente SO-DIMM */
    caixa(0.08, 0.0014, 0.022, 0.025, pe + 0.0048, 0.045, mk(0x0b3a2a), 'm2', dentro); caixa(0.02, 0.0016, 0.012, 0.035, pe + 0.0062, 0.045, mk(0x1d1d1d), 'm2', dentro);   /* SSD M.2 */
    caixa(0.075, 0.008, 0.1, -0.04, pe + 0.012, 0.0, mk(0x9aa0a6, { metalness: 0.7 }), 'baia', dentro).visible = false;
    return window.PCSim3D._finalizar357(engine, obj, g, rt, { w: W, h: H, d: D, y: g.position.y });
  }
  /* ── fonte externa (adaptador) ── */
  function fonteExterna(P, c) {
    const { K, W: Wf, H: Hf, D: Df, obj } = c, o = obj || {}, preto = K.plastico(0x141414, 0.6);
    P.caixa(Wf, Hf, Df, 0, Hf / 2, 0, preto, { r: 0.006 }); P.plano(Wf * 0.7, Df * 0.6, 0, Hf + 0.0003, 0, K.textura('fmini357', (g, w, h) => { g.fillStyle = '#141414'; g.fillRect(0, 0, w, h); g.fillStyle = '#9ca3af'; g.font = '600 18px Arial'; g.fillText('Orvento  AC ADAPTER', 12, 30); g.font = '13px Arial'; ['INPUT 100–240V~ 1,5A 50–60Hz', 'OUTPUT 20V ⎓ 3,25A  65W', 'Marca fictícia'].forEach((t, i) => g.fillText(t, 12, 60 + i * 20)); g.fillStyle = '#f2c200'; g.fillRect(w - 70, h - 34, 56, 18); }, 256, 128), { rx: -Math.PI / 2 });
    P.caixa(0.012, 0.012, 0.016, Wf / 2 + 0.006, Hf / 2, 0, K.plastico(0x1d1d1d, 0.5)); P.tubo([[Wf / 2 + 0.012, Hf / 2, 0], [Wf / 2 + 0.06, 0.004, 0.02], [Wf / 2 + 0.2, 0.004, -0.03], [Wf / 2 + 0.3, 0.004, 0.04]], 0.0022, K.plastico(0x111111, 0.6), { curvo: true });   /* cabo DC (vai ao mini PC) */
    P.caixa(0.012, 0.009, 0.016, -Wf / 2 - 0.002, Hf / 2, 0, K.plastico(0x0a0a0a, 0.6));   /* entrada C6 ("Mickey") */
    if (o.cabo357 !== false) { P.caixa(0.02, 0.012, 0.018, -Wf / 2 - 0.013, Hf / 2, 0, K.plastico(0x1d1d1d, 0.5), { r: 0.002 }); P.tubo([[-Wf / 2 - 0.023, Hf / 2, 0], [-Wf / 2 - 0.08, 0.004, 0.03], [-Wf / 2 - 0.25, 0.004, -0.05], [-Wf / 2 - 0.4, 0.004, 0.02]], 0.003, K.plastico(0x111111, 0.6), { curvo: true }); }
  }
  function registrarFonte() {
    const R = window.CatalogoCasa; if (!window.ObjDet || !ObjDet.REG || !R || !R.reg) return false; if (ObjDet.REG['fonte-mini-pc-357']) return true;
    R.reg('fonte-mini-pc-357', { rotulo: 'Fonte externa do mini PC (adaptador 65 W, cabo de força removível)', icone: '🔌', cat: 'hardware', mao: true, painelExtra: (o) => '<div class="map-panel-section"><div class="map-panel-section-title">🔌 Fonte do mini PC</div><label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-fm357 style="width:auto"' + (o.cabo357 === false ? '' : ' checked') + '><span>Cabo de força encaixado (do lado da entrada C6)</span></label></div>', wireExtra: (panel, obj, ctx, salvar) => { const c = panel.querySelector('[data-fm357]'); if (c) c.addEventListener('change', () => salvar({ cabo357: c.checked ? undefined : false })); },
      modelos: { w65: { rotulo: 'Adaptador 20 V / 3,25 A (65 W), plugue retangular amarelo — 11,5 × 3 × 5 cm', w: 0.115, d: 0.05, h: 0.03, build: fonteExterna } } });
    return true;
  }
  (function tentar(n) { if (!registrarFonte() && n < 60) setTimeout(() => tentar(n + 1), 500); })(0);
  window.MiniPC357 = { construir, portas, W, H, D };
})();
