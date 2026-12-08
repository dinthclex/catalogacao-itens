/* js/vista-2d-exportada.js — [336ª] o mapa exportado leva o ZOOM e a POSIÇÃO DA CÂMERA do mapa 2D (window.Vista2DExportada).
 *
 * Pedido (verbatim): "Ao exportar o mapa, devem ficar guardados o nível de zoom e a posição da câmera no mapa 2D."
 *
 *   • Enquanto um mapa está aberto na Planta baixa, a vista dele (centro x/z, zoom e giro do 2D) é lembrada por mapa (localStorage
 *     'vista2d336', só neste aparelho).
 *   • Na exportação (backup completo, "Exportar mapa", lista de mapas) cada mapa sai com o campo `vista2D336` = { cx, cy, zoom, rot, em }:
 *     o do mapa aberto é a vista de agora; os outros, a última vista lembrada.
 *   • Na importação, a vista do arquivo é guardada para aquele mapa e aplicada UMA vez, na primeira vez que ele for aberto no 2D (depois
 *     vale de novo o "🔭 Voltar ao mapa 2D" das Configurações 2D, como sempre).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const LS = 'vista2d336', LS_PEND = 'vista2d336.pendente';
  const ler = (k) => { try { return JSON.parse(localStorage.getItem(k) || '{}') || {}; } catch (e) { return {}; } };
  const gravar = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* cheio: só não lembra */ } };
  const r6 = (x) => Math.round((+x || 0) * 1e6) / 1e6;
  function vistaAtual() {
    const M = window.MapView, R = M && M._renderer, v = R && R.view; if (!M || !M._map || !v || !(v.zoom > 0)) return null;
    return { mapaId: M._map.id, cx: r6(v.cx), cy: r6(v.cy), zoom: r6(v.zoom), rot: r6(v.rot || 0) };
  }
  /* lembra a vista do mapa aberto (só quando muda) */
  let ultima = '';
  setInterval(() => {
    const a = vistaAtual(); if (!a) return; if (aplicarPendente(a.mapaId)) return;
    const ch = [a.mapaId, a.cx, a.cy, a.zoom, a.rot].join('|'); if (ch === ultima) return; ultima = ch;
    const t = ler(LS); t[a.mapaId] = { cx: a.cx, cy: a.cy, zoom: a.zoom, rot: a.rot, em: new Date().toISOString() };
    const ids = Object.keys(t); if (ids.length > 300) ids.sort((x, y) => String(t[x].em).localeCompare(String(t[y].em))).slice(0, ids.length - 300).forEach((k) => delete t[k]);
    gravar(LS, t);
  }, 1500);
  /* vista vinda de um arquivo importado: aplica na primeira abertura do mapa no 2D */
  function aplicarPendente(mapaId) {
    const p = ler(LS_PEND), v = p[mapaId]; if (!v) return false;
    const M = window.MapView, R = M && M._renderer; if (!R || !R.view) return false;
    R.view.cx = +v.cx || 0; R.view.cy = +v.cy || 0; if (+v.zoom > 0) R.view.zoom = +v.zoom; if (Number.isFinite(+v.rot) && 'rot' in R.view) R.view.rot = +v.rot;
    try { M._syncZoomSliderPosition && M._syncZoomSliderPosition(); M._updateBottombarMapa && M._updateBottombarMapa(); } catch (e) { /* ignora */ }
    try { if (typeof M._aplicarRotacaoMapa === 'function') M._aplicarRotacaoMapa(); } catch (e) { /* ignora */ }
    M._redrawDirty = true; delete p[mapaId]; gravar(LS_PEND, p);
    const t = ler(LS); t[mapaId] = Object.assign({}, v, { em: new Date().toISOString() }); gravar(LS, t);
    return true;
  }
  function anexar(mapas) {
    if (!Array.isArray(mapas)) return mapas;
    const t = ler(LS), a = vistaAtual();
    return mapas.map((m) => {
      if (!m || !m.id) return m;
      const v = a && a.mapaId === m.id ? { cx: a.cx, cy: a.cy, zoom: a.zoom, rot: a.rot, em: new Date().toISOString() } : t[m.id];
      return v ? Object.assign({}, m, { vista2D336: v }) : m;
    });
  }
  function aoImportar(res) {
    if (!res) return;
    const p = ler(LS_PEND); let n = 0;
    (res.criadosMaps || []).forEach((rec) => { if (rec && rec.id && rec.vista2D336) { p[rec.id] = rec.vista2D336; n++; } });
    (res.atualizadosAntes || []).forEach((x) => { if (x && x.importado && x.importado.vista2D336 && x.before) { p[x.before.id] = x.importado.vista2D336; n++; } });
    if (n) gravar(LS_PEND, p);
  }
  /* ganchos: a exportação passa por PersonagemMapa.anexarAosMapas (backup e "Exportar mapa"); a importação chama aoImportarMapas */
  (function instalar(n) {
    const PM = window.PersonagemMapa;
    if (!PM || !PM.anexarAosMapas || !PM.aoImportarMapas) { if (n < 120) setTimeout(() => instalar(n + 1), 250); return; }
    if (PM._v336) return; PM._v336 = true;
    const a0 = PM.anexarAosMapas, i0 = PM.aoImportarMapas;
    PM.anexarAosMapas = async function (mapas) { const r = await a0.apply(this, arguments); try { return anexar(r || mapas); } catch (e) { return r; } };
    PM.aoImportarMapas = async function (res) { try { aoImportar(res); } catch (e) { /* ignora */ } return i0.apply(this, arguments); };
  })(0);
  window.Vista2DExportada = { vistaAtual, anexar, aoImportar, aplicarPendente };
})();
