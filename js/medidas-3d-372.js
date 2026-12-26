/* =====================================================================================================================
 * js/medidas-3d-372.js — [372ª rodada] MEDIDAS (TRENA 3D) SÓ DE PERTO QUANDO O MAPA TEM MILHARES DELAS (window.Medidas3D372)
 *
 * Pedido (literal): "Faça testes com o IF-mapa com tudo habilitado [...] Há muitas coisas repetidas nesse mapa, explique o porquê de não ser
 * tão rápido quanto poderia" / "verificar gargalos, pontos a melhorar com a intenção de que o fps seja mais fluido".
 *
 * CAUSA MEDIDA (IF-mapa com todas as camadas): o mapa tem 3.688 medidas da planta (medidas2d). No Ver em 3D cada uma vira uma trena
 * (tubo da linha, 2 pontas, ponto do meio, guias — ~12 nós) e um rótulo HTML: 44.746 nós no grupo da trena (mais que TODOS os prédios
 * juntos: 28.040) e 3.688 rótulos reposicionados a cada quadro. Isso pesava no desenho (cada nó entra no updateMatrixWorld), no layout da
 * página (3.688 estilos mudando por quadro) e em quem observava o DOM.
 *
 * O QUE FAZ (como o "cull distance" de detalhes pequenos nas engines — Unreal: Cull Distance Volumes; Unity: LOD Group com "culled"):
 * com mais de `limiar` medidas visíveis no mapa (padrão 200), o 3D monta só as medidas a até `raio` metros da câmera (padrão 40 m; no máximo
 * `max` = 300, as mais próximas). Ao andar mais que 1/3 do raio, o conjunto é refeito (no máximo 1 vez a cada 0,6 s). De longe uma medida
 * em centímetros não é legível; de perto ela aparece igual a antes (clicar, apagar, ocultar atrás de paredes continuam iguais).
 * Mapas com até `limiar` medidas: nada muda. Configurações 3D › ⚡ Otimizações da 372ª › "Medidas no 3D".
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.Medidas3D372) return;
  const PADRAO = { ativo: true, limiar: 200, raio: 40, max: 300 };
  /* [378ª] desenho por software: 80 medidas a até 15 m bastam (mais longe o número não é legível nessa resolução, e cada uma pesa na oclusão e nos rótulos) */
  const PADRAO_SOFT = { limiar: 80, raio: 15, max: 80 };
  const cfg = () => Object.assign({}, PADRAO, window.CelulaUnica378 && CelulaUnica378.ativa() ? PADRAO_SOFT : null, ((window.MapConfig && MapConfig._cache) || {}).medidas3D372 || {});
  const est = { total: 0, montadas: 0, refeitas: 0, ultimoCentro: null };
  const API = window.Medidas3D372 = { est, cfg, PADRAO };

  /* distância (no plano) da câmera ao segmento da medida */
  function dist2(m, cx, cz) {
    const ax = +m.x1, az = +m.y1, bx = +m.x2, bz = +m.y2, dx = bx - ax, dz = bz - az, L = dx * dx + dz * dz;
    let t = L > 1e-9 ? ((cx - ax) * dx + (cz - az) * dz) / L : 0; t = Math.max(0, Math.min(1, t));
    const px = ax + dx * t - cx, pz = az + dz * t - cz; return px * px + pz * pz;
  }
  /* a câmera da trena pode ser a do three.js (position) ou o estado do Ver em 3D ({ x, y, z, yaw }) */
  function posCam(T3) { const c = T3 && T3._camera; if (!c) return null; if (c.position && Number.isFinite(c.position.x)) return c.position; if (Number.isFinite(c.x) && Number.isFinite(c.z)) return c; return null; }
  /** as medidas que o 3D deve montar agora (null = todas, sem filtro) */
  function selecionar(T3, todas) {
    const c = cfg(); if (!c.ativo || !Array.isArray(todas)) return null;
    const vis = todas.filter((m) => m && m.visibility !== false && (!window.Mapping || !Mapping.isLayerVisible || Mapping.isLayerVisible(T3._map, m.layerId)));
    est.total = vis.length; if (vis.length <= (+c.limiar || 200)) { est.ultimoCentro = null; return null; }
    const cp = posCam(T3); if (!cp) return null;
    const cx = cp.x, cz = cp.z, R2 = Math.pow(+c.raio || 40, 2);
    const perto = []; for (const m of vis) { const d = dist2(m, cx, cz); if (d <= R2) perto.push([d, m]); }
    perto.sort((a, b) => a[0] - b[0]); const lim = Math.max(10, +c.max || 300);
    est.ultimoCentro = { x: cx, z: cz }; est.montadas = Math.min(perto.length, lim);
    /* mantém as que a pessoa está medindo/editando agora (a última criada) */
    return perto.slice(0, lim).map((p) => p[1]);
  }

  function instalar() {
    const C = window.Trena3D; if (!C || !C.prototype || !C.prototype._trena3DRebuildLines) return false; const P = C.prototype; if (P.__m372) return true; P.__m372 = true;
    const reb = P._trena3DRebuildLines;
    P._trena3DRebuildLines = function () {
      const m = this._map; const todas = m && m.medidas2d; let sel = null;
      try { sel = selecionar(this, todas); } catch (e) { sel = null; }
      if (!sel) return reb.apply(this, arguments);
      this._m372t = performance.now(); est.refeitas++;
      /* monta só a seleção: o array do mapa é trocado só durante a montagem (síncrona) e volta logo em seguida */
      try { m.medidas2d = sel; return reb.apply(this, arguments); } finally { m.medidas2d = todas; }
    };
    const upd = P._trena3DUpdateLabels;
    if (typeof upd === 'function') P._trena3DUpdateLabels = function (camera) {
      try {
        const c = cfg(), ctr = est.ultimoCentro, cp = posCam(this);
        if (c.ativo && ctr && cp) {
          /* [378ª] refazer a seleção leva 35 a 50 ms: andando com o quadro lento, espera a pessoa parar (ou andar 2/3 do raio) — não trava mais o passo a cada 5 m */
          const E = this._engine, andando = E && E._ms378 > 45 && E._mv378 && performance.now() - E._mv378.t < 350;
          const dx = cp.x - ctr.x, dz = cp.z - ctr.z, lim = (+c.raio || 40) * (andando ? 0.66 : 1 / 3);
          if (dx * dx + dz * dz > lim * lim && performance.now() - (this._m372t || 0) > 600) this._trena3DRebuildLines();
        }
      } catch (e) { /* ignora */ }
      return upd.apply(this, arguments);
    };
    return true;
  }
  if (!instalar()) { let n = 0; const iv = setInterval(() => { if (instalar() || ++n > 300) clearInterval(iv); }, 100); }

  /* Configurações 3D: bloco próprio, logo depois da bancada */
  function secao() {
    const ref = document.getElementById('mc-bancada372') || document.getElementById('mc-mundo372') || document.getElementById('mc-leve353'); if (!ref || document.getElementById('mc-medidas372')) return;
    const c = cfg(), d = document.createElement('details'); d.id = 'mc-medidas372'; d.style.cssText = 'margin-top:10px;padding:6px 8px;border:1px solid rgba(255,209,102,.55);border-radius:8px';
    const num = (k, v, a, b, st, t, tit) => '<label title="' + tit + '" style="display:flex;gap:6px;align-items:center;justify-content:space-between">' + t + ' <input type="number" data-md372="' + k + '" value="' + v + '" min="' + a + '" max="' + b + '" step="' + st + '" style="width:80px"></label>';
    d.innerHTML = '<summary title="Em mapas com milhares de medidas (o IF-mapa tem 3.688), cada uma virava uma trena 3D (~12 peças) e um rótulo atualizado a cada quadro. Com esta opção, só as medidas perto da câmera são montadas."><b>📏 Medidas no 3D só de perto</b></summary>'
      + '<div style="display:flex;flex-direction:column;gap:6px;margin-top:6px;font-size:13px">'
      + '<label title="Desligado: todas as medidas visíveis do mapa são montadas no 3D, como antes da 372ª."><input type="checkbox" data-md372="ativo"' + (c.ativo ? ' checked' : '') + '> Montar só as medidas perto da câmera</label>'
      + num('limiar', c.limiar, 0, 100000, 50, 'A partir de (medidas no mapa)', 'Com até este número de medidas visíveis, todas aparecem; acima dele, só as de perto.')
      + num('raio', c.raio, 5, 2000, 5, 'Raio (m)', 'Distância da câmera até a medida (no plano) para ela ser montada.')
      + num('max', c.max, 10, 5000, 10, 'No máximo (as mais perto)', 'Limite de medidas montadas de uma vez.')
      + '<div data-md372-est style="opacity:.8;font-size:12px"></div></div>';
    d.addEventListener('change', (e) => { const k = e.target.dataset.md372; if (!k) return; const v = e.target.type === 'checkbox' ? e.target.checked : +e.target.value; MapConfig.set({ medidas3D372: Object.assign({}, ((MapConfig._cache || {}).medidas3D372) || {}, { [k]: v }) }).then(() => { try { const T3 = window.View3D && View3D._trena3D; if (T3) T3._trena3DRebuildLines(); } catch (er) { /* ignora */ } }); });
    ref.parentNode.insertBefore(d, ref.nextSibling);
    const vivo = setInterval(() => { const el = d.querySelector('[data-md372-est]'); if (!el || !el.isConnected) { clearInterval(vivo); return; } const t = est.ultimoCentro ? ('Montadas agora: ' + est.montadas + ' de ' + est.total + ' visíveis no mapa · refeitas ' + est.refeitas + '×') : ('Medidas visíveis no mapa: ' + est.total + (est.total ? ' (todas montadas)' : '')); if (el.textContent !== t) el.textContent = t; }, 1000);
  }
  setInterval(() => { try { secao(); } catch (e) { /* ignora */ } }, 900);
})();
