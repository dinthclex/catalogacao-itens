/* =====================================================================================================================
 * js/titulos-opcoes-seletores.js — TÍTULOS EXPLICATIVOS EM TODAS AS OPÇÕES DOS SELETORES DAS CONFIGURAÇÕES (window.TitulosOpcoesSeletores)
 *
 * [300ª rodada, 29/10/2026] Pedido (verbatim): "Todos as opções dos seletores devem ter titles explicativos."
 *
 * Cada <option> dos seletores das Configurações (3D e 2D, inclusive os do editor dos cartões ⚡ Desempenho / 🚀 Prioridade FPS) recebe um
 * title que diz O QUE acontece ao escolher aquela opção — custo, efeito na tela e com o que ela trabalha junto. O seletor fechado também
 * ganha o title da opção escolhida ("Opção atual: …"), atualizado a cada troca.
 *   • TITULOS: id do <select> → { valor da opção: texto }.
 *   • No editor dos cartões (linhas .mc-pe-row[data-id]) os seletores não têm id: PE_ALIAS diz qual seletor da tela eles espelham e
 *     PE_SN dá os textos dos seletores Ligado/Desligado (valores "1"/"0").
 *   • O que não estiver no dicionário (seletor novo de outra rodada) recebe um texto montado com o rótulo do campo e o texto da opção.
 *   • Um MutationObserver refaz quando o modal troca opções ou ganha seletores (os campos montados depois do open()).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TITULOS = {
    /* ── Raycasting ── */
    'mc-raycast-style': {
      hitbox: 'Caixa/volume: desenha a caixa de colisão do objeto mirado (um paralelepípedo do tamanho dele). O mais barato; em objetos girados ou irregulares a caixa fica maior que a peça.',
      tightbox: 'Caixa justa: a caixa acompanha o giro e a forma do objeto (como já é nas paredes), para qualquer objeto. Um pouco mais de cálculo ao trocar de alvo.',
      outline2d: 'Contorno pontilhado simples: projeta o objeto na tela e desenha só o contorno pontilhado em 2D. Leve e sem pós-processamento.',
      silhueta: 'Silhueta pontilhada: contorno exato do objeto renderizado, feito em pós-processamento (exige o pipeline "composer"). O mais bonito e o mais pesado.',
    },
    'mc-raycast-precision': {
      hitbox: 'Caixa de colisão: a mira acerta a caixa do objeto — rápido, mas pode "pegar" o objeto pelo ar vazio em volta dele.',
      pixelperfect: 'Pixel perfect (padrão): a mira testa os triângulos da malha real — acerta exatamente o que se vê, inclusive nas bordas e em vãos.',
    },
    'mc-pipeline285': {
      composer: 'composer.render(): desenha passando pelo pós-processamento (necessário para a silhueta do destaque). Um passe extra por quadro.',
      renderer: 'renderer.render(): desenha direto na tela, sem pós-processamento — mais leve; a silhueta do destaque não funciona.',
    },
    /* ── Desempenho 3D ── */
    'mc-res-mode': {
      alta: 'Automática nítida (padrão): usa a densidade de pixels da tela (até 2×) — mais nítido, mais pixels para a GPU pintar.',
      media: 'Automática média: limita a densidade de pixels (~1,25×) — bom meio-termo em telas de alta densidade.',
      baixa: 'Automática para mais FPS: 1 pixel de render por pixel CSS (ou menos) — a imagem fica um pouco mais macia, a GPU trabalha bem menos.',
      custom: 'Personalizada: escolha a largura × altura exatas do render e como encaixar na área do 3D (esticar, caber ou tamanho original).',
    },
    'mc-res-custom3d-fit': {
      esticar: 'Esticar: o render personalizado é esticado para preencher toda a área do 3D (pode deformar se a proporção for diferente).',
      caber: 'Caber: mantém a proporção do render personalizado e completa a sobra com barras pretas.',
      original: 'Original: 1 pixel do render = 1 pixel da tela, centralizado (sobra preta em volta se for menor; corta as bordas se for maior).',
    },
    'mc-render-distance': {
      20: 'Curta (20 m): tudo além de 20 m (ou além do Fim/far, o que for menor) não é desenhado. Mais FPS em mapas grandes. Trabalha junto com o Fim (far), a neblina, os chunks ativos e a regra "A distância de renderização manda".',
      42: 'Média (42 m, padrão): corta a cena a 42 m (ou no Fim/far, se for menor). Trabalha junto com o Fim (far), a neblina e as opções de corte por setor/chunk.',
      80: 'Longa (80 m): corta a cena a 80 m (ou no Fim/far, se for menor). Mais objetos desenhados por quadro.',
      150: 'Muito longa (150 m): corta a cena a 150 m (ou no Fim/far, se for menor). Com "A distância de renderização manda" ligada, tudo dentro de 150 m é desenhado.',
      custom: 'Personalizada: digite a distância em metros (mínimo 3 m, sem máximo). Vale a menor entre ela e o Fim (far).',
    },
    'mc-neblina-horizonte': {
      atual: 'Como antes: a neblina dissolve os objetos distantes e o céu continua limpo acima da linha do horizonte.',
      cobrir: 'Cobrir o horizonte: abaixo do horizonte fica só a cor da neblina e o céu se mistura a ela numa faixa (maior quanto mais fechada a neblina). Só faz efeito com a neblina ligada.',
    },
    'mc-fps-limite': {
      0: 'Sem limite (padrão): desenha tantos quadros quanto a tela/GPU der.',
      30: '30 fps: no máximo 30 quadros por segundo — economiza bateria e esquenta menos; movimento um pouco menos fluido.',
      45: '45 fps: meio-termo entre fluidez e economia.',
      60: '60 fps: trava em 60 (o padrão da maioria das telas) mesmo em telas de 120/144 Hz.',
      custom: 'Personalizado: digite o limite de quadros por segundo.',
    },
    'mc-modo-luminarias3d': {
      dinamico: 'Dinâmico (padrão): cada luminária acende uma luz de verdade (ilumina e faz brilho nos objetos). Mais realista; pesa com muitas luminárias.',
      leve: 'Leve: nenhuma luz de verdade — só clareia a cor dos objetos perto de cada luminária, calculado uma vez ao montar a cena. Bem mais leve.',
    },
    'mc-modo-vis': {
      inversao: 'Inversão de estado (padrão): todos os objetos ficam na cena; a cada quadro só troca o "visível" de quem entrou ou saiu do corte. Só vale com o corte "Por setor/chunk".',
      grupo: 'Grupo dinâmico: no desenho, a cena contém só o que passou pelo frustum e pelos limites; o resto nem é visitado pelo three.js. Não muda o que aparece, só o caminho. Só vale com o corte "Por setor/chunk".',
    },
    'mc-objeto-render-modo': {
      objeto: 'Por objeto: a cada quadro testa a distância de CADA objeto carregado contra a distância de renderização/Fim. Mais exato na borda; caro com milhares de objetos. É neste modo que "Objetos pequenos só de perto" funciona.',
      chunk: 'Por setor/chunk (padrão): testa só os BLOCOS contra a distância de renderização/Fim e o frustum; o bloco inteiro entra ou sai. Liga as opções de chunks ativos, raio dos cabos, HLOD, blocos em 3D, pré-carga e modo de visibilidade.',
    },
    'mc-shaders-cenario': {
      completo: 'Completos (padrão): cada material com o seu shader (PBR, reflexos, recortes, texturas especiais). O mais bonito; dezenas de programas compilados na 1ª vez que aparecem.',
      simples: 'Simples: todo material vira um Lambert compartilhado (cor + textura, luz difusa e sombras). Poucos shaders, compilados uma vez.',
      minimo: 'Mínimos: um só shader sem luz (matcap) e sem sombras. O mais leve; as luzes do cenário deixam de fazer diferença.',
    },
    'mc-jardinagem-nivel': {
      desligado: 'Desligada: nenhuma planta cresce; vasos e plantas ficam como estão (custo zero).',
      simples: 'Simples (padrão): cresce só com o tempo; confere a cada 10 s.',
      normal: 'Normal: + umidade da terra, rega, saúde e planta seca sem água; confere a cada 3 s.',
      completo: 'Completa: + crescimento animado, folha nova abrindo, folhas murchas/secas, poda e partículas de água; confere a cada 1 s.',
    },
    'mc-jardinagem-dia': {
      30: '1 dia da planta = 30 s reais (alface adulta em ~20 min). Bom para testar.',
      120: '1 dia da planta = 2 min reais (padrão; alface adulta em ~1 h 20 min).',
      600: '1 dia da planta = 10 min reais.',
      3600: '1 dia da planta = 1 hora real.',
      86400: '1 dia da planta = 24 h reais (tempo real).',
    },
    'mc-montagem-entrar': {
      lotes: 'Em lotes (padrão): o 3D abre logo e o resto da cena é montado aos poucos, em segundo plano, do mais perto ao mais longe.',
      raio: 'Na hora o que está no raio de carga: demora um pouco mais para abrir, mas o que se vê já vem pronto; o resto entra quando a câmera chegar perto.',
      tudo: 'Tudo de uma vez: monta o mapa inteiro antes de mostrar (pode travar alguns segundos em mapas enormes).',
    },
    'mc-montagem-mapa': {
      lotes: 'Em lotes (padrão): quando o mapa muda com o 3D aberto, a cena refeita volta aos poucos, em segundo plano.',
      raio: 'Na hora o que está no raio de carga: evita ver o cenário se remontando a cada alteração perto da câmera.',
      tudo: 'Tudo de uma vez: refaz o mapa inteiro antes de mostrar.',
    },
    'mc-lod-pequenos': {
      0: 'Desligado (padrão): objetos pequenos são desenhados até a distância de renderização, como todo o resto.',
      8: 'Até 8 m: objetos com raio < 25 cm (mouse, teclado, tomadas…) só são desenhados a até 8 m. Só no corte "Por objeto" e com "A distância de renderização manda" desligada.',
      15: 'Até 15 m: objetos pequenos (raio < 25 cm) só a até 15 m. Só no corte "Por objeto" e com "A distância de renderização manda" desligada.',
      25: 'Até 25 m: objetos pequenos (raio < 25 cm) só a até 25 m. Só no corte "Por objeto" e com "A distância de renderização manda" desligada.',
    },
    'mc-anisotropia': {
      auto: 'Automática (padrão): cada textura usa o valor dela.',
      1: '1×: sem filtragem anisotrópica — texturas vistas de lado (chão ao longe) ficam borradas; o mais leve.',
      2: '2×: um pouco mais de nitidez nas texturas inclinadas.',
      4: '4×: boa nitidez no chão e nas paredes vistas de lado, custo pequeno.',
      8: '8×: nítido até bem longe; mais leitura de textura por pixel.',
      16: '16× (máxima): o mais nítido; o mais pesado em placas integradas.',
    },
    'mc-lowpoly': {
      normal: 'Normal (padrão): objetos com todos os detalhes e curvas suaves.',
      low: 'Low poly: curvas com 6 lados, esferas 6 × 4, faces facetadas e peças minúsculas ocultas — bem menos triângulos; a cena é remontada.',
    },
    'mc-sem-texturas': {
      com: 'Ligadas (padrão): madeira, concreto, tijolo, tecido… com a textura de cada material.',
      sem: 'Desligadas: cada objeto só com a cor média da textura — menos memória de vídeo e leitura de textura (não muda o número de chamadas de desenho).',
    },
    'mc-res2d': {
      '': 'Automática (padrão): o mapa 2D usa até 2× a densidade da tela — nítido em telas de alta densidade.',
      1: '1×: um pixel do canvas por pixel CSS — mais leve em telas de alta densidade, um pouco menos nítido.',
      0.75: '0,75×: ainda mais leve; o mapa fica levemente borrado.',
    },
    'mc-fps-sem-foco': {
      normal: 'Desenhar normalmente (padrão): o 3D continua no mesmo ritmo com outra janela por cima.',
      15: 'Até 15 fps: com a janela fora de foco, o 3D desenha no máximo 15 quadros por segundo (poupa bateria). A lógica continua.',
      pausar: 'Pausar o desenho: fora de foco, nada é desenhado (a lógica — robôs, relógio, scripts — continua).',
    },
    /* ── Chão, sombras, espelhos ── */
    'mc-chao-mundo3d': {
      tipo: 'O do "Tipo de chão" acima: o chão do mundo usa as tábuas, o quadriculado ou o xadrez escolhido.',
      grama: 'Grama: chão sólido com textura de grama gerada na hora (sem imagem) e tufos em volta de você.',
      terra: 'Terra: chão sólido com textura de terra gerada na hora.',
      rocha: 'Rocha: chão sólido com textura de rocha gerada na hora.',
      areia: 'Areia: chão sólido com textura de areia gerada na hora.',
    },
    'mc-chao-solido3d': {
      ref: 'Só referência: o plano do chão não esconde nada — dá para ver túneis, esgoto e subsolo através dele.',
      solido: 'Sólido: o chão é opaco e esconde o que está embaixo (o subsolo escavado continua aberto).',
    },
    'mc-espelho3d': {
      reflexo: 'Reflexo em tempo real: cada espelho redesenha a cena refletida (Reflector plano) — bonito e caro (uma cena extra por espelho à vista).',
      painel: 'Painel sem reflexo: o espelho vira uma textura clara barata — mais FPS. A distância "Reflexo até" deixa de valer.',
    },
    'mc-dist-espelho3d': {
      10: 'Reflexo até 10 m: espelhos mais longe que isto viram painel (sem reflexo). Só com "Reflexo em tempo real".',
      25: 'Reflexo até 25 m (padrão). Só com "Reflexo em tempo real".',
      50: 'Reflexo até 50 m. Só com "Reflexo em tempo real".',
      100: 'Reflexo até 100 m — o mais pesado. Só com "Reflexo em tempo real".',
    },
    'mc-aluminio3d': {
      realista: 'Realista: alumínio PBR com reflexo do céu e escovado nas peças de toque (maçanetas, puxadores).',
      leve: 'Leve: anodizado PBR igual em todas as peças, sem o escovado.',
      basico: 'Básico: materiais originais de cada objeto — mais FPS.',
    },
    'mc-vidro-janela3d': {
      atual: 'Leve (padrão): todo vidro do cenário com uma textura simples de brilho — quase sem custo.',
      fisico: 'Translúcido PBR: vidro com o MeshStandardMaterial translúcido do three.js (com refração real se "Refração nos vidros" estiver ligada). Mais pesado.',
    },
    /* ── Interação ── */
    'mc-modo-cabos': {
      manual: 'Manual (padrão): ao ligar um cabo, ele é conectado na hora.',
      cinematico: 'Cinemático: o cabo é desenhado de ponta a ponta e a câmera vai para trás do aparelho mostrando a ligação.',
    },
    'mc-itemassoc-selo': {
      plaquinha: 'Plaquinha (padrão): placa pequena com 🔗 numa altura confortável de visão, junto do objeto com item associado.',
      bolinha: 'Bolinha: bolinha azul com 🔗 — o mesmo visual do selo do mapa 2D.',
    },
    'mc-minimapa-pos': { 'inf-esq': 'Minimapa no canto inferior esquerdo da tela do 3D.', 'inf-dir': 'Minimapa no canto inferior direito da tela do 3D.', 'sup-esq': 'Minimapa no canto superior esquerdo da tela do 3D.', 'sup-dir': 'Minimapa no canto superior direito da tela do 3D.' },
    'mc-minimapa-formato': { circulo: 'Minimapa redondo (como uma bússola).', quadrado: 'Minimapa quadrado (mostra mais área nos cantos).', arredondado: 'Minimapa quadrado com os cantos arredondados.' },
    'mc-debug-oculos': {
      esportivo: 'Esportivo (padrão): óculos de lente escudo envolvente na animação do modo debug.',
      'aro-inteiro': 'Esportivo de aro inteiro: duas lentes com armação em volta.',
      classico: 'Clássico: aros retangulares (o modelo de antes).',
    },
    'mc-debug-efeito': {
      borda: 'Brilho em toda a borda da tela (padrão) enquanto o modo debug estiver ligado.',
      tinta: 'Transparência colorida sobre a tela toda enquanto o modo debug estiver ligado.',
      nenhum: 'Nenhum efeito de tela — só os destaques dos objetos.',
    },
    'mc-parede-modificador': { shift: 'Segurando Shift, a grade e o ângulo da parede são desligados (desenho livre); solte para voltar ao encaixe.', alt: 'Segurando Alt, a grade e o ângulo da parede são desligados (desenho livre).', nenhuma: 'Sem tecla: a grade fica sempre ativa ao desenhar paredes.' },
    'mc-parede-snap-angulo-inc': { 15: 'A parede gira em passos de 15° (0°, 15°, 30°…).', 45: 'A parede gira em passos de 45° (padrão: retas e diagonais).', 90: 'A parede gira só em 90° (paredes ortogonais).' },
    'mc-porta-snap-modificador': { shift: 'Segurando Shift, a porta/janela sai do centro da parede e anda livre; solte para voltar a travar no centro.', alt: 'Segurando Alt, a porta/janela anda livre na parede.', nenhuma: 'Sem tecla: a porta/janela trava sempre no centro do vão.' },
    'mc-porta-modo-alinhamento': {
      personagem: 'Conforme a direção do personagem (padrão): a porta/janela solta fica de frente para quem está colocando.',
      cardinal: 'Alinhamento cardinal: fica fixa em N/S/L/O; o botão do meio do mouse cicla a direção.',
      padrao: 'Modo padrão: livre, acompanha a câmera.',
    },
    'mc-objeto-snap-modificador': { shift: 'Segurando Shift, o objeto sai da grade e anda livre; solte para voltar ao encaixe.', alt: 'Segurando Alt, o objeto sai da grade e anda livre.', nenhuma: 'Sem tecla: a grade fica sempre ativa ao posicionar objetos.' },
    'mc-objeto-modo-alinhamento': {
      personagem: 'Conforme a direção do personagem (padrão): o objeto solto fica de frente para quem está colocando.',
      cardinal: 'Alinhamento cardinal: fixo em N/S/L/O; o botão do meio do mouse cicla.',
      padrao: 'Modo padrão: livre, acompanha a câmera.',
    },
    'mc-te285-modo': { atual: 'Janela "Modo de operação": a abertura de sempre, com as escolhas de modo.', cinematica: 'Cinematográfica: o cenário 3D em órbita com o botão ▶ Iniciar; ao iniciar, a janela de sempre aparece (se estiver ligada).' },
    'mc-te285-fonte': { ambos: 'Takes do cenário atual e dos mapas de exemplo, alternados.', atual: 'Só takes do cenário aberto.', exemplos: 'Só takes dos mapas de exemplo do app.' },
    'mc-te286-mov': { orbita: 'Órbita: a câmera circunda cada ponto de interesse.', carrossel: 'Carrossel: a câmera desliza por curvas Bézier suaves passando pelas regiões do mapa, como uma viagem.' },
    /* ── Mapa 2D ── */
    'mc-simb-el': { ambos: 'Ícone + símbolo: tomadas, interruptores e luminárias mostram o ícone do app e o símbolo NBR 5444.', simbolo: 'Só o símbolo da NBR 5444 (planta de instalações).', icone: 'Só o ícone do app (sem a simbologia técnica).' },
    'mc-camadas-arrastar-abas': {
      aba: 'Reposiciona a aba (padrão): arrastar em qualquer parte da aba muda a ordem das camadas.',
      olho: 'Só o quadradinho do olho reposiciona; arrastar o resto da aba rola a fileira de abas.',
      rolar: 'Não reposiciona: arrastar em qualquer parte só rola a fileira de abas.',
    },
    'mc-d2-criterio': { altura: 'Mais acima primeiro: o que tem o topo mais alto (como visto de cima) é desenhado antes de chegar ao limite.', tamanho: 'Maior na tela primeiro: objetos grandes na tela passam na frente dos pequenos no limite.', camada: 'Camada ativa primeiro: os objetos da camada em edição são desenhados antes dos outros.' },
    'mc-d2-excedente': { pontos: 'O que passar do limite vira um ponto da cor do objeto (dá para saber que ele está lá).', ocultar: 'O que passar do limite não é desenhado naquele quadro.' },
    'mc-objeto-novo-indicador': { fixo: 'Selo fixo: o mesmo selo de "novo" durante todo o período.', variavel: 'Varia com o tempo: o selo muda de verde para amarelo e cinza conforme o objeto envelhece.' },
    'mc-objeto-novo-posicao': { misturado: 'Organizados junto dos demais (padrão): objetos novos entram na ordem normal da lista.', inicio: 'No início da lista, num grupo "Objetos novos importados".', fim: 'No final da lista, num grupo "Objetos novos importados".' },
    'mc-foto-fmt-atual': { jpg: 'JPG: arquivo pequeno, com perda (bom para fotos).', png: 'PNG: sem perda, arquivo maior (bom para capturas com texto).', webp: 'WEBP: arquivo menor que o JPG com qualidade parecida (alguns programas antigos não abrem).' },
    'mc-foto-fmt-todas': { jpg: 'JPG: arquivos pequenos, com perda (bom para fotos).', png: 'PNG: sem perda, arquivos maiores.', webp: 'WEBP: arquivos menores que JPG com qualidade parecida.' },
    'mc-medida-angretoqtd285': { um: 'Um: marca só o canto entre o traço novo e o de referência.', quatro: 'Quatro: marca os quatro cantos em volta do cruzamento.' },
    'mc-medida-perpmodo285': { ultimo: 'Último cruzado: a referência do ângulo reto é a última medida/traço cruzado (o segmento ou o prolongamento dele).', proximo: 'Mais próximo de perpendicularidade: a referência é o traço que está mais perto de formar 90° com o novo.' },
    'mc-traco-angretoqtd285': { um: 'Um: marca só o canto entre o traço novo e o de referência.', quatro: 'Quatro: marca os quatro cantos em volta do cruzamento.' },
    'mc-traco-perpmodo285': { ultimo: 'Último cruzado: a referência do ângulo reto é o último traço cruzado (o segmento ou o prolongamento dele).', proximo: 'Mais próximo de perpendicularidade: a referência é o traço que está mais perto de formar 90° com o novo.' },
  };
  /* editor dos cartões (⚡ Desempenho, 🚀 Prioridade FPS): linha → seletor da tela que ela espelha */
  const PE_ALIAS = { raycast: 'mc-raycast-style', res: 'mc-res-mode', dist: 'mc-render-distance', lum: 'mc-modo-luminarias3d', fps: 'mc-fps-limite', aniso: 'mc-anisotropia', tex: 'mc-sem-texturas', res2d: 'mc-res2d', espelho: 'mc-espelho3d', alu: 'mc-aluminio3d', shad: 'mc-shaders-cenario', nebHor: 'mc-neblina-horizonte', vidro: 'mc-vidro-janela3d', sombras: 'mc-sombras3d', chao: 'mc-tipo-chao3d' };
  TITULOS['mc-sombras3d'] = { desligadas: 'Desligadas: sem mapa de sombra (a cena não é desenhada de novo vista do sol) — mais FPS.', media: 'Médias (padrão): mapa de sombra de resolução média.', alta: 'Altas: mapa de sombra maior — bordas mais nítidas, mais pesado.', muito_alta: 'Muito altas: mapa de 4096 px — para GPU dedicada.' };
  /* linhas Ligado/Desligado do editor dos cartões: [texto do "1", texto do "0"] */
  const PE_SN = {
    neb: ['Neblina ligada: os objetos distantes se dissolvem na cor do céu antes do corte da distância de renderização.', 'Neblina desligada: o corte da distância de renderização fica visível como uma borda.'],
    grade: ['Grade de referência ligada no chão (linhas a cada metro).', 'Sem a grade de referência no chão.'],
    aa: ['Antialiasing ligado: bordas suaves (mais pixels processados).', 'Antialiasing desligado: bordas serrilhadas, mais FPS.'],
    refr: ['Refração real nos vidros do cenário (distorce o que se vê através) — mais pesado.', 'Vidros só por opacidade — leve.'],
    nebLim: ['A neblina marca o limite da cena: limpa até 40 % da distância e cobrindo tudo no fim dela; o Fim (far) fica logo depois. Trabalha junto com a distância de renderização.', 'A neblina segue o padrão (não marca o limite da distância).'],
    lowpoly: ['Modelos low poly (poucos polígonos).', 'Modelos normais (detalhados).'],
    ocl: ['Não desenha o que está escondido atrás das paredes do andar da câmera.', 'Desenha também o que está atrás das paredes.'],
    oclGpu: ['Consulta de oclusão na GPU: blocos tapados por qualquer coisa saem do desenho.', 'Sem consulta de oclusão na GPU.'],
    limObj: ['Limite de objetos por quadro ligado: passou do número, o resto não é desenhado naquele quadro (com "A distância manda" ligada, não tira nada de dentro da distância).', 'Sem limite de objetos por quadro.'],
    resAd: ['Resolução adaptativa ligada: baixa a resolução para segurar o FPS alvo.', 'Resolução fixa.'],
  };
  const limpa = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  function rotuloDe(sel) {
    const lab = sel.closest('label, .field, .mc-pe-row'); if (!lab) return '';
    const l = lab.querySelector(':scope > .lbl, :scope > span > .t, :scope > .t, :scope > span:first-child, b'); return limpa(l ? l.textContent : '').replace(/[:：]$/, '').slice(0, 80);
  }
  function chaveDe(sel) {
    if (sel.id) return sel.id;
    const row = sel.closest('.mc-pe-row[data-id]'); if (!row) return null; const id = row.getAttribute('data-id');
    if (sel.getAttribute('data-f') === 'fit') return 'mc-res-custom3d-fit';
    if (PE_ALIAS[id]) return PE_ALIAS[id];
    if (PE_SN[id]) return '@sn:' + id;
    return null;
  }
  function tituloOpcao(chave, op, sel) {
    if (chave && chave.indexOf('@sn:') === 0) { const sn = PE_SN[chave.slice(4)]; return sn ? (op.value === '1' ? sn[0] : sn[1]) : ''; }
    const d = chave && TITULOS[chave]; if (d && d[op.value] != null) return d[op.value];
    /* fora do dicionário: frase montada com o rótulo do campo e o texto da opção */
    const rot = rotuloDe(sel), txt = limpa(op.textContent);
    return rot ? 'Escolhe "' + txt + '" para "' + rot + '".' : 'Opção: ' + txt + '.';
  }
  const aberto375 = (sel) => { try { return sel.matches(':open'); } catch (e) { return document.activeElement === sel; } };   /* [375ª A] lista aberta: não mexer nas opções dela */
  function aplicarEm(sel) {
    if (aberto375(sel)) return;
    const chave = chaveDe(sel);
    /* [370ª] só escreve quando muda: antes, cada volta reescrevia title/data-titulo-auto de TODAS as opções (milhares de mudanças a cada
       segundo nas Configurações 3D) — o navegador recalculava o estilo da janela inteira e a lista do seletor aberta se fechava sozinha */
    [...sel.options].forEach((op) => { if (!op.title || op.dataset.tituloAuto === '1') { const t = tituloOpcao(chave, op, sel); if (op.title !== t) op.title = t; if (op.dataset.tituloAuto !== '1') op.dataset.tituloAuto = '1'; } });
    /* o title do seletor fechado = a opção atual + o title próprio do seletor (ou o do campo em volta, que deixaria de aparecer) */
    const atual = () => { const op = sel.options[sel.selectedIndex]; if (!op) return; if (sel.dataset.tituloBase == null) sel.dataset.tituloBase = sel.getAttribute('title') || ''; const anc = sel.parentElement && sel.parentElement.closest('[title]'); const base = sel.dataset.tituloBase || (anc ? anc.getAttribute('title') : ''); const t = 'Opção atual: ' + limpa(op.textContent) + ' — ' + op.title + (base ? '\n\n' + base : ''); if (sel.title !== t) sel.title = t; };
    atual(); if (!sel._tituloOuvinte300) { sel._tituloOuvinte300 = true; sel.addEventListener('change', atual); }
  }
  function aplicar(raiz) {
    raiz = raiz || document; raiz.querySelectorAll('select').forEach((s) => { try { aplicarEm(s); } catch (e) { /* ignora */ } });
    if (raiz !== document && raiz.nodeType === 1 && !raiz._tituloObs300 && window.MutationObserver) {
      let pend = 0; const obs = new MutationObserver(() => { if (pend) return; pend = setTimeout(() => { pend = 0; if (!raiz.isConnected) { obs.disconnect(); return; } raiz.querySelectorAll('select').forEach((s) => { try { aplicarEm(s); } catch (e) { /* ignora */ } }); }, 120); });
      obs.observe(raiz, { childList: true, subtree: true }); raiz._tituloObs300 = obs;
    }
  }
  window.TitulosOpcoesSeletores = { aplicar, TITULOS, PE_SN, PE_ALIAS };
})();
