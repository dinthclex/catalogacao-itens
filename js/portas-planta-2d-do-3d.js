/* =====================================================================================================================
 * js/portas-planta-2d-do-3d.js — [341ª rodada, 11/11/2026] DESENHO 2D DAS PORTAS TIRADO DO PRÓPRIO 3D (window.PlantaPortas341)
 *
 * Pedido (verbatim): "Faça com que o desenho 2D de todas as portas correspondam às dimensões do 3D."
 *
 * Antes cada família de porta tinha o seu desenho 2D escrito à mão (retângulo do vão na cor da porta + traço da folha com a LARGURA DO VÃO,
 * arco, alguns modelos com marco/guarnição aproximados) — e as medidas do 3D (marco, guarnição, batente, folha menor que o vão, espessura da
 * folha, posição da dobradiça, folhas duplas, Porta 19 com as duas folhas escolhidas…) não batiam.
 *
 * AGORA: para cada combinação de tipo + medidas + opções (a posição no mapa não entra), a porta é montada UMA vez pelo próprio motor 3D, fora da
 * cena (um motor "de bancada", sem tela, o mesmo código das portas do Ver em 3D), fechada e aberta. Dela sai a planta vista de cima:
 *   • peças fixas (marco, batente, guarnições, perfis, trilho) — retângulos nas medidas reais, na cor do material;
 *   • cada folha — o contorno fechado (largura e espessura reais), o eixo de giro (achado comparando a folha fechada e aberta: o ponto que não
 *     se move) e o quanto ela gira (90°, 100° na grade…); folha de correr: o deslocamento.
 * O 2D desenha isso girando cada folha pelo estado atual (Aberta / ângulo / % da Porta 19 / folha secundária) e o arco tracejado do giro.
 * Montagem em segundo plano (poucas por vez); até ficar pronta (ou se o 3D não montar aquele tipo) fica o desenho de antes. Zoom pequeno
 * (vão < 14 px) também usa o desenho simples. Precisa do three.js (lib/), carregado sob demanda. JavaScript global; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const cache = new Map(), fila = [], MAX = 600;
  const DETALHE354 = new Set(['metal_amarela_x']);   /* [354ª] Porta 5: planta com todas as peças (ver medir) */
  let T = null, carregando = false, rodando = false;
  const FORA = new Set(['id', 'nome', 'x', 'y', 'posAoLongoDaParede', 'parentWallId', 'angulo', 'anguloExtra', 'piso', 'elevacaoBase', 'alturaPeitoril', 'aberta', 'anguloAbertura', 'folhas334',
    'folhaSecundariaAberta', 'anguloFolha2', 'components', 'historico', 'criadoEm', 'atualizadoEm', 'layerId', 'locked', 'visibility', 'descricao', 'patrimonio', 'tags', 'colorRGB']);
  function chave(door, esp) {
    const o = {}; Object.keys(door).sort().forEach((k) => { if (!FORA.has(k) && k.charAt(0) !== '_' && typeof door[k] !== 'function') o[k] = door[k]; });
    try { return JSON.stringify(o) + '|' + Math.round(esp * 1000); } catch (e) { return null; }
  }
  const hex = (n) => '#' + ((n >>> 0) & 0xffffff).toString(16).padStart(6, '0');
  function corDe(m) { const mt = Array.isArray(m.material) ? m.material[0] : m.material; return mt && mt.color ? { c: hex(mt.color.getHex()), vidro: !!(mt.transparent && mt.opacity < 0.7) } : { c: '#888888', vidro: false }; }

  /* ─────────── motor de bancada ─────────── */
  function montar(door, esp, aberta) {
    const E = Object.create(Engine3D.prototype);
    Object.assign(E, { THREE: T, _group: new T.Group(), pickables: [], _pickMeshes: [], _doorRuntime: new Map(), mode: 'solid', _estudio3d: true, _ready: true, _config: {} });
    E.scene = new T.Scene(); E.scene.add(E._group);
    const d = Object.assign(JSON.parse(JSON.stringify(door)), { id: 'pl341', parentWallId: 'pw341', posAoLongoDaParede: 20, alturaPeitoril: 0, elevacaoBase: 0, piso: 0, anguloExtra: 0, components: [] });
    if (aberta) Object.assign(d, { aberta: true, anguloAbertura: 90, folhas334: [1, 1], folhaSecundariaAberta: true, anguloFolha2: 90 }); else Object.assign(d, { aberta: false, anguloAbertura: 0, folhas334: [0, 0], folhaSecundariaAberta: false, anguloFolha2: 0 });
    const md = { id: 'bancada341', walls: [{ id: 'pw341', x1: -20, y1: 0, x2: 20, y2: 0, espessura: esp, height: 3, piso: 0 }], portas: [d], janelas: [], objects: [], alturaPiso: 2.8 };
    E.mapData = md; E._buildDoorOrWindowMesh(d, 'porta', md); E._group.updateWorldMatrix(true, true);
    const rt = E._doorRuntime.get('pl341'), folhas = [];
    if (rt && rt.leafMesh) folhas.push({ k: 'p', obj: rt.leafMesh }); else if (rt && rt.slide && rt.slide.mesh) folhas.push({ k: 'p', obj: rt.slide.mesh });   /* folha de correr */
    if (rt && rt.folha2 && rt.folha2.mesh) folhas.push({ k: 'f2', obj: rt.folha2.mesh });
    if (rt && rt.folha2_265 && rt.folha2_265.mesh) folhas.push({ k: 'f3', obj: rt.folha2_265.mesh });   /* [354ª] 2ª folha das esquadrias (Porta 5, Portas 20–22): gira no 2D também */
    const g = E._gr334 && E._gr334.get('pl341'); if (g) g.folhas.forEach((f) => folhas.push({ k: 'g' + f.idx, obj: f.grupo }));
    return { E, folhas };
  }
  function caixa2D(m) {   /* retângulo em planta (x = ao longo da parede, y = Z do 3D) */
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; if (!isFinite(b.min.x)) return null;
    const v = new T.Vector3(); let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < 8; i++) { v.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(m.matrixWorld); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); z0 = Math.min(z0, v.z); z1 = Math.max(z1, v.z); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
    return { x0, x1, y0: z0, y1: z1, alt: y1 - y0, h0: y0, h1: y1 };
  }
  function medir(door, esp) {
    const CL = DETALHE354.has(door.tipo) && window.EsquadriasAluminio && EsquadriasAluminio.HELP && EsquadriasAluminio.HELP.Coletor;   /* [354ª] peças separadas (não fundidas por material) */
    if (CL) CL.semJuntar354 = true; let A, B; try { A = montar(door, esp, false); B = montar(door, esp, true); } finally { if (CL) CL.semJuntar354 = false; }
    const naFolha = new Set();
    A.folhas.forEach((f) => f.obj.traverse((x) => naFolha.add(x)));
    /* [354ª] "Sobre a 'Porta 5', o desenho 2D dela deve ter os detalhes como numa visão top-down com z infinito. As dobradiças devem ser
       representadas, também." — nas portas DETALHE354 entram também as peças baixas (dobradiças, trincos, ferrolhos: antes só peças com mais de
       25 cm de altura) e, dentro de cada folha, cada peça dela (o X em relevo, as travessas), girando junto com a folha. */
    const det354 = DETALHE354.has(door.tipo), altMin = det354 ? 0.004 : 0.25;
    const fixas = [], vistos = new Set();
    A.E._group.traverse((m) => {
      if (!m.isMesh || !m.visible || naFolha.has(m) || !m.geometry) return; let q = m; while (q) { if (!q.visible) return; q = q.parent; }
      const r = caixa2D(m); if (!r || r.alt < altMin || (r.x1 - r.x0) * (r.y1 - r.y0) < 1e-6) return;
      if (det354 && r.h0 > 1.3 && (r.x1 - r.x0) > 0.6 * (+door.largura || 0.8)) return;   /* [354ª] planta = corte a ~1,3 m: a travessa/verga de cima não cobre as folhas */
      const k = [r.x0, r.x1, r.y0, r.y1].map((v) => v.toFixed(4)).join(','); if (vistos.has(k)) return; vistos.add(k);
      const c = corDe(m); fixas.push({ x0: r.x0, x1: r.x1, y0: r.y0, y1: r.y1, cor: c.c, vidro: c.vidro, a: (r.x1 - r.x0) * (r.y1 - r.y0) });
    });
    fixas.sort((a, b) => b.a - a.a);   /* maiores primeiro (as menores por cima) */
    const folhas = [];
    A.folhas.forEach((fa) => {
      const fb = B.folhas.find((x) => x.k === fa.k); if (!fb) return;
      let u = null, cor = null, area = 0; const partes = [];
      fa.obj.traverse((m) => { if (!m.isMesh || !m.visible || !m.geometry) return; const r = caixa2D(m); if (det354 && r && r.alt >= 0.004 && (r.x1 - r.x0) * (r.y1 - r.y0) > 1e-7) { const c0 = corDe(m); partes.push({ x0: r.x0, x1: r.x1, y0: r.y0, y1: r.y1, cor: c0.c, vidro: c0.vidro, a: (r.x1 - r.x0) * (r.y1 - r.y0) }); } if (!r || r.alt < 0.4) return; u = u ? { x0: Math.min(u.x0, r.x0), x1: Math.max(u.x1, r.x1), y0: Math.min(u.y0, r.y0), y1: Math.max(u.y1, r.y1) } : r; const a = (r.x1 - r.x0) * (r.y1 - r.y0); if (a > area) { area = a; cor = corDe(m).c; } });
      if (!u) return;
      /* transformação fechada → aberta em planta: ponto fixo = eixo; ângulo = giro */
      const R = new T.Matrix4().multiplyMatrices(fb.obj.matrixWorld, new T.Matrix4().copy(fa.obj.matrixWorld).invert()), e = R.elements;
      const a11 = e[0], a12 = e[8], a21 = e[2], a22 = e[10], tx = e[12], tz = e[14];
      const giro = Math.atan2(a21, a11), det = (1 - a11) * (1 - a22) - a12 * a21;
      if (Math.abs(giro) > 0.05 && Math.abs(det) > 1e-6) {
        const px = ((1 - a22) * tx + a12 * tz) / det, py = (a21 * tx + (1 - a11) * tz) / det;
        folhas.push({ k: fa.k, ret: u, px, py, giro, cor, partes: partes.sort((a, b) => b.a - a.a) });
      } else folhas.push({ k: fa.k, ret: u, dx: tx, dy: tz, cor, partes: partes.sort((a, b) => b.a - a.a) });   /* de correr */
    });
    [A, B].forEach((X) => X.E._group.traverse((m) => { if (m.isMesh && m.geometry) try { m.geometry.dispose(); } catch (er) { /* ignora */ } }));
    return { fixas, folhas };
  }

  /* ─────────── fila de montagem ─────────── */
  function pedir(door, esp, k) {
    if (cache.has(k)) return; cache.set(k, 'pendente'); fila.push({ door: JSON.parse(JSON.stringify(door)), esp, k });
    if (cache.size > MAX) { const it = cache.keys().next().value; cache.delete(it); }
    processar();
  }
  function processar() {
    if (rodando || !fila.length) return;
    if (!T) { if (carregando || !window.Engine3D || !Engine3D._loadThree) return; carregando = true; Engine3D._loadThree().then((t) => { T = t; carregando = false; processar(); }).catch(() => { carregando = false; }); return; }
    rodando = true;
    setTimeout(() => {
      const t0 = performance.now(); let n = 0;
      while (fila.length && performance.now() - t0 < 25) { const it = fila.shift(); try { cache.set(it.k, medir(it.door, it.esp)); } catch (e) { cache.set(it.k, null); console.warn('[Planta 2D da porta]', it.door.tipo, e); } n++; }
      rodando = false; if (n) redesenhar(); if (fila.length) processar();
    }, 30);
  }
  function redesenhar() { try { if (window.MapView) MapView._redrawDirty = true; } catch (e) { /* ignora */ } }

  /* ─────────── estado atual de cada folha (0 = fechada, 1 = aberta como na montagem "aberta") ─────────── */
  function fracao(door, k) {
    if (k === 'p') { const a = (door.anguloAbertura != null && door.anguloAbertura !== '') ? +door.anguloAbertura : (door.aberta ? 90 : 0); return Math.max(0, Math.min(1, (a || 0) / 90)); }
    if (k === 'f2') return door.folhaSecundariaAberta ? 1 : 0;
    if (k === 'f3') { const s = window.EsquadriasAluminio && EsquadriasAluminio.cfgDe ? EsquadriasAluminio.cfgDe(door) : {}; return (s.ambasFolhas !== false && door.ambasFolhas !== false) ? fracao(door, 'p') : Math.max(0, Math.min(1, (+door.anguloFolha2 || 0) / 90)); }
    if (k.charAt(0) === 'g') { const PG = window.PortasMacanetaGrade334; return PG && PG.alvoFolha ? PG.alvoFolha(door, +k.slice(1)) : 0; }
    return 0;
  }

  /* ─────────── desenho ─────────── */
  function desenhar(rd, ctx, door, pos, s, P, espM) {
    const z = rd.view.zoom, W = +door.largura || 0.8, corPorta = door.colorRGB ? 'rgb(' + door.colorRGB.join(',') + ')' : null;
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate((pos.angulo || 0) + (rd.view.rot || 0)); ctx.setLineDash([]);
    ctx.fillStyle = '#0a0d11'; ctx.fillRect(-W / 2 * z, -espM / 2 * z, W * z, espM * z);   /* o vão (aberto, como no 3D) */
    const lw = Math.max(0.75, Math.min(1.5, 0.004 * z));
    P.fixas.forEach((r) => { ctx.fillStyle = r.vidro ? 'rgba(160,215,235,0.55)' : r.cor; ctx.fillRect(r.x0 * z, r.y0 * z, (r.x1 - r.x0) * z, (r.y1 - r.y0) * z); ctx.strokeStyle = 'rgba(226,232,240,0.55)'; ctx.lineWidth = lw; ctx.strokeRect(r.x0 * z, r.y0 * z, (r.x1 - r.x0) * z, (r.y1 - r.y0) * z); });
    P.folhas.forEach((f) => {
      const fr = fracao(door, f.k), R = f.ret, cs = [[R.x0, R.y0], [R.x1, R.y0], [R.x1, R.y1], [R.x0, R.y1]];
      let pts;
      if (f.giro != null) {
        const a = f.giro * fr, c = Math.cos(a), sn = Math.sin(a); pts = cs.map(([x, y]) => [f.px + (x - f.px) * c - (y - f.py) * sn, f.py + (x - f.px) * sn + (y - f.py) * c]);
        /* arco tracejado: do canto livre (o mais longe do eixo) fechado até o giro todo */
        let far = cs[0], dm = -1; cs.forEach((p) => { const d = Math.hypot(p[0] - f.px, p[1] - f.py); if (d > dm) { dm = d; far = p; } });
        const a0 = Math.atan2(far[1] - f.py, far[0] - f.px); ctx.strokeStyle = corPorta || f.cor; ctx.lineWidth = 1; ctx.setLineDash([4, 3]);
        ctx.beginPath(); if (dm * z > 2500 && rd._arcoVisivel2D) rd._arcoVisivel2D(ctx, f.px * z, f.py * z, dm * z, Math.min(a0, a0 + f.giro), Math.max(a0, a0 + f.giro)); else ctx.arc(f.px * z, f.py * z, dm * z, a0, a0 + f.giro, f.giro < 0); ctx.stroke(); ctx.setLineDash([]);
      } else pts = cs.map(([x, y]) => [x + (f.dx || 0) * fr, y + (f.dy || 0) * fr]);
      ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x * z, y * z) : ctx.moveTo(x * z, y * z))); ctx.closePath();
      ctx.fillStyle = (f.k === 'p' || f.k === 'f2') && corPorta ? corPorta : f.cor; ctx.fill(); ctx.strokeStyle = 'rgba(226,232,240,0.7)'; ctx.lineWidth = lw; ctx.stroke();
      if (DETALHE354.has(door.tipo) && f.giro != null) { const rr = Math.max(2, 0.011 * z); ctx.beginPath(); ctx.arc(f.px * z, f.py * z, rr, 0, Math.PI * 2); ctx.fillStyle = '#c9cdd2'; ctx.fill(); ctx.strokeStyle = 'rgba(15,18,22,0.8)'; ctx.lineWidth = 1; ctx.stroke(); }   /* [354ª] pino das dobradiças (vistas de cima, as da folha ficam no mesmo ponto) */
      if (f.partes && f.partes.length > 1 && W * z > 40) {   /* [354ª] peças de dentro da folha, giradas com ela */
        const tr = f.giro != null ? (() => { const a2 = f.giro * fr, c2 = Math.cos(a2), s2 = Math.sin(a2); return ([x, y]) => [f.px + (x - f.px) * c2 - (y - f.py) * s2, f.py + (x - f.px) * s2 + (y - f.py) * c2]; })() : ([x, y]) => [x + (f.dx || 0) * fr, y + (f.dy || 0) * fr];
        ctx.lineWidth = Math.max(0.5, lw * 0.6);
        f.partes.forEach((q, i) => { if (i === 0) return; const ps = [[q.x0, q.y0], [q.x1, q.y0], [q.x1, q.y1], [q.x0, q.y1]].map(tr); ctx.beginPath(); ps.forEach(([x, y], k) => (k ? ctx.lineTo(x * z, y * z) : ctx.moveTo(x * z, y * z))); ctx.closePath(); ctx.fillStyle = q.vidro ? 'rgba(160,215,235,0.55)' : q.cor; ctx.fill(); ctx.strokeStyle = 'rgba(15,18,22,0.55)'; ctx.stroke(); });
      }
    });
    ctx.restore();
  }
  function instalar() {
    const R = window.Map2DRenderer; if (!R || !R.prototype || typeof R.prototype._drawDoorShape !== 'function') return false; if (R.prototype._planta341) return true;
    if (!R.prototype._det2D335 && instalar.n < 30) return false;   /* por fora dos outros desenhos (eles ficam de reserva) */
    R.prototype._planta341 = true;
    const d0 = R.prototype._drawDoorShape;
    R.prototype._drawDoorShape = function (ctx, door, pos, s) {
      try {
        const cfg = (window.MapConfig && MapConfig._cache) || {};
        if (cfg.plantaPortas3D341 !== false && door && window.Engine3D) {
          const z = this.view.zoom, W = +door.largura || 0.8, espM = Math.max(0.02, (pos.wall && +pos.wall.espessura) || 0.05);
          if (W * z >= 14) {
            const k = chave(door, espM), P = k && cache.get(k);
            if (P && P !== 'pendente') { desenhar(this, ctx, door, pos, s, P, espM); return { largura: W * z, esp: Math.max(2, espM * z) }; }
            if (k && P === undefined) pedir(door, espM, k);
          }
        }
      } catch (e) { /* cai no desenho de antes */ }
      return d0.apply(this, arguments);
    };
    return true;
  }
  (function tentar(n) { instalar.n = n; if (!instalar() && n < 60) setTimeout(() => tentar(n + 1), 250); })(0);
  window.PlantaPortas341 = { DETALHE354, medir: (door, esp) => (T ? medir(door, esp || 0.15) : null), cache, chave, _carregar: () => (window.Engine3D ? Engine3D._loadThree().then((t) => { T = t; return true; }) : Promise.resolve(false)) };
})();
