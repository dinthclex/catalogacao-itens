/* =====================================================================================================================
 * js/ferramentas-cabecalho-365.js — [365ª rodada, lote 8] CABEÇALHO DA FERRAMENTA ATUAL NO MAPA 2D (window.FerrCab365)
 *
 * Pedido: "Na janela 'Ferramentas', ao se clicar em um botão, por exemplo Porta, no cabeçalho (na linha 3) aparece o ícone da porta, um traço
 * vertical, o ícone da porta novamente e o nome do botão [...] não em todos eles. Nos que isso não acontece são: 'Piso', 'Apagar', 'Câmera',
 * 'Adicionar Orb', 'PC', 'Escritório', 'Exportar o mapa em 3D', 'Mundo', 'Mapa em texto', 'Assar', 'Rede elétrica', 'Setores', 'Montar',
 * 'Montar simples', 'Extensões', 'Editor de prédios' e 'Mapa simples'. Quando se clica no botão 'Texto', deveria aparecer o ícone e nome do
 * botão, 'Texto'. Porém, aparece 'Objetos' [...] cada botão da janela 'Ferramentas', ao ser clicado deve ser destacado e aparecer na 4ª linha
 * [...] Muitos botões [...] se foi clicado antes o botão 'Objetos', é o botão 'Objetos' que fica selecionado. Não deveria ser assim."
 *
 * Causas e o que muda:
 *  • A linha 3 (#tbm-tool + traço + #map-toolctx) só tinha "ícone nome" nas ferramentas que montam a sua barra própria no _updateToolCtx; as
 *    demais ficavam sem rótulo (Piso, Apagar) ou mantinham o da ferramenta anterior (as que abrem uma janela não trocam a ferramenta de desenho).
 *    Agora TODA ferramenta tem o mesmo padrão: ícone | ícone + nome (azul) + a descrição curta; o ícone do #tbm-tool acompanha.
 *  • "Texto" é o objeto Texto 3D carimbado pela ferramenta Objetos: o destaque era recalculado ANTES de o tipo carimbado mudar — por isso
 *    "Texto" acendia "Objetos" e, no clique seguinte em "Objetos", acendia "Texto" (um clique atrasado). O destaque e o cabeçalho agora são
 *    refeitos depois da troca, e o rótulo mostra 🔤 Texto.
 *  • Botões que abrem uma tela/janela (Câmera, Adicionar orb, PC, Escritório, Exportar, Mundo, Mapa em texto, Assar, Rede elétrica, Setores,
 *    Montar, Montar simples, Extensões, Editor de prédios, Mapa simples…): ao clicar, ESTE botão fica destacado (o de desenho anterior apaga) e
 *    aparece nas linhas 3 e 4, até um clique no mapa (a ferramenta de desenho volta a valer e a acender) ou em outro botão.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.FerrCab365) return;
  const MV = () => window.MapView;
  let acao = null;   /* { id, quando } — botão de ação (não troca a ferramenta de desenho) destacado agora */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function defDe(id) {
    const M = MV(); if (!M) return null; let d = (M.PTOOLS || []).find((t) => t.id === id);
    if (!d && M._ptoolDefExtra) { try { d = M._ptoolDefExtra(id); } catch (e) { /* ignora */ } }
    if (!d) { const b = document.querySelector('[data-ptool="' + (window.CSS && CSS.escape ? CSS.escape(id) : id) + '"]'); if (b) d = { id, icon: (b.querySelector('svg') ? b.querySelector('svg').outerHTML : (b.textContent || '').trim().split(/\s+/)[0]), label: (b.getAttribute('aria-label') || b.title || b.textContent || id).split(/[:—]/)[0].trim(), title: b.title || '' }; }
    return d;
  }
  const iconeHtml = (d) => { const i = d && d.icon; if (!i) return ''; return /^\s*</.test(String(i)) ? '<span class="fc365-ic" style="display:inline-flex;width:16px;height:16px;vertical-align:-3px">' + i + '</span>' : esc(i); };
  /** id do botão que representa a ferramenta atual (Texto 3D carimbado = 'texto') */
  function idAtual() { const M = MV(); if (!M) return null; if (M._ptool === 'objects' && M._objectStampType === 'texto3d') return 'texto'; return M._ptool; }
  const todosBotoes = () => document.querySelectorAll('.map2d-ptool-btn[data-ptool], [data-ptool].map2d-ptool-btn, #map-toolsidebar [data-ptool]');
  function realce() {
    const M = MV(); if (!M || !M._ptoolBtnIsActive) return;
    todosBotoes().forEach((b) => {
      const id = b.dataset.ptool, ehAcao = !!(acao && acao.id === id);
      b.classList.toggle('active', ehAcao || (!acao && M._ptoolBtnIsActive(id)));
      b.classList.toggle('fc365-acao', ehAcao);
    });
  }
  /** linha 3 (ícone | ícone + nome) e a descrição da 4ª linha para qualquer ferramenta */
  function linha3() {
    const M = MV(); if (!M || M._navMode) return; const ctx = document.getElementById('map-toolctx'), tb = document.getElementById('tbm-tool'); if (!ctx) return;
    const id = acao ? acao.id : idAtual(), d = defDe(id); if (!d) return;
    if (tb) { const h = iconeHtml(d); if (h && (tb.dataset.fc365 !== id || tb.dataset.fc365h !== tb.innerHTML)) { tb.innerHTML = h; tb.dataset.fc365 = id; tb.dataset.fc365h = tb.innerHTML; tb.title = 'Ferramenta atual: ' + (d.label || id) + ' — toque pra trocar'; } }
    const nome = (d.label || id), info = String(d.title || '').replace(/^[^:—]*[:—]\s*/, '').replace(/\s+/g, ' ').trim();
    let lab = ctx.querySelector(':scope > .map2d-toolctx-label');
    if (acao || id === 'texto') {   /* ação ou Texto: o rótulo é DESTE botão (o _updateToolCtx deixou o da ferramenta de desenho / de Objetos) */
      const html = '<span class="map2d-toolctx-label" data-fc365="1">' + iconeHtml(d) + ' ' + esc(nome) + '</span>' + (info ? '<span class="map2d-toolctx-info" data-fc365="1">' + esc(info) + '</span>' : '');
      if (ctx.dataset.fc365 !== id + '|' + (acao ? 'a' : 't')) { if (acao) ctx.innerHTML = html; else { if (lab) lab.outerHTML = html.split('</span>')[0] + '</span>'; else ctx.insertAdjacentHTML('afterbegin', html); const inf = ctx.querySelector(':scope > .map2d-toolctx-info:not([data-fc365])'); if (inf && /objeto/i.test(inf.textContent) && info) inf.textContent = info; } ctx.dataset.fc365 = id + '|' + (acao ? 'a' : 't'); }
      return;
    }
    delete ctx.dataset.fc365;
    if (!lab || lab.dataset.c363) { if (lab) lab.remove(); ctx.insertAdjacentHTML('afterbegin', '<span class="map2d-toolctx-label" data-fc365="1">' + iconeHtml(d) + ' ' + esc(nome) + '</span>'); }
    if (!ctx.querySelector(':scope > .map2d-toolctx-info') && info) ctx.insertAdjacentHTML('beforeend', '<span class="map2d-toolctx-info" data-fc365="1">' + esc(info) + '</span>');
    ctx.classList.remove('map2d-toolctx-empty');
  }
  function depois() { try { realce(); linha3(); } catch (e) { /* ignora */ } }
  function instalar(n) {
    const M = MV(); if (!M || !M._updateToolCtx || !M._ativarBotaoFerramenta || !M._setPTool) { if (n < 300) setTimeout(() => instalar(n + 1), 400); return; }
    if (M._fc365) return; M._fc365 = true;
    const u0 = M._updateToolCtx; M._updateToolCtx = function () { const r = u0.apply(this, arguments); try { linha3(); } catch (e) { /* ignora */ } return r; };
    const a0 = M._ativarBotaoFerramenta; M._ativarBotaoFerramenta = function () { const r = a0.apply(this, arguments); depois(); return r; };
    const s0 = M._setPTool; M._setPTool = function () { const r = s0.apply(this, arguments); depois(); return r; };
    /* clique num botão da janela Ferramentas: se ele NÃO virou a ferramenta de desenho, é um botão de ação → destaque e linhas 3/4 dele */
    document.addEventListener('click', (e) => {
      const b = e.target && e.target.closest && e.target.closest('[data-ptool]'); if (!b || !MV()) return;
      const id = b.dataset.ptool; acao = null;
      setTimeout(() => { const M2 = MV(); if (!M2) return; const vale = M2._ptoolBtnIsActive ? M2._ptoolBtnIsActive(id) : M2._ptool === id; acao = vale ? null : { id, quando: Date.now() }; const ctx = document.getElementById('map-toolctx'); if (ctx) delete ctx.dataset.fc365; const tb = document.getElementById('tbm-tool'); if (tb) delete tb.dataset.fc365; depois(); }, 60);
    }, true);
    /* clique no mapa: a ferramenta de desenho volta a valer */
    document.addEventListener('pointerdown', (e) => { if (!acao) return; const M2 = MV(), c = M2 && M2._container; if (!c || !e.target || e.target.tagName !== 'CANVAS' || !c.contains(e.target)) return; acao = null; const ctx = document.getElementById('map-toolctx'); if (ctx) delete ctx.dataset.fc365; const tb = document.getElementById('tbm-tool'); if (tb) delete tb.dataset.fc365; try { M2._updateToolCtx(); } catch (er) { /* ignora */ } depois(); }, true);
    const css = document.createElement('style'); css.textContent = '.map2d-ptool-btn.fc365-acao{outline:2px solid var(--accent,#38bdf8);outline-offset:1px}'; document.head.appendChild(css);
    setInterval(() => { const M2 = MV(); if (M2 && M2._container && M2._container.isConnected && !M2._navMode) depois(); }, 700);
  }
  instalar(0);
  window.FerrCab365 = { realce, linha3, idAtual, estado: () => ({ acao, atual: idAtual() }) };
})();
