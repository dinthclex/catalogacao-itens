/* js/core/NetServices.js — [163ª rodada, 05/10/2026] Serviços de rede: DNS local, NAS (compartilhamentos SMB) e firewall por zonas (window.NetServices).
 *
 * Pedido (prompt 11, pilar 3): "Servidor DNS: os PCs passam a resolver nomes (ping servidor.empresa.local, nslookup); NAS/Storage com pastas compartilhadas
 * mapeadas como unidades de rede nos PCs simulados (net use / mount); Firewall com regras por área (zona = cômodo) que bloqueiam ping e serviços entre
 * zonas, com um programa para administrar tudo".
 *
 * DNS (dnsmasq/BIND simplificado): zona `empresa.local` (editável) com registros A manuais + registro DINÂMICO de todos os hosts pelo hostname (como o
 *   DHCP do Windows Server atualiza o DNS). Clientes DHCP recebem o IP do DNS local (opção 6 do DHCP); clientes com IP estático usam o DNS configurado —
 *   com o DNS do provedor (10.0.0.1) os nomes .local NÃO resolvem (NXDOMAIN), como na vida real. Precisa do servidor ligado, com energia e alcançável
 *   (e a regra de firewall do serviço "DNS" liberada entre as zonas).
 * NAS (SMB/CIFS): compartilhamentos com permissão (leitura e gravação | somente leitura). "net use Z: \\NAS01\publico" (Windows) ou
 *   "mount -t cifs //nas01/publico /mnt/publico" (Raiz/Pomar) mapeia a pasta, que aparece no "Computador" do PC como unidade de rede. Sem caminho de
 *   rede (cabo, switch, energia, firewall) a unidade fica desconectada — "Erro de sistema 53".
 * FIREWALL (modelo de regras de política, primeira regra que casa vence — Palo Alto/pfSense): zonas = cômodos do mapa (fora de cômodo = "Externa").
 *   O firewall é o roteador entre as zonas: tráfego dentro da mesma zona não passa por ele (mesmo switch/VLAN); entre zonas, avalia as regras na ordem
 *   {origem, destino, serviço: ICMP|DNS|SMB|Impressão|CFTV|Acesso|Qualquer, ação} e cai na política padrão. Firewall desligado/sem energia/sem cabo
 *   = sem roteamento entre zonas. Cada bloqueio vai para o log (últimos 60).
 * [375ª N] "um computador podendo se comunicar com o outro": um computador comum também serve pasta (\\\\PC-02\\publico) e o nome dos vizinhos resolve sem
 *   servidor DNS. A regra de cada PC fica em js/core/rede-pares-375.js; aqui, nasCfg/nasPorHost/acessoNas/salvarArquivo aceitam um PC no lugar do NAS.
 * Integração: NetworkManager.ping (ICMP do terminal) e NetworkManager.alcanca (impressão, CFTV, controle de acesso…) passam pelo firewall; o terminal
 *   ganha ping/tracert por nome, nslookup, net use, net view, mount/umount, smbclient -L, ipconfig /all (DNS) e cat /etc/resolv.conf.
 */
(function () {
  'use strict';
  const IT = () => window.InfraTipos, IR = () => window.InfraRede, NM = () => window.NetworkManager, S = () => window.PCSim, N = () => window.EletricaNucleo;
  const SERVICOS = { '*': 'Qualquer', icmp: 'ICMP (ping)', dns: 'DNS (53/udp)', smb: 'SMB (445/tcp)', impressao: 'Impressão (9100/631)', cftv: 'CFTV (RTSP 554)', acesso: 'Controle de acesso' };
  const TIPOS_NS = { servidor_dns: 'DNS', nas_storage: 'NAS', firewall_utm: 'FW' };

  /* [375ª N] computador que compartilha pasta (js/core/rede-pares-375.js) */
  const RP = () => window.RedePares375, ehPC375 = (o) => !!(o && RP() && RP().ehPC(o));
  const hostDe = (o) => (ehPC375(o) ? NM().estado(IT().mapaAtivo(), o).hostname : IR().rede(o).hostname);

  const NS = {
    SERVICOS,
    _srv: null,
    dados(map) {
      map = map || IT().mapaAtivo(); if (!map) return null; const outro = IT().mapas().find((m) => m !== map && m.id === map.id && m.netServices); if (outro && !map.netServices) map.netServices = outro.netServices;
      const d = map.netServices = map.netServices || {}; d.mapeamentos = d.mapeamentos || {}; IT().mapas().forEach((m) => { if (m.id === map.id) m.netServices = d; }); return d;
    },
    /** Hostnames padrão (DNS01, NAS01, FW01…) para os servidores novos. */
    garantirNomes(map) {
      const cont = {}; (map.objects || []).forEach((o) => { const pre = TIPOS_NS[o.tipo]; if (!pre) return; cont[pre] = (cont[pre] || 0) + 1; if (o.rede && o.rede.hostname) return; const h = pre + String(cont[pre]).padStart(2, '0'); IT().paraTodos(o.id, (x) => { x.rede = Object.assign({}, x.rede || {}, { hostname: h }); }); });
    },
    servidoresDns(map) { return (map.objects || []).filter((o) => o.tipo === 'servidor_dns'); },
    dnsCfg(o) { return Object.assign({ zona: 'empresa.local', registros: [], dinamico: true, ligado: true }, o.dns || {}); },
    ativo(map, o) { if (!o) return false; if ((o.infra && o.infra.ligado === false)) return false; return IR().energizado(map, o).ok; },
    ip(map, o) { return NM().estado(map, o).ip; },
    zonaPrincipal(map) { const s = this.servidoresDns(map)[0]; return s ? this.dnsCfg(s).zona : 'empresa.local'; },

    // ─────────────── DNS ───────────────
    /** Tabela da zona: [{ nome, ip, tipo:'A', origem:'manual'|'dinâmico' }] */
    registros(map, srv) {
      this.garantirNomes(map); const c = this.dnsCfg(srv), out = c.registros.map((r) => ({ nome: String(r.nome).toLowerCase(), ip: r.ip, tipo: 'A', origem: 'manual' }));
      if (c.dinamico) NM().hosts(map).forEach((h) => { const e = NM().estado(map, h); if (!e.hostname || !e.ip || /^169\.254/.test(e.ip)) return; const n = String(e.hostname).toLowerCase(); if (!out.some((r) => r.nome === n)) out.push({ nome: n, ip: e.ip, tipo: 'A', origem: 'dinâmico' }); });
      return out;
    },
    /** Resolve `nome` a partir do host `o`: { ok, ip, fqdn, servidor, motivo }
     *  [375ª N] sem resposta do servidor DNS, pergunta aos vizinhos do segmento (LLMNR); nslookup usa resolverDns, que só fala com o servidor. */
    resolver(map, o, nome) {
      const r = this.resolverDns(map, o, nome); if (r.ok || !RP()) return r;
      return RP().llmnr(map, o, nome) || r;
    },
    resolverDns(map, o, nome) {
      nome = String(nome || '').trim().toLowerCase().replace(/\.$/, ''); if (!nome) return { ok: false, motivo: 'Nome vazio.' };
      if (NM().ipValido(nome)) return { ok: true, ip: nome, fqdn: nome };
      const e = NM().estado(map, o), dnsIp = e.dns; if (!dnsIp) return { ok: false, motivo: 'Nenhum servidor DNS configurado.' };
      if (nome === 'localhost') return { ok: true, ip: '127.0.0.1', fqdn: 'localhost' };
      const srv = this.servidoresDns(map).find((s) => this.ip(map, s) === dnsIp);
      if (!srv) return { ok: false, servidor: dnsIp, motivo: dnsIp === NM().lan(map).dns ? 'O DNS ' + dnsIp + ' (provedor) não conhece nomes internos (.local) — configure o DNS do servidor local.' : 'Servidor DNS ' + dnsIp + ' não encontrado na rede.' };
      if (!this.dnsCfg(srv).ligado || !this.ativo(map, srv)) return { ok: false, servidor: dnsIp, motivo: 'O servidor DNS ' + dnsIp + ' não respondeu (desligado/sem energia).', timeout: true };
      const r = this.comServico('dns', () => NM().ping(map, o, dnsIp)); if (!r.ok) return { ok: false, servidor: dnsIp, motivo: 'Tempo esgotado consultando o DNS ' + dnsIp + ' (' + r.motivo + ')', timeout: true };
      const zona = this.dnsCfg(srv).zona.toLowerCase(), curto = nome.endsWith('.' + zona) ? nome.slice(0, -zona.length - 1) : nome;
      const reg = this.registros(map, srv).find((x) => x.nome === curto || x.nome === nome);
      if (!reg) return { ok: false, servidor: dnsIp, motivo: "*** " + this.ip(map, srv) + " não encontrou " + nome + ": Non-existent domain", nx: true };
      return { ok: true, ip: reg.ip, fqdn: (reg.nome.indexOf('.') >= 0 ? reg.nome : reg.nome + '.' + zona), servidor: dnsIp, srvNome: IR().rede(srv).hostname };
    },

    // ─────────────── firewall ───────────────
    firewalls(map) { return (map.objects || []).filter((o) => o.tipo === 'firewall_utm'); },
    fwCfg(o) { return Object.assign({ ligado: true, padrao: 'permitir', regras: [], log: [] }, o.firewall || {}); },
    comodos(map) { return ((map.eletrica && map.eletrica.comodos) || []).filter((c) => (c.pontos || []).length >= 3); },
    zonaDe(map, o) { const Z = N(); if (!Z || !o) return 'externa'; const c = this.comodos(map).filter((c2) => (window.Mapping && Mapping.noAndarDe ? Mapping.noAndarDe(c2, o) : (c2.piso || 0) === (o.piso || 0)) && new Z.RoomZone(c2).isDeviceInside({ x: o.x, y: o.y })).sort((a, b) => new Z.RoomZone(a).area() - new Z.RoomZone(b).area())[0]; return c ? c.id : 'externa'; },
    nomeZona(map, id) { if (id === '*') return 'Qualquer'; if (id === 'externa') return 'Externa (fora de cômodo)'; const c = this.comodos(map).find((x) => x.id === id); return c ? c.rotulo : id; },
    fwOnline(map, fw) { const c = this.fwCfg(fw); if (!c.ligado) return { ok: false, motivo: 'firewall desligado' }; const en = IR().energizado(map, fw); if (!en.ok) return { ok: false, motivo: 'firewall sem energia' }; if (!NM().estado(map, fw).link) return { ok: false, motivo: 'firewall sem cabo de rede' }; return { ok: true }; },
    /** Avalia o tráfego origem → destino no serviço: { ok, regra, motivo } */
    avaliar(map, origem, destino, servico) {
      const fws = this.firewalls(map); if (!fws.length || !origem || !destino) return { ok: true };
      const zo = this.zonaDe(map, origem), zd = this.zonaDe(map, destino); if (zo === zd) return { ok: true, mesmaZona: true };
      const fw = fws[0], on = this.fwOnline(map, fw); if (!on.ok) return { ok: false, motivo: 'sem rota entre as zonas — ' + on.motivo };
      const c = this.fwCfg(fw); let i = 0;
      for (const r of c.regras) { i++; if (r.ativa === false) continue; if ((r.origem === '*' || r.origem === zo) && (r.destino === '*' || r.destino === zd) && (r.servico === '*' || r.servico === servico)) { const ok = r.acao !== 'bloquear'; if (!ok) this._log(map, fw, { regra: i, zo, zd, servico, de: origem, para: destino }); return { ok, regra: i, motivo: ok ? '' : 'bloqueado pelo firewall (regra ' + i + (r.nome ? ' "' + r.nome + '"' : '') + ')' }; } }
      const ok = c.padrao !== 'bloquear'; if (!ok) this._log(map, fw, { regra: 'padrão', zo, zd, servico, de: origem, para: destino });
      return { ok, regra: 'padrão', motivo: ok ? '' : 'bloqueado pelo firewall (política padrão)' };
    },
    _log(map, fw, ev) {
      const agora = Date.now(), chave = [ev.de.id, ev.para.id, ev.servico].join('|'); this._ultLog = this._ultLog || {}; if (this._ultLog[chave] && agora - this._ultLog[chave] < 5000) return; this._ultLog[chave] = agora;
      const hora = window.TimeManager ? TimeManager.horaTexto() : new Date().toLocaleTimeString('pt-BR');
      const c = this.fwCfg(fw), log = (c.log || []).concat([{ hora, regra: ev.regra, origem: this.nomeZona(map, ev.zo), destino: this.nomeZona(map, ev.zd), servico: ev.servico, de: NM().estado(map, ev.de).hostname || ev.de.nome, para: NM().estado(map, ev.para).hostname || ev.para.nome }]).slice(-60);
      IT().paraTodos(fw.id, (o) => { o.firewall = Object.assign({}, this.fwCfg(o), { log }); });
    },
    comServico(s, fn) { const a = this._srv; this._srv = s; try { return fn(); } finally { this._srv = a; } },
    servicoDe(alvo) {
      const t = alvo && alvo.tipo, cl = S() && S().classeDe(t);
      if (cl === 'impressora') return 'impressao'; if (window.CameraEngine && CameraEngine.ehCamera && CameraEngine.ehCamera(t)) return 'cftv'; if (t === 'monitor_cftv') return 'cftv';
      if (t === 'nas_storage') return 'smb'; if (t === 'servidor_dns') return 'dns'; if (/^(servidor_autenticacao|catraca|leitor_biometrico|fechadura_eletroima|cancela_auto|alarme_central)$/.test(t)) return 'acesso'; return 'icmp';
    },

    // ─────────────── NAS ───────────────
    nasCfg(o) { if (ehPC375(o)) return RP().comoNas(o); const c = Object.assign({ compartilhamentos: [{ nome: 'publico', acesso: 'rw' }, { nome: 'ti', acesso: 'rw' }, { nome: 'manuais', acesso: 'ro' }], arquivos: {}, discos: 4, tbPorDisco: 4, raid: 'RAID 5' }, o.nas || {}); return c; },
    nasPorHost(map, host) {
      host = String(host || '').toLowerCase(); this.garantirNomes(map);
      return (map.objects || []).find((o) => o.tipo === 'nas_storage' && (String(IR().rede(o).hostname).toLowerCase() === host || this.ip(map, o) === host)) || (RP() ? RP().porHost(map, host) : null);
    },
    /** Acesso do PC ao NAS (camada física/rede + firewall SMB): { ok, motivo, codigo } */
    acessoNas(map, pc, nas) {
      if (!nas) return { ok: false, codigo: 53, motivo: 'O caminho da rede não foi encontrado.' };
      if (ehPC375(nas)) { if (!RP().ligado(map, nas)) return { ok: false, codigo: 53, motivo: 'O caminho da rede não foi encontrado (o computador está desligado).' }; } else if (!this.ativo(map, nas)) return { ok: false, codigo: 53, motivo: 'O caminho da rede não foi encontrado (NAS desligado/sem energia).' };
      const r = this.comServico('smb', () => NM().ping(map, pc, this.ip(map, nas))); if (!r.ok) return { ok: false, codigo: 53, motivo: 'O caminho da rede não foi encontrado (' + r.motivo + ')' };
      return { ok: true };
    },
    /** \\host\share → { ok, nas, share, motivo } (resolve o nome pelo DNS) */
    caminho(map, pc, unc) {
      const m = String(unc || '').replace(/\//g, '\\').match(/^\\\\([^\\]+)\\([^\\]+)\\?$/); if (!m) return { ok: false, codigo: 67, motivo: 'O nome da rede não pode ser encontrado.' };
      let host = m[1]; if (!NM().ipValido(host)) { const r = this.resolver(map, pc, host); if (!r.ok) return { ok: false, codigo: 53, motivo: 'O caminho da rede não foi encontrado (o nome "' + host + '" não resolveu: ' + r.motivo + ')' }; host = r.ip; }
      const nas = this.nasPorHost(map, host); if (!nas) return { ok: false, codigo: 53, motivo: 'O caminho da rede não foi encontrado (' + host + ' não tem pasta compartilhada).' };
      const a = this.acessoNas(map, pc, nas); if (!a.ok) return a;
      const sh = this.nasCfg(nas).compartilhamentos.find((s) => s.nome.toLowerCase() === m[2].toLowerCase()); if (!sh) return { ok: false, codigo: 67, motivo: 'O nome da rede não pode ser encontrado (compartilhamento "' + m[2] + '" não existe).' };
      return { ok: true, nas, share: sh.nome, host: hostDe(nas) };
    },
    mapear(map, pcId, letra, unc) {
      const pc = S().obj(pcId, map), r = this.caminho(map, pc, unc); if (!r.ok) return r;
      const d = this.dados(map), l = d.mapeamentos[pcId] = (d.mapeamentos[pcId] || []); if (l.some((x) => x.letra.toLowerCase() === letra.toLowerCase())) return { ok: false, codigo: 85, motivo: 'O nome do dispositivo local já está em uso.' };
      l.push({ letra, nasId: r.nas.id, share: r.share }); IT().salvar(map); return Object.assign({ ok: true }, r);
    },
    desmapear(map, pcId, letra) { const d = this.dados(map), l = d.mapeamentos[pcId] || []; const n = l.length; d.mapeamentos[pcId] = l.filter((x) => x.letra.toLowerCase() !== letra.toLowerCase()); IT().salvar(map); return n !== d.mapeamentos[pcId].length; },
    _unid(uid) { const p = String(uid).split(':'); return p[0] === 'nas' ? { pcId: p[1], nasId: p[2], share: p.slice(3).join(':') } : null; },
    _nasArquivos(map, u) {
      const nas = (map.objects || []).find((o) => o.id === u.nasId), pc = S().obj(u.pcId, map); if (!nas) return { ok: false, motivo: 'O caminho da rede não foi encontrado.' };
      const a = this.acessoNas(map, pc, nas); if (!a.ok) return a; const c = this.nasCfg(nas), sh = c.compartilhamentos.find((s) => s.nome === u.share); if (!sh) return { ok: false, motivo: 'O nome da rede não pode ser encontrado.' };
      return { ok: true, nas, sh, arq: (c.arquivos[u.share] || {}) };
    },

    serialize(map) { return JSON.parse(JSON.stringify(this.dados(map))); },
    deserialize(map, s) { if (s) { Object.assign(this.dados(map), s); IT().salvar(map); } },
  };
  window.NetServices = NS;

  // ─────────────── tipos (DNS, NAS, firewall) ───────────────
  function caixa(eng, obj, baseY, wf, cw, w, h, d, cor, frente) {
    const T = eng.THREE, mk = IT().mat(T, wf, cw), g = IT().grupo(eng, obj, baseY);
    const c = new T.Mesh(new T.BoxGeometry(w, h, d), mk(cor)); c.position.y = h / 2; g.add(c);
    const leds = []; frente(T, mk, g, leds);
    IT().pick(eng, obj, g, w, h, d, baseY + h / 2); if (!eng._nsRT) eng._nsRT = new Map(); eng._nsRT.set(obj.id, { obj, grupo: g, leds }); return g;
  }
  const ledMat = (T, wf, cor) => (wf ? new T.MeshBasicMaterial({ color: 0x888888, wireframe: true }) : new T.MeshLambertMaterial({ color: 0x222222, emissive: cor, emissiveIntensity: 0 }));
  const R = (t, d) => IT().registrar(t, Object.assign({ categoria: 'redes', panelHtml: painelNS, wirePanel: wireNS, clique3D: (ent) => { NSUI.abrir(null, { DNS: 'dns', NAS: 'nas', FW: 'firewall' }[TIPOS_NS[t]]); return true; } }, d));
  R('servidor_dns', { rotulo: 'Servidor DNS/DHCP (zona .local)', perfil: { w: 0.2, d: 0.5, h: 0.45, y0: 0, color: 0x23272d }, icone: '<rect x="7" y="2" width="10" height="20" rx="1"/><path d="M9 6h6M9 9h6"/><circle cx="12" cy="17" r="1.5"/>',
    build: (eng, obj, baseY, wf, cw) => caixa(eng, obj, baseY, wf, cw, 0.2, 0.45, 0.5, 0x23272d, (T, mk, g, leds) => { for (let i = 0; i < 5; i++) { const b = new T.Mesh(new T.BoxGeometry(0.16, 0.012, 0.004), mk(0x30343b)); b.position.set(0, 0.1 + i * 0.03, 0.251); g.add(b); } const l = new T.Mesh(new T.SphereGeometry(0.006, 8, 6), ledMat(T, wf, 0x22c55e)); l.position.set(0.06, 0.41, 0.252); g.add(l); leds.push(l); }) });
  R('nas_storage', { rotulo: 'NAS / Storage 4 baias (SMB)', perfil: { w: 0.17, d: 0.23, h: 0.17, y0: 0, color: 0x1b1d21 }, icone: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8v8M11 8v8M15 8v8"/><circle cx="19" cy="7" r="0.8"/>',
    build: (eng, obj, baseY, wf, cw) => caixa(eng, obj, baseY, wf, cw, 0.17, 0.17, 0.23, 0x1b1d21, (T, mk, g, leds) => { for (let i = 0; i < 4; i++) { const b = new T.Mesh(new T.BoxGeometry(0.03, 0.13, 0.004), mk(0x3a3e45)); b.position.set(-0.054 + i * 0.036, 0.085, 0.116); g.add(b); const l = new T.Mesh(new T.SphereGeometry(0.004, 6, 5), ledMat(T, wf, 0x3aa0ff)); l.position.set(-0.054 + i * 0.036, 0.157, 0.118); g.add(l); leds.push(l); } }) });
  R('firewall_utm', { rotulo: 'Firewall UTM (regras por zona)', perfil: { w: 0.44, d: 0.3, h: 0.044, y0: 0, color: 0xb91c1c }, icone: '<rect x="2" y="9" width="20" height="7" rx="1"/><path d="M5 12.5h2M9 12.5h1M12 12.5h1M15 12.5h1M18 12.5h1"/><path d="M12 3l4 3h-8z"/>',
    build: (eng, obj, baseY, wf, cw) => caixa(eng, obj, baseY, wf, cw, 0.44, 0.044, 0.3, 0xb91c1c, (T, mk, g, leds) => { for (let i = 0; i < 6; i++) { const p = new T.Mesh(new T.BoxGeometry(0.016, 0.013, 0.004), mk(0x111111)); p.position.set(-0.05 + i * 0.024, 0.022, 0.151); g.add(p); } const l = new T.Mesh(new T.SphereGeometry(0.004, 6, 5), ledMat(T, wf, 0x22c55e)); l.position.set(-0.17, 0.022, 0.152); g.add(l); leds.push(l); const l2 = new T.Mesh(new T.SphereGeometry(0.004, 6, 5), ledMat(T, wf, 0xff3030)); l2.position.set(-0.155, 0.022, 0.152); g.add(l2); leds.push(l2); }) });
  const portas = (w) => [{ id: 'rj45', tipo: 'rj45', rotulo: 'Rede RJ45 (1 GbE)', local: [0, 0.03, -w], normal: [0, 0, -1] }, { id: 'ac', tipo: 'ac', rotulo: 'Fonte (IEC C14)', local: [0.04, 0.02, -w], normal: [0, 0, -1] }];
  IR().registrar('servidor_dns', { rotulo: 'Servidor DNS', alimentacao: 'ac', watts: 60, ipBase: 2, portas: portas(0.25) });
  IR().registrar('nas_storage', { rotulo: 'NAS', alimentacao: 'ac', watts: 38, ipBase: 20, portas: portas(0.115) });
  IR().registrar('firewall_utm', { rotulo: 'Firewall', alimentacao: 'ac', watts: 25, ipBase: 250, portas: portas(0.15) });

  function painelNS(obj) {
    const map = IT().mapaAtivo(), esc = InfraUI.esc; let h = '<div class="map-panel-section"><div class="map-panel-section-title">🛡️ Serviços de rede</div>';
    if (map) NS.garantirNomes(map);
    if (obj.tipo === 'servidor_dns') { const c = NS.dnsCfg(obj); h += `<label class="map-panel-field"><span>Zona</span><input id="ns-zona" value="${esc(c.zona)}"></label><label class="map-panel-field"><span>Serviço DNS ligado</span><input type="checkbox" id="ns-lig" ${c.ligado ? 'checked' : ''}></label>`; }
    if (obj.tipo === 'nas_storage') { const c = NS.nasCfg(obj); h += `<div class="map-panel-field" style="font-size:12px"><span>Discos</span><span>${c.discos} × ${c.tbPorDisco} TB · ${c.raid} → ${(c.discos - 1) * c.tbPorDisco} TB úteis</span></div><div class="map-panel-field" style="font-size:12px"><span>Compartilhamentos</span><span>${c.compartilhamentos.map((s) => '\\\\' + esc(IR().rede(obj).hostname) + '\\' + esc(s.nome) + (s.acesso === 'ro' ? ' (leitura)' : '')).join('<br>')}</span></div>`; }
    if (obj.tipo === 'firewall_utm') { const c = NS.fwCfg(obj), on = map ? NS.fwOnline(map, obj) : { ok: true }; h += `<label class="map-panel-field"><span>Ligado</span><input type="checkbox" id="ns-lig" ${c.ligado ? 'checked' : ''}></label><div class="map-panel-field" style="font-size:12px"><span>Estado</span><span>${on.ok ? '🟢 roteando entre zonas' : '🔴 ' + esc(on.motivo)} · ${c.regras.length} regra(s) · padrão: ${c.padrao}</span></div>`; }
    h += `<button type="button" class="btn sm secondary" id="ns-abrir">🛡️ Abrir console de serviços</button></div>`;
    return h + IR().painelHtml(obj);
  }
  function wireNS(panel, obj, ctx) {
    const q = (s) => panel.querySelector(s);
    q('#ns-zona')?.addEventListener('change', (e) => IT().gravar(obj.id, 'dns', { zona: String(e.target.value || 'empresa.local').toLowerCase().replace(/[^a-z0-9.-]/g, '') }, { refazer: false }));
    q('#ns-lig')?.addEventListener('change', (e) => IT().gravar(obj.id, obj.tipo === 'servidor_dns' ? 'dns' : 'firewall', { ligado: e.target.checked }, { refazer: false }));
    q('#ns-abrir')?.addEventListener('click', () => NSUI.abrir(null, obj.tipo === 'servidor_dns' ? 'dns' : obj.tipo === 'nas_storage' ? 'nas' : 'firewall'));
    IR().ligarPainel(panel, obj, ctx);
  }

  // ─────────────── ganchos: NetworkManager, TerminalEngine, PCOS ───────────────
  function ganchos() {
    const nm = NM(); if (nm && !nm._ns) { nm._ns = true;
      const est = nm.estado; nm.estado = function (map, o) {
        const e = est.apply(this, arguments); map = map || S().mapaAtivo() || nm.SEM_MAPA375;
        if (e && e.modo === 'dhcp' && e.uplink && !NS._emDns) { NS._emDns = true; try { const s = NS.servidoresDns(map).find((x) => NS.dnsCfg(x).ligado); if (s) { const ip = IR().rede(s).ip; if (ip) e.dns = ip; } } finally { NS._emDns = false; } }
        return e;
      };
      const ping = nm.ping; nm.ping = function (map, o, ip) {
        const r = ping.apply(this, arguments); if (!r || !r.ok || NS._emFw) return r;
        map = map || S().mapaAtivo() || nm.SEM_MAPA375; if (!NS.firewalls(map).length) return r;
        NS._emFw = true; try {
          const a378 = nm._porIp(map, o, ip), alvo = a378 && nm.hosts(map).indexOf(a378.o) >= 0 ? a378.o : null; if (!alvo) return r;   /* [378ª] a lista de aparelhos da rede era refeita (percorrendo o mapa inteiro) para CADA objeto do mapa: com um firewall e 7.179 objetos, um único ping custava 51 milhões de consultas, e o monitor do CFTV faz um por câmera (o "Ver em 3D" parava mais de 90 s) */
          const av = NS.avaliar(map, o, alvo, NS._srv || 'icmp'); if (!av.ok) return { ok: false, motivo: 'Esgotado o tempo limite do pedido (' + av.motivo + ').', firewall: true };
          return r;
        } finally { NS._emFw = false; }
      };
      const alc = nm.alcanca; nm.alcanca = function (map, o, alvo) { const self = this, args = arguments; return NS.comServico(NS._srv || NS.servicoDe(alvo), () => alc.apply(self, args)); };
    }
    const te = window.TerminalEngine; if (te && !te._ns) { te._ns = true;
      const ex = te.executar; te.executar = function (pcId, linha, so) {
        const self = this, map = S().mapaAtivo(), o = map && S().obj(pcId, map), ln = String(linha || '').trim(), partes = ln.split(/\s+/), cmd = (partes[0] || '').toLowerCase(), args = partes.slice(1), win = so === 'win';
        if (!o) return ex.apply(this, arguments);
        try { return terminal(self, ex, map, o, pcId, ln, cmd, args, win, so) || ex.apply(this, arguments); } catch (e) { console.warn('[NetServices] terminal', e); return ex.apply(this, arguments); }
      };
    }
    const P = window.PCOS; if (P && !P._ns) { P._ns = true;
      const un = P.unidades, ar = P.arquivos, sv = P.salvarArquivo, ap = P.apagarArquivo;
      P.unidades = function (pcId) { const l = un.apply(this, arguments) || [], map = IT().mapaAtivo(); if (!map) return l; const ms = NS.dados(map).mapeamentos[pcId] || [];
        ms.forEach((m) => { const nas = (map.objects || []).find((x) => x.id === m.nasId); if (!nas) return; const a = NS.acessoNas(map, S().obj(pcId, map), nas); l.push({ id: 'nas:' + pcId + ':' + m.nasId + ':' + m.share, letra: m.letra, rotulo: '\\\\' + hostDe(nas) + '\\' + m.share, tipo: 'rede', gb: (NS.nasCfg(nas).discos - 1) * NS.nasCfg(nas).tbPorDisco * 1000, desconectada: a.ok ? null : a.motivo }); });
        return l; };
      P.arquivos = function (uid) { const u = NS._unid(uid); if (!u) return ar.apply(this, arguments); const r = NS._nasArquivos(IT().mapaAtivo(), u); if (!r.ok) return []; return Object.keys(r.arq).sort().map((n) => ({ nome: n, texto: r.arq[n], tam: String(r.arq[n] || '').length })); };
      P.salvarArquivo = function (uid, nome, texto) { const u = NS._unid(uid); if (!u) return sv.apply(this, arguments); const map = IT().mapaAtivo(), r = NS._nasArquivos(map, u); if (!r.ok) return { ok: false, motivo: r.motivo };
        if (r.sh.acesso === 'ro') return { ok: false, motivo: 'Acesso negado: o compartilhamento "' + u.share + '" é somente leitura.' };
        nome = (P._limpar ? P._limpar(nome) : String(nome || '').replace(/[\\/:*?"<>|]/g, '').trim()) || 'sem nome.txt';   /* [166ª] pastas ('/') também no NAS */ const c = NS.nasCfg(r.nas), arqs = Object.assign({}, c.arquivos); arqs[u.share] = Object.assign({}, arqs[u.share] || {}, { [nome]: String(texto || '') });
        if (c.pc375) { const g = sv.call(this, r.nas.id, RP().PASTA + '/' + nome, texto); return g && g.ok ? { ok: true, nome } : g; }   /* [375ª N] grava no disco do computador dono */
        IT().paraTodos(r.nas.id, (x) => { x.nas = Object.assign({}, NS.nasCfg(x), { arquivos: arqs }); }); IT().salvar(map); return { ok: true, nome }; };
      P.apagarArquivo = function (uid, nome) { const u = NS._unid(uid); if (!u) return ap.apply(this, arguments); const map = IT().mapaAtivo(), r = NS._nasArquivos(map, u); if (!r.ok || r.sh.acesso === 'ro') return; if (ehPC375(r.nas)) { ap.call(this, r.nas.id, RP().PASTA + '/' + nome); return; } const c = NS.nasCfg(r.nas), arqs = Object.assign({}, c.arquivos); arqs[u.share] = Object.assign({}, arqs[u.share] || {}); Object.keys(arqs[u.share]).forEach((n) => { if (n === nome || n.indexOf(String(nome).replace(/\/$/, '') + '/') === 0) delete arqs[u.share][n]; }); IT().paraTodos(r.nas.id, (x) => { x.nas = Object.assign({}, NS.nasCfg(x), { arquivos: arqs }); }); IT().salvar(map); };
      /* [166ª] renomear arquivo/pasta numa pasta de rede: copia tudo com o prefixo novo e apaga o antigo */
      const rn = P.renomearArquivo; P.renomearArquivo = function (uid, de, para) { const u = NS._unid(uid); if (!u) return rn.apply(this, arguments); const l = P.arquivos(uid).filter((a) => a.nome === de || a.nome.indexOf(de + '/') === 0); if (!l.length) return { ok: false, motivo: 'Arquivo não encontrado.' }; let r = { ok: true }; l.forEach((a) => { if (r.ok) r = P.salvarArquivo(uid, para + a.nome.slice(de.length), a.texto); }); if (!r.ok) return r; P.apagarArquivo(uid, de); return { ok: true, nome: para }; };
    }
  }
  /** Comandos novos do terminal (devolve null para cair no original). */
  function terminal(self, ex, map, o, pcId, ln, cmd, args, win, so) {
    const e = () => NM().estado(map, o); NS.garantirNomes(map);
    const r375 = RP() && RP().terminal(map, o, cmd, args, win, ln); if (r375) return r375;   /* [375ª N] msg, net share, net view */
    if (cmd === 'help' || cmd === 'ajuda' || cmd === '?') { const r = ex.call(self, pcId, ln, so); r.linhas.push(win ? '          ping/tracert <nome>, nslookup <nome>, ipconfig /flushdns, net use [Z: \\\\NAS01\\pasta | Z: /delete], net view [\\\\NAS01 | \\\\PC-02], net share, msg PC-02 texto' : '          ping <nome>, nslookup <nome>, cat /etc/resolv.conf, mount -t cifs //nas01/pasta /mnt/pasta, umount /mnt/pasta, smbclient -L nas01, msg pc-02 texto'); return r; }
    if (cmd === 'ping' || cmd === 'tracert' || cmd === 'traceroute') {
      const alvo = args.filter((a) => !/^-/.test(a)).pop(); if (!alvo || NM().ipValido(alvo) || !/[a-z]/i.test(alvo)) return null;
      const r = NS.resolver(map, o, alvo);
      if (!r.ok) return { linhas: [win ? 'A solicitação de ping não pôde encontrar o host ' + alvo + '. Verifique o nome e tente novamente.' : cmd + ': ' + alvo + ': Nome ou serviço desconhecido', '  (' + r.motivo + ')'] };
      const res = ex.call(self, pcId, ln.replace(alvo, r.ip), so);
      res.linhas = res.linhas.map((l) => l.replace('Disparando ' + r.ip + ' com', 'Disparando ' + r.fqdn + ' [' + r.ip + '] com').replace('PING ' + r.ip + ' (' + r.ip + ')', 'PING ' + r.fqdn + ' (' + r.ip + ')').replace('Rota para ' + r.ip + ':', 'Rota para ' + r.fqdn + ' [' + r.ip + ']:'));
      return res;
    }
    if (cmd === 'nslookup') {
      const nome = args[0]; const dns = e().dns || '(nenhum)', srv = NS.servidoresDns(map).find((s) => IR().rede(s).ip === dns), cab = ['Servidor:  ' + (srv ? IR().rede(srv).hostname.toLowerCase() + '.' + NS.dnsCfg(srv).zona : 'UnKnown'), 'Address:  ' + dns, ''];
      if (!nome) return { linhas: cab.concat(['(modo interativo não simulado — use: nslookup <nome>)']) };
      const r = NS.resolverDns(map, o, nome);
      if (r.ok) return { linhas: cab.concat(['Nome:    ' + r.fqdn, 'Address:  ' + r.ip]), atraso: 120 };
      return { linhas: (r.timeout ? ['DNS request timed out.', '    timeout was 2 seconds.'] : cab).concat([r.nx ? r.motivo : '*** ' + r.motivo]), atraso: 120 };
    }
    if (win && cmd === 'ipconfig' && /flushdns/i.test(args.join(' '))) return { linhas: ['', 'Configuração de IP do Vitral OS', '', 'Cache do DNS Resolver liberado com êxito.'] };
    if (win && cmd === 'ipconfig' && /\/all/i.test(args.join(' '))) { const r = ex.call(self, pcId, ln, so), i = r.linhas.findIndex((l) => /Gateway Padr/.test(l)); if (i >= 0 && e().dns) r.linhas.splice(i + 1, 0, '   Servidores DNS. . . . . . . . . . : ' + e().dns, '   Sufixo DNS específico de conexão . : ' + NS.zonaPrincipal(map)); return r; }
    if (!win && cmd === 'cat' && args[0] === '/etc/resolv.conf') return { linhas: ['# gerado pelo NetworkManager', 'search ' + NS.zonaPrincipal(map), 'nameserver ' + (e().dns || '')] };
    if (win && cmd === 'net' && (args[0] || '').toLowerCase() === 'use') {
      const d = NS.dados(map), l = d.mapeamentos[pcId] || [];
      if (!args[1]) return { linhas: l.length ? ['Novas conexões serão lembradas.', '', 'Status       Local     Remoto', '-------------------------------------------------------------'].concat(l.map((m) => { const nas = (map.objects || []).find((x) => x.id === m.nasId), ok = nas && NS.acessoNas(map, o, nas).ok; return (ok ? 'OK          ' : 'Indisponível') + ' ' + m.letra.padEnd(9) + ' \\\\' + (nas ? hostDe(nas) : '?') + '\\' + m.share; }), ['O comando foi concluído com êxito.']) : ['Novas conexões serão lembradas.', '', 'Não há entradas na lista.'] };
      const letra = args[1].toUpperCase(); if (!/^[D-Z]:$/.test(letra)) return { linhas: ['A sintaxe deste comando é: NET USE [unidade: [\\\\computador\\compartilhamento]] [/DELETE]'] };
      if (/^\/del(ete)?$/i.test(args[2] || '')) return { linhas: [NS.desmapear(map, pcId, letra) ? letra + ' foi excluído com êxito.' : 'A conexão de rede não foi encontrada.'] };
      const r = NS.mapear(map, pcId, letra, args[2]); return { linhas: r.ok ? ['O comando foi concluído com êxito.'] : ['Erro de sistema ' + r.codigo + '.', '', r.motivo], atraso: 200 };
    }
    if (win && cmd === 'net' && (args[0] || '').toLowerCase() === 'view') {
      const m = String(args[1] || '').match(/^\\\\(.+)$/); if (!m) return { linhas: ['Uso: net view \\\\NAS01'] };
      let host = m[1]; if (!NM().ipValido(host)) { const r = NS.resolver(map, o, host); if (!r.ok) return { linhas: ['Erro de sistema 53.', '', 'O caminho da rede não foi encontrado.'] }; host = r.ip; }
      const nas = NS.nasPorHost(map, host), a = NS.acessoNas(map, o, nas); if (!a.ok) return { linhas: ['Erro de sistema ' + a.codigo + '.', '', a.motivo] };
      return { linhas: ['Recursos compartilhados em \\\\' + hostDe(nas), '', 'Nome do compartilhamento  Tipo   Comentário', '-------------------------------------------------------------'].concat(NS.nasCfg(nas).compartilhamentos.map((s) => s.nome.padEnd(26) + 'Disco  ' + (s.acesso === 'ro' ? 'somente leitura' : '')), ['O comando foi concluído com êxito.']) };
    }
    if (!win && (cmd === 'mount' || (cmd === 'sudo' && args[0] === 'mount'))) {
      const a = cmd === 'sudo' ? args.slice(1) : args, alvo = a.filter((x) => /^\/\//.test(x))[0], ponto = a.filter((x) => /^\/mnt\//.test(x) || /^\/media\//.test(x))[0];
      if (!alvo || !ponto) return { linhas: ['uso: mount -t cifs //NAS01/pasta /mnt/pasta'] };
      const r = NS.mapear(map, pcId, ponto, alvo.replace(/\//g, '\\')); return { linhas: r.ok ? [] : ['mount error(' + (r.codigo === 67 ? 2 : 113) + '): ' + (r.codigo === 67 ? 'No such file or directory' : 'Could not find target server') + ' — ' + r.motivo] };
    }
    if (!win && (cmd === 'umount' || (cmd === 'sudo' && args[0] === 'umount'))) { const p = (cmd === 'sudo' ? args[1] : args[0]) || ''; return { linhas: [NS.desmapear(map, pcId, p) ? '' : 'umount: ' + p + ': não montado.'] }; }
    if (!win && cmd === 'smbclient' && args[0] === '-L') {
      let host = args[1] || ''; if (!NM().ipValido(host)) { const r = NS.resolver(map, o, host); if (!r.ok) return { linhas: ['do_connect: Connection to ' + host + ' failed (Error NT_STATUS_UNSUCCESSFUL)'] }; host = r.ip; }
      const nas = NS.nasPorHost(map, host), a = NS.acessoNas(map, o, nas); if (!a.ok) return { linhas: ['do_connect: Connection to ' + host + ' failed (Error NT_STATUS_HOST_UNREACHABLE) — ' + a.motivo] };
      return { linhas: ['', '\tSharename       Type      Comment', '\t---------       ----      -------'].concat(NS.nasCfg(nas).compartilhamentos.map((s) => '\t' + s.nome.padEnd(16) + 'Disk      ' + (s.acesso === 'ro' ? 'somente leitura' : ''))) };
    }
    if (!win && cmd === 'df') { const r = ex.call(self, pcId, ln, so); (NS.dados(map).mapeamentos[pcId] || []).forEach((m) => { const nas = (map.objects || []).find((x) => x.id === m.nasId); if (nas) r.linhas.push('//' + String(hostDe(nas)).toLowerCase() + '/' + m.share + '  ' + ((NS.nasCfg(nas).discos - 1) * NS.nasCfg(nas).tbPorDisco) + 'T  1G  ' + ((NS.nasCfg(nas).discos - 1) * NS.nasCfg(nas).tbPorDisco) + 'T   1% ' + m.letra); }); return r; }
    return null;
  }
  ganchos(); document.addEventListener('DOMContentLoaded', ganchos);

  // LEDs (servidor ligado; firewall: verde roteando / vermelho bloqueou há pouco)
  if (window.EnvironmentTimeSystem) EnvironmentTimeSystem.porQuadro.push((dt, view, eng) => {
    if (!eng._nsRT || !view._map) return; const agora = performance.now(); if (NS._tLed && agora - NS._tLed < 500) return; NS._tLed = agora;
    eng._nsRT.forEach((rt, id) => { if (!rt.grupo.parent) { eng._nsRT.delete(id); return; } const map = view._map, o = rt.obj, on = NS.ativo(map, o); rt.leds.forEach((l, i) => { if (!l.material.emissive) return; let v = on ? 1.4 : 0; if (o.tipo === 'firewall_utm') { const ok = NS.fwOnline(map, o).ok, log = NS.fwCfg(o).log; v = i === 0 ? (ok ? 1.4 : 0) : (on && log.length && NS._ultLog && Math.max(...Object.values(NS._ultLog)) > Date.now() - 3000 ? 1.6 : 0); } if (o.tipo === 'nas_storage' && on) v = 0.6 + 0.8 * ((Math.sin(agora / 180 + i * 1.7) > 0.3) ? 1 : 0); l.material.emissiveIntensity = v; }); });
  });

  // ─────────────── console (painel flutuante e programa dos PCs) ───────────────
  const CSS = `.ns{font:12.5px system-ui,sans-serif}.ns-abas{display:flex;gap:3px;margin-bottom:6px}.ns-aba{border:1px solid var(--border,#444);background:transparent;color:inherit;padding:4px 9px;border-radius:6px;cursor:pointer}.ns-aba.on{background:#2563eb;color:#fff;border-color:#2563eb}
  .ns table{width:100%;border-collapse:collapse}.ns td,.ns th{border-bottom:1px solid rgba(128,128,128,.25);padding:3px 4px;text-align:left;font-size:12px}.ns input,.ns select{font-size:12px;max-width:150px}.ns .mut{opacity:.7;font-size:11.5px}.ns .bl{color:#ef4444}.ns .ok{color:#22c55e}`;
  const NSUI = {
    /** host: elemento (programa do SO) ou null (painel flutuante); aba: 'dns'|'nas'|'firewall' */
    montar(host, opc) {
      opc = opc || {}; let aba = opc.aba || 'dns'; const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
      const desenhar = () => {
        const map = IT().mapaAtivo(); if (!map) return; NS.garantirNomes(map); if (host.contains(document.activeElement) && /INPUT|SELECT/.test(document.activeElement.tagName)) return;
        let h = `<style>${CSS}</style><div class="ns"><div class="ns-abas">${[['dns', '🌐 DNS'], ['nas', '🗄️ NAS'], ['firewall', '🧱 Firewall']].map(([k, r]) => `<button class="ns-aba${k === aba ? ' on' : ''}" data-aba="${k}">${r}</button>`).join('')}</div>`;
        if (aba === 'dns') {
          const ss = NS.servidoresDns(map); if (!ss.length) h += '<div class="mut">Nenhum servidor DNS no mapa (categoria Redes → "Servidor DNS/DHCP"). Sem ele, os PCs só resolvem pelo DNS do provedor (10.0.0.1), que não conhece nomes .local.</div>';
          ss.forEach((s) => { const c = NS.dnsCfg(s), r = IR().rede(s), on = NS.ativo(map, s) && c.ligado; h += `<div><b>${esc(r.hostname)}</b> (${esc(r.ip)}) — ${on ? '<span class="ok">respondendo</span>' : '<span class="bl">fora do ar</span>'} · zona <b>${esc(c.zona)}</b> · registro dinâmico <input type="checkbox" data-din="${s.id}" ${c.dinamico ? 'checked' : ''}></div>
            <table><tr><th>Nome</th><th>Tipo</th><th>Endereço</th><th>Origem</th><th></th></tr>${NS.registros(map, s).map((x, i) => `<tr><td>${esc(x.nome)}.${esc(c.zona)}</td><td>A</td><td>${esc(x.ip)}</td><td class="mut">${x.origem}</td><td>${x.origem === 'manual' ? `<button class="btn sm secondary" data-rdel="${s.id}|${esc(x.nome)}">🗑</button>` : ''}</td></tr>`).join('')}</table>
            <div style="display:flex;gap:4px;margin:4px 0"><input placeholder="nome (ex.: intranet)" data-rn="${s.id}"><input placeholder="IP" data-ri="${s.id}"><button class="btn sm" data-radd="${s.id}">＋ Registro A</button></div>`; });
        } else if (aba === 'nas') {
          const ns = (map.objects || []).filter((o) => o.tipo === 'nas_storage'); if (!ns.length) h += '<div class="mut">Nenhum NAS no mapa (categoria Redes → "NAS / Storage 4 baias").</div>';
          ns.forEach((n) => { const c = NS.nasCfg(n), r = IR().rede(n), on = NS.ativo(map, n); h += `<div><b>${esc(r.hostname)}</b> (${esc(r.ip)}) — ${on ? '<span class="ok">online</span>' : '<span class="bl">offline</span>'} · ${c.discos}×${c.tbPorDisco} TB ${esc(c.raid)}</div><table><tr><th>Compartilhamento</th><th>Permissão</th><th>Arquivos</th><th></th></tr>${c.compartilhamentos.map((s, i) => `<tr><td>\\\\${esc(r.hostname)}\\${esc(s.nome)}</td><td><select data-perm="${n.id}|${i}"><option value="rw"${s.acesso === 'rw' ? ' selected' : ''}>leitura e gravação</option><option value="ro"${s.acesso === 'ro' ? ' selected' : ''}>somente leitura</option></select></td><td>${Object.keys(c.arquivos[s.nome] || {}).length}</td><td><button class="btn sm secondary" data-sdel="${n.id}|${i}">🗑</button></td></tr>`).join('')}</table><div style="display:flex;gap:4px;margin:4px 0"><input placeholder="novo compartilhamento" data-sn="${n.id}"><button class="btn sm" data-sadd="${n.id}">＋ Compartilhar</button></div>`; });
          const d = NS.dados(map), mp = Object.keys(d.mapeamentos).filter((k) => (d.mapeamentos[k] || []).length);
          h += `<div class="mut" style="margin-top:6px">Nos PCs: <code>net use Z: \\\\NAS01\\publico</code> (Vitral) ou <code>mount -t cifs //nas01/publico /mnt/publico</code> (Raiz/Pomar). ${mp.length ? 'Mapeamentos: ' + mp.map((k) => { const pc = (map.objects || []).find((x) => x.id === k); return esc((pc && (pc.nome || pc.tipo)) || k) + ' → ' + d.mapeamentos[k].map((m) => esc(m.letra)).join(', '); }).join(' · ') : ''}</div>`;
        } else {
          const fws = NS.firewalls(map); if (!fws.length) h += '<div class="mut">Nenhum firewall no mapa (categoria Redes → "Firewall UTM"). Sem firewall, todas as zonas se falam.</div>';
          const zonas = [['*', 'Qualquer'], ['externa', 'Externa']].concat(NS.comodos(map).map((c) => [c.id, c.rotulo])), opt = (l, v) => l.map(([k, r]) => `<option value="${esc(k)}"${k === v ? ' selected' : ''}>${esc(r)}</option>`).join('');
          fws.slice(0, 1).forEach((f) => { const c = NS.fwCfg(f), on = NS.fwOnline(map, f);
            h += `<div><b>${esc(IR().rede(f).hostname)}</b> — ${on.ok ? '<span class="ok">roteando entre zonas</span>' : '<span class="bl">' + esc(on.motivo) + ' (zonas isoladas)</span>'} · política padrão <select data-pad="${f.id}"><option value="permitir"${c.padrao !== 'bloquear' ? ' selected' : ''}>permitir</option><option value="bloquear"${c.padrao === 'bloquear' ? ' selected' : ''}>bloquear</option></select></div>
            <table><tr><th>#</th><th>Origem</th><th>Destino</th><th>Serviço</th><th>Ação</th><th></th></tr>${c.regras.map((r, i) => `<tr style="${r.ativa === false ? 'opacity:.45' : ''}"><td>${i + 1}</td><td>${esc(NS.nomeZona(map, r.origem))}</td><td>${esc(NS.nomeZona(map, r.destino))}</td><td>${esc(SERVICOS[r.servico] || r.servico)}</td><td class="${r.acao === 'bloquear' ? 'bl' : 'ok'}">${r.acao === 'bloquear' ? '⛔ bloquear' : '✅ permitir'}</td><td style="white-space:nowrap"><button class="btn sm secondary" data-fup="${f.id}|${i}" title="Subir">▲</button><button class="btn sm secondary" data-fat="${f.id}|${i}" title="Ativar/desativar">${r.ativa === false ? '○' : '●'}</button><button class="btn sm secondary" data-fdel="${f.id}|${i}">🗑</button></td></tr>`).join('') || '<tr><td colspan="6" class="mut">Sem regras — vale a política padrão.</td></tr>'}</table>
            <div style="display:flex;gap:4px;flex-wrap:wrap;margin:4px 0"><select data-fo>${opt(zonas, '*')}</select>→<select data-fd>${opt(zonas, '*')}</select><select data-fs>${Object.keys(SERVICOS).map((k) => `<option value="${k}">${SERVICOS[k]}</option>`).join('')}</select><select data-fa><option value="bloquear">bloquear</option><option value="permitir">permitir</option></select><button class="btn sm" data-fadd="${f.id}">＋ Regra</button></div>
            <div class="mut">A primeira regra que casa vence (de cima para baixo). Zonas = cômodos do mapa. Tráfego dentro da mesma zona não passa pelo firewall.</div>
            <div style="margin-top:6px"><b>Log de bloqueios</b> ${c.log.length ? `<button class="btn sm secondary" data-flimpa="${f.id}">limpar</button>` : ''}</div><table>${c.log.slice().reverse().slice(0, 15).map((x) => `<tr><td class="mut">${esc(x.hora)}</td><td>${esc(x.de)} (${esc(x.origem)}) → ${esc(x.para)} (${esc(x.destino)})</td><td>${esc(SERVICOS[x.servico] || x.servico)}</td><td class="bl">regra ${esc(x.regra)}</td></tr>`).join('') || '<tr><td class="mut">Nenhum bloqueio.</td></tr>'}</table>`; });
        }
        host.innerHTML = h + '</div>';
        const q = (s) => host.querySelector(s), qa = (s, fn) => host.querySelectorAll(s).forEach(fn), alt = (id, campo, fn) => { const o = (map.objects || []).find((x) => x.id === id); if (!o) return; const cfg = campo === 'dns' ? NS.dnsCfg(o) : campo === 'nas' ? NS.nasCfg(o) : NS.fwCfg(o); fn(cfg); IT().paraTodos(id, (x) => { x[campo] = JSON.parse(JSON.stringify(cfg)); }); IT().salvar(map); desenhar(); };
        qa('[data-aba]', (b) => { b.onclick = () => { aba = b.dataset.aba; desenhar(); }; });
        qa('[data-din]', (b) => { b.onchange = () => alt(b.dataset.din, 'dns', (c) => { c.dinamico = b.checked; }); });
        qa('[data-radd]', (b) => { b.onclick = () => { const id = b.dataset.radd, n = q(`[data-rn="${id}"]`).value.trim().toLowerCase().replace(/[^a-z0-9.-]/g, ''), ip = q(`[data-ri="${id}"]`).value.trim(); if (!n || !NM().ipValido(ip)) { if (window.InfraUI) InfraUI.toast('Nome e IP válidos, por favor.'); return; } alt(id, 'dns', (c) => { c.registros = c.registros.filter((r) => r.nome !== n).concat([{ nome: n, ip }]); }); }; });
        qa('[data-rdel]', (b) => { b.onclick = () => { const [id, n] = b.dataset.rdel.split('|'); alt(id, 'dns', (c) => { c.registros = c.registros.filter((r) => r.nome !== n); }); }; });
        qa('[data-perm]', (s) => { s.onchange = () => { const [id, i] = s.dataset.perm.split('|'); s.blur(); alt(id, 'nas', (c) => { c.compartilhamentos[+i].acesso = s.value; }); }; });
        qa('[data-sdel]', (b) => { b.onclick = () => { const [id, i] = b.dataset.sdel.split('|'); alt(id, 'nas', (c) => { c.compartilhamentos.splice(+i, 1); }); }; });
        qa('[data-sadd]', (b) => { b.onclick = () => { const id = b.dataset.sadd, n = q(`[data-sn="${id}"]`).value.trim().toLowerCase().replace(/[^a-z0-9_-]/g, ''); if (!n) return; alt(id, 'nas', (c) => { if (!c.compartilhamentos.some((s) => s.nome === n)) c.compartilhamentos.push({ nome: n, acesso: 'rw' }); }); }; });
        qa('[data-pad]', (s) => { s.onchange = () => { s.blur(); alt(s.dataset.pad, 'firewall', (c) => { c.padrao = s.value; }); }; });
        qa('[data-fadd]', (b) => { b.onclick = () => { const v = (k) => q('[data-' + k + ']').value; alt(b.dataset.fadd, 'firewall', (c) => { c.regras.push({ id: 'r' + Date.now().toString(36), origem: v('fo'), destino: v('fd'), servico: v('fs'), acao: v('fa'), ativa: true }); }); }; });
        qa('[data-fdel]', (b) => { b.onclick = () => { const [id, i] = b.dataset.fdel.split('|'); alt(id, 'firewall', (c) => { c.regras.splice(+i, 1); }); }; });
        qa('[data-fat]', (b) => { b.onclick = () => { const [id, i] = b.dataset.fat.split('|'); alt(id, 'firewall', (c) => { c.regras[+i].ativa = c.regras[+i].ativa === false; }); }; });
        qa('[data-fup]', (b) => { b.onclick = () => { const [id, i] = b.dataset.fup.split('|'); if (+i === 0) return; alt(id, 'firewall', (c) => { const r = c.regras.splice(+i, 1)[0]; c.regras.splice(+i - 1, 0, r); }); }; });
        qa('[data-flimpa]', (b) => { b.onclick = () => alt(b.dataset.flimpa, 'firewall', (c) => { c.log = []; }); });
      };
      desenhar(); const t = setInterval(() => { if (!host.isConnected) { clearInterval(t); return; } desenhar(); }, 2000);
      return { desenhar, destruir: () => clearInterval(t) };
    },
    abrir(_, aba) { const p = InfraUI.painel('ns-painel', '🛡️ Serviços de rede — DNS · NAS · Firewall', { largura: 560 }); this.montar(p.corpo, { aba }); },
  };
  window.NSUI = NSUI;
  function registrarNoSO() {
    if (!window.OSComum || !OSComum.registrarApp || NSUI._reg) return; NSUI._reg = true;
    OSComum.registrarApp('servicos', { titulo: 'Serviços de Rede', icone: '🛡️', w: 640, h: 480, visivel: () => { const m = IT().mapaAtivo(); return !!(m && (m.objects || []).some((o) => TIPOS_NS[o.tipo])); },
      render(c, j) { c.style.overflow = 'auto'; const inst = NSUI.montar(c, {}); const f0 = j.fim; j.fim = () => { inst.destruir(); if (f0) f0(); }; } });
  }
  registrarNoSO(); document.addEventListener('DOMContentLoaded', registrarNoSO);
})();
