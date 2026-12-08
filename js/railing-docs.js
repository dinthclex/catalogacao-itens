/**
 * railing-docs.js — RODADA 140 (04/10/2026 UTC)
 *
 * Pedido verbatim: "Produza uma documentação com renderzações usando os objetos padrão do app para os três
 * tipo de Corrimão, suas características de modo que todas as posibilidades e limitações apareçam e diversos
 * cenários. Medidas que são usadas, soluções aplicadas, opções disponíveis, casos de uso. Coloque em uma seção
 * nas 'configurações 2D', com um botão que dá acesso a essa documentação." + "faça um grupo de renders
 * próximos e com medidas."
 *
 * Janela de DOCUMENTAÇÃO (sem campos de configuração): `RailingDocs.abrir()`.
 * As imagens são renders REAIS do próprio app (Engine3D + objetos padrão: escada 1,3 × 3 m, 2 m de altura,
 * 11 degraus; Cubo 3D como patamar/plataforma; escadas a 180° em "U").
 * [221ª] Pedido verbatim: "As imagens que estão ali devem ser renderizadas em tempo real em um cenário simples a
 * parte. Para não ter que guardar arquivos de imagem." — os .jpg de assets/docs/railing foram REMOVIDOS: cada
 * figura agora é montada e renderizada AO VIVO num estúdio 3D fora da tela (ObjDocs._criarEstudio: Engine3D
 * próprio, chão quadriculado de 30 cm, luz do dia fixa). Cada nome de figura tem uma "cena" (CENAS, abaixo) que
 * monta um mapa mínimo só com escada / Cubo 3D / guarda-corpos e diz de onde olhar. As cotas vermelhas das
 * figuras "Medidas" são projetadas das coordenadas 3D reais da própria cena (Vector3.project) e desenhadas por
 * cima num canvas 2D. Render sob demanda (IntersectionObserver: só o que entra na tela), em fila, e guardado só
 * na memória da sessão (reabrir a documentação é instantâneo; nada vai para o disco).
 */
(function (raiz) {
  'use strict';
  /* [221ª] sem pasta de imagens: as figuras são renderizadas ao vivo (ver CENAS / _renderizarFila) */
  const _esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const _ul = (a) => '<ul style="margin:4px 0 8px; padding-left:18px">' + a.map((x) => '<li>' + x + '</li>').join('') + '</ul>';
  const _tab = (linhas) => '<table style="width:100%; border-collapse:collapse; font-size:12.5px; margin:4px 0 8px">' + linhas.map((l) => `<tr><td style="padding:3px 8px 3px 0; border-bottom:1px solid var(--border); vertical-align:top; white-space:nowrap"><b>${l[0]}</b></td><td style="padding:3px 0; border-bottom:1px solid var(--border)">${l[1]}</td></tr>`).join('') + '</table>';
  /* [221ª] a figura nasce como um quadro "renderizando…" (proporção 8:5) que vira <img> quando a cena é renderizada ao vivo */
  const _fig = (arq, legenda) => `<figure style="margin:8px 0; flex:1 1 300px; min-width:240px"><div class="rl-render" data-arq="${arq}" data-alt="${_esc(legenda.replace(/<[^>]+>/g, ''))}" style="width:100%; aspect-ratio:8/5; border-radius:8px; border:1px solid var(--border); background:#dfe6ee; display:flex; align-items:center; justify-content:center; font-size:11.5px; color:#56606c; overflow:hidden">renderizando…</div><figcaption style="font-size:11.5px; color:var(--text-dim); margin-top:3px">${legenda}</figcaption></figure>`;
  const _figs = (arr) => '<div style="display:flex; flex-wrap:wrap; gap:10px">' + arr.map((a) => _fig(a[0], a[1])).join('') + '</div>';

  const GERAL = {
    criar: [
      'Cabeçalho do mapa 2D / "Ver em 3D" (modo Corrimão): escolha o <b>tipo</b> (Tubular, Alumínio ou Inox) e o modo <b>Estrutura padrão</b> (reta de 2 m centrada na tela) ou <b>Desenho livre</b> (polilinha: um clique por vértice; duplo clique, Enter ou Esc finalizam; Backspace desfaz o último ponto; Shift trava em múltiplos de 15°).',
      'No 3D o ponto clicado assenta na superfície mirada (chão, degrau, plataforma/Cubo 3D). No 2D a altura vem do piso/escada/Cubo sob o ponto.',
      '<b>Editar no 2D (Canvas)</b>: clicar num vértice arrasta só o vértice (hover especial; Shift = múltiplos de 15°); arrastar a aresta move a estrutura inteira. Vértices podem ser ligados a outras estruturas (postes compartilhados).',
      '<b>Workspace</b> (2D + 3D lado a lado): os dois mostram os mesmos dados; o "fantasma" do corrimão aparece no 3D enquanto você desenha no 2D, e qualquer alteração aparece nos dois na hora.',
    ],
    solucoes: [
      '<b>Segue a escada/rampa</b>: cada poste assenta no piso REAL sob ele (degrau, Cubo 3D, chão). Em escadas, os tubos acompanham a reta que liga os "narizes" dos degraus (inclinação da própria escada) — ficam paralelos ao lance.',
      '<b>Continuidade entre lances</b>: um corrimão por lance; em escadas a 180° com patamar (Cubo 3D esticado) cada corrimão sobe no seu lance e o poste do patamar fica na altura do patamar.',
      '<b>Postes</b>: a colisão e o apoio usam a dimensão real do poste (colar de 7 cm no Alumínio, prato de 17 cm no Inox, espessura no Tubular).',
      '<b>Esquadria</b> (Tubular e tubos de cima): cada quina é cortada no plano bissetor, sem fresta; pontas livres levam tampa.',
      '<b>Alumínio – vão vertical constante</b>: a distância de 43,3 cm entre os dois tubos horizontais é medida na VERTICAL do mundo (perpendicular ao piso), também em rampa/escada.',
      '<b>Alumínio – projeção mínima</b>: o trecho reto que sai de cada conexão antes de inclinar é o mínimo necessário para os dois tubos ficarem paralelos e alinhados (automático; configurável).',
      '<b>Alumínio – validação do tubo</b>: se a inclinação/posição fizer a ponta do tubo sair da conexão, o app testa o tubo e usa um desenho de reserva (mais projeção) em vez de deixar a ponta aparecer.',
      '<b>Alumínio – boca fechada</b>: quando o corte perpendicular deixaria um buraco na conexão, o plano de corte é inclinado/girado até tapar a abertura.',
      '<b>Perímetro fechado</b>: trecho repetido (último = primeiro ponto) é ignorado nas barras — sem tubo "fantasma" nem estrutura sumindo.',
    ],
  };

  const TIPOS = [
    {
      id: 'tubular', icone: '⚙️', nome: 'Tubular (postes + barras)',
      resumo: 'Corrimão simples e versátil: tubo contínuo no alto, barras horizontais de proteção e postes verticais. É o padrão do app.',
      medidas: [
        ['Altura total', '110 cm (padrão do tipo; editável em "Altura").'],
        ['Espessura (corrimão, barras e poste)', '5 cm (padrão; campo "Espessura do corrimão", 1 a 30 cm). O poste tem a mesma espessura.'],
        ['Barras intermediárias', '2 (padrão; 0 a 8). Ficam em y = (altura − espessura/2) × k ÷ (barras + 1): ≈ 35,8 cm e ≈ 71,7 cm na altura padrão.'],
        ['Espaçamento entre postes', '1,00 m (máximo aproximado; o vão é dividido em partes iguais por trecho). Opção de desligar os postes automáticos: só há postes nos vértices.'],
        ['Perfil / material', 'Redondo ou quadrado; inox (padrão), alumínio (usa a cor do Preenchimento) etc.'],
      ],
      figs: [['m_tb_perfil', 'Medidas: altura 110 cm, barras a ≈ 35,8 cm e postes a cada 1,00 m (vista lateral).'], ['t_opcoes', 'Opções: 0, 2, 5 e 8 barras (a última com perfil quadrado).'], ['t_reta', 'Estrutura padrão: reta de 2 m.']],
      cenarios: [['t_escada', 'Escada padrão 1,3 × 3 m, 2 m de altura, 11 degraus: um corrimão em cada lado, acompanhando a inclinação.'], ['t_u1', 'Escada em "U" (180°) com patamar: um corrimão por lance, no meio.'], ['t_u2', 'O mesmo "U", visto pelo outro lado.'], ['t_perimetro', 'Perímetro fechado em volta de um Cubo 3D (mezanino/plataforma).'], ['t_L', 'Trajeto em "L" sobre o Cubo 3D.']],
      opcoes: ['Formato do trajeto: reto, L, U, perímetro ou desenho livre (polilinha).', 'Desnível (m): inclina o trajeto para formar corrimão de escada/rampa.', 'Espaçamento dos postes, perfil, espessura, nº de barras, material.', 'Postes automáticos liga/desliga; vértices ligados compartilham o mesmo poste.'],
      usos: ['Guarda-corpo de plataforma, mezanino, passarela, rampa e escada de serviço.', 'Corrimão rápido de escada: 1 clique no 3D ou no 2D e ajuste dos vértices.'],
      limites: ['Em escadas muito inclinadas as barras seguem o lance (paralelas ao degrau), não ficam na horizontal.', 'Não tem conexões roscadas nem balaústres: as barras se encontram nas quinas por esquadria (corte a 45° nos cantos de 90°).', 'Poste sempre vertical; ponta livre do corrimão desce até o piso e vira o poste da extremidade.'],
    },
    {
      id: 'amarelo', icone: '🟡', nome: 'Alumínio (conexões roscadas)',
      resumo: 'Corrimão de alumínio pintado (amarelo), montado com conexões roscadas: curva nas pontas, T nos postes intermediários e T curvo nas quinas. Barra do meio soldada direto nos postes.',
      medidas: [
        ['Altura do poste', '<b>80 cm</b> do piso até a base do tubo de cima (sempre; altura total do objeto 86 cm).'],
        ['Entrada no piso', '10 cm (padrão; ligável/desligável e configurável em "Entrada no piso (cm)", 0 a 50).'],
        ['Tubo de cima / poste', 'Ø 6 cm. Centro do tubo a 83 cm do piso.'],
        ['Tubo do meio', 'Ø 4,2 cm; base a 32,5 cm do piso.'],
        ['Vão vertical entre os tubos', '<b>43,3 cm</b>, medido na vertical do mundo (perpendicular ao piso), mesmo em escada/rampa.'],
        ['Colar da conexão', 'Ø 7 cm × 1,3 cm; corpo da conexão Ø 6,6 cm.'],
        ['T (poste intermediário)', 'Parte horizontal de 11,7 cm (braço de 5,85 cm para cada lado).'],
        ['Curva', 'Quadrado externo de 9,3 cm; raio de curvatura 3,5 cm (centro do tubo); braço de 6 cm.'],
        ['Chapa de solda', 'Entre postes de estruturas separadas e próximas: vão de até <b>18 cm</b>; chapa de 3,9 cm de largura × 0,7 cm de espessura.'],
        ['Espaçamento dos postes', '1,31 m (padrão do tipo).'],
        ['Projeção mínima', 'Trecho reto horizontal que sai de cada conexão antes de inclinar: 0 = automático (cresce com a inclinação); ou valor fixo em cm.'],
      ],
      figs: [['m_am_perfil', 'Medidas gerais: 80 cm, 32,5 cm, vão de 43,3 cm, 86 cm total e 10 cm dentro do piso.'], ['m_am_curva', 'Conexão curva: quadrado externo de 9,3 cm, colar Ø 7 cm, poste e tubo Ø 6 cm.'], ['m_am_T', 'Conexão T num poste intermediário: 11,7 cm.'], ['m_am_placa', 'Chapa de solda entre duas estruturas a 12 cm (limite: 18 cm).']],
      cenarios: [['a_reta', 'Estrutura padrão: reta de 2 m com curvas nas pontas.'], ['a_escada', 'Escada padrão: um corrimão em cada lado; tubos paralelos ao lance e a 43,3 cm na vertical.'], ['a_u1', 'Escada em "U": um corrimão por lance (postes a 5 cm da borda interna), cada um subindo no seu lance.'], ['a_u2', 'O mesmo "U", outro ângulo.'], ['a_perimetro', 'Perímetro fechado em volta de um Cubo 3D: T curvo nas quinas.'], ['a_L', 'Trajeto em "L".'], ['a_quinas', 'Desenho livre com quinas de ângulos diferentes.']],
      opcoes: ['Entrada no piso (liga/desliga) e profundidade em cm.', 'Chapa de solda (liga/desliga; padrão desligada).', 'Projeção mínima (cm, 0 = automática).', 'Espaçamento dos postes, espessura, perfil, material/cor (pinta com a cor do Preenchimento).', 'Formato (reto/L/U/perímetro/livre) e desnível; vértices ligados.'],
      usos: ['Escadas e rampas industriais, plataformas e mezaninos metálicos.', 'Conferência de compra/montagem: as medidas das conexões são as da peça real.'],
      limites: ['Os postes são sempre de 80 cm (não acompanham a "Altura" do objeto).', 'Em inclinações extremas o tubo precisa de mais projeção horizontal; o modo automático aumenta o trecho reto, e se mesmo assim a ponta sair da conexão o app usa o desenho de reserva.', 'O poste só "enxerga" a escada/Cubo se o colar (raio de 3,5 cm) tocar o lance: um poste fora da borda do degrau (mais de 3,5 cm) assenta no chão e o corrimão fica horizontal. Mantenha o poste sobre o lance (nos cenários, a 5 cm para dentro da borda).', 'A chapa de solda só liga postes separados por até 18 cm.'],
      extra: [['a_proj0', 'Projeção mínima AUTOMÁTICA (0): trecho reto no topo do lance.'], ['a_proj30', 'Projeção mínima de 30 cm: o trecho reto fica maior.'], ['a_limite', 'Escada mais íngreme (1,2 m de profundidade × 2 m): tubos continuam paralelos e a conexão fecha.']],
    },
    {
      id: 'inox', icone: '🔩', nome: 'Inox com balaústres e corrimão duplo',
      resumo: 'Guarda-corpo em inox/cromado: tubo contínuo em cima e embaixo, balaústres finos entre os postes principais, prato de acabamento no pé e corrimão secundário duplo com semicírculo nas pontas.',
      medidas: [
        ['Altura total', '110 cm (padrão do tipo).'],
        ['Tubos de cima e de baixo', 'Ø 6 cm. O de baixo fica a 12 cm acima do prato (centro a 16 cm do piso).'],
        ['Postes principais', 'Ø 6 cm, a cada 1,485 m, entrando 10 cm no piso (configurável).'],
        ['Balaústres', 'Ø 4,2 cm; 8 entre cada par de postes principais.'],
        ['Prato do pé do poste', 'Ø 17 cm × 1 cm, virado para baixo (liga/desliga).'],
        ['Corrimão secundário', '2 tubos Ø 5 cm separados por 30 cm; vão de 30 cm abaixo do tubo de cima; afastado 7 cm da estrutura.'],
        ['Pontas do secundário', 'Semicírculo de raio 15 cm; a ponta fica 30 cm além da extremidade do guarda-corpo.'],
        ['Hastes de fixação', 'Ø 0,5 cm, encurvadas, ligando cada poste principal ao corrimão duplo.'],
      ],
      figs: [['m_ix_perfil', 'Medidas: 110 cm, vãos de 30 cm do corrimão duplo, 12 cm até a barra de baixo, 10 cm dentro do piso.'], ['i_detalhe', 'Detalhe: prato no pé do poste, hastes e semicírculo da ponta.'], ['i_lado', 'Lado do corrimão secundário: Lado A (acima) e Lado B (abaixo).']],
      cenarios: [['i_reta', 'Estrutura padrão: reta de 2 m.'], ['i_escada', 'Escada padrão: os dois corrimões duplos acompanham o lance e se endireitam no piso da ponta antes do semicírculo.'], ['i_u1', 'Escada em "U" com patamar: um conjunto por lance.'], ['i_u2', 'O mesmo "U", outro ângulo.'], ['i_perimetro', 'Perímetro fechado em volta do Cubo 3D (corrimão secundário também fecha).'], ['i_L', 'Trajeto em "L".']],
      opcoes: ['Prato no pé do poste (liga/desliga).', 'Lado do corrimão secundário (A/B).', 'Entrada no piso (liga/desliga) e profundidade.', 'Barras intermediárias extras entre o tubo de baixo e o de cima; espaçamento dos postes; perfil redondo/quadrado.', 'Formato do trajeto e desnível; vértices ligados.'],
      usos: ['Escadas de edifícios (acessibilidade: corrimão duplo em duas alturas).', 'Rampas e passarelas internas, áreas de acesso público.'],
      limites: ['O corrimão duplo só existe em trajetos com 2 ou mais pontos e se projeta ≈ 12,5 cm do eixo do poste para o lado escolhido (A/B): confira o espaço desse lado.', 'Em lances colados, escolha lados opostos (A/B) para o corrimão duplo não invadir o lance vizinho.', 'O prato de 17 cm precisa de piso plano sob o poste (em degrau, ele assenta no degrau mais alto sob o poste).', 'Os balaústres são 8 por vão e não se ajustam a vãos muito curtos (ficam juntos).'],
    },
    /* [271ª] corrimão fixado na parede */
    {
      id: 'parede', icone: '🧱', nome: 'Corrimão fixado na parede',
      resumo: 'Corrimão sem postes, preso na parede por suportes: chapa quadrada aparafusada e braço de barra chata dobrado que segura o tubo por baixo. Nas pontas o tubo faz uma curva de 90° e desce; nas quinas entre lances ele faz a curva junto da quina da parede.',
      medidas: [
        ['Tubo', 'Ø 4,5 cm (espessura do objeto), aço pintado (azul das fotos; usa a cor do Preenchimento).'],
        ['Altura', '92 cm do piso/degrau ao topo do tubo (NBR 9050).'],
        ['Afastamento da parede', '4 cm livres entre a parede e o tubo (configurável).'],
        ['Suportes', 'Chapa 8 × 8 × 0,6 cm com 4 parafusos; braço de barra chata 3 × 0,6 cm; um a cada 1,20 m (Espaçamento) e um perto de cada ponta.'],
        ['Pontas', 'Curvadas para baixo (10 cm, configurável), voltando para a parede ou retas com tampão.'],
      ],
      figs: [], cenarios: [],
      opcoes: ['Parede do lado A ou B.', 'Afastamento da parede (cm).', 'Pontas: para baixo, para a parede ou retas; descida das pontas (cm).', 'Espaçamento dos suportes, espessura, formato do trajeto (reto, L, U, livre) e desnível.'],
      usos: ['Escadas e corredores com parede de um lado (corrimão de apoio, NBR 9050).'],
      limites: ['A parede não é criada pelo corrimão: posicione o trajeto rente a uma parede (o lado A/B indica onde ficam os suportes).'],
    },
  ];

  function _secao(t) {
    return `<h4 id="rl-${t.id}" style="margin:18px 0 6px">${t.icone} ${_esc(t.nome)}</h4>
      <p style="margin:2px 0 6px; color:var(--text-dim)">${t.resumo}</p>
      <b>Medidas usadas</b>${_tab(t.medidas)}
      <b>Renderizações próximas e com medidas</b>${_figs(t.figs)}
      <b>Cenários (objetos padrão do app)</b>${_figs(t.cenarios)}
      ${t.extra ? '<b>Casos específicos e limites</b>' + _figs(t.extra) : ''}
      <b>Opções disponíveis</b>${_ul(t.opcoes)}
      <b>Casos de uso</b>${_ul(t.usos)}
      <b>Limitações</b>${_ul(t.limites)}`;
  }

  function html() {
    const chips = TIPOS.map((t) => `<a href="#rl-${t.id}" data-rl-go="rl-${t.id}" style="display:inline-block; padding:3px 9px; margin:2px; border-radius:12px; background:rgba(255,255,255,0.07); font-size:12px; text-decoration:none; color:inherit">${t.icone} ${_esc(t.nome.split(' (')[0])}</a>`).join('') +
      ['geral|📌 Como criar e editar', 'solucoes|🛠️ Soluções aplicadas', 'cenario|🏢 Cenário de teste'].map((x) => { const [i, n] = x.split('|'); return `<a href="#rl-${i}" data-rl-go="rl-${i}" style="display:inline-block; padding:3px 9px; margin:2px; border-radius:12px; background:rgba(255,255,255,0.07); font-size:12px; text-decoration:none; color:inherit">${n}</a>`; }).join('');
    return `<div class="modal-sheet" style="max-width:880px; max-height:88vh; overflow:auto">
      <div class="handle"></div>
      <div style="position:sticky; top:-16px; z-index:2; background:var(--bg-elev); margin:-16px -16px 0; padding:16px 16px 8px; display:flex; align-items:center; justify-content:space-between; gap:8px">
        <h3 style="margin:0">🪜 Corrimão — documentação dos 3 tipos</h3>
        <button type="button" class="icon-btn sm" id="rl-close-top" title="Fechar" style="flex:none">✕</button>
      </div>
      <div style="line-height:1.5; font-size:13px">
        <p style="color:var(--text-dim); margin:6px 0">Medidas, soluções aplicadas, opções, casos de uso e limitações dos tipos <b>Tubular</b>, <b>Alumínio (conexões roscadas)</b> e <b>Inox com balaústres e corrimão duplo</b>. Todas as imagens são renderizadas ao vivo pelo app, num cenário à parte com os objetos padrão (cotas em vermelho projetadas das medidas 3D).</p>
        <div style="margin:6px 0 2px">${chips}</div>
        <h4 id="rl-cenario" style="margin:16px 0 6px">🏢 Cenário de teste</h4>
        ${_ul(['Escada padrão: <b>1,3 m de largura × 3 m de profundidade, 2 m de altura, 11 degraus</b>.', 'Escada em "U" (como em prédios comerciais): lance 1 sobe até um <b>Cubo 3D esticado</b> (patamar, 2 m); lance 2, girado em 180° e colado ao primeiro, continua a subida de 2 m até 4 m.', 'Um corrimão em cada lance, no meio (lado interno do "U"), com os postes a ≤ 5 cm da borda do degrau.', 'Plataforma: <b>Cubo 3D</b> de 3 × 2 m × 1 m, perímetro/L no topo.'])}
        <h4 id="rl-geral" style="margin:16px 0 6px">📌 Como criar e editar</h4>${_ul(GERAL.criar)}
        <h4 id="rl-solucoes" style="margin:16px 0 6px">🛠️ Soluções aplicadas</h4>${_ul(GERAL.solucoes)}
        ${TIPOS.map(_secao).join('')}
      </div>
      <div style="display:flex; gap:10px; margin-top:14px"><button type="button" class="btn" id="rl-close" style="flex:1">Fechar</button></div>
    </div>`;
  }

  // ==========================================================================
  // [221ª] RENDER AO VIVO DAS FIGURAS — cenas mínimas montadas na hora
  // ==========================================================================
  /* Peças da cena (coordenadas do mundo: x = largura do mapa, z = "y" do mapa 2D, y = altura). */
  const _P = {
    escada(m, x, z, o) {
      const q = Object.assign({ larg: 1.3, prof: 3, alt: 2, ang: 0, elev: 0 }, o || {});
      return raiz.Mapping.addObject(m, x, z, 'escada', { largura: q.larg, profundidade: q.prof, altura: q.alt, alturaEscada: q.alt, escadaDegraus: 11, angulo: q.ang, elevacao: q.elev, cor: '#a7adb5', _naoEmpilhar: true });
    },
    cubo(m, x, z, l, d, h, elev) {
      return raiz.Mapping.addObject(m, x, z, null, { forma: 'retangulo', largura: l, profundidade: d, altura: h, elevacao: elev || 0, cor: '#9aa0a8', _naoEmpilhar: true });
    },
    /** guarda-corpo desenhado (polilinha): cada ponto assenta na superfície real sob ele (degrau, Cubo 3D, chão) — como no app */
    livre(m, modelo, pts, gcExtra, objExtra) {
      const CR = raiz.CustomRailing, md = CR.aplicarModelo(modelo);
      const W = pts.map((p) => ({ x: p[0], z: p[1], y: p[2] != null ? p[2] : raiz.Mapping.alturaDoPiso(m, p[0], p[1], { ignorarTipos: ['guarda-corpo'] }) }));
      const xs = W.map((p) => p.x), zs = W.map((p) => p.z), ys = W.map((p) => p.y);
      const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2, el = Math.min(...ys);
      const l = Math.max(0.3, Math.max(...xs) - Math.min(...xs)), d = Math.max(0.3, Math.max(...zs) - Math.min(...zs));
      return raiz.Mapping.addObject(m, cx, cz, 'guarda-corpo', Object.assign({ forma: 'retangulo', largura: l, profundidade: d, altura: md.altura, elevacao: el, cor: md.cor, _naoEmpilhar: true,
        guardaCorpo: Object.assign({}, CR.PADRAO, md.gc, { postesAuto: true, formato: 'livre', desnivel: 0, semPostes: [], pontos: W.map((p) => [p.x - cx, p.z - cz, p.y - el]), ref: { l, d } }, gcExtra || {}) }, objExtra || {}));
    },
    /** guarda-corpo com formato pronto (reto / L / perímetro) */
    forma(m, modelo, x, z, formato, l, d, elev, gcExtra) {
      const CR = raiz.CustomRailing, md = CR.aplicarModelo(modelo);
      return raiz.Mapping.addObject(m, x, z, 'guarda-corpo', { forma: 'retangulo', largura: l, profundidade: d, altura: md.altura, elevacao: elev || 0, cor: md.cor, _naoEmpilhar: true,
        guardaCorpo: Object.assign({}, CR.PADRAO, md.gc, { postesAuto: true, formato }, gcExtra || {}) });
    },
  };
  /* Cenários comuns aos 3 tipos (mesmas medidas do texto "Cenário de teste") */
  const _cenEscada = (mod, o) => (m) => {
    const prof = (o && o.prof) || 3, alt = (o && o.alt) || 2, gx = (o && o.gc) || {};
    _P.escada(m, 0, 0, { prof, alt });
    const z0 = -prof / 2 + 0.05, z1 = prof / 2 - 0.05;
    _P.livre(m, mod, [[-0.6, z0], [-0.6, z1]], Object.assign({ lado: -1 }, gx));
    if (!(o && o.um)) _P.livre(m, mod, [[0.6, z0], [0.6, z1]], Object.assign({ lado: 1 }, gx));
  };
  const _cenU = (mod) => (m) => {
    _P.escada(m, 0, 0, {});                                   // lance 1: sobe de z = −1,5 a 1,5 (0 → 2 m)
    _P.cubo(m, 0.65, 2.15, 2.6, 1.3, 2);                       // patamar (Cubo 3D esticado)
    _P.cubo(m, 1.3, 0, 1.3, 3, 2);                             // base do lance 2
    _P.escada(m, 1.3, 0, { ang: Math.PI, elev: 2 });           // lance 2: girado 180°, de 2 a 4 m
    _P.livre(m, mod, [[0.6, -1.45], [0.6, 1.45]], { lado: -1 });
    _P.livre(m, mod, [[0.7, 1.45], [0.7, -1.45]], { lado: -1 });
  };
  const _cenPlat = (mod, formato) => (m) => { _P.cubo(m, 0, 0, 3, 2, 1); _P.forma(m, mod, 0, 0, formato, 2.9, 1.9, 1); };
  const _cenReta = (mod, gx) => (m) => { _P.forma(m, mod, 0, 0, 'reto', 2, 0.3, 0, gx); };
  const LADO = [0.12, 0.1, 1], TRES_Q = [0.85, 0.55, 1], TRES_Q2 = [-0.9, 0.7, -0.8];
  const C = (de, ate, txt, lado) => ({ de, ate, txt, lado: lado || 1 });   // cota: dois pontos 3D + texto (lado: deslocamento do rótulo)
  const CENAS = {
    /* Tubular */
    m_tb_perfil: { montar: _cenReta('tubular'), dir: LADO, cotas: [C([-1.12, 0, 0], [-1.12, 1.1, 0], '110 cm', -1), C([1.12, 0, 0], [1.12, 0.358, 0], '≈ 35,8 cm'), C([1.12, 0, 0], [1.12, 0.717, 0], '≈ 71,7 cm'), C([-1, 1.22, 0], [0, 1.22, 0], '1,00 m (postes)')] },
    t_opcoes: { montar: (m) => [0, 2, 5, 8].forEach((b, i) => _P.forma(m, 'tubular', i * 0.45, i * 0.9, 'reto', 1.6, 0.3, 0, { barras: b, perfil: i === 3 ? 'quadrado' : 'redondo' })), dir: [0.75, 0.42, 1] },
    t_reta: { montar: _cenReta('tubular'), dir: TRES_Q },
    t_escada: { montar: _cenEscada('tubular'), dir: TRES_Q },
    t_u1: { montar: _cenU('tubular'), dir: TRES_Q }, t_u2: { montar: _cenU('tubular'), dir: TRES_Q2 },
    t_perimetro: { montar: _cenPlat('tubular', 'perimetro'), dir: TRES_Q }, t_L: { montar: _cenPlat('tubular', 'L'), dir: TRES_Q },
    /* Alumínio */
    m_am_perfil: { montar: (m) => _P.forma(m, 'amarelo', 0, 0, 'reto', 1.31, 0.3, 0), dir: LADO, foco: [[-0.75, -0.12, 0], [0.75, 0.9, 0]],
      cotas: [C([-0.72, 0, 0], [-0.72, 0.8, 0], '80 cm', -1), C([-0.80, 0, 0], [-0.80, 0.325, 0], '32,5 cm', -1), C([0.1, 0.367, 0], [0.1, 0.8, 0], '43,3 cm (vão vertical)'), C([0.73, 0, 0], [0.73, 0.86, 0], '86 cm total'), C([-0.62, -0.1, 0], [-0.62, 0, 0], '10 cm no piso')] },
    m_am_curva: { montar: (m) => _P.forma(m, 'amarelo', 0, 0, 'reto', 1.31, 0.3, 0), dir: [0, 0.02, 1], foco: [[-0.72, 0.52, 0], [-0.42, 0.92, 0]],
      cotas: [C([-0.685, 0.9, 0], [-0.592, 0.9, 0], '9,3 cm (curva)'), C([-0.5, 0.8, 0], [-0.5, 0.86, 0], 'Ø 6 cm (tubo)', -1), C([-0.69, 0.74, 0.04], [-0.62, 0.74, 0.04], 'Ø 7 cm (colar)', -1), C([-0.685, 0.58, 0.04], [-0.625, 0.58, 0.04], 'Ø 6 cm (poste)', -1)] },
    m_am_T: { montar: (m) => _P.forma(m, 'amarelo', 0, 0, 'reto', 2.62, 0.3, 0), dir: [0, 0.05, 1], foco: [[-0.2, 0.6, 0], [0.2, 0.95, 0]], cotas: [C([-0.0585, 0.9, 0], [0.0585, 0.9, 0], '11,7 cm')] },
    m_am_placa: { montar: (m) => { _P.forma(m, 'amarelo', -0.715, 0, 'reto', 1.31, 0.3, 0, { chapaSolda: true }); _P.forma(m, 'amarelo', 0.715, 0, 'reto', 1.31, 0.3, 0, { chapaSolda: true }); }, dir: [0, 0.05, 1], foco: [[-0.25, 0.25, 0], [0.25, 0.92, 0]], cotas: [C([-0.06, 0.6, 0.04], [0.06, 0.6, 0.04], '12 cm entre eixos (máx. 18)')] },
    a_reta: { montar: _cenReta('amarelo'), dir: TRES_Q }, a_escada: { montar: _cenEscada('amarelo'), dir: TRES_Q },
    a_u1: { montar: _cenU('amarelo'), dir: TRES_Q }, a_u2: { montar: _cenU('amarelo'), dir: TRES_Q2 },
    a_perimetro: { montar: _cenPlat('amarelo', 'perimetro'), dir: TRES_Q }, a_L: { montar: _cenPlat('amarelo', 'L'), dir: TRES_Q },
    a_quinas: { montar: (m) => _P.livre(m, 'amarelo', [[-1.5, 0], [-0.3, 0.3], [0.6, -0.4], [1.4, 0.8]]), dir: [0.6, 0.6, 1] },
    a_proj0: { montar: _cenEscada('amarelo', { um: true }), dir: [1, 0.25, 0.25], foco: [[0.4, 1.4, 0.7], [0.8, 3.0, 1.6]] },
    a_proj30: { montar: _cenEscada('amarelo', { um: true, gc: { projecaoMinCm: 30 } }), dir: [1, 0.25, 0.25], foco: [[0.4, 1.4, 0.7], [0.8, 3.0, 1.9]] },
    a_limite: { montar: _cenEscada('amarelo', { um: true, prof: 1.2 }), dir: [1, 0.3, 0.15] },
    /* Inox */
    m_ix_perfil: { montar: (m) => _P.forma(m, 'inox', 0, 0, 'reto', 1.485, 0.3, 0), dir: [0.12, 0.06, 1], foco: [[-1.1, -0.12, 0], [1.1, 1.15, 0]],
      cotas: [C([-0.95, 0, 0], [-0.95, 1.1, 0], '110 cm', -1), C([0.25, 0.77, 0.15], [0.25, 1.07, 0.15], '30 cm'), C([0.25, 0.47, 0.15], [0.25, 0.77, 0.15], '30 cm'), C([-0.62, 0.01, 0], [-0.62, 0.13, 0], '12 cm', 1), C([0.84, -0.1, 0], [0.84, 0, 0], '10 cm no piso')] },
    i_detalhe: { montar: (m) => _P.forma(m, 'inox', 0, 0, 'reto', 1.485, 0.3, 0), dir: [0.85, 0.35, 0.9], foco: [[0.55, 0, -0.3], [1.1, 1.12, 0.1]] },
    i_lado: { montar: (m) => { _P.forma(m, 'inox', 0, 0, 'reto', 2, 0.3, 0, { lado: 1 }); _P.forma(m, 'inox', 0.6, 1.6, 'reto', 2, 0.3, 0, { lado: -1 }); }, dir: [0.55, 0.75, 1] },
    i_reta: { montar: _cenReta('inox'), dir: TRES_Q }, i_escada: { montar: _cenEscada('inox'), dir: TRES_Q },
    i_u1: { montar: _cenU('inox'), dir: TRES_Q }, i_u2: { montar: _cenU('inox'), dir: TRES_Q2 },
    i_perimetro: { montar: _cenPlat('inox', 'perimetro'), dir: TRES_Q }, i_L: { montar: _cenPlat('inox', 'L'), dir: TRES_Q },
  };

  const W_IMG = 800, H_IMG = 500, _cache = new Map();   // só na memória da sessão
  let _estudio = null, _estudioP = null;
  function _garantirEstudio() {
    if (_estudio) return Promise.resolve(_estudio);
    if (!_estudioP) {
      const OD = raiz.ObjDocs; if (!OD || !OD._criarEstudio) return Promise.reject(new Error('3D indisponível'));
      _estudioP = OD._criarEstudio(W_IMG, H_IMG).then((e) => { _estudio = e; return e; }).finally(() => { _estudioP = null; });
    }
    return _estudioP;
  }
  function _liberarEstudio() { if (_estudio) { try { _estudio.dispose(); } catch (e) { /* ignora */ } _estudio = null; } }

  /** Desenha uma cota (linha com setas + rótulo branco de borda vermelha) entre dois pontos já projetados (px). */
  function _desenharCota(ctx, a, b, txt, lado) {
    const dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L, s = 6;
    ctx.save(); ctx.strokeStyle = '#d0121b'; ctx.fillStyle = '#d0121b'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    [[a, 1], [b, -1]].forEach(([p, sg]) => {   // seta + traço de limite em cada ponta
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x + (ux * s - uy * s * 0.5) * sg, p.y + (uy * s + ux * s * 0.5) * sg); ctx.lineTo(p.x + (ux * s + uy * s * 0.5) * sg, p.y + (uy * s - ux * s * 0.5) * sg); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(p.x - uy * 6, p.y + ux * 6); ctx.lineTo(p.x + uy * 6, p.y - ux * 6); ctx.stroke();
    });
    ctx.font = '600 13px system-ui, sans-serif'; const tw = ctx.measureText(txt).width + 10, th = 19;
    const vertical = Math.abs(uy) > Math.abs(ux), mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
    let bx = vertical ? (lado < 0 ? mx - tw - 8 : mx + 8) : mx - tw / 2, by = vertical ? my - th / 2 : (lado < 0 ? my + 8 : my - th - 8);
    bx = Math.max(2, Math.min(ctx.canvas.width - tw - 2, bx)); by = Math.max(2, Math.min(ctx.canvas.height - th - 2, by));
    ctx.fillStyle = 'rgba(255,255,255,0.93)'; ctx.fillRect(bx, by, tw, th); ctx.strokeStyle = '#d0121b'; ctx.lineWidth = 1; ctx.strokeRect(bx + 0.5, by + 0.5, tw - 1, th - 1);
    ctx.fillStyle = '#b00d15'; ctx.textBaseline = 'middle'; ctx.fillText(txt, bx + 5, by + th / 2 + 0.5);
    ctx.restore();
  }

  /** Monta a cena `arq` no estúdio, enquadra, renderiza e devolve um data URL JPEG (com as cotas desenhadas por cima). */
  function renderizarFigura(est, arq) {
    const def = CENAS[arq]; if (!def) return null;
    const E = est.engine, T = E.THREE;
    const m = { id: 'railing-docs-estudio', nome: 'Corrimão (documentação)', bounds: { minX: -5, minY: -5, maxX: 5, maxY: 5 }, objects: [], walls: [], portas: [], janelas: [], alturaPiso: 3, layers: [] };
    def.montar(m);
    E.setScene(m);
    E.scene.updateMatrixWorld(true);
    const box = new T.Box3(), tmp = new T.Box3();
    if (def.foco) { box.setFromPoints(def.foco.map((p) => new T.Vector3(p[0], p[1], p[2]))); }
    else {
      E.scene.traverse((n) => { const pk = n.userData && n.userData.pick; if (!n.isMesh || !pk || pk.type !== 'object') return; tmp.setFromObject(n); if (!tmp.isEmpty()) box.union(tmp); });
      if (box.isEmpty()) box.set(new T.Vector3(-1, 0, -1), new T.Vector3(1, 1.2, 1));
    }
    (def.cotas || []).forEach((c) => { box.expandByPoint(new T.Vector3(...c.de)); box.expandByPoint(new T.Vector3(...c.ate)); });
    const centro = box.getCenter(new T.Vector3()), raio = Math.max(0.08, box.getSize(new T.Vector3()).length() / 2);
    const cam = E.camera3, fov = 30; cam.fov = fov; cam.aspect = W_IMG / H_IMG; cam.near = Math.max(0.005, raio * 0.02); cam.far = Math.max(100, raio * 80); cam.updateProjectionMatrix();
    const dir = new T.Vector3(def.dir[0], def.dir[1], def.dir[2]).normalize();
    cam.position.copy(centro).addScaledVector(dir, raio / Math.sin((fov * Math.PI / 180) / 2) * (def.foco ? 0.92 : 1.0));
    if (cam.position.y < 0.05) cam.position.y = 0.05;
    cam.lookAt(centro); cam.updateMatrixWorld(true);
    if (E.scene.fog) { E.scene.fog.near = 1e6; E.scene.fog.far = 1e7; }
    E._presentFrame();
    const out = document.createElement('canvas'); out.width = W_IMG; out.height = H_IMG;
    const ctx = out.getContext('2d'); ctx.fillStyle = '#dfe6ee'; ctx.fillRect(0, 0, W_IMG, H_IMG);
    ctx.drawImage(est.canvas, 0, 0, W_IMG, H_IMG);   // mesmo tick do render: o buffer WebGL ainda está válido
    const px = (p) => { const v = new T.Vector3(p[0], p[1], p[2]).project(cam); return { x: (v.x + 1) / 2 * W_IMG, y: (1 - v.y) / 2 * H_IMG }; };
    (def.cotas || []).forEach((c) => _desenharCota(ctx, px(c.de), px(c.ate), c.txt, c.lado));
    try { return out.toDataURL('image/jpeg', 0.88); } catch (e) { return null; }
  }

  /** Fila de render: só as figuras que entram na tela (IntersectionObserver), uma por vez; `vivo()` = janela ainda aberta. */
  function _renderizarFila(modal, vivo) {
    const fila = [], feitos = new Set(); let rodando = false;
    const pintar = (el, url) => { el.innerHTML = url ? `<img alt="${el.dataset.alt || ''}" src="${url}" style="width:100%; height:100%; object-fit:cover; display:block">` : 'sem imagem 3D'; el.dataset.ok = url ? '1' : '0'; };
    const proximo = () => {
      if (!vivo()) { _liberarEstudio(); return; }
      const el = fila.shift(); if (!el) { rodando = false; return; }
      rodando = true;
      _garantirEstudio().then((est) => {
        if (!vivo()) { _liberarEstudio(); return; }
        let url = null; try { url = renderizarFigura(est, el.dataset.arq); } catch (e) { url = null; }
        if (url) _cache.set(el.dataset.arq, url);
        pintar(el, url); setTimeout(proximo, 16);
      }).catch(() => { pintar(el, null); el.textContent = '3D indisponível'; setTimeout(proximo, 16); });
    };
    const pedir = (el) => {
      if (feitos.has(el)) return; feitos.add(el);
      const c = _cache.get(el.dataset.arq); if (c) { pintar(el, c); return; }
      fila.push(el); if (!rodando) proximo();
    };
    const alvos = Array.from(modal.querySelectorAll('.rl-render'));
    if (typeof IntersectionObserver === 'function') {
      const io = new IntersectionObserver((ents) => ents.forEach((en) => { if (en.isIntersecting) { io.unobserve(en.target); pedir(en.target); } }), { root: modal.querySelector('.modal-sheet'), rootMargin: '300px 0px' });
      alvos.forEach((a) => io.observe(a));
      return { todas: () => alvos.forEach(pedir), parar: () => io.disconnect() };
    }
    alvos.forEach(pedir);
    return { todas: () => alvos.forEach(pedir), parar() {} };
  }

  function abrir() {
    document.getElementById('rl-modal')?.remove();
    const modal = document.createElement('div');
    modal.id = 'rl-modal'; modal.className = 'modal-backdrop'; modal.style.zIndex = '10002';
    modal.innerHTML = html();
    document.body.appendChild(modal);
    let vivo = true;
    const fila = _renderizarFila(modal, () => vivo);   /* [221ª] figuras renderizadas ao vivo */
    modal._rlFila = fila;
    const fechar = () => { vivo = false; fila.parar(); modal.remove(); setTimeout(() => { if (!document.getElementById('rl-modal')) _liberarEstudio(); }, 50); };
    modal.querySelector('#rl-close-top').onclick = fechar;
    modal.querySelector('#rl-close').onclick = fechar;
    modal.addEventListener('pointerdown', (e) => { if (e.target === modal) fechar(); });
    modal.querySelectorAll('[data-rl-go]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); modal.querySelector('#' + a.dataset.rlGo)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
    return modal;
  }

  const IMAGENS = [].concat(...TIPOS.map((t) => [].concat(t.figs, t.cenarios, t.extra || []).map((x) => x[0])));
  const API = { TIPOS, GERAL, IMAGENS, CENAS, abrir, html, renderizarFigura, _garantirEstudio, _liberarEstudio, _cache };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else raiz.RailingDocs = API;
})(typeof window !== 'undefined' ? window : globalThis);
