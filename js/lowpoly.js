/* =====================================================================================================================
 * js/lowpoly.js — [228ª] VERSÃO LOW POLY DE TODOS OS OBJETOS + opção "Renderizar com poucos polígonos" (window.LowPoly).
 *
 * Pedido: "Faça a versão lowpoly de todos os objetos. [...] coloque uma opção, nas 'configurações 3D', para renderizar com poucos polígonos
 * (formas mais simples). Assim será possível controlar se usa a versão normal ou a lowpoly de todos os objetos."
 * Como os objetos do app são todos montados por código (Three.js) a partir de primitivas — cilindros, esferas, toros, tornos (Lathe),
 * extrusões e formas com curvas —, a versão low poly de cada um sai da MESMA receita com as curvas em poucos segmentos:
 *   cilindro/cone/círculo/anel → 6 lados (seção hexagonal), 1 faixa na altura · esfera → 6 × 4 · toro → 4 × 8 · torno (Lathe) → 6 giros e
 *   perfil reduzido a até 6 pontos · extrusões e formas → 2 segmentos por curva · tubos → 8 × 4 · cápsula → 1 × 6.
 * Além disso: sombreamento facetado (flat shading — o "visual low poly") e peças minúsculas (parafusos, LEDs, < ~1,2 cm) ficam ocultas.
 * Ligado/desligado em Configurações 3D › Desempenho ("Modelos 3D") — chave `lowPoly3D`; a cena é remontada na hora.
 * Modelos importados prontos (GLB/OBJ do usuário) não passam por aqui: já vêm com a malha deles.
 * Funciona trocando, enquanto a opção está ligada, os construtores de geometria de window.THREE por versões que limitam os segmentos —
 * nada muda nos arquivos dos objetos.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const LP = {
    ativo: false, instalado: false,
    LIM: { radial: 6, esferaW: 6, esferaH: 4, torusR: 4, torusT: 8, lathe: 6, perfil: 6, curva: 2, tuboT: 8, tuboR: 4, circulo: 6, capsula: 1 },
    TAMANHO_MIN: 0.006,   // raio da esfera envolvente (m) abaixo do qual a peça some no modo low poly
    stats: { geometrias: 0 },
  };
  const min = (v, lim, def) => Math.min(v == null ? def : v, lim);
  /* [236ª] Pedido: "no Low poly, o objeto que tinha uma parte fechada deve continuar fechado (a Cúpula de fechamento ficou sem faces)".
     Causa: o perfil do torno era reduzido pegando N pontos igualmente espaçados — num perfil FECHADO de casca (desce por fora e sobe por dentro)
     isso pulava a espessura e misturava as faces de fora e de dentro, abrindo buracos. Agora: Ramer–Douglas–Peucker (mantém os pontos que
     definem a forma, com a tolerância aumentando até caber no limite) e, em perfis fechados, cada metade é simplificada à parte, preservando o
     primeiro/último ponto — a casca continua com as duas faces e as bordas. */
  function rdp(pts, eps) {
    if (pts.length < 3) return pts.slice();
    const a = pts[0], b = pts[pts.length - 1], dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1e-9;
    let iMax = 0, dMax = -1;
    for (let i = 1; i < pts.length - 1; i++) { const p = pts[i], d = Math.abs(dy * p.x - dx * p.y + b.x * a.y - b.y * a.x) / L; if (d > dMax) { dMax = d; iMax = i; } }
    if (dMax <= eps) return [a, b];
    const e = rdp(pts.slice(0, iMax + 1), eps), f = rdp(pts.slice(iMax), eps); return e.slice(0, -1).concat(f);
  }
  function simplificar(pts, n) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; pts.forEach((p) => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); });
    let eps = Math.max(x1 - x0, y1 - y0) * 0.002, r = rdp(pts, eps);
    for (let k = 0; k < 24 && r.length > n; k++) { eps *= 1.6; r = rdp(pts, eps); }
    return r;
  }
  /* [236ª] Cantos vivos (giro maior que 50°) nunca são removidos: no perfil fechado de uma casca fina (desce por fora, cruza a espessura no
     pé e sobe por dentro), o trecho de 1 cm que cruza a espessura é o que fecha a borda — sem ele a casca perdia a face do pé. */
  function cantos(pts) {
    const out = [0];
    for (let i = 1; i < pts.length - 1; i++) {
      const a = pts[i - 1], b = pts[i], c = pts[i + 1], ux = b.x - a.x, uy = b.y - a.y, vx = c.x - b.x, vy = c.y - b.y, lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy);
      if (lu < 1e-12 || lv < 1e-12) continue; const cos = (ux * vx + uy * vy) / (lu * lv); if (cos < Math.cos(50 * Math.PI / 180)) out.push(i);
    }
    out.push(pts.length - 1); return out;
  }
  function reduzirPerfil(pts, n) {
    if (!Array.isArray(pts) || pts.length <= n || !pts[0] || pts[0].x == null) return pts;
    const a = pts[0], z = pts[pts.length - 1], fechado = Math.hypot(a.x - z.x, a.y - z.y) < 1e-6;
    const cs = cantos(pts);
    if (!fechado && cs.length <= 2) return simplificar(pts, Math.max(n, 4));
    /* divide nos cantos vivos (e, se fechado sem cantos, no ponto mais distante do início) e simplifica cada trecho com a MESMA tolerância */
    if (fechado && cs.length <= 2) { let im = 0, dm = -1; pts.forEach((p, i) => { const d = Math.hypot(p.x - a.x, p.y - a.y); if (d > dm) { dm = d; im = i; } }); cs.splice(1, 0, im); }
    const trechos = []; for (let k = 0; k < cs.length - 1; k++) trechos.push(pts.slice(cs[k], cs[k + 1] + 1));
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; pts.forEach((p) => { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); });
    const junta = (eps) => { let r = []; trechos.forEach((t, k) => { const s2 = rdp(t, eps); r = k ? r.concat(s2.slice(1)) : s2; }); return r; };
    const alvo = Math.max(n, cs.length + 2);
    let eps = Math.max(x1 - x0, y1 - y0) * 0.002, r = junta(eps);
    for (let k = 0; k < 24 && r.length > alvo; k++) { eps *= 1.6; r = junta(eps); }
    return r;
  }
  function instalar(T) {
    if (LP.instalado || !T || !T.CylinderGeometry) return;
    LP.instalado = true;
    const L = LP.LIM, conta = () => { LP.stats.geometrias++; };
    const trocar = (nome, fabrica) => { const O = T[nome]; if (!O) return; const C = fabrica(O); try { Object.defineProperty(C, 'name', { value: O.name }); } catch (e) { /* ignora */ } C._original = O; T[nome] = C; };
    trocar('CylinderGeometry', (O) => class extends O { constructor(rt, rb, h, rs, hs, open, ts, tl) { if (LP.ativo) { rs = min(rs, L.radial, 32); hs = 1; conta(); } super(rt, rb, h, rs, hs, open, ts, tl); } });
    trocar('ConeGeometry', (O) => class extends O { constructor(r, h, rs, hs, open, ts, tl) { if (LP.ativo) { rs = min(rs, L.radial, 32); hs = 1; conta(); } super(r, h, rs, hs, open, ts, tl); } });
    trocar('SphereGeometry', (O) => class extends O { constructor(r, w, h, ps, pl, ts, tl) { if (LP.ativo) { w = min(w, L.esferaW, 32); h = min(h, L.esferaH, 16); conta(); } super(r, w, h, ps, pl, ts, tl); } });
    trocar('TorusGeometry', (O) => class extends O { constructor(r, t, rs, ts, arc) { if (LP.ativo) { rs = min(rs, L.torusR, 12); ts = min(ts, L.torusT, 48); conta(); } super(r, t, rs, ts, arc); } });
    trocar('TorusKnotGeometry', (O) => class extends O { constructor(r, t, ts, rs, p, q) { if (LP.ativo) { ts = min(ts, 24, 64); rs = min(rs, L.torusR, 8); conta(); } super(r, t, ts, rs, p, q); } });
    trocar('CircleGeometry', (O) => class extends O { constructor(r, s, ts, tl) { if (LP.ativo) { s = min(s, L.circulo, 32); conta(); } super(r, s, ts, tl); } });
    trocar('RingGeometry', (O) => class extends O { constructor(ir, or, ts, ps, a, b) { if (LP.ativo) { ts = min(ts, L.circulo, 32); ps = 1; conta(); } super(ir, or, ts, ps, a, b); } });
    trocar('LatheGeometry', (O) => class extends O { constructor(pts, seg, ps, pl) { if (LP.ativo) { seg = min(seg, L.lathe, 12); pts = reduzirPerfil(pts, L.perfil); conta(); } super(pts, seg, ps, pl); } });
    trocar('TubeGeometry', (O) => class extends O { constructor(path, tub, r, rad, closed) { if (LP.ativo) { tub = min(tub, L.tuboT, 64); rad = min(rad, L.tuboR, 8); conta(); } super(path, tub, r, rad, closed); } });
    trocar('CapsuleGeometry', (O) => class extends O { constructor(r, len, cs, rs) { if (LP.ativo) { cs = min(cs, L.capsula, 4); rs = min(rs, L.radial, 8); conta(); } super(r, len, cs, rs); } });
    trocar('ExtrudeGeometry', (O) => class extends O { constructor(shapes, o) { if (LP.ativo && shapes) { o = Object.assign({}, o || {}); o.curveSegments = min(o.curveSegments, L.curva, 12); o.bevelSegments = min(o.bevelSegments, 1, 3); if (o.steps > 1 && !o.extrudePath) o.steps = 1; conta(); } super(shapes, o); } });
    trocar('ShapeGeometry', (O) => class extends O { constructor(shapes, cs) { if (LP.ativo && shapes) { cs = min(cs, L.curva, 12); conta(); } super(shapes, cs); } });
  }
  /** Depois de montar a cena: facetado + peças minúsculas ocultas (ou o contrário, ao desligar). */
  function aplicarNaCena(eng) {
    const g = eng && eng._group; if (!g || !eng.THREE) return;
    const mats = new Set();
    g.traverse((m) => {
      if (!m.isMesh) return;
      const arr = Array.isArray(m.material) ? m.material : [m.material];
      arr.forEach((mt) => { if (mt && 'flatShading' in mt && !mt.isShaderMaterial) mats.add(mt); });
      if (LP.ativo) {
        const geo = m.geometry; if (!geo) return;
        if (!geo.boundingSphere) try { geo.computeBoundingSphere(); } catch (e) { return; }
        const s = m.scale ? Math.max(Math.abs(m.scale.x), Math.abs(m.scale.y), Math.abs(m.scale.z)) : 1;
        if (geo.boundingSphere && geo.boundingSphere.radius * s < LP.TAMANHO_MIN && m.visible && !m.userData.lpOculta) { m.visible = false; m.userData.lpOculta = true; }
      } else if (m.userData.lpOculta) { m.visible = true; delete m.userData.lpOculta; }
    });
    mats.forEach((mt) => { const v = !!LP.ativo; if (mt.flatShading !== v) { mt.flatShading = v; mt.needsUpdate = true; } });
  }
  LP.aplicarNaCena = aplicarNaCena;
  LP.definir = function (v) {
    v = !!v; if (v === LP.ativo) return;
    LP.ativo = v; if (window.THREE) instalar(window.THREE);
    try { const V = window.View3D; if (V && V._engine && V._rebuildScene) V._rebuildScene({ completo: true }); } catch (e) { /* ignora */ }   /* [304ª] reconstrução completa (o mapa não mudou) */
  };
  /* instala quando o three.js carregar (ele é carregado sob demanda) e liga os ganchos do motor */
  const t = setInterval(() => {
    if (window.THREE && window.THREE.CylinderGeometry) instalar(window.THREE);
    const E = window.Engine3D;
    if (E && E.prototype && !E.prototype._lp) {
      E.prototype._lp = true;
      ['setScene', 'rebuildObjectIncremental'].forEach((nome) => {
        const f0 = E.prototype[nome]; if (typeof f0 !== 'function') return;
        E.prototype[nome] = function () {
          if (window.THREE) instalar(window.THREE);
          const r = f0.apply(this, arguments);
          const depois = () => { try { aplicarNaCena(this); } catch (e) { /* ignora */ } };
          if (r && typeof r.then === 'function') r.then(depois, () => {}); else depois();
          return r;
        };
      });
    }
    if (window.MapConfig && !LP._cfg) {
      LP._cfg = true;
      const ler = (c) => { if (c && 'lowPoly3D' in c) LP.definir(c.lowPoly3D === true); };
      try { if (MapConfig._cache) LP.ativo = MapConfig._cache.lowPoly3D === true; } catch (e) { /* ignora */ }
      try { MapConfig.get().then((c) => { LP.ativo = !!(c && c.lowPoly3D); }); } catch (e) { /* ignora */ }
      MapConfig.onChange(ler);
    }
    if (LP.instalado && E && E.prototype._lp && LP._cfg) clearInterval(t);
  }, 200);
  LP.reduzirPerfil = reduzirPerfil;   /* [236ª] exposto para conferência */
  window.LowPoly = LP;
})();
