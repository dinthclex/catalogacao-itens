/* js/fechadura-folha-375.js — [375ª F] FECHADURA DE CADA FOLHA, FERROLHOS QUE FUNCIONAM E MEDIDAS DA 2ª FOLHA (window.FechaduraFolha375).
 *
 * Pedidos (verbatim):
 *  • "Sobre todos os objetos Porta, em portas com mais de uma folha, deve-se poder configurar sobre a fechadura de cada uma. Se as duas folhas
 *    tem o trinco ou se só uma ou outra. A configuraão do trinco de cada folha deve ser individual. Podendo ou não ter trinco ou espelho ou
 *    apenas um furo ou abertura (como se um trinco estivesse ali antes)."
 *  • "As trancas cinzas (da parte de cima e da parte de baixo, que ficam na folha sem a fechadura) devem funcionar de verdade."
 *  • "Certifique-se de que é possível configurar as medidas das folhas independentemente do marco da porta para todas as portas."
 *
 * Causa: "Sem maçaneta" e "Sem trinco" valiam para a porta inteira; a 2ª folha das portas 4 a 5 e 20 a 32 nem era consultada; os ferrolhos
 * eram um desenho parado; largura/altura da folha só mexiam na folha principal.
 * O que faz:
 *  • el.fechaduras375[i] = '' (do modelo) | 'completa' | 'sotrinco' | 'espelho' | 'vazia' | 'lisa', uma por folha.
 *  • el.trancas375 = { cima, baixo }: E no ferrolho (ou a caixa na janela da porta) corre a haste; presa, a 2ª folha não abre.
 *  • el.folha2Largura375 / folha2Altura375 / folha2Folga375: medidas da 2ª folha.
 * JavaScript global puro; funciona em file:///. */
(function () {
  'use strict';
  const MODOS = [['', 'Do modelo'], ['completa', 'Maçaneta e trinco'], ['sotrinco', 'Só o trinco (sem maçaneta, furo do eixo aberto)'], ['espelho', 'Só o espelho (sem alavanca)'], ['vazia', 'Só a abertura (fechadura retirada)'], ['lisa', 'Nada (folha lisa, sem furo)']];
  const modo = (el, i) => (el && Array.isArray(el.fechaduras375) && el.fechaduras375[i]) || '';
  /** o que furar na folha i (null = decide a porta inteira, como sempre) */
  function furos(el, i) { const m = modo(el, i); return m === 'sotrinco' ? { semMac: true, semTri: false } : m === 'vazia' ? { semMac: true, semTri: true } : m ? { semMac: false, semTri: false } : null; }
  function vaiFurar(el) { const o = window.PortasFuros341 ? PortasFuros341.opcoes(el) : {}; return !!(o.semMac || o.semTri || [0, 1].some((i) => { const f = furos(el, i); return f && f.semMac; })); }
  const folha2 = (rt) => { const f = rt && (rt.folha2 ? (rt.folha2.mesh || rt.folha2) : rt.folha2_265 && rt.folha2_265.mesh); return f && f.isObject3D ? f : null; };
  const presa = (el) => !!(el && el.trancas375 && (el.trancas375.cima || el.trancas375.baixo));
  const copias = (id) => { const out = new Set(); [window.MapView && MapView._map, window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData].forEach((m) => { const d = m && (m.portas || []).find((x) => x && x.id === id); if (d) out.add(d); }); return [...out]; };

  /* ═════════ ferrolhos ═════════ */
  const CURSO = 0.03, andando = new Map();   /* id → { cima, baixo } posição de agora (0 solto … 1 preso) */
  const alvoDe = (el, sg) => (el.trancas375 && el.trancas375[sg > 0 ? 'cima' : 'baixo'] ? 1 : 0);
  function posar(engine, el) {
    const f = folha2(engine._doorRuntime && engine._doorRuntime.get(el.id)); if (!f) return; const a = andando.get(el.id);
    f.traverse((m) => { const sg = m.userData.ferrolho375; if (!sg) return; if (m.userData.y375 == null) m.userData.y375 = m.position.y; m.position.y = m.userData.y375 + sg * CURSO * (a ? a[sg > 0 ? 'cima' : 'baixo'] : alvoDe(el, sg)); });
  }
  function alternar(el, sg, view) {
    const k = sg > 0 ? 'cima' : 'baixo', liga = !(el.trancas375 && el.trancas375[k]);
    const eng = window.View3D && View3D._engine, rt = eng && eng._doorRuntime && eng._doorRuntime.get(el.id);
    if (liga && rt && rt.folha2_265 && rt.folha2_265.ang > 1.5) { try { Utils.toast('🔒 Feche a 2ª folha antes: com ela aberta o ferrolho não encontra o furo do marco.', 'info'); } catch (e) { /* ignora */ } return; }
    andando.set(el.id, { cima: alvoDe(el, 1), baixo: alvoDe(el, -1) });
    copias(el.id).concat([el]).forEach((d) => { d.trancas375 = Object.assign({}, d.trancas375, { [k]: liga }); if (!d.trancas375.cima && !d.trancas375.baixo) delete d.trancas375; });
    const f = folha2(rt); if (f && window.Assador && Assador.soltarNo354 && !f.userData._solta355) { f.userData._solta355 = true; try { Assador.soltarNo354(eng, f, el); } catch (e) { /* ignora */ } }
    try { if (window.DB && view && view._map) DB.saveMap(view._map); } catch (e) { /* ignora */ }
    if (window.MapView) MapView._redrawDirty = true;
  }
  function quadro(engine, dt) {
    if (!andando.size) return; const v = Math.min(0.2, dt || 0.016) / 0.25;
    andando.forEach((a, id) => { const el = ((engine.mapData && engine.mapData.portas) || []).find((d) => d.id === id); if (!el) { andando.delete(id); return; } let fim = true;
      [['cima', 1], ['baixo', -1]].forEach(([k, sg]) => { const al = alvoDe(el, sg), d = al - a[k]; if (Math.abs(d) > v) { a[k] += Math.sign(d) * v; fim = false; } else a[k] = al; });
      posar(engine, el); if (fim) andando.delete(id); });
  }
  (function reg(n) {
    const I = window.Interacao; if (!I || !I.registrar) { if (n < 100) setTimeout(() => reg(n + 1), 300); return; }
    I.registrar({ id: 'ferrolho-375', prioridade: 45, alvo(m, view) {
      let no = m.malha, sg = 0; if (no && no.userData) sg = no.userData.ferrolho375 || 0; const pk = no && no.userData && no.userData.pick, el = pk && pk.ref; if (!el || pk.type !== 'porta') return null;
      /* a haste é fina: mirar na folha a até 9 cm dela também vale */
      if (!sg && m.ponto && window.View3D) { const f = folha2(View3D._engine && View3D._engine._doorRuntime && View3D._engine._doorRuntime.get(el.id)); if (f) { const T = View3D._engine.THREE, w = new T.Vector3(), b = new T.Box3(); f.traverse((x) => { if (sg || !x.userData.ferrolho375) return; b.setFromObject(x).getCenter(w); if (w.distanceTo(m.ponto) < 0.13) sg = x.userData.ferrolho375; }); } }
      if (!sg) return null; const pr = alvoDe(el, sg);
      return { rotulo: (pr ? 'soltar' : 'prender') + ' o ferrolho de ' + (sg > 0 ? 'cima' : 'baixo'), executar: () => alternar(el, sg, view) };
    } });
  })(0);

  /* ═════════ medidas da 2ª folha ═════════ */
  /** muda largura/altura/folga de uma folha sem tirar a dobradiça do lugar (folha centrada no próprio eixo: a pose usa info.pos/largura) */
  function medir(engine, f, info, hs, wl, hl, folga, pisoY) {
    const T = engine.THREE, inv = new T.Matrix4(), M4 = new T.Matrix4(); f.updateWorldMatrix(true, true); inv.copy(f.matrixWorld).invert(); const bb = new T.Box3();
    f.traverse((m) => { if (!m.isMesh || !m.geometry || m.userData.mac334) return; if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); bb.union(m.geometry.boundingBox.clone().applyMatrix4(M4.multiplyMatrices(inv, m.matrixWorld))); });
    if (bb.isEmpty() || !info) return false; const W0 = info.largura, H0 = info.altura, w1 = wl > 0 ? wl : W0, h1 = hl > 0 ? hl : H0, r = f.rotation.y, dx = hs * (W0 - w1) / 2;
    f.scale.x *= w1 / W0; f.scale.y *= h1 / H0; f.position.x += Math.cos(r) * dx; f.position.z -= Math.sin(r) * dx;
    const a = info.pos.angulo || 0; info.pos = Object.assign({}, info.pos, { x: info.pos.x + Math.cos(a) * dx, y: info.pos.y + Math.sin(a) * dx }); info.largura = w1; info.altura = h1;
    if (folga != null && folga !== '') info.baseY = pisoY + Math.max(0, +folga);
    f.position.y = info.baseY + h1 / 2; return true;
  }

  /* ═════════ gancho no motor (depois da maçaneta) ═════════ */
  (function gancho(n) {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype._buildDoorOrWindowMesh) { if (n < 200) setTimeout(() => gancho(n + 1), 250); return; } if (E.prototype._fech375) return; E.prototype._fech375 = true;
    const b0 = E.prototype._buildDoorOrWindowMesh;
    E.prototype._buildDoorOrWindowMesh = function (el, kind) { const r = b0.apply(this, arguments); if (kind === 'porta' && el && el.trancas375) { try { posar(this, el); } catch (e) { /* ignora */ } } return r; };
    const a0 = E.prototype._updateDoorAnimations; E.prototype._updateDoorAnimations = function (dt) { const r = a0 ? a0.call(this, dt) : undefined; try { quadro(this, dt); } catch (e) { /* ignora */ } return r; };
  })(0);

  /* ═════════ janela da porta: ferrolhos e 2ª folha ═════════ */
  const temFerrolho = (d) => /^(veneziana_metal_2f|chapa_frisada_2f|aluminio_vidro_2f_iguais|aluminio_vidro_2f_desiguais)$/.test(d.tipo);
  const duas = (d) => { const rt = window.View3D && View3D._engine && View3D._engine._doorRuntime && View3D._engine._doorRuntime.get(d.id); return !!folha2(rt) || (d.tipo !== 'grade_dupla' && /2f|_2f|dupla|duas|2 folhas|2ª folha/i.test(d.tipo + ' ' + (((window.DOOR_TYPES || {})[d.tipo] || {}).label || ''))); };
  function rodar() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="porta"]').forEach((pn) => {
      if (!pn.isConnected) return; const ctx = pn._ctxHist || (pn.classList.contains('v3d-abertura-props') && window.View3D) || window.MapView; if (!ctx || !ctx._map) return;
      const d = (ctx._map.portas || []).find((x) => x && String(x.id) === pn.dataset.entityId), ref = pn.querySelector('.mfv335'); if (!d || !ref || !duas(d)) return;
      const t = d.trancas375 || {}, ass = JSON.stringify([d.tipo, t, d.folha2Largura375, d.folha2Altura375, d.folha2Folga375]); let box = pn.querySelector('.ff375'); if (box && (box.dataset.ass === ass || box.contains(document.activeElement))) return; if (box) box.remove();
      box = document.createElement('div'); box.className = 'ff375'; box.dataset.ass = ass; const cm = (v) => (v != null && v !== '' ? +(v * 100).toFixed(1) : ''), nu = (k, rot, mn, mx, tit) => '<label class="map-panel-field" title="' + tit + '"><span>' + rot + '</span><input type="number" data-n375="' + k + '" min="' + mn + '" max="' + mx + '" step="0.1" value="' + cm(d[k]) + '" placeholder="do modelo"></label>';
      box.innerHTML = nu('folha2Largura375', '2ª folha: largura (cm)', 15, 300, 'Vazio = a do modelo; a dobradiça não sai do lugar') + nu('folha2Altura375', '2ª folha: altura (cm)', 50, 400, 'Vazio = a do modelo') + nu('folha2Folga375', '2ª folha: folga embaixo (cm)', 0, 20, 'Espaço entre o pé da 2ª folha e o chão')
        + (temFerrolho(d) ? '<label class="map-panel-field" title="Preso, a 2ª folha não abre. No Ver em 3D: E no ferrolho"><span>🔒 Ferrolho de cima preso</span><input type="checkbox" data-t375="1"' + (t.cima ? ' checked' : '') + '></label><label class="map-panel-field" title="Preso, a 2ª folha não abre. No Ver em 3D: E no ferrolho"><span>🔒 Ferrolho de baixo preso</span><input type="checkbox" data-t375="-1"' + (t.baixo ? ' checked' : '') + '></label>' : '');
      ref.appendChild(box); ['pointerdown', 'mousedown'].forEach((ev) => box.addEventListener(ev, (e) => e.stopPropagation()));
      box.addEventListener('change', (e) => { const i = e.target;
        if (i.dataset.t375) { alternar(d, +i.dataset.t375, ctx); setTimeout(() => { i.blur(); rodar(); }, 0); return; }
        const k = i.dataset.n375; if (!k) return; const v = parseFloat(String(i.value).replace(',', '.')), val = Number.isFinite(v) ? v / 100 : null;
        copias(d.id).concat([d]).forEach((x) => { if (val == null) delete x[k]; else x[k] = val; }); refazer(d, ctx, '🚪 2ª folha'); });
    });
  }
  function refazer(d, ctx, rot) {
    try { ctx._saveMap && ctx._saveMap(rot); } catch (e) { /* ignora */ } if (window.MapView) MapView._redrawDirty = true;
    try { const E = window.View3D && View3D._engine, de = E && ((E.mapData && E.mapData.portas) || []).find((x) => x.id === d.id); if (de && E.rebuildAberturaIncremental && View3D._container && View3D._container.isConnected) E.rebuildAberturaIncremental('porta', de, [de.parentWallId]); } catch (e) { /* ignora */ }
  }
  setInterval(() => { try { rodar(); } catch (e) { /* ignora */ } }, 600); (function reg(n) { if (window.AoPainel332) AoPainel332(rodar); else if (n < 80) setTimeout(() => reg(n + 1), 250); })(0);
  window.FechaduraFolha375 = { MODOS, modo, furos, vaiFurar, folha2, presa, alternar, medir, posar };
})();
