/* =====================================================================================================================
 * js/piso-regioes.js — [290ª rodada, 26/10/2026] PISO: REGIÕES COM OUTRA TEXTURA e CONTORNO DE CONCRETO EM VOLTA DOS PILARES.
 *
 * Pedidos:
 *   • "Assim como há a possibilidade de acrescentar recortes no modelo do piso, deve ser possível fazer recortes e adição de regiões com outra
 *     textura." — obj.pisoPoligono.regioes = [{ pts: [[x,y]…] (coordenadas locais, como os recortes), padrao: um dos desenhos de referência do
 *     piso (concreto, lajotas, cerâmica, ladrilho…) ou 'cor' (cor lisa, campo `cor`) }]. Desenhadas com "🎨 Região" na barra do piso (a mesma
 *     polilinha do recorte: Shift = 15°, encaixe nos vértices) e editadas com os mesmos vértices (alças ciano) — ver piso-custom(-edit).js.
 *     A parte da região que passa da borda do piso (ou cai num recorte) não aparece: região ∩ (contorno − recortes) (PolyBool2D.intersecao).
 *   • "Ao colocar um pilar em cima de um piso, deve ter a opção de, no piso, colocar uma região de contorno em cimento/concreto." —
 *     obj.contornoPilares290 = { ativo, largura (m, padrão 10 cm), padrao ('concreto') }: para cada pilar do MESMO andar cujo centro cai no
 *     piso, uma região automática = a seção do pilar (retângulo girado ou círculo, no redondo) aumentada da largura. Acompanha o pilar (é
 *     calculada na hora no 2D; no 3D refaz quando o pilar ou o piso mudam).
 *   • 3D: cada região é uma lâmina (ShapeGeometry, UV em metros) logo acima do topo do piso (0,8 mm + polygonOffset, sem z-fighting),
 *     filha da malha do piso (anda/gira junto). No 2D, preenchimento com a cor da textura por cima do piso e por baixo das alças.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const PC = window.PisoCustom; if (!PC) return;
  const COR2D = { concreto: '#9c9b95', nenhum: '#8a92a3', lajota394: '#a5a9ad', lajota30: '#cfd2d4', lajota60: '#c9ccce', ceramica41: '#ecebe6', ladrilho: '#c9bba8' };
  const rot = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
  const dentro = (px, py, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const a = r[i], b = r[j]; if (((a[1] > py) !== (b[1] > py)) && (px < (b[0] - a[0]) * (py - a[1]) / (b[1] - a[1]) + a[0])) c = !c; } return c; };
  const cfgPil = (o) => Object.assign({ ativo: false, largura: 0.1, padrao: 'concreto' }, (o && o.contornoPilares290) || {});
  /** desenhos que uma região pode ter: os do piso + cor lisa */
  const PADROES = () => Object.assign({}, PC.PADROES || {}, { cor: 'Cor lisa (escolher)' });

  /** pilares do mesmo andar com o centro sobre o piso → anéis locais (seção + largura) */
  function anelPilares(obj, map) {
    const c = cfgPil(obj); if (!c.ativo || !map || !PC.tem(obj)) return [];
    const w = Math.max(0.005, Math.min(2, +c.largura || 0.1)), a0 = obj.angulo || 0, faces = PC.faces(obj.pisoPoligono.contorno, obj.pisoPoligono.furos), out = [];
    (map.objects || []).forEach((p) => {
      if (!p || p.tipo !== 'pilar' || !(window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(p, obj) : (p.piso || 0) === (obj.piso || 0)) || p.visibility === false) return;
      const l = rot(p.x - obj.x, p.y - obj.y, -a0); if (!faces.some((f) => dentro(l[0], l[1], f.outer))) return;
      const W = Math.max(0.05, +p.largura || 0.3), D = Math.max(0.05, +p.profundidade || W), ang = (p.angulo || 0) - a0;
      let pts;
      if (/redondo/.test(p.modelo || '')) { const R = Math.max(W, D) / 2 + w; pts = []; for (let i = 0; i < 32; i++) { const t = i / 32 * Math.PI * 2; pts.push([l[0] + Math.cos(t) * R, l[1] + Math.sin(t) * R]); } }
      else { const hx = W / 2 + w, hy = D / 2 + w; pts = [[-hx, -hy], [hx, -hy], [hx, hy], [-hx, hy]].map(([x, y]) => { const r = rot(x, y, ang); return [l[0] + r[0], l[1] + r[1]]; }); }
      out.push({ pts, padrao: c.padrao || 'concreto', cor: c.cor, auto: true, pilarId: p.id });
    });
    return out;
  }
  /** todas as regiões do piso: as desenhadas (com o índice) + as automáticas dos pilares */
  function regioesEfetivas(obj, map) {
    if (!PC.tem(obj)) return [];
    const R = (obj.pisoPoligono.regioes || []).map((r, i) => Object.assign({ i }, r)).filter((r) => r.pts && r.pts.length >= 3);
    return anelPilares(obj, map).concat(R);   /* as desenhadas por último: ficam por cima */
  }
  /** região ∩ (contorno − recortes) → [{ outer, holes }] (memo pela geometria) */
  const memo = new Map();
  function facesRegiao(obj, pts) {
    /* [291ª] a região também não cobre o buraco dos volumes de recorte (seção de cada volume no topo do piso) */
    const PV = window.PisoVolumes291, vols = PV ? PV.ativos(obj) : [], esp = Math.max(0.01, obj.altura || 0.2);
    const pp = obj.pisoPoligono, k = JSON.stringify([pp.contorno, pp.furos, pts, vols, vols.length ? [esp, obj.customMeshXform, obj.angulo] : 0]);
    if (memo.has(k)) return memo.get(k);
    const cortesV = vols.map((v) => { try { return PV.secao(PV.malhaVolume(v, obj, true), esp); } catch (e) { return []; } }).filter((s2) => s2.length >= 3);
    const PB = window.PolyBool2D, faces = PC.faces(pp.contorno, pp.furos), out = [];
    faces.forEach((f) => {
      const anis = (PB && PB.intersecao && PB.intersecao(pts, f.outer)) || [pts], H = f.holes.concat(cortesV);
      anis.forEach((ring) => {
        if (!H.length) { out.push({ outer: ring, holes: [] }); return; }
        const d = PB && PB.diferenca ? PB.diferenca(ring, H) : null;
        (d || [{ outer: ring, holes: H }]).forEach((x) => out.push(x));
      });
    });
    if (memo.size > 400) memo.clear(); memo.set(k, out); return out;
  }
  const cor2D = (r) => (r.padrao === 'cor' ? (r.cor || '#9c9b95') : (COR2D[r.padrao] || '#9c9b95'));

  /* ─────────────── 2D (chamado de PC.draw2D, ctx no centro/rotação do piso) ─────────────── */
  PC.desenharRegioes2D = function (renderer, ctx, obj, z) {
    const L = regioesEfetivas(obj, renderer.mapData || (window.MapView && MapView._map)); if (!L.length) return;
    const ativo = !!(window.PisoCustomEdit && PisoCustomEdit.ativo2D && PisoCustomEdit.ativo2D(renderer, obj));
    L.forEach((r) => {
      const fs = facesRegiao(obj, r.pts); if (!fs.length) return;
      ctx.save(); ctx.beginPath();
      fs.forEach((f) => [f.outer].concat(f.holes).forEach((pts) => PC.anel2D(renderer, ctx, pts, z)));   /* [305ª] recortado na tela com zoom alto (antes: caminho gigante → travava perto de 6400%) */
      ctx.fillStyle = cor2D(r); ctx.globalAlpha = 0.92; ctx.fill('evenodd'); ctx.globalAlpha = 1;
      /* textura leve: pontilhado do concreto / rejunte das lajotas (só com zoom suficiente) */
      if (z > 60 && r.padrao !== 'cor') { ctx.clip('evenodd'); ctx.fillStyle = 'rgba(0,0,0,.10)'; const b = fs[0].outer.reduce((m, p) => [Math.min(m[0], p[0]), Math.min(m[1], p[1]), Math.max(m[2], p[0]), Math.max(m[3], p[1])], [1e9, 1e9, -1e9, -1e9]); const vl = PC.vistaLocal2D && PC.vistaLocal2D(ctx, z); if (vl) { if (vl[0] > b[0]) b[0] += Math.floor((vl[0] - b[0]) / 0.05) * 0.05; if (vl[1] > b[1]) b[1] += Math.floor((vl[1] - b[1]) / 0.05) * 0.05; b[2] = Math.min(b[2], vl[2]); b[3] = Math.min(b[3], vl[3]); }   /* [305ª] só a parte visível (o pontilhado não começa mais lá no canto do piso, fora da tela) */ const passo = 0.05; let n = 0; for (let x = b[0]; x < b[2] && n < 4000; x += passo) for (let y = b[1]; y < b[3] && n < 4000; y += passo, n++) { const h = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; if (h - Math.floor(h) < 0.35) ctx.fillRect(x * z, y * z, 1.2, 1.2); } }
      ctx.restore();
      ctx.save(); ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(40,40,40,.55)'; ctx.beginPath(); fs.forEach((f) => [f.outer].concat(f.holes).forEach((pts) => PC.anel2D(renderer, ctx, pts, z))); ctx.stroke();   /* [305ª] recortado na tela */ ctx.restore();
      if (ativo && !r.auto) { ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = '#67e8f9'; ctx.lineWidth = 1.3; ctx.beginPath(); PC.anel2D(renderer, ctx, r.pts, z); ctx.stroke(); ctx.restore(); }   /* [305ª] tracejado recortado na tela (era o que mais travava com zoom alto) */
    });
  };

  /* ─────────────── 3D ─────────────── */
  const NOME = 'regioes290';
  const _texCor = new Map();
  const texCor = (T, cor) => { let t = _texCor.get(cor); if (t) return t; const cv = document.createElement('canvas'); cv.width = cv.height = 4; const g = cv.getContext('2d'); g.fillStyle = cor; g.fillRect(0, 0, 4, 4); t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.userData = { odCompartilhado: true }; _texCor.set(cor, t); return t; };
  function limpar(mesh) { const g = mesh && mesh.getObjectByName && mesh.getObjectByName(NOME); if (!g) return; g.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material && !x.material.userData.odCompartilhado) x.material.dispose(); }); g.parent.remove(g); }
  function aplicar3D(engine, mesh, obj) {
    if (!engine || !mesh || !obj) return;
    limpar(mesh);
    const map = engine.mapData || (window.MapView && MapView._map), L = regioesEfetivas(obj, map); if (!L.length) return;
    const T = engine.THREE, g = new T.Group(); g.name = NOME; const esp = Math.max(0.01, obj.altura || 0.2);
    L.forEach((r, k) => {
      const fs = facesRegiao(obj, r.pts); if (!fs.length) return;
      const shapes = fs.map((f) => { const sh = new T.Shape(f.outer.map((p) => new T.Vector2(p[0], -p[1]))); f.holes.forEach((h) => sh.holes.push(new T.Path(h.map((p) => new T.Vector2(p[0], -p[1]))))); return sh; });
      const geo = new T.ShapeGeometry(shapes, 1); geo.rotateX(-Math.PI / 2); geo.translate(0, esp + 0.0008 + k * 0.0002, 0);
      const fake = { tipo: 'piso', padrao: r.padrao === 'cor' ? 'nenhum' : (r.padrao || 'concreto'), cor: r.padrao === 'cor' ? (r.cor || '#9c9b95') : '#9c9b95', ladrilhoW: r.ladrilhoW, ladrilhoD: r.ladrilhoD };
      /* cor lisa: textura 4×4 da cor (com cor do material branca) — o motor tinge com a cor do perfil do piso as malhas SEM textura do objeto */
      const mat = r.padrao === 'cor' ? new T.MeshLambertMaterial({ color: 0xffffff, map: texCor(T, r.cor || '#9c9b95') }) : PC.materialPadrao(engine, fake, T, '#9c9b95', false);
      mat.polygonOffset = true; mat.polygonOffsetFactor = -2; mat.polygonOffsetUnits = -2;
      const m = new T.Mesh(geo, mat); m.receiveShadow = true; m.castShadow = false; m.userData.semPick = true; m.userData.regiao290 = r.auto ? 'pilar' : r.i; m.name = 'regiao290';
      g.add(m);
    });
    mesh.add(g);
    if (engine.requestRender) engine.requestRender();
  }
  const malhaDe = (engine, obj) => (engine && engine._pickMeshes || []).find((m) => m.userData && m.userData.pisoCustom && m.userData.pick && (m.userData.pick.ref === obj || (m.userData.pick.ref && m.userData.pick.ref.id === obj.id)));
  function refazer(engine, obj) { try { const mesh = malhaDe(engine, obj); if (mesh) aplicar3D(engine, mesh, mesh.userData.pick.ref || obj); } catch (e) { console.warn('[Piso 290] regiões 3D', e); } }

  const def = window.ObjectTypes && ObjectTypes.get && ObjectTypes.get('piso');
  if (def && typeof def.buildMesh3D === 'function') {
    const b0 = def.buildMesh3D;
    def.buildMesh3D = function (engine, obj) { const r = b0.apply(this, arguments); try { if (PC.tem(obj) && ((obj.pisoPoligono.regioes || []).length || cfgPil(obj).ativo)) refazer(engine, obj); } catch (e) { /* segue */ } return r; };
  }
  const a0 = PC.atualizar3D; PC.atualizar3D = function (engine, obj) { const r = a0.apply(this, arguments); if (r) refazer(engine, obj); return r; };
  const f0 = PC.forcar3D; PC.forcar3D = function (obj) { const r = f0.apply(this, arguments); try { const eng = window.View3D && View3D._engine; if (eng && obj) { const o3 = (eng.mapData && (eng.mapData.objects || []).find((x) => x.id === obj.id)) || obj; refazer(eng, o3); } } catch (e) { /* 3D fechado */ } return r; };
  /* pilar mexido no 3D (ou refeito): os pisos com contorno dos pilares do mesmo andar refazem as regiões */
  const E = window.Engine3D;
  if (E && E.prototype && E.prototype.rebuildObjectIncremental) {
    const r0 = E.prototype.rebuildObjectIncremental;
    E.prototype.rebuildObjectIncremental = function (obj) {
      const r = r0.apply(this, arguments);
      try { if (obj && obj.tipo === 'pilar' && this.mapData) (this.mapData.objects || []).forEach((o) => { if (o.tipo === 'piso' && cfgPil(o).ativo && (o.piso || 0) === (obj.piso || 0)) refazer(this, o); }); } catch (e) { /* segue */ }
      return r;
    };
  }
  /* pilar arrastado no 2D: ao soltar, o 3D aberto refaz as regiões dos pisos com contorno dos pilares */
  const MV = window.MapView;
  if (MV && typeof MV._onObjectsPointerUp === 'function') {
    const u0 = MV._onObjectsPointerUp;
    MV._onObjectsPointerUp = function () {
      const mexia = !!(this._draggingObject && this._draggingObject.tipo === 'pilar') || !!(this._moveSelDrag && (this._moveSelDrag.items || []).some((it) => it.ref && it.ref.tipo === 'pilar'));
      const r = u0.apply(this, arguments);
      if (mexia) setTimeout(() => { try { (this._map.objects || []).forEach((o) => { if (o.tipo === 'piso' && cfgPil(o).ativo) PC.forcar3D(o); }); } catch (e) { /* segue */ } }, 50);
      return r;
    };
  }
  window.PisoRegioes290 = { regioesEfetivas, facesRegiao, anelPilares, aplicar3D, refazer, cfgPil, PADROES, cor2D };
})();
