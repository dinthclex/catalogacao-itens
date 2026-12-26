/* ============================================================================================================================================
 * js/malha-contagem-350.js — [350ª rodada] FACES, ARESTAS, VÉRTICES E TRIÂNGULOS DE CADA OBJETO (window.MalhaContagem350)
 *
 * Pedido literal: "Faces, arestas, vértices e triângulos mostrados na documentação dos objetos (Acessar modelos) e na janela de propriedades."
 *
 * O que faz: conta a malha de um objeto como no Blender —
 *   • vértices = posições distintas (vértices repetidos só por causa da normal/UV de cada face contam uma vez);
 *   • faces = polígonos: triângulos vizinhos no mesmo plano que dividem uma aresta viram uma face só (a face de uma caixa = 1, não 2);
 *   • arestas = arestas distintas desses polígonos (as diagonais internas dos quadrados não contam);
 *   • triângulos = o que a placa de vídeo desenha (com instâncias multiplicadas).
 * Na ficha/propriedades (seção "📐 Malha") e na apresentação da galeria (abaixo das medidas). O resultado de cada geometria fica guardado
 * (WeakMap), então abrir de novo é instantâneo.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.MalhaContagem350) return;
  const CACHE = new WeakMap();
  const fm = (n) => { n = Number.isFinite(+n) ? +n : 0; return window.Utils && Utils.fmtNum ? Utils.fmtNum(n) : n.toLocaleString('pt-BR'); };   /* [361ª] nunca "NaN" */
  function daGeometria(g) {
    let r = CACHE.get(g); if (r) return r;
    const P = g.attributes && g.attributes.position; if (!P) { r = { v: 0, a: 0, f: 0, t: 0 }; CACHE.set(g, r); return r; }
    const I = g.index, nT = Math.floor((I ? I.count : P.count) / 3), id = new Map(), q = (i) => { const k = Math.round(P.getX(i) * 1e4) + ',' + Math.round(P.getY(i) * 1e4) + ',' + Math.round(P.getZ(i) * 1e4); let v = id.get(k); if (v == null) { v = id.size; id.set(k, v); } return v; };
    const tri = new Array(nT), nor = new Array(nT), ar = new Map();
    const ax = (i) => P.getX(i), ay = (i) => P.getY(i), az = (i) => P.getZ(i);
    for (let t = 0; t < nT; t++) {
      const i0 = I ? I.getX(t * 3) : t * 3, i1 = I ? I.getX(t * 3 + 1) : t * 3 + 1, i2 = I ? I.getX(t * 3 + 2) : t * 3 + 2, a = q(i0), b = q(i1), c = q(i2); tri[t] = [a, b, c];
      const ux = ax(i1) - ax(i0), uy = ay(i1) - ay(i0), uz = az(i1) - az(i0), vx = ax(i2) - ax(i0), vy = ay(i2) - ay(i0), vz = az(i2) - az(i0);
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nor[t] = [nx / l, ny / l, nz / l];
      [[a, b], [b, c], [c, a]].forEach(([x, y]) => { if (x === y) return; const k = x < y ? x + '_' + y : y + '_' + x; const L = ar.get(k); if (L) L.push(t); else ar.set(k, [t]); });
    }
    /* polígonos: união de triângulos vizinhos coplanares; aresta interna = dividida por 2 triângulos do mesmo polígono */
    const pai = new Int32Array(nT); for (let t = 0; t < nT; t++) pai[t] = t;
    const raiz = (x) => { while (pai[x] !== x) { pai[x] = pai[pai[x]]; x = pai[x]; } return x; };
    ar.forEach((L) => { if (L.length !== 2) return; const [s, u] = L, A = nor[s], B = nor[u]; if (A[0] * B[0] + A[1] * B[1] + A[2] * B[2] > 0.9999) { const ra = raiz(s), rb = raiz(u); if (ra !== rb) pai[ra] = rb; } });
    const polis = new Set(); for (let t = 0; t < nT; t++) polis.add(raiz(t));
    let arestas = 0; ar.forEach((L) => { if (!(L.length === 2 && raiz(L[0]) === raiz(L[1]))) arestas++; });
    r = { v: id.size, a: arestas, f: polis.size, t: nT }; CACHE.set(g, r); return r;
  }
  /* caixa invisível do clique (não é desenhada) */
  const invisivel = (m) => { const L = Array.isArray(m.material) ? m.material : [m.material]; return L.every((x) => !x || x.visible === false || (x.transparent && x.opacity <= 0.001) || x.colorWrite === false); };
  /** conta um nó (grupo do objeto) e tudo dentro dele; instâncias multiplicam */
  function contar(raizNo) {
    const s = { malhas: 0, vertices: 0, arestas: 0, faces: 0, triangulos: 0 }; if (!raizNo) return s;
    raizNo.traverse((m) => {
      if (!m.isMesh || !m.geometry || m.userData.semPick || invisivel(m)) return; const k = m.isInstancedMesh ? (m.count || 0) : 1, r = daGeometria(m.geometry);
      s.malhas++; s.vertices += r.v * k; s.arestas += r.a * k; s.faces += r.f * k; s.triangulos += r.t * k;
    });
    return s;
  }
  /** grupo do objeto no Ver em 3D (null se o 3D não está aberto) */
  function grupoDoObjeto(o) {
    const V = window.View3D, E = V && V._engine; if (!E || !E._group || !o) return null;
    /* [375ª D] "apontei para o objeto porta 27 e exibiu […] '📐 6 faces · 12 arestas · 8 vértices · 12 triângulos (1 malhas)'. Porém, essas informações
       são da porta simples do catálogo." — a porta é montada como VÁRIOS grupos na cena (a caixa invisível do clique, o batente, a folha, a
       maçaneta) e a conta parava no primeiro: a caixa do clique, 6 faces. Agora entram todos os grupos do objeto, e o que não é desenhado
       (caixas invisíveis de clique) não conta. */
    const meu = (n) => { const u = n.userData || {}, pk = u.pick; return u.odObjId === o.id || !!(pk && ((pk.ref && pk.ref.id === o.id) || pk.id === o.id)); }, nos = [];
    const busca = (n) => { if (meu(n)) { nos.push(n); return; } (n.children || []).forEach(busca); }; E._group.children.forEach(busca);
    return !nos.length ? null : nos.length === 1 ? nos[0] : { traverse: (fn) => nos.forEach((n) => n.traverse(fn)) };
  }
  function linha(s) { return fm(s.faces) + ' faces · ' + fm(s.arestas) + ' arestas · ' + fm(s.vertices) + ' vértices · ' + fm(s.triangulos) + ' triângulos' + (s.malhas ? ' (' + fm(s.malhas) + ' malhas)' : ''); }
  function htmlDoObjeto(o) {
    const g = grupoDoObjeto(o);
    if (!g) return '<div style="font-size:12.5px;opacity:.8">Abra o <b>Ver em 3D</b> para contar a malha deste objeto (ela é montada lá).</div>';
    const s = contar(g);
    return '<table style="font-size:12.5px;border-collapse:collapse" title="Contagem como no Blender: faces = polígonos (triângulos coplanares vizinhos juntos), arestas sem as diagonais internas, vértices sem repetição; triângulos = o que a placa de vídeo desenha">'
      + [['Faces', s.faces], ['Arestas', s.arestas], ['Vértices', s.vertices], ['Triângulos', s.triangulos], ['Malhas (partes)', s.malhas]].map(([k, v]) => '<tr><td style="padding:1px 10px 1px 0;opacity:.75">' + k + '</td><td style="text-align:right;font-weight:600">' + fm(v) + '</td></tr>').join('') + '</table>';
  }
  window.MalhaContagem350 = { contar, daGeometria, grupoDoObjeto, htmlDoObjeto, linha };
})();
