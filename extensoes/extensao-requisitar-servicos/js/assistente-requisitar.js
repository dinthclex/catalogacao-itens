/* =====================================================================================================================
 * extensao-requisitar-servicos/js/assistente-requisitar.js — [343ª rodada, 13/11/2026] ASSISTENTE: DO INSTITUTO AO EQUIPAMENTO, PELO MAPA
 *
 * Pedido: "Na foto '1, 2 e 3.jpg', à esquerda tem a idealização da 1ª tela de seleção de requisição de serviço, é uma visão geral do instituto
 * de física. À direita e em cima, tem a 2ª tela, para escolher a sala de TI. À direita e em baixo, tem a 3ª tela, que é a escolha da sala
 * feita na 2ª tela. Na foto '4 e 5.jpg', em cima, tem a representação da mesa, da sala escolhida na tela anterior. Em baixo, há a
 * especificação do objeto/item específico que está com problema. Não deve ser fictício, deve ser de acordo com o mapa. Por eiss as telas
 * devem ser dinâmicas para serem geradas de acordo com o mapa. (…) Perceba que as telas só variam o zoom, pois todo o cenário está ali. A
 * ideia é que cada tela forneça um nível de proximidade (zoom) fixo, podendo selecionar uma região (com uma caixa de teste por áreas, salas,
 * mesa de um corredor, etc)."  (na foto: "Instituto > Prédio > Sala > Mesa/Equipamento > Especificação > Alvo")
 *
 * Causa: quem abre um chamado descreve o lugar e o equipamento em texto livre; o atendente precisa adivinhar onde é.
 *
 * O que faz: um só cenário (o mapa simples do catalogacao-itens no visualizador leve), seis passos, cada um com um zoom fixo e caixas clicáveis
 * tiradas do próprio mapa:
 *   1 Instituto  — vista de cima do conjunto; caixas = prédios (as abas de camadas do mapa que têm paredes);
 *   2 Prédio     — planta do andar escolhido; caixas = salas detectadas pelas paredes (ms.salas), com o nome dado no app quando houver;
 *   3 Sala       — planta da sala; caixas = postos (equipamentos a menos de 0,8 m uns dos outros = uma mesa);
 *   4 Mesa/Equipamento — vista de pé, de dentro da sala, sem parede na frente; pontos = cada equipamento do posto;
 *   5 Especificação — o que há de errado, conforme o tipo do equipamento;
 *   6 Serviço (alvo) — os serviços que A PÁGINA oferece (lidos dela na hora); o mais provável vem marcado; a descrição sai pronta.
 * Nada é inventado: sem equipamento cadastrado na sala, o assistente diz isso e deixa escolher só o tipo.
 *
 * [349ª rodada] Pedidos literais: "Detalhes de nomes como 'Instituto de Física' e outros devem ser possível configurar e os nomes dos passos
 * ('Instituto de Física' > 'Prédio' > 'Sala' > 'Mesa / Equipamento'). As definições de o que é uma sala, deve ser possível fazer. Deve ser
 * possível definir a lista da 'Especificação'." · "Deve ser tão robusto quanto ser possível colocar mais passos, para maior especificação e
 * no outro sentido também (outros institutos, por exemplo). Integrar com o google maps (opcionalmente) ou apenas local (que deve ser o
 * padrão)." · "A animação de transição da sala (top-down) para mesa/equipamento (perspectiva) deve ser com transição de câmera. Atualmente,
 * acaba ficando uma tela cinza e, depois, aparece a imagem já em perspectiva." · "A animação de transição do 'Instituto' para 'Prédio' deve
 * ser no 'mesmo cenário', pois parece que há uma troca de tela, ao fazer a transição de zoom."
 * Causa: os nomes, os seis passos e a lista de problemas estavam escritos no código; ao descer para a mesa o corte do andar era desligado na
 * hora (a câmera, ainda no alto, via o telhado cinza); do Instituto para o Prédio o telhado sumia de uma vez (parecia outra tela).
 * O que mudou: tudo vem de window.CONFIG_ASSISTENTE349 (arquivo config-assistente.js, gerado pelo app em 🧩 Construtor de extensões):
 *   titulo, instituto (nome), passos (nomes), usar (passos opcionais), sala (área mínima/máxima, só com nome, distância que junta uma
 *   mesa), especificacao (listas por tipo), extras (passos a mais, cada um uma lista de opções, depois da Especificação), institutos
 *   (um passo ANTES: cada instituto com o seu mapa em mapas/<id>.js, carregado na hora), googleMaps (opcional; padrão só local), botoes
 *   (quais aparecem), mapa (navegavel | extremo | completo) e detalhe (barra 0–10). Sem o arquivo, vale o padrão (igual a antes).
 *   A rota de passos é montada pela configuração; a câmera vai de uma tela à outra num só movimento, com o corte do andar descendo
 *   junto (o telhado se desfaz de cima para baixo) e mantido ao descer para a mesa (nada de tela cinza).
 * JavaScript global puro; sem dependências; sem script embutido nem eval (regra das extensões); funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  var VL = window.VisualizadorLeve342, INV = window.InventarioRede342, G = window.GuardaDados342, MS = window.MapaSimples342, EMB = window.MAPAS_EMBUTIDOS342 || {};
  var $ = function (id) { return document.getElementById(id); };
  var el = function (tag, attrs, filhos) {
    var e = document.createElement(tag), k;
    if (attrs) for (k in attrs) { if (k === 'texto') e.textContent = attrs[k]; else if (k === 'classe') e.className = attrs[k]; else if (k.slice(0, 2) === 'ao') e.addEventListener(k.slice(2), attrs[k]); else if (attrs[k] != null && attrs[k] !== false) e.setAttribute(k, attrs[k] === true ? '' : attrs[k]); }
    (filhos || []).forEach(function (f) { if (f != null) e.appendChild(typeof f === 'string' ? document.createTextNode(f) : f); });
    return e;
  };
  var par = new URLSearchParams(location.search), embutido = par.get('embutido') === '1' && window.parent !== window, previa = par.get('previa') === '1' && window.parent !== window;

  /* ---------- configuração (config-assistente.js; o que faltar vem daqui) ---------- */
  /* o que pode estar errado, por tipo de equipamento; [texto, pistas para achar o serviço da página pelo título] */
  var PROBLEMAS = {
    pc: [['Não liga', 'manuten equip'], ['Lento ou travando', 'manuten equip'], ['Monitor sem imagem', 'manuten equip'], ['Teclado ou mouse não funciona', 'manuten equip'], ['Sem rede / sem Internet', 'rede'], ['Programa ou sistema com erro', 'software programa acesso comput'], ['Acesso de usuário (senha, conta)', 'acesso conta senha'], ['Instalar ou atualizar programa', 'software instala'], ['Problema com impressão', 'impress manuten equip'], ['Outro', '']],
    monitor: [['Sem imagem', 'manuten equip'], ['Imagem com defeito', 'manuten equip'], ['Cabo ou conexão', 'manuten equip'], ['Outro', '']],
    impressora: [['Não imprime', 'impress manuten equip'], ['Papel atolado', 'impress manuten equip'], ['Toner ou tinta', 'impress manuten equip'], ['Impressão com falhas', 'impress manuten equip'], ['Não aparece na rede', 'rede'], ['Outro', '']],
    projetor: [['Não liga', 'manuten equip'], ['Sem imagem', 'manuten equip apresenta'], ['Imagem fraca ou com defeito', 'manuten equip'], ['Cabo ou conexão', 'apresenta manuten'], ['Preciso de apoio numa apresentação', 'apresenta videoconfer'], ['Outro', '']],
    rede: [['Ponto de rede sem sinal', 'rede'], ['Wi-Fi fraco ou fora do ar', 'rede'], ['Equipamento de rede desligado', 'rede'], ['Outro', 'rede']],
    telefone: [['Sem linha', 'telefon rede'], ['Ramal não funciona', 'telefon rede'], ['Outro', '']],
    outro: [['Não funciona', 'manuten equip'], ['Outro', '']]
  };
  var PADRAO = {
    versao: 1, titulo: 'Requisitar serviços de TI pelo mapa', instituto: '',
    passos: { campus: 'Instituição', instituto: 'Instituto', predio: 'Prédio', sala: 'Sala', mesa: 'Mesa / Equipamento', espec: 'Especificação', servico: 'Serviço' },
    usar: { salas: true, servico: true },
    sala: { areaMin: 0, areaMax: 0, soComNome: false, andarInteiro: true, distPosto: 0.8, agrupar: 'distancia', prefixoPredio: 'Prédio' },
    especificacao: PROBLEMAS, extras: [], institutos: [], googleMaps: { ativo: false, embutir: false },
    botoes: { andares: true, voltar: true, recomecar: true, dados: true, outraPessoa: true, copiar: true, abrirServico: true },
    mapa: 'navegavel', detalhe: null, transicoes: true, salasOcultas: [], semBotao: [], grupoTipo: {}, nomesEspec: {}
  };
  var CFG = null;
  function aplicarConfig(c) {
    c = c && typeof c === 'object' ? c : {}; var o = JSON.parse(JSON.stringify(PADRAO)), k;
    ['titulo', 'instituto', 'mapa'].forEach(function (q) { if (typeof c[q] === 'string' && c[q].trim()) o[q] = c[q].trim(); });
    ['passos', 'usar', 'sala', 'googleMaps', 'botoes'].forEach(function (q) { if (c[q] && typeof c[q] === 'object') for (k in c[q]) if (c[q][k] != null && c[q][k] !== '') o[q][k] = c[q][k]; });
    if (c.especificacao && typeof c.especificacao === 'object') for (k in c.especificacao) if (Array.isArray(c.especificacao[k]) && c.especificacao[k].length) o.especificacao[k] = c.especificacao[k].map(function (x) { return Array.isArray(x) ? [String(x[0] || ''), String(x[1] || '')] : [String(x), '']; }).filter(function (x) { return x[0]; });
    if (Array.isArray(c.extras)) o.extras = c.extras.filter(function (x) { return x && x.nome && Array.isArray(x.opcoes) && x.opcoes.length; }).map(function (x, i) { return { id: 'x' + i, nome: String(x.nome), dica: String(x.dica || ''), opcoes: x.opcoes.map(String).filter(Boolean) }; });
    if (Array.isArray(c.institutos)) o.institutos = c.institutos.filter(function (x) { return x && x.nome && x.mapa; }).map(function (x) { return { nome: String(x.nome), mapa: String(x.mapa).replace(/[^a-z0-9-]/gi, ''), lat: isFinite(+x.lat) && x.lat !== '' && x.lat != null ? +x.lat : null, lng: isFinite(+x.lng) && x.lng !== '' && x.lng != null ? +x.lng : null, endereco: String(x.endereco || '') }; });
    if (c.detalhe != null && isFinite(+c.detalhe)) o.detalhe = Math.max(0, Math.min(10, Math.round(+c.detalhe)));
    if (c.transicoes === false) o.transicoes = false;
    if (Array.isArray(c.salasOcultas)) o.salasOcultas = c.salasOcultas.map(String);
    if (Array.isArray(c.semBotao)) o.semBotao = c.semBotao.map(String);   /* [351ª] prédios ('P|nome') e salas ('prédio|andar|sala') só como desenho, sem botão */
    if (c.grupoTipo && typeof c.grupoTipo === 'object') o.grupoTipo = c.grupoTipo;   /* [350ª] tipo de equipamento → lista de especificação (inclusive listas novas) */
    if (c.nomesEspec && typeof c.nomesEspec === 'object') o.nomesEspec = c.nomesEspec;
    CFG = o; document.title = o.titulo;
    return o;
  }
  aplicarConfig(window.CONFIG_ASSISTENTE349);
  var st = { passo: 0, inst: null, predio: null, andar: null, sala: null, posto: null, disp: null, tipo: null, problema: null, extras: {}, servico: null, outraPessoa: '', servicos: [], pagina: '', lista: [], mapa: null, regioes: [], dados: false };
  var v = null;

  var GRUPO_TIPO = { pc: 'pc', notebook: 'pc', servidor: 'pc', monitor: 'monitor', impressora: 'impressora', projetor: 'projetor', switch: 'rede', roteador: 'rede', rack: 'rede', telefone: 'telefone', camera: 'outro', nobreak: 'outro', outro: 'outro' };
  var TIPOS_SEM_CADASTRO = ['pc', 'notebook', 'monitor', 'impressora', 'projetor', 'roteador', 'telefone', 'outro'];
  var semAcento = INV.semAcento;
  var icone = function (t) { return ((VL.DISP || {})[t] || (VL.DISP || {}).outro || { icone: '•' }).icone; };
  /* "L", "O", "43 123" ganham a palavra Prédio (configurável); nomes por extenso ("Centro sul", "rampa") ficam como estão no mapa */
  var nomePredio = function (p) { return /^[A-Z0-9][A-Z0-9 .\-]{0,7}$/.test(String(p.nome).trim()) && CFG.sala.prefixoPredio ? CFG.sala.prefixoPredio + ' ' + p.nome : String(p.nome); };
  var nomeInstituto = function () { return (st.inst && st.inst.nome) || CFG.instituto || (st.mapa && st.mapa.nome) || CFG.passos.instituto; };

  /* ---------- a rota: os passos saem da configuração ---------- */
  function rota() {
    var r = [];
    if (CFG.institutos.length > 1) r.push({ id: 'campus', nome: CFG.passos.campus, fn: passoCampus });
    r.push({ id: 'instituto', nome: CFG.passos.instituto, fn: passoInstituto });
    r.push({ id: 'predio', nome: CFG.passos.predio, fn: passoPredio });
    r.push({ id: 'sala', nome: CFG.passos.sala, fn: passoSala });
    r.push({ id: 'mesa', nome: CFG.passos.mesa, fn: passoMesa });
    r.push({ id: 'espec', nome: CFG.passos.espec, fn: passoEspec });
    /* [350ª] os passos a mais vêm DEPOIS do serviço (7, 8…), como numerados no construtor */
    if (CFG.usar.servico !== false) r.push({ id: 'servico', nome: CFG.passos.servico, fn: passoServico });
    else r.push({ id: 'servico', nome: 'Descrição', fn: passoServico });
    CFG.extras.forEach(function (x) { r.push({ id: x.id, nome: x.nome, extra: x, fn: function () { passoExtra(x); } }); });
    return r;
  }
  var ROTA = rota();
  var idx = function (id) { for (var i = 0; i < ROTA.length; i++) if (ROTA[i].id === id) return i; return -1; };
  var passoId = function () { return (ROTA[st.passo] || {}).id; };

  /* ---------- dados ---------- */
  function predios() { var sb = CFG.semBotao || []; return (v ? v.predios.filter(function (p) { return p.temParede; }) : (st.mapa.predios || []).map(function (p) { return { id: p.id, nome: p.nome, lim: p.lim, andares: p.andares || [{ nome: 'Térreo', y: 0 }] }; })).filter(function (p) { return sb.indexOf('P|' + p.nome) < 0; }); }   /* [351ª] prédio "só desenho": continua no mapa, sem botão */
  /* "As definições de o que é uma sala": área mínima e máxima, só as que têm nome */
  function salasDe(predio, andar) {
    if (CFG.usar.salas === false) return [];
    var S = CFG.sala;
    return (st.mapa.salas || []).filter(function (s) { return s.predio === predio.nome && s.lim && Math.abs(s.y - andar.y) < 0.3 && (!(+S.areaMin > 0) || s.area >= +S.areaMin) && (!(+S.areaMax > 0) || s.area <= +S.areaMax) && (!S.soComNome || !s.auto) && CFG.salasOcultas.indexOf(s.predio + '|' + s.andar + '|' + s.nome) < 0 && (CFG.semBotao || []).indexOf(s.predio + '|' + s.andar + '|' + s.nome) < 0; });
  }
  function noRet(d, lim, y, folga) { folga = folga || 0; return isFinite(d.x) && d.x >= lim[0] - folga && d.x <= lim[2] + folga && d.z >= lim[1] - folga && d.z <= lim[3] + folga && (d.y || 0) >= y - 0.3 && (d.y || 0) < y + 3.3; }
  function dispositivosDa(sala) { return st.lista.filter(function (d) { return noRet(d, sala.lim, sala.y, 0.05); }); }
  /* postos: equipamentos a menos de 0,8 m (configurável) uns dos outros ficam no mesmo posto (a mesa da pessoa) */
  /* [358ª] "Na seção 'MESAS', no campo 'Juntar numa mesa (m)', mesmo deixando em 0, ainda sim acaba por ficar uma única mesa [...] mesmo tendo
   * uma mesa do lado da outra a 0m de distância uma da outra, poder defini-las como separadas." — antes o 0 virava 0,8 m. Agora:
   *   agrupar 'mesas'     → cada mesa do mapa (st.mapa.mesas) é um posto: os equipamentos em cima/na frente da mesma mesa ficam juntos e mesas
   *                         encostadas (0 m) continuam separadas; o que não está em mesa nenhuma segue a regra da distância;
   *   agrupar 'distancia' → como antes, com a distância do campo; 0 = não juntar (cada equipamento é um posto). */
  function mesaDe(d) {
    var M = (st.mapa && st.mapa.mesas) || [], melhor = null, dm = Infinity;
    M.forEach(function (m) { if (Math.abs((d.y || 0) - (m.y || 0)) > 2.2) return; var c = Math.cos(-(m.ang || 0)), s2 = Math.sin(-(m.ang || 0)), dx = d.x - m.x, dz = d.z - m.z, lx = dx * c - dz * s2, lz = dx * s2 + dz * c;
      var fx = Math.abs(lx) - m.l / 2, fz = Math.abs(lz) - m.p / 2, fora = Math.max(fx, fz); if (fora > 0.35) return; if (fora < dm) { dm = fora; melhor = m; } });   /* em cima ou até 35 cm da borda (a cadeira, o PC no chão) */
    return melhor;
  }
  function postosDa(sala) {
    var ds = dispositivosDa(sala), usados = {}, out = [], v0 = CFG.sala.distPosto, dist = (v0 === 0 || v0 === '0') ? 0 : (+v0 > 0 ? +v0 : 0.8), porMesa = CFG.sala.agrupar === 'mesas', mesaDoId = {};
    if (porMesa) ds.forEach(function (d) { var m = mesaDe(d); if (m) mesaDoId[d.id] = m.id; });
    ds.forEach(function (d) {
      if (usados[d.id]) return; var grupo = [d], fila = [d]; usados[d.id] = 1;
      if (porMesa && mesaDoId[d.id]) ds.forEach(function (b) { if (!usados[b.id] && mesaDoId[b.id] === mesaDoId[d.id]) { usados[b.id] = 1; grupo.push(b); } });
      else if (dist > 0) while (fila.length) { var a = fila.pop(); ds.forEach(function (b) { if (!usados[b.id] && !(porMesa && mesaDoId[b.id]) && Math.hypot(a.x - b.x, a.z - b.z) <= dist) { usados[b.id] = 1; grupo.push(b); fila.push(b); } }); }
      var x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity, y = 0; grupo.forEach(function (g) { x0 = Math.min(x0, g.x); x1 = Math.max(x1, g.x); z0 = Math.min(z0, g.z); z1 = Math.max(z1, g.z); y = Math.max(y, g.y || 0); });
      var principal = grupo.filter(function (g) { return /^(pc|notebook|impressora|projetor|rack|servidor)$/.test(g.tipo); })[0] || grupo[0];
      out.push({ itens: grupo, lim: [x0 - 0.55, z0 - 0.55, x1 + 0.55, z1 + 0.55], x: (x0 + x1) / 2, z: (z0 + z1) / 2, y: y, nome: (grupo.length > 1 ? 'Mesa de ' : '') + principal.nome, resumo: grupo.map(function (g) { return INV.ROTULO[g.tipo] || g.tipo; }).join(', ') });
    });
    out.sort(function (a, b) { return (a.z - b.z) || (a.x - b.x); });
    return out;
  }
  function juntarInventario(mapa, guardado) {
    var porId = {}, lista = [];
    (guardado || []).concat((mapa && mapa.dispositivos) || []).forEach(function (d0) { if (!d0 || porId[d0.id]) return; var d = INV.normalizar(d0); porId[d.id] = 1; lista.push(d); });
    return lista;
  }

  /* ---------- câmera: um zoom fixo por passo, sempre no MESMO cenário ---------- */
  function alturaPara(lim) {
    var c = $('tela'), asp = Math.max(0.4, c.clientWidth / Math.max(1, c.clientHeight)), t = Math.tan(v.fov / 2), w = lim[2] - lim[0], d = lim[3] - lim[1];
    return Math.max(d / (2 * t), w / (2 * t * asp)) * 1.14 + 0.8;
  }
  var topoDoMapa = function () { return ((st.mapa && st.mapa.limites && st.mapa.limites.maxY) || 12) + 1; };
  function animar(alvo, dur, corte) {
    var c = v.cam; var dy = alvo.yaw - c.yaw; while (dy > Math.PI) dy -= 2 * Math.PI; while (dy < -Math.PI) dy += 2 * Math.PI; alvo.yaw = c.yaw + dy;
    if (CFG.transicoes === false) { ['x', 'y', 'z', 'yaw', 'pitch'].forEach(function (k) { c[k] = alvo[k]; }); v._anim = null; v._corteAnim = null; v.pedirQuadro(); return; }
    v._anim = { de: { x: c.x, y: c.y, z: c.z, yaw: c.yaw, pitch: c.pitch }, para: alvo, t: 0, dur: dur || 0.7 };
    if (corte) { v._anim.corteDe = corte[0]; v._anim.cortePara = corte[1]; v._corteAnim = corte[0]; }
    v.pedirQuadro();
  }
  /* de cima: o corte do andar desce (ou sobe) junto com a câmera — o telhado e os andares de cima se desfazem durante o zoom */
  function verDeCima(lim, andarY, semCorte) {
    if (!v) return; var h = alturaPara(lim), topo = topoDoMapa(), agora = Math.min(topo, v._corteY());
    v.modo = 'planta'; v.semCorte = !!semCorte; v.corteAndar = null; v.andarY = andarY; v.alturaPlanta = h;
    var depois = semCorte ? topo : andarY + 2.35;
    animar({ x: (lim[0] + lim[2]) / 2, y: andarY + h, z: (lim[1] + lim[3]) / 2, yaw: 0, pitch: -Math.PI / 2 + 0.001 }, 0.8, Math.abs(agora - depois) > 0.05 ? [agora, depois] : null);
  }
  /* de pé: a câmera desce da planta até perto da mesa num só movimento; o corte do andar CONTINUA (antes ele era desligado na hora e a
     câmera, ainda no alto, via o telhado — a "tela cinza") */
  function verDePe(posto, andarY) {
    if (!v) return; v.modo = 'voar'; v.semCorte = false; v.corteAndar = andarY; v.andarY = andarY;
    var y = (posto.y || andarY) + 0.25, m = v.melhorVista(posto.x, y, posto.z, andarY, 'voar'), hx = posto.x - m.x, hz = posto.z - m.z, hd = Math.hypot(hx, hz) || 0.001;
    animar({ x: m.x, y: Math.min(m.y, andarY + 2.1), z: m.z, yaw: Math.atan2(hx, -hz), pitch: Math.max(-1.3, Math.min(0.6, Math.atan2(y - Math.min(m.y, andarY + 2.1), hd))) }, 1.1);
  }

  /* ---------- regiões clicáveis por cima do mapa ---------- */
  function desenharRegioes() {
    var cx = $('regioes'), W = cx.clientWidth, H = cx.clientHeight;
    st.regioes.forEach(function (r) {
      if (!r.el) { r.el = el('button', { type: 'button', classe: 'reg' + (r.ponto ? ' ponto' : ''), title: r.nome, aoclick: r.escolher, aomouseenter: function () { foco(r, true); }, aomouseleave: function () { foco(r, false); } }, [el('span', { texto: r.nome })]); cx.appendChild(r.el); }
      if (!v || !v.mvp) { r.el.style.display = 'none'; return; }
      var a, b;
      if (r.ponto) { a = v.naTela(r.x, r.y, r.z); if (!a) { r.el.style.display = 'none'; return; } var raio = Math.max(16, Math.min(46, 620 / Math.max(1, a.w) * 0.09)); a = { x: a.x - raio, y: a.y - raio }; b = { x: a.x + 2 * raio, y: a.y + 2 * raio }; }
      else { a = v.naTela(r.lim[0], r.y, r.lim[1]); b = v.naTela(r.lim[2], r.y, r.lim[3]); if (!a || !b) { r.el.style.display = 'none'; return; } }
      var x0 = Math.max(-4, Math.min(a.x, b.x)), y0 = Math.max(-4, Math.min(a.y, b.y)), x1 = Math.min(W + 4, Math.max(a.x, b.x)), y1 = Math.min(H + 4, Math.max(a.y, b.y));
      if (x1 - x0 < 6 || y1 - y0 < 6) { r.el.style.display = 'none'; return; }
      r.el.style.display = ''; r.el.style.left = Math.round(x0) + 'px'; r.el.style.top = Math.round(y0) + 'px'; r.el.style.width = Math.round(x1 - x0) + 'px'; r.el.style.height = Math.round(y1 - y0) + 'px';
    });
  }
  function foco(r, liga) { if (r.el) r.el.classList.toggle('foco', liga); if (r.li) r.li.classList.toggle('foco', liga); }
  function definirRegioes(lista) { $('regioes').textContent = ''; st.regioes = lista; lista.forEach(function (r) { r.el = null; }); if (v) v.pedirQuadro(); desenharRegioes(); }

  /* ---------- passos ---------- */
  function opcao(titulo, sub, escolher, regiao, extra) {
    var li = el('li', { classe: extra || '', aoclick: escolher, aomouseenter: function () { if (regiao) foco(regiao, true); }, aomouseleave: function () { if (regiao) foco(regiao, false); } }, [el('b', { texto: titulo }), sub ? el('small', { texto: sub }) : null]);
    if (regiao) regiao.li = li; $('opcoes').appendChild(li); return li;
  }
  function cabecalho(titulo, dica) { $('titulo').textContent = titulo; $('dica').textContent = dica || ''; $('opcoes').textContent = ''; $('final').hidden = true; $('final').textContent = ''; $('opcoes').hidden = false; $('campus').hidden = true; $('campus').textContent = ''; }
  function rotuloDoPasso(r) {
    if (r.id === 'campus') return r.nome;
    if (r.id === 'instituto') return nomeInstituto();
    if (r.id === 'predio') return st.predio ? st.predio.nome + (st.andar && st.predio.andares.length > 1 ? ' · ' + st.andar.nome : '') : r.nome;
    if (r.id === 'sala') return st.sala ? st.sala.nome : r.nome;
    if (r.id === 'mesa') return st.disp ? st.disp.nome : (st.tipo ? (INV.ROTULO[st.tipo] || st.tipo) + ' (sem cadastro)' : (st.posto ? st.posto.nome : r.nome));
    if (r.id === 'espec') return st.problema || r.nome;
    if (r.extra) return st.extras[r.id] || r.nome;
    if (r.id === 'servico') return st.servico ? st.servico.titulo : r.nome;
    return r.nome;
  }
  /* a trilha mostra o NOME do passo enquanto não se chegou nele e, depois, o que foi escolhido para chegar ali (instituto › prédio › sala…) */
  function trilha() {
    var t = $('trilha'); t.textContent = '';
    ROTA.forEach(function (r, i) {
      if (i) t.appendChild(el('span', { texto: '›' }));
      var rot = i <= st.passo ? rotuloDoPasso(r) : r.nome;
      t.appendChild(el('button', { type: 'button', classe: i === st.passo ? 'atual' : i < st.passo ? 'feito' : '', disabled: i >= st.passo, title: r.nome, texto: rot, aoclick: function () { if (i < st.passo) ir(i); } }));
    });
    var g = $('andares'); g.textContent = '';
    var comAndares = CFG.botoes.andares !== false && st.predio && st.predio.andares.length > 1 && (passoId() === 'predio' || (passoId() === 'sala' && st.sala && st.sala.inteiro));
    if (comAndares) st.predio.andares.forEach(function (a) { g.appendChild(el('button', { type: 'button', texto: a.nome, classe: st.andar === a ? 'ligado' : '', aoclick: function () { st.andar = a; if (st.sala && st.sala.inteiro) st.sala = andarInteiro(st.predio, a); ir(st.passo); } })); });
    $('bt-voltar').disabled = st.passo === 0; $('bt-voltar').hidden = CFG.botoes.voltar === false; $('bt-inicio').hidden = CFG.botoes.recomecar === false; $('bt-dados').hidden = CFG.botoes.dados === false;
  }
  function ir(passo) {
    if (typeof passo === 'string') passo = idx(passo);
    passo = Math.max(0, Math.min(ROTA.length - 1, passo)); st.passo = passo; st.dados = false; $('dados').hidden = true;
    var id = ROTA[passo].id, o = function (q) { return passo <= idx(q); };
    if (idx('campus') >= 0 && o('campus')) st.inst = null;
    if (o('instituto')) { st.predio = st.andar = null; } if (o('predio')) { st.sala = null; } if (o('sala')) { st.posto = st.disp = st.tipo = null; } if (o('espec')) { st.problema = null; }
    CFG.extras.forEach(function (x) { if (o(x.id)) delete st.extras[x.id]; }); if (o('servico')) st.servico = null;
    ROTA[passo].fn(); trilha();
  }
  var andarInteiro = function (p, a) { return { nome: a.nome + ' inteiro', predio: p.nome, andar: a.nome, y: a.y, lim: [p.lim[0], p.lim[1], p.lim[2], p.lim[3]], area: 0, inteiro: true }; };
  /* 0 (opcional) — outros institutos: cada um com o seu mapa; local por padrão, Google Maps se ligado */
  function carregarMapaEmb(id) {
    return new Promise(function (ok, erro) {
      EMB = window.MAPAS_EMBUTIDOS342 || {}; if (EMB[id]) { ok(EMB[id]); return; }
      var sc = el('script', { src: 'mapas/' + id + '.js' }); sc.onload = function () { EMB = window.MAPAS_EMBUTIDOS342 || {}; if (EMB[id]) ok(EMB[id]); else erro(new Error('o arquivo mapas/' + id + '.js não trouxe o mapa')); }; sc.onerror = function () { erro(new Error('não achei mapas/' + id + '.js na extensão')); };
      document.head.appendChild(sc);
    });
  }
  var urlMaps = function (it) { var q = it.lat != null && it.lng != null ? it.lat + ',' + it.lng : (it.endereco || it.nome); return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(q); };
  function passoCampus() {
    cabecalho(CFG.passos.campus, 'Escolha o instituto.' + (CFG.googleMaps.ativo ? ' O alfinete abre o lugar no Google Maps.' : ''));
    definirRegioes([]); var cx = $('campus'); cx.hidden = false;
    var escolher = function (it) { return function () { $('dica').textContent = 'Carregando o mapa de ' + it.nome + '…'; carregarMapaEmb(it.mapa).then(function (ms) { st.inst = it; G.ler('inventario', []).then(function (inv) { usarMapa(ms, Array.isArray(inv) ? inv : []); ir('instituto'); }); }, function (e) { $('dica').textContent = 'Não deu para abrir ' + it.nome + ': ' + e.message; }); }; };
    CFG.institutos.forEach(function (it) {
      var f = escolher(it), li = opcao(it.nome, it.endereco || '', f);
      var cartao = el('button', { type: 'button', classe: 'cartao-inst', aoclick: f }, [el('b', { texto: it.nome }), it.endereco ? el('small', { texto: it.endereco }) : null]); cx.appendChild(cartao);
      if (CFG.googleMaps.ativo) { var a = el('a', { href: urlMaps(it), target: '_blank', rel: 'noopener', title: 'Abrir no Google Maps', texto: '📍 Google Maps', aoclick: function (e) { e.stopPropagation(); } }); li.appendChild(a); }
    });
    if (CFG.googleMaps.ativo && CFG.googleMaps.embutir) { var p = CFG.institutos[0], q = p.lat != null && p.lng != null ? p.lat + ',' + p.lng : (p.endereco || p.nome); cx.appendChild(el('iframe', { classe: 'gmaps', title: 'Google Maps', loading: 'lazy', referrerpolicy: 'no-referrer', src: 'https://www.google.com/maps?q=' + encodeURIComponent(q) + '&z=15&output=embed' })); }
  }
  function passoInstituto() {
    var ps = predios(), L = st.mapa.limites || { minX: -20, minZ: -20, maxX: 20, maxZ: 20 };
    cabecalho('Onde está o problema?', 'Clique no ' + CFG.passos.predio.toLowerCase() + ', no mapa ou na lista.');
    verDeCima([L.minX, L.minZ, L.maxX, L.maxZ], 0, true);
    var regs = ps.map(function (p) { var r = { nome: p.nome, lim: p.lim, y: p.lim[4], escolher: function () { st.predio = p; st.andar = p.andares[0]; if (!salasDe(p, st.andar).length && CFG.usar.salas === false) { st.sala = andarInteiro(p, st.andar); ir('sala'); } else ir('predio'); } }; return r; });
    definirRegioes(regs);
    regs.forEach(function (r, i) { var p = ps[i], n = st.lista.filter(function (d) { return noRet(d, p.lim, -1, 0.5) || d.predio === p.nome; }).length; opcao(nomePredio(p), p.andares.length + ' andar(es)' + (n ? ' · ' + n + ' equipamento(s) no mapa' : ''), r.escolher, r); });
    if (!ps.length) opcao('O mapa não tem prédios com paredes.', 'Importe outro mapa em ⚙.', function () { abrirDados(); });
  }
  function passoPredio() {
    var p = st.predio, a = st.andar, salas = salasDe(p, a);
    cabecalho(nomePredio(p) + (p.andares.length > 1 ? ' — ' + a.nome : ''), salas.length ? 'Escolha a ' + CFG.passos.sala.toLowerCase() + '.' + (p.andares.length > 1 ? ' O andar troca-se no alto.' : '') : 'O mapa não tem salas fechadas neste andar; siga com o andar inteiro.');
    verDeCima(p.lim, a.y, false);
    var regs = salas.map(function (s) { return { nome: s.nome, lim: s.lim, y: a.y + 0.05, escolher: function () { st.sala = s; ir('sala'); } }; });
    if (!salas.length && CFG.sala.andarInteiro !== false) regs.push({ nome: a.nome + ' inteiro', lim: [p.lim[0], p.lim[1], p.lim[2], p.lim[3]], y: a.y + 0.05, escolher: function () { st.sala = andarInteiro(p, a); ir('sala'); } });
    definirRegioes(regs);
    regs.forEach(function (r, i) { var s = salas[i], n = s ? dispositivosDa(s).length : 0; opcao(r.nome, s ? (String(s.area).replace('.', ',') + ' m²' + (n ? ' · ' + n + ' equipamento(s)' : '')) : 'sem divisão em salas no mapa', r.escolher, r); });
  }
  function passoSala() {
    var s = st.sala, postos = postosDa(s);
    cabecalho(s.nome, postos.length ? 'Escolha a mesa ou o equipamento.' : 'Nenhum equipamento desta sala está cadastrado no mapa. Diga só o tipo:');
    verDeCima(s.lim, s.y, false);
    var regs = postos.map(function (po) { return { nome: po.nome, lim: po.lim, y: s.y + 0.05, escolher: function () { st.posto = po; if (po.itens.length === 1) { st.disp = po.itens[0]; ir('espec'); } else ir('mesa'); } }; });
    definirRegioes(regs);
    regs.forEach(function (r, i) { opcao(r.nome, postos[i].resumo, r.escolher, r); });
    if (postos.length) $('opcoes').appendChild(el('li', { classe: 'titulo', style: 'border:0;cursor:default;padding:6px 0 0' }, [el('small', { texto: 'O equipamento não está no mapa? Diga o tipo:' })]));
    TIPOS_SEM_CADASTRO.forEach(function (t) { opcao(icone(t) + ' ' + INV.ROTULO[t], '', function () { st.tipo = t; st.disp = null; st.posto = null; ir('espec'); }); });
  }
  function passoMesa() {
    var po = st.posto; if (!po) { ir('sala'); return; }
    cabecalho(po.nome, 'Qual destes está com problema?');
    verDePe(po, st.sala.y);
    var regs = po.itens.map(function (d) { var D = v ? v.dimDisp(d) : { a: 0.3 }; return { nome: d.nome, ponto: true, x: d.x, y: (d.y || 0) + D.a * 0.5, z: d.z, escolher: function () { st.disp = d; ir('espec'); } }; });
    definirRegioes(regs);
    regs.forEach(function (r, i) { var d = po.itens[i], rd = d.rede || {}; opcao(icone(d.tipo) + ' ' + d.nome, [INV.ROTULO[d.tipo], d.patrimonio ? 'patrimônio ' + d.patrimonio : '', rd.ip].filter(Boolean).join(' · '), r.escolher, r); });
  }
  function proximo() { ir(st.passo + 1); }
  function passoEspec() {
    var tipo = st.disp ? st.disp.tipo : st.tipo; if (!tipo) { ir('sala'); return; }
    var gr = CFG.grupoTipo[tipo] || GRUPO_TIPO[tipo] || 'outro', lista = CFG.especificacao[gr] || CFG.especificacao[GRUPO_TIPO[tipo] || 'outro'] || CFG.especificacao.outro || PROBLEMAS.outro;
    cabecalho(st.disp ? st.disp.nome : (INV.ROTULO[tipo] || tipo), 'O que está acontecendo com o equipamento? (o problema — o serviço é escolhido no próximo passo)');
    if (st.disp && v) { v.selecionar(st.disp, true); if (st.posto && st.posto.itens.length === 1) verDePe(st.posto, st.sala.y); } else if (v) v.selecionar(null, true);
    definirRegioes([]);
    lista.forEach(function (pb) { opcao(pb[0], '', function () { st.problema = pb[0]; st.pistas = pb[1]; proximo(); }); });
  }
  /* passos a mais (configuráveis): cada um é uma lista; a escolha entra na descrição */
  var ultimo = function () { return st.passo >= ROTA.length - 1; };
  function passoExtra(x) {
    cabecalho(x.nome, x.dica || 'Escolha uma opção.'); definirRegioes([]);
    x.opcoes.forEach(function (op) { opcao(op, '', function () { st.extras[x.id] = op; if (ultimo()) { trilha(); fechamento(); } else proximo(); }); });
  }
  /* depois do último passo: a descrição pronta (com o serviço escolhido, se houver) */
  function fechamento() { cabecalho(st.servico ? st.servico.titulo : 'Descrição do pedido', st.servico ? 'Copie a descrição e abra o pedido; cole-a no formulário do serviço.' : 'Copie a descrição para o seu pedido.'); definirRegioes([]); final(); }
  function sugerido() {
    var pistas = String(st.pistas || '').split(' ').filter(Boolean), melhor = null, nota = 0;
    st.servicos.forEach(function (sv) { var t = semAcento(sv.titulo), n = 0; pistas.forEach(function (p, i) { if (t.indexOf(p) >= 0) n += 3 - Math.min(2, i) * 0.5; }); if (n > nota) { nota = n; melhor = sv; } });
    return melhor;
  }
  function descricao() {
    var d = st.disp, r = d ? (d.rede || {}) : {}, l = d ? (d.ligacao || {}) : {}, linhas = [];
    linhas.push('Local: ' + [nomeInstituto(), st.predio ? nomePredio(st.predio) : '', st.andar ? st.andar.nome : '', st.sala && !st.sala.inteiro ? st.sala.nome : ''].filter(Boolean).join(' › '));
    if (d) {
      linhas.push('Equipamento: ' + (INV.ROTULO[d.tipo] || d.tipo) + ' ' + d.nome + ([d.marca, d.modelo].filter(Boolean).length ? ' (' + [d.marca, d.modelo].filter(Boolean).join(' ') + ')' : ''));
      if (d.patrimonio) linhas.push('Patrimônio: ' + d.patrimonio);
      var rede = [r.hostname ? 'nome na rede ' + r.hostname : '', r.ip ? 'IP ' + r.ip : (r.dhcp ? 'IP por DHCP' : ''), r.mac ? 'MAC ' + r.mac : '', l.ponto ? 'ponto ' + l.ponto : '', l.switch ? 'switch ' + l.switch + (l.porta ? ' porta ' + l.porta : '') : ''].filter(Boolean);
      if (rede.length) linhas.push('Rede: ' + rede.join(', '));
    } else linhas.push('Equipamento: ' + (INV.ROTULO[st.tipo] || st.tipo || '—') + ' (ainda sem cadastro no mapa)');
    /* [354ª] "Verifique a coerência entre as etapas 5 ('Especificação') e 6 ('Serviço'). Pois, ao selecionar o Serviço, nem aparece na descrição
       gerada ao final dos 6 passos." — a descrição tinha só o problema: agora vai também o serviço escolhido, cada um com o nome do seu passo
       (o 5 é o QUE está acontecendo; o 6 é PARA QUAL serviço o pedido vai). */
    linhas.push((CFG.passos.espec || 'Especificação') + ' (problema): ' + st.problema);
    if (st.servico) linhas.push((CFG.passos.servico || 'Serviço') + ' (para onde vai o pedido): ' + st.servico.titulo);
    CFG.extras.forEach(function (x) { if (st.extras[x.id]) linhas.push(x.nome + ': ' + st.extras[x.id]); });
    if (st.outraPessoa) linhas.push('Pedido aberto em nome de: ' + st.outraPessoa);
    return linhas.join('\n');
  }
  function passoServico() {
    var com = CFG.usar.servico !== false && st.servicos.length;
    cabecalho(CFG.usar.servico !== false ? 'Qual serviço pedir?' : 'Descrição do pedido', com ? 'Para onde vai o pedido. Problema escolhido: “' + (st.problema || '—') + '” — o serviço mais provável para ele vem marcado.' : (CFG.usar.servico !== false ? 'Abra o assistente pela página de serviços para ver os serviços dela. A descrição já pode ser copiada.' : 'Copie a descrição para o seu pedido.'));
    definirRegioes([]);
    if (!com) { if (!ultimo()) proximo(); else final(); return; }
    var sug = sugerido(), ordem = st.servicos.slice().sort(function (a, b) { return (b === sug) - (a === sug); });
    ordem.forEach(function (sv) { opcao(sv.titulo, (sv === sug ? 'sugerido · ' : '') + sv.botao, function () { st.servico = sv; if (!ultimo()) proximo(); else { trilha(); final(); } }, null, sv === sug ? 'sugerido' : ''); });
  }
  function final() {
    var f = $('final'); f.hidden = false; f.textContent = ''; $('opcoes').hidden = !!st.servico || !st.servicos.length || CFG.usar.servico === false;
    if (st.servico) { $('titulo').textContent = st.servico.titulo; $('dica').textContent = 'Copie a descrição e abra o pedido; cole-a no formulário do serviço.'; }
    var ta = el('textarea', { id: 'descricao', spellcheck: 'false' }); ta.value = descricao();
    var aviso = el('span', { classe: 'miudo', id: 'copiado' });
    if (CFG.botoes.outraPessoa !== false) {
      var outra = el('input', { type: 'text', id: 'outra-pessoa', placeholder: 'nome de quem usa o equipamento (se não for você)', value: st.outraPessoa });
      outra.addEventListener('input', function () { st.outraPessoa = outra.value.trim(); ta.value = descricao(); });
      f.appendChild(el('label', { texto: 'Abrir chamado para outro usuário' })); f.appendChild(outra);
    }
    f.appendChild(el('label', { texto: 'Descrição do pedido' })); f.appendChild(ta);
    var linha = el('div', { classe: 'linha' });
    if (CFG.botoes.copiar !== false) linha.appendChild(el('button', { type: 'button', classe: 'principal', id: 'bt-copiar', texto: 'Copiar descrição', aoclick: function () {
      var ok = function () { aviso.textContent = 'Copiado.'; }; ta.select();
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(ta.value).then(ok, function () { try { document.execCommand('copy'); ok(); } catch (e) { aviso.textContent = 'Selecione e copie com Ctrl+C.'; } }); else { document.execCommand('copy'); ok(); } } catch (e) { aviso.textContent = 'Selecione e copie com Ctrl+C.'; }
    } }));
    if (st.servico && CFG.botoes.abrirServico !== false) linha.appendChild(el('a', { classe: 'principal', id: 'bt-abrir-servico', href: st.servico.url, target: '_blank', rel: 'noopener', texto: st.servico.botao || 'Solicitar serviço' }));
    if (st.servico && st.servicos.length > 1) linha.appendChild(el('button', { type: 'button', texto: 'Outro serviço', aoclick: function () { st.servico = null; ir('servico'); } }));
    linha.appendChild(aviso); f.appendChild(linha);
  }

  /* ---------- ⚙ mapa e inventário ---------- */
  function abrirDados() {
    st.dados = !st.dados; $('dados').hidden = !st.dados; $('opcoes').hidden = st.dados; if (st.dados) $('final').hidden = true;
    $('dados-resumo').textContent = 'Mapa: ' + (st.mapa.nome || '—') + ' (' + (st.mapa.modo || '') + ') — ' + predios().length + ' prédio(s), ' + (st.mapa.salas || []).length + ' sala(s) detectada(s). Inventário: ' + st.lista.length + ' equipamento(s), ' + st.lista.filter(function (d) { return isFinite(d.x); }).length + ' com lugar no mapa.';
    if (v && $('detalhe')) { $('detalhe').value = String(v.detalheAtual()); $('det-parado').checked = !!v.detalharParado; }
    if (!st.dados) ir(st.passo);
  }
  function lerArquivo(input, fn) { var f = input.files && input.files[0]; if (!f) return; var r = new FileReader(); r.onload = function () { try { fn(String(r.result), f.name); } catch (e) { $('dados-msg').textContent = 'Não deu para ler "' + f.name + '": ' + e.message; } input.value = ''; }; r.readAsText(f); }
  function usarMapa(ms, guardado) {
    st.mapa = ms; st.lista = juntarInventario(ms, guardado);
    if (v) { v.definirMapa(ms, true); v.definirDispositivos(st.lista); if (CFG.detalhe != null) v.definirDetalhe(CFG.detalhe); else v.definirNivel(5); }
  }
  var idMapaPadrao = function () { var id = 'if-' + (CFG.mapa === 'extremo' || CFG.mapa === 'completo' ? CFG.mapa : 'navegavel'); return (window.MAPAS_EMBUTIDOS342 || {})[id] ? id : 'if-navegavel'; };
  function mapaInicial() {
    if (CFG.institutos.length === 1) return carregarMapaEmb(CFG.institutos[0].mapa).then(function (ms) { st.inst = CFG.institutos[0]; return ms; }, function () { return (window.MAPAS_EMBUTIDOS342 || {})['if-navegavel'] || null; });
    var id = 'if-' + (CFG.mapa === 'extremo' || CFG.mapa === 'completo' ? CFG.mapa : 'navegavel');
    return carregarMapaEmb(id).then(function (ms) { return ms; }, function () { return (window.MAPAS_EMBUTIDOS342 || {})['if-navegavel'] || null; });
  }

  /* ---------- início ---------- */
  function iniciar() {
    try { v = new VL.Visualizador($('tela'), { semControles: true }); } catch (e) { v = null; }
    if (!v || v.semWebGL) { $('sem-webgl').hidden = false; v = null; }
    if (v) { v.aoQuadro = desenharRegioes; window.addEventListener('resize', function () { ir(st.passo); }); }
    $('bt-voltar').addEventListener('click', function () { if (st.dados) { abrirDados(); return; } if (passoId() === 'servico' && st.servico) { st.servico = null; ir('servico'); return; } var p = st.passo - 1; if (p >= 0 && ROTA[p].id === 'mesa' && (!st.posto || st.posto.itens.length < 2)) p--; if (p >= 0 && ROTA[p].id === 'predio' && st.sala && st.sala.inteiro && CFG.usar.salas === false) p--; if (p >= 0 && ROTA[p].id === 'servico' && !(CFG.usar.servico !== false && st.servicos.length) && st.passo > p) p--; if (p >= 0) ir(p); });
    $('bt-inicio').addEventListener('click', function () { st.outraPessoa = ''; ir(0); });
    $('bt-dados').addEventListener('click', abrirDados); $('bt-fecha-dados').addEventListener('click', abrirDados);
    $('bt-imp-mapa').addEventListener('click', function () { $('arq-mapa').click(); }); $('bt-imp-inv').addEventListener('click', function () { $('arq-inv').click(); });
    $('detalhe').addEventListener('input', function (e) { if (v) v.definirDetalhe(Number(e.target.value)); });
    $('det-parado').addEventListener('change', function (e) { if (v) { v.detalharParado = e.target.checked; v.pedirQuadro(); } });
    $('arq-mapa').addEventListener('change', function () { lerArquivo($('arq-mapa'), function (texto) {
      var o = JSON.parse(texto), ms = o && o.formato === 'catalogacao-mapa-simples' ? o : null;
      if (!ms && MS) { var m = o && Array.isArray(o.maps) ? o.maps[0] : (o && (o.walls || o.objects) ? o : null); if (m) ms = MS.gerar(m, { modo: 'navegavel', itens: o.items, inventario: true }); }
      if (!ms || !Array.isArray(ms.predios)) throw new Error('não é um mapa simples nem uma exportação do app com mapa');
      G.gravar('mapa-importado', ms); G.ler('inventario', []).then(function (inv) { usarMapa(ms, inv); st.dados = false; $('dados').hidden = true; ir(idx('instituto')); });
    }); });
    $('arq-inv').addEventListener('change', function () { lerArquivo($('arq-inv'), function (texto, nome) {
      var novos = /\.csv$/i.test(nome) || !/^\s*[\[{]/.test(texto) ? INV.deCsv(texto) : INV.deJSON(texto);
      G.gravar('inventario', novos); usarMapa(st.mapa, novos); $('dados-msg').textContent = novos.length + ' equipamento(s) lido(s) de "' + nome + '".'; st.dados = false; abrirDados();
    }); });
    $('bt-limpar').addEventListener('click', function () { if (!window.confirm('Voltar ao mapa que veio na extensão e apagar o inventário importado?')) return; G.gravar('mapa-importado', null); G.gravar('inventario', []); mapaInicial().then(function (ms) { usarMapa(ms, []); st.dados = false; $('dados').hidden = true; ir(0); }); });
    window.addEventListener('message', function (ev) {
      var m = ev.data; if (!m || typeof m !== 'object' || ev.source !== window.parent) return;
      if (embutido && m.rs343 === 'servicos' && Array.isArray(m.servicos)) { st.servicos = m.servicos.filter(function (s) { return s && s.titulo && /^https?:/i.test(String(s.url)); }).map(function (s) { return { titulo: String(s.titulo), botao: String(s.botao || 'Solicitar serviço'), url: String(s.url), resumo: String(s.resumo || '') }; }); st.pagina = String(m.pagina || ''); if (passoId() === 'servico') ir('servico'); }
      /* prévia dentro do app (🧩 Construtor de extensões): a configuração e o mapa chegam por mensagem e valem na hora */
      if (previa && m.rs349 === 'config') {
        aplicarConfig(m.config); ROTA = rota();
        if (m.mapa && m.mapa.formato === 'catalogacao-mapa-simples') usarMapa(m.mapa, []); else if (st.mapa) usarMapa(st.mapa, []);
        if (Array.isArray(m.servicos)) st.servicos = m.servicos;
        if (st.mapa) ir(m.passo != null ? m.passo : 0);
      }
    });
    window.addEventListener('keydown', function (e) { if (e.key === 'Escape' && embutido) try { window.parent.postMessage({ rs343: 'fechar' }, '*'); } catch (x) { /* sem pai */ } });
    var expor = function () { window.__assistente343 = { st: st, v: v, ir: ir, descricao: descricao, postosDa: postosDa, salasDe: salasDe, usarMapa: usarMapa, sugerido: sugerido, rota: function () { return ROTA.map(function (r) { return r.id; }); }, config: function () { return CFG; }, aplicarConfig: function (c) { aplicarConfig(c); ROTA = rota(); if (st.mapa) usarMapa(st.mapa, st.lista); ir(0); } }; };
    if (previa) { document.body.classList.add('previa350'); st.mapa = { predios: [], salas: [], nome: '' }; $('titulo').textContent = 'Prévia'; $('dica').textContent = 'Aguardando o mapa do app…'; expor(); try { window.parent.postMessage({ rs349: 'pronto' }, '*'); } catch (e) { /* sem pai */ } return; }
    Promise.all([G.ler('mapa-importado', null), G.ler('inventario', []), CFG.institutos.length > 1 ? Promise.resolve(null) : mapaInicial()]).then(function (r) {
      var ms = (CFG.institutos.length <= 1 && r[0] && r[0].formato === 'catalogacao-mapa-simples') ? r[0] : r[2];
      if (CFG.institutos.length > 1) { st.mapa = { predios: [], salas: [], nome: '' }; expor(); ir(0); try { if (embutido) window.parent.postMessage({ rs343: 'pronto' }, '*'); } catch (e) { /* sem pai */ } return; }
      if (!ms) { $('titulo').textContent = 'Sem mapa'; $('dica').textContent = 'A extensão veio sem o arquivo mapas/if-navegavel.js. Importe um mapa em ⚙.'; st.mapa = { predios: [], salas: [], nome: '' }; expor(); return; }
      usarMapa(ms, Array.isArray(r[1]) ? r[1] : []);
      ir(0);
      try { if (embutido) window.parent.postMessage({ rs343: 'pronto' }, '*'); } catch (e) { /* sem pai */ }
      expor();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
})();
