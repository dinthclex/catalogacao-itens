/* js/exportar-app.js — 📦 Exportar versão do app (.zip com os próprios arquivos do app).
 *
 * [301ª] NOVO — pedido verbatim: "Implemente, no app, a capacidade de poder exportar uma versão do app, usando os
 * próprios arquivos, de forma comprimida. Deve ser possível selecionar funcionalidades do app, por exemplo, todo o
 * app, exceto o acesso a 'Planta baixa', deste modo todos os arquivos que seriam usados para isso não precisam ser
 * carregados. Se a 'Planta baixa' não for selecionada, então, o app fica só com o modo de operação 'Conferência de
 * patrimônios', pois o modo de operação 'Mapeamento de ambientes' usa o mapa para isso, o 2D e 3D também ficariam
 * de fora. Só os arquivos necessários devem ser exportados para que aquelas funcionalidades selecionadas funcionem."
 * Referência do pedido: "prompt-IA exportar app.txt" (feature toggling + JSZip). Adaptações para este projeto:
 *  - sem import() dinâmico nem módulos ES (quebrariam em file:///): as funcionalidades são as listas de arquivos de
 *    js/modulos-app.js, e a versão exportada simplesmente não leva (nem carrega) os arquivos das que ficaram de fora;
 *  - JSZip é o que já está no app (lib/jszip.min.js), carregado por <script> só na hora de gerar;
 *  - em file:/// o navegador não deixa a página ler os próprios arquivos (fetch bloqueado), então o app pede a pasta
 *    dele uma vez (showDirectoryPicker, ou o seletor de pasta comum como alternativa) e lê de lá; servido por
 *    http(s) ele lê direto, pela lista js/lista-arquivos-app.js.
 *
 * O pacote leva: os arquivos das funcionalidades marcadas (+ os de apoio marcados), um index.html só com as tags
 * <script>/<link> delas, js/funcionalidades-ativas.js com a seleção, o sw.js com o APP_SHELL recortado (e um
 * CACHE_VERSION próprio), a lista de arquivos da versão e um LEIA-ME-VERSAO.txt. Opcional: um backup .json dos
 * dados (DB.exportAll) em dados/.
 *
 * [303ª] pedidos verbatim: "Sobre poder exportar uma versão do app, deve haver a versão simples (que é a atual) e a versão
 * detalhada (em que se pode ativar/desativar todos os botões de todas as telas do app e poder ter uma pré-visualização de
 * como vai ficar o app com o que foi marcado, ou seja, como aparecerá na tela ao ser carregado no navegador)." e "há dois
 * que são o 'vanishCam' e o 'Ruidário', deve ter uma subopção para poder ser só eles ou como sendo parte do app (com o
 * cabeçalho do app)."
 *  - Abas ⚡ Simples / 🔬 Detalhada. A Detalhada põe ao lado a pré-visualização (o próprio index.html num <iframe>, em
 *    modo prévia — js/previa-exportacao.js isola os dados) e a lista dos botões de cada tela vista nela; desmarcar (ou
 *    clicar no botão com "🎯 Escolher botões") esconde. Vai para js/funcionalidades-ativas.js como BOTOES_OCULTOS
 *    (aplicado por js/personalizar-botoes.js), junto com APOIO_ATIVOS (arquivos de apoio marcados).
 *  - Ruidário/VanishCam: "🧩 Como parte do app" ou "🪟 Só ele" (a pasta da ferramenta, com o index.html dela, sem o app) —
 *    o "só ele" vale quando é a única funcionalidade marcada (_gerarSozinho).
 */
(function () {
  'use strict';

  // nunca vão: arquivos/pastas ocultos (.git…), node_modules, .zip na raiz (exportações anteriores) e os dados que o
  // servidor local já recebeu (server/storage/ — são dados de quem usa, não arquivos do app)
  const IGNORAR = [/^\.|\/\./, /^node_modules\//, /^[^/]+\.zip$/i, /^server\/storage\//, /^storage\//,   /* [322ª] a pasta de dados agora fica na raiz (storage/) */ /(^|\/)Thumbs\.db$/i, /(^|\/)desktop\.ini$/i];
  /* [313ª] "📦 App inteiro" (como compactar a pasta): vai TUDO, menos a pasta .git — pedido verbatim: "Ignore a pasta '.git'." */
  const FORA_DO_INTEIRO = [/^\.git(\/|$)/, /^dist(\/|$)/, /^tools\/build\/node_modules(\/|$)/];   /* [380ª] nem o que a versão de produção gera (dist) e baixa para se montar: refaz-se com tools/build */
  /* [314ª] programas de escritório: no app ou "só eles", em qualquer agrupamento */
  const PROGRAMAS_ESCRITORIO = [['documento', '📝 Documento'], ['planilha', '📊 Planilha'], ['placa', '🪧 Placa'], ['imagem', '🖼️ Imagem'], ['anotador', '🗒️ Anotador']];
  const ARQ_ANOTADOR = ['js/os-simulators/os-css.js', 'js/os-simulators/os-comum.js', 'js/os-simulators/os-anotador.js', 'js/reproducao-3d.js'];
  const GERADOS = ['index.html', 'sw.js', 'js/funcionalidades-ativas.js', 'js/lista-arquivos-app.js', 'LEIA-ME-VERSAO.txt'];
  const JA_COMPRIMIDOS = /\.(jpe?g|png|gif|webp|mp3|ogg|mp4|webm|glb|zip|gz|7z|woff2?)$/i;

  const esc = (t) => (window.Utils ? Utils.escapeHtml(String(t)) : String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])));
  const fmtMB = (b) => (b >= 1048576 ? (b / 1048576).toFixed(b >= 10485760 ? 0 : 1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB');
  const carregarScript = (src) => new Promise((ok, ko) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => ko(new Error('não carregou ' + src)); document.head.appendChild(s); });

  const ExportarApp = {
    _modal: null,
    _sel: null,
    _gerando: false,

    /** Funcionalidade (ou arquivo de apoio) dona de um caminho. */
    classeDe(caminho) {
      const M = window.ModulosApp;
      for (const a of M.APOIO) if ((a.outros || []).some((o) => (o.endsWith('/') ? caminho.startsWith(o) : caminho === o))) return a.id;
      return M.classificar(caminho);
    },

    /** Lista de arquivos desta cópia (gerada a cada versão — ver js/lista-arquivos-app.js). */
    async _lista() {
      if (!window.LISTA_ARQUIVOS_APP) { try { await carregarScript('js/lista-arquivos-app.js'); } catch (e) { /* segue sem estimativas */ } }
      return (window.LISTA_ARQUIVOS_APP && window.LISTA_ARQUIVOS_APP.arquivos) || [];
    },

    async abrir() {
      /* [375ª B] "as modificações e interações devem ser preservadas, não ficar reconstruindo a janela sempre": fechar só ESCONDE; reabrir
         mostra a mesma janela, com as marcas, a aba, a rolagem e os botões escondidos. A prévia (o app rodando num quadro) é descarregada
         1 minuto depois de fechar, para não gastar memória, e volta sozinha com as mesmas escolhas. */
      if (this._modal) { clearTimeout(this._tGuardar); this._modal.style.display = ''; if (this._previaSolta) { this._previaSolta = false; if (this._aba === 'detalhada') this._montarPrevia(); } this._escalarPrevia(); return; }
      const M = window.ModulosApp;
      if (!M) { Utils.toast('Mapa de módulos (js/modulos-app.js) não carregado.', { type: 'danger' }); return; }
      const lista = await this._lista();
      const tamanhos = {}; const presentes = new Set();
      /* [313ª] node_modules, server/storage… (só no "App inteiro") não entram na estimativa de nenhuma funcionalidade */
      const inteiro = { n: 0, bytes: 0, pastas: new Set() };
      lista.forEach(([p, t]) => {
        if (FORA_DO_INTEIRO.some((r) => r.test(p))) return;
        inteiro.n++; inteiro.bytes += t || 0; inteiro.pastas.add(p.includes('/') ? p.split('/')[0] + '/' : p);
        if (IGNORAR.some((r) => r.test(p))) return;
        const c = this.classeDe(p); tamanhos[c] = (tamanhos[c] || 0) + (t || 0); presentes.add(c);
      });
      this._infoInteiro = inteiro;
      if (this._inteiro === undefined) this._inteiro = false;
      // padrão: o que esta cópia tem; arquivos de apoio conforme o padrão de cada um (se existirem aqui)
      const disponivel = (id) => M.tem(id) || (M.APOIO.some((a) => a.id === id) && (presentes.has(id) || !lista.length));
      this._sel = new Set(M.ativas());
      M.APOIO.forEach((a) => { if (a.padrao && disponivel(a.id)) this._sel.add(a.id); });
      this._disponivel = disponivel;
      // [303ª] estado novo: aba (simples/detalhada), ferramenta "sozinha", botões escondidos e as telas vistas na prévia
      this._aba = this._aba || 'simples';
      this._sozinho = { ruidario: false, vanishcam: false };
      if (!this._escritorio) this._escritorio = { programas: new Set(PROGRAMAS_ESCRITORIO.map((p) => p[0])), sozinho: false };   // [314ª]
      this._ocultos = new Map((Array.isArray(window.BOTOES_OCULTOS) ? window.BOTOES_OCULTOS : []).map((o) => [o.sel, o]));
      this._gruposPrevia = new Map();
      if (this._padroes === undefined) this._padroes = (window.PADROES_APP && typeof window.PADROES_APP === 'object') ? window.PADROES_APP : null;   // [305ª] a versão exportada começa dos padrões dela
      this._previaModo = 'usar';
      this._aparelho = this._aparelho || 'pc';

      const modal = document.createElement('div');
      modal.className = 'modal-backdrop';
      modal.innerHTML = `
        <div class="modal-sheet expapp-sheet">
          <div class="handle"></div>
          <div class="expapp-topo">
            <h3 style="margin:0">📦 Exportar versão do app</h3>
            <!-- "deve haver a versão simples (que é a atual) e a versão detalhada (em que se pode ativar/desativar todos os
                 botões de todas as telas do app e poder ter uma pré-visualização de como vai ficar o app com o que foi marcado [...])" -->
            <div class="expapp-abas" role="tablist">
              <button type="button" class="expapp-aba" data-aba="simples" role="tab" title="Escolher só as funcionalidades (a janela de sempre)">⚡ Simples</button>
              <button type="button" class="expapp-aba" data-aba="detalhada" role="tab" title="Funcionalidades + ligar/desligar cada botão de cada tela, com a pré-visualização do app ao lado">🔬 Detalhada</button>
            </div>
          </div>
          <div class="expapp-corpo">
            <div class="expapp-col-esq">
              <p class="expapp-resumo">Escolha o que vai na versão. Só os arquivos das funcionalidades marcadas entram no .zip —
                as que ficarem de fora nem são carregadas. Descompacte e abra o <b>index.html</b> (funciona em file:///).</p>
              ${location.protocol === 'file:' ? `<p class="expapp-resumo" style="border-left:3px solid #3b82f6;padding-left:8px">📁 <b>Ao gerar, o app vai pedir uma pasta: escolha a pasta do próprio app</b>${this._pastaDoApp374() ? ` (<code style="user-select:all">${this._pastaDoApp374().replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))}</code>)` : ''} — os arquivos dela é que montam a exportação. Nada nela é alterado.</p>` : ''}
              ${window.ExportarPC377 ? '<p class="expapp-resumo"><button type="button" class="btn secondary sm" id="expapp-pc377" title="Uma página web só com o PC da janela Ferramentas, ou só com o simulador de BIOS">💻 Só o PC simulado ou o simulador de BIOS…</button></p>' : ''}   <!-- [377ª] -->
              <!-- pedido: opção de exportar o app INTEIRO, sem faltar nada (como compactar a pasta) -->
              <label class="expapp-item expapp-inteiro"><input type="checkbox" id="expapp-inteiro">
                <span><span class="t">🗂️ App inteiro, sem faltar nada (como compactar a pasta)</span><br><span class="d">Vão todas as pastas e arquivos do app como estão — assets (exemplos, modelos, pesquisas, demonstrações), css, js, lib, ruidario, vanishcam, server, node_modules… Só a pasta .git fica de fora. As escolhas abaixo (funcionalidades, botões, padrões) não se aplicam.</span></span></label>
              <div class="expapp-h4">Funcionalidades</div>
              <div class="expapp-lista" id="expapp-funcs"></div>
              <div class="expapp-h4">Arquivos de apoio</div>
              <div class="expapp-lista" id="expapp-apoio"></div>
              <div class="expapp-h4">Opções</div>
              <div class="expapp-lista">
                <label class="expapp-item"><input type="checkbox" id="expapp-dados">
                  <span><span class="t">💾 Incluir meus dados (backup .json)</span><br><span class="d">Patrimônios, fotos e mapas deste aparelho, em dados/ — na versão nova, importe em Configurações → ⬆️ Importar backup.</span></span></label>
                <!-- "deve ter uma opção para que, na versão exportada, só apareça os recursos disponíveis. [...] Por padrão, deve
                     aparecer (como é atualmente)." -->
                <label class="expapp-item"><input type="checkbox" id="expapp-so-disponiveis">
                  <span><span class="t">🙈 Na versão exportada, mostrar aqui só o que ela tem</span><br><span class="d">Nesta janela (📦 Exportar versão do app) da versão nova, as funcionalidades que ficaram de fora não aparecem — nem desabilitadas. Desmarcado (padrão): aparecem desabilitadas, "(não está nesta cópia)".</span></span></label>
                <label class="expapp-item"><input type="checkbox" id="expapp-max">
                  <span><span class="t">🗜️ Compressão máxima</span><br><span class="d">Arquivo um pouco menor, demora mais para gerar.</span></span></label>
              </div>
              <div class="expapp-resumo" id="expapp-padroes"></div><!-- 📌 padrões do app capturados da prévia -->
              <div class="expapp-resumo" id="expapp-ocultos-resumo"></div>
              <div class="expapp-so-det" id="expapp-botoes"></div>
            </div>
            <div class="expapp-col-dir expapp-so-det" id="expapp-previa"></div>
          </div>
          <div class="expapp-resumo" id="expapp-total"></div>
          <div class="expapp-rodape-inteiro" id="expapp-rodape-inteiro"></div><!-- indicativo: o app inteiro vai junto -->
          <div class="expapp-barra hidden" id="expapp-barra"><div></div></div>
          <div class="expapp-status" id="expapp-status"></div>
          <div class="expapp-acoes">
            <button type="button" class="btn" id="expapp-gerar" title="Gerar e baixar o .zip">📦 Gerar .zip</button>
            <button type="button" class="btn secondary" id="expapp-fechar">Fechar</button>
          </div>
        </div>`;
      document.body.appendChild(modal);
      this._modal = modal;
      this._tamanhos = tamanhos;
      this._ouvirPrevia = (e) => this._mensagemPrevia(e);
      window.addEventListener('message', this._ouvirPrevia);
      this._aoRedimensionar = () => this._escalarPrevia();
      window.addEventListener('resize', this._aoRedimensionar);
      modal.querySelectorAll('.expapp-aba').forEach((b) => { b.onclick = () => this._trocarAba(b.dataset.aba); });
      this._trocarAba(this._aba);
      const fechar = () => {
        if (this._gerando) return;
        modal.style.display = 'none'; clearTimeout(this._tGuardar);
        this._tGuardar = setTimeout(() => { if (!this._iframe || modal.style.display !== 'none') return; clearTimeout(this._tRecarregar); const cx = modal.querySelector('#expapp-previa'); if (cx) cx.innerHTML = ''; this._iframe = null; this._previaSolta = true; }, 60000);
      };
      { const x377 = modal.querySelector('#expapp-pc377'); if (x377) x377.onclick = () => { fechar(); ExportarPC377.abrir(); }; }   /* [377ª] "exportar o sistema simulado de PCs como página web" */
      modal.querySelector('#expapp-fechar').onclick = fechar;
      modal.addEventListener('mousedown', (e) => { if (e.target === modal) fechar(); });
      modal.querySelector('#expapp-so-disponiveis').checked = !!window.EXPORTAR_SO_DISPONIVEIS;   // [304ª] a versão exportada repassa a escolha
      const cbInt = modal.querySelector('#expapp-inteiro'); cbInt.checked = !!this._inteiro;
      cbInt.onchange = () => { this._inteiro = cbInt.checked; if (this._inteiro && this._aba === 'detalhada') this._trocarAba('simples'); else this._render(); };
      modal.querySelector('#expapp-gerar').onclick = () => this.gerar({
        soDisponiveis: modal.querySelector('#expapp-so-disponiveis').checked,
        incluirDados: modal.querySelector('#expapp-dados').checked,
        nivel: modal.querySelector('#expapp-max').checked ? 9 : 6,
      });
    },

    /** [303ª] ⚡ Simples / 🔬 Detalhada. */
    _trocarAba(aba) {
      const m = this._modal; if (!m) return;
      this._aba = aba === 'detalhada' ? 'detalhada' : 'simples';
      m.querySelector('.expapp-sheet').classList.toggle('detalhada', this._aba === 'detalhada');
      m.querySelectorAll('.expapp-aba').forEach((b) => b.classList.toggle('active', b.dataset.aba === this._aba));
      this._render();
      if (this._aba === 'detalhada') { this._montarPrevia(); this._renderBotoes(); }
    },

    /** [303ª] Ruidário/VanishCam "sozinho" só vale quando é a única funcionalidade marcada. */
    _sozinhoAtual() {
      const M = window.ModulosApp;
      const funcs = [...this._sel].filter((x) => M.ehFuncionalidade(x));
      return funcs.length === 1 && this._sozinho[funcs[0]] ? funcs[0] : null;
    },

    _render() {
      const M = window.ModulosApp; const modal = this._modal; if (!modal) return;
      const funcsSel = [...this._sel].filter((x) => M.ehFuncionalidade(x));
      const item = (f, sub) => {
        const disp = this._disponivel(f.id);
        const marcado = this._sel.has(f.id);
        const tam = this._tamanhos[f.id];
        const pede = (f.depende || []).map((d) => M.info(d)?.rotulo).filter(Boolean);
        const pedeUm = (f.dependeUm || []).map((d) => M.info(d)?.rotulo).filter(Boolean);
        // [303ª] pedido verbatim: "Especialmente sobre os recursos que podem funcionar de forma independente do app como um
        // todo, há dois que são o 'vanishCam' e o 'Ruidário', deve ter uma subopção para poder ser só eles ou como sendo
        // parte do app (com o cabeçalho do app)."
        let subop = '';
        if ((f.id === 'ruidario' || f.id === 'vanishcam') && marcado) {
          const unico = funcsSel.length === 1;
          const so = unico && this._sozinho[f.id];
          subop = `<div class="expapp-subop" data-sub="${f.id}">
            <label title="O app com o cabeçalho (⚙️ Configurações, ❓ Ajuda…) e a ferramenta numa tela dele"><input type="radio" name="expapp-so-${f.id}" value="app" ${!so ? 'checked' : ''}> 🧩 Como parte do app (com o cabeçalho do app)</label>
            <label title="Só a ferramenta, na tela inteira — o index.html dela, sem nada do app" class="${!unico ? 'desab' : ''}"><input type="radio" name="expapp-so-${f.id}" value="sozinho" ${so ? 'checked' : ''} ${!unico ? 'disabled' : ''}> 🪟 Só ${f.id === 'ruidario' ? 'o Ruidário' : 'o VanishCam'} (a ferramenta sozinha, na tela inteira)</label>
            ${!unico ? '<span class="d">"Só ele" fica disponível quando ele é a única funcionalidade marcada.</span>' : ''}
          </div>`;
        }
        /* [314ª] pedido verbatim: "todos os programas de escritório devem poder ser exportados fazendo parte do app ou individualmente (separado
           do restante do app) a suíte de programas pode ser feita com qualquer agrupamento deles." */
        if (f.id === 'office' && marcado) {
          const E = this._escritorio;
          subop = `<div class="expapp-subop" data-sub-esc="1">
            <div class="d" style="margin-bottom:2px">Programas de escritório desta versão (qualquer combinação):</div>
            <div style="display:flex;flex-wrap:wrap;gap:4px 12px">${PROGRAMAS_ESCRITORIO.map(([k, r]) => `<label title="${k === 'anotador' ? 'Bloco de notas (leva junto os arquivos do simulador de janelas que ele usa)' : 'Aba do editor de conteúdo'}"><input type="checkbox" data-prog="${k}" ${E.programas.has(k) ? 'checked' : ''}> ${r}</label>`).join('')}</div>
            <label title="O app com o cabeçalho e os programas dentro dele (🏢 Escritório na janela Ferramentas e no Ver em 3D)"><input type="radio" name="expapp-so-esc" value="app" ${!E.sozinho ? 'checked' : ''}> 🧩 Como parte do app</label>
            <label title="Só os programas marcados, numa tela inicial própria (index.html dela), sem o resto do app — os documentos ficam no navegador ou em arquivos"><input type="radio" name="expapp-so-esc" value="sozinho" ${E.sozinho ? 'checked' : ''}> 🪟 Só os programas de escritório (separados do app)</label>
          </div>`;
        }
        return `<div class="expapp-item-wrap ${sub ? 'sub' : ''}"><label class="expapp-item ${!disp ? 'desab' : ''}" title="${esc(f.descricao || '')}">
          <input type="checkbox" data-id="${esc(f.id)}" ${marcado ? 'checked' : ''} ${!disp ? 'disabled' : ''}>
          <span><span class="t">${f.icone || ''} ${esc(f.rotulo)}${!disp ? ' <span class="d">(não está nesta cópia)</span>' : ''}</span><br>
          <span class="d">${esc(f.descricao || '')}${pede.length ? ` <b>Leva junto:</b> ${esc(pede.join(' e '))}.` : ''}${pedeUm.length ? ` <b>Precisa de:</b> ${esc(pedeUm.join(' ou '))}.` : ''}</span></span>
          <span class="tam">${tam ? fmtMB(tam) : ''}</span></label>${subop}</div>`;
      };
      // [302ª] nenhuma funcionalidade é obrigatória; as que dependem de outras ficam recuadas
      // [304ª] versão exportada com "🙈 mostrar só o que ela tem": as que não estão nesta cópia nem aparecem
      const mostra = (f) => !window.EXPORTAR_SO_DISPONIVEIS || this._disponivel(f.id);
      modal.querySelector('#expapp-funcs').innerHTML = M.FUNCIONALIDADES.filter(mostra).map((f) => item(f, !!(f.depende || f.dependeUm))).join('');
      modal.querySelector('#expapp-apoio').innerHTML = M.APOIO.filter(mostra).map((a) => item(a, false)).join('') || '<div class="expapp-resumo">Nenhum arquivo de apoio nesta versão.</div>';
      modal.querySelectorAll('input[data-id]').forEach((cb) => {
        cb.onchange = () => {
          const id = cb.dataset.id;
          const apoio = [...this._sel].filter((x) => M.APOIO.some((a) => a.id === x));
          let funcs = [...this._sel].filter((x) => M.ehFuncionalidade(x));
          if (M.ehFuncionalidade(id)) {
            // [302ª] pedido verbatim: "todas as dependência ativadas para que funcione devem ser marcadas" — marcar uma
            // funcionalidade marca o que ela pede (M.resolver); desmarcar uma dependência desmarca quem precisa dela.
            funcs = cb.checked ? [...M.resolver(funcs.concat(id))].filter((x) => M.ehFuncionalidade(x)) : [...M.semDependentes(funcs, id)];
            this._sel = new Set([...funcs, ...apoio]);
          } else if (cb.checked) this._sel.add(id); else this._sel.delete(id);
          this._render();
          this._recarregarPrevia();
        };
      });
      modal.querySelectorAll('.expapp-subop[data-sub] input[type=radio]').forEach((r) => {
        r.onchange = () => { this._sozinho[r.closest('.expapp-subop').dataset.sub] = r.value === 'sozinho'; this._render(); this._recarregarPrevia(); };
      });
      /* [314ª] programas de escritório */
      modal.querySelectorAll('[data-sub-esc] input[data-prog]').forEach((cb) => { cb.onchange = () => { const P = this._escritorio.programas; if (cb.checked) P.add(cb.dataset.prog); else if (P.size > 1) P.delete(cb.dataset.prog); else cb.checked = true; this._render(); }; });
      modal.querySelectorAll('[data-sub-esc] input[type=radio]').forEach((r) => { r.onchange = () => { this._escritorio.sozinho = r.value === 'sozinho'; this._render(); }; });
      const funcs = funcsSel;
      const res = M.resolver(funcs);
      const sozinho = this._sozinhoAtual();
      const internos = M.INTERNOS.filter((x) => res.has(x.id));
      const total = sozinho ? (this._tamanhos[sozinho] || 0) : Object.keys(this._tamanhos).filter((c) => res.has(c) || this._sel.has(c)).reduce((s, c) => s + this._tamanhos[c], 0);
      const modos = [];
      if (res.has('conferencia')) modos.push('<b>Conferência de patrimônios</b>');
      if (res.has('planta') || res.has('fotos') || res.has('ver3d')) modos.push('<b>Mapeamento de ambientes</b>');
      modal.querySelector('#expapp-total').innerHTML = !funcs.length ? '⚠️ Marque pelo menos uma funcionalidade.'
        : sozinho ? `🪟 Só ${esc(M.info(sozinho).rotulo)}: vai a pasta ${sozinho}/ (o index.html dela), sem o cabeçalho nem nada do app. Total: <b>${fmtMB(total)}</b> antes de comprimir.`
        : `Vai junto, sem precisar marcar: ${internos.map((x) => `${x.icone} ${esc(x.rotulo)}${this._tamanhos[x.id] ? ' (' + fmtMB(this._tamanhos[x.id]) + ')' : ''}`).join(' · ')}.`
          + `<br>Total: <b>${fmtMB(total)}</b> antes de comprimir.`
          + `<br>Modo de operação: ${modos.length ? modos.join(' e ') : '<b>só as ferramentas</b> (' + funcs.map((x) => esc(M.info(x).rotulo)).join(', ') + ')'}.`;
      this._resumoOcultos(); this._resumoPadroes();   /* [305ª] */
      /* [313ª] "📦 App inteiro": as escolhas ficam desabilitadas e o rodapé diz o que vai */
      const I = this._infoInteiro || { n: 0, bytes: 0, pastas: new Set() }, inteiro = !!this._inteiro;
      modal.classList.toggle('expapp-modo-inteiro', inteiro);
      /* (a lista é refeita a cada _render: com "App inteiro" as caixas aparecem marcadas e travadas — tudo vai; desmarcando, voltam as escolhas) */
      if (inteiro) modal.querySelectorAll('#expapp-funcs input[type=checkbox], #expapp-apoio input[type=checkbox]').forEach((i) => { i.checked = true; i.disabled = true; });
      if (inteiro) modal.querySelectorAll('#expapp-funcs input[type=radio]').forEach((i) => { i.disabled = true; });
      const abaDet = modal.querySelector('.expapp-aba[data-aba="detalhada"]'); if (abaDet) { abaDet.disabled = inteiro; abaDet.title = inteiro ? 'Com "🗂️ App inteiro" vai tudo como está — a escolha de botões não se aplica' : 'Funcionalidades + ligar/desligar cada botão de cada tela, com a pré-visualização do app ao lado'; }
      const pastas = [...I.pastas].filter((x) => x.endsWith('/')).sort(), soltos = [...I.pastas].filter((x) => !x.endsWith('/')).length;
      const servidor = /^https?:$/.test(location.protocol);
      modal.querySelector('#expapp-rodape-inteiro').innerHTML = inteiro
        ? `🗂️ <b>App inteiro vai junto</b> — todas as pastas e recursos: ${pastas.map((x) => '<code>' + esc(x) + '</code>').join(' ')}${soltos ? ` e ${soltos} arquivo(s) da raiz` : ''}${I.n ? ` (${I.n} arquivos, ${fmtMB(I.bytes)} antes de comprimir, pela lista desta versão)` : ''}. Só a pasta <code>.git</code> fica de fora. ${servidor ? 'Lidos direto do servidor (sem perguntar).' : 'Em file:/// o app usa a pasta dele já escolhida antes, ou pede a pasta uma vez.'}`
        : `📦 Versão recortada: vão só os arquivos das funcionalidades e dos apoios marcados. Para levar tudo, marque "🗂️ App inteiro".`;
      if (!inteiro && this._sel.has('office') && this._escritorio && this._escritorio.sozinho) modal.querySelector('#expapp-total').innerHTML = `🪟 Só os programas de escritório: ${PROGRAMAS_ESCRITORIO.filter(([k]) => this._escritorio.programas.has(k)).map(([, r]) => r).join(' · ')} — numa tela inicial própria (pasta catalogacao-escritorio/), sem o cabeçalho nem o resto do app. As outras funcionalidades marcadas não vão neste pacote.`;
      if (inteiro) modal.querySelector('#expapp-total').innerHTML = `🗂️ App inteiro: <b>${I.n ? fmtMB(I.bytes) : '—'}</b> antes de comprimir. Modo de operação e funcionalidades: os desta cópia, como estão.`;
      const gerar = modal.querySelector('#expapp-gerar'); if (gerar && !this._gerando) gerar.disabled = !inteiro && !funcs.length;
    },

    /** [304ª] só a linha "🙈 N botões escondidos" (sem refazer a janela) */
    _resumoOcultos() {
      const modal = this._modal; if (!modal) return;
      const n = this._ocultos.size, sozinho = this._sozinhoAtual();
      const resumo = modal.querySelector('#expapp-ocultos-resumo'); if (!resumo) return;
      resumo.innerHTML = n ? `🙈 <b>${n}</b> botão(ões) escondido(s) nesta versão${this._aba === 'simples' ? ' (escolhidos na aba 🔬 Detalhada)' : ''}${sozinho ? ' — não valem para a ferramenta sozinha' : ''}. <button type="button" class="btn secondary sm" id="expapp-mostrar-todos">↩️ Mostrar todos</button>` : '';
      const mt = resumo.querySelector('#expapp-mostrar-todos'); if (mt) mt.onclick = () => { this._ocultos.clear(); this._enviarOcultos(); this._resumoOcultos(); this._renderBotoes(); };
    },

    // ───────────── [303ª] 🔬 Detalhada: pré-visualização e botões de cada tela ─────────────
    _urlPrevia() {
      const M = window.ModulosApp;
      const so = this._sozinhoAtual();
      if (so) return so + '/index.html';
      const funcs = [...this._sel].filter((x) => M.ehFuncionalidade(x));
      const apoio = [...this._sel].filter((x) => M.APOIO.some((a) => a.id === x));
      return 'index.html?previaExportacao=1&f=' + encodeURIComponent(funcs.join(',')) + '&ap=' + encodeURIComponent(apoio.join(',')) + '&t=' + Date.now() + this._hashPadroes();   /* [305ª] + padrões */
    },

    _montarPrevia() {
      const caixa = this._modal && this._modal.querySelector('#expapp-previa'); if (!caixa) return;
      if (!caixa.firstChild) {
        caixa.innerHTML = `
          <div class="expapp-previa-barra">
            <b>👁️ Pré-visualização</b>
            <span class="expapp-seg" title="Tamanho da tela da prévia">
              <button type="button" data-aparelho="pc" title="Computador (1280 × 800)">🖥️</button><button type="button" data-aparelho="celular" title="Celular (390 × 800)">📱</button>
            </span>
            <span class="expapp-seg" title="Usar a prévia como o app ou clicar nos botões para esconder/mostrar">
              <button type="button" data-modo="usar" title="Navegar pela prévia como no app (os dados da prévia são só dela — nada muda no seu app)">🖱️ Usar</button><button type="button" data-modo="escolher" title="Clique num botão da prévia para escondê-lo (fica esmaecido e tracejado); clique de novo para mostrar">🎯 Escolher botões</button>
            </span>
            <select id="expapp-previa-tela" title="Ir para uma tela da prévia"><option value="">Ir para a tela…</option></select>
            <button type="button" class="btn secondary sm" id="expapp-previa-recarregar" title="Abrir a prévia de novo, como se fosse carregada agora no navegador">🔄</button>
            <button type="button" class="btn sm" id="expapp-definir-padroes" title="Pega TODOS os estados atuais da prévia (Configurações do app, do mapa e do 3D, modo de operação, opções ligadas/desligadas, escolhas das telas) e define como os padrões da versão exportada — ela já abre assim, e &quot;Configurações de fábrica&quot; volta para eles">📌 Definir padrões</button>
          </div>
          <div class="expapp-previa-caixa"><iframe id="expapp-previa-iframe" title="Pré-visualização da versão do app"></iframe></div>
          <div class="expapp-previa-nota">A prévia é o próprio app com o que está marcado, aberto como numa instalação nova: os dados e as
            configurações dela são só dela (nada muda no seu app). Navegue nela para ver cada tela — os botões de cada uma aparecem na lista ao lado.</div>`;
        caixa.querySelectorAll('[data-aparelho]').forEach((b) => { b.onclick = () => { this._aparelho = b.dataset.aparelho; this._escalarPrevia(); }; });
        caixa.querySelectorAll('[data-modo]').forEach((b) => { b.onclick = () => { this._previaModo = b.dataset.modo; this._enviarPrevia({ tipo: 'escolher', ligado: this._previaModo === 'escolher' }); this._escalarPrevia(); }; });
        caixa.querySelector('#expapp-previa-recarregar').onclick = () => this._recarregarPrevia(true);
        caixa.querySelector('#expapp-definir-padroes').onclick = () => { if (this._sozinhoAtual()) { Utils.toast('A ferramenta sozinha não tem as configurações do app.', { type: 'warn' }); return; } this._enviarPrevia({ tipo: 'capturarPadroes' }); };   /* [305ª] */
        caixa.querySelector('#expapp-previa-tela').onchange = (e) => { if (e.target.value) this._enviarPrevia({ tipo: 'navegar', tela: e.target.value }); e.target.value = ''; };
        this._iframe = caixa.querySelector('#expapp-previa-iframe');
        this._iframe.name = this._nomePrevia(); this._iframe.src = this._urlPrevia();   /* [305ª] a prévia abre com os padrões já definidos */
      }
      this._escalarPrevia();
    },

    _escalarPrevia() {
      const caixa = this._modal && this._modal.querySelector('.expapp-previa-caixa'); if (!caixa || !this._iframe) return;
      const [w, h] = this._aparelho === 'celular' ? [390, 800] : [1280, 800];
      const larg = caixa.clientWidth || 600;
      const altMax = Math.max(320, window.innerHeight * 0.64);   // a prévia cabe na janela (largura e altura)
      const esc2 = Math.min(1, larg / w, altMax / h);
      Object.assign(this._iframe.style, { width: w + 'px', height: h + 'px', transform: `scale(${esc2})`, left: Math.max(0, Math.round((larg - w * esc2) / 2)) + 'px' });
      // [303ª] ferramenta sozinha: não há telas do app para escolher nem botões do app para esconder
      const so = !!this._sozinhoAtual();
      this._modal.querySelectorAll('[data-modo], #expapp-previa-tela').forEach((el) => { el.style.display = so ? 'none' : ''; });
      if (so && this._previaModo === 'escolher') this._previaModo = 'usar';
      caixa.style.height = Math.round(h * esc2) + 'px';
      this._modal.querySelectorAll('[data-aparelho]').forEach((b) => b.classList.toggle('active', b.dataset.aparelho === this._aparelho));
      this._modal.querySelectorAll('[data-modo]').forEach((b) => b.classList.toggle('active', b.dataset.modo === this._previaModo));
    },

    _recarregarPrevia(agora) {
      if (!this._iframe || this._aba !== 'detalhada') return;
      clearTimeout(this._tRecarregar);
      this._tRecarregar = setTimeout(() => { if (this._iframe) { this._gruposPrevia.clear(); const cx = this._modal && this._modal.querySelector('#expapp-botoes'); if (cx) cx._lista304 = null; this._renderBotoes();   /* [304ª] outra seleção de funcionalidades: a lista recomeça */ this._iframe.name = this._nomePrevia(); this._iframe.src = this._urlPrevia(); this._escalarPrevia(); } }, agora ? 0 : 700);   /* [305ª] + padrões */
    },

    _enviarPrevia(msg) { try { if (this._iframe && this._iframe.contentWindow) this._iframe.contentWindow.postMessage(Object.assign({ pbExport: true }, msg), '*'); } catch (e) { /* prévia fechada */ } },
    /** [305ª] padrões já definidos vão para a prévia pelo nome do <iframe> (js/previa-exportacao.js lê antes do app subir) */
    _nomePrevia() { try { return this._padroes ? 'padroes305:' + JSON.stringify(this._padroes) : ''; } catch (e) { return ''; } },
    /** [305ª] … e pelo fragmento (#padroes305=…) da URL da prévia — em file:/// o Chrome zera o nome do <iframe> ao navegar */
    _hashPadroes() { try { return this._padroes ? '#padroes305=' + encodeURIComponent(JSON.stringify(this._padroes)) : ''; } catch (e) { return ''; } },
    /** [305ª] resumo "📌 Padrões do app" (com ✕ para voltar aos padrões de sempre) */
    _resumoPadroes() {
      const el = this._modal && this._modal.querySelector('#expapp-padroes'); if (!el) return;
      const p = this._padroes;
      if (!p) { el.innerHTML = this._aba === 'detalhada' ? '📌 <b>Padrões do app:</b> os de sempre. Ajuste as opções na pré-visualização (Configurações, Mapa, 3D, modo de operação…) e clique em <b>📌 Definir padrões</b>.' : ''; return; }
      const nS = Object.keys(p.settings || {}).length, nL = Object.keys(p.local || {}).length, em = p.em ? new Date(p.em).toLocaleString('pt-BR') : '';
      el.innerHTML = `📌 <b>Padrões do app definidos</b>${em ? ' em ' + esc(em) : ''}: ${nS} configuração(ões) e ${nL} preferência(s) de tela — a versão exportada abre assim, e "Configurações de fábrica" volta para eles. <button type="button" class="btn secondary sm" id="expapp-padroes-limpar" title="Voltar aos padrões de sempre do app">✕ Limpar</button>`;
      const b = el.querySelector('#expapp-padroes-limpar'); if (b) b.onclick = () => { this._padroes = null; this._resumoPadroes(); this._recarregarPrevia(true); Utils.toast('Padrões do app: de volta aos de sempre (a prévia reabre).', { type: 'ok' }); };
    },
    _enviarOcultos() { this._enviarPrevia({ tipo: 'ocultos', lista: [...this._ocultos.values()] }); },

    _mensagemPrevia(e) {
      const d = e.data;
      if (!d || !d.pbExport || !this._iframe || e.source !== this._iframe.contentWindow) return;
      if (d.tipo === 'pronto') {
        this._enviarOcultos();
        this._enviarPrevia({ tipo: 'escolher', ligado: this._previaModo === 'escolher' });
        const sel = this._modal && this._modal.querySelector('#expapp-previa-tela');
        if (sel && Array.isArray(d.telas)) sel.innerHTML = '<option value="">Ir para a tela…</option>' + d.telas.map((t) => `<option value="${esc(t)}">${esc((window.App && App.titles && App.titles[t]) || t)}</option>`).join('');
      } else if (d.tipo === 'lista') {
        (d.grupos || []).forEach((g) => this._gruposPrevia.set(g.nome, g.itens));
        this._renderBotoes();
      } else if (d.tipo === 'padroes') {   /* [305ª] resposta do 📌 Definir padrões */
        if (d.erro) { Utils.toast('Não deu para ler as configurações da prévia: ' + d.erro, { type: 'danger' }); return; }
        this._padroes = { settings: d.settings || {}, local: d.local || {}, id: Date.now().toString(36), em: new Date().toISOString() };
        this._resumoPadroes();
        Utils.toast(`📌 Padrões definidos: ${Object.keys(this._padroes.settings).length} configuração(ões) e ${Object.keys(this._padroes.local).length} preferência(s) de tela da prévia${(d.fora || []).length ? ` (${d.fora.length} passageira(s) ficaram de fora)` : ''}.`, { type: 'ok', duration: 5000 });
      } else if (d.tipo === 'alternar' && d.item) {
        const grupo = [...this._gruposPrevia.entries()].find(([, itens]) => itens.some((i) => i.sel === d.item.sel));
        if (d.oculto) this._ocultos.set(d.item.sel, Object.assign({}, d.item, { tela: grupo ? grupo[0] : d.item.tela })); else this._ocultos.delete(d.item.sel);
        this._resumoOcultos(); this._renderBotoes();
      }
    },

    /** Lista dos botões por tela (o que a prévia mostrou + os já escondidos), com busca.
     *  [304ª] pedido verbatim: "ao marcar/desmarcar uma opção, a conteúdo daquela parte da janela é reconstruído de modo que se havia um
     *  menu dropdown aberto, ele acaba sendo fechado. A janela deve ser fixa, sem ficar sendo reconstruída a cada mudança de estado de opção.
     *  As alterações devem aparecer é na prévia de visualização" — a lista é montada uma vez e só ATUALIZADA: grupo novo entra, botão novo
     *  entra no grupo dele, marcar/desmarcar só troca aquela linha (e o contador do grupo); grupos abertos/fechados, a rolagem e a busca
     *  ficam como estão. A busca só esconde/mostra linhas. */
    _renderBotoes() {
      const caixa = this._modal && this._modal.querySelector('#expapp-botoes'); if (!caixa || this._aba !== 'detalhada') return;
      if (this._sozinhoAtual()) { caixa.innerHTML = '<div class="expapp-h4">Botões de cada tela</div><div class="expapp-resumo">🪟 A ferramenta sozinha é o index.html dela, sem o cabeçalho nem as telas do app — não há botões do app para esconder. A prévia ao lado mostra como ela abre.</div>'; caixa._lista304 = null; return; }
      const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      let lista = caixa._lista304;
      if (!lista || !caixa.contains(lista)) {   // estrutura fixa (1ª vez)
        caixa.innerHTML = `
          <div class="expapp-h4">Botões de cada tela</div>
          <div class="expapp-resumo">Marcado = aparece; desmarcado = some nesta versão (a prévia mostra na hora). As telas, janelas e menus entram
            nesta lista conforme você navega na pré-visualização — abra o menu ❓ Ajuda nela para ver os itens dele (ou use "🎯 Escolher botões"
            e clique direto no botão da prévia).</div>
          <input type="search" id="expapp-botoes-busca" class="expapp-busca" placeholder="🔎 Procurar botão…">
          <div class="expapp-bt-lista"><div class="expapp-resumo expapp-bt-vazio">Carregando a pré-visualização…</div></div>`;
        lista = caixa._lista304 = caixa.querySelector('.expapp-bt-lista');
        const busca = caixa.querySelector('#expapp-botoes-busca'); busca.value = this._termoBotoes || '';
        busca.oninput = () => { this._termoBotoes = busca.value; this._filtrarBotoes(); };
        lista.addEventListener('change', (e) => {   // um ouvinte só, para todas as linhas
          const cb = e.target; if (!cb || !cb.dataset || cb.dataset.sel == null) return;
          const sel = cb.dataset.sel;
          if (cb.checked) this._ocultos.delete(sel); else this._ocultos.set(sel, { sel, rotulo: cb.dataset.rotulo, tela: cb.dataset.grupo });
          this._enviarOcultos(); this._resumoOcultos();
          lista.querySelectorAll('input[data-sel]').forEach((x) => { if (x.dataset.sel === sel) { x.checked = cb.checked; x.closest('.expapp-bt').classList.toggle('oculto', !cb.checked); } });
          this._contarGrupos();
        });
      }
      // grupos: os da prévia, mais os escondidos de telas que não estão abertas agora
      const grupos = new Map([...this._gruposPrevia.entries()].map(([k, v]) => [k, v.slice()]));
      this._ocultos.forEach((o) => {
        const g = o.tela || 'Outros';
        if (![...grupos.values()].some((itens) => itens.some((i) => i.sel === o.sel))) { if (!grupos.has(g)) grupos.set(g, []); grupos.get(g).push({ sel: o.sel, rotulo: o.rotulo, dica: '' }); }
      });
      const ordem = (k) => (k.startsWith('Cabeçalho') ? 0 : k.startsWith('Menu') ? 1 : k.startsWith('Rodapé') ? 2 : k.startsWith('Janela') ? 4 : 3);
      const vazio = lista.querySelector('.expapp-bt-vazio'); if (vazio && grupos.size) vazio.remove();
      [...grupos.keys()].sort((a, b) => ordem(a) - ordem(b) || a.localeCompare(b)).forEach((k) => {
        let det = [...lista.querySelectorAll(':scope > details')].find((d) => d.dataset.grupo === k);
        if (!det) {
          det = document.createElement('details'); det.className = 'expapp-bt-grupo'; det.dataset.grupo = k;
          if (k.startsWith('Tela') || k.startsWith('Janela') || k.startsWith('Menu')) det.open = true;
          det.innerHTML = `<summary>${esc(k)} <span class="d"></span></summary>`;
          const depois = [...lista.querySelectorAll(':scope > details')].find((d) => ordem(d.dataset.grupo) > ordem(k) || (ordem(d.dataset.grupo) === ordem(k) && d.dataset.grupo.localeCompare(k) > 0));
          lista.insertBefore(det, depois || null);
        }
        grupos.get(k).forEach((i) => {
          let cb = [...det.querySelectorAll('input[data-sel]')].find((x) => x.dataset.sel === i.sel);
          const oculto = this._ocultos.has(i.sel);
          if (!cb) {
            const l = document.createElement('label'); l.className = 'expapp-bt'; l.title = i.dica || i.sel;
            l.innerHTML = `<input type="checkbox"> <span class="expapp-bt-t"></span>`;
            cb = l.querySelector('input'); cb.dataset.sel = i.sel; cb.dataset.rotulo = i.rotulo; cb.dataset.grupo = k;
            l.querySelector('.expapp-bt-t').textContent = i.rotulo; det.appendChild(l);
          }
          cb.checked = !oculto; cb.closest('.expapp-bt').classList.toggle('oculto', oculto);
        });
      });
      this._contarGrupos(); this._filtrarBotoes();
    },

    /** [304ª] contadores "(N, M escondidos)" de cada grupo */
    _contarGrupos() {
      const lista = this._modal && this._modal.querySelector('.expapp-bt-lista'); if (!lista) return;
      lista.querySelectorAll(':scope > details').forEach((d) => {
        const cbs = d.querySelectorAll('input[data-sel]'), esc3 = [...cbs].filter((x) => !x.checked).length;
        d.querySelector('summary .d').textContent = `(${cbs.length}${esc3 ? `, ${esc3} escondido(s)` : ''})`;
      });
    },

    /** [304ª] busca: só esconde/mostra linhas e grupos (nada é refeito) */
    _filtrarBotoes() {
      const lista = this._modal && this._modal.querySelector('.expapp-bt-lista'); if (!lista) return;
      const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      const nt = norm(this._termoBotoes || '');
      lista.querySelectorAll(':scope > details').forEach((d) => {
        let algum = false;
        d.querySelectorAll('.expapp-bt').forEach((l) => { const ok = !nt || norm(l.textContent + ' ' + (l.title || '') + ' ' + d.dataset.grupo).includes(nt); l.style.display = ok ? '' : 'none'; if (ok) algum = true; });
        d.style.display = algum ? '' : 'none';
        if (nt && algum && !d._abertoPelaBusca && !d.open) { d.open = true; d._abertoPelaBusca = true; }
      });
    },

    _status(txt, frac) {
      const m = this._modal; if (!m) return;
      m.querySelector('#expapp-status').textContent = txt || '';
      const b = m.querySelector('#expapp-barra');
      if (frac == null) { b.classList.add('hidden'); return; }
      b.classList.remove('hidden'); b.firstElementChild.style.width = Math.round(Math.max(0, Math.min(1, frac)) * 100) + '%';
    },

    /** De onde ler os arquivos do app: http(s) lê direto; file:/// pede a pasta do app. */
    async _obterFonte() {
      if (/^https?:$/.test(location.protocol)) {
        const lista = await this._lista();
        if (!lista.length) throw new Error('Lista de arquivos do app (js/lista-arquivos-app.js) não encontrada.');
        return {
          descricao: 'servidor',
          caminhos: lista.map(([p]) => p),
          ler: async (p) => { const r = await fetch(p, { cache: 'no-store' }); if (!r.ok) throw new Error(r.status + ' ' + p); return new Uint8Array(await r.arrayBuffer()); },
        };
      }
      const arquivos = new Map(); // caminho relativo (com a pasta escolhida na frente) → File | FileSystemFileHandle
      if (window.showDirectoryPicker) {
        /* [313ª] a pasta do app escolhida antes fica guardada (js/arquivos-app.js): com a permissão ainda valendo, não pergunta de novo */
        let dir = null; const AA = window.ArquivosApp;
        try { const g = AA && await AA.pastaGuardada(); if (g && await AA.permissao(g, true) && await AA.ehRaiz(g)) dir = g; } catch (e) { dir = null; }
        if (!dir) {
          /* [374ª D] "Deve ter a informação que a pasta que deve ser escolhida é a pasta do próprio app para que os arquivos contidos ali sejam usados
             para montar a exportação." — antes do seletor, uma janelinha diz QUAL pasta escolher (o caminho do app aberto agora) e para quê; o
             seletor abre no clique do botão dela (o navegador só abre o seletor logo depois de um clique) */
          try { dir = await window.ExportarApp._pedirPasta374((dd) => window.showDirectoryPicker({ id: 'catalogo-app', mode: 'read' }).then(dd)); } catch (e) { if (e && e.name === 'AbortError') return null; throw e; }
          if (!dir) return null;
          try { if (AA && await AA.ehRaiz(dir)) await AA.guardarPasta(dir); } catch (e) { /* ignora */ }
        }
        /* [313ª] só a pasta .git fica de fora da leitura (o resto é filtrado depois, conforme o tipo de exportação) */
        const andar = async (h, pre, nivel) => {
          for await (const [nome, filho] of h.entries()) {
            if (nome === '.git' || (filho.kind === 'directory' && ((nome === 'dist' && nivel === 0) || (nome === 'node_modules' && /(^|\/)tools\/build\/$/.test(pre))))) continue;
            if (filho.kind === 'directory') { if (nivel < 16) await andar(filho, pre + nome + '/', nivel + 1); } else arquivos.set(pre + nome, filho);
          }
        };
        this._status('Lendo a lista de arquivos da pasta…');
        await andar(dir, dir.name + '/', 0);
      } else {
        const files = await window.ExportarApp._pedirPasta374((dd) => new Promise((ok) => {   /* [374ª D] mesma explicação antes do seletor comum */
          const inp = document.createElement('input'); inp.type = 'file'; inp.webkitdirectory = true; inp.multiple = true;
          inp.onchange = () => ok([...(inp.files || [])]); inp.oncancel = () => ok([]);
          inp.click();
        }).then(dd)) || [];
        if (!files.length) return null;
        files.forEach((f) => { const p = f.webkitRelativePath || f.name; if (!/(^|\/)\.git\/|(^|\/)tools\/build\/node_modules\/|^[^/]+\/dist\//.test(p)) arquivos.set(p, f); });
      }
      // raiz = a pasta (escolhida ou uma dentro dela) que tem o index.html e o js/modulos-app.js
      const raizes = [...arquivos.keys()].filter((k) => k.endsWith('/index.html')).map((k) => k.slice(0, -'index.html'.length))
        .filter((r) => arquivos.has(r + 'js/modulos-app.js')).sort((a, b) => a.length - b.length);
      if (!raizes.length) throw new Error('Essa pasta não é a do app: não achei o index.html junto com js/modulos-app.js. Escolha a pasta do próprio app' + (window.ExportarApp._pastaDoApp374() ? ' (' + window.ExportarApp._pastaDoApp374() + ')' : '') + ' — a que tem o index.html que está aberto agora.');
      const raiz = raizes[0];
      const caminhos = [...arquivos.keys()].filter((k) => k.startsWith(raiz)).map((k) => k.slice(raiz.length));
      return {
        descricao: 'pasta ' + raiz.replace(/\/$/, ''),
        caminhos,
        ler: async (p) => { const h = arquivos.get(raiz + p); const f = h.getFile ? await h.getFile() : h; return new Uint8Array(await f.arrayBuffer()); },
      };
    },

    /** [374ª D] caminho da pasta do app aberto agora (em file:///), para dizer qual pasta escolher. */
    _pastaDoApp374() {
      try { if (location.protocol !== 'file:') return ''; let p = decodeURIComponent(location.pathname).replace(/\/[^/]*$/, ''); if (/^\/[A-Za-z]:\//.test(p)) p = p.slice(1).replace(/\//g, '\\'); return p; } catch (e) { return ''; }
    },
    /** [374ª D] janelinha "escolha a pasta do próprio app" antes do seletor de pasta; abrir(dd) abre o seletor e chama dd(resultado). */
    _pedirPasta374(abrir) {
      return new Promise((ok, ko) => {
        const pasta = this._pastaDoApp374(), esc2 = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
        const d = document.createElement('div'); d.className = 'pasta374'; d.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;font:13px system-ui,sans-serif';
        d.innerHTML = '<div role="dialog" style="background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:12px;padding:16px 18px;width:min(560px,94vw);box-shadow:0 12px 40px rgba(0,0,0,.6)">'
          + '<b style="font-size:15px">📁 Escolha a pasta do próprio app</b>'
          + '<p style="margin:8px 0">Para montar a exportação, o app copia os <b>arquivos dele mesmo</b> (index.html, js/, css/, lib/, assets/…). Aberto direto do computador (file:///), o navegador só deixa ler esses arquivos se você escolher a pasta do app.</p>'
          + (pasta ? '<p style="margin:8px 0">Escolha esta pasta (a que tem o <code>index.html</code> que está aberto agora):<br><code style="display:block;margin-top:4px;padding:6px 8px;background:#020617;border:1px solid #334155;border-radius:6px;user-select:all;word-break:break-all">' + esc2(pasta) + '</code></p>' : '<p style="margin:8px 0">Escolha a pasta que tem o <code>index.html</code> do app (e as pastas <code>js</code>, <code>css</code>, <code>lib</code>, <code>assets</code>).</p>')
          + '<p style="margin:8px 0;opacity:.8">Nada na pasta é alterado: o app só lê. Se o navegador perguntar, permita a leitura.</p>'
          + '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:10px"><button type="button" data-n style="padding:6px 12px;border-radius:8px;border:1px solid #475569;background:#1e293b;color:inherit">Cancelar</button><button type="button" data-s style="padding:6px 12px;border-radius:8px;border:1px solid #3b82f6;background:#2563eb;color:#fff;font-weight:600">📁 Escolher a pasta…</button></div></div>';
        document.body.appendChild(d);
        ['pointerdown', 'mousedown', 'keydown', 'wheel', 'click'].forEach((t) => d.addEventListener(t, (e) => e.stopPropagation()));
        const fim = (v, er) => { d.remove(); if (er) ko(er); else ok(v); };
        d.querySelector('[data-n]').onclick = () => fim(null);
        d.addEventListener('keydown', (e) => { if (e.key === 'Escape') fim(null); });
        d.querySelector('[data-s]').onclick = () => { d.style.display = 'none'; try { abrir((r) => fim(r)).catch((er) => fim(null, er)); } catch (er) { fim(null, er); } };
        setTimeout(() => { try { d.querySelector('[data-s]').focus(); } catch (e) { /* ignora */ } }, 30);
      });
    },

    _texto(bytes) { return new TextDecoder('utf-8').decode(bytes); },

    /** index.html só com as tags das funcionalidades marcadas. */
    _recortarIndex(html, fica) {
      let n = 0;
      // só fora dos comentários HTML (uma tag citada dentro de um comentário fica como está — e o marcador
      // "<!-- … -->" posto no lugar não pode cair dentro de outro comentário, onde fecharia o de fora)
      const trocar = (t) => t
        .replace(/<script src="([^"]+)"><\/script>/g, (m, src) => (fica(src) ? m : (n++, `<!-- [versão exportada] fora: ${src} -->`)))
        .replace(/<link rel="stylesheet" href="([^"]+)">/g, (m, href) => (fica(href) ? m : (n++, `<!-- [versão exportada] fora: ${href} -->`)));
      html = html.split(/(<!--[\s\S]*?-->)/).map((parte, i) => (i % 2 ? parte : trocar(parte))).join('');
      return { html, removidas: n };
    },

    /** sw.js com o APP_SHELL só dos arquivos que foram, e um CACHE_VERSION próprio da versão. */
    _recortarSW(js, fica, sufixo) {
      js = js.replace(/^(\s*)'\.\/([^']*)',(.*)$/gm, (m, ind, p) => (!p || fica(p) ? m : `${ind}// [versão exportada] fora: ./${p}`));
      // (sem sufixo = app completo: volta ao nome base; o sufixo antigo de uma versão já exportada é trocado, não somado)
      js = js.replace(/const CACHE_VERSION = '([^']+)';/, (m, v) => { const base = v.replace(/^(catalogo-v\d+).*$/, '$1'); return `const CACHE_VERSION = '${sufixo ? base + '-' + sufixo : base}';`; });
      return js;
    },

    /** [303ª] Ruidário ou VanishCam sozinho: só a pasta da ferramenta (o index.html dela vira o da versão), sem o app.
     *  Pedido verbatim: "deve ter uma subopção para poder ser só eles ou como sendo parte do app (com o cabeçalho do app)". */
    async _gerarSozinho(fonte, id, nivel) {
      const M = window.ModulosApp;
      const prefixo = ((M.ARQUIVOS[id] && M.ARQUIVOS[id].prefixos) || [id + '/'])[0];
      const plano = fonte.caminhos.filter((p) => p.startsWith(prefixo) && !IGNORAR.some((r) => r.test(p.slice(prefixo.length)))).sort();
      if (!plano.includes(prefixo + 'index.html')) throw new Error(`${prefixo}index.html não encontrado em ${fonte.descricao}`);
      this._status('Carregando o compressor…');
      if (!window.JSZip) await carregarScript('lib/jszip.min.js');
      const zip = new window.JSZip();
      const pasta = id + '/';
      let lidos = 0, bytes = 0;
      for (const p of plano) {
        const dados = await fonte.ler(p);
        zip.file(pasta + p.slice(prefixo.length), dados, JA_COMPRIMIDOS.test(p) ? { compression: 'STORE' } : undefined);
        bytes += dados.length;
        if (++lidos % 10 === 0 || lidos === plano.length) this._status(`Lendo ${lidos} de ${plano.length} arquivos (${fmtMB(bytes)})…`, 0.5 * lidos / plano.length);
      }
      const agora = new Date(), f = M.info(id);
      zip.file(pasta + 'LEIA-ME-VERSAO.txt', [
        `${f.rotulo} — exportado sozinho do app Catalogação de Itens em ${agora.toLocaleString('pt-BR')}`, '',
        'Como abrir: dê duplo clique em index.html (funciona direto do computador, em file:///).',
        'É só a ferramenta, na tela inteira — sem o cabeçalho, as Configurações e o resto do app.', '',
      ].join('\r\n'));
      this._status('Comprimindo…', 0.5);
      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: nivel }, streamFiles: true },
        (meta) => this._status(`Comprimindo… ${Math.round(meta.percent)}%`, 0.5 + meta.percent / 200));
      const nome = id + '-' + agora.toISOString().slice(0, 10) + '.zip';
      if (window.Utils && Utils.downloadBlob) Utils.downloadBlob(blob, nome, { notify: false });
      this._ultimo = { nome, arquivos: plano.length + 1, bytes, zip: blob.size, removidas: 0, fonte: fonte.descricao, ativas: [id], sozinho: true };
      this._status(`✅ ${nome} — ${plano.length + 1} arquivos, ${fmtMB(bytes)} → ${fmtMB(blob.size)} (só ${f.rotulo}).`, 1);
      if (window.Utils) Utils.toast('📦 Exportado: ' + nome, { type: 'ok' });
    },

    /** [314ª] 🪟 Só os programas de escritório escolhidos: pasta catalogacao-escritorio/ com um index.html próprio (tela inicial
     *  js/escritorio-sozinho.js), os arquivos do núcleo de escritório (js/os-simulators/app-*) e, com o Anotador, o simulador de janelas que ele
     *  usa. Nada do resto do app. */
    async _gerarEscritorio(fonte, nivel) {
      const progs = PROGRAMAS_ESCRITORIO.filter(([k]) => this._escritorio.programas.has(k)), soAnot = progs.every(([k]) => k === 'anotador'), comAnot = progs.some(([k]) => k === 'anotador');
      const ordem = ['js/os-simulators/app-office-core/OfficeCore.js', 'js/os-simulators/app-office-core/OfficeTextureEngine.js', 'js/os-simulators/app-doc-writer/DocWriter.js', 'js/os-simulators/app-sheet-calc/SheetCalc.js', 'js/os-simulators/app-sheet-calc/planilha-funcoes-350.js', 'js/os-simulators/app-office-core/office-extras.js', 'js/os-simulators/app-office-core/EditorConteudo.js', 'js/os-simulators/app-office-core/escritorio-apps-350.js'];   /* [350ª] + fórmulas/ajuda da Planilha e os programas separados */
      const scripts = ['js/os-simulators/app-office-core/arquivos-dialogo-350.js'].concat(soAnot ? [] : ordem).concat(comAnot ? ARQ_ANOTADOR : []).concat(['js/escritorio-sozinho.js']);   /* [350ª] janela de arquivos do SO em todos */
      const faltam = scripts.filter((p) => fonte.caminhos.indexOf(p) < 0); if (faltam.length) throw new Error('arquivos do escritório não encontrados em ' + fonte.descricao + ': ' + faltam.join(', '));
      this._status('Carregando o compressor…');
      if (!window.JSZip) await carregarScript('lib/jszip.min.js');
      const zip = new window.JSZip(), pasta = 'catalogacao-escritorio/', agora = new Date(); let bytes = 0, n = 0;
      for (const p of scripts) { const d = await fonte.ler(p); zip.file(pasta + p, d); bytes += d.length; n++; this._status(`Lendo ${n} de ${scripts.length} arquivos (${fmtMB(bytes)})…`, 0.5 * n / scripts.length); }
      const html = ['<!DOCTYPE html>', '<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">',
        '<title>Escritório — ' + progs.map(([, r]) => r.replace(/^\S+ /, '')).join(', ') + '</title>',
        '<script>window.ESCRITORIO_PROGRAMAS = ' + JSON.stringify(progs.map(([k]) => k)) + '; window.ESCRITORIO_SOZINHO = true;</' + 'script>',
        ...scripts.map((p) => '<script src="' + p + '"></' + 'script>'),
        '</head><body><div id="escritorio"></div></body></html>', ''].join('\n');
      zip.file(pasta + 'index.html', html);
      zip.file(pasta + 'LEIA-ME-VERSAO.txt', ['Escritório do app Catalogação de Itens — exportado sozinho em ' + agora.toLocaleString('pt-BR'), '',
        'Como abrir: dê duplo clique em index.html (funciona direto do computador, em file:///, e offline).', '',
        'Programas: ' + progs.map(([, r]) => r).join(', ') + '.',
        'Os documentos ficam guardados neste navegador (💾 Salvar / 📂 Abrir) ou em arquivos (⬇ .json, ⬇ PNG).', ''].join('\r\n'));
      this._status('Comprimindo…', 0.5);
      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: nivel } }, (meta) => this._status(`Comprimindo… ${Math.round(meta.percent)}%`, 0.5 + meta.percent / 200));
      const nome = 'catalogacao-escritorio-' + progs.map(([k]) => k.slice(0, 3)).join('') + '-' + agora.toISOString().slice(0, 10) + '.zip';
      if (window.Utils && Utils.downloadBlob) Utils.downloadBlob(blob, nome, { notify: false });
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
      this._ultimo = { nome, arquivos: scripts.length + 2, bytes, zip: blob.size, fonte: fonte.descricao, escritorio: progs.map(([k]) => k) };
      this._status(`✅ ${nome} — só o escritório (${progs.map(([, r]) => r).join(', ')}), ${scripts.length + 2} arquivos, ${fmtMB(bytes)} → ${fmtMB(blob.size)}.`, 1);
      if (window.Utils) Utils.toast('📦 Escritório exportado: ' + nome, { type: 'ok' });
    },

    /** [313ª] 🗂️ App inteiro: a pasta do app como está (todas as pastas e arquivos), menos a .git — como compactar a pasta.
     *  Nada é recortado nem regerado, exceto a js/lista-arquivos-app.js (refeita com o que foi de fato no pacote). */
    async _gerarInteiro(fonte, nivel, incluirDados) {
      const plano = fonte.caminhos.filter((p) => !FORA_DO_INTEIRO.some((r) => r.test(p))).sort();
      if (!plano.includes('index.html')) throw new Error('index.html não encontrado em ' + fonte.descricao);
      this._status('Carregando o compressor…');
      if (!window.JSZip) await carregarScript('lib/jszip.min.js');
      const zip = new window.JSZip(), pasta = 'catalogacao-itens/', lista = [], falhas = [];
      let lidos = 0, bytes = 0;
      for (const p of plano) {
        if (p === 'js/lista-arquivos-app.js') { lidos++; continue; }
        try {
          const dados = await fonte.ler(p);
          zip.file(pasta + p, dados, JA_COMPRIMIDOS.test(p) ? { compression: 'STORE' } : undefined);
          lista.push([p, dados.length]); bytes += dados.length;
        } catch (e) { falhas.push(p + ' (' + (e && e.message ? e.message : e) + ')'); }
        if (++lidos % 20 === 0 || lidos === plano.length) this._status(`Lendo ${lidos} de ${plano.length} arquivos (${fmtMB(bytes)})…`, 0.5 * lidos / plano.length);
      }
      const agora = new Date();
      const leia = [
        'Catalogação de Itens — APP INTEIRO exportado em ' + agora.toLocaleString('pt-BR'),
        '', 'Como abrir: dê duplo clique em index.html (funciona direto do computador, em file:///).',
        '', 'É a pasta do app como estava, com todas as pastas e arquivos (só a pasta .git ficou de fora).',
        `Arquivos: ${lista.length + 1} (${fmtMB(bytes)} antes de comprimir), lidos de ${fonte.descricao}.`,
        ...(falhas.length ? ['', `⚠️ ${falhas.length} arquivo(s) não puderam ser lidos e ficaram de fora:`, ...falhas.map((f) => '  - ' + f)] : []),
        ...(incluirDados ? ['', 'Seus dados estão em dados/. Para usá-los: Configurações → ⬆️ Importar backup → escolha o .json.'] : []), '',
      ].join('\r\n');
      if (!plano.includes('LEIA-ME-VERSAO.txt')) { zip.file(pasta + 'LEIA-ME-VERSAO.txt', leia); lista.push(['LEIA-ME-VERSAO.txt', new Blob([leia]).size]); }
      lista.push(['js/lista-arquivos-app.js', 0]); lista.sort((a, b) => (a[0] < b[0] ? -1 : 1));
      zip.file(pasta + 'js/lista-arquivos-app.js', '/* js/lista-arquivos-app.js — arquivos desta versão do app (caminho, bytes), usada por "📦 Exportar versão do app".\n'
        + ' * Gerada automaticamente — não precisa editar. */\n'
        + `window.LISTA_ARQUIVOS_APP = { geradoEm: '${agora.toISOString()}', arquivos: ${JSON.stringify(lista)} };\n`);
      if (incluirDados && window.DB && DB.exportAll) { this._status('Copiando os dados deste aparelho…', 0.5); zip.file(pasta + 'dados/catalogacao-backup-' + agora.toISOString().slice(0, 10) + '.json', JSON.stringify(await DB.exportAll())); }
      this._status('Comprimindo…', 0.5);
      const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: nivel }, streamFiles: true },
        (meta) => this._status(`Comprimindo… ${Math.round(meta.percent)}%`, 0.5 + meta.percent / 200));
      const nome = 'catalogacao-itens-inteiro-' + agora.toISOString().slice(0, 10) + '.zip';
      if (window.Utils && Utils.downloadBlob) Utils.downloadBlob(blob, nome, { notify: false });
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
      this._ultimo = { nome, arquivos: lista.length, bytes, zip: blob.size, removidas: 0, fonte: fonte.descricao, inteiro: true, falhas };
      this._status(`✅ ${nome} — app inteiro, ${lista.length} arquivos, ${fmtMB(bytes)} → ${fmtMB(blob.size)} (lidos de ${fonte.descricao})${falhas.length ? ` — ⚠️ ${falhas.length} não puderam ser lidos (ver LEIA-ME-VERSAO.txt)` : ''}.`, 1);
      if (window.Utils) Utils.toast('📦 App inteiro exportado: ' + nome, { type: falhas.length ? 'warn' : 'ok' });
    },

    async gerar({ incluirDados = false, nivel = 6, soDisponiveis = false } = {}) {
      if (this._gerando) return;
      const M = window.ModulosApp;
      const btn = this._modal && this._modal.querySelector('#expapp-gerar');
      this._gerando = true; if (btn) btn.disabled = true;
      try {
        // 1º a pasta (o seletor precisa do clique "fresco" do botão)
        this._status(/^https?:$/.test(location.protocol) ? 'Lendo os arquivos do app…' : 'Escolha a pasta do app (a que tem o index.html)…');
        const fonte = await this._obterFonte();
        if (!fonte) { this._status('Cancelado — nenhuma pasta escolhida.'); return; }
        if (this._inteiro) { await this._gerarInteiro(fonte, nivel, incluirDados); return; }   // [313ª] 🗂️ app inteiro
        const ativas = M.resolver([...this._sel].filter((x) => M.ehFuncionalidade(x)));   // [302ª] + módulos internos (base, configMapa, motor) conforme a seleção
        if (![...ativas].some((x) => M.ehFuncionalidade(x))) { this._status('⚠️ Marque pelo menos uma funcionalidade.'); return; }
        if (this._sel.has('office') && this._escritorio && this._escritorio.sozinho) { await this._gerarEscritorio(fonte, nivel); return; }   // [314ª] só os programas de escritório
        const sozinho = this._sozinhoAtual();
        if (sozinho) { await this._gerarSozinho(fonte, sozinho, nivel); return; }   // [303ª] Ruidário/VanishCam sozinho
        const progEsc = ativas.has('office') && this._escritorio ? this._escritorio.programas : null;   // [314ª]
        const fica = (p) => { const c = this.classeDe(p); return ativas.has(c) || this._sel.has(c) || !!(progEsc && progEsc.has('anotador') && ARQ_ANOTADOR.indexOf(p) >= 0); };
        const plano = fonte.caminhos.filter((p) => !GERADOS.includes(p) && !IGNORAR.some((r) => r.test(p)) && fica(p)).sort();
        if (!fonte.caminhos.includes('index.html')) throw new Error('index.html não encontrado em ' + fonte.descricao);

        this._status('Carregando o compressor…');
        if (!window.JSZip) await carregarScript('lib/jszip.min.js');
        const zip = new window.JSZip();
        const recortado = M.FUNCIONALIDADES.some((f) => !ativas.has(f.id));
        const sufixo = recortado ? M.FUNCIONALIDADES.filter((f) => ativas.has(f.id)).map((f) => f.id.slice(0, 3)).join('') : '';
        // [302ª] nome da pasta: a funcionalidade, quando é só uma (ex.: catalogacao-itens-ruidario); senão "personalizado"
        const so302 = M.FUNCIONALIDADES.filter((f) => ativas.has(f.id));
        const pasta = 'catalogacao-itens' + (recortado ? '-' + (so302.length === 1 ? so302[0].id.toLowerCase() : 'personalizado') : '') + '/';
        const lista = [];
        let lidos = 0, bytes = 0;
        for (const p of plano) {
          const dados = await fonte.ler(p);
          zip.file(pasta + p, dados, JA_COMPRIMIDOS.test(p) ? { compression: 'STORE' } : undefined);
          lista.push([p, dados.length]); bytes += dados.length;
          if (++lidos % 20 === 0 || lidos === plano.length) this._status(`Lendo ${lidos} de ${plano.length} arquivos (${fmtMB(bytes)})…`, 0.5 * lidos / plano.length);
        }
        // arquivos gerados para esta versão
        const idx = this._recortarIndex(this._texto(await fonte.ler('index.html')), fica);
        const swTxt = fonte.caminhos.includes('sw.js') ? this._recortarSW(this._texto(await fonte.ler('sw.js')), fica, sufixo) : null;
        const agora = new Date();
        const nomesAtivas = M.FUNCIONALIDADES.filter((f) => ativas.has(f.id)).map((f) => `${f.icone} ${f.rotulo}`);
        const nomesFora = M.FUNCIONALIDADES.filter((f) => !ativas.has(f.id)).map((f) => `${f.icone} ${f.rotulo}`);
        const gerados = {
          'index.html': idx.html,
          'js/funcionalidades-ativas.js': `/* js/funcionalidades-ativas.js — gerado por "📦 Exportar versão do app" em ${agora.toLocaleString('pt-BR')}.\n`
            + ` * Funcionalidades desta versão (lido por js/modulos-app.js; ver js/exportar-app.js). */\n`
            + `window.FUNCIONALIDADES_ATIVAS = ${recortado ? JSON.stringify([...ativas]) : 'null'};\n`
            // [303ª] arquivos de apoio marcados (as Configurações escondem o "Servidor e rede" sem o servidor) e os botões
            // escondidos na aba 🔬 Detalhada (js/personalizar-botoes.js)
            + `window.APOIO_ATIVOS = ${JSON.stringify(M.APOIO.filter((x) => this._sel.has(x.id)).map((x) => x.id))};\n`
            + `window.EXPORTAR_SO_DISPONIVEIS = ${soDisponiveis ? 'true' : 'false'};   // [304ª] 📦 Exportar versão do app mostra só o que esta versão tem\n`
            + `window.BOTOES_OCULTOS = ${JSON.stringify([...this._ocultos.values()].map((o) => ({ sel: o.sel, rotulo: o.rotulo, tela: o.tela || '' })), null, 1)};\n`
            // [305ª] padrões do app ("📌 Definir padrões" na prévia): configuração ausente → vale o padrão (js/db.js)
            + `window.PADROES_APP = ${this._padroes ? JSON.stringify(this._padroes) : 'null'};\n`
            // [314ª] programas de escritório desta versão (null = todos)
            + `window.ESCRITORIO_PROGRAMAS = ${progEsc && progEsc.size < PROGRAMAS_ESCRITORIO.length ? JSON.stringify([...progEsc]) : 'null'};\n`,
          'LEIA-ME-VERSAO.txt': [
            'Catalogação de Itens — versão exportada em ' + agora.toLocaleString('pt-BR'),
            '',
            'Como abrir: dê duplo clique em index.html (funciona direto do computador, em file:///).',
            '',
            'Funcionalidades incluídas:', ...nomesAtivas.map((n) => '  - ' + n),
            ...(nomesFora.length ? ['', 'Ficaram de fora (os arquivos delas não estão neste pacote):', ...nomesFora.map((n) => '  - ' + n)] : []),
            ...(recortado ? ['', 'Modo de operação: ' + ([ativas.has('conferencia') ? '"Conferência de patrimônios"' : '', (ativas.has('planta') || ativas.has('fotos') || ativas.has('ver3d')) ? '"Mapeamento de ambientes"' : ''].filter(Boolean).join(' e ') || 'só as ferramentas, no rodapé') + '.',
              'Vão junto, sem precisar marcar: ' + M.INTERNOS.filter((x) => ativas.has(x.id)).map((x) => x.rotulo).join(', ') + '.'] : []),
            '', 'Ao importar um .json (Configurações → ⬆️ Importar backup), a versão aplica o que consegue usar e avisa o que ficou de fora.',
            ...(this._ocultos.size ? ['', `Botões escondidos nesta versão (${this._ocultos.size}):`, ...[...this._ocultos.values()].map((o) => `  - ${o.tela ? o.tela + ' › ' : ''}${o.rotulo}`)] : []),
            ...(incluirDados ? ['', 'Seus dados estão em dados/. Para usá-los: Configurações → ⬆️ Importar backup → escolha o .json.'] : []),
            '', `Arquivos do app: ${plano.length} (${fmtMB(bytes)} antes de comprimir), mais os gerados para esta versão (index.html, sw.js, js/funcionalidades-ativas.js, js/lista-arquivos-app.js e este LEIA-ME).`, '',
          ].join('\r\n'),
        };
        if (swTxt) gerados['sw.js'] = swTxt;
        Object.keys(gerados).forEach((p) => lista.push([p, new Blob([gerados[p]]).size]));
        lista.sort((a, b) => (a[0] < b[0] ? -1 : 1));
        gerados['js/lista-arquivos-app.js'] = '/* js/lista-arquivos-app.js — arquivos desta versão do app (caminho, bytes), usada por "📦 Exportar versão do app".\n'
          + ' * Gerada automaticamente — não precisa editar. */\n'
          + `window.LISTA_ARQUIVOS_APP = { geradoEm: '${agora.toISOString()}', arquivos: ${JSON.stringify(lista)} };\n`;
        Object.entries(gerados).forEach(([p, t]) => zip.file(pasta + p, t));
        if (incluirDados && window.DB && DB.exportAll) {
          this._status('Copiando os dados deste aparelho…', 0.5);
          const dump = await DB.exportAll();
          zip.file(pasta + 'dados/catalogacao-backup-' + agora.toISOString().slice(0, 10) + '.json', JSON.stringify(dump));
        }
        this._status('Comprimindo…', 0.5);
        const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: nivel }, streamFiles: true },
          (meta) => this._status(`Comprimindo… ${Math.round(meta.percent)}%`, 0.5 + meta.percent / 200));
        const nome = pasta.replace(/\/$/, '') + '-' + agora.toISOString().slice(0, 10) + '.zip';
        if (window.Utils && Utils.downloadBlob) Utils.downloadBlob(blob, nome, { notify: false });
        else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); }
        this._ultimo = { nome, arquivos: lista.length, bytes, zip: blob.size, removidas: idx.removidas, fonte: fonte.descricao, ativas: [...ativas] };
        this._status(`✅ ${nome} — ${lista.length} arquivos, ${fmtMB(bytes)} → ${fmtMB(blob.size)} (lidos de ${fonte.descricao}).`, 1);
        if (window.Utils) Utils.toast('📦 Versão do app exportada: ' + nome, { type: 'ok' });
      } catch (e) {
        console.error('[ExportarApp] falhou:', e);
        this._status('⚠️ Não foi possível exportar: ' + (e && e.message ? e.message : e));
      } finally {
        this._gerando = false; if (btn) btn.disabled = false;
      }
    },
  };

  window.ExportarApp = ExportarApp;
})();
