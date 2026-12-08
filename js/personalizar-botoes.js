/* js/personalizar-botoes.js — botões escondidos numa versão exportada e o "escolher botões" da pré-visualização
 * (window.PersonalizarBotoes).
 *
 * [303ª] NOVO — pedido verbatim: "Sobre poder exportar uma versão do app, deve haver a versão simples (que é a atual) e a
 * versão detalhada (em que se pode ativar/desativar todos os botões de todas as telas do app e poder ter uma
 * pré-visualização de como vai ficar o app com o que foi marcado, ou seja, como aparecerá na tela ao ser carregado no
 * navegador)."
 *
 *  - Versão exportada: js/funcionalidades-ativas.js traz window.BOTOES_OCULTOS = [{ sel, rotulo, tela }]; aqui vira uma
 *    folha de estilo "sel { display:none !important }" — vale para a tela já montada e para as que montarem depois.
 *  - Pré-visualização (app dentro do <iframe> do exportador, ver js/previa-exportacao.js): conversa com a janela do
 *    exportador por postMessage { pbExport: true, tipo, ... }:
 *      recebe 'ocultos' (lista), 'escolher' (liga/desliga o modo de clicar para esconder), 'listar', 'navegar' (tela);
 *      envia 'pronto', 'lista' (botões visíveis da tela atual, por grupo) e 'alternar' (botão clicado no modo escolher).
 *    No modo escolher, o clique não aciona o botão: só marca/desmarca; os escondidos ficam esmaecidos e tracejados (para
 *    dar para trazê-los de volta).
 *  - Seletor de cada botão: #id; senão um atributo estável (data-view, data-cat, data-tab, data-aba, data-id, title);
 *    senão o caminho a partir do ancestral com id mais próximo.
 * Módulo: base (vai em toda versão). Funciona em file:/// (só <script> comum).
 */
(function () {
  'use strict';
  const CLICAVEIS = 'button, [role="button"], a[href], label.btn, label.radio-opt, label.field, select, input:not([type="hidden"]), summary';
  const DENTRO_DE_ROTULO = 'label.radio-opt, label.field, label.btn';
  /** [304ª] dono "clicável" de um controle: o <label> em volta (qualquer um), para a lista mostrar o texto dele e não o "on" do checkbox */
  const donoDe = (el) => { if (!el || !el.matches) return el; if (el.matches('input, select, textarea')) { const l = el.closest('label'); if (l) return l; } return (el.parentElement && el.parentElement.closest(DENTRO_DE_ROTULO)) || el; };
  /** [304ª] menus soltos no <body> (o ❓ Ajuda e outros popovers) — nome do grupo na lista */
  const MENUS = '.map2d-formactx-popover, [role="menu"], .dropdown-menu, .popover, .menu-flutuante';
  const cssEsc = (s) => (window.CSS && CSS.escape ? CSS.escape(s) : String(s).replace(/[^\w-]/g, (c) => '\\' + c));
  const attrEsc = (s) => String(s).replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  const limpa = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const valido = (sel) => { try { document.querySelector(sel); return true; } catch (e) { return false; } };
  const idEstavel = (id) => id && !/\d{5,}|[0-9a-f]{8}-[0-9a-f]{4}|^[0-9]/.test(id);

  const PB = {
    _ocultos: new Map(),
    _escolher: false,
    _estilo: null,

    /** Aplica a lista [{ sel, rotulo, tela }] (substitui a anterior). */
    aplicar(lista) {
      this._ocultos = new Map((lista || []).filter((o) => o && o.sel && valido(o.sel)).map((o) => [o.sel, o]));
      this._css();
    },
    lista() { return [...this._ocultos.values()]; },

    _css() {
      if (!this._estilo) {
        this._estilo = document.createElement('style'); this._estilo.id = 'pb-botoes-ocultos';
        (document.head || document.documentElement).appendChild(this._estilo);
      }
      const sels = [...this._ocultos.keys()];
      let css = '';
      if (sels.length) css += this._escolher
        ? sels.join(',\n') + ' { outline: 2px dashed #ff5a5a !important; outline-offset: -2px; opacity: .35 !important; }\n'
        : sels.join(',\n') + ' { display: none !important; }\n';
      if (this._escolher) css += '.pb-alvo { outline: 2px solid #00e5ff !important; outline-offset: -2px; cursor: crosshair !important; }\nhtml.pb-escolher * { cursor: crosshair !important; }\n';
      this._estilo.textContent = css;
    },

    /** Seletor estável para o elemento. */
    seletorDe(el) {
      if (!el || el.nodeType !== 1) return null;
      const unico = (s) => { try { const t = document.querySelectorAll(s); return t.length === 1 && t[0] === el; } catch (e) { return false; } };
      if (idEstavel(el.id) && unico('#' + cssEsc(el.id))) return '#' + cssEsc(el.id);
      const tag = el.tagName.toLowerCase();
      /* [304ª] rótulo (<label>) sem id cujo controle tem id: label:has(#id) — estável mesmo se a tela mudar de estrutura */
      if (tag === 'label') { const c = el.querySelector('input[id], select[id], textarea[id]'); if (c && idEstavel(c.id)) { const sh = 'label:has(#' + cssEsc(c.id) + ')'; if (unico(sh)) return sh; } }
      const cls = [...el.classList].filter((c) => !/^(active|pb-alvo|hidden|disabled|sel|on|aberto)$/.test(c))[0];
      const base = tag + (cls ? '.' + cssEsc(cls) : '');
      for (const a of ['data-view', 'data-cat', 'data-tab', 'data-aba', 'data-id', 'data-acao', 'data-tool', 'name', 'title', 'aria-label']) {
        const v = el.getAttribute(a);
        if (v && v.length < 160) { const s = `${base}[${a}="${attrEsc(v)}"]`; if (unico(s)) return s; }
      }
      // caminho a partir do ancestral com id mais próximo
      const partes = []; let n = el;
      while (n && n.nodeType === 1 && n !== document.body) {
        if (n !== el && idEstavel(n.id)) { partes.unshift('#' + cssEsc(n.id)); break; }
        const t = n.tagName.toLowerCase(); let i = 1, irmao = n;
        while ((irmao = irmao.previousElementSibling)) if (irmao.tagName === n.tagName) i++;
        partes.unshift(`${t}:nth-of-type(${i})`);
        n = n.parentElement;
      }
      const s = partes.join(' > ');
      return valido(s) ? s : null;
    },

    rotuloDe(el) {
      const t = el.querySelector && el.querySelector(':scope > span > .t, :scope > .t, .lbl, :scope > .t');
      /* [304ª] pedido verbatim: "alguns checkbox tem apenas um label 'On'. Não deve ser assim, deve aparecer o que está sendo
         habilitado/desabilitado" — o "on" era o value do checkbox. Agora: texto do rótulo (o <label> em volta ou o label[for]), aria-label,
         title, placeholder/name e, por último, o texto logo antes do controle; o value só para botões <input type=button>. */
      const ctl = el.matches && el.matches('input, select, textarea');
      const lbl = ctl ? ((el.labels && el.labels[0]) || el.closest('label')) : null;
      const semControles = (n) => { if (!n) return ''; const c = n.cloneNode(true); c.querySelectorAll('select, option, input, textarea, .d').forEach((x) => x.remove()); return limpa(c.textContent); };
      const antes = () => { let p = el.previousSibling, txt = ''; while (p && !txt) { txt = limpa(p.textContent); p = p.previousSibling; } return txt || limpa(el.parentElement && semControles(el.parentElement)); };
      let r = limpa(t ? t.textContent : '') || (lbl ? semControles(lbl) : '') || limpa(el.getAttribute('aria-label'))
        || (ctl ? (limpa(el.getAttribute('title')) || limpa(el.getAttribute('placeholder')) || antes() || limpa(el.getAttribute('name')) || (/^(button|submit)$/i.test(el.type || '') ? limpa(el.value) : '') || (el.type === 'checkbox' ? 'Caixa de marcar' : el.tagName.toLowerCase()))
          : (semControles(el) || limpa(el.getAttribute('title')) || el.tagName.toLowerCase()));
      if (r.length > 70) r = r.slice(0, 67) + '…';
      const tit = limpa(el.getAttribute('title'));
      return { rotulo: r, dica: tit && tit !== r ? tit.slice(0, 140) : '' };
    },

    telaAtual() {
      const id = (window.App && App.current) || '';
      const titulo = limpa((document.getElementById('view-title') || {}).textContent) || id || 'Tela';
      return { id, titulo };
    },

    _visivel(el) { if (!el.getClientRects().length) return false; const cs = getComputedStyle(el); return cs.visibility !== 'hidden'; },

    /** Botões visíveis agora, por grupo (cabeçalho, rodapé, tela atual, janela aberta). */
    listar() {
      const tela = this.telaAtual();
      const grupos = [];
      const colher = (raiz, nome) => {
        if (!raiz) return;
        const vistos = new Set(), itens = [];
        raiz.querySelectorAll(CLICAVEIS).forEach((el) => {
          if (itens.length >= 400) return;
          const dono = donoDe(el);
          if (dono !== el && raiz.contains(dono)) el = dono;   // [304ª] fica o rótulo em volta (com o texto), não o input dentro dele
          if (!this._visivel(el)) return;
          const sel = this.seletorDe(el); if (!sel || vistos.has(sel)) return; vistos.add(sel);
          const r = this.rotuloDe(el);
          itens.push({ sel, rotulo: r.rotulo, dica: r.dica, oculto: this._ocultos.has(sel) });
        });
        if (itens.length) grupos.push({ nome, itens });
      };
      const modais = [...document.querySelectorAll('.modal-backdrop')].filter((m) => this._visivel(m));
      if (modais.length) colher(modais[modais.length - 1], 'Janela aberta em "' + tela.titulo + '"');
      /* [304ª] pedido verbatim: "deve ser possível habilitar/desabilitar os botões que aparecem em 'Ajuda' ('❓'), por exemplo: 'Log de
         alterações', 'Baixar o app', 'Exportar versão do app', 'Sobre' e 'Tela de Abertura'. Neste nível de controle para as demais partes do
         app" — os menus abertos (popovers soltos no <body>) também entram na lista */
      [...document.querySelectorAll(MENUS)].filter((m) => this._visivel(m) && !m.closest('header.topbar, #view, .modal-backdrop')).forEach((m) => {
        colher(m, m.querySelector('#help-changelog, #help-about') ? 'Menu ❓ Ajuda' : 'Menu aberto em "' + tela.titulo + '"');
      });
      colher(document.querySelector('header.topbar'), 'Cabeçalho');
      colher(document.getElementById('view'), 'Tela: ' + tela.titulo);
      colher(document.querySelector('#classic-shell .bottomnav'), 'Rodapé');
      return { tela, grupos };
    },

    // ───────────── pré-visualização (iframe do exportador) ─────────────
    _enviar(msg) { try { window.parent.postMessage(Object.assign({ pbExport: true }, msg), '*'); } catch (e) { /* sem janela pai */ } },

    _alvo(e) {
      const el = e.target && e.target.closest ? e.target.closest(CLICAVEIS) : null;
      if (!el) return null;
      return donoDe(el);   /* [304ª] o rótulo em volta do controle */
    },

    escolher(lig) {
      this._escolher = !!lig;
      document.documentElement.classList.toggle('pb-escolher', this._escolher);
      if (!this._escolher) document.querySelectorAll('.pb-alvo').forEach((n) => n.classList.remove('pb-alvo'));
      this._css();
    },

    _ligarPrevia() {
      const engolir = (e) => {
        if (!this._escolher) return;
        const el = this._alvo(e); if (!el) return;
        e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
        if (e.type !== 'click') return;
        const sel = this.seletorDe(el); if (!sel) return;
        const r = this.rotuloDe(el), tela = this.telaAtual();
        const item = { sel, rotulo: r.rotulo, tela: tela.titulo };
        const oculto = !this._ocultos.has(sel);
        if (oculto) this._ocultos.set(sel, item); else this._ocultos.delete(sel);
        this._css();
        this._enviar({ tipo: 'alternar', item, oculto });
      };
      ['pointerdown', 'mousedown', 'mouseup', 'pointerup', 'click', 'dblclick', 'contextmenu', 'touchstart'].forEach((t) => window.addEventListener(t, engolir, true));   // na window (fase de captura), antes de qualquer outro ouvinte do app
      window.addEventListener('pointermove', (e) => {
        if (!this._escolher) return;
        const el = this._alvo(e);
        document.querySelectorAll('.pb-alvo').forEach((n) => { if (n !== el) n.classList.remove('pb-alvo'); });
        if (el) el.classList.add('pb-alvo');
      }, true);
      window.addEventListener('message', (e) => {
        const d = e.data; if (!d || !d.pbExport || e.source !== window.parent) return;
        if (d.tipo === 'ocultos') { this.aplicar(d.lista); this._avisarLista(true); }
        else if (d.tipo === 'escolher') this.escolher(d.ligado);
        else if (d.tipo === 'listar') this._avisarLista(true);
        else if (d.tipo === 'navegar' && window.App && App.navigate) { try { App.navigate(d.tela); } catch (er) { /* tela ausente */ } }
        else if (d.tipo === 'capturarPadroes') this._capturarPadroes().then((r) => this._enviar(Object.assign({ tipo: 'padroes' }, r))).catch((er) => this._enviar({ tipo: 'padroes', erro: String(er && er.message || er) }));   /* [305ª] 📌 Definir padrões */
      });
      // a cada mudança na tela, manda de novo a lista (só quando mudou)
      let t = null;
      const obs = new MutationObserver(() => { clearTimeout(t); t = setTimeout(() => this._avisarLista(false), 700); });
      const iniciar = () => {
        obs.observe(document.body, { childList: true, subtree: true });
        setTimeout(() => { this._enviar({ tipo: 'pronto', telas: window.App && App.views ? Object.keys(App.titles || {}).filter((k) => { try { return !!App.views[k]; } catch (er) { return false; } }) : [] }); this._avisarLista(true); }, 1200);
      };
      if (document.readyState === 'complete') iniciar(); else window.addEventListener('load', iniciar);
    },
    /** [305ª] "Um botão de 'definir padrões' pega todos os estados atuais da prévia e define como padrões da versão exportada." — as configurações
     *  (banco da prévia: Configurações do app, Configurações do mapa/3D, modo de operação…) e o localStorage da prévia (preferências de tela), sem o
     *  que é passageiro ou aponta para dados (mapa/item aberto, últimos usados, históricos, contadores, chaves de sessão) e sem valores enormes. */
    PASSAGEIRO: /(eventlog|device_?id|^_?cache|current|atual(Id|Mapa)|ultim|^last|recent|hist[oó]ric|^log|contador|^seq|token|senha|password|sess(ao|ion)|padroesAppAplicados|fotoCopiada|backup(Em|At)|aberto(Em|At)|^_t$)/i,
    async _capturarPadroes() {
      const settings = {}, local = {}, fora = [];
      const ok = (k, v) => { if (this.PASSAGEIRO.test(k)) { fora.push(k); return false; } let t = ''; try { t = typeof v === 'string' ? v : JSON.stringify(v); } catch (e) { fora.push(k); return false; } if ((t || '').length > 200000) { fora.push(k); return false; } return true; };
      if (window.DB && DB.getAllSettings) { const all = await DB.getAllSettings(); Object.keys(all).forEach((k) => { if (ok(k, all[k])) settings[k] = all[k]; }); }
      try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i), v = localStorage.getItem(k); if (k != null && v != null && ok(k, v)) local[k] = v; } } catch (e) { /* sem localStorage */ }
      return { settings, local, fora };
    },
    _ultimaAssinatura: '',
    _avisarLista(forcar) {
      let l; try { l = this.listar(); } catch (e) { return; }
      const assinatura = l.tela.titulo + '|' + l.grupos.map((g) => g.nome + ':' + g.itens.map((i) => i.sel).join(',')).join(';');
      if (!forcar && assinatura === this._ultimaAssinatura) return;
      this._ultimaAssinatura = assinatura;
      this._enviar({ tipo: 'lista', tela: l.tela, grupos: l.grupos });
    },
  };

  window.PersonalizarBotoes = PB;
  // versão exportada: os botões que a pessoa escondeu na janela de exportação
  PB.aplicar(Array.isArray(window.BOTOES_OCULTOS) ? window.BOTOES_OCULTOS : []);
  if (window.__PREVIA_EXPORTACAO && window.parent && window.parent !== window) PB._ligarPrevia();
})();
