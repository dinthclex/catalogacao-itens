/* =====================================================================================================================
 * js/metro/metro-3d-pecas.js — [268ª rodada, 21/10/2026] SIMULADOR DE METRÔ — peças 3D (window.Metro3DPecas).
 *
 * Constrói (sem estado; quem chama é js/metro/metro-3d.js):
 *   • TEXTURAS (canvas, em cache): azulejo de metrô 3×6" com rejunte (e o biselado de Paris), mármore, mosaico do nome da estação
 *     (tabuletas de mosaico do IRT), faixa de cor, piso tátil amarelo de borda (61 cm), terrazzo, concreto, leito de via com dormentes,
 *     inox canelado, aduelas de tuneladora, degraus com focinho amarelo, escada rolante, placas (preto/branco, esmaltada azul…), bolinha
 *     da linha (cor oficial; texto preto no amarelo), painel de LED.
 *   • NÍVEL DE ESTAÇÃO (nivel(eng, EL, ctx)): caixa (laje, paredes de azulejo com rodapé, faixa e tabuletas, ou abóbada elíptica de Paris,
 *     tubo de Londres, pilonos de Moscou), plataformas (borda tátil, faixa branca), colunas (perfil I pintado, ferro fundido redondo,
 *     pilar de concreto, pilonos), forro com luminárias, placas suspensas, relógios de contagem regressiva (LED), mezanino com linha de
 *     bloqueios (catracas de 3 braços, portão de emergência, catraca giratória alta), bilheteria, máquinas de recarga, escadas fixas
 *     (perfil serrilhado extrudado) e rolantes (balaustrada de vidro, corrimão de borracha, degraus que andam), poços inclinados,
 *     portas de plataforma (cheias ou meia altura) e as ENTRADAS na calçada (escada com guarda-corpo verde e globos, quiosque, Art
 *     Nouveau, pavilhão, cobertura de vidro, prédio). Durante a obra só sai o que a fase já fez (tapume, decking, estrutura…).
 *   • TRECHOS DE VIA (trecho(eng, ax, k0, k1, ctx)): túnel em caixa (vala) com colunas entre as vias, túnel de tuneladora (anéis), NATM
 *     (ferradura), trincheira com muros, superfície (lastro), elevado de aço (vigas, colunas nas calçadas, travessas) — e a via: leito com
 *     dormentes, trilhos, 3º trilho com prancha, barras-guia dos pneus (Paris), 4º trilho (Londres), catenária rígida (Tóquio).
 *   • CARRO (carro(eng, E, L, cab)): caixa com janelas de verdade (vidro no meio da chapa), portas que correm (4 grupos animados),
 *     teto curvo extrudado, cabine, farol e lanternas, letreiros de destino e bolinha da linha, truques com rodas (ou pneus),
 *     sapata do 3º trilho, interior com bancos longitudinais, balaústres, barras de apoio, luminárias e mapa de faixa sobre as portas.
 * Eixo local da estação: x = a (ao longo da via), y absoluto, z = u (para a direita). Do carro: x ao longo, y a partir do topo do trilho.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const OD = window.ObjDet, D = window.MetroDados, R = window.MetroRede; if (!OD || !D || !R) return;
  const TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const hexN = (c) => (typeof c === 'number' ? c : parseInt(String(c || '#888888').slice(1, 7), 16));

  // ─────────────────────────── texturas ───────────────────────────
  const _tx = new Map();
  function tex(T, chave, w, h, des) {
    if (_tx.has(chave)) return _tx.get(chave);
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); des(g, w, h);
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.userData = { odCompartilhado: true };
    _tx.set(chave, t); return t;
  }
  const _mt = new Map();
  /** Material em cache (chave) — MeshStandard por padrão. */
  function mat(T, chave, criar) { if (_mt.has(chave)) return _mt.get(chave); const m = criar(); m.userData = Object.assign({}, m.userData, { odCompartilhado: true }); _mt.set(chave, m); return m; }
  const std = (T, chave, cor, r, m, ex) => mat(T, chave, () => new T.MeshStandardMaterial(Object.assign({ color: hexN(cor), roughness: r == null ? 0.6 : r, metalness: m || 0 }, ex || {})));
  const mtex = (T, chave, t, ex) => mat(T, 'tx_' + chave, () => new T.MeshStandardMaterial(Object.assign({ map: t, roughness: 0.55, metalness: 0 }, ex || {})));
  const emis = (T, cor, k) => mat(T, 'em_' + cor + '_' + (k || 1), () => new T.MeshStandardMaterial({ color: hexN(cor), emissive: hexN(cor), emissiveIntensity: k || 1, roughness: 0.4 }));
  const vidro = (T, cor, op) => mat(T, 'vd_' + cor + '_' + op, () => new T.MeshStandardMaterial({ color: hexN(cor), roughness: 0.08, metalness: 0.1, transparent: true, opacity: op, depthWrite: false, side: T.DoubleSide }));
  const rgba = (h, a) => { const n = hexN(h); return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')'; };
  const ruido = (g, w, h, n, a, cor) => { for (let i = 0; i < n; i++) { g.fillStyle = cor || ('rgba(0,0,0,' + (Math.random() * a) + ')'); g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } };
  /** Azulejo de metrô 15 × 7,5 cm em amarração (256 px = 0,6 m: 4 × 8); biselado = brilho nas bordas (Paris). */
  function texAzulejo(T, cor, rej, bis) {
    return tex(T, 'az_' + cor + rej + (bis ? 'b' : ''), 256, 256, (g, w, h) => {
      g.fillStyle = rej; g.fillRect(0, 0, w, h); const tw = w / 4, th = h / 8;
      for (let r = 0; r < 8; r++) for (let c = -1; c < 5; c++) { const x = c * tw + (r % 2 ? tw / 2 : 0) + 1.5, y = r * th + 1.5, ww = tw - 3, hh = th - 3; const k = Math.random() * 10 - 5, n = hexN(cor);
        g.fillStyle = 'rgb(' + cl((n >> 16) + k, 0, 255) + ',' + cl(((n >> 8) & 255) + k, 0, 255) + ',' + cl((n & 255) + k, 0, 255) + ')'; g.fillRect(x, y, ww, hh);
        if (bis) { const gr = g.createLinearGradient(x, y, x, y + hh); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(0.25, 'rgba(255,255,255,0)'); gr.addColorStop(0.75, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.18)'); g.fillStyle = gr; g.fillRect(x, y, ww, hh); }
        else { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x, y, ww, 2); } }
    });
  }
  function texMarmore(T, cor) {
    return tex(T, 'mm_' + cor, 256, 256, (g, w, h) => { g.fillStyle = cor; g.fillRect(0, 0, w, h); for (let i = 0; i < 14; i++) { g.strokeStyle = 'rgba(90,70,50,' + (0.08 + Math.random() * 0.12) + ')'; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); let x = Math.random() * w, y = 0; g.moveTo(x, y); while (y < h) { x += (Math.random() - 0.5) * 30; y += 10 + Math.random() * 20; g.lineTo(x, y); } g.stroke(); } g.strokeStyle = 'rgba(0,0,0,.15)'; g.strokeRect(0, 0, w, h); });
  }
  function texConcreto(T, cor) { return tex(T, 'ct_' + cor, 256, 256, (g, w, h) => { g.fillStyle = cor; g.fillRect(0, 0, w, h); ruido(g, w, h, 3000, 0.12); ruido(g, w, h, 600, 0, 'rgba(255,255,255,.06)'); g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h); }); }
  function texTerrazzo(T, cor) { return tex(T, 'tz_' + cor, 256, 256, (g, w, h) => { g.fillStyle = cor; g.fillRect(0, 0, w, h); const cs = ['#f5f5f4', '#57534e', '#a8a29e', '#d6d3d1', '#292524']; for (let i = 0; i < 2600; i++) { g.fillStyle = cs[i % cs.length]; g.globalAlpha = 0.35; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 2); } g.globalAlpha = 1; }); }
  function texTatil(T, cor) { return tex(T, 'tt_' + cor, 128, 128, (g, w, h) => { g.fillStyle = cor; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,.18)'; for (let y = 8; y < h; y += 16) for (let x = 8; x < w; x += 16) { g.beginPath(); g.arc(x + 1, y + 1, 4.5, 0, TAU); g.fill(); } g.fillStyle = 'rgba(255,255,255,.45)'; for (let y = 8; y < h; y += 16) for (let x = 8; x < w; x += 16) { g.beginPath(); g.arc(x - 1, y - 1, 3, 0, TAU); g.fill(); } }); }
  /** Leito da via: laje de concreto com dormentes de madeira (meio-dormentes embutidos, como no metrô de NY) — 1 m × 3 m. */
  function texLeito(T, bitola) { return tex(T, 'lt_' + bitola, 128, 256, (g, w, h) => { g.fillStyle = '#4a4744'; g.fillRect(0, 0, w, h); ruido(g, w, h, 1200, 0.25); for (let y = 0; y < h; y += 64) { g.fillStyle = '#3a2b20'; g.fillRect(4, y + 8, w - 8, 40); ruido(g, w, 1, 0, 0); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(4, y + 44, w - 8, 4); } g.fillStyle = 'rgba(40,30,20,.5)'; g.fillRect(0, 0, w, h * 0.02); }); }
  function texBrita(T) { return tex(T, 'brita', 128, 128, (g, w, h) => { g.fillStyle = '#7d7a75'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2200; i++) { const v = 80 + Math.random() * 90 | 0; g.fillStyle = 'rgb(' + v + ',' + (v - 4) + ',' + (v - 8) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 2, 2); } }); }
  function texInox(T) { return tex(T, 'inox', 64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); for (let i = 0; i <= 8; i++) gr.addColorStop(i / 8, i % 2 ? '#c9ced4' : '#9aa1a9'); g.fillStyle = gr; g.fillRect(0, 0, w, h); ruido(g, w, h, 300, 0.06); }); }
  function texAduelas(T) { return tex(T, 'aduela', 256, 256, (g, w, h) => { g.fillStyle = '#8b8781'; g.fillRect(0, 0, w, h); ruido(g, w, h, 2500, 0.12); g.strokeStyle = 'rgba(30,30,30,.55)'; g.lineWidth = 3; for (let x = 0; x <= w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } g.lineWidth = 2; for (let y = 0; y <= h; y += 64) { const off = (y / 64) % 2 ? 64 : 0; g.beginPath(); g.moveTo(off, y); g.lineTo(off + 128, y); g.stroke(); } g.fillStyle = 'rgba(0,0,0,.35)'; for (let x = 20; x < w; x += 64) for (let y = 20; y < h; y += 64) g.fillRect(x, y, 5, 5); }); }
  function texDegrau(T) { return tex(T, 'degrau', 64, 64, (g, w, h) => { g.fillStyle = '#8f8b85'; g.fillRect(0, 0, w, h); ruido(g, w, h, 300, 0.2); g.fillStyle = '#e8b923'; g.fillRect(0, 0, w, 8); g.fillStyle = 'rgba(0,0,0,.4)'; for (let x = 0; x < w; x += 4) g.fillRect(x, 1, 2, 6); }); }
  function texRolante(T) { return tex(T, 'rolante', 64, 64, (g, w, h) => { g.fillStyle = '#3f4349'; g.fillRect(0, 0, w, h); g.fillStyle = '#9aa0a6'; for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 2, h); g.fillStyle = '#facc15'; g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h); g.fillStyle = '#111'; g.fillRect(0, h - 6, w, 6); }); }
  function texGrade(T) { return tex(T, 'grade', 64, 64, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = '#4b5563'; g.lineWidth = 3; for (let x = 0; x <= w; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } g.lineWidth = 2; for (let y = 0; y <= h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }); }
  /** Placa de texto (fundo, letra) — tamanho em px, texto centralizado; bolinhas de linha opcionais à direita. */
  function texPlaca(T, txt, fundo, letra, w, h, bolas, fonte) {
    const chave = 'pl_' + txt + fundo + letra + w + 'x' + h + (bolas || []).map((b) => b.s + b.c).join(''); return tex(T, chave, w, h, (g) => {
      g.fillStyle = fundo; g.fillRect(0, 0, w, h); g.fillStyle = letra; const fs = Math.round(h * 0.52); g.font = (fonte || 'bold ') + fs + 'px Helvetica, Arial, sans-serif'; g.textBaseline = 'middle';
      let x = h * 0.35; g.textAlign = 'left'; const maxW = w - (bolas ? bolas.length * h * 0.85 : 0) - h * 0.6; let t = txt; while (g.measureText(t).width > maxW && t.length > 3) t = t.slice(0, -2); g.fillText(t, x, h / 2 + 2);
      (bolas || []).forEach((b, i) => { const cx = w - h * 0.5 - i * h * 0.82, r = h * 0.36; g.fillStyle = b.c; g.beginPath(); g.arc(cx, h / 2, r, 0, TAU); g.fill(); g.fillStyle = D.textoSobre(b.c); g.font = 'bold ' + Math.round(r * 1.25) + 'px Helvetica, Arial'; g.textAlign = 'center'; g.fillText(b.s, cx, h / 2 + 2); g.textAlign = 'left'; });
      g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, 0, w, 2);
    });
  }
  /** Bolinha da linha (círculo na cor da linha; quadrado arredondado se 'numero'). */
  function texBola(T, sigla, cor, quadrado) { return tex(T, 'bo_' + sigla + cor + (quadrado ? 'q' : ''), 128, 128, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#111'; g.fillRect(0, 0, w, h); g.fillStyle = cor; g.beginPath(); if (quadrado) { g.roundRect ? g.roundRect(14, 14, 100, 100, 16) : g.rect(14, 14, 100, 100); } else g.arc(64, 64, 52, 0, TAU); g.fill(); g.fillStyle = D.textoSobre(cor); g.font = 'bold 70px Helvetica, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(sigla, 64, 68); }); }
  /** Tabuleta de mosaico com o nome (IRT/IND): borda em mosaico colorido, nome branco sobre fundo escuro, tesselas visíveis. */
  function texMosaico(T, nome, cor) {
    return tex(T, 'mo_' + nome + cor, 1024, 192, (g, w, h) => {
      const tes = 8; for (let y = 0; y < h; y += tes) for (let x = 0; x < w; x += tes) { const borda = x < 32 || x >= w - 32 || y < 32 || y >= h - 32; const k = Math.random() * 30 - 15; g.fillStyle = borda ? (((x / tes + y / tes) % 4) < 2 ? cor : '#e9dfc8') : 'rgb(' + (30 + k) + ',' + (34 + k) + ',' + (40 + k) + ')'; g.fillRect(x + 0.5, y + 0.5, tes - 1, tes - 1); }
      g.fillStyle = '#f5f0e1'; g.font = 'bold 88px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; let t = nome.toUpperCase(); while (g.measureText(t).width > w - 120 && t.length > 4) t = t.slice(0, -2); g.fillText(t, w / 2, h / 2 + 4);
      g.fillStyle = 'rgba(0,0,0,.25)'; for (let y = 0; y < h; y += tes) g.fillRect(0, y, w, 1); for (let x = 0; x < w; x += tes) g.fillRect(x, 0, 1, h);
    });
  }
  /** Faixa de cor (mosaico de pastilhas, como as faixas do IND). */
  function texFaixa(T, cor) { return tex(T, 'fx_' + cor, 256, 32, (g, w, h) => { const n = hexN(cor); for (let x = 0; x < w; x += 8) for (let y = 0; y < h; y += 8) { const k = Math.random() * 30 - 15; g.fillStyle = 'rgb(' + cl((n >> 16) + k, 0, 255) + ',' + cl(((n >> 8) & 255) + k, 0, 255) + ',' + cl((n & 255) + k, 0, 255) + ')'; g.fillRect(x + 0.5, y + 0.5, 7, 7); } g.fillStyle = '#1f2937'; g.fillRect(0, 0, w, 2); g.fillRect(0, h - 2, w, 2); }); }
  /** Cartaz de anúncio (genérico, formas abstratas). */
  function texCartaz(T, i) { const cs = [['#1d4ed8', '#fbbf24'], ['#be123c', '#fde68a'], ['#065f46', '#a7f3d0'], ['#7c3aed', '#f5d0fe'], ['#0f172a', '#38bdf8'], ['#c2410c', '#fff7ed']][i % 6];
    return tex(T, 'cz_' + i, 256, 384, (g, w, h) => { g.fillStyle = cs[0]; g.fillRect(0, 0, w, h); g.fillStyle = cs[1]; g.beginPath(); g.arc(w * 0.65, h * 0.35, w * 0.32, 0, TAU); g.fill(); g.fillRect(24, h * 0.66, w - 48, 18); g.fillRect(24, h * 0.74, w * 0.6, 12); g.font = 'bold 34px Helvetica'; g.fillText(['VIAJE', 'LEIA', 'OUÇA', 'VISITE', 'CONECTE', 'PROVE'][i % 6], 24, h * 0.6); g.strokeStyle = '#111'; g.lineWidth = 10; g.strokeRect(0, 0, w, h); }); }
  /** Porta do carro: inox com a janela escura na parte de cima. */
  function texPorta(T) { return tex(T, 'porta', 64, 256, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#9aa1a9'); gr.addColorStop(0.5, '#d4d8dd'); gr.addColorStop(1, '#9aa1a9'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#1b2430'; g.fillRect(8, 22, w - 16, h * 0.36); g.fillStyle = 'rgba(160,190,220,.25)'; g.fillRect(10, 24, 10, h * 0.34); g.fillStyle = '#111'; g.fillRect(w - 3, 0, 3, h); ruido(g, w, h, 150, 0.05); }); }

  // ─────────────────────────── geometria auxiliar ───────────────────────────
  /** Caixa com UVs em metros / esc (a textura repete no tamanho real). */
  function caixaUV(T, w, h, d, esc) {
    const g = new T.BoxGeometry(w, h, d), uv = g.attributes.uv, dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    for (let f = 0; f < 6; f++) for (let i = 0; i < 4; i++) { const k = f * 4 + i; uv.setXY(k, uv.getX(k) * dims[f][0] / esc, uv.getY(k) * dims[f][1] / esc); }
    uv.needsUpdate = true; return g;
  }
  const bx = (P, a0, a1, y0, y1, u0, u1, m, esc, opc) => { if (a1 - a0 < 1e-3 || y1 - y0 < 1e-3 || u1 - u0 < 1e-3) return; if (esc) P.add(caixaUV(P.T, a1 - a0, y1 - y0, u1 - u0, esc), m, (a0 + a1) / 2, (y0 + y1) / 2, (u0 + u1) / 2, opc); else P.caixa(a1 - a0, y1 - y0, u1 - u0, (a0 + a1) / 2, (y0 + y1) / 2, (u0 + u1) / 2, m, opc); };
  /** Plano vertical de frente para +z ou −z (lado) com textura inteira (placas/tabuletas). */
  function placaZ(P, a, y, u, w, h, m, viraPara) { P.add(new P.T.PlaneGeometry(w, h), m, a, y, u, { ry: viraPara > 0 ? 0 : Math.PI }); }
  function placaX(P, a, y, u, w, h, m, viraPara) { P.add(new P.T.PlaneGeometry(w, h), m, a, y, u, { ry: viraPara > 0 ? Math.PI / 2 : -Math.PI / 2 }); }
  /** Escada fixa: perfil serrilhado (a, y) extrudado na largura (u0..u1). ya em a0, yb em a1. */
  function escadaGeo(T, a0, a1, ya, yb, u0, u1) {
    const n = Math.max(1, Math.round(Math.abs(yb - ya) / 0.17)), sh = new T.Shape(), base = Math.min(ya, yb) - 0.35, sobe = yb > ya;
    sh.moveTo(a0, base); sh.lineTo(a0, ya);
    for (let i = 0; i < n; i++) { const f0 = i / n, f1 = (i + 1) / n, aA = a0 + (a1 - a0) * f0, aB = a0 + (a1 - a0) * f1, y1 = ya + (yb - ya) * f1;
      if (sobe) { sh.lineTo(aA, y1); sh.lineTo(aB, y1); } else { sh.lineTo(aB, ya + (yb - ya) * f0); sh.lineTo(aB, y1); } }
    sh.lineTo(a1, base); sh.lineTo(a0, base);
    const g = new T.ExtrudeGeometry(sh, { depth: u1 - u0, bevelEnabled: false }); g.translate(0, 0, u0);
    const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 0.3, uv.getY(i) / 0.3); uv.needsUpdate = true; return g;
  }
  /** Laje inclinada (rampa/forro de poço) de (a0, ya) a (a1, yb), espessura esp, faixa u0..u1. */
  function inclinada(P, a0, a1, ya, yb, u0, u1, esp, m) { const L = Math.hypot(a1 - a0, yb - ya), ang = Math.atan2(yb - ya, a1 - a0); P.caixa(L, esp, u1 - u0, (a0 + a1) / 2, (ya + yb) / 2, (u0 + u1) / 2, m, { rz: ang }); }

  // ─────────────────────────── materiais do estilo ───────────────────────────
  function kitEstacao(T, E, corLinha) {
    const es = E.estacao, K = {};
    K.parede = es.marmore ? mtex(T, 'mm' + es.azulejo, texMarmore(T, es.azulejo)) : mtex(T, 'az' + es.azulejo + (es.biselado ? 'b' : ''), texAzulejo(T, es.azulejo, es.rejunte, es.biselado), { roughness: 0.35 });
    K.rodape = es.marmore ? mtex(T, 'mmr', texMarmore(T, '#8a6f55')) : mtex(T, 'azr' + es.azulejo, texAzulejo(T, '#9a8f7c', es.rejunte, false), { roughness: 0.4 });
    K.concreto = mtex(T, 'ct_a8a29e', texConcreto(T, '#a8a29e'), { roughness: 0.9 });
    K.concretoE = mtex(T, 'ct_77736d', texConcreto(T, '#77736d'), { roughness: 0.95 });
    K.piso = mtex(T, 'tz' + es.piso, texTerrazzo(T, es.piso), { roughness: 0.7 });
    K.tatil = mtex(T, 'tt' + es.borda, texTatil(T, es.borda), { roughness: 0.8 });
    K.coping = std(T, 'coping', 0xe7e5e4, 0.6);
    K.coluna = std(T, 'col' + es.corColuna, es.corColuna || '#2f6b4f', 0.5, 0.2);
    K.forro = mtex(T, 'ct_d6d3d1', texConcreto(T, '#d6d3d1'), { roughness: 0.9 });
    K.luz = emis(T, '#fff7e0', 1.6); K.luzFria = emis(T, '#eaf6ff', 1.5);
    K.metal = std(T, 'metal_c', 0x9aa0a6, 0.35, 0.8); K.preto = std(T, 'preto', 0x151515, 0.6, 0.2); K.verde = std(T, 'verdeNY', 0x1f5a3a, 0.45, 0.5);
    K.vidro = vidro(T, '#a5c8d8', 0.32); K.degrau = mtex(T, 'degrau', texDegrau(T), { roughness: 0.8 }); K.rolante = mtex(T, 'rolante', texRolante(T), { roughness: 0.5, metalness: 0.5 });
    K.borracha = std(T, 'borracha', 0x111111, 0.8); K.madeira = std(T, 'madeiraBanco', 0x8a5a33, 0.6);
    K.faixa = mtex(T, 'fx' + corLinha, texFaixa(T, corLinha), { roughness: 0.35 });
    K.amarelo = std(T, 'amareloSeg', 0xf2c230, 0.5);
    return K;
  }

  // ─────────────────────────── nível de estação ───────────────────────────
  /** fase: null (pronta) ou o "vis" da fase atual da obra. Devolve { g, dyn: { paineis: [{ cv, tex, plat }], psd: [...], rolantes: [...], multidao } } */
  function nivel(eng, EL, ctx) {
    const T = eng.THREE, K0 = OD.kit(eng, false, 0), P = new OD.Pecas(T, K0), E = EL.E, es = E.estacao, C = EL.C, cor = C.cor || '#888888', K = kitEstacao(T, E, (es.faixa ? cor : '#94a3b8'));
    const fase = ctx && ctx.fase, pronta = !fase || fase === 'pronto' || fase === 'acabamento' || fase === 'via';
    const temAcab = !fase || fase === 'pronto' || fase === 'acabamento', temEstr = !fase || ['estrutura', 'via', 'acabamento', 'pronto'].indexOf(fase) >= 0;
    const cx = EL.caixa, yT = EL.yT, yP = EL.yP, S = EL.S, L2 = EL.Lp / 2, y0 = cx.y0, y1 = cx.y1, dyn = { paineis: [], psd: [], rolantes: [], catracas: [], luzes: [] };
    const elev = EL.tipo === 'elevada', sup = EL.nivel === 'superficie', sub = !elev && !sup;
    const parede = temAcab ? K.parede : K.concretoE, rodape = temAcab ? K.rodape : K.concretoE;
    const g = new T.Group(); g.userData.metroNivel = EL.e.id + '|' + C.id;
    if (!temEstr && sub) { obraSuperficie(P, EL, K, fase); P.finalizar(g); return { g, dyn }; }

    // ── caixa (subterrânea) ──
    if (sub) {
      const tun = (EL.S.mX && EL.S.vias.some((v) => v.dentro) ? EL.S.mX : EL.S.m) + E.W / 2 + 0.9;
      bx(P, cx.a0, cx.a1, y0 - 0.6, y0, cx.u0 - 0.4, cx.u1 + 0.4, K.concretoE, 3);   /* laje de fundo */
      bx(P, cx.a0, cx.a1, y1, y1 + 0.5, cx.u0 - 0.4, cx.u1 + 0.4, K.concretoE, 3);   /* laje de cobertura */
      if (es.teto !== 'abobada' && es.teto !== 'tubo') bx(P, cx.a0, cx.a1, y1 - 0.02, y1, cx.u0, cx.u1, temAcab ? K.forro : K.concretoE, 2);
      [-1, 1].forEach((s) => {
        const u = s > 0 ? cx.u1 : cx.u0, ue = s > 0 ? [u, u + 0.4] : [u - 0.4, u];
        const vaos = (EL.aberturas || []).filter((v) => v.tipo === 'caixaLado' && v.sg === s);   /* [269ª] passagem de baldeação */
        paredeVaos(P, cx.a0, cx.a1, y0, y1, ue[0], ue[1], parede, 0.6, vaos);   /* parede de azulejo */
        if (temAcab) {
          const ui = s > 0 ? [u - 0.02, u] : [u, u + 0.02], yb = Math.max(y0, yP);
          paredeVaos(P, cx.a0, cx.a1, yb, yb + 0.9, ui[0] - s * 0.01, ui[1] - s * 0.01, rodape, 0.6, vaos);   /* rodapé */
          if (es.faixa) paredeVaos(P, cx.a0, cx.a1, yb + 2.45, yb + 2.75, ui[0] - s * 0.012, ui[1] - s * 0.012, K.faixa, 0.3, vaos);
        }
        /* paredes de topo com o vão do túnel */
        [cx.a0, cx.a1].forEach((a, i) => { const aa = i ? [a, a + 0.4] : [a - 0.4, a]; bx(P, aa[0], aa[1], y0, y1, s > 0 ? tun : cx.u0, s > 0 ? cx.u1 : -tun, parede, 0.6); bx(P, aa[0], aa[1], yT + 4.7, y1, -tun, tun, parede, 0.6); });
      });
      /* enchimento entre plataforma lateral e parede (estação rasa: a caixa é mais larga por causa da área de controle) */
      const vaoS = (sg) => (EL.aberturas || []).filter((v) => v.tipo === 'caixaLado' && v.sg === sg);
      S.plats.forEach((p) => { if (p.u1 < cx.u1 - 0.5 && p.u1 > 0) paredeVaos(P, -L2, L2, y0, y1, p.u1, cx.u1, parede, 0.6, vaoS(1)); if (p.u0 > cx.u0 + 0.5 && p.u0 < 0) paredeVaos(P, -L2, L2, y0, y1, cx.u0, p.u0, parede, 0.6, vaoS(-1)); });
      /* [269ª] boca da passagem de baldeação na parede da plataforma: forro e laterais do vão */
      (EL.aberturas || []).filter((v) => v.tipo === 'caixaLado').forEach((v) => { const u0 = Math.min(v.uPlat, v.sg * cx.u1), u1 = Math.max(v.uPlat, v.sg * cx.u1); bx(P, v.a0, v.a1, v.y1, v.y1 + 0.3, u0, u1, K.concretoE, 2); });
      if (cx.ctrl) [-1, 1].forEach((s) => { const um = s * (S.m + S.borda); bx(P, L2 + 13, cx.a1, y0, y1, Math.min(0, um), Math.max(0, um), parede, 0.6); bx(P, cx.a0, -L2 - 13, y0, y1, Math.min(0, um), Math.max(0, um), parede, 0.6); });
      /* abóbada (Paris/Moscou) ou tubo (Londres) */
      if (es.teto === 'abobada') abobada(P, T, cx.a0, cx.a1, y0, cx.u0, cx.u1, (es.alturaAbobada || 5.9) + (yP - y0) * 0.2, temAcab ? K.parede : K.concretoE);
      if (es.teto === 'tubo') S.plats.forEach((p) => { const uc = (p.u0 + p.u1) / 2 + (p.u0 + p.u1 > 0 ? -1.4 : 1.4); tubo(P, T, cx.a0, cx.a1, uc, yP + 0.8, 3.45, temAcab ? K.parede : K.concretoE); });
    } else {
      /* elevada / superfície: estrutura aberta, laje sob as vias e plataformas */
      if (elev) {
        bx(P, cx.a0, cx.a1, y0 - 1.2, y0, cx.u0 - 0.2, cx.u1 + 0.2, K.concretoE, 3);
        const uCol = Math.max(cx.u1 + 0.8, R.CALCADA - 1.55); for (let a = cx.a0 + 3; a <= cx.a1 - 3; a += 15) { [-1, 1].forEach((s) => { const u = s * uCol; bx(P, a - 0.35, a + 0.35, 0, y0 - 1.2, u - 0.35, u + 0.35, K.verde); }); bx(P, a - 0.5, a + 0.5, y0 - 2.0, y0 - 1.2, -uCol - 0.45, uCol + 0.45, K.verde); }
      }
      /* coberturas das plataformas */
      if (temAcab) S.plats.forEach((p) => { const uc = (p.u0 + p.u1) / 2; for (let a = -L2 + 4; a <= L2 - 4; a += 9) bx(P, a - 0.08, a + 0.08, yP, yP + 3.2, uc - 0.08, uc + 0.08, K.verde); bx(P, -L2 + 2, L2 - 2, yP + 3.2, yP + 3.35, p.u0 - 0.3, p.u1 + 0.3, std(T, 'telhaEl', 0x3f4c44, 0.6, 0.3)); });
    }

    // ── plataformas ──
    S.plats.forEach((p) => {
      const bur = EL.buracoPlat.filter((b) => b.plat === p.i);
      R.retMenos({ a0: p.a0, a1: p.a1, u0: p.u0, u1: p.u1 }, bur).forEach((r) => { bx(P, r.a0, r.a1, y0, yP - 0.04, r.u0, r.u1, K.concreto, 2); bx(P, r.a0, r.a1, yP - 0.04, yP, r.u0, r.u1, temAcab ? K.piso : K.concreto, 2); });
      if (!temAcab) return;
      /* bordas: faixa tátil amarela (61 cm) + capa branca, só do lado das vias */
      S.vias.forEach((v) => { if (v.expresso && !v.dentro) return; const lado = v.u > p.u1 ? 1 : v.u < p.u0 ? -1 : 0; if (!lado) return; const ue = lado > 0 ? p.u1 : p.u0, dist = Math.abs(v.u - ue); if (dist > E.W / 2 + 0.6) return;
        bx(P, p.a0, p.a1, yP, yP + 0.006, lado > 0 ? ue - 0.75 : ue + 0.14, lado > 0 ? ue - 0.14 : ue + 0.75, K.tatil, 0.6); bx(P, p.a0, p.a1, yP - 0.08, yP + 0.004, lado > 0 ? ue - 0.14 : ue, lado > 0 ? ue : ue + 0.14, K.coping);
        if (es.avisoVao) for (let a = p.a0 + 6; a < p.a1 - 6; a += 24) P.add(new T.PlaneGeometry(3.2, 0.35), mtex(T, 'vao', texPlaca(T, 'CUIDADO COM O VÃO', '#fde047', '#111', 512, 56)), a, yP + 0.008, ue - lado * 0.45, { rx: -Math.PI / 2, rz: lado > 0 ? 0 : Math.PI });
      });
      /* bancos, lixeiras, mapa da rede */
      const uc = (p.u0 + p.u1) / 2, pw = p.u1 - p.u0, uBanco = pw > 6 ? uc : (p.u0 + p.u1 > 0 ? p.u1 - 0.5 : p.u0 + 0.5);
      for (let a = -L2 + 12; a < L2 - 8; a += 24) { bx(P, a - 1.1, a + 1.1, yP + 0.42, yP + 0.47, uBanco - 0.22, uBanco + 0.22, K.madeira); [-0.9, 0.9].forEach((d) => bx(P, a + d - 0.05, a + d + 0.05, yP, yP + 0.42, uBanco - 0.18, uBanco + 0.18, K.metal)); P.cil(0.22, 0.22, 0.85, a + 4, yP + 0.425, uBanco, K.preto, { seg: 12 }); }
    });

    // ── colunas ──
    if (temEstr && sub && es.colunas !== 'nenhuma') {
      const esp = es.colEsp || 4.6, topo = y1;
      const coluna = (a, u, yb) => {
        const h = topo - yb, yc = yb + h / 2;
        if (es.colunas === 'perfilI') { bx(P, a - 0.16, a + 0.16, yb, topo, u - 0.012, u + 0.012, K.coluna); bx(P, a - 0.16, a - 0.13, yb, topo, u - 0.14, u + 0.14, K.coluna); bx(P, a + 0.13, a + 0.16, yb, topo, u - 0.14, u + 0.14, K.coluna); bx(P, a - 0.2, a + 0.2, yb, yb + 0.12, u - 0.18, u + 0.18, K.coluna); }
        else if (es.colunas === 'redonda') { P.cil(0.15, 0.15, h, a, yc, u, K.coluna, { seg: 14 }); P.cil(0.22, 0.25, 0.25, a, yb + 0.125, u, K.coluna, { seg: 14 }); P.cil(0.25, 0.16, 0.3, a, topo - 0.15, u, K.coluna, { seg: 14 }); }
        else if (es.colunas === 'pilar') bx(P, a - 0.35, a + 0.35, yb, topo, u - 0.35, u + 0.35, K.concreto, 1.5);
        else if (es.colunas === 'pilono') { bx(P, a - 1.6, a + 1.6, yb, topo, u - 1.1, u + 1.1, temAcab ? mtex(T, 'mmP', texMarmore(T, '#e8dcc4')) : K.concretoE, 1.2); }
      };
      /* entre as vias (dentro da caixa) — NY: perfis a cada 5 pés */
      if (S.tipo === 'lateral' || S.tipo === 'expressa') { const passo = (E.estacao.colunas === 'perfilI' || E.estacao.colunas === 'redonda') ? esp / 2 : esp; for (let a = cx.a0 + 1; a <= cx.a1 - 1; a += passo) coluna(a, 0, y0); }
      S.plats.forEach((p) => {
        const pw = p.u1 - p.u0, uc = (p.u0 + p.u1) / 2;
        const linhas = es.colunas === 'pilono' ? [p.u0 + 1.1, p.u1 - 1.1].filter(() => pw > 6) : pw > 8 ? [uc - pw * 0.22, uc + pw * 0.22] : (pw > 5 ? [uc] : [p.u0 + p.u1 > 0 ? p.u0 + 1.2 : p.u1 - 1.2]);
        linhas.forEach((u) => { for (let a = -L2 + esp / 2; a <= L2 - esp / 2; a += es.colunas === 'pilono' ? esp : esp) { if (EL.escadas.some((r) => a > r.a0 - 0.6 && a < r.a1 + 0.6 && u > r.u0 - 0.6 && u < r.u1 + 0.6)) continue; coluna(a, u, yP); } });
      });
    }

    // ── forro: luminárias, placas, relógios ──
    if (temAcab) {
      S.plats.forEach((p) => {
        const uc = (p.u0 + p.u1) / 2, yl = (sub ? y1 : yP + 3.2) - 0.12;
        if (es.luz === 'lustre') for (let a = -L2 + 8; a <= L2 - 8; a += 12) { P.cil(0.02, 0.02, 1.4, a, yl - 0.7, uc, K.metal, { seg: 4 }); P.toro(0.45, 0.04, a, yl - 1.4, uc, std(T, 'ouro', 0xc9a227, 0.3, 0.9), { rx: Math.PI / 2 }); P.esfera(0.28, a, yl - 1.45, uc, K.luz); }
        else if (es.luz === 'onda') { for (let a = -L2; a < L2; a += 2) bx(P, a, a + 2.02, yl - 0.25 - Math.sin(a * 0.35) * 0.12, yl - 0.18 - Math.sin(a * 0.35) * 0.12, uc - 0.12, uc + 0.12, K.luz); }
        else { const lin = es.luz === 'linear'; for (let a = -L2 + 2; a <= L2 - 2; a += lin ? 6 : 3.5) { bx(P, a - (lin ? 2.8 : 1.3), a + (lin ? 2.8 : 1.3), yl - 0.08, yl, uc - 0.09, uc + 0.09, K.luz); if (!lin) bx(P, a - 1.35, a + 1.35, yl, yl + 0.04, uc - 0.12, uc + 0.12, K.metal); } }
        /* placas suspensas com o nome + bolinhas das linhas que param */
        const bolas = linhasQueParam(EL).map((L) => ({ s: L.sigla, c: L.cor }));
        const mPl = mtex(T, 'plN' + EL.e.nome + bolas.map((b) => b.s).join(''), texPlaca(T, EL.e.nome, es.placa[0], es.placa[1], 1024, 128, bolas));
        for (let a = -L2 + 20; a <= L2 - 20; a += 40) { [p.u0 + 0.6, p.u1 - 0.6].forEach((u, i) => { if (p.u1 - p.u0 < 6 && i) return; P.cil(0.012, 0.012, 0.5, a - 1.6, yl - 0.25, u, K.metal, { seg: 4 }); P.cil(0.012, 0.012, 0.5, a + 1.6, yl - 0.25, u, K.metal, { seg: 4 }); bx(P, a - 1.9, a + 1.9, yl - 0.95, yl - 0.5, u - 0.025, u + 0.025, K.preto); placaZ(P, a, yl - 0.725, u + 0.03, 3.7, 0.44, mPl, 1); placaZ(P, a, yl - 0.725, u - 0.03, 3.7, 0.44, mPl, -1); }); }
        /* relógio de contagem regressiva (LED, atualizado pelo runtime) */
        [-L2 * 0.35, L2 * 0.35].forEach((a) => { const cv = document.createElement('canvas'); cv.width = 512; cv.height = 128; const tx2 = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx2.colorSpace = T.SRGBColorSpace; const mm = new T.MeshBasicMaterial({ map: tx2 });
          bx(P, a - 1.05, a + 1.05, yl - 1.1, yl - 0.5, uc - 0.08, uc + 0.08, K.preto); P.cil(0.015, 0.015, 0.5, a, yl - 0.25, uc, K.metal, { seg: 4 });
          [-1, 1].forEach((s) => { const m2 = new T.Mesh(new T.PlaneGeometry(1.95, 0.5), mm); m2.position.set(a, yl - 0.8, uc + s * 0.085); m2.rotation.y = s > 0 ? 0 : Math.PI; g.add(m2); });
          dyn.paineis.push({ cv, tex: tx2, plat: p.i, a }); });
      });
      /* tabuletas de mosaico / placas esmaltadas e cartazes nas paredes */
      if (sub) [-1, 1].forEach((s) => { const u = s > 0 ? cx.u1 - 0.035 : cx.u0 + 0.035, yb = yP;
        const temPlat = S.plats.some((p) => (s > 0 ? p.u1 >= cx.u1 - 0.6 : p.u0 <= cx.u0 + 0.6)) || S.tipo === 'central' || S.tipo === 'expressa';
        if (!temPlat) return;
        const mN = es.nomeMosaico ? mtex(T, 'mo' + EL.e.nome + cor, texMosaico(T, EL.e.nome, es.faixa ? cor : '#7b5e3b')) : mtex(T, 'pe' + EL.e.nome + es.placa[0], texPlaca(T, EL.e.nome, es.placa[0], es.placa[1], 1024, 160, null));
        for (let a = -L2 + 7.5; a <= L2 - 7.5; a += 15) placaZ(P, a, yb + 1.95, u, es.nomeMosaico ? 3.0 : 2.6, es.nomeMosaico ? 0.56 : 0.42, mN, -s);
        let i = 0; for (let a = -L2 + 15; a <= L2 - 15; a += 15) { if (i % 2 === 0) { bx(P, a - 0.78, a + 0.78, yb + 0.95, yb + 3.05, s > 0 ? u - 0.03 : u, s > 0 ? u : u + 0.03, K.preto); placaZ(P, a, yb + 2.0, u - s * 0.033, 1.4, 2.0, mtex(T, 'cz' + ((a | 0) + i) % 6, texCartaz(T, ((a / 15 | 0) + 60) % 6)), -s); } i++; }
      });
    }

    // ── mezaninos / áreas de controle ──
    EL.mez.forEach((m) => {
      const ym = m.y, larg = m.u1, alto = m.controle ? 0 : 3.0;
      R.retMenos({ a0: m.a0, a1: m.a1, u0: m.u0, u1: m.u1 }, m.buracos).forEach((r) => { if (!m.controle) bx(P, r.a0, r.a1, ym - 0.5, ym - 0.03, r.u0, r.u1, K.concretoE, 3); bx(P, r.a0, r.a1, ym - 0.03, ym, r.u0, r.u1, temAcab ? K.piso : K.concreto, 2); });
      if (m.controle && sub) { bx(P, m.a0, m.a1, y0, ym - 0.03, m.u0, m.u1, K.concreto, 2); }
      if (!m.controle && (sub || elev)) {
        bx(P, m.a0, m.a1, ym + alto, ym + alto + 0.5, m.u0 - 0.3, m.u1 + 0.3, K.concretoE, 3);   /* laje de cima */
        if (temAcab) bx(P, m.a0, m.a1, ym + alto - 0.02, ym + alto, m.u0, m.u1, K.forro, 2);
        [-1, 1].forEach((s) => { const u = s > 0 ? m.u1 : m.u0; paredeVaos(P, m.a0, m.a1, ym, ym + alto, s > 0 ? u : u - 0.3, s > 0 ? u + 0.3 : u, elev ? std(T, 'elCasa', 0x6b7d6e, 0.6, 0.2) : parede, 0.6, (EL.aberturas || []).filter((v) => v.tipo === 'mezLado' && v.sg === s && v.a0 < m.a1 && v.a1 > m.a0)); });
        [m.a0, m.a1].forEach((a, i) => { const aa = i ? [a, a + 0.3] : [a - 0.3, a]; const portas = EL.escadas.filter((r) => r.rua && ((i && r.a1 > a - 0.5 && r.a0 < a + 0.5) || (!i && r.a0 < a + 0.5 && r.a1 > a - 0.5))).concat((EL.aberturas || []).filter((v) => v.tipo === 'mezTopo' && Math.abs(v.a - a) < 0.5));
          let u = m.u0; portas.sort((x, y) => x.u0 - y.u0).forEach((r) => { bx(P, aa[0], aa[1], ym, ym + alto, u, r.u0 - 0.05, parede, 0.6); u = r.u1 + 0.05; }); bx(P, aa[0], aa[1], ym, ym + alto, u, m.u1, parede, 0.6); });
        if (temAcab) for (let a = m.a0 + 2; a < m.a1 - 1; a += 4) [-larg / 2, larg / 2].forEach((u) => bx(P, a - 1.3, a + 1.3, ym + alto - 0.1, ym + alto - 0.02, u - 0.09, u + 0.09, K.luz));
        if (elev && temAcab) [-1, 1].forEach((s) => { for (let a = m.a0 + 2; a < m.a1 - 2; a += 3) bx(P, a - 1.2, a + 1.2, ym + 1.0, ym + 2.2, s * (m.u1 + 0.32) - 0.02, s * (m.u1 + 0.32) + 0.02, K.vidro); });
        /* guarda-corpo nas aberturas das escadas */
        if (temAcab) m.buracos.forEach((b) => { [b.u0, b.u1].forEach((u) => { P.cil(0.025, 0.025, b.a1 - b.a0, (b.a0 + b.a1) / 2, ym + 1.0, u, K.metal, { rz: Math.PI / 2, seg: 6 }); for (let a = b.a0; a <= b.a1; a += 1.2) P.cil(0.02, 0.02, 1.0, a, ym + 0.5, u, K.metal, { seg: 6 }); }); });
        if (m.banheiro && temEstr) banheiro(P, T, K, m.banheiro, ym, temAcab);   /* [269ª] */
      }
    });
    // ── linhas de bloqueio (catracas, portão, giratória), bilheteria e máquinas ──
    if (temAcab) {
      EL.catracas.forEach((c) => {
        const ym = c.y, a = c.a; let u = c.u0;
        c.lanes.forEach((ln) => {
          if (ln.u0 - u > 0.05) grade(P, K, a, ym, u, ln.u0);
          if (ln.tipo === 'catraca') {
            /* corpo da catraca à direita da passagem + leitora (OMNY/cartão) + braços (tripé) animados */
            bx(P, a - 0.42, a + 0.42, ym, ym + 0.98, ln.u1, ln.u1 + 0.22, K.metal); bx(P, a - 0.12, a + 0.12, ym + 0.98, ym + 1.03, ln.u1 + 0.02, ln.u1 + 0.2, K.preto);
            P.add(new T.PlaneGeometry(0.16, 0.12), emis(T, '#22c55e', 1.3), a - c.sinal * 0.2, ym + 1.035, ln.u1 + 0.11, { rx: -Math.PI / 2 });
            const tri = P.sub(a, ym + 0.88, ln.u1, { parte: 'tripe' }, (Q) => { for (let k = 0; k < 3; k++) { const an = k * TAU / 3; Q.add(new T.CylinderGeometry(0.022, 0.022, 0.5, 6), K.metal, 0, Math.sin(an) * 0.25, -0.25 + 0 * Math.cos(an), { rx: Math.PI / 2 + 0, rz: 0 }); } });
            tri.rotation.set(0, 0, 0); tri.userData.eixo = 'x'; dyn.catracas.push({ g: tri, a, u0: ln.u0, u1: ln.u1, y: ym, t: 0, sinal: c.sinal });
          } else if (ln.tipo === 'portao') {
            bx(P, a - 0.05, a + 0.05, ym, ym + 1.1, ln.u0 - 0.06, ln.u0, K.metal);
            const gp = P.sub(a, ym, ln.u0, { parte: 'portaoEmerg' }, (Q) => { Q.caixa(0.04, 0.9, ln.u1 - ln.u0, 0, 0.55, (ln.u1 - ln.u0) / 2, std(T, 'portaoE', 0xb91c1c, 0.5, 0.4)); Q.caixa(0.05, 0.05, ln.u1 - ln.u0, 0, 1.0, (ln.u1 - ln.u0) / 2, K.metal); });
            dyn.catracas.push({ g: gp, a, u0: ln.u0, u1: ln.u1, y: ym, t: 0, portao: true, sinal: c.sinal });
            P.add(new T.PlaneGeometry(0.5, 0.25), mtex(T, 'emerg', texPlaca(T, 'SAÍDA DE EMERGÊNCIA', '#b91c1c', '#fff', 512, 96)), a + 0.06, ym + 1.25, (ln.u0 + ln.u1) / 2, { ry: Math.PI / 2 });
          } else if (ln.tipo === 'giratoria') {
            /* HEET: catraca giratória de corpo inteiro (gaiola de 2,2 m) */
            const uc2 = (ln.u0 + ln.u1) / 2; P.cil(0.05, 0.05, 2.2, a, ym + 1.1, uc2, K.metal, { seg: 8 }); bx(P, a - 0.7, a + 0.7, ym + 2.2, ym + 2.3, ln.u0 - 0.2, ln.u1 + 0.2, K.metal);
            for (let k = 0; k < 8; k++) { const an = k * TAU / 8; bx(P, a + Math.cos(an) * 0.35 - 0.01, a + Math.cos(an) * 0.35 + 0.01, ym + 0.1, ym + 2.1, uc2 + Math.sin(an) * 0.35 - 0.01, uc2 + Math.sin(an) * 0.35 + 0.01, K.metal); }
            [ln.u0 - 0.1, ln.u1 + 0.1].forEach((u2) => bx(P, a - 0.7, a + 0.7, ym, ym + 2.2, u2 - 0.03, u2 + 0.03, K.metal));
          }
          u = ln.u1 + (ln.tipo === 'catraca' ? 0.22 : 0);
        });
        if (c.u1 - u > 0.05) grade(P, K, a, ym, u, c.u1);
      });
      EL.cabines.forEach((cb) => { const a = cb.a, u = cb.u; bx(P, a - 1.2, a + 1.2, cb.y, cb.y + 1.0, u - 0.9, u + 0.9, std(T, 'cabine', 0x8b5e34, 0.6)); bx(P, a - 1.2, a + 1.2, cb.y + 1.0, cb.y + 2.3, u - 0.9, u + 0.9, K.vidro); bx(P, a - 1.25, a + 1.25, cb.y + 2.3, cb.y + 2.6, u - 0.95, u + 0.95, K.preto);
        [-1, 1].forEach((s) => placaX(P, a + s * 1.26, cb.y + 2.45, u, 1.8, 0.26, mtex(T, 'atend', texPlaca(T, 'ATENDIMENTO', '#111', '#fff', 512, 72)), s)); });
      EL.maquinas.forEach((mq, i) => { const a = mq.a, u = mq.u; const s = u > 0 ? 1 : -1; bx(P, a - 0.45, a + 0.45, mq.y, mq.y + 1.85, u - s * 0.3 - 0.3, u - s * 0.3 + 0.3, std(T, 'maq', 0x1f3a8a, 0.4, 0.3)); P.add(new T.PlaneGeometry(0.42, 0.32), emis(T, '#7dd3fc', 1.2), a, mq.y + 1.3, u - s * 0.61, { ry: s > 0 ? Math.PI : 0 }); P.add(new T.PlaneGeometry(0.8, 0.22), mtex(T, 'recarga', texPlaca(T, 'RECARGA', '#facc15', '#111', 256, 64)), a, mq.y + 1.68, u - s * 0.61, { ry: s > 0 ? Math.PI : 0 }); });
    }

    // ── escadas fixas e rolantes ──
    EL.escadas.forEach((r) => {
      const w = r.u1 - r.u0, ya = r.ya, yb = r.yb, alto = Math.max(ya, yb), baixo = Math.min(ya, yb), aAlto = ya > yb ? r.a0 : r.a1;
      if (!temEstr) return;
      if (r.tipo === 'rolante') {
        const nR = r.nRol || 1, wR = 1.0, wF = Math.max(0.9, w - nR * (wR + 0.3));
        /* escada fixa ao lado */
        P.add(escadaGeo(T, r.a0, r.a1, ya, yb, r.u0, r.u0 + wF), temAcab ? K.degrau : K.concreto, 0, 0, 0);
        for (let k = 0; k < nR; k++) {
          const u0 = r.u0 + wF + 0.15 + k * (wR + 0.3), u1 = u0 + wR, um = (u0 + u1) / 2;
          const L = Math.hypot(r.a1 - r.a0, yb - ya), ang = Math.atan2(yb - ya, r.a1 - r.a0);
          const deg = new T.Mesh(new T.PlaneGeometry(L, wR - 0.1), temAcab ? K.rolante.clone() : K.concreto); if (temAcab) { deg.material.map = K.rolante.map.clone(); deg.material.map.needsUpdate = true; deg.material.map.repeat.set(L / 0.4, 1); deg.material.userData = {}; dyn.rolantes.push({ m: deg.material, sobe: (k % 2) ? 1 : -1 }); }
          deg.geometry.rotateX(-Math.PI / 2); deg.position.set((r.a0 + r.a1) / 2, (ya + yb) / 2 + 0.02, um); deg.rotation.z = ang; g.add(deg);
          inclinada(P, r.a0, r.a1, ya - 0.5, yb - 0.5, u0, u1, 0.9, K.metal);   /* treliça */
          [u0 - 0.06, u1 + 0.06].forEach((u) => { inclinada(P, r.a0, r.a1, ya + 0.55, yb + 0.55, u - 0.012, u + 0.012, 0.85, K.vidro); inclinada(P, r.a0, r.a1, ya + 1.0, yb + 1.0, u - 0.04, u + 0.04, 0.07, K.borracha); });
        }
      } else {
        P.add(escadaGeo(T, r.a0, r.a1, ya, yb, r.u0, r.u1), temAcab ? K.degrau : K.concreto, 0, 0, 0);
        if (temAcab) [r.u0 + 0.04, r.u1 - 0.04].forEach((u) => inclinada(P, r.a0, r.a1, ya + 0.9, yb + 0.9, u - 0.025, u + 0.025, 0.05, K.metal));
      }
      /* poço: paredes laterais e forro inclinado onde a escada passa por dentro da terra */
      if (sub || r.rua) {
        const subT = r.rua && !elev && !sup, topoA = subT ? Math.min(0, ya + 2.9) : ya + 3.0, topoB = subT ? Math.min(0, yb + 2.9) : yb + 3.0;
        [r.u0 - 0.25, r.u1].forEach((u) => { const sh = new T.Shape(); sh.moveTo(r.a0, ya - 0.5); sh.lineTo(r.a1, yb - 0.5); sh.lineTo(r.a1, topoB); sh.lineTo(r.a0, topoA); sh.lineTo(r.a0, ya - 0.5); const gg = new T.ExtrudeGeometry(sh, { depth: 0.25, bevelEnabled: false }); gg.translate(0, 0, u); const uv = gg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 0.6, uv.getY(i) / 0.6); P.add(gg, r.rua ? (temAcab ? K.parede : K.concretoE) : (temAcab ? K.parede : K.concretoE), 0, 0, 0); });
        if (!r.rua && sub) inclinada(P, r.a0, r.a1, ya + 3.25, yb + 3.25, r.u0 - 0.25, r.u1 + 0.25, 0.4, temAcab ? K.forro : K.concretoE);
        if (r.rua && !elev && !sup) bx(P, aAlto - (ya > yb ? 0.3 : 0), aAlto + (ya > yb ? 0 : 0.3), baixo - 0.5, alto, r.u0 - 0.25, r.u1 + 0.25, K.concretoE, 3);
      }
    });

    // ── entradas na calçada ──
    if (EL.entradas.length) EL.entradas.forEach((en, i) => entrada(P, T, K, EL, en, i, temAcab, fase, g));
    // ── portas de plataforma ──
    if (temAcab && es.psd && es.psd !== 'nenhuma') portasPlataforma(P, T, K, EL, g, dyn);
    // ── superfície durante a obra ──
    if (fase && fase !== 'pronto') obraSuperficie(P, EL, K, fase);
    P.finalizar(g);
    g.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = !sub; } });
    return { g, dyn };
  }
  /** [269ª] Parede (caixa a0..a1 × y0..y1 × u0..u1) com vãos no plano (a, y): vaos = [{ a0, a1, y0, y1 }]. */
  function paredeVaos(P, a0, a1, y0, y1, u0, u1, mat, esc, vaos) {
    if (!vaos || !vaos.length) { bx(P, a0, a1, y0, y1, u0, u1, mat, esc); return; }
    R.retMenos({ a0, a1, u0: y0, u1: y1 }, vaos.map((v) => ({ a0: v.a0, a1: v.a1, u0: v.y0, u1: v.y1 }))).forEach((r) => bx(P, r.a0, r.a1, r.u0, r.u1, u0, u1, mat, esc));
  }
  /** [269ª] Sanitários no mezanino: 2 salas (masculino com mictórios, feminino), paredes de azulejo, portas, cabines, vasos, pias e espelhos. */
  function banheiro(P, T, K, B, ym, temAcab) {
    const h = 2.8, az = temAcab ? mtex(T, 'azBan', texAzulejo(T, '#f8fafc', '#cbd5e1', false), { roughness: 0.3 }) : K.concretoE, pisoB = mtex(T, 'pisoBan', tex(T, 'pisoBanT', 128, 128, (g, w, hh) => { g.fillStyle = '#9ca3af'; g.fillRect(0, 0, w, hh); g.fillStyle = '#6b7280'; for (let y = 0; y < hh; y += 32) for (let x = 0; x < w; x += 32) if ((x + y) % 64 === 0) g.fillRect(x, y, 32, 32); }), { roughness: 0.4 });
    const louca = std(T, 'louca', 0xf8fafc, 0.15, 0), inox = std(T, 'inoxBan', 0xcbd5e1, 0.25, 0.8), div = std(T, 'divBan2', 0x9fb0c4, 0.5, 0.1), espelho = std(T, 'espelhoB', 0xc9d6e3, 0.06, 0.35);   /* sem mapa de ambiente um espelho metálico fica preto: tom claro e pouco metal */
    bx(P, B.a0, B.a1, ym + 0.001, ym + 0.012, B.u0, B.u1, pisoB, 0.6);
    /* paredes: frente (u0) com as 2 portas, fundo (u1 é a parede do mezanino), divisória no meio, cabeceiras */
    paredeVaos(P, B.a0 - 0.3, B.a1 + 0.3, ym, ym + h, B.u0 - 0.3, B.u0, az, 0.6, B.portas.map(([a0, a1]) => ({ a0, a1, y0: ym, y1: ym + 2.1 })));
    bx(P, B.meio - 0.15, B.meio + 0.15, ym, ym + h, B.u0, B.u1, az, 0.6); bx(P, B.a0 - 0.3, B.a0, ym, ym + h, B.u0, B.u1, az, 0.6); bx(P, B.a1, B.a1 + 0.3, ym, ym + h, B.u0, B.u1, az, 0.6);
    bx(P, B.a0 - 0.3, B.a1 + 0.3, ym + h, ym + h + 0.08, B.u0 - 0.3, B.u1, K.forro, 2);
    if (!temAcab) return;
    [[B.a0, B.meio - 0.15, 'M'], [B.meio + 0.15, B.a1, 'F']].forEach(([a0, a1, sx], i) => {
      const porta = B.portas[i], ap = (porta[0] + porta[1]) / 2;
      P.add(new T.PlaneGeometry(1.0, 0.3), mtex(T, 'banPl' + sx, texPlaca(T, sx === 'M' ? '🚹 MASCULINO' : '🚺 FEMININO', '#111', '#fff', 512, 96)), ap, ym + 2.35, B.u0 - 0.31, { ry: Math.PI });
      /* pias com espelho junto à porta; cabines no fundo */
      const aPia = sx === 'M' ? a0 + 0.6 : a1 - 0.6; bx(P, aPia - 0.3, aPia + 0.3, ym + 0.8, ym + 0.9, B.u0 + 0.05, B.u0 + 0.6, louca); bx(P, aPia - 0.45, aPia + 0.45, ym + 1.2, ym + 2.0, B.u0 + 0.01, B.u0 + 0.03, espelho); P.cil(0.02, 0.02, 0.2, aPia, ym + 1.0, B.u0 + 0.12, inox, { seg: 6 });
      const nCab = 2, wC = (a1 - a0 - 0.2) / (sx === 'M' ? 3 : 2);
      for (let k = 0; k < nCab; k++) { const ac = (sx === 'M' ? a1 - 0.1 - wC * (k + 0.5) : a0 + 0.1 + wC * (k + 0.5)), uFundo = B.u1 - 0.06;
        bx(P, ac - wC / 2, ac - wC / 2 + 0.03, ym + 0.15, ym + 2.0, uFundo - 1.5, uFundo, div); bx(P, ac - wC / 2, ac + wC / 2, ym + 0.15, ym + 2.0, uFundo - 1.53, uFundo - 1.5, div);
        P.cil(0.2, 0.17, 0.4, ac, ym + 0.2, uFundo - 0.45, louca, { seg: 12 }); bx(P, ac - 0.2, ac + 0.2, ym + 0.4, ym + 0.75, uFundo - 0.18, uFundo - 0.02, louca); bx(P, ac - 0.19, ac + 0.19, ym + 0.41, ym + 0.44, uFundo - 0.65, uFundo - 0.25, std(T, 'tampa', 0x111111, 0.4)); }
      if (sx === 'M') { const ac = a0 + 0.1 + wC * 0.5; for (let k = -1; k <= 1; k += 2) { bx(P, ac + k * 0.3 - 0.17, ac + k * 0.3 + 0.17, ym + 0.55, ym + 1.15, B.u1 - 0.36, B.u1 - 0.06, louca); } }
      bx(P, (a0 + a1) / 2 - 1.2, (a0 + a1) / 2 + 1.2, ym + h - 0.08, ym + h - 0.02, (B.u0 + B.u1) / 2 - 0.1, (B.u0 + B.u1) / 2 + 0.1, K.luz);
    });
  }
  /** [269ª] Passagem de baldeação (túnel de pedestres entre os mezaninos/plataformas de dois níveis): piso, paredes de azulejo, forro,
   *  luminárias, placas "BALDEAÇÃO" com as bolinhas das linhas e a faixa de cor. Montada no referencial da passagem (a ao longo). */
  function passagem(eng, PS) {
    const T = eng.THREE, K0 = OD.kit(eng, false, 0), P = new OD.Pecas(T, K0), E = PS.para.E, K = kitEstacao(T, E, PS.para.C.cor || '#94a3b8'), es = E.estacao;
    const a0 = PS.a0 + 0.4, a1 = PS.a1 - 0.4, w = 1.5, hh = 2.7, ya = PS.ya, yb = PS.yb, L = a1 - a0, ang = Math.atan2(yb - ya, L), ym = (ya + yb) / 2, Ls = Math.hypot(L, yb - ya);
    P.caixa(Ls, 0.4, 2 * w + 0.6, (a0 + a1) / 2, ym - 0.2, 0, K.concretoE, { rz: ang }); P.caixa(Ls, 0.03, 2 * w, (a0 + a1) / 2, ym + 0.015, 0, K.piso, { rz: ang });
    P.caixa(Ls, 0.35, 2 * w + 0.6, (a0 + a1) / 2, ym + hh + 0.175, 0, K.concretoE, { rz: ang }); P.caixa(Ls, 0.02, 2 * w, (a0 + a1) / 2, ym + hh - 0.01, 0, K.forro, { rz: ang });
    [-1, 1].forEach((s) => { P.add(caixaUV(T, Ls, hh, 0.3, 0.6), K.parede, (a0 + a1) / 2, ym + hh / 2, s * (w + 0.15), { rz: ang }); if (es.faixa) P.caixa(Ls, 0.3, 0.02, (a0 + a1) / 2, ym + 1.9, s * (w - 0.011), K.faixa, { rz: ang }); P.add(caixaUV(T, Ls, 0.9, 0.02, 0.6), K.rodape, (a0 + a1) / 2, ym + 0.45, s * (w - 0.01), { rz: ang }); });
    for (let a = a0 + 2; a < a1 - 1; a += 4) { const y = ya + (yb - ya) * (a - a0) / L; P.caixa(2.4, 0.06, 0.2, a, y + hh - 0.06, 0, K.luz); }
    const bolas = PS.linhas.map((Lx) => ({ s: Lx.sigla, c: Lx.cor })), mP = mtex(T, 'bald' + bolas.map((b) => b.s).join(''), texPlaca(T, '↔ BALDEAÇÃO', es.placa[0], es.placa[1], 1024, 128, bolas));
    [a0 + 1.2, a1 - 1.2].forEach((a, i) => { const y = ya + (yb - ya) * (a - a0) / L; P.caixa(0.06, 0.45, 2.6, a, y + hh - 0.45, 0, K.preto); P.add(new T.PlaneGeometry(2.5, 0.38), mP, a + (i ? -0.035 : 0.035), y + hh - 0.45, 0, { ry: i ? -Math.PI / 2 : Math.PI / 2 }); });
    const g = new T.Group(); P.finalizar(g); const fr = PS.fr; g.position.set(fr.cx, 0, fr.cz); g.rotation.y = Math.atan2(-fr.tz, fr.tx); g.userData.metroPassagem = PS.id;
    g.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; } }); return g;
  }
  function linhasQueParam(EL) { const M = (window.MetroRede && MetroRede.mapaAtual() || {}).metro; if (!M) return [EL.C]; return R.linhasNoNivel(M, EL); }   /* [269ª] inclui as linhas que compartilham a via */
  function grade(P, K, a, y, u0, u1) { if (u1 - u0 < 0.05) return; P.cil(0.025, 0.025, u1 - u0, a, y + 1.0, (u0 + u1) / 2, K.metal, { rx: Math.PI / 2, seg: 6 }); for (let u = u0; u <= u1 + 1e-3; u += 0.12) P.cil(0.008, 0.008, 1.0, a, y + 0.5, u, K.metal, { seg: 4 }); }
  /** Abóbada elíptica (seção) varrida ao longo de a. */
  function abobada(P, T, a0, a1, yBase, u0, u1, h, m) {
    /* casca da abóbada como faixa (só a face de dentro, dupla face): UV = (comprimento ao longo da estação, comprimento do arco) / 0,6 m — azulejos alinhados */
    const n = 28, cu = (u0 + u1) / 2, ru = (u1 - u0) / 2, pts = []; let arc = 0;
    for (let i = 0; i <= n; i++) { const t = Math.PI * i / n, u = cu + Math.cos(t) * ru, y = yBase + 1.0 + Math.sin(t) * (h - 1.0); if (i) arc += Math.hypot(u - pts[i - 1][0], y - pts[i - 1][1]); pts.push([u, y, arc]); }
    const pos = [], uv = [], idx = []; [a0, a1].forEach((a, j) => pts.forEach(([u, y, s]) => { pos.push(a, y, u); uv.push((a - a0) / 0.6, s / 0.6); }));
    for (let i = 0; i < n; i++) { const p0 = i, p1 = i + 1, q0 = n + 1 + i, q1 = n + 2 + i; idx.push(p0, q0, p1, p1, q0, q1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    P.add(g, m.side === 2 ? m : dupla(m), 0, 0, 0);
  }
  /** Pirâmide de base retangular L × W e altura h (base em y = 0, centrada). */
  function piramide(T, L, W, h) { const a = L / 2, b = W / 2, v = [[-a, 0, -b], [a, 0, -b], [a, 0, b], [-a, 0, b]], ap = [0, h, 0], pos = []; for (let i = 0; i < 4; i++) { const p = v[i], q = v[(i + 1) % 4]; pos.push(...p, ...ap, ...q); } pos.push(...v[0], ...v[1], ...v[2], ...v[0], ...v[2], ...v[3]); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); const uv = new Float32Array(pos.length / 3 * 2); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.computeVertexNormals(); return g; }
  /** Tubo (Londres): casca cilíndrica de raio r, centro (u, y), ao longo de a. */
  function tubo(P, T, a0, a1, u, y, r, m) { const gg = new T.CylinderGeometry(r + 0.3, r + 0.3, a1 - a0, 28, 1, true, 0, TAU); gg.rotateZ(Math.PI / 2); gg.scale(1, 1, 1); const uv = gg.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (2 * Math.PI * r) / 0.6, uv.getY(i) * (a1 - a0) / 0.6); P.add(gg, m.side === 2 ? m : dupla(m), (a0 + a1) / 2, y, u); }
  const _df = new Map(); function dupla(m) { if (!_df.has(m.uuid)) { const c = m.clone(); c.side = 2; c.userData = { odCompartilhado: true }; _df.set(m.uuid, c); } return _df.get(m.uuid); }

  /** Entrada na calçada (escada da rua): guarda-corpo, globos/quiosque/Art Nouveau/pavilhão/cobertura/prédio e placa "METRÔ" com as linhas. */
  function entrada(P, T, K, EL, en, i, temAcab, fase, g) {
    const es = EL.E.estacao, tipo = es.entrada, a0 = en.a0, a1 = en.a1, u0 = en.u0, u1 = en.u1, uc = (u0 + u1) / 2;
    const desce = en.desce, aEntra = desce ? (en.sa > 0 ? a1 : a0) : (en.sa > 0 ? a1 : a0), aFundo = desce ? (en.sa > 0 ? a0 : a1) : (en.sa > 0 ? a0 : a1), dirA = Math.sign(aFundo - aEntra) || 1;
    if (fase && ['tapume', 'decking', 'estrutura'].indexOf(fase) >= 0) return;
    const bolas = linhasQueParam(EL).map((L) => ({ s: L.sigla, c: L.cor }));
    const yTop = desce ? 0 : Math.max(EL.escadas.find((r) => r.rua && Math.abs(r.u0 - u0) < 0.01 && Math.abs(r.a0 - a0) < 0.01) ? 0 : 0, 0);
    if (desce) {
      /* guarda-corpo em volta da abertura (os 2 lados compridos + o fundo) */
      const corG = tipo === 'artNouveau' ? std(T, 'anVerde', 0x2f5d4a, 0.5, 0.5) : tipo === 'pavilhao' || tipo === 'cobertura' ? K.metal : K.verde;
      [u0 - 0.05, u1 + 0.05].forEach((u) => { P.cil(0.03, 0.03, a1 - a0, (a0 + a1) / 2, yTop + 1.05, u, corG, { rz: Math.PI / 2, seg: 8 }); for (let a = a0; a <= a1 + 1e-3; a += 0.15) P.cil(0.012, 0.012, 1.05, a, yTop + 0.525, u, corG, { seg: 4 }); bx(P, a0, a1, 0, 0.12, u - 0.06, u + 0.06, K.concreto); });
      P.cil(0.03, 0.03, u1 - u0 + 0.1, aFundo, yTop + 1.05, uc, corG, { rx: Math.PI / 2, seg: 8 }); for (let u = u0; u <= u1; u += 0.15) P.cil(0.012, 0.012, 1.05, aFundo, yTop + 0.525, u, corG, { seg: 4 });
      if (!temAcab) return;
      if (tipo === 'escadaGlobos' || tipo === 'quiosque') {
        /* postes com globo verde (aberta 24 h) dos dois lados da entrada + placa preta "METRÔ" com as bolinhas */
        [u0 - 0.05, u1 + 0.05].forEach((u) => { P.cil(0.05, 0.07, 2.3, aEntra + dirA * 0.15, 1.15, u, K.verde, { seg: 10 }); P.esfera(0.2, aEntra + dirA * 0.15, 2.45, u, emis(T, '#22c55e', 1.8)); });
        const mP = mtex(T, 'entr' + bolas.map((b) => b.s).join(''), texPlaca(T, 'METRÔ', '#111111', '#ffffff', 512, 96, bolas.slice(0, 4)));
        P.cil(0.04, 0.04, 2.4, aFundo, 1.2, u0 - 0.05, K.verde, { seg: 8 }); P.cil(0.04, 0.04, 2.4, aFundo, 1.2, u1 + 0.05, K.verde, { seg: 8 });
        bx(P, aFundo - 0.03, aFundo + 0.03, 1.9, 2.35, u0 - 0.1, u1 + 0.1, K.preto); placaX(P, aFundo - dirA * 0.035, 2.12, uc, (u1 - u0) + 0.18, 0.42, mP, -dirA);
        if (tipo === 'quiosque') {   /* quiosque de ferro e vidro (IRT 1904) sobre o começo da escada: 4 colunas, vidro dos lados e telhado em pirâmide */
          const kA0 = Math.min(aEntra, aEntra + dirA * 3.4), kA1 = Math.max(aEntra, aEntra + dirA * 3.4), U0 = u0 - 0.15, U1 = u1 + 0.15;
          [kA0, kA1].forEach((a) => [U0, U1].forEach((u) => P.cil(0.05, 0.05, 2.6, a, 1.3, u, K.verde, { seg: 8 })));
          bx(P, kA0 - 0.08, kA1 + 0.08, 2.6, 2.74, U0 - 0.08, U1 + 0.08, K.verde); P.add(piramide(T, kA1 - kA0 + 0.5, U1 - U0 + 0.5, 1.1), std(T, 'quiTelha', 0x3b5b46, 0.5, 0.4), (kA0 + kA1) / 2, 2.74, (U0 + U1) / 2);
          [U0, U1].forEach((u) => bx(P, kA0, kA1, 1.1, 2.55, u - 0.01, u + 0.01, K.vidro)); bx(P, aEntra + dirA * 3.4 - 0.01, aEntra + dirA * 3.4 + 0.01, 1.1, 2.55, U0, U1, K.vidro);
        }
      } else if (tipo === 'artNouveau') {
        /* entrada Art Nouveau (inspirada no estilo de 1900): dois postes curvos de ferro verde com lanternas âmbar e o letreiro entre eles */
        [u0 - 0.1, u1 + 0.1].forEach((u, k) => { const s = k ? 1 : -1; P.tubo([[aEntra, 0, u], [aEntra, 1.6, u + s * 0.05], [aEntra + dirA * 0.1, 2.6, u - s * 0.15], [aEntra + dirA * 0.05, 3.1, u - s * 0.35]], 0.05, std(T, 'anVerde', 0x2f5d4a, 0.5, 0.5), { curvo: true, seg: 8 }); P.esfera(0.16, aEntra + dirA * 0.05, 3.15, u - s * 0.4, emis(T, '#f59e0b', 1.6), { sy: 1.5 }); });
        bx(P, aEntra - 0.03, aEntra + 0.03, 2.25, 2.7, u0 + 0.1, u1 - 0.1, std(T, 'anVerde', 0x2f5d4a, 0.5, 0.5)); placaX(P, aEntra - dirA * 0.035, 2.47, uc, (u1 - u0) - 0.3, 0.36, mtex(T, 'anPl', texPlaca(T, 'METROPOLITANO', '#f0e2b6', '#2f5d4a', 512, 80, null, 'italic bold ')), -dirA);
      } else if (tipo === 'pavilhao' || tipo === 'cobertura' || tipo === 'predio') {
        const am = (a0 + a1) / 2, L = a1 - a0 + 1.2;
        if (tipo === 'predio') { bx(P, aFundo - dirA * 0.1 - 0.25, aFundo - dirA * 0.1 + 0.25, 0, 3.6, u0 - 1.2, u1 + 1.2, std(T, 'tijolo', 0x8b3a2b, 0.85)); bx(P, aFundo - dirA * 0.4 - 0.05, aFundo - dirA * 0.4 + 0.05, 2.7, 3.3, u0 - 1.0, u1 + 1.0, mtex(T, 'predPl' + EL.e.nome, texPlaca(T, EL.e.nome.toUpperCase(), '#1e3a8a', '#fff', 1024, 128, bolas.slice(0, 3)))); }
        [a0 - 0.4, a1 + 0.4].forEach((a) => [u0 - 0.35, u1 + 0.35].forEach((u) => P.cil(0.06, 0.06, 2.8, a, 1.4, u, K.metal, { seg: 8 })));
        bx(P, a0 - 0.6, a1 + 0.6, 2.8, 2.95, u0 - 0.6, u1 + 0.6, tipo === 'cobertura' ? K.vidro : K.concreto); bx(P, a0 - 0.6, a1 + 0.6, 2.95, 3.02, u0 - 0.6, u1 + 0.6, K.metal);
        const mP = mtex(T, 'pav' + EL.e.nome + bolas.map((b) => b.s).join(''), texPlaca(T, (EL.E.estacao.numeracao ? (bolas[0] ? bolas[0].s + '-' + String(i + 1).padStart(2, '0') + '  ' : '') : 'METRÔ  ') + EL.e.nome, EL.E.estacao.placa[0], EL.E.estacao.placa[1], 1024, 96, bolas.slice(0, 3)));
        placaX(P, aEntra + dirA * 0.0 - dirA * 0.62, 3.25, uc, (u1 - u0) + 1.0, 0.45, mP, -dirA); bx(P, aEntra - dirA * 0.6 - 0.03, aEntra - dirA * 0.6 + 0.03, 3.02, 3.5, u0 - 0.55, u1 + 0.55, K.preto); void L; void am;
      }
    } else {
      /* sobe (elevada): guarda-corpos e cobertura no topo */
      if (!temAcab) return; const r = EL.escadas.find((x) => x.rua && Math.abs(x.u0 - u0) < 0.01 && Math.abs(x.a0 - a0) < 0.01); if (!r) return;
      [u0 - 0.04, u1 + 0.04].forEach((u) => inclinada(P, r.a0, r.a1, r.ya + 1.0, r.yb + 1.0, u - 0.03, u + 0.03, 0.06, K.verde));
      [u0 - 0.06, u1 + 0.06].forEach((u) => { const sh = new T.Shape(); sh.moveTo(r.a0, r.ya - 0.4); sh.lineTo(r.a1, r.yb - 0.4); sh.lineTo(r.a1, r.yb + 0.95); sh.lineTo(r.a0, r.ya + 0.95); const gg = new T.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }); gg.translate(0, 0, u); P.add(gg, K.verde, 0, 0, 0); });
      const mP = mtex(T, 'entrE' + bolas.map((b) => b.s).join(''), texPlaca(T, 'METRÔ', '#111111', '#ffffff', 512, 96, bolas.slice(0, 4)));
      const aPe = en.sa > 0 ? r.a1 : r.a0; [u0 - 0.1, u1 + 0.1].forEach((u) => { P.cil(0.05, 0.07, 2.3, aPe, 1.15, u, K.verde, { seg: 10 }); P.esfera(0.2, aPe, 2.45, u, emis(T, '#22c55e', 1.8)); }); bx(P, aPe - 0.03, aPe + 0.03, 2.65, 3.05, u0 - 0.1, u1 + 0.1, K.preto); placaX(P, aPe + Math.sign(aPe) * 0.035, 2.85, uc, (u1 - u0) + 0.18, 0.38, mP, Math.sign(aPe));
    }
    void g;
  }
  /** Portas de plataforma (cheias = do piso ao forro; meia altura = 1,3 m): painéis fixos + folhas por porta do trem (animadas). */
  function portasPlataforma(P, T, K, EL, g, dyn) {
    const E = EL.E, cheia = E.estacao.psd === 'cheia', h = cheia ? 2.45 : 1.3, nV = Math.round(EL.C.vagoes || E.vagoes), Lc = E.Lc, Ltr = nV * Lc + (nV - 1) * 0.9;
    const portas = []; for (let i = 0; i < nV; i++) { const ac = Ltr / 2 - Lc / 2 - i * (Lc + 0.9); for (let k = 0; k < E.portas; k++) portas.push(ac + Lc * (-0.5 + (k + 0.5) / E.portas) * 0.9); }
    const yP = EL.yP, matF = cheia ? K.vidro : std(T, 'psdMeia', 0xe5e7eb, 0.4, 0.3), mFolha = vidro(T, '#cfe3ee', 0.45);
    EL.S.plats.forEach((p) => EL.S.vias.forEach((v) => {
      if (v.expresso && !v.dentro) return; const lado = v.u > p.u1 ? 1 : v.u < p.u0 ? -1 : 0; if (!lado) return; const ue = lado > 0 ? p.u1 - 0.12 : p.u0 + 0.12; if (Math.abs(v.u - ue) > E.W / 2 + 0.8) return;
      let a = p.a0; portas.slice().sort((x, y) => x - y).forEach((ad) => { const w = E.lp + 0.3; if (ad - w / 2 > a + 0.02) { bx(P, a, ad - w / 2, yP, yP + h, ue - 0.03, ue + 0.03, matF); bx(P, a, ad - w / 2, yP + h - 0.06, yP + h, ue - 0.06, ue + 0.06, K.metal); } a = ad + w / 2; });
      if (p.a1 > a) bx(P, a, p.a1, yP, yP + h, ue - 0.03, ue + 0.03, matF);
      if (cheia) bx(P, p.a0, p.a1, yP + h, yP + h + 0.35, ue - 0.08, ue + 0.08, K.preto);
      /* folhas: duas por porta, em 2 grupos (abrem para −a e +a) */
      const grupos = [-1, 1].map((sg) => P.sub(0, 0, 0, { parte: 'psd' }, (Q) => portas.forEach((ad) => { const w = (E.lp + 0.3) / 2; Q.caixa(w, h - 0.08, 0.04, ad + sg * w / 2, yP + (h - 0.08) / 2, ue, mFolha); })));
      dyn.psd.push({ grupos, lado: v.lado, curso: (E.lp + 0.3) / 2, k: 0 });
    }));
  }
  /** Canteiro de obra na superfície: tapume, decking metálico sobre a vala, guindaste e placa da obra. */
  function obraSuperficie(P, EL, K, fase) {
    const T = P.T, a0 = EL.caixa.a0 - 4, a1 = EL.caixa.a1 + 4, u0 = -(R.CALCADA + 1.5), u1 = R.CALCADA + 1.5, ym = 0;
    const tap = mat(T, 'tapume', () => new T.MeshStandardMaterial({ map: tex(T, 'tapume', 256, 128, (g, w, h) => { g.fillStyle = '#e5e7eb'; g.fillRect(0, 0, w, h); g.fillStyle = '#0f3d6e'; g.fillRect(0, h * 0.72, w, h * 0.18); g.fillStyle = '#facc15'; g.fillRect(0, h * 0.9, w, h * 0.1); g.fillStyle = '#0f3d6e'; g.font = 'bold 26px Helvetica'; g.fillText('SUBTERRA • OBRAS DO METRÔ', 10, h * 0.45); }), roughness: 0.8 }));
    if (EL.tipo === 'elevada') return;
    [u0, u1].forEach((u) => bx(P, a0, a1, ym, ym + 2.4, u - 0.04, u + 0.04, tap, 0)); [a0, a1].forEach((a) => bx(P, a - 0.04, a + 0.04, ym, ym + 2.4, u0, u1, tap, 0));
    if (fase === 'decking' || fase === 'estrutura') { bx(P, a0 + 1, a1 - 1, 0.02, 0.1, u0 + 1, u1 - 1, mat(T, 'decking', () => new T.MeshStandardMaterial({ map: tex(T, 'deckingT', 128, 128, (g, w, h) => { g.fillStyle = '#5b4a3a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2b2118'; g.lineWidth = 3; for (let y = 0; y < h; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }), roughness: 0.9 })), 3); }
    /* guindaste de esteira (lança treliçada) */
    const ac = (a0 + a1) / 2 + 20, uc = 0; bx(P, ac - 3, ac + 3, 0, 1.2, uc - 2.2, uc + 2.2, std(T, 'esteira', 0x333333, 0.8)); bx(P, ac - 2, ac + 2, 1.2, 3.4, uc - 1.6, uc + 1.6, std(T, 'guind', 0xf59e0b, 0.5, 0.3));
    for (let k = 0; k < 10; k++) bx(P, ac + 1 + k * 1.6, ac + 2.6 + k * 1.6, 3.6 + k * 1.15, 3.9 + k * 1.15, uc - 0.4, uc + 0.4, std(T, 'guind', 0xf59e0b, 0.5, 0.3));
    P.cil(0.02, 0.02, 12, ac + 17, 10, uc, K.preto, { seg: 4 });
    P.add(new T.PlaneGeometry(6, 1.5), mtex(T, 'placaObra' + fase, texPlaca(T, 'OBRA — ' + ({ tapume: 'CONTENÇÃO', decking: 'ESCAVAÇÃO', estrutura: 'ESTRUTURA', via: 'VIA PERMANENTE', acabamento: 'ACABAMENTO', tbm: 'TUNELADORA', natm: 'NATM', pilares: 'PILARES' }[fase] || 'EM ANDAMENTO'), '#0f3d6e', '#facc15', 1024, 160)), (a0 + a1) / 2, 3.3, u1 + 0.06, {});
  }

  // ─────────────────────────── trechos de via (túnel, elevado, superfície) e a via ───────────────────────────
  /** Varredura de perfil ao longo do eixo (k0..k1, passo): prof(q) → [[u, y], …] (aberto). Uma geometria por material. */
  function varrer(T, ax, k0, k1, passo, prof, fechado, escU) {
    const pos = [], uv = [], idx = []; let m = 0, linhas = 0, sAcc = 0, prev = null;
    for (let k = k0; k <= k1 + 1e-6; k += passo) {
      const s = Math.min(k, k1), q = R.noEixo(ax, s), pts = prof(q, s); if (!pts) continue; m = pts.length; if (prev) sAcc += Math.hypot(q.x - prev.x, q.z - prev.z); prev = q;
      let per = 0; pts.forEach((p, i) => { if (i) per += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); pos.push(q.x + q.nx * p[0], q.y + p[1], q.z + q.nz * p[0]); uv.push(sAcc / (escU || 1.5), per / (escU || 1.5)); });
      linhas++; if (s >= k1) break;
    }
    if (linhas < 2 || m < 2) return null;
    const ar = fechado ? m : m - 1;
    for (let i = 0; i < linhas - 1; i++) for (let j = 0; j < ar; j++) { const a = i * m + j, b = i * m + (j + 1) % m, c = (i + 1) * m + j, d = (i + 1) * m + (j + 1) % m; idx.push(a, b, c, b, d, c); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); g.computeBoundingSphere(); return g;
  }
  /** Constrói um trecho [k0, k1] do corredor (eixo ax): estrutura + via de todas as vias do corredor. ctx: { M, expressos: bool, obra: { ate } } */
  function trecho(eng, ax, k0, k1, ctx) {
    const T = eng.THREE, E = ax.E, g = new T.Group(), es = E.estacao, geos = new Map();
    const add = (chave, geo, material) => { if (!geo) return; if (!geos.has(chave)) geos.set(chave, { material, lista: [] }); geos.get(chave).lista.push(geo); };
    const passo = 2, temX = ctx.expressos, ate = ctx.ateObra == null ? Infinity : ctx.ateObra;
    const kFim = Math.min(k1, ate); if (kFim <= k0 + 0.5) return g;
    /* faixas contínuas por tipo de estrutura */
    const faixas = []; let ini = k0, tipo = ax.EST[Math.round(k0)];
    for (let k = k0 + 1; k <= kFim; k++) { const t2 = ax.EST[Math.min(ax.N - 1, k)]; if (t2 !== tipo || k === kFim) { faixas.push([ini, k, tipo]); ini = k; tipo = t2; } }
    const mConc = mtex(T, 'ct_77736d', texConcreto(T, '#77736d'), { roughness: 0.95, side: T.DoubleSide }), mAd = mtex(T, 'aduela', texAduelas(T), { roughness: 0.9, side: T.DoubleSide });
    const mTijolo = mtex(T, 'az' + es.azulejo + (es.biselado ? 'b' : '') + 'D', texAzulejo(T, '#cfc9bb', '#9b9484', es.biselado), { roughness: 0.6, side: T.DoubleSide });
    const larg = (q) => (temX ? q.meiaX : q.meia) + E.W / 2 + 0.9;
    faixas.forEach(([a, b, t]) => {
      if (t === 9 || t === 8) return;   /* estação: a caixa vem do nível; [269ª] 8 = via de outro corredor (o dono desenha) */
      if (t === 0) {   /* caixa retangular (vala) com colunas entre as vias */
        add('conc', varrer(T, ax, a, b, passo, (q) => { const W = larg(q); return [[-W, 4.7], [-W, -0.4], [W, -0.4], [W, 4.7], [-W, 4.7]]; }, false, 2.5), es.teto === 'abobada' ? mTijolo : mConc);
        if (/perfilI|redonda/.test(es.colunas)) { const geo = []; for (let k = Math.ceil(a / 1.52) * 1.52; k < b; k += 1.52) { const q = R.noEixo(ax, k); [0].concat(temX ? [-(q.meia + q.meiaX) / 2, (q.meia + q.meiaX) / 2] : []).forEach((u) => { const c = new T.BoxGeometry(0.28, 4.9, 0.28); c.translate(q.x + q.nx * u, q.y + 2.15, q.z + q.nz * u); geo.push(c); }); } if (geo.length) add('col', juntarGeo(T, geo), std(T, 'colTun', 0x2b2b2b, 0.6, 0.3)); }
      } else if (t === 1) {   /* tuneladora: um tubo grande de via dupla (ou 2 tubos em Londres) */
        if (E.meia >= 2.8) [-1, 1].forEach((sg) => add('ad', varrer(T, ax, a, b, passo, (q) => { const c = sg * q.meia, Rr = 1.95, out = []; for (let i = 0; i <= 20; i++) { const an = -Math.PI / 2 + TAU * i / 20; out.push([c + Math.cos(an) * Rr, 1.6 + Math.sin(an) * Rr]); } return out; }, true, 1.5), mAd));
        else add('ad', varrer(T, ax, a, b, passo, (q) => { const Rr = (temX ? q.meiaX : q.meia) + E.W / 2 + 1.1, out = []; for (let i = 0; i <= 28; i++) { const an = -Math.PI / 2 + TAU * i / 28; out.push([Math.cos(an) * Rr, 2.0 + Math.sin(an) * Math.max(Rr, 4.4) - (Math.max(Rr, 4.4) - 2.4) * 0]); } return out; }, true, 1.5), mAd);
        add('lajeT', varrer(T, ax, a, b, passo, (q) => { const W = larg(q) + 0.5; return [[-W, -0.38], [W, -0.38]]; }, false, 2), mConc);
      } else if (t === 2) {   /* NATM: ferradura em concreto projetado */
        add('conc', varrer(T, ax, a, b, passo, (q) => { const W = larg(q) + 0.3, out = [[-W, -0.4]]; for (let i = 0; i <= 14; i++) { const an = Math.PI - Math.PI * i / 14; out.push([Math.cos(an) * W, 2.2 + Math.sin(an) * 3.2]); } out.push([W, -0.4]); return out; }, false, 2.5), mConc);
      } else if (t === 3) {   /* trincheira: muros de arrimo até a superfície */
        [-1, 1].forEach((sg) => add('conc', varrer(T, ax, a, b, passo, (q) => { const W = larg(q) + 0.4, topo = Math.max(0.9, -q.y + 0.9); return [[sg * W, -0.4], [sg * W, topo], [sg * (W + 0.4), topo]]; }, false, 2.5), mConc));
        add('conc', varrer(T, ax, a, b, passo, (q) => { const W = larg(q) + 0.4; return [[-W, -0.4], [W, -0.4]]; }, false, 2.5), mConc);
      } else if (t === 4) {   /* superfície / aterro com lastro */
        add('brita', varrer(T, ax, a, b, passo, (q) => { const W = larg(q) - 0.2, h = Math.max(0.05, q.y + 0.1); return [[-W - h * 1.5, -q.y - 0.02], [-W, -0.25], [W, -0.25], [W + h * 1.5, -q.y - 0.02]]; }, false, 1), mtex(T, 'brita', texBrita(T), { roughness: 0.95 }));
      } else if (t === 5) {   /* elevado de aço: vigas sob cada via, travessas e colunas nas calçadas a cada 15 m */
        const mV = std(T, 'elevAco', 0x3d5246, 0.55, 0.45), geo = [];
        (temX ? [-1, -2, 1, 2] : [-1, 1]).forEach((ld) => add('vig', varrer(T, ax, a, b, passo, (q) => { const u = Math.sign(ld) * (Math.abs(ld) > 1 ? q.meiaX : q.meia); return [[u - 0.9, -0.45], [u - 0.9, -1.6], [u + 0.9, -1.6], [u + 0.9, -0.45], [u - 0.9, -0.45]]; }, false, 1), mV));
        for (let k = Math.ceil(a / 15) * 15; k < b; k += 15) { const q = R.noEixo(ax, k), W = larg(q) + 0.6, yb = q.y - 1.6;
          const uC = Math.max(W + 0.3, R.CALCADA - 1.55);   /* colunas no meio-fio (como os elevados de NY), fora das faixas de rolamento */
          const tr = new T.BoxGeometry(0.6, 0.9, 2 * uC + 0.8); tr.rotateY(Math.atan2(-q.tz, q.tx)); tr.translate(q.x, yb - 0.45, q.z); geo.push(tr);
          [-1, 1].forEach((sg) => { const c = new T.BoxGeometry(0.55, Math.max(0.2, yb - 0.9), 0.55); c.translate(q.x + q.nx * sg * uC, (yb - 0.9) / 2, q.z + q.nz * sg * uC); geo.push(c); }); }
        if (geo.length) add('vigC', juntarGeo(T, geo), mV);
        add('grade', varrer(T, ax, a, b, passo, (q) => { const W = larg(q); return [[-W, -0.42], [W, -0.42]]; }, false, 0.5), mat(T, 'gradeEl', () => new T.MeshStandardMaterial({ map: texGrade(T), transparent: true, alphaTest: 0.4, side: T.DoubleSide, roughness: 0.6 })));
      }
      /* luzes de túnel a cada 15 m (parede direita) */
      if (t <= 2) { const geo = []; for (let k = Math.ceil(a / 15) * 15; k < b; k += 15) { const q = R.noEixo(ax, k), W = larg(q) - 0.05; [-1, 1].forEach((sg) => { const l = new T.BoxGeometry(0.4, 0.12, 0.08); l.rotateY(Math.atan2(-q.tz, q.tx)); l.translate(q.x + q.nx * sg * (t === 1 ? W * 0.8 : W), q.y + 3.2, q.z + q.nz * sg * (t === 1 ? W * 0.8 : W)); geo.push(l); }); } if (geo.length) add('luz', juntarGeo(T, geo), emis(T, '#fff1c1', 1.4)); }
    });
    /* a via: leito com dormentes, trilhos, 3º trilho (todas as vias do corredor) */
    const vias = [-1, 1].concat(temX ? [-2, 2] : []), bit = E.bitola / 2, mLeito = mtex(T, 'lt' + E.bitola, texLeito(T, E.bitola), { roughness: 0.9 }), mTr = std(T, 'trilho', 0x9aa0a6, 0.3, 0.85), mTerc = std(T, 'terc', 0x6b7280, 0.5, 0.6), mProt = std(T, 'prot', 0x8a6a3a, 0.8);
    /* [269ª] a via só onde o corredor é o dono (EST 8 = trecho na via de outra linha, desenhado pelo dono) */
    const runs = []; { let i0 = null; for (let k = Math.floor(k0); k <= Math.ceil(kFim); k++) { const own = ax.EST[Math.min(ax.N - 1, Math.max(0, k))] !== 8 && k <= kFim; if (own && i0 == null) i0 = Math.max(k0, k); if ((!own || k >= Math.ceil(kFim)) && i0 != null) { const fimR = own ? kFim : Math.min(kFim, k); if (fimR - i0 > 1) runs.push([i0, fimR]); i0 = null; } } }
    runs.forEach(([r0, r1]) => {
    vias.forEach((ld) => {
      const uu = (q) => Math.sign(ld) * (Math.abs(ld) > 1 ? q.meiaX : q.meia);
      add('leito', varrer(T, ax, r0, r1, passo, (q) => { const u = uu(q); return [[u - 1.35, -0.34], [u + 1.35, -0.34]]; }, false, 3), mLeito);
      [-bit, bit].forEach((o) => add('trilho', varrer(T, ax, r0, r1, passo, (q) => { const u = uu(q) + o; return [[u - 0.036, -0.15], [u - 0.036, 0], [u + 0.036, 0], [u + 0.036, -0.15]]; }, true, 3), mTr));
      if (E.pneus) [-1, 1].forEach((sg) => { add('pista', varrer(T, ax, r0, r1, passo, (q) => { const u = uu(q) + sg * (bit + 0.2); return [[u - 0.15, -0.06], [u - 0.15, 0.06], [u + 0.15, 0.06], [u + 0.15, -0.06]]; }, true, 3), std(T, 'pistaPneu', 0x6b6660, 0.8, 0.2)); add('guia', varrer(T, ax, r0, r1, passo, (q) => { const u = uu(q) + sg * 1.18; return [[u - 0.04, 0.12], [u - 0.04, 0.3], [u + 0.04, 0.3], [u + 0.04, 0.12]]; }, true, 3), mTerc); });
      else if (E.terceiro === 'lateral') { const sg = ld > 0 ? 1 : -1; add('terc', varrer(T, ax, r0, r1, passo, (q) => { const u = uu(q) + sg * (bit + 0.72); return [[u - 0.04, -0.12], [u - 0.04, 0.06], [u + 0.04, 0.06], [u + 0.04, -0.12]]; }, true, 3), mTerc); add('prot', varrer(T, ax, r0, r1, passo, (q) => { const u = uu(q) + sg * (bit + 0.72); return [[u - 0.16, 0.16], [u + 0.16, 0.12]]; }, false, 3), mProt); }
      else if (E.terceiro === 'quarto') { add('terc', varrer(T, ax, r0, r1, passo, (q) => { const u = uu(q); return [[u - 0.04, -0.1], [u - 0.04, 0.05], [u + 0.04, 0.05], [u + 0.04, -0.1]]; }, true, 3), mTerc); add('terc', varrer(T, ax, r0, r1, passo, (q) => { const u = uu(q) + Math.sign(ld) * (bit + 0.42); return [[u - 0.04, -0.1], [u - 0.04, 0.08], [u + 0.04, 0.08], [u + 0.04, -0.1]]; }, true, 3), mTerc); }
      else if (E.terceiro === 'catenaria') add('terc', varrer(T, ax, r0, r1, passo, (q) => { const u = uu(q); return [[u - 0.06, 4.35], [u - 0.06, 4.45], [u + 0.06, 4.45], [u + 0.06, 4.35]]; }, true, 3), mTerc);
    });
    });
    geos.forEach(({ material, lista }) => { const geo = lista.length === 1 ? lista[0] : juntarGeo(T, lista); const m = new T.Mesh(geo, material); m.receiveShadow = false; m.castShadow = false; g.add(m); });
    return g;
  }
  /** Junta BufferGeometries (posição/normal/uv; índices convertidos). */
  function juntarGeo(T, lista) {
    let n = 0; const prep = lista.map((g) => { const h = g.index ? g.toNonIndexed() : g; if (!h.attributes.normal) h.computeVertexNormals(); n += h.attributes.position.count; return h; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2); let o = 0;
    prep.forEach((h) => { const c = h.attributes.position.count; pos.set(h.attributes.position.array, o * 3); nor.set(h.attributes.normal.array, o * 3); if (h.attributes.uv) uv.set(h.attributes.uv.array.subarray(0, c * 2), o * 2); o += c; });
    lista.forEach((g) => g.dispose()); prep.forEach((g) => g.dispose());
    const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(pos, 3)); out.setAttribute('normal', new T.BufferAttribute(nor, 3)); out.setAttribute('uv', new T.BufferAttribute(uv, 2)); out.computeBoundingSphere(); return out;
  }

  // ─────────────────────────── carro (composição) ───────────────────────────
  const _carros = new Map();
  /** Modelo de carro (Group compartilhável via clone): cab 1 = cabine em +x, −1 = em −x, 0 = sem cabine. userData: { portas: [{ g, lado, sentido }], sinais, lanternas } */
  function carro(eng, E, L, cab) {
    const chave = (E.curto || E.rotulo) + '|' + L.id + '|' + (L.cor || '') + '|' + cab; if (_carros.has(chave)) return _carros.get(chave);
    const T = eng.THREE, K0 = OD.kit(eng, false, 0), P = new OD.Pecas(T, K0), Lc = E.Lc, W = E.W, H = E.H, fl = E.piso, half = Lc / 2, hw = W / 2, cor = L.cor || '#888';
    const corpo = E.corpo === 'inox' ? mtex(T, 'inoxC', texInox(T), { roughness: 0.38, metalness: 0.35 }) : std(T, 'carro' + E.cor, E.cor || '#e5e7eb', 0.4, 0.25);
    const faixa = E.faixa === 'linha' ? std(T, 'fxL' + cor, cor, 0.4, 0.2) : E.faixa ? std(T, 'fxE' + E.faixa, E.faixa, 0.4, 0.2) : null;
    const preto = std(T, 'pretoCarro', 0x1a1a1a, 0.6, 0.3), vid = vidro(T, '#20303d', 0.55), interior = std(T, 'intCarro', 0xe8e6e1, 0.7, 0, { emissive: 0x6b6b66, emissiveIntensity: 0.55 }), pisoC = mtex(T, 'tz_6b6a66', texTerrazzo(T, '#6b6a66'), { roughness: 0.8 });
    const assento = std(T, 'ass' + E.assento, E.assento, 0.6, 0.1, { emissive: E.assento, emissiveIntensity: 0.12 }), barra = std(T, 'barra' + E.corrimao, E.corrimao, 0.3, 0.7), luz = emis(T, '#f8fafc', 1.5), rodas = std(T, 'rodas', 0x2d2d2d, 0.45, 0.85);
    const yS = fl - 0.22, J1 = fl + 0.82, J2 = fl + 1.72, yTopoLado = H - 0.42, alturaPorta = Math.min(1.95, yTopoLado - fl - 0.05);
    const dPos = []; for (let k = 0; k < E.portas; k++) dPos.push(Lc * (-0.5 + (k + 0.5) / E.portas) * 0.9);
    const lp = E.lp;
    /* laterais com vãos reais: faixas de baixo e de cima, montantes entre janelas e portas */
    [-1, 1].forEach((s) => {
      const z = s * (hw - 0.025), escI = E.corpo === 'inox' ? 1.0 : 0;
      /* painel entre portas: faixa de baixo (sob as janelas), faixa de cima, montantes e janelas com vidro no meio da chapa */
      const painel = (x0, x1) => {
        if (x1 - x0 < 0.05) return; bx(P, x0, x1, yS, J1, z - 0.025, z + 0.025, corpo, escI); bx(P, x0, x1, J2, yTopoLado, z - 0.025, z + 0.025, corpo, escI);
        if (faixa) bx(P, x0, x1, J1 - 0.28, J1 - 0.08, z + s * 0.028 - 0.003, z + s * 0.028 + 0.003, faixa);
        const n = Math.max(1, Math.round((x1 - x0) / 1.6)), wj = (x1 - x0) / n;
        for (let i = 0; i < n; i++) { const xa = x0 + i * wj, xb = xa + wj; bx(P, xa, xa + 0.12, J1, J2, z - 0.025, z + 0.025, corpo); bx(P, xb - 0.12, xb, J1, J2, z - 0.025, z + 0.025, corpo); bx(P, xa + 0.12, xb - 0.12, J1, J2, z - 0.006, z + 0.006, vid); }
      };
      let a = -half;
      dPos.map((d) => [d - lp / 2, d + lp / 2]).forEach(([c0, c1]) => {
        painel(a, c0 - 0.15); bx(P, c0 - 0.15, c0, yS, yTopoLado, z - 0.03, z + 0.03, corpo); bx(P, c1, c1 + 0.15, yS, yTopoLado, z - 0.03, z + 0.03, corpo);
        bx(P, c0, c1, fl + alturaPorta, yTopoLado, z - 0.025, z + 0.025, corpo); bx(P, c0, c1, yS, fl - 0.02, z - 0.025, z + 0.025, corpo); a = c1 + 0.15;
      });
      painel(a, half);
    });
    /* teto curvo extrudado */
    const sh = new T.Shape(); const n = 16; for (let i = 0; i <= n; i++) { const t = Math.PI * i / n, zz = Math.cos(t) * hw, yy = yTopoLado + Math.sin(t) * (H - yTopoLado) * (E.teto === 'redondo' ? 1.0 : 1); if (i === 0) sh.moveTo(zz, yy); else sh.lineTo(zz, yy); } for (let i = n; i >= 0; i--) { const t = Math.PI * i / n; sh.lineTo(Math.cos(t) * (hw - 0.05), yTopoLado + Math.sin(t) * (H - yTopoLado - 0.05)); }
    const teto = new T.ExtrudeGeometry(sh, { depth: Lc, bevelEnabled: false, curveSegments: 4 }); teto.rotateY(Math.PI / 2); teto.translate(-half, 0, 0); P.add(teto, E.corpo === 'inox' ? std(T, 'tetoInox', 0xb8bec5, 0.4, 0.35) : corpo, 0, 0, 0);
    /* forro interno, piso, estrutura de baixo */
    bx(P, -half + 0.05, half - 0.05, yTopoLado - 0.02, yTopoLado + 0.02, -hw + 0.06, hw - 0.06, interior); bx(P, -half, half, fl - 0.08, fl, -hw + 0.03, hw - 0.03, pisoC, 1.2); bx(P, -half, half, yS, fl - 0.08, -hw + 0.04, hw - 0.04, preto);
    /* luminárias, barras, balaústres, bancos, mapa de faixa */
    [-1, 1].forEach((s) => { bx(P, -half + 0.6, half - 0.6, yTopoLado - 0.07, yTopoLado - 0.02, s * (hw - 0.75) - 0.12, s * (hw - 0.75) + 0.12, luz); P.cil(0.018, 0.018, Lc - 1.2, 0, yTopoLado - 0.3, s * (hw - 0.55), barra, { rz: Math.PI / 2, seg: 6 }); });
    dPos.forEach((d) => { P.cil(0.02, 0.02, yTopoLado - fl, d, (fl + yTopoLado) / 2, 0, barra, { seg: 8 }); [-1, 1].forEach((s) => { bx(P, d - 0.5, d + 0.5, fl + alturaPorta + 0.04, fl + alturaPorta + 0.18, s * (hw - 0.07) - 0.01, s * (hw - 0.07) + 0.01, E.mapaFaixa ? mtex(T, 'mapaFx' + cor, texPlaca(T, '• • • • • • • •', '#0b0f14', cor, 256, 32, null)) : preto); }); });
    const segs = []; let ant = -half + (cab ? 2.2 : 0.4); dPos.forEach((d) => { segs.push([ant, d - lp / 2 - 0.3]); ant = d + lp / 2 + 0.3; }); segs.push([ant, half - (cab < 0 || cab > 0 ? 0.4 : 0.4)]);
    segs.forEach(([x0, x1]) => { if (x1 - x0 < 0.6) return; [-1, 1].forEach((s) => { bx(P, x0, x1, fl + 0.38, fl + 0.46, s * (hw - 0.5), s * (hw - 0.07), assento); bx(P, x0, x1, fl + 0.46, fl + 0.95, s * (hw - 0.12), s * (hw - 0.06), assento); bx(P, x0, x1, fl, fl + 0.38, s * (hw - 0.45), s * (hw - 0.07), preto); }); P.cil(0.02, 0.02, 0.9, (x0 + x1) / 2, fl + 0.85, 0, barra, { seg: 6 }); });
    /* topos: cabine (frente) ou porta de passagem */
    [-1, 1].forEach((sx) => {
      const x = sx * (half - 0.03), temCab = cab === sx;
      bx(P, x - 0.03, x + 0.03, yS, yTopoLado, -hw, -0.45, corpo); bx(P, x - 0.03, x + 0.03, yS, yTopoLado, 0.45, hw, corpo); bx(P, x - 0.03, x + 0.03, fl + 1.95, yTopoLado, -0.45, 0.45, corpo);
      bx(P, x - 0.01, x + 0.01, fl + 1.0, fl + 1.85, -0.35, 0.35, vid);
      if (temCab) {
        /* cabine: divisória, para-brisa, letreiro de destino, bolinha da linha, faróis, anticlimber */
        bx(P, x - sx * 2.0 - 0.03, x - sx * 2.0 + 0.03, fl, yTopoLado, -hw + 0.05, -0.1, interior);
        bx(P, x + sx * 0.035 - 0.01, x + sx * 0.035 + 0.01, J1 + 0.05, J2, -hw + 0.2, -0.5, vid); bx(P, x + sx * 0.035 - 0.01, x + sx * 0.035 + 0.01, J1 + 0.05, J2, 0.5, hw - 0.2, vid);
        P.add(new T.PlaneGeometry(0.42, 0.42), mtex(T, 'bolaC' + L.sigla + cor, texBola(T, L.sigla, cor, E.letreiro === 'numero')), x + sx * 0.05, J2 + 0.32, 0.9, { ry: sx > 0 ? Math.PI / 2 : -Math.PI / 2 });
        bx(P, x + sx * 0.06 - 0.06, x + sx * 0.06 + 0.06, yS - 0.05, fl + 0.05, -hw + 0.1, hw - 0.1, preto);   /* anticlimber */
        for (let k = 0; k < 4; k++) bx(P, x + sx * 0.12 - 0.02, x + sx * 0.12 + 0.02, yS + k * 0.07, yS + k * 0.07 + 0.03, -hw + 0.2, hw - 0.2, std(T, 'metal_c', 0x9aa0a6, 0.35, 0.8));
        bx(P, x - sx * 0.6, x + sx * 0.05, yS - 0.45, yS, -0.9, 0.9, preto);   /* acoplamento */
      } else { bx(P, x + sx * 0.25, x + sx * 0.45, fl, fl + 1.95, -0.55, 0.55, std(T, 'fole', 0x222222, 0.9)); }
    });
    /* truques, rodas (ou pneus), sapatas do 3º trilho, caixas de equipamento */
    [-1, 1].forEach((sb) => {
      const xb = sb * (half - 2.6); bx(P, xb - 1.3, xb + 1.3, 0.35, 0.72, -hw + 0.35, hw - 0.35, preto); bx(P, xb - 0.4, xb + 0.4, 0.72, yS, -0.6, 0.6, preto);
      [-0.95, 0.95].forEach((xa) => [-1, 1].forEach((sz) => { const z = sz * (E.bitola / 2 + 0.02);
        if (E.pneus) { P.cil(0.5, 0.5, 0.26, xb + xa, 0.5, sz * (E.bitola / 2 + 0.2), std(T, 'pneu', 0x111111, 0.95), { rx: Math.PI / 2, seg: 18 }); P.cil(0.36, 0.36, 0.08, xb + xa, 0.36, z, rodas, { rx: Math.PI / 2, seg: 14 }); P.cil(0.25, 0.25, 0.1, xb + xa, 0.3, sz * 1.18, std(T, 'pneu', 0x111111, 0.95), { seg: 12 }); }
        else { P.cil(0.43, 0.43, 0.12, xb + xa, 0.43, z, rodas, { rx: Math.PI / 2, seg: 16 }); P.cil(0.47, 0.47, 0.025, xb + xa, 0.43, z - sz * 0.07, rodas, { rx: Math.PI / 2, seg: 16 }); } }));
      if (E.terceiro === 'lateral') [-1, 1].forEach((sz) => bx(P, xb - 0.2, xb + 0.2, 0.15, 0.3, sz * (E.bitola / 2 + 0.6), sz * (E.bitola / 2 + 0.85), std(T, 'sapata', 0x44403c, 0.7, 0.3)));
    });
    for (let x = -half + 4.6; x < half - 4.6; x += 1.9) bx(P, x, x + 1.5, 0.55, yS, -hw + 0.4, hw - 0.4, std(T, 'equip', 0x3f3f46, 0.7, 0.3));
    const g = new T.Group(); P.finalizar(g);
    /* portas: 4 grupos (lado ±z × sentido ±x), cada um com as folhas de todas as portas daquele lado */
    const mP = mtex(T, 'portaC', texPorta(T), { roughness: 0.38, metalness: 0.3 }), portas = [];
    [-1, 1].forEach((s) => [-1, 1].forEach((sx) => { const geo = []; dPos.forEach((d) => { const b = new T.BoxGeometry(lp / 2, alturaPorta, 0.035); b.translate(d + sx * lp / 4, fl + alturaPorta / 2, s * (hw - 0.03)); geo.push(b); }); const m = new T.Mesh(juntarGeo(T, geo), mP); const gp = new T.Group(); gp.add(m); g.add(gp); portas.push({ g: gp, lado: s, sentido: sx, curso: lp / 2 - 0.02 }); }));
    /* lanternas/faróis (material trocado em tempo de execução: branco na frente, vermelho atrás) e letreiros laterais */
    const lantern = [];
    if (cab) { const x = cab * (half + 0.01); const geoL = []; [-1, 1].forEach((sz) => { const c = new T.CircleGeometry(0.11, 14); c.rotateY(cab > 0 ? Math.PI / 2 : -Math.PI / 2); c.translate(x, yS + 0.55, sz * (hw - 0.35)); geoL.push(c); const c2 = new T.CircleGeometry(0.07, 10); c2.rotateY(cab > 0 ? Math.PI / 2 : -Math.PI / 2); c2.translate(x, J2 + 0.3, sz * (hw - 0.3)); geoL.push(c2); }); const ml = new T.Mesh(juntarGeo(T, geoL), emis(T, '#fff7d6', 2)); g.add(ml); lantern.push(ml); }
    const sinais = []; [-1, 1].forEach((s) => { const m = new T.Mesh(new T.PlaneGeometry(1.1, 0.2), emis(T, '#f97316', 1)); m.position.set(dPos[Math.floor(E.portas / 2)] - lp / 2 - 0.8, J2 + 0.18, s * (hw + 0.002)); m.rotation.y = s > 0 ? 0 : Math.PI; g.add(m); sinais.push(m); });
    if (cab) { const m = new T.Mesh(new T.PlaneGeometry(0.9, 0.2), emis(T, '#f97316', 1)); m.position.set(cab * (half + 0.06), J2 + 0.32, -0.6); m.rotation.y = cab > 0 ? Math.PI / 2 : -Math.PI / 2; g.add(m); sinais.push(m); }
    g.userData = { portas, lantern, sinais, Lc, W, H, piso: fl, molde: true };
    g.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; } });
    _carros.set(chave, g); return g;
  }
  /** Textura de letreiro de destino (laranja de LED) — em cache por texto. */
  function texDestino(T, txt) { return tex(T, 'dest_' + txt, 512, 96, (g, w, h) => { g.fillStyle = '#0a0a0a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ff8c1a'; g.font = 'bold 56px "Courier New", monospace'; g.textBaseline = 'middle'; let t = txt; while (g.measureText(t).width > w - 20 && t.length > 3) t = t.slice(0, -1); g.fillText(t, 10, h / 2 + 2); g.fillStyle = 'rgba(0,0,0,.35)'; for (let x = 0; x < w; x += 4) g.fillRect(x, 0, 1, h); for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1); }); }
  const matDestino = (T, txt) => mat(T, 'mdest_' + txt, () => new T.MeshBasicMaterial({ map: texDestino(T, txt) }));
  /** Pessoa (geometria leve para multidões instanciadas): pernas, tronco e cabeça — altura ~1,7 m, base em y = 0. */
  let _pessoa = null;
  function pessoaGeo(T) {
    if (_pessoa) return _pessoa; const gs = [];
    const add = (g, x, y, z) => { g.translate(x, y, z); gs.push(g); };
    add(new T.CylinderGeometry(0.08, 0.07, 0.8, 6), 0, 0.4, -0.1); add(new T.CylinderGeometry(0.08, 0.07, 0.8, 6), 0, 0.4, 0.1);
    add(new T.CylinderGeometry(0.2, 0.17, 0.62, 8), 0, 1.11, 0); add(new T.SphereGeometry(0.12, 8, 6), 0, 1.58, 0); add(new T.CylinderGeometry(0.05, 0.045, 0.6, 5), 0, 1.1, -0.25); add(new T.CylinderGeometry(0.05, 0.045, 0.6, 5), 0, 1.1, 0.25);
    _pessoa = juntarGeo(T, gs); return _pessoa;
  }

  window.Metro3DPecas = { passagem, banheiro, paredeVaos, tex, mat, std, emis, vidro, mtex, texPlaca, texBola, texMosaico, texDestino, matDestino, caixaUV, nivel, trecho, carro, pessoaGeo, juntarGeo, kitEstacao };
})();
