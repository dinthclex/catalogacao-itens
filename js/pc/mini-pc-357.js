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
 *
 * [378ª] "Sobre os PCs (Gabinete, Monitor, Mouse, Switch etc), será uma oportunidade para ver se tudo funciona. Testes abrir, trocar peças, fazer
 * ligações." No teste, o mini PC era o único em que nada saía do lugar. Causas: (1) as peças de dentro eram um desenho só, sem encaixes e sem a marca
 * de cada peça: tirar a memória pela janela não mudava o desenho, e clicar nela não fazia nada; (2) a tampa aberta ficava flutuando 7 cm acima,
 * escondendo o interior, e ainda aparecia outra tampa no chão, uma tira de 2,8 cm, porque a conta era a da tampa lateral de um gabinete de pé;
 * (3) as portas não tinham a marca de porta: só respondiam a 1,5 cm do centro. Agora o que está instalado é o que aparece (placa, processador,
 * cooler, 2 pentes SO-DIMM, 2 SSD M.2, disco de 2,5"), cada peça sai para a mão e volta ao encaixe, a tampa é a peça de verdade (o "U" de cima com
 * a frente oca e o parafuso) e as conexões da frente e o botão ficam na placa quando ela sai. Cada parte é UMA malha com a cor nos vértices.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const W = 0.179, H = 0.034, D = 0.182, PI = Math.PI;
  /* portas: x = largura (de trás, da esquerda para a direita = de +x para −x), y = altura, z = profundidade (traseira = −D/2) */
  const TRAS = [['ac', 'ac', 'Entrada DC da fonte externa (65 W)', 0.072, 0.009], ['dp_mb', 'dp', 'DisplayPort 1', 0.052, 0.009], ['usb1', 'usb', 'USB 1 (traseira)', 0.034, 0.009], ['dp2_mb', 'dp', 'DisplayPort 2', 0.016, 0.009], ['usb2', 'usb', 'USB 2 (traseira)', -0.002, 0.009], ['usb3', 'usb', 'USB 3 (traseira)', -0.02, 0.009], ['usb4', 'usb', 'USB 4 (traseira)', -0.038, 0.009], ['rj45', 'rj45', 'Rede RJ45 (1G)', -0.058, 0.01], ['vga_mb', 'vga', 'VGA (DB-15)', -0.011, 0.024]];
  const FRENTE = [['p2_mic', 'p2', 'Microfone P2 (frente)', -0.045, 0.019], ['fp2', 'p2', 'Fone/autofalante P2 (frente)', -0.033, 0.019], ['fusb1', 'usb', 'USB 1 frontal (USB 3.0)', -0.017, 0.019], ['fusb2', 'usb', 'USB 2 frontal (USB 3.0, carrega)', 0.002, 0.019]];
  const VIDEO = { dp: 1, vga: 1 };
  /** [378ª] as portas são da placa: sem ela não funcionam; as de vídeo dependem do vídeo do processador */
  function portas(obj) {
    const out = [], S = window.PCSim, C = window.PCCatalogo, p = S && S.dadosPC && obj ? S.dadosPC(obj).pecas : null, placa = !p || !!p.placaMae, cpu = p && C ? C.get('cpu', p.cpu) : null, igpu = !p || !!(cpu && cpu.igpu), watts = p && C && p.psu ? (C.get('psu', p.psu) || {}).watts : 65;
    const P = (l, z, n) => out.push({ id: l[0], tipo: l[1], rotulo: l[0] === 'ac' && watts ? l[2].replace('65 W', watts + ' W') : l[2], local: [l[3], l[4], z], normal: [0, 0, n], ativa: l[0] === 'ac' ? true : placa && (!VIDEO[l[1]] || igpu) });
    TRAS.forEach((l) => P(l, -D / 2 - 0.003, -1)); FRENTE.forEach((l) => P(l, D / 2 + 0.002, 1)); return out;
  }

  /* ── medidas de dentro (metros; mesmo referencial das portas) ── */
  const e = 0.0008, PE = 0.003, Dm = 0.17, ZF = -D / 2 + Dm, ZC = -D / 2 + Dm / 2;   /* chapa de 0,8 mm; pés de 3 mm; carcaça metálica de 17 cm; a frente plástica completa os 18,2 */
  const LI = W / 2 - e, YP = 0.0064, YC = YP - 0.0008;   /* face de fora do "U" de baixo; face de cima da placa; plano médio da placa */
  const PL = { x: 0.085, z: -0.083, l: 0.17, p: 0.158 };   /* canto de trás da placa e o tamanho dela (170 × 158 mm) */
  const CPU = [0, -0.035], RAMZ = [0.0398, -0.0315], M2Z = [0.03, 0.058], M2X = -0.032, BAIA = [0.012, 0.021, 0.04];
  const DEITADA = [[0, -1, 0], [1, 0, 0], [0, 0, 1]];   /* peça de placa (cresce para −x, de pé) deitada na placa horizontal */
  /** encaixes no formato de PCSim3D.layoutDesktop; `base` = para onde apontam os eixos x, y e z da peça */
  function layout(p) {
    const C = window.PCCatalogo, gab = C.get('gabinete', p.gabinete), mb = C.get('placaMae', p.placaMae), enc = [];
    const E = (familia, slot, rotulo, q, base) => enc.push({ familia, slot, rotulo, p: q, base });
    E('placaMae', 0, 'Placa-mãe (no fundo da carcaça)', [PL.x, YC, PL.z], DEITADA);
    if (mb) {
      E('cpu', 0, 'Socket ' + mb.socket, [CPU[0], YC + 0.004, CPU[1]], DEITADA);
      E('cooler', 0, 'Cooler (chapa de cobre sobre o processador, ventoinha radial e aletas)', [CPU[0], YC + 0.008, CPU[1]], DEITADA);
      for (let i = 0; i < Math.min(2, mb.slotsRam); i++) E('ram', i, 'Slot SO-DIMM ' + (i + 1) + ' (' + mb.ram + ')', [-0.0805, YP + 0.0032, RAMZ[i]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]]);
      for (let i = 0; i < Math.min(2, mb.m2); i++) E('m2', i, 'Slot M.2 ' + (i + 1), [M2X, YP + 0.0022, M2Z[i]], [[0, -1, 0], [0, 0, -1], [1, 0, 0]]);
    }
    E('sata', 0, 'Baia de 2,5" (sobre os SSD M.2)', BAIA.slice(), [[0, 0, -1], [0, 1, 0], [1, 0, 0]]);
    enc.push({ familia: 'psu', slot: 0, rotulo: 'Fonte externa (no meio do cabo de força)', externa: true });
    return { gab, mb, L: gab.L, A: gab.A, P: gab.P, enc, vX1: [], idxX1: [], mini: true };
  }
  /** matriz do encaixe (peça → mini PC) */
  function matriz(T, en) { const v = (a) => new T.Vector3(a[0], a[1], a[2]), m = new T.Matrix4(); if (en.base) m.makeBasis(v(en.base[0]), v(en.base[1]), v(en.base[2])); return m.setPosition(v(en.p)); }

  /* ── malhas ── */
  const _mt = {};
  const matCores = (T) => { if (_mt.v && _mt.v._T === T) return _mt.v; const m = new T.MeshLambertMaterial({ vertexColors: true }); m.userData.compartilhado = true; m._T = T; return (_mt.v = m); };
  /** junta caixas, cilindros e contornos de uma parte numa malha só, com a cor de cada um nos vértices. `m` = matriz aplicada a tudo */
  function Lote(T, m) {
    const L = [], M = new T.Matrix4(), E = new T.Euler(), Q = new T.Quaternion(), P = new T.Vector3(), U = new T.Vector3(1, 1, 1);
    const q = {
      geo(g0, cor, x, y, z, rx, ry, rz) { const g = g0.index ? g0.toNonIndexed() : g0; g.applyMatrix4(M.compose(P.set(x || 0, y || 0, z || 0), Q.setFromEuler(E.set(rx || 0, ry || 0, rz || 0)), U)); if (m) g.applyMatrix4(m); L.push({ g, c: new T.Color(cor) }); return q; },
      caixa(w, h, d, cor, x, y, z, rx, ry, rz) { return q.geo(new T.BoxGeometry(w, h, d), cor, x, y, z, rx, ry, rz); },
      cil(r, h, cor, x, y, z, o) { o = o || {}; return q.geo(new T.CylinderGeometry(r, o.r2 == null ? r : o.r2, h, o.seg || 12, 1, !!o.aberto), cor, x, y, z, o.rx, o.ry, o.rz); },   /* em pé (eixo y); rx = π/2 deita no eixo z */
      tubo(pts, r, cor, seg, lados) { return q.geo(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((a) => new T.Vector3(a[0], a[1], a[2]))), seg || 18, r, lados || 6, false), cor); },
      ext(forma, esp, cor, x, y, z, rx, ry, rz) { return q.geo(new T.ExtrudeGeometry(forma, { depth: esp, bevelEnabled: false, curveSegments: 5 }), cor, x, y, z, rx, ry, rz); },
      vazio: () => !L.length,
      /** `mat` = material de uma cor só (sem a cor nos vértices) */
      malha(parte, mat) {
        let n = 0; L.forEach((a) => { n += a.g.attributes.position.count; }); const P3 = new Float32Array(n * 3), N3 = new Float32Array(n * 3), C3 = mat ? null : new Float32Array(n * 3); let o = 0;
        L.forEach(({ g, c }) => { const k = g.attributes.position.count; P3.set(g.attributes.position.array.subarray(0, k * 3), o * 3); N3.set(g.attributes.normal.array.subarray(0, k * 3), o * 3); if (C3) for (let i = 0; i < k; i++) { C3[(o + i) * 3] = c.r; C3[(o + i) * 3 + 1] = c.g; C3[(o + i) * 3 + 2] = c.b; } o += k; g.dispose(); });
        const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(P3, 3)); geo.setAttribute('normal', new T.BufferAttribute(N3, 3)); geo.setAttribute('uv', new T.BufferAttribute(new Float32Array(n * 2), 2)); if (C3) geo.setAttribute('color', new T.BufferAttribute(C3, 3));
        const ms = new T.Mesh(geo, mat || matCores(T)); ms.castShadow = ms.receiveShadow = true; if (parte) ms.userData.pcParte = parte; L.length = 0; return ms;
      },
    };
    return q;
  }
  function ret(T, w, h, r, cx, cy, furo) {   /* retângulo de cantos redondos: forma ou furo */
    const s = furo ? new T.Path() : new T.Shape(), x0 = (cx || 0) - w / 2, y0 = (cy || 0) - h / 2, x1 = x0 + w, y1 = y0 + h; r = Math.min(r || 0, w / 2, h / 2);
    if (!r) { s.moveTo(x0, y0); if (furo) { s.lineTo(x0, y1); s.lineTo(x1, y1); s.lineTo(x1, y0); } else { s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); } s.closePath(); return s; }
    s.moveTo(x0 + r, y0); s.lineTo(x1 - r, y0); s.quadraticCurveTo(x1, y0, x1, y0 + r); s.lineTo(x1, y1 - r); s.quadraticCurveTo(x1, y1, x1 - r, y1); s.lineTo(x0 + r, y1); s.quadraticCurveTo(x0, y1, x0, y1 - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0); return s;
  }
  const circ = (T, r, cx, cy) => { const f = new T.Path(); f.absarc(cx || 0, cy || 0, r, 0, PI * 2, true); return f; };
  const anel = (T, w, h, t, r) => { const s = ret(T, w, h, r); s.holes.push(ret(T, w - 2 * t, h - 2 * t, Math.max(0, (r || 0) - t), 0, 0, true)); return s; };
  /** textura no plano: u cresce com x, v com y */
  function uvPlana(geo, w, y0, h) { const P = geo.attributes.position, U = geo.attributes.uv; for (let i = 0; i < P.count; i++) U.setXY(i, P.getX(i) / w + 0.5, (P.getY(i) - y0) / h); return geo; }

  /* ── texturas (canvas) ── */
  const _tx = {};
  function tex(T, k, w, h, fn) { if (_tx[k] && _tx[k]._T === T) return _tx[k]; const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.userData = { compartilhado: true }; t._T = T; return (_tx[k] = t); }
  const css = (n) => '#' + ((n >>> 0) & 0xffffff).toString(16).padStart(6, '0');
  const PRETO = 0x16171a;
  /* o plástico da frente é um pouco mais escuro que a chapa */
  const corFrente = (cor) => (cor === PRETO ? 0x121315 : [16, 8, 0].reduce((a, b) => a | (Math.round(((cor >> b) & 255) * 0.86) << b), 0));
  const frenteTex = (T, cor) => tex(T, 'mini357frente' + cor, 1024, 196, (g, w, h) => {
    g.fillStyle = css(corFrente(cor)); g.fillRect(0, 0, w, h); const kx = w / W;   /* 1 m = kx px */
    const X = (x) => (x + W / 2) * kx;
    /* furos circulares intercalados (à direita) */
    g.fillStyle = '#050505'; for (let r = 0; r < 9; r++) for (let c = 0; c < 26; c++) { const x = X(0.024) + c * 15 + (r % 2) * 7.5, y = 18 + r * 18; if (x < w - 10) { g.beginPath(); g.arc(x, y, 5.5, 0, 7); g.fill(); } }
    g.fillStyle = '#ececec'; g.font = '700 30px Arial'; g.textAlign = 'right'; g.fillText('OrbiCentre', w - 26, 56);
    /* faixa vermelha vertical com a marca deitada */
    g.fillStyle = '#d4202a'; g.fillRect(X(0.0105), 0, 26, h); g.save(); g.translate(X(0.0105) + 13, h / 2); g.rotate(-PI / 2); g.fillStyle = '#fff'; g.font = '700 22px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Orvento', 0, 0); g.restore();
    /* 16 entradas retangulares de ar embaixo, mais à esquerda */
    g.fillStyle = '#050505'; for (let i = 0; i < 16; i++) g.fillRect(X(-0.084) + i * 21, h - 36, 11, 26);
    /* ícones: liga, HDD, microfone, fone, SS⇆ */
    g.strokeStyle = '#9ca3af'; g.lineWidth = 2; g.beginPath(); g.arc(X(-0.078), 18, 6, -1.1, 4.2); g.stroke(); g.beginPath(); g.moveTo(X(-0.078), 9); g.lineTo(X(-0.078), 18); g.stroke();
    g.strokeRect(X(-0.064) - 5, 24, 10, 12); g.fillStyle = '#9ca3af'; g.font = '600 15px Arial'; g.textAlign = 'center'; g.fillText('🎤', X(-0.045), 34); g.fillText('🎧', X(-0.033), 34); g.fillText('SS⇆', X(-0.017), 34); g.fillText('SS⇆ ⚡', X(0.002), 34);
  });
  const trasTex = (T, cor) => tex(T, 'mini357tras' + cor, 1024, 196, (g, w, h) => {
    g.fillStyle = css(cor); g.fillRect(0, 0, w, h); const X = (x) => (W / 2 - x) / W * w, Y = (y) => h - y / H * h;   /* visto de trás: +x à esquerda */
    g.fillStyle = '#9ca3af'; g.font = '600 12px Arial'; g.textAlign = 'center'; [['⎓', 0.072], ['DP', 0.052], ['SS', 0.034], ['DP', 0.016], ['', -0.002], ['', -0.02], ['', -0.038], ['品', -0.058]].forEach(([t, x]) => g.fillText(t, X(x), Y(0.0175)));
  });
  /** serigrafia e trilhas da placa (vista de cima, frente do mini PC embaixo) */
  const placaTex = (T) => tex(T, 'mini378placa', 1024, 952, (g, w, h) => {
    const X = (x) => (x + PL.x) / PL.l * w, Z = (z) => (z - PL.z) / PL.p * h, esc = w / PL.l; g.fillStyle = '#10261d'; g.fillRect(0, 0, w, h);
    let sd = 7; const rnd = () => ((sd = (sd * 16807) % 2147483647) / 2147483647);
    g.strokeStyle = 'rgba(90,160,120,.28)'; g.lineWidth = 1.6; for (let i = 0; i < 230; i++) { let x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { const a = Math.floor(rnd() * 8) * PI / 4, c = 20 + rnd() * 90; x += Math.cos(a) * c; y += Math.sin(a) * c; g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 8; i++) { g.beginPath(); for (let k = 0; k < 9; k++) { const d = k * 6; g.moveTo(X(-0.019) - d, Z(-0.045) + i * 14); g.lineTo(X(-0.047), Z(-0.05) + i * 14 + d); } g.stroke(); }   /* barramento da memória */
    g.fillStyle = 'rgba(214,190,120,.8)'; for (let i = 0; i < 260; i++) { g.beginPath(); g.arc(rnd() * w, rnd() * h, 1.7, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(235,240,236,.8)'; g.fillStyle = 'rgba(235,240,236,.9)'; g.lineWidth = 2; g.font = '600 20px Arial';
    const quadro = (x0, z0, x1, z1) => g.strokeRect(X(x0), Z(z0), (x1 - x0) * esc, (z1 - z0) * esc);
    RAMZ.forEach((z, i) => { quadro(-0.0838, z - 0.0365, -0.0485, z + 0.0365); g.save(); g.translate(X(-0.062), Z(z)); g.rotate(-PI / 2); g.textAlign = 'center'; g.fillText('SO-DIMM ' + (i + 1) + '  DDR5', 0, 0); g.restore(); });
    g.textAlign = 'left'; M2Z.forEach((z, i) => { quadro(-0.032, z - 0.0115, 0.052, z + 0.0115); g.fillText('M.2 SSD ' + (i + 1) + '   2280  PCIe 4.0 ×4', X(-0.012), Z(z) + 6); });
    g.fillText('ORVENTO  TINY-OB3', X(-0.028), Z(0.012)); g.font = '600 14px Arial'; g.fillText('marca fictícia do simulador · rev 1.2', X(-0.028), Z(0.012) + 20); g.fillText('WLAN 2230', X(-0.047), Z(-0.052)); g.fillText('CR2032', X(0.058), Z(0.046));
  });

  /* ── conectores (face em z = 0 virada para −z; corpo para dentro em +z). `corpo` = com a caixa metálica de dentro ── */
  function conector(T, L, tipo, x, y, z, frente, corpo, id) {
    const s = frente ? -1 : 1, ry = frente ? PI : 0, met = 0xb9bec5, em = (dx, dz) => [x + s * dx, z + s * dz];
    const c = (w, h, d, cor, dx, dy, dz) => { const [a, b] = em(dx, dz); L.caixa(w, h, d, cor, a, y + dy, b); }, ex = (f, prof, cor, dz) => { const [a, b] = em(0, dz || 0); L.ext(f, prof, cor, a, y, b, 0, ry, 0); };
    if (tipo === 'usb') { ex(anel(T, 0.0131, 0.0057, 0.0004), 0.009, met, 0); c(0.0123, 0.0049, 0.0003, 0x08090b, 0, 0, 0.0088); c(0.0108, 0.0018, 0.0075, 0x1d4ed8, 0, 0.0009, 0.005); if (corpo) c(0.0136, 0.0062, frente ? 0.004 : 0.008, met, 0, 0, frente ? 0.011 : 0.013); }
    else if (tipo === 'dp') { ex(anel(T, 0.0165, 0.0052, 0.0004), 0.009, met, 0); c(0.0157, 0.0044, 0.0003, 0x08090b, 0, 0, 0.0088); c(0.0116, 0.0011, 0.0075, 0x16181c, 0, 0.0004, 0.005); if (corpo) c(0.017, 0.0058, 0.006, met, 0, 0, 0.012); }
    else if (tipo === 'ac') { ex(anel(T, 0.0128, 0.0062, 0.0011), 0.008, 0xf2c200, 0); c(0.0106, 0.004, 0.0003, 0x08090b, 0, 0, 0.0078); c(0.0062, 0.0011, 0.006, 0xc9ccd1, 0, 0, 0.0045); if (corpo) c(0.0135, 0.0068, 0.008, 0x111214, 0, 0, 0.012); }
    else if (tipo === 'rj45') { ex(anel(T, 0.016, 0.0132, 0.0018), 0.012, met, 0); c(0.0124, 0.0096, 0.0003, 0x08090b, 0, 0, 0.0118); c(0.0052, 0.0022, 0.0115, 0x08090b, 0, -0.0058, 0.0059); for (let i = 0; i < 8; i++) c(0.0004, 0.0004, 0.008, 0xd4af37, (i - 3.5) * 0.00102, 0.0042, 0.006); [[-1, 0x22c55e], [1, 0xf59e0b]].forEach(([k, cor]) => c(0.0024, 0.0013, 0.0004, cor, k * 0.0055, 0.0056, -0.0001)); if (corpo) c(0.0162, 0.0134, 0.006, met, 0, 0, 0.015); }
    else if (tipo === 'vga') {
      const D_ = (k) => { const f = k ? new T.Path() : new T.Shape(), a = 0.0085 - (k || 0), b = 0.0074 - (k || 0), hh = 0.0041 - (k || 0); if (k) { f.moveTo(-b, -hh); f.lineTo(-a, hh); f.lineTo(a, hh); f.lineTo(b, -hh); } else { f.moveTo(-b, -hh); f.lineTo(b, -hh); f.lineTo(a, hh); f.lineTo(-a, hh); } f.closePath(); return f; };
      const casca = D_(0); casca.holes.push(D_(0.0005)); ex(casca, 0.006, met, -0.0052); ex(D_(0), 0.004, 0x1d3f8a, -0.0036); c(0.031, 0.0118, 0.0005, met, 0, 0, 0.0018);
      [5, 5, 5].forEach((n, r) => { for (let i = 0; i < n; i++) c(0.0009, 0.0009, 0.0002, 0x05060a, (i - 2) * 0.00229 - (r === 1 ? 0.00114 : 0), (1 - r) * 0.00198, -0.0037); });
      [-1, 1].forEach((k) => { const [a, b] = em(k * 0.0125, -0.002); L.cil(0.0024, 0.0046, met, a, y, b, { rx: PI / 2, seg: 6 }); });
      if (corpo) { c(0.026, 0.0105, 0.009, 0x1a1c20, 0, 0, 0.0055); c(0.034, 0.0012, 0.022, 0x10261d, 0, -0.006, 0.0115); c(0.012, 0.0045, 0.005, 0xe8e6df, 0.008, -0.0032, 0.0185); }   /* plaquinha própria, ligada na placa por um cabo chato */
    } else if (tipo === 'p2') { const cor = id === 'p2_mic' ? 0xd9468f : 0x84cc16, [a, b] = em(0, 0.0045); const f = new T.Shape(); f.absarc(0, 0, 0.0031, 0, PI * 2, false); f.holes.push(circ(T, 0.0018)); ex(f, 0.0012, cor, 0); L.cil(0.0018, 0.009, 0x101113, a, y, b, { rx: PI / 2, seg: 10, aberto: true }); c(0.0036, 0.0036, 0.0003, 0x050506, 0, 0, 0.0088); c(0.0072, 0.0062, 0.0078, 0x17181b, 0, 0, 0.0051); if (corpo) c(0.007, 0.0062, 0.004, 0x17181b, 0, 0, 0.011); }
  }
  const zTras = -D / 2 - 0.0004, zFre = D / 2 + 0.0003;
  /* furos da chapa de trás e da frente para cada conector: [largura, altura] */
  const BOCA = { usb: [0.0133, 0.0059], dp: [0.0167, 0.0054], ac: [0.013, 0.0064], rj45: [0.0162, 0.0134], vga: [0.018, 0.0092] };

  /** placa do mini PC no referencial do próprio mini PC (passe em `L` a matriz que leva dele para o da peça). `portas` = leva os conectores junto */
  function desenharPlaca(T, L, comPortas) {
    const pr = 0x15171b, met = 0xb9bec5, branco = 0xe8e6df;
    L.caixa(PL.l, 0.0016, PL.p, 0x0d2018, 0, YC, PL.z + PL.p / 2);
    /* socket: moldura metálica com a trava */
    L.caixa(0.05, 0.0036, 0.05, 0x22252a, CPU[0], YP + 0.0014, CPU[1]); L.ext(anel(T, 0.0535, 0.0535, 0.0055, 0.002), 0.0014, met, CPU[0], YP + 0.0052, CPU[1], PI / 2, 0, 0); L.cil(0.0009, 0.05, met, CPU[0] - 0.029, YP + 0.0035, CPU[1], { rx: PI / 2, seg: 6 }); L.caixa(0.007, 0.0012, 0.004, met, CPU[0] - 0.031, YP + 0.0035, CPU[1] + 0.026);
    /* slots SO-DIMM: barra com os contatos e os dois braços com a trava de metal */
    RAMZ.forEach((z) => { L.caixa(0.0052, 0.0052, 0.0725, pr, -0.0818, YP + 0.0026, z); [-1, 1].forEach((s) => { L.caixa(0.025, 0.0036, 0.0016, pr, -0.0685, YP + 0.0018, z + s * 0.0363); L.caixa(0.011, 0.0032, 0.0007, met, -0.0535, YP + 0.0032, z + s * 0.0358); }); });
    /* slots M.2: conector, espaçador e parafuso na ponta */
    M2Z.forEach((z) => { L.caixa(0.0062, 0.0042, 0.0225, pr, M2X - 0.0021, YP + 0.0021, z); L.cil(0.0028, 0.0021, 0xc8a44a, M2X + 0.0805, YP + 0.00105, z, { seg: 8 }); });
    /* Wi-Fi 2230 com a blindagem e os dois fios das antenas (saem pela frente) */
    L.caixa(0.022, 0.0009, 0.029, 0x0f3a28, -0.0355, YP + 0.003, -0.032); L.caixa(0.0185, 0.0018, 0.02, met, -0.0355, YP + 0.0043, -0.0345); L.caixa(0.0225, 0.0042, 0.006, pr, -0.0355, YP + 0.0021, -0.0485);
    [[0x0d0d0f, -0.041], [0x8b9097, -0.03]].forEach(([cor, x], i) => { L.cil(0.0014, 0.0014, 0xd4af37, x, YP + 0.0042, -0.0205, { seg: 8 }); L.tubo([[x, YP + 0.005, -0.0205], [x - 0.001, YP + 0.0052, -0.008], [-0.0455 + i * 0.002, YP + 0.0014, 0.004], [-0.0452 + i * 0.002, YP + 0.0012, 0.035], [-0.0455 + i * 0.002, YP + 0.0012, 0.0735]], 0.00065, cor, 22, 5); });
    /* chipset com dissipador, bateria, bobinas e capacitores */
    L.caixa(0.02, 0.0012, 0.02, 0x22252a, 0.069, YP + 0.0006, 0.06); for (let i = 0; i < 6; i++) L.caixa(0.018, 0.0034, 0.0014, 0x3b3f46, 0.069, YP + 0.0029, 0.0515 + i * 0.0034);
    L.cil(0.0112, 0.0022, pr, 0.069, YP + 0.0011, 0.03, { seg: 20 }); L.cil(0.01, 0.0032, 0xc9ccd1, 0.069, YP + 0.0022, 0.03, { seg: 20 });
    for (let i = 0; i < 5; i++) L.caixa(0.0064, 0.004, 0.0064, 0x3a3d43, -0.018 + i * 0.0085, YP + 0.002, -0.0705); for (let i = 0; i < 7; i++) L.cil(0.0021, 0.0042, i % 2 ? 0xb9bec5 : 0x8f959c, 0.03 + i * 0.0062, YP + 0.0021, 0.0035, { seg: 8 });
    [[0.05, 0.013, 0.007], [0.0335, -0.004, 0.009], [-0.0035, 0.0055, 0.006], [0.0185, 0.0055, 0.005], [-0.0225, 0.0035, 0.007], [0.064, 0.0125, 0.004], [0.0375, -0.0185, 0.006], [0.056, 0.0705, 0.006], [0.033, 0.0725, 0.005]].forEach(([x, z, t]) => L.caixa(t, 0.0012, t, pr, x, YP + 0.0006, z));
    L.caixa(0.012, 0.0036, 0.0044, branco, 0.0265, YP + 0.0018, -0.0035); L.caixa(0.005, 0.0052, 0.024, pr, -0.0435, YP + 0.0026, 0.058);   /* conector da ventoinha e o da baia de 2,5" */
    /* plaquinha da frente (USB, áudio e o botão), em pé sobre dois pilares */
    L.caixa(0.0625, 0.0012, 0.0165, 0x0d2018, -0.0185, 0.0152, 0.0708); [-0.047, 0.0095].forEach((x) => L.cil(0.0018, 0.0082, 0xc8a44a, x, 0.0105, 0.0645, { seg: 6 })); L.caixa(0.018, 0.004, 0.005, branco, -0.028, 0.0178, 0.0655); L.caixa(0.0005, 0.0085, 0.016, 0x9a6b2f, -0.0185, 0.0105, 0.0615);
    L.caixa(0.013, 0.011, 0.0012, 0x0d2018, -0.078, 0.0215, 0.0772); L.caixa(0.0022, 0.0105, 0.0022, 0xc8a44a, -0.0735, 0.0112, 0.0762); L.caixa(0.0022, 0.0105, 0.0022, 0xc8a44a, -0.0825, 0.0112, 0.0762); L.tubo([[-0.0725, 0.019, 0.0765], [-0.062, 0.0185, 0.0755], [-0.049, 0.0162, 0.0725]], 0.0009, 0x6b7280, 10, 5);
    if (comPortas) { TRAS.forEach((l) => conector(T, L, l[1], l[3], l[4], zTras, false, true, l[0])); FRENTE.forEach((l) => conector(T, L, l[1], l[3], l[4], zFre, true, true, l[0])); chaveLiga(T, L); }
  }
  /* chave do botão, na plaquinha: continua lá quando a tampa sai */
  function chaveLiga(T, L) { L.caixa(0.0062, 0.0062, 0.0034, 0x2a2d33, -0.078, 0.0225, 0.0795); L.cil(0.0019, 0.0066, 0xb9bec5, -0.078, 0.0225, 0.0842, { rx: PI / 2, seg: 10 }); }
  function serigrafia(T, m) { const g = new T.PlaneGeometry(PL.l, PL.p); g.rotateX(-PI / 2); g.translate(0, YP + 0.00012, PL.z + PL.p / 2); if (m) g.applyMatrix4(m); const ms = new T.Mesh(g, new T.MeshLambertMaterial({ map: placaTex(T) })); ms.receiveShadow = true; return ms; }

  /** cooler: chapa de cobre no processador, tubo de calor, aletas junto da grade de trás e a ventoinha radial. Devolve o rotor (gira em z) */
  function desenharCooler(T, L, m) {
    const y0 = YC + 0.008, cobre = 0xb87333, al = 0xb4b9c0, pr = 0x1b1c1f;
    L.caixa(0.036, 0.0026, 0.036, cobre, CPU[0], y0 + 0.0013, CPU[1]); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => { L.caixa(0.011, 0.0008, 0.0045, 0x8f959c, CPU[0] + a * 0.0225, y0 + 0.0014, CPU[1] + b * 0.0225, 0, a * b * PI / 4, 0); L.cil(0.0026, 0.0036, 0x6b7280, CPU[0] + a * 0.0265, y0 + 0.0012, CPU[1] + b * 0.0265, { seg: 8 }); });
    L.tubo([[-0.0135, y0 + 0.0046, -0.035], [0.006, y0 + 0.0046, -0.036], [0.0165, y0 + 0.005, -0.048], [0.0215, y0 + 0.0066, -0.064], [0.0305, 0.0222, -0.0775], [0.045, 0.0235, -0.0795], [0.0825, 0.0235, -0.0795]], 0.0026, cobre, 30, 8);
    for (let i = 0; i < 18; i++) L.caixa(0.0004, 0.0138, 0.0172, al, 0.0405 + i * 0.00255, 0.0235, -0.0797); [0.0163, 0.0307].forEach((y) => L.caixa(0.0445, 0.0004, 0.0172, al, 0.0622, y, -0.0797));
    /* ventoinha radial: fundo, parede em caracol e tampa com a boca de entrada de ar */
    const bx = 0.055, bz = -0.038, t = 0.056, parede = ret(T, t, t, 0.012); parede.holes.push(ret(T, t - 0.0024, t - 0.0024, 0.011, 0, 0, true)); const tampa = ret(T, t, t, 0.012); tampa.holes.push(circ(T, 0.0195));
    L.ext(ret(T, t, t, 0.012), 0.0009, pr, bx, 0.0174, bz, PI / 2, 0, 0); L.ext(parede, 0.0118, pr, bx, 0.0292, bz, PI / 2, 0, 0); L.ext(tampa, 0.0009, 0x26282d, bx, 0.0301, bz, PI / 2, 0, 0);
    L.caixa(0.044, 0.0128, 0.0052, pr, 0.0622, 0.0235, -0.0684);   /* boca de saída, encostada nas aletas */
    L.tubo([[0.0275, 0.0185, -0.014], [0.0265, 0.0135, -0.008], [0.0265, YP + 0.0036, -0.0035]], 0.001, 0x3b3f46, 10, 5);
    const piv = new T.Group(), rotor = new T.Group(), R = Lote(T); R.cil(0.0105, 0.0102, 0x2a2c31, 0, 0, 0, { rx: PI / 2, seg: 18 }); R.cil(0.0068, 0.0004, 0xd8dbe0, 0, 0, 0.0053, { rx: PI / 2, seg: 14 }); for (let i = 0; i < 26; i++) { const a = i / 26 * PI * 2; R.caixa(0.0082, 0.0007, 0.0092, 0x34373d, Math.cos(a) * 0.0144, Math.sin(a) * 0.0144, 0, 0, 0, a + 0.45); }
    rotor.add(R.malha()); piv.add(rotor); const eixo = new T.Matrix4().makeRotationX(-PI / 2).setPosition(bx, 0.0232, bz); (m ? new T.Matrix4().multiplyMatrices(m, eixo) : eixo).decompose(piv.position, piv.quaternion, piv.scale);   /* z do rotor = para cima */
    return { piv, rotor };
  }

  /** tampa: o "U" de cima (laterais menores) e a frente de plástico oca, com a aba e o parafuso de trás */
  function desenharTampa(T, alvo, cor, wf, cw, aberta) {
    const mt = (c) => (wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : new T.MeshLambertMaterial({ color: c })), ad = (ms) => { ms.userData.pcParte = 'tampa'; ms.castShadow = ms.receiveShadow = true; alvo.add(ms); return ms; };
    const A = Lote(T); A.caixa(W, e, Dm, cor, 0, H - e / 2, ZC); [-1, 1].forEach((s) => A.caixa(e, 0.0102, Dm, cor, s * (W / 2 - e / 2), H - e - 0.0051, ZC));
    A.caixa(0.016, 0.0125, e, cor, 0.01, 0.0269, -D / 2 + 0.0014); ad(A.malha('tampa', mt(cor)));
    /* moldura oca da frente: paredes de 1,5 mm e as presilhas de dentro */
    const cf = corFrente(cor), yM = (PE + H) / 2, hF = H - PE, F = Lote(T); F.ext(anel(T, W, hF, 0.0015, 0.002), D / 2 - 0.0015 - ZF, cf, 0, yM, ZF); [-0.066, 0.045, 0.076].forEach((x) => { F.caixa(0.006, 0.0012, 0.008, cf, x, PE + 0.0021, ZF - 0.0022); F.caixa(0.006, 0.0022, 0.0012, cf, x, PE + 0.0032, ZF - 0.0056); });
    const furar = (s) => { FRENTE.forEach((l) => s.holes.push(l[1] === 'usb' ? ret(T, BOCA.usb[0], BOCA.usb[1], 0, l[3], l[4], true) : circ(T, 0.0033, l[3], l[4]))); s.holes.push(circ(T, 0.0061, -0.078, 0.0225)); return s; };
    F.ext(furar(ret(T, W, hF, 0.002, 0, yM)), 0.0012, cf, 0, 0, D / 2 - 0.0015); ad(F.malha('tampa', mt(cf)));
    const face = new T.ShapeGeometry(furar(ret(T, W, hF, 0.002, 0, yM)), 5); uvPlana(face, W, 0, H); face.translate(0, 0, D / 2); ad(new T.Mesh(face, wf ? mt(cf) : new T.MeshLambertMaterial({ map: frenteTex(T, cor) })));
    /* parafuso único de trás (Philips, preto) */
    const Pf = Lote(T); Pf.cil(0.0042, 0.0022, 0x0b0b0c, 0.01, 0.026, -D / 2 - 0.0012, { rx: PI / 2, seg: 14 }); [0, PI / 2].forEach((r) => Pf.caixa(0.0046, 0.0009, 0.0003, 0x3a3d43, 0.01, 0.026, -D / 2 - 0.0024, 0, 0, r + 0.3)); Pf.cil(0.0014, 0.0045, 0x55595f, 0.01, 0.026, -D / 2 + 0.0022, { rx: PI / 2, seg: 8 }); const pf = Pf.malha('tampa', wf ? mt(cor) : null); ad(pf);
    /* botão: na tampa solta fica preso nela; no mini PC fechado é o botão que liga */
    const B = Lote(T); B.cil(0.0058, 0.0034, 0x0b0b0b, -0.078, 0.0225, D / 2 - 0.0002, { rx: PI / 2, seg: 22 }); const bt = ad(B.malha('tampa', wf ? mt(cor) : null)); if (!aberta) bt.userData.pcParte = 'power';
  }
  /** a tampa como peça solta (objeto 'pc-tampa-lateral' do mini PC): virada para cima, apoiada na face de cima; base em y = 0 */
  function tampaSolta(T, P0, cor) { const g = new T.Group(); desenharTampa(T, g, cor == null ? PRETO : cor, false, 0, true); g.rotation.z = PI; g.position.y = H; P0.add(g); return g; }

  /** peças próprias do mini PC, no referencial de PCSim3D.malhaPeca (true = desenhou) */
  function peca(T, mk, familia, it, ctx, g, fans) {
    if (!it) return false; const arame = mk && mk.arame ? mk(0) : null;
    if (familia === 'placaMae' && it.mini) {
      const inv = matriz(T, { p: [PL.x, YC, PL.z], base: DEITADA }).invert(), L = Lote(T, inv); desenharPlaca(T, L, !(ctx && ctx.instalada)); g.add(L.malha(null, arame)); if (!arame) g.add(serigrafia(T, inv)); return true;
    }
    if (familia === 'cooler' && it.mini) { const inv = matriz(T, { p: [CPU[0], YC + 0.008, CPU[1]], base: DEITADA }).invert(), L = Lote(T, inv), r = desenharCooler(T, L, inv); g.add(L.malha(null, arame), r.piv); if (arame) r.piv.traverse((x) => { if (x.isMesh) x.material = arame; }); fans.push(r.rotor); return true; }
    if (familia === 'psu' && it.externa) { const L = Lote(T); L.caixa(0.115, 0.03, 0.05, 0x141414, 0, 0, 0); L.caixa(0.08, 0.0004, 0.03, 0x9ca3af, 0, 0.0152, 0); g.add(L.malha(null, arame)); return true; }
    return false;
  }

  /* ── o mini PC no cenário ── */
  function corDe(obj, gab, perfil) { const c = obj && typeof obj.cor === 'string' && /^#[0-9a-f]{6}$/i.test(obj.cor) ? parseInt(obj.cor.slice(1), 16) : null; void perfil; return c != null ? c : gab && gab.cor != null ? gab.cor : PRETO; }
  function construir(engine, obj, perfil, baseY, wf, cw) {
    const T = engine.THREE, P3 = window.PCSim3D, d = window.PCSim.dadosPC(obj), p = d.pecas, lay = layout(p), aberta = d.tampaAberta, mk = P3._fabricaMat378(T, wf, cw), cor = corDe(obj, lay.gab, perfil), arame = wf ? mk(0) : null;
    const g = new T.Group(); g.position.set(obj.x, baseY + (obj.semY0 ? 0 : (perfil.y0 || 0)), obj.y); g.rotation.y = window.objAnguloToRotY ? objAnguloToRotY(obj.angulo || 0) : -(obj.angulo || 0);
    const rt = { tipo: 'desktop', obj, grupo: g, fans: [], leds: [], snaps: [], partes: [], tela: null, luz: null, vel: 0, _corChapa: cor };
    /* "U" de baixo: fundo, laterais mais altas e a traseira com o furo de cada conector, a grade de saída de ar e o furo do parafuso */
    const K = Lote(T); K.caixa(2 * LI, e, Dm, cor, 0, PE + e / 2, ZC); [-1, 1].forEach((s) => K.caixa(e, 0.0212, Dm, cor, s * (LI - e / 2), PE + e + 0.0106, ZC));
    const y0 = PE + e, y1 = H - e - 0.0006, placaTras = () => { const s = ret(T, 2 * (LI - e), y1 - y0, 0, 0, (y0 + y1) / 2); TRAS.forEach((l) => s.holes.push(ret(T, BOCA[l[1]][0], BOCA[l[1]][1], 0, -l[3], l[4], true))); for (let r = 0; r < 2; r++) for (let c = 0; c < 9; c++) s.holes.push(ret(T, 0.0039, 0.0046, 0, -(0.0835 - c * 0.00505), 0.0285 - r * 0.0061, true)); s.holes.push(circ(T, 0.0022, -0.01, 0.026)); return s; };   /* desenhada vista de trás (x trocado) */
    K.ext(placaTras(), 0.0006, cor, 0, 0, -D / 2 + 0.0009, 0, PI, 0);
    K.caixa(0.03, 0.0112, 0.0006, cor, -0.048, 0.0235, -D / 2 - 0.0002);   /* saliência da 2ª VGA */
    const mCar = wf ? mk(0) : new T.MeshLambertMaterial({ color: cor }); g.add(K.malha('carcaca', mCar));
    const face = new T.ShapeGeometry(placaTras(), 4); uvPlana(face, W, 0, H); face.rotateY(PI); face.translate(0, 0, -D / 2); if (!wf) { const m = new T.Mesh(face, new T.MeshLambertMaterial({ map: trasTex(T, cor) })); m.userData.pcParte = 'carcaca'; m.receiveShadow = true; g.add(m); }
    /* pezinhos de borracha (cápsula achatada) e o rebaixo em volta da saliência */
    const B = Lote(T); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { const f = new T.CapsuleGeometry(0.004, 0.012, 3, 8); f.rotateX(PI / 2); f.scale(1, PE / 0.008 * 1.15, 1); B.geo(f, 0x0a0a0a, a * (W / 2 - 0.014), PE / 2, b * (Dm / 2 - 0.022) + ZC); });
    if (!aberta && p.cooler) for (let i = 0; i < 12; i++) B.caixa(0.0005, 0.013, 0.004, 0x8f959c, 0.0425 + i * 0.0036, 0.0235, -0.0868);   /* fechado: só o que se vê pela grade */
    if (aberta) {   /* baia de 2,5": dois trilhos sobre quatro pés, por cima dos SSD M.2 */
      [-1, 1].forEach((s) => { const z = BAIA[2] + s * 0.0362; B.caixa(0.104, 0.0008, 0.006, 0x8f959c, BAIA[0], BAIA[1] - 0.0039, z - s * 0.0025); B.caixa(0.104, 0.0075, 0.0008, 0x8f959c, BAIA[0], BAIA[1] - 0.0002, z); [-1, 1].forEach((k) => { B.caixa(0.0045, BAIA[1] - 0.0043 - YP, 0.0045, 0x8f959c, BAIA[0] + k * 0.0485, (BAIA[1] - 0.0043 + YP) / 2, s < 0 ? z : z - 0.0165); }); });
    }
    g.add(B.malha('base', arame));
    /* conexões: só existem com a placa no lugar (o corpo metálico só se vê com a tampa aberta) */
    if (p.placaMae) { TRAS.forEach((l) => { const L = Lote(T); conector(T, L, l[1], l[3], l[4], zTras, false, aberta, l[0]); g.add(L.malha('porta:' + l[0], arame)); }); FRENTE.forEach((l) => { const L = Lote(T); conector(T, L, l[1], l[3], l[4], zFre, true, aberta, l[0]); g.add(L.malha('porta:' + l[0], arame)); }); }
    if (!aberta) desenharTampa(T, g, cor, wf, cw, false);
    else {
      if (p.placaMae) { const L = Lote(T); chaveLiga(T, L); g.add(L.malha('power', arame)); }
      const SP = P3.SnapPointDe(T); lay.enc.forEach((en) => {
        if (!en.p) return; const sp = new SP(en.familia, en.slot, en.rotulo); matriz(T, en).decompose(sp.position, sp.quaternion, sp.scale); g.add(sp); rt.snaps.push(sp);
        const id = Array.isArray(p[en.familia]) ? p[en.familia][en.slot] : p[en.familia]; if (!id) return; const r = P3.malhaPeca(T, mk, en.familia, id, en.familia === 'placaMae' ? { instalada: true } : undefined);
        sp.add(r.g); sp.isOccupied = true; sp.attachedMesh = r.g; r.g.traverse((m) => { if (m.isMesh) { m.userData.pcParte = 'peca:' + en.familia + ':' + en.slot; m.castShadow = m.receiveShadow = true; } }); r.fans.forEach((f) => rt.fans.push(f));
      });
      if (p.sata[0] && p.placaMae) { const L = Lote(T); L.caixa(0.004, 0.0058, 0.036, 0x15171b, -0.0405, BAIA[1], 0.044); L.caixa(0.0005, 0.0105, 0.02, 0x9a6b2f, -0.0427, 0.0158, 0.058); g.add(L.malha('peca:sata:0', arame)); }   /* plugue e cabo chato da baia até a placa */
    }
    /* luz do botão */
    const led = new T.Mesh(new T.CylinderGeometry(0.0012, 0.0012, 0.0006, 10), mk(0x222222, { emissive: 0x000000 })); led.rotation.x = PI / 2; led.position.set(-0.078, 0.0225, aberta ? 0.0877 : D / 2 + 0.0016); led.userData.pcLed = 'power'; led.userData.pcParte = 'power'; if (!aberta || p.placaMae) g.add(led);
    return P3._finalizar357(engine, obj, g, rt, { w: W, h: H, d: D, y: g.position.y });
  }
  /* ── fonte externa (adaptador) ── */
  function fonteExterna(P, c) {
    const { K, W: Wf, H: Hf, D: Df, obj } = c, o = obj || {}, preto = K.plastico(0x141414, 0.6);
    P.caixa(Wf, Hf, Df, 0, Hf / 2, 0, preto, { r: 0.006 }); P.plano(Wf * 0.7, Df * 0.6, 0, Hf + 0.0003, 0, K.textura('fmini357', (g, w, h) => { g.fillStyle = '#141414'; g.fillRect(0, 0, w, h); g.fillStyle = '#9ca3af'; g.font = '600 18px Arial'; g.fillText('Orvento  AC ADAPTER', 12, 30); g.font = '13px Arial'; ['INPUT 100–240V~ 1,5A 50–60Hz', 'OUTPUT 20V ⎓ 3,25A  65W', 'Marca fictícia'].forEach((t, i) => g.fillText(t, 12, 60 + i * 20)); g.fillStyle = '#f2c200'; g.fillRect(w - 70, h - 34, 56, 18); }, 256, 128), { rx: -Math.PI / 2 });
    P.caixa(0.012, 0.012, 0.016, Wf / 2 + 0.006, Hf / 2, 0, K.plastico(0x1d1d1d, 0.5)); P.tubo([[Wf / 2 + 0.012, Hf / 2, 0], [Wf / 2 + 0.06, 0.004, 0.02], [Wf / 2 + 0.2, 0.004, -0.03], [Wf / 2 + 0.3, 0.004, 0.04]], 0.0022, K.plastico(0x111111, 0.6), { cabo: 1, curvo: true });   /* cabo DC (vai ao mini PC) */
    P.caixa(0.012, 0.009, 0.016, -Wf / 2 - 0.002, Hf / 2, 0, K.plastico(0x0a0a0a, 0.6));   /* entrada C6 ("Mickey") */
    if (o.cabo357 !== false) { P.caixa(0.02, 0.012, 0.018, -Wf / 2 - 0.013, Hf / 2, 0, K.plastico(0x1d1d1d, 0.5), { r: 0.002 }); P.tubo([[-Wf / 2 - 0.023, Hf / 2, 0], [-Wf / 2 - 0.08, 0.004, 0.03], [-Wf / 2 - 0.25, 0.004, -0.05], [-Wf / 2 - 0.4, 0.004, 0.02]], 0.003, K.plastico(0x111111, 0.6), { cabo: 1, curvo: true }); }
  }
  function registrarFonte() {
    const R = window.CatalogoCasa; if (!window.ObjDet || !ObjDet.REG || !R || !R.reg) return false; if (ObjDet.REG['fonte-mini-pc-357']) return true;
    R.reg('fonte-mini-pc-357', { rotulo: 'Fonte externa do mini PC (adaptador 65 W, cabo de força removível)', icone: '🔌', cat: 'hardware', mao: true, painelExtra: (o) => '<div class="map-panel-section"><div class="map-panel-section-title">🔌 Fonte do mini PC</div><label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-fm357 style="width:auto"' + (o.cabo357 === false ? '' : ' checked') + '><span>Cabo de força encaixado (do lado da entrada C6)</span></label></div>', wireExtra: (panel, obj, ctx, salvar) => { const c = panel.querySelector('[data-fm357]'); if (c) c.addEventListener('change', () => salvar({ cabo357: c.checked ? undefined : false })); },
      modelos: { w65: { rotulo: 'Adaptador 20 V / 3,25 A (65 W), plugue retangular amarelo — 11,5 × 3 × 5 cm', w: 0.115, d: 0.05, h: 0.03, build: fonteExterna } } });
    return true;
  }
  (function tentar(n) { if (!registrarFonte() && n < 60) setTimeout(() => tentar(n + 1), 500); })(0);
  window.MiniPC357 = { construir, portas, layout, matriz, peca, tampaSolta, W, H, D };
})();
