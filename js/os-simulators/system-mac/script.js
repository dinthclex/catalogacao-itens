/* js/os-simulators/system-mac/script.js — [155ª rodada, 05/10/2026; 156ª: só registra o visual — montado na própria página, ver os-comum.js] Pomar OS: barra de menus em cima, dock embaixo, janelas com semáforo à esquerda. */
OSComum.registrar('mac', {
  nome: 'Pomar OS', topo: 26, baixo: 74,
  barraHtml: '<button id="iniciar" title="Menu do sistema" style="font-size:15px">●</button><b style="padding:0 8px">Arquivo</b><span style="opacity:.8">Editar&nbsp;&nbsp;Visualizar&nbsp;&nbsp;Ir&nbsp;&nbsp;Janela&nbsp;&nbsp;Ajuda</span><span id="tarefas" style="display:none"></span><span class="tray"><span id="tray-usb"></span><span id="tray-rede"></span><span id="tray-som"></span><span id="tray-hora"></span></span>',
  extra(c) {
    const dock = document.createElement('div'); dock.id = 'dock';
    /* [166ª] dock com os programas novos (Arquivos, Navegador, Documentos, Planilhas) */
    dock.innerHTML = ['computador', 'navegador', 'documentos', 'planilhas', 'terminal', 'rede', 'central', 'impressoras', 'bloco', 'midia', 'loja', 'sobre'].filter((k) => c.APPS[k]).map((k) => '<button data-app="' + k + '" title="' + c.APPS[k].titulo + '">' + c.APPS[k].icone + '</button>').join('');
    c.raiz.appendChild(dock);
  },
});
