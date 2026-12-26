/* =====================================================================================================================
 * js/midia-364g.js — [364ª rodada, lote G, 13/12/2026] MÍDIAS GRAVÁVEIS, BOOT POR MÍDIA E CAIXAS DE DISCO (window.Midia364).
 *
 * Pedido (verbatim): "Deve ser possível colocar arquivos no CD (quando gravável ou regravável), DVD (quando gravável ou regravável), Blur-ay
 * (quando gravável ou regravável) e pendrive. Colocar um Sistema Operacional para dar boot em uma máquina."
 * "Sobre os objetos 'CD na caixa acrílica "jewel case"', 'DVD na caixa "amaray preta"' e 'Blu-ray na caixa azul', deve ser possível abrir e
 * fechar a caixa, encaixar/destacar o disco. Deve ser possível trocar as arts das caixas."
 *
 *   • DISCOS NOVOS (tipo 'midia-disco'): CD-R, CD-RW, DVD-R, DVD-RW, BD-R e BD-RE, além dos prensados (CD/DVD/BD-ROM, somente leitura).
 *     Dados do disco em obj.midia364 = { titulo, arquivos{nome:texto}, boot: id da imagem de SO | null, finalizado, sessoes }.
 *     Regras de mercado: ROM não grava; R grava em sessões (só acrescenta; não apaga nem sobrescreve) até "finalizar"; RW/RE apaga e regrava.
 *     Capacidade: CD 700 MB, DVD 4,7 GB, BD 25 GB (camada simples); o pendrive usa a capacidade dele (obj.pc.gb, padrão 64 GB).
 *   • ONDE GRAVA: o disco precisa estar na gaveta FECHADA de um GRAVADOR (DVD±RW grava CD/DVD; BD-RE grava também BD; DVD-ROM só lê) de um
 *     PC energizado; o pendrive precisa estar espetado num PC energizado. Com o disco na unidade, o programa Arquivos do sistema simulado
 *     também grava nele (respeitando as regras acima). A janela "💿 Gravar mídia" (botão no painel do disco/pendrive) grava arquivos de texto,
 *     importa arquivos do computador do usuário, copia arquivos do disco C: de um PC do mapa, grava uma IMAGEM DE SO INICIALIZÁVEL (Raiz OS
 *     mínima 620 MB cabe num CD; Raiz OS 2,4 GB e Pomar OS 3,8 GB num DVD; Vitral OS 5,4 GB só em BD ou pendrive ≥ 8 GB), finaliza e apaga.
 *   • DISCO NA GAVETA DO PC: com a gaveta aberta, cada clique no disco/gaveta passa pelos discos de exemplo E pelos discos avulsos do mapa
 *     a até 3 m do PC; o disco avulso que entra na gaveta some da mesa (fica dentro do PC) e volta ao sair.
 *   • BOOT: com uma mídia inicializável no PC (disco na gaveta fechada ou pendrive espetado), depois do logo aparece "Pressione Enter para
 *     iniciar pela mídia…" por 5 s (como nos PCs reais); sem resposta, segue pelo disco interno. Sem SSD/HD (ou sem sistema instalado), inicia
 *     direto pela mídia (modo "live"). No modo live, a janela da mídia oferece instalar o sistema no disco do PC.
 *   • CAIXAS: jewel case (tampa transparente que gira na lombada, bandeja preta com o cubo), amaray preta e caixa azul de Blu-ray (capa que
 *     abre como livro). E abre/fecha (a tampa é uma parte móvel); com a caixa aberta, E no disco DESTACA (vai para a mão) e, com um disco na
 *     mão, mirando o cubo de uma caixa aberta, E ENCAIXA. A arte (título, subtítulo, cor e imagem própria) é trocada no painel da caixa.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const OD = () => window.ObjDet, S = () => window.PCSim;
  const toast = (m, t, ms) => { try { Utils.toast(m, { type: t || 'info', duration: ms || 2600 }); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TAU = Math.PI * 2;

  /* ─────────────── famílias, capacidades e imagens de SO ─────────────── */
  const CAP = { cd: 700e6, dvd: 4.7e9, bd: 25e9 };
  const NOME = { cd: { rom: 'CD-ROM', r: 'CD-R', rw: 'CD-RW' }, dvd: { rom: 'DVD-ROM', r: 'DVD-R', rw: 'DVD-RW' }, bd: { rom: 'BD-ROM', r: 'BD-R', rw: 'BD-RE' } };
  const MODS = {
    cd: ['cd', 'rom'], dvd: ['dvd', 'rom'], bluray: ['bd', 'rom'], cd_r: ['cd', 'r'], cd_rw: ['cd', 'rw'], dvd_r: ['dvd', 'r'], dvd_rw: ['dvd', 'rw'], bd_r: ['bd', 'r'], bd_re: ['bd', 'rw'],
    caixa_cd: ['cd', 'rom'], caixa_dvd: ['dvd', 'rom'], caixa_bluray: ['bd', 'rom'],
  };
  const CAIXAS = { caixa_cd: 'jewel', caixa_dvd: 'amaray', caixa_bluray: 'bd' };
  const ehCaixa = (o) => !!(o && o.tipo === 'midia-disco' && CAIXAS[o.modelo]);
  const ehDiscoSolto = (o) => !!(o && o.tipo === 'midia-disco' && !CAIXAS[o.modelo || 'cd']);
  const famDe = (modelo) => { const m = MODS[modelo || 'cd'] || MODS.cd; return { fam: m[0], grav: m[1], nome: NOME[m[0]][m[1]] }; };
  const ISOS = {
    raiz_net: { rot: 'Raiz OS 26.04 — mínima (netinstall)', base: 'unix', mb: 620 },
    raiz: { rot: 'Raiz OS 26.04 — área de trabalho (live)', base: 'unix', mb: 2400 },
    pomar: { rot: 'Pomar OS 14 — instalador', base: 'mac', mb: 3800 },
    vitral: { rot: 'Vitral OS 12 — instalação', base: 'win', mb: 5400 },
  };
  const MARCA_BOOT = 'EFI/BOOT/BOOTX64.EFI';
  function arquivosIso(id) {
    const I = ISOS[id]; if (!I) return {};
    const a = { 'LEIAME.txt': I.rot + '\r\nImagem inicializável (ISO 9660 + El Torito / UEFI).\r\nDê boot por esta mídia: no PC, depois do logo, pressione Enter quando aparecer "iniciar pela mídia".', [MARCA_BOOT]: '(carregador UEFI — ' + I.rot + ')', 'boot/grub/grub.cfg': 'menuentry "' + I.rot + '" {\n  linux /casper/vmlinuz boot=casper quiet splash\n  initrd /casper/initrd\n}\n' };
    if (I.base === 'unix') { a['casper/vmlinuz'] = '(núcleo)'; a['casper/initrd'] = '(initrd)'; a['casper/filesystem.squashfs'] = '(sistema de arquivos comprimido — ' + I.mb + ' MB)'; }
    else if (I.base === 'win') { a['sources/boot.wim'] = '(ambiente de instalação)'; a['sources/install.wim'] = '(imagem do sistema — ' + I.mb + ' MB)'; a['setup.exe'] = '(instalador)'; }
    else { a['System/Installation/Packages/Pomar.pkg'] = '(pacote do sistema — ' + I.mb + ' MB)'; a['Instalar Pomar OS.app'] = '(instalador)'; }
    return a;
  }
  const ROM_ARQ = {
    cd: { 'Faixa 01.cda': '(faixa de áudio CD-DA — 3:58)', 'Faixa 02.cda': '(faixa de áudio CD-DA — 4:21)', 'Faixa 03.cda': '(faixa de áudio CD-DA — 3:37)' },
    dvd: { 'VIDEO_TS/VIDEO_TS.IFO': '(menu do DVD-Video)', 'VIDEO_TS/VTS_01_1.VOB': '(vídeo MPEG-2 — 1 GB)', 'AUDIO_TS/.pasta': '' },
    bd: { 'BDMV/index.bdmv': '(índice do Blu-ray)', 'BDMV/STREAM/00000.m2ts': '(vídeo H.264 1080p — 22 GB)', 'CERTIFICATE/.pasta': '' },
  };
  const bytes = (a) => Object.keys(a || {}).reduce((s, k) => s + String(a[k] || '').length + 64, 0);
  const fmt = (b) => b >= 1e9 ? (b / 1e9).toFixed(2).replace('.', ',') + ' GB' : b >= 1e6 ? (b / 1e6).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB';

  /* ─────────────── objetos do mapa ─────────────── */
  const mapas = () => (S() && S().mapas ? S().mapas() : [window.MapView && MapView._map, window.View3D && View3D._map].filter(Boolean));
  const mapa = () => (S() && S().mapaAtivo ? S().mapaAtivo() : (window.MapView && MapView._map) || (window.View3D && View3D._map));
  function obj(id) { for (const m of mapas()) { const o = (m.objects || []).find((x) => x.id === id); if (o) return o; } return null; }
  function rebuild(id) {
    try { const v = window.View3D, eng = v && v._engine; if (!eng || !eng._ready) return; const m = eng.mapData || v._map, o = m && (m.objects || []).find((x) => x.id === id); if (o) eng.rebuildObjectIncremental(o); } catch (e) { /* ignora */ }
    try { if (window.MapView) MapView._redrawDirty = true; } catch (e) { /* ignora */ }
  }
  let _tSalvar = null;
  function salvarMapas() { clearTimeout(_tSalvar); _tSalvar = setTimeout(() => { try { if (S() && S().salvar) S().salvar(); else if (window.DB && mapa()) DB.saveMap(mapa()); } catch (e) { /* ignora */ } }, 250); }
  /** grava campos num objeto (em todas as cópias do mapa: 2D e 3D) e refaz o 3D dele */
  function gravar(id, patch, refazer) {
    const cp = (v) => (v && typeof v === 'object') ? JSON.parse(JSON.stringify(v)) : v;
    mapas().forEach((m) => { const o = (m.objects || []).find((x) => x.id === id); if (o) Object.keys(patch).forEach((k) => { if (patch[k] === undefined) delete o[k]; else o[k] = cp(patch[k]); }); });
    try { const E = window.View3D && View3D._engine, oe = E && E.mapData && (E.mapData.objects || []).find((x) => x.id === id); if (oe) Object.keys(patch).forEach((k) => { if (patch[k] === undefined) delete oe[k]; else oe[k] = cp(patch[k]); }); } catch (e) { /* ignora */ }
    salvarMapas(); if (refazer !== false) rebuild(id);
  }

  /* ─────────────── dados de uma mídia (disco avulso, disco na caixa, pendrive) ─────────────── */
  /** alvo = { o, onde: 'disco'|'caixa'|'pendrive' } → { fam, grav, nome, cap, arquivos, boot, finalizado, titulo } */
  function dados(o) {
    if (!o) return null;
    if (o.tipo === 'pc_pendrive' || (S() && S().classeDe && S().classeDe(o.tipo) === 'pendrive')) {
      const p = o.pc || {}; return { tipo: 'pendrive', fam: 'usb', grav: 'rw', nome: 'Pendrive USB', cap: (+p.gb || 64) * 1e9, arquivos: Object.assign({}, p.arquivos || {}), boot: p.boot364 || null, finalizado: false, titulo: o.nome || 'Pendrive' };
    }
    let modelo = o.modelo || 'cd', m = o.midia364;
    if (ehCaixa(o)) { const d = discoDaCaixa(o); if (!d) return null; modelo = d.modelo; m = d.midia364; }
    const f = famDe(modelo), md = m || {};
    const arq = md.arquivos ? Object.assign({}, md.arquivos) : (f.grav === 'rom' ? Object.assign({}, ROM_ARQ[f.fam]) : {});
    return { tipo: 'disco', fam: f.fam, grav: f.grav, nome: f.nome, modelo, cap: CAP[f.fam], arquivos: arq, boot: md.boot || null, finalizado: f.grav === 'rom' || !!md.finalizado, sessoes: md.sessoes || 0, titulo: md.titulo || '' };
  }
  const usado = (d) => bytes(d.arquivos) + (d.boot && ISOS[d.boot] ? ISOS[d.boot].mb * 1e6 : 0);
  const inicializavel = (d) => !!(d && d.boot && ISOS[d.boot] && d.arquivos && Object.prototype.hasOwnProperty.call(d.arquivos, MARCA_BOOT));
  function discoDaCaixa(o) { const c = o.caixa364 || {}; if (c.disco === null) return null; if (c.disco) return c.disco; const f = MODS[o.modelo] || ['cd']; return { modelo: f[0] === 'bd' ? 'bluray' : f[0] }; }
  /** grava os dados de volta no objeto */
  function gravarDados(o, d) {
    if (d.tipo === 'pendrive') { const pc = Object.assign({}, o.pc || {}, { arquivos: d.arquivos, boot364: d.boot || null }); gravar(o.id, { pc }, false); return; }
    const md = { titulo: d.titulo || '', arquivos: d.arquivos, boot: d.boot || null, finalizado: !!d.finalizado && d.grav !== 'rom', sessoes: d.sessoes || 0 };
    if (ehCaixa(o)) { const c = Object.assign({}, o.caixa364 || {}), di = Object.assign({}, discoDaCaixa(o) || {}, { midia364: md }); c.disco = di; gravar(o.id, { caixa364: c }); }
    else gravar(o.id, { midia364: md });
  }

  /* ─────────────── onde está a mídia (gravador / porta USB) ─────────────── */
  const PCO = () => window.PCOptico, CAT = () => window.PCCatalogo;
  function driveDe(o) {
    const u = o && o.naUnidade364; if (!u) return null; const pc = obj(u.pc); if (!pc || !PCO()) return null;
    const e = PCO().estado(pc, u.slot); if (e.disco !== 'obj:' + o.id) return null;
    const ids = (S().dadosPC(pc).pecas.optico || []), it = (CAT() && CAT().get('optico', ids[u.slot])) || {};
    return { pc, slot: u.slot, aberta: e.aberta, item: it, le: le(it, o), grava: grava(it, o) };
  }
  const famObj = (o) => (dados(o) || {}).fam;
  function le(it, o) { const f = famObj(o); return !!it && (f !== 'bd' || it.tipo === 'bd'); }
  function grava(it, o) { return le(it, o) && /RW|RE/.test(String(it.marcaTexto || '')) && !/só leitura/.test(String(it.leGrava || '')); }
  function energizado(pc) { try { const m = mapa(), c = S().checkSystemFunctionality(m, pc); return !!(c && c.placaEnergizada); } catch (e) { return false; } }
  function hostPendrive(pd) {
    const pl = pd.pc && pd.pc.plugadoEm; if (pl && pl.obj) { const pc = obj(pl.obj); if (pc) return pc; }
    const m = mapa(); if (!m || !S()) return null;
    return (m.objects || []).find((pc) => { const cl = S().classeDe(pc.tipo); if (cl !== 'desktop' && cl !== 'notebook') return false; try { return S().perifericosDe(m, pc).pendrives.some((x) => x.id === pd.id); } catch (e) { return false; } }) || null;
  }
  /** pode gravar agora? → { ok, motivo, pc } */
  function situacao(o) {
    const d = dados(o); if (!d) return { ok: false, motivo: 'A caixa está vazia.' };
    if (d.tipo === 'pendrive') { const pc = hostPendrive(o); if (!pc) return { ok: false, motivo: 'Espete o pendrive numa porta USB de um computador (botão "Plugar" no painel).' }; if (!energizado(pc)) return { ok: false, motivo: 'O computador onde o pendrive está espetado está sem energia.', pc }; return { ok: true, pc }; }
    if (d.grav === 'rom') return { ok: false, motivo: d.nome + ' é prensado na fábrica: somente leitura.' };
    if (ehCaixa(o)) return { ok: false, motivo: 'Tire o disco da caixa (abra a caixa e aperte E no disco) e coloque-o na gaveta de um gravador.' };
    const dr = driveDe(o); if (!dr) return { ok: false, motivo: 'Coloque o disco na gaveta de um GRAVADOR de um PC (abra a gaveta e clique nela até aparecer este disco) e feche a gaveta.' };
    if (dr.aberta) return { ok: false, motivo: 'Feche a gaveta do drive (⏏) para gravar.', pc: dr.pc };
    if (!dr.le) return { ok: false, motivo: 'Esta unidade (' + (dr.item.rotulo || 'drive') + ') não lê ' + d.nome + '.', pc: dr.pc };
    if (!dr.grava) return { ok: false, motivo: 'Esta unidade só lê (' + (dr.item.rotulo || 'drive') + '): use um gravador DVD±RW ou BD-RE.', pc: dr.pc };
    if (!energizado(dr.pc)) return { ok: false, motivo: 'O PC do gravador está sem energia.', pc: dr.pc };
    if (d.finalizado) return { ok: false, motivo: d.nome + ' finalizado: não aceita mais gravações.', pc: dr.pc };
    return { ok: true, pc: dr.pc };
  }

  /* ─────────────── operações de gravação ─────────────── */
  function escrever(o, nome, texto) {
    const s = situacao(o); if (!s.ok) return s;
    const d = dados(o); nome = String(nome || '').replace(/\\/g, '/').replace(/^\/+/, '').trim(); if (!nome) return { ok: false, motivo: 'Nome inválido.' };
    if (d.grav === 'r' && Object.prototype.hasOwnProperty.call(d.arquivos, nome)) return { ok: false, motivo: d.nome + ': o arquivo "' + nome + '" já foi gravado — disco gravável (R) não sobrescreve; grave com outro nome ou use um RW.' };
    const novo = Object.assign({}, d.arquivos, { [nome]: String(texto == null ? '' : texto) }), n2 = Object.assign({}, d, { arquivos: novo });
    if (usado(n2) > d.cap) return { ok: false, motivo: 'Não cabe: ' + fmt(usado(n2)) + ' de ' + fmt(d.cap) + '.' };
    if (d.grav === 'r') n2.sessoes = (d.sessoes || 0) + 1;
    gravarDados(o, n2); return { ok: true };
  }
  function apagar(o, nome) {
    const s = situacao(o); if (!s.ok) return s; const d = dados(o);
    if (d.grav === 'r') return { ok: false, motivo: d.nome + ' não apaga arquivos (só um disco regravável — RW/RE — ou o pendrive).' };
    const pre = String(nome).replace(/\/$/, '') + '/', a = Object.assign({}, d.arquivos); Object.keys(a).forEach((k) => { if (k === nome || k.indexOf(pre) === 0) delete a[k]; });
    gravarDados(o, Object.assign({}, d, { arquivos: a, boot: Object.prototype.hasOwnProperty.call(a, MARCA_BOOT) ? d.boot : null })); return { ok: true };
  }
  function apagarTudo(o) {
    const s = situacao(o); if (!s.ok && !(s.motivo || '').includes('finalizado')) return s; const d = dados(o);
    if (d.grav !== 'rw') return { ok: false, motivo: d.grav === 'r' ? d.nome + ' não pode ser apagado (gravável uma vez só).' : 'Somente leitura.' };
    if (!s.ok && !(dados(o).grav === 'rw')) return s;
    gravarDados(o, Object.assign({}, d, { arquivos: {}, boot: null, finalizado: false, sessoes: 0 })); return { ok: true };
  }
  function finalizar(o) { const s = situacao(o); if (!s.ok) return s; const d = dados(o); if (d.tipo === 'pendrive') return { ok: false, motivo: 'Pendrive não se finaliza.' }; gravarDados(o, Object.assign({}, d, { finalizado: true })); return { ok: true }; }
  function gravarIso(o, iso) {
    const I = ISOS[iso]; if (!I) return { ok: false, motivo: 'Imagem desconhecida.' };
    let s = situacao(o); const d = dados(o);
    if (!s.ok && d && d.grav === 'rw' && /finalizado/.test(s.motivo || '')) s = { ok: true };   /* RW finalizado: a imagem apaga e regrava */
    if (!s.ok) return s;
    if (d.grav === 'r' && (Object.keys(d.arquivos).length || d.sessoes)) return { ok: false, motivo: 'A imagem precisa de um ' + d.nome + ' virgem (este já tem gravações).' };
    if (I.mb * 1e6 > d.cap) return { ok: false, motivo: 'Não cabe: ' + I.rot + ' tem ' + fmt(I.mb * 1e6) + ' e ' + d.nome + ' guarda ' + fmt(d.cap) + '.' };
    gravarDados(o, Object.assign({}, d, { arquivos: arquivosIso(iso), boot: iso, finalizado: d.tipo !== 'pendrive', sessoes: 1 }));
    return { ok: true };
  }

  /* ─────────────── disco avulso dentro do PC (gaveta) ─────────────── */
  const DISCOS = () => PCO() && PCO().DISCOS;
  const COR_FAM = { cd: '#b9a26a', dvd: '#7c6fb0', bd: '#5b6b8a', usb: '#c0392b' };
  function garantirGetter(id) {
    const D = DISCOS(); if (!D) return; const k = 'obj:' + id; if (Object.getOwnPropertyDescriptor(D, k)) return;
    Object.defineProperty(D, k, { configurable: true, enumerable: false, get() { const o = obj(id); if (!o) return undefined; const d = dados(o); if (!d) return undefined; return { rotulo: (d.titulo ? d.nome + ' "' + d.titulo + '"' : d.nome + (d.boot && ISOS[d.boot] ? ' — ' + ISOS[d.boot].rot : '')), midia: d.nome, cor: COR_FAM[d.fam], arquivos: d.arquivos, obj364: id }; } });
  }
  function getters() { const m = mapa(); if (!m) return; (m.objects || []).forEach((o) => { if (ehDiscoSolto(o)) garantirGetter(o.id); }); }
  function instalarDrive() {
    const P = PCO(); if (!P || P._m364) return !!(P && P._m364); P._m364 = true;
    const troca0 = P.trocarDisco;
    P.trocarDisco = function (view, o, slot) {
      const e = P.estado(o, slot); if (!e.aberta) return troca0.apply(this, arguments);
      getters();
      const m = mapa(), perto = ((m && m.objects) || []).filter((x) => ehDiscoSolto(x) && (!x.naUnidade364 || (x.naUnidade364.pc === o.id && x.naUnidade364.slot === slot)) && Math.hypot(x.x - o.x, x.y - o.y) <= 3 && (window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(x, o) : (x.piso || 0) === (o.piso || 0)))
        .sort((a, b) => Math.hypot(a.x - o.x, a.y - o.y) - Math.hypot(b.x - o.x, b.y - o.y)).slice(0, 8).map((x) => 'obj:' + x.id);
      const ordem = P.ORDEM.concat(perto.filter((k) => P.ORDEM.indexOf(k) < 0)); if (e.disco && ordem.indexOf(e.disco) < 0) ordem.push(e.disco);
      const prox = ordem[(ordem.indexOf(e.disco) + 1) % ordem.length];
      if (e.disco && /^obj:/.test(e.disco)) { const id = e.disco.slice(4); gravar(id, { naUnidade364: undefined }); }
      if (prox && /^obj:/.test(prox)) gravar(prox.slice(4), { naUnidade364: { pc: o.id, slot } });
      P.gravarEstado(o, slot, { disco: prox }); S().reconstruir3D(o.id);
      const D = DISCOS(); toast(prox ? '💿 ' + ((D[prox] || {}).rotulo || 'disco') + ' na gaveta' : '💿 Disco retirado da gaveta' + (e.disco && /^obj:/.test(e.disco) ? ' (voltou para onde estava)' : ''), 'info', 2000);
    };
    return true;
  }

  /* ─────────────── sistema simulado: gravar no disco da unidade ─────────────── */
  function instalarOS() {
    const P = window.PCOS; if (!P || !P._opt273 || !PCO()) return false; if (P._m364) return true; P._m364 = true;
    const opt = (id) => { const m = /^(.*)::o(\d+)$/.exec(String(id)); return m ? { pc: m[1], slot: +m[2] } : null; };
    const discoObj = (id) => { const q = opt(id); if (!q) return null; const pc = S().obj(q.pc); if (!pc) return null; const e = PCO().estado(pc, q.slot); if (!e.disco || !/^obj:/.test(e.disco) || e.aberta) return { q, pc, e, o: null }; return { q, pc, e, o: obj(e.disco.slice(4)) }; };
    const arqs0 = P._arqs.bind(P), salv0 = P.salvarArquivo.bind(P), apg0 = P.apagarArquivo.bind(P), un0 = P.unidades.bind(P);
    P._arqs = function (id) { const r = discoObj(id); if (r && r.o) { const dr = driveDe(r.o); return dr && dr.le ? Object.assign({}, dados(r.o).arquivos) : {}; } return arqs0(id); };
    P.salvarArquivo = function (id, n, t) { const r = discoObj(id); if (r && r.o) return escrever(r.o, n, t); return salv0(id, n, t); };
    P.apagarArquivo = function (id, n) { const r = discoObj(id); if (r && r.o) return apagar(r.o, n); return apg0(id, n); };
    P.unidades = function (pcId) { const l = un0(pcId); l.forEach((u) => { if (u.tipo !== 'optico') return; const r = discoObj(u.id); if (r && r.o) { const dr = driveDe(r.o), d = dados(r.o); if (!dr || !dr.le) { u.rotulo = 'Disco não reconhecido (' + d.nome + ')'; u.semDisco = true; } else u.rotulo += (d.grav !== 'rom' && !d.finalizado && dr.grava ? ' — gravável' : ''); } }); return l; };
    return true;
  }

  /* ─────────────── boot pela mídia ─────────────── */
  function midiaBoot(pc) {
    const m = mapa(); if (!m || !S()) return null; const cl = S().classeDe(pc.tipo);
    if (cl === 'desktop' && PCO()) {
      const ids = S().dadosPC(pc).pecas.optico || [];
      for (let i = 0; i < ids.length; i++) { if (!ids[i]) continue; const e = PCO().estado(pc, i); if (e.aberta || !e.disco) continue;
        if (e.disco === 'dvd_instalacao') return { iso: 'raiz', rot: 'DVD de instalação do Raiz OS', onde: 'unidade de DVD' };
        if (/^obj:/.test(e.disco)) { const o = obj(e.disco.slice(4)), dr = o && driveDe(o), d = o && dados(o); if (dr && dr.le && inicializavel(d)) return { iso: d.boot, rot: d.nome + ' — ' + ISOS[d.boot].rot, onde: 'unidade óptica', id: o.id }; } }
    }
    try { const pds = S().perifericosDe(m, pc).pendrives || []; for (const pd of pds) { const d = dados(pd); if (inicializavel(d)) return { iso: d.boot, rot: 'Pendrive — ' + ISOS[d.boot].rot, onde: 'pendrive', id: pd.id }; } } catch (e) { /* ignora */ }
    return null;
  }
  const PROMPT = { el: null, pc: null };
  function mostrarPrompt(pc, b, r) {
    let el = PROMPT.el; if (!el || !el.isConnected) { el = document.createElement('div'); el.id = 'boot364'; el.style.cssText = 'position:fixed;left:50%;bottom:90px;transform:translateX(-50%);z-index:9500;background:#020617;color:#e2e8f0;border:1px solid #3b82f6;border-radius:10px;padding:10px 14px;font:13px/1.4 system-ui,sans-serif;box-shadow:0 10px 30px rgba(0,0,0,.5);max-width:92vw'; document.body.appendChild(el); PROMPT.el = el; }
    PROMPT.pc = pc.id; el.style.display = '';
    el.innerHTML = '💿 <b>' + esc(pc.nome || 'PC') + '</b>: mídia inicializável encontrada (' + esc(b.rot) + ').<br>Pressione <b>Enter</b> (ou o botão) para <b>iniciar pela mídia</b> — sem resposta em <span data-s>5</span> s, inicia pelo disco interno. '
      + '<button data-b="midia" style="margin-left:6px;background:#2563eb;color:#fff;border:0;border-radius:6px;padding:4px 10px;cursor:pointer">▶ Iniciar pela mídia</button> <button data-b="disco" style="background:#334155;color:#fff;border:0;border-radius:6px;padding:4px 10px;cursor:pointer">Disco interno</button>';
    el.onclick = (ev) => { const bt = ev.target.closest('[data-b]'); if (!bt) return; decidir(pc.id, bt.dataset.b); };
  }
  function esconderPrompt() { if (PROMPT.el) PROMPT.el.style.display = 'none'; PROMPT.pc = null; }
  function decidir(pcId, qual) { const r = S().rt[pcId]; if (r) r.bootDecisao364 = qual; esconderPrompt(); try { S().atualizar(null, { forcar: true }); } catch (e) { /* ignora */ } }
  document.addEventListener('keydown', (ev) => { if (PROMPT.pc && PROMPT.el && PROMPT.el.style.display !== 'none' && ev.key === 'Enter') { ev.preventDefault(); ev.stopPropagation(); decidir(PROMPT.pc, 'midia'); } }, true);
  function iniciarLive(o, r, b, agora) {
    r.so = ISOS[b.iso].base; r.live364 = { iso: b.iso, rot: b.rot, onde: b.onde, id: b.id || null }; r.fase = 'carregando'; r.t0 = agora; r.menuPausado = false;
    toast('▶ ' + (o.nome || 'PC') + ': iniciando pela ' + b.onde + ' — ' + ISOS[b.iso].rot + ' (modo live)', 'info', 3200);
  }
  function instalarBoot() {
    const P = S(); if (!P || !P._avancar || P._m364) return !!(P && P._m364); P._m364 = true;
    const av0 = P._avancar;
    P._avancar = function (o, r, chk, agora) {
      if (r.fase === 'post' || r.fase === 'desligado') { if (r.bootDecisao364 || r.prompt364) { r.bootDecisao364 = null; r.prompt364 = null; } if (r.fase === 'post') r.live364 = null; if (PROMPT.pc === o.id) esconderPrompt(); }
      if (r.fase === 'logo' && agora - r.t0 > this.DUR.logo) {
        const b = midiaBoot(o);
        if (b && r.bootDecisao364 !== 'disco') {
          const inst = window.PCSessao ? PCSessao.instalados(o) : [{}];
          if (r.bootDecisao364 === 'midia' || !chk.temDisco || !inst.length) { if (PROMPT.pc === o.id) esconderPrompt(); iniciarLive(o, r, b, agora); return; }
          if (!r.prompt364) { r.prompt364 = agora; mostrarPrompt(o, b, r); return; }
          if (agora - r.prompt364 < 5000) { const sp = PROMPT.el && PROMPT.el.querySelector('[data-s]'); if (sp && PROMPT.pc === o.id) sp.textContent = String(Math.ceil((5000 - (agora - r.prompt364)) / 1000)); return; }
          r.bootDecisao364 = 'disco'; if (PROMPT.pc === o.id) esconderPrompt();
        }
      }
      return av0.call(this, o, r, chk, agora);
    };
    return true;
  }
  /** PCs que estão rodando o sistema desta mídia (modo live) */
  function pcsLive(o) { const out = []; const rt = (S() && S().rt) || {}; Object.keys(rt).forEach((id) => { const r = rt[id]; if (r && r.live364 && r.live364.id === o.id && r.fase !== 'desligado') { const pc = obj(id); if (pc) out.push({ pc, r }); } }); return out; }
  function instalarNoDisco(pcId) {
    const r = S().rt[pcId], pc = obj(pcId); if (!r || !r.live364 || !pc || !window.PCSessao) return { ok: false, motivo: 'O PC não está no modo live.' };
    const chk = S().checkSystemFunctionality(mapa(), pc); if (!chk.temDisco) return { ok: false, motivo: 'O PC não tem SSD/HD para instalar o sistema.' };
    const base = ISOS[r.live364.iso].base; PCSessao.reinstalar(pcId, base, (k) => { if (k >= 1) { try { S().gravarPC(pcId, { soPadrao: base }, { rebuild: false }); } catch (e) { /* ignora */ } toast('✅ ' + ISOS[r.live364.iso].rot + ' instalado no disco do PC. Tire a mídia e reinicie.', 'ok', 3600); } });
    return { ok: true };
  }

  /* ─────────────── malhas: discos e caixas ─────────────── */
  const DYE = { cd: { rom: '#d7dbe0', r: '#9cc7a3', rw: '#8f969e' }, dvd: { rom: '#cfd3da', r: '#8b6fb8', rw: '#7e858f' }, bd: { rom: '#c9ced6', r: '#4a4f5c', rw: '#5c6470' } };
  function texDados(K, fam, grav) {
    return K.textura('m364dados_' + fam + grav, (g, w, h) => { const cx = w / 2, gr = g.createConicGradient ? g.createConicGradient(0, cx, cx) : null; if (gr) { ['#e5e7eb', '#a7f3d0', '#c4b5fd', '#fca5a5', '#fde68a', '#93c5fd', '#e5e7eb'].forEach((c, i) => gr.addColorStop(i / 6, c)); g.fillStyle = gr; } else g.fillStyle = '#ccc'; g.fillRect(0, 0, w, h); g.globalAlpha = grav === 'rom' ? 0.25 : 0.62; g.fillStyle = DYE[fam][grav]; g.fillRect(0, 0, w, h); g.globalAlpha = 1; }, 256, 256, { metalness: 0.6, roughness: 0.18 });
  }
  const manter = (m) => { if (m) { m.userData = m.userData || {}; m.userData.manterTextura = true; } return m; };   /* arte e rótulo são conteúdo: ficam mesmo com 'texturas desligadas' */
  function texRotuloDisco(K, fam, grav, titulo) {
    return manter(K.textura('m364rot_' + fam + grav + '_' + String(titulo || '').slice(0, 40), (g, w, h) => {
      const cx = w / 2; g.fillStyle = grav === 'rom' ? '#f1f5f9' : '#e5e7eb'; g.fillRect(0, 0, w, h);
      g.fillStyle = fam === 'bd' ? '#1d4ed8' : fam === 'dvd' ? '#111827' : '#334155'; g.fillRect(0, h * 0.06, w, h * 0.16);
      g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(h * 0.1) + 'px sans-serif'; g.textAlign = 'center'; g.fillText(NOME[fam][grav], cx, h * 0.18);
      g.fillStyle = '#1f2937'; g.font = Math.round(h * 0.055) + 'px sans-serif'; g.fillText(fam === 'cd' ? '700 MB · 80 min · 52×' : fam === 'dvd' ? '4,7 GB · 120 min · 16×' : '25 GB · 6×', cx, h * 0.78);
      if (titulo) { g.fillStyle = '#0f172a'; g.font = 'italic bold ' + Math.round(h * 0.075) + 'px sans-serif'; g.fillText(String(titulo).slice(0, 22), cx, h * 0.34); }
    }, 256, 256));
  }
  function anelGeo(T, Re, Ri) { const g = new T.RingGeometry(Ri, Re, 64, 1); const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (2 * Re) + 0.5, p.getY(i) / (2 * Re) + 0.5); return g; }
  /** disco de 120 mm, base em y = 0 (espessura 1,2 mm) */
  function malhaDisco(P, c, modelo, md) {
    const { K, T } = c, f = famDe(modelo), t = (md && md.titulo) || '';
    const top = anelGeo(T, 0.06, 0.0075); top.rotateX(-Math.PI / 2); P.add(top, texRotuloDisco(K, f.fam, f.grav, t), 0, 0.0012, 0);
    const bot = anelGeo(T, 0.06, 0.0075); bot.rotateX(Math.PI / 2); P.add(bot, texDados(K, f.fam, f.grav), 0, 0, 0);
    const borda = new T.CylinderGeometry(0.06, 0.06, 0.0012, 64, 1, true); P.add(borda, K.plastico(0xcbd5e1, 0.3), 0, 0.0006, 0);
    const furo = new T.CylinderGeometry(0.0075, 0.0075, 0.0012, 24, 1, true); P.add(furo, K.plastico(0xe2e8f0, 0.3), 0, 0.0006, 0);
  }
  /* arte das caixas: imagem do usuário (dataURL) carregada uma vez */
  const IMG = new Map();
  function imagem(src, idObj) {
    if (!src) return null; let it = IMG.get(src);
    if (!it) { const im = new Image(); it = { im, ok: false, esperando: new Set() }; IMG.set(src, it); im.onload = () => { it.ok = true; it.esperando.forEach((id) => rebuild(id)); it.esperando.clear(); }; im.src = src; }
    if (!it.ok && idObj) it.esperando.add(idObj);
    return it.ok ? it.im : null;
  }
  const ARTE_PAD = { jewel: { titulo: 'Álbum', sub: 'CD de áudio', cor: '#7c2d12' }, amaray: { titulo: 'FILME', sub: 'DVD', cor: '#1e1b4b' }, bd: { titulo: 'FILME HD', sub: 'Blu-ray Disc', cor: '#0c4a6e' } };
  const arteDe = (o) => Object.assign({}, ARTE_PAD[CAIXAS[o.modelo]] || ARTE_PAD.jewel, (o.caixa364 && o.caixa364.arte) || {});
  function hash(s) { let h = 0; s = String(s); for (let i = 0; i < s.length; i += Math.max(1, Math.floor(s.length / 400))) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h.toString(36) + '_' + s.length; }
  function texArte(K, o, tipo, W, D, verso) {
    const a = arteDe(o), im = imagem(a.img, o.id), px = 512, ph = Math.round(512 * D / W);
    return manter(K.textura('m364arte_' + tipo + (verso ? 'v' : '') + '_' + hash(JSON.stringify([a.titulo, a.sub, a.cor, a.img ? hash(a.img) : ''])) + (im ? 'i' : ''), (g, w, h) => {
      g.fillStyle = a.cor || '#334155'; g.fillRect(0, 0, w, h);
      if (verso) { g.fillStyle = 'rgba(255,255,255,.85)'; g.font = 'bold ' + Math.round(h * 0.05) + 'px sans-serif'; g.textAlign = 'left'; g.fillText(String(a.titulo || '').slice(0, 26), w * 0.08, h * 0.12); g.font = Math.round(h * 0.03) + 'px sans-serif'; for (let i = 0; i < 8; i++) g.fillText((i + 1) + '. ' + (tipo === 'jewel' ? 'Faixa ' + (i + 1) : 'Cena ' + (i + 1)), w * 0.08, h * (0.22 + i * 0.07)); g.fillStyle = '#fff'; g.fillRect(w * 0.62, h * 0.82, w * 0.3, h * 0.1); g.fillStyle = '#000'; for (let i = 0; i < 30; i++) g.fillRect(w * 0.63 + i * w * 0.0093, h * 0.83, (i % 3 ? 1 : 2), h * 0.07); return; }
      if (im) { const r = Math.max(w / im.width, h / im.height), iw = im.width * r, ih = im.height * r; g.drawImage(im, (w - iw) / 2, (h - ih) / 2, iw, ih); }
      if (tipo === 'amaray') { g.fillStyle = 'rgba(0,0,0,.82)'; g.fillRect(0, 0, w, h * 0.07); g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(h * 0.04) + 'px sans-serif'; g.textAlign = 'center'; g.fillText('DVD VIDEO', w / 2, h * 0.052); }
      if (tipo === 'bd') { g.fillStyle = '#1d4ed8'; g.fillRect(0, 0, w, h * 0.08); g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(h * 0.045) + 'px sans-serif'; g.textAlign = 'center'; g.fillText('Blu-ray Disc', w / 2, h * 0.058); }
      g.textAlign = 'center'; g.fillStyle = '#fff'; g.shadowColor = 'rgba(0,0,0,.7)'; g.shadowBlur = 8;
      g.font = 'bold ' + Math.round(Math.min(w, h) * 0.11) + 'px sans-serif'; g.fillText(String(a.titulo || '').slice(0, 18), w / 2, h * (im ? 0.86 : 0.48));
      g.font = Math.round(Math.min(w, h) * 0.055) + 'px sans-serif'; g.fillText(String(a.sub || '').slice(0, 30), w / 2, h * (im ? 0.93 : 0.6)); g.shadowBlur = 0;
    }, px, ph));
  }
  /** caixa: base + cubo (+ disco) + tampa móvel (gira na lombada, em x = −W/2) */
  function malhaCaixa(P, c, modelo) {
    const { K, T } = c, o = c.obj || {}, tipo = CAIXAS[modelo], md = OD().REG['midia-disco'].modelos[modelo], W = md.w, D = md.d, H = md.h;
    const preto = K.plastico(0x111111, 0.45), azul = K.plastico(0x1d4ed8, 0.3), cristal = K.vidro(0xf1f5f9);
    const corpo = tipo === 'bd' ? azul : preto, d = discoDaCaixa(o);
    if (tipo === 'jewel') {
      const hb = 0.0045, lomb = 0.006;
      P.caixa(W - lomb, hb, D, lomb / 2, hb / 2, 0, preto, { semArred: true });   /* bandeja preta */
      P.caixa(W - lomb - 0.004, 0.0004, D - 0.004, lomb / 2, 0.0003, 0, texArte(K, o, tipo, W, D, true), { semArred: true });   /* encarte de trás (por baixo, aparece no verso) */
      P.cil(0.0105, 0.0105, 0.0015, lomb / 2 + 0.002, hb + 0.00075, 0, preto, { seg: 24 });   /* cubo (rosácea) */
      P.caixa(lomb, H, D, -W / 2 + lomb / 2, H / 2, 0, cristal, { semArred: true });   /* lombada */
      if (d) P.sub(lomb / 2 + 0.002, hb + 0.0002, 0, { parte: 'disco364' }, (Q) => malhaDisco(Q, c, d.modelo, d.midia364));
      P.sub(-W / 2 + lomb, hb, 0, { movel: { chave: 'tampa364', tipo: 'porta', eixo: 'z', angulo: 1.92, rotulos: ['abrir a caixa', 'fechar a caixa'] } }, (Q) => {
        const lw = W - lomb, lh = H - hb; Q.caixa(lw, 0.0012, D, lw / 2, lh - 0.0006, 0, cristal, { semArred: true });   /* tampa transparente */
        [-1, 1].forEach((s) => Q.caixa(lw, lh, 0.0012, lw / 2, lh / 2, s * (D / 2 - 0.0006), cristal, { semArred: true }));
        Q.caixa(0.0012, lh, D, lw - 0.0006, lh / 2, 0, cristal, { semArred: true });
        Q.caixa(lw - 0.008, 0.0006, D - 0.006, lw / 2, lh - 0.0016, 0, texArte(K, o, tipo, lw - 0.008, D - 0.006), { semArred: true });   /* encarte (livreto) sob a tampa */
      });
      return;
    }
    /* amaray / Blu-ray: concha de baixo com borda e cubo; capa (com a arte na luva transparente) abre como livro */
    const hb = H * 0.5, ep = 0.0014;
    P.caixa(W, ep, D, 0, ep / 2, 0, corpo, { semArred: true });
    [-1, 1].forEach((s) => P.caixa(W, hb, 0.0018, 0, hb / 2, s * (D / 2 - 0.0009), corpo, { semArred: true }));
    P.caixa(0.0018, hb, D, W / 2 - 0.0009, hb / 2, 0, corpo, { semArred: true });
    P.caixa(0.004, H, D, -W / 2 + 0.002, H / 2, 0, corpo, { semArred: true });   /* lombada */
    P.cil(0.0105, 0.0105, 0.004, 0.002, ep + 0.002, 0, corpo, { seg: 24 });   /* cubo de travar */
    [-1, 1].forEach((s) => P.caixa(0.012, 0.003, 0.004, -W / 2 + 0.012, ep + 0.0015, s * D * 0.3, corpo, { semArred: true }));   /* presilhas do encarte */
    if (d) P.sub(0.002, ep + 0.0012, 0, { parte: 'disco364' }, (Q) => malhaDisco(Q, c, d.modelo, d.midia364));
    P.sub(-W / 2 + 0.004, H - ep, 0, { movel: { chave: 'tampa364', tipo: 'porta', eixo: 'z', angulo: 2.95, rotulos: ['abrir a caixa', 'fechar a caixa'] } }, (Q) => {
      const lw = W - 0.004; Q.caixa(lw, ep, D, lw / 2, ep / 2, 0, corpo, { semArred: true });
      Q.caixa(lw - 0.001, 0.0004, D - 0.002, lw / 2, ep + 0.0002, 0, texArte(K, o, tipo, lw, D), { semArred: true });   /* arte na luva */
      Q.caixa(lw, 0.0003, D, lw / 2, ep + 0.00055, 0, K.vidro(0xffffff), { semArred: true });   /* luva transparente */
    });
  }

  /* ─────────────── registro no catálogo (modelos novos + caixas) ─────────────── */
  function instalarModelos() {
    const O = OD(); if (!O || !O.REG || !O.REG['midia-disco']) return false; const def = O.REG['midia-disco']; if (def._m364) return true; def._m364 = true;
    const ref = (fn) => function (P, c) { if (c && c.g && c.obj) c.g.userData.objRef = c.obj; return fn(P, c); };
    const novos = {
      cd_r: 'CD-R gravável (700 MB, grava uma vez, multissessão) — corante verde-dourado',
      cd_rw: 'CD-RW regravável (700 MB, apaga ~1000×) — face cinza',
      dvd_r: 'DVD-R gravável (4,7 GB, grava uma vez) — corante violeta',
      dvd_rw: 'DVD-RW regravável (4,7 GB) — face cinza',
      bd_r: 'BD-R gravável (25 GB, uma camada) — face escura',
      bd_re: 'BD-RE regravável (25 GB) — face cinza',
    };
    Object.keys(novos).forEach((k) => { def.modelos[k] = { rotulo: novos[k], w: 0.12, d: 0.12, h: 0.0015, build: ref((P, c) => { if (c.obj && c.obj.naUnidade364) return; malhaDisco(P, c, k, c.obj && c.obj.midia364); }) }; });
    ['cd', 'dvd', 'bluray'].forEach((k) => { const md = def.modelos[k]; if (!md) return; md.build = ref((P, c) => { if (c.obj && c.obj.naUnidade364) return; malhaDisco(P, c, k, c.obj && c.obj.midia364); }); });
    Object.keys(CAIXAS).forEach((k) => { const md = def.modelos[k]; if (!md) return; md.build = ref((P, c) => malhaCaixa(P, c, k)); md.semProto353 = true; md.rotulo = md.rotulo.replace(/ — abre.*$/, '') + ' — abre e fecha; disco destacável; arte trocável'; });
    /* painel */
    const pe0 = def.painelExtra, we0 = def.wireExtra;
    def.painelExtra = (o) => (pe0 ? (pe0(o) || '') : '') + painelHtml(o);
    def.wireExtra = (panel, o, ctx, salvar) => { if (we0) we0(panel, o, ctx, salvar); ligarPainel(panel, o, salvar); };
    try { if (window.CatalogoCasa && CatalogoCasa.atualizar) CatalogoCasa.atualizar(); } catch (e) { /* ignora */ }
    return true;
  }
  function painelHtml(o) {
    let h = '<div class="map-panel-section" id="m364-sec"><div class="map-panel-section-title">💿 Mídia</div>';
    if (ehCaixa(o)) {
      const a = arteDe(o), d = discoDaCaixa(o);
      h += '<div style="font-size:11px;opacity:.8;margin-bottom:4px">Disco na caixa: ' + (d ? esc(famDe(d.modelo).nome) + (d.midia364 && d.midia364.titulo ? ' "' + esc(d.midia364.titulo) + '"' : '') : '<i>vazia</i>') + ' · No 3D: E abre/fecha; aberta, E no disco destaca (vai para a mão); com um disco na mão, E no cubo encaixa.</div>'
        + '<div style="display:flex;gap:4px;margin-bottom:4px"><button type="button" class="btn sm" id="m364-abrir">' + (o.abertos && o.abertos.tampa364 ? '📕 Fechar a caixa' : '📖 Abrir a caixa') + '</button>' + (d ? '<button type="button" class="btn sm secondary" id="m364-destacar" title="Tira o disco da caixa e deixa ao lado">⏏ Destacar o disco</button>' : '<button type="button" class="btn sm secondary" id="m364-encaixar" title="Encaixa o disco solto mais próximo (até 1 m)">⤵ Encaixar disco próximo</button>') + '</div>'
        + '<div class="map-panel-section-title" style="margin-top:6px">🎨 Arte da caixa</div>'
        + '<label class="map-panel-field"><span>Título</span><input type="text" id="m364-tit" value="' + esc(a.titulo) + '"></label>'
        + '<label class="map-panel-field"><span>Subtítulo</span><input type="text" id="m364-sub" value="' + esc(a.sub) + '"></label>'
        + '<label class="map-panel-field"><span>Cor</span><input type="color" id="m364-cor" value="' + esc(a.cor || '#334155') + '"></label>'
        + '<div style="display:flex;gap:4px;align-items:center"><label class="btn sm" style="cursor:pointer">🖼 Imagem…<input type="file" id="m364-img" accept="image/*" style="display:none"></label>' + (a.img ? '<button type="button" class="btn sm secondary" id="m364-semimg">Remover imagem</button>' : '') + '<button type="button" class="btn sm secondary" id="m364-padrao">Arte padrão</button></div>';
      if (d && famDe(d.modelo).grav !== 'rom') h += '<div style="margin-top:4px"><button type="button" class="btn sm" id="m364-janela">💿 Gravar mídia…</button></div>';
    } else {
      const d = dados(o), dr = driveDe(o);
      h += '<div style="font-size:11px;opacity:.85">' + esc(d.nome) + ' · ' + fmt(usado(d)) + ' de ' + fmt(d.cap) + (d.boot ? ' · inicializável: ' + esc(ISOS[d.boot] ? ISOS[d.boot].rot : d.boot) : '') + (d.finalizado && d.grav !== 'rom' ? ' · finalizado' : '') + (dr ? '<br>📀 Na gaveta do PC "' + esc(dr.pc.nome || dr.pc.id) + '"' : '') + '</div>'
        + '<label class="map-panel-field"><span>Título do disco</span><input type="text" id="m364-dtit" value="' + esc(d.titulo) + '" ' + (d.grav === 'rom' ? 'disabled' : '') + '></label>'
        + '<div style="margin-top:4px"><button type="button" class="btn sm" id="m364-janela">💿 ' + (d.grav === 'rom' ? 'Ver conteúdo' : 'Gravar mídia…') + '</button></div>';
    }
    return h + '</div>';
  }
  function lerImagem(file, cb) {
    const fr = new FileReader(); fr.onload = () => { const im = new Image(); im.onload = () => { const m = 512, r = Math.min(1, m / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.round(im.width * r); cv.height = Math.round(im.height * r); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); cb(cv.toDataURL('image/jpeg', 0.85)); }; im.onerror = () => toast('Imagem inválida.', 'error'); im.src = fr.result; }; fr.readAsDataURL(file);
  }
  function ligarPainel(panel, o, salvar) {
    const q = (s) => panel.querySelector(s), oo = () => obj(o.id) || o;
    const arte = (patch) => { const c = Object.assign({}, oo().caixa364 || {}); c.arte = Object.assign({}, (c.arte || {}), patch); Object.keys(c.arte).forEach((k) => { if (c.arte[k] === undefined) delete c.arte[k]; }); if (salvar) salvar({ caixa364: c }); else gravar(o.id, { caixa364: c }); };
    q('#m364-tit')?.addEventListener('change', (e) => arte({ titulo: e.target.value }));
    q('#m364-sub')?.addEventListener('change', (e) => arte({ sub: e.target.value }));
    q('#m364-cor')?.addEventListener('change', (e) => arte({ cor: e.target.value }));
    q('#m364-img')?.addEventListener('change', (e) => { const f = e.target.files && e.target.files[0]; if (f) lerImagem(f, (url) => arte({ img: url })); });
    q('#m364-semimg')?.addEventListener('click', () => arte({ img: undefined }));
    q('#m364-padrao')?.addEventListener('click', () => { const c = Object.assign({}, oo().caixa364 || {}); delete c.arte; if (salvar) salvar({ caixa364: c }); else gravar(o.id, { caixa364: c }); });
    q('#m364-abrir')?.addEventListener('click', () => { const ab = Object.assign({}, oo().abertos || {}); ab.tampa364 = !ab.tampa364; if (salvar) salvar({ abertos: ab }); else gravar(o.id, { abertos: ab }); });
    q('#m364-destacar')?.addEventListener('click', () => destacarAoLado(oo()));
    q('#m364-encaixar')?.addEventListener('click', () => encaixarProximo(oo()));
    q('#m364-dtit')?.addEventListener('change', (e) => { const d = dados(oo()); gravarDados(oo(), Object.assign({}, d, { titulo: e.target.value })); });
    q('#m364-janela')?.addEventListener('click', () => abrirJanela(o.id));
  }

  /* ─────────────── encaixar / destacar o disco da caixa ─────────────── */
  function criarObjeto(base, dadosNovos) {
    const v = window.View3D, M = window.MaoItens;
    if (M && M.criarObjeto && v && v._map) return M.criarObjeto(v, Object.assign({ tipo: 'midia-disco', x: base.x, y: base.y, piso: base.piso || 0, elevacao: base.elevacao || 0, angulo: base.angulo || 0 }, dadosNovos));
    const m = window.MapView && MapView._map; if (!m || !window.Mapping) return null;
    const o = Mapping.addObject(m, base.x, base.y, 'midia-disco', dadosNovos); Object.assign(o, { piso: base.piso || 0, elevacao: base.elevacao || 0, semY0: true, angulo: base.angulo || 0 });
    try { if (window.DB) DB.saveMap(m); if (MapView._externoMudou) MapView._externoMudou(); MapView._redrawDirty = true; } catch (e) { /* ignora */ }
    return o;
  }
  function destacarAoLado(cx) {
    const d = discoDaCaixa(cx); if (!d) return toast('A caixa está vazia.');
    const c = Object.assign({}, cx.caixa364 || {}, { disco: null }); gravar(cx.id, { caixa364: c });
    const a = -(+cx.angulo || 0) * Math.PI / 180, off = 0.16;
    const md = OD().REG['midia-disco'].modelos[d.modelo] || {};
    criarObjeto({ x: cx.x + Math.cos(a) * off, y: cx.y - Math.sin(a) * off, piso: cx.piso, elevacao: cx.elevacao, angulo: cx.angulo }, { modelo: d.modelo, midia364: d.midia364, largura: md.w || 0.12, profundidade: md.d || 0.12, altura: md.h || 0.0015 });
    toast('⏏ Disco destacado da caixa (ao lado dela).');
  }
  function encaixarProximo(cx) {
    const m = mapa(), solto = ((m && m.objects) || []).filter((x) => ehDiscoSolto(x) && !x.naUnidade364 && (window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(x, cx) : (x.piso || 0) === (cx.piso || 0)) && Math.hypot(x.x - cx.x, x.y - cx.y) <= 1).sort((a, b) => Math.hypot(a.x - cx.x, a.y - cx.y) - Math.hypot(b.x - cx.x, b.y - cx.y))[0];
    if (!solto) return toast('Nenhum disco solto a até 1 m da caixa.');
    const c = Object.assign({}, cx.caixa364 || {}, { disco: { modelo: solto.modelo || 'cd', midia364: solto.midia364 } }); gravar(cx.id, { caixa364: c });
    removerObjeto(solto); toast('⤵ Disco encaixado na caixa.');
  }
  function removerObjeto(o) {
    const v = window.View3D, M = window.MaoItens;
    if (M && M.tirarObjeto && v && v._engine && v._map) { try { M.tirarObjeto(v, o); return; } catch (e) { /* segue */ } }
    mapas().forEach((m) => { const i = (m.objects || []).indexOf((m.objects || []).find((x) => x.id === o.id)); if (i >= 0) m.objects.splice(i, 1); });
    salvarMapas(); try { if (window.MapView) MapView._redrawDirty = true; } catch (e) { /* ignora */ }
  }
  function instalarMao() {
    const I = window.Interacao, M = window.MaoItens; if (!I || !I.registrar || !M || !M.segurar || !OD() || !OD().REG['midia-disco']) return false; if (I._m364) return true; I._m364 = true;
    I.registrar({ id: 'midia364-disco', prioridade: 29, alvo(m, view) {
      const o = m && m.obj; if (!ehCaixa(o) || m.dist > 2.6) return null; if (M.segurando && M.segurando()) return null;
      if (!OD().poseAberta(o, { chave: 'tampa364' })) return null;
      const d = discoDaCaixa(o);
      if (!d) return { rotulo: 'caixa vazia — traga um disco na mão e mire o cubo', executar: () => toast('💿 Pegue um disco (E nele) e, com ele na mão, mire o cubo da caixa aberta e aperte E.') };
      return { rotulo: 'destacar o disco (vai para a mão)', executar: () => {
        const c0 = JSON.parse(JSON.stringify(o.caixa364 || {})); gravar(o.id, { caixa364: Object.assign({}, o.caixa364 || {}, { disco: null }) });
        M.segurar(view || window.View3D, 'midia-disco', { modelo: d.modelo, midia364: d.midia364 }, { desfazer: () => gravar(o.id, { caixa364: Object.assign(c0, { disco: d }) }) });
      } };
    } });
    if (M.registrarAlvos) M.registrarAlvos((view, tipo, mao) => {
      if (tipo !== 'midia-disco') return []; const d0 = mao && mao.dados; if (d0 && CAIXAS[d0.modelo]) return [];
      const eng = view._engine, T = eng.THREE, out = [];
      (eng._group.children || []).forEach((root) => { const o = root.userData && root.userData.objRef; if (!ehCaixa(o) || discoDaCaixa(o) || !OD().poseAberta(o, { chave: 'tampa364' })) return;
        root.updateMatrixWorld(true); const w = root.localToWorld(new T.Vector3(0.004, 0.004, 0)), q = root.getWorldQuaternion(new T.Quaternion());
        out.push({ w, q, rotulo: 'cubo da caixa', acao: 'Encaixar o disco na caixa', encaixar: (dd) => { const oo = obj(o.id) || o; gravar(o.id, { caixa364: Object.assign({}, oo.caixa364 || {}, { disco: { modelo: (dd && dd.modelo) || 'cd', midia364: dd && dd.midia364 } }) }); toast('⤵ Disco encaixado na caixa.'); } });
      });
      return out;
    });
    return true;
  }

  /* ─────────────── pendrive: botão no painel ─────────────── */
  function instalarPendrive() {
    const OT = window.ObjectTypes; if (!OT || !OT.get) return false; const def = OT.get('pc_pendrive'); if (!def || !def._pcUI) return false; if (def._m364) return true; def._m364 = true;
    const p0 = def.panelHtml, w0 = def.wirePanel;
    def.panelHtml = function (o, ctx) { let h = p0 ? (p0.call(this, o, ctx) || '') : ''; try { const d = dados(o); h += '<div class="map-panel-field" style="display:block;margin-top:4px"><div style="font-size:11px;opacity:.85">💾 ' + fmt(usado(d)) + ' de ' + fmt(d.cap) + (inicializavel(d) ? ' · inicializável: ' + esc(ISOS[d.boot].rot) : '') + '</div><button type="button" class="btn sm" id="m364-janela">💿 Gravar mídia (arquivos / SO inicializável)…</button></div>'; } catch (e) { /* ignora */ } return h; };
    def.wirePanel = function (panel, o, ctx, sc) { if (w0) w0.call(this, panel, o, ctx, sc); panel.querySelector('#m364-janela')?.addEventListener('click', () => abrirJanela(o.id)); };
    return true;
  }

  /* ─────────────── janela "💿 Gravar mídia" ─────────────── */
  const J = { el: null, id: null };
  function abrirJanela(id) {
    J.id = id; let el = J.el;
    if (!el || !el.isConnected) {
      el = document.createElement('div'); el.id = 'midia364-janela'; J.el = el;
      el.style.cssText = 'position:fixed;right:14px;top:70px;width:400px;max-height:82vh;overflow:auto;z-index:9100;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.45);font:12px/1.45 system-ui,sans-serif;padding:10px';
      document.body.appendChild(el);
      el.addEventListener('click', onClick); el.addEventListener('change', onChange);
    }
    el.style.display = ''; desenhar();
  }
  const R = (r) => { if (r && !r.ok) toast(r.motivo || 'Não foi possível.', 'error', 3600); else if (r) toast('✅ Gravado.', 'ok', 1500); desenhar(); return r; };
  function onClick(e) {
    const b = e.target.closest('[data-a]'); if (!b) return; const o = obj(J.id); const a = b.dataset.a;
    if (a === 'fechar') { J.el.style.display = 'none'; return; }
    if (!o) return;
    if (a === 'novo') { const n = J.el.querySelector('[data-r="nome"]').value, t = J.el.querySelector('[data-r="texto"]').value; R(escrever(o, n, t)); }
    else if (a === 'del') R(apagar(o, b.dataset.n));
    else if (a === 'ver') { const d = dados(o), t = d.arquivos[b.dataset.n]; const pre = J.el.querySelector('[data-r="prev"]'); if (pre) { pre.style.display = ''; pre.textContent = String(t || '').slice(0, 4000); } }
    else if (a === 'iso') { const iso = J.el.querySelector('[data-r="iso"]').value, d = dados(o); if (d.tipo === 'pendrive' && Object.keys(d.arquivos).length && !confirm('Gravar a imagem apaga TODOS os arquivos do pendrive. Continuar?')) return; if (d.grav === 'rw' && d.tipo !== 'pendrive' && Object.keys(d.arquivos).length && !confirm('Gravar a imagem apaga o ' + d.nome + '. Continuar?')) return; R(gravarIso(o, iso)); }
    else if (a === 'final') { if (confirm('Finalizar o disco? Depois disso ele não aceita mais gravações (fica legível em qualquer leitor).')) R(finalizar(o)); }
    else if (a === 'apagar') { if (confirm('Apagar todo o conteúdo?')) R(apagarTudo(o)); }
    else if (a === 'copiar') { const pcId = J.el.querySelector('[data-r="pc"]').value, P = window.PCOS; if (!P || !pcId) return; const marc = [...J.el.querySelectorAll('[data-r="cp"]:checked')].map((x) => x.value); if (!marc.length) return toast('Marque os arquivos do PC para copiar.'); const a0 = P._arqs(pcId) || {}; for (const n of marc) { const r = escrever(o, n, a0[n]); if (!r.ok) { R(r); return; } } R({ ok: true }); }
    else if (a === 'instalar') R(instalarNoDisco(b.dataset.pc));
  }
  function onChange(e) {
    const o = obj(J.id); if (!o) return;
    if (e.target.dataset.r === 'arq') { const fs = [...(e.target.files || [])]; let i = 0; const prox = () => { const f = fs[i++]; if (!f) { desenhar(); return; } if (f.size > 5e6) { toast('"' + f.name + '" passa de 5 MB (limite do simulador).', 'error'); prox(); return; } const fr = new FileReader(); const texto = /^text\/|json|xml|javascript|csv/.test(f.type) || /\.(txt|md|html?|css|js|json|csv|xml|ini|cfg|log)$/i.test(f.name); fr.onload = () => { const r = escrever(o, f.name, fr.result); if (!r.ok) { toast(r.motivo, 'error', 3600); desenhar(); return; } prox(); }; if (texto) fr.readAsText(f); else fr.readAsDataURL(f); }; prox(); }
    if (e.target.dataset.r === 'pc') desenhar();
  }
  function desenhar() {
    const el = J.el; if (!el) return; const o = obj(J.id); if (!o) { el.innerHTML = '<div>Mídia não encontrada no mapa. <button data-a="fechar">Fechar</button></div>'; return; }
    const d = dados(o); if (!d) { el.innerHTML = '<div>A caixa está vazia. <button data-a="fechar">Fechar</button></div>'; return; }
    const s = situacao(o), u = usado(d), pct = Math.min(100, u / d.cap * 100), pcSel = el.querySelector('[data-r="pc"]') ? el.querySelector('[data-r="pc"]').value : '';
    const arqs = Object.keys(d.arquivos).sort(), podeApagar = d.grav === 'rw';
    const pcs = ((mapa() || {}).objects || []).filter((x) => S() && ['desktop', 'notebook'].includes(S().classeDe(x.tipo)));
    let h = '<div style="display:flex;align-items:center;gap:6px;margin-bottom:6px"><b style="font-size:14px;flex:1">💿 ' + esc(d.nome) + (d.titulo ? ' "' + esc(d.titulo) + '"' : '') + '</b><button data-a="fechar" style="background:none;border:0;color:#94a3b8;font-size:16px;cursor:pointer">✕</button></div>'
      + '<div style="background:#1e293b;border-radius:6px;height:10px;overflow:hidden"><div style="height:100%;width:' + pct.toFixed(1) + '%;background:' + (pct > 95 ? '#ef4444' : '#22c55e') + '"></div></div>'
      + '<div style="opacity:.8;margin:2px 0 6px">' + fmt(u) + ' de ' + fmt(d.cap) + ' · ' + (d.grav === 'rom' ? 'somente leitura (prensado)' : d.grav === 'r' ? 'grava uma vez (sessões: ' + (d.sessoes || 0) + ')' + (d.finalizado ? ' · FINALIZADO' : '') : d.tipo === 'pendrive' ? 'leitura e gravação' : 'regravável') + (inicializavel(d) ? ' · <b>inicializável</b> (' + esc(ISOS[d.boot].rot) + ')' : '') + '</div>'
      + '<div style="padding:6px;border-radius:6px;background:' + (s.ok ? '#052e16' : '#3f1d1d') + ';margin-bottom:6px">' + (s.ok ? '✅ Pronto para gravar' + (s.pc ? ' — no PC "' + esc(s.pc.nome || s.pc.id) + '"' : '') : '⚠️ ' + esc(s.motivo)) + '</div>'
      + '<div style="font-weight:600;margin:4px 0">Arquivos (' + arqs.length + ')</div><div style="max-height:150px;overflow:auto;background:#020617;border-radius:6px;padding:4px">'
      + (arqs.length ? arqs.map((n) => '<div style="display:flex;gap:4px;align-items:center"><span style="flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="' + esc(n) + '">📄 ' + esc(n) + '</span><span style="opacity:.6">' + fmt(String(d.arquivos[n] || '').length + 64) + '</span><button data-a="ver" data-n="' + esc(n) + '" style="font-size:11px">ver</button>' + (podeApagar ? '<button data-a="del" data-n="' + esc(n) + '" style="font-size:11px">🗑</button>' : '') + '</div>').join('') : '<i style="opacity:.6">vazio</i>') + '</div>'
      + '<pre data-r="prev" style="display:none;white-space:pre-wrap;max-height:120px;overflow:auto;background:#020617;padding:4px;border-radius:6px"></pre>';
    if (d.grav !== 'rom') {
      h += '<div style="font-weight:600;margin:8px 0 4px">➕ Gravar arquivo</div><input data-r="nome" placeholder="nome.txt" style="width:100%;box-sizing:border-box;margin-bottom:3px"><textarea data-r="texto" rows="3" placeholder="conteúdo" style="width:100%;box-sizing:border-box"></textarea>'
        + '<div style="display:flex;gap:4px;margin-top:3px;flex-wrap:wrap"><button data-a="novo">💾 Gravar arquivo de texto</button><label style="cursor:pointer;border:1px solid #475569;border-radius:4px;padding:1px 6px">📂 Do seu computador…<input type="file" multiple data-r="arq" style="display:none"></label></div>'
        + '<div style="font-weight:600;margin:8px 0 4px">🖥 Copiar do disco C: de um PC do mapa</div><select data-r="pc" style="width:100%"><option value="">— escolha o PC —</option>' + pcs.map((p) => '<option value="' + esc(p.id) + '"' + (p.id === pcSel ? ' selected' : '') + '>' + esc(p.nome || p.tipo) + '</option>').join('') + '</select>';
      if (pcSel && window.PCOS) { const a0 = PCOS._arqs(pcSel) || {}, ks = Object.keys(a0).filter((k) => !/\/\.pasta$/.test(k)).sort(); h += '<div style="max-height:110px;overflow:auto;background:#020617;border-radius:6px;padding:4px;margin-top:3px">' + (ks.length ? ks.map((k) => '<label style="display:block"><input type="checkbox" data-r="cp" value="' + esc(k) + '"> ' + esc(k) + '</label>').join('') : '<i style="opacity:.6">sem arquivos no C:</i>') + '</div><button data-a="copiar" style="margin-top:3px">⇢ Copiar marcados</button>'; }
      h += '<div style="font-weight:600;margin:8px 0 4px">🧩 Sistema operacional inicializável</div><select data-r="iso" style="width:100%">' + Object.keys(ISOS).map((k) => { const I = ISOS[k], cabe = I.mb * 1e6 <= d.cap; return '<option value="' + k + '"' + (cabe ? '' : ' disabled') + '>' + esc(I.rot) + ' — ' + fmt(I.mb * 1e6) + (cabe ? '' : ' (não cabe)') + '</option>'; }).join('') + '</select>'
        + '<div style="display:flex;gap:4px;margin-top:3px;flex-wrap:wrap"><button data-a="iso">🔥 Gravar imagem inicializável</button>' + (d.grav === 'r' && !d.finalizado ? '<button data-a="final">🔒 Finalizar disco</button>' : '') + (d.grav === 'rw' ? '<button data-a="apagar">🧹 Apagar ' + (d.tipo === 'pendrive' ? '(formatar)' : 'disco') + '</button>' : '') + '</div>';
    }
    const lv = pcsLive(o); if (lv.length) h += '<div style="font-weight:600;margin:8px 0 4px">▶ Rodando desta mídia (modo live)</div>' + lv.map(({ pc }) => '<div>' + esc(pc.nome || pc.id) + ' <button data-a="instalar" data-pc="' + esc(pc.id) + '">💽 Instalar no disco deste PC</button></div>').join('');
    h += '<div style="opacity:.65;margin-top:8px">Boot: coloque a mídia inicializável no PC (gaveta fechada ou pendrive espetado) e ligue/reinicie: depois do logo, Enter inicia pela mídia.</div>';
    el.innerHTML = h;
  }

  /* ─────────────── instalação ─────────────── */
  const passos = { modelos: instalarModelos, mao: instalarMao, drive: instalarDrive, os: instalarOS, boot: instalarBoot, pendrive: instalarPendrive };
  const feitos = {};
  let n = 0; const t = setInterval(() => { Object.keys(passos).forEach((k) => { if (!feitos[k]) { try { feitos[k] = !!passos[k](); } catch (e) { console.warn('[364G] mídia', k, e); feitos[k] = true; } } }); if (Object.keys(passos).every((k) => feitos[k]) || ++n > 120) clearInterval(t); }, 250);
  setInterval(getters, 1500);

  window.Midia364 = { CAP, ISOS, MODS, CAIXAS, MARCA_BOOT, dados, usado, situacao, escrever, apagar, apagarTudo, finalizar, gravarIso, midiaBoot, inicializavel, driveDe, hostPendrive, discoDaCaixa, destacarAoLado, encaixarProximo, abrirJanela, instalarNoDisco, pcsLive, decidir, _feitos: feitos };
})();
