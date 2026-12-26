/* js/noticias-360.js — [360ª, lote F] DIÁRIO DO CATÁLOGO: O QUE É ADICIONADO VIRA NOTÍCIA — no jornal, na web dos PCs simulados (com atalho
 * na área de trabalho), no celular e no canal de notícias da TV (window.Noticias360).
 *
 * Pedido (verbatim): "Sobre o objeto 'Jornal (Diário do Catálogo — edição fictícia; dobrado, aberto ou pilha)', as coisas que são adicionadas
 * devem aparecer nas notícias de um jeito jornalístico. No sistema de pcs simulados do app, deve ser possível acessar as notícias e acontecimentos
 * da cidade fictícia ou cenário do app, um atalho na área de trabalho para a página na 'web' deve estar presente. No celular do app também.
 * Sobre as TVs do app, deve ter um canal de notícias que fala sobre os últimos acontecimentos e notícias rotineiras. Novas construções. Assim
 * como a notícia 'Laboratório de Física ganha máquina de Whimshurst' que está impressa no objeto do catálogo."
 *
 * Como funciona:
 *  • REDAÇÃO: cada objeto (Mapping.addObject) ou parede (Mapping.addWall) colocado PELA PESSOA (clique, tecla ou colar logo antes) entra na
 *    pauta; depois de ~6 s sem novidades a pauta vira UMA matéria: manchete no estilo de jornal ("Laboratório de Física ganha máquina de
 *    Wimshurst"), linha fina, texto com data, local (o nome da camada, ou o nome do mapa) e a fala de um morador fictício. Paredes viram
 *    "Construção avança…" e muitas peças juntas viram "Obra movimenta…". Objetos colocados por sistemas (veículos, NPCs, equipes de TV) não
 *    entram. As matérias ficam gravadas no próprio mapa (map.noticias360, até 80) — saem junto no exportar.
 *  • ROTINA: clima, energia, trânsito, cultura (as manchetes vivas do BroadcastManager), o "censo" do cenário e as notícias fixas do jornal
 *    (entre elas a do laboratório de física e a máquina de Wimshurst).
 *  • ONDE APARECE: jornal 'jornal-357' (capa e páginas com as últimas manchetes; nº da edição = matérias publicadas); site
 *    www.diariodocatalogo.com.br no navegador dos PCs simulados + ícone "📰 Diário do Catálogo" na área de trabalho (abre o site); app
 *    Notícias do celular (matérias completas); canal 2 da TV (TV Alvorada — agora o canal de notícias, com âncora, telão, tarja e letreiro,
 *    narrando cada matéria quando há alguém perto); rádios e TVs das emissoras (BroadcastManager) e o buscador.
 * Nomes de pessoas, jornal e emissora fictícios. JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const HOST = 'www.diariodocatalogo.com.br';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const mapasVivos = (m) => [m, window.View3D && View3D._map, window.MapView && MapView._map].filter((x, i, a) => x && a.indexOf(x) === i && (!m || x.id === m.id));
  const hash = (s) => { let h = 0; s = String(s); for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);
  const DIAS = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
  const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
  const dataLonga = (t) => { const d = new Date(t); return DIAS[d.getDay()] + ', ' + d.getDate() + ' de ' + MESES[d.getMonth()] + ' de ' + d.getFullYear(); };
  const hora = (t) => { const d = new Date(t); return String(d.getHours()).padStart(2, '0') + 'h' + String(d.getMinutes()).padStart(2, '0'); };

  /* ═════════════════════════ notícias fixas (rotina) ═════════════════════════ */
  const ROTINA = [
    ['Ciência', 'Laboratório de física ganha máquina de Wimshurst', 'Faíscas de 6 cm encantam os alunos na feira de ciências'],
    ['Tecnologia', 'Escola troca PCs antigos por minis de 1 litro', 'Computadores do tamanho de um livro gastam um terço da energia'],
    ['Cidade', 'Chuva de novembro enche os reservatórios', 'Represas chegam a 78 % e o racionamento está descartado'],
    ['Cultura', 'Biblioteca municipal amplia horário', 'Leitores poderão retirar livros até as 21 h nos dias úteis'],
    ['Esportes', 'Time da casa vence o clássico por 2 a 1', 'Gol nos acréscimos garante a vaga na semifinal'],
    ['Cultura', 'Feira de troca de livros reúne 3 mil pessoas', 'Organizadores já preparam a próxima edição para março'],
  ];
  const PESSOAS = ['Dona Marlene Couto, moradora há 20 anos', 'o técnico Josué Prado', 'a professora Lúcia Ramos', 'o estudante Caio Ferraz', 'a engenheira Telma Viana', 'seu Arlindo Moura, aposentado', 'a comerciante Rita Sales', 'o mestre de obras Valdir Nunes'];
  const FALAS = {
    Ciência: ['Agora dá para ver na prática o que só estava no livro', 'Os alunos não querem mais sair do laboratório'],
    Tecnologia: ['Ficou tudo mais rápido', 'Era uma pedida antiga da comunidade'],
    Cidade: ['Mudou a cara do bairro', 'Quem passa já para para olhar'],
    Obras: ['A obra está andando rápido', 'Estamos acompanhando cada parede que sobe'],
    Transporte: ['Nunca tinha visto um de perto', 'As crianças estão encantadas'],
    Casa: ['Ficou muito mais aconchegante', 'Fazia falta'],
    Cultura: ['A cidade precisava disso', 'Vou trazer a família'],
    Infraestrutura: ['Dá mais segurança para todo mundo', 'É o tipo de coisa que a gente só nota quando falta'],
    'Meio ambiente': ['Fica mais fresco e mais bonito', 'Cada planta conta'],
    Segurança: ['Agora dormimos mais tranquilos', 'Faz diferença'],
  };
  const MODELOS_TIT = {
    Ciência: ['{Local} ganha {obj}', 'Ciência na prática: {obj} chega a {local}', '{Obj} vira atração em {local}'],
    Tecnologia: ['{Local} recebe {obj}', 'Tecnologia: {obj} é instalado em {local}', '{Obj} entra em operação em {local}'],
    Cidade: ['{Obj} muda a paisagem de {local}', 'Cidade ganha {obj} em {local}', '{Local} recebe {obj}'],
    Obras: ['Obras avançam em {local}: chega {obj}', '{Local} ganha {obj}', 'Construção: {obj} toma forma em {local}'],
    Transporte: ['{Obj} pousa em {local}', 'Aviação: {obj} é a nova atração de {local}', '{Local} recebe {obj}'],
    Casa: ['{Local} renova a mobília com {obj}', 'Novidade em {local}: {obj}', '{Local} ganha {obj}'],
    Cultura: ['{Obj} estreia em {local}', 'Cultura: {local} ganha {obj}'],
    Infraestrutura: ['{Local} ganha {obj}', 'Infraestrutura: {obj} é instalado em {local}'],
    'Meio ambiente': ['Área verde cresce: {obj} em {local}', '{Local} fica mais verde com {obj}'],
    Segurança: ['Segurança reforçada: {local} ganha {obj}', '{Obj} protege {local}'],
  };
  const FRASE = {
    Ciência: 'A peça amplia as aulas práticas e deve ser usada em demonstrações abertas ao público.',
    Tecnologia: 'A instalação faz parte da modernização dos equipamentos do cenário.',
    Cidade: 'A novidade chamou a atenção de quem passava pelo local.',
    Obras: 'Segundo a equipe, a obra segue dentro do cronograma.',
    Transporte: 'Curiosos se reuniram para fotografar a aeronave.',
    Casa: 'A mudança deixou o ambiente mais prático para o dia a dia.',
    Cultura: 'A programação deve atrair visitantes nos próximos fins de semana.',
    Infraestrutura: 'A melhoria era aguardada pelos usuários do espaço.',
    'Meio ambiente': 'O plantio faz parte do esforço para ampliar as áreas verdes.',
    Segurança: 'O reforço atende a um pedido antigo dos frequentadores.',
  };
  /* [361ª] prédios, casas e torres têm manchetes próprias */
  const PREDIO361 = /^(predio|edificio|casa-|casa$|sobrado|arranha|torre|galpao|igreja|escola|hospital|shopping|condominio|od-predio|predio-)|predio|edificio/;
  const TIT_PREDIO361 = ['Novo prédio é erguido em {local}: {obj}', 'A cidade ganha mais um prédio — {obj} é inaugurado em {local}', 'Cidade cresce: {obj} muda o horizonte de {local}'];
  function secaoDe(tipo) {
    if (/^(aviao|helicoptero|dirigivel|onibus|carro|trem|locomotiva|vagao|bicicleta|moto|caminhao|barco)/.test(tipo)) return 'Transporte';
    if (/planta|jardim|vaso|grama|arvore|horta|flor/.test(tipo)) return 'Meio ambiente';
    const C = window.ObjCategorias, id = C && C.idDe ? C.idDe(tipo) : 'outros';
    return ({ fisica: 'Ciência', hardware: 'Tecnologia', redes: 'Tecnologia', escritorio: 'Tecnologia', telecom: 'Tecnologia', robotica: 'Tecnologia', cidade: 'Cidade', externa: 'Cidade', estrutura: 'Obras', mobiliario: 'Casa', copa: 'Casa', cultura: 'Cultura', eletrica: 'Infraestrutura', climatizacao: 'Infraestrutura', seguranca: 'Segurança' })[id] || 'Cidade';
  }
  /** nome do objeto para o texto: rótulo do modelo (curto) ou do tipo */
  function nomeObj(o, longo) {
    const D = window.ObjDet, def = D && D.REG && D.REG[o.tipo], m = def && def.modelos && def.modelos[o.modelo || def.padrao];
    let r = (m && m.rotulo) || (def && def.rotulo) || (window.Icons && ((Icons.LIBRARY && Icons.LIBRARY[o.tipo]) || (Icons.MAP_OBJECT_EXTRAS && Icons.MAP_OBJECT_EXTRAS[o.tipo]) || {}).label) || String(o.tipo || 'objeto').replace(/[-_]/g, ' ');
    if (!longo) r = r.split(/ \(| — | - /)[0];
    r = r.trim(); return r.charAt(0).toLowerCase() + r.slice(1);
  }
  function localDe(m, o) {
    const L = o && o.layerId && (m.layers || []).find((l) => l.id === o.layerId), n = L && (L.nome || L.name);
    if (n && !/^(camada|layer|padr[aã]o|default)\s*\d*$/i.test(n.trim())) return n.trim();
    const nm = (window.Mapping && Mapping.nomeExibicao ? (() => { try { return Mapping.nomeExibicao(m); } catch (e) { return ''; } })() : '') || m.nome || m.name;
    return nm ? String(nm).trim() : 'a cidade';
  }

  /* ═════════════════════════ redação (pauta → matéria) ═════════════════════════ */
  let ultInput = -1e9; ['pointerdown', 'keydown'].forEach((ev) => window.addEventListener(ev, () => { ultInput = performance.now(); }, true));
  const PAUTA = new Map();   /* mapa.id → { m, objs: [], paredes: [], t } */
  const ESTUDIO362 = /^(objdocs-|exp325|estudio|preview|previa|tmp-)/i;
  const IGNORA = /^(npc|pedestre|humanoide|texto|medida|cota|anotacao|cubo|forma-|seta-)/;
  function anotar(m, o, parede) {
    if (!m || !o || Noticias360.desligado) return; if (performance.now() - ultInput > 2500 && !Noticias360._forcar) return;
    /* [362ª] CORRIGIDO — "Ao excluir o banco atual, acaba por surgir um mapa chamado 'Estúdio'": as miniaturas/fotos da galeria montam um mapa
       de mentira ('Estúdio', id objdocs-estudio / exp325) com Mapping.addObject; logo depois de um clique isso entrava na pauta e o publicar()
       gravava esse mapa no banco (DB.saveMap). Mapas que não são do cenário (estúdio, prévias) ficam de fora. */
    if (ESTUDIO362.test(String(m.id || '')) || m._estudio || m.nome === 'Estúdio') return;
    if (!parede && (IGNORA.test(o.tipo || '') || o.temporario || o.temporarioPerseguicao || o.semNoticia)) return;
    let p = PAUTA.get(m.id); if (!p) { p = { m, objs: [], paredes: [] }; PAUTA.set(m.id, p); }
    p.m = m; (parede ? p.paredes : p.objs).push(o); clearTimeout(p.tm); p.tm = setTimeout(() => publicar(m.id), Noticias360.espera);
  }
  function estado(m) { if (!m.noticias360 || !Array.isArray(m.noticias360.itens)) m.noticias360 = { itens: [] }; return m.noticias360; }
  function redigir(m, objs, paredes) {
    const t = Date.now(), o0 = objs[0], ids = new Set((m.objects || []).map((x) => x.id));
    objs = objs.filter((o) => ids.has(o.id)); const pw = paredes.filter((w) => (m.walls || []).some((x) => x.id === w.id)); if (!objs.length && !pw.length) return null;
    const local = localDe(m, o0 || pw[0]), h = hash(t + ':' + (o0 ? o0.id : pw[0].id));
    const pessoa = PESSOAS[h % PESSOAS.length];
    let secao, tit, sub, corpo, tipos = [];
    if (pw.length && (!objs.length || pw.length >= objs.length)) {
      const comp = pw.reduce((s, w) => s + Math.hypot((w.x2 || 0) - (w.x1 || 0), (w.y2 || 0) - (w.y1 || 0)), 0);
      const antes361 = (m.walls || []).length - pw.length;   /* [361ª] "construções avançam": a obra que já existia ganha manchete própria */
      secao = 'Obras'; tit = objs.length ? 'Nova construção ganha forma em ' + local + ': ' + pw.length + ' parede' + (pw.length > 1 ? 's' : '') + ' e ' + objs.length + ' ite' + (objs.length > 1 ? 'ns' : 'm') : antes361 > 0 ? 'Construções avançam em ' + local + ': mais ' + pw.length + ' parede' + (pw.length > 1 ? 's' : '') + ' de pé — a obra já soma ' + (m.walls || []).length : 'Começa a construção em ' + local + ': ' + pw.length + ' parede' + (pw.length > 1 ? 's' : '') + ' erguida' + (pw.length > 1 ? 's' : '');
      sub = 'São ' + comp.toFixed(1).replace('.', ',') + ' m de paredes' + (pw[0].height ? ' com ' + (+pw[0].height).toFixed(2).replace('.', ',') + ' m de altura' : '') + (objs.length ? '; entre os itens, ' + nomeObj(objs[0]) : '');
      corpo = cap(local) + ', ' + dataLonga(t) + ' — A obra em ' + local + ' ganhou ritmo: ' + pw.length + ' parede' + (pw.length > 1 ? 's foram erguidas' : ' foi erguida') + ' (' + comp.toFixed(1).replace('.', ',') + ' m no total). ' + FRASE.Obras + ' "' + FALAS.Obras[h % 2] + '", disse ' + pessoa + '.';
      tipos = ['parede'];
    } else {
      const cont = {}; objs.forEach((o) => { cont[o.tipo] = (cont[o.tipo] || 0) + 1; }); tipos = Object.keys(cont).sort((a, b) => cont[b] - cont[a]);
      /* [374ª C] CORRIGIDO — item sem tipo (o "Novo Cubo" do 3D é uma malha própria, sem o.tipo) virava a chave "undefined" e o find() não achava
         nenhum item: TypeError ao redigir a notícia. Agora o tipo vazio conta como 'cubo' e o principal sempre existe. */
      objs.forEach((o) => { if (!o.tipo && cont.undefined) { cont.cubo = (cont.cubo || 0) + cont.undefined; delete cont.undefined; } }); tipos = Object.keys(cont).sort((a, b) => cont[b] - cont[a]);
      const princ = objs.find((o) => (o.tipo || 'cubo') === tipos[0]) || objs[0]; secao = secaoDe(princ.tipo || 'cubo');
      const nome = nomeObj(princ), n = objs.length, total = (m.objects || []).filter((x) => x.tipo === princ.tipo).length;
      if (n === 1 || tipos.length === 1) {
        const predio361 = PREDIO361.test(princ.tipo || ''); if (predio361) secao = 'Cidade';   /* [361ª] "um novo prédio adicionado na cidade fictícia" */
        const objTxt = n > 1 ? n + ' unidades de ' + nome : nome, modelos = predio361 ? TIT_PREDIO361 : (MODELOS_TIT[secao] || MODELOS_TIT.Cidade), mod = modelos[h % modelos.length];
        tit = mod.replace('{Local}', cap(local)).replace('{local}', local).replace('{Obj}', cap(objTxt)).replace('{obj}', objTxt);
        sub = cap(nomeObj(princ, true)) + (total > n ? '; agora são ' + total + ' no cenário' : '; é o primeiro do cenário');
      } else {
        secao = 'Obras'; tit = 'Obra movimenta ' + local + ': ' + n + ' novos itens chegam de uma vez';
        sub = 'Entre eles, ' + tipos.slice(0, 3).map((k) => nomeObj(objs.find((o) => o.tipo === k))).join(', ') + (tipos.length > 3 ? ' e mais ' + (tipos.length - 3) + ' tipos' : '');
      }
      corpo = cap(local) + ', ' + dataLonga(t) + ' — ' + cap(n > 1 ? n + ' itens chegaram' : nome + ' chegou') + ' a ' + local + ' nesta ' + DIAS[new Date(t).getDay()].replace('-feira', '') + '. ' + (FRASE[secao] || FRASE.Cidade) + ' "' + (FALAS[secao] || FALAS.Cidade)[h % 2] + '", disse ' + pessoa + '.';
    }
    return { id: 'n' + t.toString(36) + (h % 1296).toString(36), t, secao, tit, sub, corpo, local, tipos: tipos.slice(0, 6), n: objs.length, paredes: pw.length };
  }
  function publicar(mid) {
    const p = PAUTA.get(mid); if (!p) return null; PAUTA.delete(mid); clearTimeout(p.tm);
    const mat = redigir(p.m, p.objs, p.paredes); if (!mat) return null;
    mapasVivos(p.m).forEach((m) => { const e = estado(m); if (!e.itens.some((x) => x.id === mat.id)) { e.itens.unshift(mat); if (e.itens.length > 300) e.itens.length = 300;   /* [375ª J] eram 80: o arquivo das edições anteriores precisa delas */ } });
    clearTimeout(publicar._s); publicar._s = setTimeout(() => { try { if (window.DB && DB.saveMap) DB.saveMap(p.m); } catch (e) { /* ignora */ } }, 500);
    Noticias360._versao++; try { if (window.Utils && Utils.toast && Noticias360.avisar) Utils.toast('📰 Diário do Catálogo: ' + mat.tit, { duration: 3200 }); } catch (e) { /* ignora */ }
    return mat;
  }

  /* ═════════════════════════ leitura ═════════════════════════ */
  /** [361ª] "dia ensolarado etc.": o tempo de agora vira matéria de rotina (estado do céu + temperatura + hora) */
  function tempo361(m) {
    const W = window.WeatherEnvironmentSystem, TM = window.TimeManager; if (!W) return null;
    const est = W.estado || 'CLEAN', P = (W.PARAMS && W.PARAMS[est]) || {}, h = TM && TM.hora ? TM.hora() : 12, noite = h < 6 || h >= 18.5;
    let T = null; try { T = TM && TM.estado && TM.estado.temperatura != null ? TM.estado.temperatura : (TM && TM.temperaturaExterna ? TM.temperaturaExterna() : null); } catch (e) { T = null; }
    const tt = T != null && Number.isFinite(+T) ? Math.round(+T) + ' °C' : '', cid = localDe(m || {}, null);
    const tit = est === 'CLEAN' ? (noite ? 'Noite de céu limpo em ' + cid + (tt ? ': ' + tt : '') : 'Dia ensolarado em ' + cid + (tt ? ': termômetros marcam ' + tt : '')) : est === 'CLOUDY' ? 'Céu nublado em ' + cid + (tt ? ' e ' + tt : '') + ' — sem chuva por enquanto' : est === 'RAIN' ? 'Chuva em ' + cid + ': leve o guarda-chuva' + (tt ? ' (' + tt + ')' : '') : 'Alerta de tempestade em ' + cid + ': evite áreas abertas';
    const sub = est === 'CLEAN' ? (noite ? 'Boa noite para observar o céu; amanhã deve seguir firme' : 'Sol forte: use protetor e beba água') : est === 'CLOUDY' ? 'O sol aparece entre as nuvens ao longo do dia' : est === 'RAIN' ? 'Trânsito mais lento e calçadas escorregadias' : 'Ventos fortes e raios; a Defesa Civil pede atenção';
    return { id: 'tempo361', t: Date.now(), secao: 'Tempo', tit: tit.replace(/ em a /g, ' na '), sub, corpo: 'Boletim do tempo do Diário do Catálogo: ' + (P.rotulo || est) + (tt ? ', ' + tt : '') + ', ' + String(Math.floor(h)).padStart(2, '0') + 'h.', rotina: true };
  }
  function rotinaBM() { const f = Noticias360._bm0; let l = []; try { l = f ? (f.call(window.BroadcastManager, 12) || []) : []; } catch (e) { /* ignora */ } return l.filter((x) => x && x.titulo && !/^São \d+ horas/.test(x.titulo) && !/^Tempo:/.test(x.titulo)).map((x) => ({ id: 'bm' + hash(x.titulo), t: Date.now(), secao: x.tema ? cap(String(x.tema)) : 'Cidade', tit: x.titulo.replace(/^Tempo: /, 'Tempo: '), sub: x.fonte ? 'Fonte: ' + x.fonte : 'Boletim das emissoras da cidade', corpo: '', rotina: true })); }
  function censo(m) {
    const objs = m.objects || []; if (!objs.length) return null; const cont = {}; objs.forEach((o) => { const s = secaoDe(o.tipo); cont[s] = (cont[s] || 0) + 1; });
    const top = Object.keys(cont).sort((a, b) => cont[b] - cont[a]); const local = localDe(m, null);
    return { id: 'censo', t: Date.now(), secao: 'Cidade', tit: 'Censo do cenário: ' + cap(local) + ' tem ' + objs.length + ' itens catalogados e ' + (m.walls || []).length + ' paredes', sub: 'Destaque para ' + top.slice(0, 3).map((s) => s.toLowerCase() + ' (' + cont[s] + ')').join(', '), corpo: 'Levantamento do Diário do Catálogo com base no mapa de ' + local + '.', rotina: true };
  }
  /** matérias: as publicadas (mais novas primeiro) + censo + boletins vivos + as fixas */
  function lista(m, n, opc) {
    m = m || mapa(); opc = opc || {}; const pub = m && m.noticias360 && Array.isArray(m.noticias360.itens) ? m.noticias360.itens.slice() : [];
    if (opc.soNovas) return pub.slice(0, n || 10);
    const out = pub.slice(0, 20); const tp = tempo361(m); if (tp) out.push(tp); const c = m && censo(m); if (c) out.push(c); out.push(...rotinaBM()); ROTINA.forEach(([secao, tit, sub], i) => out.push({ id: 'fixa' + i, t: 0, secao, tit, sub, corpo: '', rotina: true }));
    return out.slice(0, n || 40);
  }
  const manchetes = (n) => lista(null, n || 12).map((x) => [x.tit, x.sub]);
  /* [375ª J] o jornal é diário (js/web-375.js): o número acompanha a data, e não a quantidade de matérias */
  const edicao = (m) => (window.Web375 ? Web375.numero(Date.now()) : 0) || 4357 + (((m || mapa()) && (m || mapa()).noticias360 && (m || mapa()).noticias360.itens.length) || 0);
  const versao = () => { const m = mapa(), it = m && m.noticias360 && m.noticias360.itens; return (it && it.length ? it.length + '-' + it[0].id : '0') + '-' + Noticias360._versao; };

  /* ═════════════════════════ site (navegador dos PCs) ═════════════════════════ */
  function paginaHTML() {
    if (window.Web375) return Web375.pagina(HOST, '/');   /* [375ª J] edições, seções e matérias com endereço próprio */
    const m = mapa(), L = lista(m, 30), t = Date.now(), cores = { Obras: '#b45309', Ciência: '#7c3aed', Tecnologia: '#0369a1', Cidade: '#0f766e', Transporte: '#1d4ed8', Casa: '#a16207', Cultura: '#be185d', Esportes: '#15803d', 'Meio ambiente': '#16a34a', Infraestrutura: '#475569', Segurança: '#b91c1c' };
    const tag = (s) => '<span style="font:700 10px Arial;letter-spacing:.06em;text-transform:uppercase;color:' + (cores[s] || '#334155') + '">' + esc(s) + '</span>';
    const [lead, ...resto] = L;
    let h = '<div class="pg" style="font-family:Georgia,serif;color:#111;background:#fbfaf6;padding:14px 18px">'
      + '<div style="text-align:center;border-bottom:3px double #111;padding-bottom:6px"><div style="font:700 34px Georgia,serif;letter-spacing:.02em">Diário do Catálogo</div><div style="font:12px Arial;color:#555">' + esc(dataLonga(t)) + ' · edição nº ' + edicao(m).toLocaleString('pt-BR') + ' · notícias de ' + esc(localDe(m || {}, null)) + ' (edição fictícia)</div></div>'
      + '<div style="font:12px Arial;margin:6px 0 10px;color:#333">' + ['Cidade', 'Obras', 'Ciência', 'Tecnologia', 'Transporte', 'Cultura', 'Esportes'].map((s) => '<b style="margin-right:12px;color:' + (cores[s] || '#333') + '">' + s + '</b>').join('') + '</div>';
    if (lead) h += '<div style="border-bottom:1px solid #ccc;padding-bottom:10px;margin-bottom:10px">' + tag(lead.secao) + '<h1 style="font:700 28px/1.15 Georgia,serif;margin:4px 0">' + esc(lead.tit) + '</h1><div style="font:italic 15px Georgia,serif;color:#444">' + esc(lead.sub) + '</div>' + (lead.corpo ? '<p style="font:14px/1.5 Georgia,serif">' + esc(lead.corpo) + '</p>' : '') + (lead.t ? '<div style="font:11px Arial;color:#777">Publicado às ' + hora(lead.t) + ' · Redação</div>' : '') + '</div>';
    h += '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:12px">' + resto.map((x) => '<div style="border-top:2px solid #111;padding-top:4px">' + tag(x.secao) + '<h3 style="font:700 16px/1.2 Georgia,serif;margin:3px 0">' + esc(x.tit) + '</h3><div style="font:13px Georgia,serif;color:#444">' + esc(x.sub) + '</div>' + (x.corpo ? '<p style="font:12.5px/1.45 Georgia,serif;margin:4px 0">' + esc(x.corpo) + '</p>' : '') + (x.t ? '<div style="font:10.5px Arial;color:#888">' + hora(x.t) + '</div>' : '') + '</div>').join('') + '</div>';
    return h + '<p style="font:11px Arial;color:#888;margin-top:14px">As matérias são escritas sozinhas a partir do que é colocado no cenário (objetos, paredes, construções). Pessoas e jornal fictícios.</p></div>';
  }
  function instalarSite() {
    const O = window.OSComum; if (!O || !O.registrarApp) return false;
    if (!instalarSite._app) { instalarSite._app = true; O.registrarApp('diario360', { titulo: 'Diário do Catálogo', icone: '📰', w: 860, h: 560, multi: true, render(c, j, extra, ctx) { c.innerHTML = '<p class="mut" style="padding:20px">Abrindo http://' + HOST + ' no Navegador…</p>'; setTimeout(() => { try { const x = j.el.querySelector('.x'); if (x) x.click(); } catch (e) { /* ignora */ } if (ctx && ctx.abrirApp) ctx.abrirApp('navegador', { url: 'http://' + HOST }); }, 30); } }); }
    return true;
  }

  /* ═════════════════════════ celular ═════════════════════════ */
  function instalarCelular() {
    const PO = window.PhoneOS; if (!PO || !PO.registrarApp) return false; if (instalarCelular._ok) return true; instalarCelular._ok = true;
    PO.registrarApp('noticias', { nome: 'Notícias', ic: '📰', cor: '#dc2626', padrao: true, mb: 9, desc: 'Diário do Catálogo: o que acontece no cenário e as manchetes das emissoras.', dados: true }, (S, b) => {
      const L = lista(null, 30);
      b.innerHTML = '<div style="text-align:center;font:700 20px Georgia,serif;border-bottom:2px solid #111;padding:4px 0 6px">Diário do Catálogo</div><div class="mut" style="text-align:center;font-size:11px;margin:2px 0 6px">' + esc(dataLonga(Date.now())) + ' · nº ' + edicao().toLocaleString('pt-BR') + '</div>'
        + L.map((x, i) => '<div class="news" data-n="' + i + '" style="cursor:pointer"><div style="font:700 10px Arial;color:#b91c1c;text-transform:uppercase">' + esc(x.secao) + (x.t ? ' · ' + hora(x.t) : '') + '</div><b>' + esc(x.tit) + '</b><div class="mut" style="font-size:12px">' + esc(x.sub) + '</div><div data-c style="display:none;font-size:12.5px;margin-top:4px">' + esc(x.corpo || 'Boletim de rotina.') + '</div></div>').join('');
      b.onclick = (e) => { const d = e.target.closest('[data-n]'); if (!d) return; const c = d.querySelector('[data-c]'); c.style.display = c.style.display === 'none' ? 'block' : 'none'; };
    });
    return true;
  }

  /* ═════════════════════════ BroadcastManager (rádios, TVs das emissoras, buscador) ═════════════════════════ */
  function instalarBM() {
    const BM = window.BroadcastManager; if (!BM || !BM.manchetes) return false; if (BM.manchetes._n360) return true;
    const m0 = BM.manchetes; Noticias360._bm0 = m0;
    BM.manchetes = function (n) { const nossas = lista(null, 6, { soNovas: true }).map((x) => ({ titulo: x.tit, tema: String(x.secao).toLowerCase(), fonte: 'Diário do Catálogo' })), base = m0.call(BM, 40) || []; return nossas.slice(0, 3).concat(base, nossas.slice(3)).slice(0, n || 5); };
    BM.manchetes._n360 = true; return true;
  }

  /* ═════════════════════════ canal de notícias (TV Alvorada, canal 2) ═════════════════════════ */
  const TV = { i: -1, t0: 0, falou: '', ult: 0 };
  function quebrar(g, t, w) { const out = []; let l = ''; String(t).split(' ').forEach((p) => { const x = l ? l + ' ' + p : p; if (g.measureText(x).width > w && l) { out.push(l); l = p; } else l = x; }); if (l) out.push(l); return out; }
  function pintarTv(g, w, h, t, o) {
    const L = lista(null, 14); if (!L.length) return; const dur = 11000;
    const idx = Math.floor(t / dur) % L.length, x = L[idx], k = w / 256;
    if (idx !== TV.i) { TV.i = idx; TV.t0 = t; narrar(x, o); }
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#0d2b5c'); gr.addColorStop(1, '#1d5aa8'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.06)'; for (let i = 0; i < 8; i++) g.fillRect(i * w / 8, 0, 1, h * 0.7);
    /* telão com a seção */
    const cor = { Obras: '#b45309', Ciência: '#7c3aed', Tecnologia: '#0369a1', Cidade: '#0f766e', Transporte: '#1d4ed8', Casa: '#a16207', Cultura: '#be185d', Esportes: '#15803d', 'Meio ambiente': '#16a34a' }[x.secao] || '#334155';
    g.fillStyle = cor; g.fillRect(w * 0.56, h * 0.1, w * 0.4, h * 0.36); g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(10 * k) + 'px Arial'; g.textAlign = 'center'; g.fillText(String(x.secao).toUpperCase(), w * 0.76, h * 0.2);
    g.font = Math.round(20 * k) + 'px Arial'; g.fillText({ Obras: '🏗', Ciência: '🔬', Tecnologia: '💻', Transporte: '✈', Casa: '🛋', Cultura: '🎭', Esportes: '⚽', 'Meio ambiente': '🌳' }[x.secao] || '📰', w * 0.76, h * 0.37); g.textAlign = 'left';
    /* âncora */
    const bob = Math.sin(t / 420) * 1.2 * k; g.fillStyle = '#1f2937'; g.fillRect(w * 0.14, h * 0.5, w * 0.3, h * 0.3); g.fillStyle = '#e8c9a8'; g.beginPath(); g.ellipse(w * 0.29, h * 0.38 + bob, 19 * k, 24 * k, 0, 0, 7); g.fill(); g.fillStyle = '#3a2a1e'; g.beginPath(); g.ellipse(w * 0.29, h * 0.31 + bob, 21 * k, 14 * k, 0, Math.PI, 0); g.fill();
    const fala = (t - TV.t0) < 7000 && Math.sin(t / 90) > 0; g.fillStyle = '#7a3b2e'; g.fillRect(w * 0.29 - 5 * k, h * 0.45 + bob, 10 * k, fala ? 3 * k : 1.2 * k);
    g.fillStyle = '#5b4636'; g.fillRect(0, h * 0.62, w, h * 0.06);   /* bancada */
    /* tarja (lower third) */
    g.fillStyle = 'rgba(255,255,255,.95)'; g.fillRect(0, h * 0.66, w, h * 0.2); g.fillStyle = '#c62828'; g.fillRect(0, h * 0.66, w * 0.24, h * 0.06); g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(8 * k) + 'px Arial'; g.fillText('AO VIVO', 5 * k, h * 0.705);
    g.fillStyle = '#0d2b5c'; g.font = 'bold ' + Math.round(10.5 * k) + 'px Arial'; quebrar(g, x.tit, w - 12 * k).slice(0, 2).forEach((l, i) => g.fillText(l, 6 * k, h * 0.765 + i * 12 * k));
    g.fillStyle = '#334155'; g.font = Math.round(7.5 * k) + 'px Arial'; g.fillText(String(x.sub).slice(0, 70), 6 * k, h * 0.85);
    /* letreiro */
    g.fillStyle = '#0d2b5c'; g.fillRect(0, h * 0.88, w, h * 0.12); g.fillStyle = '#fde68a'; g.font = 'bold ' + Math.round(8 * k) + 'px Arial';
    const tx = L.map((y) => y.tit).join('   •   ') + '   •   ', tw = g.measureText(tx).width, off = (t / 22) % tw; g.fillText(tx, w - off, h * 0.96); g.fillText(tx, w - off + tw, h * 0.96);
    g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(8 * k) + 'px Arial'; g.fillText('TV ALVORADA · NOTÍCIAS', 6 * k, 12 * k); const d = new Date(); g.textAlign = 'right'; g.fillText(String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'), w - 6 * k, 12 * k); g.textAlign = 'left';
  }
  function narrar(x, o) {
    if (!Noticias360.narrar || !x || !window.speechSynthesis) return; const agora = performance.now(); if (agora - TV.ult < 4000) return;
    const V = window.View3D, cam = V && V._camera; if (!cam || !o) return; const d = Math.hypot(o.x - cam.x, o.y - cam.z); const vol = ((o.volume != null ? +o.volume : 12) / 20) * Math.max(0, 1 - d / 7); if (vol < 0.05) return;
    try { if (speechSynthesis.speaking && TV.falou) return; const u = new SpeechSynthesisUtterance(x.tit + '. ' + (x.sub || '')); u.lang = 'pt-BR'; u.rate = 1.03; u.volume = Math.min(1, vol); TV.falou = x.id; TV.ult = agora; u.onend = () => { TV.falou = ''; }; speechSynthesis.speak(u); } catch (e) { /* ignora */ }
  }

  /* ═════════════════════════ ganchos ═════════════════════════ */
  function ganchos() {
    const M = window.Mapping; if (!M || !M.addObject || !M.addWall) return false; if (M._not360) return true; M._not360 = true;
    const ao = M.addObject.bind(M); M.addObject = function (...a) { const o = ao(...a); try { if (o && !(a[4] && a[4]._semNoticia)) anotar(a[0], o, false); } catch (e) { /* ignora */ } return o; };
    const aw = M.addWall.bind(M); M.addWall = function (...a) { const w = aw(...a); try { if (w) anotar(a[0], w, true); } catch (e) { /* ignora */ } return w; };
    return true;
  }
  const Noticias360 = window.Noticias360 = { HOST, espera: 6000, narrar: true, avisar: true, desligado: false, _versao: 0, _forcar: false, lista, manchetes, edicao, versao, paginaHTML, pintarTv, publicar, redigir, anotar, secaoDe, nomeObj, localDe, PAUTA, ROTINA, pendentes: () => [...PAUTA.keys()], publicarTudo: () => [...PAUTA.keys()].map(publicar) };
  (function tentar(n) { const r = [ganchos(), instalarSite(), instalarCelular(), instalarBM()]; if (r.some((x) => !x) && n < 150) setTimeout(() => tentar(n + 1), 400); })(0);
})();
