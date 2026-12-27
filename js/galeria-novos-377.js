/* js/galeria-novos-377.js — [377ª rodada] QUANDO CADA MODELO ENTROU NO CATÁLOGO (window.GaleriaNovos377)
 *
 * Pedidos (verbatim):
 *  • 377ª: "o efeito de ter uma luz de vela que fica dentro do objeto é um indicativo de objeto novo. Deixe ativado, por padrão, este destaque de
 *    objeto novo. Quando o objeto for novo, deve ter algum indicativo no seu title, também."
 *  • [378ª] "Deve ter opções por tempo. Por exemplo, nos últimos 3 dias, nas última semana ou uma porção de tempo personalizada."
 *
 * V: uma linha por versão que trouxe modelos: [versão, dia e hora em que ela entrou no app (UTC), rodada, modelos]. A lista sai da comparação do
 * catálogo inteiro entre cada versão e a anterior. "tipo" = o tipo inteiro; "tipo|a,b" = só esses modelos dele. Versão 0 = só o dia é conhecido.
 * D: o que já existia quando essa comparação começou (v1230): [rodada, dia, tipos], com o dia da rodada em que o arquivo do tipo nasceu. O que não
 * está em nenhuma das duas é mais antigo e não tem data. JavaScript global puro; funciona em file:///. */
(function () {
  'use strict';
  const V = [
    [1335, '2026-12-27T06:00', 380, 'conteiner-carga;cancela-poste;cancela-haste;cancela_auto;grua-torre;ar-condicionado|split12;ar-condicionado|cassete;ar-condicionado|pisoteto36;ar-condicionado|portatil;ar-condicionado|janela10;ar-condicionado|condensadora12;ar-condicionado|dutado;ar-condicionado|vertical;ar-condicionado|condensadora_vertical;ar-condicionado|condensadora_redonda'],
    [1333, '2026-12-26T06:30', 379, 'torre-treino379;torre-radio379;heliponto379'],
    [1328, '2026-12-25T13:18', 378, 'bomba-agua378;boia-caixa378;cisterna378'],
    [1327, '2026-12-24T22:05', 378, 'rolo-filme|filme_jardim,filme_noir,filme_intervalo;sala-cinema;cinema-movel;poltrona-cinema;projetor-cinema;predio-cinema'],
    [1316, '2026-12-24T03:23', 377, 'ar-central362|rede'],
    [1313, '2026-12-23T23:56', 377, 'controle-ar377'],
    [1312, '2026-12-23T23:13', 377, 'isopor377;risco-compasso377'],
    [1308, '2026-12-23T20:17', 376, 'oficina-xilografia376;oficina-bisheng376;prensa-gutenberg376;maquina-diferencial376;abaco376;turing376;ula-rele376;ribossomo376'],
    [1307, '2026-12-23T19:30', 376, 'impressora3d376;peca-impressa376;parte-impressora3d376'],
    [1306, '2026-12-23T18:15', 376, 'maq-isopor366|bolas,bola100,bola75,bola50,bola25,bolasPlan;maquete366|solar,ponte,dado'],
    [1305, '2026-12-23T17:55', 376, 'rolo-filme|virgem_5m,virgem_17m,virgem_30m_cor;hidraulica364|joelho_lr,te_lr,curva90,cruzeta,uniao,registro_gaveta,registro_pressao,retencao,hidrometro,flange_caixa,juncao45,ralo'],
    [1303, '2026-12-23T16:53', 376, 'cao376;gato376;pomba376;pena-escrever376;pote-tinta376'],
    [1302, '2026-12-23T16:26', 376, 'janela|ferr:veneziana376;pintura-famosa376;quadro-negro376;giz-quadro376;gargula-janela376'],
    [1301, '2026-12-23T15:58', 376, 'gravura-biblica376;apocrifo-tome;apocrifo-filipe;apocrifo-judas;apocrifo-maria;apocrifo-pedro;apocrifo-protoevangelho;apocrifo-infancia;apocrifo-pseudomateus;apocrifo-nicodemos;apocrifo-hebreus;apocrifo-jeu2;apocrifo-pistis;apocrifo-odes;apocrifo-paulotecla;apocrifo-atospedro;apocrifo-atosjoao;apocrifo-atostome;apocrifo-abgar;apocrifo-laodicenses;apocrifo-didaque;apocrifo-barnabe;apocrifo-hermas;apocrifo-apocpedro;apocrifo-apocpaulo;apocrifo-esdras4;apocrifo-baruque2;apocrifo-enoque;apocrifo-jubileus;apocrifo-patriarcas;apocrifo-moises;apocrifo-isaias;apocrifo-adaoeva;apocrifo-asenate;apocrifo-salmo151;apocrifo-manasses;apocrifo-tobias;apocrifo-judite;apocrifo-sabedoria;apocrifo-eclesiastico;apocrifo-baruc;apocrifo-1macabeus;apocrifo-2macabeus;apocrifo-ester-grego;apocrifo-daniel-grego;livro-selos376'],
    [1299, '2026-12-23T15:33', 376, 'calcado-direito;calcado-esquerdo'],
    [1294, '2026-12-23T10:27', 375, 'apocalipse375;taca-ira375;profetas375;genesis375;ceia375;ceia-posta375'],
    [1293, '2026-12-23T09:24', 375, 'pasta375;medir375;barraca375;forro-regua375;corcunda375'],
    [1292, '2026-12-23T08:50', 375, 'pc_hd_externo;pc_ssd_externo'],
    [1288, '2026-12-23T06:10', 375, 'lanca-santa375'],
    [1287, '2026-12-23T05:32', 375, 'rolo-filme|filme_almoco,filme_barco,filme_muro,filme_serpentina,filme_lua,filme_traco,filme_cavalo,filme_cidade,filme_gato,filme_teste'],
    [0, '2026-12-21', 374, 'reliquia374;templo374;pedra-negra374;controle-tv374'],
    [1268, '2026-12-19T03:24', 369, 'telha361|maxiplac369,onda50369,fibroGrande369,fibro8369,fibro5369,tp25369,tp100369'],
    [1267, '2026-12-18T23:51', 369, 'portao-automatico369'],
    [1266, '2026-12-18T23:43', 369, 'placa369;tomada369'],
    [1265, '2026-12-18T23:33', 369, 'bebedouro369;vegetacao369;perfilado369;guardanapo369'],
    [1257, '2026-12-17T23:38', 368, 'estacao-solda-bancada368;cuba-corrosao368;insoladora368;laminadora368;furadeira-pcb368;guilhotina-pcb368;solda-onda368;forno-refusao368'],
    [1256, '2026-12-17T23:28', 368, 'bancada-eletronica368;rele368;terminal368;barra-pinos368;cabo368'],
    [1255, '2026-12-17T23:15', 368, 'grelha-canaleta368;cantoneira-canaleta368;portao-tubos368;grade-tubos368'],
    [1254, '2026-12-17T23:08', 368, 'placa-mapa368'],
    [1253, '2026-12-17T22:59', 368, 'marco-comemorativo364|inclinado368'],
    [1243, '2026-12-16T22:23', 367, 'micro-ondas|embutir'],
    [1239, '2026-12-16T06:15', 366, 'piramide-gize366;partenon366;panteao366;muralha-china366;hagia-sophia366;notre-dame366;duomo-florenca366;torre-eiffel366;golden-gate366;empire-state366;opera-sydney366;catedral-brasilia366;millau366;burj-khalifa366;ponte-hzmb366;sphere366;taj-mahal366;humayun366;itimad366;mesquita-xa366;registan366;mesquita-azul366'],
    [1238, '2026-12-16T02:11', 366, 'casa-madeira366'],
    [1237, '2026-12-16T01:34', 366, 'maq-cartaz366;maq-papelao366;maq-isopor366;maq-parana366;maq-pluma366;maq-balsa366;maq-palitos366;maq-cola366;maq-corte366;maq-acabamento366;maquete366'],
    [1236, '2026-12-16T01:11', 366, 'janela|ferr:aluminio_veneziana366;vela366;piso-tatil366;robo-ajudante']
  ];
  const D = [
    [365, '2026-12-15', 'impressora;verdura365;legume365;abridor-lata365'],
    [364, '2026-12-14', 'hidraulica364;marco-comemorativo364;tanque-guerra364;tanque364;canhao364;bala-canhao364;catapulta364;trabuco364;balista364;ariete364;torre-cerco364;armas-mao364'],
    [363, '2026-12-13', 'pc-descricao363;jarra-cafe363;modulo-piso363;minimotor-363;esponja-363;sabao-barra-363;caderno-363;bloco-anotacoes-363;panetone-363;barra-metal-365;serra-metais-363;serra-madeira-363;roda-dagua-363;camera-foto-363;placa-solar-363;aquecedor-solar-363;robo-anotador363;planilha-impressa363'],
    [362, '2026-12-06', 'grelha362;paroquia362;piso-modular362;tampa-visita362;banco-jardim362;compressor-ar362;chiller362;luminaria-petala362;ar-central362'],
    [361, '2026-12-06', 'macaneta361;madeira-telhado361;estrutura-cobertura361;telha361;telhado361;arvore-madeira361;peca-madeira361;prendedor361;bandeja361;forma361;centrifuga361;autoclave361;cortina-leve361;motor361;redutor361;eixo361;helice361;animal361;ave361;inseto361;aranha361;teia361;flor361;colmeia361;formigueiro361;robo-abelha361;robo-formiga361;robo-limpador361;robo-copeiro361;varal361;cesto-roupa361'],
    [360, '2026-12-06', 'colchao;placa-transito;grama-rolo;adaptador;aviao;aviao-jatinho;dirigivel;helicoptero'],
    [359, '2026-12-04', 'piso-industrial;meio-fio'],
    [358, '2026-12-03', 'divisoria-mesa37;tabua-juncao-mesa37;calha-mesa37'],
    [357, '2026-12-02', 'armario-azul-357;armario-vitrine-357;pia-gabinete-357;carrinho-auxiliar-357;escada-jaco-357;mesa-laboratorio-357;estante-avulsa-357;gerador-funcoes-357;osciloscopio-357;multimetro-357;medidor-demo-357;fonte-lab-357;cabo-lab-357;bobina-357;nucleo-ferro-357;placa-circuitos-357;dinamo-357;placa-lampadas-357;wimshurst-357;van-de-graaff-357;pendulo-357;jornal-357;fonte-mini-pc-357'],
    [355, '2026-11-30', 'caixa-primeiros-socorros'],
    [354, '2026-11-30', 'grade-protecao;arvore-natal;pisca-pisca'],
    [352, '2026-11-19', 'pilha'],
    [344, '2026-11-14', 'painel-depuracao'],
    [339, '2026-11-10', 'cabine-sanitaria;banco-vestiario;placa-sanitario'],
    [335, '2026-11-08', 'teclado-acesso;campainha'],
    [328, '2026-11-03', 'rodape'],
    [326, '2026-11-03', 'caixinha-musica;caixa-surpresa;animatronico;palhaco-circo'],
    [321, '2026-11-02', 'plotter-calcomp565;ibm-pc-5150;disquete-525'],
    [320, '2026-11-01', 'livro;fabrica-papel;fabrica-livros;biblia;farol'],
    [316, '2026-11-01', 'coliseu;torre-pisa'],
    [315, '2026-10-31', 'palete;paleteira;empilhadeira;bola-futebol;estadio-futebol'],
    [314, '2026-10-31', 'adaptador-tomada;adaptador-video;cadeado;garrafa-agua;filtro-agua;fita-adesiva;midia-disco;fita-cassete;aparelho-cassete;legume;mercearia;caixa-cabo-rede;tampa-bueiro;gradil-pedestre;fruteira;escorredor-louca;cinematografo;rolo-filme;grua-torre;xadrez;motocicleta;trator;barco;canoa;navio'],
    [297, '2026-10-28', 'antena-tv-externa;pc-tampa-lateral;pc-painel-frontal'],
    [296, '2026-10-27', 'testador-fonte-atx;case-hd-externo;case-hd-painel;suporte-case-hd;case-hd-tampa;parafuso-case-hd;fonte-12v-adaptador;parafuso-6-32;vaso-cultivo;semente-pacote;tesoura-poda'],
    [293, '2026-10-26', 'fosforo;monitor-crt;tv-crt;porta-enrolar;lombada'],
    [284, '2026-10-24', 'rufo-pingadeira'],
    [283, '2026-10-24', 'calha-cocho'],
    [282, '2026-10-23', 'patamar'],
    [281, '2026-10-23', 'antena-wifi;fresadora-cnc;estacao-solda;pcb-montada;mochila;globo-terrestre;planetario;sabao-liquido;dispenser;pano-chao;tapete;pote;margarina;cortador-grama;muro;portao-metal;tela-protecao;pneu;pincel-quadro;apagador-quadro;calcada'],
    [280, '2026-10-23', 'talher;copo;caneca;xicara;prato;pires;bule;panela;armario-parede;espelheira;cama;roupeiro;escrivaninha;saboneteira;vassoura;pa-lixo;rodo;toalha-mesa;toalha;fruta;pacote-alimento;pao;leite;doce;roupa;calcado;torneira-jardim;mangueira;pazinha-jardim;regador;pulverizador;aspersor;despensa;jarra-cafe;aspirador;enceradeira;extensao;filtro-linha;lampada;soquete;caneta;lapis;borracha;apontador;regua;tesoura;farmacia;higiene;desentupidor;agua-sanitaria;cesto-roupas;alicate;martelo;pa;enxada;pe-de-cabra;nivel;maleta-ferramentas;chave-fenda;chave-boca;furadeira;fixador;oculos;fone;vidro;madeira-construcao;porteira;cercado;fosforos;lata;alarme-residencial;cerca-eletrica;portao-automatico;controle-portao;protoboard;componente-eletronico;fonte-bancada;multimetro;transformador;placa-circuito;motor-eletronica;rele;caminhao-lixo;conteiner-lixo;saco-lixo;parede-tijolo'],
    [278, '2026-10-22', 'chave;tampa-passa-fios'],
    [274, '2026-10-22', 'caixa-chaves;lajota-concreto'],
    [269, '2026-10-21', 'predio-estilo'],
    [268, '2026-10-21', 'empresa-metro'],
    [265, '2026-10-20', 'vitrine-exposicao'],
    [264, '2026-10-20', 'piso-patamares'],
    [262, '2026-10-20', 'transformador-poste'],
    [260, '2026-10-20', 'maquina-lavar;fogao;liquidificador;chaleira-eletrica;torradeira;air-fryer;lava-loucas;secadora;coifa;botijao-gas;emissora-jornalismo'],
    [256, '2026-10-19', 'robo-policial;drone-patrulha;trem-composicao;trem-motor;trem-vagao;escada-aluminio;escada-marinheiro;escada-incendio'],
    [255, '2026-10-19', 'rampa;canteiro'],
    [253, '2026-10-19', 'mural;placa-suspensa;quadro-sinalizacao;cobogo;tesoura-telhado;dg-telefonia;placa-ligacao;caixa-hidrante;rede-antipassaros;passarinheiro'],
    [252, '2026-10-17', 'cobertura-translucida;luz;vazio;armadura;lattice;alto-falante'],
    [251, '2026-10-15', 'oficina-mecanica;lava-jato'],
    [247, '2026-10-15', 'tuneladora;construtora-viaria;maquina-obra;estacionamento-predio;residencial-predio;lavanderia;lavadora-industrial;secadora-industrial;lava-seca-empilhada;lan-house'],
    [239, '2026-10-13', 'predio-configuravel;montador-descricao'],
    [238, '2026-10-13', 'arranha-ceu-compacto'],
    [237, '2026-10-13', 'torre-relogio-vitoriana;torre-relogio-campanario;torre-relogio-estacao;torre-relogio-praca;torre-relogio-mourisca;escola-infantil;escola-fundamental;escola-vertical;escola-tecnica;escola-rural;sirene-escolar;igreja-romanica;igreja-gotica;igreja-barroca;igreja-bizantina;igreja-moderna;templo-evangelico;capela-rural;cemiterio-tradicional;cemiterio-parque;cemiterio-vertical;cemiterio-paroquial;cemiterio-militar'],
    [235, '2026-10-12', 'vidro-entrada'],
    [234, '2026-10-12', 'computador-rele;museu-tecnologia;biblioteca'],
    [233, '2026-10-12', 'erb;emissora-tv;emissora-radio;central-telefonica;tomada-telefone;secretaria-eletronica;robo-secretaria;smartphone;radio-receptor;tv-receptor;armario-telecom;piano;opera-garnier;teatro-colon;teatro-municipal;teatro-elisabetano;teatro-arena;teatro-black-box;teatro-anfiteatro'],
    [231, '2026-10-12', 'usina-hidreletrica;usina-eolica;usina-solar;usina-heliotermica;usina-gas;usina-carvao;usina-nuclear;usina-biomassa;usina-geotermica;usina-maremotriz;torre-transmissao;subestacao;setor-render;megatorre'],
    [230, '2026-10-12', 'estrada;empresa-ferroviaria'],
    [228, '2026-10-11', 'pulpito;cortina'],
    [223, '2026-10-10', 'viga-calha;abobada-berco;viga-parapeito;cupula-fechamento;pingadeira;emenda-calha'],
    [220, '2026-10-09', 'forro-modular;robo-operario;detector-fumaca'],
    [214, '2026-10-08', 'letreiro-corporativo'],
    [213, '2026-10-07', 'maquina-tracao;quadro-comando-elevador;limitador-velocidade;elevador-teclado;rampa-veicular;balcao-recepcao;placa-saida;arranha-ceu'],
    [212, '2026-10-07', 'duto-hvac;difusor-ar;tubo-agua;busway;prumada-dados;reservatorio-agua;edificio-modular'],
    [210, '2026-10-07', 'onibus'],
    [206, '2026-10-07', 'predio-residencial;galpao-industrial;gerador-cidade'],
    [202, '2026-10-07', 'terreno'],
    [201, '2026-10-07', 'empresa-servicos'],
    [200, '2026-10-07', 'ete;eta'],
    [199, '2026-10-07', 'pedestre'],
    [198, '2026-10-07', 'ferrovia;estacao-ferroviaria'],
    [196, '2026-10-07', 'via-urbana;semaforo;ponto-onibus;hidrante;arvore-urbana'],
    [195, '2026-10-07', 'predio-comercial'],
    [194, '2026-10-07', 'posto-combustivel;bomba-combustivel;tanque-combustivel;totem-preco;cone;quartel-bombeiros;delegacia-policia;hospital'],
    [193, '2026-10-07', 'carro'],
    [191, '2026-10-07', 'poste'],
    [190, '2026-10-07', 'pilar;viga;servidor_rack;eletrocalha;canaleta;leito;eletroduto;robo;robo-limpeza;robo-copa;robo-recepcionista;elevador-cabine;elevador-botao-chamada;casa-robo;casa-robo-telhado;vaga-estacionamento;cancela-poste;cancela-haste;interruptor-remoto'],
    [189, '2026-10-06', 'luminaria'],
    [188, '2026-10-06', 'geladeira;ar-condicionado;ventilador;bebedouro;pia;cafeteira;mictorio;chuveiro-eletrico;motor-trifasico;micro-ondas'],
    [187, '2026-10-06', 'mesa;cadeira;poltrona;armario;estante;caixa-som;extintor;lixeira;planta;caixa-generica'],
    [186, '2026-10-06', 'arquivo;quadro;quadro-parede;quadro-mesa;gabinete;monitor;estabilizador;teclado;mouse;telefone;grampeador;calculadora;gabinete2;monitor2;teclado2;mouse2']
  ];
  const M = new Map(), T = new Map(), rodadas = [...new Set(V.map((v) => v[2]))].sort((a, b) => b - a);
  V.forEach(([versao, d, rodada, l]) => {
    const e = { t: versao ? Date.parse(d + 'Z') : Date.parse(d + 'T12:00'), rodada, versao: versao || null, dia: !versao };
    l.split(';').forEach((x) => { const [t, ms] = x.split('|'); if (ms == null) T.set(t, e); else ms.split(',').forEach((m) => M.set(t + '|' + m, e)); });
  });
  D.forEach(([rodada, d, l]) => { const e = { t: Date.parse(d + 'T12:00'), rodada, versao: null, dia: true }; l.split(';').forEach((t) => { if (!T.has(t)) T.set(t, e); }); });
  /** { t (ms), rodada, versao, dia: só o dia é conhecido } ou null (mais antigo que o registro) */
  const entrada = (tipo, modelo) => M.get(tipo + '|' + (modelo || '')) || T.get(tipo) || null;
  window.GaleriaNovos377 = { entrada, rodadas };
})();
