/* ============================================================================================================================================
 * js/marcas-3d.js — [349ª rodada] MARCAS NA TELA DO "VER EM 3D": pontos do cenário destacados por cima do desenho (window.Marcas3D349)
 *
 * Pedido literal: "clicando em um dispositivo na lista, vai direto para ele no cenário e o destaca, mesmo com zoom afastado." e "Deve ser
 * possível reposicionar essa linha em que o raio do raycaster vertical vai funcionar".
 *
 * Causa: um destaque feito no próprio cenário (contorno do objeto) some quando a câmera está longe — o objeto vira poucos pixels.
 *
 * O que faz: Marcas3D349.por(id, { x, y, z, icone, rotulo, classe, pulsar }) põe uma marca em HTML por cima do "Ver em 3D", presa a um ponto
 *   do cenário (metros). A cada quadro o ponto é projetado pela câmera do 3D; a marca tem tamanho fixo NA TELA (um alfinete com anel
 *   pulsando e um rótulo), por isso aparece igual de perto ou de muito longe. Fora da tela, a marca encosta na borda e vira uma seta para
 *   o lado onde o ponto está. Marcas3D349.tirar(id) remove; Marcas3D349.naTela(x, y, z) devolve a posição na tela (ou null).
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.Marcas3D349) return;
  const marcas = new Map(); let camada = null, vec = null;
  const st = document.createElement('style');
  st.textContent = `
    .m349-camada{position:absolute;inset:0;overflow:hidden;pointer-events:none;z-index:31}
    .m349{position:absolute;left:0;top:0;transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center;pointer-events:none;font:12px/1.2 system-ui,sans-serif;color:#fff;will-change:left,top}
    .m349 .al{width:30px;height:30px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#f59e0b;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;position:relative}
    .m349 .al>span{transform:rotate(45deg);font-size:15px;line-height:1}
    .m349.pulsar .al::after{content:'';position:absolute;left:50%;top:50%;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;border:3px solid #fbbf24;animation:m349-p 1.2s ease-out infinite}
    @keyframes m349-p{0%{transform:scale(.8);opacity:.95}100%{transform:scale(3.2);opacity:0}}
    .m349 .ro{margin-bottom:5px;background:rgba(17,20,26,.92);border:1px solid rgba(255,255,255,.25);border-radius:6px;padding:2px 7px;white-space:nowrap;max-width:240px;overflow:hidden;text-overflow:ellipsis;box-shadow:0 2px 6px rgba(0,0,0,.5)}
    .m349.raio .al{background:#d946ef}.m349.fora .al{border-radius:50%;background:#ef4444}.m349.fora{transform:translate(-50%,-50%)}`;
  (document.head || document.documentElement).appendChild(st);
  const eng = () => { const V = window.View3D; return V && V._engine && V._container && V._container.isConnected ? V._engine : null; };
  const tela = (E) => (E.canvas && E.canvas.isConnected ? E.canvas : E.renderer && E.renderer.domElement);
  function garantirCamada(E) {
    const cv = tela(E), pai = cv && cv.parentElement; if (!pai) return null;
    if (!camada || camada.parentElement !== pai) { if (camada) camada.remove(); camada = document.createElement('div'); camada.className = 'm349-camada'; pai.appendChild(camada); marcas.forEach((m) => camada.appendChild(m.el)); }
    return camada;
  }
  /* posição na tela (px, relativa ao canvas) de um ponto do cenário; atras = o ponto está atrás da câmera */
  function projetar(E, x, y, z) {
    const T = E.THREE || window.THREE, cam = E.camera3 || E.camera, cv = tela(E); if (!T || !cam || !cv) return null;
    vec = vec || new T.Vector3(); vec.set(x, y, z);
    try { cam.updateMatrixWorld(); if (cam.matrixWorldInverse && cam.matrixWorld) cam.matrixWorldInverse.copy(cam.matrixWorld).invert(); } catch (e) { /* ignora */ }
    const local = vec.clone().applyMatrix4(cam.matrixWorldInverse), atras = local.z > 0;
    vec.project(cam);
    return { x: (vec.x + 1) / 2 * cv.clientWidth, y: (1 - vec.y) / 2 * cv.clientHeight, atras, w: cv.clientWidth, h: cv.clientHeight };
  }
  function naTela(x, y, z) { const E = eng(); if (!E) return null; const p = projetar(E, x, y, z); return p && !p.atras && p.x >= 0 && p.x <= p.w && p.y >= 0 && p.y <= p.h ? p : null; }
  let rodando = false;
  function quadro() {   /* o laço só roda enquanto houver marcas */
    if (!marcas.size) { rodando = false; if (camada) { camada.remove(); camada = null; } return; }
    requestAnimationFrame(quadro);
    const E = eng(); if (!E) { if (camada) camada.style.display = 'none'; return; }
    const c = garantirCamada(E); if (!c) return; c.style.display = '';
    marcas.forEach((m) => {
      const p = projetar(E, m.x, m.y, m.z); if (!p) { m.el.style.display = 'none'; return; }
      let x = p.x, y = p.y; if (p.atras) { x = p.w - x; y = p.h - y; }
      const fora = p.atras || x < 14 || x > p.w - 14 || y < 34 || y > p.h - 6;
      if (fora) { x = Math.max(16, Math.min(p.w - 16, x)); y = Math.max(16, Math.min(p.h - 16, y)); if (p.atras) y = p.h - 16; }
      m.el.classList.toggle('fora', fora); m.el.style.display = ''; m.el.style.left = x.toFixed(1) + 'px'; m.el.style.top = y.toFixed(1) + 'px';
    });
  }
  function por(id, o) {
    if (!rodando) { rodando = true; requestAnimationFrame(quadro); }
    let m = marcas.get(id);
    if (!m) { m = { el: document.createElement('div') }; m.el.innerHTML = '<div class="ro"></div><div class="al"><span></span></div>'; marcas.set(id, m); if (camada) camada.appendChild(m.el); }
    m.x = +o.x || 0; m.y = +o.y || 0; m.z = +o.z || 0;
    m.el.className = 'm349' + (o.classe ? ' ' + o.classe : '') + (o.pulsar === false ? '' : ' pulsar'); m.el.dataset.id = id;
    const ro = m.el.querySelector('.ro'); ro.textContent = o.rotulo || ''; ro.style.display = o.rotulo ? '' : 'none';
    m.el.querySelector('.al span').textContent = o.icone || '📍';
    try { const E = eng(); if (E) { E._needsRender = true; E.requestRender && E.requestRender(); } } catch (e) { /* ignora */ }
    return m;
  }
  function tirar(id) { const m = marcas.get(id); if (m) { m.el.remove(); marcas.delete(id); } }
  window.Marcas3D349 = { por, tirar, naTela, tem: (id) => marcas.has(id), _marcas: marcas };
})();
