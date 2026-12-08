/* =====================================================================================================================
 * js/debug-barra.js — [252ª] BARRA DE DEBUG NA LATERAL ESQUERDA DO "VER EM 3D" (window.BarraDebug).
 *
 * Pedidos: "Deve ter um botão para exibir/não exibir o 'corte de fora'. Pois, atualmente, apenas indo nas 'configurações 3D' e habilitando a
 * opção [...] para que possa aparecer a janela novamente." + "Quando o modo debug estiver ativado, deve ter os botões de ativação/desativação
 * na lateral esquerda de todas as janelas de informações."
 *
 * Com "Ativar modo Debug" ligado, uma coluna de botões aparece colada à esquerda do Ver em 3D (ao lado do "+"). Cada botão liga/desliga uma
 * janela ou camada de informação — a MESMA opção das Configurações 3D › 🐞 Debug (o estado fica gravado e as duas ficam sempre iguais).
 * Botão aceso = janela aberta. O 📐 liga o modo de edição dos setores (js/setores-debug.js).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  /* chave da configuração, ícone, nome, se é "ligado por padrão" (!== false) ou "desligado por padrão" (=== true) */
  const ITENS = [
    { k: 'debugVisaoCorte', ic: '🔭', t: 'Corte visto de fora (frustum, blocos e setores)', pad: false, fn: () => window.VisaoCorte && VisaoCorte.alternar() },
    { k: 'debugSetores', ic: '🧊', t: 'Mostrar os setores (automáticos e desenhados)', pad: true },
    { k: 'debugSetoresEditar', ic: '📐', t: 'Modo de edição dos setores (só os setores mudam; Esc sai)', pad: false, fn: () => window.SetoresDebug && SetoresDebug.alternarModo() },
    { k: 'debugChunksCaixas', ic: '🟩', t: 'Setores e chunks como caixas (com legenda)', pad: false },
    { sep: true },
    { k: 'debugCameraPanelAtivo', ic: '🎛️', t: 'Painel de debug da câmera (yaw/pitch — ESC/Pointer Lock)', pad: false },
    { k: 'debugCamHudAtivo', ic: '🎥', t: 'HUD de status do Controle de câmera', pad: false },
    { k: 'debugCamInfoAtivo', ic: 'ℹ️', t: 'Informações de debug na tela "Controle de câmera"', pad: false },
    { k: 'debugEnquadramentoCameraAtivo', ic: '🟨', t: 'Enquadramento de câmera (retângulo amarelo)', pad: true },
    { sep: true },
    { k: 'debugTrena3DCoordenadasAtivo', ic: '📏', t: 'Coordenadas de tela da Trena 3D', pad: false },
    { k: 'debugTransferidorAtivo', ic: '🧭', t: 'Transferidor (anel de rotação)', pad: true },
    { k: 'debugProlongamentoAtivo', ic: '⬇️', t: 'Prolongamento/sombra do objeto pousado', pad: true },
    { k: 'debugLegenda', ic: '🎨', t: 'Legenda das cores das redes no canto', pad: true },
    /* [345ª] "abri o painel de depuração (botão em baixo à esquerda da tela) e não vi o botão de '📋 Copiar relatório'. Ele deve trazer a posição
       da câmera, o que está escondido na mira e outras informações." — a janela 🐞 Painel de depuração (344ª) só abria por ➕ › Ferramentas */
    { sep: true },
    { acao: true, ic: '📊', t: '🐞 Painel de depuração: fps, chamadas de desenho, posição da câmera, o que está na mira e o que está escondido nela, contagens, salas e controles por prédio', fn: () => { try { window.PainelDepuracao344 && PainelDepuracao344.abrir(); } catch (e) { /* ignora */ } } },
    { acao: true, ic: '📋', t: '📋 Copiar relatório: posição e direção da câmera, o que está na mira e o que está escondido nela (com o motivo), números do quadro, camadas ocultas, prédios, salas e tipos — para colar numa mensagem', fn: () => copiarRelatorio() },
  ];
  function copiarRelatorio() {
    const P = window.PainelDepuracao344; if (!P) return; let txt = ''; try { txt = P.relatorioTexto(); } catch (e) { txt = 'Não deu para montar o relatório: ' + e.message; }
    const aviso = (t) => { try { window.Utils && Utils.toast && Utils.toast(t, { type: 'ok', duration: 3200 }); } catch (e) { /* ignora */ } };
    const mostrar = () => { const w = window.Ferr344 && Ferr344.janela({ classe: 'rel345', titulo: '📋 Relatório de depuração', sub: 'selecione e copie (Ctrl+A, Ctrl+C)', largura: 720 }); if (!w) { window.prompt('Copie:', txt); return; } const ta = document.createElement('textarea'); ta.value = txt; ta.readOnly = true; ta.style.cssText = 'width:100%;height:52vh;font:12px monospace;background:var(--bg,#171a1f);color:inherit;border:1px solid var(--border,#3a4250);border-radius:6px;padding:6px'; w.corpo.appendChild(ta); ta.focus(); ta.select(); };
    try { navigator.clipboard.writeText(txt).then(() => { aviso('📋 Relatório de depuração copiado — cole numa mensagem.'); mostrar(); }, mostrar); } catch (e) { mostrar(); }
  }
  const ligadoItem = (it) => { if (it.acao) return false; const v = cfg()[it.k]; return it.pad ? v !== false : v === true; };
  const BD = { el: null };

  function montar(cont) {
    const el = BD.el = document.createElement('div'); el.className = 'barraDebug';
    el.innerHTML = '<div class="barraDebug-tit" title="Barra de debug: liga/desliga cada janela de informação (as mesmas opções de Configurações 3D › Debug)">🐞</div>'
      + ITENS.map((it, i) => it.sep ? '<div class="barraDebug-sep"></div>' : '<button type="button" data-i="' + i + '" title="' + it.t + '">' + it.ic + '</button>').join('');
    if (!document.getElementById('barraDebug-css')) {
      const st = document.createElement('style'); st.id = 'barraDebug-css';
      st.textContent = '.barraDebug{position:absolute;left:38px;top:112px;z-index:61;display:flex;flex-direction:column;gap:3px;padding:4px;border-radius:10px;background:rgba(15,23,42,.82);border:1px solid rgba(250,204,21,.45);box-shadow:0 4px 14px rgba(0,0,0,.35)}'
        + '.barraDebug-tit{text-align:center;font-size:13px;opacity:.9;padding:1px 0 2px;cursor:help}.barraDebug-sep{height:1px;background:rgba(255,255,255,.18);margin:2px 3px}'
        + '.barraDebug button{width:30px;height:28px;padding:0;border-radius:7px;border:1px solid rgba(255,255,255,.16);background:rgba(255,255,255,.05);font-size:15px;line-height:26px;cursor:pointer;filter:grayscale(.85);opacity:.6}'
        + '.barraDebug button.on{filter:none;opacity:1;background:rgba(250,204,21,.22);border-color:#facc15}.barraDebug button:hover{opacity:1}';
      document.head.appendChild(st);
    }
    ['pointerdown', 'mousedown', 'click', 'dblclick', 'wheel'].forEach((ev) => el.addEventListener(ev, (e) => e.stopPropagation()));
    el.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-i]'); if (!b) return; const it = ITENS[+b.dataset.i]; if (!it) return;
      if (it.fn) it.fn();
      else { const novo = !ligadoItem(it); try { MapConfig.set({ [it.k]: novo }); } catch (er) { /* ignora */ } if (MapConfig._cache) MapConfig._cache[it.k] = novo; }
      atualizar();
    });
    cont.appendChild(el); atualizar();
  }
  function atualizar() {
    if (!BD.el) return;
    BD.el.querySelectorAll('button[data-i]').forEach((b) => { const it = ITENS[+b.dataset.i]; const on = ligadoItem(it); if (b.classList.contains('on') !== on) b.classList.toggle('on', on); });
  }
  function tick() {
    const V = window.View3D, cv = document.querySelector('#v3d-canvas'), cont = cv && cv.parentElement;
    const quer = !!(V && V._engine && cont && cfg().debugModoAtivo === true);
    if (quer && (!BD.el || !BD.el.isConnected || BD.el.parentElement !== cont)) { if (BD.el) BD.el.remove(); montar(cont); }
    else if (!quer && BD.el) { BD.el.remove(); BD.el = null; }
    else atualizar();
  }
  setInterval(tick, 400);
  BD.ITENS = ITENS; BD.tick = tick; BD.atualizar = atualizar; BD.copiarRelatorio = copiarRelatorio;
  window.BarraDebug = BD;
})();
