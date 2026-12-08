/* js/texto-gizmo-358.js — [358ª, lote C] TEXTO: O GIZMO ESTICA AS LETRAS OU SÓ DEFINE A CAIXA DA QUEBRA DE LINHA; "DESESTICAR" (window.TextoGizmo358).
 *
 * Pedido (verbatim): "Sobre o objetos texto, ao redimensionar pelo gizmo deve ter dois tipos: o atual, que estica o texto; e um outro que apenas
 * define a caixa onde e texto vai ser acomodado (quando a opção 'Quebra automática de linha' está ativada). Deve ter algum botão para retomar
 * o aspecto do texto, ou seja, ao clicar nesse botão, o texto volta ao aspecto em que estava antes de ser esticado."
 *
 * O que faz (painel do Texto, logo abaixo da "↵ Quebra automática de linha"):
 *  • "Gizmo redimensiona": ↔ Esticar as letras (como sempre: escalaX/escalaZ) · ▭ Só a caixa (texto3d.modoGizmo358 = 'caixa'): a largura da
 *    caixa do gizmo vira a largura da quebra de linha (boxWidth, na escala atual das letras), o texto se reacomoda ao vivo, ancorado no canto
 *    de cima à esquerda da caixa, e as letras não deformam; a altura da caixa vem das linhas. Liga a quebra automática se estava desligada.
 *  • "↺ Desesticar": o texto volta ao aspecto sem esticar — a largura das letras volta a ser proporcional à altura (escalaX = escalaZ, mantendo
 *    a altura atual das letras); com Shift, volta também ao tamanho original (escala 1).
 * Como: embrulha MapView._texto3dDraftPose (a conta caixa do gizmo → origem/escala do texto) — no modo caixa ela devolve a escala de antes e
 * grava boxWidth na cópia do rascunho (o objeto só muda ao concluir o gizmo, como antes).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const MV = () => window.MapView, T3 = () => window.Texto3D;
  function instalarPose() {
    const M = MV(); if (!M || typeof M._texto3dDraftPose !== 'function' || !T3()) return false; if (M._pose358) return true; M._pose358 = true;
    const f0 = M._texto3dDraftPose;
    M._texto3dDraftPose = function (d) {
      const tb = d && d.textoBase, p0 = d && d.texto3d; if (!tb || !p0 || p0.modoGizmo358 !== 'caixa') return f0.apply(this, arguments);
      try {
        if (!d._t358) { d.texto3d = Object.assign({}, p0); d._t358 = true; }   /* cópia: o objeto do mapa só muda ao concluir */
        const p = d.texto3d, ex = tb.ex0, ez = tb.ez0, bw = Math.max(0.05, d.largura / ex);
        p.boxWidth = +bw.toFixed(4);
        const bb = T3().bbox2D({ tipo: 'texto3d', texto3d: Object.assign({}, p, { escalaX: ex, escalaZ: ez }) }); if (!(bb.x0 <= bb.x1)) return f0.apply(this, arguments);
        const ox = -d.largura / 2 - bb.x0, oy = -d.profundidade / 2 - bb.y0, a = d.angulo || 0, c = Math.cos(a), s = Math.sin(a);
        return { x: d.x + (ox * c - oy * s), y: d.y + (ox * s + oy * c), escalaX: ex, escalaZ: ez };
      } catch (e) { return f0.apply(this, arguments); }
    };
    return true;
  }
  /* o objeto do painel aberto (2D ou 3D) */
  function objDoPainel(box) {
    const M = MV(), V = window.View3D, id = (box && box.dataset && box.dataset.entityId) || (M && M._selectedObjectId);
    const m2 = M && M._map && (M._map.objects || []).find((o) => o.id === id && o.tipo === 'texto3d'); if (m2) return m2;
    const v3 = V && V._map && (V._map.objects || []).find((o) => o.tipo === 'texto3d' && (o.id === id || (V._selected && V._selected.id === o.id))); return v3 || null;
  }
  function gravar(o, novo) {
    const T = T3(); const dims = T.dimsFor(novo); const ids = o.id;
    [MV() && MV()._map, window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData].forEach((m) => { const x = m && (m.objects || []).find((q) => q.id === ids); if (x) { x.texto3d = JSON.parse(JSON.stringify(novo)); Object.assign(x, dims); } });
    try { const M = MV(); if (M && M._map && M._map.objects.some((q) => q.id === ids)) { M._saveMap && M._saveMap('Texto'); M._redrawDirty = true; } } catch (e) { /* ignora */ }
    try { const V = window.View3D, E = V && V._engine; if (E && E.rebuildObjectIncremental && V._container && V._container.isConnected) { const oe = ((E.mapData && E.mapData.objects) || []).find((q) => q.id === ids); if (oe) E.rebuildObjectIncremental(oe); } } catch (e) { /* ignora */ }
  }
  function desesticar(o, tudo) {
    const p = Object.assign({}, o.texto3d || {}), ex = +p.escalaX > 0 ? +p.escalaX : 1, ez = +p.escalaZ > 0 ? +p.escalaZ : 1;
    if (tudo) { delete p.escalaX; delete p.escalaZ; } else { p.escalaX = ez; p.escalaZ = ez; }
    if (Math.abs(ex - (p.escalaX || 1)) < 1e-6 && Math.abs(ez - (p.escalaZ || 1)) < 1e-6) { try { Utils.toast('O texto já está sem esticar.', { type: 'info' }); } catch (e) { /* ignora */ } return false; }
    gravar(o, p); try { Utils.toast(tudo ? '↺ Texto de volta ao tamanho e ao aspecto originais.' : '↺ Texto sem esticar (largura das letras proporcional à altura).', { type: 'ok' }); } catch (e) { /* ignora */ }
    return true;
  }
  function painel() {
    document.querySelectorAll('#obj-t3d').forEach((fs) => {
      if (fs.querySelector('.tg358')) return; const box = fs.closest('.map2d-props-panel, .map-panel') || fs.parentNode; const o = objDoPainel(box); if (!o) return;
      const p = o.texto3d || {}, ex = +p.escalaX > 0 ? +p.escalaX : 1, ez = +p.escalaZ > 0 ? +p.escalaZ : 1, esticado = Math.abs(ex - ez) > 1e-4;
      const d = document.createElement('div'); d.className = 'tg358'; d.style.cssText = 'display:flex;flex-direction:column;gap:5px;margin:6px 0;padding:6px 8px;border:1px solid rgba(124,255,178,.35);border-radius:8px;font-size:12px';
      d.innerHTML = '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><span style="opacity:.8">Gizmo redimensiona:</span>'
        + '<button type="button" class="btn sm ' + (p.modoGizmo358 === 'caixa' ? 'secondary' : '') + '" data-tg="esticar" title="Arrastar as alças estica as letras (como sempre)">↔ Esticar as letras</button>'
        + '<button type="button" class="btn sm ' + (p.modoGizmo358 === 'caixa' ? '' : 'secondary') + '" data-tg="caixa" title="Arrastar as alças só muda a caixa: a largura dela vira a largura da quebra de linha e o texto se reacomoda, sem deformar as letras">▭ Só a caixa (quebra de linha)</button></div>'
        + '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><button type="button" class="btn sm secondary" data-tg="desesticar" title="Volta ao aspecto sem esticar: a largura das letras fica proporcional à altura atual. Shift + clique: volta também ao tamanho original."' + (esticado || ex !== 1 ? '' : ' disabled') + '>↺ Desesticar (aspecto original)</button>'
        + '<span style="opacity:.65">' + (esticado ? 'esticado: ' + Math.round(ex / ez * 100) + ' % na largura' : 'sem esticar') + '</span></div>';
      const ref = fs.querySelector('.quebra354'); if (ref) ref.after(d); else fs.prepend(d);
      d.querySelectorAll('[data-tg]').forEach((b) => b.addEventListener('click', (e) => {
        const ob = objDoPainel(box) || o, k = b.dataset.tg;
        if (k === 'desesticar') { if (desesticar(ob, e.shiftKey)) d.remove(); return; }
        const q = Object.assign({}, ob.texto3d || {});
        if (k === 'caixa') { q.modoGizmo358 = 'caixa'; if (!(+q.boxWidth > 0)) { const larg = Math.max(0.2, ((ob.largura || 1) / (+q.escalaX > 0 ? +q.escalaX : 1)) / 2); q.boxWidth = +larg.toFixed(2); } }
        else delete q.modoGizmo358;
        gravar(ob, q); d.remove();
        try { const bw = box.querySelector('[data-t3d="boxWidth"]'); if (bw && k === 'caixa') bw.value = q.boxWidth; const cb = box.querySelector('.quebra354 input'); if (cb && k === 'caixa') cb.checked = true; } catch (er) { /* ignora */ }
        try { Utils.toast(k === 'caixa' ? '▭ O gizmo agora só muda a caixa da quebra de linha.' : '↔ O gizmo volta a esticar as letras.', { type: 'ok' }); } catch (er) { /* ignora */ }
      }));
    });
  }
  setInterval(() => { try { instalarPose(); painel(); } catch (e) { /* ignora */ } }, 600);
  window.TextoGizmo358 = { desesticar, instalarPose };
})();
