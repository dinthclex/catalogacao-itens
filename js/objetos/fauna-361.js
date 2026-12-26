/* js/objetos/fauna-361.js — FLORES E TEIAS (window.Fauna361), [361ª, lote G]; os bichos saíram daqui na [377ª]
 *
 * Pedido da 361ª (trechos): "Deve haver um objeto teia no catálogo de objetos. Deve-se poder definir alguns formatos de teia e os pontos onde vai
 * se fixar na estrutura em que for colocada." · "flores [...] modelos simples que preservem as características de cada um."
 * Pedido da 377ª: "Sobre a fauna, exceto os gatos e os cachorros, refaça todos os modelos." — animais, aves, insetos e aranhas (corpos de peças
 * soltas) foram substituídos por js/objetos/fauna-377-*.js; aqui ficaram as flores, a teia e os lugares onde as aves e os insetos pousam.
 *
 *  • TEIA: orbicular, de funil, em lençol, triangular e irregular, presa a PONTOS DE FIXAÇÃO editáveis (lista no painel e
 *    "📌 Prender nas superfícies" no 3D, que procura paredes/objetos em volta); a aranha posta perto de uma teia vai ao centro dela.
 *  • FLORES: girassol, rosa, margarida, tulipa, orquídea, lírio, hibisco, lavanda e canteiro misto — balançam com a brisa.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, D2R = Math.PI / 180, cl = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v, d) => (Number.isFinite(+v) ? +v : d);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const OD = () => window.ObjDet, hexCss = (c) => '#' + (c >>> 0).toString(16).padStart(6, '0');
  function rnd(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  const semente = (id) => { let h = 7; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return h; };

  /* materiais próprios (cache) */
  const _m = new Map(); function mat(c, k, f) { const kk = k + (c.T.REVISION || ''); if (!_m.has(kk)) { const m = f(); m.userData = Object.assign({}, m.userData, { odCompartilhado: true }); _m.set(kk, m); } return _m.get(kk); }

  /* ══════════════ TEIAS ══════════════ */
  const TEIAS = { orbicular: 'Orbicular (aranha-de-jardim)', funil: 'De funil', lencol: 'Em lençol (horizontal)', triangular: 'Triangular', irregular: 'Irregular (viúva-negra / teia de canto)' };
  const ancorasPadrao = (forma, W, H) => { const R = Math.min(W, H) / 2; if (forma === 'triangular') return [[-W / 2, H, 0], [W / 2, H, 0], [0, 0, 0]]; if (forma === 'lencol') return [[-W / 2, H, -W / 2], [W / 2, H, -W / 2], [W / 2, H, W / 2], [-W / 2, H, W / 2], [0, 0, 0]];
    if (forma === 'funil') return [[-W / 2, H, 0], [W / 2, H, 0], [W / 2, 0, 0], [-W / 2, 0, 0]]; if (forma === 'irregular') return [[-W / 2, H, -W / 4], [W / 2, H, W / 4], [0, H, W / 2], [-W / 2, 0, 0], [W / 2, 0, -W / 4]];
    const out = []; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + 0.3; out.push([Math.cos(a) * R * 1.1, H / 2 + Math.sin(a) * R * 1.1, 0]); } return out; };
  function teia(P, c) {
    const { T, W, H, obj } = c, forma = (obj && obj.forma361) || 'orbicular', A = Array.isArray(obj && obj.ancoras361) && obj.ancoras361.length >= 3 ? obj.ancoras361 : ancorasPadrao(forma, W, H);
    const pos = [], seg = (a, b) => pos.push(a[0], a[1], a[2], b[0], b[1], b[2]), lerp = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u];
    const cen = A.reduce((s, p) => [s[0] + p[0] / A.length, s[1] + p[1] / A.length, s[2] + p[2] / A.length], [0, 0, 0]), r = rnd(semente(forma + A.length));
    if (forma === 'orbicular' || forma === 'triangular' || forma === 'funil') {
      const quadro = A.map((p) => lerp(cen, p, 0.85)); quadro.forEach((p, i) => { seg(p, quadro[(i + 1) % quadro.length]); seg(p, A[i]); });   /* fios de quadro e de ancoragem */
      const nR = forma === 'triangular' ? 6 : 24, raios = []; for (let i = 0; i < nR; i++) { const u = i / nR * quadro.length, i0 = Math.floor(u), f = u - i0; raios.push(lerp(quadro[i0], quadro[(i0 + 1) % quadro.length], f)); }
      raios.forEach((p) => seg(cen, p)); const voltas = forma === 'triangular' ? 6 : 26;
      for (let v = 1; v <= voltas; v++) { const k = 0.12 + 0.86 * v / voltas; for (let i = 0; i < raios.length; i++) seg(lerp(cen, raios[i], k), lerp(cen, raios[(i + 1) % raios.length], k)); }
    } else { const pts = []; for (let i = 0; i < 26; i++) pts.push([cen[0] + (r() - 0.5) * W * 0.8, cen[1] * (0.3 + r() * 0.9), cen[2] + (r() - 0.5) * W * 0.8]); A.forEach((a) => { for (let i = 0; i < 4; i++) seg(a, pts[(r() * pts.length) | 0]); }); for (let i = 0; i < 60; i++) seg(pts[(r() * pts.length) | 0], pts[(r() * pts.length) | 0]); }
    const g = P.sub(0, 0, 0, {}, () => {}); const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    const lm = mat(c, 'teia361', () => new T.LineBasicMaterial({ color: 0xf4f6f8, transparent: true, opacity: 0.75 })); const ls = new T.LineSegments(geo, lm); ls.userData.teia361 = 1; g.add(ls);
    if (forma === 'funil' || forma === 'lencol') { const sm = mat(c, 'teiaS361', () => new T.MeshBasicMaterial({ color: 0xf4f6f8, transparent: true, opacity: 0.28, side: T.DoubleSide, depthWrite: false }));
      if (forma === 'funil') { P.add(new T.CylinderGeometry(W * 0.3, 0.02, W * 0.4, 16, 1, true), sm, 0, cen[1], -W * 0.15, { rx: Math.PI / 2 }); }
      else { const pg = new T.SphereGeometry(W * 0.45, 16, 6, 0, TAU, 0, Math.PI / 3); P.add(pg, sm, 0, H * 0.35, 0, { sy: 0.35 }); } }
    g.userData.centro361 = cen;
  }

  /* ══════════════ FLORES ══════════════ */
  const FLO = { girassol: ['Girassol — 1,8 m', 0.4, 1.8], rosa: ['Roseira com rosas — 0,8 m', 0.5, 0.8], margarida: ['Margaridas — 0,4 m', 0.35, 0.4], tulipa: ['Tulipas — 0,45 m', 0.3, 0.45], orquidea: ['Orquídea no vaso — 0,5 m', 0.25, 0.5], lirio: ['Lírio — 0,7 m', 0.3, 0.7], hibisco: ['Hibisco (arbusto) — 1,5 m', 1.0, 1.5], lavanda: ['Lavanda — 0,6 m', 0.6, 0.6], canteiro: ['Canteiro de flores misto — 1,2 × 0,6 m', 1.2, 0.5] };
  /* [378ª] "partes incoerentes": as pétalas eram elipsoides achatados (vistas de lado, um risco), a rosa eram bolas empilhadas e os arbustos, bolas lisas
     com as flores meio enterradas. Agora cada pétala é uma lâmina curva de verdade (menos triângulos do que antes), com a forma de cada espécie; o arbusto
     tem folhagem com textura, folhas saindo do contorno, caules até o chão, e as flores nascem na superfície, viradas para fora. */
  const FORMA = { redonda: (v) => Math.pow(Math.sin(Math.PI * Math.min(1, 0.1 + v * 0.82)), 0.6), fina: (v) => Math.pow(Math.sin(Math.PI * Math.pow(Math.min(1, v * 0.96 + 0.03), 0.8)), 0.85), larga: (v) => Math.min(1, 0.28 + v * 1.25) * Math.sqrt(Math.max(0.05, 1 - Math.pow(v, 6))) };
  function coroa(T, camadas) {   /* camadas de pétalas em volta do eixo y: {n, L, W, el (inclinação na base), dob (quanto curva até a ponta), forma, concha, r0, y0, giro} */
    const PS = [], UV = [], IX = []; let b = 0; camadas.forEach((c) => { const nv = c.nv || 4, f = FORMA[c.forma || 'redonda'], pts = [[0, 0, c.el]]; let px = 0, py = 0; for (let q = 1; q <= nv; q++) { const a = c.el - (c.dob || 0) * (q - 0.5) / nv; px += Math.cos(a) * c.L / nv; py += Math.sin(a) * c.L / nv; pts.push([px, py, a]); }
      for (let n = 0; n < c.n; n++) { const az = n / c.n * TAU + (c.giro || 0), ca = Math.cos(az), sa = Math.sin(az); for (let q = 0; q <= nv; q++) for (let e = -1; e <= 1; e++) { const w = c.W / 2 * f(q / nv), cc = (c.concha || 0) * Math.abs(e) * w, a = pts[q][2], x = pts[q][0] - Math.sin(a) * cc + (c.r0 || 0), y = pts[q][1] + Math.cos(a) * cc + (c.y0 || 0), z = e * w; PS.push(x * ca - z * sa, y, x * sa + z * ca); UV.push((e + 1) / 2, q / nv); if (q < nv && e < 1) { const k = b + q * 3 + e + 1; IX.push(k, k + 3, k + 1, k + 1, k + 3, k + 4); } } b += (nv + 1) * 3; } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(PS, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setIndex(IX); g.computeVertexNormals(); return g;
  }
  function flor(P, c, k) {
    const { K, T, W, H, D } = c, verde = K.planta(0x3f7a2a), r = rnd(semente(k));
    /* inc = quanto a flor olha para o lado (0 = para cima); dir = para onde */
    const cabeca = (Q, x, y, z, tipo, s, inc, dir) => { inc = inc || 0; dir = dir || 0; const vira = (g) => { g.rotateX(inc); g.rotateY(dir); return g; }, poe = (cam, cor) => Q.add(vira(coroa(T, cam)), typeof cor === 'number' ? K.planta(cor) : cor, x, y, z), torno = (pf, cor) => { const g = new T.LatheGeometry(pf.map((q) => new T.Vector2(q[0] * s, q[1] * s)), 12); Q.add(vira(g), K.planta(cor), x, y, z); };
      if (tipo === 'lavanda') { for (let i = 0; i < 7; i++) Q.esfera(s * (0.15 - i * 0.012), x, y + i * s * 0.15, z, K.plastico(i % 2 ? 0x7a5ac8 : 0x8a6ad8, 0.7), { seg: 6, segV: 4, sy: 0.8 }); return; }
      if (tipo === 'tulipa') { const cor = [0xe03030, 0xf2c400, 0xd060a0][(r() * 3) | 0]; poe([{ n: 3, L: s * 0.95, W: s * 0.72, el: 1.05, dob: -0.85, concha: 0.45, r0: s * 0.03 }, { n: 3, L: s * 0.9, W: s * 0.66, el: 1.15, dob: -0.75, concha: 0.45, r0: s * 0.02, giro: Math.PI / 3 }], cor); return; }
      if (tipo === 'rosa') { const cor = 0xd62850; poe([{ n: 3, L: s * 0.36, W: s * 0.4, el: 1.5, dob: -0.5, concha: 0.7, r0: s * 0.03, y0: s * 0.06, nv: 3 }, { n: 4, L: s * 0.42, W: s * 0.5, el: 1.25, dob: -0.1, concha: 0.55, r0: s * 0.05, y0: s * 0.03, giro: 0.5, nv: 3 }], 0xb81c42); poe([{ n: 5, L: s * 0.48, W: s * 0.56, el: 0.95, dob: 0.45, concha: 0.4, r0: s * 0.05, giro: 0.2 }, { n: 5, L: s * 0.5, W: s * 0.58, el: 0.55, dob: 0.6, concha: 0.3, r0: s * 0.05, y0: -s * 0.02, giro: 0.85 }], cor); poe([{ n: 5, L: s * 0.34, W: s * 0.12, el: -0.15, dob: 0.7, forma: 'fina', r0: s * 0.03, y0: -s * 0.04, nv: 2 }], verde); return; }
      if (tipo === 'hibisco') { poe([{ n: 5, L: s * 0.62, W: s * 0.6, el: 0.6, dob: 0.75, forma: 'larga', concha: -0.12, r0: s * 0.03 }], 0xe03040); torno([[0, 0.75], [0.035, 0.74], [0.022, 0.5], [0.02, 0]], 0xf2a0a8); for (let i = 0; i < 5; i++) { const a = i * 2.4, g = new T.OctahedronGeometry(s * 0.032, 0); g.translate(Math.cos(a) * s * 0.05, s * (0.5 + i * 0.05), Math.sin(a) * s * 0.05); Q.add(vira(g), K.planta(0xf5d020), x, y, z); } torno([[0, 0.02], [0.12, 0.06], [0.07, -0.08], [0, -0.1]], 0x4a8a34); return; }
      if (tipo === 'lirio') { poe([{ n: 3, L: s * 1.05, W: s * 0.42, el: 1.2, dob: 1.25, forma: 'fina', concha: 0.2, r0: s * 0.04, nv: 5 }, { n: 3, L: s * 1.05, W: s * 0.34, el: 1.2, dob: 1.35, forma: 'fina', concha: 0.2, r0: s * 0.04, giro: Math.PI / 3, nv: 5 }], 0xf6efe6); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU, g = new T.CylinderGeometry(s * 0.012, s * 0.012, s * 0.7, 4); g.translate(0, s * 0.35, 0); g.rotateZ(-0.22); g.rotateY(a); Q.add(vira(g), K.planta(0xc9d8a0), x, y, z); const b = new T.OctahedronGeometry(s * 0.045, 0); b.scale(1.6, 0.6, 0.6); b.translate(Math.sin(0.22) * s * 0.7, Math.cos(0.22) * s * 0.7, 0); b.rotateY(a); Q.add(vira(b), K.planta(0xb5541c), x, y, z); } return; }
      if (tipo === 'orquidea') { poe([{ n: 3, L: s * 0.55, W: s * 0.3, el: 0.15, dob: 0.2, forma: 'redonda', concha: 0.15, r0: s * 0.02, giro: Math.PI / 2 }], 0xd89ae4); [0, Math.PI].forEach((a) => poe([{ n: 1, L: s * 0.6, W: s * 0.66, el: 0.25, dob: 0.35, concha: 0.12, r0: s * 0.02, y0: s * 0.02, giro: a - (a ? 0.35 : -0.35) - Math.PI * 0 }], 0xc070d0)); poe([{ n: 1, L: s * 0.34, W: s * 0.26, el: 0.9, dob: 1.6, concha: 0.5, r0: 0, y0: s * 0.03, giro: -Math.PI / 2 }], 0x8a1f6a); return; }
      if (tipo === 'girassol') { poe([{ n: 17, L: s * 0.4, W: s * 0.13, el: 0.25, dob: 0.35, forma: 'fina', concha: 0.2, r0: s * 0.2 }, { n: 17, L: s * 0.36, W: s * 0.13, el: 0.42, dob: 0.3, forma: 'fina', concha: 0.2, r0: s * 0.19, y0: s * 0.015, giro: 0.18 }], 0xf2c400); torno([[0, 0.05], [0.1, 0.075], [0.17, 0.065], [0.215, 0.02], [0.2, -0.02], [0, -0.05]], 0x4a2f16); torno([[0, 0.068], [0.09, 0.09], [0.1, 0.07]], 0x6b4a1e); poe([{ n: 9, L: s * 0.26, W: s * 0.12, el: -0.1, dob: -0.5, forma: 'fina', r0: s * 0.14, y0: -s * 0.03, nv: 2 }], verde); return; }
      poe([{ n: 13, L: s * 0.42, W: s * 0.17, el: 0.12, dob: 0.2, forma: 'redonda', concha: 0.12, r0: s * 0.09, nv: 3 }], 0xf8f8f4); torno([[0, 0.1], [0.08, 0.085], [0.13, 0.03], [0.1, -0.02], [0, -0.03]], 0xf2c400); };
    const folhas = (Q, h, s, n) => Q.add(coroa(T, Array.from({ length: n }, (_, i) => ({ n: 1, L: s * (0.95 - i * 0.12), W: s * 0.36, el: 0.9 - i * 0.1, dob: 0.9, forma: 'fina', concha: 0.25, y0: h * (0.12 + i * 0.5 / n), giro: i * 2.4 }))), verde, 0, 0, 0);
    const haste = (x, z, h, tipo, s, inc) => { const g = P.sub(x, 0, z, {}, (Q) => { Q.cil(Math.max(0.002, s * 0.03), Math.max(0.003, s * 0.045), h, 0, h / 2, 0, verde, { seg: 5 }); folhas(Q, h, tipo === 'girassol' ? s * 0.85 : Math.max(s * 1.3, h * 0.3), tipo === 'girassol' ? 6 : tipo === 'margarida' || tipo === 'lavanda' ? 4 : 3); cabeca(Q, 0, h, 0, tipo, s, tipo === 'girassol' ? 1.05 : tipo === 'lirio' ? 0.75 : tipo === 'margarida' ? 0.3 + r() * 0.3 : 0, tipo === 'girassol' ? 0 : r() * TAU); }); g.rotation.z = inc || 0; g.userData.balanco361 = { f: r() * TAU, base: inc || 0 }; };
    if (k === 'girassol') { haste(0, 0, H * 0.92, 'girassol', H * 0.18, 0.05); return; }
    if (k === 'hibisco' || k === 'rosa') {
      const fol = K.textura('arbusto361', (g, w, h) => { const q = rnd(77); g.fillStyle = '#24481d'; g.fillRect(0, 0, w, h); const cs = ['#2f6a2a', '#3c7f33', '#4b9440', '#2a5a26', '#5da34a']; for (let i = 0; i < 420; i++) { const x = q() * w, y = q() * h, a = q() * 6.28, t = 5 + q() * 5; g.fillStyle = cs[(q() * 5) | 0]; for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { g.beginPath(); g.ellipse(x + dx, y + dy, t, t * 0.5, a, 0, 6.29); g.fill(); } } }, 128, 128, { roughness: 0.85 });
      const tufos = [], tr = K.madeira ? K.madeira(0x5b4630) : verde; for (let i = 0; i < 7; i++) { const a = i / 6 * TAU + r() * 0.5, d = i === 6 ? 0 : W * (0.17 + r() * 0.07); tufos.push([Math.cos(a) * d, H * (i === 6 ? 0.72 : 0.4 + (i % 3) * 0.12), Math.sin(a) * d]); }
      tufos.forEach((q, n) => { const g = new T.SphereGeometry(1, 9, 7), p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), v = Math.sin(Math.round(x * 90) * 12.99 + Math.round(y * 90) * 78.2 + Math.round(z * 90) * 37.7 + n * 5) * 43758.5, f = 0.88 + (v - Math.floor(v)) * 0.24; p.setXYZ(i, x * f * W * 0.26, y * f * H * 0.21, z * f * W * 0.26); uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 1.6); } g.computeVertexNormals(); P.add(g, fol, q[0], q[1], q[2]); });
      for (let i = 0; i < 4; i++) { const q = tufos[i * 2 % 7]; P.tubo([[(i % 2 - 0.5) * W * 0.08, 0, (i > 1 ? 1 : -1) * W * 0.04], [q[0] * 0.5, H * 0.2, q[2] * 0.5], [q[0], q[1], q[2]]], H * 0.012, tr, { curvo: true, seg: 5 }); }
      const pele = (q, a, e, f) => [q[0] + Math.cos(a) * Math.cos(e) * W * 0.26 * f, q[1] + Math.sin(e) * H * 0.21 * f, q[2] + Math.sin(a) * Math.cos(e) * W * 0.26 * f];
      /* [378ª] "faces desnecessárias": um quarto das flores e folhas caía dentro do tufo vizinho, escondido; agora procura um lugar que apareça */
      const livre = (q, f, sorte) => { let o, a, e; for (let t = 0; t < 12; t++) { [a, e] = sorte(t); o = pele(q, a, e, f); if (!tufos.some((u) => u !== q && ((o[0] - u[0]) / (W * 0.26)) ** 2 + ((o[1] - u[1]) / (H * 0.21)) ** 2 + ((o[2] - u[2]) / (W * 0.26)) ** 2 < 1)) break; } return [o, a, e]; };
      const fs = []; for (let i = 0; i < 54; i++) { const q = tufos[i % 7], [o, a, e] = livre(q, 0.94, () => [Math.atan2(q[2], q[0]) + (r() - 0.5) * 2.6, -0.4 + r() * 1.5]), g = coroa(T, [{ n: 1, L: H * 0.075, W: H * 0.045, el: e + 0.3, dob: 0.8, forma: 'redonda', concha: 0.3, nv: 2 }]); g.rotateY(-a); g.translate(o[0], o[1], o[2]); fs.push(g); } fs.forEach((g, i) => P.add(g, K.planta(i % 3 ? 0x3c7f33 : 0x55994a), 0, 0, 0));   /* folhas no contorno */
      const nf = k === 'rosa' ? 9 : 8; for (let i = 0; i < nf; i++) { const q = tufos[(6 - i % 7 + 7) % 7], [o, a, e] = livre(q, 1.0, (t) => [i * 2.399 + t * 0.7, 0.35 + r() * 0.7]), g = P.sub(o[0], o[1], o[2], {}, (Q) => cabeca(Q, 0, 0, 0, k, H * (k === 'rosa' ? 0.125 : 0.12), Math.PI / 2 - e, Math.PI / 2 - a)); g.userData.balanco361 = { f: r() * TAU, base: 0 }; } return;
    }
    if (k === 'orquidea') { const top = H * 0.96; P.torno([[0, 0], [0.055, 0], [0.07, 0.1], [0.078, 0.11], [0.072, 0.115], [0.064, 0.1], [0, 0.1]], 0, 0, 0, K.plastico(0xf4f4f0), { seg: 18 }); P.add(coroa(T, [{ n: 4, L: 0.15, W: 0.06, el: 0.75, dob: 1.1, forma: 'redonda', concha: 0.25, y0: 0.1, r0: 0.004 }]), verde, 0, 0, 0);
      const g = P.sub(0, 0, 0, {}, (Q) => { const pt = [[0.005, 0.1, 0], [0.0, H * 0.45, 0], [0.02, H * 0.78, 0], [0.075, top, 0], [0.15, H * 0.92, 0]]; Q.tubo(pt, 0.0024, verde, { curvo: true, seg: 5 }); const cv = new T.CatmullRomCurve3(pt.map((q) => new T.Vector3(q[0], q[1], q[2]))); [0.56, 0.68, 0.79, 0.9, 1].forEach((u, i) => { const q = cv.getPoint(u); cabeca(Q, q.x + 0.004, q.y - 0.004, (i % 2 ? 1 : -1) * 0.008, 'orquidea', 0.062 - i * 0.004, Math.PI / 2 - 0.15, (i % 2 ? 0.35 : -0.35)); }); }); g.userData.balanco361 = { f: r() * TAU, base: 0 }; return; }
    const tipos = k === 'canteiro' ? ['tulipa', 'margarida', 'lavanda', 'rosa'] : [k], n = k === 'canteiro' ? 22 : 7;
    if (k === 'canteiro') P.caixa(W, 0.08, D, 0, 0.04, 0, K.plastico(0x5a3a22, 0.95));
    for (let i = 0; i < n; i++) { const tp = tipos[i % tipos.length]; haste((r() - 0.5) * W * 0.85, (r() - 0.5) * (k === 'canteiro' ? D : W) * 0.85, H * (0.7 + r() * 0.3), tp, tp === 'lavanda' ? 0.05 : 0.07, (r() - 0.5) * 0.25); }
  }

  /* ══════════════ RUNTIME ══════════════ */
  const ST = { ent: [], ult: 0, t: 0 };
  const mapa = () => { const V = window.View3D; return (V && V._map) || (window.MapView && MapView._map) || null; };
  const hora = () => { try { return window.TimeManager && TimeManager.hora ? TimeManager.hora() : 12; } catch (e) { return 12; } };
  const noite = () => { const h = hora(); return h < 6 || h >= 18.5; };
  /** Onde uma ave pode pousar num raio de 40 m (coordenadas do mundo). [377ª] Na janela, o ponto fica em cima da alvenaria do vão (antes ficava 8 cm
   *  para fora da parede, no ar) e do lado em que a ave está (de = [x, y, z]); na árvore, a altura é acertada depois na folhagem de verdade. */
  function poleiros(o, de) {
    const m = mapa(); if (!m) return []; const out = [], ox = de ? de[0] : num(o.x, 0), oz = de ? de[2] : num(o.y, 0);
    (m.janelas || []).forEach((j) => { const w = (m.walls || []).find((x) => x.id === j.parentWallId); if (!w) return; const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1) || 1, t = cl(num(j.posAoLongoDaParede, L / 2) / L, 0, 1), nx = -(w.y2 - w.y1) / L, nz = (w.x2 - w.x1) / L, X = w.x1 + (w.x2 - w.x1) * t, Z = w.y1 + (w.y2 - w.y1) * t, s = (ox - X) * nx + (oz - Z) * nz >= 0 ? 1 : -1, e = Math.max(0.02, num(w.espessura, 0.15) / 2 - 0.03), la = (Math.random() - 0.5) * num(j.largura, 1) * 0.7;
      const x = X + nx * e * s + (w.x2 - w.x1) / L * la, z = Z + nz * e * s + (w.y2 - w.y1) / L * la; if (Math.hypot(x - ox, z - oz) < 40) out.push({ x, y: num(j.alturaPeitoril, 1), z, h: Math.atan2(-nz * s, nx * s), tipo: 'janela' }); });
    (m.objects || []).forEach((a) => { if (!/arvore|tree|palmeira|ipe-|pinheiro/.test(a.tipo || '')) return; const x = num(a.x, 0), z = num(a.y, 0); if (Math.hypot(x - ox, z - oz) > 40) return; const b = num(a.elevacao, 0), h = num(a.altura, 6) + b, rr = num(a.largura, 4) * 0.28 * Math.sqrt(Math.random()), an = Math.random() * TAU; out.push({ x: x + Math.cos(an) * rr, y: h * 0.86, z: z + Math.sin(an) * rr, base: b, id: a.id, tipo: 'arvore' }); });
    return out;
  }
  const flores = (o) => { const m = mapa(); if (!m) return []; const ox = num(o.x, 0), oz = num(o.y, 0); return (m.objects || []).filter((a) => a.tipo === 'flor361' && Math.hypot(num(a.x, 0) - ox, num(a.y, 0) - oz) < 25).map((a) => { const b = num(a.elevacao, 0), h = num(a.altura, 0.5); return { id: a.id, x: num(a.x, 0), y: b + h * 0.9, z: num(a.y, 0), base: b, topo: b + h, r: num(a.largura, 0.3) * 0.42 }; }); };
  function scan(eng) {
    const m = mapa(); ST.ent = []; if (!m || !eng || !eng._group) return; const fl = new Set(); (m.objects || []).forEach((o) => { if (o.tipo === 'flor361') fl.add(o.id); }); if (!fl.size) return;
    eng._group.children.forEach((r) => { if (!r.userData || !fl.has(r.userData.odObjId)) return; const bal = []; r.traverse((x) => { if (x.userData && x.userData.balanco361) bal.push(x); }); if (bal.length) ST.ent.push({ root: r, bal }); });
  }
  const balancar = (e) => e.bal.forEach((g) => { const u = g.userData.balanco361; g.rotation.z = u.base + Math.sin(ST.t * 1.3 + u.f) * 0.05 + Math.sin(ST.t * 2.9 + u.f * 2) * 0.02; });
  function quadro(dt, view, eng) {
    if (!eng || !eng._group) return; ST.t += Math.min(dt || 0.016, 0.1); if (ST.t - ST.ult > 0.6 || !ST.ult) { ST.ult = ST.t; scan(eng); } if (!ST.ent.length) return; const cam = eng.camera3 || eng.camera, cp = cam && cam.position;
    ST.ent.forEach((e) => { if (e.root.parent && (!cp || Math.hypot(cp.x - e.root.position.x, cp.z - e.root.position.z) < 25)) balancar(e); });
  }
  (function gancho(k) { const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { if (k < 200) setTimeout(() => gancho(k + 1), 300); return; } if (E._fa361) return; E._fa361 = true; E.porQuadro.push((dt, view, eng) => { try { quadro(dt, view, eng); } catch (e) { /* ignora */ } }); })(0);

  /* ══════════════ painéis e registro ══════════════ */
  (function registrar(n) {
    const O = OD(); if (!O || !O.registrar) { if (n < 200) setTimeout(() => registrar(n + 1), 300); return; } if (O.REG.teia361) return;
    const modT = {}; Object.keys(TEIAS).forEach((k) => { modT[k] = { rotulo: 'Teia ' + TEIAS[k].toLowerCase(), w: 0.5, d: k === 'lencol' ? 0.5 : 0.1, h: 0.5, semProto353: true, build: (P, c) => teia(P, Object.assign({}, c, { obj: Object.assign({}, c.obj, { forma361: k }) })) }; });
    O.registrar('teia361', { rotulo: 'Teia de aranha (formatos e pontos de fixação)', padrao: 'orbicular', icone: '🕸️', modelos: modT,
      painelExtra: (obj) => { const k = OD().modeloDe(obj), m = OD().REG.teia361.modelos[k], A = Array.isArray(obj.ancoras361) && obj.ancoras361.length >= 3 ? obj.ancoras361 : ancorasPadrao(k, obj.largura || m.w, obj.altura || m.h);
        return '<div class="map-panel-section fa361"><div style="font-weight:600;font-size:12px">📍 Pontos de fixação (cm, a partir do centro da base)</div>' + A.map((p, i) => '<div style="display:flex;gap:3px;align-items:center;font-size:11px">' + (i + 1) + ' ' + ['x', 'y', 'z'].map((ax, j) => '<input type="number" step="1" class="fa361-anc" data-i="' + i + '" data-j="' + j + '" value="' + Math.round(p[j] * 100) + '" style="width:58px" title="' + ax + '">').join('') + '</div>').join('')
          + '<div style="display:flex;gap:4px;margin-top:4px;flex-wrap:wrap"><button type="button" class="fa361-mais">➕ Ponto</button><button type="button" class="fa361-menos">➖ Ponto</button><button type="button" class="fa361-reset">↺ Padrão</button><button type="button" class="fa361-prender" title="No 3D: procura paredes e objetos em volta e prende os pontos neles">📌 Prender nas superfícies</button></div></div>'; },
      wireExtra: (panel, obj, ctx, salvar) => { const k = OD().modeloDe(obj), m = OD().REG.teia361.modelos[k], atual = () => (Array.isArray(obj.ancoras361) && obj.ancoras361.length >= 3 ? obj.ancoras361 : ancorasPadrao(k, obj.largura || m.w, obj.altura || m.h)).map((p) => p.slice());
        panel.querySelectorAll('.fa361-anc').forEach((inp) => inp.addEventListener('change', () => { const A = atual(); A[+inp.dataset.i][+inp.dataset.j] = (+inp.value || 0) / 100; salvar({ ancoras361: A }); }));
        const bt = (s, f) => { const b = panel.querySelector(s); if (b) b.onclick = f; };
        bt('.fa361-mais', () => { const A = atual(); const p = A[A.length - 1]; A.push([p[0] * -0.8, p[1], p[2] * -0.8 + 0.05]); salvar({ ancoras361: A }); });
        bt('.fa361-menos', () => { const A = atual(); if (A.length > 3) A.pop(); salvar({ ancoras361: A }); });
        bt('.fa361-reset', () => salvar({ ancoras361: undefined }));
        bt('.fa361-prender', () => { const A = prenderTeia(obj, atual()); if (A) salvar({ ancoras361: A }); }); } });
    const modF = {}; Object.keys(FLO).forEach((k) => { const [rot, w, h] = FLO[k]; modF[k] = { rotulo: rot, w, d: k === 'canteiro' ? 0.6 : w, h, build: (P, c) => flor(P, c, k) }; modF[k + '-filhote'] = { rotulo: rot.split(' —')[0] + ' — muda', w: w * 0.4, d: (k === 'canteiro' ? 0.6 : w) * 0.4, h: h * 0.35, build: (P, c) => flor(P, c, k) }; });
    O.registrar('flor361', { rotulo: 'Flor (girassol, rosa, margarida, tulipa, orquídea, lírio, hibisco, lavanda, canteiro)', padrao: 'margarida', icone: '🌼', modelos: modF });
  })(0);
  /* "📌 Prender nas superfícies": raios do centro da teia na direção de cada ponto; o 1º obstáculo (parede/objeto, menos a própria teia) a ≤ 2 m vira o ponto */
  function prenderTeia(obj, A) {
    const V = window.View3D, eng = V && V._engine, T = window.THREE; if (!eng || !eng._ready || !T) { try { Utils.toast('Abra o "Ver em 3D" para prender a teia nas superfícies.', { type: 'error' }); } catch (e) { /* ignora */ } return null; }
    let raiz = null; eng._group.children.forEach((r) => { if (r.userData && r.userData.odObjId === obj.id) raiz = r; }); if (!raiz) return null;
    const alvos = []; eng._group.traverse((x) => { if (x.isMesh && x.visible && !x.userData.semPick) { let p = x; while (p && p !== raiz) p = p.parent; if (p !== raiz) alvos.push(x); } });
    const cen = A.reduce((s, p) => [s[0] + p[0] / A.length, s[1] + p[1] / A.length, s[2] + p[2] / A.length], [0, 0, 0]), o = raiz.localToWorld(new T.Vector3(cen[0], cen[1], cen[2])), rc = new T.Raycaster(); let n = 0;
    const out = A.map((p) => { const w = raiz.localToWorld(new T.Vector3(p[0], p[1], p[2])), dir = w.clone().sub(o).normalize(); rc.set(o, dir); rc.far = 2; const h = rc.intersectObjects(alvos, false)[0]; if (!h) return p; n++; const l = raiz.worldToLocal(h.point.clone()); return [l.x, l.y, l.z]; });
    try { Utils.toast(n ? '📌 ' + n + ' ponto(s) presos nas superfícies em volta.' : 'Nenhuma superfície a menos de 2 m na direção dos pontos.', { type: n ? 'info' : 'error' }); } catch (e) { /* ignora */ }
    return n ? out : null;
  }
  window.Fauna361 = { TEIAS, FLO, ST, quadro, scan, poleiros, flores, ancorasPadrao, prenderTeia, noite };
})();
