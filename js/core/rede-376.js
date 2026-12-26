/* =====================================================================================================================
 * js/core/rede-376.js — [376ª] REGISTRO DE ENDEREÇOS MAC, WI-FI DOS CELULARES E PÁGINA DO ACCESS POINT (window.Rede376, window.RegistroMAC376)
 *
 * Pedido (trechos literais):
 *  • "se tiver alguma rede disponível por um objeto AP no cenário, deve ser possível conectar nela. Poder acessar o AP, pelo endereço IP dele."
 *  • "Todos os dispositivos do app (catalogação-itens) devem ter endereço MAC únicos. Crie um registrador para isso para que possa ser
 *    adicionado à lista e consultado."
 *  • "Não deve ser necessário ter um cabo ligado no AP [...] uma coisa é o sinal do AP e outra coisa é o acesso a internet ou acesso à rede."
 *
 * Causas: cada módulo inventava o próprio MAC a partir do id (um só por aparelho, mesmo com duas placas), e copiar um objeto com o MAC gravado
 * criava dois iguais; Access Point e celular não tinham MAC nem IP; o navegador só procurava entre computadores, impressoras e câmeras.
 *
 * Como funciona:
 *  • RegistroMAC376 percorre os aparelhos do mapa na ordem em que foram criados. O primeiro fica com o MAC que tem; quem repetir ganha outro,
 *    sempre o mesmo para o mesmo aparelho. Os endereços automáticos são "administrados localmente" (2º dígito 2, 6, A ou E), a faixa que o
 *    padrão IEEE 802 reserva para endereços que não são de fábrica: nunca coincidem com o de um fabricante de verdade.
 *    Um endereço escrito à mão fica em map.macs376.fixos; aparelhos que não estão no mapa entram em map.macs376.manuais.
 *  • Rede376.varrer(map, x, y, piso) = redes que alcançam o ponto: potência de cada rádio, perda por distância e por parede atravessada.
 *  • Rede376.conexao(map, celular) = Access Point em uso (obj.celular.wifi), enquanto o sinal alcança.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.Rede376) return;
  const S = () => window.PCSim, NM = () => window.NetworkManager, RE = () => window.RedeEquip;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const mapa = () => (S() && S().mapaAtivo && S().mapaAtivo()) || (window.MapView && MapView._map) || null;
  const ehCel = (o) => !!o && o.tipo === 'smartphone', ehAP = (o) => !!(o && RE() && RE().ehAP(o.tipo));
  const salvar = (m) => { try { S().salvar(m); } catch (e) { try { DB.saveMap(m); } catch (er) { /* ignora */ } } if (NM()) NM()._memo = null; };

  /* ═════════════════════════ registro de MAC ═════════════════════════ */
  const hash = (s, h) => { h = h || 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; };
  const hx = (n) => (n & 255).toString(16).padStart(2, '0').toUpperCase();
  const macAuto = (id, pre) => { const a = hash(id), b = hash('m' + id, 5381); return [pre || '02', hx(a >>> 24), hx(a >>> 16), hx(a >>> 8), hx(a), hx(b)].join(':'); };
  const normal = (t) => { const h = String(t || '').replace(/[^0-9a-f]/gi, '').toUpperCase(); return h.length === 12 ? h.match(/../g).join(':') : ''; };
  const PRE = { computador: '02', infra: '3C', impressora: '00', rede: '06', ap: '0A', celular: 'DA', outro: '0E' };
  /* prefixos (OUI) usados no app, todos de fabricantes fictícios */
  const FAB = { '02': 'Vitral Computadores', '3C': 'Sentinela Eletrônica', '00': 'Impresso Máquinas', '06': 'Malha Redes', '0A': 'Malha Redes (Wi-Fi)', DA: 'Ipê Celulares', '0E': 'Casa Conectada' };
  const LIGADOS = /^(console-jogos|smart-?tv|tv-receptor|robo|totem|relogio-ponto|telefone-ip)/;
  const original = {};
  const Reg = {
    _c: null,
    dados(m) { m.macs376 = m.macs376 || {}; m.macs376.fixos = m.macs376.fixos || {}; m.macs376.manuais = m.macs376.manuais || []; return m.macs376; },
    invalidar() { Reg._c = null; if (NM()) NM()._memo = null; },
    /* interfaces de cada aparelho: [{ f (chave), nome, mac }] com o MAC que o módulo dele já usava como primeiro */
    _brutas(m, o) {
      const cl = S() ? S().classeDe(o.tipo) : null, ifs = (k) => { try { return k.interfaces(m, o) || []; } catch (e) { return []; } };
      if (ehCel(o)) return [{ f: 'wlan0', nome: 'Wi-Fi', mac: macAuto(o.id, PRE.celular), g: 'celular' }, { f: 'bt', nome: 'Bluetooth', mac: macAuto(o.id + '|bt', PRE.celular), g: 'celular' }];
      if (ehAP(o)) return [{ f: 'lan', nome: 'Porta de rede (LAN)', mac: macAuto(o.id, PRE.ap), g: 'ap' }, { f: 'bss', nome: 'Rádio Wi-Fi (BSSID)', mac: macAuto(o.id + '|bss', PRE.ap), g: 'ap' }];
      if (RE() && RE().ehEquipRede(o.tipo)) { const fam = (RE().REDE_CATALOGO.TIPOS[o.tipo] || {}).familia; return fam === 'switch' || fam === 'storage' || fam === 'nobreak' ? [{ f: 'base', nome: fam === 'switch' ? 'Gerência do switch' : 'Placa de rede', mac: macAuto(o.id, PRE.rede), g: 'rede' }] : []; }
      if (cl === 'desktop' || cl === 'notebook') { const p = original.pc.call(S(), o).mac, l = ifs(NM()); return (l.length ? l : [{ id: 'eth0', nome: 'Ethernet' }]).map((x, i) => ({ f: x.id, nome: x.nome, mac: i ? macAuto(o.id + '|' + x.id, PRE.computador) : p, g: 'computador' })); }
      if (cl === 'impressora' && window.PrinterEngine) { const p = original.imp.call(PrinterEngine, o).mac, l = ifs(NM()); return (l.length ? l : [{ id: 'eth0', nome: 'Rede' }]).map((x, i) => ({ f: x.id, nome: x.nome, mac: i ? macAuto(o.id + '|' + x.id, PRE.impressora) : p, g: 'impressora' })); }
      if (cl === 'infra' && window.InfraRede) return [{ f: 'eth0', nome: 'Ethernet', mac: original.inf.call(InfraRede, o).mac, g: 'infra' }];
      if (LIGADOS.test(o.tipo) && !/crt|tubo/.test(o.modelo || '')) return [{ f: 'wlan0', nome: 'Wi-Fi', mac: macAuto(o.id, PRE.outro), g: 'outro' }];
      return [];
    },
    _idx(m) {
      const sig = (m.objects || []).length, ag = performance.now(); if (Reg._c && Reg._c.m === m && Reg._c.sig === sig && ag - Reg._c.t < 5000) return Reg._c;
      if (Reg._fazendo) return null; Reg._fazendo = true;
      const D = m.macs376 || {}, fixos = D.fixos || {}, por = new Map(), dono = new Map(), linhas = [], rep = [];
      try {
        /* 1º os escritos à mão (mandam); depois os aparelhos na ordem do mapa */
        (D.manuais || []).forEach((x) => { dono.set(x.mac, x); linhas.push({ mac: x.mac, nome: x.nome, tipo: x.tipo || 'outro', iface: x.iface || '', origem: 'cadastrado', manual: x, obs: x.obs || '' }); });
        const ids = new Set((m.objects || []).map((o) => o.id)); Object.keys(fixos).forEach((k) => { if (ids.has(k.slice(0, k.lastIndexOf('|')))) dono.set(fixos[k], k); });
        (m.objects || []).forEach((o) => {
          const l = Reg._brutas(m, o); if (!l.length) return; const reg = {};
          l.forEach((x) => { const k = o.id + '|' + x.f; let mac = fixos[k] || normal(x.mac), org = fixos[k] ? 'definido' : 'automático';
            if (!fixos[k] && (!mac || dono.has(mac))) { if (mac) rep.push({ o, mac }); let n = 0; do { mac = macAuto(k + '#' + (++n), PRE[x.g]); } while (dono.has(mac)); org = 'trocado (repetido)'; }
            dono.set(mac, k); reg[x.f] = mac; linhas.push({ mac, o, nome: o.nome || (RE() && RE().ehEquipRede(o.tipo) ? RE().especificar(o.tipo).rotulo : null) || rotulo(o), tipo: x.g, f: x.f, iface: x.nome, origem: org }); });
          reg._1 = reg[l[0].f]; por.set(o.id, reg);
        });
      } finally { Reg._fazendo = false; }
      return (Reg._c = { m, sig, t: ag, por, dono, linhas, rep });
    },
    /** MAC do aparelho (interface opcional: 'eth0', 'wlan0', 'bss'…). */
    de(o, f, m) { m = m || mapa(); const c = m && Reg._idx(m), r = c && c.por.get(o.id); if (r) return (f && r[f]) || r._1; return macAuto(o.id + (f ? '|' + f : ''), PRE[ehCel(o) ? 'celular' : 'outro']); },
    lista(m) { m = m || mapa(); return m ? Reg._idx(m).linhas : []; },
    quem(mac, m) { mac = normal(mac); return Reg.lista(m).find((x) => x.mac === mac) || null; },
    novo(pre) { const m = mapa(); let k; do { k = [pre || PRE.outro].concat([...Array(5)].map(() => hx(Math.random() * 256))).join(':'); } while (m && Reg._idx(m).dono.has(k)); return k; },
    validar(mac, exceto, m) { const n = normal(mac); if (!n) return { ok: false, motivo: 'Um MAC tem 12 dígitos hexadecimais (0 a 9 e A a F), como 02:1A:2B:3C:4D:5E.' }; if (parseInt(n.slice(0, 2), 16) & 1) return { ok: false, motivo: 'O primeiro par é ímpar: esse endereço é de grupo (multicast), não de um aparelho.' }; const q = Reg.quem(n, m); if (q && q !== exceto) return { ok: false, motivo: 'Este endereço já é de "' + q.nome + '".' }; return { ok: true, mac: n }; },
    definir(l, mac) { const m = mapa(), v = Reg.validar(mac, l, m); if (!v.ok) return v; const D = Reg.dados(m); if (l.manual) l.manual.mac = v.mac; else D.fixos[l.o.id + '|' + l.f] = v.mac; Reg.invalidar(); salvar(m); return v; },
    automatico(l) { const m = mapa(); if (l.o) delete Reg.dados(m).fixos[l.o.id + '|' + l.f]; Reg.invalidar(); salvar(m); },
    adicionar(d) { const m = mapa(); if (!m) return { ok: false, motivo: 'Abra um mapa primeiro.' }; const v = Reg.validar(d.mac || Reg.novo(), null, m); if (!v.ok) return v; Reg.dados(m).manuais.push({ mac: v.mac, nome: d.nome || 'Dispositivo', tipo: d.tipo || 'outro', iface: d.iface || '', obs: d.obs || '' }); Reg.invalidar(); salvar(m); return v; },
    remover(l) { const m = mapa(), D = Reg.dados(m); D.manuais = D.manuais.filter((x) => x !== l.manual); Reg.invalidar(); salvar(m); },
    fabricante(mac) { return FAB[mac.slice(0, 2)] || (parseInt(mac.slice(0, 2), 16) & 2 ? 'endereço local' : 'não identificado'); },
    csv() { return '\ufeff' + [['mac', 'dispositivo', 'tipo', 'interface', 'ip', 'fabricante', 'origem', 'observacao']].concat(Reg.lista().map((l) => [l.mac, l.nome, NOMES[l.tipo] || l.tipo, l.iface, ipDe(l), Reg.fabricante(l.mac), l.origem, l.obs || ''])).map((r) => r.map((x) => '"' + String(x == null ? '' : x).replace(/"/g, '""') + '"').join(';')).join('\r\n'); },
  };
  const NOMES = { computador: 'Computador', infra: 'Câmera, catraca ou servidor', impressora: 'Impressora', rede: 'Switch ou equipamento de rack', ap: 'Access Point', celular: 'Celular', outro: 'Outro' };
  const rotulo = (o) => { try { const R = window.ObjDet && ObjDet.REG && ObjDet.REG[o.tipo]; return (R && R.rotulo) || String(o.tipo).replace(/[_-]+/g, ' '); } catch (e) { return o.tipo; } };
  function ipDe(l) { const m = mapa(), o = l.o; if (!o || !m || !NM()) return ''; if (ehAP(o)) return l.f === 'lan' ? Rede.ipAP(m, o) : ''; if (l.f === 'bt' || l.f === 'base') return ''; const cl = S().classeDe(o.tipo); if (!cl && !ehCel(o)) return ''; try { const e = NM().estado(m, o); return e.ip || ''; } catch (e) { return ''; } }
  /* os módulos de rede passam a perguntar o MAC ao registro */
  function ligarOrigens() {
    if (!original.pc && S() && S().redeDe) { original.pc = S().redeDe; S().redeDe = function (o) { const r = original.pc.apply(this, arguments); if (!Reg._fazendo && o && o.id) r.mac = ehCel(o) ? Reg.de(o, 'wlan0') : macDe(o, r.mac); return r; }; }
    if (!original.inf && window.InfraRede) { original.inf = InfraRede.rede; InfraRede.rede = function (o) { const r = original.inf.apply(this, arguments); if (!Reg._fazendo && o && o.id) r.mac = macDe(o, r.mac); return r; }; }
    if (!original.imp && window.PrinterEngine) { original.imp = PrinterEngine.rede; PrinterEngine.rede = function (o) { const r = original.imp.apply(this, arguments); if (!Reg._fazendo && o && o.id) r.mac = macDe(o, r.mac); return r; }; }
    /* o celular usa os programas dos PCs: para eles, teclado, mouse e som já vêm no aparelho */
    if (S() && S().perifericosDe && !S()._cel376) { S()._cel376 = true; const p0 = S().perifericosDe; S().perifericosDe = function (m, o) { if (ehCel(o)) return { teclado: true, mouse: true, som: true, pendrives: [], impressorasUsb: [], embutidos: true }; return p0.apply(this, arguments); }; const e0 = S().estadoDe; S().estadoDe = function (m, o) { if (ehCel(o)) return { fase: 'desktop', so: 'win', classe: 'notebook', hasPower: true, ligado: true, videoAtivo: true }; return e0.apply(this, arguments); }; }
  }
  const macDe = (o, atual) => { const m = mapa(), c = m && Reg._idx(m), r = c && c.por.get(o.id); return r ? r._1 : normal(atual) || atual; };

  /* ═════════════════════════ Wi-Fi ═════════════════════════ */
  const BANDAS = { '2.4GHz': { rot: '2,4 GHz', p1: 40, par: 4, mb: 150 }, '5GHz': { rot: '5 GHz', p1: 47, par: 7, mb: 600 }, '6GHz': { rot: '6 GHz', p1: 48.5, par: 8.5, mb: 1200 } };
  const cruza = (ax, ay, bx, by, w) => { const d = (bx - ax) * (w.y2 - w.y1) - (by - ay) * (w.x2 - w.x1); if (Math.abs(d) < 1e-9) return false; const t = ((w.x1 - ax) * (w.y2 - w.y1) - (w.y1 - ay) * (w.x2 - w.x1)) / d, u = ((w.x1 - ax) * (by - ay) - (w.y1 - ay) * (bx - ax)) / d; return t > 0 && t < 1 && u > 0 && u < 1; };
  const andarEf = (o) => (window.Mapping && Mapping.andarEfetivo ? Mapping.andarEfetivo(o) : o.piso || 0);   /* [378ª] nos prédios de peças o andar está em `edificio.andar` */
  const pos = new Map();   /* celular na mão: acompanha quem o carrega (só enquanto está aberto; nada é gravado) */
  const Rede = {
    BANDAS, _pos: pos,
    cfgAP(o) { if (RE()) RE().garantirRede(o); const r = o.rede = o.rede || {}, w = Object.assign({ ssid: '', seguranca: 'aberta', senha: '', oculto: false, admin: 'admin', senhaAdmin: 'admin' }, r.wifi376 || {}); if (!w.ssid) w.ssid = 'Rede ' + Reg.de(o, 'bss').replace(/:/g, '').slice(-4); return w; },
    gravarAP(o, p) { const m = mapa(); S().paraTodos(o.id, (x) => { x.rede = Object.assign({}, x.rede || {}); x.rede.wifi376 = Object.assign({}, x.rede.wifi376 || {}, p); }); salvar(m); },
    /** IP do Access Point: o escolhido na página dele ou o primeiro livre entre .2 e .60. */
    ipAP(m, o) {
      const w = (o.rede && o.rede.wifi376) || {}; if (w.ip) return w.ip;
      const us = new Set(); (m.objects || []).forEach((x) => { const a = x.rede && x.rede.wifi376 && x.rede.wifi376.ip; if (a) us.add(a); if (x.rede && x.rede.ip) us.add(x.rede.ip); if (x.impressora && x.impressora.ip) us.add(x.impressora.ip); if (x.pc && x.pc.rede && x.pc.rede.ip) us.add(x.pc.rede.ip); });
      let n = 2; while (n < 60 && us.has('192.168.1.' + n)) n++; const ip = '192.168.1.' + n; o.rede = o.rede || {}; o.rede.wifi376 = Object.assign({}, o.rede.wifi376 || {}, { ip }); return ip;
    },
    ligadoAP(m, o) { if (!o.rede || o.rede.ligado === false) return false; return !(window.InfraRede && m.eletrica && m.eletrica.ativo) || InfraRede.energizado(m, o).ok; },
    aps(m) { return ((m && m.objects) || []).filter(ehAP); },
    saida(m, ap) { if (!NM()) return false; const g = NM().grafo(m), v = NM()._bfs(g, ap.id + '#'), ids = new Map((m.objects || []).map((x) => [x.id, x])); let ok = false; v.forEach((i, no) => { if (ok || !/#$/.test(no)) return; const e = ids.get(no.slice(0, -1)); if (e && RE().ehEquipRede(e.tipo) && !RE().ehAP(e.tipo) && !(e.rede && e.rede.uplink === false)) ok = true; }); return ok; },
    apPorIp(m, ip) { const o = Rede.aps(m).find((a) => Rede.ipAP(m, a) === ip); if (!o) return null; const lig = Rede.ligadoAP(m, o); return { o, ap376: true, e: { ip, ativo: lig, link: lig, uplink: lig && Rede.saida(m, o), wifi: false, perda: 0, mascara: '255.255.255.0', gateway: NM().lan(m).gateway, hostname: Rede.cfgAP(o).ssid, mac: Reg.de(o, 'lan', m) } }; },
    posDe(o) { return pos.get(o.id) || { x: o.x, y: o.y, piso: andarEf(o) }; },
    sinalDe(m, ap, p) {
      const c = (ap.rede && ap.rede.ap) || {}, B = BANDAS[c.frequencia] || BANDAS['5GHz'], tx = 10 * Math.log10((c.potenciaW > 0 ? c.potenciaW : 0.5) * 1000);
      const dz = Math.abs(andarEf(ap) - andarEf(p)), d = Math.max(1, Math.hypot(ap.x - p.x, ap.y - p.y, dz * 3)); let n = 0;
      (m.walls || []).forEach((w) => { if ((window.Mapping && Mapping.noAndarDe ? Mapping.noAndarDe(w, p) : (w.piso || 0) === (p.piso || 0)) && cruza(p.x, p.y, ap.x, ap.y, w)) n++; });
      const dBm = Math.round(tx - 22 - B.p1 - 26 * Math.log10(d) - n * B.par - dz * 15 + 20); return { dBm: Math.min(-28, dBm), d, paredes: n, banda: B.rot, mbps: B.mb };
    },
    barras: (dBm) => (dBm > -60 ? 4 : dBm > -68 ? 3 : dBm > -76 ? 2 : dBm > -86 ? 1 : 0),
    /** Redes que alcançam o ponto, da mais forte para a mais fraca. */
    varrer(m, p) { if (!m || !RE()) return []; return Rede.aps(m).filter((a) => Rede.ligadoAP(m, a)).map((a) => { const s = Rede.sinalDe(m, a, p), w = Rede.cfgAP(a); return Object.assign(s, { ap: a, ssid: w.ssid, seguranca: w.seguranca, oculto: w.oculto, bssid: Reg.de(a, 'bss', m), barras: Rede.barras(s.dBm) }); }).filter((x) => x.barras > 0).sort((a, b) => b.dBm - a.dBm); },
    conexao(m, o) {
      const c = o.celular || {}, w = c.wifi || {}; if (c.aviao && !w.noAviao) return null; if (w.ligado === false || !w.ap) return null;
      const a = (m.objects || []).find((x) => x.id === w.ap); if (!a || !ehAP(a) || !Rede.ligadoAP(m, a)) return null; const s = Rede.sinalDe(m, a, Rede.posDe(o)), b = Rede.barras(s.dBm); if (!b) return null;
      const cfg = Rede.cfgAP(a); if (cfg.seguranca !== 'aberta' && (w.senhas || {})[cfg.ssid] !== cfg.senha) return null;
      return { ap: a, d: s.d, dBm: s.dBm, barras: b, banda: s.banda, mbps: Math.max(6, Math.round(s.mbps * [0, 0.12, 0.35, 0.7, 1][b])), ssid: cfg.ssid };
    },
    /** Quem está ligado neste Access Point agora. */
    clientes(m, ap) {
      const out = []; if (!NM()) return out; const viz = NM().grafo(m).get(ap.id + '#') || [];
      viz.forEach((e) => { if (!e.cabo || !e.cabo.wifi) return; const o = (m.objects || []).find((x) => x.id + '#' === e.para); if (!o || !NM().ativo(m, o)) return; const s = Rede.sinalDe(m, ap, Rede.posDe(o)); out.push({ o, nome: o.nome || rotulo(o), mac: Reg.de(o, 'wlan0', m), ip: NM().estado(m, o).ip, dBm: s.dBm }); }); return out;
    },

    /* página de administração (http://<ip do AP>) — a mesma no navegador dos PCs e do celular */
    montarPagina(raiz, quem) { raiz.querySelectorAll('[data-ap376]').forEach((el) => { if (!el._ap) { el._ap = true; pagina(el, el.dataset.ap376, quem); } }); },
  };

  const CSSP = '.ap376{font:14px system-ui,sans-serif;color:#1e293b;background:#eef2f7;min-height:100%;box-sizing:border-box}.ap376 *{box-sizing:border-box}.ap376 header{background:#0f4c81;color:#fff;padding:12px 16px;display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}.ap376 header b{font-size:16px}.ap376 nav{display:flex;background:#0b3a63;overflow-x:auto}.ap376 nav button{border:0;background:none;color:#cbd5e1;padding:10px 14px;font:inherit;cursor:pointer;white-space:nowrap}.ap376 nav button.on{color:#fff;box-shadow:inset 0 -3px #38bdf8}.ap376 main{padding:14px;max-width:720px;margin:0 auto}.ap376 .cx{background:#fff;border:1px solid #d5dde7;border-radius:8px;padding:12px 14px;margin-bottom:12px}.ap376 .cx h3{margin:0 0 8px;font-size:15px}.ap376 .l{display:flex;justify-content:space-between;gap:12px;padding:6px 0;border-bottom:1px solid #eef2f7;align-items:center}.ap376 .l span:first-child{color:#64748b}.ap376 input,.ap376 select{font:inherit;padding:7px 9px;border:1px solid #b6c2d1;border-radius:6px;min-width:0;width:min(230px,58%);background:#fff;color:#111}.ap376 input[type=checkbox]{width:auto}.ap376 .b{border:0;border-radius:6px;background:#0f4c81;color:#fff;padding:9px 16px;font:inherit;cursor:pointer}.ap376 .b.s{background:#64748b}.ap376 .m{color:#64748b;font-size:12.5px}.ap376 table{width:100%;border-collapse:collapse;font-size:13px}.ap376 th,.ap376 td{text-align:left;padding:6px 4px;border-bottom:1px solid #e5eaf1;overflow-wrap:anywhere}.ap376 .av{padding:8px 10px;border-radius:6px;background:#dcfce7;color:#14532d;margin-bottom:10px}.ap376 .av.e{background:#fee2e2;color:#7f1d1d}';
  const sessao = new Set();
  function pagina(el, id, quem) {
    let aba = 'estado', msg = null; const ob = () => (mapa().objects || []).find((o) => o.id === id), lin = (a, b) => '<div class="l"><span>' + a + '</span><b>' + b + '</b></div>', cp = (a, h) => '<label class="l"><span>' + a + '</span>' + h + '</label>';
    const des = () => {
      const m = mapa(), o = ob(); if (!o) { el.innerHTML = '<p style="padding:20px">O aparelho saiu do mapa.</p>'; return; }
      const w = Rede.cfgAP(o), ip = Rede.ipAP(m, o), r = (o.rede && o.rede.ap) || {}, dentro = sessao.has(quem + '|' + id), up = Rede.saida(m, o);
      let h = '<style>' + CSSP + '</style><div class="ap376"><header><b>📡 ' + esc(o.nome || 'Access Point') + '</b><span class="m" style="color:#cbd5e1">' + esc(ip) + ' · AP-WF6</span></header>';
      if (!dentro) h += '<main><form class="cx" data-ent><h3>Entrar na administração</h3>' + (msg ? '<div class="av e">' + esc(msg) + '</div>' : '') + cp('Usuário', '<input name="u" autocomplete="off" value="admin">') + cp('Senha', '<input name="s" type="password" autocomplete="off">') + '<p class="m">De fábrica, usuário e senha são "admin" (escrito na etiqueta de baixo do aparelho). Troque na aba Sistema.</p><button class="b">Entrar</button></form></main>';
      else {
        h += '<nav>' + [['estado', 'Estado'], ['wifi', 'Rede sem fio'], ['cli', 'Conectados'], ['lan', 'Rede local'], ['sis', 'Sistema']].map((a) => '<button type="button" data-aba="' + a[0] + '" class="' + (a[0] === aba ? 'on' : '') + '">' + a[1] + '</button>').join('') + '</nav><main>' + (msg ? '<div class="av">' + esc(msg) + '</div>' : '');
        if (aba === 'estado') h += '<div class="cx"><h3>Estado</h3>' + lin('Rede (SSID)', esc(w.ssid)) + lin('Segurança', w.seguranca === 'aberta' ? 'Aberta' : 'WPA2, com senha') + lin('Faixa', BANDAS[r.frequencia] ? BANDAS[r.frequencia].rot : '5 GHz') + lin('Cabo de rede', up ? '🟢 ligado a um switch com saída' : '🟠 sem saída: o sinal existe, mas não há internet') + lin('Aparelhos conectados', Rede.clientes(m, o).length) + lin('MAC da porta', Reg.de(o, 'lan', m)) + lin('BSSID (rádio)', Reg.de(o, 'bss', m)) + '</div>';
        else if (aba === 'wifi') h += '<form class="cx" data-wifi><h3>Rede sem fio</h3>' + cp('Nome (SSID)', '<input name="ssid" maxlength="32" value="' + esc(w.ssid) + '">') + cp('Faixa', '<select name="fx">' + Object.keys(BANDAS).map((k) => '<option value="' + k + '"' + (k === (r.frequencia || '5GHz') ? ' selected' : '') + '>' + BANDAS[k].rot + '</option>').join('') + '</select>') + cp('Segurança', '<select name="sg"><option value="aberta">Aberta (sem senha)</option><option value="wpa2"' + (w.seguranca !== 'aberta' ? ' selected' : '') + '>WPA2</option></select>') + cp('Senha (8 ou mais)', '<input name="pw" maxlength="63" value="' + esc(w.senha) + '"' + (w.seguranca === 'aberta' ? ' disabled style="opacity:.45"' : '') + '>') + cp('Esconder o nome da rede', '<input type="checkbox" name="oc"' + (w.oculto ? ' checked' : '') + '>') + '<p class="m">Ao trocar a senha, quem estiver conectado precisa entrar de novo.</p><button class="b">Salvar</button></form>';
        else if (aba === 'cli') { const l = Rede.clientes(m, o); h += '<div class="cx"><h3>Aparelhos conectados</h3>' + (l.length ? '<table><tr><th>Aparelho</th><th>IP</th><th>MAC</th><th>Sinal</th></tr>' + l.map((c) => '<tr><td>' + esc(c.nome) + '</td><td>' + esc(c.ip) + '</td><td>' + c.mac + '</td><td>' + c.dBm + ' dBm</td></tr>').join('') + '</table>' : '<p class="m">Nenhum aparelho conectado agora.</p>') + '</div>'; }
        else if (aba === 'lan') h += '<form class="cx" data-lan><h3>Rede local</h3>' + cp('Endereço IP deste aparelho', '<input name="ip" value="' + esc(ip) + '">') + lin('Máscara', '255.255.255.0') + lin('Roteador (gateway)', NM().lan(m).gateway) + lin('Endereços entregues (DHCP)', '192.168.1.' + NM().lan(m).faixa.join(' a .')) + '<p class="m">Depois de salvar, abra a página pelo endereço novo.</p><button class="b">Salvar</button></form>';
        else h += '<form class="cx" data-sis><h3>Senha da administração</h3>' + cp('Nova senha', '<input name="s" type="password">') + '<button class="b">Trocar</button></form><div class="cx"><h3>Aparelho</h3><button type="button" class="b s" data-sair>Sair da administração</button></div>';
        h += '</main>';
      }
      el.innerHTML = h + '</div>'; msg = null; const q = (s) => el.querySelector(s), ao = (s, fn) => { const f = q(s); if (f) f.addEventListener('submit', (e) => { e.preventDefault(); e.stopPropagation(); fn(f.elements); }); };
      ao('[data-ent]', (f) => { if (f.u.value.trim() === w.admin && f.s.value === w.senhaAdmin) sessao.add(quem + '|' + id); else msg = 'Usuário ou senha não conferem.'; des(); });
      ao('[data-wifi]', (f) => { const sg = f.sg.value, pw = f.pw.value; if (!f.ssid.value.trim()) { msg = 'Dê um nome à rede.'; des(); return; } if (sg !== 'aberta' && pw.length < 8) { msg = 'A senha WPA2 precisa de 8 caracteres ou mais. Nada foi alterado.'; des(); return; } S().paraTodos(id, (x) => { x.rede.ap = Object.assign({}, x.rede.ap || {}, { frequencia: f.fx.value }); }); Rede.gravarAP(o, { ssid: f.ssid.value.trim(), seguranca: sg, senha: sg === 'aberta' ? '' : pw, oculto: f.oc.checked }); msg = 'Rede sem fio atualizada.'; des(); });
      ao('[data-lan]', (f) => { const n = f.ip.value.trim(), outro = NM().ipValido(n) && (Rede.aps(m).some((a) => a.id !== id && Rede.ipAP(m, a) === n) || Object.values(NM().lan(m).leases).includes(n) || n === NM().lan(m).gateway); if (!NM().ipValido(n) || !/^192\.168\.1\./.test(n)) msg = 'Use um endereço da rede 192.168.1.x. Nada foi alterado.'; else if (outro) msg = 'Este endereço já está em uso. Nada foi alterado.'; else { Rede.gravarAP(o, { ip: n }); msg = 'Endereço trocado para ' + n + '.'; } des(); });
      ao('[data-sis]', (f) => { if (f.s.value.length < 4) msg = 'Use 4 caracteres ou mais.'; else { Rede.gravarAP(o, { senhaAdmin: f.s.value }); msg = 'Senha trocada.'; } des(); });
      const sg = q('select[name=sg]'); if (sg) sg.onchange = () => { const i = q('input[name=pw]'); i.disabled = sg.value === 'aberta'; i.style.opacity = i.disabled ? '.45' : ''; };
      el.querySelectorAll('[data-aba]').forEach((b) => { b.onclick = (e) => { e.stopPropagation(); aba = b.dataset.aba; des(); }; }); if (q('[data-sair]')) q('[data-sair]').onclick = () => { sessao.delete(quem + '|' + id); des(); };
    };
    des();
  }

  /* ═════════════════════════ janela do registro ═════════════════════════ */
  const CSSJ = '.mac376{position:fixed;left:50%;top:70px;transform:translateX(-50%);width:min(900px,96vw);height:min(620px,82vh);z-index:9000;display:flex;flex-direction:column;background:var(--panel,#1b212b);color:var(--text,#e5e7eb);border:1px solid var(--border,#3a4250);border-radius:10px;box-shadow:0 12px 40px rgba(0,0,0,.5);font:13px system-ui,sans-serif}.mac376 *{box-sizing:border-box}.mac376>header{display:flex;align-items:center;gap:8px;padding:9px 12px;border-bottom:1px solid var(--border,#3a4250);cursor:move;touch-action:none;user-select:none}.mac376>header b{flex:1;font-size:14px}';
  const CSSC = '.mc376{display:flex;flex-direction:column;flex:1;min-height:0;font:13px system-ui,sans-serif}.mc376 *{box-sizing:border-box}.mc376 .mcfr{display:flex;gap:6px;padding:8px 10px;flex-wrap:wrap;align-items:center}.mc376 input,.mc376 select,.mc376 button{font:inherit;color:inherit;background:rgba(128,140,160,.14);border:1px solid rgba(128,140,160,.45);border-radius:6px;padding:5px 9px;min-width:0}.mc376 select option{color:#111;background:#fff}.mc376 button{cursor:pointer}.mc376 button:hover{background:rgba(59,130,246,.28)}.mc376 .tb{flex:1;overflow:auto;padding:0 10px 10px;min-height:0}.mc376 table{width:100%;border-collapse:collapse}.mc376 th{position:sticky;top:0;background:var(--mcf,#1b212b);text-align:left;padding:6px;border-bottom:1px solid rgba(128,140,160,.5);z-index:1}.mc376 td{padding:5px 6px;border-bottom:1px solid rgba(128,140,160,.2);vertical-align:top}.mc376 td.k{font-family:ui-monospace,Consolas,monospace;white-space:nowrap}.mc376 .m{opacity:.7;font-size:12px}.mc376 .av{color:#f59e0b;padding:0 10px 6px;min-height:0}';
  /** Conteúdo do registro num elemento qualquer (janela do app, programa do PC simulado e app do celular). */
  function montar(el, opc) {
    opc = opc || {}; const st = { q: '', t: '', ad: false, ed: null, av: '' }; const c = document.createElement('div'); c.className = 'mc376'; el.appendChild(c); if (opc.fundo) c.style.setProperty('--mcf', opc.fundo);
    c.innerHTML = '<style>' + CSSC + '</style><div class="mcfr"><input data-q type="search" placeholder="Procurar MAC, nome, IP ou fabricante" style="flex:1 1 200px"><select data-t><option value="">Todos os tipos</option>' + Object.keys(NOMES).map((k) => '<option value="' + k + '">' + NOMES[k] + '</option>').join('') + '</select><button type="button" data-novo>➕ Adicionar</button><button type="button" data-csv>⬇ CSV</button></div><div data-form></div><div class="av" data-av></div><div class="tb" data-tb></div>';
    const q = (s) => c.querySelector(s), t = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    let L = [];
    const des = () => {
      L = Reg.lista(); const cr = Reg._c && Reg._c.rep.length, b = t(st.q), bm = b.replace(/[^0-9a-f]/g, '');
      const v = L.filter((l) => (!st.t || l.tipo === st.t) && (!b || t(l.nome + ' ' + l.mac + ' ' + ipDe(l) + ' ' + l.iface + ' ' + Reg.fabricante(l.mac) + ' ' + (l.obs || '')).includes(b) || (bm.length > 3 && bm.length === b.replace(/[:\-. ]/g, '').length && l.mac.replace(/:/g, '').toLowerCase().includes(bm))));
      q('[data-tb]').innerHTML = !mapa() ? '<p>Abra um mapa para ver os aparelhos dele.</p>' : v.length ? '<table><tr><th>Endereço MAC</th><th>Dispositivo</th><th>Interface</th><th>IP</th>' + (opc.estreito ? '' : '<th>Fabricante</th><th>Origem</th>') + '<th></th></tr>' + v.slice(0, 400).map((l) => { const i = L.indexOf(l); return st.ed === i ? '<tr><td colspan="' + (opc.estreito ? 5 : 7) + '"><b>' + esc(l.nome) + '</b> <input data-mac value="' + l.mac + '" maxlength="17" style="width:160px;font-family:monospace"> <button data-ok="' + i + '">Salvar</button> ' + (l.o ? '<button data-auto="' + i + '">Voltar ao automático</button> ' : '<button data-rem="' + i + '">Remover</button> ') + '<button data-can>Cancelar</button></td></tr>' : '<tr><td class="k">' + l.mac + '</td><td>' + esc(l.nome) + '<div class="m">' + (NOMES[l.tipo] || esc(l.tipo)) + (l.obs ? ' · ' + esc(l.obs) : '') + '</div></td><td>' + esc(l.iface) + '</td><td>' + esc(ipDe(l)) + '</td>' + (opc.estreito ? '' : '<td>' + esc(Reg.fabricante(l.mac)) + '</td><td>' + l.origem + '</td>') + '<td style="white-space:nowrap"><button data-ed="' + i + '" title="Trocar o endereço">✎</button>' + (l.o && !opc.semIr ? ' <button data-ir="' + i + '" title="Mostrar no mapa">📍</button>' : '') + '</td></tr>'; }).join('') + '</table><p class="m">' + v.length + ' de ' + L.length + ' endereços' + (v.length > 400 ? ' (mostrando 400; use a busca)' : '') + (cr ? ' · ' + cr + ' repetido(s) encontrado(s) e trocado(s)' : ' · nenhum repetido') + '</p>' : '<p>Nenhum aparelho com esse filtro.</p>';
      q('[data-av]').textContent = st.av; st.av = '';
      q('[data-form]').innerHTML = st.ad ? '<form class="mcfr" style="border-top:1px solid rgba(128,140,160,.3);border-bottom:1px solid rgba(128,140,160,.3)"><input name="nome" placeholder="Nome do dispositivo" required style="flex:1 1 150px"><select name="tipo">' + Object.keys(NOMES).map((k) => '<option value="' + k + '"' + (k === 'outro' ? ' selected' : '') + '>' + NOMES[k] + '</option>').join('') + '</select><input name="mac" value="' + Reg.novo() + '" maxlength="17" style="width:160px;font-family:monospace" title="Já vem um endereço livre; troque se quiser"><input name="obs" placeholder="Observação" style="flex:1 1 120px"><button>Adicionar à lista</button></form>' : '';
      const f = q('[data-form] form'); if (f) f.onsubmit = (e) => { e.preventDefault(); const r = Reg.adicionar({ nome: f.nome.value.trim(), tipo: f.tipo.value, mac: f.mac.value, obs: f.obs.value.trim() }); if (r.ok) st.ad = false; else { st.av = r.motivo; q('[data-av]').textContent = r.motivo; st.av = ''; return; } des(); };
    };
    q('[data-q]').oninput = (e) => { st.q = e.target.value; st.ed = null; des(); }; q('[data-t]').onchange = (e) => { st.t = e.target.value; des(); };
    c.addEventListener('keydown', (e) => e.stopPropagation());
    c.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
      if (d.novo != null) { st.ad = !st.ad; des(); } else if (d.csv != null) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([Reg.csv()], { type: 'text/csv' })); a.download = 'enderecos-mac.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
      else if (d.ed) { st.ed = +d.ed; des(); } else if (d.can != null) { st.ed = null; des(); } else if (d.ok) { const r = Reg.definir(L[+d.ok], c.querySelector('[data-mac]').value); if (r.ok) st.ed = null; else st.av = r.motivo; des(); }
      else if (d.auto) { Reg.automatico(L[+d.auto]); st.ed = null; des(); } else if (d.rem) { Reg.remover(L[+d.rem]); st.ed = null; des(); }
      else if (d.ir) { const l = L[+d.ir], o = l.o; try { const v = window.View3D && View3D._container && View3D._container.offsetParent && View3D, B = window.BuscaGeral340, h = +o.altura || 0.3, ent = { kind: 'object', id: o.id, x: +o.x, z: +o.y, y: +o.elevacao || 0, alt: h, raio: Math.max(+o.largura || 0.3, +o.profundidade || 0.3) / 2 }; if (B) { if (v) B.irPara3D(v, ent); else B.irPara2D(window.MapView, ent); } } catch (er) { console.warn('[RegistroMAC376]', er); } if (window.Utils) Utils.toast('📍 ' + l.nome + ': x ' + (+o.x).toFixed(1).replace('.', ',') + ' m, y ' + (+o.y).toFixed(1).replace('.', ',') + ' m, andar ' + (o.piso || 0)); }
    });
    des(); return { atualizar: des };
  }
  Reg.montar = montar;
  Reg.abrir = function () {
    let j = document.querySelector('.mac376'); if (j) { if (window.Utils) Utils.bringToFront(j); return j; }
    j = document.createElement('div'); j.className = 'mac376'; j.innerHTML = '<style>' + CSSJ + '</style><header><b>🏷️ Registro de endereços MAC</b><button type="button" class="btn sm" data-x aria-label="Fechar">✕</button></header>'; document.body.appendChild(j); montar(j, { estreito: innerWidth < 620 });
    const h = j.querySelector('header'); let a = null; h.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = j.getBoundingClientRect(); j.style.transform = 'none'; j.style.left = r.left + 'px'; j.style.top = r.top + 'px'; a = { x: e.clientX - r.left, y: e.clientY - r.top }; try { h.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ } });
    h.addEventListener('pointermove', (e) => { if (a) { j.style.left = Math.max(80 - j.offsetWidth, Math.min(innerWidth - 80, e.clientX - a.x)) + 'px'; j.style.top = Math.max(0, Math.min(innerHeight - 40, e.clientY - a.y)) + 'px'; } }); ['pointerup', 'pointercancel'].forEach((n) => h.addEventListener(n, () => { a = null; }));
    j.querySelector('[data-x]').onclick = () => { if (window.Utils) Utils.releaseFront(j); j.remove(); }; if (window.Utils && Utils.bringToFront) Utils.bringToFront(j); return j;
  };

  function instalar() {
    ligarOrigens();
    if (window.OSComum && OSComum.registrarApp && !Reg._app) { Reg._app = true; OSComum.registrarApp('macs376', { titulo: 'Registro de MAC', icone: '🏷️', w: 820, h: 480, render(c) { c.style.cssText += ';display:flex;flex-direction:column;padding:0'; montar(c, { semIr: true, fundo: '#fff' }); } }); }
    const MV = window.MapView;
    if (MV && Array.isArray(MV.PTOOLS) && !MV.PTOOLS.some((t) => t.id === 'macs376')) {
      MV.PTOOLS.push({ id: 'macs376', icon: '🏷️', label: 'Endereços MAC', title: 'Registro de endereços MAC: todos os aparelhos de rede do mapa, com busca, troca de endereço e cadastro de aparelhos que não estão no mapa.' });
      if (typeof MV._setPTool === 'function') { const s0 = MV._setPTool; MV._setPTool = function (tool) { if (tool === 'macs376') { Reg.abrir(); return; } return s0.apply(this, arguments); }; }
    }
  }
  window.Rede376 = Rede; window.RegistroMAC376 = Reg;
  instalar(); document.addEventListener('DOMContentLoaded', instalar); setTimeout(instalar, 1500);
})();
