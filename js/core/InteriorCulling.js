/* =====================================================================================================================
 * js/core/InteriorCulling.js — [234ª rodada, 12/10/2026] DISTÂNCIA DE RENDERIZAÇÃO DENTRO DOS PRÉDIOS (window.InteriorCulling).
 *
 * Pedido: "Se está dentro do prédio do teatro ou da ópera e tiver marcado nas configurações para até 42m, deve renderizar até 42m o que
 * estiver dentro do prédio, pois, além da setorização, a limitação de distância e uma outra maneira para poupar a cpu/gpu."
 *
 * Os interiores montados sob demanda (ópera/teatros, museu, biblioteca) são divididos em ZONAS (vestíbulo/foyer, sala, palco, bastidores…,
 * galerias, estantes). Cada zona é um THREE.Group com a sua caixa envolvente (Box3, coordenadas de mundo, calculada uma vez — o prédio é
 * estático). A cada 0,25 s a zona fica visível só se o ponto mais próximo da caixa estiver dentro da "Distância de renderização" das
 * Configurações 3D (Engine3D._renderDistance(), padrão 42 m) — o mesmo critério da borda mais próxima usado no corte dos objetos do mapa.
 * Zonas grandes podem ser subdivididas (opção partes) para o corte ser mais fino. Luzes não entram (mudar o número de luzes recompila os
 * shaders); robôs entram na zona onde estão.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const IC = {
    /** zonas: [{ nome, g }] (grupos já na cena). Devolve o controlador { zonas, passo(view, forcar), mostrarTudo() }. */
    criar(zonas, opc) {
      /* [236ª] antes de tudo, corta as malhas mescladas grandes de cada zona em blocos espaciais (ChunkCulling) para o frustum culling agir dentro da zona */
      if (window.ChunkCulling && IC.blocosChunk !== false && !(opc && opc.blocos === false))   /* [367ª] opc.blocos=false: interior compacto já assado (biblioteca rotunda) */
      zonas.forEach((z) => { try { ChunkCulling.particionar(z.g, { cel: 8 }); } catch (e) { console.warn('[InteriorCulling] blocos:', e); } });
      const C = { zonas: zonas.map((z) => ({ nome: z.nome, g: z.g, caixa: null })), t: 0, rd: 0,
        caixas() { C.zonas.forEach((z) => { const T = window.THREE || (window.View3D && View3D._engine && View3D._engine.THREE); if (!T) return; z.g.updateWorldMatrix(true, true); const vis = z.g.visible; z.g.visible = true; z.caixa = new T.Box3().setFromObject(z.g); z.g.visible = vis; }); },
        /** Aplica o corte; devolve quantas zonas ficaram visíveis. */
        passo(view, forcar) {
          const eng = view && view._engine, cam = view && view._camera; if (!eng || !cam) return -1; const agora = performance.now(); if (!forcar && agora - C.t < 250) return -1; C.t = agora;
          if (!C.zonas.length) return 0; if (!C.zonas[0].caixa || C.zonas.some((z) => !z.caixa || z.caixa.isEmpty())) C.caixas();
          const rd = C.rd = eng._renderDistance ? eng._renderDistance() : 42, T = eng.THREE, p = C._p || (C._p = new T.Vector3()); p.set(cam.x, cam.y, cam.z); let n = 0;
          C.zonas.forEach((z) => { const d = z.caixa && !z.caixa.isEmpty() ? z.caixa.distanceToPoint(p) : 0, v = d <= rd; z.dist = d; if (z.g.visible !== v) z.g.visible = v; if (v) n++; });
          return n;
        },
        mostrarTudo() { C.zonas.forEach((z) => { z.g.visible = true; }); },
      };
      return C;
    },
  };
  window.InteriorCulling = IC;
})();
