/* =====================================================================================================================
 * js/pc/tela-pc-350.js — [350ª rodada] TELA "PC": UM COMPUTADOR SIMULADO SEM GABINETE NO MAPA (window.TelaPC350)
 *
 * Pedido literal: "No app 'catalogacao-itens', agora, deve ter uma nova tela, 'PC'. Usará recursos da sistemática de PCs simulados do app,
 * mas sem precisar usar um objeto gabinete, com monitor, teclado e mouse. Deve haver um botão de acesso no mapa 2D na janela 'Ferramentas' e
 * um botão espelho no 'Ver em 3D', no botão lateral direito, no botão vertical 'Ferramentas'. No modo de visualização 'Workspace' (acessível
 * pelo botão alternador no cabeçalho do app à direita), deve ser mais uma das 'Telas'. Uma vez iniciado, fica ativo até a página ser
 * recarregada. Nessa tela, dá para acessar os apps todos do sistema simulado de PCs e interagir com os demais PCs do cenário, deve ter IP
 * próprio e ser funcional."
 *
 * O que faz:
 *  • Um PC VIRTUAL (id 'pc_tela350', configuração do "PC de escritório": SSD, 8+8 GB, rede da placa-mãe) que não está em map.objects:
 *    o PCSim/PCOS o encontram (obj, paraTodos, periféricos: teclado, mouse e som "embutidos"), ele já nasce na área de trabalho e o sistema
 *    (Vitral, Raiz ou Pomar OS, com TODOS os programas — Documento, Planilha, Desenho, Anotador, Navegador, Terminal, Arquivos, Loja…) é
 *    montado na tela, do tamanho da área. Sair da tela não desliga: a sessão fica "estacionada" e volta igual; só some ao recarregar a página.
 *  • REDE: ligado na rede local do mapa (ponto de rede virtual com uplink): DHCP do mapa dá um IP próprio (ou IP fixo nas configurações de
 *    rede do sistema); ping/terminal/compartilhamentos falam com os PCs do cenário que estão ligados e na rede, e eles o enxergam
 *    (NetworkManager: hosts, estado, ping).
 *  • ACESSO: botão 💻 PC na janela Ferramentas do 2D, espelho na bandeja Ferramentas do Ver em 3D, tela 'pc350' do app (App.navigate) e tipo
 *    de divisão "💻 PC" no Workspace (e na divisão "Telas", ao escolher a tela PC).
 *  • Barra da tela: nome/IP/estado da rede, sistema (troca e reinicia), ⟳ Reiniciar, ⏻ Desligar/Ligar, ⛶ Tela cheia, ⏏ Voltar.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.TelaPC350) return;
  const VID = 'pc_tela350';
  const SOZ = window.PC_SOZINHO377 || null, REDE = SOZ ? 'rede simulada' : 'rede do mapa';   /* [377ª] página do PC exportado (js/pc/pc-sozinho-377.js) */
  const S = () => window.PCSim;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const st = { vpc: null, host: null, inst: null, so: 'win', fase: 'desligado', tela: null, ro: null, tBarra: 0, patch: false, tBoot: 0 };

  // ─────────────────────────── o PC virtual dentro do PCSim / PCOS / rede ───────────────────────────
  function criarVPC() {
    if (st.vpc) return st.vpc;
    st.vpc = { id: VID, tipo: 'pc_escritorio', nome: 'PC (tela)', virtual350: true, x: 0, y: 0, piso: 0,
      pc: { ligado: true, soPadrao: 'win', rede: { modo: 'dhcp', hostname: 'PC-TELA' }, softwares: [], arquivos: { 'Documentos/Leia-me.txt': (SOZ ? 'Este é um PC simulado, em uma página só dele.\r\nEle tem uma rede própria: abra' : 'Este é o PC da tela "PC" do app.\r\nEle está na rede do mapa: abra') + ' o Terminal e use ipconfig / ping.\r\nOs arquivos daqui ficam salvos neste navegador.' } } };
    /* [351ª] limitação da 350ª "Tela PC: os arquivos somem ao recarregar": o PC da tela (arquivos, rede, programas, sistema) fica salvo
       neste navegador e volta igual ao abrir de novo */
    const sv = lerSalvo(); if (sv && sv.pc) { Object.assign(st.vpc.pc, sv.pc, { ligado: true }); st.so = sv.so || st.vpc.pc.soPadrao || st.so; st.vpc.pc.soPadrao = st.so; }
    return st.vpc;
  }
  const CHAVE_SALVO = 'catalogo.telapc351';
  function lerSalvo() { try { const t = localStorage.getItem(CHAVE_SALVO); return t ? JSON.parse(t) : (SOZ && SOZ.estado) || null; } catch (e) { return (SOZ && SOZ.estado) || null; } }
  let _ultSalvo = '', _avisouCheio = false;
  function salvarAgora() {
    if (!st.vpc) return false; let j = ''; try { j = JSON.stringify({ v: 1, so: st.so, pc: st.vpc.pc }); } catch (e) { return false; }
    if (j === _ultSalvo) return true;
    if (j.length > 4500000) { if (!_avisouCheio && window.Utils && Utils.toast) { _avisouCheio = true; Utils.toast('💻 PC da tela: arquivos grandes demais para salvar no navegador (máx. ~4,5 MB) — apague alguns.', { type: 'error' }); } return false; }
    try { localStorage.setItem(CHAVE_SALVO, j); _ultSalvo = j; return true; } catch (e) { return false; }
  }
  setInterval(() => { try { salvarAgora(); } catch (e) { /* ignora */ } }, 2500);
  window.addEventListener('beforeunload', () => { try { salvarAgora(); } catch (e) { /* ignora */ } });
  /* [351ª] limitação da 350ª "a rede é um ponto virtual": dá para escolher um SWITCH do mapa (o PC da tela fica "ligado" numa porta dele):
     com saída (uplink) direta ou por outro equipamento da rede, recebe IP; sem saída, fica sem rede como um PC de verdade */
  function viaSwitch(NM, map, swId) {
    const sw = (map.objects || []).find((x) => x.id === swId); if (!sw) return null;
    const ehEq = (o) => !!(o && window.RedeEquip && RedeEquip.ehEquipRede(o.tipo)), temUp = (o) => ehEq(o) && !(o.rede && o.rede.uplink === false);
    if (temUp(sw)) return { sw, uplink: true };
    let up = false; try { const porId = new Map((map.objects || []).map((x) => [x.id, x])); NM._bfs(NM.grafo(map), sw.id + '#').forEach((inf, no) => { if (!up && /#$/.test(no) && temUp(porId.get(no.slice(0, -1)))) up = true; }); } catch (e) { up = false; }
    return { sw, uplink: up };
  }
  function switchesDoMapa() { const map = S() && S().mapaAtivo(); return map && window.RedeEquip ? (map.objects || []).filter((o) => RedeEquip.ehEquipRede(o.tipo) && /switch|roteador|hub/i.test(o.tipo + ' ' + (o.nome || ''))) : []; }
  const ehV = (o) => !!(o && (o === st.vpc || o.id === VID));
  function instalarPatches() {
    if (st.patch || !S()) return !!st.patch; st.patch = true; const P = S();
    const obj0 = P.obj; P.obj = function (id) { if (id === VID && st.vpc) return st.vpc; return obj0.apply(this, arguments); };
    const pt0 = P.paraTodos; P.paraTodos = function (id, fn) { if (id === VID && st.vpc) { fn(st.vpc, P.mapaAtivo()); return; } return pt0.apply(this, arguments); };
    const pf0 = P.perifericosDe; P.perifericosDe = function (map, pc) { if (ehV(pc)) { const r = { teclado: true, mouse: true, som: true, pendrives: [], impressorasUsb: [], embutidos: true }; return window.BiosPC377 ? BiosPC377.filtraPer(pc, r) : r; } return pf0.apply(this, arguments); };
    if (P.reconstruir3D) { const r0 = P.reconstruir3D; P.reconstruir3D = function (id) { if (id === VID) return; return r0.apply(this, arguments); }; }
    if (P.reiniciar) { const r0 = P.reiniciar; P.reiniciar = function (id) { if (id === VID) { reiniciar(); return; } return r0.apply(this, arguments); }; }
    if (P.alternarEnergia) { const a0 = P.alternarEnergia; P.alternarEnergia = function (id) { if (id === VID) { if (st.fase === 'desligado') ligar(); else desligar(); return; } return a0.apply(this, arguments); }; }
    if (P.estadoDe) { const e0 = P.estadoDe; P.estadoDe = function (map, o) { if (ehV(o)) return { fase: st.fase === 'desligado' ? 'desligado' : 'desktop', so: st.so, classe: 'desktop', hasPower: true, ligado: st.fase !== 'desligado', ventoinhas: true, placaEnergizada: true, videoAtivo: true }; return e0.apply(this, arguments); }; }
    const NM = window.NetworkManager; if (NM && !NM._v350) {
      NM._v350 = true;
      const h0 = NM.hosts; NM.hosts = function (map) { const L = h0.apply(this, arguments); return st.vpc && st.fase !== 'desligado' ? L.concat([st.vpc]) : L; };
      const e0 = NM._estadoReal; NM._estadoReal = function (map, o) {
        if (!ehV(o)) return e0.apply(this, arguments);
        const lan = this.lan(map), cfg = S().redeDe(o), ativo = st.fase === 'desktop';
        const swId = st.vpc && st.vpc.pc && st.vpc.pc.switch351;   /* [351ª] ligado num switch do mapa */
        if (swId) {
          const vs = viaSwitch(this, map, swId);
          if (!vs || !vs.uplink) return { link: !!vs, ativo, canalM: 0, mbps: vs ? 1000 : 0, perda: 0, uplink: false, via: vs ? (vs.sw.nome || vs.sw.tipo) : null, wifi: false, interfaces: [{ id: 'eth0', porta: null, nome: 'Ethernet (tela PC)', mbps: 1000 }], hostname: cfg.hostname, mac: cfg.mac, modo: cfg.modo || 'dhcp', dhcpServidor: null, ip: (cfg.modo || 'dhcp') === 'dhcp' ? '' : cfg.ip, mascara: cfg.mascara, gateway: cfg.gateway, dns: cfg.dns, status: vs ? 'Sem saída para a rede: o switch "' + (vs.sw.nome || vs.sw.tipo) + '" não tem uplink' : 'O switch escolhido não existe mais neste mapa' };
        }
        const out = { link: true, ativo, canalM: 0, mbps: 1000, perda: 0, uplink: true, via: swId ? ('switch ' + (((map.objects || []).find((x) => x.id === swId) || {}).nome || swId)) : 'ponto de rede virtual (' + REDE + ')', wifi: false, interfaces: [{ id: 'eth0', porta: null, nome: 'Ethernet virtual (tela PC)', mbps: 1000 }], hostname: cfg.hostname, mac: cfg.mac, modo: cfg.modo || 'dhcp', dhcpServidor: null };
        if ((cfg.modo || 'dhcp') === 'dhcp') Object.assign(out, { ip: this._lease(map, cfg.mac), mascara: lan.mascara, gateway: lan.gateway, dns: lan.dns, dhcpServidor: lan.dhcp, status: 'Conectado via DHCP (' + REDE + ')' });
        else Object.assign(out, { ip: cfg.ip, mascara: cfg.mascara, gateway: cfg.gateway, dns: cfg.dns, status: NM.ipValido(cfg.ip) ? 'Conectado (IP estático)' : 'IP estático inválido' });
        return out;
      };
      { const t0 = NM._estadoReal; NM._estadoReal = function (map, o) { const e = t0.apply(this, arguments); return ehV(o) && window.BiosPC377 ? BiosPC377.semRede(o, e) : e; }; }   /* [377ª] rede desligada na BIOS */
      const p0 = NM.ping; NM.ping = function (map, o, ip) {
        map = map || S().mapaAtivo(); if (!st.vpc || !map) return p0.apply(this, arguments);
        const jit = (b) => [0, 1, 2, 3].map((i) => Math.max(1, Math.round(b + ((i * 37) % 5) * 0.4)));
        if (!ehV(o)) {   /* alguém do cenário pingando o PC da tela */
          const ev = this.estado(map, st.vpc); if (ev.ip !== ip) return p0.apply(this, arguments);
          if (!ev.ativo) return { ok: false, motivo: 'Esgotado o tempo limite do pedido (o PC da tela está desligado).' };
          const eu = this.estado(map, o); if (!eu.link) return { ok: false, motivo: 'Falha geral (cabo de rede desconectado ou rompido).' }; if (!eu.uplink) return { ok: false, motivo: 'Esgotado o tempo limite do pedido (sem saída para a rede do mapa).' };
          if (!this.mesmaRede(eu.ip, ip, eu.mascara) && !(eu.gateway && ev.gateway)) return { ok: false, motivo: 'Host de destino inacessível (outra sub-rede e sem gateway).' };
          return { ok: true, tempos: jit(2), perda: 0, nome: ev.hostname };
        }
        const eu = this.estado(map, o), lan = this.lan(map);
        if (!this.ipValido(ip)) return { ok: false, motivo: 'A solicitação de ping não pôde encontrar o host ' + ip + '.' };
        if (ip === '127.0.0.1' || ip === eu.ip) return { ok: true, tempos: [0, 0, 0, 0], perda: 0, nome: eu.hostname };
        if (!eu.ip || !this.ipValido(eu.ip)) return { ok: false, motivo: 'Sem endereço IP válido.' };
        if (ip === lan.gateway) return { ok: true, tempos: jit(1), perda: 0, nome: 'gateway' };
        if (ip === lan.dhcp) return eu.gateway === lan.gateway ? { ok: true, tempos: jit(14), perda: 0, nome: 'servidor DHCP remoto' } : { ok: false, motivo: 'Host de destino inacessível (gateway não configurado).' };
        const alvo = this._porIp(map, o, ip); if (!alvo) return { ok: false, motivo: 'Esgotado o tempo limite do pedido.' };
        if (!alvo.e.ativo) return { ok: false, motivo: 'Esgotado o tempo limite do pedido (' + (alvo.o.nome || 'destino') + ' está desligado).' };
        if (!alvo.e.link || !alvo.e.uplink) return { ok: false, motivo: 'Esgotado o tempo limite do pedido (o destino não está ligado na rede do mapa: cabo solto, switch sem saída ou desligado).' };
        if (!this.mesmaRede(eu.ip, ip, eu.mascara) && !(eu.gateway && alvo.e.gateway)) return { ok: false, motivo: 'Host de destino inacessível (outra sub-rede e sem gateway).' };
        return { ok: true, tempos: jit(2 + (alvo.e.wifi ? 3 : 0)), perda: alvo.e.perda || 0, nome: alvo.e.hostname };
      };
    }
    return true;
  }

  // ─────────────────────────── o sistema na tela ───────────────────────────
  function parque() { let p = document.getElementById('telapc350-parque'); if (!p) { p = document.createElement('div'); p.id = 'telapc350-parque'; p.style.cssText = 'position:fixed;left:-20000px;top:0;width:1280px;height:720px;overflow:hidden;pointer-events:none;visibility:hidden'; document.body.appendChild(p); } return p; }
  function iniciar() {
    if (!S() || !window.OSComum || !window.PCOS) return false; criarVPC(); instalarPatches();
    if (st.fase === 'desligado' && !st._iniciado) { st._iniciado = true; ligar(true); }
    return true;
  }
  function montarSO() {
    destruirSO(); if (!st.host) { st.host = document.createElement('div'); st.host.className = 'telapc350-host'; }
    st.host.style.cssText = 'position:absolute;inset:0'; (st.tela || parque()).appendChild(st.host);
    S().rt[VID] = { fase: 'desktop', so: st.so, t0: performance.now() }; st.fase = 'desktop';
    try { st.inst = OSComum.montar(st.host, VID, st.so, 16 / 9, { silencioso: true }); ajustar(); } catch (e) { console.warn('[Tela PC] sistema:', e); st.host.textContent = 'Erro ao abrir o sistema: ' + e.message; }
    barra();
  }
  function destruirSO() { if (st.bios) { st.bios.destruir(); st.bios = null; st.part = null; } if (st.inst) { try { st.inst.destruir(); } catch (e) { /* ignora */ } st.inst = null; } if (st.host) st.host.innerHTML = ''; if (st.host && st.host.shadowRoot) { /* o shadow root não sai com innerHTML: recria o host */ const n = document.createElement('div'); n.className = 'telapc350-host'; n.style.cssText = st.host.style.cssText; if (st.host.parentNode) st.host.parentNode.replaceChild(n, st.host); st.host = n; } }
  function ajustar() { if (!st.inst || !st.inst.ajustar) return; const el = st.tela, w = el ? el.clientWidth : 1280, h = el ? el.clientHeight : 720; if (w > 20 && h > 20) try { st.inst.ajustar(w, h); } catch (e) { /* ignora */ } }
  function telaBoot(txt, cor) { destruirSO(); if (!st.host) { st.host = document.createElement('div'); st.host.className = 'telapc350-host'; } st.host.style.cssText = 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;background:' + (cor || '#000') + ';color:#cbd5e1;font:15px Consolas,monospace;text-align:center;padding:20px'; st.host.innerHTML = txt; (st.tela || parque()).appendChild(st.host); }
  function ligar(rapido) {
    clearTimeout(st.tBoot); st.fase = 'boot'; S().rt[VID] = { fase: 'post', so: st.so, t0: performance.now() };
    if (window.BiosPC377 && window.BiosSim377) {   /* [377ª] "acessar a BIOS, ao iniciar um PC": a partida de verdade (DEL ou F2 = BIOS, F11 = menu de partida) */
      telaBoot(''); st.host.style.cssText = 'position:absolute;inset:0;background:#000'; const X = BiosPC377;
      st.part = new BiosSim377.Partida({ curto: !!rapido, padrao: X.PAD, hw: () => X.hwDe(st.vpc), dados: () => X.dadosDe(st.vpc), aoGravar: (d) => { st.vpc.pc.bios = d; salvarAgora(); }, aoReiniciar: () => { S().rt[VID] = { fase: 'post', so: st.so, t0: performance.now() }; }, aoBoot: (d) => { if (!d || d.cls !== 'hd') { if (st.part.fila && st.part.fila.length) { st.part._prox(); return true; } return !d ? false : (st.part.dev = null, st.part.parar('semDisco'), true); } setTimeout(montarSO, 0); return true; } });
      if (st.pedeBios) { st.part.pedir(st.pedeBios); st.pedeBios = null; } st.bios = BiosSim377.montar(st.host, st.part, {}); barra(); return;
    }
    const nome = window.PCSessao && PCSessao.NOME_PADRAO ? PCSessao.NOME_PADRAO[st.so] : st.so;
    telaBoot('<div style="font-size:22px;letter-spacing:.3em;color:#e2e8f0">ÓRBITA</div><div>POST: CPU ok · 16 GB · SSD NVMe 500 GB · rede ok</div><div style="color:#94a3b8">Iniciando ' + esc(nome) + '…</div>');
    barra(); st.tBoot = setTimeout(montarSO, rapido ? 600 : 2200);
  }
  function desligar() {
    clearTimeout(st.tBoot); destruirSO(); st.fase = 'desligado'; S().rt[VID] = { fase: 'desligado', so: st.so, t0: performance.now(), motivo: 'desligado' };
    telaBoot('<div style="color:#64748b">O PC da tela está desligado.</div><button type="button" data-tpc="ligar" style="padding:10px 22px;border-radius:999px;border:1px solid #334155;background:#0f172a;color:#e2e8f0;font:600 15px system-ui;cursor:pointer">⏻ Ligar</button>');
    const b = st.host.querySelector('[data-tpc="ligar"]'); if (b) b.onclick = () => ligar(); barra();
  }
  /** [377ª] liga ou reinicia o PC da tela e abre a BIOS ('menu' = menu de partida) */
  function bios(q) { criarVPC(); instalarPatches(); if (st.fase === 'boot' && st.part && (st.part.estado === 'post' || st.part.estado === 'logo')) { st.part.pedir(q || 'setup'); if (st.bios) st.bios.foco(); return; } if (st.fase === 'boot' && st.part && st.part.ses) return; st.pedeBios = q || 'setup'; if (st.fase === 'desligado') ligar(); else { desligar(); setTimeout(() => ligar(), 300); } }
  function reiniciar() { desligar(); setTimeout(() => ligar(), 400); }

  // ─────────────────────────── a tela (App, Workspace) ───────────────────────────
  const CSS = `.telapc350{position:relative;display:flex;flex-direction:column;width:100%;height:100%;min-height:360px;background:#0b1020;color:#e2e8f0;font:13px "Segoe UI",system-ui,sans-serif}
.telapc350-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:6px 10px;background:#111827;border-bottom:1px solid #1f2937}
.telapc350-bar b{font-size:14px}.telapc350-bar .inf{color:#94a3b8;font-size:12px}.telapc350-bar .esp{flex:1}
.telapc350-bar button,.telapc350-bar select{height:28px;border:1px solid #334155;background:#1f2937;color:#e2e8f0;border-radius:6px;padding:0 10px;font:inherit;cursor:pointer}.telapc350-bar button:hover{background:#273449}
.telapc350-bar .ok{color:#4ade80}.telapc350-bar .er{color:#f87171}
.telapc350-tela{position:relative;flex:1;min-height:0;overflow:hidden;background:#000}
.telapc350:fullscreen .telapc350-bar{display:none}`;
  function css() { if (document.getElementById('telapc350-css')) return; const s = document.createElement('style'); s.id = 'telapc350-css'; s.textContent = CSS; document.head.appendChild(s); }
  function barra() {
    const raiz = st.raiz; if (!raiz || !raiz.isConnected) return; const b = raiz.querySelector('.telapc350-bar .rede'); if (!b) return;
    let txt = 'sem mapa aberto — a rede aparece com um mapa', ok = false;
    try { const map = S().mapaAtivo(); if (map && window.NetworkManager) { const e = NetworkManager.estado(map, st.vpc); txt = e.hostname + ' · IP ' + (e.ip || '—') + ' · ' + e.status; ok = !!(e.ip && st.fase === 'desktop'); } } catch (er) { /* ignora */ }
    b.className = 'inf rede ' + (ok ? 'ok' : st.fase === 'desligado' ? 'er' : ''); b.textContent = (st.fase === 'desligado' ? '⏻ desligado · ' : st.fase === 'boot' ? '⏳ iniciando · ' : '🟢 ') + txt;
    const bl = raiz.querySelector('[data-tpc="energia"]'); if (bl) bl.textContent = st.fase === 'desligado' ? '⏻ Ligar' : '⏻ Desligar';
  }
  /** monta a tela PC dentro de `container` (tela do app ou divisão do Workspace) */
  function montar(container, opc) {
    opc = opc || {}; css(); if (!iniciar()) { container.innerHTML = '<div style="padding:24px">O simulador de PCs não está nesta versão do app.</div>'; return null; }
    if (st.raiz && st.raiz.isConnected) desmontar();   /* uma tela por vez: a nova leva a sessão */
    const raiz = document.createElement('div'); raiz.className = 'telapc350';
    const SOS = window.PCSessao ? PCSessao.BASES.map((b) => [b, PCSessao.NOME_PADRAO[b]]) : [['win', 'Vitral OS'], ['unix', 'Raiz OS'], ['mac', 'Pomar OS']];
    raiz.innerHTML = `<div class="telapc350-bar"><b>💻 PC</b><span class="inf rede"></span><span class="esp"></span>
      <label class="inf"${SOZ ? ' hidden' : ''} title="Onde o PC da tela está ligado: ponto virtual (rede do mapa, sempre com saída) ou numa porta de um switch do mapa (precisa ter saída/uplink)">Rede <select data-tpc="rede351"></select></label>
      <label class="inf" title="Sistema operacional (troca e reinicia)">Sistema <select data-tpc="so">${SOS.map(([k, n]) => `<option value="${k}"${k === st.so ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
      ${window.BiosPC377 ? `<label class="inf" title="Desenho das telas da BIOS deste PC">BIOS <select data-tpc="modbios377">${BiosPC377.opModelos(BiosPC377.modelo(st.vpc))}</select></label><button data-tpc="bios377" title="Reinicia e abre a BIOS. Também dá para apertar DEL (ou F2) enquanto o PC inicia; F11 abre o menu de partida">⚙️ BIOS</button>` : ''}
      <button data-tpc="reiniciar" title="Reiniciar o PC da tela">⟳ Reiniciar</button><button data-tpc="energia" title="Ligar/desligar">⏻ Desligar</button>
      <button data-tpc="cheia" title="Tela cheia (Esc sai)">⛶ Tela cheia</button>${window.ExportarPC377 ? '<button data-tpc="exportar377" title="Gera uma página web com este PC (sistema, programas e BIOS) ou só com o simulador de BIOS">📤 Exportar</button>' : ''}${SOZ ? '<button data-tpc="orig377" title="Apaga o que foi feito nesta página e volta ao PC como veio no arquivo">↺ Como veio</button>' : ''}${opc.voltar !== false ? '<button data-tpc="voltar" title="Voltar à tela anterior (o PC continua ligado)">⏏ Voltar</button>' : ''}</div><div class="telapc350-tela" tabindex="0"></div>`;
    if (opc.barra === false) raiz.querySelector('.telapc350-bar').style.display = 'none';
    { const bo = raiz.querySelector('[data-tpc="orig377"]'); if (bo) bo.onclick = () => { if (confirm('Voltar ao PC como veio no arquivo? O que você fez nesta página será apagado.')) SOZ.original(); }; }   /* [377ª] */
    container.appendChild(raiz); st.raiz = raiz; st.tela = raiz.querySelector('.telapc350-tela');
    ['keydown', 'keyup', 'keypress', 'wheel'].forEach((ev) => st.tela.addEventListener(ev, (e) => e.stopPropagation()));
    if (st.host) st.tela.appendChild(st.host);
    raiz.querySelector('[data-tpc="so"]').onchange = (e) => { st.so = e.target.value; if (st.vpc) st.vpc.pc.soPadrao = st.so; reiniciar(); };
    raiz.querySelector('[data-tpc="reiniciar"]').onclick = () => reiniciar();
    { const bb = raiz.querySelector('[data-tpc="bios377"]'), mb = raiz.querySelector('[data-tpc="modbios377"]'), ex = raiz.querySelector('[data-tpc="exportar377"]'); if (bb) bb.onclick = () => bios(); if (mb) mb.onchange = () => { st.vpc.pc.bios = Object.assign({}, st.vpc.pc.bios, { modelo: mb.value }); salvarAgora(); bios(); }; if (ex) ex.onclick = () => ExportarPC377.abrir(); }   /* [377ª] */
    { const sr = raiz.querySelector('[data-tpc="rede351"]'); const encher = () => { const atual = (st.vpc && st.vpc.pc.switch351) || ''; const L = switchesDoMapa(); sr.innerHTML = '<option value="">ponto virtual (rede do mapa)</option>' + L.map((o) => `<option value="${esc(o.id)}"${o.id === atual ? ' selected' : ''}>switch: ${esc(o.nome || o.tipo)}</option>`).join('') + (atual && !L.some((o) => o.id === atual) ? `<option value="${esc(atual)}" selected>(switch de outro mapa)</option>` : ''); };
      encher(); sr.onfocus = encher; sr.onchange = () => { if (!st.vpc) return; st.vpc.pc.switch351 = sr.value || null; try { NetworkManager._memo = null; } catch (e) { /* ignora */ } salvarAgora(); barra(); }; }
    raiz.querySelector('[data-tpc="energia"]').onclick = () => (st.fase === 'desligado' ? ligar() : desligar());
    raiz.querySelector('[data-tpc="cheia"]').onclick = () => { try { if (document.fullscreenElement) document.exitFullscreen(); else raiz.requestFullscreen(); } catch (e) { /* ignora */ } };
    const bv = raiz.querySelector('[data-tpc="voltar"]'); if (bv) bv.onclick = () => { voltar(); };   /* [361ª] volta à tela de origem (planta 2D incluída) */
    st.ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => ajustar()) : null; if (st.ro) st.ro.observe(st.tela);
    clearInterval(st.tBarra); st.tBarra = setInterval(barra, 1500); barra(); setTimeout(ajustar, 30);
    return { raiz };
  }
  /** sai da tela: o sistema continua vivo, estacionado fora da vista */
  function desmontar() {
    clearInterval(st.tBarra); if (st.ro) { st.ro.disconnect(); st.ro = null; }
    if (st.host) { parque().appendChild(st.host); st.host.style.cssText = st.host.style.cssText.replace(/inset:0/, 'left:0;top:0;width:1280px;height:720px'); if (st.inst && st.inst.ajustar) try { st.inst.ajustar(1280, 720); } catch (e) { /* ignora */ } }
    if (st.raiz) st.raiz.remove(); st.raiz = null; st.tela = null;
  }

  // ─────────────────────────── entradas: tela do app, Workspace, 2D e 3D ───────────────────────────
  /* [361ª, lote I] "Ao clicar em 'Voltar' [...] deve voltar para a tela em que estava antes. Por exemplo, estava na tela do mapa 2D, clicou-se no
     botão 'PC' (na janela 'Ferramentas'), então, ao clicar em 'Voltar', deve-se voltar para o mapa 2D." — causa: o App.back() voltava à VIEW
     'mapa', mas a planta (tela 'planta' do MapView, com o ambiente aberto) não era reaberta: aparecia a lista "Mapa do ambiente". Agora a
     origem (view + tela do mapa + ambiente) é guardada ao abrir o PC e restaurada no Voltar. */
  function origemAtual() { const A = window.App, MV = window.MapView; return { view: A && A.currentView, tela: MV && MV._screen, mapa: MV && MV._map && MV._map.id }; }
  function abrir() { try { if (window.App && App.navigate) { if (App.currentView !== 'pc350') st.origem361 = origemAtual(); App.navigate('pc350'); return true; } } catch (e) { console.warn('[Tela PC]', e); } return false; }
  async function voltar() {
    const o = st.origem361 || null, A = window.App; st.origem361 = null;
    try { if (o && o.view && A._navStack && A._navStack[A._navStack.length - 1] !== o.view) { await A.navigate(o.view, { isBack: true }); } else await A.back(); } catch (e) { try { A.back(); } catch (e2) { /* ignora */ } }
    try { const MV = window.MapView; if (o && o.view === 'mapa' && o.tela && o.tela !== 'lista' && MV && MV._showScreen) { if (o.mapa && window.DB && DB.setCurrentMap) { try { await DB.setCurrentMap(o.mapa); } catch (e) { /* ignora */ } } if (MV._screen !== o.tela) await MV._showScreen(o.tela); } } catch (e) { console.warn('[Tela PC] voltar', e); }
  }
  function registrarTela() {
    const A = window.App; if (!A || !A.views) return false;
    if (!A.views.pc350) { A.views.pc350 = { async mount(c) { montar(c); }, unmount() { desmontar(); } }; if (A.titles) A.titles.pc350 = 'PC'; }
    const B = window.BSPLayout; if (B && B.EDITOR_TYPES && !B.EDITOR_TYPES.pc350) B.EDITOR_TYPES.pc350 = { label: '💻 PC', async mount(c) { return montar(c, { voltar: false }); }, unmount() { desmontar(); } };
    return true;
  }
  function instalarBotoes() {
    const MV = window.MapView;
    if (MV && Array.isArray(MV.PTOOLS) && !MV.PTOOLS.some((t) => t.id === 'telapc350')) {
      MV.PTOOLS.push({ id: 'telapc350', icon: '💻', label: 'PC', title: 'PC: um computador simulado (sem gabinete no mapa) com todos os programas, IP próprio na rede do mapa e acesso aos PCs do cenário; fica ligado até recarregar a página' });
      if (typeof MV._setPTool === 'function' && !MV._telaPcPatch) { MV._telaPcPatch = true; const s0 = MV._setPTool; MV._setPTool = function (tool) { if (tool === 'telapc350') { abrir(); return; } return s0.apply(this, arguments); }; }
    }
    const V = window.View3D;
    if (V && !V._telaPcPatch) {
      V._telaPcPatch = true;
      if (Array.isArray(V._FERRAMENTAS_CABECALHO) && !V._FERRAMENTAS_CABECALHO.includes('v3d-telapc350')) V._FERRAMENTAS_CABECALHO = V._FERRAMENTAS_CABECALHO.concat('v3d-telapc350');
      const mount = V.mount;
      V.mount = async function () {
        const r = await mount.apply(this, arguments);
        try { const c = this._container, bar = this._v3dTopbar || c, ref = (bar && (bar.querySelector('#v3d-escritorio') || bar.querySelector('#v3d-hud') || bar.querySelector('#v3d-subsolo'))) || document.getElementById('v3d-subsolo'); if (ref && !document.getElementById('v3d-telapc350')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn sm v3d-btn-ferr'; b.id = 'v3d-telapc350'; b.title = 'PC: computador simulado da tela PC (todos os programas, IP próprio, fala com os PCs do cenário)'; b.textContent = '💻 PC'; ref.insertAdjacentElement('afterend', b); } } catch (e) { /* ignora */ }
        return r;
      };
      document.addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('#v3d-telapc350'); if (!b) return; e.stopPropagation(); abrir(); }, true);
    }
    return !!(MV && V);
  }
  let n = 0; const iv = setInterval(() => { const a = registrarTela(), b = instalarBotoes(); if ((a && b) || ++n > 80) clearInterval(iv); }, 250);
  document.addEventListener('DOMContentLoaded', () => { registrarTela(); instalarBotoes(); });

  window.TelaPC350 = { VID, montar, desmontar, abrir, iniciar, ligar, desligar, reiniciar, bios, estado: st, get pc() { return st.vpc; }, salvarAgora, lerSalvo, viaSwitch, switchesDoMapa };
})();
