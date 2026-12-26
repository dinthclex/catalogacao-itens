/* =====================================================================================================================
 * js/clipboard-abas.js — [288ª rodada, 25/10/2026] COPIAR E COLAR ENTRE ABAS (e navegadores), PELA ÁREA DE TRANSFERÊNCIA.
 *
 * Pedido: "Copiar e colar entre abas, passando para a área de transferência."
 *   • Ctrl+C / Ctrl+X no mapa 2D continua enchendo o clipboard do app e, além disso, grava um "pacote" JSON:
 *       – na área de transferência do sistema (texto) — serve para outra aba, outra janela e até outro navegador;
 *       – no localStorage (mesma origem) — outra aba do app pega mesmo se a área de transferência do sistema estiver bloqueada.
 *   • Ctrl+V: vale o que foi copiado POR ÚLTIMO, em qualquer aba. O evento nativo 'paste' traz o texto sem pedir permissão; se o texto for
 *     um pacote do app mais novo que o da aba, ele é adotado e colado (imagem copiada de fora continua colando como antes).
 *   • Vindo de outra aba, tudo é colado como CÓPIA (ids novos, mesmo que lá tenha sido "recortar") e na camada ativa daqui.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MV = window.MapView; if (!MV) return;
  const MARCA = 'catalogacao-clipboard-288', LS = 'clipboardMapa288';
  const ABA = 'aba_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'ok', duration: 2400 }); } catch (e) { /* ignora */ } };

  /* [367ª] "ao colar em outra aba do navegador (aberta no app também), as escavações e blocos não foram junto": o pacote só levava os
     elementos; o terreno da caixa copiada (js/copiar-terreno-360.js — CT.dados, capturado de 300 em 300 ms) ficava na aba de origem. Agora
     o terreno é capturado na hora do copiar e vai dentro do pacote; a aba que adota o pacote passa a ter o mesmo terreno para o Ctrl+V. */
  function terrenoDe(M) {
    const C = window.CopiarTerreno360; if (!C || !C.CT) return null;
    try { C.vigiar(); } catch (e) { /* ignora */ }
    const P = C.CT.dados; if (!P || !(C.temTerreno ? C.temTerreno(P) : true) || (P.clipRef && P.clipRef !== M._clipboard)) return null;
    const o = Object.assign({}, P); delete o.clipRef; try { return JSON.parse(JSON.stringify(o)); } catch (e) { return null; }
  }
  function pacote(M) {
    return { tipo: MARCA, versao: 1, t: M._clipboardT288 || Date.now(), aba: ABA, mapaId: M._map && M._map.id, mapaNome: M._map && M._map.nome, vista: M._clipboardVista || null,
      entradas: (M._clipboard || []).filter((e) => e.kind !== 'itemPin').map((e) => ({ kind: e.kind, id: e.id, ordem: e.ordem, data: e.data })), terreno: terrenoDe(M) };
  }
  function lerPacote(txt) { try { const j = typeof txt === 'string' ? JSON.parse(txt) : txt; return j && j.tipo === MARCA && Array.isArray(j.entradas) ? j : null; } catch (e) { return null; } }
  async function escreverSistema(txt) {
    try { if (navigator.clipboard && navigator.clipboard.writeText) { await navigator.clipboard.writeText(txt); return true; } } catch (e) { /* cai no plano B */ }
    try {   /* plano B: textarea temporária + execCommand('copy') (ainda dentro do gesto do Ctrl+C) */
      const ta = document.createElement('textarea'); ta.value = txt; ta.setAttribute('readonly', ''); ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
      const ant = document.activeElement; document.body.appendChild(ta); ta.select(); const ok = document.execCommand('copy'); ta.remove(); try { ant && ant.focus && ant.focus(); } catch (e) { /* ignora */ } return ok;
    } catch (e) { return false; }
  }
  /** adota um pacote de outra aba como clipboard do app (cópia, camada ativa) */
  function adotar(M, p) {
    if (!p || p.aba === ABA || !(p.t > (M._clipboardT288 || 0)) || !p.entradas.length) return false;
    M._clipboard = p.entradas.map((e) => ({ kind: e.kind, id: e.id, fromCut: false, ordem: e.ordem == null ? null : e.ordem, data: JSON.parse(JSON.stringify(e.data)) }));
    M._clipboardT288 = p.t; M._clipboardVista = p.vista || null;
    M._clipboardCamadaAtiva = '__outra_aba_288__';   /* camadaMudou = true → cola na camada ativa desta aba */
    M._clipboardOrigem288 = p.mapaNome || 'outra aba';
    try { const C = window.CopiarTerreno360; if (C && C.CT) { C.CT.ultimoClip = M._clipboard; C.CT.dados = p.terreno ? Object.assign(JSON.parse(JSON.stringify(p.terreno)), { clipRef: M._clipboard }) : null; } } catch (e) { /* ignora */ }   /* [367ª] terreno junto */
    try { M._updateTopbarMapaState && M._updateTopbarMapaState(); } catch (e) { /* ignora */ }
    return true;
  }
  function doLocal(M) { try { return adotar(M, lerPacote(localStorage.getItem(LS))); } catch (e) { return false; } }

  /** [359ª] publica o clipboard do app como o mais novo (relógio + localStorage + área de transferência do sistema) — usado também pelo
   *  copiar/recortar do Ver em 3D (js/edicao-3d-selecao.js). Pedido: "o colar (no mapa 2D) acaba por não colar o que foi recortado por último
   *  no 'Ver em 3D', mas sim alguma outra coisa que foi copiada do próprio mapa 2D." — CAUSA: o 3D enchia MapView._clipboard sem marcar a hora
   *  nem gravar o pacote; no Ctrl+V o 2D achava o pacote antigo do 2D (localStorage/área de transferência, gravado antes de um recarregar da
   *  página — com outra "aba" no carimbo) "mais novo" que o do 3D (hora 0) e o adotava no lugar dele. */
  function publicar(M) {
    try {
      if (!M || !M._clipboard || !M._clipboard.length) return false;
      M._clipboardT288 = Date.now(); M._clipboardOrigem288 = null;
      const txt = JSON.stringify(pacote(M));
      try { localStorage.setItem(LS, txt); } catch (e) { /* grande demais */ }
      escreverSistema(txt); return true;
    } catch (e) { return false; }
  }
  /* copiar/recortar: + área de transferência do sistema + localStorage */
  const c0 = MV._clipboardCutOrCopy;
  MV._clipboardCutOrCopy = async function (mode) {
    const antes = this._clipboard;
    const r = await c0.apply(this, arguments);
    try {
      if (this._clipboard && this._clipboard.length && this._clipboard !== antes) {
        this._clipboardT288 = Date.now(); this._clipboardOrigem288 = null;
        const txt = JSON.stringify(pacote(this));
        try { localStorage.setItem(LS, txt); } catch (e) { /* grande demais (imagens embutidas) — fica só a área de transferência */ }
        escreverSistema(txt);
      }
    } catch (e) { console.warn('[Clipboard 288]', e); }
    return r;
  };
  /* Ctrl+V: espera o evento nativo 'paste' (traz o texto da área de transferência sem pedir permissão); sem ele em 250 ms, cola o do app */
  const k0 = MV._onClipboardKeyDown;
  MV._onClipboardKeyDown = function (e) {
    try {
      const el = document.activeElement, editando = el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable);
      if (!editando && (e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key || '').toLowerCase() === 'v' && !(this._organizeIsOpen && this._organizeIsOpen())) {
        doLocal(this);
        this._esperandoColarNativo = Date.now();
        clearTimeout(this._colarTimer288);
        if (this._clipboard && this._clipboard.length) this._colarTimer288 = setTimeout(() => { this._colarTimer288 = null; this._clipboardPaste(); }, 250);
        return;   /* sem preventDefault: o navegador dispara 'paste' */
      }
    } catch (er) { /* ignora */ }
    return k0.apply(this, arguments);
  };
  const p0 = MV._onPasteNativo;
  MV._onPasteNativo = async function (e) {
    const el = document.activeElement; if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.isContentEditable)) return p0.apply(this, arguments);
    if (this._colarTimer288) { clearTimeout(this._colarTimer288); this._colarTimer288 = null; }
    try {
      const txt = e.clipboardData && e.clipboardData.getData && e.clipboardData.getData('text/plain'), p = txt && txt.indexOf(MARCA) >= 0 ? lerPacote(txt) : null;
      if (p && adotar(this, p)) { e.preventDefault(); this._clipboardPaste(); toast('📋 Colado de "' + (p.mapaNome || 'outra aba') + '" (' + p.entradas.length + ' elemento' + (p.entradas.length === 1 ? '' : 's') + ').'); return; }
      if (p && p.aba === ABA && this._clipboard && this._clipboard.length) { e.preventDefault(); this._clipboardPaste(); return; }   /* o próprio pacote desta aba */
    } catch (er) { console.warn('[Clipboard 288]', er); }
    return p0.apply(this, arguments);
  };
  /* outra aba copiou: avisa de leve (o Ctrl+V daqui já vai colar o mais novo) */
  window.addEventListener('storage', (ev) => {
    if (ev.key !== LS || !ev.newValue) return; const p = lerPacote(ev.newValue); if (!p || p.aba === ABA) return;
    try { if (MV._map && MV._container && MV._container.isConnected) toast('📋 Copiado em outra aba (' + p.entradas.length + ') — Ctrl+V cola aqui.'); } catch (e) { /* ignora */ }
  });
  window.ClipboardAbas288 = { ABA, pacote, lerPacote, adotar, publicar, MARCA, LS };
})();
