/* =====================================================================================================================
 * js/piso-recortes.js — [289ª rodada, 25/10/2026] PISO: LISTA DOS RECORTES NA JANELA DE PROPRIEDADES.
 *
 * Pedido: "Os recortes devem aparecer em uma lista na janela de propriedades do objeto Piso."
 *   • Seção "✂️ Recortes" (só no Piso editável com recortes): cada recorte com o número de vértices, a área e o perímetro; "🔍" destaca o
 *     recorte no mapa 2D por 2,5 s (contorno grosso piscando com o número), "✕" exclui só aquele recorte (Ctrl+Z desfaz). "✂️ Novo recorte"
 *     começa o desenho (o mesmo botão da barra do piso).
 *   • [290ª] para o Piso, também as REGIÕES com outra textura (textura/cor, destacar, excluir, nova) e o CONTORNO DOS PILARES (js/piso-regioes.js).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MV = window.MapView; if (!MV) return;
  const PC = () => window.PisoCustom;
  const rot = (x, y, a) => { const c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c]; };
  const area = (pts) => { let a = 0; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) a += (pts[j][0] + pts[i][0]) * (pts[j][1] - pts[i][1]); return Math.abs(a / 2); };
  const perim = (pts) => pts.reduce((t, p, i) => { const q = pts[(i + 1) % pts.length]; return t + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0);
  const fmt = (v, d) => (Math.round(v * Math.pow(10, d)) / Math.pow(10, d)).toLocaleString('pt-BR');
  let destaque = null;   /* { id, i, ate } */

  function secao(M, obj) {
    const F = (obj.pisoPoligono && obj.pisoPoligono.furos) || [];
    return (PC().tem(obj) ? (M._secaoHtml ? M._secaoHtml('✂️ Recortes (' + F.length + ')') : '<b>✂️ Recortes</b>')
      + (F.length ? F.map((pts, i) => '<div style="display:flex;align-items:center;gap:6px;margin:2px 0;font-size:12px"><b style="min-width:70px">Recorte ' + (i + 1) + '</b><span style="flex:1;opacity:.8">' + pts.length + ' vértices · ' + fmt(area(pts), 3) + ' m² · ' + fmt(perim(pts), 2) + ' m</span>'
        + '<button type="button" class="btn sm secondary" data-rc289-ver="' + i + '" title="Destacar este recorte no mapa 2D">🔍</button><button type="button" class="btn sm danger" data-rc289-rm="' + i + '" title="Excluir só este recorte (Ctrl+Z desfaz)">✕</button></div>').join('')
        : '<div style="font-size:11.5px;opacity:.7">Nenhum recorte. Use ✂️ na barra do piso (ou o botão abaixo) e clique os pontos do recorte.</div>')
      + '<button type="button" class="btn sm secondary" data-rc289-novo="1" style="margin:4px 0" title="Começa a desenhar um recorte novo neste piso (Shift = passos de 15°)">✂️ Novo recorte</button>' : '')
      + (obj.tipo === 'piso' && window.PisoVolumes291 ? '<div id="vol291">' + PisoVolumes291.html(M, obj) + '</div>' : '')   /* [291ª] volumes de recorte */
      + (obj.tipo === 'piso' ? regioesHtml(M, obj) : '');
  }
  /* [290ª] regiões com outra textura + contorno de concreto dos pilares (js/piso-regioes.js) */
  function regioesHtml(M, obj) {
    const PR = window.PisoRegioes290; if (!PR) return '';
    const R = (PC().tem(obj) && obj.pisoPoligono.regioes) || [], P = PR.PADROES(), c = PR.cfgPil(obj);
    const sel = (v, attr) => '<select ' + attr + ' style="max-width:150px">' + Object.keys(P).map((k) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + P[k] + '</option>').join('') + '</select>';
    const nPil = PC().tem(obj) ? PR.anelPilares(Object.assign({}, obj, { contornoPilares290: Object.assign({}, c, { ativo: true }) }), M._map).length : 0;
    return (M._secaoHtml ? M._secaoHtml('🎨 Regiões com outra textura (' + R.length + ')') : '<b>🎨 Regiões com outra textura</b>')
      + (R.length ? R.map((r, i) => '<div style="display:flex;align-items:center;gap:6px;margin:2px 0;font-size:12px;flex-wrap:wrap"><b style="min-width:62px">Região ' + (i + 1) + '</b>' + sel(r.padrao || 'concreto', 'data-rg290-pad="' + i + '" title="Textura desta região"')
        + (r.padrao === 'cor' ? '<input type="color" data-rg290-cor="' + i + '" value="' + (r.cor || '#9c9b95') + '" title="Cor lisa da região" style="width:34px;height:24px;padding:0">' : '')
        + '<span style="flex:1;opacity:.75">' + fmt(area(r.pts || []), 3) + ' m²</span><button type="button" class="btn sm secondary" data-rg290-ver="' + i + '" title="Destacar esta região no mapa 2D">🔍</button><button type="button" class="btn sm danger" data-rg290-rm="' + i + '" title="Excluir só esta região (Ctrl+Z desfaz)">✕</button></div>').join('')
        : '<div style="font-size:11.5px;opacity:.7">Nenhuma região. Use 🎨 Região na barra do piso (ou o botão abaixo) e clique os pontos — a textura se escolhe aqui.</div>')
      + '<div style="display:flex;gap:6px;align-items:center;margin:4px 0"><button type="button" class="btn sm secondary" data-rg290-novo="1" title="Desenhar uma região nova com a textura ao lado (Shift = passos de 15°; o que passar da borda do piso não aparece)">🎨 Nova região</button>' + sel((window.PisoCustomEdit && PisoCustomEdit.padraoRegiao) || 'concreto', 'data-rg290-padnova="1" title="Textura da próxima região desenhada"') + '</div>'
      + (M._secaoHtml ? M._secaoHtml('🏛️ Contorno dos pilares') : '<b>🏛️ Contorno dos pilares</b>')
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Para cada pilar (do mesmo andar) em cima deste piso, uma faixa em volta da base com outra textura — cimentado/concreto, como o arremate do piso em volta do pilar. Acompanha o pilar."><input type="checkbox" id="pl290-on" style="width:auto"' + (c.ativo ? ' checked' : '') + '><span>Contorno em volta dos pilares sobre este piso' + (nPil ? ' (' + nPil + ' pilar' + (nPil > 1 ? 'es' : '') + ')' : ' (nenhum pilar em cima agora)') + '</span></label>'
      + '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:12px"><span>Largura (cm)</span><input type="number" id="pl290-larg" min="0.5" max="200" step="0.5" value="' + +((+c.largura || 0.1) * 100).toFixed(1) + '" style="width:70px"' + (c.ativo ? '' : ' disabled') + '>' + sel(c.padrao || 'concreto', 'id="pl290-pad"' + (c.ativo ? '' : ' disabled'))
      + (c.padrao === 'cor' ? '<input type="color" id="pl290-cor" value="' + (c.cor || '#9c9b95') + '" style="width:34px;height:24px;padding:0">' : '') + '</div>';
  }
  function ligar(M, panel, obj) {
    const box = panel.querySelector('#rc289'); if (!box) return;
    box.querySelectorAll('[data-rc289-ver]').forEach((b) => b.onclick = () => { destaque = { id: obj.id, i: +b.dataset.rc289Ver, ate: performance.now() + 2500 }; M._redrawDirty = true; const t = setInterval(() => { M._redrawDirty = true; if (!destaque || performance.now() > destaque.ate) { destaque = null; clearInterval(t); M._redrawDirty = true; } }, 120); });
    box.querySelectorAll('[data-rc289-rm]').forEach((b) => b.onclick = () => {
      const i = +b.dataset.rc289Rm, F = obj.pisoPoligono.furos, tirado = F[i]; if (!tirado) return;
      const aplicar = (com) => { const L = obj.pisoPoligono.furos; if (com) L.splice(Math.min(i, L.length), 0, tirado); else { const k = L.indexOf(tirado); if (k >= 0) L.splice(k, 1); } try { PC().sincronizarCaixa(obj); } catch (e) { /* ignora */ } M._saveMap('recorte do piso'); M._redrawDirty = true; try { PC().forcar3D(obj); } catch (e) { /* 3D fechado */ } try { if (M._panelEl) M._openObjectPanel(obj); } catch (e) { /* ignora */ } };
      try { History.push({ label: 'Excluir recorte do piso', recuperados: 1, undo: () => aplicar(true), redo: () => aplicar(false) }); } catch (e) { /* ignora */ }
      aplicar(false); try { Utils.toast('✂️ Recorte ' + (i + 1) + ' excluído (Ctrl+Z recupera).'); } catch (e) { /* ignora */ }
    });
    const bn = box.querySelector('[data-rc289-novo]'); if (bn) bn.onclick = () => { try { const E = window.PisoCustomEdit; if (E && E.e2) { M._toolSelection = new Set(['object:' + obj.id]); E.e2.cancelarDesenho(); E.e2.iniciarDesenho(obj); } } catch (e) { console.warn('[Piso 289]', e); } };
    try { const vb = box.querySelector('#vol291'); if (vb && window.PisoVolumes291) PisoVolumes291.ligar(M, panel, obj, vb); } catch (e) { console.warn('[Piso 291] volumes', e); }   /* [291ª] */
    /* [290ª] regiões e contorno dos pilares */
    const gravar = (rotulo, reabrir) => { try { PC().sincronizarCaixa(obj); } catch (e) { /* ignora */ } M._saveMap(rotulo); M._redrawDirty = true; try { PC().forcar3D(obj); } catch (e) { /* 3D fechado */ } if (reabrir) try { if (M._panelEl) M._openObjectPanel(obj); } catch (e) { /* ignora */ } };
    const garantir = () => { if (!PC().tem(obj)) { PC().tornarEditavel(obj); } obj.pisoPoligono.regioes = obj.pisoPoligono.regioes || []; return obj.pisoPoligono.regioes; };
    box.querySelectorAll('[data-rg290-pad]').forEach((el) => el.onchange = () => { const R = garantir(), r = R[+el.dataset.rg290Pad]; if (!r) return; r.padrao = el.value; if (el.value === 'cor' && !r.cor) r.cor = '#9c9b95'; gravar('textura da região', true); });
    box.querySelectorAll('[data-rg290-cor]').forEach((el) => el.oninput = () => { const r = garantir()[+el.dataset.rg290Cor]; if (!r) return; r.cor = el.value; gravar('cor da região', false); });
    box.querySelectorAll('[data-rg290-ver]').forEach((b) => b.onclick = () => { destaque = { id: obj.id, i: +b.dataset.rg290Ver, tipo: 'regiao', ate: performance.now() + 2500 }; M._redrawDirty = true; const t = setInterval(() => { M._redrawDirty = true; if (!destaque || performance.now() > destaque.ate) { destaque = null; clearInterval(t); M._redrawDirty = true; } }, 120); });
    box.querySelectorAll('[data-rg290-rm]').forEach((b) => b.onclick = () => {
      const i = +b.dataset.rg290Rm, R = garantir(), tirada = R[i]; if (!tirada) return;
      const aplicar = (com) => { const L = garantir(); if (com) L.splice(Math.min(i, L.length), 0, tirada); else { const k = L.indexOf(tirada); if (k >= 0) L.splice(k, 1); } gravar('região do piso', true); };
      try { History.push({ label: 'Excluir região do piso', undo: () => aplicar(true), redo: () => aplicar(false) }); } catch (e) { /* ignora */ }
      aplicar(false); try { Utils.toast('🎨 Região ' + (i + 1) + ' excluída (Ctrl+Z recupera).'); } catch (e) { /* ignora */ }
    });
    const pn = box.querySelector('[data-rg290-padnova]'); if (pn) pn.onchange = () => { if (window.PisoCustomEdit) PisoCustomEdit.padraoRegiao = pn.value; };
    const bnr = box.querySelector('[data-rg290-novo]'); if (bnr) bnr.onclick = () => { try { const E = window.PisoCustomEdit; if (!E || !E.e2) return; if (pn) E.padraoRegiao = pn.value; garantir(); M._toolSelection = new Set(['object:' + obj.id]); E.e2.cancelarDesenho(); E.e2.iniciarDesenho(obj, 'regiao'); M._redrawDirty = true; } catch (e) { console.warn('[Piso 290]', e); } };
    const cp = (p) => { garantir(); obj.contornoPilares290 = Object.assign({}, (window.PisoRegioes290 && PisoRegioes290.cfgPil(obj)) || {}, p); };
    const on = box.querySelector('#pl290-on'); if (on) on.onchange = () => { cp({ ativo: on.checked }); gravar('contorno dos pilares', true); };
    const lg = box.querySelector('#pl290-larg'); if (lg) lg.onchange = () => { const v = parseFloat(lg.value); if (!Number.isFinite(v)) return; cp({ largura: Math.max(0.005, Math.min(2, v / 100)) }); gravar('contorno dos pilares', false); };
    const pd = box.querySelector('#pl290-pad'); if (pd) pd.onchange = () => { cp({ padrao: pd.value }); gravar('contorno dos pilares', true); };
    const pc = box.querySelector('#pl290-cor'); if (pc) pc.oninput = () => { cp({ cor: pc.value }); gravar('contorno dos pilares', false); };
  }
  const p0 = MV._openObjectPanel;
  MV._openObjectPanel = function (obj) {
    const r = p0.apply(this, arguments);
    const pos = (panel) => {
      try {
        panel = panel || this._panelEl; if (!panel || !obj || !PC() || !(PC().tem(obj) || obj.tipo === 'piso')) return;   /* [290ª] piso comum também (regiões/contorno dos pilares) */
        let box = panel.querySelector('#rc289'); if (!box) { box = document.createElement('div'); box.id = 'rc289'; const a = panel.querySelector('.map-panel-actions'); if (a) a.parentNode.insertBefore(box, a); else panel.appendChild(box); }
        box.innerHTML = secao(this, obj); ligar(this, panel, obj);
      } catch (e) { console.warn('[Piso 289] recortes', e); }
    };
    if (r && typeof r.then === 'function') r.then(pos); else pos(r);
    return r;
  };
  /* destaque do recorte escolhido na lista (por cima do desenho) */
  const d0 = MV._drawMedidasTracos2D;
  MV._drawMedidasTracos2D = function () {
    const r = d0 ? d0.apply(this, arguments) : undefined;
    try {
      if (!destaque || !this._map || !this._renderer) return r; const o = (this._map.objects || []).find((x) => x.id === destaque.id), pts = o && o.pisoPoligono && (destaque.tipo === 'regiao' ? ((o.pisoPoligono.regioes || [])[destaque.i] || {}).pts : o.pisoPoligono.furos[destaque.i]); if (!pts) return r;   /* [290ª] regiões também */
      const R = this._renderer, ctx = R.ctx, on = Math.floor(performance.now() / 250) % 2 === 0, S = pts.map((p) => { const q = rot(p[0], p[1], o.angulo || 0); return R.worldToScreen(o.x + q[0], o.y + q[1]); });
      ctx.save(); ctx.beginPath(); S.forEach((s, i) => (i ? ctx.lineTo(s.x, s.y) : ctx.moveTo(s.x, s.y))); ctx.closePath(); ctx.fillStyle = 'rgba(244,114,182,' + (on ? 0.3 : 0.12) + ')'; ctx.fill(); ctx.setLineDash([]); ctx.lineWidth = 4; ctx.strokeStyle = on ? '#f472b6' : '#fbcfe8'; ctx.stroke();
      const cx = S.reduce((t, s) => t + s.x, 0) / S.length, cy = S.reduce((t, s) => t + s.y, 0) / S.length; ctx.font = '700 13px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 3; const rot0 = (destaque.tipo === 'regiao' ? 'Região ' : 'Recorte ') + (destaque.i + 1); ctx.strokeText(rot0, cx, cy); ctx.fillText(rot0, cx, cy); ctx.restore();
    } catch (e) { /* ignora */ }
    return r;
  };
  window.PisoRecortes289 = { secao, area, perim };
})();
