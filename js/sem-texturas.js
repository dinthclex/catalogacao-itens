/* =====================================================================================================================
 * js/sem-texturas.js — [227ª] OPÇÃO "TEXTURAS DOS OBJETOS: DESLIGADAS" (Configurações 3D › Desempenho 3D) — window.SemTexturas.
 *
 * Pergunta do usuário: "entre textura e apenas uma cor, fica mais rápida a apenas a cor ou não? Se sim, coloque uma opção para desabilitar
 * todas as texturas, então, os objetos usam apenas uma cor simples."
 * Resposta curta: costuma ser um pouco mais rápido — cada pixel deixa de ler a textura (e os mipmaps), e a memória de vídeo usada cai; o
 * ganho é maior em placas de vídeo integradas/fracas. O número de draw calls NÃO muda (isso pesa mais que a textura na maioria das cenas).
 * Como funciona: depois de montar a cena (setScene) e a cada objeto reconstruído, cada material com `map` passa a usar só a COR MÉDIA da
 * textura (calculada uma vez por textura, numa miniatura de 8×8) multiplicada pela cor do material; os mapas de relevo/rugosidade também
 * saem. Ao religar a opção, a cena é remontada com as texturas normais. Chão do mundo e céu ficam como estão.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const medias = new Map();   // texture.uuid -> [r, g, b] (0..1, sRGB)
  function corMedia(tex) {
    if (!tex) return null;
    if (medias.has(tex.uuid)) return medias.get(tex.uuid);
    let r = [0.7, 0.7, 0.7];
    try {
      const img = tex.image;
      if (img && (img.width || img.videoWidth)) {
        const c = document.createElement('canvas'); c.width = 8; c.height = 8;
        const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, 8, 8);
        const d = g.getImageData(0, 0, 8, 8).data; let R = 0, G = 0, B = 0, n = 0;
        for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 8) continue; R += d[i]; G += d[i + 1]; B += d[i + 2]; n++; }
        if (n) r = [R / n / 255, G / n / 255, B / n / 255];
      }
    } catch (e) { /* imagem de outra origem: cor neutra */ }
    medias.set(tex.uuid, r);
    return r;
  }
  /* [378ª] "O objetivo é usar todos os itens do catálogo de objetos para testá-los e verificar se estão funcionando." — com as texturas desligadas o
     relógio ficava sem números, a placa sem texto e o rótulo transparente virava um retângulo cheio. A opção "Manter as que têm texto ou desenho"
     (semTexturasTexto378) separa o CONTEÚDO do ACABAMENTO. Regra tirada das texturas dos 3.244 cartões da Galeria (2.286 texturas diferentes):
     • a imagem que se repete na peça é acabamento (madeira, tijolo, tecido…);
     • a que cobre a peça uma vez só é conteúdo quando ainda se veem claro e escuro depois de reduzida a 16 × 16 pontos;
     • a que tem furos (rótulo sem fundo, folha, tela de alambrado) é o próprio desenho: sem ela a peça vira uma chapa. */
  const LIM = { desvio: 9, faixa: 90, desvioForte: 30, faixaForte: 60, furo: 5 };
  const medidas378 = new WeakMap(); let cvC = null;
  function medir378(im) {
    let r = medidas378.get(im); if (r) return r; r = { sd: 0, fx: 0, furo: 0, duro: true };
    try {
      if (!cvC) { cvC = document.createElement('canvas'); cvC.width = cvC.height = 16; }
      const g = cvC.getContext('2d', { willReadFrequently: true }); let src = im;
      if (im.data && im.width) { src = document.createElement('canvas'); src.width = im.width; src.height = im.height; const a = new Uint8ClampedArray(im.width * im.height * 4), ch = im.data.length / (im.width * im.height); for (let i = 0; i < im.width * im.height; i++) for (let k = 0; k < 4; k++) a[i * 4 + k] = k < ch ? im.data[i * ch + k] : (k === 3 ? 255 : im.data[i * ch]); src.getContext('2d').putImageData(new ImageData(a, im.width, im.height), 0, 0); }
      const ler = (liso) => { g.clearRect(0, 0, 16, 16); g.imageSmoothingEnabled = liso; g.drawImage(src, 0, 0, 16, 16); return g.getImageData(0, 0, 16, 16).data; };
      let d = ler(true), n = 0, vazio = 0, mn = 1e9, mx = -1; const s1 = [0, 0, 0], s2 = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) { if (d[i + 3] < 8) { vazio++; continue; } n++; for (let c = 0; c < 3; c++) { s1[c] += d[i + c]; s2[c] += d[i + c] * d[i + c]; } const l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; if (l < mn) mn = l; if (l > mx) mx = l; }
      if (n) { let v = 0; for (let c = 0; c < 3; c++) v += Math.max(0, s2[c] / n - (s1[c] / n) ** 2); r.sd = Math.sqrt(v / 3); r.fx = mx - mn; }
      /* furo com borda seca (letra, folha, tela) ou esfumado (sombra, brilho)? o esfumado não pode ser recortado */
      d = ler(false); let cheio = 0, meio = 0, nada = 0; for (let i = 3; i < d.length; i += 4) { if (d[i] < 16) nada++; else if (d[i] > 200) cheio++; else meio++; }
      r.furo = Math.max(vazio, nada) / 2.56; r.duro = meio <= Math.max(cheio, 6); r.lido = n > 0 || nada > 0;
    } catch (e) { r.erro = true; }
    medidas378.set(im, r); return r;
  }
  /** a textura é conteúdo (texto, desenho, recorte)? → medida, ou null */
  function conteudo(tex) {
    if (!tex) return null; if (tex.isVideoTexture) return { video: true }; const im = tex.image || (tex.source && tex.source.data); if (!im || !(im.width || im.naturalWidth || im.videoWidth)) return { espera: true };   /* imagem de arquivo ainda chegando: é foto ou gravura */
    const r = medir378(im); if (r.erro) return null; const uma = tex.repeat ? Math.abs(Math.abs(tex.repeat.x) - 1) < 0.02 && Math.abs(Math.abs(tex.repeat.y) - 1) < 0.02 : true;
    if (r.furo >= LIM.furo) return r; return uma && (r.sd >= LIM.desvio && r.fx >= LIM.faixa || r.sd >= LIM.desvioForte && r.fx >= LIM.faixaForte) ? r : null;
  }
  const manterTexto = (cf) => !!(cf && cf.semTexturasTexto378);
  function aplicarMaterial(T, m, texto) {
    if (!m || m._semTex || m.userData && m.userData.manterTextura) return;
    if (!m.map && !m.normalMap && !m.roughnessMap && !m.bumpMap) return;
    m._semTex = true;
    if (m.map && !(texto && conteudo(m.map))) {
      const cm = corMedia(m.map);
      if (cm && m.color) { const c = new T.Color().setRGB(cm[0], cm[1], cm[2], T.SRGBColorSpace || undefined); m.color.multiply(c); }
      m.map = null;
    }
    if (m.emissiveMap) { const ce = corMedia(m.emissiveMap); if (ce && m.emissive) m.emissive.multiply(new T.Color().setRGB(ce[0], ce[1], ce[2], T.SRGBColorSpace || undefined)); m.emissiveMap = null; }   /* [378ª] letreiro/visor aceso: o brilho também fica com a cor média do desenho */
    m.normalMap = null; m.roughnessMap = null; m.bumpMap = null; m.aoMap = null;
    m.needsUpdate = true;
  }
  /* [353ª] "Materiais simples" (Modo leve): o PBR (MeshStandard/Physical: luz por pixel com rugosidade/metal) vira Lambert — bem mais barato
     por pixel em placa integrada / sem placa de vídeo; cor, transparência, emissão e lados ficam iguais. Um clone por material (cache). */
  function lambertDe(T, m) {
    if (m._lambert353) return m._lambert353;
    const c = new T.MeshLambertMaterial({ color: m.color ? m.color.clone() : 0xffffff, map: m.map || null, transparent: !!m.transparent, opacity: m.opacity, side: m.side, depthWrite: m.depthWrite, alphaTest: m.alphaTest || 0, vertexColors: !!m.vertexColors, emissive: m.emissive ? m.emissive.clone() : 0x000000, emissiveIntensity: m.emissiveIntensity != null ? m.emissiveIntensity : 1, emissiveMap: m.emissiveMap || null, polygonOffset: !!m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor || 0, polygonOffsetUnits: m.polygonOffsetUnits || 0 });
    c.userData = Object.assign({}, m.userData || {}, { lambert353: true }); c.name = m.name; m._lambert353 = c; c._lambert353 = c; return c;
  }
  /* [354ª] "No campo 'Texturas dos objetos' [...] Ao deixar 'Ligadas', deve ser possível definir uma lista de tipos de objetos que ficarão com as
     texturas 'Ligadas' ou todos." — texturasTipos354 (lista de tipos; vazia/ausente = todos): com as texturas ligadas e uma lista, os objetos de
     tipos FORA da lista ficam só com a cor média (paredes, pisos e estruturas sem tipo de objeto não mudam). Sem lista: nada a fazer aqui. */
  const listaTex = (cf) => (!cf.semTexturas3D && Array.isArray(cf.texturasTipos354) && cf.texturasTipos354.length ? new Set(cf.texturasTipos354) : null);
  const tipoDoNo = (c) => { const u = c && c.userData; if (!u) return null; if (u.odTipo) return u.odTipo; if (u.infraTipo) return u.infraTipo; const pk = u.pick; return pk && pk.type === 'object' && pk.ref ? pk.ref.tipo : null; };
  function aplicar(eng, raiz) {
    const cf = eng && eng._config; if (!cf || !eng.THREE || !(cf.semTexturas3D || cf.materiaisSimples353 || listaTex(cf))) return 0;
    const T = eng.THREE, simples = !!cf.materiaisSimples353, LT = listaTex(cf), texto = manterTexto(cf); let semTex = !!cf.semTexturas3D, n = 0;
    /* o material pode ser compartilhado (cache do ObjDet): clona uma vez por material para não estragar o cache de quem usa texturas */
    const troca = (m, o) => {
      if (!m) return m; let r = m;
      if (semTex && !(r.userData && r.userData.manterTextura) && /* [375ª E] conteúdo (página da Bíblia, filme) fica no material dele: o clone parava no que havia na hora */ (r.map || r.normalMap || r.roughnessMap || r.bumpMap) && !r._semTex) { let c = r._semTexClone; if (!c || c._semTexTexto !== texto) { c = r.clone(); r._semTexClone = c; c._semTexOrig = r; c._semTexTexto = texto; aplicarMaterial(T, c, texto); } r = c; n++; }
      if (simples && (r.isMeshStandardMaterial || r.isMeshPhysicalMaterial) && !(r.userData && (r.userData.manterPBR || r.userData.odLampada))) { const l = lambertDe(T, r); if (window.ShadersCenario && ShadersCenario.vigiar) ShadersCenario.vigiar(eng, o, r, l);   /* [375ª E] o que muda sozinho passa para o clone */ r = l; n++; }
      return r;
    };
    const visitar = (o) => {
      if (!o.isMesh || !o.material) return;
      if (o.userData && (o.userData.chaoMundo || o.userData.ceu)) return;
      o.material = Array.isArray(o.material) ? o.material.map((m) => troca(m, o)) : troca(o.material, o);
    };
    if (raiz) { raiz.traverse(visitar); return n; }
    /* [353ª] gargalo medido: a cada objeto refeito (a montagem em segundo plano refaz um por um) o app percorria a CENA INTEIRA de novo.
       Agora cada nó de topo é marcado e só os novos são percorridos. */
    const G = eng._group; if (!G) return 0; const assin = (semTex ? texto ? 'T' : 't' : '') + (simples ? 's' : '') + (LT ? 'L' + [...LT].sort().join(',') : '');
    for (let i = 0; i < G.children.length; i++) { const c = G.children[i]; if (c.userData && c.userData._semTex353 === assin) continue; if (LT) { const tp = tipoDoNo(c); semTex = !!tp && !LT.has(tp); } c.traverse(visitar); if (c.userData) c.userData._semTex353 = assin; }
    return n;
  }
  function instalar() {
    const E = window.Engine3D; if (!E || !E.prototype || E.prototype._semTex) return !!E;
    E.prototype._semTex = true;
    const s0 = E.prototype.setScene;
    E.prototype.setScene = function () { const r = s0.apply(this, arguments); try { aplicar(this); } catch (e) { console.warn('[SemTexturas]', e); } return r; };
    const r0 = E.prototype.rebuildObjectIncremental;
    E.prototype.rebuildObjectIncremental = function () { const r = r0.apply(this, arguments); try { if (this._config && (this._config.semTexturas3D || this._config.materiaisSimples353 || listaTex(this._config))) aplicar(this); } catch (e) { /* ignora */ } return r; };
    /* [252ª] objeto colocado depois de montada a cena (carros da perseguição, colocação no 3D) também fica só com a cor */
    const a0 = E.prototype.addObjectIncremental;
    if (a0) E.prototype.addObjectIncremental = function () { const r = a0.apply(this, arguments); try { if (this._config && (this._config.semTexturas3D || this._config.materiaisSimples353 || listaTex(this._config))) aplicar(this); } catch (e) { /* ignora */ } return r; };
    /* [378ª] "Sobre essas coisas que você está identificando nos testes, já use para aplicar correções no renderizador." — com as texturas desligadas, o
       piso elevado do CPD aparecia com o desenho das placas e segundos depois virava uma cor só. CAUSA: a troca era feita ao montar a cena e ao refazer
       ou colocar um objeto; o que é montado depois, em segundo plano (peças dos andares, carregamento por distância, setores e bairros), ficava com a
       textura, que ainda era enviada à placa de vídeo. Agora o que entrou na cena é conferido antes de ser desenhado (só os nós novos são percorridos). */
    const d0 = E.prototype.render;
    if (d0) E.prototype.render = function () {
      const cf = this._config, G = this._group;
      if (cf && G && (cf.semTexturas3D || cf.materiaisSimples353 || listaTex(cf))) { const n = G.children.length, u = G.children[n - 1]; if (n !== this._semTexN || u !== this._semTexU || G !== this._semTexG) { try { aplicar(this); } catch (e) { /* ignora */ } this._semTexN = n; this._semTexU = u; this._semTexG = G; } }
      return d0.apply(this, arguments);
    };
    return true;
  }
  if (!instalar()) document.addEventListener('DOMContentLoaded', instalar);
  /* [372ª] LIGAR/DESLIGAR AO VIVO. Medido na bancada: trocar "Texturas dos objetos" remontava a CENA INTEIRA — no IF-mapa com todas as
     camadas o navegador de teste ficou sem memória (a cena nova era montada com a antiga ainda na memória). As texturas saem/voltam trocando só o
     material de cada malha (o clone sem textura guarda o original), sem remontar nada. Devolve true quando deu para fazer assim. */
  function alternarAoVivo(eng, semTex) {
    const cf = eng && eng._config; if (!eng || !eng._group || !eng.THREE || !cf) return false;
    if (cf.materiaisSimples353 || listaTex(cf)) return false;   /* combinações com Lambert/lista de tipos: remonta como antes */
    if (semTex) { const G = eng._group; for (let i = 0; i < G.children.length; i++) { const u = G.children[i].userData; if (u) delete u._semTex353; } aplicar(eng); return true; }
    const volta = (m) => (m && m._semTexOrig) ? m._semTexOrig : m;
    eng._group.traverse((o) => { if (!o.isMesh || !o.material) return; o.material = Array.isArray(o.material) ? o.material.map(volta) : volta(o.material); if (o.parent === eng._group && o.userData) delete o.userData._semTex353; });
    eng._group.children.forEach((c) => { if (c.userData) delete c.userData._semTex353; });
    return true;
  }
  /* [378ª] a opção muda com o 3D aberto: monta a cena de novo com os materiais certos (o clone guarda com qual regra foi feito) */
  let ultTexto = null;
  function vigiarOpcao() { if (!window.MapConfig || !MapConfig.onChange) return; MapConfig.onChange((c) => { const v = manterTexto(c), a = ultTexto; ultTexto = v; if (a === null || a === v || !c.semTexturas3D) return; const V = window.View3D; if (V && V._engine && V._engine._group && V._rebuildScene) V._rebuildScene(); }); ultTexto = manterTexto(MapConfig._cache); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', vigiarOpcao); else vigiarOpcao();
  window.SemTexturas = { aplicar, corMedia, alternarAoVivo, conteudo, manterTexto };
})();
