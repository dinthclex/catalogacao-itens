/* =====================================================================================================================
 * js/rotulos3d.js — [289ª rodada, 25/10/2026] MEDIDAS DO 3D DESENHADAS NA CENA (sprites do three.js), NÃO MAIS COMO HTML/CSS.
 *
 * Pedido: "As medidas que aparecem, atualmente, estão usando recursos do CSS e HTML. Faça uma implementação para que as medidas, no 3D, sejam
 * renderizadas com recursos de desenho."
 *   • Cada rótulo da Trena 3D (os .v3d-trena3d-label que o js/trena3d.js já posiciona a cada quadro) vira um SPRITE na cena: o texto e a
 *     caixa (fundo, borda, cor e fonte do próprio rótulo) são desenhados num canvas que vira textura (refeita só quando o texto/estilo muda),
 *     e o sprite é posto bem na frente da câmera, no mesmo lugar e no mesmo tamanho em pixels em que o rótulo estava. O elemento HTML
 *     continua existindo (sem cor nenhuma) só para guardar a posição calculada e receber cliques — quem aparece é o desenho do WebGL, que
 *     entra nas fotos, gravações e capturas do canvas 3D (o HTML não entrava).
 *   • Configurações 3D › 📏 Medidas no 3D › "Desenhar as medidas na cena 3D" (padrão: ligado). Desligado: os rótulos HTML de antes.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const E = window.Engine3D; if (!E || !E.prototype || !E.prototype._presentFrame0) return;
  const SEL = '.v3d-trena3d-label', OCULTO = 'r289-oculto';
  const css = document.createElement('style'); css.id = 'rotulos3d-289';
  css.textContent = '.' + OCULTO + '{color:transparent!important;background:transparent!important;border-color:transparent!important;box-shadow:none!important;text-shadow:none!important;outline-color:transparent!important}.' + OCULTO + ' *{color:transparent!important;background:transparent!important;border-color:transparent!important;box-shadow:none!important;text-shadow:none!important}';
  (document.head || document.documentElement).appendChild(css);
  const ligado = () => { const c = (window.MapConfig && MapConfig._cache) || {}; return c.medidas3dDesenho289 !== false; };
  const ESTADO = new Map();   /* el → { sprite, tex, cv, sig, estilo, txt } */

  function estiloDe(el) {
    const tinha = el.classList.contains(OCULTO); if (tinha) el.classList.remove(OCULTO);
    const cs = getComputedStyle(el), e = { cor: cs.color, fundo: cs.backgroundColor, borda: parseFloat(cs.borderTopWidth) > 0 ? cs.borderTopColor : null, bw: parseFloat(cs.borderTopWidth) || 0, raio: parseFloat(cs.borderTopLeftRadius) || 0, fonte: cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily, fs: parseFloat(cs.fontSize) || 12, pad: [parseFloat(cs.paddingTop) || 0, parseFloat(cs.paddingLeft) || 0], alinh: cs.textAlign, sombra: cs.textShadow && cs.textShadow !== 'none' };
    if (tinha) el.classList.add(OCULTO); return e;
  }
  function desenhar(st, w, h, dpr, txt) {
    const cv = st.cv || (st.cv = document.createElement('canvas')), e = st.estilo, W = Math.max(2, Math.ceil(w * dpr)), H = Math.max(2, Math.ceil(h * dpr));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h);
    const r = Math.min(e.raio, h / 2, w / 2), caixa = () => { g.beginPath(); if (g.roundRect) g.roundRect(e.bw / 2, e.bw / 2, w - e.bw, h - e.bw, r); else g.rect(e.bw / 2, e.bw / 2, w - e.bw, h - e.bw); };
    if (e.fundo && !/rgba\(0, 0, 0, 0\)|transparent/.test(e.fundo)) { caixa(); g.fillStyle = e.fundo; g.fill(); }
    if (e.borda && e.bw > 0) { caixa(); g.lineWidth = e.bw; g.strokeStyle = e.borda; g.stroke(); }
    g.font = e.fonte; g.fillStyle = e.cor; g.textBaseline = 'middle';
    const linhas = String(txt).split('\n'), lh = e.fs * 1.2, y0 = h / 2 - (linhas.length - 1) * lh / 2;
    if (e.sombra) { g.shadowColor = 'rgba(0,0,0,.85)'; g.shadowBlur = 3; }
    linhas.forEach((t, i) => { const tw = g.measureText(t).width, x = e.alinh === 'left' || e.alinh === 'start' ? e.pad[1] + e.bw : (w - tw) / 2; g.fillText(t, x, y0 + i * lh); });
    if (st.tex) st.tex.needsUpdate = true;
  }
  function limpar(eng, el) { const st = ESTADO.get(el); if (!st) return; try { if (st.sprite.parent) st.sprite.parent.remove(st.sprite); st.tex.dispose(); st.sprite.material.dispose(); } catch (e) { /* ignora */ } ESTADO.delete(el); el.classList.remove(OCULTO); const p = el.__pos379; if (p) { p.l = p.x + 'px'; p.t = p.y + 'px'; el.style.left = p.l; el.style.top = p.t; } }
  /* [379ª] a caixa era medida na página (getBoundingClientRect, innerText, className, style) para cada etiqueta, a cada quadro. O tamanho só muda com o texto ou o estilo:
     é medido uma vez, e o lugar vem da conta que a Trena 3D guarda em __pos379. Estilo conferido 5 vezes por segundo. */
  const EL = document.getElementsByClassName('v3d-trena3d-label');
  function atualizar(eng) {
    const T = eng.THREE, cam = eng.camera3, R = eng.renderer; if (!T || !cam || !R || !eng.scene) return;
    if (!ligado() || !(window.View3D && View3D._engine === eng)) { ESTADO.forEach((st, el) => limpar(eng, el)); return; } if (!EL.length && !ESTADO.size) return;
    const vivos = new Set(), ag = performance.now(); let rc = null, dpr = 1, dist = 0, tanF = 0, alturaV = 0;
    for (let i = 0; i < EL.length; i++) {
      const el = EL[i], pos = el.__pos379; if (el.style.display === 'none' || el.style.visibility === 'hidden' || el.style.opacity === '0') continue;
      if (!rc) { rc = (eng.canvas && eng.canvas.getBoundingClientRect && eng.canvas.getBoundingClientRect().width > 0 ? eng.canvas : R.domElement).getBoundingClientRect(); if (!(rc.width > 0 && rc.height > 0)) return;   /* o canvas visível (no modo 'eye' o renderer desenha fora da tela) */
        dpr = Math.min(2, window.devicePixelRatio || 1); dist = Math.max((cam.near || 0.05) * 2, 0.12); tanF = Math.tan((cam.fov || 60) * Math.PI / 360); alturaV = 2 * dist * tanF; cam.updateMatrixWorld(); }
      let st = ESTADO.get(el); if (!st) st = { sig: null, tS: -1e9, tc: null, txt: null, w: 0, h: 0, ox: 0, oy: 0, sprite: null };
      if (ag - st.tS > 200) { st.tS = ag; const sig = el.className.replace(OCULTO, '') + '|' + (el.getAttribute('style') || '').replace(/(left|top|transform)\s*:[^;]*;?/g, ''); if (st.sig !== sig) { st.estilo = estiloDe(el); st.sig = sig; st.txt = null; st.tc = null; } }
      const tc = el.textContent; let r = null;
      if (!pos || st.tc !== tc || !(st.w > 0)) { r = el.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) continue; st.w = r.width; st.h = r.height; st.ox = r.left + r.width / 2 - (parseFloat(el.style.left) || 0); st.oy = r.top + r.height / 2 - (parseFloat(el.style.top) || 0); }
      const cx = pos ? pos.x + st.ox : r.left + r.width / 2, cy = pos ? pos.y + st.oy : r.top + r.height / 2; if (cx + st.w / 2 < rc.left || cx - st.w / 2 > rc.right || cy + st.h / 2 < rc.top || cy - st.h / 2 > rc.bottom) { st.tc = tc; if (st.sprite) ESTADO.set(el, st); continue; }
      vivos.add(el);
      if (!st.sprite) { const mat = new T.SpriteMaterial({ transparent: true, depthTest: false, depthWrite: false, sizeAttenuation: true, fog: false, toneMapped: false }); st.sprite = new T.Sprite(mat); st.sprite.renderOrder = 10000; st.sprite.frustumCulled = false; st.sprite.userData.semPick = true; st.sprite.name = 'rotulo289'; ESTADO.set(el, st); }
      if (!el.classList.contains(OCULTO)) el.classList.add(OCULTO);
      if (st.tc !== tc || st.txt === null) { st.tc = tc; const txt = el.innerText || tc || '', chave = txt + '|' + Math.round(st.w) + 'x' + Math.round(st.h);
        if (st.txt !== chave) { desenhar(st, st.w, st.h, dpr, txt); st.txt = chave; if (!st.tex) { st.tex = new T.CanvasTexture(st.cv); if (T.SRGBColorSpace) st.tex.colorSpace = T.SRGBColorSpace; st.tex.minFilter = T.LinearFilter; st.tex.generateMipmaps = false; st.sprite.material.map = st.tex; st.sprite.material.needsUpdate = true; } else { st.tex.image = st.cv; st.tex.needsUpdate = true; } } }
      /* centro do rótulo → ponto na frente da câmera (a "dist" metros), tamanho em pixels convertido para metros nessa distância */
      const nx = ((cx - rc.left) / rc.width) * 2 - 1, ny = -(((cy - rc.top) / rc.height) * 2 - 1), k = alturaV / rc.height, asp = rc.width / rc.height;
      st.sprite.position.set(nx * dist * tanF * asp, ny * dist * tanF, -dist).applyMatrix4(cam.matrixWorld);
      st.sprite.scale.set(st.w * k, st.h * k, 1); st.sprite.quaternion.copy(cam.quaternion);
      if (st.sprite.parent !== eng.scene) eng.scene.add(st.sprite);
      st.sprite.visible = true;
    }
    ESTADO.forEach((st, el) => { if (!vivos.has(el)) { if (!el.isConnected) limpar(eng, el); else if (st.sprite.visible) st.sprite.visible = false; } });
  }
  const p0 = E.prototype._presentFrame0;
  E.prototype._presentFrame0 = function () { try { atualizar(this); } catch (e) { /* ignora */ } return p0.apply(this, arguments); };
  window.Rotulos3D289 = { atualizar, ESTADO };
})();
