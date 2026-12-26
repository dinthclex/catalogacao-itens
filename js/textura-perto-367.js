/* js/textura-perto-367.js — [367ª rodada, lote 7] TEXTURAS GRANDES NÍTIDAS DE PERTO (window.TexturaPerto367)
 *
 * Pedido (verbatim, 367ª): "[Ponte Hong Kong–Zhuhai–Macau] ao ir em cima da estrada da ponte, as texturas estão muito embaçadas. Utilize essa
 * situação para melhorar a texturização quando se olha de perto uma textura que vai extensamente até o horizonte."
 *
 * Causa: uma superfície que vai até o horizonte usa uma textura que repete a cada muitos metros (o asfalto com as 6 faixas da ponte: um
 * desenho de 12 m × 33 m numa imagem de 512 px → ~15 px por metro). De longe está ótima (o mipmap e o filtro anisotrópico cuidam), mas aos
 * pés do personagem 1 pixel da imagem cobre ~6 cm do chão: borrão. Subir a imagem para 4096 px pesaria 64 MB por material.
 * Solução usada pelos motores (Unreal "detail texture"/"macro + micro", Unity "Detail Albedo", terrenos da id Tech/Frostbite): uma 2ª textura
 * PEQUENA de grão fino, repetida em alta frequência (aqui a cada 0,8 m) e MULTIPLICADA sobre a textura base só PERTO da câmera (some até
 * ~30 m, onde a base já é nítida). Custo: uma amostra a mais no shader, 64 KB de memória para todas as superfícies.
 *  • Vale para os materiais "em metros" (ObjDet.texMetro) com desenho grande (≥ 40 m² por repetição, ou o lado maior ≥ 8 m): asfalto com
 *    faixas, gramados e pisos grandes das grandes obras; e para as texturas de asfalto/terra/grama naturais.
 *  • O grão é neutro (média 1,0): não escurece nem muda a cor, só devolve o "dente" da superfície de perto.
 *  • Desligável: Configurações 3D › "Grão de perto nas texturas grandes" (detalhePerto367, ligado por padrão).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.TexturaPerto367) return;
  const ligado = () => { const c = (window.MapConfig && MapConfig._cache) || {}; return c.detalhePerto367 !== false; };
  let texDet = null;
  function detalhe(T) {
    if (texDet) return texDet;
    const N = 256, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), img = g.createImageData(N, N), d = img.data;
    let s = 1234567; const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    const grade = (n) => { const a = new Float32Array(n * n); for (let i = 0; i < a.length; i++) a[i] = rnd(); return a; };
    const O = [[16, grade(16), 0.25], [64, grade(64), 0.35], [256, grade(256), 0.4]];
    const am = (n, a, x, y) => { const fx = x / N * n, fy = y / N * n, x0 = Math.floor(fx), y0 = Math.floor(fy), tx = fx - x0, ty = fy - y0, I = (i, j) => a[((j % n + n) % n) * n + ((i % n + n) % n)]; const p = I(x0, y0) + (I(x0 + 1, y0) - I(x0, y0)) * tx, q = I(x0, y0 + 1) + (I(x0 + 1, y0 + 1) - I(x0, y0 + 1)) * tx; return p + (q - p) * ty; };
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0; O.forEach(([n, a, w]) => { v += am(n, a, x, y) * w; }); const k = Math.round(128 + (v - 0.5) * 420), o = (y * N + x) * 4; d[o] = d[o + 1] = d[o + 2] = Math.max(0, Math.min(255, k)); d[o + 3] = 255; }
    g.putImageData(img, 0, 0);
    texDet = new T.CanvasTexture(cv); texDet.wrapS = texDet.wrapT = T.RepeatWrapping; texDet.anisotropy = 8; texDet.userData = { odCompartilhado: true };
    return texDet;
  }
  /** aplica o grão de perto num material com mapa (UV em metros: escala = 1 / tamanho do grão) */
  function aplicar(m, T, metrosPorUV) {
    if (!m || !m.map || m.userData.perto367 || !T) return m;
    m.userData.perto367 = true; const U = { tDet367: { value: detalhe(T) }, kDet367: { value: 1 / 0.8 * (metrosPorUV || 1) }, fDet367: { value: ligado() ? 1 : 0 } };
    m.userData.uDet367 = U;
    const o0 = m.onBeforeCompile;
    m.onBeforeCompile = function (sh, r) {
      if (o0) o0.call(this, sh, r);
      Object.assign(sh.uniforms, U);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vDet367;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvDet367 = uv;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vDet367;\nuniform sampler2D tDet367;\nuniform float kDet367;\nuniform float fDet367;')
        .replace('#include <map_fragment>', '#include <map_fragment>\n{ float dz367 = length(vViewPosition); float w367 = fDet367 * (1.0 - smoothstep(6.0, 30.0, dz367)); if (w367 > 0.001) { float g367 = texture2D(tDet367, vDet367 * kDet367).r * 2.0; float g2 = texture2D(tDet367, vDet367 * kDet367 * 0.23 + 0.37).r * 2.0; diffuseColor.rgb *= mix(1.0, mix(g367, g2, 0.35), 0.55 * w367); } }');
    };
    const k0 = m.customProgramCacheKey; m.customProgramCacheKey = function () { return (k0 ? k0.call(this) : '') + '|det367'; };
    m.needsUpdate = true;
    return m;
  }
  /* ganchos: texMetro com desenho grande */
  (function gancho(n) {
    const OD = window.ObjDet; if (!OD || !OD.texMetro) { if (n < 200) setTimeout(() => gancho(n + 1), 200); return; }
    if (OD.texMetro._p367) return; const t0 = OD.texMetro;
    const f = function (c, chave, desenhar, tu, tv) {
      const m = t0.apply(this, arguments);
      try { const a = Math.max(0.005, +tu || 0.5), b = Math.max(0.005, +tv || a); if (m && m.map && (a * b >= 40 || Math.max(a, b) >= 8 || /asf|asfalto|grama|gramado|terra|areia/i.test(String(chave)))) aplicar(m, c.T, 1); } catch (e) { /* ignora */ }
      return m;
    };
    f._p367 = true; OD.texMetro = f;
  })(0);
  /* liga/desliga na hora */
  let ult = null; setInterval(() => { const v = ligado(); if (v === ult) return; ult = v; try { const V = window.View3D, E = V && V._engine; if (!E || !E.scene) return; E.scene.traverse((o) => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; ms.forEach((m) => { if (m && m.userData && m.userData.uDet367) m.userData.uDet367.fDet367.value = v ? 1 : 0; }); }); } catch (e) { /* ignora */ } }, 1000);
  /* opção nas Configurações 3D */
  setInterval(() => {
    const sh = document.querySelector('.mapconfig-sheet--3d'); if (!sh || sh.querySelector('.det367-cfg')) return;
    const alvo = sh.querySelector('#mc-sem-texturas3d') ? sh.querySelector('#mc-sem-texturas3d').closest('.mapconfig-section') : sh.querySelector('.mapconfig-section'); if (!alvo) return;
    const d = document.createElement('label'); d.className = 'det367-cfg'; d.style.cssText = 'display:flex;gap:6px;align-items:center;margin:6px 0;font-size:12.5px';
    d.title = 'Superfícies grandes que vão até o horizonte (asfalto da ponte, gramados, pisos de obras) ganham um grão fino perto da câmera: deixa de parecer embaçado de perto (custa uma amostra a mais no shader)';
    d.innerHTML = '<input type="checkbox"' + (ligado() ? ' checked' : '') + '> 🔍 Grão de perto nas texturas grandes (nítidas aos pés do personagem)';
    d.querySelector('input').onchange = (e) => { try { MapConfig.set({ detalhePerto367: e.target.checked }); } catch (er) { /* ignora */ } };
    alvo.appendChild(d);
  }, 1300);
  window.TexturaPerto367 = { aplicar, detalhe, ligado };
})();
