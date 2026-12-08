/* js/os-simulators/system-win/script.js — [155ª rodada, 05/10/2026; 156ª: só registra o visual — montado na própria página, ver os-comum.js] Vitral OS: barra de tarefas embaixo, menu Iniciar, Prompt de Comando (sintaxe ipconfig/netsh). */
OSComum.registrar('win', {
  nome: 'Vitral OS', topo: 0, baixo: 44,
  barraHtml: '<button id="iniciar" title="Iniciar">◆ Iniciar</button><span id="tarefas" style="display:flex;gap:2px;overflow:hidden"></span><span class="tray"><span id="tray-usb"></span><span id="tray-rede"></span><span id="tray-som"></span><span id="tray-hora" style="white-space:pre;text-align:right;font-size:11.5px;line-height:1.2"></span></span>',
});
