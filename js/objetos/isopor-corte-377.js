/* js/objetos/isopor-corte-377.js — [377ª, lote 3] CORTE DE ISOPOR A FIO QUENTE, COMPASSO QUE RISCA E PEÇAS DE ISOPOR (window.IsoporCorte377).
 *
 * Pedido (verbatim): "Sobre o 'Cortador de isopor a fio quente', remodele-o. Deve ser possível aquecer o fio para cortar isopor (blocos,
 *   esferas e outras formas)." · "Sobre o objeto 'Compasso', refaça o modelo. Deve ser funcional."
 *
 * Como o corte funciona: toda peça de isopor é um sólido convexo descrito por uma forma de partida (bloco, bola, cilindro, cone, prisma) e uma lista
 * de planos de corte. Cortar = acrescentar um plano: cada face é recortada por ele (Sutherland–Hodgman) e os pontos do corte formam a face nova.
 * Por isso a mesma peça pode ser cortada quantas vezes se quiser, e o que fica gravado no mapa são só alguns números.
 * Limites de verdade: o fio tem 22 cm; a peça precisa caber entre os dois terminais no sentido escolhido.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const FC = window.FerramentasCorte377, MM = window.MaqueteMateriais366; if (!FC || !MM) return;
  const TAU = Math.PI * 2, TIPO = 'isopor377', cl = (v, a, b) => Math.max(a, Math.min(b, v)), r4 = (v) => Math.round(v * 1e5) / 1e5;
  const toast = (t, d) => { try { window.Utils && Utils.toast(t, { duration: d || 3000 }); } catch (e) { /* ignora */ } };

  /* ═════════════ sólido convexo: faces = [{ p: [[x,y,z]…], n: [[…]…] | null, corte }] (y de 0 a h, centrado em x–z) ═════════════ */
  function partida(b) {
    const F = [], poli = (p) => F.push({ p });
    if (b.f === 'bola') {
      const r = b.r, U = 40, V = 24, pt = (i, j) => { const a = i / U * TAU, t = j / V * Math.PI; return [Math.sin(t) * Math.cos(a), Math.cos(t), -Math.sin(t) * Math.sin(a)]; }, mk = (n) => ({ v: [n[0] * r, n[1] * r + r, n[2] * r], n });
      for (let i = 0; i < U; i++) for (let j = 0; j < V; j++) { const q = [pt(i, j), pt(i, j + 1), pt(i + 1, j + 1), pt(i + 1, j)].map(mk); const L = j === 0 ? [q[0], q[1], q[2]] : j === V - 1 ? [q[0], q[1], q[3]] : q; F.push({ p: L.map((x) => x.v), n: L.map((x) => x.n) }); }
      return F;
    }
    if (b.f === 'cilindro' || b.f === 'cone') {
      const N = 48, r0 = b.r, r1 = b.f === 'cone' ? (b.r1 || 0) : b.r, h = b.h, inc = Math.atan2(r0 - r1, h), c = [], d = [];
      for (let i = 0; i < N; i++) { const a = i / N * TAU, x = Math.cos(a), z = -Math.sin(a); c.push([x * r0, 0, z * r0]); d.push([x * r1, h, z * r1]); }
      const nr = (i) => { const a = i / N * TAU; return [Math.cos(a) * Math.cos(inc), Math.sin(inc), -Math.sin(a) * Math.cos(inc)]; };
      for (let i = 0; i < N; i++) { const j = (i + 1) % N; if (r1 > 1e-6) F.push({ p: [c[i], c[j], d[j], d[i]], n: [nr(i), nr(j), nr(j), nr(i)] }); else F.push({ p: [c[i], c[j], d[i]], n: [nr(i), nr(j), nr(i + 0.5)] }); }
      poli(c.slice().reverse()); if (r1 > 1e-6) poli(d.slice()); return F;
    }
    let base; if (b.f === 'prisma') { const n = b.lados || 3; base = []; for (let i = 0; i < n; i++) { const a = Math.PI / 2 + i / n * TAU; base.push([Math.cos(a) * b.r, -Math.sin(a) * b.r]); } }
    else { const w = b.w / 2, d = b.d / 2; base = [[-w, d], [w, d], [w, -d], [-w, -d]]; }
    const h = b.h, n = base.length; for (let i = 0; i < n; i++) { const a = base[i], c = base[(i + 1) % n]; poli([[a[0], 0, a[1]], [c[0], 0, c[1]], [c[0], h, c[1]], [a[0], h, a[1]]]); }
    poli(base.map(([x, z]) => [x, h, z])); poli(base.map(([x, z]) => [x, 0, z]).reverse()); return F;
  }
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], mistura = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  /** fica o lado em que n·p ≤ d */
  function cortar(F, pl) {
    const n = pl, d = pl[3], out = [], bor = [];
    F.forEach((f) => {
      const p = [], no = f.n ? [] : null, L = f.p.length; for (let i = 0; i < L; i++) {
        const a = f.p[i], b = f.p[(i + 1) % L], da = dot(n, a) - d, db = dot(n, b) - d, na = f.n && f.n[i], nb = f.n && f.n[(i + 1) % L];
        if (da <= 1e-7) { p.push(a); if (no) no.push(na); if (da > -1e-7) bor.push(a); }
        if ((da < -1e-7 && db > 1e-7) || (da > 1e-7 && db < -1e-7)) { const t = da / (da - db), q = mistura(a, b, t); p.push(q); if (no) no.push(mistura(na, nb, t)); bor.push(q); }
      }
      if (p.length >= 3) out.push({ p, n: no, corte: f.corte });
    });
    if (bor.length >= 3) {   /* tampa do corte: pontos únicos em ordem de ângulo (a seção de um sólido convexo é convexa) */
      const c = [0, 0, 0]; bor.forEach((p) => { c[0] += p[0] / bor.length; c[1] += p[1] / bor.length; c[2] += p[2] / bor.length; });
      const e = Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0], u0 = [e[1] * n[2] - e[2] * n[1], e[2] * n[0] - e[0] * n[2], e[0] * n[1] - e[1] * n[0]], lu = Math.hypot(...u0), u = u0.map((v) => v / lu), v = [n[1] * u[2] - n[2] * u[1], n[2] * u[0] - n[0] * u[2], n[0] * u[1] - n[1] * u[0]];
      const L = bor.map((p) => { const q = [p[0] - c[0], p[1] - c[1], p[2] - c[2]]; return { p, a: Math.atan2(dot(q, v), dot(q, u)) }; }).sort((a, b) => a.a - b.a), T = [];
      L.forEach((x) => { const k = T[T.length - 1]; if (!k || Math.hypot(x.p[0] - k[0], x.p[1] - k[1], x.p[2] - k[2]) > 1e-6) T.push(x.p); }); if (T.length >= 3) out.push({ p: T, corte: true });
    }
    return out;
  }
  function limites(F) { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; F.forEach((f) => f.p.forEach((p) => { for (let i = 0; i < 3; i++) { if (p[i] < a[i]) a[i] = p[i]; if (p[i] > b[i]) b[i] = p[i]; } })); return { a, b }; }
  const facesDe = (q) => (q.planos || []).reduce((F, pl) => cortar(F, pl), partida(q.base));

  /* ═════════════ peças do catálogo e objetos já existentes que podem ser cortados ═════════════ */
  const FORMAS = { cubo: ['Cubo de isopor 10 cm', { f: 'bloco', w: 0.1, d: 0.1, h: 0.1 }], cilindro: ['Cilindro de isopor Ø 10 × 15 cm', { f: 'cilindro', r: 0.05, h: 0.15 }], cone: ['Cone de isopor Ø 12 × 20 cm', { f: 'cone', r: 0.06, h: 0.2 }], prisma: ['Prisma triangular de isopor (15 cm de altura)', { f: 'prisma', r: 0.06, h: 0.15, lados: 3 }], sextavado: ['Prisma sextavado de isopor (15 cm de altura)', { f: 'prisma', r: 0.06, h: 0.15, lados: 6 }], meia: ['Meia esfera de isopor Ø 15 cm', { f: 'bola', r: 0.075 }, [[0, -1, 0, -0.075]]] };
  const num = (v, p) => (Number.isFinite(+v) && +v > 0 ? +v : p);
  /** descrição da peça de isopor de um objeto do mapa (ou null se não é uma peça inteira) */
  function pecaDe(o) {
    if (!o) return null; if (o.tipo === TIPO) { if (o.isopor377 && o.isopor377.base) return o.isopor377; const f = FORMAS[o.modelo] || FORMAS.cubo; return { base: f[1], planos: f[2] || [] }; }
    if (o.tipo !== 'maq-isopor366') return null; const M = MM.MOD['maq-isopor366'].m[o.modelo || 'placa10'] || MM.MOD['maq-isopor366'].m.placa10, md = o.modelo || 'placa10';
    if (/^placa|^bloco/.test(md)) return { base: { f: 'bloco', w: num(o.largura, M[1]), d: num(o.profundidade, M[2]), h: num(o.altura, M[3]) }, planos: [] };
    if (/^bola\d/.test(md)) return { base: { f: 'bola', r: num(o.altura, M[3]) / 2 }, planos: [] }; return null;
  }
  const _geo = new Map();
  function construir(P, c) {
    const { K, T } = c, q = pecaDe(c.obj) || { base: FORMAS.cubo[1] }, k = JSON.stringify([q.base, q.planos]); let g = _geo.get(k);
    if (!g) {
      const F = facesDe(q), L = limites(F), cx = (L.a[0] + L.b[0]) / 2, cz = (L.a[2] + L.b[2]) / 2, y0 = L.a[1]; g = [[[], [], []], [[], [], []]];
      F.forEach((f) => {
        let nf = null; if (!f.n) { let nx = 0, ny = 0, nz = 0; for (let i = 0; i < f.p.length; i++) { const a = f.p[i], b = f.p[(i + 1) % f.p.length]; nx += (a[1] - b[1]) * (a[2] + b[2]); ny += (a[2] - b[2]) * (a[0] + b[0]); nz += (a[0] - b[0]) * (a[1] + b[1]); } const l = Math.hypot(nx, ny, nz) || 1; nf = [nx / l, ny / l, nz / l]; }
        const G = g[f.corte ? 1 : 0], v = (i) => { const p = f.p[i], n = f.n ? f.n[i] : nf, x = p[0] - cx, y = p[1] - y0, z = p[2] - cz, ax = Math.abs(n[0]), ay = Math.abs(n[1]), az = Math.abs(n[2]); G[0].push(x, y, z); G[1].push(n[0], n[1], n[2]); if (ay >= ax && ay >= az) G[2].push(x / 0.06, z / 0.06); else if (ax >= az) G[2].push(z / 0.06, y / 0.06); else G[2].push(x / 0.06, y / 0.06); };
        for (let i = 1; i < f.p.length - 1; i++) { v(0); v(i); v(i + 1); }
      });
      if (_geo.size > 60) _geo.delete(_geo.keys().next().value); _geo.set(k, g);
    }
    const perolas = (fundo, borda) => (gc, w, h) => { gc.fillStyle = fundo; gc.fillRect(0, 0, w, h); let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 620; i++) { const x = R() * w, y = R() * h, r = 5 + R() * 6; gc.strokeStyle = borda; gc.lineWidth = 1.2; [-w, 0, w].forEach((dx) => [-h, 0, h].forEach((dy) => { if (x + dx < -12 || x + dx > w + 12 || y + dy < -12 || y + dy > h + 12) return; gc.beginPath(); gc.arc(x + dx, y + dy, r, 0, TAU); gc.stroke(); })); } };
    const rep = (m) => { if (m.map && m.map.wrapS !== T.RepeatWrapping) { m.map.wrapS = m.map.wrapT = T.RepeatWrapping; m.map.needsUpdate = true; } return m; };
    const mat = [rep(K.textura('eps377', perolas('#f3f3ee', 'rgba(178,178,168,.42)'), 256, 256, { roughness: 0.92 })), rep(K.textura('eps377c', perolas('#fafaf6', 'rgba(196,196,186,.30)'), 256, 256, { roughness: 0.6 }))];   /* a face cortada fica mais lisa: o calor fecha as pérolas */
    g.forEach((G, i) => { if (!G[0].length) return; const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(G[0], 3)); b.setAttribute('normal', new T.Float32BufferAttribute(G[1], 3)); b.setAttribute('uv', new T.Float32BufferAttribute(G[2], 2)); P.add(b, mat[i], 0, 0, 0, {}); });
  }

  /* ═════════════ cortar um objeto do mapa ═════════════ */
  const baseY = (map, o) => (o.piso || 0) * ((map && map.alturaPiso) || 2.8) + (+o.elevacao || 0);
  /** plano em coordenadas do objeto: dir = 'x' | 'z' | 'y'; inc = inclinação (graus); f = posição (0..1) → { pl: [nx,ny,nz,d] em coordenadas da forma de partida, … } */
  function planoDe(q, dir, inc, f) {
    const L = limites(facesDe(q)), cx = (L.a[0] + L.b[0]) / 2, cz = (L.a[2] + L.b[2]) / 2, cy = (L.a[1] + L.b[1]) / 2, a = (inc || 0) * Math.PI / 180, s = Math.sin(a), c = Math.cos(a);
    const n = dir === 'y' ? [s, c, 0] : dir === 'x' ? [c, s, 0] : [0, s, c]; let lo = 1e9, hi = -1e9; facesDe(q).forEach((F) => F.p.forEach((p) => { const v = dot(n, p); if (v < lo) lo = v; if (v > hi) hi = v; })); const d = lo + (hi - lo) * f;
    return { n, d, lo, hi, L, cx, cy, cz, esp: hi - lo };
  }
  /** seção do corte: medida ao longo do fio e do avanço; o fio fica no sentido mais curto */
  function secao(q, p) {
    const F = facesDe(q), P = []; F.forEach((f) => { for (let i = 0; i < f.p.length; i++) { const a = f.p[i], b = f.p[(i + 1) % f.p.length], da = dot(p.n, a) - p.d, db = dot(p.n, b) - p.d; if ((da <= 0 && db >= 0) || (da >= 0 && db <= 0)) { const t = Math.abs(da - db) < 1e-9 ? 0 : da / (da - db); P.push(mistura(a, b, t)); } } }); if (P.length < 3) return null;
    const n = p.n, e1 = Math.abs(n[1]) > 0.98 ? [1, 0, 0] : (() => { const v = [n[2], 0, -n[0]], l = Math.hypot(v[0], v[2]); return [v[0] / l, 0, v[2] / l]; })(), e2 = [n[1] * e1[2] - n[2] * e1[1], n[2] * e1[0] - n[0] * e1[2], n[0] * e1[1] - n[1] * e1[0]];
    const ext = (e) => { let a = 1e9, b = -1e9; P.forEach((v) => { const k = dot(e, v); if (k < a) a = k; if (k > b) b = k; }); return [a, b]; }, x1 = ext(e1), x2 = ext(e2), l1 = x1[1] - x1[0], l2 = x2[1] - x2[0];
    const o = l1 <= l2 ? { fio: e1, av: e2, xf: x1, xa: x2 } : { fio: e2, av: e1, xf: x2, xa: x1 }; o.n = n; o.d = p.d; return o;
  }
  const ptSec = (s, f, a) => [0, 1, 2].map((i) => s.fio[i] * f + s.av[i] * a + s.n[i] * s.d);
  function dividir(view, o, p) {
    const map = view._map, q = pecaDe(o), pl = [r4(p.n[0]), r4(p.n[1]), r4(p.n[2]), r4(p.d)], pl2 = pl.map((v) => -v), LA = limites(facesDe(q)), ang = o.angulo || 0, novos = [];
    [pl, pl2].forEach((k, i) => {
      const nq = { base: q.base, planos: (q.planos || []).concat([k]) }, F = facesDe(nq); if (!F.length) return; const L = limites(F), sep = Math.abs(p.n[1]) > 0.8 ? 0 : 0.006 * (i ? 1 : -1), dx = (L.a[0] + L.b[0]) / 2 - (LA.a[0] + LA.b[0]) / 2 + p.n[0] * sep, dz = (L.a[2] + L.b[2]) / 2 - (LA.a[2] + LA.b[2]) / 2 + p.n[2] * sep, c = Math.cos(ang), s = Math.sin(ang);
      novos.push({ tipo: TIPO, modelo: 'peca', isopor377: nq, x: o.x + dx * c - dz * s, y: o.y + dx * s + dz * c, angulo: ang, piso: o.piso || 0, layerId: o.layerId, elevacao: (+o.elevacao || 0) + (L.a[1] - LA.a[1]), largura: r4(L.b[0] - L.a[0]), profundidade: r4(L.b[2] - L.a[2]), altura: r4(L.b[1] - L.a[1]), nome: 'Peça de isopor' });
    });
    if (novos.length < 2) return null; const M = window.MaoItens; const feitos = novos.map((d) => M.criarObjeto(view, d)); M.tirarObjeto(view, o); return feitos;
  }

  /* ═════════════ janela do corte (3D) ═════════════ */
  let J = null;   /* { view, fio, alvo, dir, inc, f, plano, el } */
  const nosDe = (eng, o) => (window.Desempenho ? Desempenho.nos(eng, o).slice() : (eng._group ? eng._group.children : []).filter((n) => n.userData && n.userData.pick && n.userData.pick.ref === o));
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const cortaveis = (map, fio, alcance) => (map.objects || []).filter((o) => pecaDe(o) && (window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(o, fio) : (o.piso || 0) === (fio.piso || 0)) && Math.max(0, dist(o, fio) - Math.max(+o.largura || 0, +o.profundidade || 0) / 2) < (alcance || 2)).sort((a, b) => dist(a, fio) - dist(b, fio)).slice(0, 12);
  const fioQuentePerto = (map, o) => (map.objects || []).filter((x) => x.tipo === 'maq-corte366' && x.modelo === 'fio' && FC.quente(x) && (window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(x, o) : (x.piso || 0) === (o.piso || 0)) && dist(x, o) < 2.5).sort((a, b) => dist(a, o) - dist(b, o))[0] || null;
  const NOMES = { bloco: 'bloco', bola: 'bola', cilindro: 'cilindro', cone: 'cone', prisma: 'prisma' }, cm = (v) => (v * 100).toFixed(1).replace('.', ',').replace(',0', '');
  const nomePeca = (o) => { const q = pecaDe(o), L = limites(facesDe(q)); return (q.planos && q.planos.length ? 'pedaço de ' : '') + NOMES[q.base.f] + ' ' + [0, 2, 1].map((i) => cm(L.b[i] - L.a[i])).join(' × ') + ' cm'; };
  function fechar() { if (!J) return; const j = J; J = null; if (j.plano) { j.plano.parent && j.plano.parent.remove(j.plano); j.plano.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); } if (j.anim) voltarFio(j.anim); if (j.el) j.el.remove(); }
  /** matriz do objeto (forma de partida → mundo) */
  function matrizDe(eng, map, o, L) { const T = eng.THREE, m = new T.Matrix4().compose(new T.Vector3(o.x, baseY(map, o), o.y), new T.Quaternion().setFromEuler(new T.Euler(0, -(o.angulo || 0), 0)), new T.Vector3(1, 1, 1)); return m.multiply(new T.Matrix4().makeTranslation(-(L.a[0] + L.b[0]) / 2, -L.a[1], -(L.a[2] + L.b[2]) / 2)); }
  function previa() {
    if (!J) return; const { view } = J, eng = view._engine, T = eng.THREE; if (J.plano) { J.plano.parent && J.plano.parent.remove(J.plano); J.plano.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); J.plano = null; }
    const o = (view._map.objects || []).find((x) => x.id === J.alvo), info = J.el.querySelector('[data-info]'), bt = J.el.querySelector('[data-cortar]'); if (!o) { bt.disabled = true; info.textContent = 'Nenhuma peça de isopor a menos de 2 m do cortador.'; return; }
    const q = pecaDe(o), p = planoDe(q, J.dir, J.inc, J.f), s = secao(q, p), larg = s ? s.xf[1] - s.xf[0] : 0, cabe = s && larg <= FC.FIO - 0.004; J.p = p; J.s = s; J.o = o;
    bt.disabled = !cabe; info.textContent = !s ? 'O plano não atravessa a peça.' : 'Partes de ' + cm((p.hi - p.lo) * J.f) + ' e ' + cm((p.hi - p.lo) * (1 - J.f)) + ' cm. ' + (cabe ? 'O fio atravessa ' + cm(larg) + ' cm e avança ' + cm(s.xa[1] - s.xa[0]) + ' cm.' : 'Não cabe: a seção tem ' + cm(larg) + ' cm no lado mais curto e o fio tem ' + cm(FC.FIO) + ' cm. Escolha outra direção.');
    if (!s) return; const g = new T.Group(), fl = 0.012, c = [ptSec(s, s.xf[0] - fl, s.xa[0] - fl), ptSec(s, s.xf[1] + fl, s.xa[0] - fl), ptSec(s, s.xf[1] + fl, s.xa[1] + fl), ptSec(s, s.xf[0] - fl, s.xa[1] + fl)], bg = new T.BufferGeometry(); bg.setAttribute('position', new T.Float32BufferAttribute([].concat(c[0], c[1], c[2], c[0], c[2], c[3]), 3));
    const cor = cabe ? 0xff6a1a : 0x9aa0a6; g.add(new T.Mesh(bg, new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.32, side: T.DoubleSide, depthWrite: false }))); const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute([].concat(...c, c[0]), 3)); const ln = new T.Line(lg, new T.LineBasicMaterial({ color: cor, depthTest: false, transparent: true })); ln.renderOrder = 50; g.add(ln);
    g.matrixAutoUpdate = false; g.matrix.copy(matrizDe(eng, view._map, o, p.L)); g.matrixWorldNeedsUpdate = true; g.userData.semCompilar = true; eng.scene.add(g); J.plano = g;
  }
  function abrir(view, fio, alvo) {
    fechar(); if (document.exitPointerLock) document.exitPointerLock(); const L = cortaveis(view._map, fio); const c = view._container; if (!c) return;
    const el = document.createElement('div'); el.className = 'isopor-corte377'; el.style.cssText = 'position:absolute;right:14px;top:64px;z-index:72;width:270px;max-width:calc(100% - 28px);background:rgba(15,23,42,.95);color:#e2e8f0;border:1px solid #475569;border-radius:10px;padding:10px 12px;font:13px system-ui;box-shadow:0 8px 24px rgba(0,0,0,.45)';
    const est = 'width:100%;box-sizing:border-box;background:#0f172a;color:#e2e8f0;border:1px solid #475569;border-radius:6px;padding:4px';
    el.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><b>🔥 Cortar com o fio quente</b><button type="button" data-x title="Fechar" style="background:none;border:0;color:#e2e8f0;font-size:16px;cursor:pointer">✕</button></div>'
      + '<label style="display:block;margin-bottom:6px">Peça<select data-peca style="' + est + '">' + L.map((o) => '<option value="' + o.id + '">' + nomePeca(o) + '</option>').join('') + '</select></label>'
      + '<label style="display:block;margin-bottom:6px">Direção do corte<select data-dir style="' + est + '"><option value="x">Em pé, atravessado</option><option value="z">Em pé, no comprimento</option><option value="y">Deitado (fatia)</option></select></label>'
      + '<label style="display:block;margin-bottom:6px">Posição <span data-vf>50 %</span><input data-f type="range" min="3" max="97" step="1" value="50" style="width:100%"></label>'
      + '<label style="display:block;margin-bottom:6px">Inclinação <span data-vi>0°</span><input data-inc type="range" min="-60" max="60" step="1" value="0" style="width:100%"></label>'
      + '<div data-info style="font-size:12px;color:#cbd5e1;min-height:32px;margin-bottom:8px"></div><button type="button" data-cortar style="width:100%;background:#ea580c;color:#fff;border:0;border-radius:7px;padding:7px;cursor:pointer;font-weight:600">Passar o fio</button>';
    ['pointerdown', 'mousedown', 'wheel', 'click', 'touchstart'].forEach((t) => el.addEventListener(t, (e) => e.stopPropagation(), { passive: true })); el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.code === 'Escape') fechar(); });
    (c.querySelector('.view3d-wrap') || c).appendChild(el); J = { view, fio, alvo: alvo ? alvo.id : (L[0] && L[0].id), dir: 'x', inc: 0, f: 0.5, el }; if (alvo) el.querySelector('[data-peca]').value = alvo.id;
    el.querySelector('[data-x]').onclick = fechar; const V = (k, ev, fn) => el.querySelector('[data-' + k + ']').addEventListener(ev, (e) => { if (!J || J.anim) return; fn(e.target.value); previa(); });
    V('peca', 'change', (v) => { J.alvo = (J.view._map.objects.find((o) => String(o.id) === v) || {}).id; }); V('dir', 'change', (v) => { J.dir = v; }); V('f', 'input', (v) => { J.f = +v / 100; el.querySelector('[data-vf]').textContent = v + ' %'; }); V('inc', 'input', (v) => { J.inc = +v; el.querySelector('[data-vi]').textContent = v + '°'; });
    el.querySelector('[data-cortar]').onclick = passar; previa();
  }
  /* o cortador vai até a peça, atravessa e volta */
  function passar() {
    if (!J || J.anim || !J.s || !J.o) return; const { view, fio } = J, eng = view._engine, T = eng.THREE; if (!FC.quente(fio)) { toast('🧊 O fio está frio: ligue o cortador antes'); return; }
    editar([fio.id]); const nos = nosDe(eng, fio); if (!nos.length) return; const M = matrizDe(eng, view._map, J.o, J.p.L), s = J.s, w = (f, a) => new T.Vector3(...ptSec(s, f, a)).applyMatrix4(M), mf = (s.xf[0] + s.xf[1]) / 2;
    /* orientação: eixo z do cortador = fio; eixo x = avanço (os braços vêm por trás do fio). Se o avanço apontar para baixo da mesa, inverte */
    let a0 = s.xa[0] - 0.03, a1 = s.xa[1] + 0.012; const vF = new T.Vector3(...s.fio).transformDirection(M); let vA = new T.Vector3(...s.av).transformDirection(M); if (vA.y > 0.5 || (Math.abs(vA.y) <= 0.5 && vA.dot(new T.Vector3().subVectors(w(mf, 0), new T.Vector3(fio.x, 0, fio.y))) < 0)) { vA = vA.negate(); const t = a0; a0 = s.xa[1] + 0.03; a1 = s.xa[0] - 0.012; void t; }
    const vN = new T.Vector3().crossVectors(vF, vA).normalize(), R = new T.Matrix4().makeBasis(vA, vN, vF), qt = new T.Quaternion().setFromRotationMatrix(R);
    J.anim = { eng, t: 0, dur: cl(Math.abs(a1 - a0) / 0.06, 1.2, 6), nos: nos.map(pose), fio, de: w(mf, a0), ate: w(mf, a1), qt, loc: new T.Vector3(0.118, 0.018, 0) }; J.el.querySelector('[data-cortar]').disabled = true; J.el.querySelector('[data-cortar]').textContent = 'Cortando…';
  }
  const pose = (n) => ({ n, p: n.position.clone(), q: n.quaternion.clone(), x: n.position.x, z: n.position.z, ry: n.rotation.y });
  /* o objeto que se mexe sai do assado enquanto anda (o assador refaz a peça: por isso os nós são procurados de novo quando trocam) */
  const editar = (ids) => { try { if (window.Assador && Assador.definirEditando) Assador.definirEditando(ids); } catch (e) { /* ignora */ } };
  const refazer = (A, o) => { if (!A.nos.length || A.nos.some((k) => !k.n.parent)) A.nos = nosDe(A.eng, o).map(pose); };
  function voltarFio(A) { A.nos.forEach((k) => { k.n.position.copy(k.p); k.n.quaternion.copy(k.q); }); editar([]); }
  function quadro(dt) {
    if (R1) quadroRisco(dt); if (!J || !J.anim) return; const A = J.anim, T = A.eng.THREE; A.t += Math.min(dt, 0.1); const ida = 0.6, tot = ida + A.dur, k = cl((A.t - ida) / A.dur, 0, 1), alvo = new T.Vector3().lerpVectors(A.de, A.ate, k), des = A.loc.clone().applyQuaternion(A.qt), u = cl(A.t / ida, 0, 1), uu = u * u * (3 - 2 * u);
    refazer(A, A.fio); A.nos.forEach((q) => { const p = alvo.clone().sub(des); q.n.position.lerpVectors(q.p, p, uu); q.n.quaternion.slerpQuaternions(q.q, A.qt, uu); });
    if (A.t >= tot) { const j = J; voltarFio(A); const v = j.view, o = j.o, p = j.p; J.anim = null; const n = dividir(v, o, p); fechar(); if (n) toast('✂️ Cortado: ' + n.map(nomePeca).join(' e ')); }
  }

  /* ═════════════ compasso ═════════════ */
  let R1 = null;
  const gravar = (view, o) => { try { view._engine.rebuildObjectIncremental(o); } catch (e) { console.warn('[Compasso377]', e); } try { DB.saveMap(view._map); } catch (e) { /* ignora */ } try { if (window.MapView && MapView._externoMudou) MapView._externoMudou(); } catch (e) { /* ignora */ } };
  function abertura(view, o, r) { const v = cl(Math.round(r * 1000) / 1000, FC.RMIN, FC.RMAX); o.compasso377 = Object.assign({}, o.compasso377, { r: v }); gravar(view, o); toast('📐 Abertura do compasso: raio de ' + cm(v) + ' cm', 1600); }
  function riscar(view, o) {
    if (R1) return; editar([o.id]); const eng = view._engine, T = eng.THREE, nos = nosDe(eng, o); if (!nos.length) return; const r = FC.raioC(o), a = o.angulo || 0, yb = baseY(view._map, o), cx = o.x - Math.cos(a) * r / 2, cz = o.y - Math.sin(a) * r / 2;   /* ponta seca = lado −x do compasso */
    const g = FC.anel(T, r, 0.0007), m = new T.Mesh(g, FC.matRisco(T)); m.position.set(cx, yb + 0.0006, cz); m.rotation.y = -a; g.setDrawRange(0, 0); eng.scene.add(m);
    R1 = { view, eng, o, m, r, cx, cz, t: 0, nos: nos.map(pose) };
  }
  function quadroRisco(dt) {
    const S = R1; S.t += Math.min(dt, 0.1); const u = cl(S.t / 2.6, 0, 1), k = u * u * (3 - 2 * u), th = k * TAU, c = Math.cos(th), s = Math.sin(th);
    refazer(S, S.o); S.nos.forEach((q) => { const dx = q.x - S.cx, dz = q.z - S.cz; q.n.position.x = S.cx + dx * c + dz * s; q.n.position.z = S.cz - dx * s + dz * c; q.n.rotation.y = q.ry + th; }); S.m.geometry.setDrawRange(0, Math.floor(160 * k) * 6);
    if (u >= 1) { S.nos.forEach((q) => { q.n.position.x = q.x; q.n.position.z = q.z; q.n.rotation.y = q.ry; }); editar([]); S.eng.scene.remove(S.m); S.m.geometry.dispose(); S.m.material.dispose(); R1 = null; const d = S.r * 2 + 0.0008; MaoItens.criarObjeto(S.view, { tipo: 'risco-compasso377', modelo: 'lapis', x: S.cx, y: S.cz, angulo: S.o.angulo || 0, piso: S.o.piso || 0, layerId: S.o.layerId, elevacao: +S.o.elevacao || 0, largura: d, profundidade: d, altura: 0.001 }); toast('⭕ Circunferência de raio ' + cm(S.r) + ' cm (Ø ' + cm(S.r * 2) + ' cm)'); }
  }

  /* ═════════════ registro ═════════════ */
  (function registrar(n) {
    const CC = window.CatalogoCasa, I = window.Interacao, OC = window.ObjCategorias; if (!CC || !CC.reg || !window.ObjDet || !I || !I.registrar || !ObjDet.REG['maq-corte366'] || !window.EnvironmentTimeSystem) { if (n < 200) setTimeout(() => registrar(n + 1), 300); return; } if (ObjDet.REG[TIPO]) return;
    const mod = {}; Object.keys(FORMAS).forEach((k) => { const q = { base: FORMAS[k][1], planos: FORMAS[k][2] || [] }, L = limites(facesDe(q)); mod[k] = { rotulo: FORMAS[k][0], info: 'Dá para cortar com o fio quente', w: r4(L.b[0] - L.a[0]), d: r4(L.b[2] - L.a[2]), h: r4(L.b[1] - L.a[1]), semProto353: true, build: construir }; });
    mod.peca = { rotulo: 'Peça cortada', w: 0.1, d: 0.1, h: 0.1, semProto353: true, build: construir };
    CC.reg(TIPO, { rotulo: 'Isopor em peças (cubo, cilindro, cone, prismas, meia esfera)', icone: '⬜', cat: 'maquete', modelos: mod, mao: true, nomeMao: 'a peça de isopor' });
    CC.reg('risco-compasso377', { rotulo: 'Circunferência riscada a compasso', icone: '⭕', cat: 'maquete', modelos: { lapis: { rotulo: 'Risco de grafite', w: 0.0808, d: 0.0808, h: 0.001, semProto353: true, build: (P, c) => FC.risco(P, c) } } });
    try { if (window.ObjDocs && ObjDocs.registrar) { ObjDocs.registrar(TIPO, { r: 'Peças de isopor (EPS). No 3D, ligue o cortador a fio quente (E) e escolha “cortar isopor”: dá para cortar em pé, deitado ou inclinado, na posição que quiser. Cada pedaço vira um objeto e pode ser cortado de novo.' }); ObjDocs.registrar('risco-compasso377', { r: 'Risco feito com o compasso. Para apagar, exclua o objeto.' }); } } catch (e) { /* ignora */ }
    const ehFio = (o) => o && o.tipo === 'maq-corte366' && o.modelo === 'fio', ehComp = (o) => o && o.tipo === 'maq-corte366' && o.modelo === 'compasso';
    I.registrar({ id: 'fio-corta377', prioridade: 23, alvo(m, view) { const o = m && m.obj; if (!ehFio(o) || m.dist > 3 || !FC.quente(o)) return null; return { rotulo: 'cortar isopor com o fio quente', executar: () => { if (!cortaveis(view._map, o).length) { toast('Não há peça de isopor a menos de 2 m do cortador. Há blocos, bolas e outras formas em Maquetes.', 4500); return; } abrir(view, o, null); } }; } });
    I.registrar({ id: 'fio-liga377', prioridade: 22, alvo(m, view) { const o = m && m.obj; if (!ehFio(o) || m.dist > 3) return null; const on = FC.quente(o); return { rotulo: on ? 'desligar o cortador (o fio esfria)' : 'ligar o cortador (aquece o fio)', executar: () => { o.fioQuente377 = { on: !on }; gravar(view, o); toast(on ? '🧊 Fio desligado' : '🔥 Fio quente: agora ele corta isopor'); if (on) fechar(); } }; } });
    I.registrar({ id: 'isopor-corta377', prioridade: 22, alvo(m, view) { const o = m && m.obj; if (!o || !pecaDe(o) || m.dist > 3) return null; const f = fioQuentePerto(view._map, o); if (!f) return null; return { rotulo: 'cortar esta peça com o fio quente', executar: () => abrir(view, f, o) }; } });
    I.registrar({ id: 'comp-risca377', prioridade: 23, alvo(m, view) { const o = m && m.obj; if (!ehComp(o) || m.dist > 3 || R1) return null; return { rotulo: 'riscar uma circunferência de raio ' + cm(FC.raioC(o)) + ' cm', executar: () => riscar(view, o) }; } });
    I.registrar({ id: 'comp-abre377', prioridade: 22, alvo(m, view) { const o = m && m.obj; if (!ehComp(o) || m.dist > 3 || R1 || FC.raioC(o) >= FC.RMAX) return null; return { rotulo: 'abrir o compasso 0,5 cm', executar: () => abertura(view, o, FC.raioC(o) + 0.005) }; } });
    I.registrar({ id: 'comp-fecha377', prioridade: 21, alvo(m, view) { const o = m && m.obj; if (!ehComp(o) || m.dist > 3 || R1 || FC.raioC(o) <= FC.RMIN) return null; return { rotulo: 'fechar o compasso 0,5 cm', executar: () => abertura(view, o, FC.raioC(o) - 0.005) }; } });
    EnvironmentTimeSystem.porQuadro.push((dt) => { if (J || R1) quadro(dt || 0.016); });
    /* propriedades: abertura do compasso e fio ligado */
    const D = ObjDet.REG['maq-corte366'], ant = D.painelExtra; D.painelExtra = (o) => (ant ? ant(o) || '' : '') + (ehComp(o) ? '<div class="map-panel-section"><div class="map-panel-section-title">📐 Compasso</div><label class="map-panel-field"><span>Abertura (raio, cm)</span><input type="number" data-comp377 min="1" max="10" step="0.1" value="' + +(FC.raioC(o) * 100).toFixed(1) + '"></label><div style="font-size:11.5px;opacity:.75;margin-top:4px">Ver em 3D: mire e aperte E para riscar a circunferência.</div></div>' : ehFio(o) ? '<div class="map-panel-section"><div class="map-panel-section-title">🔥 Fio quente</div><label class="map-panel-field"><span>Ligado</span><input type="checkbox" data-fio377' + (FC.quente(o) ? ' checked' : '') + '></label><div style="font-size:11.5px;opacity:.75;margin-top:4px">Ver em 3D: com o fio quente, mire e aperte E para cortar as peças de isopor a até 2 m.</div></div>' : '');
    document.addEventListener('change', (e) => { const t = e.target; if (!t || !t.matches || !t.matches('[data-comp377],[data-fio377]')) return; const pn = t.closest('[data-entity-id]'), id = pn && pn.dataset.entityId, V = window.View3D, em3d = V && V._container && V._container.contains(pn), dono = em3d ? V : window.MapView, map = dono && dono._map, o = map && (map.objects || []).find((x) => String(x.id) === id); if (!o) return;
      if (t.matches('[data-comp377]')) { const v = cl((+t.value || 4) / 100, FC.RMIN, FC.RMAX); t.value = +(v * 100).toFixed(1); o.compasso377 = Object.assign({}, o.compasso377, { r: v }); } else o.fioQuente377 = { on: t.checked };
      if (V && V._engine && V._map === map) gravar(V, o); else { try { dono._saveMap ? dono._saveMap() : DB.saveMap(map); } catch (er) { /* ignora */ } } });
  })(0);
  window.IsoporCorte377 = { partida, cortar, facesDe, limites, pecaDe, planoDe, secao, dividir, abrir, fechar, riscar, abertura, FORMAS, get janela() { return J; }, get riscando() { return R1; } };
})();
