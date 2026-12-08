/* =====================================================================================================================
 * js/metro/metro-dados.js — [268ª rodada, 21/10/2026] SIMULADOR DE METRÔ — dados de referência (window.MetroDados).
 *
 * Pedido: "Sobre os trens, pesquise sobre estações de metrô em nova iorque subterrrânes, os sistemas e desenhos de toda a malha e
 * implemente no projeto. […] Faça uma cidade, após isto, com tamanho real e toda a malha de metrô com as novas estações (inclusive
 * subterrâneas e que cobrem os dois lados dos dois trilhos). Sistema de passagens, linhas, detalhes nas composições. Deve ser possível
 * ver todo o mapa de metrô e, na empresa responsável, poder editá-lo em trajeto, nome, tipo de estação. Pesquise também em documentações
 * e livros de construção de metrô e da história do metrô. Não economize recursos, será praticamente um simulador de metrô."
 * + "Busque por outras implementações feitas no Brasil e na França e outros países também. O estilo, funcionamento e interligação de cada
 *   um." + "a sistemática de construção deve ser colocada na empresa."
 * Pesquisa: assets/pesquisas/metro-simulador.md.
 *
 * Este arquivo só tem DADOS (nada de Three.js):
 *   • ESTILOS — sistemas de referência (Nova York divisões A e B, Paris, São Paulo, Rio, Londres, Moscou, Tóquio): medidas dos carros,
 *     portas, capacidade, desempenho, bitola, alimentação, cara das estações (azulejo, colunas, teto, iluminação, portas de plataforma,
 *     placas e entradas). As composições e estações do simulador saem daqui.
 *   • TIPOS_ESTACAO — lateral (2 plataformas laterais), central (ilha), espanhola (ilha + 2 laterais = os dois lados dos dois trilhos),
 *     expressa (4 vias e 2 ilhas, como as expressas de Nova York), elevada e de superfície; NIVEIS — rasa (sem mezanino, entrada separada
 *     por sentido, como as locais do IRT de 1904), média (mezanino com o controle de tarifa) e profunda (mezanino + escadas rolantes).
 *   • METODOS — a SISTEMÁTICA DE CONSTRUÇÃO que a empresa segue (vala a céu aberto, método invertido, tuneladora, NATM, rocha com
 *     explosivos, elevado, superfície) com as fases e a duração de cada uma (dias de obra).
 *   • TARIFAS (única, por zonas, por distância), SINALIZACAO (bloco fixo com sinais e trip-stop, CBTC), CORES (linhas tronco de Nova
 *     York), HISTORIA (linha do tempo) e REFERENCIAS (documentos e livros).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const FT = 0.3048, IN = 0.0254;

  /* ─────────────────────────── estilos (sistemas de referência) ───────────────────────────
   * Carro: Lc comprimento, W largura, H altura (m); portas por lado; lp largura da porta; vagoes por trem; cap passageiros por carro
   * (sentados + em pé); vmax km/h; acel/frea m/s²; bitola m; piso = altura do piso do carro sobre o topo do trilho (m).
   * Estação: azulejo (cor), faixa (faixa de cor/mosaico), colunas, teto, luz, psd (portas de plataforma), placa (cores), entrada.
   * Os números marcados "aprox." não estão na pesquisa e são estimativas de projeto. */
  const ESTILOS = {
    ny_b: {
      rotulo: 'Nova York — Divisão B (carros de 60 pés, tipo R160)', pais: 'Estados Unidos', cidade: 'Nova York', curto: 'NY-B',
      Lc: 18.35, W: 2.98, H: 3.66, portas: 4, lp: 50 * IN, vagoes: 10, unidade: 5, cap: 240, sentados: 43, vmax: 89, acel: 1.12, frea: 1.34, bitola: 1.435, piso: 1.11,
      corpo: 'inox', faixa: null, frente: 'plana', teto: 'reto', pneus: false, terceiro: 'lateral', energia: '625 V CC — 3º trilho de contato por cima, com prancha de proteção',
      assento: '#3b5f8a', corrimao: '#f2c230', mapaFaixa: true, letreiro: 'bullet',
      estacao: { azulejo: '#f4f1e8', rejunte: '#d8d2c4', faixa: true, nomeMosaico: true, colunas: 'perfilI', corColuna: '#2f6b4f', colEsp: 15 * FT, teto: 'plano', luz: 'tubular', psd: 'nenhuma', placa: ['#111111', '#ffffff'], piso: '#8a8680', borda: '#f2c230', entrada: 'escadaGlobos' },
      mao: 'direita', meia: 1.9, nota: 'Carros de 60 pés (18,35 m) × 2,98 m; 4 portas de 50" por lado; trens de 10 carros (2 unidades A-B-B-B-A); 55 mi/h; aceleração 2,5 mi/h/s; frenagem 3,0 mi/h/s.'
    },
    ny_a: {
      rotulo: 'Nova York — Divisão A (carros de 51 pés, tipo R142)', pais: 'Estados Unidos', cidade: 'Nova York', curto: 'NY-A',
      Lc: 15.65, W: 2.68, H: 3.62, portas: 3, lp: 54 * IN, vagoes: 10, unidade: 5, cap: 182, sentados: 38, vmax: 89, acel: 1.12, frea: 1.34, bitola: 1.435, piso: 43.75 * IN,
      corpo: 'inox', faixa: null, frente: 'plana', teto: 'reto', pneus: false, terceiro: 'lateral', energia: '625 V CC — 3º trilho de contato por cima',
      assento: '#c2410c', corrimao: '#cbd5e1', mapaFaixa: true, letreiro: 'bullet',
      estacao: { azulejo: '#f7f4ec', rejunte: '#d6cfbf', faixa: true, nomeMosaico: true, colunas: 'redonda', corColuna: '#1f3d2b', colEsp: 15 * FT, teto: 'abobadilha', luz: 'tubular', psd: 'nenhuma', placa: ['#111111', '#ffffff'], piso: '#8a8680', borda: '#f2c230', entrada: 'quiosque' },
      mao: 'direita', meia: 1.85, nota: 'Túneis e carros mais estreitos (antigo IRT): 51 pés (15,65 m) × 2,68 m; 3 portas de 54" por lado; piso a 3 pés 7¾" (1,11 m). As divisões A e B não se misturam em serviço.'
    },
    paris: {
      rotulo: 'Paris — metrô sobre pneus (tipo MP), abóbada elíptica', pais: 'França', cidade: 'Paris', curto: 'PAR',
      Lc: 15.2, W: 2.45, H: 3.47, portas: 3, lp: 1.65, vagoes: 6, unidade: 6, cap: 150, sentados: 24, vmax: 80, acel: 1.3, frea: 1.3, bitola: 1.435, piso: 1.0,
      corpo: 'pintado', cor: '#e8edf0', faixa: '#1f8f7a', frente: 'arredondada', teto: 'reto', pneus: true, terceiro: 'barraGuia', energia: '750 V CC — barras-guia laterais (pneus)',
      assento: '#1f8f7a', corrimao: '#9ca3af', mapaFaixa: true, letreiro: 'numero',
      estacao: { azulejo: '#fbfbf7', rejunte: '#dcdcd2', faixa: false, nomeMosaico: false, biselado: true, colunas: 'nenhuma', teto: 'abobada', vaoAbobada: 14.1, alturaAbobada: 5.9, luz: 'onda', psd: 'nenhuma', placa: ['#1c3f94', '#ffffff'], piso: '#9b938a', borda: '#e5e7eb', entrada: 'artNouveau' },
      mao: 'direita', meia: 1.65, nota: 'Abóbada elíptica de 14,1 × 5,9 m com 2 plataformas laterais de 4 m; azulejos brancos biselados; trens sobre pneus (linhas 1, 4, 6, 11 e 14) desde 1951; Linha 14 automática desde 1998.'
    },
    sp: {
      rotulo: 'São Paulo — bitola larga (1,60 m), aço inox e faixa da linha', pais: 'Brasil', cidade: 'São Paulo', curto: 'SP',
      Lc: 22.0, W: 3.14, H: 3.6, portas: 4, lp: 1.3, vagoes: 6, unidade: 6, cap: 330, sentados: 48, vmax: 87, acel: 1.1, frea: 1.2, bitola: 1.6, piso: 1.1,
      corpo: 'inox', faixa: 'linha', frente: 'inclinada', teto: 'reto', pneus: false, terceiro: 'lateral', energia: '750 V CC — 3º trilho',
      assento: '#64748b', corrimao: '#cbd5e1', mapaFaixa: true, letreiro: 'numero',
      estacao: { azulejo: '#d4d0c8', rejunte: '#bdb8ae', faixa: true, nomeMosaico: false, concreto: true, colunas: 'pilar', corColuna: '#b9b4ab', colEsp: 9, teto: 'caixotao', luz: 'linear', psd: 'cheia', placa: ['#1f2937', '#ffffff'], piso: '#7c7873', borda: '#f2c230', entrada: 'pavilhao' },
      mao: 'direita', meia: 2.0, nota: 'Linha 1-Azul (1974): bitola de 1.600 mm e 750 V no 3º trilho; Linha 4-Amarela (2010): trens sem condutor e portas de plataforma (medidas do carro aprox.).'
    },
    rio: {
      rotulo: 'Rio de Janeiro — bitola larga, linhas 1/4 e 2 com trecho compartilhado', pais: 'Brasil', cidade: 'Rio de Janeiro', curto: 'RIO',
      Lc: 22.0, W: 3.1, H: 3.6, portas: 4, lp: 1.3, vagoes: 6, unidade: 6, cap: 320, sentados: 44, vmax: 80, acel: 1.0, frea: 1.2, bitola: 1.6, piso: 1.1,
      corpo: 'inox', faixa: 'linha', frente: 'inclinada', teto: 'reto', pneus: false, terceiro: 'lateral', energia: '750 V CC — 3º trilho',
      assento: '#f97316', corrimao: '#cbd5e1', mapaFaixa: true, letreiro: 'numero',
      estacao: { azulejo: '#e6e1d6', rejunte: '#c9c2b4', faixa: true, nomeMosaico: false, concreto: true, colunas: 'pilar', corColuna: '#a8a29e', colEsp: 10, teto: 'plano', luz: 'linear', psd: 'nenhuma', placa: ['#0f766e', '#ffffff'], piso: '#8b8b83', borda: '#f2c230', entrada: 'pavilhao' },
      mao: 'direita', meia: 2.0, nota: 'Aberto em 1979; linhas 1/4 operam como um serviço e dividem com a Linha 2 cerca de 5 km (10 estações) entre Central e Botafogo (medidas do carro aprox.).'
    },
    londres: {
      rotulo: 'Londres — "tube" profundo (perfil redondo, túneis de 3,56 m)', pais: 'Reino Unido', cidade: 'Londres', curto: 'LON',
      Lc: 16.0, W: 2.63, H: 2.88, portas: 3, lp: 1.6, vagoes: 7, unidade: 7, cap: 130, sentados: 34, vmax: 80, acel: 1.3, frea: 1.15, bitola: 1.435, piso: 0.8,
      corpo: 'pintado', cor: '#e5e7eb', faixa: '#dc2626', frente: 'arredondada', teto: 'redondo', pneus: false, terceiro: 'quarto', energia: '630 V CC — 4º trilho (−210 V no central, +420 V no externo)',
      assento: '#1e3a8a', corrimao: '#facc15', mapaFaixa: false, letreiro: 'texto',
      estacao: { azulejo: '#efe9dc', rejunte: '#cfc6b3', faixa: true, nomeMosaico: false, colunas: 'nenhuma', teto: 'tubo', luz: 'tubular', psd: 'nenhuma', placa: ['#1e3a8a', '#ffffff'], piso: '#6b6b66', borda: '#f2c230', avisoVao: true, entrada: 'predio' },
      mao: 'esquerda', meia: 3.0, nota: 'Primeira ferrovia subterrânea (Metropolitan Railway, 1863, em vala a céu aberto); linhas "tube" em túneis redondos de 11 pés 8" (3,56 m) — cada via no seu tubo.'
    },
    moscou: {
      rotulo: 'Moscou — "palácios" subterrâneos (pilares e três abóbadas)', pais: 'Rússia', cidade: 'Moscou', curto: 'MOS',
      Lc: 19.2, W: 2.7, H: 3.7, portas: 4, lp: 1.2, vagoes: 8, unidade: 8, cap: 270, sentados: 40, vmax: 90, acel: 1.2, frea: 1.2, bitola: 1.52, piso: 1.1,
      corpo: 'pintado', cor: '#2b4f9a', faixa: '#7dd3fc', frente: 'plana', teto: 'reto', pneus: false, terceiro: 'lateral', energia: '825 V CC — 3º trilho de contato por baixo (aprox.)',
      assento: '#b45309', corrimao: '#d1d5db', mapaFaixa: false, letreiro: 'texto',
      estacao: { azulejo: '#efe6d6', rejunte: '#d6c7aa', marmore: true, faixa: false, nomeMosaico: false, colunas: 'pilono', corColuna: '#e8dcc4', colEsp: 8, teto: 'abobada', vaoAbobada: 9.5, alturaAbobada: 6.2, luz: 'lustre', psd: 'nenhuma', placa: ['#b91c1c', '#ffffff'], piso: '#5b4b3a', borda: '#9ca3af', entrada: 'pavilhao' },
      mao: 'direita', meia: 2.0, nota: 'Aberto em 15/05/1935; 80 estações profundas (tipo pilono com três abóbadas é o mais comum) e 114 rasas; anel (Koltsevaya) liga as radiais.'
    },
    toquio: {
      rotulo: 'Tóquio — inox com faixa da linha, numeração de estações e portas de plataforma', pais: 'Japão', cidade: 'Tóquio', curto: 'TYO',
      Lc: 20.0, W: 2.85, H: 3.65, portas: 4, lp: 1.3, vagoes: 10, unidade: 10, cap: 280, sentados: 51, vmax: 100, acel: 0.92, frea: 1.0, bitola: 1.067, piso: 1.15,
      corpo: 'inox', faixa: 'linha', frente: 'inclinada', teto: 'reto', pneus: false, terceiro: 'catenaria', energia: '1.500 V CC — catenária rígida (aprox.)',
      assento: '#be123c', corrimao: '#e5e7eb', mapaFaixa: true, letreiro: 'numero',
      estacao: { azulejo: '#f1f5f9', rejunte: '#d6dde5', faixa: true, nomeMosaico: false, colunas: 'redonda', corColuna: '#e2e8f0', colEsp: 7, teto: 'plano', luz: 'linear', psd: 'meia', placa: ['#0f172a', '#ffffff'], piso: '#c8c4bb', borda: '#facc15', numeracao: true, entrada: 'cobertura' },
      mao: 'esquerda', meia: 1.8, nota: 'Serviço direto (through-running) com ferrovias privadas; estações numeradas (ex.: M-09, F-13); baldeação entre operadoras passa por duas linhas de bloqueio.'
    },
  };

  /* ─────────────────────────── tipos de estação e níveis ─────────────────────────── */
  const TIPOS_ESTACAO = {
    lateral: { rotulo: 'Lateral — 2 plataformas laterais (trilhos no meio)', curto: 'Lateral', plat: 4.2 },
    central: { rotulo: 'Central (ilha) — 1 plataforma entre os trilhos', curto: 'Ilha', plat: 9.0 },
    espanhola: { rotulo: 'Espanhola — ilha + 2 laterais (os dois lados dos dois trilhos)', curto: 'Espanhola', plat: 7.0, lat: 4.0 },
    expressa: { rotulo: 'Expressa (NY) — 4 vias e 2 ilhas (local + expresso)', curto: 'Expressa', plat: 7.5 },
    elevada: { rotulo: 'Elevada — sobre a avenida (estrutura de aço)', curto: 'Elevada', plat: 4.0 },
    superficie: { rotulo: 'Superfície — no nível da rua', curto: 'Superfície', plat: 4.0 },
  };
  const NIVEIS = {
    rasa: { rotulo: 'Rasa (sem mezanino; entrada separada por sentido)', trilho: -6.4 },
    media: { rotulo: 'Média (mezanino com bloqueios)', trilho: -11.5 },
    profunda: { rotulo: 'Profunda (mezanino + escadas rolantes)', trilho: -24 },
  };

  /* ─────────────────────────── sistemática de construção (empresa) ───────────────────────────
   * Cada método: rótulo, onde se usa, referência histórica e fases { id, rotulo, dias (por estação/por 100 m de túnel), vis } — vis diz o
   * que aparece no 3D durante a fase (tapume, decking, guindaste, tuneladora, frente NATM…). */
  const METODOS = {
    vala: { rotulo: 'Vala a céu aberto (cut-and-cover)', uso: 'estações e túneis rasos (cobertura < ~12 m)', ref: 'IRT de Nova York (1900–1904): teto do túnel ~76 cm abaixo da rua, colunas a cada 15 pés; Linha 1-Azul de São Paulo; Metropolitan Railway (Londres, 1863).',
      fases: [
        { id: 'desvio', rotulo: 'Desvio do trânsito e das redes (água, gás, esgoto, energia); tapumes', dias: 30, vis: 'tapume' },
        { id: 'contencao', rotulo: 'Contenção lateral: estacas-prancha / perfis com pranchões (ou parede-diafragma)', dias: 45, vis: 'tapume' },
        { id: 'escavacao', rotulo: 'Escavação em etapas com escoras; pavimento provisório (decking) para o trânsito passar por cima', dias: 90, vis: 'decking' },
        { id: 'estrutura', rotulo: 'Laje de fundo, paredes e laje de cobertura (em 1904: vigas de aço e abobadilhas de concreto)', dias: 120, vis: 'estrutura' },
        { id: 'reaterro', rotulo: 'Impermeabilização, reaterro e reposição da rua', dias: 30, vis: 'estrutura' },
        { id: 'via', rotulo: 'Via permanente: laje/lastro, dormentes, trilhos e 3º trilho', dias: 25, vis: 'via' },
        { id: 'sistemas', rotulo: 'Energia, sinalização (blocos ou CBTC), ventilação e comunicação', dias: 30, vis: 'via' },
        { id: 'acabamento', rotulo: 'Acabamentos: azulejos, mosaicos de nome, placas, bloqueios e iluminação', dias: 40, vis: 'acabamento' },
        { id: 'testes', rotulo: 'Marcha em vazio, testes e início da operação', dias: 15, vis: 'pronto' }] },
    invertido: { rotulo: 'Método invertido (top-down)', uso: 'estações sob avenidas movimentadas', ref: 'Paredes-diafragma e laje de cobertura primeiro; a rua é reaberta e a escavação segue por baixo da laje.',
      fases: [
        { id: 'desvio', rotulo: 'Desvio de trânsito e redes; tapumes em meia pista', dias: 25, vis: 'tapume' },
        { id: 'diafragma', rotulo: 'Paredes-diafragma (lama bentonítica, armadura e concreto submerso)', dias: 60, vis: 'tapume' },
        { id: 'laje', rotulo: 'Laje de cobertura concretada no nível da rua; rua reaberta', dias: 40, vis: 'estrutura' },
        { id: 'escavacao', rotulo: 'Escavação sob a laje até o fundo (lajes intermediárias escoram as paredes)', dias: 110, vis: 'estrutura' },
        { id: 'fundo', rotulo: 'Laje de fundo e estruturas internas (mezanino, plataformas)', dias: 50, vis: 'estrutura' },
        { id: 'via', rotulo: 'Via permanente', dias: 25, vis: 'via' },
        { id: 'sistemas', rotulo: 'Sistemas e acabamentos', dias: 60, vis: 'acabamento' },
        { id: 'testes', rotulo: 'Testes e início da operação', dias: 15, vis: 'pronto' }] },
    shield: { rotulo: 'Tuneladora (shield / TBM)', uso: 'túneis profundos em solo ou rocha, sem abrir a rua', ref: 'Tuneladora da Second Avenue Subway: cabeça de 22 pés, ~485 t, ~50 pés por dia; anéis de aduelas atrás do escudo.',
      fases: [
        { id: 'poco', rotulo: 'Poço de ataque (vala profunda com contenção)', dias: 40, vis: 'tapume' },
        { id: 'montagem', rotulo: 'Montagem da tuneladora e do trem de apoio no poço', dias: 30, vis: 'tapume' },
        { id: 'escavacao', rotulo: 'Escavação: cabeça de corte gira, anéis de aduelas montados atrás (≈15 m/dia)', dias: 0, porMetro: 1 / 15, vis: 'tbm' },
        { id: 'saida', rotulo: 'Poço de saída e retirada da máquina', dias: 15, vis: 'via' },
        { id: 'via', rotulo: 'Laje de via, trilhos e 3º trilho', dias: 0, porMetro: 1 / 60, vis: 'via' },
        { id: 'sistemas', rotulo: 'Sinalização, energia e ventilação', dias: 0, porMetro: 1 / 80, vis: 'pronto' }] },
    natm: { rotulo: 'NATM (Novo Método Austríaco)', uso: 'túneis e cavernas de estação em solo firme', ref: 'Escavação parcializada (calota, bancada, arco invertido), cambotas metálicas e concreto projetado; revestimento final depois.',
      fases: [
        { id: 'emboque', rotulo: 'Emboque (poço ou portal) e tratamento do solo', dias: 25, vis: 'tapume' },
        { id: 'calota', rotulo: 'Calota: avanços de ~1 m, cambotas e concreto projetado', dias: 0, porMetro: 1 / 4, vis: 'natm' },
        { id: 'bancada', rotulo: 'Bancada e arco invertido (fecha o anel)', dias: 0, porMetro: 1 / 6, vis: 'natm' },
        { id: 'revestimento', rotulo: 'Impermeabilização e revestimento final em concreto', dias: 0, porMetro: 1 / 10, vis: 'via' },
        { id: 'via', rotulo: 'Via permanente e sistemas', dias: 0, porMetro: 1 / 40, vis: 'pronto' }] },
    rocha: { rotulo: 'Rocha com explosivos (drill-and-blast)', uso: 'túneis em rocha dura (xisto de Manhattan)', ref: 'Furos com dinamite, limpeza do material e escudo protegendo os "sandhogs"; usado na linha da 6ª Avenida (1938).',
      fases: [
        { id: 'emboque', rotulo: 'Poço/portal e ventilação provisória', dias: 20, vis: 'tapume' },
        { id: 'fogo', rotulo: 'Ciclos de perfuração, carga, detonação, ventilação e retirada (≈5 m/dia)', dias: 0, porMetro: 1 / 5, vis: 'natm' },
        { id: 'tirantes', rotulo: 'Tirantes, tela e concreto projetado', dias: 0, porMetro: 1 / 12, vis: 'via' },
        { id: 'via', rotulo: 'Via permanente e sistemas', dias: 0, porMetro: 1 / 40, vis: 'pronto' }] },
    elevado: { rotulo: 'Elevado (estrutura sobre a avenida)', uso: 'periferia e travessias', ref: 'Elevados de aço sobre colunas (Nova York desde 1868) ou viadutos de concreto.',
      fases: [
        { id: 'fundacoes', rotulo: 'Fundações (estacas e blocos) nas calçadas/canteiro', dias: 0, porMetro: 1 / 20, vis: 'tapume' },
        { id: 'pilares', rotulo: 'Colunas/pilares', dias: 0, porMetro: 1 / 25, vis: 'pilares' },
        { id: 'vigas', rotulo: 'Vigas e tabuleiro (içados pelo guindaste)', dias: 0, porMetro: 1 / 25, vis: 'estrutura' },
        { id: 'via', rotulo: 'Via, 3º trilho e sinalização', dias: 0, porMetro: 1 / 50, vis: 'pronto' }] },
    superficie: { rotulo: 'Superfície / trincheira', uso: 'rampas de portal e trechos no nível do chão', ref: 'Terraplenagem, drenagem, muros de arrimo e lastro.',
      fases: [
        { id: 'terra', rotulo: 'Terraplenagem e muros de arrimo', dias: 0, porMetro: 1 / 30, vis: 'tapume' },
        { id: 'via', rotulo: 'Drenagem, lastro e via', dias: 0, porMetro: 1 / 60, vis: 'pronto' }] },
  };
  /** Dias de obra de um método para uma estação (comprimento L em m) ou para um trecho de túnel. */
  function diasDe(metodo, L) { const M = METODOS[metodo] || METODOS.vala; return M.fases.reduce((a, f) => a + (f.dias || 0) + (f.porMetro ? f.porMetro * (L || 0) : 0), 0); }

  /* ─────────────────────────── tarifas ─────────────────────────── */
  const TARIFAS = {
    unica: { rotulo: 'Tarifa única por entrada (Nova York, Paris, Rio)', nota: 'Paga-se ao passar o bloqueio; baldeação entre linhas dentro da área paga é gratuita. Nova York: US$ 3,00 desde jan/2026 e teto semanal de US$ 35 no OMNY.' },
    zonas: { rotulo: 'Por zonas concêntricas (Londres)', nota: 'Londres usa 9 zonas (zona 1 no centro); paga-se pela combinação de zonas da viagem — cartão Oyster (2003) e cartão bancário por aproximação (2014).' },
    distancia: { rotulo: 'Por distância (Tóquio)', nota: 'O preço cresce com a distância da viagem; baldeação entre operadoras diferentes passa por duas linhas de bloqueio.' },
  };
  const MEIOS = [
    { id: 'cartao', rotulo: 'Cartão recarregável (tipo MetroCard/Bilhete Único)' },
    { id: 'aproximacao', rotulo: 'Aproximação (cartão bancário/celular, tipo OMNY)' },
    { id: 'ficha', rotulo: 'Ficha (token, como em Nova York de 1953 a 2003)' },
  ];

  /* ─────────────────────────── sinalização ─────────────────────────── */
  const SINALIZACAO = {
    bloco: { rotulo: 'Bloco fixo (circuito de via + sinais + trip-stop)', bloco: 1000 * FT, nota: 'Blocos de ~1.000 pés (300 m); verde = livre, amarelo = próximo sinal vermelho, vermelho = pare; o braço de trip-stop aciona o freio se o trem passar no vermelho.' },
    cbtc: { rotulo: 'CBTC (bloco móvel por rádio)', margem: 60, nota: 'O trem sabe a posição exata do da frente e freia pela curva; na Linha L (Canarsie, 2006) a capacidade foi de 15 para 20 trens/h; na 7 (Flushing) chegou a 29 trens/h com operação automática.' },
  };

  /* ─────────────────────────── cores (linhas tronco de Nova York) e paleta ─────────────────────────── */
  const CORES = [
    { nome: 'Azul (8ª Av.)', cor: '#0039a6' }, { nome: 'Laranja (6ª Av.)', cor: '#ff6319' }, { nome: 'Verde-limão (Crosstown)', cor: '#6cbe45' },
    { nome: 'Cinza (Canarsie)', cor: '#a7a9ac' }, { nome: 'Marrom (Nassau)', cor: '#996633' }, { nome: 'Amarelo (Broadway)', cor: '#fccc0a' },
    { nome: 'Vermelho (Broadway–7ª Av.)', cor: '#ee352e' }, { nome: 'Verde (Lexington)', cor: '#00933c' }, { nome: 'Roxo (Flushing)', cor: '#b933ad' },
    { nome: 'Turquesa (2ª Av.)', cor: '#00add0' }, { nome: 'Cinza-escuro (ponte/shuttle)', cor: '#808183' }];
  /** Cor do texto sobre um fundo (bolinha da linha): preto no amarelo, branco no resto. */
  const textoSobre = (hex) => { const n = parseInt(String(hex || '#000').slice(1, 7), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return (0.299 * r + 0.587 * g + 0.114 * b) > 170 ? '#111111' : '#ffffff'; };

  /* ─────────────────────────── nomes fictícios ─────────────────────────── */
  const AVENIDAS = ['Atlântida', 'dos Ipês', 'Central', 'Aurora', 'das Nações', 'Horizonte', 'do Porto', 'Bandeirantes', 'Primavera', 'das Palmeiras', 'Liberdade', 'Paraíso', 'Cristal', 'Imperial', 'do Farol', 'Jacarandá', 'Boa Vista', 'Ouro Verde', 'Tamarindo', 'Estrela'];
  const BAIRROS = ['Vila Nova', 'Jardim Sul', 'Alto da Serra', 'Porto Velho', 'Campo Belo', 'Bela Vista', 'Parque Leste', 'Lagoa', 'Santa Rita', 'Vale Verde', 'Mirante', 'Cais', 'Pedreira', 'Moinho', 'Brisa', 'Catedral', 'Mercado', 'Fundição', 'Ferreiros', 'Vidraria'];
  const EMPRESA = { nome: 'SUBTERRA — Companhia Metropolitana de Trilhos', curto: 'SUBTERRA', cor: '#0f3d6e' };

  /* ─────────────────────────── história e referências ─────────────────────────── */
  const HISTORIA = [
    { ano: 1863, txt: 'Londres: Metropolitan Railway (Paddington–Farringdon) — primeira ferrovia subterrânea de passageiros, a vapor, em vala a céu aberto; 38 mil passageiros no 1º dia.' },
    { ano: 1868, txt: 'Nova York: primeiro elevado de passageiros (Greenwich Street).' },
    { ano: 1890, txt: 'Londres: City & South London Railway — primeiro "tube" elétrico profundo (túneis de 3,10 m).' },
    { ano: 1896, txt: 'Budapeste: linha M1, primeiro metrô da Europa continental.' },
    { ano: 1897, txt: 'Boston: Tremont Street Subway, primeiro túnel de bondes dos EUA.' },
    { ano: 1900, txt: 'Paris: Linha 1 abre em 19/07, na Exposição Universal; plano de Fulgence Bienvenüe (1896); entradas Art Nouveau de Hector Guimard (141 construídas até 1912).' },
    { ano: 1904, txt: 'Nova York: IRT abre em 27/10 (City Hall–145th St), William Barclay Parsons engenheiro-chefe; locais com plataformas laterais a cada ~400 m, expressas com ilhas a cada ~2,4 km; tarifa de 5 centavos.' },
    { ano: 1927, txt: 'Tóquio: linha Ginza (Ueno–Asakusa), primeiro metrô da Ásia.' },
    { ano: 1935, txt: 'Moscou: abre em 15/05 (linha Sokolnicheskaya) — estações-palácio com mármore, mosaicos e lustres.' },
    { ano: 1951, txt: 'Paris: a RATP põe em serviço a tecnologia de metrô sobre pneus.' },
    { ano: 1953, txt: 'Nova York: nasce a Transit Authority; tarifa de 15 centavos com a ficha (token).' },
    { ano: 1974, txt: 'São Paulo: Linha 1-Azul em operação comercial em 14/09 — primeiro metrô do Brasil (bitola de 1,60 m, 750 V).' },
    { ano: 1979, txt: 'Rio de Janeiro: metrô abre em 05/03 com 5 estações.' },
    { ano: 1994, txt: 'Nova York: bloqueios do MetroCard (Wall St e Whitehall St, 06/01).' },
    { ano: 1998, txt: 'Paris: Linha 14 (Météor) já nasce automática, com portas de plataforma.' },
    { ano: 2006, txt: 'Nova York: Linha L (Canarsie) com CBTC (Siemens Trainguard MT) praticamente pronto em dezembro.' },
    { ano: 2010, txt: 'São Paulo: Linha 4-Amarela — trens sem condutor e portas de plataforma; primeira PPP do tipo no Brasil.' },
    { ano: 2014, txt: 'Londres: pagamento por cartão bancário sem contato no metrô (setembro).' },
    { ano: 2019, txt: 'Nova York: OMNY (aproximação) em 31/05; 7 (Flushing) com operação automática e 29 trens/h.' },
    { ano: 2025, txt: 'Nova York: MetroCard encerrado em 31/12; só OMNY a partir de 2026 (tarifa US$ 3,00, teto semanal US$ 35).' },
  ];
  const REFERENCIAS = [
    { t: 'Signaling of the New York City Subway (Wikipedia)', u: 'https://en.wikipedia.org/wiki/Signaling_of_the_New_York_City_Subway' },
    { t: 'Early history of the IRT subway (Wikipedia)', u: 'https://en.wikipedia.org/wiki/Early_history_of_the_IRT_subway' },
    { t: 'Subway Construction Then and Now — New York Transit Museum (PDF)', u: 'https://www.nytransitmuseum.org/wp-content/uploads/2020/04/Subway-Construction-Then-and-Now.pdf' },
    { t: 'Clifton Hood — 722 Miles: The Building of the Subways and How They Transformed New York (livro)', u: 'https://opac.hsp.org/Record/marc-ocn503239374/Description' },
    { t: 'Brian J. Cudahy — Under the Sidewalks of New York (livro)', u: 'https://stoutbooks.com/products/under-the-sidewalks-of-new-york-the-story-of-the-worlds-greatest-subway-system-2718' },
    { t: 'Architecture of the Paris Métro (Wikipedia)', u: 'https://en.wikipedia.org/wiki/Architecture_of_the_Paris_Metro' },
    { t: 'Line 1 (São Paulo Metro) (Wikipedia)', u: 'https://en.wikipedia.org/wiki/Line_1_(S%C3%A3o_Paulo_Metro)' },
    { t: 'Rio de Janeiro Metro (Wikipedia)', u: 'https://en.wikipedia.org/wiki/Rio_de_Janeiro_Metro' },
    { t: 'List of Moscow Metro stations (Wikipedia)', u: 'https://en.wikipedia.org/wiki/List_of_Moscow_Metro_stations' },
  ];

  window.MetroDados = { FT, IN, ESTILOS, TIPOS_ESTACAO, NIVEIS, METODOS, diasDe, TARIFAS, MEIOS, SINALIZACAO, CORES, textoSobre, AVENIDAS, BAIRROS, EMPRESA, HISTORIA, REFERENCIAS };
})();
