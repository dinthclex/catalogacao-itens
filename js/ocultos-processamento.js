/* js/ocultos-processamento.js — [344ª rodada] CAMADAS OCULTAS: conferência do que sai do processamento e os dois acertos que faltavam
 * (window.OcultosProcessamento344).
 *
 * Pedido (verbatim, 343ª): "Verifique se camadas ocultas com '🧍 Colisão' 'Objetos e paredes ocultos' = 'invisíveis e sem colisão' realmente
 * tiram os objetos do processamento."
 *
 * O que a conferência mostrou (recorte da aba L do mapa do usuário, 3 camadas ocultas = 281 peças; medido no Ver em 3D):
 *   • Peça de camada oculta (olho da camada) NÃO existe no motor 3D, nos dois modos da opção: 0 nós, 0 malhas, 0 itens de mira (pickables e
 *     malhas de clique), 0 itens de corte por distância/setor, 0 peças assadas. O Ver em 3D entrega ao motor só as camadas à mostra.
 *   • Com "invisíveis e sem colisão": as 281 respondem Ocultos331.semColisao = verdadeiro; o chão debaixo de um piso oculto cai de 3,66 m
 *     para 0 (Mapping.alturaDoPiso / View3D._surfaceHeightAt); topo de parede, colisão pela malha e coberturas da chuva usam o mesmo teste.
 *   • Com "só invisíveis" (padrão): o chão continua (3,66 m) — certo.
 * Dois furos achados e fechados aqui:
 *   1. "Só invisíveis" + Colisão lateral de parede ligada: a parede de camada oculta NÃO empurrava (a colisão lateral usa só as paredes
 *      analisadas da cena, e a oculta nem chega lá). Agora, nesse modo, as paredes ocultas perto do passo entram no teste lateral.
 *   2. "Invisíveis e sem colisão" + peça oculta por script/grupo (visibility === false — essa continua no motor): no modo de mira "Caixa de
 *      colisão" ela ainda podia ser acertada pela caixa. Agora a mira a ignora (como se não houvesse objeto ali).
 *   relatorio(): devolve os números acima para o mapa aberto (usado pelo painel de depuração).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const O = () => window.Ocultos331;
  function instalarColisao() {
    const V = window.View3D; if (!V || typeof V._resolveCollision !== 'function') return false; if (V._op344) return true; V._op344 = true;
    const r0 = V._resolveCollision;
    V._resolveCollision = function (nx, nz, feetY) {
      const map = this._map, oc = O();
      if (!oc || !map || oc.modo() !== 'manter' || (this._paredeConfig || {}).paredeColisaoLateral !== true) return r0.apply(this, arguments);
      const base = this._analyzedWalls; if (!base) return r0.apply(this, arguments);   /* sem lista analisada o motor já usa todas as paredes do mapa */
      const extras = []; const ws = map.walls || [];
      for (let i = 0; i < ws.length; i++) { const w = ws[i]; if (!w || !oc.oculto(w, map)) continue;
        if (Math.min(w.x1, w.x2) - 1.5 > nx || Math.max(w.x1, w.x2) + 1.5 < nx || Math.min(w.y1, w.y2) - 1.5 > nz || Math.max(w.y1, w.y2) + 1.5 < nz) continue;
        extras.push(w); }
      if (!extras.length) return r0.apply(this, arguments);
      const ids = new Set(base.map((w) => w && w.id)), mais = extras.filter((w) => !ids.has(w.id)); if (!mais.length) return r0.apply(this, arguments);
      this._analyzedWalls = base.concat(mais);
      try { return r0.apply(this, arguments); } finally { this._analyzedWalls = base; }
    };
    return true;
  }
  function instalarMira() {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype._rayPickableT) return false; if (E.prototype._op344) return true; E.prototype._op344 = true;
    const r0 = E.prototype._rayPickableT;
    E.prototype._rayPickableT = function (p) { const oc = O(); if (oc && p && p.ref && oc.semColisao(p.ref, (window.View3D && View3D._map) || this.mapData)) return null; return r0.apply(this, arguments); };
    return true;
  }
  /** números do mapa aberto no Ver em 3D: quantas peças ocultas há e o que delas ainda existe no motor */
  function relatorio() {
    const V = window.View3D, map = V && V._map, eng = V && V._engine, oc = O(); if (!map || !oc) return null;
    const refs = []; [map.objects, map.walls, map.portas, map.janelas].forEach((L) => (L || []).forEach((o) => { if (o && oc.oculto(o, map)) refs.push(o); }));
    const ids = new Set(refs.map((o) => o.id)); let nos = 0, mira = 0, corte = 0;
    if (eng && eng._group) { try { const idx = eng._indiceIds(); ids.forEach((id) => { const l = idx.get(id); if (l) nos += l.length; }); } catch (e) { /* ignora */ }
      mira = (eng.pickables || []).filter((p) => p && ids.has(p.id)).length;
      corte = (eng._cullMeshes || []).filter((c) => { const pk = c && c.mesh && c.mesh.userData && c.mesh.userData.pick; return pk && ids.has(pk.id); }).length; }
    return { modo: oc.modo(), camadasOcultas: (map.layers || []).filter((l) => l && l.visivel === false).length, pecasOcultas: refs.length, semColisao: refs.filter((o) => oc.semColisao(o, map)).length, nosNoMotor: nos, itensDeMira: mira, itensDeCorte: corte };
  }
  window.OcultosProcessamento344 = { relatorio };
  let n = 0; const iv = setInterval(() => { const a = instalarColisao(), b = instalarMira(); if ((a && b) || ++n > 200) clearInterval(iv); }, 300);
})();
