/* js/portas-janelas-354.js — [354ª] lote F (1ª parte): Unir à parede sempre à mão, estado "presa à parede" que fica preso, marco em U das portas,
 * marco das janelas (tipos e medidas, 2D e 3D) (window.PortasJanelas354).
 *
 * Pedidos (verbatim):
 *  • "Certifique-se que, sempre que uma porta estiver em cima de uma parede, na mesma camada, a opção 'Unir à parede' apareça na janela de
 *    propriedades do objeto Porta. Este botão deve sempre ficar visível. Ficando desativado e esmaecido quando não há parede para unir. E deve
 *    ser possível (pelo mesmo ou outro botão) unir a uma parede do cenário, podendo clicar na parede do cenário ao qual se deseja que a porta se
 *    una. [...] ao selecionar uma porta e uma parede, deve ser possível uni-las. No teste que fiz, em outras camadas haviam medidas e outros
 *    objetos, não sei se foi por causa disso que não apareceu a opção 'Unir à parede'."
 *  • "soltei uma porta de uma parede, depois, aumentei o tamanho da parede, depois, uni a porta a mesma parede novamente e ela voltou a 'Posição
 *    na parede' que estava antes. [...] ao 'Unir à parede', deve ser na posição relativa entre a porta ou a janela e a parede no momento em que
 *    se clica em 'Unir à parede'."
 *  • "verifique se, no objeto Janela ou no objeto Porta, há a possibilidade de ficar 'preso' o estado de 'estar unido à parede' [...] Aconteceu
 *    em uma situação em que eu recortei a parede em que havia uma porta, então, esta porta ainda apresentava o 'Soltar da parede'".
 *  • "Atualmente o marco da porta fica sendo só as partes que ficam rente a parede e paralelos a porta [...] A parte perpendicular à porta do
 *    marco [...] deve ter também. [...] ficando um 'U' cobrindo as extremidades da parede. [...] No modelo 3D, deve ter o marco completo [...]
 *    e, no mapa 2D, ser correspondente ao 3D." + "Nos campo 'Profundidade' do marco da porta, o valor não estão surtindo efeito".
 *  • "Sobre o objeto Janela, ao unir uma janela a uma parede, o desenho do marco da janela (conforme cada janela) deve aparecer no mapa 2D." +
 *    "deve haver um controle do marco da janela e tipos de marco, não somente cores, mas também formatos [...] Todas as medidas do marco da
 *    janela, assim como no objeto Porta, devem poder ser ajustáveis."
 *
 * CAUSAS:
 *  • O botão "Unir à parede" só aparecia quando a parede embaixo estava numa camada INTERAGÍVEL (a camada ativa, no método "isolado"): com a
 *    camada ativa sendo outra (a das medidas, por exemplo), a parede da porta não contava e o botão nem era desenhado. E a parede achada era
 *    guardada quando a janela de propriedades abria — a posição ao longo dela também: aumentar a parede depois mudava o começo dela, e o Unir
 *    usava a posição velha ("salto").
 *  • Estado preso: recortar (e alguns caminhos de excluir/colar/script) tirava a parede da lista sem passar por Mapping.removeWall — a porta
 *    continuava com parentWallId apontando para nada. E o próprio removeWall soltava as portas DEPOIS de tirar a parede (a posição calculada já
 *    não tinha parede: ia para o x/y antigo).
 *  • Marco: o corte da parede é do tamanho do marco, mas nada revestia as faces do vão (a "parte de baixo do U"): só a peça do marco do modelo,
 *    rasa, junto de uma das faces. O campo Profundidade só valia para as Portas 1–3.
 *
 * O QUE FAZ:
 *  • Janela de propriedades da porta/janela solta: "🔗 Unir à parede" sempre presente (esmaecido sem parede embaixo — procura na camada da porta
 *    e nas visíveis, não só na ativa), calculado na hora do clique (posição de agora), e "🎯 Escolher a parede" (clique na parede, no 2D).
 *    Com uma parede e portas/janelas selecionadas juntas (seleção múltipla): botão "🔗 Unir à parede selecionada".
 *  • Vigia (1 s): porta/janela com parentWallId de parede que não existe é solta onde estava (posição guardada a cada 2 s enquanto presa).
 *  • Marco em U (portas presas a uma parede): batente revestindo as duas laterais e o alto do vão, na profundidade do campo "Profundidade do
 *    marco" (vazio = a parede), numa malha só por porta (3 caixas fundidas — 1 desenho). Como a planta 2D da porta é tirada do 3D
 *    (portas-planta-2d-do-3d.js), o 2D mostra o mesmo U. Opção por porta: "Marco em U cobrindo o vão" (el.marcoU354 = false desliga).
 *  • Marco da janela (el.marcoJanela354 = { tipo, largura, prof, guarnicao, cor }): tipos "Do modelo", "Requadro simples", "Requadro com
 *    guarnição", "Cantoneira de alumínio (L)"; medidas em cm; 3D e 2D.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d);
  const MV = () => window.MapView;
  const posDe = (map, el) => { try { return Mapping.resolveDoorWindowPos(map, el); } catch (e) { return { x: +el.x || 0, y: +el.y || 0, angulo: +el.angulo || 0 }; } };
  const lista = (map, kind) => (kind === 'porta' ? map.portas : map.janelas) || [];

  /* ───────────── parede embaixo (camada da porta primeiro, depois as visíveis) ───────────── */
  function paredeSob(M, map, el) {
    const p = posDe(map, el), z = (M && M._renderer && M._renderer.view && M._renderer.view.zoom) || 50;
    let best = null;
    (map.walls || []).forEach((w) => {
      if (M && M._layerVisible && !M._layerVisible(w.layerId)) return;
      const dx = w.x2 - w.x1, dy = w.y2 - w.y1, L2 = dx * dx + dy * dy; if (L2 < 1e-9) return;
      const t = Math.max(0, Math.min(1, ((p.x - w.x1) * dx + (p.y - w.y1) * dy) / L2)), qx = w.x1 + t * dx, qy = w.y1 + t * dy, d = Math.hypot(p.x - qx, p.y - qy);
      const tol = Math.max((+w.espessura || 0.15) / 2 + 0.08, 16 / z); if (d > tol) return;
      const mesma = w.layerId === el.layerId ? 0 : 1, k = mesma * 1000 + d;
      if (!best || k < best.k) best = { wall: w, t: t * Math.sqrt(L2), d, k };
    });
    return best;
  }
  function unir(M, kind, id, wall) {
    const map = M._map, el = lista(map, kind).find((x) => x.id === id); if (!el || !wall) return false;
    if (M._elLayerLocked && M._elLayerLocked(el.layerId)) { Utils.toast('🔒 Camada bloqueada.', { type: 'warn' }); return false; }
    const p = posDe(map, el), dx = wall.x2 - wall.x1, dy = wall.y2 - wall.y1, L = Math.hypot(dx, dy) || 1;
    const t = Math.max(0, Math.min(L, ((p.x - wall.x1) * dx + (p.y - wall.y1) * dy) / L));   /* posição de AGORA, medida na parede de agora */
    const antes = { parentWallId: el.parentWallId || null, posAoLongoDaParede: el.posAoLongoDaParede, anguloExtra: el.anguloExtra, x: el.x, y: el.y, angulo: el.angulo };
    const patch = { parentWallId: wall.id, posAoLongoDaParede: t, anguloExtra: 0 };
    const ap = (pt) => { if (kind === 'porta') Mapping.updateDoor(M._map, id, pt); else Mapping.updateWindow(M._map, id, pt); M._saveMap && M._saveMap('🔗 Unir à parede'); M._redrawDirty = true; };
    ap(patch);
    if (window.History && History.push) History.push({ label: '🔗 Unir à parede', undo: () => ap(antes), redo: () => ap(patch) });
    reabrir(M, kind, id);
    Utils.toast((kind === 'porta' ? 'Porta unida' : 'Janela unida') + ' à parede — na posição em que estava.', { type: 'ok' });
    return true;
  }
  function reabrir(M, kind, id) {
    try { const el = lista(M._map, kind).find((x) => x.id === id); if (!el) return;
      if (kind === 'porta' && M._doorPanelApi && M._doorPanelEl && M._doorPanelEl.isConnected) M._doorPanelApi.refresh(el);
      else if (kind === 'janela' && M._windowPanelApi) M._windowPanelApi.refresh(el); } catch (e) { /* ignora */ }
  }

  /* ───────────── modo "🎯 Escolher a parede" (2D) ───────────── */
  let escolha = null;
  function canvasDe(M) { return (M._renderer && (M._renderer.canvas || M._renderer._canvas)) || M._canvas || document.querySelector('#map-canvas, .map2d-canvas canvas'); }
  function paredeNoPonto(M, ev) {
    const cv = canvasDe(M); if (!cv) return null; const r = cv.getBoundingClientRect(), sx = ev.clientX - r.left, sy = ev.clientY - r.top, wp = M._renderer.screenToWorld(sx, sy), z = M._renderer.view.zoom;
    let best = null;
    (M._map.walls || []).forEach((w) => {
      if (M._layerVisible && !M._layerVisible(w.layerId)) return;
      const dx = w.x2 - w.x1, dy = w.y2 - w.y1, L2 = dx * dx + dy * dy; if (L2 < 1e-9) return;
      const t = Math.max(0, Math.min(1, ((wp.x - w.x1) * dx + (wp.y - w.y1) * dy) / L2)), d = Math.hypot(wp.x - (w.x1 + t * dx), wp.y - (w.y1 + t * dy));
      if (d * z <= Math.max(10, (+w.espessura || 0.15) / 2 * z + 6) && (!best || d < best.d)) best = { wall: w, d };
    });
    return best && best.wall;
  }
  function iniciarEscolha(M, kind, id) {
    terminarEscolha(); const cv = canvasDe(M); if (!cv) return;
    const onDown = (ev) => {
      if (ev.button !== 0) return; const w = paredeNoPonto(M, ev);
      ev.preventDefault(); ev.stopImmediatePropagation();
      if (w) { terminarEscolha(); unir(M, kind, id, w); } else Utils.toast('Clique em cima de uma parede (Esc cancela).', { type: 'info', duration: 1800 });
    };
    const onKey = (ev) => { if (ev.key === 'Escape') { terminarEscolha(); Utils.toast('Escolha da parede cancelada.', { type: 'info' }); } };
    cv.addEventListener('pointerdown', onDown, true); window.addEventListener('keydown', onKey, true); cv.style.cursor = 'crosshair';
    escolha = { cv, onDown, onKey };
    Utils.toast('🎯 Clique na parede à qual unir ' + (kind === 'porta' ? 'a porta' : 'a janela') + ' (Esc cancela).', { type: 'info', duration: 4000 });
  }
  function terminarEscolha() { if (!escolha) return; escolha.cv.removeEventListener('pointerdown', escolha.onDown, true); window.removeEventListener('keydown', escolha.onKey, true); escolha.cv.style.cursor = ''; escolha = null; }

  /* ───────────── botões na janela de propriedades ───────────── */
  function botoes() {
    const M = MV(); if (!M || !M._map) return;
    document.querySelectorAll('.map2d-props-panel[data-panel-type="porta"], .map2d-props-panel[data-panel-type="janela"]').forEach((pn) => {
      const kind = pn.dataset.panelType, id = pn.dataset.entityId, el = lista(M._map, kind).find((x) => String(x.id) === id); if (!el) return;
      const acts = pn.querySelector('.map-panel-actions'); if (!acts) return;
      const nat = pn.querySelector(kind === 'porta' ? '#porta-unir' : '#janela-unir'); if (nat) nat.style.display = 'none';
      let b = acts.querySelector('.unir354'), e = acts.querySelector('.escolher354');
      if (el.parentWallId) { if (b) b.remove(); if (e) e.remove(); return; }
      if (!b) {
        b = document.createElement('button'); b.type = 'button'; b.className = 'btn secondary sm unir354'; b.textContent = '🔗 Unir à parede';
        e = document.createElement('button'); e.type = 'button'; e.className = 'btn secondary sm escolher354'; e.textContent = '🎯 Escolher a parede'; e.title = 'Clique depois numa parede do mapa 2D: ' + (kind === 'porta' ? 'a porta' : 'a janela') + ' se une a ela, na posição em que está agora';
        acts.insertBefore(e, acts.firstChild); acts.insertBefore(b, acts.firstChild);
        b.addEventListener('click', () => { const el2 = lista(M._map, kind).find((x) => String(x.id) === id); const c = el2 && paredeSob(M, M._map, el2); if (c) unir(M, kind, el2.id, c.wall); });
        e.addEventListener('click', () => iniciarEscolha(M, kind, el.id));
      }
      const c = paredeSob(M, M._map, el), ok = !!c;
      if (b.disabled !== !ok) { b.disabled = !ok; b.style.opacity = ok ? '' : '.45'; }
      b.title = ok ? 'Junta ' + (kind === 'porta' ? 'esta porta' : 'esta janela') + ' à parede que está embaixo dela agora, na posição em que está (sem salto)' : 'Não há parede embaixo (visível). Use "🎯 Escolher a parede" ou arraste até uma parede.';
    });
  }
  /* seleção múltipla: 1 parede + portas/janelas → botão flutuante */
  function chipSelecao() {
    const M = MV(); let chip = document.getElementById('unir-sel354');
    const keys = (M && M._toolSelection && M._toolSelection.size) ? [...M._toolSelection] : [];
    const ws = keys.filter((k) => k.indexOf('wall:') === 0), pj = keys.filter((k) => k.indexOf('porta:') === 0 || k.indexOf('janela:') === 0);
    if (!M || M._navMode || ws.length !== 1 || !pj.length) { if (chip) chip.remove(); return; }
    const host = canvasDe(M) && canvasDe(M).parentElement; if (!host) return;
    if (!chip) {
      chip = document.createElement('button'); chip.id = 'unir-sel354'; chip.type = 'button'; chip.className = 'btn sm';
      chip.style.cssText = 'position:absolute;left:50%;bottom:44px;transform:translateX(-50%);z-index:30;box-shadow:0 4px 14px rgba(0,0,0,.35)';
      if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
      host.appendChild(chip);
      chip.addEventListener('click', () => {
        const ks = [...(M._toolSelection || [])], wid = (ks.find((k) => k.indexOf('wall:') === 0) || '').slice(5), w = (M._map.walls || []).find((x) => String(x.id) === wid); if (!w) return;
        let n = 0; ks.forEach((k) => { const i = k.indexOf(':'), kind = k.slice(0, i), id = k.slice(i + 1); if (kind !== 'porta' && kind !== 'janela') return; const el = lista(M._map, kind).find((x) => String(x.id) === id); if (el && unir(M, kind, el.id, w)) n++; });
        if (n > 1) Utils.toast(n + ' portas/janelas unidas à parede.', { type: 'ok' }); chip.remove();
      });
    }
    chip.textContent = '🔗 Unir ' + (pj.length === 1 ? (pj[0].indexOf('porta:') === 0 ? 'a porta' : 'a janela') : pj.length + ' portas/janelas') + ' à parede selecionada';
  }

  /* ───────────── vigia do estado "presa à parede" ───────────── */
  const ultPos = new Map(); let tGuarda = 0;
  function vigiar() {
    const mapas = new Set([MV() && MV()._map, window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData].filter(Boolean));
    const agora = Date.now(), guardar = agora - tGuarda > 2000; if (guardar) tGuarda = agora;
    mapas.forEach((map) => {
      const ids = new Set((map.walls || []).map((w) => w.id)); let mudou = 0;
      ['portas', 'janelas'].forEach((campo) => (map[campo] || []).forEach((el) => {
        if (!el || !el.parentWallId) return;
        if (ids.has(el.parentWallId)) { if (guardar) { const p = posDe(map, el); ultPos.set(el.id, { x: p.x, y: p.y, angulo: p.angulo }); } return; }
        const p = ultPos.get(el.id) || { x: +el.x || 0, y: +el.y || 0, angulo: +el.angulo || 0 };
        el.parentWallId = null; el.x = p.x; el.y = p.y; el.angulo = p.angulo; mudou++;
      }));
      if (mudou) {
        const M = MV(); if (M && map === M._map) { try { M._saveMap && M._saveMap('🔓 Porta/janela sem parede solta'); M._redrawDirty = true; } catch (e) { /* ignora */ } ['porta', 'janela'].forEach((k) => { const pn = document.querySelector('.map2d-props-panel[data-panel-type="' + k + '"]'); if (pn) reabrir(M, k, pn.dataset.entityId); }); }
        console.info('[354] ' + mudou + ' porta(s)/janela(s) com parede inexistente foram soltas');
      }
    });
  }

  /* ───────────── 3D: marco em U das portas e marco das janelas ───────────── */
  function caixasFundidas(T, L) {   /* [[w,h,d,x,y,z], ...] → uma BufferGeometry (1 desenho) */
    const pos = [], nor = [], uv = [];
    L.forEach(([w, h, d, x, y, z]) => { if (!(w > 1e-4 && h > 1e-4 && d > 1e-4)) return; const g = new T.BoxGeometry(w, h, d).toNonIndexed(); g.translate(x, y, z);
      pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array); uv.push(...g.attributes.uv.array); g.dispose(); });
    if (!pos.length) return null;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return g;
  }
  function corDominante(engine, el, novos) {
    const rt = engine._doorRuntime && engine._doorRuntime.get(el.id), folhas = new Set();
    if (rt) [rt.leafMesh, rt.folha2 && rt.folha2.mesh].forEach((o) => { if (o && o.traverse) o.traverse((x) => folhas.add(x)); });
    const T = engine.THREE, box = new T.Box3(), v = new T.Vector3(), area = new Map();
    novos.forEach((n) => n.traverse((x) => { if (!x.isMesh || folhas.has(x) || !x.material || Array.isArray(x.material) || !x.material.color || x.material.transparent) return; box.setFromObject(x); box.getSize(v); if (v.y < 0.5) return; const a = v.y * Math.max(v.x, v.z); const k = x.material.color.getHex(); area.set(k, (area.get(k) || 0) + a); }));
    let dom = null, mx = -1; area.forEach((a, k) => { if (a > mx) { mx = a; dom = k; } }); return dom;
  }
  function referencial(engine, el, map) {
    const p = posDe(map, el), parede = el.parentWallId ? (map.walls || []).find((w) => w.id === el.parentWallId) : null;
    const pisoY = ((parede ? parede.piso : el.piso) || 0) * (map.alturaPiso || 2.8), baseY = (+el.alturaPeitoril || 0) + pisoY + (+el.elevacaoBase || 0);
    return { p, parede, baseY, rotY: window.objAnguloToRotY ? objAnguloToRotY(p.angulo || 0) : -(p.angulo || 0), esp: Math.max(0.03, (parede && +parede.espessura) || 0.15) };
  }
  function colocar(engine, el, kind, R, geo, cor, mat0) {
    const T = engine.THREE, mat = mat0 || (engine.mode === 'wireframe' ? new T.MeshBasicMaterial({ color: 0x78c8ff, wireframe: true }) : new T.MeshLambertMaterial({ color: cor }));
    const m = new T.Mesh(geo, mat); m.position.set(R.p.x, R.baseY, R.p.y); m.rotation.y = R.rotY; m.userData.abertura331 = { kind, id: el.id }; m.userData.marco354 = true;
    m.castShadow = false; m.receiveShadow = true; engine._group.add(m);
    const pick = (engine.pickables || []).find((pk) => pk && pk.id === el.id && pk.type === kind); if (pick) { m.userData.pick = pick; (engine._pickMeshes || []).push(m); }
    return m;
  }
  const PISO_DIVISORIA = new Set(['div_vao']);   /* o módulo de passagem já é um requadro */
  function marcoU(engine, el, map, novos) {
    if (el.marcoU354 === false || !el.parentWallId || el.marcoModo335 === 'sem' || PISO_DIVISORIA.has(el.tipo)) return;
    const C = window.Marco331 ? Marco331.cfg(el, null) : { largura: 0.045, larguraDefinida: false, profundidade: null };
    if (C.larguraDefinida && !(C.largura > 0)) return;   /* largura 0 = sem marco */
    if (C.generica && !C.ativo) return;                    /* Portas 1–3: o marco é opcional (desligado) */
    const R = referencial(engine, el, map); if (!R.parede) return;
    const W = +el.largura || 0.8, H = +el.altura || 2.1, e = 0.02, prof = Math.max(0.02, (C.profundidade || R.esp) - 0.002);
    const dom = corDominante(engine, el, novos);
    const cor = dom != null ? dom : (window.Marco331 ? Marco331.tom(0x6b4527, C.tom) : 0x6b4527);
    /* 3 malhas (2 laterais + alto) com o mesmo material: a planta 2D (tirada do 3D, uma caixa por malha) mostra as duas laterais no lugar certo */
    let mat = C.aluminio && window.Marco331 && Marco331.matAlu ? Marco331.matAlu(engine) : null;   /* [360ª] marco de alumínio */
    [[e, H, prof, -W / 2 + e / 2, H / 2, 0], [e, H, prof, W / 2 - e / 2, H / 2, 0], [W - 2 * e, e, prof, 0, H - e / 2, 0]].forEach((b) => { const geo = caixasFundidas(engine.THREE, [b]); if (geo) { const m = colocar(engine, el, 'porta', R, geo, cor, mat); mat = m.material; } });
  }
  const TIPOS_J = { modelo: 'Do modelo', simples: 'Requadro simples (batente na espessura da parede)', guarnicao: 'Requadro com guarnição nas duas faces', cantoneira: 'Cantoneira de alumínio (L) nas duas faces' };
  const MJ0 = { tipo: 'modelo', largura: 3, prof: null, guarnicao: 5, cor: null };
  function cfgJ(j) { return Object.assign({}, MJ0, j.marcoJanela354 || {}); }
  function corJ(j, c) { if (c.cor) return parseInt(String(c.cor).slice(1), 16); const t = window.WINDOW_TYPES && WINDOW_TYPES[j.tipo]; return parseInt(String((t && t.frameColor) || '#e8ecf2').slice(1), 16); }
  function marcoJanela(engine, j, map) {
    const c = cfgJ(j); if (c.tipo === 'modelo') return;
    const R = referencial(engine, j, map), W = +j.largura || 1.2, H = +j.altura || 1, f = Math.max(0.005, num(c.largura, 3) / 100), esp = R.esp, prof = Math.max(0.02, (num(c.prof, 0) > 0 ? c.prof / 100 : esp) - 0.002), L = [];
    if (c.tipo === 'simples' || c.tipo === 'guarnicao') {
      L.push([f, H, prof, -W / 2 + f / 2, H / 2, 0], [f, H, prof, W / 2 - f / 2, H / 2, 0], [W - 2 * f, f, prof, 0, H - f / 2, 0], [W - 2 * f, f, prof, 0, f / 2, 0]);
      if (c.tipo === 'guarnicao') { const g = Math.max(0.01, num(c.guarnicao, 5) / 100), t = 0.015; [1, -1].forEach((s) => { const z = s * (esp / 2 + t / 2); L.push([g, H, t, -W / 2 - g / 2, H / 2, z], [g, H, t, W / 2 + g / 2, H / 2, z], [W + 2 * g, g, t, 0, H + g / 2, z], [W + 2 * g, g, t, 0, -g / 2, z]); }); }
    } else if (c.tipo === 'cantoneira') {
      const a = 0.025, t = 0.002; [1, -1].forEach((s) => { const zf = s * (esp / 2 + t / 2), zr = s * (esp / 2 - a / 2);
        L.push([a, H + a, t, -W / 2 - a / 2, H / 2, zf], [a, H + a, t, W / 2 + a / 2, H / 2, zf], [W + 2 * a, a, t, 0, H + a / 2, zf], [W + 2 * a, a, t, 0, -a / 2, zf]);
        L.push([t, H, a, -W / 2 + t / 2, H / 2, zr], [t, H, a, W / 2 - t / 2, H / 2, zr], [W, t, a, 0, H - t / 2, zr], [W, t, a, 0, t / 2, zr]); });
    }
    const geo = caixasFundidas(engine.THREE, L); if (geo) colocar(engine, j, 'janela', R, geo, corJ(j, c));
  }
  function instalar3D() {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype._marco331) return false; if (E.prototype._pj354) return true; E.prototype._pj354 = true;
    const b0 = E.prototype._buildDoorOrWindowMesh;
    E.prototype._buildDoorOrWindowMesh = function (el, kind, mapData) {
      const g = this._group, antes = g ? new Set(g.children) : null;
      const r = b0.apply(this, arguments);
      try { if (g && el && this.THREE) { const map = mapData || this.mapData || {}, novos = g.children.filter((n) => !antes.has(n)); if (kind === 'porta') marcoU(this, el, map, novos); else if (kind === 'janela') marcoJanela(this, el, map); } } catch (e) { console.warn('[marco 354]', e); }
      return r;
    };
    return true;
  }

  /* ───────────── 2D da janela: o marco ───────────── */
  const MARCO_J = { madeira1: 0.043, madeira2: 0.045, madeira3relevos: 0.035, basculante: 0.03, correr3: 0.03 };
  function instalar2D() {
    const R = window.Map2DRenderer; if (!R || !R.prototype || typeof R.prototype._drawWindowShape !== 'function') return false; if (R.prototype._mj354) return true; R.prototype._mj354 = true;
    const d0 = R.prototype._drawWindowShape;
    R.prototype._drawWindowShape = function (ctx, j, pos, s) {
      const r = d0.apply(this, arguments);
      try {
        const z = this.view.zoom, c = cfgJ(j), W = (+j.largura || 1.2) * z, espM = (pos.wall && +pos.wall.espessura) || 0.12, esp = Math.max(3, espM * z);
        const t = window.WINDOW_TYPES && WINDOW_TYPES[j.tipo], fM = c.tipo === 'modelo' ? (MARCO_J[t && t.detalhe] || 0.03) : num(c.largura, 3) / 100, f = Math.max(1.5, fM * z);
        const cor = c.cor || (t && t.frameColor) || '#e8ecf2';
        ctx.save(); ctx.translate(s.x, s.y); ctx.rotate((pos.angulo || 0) + (this.view.rot || 0)); ctx.setLineDash([]); ctx.fillStyle = cor; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 1;
        if (c.tipo !== 'cantoneira') { const pr = c.tipo !== 'modelo' && num(c.prof, 0) > 0 ? Math.max(3, c.prof / 100 * z) : esp; [-1, 1].forEach((sg) => { const x0 = sg < 0 ? -W / 2 : W / 2 - f; ctx.fillRect(x0, -pr / 2, f, pr); ctx.strokeRect(x0, -pr / 2, f, pr); }); }
        if (c.tipo === 'guarnicao') { const g = Math.max(1.5, num(c.guarnicao, 5) / 100 * z), tt = Math.max(1, 0.015 * z); [-1, 1].forEach((sg) => [-1, 1].forEach((sz) => { const x0 = sg < 0 ? -W / 2 - g : W / 2, y0 = sz < 0 ? -esp / 2 - tt : esp / 2; ctx.fillRect(x0, y0, g, tt); ctx.strokeRect(x0, y0, g, tt); })); }
        if (c.tipo === 'cantoneira') { const a = Math.max(1.5, 0.025 * z), tt = Math.max(1, 0.002 * z); [-1, 1].forEach((sg) => [-1, 1].forEach((sz) => { const xa = sg < 0 ? -W / 2 - a : W / 2, ya = sz < 0 ? -esp / 2 - tt : esp / 2; ctx.fillRect(xa, ya, a, tt); const xb = sg < 0 ? -W / 2 : W / 2 - tt, yb = sz < 0 ? -esp / 2 : esp / 2 - a; ctx.fillRect(xb, yb, tt, a); })); }
        ctx.restore();
      } catch (e) { /* ignora */ }
      return r;
    };
    return true;
  }

  /* ───────────── seções nas janelas de propriedades ───────────── */
  function aplicarEm(kind, id, patch, label) {
    const V = window.View3D, M = MV(), mapas = [V && V._map, V && V._engine && V._engine.mapData, M && M._map].filter(Boolean), vistos = new Set();
    mapas.forEach((m) => lista(m, kind).forEach((d) => { if (d.id === id && !vistos.has(d)) { vistos.add(d); Object.keys(patch).forEach((k) => { if (patch[k] === undefined) delete d[k]; else d[k] = JSON.parse(JSON.stringify(patch[k])); }); } }));
    try { if (M && M._map && M._saveMap) M._saveMap(label); else if (V && V._map && window.DB) DB.saveMap(V._map); } catch (e) { /* ignora */ }
    if (M) M._redrawDirty = true;
    try { const eng = V && V._engine, d = eng && eng.mapData && lista(eng.mapData, kind).find((x) => x.id === id); if (d && eng.rebuildAberturaIncremental) eng.rebuildAberturaIncremental(kind, d, []); } catch (e) { /* ignora */ }
  }
  function secoes() {
    document.querySelectorAll('.map2d-props-panel').forEach((pn) => {
      const kind = pn.dataset.panelType; if (kind !== 'porta' && kind !== 'janela') return;
      const dono = pn._ctxHist || MV(), map = (dono && dono._map) || (MV() && MV()._map); if (!map) return;
      const el = lista(map, kind).find((x) => String(x.id) === pn.dataset.entityId); if (!el) return;
      if (kind === 'porta') {
        const sec = pn.querySelector('.marco331'); if (!sec || sec.querySelector('.mu354')) return;
        const lb = document.createElement('label'); lb.className = 'map-panel-field mu354'; lb.style.cssText = 'flex-direction:row;gap:6px;align-items:center';
        lb.title = 'Batente revestindo as duas laterais e o alto do vão, na profundidade do marco (vazio = a espessura da parede) — o "U" que cobre a ponta da parede. Só com a porta unida a uma parede.';
        lb.innerHTML = '<input type="checkbox" style="width:auto"' + (el.marcoU354 === false ? '' : ' checked') + '> Marco em U cobrindo o vão (batente)';
        sec.appendChild(lb); lb.addEventListener('pointerdown', (e) => e.stopPropagation());
        lb.querySelector('input').addEventListener('change', (e) => aplicarEm('porta', el.id, { marcoU354: e.target.checked ? undefined : false }, '🚪 Marco em U'));
        return;
      }
      const c = cfgJ(el), assin = JSON.stringify(c); let box = pn.querySelector('.mj354'); if (box && box.dataset.assin === assin) return; if (box) box.remove();
      box = document.createElement('div'); box.className = 'map-panel-section mj354'; box.dataset.assin = assin; box.style.cssText = 'margin:6px 8px 0;padding:6px 8px;border:1px solid var(--border,#3a4250);border-radius:6px';
      const n = (k, rot, v, tit) => '<label class="map-panel-field" title="' + tit + '"><span>' + rot + '</span><input type="number" step="0.1" min="0" data-k="' + k + '" value="' + (v == null ? '' : v) + '"></label>';
      const t = window.WINDOW_TYPES && WINDOW_TYPES[el.tipo];
      box.innerHTML = '<div class="map-panel-section-title">🪟 Marco da janela</div>'
        + '<label class="map-panel-field"><span>Tipo de marco</span><select data-k="tipo">' + Object.keys(TIPOS_J).map((k) => '<option value="' + k + '"' + (c.tipo === k ? ' selected' : '') + '>' + TIPOS_J[k] + '</option>').join('') + '</select></label>'
        + (c.tipo === 'modelo' ? '<div style="font-size:11px;opacity:.75">O marco que vem com a janela. Os outros tipos revestem o vão da parede (3D e 2D) com as medidas abaixo.</div>'
          : n('largura', 'Largura da face (cm)', c.largura, 'A face do marco vista de frente') + n('prof', 'Profundidade (cm) — vazio = parede', c.prof, 'No sentido da espessura da parede')
            + (c.tipo === 'guarnicao' ? n('guarnicao', 'Largura da guarnição (cm)', c.guarnicao, 'O alizar/moldura em volta do vão, nas duas faces da parede') : ''))
        + '<label class="map-panel-field"><span>Cor do marco</span><input type="color" data-k="cor" value="' + (c.cor || (t && t.frameColor) || '#e8ecf2') + '"></label>'
        + (c.cor ? '<button type="button" class="btn secondary sm" data-k0="1">Cor do modelo</button>' : '');
      const ref = pn.querySelector('.map-panel-actions'); if (ref) ref.parentNode.insertBefore(box, ref); else pn.appendChild(box);
      box.addEventListener('pointerdown', (e) => e.stopPropagation());
      box.addEventListener('change', (e) => {
        const k = e.target.dataset.k; if (!k) return; const nv = cfgJ(lista(map, 'janela').find((x) => x.id === el.id) || el);
        if (k === 'tipo' || k === 'cor') nv[k] = e.target.value; else { const v = parseFloat(String(e.target.value).replace(',', '.')); nv[k] = Number.isFinite(v) && v >= 0 ? v : null; }
        aplicarEm('janela', el.id, { marcoJanela354: nv }, '🪟 Marco da janela');
      });
      box.addEventListener('click', (e) => { if (!e.target.dataset.k0) return; const nv = cfgJ(el); nv.cor = null; aplicarEm('janela', el.id, { marcoJanela354: nv }, '🪟 Marco da janela'); });
    });
  }

  function iniciar() {
    let ok3 = false, ok2 = false;
    const t = () => { ok3 = ok3 || instalar3D(); ok2 = ok2 || instalar2D(); if (!(ok3 && ok2)) setTimeout(t, 700); };
    t();
    setInterval(() => { try { botoes(); chipSelecao(); secoes(); } catch (e) { /* ignora */ } }, 400);
    setInterval(() => { try { vigiar(); } catch (e) { /* ignora */ } }, 1000);
  }
  if (document.readyState === 'complete') setTimeout(iniciar, 900); else window.addEventListener('load', () => setTimeout(iniciar, 900));
  window.PortasJanelas354 = { paredeSob, unir, iniciarEscolha, vigiar, marcoU, marcoJanela, cfgJ, TIPOS_J, caixasFundidas };
})();
