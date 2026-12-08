/* js/os-simulators/system-unix/script.js — [155ª rodada, 05/10/2026; 156ª: só registra o visual — montado na própria página, ver os-comum.js] Raiz OS: barra em cima (Atividades, relógio no meio), lançador à esquerda, terminal com ip/ifconfig. */
OSComum.registrar('unix', {
  nome: 'Raiz OS', topo: 30, baixo: 0,
  barraHtml: '<button id="iniciar" title="Atividades">Atividades</button><span id="tarefas" style="display:flex;gap:2px;overflow:hidden;flex:1"></span><span id="tray-hora" style="position:absolute;left:50%;transform:translateX(-50%);font-weight:600"></span><span class="tray"><span id="tray-usb"></span><span id="tray-rede"></span><span id="tray-som"></span><span>⏻</span></span>',
  extra(c) {
    const dock = document.createElement('div'); dock.id = 'lancador';
    dock.innerHTML = [['terminal', '⌨️'], ['computador', '🗂️'], ['rede', '🌐'], ['central', '🏠'], ['impressoras', '🖨️'], ['bloco', '🗒️'], ['loja', '🛍️']].map(([k, i]) => '<button data-app="' + k + '" title="' + c.APPS[k].titulo + '">' + i + '</button>').join('');
    c.raiz.appendChild(dock);
  },
});
