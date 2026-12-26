/* js/maquete/maquete-geo-366.js — [366ª, lote 7] MAQUETE: GEOMETRIA DAS PEÇAS (papel cartaz, papelão ondulado, isopor, paraná, pluma, balsa)
 *
 * Sem módulos ES (o app roda em file:///): tudo em window.MaqueteGeo366. THREE vem do motor (passado como T).
 *
 * MODELO DE UMA PEÇA (tudo em metros, no plano da chapa "aberta" = coordenadas planas u, v; h = altura na espessura):
 *   { id, mat, cor, esp, poly: [[u,v]…], raiz: [u,v], linhas: [{ id, tipo: 'corte'|'vinco'|'curva', a, b, ang, w }], cola: [[[u,v]…]…],
 *     onda (papelão: direção das ondas, rad), m: matriz 4×4 de mundo (16 números), pai, rel }
 *  • As linhas são retas infinitas dentro da peça (riscadas com a régua de borda a borda, como no papel de verdade).
 *  • VINCO com ângulo = DOBRA: o lado oposto à "raiz" (ponto fixo da peça) gira em torno da linha.
 *  • CURVA = faixa de largura w a partir da linha, enrolada num cilindro de raio R = w/θ; depois dela a aba segue reta (fica plana para colar).
 *  • A peça é dividida nas linhas (regiões); cada região recebe as operações que a separam da raiz, aplicadas da mais distante para a mais
 *    próxima (composição de rotações no espaço plano — vale para redes em árvore: caixas, abas, paredes).
 *  • Fórmulas (s = distância à linha do lado que se mexe, h = altura): dobra → s' = s·cosθ − h·senθ, h' = s·senθ + h·cosθ;
 *    curva (0 < s < w) → φ = s/R, s' = (R − h)·senφ, h' = R − (R − h)·cosφ; depois (s ≥ w) → s' = (R − h)·senθ + (s − w)·cosθ,
 *    h' = R − (R − h)·cosθ + (s − w)·senθ. A face de cima fica por dentro da curva (raio R − h), como no papel de verdade.
 *  • PAPELÃO ONDULADO: duas capas + miolo senoidal. O miolo aparece em TODA borda cortada (textura das ondas com o comprimento de onda real
 *    de 4 mm, projetada na direção perpendicular às ondas — um corte paralelo às ondas mostra a lateral da onda).
 *  • [376ª] FORMAS que não são chapa: bola de isopor (forma 'bola', r) e palito de churrasco (forma 'haste', r, comp, ponta: o eixo é y, de 0 a
 *    comp, com a ponta embaixo). TINTA À BASE DE ÁGUA (tinta: { b: cor de fundo, t: [{ c, r, f, p } ou { c, x: texto, h, f, p }] }): pinceladas no
 *    plano da chapa (f = 0 face de cima, 1 de baixo) ou em longitude/latitude na bola. RECORTE POR DENTRO (janela, círculo): recortarDentro.
 *  • ISOPOR: bloco com textura de pérolas (EPS); não dobra nem curva.
 */
(function () {
  'use strict';
  const MAT = {
    cartaz: { nome: 'Papel cartaz', esp: 0.0003, dobra: true, curva: true, corta: 'tesoura', cor: '#2b6cb0' },
    papelao: { nome: 'Papelão ondulado (onda B, 3 mm)', esp: 0.003, dobra: true, curva: false, corta: 'estilete', cor: '#b8875a', onda: 0.0045 },
    papelaoE: { nome: 'Papelão micro-ondulado (onda E, 1,5 mm)', esp: 0.0015, dobra: true, curva: true, corta: 'estilete', cor: '#c49a6c', onda: 0.0032 },
    isopor: { nome: 'Isopor (EPS)', esp: 0.02, dobra: false, curva: false, corta: 'fio', cor: '#f4f4f0' },
    parana: { nome: 'Papel paraná (papelão cinza, 2 mm)', esp: 0.002, dobra: true, curva: false, corta: 'estilete', cor: '#8b8478' },
    pluma: { nome: 'Papel pluma / foam board (5 mm)', esp: 0.005, dobra: false, curva: false, corta: 'estilete', cor: '#f7f7f5' },
    balsa: { nome: 'Madeira balsa (chapa 2 mm)', esp: 0.002, dobra: false, curva: true, corta: 'estilete', cor: '#e3c99a' },
    acetato: { nome: 'Acetato (folha transparente)', esp: 0.0002, dobra: true, curva: true, corta: 'tesoura', cor: '#dbeafe' },
    picole: { nome: 'Palito de picolé (11,4 cm)', esp: 0.002, dobra: false, curva: false, corta: 'estilete', cor: '#e7cd9b', molde: 'picole' },
    espeto: { nome: 'Palito de churrasco (Ø 3 mm)', esp: 0.003, dobra: false, curva: false, corta: 'estilete', cor: '#e1c48f', forma: 'haste' },
    bola: { nome: 'Bola de isopor', esp: 0.05, dobra: false, curva: false, corta: 'fio', cor: '#f4f4f0', forma: 'bola' },
  };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1]];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1];
  const len = (a) => Math.hypot(a[0], a[1]);
  const nrm = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };
  function area(p) { let a = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) a += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return a / 2; }
  function centroide(p) {
    let a = 0, cx = 0, cy = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const f = p[j][0] * p[i][1] - p[i][0] * p[j][1]; a += f; cx += (p[j][0] + p[i][0]) * f; cy += (p[j][1] + p[i][1]) * f; }
    if (Math.abs(a) < 1e-12) { const s = p.reduce((q, x) => [q[0] + x[0], q[1] + x[1]], [0, 0]); return [s[0] / p.length, s[1] / p.length]; }
    return [cx / (3 * a), cy / (3 * a)];
  }
  function dentro(pt, poly) { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j]; if ((a[1] > pt[1]) !== (b[1] > pt[1]) && pt[0] < (b[0] - a[0]) * (pt[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; } return c; }
  /** geometria da reta de uma linha: a, d (direção), n (normal) */
  function reta(L) { const d = nrm(sub(L.b, L.a)); return { a: L.a, d, n: [-d[1], d[0]] }; }
  /** corta o polígono no semiplano sd ≥ 0 (sd = (p − a)·n − off) */
  function clipSemi(poly, a, n, off) {
    const out = [], sd = (p) => dot(sub(p, a), n) - (off || 0);
    for (let i = 0; i < poly.length; i++) {
      const c = poly[i], x = poly[(i + 1) % poly.length], dc = sd(c), dx = sd(x);
      if (dc >= -1e-12) out.push(c);
      if ((dc >= -1e-12) !== (dx >= -1e-12)) { const t = dc / (dc - dx); out.push([c[0] + (x[0] - c[0]) * t, c[1] + (x[1] - c[1]) * t]); }
    }
    const limpo = []; out.forEach((p) => { const q = limpo[limpo.length - 1]; if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 1e-9) limpo.push(p); });
    if (limpo.length > 2 && Math.hypot(limpo[0][0] - limpo[limpo.length - 1][0], limpo[0][1] - limpo[limpo.length - 1][1]) < 1e-9) limpo.pop();
    return limpo.length >= 3 && Math.abs(area(limpo)) > 1e-10 ? limpo : null;
  }
  function dividirPorReta(poly, a, n, off) { const A = clipSemi(poly, a, n, off), B = clipSemi(poly, a, [-n[0], -n[1]], -(off || 0)); return [A, B]; }
  /** trecho da reta dentro do polígono (para desenhar o risco): lista de segmentos [[p,q]…] */
  function trechosDentro(poly, L) {
    const R = reta(L), ts = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i + 1) % poly.length], e = sub(q, p), den = R.d[0] * e[1] - R.d[1] * e[0]; if (Math.abs(den) < 1e-14) continue;
      const w = sub(p, R.a), t = (w[0] * e[1] - w[1] * e[0]) / den, s = (w[0] * R.d[1] - w[1] * R.d[0]) / den; if (s >= -1e-9 && s <= 1 + 1e-9) ts.push(t);
    }
    ts.sort((x, y) => x - y); const out = [];
    for (let i = 0; i + 1 < ts.length; i++) { const m = (ts[i] + ts[i + 1]) / 2, pm = [R.a[0] + R.d[0] * m, R.a[1] + R.d[1] * m]; if (ts[i + 1] - ts[i] > 1e-6 && dentro(pm, poly)) out.push([[R.a[0] + R.d[0] * ts[i], R.a[1] + R.d[1] * ts[i]], [R.a[0] + R.d[0] * ts[i + 1], R.a[1] + R.d[1] * ts[i + 1]]]); }
    return out;
  }
  /** divide um polígono por uma polilinha que entra e sai pela borda (recorte livre da tesoura) → [A, B] ou null */
  function dividirPorPolilinha(poly, pl) {
    const hits = [];   /* { k: índice do segmento da polilinha + fração, e: aresta do polígono + fração, p } */
    for (let k = 0; k + 1 < pl.length; k++) {
      const a = pl[k], b = pl[k + 1], d = sub(b, a);
      for (let i = 0; i < poly.length; i++) {
        const p = poly[i], q = poly[(i + 1) % poly.length], e = sub(q, p), den = d[0] * e[1] - d[1] * e[0]; if (Math.abs(den) < 1e-14) continue;
        const w = sub(p, a), t = (w[0] * e[1] - w[1] * e[0]) / den, s = (w[0] * d[1] - w[1] * d[0]) / den;
        if (t >= 0 && t <= 1 && s >= 0 && s < 1) hits.push({ k: k + t, e: i + s, p: [a[0] + d[0] * t, a[1] + d[1] * t] });
      }
    }
    if (hits.length < 2) return null; hits.sort((x, y) => x.k - y.k); const h1 = hits[0], h2 = hits[hits.length - 1];
    const meio = []; for (let k = Math.ceil(h1.k); k <= Math.floor(h2.k); k++) if (k > h1.k && k < h2.k) meio.push(pl[k]);
    const caminho = [h1.p].concat(meio, [h2.p]);
    const n = poly.length, i1 = Math.floor(h1.e), i2 = Math.floor(h2.e);
    const borda = (de, ate, sDe, sAte) => { const out = []; let i = (de + 1) % n; if (de === ate && sAte > sDe) return out; let guard = 0; while (guard++ < n + 1) { out.push(poly[i]); if (i === ate) break; i = (i + 1) % n; } return out; };
    const A = caminho.concat(borda(i2, i1, h2.e - i2, h1.e - i1));
    const B = caminho.slice().reverse().concat(borda(i1, i2, h1.e - i1, h2.e - i2));
    const ok = (P) => P.length >= 3 && Math.abs(area(P)) > 1e-9;
    return ok(A) && ok(B) ? [A, B] : null;
  }

  /** [376ª] recorte por dentro (não encosta na borda): devolve o miolo e a chapa com o furo, ligada por um corte de largura zero (o contorno continua uma linha só) */
  function recortarDentro(poly, laco) {
    if (!laco || laco.length < 3 || !laco.every((p) => dentro(p, poly)) || poly.some((p) => dentro(p, laco))) return null; let L = laco.map((p) => p.slice()), P = poly.map((p) => p.slice()); if (area(P) < 0) P.reverse(); if (area(L) > 0) L.reverse();
    const cruza = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, d) < -1e-16 && o(c, d, a) * o(c, d, b) < -1e-16; };
    let mi = -1, mj = 0, md = 1e9; P.forEach((p, i) => L.forEach((q, j) => { const d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (d >= md) return; for (let k = 0; k < P.length; k++) if (cruza(p, q, P[k], P[(k + 1) % P.length])) return; for (let k = 0; k < L.length; k++) if (cruza(p, q, L[k], L[(k + 1) % L.length])) return; md = d; mi = i; mj = j; })); if (mi < 0) return null;
    const volta = []; for (let k = 0; k <= L.length; k++) volta.push(L[(mj + k) % L.length].slice()); return { miolo: laco.map((p) => p.slice()), resto: P.slice(0, mi + 1).concat(volta, [P[mi].slice()], P.slice(mi + 1)) };
  }
  const circulo = (x, y, r, n) => Array.from({ length: n || 40 }, (_, i) => [x + Math.cos(i / (n || 40) * Math.PI * 2) * r, y + Math.sin(i / (n || 40) * Math.PI * 2) * r]);
  /** contorno de um palito de picolé (pontas redondas), com o comprimento em u */
  function contornoPicole(l, w) { l = l || 0.114; w = w || 0.01; const o = [], r = w / 2; for (let i = 0; i <= 8; i++) { const a = -Math.PI / 2 + i / 8 * Math.PI; o.push([l / 2 - r + Math.cos(a) * r, Math.sin(a) * r]); } for (let i = 0; i <= 8; i++) { const a = Math.PI / 2 + i / 8 * Math.PI; o.push([-l / 2 + r + Math.cos(a) * r, Math.sin(a) * r]); } return o; }

  /* ───────────── deformação (dobras e curvas) ───────────── */
  function opsDe(peca) {
    const ops = [];
    (peca.linhas || []).forEach((L) => {
      if (L.tipo !== 'vinco' && L.tipo !== 'curva') return; if (!L.ang) return;
      const R = reta(L); let n = R.n; const sdr = dot(sub(peca.raiz, R.a), n); if (sdr > 0) n = [-n[0], -n[1]];
      ops.push({ L, seg: L.seg ? len(sub(L.b, L.a)) : 0, a: R.a, d: R.d, n, ang: L.ang, w: L.tipo === 'curva' ? Math.max(0.001, L.w || 0.03) : 0, dist: L.seg ? (() => { const q = sub(peca.raiz, R.a), t = Math.max(0, Math.min(len(sub(L.b, L.a)), dot(q, R.d))); return Math.hypot(q[0] - R.d[0] * t, q[1] - R.d[1] * t); })() : Math.abs(sdr) });
    });
    return ops;
  }
  function aplicarOp(P, op) {
    const rel = [P[0] - op.a[0], P[2] - op.a[1]], t = dot(rel, op.d), s = dot(rel, op.n); if (s <= 1e-12) return;
    const sg = op.ang < 0 ? -1 : 1, th = Math.abs(op.ang), h = P[1] * sg; let s2, h2;
    if (op.w > 0) { const R = op.w / th; if (s < op.w) { const f = s / R; s2 = (R - h) * Math.sin(f); h2 = R - (R - h) * Math.cos(f); } else { s2 = (R - h) * Math.sin(th) + (s - op.w) * Math.cos(th); h2 = R - (R - h) * Math.cos(th) + (s - op.w) * Math.sin(th); } }
    else { s2 = s * Math.cos(th) - h * Math.sin(th); h2 = s * Math.sin(th) + h * Math.cos(th); }
    P[0] = op.a[0] + op.d[0] * t + op.n[0] * s2; P[2] = op.a[1] + op.d[1] * t + op.n[1] * s2; P[1] = h2 * sg;
  }
  /** regiões planas (polígonos) e, para cada uma, as operações que a movem (da mais distante para a mais próxima) */
  function regioes(peca) {
    const ops = opsDe(peca); let regs = [peca.poly.slice()];
    const cortarTodas = (a, n, off) => { const nv = []; regs.forEach((r) => { const [A, B] = dividirPorReta(r, a, n, off); if (A) nv.push(A); if (B) nv.push(B); }); regs = nv; };
    ops.forEach((op) => {
      cortarTodas(op.a, op.n, 0);
      if (op.w > 0) { const k = Math.max(6, Math.ceil(Math.abs(op.ang) / (6 * Math.PI / 180))); for (let i = 1; i <= k; i++) cortarTodas(op.a, op.n, op.w * i / k); }
    });
    return regs.map((r) => {
      const c = centroide(r), lista = ops.filter((op) => { const q = sub(c, op.a); if (op.seg) { const t = dot(q, op.d); if (t < 0 || t > op.seg) return false; } return dot(q, op.n) > 1e-9; })   /* [376ª] L.seg = o vinco só vale entre a e b (abas de colar) */
        .sort((x, y) => y.dist - x.dist);
      return { poly: r, ops: lista };
    });
  }
  /** ponto plano (u, v, h) → ponto local 3D [x, y, z] (x = u, z = v, y = altura) usando as operações da região */
  function deformar(u, v, h, ops) { const P = [u, h, v]; for (let i = 0; i < ops.length; i++) aplicarOp(P, ops[i]); return P; }
  function regiaoDe(regs, pt) { for (const r of regs) if (dentro(pt, r.poly)) return r; let best = null, bd = 1e9; regs.forEach((r) => { const c = centroide(r.poly), d = Math.hypot(c[0] - pt[0], c[1] - pt[1]); if (d < bd) { bd = d; best = r; } }); return best; }

  /* ───────────── texturas (canvas) e materiais ───────────── */
  const _tex = new Map();
  function tex(T, k, w, h, desenhar, rep) {
    let t = _tex.get(k); if (t && t._T === T) return t;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; desenhar(cv.getContext('2d'), w, h);
    t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t._T = T; _tex.set(k, t); return t;
  }
  function ruido(g, w, h, n, cores, r0, r1) { for (let i = 0; i < n; i++) { g.fillStyle = cores[i % cores.length]; const r = r0 + Math.random() * (r1 - r0); g.globalAlpha = 0.18 + Math.random() * 0.25; g.fillRect(Math.random() * w, Math.random() * h, r * (1 + Math.random() * 3), r); } g.globalAlpha = 1; }
  const TEX = {
    palito: (T) => tex(T, 'palito', 128, 32, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y++) { g.fillStyle = 'rgba(150,105,50,' + (Math.random() * 0.22).toFixed(3) + ')'; g.fillRect(0, y, w, 1); } }),
    kraft: (T) => tex(T, 'kraft', 256, 256, (g, w, h) => { g.fillStyle = '#b8875a'; g.fillRect(0, 0, w, h); ruido(g, w, h, 1600, ['#9c6f45', '#cfa275', '#a97b50'], 0.5, 1.6); }),
    ondas: (T) => tex(T, 'ondas', 64, 64, (g, w, h) => {   /* 1 onda por repetição em u; v = 0 embaixo … 1 em cima */
      g.fillStyle = '#5b3d22'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9965f'; g.fillRect(0, 0, w, 9); g.fillRect(0, h - 9, w, 9);
      g.strokeStyle = '#d7a86f'; g.lineWidth = 5; g.beginPath(); for (let x = 0; x <= w; x++) { const y = 9 + (h - 18) * (0.5 - 0.46 * Math.cos(x / w * Math.PI * 2)); if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke();
    }),
    isopor: (T) => tex(T, 'isopor', 256, 256, (g, w, h) => { g.fillStyle = '#f2f2ec'; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const x = Math.random() * w, y = Math.random() * h, r = 3 + Math.random() * 5; g.strokeStyle = 'rgba(180,180,170,0.55)'; g.lineWidth = 1; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.4, 0, Math.PI * 2); g.fill(); } }),
    parana: (T) => tex(T, 'parana', 256, 256, (g, w, h) => { g.fillStyle = '#8b8478'; g.fillRect(0, 0, w, h); ruido(g, w, h, 2200, ['#7a7367', '#9d968a', '#6e675c'], 0.4, 1.2); }),
    pluma: (T) => tex(T, 'pluma', 64, 64, (g, w, h) => { g.fillStyle = '#ecebe3'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6); ruido(g, w, 52, 200, ['#d9d8cf'], 0.5, 1.5); }),
    balsa: (T) => tex(T, 'balsa', 256, 256, (g, w, h) => { g.fillStyle = '#e3c99a'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { g.fillStyle = 'rgba(160,120,70,' + (0.05 + Math.random() * 0.18) + ')'; g.fillRect(0, y + Math.sin(y * 0.07) * 2, w, 1 + Math.random() * 1.5); } }),
  };
  /* ═════ [376ª] TINTA À BASE DE ÁGUA ═════ */
  const lados = (pc) => { const x = pc.poly.map((p) => p[0]), y = pc.poly.map((p) => p[1]), a = Math.min(...x), b = Math.min(...y); return { x: a, y: b, w: Math.max(1e-4, Math.max(...x) - a), h: Math.max(1e-4, Math.max(...y) - b) }; };
  /** tela onde as pinceladas são desenhadas: bola = longitude × latitude; chapa = face de cima na metade de cima, face de baixo na de baixo */
  function telaTinta(pc) {
    const cv = document.createElement('canvas'), base = (pc.tinta && pc.tinta.b) || pc.cor || (MAT[pc.mat] || MAT.cartaz).cor;
    if (pc.forma === 'bola') { cv.width = 512; cv.height = 256; } else { const L = lados(pc), k = Math.min(2600, 640 / Math.max(L.w, L.h)); cv.width = Math.max(16, Math.round(L.w * k)); cv.height = Math.max(32, Math.round(L.h * k) * 2); }
    const g = cv.getContext('2d'); g.fillStyle = base; g.fillRect(0, 0, cv.width, cv.height);
    if (!(pc.tinta && pc.tinta.b) && pc.mat === 'balsa') ruido(g, cv.width, cv.height, 500, ['#c9a877', '#d8bb88'], 0.5, 2); else if (pc.tinta && pc.tinta.b) ruido(g, cv.width, cv.height, 220, ['#ffffff', '#ffffff', '#000000'], 0.4, 1);   /* a tinta à base d'água nunca fica lisa: aparecem marcas do pincel e do fundo */
    ((pc.tinta && pc.tinta.t) || []).forEach((t) => pincelada(cv, pc, t, 0)); return cv;
  }
  /** desenha a pincelada t a partir do ponto n0 */
  function pincelada(cv, pc, t, n0) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height; g.fillStyle = g.strokeStyle = t.c; g.globalAlpha = 0.93;
    if (pc.forma === 'bola') { const r = pc.r || 0.025, ry = Math.max(0.8, t.r / r / Math.PI * H), pt = ([lo, la]) => { const y = (0.5 - la / Math.PI) * H, x = (((lo / (Math.PI * 2)) % 1 + 1) % 1) * W, rx = ry / Math.max(0.12, Math.cos(la)); [-W, 0, W].forEach((d) => { if (x + d + rx < 0 || x + d - rx > W) return; g.beginPath(); g.ellipse(x + d, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); }); }; const P = t.p;
      for (let i = Math.max(0, n0 - 1); i < P.length; i++) { pt(P[i]); if (i + 1 < P.length) { const a = P[i], b = P[i + 1]; let dl = b[0] - a[0]; if (!t.volta) { while (dl > Math.PI) dl -= Math.PI * 2; while (dl < -Math.PI) dl += Math.PI * 2; } const n = Math.max(1, Math.ceil(Math.hypot(dl * Math.cos(a[1]), b[1] - a[1]) * r / (t.r * 0.35))); for (let k = 1; k < n; k++) pt([a[0] + dl * k / n, a[1] + (b[1] - a[1]) * k / n]); } } }
    else { const L = lados(pc), k = W / L.w, H2 = H / 2, y0 = t.f ? H2 : 0, X = (p) => (p[0] - L.x) * k, Y = (p) => y0 + (p[1] - L.y) / L.h * H2; g.save(); g.beginPath(); g.rect(0, y0, W, H2); g.clip();
      if (t.x) { g.globalAlpha = 1; g.font = 'bold ' + Math.max(6, t.h * k).toFixed(1) + 'px "Segoe Print","Comic Sans MS",cursive'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.translate(X(t.p[0]), Y(t.p[0])); if (t.g) g.rotate(t.g); g.fillText(t.x, 0, 0); }
      else { g.lineCap = g.lineJoin = 'round'; g.lineWidth = Math.max(1, t.r * 2 * k); g.beginPath(); const P = t.p, i0 = Math.max(0, n0 - 1); g.moveTo(X(P[i0]), Y(P[i0])); if (P.length - i0 < 2) g.lineTo(X(P[i0]) + 0.01, Y(P[i0])); for (let i = i0 + 1; i < P.length; i++) g.lineTo(X(P[i]), Y(P[i])); g.stroke(); } g.restore(); }
    g.globalAlpha = 1;
  }
  const _tintas = new Map();
  function materiaisTinta(T, pc, std) {
    const so = !(pc.tinta.t && pc.tinta.t.length), base = pc.tinta.b || pc.cor || (MAT[pc.mat] || MAT.cartaz).cor;
    if (so) { const c = new T.Color(base), iso = pc.mat === 'isopor' || pc.mat === 'bola'; return [std(iso ? { color: c, map: TEX.isopor(T), roughness: 0.7 } : { color: c, roughness: 0.78 }), std(iso ? { color: c, map: TEX.isopor(T) } : { color: c.clone().multiplyScalar(0.92) })]; }
    const k = pc.mat + '|' + (pc.cor || '') + '|' + (pc.r || '') + '|' + JSON.stringify(pc.poly || 0) + JSON.stringify(pc.tinta); let m = _tintas.get(k); if (m && m._T === T) return m;
    const cv = telaTinta(pc), tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; if (pc.forma === 'bola') tx.wrapS = T.RepeatWrapping; m = [std({ map: tx, roughness: 0.78 }), std({ color: new T.Color(base).multiplyScalar(0.94) })]; m._T = T; m.tela = cv; m[0].userData.manterTextura = true;
    if (_tintas.size > 80) _tintas.delete(_tintas.keys().next().value); _tintas.set(k, m); return m;
  }

  const _mats = new Map();
  /** materiais de uma peça: [face, borda] */
  function materiais(T, peca, wf) {
    const pint = !wf && peca.tinta && (peca.tinta.b || (peca.tinta.t || []).length); if (pint && (peca.tinta.t || []).length) return materiaisTinta(T, peca, (o) => new T.MeshStandardMaterial(Object.assign({ roughness: 0.85, metalness: 0, side: T.DoubleSide }, o)));
    const k = (wf ? 'wf|' : '') + peca.mat + '|' + (peca.cor || '') + (pint ? '|t' + peca.tinta.b : '');
    let m = _mats.get(k); if (m && m._T === T) return m;
    const std = (o) => new T.MeshStandardMaterial(Object.assign({ roughness: 0.85, metalness: 0, side: T.DoubleSide }, o));
    const cor = new T.Color(peca.cor || (MAT[peca.mat] || MAT.cartaz).cor);
    if (wf) m = [new T.MeshBasicMaterial({ color: cor, wireframe: true }), new T.MeshBasicMaterial({ color: cor, wireframe: true })];
    else if (pint) m = materiaisTinta(T, peca, std);
    else if (peca.mat === 'acetato') { m = [std({ color: cor, transparent: true, opacity: 0.32, roughness: 0.05, depthWrite: false }), std({ color: cor, transparent: true, opacity: 0.5, depthWrite: false })]; }
    else if (peca.mat === 'picole' || peca.mat === 'espeto') m = [std({ color: cor, map: TEX.palito(T), roughness: 0.75 }), std({ color: cor.clone().multiplyScalar(0.86), roughness: 0.85 })];
    else if (peca.mat === 'papelao' || peca.mat === 'papelaoE') m = [std({ map: TEX.kraft(T) }), std({ map: TEX.ondas(T), roughness: 0.95 })];
    else if (peca.mat === 'isopor' || peca.mat === 'bola') m = [std({ map: TEX.isopor(T), roughness: 0.75 }), std({ map: TEX.isopor(T), roughness: 0.75 })];
    else if (peca.mat === 'parana') m = [std({ map: TEX.parana(T) }), std({ map: TEX.parana(T) })];
    else if (peca.mat === 'pluma') m = [std({ color: 0xffffff, roughness: 0.7 }), std({ map: TEX.pluma(T) })];
    else if (peca.mat === 'balsa') m = [std({ map: TEX.balsa(T), roughness: 0.7 }), std({ map: TEX.balsa(T), roughness: 0.8, color: 0xd8bb88 })];
    else m = [std({ color: cor, roughness: 0.82 }), std({ color: cor.clone().multiplyScalar(0.8), roughness: 0.9 })];
    m._T = T; m.forEach((x) => { x.userData.maq366 = peca.mat; }); _mats.set(k, m); return m;
  }

  /* ───────────── malha de uma peça ───────────── */
  /** [376ª] bola e palito */
  function geoForma(T, pc) {
    let g; const vazio = new T.BufferGeometry(); vazio.setAttribute('position', new T.Float32BufferAttribute([], 3)); vazio.setAttribute('uv', new T.Float32BufferAttribute([], 2)); vazio.setAttribute('normal', new T.Float32BufferAttribute([], 3));
    if (pc.forma === 'bola') { const n = pc.r > 0.02 ? 32 : 20; g = new T.SphereGeometry(pc.r, n, n / 2 | 0); if (!(pc.tinta && (pc.tinta.t || []).length)) { const u = g.attributes.uv, k = Math.max(1, Math.round(pc.r * Math.PI * 2 / 0.08)); for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * k, u.getY(i) * Math.max(1, k / 2)); } }
    else { const r = pc.r || 0.0015, L = pc.comp, p = pc.ponta === false ? [[0, 0], [r, 0]] : [[0, 0], [r * 0.25, 0.0004], [r, Math.min(L * 0.5, 0.009)]]; p.push([r, L], [0, L]); g = new T.LatheGeometry(p.map((q) => new T.Vector2(q[0], q[1])), 10); }
    const h = g.toNonIndexed(); g.dispose(); if (pc.forma !== 'bola') h.computeVertexNormals(); return { face: h, borda: vazio, regs: [], esp: 0 };
  }
  /** longitude/latitude de um ponto local da bola (a mesma da textura) */
  const lonLat = (x, y, z) => { const r = Math.hypot(x, y, z) || 1; return [Math.atan2(z, -x), Math.asin(Math.max(-1, Math.min(1, y / r)))]; };
  /** geometrias planas → deformadas: { face, borda, regs } (BufferGeometry não indexadas, coordenadas LOCAIS da peça) */
  function geometria(T, peca) {
    if (peca.forma) return geoForma(T, peca);
    const esp = peca.esp || (MAT[peca.mat] || MAT.cartaz).esp, regs = regioes(peca), F = { p: [], uv: [], fl: [] }, B = { p: [], uv: [] };
    const escUV = peca.mat === 'isopor' ? 0.08 : peca.mat === 'balsa' ? 0.1 : 0.12, onda = (MAT[peca.mat] || {}).onda || 0.004, dirOnda = [Math.cos(peca.onda || 0), Math.sin(peca.onda || 0)];
    const borda0 = peca.poly, pin = peca.tinta && (peca.tinta.t || []).length ? lados(peca) : null;
    const igual = (a, b) => Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 1e-9, emenda = borda0.map((a, i) => { const b = borda0[(i + 1) % borda0.length]; return borda0.some((c, j) => igual(c, b) && igual(borda0[(j + 1) % borda0.length], a)); });   /* [376ª] ligação de largura zero até um furo: não é borda de verdade */
    const naBorda = (p, q) => { for (let i = 0; i < borda0.length; i++) { if (emenda[i]) continue; const a = borda0[i], b = borda0[(i + 1) % borda0.length], e = sub(b, a), L = len(e); if (L < 1e-9) continue; const n = [-e[1] / L, e[0] / L]; if (Math.abs(dot(sub(p, a), n)) < 1e-7 && Math.abs(dot(sub(q, a), n)) < 1e-7) { const t1 = dot(sub(p, a), e) / (L * L), t2 = dot(sub(q, a), e) / (L * L); if (t1 > -1e-6 && t1 < 1 + 1e-6 && t2 > -1e-6 && t2 < 1 + 1e-6) return true; } } return false; };
    regs.forEach((r) => {
      let pol = r.poly; if (area(pol) < 0) pol = pol.slice().reverse();
      const tri = T.ShapeUtils.triangulateShape(pol.map((p) => new T.Vector2(p[0], p[1])), []);
      tri.forEach(([i, j, k]) => {
        [[i, k, j, esp], [i, j, k, 0]].forEach(([a, b, c, h]) => { [a, b, c].forEach((q) => { const p = pol[q], P = deformar(p[0], p[1], h, r.ops); F.p.push(P[0], P[1], P[2]); if (pin) F.uv.push((p[0] - pin.x) / pin.w, 1 - ((h ? 0 : 0.5) + (p[1] - pin.y) / pin.h * 0.5)); else F.uv.push(p[0] / escUV, p[1] / escUV); F.fl.push(p[0], p[1]); }); });
      });
      for (let i = 0; i < pol.length; i++) {
        const p = pol[i], q = pol[(i + 1) % pol.length]; if (!naBorda(p, q)) continue;
        const e = sub(q, p), L = len(e), proj = Math.abs(dot(e, [-dirOnda[1], dirOnda[0]])), u0 = (dot(p, [-dirOnda[1], dirOnda[0]])) / onda, u1 = u0 + Math.sign(dot(e, [-dirOnda[1], dirOnda[0]]) || 1) * proj / onda;
        const uA = peca.mat.indexOf('papelao') === 0 ? u0 : 0, uB = peca.mat.indexOf('papelao') === 0 ? u1 : L / escUV;
        const p0 = deformar(p[0], p[1], 0, r.ops), p1 = deformar(q[0], q[1], 0, r.ops), p2 = deformar(q[0], q[1], esp, r.ops), p3 = deformar(p[0], p[1], esp, r.ops);
        [[p0, uA, 0], [p1, uB, 0], [p2, uB, 1], [p0, uA, 0], [p2, uB, 1], [p3, uA, 1]].forEach(([P, u, v]) => { B.p.push(P[0], P[1], P[2]); B.uv.push(u, peca.mat.indexOf('papelao') === 0 ? v : v * esp / escUV); });
      }
    });
    const mk = (D, comFl) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(D.p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(D.uv, 2)); if (comFl) g.setAttribute('plano', new T.Float32BufferAttribute(D.fl, 2)); g.computeVertexNormals(); return g; };
    return { face: mk(F, true), borda: mk(B, false), regs, esp };
  }
  /** pontos de uma polilinha plana sobre a face de cima (seguindo dobras e curvas) — riscos e filetes de cola */
  function sobreFace(peca, regs, pts, dh, passo) {
    const esp = peca.esp || (MAT[peca.mat] || MAT.cartaz).esp, out = []; passo = passo || 0.004;
    for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / passo)); for (let k = 0; k <= n; k++) { if (i > 0 && k === 0) continue; const p = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], r = regiaoDe(regs, p); out.push(deformar(p[0], p[1], esp + (dh || 0.0002), r ? r.ops : [])); } }
    return out;
  }
  /** malha completa da peça (grupo com face, borda, riscos e cola) */
  function malha(T, peca, opc) {
    opc = opc || {}; const G = geometria(T, peca), M = materiais(T, peca, opc.wf), g = new T.Group(); g.userData.peca366 = peca.id;
    const f = new T.Mesh(G.face, M[0]), b = new T.Mesh(G.borda, M[1]); f.userData.peca366 = peca.id; f.userData.parte366 = 'face'; b.userData.peca366 = peca.id; b.userData.parte366 = 'borda'; g.add(f, b);
    if (opc.riscos !== false) (peca.linhas || []).forEach((L) => {
      if (L.seco) return;   /* [376ª] peça já colada: a marca do vinco não aparece mais */
      const cor = L.tipo === 'corte' ? 0xdc2626 : L.tipo === 'vinco' ? 0x2563eb : 0x9333ea;
      trechosDentro(peca.poly, L).forEach(([p, q]) => {
        const P = sobreFace(peca, G.regs, [p, q], 0.00025, 0.003).map((x) => new T.Vector3(x[0], x[1], x[2])), geo = new T.BufferGeometry().setFromPoints(P);
        const ln = new T.Line(geo, new T.LineDashedMaterial({ color: cor, dashSize: L.tipo === 'corte' ? 0.006 : 0.003, gapSize: 0.003, depthTest: true })); ln.computeLineDistances(); ln.userData.linha366 = L.id; ln.userData.peca366 = peca.id; ln.renderOrder = 2; g.add(ln);
      });
      /* a face de baixo também mostra o vinco (o papel vincado aparece dos dois lados) */
    });
    (peca.cola || []).forEach((c) => { if (c.length < 2) return; const P = sobreFace(peca, G.regs, c, 0.0007, 0.003).map((x) => new T.Vector3(x[0], x[1], x[2])); if (P.length < 2) return; const geo = new T.TubeGeometry(new T.CatmullRomCurve3(P), Math.min(200, P.length * 2), opc.colado ? 0.0005 : 0.0009, 6, false); const m = new T.Mesh(geo, matCola(T)); m.userData.cola366 = true; m.userData.peca366 = peca.id; g.add(m); });
    if (peca.m) { const Mx = new T.Matrix4().fromArray(peca.m); Mx.decompose(g.position, g.quaternion, g.scale); }
    g.userData.regs366 = G.regs; return g;
  }
  let _cola = null; function matCola(T) { if (_cola && _cola._T === T) return _cola; _cola = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12, metalness: 0, transparent: true, opacity: 0.72 }); _cola._T = T; return _cola; }
  /** junta BufferGeometries não indexadas (position/normal/uv) */
  function juntar(T, geos) {
    geos = geos.filter((g) => g && g.attributes.position && g.attributes.position.count); if (!geos.length) return null;
    const n = geos.reduce((s, g) => s + g.attributes.position.count, 0), P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
    geos.forEach((g0) => { const g = g0.index ? g0.toNonIndexed() : g0; if (!g.attributes.normal) g.computeVertexNormals(); P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2); o += g.attributes.position.count; });
    const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(P, 3)); out.setAttribute('normal', new T.BufferAttribute(N, 3)); out.setAttribute('uv', new T.BufferAttribute(U, 2)); out.computeBoundingBox(); out.computeBoundingSphere(); return out;
  }
  /**
   * "Compila" a maquete: todas as peças (com as poses de mundo) viram poucas malhas (uma por material), centradas em x/z e com a base em y = 0.
   * Devolve { partes: [{ geo, mat }], bbox: [w, h, d], origem: [cx, y0, cz] } — riscos e cola internos ficam de fora (só a cola aparente, fina).
   */
  function compilar(T, pecas, opc) {
    opc = opc || {}; const baldes = new Map(), M4 = new T.Matrix4(), box = new T.Box3(); let temAlgo = false;
    pecas.forEach((pc) => {
      const G = geometria(T, pc), mats = materiais(T, pc, opc.wf); M4.fromArray(pc.m || new T.Matrix4().toArray());
      [[G.face, mats[0]], [G.borda, mats[1]]].forEach(([g, m]) => { if (!g.attributes.position || !g.attributes.position.count) return; g.deleteAttribute && g.deleteAttribute('plano'); g.applyMatrix4(M4); g.computeBoundingBox(); box.union(g.boundingBox); temAlgo = true; const k = m.uuid; if (!baldes.has(k)) baldes.set(k, { mat: m, geos: [] }); baldes.get(k).geos.push(g); });
      (pc.cola || []).forEach((c) => { if (c.length < 2) return; const P = sobreFace(pc, G.regs, c, 0.0004, 0.004).map((x) => new T.Vector3(x[0], x[1], x[2]).applyMatrix4(M4)); if (P.length < 2) return; const g = new T.TubeGeometry(new T.CatmullRomCurve3(P), Math.min(120, P.length), 0.0005, 5, false).toNonIndexed(); const m = matCola(T); if (!baldes.has(m.uuid)) baldes.set(m.uuid, { mat: m, geos: [] }); baldes.get(m.uuid).geos.push(g); });
    });
    if (!temAlgo) return { partes: [], bbox: [0, 0, 0], origem: [0, 0, 0] };
    const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2, y0 = box.min.y;
    const partes = []; baldes.forEach(({ mat, geos }) => { const g = juntar(T, geos); if (!g) return; g.translate(-cx, -y0, -cz); g.computeBoundingBox(); g.computeBoundingSphere(); partes.push({ geo: g, mat }); });
    return { partes, bbox: [box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z], origem: [cx, y0, cz] };
  }
  /** peça retangular nova (chapa) */
  let _seq = 0;
  function novaPeca(mat, w, d, o) {
    o = o || {}; const M = MAT[mat] || MAT.cartaz, id = o.id || 'pc' + Date.now().toString(36) + (++_seq);
    if (M.forma) return { id, mat, forma: M.forma, cor: o.cor || M.cor, r: M.forma === 'bola' ? w / 2 : (o.r || 0.0015), comp: M.forma === 'haste' ? w : undefined, ponta: M.forma === 'haste' ? o.ponta !== false : undefined, linhas: [], cola: [], m: o.m || null, pai: null, rel: null };
    if (M.molde === 'picole') return { id, mat, cor: o.cor || M.cor, esp: M.esp, poly: contornoPicole(w > 0.02 && w < 0.3 ? w : 0.114), raiz: [0, 0], linhas: [], cola: [], onda: 0, m: o.m || null, pai: null, rel: null };
    return { id, mat, cor: o.cor || M.cor, esp: o.esp || M.esp, poly: [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]], raiz: [0, 0], linhas: [], cola: [], onda: o.onda || 0, m: o.m || null, pai: null, rel: null };
  }
  window.MaqueteGeo366 = { recortarDentro, circulo, contornoPicole, telaTinta, pincelada, lonLat, lados, MAT, area, centroide, dentro, reta, clipSemi, dividirPorReta, dividirPorPolilinha, trechosDentro, opsDe, regioes, deformar, regiaoDe, geometria, sobreFace, malha, materiais, juntar, compilar, novaPeca, TEX, matCola };
})();
