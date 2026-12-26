/* js/portas-marco-folha-vao.js — [335ª] PORTAS: trocar/ligar o marco em todas, tamanho da folha separado do marco, folga embaixo, corte da
 * parede igual ao marco e mais detalhe no 2D (window.PortasMarcoFolha335).
 *
 * Pedidos (verbatim, 332ª/334ª): "trocar ou ligar o marco (ex.: porta de divisória numa parede de alvenaria); controlar o tamanho da porta e do
 * marco separadamente; folgas (embaixo, em cima, nas laterais)" · "O corte da parede deve corresponder exatamente ao marco nas 18 portas;
 * atualizações de medida aplicam na hora no 2D e no 3D." · "mais detalhe das portas no 2D".
 *
 *   • MARCO (el.marcoModo335): "Do modelo" (padrão) · "Sem marco" (só a folha) · "Madeira" · "Alumínio de divisória" · "Aço". Trocar esconde as
 *     peças do marco do modelo (as peças finas junto das bordas do vão, fora da folha) e monta o marco escolhido (montantes + travessa e, na
 *     madeira, a guarnição nas duas faces), com a largura do montante do campo "Largura do montante do marco".
 *   • FOLHA (el.folhaLargura335 / el.folhaAltura335 / el.folgaBaixo335): a folha encolhe ou cresce a partir da dobradiça (as dobradiças não saem
 *     do lugar) e a folga de baixo sobe/desce a folha. Vale para as portas cuja folha gira num grupo com o eixo na dobradiça (Portas 4 a 19);
 *     nas genéricas 1–3 a folha já é o vão menos o marco (campo "Largura do montante").
 *   • CORTE DA PAREDE = MARCO: depois de montar a porta, as peças dentro da espessura da parede (marco/batente, fora da folha) são medidas e a
 *     parede é refeita com o vão exatamente do tamanho delas (ao abrir o 3D e a cada mudança da porta).
 *   • 2D: a folha com a espessura real, o lado da maçaneta (ponto), a guarnição nas duas faces quando há marco de madeira, e na Porta 19 as
 *     duas folhas (grade na frente, porta atrás).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const MODOS = { modelo: 'Do modelo', sem: 'Sem marco (só a folha)', madeira: 'Madeira (com guarnição)', divisoria: 'Alumínio de divisória (4 cm)', aco: 'Aço' };
  const COR = { madeira: 0x6b4527, divisoria: 0xc5c9cd, aco: 0x8c9196 };
  function frame(engine, el, mapData) {
    const T = engine.THREE, pos = Mapping.resolveDoorWindowPos(mapData, el), parede = el.parentWallId ? (mapData.walls || []).find((w) => w.id === el.parentWallId) : null;
    const pisoY = ((parede ? parede.piso : el.piso) || 0) * (mapData.alturaPiso || 2.8), baseY = (+el.alturaPeitoril || 0) + pisoY + (+el.elevacaoBase || 0);
    const rotY = window.objAnguloToRotY ? objAnguloToRotY(pos.angulo || 0) : -(pos.angulo || 0);
    const m = new T.Matrix4().compose(new T.Vector3(pos.x, baseY, pos.y), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), rotY), new T.Vector3(1, 1, 1));
    return { T, pos, baseY, rotY, parede, esp: Math.max(0.03, (parede && +parede.espessura) || 0.15), inv: m.clone().invert(), m };
  }
  /** peças da porta (nós de topo marcados) e as da folha */
  function pecas(engine, el, novos) {
    const nos = novos || (engine._group ? engine._group.children : []).filter((n) => n.userData && n.userData.abertura331 && n.userData.abertura331.id === el.id && n.userData.abertura331.kind === 'porta');
    const rt = engine._doorRuntime && engine._doorRuntime.get(el.id), folhas = new Set();
    [rt && rt.leafMesh, rt && rt.folha2, rt && rt.folha2_265].forEach((f) => { [].concat(f || []).forEach((g) => { const o = g && (g.isObject3D ? g : g.g || g.mesh || g.grupo); if (o && o.traverse) o.traverse((x) => folhas.add(x)); }); });
    return { nos, rt, folhas };
  }
  function caixas(engine, el, F, P) {
    const T = F.T, out = [], M4 = new T.Matrix4();
    P.nos.forEach((n) => { n.updateWorldMatrix(true, true); n.traverse((m) => { if (!m.isMesh || !m.geometry || !m.visible || P.folhas.has(m) || m.userData.mac334) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); out.push({ m, bb: m.geometry.boundingBox.clone().applyMatrix4(M4.multiplyMatrices(F.inv, m.matrixWorld)) }); }); });
    return out;
  }
  /* ─────────── marco: esconder o do modelo / montar outro ─────────── */
  function trocarMarco(engine, el, mapData, novos) {
    const modo = el.marcoModo335 || 'modelo'; if (modo === 'modelo') return;
    const F = frame(engine, el, mapData), P = pecas(engine, el, novos), W = +el.largura || 0.9, H = +el.altura || 2.1, lim = 0.14;
    caixas(engine, el, F, P).forEach(({ m, bb }) => {
      const sx = bb.max.x - bb.min.x, sy = bb.max.y - bb.min.y;
      const lateral = sx <= lim && (bb.min.x <= -W / 2 + lim || bb.max.x >= W / 2 - lim) && sy > H * 0.5, topo = sy <= lim && bb.max.y >= H - lim && sx > W * 0.5;
      if (lateral || topo) m.visible = false;
    });
    if (modo === 'sem') return;
    const T = F.T, mc = Math.max(0.01, (el.marco331 && +el.marco331.largura) || (modo === 'divisoria' ? 0.04 : 0.045)), prof = modo === 'divisoria' ? Math.min(F.esp + 0.004, 0.09) : F.esp;
    const mat = engine.mode === 'wireframe' ? new T.MeshBasicMaterial({ color: 0x78c8ff, wireframe: true }) : modo === 'madeira' ? new T.MeshLambertMaterial({ color: COR.madeira }) : new T.MeshStandardMaterial({ color: COR[modo], roughness: 0.4, metalness: 0.5 });
    const g = new T.Group(); g.applyMatrix4(F.m);
    const add = (w, h, d, x, y, z) => { const k = new T.Mesh(new T.BoxGeometry(w, h, d), mat); k.position.set(x, y, z); g.add(k); };
    add(mc, H, prof, -W / 2 + mc / 2, H / 2, 0); add(mc, H, prof, W / 2 - mc / 2, H / 2, 0); add(W - 2 * mc, mc, prof, 0, H - mc / 2, 0);
    if (modo === 'madeira') [-1, 1].forEach((sz) => { const z = sz * (F.esp / 2 + 0.006); add(0.05, H + 0.05, 0.012, -W / 2 - 0.025 + 0.01, (H + 0.05) / 2, z); add(0.05, H + 0.05, 0.012, W / 2 + 0.025 - 0.01, (H + 0.05) / 2, z); add(W + 0.08, 0.05, 0.012, 0, H + 0.025 - 0.01, z); });
    g.userData.abertura331 = { kind: 'porta', id: el.id }; engine._group.add(g);
    const pk = engine.pickables.find((p) => p && p.type === 'porta' && p.ref === el); g.traverse((k) => { if (k.isMesh && pk) { k.userData.pick = pk; engine._pickMeshes.push(k); } });
  }
  /* ─────────── folha: tamanho e folga ─────────── */
  function ajustarFolha(engine, el, mapData) {
    /* [375ª F] "configurar as medidas das folhas independentemente do marco da porta para todas as portas": folhas centradas no próprio eixo (1–3 e as
       portas 4, 5, 20–33) e a 2ª folha. Antes a escala saía do meio da folha e a animação recolocava a pose com a medida do modelo. */
    const FF = window.FechaduraFolha375;
    if (FF) { const rt = engine._doorRuntime && engine._doorRuntime.get(el.id), F0 = frame(engine, el, mapData), hs = el.abertura === 'esquerda' ? -1 : 1;
      if (rt && rt.folha2_265 && (+el.folha2Largura375 > 0 || +el.folha2Altura375 > 0 || el.folha2Folga375 != null)) FF.medir(engine, rt.folha2_265.mesh, rt.folha2_265.info, rt.folha2_265.hingeSign, +el.folha2Largura375, +el.folha2Altura375, el.folha2Folga375, F0.baseY);
      if (rt && rt.leafMesh && rt.pivotInfo && (rt.esq265 || rt.leafMesh.isMesh)) { if (+el.folhaLargura335 > 0 || +el.folhaAltura335 > 0 || (el.folgaBaixo335 != null && el.folgaBaixo335 !== '')) FF.medir(engine, rt.leafMesh, rt.pivotInfo, rt.pivotInfo.hingeSign || hs, +el.folhaLargura335, +el.folhaAltura335, el.folgaBaixo335, F0.baseY); return; } }
    const wl = +el.folhaLargura335, hl = +el.folhaAltura335, temFb = el.folgaBaixo335 != null && el.folgaBaixo335 !== ''; if (!(wl > 0) && !(hl > 0) && !temFb) return;
    const P = pecas(engine, el, []), f = P.rt && P.rt.leafMesh; if (!f || f.isMesh) return;   /* só folhas em grupo (eixo na dobradiça) */
    const T = engine.THREE, F = frame(engine, el, mapData), M4 = new T.Matrix4();
    const caixaLocal = () => { f.updateWorldMatrix(true, true); const inv = new T.Matrix4().copy(f.matrixWorld).invert(), bb = new T.Box3(); f.traverse((m) => { if (!m.isMesh || !m.geometry || m.userData.mac334) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); bb.union(m.geometry.boundingBox.clone().applyMatrix4(M4.multiplyMatrices(inv, m.matrixWorld))); }); return bb; };
    const peNaPorta = () => { f.updateWorldMatrix(true, true); let mn = Infinity; f.traverse((m) => { if (!m.isMesh || !m.geometry || m.userData.mac334) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox.clone().applyMatrix4(M4.multiplyMatrices(F.inv, m.matrixWorld)); mn = Math.min(mn, b.min.y); }); return mn; };
    const bb = caixaLocal(); if (bb.isEmpty()) return; const pe0 = peNaPorta();
    if (wl > 0) f.scale.x *= wl / (bb.max.x - bb.min.x); if (hl > 0) f.scale.y *= hl / (bb.max.y - bb.min.y);
    const alvo = temFb ? Math.max(0, +el.folgaBaixo335) : pe0, pe1 = peNaPorta(); if (Number.isFinite(pe1)) f.position.y += alvo - pe1;
  }
  /* ─────────── corte da parede = marco ─────────── */
  function medirVao(engine, el, mapData) {
    const F = frame(engine, el, mapData), P = pecas(engine, el); if (!F.parede) return null;
    const cx = caixas(engine, el, F, P).filter(({ bb }) => bb.min.z >= -F.esp / 2 - 0.004 && bb.max.z <= F.esp / 2 + 0.004 && (bb.max.x - bb.min.x) < (+el.largura || 1) + 0.3);
    if (!cx.length) return null; const u = new F.T.Box3(); cx.forEach((c) => u.union(c.bb));
    const x0 = Math.max(u.min.x, -(+el.largura || 1) / 2 - 0.25), x1 = Math.min(u.max.x, (+el.largura || 1) / 2 + 0.25), top = u.max.y;
    if (!(x1 - x0 > 0.2) || !(top > 0.5)) return null;
    return { largura: x1 - x0, centro: (x0 + x1) / 2, altura: top };
  }
  function refazerParede(engine, w, ajustes) {
    if (typeof engine._construirParede !== 'function') return;
    const fora = engine._group.children.filter((n) => { let ok = false; n.traverse((x) => { if (!ok && x.userData && x.userData.pick && x.userData.pick.type === 'wall' && x.userData.pick.ref && x.userData.pick.ref.id === w.id) ok = true; }); return ok; });
    const set = new Set(); fora.forEach((n) => { engine._group.remove(n); n.traverse((x) => set.add(x)); });
    engine._pickMeshes = (engine._pickMeshes || []).filter((m) => !set.has(m)); engine.pickables = (engine.pickables || []).filter((p) => !(p && p.type === 'wall' && p.ref && p.ref.id === w.id));
    const guard = []; ajustes.forEach(({ d, v }) => { guard.push([d, d.largura, d.altura, d.posAoLongoDaParede]); d.largura = v.largura; d.altura = v.altura; d.posAoLongoDaParede = (+d.posAoLongoDaParede || 0) + v.centro; });
    try { engine._construirParede(w); } catch (e) { console.warn('[Vão 335]', e); }
    finally { guard.forEach(([d, l, a, p]) => { d.largura = l; d.altura = a; d.posAoLongoDaParede = p; }); }
    try { if (window.Divisorias && Divisorias.aplicar) Divisorias.aplicar(engine); } catch (e) { /* ignora */ }
  }
  function ajustarVaos(engine, wallIds) {
    const mapData = engine.mapData; if (!mapData) return; const porParede = new Map();
    (mapData.portas || []).forEach((d) => { if (!d.parentWallId || (wallIds && !wallIds.has(d.parentWallId))) return; const v = medirVao(engine, d, mapData); if (!v) return;
      if (Math.abs(v.largura - (+d.largura || 0)) < 0.004 && Math.abs(v.centro) < 0.003 && Math.abs(v.altura - (+d.altura || 0)) < 0.004) return;
      let l = porParede.get(d.parentWallId); if (!l) porParede.set(d.parentWallId, (l = [])); l.push({ d, v }); });
    porParede.forEach((aj, wid) => { const w = (mapData.walls || []).find((x) => x.id === wid); if (w) refazerParede(engine, w, aj); });
    try { engine._setupWallOcclusionMeshes && engine._setupWallOcclusionMeshes(); } catch (e) { /* ignora */ }
  }
  function instalarMotor() {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype._buildDoorOrWindowMesh || !window.Mapping) return false; if (E.prototype._mfv335) return true; E.prototype._mfv335 = true;
    const b0 = E.prototype._buildDoorOrWindowMesh;
    E.prototype._buildDoorOrWindowMesh = function (el, kind, mapData) {
      const antes = this._group ? this._group.children.length : 0, r = b0.apply(this, arguments);
      if (kind === 'porta' && el && mapData && el.tipo !== 'grade_dupla') { try { trocarMarco(this, el, mapData, this._group ? this._group.children.slice(antes) : []); } catch (e) { console.warn('[Marco 335]', e); } try { ajustarFolha(this, el, mapData); } catch (e) { console.warn('[Folha 335]', e); } }
      return r;
    };
    const s0 = E.prototype.setScene; if (s0) E.prototype.setScene = function () { const r = s0.apply(this, arguments); const eng = this; setTimeout(() => { if (!eng._group || !eng.THREE || !eng.scene) return; /* [346ª] o 3D foi fechado/refeito antes (aviso na gravação de passos) */ try { if (!eng._estudio3d) ajustarVaos(eng, null); } catch (e) { console.warn('[Vão 335]', e); } }, 0); return r; };
    const r0 = E.prototype.rebuildAberturaIncremental; if (r0) E.prototype.rebuildAberturaIncremental = function (kind, el) { const r = r0.apply(this, arguments); if (kind === 'porta' && el && el.parentWallId && !this._soFolha341) { try { ajustarVaos(this, new Set([el.parentWallId])); } catch (e) { /* ignora */ } } return r; };
    return true;
  }
  /* ─────────── 2D: mais detalhe ─────────── */
  function instalar2D() {
    const R = window.Map2DRenderer; if (!R || !R.prototype || typeof R.prototype._drawDoorShape !== 'function') return false; if (R.prototype._det2D335) return true; R.prototype._det2D335 = true;
    const d0 = R.prototype._drawDoorShape;
    R.prototype._drawDoorShape = function (ctx, door, pos, s) {
      const r = d0.apply(this, arguments);
      try {
        const z = this.view.zoom, W = +door.largura || 0.8; if (W * z < 18) return r;
        const esp = Math.max(0.03, (pos.wall && +pos.wall.espessura) || 0.12), hw = W / 2 * z, he = esp * z / 2, ab = door.abertura === 'esquerda' ? -1 : 1;
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate((pos.angulo || 0) + (this.view.rot || 0)); ctx.setLineDash([]); ctx.globalAlpha = Math.max(ctx.globalAlpha, 0.9);
        /* lado da maçaneta: um ponto perto da borda do trinco, nas duas faces */
        if ((door.macaneta334 || 'modelo') !== 'nenhuma') { ctx.fillStyle = '#e5e7eb'; [-1, 1].forEach((sz) => { ctx.beginPath(); ctx.arc(-ab * (hw - 0.06 * z), sz * (he + Math.max(2, 0.03 * z)), Math.max(1.5, 0.018 * z), 0, Math.PI * 2); ctx.fill(); }); }
        /* guarnição (marco de madeira) nas duas faces */
        if (door.marcoModo335 === 'madeira' || (door.tipo === 'grade_dupla')) { ctx.strokeStyle = '#8b5a33'; ctx.lineWidth = Math.max(1, 0.012 * z); [-1, 1].forEach((sz) => { ctx.beginPath(); ctx.moveTo(-hw - 0.04 * z, sz * (he + 0.006 * z)); ctx.lineTo(hw + 0.04 * z, sz * (he + 0.006 * z)); ctx.stroke(); }); }
        /* Porta 19: as duas folhas (grade na frente, porta atrás) */
        if (door.tipo === 'grade_dupla') { const PG = window.PortasMacanetaGrade334, f0 = PG ? PG.alvoFolha(door, 0) : 0, f1 = PG ? PG.alvoFolha(door, 1) : 0, Lf = (W - 0.15) * z;
          ctx.strokeStyle = '#94a3b8'; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
          ctx.beginPath(); ctx.arc(hw - 0.075 * z, he, Lf, Math.PI / 2, Math.PI / 2 + Math.PI * 100 / 180 * 1, false); ctx.stroke();   /* grade: dobradiça à direita, abre para a frente */
          ctx.beginPath(); ctx.arc(-hw + 0.075 * z, -he, Lf, -Math.PI / 2, -Math.PI / 2 + Math.PI / 2, false); ctx.stroke();
          ctx.setLineDash([]); ctx.strokeStyle = '#1f2937'; ctx.lineWidth = Math.max(2, 0.03 * z); const a0 = Math.PI - f0 * Math.PI * 100 / 180; ctx.beginPath(); ctx.moveTo(hw - 0.075 * z, he); ctx.lineTo(hw - 0.075 * z + Math.cos(a0) * Lf, he + Math.sin(a0) * Lf); ctx.stroke();
          ctx.strokeStyle = '#cbd5e1'; const a1 = -f1 * Math.PI / 2; ctx.beginPath(); ctx.moveTo(-hw + 0.075 * z, -he); ctx.lineTo(-hw + 0.075 * z + Math.cos(a1) * Lf, -he + Math.sin(a1) * Lf); ctx.stroke(); }
        ctx.restore();
      } catch (e) { /* ignora */ }
      return r;
    };
    return true;
  }
  /* ─────────── janela de propriedades ─────────── */
  function contexto(pn) { return pn.classList.contains('v3d-abertura-props') && window.View3D ? View3D : window.MapView; }
  function copias(id) { const out = new Set(); [window.MapView && MapView._map, window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData].forEach((m) => { const d = m && (m.portas || []).find((x) => x && x.id === id); if (d) out.add(d); }); return [...out]; }
  function rodar() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="porta"]').forEach((pn) => {
      if (!pn.isConnected) return; const ctx = contexto(pn); if (!ctx || !ctx._map) return;
      const d = (ctx._map.portas || []).find((x) => x && String(x.id) === pn.dataset.entityId); if (!d) return;
      const sec = pn.querySelector('.marco331'); if (!sec || sec.querySelector('.mfv335')) return;
      const cm = (v) => (v > 0 ? String(+(v * 100).toFixed(1)) : ''), mo = d.marcoModo335 || 'modelo';
      const box = document.createElement('div'); box.className = 'mfv335';
      box.innerHTML = '<label class="map-panel-field" title="Trocar o marco do modelo por outro, ou tirar o marco (ex.: porta de divisória numa parede de alvenaria)"><span>Marco</span><select class="mfv-modo">' + Object.keys(MODOS).map((k) => '<option value="' + k + '"' + (k === mo ? ' selected' : '') + '>' + MODOS[k] + '</option>').join('') + '</select></label>'
        + ('<label class="map-panel-field" title="Largura da folha (vazio = a do modelo); a dobradiça não sai do lugar"><span>Largura da folha (cm)</span><input type="number" class="mfv-n" data-k="folhaLargura335" min="20" max="300" step="0.1" value="' + cm(+d.folhaLargura335) + '" placeholder="do modelo"></label>'
          + '<label class="map-panel-field" title="Altura da folha (vazio = a do modelo)"><span>Altura da folha (cm)</span><input type="number" class="mfv-n" data-k="folhaAltura335" min="50" max="400" step="0.1" value="' + cm(+d.folhaAltura335) + '" placeholder="do modelo"></label>'
          + '<label class="map-panel-field" title="Espaço entre o pé da folha e o chão (vazio = o do modelo)"><span>Folga embaixo (cm)</span><input type="number" class="mfv-n" data-k="folgaBaixo335" min="0" max="20" step="0.1" value="' + (d.folgaBaixo335 != null && d.folgaBaixo335 !== '' ? +(d.folgaBaixo335 * 100).toFixed(1) : '') + '" placeholder="do modelo"></label>')
        + '<div class="map2d-toolctx-info" style="display:block;margin:2px 0">O vão cortado na parede segue o marco montado no 3D (mesma largura e altura).</div>';
      sec.appendChild(box);
      const salvar = (patch) => { copias(d.id).concat([d]).forEach((x) => Object.keys(patch).forEach((k) => { if (patch[k] === null) delete x[k]; else x[k] = patch[k]; })); try { ctx._saveMap && ctx._saveMap('🚪 Marco/folha'); } catch (e) { /* ignora */ } if (ctx === window.MapView) MapView._redrawDirty = true;
        try { const V = window.View3D, eng = V && V._engine, e = eng && eng.mapData && (eng.mapData.portas || []).find((x) => x.id === d.id); if (e && eng.rebuildAberturaIncremental && V._container && V._container.isConnected && ctx !== V) eng.rebuildAberturaIncremental('porta', e, []); } catch (er) { /* ignora */ } };
      box.querySelector('.mfv-modo').addEventListener('change', (e) => salvar({ marcoModo335: e.target.value === 'modelo' ? null : e.target.value }));
      box.querySelectorAll('.mfv-n').forEach((i) => i.addEventListener('change', () => { const v = parseFloat(String(i.value).replace(',', '.')); salvar({ [i.dataset.k]: Number.isFinite(v) ? v / 100 : null }); }));
    });
  }
  (function tentar(n) { const ok = instalarMotor() & instalar2D(); if (!ok && n < 80) setTimeout(() => tentar(n + 1), 300); })(0);
  setInterval(() => { try { rodar(); } catch (e) { /* ignora */ } }, 600);
  (function reg(n) { if (window.AoPainel332) AoPainel332(rodar); else if (n < 80) setTimeout(() => reg(n + 1), 250); })(0);
  window.PortasMarcoFolha335 = { medirVao, ajustarVaos, trocarMarco, ajustarFolha };
})();
