/* js/objetos/engrenagens-378.js — [378ª] RODAS DENTADAS QUE ENGRENAM (window.Engrena378)
 *
 * Pedido (verbatim): "Todas as engrenagens e mecanismos devem funcionar. Se algum mecanismo não girar ou funcionar corretamente, deve ser refinado
 * para que funcione."
 *
 * CAUSA dos trens que não engrenavam: cada roda era posta "no olho", com raio, posição e velocidade escolhidos em separado; os dentes se
 * atravessavam e todas giravam para o mesmo lado. Aqui a roda sai do MÓDULO (diâmetro primitivo ÷ número de dentes):
 *  • dist(n1, n2, m)  = distância entre os eixos de duas rodas que engrenam;
 *  • fase(n, ângulo)  = giro de repouso que põe um dente (ou, com vao = true, um vão) apontado para o ângulo dado: dente de uma no vão da outra;
 *  • a razão das velocidades é sempre −n1/n2 (rodas externas giram ao contrário uma da outra).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, cache = new Map();
  /** roda de dentes retos no plano XY (eixo z, centrada em z = 0), dente 0 centrado em +x. o.raios: braços (janelas de alívio) */
  function roda(T, n, m, esp, o) {
    o = o || {}; const k = [n, m, esp, o.raios || 0].join('_'); if (cache.has(k)) return cache.get(k).clone();
    const r = n * m / 2, re = r + m, ri = Math.max(r - 1.2 * m, m * 0.7), p = TAU / n, s = new T.Shape();
    for (let i = 0; i < n; i++) [[ri, -0.31], [re, -0.13], [re, 0.13], [ri, 0.31]].forEach(([q, f], j) => { const a = (i + f) * p, x = Math.cos(a) * q, y = Math.sin(a) * q; if (!i && !j) s.moveTo(x, y); else s.lineTo(x, y); });
    s.closePath();
    if (o.raios) { const r1 = ri * 0.8, r0 = Math.max(0.03, r * 0.2), nr = o.raios; for (let i = 0; i < nr; i++) { const c = (i + 0.5) / nr * TAU, w1 = TAU / nr / 2 - 0.09, w0 = Math.max(0.05, TAU / nr / 2 - 0.09 * r1 / r0 * 0.55), h = new T.Path(); h.absarc(0, 0, r1, c - w1, c + w1, false); h.absarc(0, 0, r0, c + w0, c - w0, true); h.closePath(); s.holes.push(h); } }
    const g = new T.ExtrudeGeometry(s, { depth: esp, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -esp / 2); cache.set(k, g); return g.clone();
  }
  /** roda de escape (dentes finos e pontudos, inclinados para a frente do giro horário) */
  function escape(T, n, r, esp) {
    const s = new T.Shape(), p = TAU / n, ri = r * 0.84; for (let i = 0; i < n; i++) [[ri, -0.16], [r, -0.03], [r, 0.07], [ri, 0.42]].forEach(([q, f], j) => { const a = (i + f) * p, x = Math.cos(a) * q, y = Math.sin(a) * q; if (!i && !j) s.moveTo(x, y); else s.lineTo(x, y); }); s.closePath();
    for (let i = 0; i < 4; i++) { const c = (i + 0.5) / 4 * TAU, h = new T.Path(); h.absarc(0, 0, ri * 0.8, c - 0.62, c + 0.62, false); h.absarc(0, 0, ri * 0.3, c + 0.4, c - 0.4, true); h.closePath(); s.holes.push(h); }
    const g = new T.ExtrudeGeometry(s, { depth: esp, bevelEnabled: false, curveSegments: 6 }); g.translate(0, 0, -esp / 2); return g;
  }
  /** roda cônica 1:1 a 45°: eixo z, face larga em z = −r e face estreita em z = −(r − larg) (o vértice do cone fica na origem); dente 0 em +x */
  function conica(T, n, r, larg) {
    const p = TAU / n, h = TAU * r / n * 0.35, P = [], v = (q, f, i) => { const a = (i + f) * p, e = q + (Math.abs(f) < 0.2 ? h : -h) * q / r; return [Math.cos(a) * e, Math.sin(a) * e, -q]; }, r1 = r - larg, F = [-0.31, -0.13, 0.13, 0.31], tri = (a, b, c) => P.push(...a, ...b, ...c);
    for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const f0 = F[j], f1 = j < 3 ? F[j + 1] : 1 + F[0], g0 = v(r, f0, i), g1 = v(r, f1, i), e0 = v(r1, f0, i), e1 = v(r1, f1, i); tri(g0, g1, e1); tri(g0, e1, e0); tri([0, 0, -r], g1, g0); tri([0, 0, -r1], e0, e1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.computeVertexNormals(); return g;
  }
  const fase = (n, ang, vao) => ang - (vao ? Math.PI / n : 0), dist = (n1, n2, m) => (n1 + n2) * m / 2;
  /** sobe da altura do eixo A até o eixo B a uma distância d, com o desvio lateral dx */
  const subir = (d, dx) => Math.sqrt(Math.max(1e-6, d * d - dx * dx));
  window.Engrena378 = { roda, escape, conica, fase, dist, subir };
})();
