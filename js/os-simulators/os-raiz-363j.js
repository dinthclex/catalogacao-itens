/* =====================================================================================================================
 * js/os-simulators/os-raiz-363j.js — [363ª rodada, lote J] RAIZ OS (Ubuntu/GNOME): MENU DO SISTEMA, DESLIGAR/REINICIAR/ENCERRAR SESSÃO,
 * BLOQUEIO, REDE E CALENDÁRIO (window.Raiz363J).
 *
 * Pedido (verbatim): "Pesquise sobre as telas do Ubuntu e os botões de desligar/logar/reiniciar, rede e demais botões. Sobre o terminal e
 * estilos usados. Torne mais fiel a representação."
 *
 * Causa: a barra de cima do Raiz OS (155ª) tinha só ícones parados (rede, som, ⏻); desligar/reiniciar só existiam no menu Atividades, sem
 * as confirmações do GNOME.
 *
 * O que faz (como o GNOME 46 do Ubuntu 24.04):
 *  • Clique na área da direita da barra (rede · som · ⏻) → MENU DO SISTEMA (Configurações rápidas): botões em pílula "Com fio"/"Wi-Fi"
 *    (estado real da rede do PC no mapa), Bluetooth, Modo escuro, Economia de energia; barras de Volume e Brilho; na linha de cima
 *    📷 captura, ⚙️ Configurações (abre Configurações de rede), 🔒 Bloquear e ⏻ com o submenu Suspender / Reiniciar… / Desligar… /
 *    Encerrar sessão….
 *  • Diálogos do GNOME: "Desligar" (o sistema será desligado automaticamente em 60 segundos — Cancelar / Reiniciar / Desligar),
 *    "Reiniciar" e "Encerrar sessão" (usuario será desconectado em 60 s), com a contagem regressiva.
 *  • Bloquear/Suspender: tela de bloqueio com relógio grande e data; clique ou tecla mostra o usuário e o campo de senha (qualquer senha
 *    desbloqueia — PC simulado).
 *  • Clique no relógio do meio → calendário do mês com o dia de hoje e "Sem notificações".
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.Raiz363J || !window.OSComum || !OSComum.SISTEMAS || !OSComum.SISTEMAS.unix) return;
  const CSS = `
#qs363,#cal363{position:absolute;top:34px;z-index:900;background:#242424;color:#fff;border-radius:16px;box-shadow:0 6px 24px rgba(0,0,0,.5);font:13px Ubuntu,"DejaVu Sans",sans-serif;padding:12px;display:none}
#qs363{right:8px;width:330px}#cal363{left:50%;transform:translateX(-50%);width:300px}
#qs363.on,#cal363.on{display:block}
#qs363 .top{display:flex;gap:8px;justify-content:flex-end;align-items:center;margin-bottom:10px}#qs363 .top .bat{flex:1;color:#ddd}
#qs363 .rb{width:36px;height:36px;border-radius:50%;border:0;background:#3a3a3a;color:#fff;font-size:15px;cursor:pointer}#qs363 .rb:hover{background:#4a4a4a}
#qs363 .sl{display:flex;align-items:center;gap:10px;margin:8px 4px}#qs363 .sl input{flex:1;accent-color:#e95420}
#qs363 .pils{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
#qs363 .pil{display:flex;align-items:center;gap:8px;border-radius:999px;background:#3a3a3a;padding:9px 12px;cursor:pointer;border:0;color:#fff;text-align:left;font:inherit}
#qs363 .pil.on{background:#e95420}#qs363 .pil small{display:block;opacity:.8;font-size:11px}
#qs363 .sub{background:#303030;border-radius:12px;margin-top:8px;padding:6px;display:none}#qs363 .sub.on{display:block}
#qs363 .sub div{padding:7px 10px;border-radius:8px;cursor:pointer}#qs363 .sub div:hover{background:#444}
#cal363 .mes{text-align:center;font-weight:bold;margin-bottom:6px}#cal363 table{width:100%;border-collapse:collapse;text-align:center}#cal363 td,#cal363 th{padding:5px 0;font-size:12px}#cal363 th{color:#aaa;font-weight:normal}#cal363 td.hoje{background:#e95420;border-radius:50%;font-weight:bold}
#cal363 .dia{color:#ccc;margin-bottom:8px}#cal363 .nt{margin-top:10px;padding:14px;text-align:center;color:#999;background:#2f2f2f;border-radius:10px}
.dlg363{position:absolute;inset:0;z-index:950;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;font:14px Ubuntu,"DejaVu Sans",sans-serif}
.dlg363 .cx{background:#353535;color:#fff;border-radius:16px;width:420px;box-shadow:0 10px 40px rgba(0,0,0,.6);overflow:hidden}
.dlg363 .cx .tx{padding:26px 26px 20px;text-align:center}.dlg363 .cx h3{margin:0 0 10px;font-size:17px}
.dlg363 .bt{display:flex;border-top:1px solid #444}.dlg363 .bt button{flex:1;padding:12px;background:none;border:0;color:#fff;font:inherit;cursor:pointer;border-right:1px solid #444}.dlg363 .bt button:last-child{border-right:0}.dlg363 .bt button:hover{background:#444}.dlg363 .bt button.v{color:#ff7b63}.dlg363 .bt button.p{color:#fff;background:#e95420}
.blq363{position:absolute;inset:0;z-index:960;background:radial-gradient(circle at 70% 40%,#e95420 0,#a33a2a 22%,#5e2750 52%,#2c001e 100%);color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-family:Ubuntu,"DejaVu Sans",sans-serif;cursor:default}
.blq363 .hr{font-size:86px;font-weight:300}.blq363 .dt{font-size:20px;margin-top:4px}.blq363 .dc{margin-top:40px;opacity:.75;font-size:13px}
.blq363 .us{display:none;flex-direction:column;align-items:center;gap:12px}.blq363.u .us{display:flex}.blq363.u .hr,.blq363.u .dt,.blq363.u .dc{display:none}
.blq363 .av{width:96px;height:96px;border-radius:50%;background:#77216f;display:flex;align-items:center;justify-content:center;font-size:44px}.blq363 input{border-radius:8px;border:0;padding:8px 12px;width:220px;font:inherit;background:rgba(255,255,255,.15);color:#fff;outline:none}
`;
  const extra0 = OSComum.SISTEMAS.unix.extra;
  OSComum.SISTEMAS.unix.extra = function (c) {
    if (extra0) extra0.call(this, c);
    try { montar(c); } catch (e) { console.warn('[Raiz363J]', e); }
  };
  function montar(c) {
    const { raiz, $, P, PC, aviso, abrirJanela, APPS } = c; const st = document.createElement('style'); st.textContent = CSS; raiz.appendChild(st);
    const qs = document.createElement('div'); qs.id = 'qs363'; raiz.appendChild(qs); const cal = document.createElement('div'); cal.id = 'cal363'; raiz.appendChild(cal);
    const estado = { bt: false, escuro: true, eco: false, vol: 60, bri: 80, sub: false };
    const dd = (n) => String(n).padStart(2, '0');
    const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'], MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
    function desenharQS() {
      const e = (P.rede && P.rede(PC)) || {};
      const rede = e.link ? (e.wifi ? 'Wi-Fi' : 'Com fio') : 'Sem conexão', sub = e.link ? (e.ip ? 'Conectado · ' + e.ip : 'Conectado') : 'Cabo desconectado';
      qs.innerHTML = '<div class="top"><span class="bat">🔌 Na tomada</span><button class="rb" data-q="print" title="Captura de tela">📷</button><button class="rb" data-q="cfg" title="Configurações">⚙️</button><button class="rb" data-q="lock" title="Bloquear tela">🔒</button><button class="rb" data-q="pw" title="Desligar / Encerrar sessão">⏻</button></div>'
        + '<div class="sub' + (estado.sub ? ' on' : '') + '"><div data-q="susp">⏾  Suspender</div><div data-q="reini">↻  Reiniciar…</div><div data-q="desl">⏻  Desligar…</div><div style="border-top:1px solid #444;margin-top:4px;padding-top:9px" data-q="sair">⇥  Encerrar sessão…</div></div>'
        + '<div class="sl" title="Volume">🔊<input type="range" min="0" max="100" value="' + estado.vol + '" data-r="vol"></div><div class="sl" title="Brilho">☀️<input type="range" min="10" max="100" value="' + estado.bri + '" data-r="bri"></div>'
        + '<div class="pils"><button class="pil' + (e.link ? ' on' : '') + '" data-q="rede" title="Configurações de rede">' + (e.wifi ? '📶' : '🖧') + '<span>' + rede + '<small>' + sub + '</small></span></button><button class="pil' + (estado.bt ? ' on' : '') + '" data-q="bt">ᛒ<span>Bluetooth<small>' + (estado.bt ? 'Ligado' : 'Desligado') + '</small></span></button><button class="pil' + (estado.escuro ? ' on' : '') + '" data-q="escuro">◐<span>Estilo escuro</span></button><button class="pil' + (estado.eco ? ' on' : '') + '" data-q="eco">🍃<span>Economia de energia</span></button></div>';
      qs.querySelectorAll('[data-q]').forEach((b) => { b.onclick = (ev) => { ev.stopPropagation(); acao(b.dataset.q); }; });
      qs.querySelectorAll('[data-r]').forEach((r) => { r.oninput = () => { estado[r.dataset.r] = +r.value; if (r.dataset.r === 'bri') { const d = $('#desk'); if (d) d.style.filter = 'brightness(' + (0.4 + 0.6 * estado.bri / 100) + ')'; } }; r.onchange = () => { if (r.dataset.r === 'vol' && P.som) P.som(PC, 'clique'); }; });
    }
    function acao(k) {
      if (k === 'pw') { estado.sub = !estado.sub; desenharQS(); return; }
      if (k === 'bt' || k === 'escuro' || k === 'eco') { estado[k === 'bt' ? 'bt' : k] = !estado[k === 'bt' ? 'bt' : k]; desenharQS(); return; }
      fechar();
      if (k === 'rede' || k === 'cfg') { if (APPS.rede) abrirJanela(APPS.rede); return; }
      if (k === 'print') { aviso('Captura de tela salva em Imagens (simulado).'); try { P.salvarArquivo(PC, 'Imagens/Captura de tela de ' + new Date().toISOString().slice(0, 19).replace('T', ' ').replace(/:/g, '-') + '.png', '(captura simulada)'); } catch (e) { /* ignora */ } return; }
      if (k === 'lock' || k === 'susp') { bloquear(k === 'susp'); return; }
      if (k === 'desl') dialogo('Desligar', 'O sistema será desligado automaticamente em %s segundos.', [['Cancelar'], ['Reiniciar', () => P.reiniciar(PC)], ['Desligar', () => P.desligar(PC), 'v']], () => P.desligar(PC));
      if (k === 'reini') dialogo('Reiniciar', 'O sistema será reiniciado automaticamente em %s segundos.', [['Cancelar'], ['Reiniciar', () => P.reiniciar(PC), 'v']], () => P.reiniciar(PC));
      if (k === 'sair') dialogo('Encerrar sessão', 'usuario será desconectado automaticamente em %s segundos.', [['Cancelar'], ['Encerrar sessão', () => P.sair(), 'v']], () => P.sair());
    }
    function dialogo(tit, msg, botoes, fim) {
      const d = document.createElement('div'); d.className = 'dlg363'; let n = 60; d.innerHTML = '<div class="cx"><div class="tx"><h3>' + tit + '</h3><div class="m"></div></div><div class="bt">' + botoes.map((b, i) => '<button data-b="' + i + '" class="' + (b[2] || '') + '">' + b[0] + '</button>').join('') + '</div></div>'; raiz.appendChild(d);
      const m = d.querySelector('.m'), t = () => { m.textContent = msg.replace('%s', n); }; t();
      const h = setInterval(() => { n--; t(); if (n <= 0) { clearInterval(h); d.remove(); fim(); } }, 1000);
      d.querySelectorAll('[data-b]').forEach((b) => { b.onclick = () => { clearInterval(h); d.remove(); const f = botoes[+b.dataset.b][1]; if (f) f(); }; });
      d.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') { clearInterval(h); d.remove(); } }); setTimeout(() => d.querySelector('[data-b="0"]').focus(), 30);
    }
    function bloquear(susp) {
      const d = document.createElement('div'); d.className = 'blq363'; d.tabIndex = 0; raiz.appendChild(d);
      const pinta = () => { const a = new Date(); d.querySelector('.hr').textContent = dd(a.getHours()) + ':' + dd(a.getMinutes()); d.querySelector('.dt').textContent = DIAS[a.getDay()] + ', ' + a.getDate() + ' de ' + MESES[a.getMonth()]; };
      d.innerHTML = '<div class="hr"></div><div class="dt"></div><div class="dc">Clique ou pressione uma tecla para desbloquear</div><div class="us"><div class="av">👤</div><b>usuario</b><input type="password" placeholder="Senha"><span style="font-size:12px;opacity:.7">PC simulado: qualquer senha desbloqueia · Enter</span></div>'; pinta();
      if (susp) d.style.filter = 'brightness(.15)';
      const h = setInterval(pinta, 15000); const mostrar = () => { d.style.filter = ''; d.classList.add('u'); const i = d.querySelector('input'); setTimeout(() => i.focus(), 30); };
      d.onclick = (e) => { if (e.target.tagName !== 'INPUT') mostrar(); };
      d.addEventListener('keydown', (e) => { e.stopPropagation(); if (!d.classList.contains('u')) { mostrar(); return; } if (e.key === 'Enter') { clearInterval(h); d.remove(); } if (e.key === 'Escape') { d.classList.remove('u'); } });
      setTimeout(() => d.focus(), 30);
    }
    function desenharCal() {
      const a = new Date(), y = a.getFullYear(), mm = a.getMonth(), ini = new Date(y, mm, 1).getDay(), n = new Date(y, mm + 1, 0).getDate(); let h = '<tr>', col = 0;
      for (let i = 0; i < ini; i++) { h += '<td></td>'; col++; }
      for (let d = 1; d <= n; d++) { h += '<td class="' + (d === a.getDate() ? 'hoje' : '') + '">' + d + '</td>'; if (++col % 7 === 0) h += '</tr><tr>'; }
      cal.innerHTML = '<div class="dia">' + DIAS[a.getDay()] + '</div><div class="mes">' + a.getDate() + ' de ' + MESES[mm] + ' de ' + y + '</div><table><tr>' + ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((x) => '<th>' + x + '</th>').join('') + '</tr>' + h + '</tr></table><div class="nt">🔕 Sem notificações</div>';
    }
    function fechar() { qs.classList.remove('on'); cal.classList.remove('on'); estado.sub = false; }
    const tray = $('.tray'); if (tray) { tray.style.cursor = 'pointer'; tray.title = 'Menu do sistema: rede, som, brilho, bloquear, desligar'; tray.addEventListener('click', (e) => { if (window.OS375 && e.target.closest('#tray-rede,#tray-som,#tray-usb')) { fechar(); return; }   /* [375ª J] cada ícone abre a sua janelinha (os-375.js); o resto da bandeja abre as configurações rápidas */ e.stopPropagation(); const ab = !qs.classList.contains('on'); fechar(); if (ab) { desenharQS(); qs.classList.add('on'); } }); }
    const hora = $('#tray-hora'); if (hora) { hora.style.cursor = 'pointer'; hora.title = 'Calendário e notificações'; hora.addEventListener('click', (e) => { if (window.OS375) { fechar(); return; }   /* calendário interativo */ e.stopPropagation(); const ab = !cal.classList.contains('on'); fechar(); if (ab) { desenharCal(); cal.classList.add('on'); } }); }
    raiz.addEventListener('mousedown', (e) => { if (!qs.contains(e.target) && !cal.contains(e.target) && !(tray && tray.contains(e.target)) && !(hora && hora.contains(e.target))) fechar(); });
  }
  window.Raiz363J = { CSS };
})();
