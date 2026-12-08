/* js/telas-modulos.js — telas e rodapé montados conforme os módulos desta versão do app (window.TelasModulos).
 *
 * [302ª] NOVO — pedidos verbatim: "Dentro de 'Mapa' (botão no rodapé do app), tem 'Planta baixa' e 'Fotos'. Ao
 * desativar a 'Planta baixa', não deveria impossibilitar o acesso ao 'Fotos' ('Mapa'->'Fotos'). Deve ser possível
 * apenas exportar o 3D ('Ver em 3D'), apenas a 'Planta baixa' (2D), apenas o 'Ruidário', apenas o 'vanishCam', sem
 * ter um que 'sempre vai junto'." e "Deve ser possível habilitar/desabilitar o Organizar ('Mapa'->'Organizar')".
 *
 *  - mapaFotos: o botão 🗺️ Mapa numa versão SEM a Planta baixa e COM as Fotos — a mesma tela de entrada do Mapa
 *    (mapa atual ▾, 📦 Caixa, 🖼️ Fotos), sem o botão da Planta baixa.
 *  - ruidario / vanishcam: telas próprias, para quando o Ruidário ou o VanishCam vão sozinhos (ou sem o 3D/as
 *    Fotos, de onde eles normalmente são abertos).
 *  - rodape(modo): os botões do rodapé (modo Clássico e painel "Botões" do Workspace) só com as telas que existem
 *    nesta versão; telaInicial(modo): a 1ª tela que existe.
 * Funciona em file:/// (só <script> comum, sem fetch/import).
 */
(function () {
  'use strict';
  const M = () => window.ModulosApp;
  const tem = (id) => !M() || M().tem(id);
  const esc = (t) => (window.Utils ? Utils.escapeHtml(String(t)) : String(t));

  /** 🗺️ Mapa sem a Planta baixa: entrada com o mapa atual, Caixa e Fotos.
   *  [303ª] MUDADO — pedido verbatim: "Ao exportar uma versão do app, deixando marcado apenas 'Fotos do ambiente' e
   *  'VanishCam', a parte de seleção de mapa ficou sem o estilo e botões que tem. Não dá acesso a 'Planta baixa', porém dá
   *  acesso a 'Fotos', que está ligada a um mapa/ambiente." Usa a MESMA entrada e a MESMA janela "🗺️ Mapas" da Planta
   *  baixa (js/mapa-entrada.js): botão "🗺️ {mapa} ▾" (trocar, criar, renomear, exportar, excluir, importar), 📦 Caixa e o
   *  botão grande 🖼️ Fotos; o botão da Planta baixa e o Organizar somem pelo CSS (html.sem-planta / html.sem-organizar). */
  const mapaFotos = {
    _rootEl: null,
    _map: null,
    _displayName(m) { return window.Mapping && Mapping.displayName ? Mapping.displayName(m) : ((m && m.nome) || 'Mapa'); },
    async mount(container) { this._rootEl = container; await this._showScreen('entry'); },
    /** Mesmo contrato do MapView._showScreen ('entry' | 'foto' | 'caixa') — a janela 🗺️ Mapas chama _showScreen('entry'). */
    async _showScreen(tela) {
      const container = this._rootEl;
      if (!container) return;
      try { window.PhotoGrid?.unmountFotoScreen?.(); } catch (e) { /* ignora */ }
      if (tela === 'foto') { await window.PhotoGrid.mountFotoScreen(container, { onClose: () => this._showScreen('entry') }); return; }
      if (tela === 'caixa') { await window.PhotoGrid.mountCaixaScreen(container, { onClose: () => this._showScreen('entry') }); return; }
      container.innerHTML = `<div class="mapa-entry-loading view-pad"><div class="mapa-entry-loading-bar"><div class="mapa-entry-loading-bar-fill"></div></div><div class="mapa-entry-loading-label">Carregando mapa…</div></div>`;
      const map = await DB.getOrCreateSingleMap();
      let unsorted = { total: 0, items: [], fotos: [] };
      try { unsorted = await window.PhotoGrid.getUnsorted(); } catch (e) { /* segue sem a contagem */ }
      if (this._rootEl !== container) return;   // saiu da tela enquanto carregava
      this._map = map;
      container.innerHTML = window.MapaEntrada.htmlEntrada.call(this, unsorted);
      container.querySelector('#mapa-entry-switch').onclick = () => window.MapaEntrada.abrirTrocaDeMapa.call(this);
      container.querySelector('#mapa-entry-foto').onclick = () => this._showScreen('foto');
      container.querySelector('#mapa-entry-caixa').onclick = () => this._showScreen('caixa');
      window.MapaEntrada.ligarAvisoImportacao.call(this, container);
    },
    unmount() {
      try { window.PhotoGrid?.unmountFotoScreen?.(); } catch (e) { /* ignora */ }
      try { window.AmbientePhotos?.close?.(); } catch (e) { /* ignora */ }
      this._rootEl = null;
    },
  };

  /** 🔊 Ruidário numa tela própria. */
  const ruidario = {
    _inst: null,
    mount(container) {
      if (!window.Ruidario) { container.innerHTML = '<div class="empty-state"><div class="ic">🔊</div>O Ruidário não faz parte desta versão.</div>'; return; }
      container.innerHTML = '<div class="tm-ruidario" style="height:100%;min-height:420px"></div>';
      this._inst = window.Ruidario.montar(container.firstElementChild, { aba: 'gerador' });
    },
    unmount() { try { this._inst?.destruir?.(); } catch (e) { /* ignora */ } this._inst = null; },
  };

  /** 📐 VanishCam numa tela própria (sem foto: a pessoa carrega a imagem dentro dele). */
  const vanishcam = {
    async mount(container) {
      if (typeof window.vanishCamMount !== 'function') { container.innerHTML = '<div class="empty-state"><div class="ic">📐</div>O VanishCam não faz parte desta versão.</div>'; return; }
      container.innerHTML = '<div class="tm-vanishcam" style="position:relative;height:100%;min-height:480px"></div>';
      try { await window.vanishCamMount(container.firstElementChild, { keepState: true }); } catch (e) {
        console.error('[TelasModulos] VanishCam:', e);
        container.innerHTML = `<div class="empty-state"><div class="ic">⚠️</div>Não foi possível abrir o VanishCam: ${esc(e && e.message ? e.message : e)}</div>`;
      }
    },
    unmount() { try { window.vanishCamUnmount?.(); } catch (e) { /* ignora */ } },
  };

  /** Telas de cada botão do rodapé e o módulo que cada uma precisa. */
  const BOTOES = {
    tabela: { ic: '📋', texto: 'Tabela', titulo: 'Ver todos os itens catalogados em tabela', precisa: () => tem('conferencia') },
    flashcards: { ic: '🗂️', texto: 'Cartões', titulo: 'Ver os itens catalogados em cartões com foto', precisa: () => tem('conferencia') },
    capturar: { ic: '📷', texto: 'Foto', titulo: 'Abrir a câmera para catalogar um novo item', precisa: () => tem('conferencia') || tem('fotos') },
    mapa: { ic: '🗺️', texto: 'Mapa', titulo: 'Ver/editar a planta do ambiente', precisa: () => tem('planta') || tem('fotos') },
    buscar: { ic: '🔎', texto: 'Buscar', titulo: 'Buscar um item pelo patrimônio, descrição ou setor', precisa: () => tem('conferencia') },
    ver3d: { ic: '🧊', texto: '3D', titulo: 'Ver a planta em 3D', precisa: () => tem('ver3d') },
    caixa: { ic: '📦', texto: 'Caixa', titulo: 'Ver patrimônios/fotos ainda sem lugar no mapa', precisa: () => tem('fotos') },
    ruidario: { ic: '🔊', texto: 'Ruidário', titulo: 'Estúdio de efeitos sonoros', precisa: () => tem('ruidario') },
    vanishcam: { ic: '📐', texto: 'VanishCam', titulo: 'Calibração de câmera por pontos de fuga', precisa: () => tem('vanishcam') },
  };
  const ORDEM = {
    conferencia: ['tabela', 'flashcards', 'capturar', 'mapa', 'buscar'],
    mapeamento: ['ver3d', 'caixa', 'capturar', 'mapa', 'buscar'],
    ferramentas: [],
  };

  /** Modo de operação possível: o pedido ('conferencia'/'mapeamento') quando existe nesta versão; senão o outro;
   *  sem nenhum dos dois, 'ferramentas'. */
  function modoValido(pedido) {
    const conf = !M() || M().temConferencia(), mapa = !M() || M().temMapeamento();
    if (pedido === 'mapeamento' && mapa) return 'mapeamento';
    if (pedido === 'conferencia' && conf) return 'conferencia';
    if (mapa && !conf) return 'mapeamento';
    if (conf && !mapa) return 'conferencia';
    if (conf && mapa) return pedido === 'conferencia' ? 'conferencia' : 'mapeamento';
    return 'ferramentas';
  }

  /** Botões do rodapé do modo: os do modo que existem nesta versão + Ruidário/VanishCam quando eles não têm outra
   *  porta de entrada (o Ruidário abre pelo som do 3D; o VanishCam, pelas Fotos). `slot` = posição (animação). */
  function rodape(modo) {
    const m = modoValido(modo);
    const chaves = ORDEM[m].filter((k) => BOTOES[k].precisa());
    if (tem('ruidario') && !tem('ver3d')) chaves.push('ruidario');
    if (tem('vanishcam') && !tem('fotos')) chaves.push('vanishcam');
    return chaves.map((key, slot) => ({ slot, key, ic: BOTOES[key].ic, texto: BOTOES[key].texto, titulo: BOTOES[key].titulo }));
  }

  /** 1ª tela do modo (a que o app abre). */
  function telaInicial(modo) {
    const m = modoValido(modo);
    const pref = m === 'conferencia' ? ['tabela'] : m === 'mapeamento' ? ['caixa', 'mapa', 'ver3d'] : [];
    const r = rodape(m);
    return pref.find((k) => r.some((d) => d.key === k)) || (r[0] && r[0].key) || 'configuracoes';
  }

  window.TelasModulos = { mapaFotos, ruidario, vanishcam, BOTOES, modoValido, rodape, telaInicial };
})();
