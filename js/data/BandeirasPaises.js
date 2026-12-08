/* js/data/BandeirasPaises.js — [165ª rodada, 05/10/2026] Bandeiras nacionais desenhadas em canvas (window.BandeirasPaises).
 *
 * Pedido: "Deve ter vários tamanhos de bandeiras com os países. Pesquise na internet as bandeiras."
 * Por que desenho vetorial e não imagem: o app roda offline em file:/// e uma imagem de arquivo local "suja" o canvas (o WebGL recusa a textura);
 * desenhar no canvas não tem esse problema e ocupa poucos KB. Cada bandeira é uma lista de operações geométricas sobre a proporção OFICIAL do
 * país (altura:comprimento — ex.: Brasil 7:10, EUA 10:19, Reino Unido 1:2, Suíça 1:1, Nepal recortado). Cores pelas especificações oficiais
 * (valores RGB publicados pelos governos / Flags of the World). Brasões e emblemas muito detalhados (ex.: México, Espanha, Portugal) entram
 * SIMPLIFICADOS (escudo com as cores principais) — a bandeira continua reconhecível no tamanho em que aparece no cenário.
 *
 * [165ª, depois] Pedido do usuário: "SVGs para bandeiras podem ser mais úteis" (Wikimedia Commons). Os SVGs oficiais das 197 bandeiras estão em
 *   js/data/BandeirasSVG.js (≈ 1,9 MB) e são carregados SOB DEMANDA (só quando uma bandeira de país aparece): o desenho vetorial abaixo aparece na hora
 *   e é trocado pelo SVG do Commons assim que ele carrega (canvas.__svgPronto / callback). A proporção usada é a do SVG oficial.
 * Operações (x e larguras em fração do COMPRIMENTO W; y e alturas em fração da ALTURA H; raios em fração de H):
 *   ['H', cores, pesos?]            faixas horizontais (de cima para baixo)       ['V', cores, pesos?]  faixas verticais (da tralha para a ponta)
 *   ['R', x, y, w, h, cor]          retângulo                                      ['C', x, y, r, cor]  círculo
 *   ['S', x, y, r, cor, rot?, n?]   estrela de n pontas (5)                       ['P', [[x,y]…], cor]  polígono
 *   ['T', cor, d, y0?, y1?]         triângulo na tralha (ponta em x = d)          ['N', cor, x, t]      cruz nórdica (braço vertical em x; espessura t·H)
 *   ['+', cor, t, l]                cruz central (espessura t, braço l)          ['X', cor, t]         aspa (cruz de Santo André)
 *   ['B', cor, t, dir]              faixa diagonal (dir 1 = ↗, -1 = ↘)            ['M', x, y, r, cor, dx, r2, fundo]  crescente (círculo − círculo deslocado dx·H)
 *   ['E', x, y, s, cores]           emblema/brasão simplificado (escudo)          ['UJ', x, y, w, h]    "Union Jack" (cantão das bandeiras da Commonwealth)
 *   ['SOL', x, y, r, cor, raios]    sol com raios                                 ['SS', x, y, r, cor, n, raio] n estrelas em círculo
 */
(function () {
  'use strict';
  // cores frequentes
  const VM = '#ce1126', AZ = '#002868', BR = '#ffffff', PR = '#000000', AM = '#fcd116', VD = '#009e49', VDE = '#006a4e', LR = '#ff8c00', AZC = '#4aa3df';
  const PAISES = [
    // ─── Américas ───
    ['br', 'Brasil', 7 / 10, null],
    ['ar', 'Argentina', 5 / 8, [['H', ['#74acdf', BR, '#74acdf']], ['SOL', 0.5, 0.5, 0.12, '#f6b40e', 32]]],
    ['bo', 'Bolívia', 15 / 22, [['H', ['#d52b1e', '#f9e300', '#007934']], ['E', 0.5, 0.5, 0.26, ['#f9e300', '#007934', '#d52b1e']]]],
    ['cl', 'Chile', 2 / 3, [['H', [BR, '#d52b1e']], ['R', 0, 0, 1 / 3, 0.5, '#0039a6'], ['S', 1 / 6, 0.25, 0.15, BR]]],
    ['co', 'Colômbia', 2 / 3, [['H', ['#fcd116', '#003893', '#ce1126'], [2, 1, 1]]]],
    ['ec', 'Equador', 1 / 2, [['H', ['#ffdd00', '#034ea2', '#ed1c24'], [2, 1, 1]], ['E', 0.5, 0.47, 0.32, ['#034ea2', '#ffdd00', '#ed1c24']]]],
    ['gy', 'Guiana', 3 / 5, [['H', ['#009e49']], ['P', [[0, 0], [1, 0.5], [0, 1]], BR], ['P', [[0, 0.04], [0.93, 0.5], [0, 0.96]], '#fcd116'], ['P', [[0, 0], [0.5, 0.5], [0, 1]], PR], ['P', [[0, 0.06], [0.44, 0.5], [0, 0.94]], '#ce1126']]],
    ['py', 'Paraguai', 3 / 5, [['H', ['#d52b1e', BR, '#0038a8']], ['C', 0.5, 0.5, 0.12, '#ffffff'], ['C', 0.5, 0.5, 0.1, '#0038a8'], ['S', 0.5, 0.5, 0.05, '#fedf00']]],
    ['pe', 'Peru', 2 / 3, [['V', ['#d91023', BR, '#d91023']]]],
    ['sr', 'Suriname', 2 / 3, [['H', ['#377e3f', BR, '#b40a2d', BR, '#377e3f'], [2, 1, 4, 1, 2]], ['S', 0.5, 0.5, 0.2, '#ecc81d']]],
    ['uy', 'Uruguai', 2 / 3, [['H', [BR, '#0038a8', BR, '#0038a8', BR, '#0038a8', BR, '#0038a8', BR]], ['R', 0, 0, 0.375, 5 / 9, BR], ['SOL', 0.1875, 5 / 18, 0.12, '#fcd116', 16]]],
    ['ve', 'Venezuela', 2 / 3, [['H', ['#ffcc00', '#00247d', '#cf142b']], ['SS', 0.5, 0.56, 0.2, BR, 8, 0.035]]],
    ['us', 'Estados Unidos', 10 / 19, [['H', ['#b22234', BR, '#b22234', BR, '#b22234', BR, '#b22234', BR, '#b22234', BR, '#b22234', BR, '#b22234']], ['R', 0, 0, 0.4, 7 / 13, '#3c3b6e'], ['GRADE', 0.4, 7 / 13, BR]]],
    ['ca', 'Canadá', 1 / 2, [['V', ['#d80621', BR, '#d80621'], [1, 2, 1]], ['BORDO', 0.5, 0.5, 0.33, '#d80621']]],
    ['mx', 'México', 4 / 7, [['V', ['#006847', BR, '#ce1126']], ['C', 0.5, 0.5, 0.17, '#8c6c2e'], ['C', 0.5, 0.5, 0.13, BR], ['C', 0.5, 0.52, 0.09, '#6d4c1d']]],
    ['cu', 'Cuba', 1 / 2, [['H', ['#002a8f', BR, '#002a8f', BR, '#002a8f']], ['T', '#cf142b', 0.433], ['S', 0.144, 0.5, 0.13, BR]]],
    ['do', 'República Dominicana', 5 / 8, [['R', 0, 0, 0.5, 0.5, '#002d62'], ['R', 0.5, 0, 0.5, 0.5, '#ce1126'], ['R', 0, 0.5, 0.5, 0.5, '#ce1126'], ['R', 0.5, 0.5, 0.5, 0.5, '#002d62'], ['+', BR, 0.16, 1], ['E', 0.5, 0.5, 0.16, ['#002d62', '#ce1126', '#00843d']]]],
    ['ht', 'Haiti', 3 / 5, [['H', ['#00209f', '#d21034']], ['R', 0.38, 0.36, 0.24, 0.28, BR], ['E', 0.5, 0.5, 0.2, ['#016a16', '#00209f', '#d21034']]]],
    ['jm', 'Jamaica', 1 / 2, [['H', ['#009b3a']], ['P', [[0, 0], [0.5, 0.5], [0, 1]], PR], ['P', [[1, 0], [0.5, 0.5], [1, 1]], PR], ['X', '#fed100', 0.13]]],
    ['bs', 'Bahamas', 1 / 2, [['H', ['#00778b', '#ffc72c', '#00778b']], ['T', PR, 0.43]]],
    ['bb', 'Barbados', 2 / 3, [['V', ['#00267f', '#ffc726', '#00267f']], ['TRIDENTE', 0.5, 0.5, 0.36, PR]]],
    ['tt', 'Trinidad e Tobago', 3 / 5, [['H', ['#ce1126']], ['B', BR, 0.36, -1], ['B', PR, 0.26, -1]]],
    ['ag', 'Antígua e Barbuda', 2 / 3, [['H', ['#ce1126']], ['P', [[0, 0], [1, 0], [0.5, 1]], PR], ['SOL', 0.5, 0.42, 0.2, '#fcd116', 16, 'meio'], ['P', [[0.21, 0.42], [0.79, 0.42], [0.69, 0.62], [0.31, 0.62]], '#0072c6'], ['P', [[0.31, 0.62], [0.69, 0.62], [0.5, 1]], BR]]],
    ['dm', 'Dominica', 1 / 2, [['H', ['#006b3f']], ['R', 0, 0.416, 1, 0.056, '#fcd116'], ['R', 0, 0.472, 1, 0.056, PR], ['R', 0, 0.528, 1, 0.056, BR], ['R', 0.389, 0, 0.042, 1, '#fcd116'], ['R', 0.431, 0, 0.042, 1, PR], ['R', 0.473, 0, 0.042, 1, BR], ['C', 0.5, 0.5, 0.25, '#d41c30'], ['SS', 0.5, 0.5, 0.2, '#006b3f', 10, 0.04]]],
    ['gd', 'Granada', 3 / 5, [['H', ['#ce1126']], ['R', 0.083, 0.14, 0.834, 0.72, '#fcd116'], ['P', [[0.083, 0.14], [0.917, 0.14], [0.5, 0.5]], '#007a5e'], ['P', [[0.083, 0.86], [0.917, 0.86], [0.5, 0.5]], '#007a5e'], ['C', 0.5, 0.5, 0.12, '#ce1126'], ['S', 0.5, 0.5, 0.09, '#fcd116']]],
    ['kn', 'São Cristóvão e Névis', 2 / 3, [['P', [[0, 0], [1, 0], [0, 1]], '#009e49'], ['P', [[1, 0], [1, 1], [0, 1]], '#ce1126'], ['B', '#fcd116', 0.36, 1], ['B', PR, 0.26, 1], ['S', 0.37, 0.6, 0.09, BR], ['S', 0.63, 0.4, 0.09, BR]]],
    ['lc', 'Santa Lúcia', 1 / 2, [['H', ['#66ccff']], ['P', [[0.5, 0.1], [0.68, 0.9], [0.32, 0.9]], BR], ['P', [[0.5, 0.17], [0.65, 0.9], [0.35, 0.9]], PR], ['P', [[0.5, 0.5], [0.68, 0.9], [0.32, 0.9]], '#fcd116']]],
    ['vc', 'São Vicente e Granadinas', 2 / 3, [['V', ['#002674', '#fcd022', '#009e60'], [1, 2, 1]], ['P', [[0.37, 0.5], [0.44, 0.33], [0.47, 0.42]], '#009e60'], ['P', [[0.53, 0.42], [0.56, 0.33], [0.63, 0.5]], '#009e60'], ['P', [[0.43, 0.6], [0.5, 0.45], [0.57, 0.6], [0.5, 0.75]], '#009e60']]],
    ['bz', 'Belize', 3 / 5, [['H', ['#ce1126', '#003f87', '#ce1126'], [1, 8, 1]], ['C', 0.5, 0.5, 0.31, BR], ['E', 0.5, 0.5, 0.26, ['#008c45', '#6e4a1e', '#003f87']]]],
    ['cr', 'Costa Rica', 3 / 5, [['H', ['#002b7f', BR, '#ce1126', BR, '#002b7f'], [1, 1, 2, 1, 1]], ['C', 0.33, 0.5, 0.11, BR], ['E', 0.33, 0.5, 0.15, ['#002b7f', '#00a650', '#ffd100']]]],
    ['sv', 'El Salvador', 189 / 335, [['H', ['#0047ab', BR, '#0047ab']], ['E', 0.5, 0.5, 0.22, ['#ffd100', '#00a650', '#0047ab']]]],
    ['gt', 'Guatemala', 5 / 8, [['V', ['#4997d0', BR, '#4997d0']], ['C', 0.5, 0.5, 0.18, '#6ca33f'], ['C', 0.5, 0.5, 0.14, BR], ['E', 0.5, 0.5, 0.12, ['#f6e5a6', '#4997d0']]]],
    ['hn', 'Honduras', 1 / 2, [['H', ['#00bce4', BR, '#00bce4']], ['S', 0.5, 0.5, 0.05, '#00bce4'], ['S', 0.38, 0.42, 0.05, '#00bce4'], ['S', 0.38, 0.58, 0.05, '#00bce4'], ['S', 0.62, 0.42, 0.05, '#00bce4'], ['S', 0.62, 0.58, 0.05, '#00bce4']]],
    ['ni', 'Nicarágua', 3 / 5, [['H', ['#0067c6', BR, '#0067c6']], ['P', [[0.5, 0.39], [0.57, 0.61], [0.43, 0.61]], '#0067c6'], ['P', [[0.5, 0.43], [0.55, 0.59], [0.45, 0.59]], '#97c924']]],
    ['pa', 'Panamá', 2 / 3, [['R', 0, 0, 0.5, 0.5, BR], ['R', 0.5, 0, 0.5, 0.5, '#da121a'], ['R', 0, 0.5, 0.5, 0.5, '#072357'], ['R', 0.5, 0.5, 0.5, 0.5, BR], ['S', 0.25, 0.25, 0.14, '#072357'], ['S', 0.75, 0.75, 0.14, '#da121a']]],
    // ─── Europa ───
    ['pt', 'Portugal', 2 / 3, [['V', ['#006600', '#ff0000'], [2, 3]], ['C', 0.4, 0.5, 0.25, '#ffcc00'], ['C', 0.4, 0.5, 0.2, '#ff0000'], ['R', 0.34, 0.37, 0.12, 0.26, BR], ['R', 0.37, 0.42, 0.06, 0.16, '#003399']]],
    ['es', 'Espanha', 2 / 3, [['H', ['#aa151b', '#f1bf00', '#aa151b'], [1, 2, 1]], ['E', 0.32, 0.5, 0.3, ['#aa151b', '#f1bf00', '#c8b100']]]],
    ['fr', 'França', 2 / 3, [['V', ['#002395', BR, '#ed2939']]]],
    ['it', 'Itália', 2 / 3, [['V', ['#009246', BR, '#ce2b37']]]],
    ['de', 'Alemanha', 3 / 5, [['H', [PR, '#dd0000', '#ffce00']]]],
    ['gb', 'Reino Unido', 1 / 2, [['UJ', 0, 0, 1, 1]]],
    ['ie', 'Irlanda', 1 / 2, [['V', ['#169b62', BR, '#ff883e']]]],
    ['nl', 'Países Baixos', 2 / 3, [['H', ['#ae1c28', BR, '#21468b']]]],
    ['be', 'Bélgica', 13 / 15, [['V', [PR, '#fdda24', '#ef3340']]]],
    ['lu', 'Luxemburgo', 3 / 5, [['H', ['#ed2939', BR, '#00a1de']]]],
    ['ch', 'Suíça', 1, [['H', ['#da291c']], ['+', BR, 6 / 32, 20 / 32]]],
    ['at', 'Áustria', 2 / 3, [['H', ['#ed2939', BR, '#ed2939']]]],
    ['li', 'Liechtenstein', 3 / 5, [['H', ['#002b7f', '#ce1126']], ['COROA', 0.25, 0.27, 0.13, '#ffd83d']]],
    ['mc', 'Mônaco', 4 / 5, [['H', ['#ce1126', BR]]]],
    ['ad', 'Andorra', 7 / 10, [['V', ['#0018a8', '#fedf00', '#d0103a'], [8, 9, 8]], ['E', 0.5, 0.5, 0.3, ['#fedf00', '#d0103a', '#0018a8']]]],
    ['sm', 'San Marino', 3 / 4, [['H', [BR, '#5eb6e4']], ['E', 0.5, 0.5, 0.3, ['#5eb6e4', BR, '#f1bf31']]]],
    ['va', 'Vaticano', 1, [['V', ['#ffe000', BR]], ['E', 0.75, 0.5, 0.3, ['#ffe000', BR, '#b8a37e']]]],
    ['mt', 'Malta', 2 / 3, [['V', [BR, '#cf142b']], ['+', '#a0a0a0', 0.05, 0.16, 0.14, 0.14]]],
    ['gr', 'Grécia', 2 / 3, [['H', ['#0d5eaf', BR, '#0d5eaf', BR, '#0d5eaf', BR, '#0d5eaf', BR, '#0d5eaf']], ['R', 0, 0, 0.37, 5 / 9, '#0d5eaf'], ['R', 0, 2 / 9, 0.37, 1 / 9, BR], ['R', 0.1389, 0, 0.0926, 5 / 9, BR]]],
    ['cy', 'Chipre', 2 / 3, [['H', [BR]], ['P', [[0.28, 0.42], [0.38, 0.3], [0.55, 0.28], [0.72, 0.22], [0.7, 0.35], [0.56, 0.45], [0.38, 0.48]], '#d57800'], ['P', [[0.4, 0.62], [0.5, 0.7], [0.6, 0.62], [0.5, 0.66]], '#4e5b31']]],
    ['dk', 'Dinamarca', 28 / 37, [['H', ['#c8102e']], ['N', BR, 14 / 37, 4 / 28]]],
    ['se', 'Suécia', 5 / 8, [['H', ['#006aa7']], ['N', '#fecc00', 6.5 / 16, 2 / 10]]],
    ['no', 'Noruega', 8 / 11, [['H', ['#ba0c2f']], ['N', BR, 8 / 22, 4 / 16], ['N', '#00205b', 8 / 22, 2 / 16]]],
    ['fi', 'Finlândia', 11 / 18, [['H', [BR]], ['N', '#002f6c', 6.5 / 18, 3 / 11]]],
    ['is', 'Islândia', 18 / 25, [['H', ['#02529c']], ['N', BR, 9 / 25, 4 / 18], ['N', '#dc1e35', 9 / 25, 2 / 18]]],
    ['ee', 'Estônia', 7 / 11, [['H', ['#0072ce', PR, BR]]]],
    ['lv', 'Letônia', 1 / 2, [['H', ['#9e3039', BR, '#9e3039'], [2, 1, 2]]]],
    ['lt', 'Lituânia', 3 / 5, [['H', ['#fdb913', '#006a44', '#c1272d']]]],
    ['pl', 'Polônia', 5 / 8, [['H', [BR, '#dc143c']]]],
    ['cz', 'Tchéquia', 2 / 3, [['H', [BR, '#d7141a']], ['T', '#11457e', 0.5]]],
    ['sk', 'Eslováquia', 2 / 3, [['H', [BR, '#0b4ea2', '#ee1c25']], ['E', 0.32, 0.5, 0.4, ['#ee1c25', BR, '#0b4ea2']]]],
    ['hu', 'Hungria', 1 / 2, [['H', ['#ce2939', BR, '#477050']]]],
    ['si', 'Eslovênia', 1 / 2, [['H', [BR, '#005da4', '#ed1c24']], ['E', 0.28, 0.4, 0.3, ['#005da4', BR, '#ed1c24']]]],
    ['hr', 'Croácia', 1 / 2, [['H', ['#ff0000', BR, '#171796']], ['XADREZ', 0.5, 0.5, 0.3, '#ff0000', BR]]],
    ['ba', 'Bósnia e Herzegovina', 1 / 2, [['H', ['#002395']], ['P', [[0.27, 0], [0.73, 0], [0.73, 1]], '#fecb00'], ['DIAGEST', '#ffffff']]],
    ['rs', 'Sérvia', 2 / 3, [['H', ['#c6363c', '#0c4076', BR]], ['E', 0.36, 0.48, 0.42, ['#c6363c', BR, '#edb92e']]]],
    ['me', 'Montenegro', 1 / 2, [['H', ['#c40308']], ['R', 0.025, 0.05, 0.95, 0.9, '#d4af37'], ['R', 0.04, 0.08, 0.92, 0.84, '#c40308'], ['E', 0.5, 0.5, 0.45, ['#d4af37', '#1d5e91', '#6d8c3e']]]],
    ['mk', 'Macedônia do Norte', 1 / 2, [['H', ['#d20000']], ['RAIOS', 0.5, 0.5, '#ffe600', 8], ['C', 0.5, 0.5, 0.17, '#d20000'], ['C', 0.5, 0.5, 0.14, '#ffe600']]],
    ['al', 'Albânia', 5 / 7, [['H', ['#e41e20']], ['AGUIA', 0.5, 0.5, 0.36, PR]]],
    ['xk', 'Kosovo', 5 / 7, [['H', ['#244aa5']], ['P', [[0.36, 0.36], [0.5, 0.33], [0.63, 0.45], [0.62, 0.6], [0.53, 0.75], [0.42, 0.7], [0.4, 0.55]], '#d0a650'], ['SS', 0.5, 0.42, 0.26, BR, 6, 0.04, 'arco']]],
    ['bg', 'Bulgária', 3 / 5, [['H', [BR, '#00966e', '#d62612']]]],
    ['ro', 'Romênia', 2 / 3, [['V', ['#002b7f', '#fcd116', '#ce1126']]]],
    ['md', 'Moldávia', 1 / 2, [['V', ['#0046ae', '#ffd200', '#cc092f']], ['E', 0.5, 0.5, 0.36, ['#b07e55', '#cc092f', '#0046ae']]]],
    ['ua', 'Ucrânia', 2 / 3, [['H', ['#0057b7', '#ffd700']]]],
    ['by', 'Belarus', 1 / 2, [['H', ['#c8313e', '#4aa657'], [2, 1]], ['R', 0, 0, 1 / 9, 1, BR], ['ORNAMENTO', 0, 0, 1 / 9, 1, '#c8313e']]],
    ['ru', 'Rússia', 2 / 3, [['H', [BR, '#0039a6', '#d52b1e']]]],
    // ─── Ásia e Oriente Médio ───
    ['tr', 'Turquia', 2 / 3, [['H', ['#e30a17']], ['M', 0.25, 0.5, 0.25, BR, 0.0625, 0.2, '#e30a17'], ['S', 0.4167, 0.5, 0.125, BR, -18]]],
    ['ge', 'Geórgia', 2 / 3, [['H', [BR]], ['+', '#ff0000', 0.2, 1], ['CRUZ4', '#ff0000']]],
    ['am', 'Armênia', 1 / 2, [['H', ['#d90012', '#0033a0', '#f2a800']]]],
    ['az', 'Azerbaijão', 1 / 2, [['H', ['#00b5e2', '#ef3340', '#509e2f']], ['M', 0.47, 0.5, 0.15, BR, 0.0333, 0.125, '#ef3340'], ['S', 0.555, 0.5, 0.06, BR, 0, 8]]],
    ['kz', 'Cazaquistão', 1 / 2, [['H', ['#00afca']], ['SOL', 0.5, 0.45, 0.17, '#fec50c', 32], ['ORNAMENTO', 0.03, 0, 0.07, 1, '#fec50c']]],
    ['uz', 'Uzbequistão', 1 / 2, [['H', ['#0099b5', '#ce1126', BR, '#ce1126', '#1eb53a'], [31, 1, 30, 1, 31]], ['M', 0.13, 0.17, 0.12, BR, 0.04, 0.11, '#0099b5'], ['SS3', 0.32, 0.17, '#ffffff']]],
    ['tm', 'Turcomenistão', 2 / 3, [['H', ['#00843d']], ['R', 0.11, 0, 0.12, 1, '#d22630'], ['ORNAMENTO', 0.11, 0.05, 0.12, 0.9, '#f0b323'], ['M', 0.36, 0.25, 0.1, BR, 0.04, 0.09, '#00843d']]],
    ['kg', 'Quirguistão', 3 / 5, [['H', ['#e8112d']], ['SOL', 0.5, 0.5, 0.2, '#ffef00', 40], ['C', 0.5, 0.5, 0.12, '#e8112d'], ['C', 0.5, 0.5, 0.1, '#ffef00']]],
    ['tj', 'Tajiquistão', 1 / 2, [['H', ['#cc0000', BR, '#006600'], [2, 3, 2]], ['COROA', 0.5, 0.5, 0.12, '#f8c300'], ['SS', 0.5, 0.52, 0.2, '#f8c300', 7, 0.03, 'arco']]],
    ['af', 'Afeganistão (Emirado Islâmico, desde 2021)', 1 / 2, [['H', [BR]], ['TEXTO', 0.5, 0.45, 0.2, PR, 'لا إله إلا الله محمد رسول الله']]],
    ['af_r', 'Afeganistão (República Islâmica, 2013–2021 — assento na ONU)', 2 / 3, [['V', [PR, '#be0000', '#009900']], ['E', 0.5, 0.5, 0.36, [BR, '#be0000', PR]]]],
    ['ir', 'Irã', 4 / 7, [['H', ['#239f40', BR, '#da0000']], ['EMBLEMA_IR', 0.5, 0.5, 0.2, '#da0000']]],
    ['iq', 'Iraque', 2 / 3, [['H', ['#ce1126', BR, PR]], ['TEXTO', 0.5, 0.5, 0.18, '#007a3d', 'الله أكبر']]],
    ['sy', 'Síria', 2 / 3, [['H', ['#007a3d', BR, PR]], ['S', 0.3, 0.5, 0.11, '#ce1126'], ['S', 0.5, 0.5, 0.11, '#ce1126'], ['S', 0.7, 0.5, 0.11, '#ce1126']]],
    ['lb', 'Líbano', 2 / 3, [['H', ['#ed1c24', BR, '#ed1c24'], [1, 2, 1]], ['CEDRO', 0.5, 0.5, 0.42, '#00a651']]],
    ['il', 'Israel', 8 / 11, [['H', [BR]], ['R', 0, 0.1, 1, 0.15, '#0038b8'], ['R', 0, 0.75, 1, 0.15, '#0038b8'], ['DAVI', 0.5, 0.5, 0.2, '#0038b8']]],
    ['ps', 'Palestina', 1 / 2, [['H', [PR, BR, '#009736']], ['T', '#ee2a35', 1 / 3]]],
    ['jo', 'Jordânia', 1 / 2, [['H', [PR, BR, '#007a3d']], ['T', '#ce1126', 0.5], ['S', 0.18, 0.5, 0.07, BR, 0, 7]]],
    ['sa', 'Arábia Saudita', 2 / 3, [['H', ['#006c35']], ['TEXTO', 0.5, 0.4, 0.16, BR, 'لا إله إلا الله محمد رسول الله'], ['R', 0.25, 0.68, 0.5, 0.03, BR]]],
    ['ye', 'Iêmen', 2 / 3, [['H', ['#ce1126', BR, PR]]]],
    ['om', 'Omã', 1 / 2, [['H', [BR, '#db161b', '#008000']], ['R', 0, 0, 0.25, 1, '#db161b'], ['E', 0.1, 0.17, 0.2, [BR, '#db161b']]]],
    ['ae', 'Emirados Árabes Unidos', 1 / 2, [['H', ['#00732f', BR, PR]], ['R', 0, 0, 0.25, 1, '#ff0000']]],
    ['qa', 'Catar', 11 / 28, [['H', ['#8a1538']], ['SERRA', 0.36, BR, 9]]],
    ['bh', 'Bahrein', 3 / 5, [['H', ['#ce1126']], ['SERRA', 0.3, BR, 5]]],
    ['kw', 'Kuwait', 1 / 2, [['H', ['#007a3d', BR, '#ce1126']], ['P', [[0, 0], [0.25, 1 / 3], [0.25, 2 / 3], [0, 1]], PR]]],
    ['in', 'Índia', 2 / 3, [['H', ['#ff9933', BR, '#138808']], ['RODA', 0.5, 0.5, 0.14, '#000080', 24]]],
    ['pk', 'Paquistão', 2 / 3, [['V', [BR, '#01411c'], [1, 3]], ['M', 0.62, 0.5, 0.3, BR, 0.07, 0.27, '#01411c'], ['S', 0.72, 0.36, 0.1, BR, 30]]],
    ['bd', 'Bangladesh', 3 / 5, [['H', ['#006a4e']], ['C', 0.45, 0.5, 0.33, '#f42a41']]],
    ['np', 'Nepal', 1.22, 'nepal'],
    ['bt', 'Butão', 2 / 3, [['P', [[0, 0], [1, 0], [0, 1]], '#ffd520'], ['P', [[1, 0], [1, 1], [0, 1]], '#ff4e12'], ['DRAGAO', 0.5, 0.5, 0.4, BR]]],
    ['lk', 'Sri Lanka', 1 / 2, [['H', ['#ffbe29']], ['R', 0.04, 0.07, 0.11, 0.86, '#00534e'], ['R', 0.15, 0.07, 0.11, 0.86, '#eb7400'], ['R', 0.29, 0.07, 0.67, 0.86, '#8d153a'], ['LEAO', 0.62, 0.5, 0.36, '#ffbe29']]],
    ['mv', 'Maldivas', 2 / 3, [['H', ['#d21034']], ['R', 0.17, 0.25, 0.66, 0.5, '#007e3a'], ['M', 0.52, 0.5, 0.17, BR, 0.05, 0.15, '#007e3a']]],
    ['cn', 'China', 2 / 3, [['H', ['#ee1c25']], ['S', 0.167, 0.25, 0.15, '#ffff00'], ['S', 0.333, 0.1, 0.05, '#ffff00', 23], ['S', 0.4, 0.2, 0.05, '#ffff00', 46], ['S', 0.4, 0.35, 0.05, '#ffff00', 70], ['S', 0.333, 0.45, 0.05, '#ffff00', 20]]],
    ['tw', 'Taiwan', 2 / 3, [['H', ['#fe0000']], ['R', 0, 0, 0.5, 0.5, '#000095'], ['SOL', 0.25, 0.25, 0.14, BR, 12], ['C', 0.25, 0.25, 0.075, '#000095'], ['C', 0.25, 0.25, 0.065, BR]]],
    ['jp', 'Japão', 2 / 3, [['H', [BR]], ['C', 0.5, 0.5, 0.3, '#bc002d']]],
    ['kr', 'Coreia do Sul', 2 / 3, [['H', [BR]], ['TAEGUK', 0.5, 0.5, 0.25]]],
    ['kp', 'Coreia do Norte', 1 / 2, [['H', ['#024fa2', BR, '#ed1c27', BR, '#024fa2'], [6, 1, 22, 1, 6]], ['C', 0.33, 0.5, 0.2, BR], ['S', 0.33, 0.5, 0.2, '#ed1c27']]],
    ['mn', 'Mongólia', 1 / 2, [['V', ['#c4272f', '#015197', '#c4272f']], ['SOYOMBO', 1 / 6, 0.5, 0.36, '#f9cf02']]],
    ['vn', 'Vietnã', 2 / 3, [['H', ['#da251d']], ['S', 0.5, 0.5, 0.3, '#ffff00']]],
    ['la', 'Laos', 2 / 3, [['H', ['#ce1126', '#002868', '#ce1126'], [1, 2, 1]], ['C', 0.5, 0.5, 0.2, BR]]],
    ['kh', 'Camboja', 16 / 25, [['H', ['#032ea1', '#e00025', '#032ea1'], [1, 2, 1]], ['TEMPLO', 0.5, 0.5, 0.4, BR]]],
    ['th', 'Tailândia', 2 / 3, [['H', ['#a51931', BR, '#2d2a4a', BR, '#a51931'], [1, 1, 2, 1, 1]]]],
    ['mm', 'Mianmar', 2 / 3, [['H', ['#fecb00', '#34b233', '#ea2839']], ['S', 0.5, 0.53, 0.45, BR]]],
    ['my', 'Malásia', 1 / 2, [['H', ['#cc0001', BR, '#cc0001', BR, '#cc0001', BR, '#cc0001', BR, '#cc0001', BR, '#cc0001', BR, '#cc0001', BR]], ['R', 0, 0, 0.5, 8 / 14, '#010066'], ['M', 0.18, 0.29, 0.21, '#ffcc00', 0.05, 0.18, '#010066'], ['S', 0.34, 0.29, 0.15, '#ffcc00', 0, 14]]],
    ['sg', 'Singapura', 2 / 3, [['H', ['#ef3340', BR]], ['M', 0.18, 0.25, 0.16, BR, 0.05, 0.14, '#ef3340'], ['SS', 0.27, 0.25, 0.08, BR, 5, 0.025]]],
    ['id', 'Indonésia', 2 / 3, [['H', ['#ce1126', BR]]]],
    ['bn', 'Brunei', 1 / 2, [['H', ['#f7e017']], ['B', BR, 0.17, -1], ['B', PR, 0.1, -1], ['E', 0.5, 0.5, 0.36, ['#cf1126', '#cf1126']]]],
    ['ph', 'Filipinas', 1 / 2, [['H', ['#0038a8', '#ce1126']], ['T', BR, 0.433], ['SOL', 0.144, 0.5, 0.11, '#fcd116', 8], ['S', 0.04, 0.1, 0.04, '#fcd116'], ['S', 0.04, 0.9, 0.04, '#fcd116'], ['S', 0.39, 0.5, 0.04, '#fcd116']]],
    ['tl', 'Timor-Leste', 1 / 2, [['H', ['#dc241f']], ['T', '#ffc726', 0.5], ['T', PR, 1 / 3], ['S', 0.11, 0.5, 0.15, BR, -30]]],
    // ─── África ───
    ['ao', 'Angola', 2 / 3, [['H', ['#cc092f', PR]], ['ENGRENAGEM', 0.5, 0.5, 0.3, '#ffcb00']]],
    ['mz', 'Moçambique', 2 / 3, [['H', ['#007168', BR, PR, BR, '#fce100'], [6, 1, 6, 1, 6]], ['T', '#d21034', 0.42], ['S', 0.14, 0.5, 0.17, '#fce100'], ['E', 0.14, 0.53, 0.12, [PR, BR]]]],
    ['cv', 'Cabo Verde', 10 / 17, [['H', ['#003893', BR, '#cf2027', BR, '#003893'], [6, 1, 1, 1, 3]], ['SS', 0.375, 0.583, 0.25, '#f7d116', 10, 0.04]]],
    ['gw', 'Guiné-Bissau', 1 / 2, [['H', ['#fcd116', '#009e49']], ['R', 0, 0, 1 / 3, 1, '#ce1126'], ['S', 1 / 6, 0.5, 0.17, PR]]],
    ['st', 'São Tomé e Príncipe', 1 / 2, [['H', ['#12ad2b', '#ffce00', '#12ad2b'], [2, 3, 2]], ['T', '#d21034', 1 / 4], ['S', 0.48, 0.5, 0.12, PR], ['S', 0.73, 0.5, 0.12, PR]]],
    ['gq', 'Guiné Equatorial', 2 / 3, [['H', ['#3e9a00', BR, '#e32118']], ['T', '#0073ce', 0.2], ['E', 0.5, 0.5, 0.25, [BR, '#3e9a00']]]],
    ['za', 'África do Sul', 2 / 3, [['H', ['#e03c31', '#001489'], [1, 1]], ['P', [[0, 0], [0.4, 0.4], [1, 0.4], [1, 0.6], [0.4, 0.6], [0, 1]], BR], ['P', [[0, 0.07], [0.37, 0.43], [1, 0.43], [1, 0.57], [0.37, 0.57], [0, 0.93]], '#007749'], ['P', [[0, 0.2], [0.3, 0.5], [0, 0.8]], '#ffb81c'], ['P', [[0, 0.27], [0.24, 0.5], [0, 0.73]], PR]]],
    ['na', 'Namíbia', 2 / 3, [['P', [[0, 0], [1, 0], [0, 1]], '#003580'], ['P', [[1, 0], [1, 1], [0, 1]], '#009543'], ['B', BR, 0.4, 1], ['B', '#d21034', 0.3, 1], ['SOL', 0.17, 0.25, 0.12, '#ffce00', 12]]],
    ['bw', 'Botsuana', 2 / 3, [['H', ['#75aadb', BR, PR, BR, '#75aadb'], [9, 1, 4, 1, 9]]]],
    ['zw', 'Zimbábue', 1 / 2, [['H', ['#006400', '#ffd200', '#d40000', PR, '#d40000', '#ffd200', '#006400']], ['T', BR, 0.43], ['S', 0.14, 0.5, 0.15, '#d40000']]],
    ['zm', 'Zâmbia', 2 / 3, [['H', ['#198a00']], ['R', 0.7, 0.4, 0.1, 0.6, '#de2010'], ['R', 0.8, 0.4, 0.1, 0.6, PR], ['R', 0.9, 0.4, 0.1, 0.6, '#ef7d00'], ['AGUIA', 0.85, 0.22, 0.2, '#ef7d00']]],
    ['mw', 'Malawi', 2 / 3, [['H', [PR, '#ce1126', '#339e35']], ['SOL', 0.5, 0.33, 0.13, '#ce1126', 31, 'meio']]],
    ['tz', 'Tanzânia', 2 / 3, [['P', [[0, 0], [1, 0], [0, 1]], '#1eb53a'], ['P', [[1, 0], [1, 1], [0, 1]], '#00a3dd'], ['B', '#fcd116', 0.4, 1], ['B', PR, 0.28, 1]]],
    ['ke', 'Quênia', 2 / 3, [['H', [PR, BR, '#bb0000', BR, '#006600'], [6, 1, 6, 1, 6]], ['ESCUDO_MASAI', 0.5, 0.5, 0.42]]],
    ['ug', 'Uganda', 2 / 3, [['H', [PR, '#fcdc04', '#d90000', PR, '#fcdc04', '#d90000']], ['C', 0.5, 0.5, 0.2, BR], ['GROU', 0.5, 0.5, 0.17, PR]]],
    ['rw', 'Ruanda', 2 / 3, [['H', ['#00a1de', '#fad201', '#20603d'], [2, 1, 1]], ['SOL', 0.83, 0.25, 0.1, '#e5be01', 24]]],
    ['bi', 'Burundi', 3 / 5, [['P', [[0, 0], [1, 0], [0.5, 0.5]], '#ce1126'], ['P', [[0, 1], [1, 1], [0.5, 0.5]], '#ce1126'], ['P', [[0, 0], [0.5, 0.5], [0, 1]], '#1eb53a'], ['P', [[1, 0], [0.5, 0.5], [1, 1]], '#1eb53a'], ['X', BR, 0.1], ['C', 0.5, 0.5, 0.29, BR], ['S', 0.5, 0.38, 0.06, '#ce1126', 0, 6], ['S', 0.43, 0.58, 0.06, '#ce1126', 0, 6], ['S', 0.57, 0.58, 0.06, '#ce1126', 0, 6]]],
    ['cd', 'Rep. Democrática do Congo', 3 / 4, [['H', ['#007fff']], ['B', '#f7d618', 0.3, 1], ['B', '#ce1021', 0.2, 1], ['S', 0.14, 0.2, 0.15, '#f7d618']]],
    ['cg', 'Congo', 2 / 3, [['P', [[0, 0], [0.7, 0], [0, 1]], '#009543'], ['P', [[1, 0], [1, 1], [0.3, 1]], '#dc241f'], ['P', [[0.7, 0], [1, 0], [0.3, 1], [0, 1]], '#fbde4a']]],
    ['ga', 'Gabão', 3 / 4, [['H', ['#009e60', '#fcd116', '#3a75c4']]]],
    ['cm', 'Camarões', 2 / 3, [['V', ['#007a5e', '#ce1126', '#fcd116']], ['S', 0.5, 0.5, 0.16, '#fcd116']]],
    ['cf', 'República Centro-Africana', 2 / 3, [['H', ['#003082', BR, '#289728', '#ffce00']], ['R', 0.44, 0, 0.12, 1, '#d21034'], ['S', 0.15, 0.125, 0.1, '#ffce00']]],
    ['td', 'Chade', 2 / 3, [['V', ['#002664', '#fecb00', '#c60c30']]]],
    ['ng', 'Nigéria', 1 / 2, [['V', ['#008751', BR, '#008751']]]],
    ['ne', 'Níger', 6 / 7, [['H', ['#e05206', BR, '#0db02b']], ['C', 0.5, 0.5, 0.14, '#e05206']]],
    ['bj', 'Benin', 2 / 3, [['H', ['#fcd116', '#e8112d']], ['R', 0, 0, 0.4, 1, '#008751']]],
    ['tg', 'Togo', 1 / 1.618, [['H', ['#006a4e', '#ffce00', '#006a4e', '#ffce00', '#006a4e']], ['R', 0, 0, 0.375, 0.6, '#d21034'], ['S', 0.1875, 0.3, 0.2, BR]]],
    ['gh', 'Gana', 2 / 3, [['H', ['#ce1126', '#fcd116', '#006b3f']], ['S', 0.5, 0.5, 0.16, PR]]],
    ['ci', 'Costa do Marfim', 2 / 3, [['V', ['#f77f00', BR, '#009e60']]]],
    ['bf', 'Burkina Faso', 2 / 3, [['H', ['#ef2b2d', '#009e49']], ['S', 0.5, 0.5, 0.16, '#fcd116']]],
    ['ml', 'Mali', 2 / 3, [['V', ['#14b53a', '#fcd116', '#ce1126']]]],
    ['sn', 'Senegal', 2 / 3, [['V', ['#00853f', '#fdef42', '#e31b23']], ['S', 0.5, 0.5, 0.16, '#00853f']]],
    ['gm', 'Gâmbia', 2 / 3, [['H', ['#ce1126', BR, '#0c1c8c', BR, '#3a7728'], [6, 1, 4, 1, 6]]]],
    ['gn', 'Guiné', 2 / 3, [['V', ['#ce1126', '#fcd116', '#009460']]]],
    ['sl', 'Serra Leoa', 2 / 3, [['H', ['#1eb53a', BR, '#0072c6']]]],
    ['lr', 'Libéria', 10 / 19, [['H', ['#bf0a30', BR, '#bf0a30', BR, '#bf0a30', BR, '#bf0a30', BR, '#bf0a30', BR, '#bf0a30']], ['R', 0, 0, 5 / 19 * 10 / 10 * 0.95, 5 / 11, '#002868'], ['S', 0.125, 5 / 22, 0.15, BR]]],
    ['mr', 'Mauritânia', 2 / 3, [['H', ['#d01c1f', '#00a95c', '#d01c1f'], [1, 5, 1]], ['M', 0.5, 0.4, 0.3, '#ffd700', -0.1, 0.3, '#00a95c'], ['S', 0.5, 0.38, 0.1, '#ffd700']]],
    ['ma', 'Marrocos', 2 / 3, [['H', ['#c1272d']], ['PENTAGRAMA', 0.5, 0.5, 0.25, '#006233']]],
    ['dz', 'Argélia', 2 / 3, [['V', ['#006633', BR]], ['M', 0.5, 0.5, 0.25, '#d21034', 0.0625, 0.2, BR], ['S', 0.56, 0.5, 0.12, '#d21034', -18]]],
    ['tn', 'Tunísia', 2 / 3, [['H', ['#e70013']], ['C', 0.5, 0.5, 0.25, BR], ['M', 0.5, 0.5, 0.19, '#e70013', 0.05, 0.15, BR], ['S', 0.53, 0.5, 0.1, '#e70013', -18]]],
    ['ly', 'Líbia', 1 / 2, [['H', ['#e70013', PR, '#239e46'], [1, 2, 1]], ['M', 0.48, 0.5, 0.15, BR, 0.04, 0.12, PR], ['S', 0.56, 0.5, 0.07, BR, -18]]],
    ['eg', 'Egito', 2 / 3, [['H', ['#ce1126', BR, PR]], ['AGUIA', 0.5, 0.5, 0.26, '#c09300']]],
    ['sd', 'Sudão', 1 / 2, [['H', ['#d21034', BR, PR]], ['T', '#007229', 1 / 3]]],
    ['ss', 'Sudão do Sul', 1 / 2, [['H', [PR, BR, '#da121a', BR, '#078930'], [6, 1, 6, 1, 6]], ['T', '#0f47af', 0.43], ['S', 0.14, 0.5, 0.15, '#fcdd09']]],
    ['er', 'Eritreia', 1 / 2, [['P', [[0, 0], [1, 0], [0, 0.5]], '#12ad2b'], ['P', [[0, 1], [1, 1], [0, 0.5]], '#4189dd'], ['P', [[0, 0], [1, 0.5], [0, 1]], '#ea0437'], ['OLIVA', 0.22, 0.5, 0.3, '#ffc726']]],
    ['et', 'Etiópia', 1 / 2, [['H', ['#078930', '#fcdd09', '#da121a']], ['C', 0.5, 0.5, 0.29, '#0f47af'], ['PENTAGRAMA', 0.5, 0.5, 0.2, '#fcdd09']]],
    ['dj', 'Djibuti', 2 / 3, [['H', ['#6ab2e7', '#12ad2b']], ['T', BR, 0.43], ['S', 0.15, 0.5, 0.13, '#d7141a']]],
    ['so', 'Somália', 2 / 3, [['H', ['#4189dd']], ['S', 0.5, 0.5, 0.27, BR]]],
    ['mg', 'Madagascar', 2 / 3, [['H', ['#fc3d32', '#007e3a']], ['R', 0, 0, 1 / 3, 1, BR]]],
    ['mu', 'Maurício', 2 / 3, [['H', ['#ea2839', '#1a206d', '#ffd500', '#00a551']]]],
    ['sc', 'Seicheles', 1 / 2, [['P', [[0, 1], [0, 0], [1 / 3, 0]], '#003f87'], ['P', [[0, 1], [1 / 3, 0], [2 / 3, 0]], '#fcd856'], ['P', [[0, 1], [2 / 3, 0], [1, 0], [1, 1 / 3]], '#d62828'], ['P', [[0, 1], [1, 1 / 3], [1, 2 / 3]], BR], ['P', [[0, 1], [1, 2 / 3], [1, 1]], '#007a3d']]],
    ['km', 'Comores', 3 / 5, [['H', ['#ffc61e', BR, '#ce1126', '#3a75c4']], ['T', '#3d8e33', 0.36], ['M', 0.1, 0.5, 0.2, BR, 0.06, 0.18, '#3d8e33'], ['SS4', 0.14, 0.5, '#ffffff']]],
    ['sz', 'Essuatíni', 2 / 3, [['H', ['#3e5eb9', '#ffd900', '#b10c0c', '#ffd900', '#3e5eb9'], [3, 1, 6, 1, 3]], ['ESCUDO_MASAI', 0.5, 0.5, 0.36]]],
    ['ls', 'Lesoto', 2 / 3, [['H', ['#00209f', BR, '#009543'], [3, 4, 3]], ['CHAPEU', 0.5, 0.5, 0.25, PR]]],
    // ─── Oceania ───
    ['au', 'Austrália', 1 / 2, [['H', ['#00008b']], ['UJ', 0, 0, 0.5, 0.5], ['S', 0.25, 0.75, 0.15, BR, 0, 7], ['S', 0.75, 0.83, 0.06, BR, 0, 7], ['S', 0.6, 0.47, 0.06, BR, 0, 7], ['S', 0.75, 0.2, 0.06, BR, 0, 7], ['S', 0.87, 0.4, 0.06, BR, 0, 7], ['S', 0.8, 0.55, 0.035, BR]]],
    ['nz', 'Nova Zelândia', 1 / 2, [['H', ['#00247d']], ['UJ', 0, 0, 0.5, 0.5], ['S', 0.75, 0.8, 0.08, BR], ['S', 0.75, 0.8, 0.06, '#cc142b'], ['S', 0.66, 0.42, 0.07, BR], ['S', 0.66, 0.42, 0.05, '#cc142b'], ['S', 0.84, 0.36, 0.07, BR], ['S', 0.84, 0.36, 0.05, '#cc142b'], ['S', 0.75, 0.15, 0.07, BR], ['S', 0.75, 0.15, 0.05, '#cc142b']]],
    ['pg', 'Papua-Nova Guiné', 3 / 4, [['P', [[0, 0], [1, 0], [1, 1]], '#ce1126'], ['P', [[0, 0], [1, 1], [0, 1]], PR], ['AVE', 0.68, 0.32, 0.3, '#fcd116'], ['SS', 0.25, 0.68, 0.18, BR, 5, 0.035, 'cruzeiro']]],
    ['fj', 'Fiji', 1 / 2, [['H', ['#68bfe5']], ['UJ', 0, 0, 0.5, 0.5], ['E', 0.75, 0.5, 0.4, [BR, '#ce1126', '#68bfe5']]]],
    ['sb', 'Ilhas Salomão', 1 / 2, [['P', [[0, 0], [1, 0], [0, 1]], '#0051ba'], ['P', [[1, 0], [1, 1], [0, 1]], '#215b33'], ['B', '#fcd116', 0.08, 1], ['SS', 0.18, 0.25, 0.14, BR, 5, 0.04, 'x']]],
    ['vu', 'Vanuatu', 3 / 5, [['H', ['#d21034', '#009543']], ['P', [[0, 0], [0.5, 0.5], [0, 1]], PR], ['FAIXA_Y', '#fdce12'], ['PRESA', 0.15, 0.5, 0.17, '#fdce12']]],
    ['ws', 'Samoa', 1 / 2, [['H', ['#ce1126']], ['R', 0, 0, 0.5, 0.5, '#002b7f'], ['S', 0.25, 0.1, 0.06, BR], ['S', 0.17, 0.25, 0.06, BR], ['S', 0.33, 0.22, 0.06, BR], ['S', 0.29, 0.34, 0.035, BR], ['S', 0.25, 0.4, 0.06, BR]]],
    ['to', 'Tonga', 1 / 2, [['H', ['#c10000']], ['R', 0, 0, 0.42, 0.5, BR], ['+', '#c10000', 0.1, 0.3, 0.21, 0.25]]],
    ['ki', 'Kiribati', 1 / 2, [['H', ['#ce1126', '#003f87', BR, '#003f87', BR, '#003f87'], [10, 2, 1, 1, 1, 1]], ['SOL', 0.5, 0.48, 0.12, '#fcd116', 17, 'meio'], ['AVE', 0.5, 0.2, 0.2, '#fcd116']]],
    ['tv', 'Tuvalu', 1 / 2, [['H', ['#5b97b1']], ['UJ', 0, 0, 0.5, 0.5], ['SS', 0.75, 0.6, 0.28, '#ffd100', 9, 0.04, 'ilhas']]],
    ['nr', 'Nauru', 1 / 2, [['H', ['#002b7f', '#ffc61e', '#002b7f'], [11, 1, 12]], ['S', 0.25, 0.73, 0.1, BR, 0, 12]]],
    ['pw', 'Palau', 5 / 8, [['H', ['#4aadd6']], ['C', 0.45, 0.5, 0.3, '#ffde00']]],
    ['mh', 'Ilhas Marshall', 10 / 19, [['H', ['#003893']], ['B', '#dd7500', 0.08, 1], ['B', BR, 0.04, 1], ['S', 0.22, 0.3, 0.2, BR, 0, 24]]],
    ['fm', 'Micronésia', 10 / 19, [['H', ['#6797d6']], ['S', 0.5, 0.25, 0.08, BR], ['S', 0.5, 0.75, 0.08, BR], ['S', 0.35, 0.5, 0.08, BR], ['S', 0.65, 0.5, 0.08, BR]]],
  ];

  // ─────────────── desenho ───────────────
  function estrela(g, x, y, r, n, rot, ri) {
    n = n || 5; ri = ri || r * (n === 5 ? 0.382 : 0.5); const a0 = -Math.PI / 2 + (rot || 0) * Math.PI / 180;
    g.beginPath(); for (let i = 0; i < n * 2; i++) { const rr = i % 2 ? ri : r, a = a0 + i * Math.PI / n; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill();
  }
  function unionJack(g, x, y, w, h) {
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    g.fillStyle = '#012169'; g.fillRect(x, y, w, h);
    const t = h / 30 * 6, t2 = h / 30 * 2;
    g.lineCap = 'butt';
    g.strokeStyle = '#ffffff'; g.lineWidth = t; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w, y + h); g.moveTo(x + w, y); g.lineTo(x, y + h); g.stroke();
    // vermelho da aspa, deslocado (contra-cambiado)
    g.strokeStyle = '#c8102e'; g.lineWidth = t2;
    const cx = x + w / 2, cy = y + h / 2, dx = w / 2, dy = h / 2, o = t2 / 2;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([sx, sy], i) => { const off = (i % 2 ? 1 : -1) * o; g.beginPath(); g.moveTo(cx + off * sy * 0, cy + off); g.lineTo(cx + sx * dx, cy + sy * dy + off); g.stroke(); });
    g.fillStyle = '#ffffff'; g.fillRect(cx - h / 30 * 5, y, h / 30 * 10, h); g.fillRect(x, cy - h / 30 * 5, w, h / 30 * 10);
    g.fillStyle = '#c8102e'; g.fillRect(cx - h / 30 * 3, y, h / 30 * 6, h); g.fillRect(x, cy - h / 30 * 3, w, h / 30 * 6);
    g.restore();
  }
  function escudo(g, x, y, s, cores) {
    const w = s * 0.78, h = s; g.save(); g.translate(x, y);
    const path = () => { g.beginPath(); g.moveTo(-w / 2, -h / 2); g.lineTo(w / 2, -h / 2); g.lineTo(w / 2, h * 0.1); g.quadraticCurveTo(w / 2, h * 0.42, 0, h / 2); g.quadraticCurveTo(-w / 2, h * 0.42, -w / 2, h * 0.1); g.closePath(); };
    path(); g.fillStyle = cores[0]; g.fill(); g.save(); path(); g.clip();
    const n = Math.max(1, cores.length - 1); for (let i = 1; i < cores.length; i++) { g.fillStyle = cores[i]; g.fillRect(-w / 2 + (i - 1) * w / n, -h * 0.15, w / n, h * 0.7); }
    g.restore(); path(); g.lineWidth = Math.max(1, s * 0.05); g.strokeStyle = '#c9a227'; g.stroke(); g.restore();
  }
  function desenharOps(g, W, H, ops) {
    const X = (v) => v * W, Y = (v) => v * H;
    ops.forEach((op) => {
      const k = op[0];
      if (k === 'H' || k === 'V') { const cs = op[1], ws = op[2] || cs.map(() => 1), tot = ws.reduce((a, b) => a + b, 0); let acc = 0; cs.forEach((c, i) => { g.fillStyle = c; if (k === 'H') g.fillRect(0, Math.floor(acc / tot * H), W, Math.ceil(ws[i] / tot * H) + 1); else g.fillRect(Math.floor(acc / tot * W), 0, Math.ceil(ws[i] / tot * W) + 1, H); acc += ws[i]; }); }
      else if (k === 'R') { g.fillStyle = op[5]; g.fillRect(X(op[1]), Y(op[2]), X(op[3]) + 0.5, Y(op[4]) + 0.5); }
      else if (k === 'C') { g.fillStyle = op[4]; g.beginPath(); g.arc(X(op[1]), Y(op[2]), Y(op[3]), 0, Math.PI * 2); g.fill(); }
      else if (k === 'S') { g.fillStyle = op[4]; estrela(g, X(op[1]), Y(op[2]), Y(op[3]), op[6] || 5, op[5] || 0); }
      else if (k === 'P') { g.fillStyle = op[2]; g.beginPath(); op[1].forEach((p, i) => (i ? g.lineTo(X(p[0]), Y(p[1])) : g.moveTo(X(p[0]), Y(p[1])))); g.closePath(); g.fill(); }
      else if (k === 'T') { const y0 = op[3] != null ? op[3] : 0, y1 = op[4] != null ? op[4] : 1; g.fillStyle = op[1]; g.beginPath(); g.moveTo(0, Y(y0)); g.lineTo(X(op[2]), Y((y0 + y1) / 2)); g.lineTo(0, Y(y1)); g.closePath(); g.fill(); }
      else if (k === 'N') { g.fillStyle = op[1]; const t = Y(op[3]); g.fillRect(X(op[2]) - t / 2, 0, t, H); g.fillRect(0, H / 2 - t / 2, W, t); }
      else if (k === '+') { g.fillStyle = op[1]; const t = Y(op[2]), l = Y(op[3]), cx = op[4] != null ? X(op[4]) : W / 2, cy = op[5] != null ? Y(op[5]) : H / 2; const L = op[3] >= 1 ? Math.max(W, H) * 2 : l; g.fillRect(cx - t / 2, cy - L / 2, t, L); g.fillRect(cx - L / 2, cy - t / 2, L, t); }
      else if (k === 'X') { g.strokeStyle = op[1]; g.lineWidth = Y(op[2]); g.beginPath(); g.moveTo(0, 0); g.lineTo(W, H); g.moveTo(W, 0); g.lineTo(0, H); g.stroke(); }
      else if (k === 'B') { g.strokeStyle = op[1]; g.lineWidth = Y(op[2]); g.beginPath(); if (op[3] > 0) { g.moveTo(0, H); g.lineTo(W, 0); } else { g.moveTo(0, 0); g.lineTo(W, H); } g.stroke(); }
      else if (k === 'M') { g.fillStyle = op[4]; g.beginPath(); g.arc(X(op[1]), Y(op[2]), Y(op[3]), 0, Math.PI * 2); g.fill(); g.fillStyle = op[7]; g.beginPath(); g.arc(X(op[1]) + Y(op[5]), Y(op[2]), Y(op[6]), 0, Math.PI * 2); g.fill(); }
      else if (k === 'E') { escudo(g, X(op[1]), Y(op[2]), Y(op[3]), op[4]); }
      else if (k === 'UJ') { unionJack(g, X(op[1]), Y(op[2]), X(op[3]), Y(op[4])); }
      else if (k === 'SOL' || k === 'RAIOS') {
        const x = X(op[1]), y = Y(op[2]), r = k === 'RAIOS' ? Math.max(W, H) : Y(op[3]), cor = k === 'RAIOS' ? op[3] : op[4], n = k === 'RAIOS' ? op[4] : op[5] || 16, meio = op[6] === 'meio';
        g.fillStyle = cor; for (let i = 0; i < n; i++) { const a = (meio ? Math.PI : 0) + (meio ? 1 : 2) * Math.PI * i / n, da = Math.PI / n * (k === 'RAIOS' ? 0.35 : 0.55); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a - da) * r, y + Math.sin(a - da) * r); g.lineTo(x + Math.cos(a + da) * r, y + Math.sin(a + da) * r); g.closePath(); if (!meio || Math.sin(a) <= 0.01) g.fill(); }
        if (k === 'SOL') { g.beginPath(); g.arc(x, y, r * 0.55, meio ? Math.PI : 0, Math.PI * 2); g.fill(); }
      }
      else if (k === 'SS') { const x = X(op[1]), y = Y(op[2]), r = Y(op[3]), n = op[5], rs = Y(op[6]), modo = op[7]; g.fillStyle = op[4]; for (let i = 0; i < n; i++) { let a = -Math.PI / 2 + 2 * Math.PI * i / n; if (modo === 'arco') a = Math.PI * (1.15 + 0.7 * i / Math.max(1, n - 1)); if (modo === 'x') a = Math.PI / 4 + Math.PI / 2 * i; if (modo === 'cruzeiro') { const P = [[0, -1], [0.55, -0.1], [0, 0.95], [-0.5, 0.1], [0.15, 0.25]][i] || [0, 0]; estrela(g, x + P[0] * r * 0.6, y + P[1] * r, rs * (i === 4 ? 0.6 : 1), 5, 0); continue; } if (modo === 'ilhas') { const P = [[-0.9, 0.5], [-0.5, 0.1], [-0.2, 0.5], [0.1, 0], [0.3, -0.5], [0.5, 0.2], [0.7, -0.3], [0.85, 0.4], [0.95, -0.6]][i] || [0, 0]; estrela(g, x + P[0] * r * 0.85, y + P[1] * r, rs, 5, 0); continue; } estrela(g, x + Math.cos(a) * r * (modo === 'arco' ? 1 : 0.75) * (modo === 'arco' ? H / W * 2.2 : 1) , y + Math.sin(a) * r * (modo === 'arco' ? 0.7 : 0.75), rs, 5, 0); } }
      else if (k === 'GRADE') { const w = X(op[1]), h = Y(op[2]); g.fillStyle = op[3]; for (let r = 0; r < 9; r++) { const n = r % 2 ? 5 : 6; for (let c = 0; c < n; c++) estrela(g, w * ((r % 2 ? 2 : 1) + c * 2) / 12, h * (r + 1) / 10, h * 0.0616 * 1.0, 5, 0); } }
      else if (k === 'BORDO') { const x = X(op[1]), y = Y(op[2]), s = Y(op[3]); g.fillStyle = op[4]; g.beginPath(); const P = [[0, -1], [0.12, -0.75], [0.3, -0.82], [0.25, -0.35], [0.55, -0.62], [0.6, -0.5], [0.95, -0.55], [0.85, -0.25], [1, -0.18], [0.6, 0.12], [0.68, 0.32], [0.08, 0.27], [0.05, 0.65], [-0.05, 0.65], [-0.08, 0.27], [-0.68, 0.32], [-0.6, 0.12], [-1, -0.18], [-0.85, -0.25], [-0.95, -0.55], [-0.6, -0.5], [-0.55, -0.62], [-0.25, -0.35], [-0.3, -0.82], [-0.12, -0.75]]; P.forEach((p, i) => (i ? g.lineTo(x + p[0] * s, y + p[1] * s) : g.moveTo(x + p[0] * s, y + p[1] * s))); g.closePath(); g.fill(); }
      else if (k === 'TAEGUK') { const x = X(op[1]), y = Y(op[2]), r = Y(op[3]); g.save(); g.translate(x, y); g.rotate(Math.atan2(2, 3)); g.fillStyle = '#cd2e3a'; g.beginPath(); g.arc(0, 0, r, Math.PI, 0); g.fill(); g.fillStyle = '#0047a0'; g.beginPath(); g.arc(0, 0, r, 0, Math.PI); g.fill(); g.fillStyle = '#cd2e3a'; g.beginPath(); g.arc(-r / 2, 0, r / 2, 0, Math.PI * 2); g.fill(); g.fillStyle = '#0047a0'; g.beginPath(); g.arc(r / 2, 0, r / 2, 0, Math.PI * 2); g.fill(); g.restore();
        g.fillStyle = PR; [[0.22, 0.22, -1], [0.78, 0.78, -1], [0.78, 0.22, 1], [0.22, 0.78, 1]].forEach(([px, py, s]) => { g.save(); g.translate(X(px), Y(py)); g.rotate(s * Math.atan2(2, 3)); for (let i = 0; i < 3; i++) g.fillRect(-r * 0.5, -r * 0.5 + i * r * 0.36, r, r * 0.22); g.restore(); }); }
      else if (k === 'DAVI') { const x = X(op[1]), y = Y(op[2]), r = Y(op[3]); g.strokeStyle = op[4]; g.lineWidth = r * 0.16; [0, Math.PI].forEach((a0) => { g.beginPath(); for (let i = 0; i < 3; i++) { const a = a0 - Math.PI / 2 + i * 2 * Math.PI / 3; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.stroke(); }); }
      else if (k === 'PENTAGRAMA') { const x = X(op[1]), y = Y(op[2]), r = Y(op[3]); g.strokeStyle = op[4]; g.lineWidth = r * 0.12; g.beginPath(); for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i * 4 * Math.PI / 5; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.stroke(); }
      else if (k === 'RODA') { const x = X(op[1]), y = Y(op[2]), r = Y(op[3]); g.strokeStyle = op[4]; g.lineWidth = r * 0.08; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.stroke(); g.lineWidth = r * 0.04; for (let i = 0; i < op[5]; i++) { const a = i * 2 * Math.PI / op[5]; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); g.stroke(); } g.fillStyle = op[4]; g.beginPath(); g.arc(x, y, r * 0.18, 0, Math.PI * 2); g.fill(); }
      else if (k === 'SERRA') { const x = X(op[1]), n = op[3]; g.fillStyle = op[2]; g.beginPath(); g.moveTo(0, 0); g.lineTo(x, 0); for (let i = 0; i < n; i++) { g.lineTo(x + W * 0.08, H * (i + 0.5) / n); g.lineTo(x, H * (i + 1) / n); } g.lineTo(0, H); g.closePath(); g.fill(); }
      else if (k === 'XADREZ') { const x = X(op[1]), y = Y(op[2]), s = Y(op[3]); const c = s / 5; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { g.fillStyle = (i + j) % 2 ? op[5] : op[4]; g.fillRect(x - s / 2 + j * c, y - s / 2 + i * c * 0.9, c, c * 0.9); } }
      else if (k === 'DIAGEST') { g.fillStyle = op[1]; for (let i = 0; i < 9; i++) estrela(g, X(0.21 + i * 0.07), Y(0.05 + i * 0.12), Y(0.055), 5, 0); }
      else if (k === 'CRUZ4') { g.fillStyle = op[1]; [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]].forEach(([px, py]) => { const t = Y(0.04), l = Y(0.16); g.fillRect(X(px) - t / 2, Y(py) - l / 2, t, l); g.fillRect(X(px) - l / 2, Y(py) - t / 2, l, t); }); }
      else if (k === 'TEXTO') { g.fillStyle = op[4]; g.font = 'bold ' + Math.round(Y(op[3])) + 'px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; let fs = Y(op[3]); while (g.measureText(op[5]).width > W * 0.8 && fs > 6) { fs -= 2; g.font = 'bold ' + Math.round(fs) + 'px serif'; } g.fillText(op[5], X(op[1]), Y(op[2])); }
      else if (k === 'ORNAMENTO') { g.fillStyle = op[5]; const x = X(op[1]), y = Y(op[2]), w = X(op[3]), h = Y(op[4]), n = 8; for (let i = 0; i < n; i++) { const cy = y + (i + 0.5) * h / n; g.beginPath(); g.moveTo(x + w / 2, cy - h / n * 0.45); g.lineTo(x + w * 0.85, cy); g.lineTo(x + w / 2, cy + h / n * 0.45); g.lineTo(x + w * 0.15, cy); g.closePath(); g.fill(); } }
      else if (k === 'SS3' || k === 'SS4') { g.fillStyle = op[3]; const x = X(op[1]), y = Y(op[2]); const n = k === 'SS3' ? 12 : 4; for (let i = 0; i < n; i++) { const px = k === 'SS3' ? x + (i % 5) * W * 0.04 : x, py = k === 'SS3' ? y - 0.1 * H + Math.floor(i / 5) * H * 0.08 : y + (i - 1.5) * H * 0.1; estrela(g, px, py, H * 0.022, 5, 0); } }
      else if (k === 'FAIXA_Y') { g.strokeStyle = PR; g.lineWidth = Y(0.16); g.beginPath(); g.moveTo(0, 0); g.lineTo(X(0.5), Y(0.5)); g.lineTo(0, H); g.moveTo(X(0.5), Y(0.5)); g.lineTo(W, Y(0.5)); g.stroke(); g.strokeStyle = op[1]; g.lineWidth = Y(0.07); g.stroke(); }
      else { // símbolos elaborados (brasões, animais, edifícios): forma simplificada na cor do símbolo
        const x = X(op[1] != null ? op[1] : 0.5), y = Y(op[2] != null ? op[2] : 0.5), s = Y(op[3] || 0.3), cor = op[4] || '#ffd700';
        g.fillStyle = cor;
        if (k === 'AGUIA') {   // águia de asas abertas (bicéfala na Albânia): silhueta
          const P = [[0, -0.5], [0.08, -0.28], [0.2, -0.4], [0.18, -0.2], [0.55, -0.45], [0.48, -0.2], [0.62, -0.18], [0.45, 0], [0.55, 0.05], [0.3, 0.12], [0.18, 0.1], [0.14, 0.32], [0.25, 0.5], [0.05, 0.4], [0, 0.5], [-0.05, 0.4], [-0.25, 0.5], [-0.14, 0.32], [-0.18, 0.1], [-0.3, 0.12], [-0.55, 0.05], [-0.45, 0], [-0.62, -0.18], [-0.48, -0.2], [-0.55, -0.45], [-0.18, -0.2], [-0.2, -0.4], [-0.08, -0.28]];
          g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(x + p[0] * s, y + p[1] * s) : g.moveTo(x + p[0] * s, y + p[1] * s))); g.closePath(); g.fill();
        }
        else if (k === 'TRIDENTE') { const t = s * 0.07; g.fillRect(x - t / 2, y - s * 0.3, t, s * 0.8); g.fillRect(x - s * 0.18, y + s * 0.08, s * 0.36, t); g.beginPath(); g.moveTo(x - s * 0.35, y - s * 0.45); g.quadraticCurveTo(x - s * 0.3, y + s * 0.1, x, y + s * 0.12); g.quadraticCurveTo(x + s * 0.3, y + s * 0.1, x + s * 0.35, y - s * 0.45); g.lineTo(x + s * 0.25, y - s * 0.3); g.quadraticCurveTo(x + s * 0.2, y, x, y); g.quadraticCurveTo(x - s * 0.2, y, x - s * 0.25, y - s * 0.3); g.closePath(); g.fill(); g.beginPath(); g.moveTo(x, y - s * 0.5); g.lineTo(x + s * 0.08, y - s * 0.3); g.lineTo(x - s * 0.08, y - s * 0.3); g.closePath(); g.fill(); }
        else if (k === 'COROA') { g.beginPath(); g.moveTo(x - s * 0.6, y + s * 0.3); g.lineTo(x - s * 0.6, y - s * 0.2); g.lineTo(x - s * 0.3, y + s * 0.05); g.lineTo(x, y - s * 0.4); g.lineTo(x + s * 0.3, y + s * 0.05); g.lineTo(x + s * 0.6, y - s * 0.2); g.lineTo(x + s * 0.6, y + s * 0.3); g.closePath(); g.fill(); }
        else if (k === 'ENGRENAGEM') { g.beginPath(); g.arc(x - s * 0.1, y, s * 0.5, Math.PI * 0.7, Math.PI * 2.1); g.lineWidth = s * 0.12; g.strokeStyle = cor; g.stroke(); g.save(); g.translate(x + s * 0.05, y); g.rotate(-0.6); g.fillRect(-s * 0.05, -s * 0.5, s * 0.1, s * 0.9); g.restore(); estrela(g, x, y - s * 0.1, s * 0.2, 5, 0); }
        else if (k === 'TEMPLO') { g.fillRect(x - s * 0.5, y + s * 0.2, s, s * 0.12); for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(x + i * s * 0.2 - s * 0.07, y + s * 0.2); g.lineTo(x + i * s * 0.2, y - s * (i === 0 ? 0.5 : Math.abs(i) === 1 ? 0.32 : 0.2)); g.lineTo(x + i * s * 0.2 + s * 0.07, y + s * 0.2); g.closePath(); g.fill(); } }
        else if (k === 'ESCUDO_MASAI') { g.fillStyle = '#7a1e1e'; g.beginPath(); g.ellipse(x, y, s * 0.28, s * 0.55, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = BR; g.fillRect(x - s * 0.03, y - s * 0.62, s * 0.06, s * 1.24); g.fillStyle = PR; g.beginPath(); g.ellipse(x, y, s * 0.12, s * 0.3, 0, 0, Math.PI * 2); g.fill(); }
        else if (k === 'CHAPEU') { g.beginPath(); g.moveTo(x - s * 0.6, y + s * 0.3); g.quadraticCurveTo(x, y + s * 0.1, x + s * 0.6, y + s * 0.3); g.lineTo(x + s * 0.2, y); g.lineTo(x, y - s * 0.45); g.lineTo(x - s * 0.2, y); g.closePath(); g.fill(); }
        else if (k === 'EMBLEMA_IR') { g.strokeStyle = cor; g.lineWidth = s * 0.08; g.beginPath(); g.arc(x - s * 0.15, y, s * 0.4, Math.PI * 0.4, Math.PI * 1.6); g.stroke(); g.beginPath(); g.arc(x + s * 0.15, y, s * 0.4, -Math.PI * 0.6, Math.PI * 0.6); g.stroke(); g.fillRect(x - s * 0.04, y - s * 0.5, s * 0.08, s); }
        else if (k === 'CEDRO') { for (let i = 0; i < 4; i++) { const w = s * (0.25 + i * 0.12), yy = y - s * 0.45 + i * s * 0.2; g.beginPath(); g.moveTo(x, yy); g.lineTo(x + w, yy + s * 0.22); g.lineTo(x - w, yy + s * 0.22); g.closePath(); g.fill(); } g.fillRect(x - s * 0.05, y + s * 0.35, s * 0.1, s * 0.15); }
        else { g.beginPath(); g.ellipse(x, y, s * 0.42, s * 0.5, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 0.35; g.fillStyle = PR; g.beginPath(); g.ellipse(x, y + s * 0.05, s * 0.2, s * 0.3, 0, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1; }   // águia, dragão, leão, ave… em silhueta
      }
    });
  }
  /** Nepal: dois triângulos sobrepostos (única bandeira não retangular), contorno azul, Lua e Sol. Canvas transparente fora da bandeira. */
  function nepal(g, W, H) {
    g.clearRect(0, 0, W, H);
    const P = [[0, 0], [W * 0.95, H * 0.47], [W * 0.33, H * 0.47], [W * 0.95, H], [0, H]];
    g.fillStyle = '#003893'; g.beginPath(); P.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill();
    const k = 0.06, Q = [[W * k, H * k * 1.4], [W * 0.84, H * 0.44], [W * 0.27, H * 0.44], [W * 0.84, H * 0.955], [W * k, H * 0.955]];
    g.fillStyle = '#dc143c'; g.beginPath(); Q.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill();
    g.fillStyle = BR; g.beginPath(); g.arc(W * 0.27, H * 0.27, H * 0.08, 0, Math.PI); g.fill(); estrela(g, W * 0.27, H * 0.31, H * 0.06, 12, 0, H * 0.035);
    estrela(g, W * 0.27, H * 0.73, H * 0.1, 12, 0, H * 0.06);
  }
  function brasil(g, W, H) {
    const M = H / 14;
    g.fillStyle = '#009c3b'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffdf00'; g.beginPath(); g.moveTo(1.7 * M, H / 2); g.lineTo(W / 2, 1.7 * M); g.lineTo(W - 1.7 * M, H / 2); g.lineTo(W / 2, H - 1.7 * M); g.closePath(); g.fill();
    g.fillStyle = '#002776'; g.beginPath(); g.arc(W / 2, H / 2, 3.5 * M, 0, Math.PI * 2); g.fill();
    g.save(); g.beginPath(); g.arc(W / 2, H / 2, 3.5 * M, 0, Math.PI * 2); g.clip();
    g.strokeStyle = '#ffffff'; g.lineWidth = 0.5 * M; g.beginPath(); g.arc(W / 2 - 2 * M, H / 2 + 7.5 * M, 8 * M, Math.PI * 1.15, Math.PI * 1.72); g.stroke();
    g.fillStyle = '#009c3b'; g.font = 'bold ' + Math.max(4, Math.round(0.36 * M)) + 'px sans-serif'; g.textAlign = 'center';
    g.save(); g.translate(W / 2 - 2 * M, H / 2 + 7.5 * M); g.rotate(-0.12); g.fillText('ORDEM E PROGRESSO', 0, -8 * M + 0.12 * M); g.restore();
    let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    g.fillStyle = '#ffffff';
    for (let i = 0; i < 27; i++) { const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 3 * M, x = W / 2 + Math.cos(a) * r, y = H / 2 + Math.abs(Math.sin(a)) * r * 0.9 + 0.3 * M; g.beginPath(); g.arc(x, y, (rnd() * 0.08 + 0.05) * M, 0, Math.PI * 2); g.fill(); }
    g.restore();
  }

  // [165ª] proporção (altura ÷ comprimento) dos SVGs oficiais do Wikimedia Commons (js/data/BandeirasSVG.js) — prevalece sobre a da tabela acima
  const PROPORCAO_SVG = {"ad":0.7,"ae":0.5,"af":0.5,"ag":0.6667,"al":0.7143,"am":0.5,"ao":0.6667,"ar":0.625,"at":0.6667,"au":0.5,"az":0.5,"ba":0.5,"bb":0.6667,"bd":0.6,"be":0.8667,"bf":0.6667,"bg":0.6,"bh":0.6,"bi":0.6,"bj":0.6667,"bn":0.5,"bo":0.6818,"br":0.7,"bs":0.5,"bt":0.6667,"bw":0.6667,"by":0.5,"bz":0.6,"ca":0.5,"cd":0.75,"cf":0.6667,"cg":0.6667,"ch":1.0,"ci":0.6667,"cl":0.6667,"cm":0.6667,"cn":0.6667,"co":0.6667,"cr":0.6,"cu":0.5,"cv":0.5882,"cy":0.6667,"cz":0.6667,"de":0.6,"dj":0.6667,"dk":0.7568,"dm":0.5,"do":0.6667,"dz":0.6667,"ec":0.6667,"ee":0.6364,"eg":0.6667,"er":0.5,"es":0.6667,"et":0.5,"fi":0.6111,"fj":0.5,"fm":0.5263,"fr":0.6667,"ga":0.75,"gb":0.6,"gd":0.6,"ge":0.6667,"gh":0.6667,"gm":0.6667,"gn":0.6667,"gq":0.6667,"gr":0.6667,"gt":0.625,"gw":0.5,"gy":0.6,"hn":0.5,"hr":0.5,"ht":0.6,"hu":0.5,"id":0.6667,"ie":0.5,"il":0.7273,"in":0.6667,"iq":0.6667,"ir":0.5714,"is":0.72,"it":0.6667,"jm":0.5,"jo":0.5,"jp":0.6667,"ke":0.6667,"kg":0.6,"kh":0.64,"ki":0.5,"km":0.6,"kn":0.6667,"kp":0.5,"kr":0.6667,"kw":0.5,"kz":0.5,"la":0.6667,"lb":0.6667,"lc":0.5,"li":0.6,"lk":0.5,"lr":0.5263,"ls":0.6667,"lt":0.6,"lu":0.6,"lv":0.5,"ly":0.5,"ma":0.6667,"mc":0.8,"md":0.5,"me":0.5,"mg":0.6667,"mh":0.5263,"mk":0.5,"ml":0.6667,"mm":0.6667,"mn":0.5,"mr":0.6667,"mt":0.6667,"mu":0.6667,"mv":0.6667,"mw":0.6667,"mx":0.5714,"my":0.5,"mz":0.6667,"na":0.6667,"ne":0.8571,"ng":0.5,"ni":0.6,"nl":0.6667,"no":0.7273,"np":1.219,"nr":0.5,"nz":0.5,"om":0.5714,"pa":0.6667,"pe":0.6667,"pg":0.75,"ph":0.5,"pk":0.6667,"pl":0.625,"ps":0.5,"pt":0.6667,"pw":0.625,"py":0.55,"qa":0.3929,"ro":0.6667,"rs":0.6667,"ru":0.6667,"rw":0.6667,"sa":0.6667,"sb":0.5,"sc":0.5,"sd":0.5,"se":0.625,"sg":0.6667,"si":0.5,"sk":0.6667,"sl":0.6667,"sm":0.75,"sn":0.6667,"so":0.6667,"sr":0.6667,"ss":0.5,"st":0.5,"sv":0.5642,"sy":0.6667,"sz":0.6667,"td":0.6667,"tg":0.6667,"th":0.6667,"tj":0.5,"tl":0.5,"tm":0.6667,"tn":0.6667,"to":0.5,"tr":0.6667,"tt":0.6,"tv":0.5,"tw":0.6667,"tz":0.6667,"ua":0.6667,"ug":0.6667,"us":0.5263,"uy":0.6667,"uz":0.5,"va":1.0,"vc":0.6667,"ve":0.6667,"vn":0.6667,"vu":0.6,"ws":0.5,"xk":0.7143,"ye":0.6667,"za":0.6667,"zm":0.6667,"zw":0.5};
  const POR_CODIGO = {}; PAISES.forEach((p) => { POR_CODIGO[p[0]] = p; });
  // ─────────────── SVG do Wikimedia Commons (sob demanda) ───────────────
  let _carga = null; const _img = {};
  function carregarSVG() {
    if (window.BandeirasSVG) return Promise.resolve(true);
    if (_carga) return _carga;
    _carga = new Promise((res) => {
      const base = (document.querySelector('script[src*="BandeirasPaises.js"]') || {}).getAttribute ? document.querySelector('script[src*="BandeirasPaises.js"]').getAttribute('src').replace('BandeirasPaises.js', 'BandeirasSVG.js') : 'js/data/BandeirasSVG.js';
      const sc = document.createElement('script'); sc.src = base; sc.onload = () => res(!!window.BandeirasSVG); sc.onerror = () => res(false); document.head.appendChild(sc);   // <script> funciona offline em file:/// (fetch local não)
    });
    return _carga;
  }
  /** Imagem (decodificada) do SVG de um país — data: URL não "suja" o canvas, então pode virar textura WebGL. */
  function imagemSVG(c) {
    if (_img[c]) return _img[c];
    _img[c] = carregarSVG().then((ok) => new Promise((res) => {
      const e = ok && window.BandeirasSVG[c]; if (!e) return res(null);
      const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(e[1]);
    }));
    return _img[c];
  }
  const BandeirasPaises = {
    lista() { return PAISES.map((p) => ({ codigo: p[0], nome: p[1], proporcao: p[2] })).sort((a, b) => a.nome.localeCompare(b.nome, 'pt')); },
    existe(c) { return !!POR_CODIGO[c]; },
    nome(c) { return (POR_CODIGO[c] || [])[1] || c; },
    /** altura ÷ comprimento oficial */
    proporcao(c) { return PROPORCAO_SVG[c] || (POR_CODIGO[c] || [0, 0, 2 / 3])[2]; },
    carregarSVG, imagemSVG,
    /** Arquivo de origem no Wikimedia Commons (quando o SVG está carregado). */
    fonte(c) { const e = window.BandeirasSVG && window.BandeirasSVG[c]; return e ? 'Wikimedia Commons — ' + e[0] : 'desenho vetorial do app'; },
    /** Desenha a bandeira `c` num canvas novo de largura W (altura pela proporção oficial). */
    /** Desenha a bandeira `c` num canvas novo de largura W (altura pela proporção oficial). Desenho vetorial na hora; com `aoTrocar`, o SVG do
     *  Commons é desenhado por cima quando carregar e aoTrocar(cv) é chamado (ex.: textura.needsUpdate = true). opc.svg = false: só o vetorial. */
    canvas(c, W, aoTrocar, opc) {
      W = W || 512; const p = POR_CODIGO[c] || POR_CODIGO.br, rat = this.proporcao(p[0]), H = Math.round(W * Math.min(rat, 1.3)), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
      if (p[0] === 'br') brasil(g, W, H); else if (p[3] === 'nepal') nepal(g, W, H); else { g.fillStyle = BR; g.fillRect(0, 0, W, H); try { desenharOps(g, W, H, p[3]); } catch (e) { console.warn('[Bandeiras] ' + c, e); } }
      if (!(opc && opc.svg === false) && PROPORCAO_SVG[p[0]]) imagemSVG(p[0]).then((im) => { if (!im) return; g.clearRect(0, 0, W, H); g.drawImage(im, 0, 0, W, H); cv.__svgPronto = true; if (aoTrocar) try { aoTrocar(cv); } catch (e) { /* ignora */ } });
      return cv;
    },
    total: PAISES.length,
  };
  window.BandeirasPaises = BandeirasPaises;
})();
