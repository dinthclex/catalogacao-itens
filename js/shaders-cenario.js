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
 *   • MeshStandard / MeshBasic [375ª]: o mesmo, com MeshStandardMaterial (luz física) ou MeshBasicMaterial (cor pura, sem luz: o mais barato).
 *   • Mínimos: MeshMatcapMaterial (sem luzes: o sombreado vem da direção da face numa textura "matcap" gerada aqui) e o mapa de sombras
 *     desligado — o nº de luzes acesas deixa de mudar os programas. É o mais leve possível sem deixar de ver formas.
 * Ficam como estão: ShaderMaterial/RawShaderMaterial (céu, água, partículas, espelhos), linhas, pontos e sprites, e o que já é Basic.
 * Troca reversível: o material original fica em userData e volta ao escolher "Completos". O que muda o material DEPOIS da troca (um LED que
 * acende pintando o material, o brilho de destaque) não aparece até a próxima varredura (refeita a cada 20 quadros e quando a cena muda).
 * Configurações 3D › Desempenho › 🎨 Shaders e oclusão. Cartão "🚀 Prioridade FPS": Simples.
 * JavaScript global puro; funciona em file:///.
 * [375ª E] O que muda sozinho (página da Bíblia, filme, tela, LED) agora é acompanhado a cada quadro — ver acompanhar()/conferir().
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
  /* [375ª C] "Certifique-se de que, nas 'configurações 3D', há um campo com as opções MeshStandardMaterial, MeshLambertMaterial ou MeshBasicMaterial." */
  const modo = () => { const m = cfg().shadersCenario; return m === 'simples' || m === 'minimo' || m === 'standard' || m === 'basic' ? m : 'completo'; };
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
    const me = em && emI > 0.05 && m.emissiveMap ? m.emissiveMap : null;   /* [378ª] letreiro, visor e tela acesos: quem brilha é o desenho */
    const k = md + '|' + cor + '|' + (em && emI > 0.05 ? em : 0) + (me ? ':' + me.uuid : '') + '|' + (map ? map.uuid : '') + '|' + (tr ? 1 : 0) + '|' + op + '|' + (m.side || 0) + '|' + (m.vertexColors ? 1 : 0) + '|' + (m.alphaTest > 0 ? 1 : 0) + '|' + (m.depthWrite === false ? 0 : 1) + '|' + (m.wireframe ? 1 : 0) + (md === 'standard' ? '|' + Math.round((m.roughness == null ? 0.8 : m.roughness) * 10) + '|' + Math.round(Math.min(0.5, m.metalness || 0) * 10) : '');
    let r = S.cache.get(k); if (r) return r;
    const base = { color: cor, map, transparent: tr, opacity: op, side: m.side || 0, vertexColors: !!m.vertexColors, alphaTest: m.alphaTest || 0, depthWrite: m.depthWrite !== false, wireframe: !!m.wireframe };
    if (md === 'standard') { r = new T.MeshStandardMaterial(Object.assign(base, { roughness: m.roughness == null ? 0.8 : m.roughness, metalness: Math.min(0.5, m.metalness || 0) }, em && emI > 0.05 ? { emissive: em, emissiveIntensity: Math.min(2, emI), emissiveMap: me } : {})); }
    else if (md === 'basic') { r = new T.MeshBasicMaterial(Object.assign(base, em && emI > 0.3 && !cor ? { color: em } : {})); }
    else if (md === 'simples') { r = new T.MeshLambertMaterial(Object.assign(base, em && emI > 0.05 ? { emissive: em, emissiveIntensity: Math.min(2, emI), emissiveMap: me } : {})); }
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
    const novo = lista.map((m) => (pular(m) || (md === 'standard' && m.isMeshStandardMaterial && !m.isMeshPhysicalMaterial) ? m : substituto(T, S, m, md)));
    ud._matOriginal = base; ud._modoShader = md; o.material = arr ? novo : novo[0];
    acompanhar(S, o, lista, novo, arr);
    return 1;
  }
  /* [375ª E] "o 'E', embora esteja fazendo a animação de virada de página, não está imprimindo as páginas corretas […] Tenho que sair do 'Ver
     em 3D' e entrar novamente para que as páginas apareçam corretamente." — CAUSA (medida): com o material do cenário em Lambert, Basic, Matcap
     ou Standard (é o que o Modo leve, o perfil Compatibilidade e o cartão "Prioridade FPS" usam), a malha passa a usar um material SUBSTITUTO,
     compartilhado e com a textura do momento da troca. A Bíblia virava a folha e punha a página nova no material ORIGINAL, que ninguém mais
     desenhava. O mesmo valia para tudo o que muda sozinho: filme do cinematógrafo, telas, LEDs. Agora cada material original fica vigiado
     (300 por quadro, em rodízio); o que mudar ganha um substituto só dele, que segue o original a cada quadro. Os que nunca mudam (quase
     todos) continuam compartilhados, sem custo de desenho. */
  function acompanhar(S, o, lista, novo, arr) {
    const F = S.fontes || (S.fontes = new Map());
    lista.forEach((m, i) => { const r = novo[i]; if (!m || r === m) return; let f = F.get(m); if (!f) { f = { m, r, usos: [], vivo: null }; foto(f); F.set(m, f); S.fila = null; } if (f.usos.length < 400) f.usos.push([o, arr ? i : -1]); if (f.vivo) por(o, arr ? i : -1, f.vivo); });
  }
  const por = (o, i, r) => { if (i < 0) o.material = r; else if (Array.isArray(o.material)) { if (o.material[i] !== r) { o.material = o.material.slice(); o.material[i] = r; } } };
  const foto = (f) => { const m = f.m; f.map = m.map || null; f.cor = m.color ? m.color.getHex() : 0xffffff; f.em = m.emissive ? m.emissive.getHex() : 0; f.emI = m.emissiveIntensity == null ? 1 : m.emissiveIntensity; f.op = m.opacity == null ? 1 : m.opacity; f.tr = !!m.transparent; };
  const mudou = (f) => { const m = f.m; return (m.map || null) !== f.map || (m.color && m.color.getHex() !== f.cor) || (m.emissive && (m.emissive.getHex() !== f.em || (m.emissiveIntensity !== f.emI && f.em !== 0))) || (m.opacity != null && m.opacity !== f.op) || !!m.transparent !== f.tr; };
  function seguir(f) {
    const r = f.vivo, m = f.m, tinha = !!r.map; foto(f); r.map = f.map; r.opacity = f.op; if (r.transparent !== f.tr) { r.transparent = f.tr; r.needsUpdate = true; } if (tinha !== !!r.map) r.needsUpdate = true;
    const aceso = f.em && f.emI > 0.3; if (r.emissive) { r.color.setHex(f.cor); r.emissive.setHex(f.em); r.emissiveIntensity = Math.min(2, f.emI); } else r.color.setHex(aceso && (r.isMeshMatcapMaterial || !f.cor) ? f.em : f.cor);
    if (m.side !== r.side) { r.side = m.side; r.needsUpdate = true; }
  }
  function conferir(S) {
    const F = S.fontes; if (!F || !F.size) return; const fila = S.fila || (S.fila = Array.from(F.values())); S.iFila = S.iFila || 0;
    if (S.vivos) S.vivos.forEach((f) => { if (mudou(f)) seguir(f); });
    for (let n = Math.min(300, fila.length); n > 0; n--) {
      if (S.iFila >= fila.length) S.iFila = 0; const f = fila[S.iFila++]; if (f.vivo || !mudou(f)) continue;
      const c = f.r.clone(); c.userData = { shaderSimples: true, vivo375: true, odCompartilhado: true }; f.vivo = c; (S.vivos || (S.vivos = new Set())).add(f); seguir(f);
      f.usos.forEach(([o, i]) => { if (ORIG.has(o)) por(o, i, c); }); estat.vivos = S.vivos.size;
    }
  }
  /** "Materiais simples" do Modo leve (js/sem-texturas.js) faz um clone Lambert por material: o par (original → clone) é vigiado aqui também. */
  function vigiar(eng, o, m, r) {
    if (!eng || !m || !r || m === r) return; const S = estado(eng), P = S.pares || (S.pares = new Map()); let f = P.get(m);
    if (!f || f.vivo !== r) { f = { m, r, usos: [], vivo: r, mexe: false }; foto(f); P.set(m, f); S.filaP = null; } if (o && f.usos.length < 400) f.usos.push(o);
  }
  function conferirPares(S) {
    const P = S.pares; if (!P || !P.size) return; const fila = S.filaP || (S.filaP = Array.from(P.values())); S.iP = S.iP || 0; S.nP = (S.nP || 0) + 1;
    if (S.mexem) S.mexem.forEach((f) => { if (mudou(f)) seguir(f); });
    for (let n = Math.min(300, fila.length); n > 0; n--) { if (S.iP >= fila.length) S.iP = 0; const f = fila[S.iP++]; if (f.mexe || !mudou(f)) continue; f.mexe = true; (S.mexem || (S.mexem = new Set())).add(f); seguir(f); }
    if (S.nP % 600 === 0) { const cena = (n) => { while (n.parent) n = n.parent; return n.type === 'Scene'; }; P.forEach((f, m) => { f.usos = f.usos.filter(cena); if (!f.usos.length) { P.delete(m); if (S.mexem) S.mexem.delete(f); } }); S.filaP = null; }
  }
  function esquecer(S, tudo) {
    if (S.vivos && tudo) { S.vivos.forEach((f) => { try { f.vivo.dispose(); } catch (e) { /* ignora */ } }); S.vivos.clear(); }
    if (!S.fontes) return; if (tudo) { S.fontes.clear(); S.fila = null; estat.vivos = 0; return; }
    /* de tempos em tempos: solta as malhas que saíram da cena (senão a lista seguraria objetos já refeitos) */
    const naCena = (n) => { while (n.parent) n = n.parent; return n.type === 'Scene'; };
    S.fontes.forEach((f, m) => { f.usos = f.usos.filter((u) => naCena(u[0])); if (!f.usos.length) { S.fontes.delete(m); if (f.vivo) { S.vivos.delete(f); try { f.vivo.dispose(); } catch (e) { /* ignora */ } } } }); S.fila = null; estat.vivos = S.vivos ? S.vivos.size : 0;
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
    if (md === 'minimo' || md === 'basic') { if (S.sombraAntes == null) S.sombraAntes = R.shadowMap.enabled; if (R.shadowMap.enabled) { R.shadowMap.enabled = false; } }
    else if (S.sombraAntes != null) { R.shadowMap.enabled = S.sombraAntes; S.sombraAntes = null; R.shadowMap.needsUpdate = true; }
  }

  function preQuadro(eng) {
    const S = estado(eng), md = modo();
    conferirPares(S);
    const trocou = md !== S.modo;
    if (md === 'completo' && !trocou) return;
    S.quadro++;
    const nf = eng._group ? eng._group.children.length : 0;
    if (trocou || nf !== S.nFilhos || S.quadro % 20 === 0) {
      if (trocou) esquecer(S, true); else if (nf < S.nFilhos || S.quadro % 600 === 0) esquecer(S, false);
      S.nFilhos = nf;
      if (trocou) { aplicarSombra(eng, S, md); estat.trocados = 0; }
      varrer(eng, S, md); S.modo = md;
      if (md === 'completo') { S.cache.forEach((m) => { try { m.dispose(); } catch (e) { /* ignora */ } }); S.cache.clear(); estat.materiais = 0; }
    }
    if (md !== 'completo') conferir(S);
  }

  const p0 = E3.prototype._presentFrame;
  if (typeof p0 === 'function') {
    E3.prototype._presentFrame = function () {
      if (window.THREE && window.THREE.Material && !THREE.Material.prototype._userDataSeguro) copiaSegura();
      try { preQuadro(this); } catch (e) { if (!estat._err) { estat._err = true; console.warn('[293ª] shaders', e); } }
      return p0.apply(this, arguments);
    };
  }
  window.ShadersCenario = { estat, modo, vigiar, ativo: () => modo() !== 'completo' };
})();
