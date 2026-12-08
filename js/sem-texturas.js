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
  function aplicarMaterial(T, m) {
    if (!m || m._semTex || m.userData && m.userData.manterTextura) return;
    if (!m.map && !m.normalMap && !m.roughnessMap && !m.bumpMap) return;
    m._semTex = true;
    if (m.map) {
      const cm = corMedia(m.map);
      if (cm && m.color) { const c = new T.Color().setRGB(cm[0], cm[1], cm[2], T.SRGBColorSpace || undefined); m.color.multiply(c); }
      m.map = null;
    }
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
    const T = eng.THREE, simples = !!cf.materiaisSimples353, LT = listaTex(cf); let semTex = !!cf.semTexturas3D, n = 0;
    /* o material pode ser compartilhado (cache do ObjDet): clona uma vez por material para não estragar o cache de quem usa texturas */
    const troca = (m) => {
      if (!m) return m; let r = m;
      if (semTex && (r.map || r.normalMap || r.roughnessMap || r.bumpMap) && !r._semTex) { let c = r._semTexClone; if (!c) { c = r.clone(); r._semTexClone = c; aplicarMaterial(T, c); } r = c; n++; }
      if (simples && (r.isMeshStandardMaterial || r.isMeshPhysicalMaterial) && !(r.userData && (r.userData.manterPBR || r.userData.odLampada))) { r = lambertDe(T, r); n++; }
      return r;
    };
    const visitar = (o) => {
      if (!o.isMesh || !o.material) return;
      if (o.userData && (o.userData.chaoMundo || o.userData.ceu)) return;
      o.material = Array.isArray(o.material) ? o.material.map(troca) : troca(o.material);
    };
    if (raiz) { raiz.traverse(visitar); return n; }
    /* [353ª] gargalo medido: a cada objeto refeito (a montagem em segundo plano refaz um por um) o app percorria a CENA INTEIRA de novo.
       Agora cada nó de topo é marcado e só os novos são percorridos. */
    const G = eng._group; if (!G) return 0; const assin = (semTex ? 't' : '') + (simples ? 's' : '') + (LT ? 'L' + [...LT].sort().join(',') : '');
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
    return true;
  }
  if (!instalar()) document.addEventListener('DOMContentLoaded', instalar);
  window.SemTexturas = { aplicar, corMedia };
})();
