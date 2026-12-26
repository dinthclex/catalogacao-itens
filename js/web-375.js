/* =====================================================================================================================
 * js/web-375.js — [375ª J] SITES DA INTERNET SIMULADA: BUSCADOR, ENCICLOPÉDIA, AJUDA, DIÁRIO DO CATÁLOGO E NOTÍCIAS (window.Web375)
 *
 * Pedido (trechos literais):
 *  • "no buscador, ao se fazer uma pesuisa, os resultados devem ter links. Do mesmo jeito que é apresentado cada resultado nas buscas dos
 *    buscadores de verdade."
 *  • "Na 'Enciclopédia' (wiki.exemplo.org), todos os modos estudo devem aparecer."
 *  • "O 'Diário do Catálogo' e as 'Notícias' são os informativos das reportagens do app. Certifique-se de que os repórteres coletam notícias e
 *    colocam ali. Verifique se está tudo conciliado com a 'Imprensa'."
 *  • "Sobre o 'Diário do catálogo' (www.diariodocatalogo.com.br), deve ter edições e ser possíveis acessar as edições anteriores."
 *  • "Os links (Cidade, Obras, Ciência, Tecnologia, Transporte, Cultura e Esportes) devem ser funcionais."
 *
 * Causas: o buscador só mostrava a resposta do interpretador e trechos sem endereço; a Enciclopédia tinha seis verbetes fixos; o Diário era uma
 * página só, com as seções em texto comum; "Notícias" era um texto parado; e as equipes da Imprensa (od-jornalismo.js) só escreviam no painel
 * e nas manchetes das emissoras — nenhuma cobertura virava matéria.
 *
 * Como funciona: Web375.pagina(host, caminho, params) devolve o HTML da página. Usada pelo navegador dos PCs, pela janela do Diário e pelo
 * buscador do celular. O jornal é diário: a edição de um dia junta as matérias do cenário daquele dia com a pauta fixa do dia (sempre a mesma
 * para a mesma data). Web375.nota/cobertura recebem o que a Imprensa apura. JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.Web375) return;
  const H = { busca: 'www.buscador.com', wiki: 'wiki.exemplo.org', ajuda: 'ajuda.catalogo.com.br', dc: 'www.diariodocatalogo.com.br', nt: 'noticias.exemplo.com.br' };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const sem = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), slug = (s) => sem(s).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const hash = (s) => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const N = () => window.Noticias360, corta = (s, n) => (s.length > n ? s.slice(0, n).replace(/\s+\S*$/, '') + '…' : s), enc = encodeURIComponent;
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;

  /* ═════════════════════════ Diário do Catálogo ═════════════════════════ */
  const SECOES = ['Cidade', 'Obras', 'Ciência', 'Tecnologia', 'Transporte', 'Cultura', 'Esportes'];
  const DE = { Tempo: 'Cidade', Segurança: 'Cidade', 'Meio ambiente': 'Cidade', Casa: 'Cidade', Infraestrutura: 'Obras' };
  const secaoDe = (s) => (SECOES.includes(s) ? s : DE[s] || 'Cidade');
  const COR = { Obras: '#b45309', Ciência: '#7c3aed', Tecnologia: '#0369a1', Cidade: '#0f766e', Transporte: '#1d4ed8', Casa: '#a16207', Cultura: '#be185d', Esportes: '#15803d', 'Meio ambiente': '#16a34a', Infraestrutura: '#475569', Segurança: '#b91c1c' };
  /* pauta fixa (fictícia): cada edição leva uma matéria de cada seção, escolhida pela data */
  const PAUTA = {
    Cidade: [
      ['Chuva de novembro enche os reservatórios', 'Represas chegam a 78 % e o racionamento está descartado', 'O volume subiu onze pontos em quatro semanas, segundo a companhia de águas. A recomendação de reaproveitar a água da lavagem continua valendo.'],
      ['Praça central ganha bancos à sombra', 'Moradores escolheram os pontos em consulta pública', 'Foram plantadas doze mudas ao lado dos assentos. Até que elas cresçam, toldos claros protegem quem espera o ônibus.'],
      ['Coleta seletiva passa a duas vezes por semana', 'Vidro e papel terão dias diferentes a partir de segunda', 'A mudança evita que cacos rasguem os fardos de papelão. O calendário novo está afixado nas lixeiras dos prédios.'],
      ['Feira noturna atrai famílias ao calçadão', 'Barracas funcionam até as 22 h às sextas', 'Quem abriu a primeira edição foi a dona de uma barraca de pastel com trinta anos de rua. O trânsito é desviado pela avenida paralela.'],
      ['Lâmpadas de LED chegam ao último bairro', 'Consumo da iluminação pública cai quase pela metade', 'As luminárias antigas de vapor de sódio foram desmontadas e separadas para reciclagem.'],
    ],
    Obras: [
      ['Ponte do parque reabre depois de reforço', 'Vigas receberam novas chapas e pintura contra ferrugem', 'A travessia ficou fechada por cinco semanas. O teste de carga usou dois caminhões-pipa cheios, sem deformação permanente.'],
      ['Reforma do telhado da escola termina antes das aulas', 'Telhas trocadas e calhas maiores acabam com as goteiras', 'O mestre de obras contou que a inclinação foi corrigida em dois graus, o bastante para a água não voltar por baixo das telhas.'],
      ['Calçadas da avenida ganham piso tátil', 'Faixas de alerta e direção ligam o terminal à biblioteca', 'O trajeto foi percorrido antes por um grupo de pessoas cegas, que pediu a troca de dois postes de lugar.'],
      ['Fundação do novo ginásio é concretada de madrugada', 'Horário evitou o calor, que apressa a cura do concreto', 'Foram vinte e quatro viagens de betoneira. A estrutura só recebe carga depois de vinte e oito dias.'],
    ],
    Ciência: [
      ['Laboratório de física ganha máquina de Wimshurst', 'Faíscas de 6 cm encantam os alunos na feira de ciências', 'Dois discos girando em sentidos opostos separam cargas elétricas por indução. As faíscas saltam entre as esferas quando a tensão vence a resistência do ar.'],
      ['Alunos medem a altura da caixa-d’água pela sombra', 'Método de semelhança de triângulos erra por 12 centímetros', 'A turma fincou uma vareta de um metro, mediu as duas sombras na mesma hora e fez a regra de três. A conferência foi feita com trena a laser.'],
      ['Clube de astronomia observa as luas de Júpiter', 'Quatro pontos alinhados aparecem até com luneta simples', 'O grupo desenhou a posição das luas em três noites seguidas e comparou com as anotações de Galileu, de 1610.'],
      ['Horta da escola vira aula sobre o solo', 'Minhocas, composto e pH entram na lição', 'Canteiros com e sem cobertura de palha foram comparados. O coberto precisou de metade da rega.'],
    ],
    Tecnologia: [
      ['Escola troca PCs antigos por minis de 1 litro', 'Computadores do tamanho de um livro gastam um terço da energia', 'As máquinas aposentadas foram desmontadas em aula: os alunos separaram memórias, discos e fontes para reaproveitar o que ainda funciona.'],
      ['Biblioteca passa a guardar cópias em dois lugares', 'Regra das três cópias evita perda do acervo digital', 'Um disco externo fica na sala do servidor e outro num prédio vizinho. A restauração é testada todo mês.'],
      ['Oficina ensina a crimpar cabo de rede', 'Conectores RJ45 e a ordem das cores ocupam a manhã de sábado', 'Cada participante montou um cabo e conferiu os oito fios no testador. O limite de 100 metros por canal foi explicado com um cabo de verdade estendido na quadra.'],
      ['Relógio de ponto antigo volta a funcionar', 'Conserto custou uma engrenagem impressa em 3D', 'A peça original tinha perdido quatro dentes. O desenho foi refeito com paquímetro e impresso em náilon.'],
    ],
    Transporte: [
      ['Ônibus ganha faixa exclusiva no horário de pico', 'Viagem até o centro fica nove minutos mais curta', 'A pintura vale das 6 h às 9 h e das 17 h às 20 h. Táxis com passageiro também podem usar.'],
      ['Trem turístico faz viagem de teste', 'Locomotiva restaurada puxa três vagões de madeira', 'O maquinista aposentado que ajudou na restauração acompanhou o percurso na cabine.'],
      ['Ciclovia liga o parque à estação', 'Trecho de 2,4 quilômetros tem bicicletário coberto', 'Os suportes prendem o quadro da bicicleta, e não só a roda, a pedido dos usuários.'],
      ['Pista do aeródromo recebe pintura nova', 'Marcas da cabeceira voltam a ser vistas à noite', 'A tinta leva microesferas de vidro, que devolvem a luz dos faróis do avião.'],
    ],
    Cultura: [
      ['Biblioteca municipal amplia horário', 'Leitores poderão retirar livros até as 21 h nos dias úteis', 'A sala infantil também abre aos sábados, com contação de histórias às 10 h.'],
      ['Feira de troca de livros reúne 3 mil pessoas', 'Organizadores já preparam a próxima edição para março', 'Os títulos que sobraram foram para as salas de espera dos postos de saúde.'],
      ['Cineclube exibe filmes com projetor de película', 'Sessão termina com visita à cabine', 'O público viu como a cruz de Malta segura cada quadro parado por um instante na frente da luz.'],
      ['Coral da igreja comemora 40 anos', 'Concerto teve a primeira partitura do grupo', 'A folha, copiada à mão, foi encontrada dentro do banco do órgão.'],
    ],
    Esportes: [
      ['Time da casa vence o clássico por 2 a 1', 'Gol nos acréscimos garante a vaga na semifinal', 'O empate parecia certo quando o lateral cruzou da linha de fundo. O zagueiro, que nunca tinha marcado, completou de cabeça.'],
      ['Corrida de rua tem recorde de inscritos', 'Percurso de 5 quilômetros passa pela ponte reformada', 'A última colocada, de 78 anos, foi recebida pela banda da escola.'],
      ['Equipe de vôlei treina com rede nova', 'Ginásio provisório recebe o campeonato entre bairros', 'As partidas são às quartas, com entrada franca e arrecadação de alimentos.'],
      ['Torneio de xadrez termina em empate triplo', 'Desempate será na praça, com relógio de corda', 'A mais nova da mesa final tem onze anos e aprendeu a jogar com o avô.'],
    ],
  };
  const D1 = 864e5, dia0 = (t) => { const d = new Date(t); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12); };
  const chDia = (t) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const deCh = (s) => { const m = /^(\d{4})-(\d\d)-(\d\d)$/.exec(s || ''); return m ? +new Date(+m[1], +m[2] - 1, +m[3], 12) : null; };
  const numero = (t) => Math.max(1, 4357 + Math.round((+dia0(t) - +new Date(2026, 11, 18, 12)) / D1));
  const longa = (t) => new Date(t).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }), hhmm = (t) => new Date(t).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const publicadas = () => { const m = mapa(), l = m && m.noticias360 && m.noticias360.itens; return Array.isArray(l) ? l : []; };
  /** a edição de um dia: matérias do cenário daquele dia + (só hoje) boletins vivos + a pauta fixa da data */
  function edicaoDe(t) {
    const c = chDia(t), hoje = c === chDia(Date.now()), vivos = [], l = publicadas().filter((x) => chDia(x.t) === c);
    if (hoje && N()) vivos.push(...N().lista(null, 60).filter((x) => x.rotina && !/^fixa/.test(x.id)).map((x) => Object.assign({}, x, { id: 'hoje-' + x.id })));
    const nd = Math.round(+dia0(t) / D1); SECOES.map((s, k) => (nd + k) % SECOES.length).forEach((k) => { const s = SECOES[k], P = PAUTA[s], i = (nd + k * 3 + (hash(s) % 5)) % P.length, [tit, sub, corpo] = P[i]; l.push({ id: 'p-' + c + '-' + k, t: +dia0(t) - 6 * 36e5 + k * 7e5, secao: s, tit, sub, corpo, rotina: true, fixa: true }); });
    return l.concat(vivos);
  }
  function acharMateria(id) { const m = /^p-(\d{4}-\d\d-\d\d)-/.exec(id); if (m) { const t = deCh(m[1]); return t && edicaoDe(t).find((x) => x.id === id); } return publicadas().find((x) => x.id === id) || edicaoDe(Date.now()).find((x) => x.id === id) || null; }
  const U = { dc: (c) => 'http://' + H.dc + (c || '/'), ed: (t) => U.dc('/edicao/' + chDia(t)), mat: (x) => U.dc('/materia/' + enc(x.id)), sec: (s) => U.dc('/secao/' + slug(s)) };
  const CSSDC = '<style>.dc375{font:15px/1.5 Georgia,serif;color:#141414;background:#fbfaf6;padding:14px 22px 30px;min-height:100%;box-sizing:border-box}.dc375 a{color:inherit;text-decoration:none;cursor:pointer}.dc375 a:hover{text-decoration:underline}.dc375 .tp{text-align:center;border-bottom:3px double #141414;padding-bottom:6px}.dc375 .tp>a{font:700 36px Georgia,serif}.dc375 .tp div,.dc375 .m{font:12px Arial,sans-serif;color:#5b5b5b}'
    + '.dc375 nav{display:flex;flex-wrap:wrap;gap:2px;align-items:center;border-bottom:1px solid #bbb;margin-bottom:14px;font:13px Arial,sans-serif}.dc375 nav a{padding:7px 10px;font-weight:700;border-bottom:3px solid transparent}.dc375 nav a:hover{background:#efece2;text-decoration:none}.dc375 nav a.on{border-color:currentColor;background:#f1eee4}.dc375 .s{font:700 12px Arial,sans-serif}.dc375 h1{font:700 30px/1.15 Georgia,serif;margin:3px 0 6px}.dc375 h2{font:700 22px Georgia,serif;margin:16px 0 8px}.dc375 h3{font:700 17px/1.22 Georgia,serif;margin:2px 0 4px}.dc375 .sub{font-size:16px;color:#444}'
    + '.dc375 .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(235px,1fr));gap:16px}.dc375 .g>div{border-top:2px solid #141414;padding-top:5px}.dc375 .g p{font-size:13.5px;margin:0;color:#444}.dc375 .av{background:#b91c1c;color:#fff;padding:1px 6px;border-radius:3px;font:700 11px Arial,sans-serif}.dc375 .ef{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;font:13px Arial,sans-serif;margin:18px 0 0;border-top:1px solid #bbb;padding-top:10px}.dc375 .ef a,.dc375 .lk{color:#1a4fd6}.dc375 .ar{display:grid;grid-template-columns:120px 1fr;gap:4px 16px;padding:8px 0;border-bottom:1px solid #ddd}</style>';
  const tag = (x) => '<a class="s" href="' + U.sec(secaoDe(x.secao)) + '" style="color:' + (COR[x.secao] || '#334155') + '">' + esc(x.secao) + '</a>' + (x.status === 'aoVivo' ? ' <span class="av">ao vivo</span>' : '');
  const assina = (x) => (x.autor ? esc(x.autor) + ' · ' : x.imprensa ? 'Redação · ' : '') + (x.t ? new Date(x.t).toLocaleDateString('pt-BR') + ', ' + hhmm(x.t) : '');
  const cartao = (x) => '<div>' + tag(x) + '<h3><a href="' + U.mat(x) + '">' + esc(x.tit) + '</a></h3><p>' + esc(x.sub) + '</p><div class="m">' + assina(x) + '</div></div>';
  function molduraDC(t, sec, miolo) {
    return CSSDC + '<div class="dc375"><div class="tp"><a href="' + U.dc() + '">Diário do Catálogo</a><div>' + esc(longa(t)) + ' · edição nº ' + numero(t).toLocaleString('pt-BR') + ' · <a class="lk" href="' + U.dc('/edicoes') + '">edições anteriores</a></div></div>'
      + '<nav>' + SECOES.map((s) => '<a href="' + U.sec(s) + '" class="' + (sec === s ? 'on' : '') + '" style="color:' + COR[s] + '">' + s + '</a>').join('') + '</nav>' + miolo + '</div>';
  }
  function paginaDC(cam) {
    const agora = Date.now(); let m;
    if ((m = /^\/secao\/([^/]+)/.exec(cam))) {
      const s = SECOES.find((x) => slug(x) === m[1]); if (!s) return null; const vistos = new Set(), l = [];
      for (let k = 0; k < 14; k++) edicaoDe(agora - k * D1).forEach((x) => { if (secaoDe(x.secao) === s && !vistos.has(x.tit)) { vistos.add(x.tit); l.push(x); } });
      publicadas().forEach((x) => { if (secaoDe(x.secao) === s && !vistos.has(x.tit)) { vistos.add(x.tit); l.push(x); } }); return molduraDC(agora, s, '<h2>' + s + '</h2><div class="g">' + l.map(cartao).join('') + '</div>');
    }
    if ((m = /^\/materia\/([^/]+)/.exec(cam))) {
      const x = acharMateria(decodeURIComponent(m[1])); if (!x) return molduraDC(agora, '', '<h2>Matéria não encontrada</h2><p>Ela pode ser de outro mapa ou já ter saído do arquivo.</p>');
      const ed = x.t || agora, rel = edicaoDe(ed).filter((y) => y.id !== x.id).sort((a, b) => (secaoDe(b.secao) === secaoDe(x.secao)) - (secaoDe(a.secao) === secaoDe(x.secao))).slice(0, 3);
      return molduraDC(ed, secaoDe(x.secao), '<div style="max-width:720px">' + tag(x) + '<h1>' + esc(x.tit) + '</h1><div class="sub">' + esc(x.sub) + '</div><div class="m" style="margin:8px 0 12px">' + assina(x) + (x.emissora ? ' · com imagens de ' + esc(x.emissora) : '') + '</div>' + String(x.corpo || x.sub).split('\n').map((p) => '<p>' + esc(p) + '</p>').join('')
        + (x.linha && x.linha.length ? '<h2>Como foi a cobertura</h2>' + x.linha.map((q) => '<div class="ar"><span class="m">' + hhmm(q.t) + '</span><span>' + esc(q.txt) + '</span></div>').join('') : '') + '</div><h2>Leia também</h2><div class="g">' + rel.map(cartao).join('') + '</div><div class="ef"><a href="' + U.ed(ed) + '">Ver a edição deste dia</a></div>');
    }
    if (/^\/edicoes/.test(cam)) {
      const dias = new Set(); for (let k = 0; k < 30; k++) dias.add(chDia(agora - k * D1)); publicadas().forEach((x) => dias.add(chDia(x.t))); let mes = '';
      return molduraDC(agora, '', '<h2>Edições anteriores</h2>' + [...dias].sort().reverse().map((c) => { const t = deCh(c), l = edicaoDe(t), n = l.filter((x) => !x.rotina).length, mm = new Date(t).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' }), h = mm !== mes ? '<h3 style="margin-top:16px">' + esc(mm.charAt(0).toUpperCase() + mm.slice(1)) + '</h3>' : ''; mes = mm; return h + '<div class="ar"><a class="lk" href="' + U.ed(t) + '">' + new Date(t).toLocaleDateString('pt-BR') + '<br><span class="m">nº ' + numero(t).toLocaleString('pt-BR') + '</span></a><span><a href="' + U.ed(t) + '"><b>' + esc(l[0].tit) + '</b></a><br><span class="m">' + l.length + ' matérias' + (n ? ', ' + n + ' do seu cenário' : '') + '</span></span></div>'; }).join(''));
    }
    m = /^\/edicao\/([\d-]+)/.exec(cam); const t = m ? deCh(m[1]) : agora; if (!t || (cam !== '/' && cam && !m)) return null; const hoje = chDia(t) === chDia(agora);
    if (t > agora && !hoje) return molduraDC(agora, '', '<h2>Esta edição ainda não saiu</h2><p><a class="lk" href="' + U.dc() + '">Ler a de hoje</a></p>');
    const [lead, ...r] = edicaoDe(t);
    return molduraDC(t, '', '<div style="border-bottom:1px solid #bbb;padding-bottom:12px;margin-bottom:14px">' + tag(lead) + '<h1><a href="' + U.mat(lead) + '">' + esc(lead.tit) + '</a></h1><div class="sub">' + esc(lead.sub) + '</div>' + (lead.corpo ? '<p style="margin:8px 0">' + esc(corta(lead.corpo, 420)) + '</p>' : '') + '<div class="m">' + assina(lead) + '</div></div><div class="g">' + r.map(cartao).join('') + '</div>'
      + '<div class="ef"><a href="' + U.ed(t - D1) + '">← Edição de ' + new Date(t - D1).toLocaleDateString('pt-BR') + '</a><a href="' + U.dc('/edicoes') + '">Todas as edições</a>' + (hoje ? '<span></span>' : '<a href="' + (chDia(t + D1) === chDia(agora) ? U.dc() : U.ed(t + D1)) + '">Edição de ' + new Date(t + D1).toLocaleDateString('pt-BR') + ' →</a>') + '</div><p class="m">Jornal e personagens fictícios. O que você constrói e o que a Imprensa cobre no cenário viram matérias.</p>');
  }

  /* ═════════════════════════ Notícias (portal: Imprensa ao vivo + Diário) ═════════════════════════ */
  function paginaNT(cam) {
    const J = window.Jornalismo, vivas = J && J.equipes ? J.equipes.filter((q) => q.fase === 'aoVivo' || q.fase === 'montando') : [], m = /^\/(imprensa|cenario)/.exec(cam), l = edicaoDe(Date.now()).concat(publicadas().filter((x) => chDia(x.t) !== chDia(Date.now()))), f = m ? l.filter((x) => (m[1] === 'imprensa' ? x.imprensa : !x.rotina)) : l;
    const emp = J && J.empresas && mapa() ? J.empresas(mapa()) : [];
    return '<style>.nt375{font:14px/1.5 system-ui,sans-serif;padding:0 0 26px;background:#fff;color:#1b2230;min-height:100%}.nt375 .tp{background:#b3261e;color:#fff;padding:12px 22px;display:flex;gap:18px;align-items:center;flex-wrap:wrap}.nt375 .tp b{font-size:23px}.nt375 .tp a{color:#fff;text-decoration:none;font-weight:600;padding:4px 8px;border-radius:5px}.nt375 .tp a:hover,.nt375 .tp a.on{background:rgba(0,0,0,.22)}.nt375 .c{padding:6px 22px}.nt375 .i{padding:12px 0;border-bottom:1px solid #e4e7ec}.nt375 .i a{color:#1b2230;text-decoration:none;font:600 18px/1.3 system-ui,sans-serif}.nt375 .i a:hover{color:#b3261e;text-decoration:underline}.nt375 .m{color:#647084;font-size:12.5px}.nt375 .v{background:#fdecea;border-radius:8px;padding:10px 14px;margin:12px 0}.nt375 .v b::before{content:"●";color:#d11;margin-right:6px}</style>'
      + '<div class="nt375"><div class="tp"><b>Notícias</b><a class="' + (m ? '' : 'on') + '" href="http://' + H.nt + '/">Últimas</a><a class="' + (m && m[1] === 'imprensa' ? 'on' : '') + '" href="http://' + H.nt + '/imprensa">Reportagens da Imprensa</a><a class="' + (m && m[1] === 'cenario' ? 'on' : '') + '" href="http://' + H.nt + '/cenario">No seu cenário</a><a href="' + U.dc() + '">Diário do Catálogo</a></div><div class="c">'
      + (vivas.length ? '<div class="v">' + vivas.map((q) => '<div><b>' + (q.fase === 'aoVivo' ? 'Ao vivo' : 'Entrando ao vivo') + '</b>: ' + esc(q.nome) + ' — ' + esc(q.titulo) + '</div>').join('') + '</div>' : '')
      + (f.slice(0, 30).map((x) => '<div class="i"><a href="' + U.mat(x) + '">' + esc(x.tit) + '</a><div>' + esc(x.sub) + '</div><div class="m">' + esc(x.secao) + ' · ' + assina(x) + '</div></div>').join('') || '<p>Nenhuma reportagem ainda. ' + (emp.length ? 'As equipes saem quando algo acontece no “Ver em 3D”, ou quando você cria uma pauta em Ferramentas › Imprensa.' : 'Coloque uma emissora no mapa (TV, rádio ou jornalismo) e crie uma pauta em “Ver em 3D” › Ferramentas › Imprensa.') + '</p>') + '</div></div>';
  }

  /* ═════════════════════════ Enciclopédia ═════════════════════════ */
  const TERMOS = { rede: ['Rede de computadores', 'Computadores ligados por cabos (par trançado Cat5e ou Cat6, até 100 m por canal) ou por Wi-Fi a um switch.'], ip: ['Endereço IP', 'Número que identifica o aparelho na rede, como 192.168.1.100. A máscara diz quais endereços estão na mesma rede; o gateway leva para fora dela.'], dns: ['DNS', 'O catálogo que traduz nomes (nas01.empresa.local, www.buscador.com) para endereços IP.'], cabo: ['Cabo de rede', 'Pares trançados com conectores RJ45. O canal completo, com os cabos das pontas, não deve passar de 100 m.'], energia: ['Energia elétrica', 'O quadro de distribuição alimenta os circuitos; cada circuito tem um disjuntor que desarma em sobrecarga.'], impressora: ['Impressora de rede', 'Usa IP fixo; os computadores a instalam pelo IP ou pela fila do servidor de impressão.'] };
  const wk = (c) => 'http://' + H.wiki + c, estudos = () => (window.CentralEstudos374 ? CentralEstudos374.lista() : []);
  const EXTRAS = () => [['renderizacao', 'Como a renderização funciona', window.ComoRenderiza374], ['otimizacao', 'Como a otimização funciona', window.DocOtimizacao]].filter((x) => x[2] && x[2].abrir);
  const ficha = (t) => { const D = window.ObjDocsDados && ObjDocsDados.D && ObjDocsDados.D[t]; return D ? { r: String(D.r || '').replace(/<[^>]+>/g, ''), u: String(D.u || '').replace(/<[^>]+>/g, '') } : { r: '', u: '' }; };
  const icone = (t) => { try { const L = window.Icons && ((Icons.LIBRARY && Icons.LIBRARY[t]) || (Icons.MAP_OBJECT_EXTRAS && Icons.MAP_OBJECT_EXTRAS[t])); return (L && L.svg) || ''; } catch (e) { return ''; } };
  const CSSW = '<style>.wk375{font:14.5px/1.55 system-ui,sans-serif;color:#202122;background:#fff;padding:16px 26px 30px;min-height:100%;box-sizing:border-box}.wk375 h1{font:400 28px Georgia,serif;border-bottom:1px solid #a2a9b1;margin:4px 0 10px;padding-bottom:4px}.wk375 h2{font:400 21px Georgia,serif;border-bottom:1px solid #c8ccd1;margin:20px 0 6px}.wk375 a{color:#1a4fd6;text-decoration:none;cursor:pointer}.wk375 a:hover{text-decoration:underline}.wk375 .top{display:flex;gap:16px;align-items:center;flex-wrap:wrap}.wk375 .top b{font:400 20px Georgia,serif}.wk375 form{display:flex;gap:6px;flex:1;min-width:240px;max-width:420px;margin-left:auto}.wk375 form input{flex:1}.wk375 .az{display:flex;flex-wrap:wrap;gap:2px;margin:8px 0}.wk375 .az a{padding:3px 8px;border:1px solid #d5d9de;border-radius:4px}.wk375 .col{columns:290px;column-gap:28px}.wk375 .vb{break-inside:avoid;padding:3px 0 7px}.wk375 .vb>a{font-weight:600}.wk375 .es{display:block;padding-left:14px;font-size:13.5px}.wk375 .cx{float:right;width:210px;border:1px solid #c8ccd1;background:#f8f9fa;padding:10px;margin:0 0 12px 18px;font-size:13px}.wk375 .cx svg{width:110px;height:110px;display:block;margin:4px auto 8px;color:#39485c}.wk375 .bt{display:inline-block;margin:4px 6px 4px 0;padding:7px 13px;background:#1a4fd6;color:#fff;border-radius:6px}.wk375 .bt:hover{background:#153fae;text-decoration:none}</style>';
  const molduraW = (q, miolo) => CSSW + '<div class="wk375"><div class="top"><b><a href="' + wk('/') + '" style="color:inherit">Enciclopédia</a></b><form data-ir="' + wk('/') + '"><input type="text" name="q" value="' + esc(q || '') + '" placeholder="Buscar verbete ou modo estudo"><button class="btn">Buscar</button></form></div>' + miolo + '</div>';
  function paginaW(cam, par) {
    const G = estudos(); let m = /^\/verbete\/([^/]+)/.exec(cam);
    if (m) {
      const t = decodeURIComponent(m[1]); if (TERMOS[t]) return molduraW('', '<h1>' + esc(TERMOS[t][0]) + '</h1><p>' + esc(TERMOS[t][1]) + '</p>');
      const g = G.find((x) => x.t === t); if (!g) return molduraW('', '<h1>Verbete não encontrado</h1><p><a href="' + wk('/') + '">Ver todos os verbetes</a></p>'); const f = ficha(t), ic = icone(t);
      return molduraW('', '<h1>' + esc(g.nome) + '</h1><div class="cx">' + ic + '<b>' + esc(g.nome) + '</b><br>' + g.its.length + ' modo' + (g.its.length > 1 ? 's' : '') + ' estudo</div><p>' + esc(f.r || g.nome + ' é um dos objetos do catálogo com modo estudo próprio.') + '</p>' + (f.u ? '<h2>Uso</h2><p>' + esc(f.u) + '</p>' : '') + '<h2>Modos estudo</h2>' + g.its.map((i) => '<p><a class="bt" href="estudo://' + enc(t) + '/' + i.i + '">Abrir: ' + esc(i.rotulo) + '</a>' + (i.titulo && i.titulo !== i.rotulo ? '<br>' + esc(i.titulo) : '') + '</p>').join(''));
    }
    const q = sem(par.get('q') || '').trim(), n = G.reduce((s, g) => s + g.its.length, 0), fil = !q ? G : G.map((g) => (sem(g.nome + ' ' + g.t).includes(q) ? g : Object.assign({}, g, { its: g.its.filter((i) => sem(i.rotulo + ' ' + i.titulo).includes(q)) }))).filter((g) => g.its.length);
    const letra = (g) => { const c = sem(g.nome).replace(/[^a-z0-9]/g, '').charAt(0).toUpperCase(); return /[A-Z]/.test(c) ? c : '#'; }, L = {}; fil.forEach((g) => { (L[letra(g)] = L[letra(g)] || []).push(g); }); const ks = Object.keys(L).sort();
    const T = Object.keys(TERMOS).filter((k) => !q || sem(k + ' ' + TERMOS[k].join(' ')).includes(q)), X = EXTRAS().filter((x) => !q || sem(x[1]).includes(q));
    return molduraW(par.get('q'), '<h1>' + (q ? 'Resultados para “' + esc(par.get('q')) + '”' : 'Modos estudo do catálogo') + '</h1><p>' + (q ? fil.reduce((s, g) => s + g.its.length, 0) + ' estudos em ' + fil.length + ' objetos.' : 'São ' + n + ' estudos em ' + G.length + ' objetos. Clique no nome para ler o verbete ou no estudo para abri-lo.') + '</p>' + (q ? '' : '<div class="az">' + ks.map((k) => '<a href="#w-' + (k === '#' ? '0' : k) + '">' + k + '</a>').join('') + '</div>')
      + (T.length || X.length ? '<h2>Informática e o próprio app</h2><div class="col">' + T.map((k) => '<div class="vb"><a href="' + wk('/verbete/' + k) + '">' + esc(TERMOS[k][0]) + '</a></div>').join('') + X.map((x) => '<div class="vb"><a href="estudo://app/' + x[0] + '">' + esc(x[1]) + '</a></div>').join('') + '</div>' : '')
      + ks.map((k) => '<h2 id="w-' + (k === '#' ? '0' : k) + '">' + k + '</h2><div class="col">' + L[k].map((g) => '<div class="vb"><a href="' + wk('/verbete/' + enc(g.t)) + '">' + esc(g.nome) + '</a>' + g.its.map((i) => '<span class="es"><a href="estudo://' + enc(g.t) + '/' + i.i + '" title="' + esc(i.titulo || i.rotulo) + '">' + esc(i.rotulo) + '</a></span>').join('') + '</div>').join('') + '</div>').join('') + (q && !fil.length && !T.length ? '<p>Nenhum verbete com esse nome. <a href="http://' + H.busca + '/?q=' + enc(par.get('q')) + '">Procurar no Buscador</a></p>' : ''));
  }

  /* ═════════════════════════ Ajuda (a documentação do app, um artigo por endereço) ═════════════════════════ */
  function paginaA(cam) {
    const B = window.BuscadorDocs363; if (!B) return null; B.garantir(); const docs = B.indice().docs, m = /^\/artigo\/(\d+)/.exec(cam), au = (i) => 'http://' + H.ajuda + '/artigo/' + i;
    const cab = CSSW + '<div class="wk375"><div class="top"><b><a href="http://' + H.ajuda + '/" style="color:inherit">Central de Ajuda do app</a></b><form data-ir="http://' + H.busca + '/"><input type="hidden" name="aba" value="ajuda"><input type="text" name="q" placeholder="Buscar na ajuda"><button class="btn">Buscar</button></form></div>';
    if (m) { const d = docs[+m[1]]; if (!d) return cab + '<h1>Artigo não encontrado</h1></div>'; const v = B.buscar(d.titulo, { avancada: false, max: 6 }).resultados.filter((r) => r.i !== d.i).slice(0, 5); return cab + '<h1>' + esc(titA(d)) + '</h1><p style="color:#5b6675">' + esc(B.NOME_FONTE[d.fonte] || d.fonte) + (d.onde ? ' · Onde fica: ' + esc(d.onde) : '') + '</p>' + String(d.resumo || d.texto).split(/\n+/).map((p) => '<p>' + esc(p) + '</p>').join('') + (v.length ? '<h2>Artigos relacionados</h2>' + v.map((r) => '<div class="vb"><a href="' + au(r.i) + '">' + esc(titA(r)) + '</a></div>').join('') : '') + '</div>'; }
    return cab + '<h1>Perguntas frequentes</h1><div class="col">' + docs.filter((d) => d.faq).map((d) => '<div class="vb"><a href="' + au(d.i) + '">' + esc(titA(d)) + '</a></div>').join('') + '</div></div>';
  }

  /* ═════════════════════════ Buscador ═════════════════════════ */
  const VAZ = new Set('a o as os um uma de do da dos das em no na nos nas e ou que com por para pra como qual quais quando onde se ao aos sobre meu minha eu ele ela isso esse essa este esta the'.split(' '));
  const termos = (q) => { const l = sem(q).replace(/[^a-z0-9]+/g, ' ').trim().split(' ').filter(Boolean), t = l.filter((w) => !VAZ.has(w) && w.length > 1); return [...new Set((t.length ? t : l).map((w) => (w.length > 4 ? w.replace(/(oes|aes)$/, 'a').replace(/s$/, '') : w)))]; };
  const reAc = (w) => w.replace(/[^a-z0-9]/g, '').split('').map((c) => ({ a: '[aáàâã]', e: '[eéê]', i: '[ií]', o: '[oóôõ]', u: '[uúü]', c: '[cç]' }[c] || c)).join('');
  function marca(txt, T) { if (!T.length) return esc(txt); const re = new RegExp('(^|[^A-Za-zÀ-ú0-9])((?:' + T.map(reAc).filter(Boolean).join('|') + ')[A-Za-zÀ-ú0-9]*)', 'gi'); return esc(txt).replace(re, '$1<b>$2</b>'); }
  function trecho(txt, T) { txt = String(txt || '').replace(/\s+/g, ' ').trim(); const s = sem(txt); let p = -1; T.forEach((w) => { const i = s.indexOf(w); if (i >= 0 && (p < 0 || i < p)) p = i; }); if (p > 110) { let k = txt.lastIndexOf('. ', p); if (k < 0 || p - k > 140) k = txt.lastIndexOf(' ', p - 60); txt = '…' + txt.slice(k + 1).trim(); } return corta(txt, 190); }
  function acervo() {
    const l = []; estudos().forEach((g) => { const f = ficha(g.t); l.push({ aba: 'estudos', site: 'Enciclopédia', tit: g.nome + ' — modo estudo', url: wk('/verbete/' + enc(g.t)), rota: ['verbete', g.nome], txt: (f.r ? f.r + ' ' : '') + 'Modos estudo: ' + g.its.map((i) => i.rotulo).join('; ') + '.', chave: g.nome + ' ' + g.t + ' ' + g.its.map((i) => i.rotulo + ' ' + i.titulo).join(' '), sub: g.its.slice(0, 4).map((i) => [i.rotulo, 'estudo://' + enc(g.t) + '/' + i.i]) }); });
    Object.keys(TERMOS).forEach((k) => l.push({ aba: 'estudos', site: 'Enciclopédia', tit: TERMOS[k][0], url: wk('/verbete/' + k), rota: ['verbete', TERMOS[k][0]], txt: TERMOS[k][1] }));
    const v = new Set(); for (let k = 0; k < 12; k++) edicaoDe(Date.now() - k * D1).forEach((x) => { if (v.has(x.tit)) return; v.add(x.tit); l.push({ aba: 'noticias', site: 'Diário do Catálogo', tit: x.tit, url: U.mat(x), rota: [slug(secaoDe(x.secao)), 'matéria'], txt: x.sub + '. ' + (x.corpo || ''), data: x.t }); });
    [['Diário do Catálogo: notícias da cidade e do cenário', U.dc(), 'Edições diárias, seções de Cidade, Obras, Ciência, Tecnologia, Transporte, Cultura e Esportes e o arquivo das edições anteriores.', 'jornal noticia hoje edicao'], ['Notícias: reportagens da Imprensa', 'http://' + H.nt + '/', 'As coberturas ao vivo das emissoras e as últimas do cenário.', 'noticia reportagem imprensa hoje'], ['Enciclopédia: todos os modos estudo', wk('/'), 'Verbetes dos objetos do catálogo, com os estudos interativos de cada um.', 'estudo estudar aprender'], ['Ruidário: estúdio de efeitos sonoros', 'http://www.ruidario.com.br', 'Gere sons de jogo, toque o sintetizador e monte batidas.', 'som musica audio'], ['Loja de informática', 'http://loja.exemplo.com.br', 'Cabos, switches e pendrives. Loja simulada, nada é vendido de verdade.', 'comprar preco pendrive cabo switch'], ['Central de Ajuda do app', 'http://' + H.ajuda + '/', 'Perguntas frequentes e a documentação do aplicativo.', 'ajuda duvida manual como']].forEach(([tit, url, txt, ch]) => l.push({ aba: 'sites', site: tit.split(':')[0], tit, url, rota: [], txt, chave: tit + ' ' + ch }));
    return l;
  }
  /** título legível de um artigo da ajuda (as novidades vinham com a data e o número da rodada) */
  function titA(d) { const B = window.BuscadorDocs363, tx = String(d.texto || '').replace(/\s+/g, ' ').trim(), g = !d.titulo || d.fonte === 'dica' || d.fonte === 'changelog' || /^Dica de botão$/i.test(d.titulo); if (d.fonte === 'changelog') { const v = (/v\d{4}/.exec(d.titulo || '') || [''])[0]; return 'Novidades' + (v ? ' da ' + v : '') + ': ' + corta(tx.split(/ ?[:.;] /)[0], 70); } const t = g ? corta(tx.split(/[.;] /)[0], 76) : d.titulo; return t.charAt(0).toUpperCase() + t.slice(1) || (B && B.NOME_FONTE[d.fonte]) || 'Artigo'; }
  function corrigir(T, l) { const S = window.SearchEngineInterpreter; if (!S || !S.simPal) return null; const voc = new Set(); l.forEach((d) => sem(d.tit + ' ' + (d.chave || '') + ' ' + d.txt).split(/[^a-z0-9]+/).forEach((w) => { if (w.length > 3) voc.add(w); })); let mudou = false; const N2 = T.map((w) => { if (w.length < 5 || [...voc].some((v) => v.startsWith(w))) return w; let m = null; voc.forEach((v) => { if (Math.abs(v.length - w.length) > 2) return; const s = S.simPal(w, v); if (s >= 0.8 && (!m || s > m.s)) m = { v, s }; }); if (m) { mudou = true; return m.v; } return w; }); return mudou ? N2 : null; }
  function pesquisar(q, aba) {
    const t0 = performance.now(), A = acervo(); let T = termos(q); const out = []; if (!T.length) return { l: [], T, ms: 0 }; const cr = corrigir(T, A); if (cr) { T = cr; q = cr.join(' '); } const qn = T.join(' ');
    A.forEach((d) => { if (aba && aba !== d.aba) return; const a = ' ' + sem(d.tit + ' ' + (d.chave || '')).replace(/[^a-z0-9]+/g, ' '), b = ' ' + sem(d.txt).replace(/[^a-z0-9]+/g, ' '); let s = 0, n = 0; T.forEach((w) => { const k = a.includes(' ' + w) ? 3 : b.includes(' ' + w) ? 1.1 : 0; if (k) n++; s += k; }); if (!n || n < T.length * 0.6) return; s = s / T.length * (n / T.length) + (sem(d.tit).startsWith(qn) ? 1 : 0); out.push(Object.assign({ s }, d)); });
    const B = window.BuscadorDocs363; if (B && (!aba || aba === 'ajuda')) B.buscar(q, { max: 40 }).resultados.forEach((r) => { if (r.i != null && !/' ?\+|\+ ?'|\$\{/.test(r.titulo + r.texto)) out.push({ aba: 'ajuda', site: 'Central de Ajuda', tit: titA(r), url: 'http://' + H.ajuda + '/artigo/' + r.i, rota: [B.NOME_FONTE[r.fonte] || r.fonte], txt: r.texto + (r.onde ? ' Onde: ' + r.onde : ''), s: r.cobertura / 100 * 2.7 * (r.fonte === 'changelog' ? 0.72 : 1) + (r.faq ? 0.4 : 0) }); });
    out.sort((x, y) => y.s - x.s); return { l: out, T, corr: cr ? q : '', ms: performance.now() - t0 };
  }
  const CSSB = '<style>.bu375{font:14px/1.5 Arial,sans-serif;color:#3c4043;background:#fff;padding:0 0 30px;min-height:100%;box-sizing:border-box}.bu375 .tp{display:flex;align-items:center;gap:20px;padding:16px 22px 8px;flex-wrap:wrap}.bu375 .lg{font:700 25px system-ui;letter-spacing:-.5px;text-decoration:none!important}.bu375 form{display:flex;flex:1;max-width:560px;min-width:200px;align-items:center;gap:8px;flex-wrap:wrap}.bu375 form input[type=text]{flex:1;min-width:150px;padding:9px 16px;border:1px solid #dfe1e5;border-radius:22px;font-size:15px;color:#202124}.bu375 form button{border:0;background:#1a73e8;color:#fff;border-radius:20px;padding:9px 16px;font-weight:600;cursor:pointer}.bu375 .ab{display:flex;gap:4px;padding:0 22px;border-bottom:1px solid #ebebeb}.bu375 .ab a{padding:8px 11px;color:#5f6368;text-decoration:none;border-bottom:3px solid transparent}.bu375 .ab a:hover{color:#1a73e8}.bu375 .ab a.on{color:#1a73e8;border-color:#1a73e8}'
    + '.bu375 .c{padding:8px 22px;max-width:690px}.bu375 .q{color:#70757a;font-size:13px;margin:4px 0 14px}.bu375 .r{margin:0 0 24px}.bu375 .r .u{display:flex;gap:10px;align-items:center;margin-bottom:2px}.bu375 .r .f{width:26px;height:26px;border-radius:50%;background:#eef1f5;display:flex;align-items:center;justify-content:center;font:700 13px Arial;color:#fff;flex:none}.bu375 .r .u span span{display:block;font-size:14px;color:#202124;line-height:1.25}.bu375 .r .u small{font-size:12px;color:#4d5156}.bu375 .r .t{font-size:20px;line-height:1.3;color:#1a0dab;text-decoration:none;cursor:pointer}.bu375 .r .t:hover{text-decoration:underline}.bu375 .r .sl{margin-top:4px;display:flex;flex-wrap:wrap;gap:4px 16px}.bu375 .r .sl a{color:#1a0dab;text-decoration:none}.bu375 .r .sl a:hover{text-decoration:underline}.bu375 .rp{border:1px solid #dadce0;border-radius:10px;padding:14px 16px;margin:0 0 24px;font-size:15px;color:#202124}.bu375 .rp small{color:#70757a}.bu375 .sg a{display:inline-block;margin:6px 6px 0 0;padding:5px 11px;border-radius:14px;background:#e8f0fe;color:#174ea6;text-decoration:none;font-size:13px}.bu375 .pg{display:flex;gap:4px;padding:0;margin-top:10px}.bu375 .pg a,.bu375 .pg b{padding:7px 12px;border-radius:5px;color:#1a73e8;text-decoration:none}.bu375 .pg a:hover{background:#f1f3f4}.bu375 .pg b{color:#202124}</style>';
  const CF = { estudos: '#6b46c1', noticias: '#b3261e', ajuda: '#0b7285', sites: '#2b8a3e' };
  const ub = (q, aba, p) => 'http://' + H.busca + '/?q=' + enc(q) + (aba ? '&aba=' + aba : '') + (p > 1 ? '&p=' + p : '');
  const htmlR = (x, T) => { const ho = x.url.replace(/^https?:\/\//, '').split('/')[0]; return '<div class="r"><div class="u"><span class="f" style="background:' + (CF[x.aba] || '#5f6368') + '">' + esc(x.site.charAt(0)) + '</span><span><span>' + esc(x.site) + '</span><small>' + esc('http://' + ho) + x.rota.map((q) => ' › ' + esc(corta(q, 40))).join('') + '</small></span></div><a class="t" href="' + esc(x.url) + '" title="' + esc(x.url) + '">' + esc(x.tit) + '</a><div>' + (x.data ? '<span style="color:#70757a">' + new Date(x.data).toLocaleDateString('pt-BR') + ' — </span>' : '') + marca(trecho(x.txt, T), T) + '</div>' + (x.sub ? '<div class="sl">' + x.sub.map(([r, u]) => '<a href="' + esc(u) + '">' + esc(corta(r, 46)) + '</a>').join('') + '</div>' : '') + '</div>'; };
  function resposta(q, origem) {
    const S = window.SearchEngineInterpreter; if (!S) return ''; let r; try { r = S.responder(q, { origem: origem || 'pc' }); } catch (e) { return ''; } const a = r.analise || {}, c = a.confianca || 0, tx = String(r.texto || '').replace(/^Entendimento: \d+%\.\s*/, ''), sg = (r.sugestoes || []).map((s) => '<a href="' + ub(s) + '">' + esc(s) + '</a>').join('');
    if (c < (S.LIMIAR || 55) || /^(Não tenho uma única|Não compreendi)/.test(tx)) return sg ? '<div class="sg" style="margin-bottom:18px">Você quis dizer: ' + sg + '</div>' : '';
    return '<div class="rp">' + esc(tx) + (r.extra ? '<br><small>' + esc(r.extra) + '</small>' : '') + '<br><small>Entendimento da pergunta: ' + c + ' %</small>' + (sg ? '<div class="sg">' + sg + '</div>' : '') + '</div>';
  }
  function htmlResultados(q, aba, p, origem) {
    const R = pesquisar(q, aba === 'todos' ? '' : aba), POR = 10, np = Math.ceil(R.l.length / POR); p = Math.max(1, Math.min(np || 1, p || 1)); const pag = R.l.slice((p - 1) * POR, p * POR);
    return '<div class="q">' + (R.l.length === 1 ? '1 resultado' : R.l.length.toLocaleString('pt-BR') + ' resultados') + ' (' + (R.ms / 1000).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' segundos)' + (p > 1 ? ' · página ' + p : '') + '</div>' + (R.corr ? '<div style="font-size:16px;margin-bottom:14px">Exibindo resultados para <b>' + esc(R.corr) + '</b></div>' : '') + (p === 1 && !aba ? resposta(q, origem) : '')
      + (pag.map((x) => htmlR(x, R.T)).join('') || '<p>Nenhum resultado para <b>' + esc(q) + '</b>. Tente palavras mais gerais ou confira a grafia.</p>') + (np > 1 ? '<div class="pg">' + (p > 1 ? '<a href="' + ub(q, aba, p - 1) + '">Anterior</a>' : '') + Array.from({ length: Math.min(8, np) }, (z, i) => (i + 1 === p ? '<b>' + p + '</b>' : '<a href="' + ub(q, aba, i + 1) + '">' + (i + 1) + '</a>')).join('') + (p < np ? '<a href="' + ub(q, aba, p + 1) + '">Próxima</a>' : '') + '</div>' : '');
  }
  function paginaB(par) {
    const q = (par.get('q') || '').trim(), S = window.SearchEngineInterpreter, B = window.BuscadorDocs363; if (!q) return S ? S.paginaHTML('') : null; const ab = /^(estudos|noticias|ajuda|sites)$/.test(par.get('aba')) ? par.get('aba') : '';
    return CSSB + '<div class="bu375"><div class="tp"><a class="lg" href="http://' + H.busca + '"><span style="color:#2563eb">B</span><span style="color:#dc2626">u</span><span style="color:#f59e0b">s</span><span style="color:#16a34a">ca</span><span style="color:#1f2937">dor</span></a><form data-ir="http://' + H.busca + '/"><input type="text" name="q" value="' + esc(q) + '"><button>Buscar</button>' + (B ? '<label style="font-size:12px" title="Usa vetores de n-gramas, fusão de listas e uma rede neural pequena treinada no navegador"><input type="checkbox" name="avancada" value="1"' + (B.avancada() ? ' checked' : '') + '> Busca avançada</label>' : '') + '</form></div>'
      + '<div class="ab">' + [['', 'Tudo'], ['estudos', 'Modos estudo'], ['noticias', 'Notícias'], ['ajuda', 'Ajuda'], ['sites', 'Sites']].map(([k, r]) => '<a class="' + (k === ab ? 'on' : '') + '" href="' + ub(q, k) + '">' + r + '</a>').join('') + '</div><div class="c">' + htmlResultados(q, ab, +par.get('p')) + '</div></div>';
  }

  /* ═════════════════════════ Imprensa → matérias ═════════════════════════ */
  const REP = ['Bianca Tavares', 'Otávio Lins', 'Marina Queiroz', 'Heitor Bastos', 'Célia Andrade', 'Rafael Moura', 'Joana Siqueira', 'Davi Fontes'], ATIVAS = new Map();
  const TXT = {
    policia: ['Segurança', 'Equipes foram chamadas ao local', 'A central registrou o chamado e enviou uma viatura. Ninguém foi ouvido até o fechamento desta edição.'],
    incendio: ['Segurança', 'Motoristas devem evitar o trecho', 'As chamas começaram no veículo e a orientação é manter distância e não abrir o capô. A causa ainda será apurada.'],
    transito: ['Transporte', 'Pista tem lentidão no local', 'O veículo ficou danificado e ocupa parte da via. Quem passa deve reduzir a velocidade.'],
    perseguicao: ['Segurança', 'Viatura seguia o carro pelas ruas da cidade', 'A perseguição atravessou vários quarteirões. A polícia pede que pedestres fiquem na calçada.'],
    manual: ['Cidade', 'Redação acompanha o acontecimento', 'A pauta foi recebida pela redação, que mandou apurar no local.'],
  };
  /** acontecimento que a Imprensa coletou: vira nota do Diário na hora (uma vez) e recebe a cobertura das equipes depois */
  function nota(m, a) {
    if (!m || !a || (N() && N().desligado)) return null; const ja = ATIVAS.get(a.id); if (ja && ja.m === m.id) return ja.x; if (!m.noticias360 || !Array.isArray(m.noticias360.itens)) m.noticias360 = { itens: [] };
    const t = Date.now(), T = TXT[a.fonte] || TXT.manual, local = N() && N().localDe ? N().localDe(m, a.alvoObj || null) : 'a cidade'; let x = m.noticias360.itens.find((y) => y.imprensa && y.tit === a.titulo && t - y.t < 6 * 36e5);
    if (!x) { x = { id: 'r' + t.toString(36) + (hash(a.id + a.titulo) % 1296).toString(36), t, secao: T[0], tit: a.titulo, sub: T[1] + ' — ' + local, corpo: T[2], local, tipos: [], n: 0, paredes: 0, imprensa: true, status: 'nota', linha: [{ t, txt: 'A redação recebeu a pauta.' }] }; m.noticias360.itens.unshift(x); if (m.noticias360.itens.length > 300) m.noticias360.itens.length = 300; }
    ATIVAS.set(a.id, { m: m.id, x }); salvar(m); return x;
  }
  /** a equipe entrou ao vivo ('aoVivo') ou encerrou ('encerrada') */
  function cobertura(m, q, fase) {
    const a = ATIVAS.get(q.acId), x = a && a.x; if (!x) return; const t = Date.now(), nome = REP[hash(q.id + q.nome) % REP.length]; x.linha = x.linha || [];
    if (fase === 'aoVivo') { x.status = 'aoVivo'; x.emissora = q.nome; if (!x.autor) { x.autor = nome + ', ' + q.nome; x.corpo += '\nA equipe da ' + q.nome + ' chegou ao local às ' + hhmm(t) + ' e entrou ao vivo com ' + nome + '. O cinegrafista registrou a cena e as imagens foram para as TVs da cidade.'; } x.linha.push({ t, txt: nome + ' entra ao vivo pela ' + q.nome + '.' }); }
    else { x.status = 'encerrada'; x.linha.push({ t, txt: 'A ' + q.nome + ' encerra a transmissão.' }); } if (x.linha.length > 20) x.linha.splice(1, x.linha.length - 20); salvar(m);
  }
  let tSalvar = 0; function salvar(m) { if (N()) N()._versao++; clearTimeout(tSalvar); tSalvar = setTimeout(() => { try { if (window.DB && DB.saveMap) DB.saveMap(m); } catch (e) { /* ignora */ } }, 1500); }

  /* ═════════════════════════ entrada ═════════════════════════ */
  function pagina(host, caminho, par) { par = par || new URLSearchParams(); caminho = caminho || '/'; return host === H.busca ? paginaB(par) : host === H.wiki ? paginaW(caminho, par) : host === H.ajuda ? paginaA(caminho) : host === H.dc ? paginaDC(caminho) : host === H.nt ? paginaNT(caminho) : null; }
  function porUrl(u) { const m = /^https?:\/\/([^/?#]+)([^?#]*)(\?[^#]*)?/i.exec(u); return m ? pagina(m[1].toLowerCase(), m[2] || '/', new URLSearchParams(m[3] || '')) : null; }
  /** links estudo:// abrem o modo estudo na frente de tudo; true = tratado */
  function abrir(url) {
    const m = /^estudo:\/\/([^/]+)\/([^/?#]+)/.exec(url || ''); if (!m) return false; const t = decodeURIComponent(m[1]);
    try { if (t === 'app') { const x = EXTRAS().find((e) => e[0] === m[2]); if (x) x[2].abrir(); } else { const it = window.ObjDocsEstudos && ObjDocsEstudos[t] && ObjDocsEstudos[t][+m[2]]; if (it) it.abrir({ obj: { tipo: t }, tipo: t }); } } catch (e) { try { Utils.toast('Não deu para abrir este estudo: ' + e.message, { type: 'warn' }); } catch (e2) { /* ignora */ } } return true;
  }
  window.Web375 = { H, pagina, porUrl, abrir, pesquisar, htmlResultados, CSSB, nota, cobertura, edicaoDe, numero, SECOES, publicadas };
})();
