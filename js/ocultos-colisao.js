/* js/ocultos-colisao.js — [331ª] objetos/paredes OCULTOS: só invisíveis (padrão) ou invisíveis e sem colisão (window.Ocultos331).
 *
 * Pedido (verbatim): "Sobre exibir e ocultar os objetos do cenário, agora. Nas 'configurações 3D', deve ter uma opção para selecionar se o
 * objeto só ficará invisível, mas continua existindo a colisão (é como é atualmente) ou se ficará invisível e deixa de ter colisão (como se
 * não tivesse objeto ali). Deixando na segunda opção, a chuva, por exemplo, cairia, pois não há colisão na parte onde aquele objeto está
 * ocultado."
 *
 * Configurações 3D › 🧍 Colisão › "Objetos e paredes ocultos" (chave ocultosColisao331): 'manter' (padrão — como antes) | 'remover'.
 * Oculto = olho da camada desligado (2D ou Ver em 3D — a árvore de abas/grupos já propaga para a camada), ou `visibility === false`
 * (scripts/grupos) / `visivel === false`. Com 'remover', semColisao(o) é verdadeiro para eles e quem consulta deixa o elemento de fora:
 * chão (Mapping.alturaDoPiso), colisão lateral das paredes e o topo delas (View3D._resolveCollision/_surfaceHeightAt), colisão pela malha
 * (ColisaoGlobal) e as coberturas da chuva (WeatherEnvironmentSystem). Barato: um Map das camadas ocultas por mapa, refeito só quando a
 * visibilidade das camadas muda.
 */
(function () {
  'use strict';
  /* [354ª] "No campo 'Objetos e paredes ocultos', o novo padrão deve ser a opção 'Invisíveis e sem colisão'." — sem escolha gravada = 'remover' */
  const modo = () => { try { return ((window.MapConfig && MapConfig._cache) || {}).ocultosColisao331 === 'manter' ? 'manter' : 'remover'; } catch (e) { return 'remover'; } };
  const cache = new WeakMap();   /* map → { sig, ocultas: Set<layerId> } */
  function camadasOcultas(map) {
    /* [363ª] chamada milhares de vezes por quadro (cada teste de colisão) e varria todas as camadas (433 no IF-mapa) para montar a assinatura:
       ~0,4 s de CPU a cada 15 s andando. Agora a assinatura é refeita no máximo a cada 150 ms (esconder uma camada vale em até 0,15 s). */
    const c0 = cache.get(map), ag = performance.now(); if (c0 && ag - (c0.t || 0) < 150) return c0.ocultas;
    const ls = (map && map.layers) || []; let sig = ls.length + ':'; for (let i = 0; i < ls.length; i++) if (ls[i] && ls[i].visivel === false) sig += ls[i].id + ',';
    let c = cache.get(map); if (c && c.sig === sig) { c.t = ag; return c.ocultas; }
    const set = new Set(); ls.forEach((l) => { if (l && l.visivel === false) set.add(l.id); }); cache.set(map, { sig, ocultas: set, t: ag }); return set;
  }
  function oculto(el, map) {
    if (!el) return false; if (el.visibility === false || el.visivel === false) return true;
    return !!(map && el.layerId && camadasOcultas(map).has(el.layerId));
  }
  /** verdadeiro = não colide (nem cobre da chuva). Com 'manter', nada muda em relação a antes, exceto: um objeto oculto continua cobrindo. */
  function semColisao(el, map) { return modo() === 'remover' && oculto(el, map); }
  /** número que muda quando a opção ou as camadas ocultas mudam (para caches de quem consulta) */
  function assinatura(map) { const m = modo(); let h = m === 'remover' ? 7 : 3; if (m === 'remover' && map) camadasOcultas(map).forEach((id) => { for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0; }); return h; }
  window.Ocultos331 = { modo, oculto, semColisao, assinatura };
})();
