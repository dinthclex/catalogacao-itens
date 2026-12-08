/* =====================================================================================================================
 * js/shaders-cenario.js — [293ª rodada, 26/10/2026] SHADERS DO CENÁRIO: COMPLETOS / SIMPLES / MÍNIMOS
 *
 * Pedido (verbatim): "Sobre a causa 1, 'um quadro de 350 ms, quase todo esperando a compilação de 4 shaders'. Deve ser possível desabilitar
 * todos os shaders."
 *
 * O WebGL não desenha nada sem shader (o vertex + fragment shader É o programa que a placa roda para cada malha) — então "desabilitar" aqui
 * é trocar os shaders pesados e variados do cenário por um conjunto mínimo e FIXO, que compila uma vez só e nunca mais trava:
 *   • Completos (padrão): os materiais de cada objeto como são (PBR Standard/Physical, reflexos, recortes com onBeforeCompile, texturas…) —
 *     cada combinação (mapa sim/não, neblina, nº de luzes, sombras, transparência, vertexColors…) é um programa; dezenas no mapa.
 *   • Simples: todo material de malha vira um MeshLambertMaterial COMPARTILHADO por (cor, textura, transparência, lado): luz difusa e
 *     sombras continuam; somem PBR, reflexos, brilho especular, normal/rough maps e os shaders injetados. Poucos programas.
 *   • Mínimos: MeshMatcapMaterial (sem luzes: o sombreado vem da direção da face numa textura "matcap" gerada aqui) e o mapa de sombras
 *     desligado — o nº de luzes acesas deixa de mudar os programas. É o mais leve possível sem deixar de ver formas.
 * Ficam como estão: ShaderMaterial/RawShaderMaterial (céu, água, partículas, espelhos), linhas, pontos e sprites, e o que já é Basic.
 * Troca reversível: o material original fica em userData e volta ao escolher "Completos". O que muda o material DEPOIS da troca (um LED que
 * acende pintando o material, o brilho de destaque) não aparece até a próxima varredura (refeita a cada 20 quadros e quando a cena muda).
 * Configurações 3D › Desempenho › 🎨 Shaders e oclusão. Cartão "🚀 Prioridade FPS": Simples.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  /* [293ª] "Nas 'configurações 3D', na seção '🧩 Customizado', ao clicar em Aplicar em um dos cards, acaba travando a página."
   * Causa (perfil de CPU no mapa do IF: 18 s no cartão ⚡, 35 s no 🚀): aplicar o cartão refaz a cena e o "sem texturas" CLONA os materiais com
   * textura; o three.js copia `userData` com JSON.parse(JSON.stringify(...)) — e 176 materiais guardavam TEXTURAS em userData (concreto lavado
   * das bordas recortadas [281ª]/[292ª], máscara da câmera de fotos): cada textura era serializada como imagem PNG (canvas.toDataURL) a cada
   * clone. Aqui a cópia de userData de Material e Object3D passa a ser uma cópia estrutural que mantém por REFERÊNCIA o que não é objeto
   * simples (texturas, cores, vetores, o próprio THREE, funções) — os dados simples continuam copiados como antes. */
  function copiaSegura() {
    const T = window.THREE; if (!T || !T.Material || T.Material.prototype._userDataSeguro) return;
    const simples = (v) => { if (!v || typeof v !== 'object') return false; const p = Object.getPrototypeOf(v); return p === Object.prototype || p === null || Array.isArray(v); };
    const copia = (v, vis, d) => {
      if (!v || typeof v !== 'object') return v;
      if (!simples(v)) return v;   /* textura, cor, vetor, material, biblioteca…: referência */
      if (vis.has(v)) return vis.get(v); if (d > 12) return v;
      const out = Array.isArray(v) ? [] : {}; vis.set(v, out);
      for (const k of Object.keys(v)) { const x = v[k]; if (x === undefined || typeof x === 'function') { if (typeof x === 'function') out[k] = x; continue; } out[k] = copia(x, vis, d + 1); }
      return out;
    };
    const embrulha = (C) => {
      const c0 = C.prototype.copy;
      C.prototype.copy = function (src) {
        const ud = src && src.userData; if (!ud || typeof ud !== 'object') return c0.apply(this, arguments);
        src.userData = {}; let r; try { r = c0.apply(this, arguments); } finally { src.userData = ud; }
        this.userData = copia(ud, new Map(), 0); return r;
      };
    };
    embrulha(T.Material); embrulha(T.Object3D);
    T.Material.prototype._userDataSeguro = true;
  }
  copiaSegura();
  /* o three.js só é carregado ao abrir o 3D (engine3d.js _loadThreeViaScriptTag): instala logo que ele chega, antes da 1ª cena */
  { const E3c = window.Engine3D; if (E3c && typeof E3c._loadThreeViaScriptTag === 'function' && !E3c._userDataSeguroLoad) { E3c._userDataSeguroLoad = true; const l0 = E3c._loadThreeViaScriptTag; E3c._loadThreeViaScriptTag = function () { return l0.apply(this, arguments).then((T) => { try { copiaSegura(); } catch (e) { /* ignora */ } return T; }); }; } }
  const E3 = window.Engine3D;
  if (!E3 || !E3.prototype || E3.prototype._shadersCenario) return;
  E3.prototype._shadersCenario = true;

  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const modo = () => { const m = cfg().shadersCenario; return m === 'simples' || m === 'minimo' ? m : 'completo'; };
  const estat = { modo: 'completo', trocados: 0, materiais: 0, ms: 0 };

  function estado(eng) { return eng._shadersCen || (eng._shadersCen = { modo: 'completo', cache: new Map(), quadro: 0, nFilhos: -1, sombraAntes: null, matcap: null }); }

  function matcap(T, S) {
    if (S.matcap) return S.matcap;
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d');
    const gr = g.createRadialGradient(50, 42, 4, 64, 64, 66); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.45, '#d9d9d9'); gr.addColorStop(0.85, '#8d8d8d'); gr.addColorStop(1, '#5c5c5c');
    g.fillStyle = '#5c5c5c'; g.fillRect(0, 0, 128, 128); g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 64, 0, Math.PI * 2); g.fill();
    const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.userData = { odCompartilhado: true };
    S.matcap = t; return t;
  }
  const pular = (m) => !m || m.isShaderMaterial || m.isRawShaderMaterial || m.isLineBasicMaterial || m.isLineDashedMaterial || m.isPointsMaterial || m.isSpriteMaterial || m.isMeshBasicMaterial || m.isMeshDepthMaterial || m.isShadowMaterial || (m.userData && m.userData.semShader293);
  function substituto(T, S, m, md) {
    const cor = m.color ? m.color.getHex() : 0xffffff, em = m.emissive ? m.emissive.getHex() : 0, emI = m.emissiveIntensity == null ? 1 : m.emissiveIntensity;
    const op = Math.round((m.opacity == null ? 1 : m.opacity) * 20) / 20, tr = !!m.transparent, map = m.map || null;
    const k = md + '|' + cor + '|' + (em && emI > 0.05 ? em : 0) + '|' + (map ? map.uuid : '') + '|' + (tr ? 1 : 0) + '|' + op + '|' + (m.side || 0) + '|' + (m.vertexColors ? 1 : 0) + '|' + (m.alphaTest > 0 ? 1 : 0) + '|' + (m.depthWrite === false ? 0 : 1) + '|' + (m.wireframe ? 1 : 0);
    let r = S.cache.get(k); if (r) return r;
    const base = { color: cor, map, transparent: tr, opacity: op, side: m.side || 0, vertexColors: !!m.vertexColors, alphaTest: m.alphaTest || 0, depthWrite: m.depthWrite !== false, wireframe: !!m.wireframe };
    if (md === 'simples') { r = new T.MeshLambertMaterial(Object.assign(base, em && emI > 0.05 ? { emissive: em, emissiveIntensity: Math.min(2, emI) } : {})); }
    else {
      /* matcap: cor de uma peça "acesa" (LED, tela, lâmpada) = a do emissivo, sem escurecer pelas bordas */
      if (em && emI > 0.3) { r = new T.MeshBasicMaterial(Object.assign(base, { color: em })); }
      else r = new T.MeshMatcapMaterial(Object.assign(base, { matcap: matcap(T, S) }));
    }
    r.userData = { shaderSimples: true, odCompartilhado: true }; r.name = 'shader-simples-' + md;
    S.cache.set(k, r); return r;
  }
  /* o material original NÃO vai para userData (Object3D.clone faz JSON de userData: um material ali seria serializado com as texturas) */
  const ORIG = new WeakMap();
  function trocarMalha(T, S, o, md) {
    const ud = { get _matOriginal() { return ORIG.get(o); }, set _matOriginal(v) { ORIG.set(o, v); }, get _modoShader() { return o.userData._modoShader; }, set _modoShader(v) { o.userData._modoShader = v; } }; const orig = ud._matOriginal || o.material;
    if (!orig) return 0;
    if (ud._matOriginal && ud._modoShader === md && o.material && (Array.isArray(o.material) ? o.material[0] && o.material[0].userData.shaderSimples : o.material.userData && o.material.userData.shaderSimples)) return 0;   /* já trocado neste modo */
    /* o material foi trocado por outro módulo depois da nossa troca: o novo vira o "original" */
    let base = orig;
    if (ud._matOriginal && o.material && !(Array.isArray(o.material) ? o.material.some((x) => x && x.userData && x.userData.shaderSimples) : o.material.userData && o.material.userData.shaderSimples)) base = o.material;
    const arr = Array.isArray(base), lista = arr ? base : [base];
    if (lista.every(pular)) return 0;
    const novo = lista.map((m) => (pular(m) ? m : substituto(T, S, m, md)));
    ud._matOriginal = base; ud._modoShader = md; o.material = arr ? novo : novo[0];
    return 1;
  }
  function restaurar(o) { const og = ORIG.get(o); if (!og) return; const atual = o.material, nosso = Array.isArray(atual) ? atual.some((x) => x && x.userData && x.userData.shaderSimples) : atual && atual.userData && atual.userData.shaderSimples; if (nosso) o.material = og; ORIG.delete(o); delete o.userData._modoShader; }

  function varrer(eng, S, md) {
    const t0 = performance.now(), T = eng.THREE; let n = 0, tot = 0;
    const raiz = eng.scene; if (!raiz) return;
    raiz.traverse((o) => {
      if (!(o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) || o.isPoints || o.isLine) return;
      tot++;
      if (md === 'completo') { restaurar(o); return; }
      n += trocarMalha(T, S, o, md);
    });
    estat.trocados += n; estat.materiais = S.cache.size; estat.ms = performance.now() - t0; estat.modo = md; estat.malhas = tot;
  }
  function aplicarSombra(eng, S, md) {
    const R = eng.renderer; if (!R || !R.shadowMap) return;
    if (md === 'minimo') { if (S.sombraAntes == null) S.sombraAntes = R.shadowMap.enabled; if (R.shadowMap.enabled) { R.shadowMap.enabled = false; } }
    else if (S.sombraAntes != null) { R.shadowMap.enabled = S.sombraAntes; S.sombraAntes = null; R.shadowMap.needsUpdate = true; }
  }

  function preQuadro(eng) {
    const S = estado(eng), md = modo();
    const mudou = md !== S.modo;
    if (md === 'completo' && !mudou) return;
    S.quadro++;
    const nf = eng._group ? eng._group.children.length : 0;
    if (mudou || nf !== S.nFilhos || S.quadro % 20 === 0) {
      S.nFilhos = nf;
      if (mudou) { aplicarSombra(eng, S, md); estat.trocados = 0; }
      varrer(eng, S, md); S.modo = md;
      if (md === 'completo') { S.cache.forEach((m) => { try { m.dispose(); } catch (e) { /* ignora */ } }); S.cache.clear(); estat.materiais = 0; }
    }
  }

  const p0 = E3.prototype._presentFrame;
  if (typeof p0 === 'function') {
    E3.prototype._presentFrame = function () {
      if (window.THREE && window.THREE.Material && !THREE.Material.prototype._userDataSeguro) copiaSegura();
      try { preQuadro(this); } catch (e) { if (!estat._err) { estat._err = true; console.warn('[293ª] shaders', e); } }
      return p0.apply(this, arguments);
    };
  }
  window.ShadersCenario = { estat, modo, ativo: () => modo() !== 'completo' };
})();
