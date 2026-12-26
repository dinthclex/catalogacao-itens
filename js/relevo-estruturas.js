/* =====================================================================================================================
 * js/relevo-estruturas.js — [326ª rodada, 03/11/2026] RELEVO (PROFUNDIDADE PELA CÂMERA) NAS TEXTURAS DE PAREDE, PISO, VIGA E PILAR
 *
 * Pedido verbatim: "O efeito de profundidade gerado pela manipulação das texturas de acordo com a posição da câmera (o renderizador 3D já tem
 * esse recurso) deve ser aplicado a todas as texturas de parede e piso/viga/pilar."
 *   • O recurso é o da 317ª/318ª (Detalhe317, js/objetos/od-monumentos-render.js): normal map tirado da própria textura + Parallax Occlusion
 *     Mapping (o deslocamento das coordenadas da textura conforme o ângulo da câmera — as juntas e os veios escuros afundam).
 *   • Até aqui ele só entrava nos objetos do catálogo (ObjetosDetalhados). As PAREDES são montadas pelo motor (engine3d.js) e os pisos/vigas/
 *     pilares por outros módulos — agora, depois de montar a cena (e a cada objeto refeito), toda malha de parede, piso, viga, pilar, laje,
 *     coluna, rampa, patamar, escada, calçada, muro e canteiro com textura passa pelo mesmo Detalhe317.material.
 *   • Configurações 3D › Detalhe: "Relevo nas paredes, pisos, vigas e pilares" (padrão: ligado). Também respeita "Relevo nas texturas de todo
 *     o catálogo" e "Relevo POM no catálogo inteiro".
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TIPOS = /(piso|viga|pilar|laje|coluna|rampa|patamar|escada|degrau|cal[çc]ada|muro|canteiro|parede|bloco|pingadeira|parapeito|cobertura|telhado)/i;
  const ligado = () => { try { const c = (window.MapConfig && MapConfig._cache) || {}; return c.relevoEstruturas326 !== false && c.detRelevo317 !== false; } catch (e) { return true; } };
  function chaveDe(pk) {
    if (!pk) return null;
    if (pk.type === 'wall') return 'parede';
    if (pk.type === 'object' && pk.ref && TIPOS.test(String(pk.ref.tipo || ''))) return 'metro:' + pk.ref.tipo;
    return null;
  }
  function pronta(img) { if (!img) return false; if (typeof HTMLImageElement !== 'undefined' && img instanceof HTMLImageElement) return img.complete && img.naturalWidth > 0; return (img.width || 0) > 0; }
  function tratar(engine, m, chave) {
    if (!m || !m.map || m.normalMap || m.transparent || m.userData.relevo317 || m.userData.relevo326 === 'feito') return;
    const img = m.map.image;
    if (!pronta(img)) {
      if (img && img.addEventListener && !m.userData.relevo326) { m.userData.relevo326 = 'esperando'; img.addEventListener('load', () => { m.userData.relevo326 = null; try { tratar(engine, m, chave); } catch (e) { /* ignora */ } }, { once: true }); }
      return;
    }
    try { window.Detalhe317.material(m, engine, chave); m.userData.relevo326 = 'feito'; } catch (e) { m.userData.relevo326 = 'feito'; }
  }
  function passar(engine, raiz) {
    if (!window.Detalhe317 || !ligado() || !engine || engine.mode === 'wireframe') return 0;
    let n = 0;
    (raiz || engine._group || engine.scene).traverse((o) => {
      if (!(o.isMesh || o.isInstancedMesh) || !o.material) return;
      let pk = o.userData && o.userData.pick, p = o;
      for (let i = 0; !pk && p && i < 6; i++) { p = p.parent; pk = p && p.userData && p.userData.pick; }
      const ch = chaveDe(pk); if (!ch) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { const antes = !!(m && m.normalMap); tratar(engine, m, ch); if (m && !antes && m.normalMap) n++; });
    });
    return n;
  }
  (function instalar() {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype.setScene) { setTimeout(instalar, 400); return; } if (E.prototype._relevo326) return; E.prototype._relevo326 = true;
    const s0 = E.prototype.setScene;
    E.prototype.setScene = function () { const r = s0.apply(this, arguments); const eng = this; setTimeout(() => { if (!eng._group || !eng.THREE || !eng.scene) return; /* [346ª] o 3D foi fechado/refeito antes (aviso na gravação de passos) */ try { passar(eng); } catch (e) { console.warn('[Relevo 326]', e); } }, 60); return r; };
    const r0 = E.prototype.rebuildObjectIncremental;
    /* [374ª A] a cada objeto refeito a cena INTEIRA era percorrida de novo (no IF-mapa, ~28 mil nós + a busca do "pick" subindo a árvore) —
       no arquivo de passos do usuário, até ~1,1 s por vez. Agora junta os objetos refeitos (0,12 s) e passa só pelos grupos deles. */
    const fila374 = new Map();
    if (r0) E.prototype.rebuildObjectIncremental = function (obj) {
      const r = r0.apply(this, arguments); const eng = this;
      let q = fila374.get(eng); if (!q) { q = { ids: new Set(), t: 0 }; fila374.set(eng, q); }
      if (obj && obj.id != null) q.ids.add(obj.id); else q.tudo = true;
      if (!q.t) q.t = setTimeout(() => {
        const ids = q.ids, tudo = q.tudo; q.ids = new Set(); q.tudo = false; q.t = 0;
        try {
          if (tudo || !eng._group) { passar(eng); return; }
          eng._group.children.forEach((g) => { const u = g.userData || {}, ref = u.objRef || (u.pick && u.pick.ref); if ((ref && ids.has(ref.id)) || (u.odObjId != null && ids.has(u.odObjId)) || (u.alteracaoObjId != null && ids.has(u.alteracaoObjId))) passar(eng, g); });
        } catch (e) { /* ignora */ }
      }, 120);
      return r;
    };
  })();
  window.RelevoEstruturas326 = { passar, chaveDe, TIPOS };
})();
