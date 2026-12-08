/* js/menu-ajuda.js — menu ❓ do cabeçalho (Log de alterações, Baixar o app, Exportar versão do app, Sobre,
 * Tela de Abertura).
 *
 * [301ª] NOVO (movido de js/mapview.js) — pedido verbatim: "O que ainda não é modular no app torne modular
 * primeiro, de modo que continue a funcionar em 'file:///'." O menu morava dentro do MapView (Planta baixa),
 * embora o botão ❓ fique no cabeçalho de todas as telas; numa versão do app sem a Planta baixa ele deixava de
 * existir. Agora é do núcleo; MapView._toggleHelpMenu & cia. só repassam para cá.
 * Pedido verbatim desta rodada que ganhou um item aqui: "Implemente, no app, a capacidade de poder exportar uma
 * versão do app, usando os próprios arquivos, de forma comprimida." (📦 Exportar versão do app, ver
 * js/exportar-app.js).
 * Comportamento e textos idênticos aos de antes (ver histórico em mapview.js/cards/download-app-card.js).
 */
(function () {
  'use strict';
  const MenuAjuda = {
    _el: null,
    _foraHandler: null,

    /** Abre/fecha o popover ancorado embaixo do botão, alinhado pela direita (o ❓ fica na ponta da tela). */
    toggle(anchorBtn) {
      if (this._el) { this.close(); return; }
      if (!anchorBtn) return;
      const pop = document.createElement('div');
      pop.className = 'map2d-formactx-popover';
      pop.innerHTML = `
      <button type="button" class="map2d-formactx-popitem" id="help-changelog"><span class="t">🗒️ Log de alterações</span></button>
      <button type="button" class="map2d-formactx-popitem" id="help-download"><span class="t">⬇️ Baixar o app</span></button>
      <button type="button" class="map2d-formactx-popitem" id="help-exportar-app" title="Gera um .zip com o app (todo ou só as funcionalidades escolhidas), usando os próprios arquivos"><span class="t">📦 Exportar versão do app</span></button>
      <button type="button" class="map2d-formactx-popitem" id="help-about"><span class="t">ℹ️ Sobre</span></button>
      <hr class="map2d-formactx-popover-sep">
      <button type="button" class="map2d-formactx-popitem" id="help-splash"><span class="t">🎬 Tela de Abertura</span></button>
    `;
      document.body.appendChild(pop);
      /* [337ª] "no mapa 2D, o botão Ajuda (no cabeçalho do app) abre o menu longe, em vez de logo abaixo do botão". Na Planta baixa o cabeçalho do app
       *  fica escondido e uma cópia do ❓ (data-alvo, js/saveindicator.js) repassa o clique ao original — que tem caixa 0×0. A âncora passa a ser a cópia visível. */
      let r = anchorBtn.getBoundingClientRect();
      if (!(r.width > 0) && anchorBtn.id) {
        const px = [...document.querySelectorAll('[data-alvo="' + anchorBtn.id + '"]')].find((x) => x.getBoundingClientRect().width > 0);
        if (px) { anchorBtn = px; r = px.getBoundingClientRect(); }
      }
      pop.style.top = `${Math.round(r.bottom + 6)}px`;
      pop.style.right = `${Math.round(window.innerWidth - r.right)}px`;
      pop.style.left = 'auto';
      pop.querySelector('#help-changelog').onclick = () => { this.close(); this.abrirLogDeAlteracoes(); };
      pop.querySelector('#help-download').onclick = () => { this.close(); this.abrirBaixarApp(); };
      pop.querySelector('#help-exportar-app').onclick = () => { this.close(); window.ExportarApp?.abrir(); };
      pop.querySelector('#help-about').onclick = () => { this.close(); this.abrirSobre(); };
      pop.querySelector('#help-splash').onclick = () => { this.close(); window.ClassicMode?.openSplashScreen({ force: true }); };
      // sem a Planta baixa só existe um modo de operação: a Tela de Abertura não tem o que oferecer
      if (window.ClassicMode && ClassicMode.temDoisModos && !ClassicMode.temDoisModos()) { /* [302ª] só há o que escolher com os 2 modos de operação */ pop.querySelector('#help-splash').style.display = 'none'; pop.querySelector('hr').style.display = 'none'; }
      this._foraHandler = (e) => { if (!pop.contains(e.target) && e.target !== anchorBtn && !anchorBtn.contains(e.target)) this.close(); };
      setTimeout(() => document.addEventListener('pointerdown', this._foraHandler), 0);
      this._el = pop;
    },

    close() {
      if (!this._el) return;
      document.removeEventListener('pointerdown', this._foraHandler);
      this._el.remove();
      this._el = null;
      this._foraHandler = null;
    },

    abrirLogDeAlteracoes() { window.ModalCards.open('changelog'); },

    abrirBaixarApp() {
      const modal = document.createElement('div');
      modal.className = 'modal-backdrop';
      modal.innerHTML = window.ModalCards._cards['download-app']();
      document.body.appendChild(modal);
      const close = () => modal.remove();
      modal.querySelector('#download-app-fechar').onclick = close;
      modal.querySelector('#download-app-mobile').onclick = () => this.abrirCelularSemServidor();
      const exp = modal.querySelector('#download-app-exportar');
      if (exp) exp.onclick = () => { close(); window.ExportarApp?.abrir(); };
      modal.addEventListener('mousedown', (e) => { if (e.target === modal) close(); });
    },

    abrirCelularSemServidor() {
      const modal = document.createElement('div');
      modal.className = 'modal-backdrop';
      modal.innerHTML = window.ModalCards._cards['mobile-noserver']();
      document.body.appendChild(modal);
      const close = () => modal.remove();
      modal.querySelector('#mobile-noserver-fechar').onclick = close;
      modal.addEventListener('mousedown', (e) => { if (e.target === modal) close(); });
    },

    abrirSobre() {
      const ano = new Date().getFullYear();
      const M = window.ModulosApp;
      // [301ª] numa versão exportada com parte das funcionalidades, o Sobre lista o que ela tem
      const versao = (M && M.recortado)
        ? `<p style="font-size:12.5px; color:var(--text-dim); line-height:1.6; margin-top:10px">Esta é uma versão com parte das funcionalidades: ${M.ativas().map((id) => { const f = M.info(id); return f ? `${f.icone} ${window.Utils ? Utils.escapeHtml(f.rotulo) : f.rotulo}` : ''; }).filter(Boolean).join(' · ')}.</p>`
        : '';
      const modal = document.createElement('div');
      modal.className = 'modal-backdrop';
      modal.innerHTML = `
      <div class="modal-sheet" style="text-align:center">
        <div class="handle"></div>
        <h3 style="margin-top:0">📦 Catalogação de Itens</h3>
        <p style="font-size:13.5px; color:var(--text-dim); line-height:1.6">
          Um programa feito para ajudar pessoas a catalogar, localizar e organizar seus itens e ambientes — com mapa 2D, fotos, reconhecimento automático e tudo funcionando direto do aparelho, sem precisar de internet.
        </p>
        <p style="font-size:13.5px; color:var(--text-dim); line-height:1.6">
          A Claude (Anthropic) participou da criação e elaboração deste projeto.
        </p>${versao}
        <p style="font-size:12px; color:var(--text-dim); margin-top:12px">Última atualização: ${ano}</p>
        <button class="btn secondary block" id="about-fechar" style="margin-top:10px">Fechar</button>
      </div>`;
      document.body.appendChild(modal);
      const close = () => modal.remove();
      modal.querySelector('#about-fechar').onclick = close;
      modal.addEventListener('mousedown', (e) => { if (e.target === modal) close(); });
    },
  };
  window.MenuAjuda = MenuAjuda;
})();
