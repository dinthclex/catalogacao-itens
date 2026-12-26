/* =====================================================================================================================
 * js/objetos/materiais.js — [284ª rodada, 24/10/2026] MATERIAL DO OBJETO × MATERIAL PADRÃO; CONCRETO e CONCRETO LAVADO cobrindo o objeto.
 *
 * Pedidos: "Todo objeto deve ter o material padrão e o material do objeto", "a textura do pilar deve ser opcional/selecionável" e "Pilar, Viga,
 * Piso e Teto devem ter as texturas concreto e concreto lavado (o da borda da 'Placa Cesteiro') cobrindo todo o objeto".
 *   • obj.material284 = '' (Material do objeto — o do modelo, como sempre) | 'padrao' (Material padrão: liso, só a cor, sem textura) |
 *     'concreto' (concreto aparente liso) | 'lavado' (concreto lavado — o mesmo ladrilho de 1 m da borda da placa cesteiro,
 *     PisosReferencia.concretoLado). Campo "Material" na seção 🧪 Material 3D da janela de qualquer objeto.
 *   • Concreto e concreto lavado são aplicados por PROJEÇÃO TRIPLANAR (posição e normal do mundo, em metros): cobrem todas as faces
 *     de qualquer peça, sem depender das UVs de cada malha, e as juntas/grãos continuam de uma face para a outra.
 *   • Piso e Teto: os desenhos "Concreto aparente" e "Concreto lavado" também na lista de desenhos (em cima, embaixo e nas laterais).
 * O passe roda depois do material de cada objeto (Engine3D._applyObjMaterialOverride), então vale para qualquer tipo. Vidro (transparente) é
 * preservado. JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const OPCOES = [['', 'Material do objeto (o do modelo)'], ['cor', '🎨 Cor do Preenchimento (vale mesmo com texturas ligadas)'], ['padrao', 'Material padrão (liso, só a cor)'], ['concreto', 'Concreto aparente (cobre o objeto)'], ['lavado', 'Concreto lavado (o da borda da placa cesteiro)']];
  let _texLiso = null;
  function rnd(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }
  /** concreto aparente liso: ladrilho de 1 m (canvas), contínuo nas emendas (bordas suavizadas como o concretoLado) */
  function texConcretoLiso(T) {
    if (_texLiso) return _texLiso;
    const N = 512, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d'), r = rnd(2841);
    g.fillStyle = '#b9bab6'; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 9000; i++) { const v = (r() * 50 - 25) | 0; g.fillStyle = 'rgba(' + (130 + v) + ',' + (131 + v) + ',' + (127 + v) + ',0.18)'; g.fillRect(r() * N, r() * N, 1 + r() * 2.5, 1 + r() * 2.5); }
    for (let i = 0; i < 26; i++) { const x = r() * N, y = r() * N, rr = 20 + r() * 90, gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(90,92,88,0.10)'); gr.addColorStop(1, 'rgba(90,92,88,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
    for (let i = 0; i < 160; i++) { g.fillStyle = 'rgba(60,60,58,0.35)'; g.beginPath(); g.arc(r() * N, r() * N, 0.6 + r() * 1.4, 0, Math.PI * 2); g.fill(); }   /* bolhas (poros) */
    /* emenda contínua: cópia deslocada de meio ladrilho por cima, com máscara opaca nas bordas */
    const c2 = document.createElement('canvas'); c2.width = c2.height = N; const g2 = c2.getContext('2d');
    [[-N / 2, -N / 2], [N / 2, -N / 2], [-N / 2, N / 2], [N / 2, N / 2]].forEach(([x, y]) => g2.drawImage(cv, x, y));
    const id = g2.getImageData(0, 0, N, N), d = id.data; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const e = Math.min(Math.min(x, N - 1 - x), Math.min(y, N - 1 - y)) / (N / 2), a = 1 - Math.min(1, e / 0.42); d[(y * N + x) * 4 + 3] = Math.round(a * a * (3 - 2 * a) * 255); }
    g2.putImageData(id, 0, 0); g.drawImage(c2, 0, 0);
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; _texLiso = t; return t;
  }
  function texDe(T, tipo) {
    if (tipo === 'lavado') { const PR = window.PisosReferencia; if (PR && PR.concretoLado) try { return PR.concretoLado(T); } catch (e) { /* cai no liso */ } }
    return texConcretoLiso(T);
  }
  /** Material triplanar (Lambert) com a textura em metros (1 ladrilho = TL m), pela posição no mundo. */
  function triplanar(T, tex, cor, TL) {
    const m = new T.MeshLambertMaterial({ color: cor != null ? cor : 0xffffff });
    m.onBeforeCompile = (sh) => {
      sh.uniforms.tTri284 = { value: tex }; sh.uniforms.kTri284 = { value: 1 / (TL || 1) };
      sh.vertexShader = 'varying vec3 vPo284; varying vec3 vNo284;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vPo284 = (modelMatrix * vec4(transformed, 1.0)).xyz; vNo284 = normalize(mat3(modelMatrix) * objectNormal);');
      sh.fragmentShader = 'uniform sampler2D tTri284; uniform float kTri284; varying vec3 vPo284; varying vec3 vNo284;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n'
        + '  { vec3 b = pow(abs(normalize(vNo284)), vec3(4.0)); b /= max(1e-4, b.x + b.y + b.z); vec3 p = vPo284 * kTri284;\n'
        + '    vec3 cx = texture2D(tTri284, p.zy).rgb, cy = texture2D(tTri284, p.xz).rgb, cz = texture2D(tTri284, p.xy).rgb;\n'
        + '    diffuseColor.rgb *= cx * b.x + cy * b.y + cz * b.z; }');
    };
    m.customProgramCacheKey = () => 'tri284';
    m.userData.mat284 = true; return m;
  }
  /** Aplica obj.material284 nas malhas novas do objeto (depois do material próprio dele). */
  function aplicar(engine, obj, nodes) {
    const tipo = obj && obj.material284; if (!tipo || !engine || !engine.THREE) return;
    const T = engine.THREE, temCor = typeof obj.cor === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(obj.cor);
    const cache = new Map();
    const novo = (velho) => {
      const chave = (velho && velho.color ? velho.color.getHexString() : 'x') + (velho && velho.side) + (velho && velho.vertexColors ? 'v' : '') + (velho && velho.transparent ? 'o' + velho.opacity : '');
      if (cache.has(chave)) return cache.get(chave);
      let m;
      /* [286ª] textura do editor (js/editor-texturas.js): 'tex:<id>' — material triplanar próprio (cor da textura, vidro, rugosidade); [287ª] + o objeto (aplicação "na medida do objeto") */
      if (String(tipo).indexOf('tex:') === 0) { const ET = window.EditorTexturas286, mt = ET && ET.material(T, String(tipo).slice(4), engine.mapData, obj); if (mt) { cache.set(chave, mt); return mt; } }
      if (tipo === 'padrao' || tipo === 'cor') { m = new T.MeshLambertMaterial({ color: temCor ? new T.Color(obj.cor) : (velho && velho.color ? velho.color.clone() : new T.Color(0xb0b4b8)) }); if (velho && velho.map && !temCor) m.color.multiplyScalar(0.92); }
      else m = triplanar(T, texDe(T, tipo), temCor ? new T.Color(obj.cor) : 0xffffff, 1);
      if (velho) { if (velho.transparent && velho.opacity < 1) { m.transparent = true; m.opacity = velho.opacity; m.depthWrite = velho.depthWrite; }   /* [286ª] opacidade do objeto preservada */
        m.side = velho.side; m.vertexColors = !!velho.vertexColors && tipo === 'padrao';   /* [364ª D] 'cor': a cor do Preenchimento manda (sem as cores por vértice) */ if (velho.polygonOffset) { m.polygonOffset = true; m.polygonOffsetFactor = velho.polygonOffsetFactor; m.polygonOffsetUnits = velho.polygonOffsetUnits; } }
      m.userData.mat284 = tipo; cache.set(chave, m); return m;
    };
    (nodes || []).forEach((n) => n && n.traverse && n.traverse((x) => {
      if (!x.isMesh || !x.material || x.userData.semPick || (x.userData && (x.userData.vpMarca || x.userData.rp284Marca))) return;
      const troca = (mm) => { if (!mm || mm.isMeshBasicMaterial || mm.isShaderMaterial || (mm.transparent && mm.opacity < 0.95)) return mm; return novo(mm); };
      x.material = Array.isArray(x.material) ? x.material.map(troca) : troca(x.material);
    }));
  }
  /* [364ª, lote D] Pedido: "Ao mudar a cor [Preenchimento], a cor definida é que deve ser aplicada (quando as texturas estão desabilitadas nas
     'configurações 3D'). [...] Se ficar na opção 'Material do objeto' e se mudar a cor padrão (estando as texturas ativadas [...]), então, a
     cor de preenchimento deve ser aplicada sobre o material. Certifique-se de que não é processado duas vezes e sim em uma passada".
     ANTES: com as texturas desligadas, js/sem-texturas.js trocava a imagem pela COR MÉDIA dela × a cor da peça — as peças com textura
     (madeira, tecido…) ficavam com a cor da textura, não a escolhida; com as texturas ligadas, a cor só pintava as peças sem textura.
     AGORA, numa passada só, logo depois do material do objeto (quando ele tem cor própria no Preenchimento e Material = "do objeto"):
       • texturas LIGADAS: cada peça com textura recebe a cor por cima (a textura × a cor: tinge, mantendo veios e tramas);
       • texturas DESLIGADAS: a peça com textura fica com a cor escolhida, lisa — o clone já sai pronto e marcado (_semTex), e o passe das
         texturas desligadas pula esse material (não processa duas vezes).
     Vidro/transparentes, luzes (emissivos) e materiais de shader próprio ficam como estão. Os clones são guardados por material + cor + modo. */
  const CLONES = new WeakMap();
  function corPropria(obj) {
    if (!(obj && typeof obj.cor === 'string' && /^#[0-9a-fA-F]{6}/.test(obj.cor))) return false;
    let f = null; try { f = window.CorMaterial335 && CorMaterial335.corFabrica(obj); } catch (e) { f = null; }
    return !(f && obj.cor.slice(0, 7).toLowerCase() === f);
  }
  function tingir(engine, obj, nodes) {
    if (!engine || !engine.THREE || !obj || obj.material284 || obj.texturaUrl || !corPropria(obj)) return 0;
    const T = engine.THREE, cf = engine._config || {}, semTex = !!cf.semTexturas3D, cor = obj.cor.slice(0, 7).toLowerCase(), texto = semTex && !!cf.semTexturasTexto378 && !!window.SemTexturas, k = cor + (semTex ? texto ? '|S' : '|s' : '|t'); let n = 0;   /* [378ª] com "Manter as que têm texto ou desenho", o letreiro pintado de uma cor também fica com as letras */
    const troca = (m) => {
      if (!m || !m.map || !m.color || m.isShaderMaterial || m.isMeshBasicMaterial || (m.transparent && m.opacity < 0.95) || (m.userData && (m.userData.manterTextura || m.userData.odLampada || m.userData.mat284))) return m;
      let L = CLONES.get(m); if (!L) { L = new Map(); CLONES.set(m, L); }
      let c = L.get(k);
      if (!c) {
        c = m.clone(); c.color = new T.Color(cor); c.userData = Object.assign({}, m.userData || {}, { tinta364: cor });
        if (semTex) { if (!(texto && SemTexturas.conteudo(m.map))) c.map = null; c.normalMap = null; c.roughnessMap = null; c.bumpMap = null; c.aoMap = null; c._semTex = true; }
        c.needsUpdate = true; L.set(k, c); CLONES.set(c, L);
      }
      n++; return c;
    };
    (nodes || []).forEach((nd) => nd && nd.traverse && nd.traverse((x) => {
      if (!x.isMesh || !x.material || (x.userData && (x.userData.vpMarca || x.userData.rp284Marca || x.userData.chaoMundo))) return;
      x.material = Array.isArray(x.material) ? x.material.map(troca) : troca(x.material);
    }));
    return n;
  }
  function instalar() {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype._applyObjMaterialOverride) return false; if (E.prototype._applyObjMaterialOverride._m284) return true;
    const a0 = E.prototype._applyObjMaterialOverride;
    E.prototype._applyObjMaterialOverride = function (obj, childrenBefore) {
      const r = a0.apply(this, arguments);
      try { if (obj && obj.material284 && this._group) aplicar(this, obj, this._group.children.slice(childrenBefore)); else if (obj && this._group) tingir(this, obj, this._group.children.slice(childrenBefore)); } catch (e) { console.warn('[284ª] material do objeto', e); }
      return r;
    };
    E.prototype._applyObjMaterialOverride._m284 = true;
    /* piso / teto: desenhos "Concreto lavado" na lista (o "Concreto aparente" já existe) — em cima, embaixo e nas laterais */
    const PC = window.PisoCustom;
    if (PC && PC.PADROES && !PC._m284) {
      PC._m284 = true; PC.PADROES.concretoLavado = 'Concreto lavado (o da borda da placa cesteiro)';
      const k0 = PC.kindDe, m0 = PC.materialPadrao;
      PC.kindDe = function (pad, obj) { return pad === 'concretoLavado' ? 'concretoLavado' : k0.apply(this, arguments); };
      PC.materialPadrao = function (engine, obj, T, corPadrao, wireframe) {
        if (!wireframe && this.padraoDe(obj) === 'concretoLavado') { const t = texDe(T, 'lavado').clone(); t.needsUpdate = true; t.repeat.set(1, 1); return new T.MeshLambertMaterial({ map: t, color: 0xffffff }); }
        return m0.apply(this, arguments);
      };
    }
    return true;
  }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 250); setTimeout(() => clearInterval(t), 20000); }
  /* [286ª] "O pilar não está pegando o material 'Concreto lavado'. Às vezes aparece e, às vezes, não." CAUSA RAIZ: o concreto (e o carpete, o
     piso com forma, etc.) é desenhado por um trecho de shader injetado em `onBeforeCompile`; o three.js (r160) NÃO copia `onBeforeCompile`
     nem `customProgramCacheKey` em `material.clone()`/`copy()`. Vários passes clonam o material da peça depois de montada — opacidade e
     destaque (Engine3D._applyGrupoOpacidadeDestaque), tinta de cor própria (ObjDet), texturas desligadas, raio-X, óculos espião —, e o clone
     voltava a ser um Lambert branco liso: dependendo de qual passe rodava naquele objeto (e das opções do cartão de desempenho), o concreto
     sumia. Agora a cópia de qualquer material leva junto a injeção de shader do original. */
  (function copiarInjecao() {
    const T = window.THREE, MP = T && T.Material && T.Material.prototype; if (!MP || MP.copy._inj286) return;
    const c0 = MP.copy;
    MP.copy = function (src) {
      const r = c0.apply(this, arguments);
      try {
        if (src && Object.prototype.hasOwnProperty.call(src, 'onBeforeCompile') && !(src.userData && src.userData.semCopiarShader)) {
          this.onBeforeCompile = src.onBeforeCompile;
          if (Object.prototype.hasOwnProperty.call(src, 'customProgramCacheKey')) this.customProgramCacheKey = src.customProgramCacheKey;
        }
      } catch (e) { /* ignora */ }
      return r;
    };
    MP.copy._inj286 = true;
  })();
  /** campo da janela de propriedades (seção 🧪 Material 3D) */
  function campoHtml(obj) {
    const v = (obj && obj.material284) || '';
    return '<label style="display:flex; align-items:center; gap:8px; margin-top:6px; font-size:12.5px" title="Material do objeto: o do modelo (texturas, cores das peças). Material padrão: liso, só a cor (sem texturas). Concreto / concreto lavado: cobrem o objeto inteiro (todas as faces, projeção em metros).">'
      + '<span style="flex:0 0 90px">Material</span><select id="obj-mat284" style="flex:1">' + OPCOES.map(([k, r]) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>';
  }
  window.Materiais284 = { OPCOES, aplicar, tingir, corPropria, triplanar, texConcretoLiso, texDe, campoHtml };
})();
