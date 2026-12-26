/* ============================================================================================================================================
 * js/doc-app-dicas.js — [348ª rodada] DOCUMENTAÇÃO DO APP: DESTAQUE DO ÍNDICE AO ROLAR, ÍNDICE DE LARGURA FIXA E "⭐ DICAS PERSONALIZADAS"
 * (window.DocDicas348)
 *
 * Pedidos (literais, resumidos na ordem): "ao ir rolando a janela, os dropdowns de título na parte esquerda da janela devem ter algum destaque
 * visual. Não abrir os botões de dropdown, apenas destacá-los. Se a rolagem estiver na posição equivalente de um subtítulo (da lateral
 * esquerda), ele deve ganhar um destaque. A parte esquerda da janela deve ficar ajustada de modo que, ao clicar em um dropdown e a barra de
 * rolagem vertical surgir, não altere a largura dos títulos" · "Na documentação, além das 'Dicas de uso', deve ter as 'Dicas
 * personalizadas'. [...] possibilidade de escrever descrições manuais e usar apontamentos (cópias) de outras partes da documentação. [...]
 * São como flash cards reposicionáveis. [...] Não serão links [...] (deve haver um link também, mas será apenas um botão, um atalho para a
 * parte da documentação em que se encontra a explicação daquele item), mas sim uma cópia reunida naquele apanhado. [...] tudo que estiver nas
 * 'Dicas personalizadas' deve estar já na documentação [...] se [...] não tenha na documentação, implemente na documentação."
 *
 * O que faz:
 *   • ÍNDICE: ao rolar o conteúdo, o título (dropdown) da área em que a rolagem está ganha uma faixa azul à esquerda — sem abrir — e, se o
 *     dropdown estiver aberto, o subtítulo do grupo atual também. O índice reserva o espaço da barra de rolagem (scrollbar-gutter: stable):
 *     abrir um dropdown não muda a largura dos títulos.
 *   • ⭐ DICAS PERSONALIZADAS: nova área no índice (logo depois do "Começo rápido") e no conteúdo. Cada dica é um CARTÃO com título, a sua
 *     descrição e a CÓPIA dos itens da documentação apontados (o mesmo bloco que aparece na área de origem) + "↗ Ver na documentação" (atalho
 *     que rola até o item e o realça). Cartões reposicionáveis (⠿ arrastar — os outros deslizam), ✏️ editar (título, descrição, apontar/
 *     tirar itens buscando por nome), 🗑 apagar, ➕ Nova dica, "Dicas de fábrica". Em qualquer item da documentação, "⭐ Nas dicas" acrescenta
 *     o item a uma dica (ou cria uma). Guardado em dicasPessoais348.
 *   • Os recursos das dicas de fábrica que não tinham explicação própria na documentação ganharam itens (grupo "⭐ Recursos úteis") nas
 *     áreas certas — as dicas apontam para eles.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.DocDicas348) return;
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const G = '⭐ Recursos úteis';
  /* ── itens novos da documentação (os recursos das dicas de fábrica) ── */
  const ITENS = [
    ['gancho', 'ver3d', '🪝 Gancho (Ctrl + duplo clique)', 'No Ver em 3D, com a ferramenta 🎯 Mirar ativa (rodapé), segure Ctrl e dê dois cliques num ponto: um gancho puxa o personagem até lá, mesmo a grandes distâncias (o raio acerta paredes, lajes, telhados e o chão). No Mapa 2D funciona em qualquer ferramenta e nos dois modos: Ctrl + duplo clique na planta leva o personagem até o ponto.', '🪝'],
    ['mover-junto', 'mapa2d', '🧲 Mover tudo junto (abas e pastas)', 'Na janela 🗂️ Camadas, nas abas e pastas, o botão "Mover tudo junto" move de uma vez todas as peças daquela aba/pasta (paredes, portas, janelas, objetos), como um bloco. Durante o movimento e logo depois, o empilhamento automático fica parado para os andares não subirem.', '🧲'],
    ['exportar-modelagem', 'ver3d', '📦 Exportar o cenário para programas de modelagem 3D', 'Ver em 3D › ➕ › Ferramentas › "📦 Exportar o mapa em 3D" (ou o 📦 no cabeçalho do Mapa 2D): o mapa inteiro (todas as camadas, sem limite de distância), uma ou várias camadas/pastas, os selecionados ou só o que está à mostra, em glb, OBJ, STL, PLY ou DXF — abre no Blender, SketchUp, AutoCAD, MeshLab e outros.', '📦'],
    ['janelas-2d', 'mapa2d', '🪟 Janelas do Mapa 2D (Camadas, Ferramentas, Histórico, Cores)', 'Os quatro botões das janelas ficam juntos à direita no cabeçalho da grade: 🗂️ Camadas (organizar abas, pastas e camadas), 🧰 Ferramentas (parede, porta, janela, piso, seleção…), 🕘 Histórico (desfazer/refazer qualquer passo) e 🎨 Cores (contorno e preenchimento do que estiver selecionado). Botão aceso = janela aberta. Nas Configurações 2D escolhe-se quais voltam ao entrar no Modo Desenho.', '🪟'],
    ['console', 'mapa2d', '⌨️ Console do app', 'Para rodar comandos no app (funções globais, scripts com a API app): o botão de Console de scripts no cabeçalho da grade do Mapa 2D (e no Ver em 3D, aba Ferramentas), ou a tela ⌨️ Console (numa divisão do Workspace › ⌨️ Console). Enter executa, ↑/↓ histórico, Tab completa nomes.', '⌨️'],
    ['snap-grade', 'mapa2d', '🧲 Snap da grade', 'No cabeçalho da grade do Mapa 2D: o ímã 🧲 liga o encaixe na grade e o campo ao lado define o passo (em cm). Com ele ligado, desenhar, mover e as setas do teclado andam de passo em passo — e "corrigem" posições fora da grade para o múltiplo mais próximo.', '🧲'],
    ['trocar-mapa', 'app', '🗺️ Trocar de mapa', 'A janela de mapas abre pelo botão 🗺️ Mapa do rodapé do app, ou em Mapa › Planta baixa pelo botão com o nome do mapa no cabeçalho da grade. No Ver em 3D, o mapa aberto aparece destacado ao lado do título "Visualização 3D" (o selo com o nome do mapa).', '🗺️'],
    ['foto', 'app', '📷 Tirar uma foto e pôr no mapa', 'Botão 📷 Foto no rodapé do app: tire (ou escolha) a foto, depois toque no lugar da planta onde ela foi tirada e na direção para onde a câmera apontava. A foto fica ligada àquele ponto do mapa (aparece no 2D e no 3D).', '📷'],
    ['tela-abertura', 'app', '🚪 Tela de Abertura (modo de operação)', 'A tela que pergunta o modo de operação (Conferência de patrimônios ou Mapeamento de ambientes) pode ser aberta de novo a qualquer momento em ❓ Ajuda › "Tela de Abertura".', '🚪'],
    ['buscar', 'app', '🔍 Onde estão os botões de busca', '🔎 Buscar no rodapé do app (itens e patrimônios) · 🔍 no cabeçalho da grade do Mapa 2D (patrimônio, objeto ou coordenada x,y) · 🔍 Buscar no cabeçalho do Ver em 3D · campo de busca na aba Objetos do ➕ (3D) e na janela de Ferramentas/Acessar modelos · busca da Documentação (no topo desta janela) · aba Dispositivos da extensão (IP, MAC, nome).', '🔍'],
    ['mais-conteudo', 'app', '▒ Esbranquiçado nas bordas = tem mais', 'Quando uma janela ou um grupo de opções não cabe na tela, a borda daquele lado fica com um esbranquiçado transparente: é o aviso de que há mais naquele sentido — role (ou arraste) para ver.', '▒'],
    ['rodape-xy', 'rodape2d', '📏 Rodapé da grade: X, Y e deltas', 'No rodapé da grade do Mapa 2D: X e Y são a posição do cursor na planta (na unidade escolhida); ao desenhar ou mover, os deltas (Δx, Δy e a distância) mostram quanto se andou desde o ponto de partida. O zoom em % e a rotação da grade ficam à direita.', '📏'],
    ['ferramentas-3d', 'ver3d', '➕ Ferramentas do Ver em 3D', 'O botão lateral direito do Ver em 3D (➕) abre o painel; a aba vertical "Ferramentas" (a primeira) reúne os botões: Scripts, Ambiente, Etiquetas, CFTV, Rede, Infra, Som, Mascote, Exportar o mapa em 3D, 👁️ Mostrar, Modo simples, Console… Segurar um botão por 3 s o solta como cartão para levá-lo ao cabeçalho (ou trazê-lo de volta).', '➕'],
    ['modos', 'inicio', '🧭 Modos do 2D e do 3D', 'Mapa 2D: 🧭 Modo Navegação (o personagem anda; os cliques não editam) e ✏️ Modo Desenho (paredes, portas, seleção…). Ver em 3D: Modo Navegação e Modo Edição. Se clicar e nada acontecer, é porque o Modo Navegação está ativo: troque para o Desenho (2D) ou Edição (3D) para editar. O 2D e o 3D têm controles independentes — cada um lembra o seu modo.', '🧭'],
    /* [352ª] "deve ter o caminho para se acessar a galeria: Mapa > janela Ferramentas > Objetos > Acessar modelos > Galeria." */
    /* [354ª] "Sobre selecionar objetos, quando, na mesma camada, o cursor do mouse for posicionado sobre dois ou mais objetos [...] Após isso, atualize a documentação do app sobre isso." */
    ['sobrepostos', 'ferramentas2d', '🔀 Objetos um em cima do outro (escolher o de baixo)', 'Mapa 2D, ferramenta Selecionar: com 2 ou mais elementos sob o cursor (na mesma região), aparece junto do mouse um selo com o elemento que vai receber o clique e a posição dele na pilha ("1/3"). Alt + roda do mouse (ou Alt + clique) passa para o de baixo; o clique seleciona o indicado. Camadas ocultas ou bloqueadas não entram. Ao arrastar algo que já está selecionado, o arraste fica com ele, mesmo com outra parede por cima. Como o Alt + clique do Inkscape e o "selection cycling" do AutoCAD.', '🔀'],
    /* [354ª] Unir à parede */
    ['unir-parede', 'ferramentas2d', '🔗 Unir porta/janela à parede', 'Na janela de propriedades da porta ou janela solta: "🔗 Unir à parede" (esmaecido quando não há parede embaixo) une na posição em que ela está agora; "🎯 Escolher a parede" une à parede em que se clicar no mapa. Com uma parede e portas/janelas selecionadas juntas, aparece "🔗 Unir à parede selecionada".', '🔗'],
    /* [355ª] "verifique se tem a explicação de como ativar/desativar a gravidade no 'Ver em 3D' (apertar duas vezes a tecla espaço rapidamente)" — não tinha */
    ['gravidade', 'ver3d', '🪶 Gravidade no Ver em 3D (voar)', 'No Ver em 3D, aperte a barra de ESPAÇO duas vezes rápido (em menos de 0,35 s) para desligar a gravidade e voar livre; mais duas vezes rápido liga de novo (o personagem cai a partir de onde estiver). Com a gravidade desligada, o espaço sobe; um toque só de espaço com a gravidade ligada é o pulo. Aparece o aviso "🪶 Gravidade desligada (voo livre)" / "🌍 Gravidade ligada".', '🪶'],
    /* [361ª] "Deve ter a explicação de que os objetos funcionam, mesmo sem ser lógico para que seja prático. Por exemplo, um pc ligar sem estar conectado a energia elétrica [...]" */
    ['funciona-sem-ligacao', 'inicio', '⚡ Os objetos funcionam mesmo sem as ligações (por praticidade)', 'Para o app ser prático, os objetos funcionam mesmo quando, no mundo real, não funcionariam: um PC liga sem estar na tomada e roda os programas mesmo com o sistema desinstalado; a torneira solta água sem estar ligada à rede de água; o vaso dá descarga sem rede de água nem esgoto; a máquina de lavar lava sem energia e sem água ("funcionar sem energia/sem água", ligado por padrão nas propriedades); a TV pega canal sem antena. Quando as ligações EXISTEM no mapa, os simuladores que as usam passam a considerá-las — por exemplo, a rede do PC depende dos cabos e do switch, e as réguas e o quadro de energia repassam (ou cortam) a energia. Assim dá para usar cada objeto sozinho e, quando quiser realismo, montar as instalações.', '⚡'],
    /* [361ª] "Nas Dicas personalizadas, deve ter uma dica a respeito de ficar confuso, então, desative todas as camadas e ative só as que são necessárias." */
    ['camadas-confuso', 'mapa2d', '🗂️ Desenho confuso? Mostre só as camadas necessárias', 'Com muitas camadas (um prédio de vários andares, várias camadas por andar), os desenhos acabam sobrepostos e a planta fica confusa. Na janela 🗂️ Camadas: oculte tudo (o 👁 de cada aba ou pasta esconde o conteúdo inteiro dela) e vá ligando só as camadas de que precisa agora — por exemplo, só o andar e a camada em que está trabalhando. A seleção, o snap e os cliques só valem para o que está visível; nada é apagado.', '🗂️'],
    /* [362ª] "Nas '⭐ Dicas personalizadas', acrescente a ideia de quando uma parede ou outro objeto não está alinhado pode ser que esteja levemente rotacionado." */
    ['levemente-girado', 'mapa2d', '📐 Parede ou objeto que não alinha? Pode estar levemente girado', 'Quando uma parede ou um objeto não encosta direito no vizinho, deixa uma fresta que aumenta de uma ponta à outra ou não "pega" no snap, quase sempre ele está girado uma fração de grau (0,1° ou 0,2° já bastam para uma ponta sair 1 ou 2 cm do lugar numa parede de 6 m). Para conferir: selecione e olhe o ângulo na janela de propriedades (um valor como 90,15° em vez de 90°), ou ligue as linhas guia. Para acertar: digite o ângulo redondo no campo, ou arraste com Shift (passos de 15°). Nas paredes, as coordenadas das duas pontas na janela de propriedades mostram na hora se uma delas saiu do eixo.', '📐'],
    ['galeria', 'ferramentas2d', '🖼️ Galeria de modelos', 'Mapa › janela 🧰 Ferramentas › Objetos › "Acessar modelos" › botão "Galeria": todos os modelos de objetos com miniatura, para escolher e pôr no mapa.', '🖼️'],
  ];
  const kDe = (id) => 'dicas348:' + id;
  function registrarItens() {
    const INV = window.DOC_APP_INVENTARIO; if (!INV || !Array.isArray(INV.itens)) return false;
    ITENS.forEach(([id, area, rot, desc, ic]) => { if (INV.itens.some((x) => x && x.k === kDe(id))) return; INV.itens.push({ k: kDe(id), area, grupo: G, sub: '', tipo: 'secao', id: 'dicas348-' + id, rotulo: rot, desc, opcoes: [], render: '<span class="docapp-objicone">' + (ic || '💡') + '</span>' }); });
    return true;
  }
  registrarItens(); setInterval(registrarItens, 3000);   /* o inventário completo chega em segundo plano (js/abertura-rapida.js) */

  /* ── dicas de fábrica ── */
  const FABRICA = [
    ['Gancho (Ctrl + clique duplo)', 'Atravessar o mapa num instante: segure Ctrl e dê dois cliques no ponto — o personagem vai até lá. Vale no mapa 2D e no Ver em 3D, em qualquer modo (Navegação, Desenho, Edição); no 3D, com a ferramenta 🎯 Mirar do rodapé.', ['gancho']],
    ['Mover tudo junto', 'Para mudar um prédio/andar inteiro de lugar: Camadas › aba ou pasta › "Mover tudo junto".', ['mover-junto']],
    ['Exportar o cenário inteiro', 'Levar o mapa para o Blender/SketchUp/AutoCAD: 📦 Exportar o mapa em 3D (glb, OBJ, STL, PLY, DXF), o mapa inteiro ou só algumas camadas.', ['exportar-modelagem']],
    ['As janelas do Mapa 2D', 'Os quatro botões juntos à direita no cabeçalho da grade abrem/fecham Camadas, Ferramentas, Histórico e Cores.', ['janelas-2d']],
    ['Console do app', 'Comandos direto no app: botão de Console no cabeçalho da grade do Mapa 2D.', ['console']],
    ['Snap da grade', 'O ímã 🧲 no cabeçalho da grade liga o encaixe; o campo ao lado é o passo em cm.', ['snap-grade']],
    ['Trocar de mapa', 'Rodapé › 🗺️ Mapa, ou Planta baixa › botão com o nome do mapa no cabeçalho da grade. No 3D, o mapa aberto aparece no selo ao lado do título.', ['trocar-mapa']],
    ['Foto no mapa', '📷 Foto no rodapé: tire a foto e toque no ponto da planta onde ela foi tirada.', ['foto']],
    ['Tela de Abertura de novo', '❓ Ajuda › Tela de Abertura — para trocar o modo de operação depois que a tela sumiu.', ['tela-abertura']],
    ['Todas as buscas', 'Onde ficam os botões de buscar no app.', ['buscar']],
    ['Esbranquiçado = tem mais', 'Borda esbranquiçada numa janela ou grupo de opções: role para aquele lado, há mais.', ['mais-conteudo']],
    ['X, Y e deltas no rodapé da grade', 'Posição do cursor e quanto se andou ao desenhar/mover.', ['rodape-xy']],
    ['Ferramentas do Ver em 3D', 'Botão lateral direito (➕) › aba vertical Ferramentas.', ['ferramentas-3d']],
    ['Clicou e nada aconteceu?', 'É o Modo Navegação: troque para o Modo Desenho (2D) ou Modo Edição (3D). Os dois têm controles independentes.', ['modos']],
    /* [359ª] "assim como tem 'Clicou e nada aconteceu?', deve ter algo sobre quando o snap está ativado e o zoom está alto o suficiente de modo que
       clica e arrasta e nada acontece." */
    ['Arrastou e nada se mexeu?', 'É o snap 🧲 com o zoom alto: o objeto só anda quando o arraste passa do passo do snap (10 cm, o padrão ao abrir o app). Arrastando menos que isso ele fica no mesmo lugar e parece que não funciona. Desative o snap, use um passo menor (campo ao lado do 🧲) ou afaste o zoom.', ['snap-grade']],
    ['Galeria de modelos', 'Mapa › janela Ferramentas › Objetos › Acessar modelos › Galeria.', ['galeria']],
    ['Objeto embaixo de outro', 'Selecionar com vários objetos no mesmo ponto: Alt + roda (ou Alt + clique) escolhe o de baixo; o selo junto do mouse mostra qual e "1/N".', ['sobrepostos']],
    ['Gravidade (voar) no Ver em 3D', 'Espaço duas vezes rápido liga/desliga a gravidade: desligada, o personagem voa (espaço sobe); ligada de novo, ele cai de onde estiver.', ['gravidade']],
    ['Desenho confuso? Mostre só o necessário', 'Muitas camadas (vários andares, várias camadas por andar) deixam os desenhos sobrepostos: na janela Camadas, oculte todas e ligue só as que precisa agora.', ['camadas-confuso']],
    ['Unir à parede', 'Porta/janela solta: 🔗 Unir à parede (na posição de agora) ou 🎯 Escolher a parede e clicar nela.', ['unir-parede']],
    ['Não alinha? Pode estar levemente girado', 'Parede ou objeto que não encosta no vizinho (fresta que cresce de uma ponta à outra) quase sempre está girado uma fração de grau: confira o ângulo nas propriedades (90,15° em vez de 90°) e digite o valor redondo.', ['levemente-girado']],
  ].map(([titulo, texto, refs], i) => ({ id: 'f' + i, titulo, texto, refs: refs.map(kDe) }));
  /* [352ª] a dica da galeria ganhou o caminho completo: numa lista já personalizada, a dica de fábrica ainda não editada é atualizada */
  const GAL_ANTIGO = 'Planta baixa › Ferramentas › Acessar modelos › Galeria.', GAL_NOVO = 'Mapa › janela Ferramentas › Objetos › Acessar modelos › Galeria.';
  const dicas = () => { if (!Array.isArray(cfg().dicasPessoais348)) return FABRICA.map((d) => Object.assign({}, d, { refs: d.refs.slice() })); const L = cfg().dicasPessoais348; L.forEach((d) => { if (d && d.texto === GAL_ANTIGO) d.texto = GAL_NOVO; }); if (!L.some((d) => d && (d.refs || []).indexOf(kDe('galeria')) >= 0)) L.push({ id: 'f352gal', titulo: 'Galeria de modelos', texto: GAL_NOVO, refs: [kDe('galeria')] }); /* [354ª] "certifique-se de que o atalho CTRL+dois cliques [...] está presente como uma das dicas personalizadas" — numa lista já personalizada sem ele, entra no começo */ if (!L.some((d) => d && (d.refs || []).indexOf(kDe('gravidade')) >= 0)) { const g = FABRICA.find((d) => d.refs.indexOf(kDe('gravidade')) >= 0); if (g) L.push(Object.assign({}, g, { id: 'f355grav', refs: g.refs.slice() })); }   /* [355ª] a dica da gravidade também entra numa lista já personalizada */
    if (!(function () { try { return localStorage.getItem('dica359snap'); } catch (e) { return '1'; } })() && !L.some((d) => d && (d.id === 'f359snap' || /Arrastou e nada se mexeu/.test(d.titulo || '')))) { try { localStorage.setItem('dica359snap', '1'); } catch (e) { /* ignora */ } setTimeout(() => gravar(L), 0); const g = FABRICA.find((d) => /Arrastou e nada se mexeu/.test(d.titulo)); const i = L.findIndex((d) => d && /Clicou e nada aconteceu/.test(d.titulo || '')); if (g) L.splice(i >= 0 ? i + 1 : L.length, 0, Object.assign({}, g, { id: 'f359snap', refs: g.refs.slice() })); }   /* [359ª] numa lista já personalizada, a dica nova entra depois da "Clicou e nada aconteceu?" */
    if (!(function () { try { return localStorage.getItem('dica361camadas'); } catch (e) { return '1'; } })() && !L.some((d) => d && (d.refs || []).indexOf(kDe('camadas-confuso')) >= 0)) { try { localStorage.setItem('dica361camadas', '1'); } catch (e) { /* ignora */ } const g = FABRICA.find((d) => d.refs.indexOf(kDe('camadas-confuso')) >= 0); if (g) L.push(Object.assign({}, g, { id: 'f361camadas', refs: g.refs.slice() })); }   /* [361ª] */
    if (!(function () { try { return localStorage.getItem('dica362girado'); } catch (e) { return '1'; } })() && !L.some((d) => d && (d.refs || []).indexOf(kDe('levemente-girado')) >= 0)) { try { localStorage.setItem('dica362girado', '1'); } catch (e) { /* ignora */ } const g = FABRICA.find((d) => d.refs.indexOf(kDe('levemente-girado')) >= 0); if (g) L.push(Object.assign({}, g, { id: 'f362girado', refs: g.refs.slice() })); }   /* [362ª] */
    if (!L.some((d) => d && (d.refs || []).indexOf(kDe('gancho')) >= 0)) { const g = FABRICA.find((d) => d.refs.indexOf(kDe('gancho')) >= 0); if (g) L.unshift(Object.assign({}, g, { id: 'f354gancho', refs: g.refs.slice() })); } return L; };
  const gravar = (L) => { try { return MapConfig.set({ dicasPessoais348: L }); } catch (e) { return null; } };

  /* ── estilos ── */
  const st = document.createElement('style');
  st.textContent = `
    .docapp-idx{scrollbar-gutter:stable}
    .docapp-idx summary.rol348{box-shadow:inset 3px 0 0 var(--accent,#4f8cff);background:rgba(79,140,255,.12)}
    .docapp-idx a.rol348{box-shadow:inset 3px 0 0 var(--accent,#4f8cff);background:rgba(79,140,255,.10);opacity:1}
    .dp348{margin-bottom:18px}.dp348-top{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0 10px}
    .dp348-grade{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:10px;align-items:start}
    .dp348-card{border:1px solid var(--border,#333a46);border-radius:12px;background:var(--bg-elev,#1b1f27);padding:10px 12px;box-shadow:0 2px 8px rgba(0,0,0,.18)}
    .dp348-card.arr{opacity:.35}.dp348-fant{position:fixed;z-index:100000;pointer-events:none;box-shadow:0 12px 26px rgba(0,0,0,.5);transform:rotate(-1.5deg) scale(1.02)}
    .dp348-cab{display:flex;gap:6px;align-items:center}.dp348-cab b{flex:1}.dp348-alca{cursor:grab;touch-action:none;opacity:.7;padding:0 4px;user-select:none}
    .dp348-tx{font-size:13px;opacity:.9;margin:6px 0}.dp348-copia{border-left:3px solid rgba(79,140,255,.5);padding-left:8px;margin-top:6px}
    .dp348-copia .docapp-item{display:block;border:none;padding:0;margin:0}.dp348-copia .docapp-btns{display:none}
    .dp348-ed input,.dp348-ed textarea{width:100%;box-sizing:border-box;margin:3px 0}.dp348-ed textarea{min-height:60px}
    .dp348-res{max-height:160px;overflow:auto;border:1px solid var(--border,#333a46);border-radius:8px;margin-top:4px}.dp348-res div{padding:3px 8px;cursor:pointer;font-size:12.5px}.dp348-res div:hover{background:rgba(127,127,127,.15)}
    .docapp-item.realce348{outline:2px solid var(--accent,#4f8cff);outline-offset:4px;border-radius:8px;transition:outline-color 1.6s}`;
  (document.head || document.documentElement).appendChild(st);

  const D = () => window.DocApp;
  const itemPorK = (k) => { try { return (D().itens() || []).find((x) => x.k === k) || null; } catch (e) { return null; } };
  function cartaoHtml(d, editando) {
    const copias = (d.refs || []).map((k) => { const it = itemPorK(k); return '<div class="dp348-copia" data-ref="' + esc(k) + '">' + (it ? D().itemHtml(it, []) : '<i style="opacity:.6">(item "' + esc(k) + '" não encontrado na documentação)</i>') + '<button type="button" class="btn sm secondary" data-a="ir" data-k="' + esc(k) + '" title="Atalho: rola até a explicação deste item na documentação">↗ Ver na documentação</button>' + (editando ? ' <button type="button" class="btn sm secondary" data-a="tirar" data-k="' + esc(k) + '">✕ tirar</button>' : '') + '</div>'; }).join('');
    const corpo = editando
      ? '<div class="dp348-ed"><input data-c="titulo" value="' + esc(d.titulo) + '" placeholder="Título"><textarea data-c="texto" placeholder="Sua descrição">' + esc(d.texto) + '</textarea>'
        + '<input data-c="busca" placeholder="📎 Apontar um item da documentação: digite para buscar…"><div class="dp348-res" hidden></div><button type="button" class="btn sm" data-a="ok">✓ Pronto</button></div>'
      : '<div class="dp348-tx">' + esc(d.texto) + '</div>';
    return '<div class="dp348-card" id="dp348c-' + esc(d.id) + '" data-id="' + esc(d.id) + '"><div class="dp348-cab"><span class="dp348-alca" title="Arrastar para reposicionar">⠿</span><b>' + esc(d.titulo) + '</b><button type="button" class="icon-btn sm" data-a="editar" title="Editar">✏️</button><button type="button" class="icon-btn sm" data-a="apagar" title="Apagar esta dica">🗑</button></div>' + corpo + copias + '</div>';
  }
  let editId = null;
  function secaoHtml() {
    return '<section class="docapp-area dp348" id="docapp-a-pessoais348"><h2>⭐ Dicas personalizadas</h2><p>O seu apanhado: o que vale saber de início, com a sua descrição e a cópia da explicação de cada item (o original continua no lugar dele — "↗ Ver na documentação" leva até lá). Arraste ⠿ para reposicionar.</p>'
      + '<div class="dp348-top"><button type="button" class="btn sm" data-a="nova">➕ Nova dica</button><button type="button" class="btn sm secondary" data-a="fabrica" title="Volta às dicas que vêm com o app (apaga as suas)">↺ Dicas de fábrica</button></div>'
      + '<div class="dp348-grade">' + dicas().map((d) => cartaoHtml(d, d.id === editId)).join('') + '</div></section>';
  }
  function redesenhar(root) {
    const sec = root.querySelector('#docapp-a-pessoais348'); if (!sec) return; const t = document.createElement('div'); t.innerHTML = secaoHtml(); sec.replaceWith(t.firstChild); ligar(root);
  }
  function ligar(root) {
    const sec = root.querySelector('#docapp-a-pessoais348'); if (!sec || sec._l348) return; sec._l348 = true;
    sec.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]'); if (!b) return; const card = b.closest('.dp348-card'), id = card && card.dataset.id, L = dicas().map((x) => Object.assign({}, x, { refs: (x.refs || []).slice() })), d = L.find((x) => x.id === id);
      const a = b.dataset.a;
      if (a === 'ir') { irPara(root, b.dataset.k); return; }
      if (a === 'nova') { const n = { id: 'p' + Date.now().toString(36), titulo: 'Nova dica', texto: '', refs: [] }; L.unshift(n); editId = n.id; Promise.resolve(gravar(L)).then(() => redesenhar(root)); return; }
      if (a === 'fabrica') { if (!confirm('Voltar às dicas de fábrica? As suas dicas serão apagadas.')) return; editId = null; Promise.resolve(gravar(null)).then(() => redesenhar(root)); return; }
      if (!d) return;
      if (a === 'editar') { editId = editId === id ? null : id; redesenhar(root); return; }
      if (a === 'apagar') { if (!confirm('Apagar a dica "' + d.titulo + '"?')) return; Promise.resolve(gravar(L.filter((x) => x.id !== id))).then(() => redesenhar(root)); return; }
      if (a === 'tirar') { d.refs = d.refs.filter((k) => k !== b.dataset.k); Promise.resolve(gravar(L)).then(() => redesenhar(root)); return; }
      if (a === 'ok') { d.titulo = card.querySelector('[data-c="titulo"]').value.trim() || 'Dica'; d.texto = card.querySelector('[data-c="texto"]').value; editId = null; Promise.resolve(gravar(L)).then(() => redesenhar(root)); return; }
      if (a === 'apontar') { if (d.refs.indexOf(b.dataset.k) < 0) d.refs.push(b.dataset.k); d.titulo = card.querySelector('[data-c="titulo"]').value.trim() || d.titulo; d.texto = card.querySelector('[data-c="texto"]').value; Promise.resolve(gravar(L)).then(() => redesenhar(root)); }
    });
    sec.addEventListener('input', (e) => {
      const i = e.target.closest('[data-c="busca"]'); if (!i) return; const res = i.nextElementSibling, q = i.value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      if (q.length < 2) { res.hidden = true; return; }
      const nrm = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      const achou = (D().itens() || []).filter((it) => nrm(it.rotulo + ' ' + it.desc + ' ' + it.grupo).indexOf(q) >= 0).slice(0, 40);
      res.innerHTML = achou.map((it) => '<div data-a="apontar" data-k="' + esc(it.k) + '">' + esc(it.rotulo) + ' <span style="opacity:.55">— ' + esc(it.grupo || it.area) + '</span></div>').join('') || '<div style="opacity:.6">Nada encontrado</div>'; res.hidden = false;
    });
    /* arrastar os cartões (⠿) — os outros deslizam (FLIP) */
    sec.addEventListener('pointerdown', (e) => {
      const al = e.target.closest('.dp348-alca'); if (!al || e.button !== 0) return; e.preventDefault();
      const card = al.closest('.dp348-card'), grade = card.parentNode, r0 = card.getBoundingClientRect(), ox = e.clientX - r0.left, oy = e.clientY - r0.top;
      const f = card.cloneNode(true); f.classList.add('dp348-fant'); Object.assign(f.style, { left: r0.left + 'px', top: r0.top + 'px', width: r0.width + 'px' }); document.body.appendChild(f); card.classList.add('arr');
      let trava = false;
      const mover = (ev) => {
        f.style.left = ev.clientX - ox + 'px'; f.style.top = ev.clientY - oy + 'px'; if (trava) return;
        const outros = [...grade.children].filter((x) => x !== card), alvo = outros.find((x) => { const q = x.getBoundingClientRect(); return ev.clientX >= q.left && ev.clientX <= q.right && ev.clientY >= q.top && ev.clientY <= q.bottom; }); if (!alvo) return;
        const q = alvo.getBoundingClientRect(), antes = ev.clientY < q.top + q.height / 2 && ev.clientX < q.right; const ref = antes ? alvo : alvo.nextSibling; if (ref === card || card.nextSibling === ref) return;
        const pos = new Map(); outros.forEach((x) => pos.set(x, x.getBoundingClientRect())); grade.insertBefore(card, ref);
        outros.forEach((x) => { const a = pos.get(x), b = x.getBoundingClientRect(), dx = a.left - b.left, dy = a.top - b.top; if (!dx && !dy) return; x.style.transition = 'none'; x.style.transform = 'translate(' + dx + 'px,' + dy + 'px)'; requestAnimationFrame(() => { x.style.transition = 'transform 160ms ease'; x.style.transform = ''; }); });
        trava = true; setTimeout(() => { trava = false; }, 160);
      };
      const soltar = () => {
        window.removeEventListener('pointermove', mover, true); window.removeEventListener('pointerup', soltar, true); f.remove(); card.classList.remove('arr');
        const ord = [...grade.children].map((x) => x.dataset.id), L = dicas(); gravar(ord.map((id) => L.find((x) => x.id === id)).filter(Boolean));
      };
      window.addEventListener('pointermove', mover, true); window.addEventListener('pointerup', soltar, true);
    });
  }
  function irPara(root, k) {
    const main = root.querySelector('.docapp-main'); let el = main && main.querySelector('.docapp-item[data-k="' + CSS.escape(k) + '"]:not(.dp348-copia .docapp-item)');
    if (!el) { el = [...main.querySelectorAll('.docapp-item[data-k="' + CSS.escape(k) + '"]')].find((x) => !x.closest('.dp348')); }
    if (!el) { try { Utils.toast('Este item ainda está carregando — tente de novo em um instante.', { type: 'info' }); } catch (e) { /* ignora */ } return; }
    el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.add('realce348'); setTimeout(() => el.classList.remove('realce348'), 2200);
  }
  /* "⭐ Nas dicas" em cada item da documentação */
  function botoesNosItens(root) {
    root.querySelectorAll('.docapp-item .docapp-btns').forEach((bx) => {
      if (bx._d348 || bx.closest('.dp348')) return; bx._d348 = true; const k = bx.closest('.docapp-item').dataset.k;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn sm'; b.textContent = '⭐ Nas dicas'; b.title = 'Pôr uma cópia deste item nas Dicas personalizadas';
      b.addEventListener('click', (e) => {
        e.stopPropagation(); const L = dicas().map((x) => Object.assign({}, x, { refs: (x.refs || []).slice() })), it = itemPorK(k);
        const nomes = L.map((x, i) => (i + 1) + ') ' + x.titulo).join('\n'), r = prompt('Pôr "' + (it ? it.rotulo : k) + '" em qual dica? Digite o número, ou deixe vazio para criar uma nova:\n' + nomes, ''); if (r === null) return;
        const n = parseInt(r, 10); if (n >= 1 && n <= L.length) { if (L[n - 1].refs.indexOf(k) < 0) L[n - 1].refs.push(k); } else L.unshift({ id: 'p' + Date.now().toString(36), titulo: it ? it.rotulo : 'Dica', texto: '', refs: [k] });
        Promise.resolve(gravar(L)).then(() => { redesenhar(root); try { Utils.toast('⭐ Posto nas Dicas personalizadas', { type: 'success' }); } catch (er) { /* ignora */ } });
      });
      bx.appendChild(b);
    });
  }
  /* destaque do índice conforme a rolagem */
  function espiar(root) {
    const main = root.querySelector('.docapp-main'); if (!main || main._e348) return; main._e348 = true; let raf = 0;
    const olhar = () => {
      raf = 0; const y = main.getBoundingClientRect().top + 24; let area = null, grupo = null;
      main.querySelectorAll('section.docapp-area').forEach((s) => { if (s.getBoundingClientRect().top <= y) area = s; });
      if (area) area.querySelectorAll('.docapp-grupo[id]').forEach((g) => { if (g.getBoundingClientRect().top <= y) grupo = g; });
      const idx = root.querySelector('.docapp-idx'); if (!idx) return;
      idx.querySelectorAll('.rol348').forEach((x) => x.classList.remove('rol348'));
      if (area) { const s = idx.querySelector('summary[data-docapp-ir="' + area.id + '"]'); if (s) s.classList.add('rol348'); }
      if (grupo) { const a = idx.querySelector('a[data-docapp-ir="' + grupo.id + '"]'); if (a) a.classList.add('rol348'); }
    };
    main.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(olhar); }, { passive: true });
    setTimeout(olhar, 300);
  }
  /* a área nova: no índice (depois do Começo rápido) e no conteúdo (sem busca digitada) */
  function montar(root) {
    const main = root.querySelector('.docapp-main'), idx = root.querySelector('.docapp-idx'), q = root.querySelector('.docapp-q'); if (!main || !idx) return;
    const comBusca = q && q.value.trim();
    if (!comBusca && main.querySelector('section.docapp-area') && !main.querySelector('#docapp-a-pessoais348')) {
      const t = document.createElement('div'); t.innerHTML = secaoHtml(); const sec = t.firstChild, ini = main.querySelector('#docapp-a-inicio');
      if (ini && ini.nextSibling) main.insertBefore(sec, ini.nextSibling); else main.insertBefore(sec, main.firstChild); ligar(root);
    }
    /* [355ª] "Ao clicar no botão de dropdown '⭐ Dicas personalizadas' (na lateral esquerda da janela da documentação), acaba por não aparecer a
       lista das dicas personalizadas" — o <details> do índice só tinha o título; agora traz um link para cada dica (e é refeito quando a lista muda) */
    const sumD = idx.querySelector('summary[data-docapp-ir="docapp-a-pessoais348"]'), detD = sumD && sumD.closest('details'), L355 = dicas(), sig355 = L355.map((x) => x.id + ':' + x.titulo).join('|');
    if (detD && detD.dataset.sig355 !== sig355) { detD.dataset.sig355 = sig355; detD.querySelectorAll('a[data-dp355]').forEach((a) => a.remove()); L355.forEach((x) => { const a = document.createElement('a'); a.dataset.docappIr = 'dp348c-' + x.id; a.dataset.dp355 = '1'; a.textContent = x.titulo; detD.appendChild(a); }); const n = sumD.querySelector('.n'); if (n) n.textContent = L355.length; }
    if (!idx.querySelector('[data-docapp-ir="docapp-a-pessoais348"]') && main.querySelector('#docapp-a-pessoais348')) {
      const d = document.createElement('details'); d.innerHTML = '<summary data-docapp-ir="docapp-a-pessoais348">⭐ Dicas personalizadas<span class="n">' + dicas().length + '</span></summary>';
      const s0 = idx.querySelector('summary[data-docapp-ir="docapp-a-inicio"]'), det = s0 && s0.closest('details'); if (det && det.nextSibling) idx.insertBefore(d, det.nextSibling); else idx.appendChild(d);
    }
    botoesNosItens(root); espiar(root);
  }
  setInterval(() => { document.querySelectorAll('.docapp-root').forEach((root) => { try { montar(root); } catch (e) { /* ignora */ } }); }, 600);
  window.DocDicas348 = { FABRICA, ITENS, dicas, montar, kDe };
})();
