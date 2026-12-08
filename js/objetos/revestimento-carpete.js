/* =====================================================================================================================
 * js/objetos/revestimento-carpete.js — [278ª rodada, 22/10/2026] CARPETE NO PILAR E NA VIGA (window.RevestimentoCarpete).
 *
 * Pedido: "Sobre o objeto piso, deve ser possível colocar carpete. Deve ser possível colocar carpete no pilar e na viga."
 *   • Piso: o desenho "Carpete (cor configurável)" (js/objetos/pisos-referencia.js, Piso › Desenho de referência).
 *   • Pilar e viga: campo "Revestimento" no painel do objeto (obj.revestimento = 'carpete', obj.revestCor, obj.revestMescla). Depois que o motor
 *     monta a malha do pilar/viga (qualquer forma: com reentrâncias, projeções, cantos arredondados…), os materiais dela são trocados por um
 *     material de carpete com mapeamento TRIPLANAR em metros (a textura de 50 cm do carpete, sem esticar, em todas as faces) — o mesmo carpete
 *     do piso (PisosReferencia.desenharCarpete).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TIPOS = { pilar: 1, viga: 1 }, CACHE = new Map();
  /** material de carpete triplanar (compartilhado por cor/mescla) */
  function material(T, cor, mescla) {
    const ch = cor + ':' + mescla; if (CACHE.has(ch)) return CACHE.get(ch);
    const PR = window.PisosReferencia; if (!PR || !PR.desenharCarpete) return null;
    const tx = (modo, srgb) => { const t = new T.CanvasTexture(PR.desenharCarpete(512, cor, mescla, modo)); if (srgb && T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; t.userData = { compartilhado: true }; return t; };
    const map = tx('cor', true), m = new T.MeshLambertMaterial({ color: 0xffffff });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.tCarp278 = { value: map };
      sh.vertexShader = 'varying vec3 vPw278; varying vec3 vNw278;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vPw278 = (modelMatrix * vec4(transformed, 1.0)).xyz; vNw278 = normalize(mat3(modelMatrix) * objectNormal);');
      sh.fragmentShader = 'uniform sampler2D tCarp278; varying vec3 vPw278; varying vec3 vNw278;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n'
        + '  vec3 bw278 = pow(abs(vNw278), vec3(4.0)); bw278 /= (bw278.x + bw278.y + bw278.z + 1e-5);\n'
        + '  vec3 c278 = texture2D(tCarp278, vPw278.zy / 0.5).rgb * bw278.x + texture2D(tCarp278, vPw278.xz / 0.5).rgb * bw278.y + texture2D(tCarp278, vPw278.xy / 0.5).rgb * bw278.z;\n'
        + '  diffuseColor.rgb *= c278;');
    };
    m.customProgramCacheKey = () => 'carpete278';
    m.userData = { compartilhado: true, carpete278: true };
    CACHE.set(ch, m); return m;
  }
  /** troca os materiais das malhas novas do objeto (depois de montadas pelo motor) */
  function aplicar(engine, obj, nos) {
    if (!obj || !TIPOS[obj.tipo] || obj.revestimento !== 'carpete') return;
    const T = engine.THREE, mat = material(T, obj.revestCor || '#2d4a7c', obj.revestMescla != null ? obj.revestMescla : 55); if (!mat) return;
    nos.forEach((n) => n && n.traverse && n.traverse((x) => {
      if (!x.isMesh || !x.material) return; const m0 = Array.isArray(x.material) ? x.material[0] : x.material;
      if (!m0 || m0.isMeshBasicMaterial || m0.transparent || x.userData.semCarpete) return;   /* contornos, seleção, vidro */
      x.material = mat;
    }));
  }
  function gancho() {
    const E = window.Engine3D; if (!E || !E.prototype._buildOneObjectMesh) return false; if (E.prototype._carp278) return true; E.prototype._carp278 = true;
    const b0 = E.prototype._buildOneObjectMesh;
    E.prototype._buildOneObjectMesh = function (obj, wireframe, colWire) {
      const antes = this._group ? this._group.children.length : 0, r = b0.apply(this, arguments);
      if (!wireframe && obj && TIPOS[obj.tipo] && obj.revestimento === 'carpete' && this._group) { try { aplicar(this, obj, this._group.children.slice(antes)); } catch (e) { console.warn('[278ª] carpete', e); } }
      return r;
    };
    return true;
  }
  if (!gancho()) { const t = setInterval(() => { if (gancho()) clearInterval(t); }, 200); setTimeout(() => clearInterval(t), 20000); }
  /** campos do painel (pilar/viga) — object-panel-card.js */
  /* [286ª] a escolha do carpete passou para o campo "Tipo" da seção 🧱 Revestimento (js/objetos/od-revestimento.js) — uma seção só.
     painelHtml0 fica para referência/uso externo. */
  function painelHtml() { return ''; }
  function painelHtml0(obj) {
    if (!obj || !TIPOS[obj.tipo]) return '';
    const on = obj.revestimento === 'carpete';
    return '<div class="map-panel-section"><div class="map-panel-section-title">🧶 Revestimento</div>'
      + '<label class="map-panel-field" title="Carpete por fora do ' + (obj.tipo === 'viga' ? 'da viga' : 'do pilar') + ' (todas as faces), o mesmo do piso"><span>Revestimento</span><select id="obj-revest"><option value=""' + (on ? '' : ' selected') + '>Nenhum (acabamento de sempre)</option><option value="carpete"' + (on ? ' selected' : '') + '>Carpete</option></select></label>'
      + '<div style="display:' + (on ? 'flex' : 'none') + ';gap:6px" id="obj-revest-op"><label class="map-panel-field" style="flex:1"><span>Cor do carpete</span><input type="color" id="obj-revest-cor" value="' + (obj.revestCor || '#2d4a7c') + '"></label>'
      + '<label class="map-panel-field" style="flex:1"><span>Mescla (%)</span><input type="number" id="obj-revest-mescla" min="0" max="100" step="5" value="' + (obj.revestMescla != null ? obj.revestMescla : 55) + '"></label></div></div>';
  }
  function ligar(panel, obj, salvar) {
    if (!panel || !obj || !TIPOS[obj.tipo]) return;
    const sel = panel.querySelector('#obj-revest'), op = panel.querySelector('#obj-revest-op');
    if (sel) sel.addEventListener('change', () => { if (op) op.style.display = sel.value === 'carpete' ? 'flex' : 'none'; salvar({ revestimento: sel.value || undefined }); });
    const c = panel.querySelector('#obj-revest-cor'); if (c) c.addEventListener('change', () => salvar({ revestCor: c.value }));
    const mm = panel.querySelector('#obj-revest-mescla'); if (mm) mm.addEventListener('change', () => { const v = Math.max(0, Math.min(100, parseFloat(mm.value) || 0)); salvar({ revestMescla: v }); });
  }
  window.RevestimentoCarpete = { material, aplicar, painelHtml, painelHtml0, ligar, TIPOS };
})();
