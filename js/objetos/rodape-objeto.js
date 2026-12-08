/* =====================================================================================================================
 * js/objetos/rodape-objeto.js — [328ª rodada, 03/11/2026] RODAPÉ como OBJETO à parte (tipo 'rodape') — window.Rodape328
 *
 * Pedido verbatim: "Sobre o objeto parede, o rodapé deve ser retirado do objeto parede e se tornar um objeto à parte. Deve ser possível
 * colocar texturas de piso nele."
 *
 * • Objeto 'rodape' (ObjDet): Largura = comprimento, Profundidade = espessura, Altura = altura do rodapé. A face de trás (z local −) encosta na
 *   parede; a da frente (+z) fica à mostra. Perfil do topo: reto, chanfrado, boleado (meia-cana) ou reto com friso.
 * • Material: os do rodapé de antes (madeira, MDF, cerâmica, granito, PVC, alumínio, faixa pintada) OU qualquer desenho de referência do Piso
 *   (lajotas, cerâmica, concreto, ladrilho com medida livre, cesteiro, manta vinílica, granilite, lajota de concreto, brita, carpete…), com as
 *   coordenadas de textura em METROS (as juntas ficam na medida certa, como no piso).
 * • Na janela da Parede, a seção "🪵 Rodapé" agora CRIA objetos Rodapé ao longo da parede (na face A, B ou nas duas), cortados nos vãos das
 *   portas e das janelas que descem abaixo da altura do rodapé.
 * • Mapas antigos: o rodapé que estava gravado na parede (w.rodape.ativo) vira objeto(s) sozinho, uma única vez (w.rodape.migrado328), com o
 *   mesmo material, cor, altura, espessura e faces.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const OD = window.ObjDet; if (!OD || !OD.registrar) return;
  const ROD_MATS = { madeira: 'Madeira', mdf: 'MDF branco', ceramica: 'Cerâmica / porcelanato', granito: 'Granito', pvc: 'PVC / poliestireno', aluminio: 'Alumínio', pintura: 'Pintura (faixa pintada)' };
  const ROD_COR = { madeira: '#8a4f24', mdf: '#f3f1ec', ceramica: '#b8b2a7', granito: '#5b5550', pvc: '#e7e5e0', aluminio: '#b7bcc2', pintura: '#5a4a3a' };
  const PERFIS = { reto: 'Reto', chanfrado: 'Chanfrado no topo', boleado: 'Boleado (topo arredondado)', friso: 'Reto com friso perto do topo' };
  const PAD = { material: 'madeira', cor: '', perfil: 'reto' };
  const num = (v, d) => (Number.isFinite(+v) && v !== '' && v != null ? +v : d);
  const cm = (m) => Math.round(m * 1000) / 10;
  const cfg = (o) => { const r = Object.assign({}, PAD, (o && o.rodape328) || {}); if (!r.cor) r.cor = ROD_COR[r.material] || '#8a4f24'; return r; };
  /** desenhos de piso disponíveis (os do Piso: PisoCustom.PADROES já inclui os de PisosReferencia) */
  const padroesPiso = () => { const P = (window.PisoCustom && PisoCustom.PADROES) || {}; const o = {}; Object.keys(P).forEach((k) => { if (k !== 'nenhum' && k !== 'modular60') o[k] = P[k]; }); return o; };
  const ehPiso = (mat) => !ROD_MATS[mat] && !!padroesPiso()[mat];

  // ─────────────────────────── materiais ───────────────────────────
  function materialDe(c, s, W, H) {
    const { T, K, engine, wf } = c;
    if (!ehPiso(s.material)) {
      const RP = window.RevestimentoParede;
      if (RP && RP.material) try { const m = RP.material(T, wf, 'rod:' + s.material, s.cor); if (m) { m.userData = Object.assign({}, m.userData, { uvMetros: true }); return m; } } catch (e) { /* cai no simples */ }
      return K.pintado(s.cor);
    }
    const cache = engine._rodape328 || (engine._rodape328 = new Map()), PR = window.PisosReferencia, PC = window.PisoCustom;
    /* objeto de mentira com o contorno da face (u = comprimento, v = altura) para os desenhos que dependem do contorno (granilite, faixas) */
    const falso = { tipo: 'piso', largura: W, profundidade: H, pisoPoligono: { contorno: [[-W / 2, 0], [W / 2, 0], [W / 2, H], [-W / 2, H]], furos: [] }, ladrilhoW: s.ladrilhoW, ladrilhoD: s.ladrilhoD, pisoRef: s.pisoRef };
    let kind = null, m = null;
    if (PR && PR.NOVOS && PR.NOVOS[s.material]) kind = PR.kindDe(s.material, falso);
    else if (PC && PC.kindDe) kind = PC.kindDe(s.material, falso);
    if (!kind) return K.pintado(s.cor);
    const chave = kind + '|' + (s.material === 'carpete' ? s.cor : ''); if (cache.has(chave)) return cache.get(chave);
    try {
      if (PR && PR.NOVOS && PR.NOVOS[s.material]) m = PR.material(T, kind);
      else if (engine._getProceduralFloorTexture) m = new T.MeshLambertMaterial({ map: engine._getProceduralFloorTexture(kind, 1, 1), color: 0xffffff });
    } catch (e) { m = null; }
    if (!m) m = K.pintado(s.cor);
    else m.userData = Object.assign({}, m.userData, { uvMetros: true, rodape328: true });
    cache.set(chave, m); return m;
  }

  // ─────────────────────────── geometria ───────────────────────────
  /** seção no plano (z, y): z de −D/2 (encostado na parede) a +D/2 (frente), y de 0 a H */
  function secao(T, perfil, D, H) {
    const z0 = -D / 2, z1 = D / 2, s = new T.Shape(); s.moveTo(z0, 0); s.lineTo(z1, 0);
    if (perfil === 'chanfrado') { const c = Math.min(D * 0.7, H * 0.3); s.lineTo(z1, H - c); s.lineTo(z1 - c, H); }
    else if (perfil === 'boleado') { const r = Math.min(D * 0.95, H * 0.45); s.lineTo(z1, H - r); for (let i = 1; i <= 10; i++) { const a = (i / 10) * Math.PI / 2; s.lineTo(z1 - r + Math.cos(a) * r, H - r + Math.sin(a) * r); } }
    else if (perfil === 'friso') { const fy = Math.max(0.004, H - Math.min(0.018, H * 0.2)), fh = Math.min(0.004, H * 0.05), fp = Math.min(0.003, D * 0.3); s.lineTo(z1, fy - fh / 2); s.lineTo(z1 - fp, fy - fh / 2); s.lineTo(z1 - fp, fy + fh / 2); s.lineTo(z1, fy + fh / 2); s.lineTo(z1, H); }
    else s.lineTo(z1, H);
    s.lineTo(z0, H); s.closePath(); return s;
  }
  function construir(P, c) {
    const { T, W, H, D, obj } = c, s = cfg(obj), mat = materialDe(c, s, W, H);
    const g = new T.ExtrudeGeometry(secao(T, s.perfil, Math.max(0.002, D), Math.max(0.005, H)), { depth: Math.max(0.01, W), bevelEnabled: false, curveSegments: 8 });
    g.rotateY(-Math.PI / 2); g.translate(W / 2, 0, 0);
    P.add(g, mat, 0, 0, 0, {});
  }

  // ─────────────────────────── criar ao longo de uma parede ───────────────────────────
  /** trechos [t0, t1] (m, ao longo da parede) sem portas nem janelas baixas */
  function trechosLivres(map, w, H) {
    const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1), vaos = [];
    (map.portas || []).forEach((d) => { if (d.parentWallId !== w.id) return; const l = num(d.largura, 0.8), p = num(d.posAoLongoDaParede, 0); vaos.push([p - l / 2, p + l / 2]); });
    (map.janelas || []).forEach((j) => { if (j.parentWallId !== w.id) return; if (num(j.alturaPeitoril, 1) >= H) return; const l = num(j.largura, 1), p = num(j.posAoLongoDaParede, 0); vaos.push([p - l / 2, p + l / 2]); });
    vaos.sort((a, b) => a[0] - b[0]);
    const out = []; let t = 0;
    vaos.forEach(([a, b]) => { a = Math.max(0, a); b = Math.min(L, b); if (a - t > 0.02) out.push([t, a]); t = Math.max(t, b); });
    if (L - t > 0.02) out.push([t, L]);
    return out;
  }
  /** [329ª] novo t (m, ao longo da parede) da ponta k (0 = início, 1 = fim) do rodapé da face f, ou null para manter */
  function pontaAjustada(map, w, f, k, g) {
    const J = k === 0 ? { x: w.x1, y: w.y1 } : { x: w.x2, y: w.y2 }, uj = k === 0 ? { x: g.ux, y: g.uy } : { x: -g.ux, y: -g.uy }, nA = { x: g.nx, y: g.ny };
    const cruz = (a, b) => a.x * b.y - a.y * b.x, dot = (a, b) => a.x * b.x + a.y * b.y;
    const inter = (A0, ua, B0, v) => { const den = cruz(ua, v); if (Math.abs(den) < 1e-6) return null; return cruz({ x: B0.x - A0.x, y: B0.y - A0.y }, v) / den; };
    const tDe = (sv) => (k === 0 ? sv : g.L - sv);
    const mesmoAndar = (o) => (o.piso || 0) === (w.piso || 0);
    /* 1º: outra parede com um vértice aqui (canto) */
    for (const o of (map.walls || [])) {
      if (o === w || o.id === w.id || !mesmoAndar(o)) continue;
      const Lo = Math.hypot(o.x2 - o.x1, o.y2 - o.y1); if (Lo < 0.02) continue;
      let v = null; if (Math.hypot(o.x1 - J.x, o.y1 - J.y) < 0.01) v = { x: (o.x2 - o.x1) / Lo, y: (o.y2 - o.y1) / Lo }; else if (Math.hypot(o.x2 - J.x, o.y2 - J.y) < 0.01) v = { x: (o.x1 - o.x2) / Lo, y: (o.y1 - o.y2) / Lo };
      if (!v || Math.abs(cruz(uj, v)) < 0.02) continue;   /* colinear: continuação, não é canto */
      const m0 = { x: -v.y, y: v.x }, eo = Math.max(0.005, num(o.espessura, 0.12)) / 2, externo = dot(nA, v) < 0;
      const m = (dot(m0, uj) < 0) === externo ? m0 : { x: -m0.x, y: -m0.y }, fo = (m.x * (o.y2 - o.y1) - m.y * (o.x2 - o.x1)) > 0 ? 'b' : 'a';   /* lado da outra parede (só para o revestimento) */
      const offA = externo ? g.off + g.D / 2 : g.off, offB = externo ? eo + g.fora(o, fo) + g.D + 0.0005 : eo + g.fora(o, fo);
      const sv = inter({ x: J.x + nA.x * offA, y: J.y + nA.y * offA }, uj, { x: J.x + m.x * offB, y: J.y + m.y * offB }, v);
      if (sv != null && Math.abs(sv) < 2) return +tDe(sv).toFixed(4);
    }
    /* 2º: a ponta encostada no corpo de outra parede (junção em T): o rodapé para na face dela */
    for (const o of (map.walls || [])) {
      if (o === w || o.id === w.id || !mesmoAndar(o)) continue;
      const Lo = Math.hypot(o.x2 - o.x1, o.y2 - o.y1); if (Lo < 0.02) continue;
      const v = { x: (o.x2 - o.x1) / Lo, y: (o.y2 - o.y1) / Lo }, tp = (J.x - o.x1) * v.x + (J.y - o.y1) * v.y, eo = Math.max(0.005, num(o.espessura, 0.12)) / 2;
      if (tp < 0.02 || tp > Lo - 0.02) continue; const d = Math.abs((J.x - o.x1) * v.y - (J.y - o.y1) * v.x); if (d > eo + 0.01 || Math.abs(cruz(uj, v)) < 0.2) continue;
      const m0 = { x: -v.y, y: v.x }, m = dot(m0, uj) > 0 ? m0 : { x: -m0.x, y: -m0.y }, P = { x: o.x1 + v.x * tp, y: o.y1 + v.y * tp };
      const sv = inter({ x: J.x + nA.x * g.off, y: J.y + nA.y * g.off }, uj, { x: P.x + m.x * eo, y: P.y + m.y * eo }, v);
      if (sv != null && Math.abs(sv) < 2) return +tDe(sv).toFixed(4);
    }
    return null;
  }
  /** cria os objetos Rodapé na(s) face(s) da parede; opc = { faces:'a'|'b'|'ambas', material, cor, altura, espessura, perfil }. Devolve a lista. */
  function criarNaParede(map, w, opc) {
    const M = window.Mapping; if (!M || !M.addObject || !map || !w) return [];
    const H = Math.max(0.01, num(opc.altura, 0.1)), D = Math.max(0.002, num(opc.espessura, 0.015)), L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1); if (L < 0.02) return [];
    const ux = (w.x2 - w.x1) / L, uy = (w.y2 - w.y1) / L, a = Math.atan2(uy, ux), esp = Math.max(0.005, num(w.espessura, 0.12));
    /* face A = à esquerda de quem anda da ponta 1 para a ponta 2 (vista de cima, y do mapa para baixo): normal (uy, −ux); face B = (−uy, ux) */
    const faces = opc.faces === 'a' ? ['a'] : opc.faces === 'b' ? ['b'] : ['a', 'b'], novos = [];
    const rev = window.RevestimentoParede && RevestimentoParede.cfg ? RevestimentoParede.cfg(w) : null;
    faces.forEach((f) => {
      const nx = f === 'a' ? uy : -uy, ny = f === 'a' ? -ux : ux;
      /* por fora do revestimento em faixas, se a face tiver um */
      const fora = rev && rev.ativo && (rev.faces === 'ambas' || rev.faces === f) ? 0.012 : 0, off = esp / 2 + fora + D / 2 + 0.0005;
      /* [329ª] pendência da 328ª: "rodapé estendido até o canto externo das paredes" — antes o rodapé ia pela linha de centro da parede (de
         0 a L) e, no canto EXTERNO, parava alguns centímetros antes (faltava a metade da espessura da outra parede); no canto INTERNO
         entrava na outra parede. Agora cada ponta procura a parede ligada ali (vértice em comum, ou a ponta encostada no corpo de outra —
         junção em T) e o rodapé vai até a linha certa: no canto externo, até o encontro das faces de FORA dos dois rodapés (fecha a quina);
         no interno e no T, até a face da outra parede. */
      const ext = [0, 1].map((k) => pontaAjustada(map, w, f, k, { ux, uy, L, nx, ny, off, D, fora: (o2, f2) => { const r2 = window.RevestimentoParede && RevestimentoParede.cfg ? RevestimentoParede.cfg(o2) : null; return r2 && r2.ativo && (r2.faces === 'ambas' || r2.faces === f2) ? 0.012 : 0; } }));
      /* e onde outra parede encosta NESTA face (junção em T vinda deste lado), o rodapé é cortado na largura dela */
      const cortes = [];
      (map.walls || []).forEach((o) => {
        if (o === w || o.id === w.id || (o.piso || 0) !== (w.piso || 0)) return; const Lo = Math.hypot(o.x2 - o.x1, o.y2 - o.y1); if (Lo < 0.02) return;
        [[o.x1, o.y1, o.x2, o.y2], [o.x2, o.y2, o.x1, o.y1]].forEach(([ex, ey, qx, qy]) => {
          const tp = (ex - w.x1) * ux + (ey - w.y1) * uy, dl = (ex - w.x1) * nx + (ey - w.y1) * ny; if (tp < 0.02 || tp > L - 0.02) return;
          if (dl < -0.01 || dl > esp / 2 + 0.01) return;   /* a ponta da outra parede está na face deste lado */
          const vx = (qx - ex) / Lo, vy = (qy - ey) / Lo, sn = Math.abs(vx * uy - vy * ux); if (sn < 0.2 || (vx * nx + vy * ny) <= 0) return;   /* sai para este lado */
          const hw = Math.max(0.005, num(o.espessura, 0.12)) / 2 / sn + Math.abs(vx * ux + vy * uy) / sn * (esp / 2);
          cortes.push([tp - hw, tp + hw]);
        });
      });
      const cortar = (seg) => cortes.reduce((acc, [c0, c1]) => acc.flatMap(([a0, a1]) => (c1 <= a0 || c0 >= a1) ? [[a0, a1]] : [[a0, c0], [c1, a1]].filter(([x0, x1]) => x1 - x0 > 0.02)), [seg]);
      trechosLivres(map, w, H).map(([t0, t1]) => [t0 <= 1e-6 && ext[0] != null ? ext[0] : t0, t1 >= L - 1e-6 && ext[1] != null ? ext[1] : t1]).flatMap(cortar).filter(([t0, t1]) => t1 - t0 > 0.02).forEach(([t0, t1]) => {
        const tm = (t0 + t1) / 2, cx = w.x1 + ux * tm + nx * off, cy = w.y1 + uy * tm + ny * off;
        /* objeto com angulo = a: x local = direção da parede, +z local = (−uy, ux) = face B; para a face A, gira 180° */
        const o = M.addObject(map, cx, cy, 'rodape', { angulo: f === 'a' ? a + Math.PI : a, largura: +(t1 - t0).toFixed(4), profundidade: D, altura: H, piso: w.piso || 0, elevacao: num(w.elevacaoBase, 0), modelo: 'reto',
          rodape328: { material: opc.material || 'madeira', cor: opc.cor || '', perfil: opc.perfil || 'reto' }, paredeId328: w.id, face328: f, nome: 'Rodapé ' + (w.nome || '') + ' (' + f.toUpperCase() + ')' });
        if (o && w.layerId) o.layerId = w.layerId;
        if (o) novos.push(o);
      });
    });
    return novos;
  }
  function atualizarVistas(origem) {
    try { const MV = window.MapView; if (MV) { MV._redrawDirty = true; if (MV._saveMap) MV._saveMap(origem || 'rodapé'); } } catch (e) { /* ignora */ }
    try { const V = window.View3D; if (V && V._engine && V._rebuildScene) V._rebuildScene(); } catch (e) { /* ignora */ }
  }
  /** mapa ativo que contém a parede */
  const mapaDe = (w) => [window.View3D && View3D._map, window.MapView && MapView._map].find((m) => m && (m.walls || []).some((x) => x === w || (w && x.id === w.id))) || null;

  /* mapas antigos: rodapé gravado na parede → objeto(s), uma vez */
  function migrar(map) {
    if (!map || !Array.isArray(map.walls)) return 0; let n = 0;
    map.walls.forEach((w) => {
      const r = w && w.rodape; if (!r || !r.ativo || r.migrado328 || w.divisoria) return;
      const novos = criarNaParede(map, w, { faces: r.faces || 'ambas', material: r.material || 'madeira', cor: r.cor || '', altura: num(r.altura, 0.1), espessura: num(r.espessura, 0.015), perfil: r.material === 'pintura' ? 'reto' : 'friso' });
      w.rodape = Object.assign({}, r, { ativo: false, migrado328: true }); n += novos.length;
    });
    return n;
  }
  let ultMapa = null;
  setInterval(() => {
    const map = (window.MapView && MapView._map) || (window.View3D && View3D._map); if (!map || !Array.isArray(map.walls)) return;
    if (map === ultMapa && !map.walls.some((w) => w && w.rodape && w.rodape.ativo && !w.rodape.migrado328)) return;
    ultMapa = map; const n = migrar(map);
    if (n) { atualizarVistas('rodapé da parede → objeto Rodapé'); try { if (window.Utils && Utils.toast) Utils.toast('🪵 O rodapé das paredes virou objeto à parte (' + n + ' Rodapé' + (n > 1 ? 's' : '') + '): agora aceita as texturas de piso.', { type: 'ok' }); } catch (e) { /* ignora */ } }
  }, 1500);

  // ─────────────────────────── painel do objeto ───────────────────────────
  const opcoesMaterial = (sel) => '<optgroup label="Rodapé">' + Object.keys(ROD_MATS).map((k) => '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + ROD_MATS[k] + '</option>').join('') + '</optgroup>'
    + '<optgroup label="Texturas de piso">' + Object.entries(padroesPiso()).map(([k, t]) => '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + t + '</option>').join('') + '</optgroup>';
  function painelExtra(o) {
    const s = cfg(o);
    return '<div class="map-panel-section rod328"><div class="map-panel-section-title">🪵 Rodapé</div>'
      + '<div style="font-size:11px;opacity:.8">Largura = comprimento, Profundidade = espessura, Altura = altura do rodapé. A face de trás encosta na parede.</div>'
      + '<label class="map-panel-field"><span>Material</span><select id="rod-mat">' + opcoesMaterial(s.material) + '</select></label>'
      + (!ehPiso(s.material) || s.material === 'carpete' ? '<label class="map-panel-field"><span>Cor</span><input type="color" id="rod-cor" value="' + s.cor + '"></label>' : '')
      + (s.material === 'ladrilho' ? '<label class="map-panel-field"><span>Peça: comprimento (cm)</span><input type="number" step="any" id="rod-lw" value="' + cm(num(s.ladrilhoW, 0.394)) + '"></label><label class="map-panel-field"><span>Peça: altura (cm)</span><input type="number" step="any" id="rod-ld" value="' + cm(num(s.ladrilhoD, num(s.ladrilhoW, 0.394))) + '"></label>' : '')
      + '<label class="map-panel-field"><span>Perfil do topo</span><select id="rod-perfil">' + Object.keys(PERFIS).map((k) => '<option value="' + k + '"' + (k === s.perfil ? ' selected' : '') + '>' + PERFIS[k] + '</option>').join('') + '</select></label>'
      + (ehPiso(s.material) ? '<div style="font-size:11px;opacity:.75">Textura de piso com as juntas em metros (na medida real), como no objeto Piso.</div>' : '')
      + '</div>';
  }
  function wireExtra(panel, obj, ctx, salvar) {
    const vivo = () => (((ctx && ctx._map && ctx._map.objects) || []).find((o) => o.id === obj.id)) || obj;
    const reabrir = () => setTimeout(() => { const sec = panel.querySelector('.rod328'); if (!sec) return; const t = document.createElement('div'); t.innerHTML = painelExtra(vivo()); sec.replaceWith(t.firstElementChild); wireExtra(panel, obj, ctx, salvar); }, 30);
    const up = (p, re) => { salvar({ rodape328: Object.assign({}, cfg(vivo()), p) }); if (re) reabrir(); };
    const q = (id) => panel.querySelector('#' + id);
    q('rod-mat')?.addEventListener('change', (e) => { const v = e.target.value; up({ material: v, cor: ROD_MATS[v] ? ROD_COR[v] : v === 'carpete' ? '#3c5a8a' : cfg(vivo()).cor }, true); });
    q('rod-cor')?.addEventListener('change', (e) => up({ cor: e.target.value }));
    q('rod-perfil')?.addEventListener('change', (e) => up({ perfil: e.target.value }));
    const n = (id, k) => q(id)?.addEventListener('change', (e) => { const v = parseFloat(String(e.target.value).replace(',', '.')); if (Number.isFinite(v) && v > 0) up({ [k]: v / 100 }); });
    n('rod-lw', 'ladrilhoW'); n('rod-ld', 'ladrilhoD');
  }
  const DEF = { rotulo: 'Rodapé', padrao: 'reto', semEmpilhar: true, naoApoio: true, icone: '🪵', modelos: {
    reto: { rotulo: 'Rodapé de madeira — 1 m × 10 cm × 1,5 cm', info: 'Encoste na base da parede; a janela da Parede cria os rodapés na medida, cortados nas portas', w: 1, d: 0.015, h: 0.10, build: construir },
    alto: { rotulo: 'Rodapé alto — 1 m × 15 cm × 1,8 cm', w: 1, d: 0.018, h: 0.15, build: construir },
    ceramico: { rotulo: 'Rodapé cerâmico (tira de lajota) — 1 m × 7 cm × 0,9 cm', w: 1, d: 0.009, h: 0.07, build: construir },
  }, painelExtra, wireExtra };
  OD.registrar('rodape', DEF);
  if (window.InfraTipos && InfraTipos.registrar && !(InfraTipos.tipos && InfraTipos.tipos.rodape)) {
    InfraTipos.registrar('rodape', { rotulo: 'Rodapé', categoria: 'estrutura', especial: false, perfil: { w: 1, d: 0.015, h: 0.1, y0: 0, color: 0x8a4f24 }, icone: '<rect x="2" y="14" width="20" height="5"/><path d="M2 14V5"/>', build: () => true });
    OD.registrar('rodape', OD.REG.rodape);
  }

  // ─────────────────────────── seção da janela da Parede ───────────────────────────
  function paredeHtml(w) {
    const r = (w && w.rodape) || {}, ant = r.ativo && !r.migrado328;
    return '<div class="map-panel-section-title" style="margin-top:6px">🪵 Rodapé</div>'
      + '<div style="font-size:11px;opacity:.8;margin-bottom:3px">O rodapé é um objeto à parte (Objetos › Rodapé), com as texturas de piso. Crie os rodapés ao longo desta parede, cortados nas portas:</div>'
      + '<label class="map-panel-field"><span>Faces</span><select id="rd-faces"><option value="ambas">As duas faces</option><option value="a">Lado A (esquerda de quem vai do início ao fim)</option><option value="b">Lado B</option></select></label>'
      + '<label class="map-panel-field"><span>Material</span><select id="rd-mat">' + opcoesMaterial('madeira') + '</select></label>'
      + '<label class="map-panel-field"><span>Altura (cm)</span><input type="number" step="any" id="rd-h" value="10" min="1" max="60"></label>'
      + '<label class="map-panel-field"><span>Espessura (cm)</span><input type="number" step="any" id="rd-e" value="1.5" min="0.2" max="5"></label>'
      + '<button type="button" class="btn secondary sm" id="rd-criar" style="width:100%;margin-top:4px">➕ Criar rodapé nesta parede</button>'
      + (ant ? '<div style="font-size:11px;color:#b45309;margin-top:3px">Esta parede ainda tem o rodapé antigo; ele vira objeto sozinho em instantes.</div>' : '');
  }
  function paredeWire(panel, w) {
    const b = panel.querySelector('#rd-criar'); if (!b) return;
    b.addEventListener('click', () => {
      const map = mapaDe(w); if (!map) return; const vivoW = (map.walls || []).find((x) => x.id === w.id) || w;
      const val = (id, d) => { const v = parseFloat(String((panel.querySelector('#' + id) || {}).value || '').replace(',', '.')); return Number.isFinite(v) && v > 0 ? v / 100 : d; };
      const mat = (panel.querySelector('#rd-mat') || {}).value || 'madeira';
      const novos = criarNaParede(map, vivoW, { faces: (panel.querySelector('#rd-faces') || {}).value || 'ambas', material: mat, cor: ROD_COR[mat] || '', altura: val('rd-h', 0.1), espessura: val('rd-e', 0.015), perfil: 'reto' });
      atualizarVistas('rodapé criado na parede');
      try { if (window.Utils && Utils.toast) Utils.toast(novos.length ? '🪵 ' + novos.length + ' rodapé(s) criado(s) — clique num deles para trocar o material/textura.' : 'Nenhum trecho livre para o rodapé nesta parede.', { type: novos.length ? 'ok' : 'warn' }); } catch (e) { /* ignora */ }
    });
  }

  window.Rodape328 = { ROD_MATS, ROD_COR, PERFIS, cfg, criarNaParede, trechosLivres, migrar, paredeHtml, paredeWire, padroesPiso };
})();
