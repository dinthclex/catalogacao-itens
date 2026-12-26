/* js/copiar-caracteristicas-365.js — [365ª rodada, lote 1] COPIAR E COLAR AS CARACTERÍSTICAS DE UM OBJETO (janela de propriedades, 2D e 3D).
 *
 * Pedido (verbatim): "Na janela de propriedade dos objetos, deve ser possível copiar todas as suas características para colar em outro objeto.
 * Observe a seguinte situação, um objeto Gabinete (de um tipo) tem os valores na 'Ficha do objeto' definidos, número de patrimônio e outras
 * características como rotação etc. Deve ser possível colar em outro objeto."
 *
 * O que faz: abaixo de "📋 Copiar este elemento" (que copia o OBJETO para colar um novo com Ctrl+V) entra a linha
 *   [🧬 Copiar características] [🧬 Colar características]
 *  • Copiar guarda TUDO do objeto, menos o que é a identidade/lugar dele: id, tipo, posição (X, Z, altura Y), andar, camada, grupo, a malha
 *    própria (customMesh) e os campos internos (_…). Vão: rotação, medidas, modelo, cor, contorno, material e texturas, opacidade, rugosidade,
 *    componentes/scripts, ficha (o.ficha350, rede), especificações, descrição, patrimônio (itemIds), histórico e o que mais o tipo tiver.
 *    Os campos que entram na cópia piscam em azul na janela.
 *  • Colar aplica no objeto desta janela (Ctrl+Z desfaz), reconstrói o 3D dele na hora e reabre a janela com os campos que MUDARAM piscando em
 *    verde (e o botão da Ficha marcado quando Especificações/Patrimônio/Histórico mudaram). Entre tipos diferentes, o Modelo só vai se o tipo
 *    de destino tiver um modelo com o mesmo nome; o resto vai igual.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const toast = (t, tipo) => { try { Utils.toast(t, { type: tipo || 'ok' }); } catch (e) { /* ignora */ } };
  const clone = (x) => (x == null ? x : JSON.parse(JSON.stringify(x)));
  /* identidade / lugar: nunca vão */
  const FORA = new Set(['id', 'tipo', 'x', 'y', 'elevacao', 'piso', 'layerId', 'grupoId', 'grupo', 'grupos', 'parentId', 'paiId', 'customMesh', 'criadoEm',
    'atualizadoEm', 'origemImport', 'vinculos', 'ligacoes', 'instaladoEm', 'rackId', 'rackU', 'pisoPoligono']);
  const CAMPOS_POS = ['obj-x', 'obj-y', 'obj-pos-y', 'obj-pos-yl', 'obj-piso', 'obj-camada', 'obj-origem-btn'];
  const CHAVE = 'caracteristicas365';
  let clip = null;
  const lerClip = () => { if (clip) return clip; try { const t = sessionStorage.getItem(CHAVE); if (t) clip = JSON.parse(t); } catch (e) { /* ignora */ } return clip; };
  const rotTipo = (t) => { try { return (window.Icons && Icons.labelForAnyKey && Icons.labelForAnyKey(t)) || t || ''; } catch (e) { return t || ''; } };
  const donoDe = (pn) => pn._ctxHist || ((window.View3D && View3D._container && View3D._container.contains(pn)) ? View3D : window.MapView);
  const objDe = (pn) => { const d = donoDe(pn), m = d && d._map; return m && (m.objects || []).find((o) => String(o.id) === pn.dataset.entityId); };

  function caracteristicas(o) {
    const c = {};
    Object.keys(o).forEach((k) => { if (FORA.has(k) || k.charAt(0) === '_') return; c[k] = clone(o[k]); });
    return c;
  }
  function modeloExiste(tipo, modelo) { try { const d = window.ObjDet && ObjDet.REG && ObjDet.REG[tipo]; return !!(d && d.modelos && d.modelos[modelo]); } catch (e) { return false; } }

  function copiar(pn) {
    const o = objDe(pn); if (!o) { toast('Não achei este objeto no mapa.', 'warn'); return; }
    clip = { origem: o.nome || rotTipo(o.tipo), tipo: o.tipo, dados: caracteristicas(o), quando: Date.now() };
    try { sessionStorage.setItem(CHAVE, JSON.stringify(clip)); } catch (e) { /* ignora */ }
    destacarPainel(pn, null, 'copiar');
    toast('🧬 Características de "' + clip.origem + '" copiadas (' + Object.keys(clip.dados).length + ' propriedades: rotação, medidas, modelo, cor, material, ficha, especificações, patrimônio, histórico…). Abra outro objeto e clique em 🧬 Colar características.');
    document.querySelectorAll('.cc365-colar').forEach((b) => { b.disabled = false; b.title = tituloColar(); });
  }
  const tituloColar = () => { const c = lerClip(); return c ? 'Cola aqui as características copiadas de "' + c.origem + '" (posição, andar, camada, tipo e malha deste objeto ficam). Ctrl+Z desfaz.' : 'Copie antes as características de outro objeto (🧬 Copiar características).'; };

  function colar(pn) {
    const c = lerClip(); if (!c) { toast('Copie antes as características de outro objeto.', 'warn'); return; }
    const dono = donoDe(pn), map = dono && dono._map, o = objDe(pn); if (!o || !map) return;
    const patch = clone(c.dados);
    let avisoModelo = '';
    if (c.tipo !== o.tipo && patch.modelo != null && !modeloExiste(o.tipo, patch.modelo)) { delete patch.modelo; avisoModelo = ' (o modelo ficou: "' + rotTipo(o.tipo) + '" não tem o modelo de "' + rotTipo(c.tipo) + '")'; }
    const antes = clone(o), mud = Object.keys(patch).filter((k) => JSON.stringify(o[k]) !== JSON.stringify(patch[k]));
    if (!mud.length) { toast('🧬 Nada mudou: este objeto já tem essas características.', 'info'); return; }
    const aplicar = (dados, substituir) => {
      if (substituir) { Object.keys(o).forEach((k) => { if (!FORA.has(k) && k.charAt(0) !== '_' && !(k in dados)) delete o[k]; }); }
      try { Mapping.updateObject(map, o.id, dados); } catch (e) { Object.assign(o, dados); }
      if (dados.especificacoes || dados.descricao != null) o.especModificadoEm = Date.now();
      try { dono._saveMap ? dono._saveMap() : DB.saveMap(map); } catch (e) { /* ignora */ }
      try { if (window.MapView && MapView._map === map && dono !== MapView) MapView._redrawDirty = true; } catch (e) { /* ignora */ }
      try { const V = window.View3D; if (V && V._map === map && V._engine && V._engine.rebuildObjectIncremental) V._engine.rebuildObjectIncremental(o); } catch (e) { console.warn('[365] colar: 3D', e); }
    };
    aplicar(patch, false);
    const depois = caracteristicas(o), antesC = caracteristicas(antes);
    try { History.push({ label: '🧬 colar características em ' + (o.nome || rotTipo(o.tipo)), undo: () => { aplicar(antesC, true); reabrir(dono, o, null); }, redo: () => { aplicar(depois, true); reabrir(dono, o, mud); } }); } catch (e) { /* ignora */ }
    reabrir(dono, o, mud);
    toast('🧬 ' + mud.length + ' característica(s) de "' + c.origem + '" coladas' + avisoModelo + ' — campos alterados em verde. Ctrl+Z desfaz.');
  }
  async function reabrir(dono, o, mud) {
    let pn = null;
    try {
      if (window.MapView && dono === MapView) pn = await MapView._openObjectPanel(o);
      else if (dono && dono._openObjectProperties3D) pn = await dono._openObjectProperties3D(o);
    } catch (e) { /* ignora */ }
    if (!mud) return;
    setTimeout(() => { const p = (pn && pn.isConnected) ? pn : [...document.querySelectorAll('.map2d-props-panel[data-panel-type="object"]')].find((x) => x.dataset.entityId === String(o.id)); if (p) destacarPainel(p, mud, 'colar'); }, 450);
  }

  /* destaques (o CSS das animações é o mesmo da ficha: janelas-objeto.js, cp365c/cp365v) */
  function garantirCss() {
    if (document.getElementById('css-cp365')) return; const st = document.createElement('style'); st.id = 'css-cp365';
    st.textContent = '@keyframes cp365c{0%{background:rgba(59,130,246,.55);box-shadow:0 0 0 2px #3b82f6}70%{background:rgba(59,130,246,.22);box-shadow:0 0 0 2px rgba(59,130,246,.6)}100%{background:transparent;box-shadow:0 0 0 0 transparent}}'
      + '@keyframes cp365v{0%{background:rgba(34,197,94,.6);box-shadow:0 0 0 2px #22c55e}70%{background:rgba(34,197,94,.25);box-shadow:0 0 0 2px rgba(34,197,94,.6)}100%{background:transparent;box-shadow:0 0 0 0 transparent}}'
      + '.cp365-copiar{animation:cp365c 2.4s ease-out 1;border-radius:4px}.cp365-colar{animation:cp365v 2.8s ease-out 1;border-radius:4px}';
    document.head.appendChild(st);
  }
  const ALIAS = { angulo: ['obj-angulo'], cor: ['obj-cor'], corContorno: ['obj-cor-contorno'], modelo: ['obj-od-modelo'], nome: ['obj-nome'], classes: ['obj-classes'], largura: ['obj-largura'], profundidade: ['obj-profundidade'],
    altura: ['obj-altura'], rugosidade: ['obj-rugosidade'], metalico: ['obj-metalico'], opacidade: ['obj-opacidade'], textura: ['obj-textura-input'], material: ['obj-mat284'], descricao: ['obj-espec-descricao'] };
  function destacarPainel(pn, mud, modo) {
    garantirCss(); const cls = 'cp365-' + modo, alvos = new Set();
    if (!mud) {
      pn.querySelectorAll('input:not([type=hidden]), select, textarea').forEach((el) => { if (CAMPOS_POS.indexOf(el.id) >= 0 || el.closest('.bib296, details:not([open])')) return; if (!el.getClientRects().length) return; alvos.add(el.closest('label, .map-panel-field, .row') || el); });
      pn.querySelectorAll('.jo346 button, #obj-hist-input, .map-panel-historico').forEach((el) => alvos.add(el));
    } else {
      mud.forEach((k) => {
        (ALIAS[k] || ['obj-' + k]).forEach((id) => { const el = pn.querySelector('#' + id); if (el) alvos.add(el.closest('label, .map-panel-field, .row') || el); });
        if (/^(especificacoes|itemIds|historico|ficha350|rede)$/.test(k)) { const b = pn.querySelector('.jo346 button'); if (b) alvos.add(b); }
      });
      if (!alvos.size) { const b = pn.querySelector('.cc365-linha'); if (b) alvos.add(b); }
    }
    CAMPOS_POS.forEach((id) => { const el = pn.querySelector('#' + id); if (el) alvos.delete(el.closest('label, .map-panel-field, .row') || el); });
    alvos.forEach((el) => { el.classList.remove('cp365-copiar', 'cp365-colar'); void el.offsetWidth; el.classList.add(cls); setTimeout(() => el.classList.remove(cls), 3000); });
    return alvos.size;
  }

  /* a linha de botões, em toda janela de propriedades de OBJETO (2D e 3D) */
  function rodar() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="object"]').forEach((pn) => {
      if (!pn.isConnected || !pn.dataset.entityId) return;
      let lin = pn.querySelector(':scope > .cc365-linha');
      if (lin) { const b = lin.querySelector('.cc365-colar'); if (b && b.disabled === !!lerClip()) { b.disabled = !lerClip(); b.title = tituloColar(); } return; }
      lin = document.createElement('div'); lin.className = 'cc365-linha'; lin.style.cssText = 'display:flex;gap:4px;margin:4px 8px 0;';
      lin.innerHTML = '<button type="button" class="btn secondary sm cc365-copiar" style="flex:1" title="Copia todas as características deste objeto (rotação, medidas, modelo, cor, material, ficha, especificações, patrimônio, histórico…). Posição, andar, camada, tipo e malha ficam de fora.">🧬 Copiar características</button>'
        + '<button type="button" class="btn secondary sm cc365-colar" style="flex:1">🧬 Colar características</button>';
      const bc = lin.querySelector('.cc365-colar'); bc.disabled = !lerClip(); bc.title = tituloColar();
      ['pointerdown', 'mousedown'].forEach((t) => lin.addEventListener(t, (e) => e.stopPropagation()));
      lin.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; e.stopPropagation(); if (b.classList.contains('cc365-copiar')) copiar(pn); else colar(pn); });
      const ref = pn.querySelector(':scope > .pp329-copiar') || pn.firstElementChild;
      if (ref && ref.nextSibling) pn.insertBefore(lin, ref.nextSibling); else pn.appendChild(lin);
    });
  }
  setInterval(rodar, 400); if (window.AoPainel332) { try { AoPainel332(rodar); } catch (e) { /* ignora */ } }

  window.CopiarCaracteristicas365 = { copiar, colar, caracteristicas, lerClip, destacarPainel };
})();
