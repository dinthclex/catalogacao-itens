/* js/os-simulators/system-printer/script.js — [155ª rodada, 05/10/2026] Firmware (mini sistema) do visor LCD das impressoras (window.PrinterFirmware).
 *
 * Prompt 8_impressora.txt: "mini-OS da impressora no LCD: consumíveis, status ('Pronta', 'Aquecendo', 'Imprimindo...', 'Papel Atolado', 'Offline'),
 * menu de rede e vínculo com o servidor de impressão". Este arquivo é carregado como <script> no app (desenha o LCD numa CanvasTexture do 3D,
 * js/pc/pc-impressora.js) e também pela página web embutida da impressora (index.html desta pasta, aberta pelo painel da impressora).
 * Telas: 'status' (padrão), 'consumiveis', 'rede', 'servidor' — o usuário alterna clicando no visor (Modo Edição) ou pelo painel.
 */
(function (raiz) {
  'use strict';
  const TELAS = ['status', 'consumiveis', 'rede', 'servidor'];
  const PrinterFirmware = {
    TELAS,
    /** info = { status, fase, erro, led, ip, mascara, gateway, conexao, papel, bandeja, toner, consumivel, fila (pendentes), pagina: {n, de, prog}, tela, t, nome, servidor } */
    pintar(c, W, H, info) {
      const k = H / 128, txt = (s, x, y, tam, cor, al) => { c.font = 'bold ' + Math.round(tam * k) + 'px monospace'; c.fillStyle = cor; c.textAlign = al || 'left'; c.fillText(s, x, y); };
      const desligado = !info.fase || info.fase === 'desligado';
      c.fillStyle = desligado ? '#0b0f0b' : info.erro ? '#3a0d0d' : '#0e2a3d'; c.fillRect(0, 0, W, H);
      if (desligado) return;
      const cab = info.erro ? '#ff5b5b' : info.fase === 'imprimindo' || info.fase === 'aquecendo' || info.fase === 'iniciando' ? '#ffb02e' : '#7CFC9A';
      c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(0, 0, W, 22 * k);
      txt((info.nome || 'IMPRESSORA').slice(0, 22), 6 * k, 15 * k, 10, '#cfe8ff');
      txt(new Date().toTimeString().slice(0, 5), W - 6 * k, 15 * k, 10, '#cfe8ff', 'right');
      if (info.fase === 'iniciando') { txt('Iniciando Sistema...', W / 2, 62 * k, 14, '#fff', 'center'); const p = Math.min(1, (info.dt || 0) / 1500); c.fillStyle = '#244'; c.fillRect(W * 0.15, 80 * k, W * 0.7, 8 * k); c.fillStyle = '#7CFC9A'; c.fillRect(W * 0.15, 80 * k, W * 0.7 * p, 8 * k); return; }
      const tela = info.tela || 'status';
      if (tela === 'status' || info.erro) {
        txt(info.status || '', W / 2, 58 * k, info.erro ? 12 : 16, cab, 'center');
        if (info.fase === 'imprimindo' && info.pagina) { txt('Página ' + info.pagina.n + ' de ' + info.pagina.de, W / 2, 80 * k, 11, '#dfe', 'center'); c.fillStyle = '#244'; c.fillRect(W * 0.12, 90 * k, W * 0.76, 7 * k); c.fillStyle = '#ffb02e'; c.fillRect(W * 0.12, 90 * k, W * 0.76 * Math.min(1, info.pagina.prog || 0), 7 * k); }
        else if (info.fase === 'aquecendo') { const p = Math.min(1, (info.dt || 0) / Math.max(1, info.aquecMs || 1)); txt('Fusor ' + Math.round(40 + p * 160) + ' °C', W / 2, 82 * k, 11, '#ffd28a', 'center'); }
        else if (info.erro === 'atolada') txt('Abra a tampa e remova o papel', W / 2, 80 * k, 10, '#ffd0d0', 'center');
        else txt((info.conexao === 'usb' ? 'USB' : 'IP ' + info.ip) + (info.fila ? ' · ' + info.fila + ' na fila' : ''), W / 2, 82 * k, 10, '#bcd', 'center');
        txt('◂ toque para menu ▸', W / 2, 118 * k, 8, '#7a8a9a', 'center');
        return;
      }
      if (tela === 'consumiveis') {
        const barra = (y, rot, v, cor) => { txt(rot, 8 * k, y, 9, '#cde'); c.fillStyle = '#233'; c.fillRect(W * 0.42, y - 9 * k, W * 0.5, 9 * k); c.fillStyle = v < 10 ? '#ff5b5b' : cor; c.fillRect(W * 0.42, y - 9 * k, W * 0.5 * Math.max(0, Math.min(1, v / 100)), 9 * k); };
        barra(46 * k, (info.consumivel || 'Toner').slice(0, 14), info.toner, '#9ad');
        barra(68 * k, 'Papel ' + info.papel + '/' + info.bandeja, info.papel / Math.max(1, info.bandeja) * 100, '#e8e8e8');
        txt('Páginas impressas: ' + (info.contador || 0), 8 * k, 94 * k, 9, '#cde');
      } else if (tela === 'rede') {
        txt('REDE (IP ESTÁTICO)', 8 * k, 40 * k, 9, '#ffd28a');
        txt('IP ' + info.ip, 8 * k, 58 * k, 10, '#fff'); txt('Másc ' + info.mascara, 8 * k, 74 * k, 9, '#cde'); txt('GW ' + info.gateway, 8 * k, 90 * k, 9, '#cde');
        txt(info.conexao === 'usb' ? 'Conectada por USB' : info.link ? 'Link ativo · 100 Mbps' : 'Sem link (cabo?)', 8 * k, 106 * k, 9, info.link || info.conexao === 'usb' ? '#7CFC9A' : '#ff8a8a');
      } else if (tela === 'servidor') {
        txt('SERVIDOR DE IMPRESSÃO', 8 * k, 40 * k, 9, '#ffd28a');
        txt(info.servidor ? 'Fila: ' + info.servidor : 'Sem fila compartilhada', 8 * k, 60 * k, 10, '#fff');
        txt('RAW 9100 · IPP 631 · LPD 515', 8 * k, 80 * k, 9, '#cde');
        txt('Trabalhos pendentes: ' + (info.fila || 0), 8 * k, 98 * k, 9, '#cde');
      }
      txt('◂ ' + tela + ' ▸', W / 2, 118 * k, 8, '#7a8a9a', 'center');
    },
  };

  // ───────────────────────── [156ª] painel de toque ("Acessar a impressora") e página web — montados NA PÁGINA (Shadow DOM) ─────────────────────────
  // Pedido: "Semelhantemente ao pc, na impressora, deve aparecer a mesma sistemática de acessar a impressora." Antes a página web era um <iframe>
  // com outro arquivo, que no file:/// fica isolado do app (tela em branco). Agora tudo é desenhado aqui, lendo o estado real (PrinterEngine).
  const escH = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CSS_TOQUE = `*{box-sizing:border-box} #raiz{position:absolute;left:0;top:0;width:800px;height:420px;transform-origin:0 0;background:#0b1622;color:#e7f0fa;font:18px system-ui,sans-serif;border-radius:14px;overflow:hidden;user-select:none;box-shadow:0 0 0 6px #15171a,0 18px 50px rgba(0,0,0,.6)}
    .cab{display:flex;align-items:center;gap:12px;height:52px;padding:0 16px;background:#13263a;font-size:17px} .cab b{flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis} .led{width:14px;height:14px;border-radius:50%}
    .corpo{display:flex;height:368px} nav{width:170px;background:#0f1d2c;display:flex;flex-direction:column;padding:6px;gap:6px} nav button{height:52px;border:0;border-radius:10px;background:#1a3048;color:inherit;font:inherit;font-size:16px;text-align:left;padding:0 12px;cursor:pointer} nav button.on{background:#2563eb}
    main{flex:1;padding:14px 18px;overflow:auto} .grande{font-size:30px;font-weight:700;margin:6px 0 4px} .mut{color:#9fb3c8;font-size:15px} .ok{color:#7CFC9A} .err{color:#ff7b7b} .warn{color:#ffd28a}
    .bt{min-height:50px;padding:0 18px;border:0;border-radius:10px;background:#1f3b5a;color:inherit;font:inherit;font-size:17px;cursor:pointer;margin:4px 6px 4px 0} .bt.p{background:#2563eb} .bt.r{background:#b91c1c} .bt:disabled{opacity:.4}
    .barra{height:22px;background:#1a2a3a;border-radius:11px;overflow:hidden;margin:4px 0 10px} .barra i{display:block;height:100%}
    .lin{display:flex;align-items:center;gap:10px;margin:4px 0} .campo{flex:1;height:38px;border-radius:8px;border:2px solid #2b4866;background:#0e1b29;color:#fff;font:20px monospace;padding:0 10px;display:flex;align-items:center;cursor:pointer} .campo.sel{border-color:#60a5fa}
    .tecl{display:grid;grid-template-columns:repeat(4,1fr);gap:5px;margin-top:6px} .tecl button{height:36px;border:0;border-radius:8px;background:#22384f;color:#fff;font:20px system-ui;cursor:pointer}
    .job{display:flex;align-items:center;gap:8px;padding:8px 0;border-bottom:1px solid #1d3247;font-size:16px} .job span{flex:1}`;
  function corLed(o) { const PE = raiz.PrinterEngine; return { verde: '#22c55e', laranja: '#ff9800', vermelho: '#ff2a2a', off: '#444' }[PE.led(o)]; }
  /** Painel de toque da impressora (tela grande que "sai" do visor). Devolve { raiz, W, H, ajustar(w,h), destruir() }. */
  PrinterFirmware.montarPainel = function (host, impId) {
    const PE = raiz.PrinterEngine, S = raiz.PCSim, NM = raiz.NetworkManager, PSM = raiz.PrintServerManager;
    const SR = host.shadowRoot || host.attachShadow({ mode: 'open' });
    SR.innerHTML = '<style>' + CSS_TOQUE + '</style><div id="raiz"><div class="cab"><span class="led" id="led"></span><b id="nome"></b><span id="hora"></span></div><div class="corpo"><nav id="nav"></nav><main id="m"></main></div></div>';
    const R = SR.getElementById('raiz'), $ = (s) => SR.querySelector(s);
    let aba = 'inicio', sig = '', campoSel = 'ip', edit = null, vivo = true, msg = '';
    const ABAS = [['inicio', '🏠 Início'], ['fila', '📄 Trabalhos'], ['consumiveis', '🧴 Consumíveis'], ['rede', '🌐 Rede'], ['ferramentas', '🔧 Ferramentas']];
    // [160ª] multifuncionais (cópia/digitalização): aba própria
    const f0 = PE.familia(S.obj(impId) || {}); if (f0.funcoes && f0.funcoes.indexOf('copiar') >= 0) ABAS.splice(1, 0, ['copiar', '📠 Copiar / Digitalizar']);
    let nCop = 1;
    $('#nav').innerHTML = ABAS.map(([k, t]) => `<button data-a="${k}">${t}</button>`).join('');
    $('#nav').querySelectorAll('[data-a]').forEach((b) => { b.onclick = () => { aba = b.getAttribute('data-a'); msg = ''; sig = ''; desenhar(); }; });
    function desenhar() {
      const o = S.obj(impId); if (!o) { $('#m').innerHTML = '<p class="err">Impressora removida do mapa.</p>'; return; }
      const d = PE.dados(o), f = PE.familia(o), r = PE.rt[o.id] || {}, st = PE.status(o), fase = PE.fase(o), net = NM ? NM.estado(S.mapaAtivo(), o) : {};
      $('#led').style.background = corLed(o); $('#nome').textContent = o.nome || f.rotulo; $('#hora').textContent = new Date().toTimeString().slice(0, 5);
      $('#nav').querySelectorAll('[data-a]').forEach((b) => b.classList.toggle('on', b.getAttribute('data-a') === aba));
      const s2 = JSON.stringify([aba, st, fase, d.papel, d.toner, d.fila.map((j) => j.id + j.status + (j.feitas || 0)), d.ip, d.mascara, d.gateway, net.link, edit, campoSel, msg, !!d.atolada]); if (s2 === sig) return; sig = s2;
      let h = '';
      if (fase === 'desligado') h = `<div class="grande">Desligada</div><div class="mut">${PE.energizada(S.mapaAtivo(), o) ? 'Toque para ligar.' : 'Sem energia na tomada.'}</div><button class="bt p" data-x="pw">⏻ Ligar</button>`;
      else if (aba === 'inicio') {
        h = `<div class="grande ${r.erro ? 'err' : fase === 'pronta' ? 'ok' : 'warn'}">${escH(st)}</div><div class="mut">${escH(f.rotulo)}</div>
          <div class="mut" style="margin-top:6px">${d.conexao === 'usb' ? 'Conectada por USB' : 'IP ' + escH(d.ip) + ' · ' + (net.link ? '<span class="ok">rede ativa</span>' : '<span class="err">sem link</span>')} · ${d.fila.filter((j) => ['na fila', 'imprimindo', 'retido'].indexOf(j.status) >= 0).length} na fila</div>`;
        if (d.atolada) h += `<div class="warn" style="margin-top:10px">⚠ Papel atolado: abra a tampa frontal, puxe a folha com cuidado e feche a tampa.</div><button class="bt p" data-x="atol">✔ Já removi o papel</button>`;
        if (r.erro === 'semPapel') h += `<div class="warn" style="margin-top:10px">Coloque papel na bandeja (${escH(f.papel)}).</div><button class="bt p" data-x="papel">✔ Papel colocado</button>`;
        if (r.erro === 'semToner') h += `<div class="warn" style="margin-top:10px">Substitua o ${escH(f.consumivel)}.</div><button class="bt p" data-x="toner">✔ Substituído</button>`;
        h += `<div style="margin-top:12px"><button class="bt" data-x="teste">🧾 Página de configuração</button><button class="bt r" data-x="pw">⏻ Desligar</button></div>`;
      } else if (aba === 'fila') {
        h = '<div class="mut">Trabalhos recebidos (rede, USB ou servidor de impressão):</div>' + (d.fila.slice(-8).reverse().map((j) => { const s3 = r.pag && r.pag.jobId === j.id ? 'imprimindo' : j.status; return `<div class="job"><span>${escH(j.titulo)} <span class="mut">${escH(j.origemNome || '')} · ${j.feitas || 0}/${j.paginas} pág.</span></span><b class="${s3 === 'concluido' ? 'ok' : s3 === 'corrompido' || s3 === 'cancelado' ? 'err' : 'warn'}">${escH(s3)}</b>${['na fila', 'retido'].indexOf(s3) >= 0 ? `<button class="bt" data-c="${j.id}">✖</button>` : ''}</div>`; }).join('') || '<p class="mut">Nenhum trabalho.</p>') + '<button class="bt" data-x="limpar">Limpar concluídos</button>';
      } else if (aba === 'consumiveis') {
        h = `<div>${escH(f.consumivel)} — ${Math.round(d.toner)} %</div><div class="barra"><i style="width:${Math.round(d.toner)}%;background:${d.toner < 10 ? '#ef4444' : '#60a5fa'}"></i></div>
          <div>Papel — ${d.papel}/${f.bandeja} folhas (${escH(f.papel)})</div><div class="barra"><i style="width:${Math.round(d.papel / f.bandeja * 100)}%;background:#22c55e"></i></div><div class="mut">Páginas impressas: ${d.contador}</div>`;
      } else if (aba === 'rede') {
        const v = edit || { ip: d.ip, mascara: d.mascara, gateway: d.gateway };
        h = `<div class="mut">TCP/IP — IP estático ${d.conexao === 'usb' ? '(a impressora está em USB)' : ''}</div>` + [['ip', 'IP'], ['mascara', 'Máscara'], ['gateway', 'Gateway']].map(([k, t]) => `<div class="lin"><span style="width:96px">${t}</span><div class="campo${campoSel === k ? ' sel' : ''}" data-f="${k}">${escH(v[k])}</div></div>`).join('') +
          `<div class="tecl">${['1', '2', '3', '⌫', '4', '5', '6', '.', '7', '8', '9', 'Limpar', '', '0', '', 'Salvar'].map((t) => t ? `<button data-k="${t}">${t}</button>` : '<span></span>').join('')}</div><div class="${/inválido/.test(msg) ? 'err' : 'ok'}">${escH(msg)}</div>`;
      } else if (aba === 'copiar') {
        const ult = d.fila.slice().reverse().find((j) => j.status === 'concluido'), pcs = (S.mapaAtivo().objects || []).filter((x) => S.HOSTS[S.classeDe(x.tipo)]);
        h = `<div class="mut">Original ${f.adf ? 'no alimentador (ADF ' + f.adf + ' folhas)' : 'no vidro do scanner'}: <b>${ult ? escH(ult.titulo) : 'página de teste'}</b></div>
          <div class="lin" style="margin-top:8px"><span>Cópias</span>${[1, 2, 5, 10].map((n) => `<button class="bt ${nCop === n ? 'p' : ''}" data-n="${n}">${n}</button>`).join('')}</div>
          <button class="bt p" data-cp="1">📠 Copiar</button>
          <div class="mut" style="margin-top:14px">Digitalizar para a pasta de um computador (arquivo em C:):</div>
          <div>${pcs.map((pc) => `<button class="bt" data-scan="${pc.id}">🖥️ ${escH(pc.nome || 'Computador')}</button>`).join('') || '<span class="mut">Nenhum computador no mapa.</span>'}</div>`;
      } else if (aba === 'ferramentas') {
        h = `<button class="bt" data-x="teste">🧾 Página de configuração</button><button class="bt" data-x="limpar">🗑 Limpar trabalhos concluídos</button><br><button class="bt" data-x="atol" ${d.atolada ? '' : 'disabled'}>🧻 Remover atolamento</button><button class="bt" data-x="papel">📄 Papel reposto</button><button class="bt" data-x="toner">🧴 ${escH(f.consumivel)} trocado</button>
          <div class="mut" style="margin-top:10px">Servidor de impressão: ${PSM ? (PSM.dados(S.mapaAtivo()).filas.filter((q) => q.impressoras.indexOf(o.id) >= 0).map((q) => '\\\\SERVIDOR\\' + escH(q.nome)).join(', ') || 'fora das filas') : '—'} · RAW 9100 · IPP 631 · LPD 515</div><button class="bt r" data-x="pw">⏻ Desligar</button>`;
      }
      $('#m').innerHTML = h;
      $('#m').querySelectorAll('[data-x]').forEach((b) => { b.onclick = () => { const x = b.getAttribute('data-x'); if (x === 'pw') PE.alternarEnergia(impId); else if (x === 'atol') PE.removerAtolamento(impId); else if (x === 'papel') PE.reporPapel(impId); else if (x === 'toner') PE.trocarToner(impId); else if (x === 'teste') PE.paginaDeTeste(impId); else if (x === 'limpar') PE.limparConcluidos(impId); sig = ''; desenhar(); }; });
      $('#m').querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => { PE.cancelar(impId, b.getAttribute('data-c')); sig = ''; desenhar(); }; });
      $('#m').querySelectorAll('[data-n]').forEach((b) => { b.onclick = () => { nCop = +b.getAttribute('data-n'); sig = ''; desenhar(); }; });
      $('#m').querySelectorAll('[data-cp]').forEach((b) => { b.onclick = () => {
        const ult = d.fila.slice().reverse().find((j) => j.status === 'concluido'), texto = ult ? ult.texto : 'Cópia — página de teste do painel';
        for (let i = 0; i < nCop; i++) PE.enfileirar(impId, { titulo: 'Cópia' + (ult ? ' de ' + ult.titulo : ''), texto, origemNome: 'painel (cópia)' });
        msg = nCop + ' cópia(s) enviada(s).'; sig = ''; desenhar(); }; });
      $('#m').querySelectorAll('[data-scan]').forEach((b) => { b.onclick = () => {
        const ult = d.fila.slice().reverse().find((j) => j.status === 'concluido'), agora = new Date(), nome = 'Digitalizacao_' + String(agora.getHours()).padStart(2, '0') + String(agora.getMinutes()).padStart(2, '0') + String(agora.getSeconds()).padStart(2, '0') + '.txt';
        const r = raiz.PCOS ? raiz.PCOS.salvarArquivo(b.getAttribute('data-scan'), nome, '[Digitalizado em ' + (o.nome || f.rotulo) + ']\n\n' + (ult ? ult.texto : '(página em branco)')) : { ok: false, motivo: 'sem computador' };
        msg = r.ok ? 'Digitalizado: C:\\' + r.nome : 'Falhou: ' + r.motivo; sig = ''; desenhar(); }; });
      if (msg && aba === 'copiar') { const dv = document.createElement('div'); dv.className = /Falhou/.test(msg) ? 'err' : 'ok'; dv.style.marginTop = '10px'; dv.textContent = msg; $('#m').appendChild(dv); }
      $('#m').querySelectorAll('[data-f]').forEach((b) => { b.onclick = () => { campoSel = b.getAttribute('data-f'); if (!edit) edit = { ip: d.ip, mascara: d.mascara, gateway: d.gateway }; sig = ''; desenhar(); }; });
      $('#m').querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => {
        const k = b.getAttribute('data-k'); edit = edit || { ip: d.ip, mascara: d.mascara, gateway: d.gateway }; msg = '';
        if (k === '⌫') edit[campoSel] = edit[campoSel].slice(0, -1); else if (k === 'Limpar') edit[campoSel] = '';
        else if (k === 'Salvar') { if (['ip', 'mascara', 'gateway'].every((c) => NM.ipValido(edit[c]))) { PE.gravar(impId, edit); edit = null; msg = 'Salvo.'; } else msg = 'Endereço inválido.'; }
        else if (edit[campoSel].length < 15) edit[campoSel] += k;
        sig = ''; desenhar(); }; });
    }
    desenhar(); const h = setInterval(() => { if (!vivo) return clearInterval(h); desenhar(); }, 700);
    return { raiz: R, W: 800, H: 420, ajustar(w, hh) { R.style.transform = 'scale(' + (w / 800) + ',' + (hh / 420) + ')'; }, destruir() { vivo = false; clearInterval(h); SR.innerHTML = ''; } };
  };

  /** Página web embutida da impressora (EWS), desenhada na página (antes: iframe). */
  PrinterFirmware.montarEws = function (host, impId) {
    const PE = raiz.PrinterEngine, S = raiz.PCSim, NM = raiz.NetworkManager, PSM = raiz.PrintServerManager;
    const SR = host.shadowRoot || host.attachShadow({ mode: 'open' });
    SR.innerHTML = `<style>*{box-sizing:border-box} #r{font:14px system-ui,sans-serif;color:#1d2330;background:#eef1f5;height:100%;display:flex;flex-direction:column} header{display:flex;align-items:center;gap:12px;padding:10px 16px;background:#24364f;color:#fff} header b{font-size:16px} nav{display:flex;gap:2px;padding:0 12px;background:#dfe5ee} nav button{border:0;background:transparent;padding:9px 14px;font:inherit;cursor:pointer;border-bottom:3px solid transparent} nav button.on{border-bottom-color:#2563eb;font-weight:600} main{padding:14px 16px;overflow:auto;flex:1} .card{background:#fff;border:1px solid #d7dde7;border-radius:8px;padding:10px 12px;margin-bottom:10px} table{border-collapse:collapse;width:100%} td,th{padding:5px 6px;border-bottom:1px solid #e6eaf0;text-align:left} .bar{height:12px;background:#e3e8ef;border-radius:6px;overflow:hidden;width:220px;display:inline-block;vertical-align:middle} .bar i{display:block;height:100%} .btn{padding:5px 11px;border:1px solid #b9c2d0;background:#fff;border-radius:6px;cursor:pointer;font:inherit} .btn.p{background:#2563eb;color:#fff;border-color:#2563eb} input{font:inherit;padding:5px 7px;border:1px solid #b9c2d0;border-radius:6px;width:170px} .ok{color:#15803d} .err{color:#b91c1c} .mut{color:#6b7484;font-size:12.5px}</style>
      <div id="r"><header><b id="nome"></b><span id="ip" style="color:#c9d6ea"></span><span style="flex:1"></span><span id="st"></span></header><nav><button data-t="status" class="on">Status</button><button data-t="rede">Rede</button><button data-t="fila">Trabalhos</button><button data-t="servidor">Servidor</button></nav><main id="m"></main></div>`;
    const $ = (s) => SR.querySelector(s); let aba = 'status', sig = '', vivo = true;
    SR.querySelectorAll('nav button').forEach((b) => { b.onclick = () => { aba = b.getAttribute('data-t'); SR.querySelectorAll('nav button').forEach((x) => x.classList.toggle('on', x === b)); sig = ''; desenhar(); }; });
    function desenhar() {
      const o = S.obj(impId), m = $('#m'); if (!o) { m.innerHTML = '<p class="err">A impressora não responde.</p>'; return; }
      const d = PE.dados(o), f = PE.familia(o), r = PE.rede(o), map = S.mapaAtivo(), net = NM ? NM.estado(map, o) : {};
      $('#nome').textContent = o.nome || f.rotulo; $('#ip').textContent = d.conexao === 'usb' ? 'USB' : 'http://' + d.ip + '/'; $('#st').textContent = PE.status(o);
      const s = JSON.stringify([aba, d, PE.status(o), net.link]); if (s === sig) return; sig = s;
      let h = '';
      if (aba === 'status') h = `<div class="card"><b>${escH(PE.status(o))}</b><div class="mut">${escH(f.rotulo)} · ${f.ppm} ppm · ${escH(f.papel)} · páginas impressas: ${d.contador}</div></div>
        <div class="card"><b>Consumíveis</b><table><tr><td>${escH(f.consumivel)}</td><td><span class="bar"><i style="width:${Math.round(d.toner)}%;background:${d.toner < 10 ? '#dc2626' : '#2563eb'}"></i></span> ${Math.round(d.toner)} %</td></tr><tr><td>Papel (bandeja 1)</td><td><span class="bar"><i style="width:${Math.round(d.papel / f.bandeja * 100)}%;background:#16a34a"></i></span> ${d.papel}/${f.bandeja} folhas</td></tr></table></div>
        <div class="card"><button class="btn p" id="teste">Imprimir página de configuração</button> <button class="btn" id="limpar">Limpar trabalhos concluídos</button></div>`;
      else if (aba === 'rede') h = `<div class="card"><b>TCP/IP (IPv4)</b><table><tr><td>Conexão</td><td>${escH(d.conexao)}</td></tr><tr><td>Link</td><td>${d.conexao === 'usb' ? '—' : net.link ? '<span class="ok">ativo</span>' : '<span class="err">sem link</span>'}</td></tr>
        <tr><td>Endereço IP</td><td><input id="i-ip" value="${escH(d.ip)}"></td></tr><tr><td>Máscara</td><td><input id="i-msk" value="${escH(d.mascara)}"></td></tr><tr><td>Gateway</td><td><input id="i-gw" value="${escH(d.gateway)}"></td></tr><tr><td>Nome do host</td><td>${escH(r.hostname)}</td></tr><tr><td>MAC</td><td>${escH(r.mac)}</td></tr><tr><td>Serviços</td><td>RAW 9100 · IPP 631 · LPD 515</td></tr></table><button class="btn p" id="salvar">Salvar</button> <span id="msg"></span></div>`;
      else if (aba === 'fila') h = '<div class="card"><table><tr><th>Documento</th><th>Origem</th><th>Páginas</th><th>Estado</th><th></th></tr>' + (d.fila.slice().reverse().map((j) => `<tr><td>${escH(j.titulo)}</td><td>${escH(j.origemNome || '')}</td><td>${j.feitas || 0}/${j.paginas}</td><td>${escH(j.status)}</td><td>${['na fila', 'retido'].indexOf(j.status) >= 0 ? `<button class="btn" data-c="${j.id}">Cancelar</button>` : ''}</td></tr>`).join('') || '<tr><td colspan="5" class="mut">Nenhum trabalho.</td></tr>') + '</table></div>';
      else { const fl = PSM ? PSM.dados(map).filas : []; h = '<div class="card"><b>Servidor de impressão</b><table>' + (fl.map((q) => `<tr><td>\\\\SERVIDOR\\${escH(q.nome)}</td><td>${q.impressoras.length} impressora(s)</td><td>${q.impressoras.indexOf(o.id) >= 0 ? '<span class="ok">membro</span>' : ''}</td></tr>`).join('') || '<tr><td class="mut">Nenhuma fila.</td></tr>') + '</table></div>'; }
      m.innerHTML = h;
      const q = (k) => SR.getElementById(k);
      if (q('teste')) q('teste').onclick = () => { PE.paginaDeTeste(impId); sig = ''; };
      if (q('limpar')) q('limpar').onclick = () => { PE.limparConcluidos(impId); sig = ''; desenhar(); };
      if (q('salvar')) q('salvar').onclick = () => { const v = (k) => q(k).value.trim(); if (![v('i-ip'), v('i-msk'), v('i-gw')].every((x) => NM.ipValido(x))) { q('msg').innerHTML = '<span class="err">Endereço inválido.</span>'; return; } PE.gravar(impId, { ip: v('i-ip'), mascara: v('i-msk'), gateway: v('i-gw') }); sig = ''; desenhar(); };
      SR.querySelectorAll('[data-c]').forEach((b) => { b.onclick = () => { PE.cancelar(impId, b.getAttribute('data-c')); sig = ''; desenhar(); }; });
    }
    desenhar(); const h = setInterval(() => { if (!vivo || !host.isConnected) { vivo = false; return clearInterval(h); } desenhar(); }, 1000);
    return { destruir() { vivo = false; clearInterval(h); SR.innerHTML = ''; } };
  };
  raiz.PrinterFirmware = PrinterFirmware;
})(typeof window !== 'undefined' ? window : globalThis);
