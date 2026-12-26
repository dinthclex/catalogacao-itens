/* js/faces-forma-375.js — [375ª, lote 7] GIRO DE CADA FACE (PISO, TETO, PATAMAR E PAREDE) E GIRO DE INCLINAÇÃO DE PAREDES, PORTAS E JANELAS
 * (window.Faces375).
 *
 * Pedidos (verbatim):
 *  • "Deve ser possível girar as faces da parede no eixo central da extensão de cada face."
 *  • "Sobre o objeto Teto, deve ser possível girar as faces […] Deste modo, ao inclinar um teto, pode ser possível deixar as suas faces alinhadas
 *    com a vertical."
 *  • "Os controles de giro pelos eixos das faces devem estar presentes em cada um desses objetos."
 *  • "Todos os objetos do catálogo devem ter os dois giros, inclusive, porta, janela, parede, piso, viga, pilat etc. Olhei as propriedades do objeto
 *    Porta, porém não tinha o giro de cinclinação. Tinha apenas o giro em Y."
 *
 * DADOS (só existem quando usados)
 *  • Lajes (piso, teto-modular, teto-gesso, patamar): o.faces375 = { lados: { índice da aresta: graus }, topo: { x, z }, base: { x, z } }.
 *    lados: + = a parte de cima da face vai para FORA; a face gira em torno da linha do meio da altura dela. Vale para qualquer contorno (as quinas
 *    ficam no encontro das duas faces). topo/base: giro da face em torno do seu centro, nos eixos da largura (x) e da profundidade (z).
 *  • Parede: w.faces375 = { A, B, c1, c2 } (graus, + = topo para fora) — faces A e B e as duas cabeceiras. O topo e a base usam as alturas das
 *    pontas (Altura, Altura no fim, base das pontas), agora também por ângulo (js/guias-forma-375.js).
 *  • Parede, porta e janela: inclinacao367 (graus) — o mesmo nome do giro de inclinação dos outros objetos; + = a frente (face A) olha para cima.
 *    A parede gira em torno da linha da base; o que está preso nela (portas e janelas) vai junto. A porta/janela também tem o giro dela, no centro.
 *
 * ALINHAR COM A VERTICAL: anguloVertical(o, i) devolve o giro que deixa a face i paralela à vertical do chão com a peça inclinada.
 * O corte das faces mexe só nos vértices da borda: a triangulação, os recortes, os volumes e as texturas em metros continuam os mesmos.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Faces375) return;
  const RAD = Math.PI / 180, num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d);
  const LAJES = ['piso', 'teto-modular', 'teto-gesso', 'patamar'];
  const ehLaje = (o) => !!(o && LAJES.indexOf(o.tipo) >= 0);
  const tg = (g) => Math.tan(Math.max(-75, Math.min(75, num(g, 0))) * RAD);
  const contornoDe = (o) => { const P = window.PisoCustom; if (P && P.tem(o)) return o.pisoPoligono.contorno; const w = num(o.largura, 10) / 2, d = num(o.profundidade, 10) / 2; return [[-w, -d], [w, -d], [w, d], [-w, d]]; };
  const usa = (o) => { const f = o && o.faces375; if (!f) return false; const algum = (x) => x && Object.keys(x).some((k) => Math.abs(+x[k]) > 1e-6); return algum(f.lados) || algum(f.topo) || algum(f.base) || ['A', 'B', 'c1', 'c2'].some((k) => Math.abs(+f[k]) > 1e-6); };

  /** arestas do contorno com a normal para fora: [{ a, b, n: [x, z], g (graus) }] */
  function arestas(cont, lados) {
    let ar = 0; for (let i = 0; i < cont.length; i++) { const a = cont[i], b = cont[(i + 1) % cont.length]; ar += a[0] * b[1] - b[0] * a[1]; }
    const s = ar > 0 ? 1 : -1;
    return cont.map((a, i) => { const b = cont[(i + 1) % cont.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1; return { a, b, L, n: [s * dz / L, -s * dx / L], g: num(lados && lados[i], 0) }; });
  }
  /** função que leva um vértice (x, y, z) da laje reta (y de 0 a h) ao lugar dele com as faces giradas; devolve null se ele não muda */
  function deformadorLaje(cont, h, f) {
    const A = arestas(cont, f.lados || {}), n = A.length, D = [];
    for (let i = 0; i < n; i++) {   /* deslocamento da quina i por metro de altura: encontro das duas faces giradas */
      const p = A[(i + n - 1) % n], q = A[i], d1 = tg(p.g), d2 = tg(q.g), det = p.n[0] * q.n[1] - p.n[1] * q.n[0];
      D.push(Math.abs(det) < 1e-3 ? [q.n[0] * (d1 + d2) / 2, q.n[1] * (d1 + d2) / 2] : [(d1 * q.n[1] - d2 * p.n[1]) / det, (p.n[0] * d2 - q.n[0] * d1) / det]);
    }
    const tT = f.topo || {}, tB = f.base || {}, tx = tg(tT.x), tz = tg(tT.z), bx = tg(tB.x), bz = tg(tB.z), lado = A.some((a) => a.g);
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; cont.forEach((p) => { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); }); const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, tol = Math.min(0.03, h * 0.3 + 0.004);
    return (x, y, z) => {
      let nx = x, ny = y, nz = z;
      if (lado) { let m = null; for (let i = 0; i < n; i++) { const a = A[i], ux = (a.b[0] - a.a[0]) / a.L, uz = (a.b[1] - a.a[1]) / a.L, px = x - a.a[0], pz = z - a.a[1], t = Math.max(0, Math.min(a.L, px * ux + pz * uz)), d = Math.hypot(px - ux * t, pz - uz * t); if (d < tol && (!m || d < m.d)) m = { d, i, f: t / a.L }; }
        if (m) { const a = D[m.i], b = D[(m.i + 1) % n], k = y - h / 2; nx += (a[0] + (b[0] - a[0]) * m.f) * k; nz += (a[1] + (b[1] - a[1]) * m.f) * k; } }
      if (y > h - tol) ny += (nz - cz) * tx + (nx - cx) * tz; else if (y < tol) ny += (nz - cz) * bx + (nx - cx) * bz;
      return nx === x && ny === y && nz === z ? null : [nx, ny, nz];
    };
  }
  /** aplica fn(x, y, z) aos vértices das malhas, no referencial de `ref` (Matrix4 mundo → ref) */
  function deformar(T, raizes, paraRef, fn, soMalha) {
    const v = new T.Vector3(), m1 = new T.Matrix4(), m2 = new T.Matrix4(); let n = 0;
    raizes.forEach((r) => { r.updateWorldMatrix(true, true); r.traverse((m) => {
      if (!m.isMesh || m.isInstancedMesh || !m.geometry || !m.geometry.attributes || !m.geometry.attributes.position || (soMalha && !soMalha(m))) return;
      m1.multiplyMatrices(paraRef, m.matrixWorld); m2.copy(m1).invert(); const g0 = m.geometry, g = g0.index ? g0.toNonIndexed() : g0.clone(), P = g.attributes.position; let mudou = false;
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(m1); const q = fn(v.x, v.y, v.z); if (!q) continue; v.set(q[0], q[1], q[2]).applyMatrix4(m2); P.setXYZ(i, v.x, v.y, v.z); mudou = true; }
      if (!mudou) { g.dispose(); return; }
      P.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere(); g.userData = Object.assign({}, g0.userData); m.geometry = g; n++;
    }); });
    return n;
  }
  /** chamada pelo motor logo depois de montar o objeto (antes da inclinação da peça) */
  function aplicarObjeto(eng, o, antes, baseY) {
    if (!ehLaje(o) || o.tipo === 'patamar' || o.tipo === 'forro-regua375' || !usa(o) || !eng._group) return;   /* o patamar e o forro em réguas já saem prontos do construtor deles */
    const T = eng.THREE, nos = eng._group.children.slice(antes); if (!nos.length) return;
    const h = Math.max(0.01, num(o.altura, 0.2)), fn = deformadorLaje(contornoDe(o), h, o.faces375);
    const ref = new T.Matrix4().compose(new T.Vector3(o.x, num(baseY, 0), o.y), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -(+o.angulo || 0)), new T.Vector3(1, 1, 1)).invert();
    deformar(T, nos, ref, fn);
  }
  /** giro da face lateral i que a deixa paralela à vertical do mundo, com a inclinação atual da peça */
  function anguloVertical(o, i) {
    const C = window.Chao375; if (!C) return 0; const A = arestas(contornoDe(o), {})[i]; if (!A) return 0;
    const u = C.cima(C.giros(o)), a = +o.angulo || 0, c = Math.cos(a), s = Math.sin(a), lx = u[0] * c + u[2] * s, lz = -u[0] * s + u[2] * c;
    if (Math.abs(u[1]) < 0.05) return 0; return +(Math.atan((lx * A.n[0] + lz * A.n[1]) / u[1]) / RAD).toFixed(3);
  }

  /* ═════════ PAREDE ═════════ */
  function nosDe(eng, tipo, id) { return eng._group.children.filter((top) => { let ok = false; top.traverse((x) => { const p = !ok && x.userData && x.userData.pick; if (p && p.type === tipo && p.ref && String(p.ref.id) === String(id)) ok = true; }); return ok; }); }
  function geoParede(eng, w) {
    const md = eng.mapData || {}, L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1) || 1, ux = (w.x2 - w.x1) / L, uz = (w.y2 - w.y1) / L, base = (+w.piso || 0) * (md.alturaPiso || 2.8) + (+w.elevacaoBase || 0);
    return { L, ux, uz, base, e: Math.max(0.005, num(w.espessura, 0.12)) / 2, h: Math.max(0.05, num(w.height, 2.6)) };
  }
  function aplicarParede(eng, w) {
    if (!eng || !eng._group || !w) return; const fc = usa(w), inc = +w.inclinacao367 || 0; if (!fc && !inc) return;
    const T = eng.THREE, G = geoParede(eng, w), chave = JSON.stringify([w.faces375 || 0, inc, w.x1, w.y1, w.x2, w.y2, w.height]);
    const nos = nosDe(eng, 'wall', w.id).filter((n) => n.userData.fc375 !== chave); if (!nos.length) return;
    if (fc) {
      const F = w.faces375, a = tg(F.A), b = tg(F.B), c1 = tg(F.c1), c2 = tg(F.c2), hm = G.h / 2;
      /* referencial da parede: x = ao longo (ponta 1 → 2), y = altura, z = normal da face A */
      const m = new T.Matrix4().makeBasis(new T.Vector3(G.ux, 0, G.uz), new T.Vector3(0, 1, 0), new T.Vector3(G.uz, 0, -G.ux)); m.setPosition(w.x1, G.base, w.y1);
      deformar(T, nos, m.clone().invert(), (x, y, z) => { const k = y - hm; let nx = x, nz = z; const r = Math.max(-1, Math.min(1, z / G.e)); if (r > 0.02) nz += r * k * a; else if (r < -0.02) nz += r * k * b; if (x < G.e + 0.002 && c1) nx -= k * c1; else if (x > G.L - G.e - 0.002 && c2) nx += k * c2; return nx === x && nz === z ? null : [nx, y, nz]; }, (mm) => mm.userData && mm.userData.pick && mm.userData.pick.type === 'wall');
    }
    if (inc) girar(T, nos, new T.Vector3((w.x1 + w.x2) / 2, G.base, (w.y1 + w.y2) / 2), new T.Vector3(G.ux, 0, G.uz), inc);
    nos.forEach((n) => { n.userData.fc375 = chave; });
  }
  function girar(T, nos, piv, eixo, graus) { const q = new T.Quaternion().setFromAxisAngle(eixo.normalize(), graus * RAD); nos.forEach((n) => { n.position.sub(piv).applyQuaternion(q).add(piv); n.quaternion.premultiply(q); n.updateMatrixWorld(true); }); }
  /** porta/janela recém-montada: o giro dela (centro) e o da parede em que está presa */
  function aplicarAbertura(eng, el, md, antes) {
    const w = el && el.parentWallId && ((md || eng.mapData || {}).walls || []).find((x) => String(x.id) === String(el.parentWallId)), inc = +(el && el.inclinacao367) || 0, wi = w ? +w.inclinacao367 || 0 : 0;
    if (!inc && !wi) return; const T = eng.THREE, nos = eng._group.children.slice(antes); if (!nos.length) return;
    if (inc) { const p = Mapping.resolveDoorWindowPos(md || eng.mapData, el), a = p.angulo || 0, b = new T.Box3(); nos.forEach((n) => { n.updateMatrixWorld(true); b.expandByObject(n); }); const c = b.getCenter(new T.Vector3()); girar(T, nos, new T.Vector3(p.x, c.y, p.y), new T.Vector3(Math.cos(a), 0, Math.sin(a)).multiplyScalar(-1), inc); }
    if (wi) { const G = geoParede({ mapData: md || eng.mapData }, w); girar(T, nos, new T.Vector3((w.x1 + w.x2) / 2, G.base, (w.y1 + w.y2) / 2), new T.Vector3(G.ux, 0, G.uz), wi); }
  }
  const paredeUsa = (w) => w && ((+w.inclinacao367) || usa(w));
  function embrulhar(eng) { const c0 = eng._construirParede; if (typeof c0 !== 'function' || c0._fc375) return; const f = function (w) { const r = c0.apply(this, arguments); try { if (paredeUsa(w)) aplicarParede(eng, w); } catch (e) { console.warn('[375 parede]', e); } return r; }; f._fc375 = true; f._p359 = c0._p359; eng._construirParede = f; }
  function instalar() {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype.setScene || !E.prototype._par359) return false; if (E.prototype._fc375) return true; E.prototype._fc375 = true;
    const s0 = E.prototype.setScene, d0 = E.prototype._buildDoorOrWindowMesh;
    E.prototype.setScene = function (md) { const r = s0.apply(this, arguments); try { embrulhar(this); ((this.mapData || md || {}).walls || []).forEach((w) => { if (paredeUsa(w)) aplicarParede(this, w); }); } catch (e) { console.warn('[375 faces]', e); } return r; };
    E.prototype._buildDoorOrWindowMesh = function (el, kind, md) { const n = this._group ? this._group.children.length : 0, r = d0.apply(this, arguments); try { if (this._group) aplicarAbertura(this, el, md, n); } catch (e) { console.warn('[375 abertura]', e); } return r; };
    return true;
  }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 200); setTimeout(() => clearInterval(t), 30000); }
  setInterval(() => { const V = window.View3D; if (V && V._engine && V._container && V._container.isConnected) embrulhar(V._engine); }, 700);

  window.Faces375 = { LAJES, centro: (o) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; contornoDe(o).forEach((p) => { a = Math.min(a, p[0]); b = Math.max(b, p[0]); c = Math.min(c, p[1]); d = Math.max(d, p[1]); }); return [(a + b) / 2, (c + d) / 2]; }, ehLaje, usa, arestas, contornoDe, deformadorLaje, deformar, aplicarObjeto, anguloVertical, aplicarParede, geoParede, nosDe };
})();
