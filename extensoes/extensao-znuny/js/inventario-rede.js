/* =====================================================================================================================
 * extensao-znuny/js/inventario-rede.js — [342ª rodada, 12/11/2026] INVENTÁRIO DE DISPOSITIVOS E REDE — window.InventarioRede342
 *
 * Pedido: "Deve ser possível colocar no znunny (https://www.znuny.org/en/releases/znuny-7-3-8) para poder guardar as informações dos pcs,
 * impresoras, projetores, rede, ip, mac, máscara, racks, switches. Como eu não tenho acesso ao servidor, deve ser possível fazer uma
 * extensão para o navegador de modo que dê para adicionar este recurso ao site."
 *
 * Causa: sem acesso ao servidor não dá para instalar pacote nem criar classes novas no Znuny; os dados precisam morar do lado do
 * navegador (armazenamento da extensão) e sair em arquivos que o Znuny e o app entendem.
 *
 * O que faz (só dados, sem tela): modelo do dispositivo, validação e normalização de IP/MAC/máscara, rede (CIDR) de cada IP, IP e MAC
 * repetidos, busca sem acento, achar no texto de um chamado os dispositivos citados (nome, hostname, patrimônio, IP, MAC), vínculo
 * dispositivo ↔ chamado, e entrada/saída: JSON próprio, CSV genérico (planilha) e CSV por classe do CMDB do Znuny (Computer, Hardware,
 * Network), para o módulo Import/Export do ITSM quando houver quem tenha acesso de administrador.
 * JavaScript global puro; sem dependências; funciona em file:///, em página de extensão e em content script.
 * ===================================================================================================================== */
(function (raiz) {
  'use strict';

  var FORMATO = 'catalogacao-inventario-rede', VERSAO = 1;
  var TIPOS = ['pc', 'notebook', 'monitor', 'impressora', 'projetor', 'rack', 'switch', 'roteador', 'servidor', 'nobreak', 'telefone', 'camera', 'outro'];
  var ROTULO = { pc: 'PC', notebook: 'Notebook', monitor: 'Monitor', impressora: 'Impressora', projetor: 'Projetor', rack: 'Rack', switch: 'Switch', roteador: 'Roteador / AP', servidor: 'Servidor', nobreak: 'Nobreak', telefone: 'Telefone', camera: 'Câmera', outro: 'Outro' };
  /* campos editáveis: [chave, rótulo, grupo] — chave com ponto = dentro de "rede" ou "ligacao" */
  var CAMPOS = [
    ['nome', 'Nome', 'geral'], ['tipo', 'Tipo', 'geral'], ['patrimonio', 'Patrimônio', 'geral'], ['serie', 'Nº de série', 'geral'], ['marca', 'Marca', 'geral'], ['modelo', 'Modelo', 'geral'],
    ['predio', 'Prédio', 'lugar'], ['andar', 'Andar', 'lugar'], ['sala', 'Sala', 'lugar'], ['responsavel', 'Responsável', 'lugar'],
    ['rede.hostname', 'Nome na rede', 'rede'], ['rede.ip', 'IP', 'rede'], ['rede.mascara', 'Máscara', 'rede'], ['rede.gateway', 'Gateway', 'rede'], ['rede.dns', 'DNS', 'rede'], ['rede.mac', 'MAC', 'rede'], ['rede.vlan', 'VLAN', 'rede'], ['rede.dhcp', 'IP por DHCP', 'rede'],
    ['ligacao.switch', 'Switch', 'ligacao'], ['ligacao.porta', 'Porta do switch', 'ligacao'], ['ligacao.rack', 'Rack', 'ligacao'], ['ligacao.u', 'Posição no rack (U)', 'ligacao'], ['ligacao.ponto', 'Ponto de rede (tomada)', 'ligacao'],
    ['obs', 'Observações', 'geral']
  ];

  /* [344ª] "Os campos e rótulos dos dispositivos devem poder ser definidos em algum painel do app.": a lista CAMPOS é a de fábrica; definirCampos
   * troca rótulos, esconde campos e acrescenta campos próprios (guardados em d.extra.<chave>). cfg = { rotulos: { chave: 'Rótulo' },
   * ocultos: ['chave'], extras: [{ chave: 'setor', rotulo: 'Setor', grupo: 'lugar' }] }. Mexe na MESMA lista (quem já a pegou vê a mudança). */
  var CAMPOS_FABRICA = CAMPOS.map(function (c) { return c.slice(); }), GRUPOS = ['geral', 'lugar', 'rede', 'ligacao'];
  /* [347ª] "A janela do botão 'Campos dos dispositivos' deve ter um controle mais robusto. Deve ser possível excluir os campos existentes (todos),
   * adicionar, definir os invólucros (fieldsets), a posição deles [...] Deve ser possível definir o nome desses invólucros." e "deve ser possível
   * selecionar quais itens do catálogo de objetos vão ficar em algum dropdown [...] no campo de rótulo 'Tipo'. Por padrão, já coloquei teclado,
   * mouse." — além de rotulos/ocultos/extras (344ª), a configuração aceita:
   *   grupos: [{ id, nome }] (os invólucros, na ordem), grupoDe: { chave: idDoGrupo }, ordem: [chaves] (ordem dos campos),
   *   extras[].tipo 'lista' com extras[].opcoes (vira uma lista de escolha na ficha), tiposExtra: [{ id, rotulo }] (itens do catálogo do app
   *   que entram na lista "Tipo"; padrão: teclado e mouse), snap: { andares, margemBaixo, margemCima } (posição na vertical, ao pôr no mapa).
   * GRUPOS_INFO = [{ id, nome }] atual; TIPOS e ROTULO ganham os tipos extras (mesmas listas, quem já as pegou vê a mudança). */
  var GRUPOS_FABRICA = [{ id: 'geral', nome: 'Identificação' }, { id: 'lugar', nome: 'Lugar' }, { id: 'rede', nome: 'Rede' }, { id: 'ligacao', nome: 'Ligação (cabo, rack)' }];
  var GRUPOS_INFO = GRUPOS_FABRICA.map(function (g) { return { id: g.id, nome: g.nome }; }), LISTAS = {}, SNAP = { andares: true, margemBaixo: 0.15, margemCima: 0.02 };
  var TIPOS_FABRICA = TIPOS.slice(), ROTULO_FABRICA = {}; Object.keys(ROTULO).forEach(function (k) { ROTULO_FABRICA[k] = ROTULO[k]; });
  var TIPOS_EXTRA_PADRAO = [{ id: 'teclado', rotulo: 'Teclado' }, { id: 'mouse', rotulo: 'Mouse' }];
  function definirCampos(cfg) {
    cfg = cfg && typeof cfg === 'object' ? cfg : {};
    var rot = cfg.rotulos && typeof cfg.rotulos === 'object' ? cfg.rotulos : {}, oc = Array.isArray(cfg.ocultos) ? cfg.ocultos : [], nova = [];
    /* invólucros */
    var gs = Array.isArray(cfg.grupos) && cfg.grupos.length ? cfg.grupos.filter(function (g) { return g && g.id; }).map(function (g) { return { id: String(g.id), nome: String(g.nome || g.id).slice(0, 60) }; }) : GRUPOS_FABRICA.map(function (g) { return { id: g.id, nome: g.nome }; });
    GRUPOS_INFO.length = 0; gs.forEach(function (g) { GRUPOS_INFO.push(g); }); GRUPOS.length = 0; gs.forEach(function (g) { GRUPOS.push(g.id); });
    var gDe = cfg.grupoDe && typeof cfg.grupoDe === 'object' ? cfg.grupoDe : {}, grupoOk = function (g, pad) { return GRUPOS.indexOf(g) >= 0 ? g : (GRUPOS.indexOf(pad) >= 0 ? pad : GRUPOS[0] || 'geral'); };
    CAMPOS_FABRICA.forEach(function (c) { if (oc.indexOf(c[0]) >= 0 && c[0] !== 'nome' && c[0] !== 'tipo') return; var r = String(rot[c[0]] == null ? '' : rot[c[0]]).trim(); nova.push([c[0], r || c[1], grupoOk(gDe[c[0]], c[2])]); });
    var obs = nova.filter(function (c) { return c[0] === 'obs'; })[0]; if (obs) nova.splice(nova.indexOf(obs), 1);
    for (var lk in LISTAS) delete LISTAS[lk];
    (Array.isArray(cfg.extras) ? cfg.extras : []).forEach(function (e) {
      if (!e) return; var ch = semAcento(e.chave || e.rotulo || '').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 30); if (!ch) return;
      var k = 'extra.' + ch; if (nova.some(function (c) { return c[0] === k; })) return;
      nova.push([k, String(e.rotulo || e.chave).trim().slice(0, 60) || ch, grupoOk(gDe[k] || e.grupo, 'geral')]);
      if (e.tipo === 'lista' && Array.isArray(e.opcoes)) LISTAS[k] = e.opcoes.map(function (o) { return String(o).slice(0, 80); }).filter(Boolean);
    });
    if (obs) nova.push(obs);
    if (Array.isArray(cfg.ordem) && cfg.ordem.length) { var pos = {}; cfg.ordem.forEach(function (k, i) { pos[k] = i; }); var base = nova.slice(); nova.sort(function (a, b) { var pa = pos[a[0]], pb = pos[b[0]]; if (pa == null && pb == null) return base.indexOf(a) - base.indexOf(b); if (pa == null) return 1; if (pb == null) return -1; return pa - pb; }); }
    CAMPOS.length = 0; nova.forEach(function (c) { CAMPOS.push(c); });
    /* tipos do catálogo na lista "Tipo" */
    TIPOS.length = 0; TIPOS_FABRICA.forEach(function (t) { TIPOS.push(t); }); Object.keys(ROTULO).forEach(function (k) { if (!(k in ROTULO_FABRICA)) delete ROTULO[k]; });
    var outro = TIPOS.indexOf('outro'); if (outro >= 0) TIPOS.splice(outro, 1);
    (Array.isArray(cfg.tiposExtra) ? cfg.tiposExtra : TIPOS_EXTRA_PADRAO).forEach(function (t) { var id = semAcento(t && (t.id || t.rotulo) || '').replace(/[^a-z0-9_-]+/g, '-').slice(0, 40); if (!id || TIPOS.indexOf(id) >= 0) return; TIPOS.push(id); ROTULO[id] = String(t.rotulo || id).slice(0, 40); });
    TIPOS.push('outro');
    var sn = cfg.snap && typeof cfg.snap === 'object' ? cfg.snap : {}; SNAP.andares = sn.andares !== false; SNAP.margemBaixo = isFinite(+sn.margemBaixo) ? Math.max(0, +sn.margemBaixo) : 0.15; SNAP.margemCima = isFinite(+sn.margemCima) ? Math.max(0, +sn.margemCima) : 0.02;
    return CAMPOS;
  }
  var semAcento = function (s) { return String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); };
  var soHex = function (s) { return semAcento(s).replace(/[^0-9a-f]/g, ''); };
  function novoId() { return 'disp_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
  function ler(d, chave) { var p = chave.split('.'); var v = d; for (var i = 0; i < p.length && v != null; i++) v = v[p[i]]; return v; }
  function por(d, chave, valor) {
    var p = chave.split('.'), o = d;
    for (var i = 0; i < p.length - 1; i++) { if (!o[p[i]] || typeof o[p[i]] !== 'object') o[p[i]] = {}; o = o[p[i]]; }
    if (valor === '' || valor == null) delete o[p[p.length - 1]]; else o[p[p.length - 1]] = valor;
  }

  /* ---------- rede ---------- */
  function ipValido(s) { var m = /^\s*(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\s*$/.exec(String(s || '')); return !!m && m.slice(1).every(function (n) { return Number(n) <= 255; }); }
  function ipNum(s) { var p = String(s).trim().split('.').map(Number); return ((p[0] << 24) >>> 0) + (p[1] << 16) + (p[2] << 8) + p[3]; }
  function numIp(n) { return [(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255].join('.'); }
  /* máscara "255.255.255.0", "/24" ou "24" → prefixo (0..32) ou null */
  function prefixoDaMascara(s) {
    s = String(s == null ? '' : s).trim(); if (!s) return null;
    var m = /^\/?(\d{1,2})$/.exec(s); if (m) { var n = Number(m[1]); return n <= 32 ? n : null; }
    if (!ipValido(s)) return null;
    var v = ipNum(s), inv = (~v) >>> 0; if (((inv + 1) & inv) !== 0) return null; /* uns seguidos de zeros */
    var c = 0; while (v & 0x80000000) { c++; v = (v << 1) >>> 0; } return c;
  }
  function mascaraDoPrefixo(p) { return numIp(p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0); }
  function redeDoIp(ip, mascara) { /* → "192.168.1.0/24" ou '' */
    var p = prefixoDaMascara(mascara); if (!ipValido(ip) || p == null) return '';
    return numIp((ipNum(ip) & ((p === 0 ? 0 : (0xffffffff << (32 - p))) >>> 0)) >>> 0) + '/' + p;
  }
  function macNormal(s) { /* → "AA:BB:CC:DD:EE:FF" ou '' se não tiver 12 dígitos hexadecimais */
    var h = soHex(s); if (h.length !== 12) return '';
    return h.toUpperCase().match(/../g).join(':');
  }

  /* ---------- dispositivo ---------- */
  function normalizar(d) {
    var o = {}, k;
    for (k in d) if (Object.prototype.hasOwnProperty.call(d, k) && k.charAt(0) !== '_') o[k] = d[k];
    if (!o.id) o.id = novoId();
    o.tipo = TIPOS.indexOf(o.tipo) >= 0 ? o.tipo : 'outro';
    o.nome = String(o.nome == null ? '' : o.nome).trim() || ROTULO[o.tipo];
    if (o.rede && typeof o.rede === 'object') {
      var r = {}; for (k in o.rede) if (o.rede[k] != null && o.rede[k] !== '') r[k] = o.rede[k];
      if (r.mac) r.mac = macNormal(r.mac) || String(r.mac).trim();
      if (r.ip) r.ip = String(r.ip).trim();
      if (r.mascara != null) { var p = prefixoDaMascara(r.mascara); if (p != null) r.mascara = mascaraDoPrefixo(p); }
      if (Object.keys(r).length) o.rede = r; else delete o.rede;
    } else delete o.rede;
    if (o.ligacao && typeof o.ligacao === 'object') { var l = {}; for (k in o.ligacao) if (o.ligacao[k] != null && o.ligacao[k] !== '') l[k] = o.ligacao[k]; if (Object.keys(l).length) o.ligacao = l; else delete o.ligacao; } else delete o.ligacao;
    if (o.extra && typeof o.extra === 'object') { var x = {}; for (k in o.extra) if (o.extra[k] != null && o.extra[k] !== '') x[k] = o.extra[k]; if (Object.keys(x).length) o.extra = x; else delete o.extra; } else delete o.extra;   /* [344ª] campos próprios */
    if (!Array.isArray(o.chamados)) delete o.chamados;
    ['x', 'y', 'z', 'ang', 'l', 'p', 'a'].forEach(function (c) { if (o[c] != null) { var n = Number(o[c]); if (isFinite(n)) o[c] = Math.round(n * 1000) / 1000; else delete o[c]; } });
    return o;
  }
  /* avisos de um dispositivo (formato) e do conjunto (repetidos) */
  function avisos(lista) {
    var out = [], porIp = {}, porMac = {};
    lista.forEach(function (d) {
      var r = d.rede || {};
      if (r.ip && !ipValido(r.ip)) out.push({ id: d.id, campo: 'rede.ip', texto: 'IP "' + r.ip + '" não é um IPv4 válido' });
      if (r.mac && !macNormal(r.mac)) out.push({ id: d.id, campo: 'rede.mac', texto: 'MAC "' + r.mac + '" não tem 12 dígitos hexadecimais' });
      if (r.mascara && prefixoDaMascara(r.mascara) == null) out.push({ id: d.id, campo: 'rede.mascara', texto: 'Máscara "' + r.mascara + '" inválida (use 255.255.255.0 ou /24)' });
      if (r.gateway && !ipValido(r.gateway)) out.push({ id: d.id, campo: 'rede.gateway', texto: 'Gateway "' + r.gateway + '" não é um IPv4 válido' });
      if (r.ip && r.gateway && r.mascara && ipValido(r.ip) && ipValido(r.gateway) && prefixoDaMascara(r.mascara) != null && redeDoIp(r.ip, r.mascara) !== redeDoIp(r.gateway, r.mascara)) out.push({ id: d.id, campo: 'rede.gateway', texto: 'Gateway ' + r.gateway + ' fora da rede ' + redeDoIp(r.ip, r.mascara) });
      if (r.ip && ipValido(r.ip) && !r.dhcp) (porIp[r.ip] = porIp[r.ip] || []).push(d);
      if (r.mac && macNormal(r.mac)) (porMac[macNormal(r.mac)] = porMac[macNormal(r.mac)] || []).push(d);
    });
    Object.keys(porIp).forEach(function (ip) { if (porIp[ip].length > 1) porIp[ip].forEach(function (d) { out.push({ id: d.id, campo: 'rede.ip', texto: 'IP ' + ip + ' repetido em: ' + porIp[ip].map(function (x) { return x.nome; }).join(', ') }); }); });
    Object.keys(porMac).forEach(function (m) { if (porMac[m].length > 1) porMac[m].forEach(function (d) { out.push({ id: d.id, campo: 'rede.mac', texto: 'MAC ' + m + ' repetido em: ' + porMac[m].map(function (x) { return x.nome; }).join(', ') }); }); });
    return out;
  }
  /* redes (sub-redes) que aparecem no inventário: [{ rede, mascara, gateway, vlan, n }] */
  function redes(lista) {
    var m = {};
    lista.forEach(function (d) {
      var r = d.rede || {}, cidr = redeDoIp(r.ip, r.mascara); if (!cidr) return;
      var e = m[cidr] = m[cidr] || { rede: cidr, mascara: mascaraDoPrefixo(prefixoDaMascara(r.mascara)), gateway: '', vlan: '', n: 0 };
      e.n++; if (r.gateway && !e.gateway) e.gateway = r.gateway; if (r.vlan && !e.vlan) e.vlan = String(r.vlan);
    });
    return Object.keys(m).sort().map(function (k) { return m[k]; });
  }

  /* ---------- busca ---------- */
  function textoDeBusca(d) {
    var r = d.rede || {}, l = d.ligacao || {};
    return semAcento([d.nome, ROTULO[d.tipo], d.tipo, d.patrimonio, d.serie, d.marca, d.modelo, d.predio, d.andar, d.sala, d.responsavel, r.hostname, r.ip, r.mac, r.mascara, r.gateway, r.vlan, l.switch, l.porta, l.rack, l.ponto, d.obs,
      (d.chamados || []).map(function (c) { return c.numero; }).join(' ')].filter(Boolean).join(' | '));
  }
  function buscar(lista, consulta) {
    var termos = semAcento(consulta).split(/\s+/).filter(Boolean); if (!termos.length) return lista.slice();
    var out = [];
    lista.forEach(function (d) {
      var t = textoDeBusca(d), mac = soHex((d.rede || {}).mac), pontos = 0;
      for (var i = 0; i < termos.length; i++) {
        var q = termos[i], qh = soHex(q), ok = t.indexOf(q) >= 0, okMac = qh.length >= 4 && qh.length === q.replace(/[:.\-]/g, '').length && mac.indexOf(qh) >= 0;
        if (!ok && !okMac) return;
        pontos += semAcento(d.nome) === q ? 5 : semAcento(d.nome).indexOf(q) === 0 ? 3 : 1;
      }
      out.push({ d: d, pontos: pontos });
    });
    out.sort(function (a, b) { return b.pontos - a.pontos || String(a.d.nome).localeCompare(String(b.d.nome), 'pt-BR', { numeric: true }); });
    return out.map(function (x) { return x.d; });
  }
  /* dispositivos citados num texto livre (chamado): por IP, MAC, hostname, patrimônio (4+ dígitos) ou nome (3+ letras, palavra inteira) */
  function citados(lista, texto) {
    var t = semAcento(texto), th = t.replace(/[^0-9a-f]/g, ''), out = [];
    if (!t) return out;
    var palavra = function (p) { p = semAcento(p).trim(); if (p.length < 3) return false; var i = t.indexOf(p); while (i >= 0) { var a = t.charAt(i - 1), b = t.charAt(i + p.length); if (!/[a-z0-9]/.test(a) && !/[a-z0-9]/.test(b)) return true; i = t.indexOf(p, i + 1); } return false; };
    lista.forEach(function (d) {
      var r = d.rede || {}, por = null;
      if (r.ip && ipValido(r.ip) && palavra(r.ip)) por = 'IP ' + r.ip;
      else if (r.mac && macNormal(r.mac) && (t.indexOf(semAcento(macNormal(r.mac))) >= 0 || t.indexOf(semAcento(macNormal(r.mac)).replace(/:/g, '-')) >= 0 || (th.indexOf(soHex(r.mac)) >= 0 && t.indexOf(soHex(r.mac)) >= 0))) por = 'MAC ' + macNormal(r.mac);
      else if (r.hostname && palavra(r.hostname)) por = 'nome na rede ' + r.hostname;
      else if (d.patrimonio && String(d.patrimonio).split(/[,;\s]+/).some(function (p) { return /\d{4,}/.test(p) && palavra(p); })) por = 'patrimônio ' + d.patrimonio;
      else if (d.nome && d.nome !== ROTULO[d.tipo] && palavra(d.nome)) por = 'nome';
      if (por) out.push({ d: d, por: por });
    });
    return out;
  }

  /* ---------- chamados ---------- */
  function vincular(d, chamado) { /* chamado: { numero, titulo, url } */
    if (!chamado || !chamado.numero) return false;
    d.chamados = d.chamados || [];
    if (d.chamados.some(function (c) { return String(c.numero) === String(chamado.numero); })) return false;
    d.chamados.unshift({ numero: String(chamado.numero), titulo: chamado.titulo || '', url: chamado.url || '', em: new Date().toISOString() }); return true;
  }
  function desvincular(d, numero) { if (!d.chamados) return; d.chamados = d.chamados.filter(function (c) { return String(c.numero) !== String(numero); }); if (!d.chamados.length) delete d.chamados; }
  function doChamado(lista, numero) { return lista.filter(function (d) { return (d.chamados || []).some(function (c) { return String(c.numero) === String(numero); }); }); }

  /* ---------- JSON ---------- */
  function paraJSON(lista, extra) { var o = { formato: FORMATO, versao: VERSAO, exportadoEm: new Date().toISOString(), dispositivos: lista.map(normalizar) }; if (extra) for (var k in extra) o[k] = extra[k]; return JSON.stringify(o, null, 1); }
  function deJSON(texto) {
    var o = typeof texto === 'string' ? JSON.parse(texto) : texto, l = Array.isArray(o) ? o : (o && Array.isArray(o.dispositivos) ? o.dispositivos : null);
    if (!l) throw new Error('O arquivo não tem uma lista de dispositivos.');
    return l.filter(function (d) { return d && typeof d === 'object'; }).map(normalizar);
  }

  /* ---------- CSV ---------- */
  function celulaCsv(v, sep) { v = v == null ? '' : String(v); return (v.indexOf(sep) >= 0 || /["\n\r]/.test(v)) ? '"' + v.replace(/"/g, '""') + '"' : v; }
  function montarCsv(cab, linhas, sep) { sep = sep || ';'; return [cab].concat(linhas).map(function (l) { return l.map(function (c) { return celulaCsv(c, sep); }).join(sep); }).join('\r\n') + '\r\n'; }
  function lerCsv(texto) { /* → matriz; separador detectado na 1ª linha (; , ou tab); aspas duplas como no Excel */
    texto = String(texto || '').replace(/^﻿/, '');
    var l1 = texto.split(/\r?\n/)[0] || '', sep = [';', '\t', ','].sort(function (a, b) { return l1.split(b).length - l1.split(a).length; })[0];
    var linhas = [], lin = [], cel = '', asp = false, i, c;
    for (i = 0; i < texto.length; i++) {
      c = texto.charAt(i);
      if (asp) { if (c === '"') { if (texto.charAt(i + 1) === '"') { cel += '"'; i++; } else asp = false; } else cel += c; }
      else if (c === '"') asp = true;
      else if (c === sep) { lin.push(cel); cel = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && texto.charAt(i + 1) === '\n') i++; lin.push(cel); cel = ''; if (lin.some(function (x) { return x !== ''; })) linhas.push(lin); lin = []; }
      else cel += c;
    }
    lin.push(cel); if (lin.some(function (x) { return x !== ''; })) linhas.push(lin);
    return linhas;
  }
  var COLUNAS_CSV = [['tipo', 'Tipo'], ['nome', 'Nome'], ['patrimonio', 'Patrimonio'], ['serie', 'Serie'], ['marca', 'Marca'], ['modelo', 'Modelo'], ['predio', 'Predio'], ['andar', 'Andar'], ['sala', 'Sala'], ['responsavel', 'Responsavel'],
    ['rede.hostname', 'Hostname'], ['rede.ip', 'IP'], ['rede.mascara', 'Mascara'], ['rede.gateway', 'Gateway'], ['rede.dns', 'DNS'], ['rede.mac', 'MAC'], ['rede.vlan', 'VLAN'], ['rede.dhcp', 'DHCP'],
    ['ligacao.switch', 'Switch'], ['ligacao.porta', 'Porta'], ['ligacao.rack', 'Rack'], ['ligacao.u', 'U'], ['ligacao.ponto', 'Ponto'], ['obs', 'Obs'], ['x', 'X'], ['y', 'Y'], ['z', 'Z'], ['ang', 'Angulo'], ['id', 'Id']];
  function paraCsv(lista) {
    var cols = COLUNAS_CSV.concat(CAMPOS.filter(function (c) { return c[0].indexOf('extra.') === 0; }).map(function (c) { return [c[0], c[1]]; }));   /* [344ª] campos próprios entram no fim */
    return '﻿' + montarCsv(cols.map(function (c) { return c[1]; }), lista.map(function (d) { return cols.map(function (c) { var v = ler(d, c[0]); return v === true ? 'sim' : v === false ? '' : v; }); }), ';');
  }
  var APELIDOS = { tipo: /^(tipo|classe|categoria)$/, nome: /^(nome|name|descricao|equipamento|dispositivo)$/, patrimonio: /^(patrimonio|tombo|plaqueta|numero ?patrimonial)$/, serie: /^(serie|serial|serialnumber|n[ºo°]? ?de ?serie|numero ?de ?serie)$/, marca: /^(marca|fabricante|vendor)$/, modelo: /^(modelo|model)$/,
    predio: /^(predio|bloco|edificio)$/, andar: /^(andar|piso|pavimento)$/, sala: /^(sala|local|ambiente|setor)$/, responsavel: /^(responsavel|usuario|dono|owner)$/,
    'rede.hostname': /^(hostname|host|nome ?na ?rede|fqdn)$/, 'rede.ip': /^(ip|ipv4|endereco ?ip|ipaddress|ip ?address)$/, 'rede.mascara': /^(mascara|mask|netmask|subnetmask|mascara ?de ?(sub)?rede)$/, 'rede.gateway': /^(gateway|gw)$/, 'rede.dns': /^(dns)$/, 'rede.mac': /^(mac|macaddress|endereco ?mac|mac ?address)$/, 'rede.vlan': /^(vlan)$/, 'rede.dhcp': /^(dhcp|ipoverdhcp)$/,
    'ligacao.switch': /^(switch)$/, 'ligacao.porta': /^(porta|porta ?do ?switch|port)$/, 'ligacao.rack': /^(rack)$/, 'ligacao.u': /^(u|posicao|posicao ?no ?rack)$/, 'ligacao.ponto': /^(ponto|ponto ?de ?rede|tomada)$/, obs: /^(obs|observacao|observacoes|nota|note|notas)$/,
    x: /^x$/, y: /^y$/, z: /^z$/, ang: /^(angulo|ang)$/, id: /^id$/ };
  var TIPO_APELIDO = [['pc', /^(pc|computador|desktop|gabinete|cpu|micro|estacao|workstation)/], ['notebook', /notebook|laptop/], ['monitor', /monitor|^tv|tela/], ['impressora', /impressora|multifuncional|printer|plotter|scanner/], ['projetor', /projetor|datashow/],
    ['rack', /rack/], ['switch', /switch/], ['roteador', /roteador|router|access ?point|^ap$|wifi|wi-fi/], ['servidor', /servidor|server/], ['nobreak', /nobreak|no-break|^ups/], ['telefone', /telefone|voip|ramal/], ['camera', /camera/]];
  function deCsv(texto) {
    var m = lerCsv(texto); if (m.length < 2) throw new Error('A planilha precisa de uma linha de títulos e ao menos uma linha de dados.');
    var cab = m[0].map(function (c) { return semAcento(c).replace(/[_\-.]+/g, ' ').trim(); }), mapa = [];
    cab.forEach(function (c, i) { for (var k in APELIDOS) if (APELIDOS[k].test(c)) { mapa[i] = k; return; } });
    cab.forEach(function (c, i) { if (mapa[i]) return; CAMPOS.forEach(function (cp) { if (cp[0].indexOf('extra.') === 0 && semAcento(cp[1]).replace(/[_\-.]+/g, ' ').trim() === c) mapa[i] = cp[0]; }); });   /* [344ª] coluna com o rótulo de um campo próprio */
    if (mapa.filter(Boolean).length === 0) throw new Error('Não reconheci nenhum título de coluna (ex.: Nome; Tipo; IP; MAC; Mascara; Predio; Sala).');
    var out = [];
    m.slice(1).forEach(function (l) {
      var d = {};
      l.forEach(function (v, i) { v = String(v).trim(); if (!mapa[i] || v === '') return; if (mapa[i] === 'rede.dhcp') v = /^(s|sim|y|yes|1|true|x)/i.test(v); else if (/^(x|y|z|ang)$/.test(mapa[i])) v = Number(v.replace(',', '.')); por(d, mapa[i], v); });
      if (!Object.keys(d).length) return;
      var t = semAcento(d.tipo || ''); d.tipo = 'outro'; for (var i = 0; i < TIPO_APELIDO.length; i++) if (TIPO_APELIDO[i][1].test(t)) { d.tipo = TIPO_APELIDO[i][0]; break; }
      if (!t && (d.rede || {}).ip) d.tipo = 'pc';
      out.push(normalizar(d));
    });
    return out;
  }

  /* ---------- CSV para o CMDB do Znuny (módulo Import/Export do ITSM; uma classe por arquivo) ---------- */
  var CLASSE_ZNUNY = { pc: 'Computer', notebook: 'Computer', servidor: 'Computer', switch: 'Computer', roteador: 'Computer', impressora: 'Hardware', projetor: 'Hardware', monitor: 'Hardware', rack: 'Hardware', nobreak: 'Hardware', telefone: 'Hardware', camera: 'Hardware', outro: 'Hardware' };
  var TIPO_ZNUNY = { pc: 'Desktop', notebook: 'Laptop', servidor: 'Server', switch: 'Switch', roteador: 'Router', impressora: 'Printer', projetor: 'Other', monitor: 'Monitor', rack: 'Rack', nobreak: 'UPS', telefone: 'Phone', camera: 'Other', outro: 'Other' };
  function lugar(d) { return [d.predio, d.andar, d.sala].filter(Boolean).join(' / '); }
  function nota(d) {
    var r = d.rede || {}, l = d.ligacao || {}, p = [];
    if (r.mac) p.push('MAC ' + r.mac); if (r.mascara) p.push('máscara ' + r.mascara); if (r.gateway) p.push('gateway ' + r.gateway); if (r.vlan) p.push('VLAN ' + r.vlan);
    if (l.switch) p.push('switch ' + l.switch + (l.porta ? ' porta ' + l.porta : '')); if (l.rack) p.push('rack ' + l.rack + (l.u ? ' U' + l.u : '')); if (l.ponto) p.push('ponto ' + l.ponto);
    if (lugar(d)) p.push('local ' + lugar(d)); if (d.patrimonio) p.push('patrimônio ' + d.patrimonio); if (d.obs) p.push(d.obs);
    return p.join('; ');
  }
  function csvZnuny(lista, classe) {
    var sel = lista.filter(function (d) { return CLASSE_ZNUNY[d.tipo] === classe; });
    if (classe === 'Computer') return { nome: 'znuny-cmdb-Computer.csv', n: sel.length, texto: montarCsv(
      ['Name', 'Deployment State', 'Incident State', 'Vendor', 'Model', 'Description', 'Type', 'Owner', 'SerialNumber', 'FQDN', 'NIC::1', 'NIC::1::IPoverDHCP::1', 'NIC::1::IPAddress::1', 'Note'],
      sel.map(function (d) { var r = d.rede || {}; return [d.nome, 'Production', 'Operational', d.marca, d.modelo, ROTULO[d.tipo] + (lugar(d) ? ' — ' + lugar(d) : ''), TIPO_ZNUNY[d.tipo], d.responsavel, d.serie, r.hostname, r.mac || (r.ip ? 'eth0' : ''), r.ip || r.dhcp ? (r.dhcp ? 'Yes' : 'No') : '', r.ip, nota(d)]; }), ';') };
    if (classe === 'Hardware') return { nome: 'znuny-cmdb-Hardware.csv', n: sel.length, texto: montarCsv(
      ['Name', 'Deployment State', 'Incident State', 'Vendor', 'Model', 'Description', 'Type', 'Owner', 'SerialNumber', 'Note'],
      sel.map(function (d) { var r = d.rede || {}; return [d.nome, 'Production', 'Operational', d.marca, d.modelo, ROTULO[d.tipo] + (lugar(d) ? ' — ' + lugar(d) : ''), TIPO_ZNUNY[d.tipo], d.responsavel, d.serie, (r.ip ? 'IP ' + r.ip + '; ' : '') + nota(d)]; }), ';') };
    var rs = redes(lista);
    return { nome: 'znuny-cmdb-Network.csv', n: rs.length, texto: montarCsv(
      ['Name', 'Deployment State', 'Incident State', 'Description', 'Type', 'NetworkAddress::1', 'NetworkAddress::1::SubnetMask::1', 'NetworkAddress::1::Gateway::1', 'Note'],
      rs.map(function (r) { return ['Rede ' + r.rede, 'Production', 'Operational', r.n + ' dispositivo(s) no mapa', 'LAN', r.rede.split('/')[0], r.mascara, r.gateway, r.vlan ? 'VLAN ' + r.vlan : '']; }), ';') };
  }

  definirCampos(null);   /* [347ª] tipos extras de fábrica (teclado, mouse) já valendo */
  raiz.InventarioRede342 = { FORMATO: FORMATO, VERSAO: VERSAO, TIPOS: TIPOS, ROTULO: ROTULO, CAMPOS: CAMPOS, CAMPOS_FABRICA: CAMPOS_FABRICA, GRUPOS: GRUPOS, GRUPOS_INFO: GRUPOS_INFO, GRUPOS_FABRICA: GRUPOS_FABRICA, LISTAS: LISTAS, SNAP: SNAP, TIPOS_FABRICA: TIPOS_FABRICA, TIPOS_EXTRA_PADRAO: TIPOS_EXTRA_PADRAO, definirCampos: definirCampos, CLASSE_ZNUNY: CLASSE_ZNUNY,
    novoId: novoId, ler: ler, por: por, normalizar: normalizar, avisos: avisos, redes: redes, buscar: buscar, citados: citados, vincular: vincular, desvincular: desvincular, doChamado: doChamado,
    ipValido: ipValido, macNormal: macNormal, prefixoDaMascara: prefixoDaMascara, mascaraDoPrefixo: mascaraDoPrefixo, redeDoIp: redeDoIp,
    paraJSON: paraJSON, deJSON: deJSON, paraCsv: paraCsv, deCsv: deCsv, lerCsv: lerCsv, csvZnuny: csvZnuny, semAcento: semAcento };
  if (typeof module !== 'undefined' && module.exports) module.exports = raiz.InventarioRede342;
})(typeof window !== 'undefined' ? window : globalThis);
