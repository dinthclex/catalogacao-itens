/* =====================================================================================================================
 * js/bios/bios-pc-377.js — [377ª rodada, lote 10] A BIOS NOS PCS SIMULADOS (window.BiosPC377)
 *
 * Pedido literal: "Sobre o sistema simulado de PCs, faça uma sistemática de BIOS. [...] Implemente a navegação, o tipo de letra, mesmo a
 * resolução usada. Implemente algum jeito de se poder acessar a BIOS, ao iniciar um PC."
 * Situação anterior: a tela de testes dizia "Pressione DEL para configurar · F11 menu de boot", mas nenhuma tecla fazia nada.
 *
 *  • ENTRAR: DEL ou F2 (F11 ou F12 = menu de partida) enquanto o PC inicia, em "Acessar o PC"; botões embaixo da tela (celular); "⚙️ BIOS" nas
 *    propriedades do PC (abre numa janela, também pelo mapa 2D) e na tela PC; "Reiniciar e abrir a BIOS" no menu Iniciar do sistema; no terminal,
 *    shutdown /r /fw e systemctl reboot --firmware-setup.
 *  • FASE 'bios' na máquina de estados do PCSim: o PC fica parado nela até sair da BIOS. A tela do monitor no 3D mostra a mesma imagem.
 *  • VALE NO PC (obj.pc.bios): discos SATA desligados somem da partida; USB desligada tira teclado, mouse, pendrives e impressoras USB; som e rede
 *    da placa; ordem de partida e menu de partida (disco, DVD, pendrive com sistema, rede); senha; partida rápida e logotipo; "quando a energia
 *    voltar"; aviso de gabinete aberto. "Limpar a CMOS" volta tudo ao padrão (como tirar a pilha).
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.BiosPC377 || !window.BiosSim377) return;
  const B = window.BiosSim377, S = () => window.PCSim, VID = 'pc_tela350'; const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, tipo, ms) => { if (window.Utils && Utils.toast) Utils.toast(t, { type: tipo || 'info', duration: ms || 2600 }); };
  /* no mapa os testes aparecem antes do logotipo e o PC volta sozinho quando a energia volta, como já era; o resto é o padrão das fotos */
  const PAD = { quiet: 'Disabled', acLoss: 'Last State' };
  const M = new Map();   /* pcId → Partida */
  const cfg = (pc) => (pc && pc.pc && pc.pc.bios) || null;
  const val = (pc, id) => { const c = cfg(pc); return c && c.v && c.v[id] != null ? c.v[id] : null; };   /* só o que foi mudado */
  const modeloPadrao = (pc) => { if (S().classeDe(pc.tipo) === 'notebook') return 'ciano'; try { const C = window.PCCatalogo, mb = C.get('placaMae', S().dadosPC(pc).pecas.placaMae); if (mb && /^(SDRAM|DDR|EDO|FPM)$/.test(mb.ram)) return 'colunas'; } catch (e) { /* ignora */ } return 'classica'; };
  const modelo = (pc) => { const c = cfg(pc); return c && B.MODELOS[c.modelo] ? c.modelo : modeloPadrao(pc); };
  const dadosDe = (pc) => Object.assign({}, cfg(pc), { modelo: modelo(pc) });
  function gravar(id, d) { S().gravarPC(id, { bios: d }, { rebuild: false }); if (id === VID && window.TelaPC350) TelaPC350.salvarAgora(); }

  // ═════════════════════════════════════════ o hardware do PC, como a BIOS mostra ═════════════════════════════════════════
  const semPar = (s) => String(s || '').replace(/\s*\(.*$/, '').replace(/,$/, '').trim();
  const hx = (id) => { let h = 2166136261; for (const c of String(id)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; } return h; };
  const pentesDe = (n) => (n <= 2 ? ['DIMM_A1', 'DIMM_B1'] : ['DIMM_A1', 'DIMM_A2', 'DIMM_B1', 'DIMM_B2', 'DIMM_C1', 'DIMM_C2', 'DIMM_D1', 'DIMM_D2']);
  function hwDe(pc) {
    const P = S(), C = window.PCCatalogo, map = P.mapaAtivo(), nb = P.classeDe(pc.tipo) === 'notebook', h = { serie: hx(pc.id).toString(16).toUpperCase().padStart(8, '0'), rpm: 1450, tCpu: 44, tSis: 34, xmpMhz: 0, usb: [] };
    try { h.mac = P.redeDe(pc).mac.replace(/:/g, '-'); } catch (e) { h.mac = ''; }
    try { const pf = P.perifericosDe(map, pc, true); h.teclado = pf.teclado; h.mouse = pf.mouse; h.usb = pf.pendrives.map((o) => { let n = o.nome || 'Pendrive'; try { const b = window.Midia364 && Midia364.dados(o); if (b && b.nome) n = b.nome; } catch (e) { /* ignora */ } return { id: 'usb_' + String(o.id).replace(/-/g, '_'), nome: semPar(n).slice(0, 26), obj: o.id }; }); } catch (e) { h.usb = []; }
    if (nb) return Object.assign(h, { placa: 'OB-NB14', cpu: { fab: '\u00cdcone', nome: 'V5-1240P', freq: 1.7, turbo: 4.4, nucleos: 12, threads: 16, l1: 1088, l2: 9216, l3: 12288, multi: 17 }, memMB: 16384, memTipo: 'DDR4', memMhz: 3200, pentes: [{ slot: 'DIMM_A1', mb: 8192, nome: 'DDR4' }, { slot: 'DIMM_B1', mb: 8192, nome: 'DDR4' }], discos: [null, null], nvme: [{ vendor: 'Sans\u00e3o SSD NVMe 512GB', tam: '512GB' }], cooler: true, aberto: false });
    const d = P.dadosPC(pc), p = d.pecas, mb = C.get('placaMae', p.placaMae) || {}, cpu = C.get('cpu', p.cpu), rams = p.ram.map((k) => (k ? C.get('ram', k) : null)), tem = rams.filter(Boolean);
    h.placa = mb.rotulo ? semPar(mb.rotulo) : 'OB-000'; if (cpu) { const r = semPar(cpu.rotulo).split(' '), fab = r.shift(), nome = (cpu.id === 'cpu_v5_650' ? 'V5 CPU 650' : r.join(' ').replace(/ [\d,]+ GHz$/, '')), bus = cpu.socket === 'S-1156' ? 0.1333 : cpu.base < 3 && cpu.nucleos <= 2 ? 0.2 : 0.1, novo = cpu.nucleos > 4; h.cpu = { fab, nome, freq: cpu.base, turbo: cpu.boost || cpu.base, nucleos: cpu.nucleos, threads: cpu.threads || cpu.nucleos, l1: cpu.nucleos * 64, l2: cpu.nucleos * (novo ? 1024 : 256), l3: cpu.nucleos * (novo ? 2048 : 2048), multi: Math.round(cpu.base / bus) }; } else h.cpu = null;
    const jed = { DDR4: 3200, DDR5: 5600 }, mts = tem.length ? Math.min(...tem.map((r) => r.mts)) : 0, tipo = (tem[0] || {}).tipo || mb.ram || ''; h.memMB = Math.round(tem.reduce((a, r) => a + r.gb, 0) * 1024); h.memTipo = tipo; h.memMhz = jed[tipo] && mts > jed[tipo] ? jed[tipo] : mts; if (jed[tipo] && mts > jed[tipo]) h.xmpMhz = mts;
    const ns = pentesDe(mb.slotsRam || p.ram.length); h.pentes = ns.slice(0, Math.max(mb.slotsRam || 2, p.ram.length)).map((s, i) => ({ slot: s, mb: rams[i] ? rams[i].gb * 1024 : 0, nome: rams[i] ? rams[i].tipo : '' }));
    const cabo = d.cabosInternos.sata !== false, gb = (it) => (it.gb >= 1000 ? it.gb / 1000 + 'TB' : it.gb + 'GB'), nome = (it) => { let n = semPar(it.rotulo).replace(/ [23],5".*$/, '').replace(/ (NVMe|SATA|M\.2) ?.*$/, '').replace(/ com dissipador.*$/, ''); if (/^(SSD|HD)$/.test(n)) n = n + ' ' + (it.tipo === 'nvme' ? 'NVMe' : 'SATA'); if (!/\d ?[TG]B/.test(n)) n += ' ' + gb(it); return n.replace(/ ([TG]B)/, '$1').slice(0, 24); };
    const L = p.sata.map((k) => (k && cabo ? C.get('armaz', k) : null)).map((it) => (it ? { tipo: 'Hard Disk', vendor: nome(it), tam: gb(it), dma: 'SATA 6 Gb/s' } : null)); (p.optico || []).forEach((k) => { const it = k && C.get('optico', k); if (it) { const i = L.indexOf(null), q = { tipo: 'ATAPI CDROM', vendor: it.marcaTexto || 'DVD', dma: 'Ultra DMA-5' }; if (i >= 0) L[i] = q; else L.push(q); } }); while (L.length < Math.min(6, Math.max(2, mb.sata || 4))) L.push(null); h.discos = L.slice(0, 6);
    h.nvme = p.m2.filter(Boolean).map((k) => C.get('armaz', k)).filter(Boolean).map((it) => ({ vendor: nome(it), tam: gb(it) })); h.cooler = !!p.cooler; h.aberto = !!d.tampaAberta; if (!p.cooler) h.rpm = 0; h.video = p.gpu ? 'placa' : 'integrado'; return h;
  }

  // ═════════════════════════════════════════ a partida de cada PC ═════════════════════════════════════════
  /** o que a BIOS desliga: USB (teclado, mouse, pendrives, impressoras) e áudio da placa-mãe */
  function filtraPer(pc, r) { const b = cfg(pc); if (!b || !b.v) return r; if (b.v.usb === 'Disabled') { r.pendrives = []; r.impressorasUsb = []; if (!r.embutidos) { r.teclado = r.mouse = false; r.som = false; } } if (b.v.audio === 'Disabled') r.som = false; return r; }
  /** rede da placa-mãe desligada na BIOS: sem link, a não ser que haja outra placa de rede ou Wi-Fi */
  function semRede(o, e) { if (!o || e.wifi || val(o, 'lan') !== 'Disabled') return e; let outra = false; try { outra = (S().dadosPC(o).pecas.nic || []).some(Boolean); } catch (x) { outra = false; } return outra ? e : Object.assign({}, e, { link: false, uplink: false, ip: '', mbps: 0, canalM: 0, via: null, gateway: '', dns: '', status: 'Placa de rede desligada na BIOS' }); }
  const FASES = { post: 1, logo: 1, bios: 1, erroPost: 1, semDisco: 1, superaquecido: 1 };
  const obj = (id) => S().obj(id), rt = (id) => S().rt[id];
  function nova(id) {
    return new B.Partida({ externo: true, padrao: PAD, hw: () => { const o = obj(id); return o ? hwDe(o) : {}; }, dados: () => { const o = obj(id); return o ? dadosDe(o) : {}; }, aoGravar: (d) => gravar(id, d),
      aoReiniciar: (i) => { const r = rt(id); if (!r) return; r.fase = 'post'; r.t0 = performance.now(); r.pede377 = null; r.disp377 = (i && i.bootar) || null; r.senhaOk377 = false; const p = M.get(id); if (p) p._t = r.t0; S().atualizar(null, { forcar: true }); },
      aoBoot: (d, p) => { const r = rt(id); if (!r) return false; r.senhaOk377 = true; r.disp377 = p && p.escolhido && d ? d.id : r.disp377; r.pxe377 = !d || r.pxe377 || (p && p.fila && p._foiPxe); r.fase = 'logo'; r.t0 = performance.now() - S().DUR.logo - 1; if (p) { p.estado = 'logo'; p._t = r.t0; } setTimeout(() => S().atualizar(null, { forcar: true }), 0); return true; } });
  }
  function maq(id) { let p = M.get(id); if (!p) { if (M.size > 12) { for (const [k] of M) if ((rt(k) || {}).fase !== 'bios') { M.delete(k); break; } } p = nova(id); p._t = null; M.set(id, p); } return p; }
  const motivos = (id) => { const o = obj(id), e = o && S().estadoDe(S().mapaAtivo(), o); return ((e && e.motivos) || []).slice(0, 6); };
  const ativa = (p) => !!(p && (p.ses || p.estado === 'setup' || p.estado === 'menu' || p.estado === 'senha' || p.estado === 'pxe' || p.estado === 'travada')), zerar = (p) => { p.ses = null; p.pede = null; p.estado = 'post'; p._t = null; };
  /** a Partida acompanha a fase do PCSim (quem conta o tempo dos testes é ele); quando ela abre a BIOS, a fase do PC vira 'bios' */
  function sinc(p, id) {
    const r = rt(id) || {}, f = r.fase; if (f === 'bios' || !FASES[f]) return p; if (ativa(p) && (f === 'post' || f === 'logo')) { r.fase = 'bios'; r.t0 = performance.now(); return p; } const ch = f + r.t0; if (p._t === ch) return p; p._t = ch;
    if (f === 'post') { const pe = p.pede, tp = p.tPede; p.ligar(); if (pe && performance.now() - tp < 3000) { p.pede = pe; p.tPede = tp; } p.t0 = r.t0; } else if (f === 'logo') { p.estado = 'logo'; p.t0 = r.t0; p.ses = null; } else if (f === 'semDisco') p.parar('semDisco'); else p.parar('erro', f === 'superaquecido' ? ['CPU Over Temperature Error!'].concat(motivos(id)) : motivos(id)); return p;
  }

  // ═════════════════════════════════════════ ganchos no PCSim ═════════════════════════════════════════
  function ganchos() {
    const P = S(); if (!P || P._bios377 || !P._ses || !P._m364) return !!(P && P._bios377); P._bios377 = true;
    const chk0 = P.checkSystemFunctionality; P.checkSystemFunctionality = function (map, o) { const c = chk0.apply(this, arguments), b = cfg(o); if (!b || !c || c.temDisco !== true || (!b.ordem && !(b.v && b.v.sata === 'Disabled'))) return c; try { const L = B.partidaDe(dadosDe(o), hwDe(o), PAD); if (!L.some((d) => d.cls === 'hd')) return Object.assign({}, c, { temDisco: false }); } catch (e) { /* ignora */ } return c; };
    const per0 = P.perifericosDe; P.perifericosDe = function (map, pc, cru) { const r = per0.call(this, map, pc); return cru ? r : filtraPer(pc, r); };
    const av = P._avancar; P._avancar = function (o, r, chk, agora) {
      const id = o.id, b = cfg(o);
      if (b && b.v && b.v.acLoss) energia(o, r, chk, b.v.acLoss);
      if (r.fase === 'desligado') { if (r.senhaOk377 || r.disp377) { r.senhaOk377 = false; r.disp377 = null; } if (ativa(M.get(id))) zerar(M.get(id)); return av.call(this, o, r, chk, agora); }
      if (r.fase === 'bios') { const p = M.get(id); if (!p) { r.fase = 'post'; r.t0 = agora; } else if (!p._visto || agora - p._visto > 400) p.quadro(agora); return; }   /* sem ninguém olhando, a partida continua andando */
      const f0 = r.fase, t0 = r.t0;
      if ((f0 === 'post' || f0 === 'logo') && r.pede377) { const pe = r.pede377; r.pede377 = null; const p = sinc(maq(id), id); p.pedir(pe); }
      const p = M.get(id); if (ativa(p) && (f0 === 'post' || f0 === 'logo')) { r.fase = 'bios'; r.t0 = agora; return; }
      if (p && p.pede && (f0 === 'post' || f0 === 'logo')) {
        const pc = S().classeDe(o.tipo) === 'notebook' ? null : S().dadosPC(o).pecas; if (pc && (!pc.cpu || !pc.ram.some(Boolean) || !pc.placaMae)) { p.pede = null; } else { sinc(p, id); if (agora - p.tPede > 660) { p.quadro(agora); if (p.ses || p.estado === 'senha' || p.estado === 'menu') { r.fase = 'bios'; r.t0 = agora; } } return; }
      }
      if (f0 === 'logo' && agora - r.t0 > this.DUR.logo) { const q = decidir(o, r, agora); if (q === 'parou') return; if (q === 'semDisco') chk = Object.assign({}, chk, { temDisco: false }); }
      av.call(this, o, r, chk, agora);
      if (f0 === 'post' && r.fase === 'logo' && b && b.v && b.v.quick === 'Disabled' && agora - t0 < 4300) { r.fase = 'post'; r.t0 = t0; }
    };
    const rei = P.reiniciar; P.reiniciar = function (id) { const r = this.rt[id]; if (r) { r.senhaOk377 = false; r.disp377 = null; r.pxe377 = false; } const p = M.get(id); if (p) zerar(p); return rei.apply(this, arguments); };
    const NM = window.NetworkManager; if (NM && NM._estadoReal) { const e0 = NM._estadoReal; NM._estadoReal = function (map, o) { return semRede(o, e0.apply(this, arguments)); }; }
    return true;
  }
  /** "AC Power Loss": o que fazer quando a energia volta */
  function energia(o, r, chk, modo) {
    const on = !!(o.pc && o.pc.ligado); if (!chk.hasPower) { r.semE377 = true; if (on) r.on377 = true; return; } if (!r.semE377) return; r.semE377 = false; const era = r.on377; r.on377 = false;
    if (modo === 'Power Off' && on) { r.fase = 'desligado'; r.t0 = performance.now(); setTimeout(() => S().gravarPC(o.id, { ligado: false }, { rebuild: false }), 0); } else if (modo === 'Power On' && !on) setTimeout(() => S().gravarPC(o.id, { ligado: true }, { rebuild: false }), 0); return era;
  }
  /** fim do logotipo: senha e dispositivo. '' = segue como antes; 'parou' = a BIOS assumiu a tela; 'semDisco' */
  function decidir(o, r, agora) {
    const b = cfg(o); if (!b && !r.disp377) return ''; const id = o.id, v = (b && b.v) || {};
    if (!r.senhaOk377 && b && (b.senhaU || b.senhaS) && (v.senhaQuando === 'Always' || v.senhaQuando === 'System')) { const p = sinc(maq(id), id); p._ler(); p._senha('boot'); r.fase = 'bios'; r.t0 = agora; return 'parou'; }
    if ((!b || !b.ordem) && !r.disp377) return ''; const L = B.partidaDe(dadosDe(o), hwDe(o), PAD, false), T = r.disp377 ? B.partidaDe(dadosDe(o), hwDe(o), PAD, true) : L, alvo = r.disp377 && T.find((x) => x.id === r.disp377), ord = alvo ? [alvo].concat(L.filter((x) => x.id !== alvo.id)) : L; let mid = null; try { mid = window.Midia364 && Midia364.midiaBoot(o); } catch (e) { mid = null; }
    for (const d of ord) {
      if (d.id === 'pxe') { if (r.pxe377) continue; r.pxe377 = true; const p = sinc(maq(id), id); p._ler(); p.fila = []; p.estado = 'pxe'; p.t0 = agora; r.fase = 'bios'; r.t0 = agora; return 'parou'; }
      if (d.cls === 'hd') { r.bootDecisao364 = 'disco'; r.pxe377 = false; return ''; }
      if (mid && ((d.cls === 'cd' && mid.onde !== 'pendrive') || (d.cls === 'usb' && mid.onde === 'pendrive'))) { r.bootDecisao364 = 'midia'; r.pxe377 = false; return ''; }
    }
    r.bootDecisao364 = 'disco'; r.pxe377 = false; return 'semDisco';
  }

  // ═════════════════════════════════════════ entrar, teclas e telas ═════════════════════════════════════════
  /** liga ou reinicia o PC e abre a BIOS (ou 'menu' = menu de partida) */
  function entrar(id, q) {
    ganchos(); if (id === VID) { if (window.TelaPC350 && TelaPC350.bios) TelaPC350.bios(q); return true; }
    const P = S(), o = obj(id); if (!o) return false; P.atualizar(null, { forcar: true }); const r = P.rt[id] || (P.rt[id] = { fase: 'desligado', t0: performance.now() });
    if (r.fase === 'desligado') { if (!(o.pc && o.pc.ligado)) P.alternarEnergia(id); r.pede377 = q || 'setup'; P.atualizar(null, { forcar: true }); if (r.fase === 'desligado') { const c = P.checkSystemFunctionality(P.mapaAtivo(), obj(id)) || {}; r.pede377 = null; toast('\u26a0\ufe0f ' + (o.nome || 'PC') + ' não ligou: ' + ((c.motivos || [])[0] || 'confira o cabo de força') + '.', 'error', 3600); return false; } return true; }
    if ((r.fase === 'post' || r.fase === 'logo') && !(M.get(id) || {}).pede) { r.pede377 = q || 'setup'; P.atualizar(null, { forcar: true }); return true; }
    if (r.fase === 'bios') return true; P.reiniciar(id); (P.rt[id] || r).pede377 = q || 'setup'; P.atualizar(null, { forcar: true }); return true;
  }
  let _avT = 0;
  /** tecla para a BIOS ou para a partida; devolve true se foi usada */
  function tecla(id, k, ev, fisica) {
    const r = rt(id) || {}, f = r.fase; if (!FASES[f]) return false; if (f === 'superaquecido') return false; const parada = f === 'semDisco' || f === 'erroPost', usa = f === 'bios' || parada || /^(Delete|F2|F8|F11|F12|Tab)$/.test(k); if (!usa) return false;
    if (parada && /^(Escape|Shift|Control|Alt|Meta|CapsLock)/.test(k)) return false;
    if (fisica) { const o = obj(id); let t = true; try { t = S().perifericosDe(S().mapaAtivo(), o).teclado; } catch (e) { t = true; } if (!t) { if (performance.now() - _avT > 4000) { _avT = performance.now(); toast(val(o, 'usb') === 'Disabled' ? '\u2328\ufe0f As portas USB estão desligadas na BIOS: o teclado não funciona. Use os botões da tela ou "Limpar a CMOS" nas propriedades do PC.' : '\u2328\ufe0f Nenhum teclado ligado neste PC: use os botões embaixo da tela ou ligue um teclado USB.', 'info', 4200); } return true; } }
    if (parada) { if (k === 'Delete' || k === 'F2') entrar(id); else if (k === 'F11' || k === 'F12') entrar(id, 'menu'); else S().reiniciar(id); return true; }
    const p = sinc(maq(id), id); p.tecla(k, ev); if (p.pede) S().atualizar(null, { forcar: true }); return true;
  }
  function teclaImersao(id, e) { if (e.ctrlKey || e.metaKey || e.altKey) return false; return tecla(id, B.nomeTecla(e), e, true); }
  /** fonte para B.montar */
  const fonteDe = (id) => ({ get canvas() { return maq(id).canvas; }, get ses() { return maq(id).ses; }, quadro(ag) { const p = sinc(maq(id), id), r = rt(id) || {}; p._visto = ag; if (!FASES[r.fase]) return false; return p.quadro(ag); }, tecla: (k, ev) => tecla(id, k, ev, !!(ev && ev.type)), apontar(t, x, y, b) { const f = (rt(id) || {}).fase; if (f === 'bios') maq(id).apontar(t, x, y, b); } });
  /** desenho na textura do monitor (Ver em 3D). Quem só está ligando usa uma Partida de vitrine, uma para todos */
  let vit = null; const VT = { id: null };
  function pintar3D(c, W, H, info) {
    const f = info.fase, pc = info.pc; if (!FASES[f] || !pc) return false; let p = M.get(pc.id); const ag = performance.now();
    if (p) { sinc(p, pc.id); } else { if (f === 'bios') return false; if (!vit) vit = new B.Partida({ externo: true, padrao: PAD, hw: () => (VT.pc ? hwDe(VT.pc) : {}), dados: () => (VT.pc ? dadosDe(VT.pc) : {}) }); VT.pc = pc; p = vit; const r = rt(pc.id) || {}, ch = pc.id + f + r.t0; if (VT.ch !== ch) { VT.ch = ch; p._ler(); p.mostrar = false; p.pede = null; if (f === 'post' || f === 'logo') p.estado = f; else p.parar(f === 'semDisco' ? 'semDisco' : 'erro', f === 'superaquecido' ? ['CPU Over Temperature Error!'].concat(motivos(pc.id)) : motivos(pc.id)); } p.t0 = r.t0 || ag; }
    p.quadro(ag); const s = p.canvas; if (!s) return false; c.imageSmoothingEnabled = true; c.drawImage(s, 0, 0, W, H); return true;
  }
  function ganchoSessao() {
    const Q = window.PCSessao; if (!Q || Q._bios377) return !!Q; Q._bios377 = true; const t0 = Q.telaBoot;
    Q.telaBoot = function (tela, pcId, fase) {
      const m = tela._bios377; if (!FASES[fase]) { if (m) { m.destruir(); tela._bios377 = null; } return t0.apply(this, arguments); }
      if (!m || m.pc !== pcId || !m.canvas.isConnected) { if (m) m.destruir(); tela.innerHTML = ''; tela._bios377 = B.montar(tela, fonteDe(pcId), { teclado: false, barra: false, cheio: true }); tela._bios377.pc = pcId; } return true;
    };
    return true;
  }
  /** botões embaixo da tela em "Acessar o PC" */
  function acoes(id, fase, Bt, Ms, ac) {
    if (fase === 'post' || fase === 'logo') { Ms('Iniciando…'); Bt('\u2699\ufe0f Entrar na BIOS (DEL)', () => entrar(id), true); Bt('\u2630 Menu de partida (F11)', () => entrar(id, 'menu')); return true; }
    if (fase !== 'bios') return false; const toque = window.matchMedia && matchMedia('(pointer: coarse)').matches; if (!toque) Ms('BIOS: setas, Enter, Esc, + e \u2212; F10 salva e sai'); const T = [['F1', 'F1'], ['F9', 'F9'], ['F10', 'F10'], ['ESC', 'Escape'], ['\u2212', '-'], ['+', '+'], ['\u2190', 'ArrowLeft'], ['\u2191', 'ArrowUp'], ['\u2193', 'ArrowDown'], ['\u2192', 'ArrowRight'], ['ENTER', 'Enter']]; T.forEach((t) => Bt(t[0], () => tecla(id, t[1], {}))); return true;
  }

  // ═════════════════════════════════════════ janela (mapa 2D) e painel do PC ═════════════════════════════════════════
  const J = { el: null };
  function fecharJanela() { if (!J.el) return; clearInterval(J.iv); if (J.m) J.m.destruir(); J.el.remove(); J.el = null; J.m = null; }
  function abrirJanela(id) {
    fecharJanela(); if (!entrar(id)) return false; const o = obj(id), el = document.createElement('div'); el.id = 'bios377-jan'; el.style.cssText = 'position:fixed;inset:0;z-index:99700;background:rgba(2,6,23,.72);display:flex;align-items:center;justify-content:center;font:14px system-ui,sans-serif';
    el.innerHTML = '<div style="display:flex;flex-direction:column;width:min(1180px,96vw);height:min(720px,92vh);background:#0b1020;border:1px solid #334155;border-radius:10px;overflow:hidden;color:#e2e8f0"><div style="display:flex;gap:8px;align-items:center;padding:7px 10px;background:#111827"><b>\u2699\ufe0f BIOS de ' + esc((o && o.nome) || 'PC') + '</b><span style="flex:1"></span><button type="button" data-t style="height:30px;border:1px solid #334155;background:#1f2937;color:#e2e8f0;border-radius:6px;padding:0 10px;cursor:pointer">\u2328 Teclas</button><button type="button" data-x title="Fecha a janela. O PC continua ligado" style="height:30px;border:1px solid #334155;background:#1f2937;color:#e2e8f0;border-radius:6px;padding:0 10px;cursor:pointer">\u2715 Fechar</button></div><div data-h style="position:relative;flex:1;min-height:0"></div></div>';
    document.body.appendChild(el); J.el = el; J.m = B.montar(el.querySelector('[data-h]'), fonteDe(id), {}); el.querySelector('[data-x]').onclick = fecharJanela; el.querySelector('[data-t]').onclick = () => { J.m.barra(); J.m.foco(); }; ['keydown', 'keyup', 'keypress', 'wheel', 'pointerdown', 'mousedown', 'click'].forEach((ev) => el.addEventListener(ev, (e) => e.stopPropagation()));
    let saiu = 0; J.iv = setInterval(() => { S().atualizar(); const f = (rt(id) || {}).fase; if (!FASES[f]) { if (!saiu) saiu = performance.now(); if (performance.now() - saiu > 250) { fecharJanela(); const nm = (o && o.nome) || 'PC', falta = f === 'semPost' || f === 'travado'; if (falta) { const q = S().dadosPC(o).pecas || {}, L = [!q.placaMae && 'a placa-mãe', !q.cpu && 'o processador', !(q.ram || []).some(Boolean) && 'a memória'].filter(Boolean); toast('\u26a0\ufe0f ' + nm + ' não dá imagem e a BIOS não abre: ' + (L.length ? 'falta ' + L.join(' e ') + '.' : 'o PC travou. Desligue e ligue de novo.'), 'error'); } else if (f !== 'desligado') toast('\u25b6 ' + nm + ' saiu da BIOS e está iniciando o sistema.'); } } else saiu = 0; }, 180); return true;
  }
  const opModelos = (at) => Object.keys(B.MODELOS).map((k) => '<option value="' + k + '"' + (k === at ? ' selected' : '') + '>' + esc(B.MODELOS[k].nome) + '</option>').join('');
  function painelHtml(o) { const c = cfg(o); return '<div style="display:flex;gap:4px;flex-wrap:wrap;margin:4px 0;align-items:center"><button type="button" class="btn sm" id="pc-bios377" title="Liga ou reinicia o PC e abre a BIOS numa janela. Em Acessar o PC, aperte DEL enquanto ele inicia (F11 = menu de partida)">\u2699\ufe0f BIOS</button><button type="button" class="btn sm secondary" id="pc-cmos377" title="Volta todos os ajustes da BIOS ao padrão e apaga as senhas, como tirar a pilha da placa-mãe"' + (c && (c.v || c.senhaS || c.ordem) ? '' : ' disabled') + '>\ud83d\udd0b Limpar a CMOS</button></div><label class="map-panel-field" title="Desenho das telas da BIOS deste PC. Os ajustes são os mesmos em todos"><span>Modelo da BIOS</span><select id="pc-biosmod377">' + opModelos(modelo(o)) + '</select></label>'; }
  function limpar(id) { const o = obj(id); if (!o) return; const m = cfg(o) && cfg(o).modelo; S().comHistorico('Limpar a CMOS', [id], () => gravar(id, m ? { modelo: m } : undefined)); M.delete(id); }
  function trocarModelo(id, m) { const o = obj(id); if (!o || !B.MODELOS[m]) return; S().comHistorico('Modelo da BIOS', [id], () => gravar(id, Object.assign({}, cfg(o), { modelo: m }))); M.delete(id); const r = rt(id); if (r && r.fase === 'bios') S().reiniciar(id); }
  function ligarPainel(panel, o) {
    const q = (s) => panel.querySelector(s); if (!q('#pc-bios377')) return; q('#pc-bios377').addEventListener('click', () => abrirJanela(o.id)); q('#pc-cmos377').addEventListener('click', (e) => { limpar(o.id); e.target.disabled = true; toast('\ud83d\udd0b CMOS limpa: a BIOS voltou ao padrão.'); }); q('#pc-biosmod377').addEventListener('change', (e) => { trocarModelo(o.id, e.target.value); toast('\u2699\ufe0f Modelo da BIOS: ' + B.MODELOS[e.target.value].nome); });
  }

  let n = 0; const tentar = () => { const a = ganchos(), b = ganchoSessao(); return a && b; }; if (!tentar()) { const iv = setInterval(() => { if (tentar() || ++n > 100) clearInterval(iv); }, 200); } document.addEventListener('DOMContentLoaded', tentar);
  window.BiosPC377 = { filtraPer, semRede, PAD, hwDe, dadosDe, modelo, gravar, entrar, tecla, teclaImersao, pintar3D, acoes, fonteDe, abrirJanela, fecharJanela, painelHtml, ligarPainel, limpar, trocarModelo, opModelos, maq, sinc, FASES };
})();
