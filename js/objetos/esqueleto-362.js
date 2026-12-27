/* js/objetos/esqueleto-362.js — [362ª, lote F] ANIMAIS, AVES E ÁRVORES COM ESQUELETO; ROTINAS DAS AVES; ANIMAIS E ROBÔS SEM ATRAVESSAR
 * PAREDES E MÓVEIS (window.Esqueleto362).
 *
 * Pedidos (verbatim):
 *  • "Animais e árvores devem ter esqueleto não ser apenas estilizados. Sobre os animais os membros devem ir até o corpo, para não ficar partes
 *    voando ou partes sem pele ou articulação."
 *  • "Sobre os Animais e robôs atravessam paredes e móveis, deve ter opção para isso, por padrão habilitada para que não atravessem paredes e
 *    móveis."
 *  • "Sobre a fauna, detalhe mais os seres. Não deixe membros voando, mas sim unidos ao corpo de cada um. Pesquise sobre modelos lowpoly com as
 *    características preservadas de cada animal [...]. Os pássaros devem ter diversas rotinas de animação, não apenas movimentos robóticos."
 *  • "Sobre a flora, detalhe mais os modelos. Pesquise sobre modelo lowpoly que preservam as principais características de cada espécie."
 *
 * [377ª] "refaça todos os modelos": os corpos dos animais e das aves saíram daqui e foram refeitos do zero em js/objetos/fauna-377-*.js.
 *
 * COMO É FEITO (o mesmo princípio dos modelos "rigged" low poly — malha + ossos: THREE.Bone + THREE.SkinnedMesh):
 *  • ÁRVORES: tronco, galhos e folhagem numa pele com ossos (tronco em 3 segmentos, cada galho principal com base e meio); a folhagem pertence
 *    ao osso do galho — balança ao vento com o galho, sem copa "solta". Formas por espécie (da 361ª): cônica em verticilos (pinus/araucária),
 *    em camadas horizontais (cedro-do-líbano), tronco retorcido em duas pernas (oliveira), umbela (copa achatada no alto), oval, florida
 *    (ipê) e arredondada; árvore urbana (comum, ipê) e palmeira (tronco em anéis curvado, folhas em leque, cada folha com osso).
 *  • COLISÃO (Configurações 3D, padrão LIGADA): bloqueado() diz se um passo atravessa parede (fora do vão das portas) ou entra num móvel; os
 *    bichos perguntam antes de andar. Robôs: o passo que atravessaria uma parede fora de uma porta é desfeito e a rota é recalculada.
 *  • Opções: árvores com esqueleto, balanço ao vento e colisão (Configurações 3D; vale ao abrir o Ver em 3D de novo).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v, d) => (Number.isFinite(+v) ? +v : d);
  const sst = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const OD = () => window.ObjDet;
  function rnd(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  const semente = (id) => { let h = 7; for (let i = 0; i < String(id).length; i++) h = (h * 31 + String(id).charCodeAt(i)) >>> 0; return h; };
  const hexCss = (c) => '#' + (c >>> 0).toString(16).padStart(6, '0');

  /* ═════════════ configuração ═════════════ */
  const CFG_PAD = { arvores: true, vento: true, colisao: true };
  let CFG = Object.assign({}, CFG_PAD); try { CFG = Object.assign(CFG, JSON.parse(localStorage.getItem('esq362') || '{}')); } catch (e) { /* ignora */ }
  const gravarCfg = () => { try { localStorage.setItem('esq362', JSON.stringify(CFG)); } catch (e) { /* ignora */ } };

  /* ═════════════ construtor de pele com ossos ═════════════ */
  class Pele {
    constructor(T) { this.T = T; this.ossos = []; this.porMat = new Map(); this._m = new T.Matrix4(); this._v = new T.Vector3(); }
    osso(nome, pai, x, y, z, ud) {
      const b = new this.T.Bone(); b.name = nome; b.userData.wp = new this.T.Vector3(x, y, z); b.userData.i = this.ossos.length;
      if (pai) { b.position.set(x - pai.userData.wp.x, y - pai.userData.wp.y, z - pai.userData.wp.z); pai.add(b); } else b.position.set(x, y, z);
      if (ud) Object.assign(b.userData, ud); this.ossos.push(b); return b;
    }
    /** geometria já no lugar (espaço do modelo); osso a (e b com peso fB(v) ∈ [0,1]) */
    add(geo, mat, a, b, fB) {
      const T = this.T; let g = geo.index ? geo.toNonIndexed() : geo; if (geo.index) geo.dispose();
      if (!g.attributes.normal) g.computeVertexNormals(); const n = g.attributes.position.count;
      if (!g.attributes.uv) g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(n * 2), 2));
      Object.keys(g.attributes).forEach((k) => { if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k); });
      const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), v = this._v, pos = g.attributes.position;
      for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, i); const wb = b && fB ? cl(fB(v), 0, 1) : 0; si[i * 4] = a.userData.i; si[i * 4 + 1] = b ? b.userData.i : a.userData.i; sw[i * 4] = 1 - wb; sw[i * 4 + 1] = wb; }
      g.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4));
      if (!this.porMat.has(mat)) this.porMat.set(mat, []); this.porMat.get(mat).push(g); return g;
    }
    /** cilindro (cone) de p (raio r1) a q (raio r2) */
    cil(p, q, r1, r2, mat, a, b, fB, seg) {
      const T = this.T, dir = new T.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]), L = dir.length() || 1e-4; const g = new T.CylinderGeometry(r2, r1, L, seg || 8, 2, false);
      g.translate(0, L / 2, 0); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize())); g.translate(p[0], p[1], p[2]); return this.add(g, mat, a, b, fB);
    }
    /** elipsoide */
    elip(x, y, z, sx, sy, sz, mat, a, b, fB, o) {
      o = o || {}; const T = this.T, g = o.ico ? new T.IcosahedronGeometry(1, o.ico === 2 ? 1 : 0) : new T.SphereGeometry(1, o.seg || 12, o.segV || 8);
      if (o.jit) { const p = g.attributes.position, sd = Math.floor(o.jit() * 1e5), h = (x, y, z, k) => { const v = Math.sin(Math.round(x * 997) * 12.9898 + Math.round(y * 991) * 78.233 + Math.round(z * 983) * 37.719 + sd * 0.013 + k * 4.1) * 43758.5453; return v - Math.floor(v) - 0.5; };   /* mesmo deslocamento para o mesmo vértice em todos os triângulos (sem frestas) */
        for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + h(x, y, z, 0) * 0.38; p.setXYZ(i, x * f, y * f, z * f); } }
      g.scale(sx, sy, sz); if (o.rx || o.ry || o.rz) g.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(o.rx || 0, o.ry || 0, o.rz || 0))); g.translate(x, y, z); return this.add(g, mat, a, b, fB);
    }
    /** tubo por pontos */
    tubo(pts, r, mat, a, b, fB, seg) { const T = this.T, cv = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2]))); return this.add(new T.TubeGeometry(cv, Math.max(4, pts.length * 4), r, seg || 6, false), mat, a, b, fB); }
    finalizar() {
      const T = this.T, g = new T.Group(); g.name = 'esqueleto362';
      this.ossos.forEach((b) => { if (!b.parent) g.add(b); }); g.updateMatrixWorld(true);
      const sk = new T.Skeleton(this.ossos);
      this.porMat.forEach((lista, mat) => {
        let n = 0; lista.forEach((q) => { n += q.attributes.position.count; }); const geo = new T.BufferGeometry(), A = {};
        ['position', 'normal', 'uv', 'skinIndex', 'skinWeight'].forEach((k) => { const it = lista[0].attributes[k].itemSize, arr = k === 'skinIndex' ? new Uint16Array(n * it) : new Float32Array(n * it); let o = 0; lista.forEach((q) => { arr.set(q.attributes[k].array, o); o += q.attributes[k].array.length; q.attributes[k].array = null; }); A[k] = k === 'skinIndex' ? new T.Uint16BufferAttribute(arr, it) : new T.Float32BufferAttribute(arr, it); geo.setAttribute(k, A[k]); });
        lista.forEach((q) => q.dispose());
        const sm = new T.SkinnedMesh(geo, mat); sm.bind(sk, new T.Matrix4()); sm.castShadow = true; sm.receiveShadow = true; sm.userData.esq362 = true; g.add(sm);
      });
      g.userData.esq362 = { n: this.ossos.length }; return g;
    }
  }

  /* ═════════════ ÁRVORES ═════════════ */
  function casca(K, id, cor) {
    return K.textura('casca362' + id, (g, w, h) => { const rr = rnd(semente(id) + 9); g.fillStyle = hexCss(cor || 0x5a4a3c); g.fillRect(0, 0, w, h);
      for (let i = 0; i < 60; i++) { g.strokeStyle = 'rgba(20,15,10,' + (0.2 + rr() * 0.35) + ')'; g.lineWidth = 1 + rr() * 3; const x = rr() * w; g.beginPath(); g.moveTo(x, 0); let xx = x; for (let y = 0; y <= h; y += 12) { xx += (rr() - 0.5) * 6; g.lineTo(xx, y); } g.stroke(); }
      for (let i = 0; i < 140; i++) { g.fillStyle = rr() < 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.1)'; g.fillRect(rr() * w, rr() * h, 2 + rr() * 6, 4 + rr() * 14); } }, 128, 256, { roughness: 0.95 });
  }
  /** forma: 'arredondada'|'oval'|'umbela'|'florida'|'conica'|'camadas'|'oliveira' */
  function arvoreEsq(P, c, e) {
    const { K, T, W, H } = c, sk = new Pele(T), r = rnd(semente(e.id) + 1), cs = casca(K, e.id, e.tronco), folha = K.pintado(e.copa || 0x3e7a2e), Rh = W / 2;
    const obj = c.obj || {}, floresOn = e.forma === 'florida' ? obj.floracao361 !== false : !!(e.flor && obj.floracao361), flor = e.flor ? K.pintado(e.flor) : null;
    const blob = (x, y, z, rx, ry, rz, mt, b) => sk.elip(x, y, z, rx, ry, rz, mt, b, null, null, { ico: 2, jit: r });
    const conica = e.forma === 'conica', camadas = e.forma === 'camadas', oliv = e.forma === 'oliveira', umb = e.forma === 'umbela', oval = e.forma === 'oval';
    const yT = conica ? H * 0.96 : camadas ? H * 0.75 : umb ? H * 0.72 : oval ? H * 0.38 : oliv ? H * 0.45 : H * 0.46, r0 = H * (conica ? 0.017 : umb ? 0.026 : 0.03), rTop = H * (conica ? 0.004 : 0.013);
    /* tronco: 3 ossos (base, meio, alto) */
    const t0 = sk.osso('tronco0', null, 0, 0, 0, { vento362: { amp: 0.004, f: 0 } }), y1 = yT * 0.45, y2 = yT * 0.85, lean = oliv ? Rh * 0.15 : (r() - 0.5) * H * 0.02;
    const t1 = sk.osso('tronco1', t0, lean * 0.4, y1, 0, { vento362: { amp: 0.012, f: 0.5 } }), t2 = sk.osso('tronco2', t1, lean, y2, 0, { vento362: { amp: 0.02, f: 1.1 } });
    const segT = (pa, pb, ra, rb, ba, bb, ya, yb) => sk.cil(pa, pb, ra, rb, cs, ba, bb, (v) => sst(ya, yb, v.y), 10);
    sk.cil([0, -0.05, 0], [0, H * 0.06, 0], r0 * 1.9, r0 * 1.05, cs, t0, null, null, 10);   /* colo da raiz */
    if (umb) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.4; sk.cil([Math.cos(a) * r0 * 3, 0, Math.sin(a) * r0 * 3], [0, H * 0.08, 0], r0 * 0.5, r0 * 0.2, cs, t0, null, null, 4); }   /* sapopemas */
    if (oliv) { [[-1, 0.3], [1, -0.2]].forEach(([sx, sz]) => { sk.tubo([[sx * r0, 0, sz * r0], [sx * Rh * 0.12, y1 * 0.6, sz * Rh * 0.1], [lean * 0.4 + sx * Rh * 0.1, y1, sz * Rh * 0.12], [lean + sx * Rh * 0.08, y2, sz * Rh * 0.1], [lean + sx * Rh * 0.2, yT, sz * Rh * 0.15]], r0 * 0.75, cs, t0, t1, (v) => sst(y1 * 0.6, y1 * 1.2, v.y), 8); }); }
    else { segT([0, 0, 0], [lean * 0.4, y1, 0], r0, (r0 + rTop) / 2 * 1.1, t0, t1, y1 * 0.7, y1 * 1.05); segT([lean * 0.4, y1, 0], [lean, y2, 0], (r0 + rTop) / 2 * 1.1, rTop * 1.2, t1, t2, y2 * 0.85, y2 * 1.02); segT([lean, y2, 0], [lean, yT + H * 0.04, 0], rTop * 1.2, rTop * 0.6, t2, t2, 0, 1); }
    const ossoPorAltura = (y) => (y < y1 ? t0 : y < y2 ? t1 : t2);
    if (conica) {   /* verticilos de galhos curtos e caídos + saias de agulhas, do terço de baixo ao topo */
      const n = 8; for (let i = 0; i < n; i++) { const u = i / (n - 1), y = H * (0.3 + u * 0.66), rr = Rh * (1 - u * 0.88) + Rh * 0.05, b = ossoPorAltura(y);
        for (let k = 0; k < 5; k++) { const a = k / 5 * TAU + i; sk.cil([lean * (y / yT), y, 0], [Math.cos(a) * rr * 0.9, y - rr * 0.18, Math.sin(a) * rr * 0.9], rTop * 1.2, rTop * 0.4, cs, b, null, null, 5); }
        const g = new T.ConeGeometry(rr, H * 0.16, 9, 1, true); const p = g.attributes.position; for (let q = 0; q < p.count; q++) p.setY(q, p.getY(q) + (r() - 0.5) * H * 0.012); g.translate(lean * (y / yT), y + H * 0.02, 0); sk.add(g, folha, b);
        const g2 = new T.ConeGeometry(rr * 0.98, H * 0.02, 9, 1, false); g2.rotateX(Math.PI); g2.translate(lean * (y / yT), y - H * 0.06, 0); sk.add(g2, folha, b); }
      sk.cil([lean, yT, 0], [lean, H, 0], rTop, 0.001, folha, t2, null, null, 6);
    } else if (camadas) {   /* cedro: andares horizontais com galhos e almofadas de folhagem */
      for (let i = 0; i < 5; i++) { const u = i / 4, y = H * (0.3 + u * 0.55), rr = Rh * (1 - u * 0.55), bT = ossoPorAltura(y);
        for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + i * 0.7, ex = Math.cos(a) * rr, ez = Math.sin(a) * rr, gb = sk.osso('galho', bT, lean * (y / yT), y, 0, { vento362: { amp: 0.035, f: k + i } });
          sk.cil([lean * (y / yT), y, 0], [ex * 0.8, y + H * 0.02, ez * 0.8], rTop * 1.3, rTop * 0.5, cs, bT, gb, (v) => sst(0, rr * 0.25, Math.hypot(v.x, v.z)), 5);
          for (let q = 0; q < 3; q++) blob(ex * (0.45 + q * 0.25), y + H * 0.03, ez * (0.45 + q * 0.25), rr * 0.3, H * 0.03, rr * 0.3, folha, gb); } }
      blob(lean, yT + H * 0.05, 0, Rh * 0.3, H * 0.05, Rh * 0.3, folha, t2);
    } else {   /* galhos principais (base + meio) com galhinhos e a folhagem presa a eles */
      const nG = umb ? 5 : oliv ? 6 : 6, yc = umb ? H * 0.86 : oval ? H * 0.62 : oliv ? H * 0.72 : H * 0.7, ryc = umb ? H * 0.07 : oval ? H * 0.32 : H * 0.24;
      for (let i = 0; i < nG; i++) {
        const a = i / nG * TAU + r() * 0.5, yb = yT * (0.82 + r() * 0.18), bx = lean * (yb / Math.max(yT, 1e-3)), dist = Rh * (umb ? 0.7 : 0.55) * (0.75 + r() * 0.35);
        const mx = bx + Math.cos(a) * dist * 0.5, mz = Math.sin(a) * dist * 0.5, my = yb + (yc - yb) * 0.55, tx = bx + Math.cos(a) * dist, tz = Math.sin(a) * dist, ty = yc + (r() - 0.3) * ryc * 0.6;
        const bT = ossoPorAltura(yb), g0 = sk.osso('galho', bT, bx, yb, 0, { vento362: { amp: 0.03, f: i * 1.7 } }), g1 = sk.osso('galho2', g0, mx, my, mz, { vento362: { amp: 0.05, f: i * 2.3 + 1 } });
        const rg = rTop * 1.25;
        sk.cil([bx - Math.cos(a) * rTop, yb - rg, -Math.sin(a) * rTop], [mx, my, mz], rg, rg * 0.7, cs, bT, g0, (v) => sst(0, dist * 0.12, Math.hypot(v.x - bx, v.z)), 7);
        sk.cil([mx, my, mz], [tx, ty, tz], rg * 0.72, rg * 0.35, cs, g0, g1, (v) => sst(dist * 0.42, dist * 0.6, Math.hypot(v.x - bx, v.z)), 6);
        for (let q = 0; q < 2; q++) { const aa = a + (q ? 0.7 : -0.7), ux = mx + Math.cos(aa) * dist * 0.35, uz = mz + Math.sin(aa) * dist * 0.35; sk.cil([mx, my, mz], [ux, ty - ryc * 0.2, uz], rg * 0.4, rg * 0.15, cs, g1, null, null, 5); }
        /* folhagem deste galho (copa feita de tufos presos às pontas) */
        const nb = umb ? 4 : 5; for (let q = 0; q < nb; q++) { const aa = a + (r() - 0.5) * 1.6, dd = dist * (0.55 + r() * 0.6), yy = yc + (r() - 0.5) * ryc * (umb ? 0.9 : 1.3), rbb = Rh * (umb ? 0.32 : 0.34) * (0.7 + r() * 0.5);
          const mt = floresOn && flor && (e.forma === 'florida' ? r() < 0.8 : r() < 0.25) ? flor : folha; blob(bx + Math.cos(aa) * dd, yy, Math.sin(aa) * dd, rbb, rbb * (umb ? 0.5 : 0.82), rbb, mt, g1); }
      }
      blob(lean, yc + ryc * 0.35, 0, Rh * 0.42, ryc * (umb ? 0.55 : 0.6), Rh * 0.42, floresOn && flor && e.forma === 'florida' ? flor : folha, t2);   /* topo */
    }
    P.soltas.push(sk.finalizar());
  }
  function palmeira(P, c) {
    const { K, T } = c, sk = new Pele(T), r = rnd(7), cs = K.pintado(0x9c958a), folha = K.planta(0x356b2a), Ht = 8, n = 6;
    P.caixa(1.2, 0.03, 1.2, 0, 0.015, 0, K.metal(0x3f3f46, 0.6));
    let pai = null; const pts = []; for (let i = 0; i <= n; i++) { const u = i / n; pts.push([Math.sin(u * 1.4) * 0.5, u * Ht, 0]); }
    const ossos = pts.map((p, i) => (pai = sk.osso('tronco' + i, pai, p[0], p[1], p[2], { vento362: { amp: 0.004 + i * 0.003, f: i * 0.4 } })));
    for (let i = 0; i < n; i++) { const a = pts[i], b = pts[i + 1], yA = a[1], yB = b[1]; sk.cil(a, b, 0.22 - i * 0.008, 0.21 - (i + 1) * 0.008, cs, ossos[i], ossos[i + 1], (v) => sst(yA + (yB - yA) * 0.75, yB, v.y), 10); sk.cil([a[0], a[1] + 0.02, 0], [a[0], a[1] + 0.08, 0], 0.235 - i * 0.008, 0.235 - i * 0.008, cs, ossos[i], null, null, 10); }
    const top = pts[n], ct = ossos[n]; sk.cil([top[0], top[1] - 0.3, 0], [top[0], top[1] + 0.6, 0], 0.2, 0.15, K.planta(0x3f6d2b), ct, null, null, 10);
    /* [378ª] a copa era de 11 varetas com meia dúzia de retalhos: agora são frondes inteiras (folíolos na textura), arqueadas e dobradas no meio, cada uma
       com o seu osso; menos triângulos (≈ 400 em vez de 2 300). */
    const mPalma = window.Objetos369 && Objetos369.matPalma ? Objetos369.matPalma(Object.assign({ T }, K)) : null;
    if (mPalma) for (let k = 0; k < 15; k++) { const alta = k % 3 === 0, a = k / 15 * TAU * 2 + r() * 0.3, lf = (alta ? 2.2 : 2.7) + r() * 0.4, arco = alta ? 1.35 : 0.7, cai = alta ? 0.9 : 1.5, fb = sk.osso('folha', ct, top[0], top[1] + 0.4, 0, { vento362: { amp: 0.07, f: k * 1.3 } });
      const g = new T.PlaneGeometry(1, 1, 2, 8), p = g.attributes.position, ca = Math.cos(a), sa = Math.sin(a); for (let i = 0; i < p.count; i++) { const s = p.getX(i) * 2, u = p.getY(i) + 0.5, l = s * 0.5, x = lf * u, y = 0.42 + Math.sin(u * Math.PI * 0.8) * arco - u * u * cai - Math.abs(s) * 0.2 * (0.5 + u * 0.5); p.setXYZ(i, top[0] + ca * x - sa * l, top[1] + y, sa * x + ca * l); }
      g.computeVertexNormals(); sk.add(g, mPalma, ct, fb, (v) => sst(0, 0.4, Math.hypot(v.x - top[0], v.z))); }
    else for (let k = 0; k < 11; k++) { const a = k / 11 * TAU + r() * 0.3, lf = 2.4 + r() * 0.6, fb = sk.osso('folha', ct, top[0], top[1] + 0.4, 0, { vento362: { amp: 0.07, f: k * 1.3 } });
      const ptsF = []; for (let q = 0; q <= 6; q++) { const u = q / 6; ptsF.push([top[0] + Math.cos(a) * lf * u, top[1] + 0.45 + Math.sin(u * Math.PI * 0.8) * 0.7 - u * u * 1.4, Math.sin(a) * lf * u]); }
      sk.tubo(ptsF, 0.025, K.planta(0x4a6b2a), ct, fb, (v) => sst(0, 0.4, Math.hypot(v.x - top[0], v.z)), 4);
      for (let q = 1; q < 6; q++) { const p = ptsF[q], w = 0.45 * Math.sin(q / 6 * Math.PI); [-1, 1].forEach((sd) => { const g = new T.PlaneGeometry(0.5, w * 0.35); g.rotateX(-Math.PI / 2 + sd * 0.6); g.rotateY(-a + sd * 0.9); g.translate(p[0] + Math.cos(a + sd * Math.PI / 2) * w * 0.3, p[1] - 0.05, p[2] + Math.sin(a + sd * Math.PI / 2) * w * 0.3); sk.add(g, folha, fb); }); } }
    P.soltas.push(sk.finalizar());
  }

  /* ═════════════ registro: troca os construtores (o antigo continua valendo com o esqueleto desligado) ═════════════ */
  const VIVOS = new Set();
  function depois(g) { g.traverse((x) => { if (x.userData && x.userData.esq362) VIVOS.add(g); }); }
  function instalar() {
    const O = OD(); if (!O || !O.REG || !O.REG['arvore-madeira361'] || !window.Madeiras361) return false; if (O._esq362) return true; O._esq362 = true;
    const RM = O.REG['arvore-madeira361'], M = window.Madeiras361; if (RM && M && M.ESP) Object.keys(RM.modelos).forEach((k) => { const e = M.ESP[k]; if (!e) return; const m = RM.modelos[k], b0 = m.build; m.semProto353 = true; m.depois = depois;
      m.build = (P, c) => { if (!CFG.arvores || c.wf) return b0(P, c); try { arvoreEsq(P, c, e); } catch (er) { console.warn('[Esqueleto362] árvore', k, er); return b0(P, c); } }; });
    const RU = O.REG['arvore-urbana']; if (RU) Object.keys(RU.modelos).forEach((k) => { const m = RU.modelos[k], b0 = m.build; m.semProto353 = true; m.depois = depois;
      m.build = (P, c) => { if (!CFG.arvores || c.wf) return b0(P, c); try { if (/palmeira/.test(k)) palmeira(P, c); else { P.caixa(1.2, 0.03, 1.2, 0, 0.015, 0, c.K.metal(0x3f3f46, 0.6)); arvoreEsq(P, Object.assign({}, c, { W: Math.max(3.4, c.W), H: Math.max(4.5, c.H) }), { id: 'urb' + k, forma: /ipe/.test(k) ? 'florida' : 'arredondada', copa: /ipe/.test(k) ? 0x5a8f3c : 0x3e7a2e, flor: /ipe/.test(k) ? 0xf2c230 : null, tronco: 0x5b3a21 }); } } catch (er) { console.warn('[Esqueleto362] árvore urbana', k, er); return b0(P, c); } }; });
    return true;
  }

  /* ═════════════ animação: vento nas árvores ═════════════ */
  const OSSOS = new WeakMap();
  function ossosDe(root) { let o = OSSOS.get(root); if (o) return o; o = { vento: [] }; root.traverse((x) => { if (x.isBone && x.userData && x.userData.vento362) o.vento.push(x); }); OSSOS.set(root, o); return o; }
  let TV = 0;
  function vento(dt, eng) {
    TV += dt; if (!CFG.vento || !VIVOS.size) return; const cam = eng.camera3 || eng.camera, cp = cam && cam.position, raj = 0.65 + 0.35 * Math.sin(TV * 0.23) * Math.sin(TV * 0.61 + 1);
    VIVOS.forEach((g) => { if (!g.parent) { VIVOS.delete(g); return; } if (cp && Math.hypot(cp.x - g.position.x, cp.z - g.position.z) > 70) return; const o = ossosDe(g); if (!o.vento.length) return;
      const fs = (g.position.x * 0.13 + g.position.z * 0.07); o.vento.forEach((b) => { const v = b.userData.vento362; b.rotation.x = v.amp * raj * Math.sin(TV * 1.1 + v.f + fs); b.rotation.z = v.amp * 0.7 * raj * Math.sin(TV * 1.43 + v.f * 1.7 + fs); }); });
  }

  /* ═════════════ colisão (animais e robôs × paredes e móveis) ═════════════ */
  const SEM_COLISAO = /animal361|ave361|cao376|gato376|pomba376|inseto361|aranha361|teia361|flor361|piso|tapete|telha|laje|forro|vaga|folha-papel|via-|calcada|grama|terreno|pintura|tijolo|janela|porta|parede|arvore|planta|robo|casa-robo|luz|lampada|luminaria|cabo|tomada|placa|quadro|mural|esgoto|ralo|cortina/;
  let OBS = { t: -1, m: null, paredes: [], objs: [] };
  function obstaculos(m) {
    const ag = performance.now(); if (OBS.m === m && ag - OBS.t < 1500) return OBS; const paredes = [], objs = [];
    (m.walls || []).forEach((w) => { const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1); if (L < 0.05) return; const vaos = (m.portas || []).filter((p) => p.parentWallId === w.id).map((p) => { const c = num(p.posAoLongoDaParede, L / 2), lw = num(p.largura, 0.9) / 2; return [c - lw, c + lw]; });
      paredes.push({ x1: w.x1, y1: w.y1, x2: w.x2, y2: w.y2, L, e: num(w.espessura, 0.15), piso: w.piso || 0, vaos, h: num(w.height, 2.8) }); });
    (m.objects || []).forEach((q) => { if (SEM_COLISAO.test(q.tipo || '')) return; const h = num(q.altura, 0), el = num(q.elevacao, 0); if (h < 0.1 || el > 0.45) return; const a = q.angulo || 0;
      objs.push({ id: q.id, x: q.x, y: q.y, hw: num(q.largura, 0.5) / 2, hd: num(q.profundidade, 0.5) / 2, c: Math.cos(a), s: Math.sin(a), piso: q.piso || 0 }); });
    OBS = { t: ag, m, paredes, objs }; return OBS;
  }
  /** o passo de A para B (planta: x, y) com raio r atravessa parede (fora de vão) ou entra num móvel? */
  function bloqueado(m, piso, A, B, r, soParedes, ignorar) {
    const O = obstaculos(m);
    for (const w of O.paredes) { if (w.piso !== piso) continue; const dx = w.x2 - w.x1, dy = w.y2 - w.y1, nx = -dy / w.L, ny = dx / w.L;
      const dA = (A.x - w.x1) * nx + (A.y - w.y1) * ny, dB = (B.x - w.x1) * nx + (B.y - w.y1) * ny, tB = ((B.x - w.x1) * dx + (B.y - w.y1) * dy) / w.L;
      const perto = Math.abs(dB) < w.e / 2 + r && tB > -r && tB < w.L + r, cruza = dA * dB < 0 && (() => { const k = dA / (dA - dB), tx = A.x + (B.x - A.x) * k, ty = A.y + (B.y - A.y) * k, tt = ((tx - w.x1) * dx + (ty - w.y1) * dy) / w.L; return tt > -r && tt < w.L + r; })();
      if (!perto && !cruza) continue; const noVao = w.vaos.some(([a, b]) => tB > a + r * 0.5 && tB < b - r * 0.5); if (noVao) continue;
      if (perto && !cruza && Math.abs(dB) >= Math.abs(dA)) continue;   /* já estava encostado e está se afastando */
      return { tipo: 'parede' }; }
    if (soParedes) return null;
    for (const q of O.objs) { if (q.piso !== piso || (ignorar && ignorar.has(q.id))) continue; const dentro = (P) => { const dx = P.x - q.x, dy = P.y - q.y; return Math.abs(dx * q.c + dy * q.s) < q.hw + r && Math.abs(-dx * q.s + dy * q.c) < q.hd + r; }; if (dentro(B) && !dentro(A)) return { tipo: 'movel', id: q.id }; }
    return null;
  }
  const PREV = new Map();
  const mapaAtual = () => { const V = window.View3D; return (V && V._map) || null; };
  function colisao(dt) {   /* [377ª] os bichos desviam sozinhos (fauna-377-vida.js pergunta a bloqueado() antes de cada passo); aqui, só os robôs */
    if (!CFG.colisao) return; const m = mapaAtual(); if (!m || (window.Desempenho && Desempenho.semTipo && Desempenho.semTipo(m, /^robo/))) return;
    (window.Desempenho && Desempenho.daClasse ? Desempenho.daClasse(m, 'robos', (t) => /^robo/.test(t)) : (m.objects || [])).forEach((o) => { if (!/^robo/.test(o.tipo || '')) return; const B = { x: o.x, y: o.y }, k = 'r:' + o.id, A = PREV.get(k); PREV.set(k, B); if (!A || (A.x === B.x && A.y === B.y)) return;
      if (Math.hypot(B.x - A.x, B.y - A.y) > 1.5) return;   /* teleporte/troca de andar: não é passo */
      const bl = bloqueado(m, o.piso || 0, A, B, 0.18, true); if (!bl) return;
      const fn = (x) => { x.x = A.x; x.y = A.y; }; try { if (window.InfraTipos && InfraTipos.paraTodos) InfraTipos.paraTodos(o.id, fn); else fn(o); } catch (er) { fn(o); }
      try { const R = window.RobosProgramas, rt = R && R.S && R.S.rt && R.S.rt.get(o.id); if (rt) { rt.caminho = null; rt.status = 'desviando de uma parede'; } } catch (er) { /* ignora */ }
      PREV.set(k, A); STATS.bloqueiosRobo++; });
  }
  const STATS = { bloqueios: 0, bloqueiosRobo: 0 };

  function quadro(dt, view, eng) {
    if (!eng || !eng._group) return; dt = Math.min(dt || 0.016, 0.1);
    try { vento(dt, eng); } catch (er) { /* ignora */ }
    try { colisao(dt); } catch (er) { if (!STATS.erroCol) { STATS.erroCol = String(er); console.warn('[Esqueleto362] colisão', er); } }
  }

  /* ═════════════ Configurações 3D ═════════════ */
  setInterval(() => {
    document.querySelectorAll('.mapconfig-sheet:not(.mapconfig-sheet--2d)').forEach((sh) => {
      if (sh.querySelector('#mc-esq362')) return; const secs = sh.querySelectorAll('.mapconfig-section'); const ref = secs[secs.length - 1]; if (!ref) return;
      const d = document.createElement('div'); d.className = 'mapconfig-section'; d.id = 'mc-esq362';
      const ck = (k, t, ti) => '<label style="display:flex;gap:6px;align-items:center;font-size:13px;margin:3px 0" title="' + ti + '"><input type="checkbox" data-esq362="' + k + '"' + (CFG[k] ? ' checked' : '') + '> ' + t + '</label>';
      d.innerHTML = '<h4>🌳 Árvores com esqueleto; bichos e robôs × paredes</h4>' + ck('arvores', 'Árvores com esqueleto (tronco, galhos e folhagem presos aos ossos)', 'Desligado: as árvores de peças simples')
        + ck('vento', 'Galhos balançando ao vento (até 70 m da câmera)', '') + ck('colisao', 'Bichos e robôs NÃO atravessam paredes e móveis (padrão)', 'Desligado: atravessam, como antes')
        + '<div class="d" style="font-size:12px;opacity:.75">Ligar/desligar o esqueleto vale ao abrir o Ver em 3D de novo.</div>';
      d.addEventListener('change', (e) => { const k = e.target.dataset.esq362; if (!k) return; CFG[k] = e.target.checked; gravarCfg(); });
      ref.parentNode.insertBefore(d, ref.nextSibling);
    });
  }, 900);

  (function tentar(n) { if (!instalar() && n < 200) setTimeout(() => tentar(n + 1), 300); })(0);
  (function tq(n) { const E = window.EnvironmentTimeSystem; if (E && E.porQuadro) { if (!E._esq362) { E._esq362 = true; E.porQuadro.push((dt, view, eng) => { try { quadro(dt, view, eng); } catch (er) { /* ignora */ } }); } } else if (n < 200) setTimeout(() => tq(n + 1), 300); })(0);
  window.Esqueleto362 = { CFG, Pele, bloqueado, obstaculos, STATS, VIVOS, ossosDe, setCfg: (p) => { Object.assign(CFG, p); gravarCfg(); } };
})();
