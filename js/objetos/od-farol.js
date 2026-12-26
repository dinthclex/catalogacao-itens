/* =====================================================================================================================
 * js/objetos/od-farol.js — [320ª rodada] OBJETO FAROL (FarolEvolutivo) e o seu MODO ESTUDO — window.Farol320.
 *
 * Pedido verbatim: "Sobre um novo objeto: Farol. sistemática de abertura das portas e interação deve ser como a que já é aplicada ao cenário.
 * Pesquise sobre a história do farol, antes das implementações, métodos de construção, surgimento de novas tecnologias da época como espelho
 * polido de bronze, lente de Fresnel, engrenagens, sistemas de painéis solares e engenharia aplicada as versões com fundação no mar. Acrescente à
 * documentação do objeto e implemente um modo estudo para este objeto também, explicando as tecnologias aplicadas a cada época com esquemáticos 2D
 * e apresentação 3D." (prompt "prompt-IA farol.txt": FarolEvolutivo — formato cônico/octogonal, estilos Antigo/Faros, Clássico, Moderno; eras:
 * fogo + espelho de bronze · Fresnel + banho de mercúrio + relojoaria de contrapeso + manivela "dar corda" · LED + PMMA + motor brushless + pisca
 * eletrônico; 1ª pessoa: portas, escada em caracol, manivela; dispose dos objetos de cada era).
 *
 * ESTILOS (modelos): Antigo (Faros de Alexandria: quadrado + octogonal + cilíndrico, ~100 m), Clássico (alvenaria, 30 m, cônico ou octogonal),
 * Moderno (concreto, 18 m, cônico ou octogonal), No mar sobre estacas de rosca (casa hexagonal sobre 9 estacas helicoidais, lâmina d'água de 8 m)
 * e No mar sobre caixão (cilindro afundado e cheio, torre de ferro em cima). Campos: formato (cônico/octogonal) e ERA do equipamento da lanterna
 * (fogo + espelho de bronze, Fresnel + mercúrio + relojoaria, LED + PMMA + brushless + painéis solares) — trocar a era refaz o objeto (as peças
 * da era anterior são descartadas: geometria e registro no laço).
 * INTERIOR ANDÁVEL: torre oca (parede com espessura de verdade), porta de entrada (E abre/fecha — a mesma parte móvel das portas do catálogo),
 * ESCADA EM CARACOL em volta da coluna central (degraus de 19 cm; o chão por malha da colisão global sobe degrau a degrau), pisos com alçapão em
 * cada mudança de andar, piso da lanterna, porta envidraçada para a GALERIA com guarda-corpo. Na era da relojoaria o contrapeso desce ao lado da
 * coluna enquanto a lente gira; E na MANIVELA dá corda (o peso sobe). Feixes de luz à noite (ou ligados no painel).
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const CC = window.CatalogoCasa, PI = Math.PI, TAU = PI * 2;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const E3 = () => window.Estudo320;

  /* ═════════════════════════════ 1. ESTILOS ═════════════════════════════ */
  /* tiers: forma 'quad' | 'oct' | 'cone' (redonda); r = raio do círculo circunscrito (para quad/oct, o canto); esp = parede; col = raio da coluna */
  const ESTILOS = {
    antigo: { rotulo: 'Farol antigo (Faros de Alexandria, c. 280 a.C.) — quadrado, octogonal e cilíndrico, ~100 m', w: 40, d: 40, h: 104, era: 'fogo', cor: 0xd9ccaa, corTopo: 0xcbbd98,
      plinto: { r: 20, h: 1.6 }, tiers: [{ forma: 'quad', y1: 56, r0: 15 * Math.SQRT2, r1: 13.6 * Math.SQRT2, esp: 2.4, col: 4.2 }, { forma: 'oct', y1: 84, r0: 9.6 / Math.cos(PI / 8), r1: 8.6 / Math.cos(PI / 8), esp: 1.3, col: 2.2 }, { forma: 'cone', y1: 93, r0: 5.6, r1: 5.2, esp: 0.8, col: 0.9 }], lant: { r: 4.2, h: 6.5, cor: 0xb08d57 }, galeria: 0.9, estatua: true },
    classico: { rotulo: 'Farol clássico de alvenaria (séc. XIX, 30 m) — cônico ou octogonal', w: 10, d: 10, h: 37, era: 'fresnel', cor: 0xf3f1ea, faixa: 0xb91c1c,
      plinto: { r: 5.2, h: 0.6 }, tiers: [{ forma: 'cone', y1: 30, r0: 4.0, r1: 2.7, esp: 0.75, col: 0.22 }], lant: { r: 1.9, h: 3.4, cor: 0x1f2937 }, galeria: 1.0 },
    moderno: { rotulo: 'Farol moderno de concreto (18 m, LED solar) — cônico ou octogonal', w: 7, d: 7, h: 23, era: 'led', cor: 0xd6d9dc, faixa: 0xdc2626,
      plinto: { r: 3.4, h: 0.4 }, tiers: [{ forma: 'cone', y1: 18, r0: 2.4, r1: 1.7, esp: 0.3, col: 0.18 }], lant: { r: 1.25, h: 2.4, cor: 0xdc2626 }, galeria: 0.8 },
    estacas: { rotulo: 'Farol no mar sobre estacas de rosca (tipo Maplin, 1838–41) — plataforma hexagonal sobre 9 estacas helicoidais', w: 28, d: 28, h: 24, era: 'fresnel', cor: 0xe5e7eb, mar: 8, deck: 12,
      tiers: [{ forma: 'cone', y1: 20, r0: 1.8, r1: 1.5, esp: 0.18, col: 0.16 }], lant: { r: 1.5, h: 2.8, cor: 0x991b1b }, galeria: 0.9, base: 'estacas' },
    caixao: { rotulo: 'Farol no mar sobre caixão (tipo Rothersand, 1885) — cilindro afundado e cheio, torre de ferro', w: 28, d: 28, h: 40, era: 'fresnel', cor: 0x7f1d1d, faixa: 0xf5f5f4, mar: 8, deck: 13,
      tiers: [{ forma: 'cone', y1: 33, r0: 2.9, r1: 2.0, esp: 0.25, col: 0.2 }], lant: { r: 1.7, h: 3.0, cor: 0x111827 }, galeria: 1.0, base: 'caixao' },
  };
  const ERAS = { fogo: 'Fogo + espelho de bronze polido (Antiguidade)', fresnel: 'Lente de Fresnel + banho de mercúrio + relojoaria de contrapeso (séc. XIX)', led: 'LED + lente de PMMA + motor brushless + painéis solares (hoje)' };
  const formaDe = (S, o, t) => (t.forma === 'cone' && o.farolFormato === 'octogonal' && !S.base ? 'oct' : t.forma);
  const apotema = (forma, r) => (forma === 'quad' ? r * Math.cos(PI / 4) : forma === 'oct' ? r * Math.cos(PI / 8) : r);
  /** tiers com y0 e a base (y onde começa a torre) */
  function geom(S, o) {
    const y0b = S.base ? S.deck : (S.plinto ? S.plinto.h : 0); let y = y0b;
    const tiers = S.tiers.map((t) => { const T = Object.assign({}, t, { y0: y, forma: formaDe(S, o, t) }); y = t.y1; return T; });
    const topo = tiers[tiers.length - 1].y1;
    const tierEm = (yy) => tiers.find((q) => yy >= q.y0 - 1e-6 && yy <= q.y1 + 1e-6) || tiers[tiers.length - 1];
    const rDentro = (yy) => { const t = tierEm(yy), f = (yy - t.y0) / Math.max(0.01, t.y1 - t.y0); return apotema(t.forma, lerp(t.r0, t.r1, f)) - t.esp; };
    const colDe = (yy) => tierEm(yy).col;
    return { tiers, y0b, topo, rDentro, colDe };
  }

  /* ═════════════════════════════ 2. MATERIAIS PRÓPRIOS (cache do módulo, nunca descartados) ═════════════════════════════ */
  const MATS = new Map();
  function mat(T, chave, f) { if (!MATS.has(chave)) MATS.set(chave, f()); return MATS.get(chave); }
  const parede = (T, cor, plano) => mat(T, 'par' + cor + (plano ? 'p' : ''), () => new T.MeshStandardMaterial({ color: cor, roughness: 0.88, metalness: 0, side: T.DoubleSide, flatShading: !!plano }));
  const feixeM = (T, cor) => mat(T, 'feixe' + cor, () => new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.16, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide }));
  const brilhoM = (T, cor) => mat(T, 'brilho' + cor, () => new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false }));
  const aguaM = (T) => mat(T, 'agua', () => new T.MeshStandardMaterial({ color: 0x1e6f8f, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.38, depthWrite: false, side: T.DoubleSide }));
  const lente = (T) => mat(T, 'lente', () => new T.MeshStandardMaterial({ color: 0xd9f3ff, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.45, side: T.DoubleSide }));

  /* casca de lathe: forma + vão da porta (phi = 0 é +z; no LatheGeometry x = r·sen φ, z = r·cos φ) */
  function casca(P, T, t, m, porta) {
    const n = t.forma === 'quad' ? 4 : t.forma === 'oct' ? 8 : 48, plano = n <= 8, ki = 1 / Math.cos(PI / n);
    const ext = [[t.r0, t.y0], [t.r1, t.y1]], intr = [[t.r1 - t.esp * ki, t.y1], [t.r0 - t.esp * ki, t.y0]], top = [[t.r1, t.y1], [t.r1 - t.esp * ki, t.y1]];
    const V = (pts) => pts.map(([r, y]) => new T.Vector2(Math.max(0.01, r), y));
    const lathe = (pts, seg, a0, aL) => { let g = new T.LatheGeometry(V(pts), seg, a0, aL); if (plano) { g = g.toNonIndexed(); g.computeVertexNormals(); } return g; };
    /* facetada: faces centradas em φ = 0, 2π/n… (vértices em π/n + k·2π/n); com porta, a face de +z fica de fora */
    const gap = porta ? (plano ? TAU / n : 1.5 / t.r0) : 0, a0 = plano ? PI / n : gap / 2, segs = plano ? n - (porta ? 1 : 0) : (porta ? n - 2 : n);
    [ext, intr].forEach((p) => P.add(lathe(p, segs, a0, TAU - gap), m, 0, 0, 0));
    P.add(lathe(top, plano ? n : 48, plano ? PI / n : 0, TAU), m, 0, 0, 0);
    if (!porta) return null;
    const hP = 2.4, yP = t.y0 + hP, fy = hP / (t.y1 - t.y0), rP0 = lerp(t.r0, t.r1, fy);
    [[[rP0, yP], [t.r1, t.y1]], [[t.r1 - t.esp * ki, t.y1], [rP0 - t.esp * ki, yP]]].forEach((p) => P.add(lathe(p, plano ? 1 : 2, -gap / 2, gap), m, 0, 0, 0));
    /* verga e batentes; nas formas facetadas o vão é a face toda: duas ombreiras o estreitam para 1,3 m */
    const ap = apotema(t.forma, t.r0), meia = plano ? t.r0 * Math.sin(PI / n) : 0.75;
    P.caixa(meia * 2, 0.12, t.esp, 0, yP + 0.06, ap - t.esp / 2, m, { semArred: true });
    if (plano) [-1, 1].forEach((s) => { const w = meia - 0.65; P.caixa(w, hP, t.esp, s * (0.65 + w / 2), t.y0 + hP / 2, ap - t.esp / 2, m, { semArred: true }); });
    else [-1, 1].forEach((s) => P.caixa(0.06, hP, t.esp, s * 0.75, t.y0 + hP / 2, ap - t.esp / 2, m, { semArred: true }));
    return { yP, ap, z: ap - t.esp / 2 };
  }
  /** anel poligonal (terraço entre andares): circunscritos r0 → r1, n lados */
  function poli(P, T, m, y, r0, r1, n) { y += 0.004; const g = new T.LatheGeometry([new T.Vector2(r1, y), new T.Vector2(r0, y)], n, n <= 8 ? PI / n : 0, TAU); P.add(g, m, 0, 0, 0); }
  /** anel horizontal (piso) de r0 a r1 na altura y, com um vão angular (alçapão) [a, a + L] em phi */
  function anel(P, T, m, y, r0, r1, esp, vao) {
    /* [324ª] "Há z-fighting nas partes interiores": o topo dos pisos ficava no MESMO plano do topo das paredes de cada andar (o piso entra
       na espessura da parede) e de alguns degraus — as duas faces brigavam. Agora o piso sobe 6 mm e é desenhado com polygonOffset (ganha
       das faces coplanares que sobrarem). */
    y += 0.006; const m0 = m; m = mat(T, 'piso324' + m0.uuid, () => { const c = m0.clone(); c.polygonOffset = true; c.polygonOffsetFactor = -1; c.polygonOffsetUnits = -2; return c; });
    const V = (pts) => pts.map(([r, yy]) => new T.Vector2(Math.max(0.005, r), yy));
    const a0 = vao ? vao[0] + vao[1] : 0, aL = vao ? TAU - vao[1] : TAU, seg = 40;
    P.add(new T.LatheGeometry(V([[r1, y], [r0, y]]), seg, a0, aL), m, 0, 0, 0);
    P.add(new T.LatheGeometry(V([[r0, y - esp], [r1, y - esp]]), seg, a0, aL), m, 0, 0, 0);
    /* [378ª] a beirada: o piso era só a face de cima e a de baixo — a da galeria, vista de lado, mostrava o céu entre as duas */
    P.add(new T.LatheGeometry(V([[r1, y - esp], [r1, y]]), seg, a0, aL), m, 0, 0, 0);
    if (vao) [[a0, 1], [a0 + aL, -1]].forEach(([f, s]) => { const sn = Math.sin(f), cs = Math.cos(f), A = [r0 * sn, y - esp, r0 * cs], B = [r1 * sn, y - esp, r1 * cs], C = [r1 * sn, y, r1 * cs], D = [r0 * sn, y, r0 * cs], q = s > 0 ? [A, C, B, A, D, C] : [A, B, C, A, C, D], g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(q.flat(), 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Array(12).fill(0), 2)); g.computeVertexNormals(); P.add(g, m, 0, 0, 0); });
  }

  /* ═════════════════════════════ 3. MODELO ═════════════════════════════ */
  const H_DEG = 0.19, PISADA = 0.36, PHI0 = 0.75;
  /** a escada: lista de degraus { phi, y, rC, rO } da base ao topo */
  function degraus(G) {
    const out = []; let phi = PHI0, y = G.y0b;
    while (y + H_DEG <= G.topo - 0.05) { y += H_DEG; const rC = G.colDe(y) - 0.02 /* [378ª] o degrau entra na coluna (ficava 4 cm no ar) */, rO = Math.max(rC + 0.5, G.rDentro(y) - 0.04), rm = (rC + rO) / 2; out.push({ phi, y, rC, rO }); phi += PISADA / rm; }
    /* [325ª] "a porta deve ficar no plano após o fim da escada, não antes." — a escada inteira gira para o último degrau terminar logo ANTES
       da porta da galeria (+z, φ = 2π): saindo do último degrau, a porta está à frente, no mesmo sentido da subida */
    if (out.length) { const ult = out[out.length - 1].phi, alvo = TAU - 0.32, giro = alvo - (((ult % TAU) + TAU) % TAU); out.forEach((d) => { d.phi += giro; }); }
    return out;
  }
  function construir(P, c, S) {
    const { T, K } = c, o = c.obj || {}, G = geom(S, o), era = o.farolEra || S.era;
    const pedra = parede(T, S.cor, false), pedraF = parede(T, S.cor, true), mPar = (t) => (t.forma === 'cone' ? pedra : pedraF);
    const metal = K.metal(0x374151, 0.5), ferro = K.metal(0x1f2937, 0.55), latao = K.metal(0xb08d57, 0.32), madeira = K.madeira(0x6b4226), vidro = K.vidro(0xcfe8f5, 0.25);
    /* base: plinto (terra) ou fundação no mar */
    if (S.plinto) P.cil(S.plinto.r, S.plinto.r * 1.04, S.plinto.h, 0, S.plinto.h / 2, 0, S.tiers[0].forma === 'quad' ? pedraF : K.pintado(0x9ca3af), { seg: S.tiers[0].forma === 'quad' ? 4 : 36, ry: PI / 4 });
    if (S.base === 'caixao') {
      P.cil(7, 7.4, S.deck - 0.4, 0, (S.deck - 0.4) / 2, 0, K.pintado(0x6b7280), { seg: 40 });
      P.cil(7.6, 7.6, 0.4, 0, S.deck - 0.2, 0, K.pintado(0x52525b), { seg: 40 });
      P.toro(7.4, 0.04, 0, S.deck + 1.0, 0, metal, { seg: 48, rx: PI / 2 });   /* [378ª] o corrimão estava em pé: um aro de 15 m atravessando a torre */ for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; P.cil(0.03, 0.03, 1.0, Math.sin(a) * 7.4, S.deck + 0.5, Math.cos(a) * 7.4, metal, { seg: 6 }); }
    }
    if (S.base === 'estacas') {
      const pts = [[0, 0]]; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; pts.push([Math.sin(a) * 6.2, Math.cos(a) * 6.2]); } for (let i = 0; i < 2; i++) { const a = (i + 0.5) * PI; pts.push([Math.sin(a) * 3.2, Math.cos(a) * 3.2]); }
      pts.forEach(([x, z]) => { P.cil(0.16, 0.16, S.deck, x, S.deck / 2, z, ferro, { seg: 12 }); P.cil(0.75, 0.75, 0.04, x, 0.6, z, ferro, { seg: 20 }); P.cil(0.75, 0.75, 0.04, x, 0.9, z, ferro, { seg: 20, rx: 0.12 }); });
      for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, b = (i + 1) / 6 * TAU; [4, 9].forEach((yy) => P.tubo([[Math.sin(a) * 6.2, yy, Math.cos(a) * 6.2], [Math.sin(b) * 6.2, yy + 2.5, Math.cos(b) * 6.2]], 0.06, ferro)); P.tubo([[Math.sin(a) * 6.2, 3, Math.cos(a) * 6.2], [0, 6, 0]], 0.05, ferro); }
      P.cil(7, 7, 0.3, 0, S.deck - 0.15, 0, madeira, { seg: 6 });
      P.toro(6.9, 0.04, 0, S.deck + 1.0, 0, metal, { seg: 6, rx: PI / 2, rz: PI / 2 }); for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const a = i / 6 * TAU, b = (i + 1) / 6 * TAU, u = j / 4; P.cil(0.03, 0.03, 1.0, (Math.sin(a) * (1 - u) + Math.sin(b) * u) * 6.9, S.deck + 0.5, (Math.cos(a) * (1 - u) + Math.cos(b) * u) * 6.9, metal, { seg: 6 }); }   /* [378ª] corrimão deitado e com montantes */
    }
    if (S.mar) { P.cil(14, 14, S.mar, 0, S.mar / 2, 0, aguaM(T), { seg: 48, aberto: true }); P.add(new T.CircleGeometry(14, 48), aguaM(T), 0, S.mar, 0, { rx: -PI / 2 }); P.cil(14, 14, 0.2, 0, 0.1, 0, K.pintado(0xc2b280), { seg: 48 }); }
    /* torre */
    let porta = null;
    G.tiers.forEach((t, i) => { const r = casca(P, T, t, mPar(t), i === 0); if (r) porta = r; });
    if (S.faixa) { const t = G.tiers[0], f0 = 0.55, f1 = 0.7, ya = lerp(t.y0, t.y1, f0), yb = lerp(t.y0, t.y1, f1), ra = lerp(t.r0, t.r1, f0) + 0.02, rb = lerp(t.r0, t.r1, f1) + 0.02; P.add(new T.LatheGeometry([new T.Vector2(ra, ya), new T.Vector2(rb, yb)], t.forma === 'oct' ? 8 : 48, t.forma === 'oct' ? PI / 8 : 0), parede(T, S.faixa, t.forma === 'oct'), 0, 0, 0); }
    /* terraços entre os andares (antigo) e piso do térreo */
    anel(P, T, K.pintado(0xa8a29e), G.y0b + 0.05, 0.01, G.rDentro(G.y0b + 0.1) + 0.02, 0.05, null);
    /* coluna central (na relojoaria: o tubo do contrapeso) */
    G.tiers.forEach((t) => P.cil(t.col, t.col, t.y1 - t.y0, 0, (t.y0 + t.y1) / 2, 0, t.col > 1 ? pedra : metal, { seg: t.col > 1 ? 24 : 12 }));
    /* escada em caracol */
    const D = degraus(G), mDeg = S.tiers[0].col > 1 ? K.pintado(0xbfb59a) : K.metal(0x4b5563, 0.6);
    D.forEach((d) => { const rm = (d.rC + d.rO) / 2, w = d.rO - d.rC, prof = PISADA * d.rO / rm * 1.08; P.caixa(w, 0.06, prof, Math.sin(d.phi) * rm, d.y - 0.03, Math.cos(d.phi) * rm, mDeg, { ry: d.phi - PI / 2, semArred: true }); });
    /* corrimão helicoidal junto da parede (só onde a escada é estreita) */
    if (S.tiers[0].col < 1) { const pts = []; for (let i = 0; i < D.length; i += 4) { const d = D[i], r = d.rO - 0.06; pts.push([Math.sin(d.phi) * r, d.y + 0.9, Math.cos(d.phi) * r]); } if (pts.length > 2) P.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map((q) => new T.Vector3(q[0], q[1], q[2]))), (pts.length - 1) * 3, 0.025, 6, false), latao, 0, 0, 0);   /* [378ª] eram 8 × 8 faces por trecho: 16 mil triângulos só no corrimão */
      for (let i = 0; i < D.length; i += 8) { const d = D[i], r = d.rO - 0.01; P.caixa(0.012, 0.012, 0.13, Math.sin(d.phi) * r, d.y + 0.885, Math.cos(d.phi) * r, latao, { ry: d.phi, semArred: true }); }   /* suportes na parede */ }
    /* pisos com alçapão nas mudanças de andar e no topo */
    const vaoEm = (y) => { const d = D.reduce((a, b) => (Math.abs(b.y - y) < Math.abs(a.y - y) ? b : a), D[0]); const rm = (d.rC + d.rO) / 2, L = (2.3 / H_DEG) * PISADA / rm; return [d.phi - L, L]; };
    G.tiers.forEach((t, i) => { const y = t.y1, rIn = i < G.tiers.length - 1 ? G.rDentro(y + 0.1) : G.rDentro(y - 0.1); anel(P, T, K.pintado(0x9ca3af), y, t.col, t.forma === 'cone' ? rIn + 0.03 : rIn + t.esp * 0.8, 0.18, vaoEm(y)); if (i < G.tiers.length - 1) { const nl = t.forma === 'quad' ? 4 : t.forma === 'oct' ? 8 : 48; poli(P, T, mPar(t), y + 0.02, apotema(G.tiers[i + 1].forma, G.tiers[i + 1].r0), t.r1 - t.esp / Math.cos(PI / nl) + 0.05, nl); } });
    /* galeria e lanterna */
    const L = S.lant, yT = G.topo, rT = apotema(G.tiers[G.tiers.length - 1].forma, G.tiers[G.tiers.length - 1].r1), rGal = rT + S.galeria;
    anel(P, T, ferro, yT + 0.04, rT - 0.05, rGal, 0.12, null);
    const nPost = Math.max(16, Math.round(rGal * 9)); for (let i = 0; i < nPost; i++) { const a = i / nPost * TAU; P.cil(0.022, 0.022, 1.05, Math.sin(a) * (rGal - 0.05), yT + 0.56, Math.cos(a) * (rGal - 0.05), ferro, { seg: 6 }); }
    P.toro(rGal - 0.05, 0.03, 0, yT + 1.08, 0, ferro, { seg: 64, rx: PI / 2 }); P.toro(rGal - 0.05, 0.015, 0, yT + 0.6, 0, ferro, { seg: 64, rx: PI / 2 });
    /* lanterna: parapeito, montantes, vidros, cúpula, ventilador e para-raios; porta envidraçada para a galeria (+z) */
    /* [323ª] "Sobre os objetos farol, olhando de dentro para fora na parte onde fica o farol (dentro do topo da torre). A estrutura está
       transparente, está sem as faces de dentro." — o parapeito, os vidros e a cúpula da lanterna eram de um lado só (o de fora): vistos de
       dentro, sumiam. Agora a lanterna usa materiais dos DOIS lados (próprios, para não mudar os outros objetos que dividem o mesmo material). */
    const duplo = (m0, k) => mat(T, 'lant323' + k, () => { const m = m0.clone(); m.side = T.DoubleSide; return m; });
    const lr = L.r, mL = duplo(K.metal(L.cor, 0.4), 'm' + K.metal(L.cor, 0.4).uuid), vidroL = duplo(vidro, 'v' + vidro.uuid), nM = 12, yv0 = yT + 0.9, yv1 = yT + L.h;
    P.add(new T.LatheGeometry([new T.Vector2(lr, yT), new T.Vector2(lr, yv0)], nM - 1, PI / nM, TAU - TAU / nM), mL, 0, 0, 0);   /* parapeito (com o vão da porta da galeria) */
    for (let i = 0; i < nM; i++) { const a = (i + 0.5) / nM * TAU; if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) < PI / nM + 0.01) continue; P.cil(0.035, 0.035, yv1 - yv0, Math.sin(a) * lr, (yv0 + yv1) / 2, Math.cos(a) * lr, mL, { seg: 6 }); }
    P.add(new T.LatheGeometry([new T.Vector2(lr, yv0), new T.Vector2(lr, yv1)], nM - 1, PI / nM, TAU - TAU / nM), vidroL, 0, 0, 0);
    P.esfera(lr * 1.04, 0, yv1, 0, mL, { thetaL: PI / 2, seg: 24 }); P.esfera(0.22, 0, yv1 + lr * 1.04 + 0.1, 0, mL, { seg: 12 }); P.cil(0.012, 0.012, 1.4, 0, yv1 + lr * 1.04 + 0.8, 0, latao, { seg: 6 });
    const wP = 2 * lr * Math.sin(PI / nM) * 0.92;
    P.sub(-wP / 2, yT + 0.02, lr * Math.cos(PI / nM) - 0.02, { parte: 'porta-galeria', movel: { chave: 'porta:1', tipo: 'porta', eixo: 'y', angulo: -1.6, rotulos: ['abrir a porta da galeria', 'fechar a porta da galeria'] } }, (Q) => { Q.caixa(wP, yv1 - yT - 0.1, 0.04, wP / 2, (yv1 - yT - 0.1) / 2, 0, mL, { semArred: true }); Q.caixa(wP * 0.8, (yv1 - yT) * 0.6, 0.045, wP / 2, (yv1 - yT) * 0.55, 0, vidro, { semArred: true }); });
    if (S.estatua) { const yb = yv1 + lr * 1.04 - 0.3;   /* [378ª] pedestal cravado na cúpula */ P.cil(1.2, 1.4, 1.2, 0, yb + 0.6, 0, K.pintado(0xcbbd98), { seg: 16 }); P.cil(0.5, 0.6, 3.6, 0, yb + 3.0, 0, K.metal(0x8a7a55, 0.4), { seg: 12 }); P.esfera(0.45, 0, yb + 5.1, 0, K.metal(0x8a7a55, 0.4)); }
    /* porta de entrada (+z) */
    if (porta) { const w = 1.3; P.sub(-0.65, G.y0b, porta.z + 0.02, { parte: 'porta', movel: { chave: 'porta:0', tipo: 'porta', eixo: 'y', angulo: -1.75,   /* [324ª] "a porta deve abrir e fechar sem entrar para dentro da estrutura": abre para FORA (o +1,75 girava a folha para dentro da parede) */ rotulos: ['abrir a porta do farol', 'fechar a porta do farol'] } }, (Q) => { Q.caixa(w, 2.38, 0.07, w / 2, 1.19, 0, madeira, { semArred: true }); for (let i = 0; i < 4; i++) Q.caixa(w * 0.9, 0.04, 0.08, w / 2, 0.4 + i * 0.55, 0.01, K.madeira(0x5a3820), { semArred: true }); Q.cil(0.04, 0.04, 0.04, w - 0.12, 1.1, 0.05, latao, { seg: 8, rx: PI / 2 }); }); }
    /* ── equipamento da ERA ── */
    const yE = yT + 0.04, esc0 = Math.min(1, lr / 1.9);
    if (era === 'fogo') {
      P.cil(0.9 * esc0 * 1.6, 0.6 * esc0 * 1.6, 0.5, 0, yE + 1.2, 0, K.metal(0x3f3f46, 0.6), { seg: 20 });
      P.cil(0.12, 0.2, 1.0, 0, yE + 0.5, 0, ferro, { seg: 10 });
      P.sub(0, yE + 1.5, 0, { parte: 'chama' }, (Q) => { for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, r = i ? 0.45 * esc0 * 1.6 : 0; Q.cil(0.01, 0.35 * esc0 * 1.6, 1.4 * esc0 * 1.6, Math.sin(a) * r, 0.7 * esc0 * 1.6, Math.cos(a) * r, brilhoM(T, i % 2 ? 0xff7a1a : 0xffc04d), { seg: 10 }); } });
      P.sub(0, yE + 1.6, 0, { parte: 'espelho' }, (Q) => { Q.add(new T.SphereGeometry(2.4 * esc0 * 1.4, 32, 12, -PI / 2 - 0.9, 1.8, PI / 2 - 0.55, 1.1), K.metal(0xc89a4a, 0.18), 0, 0, 0);   /* calota côncava atrás do fogo (−z), voltada para +z */ Q.cil(0.08, 0.08, 1.6, 0, -0.8, -0.2, ferro, { seg: 8 }); feixe(Q, T, 0xffd9a0, 0.6, 9, 70, 0); });
    } else if (era === 'fresnel') {
      /* pedestal com banho de mercúrio (cuba + flutuador) e a lente de Fresnel (4 painéis olho-de-boi + anéis catadióptricos), relojoaria e peso */
      const rl = 0.7 * esc0, hl = 1.6 * esc0;
      relojoaria327(P, T, K, { yF: yT + 0.006, yE, latao, ferro, metal, madeira, vidro });
      P.cil(rl * 0.9, rl * 0.9, 0.18, 0, yE + 0.99, 0, metal, { seg: 32 }); P.cil(rl * 0.86, rl * 0.86, 0.02, 0, yE + 1.07, 0, K.metal(0xe5e7eb, 0.08), { seg: 32 });
      P.sub(0, yE + 1.1, 0, { parte: 'lente' }, (Q) => {
        Q.cil(rl * 0.8, rl * 0.8, 0.12, 0, 0.0, 0, latao, { seg: 32 });
        for (let k = 0; k < 4; k++) { const a = k * PI / 2; Q.sub(Math.sin(a) * rl, hl / 2 + 0.1, Math.cos(a) * rl, { ry: a }, (R) => { R.caixa(rl * 1.35, hl * 0.5, 0.05, 0, 0, 0, lente(T), { semArred: true }); for (let j = 1; j <= 4; j++) R.toro(j * rl * 0.13, 0.012, 0, 0, 0.03, lente(T), { seg: 28 }); R.esfera(rl * 0.1, 0, 0, 0.02, lente(T), { seg: 12 }); }); }
        for (let j = 0; j < 5; j++) { Q.toro(rl * (0.98 - j * 0.04), 0.03, 0, hl * 0.82 + j * 0.08, 0, lente(T), { seg: 40, rx: PI / 2 }); Q.toro(rl * (0.98 - j * 0.04), 0.03, 0, hl * 0.18 - j * 0.06 + 0.1, 0, lente(T), { seg: 40, rx: PI / 2 }); }
        /* [378ª] a armação de latão acompanha o contorno da lente e segura tudo: os anéis e os olhos-de-boi pairavam em volta das hastes */
        for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4, s = Math.sin(a) * rl, z = Math.cos(a) * rl; Q.tubo([[0.76, 0.04], [0.84, hl * 0.18 - 0.14], [1.0, hl * 0.18 + 0.1], [1.0, hl * 0.82], [0.84, hl * 0.82 + 0.32]].map(([f, y]) => [s * f, y, z * f]), 0.018, latao, { seg: 6 }); }
        [-1, 1].forEach((k) => Q.toro(rl, 0.02, 0, hl / 2 + 0.1 + k * hl * 0.25, 0, latao, { seg: 32, segT: 4, rx: PI / 2 }));
        for (let k = 0; k < 4; k++) Q.sub(0, hl / 2 + 0.1, 0, { ry: k * PI / 2 }, (R) => feixe(R, T, 0xfff2c0, rl * 0.6, 6, 60, 0));
      });
      P.cil(0.08, 0.1, hl * 0.5 + 0.06, 0, yE + 1.17 + hl * 0.25, 0, latao, { seg: 10 });
      P.sub(0, yE + 1.1 + hl / 2 + 0.1, 0, { parte: 'lampada' }, (Q) => Q.esfera(0.12 * esc0 + 0.04, 0, 0, 0, brilhoM(T, 0xfff1c2), { seg: 12 }));
      /* [327ª] a caixa solta virou o pedestal com a relojoaria dentro (relojoaria327) */
      /* contrapeso: desce ao lado da coluna central (no poço da escada) */
      const colR = G.tiers[0].col;
      P.sub(TREM327.A.x - 0.052, yT - 3, 0.099, { parte: 'peso' }, (Q) => { Q.cil(0.11, 0.11, 0.7, 0, 0, 0, K.metal(0x52525b, 0.6), { seg: 12 }); Q.sub(0, 0.35, 0, { parte: 'cabo' }, (R) => R.cil(0.006, 0.006, 1, 0, 0.5, 0, metal, { seg: 4 })); });   /* o cabo (altura 1) é esticado até o tambor a cada quadro */
    } else {
      /* LED: tambor de PMMA (anéis de Fresnel moldados), LEDs, motor brushless; painéis solares na galeria e baterias */
      const rl = 0.42 * Math.max(0.8, esc0), hl = 0.9;
      P.cil(0.22, 0.28, 0.9, 0, yE + 0.45, 0, K.pintado(0xe5e7eb), { seg: 16 });
      P.sub(0, yE + 0.92, 0, { parte: 'motor' }, (Q) => { Q.cil(0.16, 0.16, 0.14, 0, 0.07, 0, K.metal(0x111827, 0.4), { seg: 20 }); Q.cil(0.17, 0.17, 0.02, 0, 0.15, 0, K.metal(0x9ca3af, 0.3), { seg: 20 }); });
      P.sub(0, yE + 1.08, 0, { parte: 'pmma' }, (Q) => { Q.cil(rl, rl, hl, 0, hl / 2, 0, lente(T), { seg: 32, aberto: true }); for (let j = 0; j < 7; j++) Q.toro(rl + 0.01, 0.012, 0, 0.1 + j * hl / 7, 0, lente(T), { seg: 32, rx: PI / 2 }); /* [378ª] tampas da largura do tambor e haste central: o tambor, a tampa e os LEDs pairavam */ Q.cil(rl + 0.008, rl + 0.008, 0.03, 0, hl, 0, K.metal(0x111827, 0.4), { seg: 24 }); Q.cil(rl + 0.008, rl + 0.008, 0.03, 0, 0.012, 0, K.metal(0x111827, 0.4), { seg: 24 }); Q.cil(0.03, 0.03, hl, 0, hl / 2, 0, K.metal(0x9ca3af, 0.4), { seg: 8 }); [0, PI].forEach((a) => Q.sub(0, hl / 2, 0, { ry: a }, (R) => { R.caixa(0.12, hl * 0.6, 0.03, 0, 0, rl * 0.62, K.metal(0x9ca3af, 0.4), { semArred: true }); feixe(R, T, 0xf0f6ff, 0.25, 5, 55, 0, true); })); });
      P.sub(0, yE + 1.08 + hl / 2, 0, { parte: 'led' }, (Q) => Q.cil(rl * 0.6, rl * 0.6, hl * 0.62, 0, 0, 0, brilhoM(T, 0xf8fbff), { seg: 16 }));
      const nP = 4; for (let i = 0; i < nP; i++) { const a = PI + (i - 1.5) * 0.42; P.sub(Math.sin(a) * (rGal - 0.12), yT + 1.2, Math.cos(a) * (rGal - 0.12), { parte: 'solar', ry: a }, (Q) => { Q.caixa(0.9, 0.04, 0.6, 0, 0, 0.18, K.metal(0x1e3a8a, 0.15), { rx: -0.7, semArred: true }); Q.cil(0.02, 0.02, 0.5, 0, -0.25, 0, metal, { seg: 6 }); }); }
      P.caixa(0.6, 0.7, 0.4, -lr - 0.35, yE + 0.35, -0.2, K.pintado(0x6b7280));
      P.caixa(0.5, 0.06, 0.32, -lr - 0.35, yE + 0.73, -0.2, K.pintado(0x16a34a));
    }
    return G;
  }
  /** cone de luz horizontal (eixo +z do grupo), a partir do raio r0 até r1 a L metros */
  function feixe(Q, T, cor, r0, r1, L, y, fino) {
    Q.cil(r1, r0, L, 0, y || 0, L / 2 + 0.2, feixeM(T, cor), { seg: fino ? 18 : 24, aberto: true, rx: PI / 2 });   /* +y vira +z: a ponta larga longe */
  }

  /* ═════════════ [327ª] RELOJOARIA DE VERDADE (trem de engrenagens dentro do pedestal) ═════════════
     Pedido verbatim: "Na caixa de engrenagens para dar corda do farol, dentro do topo. Coloque mais detalhes e realismo. As engrenagens devem
     encostar-se pelos seus dentes e as rotações devem respeitar a proporção de tamanho. Não deve haver derrapagem (em longos períodos de tempo).
     Insira os eixos e todo o mecanismo dentro da caixa. A caixa deve ficar ligada a estrutura do farol (atualmente ela está flutuando)."
     • A caixa virou o PEDESTAL de ferro fundido da lente (como nos faróis do séc. XIX: a relojoaria ficava dentro do pedestal, atrás de uma
       porta de vidro), apoiado no piso da lanterna por uma base e quatro colunas — a lente flutua no mercúrio em cima dele.
     • Trem (módulo 3 mm, dentes trapezoidais recortados na própria peça): tambor do cabo + roda grande 84 → pinhão 12 / roda 72 → pinhão 12 do
       eixo de saída (que gira junto com a lente por um par de engrenagens cônicas 1:1 e o fuso vertical) / roda 48 → pinhão 8 do regulador de
       palhetas (o "voador"). Eixos entre duas placas com colunetas; catraca + lingueta no tambor (dar corda não para a lente).
     • Sem derrapagem: nenhum eixo acumula giro por conta própria — todos os ângulos saem do ângulo da LENTE multiplicado pela razão exata de
       dentes (84/12 · 72/12 = 42 voltas da lente por volta do tambor), com a fase calculada para dente encaixar em vão em cada par. */
  const M327 = 0.003;
  const TREM327 = (() => {
    const m = M327, A = { x: -0.26, y: 0.26 }, dAB = m * (84 + 12) / 2, B = { x: A.x + dAB * Math.cos(0.35), y: A.y + dAB * Math.sin(0.35) };
    const dBC = m * (72 + 12) / 2, dx = -B.x, C = { x: 0, y: B.y + Math.sqrt(Math.max(0, dBC * dBC - dx * dx)) };
    const dCD = m * (48 + 8) / 2, D = { x: C.x + dCD * Math.cos(0.7), y: C.y + dCD * Math.sin(0.7) };
    const ang = (p, q) => Math.atan2(q.y - p.y, q.x - p.x);
    return { A, B, C, D, fCB: ang(C, B), fBA: ang(B, A), fCD: ang(C, D), zF: 0.19, zT: 0.05 };
  })();
  /** fase de Y (zy dentes) engrenada com X (zx dentes, ângulo tx) na direção phi (de X para Y): dente de X em phi ⇔ vão de Y em phi + π */
  const fase327 = (tx, zx, zy, phi) => -(zx / zy) * (tx - phi) + phi + PI - PI / zy;
  /** ângulos de todos os eixos a partir do ângulo da lente (fi) e do giro extra do tambor ao dar corda (w) */
  function angulos327(fi, w) {
    const R = TREM327, tC = fi, tB = fase327(tC, 12, 72, R.fCB), tA = fase327(tB, 12, 84, R.fBA), tD = fase327(tC, 48, 8, R.fCD);
    return { tA, tB, tC, tD, tTambor: tA + (w || 0) };
  }
  /** engrenagem de dentes retos: z dentes, módulo m, espessura e; janelas de alívio (braços) nas rodas grandes; dente 0 em +x */
  function geoEngr327(T, z, m, e, raios) {
    const r = m * z / 2, ra = r + m, rr = r - 1.25 * m, p = TAU / z, sh = new T.Shape();
    for (let k = 0; k < z; k++) {
      const a = k * p, pts = [[rr, a - p * 0.5], [rr, a - p * 0.3], [ra, a - p * 0.14], [ra, a + p * 0.14], [rr, a + p * 0.3]];
      pts.forEach(([rad, an], i) => { const x = Math.cos(an) * rad, y = Math.sin(an) * rad; if (k === 0 && i === 0) sh.moveTo(x, y); else sh.lineTo(x, y); });
    }
    sh.closePath();
    const furo = new T.Path(); furo.absarc(0, 0, Math.max(0.0025, m * 1.1), 0, TAU, true); sh.holes.push(furo);
    if (raios && rr > 0.05) {   /* 4 ou 5 braços: janelas entre o cubo e o aro */
      const n = rr > 0.1 ? 5 : 4, r0 = Math.max(0.012, rr * 0.28), r1 = rr - Math.max(0.008, rr * 0.14), larg = 0.22;
      for (let k = 0; k < n; k++) { const a0 = k / n * TAU + larg, a1 = (k + 1) / n * TAU - larg, h = new T.Path(); h.moveTo(Math.cos(a0) * r0, Math.sin(a0) * r0); h.lineTo(Math.cos(a0) * r1, Math.sin(a0) * r1); h.absarc(0, 0, r1, a0, a1, false); h.lineTo(Math.cos(a1) * r0, Math.sin(a1) * r0); h.absarc(0, 0, r0, a1, a0, true); sh.holes.push(h); }
    }
    const g = new T.ExtrudeGeometry(sh, { depth: e, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -e / 2); return g;
  }
  /** catraca (dentes de serra) */
  function geoCatraca327(T, z, r, e) {
    const sh = new T.Shape(), p = TAU / z, h = r * 0.16;
    for (let k = 0; k < z; k++) { const a = k * p; [[r - h, a], [r, a + p * 0.85], [r - h, a + p]].forEach(([rad, an], i) => { if (k === 0 && i === 0) sh.moveTo(Math.cos(an) * rad, Math.sin(an) * rad); else sh.lineTo(Math.cos(an) * rad, Math.sin(an) * rad); }); }
    const g = new T.ExtrudeGeometry(sh, { depth: e, bevelEnabled: false }); g.translate(0, 0, -e / 2); return g;
  }
  function relojoaria327(P, T, K, o) {
    const { yF, yE, latao, ferro, metal, madeira, vidro } = o, R = TREM327, m = M327, aco = K.metal(0x9ca3af, 0.25), fundido = K.pintado(0x1f2937), lataoV = K.pintado(0xc39a45);   /* latão do movimento: tinta clara (o metal sem reflexo do céu ficava quase preto) */
    const W = 0.84, Dp = 0.56, Ht = yE + 0.9 - yF, y0 = yF;   /* pedestal: largura × profundidade × altura (do piso ao tampo) */
    /* base, colunas, tampo e painéis (ferro fundido); a frente (+z) é uma porta de vidro com moldura de latão */
    P.caixa(W + 0.08, 0.07, Dp + 0.08, 0, y0 + 0.035, 0, fundido);
    P.caixa(W + 0.04, 0.05, Dp + 0.04, 0, y0 + Ht - 0.025, 0, fundido);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { P.cil(0.03, 0.035, Ht - 0.12, sx * (W / 2 - 0.02), y0 + Ht / 2, sz * (Dp / 2 - 0.02), fundido, { seg: 10 }); P.esfera(0.035, sx * (W / 2 - 0.02), y0 + 0.08, sz * (Dp / 2 - 0.02), fundido, { seg: 8 }); });
    P.caixa(0.012, Ht - 0.12, Dp - 0.06, -W / 2 + 0.006, y0 + Ht / 2, 0, fundido); P.caixa(0.012, Ht - 0.12, Dp - 0.06, W / 2 - 0.006, y0 + Ht / 2, 0, fundido);
    P.caixa(W - 0.06, Ht - 0.12, 0.012, 0, y0 + Ht / 2, -Dp / 2 + 0.006, fundido);
    P.caixa(W - 0.08, Ht - 0.16, 0.006, 0, y0 + Ht / 2, Dp / 2 - 0.004, vidro, { semArred: true });
    [(Ht - 0.12) / 2 - 0.01, -(Ht - 0.12) / 2 + 0.01].forEach((dy) => P.caixa(W - 0.06, 0.02, 0.018, 0, y0 + Ht / 2 + dy, Dp / 2 - 0.004, latao));
    /* placas do movimento (latão), colunetas e os pés que as prendem à base */
    const zM = (R.zF + R.zT) / 2, xs = [-0.4, 0.13], ys = [0.12, 0.45];
    P.caixa(xs[1] - xs[0], ys[1] - ys[0], 0.008, (xs[0] + xs[1]) / 2, y0 + (ys[0] + ys[1]) / 2, R.zT, lataoV);   /* placa de trás inteira */
    /* placa da frente vazada (moldura e travessas que seguram os pivôs): deixa ver as rodas pela porta de vidro */
    { const cx = (xs[0] + xs[1]) / 2, cy = y0 + (ys[0] + ys[1]) / 2, lw = xs[1] - xs[0], lh = ys[1] - ys[0], b = 0.018, zp = R.zF + 0.012;
      P.caixa(lw, b, 0.008, cx, y0 + ys[0] + b / 2, zp, lataoV); P.caixa(lw, b, 0.008, cx, y0 + ys[1] - b / 2, zp, lataoV); P.caixa(b, lh, 0.008, xs[0] + b / 2, cy, zp, lataoV); P.caixa(b, lh, 0.008, xs[1] - b / 2, cy, zp, lataoV);
      [R.A, R.B, R.C, R.D].forEach((q) => { const dx = q.x - xs[0], L = Math.hypot(dx, q.y - ys[0]); P.caixa(0.012, L, 0.006, xs[0] + dx / 2, y0 + ys[0] + (q.y - ys[0]) / 2, zp, lataoV, { rz: -Math.atan2(dx, q.y - ys[0]), semArred: true }); P.cil(0.01, 0.01, 0.01, q.x, y0 + q.y, zp, latao, { rx: PI / 2, seg: 10 }); }); }
    [[xs[0] + 0.009, ys[0] + 0.009], [xs[1] - 0.009, ys[0] + 0.009], [xs[0] + 0.009, ys[1] - 0.009], [xs[1] - 0.009, ys[1] - 0.009]].forEach(([x, y]) => P.cil(0.007, 0.007, R.zF + 0.012 - R.zT, x, y0 + y, zM + 0.006, aco, { rx: PI / 2, seg: 8 }));
    [xs[0] + 0.06, xs[1] - 0.05].forEach((x) => P.caixa(0.04, ys[0] - 0.07, R.zF - R.zT + 0.03, x, y0 + 0.07 + (ys[0] - 0.07) / 2, zM, fundido));
    const eixo = (Q, z0, z1, r) => Q.cil(r || 0.004, r || 0.004, z1 - z0, 0, 0, (z0 + z1) / 2, aco, { rx: PI / 2, seg: 8 });
    const roda = (Q, z, zz, e, raios, mt) => Q.add(geoEngr327(T, z, m, e, raios), mt || lataoV, 0, 0, zz);
    /* eixo A: roda grande 84 com a lingueta; o tambor (madeira, cabo enrolado) e a catraca giram à parte ao dar corda */
    P.sub(R.A.x, y0 + R.A.y, 0, { parte: 'engrenagem0' }, (Q) => { eixo(Q, R.zT - 0.01, R.zF + 0.01); roda(Q, 84, 0.175, 0.007, true); Q.esfera(0.0035, 0.07, 0.012, 0.169, aco, { seg: 6 }); Q.caixa(0.03, 0.006, 0.004, 0.058, 0.02, 0.169, aco, { rz: 0.6, semArred: true }); });
    P.sub(R.A.x, y0 + R.A.y, 0, { parte: 'tambor' }, (Q) => { Q.cil(0.05, 0.05, 0.078, 0, 0, 0.099, madeira, { rx: PI / 2, seg: 20 }); for (let k = 0; k < 9; k++) Q.toro(0.052, 0.0028, 0, 0, 0.066 + k * 0.0075, metal, { seg: 20 }); Q.cil(0.058, 0.058, 0.006, 0, 0, 0.062, latao, { rx: PI / 2, seg: 20 }); Q.add(geoCatraca327(T, 24, 0.062, 0.008), aco, 0, 0, 0.162); eixo(Q, R.zF + 0.004, Dp / 2 + 0.03, 0.006); });
    P.sub(R.A.x, y0 + R.A.y, Dp / 2 + 0.03, { parte: 'manivela' }, (Q) => { Q.caixa(0.022, 0.13, 0.012, 0, -0.055, 0.004, latao, { semArred: true }); Q.cil(0.012, 0.012, 0.09, 0, -0.11, 0.05, madeira, { rx: PI / 2, seg: 10 }); Q.cil(0.012, 0.012, 0.02, 0, 0, 0, latao, { rx: PI / 2, seg: 8 }); });
    /* eixo B: pinhão 12 (na roda grande) + roda 72 */
    P.sub(R.B.x, y0 + R.B.y, 0, { parte: 'engrenagem1' }, (Q) => { eixo(Q, R.zT - 0.008, R.zF + 0.008); roda(Q, 12, 0.175, 0.012, false, aco); roda(Q, 72, 0.15, 0.006, true); });
    /* eixo C (saída): pinhão 12 (na roda 72) + roda 48 + cônica atrás da placa de trás */
    const rb = 0.03, nb = 20;
    P.sub(R.C.x, y0 + R.C.y, 0, { parte: 'engrenagem2' }, (Q) => { eixo(Q, rb - 0.006, R.zF + 0.008); roda(Q, 12, 0.15, 0.01, false, aco); roda(Q, 48, 0.125, 0.006, true);
      Q.cil(rb * 0.55, rb, 0.012, 0, 0, rb + 0.006, latao, { rx: -PI / 2, seg: 20 }); for (let k = 0; k < nb; k++) { const a = k / nb * TAU; Q.caixa(0.004, 0.005, 0.012, Math.cos(a) * rb * 0.92, Math.sin(a) * rb * 0.92, rb + 0.004, latao, { rz: a, semArred: true }); } });
    /* eixo D: pinhão 8 (na roda 48) + regulador de palhetas */
    P.sub(R.D.x, y0 + R.D.y, 0, { parte: 'regulador' }, (Q) => { eixo(Q, R.zT - 0.008, R.zF + 0.008, 0.003); roda(Q, 8, 0.125, 0.009, false, aco); Q.caixa(0.11, 0.004, 0.03, 0, 0, 0.085, latao, { semArred: true }); Q.caixa(0.004, 0.035, 0.03, 0.055, 0, 0.085, latao, { semArred: true }); Q.caixa(0.004, 0.035, 0.03, -0.055, 0, 0.085, latao, { semArred: true }); });
    /* fuso vertical: cônica 1:1 (engrena com a do eixo C), sobe pelo centro até a lente, com mancal no tampo */
    const yFu = y0 + R.C.y + rb + 0.006, Lf = yE + 1.1 - yFu;
    P.sub(0, yFu, 0, { parte: 'fuso' }, (Q) => { Q.cil(rb, rb * 0.55, 0.012, 0, 0, 0, latao, { seg: 20 }); for (let k = 0; k < nb; k++) { const a = (k + 0.5) / nb * TAU; Q.caixa(0.005, 0.012, 0.004, Math.cos(a) * rb * 0.92, -0.002, Math.sin(a) * rb * 0.92, latao, { ry: -a, semArred: true }); } Q.cil(0.008, 0.008, Lf, 0, Lf / 2, 0, aco, { seg: 10 }); });
    P.cil(0.022, 0.022, 0.06, 0, y0 + Ht - 0.02, 0, latao, { seg: 12 });   /* mancal do fuso no tampo */
    P.caixa(0.05, 0.012, 0.09, 0, yFu - 0.018, -0.02, fundido);   /* ponte do pivô de baixo do fuso */
    /* cabo do contrapeso: sai do tambor pela esquerda e desce por um tubo-guia até o furo no piso */
    P.cil(0.012, 0.012, 0.09, R.A.x - 0.052, y0 + 0.03, 0.099, ferro, { seg: 8 });
    P.cil(0.0025, 0.0025, R.A.y, R.A.x - 0.052, y0 + R.A.y / 2, 0.099, metal, { seg: 4 });
  }
  /* ═════════════════════════════ 4. RUNTIME (corda, lente, chama, feixes) ═════════════════════════════ */
  const FAROIS = new Map();
  const PERIODO = { fogo: 60, fresnel: 20, led: 12 };   /* s por volta (Fresnel de 4 painéis: lampejo a cada 5 s) */
  const CORDA_S = 300;   /* uma corda dura 5 min no app (nos faróis reais: algumas horas) */
  function prepararRT(g, c, S) {
    const obj = c.obj; if (!obj) return;
    const ant = FAROIS.get(obj.id); if (ant && ant.g !== g) FAROIS.delete(obj.id);   /* a era anterior some com o objeto refeito */
    const P = {}; g.traverse((x) => { const k = x.userData && x.userData.parte; if (k && !P[k]) P[k] = x; if (x.isMesh && x.material && x.material.blending === 2) { x.userData.semColisao = true; x.userData.naoPick = true; x.userData.feixe320 = true; x.castShadow = false; x.receiveShadow = false; } });
    /* folhas das portas não entram na colisão (podem ficar abertas ou fechadas) */
    g.traverse((x) => { if (x.userData && x.userData.odMovel) x.traverse((y) => { if (y.isMesh) y.userData.semColisao = true; }); });
    /* casca para o raio-X do estudo */
    g.traverse((x) => { if (x.isMesh && x.material && MATS.has('par' + S.cor) && (x.material === MATS.get('par' + S.cor) || x.material === MATS.get('par' + S.cor + 'p'))) x.userData.casca320 = true; });
    const G = geom(S, obj), era = obj.farolEra || S.era, colR = G.tiers[0].col;
    const rt = { g, obj, S, era, P, G, t: 0, corda: obj.farolCorda == null ? 1 : +obj.farolCorda, girando: 0,
      pesoY: (f) => lerp(G.y0b + 1.2, G.topo - 1.2, f), feixes: [] };
    g.traverse((x) => { if (x.userData && x.userData.feixe320 && x.material === MATS.get('feixe' + (x.material.color.getHex()))) rt.feixes.push({ m: x, pai: x.parent }); });
    rt.feixes.forEach((f) => f.pai.remove(f.m));   /* fora do grupo enquanto apagados (não contam no enquadramento/caixa do objeto) */
    FAROIS.set(obj.id, rt); g.userData.farol320 = rt;
    tick(rt, 0, null);
    return rt;
  }
  function noite(eng) { if (!eng) return false; try { const h = eng && eng._horaAtualConfigurada ? eng._horaAtualConfigurada() : null; if (h == null || isNaN(h)) return true; return h < 6.6 || h > 17.8; } catch (e) { return true; } }
  function tick(rt, dt, eng) {
    rt.t += dt; const o = rt.obj, P = rt.P, luz = o.farolLuz || 'auto', ligada = luz === 'ligada' || (luz === 'auto' && noite(eng));
    let vel = o.farolParado ? 0 : TAU / (PERIODO[rt.era] || 20);   /* [325ª] apagado pelo E: parado */
    if (rt.era === 'fresnel') {
      /* [327ª] dar corda gira só o tambor e a manivela PARA TRÁS (a catraca solta); a lente e o trem continuam (força mantida) */
      if (rt.girando > 0) { const d = Math.min(dt, rt.girando); rt.girando -= d; rt.corda = Math.min(1, rt.corda + d / 2.5); rt.wCorda = ((rt.wCorda || 0) - d * 9) % TAU; }
      else rt.corda = Math.max(0, rt.corda - dt / CORDA_S);
      if (rt.corda <= 0) vel = 0;
      if (P.peso) { P.peso.position.y = rt.pesoY(rt.corda); if (P.cabo) P.cabo.scale.y = Math.max(0.01, rt.G.topo + 0.006 - P.peso.position.y - 0.35); }   /* [327ª] o cabo sobe até o furo no piso (dali o tubo-guia leva ao tambor) */
    }
    if (rt.era === 'fogo') { if (P.chama) { const f = 0.85 + 0.15 * Math.sin(rt.t * 13) * Math.sin(rt.t * 7.3); P.chama.scale.set(1, f + 0.12 * Math.sin(rt.t * 21), 1); } if (P.espelho) P.espelho.rotation.y += vel * dt; }
    if (P.lente) { P.lente.rotation.y = (P.lente.rotation.y + vel * dt) % (TAU * 42); }   /* [327ª] 42 voltas da lente = 1 volta do tambor: o resto da divisão não cria salto */
    if (rt.era === 'fresnel' && P.lente) {   /* [327ª] todos os eixos derivam do ângulo da lente (razões exatas de dentes): nunca derrapam */
      const a = angulos327(P.lente.rotation.y, rt.wCorda || 0);
      if (P.engrenagem0) P.engrenagem0.rotation.z = a.tA; if (P.tambor) P.tambor.rotation.z = a.tTambor; if (P.manivela) P.manivela.rotation.z = a.tTambor;
      if (P.engrenagem1) P.engrenagem1.rotation.z = a.tB; if (P.engrenagem2) P.engrenagem2.rotation.z = a.tC; if (P.regulador) P.regulador.rotation.z = a.tD;
      if (P.fuso) P.fuso.rotation.y = P.lente.rotation.y;
    }
    if (P.pmma) P.pmma.rotation.y += vel * dt;
    if (P.motor) P.motor.rotation.y += vel * dt;
    if (P.led) P.led.visible = ligada;
    if (P.lampada) P.lampada.visible = ligada;
    rt.feixes.forEach((f) => { const dentro = f.m.parent === f.pai; if (ligada && !dentro) f.pai.add(f.m); else if (!ligada && dentro) f.pai.remove(f.m); });
  }
  (function laco() {
    const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { setTimeout(laco, 600); return; } if (E._farol320) return; E._farol320 = true;
    E.porQuadro.push((dt, view) => { const eng = view && view._engine; FAROIS.forEach((rt, id) => { try { if (rt.estudo320) return; let n = rt.g, ok = false; while (n) { if (n.type === 'Scene') { ok = true; break; } n = n.parent; } if (!ok) { FAROIS.delete(id); return; } tick(rt, Math.min(0.1, dt || 0.016), eng); } catch (e) { /* ignora */ } }); });
  })();
  function darCorda(rt) { if (!rt || rt.era !== 'fresnel') return false; rt.girando = 2.5 * (1 - rt.corda) + 0.3; const ch = { farolCorda: 1 }; Object.assign(rt.obj, ch); try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(rt.obj.id, ch); } catch (e) { /* ignora */ } return true; }
  (function interacao() {
    const I = window.Interacao; if (!I || !I.registrar) { setTimeout(interacao, 600); return; } if (I._farol320) return; I._farol320 = true;
    I.registrar({ id: 'farol320-corda', prioridade: 29, alvo(m) {
      const o = m.obj; if (!o || o.tipo !== 'farol' || m.dist > 2.5) return null; const rt = FAROIS.get(o.id); if (!rt || rt.era !== 'fresnel') return null;
      let n = m.malha, eh = false; while (n) { if (n.userData && (n.userData.parte === 'manivela' || /^engrenagem/.test(n.userData.parte || ''))) { eh = true; break; } n = n.parent; }
      if (!eh) return null;
      return { rotulo: 'dar corda (manivela) — ' + Math.round(rt.corda * 100) + '%', executar: () => darCorda(rt) };
    } });
    /* [325ª] "Não está sendo possível interagir com o farol (fazê-lo funcionar, rodar)." — antes só a manivela (lá em cima, na era da
       relojoaria) respondia. Agora E em qualquer parte do farol (menos as portas, que abrem/fecham) liga ou desliga: acende a luz e põe a
       lente para girar (na relojoaria dá corda junto); E de novo apaga e para. */
    I.registrar({ id: 'farol325-ligar', prioridade: 12, alvo(m) {
      const o = m.obj; if (!o || o.tipo !== 'farol' || m.dist > 60) return null; const rt = FAROIS.get(o.id); if (!rt) return null;
      let n = m.malha; while (n) { const p = n.userData && n.userData.parte; if (p === 'porta' || p === 'porta-galeria' || p === 'manivela') return null; n = n.parent; }
      const ligado = o.farolLuz === 'ligada';
      return { rotulo: ligado ? 'apagar o farol (para de girar)' : 'acender o farol (a lente gira)', executar: () => {
        const ch = ligado ? { farolLuz: 'desligada', farolParado: true } : { farolLuz: 'ligada', farolParado: false };
        Object.assign(o, ch); Object.assign(rt.obj, ch); try { I.gravarObj(o.id, ch); } catch (e) { /* ignora */ }
        if (!ligado) darCorda(rt); try { Utils.toast(ligado ? '🗼 Farol apagado' : '🗼 Farol aceso — a lente gira', { duration: 1800 }); } catch (e) { /* ignora */ }
      } };
    } });
  })();

  /* ═════════════════════════════ 5. REGISTRO ═════════════════════════════ */
  CC.reg('farol', { rotulo: 'Farol (Faros antigo, clássico, moderno, no mar) — portas, escada em caracol, eras da lanterna', icone: '🗼', cat: 'cidade', semEmpilhar: true,
    modelos: Object.fromEntries(Object.entries(ESTILOS).map(([k, S]) => [k, { rotulo: S.rotulo, w: S.w, d: S.d, h: S.h, build: (P, c) => construir(P, c, S), depois: (g, c) => prepararRT(g, c, S) }])),
    painelExtra: (obj) => { const S = ESTILOS[obj.modelo] || ESTILOS.classico, era = obj.farolEra || S.era;
      return '<div class="map-panel-section"><div class="map-panel-section-title">🗼 Farol</div>'
        + '<label class="map-panel-field"><span>Era da lanterna</span><select id="fa-era">' + Object.entries(ERAS).map(([k, t]) => '<option value="' + k + '"' + (k === era ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select></label>'
        + (S.base || S.tiers[0].forma !== 'cone' ? '' : '<label class="map-panel-field"><span>Formato da torre</span><select id="fa-forma"><option value="conico"' + (obj.farolFormato !== 'octogonal' ? ' selected' : '') + '>Cônico</option><option value="octogonal"' + (obj.farolFormato === 'octogonal' ? ' selected' : '') + '>Octogonal</option></select></label>')
        + '<label class="map-panel-field"><span>Luz</span><select id="fa-luz"><option value="auto">Automática (acende à noite)</option><option value="ligada"' + (obj.farolLuz === 'ligada' ? ' selected' : '') + '>Sempre ligada</option><option value="desligada"' + (obj.farolLuz === 'desligada' ? ' selected' : '') + '>Desligada</option></select></label>'
        + (era === 'fresnel' ? '<button type="button" class="btn secondary sm" id="fa-corda">⚙️ Dar corda na relojoaria</button> ' : '')
        + '<div style="font-size:11px;opacity:.75;margin:4px 0">No 3D: E na porta abre/fecha; suba a escada em caracol até a lanterna; E na manivela dá corda (o contrapeso sobe e desce devagar enquanto a lente gira).</div>'
        + '<button type="button" class="btn secondary sm" id="fa-estudo">🔬 Modo estudo do farol</button></div>'; },
    wireExtra: (panel, obj, ctx, salvar) => {
      const q = (s) => panel.querySelector(s);
      if (q('#fa-era')) q('#fa-era').onchange = (e) => salvar({ farolEra: e.target.value });
      if (q('#fa-forma')) q('#fa-forma').onchange = (e) => salvar({ farolFormato: e.target.value });
      if (q('#fa-luz')) q('#fa-luz').onchange = (e) => { obj.farolLuz = e.target.value; const pr = e.target.value === 'desligada'; obj.farolParado = pr; const rt0 = FAROIS.get(obj.id); if (rt0) Object.assign(rt0.obj, { farolLuz: e.target.value, farolParado: pr }); salvar({ farolLuz: e.target.value, farolParado: pr }); };
      if (q('#fa-corda')) q('#fa-corda').onclick = () => darCorda(FAROIS.get(obj.id));
      if (q('#fa-estudo')) q('#fa-estudo').onclick = () => abrirEstudo({ aba: 'historia', modelo: obj.modelo, era: obj.farolEra });
    },
  });

  /* ═════════════════════════════ 6. MODO ESTUDO ═════════════════════════════ */
  const MARCOS = [
    { a: 'c. 280 a.C.', t: 'Faros de Alexandria', d: 'Torre de pedra de ~100 m (estimativas de 103 a 118 m) na ilha de Faros, em três andares — quadrado, octogonal e cilíndrico. No alto, fogueira; relatos posteriores falam de um grande espelho de metal polido para mandar a luz ao mar. Uma das Sete Maravilhas; caiu por terremotos (séc. XIV).', des: 'faros' },
    { a: 'séc. I–XVIII', t: 'Fogo, carvão e velas', d: 'Torres romanas (a Torre de Hércules, na Corunha, do séc. I, ainda funciona) e medievais queimavam lenha, carvão ou velas: luz fraca, fumaça e muito trabalho para os faroleiros.', des: 'fogo' },
    { a: '1759', t: 'Eddystone de Smeaton', d: 'John Smeaton ergue no rochedo de Eddystone uma torre de granito com blocos ENCAIXADOS em rabo-de-andorinha (como peças de quebra-cabeça) e base larga, inspirada no tronco do carvalho; usa cal hidráulica que endurece debaixo d’água.', des: 'smeaton' },
    { a: '1780–1820', t: 'Lâmpada de Argand e refletores', d: 'A lâmpada de Argand (pavio tubular, ar por dentro e por fora) queima limpo e forte; atrás dela, refletores PARABÓLICOS de cobre prateado juntam a luz num feixe (sistema catóptrico).', des: 'argand' },
    { a: '1810', t: 'Bell Rock', d: 'Robert Stevenson constrói no recife de Bell Rock (Escócia), coberto pela maré, a torre de pedra no mar mais antiga ainda em uso.', des: 'smeaton' },
    { a: '1822–1823', t: 'Lente de Fresnel', d: 'Augustin Fresnel divide a lente grossa em anéis de prismas (dióptricos no meio, catadióptricos — reflexão total — em cima e embaixo): a mesma luz com uma fração do vidro. A primeira grande lente acende em Cordouan (França), em 1823.', des: 'fresnel' },
    { a: '1838–1885', t: 'Estacas de rosca e caixões', d: 'Alexander Mitchell crava estacas de ferro com hélices na ponta (Maplin, 1838–41) em bancos de areia; em fundos móveis, CAIXÕES de ferro são afundados e cheios de concreto (Rothersand, 1885).', des: 'estacas' },
    { a: '1858 · c. 1890', t: 'Eletricidade e mercúrio', d: 'South Foreland (Inglaterra) testa a lâmpada de arco elétrico em 1858. Por volta de 1890 as lentes passam a flutuar num banho de MERCÚRIO: toneladas giram rápido com pouco atrito, movidas por relojoaria de contrapeso — o faroleiro dava corda a cada poucas horas.', des: 'mercurio' },
    { a: '1912', t: 'Válvula solar de Dalén', d: 'Gustaf Dalén (Nobel de Física de 1912) cria a válvula solar que acende o gás acetileno à noite e apaga de dia — o começo dos faróis automáticos, sem faroleiro.', des: 'dalen' },
    { a: 'hoje', t: 'LED e energia solar', d: 'Lanternas de LED com lentes de acrílico (PMMA) moldadas, giradas por motor brushless de acionamento direto ou com lampejos eletrônicos; painéis solares e baterias; monitoramento remoto. Muitas lentes de Fresnel foram para museus.', des: 'led' },
  ];
  function desenhoMarco(g, des, s, t) {
    const D = E3().D, pedra = '#d6c9a6';
    const torre = (x, yb, w0, w1, h, cor) => { g.fillStyle = cor || pedra; g.beginPath(); g.moveTo(x - w0 / 2, yb); g.lineTo(x - w1 / 2, yb - h); g.lineTo(x + w1 / 2, yb - h); g.lineTo(x + w0 / 2, yb); g.fill(); };
    const luz = (x, y, r) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,230,150,.95)'); gr.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 2 * PI); g.fill(); };
    const f = {
      faros: () => { torre(0, s * 0.5, s * 0.5, s * 0.45, s * 0.5); torre(0, 0, s * 0.3, s * 0.26, s * 0.3, '#cbbd98'); torre(0, -s * 0.3, s * 0.18, s * 0.16, s * 0.12, '#c4b48d'); luz(0, -s * 0.47, s * 0.12 + Math.sin(t * 9) * 3); D.rot(g, 'quadrado · octogonal · cilíndrico', 0, s * 0.62, { tam: 11 }); },
      fogo: () => { torre(0, s * 0.5, s * 0.34, s * 0.26, s * 0.75, '#a8a29e'); luz(0, -s * 0.3, s * 0.14 + Math.sin(t * 11) * 4); D.rot(g, 'fogueira no topo', 0, s * 0.62, { tam: 11 }); },
      smeaton: () => { for (let r = 0; r < 6; r++) for (let i = -3; i <= 3; i++) { const x = i * s * 0.11 + (r % 2) * s * 0.055, y = s * 0.4 - r * s * 0.12; g.fillStyle = (i + r) % 2 ? '#9ca3af' : '#cbd5e1'; g.beginPath(); g.moveTo(x - s * 0.05, y); g.lineTo(x - s * 0.035, y - s * 0.1); g.lineTo(x + s * 0.035, y - s * 0.1); g.lineTo(x + s * 0.05, y); g.fill(); } D.rot(g, 'blocos de granito encaixados (rabo-de-andorinha)', 0, s * 0.62, { tam: 11 }); },
      argand: () => { g.strokeStyle = '#e5e7eb'; g.lineWidth = 3; g.beginPath(); for (let x = -s * 0.4; x <= s * 0.4; x += 2) { const y = (x * x) / (s * 0.6) - s * 0.2; if (x === -s * 0.4) g.moveTo(y, x); else g.lineTo(y, x); } g.stroke(); luz(-s * 0.2 + s * 0.15, 0, s * 0.08); g.strokeStyle = 'rgba(255,220,120,.6)'; g.lineWidth = 1; for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(-s * 0.05, 0); const yy = k * s * 0.1, xx = (yy * yy) / (s * 0.6) - s * 0.2; g.lineTo(xx, yy); g.lineTo(s * 0.5, yy); g.stroke(); } D.rot(g, 'refletor parabólico: raios paralelos', 0, s * 0.62, { tam: 11 }); },
      fresnel: () => { g.fillStyle = 'rgba(186,230,253,.55)'; for (let k = -4; k <= 4; k++) { const y = k * s * 0.09; g.beginPath(); g.moveTo(0, y - s * 0.045); g.lineTo(s * 0.03 + Math.abs(k) * 2, y - s * 0.045); g.lineTo(s * 0.08 - Math.abs(k) * 6, y + s * 0.045); g.lineTo(0, y + s * 0.045); g.fill(); } luz(-s * 0.35, 0, s * 0.07); g.strokeStyle = 'rgba(255,220,120,.6)'; for (let k = -4; k <= 4; k++) { g.beginPath(); g.moveTo(-s * 0.35, 0); g.lineTo(0, k * s * 0.09); g.lineTo(s * 0.5, k * s * 0.09); g.stroke(); } D.rot(g, 'anéis de prismas no lugar da lente grossa', 0, s * 0.62, { tam: 11 }); },
      estacas: () => { g.fillStyle = '#1e6f8f'; g.fillRect(-s * 0.6, s * 0.05, s * 1.2, s * 0.35); g.fillStyle = '#c2b280'; g.fillRect(-s * 0.6, s * 0.4, s * 1.2, s * 0.1); g.strokeStyle = '#1f2937'; g.lineWidth = 3; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * s * 0.12, -s * 0.1); g.lineTo(i * s * 0.2, s * 0.45); g.stroke(); g.beginPath(); g.ellipse(i * s * 0.2, s * 0.44, 7, 2, 0, 0, 2 * PI); g.stroke(); } g.fillStyle = '#e5e7eb'; g.fillRect(-s * 0.3, -s * 0.3, s * 0.6, s * 0.2); D.rot(g, 'estacas com rosca na areia', 0, s * 0.62, { tam: 11 }); },
      mercurio: () => { g.fillStyle = '#6b7280'; g.fillRect(-s * 0.35, s * 0.05, s * 0.7, s * 0.15); g.fillStyle = '#e5e7eb'; g.fillRect(-s * 0.32, s * 0.07, s * 0.64, s * 0.08); g.save(); g.rotate(Math.sin(t) * 0.02); g.fillStyle = 'rgba(186,230,253,.6)'; g.fillRect(-s * 0.25, -s * 0.45, s * 0.5, s * 0.5); g.restore(); D.rot(g, 'a lente flutua no mercúrio', 0, s * 0.62, { tam: 11 }); },
      dalen: () => { g.fillStyle = '#374151'; g.fillRect(-s * 0.08, -s * 0.2, s * 0.16, s * 0.5); [-1, 1].forEach((k) => { g.fillStyle = k < 0 ? '#111827' : '#d1d5db'; g.fillRect(k * s * 0.05 - 4, -s * 0.15, 8, s * 0.3); }); const dia = Math.sin(t * 0.8) > 0; D.rot(g, dia ? '☀ dia: a haste escura dilata e fecha o gás' : '☾ noite: esfria, abre o gás e acende', 0, s * 0.62, { tam: 11 }); if (!dia) luz(0, -s * 0.3, s * 0.1); },
      led: () => { torre(0, s * 0.5, s * 0.22, s * 0.16, s * 0.75, '#d6d9dc'); g.fillStyle = '#1e3a8a'; g.save(); g.translate(s * 0.25, -s * 0.15); g.rotate(-0.5); g.fillRect(-s * 0.12, -s * 0.06, s * 0.24, s * 0.12); g.restore(); if ((t % 2.5) < 0.6) luz(0, -s * 0.3, s * 0.16); D.rot(g, 'LED + PMMA + solar', 0, s * 0.62, { tam: 11 }); },
    };
    (f[des] || f.fogo)();
  }
  function historia(api) {
    const st = E3().tela2D(api, (g, W, H, t, dt, s) => { const D = E3().D; s.W = W; g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H); const y = H - 60, x0 = 40, p = (W - 80) / (MARCOS.length - 1); g.strokeStyle = '#475569'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y); g.lineTo(W - 40, y); g.stroke(); MARCOS.forEach((m, i) => { const x = x0 + i * p, on = i === s.sel; g.fillStyle = on ? '#facc15' : '#64748b'; g.beginPath(); g.arc(x, y, on ? 8 : 5, 0, 2 * PI); g.fill(); D.rot(g, m.a, x, y + 18, { tam: 10, cor: on ? '#fde68a' : '#94a3b8' }); D.rot(g, m.t, x, y + 32 + (i % 2) * 13, { tam: 9.5, cor: on ? '#f8fafc' : '#64748b' }); }); g.save(); g.translate(W / 2, (y - 30) / 2 + 14); desenhoMarco(g, MARCOS[s.sel].des, Math.min(W, y) * 0.36, t); g.restore(); D.rot(g, MARCOS[s.sel].a + ' — ' + MARCOS[s.sel].t, W / 2, 18, { tam: 15, peso: 'bold', cor: '#fde68a' }); },
      { aoClicar: (x, y, s) => { const i = Math.round((x - 40) / ((s.W - 80) / (MARCOS.length - 1))); if (i >= 0 && i < MARCOS.length) { s.sel = i; mostrar(); } } });
    st.sel = 0; const mostrar = () => { const m = MARCOS[st.sel]; api.texto('<b>' + m.a + ' — ' + m.t + '</b>: ' + m.d, api.voz() ? m.t + '. ' + m.d : null); };
    E3().controles(api, [['botao', '◀', () => { st.sel = Math.max(0, st.sel - 1); mostrar(); }], ['botao', '▶', () => { st.sel = Math.min(MARCOS.length - 1, st.sel + 1); mostrar(); }]]);
    mostrar(); return st;
  }
  /* espelho: raios de uma chama refletidos por um espelho parabólico (ou esférico) — arraste a chama */
  function espelho(api) {
    const st = E3().tela2D(api, (g, W, H, t, dt, s) => desEspelho(g, W, H, t, s), { aoArrastar: (x, y, s) => { s.fx = x; s.fy = y; } });
    st.forma = 'parabola'; st.fx = null; st.refl = 0.6;
    E3().controles(api, [['select', 'Espelho', [['parabola', 'Parabólico'], ['esfera', 'Esférico (calota)']], 'parabola', (v) => { st.forma = v; }], ['select', 'Material', [['0.6', 'Bronze polido (~60 %)'], ['0.9', 'Cobre prateado (~90 %)']], '0.6', (v) => { st.refl = +v; }], ['botao', '⟲ chama no foco', () => { st.fx = null; }]]);
    api.texto('Arraste a chama. No FOCO de um espelho <b>parabólico</b> todos os raios saem paralelos — o feixe vai longe sem se abrir. Fora do foco (ou num espelho esférico) os raios se espalham e a luz cai rápido com a distância. O bronze polido da Antiguidade refletia bem menos que os refletores de cobre prateado do séc. XVIII (catóptricos), e escurecia com a fuligem.');
    return st;
  }
  function desEspelho(g, W, H, t, st) {
    const D = E3().D; g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
    const cx = W * 0.25, cy = H / 2, f = H * 0.22, R = 2 * f, hmax = H * 0.42;
    if (st.fx == null) { st.fx = cx + f; st.fy = cy; }
    const sup = (yy) => st.forma === 'parabola' ? cx + (yy - cy) ** 2 / (4 * f) : cx + R - Math.sqrt(Math.max(0, R * R - (yy - cy) ** 2));
    const nor = (yy) => { if (st.forma === 'parabola') { const dx = 1, dy = -(yy - cy) / (2 * f); const L = Math.hypot(dx, dy); return [-dx / L, -dy / L].map((v) => -v); } const px = sup(yy) - (cx + R), py = yy - cy, L = Math.hypot(px, py); return [-px / L, -py / L]; };
    g.strokeStyle = st.refl > 0.8 ? '#e5e7eb' : '#c89a4a'; g.lineWidth = 5; g.beginPath(); for (let yy = cy - hmax; yy <= cy + hmax; yy += 3) { const x = sup(yy); if (yy === cy - hmax) g.moveTo(x, yy); else g.lineTo(x, yy); } g.stroke();
    g.fillStyle = '#64748b'; g.beginPath(); g.arc(cx + f, cy, 3, 0, 2 * PI); g.fill(); D.rot(g, 'F (foco)', cx + f, cy + 14, { tam: 10, cor: '#94a3b8' });
    const n = 15; let soma = 0;
    for (let k = 0; k < n; k++) { const yy = cy - hmax * 0.95 + k * (2 * hmax * 0.95) / (n - 1), px = sup(yy); let dx = px - st.fx, dy = yy - st.fy; const L = Math.hypot(dx, dy); dx /= L; dy /= L; const [nx, ny] = nor(yy), dot = dx * nx + dy * ny, rx = dx - 2 * dot * nx, ry = dy - 2 * dot * ny; if (rx <= 0.05) continue; soma += Math.abs(ry / rx);
      g.strokeStyle = 'rgba(255,214,120,.55)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(st.fx, st.fy); g.lineTo(px, yy); g.stroke(); g.strokeStyle = 'rgba(255,214,120,' + (0.9 * st.refl).toFixed(2) + ')'; g.beginPath(); g.moveTo(px, yy); g.lineTo(px + rx * W, yy + ry * W); g.stroke(); }
    const gr = g.createRadialGradient(st.fx, st.fy, 0, st.fx, st.fy, 18); gr.addColorStop(0, '#fff7c2'); gr.addColorStop(1, 'rgba(255,140,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(st.fx, st.fy, 18 + Math.sin(t * 12) * 2, 0, 2 * PI); g.fill();
    const abert = Math.atan(soma / n) * 180 / PI;
    D.rot(g, 'abertura média do feixe ≈ ' + abert.toFixed(1).replace('.', ',') + '° · luz refletida ' + Math.round(st.refl * 100) + ' %', W * 0.68, 26, { tam: 13, peso: 'bold', cor: abert < 2 ? '#86efac' : '#fca5a5' });
    D.rot(g, abert < 2 ? 'raios paralelos: o feixe chega longe' : 'raios abertos: a luz se espalha', W * 0.68, 46, { tam: 12, cor: '#cbd5e1' });
  }
  /* Fresnel: traçado de raios de verdade (lei de Snell, n = 1,52) por uma lente plano-convexa e pela de Fresnel com os prismas calculados para o foco */
  function fresnel(api) {
    const st = E3().tela2D(api, (g, W, H, t, dt, s) => desFresnel(g, W, H, s), { aoArrastar: (x, y, s) => { s.dx = (x - s.lx) / s.esc; s.dy = (y - s.ly) / s.esc; } });
    st.tipo = 'fresnel'; st.dx = 0; st.dy = 0; st.zonas = 9;
    E3().controles(api, [['select', 'Lente', [['fresnel', 'Fresnel (anéis de prismas)'], ['convexa', 'Plano-convexa (grossa)']], 'fresnel', (v) => { st.tipo = v; }], ['range', 'Anéis', 4, 16, 1, 9, (v) => { st.zonas = v; }], ['botao', '⟲ lâmpada no foco', () => { st.dx = 0; st.dy = 0; }], ['span', '<span style="opacity:.75">Arraste a lâmpada.</span>']]);
    api.texto('Cada raio é calculado com a <b>lei de Snell</b> (n₁ sen θ₁ = n₂ sen θ₂, vidro n = 1,52) na face plana e na face de saída. Na lente de Fresnel, o ângulo de cada prisma é calculado para que o raio vindo do foco saia horizontal — o mesmo desvio da lente grossa com uma fração do vidro (veja a área de vidro comparada). Faróis grandes ainda têm anéis CATADIÓPTRICOS em cima e embaixo (reflexão total dentro do prisma). Ordens: 1ª (distância focal 920 mm), 2ª (700), 3ª (500), 4ª (250), 5ª (187,5), 6ª (150 mm).');
    return st;
  }
  function refr(dx, dy, nx, ny, n1, n2) { let c = -(dx * nx + dy * ny); if (c < 0) { nx = -nx; ny = -ny; c = -c; } const r = n1 / n2, k = 1 - r * r * (1 - c * c); if (k < 0) return null; const s = r * c - Math.sqrt(k); return [r * dx + s * nx, r * dy + s * ny]; }
  function desFresnel(g, W, H, st) {
    const D = E3().D; g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
    const esc = H / 3.4, n = 1.52, fL = 1.0, hL = 1.3, x0 = W * 0.42, cy = H / 2; st.esc = esc; st.lx = x0 - fL * esc; st.ly = cy;
    const lx = st.lx + st.dx * esc, ly = st.ly + st.dy * esc;
    /* lente: face plana em x0 (lado da lâmpada); a de saída depende do tipo */
    const Z = st.zonas, dz = hL / Z, base = 0.05;
    /* normal da face de saída no ângulo φ (acima da horizontal): o raio de dentro (ângulo b) sai horizontal quando n·sen(φ − b) = sen φ */
    const angSaida = (h) => { const a = Math.atan2(Math.abs(h), fL), b = Math.asin(Math.sin(a) / n); let lo = b, hi = PI / 2 - 1e-4; for (let i = 0; i < 50; i++) { const fi = (lo + hi) / 2, f = n * Math.sin(fi - b) - Math.sin(fi); if (f > 0) hi = fi; else lo = fi; } return (lo + hi) / 2; };
    /* convexa: espessura no centro grande; aproxima a superfície por uma curva com a mesma inclinação local */
    const tCon = (h) => { let e = base; const N = 60; for (let i = 0; i < N; i++) { const hh = Math.abs(h) + (hL - Math.abs(h)) * i / N; e += Math.tan(angSaida(hh)) * (hL - Math.abs(h)) / N; } return e; };
    const perfilX = (h) => { if (st.tipo === 'convexa') return x0 + tCon(h) * esc; const zi = Math.min(Z - 1, Math.floor(Math.abs(h) / dz)), h0 = zi * dz, gm = angSaida(zi * dz + dz / 2); return x0 + (base + Math.tan(gm) * (dz - (Math.abs(h) - h0))) * esc; };
    g.fillStyle = 'rgba(186,230,253,.45)'; g.beginPath(); g.moveTo(x0, cy - hL * esc); for (let h = -hL; h <= hL + 1e-9; h += hL / 300) g.lineTo(perfilX(h), cy + h * esc); g.lineTo(x0, cy + hL * esc); g.closePath(); g.fill(); g.strokeStyle = '#7dd3fc'; g.lineWidth = 1; g.stroke();
    if (st.tipo === 'fresnel') { g.strokeStyle = 'rgba(148,163,184,.35)'; g.setLineDash([3, 3]); g.beginPath(); for (let h = -hL; h <= hL; h += hL / 100) { const x = x0 + tCon(h) * esc; if (h === -hL) g.moveTo(x, cy + h * esc); else g.lineTo(x, cy + h * esc); } g.stroke(); g.setLineDash([]); }
    /* raios */
    const N = 25; let desvio = 0, cont = 0;
    for (let k = 0; k < N; k++) {
      const h = -hL * 0.97 + k * 2 * hL * 0.97 / (N - 1), py = cy + h * esc; let dx = x0 - lx, dy = py - ly; const L = Math.hypot(dx, dy); dx /= L; dy /= L; if (dx <= 0) continue;
      const r1 = refr(dx, dy, -1, 0, 1, n); if (!r1) continue;
      /* sai pela face de saída: acha o ponto do perfil e a normal (pela inclinação local) */
      let x = x0, y = py, hit = null; for (let s2 = 0; s2 < 400; s2++) { x += r1[0] * 2; y += r1[1] * 2; const hh = (y - cy) / esc; if (Math.abs(hh) > hL) break; if (x >= perfilX(hh)) { hit = [x, y, hh]; break; } }
      g.strokeStyle = 'rgba(255,214,120,.7)'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(lx, ly); g.lineTo(x0, py); g.lineTo(hit ? hit[0] : x, hit ? hit[1] : y); g.stroke();
      if (!hit) continue; const e = 1e-3, x1 = perfilX(hit[2] - e), x2 = perfilX(hit[2] + e), tx = (x2 - x1), ty = 2 * e * esc, Lt = Math.hypot(tx, ty), nx = ty / Lt, ny = -tx / Lt;
      const r2 = refr(r1[0], r1[1], nx, ny, n, 1); if (!r2) { g.fillStyle = '#f43f5e'; g.fillRect(hit[0] - 2, hit[1] - 2, 4, 4); continue; }
      g.beginPath(); g.moveTo(hit[0], hit[1]); g.lineTo(hit[0] + r2[0] * W, hit[1] + r2[1] * W); g.stroke(); desvio += Math.abs(Math.atan2(r2[1], r2[0])); cont++;
    }
    const gr = g.createRadialGradient(lx, ly, 0, lx, ly, 16); gr.addColorStop(0, '#fff7c2'); gr.addColorStop(1, 'rgba(255,170,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(lx, ly, 16, 0, 2 * PI); g.fill();
    const area = (() => { let a = 0; for (let h = -hL; h <= hL; h += hL / 200) a += (perfilX(h) - x0) / esc * hL / 100; return a; })();
    D.rot(g, (st.tipo === 'fresnel' ? 'Fresnel' : 'Plano-convexa') + ' · vidro (área do corte) ≈ ' + area.toFixed(2).replace('.', ',') + ' · abertura média dos raios ≈ ' + (cont ? (desvio / cont * 180 / PI).toFixed(1).replace('.', ',') : '—') + '°', W / 2, 22, { tam: 13, peso: 'bold', cor: '#fde68a' });
    D.rot(g, 'tracejado: o perfil da lente grossa equivalente', W / 2, 42, { tam: 11, cor: '#94a3b8' });
  }
  /* relojoaria + mercúrio */
  function relojoaria(api) {
    const st = E3().tela2D(api, (g, W, H, t, dt, s) => desRelogio(g, W, H, t, dt, s));
    st.m = 150; st.h = 12; st.Pw = 4; st.M = 3000; st.corda = 1; st.t0 = 0;
    E3().controles(api, [['range', 'Contrapeso', 50, 400, 10, 150, (v) => { st.m = v; }, (v) => v + ' kg'], ['range', 'Queda', 4, 30, 1, 12, (v) => { st.h = v; }, (v) => v + ' m'], ['range', 'Potência gasta (atrito)', 1, 20, 0.5, 4, (v) => { st.Pw = v; }, (v) => String(v).replace('.', ',') + ' W'], ['range', 'Massa da lente', 500, 6000, 100, 3000, (v) => { st.M = v; }, (v) => v + ' kg'], ['botao', '⚙️ Dar corda', () => { st.corda = 1; }]]);
    api.texto('<b>Relojoaria de contrapeso</b>: o peso desce dentro da torre (no tubo central) e desenrola o cabo de um tambor; um trem de engrenagens reduz a rotação e um regulador centrífugo de palhetas mantém a velocidade. Energia guardada: E = m·g·h. Dividida pela potência perdida no atrito dá quanto tempo a lente gira — por isso o faroleiro <b>dava corda</b> a cada poucas horas. <b>Banho de mercúrio</b> (ρ = 13 546 kg/m³): a lente flutua deslocando M/ρ de mercúrio, quase sem atrito — e por isso um peso pequeno gira toneladas. Hoje muito mercúrio foi retirado (é tóxico).');
    return st;
  }
  function desRelogio(g, W, H, t, dt, st) {
    const D = E3().D; g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
    const E = st.m * 9.81 * st.h, aut = E / st.Pw; st.corda = Math.max(0, st.corda - dt / Math.max(10, aut / 60));
    const gira = st.corda > 0 ? 1 : 0; st.ang = (st.ang || 0) + dt * 0.6 * gira;
    /* torre em corte com o peso */
    const tx = W * 0.12, ty0 = 30, ty1 = H - 30; g.fillStyle = '#1e293b'; g.fillRect(tx - 30, ty0, 60, ty1 - ty0); g.fillStyle = '#334155'; g.fillRect(tx - 6, ty0, 12, ty1 - ty0);
    const py = lerp(ty1 - 40, ty0 + 40, st.corda); g.strokeStyle = '#94a3b8'; g.beginPath(); g.moveTo(tx + 14, ty0 + 10); g.lineTo(tx + 14, py); g.stroke(); g.fillStyle = '#71717a'; g.fillRect(tx + 6, py, 16, 34); D.rot(g, st.m + ' kg', tx + 14, py + 46, { tam: 10.5 });
    /* engrenagens */
    const eng = (x, y, r, n, a, cor) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = cor; g.beginPath(); for (let i = 0; i < n * 2; i++) { const rr = i % 2 ? r : r + 6, aa = i / (n * 2) * 2 * PI; g.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr); } g.closePath(); g.fill(); g.fillStyle = '#0b1220'; g.beginPath(); g.arc(0, 0, 5, 0, 2 * PI); g.fill(); g.restore(); };
    const gx = W * 0.32, gy = H * 0.42; eng(gx, gy, 46, 30, st.ang, '#b08d57'); eng(gx + 64, gy - 22, 14, 10, -st.ang * 3.4, '#d4b483'); eng(gx + 64, gy - 22, 34, 24, -st.ang * 3.4, 'rgba(176,141,87,.85)'); eng(gx + 112, gy + 12, 12, 8, st.ang * 10, '#d4b483');
    g.save(); g.translate(gx + 150, gy - 40); g.rotate(st.ang * 30); g.fillStyle = '#94a3b8'; g.fillRect(-30, -3, 60, 6); g.fillRect(-3, -18, 6, 36); g.restore(); D.rot(g, 'regulador de palhetas', gx + 150, gy - 70, { tam: 10.5, cor: '#94a3b8' });
    D.rot(g, 'tambor → trem de engrenagens → lente', gx + 50, gy + 70, { tam: 11, cor: '#cbd5e1' });
    /* banho de mercúrio */
    const mx = W * 0.72, my = H * 0.6, V = st.M / 13546, A = PI * (0.9 * 0.9 - 0.6 * 0.6), prof = V / A;
    g.fillStyle = '#475569'; g.fillRect(mx - 120, my, 240, 60); g.fillStyle = '#e5e7eb'; g.fillRect(mx - 110, my + 8, 220, 44);
    g.fillStyle = '#64748b'; g.fillRect(mx - 90, my + 8 - 4, 180, Math.min(40, 14 + prof * 120)); D.rot(g, 'flutuador', mx, my + 18, { tam: 10.5, cor: '#0f172a' });
    g.save(); g.translate(mx, my - 70); g.rotate(st.ang * 0.4); g.fillStyle = 'rgba(186,230,253,.5)'; g.fillRect(-60, -60, 120, 120); g.restore(); D.rot(g, 'lente vista de cima (' + st.M + ' kg)', mx, my - 150, { tam: 11.5, cor: '#bae6fd' });
    D.rot(g, 'mercúrio deslocado: ' + V.toFixed(3).replace('.', ',') + ' m³ (≈ ' + Math.round(V * 1000) + ' L) · o flutuador afunda ~' + Math.round(prof * 100) + ' cm', mx, my + 80, { tam: 11.5, cor: '#e2e8f0' });
    D.rot(g, 'E = m·g·h = ' + Math.round(E).toLocaleString('pt-BR') + ' J · a ' + String(st.Pw).replace('.', ',') + ' W → corda para ' + (aut / 3600).toFixed(1).replace('.', ',') + ' h', W / 2, 22, { tam: 13.5, peso: 'bold', cor: '#fde68a' });
    D.rot(g, st.corda > 0 ? 'corda: ' + Math.round(st.corda * 100) + ' % (no estudo, 1 h = 1 min)' : 'sem corda: a lente parou — dê corda!', W / 2, 42, { tam: 12, cor: st.corda > 0 ? '#86efac' : '#fca5a5' });
  }
  /* energia solar */
  function solar(api) {
    const st = E3().tela2D(api, (g, W, H, t, dt, s) => desSolar(g, W, H, s));
    st.led = 15; st.noite = 12; st.ciclo = 0.3; st.painel = 80; st.hsp = 4.5; st.bat = 1200; st.nublado = 3;
    E3().controles(api, [['range', 'LED', 5, 60, 1, 15, (v) => { st.led = v; }, (v) => v + ' W'], ['range', 'Ciclo (luz/período)', 0.1, 1, 0.05, 0.3, (v) => { st.ciclo = v; }, (v) => Math.round(v * 100) + ' %'], ['range', 'Painéis', 20, 300, 10, 80, (v) => { st.painel = v; }, (v) => v + ' Wp'], ['range', 'Sol pleno', 1, 7, 0.5, 4.5, (v) => { st.hsp = v; }, (v) => String(v).replace('.', ',') + ' h/dia'], ['range', 'Bateria', 200, 4000, 100, 1200, (v) => { st.bat = v; }, (v) => v + ' Wh'], ['range', 'Dias nublados', 0, 7, 1, 3, (v) => { st.nublado = v; }]]);
    api.texto('Balanço de energia de um farol solar: à noite o LED gasta potência × horas × <b>ciclo</b> (a fração do tempo em que está aceso — um lampejo de 0,5 s a cada 5 s é 10 %). De dia, os painéis geram ≈ Wp × horas de sol pleno × 0,75 (perdas). A bateria cobre os dias nublados (aqui eles geram 15 %). O gráfico simula 14 dias; se a carga chega a zero, a luz apaga. Lanternas LED gastam uma fração das lâmpadas antigas e duram dezenas de milhares de horas.');
    return st;
  }
  function desSolar(g, W, H, st) {
    const D = E3().D; g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
    const cons = st.led * st.noite * st.ciclo, ger = st.painel * st.hsp * 0.75, dias = 14, x0 = 60, y0 = 70, w = W - 100, h = H - 140;
    let soc = st.bat, apagou = 0; const pts = [];
    for (let d = 0; d < dias; d++) { const nub = d >= 4 && d < 4 + st.nublado; soc = Math.min(st.bat, soc + ger * (nub ? 0.15 : 1)); pts.push([d + 0.5, soc]); soc -= cons; if (soc < 0) { apagou++; soc = 0; } pts.push([d + 1, soc]); }
    g.strokeStyle = '#334155'; g.strokeRect(x0, y0, w, h);
    for (let d = 0; d < dias; d++) { const nub = d >= 4 && d < 4 + st.nublado; g.fillStyle = nub ? 'rgba(100,116,139,.25)' : 'rgba(250,204,21,.08)'; g.fillRect(x0 + d * w / dias, y0, w / dias / 2, h); g.fillStyle = 'rgba(30,58,138,.25)'; g.fillRect(x0 + (d + 0.5) * w / dias, y0, w / dias / 2, h); D.rot(g, String(d + 1), x0 + (d + 0.5) * w / dias, y0 + h + 12, { tam: 10, cor: '#94a3b8' }); }
    g.strokeStyle = '#4ade80'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x0, y0 + h - st.bat / st.bat * h); pts.forEach(([d, s]) => g.lineTo(x0 + d * w / dias, y0 + h - s / st.bat * h)); g.stroke();
    D.rot(g, 'consumo ' + Math.round(cons) + ' Wh/noite · geração ' + Math.round(ger) + ' Wh/dia de sol · autonomia da bateria ' + (st.bat / Math.max(1, cons)).toFixed(1).replace('.', ',') + ' noites', W / 2, 24, { tam: 13, peso: 'bold', cor: '#fde68a' });
    D.rot(g, apagou ? '⚠ a luz apagou em ' + apagou + ' noite(s): aumente os painéis ou a bateria' : '✔ a carga nunca zera nos 14 dias', W / 2, 46, { tam: 12.5, cor: apagou ? '#fca5a5' : '#86efac' });
    D.rot(g, 'carga da bateria (verde) · dia (amarelo) · noite (azul) · nublado (cinza)', W / 2, H - 20, { tam: 11, cor: '#94a3b8' });
  }
  /* fundações */
  const FUND = {
    rocha: ['Rocha (Smeaton, 1759)', 'Blocos de granito encaixados em rabo-de-andorinha uns nos outros e na própria rocha, presos com cavilhas de mármore e cal hidráulica; a base larga e pesada (perfil de tronco de árvore) resiste às ondas pelo peso — a onda não consegue arrancar um bloco sem arrancar os vizinhos.'],
    estacas: ['Estacas de rosca (Mitchell, 1838)', 'Estacas de ferro com uma hélice larga na ponta são giradas para dentro da areia, como parafusos (em vez de cravadas a pancadas); as ondas passam entre as estacas finas, então a força sobre a estrutura é pequena. Boas para bancos de areia e lama.'],
    caixao: ['Caixão afundado (Rothersand, 1885)', 'Um cilindro de ferro é rebocado, posicionado e afundado; escava-se por dentro (ar comprimido) até descer no fundo firme, e ele é cheio de concreto e pedra: vira uma ilha artificial que aguenta ondas, gelo e correnteza.'],
    moderno: ['Base de gravidade / monoestaca (hoje)', 'Bases de concreto pré-moldadas, afundadas e lastreadas, ou uma estaca de aço de grande diâmetro cravada no leito (como nas eólicas no mar); a torre pode ser de aço ou fibra, leve e com lanterna solar.'],
  };
  function fundacoes(api) {
    const st = E3().tela2D(api, (g, W, H, t, dt, s) => desFund(g, W, H, t, s));
    st.tipo = 'rocha'; st.onda = 3;
    const mostrar = () => { const f = FUND[st.tipo]; api.texto('<b>' + f[0] + '</b> — ' + f[1], api.voz() ? f[0] + '. ' + f[1] : null); };
    E3().controles(api, [['select', 'Fundação', Object.entries(FUND).map(([k, v]) => [k, v[0]]), 'rocha', (v) => { st.tipo = v; mostrar(); }], ['range', 'Altura da onda', 1, 10, 0.5, 3, (v) => { st.onda = v; }, (v) => String(v).replace('.', ',') + ' m']]);
    mostrar(); return st;
  }
  function desFund(g, W, H, t, st) {
    const D = E3().D; g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
    const esc = H / 30, mar = H * 0.45, fundo = H * 0.78, cx = W / 2, A = st.onda * esc / 2;
    g.fillStyle = '#6b5b3e'; g.fillRect(0, fundo, W, H - fundo); g.fillStyle = '#c2b280'; g.fillRect(0, fundo, W, 8);
    g.fillStyle = 'rgba(30,111,143,.6)'; g.beginPath(); g.moveTo(0, fundo); for (let x = 0; x <= W; x += 6) g.lineTo(x, mar + Math.sin(x / 40 - t * 2) * A); g.lineTo(W, fundo); g.fill();
    const T = st.tipo;
    if (T === 'rocha') { g.fillStyle = '#57534e'; g.beginPath(); g.moveTo(cx - 160, fundo); g.quadraticCurveTo(cx - 40, fundo - 140, cx + 120, fundo); g.fill(); for (let r = 0; r < 12; r++) { const yb = fundo - 70 - r * 16, wv = 90 - r * 3.5 - (r < 4 ? (4 - r) * 8 : 0); for (let i = -2; i <= 2; i++) { g.fillStyle = (i + r) % 2 ? '#a8a29e' : '#d6d3d1'; const x = cx + i * wv / 2.5; g.beginPath(); g.moveTo(x - wv / 6, yb); g.lineTo(x - wv / 8, yb - 15); g.lineTo(x + wv / 8, yb - 15); g.lineTo(x + wv / 6, yb); g.fill(); } } }
    if (T === 'estacas') { g.strokeStyle = '#1f2937'; g.lineWidth = 4; [-90, -30, 30, 90].forEach((dx) => { g.beginPath(); g.moveTo(cx + dx * 0.7, mar - 80); g.lineTo(cx + dx, fundo + 50); g.stroke(); g.save(); g.translate(cx + dx, fundo + 46); g.rotate(t * 2); g.strokeStyle = '#374151'; g.beginPath(); g.ellipse(0, 0, 22, 5, 0, 0, 2 * PI); g.stroke(); g.restore(); }); g.fillStyle = '#e5e7eb'; g.fillRect(cx - 80, mar - 120, 160, 40); g.fillStyle = '#b91c1c'; g.fillRect(cx - 14, mar - 150, 28, 30); }
    if (T === 'caixao') { g.fillStyle = '#6b7280'; g.fillRect(cx - 70, fundo + 40 - 200, 140, 200); g.fillStyle = '#9ca3af'; for (let i = 0; i < 18; i++) g.fillRect(cx - 64 + (i * 37) % 128, fundo - 150 + (i * 53) % 180, 6, 6); g.fillStyle = '#7f1d1d'; g.fillRect(cx - 24, fundo - 160 - 140, 48, 140); D.rot(g, 'concreto + pedra', cx, fundo - 40, { tam: 11, cor: '#0f172a' }); }
    if (T === 'moderno') { g.fillStyle = '#9ca3af'; g.fillRect(cx - 12, mar - 140, 24, fundo - mar + 220); g.fillStyle = '#4b5563'; g.fillRect(cx - 50, fundo - 20, 100, 20); g.fillStyle = '#dc2626'; g.fillRect(cx - 16, mar - 160, 32, 20); }
    const F = 0.5 * 1025 * 9.81 * st.onda * st.onda / 8 * (T === 'estacas' ? 0.15 : 1);
    g.fillStyle = '#f43f5e'; const fl = Math.min(200, F / 300); g.fillRect(cx - 200 - fl, mar - 6, fl, 4); g.beginPath(); g.moveTo(cx - 200, mar - 12); g.lineTo(cx - 190, mar - 4); g.lineTo(cx - 200, mar + 4); g.fill();
    D.rot(g, 'energia da onda por m² ≈ ' + Math.round(1025 * 9.81 * st.onda * st.onda / 8).toLocaleString('pt-BR') + ' J/m² (E = ρgH²/8)' + (T === 'estacas' ? ' — entre as estacas, pouco dela empurra a estrutura' : ''), W / 2, 22, { tam: 12.5, peso: 'bold', cor: '#fde68a' });
  }
  async function farol3D(api, o) {
    const modelo = o.modelo || 'classico', era = o.era || ESTILOS[modelo].era;
    const nomes = { porta: 'Porta', 'porta-galeria': 'Porta da galeria', lente: 'Lente de Fresnel', manivela: 'Manivela (dar corda)', peso: 'Contrapeso', espelho: 'Espelho de bronze', chama: 'Fogo', pmma: 'Lente de PMMA (LED)', motor: 'Motor brushless', solar: 'Painel solar', engrenagem0: 'Roda grande (84 dentes)', tambor: 'Tambor do cabo e catraca', engrenagem1: 'Roda intermediária (12/72)', engrenagem2: 'Eixo de saída (12/48 + cônica)', regulador: 'Regulador de palhetas', fuso: 'Fuso vertical da lente' };
    const textos = { lente: 'Anéis de prismas de vidro: os do meio desviam a luz (dióptricos); os de cima e de baixo a refletem por dentro (catadióptricos). Gira flutuando no mercúrio.', manivela: 'O faroleiro girava a manivela para enrolar o cabo e subir o contrapeso.', peso: 'Ao descer pelo tubo central, o peso move a relojoaria, que gira a lente.', espelho: 'Espelho côncavo de metal polido atrás do fogo: junta a luz numa direção.', pmma: 'Acrílico moldado com o perfil de Fresnel: leve, barato e não amarela com o UV.', motor: 'Motor sem escovas de acionamento direto: gira a lente sem engrenagens e quase sem manutenção.', solar: 'Painéis fotovoltaicos carregam as baterias de dia.' };
    const st = await E3().cena3D(api, { tipo: 'farol', modelo, campos: { farolEra: era, farolLuz: 'ligada', farolFormato: o.formato || 'conico' }, nomes, textos, hora: o.hora != null ? o.hora : 19.5, afastar: 0.9,
      aoMontar: (s) => { const rt = FAROIS.get(s.obj.id); if (rt) { rt.estudo320 = true; s.rt = rt; } },
      porQuadro: (dt, E, raiz, s) => { if (s.rt) tick(s.rt, dt || 0.016, E); } });
    api.limpezas.push(() => { FAROIS.forEach((r, id) => { if (r.estudo320) FAROIS.delete(id); }); });
    E3().controles(api, [['select', 'Estilo', Object.keys(ESTILOS).map((k) => [k, ESTILOS[k].rotulo.split(' (')[0].split(' —')[0]]), modelo, (v) => { api.limpar(); farol3D(api, Object.assign({}, o, { modelo: v, era: ESTILOS[v].era })); }], ['select', 'Era', Object.entries(ERAS).map(([k, t]) => [k, t.split(' (')[0]]), era, (v) => { api.limpar(); farol3D(api, Object.assign({}, o, { era: v })); }], ['select', 'Formato', [['conico', 'Cônico'], ['octogonal', 'Octogonal']], o.formato || 'conico', (v) => { api.limpar(); farol3D(api, Object.assign({}, o, { formato: v })); }], ['botao', '⚙️ Dar corda', () => darCorda(st.rt)], ['botao', '🔦 Lanterna de perto', () => { const g = st.rt && st.rt.G; if (g) { st.alvoTo = new st.T.Vector3(0, g.topo + 1.6, 0); st.dTo = st.rt.S.lant.r * 3.2; } }]]);
    E3().controles3D(api, st, { raioX: true });
    api.texto('O mesmo modelo do cenário. Use <b>raio-X</b> para ver a escada em caracol, a coluna central e o contrapeso por dentro da parede; "Lanterna de perto" aproxima o equipamento da era. A luz está ligada (fim de tarde).');
    return st;
  }
  let JE = null;
  function abrirEstudo(opc) {
    const o = opc || {}; if (JE && JE.vivo) JE.fechar();
    JE = E3().janela({ titulo: '🔬 Farol — modo estudo', voz: !!o.voz, aba: o.aba || 'historia',
      abas: [{ id: 'historia', rotulo: '📜 História e eras' }, { id: 'espelho', rotulo: '🪞 Espelho (fogo)' }, { id: 'fresnel', rotulo: '🔍 Lente de Fresnel' }, { id: 'relojoaria', rotulo: '⚙️ Relojoaria e mercúrio' }, { id: 'solar', rotulo: '☀️ LED e energia solar' }, { id: 'fundacoes', rotulo: '🌊 Fundações no mar' }, { id: '3d', rotulo: '🗼 Farol em 3D' }],
      aoTrocar: (id, api) => { const f = { historia, espelho, fresnel, relojoaria, solar, fundacoes }[id]; if (f) { api._st = f(api); return; } if (id === '3d') farol3D(api, o).then((s) => { api._st = s; }); } });
    return JE;
  }
  function docs() {
    const D = window.ObjDocsDados && window.ObjDocsDados.D; if (!D) return false;
    if (!D.farol) D.farol = { r: 'Farol em cinco estilos (Faros de Alexandria, clássico de alvenaria, moderno de concreto, no mar sobre estacas de rosca e sobre caixão), torre cônica ou octogonal e três eras de lanterna (fogo + espelho de bronze; Fresnel + mercúrio + relojoaria; LED + PMMA + brushless + solar). Interior andável: porta, escada em caracol, alçapões, lanterna e galeria.', u: 'E na porta abre/fecha; suba a escada até a lanterna; E na manivela dá corda (era Fresnel). Painel: era, formato, luz (automática acende à noite) e o modo estudo.', m: 'Faros: ~100 m (103–118 m nas estimativas), três andares. Clássico: 30 m, parede de 75 cm na base, degraus de 19 cm. Moderno: 18 m. No mar: lâmina d’água de 8 m. Lente de 1ª ordem: distância focal de 920 mm; período de 20 s com 4 painéis = lampejo a cada 5 s.', fontes: ['Wikipedia — Lighthouse of Alexandria: https://en.wikipedia.org/wiki/Lighthouse_of_Alexandria', 'USLHS — Lens rotation: https://uslhs.org/resources/lighthouse-technology/lens-rotation', 'Wikipedia — Cordouan Lighthouse: https://en.wikipedia.org/wiki/Cordouan_Lighthouse', 'Phare de Cordouan — first lens: https://cordouan.culture.gouv.fr/en/cordouans-first-lens', 'MyLearning — Smeaton and the Eddystone Lighthouse: https://www.mylearning.org/stories/john-smeaton/the-eddystone-lighthouse', 'Eureka — Solar and battery power for lighthouse lanterns: https://www.eurekamagazine.co.uk/', 'Sealite — LED marine lanterns manuals: https://www.sealite.com/'] };
    window.ObjDocsEstudos = window.ObjDocsEstudos || {};
    window.ObjDocsEstudos.farol = [{ rotulo: '📜 História e eras', abrir: () => abrirEstudo({ aba: 'historia' }) }, { rotulo: '🪞 Espelho de bronze (fogo)', abrir: () => abrirEstudo({ aba: 'espelho' }) }, { rotulo: '🔍 Lente de Fresnel (raios)', abrir: () => abrirEstudo({ aba: 'fresnel' }) }, { rotulo: '⚙️ Relojoaria e banho de mercúrio', abrir: () => abrirEstudo({ aba: 'relojoaria' }) }, { rotulo: '☀️ LED e energia solar', abrir: () => abrirEstudo({ aba: 'solar' }) }, { rotulo: '🌊 Fundações no mar', abrir: () => abrirEstudo({ aba: 'fundacoes' }) }, { rotulo: '🗼 Em 3D', abrir: () => abrirEstudo({ aba: '3d' }) }];
    return true;
  }
  if (!docs()) { const t = setInterval(() => { if (docs()) clearInterval(t); }, 600); setTimeout(() => clearInterval(t), 20000); }
  window.Farol320 = { ESTILOS, ERAS, FAROIS, geom, degraus, darCorda, abrirEstudo, tick };
})();
