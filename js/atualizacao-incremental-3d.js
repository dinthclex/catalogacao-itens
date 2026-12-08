/* =====================================================================================================================
 * js/atualizacao-incremental-3d.js — [296ª rodada, 27/10/2026] SÓ O QUE MUDOU É REFEITO NO "VER EM 3D" (e o que está fora da vista espera)
 *
 * Pedido (verbatim): "Se o cenário todo não precisa ser refeito, apenas o que está no campo de visão é que deve estar sujeito as mudanças. Ao
 * alterar um objeto, apenas aquele objeto deve ser alterado."
 *
 * Como era: várias ações (pôr ou tirar um objeto no 2D com o 3D aberto ao lado, ocultar/mostrar camadas, mudanças que chamam
 * View3D._afterMapMutated…) chamavam View3D._rebuildScene → Engine3D.setScene, que DESCARTA e RECRIA a cena inteira (todas as paredes,
 * portas, janelas e objetos), mesmo quando só um objeto tinha mudado.
 *
 * Agora (envoltório de View3D._rebuildScene):
 *   1. monta a mesma lista que a reconstrução usaria (camadas visíveis + andar escolhido) e compara com o que a cena desenhou da última vez:
 *      paredes/portas/janelas/demais listas pela assinatura; objetos um a um (entrou, saiu, mudou — assinatura do objeto com os textos longos
 *      resumidos);
 *   2. se SÓ objetos mudaram (até LIMITE de uma vez), cada um é refeito sozinho: novo → addObjectIncremental, removido →
 *      removeObjectIncremental (novo, abaixo), alterado → rebuildObjectIncremental — o resto da cena fica intacto;
 *   3. objeto alterado FORA do campo de visão (esfera envolvente fora do frustum da câmera, com folga) não é refeito agora: fica pendente e é
 *      refeito quando entrar na vista (conferido 4× por segundo) — ou na hora, se for tirado da cena;
 *   4. qualquer outra mudança (paredes, portas, janelas, listas novas, muitos objetos de uma vez, modo de exibição) cai na reconstrução
 *      completa de antes. "Configurações 3D › Desempenho › Atualização só do que mudou" desliga tudo isto.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const LIMITE = 80, IGNORAR = new Set(['objects', 'layers', 'camadasNos']);
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const ligado = () => cfg().atualizacaoIncremental3D !== false;
  /** assinatura de um objeto (textos longos — imagens, polígonos enormes — resumidos ao tamanho e às pontas) */
  const assin = (o) => { try { return JSON.stringify(o, (k, v) => (typeof v === 'string' && v.length > 400 ? v.length + ':' + v.slice(0, 40) + v.slice(-40) : v)); } catch (e) { return String(Math.random()); } };
  const assinLista = (a) => { try { return JSON.stringify(a || []); } catch (e) { return String(Math.random()); } };
  /** [304ª] retrato da configuração do motor (+ modelos low poly) — mudou desde a última reconstrução completa → reconstrução completa */
  const sigCfg = (eng) => { try { return JSON.stringify(eng._config || {}) + '|lp:' + !!(window.LowPoly && LowPoly.ativo) + '|cj:' + (window.View3D && View3D._cornerJoinDistCache); } catch (e) { return String(Math.random()); } };

  /** Engine3D: tira da cena só as malhas de um objeto (e das listas de clique/corte) */
  function instalarMotor() {
    const E = window.Engine3D; if (!E || !E.prototype || E.prototype.removeObjectIncremental) return !!(E && E.prototype && E.prototype.removeObjectIncremental);
    E.prototype.removeObjectIncremental = function (obj) {
      if (!this._ready || !this._group || !this.mapData || !obj) return false;
      const b0 = this._buildOneObjectMesh, a0 = this._applyObjMaterialOverride;
      /* reaproveita a limpeza da reconstrução individual (remove malhas, instâncias, selos, cliques) sem construir de novo */
      this._buildOneObjectMesh = function () {}; this._applyObjMaterialOverride = function () {};
      let ok = false;
      try { ok = this._rebuildObjectIncrementalCore(obj) !== false; } finally { this._buildOneObjectMesh = b0; this._applyObjMaterialOverride = a0; }
      if (Array.isArray(this.mapData.objects)) { const i = this.mapData.objects.indexOf(obj); if (i >= 0) this.mapData.objects.splice(i, 1); }
      if (this._liveBase && this._liveBase.delete) try { this._liveBase.delete(obj.id); } catch (e) { /* ignora */ }
      return ok;
    };
    return true;
  }

  function instalarView() {
    const V = window.View3D; if (!V || typeof V._rebuildScene !== 'function' || V._rebuildScene._inc296) return !!(V && V._rebuildScene && V._rebuildScene._inc296);
    const r0 = V._rebuildScene;
    V._rebuildScene = async function (opts) {
      const eng = this._engine, ant = this._inc296;
      /* [304ª] pedido verbatim: "desativando a opção 'Grade de referência', na seção '🏠 Chão e sombras', não está funcionando. Isto está
         acontecendo com outras opções também." CAUSA: as opções que só valem remontando a cena (grade, tipo de chão, sombras, luminárias,
         junção das paredes, destaques…) chamam _rebuildScene; como o MAPA não tinha mudado, este envoltório achava "nada mudou" e não refazia
         nada. Agora: mudou alguma configuração do motor desde a última reconstrução completa (ou quem chamou pediu { completo: true }) →
         reconstrução completa. */
      if (!ligado() || !eng || !eng._ready || !this._map || !ant || ant.mapId !== this._map.id || ant.eng !== eng || ant.modo !== eng.mode || (opts && opts.completo) || ant.cfgSig !== sigCfg(eng)) return completa.call(this, r0, opts);
      let vis; try { vis = Mapping.filterByPiso(Mapping.filterByLayerVisibility(this._map), this._pisoFiltro3D); } catch (e) { return completa.call(this, r0, opts); }
      /* tudo o que não é objeto precisa estar igual */
      /* listas que só existem para a interface (camadas, árvore de camadas) não mudam a cena; lista que passou a existir vazia = igual à ausente */
      const outras = Object.keys(vis).filter((k) => !IGNORAR.has(k) && Array.isArray(vis[k])), todas = new Set(outras.concat(Object.keys(ant.listas)));
      for (const k of todas) if ((Array.isArray(vis[k]) ? assinLista(vis[k]) : '[]') !== (ant.listas[k] || '[]')) return completa.call(this, r0, opts);
      /* objetos: entrou / saiu / mudou */
      const atual = new Map(); (vis.objects || []).forEach((o) => atual.set(o.id, o));
      const novos = [], fora = [], mudados = [];
      atual.forEach((o, id) => { const s = ant.obj.get(id); if (!s) novos.push(o); else if (s.ref !== o || s.sig !== assin(o)) mudados.push(o); });
      ant.obj.forEach((s, id) => { if (!atual.has(id)) fora.push(s.ref); });
      if (novos.length + fora.length + mudados.length > LIMITE) return completa.call(this, r0, opts);
      if (!novos.length && !fora.length && !mudados.length) { return; }
      try {
        fora.forEach((o) => { eng.removeObjectIncremental(o); ant.obj.delete(o.id); ant.pend.delete(o.id); });
        if (novos.length) { await window.ObjectAssets?.ensureMeshesReadyForMap?.({ objects: novos }); }
        novos.forEach((o) => { eng.addObjectIncremental(o); ant.obj.set(o.id, { ref: o, sig: assin(o) }); });
        mudados.forEach((o) => {
          const s = ant.obj.get(o.id);
          if (s && s.ref !== o) { eng.removeObjectIncremental(s.ref); eng.addObjectIncremental(o); ant.obj.set(o.id, { ref: o, sig: assin(o) }); return; }
          if (!naVista(eng, o)) { ant.pend.set(o.id, o); return; }   /* fora do campo de visão: espera entrar na vista */
          eng.rebuildObjectIncremental(o); ant.obj.set(o.id, { ref: o, sig: assin(o) }); ant.pend.delete(o.id);
        });
        if (novos.length) window.ObjectAssets?.dispatchSpawnAllForMap?.(this._map, { view3d: this, DB: window.DB, Utils: window.Utils, map: this._map });
        ant.n = (ant.n || 0) + 1; this._inc296Stats = { incrementais: ant.n, novos: novos.length, fora: fora.length, mudados: mudados.length, pendentes: ant.pend.size };
      } catch (e) { console.warn('[296ª] atualização incremental falhou — reconstruindo tudo', e); return completa.call(this, r0, opts); }
    };
    V._rebuildScene._inc296 = true;
    /* reconstrução completa + nova fotografia do que foi desenhado */
    async function completa(f, opts) {
      const r = await f.call(this, opts);
      try {
        const eng = this._engine; if (!eng || !this._map) return r;
        const vis = Mapping.filterByPiso(Mapping.filterByLayerVisibility(this._map), this._pisoFiltro3D);
        const outras = Object.keys(vis).filter((k) => !IGNORAR.has(k) && Array.isArray(vis[k])), listas = {};
        outras.forEach((k) => { listas[k] = assinLista(vis[k]); });
        const obj = new Map(); (vis.objects || []).forEach((o) => obj.set(o.id, { ref: o, sig: assin(o) }));
        this._inc296 = { mapId: this._map.id, eng, modo: eng.mode, listas, obj, pend: new Map(), n: 0, cfgSig: sigCfg(eng) };   /* [304ª] + retrato da configuração do motor */
      } catch (e) { this._inc296 = null; }
      return r;
    }
    /* pendentes (fora da vista): refeitos quando entram no campo de visão */
    setInterval(() => {
      const v = window.View3D, ant = v && v._inc296, eng = v && v._engine; if (!ant || !eng || !ant.pend.size || ant.eng !== eng) return;
      ant.pend.forEach((o, id) => { if (!naVista(eng, o)) return; try { eng.rebuildObjectIncremental(o); ant.obj.set(id, { ref: o, sig: assin(o) }); } catch (e) { /* ignora */ } ant.pend.delete(id); });
    }, 250);
    return true;
  }
  /** a esfera envolvente do objeto toca o frustum da câmera (com 2 m de folga)? */
  let _fr = null, _m = null, _s = null;
  function naVista(eng, o) {
    const T = eng.THREE, cam = eng.camera3 || eng.camera; if (!T || !cam || !cam.projectionMatrix) return true;
    if (!_fr) { _fr = new T.Frustum(); _m = new T.Matrix4(); _s = new T.Sphere(); }
    cam.updateMatrixWorld(); _m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_m);
    const w = +o.largura || 1, d = +o.profundidade || 1, h = +o.altura || 1, y = (+o.elevacao || 0) + h / 2;
    _s.center.set(+o.x || 0, y, +o.y || 0); _s.radius = Math.hypot(w, d, h) / 2 + 2;
    return _fr.intersectsSphere(_s);
  }

  function instalar() { const a = instalarMotor(), b = instalarView(); return a && b; }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 300); setTimeout(() => clearInterval(t), 30000); }
  window.AtualizacaoIncremental3D = { naVista, assin };
})();
