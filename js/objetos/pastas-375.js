/* js/objetos/pastas-375.js — [375ª K] PASTAS DE DOCUMENTOS E DE DESENHOS + ARQUIVO DE AÇO QUE ABRE E GUARDA (window.Pastas375)
 *
 * Pedido (verbatim): "Sobre um novo objeto, pasta (pasta de arquivos). Pasta tranparente, diversos outros tipos de patas. Pesquise sobre tipos de
 * pastas para se guardar documentos e arquivos ou desenhos, pastas transparentes com elástico nas quinas. Deve ser possível guardar folhas […]
 * No objeto arquivo (que já existe no cenário), deve ser possível guardar folhas e objetos dentre de suas gavetas."
 *
 * CAUSA (arquivo): as gavetas eram só frentes coladas num bloco maciço; não abriam e não havia espaço por dentro.
 * O QUE FAZ: 10 pastas em medida real (nota assets/pesquisas/instrumentos-barraca-pastas-forro-corcunda-269.md); a capa (ou tampa) abre com E e o
 * que está dentro aparece: a pilha de folhas tem a espessura da quantidade e a de cima mostra o texto dela. O Arquivo de aço ganhou caixa oca,
 * gavetas com corrediça e as pastas de pé, uma lingueta por item guardado. Guardar e tirar: js/conter-375.js.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const C = () => window.Conter375, TX = new Map();
  function texFolha(T, it) {
    const F = typeof FolhaPapelMeshBuilder !== 'undefined' ? FolhaPapelMeshBuilder : null, k = JSON.stringify([it.texto || '', it.cor || '#ffffff', it.papelFonteTam || 0, it.papelLinhas !== false]); if (!F) return null; if (TX.has(k)) return TX.get(k);
    const m = new T.MeshStandardMaterial({ map: F.criarTextura(T, it.texto || '', it.cor || '#ffffff', it.papelCorTexto || '#1e293b', it.papelFonte || "'Caveat','Segoe Print',cursive", { tam: it.papelFonteTam || 30, linhas: it.papelLinhas !== false, margem: it.papelMargem !== false }), roughness: 0.9 });
    m.userData.odCompartilhado = true; m.userData.manterTextura = true; if (TX.size > 60) TX.clear(); TX.set(k, m); return m;
  }
  /** pilha de folhas: x0 = centro; y0 = base; folhas com a página para cima; devolve a altura */
  function pilha(P, c, L, x, y, z, w, d) {
    const fs = L.filter((i) => i.tipo === 'folha-papel'), outros = L.filter((i) => i.tipo !== 'folha-papel'); let h = 0;
    if (fs.length) { h = Math.max(0.0006, fs.length * 0.00015 + 0.0004); P.caixa(w, h, d, x, y + h / 2, z, c.K.papel(0xf3f1ea)); const m = texFolha(c.T, fs[fs.length - 1]); if (m) { const g = new c.T.PlaneGeometry(w - 0.001, d - 0.001); g.rotateX(-Math.PI / 2); P.add(g, m, x, y + h + 0.0003, z); } }
    outros.slice(0, 6).forEach((it) => { const e = 0.004; P.caixa(w * 0.9, e, d * 0.86, x, y + h + 0.0004 + e / 2, z, c.K.plastico(it.cor && /^#/.test(it.cor) ? parseInt(it.cor.slice(1), 16) : 0x6b8fb5, 0.5), { r: 0.002 }); h += e + 0.0004; });
    return h;
  }
  const den = (c) => (C() ? C().lista(c.obj, 'dentro') : []);
  const movCapa = (W, H, rot) => ({ movel: { chave: 'capa', tipo: 'porta', eixo: 'z', angulo: Math.PI + Math.asin(Math.min(0.6, H / W)), dur: 0.6, rotulos: rot || ['abrir a pasta', 'fechar a pasta'] } });
  const etiqueta = (K, k, t) => K.textura('etq375' + k, (g, w, h) => { g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, w, h); g.strokeStyle = '#94a3b8'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8); g.fillStyle = '#1e293b'; g.font = 'bold ' + Math.round(h * 0.34) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(t).slice(0, 22), w / 2, h / 2, w - 18); }, 256, 80);

  /* pasta de aba (com ou sem elástico): fundo com 3 abas, capa que gira na lombada (−x) */
  function deAba(P, c, s) {
    const { K, W, H, D } = c, e = 0.0009, cor = c.cor || s.cor, mat = s.transp ? K.vidro(cor, 0.3) : s.papel ? K.papel(cor) : K.plastico(cor, 0.45), hi = H - e * 2 - 0.001;
    P.caixa(W, e, D, 0, e / 2, 0, mat, { tinta: !s.transp }); P.caixa(e, H, D, -W / 2 + e / 2, H / 2, 0, mat, { tinta: !s.transp });
    if (!s.semAba) { [-1, 1].forEach((k) => { P.caixa(W - 0.004, hi, e, 0, e + hi / 2, k * (D / 2 - e), mat, { tinta: !s.transp }); }); P.caixa(e, hi, D - 0.004, W / 2 - e, e + hi / 2, 0, mat, { tinta: !s.transp }); }
    pilha(P, c, den(c), 0.004, e + 0.0004, 0, 0.21, 0.297);
    P.sub(-W / 2, H - e, 0, movCapa(W, H), (Q) => {
      Q.caixa(W, e, D, W / 2, e / 2, 0, mat, { tinta: !s.transp }); if (!s.transp) Q.caixa(0.09, 0.0004, 0.028, W * 0.5, e + 0.0003, D * 0.28, etiqueta(K, s.nome || c.obj.nome || 'pasta', c.obj.etiqueta375 || 'DOCUMENTOS'));
      if (s.elastico) { const el = K.borracha(s.corEl || 0x1d4ed8), a = 0.062, y = e + 0.0011;   /* elástico nas quinas: atravessa cada canto da frente, preso num ilhós */
        [-1, 1].forEach((k) => { Q.tubo([[W - a, y, k * (D / 2 - 0.001)], [W - 0.001, y, k * (D / 2 - a)]], 0.0011, el, { seg: 6 }); [[W - a, k * (D / 2 - 0.004)], [W - 0.004, k * (D / 2 - a)]].forEach(([x, z]) => Q.cil(0.0032, 0.0032, 0.0006, x, e + 0.0004, z, K.metal(0xc9ccd1, 0.3), { seg: 12 })); }); }
    });
  }
  function emL(P, c) {   /* envelope L: duas folhas de plástico soldadas em dois lados */
    const { K, W, D } = c, m = K.vidro(c.cor || 0xdff1ff, 0.28), h = pilha(P, c, den(c), 0, 0.0004, 0, 0.21, 0.297), t = Math.max(0.0012, h + 0.0008);
    P.caixa(W, 0.0003, D, 0, 0.00015, 0, m); P.caixa(W, 0.0003, D, 0, t, 0, m); P.caixa(0.0006, t, D, -W / 2 + 0.0003, t / 2, 0, m); P.caixa(W, t, 0.0006, 0, t / 2, D / 2 - 0.0003, m);
  }
  function catalogo(P, c) {
    const { K, W, H, D } = c, cor = K.plastico(c.cor || 0x1f2937, 0.5), L = den(c); P.caixa(W, 0.002, D, 0, 0.001, 0, cor, { tinta: true }); P.caixa(0.002, H, D, -W / 2 + 0.001, H / 2, 0, cor, { tinta: true });
    P.caixa(W - 0.016, H - 0.008, D - 0.012, 0.004, H / 2 - 0.001, 0, K.vidro(0xeaf6ff, 0.22)); for (let i = 0; i < 4; i++) P.cilDeitado(0.0025, D * 0.12, 'z', -W / 2 + 0.008, H - 0.006, (i - 1.5) * D * 0.24, K.metal(0xd1d5db, 0.3), { seg: 10 });
    if (L.length) { const m = L[L.length - 1].tipo === 'folha-papel' && texFolha(c.T, L[L.length - 1]); if (m) { const g = new c.T.PlaneGeometry(0.209, 0.296); g.rotateX(-Math.PI / 2); P.add(g, m, 0.008, H - 0.0032, 0); } }
    P.sub(-W / 2, H - 0.002, 0, movCapa(W, H, ['abrir o catálogo', 'fechar o catálogo']), (Q) => { Q.caixa(W, 0.002, D, W / 2, 0.001, 0, cor, { tinta: true }); Q.caixa(0.12, 0.0004, 0.034, W / 2, 0.0023, -D * 0.2, etiqueta(K, 'cat' + (c.obj.etiqueta375 || ''), c.obj.etiqueta375 || 'CATÁLOGO')); });
  }
  function az(P, c) {   /* registrador AZ: 28,5 × 34,5 cm, lombo de 7,5 cm, dois arcos com alavanca */
    const { K, W, H, D } = c, pap = K.papel(c.cor || 0x27313d), e = 0.0025, met = K.metal(0xc9ccd1, 0.28); P.caixa(W, e, D, 0, e / 2, 0, pap, { tinta: true }); P.caixa(e, H, D, -W / 2 + e / 2, H / 2, 0, pap, { tinta: true });
    P.caixa(0.0006, 0.045, 0.16, -W / 2 - 0.0004, H / 2, 0, etiqueta(K, 'az' + (c.obj.etiqueta375 || ''), c.obj.etiqueta375 || 'REGISTRO')); P.torno([[0.008, 0], [0.0125, 0], [0.0125, 0.001], [0.008, 0.001], [0.008, 0]], -W / 2, H / 2, D * 0.36, met, { rz: Math.PI / 2, seg: 20 });
    P.caixa(0.05, 0.002, 0.13, -W / 2 + 0.05, e + 0.001, 0, met);
    [-0.04, 0.04].forEach((z) => { const x0 = -W / 2 + 0.04; P.tubo([[x0, e, z], [x0, 0.045, z], [x0 + 0.004, 0.056, z], [x0 + 0.014, 0.06, z], [x0 + 0.024, 0.056, z], [x0 + 0.028, 0.045, z], [x0 + 0.028, e, z]], 0.002, met, { curvo: true, seg: 8 }); }); P.caixa(0.006, 0.004, 0.06, -W / 2 + 0.082, 0.012, 0.03, met, { rx: -0.3 });
    const x0 = -W / 2 + 0.028 + 0.105; pilha(P, c, den(c), x0, e + 0.003, 0, 0.21, 0.297);
    P.sub(-W / 2, H - e, 0, movCapa(W, H, ['abrir o registrador', 'fechar o registrador']), (Q) => Q.caixa(W, e, D, W / 2, e / 2, 0, pap, { tinta: true }));
  }
  function sanfonada(P, c) {   /* 12 divisões em leque; em pé */
    const { K, W, H, D } = c, cor = K.plastico(c.cor || 0x2563a8, 0.5), cl = K.vidro(0xffffff, 0.35), L = den(c), n = 12, passo = (D - 0.006) / n; P.caixa(W, 0.0015, D, 0, 0.00075, 0, cor, { tinta: true });
    [-1, 1].forEach((k) => P.caixa(W, H - 0.02, 0.0015, 0, (H - 0.02) / 2, k * (D / 2 - 0.00075), cor, { tinta: true }));
    for (let i = 0; i < n; i++) { const z = -D / 2 + 0.003 + passo * (i + 0.5); if (i) { P.caixa(W - 0.004, H - 0.035, 0.0007, 0, (H - 0.035) / 2, z - passo / 2, cl); P.caixa(0.03, 0.012, 0.0007, -W / 2 + 0.03 + (i % 6) * (W - 0.06) / 5, H - 0.03, z - passo / 2, K.papel([0xfca5a5, 0xfde68a, 0x86efac, 0x93c5fd, 0xd8b4fe, 0xfdba74][i % 6])); } if (L[i]) P.caixa(0.297, 0.21, 0.0009, 0, 0.107, z, K.papel(0xf7f7f2)); }
    [-1, 1].forEach((k) => { for (let i = 0; i < n; i++) { const z = -D / 2 + 0.003 + passo * i; P.caixa(0.0007, H - 0.04, passo * 1.1, k * (W / 2 - 0.004 + 0.003), (H - 0.04) / 2, z + passo / 2, cor, { ry: (i % 2 ? 1 : -1) * 0.5, tinta: true }); } });
    P.sub(0, H - 0.02, -D / 2, { movel: { chave: 'capa', tipo: 'porta', eixo: 'x', angulo: -1.9, rotulos: ['abrir a pasta sanfonada', 'fechar a pasta sanfonada'], dur: 0.6 } }, (Q) => { Q.caixa(W, 0.0015, D + 0.002, 0, 0.001, D / 2, cor, { tinta: true }); Q.caixa(W * 0.7, 0.07, 0.0015, 0, -0.033, D + 0.002, cor, { tinta: true }); Q.caixa(0.04, 0.02, 0.005, 0, -0.05, D + 0.005, K.plastico(0x111827, 0.4), { r: 0.002 }); });
  }
  function suspensa(P, c) {   /* 36 × 24 cm, varetas com ganchos plásticos nas pontas; aqui deitada */
    const { K, W, H, D } = c, kr = K.papel(c.cor || 0xc9a46a), L = den(c); P.caixa(W - 0.03, 0.0008, D, 0, 0.0004, 0, kr, { tinta: true }); const h = pilha(P, c, L, 0, 0.001, 0, 0.297, 0.21), y = Math.max(0.004, h + 0.0025);
    const va = (Q, z, yy) => { Q.cilDeitado(0.0013, W - 0.012, 'x', 0, yy, z, K.metal(0xaab0b7, 0.35), { seg: 8 }); [-1, 1].forEach((k) => Q.caixa(0.014, 0.0035, 0.012, k * (W / 2 - 0.007), yy, z + 0.003, K.plastico(0x111827, 0.4), { r: 0.001 })); };
    va(P, -D / 2 + 0.0015, 0.002);
    P.sub(0, 0.0012, D / 2, { movel: { chave: 'capa', tipo: 'porta', eixo: 'x', angulo: Math.PI - 0.02, rotulos: ['abrir a pasta suspensa', 'fechar a pasta suspensa'], dur: 0.6 } }, (Q) => { Q.caixa(W - 0.03, 0.0008, D, 0, y, -D / 2, kr, { tinta: true }); va(Q, -D + 0.0015, y); Q.caixa(0.075, 0.0006, 0.022, -W * 0.25, y + 0.001, -D - 0.008, K.vidro(0xe0f2fe, 0.5)); Q.caixa(0.068, 0.0004, 0.017, -W * 0.25, y + 0.0016, -D - 0.008, etiqueta(K, 'sus' + (c.obj.etiqueta375 || ''), c.obj.etiqueta375 || 'A – C')); }); void H;
  }
  function desenhos(P, c) {   /* maleta de polipropileno corrugado para desenhos A3, com alça */
    const { K, W, H, D } = c, cor = K.plastico(c.cor || 0x334155, 0.5), e = 0.003, L = den(c); P.caixa(W, e, D, 0, e / 2, 0, cor, { tinta: true }); [-1, 1].forEach((k) => P.caixa(e, H - e, D, k * (W / 2 - e / 2), H / 2, 0, cor, { tinta: true })); [-1, 1].forEach((k) => P.caixa(W - e * 2, H - e * 2, e, 0, H / 2, k * (D / 2 - e / 2), cor, { tinta: true }));
    pilha(P, c, L, 0, e, 0, 0.29, 0.4 > D ? D - 0.02 : 0.297); [-0.05, 0.05].forEach((x) => P.caixa(0.012, 0.014, 0.024, x, H / 2, D / 2 + 0.012, K.plastico(0x0f172a, 0.4), { r: 0.003 })); P.caixa(0.124, 0.014, 0.012, 0, H / 2, D / 2 + 0.028, K.plastico(0x0f172a, 0.4), { r: 0.005 });
    P.sub(0, H - e, -D / 2, { movel: { chave: 'capa', tipo: 'porta', eixo: 'x', angulo: -1.75, rotulos: ['abrir a maleta de desenhos', 'fechar a maleta de desenhos'], dur: 0.6 } }, (Q) => { Q.caixa(W, e, D, 0, e / 2, D / 2, cor, { tinta: true }); [-0.13, 0.13].forEach((x) => Q.caixa(0.03, 0.02, 0.004, x, -0.008, D + 0.003, K.plastico(0x0f172a, 0.4), { r: 0.001 })); });
  }
  function tubo(P, c) {   /* tubo telescópico para projetos: Ø 8,5 cm, 62 a 104 cm, alça; deitado */
    const { K, W, H } = c, r = H / 2, cor = K.plastico(c.cor || 0x111827, 0.45), L = den(c), oco = (Q, ra, comp, x, m) => Q.torno([[ra - 0.002, 0], [ra, 0], [ra, comp], [ra - 0.002, comp], [ra - 0.002, 0]], x, r, 0, m, { rz: -Math.PI / 2, seg: 32, tinta: true });
    oco(P, r, W * 0.62, -W / 2, cor); oco(P, r - 0.003, W * 0.42, -W / 2 + W * 0.56, cor); P.cilDeitado(r - 0.0005, 0.004, 'x', -W / 2 + 0.002, r, 0, cor); for (let i = 0; i < 4; i++) P.torno([[r, 0], [r + 0.0015, 0], [r + 0.0015, 0.008], [r, 0.008], [r, 0]], -W / 2 + W * 0.56 + i * 0.012 - 0.03, r, 0, cor, { rz: -Math.PI / 2, seg: 32 });
    L.slice(0, 6).forEach((it, i) => P.torno([[0.012 + i * 0.003, 0], [0.0124 + i * 0.003, 0], [0.0124 + i * 0.003, W * 0.9], [0.012 + i * 0.003, W * 0.9], [0.012 + i * 0.003, 0]], -W / 2 + 0.01, r, 0, K.papel(0xf3f6fb), { rz: -Math.PI / 2, seg: 20 }));
    P.tubo([[-W * 0.4, r * 1.9, 0], [-W * 0.2, r * 1.2, r * 1.7], [0, 0.012, r * 2.3], [W * 0.2, r * 1.2, r * 1.7], [W * 0.4, r * 1.85, 0]], 0.004, K.tecido(0x374151), { curvo: true, seg: 6 });
    P.sub(W / 2 - 0.012, r, 0, { movel: { chave: 'capa', tipo: 'gaveta', curso: [0.09, 0, 0], rotulos: ['tirar a tampa do tubo', 'pôr a tampa do tubo'] } }, (Q) => { Q.cilDeitado(r + 0.0015, 0.014, 'x', 0.006, 0, 0, cor); });
  }
  const M = {
    elastico_transp: { rotulo: 'Pasta transparente com elástico nas quinas — ofício, 33,5 × 23,5 × 2 cm', w: 0.235, d: 0.335, h: 0.02, cap: 120, build: (P, c) => deAba(P, c, { transp: true, cor: 0xd7ecf7, elastico: true }) },
    elastico_cor: { rotulo: 'Pasta de aba com elástico, lombo de 4 cm (polipropileno azul)', w: 0.235, d: 0.335, h: 0.04, cap: 260, build: (P, c) => deAba(P, c, { cor: 0x2563a8, elastico: true, corEl: 0x0f172a }) },
    cartao: { rotulo: 'Pasta de cartão com aba (papelaria escolar)', w: 0.235, d: 0.335, h: 0.012, cap: 60, build: (P, c) => deAba(P, c, { papel: true, cor: 0xd9a441 }) },
    em_l: { rotulo: 'Pasta em L transparente (A4)', w: 0.22, d: 0.31, h: 0.004, cap: 20, build: emL, aberta: true },
    catalogo: { rotulo: 'Pasta catálogo com 50 envelopes plásticos', w: 0.232, d: 0.332, h: 0.03, cap: 100, build: catalogo },
    az: { rotulo: 'Registrador AZ, lombo de 7,5 cm (alavanca e dois arcos)', w: 0.285, d: 0.345, h: 0.075, cap: 500, build: az },
    sanfonada: { rotulo: 'Pasta sanfonada com 12 divisões', w: 0.33, d: 0.12, h: 0.245, cap: 12, build: sanfonada },
    suspensa: { rotulo: 'Pasta suspensa (cartão kraft, para arquivo de aço) — 36 × 24 cm', w: 0.36, d: 0.24, h: 0.006, cap: 80, build: suspensa },
    desenhos_a3: { rotulo: 'Maleta para desenhos A3 com alça', w: 0.46, d: 0.34, h: 0.035, cap: 60, build: desenhos },
    tubo: { rotulo: 'Tubo para projetos e desenhos (telescópico, com alça)', w: 0.8, d: 0.2, h: 0.085, cap: 20, build: tubo },
  };
  const cur = (o) => M[ObjDet.modeloDe(o)] || M.elastico_transp;
  function capPasta(o) { const m = cur(o); return [{ id: 'dentro', rotulo: 'na pasta', cap: m.cap }]; }
  (function reg(n) {
    const CC = window.CatalogoCasa; if (!CC || !window.ObjDet || !C()) { if (n < 200) setTimeout(() => reg(n + 1), 200); return; } if (ObjDet.REG.pasta375) return;
    CC.reg('pasta375', { rotulo: 'Pasta para documentos e desenhos (transparente, elástico, L, catálogo, AZ, sanfonada, suspensa, tubo)', icone: '📁', cat: 'escritorio', mao: true, nomeMao: 'a pasta', padrao: 'elastico_transp', modelos: M,
      painelExtra: (o) => '<div class="map-panel-section"><div class="map-panel-section-title">📁 Pasta</div><label class="map-panel-field"><span>Etiqueta</span><input type="text" maxlength="22" data-etq375 value="' + String(o.etiqueta375 || '').replace(/"/g, '&quot;') + '"></label></div>' + C().painel(o),
      wireExtra: (p, o, ctx, salvar) => { C().ligar(p, o); const e = p.querySelector('[data-etq375]'); if (e) e.addEventListener('change', () => salvar({ etiqueta375: e.value })); } });
    C().registrar('pasta375', { nome: 'pasta', comps: capPasta, aberto: (o) => !!cur(o).aberta || !!(o.abertos && o.abertos.capa), mirado: () => 'dentro',
      aceita: (it, o) => { const md = ObjDet.modeloDe(o); if (it.tipo === 'folha-papel') return true; if (md === 'tubo') return 'No tubo só entram folhas enroladas.'; const a = [+it.largura || 0, +it.profundidade || 0, +it.altura || 0].filter(Boolean).sort((x, y) => x - y); const mm = M[md]; return a.length && a[0] > mm.h ? 'É grosso demais para esta pasta.' : it.tipo === 'pasta375' && (ObjDet.REG.pasta375.modelos[it.modelo] || M.elastico_transp).w >= mm.w - 0.001 ? 'Esta pasta é do mesmo tamanho: não cabe.' : true; } });
    const ARQ = { aco4: 4, aco3: 3, volante: 3, madeira2: 2 }, nG = (o) => ARQ[ObjDet.modeloDe(o)] || 4;
    C().registrar('arquivo', { nome: 'arquivo', comps: (o) => Array.from({ length: nG(o) }, (x, i) => nG(o) - 1 - i).map((i) => ({ id: 'gaveta:' + i, rotulo: (nG(o) - i) + 'ª gaveta', cap: 60, interno: [(+o.largura || 0.47) - 0.06, (+o.profundidade || 0.57) - 0.08, 0.32] })),
      aberto: (o, k) => !!(o.abertos && o.abertos[k]), mirado: (m) => (m.movel && /^gaveta:/.test(m.movel.userData.odMovel.chave) ? m.movel.userData.odMovel.chave : null) });
    const d = ObjDet.REG.arquivo; if (d && !d._cont375) { d._cont375 = true; const h0 = d.painelExtra, w0 = d.wireExtra; d.painelExtra = (o) => (h0 ? h0(o) || '' : '') + C().painel(o); d.wireExtra = (p, o, ctx, s) => { if (w0) w0(p, o, ctx, s); C().ligar(p, o); }; }
  })(0);

  /** itens guardados numa gaveta de arquivo: de pé, uma lingueta colorida por item (Q = grupo da gaveta) */
  function naGaveta(Q, c, comp, w, h, z0, prof) {
    const L = C() ? C().lista(c.obj, comp) : [], K = c.K, n = L.length; if (!n) return; const ps = Math.min(0.022, (prof - 0.03) / n), CORES = [0xc9a46a, 0x8fb7d8, 0x9cc79a, 0xe2a7a0];
    L.forEach((it, i) => { const z = z0 + 0.02 + ps * i, folha = it.tipo === 'folha-papel', hh = folha ? Math.min(0.21, h) : Math.min(0.235, h), ww = Math.min(w, folha ? 0.297 : 0.35); Q.caixa(ww, hh, folha ? 0.0009 : Math.min(ps * 0.8, 0.012), 0, hh / 2 + 0.004, z, folha ? K.papel(0xf7f7f2) : K.papel(it.cor && /^#/.test(it.cor) ? parseInt(it.cor.slice(1), 16) : CORES[i % 4])); if (!folha) Q.caixa(0.05, 0.014, 0.001, -ww / 2 + 0.04 + (i % 5) * (ww - 0.08) / 4, hh + 0.01, z, K.papel(0xfbfaf5)); });
  }
  window.Pastas375 = { MODELOS: M, naGaveta, pilha };
})();
