/* js/os-simulators/os-comum.js — [155ª rodada, 05/10/2026; REFEITO na 156ª] Núcleo dos sistemas simulados (window.OSComum): Vitral OS, Raiz OS, Pomar OS.
 *
 * [156ª] Pedido: "Ao acessar o pc, faz a animação e, depois, fica uma tela preta sem ter como sair, travando toda a interação. Deveria aparecer o que
 * é exibido no monitor." CAUSA: o app roda em file:/// e o sistema era um <iframe> com outro arquivo — no file:// o navegador trata cada arquivo como
 * origem isolada ("Blocked a frame with origin null"), o sistema não conseguia falar com o app (tela preta) e as teclas (Esc) ficavam presas dentro do
 * quadro. AGORA o sistema é montado NA PRÓPRIA PÁGINA, dentro de um Shadow DOM (CSS isolado do app) sobre a tela do monitor: OSComum.montar(host,
 * pcId, so, aspecto) → instância { raiz, W, H, ajustar(px, py, pw, ph), fecharMenu(), destruir() }. Funciona em file:// e em http(s).
 *
 * Fala com o mapa pela ponte window.PCOS (js/pc/pc-imersao.js):
 *   - área de trabalho com ícones arrastáveis (posição salva no PC: obj.pc.icones), janelas (arrastar, minimizar, maximizar, fechar), barra/menu;
 *   - apps: Computador (disco C: e pendrives — arquivos de verdade no objeto), Terminal (TerminalEngine), Rede (DHCP/IP estático), App Central da
 *     Maquete (luzes, interruptores, tomadas e disjuntores do sistema elétrico do mapa), Loja de programas, Impressoras ("Adicionar impressora de
 *     rede" pelo IP → só instala com rota física), Bloco de notas (Salvar/Imprimir), Mídia (som só com as caixas em USB + P2) e Sobre;
 *   - periféricos físicos: sem MOUSE ligado não há cursor/cliques; sem TECLADO a digitação não entra (aviso na tela).
 * Cada sistema (system-<so>/script.js) só REGISTRA o visual: OSComum.registrar(so, { nome, topo, baixo, barraHtml, css, extra(ctx) }).
 */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
  const SISTEMAS = {};
  const APPS_SUBST = {};   // [166ª] programas embutidos substituídos por outros módulos
  const APPS_EXTRA = {};   // [162ª] programas registrados por outros módulos (ex.: Central de CFTV — js/os-simulators/system-cftv/script.js)
  const BASE_URL = 'js/os-simulators/';

  /** Monta o sistema `so` do computador `PC` dentro de `host` (Shadow DOM). */
  function criar(host, PC, SO, aspecto, opc) {
    const P = window.PCOS, PS = window.PCSim, CONF = Object.assign({ so: SO, topo: 0, baixo: 44 }, SISTEMAS[SO] || {}, { so: SO });
    if (P && P.nomeSO) { try { CONF.nome = P.nomeSO(PC, SO) || CONF.nome; } catch (e) { /* ignora */ } }   // [166ª] nome do sistema pode ser trocado pelo usuário
    const H = 720; let W = Math.round(H * Math.max(1.2, Math.min(2.6, aspecto || 16 / 9)));   /* [314ª] W acompanha a proporção da tela (ver ajustar) */
    const SR = host.shadowRoot || host.attachShadow({ mode: 'open' });
    // [166ª] CSS embutido (window.OS_CSS, js/os-simulators/os-css.js): a tela pode ser fotografada para o monitor do 3D (foreignObject não carrega <link>)
    const OC = window.OS_CSS, cssBase = OC ? '<style>' + OC.comum + '</style><style>' + (OC[SO] || '') + '</style>' : `<link rel="stylesheet" href="${BASE_URL}os-comum.css"><link rel="stylesheet" href="${BASE_URL}system-${SO}/style.css">`;
    SR.innerHTML = cssBase + (CONF.css ? '<style>' + CONF.css + '</style>' : '') + (window.OS_CSS_EXTRA ? '<style>' + window.OS_CSS_EXTRA + '</style>' : '') +
      `<div id="raiz" class="so-${SO}" style="width:${W}px;height:${H}px"><div id="desk"><div id="icones"></div></div><div id="barra">${CONF.barraHtml || ''}</div><div id="menu"></div><div id="ctx" class="ctxmenu"></div><div id="semmouse"><span>🖱️ Nenhum mouse conectado: ligue um mouse USB no computador para usar o cursor.</span></div><div id="aviso"></div></div>`;
    const raiz = SR.getElementById('raiz');
    const $ = (s, r) => (r || SR).querySelector(s);
    const escala = () => { const r = raiz.getBoundingClientRect(); return (r.width / W) || 1; };
    const timers = [];
    let zTopo = 100, perif = { teclado: true, mouse: true, som: false, pendrives: [] }, vivo = true;
    const setIntervalI = (fn, ms) => { const h = setInterval(() => { if (!vivo) { clearInterval(h); return; } fn(); }, ms); timers.push(h); return h; };

    // ───────────────────────── janelas ─────────────────────────
    const janelas = [];
    /* [375ª J] comportamentos de janela, bandeja e seleção: js/os-simulators/os-375.js */
    let O375 = null;
    function abrirJanela(app, extra) {
      const ja = janelas.find((j) => j.app === app && !app.multi); if (ja) { ja.el.classList.remove('min'); focar(ja); return ja; }
      const w = app.w || 560, h = app.h || 380, n = janelas.length;
      const j = { app, k: app._k, extra, el: el('div', 'jan'), id: Math.random().toString(36).slice(2) };
      j.el.style.cssText = `left:${Math.max(10, (W - w) / 2 + n * 26 - 60)}px;top:${Math.max(CONF.topo + 10, (H - h) / 2 + n * 22 - 50)}px;width:${w}px;height:${h}px`;
      const g375 = O375 && O375.geometria(app, janelas.filter((x) => x.app === app).length); if (g375) { Object.assign(j.el.style, { left: g375.l + 'px', top: g375.t + 'px', width: g375.w + 'px', height: g375.h + 'px' }); j.el.classList.toggle('max', !!g375.max); }
      const bt = CONF.so === 'mac' ? '<span class="semaf"><button class="x" title="Fechar">●</button><button class="mn" title="Minimizar">●</button><button class="mx" title="Maximizar">●</button></span><span class="tt"></span>'
        : '<span class="tt"></span><button class="mn" title="Minimizar">—</button><button class="mx" title="Maximizar">▢</button><button class="x" title="Fechar">✕</button>';
      j.el.innerHTML = `<div class="jan-cab">${bt}</div><div class="jan-corpo"></div>`;
      $('.tt', j.el).textContent = (app.icone ? app.icone + '  ' : '') + nomeApp(app._k, app.titulo);
      $('#desk').appendChild(j.el); janelas.push(j);
      const cab = $('.jan-cab', j.el);
      /* [361ª, lote I] "a janela das pastas deve poder ser redimensionada": alças na borda direita, de baixo e no canto (todas as janelas) */
      [['e', 'right:-3px;top:28px;bottom:10px;width:7px;cursor:ew-resize'], ['s', 'left:10px;right:10px;bottom:-3px;height:7px;cursor:ns-resize'], ['se', 'right:-3px;bottom:-3px;width:14px;height:14px;cursor:nwse-resize;background:linear-gradient(135deg,transparent 50%,rgba(120,130,150,.55) 50%)']].forEach(([lado, css]) => {
        const a = el('div', 'jan-rs jan-rs-' + lado); a.style.cssText = 'position:absolute;z-index:4;' + css; a.title = 'Arraste para redimensionar'; j.el.appendChild(a);
        a.addEventListener('mousedown', (e) => { if (j.el.classList.contains('max')) return; e.preventDefault(); e.stopPropagation(); focar(j); const k = escala(), w0 = j.el.offsetWidth, h0 = j.el.offsetHeight, x0 = e.clientX, y0 = e.clientY;
          const mv = (ev) => { if (lado !== 's') j.el.style.width = Math.max(260, w0 + (ev.clientX - x0) / k) + 'px'; if (lado !== 'e') j.el.style.height = Math.max(150, h0 + (ev.clientY - y0) / k) + 'px'; };
          const up = () => { document.removeEventListener('mousemove', mv, true); document.removeEventListener('mouseup', up, true); try { j.el.dispatchEvent(new CustomEvent('redimensionou', { bubbles: false })); } catch (er) { /* ignora */ } };
          document.addEventListener('mousemove', mv, true); document.addEventListener('mouseup', up, true); }); });
      if (O375) cab.addEventListener('mousedown', (e) => O375.arrastar(e, j)); else cab.addEventListener('mousedown', (e) => { if (e.target.closest('button') || j.el.classList.contains('max')) return; const k = escala(), l0 = parseFloat(j.el.style.left) || 0, t0 = parseFloat(j.el.style.top) || 0, x0 = e.clientX, y0 = e.clientY, wj = j.el.offsetWidth; const mv = (ev) => { j.el.style.left = Math.min(W - 60, Math.max(-wj + 80, l0 + (ev.clientX - x0) / k)) + 'px'; j.el.style.top = Math.min(H - 40, Math.max(CONF.topo, t0 + (ev.clientY - y0) / k)) + 'px'; }; const up = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); }; addEventListener('mousemove', mv); addEventListener('mouseup', up); });
      cab.addEventListener('dblclick', (e) => { if (!e.target.closest('button')) j.el.classList.toggle('max'); });
      j.el.addEventListener('mousedown', () => focar(j));
      $('.x', j.el).onclick = () => fecharJanela(j); $('.mn', j.el).onclick = () => { j.el.classList.add('min'); barraTarefas(); }; $('.mx', j.el).onclick = () => j.el.classList.toggle('max');
      focar(j);
      try { app.render($('.jan-corpo', j.el), j, extra); } catch (e) { $('.jan-corpo', j.el).innerHTML = '<p class="err">Erro no programa: ' + esc(e.message) + '</p>'; console.error(e); }
      barraTarefas(); return j;
    }
    function focar(j) { j.el.style.zIndex = ++zTopo; janelas.forEach((x) => x.el.classList.toggle('foco', x === j)); const ic = $('#icones'); if (ic) ic.classList.add('inativo375'); barraTarefas(); }
    function fecharJanela(j) { if (!janelas.includes(j)) return; if (O375) try { O375.guardar(j); } catch (e) { /* ignora */ } if (j.fim) try { j.fim(); } catch (e) { /* ignora */ } j.el.remove(); janelas.splice(janelas.indexOf(j), 1); barraTarefas(); }
    function barraTarefas() {
      const t = $('#tarefas'); if (!t) return; t.innerHTML = '';
      janelas.forEach((j) => { const b = el('button', String(j.el.style.zIndex) === String(zTopo) && !j.el.classList.contains('min') ? 'ativo' : '', esc((j.app.icone || '') + ' ' + nomeApp(j.app._k, j.app.titulo))); b.onclick = () => { if (j.el.classList.contains('min')) { j.el.classList.remove('min'); focar(j); } else if (String(j.el.style.zIndex) === String(zTopo)) { j.el.classList.add('min'); barraTarefas(); } else focar(j); }; t.appendChild(b); });
    }
    const loop = (j, fn, ms) => { fn(); const h = setInterval(() => { if (!vivo) { clearInterval(h); return; } if (!j.el.isConnected) { clearInterval(h); return; } fn(); }, ms); const f0 = j.fim; j.fim = () => { clearInterval(h); if (f0) f0(); }; };

    // ───────────────────────── apps ─────────────────────────
    const APPS = {};
    APPS.computador = { titulo: 'Computador', icone: '🖴', w: 600, h: 400, render(c, j, extra) {
      let atual = (extra && extra.unidade) || PC;
      const desenhar = () => {
        const us = P.unidades(PC); if (!us.find((u) => u.id === atual)) atual = PC;
        const arqs = P.arquivos(atual), u = us.find((x) => x.id === atual) || us[0];
        c.innerHTML = `<div class="lin">${us.map((x) => `<button class="btn${x.id === atual ? ' p' : ''}" data-u="${x.id}">${x.tipo === 'pendrive' ? '💾' : x.tipo === 'rede' ? '🌐' : '🖴'} ${esc(x.letra)} ${esc(x.rotulo)}</button>`).join('')}</div>
          <div class="mut">${u ? esc(u.letra + ' ' + u.rotulo) + (u.tipo === 'pendrive' ? ' — ' + u.gb + ' GB (USB)' : u.tipo === 'rede' ? ' — unidade de rede (SMB)' + (u.desconectada ? ' · ⚠ ' + esc(u.desconectada) : '') : '') : ''} · ${arqs.length} arquivo(s)</div>
          <table><tr><th>Nome</th><th>Tamanho</th><th></th></tr>${arqs.map((a) => `<tr><td>📄 ${esc(a.nome)}</td><td>${a.tam} B</td><td style="white-space:nowrap"><button class="btn" data-ab="${esc(a.nome)}">Abrir</button> ${us.length > 1 ? `<select data-cp="${esc(a.nome)}"><option value="">Copiar para…</option>${us.filter((x) => x.id !== atual).map((x) => `<option value="${x.id}">${esc(x.letra)}</option>`).join('')}</select>` : ''} <button class="btn" data-ap="${esc(a.nome)}" title="Apagar">🗑</button></td></tr>`).join('') || '<tr><td colspan="3" class="mut">Pasta vazia.</td></tr>'}</table>
          <div class="lin" style="margin-top:8px"><button class="btn" id="novo">＋ Novo documento</button>${us.length < 2 ? '<span class="mut">Espete um pendrive (clique nele no 3D) para aparecer a unidade E:.</span>' : ''}</div>`;
        c.querySelectorAll('[data-u]').forEach((b) => { b.onclick = () => { atual = b.getAttribute('data-u'); desenhar(); }; });
        c.querySelectorAll('[data-ab]').forEach((b) => { b.onclick = () => { const a = arqs.find((x) => x.nome === b.getAttribute('data-ab')); abrirJanela(APPS.bloco, { unidade: atual, nome: a.nome, texto: a.texto }); }; });
        c.querySelectorAll('[data-ap]').forEach((b) => { b.onclick = () => { P.apagarArquivo(atual, b.getAttribute('data-ap')); setTimeout(desenhar, 50); }; });
        c.querySelectorAll('[data-cp]').forEach((s) => { s.onchange = () => { if (!s.value) return; const a = arqs.find((x) => x.nome === s.getAttribute('data-cp')); const r = P.salvarArquivo(s.value, a.nome, a.texto); aviso(r.ok ? 'Copiado.' : r.motivo); }; });
        $('#novo', c).onclick = () => abrirJanela(APPS.bloco, { unidade: atual, nome: 'Documento.txt', texto: '' });
      };
      desenhar(); loop(j, () => { const sig = JSON.stringify(P.unidades(PC).map((u) => u.id)); if (sig !== j._sigU) { j._sigU = sig; desenhar(); } }, 1200);
    } };
    APPS.terminal = { titulo: 'Terminal', icone: '⌨️', w: 640, h: 380, multi: true, render(c, j) {
      c.style.padding = '0'; const win = CONF.so === 'win';
      const t = el('div', 'term'); c.appendChild(t); const hist = []; let hi = 0;
      const prompt = () => (win ? 'C:\\Users\\usuario>' : 'usuario@' + ((P.configRede(PC) || {}).hostname || 'pc').toLowerCase() + ':~$ ');
      t.textContent = win ? 'Vitral OS [versão 11.0.2610]\n(c) Vitral. Sistema simulado. Digite help.\n\n' : (CONF.so === 'mac' ? 'Último login: hoje no console\n' : 'Raiz OS — digite help\n\n');
      const linha = el('div'); const pr = el('span'); const inp = el('input'); inp.type = 'text'; inp.spellcheck = false; linha.append(pr, inp); t.appendChild(linha); pr.textContent = prompt();
      const escrever = (s) => { linha.before(document.createTextNode(s + '\n')); t.scrollTop = t.scrollHeight; };
      /* [361ª] selecionar/copiar/colar com o botão direito e menu do sistema (js/os-simulators/os-361.js); o foco volta à linha no mouseup sem seleção */
      if (window.Terminal361) { try { Terminal361.ligar({ j, t, inp, SR, win, fechar: () => fecharJanela(j), escrever: (s2) => escrever(s2), barraTarefas }); } catch (e) { console.warn('[Terminal361]', e); } } else t.addEventListener('mousedown', () => setTimeout(() => inp.focus(), 0));
      setTimeout(() => inp.focus(), 50);
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowUp') { if (hi > 0) inp.value = hist[--hi] || ''; e.preventDefault(); return; }
        if (e.key === 'ArrowDown') { if (hi < hist.length) inp.value = hist[++hi] || ''; e.preventDefault(); return; }
        if (e.key !== 'Enter') return;
        const cmd = inp.value; inp.value = ''; escrever(prompt() + cmd); if (cmd.trim()) { hist.push(cmd); hi = hist.length; }
        const r = P.terminal(PC, cmd, CONF.so) || { linhas: [] };
        if (r.limpar) { while (linha.previousSibling) linha.previousSibling.remove(); }
        if (r.sair) { fecharJanela(j); return; }
        linha.style.visibility = 'hidden'; let i = 0;
        const prox = () => { if (i < (r.linhas || []).length) { escrever(r.linhas[i++]); setTimeout(prox, r.atraso || 0); } else { linha.style.visibility = ''; pr.textContent = prompt(); inp.focus(); t.scrollTop = t.scrollHeight; } };
        prox();
      });
    } };
    APPS.rede = { titulo: 'Configurações de rede', icone: '🌐', w: 520, h: 430, render(c, j) {
      const cfg = P.configRede(PC) || {};
      c.innerHTML = `<div class="card" id="est"></div>
        <div class="card"><b>Endereço IP</b>
        <div class="lin"><label><input type="radio" name="m" value="dhcp" ${cfg.modo !== 'estatico' ? 'checked' : ''}> Automático (DHCP)</label><label><input type="radio" name="m" value="estatico" ${cfg.modo === 'estatico' ? 'checked' : ''}> Manual (IP estático)</label></div>
        <div id="man"><div class="lin"><span style="width:80px">IP</span><input type="text" id="ip" value="${esc(cfg.ip || '')}" placeholder="ex.: 192.168.1.50"></div><div class="lin"><span style="width:80px">Máscara</span><input type="text" id="msk" value="${esc(cfg.mascara || '')}" placeholder="ex.: 255.255.255.0"></div>
        <div class="lin"><span style="width:80px">Gateway</span><input type="text" id="gw" value="${esc(cfg.gateway || '')}" placeholder="ex.: 192.168.1.1"></div><div class="lin"><span style="width:80px">DNS</span><input type="text" id="dns" value="${esc(cfg.dns || '')}" placeholder="ex.: 10.0.0.1 ou 8.8.8.8"></div></div>
        <div class="lin"><span style="width:80px">Nome</span><input type="text" id="hn" value="${esc(cfg.hostname || '')}" maxlength="15" placeholder="ex.: PC-SALA01"></div>
        <div class="lin"><button class="btn p" id="ap">Aplicar</button><span id="msg" class="mut"></span></div></div>`;
      const man = $('#man', c), sync = () => { man.style.display = $('input[name=m]:checked', c).value === 'estatico' ? '' : 'none'; };
      c.querySelectorAll('input[name=m]').forEach((r) => { r.onchange = sync; }); sync();
      $('#ap', c).onclick = () => {
        const modo = $('input[name=m]:checked', c).value, patch = { modo, hostname: $('#hn', c).value.replace(/[^A-Za-z0-9-]/g, '').slice(0, 15) };
        if (modo === 'estatico') Object.assign(patch, { ip: $('#ip', c).value.trim(), mascara: $('#msk', c).value.trim(), gateway: $('#gw', c).value.trim(), dns: $('#dns', c).value.trim() });
        const r = P.definirRede(PC, patch); $('#msg', c).innerHTML = r.ok ? '<span class="ok">Aplicado.</span>' : '<span class="err">' + esc(r.motivo) + '</span>';
      };
      loop(j, () => { const e = P.rede(PC); if (!e) return; $('#est', c).innerHTML = `<b>${e.link ? '🟢' : '⚫'} ${esc(e.status || '')}</b><table>
        <tr><td>Endereço IPv4</td><td>${esc(e.ip || '—')}</td></tr><tr><td>Máscara</td><td>${esc(e.mascara || '—')}</td></tr><tr><td>Gateway</td><td>${esc(e.gateway || '—')}</td></tr><tr><td>DNS</td><td>${esc(e.dns || '—')}</td></tr>
        <tr><td>MAC</td><td>${esc(e.mac || '')}</td></tr><tr><td>Velocidade</td><td>${esc(window.NetworkManager.velTexto(e.mbps))}${e.wifi ? ' (Wi-Fi)' : ''}</td></tr><tr><td>Cabo até o switch</td><td>${e.link && !e.wifi ? esc(String(e.canalM).replace('.', ',')) + ' m' + (e.canalM > 100 ? ' <span class="err">(acima de 100 m: perda de pacotes)</span>' : e.canalM > 90 ? ' <span class="warn">(perto do limite)</span>' : '') : '—'}</td></tr>
        <tr><td>Conectado via</td><td>${esc(e.via || '—')}</td></tr></table>`; }, 1500);
    } };
    APPS.central = { titulo: 'App Central da Maquete', icone: '🏠', w: 620, h: 460, render(c, j) {
      const desenhar = () => {
        const d = P.appCentral(); if (!d.ok) { c.innerHTML = '<p class="err">' + esc(d.motivo) + '</p>'; return; }
        const sig = JSON.stringify(d); if (sig === j._sig) return; j._sig = sig;
        let h = d.ativo ? '' : '<div class="card warn">A simulação elétrica do mapa está desligada (energia ideal: tudo alimentado). <button class="btn" id="atv">Ativar simulação elétrica</button></div>';
        h += '<div class="grade">' + d.comodos.map((cm) => `<div class="card"><b>${esc(cm.nome)}</b>${cm.itens.map((it) => it.classe === 'lampada' ? `<div class="lin"><span class="lamp${it.energizado || (it.energizado == null && it.ligado) ? ' on' : ''}"></span>${esc(it.nome)}</div>` : it.classe === 'interruptor' ? `<div class="lin">🔘 ${esc(it.nome)} <button class="btn" data-sw="${it.id}" style="margin-left:auto">${it.ligado ? 'Desligar' : 'Ligar'}</button></div>` : `<div class="lin mut">🔌 ${esc(it.nome)}${it.cargaPC ? ' — ' + it.cargaPC + ' W' : ''}${it.energizado === false ? ' <span class="err">sem energia</span>' : ''}</div>`).join('')}</div>`).join('') + '</div>';
        if (d.circuitos.length) h += '<div class="card"><b>Disjuntores</b><table>' + d.circuitos.map((ct) => `<tr><td>${esc(ct.nome)}</td><td>${ct.disjuntorA || ''} A</td><td>${ct.desarmado ? '<span class="err">DESARMADO</span>' : ct.ligado ? '<span class="ok">ligado</span>' : 'desligado'}</td><td><button class="btn" data-ct="${ct.id}" data-on="${ct.ligado && !ct.desarmado ? 0 : 1}">${ct.ligado && !ct.desarmado ? 'Desligar' : (ct.desarmado ? 'Rearmar' : 'Ligar')}</button></td></tr>`).join('') + '</table></div>';
        if (!d.comodos.length && !d.circuitos.length) h += '<p class="mut">Nenhuma lâmpada, interruptor ou tomada no mapa.</p>';
        c.innerHTML = h;
        c.querySelectorAll('[data-sw]').forEach((b) => { b.onclick = () => { P.alternarInterruptor(b.getAttribute('data-sw')); j._sig = ''; setTimeout(desenhar, 120); }; });
        c.querySelectorAll('[data-ct]').forEach((b) => { b.onclick = () => { P.alternarCircuito(b.getAttribute('data-ct'), b.getAttribute('data-on') === '1'); j._sig = ''; setTimeout(desenhar, 120); }; });
        const atv = $('#atv', c); if (atv) atv.onclick = () => { P.ativarEletrica(true); j._sig = ''; setTimeout(desenhar, 150); };
      };
      loop(j, desenhar, 1500);
    } };
    APPS.loja = { titulo: 'Loja de programas', icone: '🛍️', w: 620, h: 440, render(c, j) {
      const desenhar = () => {
        const inst = P.softwares(PC);
        c.innerHTML = '<div class="grade">' + P.SOFTWARES.map((s) => `<div class="card"><div style="font-size:26px">${s.icone}</div><b>${esc(s.nome)}</b><div class="mut">${esc(s.desc)} · ${s.mb >= 1000 ? (s.mb / 1000).toFixed(1).replace('.', ',') + ' GB' : s.mb + ' MB'}</div><div class="barra-prog" style="margin:6px 0;display:none"><i></i></div>${inst.indexOf(s.id) >= 0 ? `<button class="btn" data-des="${s.id}">Desinstalar</button> <span class="ok">✔ instalado</span>` : `<button class="btn p" data-ins="${s.id}">Instalar</button>`}</div>`).join('') + '</div>';
        c.querySelectorAll('[data-ins]').forEach((b) => { b.onclick = () => { const s = P.SOFTWARES.find((x) => x.id === b.getAttribute('data-ins')), card = b.closest('.card'), bp = $('.barra-prog', card), i = $('i', bp); bp.style.display = ''; b.disabled = true; const dur = Math.min(3500, 600 + s.mb * 0.6), t0 = Date.now(); const h = setInterval(() => { const k = Math.min(1, (Date.now() - t0) / dur); i.style.width = Math.round(k * 100) + '%'; if (k >= 1) { clearInterval(h); const r = P.instalar(PC, s.id); if (!r.ok) aviso(r.motivo); desenhar(); desenharIcones(); } }, 80); }; });
        c.querySelectorAll('[data-des]').forEach((b) => { b.onclick = () => { P.desinstalar(PC, b.getAttribute('data-des')); desenhar(); desenharIcones(); }; });
      };
      desenhar();
    } };
    APPS.impressoras = { titulo: 'Impressoras', icone: '🖨️', w: 620, h: 470, render(c, j) {
      let sel = null;
      const desenhar = () => {
        const inst = P.impressorasInstaladas(PC), disp = P.impressorasDisponiveis(PC), filas = P.filasDoServidor();
        const sig = JSON.stringify([inst, disp, filas, sel]); if (sig === j._sig) return; j._sig = sig;
        let h = '<div class="card"><b>Instaladas neste computador</b>' + (inst.map((x) => `<div class="lin">${x.padrao ? '★' : '☆'} <b>${esc(x.nome)}</b> <span class="mut">${esc(x.tipo)}${x.ip ? ' · ' + esc(x.ip) : ''} · ${esc(x.status)}</span><span style="margin-left:auto"></span>${x.padrao ? '' : `<button class="btn" data-pd="${x.id}">Padrão</button>`}${x.tipo !== 'fila' ? `<button class="btn" data-vf="${x.id}">Fila</button>` : ''}<button class="btn" data-rm="${x.id}">Remover</button></div>`).join('') || '<div class="mut">Nenhuma impressora instalada.</div>') + '</div>';
        h += `<div class="card"><b>＋ Adicionar impressora de rede</b><div class="mut">A impressora de rede usa IP estático. O computador só instala se houver rota física (cabo → tomada de rede → patch panel → switch).</div><div class="lin"><input type="text" id="ipn" placeholder="ex.: 192.168.1.250"><button class="btn p" id="addip">Adicionar</button><span id="msg"></span></div></div>`;
        h += '<div class="card"><b>Encontradas</b>' + (disp.map((x) => `<div class="lin">${x.alcanca ? '🟢' : '⚫'} ${esc(x.nome)} <span class="mut">${x.viaUsb ? 'USB' : esc(x.ip || '')} · ${esc(x.status)}</span><span style="margin-left:auto"></span>${inst.some((i) => i.id === x.id) ? '<span class="ok">instalada</span>' : `<button class="btn" data-ad="${x.id}" ${x.alcanca ? '' : 'disabled'}>Adicionar</button>`}</div>`).join('') || '<div class="mut">Nenhuma impressora no mapa.</div>') + (filas.length ? '<div class="mut" style="margin-top:6px">Filas do servidor de impressão:</div>' + filas.map((f) => `<div class="lin">🗄️ \\\\SERVIDOR\\${esc(f.nome)} <span class="mut">${f.n} impressora(s)</span><span style="margin-left:auto"></span>${inst.some((i) => i.id === f.id) ? '<span class="ok">instalada</span>' : `<button class="btn" data-fl="${f.id}">Adicionar</button>`}</div>`).join('') : '') + '</div>';
        const vs = sel && inst.find((x) => x.id === sel);
        if (vs) h += `<div class="card"><b>Fila — ${esc(vs.nome)}</b>${(vs.fila || []).slice().reverse().map((t) => `<div class="lin">${esc(t.titulo)} <span class="mut">${esc(t.origemNome || '')} · ${t.feitas || 0}/${t.paginas} pág.</span><span style="margin-left:auto">${esc(t.status)}</span>${['na fila', 'retido'].indexOf(t.status) >= 0 ? `<button class="btn" data-cc="${t.id}">Cancelar</button>` : ''}</div>`).join('') || '<div class="mut">Vazia.</div>'}<div class="lin"><button class="btn" id="teste">Imprimir página de teste</button></div></div>`;
        c.innerHTML = h;
        const msg = (r) => { const m = $('#msg', c); if (m) m.innerHTML = r.ok ? '<span class="ok">Instalada: ' + esc(r.impressora) + '</span>' : '<span class="err">' + esc(r.motivo) + '</span>'; };
        $('#addip', c).onclick = () => { const r = P.adicionarImpressora(PC, { ip: $('#ipn', c).value.trim() }); j._sig = ''; desenhar(); msg(r); };
        c.querySelectorAll('[data-ad]').forEach((b) => { b.onclick = () => { const r = P.adicionarImpressora(PC, { id: b.getAttribute('data-ad') }); j._sig = ''; desenhar(); msg(r); }; });
        c.querySelectorAll('[data-fl]').forEach((b) => { b.onclick = () => { const r = P.adicionarImpressora(PC, { fila: b.getAttribute('data-fl') }); j._sig = ''; desenhar(); msg(r); }; });
        c.querySelectorAll('[data-pd]').forEach((b) => { b.onclick = () => { P.impressoraPadrao(PC, b.getAttribute('data-pd')); j._sig = ''; setTimeout(desenhar, 60); }; });
        c.querySelectorAll('[data-rm]').forEach((b) => { b.onclick = () => { P.removerImpressora(PC, b.getAttribute('data-rm')); j._sig = ''; setTimeout(desenhar, 60); }; });
        c.querySelectorAll('[data-vf]').forEach((b) => { b.onclick = () => { sel = b.getAttribute('data-vf'); j._sig = ''; desenhar(); }; });
        c.querySelectorAll('[data-cc]').forEach((b) => { b.onclick = () => { P.cancelarTrabalho(sel, b.getAttribute('data-cc')); j._sig = ''; setTimeout(desenhar, 60); }; });
        const te = $('#teste', c); if (te) te.onclick = () => { const r = P.imprimir(PC, sel, 'Página de teste', 'Página de teste\n\nComputador: ' + ((P.configRede(PC) || {}).hostname || '') + '\nData: ' + new Date().toLocaleString('pt-BR')); aviso(r.ok ? 'Enviado para ' + r.impressora : r.motivo); };
      };
      loop(j, desenhar, 1000);
    } };
    APPS.bloco = { titulo: 'Bloco de notas', icone: '🗒️', w: 600, h: 420, multi: true, render(c, j, extra) {
      extra = extra || {}; c.style.display = 'flex'; c.style.flexDirection = 'column'; c.style.gap = '6px';
      const us = P.unidades(PC), inst = P.impressorasInstaladas(PC);
      c.innerHTML = `<div class="lin"><input type="text" id="nm" value="${esc(extra.nome || 'Documento.txt')}" style="flex:1"><select id="un">${us.map((u) => `<option value="${u.id}"${u.id === extra.unidade ? ' selected' : ''}>${esc(u.letra + ' ' + u.rotulo)}</option>`).join('')}</select><button class="btn" id="sv">💾 Salvar</button></div>
        <textarea id="tx" style="flex:1"></textarea>
        <div class="lin"><select id="im">${inst.length ? inst.map((x) => `<option value="${x.id}"${x.padrao ? ' selected' : ''}>${esc(x.nome)}</option>`).join('') : '<option value="">(nenhuma impressora instalada)</option>'}</select><button class="btn p" id="pr" ${inst.length ? '' : 'disabled'}>🖨️ Imprimir</button><span id="msg" class="mut"></span></div>`;
      $('#tx', c).value = extra.texto || '';
      $('#sv', c).onclick = () => { const r = P.salvarArquivo($('#un', c).value, $('#nm', c).value, $('#tx', c).value); $('#msg', c).innerHTML = r.ok ? '<span class="ok">Salvo como ' + esc(r.nome) + '.</span>' : '<span class="err">' + esc(r.motivo) + '</span>'; };
      $('#pr', c).onclick = () => { const r = P.imprimir(PC, $('#im', c).value || null, $('#nm', c).value.replace(/\.txt$/i, ''), $('#tx', c).value); $('#msg', c).innerHTML = r.ok ? '<span class="ok">Enviado para ' + esc(r.impressora) + '.</span>' : '<span class="err">' + esc(r.motivo) + '</span>'; };
      setTimeout(() => $('#tx', c).focus(), 50);
    } };
    APPS.midia = { titulo: 'Mídia', icone: '🎵', w: 420, h: 260, render(c, j) {
      c.innerHTML = '<div class="card"><b>Reprodutor</b><div class="lin"><button class="btn p" data-s="musica">▶ Tocar música</button><button class="btn" data-s="aviso">🔔 Som de aviso</button><button class="btn" data-s="erro">⚠ Som de erro</button></div><div id="st" class="mut"></div></div>';
      c.querySelectorAll('[data-s]').forEach((b) => { b.onclick = () => { const ok = P.som(PC, b.getAttribute('data-s')); $('#st', c).innerHTML = ok ? '<span class="ok">🔊 Tocando nas caixas de som.</span>' : '<span class="err">🔇 Sem saída de áudio: ligue as caixas de som no PC (USB de alimentação + P2 na saída verde).</span>'; }; });
      loop(j, () => { const p = P.perifericos(PC); if (!$('#st', c).innerHTML) $('#st', c).textContent = p.som ? 'Caixas de som conectadas.' : 'Nenhuma saída de áudio.'; }, 2000);
    } };
    APPS.sobre = { titulo: 'Sobre este computador', icone: 'ℹ️', w: 480, h: 360, render(c) {
      const i = P.info(PC) || {}, p = P.perifericos(PC);
      c.innerHTML = `<h3 style="margin:4px 0">${esc(CONF.nome)}</h3><div class="mut">Sistema simulado — ${esc(i.nome)} (${esc(i.hostname)})</div><table>
        <tr><td>Processador</td><td>${esc(i.cpu || '—')}</td></tr><tr><td>Placa-mãe</td><td>${esc(i.placaMae || '—')}</td></tr><tr><td>Memória</td><td>${esc((i.ram || []).join(' + ') || '—')}</td></tr>
        <tr><td>Vídeo</td><td>${esc(i.gpu || '—')}</td></tr><tr><td>Armazenamento</td><td>${esc((i.discos || []).join(', ') || '—')}</td></tr><tr><td>Fonte</td><td>${esc(i.psu || '—')}</td></tr>
        <tr><td>Periféricos</td><td>${p.teclado ? '⌨️ teclado ' : ''}${p.mouse ? '🖱️ mouse ' : ''}${p.som ? '🔊 caixas ' : ''}${p.pendrives.length ? '💾 ' + p.pendrives.length + ' pendrive(s)' : ''}</td></tr></table>
        <div class="lin" style="margin-top:8px"><input type="text" id="hn" maxlength="15" style="flex:1" value="${esc(i.hostname || '')}"><label class="mut"><input type="checkbox" id="hn-o"> também no mapa</label><button class="btn p" id="hn-ok">🖥️ Renomear o computador</button></div><div id="hn-m" class="mut"></div>`;
      /* [166ª] renomear o PC (nome de rede/hostname e, se marcado, o nome do objeto no mapa) */
      const ok = c.querySelector('#hn-ok'); if (ok) ok.onclick = () => { const t = c.querySelector('#hn').value.trim(); if (!t) return; const r = P.renomearPC ? P.renomearPC(PC, t, c.querySelector('#hn-o').checked) : P.definirRede(PC, { hostname: t }); c.querySelector('#hn-m').innerHTML = r && r.ok === false ? '<span class="err">' + esc(r.motivo) + '</span>' : '<span class="ok">Nome alterado. Vale para a rede (ping, DNS, compartilhamentos).</span>'; };
    } };
    APPS.programa = { titulo: 'Programa', icone: '📦', w: 460, h: 300, multi: true, render(c, j, extra) { const s = extra || {}; $('.tt', j.el).textContent = (s.icone || '') + '  ' + (s.nome || 'Programa'); c.innerHTML = `<div style="text-align:center;padding-top:40px"><div style="font-size:48px">${s.icone || '📦'}</div><h3>${esc(s.nome || '')}</h3><p class="mut">${esc(s.desc || '')}</p><p class="mut">(Programa simulado: abre, mas não faz nada além disto.)</p></div>`; } };

    // ───────────────────────── área de trabalho ─────────────────────────
    // [162ª] programas extras: render(c, j, extra, ctx) recebe o contexto do sistema (ponte PCOS, id do PC, abrir janela, aviso, loop)
    const ctxApp = () => ({ P, PC, CONF, abrirJanela, aviso, loop, esc, $, APPS, abrirApp: (k, extra) => (APPS[k] ? abrirJanela(APPS[k], extra) : null), get os375() { return O375; }, fecharJanela, menu375: (e, l) => (D365 ? D365.abrirMenu(e, l) : mostrarCtx(e, l)), itensDesk375: () => [...$('#icones').querySelectorAll('.ico')].map((d) => ({ it: d._it, rot: d.title })), abrirItemDesk375: (it) => { if (!(D365 && D365.abrir(it))) abrirItem(it); }, desenharIcones: () => desenharIcones(), raiz, W, H, nomeApp });
    Object.keys(APPS_EXTRA).forEach((k) => { const d = APPS_EXTRA[k]; APPS[k] = Object.assign({}, d, { render(c, j, extra) { return d.render(c, j, extra, ctxApp()); } }); });
    // [166ª] programas embutidos que outro módulo substituiu (ex.: Computador → gerenciador de arquivos com pastas, em os-apps.js)
    Object.keys(APPS_SUBST).forEach((k) => { const d = APPS_SUBST[k]; APPS[k] = Object.assign({}, APPS[k] || {}, d, { render(c, j, extra) { return d.render(c, j, extra, ctxApp()); } }); });
    Object.keys(APPS).forEach((k) => { APPS[k]._k = k; });
    const BASE = ['computador', 'terminal', 'rede', 'central', 'impressoras', 'bloco', 'loja', 'midia', 'sobre'].concat(Object.keys(APPS_EXTRA).filter((k) => { try { return !APPS_EXTRA[k].visivel || APPS_EXTRA[k].visivel(PC); } catch (e) { return false; } })).filter((k) => !(window.PC_SOZINHO377 && (PC_SOZINHO377.sem || []).indexOf(k) >= 0));   /* [377ª] página do PC sozinho: sem os programas que só servem com um mapa aberto */
    // [166ª] nomes de programas trocados pelo usuário (obj.pc.nomesApps[so][k]), atalhos (obj.pc.atalhos[so]) e ícones ocultos (obj.pc.ocultos[so])
    function pcDados() { const o = PS.obj(PC); return (o && o.pc) || {}; }
    function nomeApp(k, padrao) { const n = ((pcDados().nomesApps || {})[CONF.so] || {})[k]; return n || padrao || (APPS[k] && APPS[k].titulo) || k; }
    function gravarPC(campo, valor) { const o = PS.obj(PC); if (!o) return; const v = Object.assign({}, (o.pc && o.pc[campo]) || {}); v[CONF.so] = valor; PS.gravarPC(PC, { [campo]: v }, { rebuild: false }); }
    function atalhos() { return (((pcDados().atalhos || {})[CONF.so]) || []).slice(); }
    function abrirItem(it) { if (it.atalho) abrirAtalho(it.atalho); else abrirJanela(it.app, it.extra); }
    function abrirAtalho(a) { if (a.alvo.tipo === 'app') { if (APPS[a.alvo.k]) abrirJanela(APPS[a.alvo.k]); else aviso('Programa não encontrado.'); } else if (a.alvo.tipo === 'arquivo' && window.OSArquivos) OSArquivos.abrirArquivo({ P, PC, APPS, abrirJanela, aviso }, a.alvo.unidade, a.alvo.nome); }
    function desenharIcones() {
      const box = $('#icones'); box.innerHTML = '';
      const pd = pcDados(), pos = (pd.icones && pd.icones[CONF.so]) || {}, ocultos = ((pd.ocultos || {})[CONF.so]) || [];
      let itens = BASE.filter((k) => ocultos.indexOf(k) < 0).map((k) => ({ k, app: APPS[k] }))
        .concat(P.softwares(PC).map((id) => { const s = P.SOFTWARES.find((x) => x.id === id); return s && { k: 'sw:' + id, app: APPS.programa, extra: s, rot: s.nome, ic: s.icone }; }).filter(Boolean))
        .concat(atalhos().map((a) => ({ k: 'at:' + a.id, atalho: a, rot: a.nome, ic: a.icone || (a.alvo.tipo === 'app' && APPS[a.alvo.k] ? APPS[a.alvo.k].icone : '📄') })));
      const colH = 96, linhas = Math.max(1, Math.floor((H - CONF.topo - CONF.baixo - 10) / colH));
      if (D365) { try { itens = D365.itens(itens); box.className = D365.classe(); } catch (e) { console.warn('[OSDesk365]', e); } }   /* [365ª] arquivos da Área de trabalho, Lixeira, tamanho, grade */
      if (D365 && D365.esquecer375) D365.esquecer375(new Set(itens.map((it) => it.k)));
      itens.forEach((it, i) => {
        const nome = it.atalho ? it.rot : nomeApp(it.k, it.rot || (it.app && it.app.titulo));
        const d = el('div', 'ico', `<b>${it.ic || it.app.icone}</b>${esc(it.arq ? it.rot : nome)}${it.atalho ? '<i class="seta">↗</i>' : ''}`), p = pos[it.k]; d.dataset.k = it.k; d._it = it; d.title = it.arq ? it.rot : nome;
        const x0 = CONF.so === 'mac' ? W - 100 - Math.floor(i / linhas) * 92 : 10 + Math.floor(i / linhas) * 92;
        const pp = D365 ? D365.posicao375(it, i, pos) : null;
        d.style.left = (pp ? pp[0] : p ? p[0] : x0) + 'px'; d.style.top = (pp ? pp[1] : p ? p[1] : CONF.topo + 10 + (i % linhas) * colH) + 'px';
        d.addEventListener('dblclick', () => { if (!(D365 && D365.abrir(it))) abrirItem(it); });
        d.addEventListener('contextmenu', (e) => { e.preventDefault(); e.stopPropagation(); box.querySelectorAll('.ico').forEach((q) => q.classList.remove('sel')); d.classList.add('sel'); if (!(D365 && D365.menuIcone(e, it, nome))) menuIcone(e, it, nome); });
        d.addEventListener('mousedown', (e) => {
          if (e.button !== 0) return;
          if (D365 && (e.ctrlKey || e.metaKey)) { d.classList.toggle('sel'); return; } if (!d.classList.contains('sel') || !D365) box.querySelectorAll('.ico').forEach((q) => q.classList.remove('sel')); d.classList.add('sel');
          const k = escala(), l0 = parseFloat(d.style.left) || 0, t0 = parseFloat(d.style.top) || 0, x0 = e.clientX, y0 = e.clientY; let mexeu = false;
          const mv = (ev) => { if (Math.hypot(ev.clientX - x0, ev.clientY - y0) > 3) mexeu = true; if (!mexeu) return; d.style.left = Math.max(0, Math.min(W - 84, l0 + (ev.clientX - x0) / k)) + 'px'; d.style.top = Math.max(CONF.topo, Math.min(H - 90, t0 + (ev.clientY - y0) / k)) + 'px'; };
          const up = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); if (!mexeu) return; if (D365) { const r = D365.soltar(it, d, l0, t0) || {}; if (r.feito) { if (r.redesenhar !== false) desenharIcones(); return; } if (r.x != null) { d.style.left = r.x + 'px'; d.style.top = r.y + 'px'; } } const o = PS.obj(PC), ic = Object.assign({}, (o && o.pc && o.pc.icones) || {}); ic[CONF.so] = Object.assign({}, ic[CONF.so] || {}, { [it.k]: [Math.round(parseFloat(d.style.left)), Math.round(parseFloat(d.style.top))] }); PS.gravarPC(PC, { icones: ic }, { rebuild: false }); };
          addEventListener('mousemove', mv); addEventListener('mouseup', up);
        });
        box.appendChild(d);
      });
    }
    // ───── menu de contexto (botão direito) ─────
    function fecharCtx() { const m = $('#ctx'); if (m) m.classList.remove('aberto'); }
    function mostrarCtx(e, itens) {
      const m = $('#ctx'), k = escala(), r = raiz.getBoundingClientRect(); m.innerHTML = itens.map((it, i) => it === '-' ? '<hr>' : `<div class="item${it.off ? ' off' : ''}" data-i="${i}">${it.ic ? '<b>' + it.ic + '</b>' : '<b></b>'}${esc(it.t)}</div>`).join('');
      m.style.left = Math.min(W - 230, (e.clientX - r.left) / k) + 'px'; m.style.top = Math.min(H - 30 - itens.length * 30, (e.clientY - r.top) / k) + 'px'; m.classList.add('aberto');
      m.querySelectorAll('[data-i]').forEach((d) => { d.onclick = (ev) => { ev.stopPropagation(); const it = itens[+d.dataset.i]; fecharCtx(); if (!it.off && it.fn) it.fn(); }; });
    }
    function perguntar(titulo, valor, ok) {   // caixa de texto simples (dentro do sistema)
      const j = abrirJanela({ titulo, icone: '✏️', w: 380, h: 170, multi: true, render(c) { c.innerHTML = `<div class="lin"><input type="text" id="v" style="flex:1" value="${esc(valor || '')}"></div><div class="lin"><button class="btn p" id="ok">OK</button><button class="btn" id="cc">Cancelar</button></div>`; const v = $('#v', c); setTimeout(() => { v.focus(); v.select(); }, 30); const fim = () => { const t = v.value.trim(); if (t) ok(t); fecharJanela(j); }; $('#ok', c).onclick = fim; v.onkeydown = (e) => { if (e.key === 'Enter') fim(); }; $('#cc', c).onclick = () => fecharJanela(j); } });
    }
    function menuIcone(e, it, nome) {
      const op = [{ t: 'Abrir', ic: '📂', fn: () => abrirItem(it) }, '-'];
      if (it.atalho) {
        op.push({ t: 'Renomear atalho', ic: '✏️', fn: () => perguntar('Renomear atalho', nome, (t) => { gravarPC('atalhos', atalhos().map((a) => (a.id === it.atalho.id ? Object.assign({}, a, { nome: t.slice(0, 40) }) : a))); desenharIcones(); }) });
        op.push({ t: 'Excluir atalho', ic: '🗑', fn: () => { gravarPC('atalhos', atalhos().filter((a) => a.id !== it.atalho.id)); desenharIcones(); } });
      } else {
        op.push({ t: 'Renomear programa', ic: '✏️', fn: () => perguntar('Renomear "' + nome + '"', nome, (t) => { const n = Object.assign({}, ((pcDados().nomesApps || {})[CONF.so]) || {}); n[it.k] = t.slice(0, 40); gravarPC('nomesApps', n); desenharIcones(); barraTarefas(); }) });
        if (((pcDados().nomesApps || {})[CONF.so] || {})[it.k]) op.push({ t: 'Voltar ao nome original', ic: '↺', fn: () => { const n = Object.assign({}, ((pcDados().nomesApps || {})[CONF.so]) || {}); delete n[it.k]; gravarPC('nomesApps', n); desenharIcones(); barraTarefas(); } });
        if (it.app && it.k.indexOf('sw:') < 0) op.push({ t: 'Criar atalho na área de trabalho', ic: '↗', fn: () => { gravarPC('atalhos', atalhos().concat([{ id: Math.random().toString(36).slice(2, 8), nome: 'Atalho para ' + nome, alvo: { tipo: 'app', k: it.k } }])); desenharIcones(); } });
        if (it.k.indexOf('sw:') < 0) op.push({ t: 'Ocultar da área de trabalho', ic: '🙈', fn: () => { gravarPC('ocultos', (((pcDados().ocultos || {})[CONF.so]) || []).concat([it.k])); desenharIcones(); aviso('Ícone oculto. Botão direito na área de trabalho → "Mostrar ícones ocultos".'); } });
      }
      mostrarCtx(e, op);
    }
    function menuArea(e) {
      if (D365) { D365.menuArea(e); return; }   /* [365ª] menus completos (com submenus) de cada sistema — os-desk-365.js */
      const oc = ((pcDados().ocultos || {})[CONF.so]) || [];
      const progs = BASE.map((k) => ({ t: nomeApp(k), ic: APPS[k].icone, fn: () => { gravarPC('atalhos', atalhos().concat([{ id: Math.random().toString(36).slice(2, 8), nome: nomeApp(k), alvo: { tipo: 'app', k } }])); desenharIcones(); } }));
      mostrarCtx(e, [{ t: 'Novo atalho para um programa…', ic: '↗', fn: () => setTimeout(() => mostrarCtx(e, progs), 0) },
        { t: 'Novo atalho para um arquivo…', ic: '📄', fn: () => { if (window.OSArquivos) OSArquivos.escolherArquivo({ P, PC, APPS, abrirJanela, aviso, esc, $ }, (u, nome) => { gravarPC('atalhos', atalhos().concat([{ id: Math.random().toString(36).slice(2, 8), nome: nome.split('/').pop(), icone: '📄', alvo: { tipo: 'arquivo', unidade: u, nome } }])); desenharIcones(); }); } },
        '-', { t: 'Mostrar ícones ocultos', ic: '👁', off: !oc.length, fn: () => { gravarPC('ocultos', []); desenharIcones(); } },
        { t: 'Organizar ícones', ic: '▦', fn: () => { gravarPC('icones', {}); desenharIcones(); } },
        { t: 'Renomear este computador…', ic: '🖥️', fn: () => perguntar('Nome do computador', (P.configRede(PC) || {}).hostname || '', (t) => { const r = P.renomearPC ? P.renomearPC(PC, t) : P.definirRede(PC, { hostname: t.replace(/[^A-Za-z0-9-]/g, '').slice(0, 15) }); aviso(r && r.ok === false ? r.motivo : 'Nome do computador: ' + ((P.configRede(PC) || {}).hostname || t)); }) },
        { t: 'Atualizar', ic: '↻', fn: () => desenharIcones() }]);
    }
    function aviso(txt) { const a = $('#aviso'); a.innerHTML = '<span>' + esc(txt) + '</span>'; a.style.display = 'block'; clearTimeout(aviso._t); aviso._t = setTimeout(() => { a.style.display = 'none'; }, 2600); }
    function menuIniciar() {
      const m = $('#menu'); if (m.classList.contains('aberto')) { m.classList.remove('aberto'); return; }
      m.innerHTML = `<div class="mut" style="padding:2px 8px 6px">${esc(CONF.nome)} — ${esc((P.configRede(PC) || {}).hostname || '')}</div>` + BASE.map((k) => `<div class="item" data-k="${k}"><b>${APPS[k].icone}</b>${esc(nomeApp(k))}</div>`).join('') + '<hr>' +
        '<div class="item" data-k="_rs"><b>↻</b>Reiniciar</div>' + (window.BiosPC377 ? '<div class="item" data-k="_bios377"><b>⚙</b>Reiniciar e abrir a BIOS</div>' : '') + '<div class="item" data-k="_off"><b>⏻</b>Desligar</div><div class="item" data-k="_sair"><b>⏏</b>Sair do computador (voltar ao 3D)</div>';
      m.querySelectorAll('[data-k]').forEach((it) => { it.onclick = () => { m.classList.remove('aberto'); const k = it.getAttribute('data-k'); if (k === '_rs') P.reiniciar(PC); else if (k === '_bios377') BiosPC377.entrar(PC); else if (k === '_off') P.desligar(PC); else if (k === '_sair') P.sair(); else abrirJanela(APPS[k]); }; });
      m.classList.add('aberto');
    }
    function bandeja() {
      const e = P.rede(PC) || {}, p = P.perifericos(PC); perif = p;
      const r = $('#tray-rede'); if (r) { r.textContent = e.link ? (e.wifi ? '📶' : '🖧') : '⛔'; r.title = (e.status || '') + (e.ip ? ' — ' + e.ip : ''); }
      const s = $('#tray-som'); const v375 = O375 && O375.volume(); if (s) { s.textContent = p.som && !(v375 && (v375.mudo || !v375.v)) ? '🔊' : '🔇'; s.title = p.som ? 'Som: ' + (v375 ? (v375.mudo ? 'sem som' : v375.v + ' %') : 'caixas de som') : 'Sem saída de áudio'; }
      const u = $('#tray-usb'); if (u) { u.textContent = p.pendrives.length ? '💾' : O375 ? '🔌' : ''; u.title = p.pendrives.length ? p.pendrives.length + ' dispositivo' + (p.pendrives.length > 1 ? 's' : '') + ' USB' : O375 ? 'Conectar um dispositivo USB (pendrive, HD, SSD)' : ''; }
      const c = $('#tray-hora'); if (c) { const d = new Date(); c.textContent = d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + (CONF.so === 'win' ? '\n' + d.toLocaleDateString('pt-BR') : ''); }
      $('#semmouse').style.display = p.mouse ? 'none' : 'flex';
    }


    // [365ª] área de trabalho: grade por sistema, arquivos da Área de trabalho, Lixeira, menus completos, Vitral: opções gráficas
    let ultAj = null, instRef = null;
    const D365 = window.OSDesk365 ? (() => { try { return OSDesk365.criar({ P, PC, CONF, raiz, $, APPS, BASE, abrirJanela, fecharJanela, aviso, escala, get W() { return W; }, H, pcDados, gravarPC, atalhos, nomeApp, perguntar, desenharIcones: () => desenharIcones(), abrirItem, barraTarefas, ctxApp, reajustar: () => { if (ultAj && instRef) instRef.ajustar(ultAj[0], ultAj[1]); } }); } catch (e) { console.warn('[OSDesk365]', e); return null; } })() : null;
    // ───────────────────────── início ─────────────────────────
    if (window.OS375) try { O375 = OS375.criar({ P, PC, CONF, raiz, $, H, get W() { return W; }, APPS, escala, pcDados, gravarPC, abrirJanela, fecharJanela, aviso, loop, bandeja: () => bandeja(), semJanela() { janelas.forEach((j) => j.el.classList.remove('foco')); $('#icones').classList.remove('inativo375'); } }); } catch (e) { console.warn('[OS375]', e); }
    /* [375ª N] mensagem de outro computador da rede: aviso no canto desta tela (js/core/rede-pares-375.js) */
    const RP375 = window.RedePares375 ? RedePares375.sessao({ P, PC, raiz, $, APPS, abrirJanela, janelas: () => janelas, focar: (j) => { try { j.el.dispatchEvent(new MouseEvent('mousedown')); } catch (e) { /* ignora */ } } }) : null;
    const ini = $('#iniciar'); if (ini) ini.onclick = (e) => { e.stopPropagation(); menuIniciar(); };
    raiz.addEventListener('mousedown', (e) => { if (!e.target.closest('#menu') && !e.target.closest('#iniciar')) $('#menu').classList.remove('aberto'); });
    raiz.addEventListener('mousedown', (e) => { if (!e.target.closest('#ctx')) fecharCtx(); });
    $('#desk').addEventListener('contextmenu', (e) => { if (e.target.closest('.jan') || e.target.closest('.ico')) return; e.preventDefault(); menuArea(e); });
    raiz.addEventListener('contextmenu', (e) => { if (!e.target.closest('input,textarea,[contenteditable]')) e.preventDefault(); });
    if (CONF.extra) try { CONF.extra({ raiz, $, APPS, abrirJanela, aviso, PC, P }); } catch (e) { console.warn('[OS] extra:', e); }
    raiz.querySelectorAll('[data-app]').forEach((b) => { b.onclick = () => abrirJanela(APPS[b.getAttribute('data-app')]); });
    desenharIcones(); bandeja(); setIntervalI(bandeja, 1000);
    // teclado físico: sem ele, nada entra nos campos. Esc: fecha o menu; senão sobe para o app (que pergunta se quer sair do acesso)
    raiz.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && $('#menu').classList.contains('aberto')) { $('#menu').classList.remove('aberto'); e.preventDefault(); e.stopPropagation(); return; }
      if (e.key === 'Escape' && O375 && O375.fecharPop()) { e.preventDefault(); e.stopPropagation(); return; }
      if (e.key === 'Escape') return;
      if (D365 && perif.teclado) { try { if (D365.tecla(e)) { e.preventDefault(); e.stopPropagation(); return; } } catch (er) { console.warn('[OSDesk365]', er); } }
      const campo = e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA');
      if (campo && !perif.teclado) { e.preventDefault(); aviso('⌨️ Nenhum teclado conectado: ligue o teclado USB no computador.'); }
    }, true);
    raiz.addEventListener('paste', (e) => { if (!perif.teclado) e.preventDefault(); }, true);
    // sem mouse: nenhum clique chega ao sistema
    ['mousedown', 'click', 'dblclick'].forEach((ev) => raiz.addEventListener(ev, (e) => { if (!perif.mouse) { e.preventDefault(); e.stopPropagation(); } }, true));
    setTimeout(() => { if (vivo && !(opc && opc.silencioso)) P.som(PC, 'inicio'); }, 300);   // [166ª] a sessão viva (pc-sessao.js) toca o som só quando o PC termina o boot
    return {
      raiz, get W() { return W; }, H, PC, so: SO,
      /** Posiciona/escala o sistema sobre o retângulo (px de tela) da tela do monitor. */
      /* [314ª] pedido verbatim: "No sistema de PCs simulados, ao acessar um PC, o que é exibido no monitor parece estar esticado, deve ter
         proporção 1:1 horizontalmente e verticalmente. Nas 'configurações 3D', na seção '🖥️ Simulador de PC', deve ter uma opção para isso. Por
         padrão é proporção 1:1." — 1:1 (padrão, MapConfig.pcTelaProporcao !== 'esticar'): a área de trabalho passa a ter a largura que a tela
         do monitor pede (720 px de altura × a proporção da tela: 960 num monitor 4:3, 1280 num 16:9) e é escalada igual nos dois eixos;
         'esticar' = o comportamento antigo (1280 × 720 esticado até a tela). */
      /** [376ª] "Os apps do sistema simulado de PCs devem funcionar no celular": um programa por vez, na tela inteira do aparelho (largura lógica
       *  LW), sem área de trabalho nem barra. aoVazio = quando a última janela é fechada. */
      celular376(w, h, LW, aoVazio) {
        W = Math.round(LW); const k = w / W; Object.assign(raiz.style, { width: W + 'px', height: Math.round(h / k) + 'px', position: 'absolute', left: '0px', top: '0px', transformOrigin: '0 0', transform: 'scale(' + k + ')' });
        if (!SR.getElementById('cel376')) { const s = document.createElement('style'); s.id = 'cel376'; s.textContent = '#icones,#barra,#menu,#semmouse,#topo,.jan-rs,.jan-cab .mn,.jan-cab .mx{display:none!important}#desk{position:absolute!important;inset:0!important;width:100%!important;height:100%!important}.jan{left:0!important;top:0!important;width:100%!important;height:100%!important;max-width:none!important;border-radius:0!important;border:0!important;box-shadow:none!important}.jan.min{display:none!important}.jan-cab{min-height:46px!important;font-size:17px!important;cursor:default!important}.jan-cab .x{min-width:46px!important;min-height:40px!important;font-size:18px!important}.jan-corpo{font-size:16px;-webkit-overflow-scrolling:touch}.jan-corpo button,.jan-corpo input,.jan-corpo select{min-height:34px}'; SR.appendChild(s); }
        if (aoVazio && !this._mo376) { let teve = false; this._mo376 = new MutationObserver(() => { const n = raiz.querySelectorAll('.jan').length; if (n) teve = true; else if (teve && vivo) aoVazio(); }); this._mo376.observe($('#desk'), { childList: true }); }
      },
      /** programas disponíveis: [{ k, titulo, icone }] */
      apps376() { return BASE.map((k) => ({ k, titulo: nomeApp(k), icone: APPS[k].icone })); },
      fecharTopo376() { const j = janelas.slice().sort((a, b) => (+b.el.style.zIndex || 0) - (+a.el.style.zIndex || 0))[0]; if (!j) return false; fecharJanela(j); return true; },
      ajustar(w, h) { ultAj = [w, h]; instRef = this; this._aj0(w, h); if (D365) try { D365.aposAjustar(); } catch (e) { /* ignora */ } },
      _aj0(w, h) {
        const cfg = (window.MapConfig && MapConfig._cache) || {};
        if (cfg.pcTelaProporcao === 'esticar' || !(w > 0 && h > 0)) { Object.assign(raiz.style, { position: 'absolute', left: '0px', top: '0px', transformOrigin: '0 0', transform: 'scale(' + (w / W) + ',' + (h / H) + ')' }); return; }
        const W2 = Math.round(H * Math.max(1.2, Math.min(2.6, w / h)));
        if (W2 !== W) { W = W2; raiz.style.width = W + 'px'; try { desenharIcones(); } catch (e) { /* ignora */ } }
        const k = Math.min(h / H, w / W);   /* [377ª] tela em pé (celular): cabe inteira na largura; causa do corte: a escala era só pela altura */
        Object.assign(raiz.style, { position: 'absolute', left: Math.round((w - W * k) / 2) + 'px', top: Math.round((h - H * k) / 2) + 'px', transformOrigin: '0 0', transform: 'scale(' + k + ',' + k + ')' });
      },
      fecharMenu() { const m = $('#menu'); if (m && m.classList.contains('aberto')) { m.classList.remove('aberto'); return true; } return false; },
      abrir(k, extra) { return APPS[k] ? abrirJanela(APPS[k], extra) : null; },
      /** [166ª] Janelas abertas (para voltar à mesma tela depois). Só programas com chave conhecida; `extra` só se for serializável e pequeno. */
      estado() { return { janelas: janelas.filter((j) => j.k && APPS[j.k]).sort((a, b) => (+a.el.style.zIndex || 0) - (+b.el.style.zIndex || 0)).map((j) => { let ex = null; try { ex = j.extra && JSON.stringify(j.extra).length < 20000 ? JSON.parse(JSON.stringify(j.extra)) : null; } catch (e) { ex = null; } if (j.salvarEstado) try { ex = Object.assign({}, ex || {}, j.salvarEstado()); } catch (e) { /* ignora */ } return { k: j.k, extra: ex, left: j.el.style.left, top: j.el.style.top, width: j.el.style.width, height: j.el.style.height, min: j.el.classList.contains('min'), max: j.el.classList.contains('max') }; }) }; },
      restaurar(est) { (est && est.janelas || []).forEach((s) => { const app = APPS[s.k]; if (!app) return; const j = abrirJanela(app, s.extra || undefined); if (!j) return; Object.assign(j.el.style, { left: s.left, top: s.top, width: s.width, height: s.height }); j.el.classList.toggle('min', !!s.min); j.el.classList.toggle('max', !!s.max); }); barraTarefas(); },
      janelas() { return janelas.slice(); },
      destruir() { vivo = false; if (O375) O375.destruir(); if (RP375) RP375.destruir(); timers.forEach(clearInterval); janelas.slice().forEach((j) => { try { if (j.fim) j.fim(); } catch (e) { /* ignora */ } }); SR.innerHTML = ''; },
    };
  }

  window.OSComum = {
    SISTEMAS,
    /** Cada sistema registra seu visual: { nome, topo, baixo, barraHtml, extra(ctx) }. */
    registrar(so, conf) { SISTEMAS[so] = conf; },
    /** [162ª] Registra um programa extra (aparece na área de trabalho e no menu dos 3 sistemas): { titulo, icone, w, h, visivel(pcId), render(c, j, extra, ctx) } */
    registrarApp(k, def) { APPS_EXTRA[k] = def; },
    /** [166ª] Substitui um programa embutido (mesma chave, mesma posição na área de trabalho). */
    substituirApp(k, def) { APPS_SUBST[k] = def; },
    /** [376ª] lista dos programas sem montar o sistema (gaveta de apps do celular). */
    listaApps376(pcId) { const B = { computador: ['Arquivos', '🖴'], terminal: ['Terminal', '⌨️'], rede: ['Configurações de rede', '🌐'], central: ['Central da Maquete', '🏠'], impressoras: ['Impressoras', '🖨️'], bloco: ['Bloco de notas', '🗒️'], midia: ['Mídia', '🎵'] }; return Object.keys(B).map((k) => ({ k, titulo: B[k][0], icone: (APPS_SUBST[k] && APPS_SUBST[k].icone) || B[k][1] })).concat(Object.keys(APPS_EXTRA).filter((k) => { const a = APPS_EXTRA[k]; try { return !a.visivel || a.visivel(pcId); } catch (e) { return false; } }).map((k) => ({ k, titulo: APPS_EXTRA[k].titulo || k, icone: APPS_EXTRA[k].icone || '📦' }))); },
    montar(host, pcId, so, aspecto, opc) { return criar(host, pcId, SISTEMAS[so] ? so : 'win', aspecto, opc); },
  };
})();
