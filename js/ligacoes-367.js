/* js/ligacoes-367.js — [367ª rodada, lote 5] LIGAÇÕES DE CABOS NO MAPA 2D (window.Ligacoes367)
 *
 * Pedido (resumo do verbatim): "Ao se selecionar um Gabinete ou um Monitor ou um Teclado ou um Mouse ou uma Impressora ou um Switch ou outro
 * dispositivo desse tipo, no cabeçalho, deve aparecer um botão para ligações. Ao pressioná-lo, uma janela com todas as conexões daquele objeto
 * [...] com um botão para cada. Ao clicar em um botão de uma conexão, um cabo parte do objeto e é possível ligar em outro [...] Se não, no objeto
 * de destino, deve aparecer (por algum tempo) uma animação de X animada [...] acessível por um botão na janela de propriedades [...] Ao se
 * selecionar vários objetos que podem ser ligados entre si, deve aparecer no cabeçalho um botão para ligar tudo [...] a primeira conexão livre
 * [...] por proximidade [...] um botão que dá acesso a uma janela [...] habilitar um fantasma para ver onde as coisas vão se ligar [...] orbs
 * (em anéis) nas extremidades dos cabos fantasma [...] clicar, arrastar e soltar [...] multicamada [...] grupos por cor [...] cores suaves [...]
 * pontos indicando as conexões que há em cada dispositivo [...] cor [...] USB, VGA, Display Port, com um texto pequeno e proporcional ao tamanho
 * do objeto [...] hover e poder ser clicáveis [...] ligação elétrica também, como uma opção (por padrão habilitada) [...] surge uma tomada
 * elétrica para cada dispositivo que precise de uma e um cabo ligando a ela, a tomada de rede também. Deve ser possível clicar em um cabo e
 * deletar, o CTRL+Z deve funcionar nisso. No 2D, continua a representação das ligações como bézier. Os cabos devem ser objetos do cenário."
 *
 * Como ficou (tudo sobre o simulador de PC já existente — map.pcCabos, PCSim.validarCabo/conectar/desconectar, cabos 3D do PCSim3D):
 *  • Cabeçalho do mapa (linha da ferramenta): com aparelho(s) ligável(is) selecionado(s) aparecem "🔌 Ligações" (janela do aparelho),
 *    "⚡ Ligar tudo" (2 ou mais) e "👻 Planejar ligações" (janela do fantasma). As propriedades de cada aparelho ganham a lista de TODAS as
 *    portas (com o que está ligado em cada uma) e o botão "🔌 Ligações".
 *  • Janela "🔌 Ligações": uma linha por porta (cor do conector, nome, onde a outra ponta está: aparelho — porta) com "🔌 Ligar…" (porta livre:
 *    o cabo sai do aparelho e segue o mouse no 2D; clique no aparelho de destino ou num ponto de porta dele) ou "✖ Soltar". Destino sem porta
 *    compatível livre (ou longe demais) → X vermelho animado nele por 1,5 s e o motivo. A lista se atualiza no lugar (não volta ao topo).
 *  • Pontos das portas: com a janela aberta, no modo "ligar cabo" e no fantasma, cada aparelho na tela mostra um ponto por porta (cor do tipo:
 *    USB, VGA, DisplayPort, HDMI, energia, rede…) com a sigla em texto pequeno proporcional ao aparelho; o ponto sob o mouse cresce e mostra o
 *    nome; clicar num ponto livre começa um cabo ali; clicar num ponto do destino liga naquela porta.
 *  • Clicar num cabo (com a janela aberta / fantasma / modo cabo) seleciona; Delete (ou o ✖ no meio dele) apaga — Ctrl+Z desfaz.
 *  • "⚡ Ligar tudo": liga cada periférico (monitor, teclado, mouse, caixas de som, impressora, switch…) ao computador MAIS PERTO com porta
 *    livre compatível (a primeira livre), vários conjuntos de uma vez; com "Ligação elétrica" (padrão: ligada) cada aparelho que precisa de
 *    energia vai na tomada livre mais perto (até 2,5 m) — ou ganha uma tomada nova ao lado; com "Tomada de rede", cada computador sem rede
 *    ganha um ponto de rede (espelho RJ45) ao lado. Um Ctrl+Z desfaz tudo (cabos e tomadas novas).
 *  • "👻 Planejar ligações": mostra o mesmo plano como FANTASMA (cabos tracejados em cores suaves, uma cor por conjunto, aparelhos do conjunto
 *    com halo da mesma cor), com ORBES em anel nas pontas — arraste um orbe e solte noutro aparelho/porta para mudar aquela ponta; "✔ Aplicar".
 *    Vale para objetos de camadas diferentes (multicamada).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const S = () => window.PCSim, MV = () => window.MapView;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (m, t, d) => { try { Utils.toast(m, { type: t || 'info', duration: d || 2600 }); } catch (e) { /* ignora */ } };
  const redraw = () => { const M = MV(); if (M) M._redrawDirty = true; };
  const CORES = ['#93c5fd', '#86efac', '#fca5a5', '#fcd34d', '#c4b5fd', '#f9a8d4', '#67e8f9', '#fdba74', '#a7f3d0', '#e9d5ff'];
  const SIGLA = { ac: 'AC', hdmi: 'HDMI', dp: 'DP', vga: 'VGA', usbc: 'USB-C', usb: 'USB', p2: 'P2', rj45: 'RJ45', dvi: 'DVI', paralela: 'LPT', svideo: 'S-Vid' };
  const HOST = { desktop: 1, notebook: 1 };
  const VIDEO = ['hdmi', 'dp', 'vga', 'dvi', 'usbc'];

  const mapa = () => { const P = S(); return P ? P.mapaAtivo() : null; };
  const nome = (o) => (o && (o.nome || o.rotulo || (window.ObjectTypes && ObjectTypes.get(o.tipo) && ObjectTypes.get(o.tipo).label) || o.tipo)) || '?';
  const classe = (o) => { try { return S().classeObj(o); } catch (e) { return null; } };
  const portas = (o) => { try { return S().portas(o) || []; } catch (e) { return []; } };
  const conectavel = (o) => { const cl = classe(o); return !!cl && cl !== 'tomada' && portas(o).length > 0; };
  const temPortas = (o) => !!classe(o) && portas(o).length > 0;
  const K = () => S().CONECTORES;
  const css = (t) => (K()[t] && K()[t].css) || '#94a3b8';

  /** objetos selecionados no 2D (clique, Selecionar/laço) */
  function selecionados() {
    const M = MV(), m = M && M._map; if (!m) return [];
    const ids = new Set(); if (M._selectedObjectId) ids.add(M._selectedObjectId);
    (M._toolSelection || new Set()).forEach((k) => { const s = String(k); if (s.indexOf('object:') === 0) ids.add(s.slice(7)); });
    return (m.objects || []).filter((o) => ids.has(o.id));
  }

  // ─────────────────────────── estado ───────────────────────────
  const E = { jan: null, janObj: null, modo: null, mouse: null, xs: [], hover: null, cabSel: null, plano: null, fant: null, arr: null, pontos: false };
  const pontosAtivos = () => !!(E.jan || E.modo || E.fant);

  // ─────────────────────────── geometria das portas no 2D ───────────────────────────
  function pos(map, o, pid) { try { const p = S().posPorta(map, o, pid); return p ? { x: p.x, y: p.z, nx: p.nx, ny: p.nz, h: p.y } : null; } catch (e) { return null; } }
  function canvasXY(ev) { const c = document.querySelector('#map-canvas'); if (!c) return null; const r = c.getBoundingClientRect(); if (!r.width) return null; return { x: (ev.clientX - r.left) * c.width / r.width, y: (ev.clientY - r.top) * c.height / r.height, dentro: ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom }; }
  /** pontos de porta visíveis (cada aparelho na tela) — guardados a cada desenho para o hover/clique */
  let PONTOS = [];
  function objetoEm(map, wx, wy, filtro) {
    let best = null, bd = 1e9;
    (map.objects || []).forEach((o) => { if (!temPortas(o) || (filtro && !filtro(o))) return; const r = Math.max(0.25, Math.hypot(+o.largura || 0.4, +o.profundidade || 0.4) / 2 + 0.12), d = Math.hypot(o.x - wx, o.y - wy); if (d < r && d < bd) { bd = d; best = o; } });
    return best;
  }
  const ocupada = (map, oid, pid) => !!S().caboNaPorta(map, oid, pid);

  // ─────────────────────────── ligar um cabo (2D) ───────────────────────────
  function iniciarCabo(o, pid) {
    const map = mapa(), p = portas(o).find((q) => q.id === pid); if (!map || !p) return;
    if (ocupada(map, o.id, pid)) { toast('Esta porta já tem cabo: solte-o primeiro.', 'warn'); return; }
    E.modo = { a: { obj: o.id, porta: pid }, tipo: p.tipo }; E.cabSel = null;
    toast('🔌 Cabo ' + (SIGLA[p.tipo] || p.tipo) + ' saindo de "' + nome(o) + '": clique no aparelho de destino (ou num ponto de porta dele). Esc cancela.', 'info', 4200);
    redraw();
  }
  function cancelarCabo() { if (!E.modo) return; E.modo = null; redraw(); }
  function marcarX(o, motivo) { E.xs.push({ x: o.x, y: o.y, r: Math.max(0.3, Math.hypot(+o.largura || 0.4, +o.profundidade || 0.4) / 2), t0: performance.now() }); if (motivo) toast('✖ ' + motivo, 'error', 3200); animar(); }
  /** liga a ponta A (E.modo.a) no objeto `ob` (na porta `pidB`, se dada; senão na primeira porta livre compatível) */
  function ligarEm(ob, pidB) {
    const map = mapa(), P = S(), a = E.modo.a, tipo = E.modo.tipo; let motivo = null;
    const cands = pidB ? portas(ob).filter((q) => q.id === pidB) : portas(ob).filter((q) => q.tipo === tipo);
    if (!cands.length) motivo = '"' + nome(ob) + '" não tem porta ' + (SIGLA[tipo] || tipo) + (pidB ? ' nesse ponto' : '') + '.';
    for (const q of cands) { const m = P.validarCabo(map, a, { obj: ob.id, porta: q.id }); if (!m) { const r = P.conectar(a, { obj: ob.id, porta: q.id }); if (r && r.ok) { E.modo = null; atualizarJanela(); redraw(); return true; } motivo = r && r.motivo; } else motivo = motivo || m; }
    marcarX(ob, motivo || 'Não dá para ligar aqui.'); return false;
  }

  // ─────────────────────────── plano (Ligar tudo / fantasma) ───────────────────────────
  const OPC = { eletrica: true, rede: false };
  try { const s = JSON.parse(localStorage.getItem('ligacoes367') || '{}'); if (typeof s.eletrica === 'boolean') OPC.eletrica = s.eletrica; if (typeof s.rede === 'boolean') OPC.rede = s.rede; } catch (e) { /* ignora */ }
  const gravarOpc = () => { try { localStorage.setItem('ligacoes367', JSON.stringify(OPC)); } catch (e) { /* ignora */ } };
  function planejar(objs) {
    const map = mapa(), P = S(); if (!map || !P) return { itens: [], novas: [] };
    const usado = new Set(), u = (oid, pid) => oid + '|' + pid, livre = (oid, pid) => !usado.has(u(oid, pid)) && !ocupada(map, oid, pid);
    /* [378ª] a altura entra na distância e o andar é o de verdade. CAUSA: nos prédios de peças tudo tem piso 0, e o mais perto na planta podia estar noutro andar */
    const outroAndar = (a, b) => !(window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(a, b) : (a.piso || 0) === (b.piso || 0)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, (+a.elevacao || 0) - (+b.elevacao || 0)), itens = [], novas = [];
    const hosts = objs.filter((o) => HOST[classe(o)]), grupoDe = new Map(); hosts.forEach((h, i) => grupoDe.set(h.id, i));
    const alcance = (oa, pa, ob, pb, tipo) => { const A = pos(map, oa, pa), B = pos(map, ob, pb); if (!A || !B) return true; return Math.hypot(A.x - B.x, A.y - B.y, (A.h || 0) - (B.h || 0)) * 1.25 <= ((K()[tipo] || {}).max || 3); };
    const add = (oa, pa, ob, pb, tipo, g) => { usado.add(u(oa.id, pa)); usado.add(u(ob.id, pb)); itens.push({ a: { obj: oa.id, porta: pa }, b: { obj: ob.id, porta: pb }, tipo, grupo: g }); };
    /* periféricos → computador mais perto com porta livre compatível */
    objs.filter((o) => !HOST[classe(o)] && conectavel(o)).forEach((o) => {
      const cl = classe(o), ps = portas(o).filter((p) => p.tipo !== 'ac' && livre(o.id, p.id));
      if (cl === 'monitor' && P.cabosDe(map, o.id).some((c) => VIDEO.indexOf(c.tipo) >= 0)) return;   /* monitor já tem vídeo */
      if ((cl === 'teclado' || cl === 'mouse' || cl === 'som') && !ps.length) return;
      const ordem = hosts.slice().sort((x, y) => dist(x, o) - dist(y, o)); let feito = false;
      for (const h of ordem) {
        if (outroAndar(h, o)) continue;
        const usadas = new Set();
        for (const p of ps) {
          if (cl === 'monitor' && (VIDEO.indexOf(p.tipo) < 0 || feito)) continue;
          if (cl === 'rede' && feito) break;
          const q = portas(h).find((x) => x.tipo === p.tipo && x.ativa !== false && !(x.id.indexOf('_gpu') >= 0 && !P.temGpu(h)) && livre(h.id, x.id) && !usadas.has(x.id) && alcance(o, p.id, h, x.id, p.tipo));
          if (!q) continue; usadas.add(q.id); add(o, p.id, h, q.id, p.tipo, grupoDe.get(h.id)); feito = true;
          if (cl === 'monitor' || cl === 'impressora' || cl === 'rede') break;
        }
        if (!feito && cl === 'monitor') {   /* adaptador ativo (como os de verdade): saída HDMI/DP/DVI do PC → VGA/HDMI do monitor */
          const pm = ps.find((p) => VIDEO.indexOf(p.tipo) >= 0);
          const q = pm && ['hdmi', 'dp', 'dvi', 'vga', 'usbc'].map((t) => portas(h).find((x) => x.tipo === t && x.tipo !== pm.tipo && x.ativa !== false && !(x.id.indexOf('_gpu') >= 0 && !P.temGpu(h)) && livre(h.id, x.id) && alcance(o, pm.id, h, x.id, pm.tipo))).find(Boolean);
          if (q) { add(o, pm.id, h, q.id, pm.tipo, grupoDe.get(h.id)); itens[itens.length - 1].adapt = q.tipo + '-' + pm.tipo; feito = true; }
        }
        if (feito) break;
      }
    });
    /* energia: tomada livre mais perto (até 2,5 m) ou tomada nova ao lado */
    if (OPC.eletrica) objs.forEach((o) => {
      if (o.tipo === 'pc_mini' && window.FonteMiniPC365 && FonteMiniPC365.alimenta && FonteMiniPC365.alimenta(map, o)) return;   /* [378ª] já está na fonte externa que ficou na mesa */
      const pa = portas(o).find((p) => p.tipo === 'ac' && !p.saida && !(P.ehSaidaAc && P.ehSaidaAc(o, p)) && livre(o.id, p.id)); if (!pa) return;
      const g = HOST[classe(o)] ? grupoDe.get(o.id) : (itens.find((it) => it.a.obj === o.id) || {}).grupo;
      let best = null; (map.objects || []).forEach((t) => {
        if (t.id === o.id || outroAndar(t, o)) return; const d = dist(t, o); if (d > 2.5) return;
        portas(t).forEach((q) => { if (q.tipo !== 'ac' || !(P.ehSaidaAc && P.ehSaidaAc(t, q)) || !livre(t.id, q.id)) return; if (!best || d < best.d) best = { t, q, d }; });
      });
      if (best) { add(o, pa.id, best.t, best.q.id, 'ac', g); return; }
      let nv = novas.find((n) => n.tipo === 'tomada-dupla' && n.livres > 0 && Math.hypot(n.x - o.x, n.y - o.y) < 1.5 && (n.piso || 0) === (o.piso || 0) && !outroAndar(n.dono || n, o));
      if (!nv) { const v = atras(o, 0.35); nv = { id: 'nova367_' + novas.length, tipo: 'tomada-dupla', x: v.x, y: v.y, piso: o.piso || 0, layerId: o.layerId, livres: 2, rot: 'tomada', dono: o }; novas.push(nv); }
      nv.livres--; usado.add(u(o.id, pa.id)); itens.push({ a: { obj: o.id, porta: pa.id }, b: { nova: nv.id }, tipo: 'ac', grupo: g });
    });
    /* rede: ponto de rede (espelho RJ45) para cada computador sem cabo de rede */
    if (OPC.rede) hosts.forEach((h) => {
      const pr = portas(h).find((p) => p.tipo === 'rj45' && livre(h.id, p.id)); if (!pr || P.cabosDe(map, h.id).some((c) => c.tipo === 'rj45')) return;
      const v = atras(h, 0.45, 0.25), nv = { id: 'nova367_' + novas.length, tipo: 'espelho1', x: v.x, y: v.y, piso: h.piso || 0, layerId: h.layerId, livres: 0, rot: 'rede', dono: h };
      novas.push(nv); usado.add(u(h.id, pr.id)); itens.push({ a: { obj: h.id, porta: pr.id }, b: { nova: nv.id }, tipo: 'rj45', grupo: grupoDe.get(h.id) });
    });
    return { itens, novas };
  }
  /** ponto atrás do aparelho (−Z local), deslocado de `lado` para o lado */
  function atras(o, d, lado) { const a = (window.objAnguloToRotY ? objAnguloToRotY(o.angulo) : -((o.angulo || 0) * Math.PI / 180)), c = Math.cos(a), s = Math.sin(a), lx = lado || 0, lz = -(+o.profundidade || 0.4) / 2 - d; return { x: o.x + lx * c + lz * s, y: o.y - lx * s + lz * c }; }

  /** aplica o plano: cria as tomadas novas, liga todos os cabos — um só Ctrl+Z desfaz tudo */
  function aplicar(plano) {
    const map = mapa(), P = S(), M = MV(); if (!map || !P || !plano) return { ok: 0, falhas: [] };
    const antesC = JSON.stringify(P.cabos(map)), criados = [], idNova = {}, falhas = []; let ok = 0;
    plano.novas.forEach((n) => {
      if (!plano.itens.some((it) => it.b.nova === n.id)) return;
      /* [378ª] a tomada nova nasce no piso do andar do aparelho (num prédio de peças, piso 0 + altura do andar) */
      const d = n.dono, alt = +map.alturaPiso || 2.8, k = d && d.edificio && Number.isFinite(+d.edificio.andar) ? +d.edificio.andar : d && (+d.elevacao || 0) >= alt ? Math.floor((+d.elevacao + 0.05) / alt) : null, base = k == null ? 0 : k * alt + 0.15;
      try { const o = Mapping.addObject(map, n.x, n.y, n.tipo, Object.assign({}, d && d.edificioId ? { edificioId: d.edificioId, edificio: { andar: k, papel: 'tomada' } } : {}, { piso: n.piso, layerId: n.layerId, elevacao: +(base + 0.3).toFixed(3), nome: n.rot === 'rede' ? 'Ponto de rede (ligar tudo)' : 'Tomada (ligar tudo)' })); if (o) { idNova[n.id] = o.id; criados.push(o); } } catch (e) { console.warn('[367 ligações] tomada nova', e); }
    });
    try { P._idxObj = null; } catch (e) { /* ignora */ }
    plano.itens.forEach((it) => {
      let b = it.b; if (b.nova) { const id = idNova[b.nova], o = id && P.obj(id, map); if (!o) { falhas.push('tomada nova não criada'); return; } const q = portas(o).find((x) => x.tipo === it.tipo && !ocupada(map, o.id, x.id)); if (!q) { falhas.push('tomada nova sem porta ' + it.tipo); return; } b = { obj: o.id, porta: q.id }; }
      const m = it.adapt ? (ocupada(map, it.a.obj, it.a.porta) || ocupada(map, b.obj, b.porta) ? 'Porta já ocupada.' : null) : P.validarCabo(map, it.a, b); if (m) { falhas.push(m); return; }
      const cabo = { id: 'cabo_' + Math.random().toString(36).slice(2, 9), tipo: it.tipo, a: it.a, b }; if (it.adapt) cabo.adapt366 = it.adapt;
      P.cabos(map).push(cabo); ok++;
    });
    const depoisC = JSON.stringify(P.cabos(map)), ids = criados.map((o) => o.id), copias = criados.map((o) => JSON.parse(JSON.stringify(o)));
    const refazer = (cab, comObjs) => {
      if (comObjs) copias.forEach((o) => { if (!(map.objects || []).some((x) => x.id === o.id)) map.objects.push(JSON.parse(JSON.stringify(o))); });
      else map.objects = (map.objects || []).filter((o) => ids.indexOf(o.id) < 0);
      const L = P.cabos(map); L.splice(0, L.length, ...JSON.parse(cab)); P._idxObj = null;
      depoisDeMudar(map, true);
    };
    if (ok || criados.length) {
      try { if (window.History && History.push) History.push({ label: '⚡ Ligar tudo (' + ok + ' cabos' + (criados.length ? ', ' + criados.length + ' tomadas' : '') + ')', undo: async () => refazer(antesC, false), redo: async () => refazer(depoisC, true) }); } catch (e) { /* ignora */ }
      depoisDeMudar(map, criados.length > 0);
    }
    void M; return { ok, novas: criados.length, falhas };
  }
  function depoisDeMudar(map, objs) {
    const P = S(); try { if (window.PCSim3D) PCSim3D.marcarCabos(); } catch (e) { /* ignora */ }
    try { P.salvar(map); P.atualizar(map, { forcar: true }); } catch (e) { /* ignora */ }
    if (objs) { try { const M = MV(); if (M && M._map === map && M._saveMap) M._saveMap('ligacoes367'); } catch (e) { /* ignora */ } try { const V = window.View3D; if (V && V._engine && V._map && V._map.id === map.id && V._engine.setScene) { /* o 3D aberto recarrega na volta */ } } catch (e) { /* ignora */ } }
    atualizarJanela(); redraw();
  }
  function ligarTudo(objs) {
    objs = (objs || selecionados()).filter((o) => temPortas(o));
    if (!objs.length) { toast('Selecione os aparelhos (computadores, monitores, teclados, mouses, impressoras…).', 'warn'); return; }
    const pl = planejar(objs); if (!pl.itens.length) { toast('Nada a ligar: tudo já está ligado ou não há porta livre compatível ao alcance.', 'info'); return; }
    const r = aplicar(pl);
    toast('⚡ ' + r.ok + ' cabo(s) ligado(s)' + (r.novas ? ' · ' + r.novas + ' tomada(s)/ponto(s) novo(s)' : '') + (r.falhas.length ? ' · ' + r.falhas.length + ' não deu: ' + r.falhas[0] : '') + ' — Ctrl+Z desfaz.', r.falhas.length ? 'warn' : 'ok', 4200);
  }

  // ─────────────────────────── janela "🔌 Ligações" ───────────────────────────
  function linhasPortas(map, o, compacto) {
    const P = S(); return portas(o).map((p) => {
      const c = P.caboNaPorta(map, o.id, p.id), outra = c ? (c.a.obj === o.id && c.a.porta === p.id ? c.b : c.a) : null, o2 = outra && P.obj(outra.obj, map), p2 = o2 && portas(o2).find((x) => x.id === outra.porta);
      const dest = c ? (o2 ? nome(o2) + ' — ' + ((p2 && p2.rotulo) || outra.porta) : '(aparelho apagado)') : 'livre';
      return { p, c, dest, html: '<span class="lig367-dot" style="background:' + css(p.tipo) + '"></span><span class="lig367-por" title="' + esc((K()[p.tipo] || {}).rotulo || p.tipo) + '">' + esc(p.rotulo || p.id) + (p.ativa === false ? ' <i>(inativa)</i>' : '') + '</span><span class="lig367-dest' + (c ? '' : ' livre') + '">' + (c ? '→ ' : '') + esc(dest) + '</span>' + (compacto ? '' : (c ? '<button type="button" class="btn sm secondary" data-lig-solta="' + esc(c.id) + '" title="Desliga este cabo (Ctrl+Z desfaz)">✖ Soltar</button>' : '<button type="button" class="btn sm" data-lig-porta="' + esc(p.id) + '" title="O cabo sai desta porta: clique no aparelho de destino no mapa 2D">🔌 Ligar…</button>')) };
    });
  }
  function estilo() {
    if (document.getElementById('lig367-css')) return; const s = document.createElement('style'); s.id = 'lig367-css';
    s.textContent = '.lig367-l{display:grid;grid-template-columns:12px minmax(90px,1fr) minmax(100px,1.4fr) auto;gap:4px 6px;align-items:center;font-size:12px}.lig367-dot{width:10px;height:10px;border-radius:50%;display:inline-block;box-shadow:0 0 0 1px rgba(0,0,0,.4)}.lig367-dest{opacity:.9;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.lig367-dest.livre{opacity:.5;font-style:italic}.lig367-lista{max-height:min(52vh,460px);overflow:auto}.lig367-pp{display:grid;grid-template-columns:12px minmax(80px,1fr) minmax(90px,1.3fr);gap:2px 6px;align-items:center;font-size:11.5px;margin:3px 0}';
    document.head.appendChild(s);
  }
  function abrirJanela(o) {
    const F = window.Ferr344; if (!F || !o) return; estilo();
    if (E.jan) try { E.jan.fechar(); } catch (e) { /* ignora */ }
    const j = F.janela({ classe: 'lig367', titulo: '🔌 Ligações', sub: nome(o), largura: 520, aoFechar: () => { E.jan = null; E.janObj = null; cancelarCabo(); E.cabSel = null; redraw(); } });
    E.jan = j; E.janObj = o.id;
    j.corpo.innerHTML = '<div class="jDica">Cada porta do aparelho e onde a outra ponta do cabo está. "🔌 Ligar…": o cabo sai da porta e segue o mouse no mapa 2D — clique no aparelho de destino ou num ponto de porta dele. Clique num cabo no mapa para selecioná-lo; Delete apaga (Ctrl+Z desfaz).</div><div class="lig367-lista"></div>'
      + '<div class="jLinha"><button type="button" class="btn sm" data-lig-tudo>⚡ Ligar o que falta (aparelhos perto)</button><button type="button" class="btn sm secondary" data-lig-fant>👻 Planejar ligações…</button></div>';
    j.corpo.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return; const map = mapa(), ob = S().obj(E.janObj, map); if (!ob) return;
      if (b.dataset.ligPorta) iniciarCabo(ob, b.dataset.ligPorta);
      else if (b.dataset.ligSolta) { S().desconectar(b.dataset.ligSolta); atualizarJanela(); redraw(); }
      else if (b.hasAttribute('data-lig-tudo')) { const viz = (map.objects || []).filter((x) => temPortas(x) && x.id !== ob.id && (window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(x, ob) : (x.piso || 0) === (ob.piso || 0)) && Math.hypot(x.x - ob.x, x.y - ob.y) < 3); ligarTudo([ob].concat(viz)); }
      else if (b.hasAttribute('data-lig-fant')) abrirFantasma([ob].concat((map.objects || []).filter((x) => conectavel(x) && x.id !== ob.id && (window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(x, ob) : (x.piso || 0) === (ob.piso || 0)) && Math.hypot(x.x - ob.x, x.y - ob.y) < 3)));
    });
    atualizarJanela(); redraw();
  }
  function atualizarJanela() {
    if (!E.jan || !E.jan.el.isConnected) return; const map = mapa(), o = map && S().obj(E.janObj, map); if (!o) return;
    const L = E.jan.corpo.querySelector('.lig367-lista'), st = L.scrollTop;
    L.innerHTML = '<div class="lig367-l">' + linhasPortas(map, o).map((l) => l.html).join('') + '</div>';
    L.scrollTop = st;
  }

  // ─────────────────────────── janela do fantasma ───────────────────────────
  function abrirFantasma(objs) {
    const F = window.Ferr344; if (!F) return; estilo();
    objs = (objs && objs.length ? objs : selecionados()).filter((o) => temPortas(o));
    if (!objs.length) { toast('Selecione os aparelhos que quer ligar (ou abra pelo botão de um aparelho).', 'warn'); return; }
    if (E.fant) try { E.fant.j.fechar(); } catch (e) { /* ignora */ }
    const j = F.janela({ classe: 'fant367', titulo: '👻 Planejar ligações', sub: objs.length + ' aparelho(s)', largura: 440, aoFechar: () => { E.fant = null; E.arr = null; redraw(); } });
    E.fant = { j, ids: objs.map((o) => o.id), plano: null };
    j.corpo.innerHTML = '<div class="jDica">Os cabos aparecem como fantasma (tracejados, uma cor suave por conjunto). Arraste o orbe (anel) da ponta de um cabo e solte noutro aparelho ou ponto de porta para mudar a ligação. Nada é gravado até "✔ Aplicar".</div>'
      + '<div class="jLinha"><label><input type="checkbox" data-fo="eletrica"' + (OPC.eletrica ? ' checked' : '') + '> ⚡ Ligação elétrica (tomada para cada aparelho)</label></div>'
      + '<div class="jLinha"><label><input type="checkbox" data-fo="rede"' + (OPC.rede ? ' checked' : '') + '> 🌐 Tomada de rede para cada computador</label></div>'
      + '<div class="jLinha" data-fres></div><div class="jLinha"><button type="button" class="btn sm" data-fa="aplicar">✔ Aplicar</button><button type="button" class="btn sm secondary" data-fa="refazer">↻ Refazer o plano</button><button type="button" class="btn sm secondary" data-fa="fechar">Fechar</button></div>';
    j.corpo.querySelectorAll('[data-fo]').forEach((c) => c.addEventListener('change', () => { OPC[c.dataset.fo] = c.checked; gravarOpc(); replanejar(); }));
    j.corpo.querySelector('[data-fa="aplicar"]').onclick = () => { const r = aplicar(E.fant.plano); toast('✔ ' + r.ok + ' cabo(s) ligado(s)' + (r.novas ? ' · ' + r.novas + ' tomada(s) nova(s)' : '') + (r.falhas.length ? ' · ' + r.falhas.length + ' não deu (' + r.falhas[0] + ')' : '') + ' — Ctrl+Z desfaz.', r.falhas.length ? 'warn' : 'ok', 4200); j.fechar(); };
    j.corpo.querySelector('[data-fa="refazer"]').onclick = () => replanejar();
    j.corpo.querySelector('[data-fa="fechar"]').onclick = () => j.fechar();
    replanejar();
  }
  function replanejar() {
    if (!E.fant) return; const map = mapa(), objs = E.fant.ids.map((id) => S().obj(id, map)).filter(Boolean);
    E.fant.plano = planejar(objs); resumoFant(); redraw();
  }
  function resumoFant() {
    if (!E.fant) return; const pl = E.fant.plano, r = E.fant.j.corpo.querySelector('[data-fres]'); if (!r) return;
    const por = {}; pl.itens.forEach((it) => { por[it.tipo] = (por[it.tipo] || 0) + 1; });
    r.innerHTML = '<span class="jDica">' + (pl.itens.length ? pl.itens.length + ' cabo(s): ' + Object.keys(por).map((t) => '<b style="color:' + css(t) + '">' + (SIGLA[t] || t) + '</b> ' + por[t]).join(' · ') + (pl.novas.length ? ' · ' + pl.novas.length + ' tomada(s)/ponto(s) novo(s)' : '') : 'Nada a ligar: tudo já ligado ou sem porta livre compatível ao alcance.') + '</span>';
  }

  // ─────────────────────────── desenho no 2D ───────────────────────────
  function desenhar(ctx, R) {
    const map = R.mapData, P = S(); if (!map || !P || !pontosAtivos()) { PONTOS = []; return; }
    const W = (x, y) => R.worldToScreen(x, y), z = (R.view && R.view.zoom) || 32, cw = ctx.canvas.width, ch = ctx.canvas.height;
    ctx.save();
    /* fantasma: halo dos conjuntos, cabos tracejados e orbes */
    if (E.fant && E.fant.plano) {
      const pl = E.fant.plano, cor = (g) => CORES[(g == null ? 9 : g) % CORES.length];
      const grupos = new Map(); pl.itens.forEach((it) => { [it.a.obj, it.b.obj].forEach((id) => { if (id && !grupos.has(id)) grupos.set(id, it.grupo); }); });
      grupos.forEach((g, id) => { const o = P.obj(id, map); if (!o) return; const p = W(o.x, o.y), r = Math.max(10, z * Math.hypot(+o.largura || 0.4, +o.profundidade || 0.4) / 2 + 6); ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 7); ctx.fillStyle = cor(g) + '26'; ctx.fill(); ctx.strokeStyle = cor(g) + 'aa'; ctx.lineWidth = 1.5; ctx.setLineDash([]); ctx.stroke(); });
      pl.novas.forEach((n) => { const p = W(n.x, n.y), s = Math.max(6, z * 0.1); ctx.setLineDash([3, 3]); ctx.strokeStyle = '#e5e7eb'; ctx.lineWidth = 1.2; ctx.strokeRect(p.x - s / 2, p.y - s / 2, s, s); ctx.fillStyle = '#e5e7eb'; ctx.font = '10px sans-serif'; ctx.textAlign = 'center'; ctx.fillText(n.rot === 'rede' ? 'RJ45 nova' : 'tomada nova', p.x, p.y - s / 2 - 3); });
      pl.itens.forEach((it, i) => {
        const A = pontaPlano(map, it.a), B = E.arr && E.arr.i === i ? { x: E.arr.w.x, y: E.arr.w.y, nx: 0, ny: 0 } : pontaPlano(map, it.b, pl); if (!A || !B) return;
        const pa = W(A.x, A.y), pb = W(B.x, B.y), pa2 = W(A.x + A.nx * 0.15, A.y + A.ny * 0.15), pb2 = W(B.x + B.nx * 0.15, B.y + B.ny * 0.15);
        ctx.setLineDash([6, 4]); ctx.strokeStyle = cor(it.grupo); ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.bezierCurveTo(pa2.x, pa2.y, pb2.x, pb2.y, pb.x, pb.y); ctx.stroke();
        ctx.setLineDash([]); [[pa, 'a'], [pb, 'b']].forEach(([p, k]) => { ctx.beginPath(); ctx.arc(p.x, p.y, 7, 0, 7); ctx.strokeStyle = cor(it.grupo); ctx.lineWidth = 2.5; ctx.stroke(); ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, 7); ctx.fillStyle = css(it.tipo); ctx.fill(); it['_s' + k] = p; });
      });
    }
    /* pontos de porta dos aparelhos na tela (com zoom suficiente) */
    PONTOS = []; const ROT = [];
    if (z >= 14) (map.objects || []).forEach((o) => {
      if (!temPortas(o)) return; if (R._pisoVisible && !R._pisoVisible(o)) return;
      const c0 = W(o.x, o.y); if (c0.x < -60 || c0.y < -60 || c0.x > cw + 60 || c0.y > ch + 60) return;
      const tamPx = z * Math.max(+o.largura || 0.3, +o.profundidade || 0.3), fs = Math.max(6, Math.min(11, tamPx * 0.11)), r0 = Math.max(2.2, Math.min(4.5, tamPx * 0.04));
      const ps = portas(o); ps.forEach((p, i) => {
        const w = pos(map, o, p.id); if (!w) return; let s = W(w.x, w.y);
        /* portas na mesma face ficam umas sobre as outras no 2D: espalha um pouco ao longo da face */
        const dup = PONTOS.filter((q) => q.o === o && Math.hypot(q.s.x - s.x, q.s.y - s.y) < r0 * 2.2).length; if (dup) { const tx = -(w.ny || 0), ty = (w.nx || 0); s = { x: s.x + tx * dup * r0 * 2.4, y: s.y + ty * dup * r0 * 2.4 }; }
        const oc = ocupada(map, o.id, p.id), hv = E.hover && E.hover.o === o && E.hover.p.id === p.id, rr = hv ? r0 * 1.8 : r0;
        ctx.beginPath(); ctx.arc(s.x, s.y, rr, 0, 7); ctx.fillStyle = css(p.tipo); ctx.globalAlpha = oc ? 0.55 : 1; ctx.fill(); ctx.globalAlpha = 1; ctx.lineWidth = oc ? 1 : 1.4; ctx.strokeStyle = oc ? '#111' : '#f8fafc'; ctx.stroke();
        if (tamPx > 28 || hv) { ctx.font = (hv ? 'bold ' : '') + fs + 'px sans-serif'; const t = hv ? (p.rotulo || p.id) + (oc ? ' (ocupada)' : '') : (SIGLA[p.tipo] || p.tipo), tw = ctx.measureText(t).width, bx = { x0: s.x - tw / 2 - 1, x1: s.x + tw / 2 + 1, y0: s.y - rr - 1 - fs, y1: s.y - rr - 1 };
          /* sem sobrepor: portas juntas (traseira do PC) mostram a sigla só onde cabe; o nome completo aparece no hover */
          if (hv || !ROT.some((q) => q.x0 < bx.x1 && q.x1 > bx.x0 && q.y0 < bx.y1 && q.y1 > bx.y0)) { ROT.push(bx); ctx.fillStyle = '#e5e7eb'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom'; ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(0,0,0,.65)'; ctx.strokeText(t, s.x, s.y - rr - 1); ctx.fillText(t, s.x, s.y - rr - 1); } }
        PONTOS.push({ o, p, s, r: rr });
        void i;
      });
    });
    /* cabo selecionado */
    if (E.cabSel) { const c = P.cabos(map).find((x) => x.id === E.cabSel); if (!c) E.cabSel = null; else { const pts = curva(map, R, c); if (pts) { ctx.setLineDash([]); ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(250,204,21,.55)'; ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke(); const m = pts[Math.floor(pts.length / 2)]; E.cabSel_x = { x: m.x, y: m.y }; ctx.beginPath(); ctx.arc(m.x, m.y, 9, 0, 7); ctx.fillStyle = '#dc2626'; ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(m.x - 4, m.y - 4); ctx.lineTo(m.x + 4, m.y + 4); ctx.moveTo(m.x + 4, m.y - 4); ctx.lineTo(m.x - 4, m.y + 4); ctx.stroke(); } } }
    /* cabo seguindo o mouse */
    if (E.modo && E.mouse) { const o = P.obj(E.modo.a.obj, map), A = o && pos(map, o, E.modo.a.porta); if (A) { const pa = W(A.x, A.y), pa2 = W(A.x + A.nx * 0.2, A.y + A.ny * 0.2), pb = W(E.mouse.x, E.mouse.y); ctx.setLineDash([]); ctx.strokeStyle = css(E.modo.tipo); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(pa.x, pa.y); ctx.quadraticCurveTo(pa2.x, pa2.y, pb.x, pb.y); ctx.stroke(); ctx.beginPath(); ctx.arc(pb.x, pb.y, 5, 0, 7); ctx.fillStyle = css(E.modo.tipo); ctx.fill(); } }
    /* X animados */
    const agora = performance.now(); E.xs = E.xs.filter((x) => agora - x.t0 < 1500);
    E.xs.forEach((x) => { const k = (agora - x.t0) / 1500, p = W(x.x, x.y), r = Math.max(10, x.r * z) * (0.7 + 0.3 * Math.sin(k * Math.PI * 6)); ctx.globalAlpha = 1 - k * k; ctx.strokeStyle = '#ef4444'; ctx.lineWidth = 4; ctx.setLineDash([]); ctx.beginPath(); ctx.moveTo(p.x - r, p.y - r); ctx.lineTo(p.x + r, p.y + r); ctx.moveTo(p.x + r, p.y - r); ctx.lineTo(p.x - r, p.y + r); ctx.stroke(); ctx.globalAlpha = 1; });
    ctx.restore();
  }
  function pontaPlano(map, e, pl) {
    if (e.nova) { const n = (pl || (E.fant && E.fant.plano) || { novas: [] }).novas.find((x) => x.id === e.nova); return n ? { x: n.x, y: n.y, nx: 0, ny: 0 } : null; }
    const o = S().obj(e.obj, map); return o ? pos(map, o, e.porta) : null;
  }
  function curva(map, R, c) {
    const P = S(), oa = P.obj(c.a.obj, map), ob = P.obj(c.b.obj, map); if (!oa || !ob) return null; const A = pos(map, oa, c.a.porta), B = pos(map, ob, c.b.porta); if (!A || !B) return null;
    const W = (x, y) => R.worldToScreen(x, y), p0 = W(A.x, A.y), p1 = W(A.x + A.nx * 0.12, A.y + A.ny * 0.12), p2 = W(B.x + B.nx * 0.12, B.y + B.ny * 0.12), p3 = W(B.x, B.y), out = [];
    for (let i = 0; i <= 16; i++) { const t = i / 16, u = 1 - t; out.push({ x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x, y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y }); }
    return out;
  }
  function caboEm(map, R, sx, sy) {
    let best = null, bd = 7; S().cabos(map).forEach((c) => { const pts = curva(map, R, c); if (!pts) return; for (let i = 1; i < pts.length; i++) { const d = distSeg(sx, sy, pts[i - 1], pts[i]); if (d < bd) { bd = d; best = c; } } });
    return best;
  }
  function distSeg(px, py, a, b) { const dx = b.x - a.x, dy = b.y - a.y, L = dx * dx + dy * dy; let t = L ? ((px - a.x) * dx + (py - a.y) * dy) / L : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(px - a.x - t * dx, py - a.y - t * dy); }
  let _raf = 0; function animar() { if (_raf) return; const f = () => { _raf = 0; redraw(); if (E.xs.length) _raf = requestAnimationFrame(f); }; _raf = requestAnimationFrame(f); }

  // ─────────────────────────── mouse e teclado no 2D ───────────────────────────
  const pontoEm = (s) => { let b = null, bd = 1e9; PONTOS.forEach((q) => { const d = Math.hypot(q.s.x - s.x, q.s.y - s.y); if (d <= Math.max(7, q.r + 4) && d < bd) { bd = d; b = q; } }); return b; };
  function noMapa2D() { const M = MV(); return !!(M && M._map && M._renderer && document.querySelector('#map-canvas')); }
  document.addEventListener('pointermove', (ev) => {
    if (!pontosAtivos() || !noMapa2D()) return; const s = canvasXY(ev); if (!s || !s.dentro) return; const R = MV()._renderer, w = R.screenToWorld(s.x, s.y);
    const h = pontoEm(s), mud = (h && (!E.hover || E.hover.p !== h.p || E.hover.o !== h.o)) || (!h && E.hover);
    E.hover = h; if (E.modo) { E.mouse = { x: w.x, y: w.y }; redraw(); } else if (E.arr) { E.arr.w = { x: w.x, y: w.y }; redraw(); } else if (mud) redraw();
    const c = document.querySelector('#map-canvas'); if (c) c.style.cursor = h || E.modo || E.arr ? 'pointer' : '';
  }, true);
  document.addEventListener('pointerdown', (ev) => {
    if (!pontosAtivos() || ev.button !== 0 || !noMapa2D()) return; const s = canvasXY(ev); if (!s || !s.dentro || ev.target !== document.querySelector('#map-canvas')) return;
    const M = MV(), R = M._renderer, map = mapa(), w = R.screenToWorld(s.x, s.y), P = S(); let usei = false;
    const pegar = () => { usei = true; ev.preventDefault(); ev.stopPropagation(); ev.stopImmediatePropagation(); };
    /* orbe do fantasma */
    if (E.fant && E.fant.plano && !E.modo) { const pl = E.fant.plano; for (let i = 0; i < pl.itens.length; i++) { const it = pl.itens[i]; for (const k of ['b', 'a']) { const p = it['_s' + k]; if (p && Math.hypot(p.x - s.x, p.y - s.y) < 10) { E.arr = { i, k, w: { x: w.x, y: w.y } }; if (k === 'a') { const t = it.a; it.a = it.b.nova ? it.a : it.b; it.b = t; } pegar(); return; } } } }
    /* ✖ do cabo selecionado */
    if (E.cabSel && E.cabSel_x && Math.hypot(E.cabSel_x.x - s.x, E.cabSel_x.y - s.y) < 10) { P.desconectar(E.cabSel); E.cabSel = null; atualizarJanela(); redraw(); pegar(); return; }
    const pt = pontoEm(s);
    if (E.modo) { pegar(); if (pt) ligarEm(pt.o, pt.p.id); else { const o = objetoEm(map, w.x, w.y, (x) => x.id !== E.modo.a.obj); if (o) ligarEm(o); else cancelarCabo(); } return; }
    if (pt) { pegar(); const c = P.caboNaPorta(map, pt.o.id, pt.p.id); if (c) { E.cabSel = c.id; redraw(); } else iniciarCabo(pt.o, pt.p.id); return; }
    const c = caboEm(map, R, s.x, s.y); if (c) { pegar(); E.cabSel = c.id; redraw(); return; }
    if (E.cabSel) { E.cabSel = null; redraw(); }
    void usei;
  }, true);
  document.addEventListener('pointerup', (ev) => {
    if (!E.arr || !E.fant) return; const s = canvasXY(ev), M = MV(), map = mapa(), pl = E.fant.plano, it = pl && pl.itens[E.arr.i]; E.arr = null; if (!s || !it || !M) { redraw(); return; }
    const R = M._renderer, w = R.screenToWorld(s.x, s.y), pt = pontoEm(s), alvo = pt ? pt.o : objetoEm(map, w.x, w.y, (x) => x.id !== it.a.obj);
    if (!alvo) { redraw(); return; }
    const q = pt ? (pt.p.tipo === it.tipo ? pt.p : null) : portas(alvo).find((x) => x.tipo === it.tipo && !ocupada(map, alvo.id, x.id) && !pl.itens.some((y) => y !== it && ((y.a.obj === alvo.id && y.a.porta === x.id) || (y.b.obj === alvo.id && y.b.porta === x.id))));
    if (!q || ocupada(map, alvo.id, q.id)) { marcarX(alvo, '"' + nome(alvo) + '" não tem porta ' + (SIGLA[it.tipo] || it.tipo) + ' livre.'); redraw(); return; }
    it.b = { obj: alvo.id, porta: q.id }; resumoFant(); redraw();
  }, true);
  document.addEventListener('keydown', (ev) => {
    if (ev.target && /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName)) return;
    if (ev.key === 'Escape' && E.modo) { cancelarCabo(); ev.stopPropagation(); ev.preventDefault(); return; }
    if ((ev.key === 'Delete' || ev.key === 'Backspace') && E.cabSel && pontosAtivos()) { S().desconectar(E.cabSel); E.cabSel = null; atualizarJanela(); redraw(); ev.stopPropagation(); ev.preventDefault(); }
  }, true);

  // ─────────────────────────── cabeçalho e propriedades ───────────────────────────
  function ganchoCab() {
    const M = MV(); if (!M || typeof M._updateToolCtx !== 'function') return false; if (M._lig367) return true; M._lig367 = true;
    const u0 = M._updateToolCtx;
    M._updateToolCtx = function () {
      const r = u0.apply(this, arguments);
      try {
        const el = document.getElementById('map-toolctx'); if (!el || el.querySelector('.lig367-cab')) return r;
        const objs = selecionados().filter(temPortas), con = objs.filter(conectavel); if (!con.length) return r;
        el.insertAdjacentHTML('beforeend', '<span class="lig367-cab" style="display:inline-flex;gap:4px">'
          + '<button class="icon-btn" data-l367="jan" title="Todas as portas deste aparelho e onde cada cabo está ligado; ligar e soltar cabos">🔌 Ligações</button>'
          + (objs.length >= 2 ? '<button class="icon-btn" data-l367="tudo" title="Liga tudo o que dá entre os selecionados: cada periférico no computador mais perto (primeira porta livre)' + (OPC.eletrica ? ', e cada aparelho numa tomada (nova, se precisar)' : '') + '. Ctrl+Z desfaz.">⚡ Ligar tudo</button>' : '')
          + '<button class="icon-btn" data-l367="fant" title="Mostra como fantasma onde cada cabo vai ligar antes de aplicar (orbes arrastáveis)">👻 Planejar ligações</button></span>');
        const cab = el.querySelector('.lig367-cab'); ['mousedown', 'pointerdown'].forEach((t) => cab.addEventListener(t, (e) => e.stopPropagation()));
        cab.addEventListener('click', (e) => { const b = e.target.closest('[data-l367]'); if (!b) return; const k = b.dataset.l367, sel = selecionados().filter(temPortas); if (k === 'jan') abrirJanela(sel.filter(conectavel)[0]); else if (k === 'tudo') ligarTudo(sel); else abrirFantasma(sel); });
      } catch (e) { console.warn('[367 ligações]', e); }
      return r;
    };
    /* a seleção muda sem passar pelo _updateToolCtx (clique simples num objeto): confere de tempos em tempos */
    let sig = ''; setInterval(() => { const M2 = MV(); if (!M2 || !M2._map) return; const s = selecionados().map((o) => o.id).join(','); if (s !== sig) { sig = s; const el = document.getElementById('map-toolctx'); if (el && !el.querySelector('.lig367-cab') && selecionados().some(conectavel)) { try { M2._updateToolCtx(); } catch (e) { /* ignora */ } } else if (el && el.querySelector('.lig367-cab') && !selecionados().some(conectavel)) el.querySelector('.lig367-cab').remove(); } }, 600);
    return true;
  }
  /** propriedades: todas as portas + botão "🔌 Ligações" */
  function ganchoPainel() {
    const OT = window.ObjectTypes, P = S(); if (!OT || !P || !OT._order) return false; if (ganchoPainel.feito) return true; ganchoPainel.feito = true;
    const tipos = OT._order.filter((t) => { const cl = P.classeDe(t); return cl && cl !== 'tomada'; });
    tipos.forEach((t) => {
      const def = OT.get(t); if (!def || def._lig367) return; def._lig367 = true; const p0 = def.panelHtml, w0 = def.wirePanel;
      def.panelHtml = function (obj, ctx) {
        let h = ''; try { h = p0 ? (p0.call(this, obj, ctx) || '') : ''; } catch (e) { h = ''; }
        try { const map = mapa(); if (map && temPortas(obj)) { estilo(); const ls = linhasPortas(map, obj, true); h += '<div class="lig367-props" style="margin-top:6px"><div style="display:flex;align-items:center;gap:6px"><b style="font-size:12px">🔌 Portas (' + ls.length + ')</b><span style="flex:1"></span><button type="button" class="btn sm" data-lig367-abrir>🔌 Ligações</button></div><div class="lig367-pp">' + ls.map((l) => l.html).join('') + '</div></div>'; } } catch (e) { /* ignora */ }
        return h;
      };
      def.wirePanel = function (panel, obj, ctx, salvar) { try { if (w0) w0.call(this, panel, obj, ctx, salvar); } catch (e) { console.warn(e); } const b = panel.querySelector('[data-lig367-abrir]'); if (b) b.addEventListener('click', () => abrirJanela(S().obj(obj.id) || obj)); };
    });
    return true;
  }

  // ─────────────────────────── Bancada: todas as conexões + não volta ao topo ───────────────────────────
  function ganchoBancada() {
    const U = window.PCSimUI; if (!U || !U.renderBancada) return false; if (U._lig367) return true; U._lig367 = true;
    const r0 = U.renderBancada;
    U.renderBancada = function () {
      const el = document.getElementById('pc-bancada'), corpo = el && el.querySelector('.pcb-corpo'), st = corpo ? corpo.scrollTop : 0, foco = document.activeElement && el && el.contains(document.activeElement) ? (document.activeElement.id || document.activeElement.getAttribute('data-pcb-f') + ':' + document.activeElement.getAttribute('data-pcb-s')) : null;
      const r = r0.apply(this, arguments);
      try {
        const el2 = document.getElementById('pc-bancada'), c2 = el2 && el2.querySelector('.pcb-corpo'); if (!c2) return r;
        const map = mapa(), o = S().obj(this._bancadaId, map);
        if (o) {
          estilo(); const P = S(), viz = new Set([o.id]); P.cabosDe(map, o.id).forEach((c) => { viz.add(c.a.obj); viz.add(c.b.obj); });
          let h = '<div class="pcb-sec">Conexões (cabos) — todas as portas e onde cada ponta está</div>';
          viz.forEach((id) => { const x = P.obj(id, map); if (!x || classe(x) === 'tomada') return; h += '<div style="font-size:12px;font-weight:600;margin:4px 0 2px">' + esc(nome(x)) + (id === o.id ? '' : ' <span style="opacity:.6;font-weight:400">(ligado a este)</span>') + '</div><div class="lig367-pp">' + linhasPortas(map, x, true).map((l) => l.html).join('') + '</div>'; });
          h += '<div style="margin:4px 0"><button type="button" class="btn sm secondary" id="pcb-lig367">🔌 Ligações deste aparelho…</button></div>';
          c2.insertAdjacentHTML('beforeend', h); const b = c2.querySelector('#pcb-lig367'); if (b) b.onclick = () => abrirJanela(o);
        }
        c2.scrollTop = st;   /* "ao se clicar em uma opção, não deve reconstruir a janela inteira [...] fica toda hora voltando para o topo" */
        if (foco) { const f = foco.indexOf(':') > 0 && !el2.querySelector('#' + CSS.escape(foco)) ? el2.querySelector('[data-pcb-f="' + foco.split(':')[0] + '"][data-pcb-s="' + foco.split(':')[1] + '"]') : el2.querySelector('#' + CSS.escape(foco)); if (f && f.focus) f.focus({ preventScroll: true }); }
      } catch (e) { /* ignora */ }
      return r;
    };
    return true;
  }
  function ganchoDesenho() {
    const U = window.PCSimUI; if (!U || !U.desenhar2D) return false; if (U._lig367d) return true; U._lig367d = true;
    const d0 = U.desenhar2D; U.desenhar2D = function (ctx, R) { const r = d0.apply(this, arguments); try { desenhar(ctx, R); } catch (e) { if (!ganchoDesenho.err) { ganchoDesenho.err = true; console.warn('[367 ligações 2D]', e); } } return r; };
    return true;
  }
  let n = 0; (function tentar() { const ok = [ganchoCab(), ganchoPainel(), ganchoBancada(), ganchoDesenho()]; if (ok.some((x) => !x) && ++n < 150) setTimeout(tentar, 400); })();

  window.Ligacoes367 = { E, OPC, abrirJanela, abrirFantasma, ligarTudo, planejar, aplicar, iniciarCabo, ligarEm, selecionados, conectavel, temPortas, _desenhar: desenhar, _curva: curva };
})();
