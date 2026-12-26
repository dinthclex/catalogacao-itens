/* js/galeria-selecionar-objeto.js — [334ª] "✅ Selecionar este objeto" na janela grande da Galeria (window.GaleriaSelecionar334).
 *
 * Pedido (verbatim): "Na janela 'Ferramentas', em 'Objetos', em 'Acessar modelos', no modo 'Galeria', ao clicar em um dos objetos que
 * aparecem, além das opções 'Apresentação', 'Ver em 3D', Documentação' e 'Fechar', deve aparecer 'Selecionar este objeto'. Ao clicar neste
 * novo botão, o objeto fica selecionado, naquele tipo ou modelo específico, para poder ser colocado no mapa 2D. Deve aparecer apenas uma
 * mensagem de notificação informando o objeto selecionado, a janela deve continuar sendo exibida, não fechar após o clique no botão."
 *
 *   • Objeto do catálogo: vira o objeto da ferramenta Objetos (MapView._objectStampType) com aquele Modelo (_objectStampModelo).
 *   • Porta / Janela da galeria (as peças das ferramentas do 2D): a ferramenta Porta/Janela passa a colocar AQUELE tipo
 *     (MapView._tipoNovaPeca334 — as medidas do tipo vêm junto); ao voltar para o mapa, a ferramenta certa já fica ativa.
 *   • Só um aviso ("✅ Selecionado: …"); a janela continua aberta. Com o mapa 2D na tela (Workspace), a ferramenta já é trocada na hora.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  let ultimo = null;   /* { tipo, modelo, titulo } do último cartão clicado */
  document.addEventListener('click', (e) => {
    const c = e.target && e.target.closest && e.target.closest('.gm-card[data-chave]'); if (!c) return;
    const [tipo, modelo] = String(c.dataset.chave).split('|'); const t = c.querySelector('div[style*="font-weight:600"]');
    ultimo = { tipo, modelo: modelo || '', titulo: ((t && t.textContent) || tipo) + (c.title && c.title !== (t && t.textContent) ? ' — ' + c.title : '') };
  }, true);
  const mapaNaTela = () => { const M = window.MapView; return !!(M && M._renderer && M._renderer.canvas && M._renderer.canvas.isConnected); };
  /** [337ª] arma a ferramenta Objetos com o tipo/modelo guardados (o _ativarBotaoFerramenta zera o modelo do tipo: ele é reposto depois) */
  function armarObjeto(M) {
    const t = M._objectStampType; if (!t) return; const md = M._objectStampModelo && M._objectStampModelo[t];
    try { M._ativarBotaoFerramenta('obj:' + t); } catch (e) { /* ignora */ }
    if (md) M._objectStampModelo = Object.assign({}, M._objectStampModelo || {}, { [t]: md });
    /* [359ª] "deve fazer com que fique como se o objeto estivesse ativado na janela 'Ferramentas'->'Objetos'. De modo que, fechando a galeria,
       o ghost do objeto selecionado já fique aparecendo." — a janela Objetos não fecha mais: fica aberta com o item marcado (como um clique nela) */
    try { const el = M._objectPickerEl; if (el) el.querySelectorAll('.map-obj-pick-item[data-key]').forEach((b) => b.classList.toggle('active', b.dataset.key === t)); } catch (e) { /* ignora */ }
    try { M._updateToolCtx && M._updateToolCtx(); } catch (e) { /* ignora */ } M._redrawDirty = true;
  }
  /** [359ª] no "🧭 Modo Navegação" as ferramentas de edição ficam travadas (MapView._setPTool recusa) — por isso, selecionado na galeria, o
   *  objeto ficava escolhido mas a ferramenta não armava e o ghost não aparecia. Agora passa para o Modo Desenho, como ao escolher na janela. */
  function sairDaNavegacao(M) { if (M && M._navMode && typeof M._toggleNavMode === 'function') { try { M._toggleNavMode(); return true; } catch (e) { /* ignora */ } } return false; }
  function selecionar(sel) {
    const M = window.MapView; if (!M) return;
    const peca = sel.modelo && sel.modelo.indexOf('ferr:') === 0 ? { kind: sel.tipo, tipo: sel.modelo.slice(5) } : null;
    const saiu = mapaNaTela() && sairDaNavegacao(M);   /* [359ª] */
    if (peca) {
      M._tipoNovaPeca334 = Object.assign({}, M._tipoNovaPeca334 || {}, { [peca.kind]: peca.tipo }); M._pendente334 = peca.kind;
      if (mapaNaTela()) { try { M._ativarBotaoFerramenta(peca.kind); } catch (e) { /* ignora */ } }
    } else {
      M._objectStampType = sel.tipo; M._objectGhostAngulo = 0;
      if (sel.modelo) M._objectStampModelo = Object.assign({}, M._objectStampModelo || {}, { [sel.tipo]: sel.modelo });
      M._pendente334 = 'objects';
      if (mapaNaTela()) { try { armarObjeto(M); } catch (e) { /* ignora */ } }
    }
    try { Utils.toast('✅ Selecionado: ' + sel.titulo + ' — clique no mapa 2D para colocar.' + (saiu ? ' (passou para o ✏️ Modo Desenho)' : ''), { type: 'ok', duration: 3200 }); } catch (e) { /* ignora */ }
  }
  /* o botão entra na janela grande assim que ela aparece */
  new MutationObserver(() => {
    const f = document.getElementById('gm-fechar'); if (!f || f.parentNode.querySelector('#gm-selecionar') || !ultimo) return;
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm'; b.id = 'gm-selecionar'; b.textContent = '✅ Selecionar este objeto';
    b.title = 'Deixa este objeto (neste tipo/modelo) escolhido para colocar no mapa 2D — a janela continua aberta';
    const sel = Object.assign({}, ultimo); b.onclick = (e) => { e.stopPropagation(); selecionar(sel); };
    f.parentNode.insertBefore(b, f);
  }).observe(document.body, { childList: true });

  /* a ferramenta Porta/Janela coloca o tipo escolhido na galeria (com as medidas dele) */
  function instalar() {
    const Mp = window.Mapping, M = window.MapView; if (!Mp || !M) return false; if (Mp._sel334) return true; Mp._sel334 = true;
    ['addDoor', 'addWindow'].forEach((fn) => {
      const f0 = Mp[fn]; if (typeof f0 !== 'function') return; const kind = fn === 'addDoor' ? 'porta' : 'janela';
      Mp[fn] = function (map, x, y, extra) {
        const t = M._tipoNovaPeca334 && M._tipoNovaPeca334[kind];
        if (t && M._ptool === kind && (!extra || !('tipo' in extra))) {
          let pr = {}; try { pr = kind === 'porta' ? ((window.MetalDoors && MetalDoors.presetDe && MetalDoors.presetDe(t)) || {}) : Object.assign({}, ((window.WINDOW_TYPES || {})[t] || {}).preset || {}); } catch (e) { pr = {}; }
          const ex = Object.assign({}, pr, extra || {}, { tipo: t }); if (kind === 'janela' && extra && extra.alturaPeitoril != null) ex.alturaPeitoril = extra.alturaPeitoril;
          return f0.call(this, map, x, y, ex);
        }
        return f0.apply(this, arguments);
      };
    });
    /* ao voltar do "Acessar modelos" para o mapa: a ferramenta do que foi escolhido */
    /* [337ª] "'Selecionar este objeto' deve deixar o objeto pronto para clicar e inserir na grade 2D" — o objeto do catálogo também: ao voltar para o mapa a
     *  ferramenta Objetos fica armada com o tipo e o modelo escolhidos (antes só porta/janela voltavam com a ferramenta) */
    const m0 = M.mountAfterModelos3D; if (typeof m0 === 'function') M.mountAfterModelos3D = async function () { const r = await m0.apply(this, arguments); try { const k = this._pendente334; this._pendente334 = null; if (k) sairDaNavegacao(this); if (k === 'porta' || k === 'janela') this._setPTool(k); else if (k === 'objects') armarObjeto(this); } catch (e) { /* ignora */ } return r; };
    /* [377ª] "Testei com o novo objeto 'janela 19' [...] porém não ficou selecionado" — CAUSA: ao fechar "Acessar modelos" aberto por cima do mapa, o
       mapa sempre voltava para a ferramenta Objetos, desfazendo a ferramenta Janela (ou Porta) que o botão tinha acabado de escolher. */
    const c0 = M._closeAcessarModelosConfinado; if (typeof c0 === 'function') M._closeAcessarModelosConfinado = function () {
      const k = this._pendente334, r = c0.apply(this, arguments);
      try { if (k) { this._pendente334 = null; sairDaNavegacao(this); } if (k === 'porta' || k === 'janela') { this._setPTool(k); this._closeObjectPickerPanel && this._closeObjectPickerPanel(false); this._updateToolCtx && this._updateToolCtx(); } else if (k === 'objects') armarObjeto(this); this._redrawDirty = true; } catch (e) { console.warn('[377ª] ferramenta escolhida na Galeria', e); }
      return r;
    };
    return true;
  }
  (function tentar(n) { if (!instalar() && n < 80) setTimeout(() => tentar(n + 1), 300); })(0);
  /* [337ª] "A notificação aparece por baixo da janela do objeto; deve aparecer por cima." — com a janela grande da Galeria aberta (z-index 99999) os avisos
   *  sobem acima dela */
  (function css() { if (document.getElementById('gm337-css')) return; const st = document.createElement('style'); st.id = 'gm337-css'; st.textContent = 'body.galeria374 #toast-host{z-index:100050}body.apres374 #toast-host{z-index:100050}';   /* [374ª A] sem :has() no <body> (classes de js/app-374.js) */ document.head.appendChild(st); })();

  /* [337ª] "O cabeçalho do mapa 2D deve permitir escolher o tipo/modelo do objeto (para os que têm mais de um)." Os objetos com modelos já tinham o "Modelo"
   *  no cabeçalho; as ferramentas Porta e Janela ganham o "Tipo" (o mesmo da Galeria: a peça nasce naquele tipo, com as medidas dele). */
  function htmlTipoPeca(M, kind) {
    const TT = kind === 'porta' ? (window.DOOR_TYPES || {}) : (window.WINDOW_TYPES || {}), ks = Object.keys(TT); if (ks.length < 2) return '';
    if (kind === 'porta') ks.sort((a, b) => ((TT[a] && TT[a]._num329) || 999) - ((TT[b] && TT[b]._num329) || 999));
    const atual = (M._tipoNovaPeca334 && M._tipoNovaPeca334[kind]) || '', esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    return '<label class="map2d-toolctx-info" style="display:inline-flex;gap:4px;align-items:center" title="Tipo da próxima ' + kind + ' colocada (a já colocada muda o tipo no painel dela)">Tipo <select id="toolctx-peca337" style="max-width:240px">'
      + '<option value="">Padrão</option>' + ks.map((k) => '<option value="' + esc(k) + '"' + (k === atual ? ' selected' : '') + '>' + esc((TT[k] && TT[k].label) || k) + '</option>').join('') + '</select></label>';
  }
  (function instalarCab(n) {
    const M = window.MapView; if (!M || typeof M._updateToolCtx !== 'function') { if (n < 80) setTimeout(() => instalarCab(n + 1), 300); return; }
    if (M._cab337) return; M._cab337 = true; const u0 = M._updateToolCtx;
    M._updateToolCtx = function () {
      const r = u0.apply(this, arguments);
      try {
        const kind = this._ptool; if (kind !== 'porta' && kind !== 'janela') return r;
        const el = document.getElementById('map-toolctx'); if (!el || el.querySelector('#toolctx-peca337')) return r;
        const h = htmlTipoPeca(this, kind); if (!h) return r;
        const lab = el.querySelector('.map2d-toolctx-label'); if (!lab) return r; lab.insertAdjacentHTML('afterend', h);
        const sm = el.querySelector('#toolctx-peca337'); ['click', 'mousedown', 'pointerdown', 'keydown'].forEach((ev) => sm.addEventListener(ev, (e) => e.stopPropagation()));
        sm.addEventListener('change', (e) => { const v = e.target.value; this._tipoNovaPeca334 = Object.assign({}, this._tipoNovaPeca334 || {}); if (v) this._tipoNovaPeca334[kind] = v; else delete this._tipoNovaPeca334[kind]; this._redrawDirty = true; });
      } catch (e) { /* ignora */ }
      return r;
    };
  })(0);
  window.GaleriaSelecionar334 = { selecionar, armarObjeto, sairDaNavegacao };
})();
