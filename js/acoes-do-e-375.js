/* js/acoes-do-e-375.js — [375ª rodada, lote 4] AS AÇÕES DA TECLA E (window.AcoesE375).
 *
 * Pedido (verbatim): "Na seção '⌨️ Teclas de interação', sobre as ações que se podem colocar, deve-se saber quais são as ações."
 *
 * CAUSA: o campo "Ação do E que contém…" procura o texto no nome que cada objeto dá à própria ação (o mesmo que aparece na dica do E), mas
 *        esses nomes estavam espalhados pelos arquivos dos objetos e em nenhum lugar da janela.
 * O que faz: LISTA = os nomes das ações dos objetos do app, juntados por verbo (levantados do código em 23/12/2026); vistas() soma as que
 *        apareceram na mira durante o uso (objetos de nomes montados na hora: "ligar as tomadas da caixa 2"). Usado por
 *        js/teclas-interacao-364d.js: sugestões no campo e a lista "📖 Ver as ações".
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const LISTA = {
    "chamar": ["chamar para vir junto", "chamar os animais para a arca (começa o dilúvio)", "chamar Jesus e os doze à mesa"],
    "pedir": ["pedir que toque o sino", "pedir a Daniel a interpretação"],
    "acenar": ["acenar"],
    "mostrar": ["mostrar um bilhete (ele é surdo e responde por sinais)"],
    "desmontar": ["desmontar a barraca"],
    "montar": ["montar a barraca"],
    "abaixar": ["abaixar a caçamba", "abaixar a barra articulada", "abaixar a tela de projeção"],
    "abortar": ["abortar o ciclo da autoclave"],
    "abrir": ["abrir o zíper da barraca", "🧰 abrir a janela de peças do computador", "abrir o box", "abrir a lata", "abrir o capô", "abrir o pote", "abrir a caixa", "abrir a haste", "abrir a porta", "abrir a tampa", "abrir o cesto", "abrir o forno", "abrir a gaveta", "abrir a janela", "abrir a lâmina", "abrir a maleta", "abrir o portão", "abrir os cabos", "abrir a cortina", "abrir a tesoura", "abrir o alicate", "abrir o cadeado", "abrir o freezer", "abrir a 2ª folha", "abrir a caixinha", "abrir a comporta", "abrir a porteira", "abrir a torneira", "abrir o ferrolho", "abrir o mordente", "abrir o registro", "abrir a escotilha", "abrir a geladeira", "abrir a margarina", "abrir a veneziana", "abrir as cortinas", "abrir o contêiner", "abrir o modo placa", "abrir o toca-fitas", "abrir os controles", "abrir a lava-louças", "abrir a tampa do CD", "abrir a gaveta do CD", "abrir a tampa de cima", "abrir a tampa do vaso", "abrir a tampa lateral", "abrir o vidro lateral", "abrir a porta da torre", "abrir a porta do farol", "abrir a tampa do cesto", "abrir a tampa do motor", "abrir (enrolar) a porta", "abrir a gaveta de sabão", "abrir a porta da cabine", "abrir a porta da igreja", "abrir a caixa de ligação", "abrir a porta basculante", "abrir a porta da galeria", "abrir a porta do cassete", "abrir a tampa basculante", "abrir a tampa da colmeia", "abrir a tampa do teclado", "abrir o freezer (gaveta)", "abrir o portão pivotante", "abrir a comporta traseira", "abrir a gaveta de legumes", "abrir a porta (lado sujo)", "abrir o portão (controle)", "abrir o portão basculante", "abrir o portão da garagem", "abrir a escotilha da torre", "abrir a porta da autoclave", "abrir a tampa da autoclave", "abrir a porta do lado limpo", "abrir a tampa do escorredor", "abrir a porta do micro-ondas", "abrir as lâminas da persiana", "abrir o capô (motor/bateria)", "abrir o trinco da unidade A:", "abrir a escotilha do motorista", "abrir a tampa (ver por dentro)", "abrir o banco (porta-capacete)", "abrir o registro (liga a água)", "abrir a porta da ponte de comando", "abrir o prendedor (apertar o cabo)", "abrir a tampa (filtro/reservatório)", "abrir o controle remoto do projetor", "abrir o mini PC por baixo (tirar a tampa)", "abrir a Arca (erguer o propiciatório e pousá-lo no chão)", "abrir o 1º selo", "abrir o 2º selo"],
    "acender": ["acender o farol (a lente gira)"],
    "apagar": ["apagar o farol (para de girar)", "apagar os sete candeeiros", "apagar as sete lâmpadas", "apagar as lamparinas"],
    "apertar": ["apertar", "apertar a bomba", "apertar o êmbolo", "apertar ■ (parar)", "apertar ▲ (para cima)", "apertar ▼ (para baixo)", "apertar o botão (abrir a água)"],
    "assumir": ["assumir o robô abelha", "assumir o robô formiga"],
    "baixar": ["baixar", "baixar a ponte", "baixar a porta", "baixar a alavanca (cortar)"],
    "bascular": ["bascular a caçamba"],
    "beber": ["beber a água do copo"],
    "colocar": ["colocar um saco de lixo"],
    "conversar": ["conversar com o bibliotecário", "conversar com o robô de anotações"],
    "correr": ["correr a folha"],
    "cortar": ["cortar a madeira na mesa (Shift+E desliga)"],
    "dar": ["dar às duas o espírito de vida (depois de três dias e meio)", "dar corda (manivela)"],
    "descer": ["descer a porta (motor)"],
    "desligar": ["desligar a lâmpada da barraca", "desligar", "desligar o PC", "desligar a chave", "desligar o motor", "desligar (sensor)", "desligar os faróis", "desligar a cafeteira", "desligar o multímetro", "desligar a Escada de Jacó", "desligar a serra (Shift+E levanta)", "desligar a entrada de água (fechar o registro e soltar a mangueira)"],
    "destravar": ["destravar e abrir a tampa"],
    "dirigir": ["dirigir o caminhão"],
    "dobrar": ["dobrar a haste", "dobrar a roupa"],
    "empurrar": ["empurrar a tecla", "empurrar a tecla (abrir a água)"],
    "encaixar": ["encaixar a divisória"],
    "encher": ["encher o reservatório com água", "encher de novo as sete taças", "encher de novo a 1ª taça: a terra", "encher de novo a 2ª taça: o mar", "encher de novo a 3ª taça: os rios e as fontes", "encher de novo a 4ª taça: o sol", "encher de novo a 5ª taça: o trono da besta", "encher de novo a 6ª taça: o grande rio Eufrates", "encher de novo a 7ª taça: o ar", "encher o lagar de uvas outra vez"],
    "entrar": ["entrar na barraca", "entrar no banco do passageiro"],
    "estender": ["estender a roupa", "estender a mão: o mar volta ao seu lugar", "estender a mão: dividir o mar"],
    "fechar": ["fechar o zíper da barraca", "fechar o box", "fechar a Arca", "fechar a lata", "fechar o capô", "fechar o pote", "fechar a caixa", "fechar a folha", "fechar a porta", "fechar a tampa", "fechar o banco", "fechar o cesto", "fechar o forno", "fechar a gaveta", "fechar a janela", "fechar a lâmina", "fechar a maleta", "fechar o portão", "fechar os cabos", "fechar a cortina", "fechar a tesoura", "fechar o alicate", "fechar o cadeado", "fechar o freezer", "fechar o mini PC", "fechar a 2ª folha", "fechar a caixinha", "fechar a comporta", "fechar a porteira", "fechar a torneira", "fechar o mordente", "fechar o registro", "fechar a escotilha", "fechar a geladeira", "fechar a margarina", "fechar a veneziana", "fechar as cortinas", "fechar o contêiner", "fechar o toca-fitas", "fechar a lava-louças", "fechar a tampa do CD", "fechar a gaveta do CD", "fechar a tampa de cima", "fechar a tampa do vaso", "fechar a tampa lateral", "fechar o vidro lateral", "fechar a porta da torre", "fechar a porta do farol", "fechar a tampa do cesto", "fechar a tampa do motor", "fechar e travar a tampa", "fechar a carcaça (opaca)", "fechar a gaveta de sabão", "fechar a porta da cabine", "fechar a porta da igreja", "fechar a caixa de ligação", "fechar a porta basculante", "fechar a porta da galeria", "fechar a porta do cassete", "fechar a tampa basculante", "fechar a tampa do teclado", "fechar o portão pivotante", "fechar a comporta traseira", "fechar a gaveta de legumes", "fechar o portão (controle)", "fechar o portão basculante", "fechar o portão da garagem", "fechar a escotilha da torre", "fechar a tampa do escorredor", "fechar a porta do micro-ondas", "fechar as lâminas da persiana", "fechar o trinco da unidade A:", "fechar a escotilha do motorista", "fechar o poço e selar por cima"],
    "fotografar": ["fotografar"],
    "girar": ["girar a manivela"],
    "iniciar": ["iniciar a centrífuga", "iniciar o ciclo da autoclave"],
    "inserir": ["inserir um disquete na unidade A:"],
    "jogar": ["jogar a borra fora e pôr pó novo (filtro de papel)"],
    "ler": ["ler a história do corcunda", "ler", "ler / editar a planilha", "ler o título sobre a cruz", "ler a passagem bíblica"],
    "levantar": ["levantar o arco", "levantar a ponte", "levantar a cadeira", "levantar a alavanca", "levantar a barra articulada", "levantar o muro a prumo"],
    "ligar": ["ligar a lâmpada da barraca", "ligar", "ligar o PC", "ligar a chave", "ligar a serra", "ligar o motor", "ligar (sensor)", "ligar os faróis", "ligar o projetor", "ligar a cafeteira", "ligar o multímetro", "ligar (intermitente)", "ligar a Escada de Jacó", "ligar o PC e abrir a tela", "ligar um cabo de rede (também L)", "ligar e cortar (Shift+E só abaixa)", "ligar o dreno no esgoto (ralo do chão)", "ligar o plugue na tomada (refrigeração)", "ligar a entrada de água (mangueira no registro e abrir)", "ligar a Escada de Jacó (alta tensão: o arco sobe entre os fios)"],
    "medir": ["medir com a trena de 5 m", "medir com o rolo de 30 m", "medir com a roda de medição", "medir com o medidor laser", "medir a distância em frente a ele", "medir a geração"],
    "observar": ["observar a colmeia por dentro (pensamento)"],
    "parar": ["parar de girar", "parar o pêndulo", "parar a centrífuga", "parar a tela de projeção"],
    "passar": ["passar o ferrolho", "passar ao fruto do mês seguinte (agora: maçã)", "passar ao fruto do mês seguinte (agora: figo)"],
    "pegar": ["pegar a jarra", "pegar um fósforo", "pegar o módulo (fica na mão)", "pegar a escada (levar para outro lugar)", "pegar a divisória (levar para outro lugar)", "pegar o controle remoto (aproximar da tela)"],
    "pisar": ["pisar no pedal", "pisar o lagar"],
    "puxar": ["puxar o êmbolo"],
    "pôr": ["pôr a carenagem", "pôr o tampão no ralo", "pôr um galão cheio de 20 L", "pôr pó de café no filtro (≈ 70 g)"],
    "recolher": ["recolher a fita na manivela", "recolher", "recolher a tela de projeção"],
    "retirar": ["retirar o módulo (ventosa) — fica na mão"],
    "sentar": ["sentar"],
    "soltar": ["soltar a trava (a mola recolhe a fita)", "soltar", "soltar o pedal", "soltar o pêndulo", "soltar o prendedor", "soltar o dreno do esgoto", "soltar a tecla (fechar a água)", "soltar o botão (fechar a água)", "soltar o prumo"],
    "subir": ["subir a porta (motor)"],
    "mexer": ["🖱️ mexer nas peças (clicar direto nelas)"],
    "tirar": ["tirar a tampa lateral", "tirar o painel da frente", "tirar a memória (peça do computador)", "tirar o saco de lixo", "tirar o galão (vazio)", "tirar o tampão do ralo", "tirar a carenagem do motor", "tirar a divisória (levantar)", "tirar o disquete da unidade A:", "tirar o plugue da tomada (desliga a refrigeração)", "tirar as sandálias e se aproximar"],
    "usar": ["usar o computador (abrir a tela)", "usar a formiga robô (subir o monte, entrar nos túneis)"],
    "ver": ["ver o que tem em", "ver a água", "ver o micro-ondas", "ver por dentro (carcaça transparente)", "ver a cidade descer do céu", "ver os três nomes serem escritos", "ver a fumaça subir", "ver a mão escrever", "ver o muro fora de prumo", "ver o rosto do serafim", "ver o rebento brotar", "ver as folhas brotarem", "ver a expulsão do jardim", "ver as vacas magras subirem do Nilo", "ver cair fogo e enxofre"],
    "avisar": ["avisar: “tua mãe e teus irmãos estão lá fora”"],
    "calcular": ["calcular o número da besta"],
    "cerrar": ["cerrar as palavras e selar o livro"],
    "cessar": ["cessar todas as pragas", "cessar a praga: Úlceras", "cessar a praga: Sangue", "cessar a praga: Saraiva e fogo", "cessar a praga: Rãs", "cessar a praga: Gafanhotos", "cessar a praga: Piolhos", "cessar a praga: Trevas", "cessar a praga: Moscas", "cessar a praga: Primogênitos", "cessar a praga: Peste no gado"],
    "chegar": ["chegar ao fim do tempo (abre o livro)"],
    "colher": ["colher uma folha"],
    "confundir": ["confundir a língua dos construtores"],
    "converter": ["converter a espada em arado e a lança em foice"],
    "deixar": ["deixar a besta do abismo vencê-las"],
    "derramar": ["derramar as sete, uma por uma", "derramar a 1ª taça: a terra", "derramar a 2ª taça: o mar", "derramar a 3ª taça: os rios e as fontes", "derramar a 4ª taça: o sol", "derramar a 5ª taça: o trono da besta", "derramar a 6ª taça: o grande rio Eufrates", "derramar a 7ª taça: o ar", "derramar a panela para o sul"],
    "dissipar": ["dissipar as nuvens"],
    "elevar": ["elevar os seres viventes e as rodas"],
    "endireitar": ["endireitar a panela"],
    "enviar": ["enviar as pragas na ordem", "enviar a praga: Úlceras", "enviar a praga: Sangue", "enviar a praga: Saraiva e fogo", "enviar a praga: Rãs", "enviar a praga: Gafanhotos", "enviar a praga: Piolhos", "enviar a praga: Trevas", "enviar a praga: Moscas", "enviar a praga: Primogênitos", "enviar a praga: Peste no gado"],
    "erguer": ["erguer a pedra outra vez"],
    "esvaziar": ["esvaziar os copos"],
    "fazer": ["fazer Jonas voltar às entranhas do peixe", "fazer a besta rugir", "fazer descer fogo do céu", "fazer a besta falar como dragão", "fazer a cauda arrastar as estrelas", "fazer o dragão rugir", "fazer a besta voltar ao poço", "fazer o cavalo galopar", "fazer os quatro saírem a galope", "fazer bater as asas", "fazer o ferrão atacar", "fazer soltar fogo, fumaça e enxofre", "fazer sair fogo da boca das testemunhas", "fazer o animal rugir", "fazer pousar", "fazer andar no lugar", "fazer subir o chifre pequeno", "fazer o bode investir contra o carneiro", "fazer os seres viventes pousarem", "fazer o jumentinho andar", "fazer o peixe vomitar Jonas na terra", "fazer o peixe fechar a boca"],
    "forjar": ["forjar espada e lança outra vez (Joel 3:10)"],
    "gravar": ["gravar o versículo anterior", "gravar o próximo versículo"],
    "juntar": ["juntar o pão outra vez"],
    "lançar": ["lançar a pedra no mar", "lançar a pedra nos pés da estátua"],
    "lembrar": ["lembrar de quem é a vingança"],
    "ouvir": ["ouvir o sinal do céu", "ouvir a interpretação do anjo", "ouvir o cântico", "ouvir os quatro seres viventes", "ouvir os doze fundamentos", "ouvir a cadeia", "ouvir o que está escrito", "ouvir a interpretação de Daniel", "ouvir o sinal", "ouvir a maldição do rolo", "ouvir o sinal da amendoeira", "ouvir a promessa", "ouvir a profecia de Miqueias", "ouvir a serpente", "ouvir a interpretação de José", "ouvir Jeremias", "ouvir a advertência", "ouvir as palavras à mãe e ao discípulo", "ouvir o convite", "ouvir a ordem da Páscoa"],
    "partir": ["partir o pão"],
    "perguntar": ["perguntar pelas duas oliveiras", "perguntar pelos figos bons", "perguntar pelos figos ruins", "perguntar “Que vês, Amós?”", "perguntar o nome"],
    "pesar": ["pesar “dente por dente”", "pesar “quebradura por quebradura”"],
    "profetizar": ["profetizar sobre os ossos"],
    "quebrar": ["quebrar a botija", "quebrar o jugo de madeira (como Hananias)"],
    "receber": ["receber a brasa nos lábios"],
    "refazer": ["refazer a estátua"],
    "remover": ["remover a chama do candeeiro de Éfeso", "remover a chama do candeeiro de Esmirna", "remover a chama do candeeiro de Pérgamo", "remover a chama do candeeiro de Tiatira", "remover a chama do candeeiro de Sardes", "remover a chama do candeeiro de Filadélfia", "remover a chama do candeeiro de Laodiceia"],
    "saber": ["saber o que os nomes dizem", "saber as medidas", "saber o que dizem as placas"],
    "tentar": ["tentar abrir o livro"],
    "tocar": ["tocar a 1ª trombeta", "tocar as sete em ordem", "tocar a 2ª trombeta", "tocar a 3ª trombeta", "tocar a 4ª trombeta", "tocar a 5ª trombeta", "tocar a 6ª trombeta", "tocar a 7ª trombeta", "tocar a trombeta do dia do Senhor"],
    "trazer": ["trazer outra botija do oleiro"],
    "voltar": ["voltar aos dez chifres", "voltar ao começo da visão", "voltar ao vale dos ossos secos", "voltar ao jugo de madeira", "voltar para antes do dilúvio", "voltar a uma só língua", "voltar para antes da expulsão", "voltar aos sete anos de fartura", "voltar para antes da destruição"]
  };
  const VISTAS = new Map();   /* rótulo → verbo, das ações que passaram pela mira */
  const verbo = (r) => { const m = /[a-zà-ú]+/i.exec(String(r || '').replace(/^[^A-Za-zÀ-ú]+/, '')); return m ? m[0].toLowerCase() : ''; };
  /* aprende com a mira: 1 vez por segundo, só com o 3D aberto e com a dica do E na tela (não faz varredura própria) */
  setInterval(() => {
    const V = window.View3D, r = V && V._container && V._container.isConnected && V._dicaE318; if (!r || !r.rotulo || VISTAS.has(r.rotulo)) return;
    if (VISTAS.size > 300) return; VISTAS.set(r.rotulo, verbo(r.rotulo));
  }, 1000);
  /* verbo → nomes (a lista do app + as vistas) */
  function todas() {
    const o = {}; Object.keys(LISTA).forEach((k) => { o[k] = LISTA[k].slice(); });
    /* [379ª] as fichas de funcionamento (js/objetos/funcoes-378.js) e os aparelhos que ganharam a tecla E (js/usar-aparelho-379.js) declaram as próprias ações:
       entram daqui, sem repetir os nomes nesta lista */
    const soma = (r) => { if (typeof r !== 'string' || !r) return; const v = verbo(r); if (!v) return; const a = o[v] || (o[v] = []); if (a.indexOf(r) < 0) a.push(r); };
    try { const D = (window.Func378 && Func378.DEF) || {}; Object.keys(D).forEach((t) => D[t].forEach((d) => { if (Array.isArray(d.rot)) d.rot.forEach(soma); (d.extra || []).forEach((x) => soma(x.rot)); })); } catch (e) { /* ignora */ }
    try { const U = (window.UsarAparelho379 && UsarAparelho379.FIXOS) || {}; Object.keys(U).forEach((t) => soma(U[t])); ['ligar (interruptor)', 'desligar (interruptor)', 'chamar o elevador', 'digitar o andar de destino (elevador)', 'escolher o andar (painel do elevador)', 'abrir a cancela', 'fechar a cancela'].forEach(soma); } catch (e) { /* ignora */ }
    VISTAS.forEach((v, r) => { if (!v) return; const a = o[v] || (o[v] = []); if (a.indexOf(r) < 0) a.push(r); });
    return o;
  }
  /* as ações do que está na mira agora (3D aberto) */
  function naMira() { try { return window.View3D && View3D._container && View3D._container.isConnected && window.Interacao && Interacao.resolverTodos ? Interacao.resolverTodos(View3D).map((a) => String(a.rotulo || '')).filter(Boolean) : []; } catch (e) { return []; } }
  window.AcoesE375 = { LISTA, todas, naMira, verbo };
})();
