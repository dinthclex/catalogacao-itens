/* js/core/rede-pares-375.js — [375ª rodada, lote 14] Um computador conversa com o outro (window.RedePares375).
 *
 * Pedido (verbatim): "Quando for fazer o exemplo das rodadas atuais, faça uma sala com pcs, monitores e impressoras. Gabninetes abertos, peças dele
 * na mesa, um computador podendo se comunicar com o outro. Para isso, coloque tudo que é preciso para que funcione. Se não tiver no catálogo,
 * implemente."
 *
 * O QUE JÁ EXISTIA: cabo RJ45, switch, DHCP, ping, impressora de rede e pasta de rede num NAS. O QUE FALTAVA: de computador para computador só o
 * ping funcionava. "net view \\PC-02" respondia que o endereço não era um NAS, não havia pasta compartilhada num PC comum, nem mensagem.
 *
 * O QUE ESTE ARQUIVO FAZ (tudo passa pela rede simulada: tire o cabo, desligue o switch ou o outro PC e para de funcionar, com o motivo na tela):
 *   1. PASTA COMPARTILHADA — cada computador oferece a pasta "Público" do próprio disco como \\NOME\publico (obj.pc.compart375 = { ativo, nome,
 *      acesso: 'rw'|'ro' }). Os outros abrem pela Rede do explorador, por "net use Z: \\PC-02\publico" ou "mount -t cifs". O que um grava, o
 *      outro lê: é o mesmo arquivo, guardado no PC dono. Reaproveita o caminho das pastas de rede de NetServices.js.
 *   2. NOME SEM SERVIDOR DNS — "ping PC-02" acha o vizinho do mesmo segmento pelo nome, como o LLMNR/mDNS dos sistemas de verdade (nslookup
 *      continua perguntando só ao servidor DNS).
 *   3. CONVERSA DA REDE — programa dos três sistemas: lista dos computadores, mensagem para um ou para todos, envio de arquivo (cai em Downloads
 *      do outro) e resposta automática. No PC que recebe aparece um aviso na tela, que se vê também no monitor do "Ver em 3D".
 *   4. TERMINAL — msg, net share, net view e net use com nomes de computador.
 * Guardado com o mapa: map.netServices.conversa375 = [{ id, de, para, texto, arq, em, lidas: [ids] }] (últimas 300).
 */
(function () {
  'use strict';
  const S = () => window.PCSim, NM = () => window.NetworkManager, IT = () => window.InfraTipos;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const PASTA = 'Público', MAX = 300;
  const ouvintes = new Set();   // sessões de sistema abertas: { pc, receber(msg) }

  const mapa = () => (IT() && IT().mapaAtivo()) || null;
  const ehPC = (o) => { const c = o && S() && S().classeDe(o.tipo); return c === 'desktop' || c === 'notebook'; };
  const noMapa = (map, id) => (map.objects || []).find((o) => o.id === id) || null;
  const nome = (map, o) => (NM().estado(map, o).hostname || S().redeDe(o).hostname);
  /** Sistema operacional carregado? (POST, menu de inicialização e PC desligado não respondem na rede) */
  function ligado(map, o) {
    if (!o) return false; const r = S().rt && S().rt[o.id];
    if (r && r.fase) return r.fase === 'desktop';
    return !!(o.pc && o.pc.ligado);
  }
  function compart(o) { return Object.assign({ ativo: true, nome: 'publico', acesso: 'rw' }, (o && o.pc && o.pc.compart375) || {}); }
  function definirCompart(pcId, patch) {
    const o = noMapa(mapa() || {}, pcId); if (!o) return; const c = Object.assign(compart(o), patch);
    c.nome = String(c.nome || 'publico').toLowerCase().normalize('NFD').replace(/[^a-z0-9_-]/g, '').slice(0, 20) || 'publico'; S().gravarPC(pcId, { compart375: c }, { rebuild: false });
  }

  // ─────────────── NAS de um PC só: o formato que NetServices.js espera ───────────────
  function comoNas(o) {
    const c = compart(o), arq = {}, a = (o.pc && o.pc.arquivos) || {};
    Object.keys(a).forEach((k) => { if (k.indexOf(PASTA + '/') === 0) arq[k.slice(PASTA.length + 1)] = a[k]; });
    return { pc375: true, compartilhamentos: c.ativo ? [{ nome: c.nome, acesso: c.acesso }] : [], arquivos: { [c.nome]: arq }, discos: 2, tbPorDisco: 0.5, raid: 'disco do computador' };
  }
  /** Computador pelo nome ou pelo IP. */
  function porHost(map, host) {
    const h = String(host || '').toLowerCase(); if (!h || !map) return null;
    return (map.objects || []).find((o) => ehPC(o) && (String(nome(map, o)).toLowerCase() === h || NM().estado(map, o).ip === h)) || null;
  }
  /** Nome → IP sem servidor DNS: só no mesmo segmento (o vizinho precisa responder). Serve para PCs, impressoras e servidores. */
  function llmnr(map, de, n) {
    const alvo = String(n || '').toLowerCase().replace(/\.local$/, '').replace(/\.$/, ''); if (!alvo || !de) return null;
    const h = NM().hosts(map).find((o) => o.id !== de.id && String(NM().estado(map, o).hostname || '').toLowerCase() === alvo && (!ehPC(o) || ligado(map, o)));
    if (!h) return null; const e = NM().estado(map, h); if (!e.ip) return null;
    return NM().ping(map, de, e.ip).ok ? { ok: true, ip: e.ip, fqdn: e.hostname, servidor: 'vizinhança (LLMNR)' } : null;
  }

  // ─────────────── vizinhos e mensagens ───────────────
  /** Os outros computadores do mapa: { id, nome, ip, rotulo, ok, motivo } — ok = dá para falar com ele agora. */
  function vizinhos(pcId) {
    const map = mapa(), eu = map && noMapa(map, pcId); if (!eu) return [];
    return (map.objects || []).filter((o) => ehPC(o) && o.id !== pcId).map((o) => { const e = NM().estado(map, o), r = alcanca(map, eu, o, e); return { id: o.id, nome: nome(map, o), ip: e.ip || '', rotulo: o.nome || '', ok: r.ok, motivo: r.motivo || '' }; }).sort((a, b) => (b.ok - a.ok) || a.nome.localeCompare(b.nome, 'pt-BR', { numeric: true }));
  }
  function alcanca(map, eu, o, e) {
    if (!ligado(map, o)) return { ok: false, motivo: 'O computador está desligado.' };
    const meu = NM().estado(map, eu); if (!meu.link) return { ok: false, motivo: 'Este computador está sem rede (' + (meu.status || 'cabo desconectado') + ').' };
    if (!e.link || !e.ip) return { ok: false, motivo: 'Ele está sem rede (' + (e.status || 'cabo desconectado') + ').' };
    const r = NM().ping(map, eu, e.ip); return r.ok ? { ok: true } : { ok: false, motivo: r.motivo || 'Sem resposta.' };
  }
  function lista(map) { const d = window.NetServices && NetServices.dados(map); if (!d) return []; if (!Array.isArray(d.conversa375)) d.conversa375 = []; return d.conversa375; }
  const daPar = (m, a, b) => (b === '*' ? m.para === '*' : (m.de === a && m.para === b) || (m.de === b && m.para === a));
  function conversa(pcId, outro) { const map = mapa(); return map ? lista(map).filter((m) => daPar(m, pcId, outro)) : []; }
  const naoLidas = (pcId, outro) => { const map = mapa(); if (!map) return 0; return lista(map).filter((m) => m.de !== pcId && (m.para === pcId || m.para === '*') && (outro == null || (outro === '*' ? m.para === '*' : m.para === pcId && m.de === outro)) && (m.recebeu || []).indexOf(pcId) >= 0 && (m.lidas || []).indexOf(pcId) < 0).length; };
  function marcarLidas(pcId, outro) { const map = mapa(); if (!map) return false; let n = 0; lista(map).forEach((m) => { if (m.de !== pcId && daPar(m, pcId, outro) && (m.lidas || []).indexOf(pcId) < 0) { m.lidas = (m.lidas || []).concat(pcId); n++; } }); if (n) IT().salvar(map); return !!n; }

  /** Envia para um computador (id) ou para todos ('*'). Devolve { ok, motivo, entregues, faltaram }. */
  function enviar(deId, para, texto, arq, auto) {
    const map = mapa(); if (!map) return { ok: false, motivo: 'Abra um mapa: a rede é a do mapa.' };
    texto = String(texto || '').slice(0, 2000); if (!texto.trim() && !arq) return { ok: false, motivo: 'Escreva a mensagem.' };
    const viz = vizinhos(deId), alvos = para === '*' ? viz.filter((v) => v.ok) : viz.filter((v) => v.id === para);
    if (para !== '*' && (!alvos[0] || !alvos[0].ok)) return { ok: false, motivo: alvos[0] ? alvos[0].motivo : 'Computador não encontrado.' };
    if (!alvos.length) return { ok: false, motivo: 'Nenhum computador respondeu na rede.' };
    const m = { id: 'cv_' + Math.random().toString(36).slice(2, 9), de: deId, para, texto, em: Date.now(), recebeu: alvos.map((v) => v.id), lidas: [] };
    if (arq) { m.arq = arq.nome; alvos.forEach((v) => { window.PCOS && PCOS.salvarArquivo(v.id, 'Downloads/' + arq.nome.split('/').pop(), arq.texto); }); }
    if (auto) m.auto = true;
    const l = lista(map); l.push(m); if (l.length > MAX) l.splice(0, l.length - MAX); IT().salvar(map);
    ouvintes.forEach((o) => { try { o.receber(m); } catch (e) { console.warn('[RedePares375]', e); } });
    if (!auto) alvos.forEach((v) => { const o = noMapa(map, v.id), ra = o && o.pc && o.pc.resposta375; if (ra && ra.ativo && ra.texto) setTimeout(() => { if (mapa() === map || (mapa() && mapa().id === map.id)) enviar(v.id, deId, ra.texto, null, true); }, 1200); });
    return { ok: true, entregues: alvos.length, faltaram: para === '*' ? viz.length - alvos.length : 0 };
  }

  // ─────────────── programa "Conversa da rede" ───────────────
  const CSS = `.cv375{display:flex;height:100%;font-size:13px;color:#1f2328;background:#fff}.cv375 .l{width:190px;flex:none;border-right:1px solid #d8dde3;background:#f5f7fa;overflow:auto}
.cv375 .v{display:flex;align-items:center;gap:8px;padding:8px 10px;cursor:pointer;border-left:3px solid transparent}.cv375 .v:hover{background:#e8eef6}.cv375 .v.on{background:#dbe8fb;border-left-color:#2563eb}
.cv375 .v .p{width:9px;height:9px;border-radius:50%;background:#a3adb8;flex:none}.cv375 .v.ok .p{background:#16a34a}.cv375 .v b{display:block;font-weight:600}.cv375 .v small{color:#5b6672;font-size:11px}.cv375 .v .n{margin-left:auto;background:#dc2626;color:#fff;border-radius:9px;padding:0 6px;font-size:11px;font-weight:700}
.cv375 .r{flex:1;display:flex;flex-direction:column;min-width:0}.cv375 .cab{padding:8px 12px;border-bottom:1px solid #d8dde3;display:flex;gap:8px;align-items:center}.cv375 .cab .mut{color:#5b6672;font-size:11.5px}.cv375 .msgs{flex:1;overflow:auto;padding:12px;background:#eef2f7;display:flex;flex-direction:column;gap:6px;user-select:text}
.cv375 .m{max-width:76%;padding:7px 10px;border-radius:10px;background:#fff;align-self:flex-start;box-shadow:0 1px 1px rgba(0,0,0,.08);white-space:pre-wrap;overflow-wrap:anywhere}.cv375 .m.eu{align-self:flex-end;background:#cfe3ff}.cv375 .m small{display:block;color:#5b6672;font-size:10.5px;margin-top:2px}
.cv375 .env{display:flex;gap:6px;padding:8px;border-top:1px solid #d8dde3}.cv375 .env input{flex:1;min-width:0;padding:7px 9px;border:1px solid #b8c1cc;border-radius:6px;font:inherit;color:#111;background:#fff}.cv375 button{padding:6px 11px;border:1px solid #b8c1cc;border-radius:6px;background:#fff;color:#1f2328;cursor:pointer;font:inherit}.cv375 button.pri{background:#2563eb;border-color:#2563eb;color:#fff}.cv375 button:disabled{opacity:.45;cursor:default}
.cv375 .cfg{padding:14px;overflow:auto;display:grid;gap:10px;align-content:start}.cv375 .cfg label{display:flex;gap:8px;align-items:center}.cv375 .cfg input[type=text]{flex:1;padding:5px 8px;border:1px solid #b8c1cc;border-radius:5px;color:#111;background:#fff}.cv375 .cfg h4{margin:4px 0 0}.cv375 .erro{color:#b91c1c;padding:0 12px 6px;font-size:12px;min-height:0}`;
  const hora = (t) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  function janela(c, j, extra, ctx) {
    const PC = ctx.PC, P = ctx.P; let alvo = (extra && extra.com) || '*', vista = 'conversa', erro = '';
    c.style.padding = '0'; c.innerHTML = '<style>' + CSS + '</style><div class="cv375"><div class="l"></div><div class="r"></div></div>';
    const L = c.querySelector('.l'), R = c.querySelector('.r'); let sigL = '', sigM = '';
    const lado = () => {
      const vs = vizinhos(PC), sig = JSON.stringify([alvo, vista, vs.map((v) => [v.id, v.nome, v.ip, v.ok, naoLidas(PC, v.id)]), naoLidas(PC, '*')]); if (sig === sigL) return; sigL = sig;
      const cel = (id, n, sub, ok, tit) => { const q = naoLidas(PC, id); return '<div class="v' + (ok ? ' ok' : '') + (vista === 'conversa' && id === alvo ? ' on' : '') + '" data-v="' + esc(id) + '" title="' + esc(tit) + '"><span class="p"></span><span><b>' + esc(n) + '</b><small>' + esc(sub) + '</small></span>' + (q ? '<span class="n">' + q + '</span>' : '') + '</div>'; };
      const on = vs.filter((v) => v.ok).length;
      L.innerHTML = cel('*', 'Todos', on + (on === 1 ? ' computador na rede' : ' computadores na rede'), on > 0, 'Mensagem para todos os computadores que respondem') + vs.map((v) => cel(v.id, v.nome, v.ok ? v.ip : v.motivo, v.ok, (v.rotulo ? v.rotulo + '\n' : '') + (v.ok ? 'Conectado · ' + v.ip : v.motivo))).join('') + '<div class="v' + (vista === 'cfg' ? ' on' : '') + '" data-v="#cfg" title="Pasta compartilhada e resposta automática deste computador"><span>⚙️</span><span><b>Este computador</b><small>pasta e resposta</small></span></div>';
      L.querySelectorAll('[data-v]').forEach((d) => { d.onclick = () => { const v = d.dataset.v; erro = ''; if (v === '#cfg') vista = 'cfg'; else { vista = 'conversa'; alvo = v; } sigL = sigM = ''; lado(); direita(true); }; });
    };
    const direita = (novo) => {
      if (vista === 'cfg') { if (novo) cfgTela(); return; }
      const v = alvo === '*' ? { nome: 'Todos', ok: true, ip: 'uma mensagem para cada computador que responde' } : vizinhos(PC).find((x) => x.id === alvo); if (!v) { alvo = '*'; return direita(true); }
      if (novo || !R.querySelector('.msgs')) {
        R.innerHTML = '<div class="cab"><b></b><span class="mut"></span></div><div class="msgs"></div><div class="erro"></div><div class="env"><button data-a="arq" title="Enviar um arquivo deste computador (cai em Downloads do outro)">📎</button><input type="text" placeholder="Mensagem" maxlength="2000"><button class="pri" data-a="ok" title="Enviar (Enter)">Enviar</button></div>'; sigM = '';
        const i = R.querySelector('.env input'), manda = (arq) => { const r = enviar(PC, alvo, arq ? '' : i.value, arq); erro = r.ok ? (r.faltaram ? r.faltaram + (r.faltaram === 1 ? ' computador não recebeu (desligado ou sem rede).' : ' computadores não receberam (desligados ou sem rede).') : '') : r.motivo; if (r.ok && !arq) i.value = ''; sigM = ''; direita(); i.focus(); };
        R.querySelector('[data-a=ok]').onclick = () => manda(); i.onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); manda(); } };
        R.querySelector('[data-a=arq]').onclick = () => escolherArquivo(ctx, (a) => manda(a)); setTimeout(() => i.focus(), 60);
      }
      const map = mapa(), ms = conversa(PC, alvo), sig = ms.length + '|' + (ms.length ? ms[ms.length - 1].id : '') + '|' + v.ok + v.nome + v.ip + v.motivo + erro + ms.reduce((a, m) => a + (m.lidas || []).length, 0); if (sig === sigM) return; sigM = sig;
      R.querySelector('.cab b').textContent = v.nome; R.querySelector('.cab .mut').textContent = v.ok ? v.ip : v.motivo; R.querySelector('.erro').textContent = erro;
      const M = R.querySelector('.msgs'); M.innerHTML = ms.length ? ms.map((m) => { const eu = m.de === PC, o = noMapa(map, m.de); return '<div class="m' + (eu ? ' eu' : '') + '">' + (m.arq ? '📎 <b>' + esc(m.arq.split('/').pop()) + '</b>' + (eu ? '' : ' (em Downloads)') + (m.texto ? '\n' : '') : '') + esc(m.texto) + '<small>' + (alvo === '*' && !eu ? esc(o ? nome(map, o) : 'computador retirado') + ' · ' : '') + hora(m.em) + (m.auto ? ' · resposta automática' : '') + (eu ? ((m.lidas || []).length ? ' · lida' : ' · entregue') : '') + '</small></div>'; }).join('') : '<div style="color:#5b6672;text-align:center;margin:auto">Nenhuma mensagem aqui ainda.</div>';
      M.scrollTop = M.scrollHeight; if (visivel()) marcarLidas(PC, alvo);
    };
    const visivel = () => !j.el.classList.contains('min');
    const cfgTela = () => {
      const o = noMapa(mapa() || {}, PC) || {}, k = compart(o), ra = (o.pc && o.pc.resposta375) || {}, h = (P.rede(PC) || {}).hostname || 'PC';
      R.innerHTML = '<div class="cfg"><h4>Pasta compartilhada</h4><label><input type="checkbox" data-c="ativo"' + (k.ativo ? ' checked' : '') + '> Mostrar a pasta ' + PASTA + ' deste computador para os outros</label><label>Nome na rede <input type="text" data-c="nome" value="' + esc(k.nome) + '"></label><label><input type="checkbox" data-c="rw"' + (k.acesso === 'rw' ? ' checked' : '') + '> Os outros podem gravar nela</label><div style="color:#5b6672">Endereço: <b data-end></b></div><div><button data-a="abrir">Abrir a pasta ' + PASTA + '</button></div>'
        + '<h4>Resposta automática</h4><label><input type="checkbox" data-r="ativo"' + (ra.ativo ? ' checked' : '') + '> Responder sozinho a cada mensagem recebida</label><label>Texto <input type="text" data-r="texto" maxlength="200" value="' + esc(ra.texto || 'Recebi. Respondo daqui a pouco.') + '"></label></div>';
      const q = (s) => R.querySelector(s), end = () => { const z = compart(noMapa(mapa() || {}, PC)); q('[data-end]').textContent = z.ativo ? '\\\\' + h + '\\' + z.nome : 'pasta fechada para a rede'; q('[data-c=nome]').disabled = q('[data-c=rw]').disabled = !z.ativo; };
      q('[data-c=ativo]').onchange = (e) => { definirCompart(PC, { ativo: e.target.checked }); end(); }; q('[data-c=rw]').onchange = (e) => { definirCompart(PC, { acesso: e.target.checked ? 'rw' : 'ro' }); }; q('[data-c=nome]').onchange = (e) => { definirCompart(PC, { nome: e.target.value }); e.target.value = compart(noMapa(mapa(), PC)).nome; end(); };
      const gr = () => { q('[data-r=texto]').disabled = !q('[data-r=ativo]').checked; S().gravarPC(PC, { resposta375: { ativo: q('[data-r=ativo]').checked, texto: q('[data-r=texto]').value } }, { rebuild: false }); };
      q('[data-r=ativo]').onchange = gr; q('[data-r=texto]').onchange = gr; q('[data-r=texto]').disabled = !ra.ativo;
      q('[data-a=abrir]').onclick = () => { garantirPasta(PC); ctx.abrirApp('computador', { unidade: PC, pasta: PASTA }); }; end();
    };
    lado(); direita(true);
    const t = setInterval(() => { if (!j.el.isConnected) { clearInterval(t); return; } if (j.el.classList.contains('min')) return; lado(); direita(); }, 900);
    const ou = { pc: PC, receber() { setTimeout(() => { if (j.el.isConnected) { lado(); direita(); } }, 0); } }; ouvintes.add(ou);
    const f0 = j.fim; j.fim = () => { clearInterval(t); ouvintes.delete(ou); if (f0) f0(); };
    j.conversa375 = (id) => { alvo = id; vista = 'conversa'; sigL = sigM = ''; lado(); direita(true); }; j.vendo375 = () => (vista === 'conversa' && visivel() ? alvo : null);
  }
  function garantirPasta(pcId) { const l = PCOS.arquivos(pcId); if (!l.some((a) => a.nome.indexOf(PASTA + '/') === 0)) PCOS.novaPasta(pcId, PASTA); }
  function escolherArquivo(ctx, feito) {
    const l = ctx.P.arquivos(ctx.PC).filter((a) => !/(^|\/)\.pasta$/.test(a.nome));
    ctx.abrirJanela({ titulo: 'Escolher arquivo para enviar', icone: '📎', w: 420, h: 320, render(c, j) {
      c.innerHTML = l.length ? '<div class="mut" style="margin-bottom:6px">Arquivos deste computador</div>' + l.map((a, i) => '<div class="lin" data-i="' + i + '" style="cursor:pointer;padding:5px 6px">📄 ' + ctx.esc(a.nome) + ' <span class="mut">' + a.tam + ' B</span></div>').join('') : '<p class="mut">Este computador não tem arquivos. Crie um no Bloco de notas ou em Documentos.</p>';
      c.querySelectorAll('[data-i]').forEach((d) => { d.onclick = () => { const a = l[+d.dataset.i]; ctx.fecharJanela(j); feito({ nome: a.nome, texto: a.texto }); }; });
    } });
  }

  // ─────────────── aviso na área de trabalho de quem recebe ───────────────
  /** Uma por sistema aberto (chamada por os-comum.js). A: { P, PC, raiz, $, APPS, abrirJanela, janelas() } */
  function sessao(A) {
    let cx = null, t = 0, t1 = 0;
    const ou = { pc: A.PC, receber(m) {
      if (m.de === A.PC || (m.recebeu || []).indexOf(A.PC) < 0) return; const map = mapa(), o = map && noMapa(map, m.de), quem = o ? nome(map, o) : 'Computador', com = m.para === '*' ? '*' : m.de;
      const ab = A.janelas().find((x) => x.k === 'conversa375'); if (ab && ab.vendo375 && ab.vendo375() === com) return;
      try { A.P.som(A.PC, 'aviso'); } catch (e) { /* sem caixas de som */ }
      mostrar(quem + (m.para === '*' ? ' (para todos)' : ''), m.arq ? '📎 ' + m.arq.split('/').pop() + ' (em Downloads)' : m.texto, com);
    } };
    const mostrar = (titulo, texto, com) => {
      if (cx) cx.remove(); cx = document.createElement('div'); cx.className = 'aviso-conversa375';
      cx.style.cssText = 'position:absolute;right:14px;bottom:58px;width:310px;z-index:99990;background:#1f2937;color:#fff;border-radius:10px;padding:12px 14px;box-shadow:0 8px 24px rgba(0,0,0,.45);font:14px system-ui,sans-serif;cursor:pointer';
      cx.innerHTML = '<div style="display:flex;gap:8px;align-items:center;font-weight:700">💬 <span></span><button title="Fechar aviso" style="margin-left:auto;background:none;border:0;color:#cbd5e1;font-size:16px;cursor:pointer">✕</button></div><div style="margin-top:5px;overflow-wrap:anywhere;max-height:76px;overflow:hidden"></div>';
      cx.querySelector('span').textContent = titulo; cx.lastChild.textContent = texto;
      const some = () => { clearTimeout(t); if (cx) cx.remove(); cx = null; };
      cx.querySelector('button').onclick = (e) => { e.stopPropagation(); some(); }; cx.onclick = () => { some(); const j = A.janelas().find((x) => x.k === 'conversa375'); if (j && j.conversa375) { j.el.classList.remove('min'); j.conversa375(com); A.focar && A.focar(j); } else A.abrirJanela(A.APPS.conversa375, { com }); };
      (A.$('#desk') || A.raiz).appendChild(cx); clearTimeout(t); t = setTimeout(some, 12000);
    };
    /* mensagens que chegaram com a tela deste PC fechada */
    t1 = setTimeout(() => { const map = mapa(); if (!map || !A.raiz.isConnected) return; const l = lista(map).filter((m) => m.de !== A.PC && (m.recebeu || []).indexOf(A.PC) >= 0 && (m.lidas || []).indexOf(A.PC) < 0); if (!l.length) return; const m = l[l.length - 1], o = noMapa(map, m.de); mostrar(l.length === 1 ? (o ? nome(map, o) : 'Computador') : l.length + ' mensagens não lidas', m.arq ? '📎 ' + m.arq.split('/').pop() : m.texto, m.para === '*' ? '*' : m.de); }, 2500);
    ouvintes.add(ou); return { destruir() { ouvintes.delete(ou); clearTimeout(t); clearTimeout(t1); } };
  }

  // ─────────────── terminal ───────────────
  /** Comandos deste arquivo; null = deixa com os outros. */
  function terminal(map, o, cmd, args, win, ln) {
    if (cmd === 'msg') {
      /* msg PC-02 texto · msg * texto · msg * /server:PC-02 texto (a forma do sistema de verdade) */
      const sv = args.find((a) => /^\/server:/i.test(a)), resto = args.filter((a) => a !== sv), alvo = sv ? sv.slice(8) : resto[0], txt = resto.slice(1).join(' ').replace(/^"|"$/g, '');
      if (!alvo || !txt) return { linhas: ['Uso: msg PC-02 texto da mensagem', '     msg * texto (todos os computadores da rede)'] };
      const d = alvo === '*' ? null : porHost(map, alvo); if (alvo !== '*' && !d) return { linhas: ['Erro 1722: o computador "' + alvo + '" não foi encontrado na rede.'] };
      const r = enviar(o.id, d ? d.id : '*', txt); return { linhas: [r.ok ? 'Mensagem entregue a ' + r.entregues + (r.entregues === 1 ? ' computador.' : ' computadores.') : 'Erro 1722: ' + r.motivo], atraso: 120 };
    }
    if (win && cmd === 'net' && (args[0] || '').toLowerCase() === 'share') {
      const k = compart(o), a1 = args[1] || '';
      if (!a1) return { linhas: ['', 'Nome comp.   Recurso                        Comentário', '-------------------------------------------------------------'].concat(k.ativo ? [k.nome.padEnd(12) + ' C:\\Users\\' + PASTA + '                 ' + (k.acesso === 'ro' ? 'somente leitura' : 'leitura e gravação')] : [], ['O comando foi concluído com êxito.']) };
      if (/^\/del(ete)?$/i.test(args[2] || '')) { if (!k.ativo || a1.toLowerCase() !== k.nome) return { linhas: ['O recurso compartilhado não existe.'] }; definirCompart(o.id, { ativo: false }); return { linhas: [k.nome + ' foi excluído com êxito.'] }; }
      const m = a1.match(/^([^=]+)(=.*)?$/); definirCompart(o.id, { ativo: true, nome: m[1], acesso: /,read\b|,leitura\b/i.test(ln) ? 'ro' : 'rw' }); return { linhas: [compart(noMapa(map, o.id)).nome + ' foi compartilhado com êxito.'] };
    }
    if (win && cmd === 'net' && (args[0] || '').toLowerCase() === 'view' && !args[1]) {
      const v = vizinhos(o.id).filter((x) => x.ok); return { linhas: v.length ? ['Nome do servidor            Comentário', '-------------------------------------------------------------'].concat(v.map((x) => ('\\\\' + x.nome).padEnd(28) + x.rotulo), ['O comando foi concluído com êxito.']) : ['Não há entradas na lista.'], atraso: 60 };
    }
    return null;
  }

  /** Abre \\nome\pasta no explorador: usa a unidade que já aponta para lá ou mapeia na primeira letra livre (Z:, Y:, …). */
  function abrirPasta(X, host, pasta) {
    const map = mapa(), NS = window.NetServices, win = X.so === 'win'; if (!map || !NS) return;
    const r = NS.caminho(map, noMapa(map, X.PC), '\\\\' + host + '\\' + pasta); if (!r.ok) { X.ctx.aviso(r.motivo); return; }
    let u = (NS.dados(map).mapeamentos[X.PC] || []).find((m) => m.nasId === r.nas.id && m.share === r.share);
    if (!u) { const us = X.P.unidades(X.PC).map((q) => String(q.letra).toUpperCase()), letra = win ? 'ZYXWVUTSRQP'.split('').map((l) => l + ':').find((l) => us.indexOf(l) < 0) : '/mnt/' + host.toLowerCase() + '-' + pasta; const q = NS.mapear(map, X.PC, letra, '\\\\' + host + '\\' + pasta); if (!q.ok) { X.ctx.aviso(q.motivo); return; } u = { letra }; X.ctx.aviso('Pasta de rede ligada em ' + letra); }
    const un = 'nas:' + X.PC + ':' + r.nas.id + ':' + r.share; if (X.ir) X.ir(un, ''); else X.ctx.abrirApp('computador', { unidade: un, pasta: '' });
  }

  window.RedePares375 = { PASTA, compart, definirCompart, comoNas, porHost, llmnr, ehPC, ligado: (m, o) => ligado(m, o), nomeDe: nome, vizinhos, enviar, conversa, naoLidas, marcarLidas, terminal, sessao, abrirPasta, garantirPasta };
  const registrar = () => { if (registrar._ok || !window.OSComum || !OSComum.registrarApp) return !!registrar._ok; registrar._ok = true; OSComum.registrarApp('conversa375', { titulo: 'Conversa da rede', icone: '💬', w: 660, h: 440, render: janela }); return true; };
  if (!registrar()) document.addEventListener('DOMContentLoaded', registrar);
})();
