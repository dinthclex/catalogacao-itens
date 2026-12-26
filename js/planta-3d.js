/* js/planta-3d.js — [347ª rodada] BOTÃO "🗺️ Planta" NO CABEÇALHO DO "VER EM 3D": vista de cima (top-down) com corte no andar da câmera, igual ao
 * "Planta" da extensão (window.Planta3D347).
 *
 * Pedido (verbatim): "No 'Ver em 3D', deve ter um botão na tela na parte de cima equivalente ao botão 'Planta' da extensão para o Znuny. Assim
 * como os demais botões, ele deve poder ser configurado (se aparece ali ou não). Assim é possível ter um visão top down do cenário."
 *
 * O que faz: liga o voo, põe a câmera bem acima do ponto onde ela está, olhando para baixo, e CORTA a cena logo abaixo do teto do andar em que a
 * câmera estava (plano de corte global do three.js: o que fica acima some — telhado, lajes e andares de cima), como a planta da extensão. WASD
 * continua andando por cima; Q/E sobem e descem. "↩ Voltar" (o mesmo botão) devolve câmera, gravidade e tira o corte. Sair do 3D também tira.
 * Visibilidade: Configurações 3D › "Botão 🗺️ Planta no cabeçalho" (padrão ligado).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const on = () => cfg().planta3D347 !== false;
  let st = null;
  function alternar() {
    const V = window.View3D, E = V && V._engine; if (!V || !V._camera || !E || !E.renderer) return;
    const c = V._camera, T = E.THREE || window.THREE;
    if (st) { Object.assign(c, st.cam); V._gravityEnabled = st.grav; E.renderer.clippingPlanes = st.planos; st = null; marcar(); avisar(); return; }
    /* [348ª] "Os botões 'Ver tudo' e 'Planta baixa' acabam podendo ficar os dois ativos ao mesmo tempo. Verifique se há algum problema de
     * coerência nisso." — havia: cada um guarda a câmera de antes e devolve ao sair; com os dois ligados, sair de um devolvia a câmera
     * guardada enquanto o outro continuava ligado (corte ativo com a câmera no chão, ou o "Voltar" do outro levando para a vista do 1º).
     * Agora são exclusivos: ligar um desliga o outro antes (devolvendo a câmera dele). */
    try { if (window.VerTudo3D346 && VerTudo3D346.ativo && VerTudo3D346.ativo()) VerTudo3D346.voltar(); } catch (e) { /* ignora */ }
    const altP = +(V._map && V._map.alturaPiso) || 2.8, pes = (c.y || 1.6) - (V.EYE_HEIGHT || 1.6);
    const andar = Math.max(0, Math.floor((pes + 0.3) / altP)), corte = andar * altP + altP - 0.2;
    st = { cam: { x: c.x, y: c.y, z: c.z, yaw: c.yaw, pitch: c.pitch }, grav: V._gravityEnabled, planos: E.renderer.clippingPlanes || [], corte, andar, base: andar * altP, hMin: 0.5, hMax: 600 };
    E.renderer.clippingPlanes = [new T.Plane(new T.Vector3(0, -1, 0), corte)];
    V._gravityEnabled = false; c.y = corte + 16; c.pitch = PITCH; st.yaw = c.yaw;
    /* [349ª] na Planta o cursor não fica preso (o clique no cenário não pede o "pointer lock") */
    try { const cv = E.canvas || E.renderer.domElement; [cv, E.renderer.domElement].forEach((x) => { if (x && !x._semLock349) { const o = x.requestPointerLock; x._semLock349 = true; x.requestPointerLock = function () { if (st) return Promise.resolve(); return o ? o.apply(this, arguments) : undefined; }; } }); } catch (e) { /* ignora */ }
    ligarTrava(); marcar(); avisar();
    try { Utils.toast('🗺️ Planta: vista de cima. Arrastar desloca o mapa, a roda aproxima/afasta no ponto do cursor, WASD anda; andar, giro e renderização ficam na janela "🗺️ Planta"; o mesmo botão volta.', { type: 'info', duration: 3800 }); } catch (e) { /* ignora */ }
  }
  /* [349ª] a janela de controles da Planta (js/planta-janela-3d.js) muda o andar/corte, o giro e os limites do zoom por aqui:
   *   definir({ corte: número|null (null = todos os andares, sem corte), base: altura do piso do andar (referência do zoom), yaw, hMin, hMax, y }) */
  function avisar() { try { document.dispatchEvent(new CustomEvent('planta3d:mudou', { detail: { ativa: !!st } })); } catch (e) { /* ignora */ } }
  function pedirQuadro() { try { const E = window.View3D._engine; E._needsRender = true; E.requestRender && E.requestRender(); } catch (e) { /* ignora */ } }
  function definir(o) {
    if (!st || !o) return; const V = window.View3D, E = V._engine, T = E.THREE || window.THREE, c = V._camera;
    if ('corte' in o) { st.corte = o.corte == null ? null : +o.corte; E.renderer.clippingPlanes = st.corte == null ? st.planos : [new T.Plane(new T.Vector3(0, -1, 0), st.corte)]; }
    if ('base' in o && isFinite(o.base)) st.base = +o.base;
    if ('yaw' in o && isFinite(o.yaw)) st.yaw = +o.yaw;
    if (o.hMin > 0) st.hMin = +o.hMin; if (o.hMax > 0) st.hMax = +o.hMax;
    if ('y' in o && isFinite(o.y)) c.y = +o.y;
    c.y = Math.min(st.base + st.hMax, Math.max(st.base + st.hMin, c.y));
    pedirQuadro();
  }
  /* [348ª] "O botão 'Planta', assim como na extensão para o navegador, deve mover o mapa apenas com visão top-down. Atualmente, ainda move
   * livremente." — enquanto a Planta está ligada: a direção da câmera fica TRAVADA (olhando para baixo, no rumo em que estava); o movimento do
   * mouse com o cursor preso, ou arrastar com o botão esquerdo, DESLOCA o mapa (não gira a vista); a roda aproxima/afasta (altura de 3 a
   * 300 m acima do corte); WASD continua deslocando por cima. */
  const PITCH = 1.5;
  /* [378ª] o que está acima do corte não aparece na Planta, mas continuava recebendo a mira e o clique: com o Térreo à mostra, o nome que aparecia era
   * "Laje 4º andar", e não o da mesa que se via ali. CAUSA: o plano de corte vale só para o desenho; o raio do mouse saía da câmera e parava na primeira
   * peça, cortada ou não. Com um andar escolhido, o raio parte do plano do corte. */
  function doCorte(r) {
    if (!st || st.corte == null || !r || !r.origin || !(r.dir.y < -1e-4) || !(r.origin.y > st.corte)) return r;
    const o = r.origin, t = (st.corte - o.y) / r.dir.y; return { origin: { x: o.x + r.dir.x * t, y: st.corte, z: o.z + r.dir.z * t }, dir: r.dir };
  }
  (function ligarCorte(n) {
    const P = window.Engine3D && window.Engine3D.prototype; if (!P || !P.hoverPick || !P.pickFromRay || !P.rayFromScreenPoint) { if (n < 60) setTimeout(() => ligarCorte(n + 1), 500); return; }
    if (P._corte378) return; P._corte378 = true; const h = P.hoverPick, p = P.pickFromRay, s = P.rayFromScreenPoint;
    P.rayFromScreenPoint = function () { return doCorte(s.apply(this, arguments)); };
    P.hoverPick = function (cam, raio) { return st && st.corte != null ? h.call(this, cam, doCorte(raio || this.centerRay(cam))) : h.apply(this, arguments); };
    P.pickFromRay = function (o, d) { if (!st || st.corte == null) return p.apply(this, arguments); const r = doCorte({ origin: o, dir: d }); return p.call(this, r.origin, r.dir); };
  })(0);
  let travando = false;
  function travar() {   /* [349ª] o laço só roda enquanto a Planta está ligada (antes rodava sempre, a cada quadro, mesmo desligada) */
    if (!st) { travando = false; return; }
    const V = window.View3D, c = V && V._camera; if (c) { c.pitch = PITCH; c.yaw = st.yaw; if (V._gravityEnabled) V._gravityEnabled = false; }
    requestAnimationFrame(travar);
  }
  function ligarTrava() { if (!travando) { travando = true; requestAnimationFrame(travar); } }
  function deslocar(dxPx, dyPx) {
    const V = window.View3D, E = V && V._engine, c = V && V._camera; if (!c || !E) return;
    const cv = (E.canvas && E.canvas.isConnected ? E.canvas : E.renderer.domElement), h = Math.max(1, cv.clientHeight || 600), cam = E.camera3 || E.camera, fov = ((cam && cam.fov) || 60) * Math.PI / 180;
    const m = 2 * Math.max(0.3, c.y - st.base) * Math.tan(fov / 2) / h;   /* metros por pixel na altura do piso do andar ([349ª] era a do corte: de perto o arraste ficava lento) */
    const fx = Math.sin(st.yaw), fz = -Math.cos(st.yaw);   /* "para cima" da tela = para a frente do rumo travado */
    const rx = Math.cos(st.yaw), rz = Math.sin(st.yaw);
    const f = (window.Cam3DMath && Cam3DMath.cameraForwardFlat) ? Cam3DMath.cameraForwardFlat({ yaw: st.yaw, pitch: 0 }) : { x: fx, z: fz };
    const r = (window.Cam3DMath && Cam3DMath.cameraRightFlat) ? Cam3DMath.cameraRightFlat({ yaw: st.yaw, pitch: 0 }) : { x: rx, z: rz };
    c.x += (-dxPx * r.x + dyPx * f.x) * m; c.z += (-dxPx * r.z + dyPx * f.z) * m;
  }
  let arr = null;
  const noCanvas = (e) => { const V = window.View3D, E = V && V._engine, cv = E && (E.canvas || (E.renderer && E.renderer.domElement)); return !!(cv && e.target === cv); };
  document.addEventListener('mousemove', (e) => {
    if (!st) return;
    /* [349ª] "ao clicar em 'Planta', para mover a câmera o mouse deve estar clicando gerando o arraste. Atualmente, apenas dando um clique
     * (deixando o botão solto), o mapa continua se deslocando." — causa: o clique prendia o cursor e, com ele preso, qualquer movimento do
     * mouse deslocava o mapa. Agora só desloca com o botão do mouse PRESSIONADO (arraste); na Planta o cursor não fica preso. */
    if (document.pointerLockElement) { if (e.buttons & 1) deslocar(e.movementX || 0, e.movementY || 0); e.stopImmediatePropagation(); return; }
    if (arr) { if (!(e.buttons & 1)) { arr = null; return; }
      if (st.girarArrastando) {   /* [349ª] "girar arrastando" (como o botão do mapa 2D): o arraste gira o mapa em volta do meio da tela */
        const V = window.View3D, E = V._engine, cv = (E.canvas && E.canvas.isConnected ? E.canvas : E.renderer.domElement), q = cv.getBoundingClientRect(), cx = q.left + q.width / 2, cy = q.top + q.height / 2;
        const a0 = Math.atan2(arr.y - cy, arr.x - cx), a1 = Math.atan2(e.clientY - cy, e.clientX - cx); st.yaw += a1 - a0; arr.x = e.clientX; arr.y = e.clientY; avisar(); e.stopImmediatePropagation(); return;
      } deslocar(e.clientX - arr.x, e.clientY - arr.y); arr.x = e.clientX; arr.y = e.clientY; e.stopImmediatePropagation(); }
  }, true);
  document.addEventListener('mousedown', (e) => { if (st && e.button === 0 && noCanvas(e) && !document.pointerLockElement) arr = { x: e.clientX, y: e.clientY }; }, true);
  document.addEventListener('mouseup', () => { arr = null; }, true);
  document.addEventListener('wheel', (e) => {
    if (!st || !noCanvas(e)) return; e.preventDefault(); e.stopImmediatePropagation();
    /* [349ª] "O zoom deve aproximar bastante. Se um andar estiver selecionado [...] o zoom fica limitado àquele andar, mas também com bastante
     * profundidade de zoom" — a altura vai de 0,5 m acima do piso do andar (ou do chão, com todos os andares) até o limite; o ponto do chão
     * debaixo do cursor fica parado (zoom no cursor). */
    aproximar(Math.pow(1.0015, e.deltaY), e.clientX, e.clientY);
  }, { capture: true, passive: false });
  function aproximar(fator, px, py) {
    const V = window.View3D, E = V && V._engine, c = V && V._camera; if (!c || !st) return;
    const cv = (E.canvas && E.canvas.isConnected ? E.canvas : E.renderer.domElement), q = cv.getBoundingClientRect(), cam = E.camera3 || E.camera, fov = ((cam && cam.fov) || 60) * Math.PI / 180;
    const h0 = Math.max(st.hMin, c.y - st.base), h1 = Math.min(st.hMax, Math.max(st.hMin, h0 * fator)); if (h1 === h0) return;
    if (px != null) { const k = 2 * Math.tan(fov / 2) / Math.max(1, q.height), ox = px - (q.left + q.width / 2), oy = py - (q.top + q.height / 2), f = Cam3DMath.cameraForwardFlat({ yaw: st.yaw }), r = Cam3DMath.cameraRightFlat({ yaw: st.yaw }), d = (h0 - h1) * k;
      c.x += (ox * r.x - oy * f.x) * d; c.z += (ox * r.z - oy * f.z) * d; }
    c.y = st.base + h1; pedirQuadro(); avisar();
  }
  /* [350ª] "ao ativar o botão 'Planta' (que gera uma vista top-down), deve ser possível funcionar no celular (por toque)." — gestos como nos
   * mapas de celular: 1 dedo arrasta o mapa; 2 dedos — afastar/aproximar os dedos faz o zoom (ancorado no ponto médio) e girar os dois dedos
   * gira o mapa; tocar e soltar sem arrastar continua sendo um toque normal (seleciona). Os eventos de toque não chegam ao joystick e ao
   * "olhar" do 3D enquanto a Planta está ligada. */
  const dedos = new Map(); let gesto = null;
  const naTela = (e) => { const V = window.View3D, E = V && V._engine, cv = E && (E.canvas && E.canvas.isConnected ? E.canvas : E.renderer && E.renderer.domElement); return !!(cv && (e.target === cv || (cv.parentElement && cv.parentElement.contains(e.target) && !e.target.closest('button, input, select, .jan344, .hudV3d-painel, [class*="joystick"], .v3d-touch-btn')))); };
  function doisDedos() { const p = [...dedos.values()]; return { cx: (p[0].x + p[1].x) / 2, cy: (p[0].y + p[1].y) / 2, d: Math.max(1, Math.hypot(p[1].x - p[0].x, p[1].y - p[0].y)), a: Math.atan2(p[1].y - p[0].y, p[1].x - p[0].x) }; }
  document.addEventListener('pointerdown', (e) => {
    if (!st || e.pointerType !== 'touch' || !naTela(e)) return;
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); e.stopImmediatePropagation();
    gesto = dedos.size >= 2 ? Object.assign({ tipo: 2 }, doisDedos()) : { tipo: 1, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, moveu: false };
  }, true);
  document.addEventListener('pointermove', (e) => {
    if (!st || e.pointerType !== 'touch' || !dedos.has(e.pointerId)) return;
    dedos.set(e.pointerId, { x: e.clientX, y: e.clientY }); e.stopImmediatePropagation(); e.preventDefault();
    if (gesto && gesto.tipo === 2 && dedos.size >= 2) {
      const g = doisDedos(); aproximar(gesto.d / g.d, g.cx, g.cy);
      let da = g.a - gesto.a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; st.yaw += da;
      deslocar(g.cx - gesto.cx, g.cy - gesto.cy); Object.assign(gesto, g); avisar();
    } else if (gesto && gesto.tipo === 1) {
      if (!gesto.moveu && Math.hypot(e.clientX - gesto.x0, e.clientY - gesto.y0) < 6) return; gesto.moveu = true;
      deslocar(e.clientX - gesto.x, e.clientY - gesto.y); gesto.x = e.clientX; gesto.y = e.clientY;
    }
  }, { capture: true, passive: false });
  const fimToque = (e) => {
    if (!dedos.has(e.pointerId)) return; dedos.delete(e.pointerId); if (st) e.stopImmediatePropagation();
    if (dedos.size === 1) { const p = [...dedos.values()][0]; gesto = { tipo: 1, x: p.x, y: p.y, x0: p.x, y0: p.y, moveu: true }; } else if (!dedos.size) gesto = null;
  };
  document.addEventListener('pointerup', fimToque, true); document.addEventListener('pointercancel', fimToque, true);
  /* o navegador não rola/aproxima a página por conta própria sobre o 3D enquanto a Planta está ligada */
  setInterval(() => { const V = window.View3D, E = V && V._engine, cv = E && (E.canvas && E.canvas.isConnected ? E.canvas : E.renderer && E.renderer.domElement); if (cv) cv.style.touchAction = st ? 'none' : (cv._ta350 != null ? cv._ta350 : (cv._ta350 = cv.style.touchAction || '', cv._ta350)); }, 500);
  document.addEventListener('pointerlockchange', () => { if (st && document.pointerLockElement) { try { document.exitPointerLock(); } catch (e) { /* ignora */ } } });
  /* [349ª] "O botão 'Voltar' acaba substituindo completamente o botão original. Deve haver algum jeito de o desenho do botão que foi clicado
   * apareça para se saber da onde veio." — o desenho (🗺️) continua no botão: "🗺️ ↩ Voltar". */
  function marcar() { const b = document.getElementById('v3d-planta347'); if (!b) return; b.innerHTML = st ? '🗺️ ↩ Voltar' : '🗺️ Planta'; b.classList.toggle('active', !!st); b.title = st ? 'Sair da planta: volta a câmera e tira o corte' : 'Planta: vista de cima do andar onde a câmera está (corta o que fica acima, como a planta da extensão)'; }
  setInterval(() => {
    const V = window.View3D, c = V && V._container;
    if (st && (!c || !c.isConnected)) { try { if (V && V._engine && V._engine.renderer) V._engine.renderer.clippingPlanes = st.planos; } catch (e) { /* ignora */ } st = null; }
    if (!c) return; const bar = c.querySelector('.camera-topbar'), b = document.getElementById('v3d-planta347');
    if (!on()) { if (b) { if (st) alternar(); b.remove(); } return; }
    if (!bar || (b && bar.contains(b))) return; if (b) b.remove();
    const nb = document.createElement('button'); nb.type = 'button'; nb.className = 'icon-btn'; nb.id = 'v3d-planta347';
    nb.addEventListener('click', (e) => { e.stopPropagation(); try { document.exitPointerLock && document.exitPointerLock(); } catch (er) { /* ignora */ } alternar(); });
    const ref = bar.querySelector('#v3d-ver-tudo346') || bar.querySelector('#v3d-close'); if (ref) ref.insertAdjacentElement('afterend', nb); else bar.appendChild(nb);
    marcar();
  }, 700);
  setInterval(() => {
    const ref = document.getElementById('mc-ver-tudo346'); if (!ref || document.getElementById('mc-planta347')) return;
    const l = document.createElement('label'); l.className = 'radio-opt'; l.style.marginTop = '6px';
    l.innerHTML = '<input type="checkbox" id="mc-planta347"' + (on() ? ' checked' : '') + '><span><span class="t">Botão 🗺️ Planta no cabeçalho (padrão)</span><br><span class="d">Vista de cima do andar da câmera, cortando o que está acima (telhado e andares de cima), como a Planta da extensão.</span></span>';
    const lab = ref.closest('label'); lab.parentNode.insertBefore(l, lab.nextSibling);
    l.querySelector('input').addEventListener('change', (e) => { try { MapConfig.set({ planta3D347: e.target.checked }); } catch (er) { /* ignora */ } });
  }, 900);
  window.Planta3D347 = { alternar, get ativa() { return !!st; }, ativo: () => !!st, definir, aproximar, estado: () => st, PITCH };
})();
