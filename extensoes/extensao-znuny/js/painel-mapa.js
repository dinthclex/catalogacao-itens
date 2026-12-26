/* =====================================================================================================================
 * extensao-znuny/js/painel-mapa.js — [342ª rodada, 12/11/2026] TELA DO MAPA + INVENTÁRIO (liga o visualizador, a lista e o chamado)
 *
 * Pedido: "Deve ser possível colocar no znunny (…) para poder guardar as informações dos pcs, impresoras, projetores, rede, ip, mac,
 * máscara, racks, switches." (…) "O projeto 'catalogacao-itens' deve servir para fazer o mapa que será usado nesse sistema de chamados."
 *
 * Causa: faltava a tela que junta o mapa leve com os dados dos dispositivos e com o chamado aberto no Znuny.
 *
 * O que faz: lista/busca/edição dos dispositivos (com conferência de IP/MAC/máscara), posicionar no mapa com um clique, voar até o
 * dispositivo, planta por andar, escolher a versão do mapa (navegável × lowpoly extremo × teste com 20 prédios), importar mapa simples
 * OU a exportação do app (converte na hora), vincular dispositivos ao chamado aberto, importar/exportar JSON e CSV (inclusive os CSV das
 * classes do CMDB do Znuny). Conversa com a página que a embute só por postMessage ({ cz342: … }).
 * JavaScript global puro; sem dependências; sem script embutido nem eval (regra das extensões); funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  var INV = window.InventarioRede342, G = window.GuardaDados342, VL = window.VisualizadorLeve342, MS = window.MapaSimples342;
  var EMB = window.MAPAS_EMBUTIDOS342 || {};
  var $ = function (id) { return document.getElementById(id); };
  var el = function (tag, attrs, filhos) {
    var e = document.createElement(tag), k;
    if (attrs) for (k in attrs) { if (k === 'texto') e.textContent = attrs[k]; else if (k === 'classe') e.className = attrs[k]; else if (k.slice(0, 2) === 'ao') e.addEventListener(k.slice(2), attrs[k]); else if (attrs[k] != null && attrs[k] !== false) e.setAttribute(k, attrs[k] === true ? '' : attrs[k]); }
    (filhos || []).forEach(function (f) { if (f != null) e.appendChild(typeof f === 'string' ? document.createTextNode(f) : f); });
    return e;
  };
  var par = new URLSearchParams(location.search), embutido = par.get('embutido') === '1' && window.parent !== window, pagina = par.get('pagina') === '1' && window.parent !== window, noApp = par.get('app') === '1' && window.parent !== window /* [344ª] dentro do Ver em 3D do app */, doApp = location.hash === '#app' && !!window.opener;
  var st = { lista: [], sel: null, editando: false, chamado: null, mapaId: 'if-navegavel', importado: null, cfg: { raio: 20, lateral: true }, ecoAte: 0, movendo: null };
  var v = null;

  /* ---------- mapas ---------- */
  var cache20 = {};
  function opcoesDeMapa() {
    var o = [];
    var nm = function (id) { return (EMB[id].nome || 'Mapa'); };
    if (EMB['if-navegavel']) o.push(['if-navegavel', nm('if-navegavel') + ' — navegável (detalhe perto, níveis 0 a 5)']);
    if (EMB['if-extremo']) o.push(['if-extremo', nm('if-extremo') + ' — lowpoly extremo']);
    if (EMB['if-navegavel'] && MS) o.push(['x20-navegavel', 'Teste: 20 prédios como o L — navegável']);
    if (EMB['if-extremo'] && MS) o.push(['x20-extremo', 'Teste: 20 prédios como o L — extremo']);
    if (st.importado) o.push(['importado', 'Importado: ' + (st.importado.nome || 'mapa') + ' (' + (st.importado.modo === 'extremo' ? 'extremo' : 'navegável') + ')']);
    return o;
  }
  function mapaPorId(id) {
    if (id === 'importado') return st.importado;
    if (id.indexOf('x20-') === 0) { var b = EMB['if-' + id.slice(4)]; if (!b || !MS) return null; return cache20[id] || (cache20[id] = MS.repetirPredio(b, 'L', 20, 5)); }
    return EMB[id] || null;
  }
  function carregarMapa(id, manterCamera) {
    var ms = mapaPorId(id) || mapaPorId('if-navegavel') || st.importado; if (!ms) return;
    st.mapaId = mapaPorId(id) ? id : 'if-navegavel';
    $('titulo').textContent = ms.nome || 'Mapa';
    if (v) { v.definirMapa(ms, manterCamera); if (st.cfg.raio != null && ms.modo !== 'extremo') v.definirRaio(st.cfg.raio); }
    $('raio').disabled = ms.modo === 'extremo'; $('raio-val').textContent = ms.modo === 'extremo' ? '0' : String(st.cfg.raio);
    encherSelMapa(); desenharAndares(); desenharEstat(); marcarModo(); desenharNivel(); marcarVersoes346(); desenharDetalhe();
  }
  function desenharNivel() {
    if (!v) return; var mx = v.nivelMax(), n = v.nivelAtual(), r = $('nivel');
    r.max = String(mx); r.value = String(n); $('nivel-val').textContent = String(n); $('nivel-txt').textContent = (window.VisualizadorLeve342.NIVEIS[n] || '');
    $('nivel-auto').checked = !!v.autoNivel; $('raio').disabled = v.mapa.modo === 'extremo' || n <= 2;
  }
  function encherSelMapa() { var s = $('sel-mapa'); s.textContent = ''; opcoesDeMapa().forEach(function (o) { s.appendChild(el('option', { value: o[0], texto: o[1], selected: o[0] === st.mapaId })); }); }
  function importarMapa(texto) {
    var o = JSON.parse(texto), ms = null, itens;
    if (o && o.formato === 'catalogacao-mapa-simples') ms = o;
    else if (MS) { var m = o && Array.isArray(o.maps) ? o.maps[0] : (o && (o.walls || o.objects) ? o : null); itens = o && o.items; if (m) ms = MS.gerar(m, { modo: $('sel-modo-import').value, itens: itens }); }
    if (!ms || !Array.isArray(ms.predios)) throw new Error('Não é um mapa simples nem uma exportação do app com mapa.');
    st.importado = ms; G.gravar('mapa-importado', ms); st.mapaId = 'importado'; salvarCfg();
    var novos = juntarDispositivos(ms.dispositivos || []);
    carregarMapa('importado'); desenharLista();
    msg('Mapa "' + (ms.nome || '') + '" carregado: ' + ms.predios.length + ' prédio(s)' + (novos ? ', ' + novos + ' dispositivo(s) do mapa juntado(s) ao inventário' : '') + '.');
  }
  function juntarDispositivos(novos) { /* mesmo id: atualiza lugar e rede vindos do mapa, mantém vínculos e ligação feitos aqui */
    var porId = {}, n = 0; st.lista.forEach(function (d) { porId[d.id] = d; });
    novos.forEach(function (d0) {
      var d = INV.normalizar(d0), a = porId[d.id];
      if (a) { ['x', 'y', 'z', 'ang', 'l', 'p', 'a', 'predio', 'andar'].forEach(function (k) { if (d[k] != null) a[k] = d[k]; }); if (d.rede) a.rede = Object.assign({}, a.rede || {}, d.rede); }
      else { st.lista.push(d); porId[d.id] = d; n++; }
    });
    if (novos.length) { salvarLista(); if (v) v.definirDispositivos(st.lista); }
    return n;
  }

  /* ---------- guardar ---------- */
  var tSalvar = 0;
  function salvarLista() { clearTimeout(tSalvar); tSalvar = setTimeout(function () { st.ecoAte = Date.now() + 900; G.gravar('inventario', st.lista); }, 250); }
  function salvarCfg() { G.gravar('config', { raio: st.cfg.raio, lateral: st.cfg.lateral, mapaId: st.mapaId, nivel: v ? v.nivel : null, autoNivel: v ? !!v.autoNivel : false, detParado: v ? !!v.detalharParado : false }); }
  /* [349ª] "um modo de detalhamento deve ser implementado (priorizando o detalhamento ou a fluidez). Deste modo será possível usar um modo
   * menos detalhado, se movimentar no mapa e ajustar para mais detalhado quando posicionar a câmera onde se deseja. Uma barra deve controlar
   * isso." — barra "Fluidez ⇄ Detalhe" na barra de cima do mapa (vale para o navegável, o extremo e o completo) e "detalhar ao parar". A
   * barra mexe juntos no nível (0–5) e no raio do detalhe da aba Mapa; mexer neles lá também move a barra. */
  function desenharDetalhe() { var b = $('detalhe'); if (!b || !v) return; b.value = String(v.detalheAtual()); $('detalhe-val').textContent = String(v.detalheAtual()); $('det-parado').checked = !!v.detalharParado; }
  function msg(t) { $('msg-dados').textContent = t; var c = $('conta-disp'); c.dataset.msg = t; desenharConta(); setTimeout(function () { if (c.dataset.msg === t) { c.dataset.msg = ''; desenharConta(); } }, 6000); }

  /* ---------- lista ---------- */
  function resumo(d) { var r = d.rede || {}; return [INV.ROTULO[d.tipo], r.ip, r.mac, d.patrimonio ? 'pat. ' + d.patrimonio : '', [d.predio, d.andar, d.sala].filter(Boolean).join(' / ')].filter(Boolean).join(' · '); }
  function itemLista(d, extra) {
    var T = VL.DISP[d.tipo] || VL.DISP.outro;
    return el('li', { classe: st.sel && st.sel.id === d.id ? 'sel' : '', 'data-id': d.id, aoclick: function () { selecionar(d, true); } }, [
      el('span', { classe: 'ic', texto: T.icone }), el('span', { classe: 'tx' }, [el('b', { texto: d.nome }), el('span', { texto: extra || resumo(d) })]),
      isFinite(d.x) && isFinite(d.z) ? null : el('span', { classe: 'sem-lugar', texto: 'sem lugar', title: 'Ainda não foi posicionado no mapa' })]);
  }
  function filtrada() { var t = $('filtro-tipo').value, l = INV.buscar(st.lista, $('busca').value); return t ? l.filter(function (d) { return d.tipo === t; }) : l; }
  function desenharConta() {
    var c = $('conta-disp'), n = filtrada().length;
    c.textContent = c.dataset.msg || (st.lista.length ? n + ' de ' + st.lista.length + ' dispositivo(s)' : '');
  }
  function desenharLista() {
    var ul = $('lista-disp'), l = filtrada(); ul.textContent = '';
    if (!st.lista.length) {
      ul.appendChild(el('li', { classe: 'vazio' }, [el('span', { classe: 'tx' }, ['Nenhum dispositivo ainda. Use “＋ Novo”, importe uma planilha (aba Dados) ou ',
        el('button', { texto: 'carregue o exemplo fictício', aoclick: function (e) { e.stopPropagation(); juntarDispositivos(window.EXEMPLO_DISPOSITIVOS342 || []); desenharTudo(); } }), '.'])]));
    } else if (!l.length) ul.appendChild(el('li', { classe: 'vazio', texto: 'Nada encontrado.' }));
    l.slice(0, 300).forEach(function (d) { ul.appendChild(itemLista(d)); });
    if (l.length > 300) ul.appendChild(el('li', { classe: 'vazio', texto: '… e mais ' + (l.length - 300) + '. Refine a busca.' }));
    desenharConta();
  }
  function desenharAvisos() {
    var ul = $('lista-avisos'), av = INV.avisos(st.lista), porId = {}; ul.textContent = ''; st.lista.forEach(function (d) { porId[d.id] = d; });
    if (!av.length) ul.appendChild(el('li', { classe: 'vazio', texto: st.lista.length ? 'Nenhum IP ou MAC repetido; formatos em ordem.' : 'Sem dispositivos.' }));
    av.slice(0, 60).forEach(function (a) { ul.appendChild(el('li', { texto: (porId[a.id] ? porId[a.id].nome + ': ' : '') + a.texto, aoclick: function () { if (porId[a.id]) selecionar(porId[a.id], true); } })); });
    var tb = $('tab-redes'), rs = INV.redes(st.lista); tb.textContent = '';
    if (rs.length) { tb.appendChild(el('tr', null, [el('th', { texto: 'Rede' }), el('th', { texto: 'Máscara' }), el('th', { texto: 'Gateway' }), el('th', { texto: 'Disp.' })])); rs.forEach(function (r) { tb.appendChild(el('tr', null, [el('td', { texto: r.rede }), el('td', { texto: r.mascara }), el('td', { texto: r.gateway || '—' }), el('td', { classe: 'n', texto: String(r.n) })])); }); }
    else tb.appendChild(el('tr', null, [el('td', { classe: 'miudo', texto: 'Preencha IP e máscara para ver as redes.' })]));
  }
  function desenharTudo() { desenharLista(); desenharAvisos(); desenharChamado(); desenharFicha(); if (v) { v.definirDispositivos(st.lista); if (st.sel) v.selecionar(st.lista.filter(function (d) { return d.id === st.sel.id; })[0] || null, true); } }

  /* ---------- ficha ---------- */
  function selecionar(d, voar) {
    st.sel = d || null; st.editando = false;
    if (v) { v.selecionar(st.sel, true); if (voar && d && isFinite(d.x)) v.irParaDispositivo(d); }
    desenharFicha(); marcarSel(); desenharAndares(); marcarModo();
  }
  function marcarSel() { Array.prototype.forEach.call(document.querySelectorAll('.lista li[data-id]'), function (li) { li.classList.toggle('sel', !!st.sel && li.getAttribute('data-id') === st.sel.id); }); }
  function lugarDoPonto(p) { /* prédio e andar do ponto, pelo mapa carregado */
    var o = { predio: '', andar: '' }; if (!v) return o;
    v.predios.forEach(function (pr) { if (p.x >= pr.lim[0] - 0.5 && p.x <= pr.lim[2] + 0.5 && p.z >= pr.lim[1] - 0.5 && p.z <= pr.lim[3] + 0.5) { o.predio = pr.nome; var an = pr.andares[0]; pr.andares.forEach(function (a) { if (p.y >= a.y - 0.3) an = a; }); o.andar = an ? an.nome : ''; } });
    return o;
  }
  function desenharFicha() {
    var f = $('ficha'), d = st.sel; f.textContent = '';
    if (!d) { f.hidden = true; return; }
    f.hidden = false;
    var T = VL.DISP[d.tipo] || VL.DISP.outro;
    f.appendChild(el('h2', null, [el('span', { texto: T.icone + ' ' + d.nome }), el('button', { texto: '✕', title: 'Fechar', aoclick: function () { selecionar(null); } })]));
    if (st.editando) { f.appendChild(formulario(d)); return; }
    f.appendChild(el('div', { classe: 'miudo', texto: [INV.ROTULO[d.tipo], d.predio, d.andar, d.sala].filter(Boolean).join(' · ') }));
    var dl = el('dl');
    INV.CAMPOS.forEach(function (c) {
      if (['nome', 'tipo', 'predio', 'andar', 'sala'].indexOf(c[0]) >= 0) return;
      var val = INV.ler(d, c[0]); if (val == null || val === '' || val === false) return;
      dl.appendChild(el('dt', { texto: c[1] })); dl.appendChild(el('dd', { texto: val === true ? 'sim' : String(val) }));
    });
    var cidr = INV.redeDoIp((d.rede || {}).ip, (d.rede || {}).mascara); if (cidr) { dl.appendChild(el('dt', { texto: 'Rede' })); dl.appendChild(el('dd', { texto: cidr })); }
    if (!isFinite(d.x)) { dl.appendChild(el('dt', { texto: 'Mapa' })); dl.appendChild(el('dd', { texto: 'ainda sem lugar — use “Mover”' })); }
    f.appendChild(dl);
    INV.avisos(st.lista).filter(function (a) { return a.id === d.id; }).forEach(function (a) { f.appendChild(el('div', { classe: 'erro', texto: '⚠ ' + a.texto })); });
    if (d.chamados && d.chamados.length) {
      f.appendChild(el('div', { classe: 'miudo', texto: 'Chamados vinculados' }));
      d.chamados.forEach(function (c) {
        f.appendChild(el('div', null, [c.url ? el('a', { href: c.url, target: embutido ? '_top' : '_blank', rel: 'noopener', texto: '#' + c.numero }) : el('span', { texto: '#' + c.numero }), ' ' + (c.titulo || '') + ' ',
          el('button', { texto: '×', title: 'Desvincular', aoclick: function () { INV.desvincular(d, c.numero); salvarLista(); desenharTudo(); } })]));
      });
    }
    var bs = el('div', { classe: 'botoes' });
    if (isFinite(d.x)) bs.appendChild(el('button', { texto: 'Ir até', aoclick: function () { if (v) v.irParaDispositivo(d); } }));
    bs.appendChild(el('button', { texto: 'Editar', aoclick: function () { st.editando = true; desenharFicha(); } }));
    bs.appendChild(el('button', { texto: isFinite(d.x) ? 'Mover' : 'Pôr no mapa', title: 'Depois clique no chão do mapa', aoclick: function () { pegarChao(d); } }));
    if (st.chamado && !(d.chamados || []).some(function (c) { return String(c.numero) === String(st.chamado.numero); }))
      bs.appendChild(el('button', { classe: 'principal', texto: 'Vincular ao chamado', aoclick: function () { INV.vincular(d, st.chamado); salvarLista(); desenharTudo(); } }));
    bs.appendChild(el('button', { classe: 'perigo', texto: 'Excluir', aoclick: function () { if (!window.confirm('Excluir "' + d.nome + '" do inventário?')) return; st.lista = st.lista.filter(function (x) { return x.id !== d.id; }); st.sel = null; salvarLista(); desenharTudo(); } }));
    f.appendChild(bs);
  }
  function formulario(d) {
    /* [347ª] invólucros (fieldsets) com os nomes e a ordem definidos em "Campos dos dispositivos"; campos do tipo lista viram escolha; trocar a
     * escolha de uma lista (Tipo, por exemplo) já vale na hora — o 3D muda sem precisar de "Salvar" ("Ao trocar dentre as opções de um dropdown,
     * deve ser aplicado de imediato.") */
    var fm = el('form', { aosubmit: function (e) { e.preventDefault(); gravarForm(fm, d); } }), fs = {}, GI = INV.GRUPOS_INFO || [{ id: 'geral', nome: 'Identificação' }, { id: 'lugar', nome: 'Lugar' }, { id: 'rede', nome: 'Rede' }, { id: 'ligacao', nome: 'Ligação (cabo, rack)' }];
    GI.forEach(function (g) { fs[g.id] = el('fieldset', null, [el('legend', { texto: g.nome })]); fm.appendChild(fs[g.id]); });
    var aplicarJa = function (campo, chave) { campo.addEventListener('change', function () { INV.por(d, chave, campo.value); if (chave === 'tipo' && v) { v.definirDispositivos(st.lista); v.selecionar(d, true); } }); };
    INV.CAMPOS.forEach(function (c) {
      var val = INV.ler(d, c[0]), campo; if (!fs[c[2]]) fs[c[2]] = fs[GI[0].id];
      if (c[0] === 'tipo') { campo = el('select', { name: c[0] }); INV.TIPOS.forEach(function (t) { campo.appendChild(el('option', { value: t, texto: INV.ROTULO[t], selected: t === d.tipo })); }); aplicarJa(campo, 'tipo'); }
      else if (INV.LISTAS && INV.LISTAS[c[0]]) { campo = el('select', { name: c[0] }); campo.appendChild(el('option', { value: '', texto: '—' })); INV.LISTAS[c[0]].forEach(function (op) { campo.appendChild(el('option', { value: op, texto: op, selected: op === val })); }); aplicarJa(campo, c[0]); }
      else if (c[0] === 'rede.dhcp') { campo = el('input', { type: 'checkbox', name: c[0], checked: !!val }); fs[c[2]].appendChild(el('label', null, [campo, ' ' + c[1]])); return; }
      else if (c[0] === 'obs') campo = el('textarea', { name: c[0], rows: 2, texto: val || '' });
      else campo = el('input', { name: c[0], value: val == null ? '' : String(val), autocomplete: 'off', placeholder: c[0] === 'rede.mascara' ? '255.255.255.0 ou /24' : c[0] === 'rede.mac' ? 'AA:BB:CC:DD:EE:FF' : null });
      fs[c[2]].appendChild(el('label', null, [c[1], campo]));
    });
    fm.appendChild(el('div', { classe: 'erro', id: 'erro-form' }));
    fm.appendChild(el('div', { classe: 'botoes' }, [el('button', { type: 'submit', classe: 'principal', texto: 'Salvar' }), el('button', { type: 'button', texto: 'Cancelar', aoclick: function () { st.editando = false; if (d._novo) { st.lista = st.lista.filter(function (x) { return x !== d; }); st.sel = null; desenharTudo(); } else desenharFicha(); } })]));
    return fm;
  }
  function gravarForm(fm, d) {
    var c = JSON.parse(JSON.stringify(d)); delete c._novo;
    INV.CAMPOS.forEach(function (cp) { var e = fm.elements[cp[0]]; if (!e) return; INV.por(c, cp[0], e.type === 'checkbox' ? (e.checked || '') : e.value.trim()); });
    var n = INV.normalizar(c), erros = INV.avisos([n]).map(function (a) { return a.texto; });
    if (erros.length) { fm.querySelector('#erro-form').textContent = '⚠ ' + erros.join(' · '); return; }
    var i = st.lista.indexOf(d); if (i >= 0) st.lista[i] = n; else st.lista.push(n);
    st.sel = n; st.editando = false; salvarLista(); desenharTudo();
  }
  function pegarChao(d) {
    if (!v || v.semWebGL) return;
    st.movendo = d || 'novo'; v.pegarChao = true; v.tipoPegar = d ? d.tipo : ($('filtro-tipo').value || 'pc'); v._snapManual = null; v._snapChave = null; $('tela').classList.add('pegando'); $('aviso-pegar').hidden = false;
    if (v.modo !== 'planta' && v.cam.y - v.andarY > 30) v.definirModo('planta'); marcarModo();
  }
  function largarChao() { st.movendo = null; if (v) { v.pegarChao = false; try { v._raioNaTela(null); } catch (e) { /* ok */ } } $('tela').classList.remove('pegando'); $('aviso-pegar').hidden = true; }
  function chaoClicado(p) {
    var d = st.movendo; largarChao(); if (!d) return;
    var lug = lugarDoPonto(p);
    if (d === 'novo') {
      var tipo = $('filtro-tipo').value || 'pc', T = VL.DISP[tipo] || VL.DISP.outro;
      d = INV.normalizar({ tipo: tipo, nome: '', x: p.x, y: p.pendurado ? p.y - T.dim[2] : (p.sup ? p.y : p.y + T.dim[3]), z: p.z, ang: 0, predio: lug.predio, andar: lug.andar }); d.nome = ''; d._novo = true;   /* [347ª] em cima da superfície acertada (mesa) */
      st.lista.push(d); st.sel = d; st.editando = true; if (v) { v.definirDispositivos(st.lista); v.selecionar(d, true); } desenharLista(); desenharFicha(); return;
    }
    var T2 = VL.DISP[d.tipo] || VL.DISP.outro, base = p.pendurado ? -T2.dim[2] : p.sup ? 0 : (isFinite(d.y) && isFinite(d.x) ? Math.max(0, d.y - andarDoY(d.y)) : T2.dim[3]);   /* [347ª] acertou uma superfície: fica nela */
    d.x = Math.round(p.x * 1000) / 1000; d.z = Math.round(p.z * 1000) / 1000; d.y = Math.round((p.y + base) * 1000) / 1000; if (lug.predio) { d.predio = lug.predio; d.andar = lug.andar; }
    salvarLista(); desenharTudo();
  }
  function andarDoY(y) { var a = 0; if (v) v.andaresAqui().andares.forEach(function (an) { if (y >= an.y - 0.3) a = an.y; }); return a; }

  /* ---------- chamado ---------- */
  function desenharChamado() {
    var c = st.chamado, bt = document.querySelector('#abas button[data-aba="chamado"]');
    $('chamado-vazio').hidden = !!c; $('chamado-info').hidden = !c;
    if (!c) { bt.textContent = 'Chamado'; return; }
    $('chamado-num').textContent = '#' + c.numero; $('chamado-tit').textContent = c.titulo || '';
    var vinc = INV.doChamado(st.lista, c.numero), cit = INV.citados(st.lista, (c.titulo || '') + '\n' + (c.texto || '')).filter(function (x) { return vinc.indexOf(x.d) < 0; });
    var u1 = $('lista-vinc'), u2 = $('lista-cit'); u1.textContent = ''; u2.textContent = '';
    if (!vinc.length) u1.appendChild(el('li', { classe: 'vazio', texto: 'Nenhum ainda.' }));
    vinc.forEach(function (d) { u1.appendChild(itemLista(d)); });
    if (!cit.length) u2.appendChild(el('li', { classe: 'vazio', texto: 'Nenhum dispositivo do inventário aparece no texto.' }));
    cit.forEach(function (x) { u2.appendChild(itemLista(x.d, 'citado por ' + x.por)); });
    bt.textContent = 'Chamado'; if (vinc.length + cit.length) bt.appendChild(el('span', { classe: 'bolha', texto: String(vinc.length + cit.length) }));
  }

  /* ---------- barra do mapa ---------- */
  function marcarModo() { Array.prototype.forEach.call(document.querySelectorAll('#modos button'), function (b) { b.classList.toggle('ligado', !!v && b.getAttribute('data-modo') === v.modo); }); andaresLigados(); }
  /* [375ª H] "ao selecionar 'Voar', os botões do andares […] ficam sem ação, então, devem ficar esmaecidos e desabilitados." — no Voar a altura é livre
     (setas, Q/E): escolher o piso não muda nada; só com um corte em "Andar à mostra" eles agem (trocam o corte) e por isso ficam ligados. */
  function andaresLigados() { var semAcao = !!v && v.modo === 'voar' && v.corteAndar == null; Array.prototype.forEach.call(document.querySelectorAll('#andares button'), function (b) { b.disabled = semAcao; if (!b.getAttribute('data-tit375')) b.setAttribute('data-tit375', b.title || ' '); b.title = semAcao ? 'No Voar a altura é livre (↑ ↓ ou Q E). Os andares valem no Andar e na Planta.' : b.getAttribute('data-tit375'); }); }
  /* [343ª] "Na aba Mapa (…) deve ter como ativar o térreo e o 2º piso assim como quando a aba 'Planta' está ativada": Todos | Térreo | 2º piso… */
  function desenharCorteAndares() {
    var g = $('corte-andares'); if (!g) return; g.textContent = ''; if (!v) return;
    var A = v.andaresAqui();
    g.appendChild(el('button', { texto: 'Todos', classe: v.corteAndar == null ? 'ligado' : '', title: 'Sem corte: o prédio inteiro', aoclick: function () { v.definirCorteAndar(null); desenharAndares(); } }));
    A.andares.forEach(function (a) { g.appendChild(el('button', { texto: a.nome, classe: v.corteAndar != null && Math.abs(v.corteAndar - a.y) < 0.2 ? 'ligado' : '', title: 'Mostra até o teto deste andar (piso a ' + a.y.toFixed(2).replace('.', ',') + ' m)', aoclick: function () { v.definirCorteAndar(a.y); desenharAndares(); } })); });
  }
  function desenharAndares() {
    var g = $('andares'); g.textContent = ''; if (!v) return;
    var A = v.andaresAqui(); st.andaresChave = A.predio ? A.predio.id : '';
    A.andares.forEach(function (a) { g.appendChild(el('button', { texto: a.nome, classe: Math.abs(v.andarY - a.y) < 0.2 ? 'ligado' : '', title: (A.predio ? A.predio.nome + ' — ' : '') + 'piso a ' + a.y.toFixed(2).replace('.', ',') + ' m', aoclick: function () { if (v.corteAndar != null) v.definirCorteAndar(a.y); else v.definirAndar(a.y); desenharAndares(); } })); });
    desenharCorteAndares(); andaresLigados();
  }
  function desenharEstat() {
    var tb = $('tab-estat'); tb.textContent = ''; if (!v || !v.mapa) return;
    var c = v.contagem(), e = v.mapa.estatisticas || {}, E = v.estat, fmt = function (n) { return Math.round(n).toLocaleString('pt-BR'); };
    [['Peças no mapa do app', e.pecasDoMapa != null ? fmt(e.pecasDoMapa) : '—'], ['Caixas — nível longe', fmt(c.caixasLonge) + ' (' + fmt(c.caixasLonge * 12) + ' triângulos)'], ['Caixas — nível perto', c.caixasPerto ? fmt(c.caixasPerto) + ' (' + fmt(c.caixasPerto * 12) + ' triângulos)' : 'não há (extremo)'],
      ['Prédios / células', v.predios.length + ' / ' + c.celulas], ['Dispositivos', fmt(st.lista.length)], ['Neste quadro', fmt(E.triangulos) + ' triângulos, ' + E.chamadas + ' chamadas'], ['Células perto / longe', E.celulasPerto + ' / ' + E.celulasLonge], ['Tempo do quadro', E.msQuadro.toFixed(1).replace('.', ',') + ' ms'], ['Resolução do desenho', Math.round((E.escala || 1) * 100) + ' %'], ['Nível de detalhe', String(v.nivelAtual()) + ' de ' + v.nivelMax()]]
      .forEach(function (l) { tb.appendChild(el('tr', null, [el('td', { texto: l[0] }), el('td', { classe: 'n', texto: l[1] })])); });
  }
  /* rótulos: prédios (de longe ou na planta), dispositivo selecionado e os dispositivos próximos */
  var poolRot = [];
  function desenharRotulos() {
    var cx = $('rotulos'), n = 0, cam = v.cam, planta = v.modo === 'planta', W = v.canvas.clientWidth, H = v.canvas.clientHeight;
    var poe = function (texto, x, y, z, classe) { var p = v.naTela(x, y, z); if (!p || p.x < -40 || p.x > W + 40 || p.y < 0 || p.y > H + 20) return; var d = poolRot[n] || (poolRot[n] = cx.appendChild(document.createElement('div'))); n++; d.style.display = ''; d.className = classe || ''; if (d.textContent !== texto) d.textContent = texto; d.style.left = Math.round(p.x) + 'px'; d.style.top = Math.round(p.y - 4) + 'px'; };
    v.predios.forEach(function (p) { var x = (p.lim[0] + p.lim[2]) / 2, z = (p.lim[1] + p.lim[3]) / 2, d = Math.hypot(x - cam.x, z - cam.z, cam.y - p.lim[4]); if (d > 28 && d < 700 && (p.lim[2] - p.lim[0]) * (p.lim[3] - p.lim[1]) > 60) poe(p.nome, x, planta ? v.andarY : p.lim[4] + 1, z, 'predio'); });
    var corte = v._corteY(), alc = planta ? Math.max(14, (cam.y - v.andarY) * 0.8) : 11, q = 0;
    if (v.mostrarDisp) for (var i = 0; i < st.lista.length && q < 24; i++) { var d = st.lista[i]; if (d === st.sel || !isFinite(d.x) || (d.y || 0) > corte) continue; if (planta && (d.y || 0) < v.andarY - 0.4) continue; if (Math.hypot(d.x - cam.x, d.z - cam.z) > alc || (!planta && Math.abs((d.y || 0) - cam.y) > 3.2)) continue; poe(d.nome, d.x, (d.y || 0) + v.dimDisp(d).a + 0.05, d.z, ''); q++; }
    if (st.sel && isFinite(st.sel.x)) { var D = v.dimDisp(st.sel), r = st.sel.rede || {}; poe(st.sel.nome + (r.ip ? ' · ' + r.ip : ''), st.sel.x, (st.sel.y || 0) + D.a + 0.75 * Math.max(1, Math.hypot(st.sel.x - cam.x, st.sel.z - cam.z, cam.y - (st.sel.y || 0)) / 14), st.sel.z, 'sel'); }
    for (var k = n; k < poolRot.length; k++) poolRot[k].style.display = 'none';
  }
  var ultEstat = 0;
  function aoQuadro(E) {
    desenharRotulos();
    $('fps').textContent = (E.fps ? E.fps + ' fps · ' : '') + (E.escala && E.escala < 1 ? 'resolução ' + Math.round(E.escala * 100) + ' % · ' : '') + Math.round(E.triangulos).toLocaleString('pt-BR') + ' triângulos · ' + E.chamadas + ' chamadas';
    var ag = Date.now(); if (ag - ultEstat > 500) { ultEstat = ag; if ($('aba-mapa').classList.contains('ativa')) desenharEstat(); var A = v.andaresAqui(); if ((A.predio ? A.predio.id : '') !== st.andaresChave) desenharAndares(); }
  }
  function medirFps() {
    if (!v || v.semWebGL || st.medindo) return; st.medindo = true;
    var L = v.mapa.limites, cx = (L.minX + L.maxX) / 2, cz = (L.minZ + L.maxZ) / 2, R = Math.max(25, Math.min(L.maxX - L.minX, L.maxZ - L.minZ) * 0.45), guard = { cam: Object.assign({}, v.cam), modo: v.modo }, t0 = performance.now(), n = 0, pior = 0, ult = t0;
    v.modo = 'voar'; $('medida').textContent = 'medindo…';
    var passo = function (t) {
      var k = (t - t0) / 5000; if (k >= 1) { v.cam = guard.cam; v.modo = guard.modo; v.pedirQuadro(); st.medindo = false; marcarModo(); $('medida').textContent = 'média ' + Math.round(n / 5) + ' fps · pior quadro ' + pior.toFixed(0) + ' ms' + (v.estat.escala < 1 ? ' · resolução ' + Math.round(v.estat.escala * 100) + ' %' : ''); return; }
      var a = k * Math.PI * 2; v.cam.x = cx + Math.cos(a) * R; v.cam.z = cz + Math.sin(a) * R; v.cam.y = k < 0.5 ? 2.2 : 14; v.cam.yaw = a + Math.PI / 2 + 0.9; v.cam.pitch = k < 0.5 ? 0 : -0.3; v.pedirQuadro();
      if (n) pior = Math.max(pior, t - ult); ult = t; n++; requestAnimationFrame(passo);
    };
    requestAnimationFrame(passo);
  }

  /* ---------- arquivos ---------- */
  function baixar(nome, texto, tipo) { var a = el('a', { href: URL.createObjectURL(new Blob([texto], { type: tipo || 'text/plain;charset=utf-8' })), download: nome }); document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }
  function lerArquivo(input, fn) { var f = input.files && input.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { try { fn(String(r.result), f.name); } catch (e) { msg('Não deu para ler "' + f.name + '": ' + e.message); window.alert('Não deu para ler "' + f.name + '": ' + e.message); } input.value = ''; }; r.readAsText(f); }

  /* ---------- conversa com quem embute (Znuny) ou com o app ---------- */
  function aoMensagem(ev) {
    var m = ev.data; if (!m || typeof m !== 'object' || !m.cz342) return;
    if (!(((embutido || pagina) && ev.source === window.parent) || (doApp && ev.source === window.opener))) return;
    if (m.cz342 === 'chamado') { st.chamado = m.chamado && m.chamado.numero ? { numero: String(m.chamado.numero), titulo: String(m.chamado.titulo || ''), url: String(m.chamado.url || ''), texto: String(m.chamado.texto || '') } : null; desenharChamado(); desenharFicha(); if (st.chamado && m.mostrar) aba('chamado'); }
    else if (m.cz342 === 'focar') { var d = st.lista.filter(function (x) { return x.id === m.id; })[0]; if (d) selecionar(d, true); }
    else if (m.cz342 === 'mapa' && m.mapa && m.mapa.formato === 'catalogacao-mapa-simples') { st.importado = m.mapa; st.mapaId = 'importado'; if (m.dispositivos !== false) juntarSoNaMemoria(m.mapa.dispositivos || []); carregarMapa('importado', !!m.manterCamera); if (m.modo && v) { v.definirModo(m.modo); marcarModo(); desenharAndares(); } if (m.versao) marcarVersao(m.versao); if (m.aba) aba(m.aba); desenharTudo(); }
    /* [344ª] conversa com o app (Ver em 3D › 🧊 Modo simples): onde a câmera está, trocar de modo e os campos do dispositivo */
    else if (m.cz342 === 'pedir-camera') avisar({ cz342: 'camera', pedido: m.pedido, cam: v ? { x: v.cam.x, y: v.cam.y, z: v.cam.z, yaw: v.cam.yaw, pitch: v.cam.pitch, modo: v.modo } : null });
    else if (m.cz342 === 'modo' && v) { v.definirModo(m.modo); marcarModo(); desenharAndares(); }
    else if (m.cz342 === 'mira' && v) { v.mira363 = !!m.on; if (!m.on) { try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* ok */ } } }   /* [363ª] mira como no Ver em 3D */
    else if (m.cz342 === 'campos') { try { INV.definirCampos(m.campos); } catch (e) { /* segue */ } desenharTudo(); }
  }
  /* [346ª] "Na extensão para o Znuny, os botões 'Navegável' e 'Extremo' não estão funcionando. Se houver uma versão 'Navegável' [...] ela deve
   * ser carregada. [...] Para ambos, se não tiver, deve aparecer uma notificação (com o botão de x ao final [...]) informando sobre não ter
   * aquela versão para poder carregá-la. O botão deve ficar esmaecido caso não tenha a versão para carregar." — os botões só existiam dentro
   * do app (Ver em 3D › Modo simples). Agora ficam também na extensão: a versão de um mapa é o par <nome>-navegavel / <nome>-extremo dos mapas
   * embutidos (ou o mapa importado, que só tem a versão dele); dentro do app as duas são geradas na hora. */
  function versoesDoMapa() {
    var ms = mapaPorId(st.mapaId), r = { navegavel: null, extremo: null, completo: null };
    if (noApp) { r.navegavel = 'app'; r.extremo = 'app'; r.completo = 'app'; return r; }
    var id = String(st.mapaId || ''), m = /^(.*)-(navegavel|extremo|completo)$/.exec(id);
    if (m) { ['navegavel', 'extremo', 'completo'].forEach(function (k) { if (EMB[m[1] + '-' + k]) r[k] = m[1] + '-' + k; else if (k === 'completo' && ARQ_COMPLETO[m[1]] !== false) r[k] = 'carregar:' + m[1] + '-completo'; }); }
    else if (ms && (ms.modo === 'navegavel' || ms.modo === 'extremo' || ms.modo === 'completo')) r[ms.modo] = id;
    return r;
  }
  function versaoAtual() { var ms = mapaPorId(st.mapaId); return ms && (ms.modo === 'extremo' || ms.modo === 'completo') ? ms.modo : 'navegavel'; }
  /* [346ª] a versão "Completo" (todos os objetos do app) é maior: o arquivo mapas/<nome>-completo.js só é lido quando o botão é clicado */
  var ARQ_COMPLETO = {};
  function carregarArquivo(id, pronto) {
    var sc = document.createElement('script'); sc.src = 'mapas/' + id + '.js';
    sc.onload = function () { pronto(!!EMB[id]); }; sc.onerror = function () { pronto(false); }; document.head.appendChild(sc);
  }
  function marcarVersoes346() {
    var r = versoesDoMapa(), atual = st.versaoApp || versaoAtual();
    Array.prototype.forEach.call(document.querySelectorAll('#app-versao button'), function (b) { var vs = b.getAttribute('data-versao'), tem = !!r[vs];
      b.classList.toggle('esmaecido', !tem); b.setAttribute('aria-disabled', tem ? 'false' : 'true'); b.classList.toggle('ligado', vs === atual);
      b.title = (vs === 'extremo' ? 'Lowpoly extremo: só a forma dos prédios' : vs === 'completo' ? 'Completo: todos os objetos do mapa do app, com os detalhes (mais pesado)' : 'Detalhe perto da câmera, níveis 0 a 5') + (tem ? '' : ' — não há esta versão deste mapa'); });
  }
  function aviso346(texto) {
    var p = $('palco'); if (!p) return; var velho = p.querySelector('.aviso346'); if (velho) velho.remove();
    var a = el('div', { classe: 'aviso346' }, [el('span', { texto: texto }), el('button', { texto: '✕', title: 'Fechar', aoclick: function () { a.remove(); } })]);
    p.appendChild(a); setTimeout(function () { if (a.parentNode) a.remove(); }, 6000);
  }
  function trocarVersao(vs) {
    var r = versoesDoMapa(), alvo = r[vs];
    if (!alvo) { aviso346('Não há a versão ' + (vs === 'extremo' ? '"Extremo" (lowpoly extremo)' : vs === 'completo' ? '"Completo"' : '"Navegável"') + ' deste mapa para carregar. Gere no app: 🧰 Ferramentas › 🧊 Mapa simples › Baixar ' + (vs === 'extremo' ? 'lowpoly extremo' : 'navegável') + '.'); return; }
    if (alvo === 'app') { st.versaoApp = vs; avisar({ cz342: 'pedir-mapa', versao: vs }); return; }
    if (/^carregar:/.test(alvo)) { var arq = alvo.slice(9), base = arq.replace(/-completo$/, ''); aviso346('Carregando a versão "Completo"…');
      carregarArquivo(arq, function (ok) { ARQ_COMPLETO[base] = ok; var a = document.querySelector('#palco .aviso346'); if (a) a.remove(); if (!ok) { marcarVersoes346(); aviso346('Não há a versão "Completo" deste mapa para carregar (mapas/' + arq + '.js). Gere no app: 🧰 Ferramentas › 🧊 Mapa simples › Baixar completo.'); return; } carregarMapa(arq, true); salvarCfg(); }); return; }
    carregarMapa(alvo, true); salvarCfg();
  }
  function marcarVersao(vs) { Array.prototype.forEach.call(document.querySelectorAll('#app-versao button'), function (b) { b.classList.toggle('ligado', b.getAttribute('data-versao') === vs); }); }
  function juntarSoNaMemoria(novos) { /* prévia vinda do app: mostra os dispositivos do mapa sem gravar no inventário guardado */
    var ids = {}; st.lista.forEach(function (d) { ids[d.id] = 1; }); novos.forEach(function (d) { if (!ids[d.id]) st.lista.push(INV.normalizar(d)); });
  }
  function avisar(m) { try { if (embutido) window.parent.postMessage(m, '*'); else if (doApp) window.opener.postMessage(m, '*'); } catch (e) { /* sem quem ouvir */ } }

  function aba(nome) {
    Array.prototype.forEach.call(document.querySelectorAll('#abas button'), function (b) { b.classList.toggle('ativa', b.getAttribute('data-aba') === nome); });
    Array.prototype.forEach.call(document.querySelectorAll('.aba'), function (s) { s.classList.toggle('ativa', s.id === 'aba-' + nome); });
    if (nome === 'mapa') desenharEstat(); if (nome === 'dados') desenharAvisos();
  }

  /* ---------- início ---------- */
  function iniciar() {
    if (embutido) document.body.classList.add('embutido'); if (noApp) document.body.classList.add('no-app');
    $('onde-dados').textContent = G.onde === 'app' ? 'guardado no mapa aberto no app' : G.onde === 'extensao' ? 'guardado na extensão' : G.onde === 'servidor' ? 'guardado no Znuny (todos os atendentes)' : G.onde === 'navegador' ? 'guardado neste navegador' : 'sem armazenamento (só nesta aba)';
    var ft = $('filtro-tipo'); ft.appendChild(el('option', { value: '', texto: 'Todos os tipos' })); INV.TIPOS.forEach(function (t) { ft.appendChild(el('option', { value: t, texto: INV.ROTULO[t] })); });
    var cats = $('cats'), nomesCat = { parede: 'Paredes', piso: 'Pisos', telhado: 'Telhado', forro: 'Forro', pilar: 'Pilares', viga: 'Vigas', porta: 'Portas', janela: 'Janelas', movel: 'Móveis', rampa: 'Rampas e escadas' };
    Object.keys(nomesCat).forEach(function (c) { cats.appendChild(el('label', null, [el('input', { type: 'checkbox', checked: true, aochange: function (e) { if (v) v.definirCategoria(c, e.target.checked); } }), nomesCat[c]])); });
    cats.appendChild(el('label', null, [el('input', { type: 'checkbox', checked: true, aochange: function (e) { if (v) { v.mostrarDisp = e.target.checked; v.pedirQuadro(); } } }), 'Dispositivos']));

    try { v = new VL.Visualizador($('tela')); } catch (e) { v = null; }
    if (!v || v.semWebGL) { $('sem-webgl').hidden = false; if (v && v.semWebGL) v = null; }
    if (v) { v.aoSelecionar = function (d) { if (st.editando) { v.selecionar(st.sel, true); return; } st.sel = d; desenharFicha(); marcarSel(); }; v.aoClicarChao = chaoClicado; v.aoQuadro = aoQuadro; }

    Array.prototype.forEach.call(document.querySelectorAll('#abas button'), function (b) { b.addEventListener('click', function () { aba(b.getAttribute('data-aba')); }); });
    $('busca').addEventListener('input', desenharLista); ft.addEventListener('change', desenharLista);
    $('bt-novo').addEventListener('click', function () { pegarChao(null); }); $('bt-cancela-pegar').addEventListener('click', largarChao);
    $('sel-mapa').addEventListener('change', function (e) { carregarMapa(e.target.value); salvarCfg(); });
    $('bt-importar-mapa').addEventListener('click', function () { $('arq-mapa').click(); }); $('arq-mapa').addEventListener('change', function () { lerArquivo($('arq-mapa'), importarMapa); });
    $('raio').addEventListener('input', function (e) { st.cfg.raio = Number(e.target.value); $('raio-val').textContent = String(st.cfg.raio); if (v) { v.detalhe = null; v.definirRaio(st.cfg.raio); } salvarCfg(); desenharDetalhe(); });
    $('nivel').addEventListener('input', function (e) { if (v) { v.detalhe = null; v.definirNivel(Number(e.target.value)); desenharNivel(); salvarCfg(); desenharDetalhe(); } });
    $('detalhe').addEventListener('input', function (e) { if (!v) return; v.definirDetalhe(Number(e.target.value)); st.cfg.raio = Math.min(60, v.raio); $('raio').value = String(st.cfg.raio); $('raio-val').textContent = v.raio > 60 ? (v.raio > 1000 ? 'todos os' : String(v.raio)) : String(st.cfg.raio); desenharNivel(); desenharDetalhe(); G.gravar('config', { raio: v.raio, lateral: st.cfg.lateral, mapaId: st.mapaId, nivel: v.nivel, autoNivel: !!v.autoNivel, detParado: !!v.detalharParado, detalhe: v.detalhe }); });
    $('det-parado').addEventListener('change', function (e) { if (!v) return; v.detalharParado = e.target.checked; v.pedirQuadro(); salvarCfg(); });
    $('nivel-auto').addEventListener('change', function (e) { if (v) { v.autoNivel = e.target.checked; v.pedirQuadro(); salvarCfg(); } });
    if (v) v.aoMudarNivel = function () { desenharNivel(); salvarCfg(); };
    $('bt-medir').addEventListener('click', medirFps);
    Array.prototype.forEach.call(document.querySelectorAll('#modos button'), function (b) { b.addEventListener('click', function () { if (v) { v.definirModo(b.getAttribute('data-modo')); marcarModo(); desenharAndares(); } }); });
    $('bt-tudo').addEventListener('click', function () { if (v) { v.verTudo(); marcarModo(); } });
    $('bt-lateral').addEventListener('click', function () { st.cfg.lateral = !st.cfg.lateral; $('app').classList.toggle('sem-lateral', !st.cfg.lateral); salvarCfg(); if (v) v.pedirQuadro(); });
    $('bt-fechar').addEventListener('click', function () { avisar({ cz342: 'fechar' }); });
    Array.prototype.forEach.call(document.querySelectorAll('#app-versao button'), function (b) { b.addEventListener('click', function () { trocarVersao(b.getAttribute('data-versao')); }); });   /* [346ª] também na extensão */   /* [344ª] navegável × extremo, gerados pelo app na hora */
    /* [344ª] campos e rótulos: na extensão vêm de um arquivo feito no app (🧾 Campos dos dispositivos › Baixar) */
    if ($('bt-imp-campos')) { $('bt-imp-campos').addEventListener('click', function () { $('arq-campos').click(); });
      $('arq-campos').addEventListener('change', function () { lerArquivo($('arq-campos'), function (texto, nome) { var j = JSON.parse(texto), c = j && j.formato === 'catalogacao-campos-dispositivo' ? j.campos : j; if (!c || typeof c !== 'object') throw new Error('não é um arquivo de campos'); INV.definirCampos(c); G.gravar('campos', c); desenharTudo(); msg('Campos lidos de "' + nome + '": ' + INV.CAMPOS.length + ' campo(s).'); }); });
      $('bt-campos-fabrica').addEventListener('click', function () { INV.definirCampos(null); G.gravar('campos', null); desenharTudo(); msg('Campos de fábrica de volta.'); }); }
    $('bt-exp-json').addEventListener('click', function () { baixar('inventario-rede.json', INV.paraJSON(st.lista), 'application/json'); });
    $('bt-exp-csv').addEventListener('click', function () { baixar('inventario-rede.csv', INV.paraCsv(st.lista), 'text/csv;charset=utf-8'); });
    $('bt-imp').addEventListener('click', function () { $('arq-inv').click(); });
    $('arq-inv').addEventListener('change', function () {
      lerArquivo($('arq-inv'), function (texto, nome) {
        var novos = /\.csv$/i.test(nome) || !/^\s*[\[{]/.test(texto) ? INV.deCsv(texto) : INV.deJSON(texto);
        if ($('sel-imp').value === 'trocar') { if (!window.confirm('Trocar os ' + st.lista.length + ' dispositivo(s) atuais pelos ' + novos.length + ' do arquivo?')) return; st.lista = novos; st.sel = null; salvarLista(); }
        else { var porId = {}; st.lista.forEach(function (d, i) { porId[d.id] = i; }); novos.forEach(function (d) { if (porId[d.id] != null) st.lista[porId[d.id]] = d; else st.lista.push(d); }); salvarLista(); }
        desenharTudo(); msg(novos.length + ' dispositivo(s) lido(s) de "' + nome + '".');
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-znuny]'), function (b) { b.addEventListener('click', function () { var r = INV.csvZnuny(st.lista, b.getAttribute('data-znuny')); if (!r.n) { msg('Nada dessa classe no inventário.'); return; } baixar(r.nome, r.texto, 'text/csv;charset=utf-8'); msg(r.n + ' linha(s) em ' + r.nome + '.'); }); });
    $('bt-apagar').addEventListener('click', function () { if (!st.lista.length || !window.confirm('Apagar os ' + st.lista.length + ' dispositivo(s) do inventário? Exporte antes se quiser guardar uma cópia.')) return; st.lista = []; st.sel = null; salvarLista(); desenharTudo(); });
    window.addEventListener('message', aoMensagem);
    window.addEventListener('keydown', function (e) { if (e.key === 'Escape') { if (st.movendo) largarChao(); else if (st.sel && !st.editando) selecionar(null); } });

    Promise.all([G.ler('inventario', []), G.ler('config', null), G.ler('mapa-importado', null), G.ler('campos', null)]).then(function (r) {
      if (r[3] && typeof r[3] === 'object') { try { INV.definirCampos(r[3]); } catch (e) { /* campos de fábrica */ } }   /* [344ª] campos e rótulos definidos pelo usuário */
      st.lista = (Array.isArray(r[0]) ? r[0] : []).map(INV.normalizar);
      if (r[1] && typeof r[1] === 'object') { if (isFinite(r[1].raio)) st.cfg.raio = r[1].raio; st.cfg.lateral = r[1].lateral !== false; if (r[1].mapaId) st.mapaId = r[1].mapaId; if (v && r[1].nivel != null && isFinite(r[1].nivel)) v.nivel = r[1].nivel; if (v) v.autoNivel = !!r[1].autoNivel; if (v) v.detalharParado = !!r[1].detParado; st.detalhe349 = isFinite(r[1].detalhe) ? r[1].detalhe : null; }
      if (r[2] && r[2].formato === 'catalogacao-mapa-simples') st.importado = r[2];
      if (par.get('mapa')) st.mapaId = par.get('mapa');
      $('raio').value = String(st.cfg.raio); $('app').classList.toggle('sem-lateral', !st.cfg.lateral);
      carregarMapa(st.mapaId); desenharTudo();
      if (v && st.detalhe349 != null) { v.definirDetalhe(st.detalhe349); desenharNivel(); } desenharDetalhe();
      var foco = par.get('focar'); if (foco) { var d = st.lista.filter(function (x) { return x.id === foco; })[0]; if (d) selecionar(d, true); }
      avisar({ cz342: 'pronto' });
      window.__painel342 = { v: v, st: st, selecionar: selecionar, carregarMapa: carregarMapa, importarMapa: importarMapa, juntarDispositivos: juntarDispositivos, desenharTudo: desenharTudo, medirFps: medirFps };
    });
    G.aoMudar(function (chave, valor) { if (chave === 'campos') { try { INV.definirCampos(valor); } catch (e) { /* segue */ } desenharTudo(); return; } if (chave !== 'inventario' || Date.now() < st.ecoAte || st.editando) return; st.lista = (Array.isArray(valor) ? valor : []).map(INV.normalizar); if (st.sel) st.sel = st.lista.filter(function (d) { return d.id === st.sel.id; })[0] || null; desenharTudo(); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
