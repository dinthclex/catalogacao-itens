/* js/core/NetworkManager.js — [155ª rodada, 05/10/2026] Motor lógico da rede de dados (window.NetworkManager).
 *
 * Prompts 3_pc/4_pc/5_pc: "NetworkManager [...] une as propriedades de rede dos computadores às infraestruturas físicas existentes [...] o cabo RJ45
 * sai do computador, passa pelo Patch Panel, conecta-se a uma porta do Switch e este Switch está alojado dentro do Rack [...] servidor DHCP
 * remoto (10.0.0.1) fora do mapa [...] ping = busca em grafo (BFS) pelos cabos e switches ligados; cabo rompido, switch desligado ou IP errado =
 * esgotado o tempo limite [...] comprimento real do cabo: acima de 100 m (canal Cat5e/Cat6: 90 m de link permanente + 10 m de patch cords) o
 * link cai ou perde pacotes; velocidade = elo mais fraco (placa, switch, categoria do cabo, atenuação perto do limite)".
 *
 * GRAFO (recalculado a cada consulta — barato: dezenas de nós):
 *   nós = portas ("obj:pN", "obj:pN:tras", "pc:rj45"…) + o "núcleo" de cada aparelho ("obj#");
 *   arestas = cabos do simulador de PC (map.pcCabos, tipo rj45) + cabos da rede estruturada (map.cabos: patch cords e cabos horizontais da traseira)
 *             + ligações internas: patch panel/espelho = frente N ↔ traseira N (passivo); switch/AP LIGADO = todas as portas ↔ núcleo;
 *             computador/impressora = porta de rede ↔ núcleo (só com a placa de rede funcionando); Wi-Fi = núcleo ↔ AP ligado a ≤ 25 m.
 * DHCP: o computador em modo DHCP com rota física até um switch com saída (uplink) recebe 192.168.1.X do servidor remoto 10.0.0.1 (o empréstimo
 *   fica em map.redeLan.leases, por MAC). Sem rota: 169.254.x.x (APIPA) — "Sem conectividade".
 */
(function () {
  'use strict';
  const S = () => window.PCSim, RE = () => window.RedeEquip;
  const LAN_PADRAO = { rede: '192.168.1.0', mascara: '255.255.255.0', gateway: '192.168.1.1', dhcp: '10.0.0.1', dns: '10.0.0.1', faixa: [100, 199] };
  const ip2n = (ip) => String(ip || '').split('.').reduce((a, x) => (a << 8) + (+x & 255), 0) >>> 0;
  const ipValido = (ip) => /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.test(String(ip || '')) && String(ip).split('.').every((x) => +x >= 0 && +x <= 255);
  const mesmaRede = (a, b, m) => ((ip2n(a) & ip2n(m)) >>> 0) === ((ip2n(b) & ip2n(m)) >>> 0);
  const VEL_LAN = { '1G': 1000, '2.5G': 2500, '5G': 5000, '10G': 10000 };
  const VEL_CABO = { cat5e: 2500, cat6: 10000, cat6a: 10000, cat5: 100 };   // limites a 100 m (Cat6 só faz 10G até ~55 m — tratado no cálculo)

  const NM = {
    LIMITE_M: 100, LAN_PADRAO, ip2n, ipValido, mesmaRede,
    lan(map) { map.redeLan = Object.assign({}, LAN_PADRAO, map.redeLan || {}); if (!map.redeLan.leases) map.redeLan.leases = {}; return map.redeLan; },

    /** Interfaces de rede de um computador/impressora: [{ id, porta (id da porta física) | null (Wi-Fi), nome, mbps, wifi }]. */
    interfaces(map, o) {
      const cl = S().classeDe(o.tipo), out = [];
      if (cl === 'impressora') { const pt = S().portas(o).find((q) => q.tipo === 'rj45'); if (pt) out.push({ id: 'eth0', porta: pt.id, nome: 'Ethernet', mbps: 100 }); if (window.PrinterEngine && PrinterEngine.familia(o).wifi) out.push({ id: 'wlan0', porta: null, nome: 'Wi-Fi', mbps: 150, wifi: true }); return out; }
      if (cl === 'notebook') { out.push({ id: 'eth0', porta: 'rj451', nome: 'Ethernet', mbps: 1000 }); out.push({ id: 'wlan0', porta: null, nome: 'Wi-Fi', mbps: 1200, wifi: true }); return out; }
      if (cl === 'infra') return window.InfraRede ? InfraRede.interfaces(o) : out;   // [162ª] câmeras IP, catracas, cancela, servidores
      if (cl !== 'desktop') return out;
      const C = window.PCCatalogo, p = S().dadosPC(o).pecas, mb = C.get('placaMae', p.placaMae); if (!mb) return out;
      out.push({ id: 'eth0', porta: 'rj45', nome: 'Ethernet (placa-mãe ' + mb.lan + ')', mbps: VEL_LAN[mb.lan] || 1000 });
      (p.nic || []).forEach((k, i) => { const n = k && C.get('nic', k); if (!n) return; if (n.porta) out.push({ id: 'eth' + (i + 1), porta: 'rj45_nic' + (i + 1), nome: 'Ethernet (' + n.rotulo + ')', mbps: n.mbps }); else out.push({ id: 'wlan' + i, porta: null, nome: 'Wi-Fi (' + n.lan + ')', mbps: n.mbps, wifi: true }); });
      if (mb.wifi) out.push({ id: 'wlan9', porta: null, nome: 'Wi-Fi (' + mb.wifi + ' da placa-mãe)', mbps: 1200, wifi: true });
      return out;
    },
    /** O aparelho está ligado e a pilha de rede funciona? (computador na área de trabalho; impressora ligada e pronta para a rede) */
    ativo(map, o) {
      const cl = S().classeDe(o.tipo);
      if (cl === 'impressora') return !!(window.PrinterEngine && PrinterEngine.redeAtiva(o));
      if (cl === 'infra') return !!(window.InfraRede && InfraRede.ativo(map, o));   // [162ª] com energia (PoE/tomada) e ligado
      const r = S().rt[o.id]; return !!(r && r.fase === 'desktop');
    },
    hosts(map) { return (map.objects || []).filter((o) => { const cl = S().classeDe(o.tipo); return cl === 'desktop' || cl === 'notebook' || cl === 'impressora' || cl === 'infra'; }); },   // [162ª] + 'infra'

    /** [213ª] MEMO por tarefa síncrona. Medido no arranha-céu (≈ 300 computadores/câmeras/switches): cada ping refazia o grafo inteiro e
     *  `tabela()` refazia o grafo + BFS para CADA host — o mosaico do CFTV (alcanca() por quadro do monitor) levava ~58 s por chamada.
     *  Agora o grafo e os estados ficam guardados até o fim da tarefa atual (microtarefa) e são refeitos se o nº de objetos/cabos mudar. */
    _memo: null,
    _ctx(map) {
      const sig = (map.objects || []).length + ':' + (map.cabos || []).length + ':' + (map.pcCabos || []).length;
      /* [242ª] guardado por até 2 s (antes: só até o fim da tarefa — cada quadro do 3D refazia o grafo da rede do mapa inteiro para os LEDs
         e monitores do CFTV: 150 ms por quadro no campus). Cabo ou objeto novo/apagado muda a assinatura e refaz na hora. */
      const ag = performance.now();
      if (!this._memo || this._memo.map !== map || this._memo.sig !== sig || (!this._memo.tarefa && ag - this._memo.t > 2000)) { const m = { map, sig, adj: null, est: new Map(), t: ag, tarefa: true }; this._memo = m; Promise.resolve().then(() => { m.tarefa = false; }); }
      return this._memo;
    },
    /** Grafo físico (memorizado na tarefa atual — ver _ctx). */
    grafo(map) { const c = this._ctx(map); return c.adj || (c.adj = this._grafoReal(map)); },
    /** Grafo físico: Map(no → [{ para, comp (m), mbps, cabo }]). */
    _grafoReal(map) {
      const adj = new Map(), liga = (a, b, comp, mbps, cabo) => { [[a, b], [b, a]].forEach(([x, y]) => { if (!adj.has(x)) adj.set(x, []); adj.get(x).push({ para: y, comp: comp || 0, mbps: mbps || 1e9, cabo: cabo || null }); }); };
      const objs = map.objects || [], porId = new Map(objs.map((o) => [o.id, o]));
      const dist3 = (A, B) => (A && B ? Math.hypot(A.x - B.x, A.y - B.y, A.z - B.z) : 0);
      // cabos do simulador de PC (patch cords PC ↔ espelho/switch/impressora)
      S().cabos(map).forEach((c) => { if (c.tipo !== 'rj45') return; const oa = porId.get(c.a.obj), ob = porId.get(c.b.obj); if (!oa || !ob) return; const comp = c._comprimento || dist3(S().posPorta(map, oa, c.a.porta), S().posPorta(map, ob, c.b.porta)) * 1.25; liga(c.a.obj + ':' + c.a.porta, c.b.obj + ':' + c.b.porta, comp, VEL_CABO[c.categoria || 'cat6'], c); });
      // cabos da rede estruturada (patch cords da frente e cabos horizontais da traseira)
      ((map.cabos || [])).forEach((c) => {
        if (/^(console|energia|ac)$/i.test(c.tipo || '') || /console|energia/i.test(c.tipo || '')) return;   /* [213ª] fibra (backbone óptico entre andares) agora conta como enlace */
        const ka = c.de.obj + ':p' + c.de.porta + (c.de.lado === 'tras' ? ':tras' : ''), kb = c.para.obj + ':p' + c.para.porta + (c.para.lado === 'tras' ? ':tras' : '');
        const oa = porId.get(c.de.obj), ob = porId.get(c.para.obj); if (!oa || !ob) return;
        const comp = +c.length > 0 ? +c.length : Math.hypot(oa.x - ob.x, oa.y - ob.y, ((oa.elevacao || 0) - (ob.elevacao || 0))) * 1.3 + 0.5;
        liga(ka, kb, comp, VEL_CABO[c.tipo] || 10000, c);
      });
      // ligações internas dos equipamentos de rede
      objs.forEach((o) => {
        if (!RE() || !RE().ehEquipRede(o.tipo)) return;
        const sp = RE().especificar(o.tipo); if (!sp) return;
        const ligado = RE().garantirRede(o).ligado !== false && o.rede && o.rede.ligado !== false && (!window.InfraRede || !map.eletrica || !map.eletrica.ativo || InfraRede.energizado(map, o).ok);   // [162ª] com a simulação elétrica ligada, o switch precisa da tomada do cômodo energizada
        (sp.portas || []).forEach((q) => {
          if (q.tipo !== 'rj45' && q.tipo !== 'keystone' && q.tipo !== 'sfp') return;
          if (sp.familia === 'patchpanel' || sp.familia === 'tomada') liga(o.id + ':p' + q.n, o.id + ':p' + q.n + ':tras', 0, 1e9);   // passivo
          else if ((sp.familia === 'switch' || sp.familia === 'ap') && ligado) liga(o.id + '#', o.id + ':p' + q.n, 0, +(o.rede && o.rede.velocidadeMbps) || 1000);
        });
        if (sp.familia === 'ap' && ligado) adj.set(o.id + '#', adj.get(o.id + '#') || []);
      });
      // computadores/impressoras: porta física ↔ núcleo (com a placa ativa); Wi-Fi ↔ AP ligado mais próximo (≤ 25 m, mesmo andar)
      const aps = objs.filter((o) => RE() && RE().ehAP && RE().ehAP(o.tipo) && RE().garantirRede(o).ligado !== false);
      this.hosts(map).forEach((o) => {
        const ifs = this.interfaces(map, o), pts = S().portas(o);
        ifs.forEach((f) => {
          if (f.porta) { const pt = pts.find((q) => q.id === f.porta); if (pt && pt.ativa !== false) liga(o.id + '#', o.id + ':' + f.porta, 0, f.mbps); }
          else { const ap = aps.filter((a) => (a.piso || 0) === (o.piso || 0)).map((a) => ({ a, d: Math.hypot(a.x - o.x, a.y - o.y) })).filter((x) => x.d <= 25).sort((x, y) => x.d - y.d)[0]; if (ap) liga(o.id + '#', ap.a.id + '#', ap.d, Math.min(f.mbps, ap.d < 8 ? 1200 : ap.d < 16 ? 600 : 150), { wifi: true }); }
        });
      });
      return adj;
    },
    /** BFS a partir de `inicio`: devolve Map(no → { ant, comp, mbps, saltos }). Não atravessa núcleos de outros computadores (eles não roteiam). */
    _bfs(adj, inicio) {
      const vis = new Map([[inicio, { ant: null, comp: 0, mbps: 1e9, saltos: 0 }]]), fila = [inicio];
      while (fila.length) {
        const no = fila.shift(), info = vis.get(no);
        if (no !== inicio && /#$/.test(no) && !this._ehComutador(no)) continue;
        (adj.get(no) || []).forEach((e) => { if (vis.has(e.para)) return; vis.set(e.para, { ant: no, comp: info.comp + e.comp, mbps: Math.min(info.mbps, e.mbps), saltos: info.saltos + (/#$/.test(e.para) ? 1 : 0), aresta: e }); fila.push(e.para); });
      }
      return vis;
    },
    _ehComutador(no) {
      const id = no.slice(0, -1), map = S().mapaAtivo(); if (!map) return false; const c = this._ctx(map);   /* [213ª] índice id → objeto por tarefa (antes: find em todos os objetos para cada nó da BFS) */
      if (!c.porId) c.porId = new Map((map.objects || []).map((x) => [x.id, x])); const o = c.porId.get(id); return !!(o && RE() && RE().ehEquipRede(o.tipo));
    },

    /** [244ª] Comprimento do CANAL (cabos até o 1º switch) por uma busca que PARA no primeiro switch — usada para filtrar, entre centenas
     *  de PCs, os poucos que podem ter canal > 100 m antes do estado completo (a busca completa percorre a rede inteira a partir de cada
     *  PC: no campus, 668 buscas a cada verificação dos chamados, ~1,4 s de travada). Mesmo critério do estado: menos saltos, depois o menor
     *  comprimento. Devolve null se não alcança switch nenhum. */
    canalRapido(map, o) {
      map = map || S().mapaAtivo(); if (!map || !o) return null; const c = this._ctx(map); if (!c.canal) c.canal = new Map(); if (c.canal.has(o.id)) return c.canal.get(o.id);
      const adj = this.grafo(map), ini = o.id + '#', vis = new Map([[ini, { comp: 0, saltos: 0 }]]), fila = [ini]; let melhor = null;
      while (fila.length) {
        const no = fila.shift(), inf = vis.get(no);
        if (no !== ini && /#$/.test(no)) { if (this._ehComutador(no)) { if (!melhor || inf.saltos < melhor.saltos || (inf.saltos === melhor.saltos && inf.comp < melhor.comp)) melhor = inf; } continue; }   /* não atravessa switches nem outros PCs */
        (adj.get(no) || []).forEach((e) => { if (vis.has(e.para)) return; vis.set(e.para, { comp: inf.comp + e.comp, saltos: inf.saltos + (/#$/.test(e.para) ? 1 : 0) }); fila.push(e.para); });
      }
      const r = melhor ? Math.round(melhor.comp * 10) / 10 : null; c.canal.set(o.id, r); return r;
    },
    /** Estado de rede de um aparelho (o que o ipconfig/ifconfig mostra). */
    estado(map, o) {
      map = map || S().mapaAtivo(); if (!o) return this._estadoReal(map, o); const c = this._ctx(map);   /* [213ª] memo por tarefa */
      if (!c.est.has(o.id)) c.est.set(o.id, this._estadoReal(map, o)); return c.est.get(o.id);
    },
    _estadoReal(map, o) {
      const lan = this.lan(map), cl = S().classeDe(o.tipo);
      const cfg = cl === 'impressora' ? (window.PrinterEngine ? PrinterEngine.rede(o) : {}) : cl === 'infra' ? InfraRede.rede(o) : S().redeDe(o);   // [162ª]
      const adj = this.grafo(map), vis = this._bfs(adj, o.id + '#');
      // switch com saída (uplink) alcançável? comprimento do CANAL = cabos até o 1º switch do caminho
      let uplink = null, canal = null;
      vis.forEach((inf, no) => {
        if (!/#$/.test(no) || no === o.id + '#') return; const cx = this._ctx(map); if (!cx.porId) cx.porId = new Map((map.objects || []).map((x) => [x.id, x])); const eq = cx.porId.get(no.slice(0, -1)); if (!eq || !RE() || !RE().ehEquipRede(eq.tipo)) return;
        if (!canal || inf.saltos < canal.saltos || (inf.saltos === canal.saltos && inf.comp < canal.comp)) canal = Object.assign({ eq }, inf);
        if (eq.rede && eq.rede.uplink === false) return; if (!uplink || inf.comp < uplink.comp) uplink = Object.assign({ eq }, inf);
      });
      const ifs = this.interfaces(map, o), wifi = canal && this._viaWifi(vis, canal);
      const compCanal = canal ? canal.comp : 0;
      // desempenho: elo mais fraco; atenuação perto do limite (90–100 m → 100 Mb/s); acima de 100 m perde pacotes; acima de 110 m o link cai
      let mbps = canal ? canal.mbps : 0, perda = 0, linkOk = !!canal;
      if (canal && !wifi) { if (compCanal > 110) { linkOk = false; mbps = 0; perda = 100; } else if (compCanal > 100) { perda = Math.round(30 + (compCanal - 100) * 6); mbps = Math.min(mbps, 10); } else if (compCanal > 90) mbps = Math.min(mbps, 100); else if (compCanal > 55) mbps = Math.min(mbps, 2500); }
      const ativo = this.ativo(map, o);
      const out = { link: linkOk, ativo, canalM: Math.round(compCanal * 10) / 10, mbps, perda, uplink: !!(linkOk && uplink), via: canal ? (canal.eq.nome || canal.eq.tipo) : null, wifi: !!wifi, interfaces: ifs, hostname: cfg.hostname, mac: cfg.mac, modo: cfg.modo || 'estatico', dhcpServidor: null };
      if ((cfg.modo || 'estatico') === 'dhcp') {
        if (out.uplink) { const ip = this._lease(map, cfg.mac); Object.assign(out, { ip, mascara: lan.mascara, gateway: lan.gateway, dns: lan.dns, dhcpServidor: lan.dhcp, status: 'Conectado via DHCP' }); }
        else { const h = ip2n(cfg.mac.replace(/:/g, '').slice(-4).padStart(8, '0')) & 0xfeff; Object.assign(out, { ip: '169.254.' + ((h >> 8) % 254 + 1) + '.' + ((h & 255) % 254 + 1), mascara: '255.255.0.0', gateway: '', dns: '', status: linkOk ? 'Sem conectividade (DHCP não respondeu)' : 'Cabo de rede desconectado' }); }
      } else Object.assign(out, { ip: cfg.ip, mascara: cfg.mascara, gateway: cfg.gateway, dns: cfg.dns, status: !linkOk ? 'Cabo de rede desconectado' : !ipValido(cfg.ip) ? 'IP estático inválido' : 'Conectado (IP estático)' });
      if (!linkOk) out.mbps = 0;
      return out;
    },
    _viaWifi(vis, alvo) { let no = alvo.eq.id + '#', g = 0; while (no && g++ < 200) { const i = vis.get(no); if (!i) return false; if (i.aresta && i.aresta.cabo && i.aresta.cabo.wifi) return true; no = i.ant; } return false; },
    _lease(map, mac) {
      const lan = this.lan(map), L = lan.leases; if (L[mac]) return L[mac];
      const usados = new Set(Object.values(L)); for (let i = lan.faixa[0]; i <= lan.faixa[1]; i++) { const ip = '192.168.1.' + i; if (!usados.has(ip)) { L[mac] = ip; if (S() && S().salvar) S().salvar(map); return ip; } }
      return '192.168.1.254';
    },
    /** [213ª] Host (≠ o) com o IP `ip`: primeiro os de IP estático igual (configuração, sem BFS); depois os de DHCP. */
    _porIp(map, o, ip) {
      const cfgDe = (h) => { const cl = S().classeDe(h.tipo); try { return (cl === 'impressora' ? (window.PrinterEngine ? PrinterEngine.rede(h) : {}) : cl === 'infra' ? InfraRede.rede(h) : S().redeDe(h)) || {}; } catch (e) { return {}; } };
      const hs = this.hosts(map).filter((h) => h.id !== o.id), dhcp = [];
      for (const h of hs) { const c = cfgDe(h); if ((c.modo || 'estatico') === 'dhcp') { dhcp.push(h); continue; } if (c.ip === ip) { const e = this.estado(map, h); if (e.ip === ip) return { o: h, e }; } }
      for (const h of dhcp) { const e = this.estado(map, h); if (e.ip === ip) return { o: h, e }; }
      return null;
    },
    /** Lista de quem responde por IP (computadores e impressoras) com o estado atual. */
    tabela(map) { return this.hosts(map).map((o) => ({ o, e: this.estado(map, o) })); },
    /** ping de `o` para `ip`: { ok, tempos[], perda, motivo, nome }. */
    ping(map, o, ip) {
      map = map || S().mapaAtivo(); const lan = this.lan(map), eu = this.estado(map, o);
      if (!ipValido(ip)) return { ok: false, motivo: 'A solicitação de ping não pôde encontrar o host ' + ip + '.' };
      if (ip === '127.0.0.1' || ip === eu.ip) return { ok: true, tempos: [0, 0, 0, 0], perda: 0, nome: eu.hostname };
      if (!eu.link) return { ok: false, motivo: 'Falha geral (cabo de rede desconectado ou rompido).' };
      if (!eu.ip || /^169\.254/.test(eu.ip)) return { ok: false, motivo: 'Sem endereço IP válido (DHCP não respondeu).' };
      const jitter = (b) => [0, 1, 2, 3].map((i) => Math.max(1, Math.round(b + ((i * 37) % 5) * 0.4)));
      const comPerda = (r) => { if (eu.perda) { r.perda = Math.min(100, eu.perda); r.tempos = r.tempos.map((t, i) => (i * 25 < r.perda ? null : t)); } return r; };
      if (ip === lan.gateway) return eu.uplink && mesmaRede(eu.ip, lan.gateway, eu.mascara) ? comPerda({ ok: true, tempos: jitter(1), perda: 0, nome: 'gateway' }) : { ok: false, motivo: 'Esgotado o tempo limite do pedido (sem rota até o gateway).' };
      if (ip === lan.dhcp) return eu.uplink && eu.gateway === lan.gateway ? comPerda({ ok: true, tempos: jitter(14), perda: 0, nome: 'servidor DHCP remoto' }) : { ok: false, motivo: eu.uplink ? 'Host de destino inacessível (gateway não configurado).' : 'Esgotado o tempo limite do pedido.' };
      const alvo = this._porIp(map, o, ip);   /* [213ª] só calcula o estado de quem pode ter esse IP (antes: a tabela inteira) */
      if (!alvo) return { ok: false, motivo: mesmaRede(eu.ip, ip, eu.mascara) ? 'Esgotado o tempo limite do pedido.' : (eu.uplink ? 'Esgotado o tempo limite do pedido.' : 'Host de destino inacessível.') };
      if (!alvo.e.ativo) return { ok: false, motivo: 'Esgotado o tempo limite do pedido (' + (alvo.o.nome || 'destino') + ' está desligado).' };
      const vis = this._bfs(this.grafo(map), o.id + '#'), cam = vis.get(alvo.o.id + '#');
      if (!cam) return { ok: false, motivo: 'Esgotado o tempo limite do pedido (sem caminho físico: cabo solto ou switch desligado).' };
      if (!mesmaRede(eu.ip, ip, eu.mascara) && !(eu.gateway && alvo.e.gateway && eu.uplink && alvo.e.uplink)) return { ok: false, motivo: 'Host de destino inacessível (outra sub-rede e sem gateway).' };
      if (!alvo.e.link) return { ok: false, motivo: 'Esgotado o tempo limite do pedido.' };
      const base = 1 + cam.saltos * 0.4 + cam.comp * 0.01 + (alvo.e.wifi || eu.wifi ? 3 : 0);
      const r = comPerda({ ok: true, tempos: jitter(base), perda: 0, nome: alvo.e.hostname });
      if (alvo.e.perda) { r.perda = Math.max(r.perda, alvo.e.perda); }
      return r;
    },
    /** O computador `o` alcança o aparelho `alvo` (ex.: impressora de rede)? */
    alcanca(map, o, alvo) { const ip = this.estado(map, alvo).ip; const r = this.ping(map, o, ip); return r.ok && (r.perda || 0) < 100; },
    velTexto(mbps) { return !mbps ? 'desconectado' : mbps >= 1000 ? (mbps / 1000).toString().replace('.', ',') + ' Gbps' : mbps + ' Mbps'; },
  };
  window.NetworkManager = NM;
})();
