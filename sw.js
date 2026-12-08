const APP_SHELL = [
  './',
  './index.html',
  './manifest.json',
  './css/style.css',
  './css/modeler3d.css',
  './lib/quagga.min.js',
  './lib/three.module.js',
  './lib/three.global.js',
  './lib/jszip.min.js',
  './lib/jspdf.umd.min.js',   // [352ª] jsPDF 2.5.2 (MIT) — PDF da documentação, do Escritório e do app 📕 PDF dos PCs (carregado só quando usado)
  './js/lib/tweenengine.js',   // [26/09/2026] NOVO -- motor de tween/interpolação (window.TWEEN), sintaxe Tween.js, sem dependência de rede
  './lib/codemirror/lib/codemirror.js',
  './lib/codemirror/lib/codemirror.css',
  './lib/codemirror/mode/javascript/javascript.js',
  './js/dbmonitor.js',   // [01/10/2026] NOVO -- monitor do IndexedDB
  './js/persistence-state.js',   // [217ª]
  './js/core/ResilientIndexedDBWatchdog.js', './js/core/ArchiveCodec.js', './js/db.js',
  './js/mapas-carga-sob-demanda.js',   // [335ª] mapas carregados só quando abertos (lista de nomes; descarregar; limite; segundo plano)
  './js/core/PontosRestauracao.js',
  './js/saveindicator.js',
  './js/objetos/ObjetosDetalhados.js',   // [186ª] NOVO -- base dos objetos detalhados
  './js/objetos/od-escritorio.js',       // [186ª] NOVO -- escritório
  './js/objetos/od-gabinetes-detalhe-350.js',   // [350ª] os 4 modelos do Gabinete/CPU detalhados (chassi, placa-mãe, conectores, fonte, tampa que abre)
  './js/objetos/od-mobiliario.js',       // [187ª] NOVO -- mobiliário
  './js/objetos/od-mobiliario-real.js',   // [218ª] mesas/armários/banco medidos pelo usuário
  './js/objetos/od-mobiliario-real2.js',   // [220ª] mesas 13–15, cadeiras pretas, quadro, armário pequeno
  './js/objetos/od-mobiliario-real3.js',   // [228ª] mesas 16–19, cadeiras azuis, púlpitos, cortina
  './js/objetos/od-mobiliario-real4.js',   // [252ª] cadeira empilhável, universitária, mesas 20–23
  './js/objetos/od-reentrancias-solido.js',   // [253ª] sólido do pilar/viga por recorte (redondo com reentrâncias, cauda de andorinha, contornos inclinados)
  './js/objetos/od-pilar-viga-itens.js',   // [255ª] volumes/aberturas/projeções individuais do pilar e da viga (âncoras, snaps, listas)
  './js/objetos/od-casco-facetado.js',   // [253ª] nervuras rentes a cascos facetados (cúpula de fechamento, cobertura translúcida)
  './js/objetos/od-mobiliario-real5.js',   // [253ª] cadeira de concha de fibra, mesa 24
  './js/objetos/od-mobiliario-real6.js',   // [264ª] mesas 25/26 com tomadas, banco, longarina, pia de inox
  './js/objetos/od-mobiliario-real7.js',   // [271ª] mesas 27 (redonda), 28 (metal e compensado), 29 (hexagonal)
  './js/objetos/od-mobiliario-352.js',   // [352ª] Mesa 37 (conjuntos com calha e divisória), Mesa 38, Armários de madeira 5 e 6, pilhas
  './js/objetos/od-murais-placas.js',   // [253ª] mural, placa suspensa, quadro de sinalização
  './js/objetos/od-portas-modelos.js',   // [253ª] modelos de porta: veneziana baixa, amarela com placa, com fixadores e pegador
  './js/objetos/od-esquadrias-aluminio.js',   // [265ª] portas 4 e 5, esquadria com bandeira maxim-ar
  './js/objetos/portas-novas-354.js',   // [354ª] Portas 20 a 24: alumínio 2 folhas desiguais, 2 folhas antipânico com barra móvel (241,5 cm), como a Porta 6 no estilo da 4, grade de marco fino, grade com parte fixa e chumbadores
  './js/objetos/portas-novas-359.js',   // [359ª] Portas 26 (metal escura 100,2 × 208), 27 (veneziana 2 folhas 181) e 28 (chapa frisada 2 folhas 120)
  './js/objetos/od-vitrine-exposicao.js',   // [265ª] vitrine de exposição
  './js/objetos/od-caixa-chaves.js',   // [274ª] caixa de chaves
  './js/objetos/mao-itens.js',   // [278ª] chaves e tampas de passa-fios na mão
  './js/objetos/od-utilidades-casa.js',   // [280ª] base: categorias novas, líquidos (window.Liquido)
  './js/objetos/od-cozinha-loucas.js',   // [280ª] talheres, copos, canecas, xícaras, pires, pratos, bule, panelas
  './js/objetos/od-casa-mobilia.js',   // [280ª] casa: armário aéreo, espelheira, camas, roupeiros com roupas, escrivaninha, saboneteira, vassoura, pá, rodo, toalhas
  './js/objetos/objetos-354.js',   // [354ª] lote G: armários (1 porta e lado, aéreo 3 portas, fundo alto), Mesa 37 montar/desmontar, Mesa 39, Grade, periféricos ligados ao PC sem cabo (selos no 2D, cabos em linhas leves)
  './js/objetos/mesa37-358.js',   // [358ª] Mesa 37: divisória que se pega e leva, tábua e calha no catálogo, ghost do tamanho do modelo, Selecionar na Apresentação
  './js/objetos/natal-354.js',   // [354ª] lote G: árvore de natal (artificiais e natural, enfeites), pisca-pisca (formatos, efeitos, cor única, enrolar na árvore), Y global da Medida
  './js/objetos/primeiros-socorros-355.js',   // [355ª] caixa de primeiros socorros / de medicamentos com itens
  './js/objetos/lab-moveis-357.js',   // [357ª] móveis do laboratório (armário azul, armário de correr, pia, carrinhos, Escada de Jacó, mesa) e estantes configuráveis
  './js/objetos/estudo-lab-357.js',   // [357ª] janela do modo estudo dos objetos de física
  './js/objetos/lab-fisica-357.js',   // [357ª] instrumentos de física funcionais (gerador, osciloscópios, medidores, fonte, cabos)
  './js/objetos/estudos-lab-c1-357.js',   // [357ª] modo estudo do gerador, osciloscópio, medidores, fonte e cabos
  './js/objetos/lab-eletro-357.js',   // [357ª] bobinas, núcleos, transformador montável e placa de circuitos (funcionais, com modo estudo)
  './js/objetos/lab-mecanica-357.js',   // [357ª] dínamo à manivela, placa de lâmpadas, Wimshurst, Van de Graaff e pêndulo (funcionais, com modo estudo)
  './js/esgoto-sistema-354.js',   // [354ª] lote G: 🧩 Sistema de esgoto — submodo de montagem de ponta a ponta (etapas, peças do catálogo, ghosts, Montar o sistema)
  './js/busca-coordenadas-354.js',   // [354ª] lote H: busca de coordenadas tolerante (parênteses, unidades, 2D/3D), Absoluto | Relativo (@, x+…, +n) com o destino no card
  './js/objetos/od-alimentos.js',   // [280ª] alimentos: frutas, pães, leite, pacotes com rótulos, doces
  './js/objetos/od-objetos-casa-midia-urbano.js',   // [314ª] objetos novos: adaptadores de tomada e de vídeo, cadeado, garrafa, filtros de água, fitas, CD/DVD/BD, K7/VHS, aparelho cassete, legumes, mercearia, caixa de cabo, bueiro, gradil, fruteira, escorredor, caneta que escreve
  './js/objetos/od-cinematografo.js',   // [314ª] cinematógrafo funcional (Lumière, câmera, projetor 35 mm), rolos de filme, projeção na parede, rolos do Diretor e modo estudo
  './js/objetos/od-grua-torre.js',   // [314ª] grua de torre (martelo, flat-top, luffing, automontante) com escada interna escalável
  './js/objetos/od-xadrez.js',   // [314ª] xadrez funcional: peças Staunton, regras da FIDE, partida contra pessoa ou computador
  './js/objetos/radio-estudo-3em1.js',   // [314ª] rádio de mesa AM/FM, micro system 3 em 1 (fita + CD), boombox e o modo estudo do rádio
  './js/objetos/radio-midias-cd-fita.js',   // [323ª] estudo do rádio: CD/DVD/BD e fita em 2D e 3D
  './js/objetos/radio-som-real.js',   // [323ª] rádio do cenário com estações de verdade e chiado de sintonia
  './js/objetos/placa-fabricacao-estudo.js',   // [323ª] estudo: como se faz uma placa de circuito (2D e 3D)
  './js/objetos/od-veiculos-novos.js',   // [314ª] veículos novos (sedã de motor traseiro, furgoneta, caminhonete, van executiva, moto, trator, barco, canoa, transatlântico) e limpador de para-brisa
  './js/objetos/od-veiculos-portamalas-farois.js',   // [315ª] porta-malas que abre em todos os carros, faróis controláveis e destruição nos veículos novos
  './js/objetos/od-logistica-futebol.js',   // [315ª] paletes, paleteiras, empilhadeiras (dirigíveis), bola de futebol (chutar) e estádio/campo de futebol
  './js/objetos/od-monumentos-render.js',   // [316ª] Coliseu, Torre de Pisa e recursos do renderizador (LOD com dithering, POM, texturas por distância, redes com mipmaps de cobertura, voo de câmera)
  './js/relevo-estruturas.js',   // [326ª] relevo (normal + POM) nas texturas de paredes, pisos, vigas e pilares
  './js/objetos/superficies-andaveis.js',   // [317ª] superfícies andáveis em vários níveis dos objetos grandes (Torre de Pisa, Coliseu, estádio)
  './js/streaming-geometrico.js',   // [318ª] geometria virtual estilo Nanite: pedaços (octree), níveis por agrupamento de vértices, erro em pixels, culling por pedaço, streaming e descarte, pontilhado
  './js/colisao-global.js',   // [318ª] colisão global (chão e lateral) com BVH de triângulos própria; raio do gancho na malha
  './js/colisao-deslizante.js',   // [328ª] colidir e deslizar: o deslocamento é recortado pelos planos de contato antes de mover (sem o vai e vem na parede)
  './js/objetos/estudo-base.js',   // [320ª] base dos modos estudo novos (janela, 2D, 3D com o mesmo modelo do cenário, voz) e o animador de peças (fábricas, farol)
  './js/estudo-exportar.js',   // [348ª] exportar o modo estudo como página web independente (.html único ou pasta .zip)
  './js/objetos/od-livro-papel.js',   // [320ª] livro folheável (capa dura, brochura, pergaminho, papiro) com volume das pilhas, fábrica de papel e celulose, fábrica de livros
  './js/objetos/estudo-papel-livro.js',   // [320ª] modo estudo: do tronco à folha, da folha ao livro
  './js/objetos/estudo-armarios.js',   // [339ª] modo estudo do armário (história, construção, armários de metal)
  './js/objetos/od-biblia.js',   // [320ª] Bíblia: texto completo (Almeida Recebida), paginada em duas colunas, folheável, narração em foco e modo estudo
  './js/objetos/od-farol.js',   // [320ª] Farol: estilos (Faros, clássico, moderno, no mar), eras da lanterna, portas, escada em caracol, corda e modo estudo
  './js/objetos/od-brinquedos-mecanicos.js',   // [326ª] caixinha de música, caixa surpresa (jack-in-the-box), animatrônico e palhaço de circo, com modos estudo e dossiês
  './js/objetos/algoritmos-graficos.js',   // [321ª] CoreAlgoritmosGraficos: Bresenham (artigo de 1965), De Casteljau/Bézier, história e sons (Web Audio)
  './js/objetos/od-plotter-calcomp.js',   // [321ª] plotter de tambor Calcomp 565 (passos de Bresenham, ponta da caneta, papel e tinta)
  './js/objetos/od-ibm-pc.js',   // [321ª] IBM PC 5150 (monitor 5151, Model F, 5152, disquete) com PC DOS e BASIC simulados
  './js/objetos/estudo-algoritmos.js',   // [321ª] modo estudo de Bresenham, Bézier, plotter e IBM PC
  './js/objetos/ibm-pc-dos-estudo.js',   // [324ª] IBM PC 5150: tela como os PCs simulados e todos os comandos do PC DOS (estudo com tela MDA de época)
  './assets/biblia/almeida-recebida-ar.js',   // [320ª] texto da Bíblia (Almeida Recebida 1.7, gzip+base64), carregado sob demanda pela Bíblia
  './js/objetos/veiculos-rodas.js',   // [316ª] rodas que giram sem patinar, Ackermann, suspensão por roda, inclinação da moto e ofuscamento do farol alto
  './js/objetos/veiculos-estudo-direcao.js',   // [317ª] modo estudo dos veículos: geometria de Ackermann interativa (planta e mecanismo 3D), inclinação da moto, faróis alto × baixo
  './js/objetos/od-vestuario.js',   // [280ª] vestuário: roupas estendidas/dobradas e calçados (par)
  './js/objetos/od-jardinagem.js',   // [280ª] jardinagem: torneira, mangueira, pazinhas, regador, pulverizador, aspersores
  './js/objetos/od-eletrica-papelaria-saude.js',   // [280ª] elétrica (extensão, filtro de linha, lâmpada incandescente, soquete), papelaria, farmácia e banheiro
  './js/objetos/od-ferramentas.js',   // [280ª] ferramentas: alicates articulados, martelos, pá, enxada, pé de cabra, nível, maletas, chaves, furadeira, fixadores
  './js/objetos/od-rural-outros.js',   // [280ª] outros: óculos, fones, vidro (cor/idade/quebra com semente), madeira, porteira, cercados, fósforos, latas, alarme, cerca elétrica, portão automático
  './js/objetos/od-acesso-campainha.js',   // [335ª] teclado de controle de acesso (fechadura digital) e campainha
  './js/eletronica/circuito-core.js',   // [280ª] núcleo de circuito (protoboard, netlist, simulador MNA)
  './js/eletronica/protoboard-modo.js',   // [280ª] modo protoboard: protoboard, esquemático, PCB, PCB 3D
  './js/objetos/od-eletronica.js',   // [280ª] eletrônica: protoboard 3D funcional, componentes, fonte, multímetro, trafos, placas, motores, relé
  './js/objetos/od-caminhao-lixo.js',   // [280ª] caminhão de lixo com itinerário editável, empresa e coleta; contêiner 1000 L
  './js/objetos/od-tijolos-denteada.js',   // [280ª] parede de tijolos com junta denteada/quina amarrada; junta denteada no pilar revestido de tijolo
  './js/pc/pc-conectores.js',   // [280ª] conectores detalhados do PC (USB, HDMI, DP, VGA, DVI, serial, paralela, PS/2, P2, RJ45, C14)
  './js/os-simulators/app-office-core/office-extras.js',   // [280ª] documento e planilha: localizar/substituir, Aa, símbolos, contagem; fórmulas com destaque e autocompletar (ghost)
  './js/objetos/fx-particulas.js',   // [281ª] partículas (THREE.Points) + água dos aspersores
  './js/objetos/fogo-fosforo.js',   // [293ª] fósforo e fogo no botijão
  './js/objetos/od-porta-enrolar-crt-lombada.js',   // [293ª] porta de enrolar, monitor/TV de tubo, lombada
  './js/objetos/tv-monitor-crt-funcionais.js',   // [297ª] TV/monitor de tubo funcionais (interior, antena, chiado)
  './js/objetos/crt-sistemas-tv.js',   // [314ª] padrões de vídeo no tubo (linhas, varredura, NTSC/PAL/PAL-M/SECAM, 50/60 Hz) e o 🔬 modo estudo
  './js/objetos/tv-tela-crt-gpu.js',   // [323ª] tela da TV/monitor de tubo simulada na placa de vídeo
  './js/objetos/mini3d-estudo.js',   // [323ª] palco 3D leve dos modos estudo
  './js/objetos/crt-estudo-extras.js',   // [323ª] estudo da TV: tela e tríades 2D/3D, rede elétrica 2D/3D
  './js/objetos/tv-canal-educativo.js',   // [322ª] 📺 Canal Saber (canal 9 da TV): modo estudo dos objetos narrado como documentário, com comerciais
  './js/objetos/tv-assistir.js',   // [323ª] modo assistir TV (sofá, perspectiva, de perto)
  './js/objetos/ver-por-dentro.js',   // [323ª] olhar dentro dos objetos com a gravidade desligada
  './js/pc/pc-extras.js',   // [281ª] antena Wi-Fi como objeto (mão, cenário, rosquear)
  './js/objetos/od-bancada-hardware.js',   // [296ª] testador de fonte, case de HD externo, fonte 12 V, parafuso 6-32
  './js/pc/pc-gabinete-pecas-removiveis.js',   // [297ª] tampas laterais e painel da frente como peças
  './js/objetos/piso-forma.js',   // [281ª] piso: textura de baixo + forma de concreto 60 × 318 cm com ação do tempo
  './js/objetos/materiais.js',   // [284ª] material do objeto × padrão; concreto e concreto lavado (triplanar) em qualquer objeto, piso e teto
  './js/eletronica/fabricacao.js',   // [281ª] fabricação: fresadora CNC + estação de solda/teste/reparo (pipeline, tween, fabricação rápida, partículas)
  './js/objetos/inventario.js',   // [281ª] inventário (mochila): InventoryManager, inspeção 3D, documentação, guardar/usar
  './js/objetos/portas-chaves.js',   // [281ª] portas e portões: chave única, trancar/destrancar
  './js/objetos/od-casa.js',   // [281ª] objetos novos: mochila, globo, planetário, limpeza, tapetes, potes, margarina, cortadores, muro, portão, telas, pneus
  './js/objetos/cabo-ajustavel-ferramentas.js',   // [296ª] cabo ajustável: vassoura, rodo, pá de lixo, pazinha de jardim
  './js/objetos/biblioteca-materiais.js',   // [296ª] biblioteca de materiais, amostras, cores rápidas, copiar/colar
  './js/objetos/jardim-vivo.js',   // [296ª] jardinagem viva (plantar, regar, crescer, podar; níveis)
  './js/objetos/quadro-escrita.js',   // [281ª] escrever no quadro branco com pincel e apagador
  './js/objetos/vias-materiais.js',   // [281ª] rua sem calçada, calçada em traçado livre com meio-fio e vias multi-material
  './js/objetos/od-lajota-concreto.js',   // [274ª] lajota de concreto
  './js/objetos/piso-industrial-meio-fio-359.js',   // [359ª] objetos novos: piso industrial e meio-fio
  './js/objetos/od-cobogo-tesoura.js',   // [253ª] cobogó (bloco e parede de cobogó) e tesoura de telhado
  './js/objetos/od-parede-revestimento.js',   // [266ª] carpete na parede, barra e detalhe entre as cores
  './js/objetos/od-banheiro-pecas.js',   // [253ª] lixeira com pedal, barras de apoio, mictório coletivo acionável
  './js/objetos/od-banheiro-cabines.js',   // [339ª] cabine sanitária / box de chuveiro, banco de vestiário, placa do banheiro
  './js/objetos/od-rede-passarinheiro.js',   // [253ª] rede anti-pássaros (ganchos no 3D) e passarinheiro
  './js/objetos/od-instalacoes-predio.js',   // [253ª] DG de telefonia, placa de ligação (cantoneira) e caixa de hidrante
  './js/objetos/od-rampa-canteiro.js',   // [255ª] rampa de acesso e canteiro de pedra grês
  './js/objetos/estrutura-itens.js',   // [282ª] listas de pilares/vigas/recortes no painel (como os Volumes do pilar/viga)
  './js/objetos/rampa-canteiro.js',   // [282ª] rampa em formatos (reto, L, U), granilite, vigas/pilares/recortes; canteiro leve (caixa) com marantas
  './js/objetos/patamar.js',   // [282ª] objeto Patamar (escadas e rampas) com pilares configuráveis
  './js/objetos/rodape-objeto.js',   // [328ª] rodapé como objeto à parte, com as texturas de piso; a janela da Parede cria os rodapés ao longo dela
  './js/objetos/parede-gres.js',   // [282ª] material de parede pedra grês (juntas, limo, tom)
  './js/objetos/calha-cocho.js',   // [283ª] calha-cocho de concreto (V, trapézio, U, meia-cana) sob as nervuras das abóbadas
  './js/objetos/rufo-pingadeira.js',   // [284ª] rufo e pingadeira de alumínio (muro, platibanda, encosto, cumeeira, beiral; contorno, recortes, prolongamento)
  './js/core/RigOssos.js',   // [256ª] ossos com pele rígida (robôs articulados)
  './js/objetos/od-robos-patrulha.js',   // [256ª] robôs policiais e drones patrulheiros
  './js/objetos/od-trens-objetos.js',   // [256ª] trens na listagem: composição, carro motor, vagão
  './js/objetos/od-escadas-metal.js',   // [256ª] escadas de alumínio, marinheiro e de incêndio
  './js/objetos/od-forro-robos.js',   // [220ª] forro modular + robôs operários
  './js/subsolo.js',   // [220ª] construção subterrânea
  './js/divisorias.js',   // [220ª] divisórias corporativas
  './js/divisoria-desenho-2d.js',   // [341ª] desenho 2D da divisória com balcão
  './js/galeria-modelos.js',   // [220ª] galeria de modelos renderizados
  './js/familias-objetos-350.js',   // [350ª] famílias do catálogo (gabinete = pc, monitor, teclado, mouse): sinônimos na busca, numeração e Variações entre tipos
  './js/galeria-selecionar-objeto.js',   // [334ª] Galeria: Selecionar este objeto
  './js/galeria-pecas-pausa.js',   // [329ª] Acessar modelos: portas numeradas, peças Porta/Janela na Apresentação/Interagir, Usar no mapa e mapa de trás parado
  './js/objetos-render-2d.js',   // [252ª] render 3D dos ícones da janela Objetos do 2D
  './js/selecao-tipo-com-previa.js',   // [333ª] Tipo/Modelo: lista com o render de cada opção ao passar o cursor
  './js/numeracao-armarios-janelas.js',   // [334ª] armários e janelas numerados
  './js/armario-metalico-opcoes.js',   // [335ª] armários metálicos: furos, parafusos, diagonais por vão e reforços
  './js/objeto-cor-material-clareza.js',   // [335ª] cor/material/textura: o que vale onde, textura no 3D, cor de fábrica
  './js/opcoes-por-modelo.js',   // [335ª] cada opção da porta/janela vale só para os modelos certos
  './js/vista-2d-exportada.js',   // [336ª] mapa exportado com o zoom e a câmera do 2D
  './js/lista-objetos-modelos.js',   // [336ª] lista dinâmica de objetos e quantidade de modelos
  './js/portas-copias-soltas.js',   // [336ª] portas/janelas: pose guardada e cópias soltas em cima das originais
  './js/vidros-renderizacao.js',   // [336ª] ver através do vidro: oclusão, ordem dos transparentes e estudo
  './js/config3d-dependencias.js',   // [336ª] Configurações 3D: opção dependente fica esmaecida e desativada
  './js/modo-so-visualizacao.js',   // [337ª] modo só visualização do Ver em 3D e lista de otimizações (app e mapa)
  './js/otimizacoes-milhares-objetos.js',   // [340ª] ajustes para mapas com milhares de objetos (ritmo da lógica, mira, detalhe do 2D, assar o que falta)
  './js/busca-geral.js',   // [340ª] busca geral nos mapas: objetos por nome, tipo, IP, MAC, peças e qualquer texto; salas, prédios, pastas e camadas; voo até o achado
  './js/editor-edificio-if.js',   // [337ª] editor de prédio no padrão do IF-mapa (pastas, camadas, salas mobiliadas, prévia 2D/3D)
  './js/editor-edificio-modelos-if.js',   // [339ª] modelos das abas escadas e rampa do IF-mapa (editor de prédios)
  './js/editor-edificio-escadas-banheiros.js',   // [339ª] escadas, rampas, banheiros e água/esgoto do editor de prédios
  './js/editor-edificio-eletrica.js',   // [341ª] elétrica por andar no editor de prédios
  './extensoes/extensao-znuny/js/mapa-simples-exportar.js',   // [342ª] mapa simples (só caixas): navegável (detalhe perto) e lowpoly extremo
  './js/extensoes-nomes-354.js',   // [354ª] lote H: nomes dos prédios e das salas no mapa clicável das extensões
  './js/compilador-cena-354.js',   // [354ª] lote I: compilador de cena (fusão, instâncias, PVS por raios, sombra/matrizes congeladas)
  './js/fotos-botoes-355.js',   // [355ª] Fotos: botões numa linha (só ícone ou rolar)
  './js/config-atreladas-355.js',   // [355ª] Configurações: lista das opções que mudaram junto
  './js/mapa-simples-janela.js',   // [342ª] janela 🧊 Mapa simples (quanto ficou, baixar e ver as duas versões)
  './js/voo-teclado-3d.js',   // [343ª] voo pelo teclado com a gravidade desligada (como no Voar do visualizador leve)
  './js/porta-grade-junto.js',   // [343ª] porta de grade junto de uma porta que já existe, do lado escolhido
  './js/nomes-unicos.js',   // [346ª] nomes únicos como no Blender (sufixo pelo nome-base) e aviso com 'Renomear' para mapas antigos com nomes repetidos
  './js/parede-nome-inverter.js',   // [346ª] parede: campo Nome na janela de propriedades e ⇆ Inverter a parede (face A ↔ face B, seta da grade vira junto)
  './js/lista-ordenavel.js',   // [346ª] lista ordenável (arrastar e soltar)
  './js/hud-metricas.js',   // [346ª] HUD de performance configurável + faixa de informações do 3D
  './js/adaptativo-prioridades.js',   // [346ª] campos adaptativos com prioridade, rodízio e novos campos
  './js/blocos-natureza.js',   // [346ª] blocos: Escavar/Aterrar no rodapé, acima do chão, materiais e natureza
  './js/subsolo-359.js',   // [359ª] escavar com o material saindo, tampa da areia, chão abaixo de zero na escavação, enterrados fora do desenho
  './js/ver-tudo-3d.js',   // [346ª] botão Ver tudo no cabeçalho do 3D
  './js/janelas-objeto.js',   // [346ª] Especificações/Histórico em janelas, ficha do dispositivo
  './js/malha-contagem-350.js',   // [350ª] faces, arestas, vértices e triângulos de cada objeto (ficha e apresentação da galeria)
  './js/busca-inteligente.js',   // [346ª] busca inteligente de rede (IP/MAC/máscara)
  './js/mira-vaos-porta-janela.js',   // [344ª] mira: o vão da porta/janela não é parede (paredes assadas) e a porta é testada pela malha de verdade
  './js/portas-359.js',   // [359ª] portas: ghost do tipo, posição entre as faces, trancas da Porta 16, prendedor de piso, abrir/fechar embutido
  './js/ghost-abertura-3d-359.js',   // [359ª] Modo Edição: ghost da porta/janela de verdade na parede apontada
  './js/mapa2d-360.js',   // [360ª] mapa 2D: sobrepostos (teclado, botões, lista), atalhos, setas nos campos, gizmo dos deltas, escavações/blocos no 2D, faces A/B de todas, A|B e ⇆, Trena, Fotos
  './js/objetos/estrutura-360.js',   // [360ª] patamar, escada, peitoril em graus, viga encostar, tesoura 1 água, telhado avulso
  './js/objetos/casa-360.js',   // [360ª] colchão, roupeiro (abrir/fechar, cabides, roupas, tipos), fruteiras, geladeira expositora, chuveiros
  './js/objetos/rua-360.js',   // [360ª] placas de trânsito (haste, semipórtico, pórtico) e grama em rolo/placas
  './js/objetos/adaptadores-360.js',   // [360ª] adaptadores (informática, elétrica, hidráulica) funcionais
  './js/objetos/telefonia-360.js',   // [360ª] PABX com mais ramais, telefones IP e o painel de cada telefone (DTMF)
  './js/objetos/aeronaves-360.js',   // [360ª] aeronaves
  './js/objetos/aeronaves-estudo-360.js',   // [360ª] modo estudo das aeronaves
  './js/noticias-360.js',   // [360ª] Diário do Catálogo: notícias
  './js/copiar-terreno-360.js',   // [360ª] copiar/colar com terreno + barra da ferramenta no 3D
  './js/shell-ocultar-361.js',   // [361ª] ocultar cabeçalho/rodapé (borda e botão ⇕)
  './js/notificacoes-361.js',   // [361ª] histórico de notificações
  './js/scripts-padrao-361.js',   // [361ª] Scripting.evitarAcaoPadrao e gatilho Ao interagir (E)
  './js/hit-formato-361.js',   // [361ª] hit test conforme o formato
  './js/mapa2d-361.js',   // [361ª] medidas nas réguas, grade alto contraste, rodapé, mover selecionados
  './js/camadas-estilo-361.js',   // [361ª] estilo das camadas e controle das escavações
  './js/painel-estavel-361.js',   // [361ª lote B] janelas de propriedades sem pular a rolagem
  './js/colar-aberturas-361.js',   // [361ª lote B] colar com portas e janelas (Ctrl+Shift+V)
  './js/parede-perfil-361.js',   // [361ª lote C] parede: editor do perfil (vértices, aberturas, janela à parte, orbs no 3D, linhas guia)
  './js/parede-361.js',   // [361ª lote C] parede: faces uma a uma, A|B no 3D, nomes no unir/soltar, linhas guia opcionais, alinhar
  './js/parede-fusao-361.js',   // [361ª lote C] fusão e desfusão de paredes
  './js/janelas-361.js',   // [361ª lote D] janelas: vidro em todas, folha fixa/que abre, veneziana 13, grade, editor da janela 16
  './js/macanetas-361.js',   // [361ª lote D] maçanetas: tipos, por lado e folha, rosetas, objeto Maçaneta, marcos sem z-fighting
  './js/mapa2d-zoom-361.js',   // [361ª lote E] 2D no zoom máximo: tracejado recortado na tela + quadro lento no gravador
  './js/estrutura-telhado-361.js',   // [361ª lote E] madeiras do telhado, estrutura da cobertura, Telha, Telhado, orbs da cumeeira, tijolos como textura
  './js/objetos/madeiras-361.js',   // [361ª, lote F] madeiras: 24 espécies na biblioteca, árvores, peças e modo estudo
  './js/objetos/objetos-361f.js',   // [361ª, lote F] prendedor, bandeja, forma, centrífuga, autoclave, cortina ao vento, motor trifásico, redução, eixo, hélice
  './js/objetos/fauna-361.js',   // [361ª, lote G] fauna e flora: animais filhote/adulto com vida própria, aves, insetos, aranhas e teias, flores
  './js/objetos/colmeia-formigueiro-361.js',   // [361ª, lote G] colmeia com o mundo por dentro, formigueiro com túneis, robôs abelha e formiga assumíveis
  './js/ocultos-processamento.js',   // [344ª] camadas ocultas: conferência do que sai do processamento + colisão lateral da parede oculta (só invisível) e mira (sem colisão)
  './js/janelas-ferramentas-3d.js',   // [344ª] apoio das ferramentas novas do Ver em 3D: botões em ➕ › Ferramentas e janelas flutuantes
  './js/modo-simples-3d.js',   // [344ª] 🧊 Modo simples no Ver em 3D (caixas, níveis, automático até 30 fps, Planta, Dispositivos) e 🧾 Campos dos dispositivos
  './js/dispositivos-3d.js',   // [349ª] 🖧 Dispositivos do próprio Ver em 3D: lista flutuante, ir até, destaque e ficha (mesmos dados do Modo simples)
  './js/mapa-como-esta.js',   // [347ª] mapa "como está" (peças do 3D) para a extensão e o Modo simples
  './js/mapas-servidor-348.js',   // [348ª] Mapa simples: escolher .json/.js e gravar direto na extensão; mapas do navegador e do servidor com selo e cópia
  './js/construtor-extensoes.js',   // [349ª] 🧩 Construtor de extensões: um botão gera os mapas e a configuração das extensões a partir do mapa aberto; nomes, passos, salas, especificação, institutos, botões e prévia
  './js/exportar-cena-3d.js',   // [344ª] 📦 Exportar cenário 3D (.glb ou .obj + .mtl): tudo, só o visível ou só uma aba
  './js/painel-depuracao.js',   // [344ª] 🐞 Painel de depuração (janela: quadro, mira, contagens, salas, controles por prédio) e o objeto 3D painel-depuracao
  './extensoes/extensao-znuny/visualizador.html', './extensoes/extensao-znuny/visualizador.css', './extensoes/extensao-znuny/js/visualizador-leve.js', './extensoes/extensao-znuny/js/painel-mapa.js', './extensoes/extensao-znuny/js/inventario-rede.js', './extensoes/extensao-znuny/js/guarda-dados.js',   // [342ª] visualizador leve (o "👁️ Ver" da janela Mapa simples abre esta página)
  './extensoes/extensao-znuny/mapas/if-navegavel.js', './extensoes/extensao-znuny/mapas/if-extremo.js', './extensoes/extensao-znuny/mapas/exemplo-dispositivos.js', './extensoes/extensao-znuny/mapas/if-completo.js',   /* [346ª] versão Completo */   // [342ª] mapas embutidos do visualizador leve
  './js/chuva-torrencial.js',   // [336ª] chuva torrencial na GPU (cortinas, respingos, abrigo por mapa de alturas)
  './js/chuva-3d.js',   // [345ª] chuva de temporal em 3D de verdade: gotas presas ao mundo também na altura, respingos onde e quando a gota cai, mesmo relógio, sem cortinas
  './js/objetos/od-copa-clima.js', './js/objetos/tambor-frontal.js', './js/objetos/od-eletrodomesticos.js', './js/objetos/od-eletro-casa.js', './js/objetos/od-iluminacao.js', './js/objetos/od-infra-diversos.js', './js/objetos/od-reentrancias.js', './js/objetos/od-postes.js', './js/objetos/od-veiculos.js', './js/objetos/od-carro-sistema.js', './js/objetos/od-oficina.js', './js/objetos/od-elementos-cena.js', './js/objetos/od-cidade.js', './js/objetos/od-predio.js', './js/objetos/od-vias.js', './js/objetos/od-destruicao.js', './js/objetos/od-tracado.js', './js/objetos/od-ferrovia.js', './js/objetos/od-transito.js', './js/objetos/od-estradas.js', './js/objetos/od-esgoto-urbano.js', './js/objetos/od-servicos.js', './js/objetos/od-terreno.js', './js/objetos/od-garagem.js', './js/objetos/od-passagem-nivel.js', './js/objetos/od-cidade-ascii.js', './js/objetos/od-fisica.js', './js/objetos/od-transporte.js', './js/objetos/od-onibus.js', './js/objetos/od-instalacoes.js', './js/objetos/od-edificio-modular.js', './js/core/SpyGlassesDebug.js', './js/objetos/od-predial-equip.js', './js/objetos/od-identidade.js', './js/objetos/od-arranha-ceu.js', './js/objetos/od-predio-runtime.js', './js/objetos/od-humanoide.js', './js/objetos/od-departamentos.js', './js/objetos/od-operadora.js', './js/objetos/asfalto-hifi.js', './js/objetos/od-tuneladora.js', './js/objetos/od-construtora-viaria.js', './js/objetos/od-passageiro-taxi.js', './js/objetos/od-mundo-procedural.js', './js/objetos/od-predios-estilo.js', './js/objetos/od-jornalismo.js', './js/objetos/od-robos-programas.js', './js/objetos/od-marginais-viarias.js', './js/objetos/od-estacionamento.js', './js/objetos/od-residencial.js', './js/objetos/kit-rede-real.js', './js/objetos/od-lavanderia.js', './js/objetos/od-lan-house.js', './js/tracado-cabecalho.js', './js/objetos/od-estruturas.js', './js/core/SearchEngineInterpreter.js', './js/core/TelecomManager.js', './js/core/Foco3D.js', './js/core/ChunkCulling.js', './js/core/InteriorCulling.js', './js/objetos/od-telecom.js', './js/os-simulators/system-phone/phone-os.js', './js/os-simulators/system-telephony/central-ui.js', './js/objetos/od-piano.js', './js/objetos/od-teatro.js', './js/objetos/od-paixao-cristo.js', './js/core/RelayComputerEngine.js', './js/objetos/od-computador-rele.js', './js/os-simulators/system-relay-pc/relay-pc-ui.js', './js/core/LibraryCatalog.js', './js/core/MuseumGuideAI.js', './js/objetos/od-museu.js', './js/objetos/od-biblioteca.js', './js/objetos/od-vidros.js', './js/objetos/od-civico.js', './js/objetos/od-torres-relogio.js', './js/objetos/od-escolas.js', './js/objetos/od-igrejas.js', './js/objetos/od-cemiterios.js', './js/objetos/od-arranha-ceu-compacto.js', './js/core/DebugSetores.js', './js/cotas-2d.js', './js/minimapa-3d.js', './js/voltar-celular.js', './js/objetos/od-pilar-projecoes.js', './js/objetos/od-viga-extras.js', './js/objetos/od-revestimento.js', './js/objetos/od-predio-configuravel.js', './js/objetos/od-perseguicao.js', './js/assador.js', './js/origem-objetos.js', './js/desempenho-setores.js', './js/residencia-chunks.js', './js/painel-quadro.js', './js/janelas-livres.js', './js/importar-arrastando.js', './js/doc-otimizacao.js', './js/lil-gui-compat.js', './js/outliner.js', './js/setores-debug.js', './js/debug-visao-corte.js', './js/debug-barra.js', './js/debug-visao-corte-2d.js', './js/reproducao-3d.js', './js/filme-construcao.js', './js/construcao-mapa-pronto.js', './js/demonstracoes.js', './js/cinema-tour.js', './js/cinema-diretor-timeline.js', './js/cinema-render-video.js', './js/animacao-filme.js', './js/trilho-editor.js', './js/objetos/od-campus-if.js', './js/objetos/od-usinas.js', './js/objetos/od-transmissao.js', './js/objetos/od-rede-eletrica.js', './js/objetos/od-transformador-poste.js', './js/objetos/od-setores.js', './js/objetos/od-megatorre.js', './js/objetos/od-usinas-interior.js', './js/gancho.js',       // [188ª] NOVO -- copa, eletrodomésticos e clima
  './js/assar-automatico.js',   // [341ª] assar automático (padrão ligado)
  './js/assado-vivo-359.js',   // [359ª] peça refeita/animada sai do assado na hora (sem duplicata nem objeto parado)
  './assets/pesquisas/pesquisa-objetos-detalhados.md',   // [186ª] NOVO -- pesquisa de medidas   // [184ª] NOVO -- ícone animado de gravação nos cabeçalhos
  './js/utils.js',
  './js/segundo-plano.js',   // [349ª] sistemas em segundo plano: lista e desligar (1º script do index.html)
  './js/audio-compartilhado-354.js',   // [354ª] um AudioContext para o app inteiro (o 1º clique abria até 21 contextos de som — travada no Windows)
  './js/modulehost.js',
  './js/flip.js',
  './js/botoeslayout.js',
  './js/camcontrol3d.js',
  './js/eventlog.js',
  './js/icons.js',
  './js/objimport.js',
  './js/devicefingerprint.js',
  './js/session.js',
  './js/geo.js',
  './js/perf.js',
  './js/history.js',
  './js/historico-compacto.js',   // [341ª] instantâneos compactos do mapa para o histórico (elementos iguais compartilhados)
  './js/avatar.js',
  './js/barcode.js',
  './js/libloader.js',
  './js/mapping.js',
  './js/vaos-paredes-sobrepostas.js',   // [341ª] vão de porta/janela também nas paredes sobrepostas
  './js/objecttypes/object-type-registry.js',
  './js/objecttypes/camera.js',
  './js/organizeview.js',
  './js/organizar-352.js',   // [352ª] Organizar: cabeçalho enxuto + gaveta lateral, Grade por padrão, arrastar/pinça no celular com cadeado
  './js/automation.js',   // [26/09/2026] NOVO -- Módulo de Automação e Scripts globais (window.AutomationManager)
  './js/cena-api.js',   // [216ª] Cena/UI: script em todo objeto
  './js/titulo-script.js',   // [216ª] títulos com linha de script
  './js/ambientephotos.js',
  './js/ambientephotos-extras.js',   // [284ª] Mapa → Fotos: nome do mapa, Texto e Desenho nas fotos, destaque verde da miniatura
  './js/arrastar-rolagem.js',   // [284ª] clicar e arrastar (mouse) para rolar linhas de botões com sobra
  './js/bordas-rolagem.js',   // [327ª] degradê esbranquiçado nas bordas de qualquer barra/menu de botões que rola (horizontal e vertical), genérico
  './js/titulo-mapa.js',   // [285ª] nome do mapa ativo no cabeçalho da Visualização 3D
  './js/model3dloader.js',
  './js/objmeshsource.js',
  './js/objectassets.js',
  './js/engine3d-profiles.js',
  './js/objcategorias.js',
  './js/novosobjetos.js',
  './assets/modelos/js/_novos-objetos.js',
  './js/rack-modular.js',
  './js/rack-cable-routing.js',
  './js/wifi-signal.js',
  './js/radio-wave-raytracer.js',
  './js/wifi-signal-avancado.js',
  './js/rede-passiva.js',
  './js/rede-docs.js',
  './js/railing-docs.js',   // [04/10/2026, 140ª] documentação do Corrimão
  './js/ap-docs.js',   // [25/09/2026] NOVO -- documentação do Access Point (faltava no pré-cache)
  './js/scripts-docs.js',   // [27/09/2026] NOVO -- documentação do painel Scripts (parser/API)
  './js/core/ScriptSandboxEngine.js', './js/core/AppRuntimeAPI.js', './js/console-scripts.js',   // [253ª] API de scripts window.app (estilo bpy) + executor protegido + Console de scripts
  './js/os-simulators/app-office-core/OfficeCore.js', './js/os-simulators/app-office-core/OfficeTextureEngine.js', './js/os-simulators/app-doc-writer/DocWriter.js', './js/os-simulators/app-sheet-calc/SheetCalc.js', './js/os-simulators/app-office-core/EditorConteudo.js', './js/os-simulators/app-office-core/OfficeSuite.js',   // [253ª] suíte de escritório (texto, planilha, placas, textura)
  './js/os-simulators/app-sheet-calc/planilha-funcoes-350.js', './js/os-simulators/app-office-core/arquivos-dialogo-350.js', './js/os-simulators/app-office-core/escritorio-apps-350.js',   // [350ª] fórmulas + ajuda da Planilha, janela de arquivos do SO, programas separados
  './js/personagem-mapa.js',   // [26/09/2026] NOVO -- personagem guardado junto com cada mapa
  './js/rede-equip.js',
  './js/rede-storage-energia.js',
  './js/patch-cord.js',
  './js/engine3d.js', './js/scene-streamer.js',
  './js/engine3d-rede-mesh.js',
  './js/modeler/modeler-font.js',
  './js/objecttypes/texto3d.js',
  './js/texto3d-cruz.js',
  './js/polybool2d.js',
  './js/objecttypes/piso-custom.js',
  './js/objetos/pisos-referencia.js',   // [263ª]
  './js/pisos-industriais-359.js',   // [359ª] pisos industriais (texturas) e tetos: tipos novos + ação do tempo
  './js/pisos-texturas-354.js',   // [354ª] lote E: ajuste da textura do Piso (deslocar, escala, girar, inclinar, contínuo entre pisos), desenho de referência e Inverter, materiais da lajota 30/60 e a Cor de preenchimento no 3D
  './js/objetos/revestimento-carpete.js',   // [278ª] carpete no pilar/viga
  './js/objecttypes/teto-custom.js',
  './js/objecttypes/telha-custom.js',
  './js/objecttypes/automated-railing.js',
  './js/objecttypes/railing-models.js',
  './js/objecttypes/custom-railing.js',
  './js/railing-draw.js',
  './js/railing-postes.js',   // [306ª] postes do corrimão um a um
  // [04/10/2026, 147ª rodada] CableTraySystem (eletrocalhas, perfilados, canaletas)
  './js/cabletray/ct-kernel.js',
  './js/cabletray/ct-catalog.js',
  './js/cabletray/ct-pieces.js',
  './js/cabletray/ct-route.js',
  './js/cabletray/ct-tubos.js',   // [149ª rodada]
  './js/cabletray/ct-types.js',
  './js/eletrica/el-nucleo.js',   // [151ª rodada]
  './js/eletrica/el-app.js',
  './js/eletrica/el-ui.js',
  './js/eletrica/el-dispositivos.js',   // [153ª rodada]
  './js/eletrica/el-destaque.js',   // [214ª]
  './js/core/NetworkManager.js',   // [155ª rodada] rede lógica, terminal, impressoras e servidor de impressão
  './js/core/TerminalEngine.js',
  './js/core/PrinterEngine.js',
  './js/core/PrintServerManager.js',
  './js/os-simulators/system-printer/script.js',
  './js/os-simulators/os-comum.js',   // [155ª rodada] sistemas simulados do "Acessar o PC"
  './js/os-simulators/os-comum.css',
  './js/os-simulators/system-win/style.css',
  './js/os-simulators/system-win/script.js',
  './js/os-simulators/system-unix/style.css',
  './js/os-simulators/system-unix/script.js',
  './js/os-simulators/system-mac/style.css',
  './js/os-simulators/system-mac/script.js',
  './js/pc/pc-catalogo.js',   // [152ª rodada] simulador de PC (refeito do zero)
  './js/pc/pc-sistema.js',
  './js/pc/pc-gabinete-preto.js',   // [263ª]
  './js/pc/pc-gabinete-galvanizado.js', './js/pc/pc-plugues-detalhados.js',   // [296ª] minitorre de laboratório, detalhes de chapa, plugues detalhados
  './js/pc/pc-conexoes-sata.js',   // [299ª] conectores SATA (receptáculo e plugue)
  './js/pc/pc-dsub-formas.js',   // [300ª] D-sub com os cantos arredondados (VGA, DB-25, RS-232)
  './js/titulos-opcoes-seletores.js', './js/config3d-relacoes-corte.js', './js/simulador-corte-3d.js',   // [300ª] titles das opções, relações do corte, simulador do corte
  './js/config-dependencias.js',   // [324ª] opções dependentes esmaecidas e desabilitadas (Configurações 2D/3D)
  './js/config-resolucao-desenho.js',   // [324ª] desenho intuitivo da resolução de renderização (monitor com pixels)
  './js/selo-resolucao-3d.js',   // [341ª] selo da resolução atual do 3D
  './js/pc/pc-3d.js', './js/pc/pc-pecas-detalhe.js', './js/pc/pc-memorias-detalhadas.js',
  './js/otimizacao-hibrida-350.js',   // [350ª] otimização híbrida: caixa impostora/malha reduzida longe, detalhado perto, lotes por sala (InstancedMesh), controle de LOD
  './lib/meshopt_simplifier.global.js',   // [351ª] meshoptimizer (o simplificador do SimplifyModifier do three.js r187), sem módulo
  './js/lod-objetos-351.js',   // [351ª] nível de detalhe por tipo: os simplificados nascem leves (Leve/Médio/Silhueta/Blocos/Caixa) e detalham perto, dentro, editando ou ao clicar
  './js/ajustes-351.js',   // [351ª] janelas sempre por cima, exportar no 2D, documentação primeiro
  './js/desempenho-auto-352.js',   // [352ª] padrão priorizar o fps + teste de hardware na 1ª execução (guardado no IndexedDB)
  './js/leve-353.js',   // [353ª] Modo leve do Ver em 3D para mapas grandes (10 m, caixas fora do anel, scripts só perto, protótipos) + 🎥 Medir
  './js/correcoes-354a.js',   // [354ª] lote A: E nas portas/janelas com Script, duplo clique com o alvo da mira, seleção do 2D destravável
  './js/correcoes-354b.js',   // [354ª] lote B: foco ao soltar, janela Deslocar seleção, Texto (clique justo, quebra de linha), A|B no cabeçalho, objetos sobrepostos (Alt+roda), arraste do selecionado
  './js/texto-gizmo-358.js',   // [358ª] Texto: o gizmo estica as letras ou só define a caixa da quebra de linha; Desesticar
  './js/fotos-editar-354.js',   // [354ª] Fotos: Editar medida/traço/texto, Mover e Editar orb
  './js/bancos-indexeddb-354.js',   // [354ª] lote C: janela 🗄️ Bancos do app (IndexedDB), reimportar mapas excluídos, lista de mapas viva com contagem, Última consulta do mapa
  './js/desempenho-rapido-354.js',   // [354ª] lote D: janela ⚡ Desempenho rápida no Ver em 3D (cartões do Customizado + seções recolhíveis)
  './js/pc/pc-placa-mae-detalhada.js',   // [340ª] placa-mãe detalhada (serigrafia, conectores internos, SATA, M.2, bateria, Wi-Fi), ventoinhas com pás curvas e o que é isto na mira
  './js/pc/pc-perifericos.js',   // [155ª rodada]
  './js/pc/pc-impressora.js',
  './js/pc/pc-ui.js',
  './js/pc/mini-pc-357.js',   // [357ª] mini PC Tiny (3D, portas) e a fonte externa
  './js/pc/pc-imersao.js',   // [155ª rodada]
  './js/pc/pc-optico.js',   // [273ª] unidade óptica (CD/DVD)
  // [161ª+] módulos novos
  './js/core/InfraUI.js',   // [161ª rodada] prompts 12, 13, 14 e 17: tempo e clima, bandeira com vento, etiquetas autoadesivas, insetos
  './js/core/TimeManager.js',
  './js/core/WeatherEnvironmentSystem.js',
  './js/core/EnvironmentTimeSystem.js',
  './js/shaders/FlagShader.js',
  './js/objecttypes/bandeira.js',
  './js/core/LabelManager.js',
  './js/core/InsectSwarmSystem.js',
  './js/core/InfraRede.js',   // [162ª rodada] prompts 15, 16, 9 e 10: rede de proteção, CFTV, alarme, controle de acesso, cancela e LPR
  './js/objecttypes/seguranca.js',
  './js/core/CameraEngine.js',
  './js/core/SecurityManager.js',
  './js/core/GateManager.js',
  './js/os-simulators/system-cftv/gate-control.js',
  './js/os-simulators/system-cftv/script.js',
  './js/core/HVACSystem.js',   // [163ª] infraestrutura predial: HVAC, energia/no-break/FP, DNS-NAS-firewall, orçamento, chamados
  './js/core/PowerContinuity.js',
  './js/core/NetServices.js',
  './js/core/BudgetManager.js',
  './js/core/TroubleshootingEngine.js',
  './js/data/BandeirasPaises.js',   // [165ª] bandeiras dos 197 países (desenho vetorial + SVG do Wikimedia Commons sob demanda)
  './js/data/BandeirasSVG.js',   // [165ª] SVGs do Wikimedia Commons (≈ 1,9 MB) — sem <script> no index: carregado sob demanda por BandeirasPaises
  './js/os-simulators/os-css.js',   // [166ª] PC: estilos dos sistemas embutidos, sessões vivas/boot com escolha do sistema e programas novos (arquivos, documentos, planilhas, navegador)
  './js/pc/pc-sessao.js',
  './js/pc/tela-pc-350.js',   // [350ª] tela PC (computador simulado sem gabinete)
  './js/os-simulators/os-apps.js', './js/os-simulators/os-anotador.js',
  './js/core/AudioSynthesizer.js',   // [168ª] som unificado: síntese procedural (Web Audio) e áudio espacial (THREE.PositionalAudio)
  './js/core/AudioManager.js',
  './js/core/AmbienteMusical.js',   // [227ª] música de fundo + sons do lugar
  './vendor/ruidario/sfxr.js',
  './vendor/ruidario/audiokit.js',
  './vendor/ruidario/ruidario-docs.js',
  './vendor/ruidario/ruidario-ui.js',
  './vendor/ruidario/index.html',
  './js/core/FriendlyCompanionNPC.js',   // [169ª] mascote assistente (Ovelha e Urso de pelúcia)
  './js/mascote-superficies-ia.js',   // [345ª] mascotes andam nas superfícies de verdade (pisos, lajes, degraus, objetos baixos; gravidade; não atravessam móveis altos) + comportamento por mascote
  './js/mascote-banheiro-357.js',   // [357ª] mascotes vão ao banheiro (porta, jornal do catálogo, vaso, descarga, pia) + objeto Jornal
  './js/mascote-358.js',   // [358ª] mascote sem órbita perto do alvo e com vigia de progresso (não fica girando/marchando no lugar)
  './js/core/LargeMapSystem.js',   // [170ª] mapas extensos (quadtree, origem flutuante, memória, hibernação, blocos no IndexedDB)
  './js/core/TextMapComum.js',   // [171ª] mapas em texto: base comum
  './js/mapa-txt-correspondencia.js',   // [315ª] janela de correspondência mapa em texto ↔ planta 2D/3D
  './js/core/TextDataBridge.js',   // [171ª] mapa em texto com tags
  './js/core/ASCIIMapParser.js',   // [171ª] planta desenhada em ASCII
  './js/objecttypes/projetor.js',   // [172ª] projetor multimídia (mesa ou teto)
  './js/objecttypes/projetor-controle-350.js',   // [350ª] projetor funcionando (imagem na parede/tela, menu, entradas) e controle remoto detalhado
  './js/objecttypes/tela-projecao-350.js',   // [350ª] tela de projeção retrátil de parede (estojo, tela, barra; E abaixa/recolhe)
  './js/core/NavegacaoAndares.js',   // [172ª] grafo de navegação entre andares
  './js/core/CommercialClockSystem.js',   // [173ª] relógios comerciais (analógicos, LED 7 segmentos, ponto)
  './js/objecttypes/porta-metal.js',   // [174ª] portas de metal amarelas
  './js/objecttypes/porta-opcionais.js',   // [223ª] postigo e bandeira opcionais
  './js/objecttypes/porta-mola.js',   // [229ª] braço de mola aérea e calço de porta
  './js/objecttypes/portas-reais.js',   // [220ª] portas medidas e de divisória
  './js/objecttypes/janelas-maximar.js',   // [228ª] janelas maxim-ar
  './js/janelas-folhas-moveis.js',   // [333ª] janelas: folhas que abrem e fecham, bandeira, grade, cor, molduras e tipos novos
  './js/janelas-359.js',   // [359ª] janelas: veneziana de alumínio, vidro canelado, vidro liso fosco e folhas empilhadas na vertical
  './js/janela-bandeiras-360.js',   // [360ª] janela de várias bandeiras com ar-condicionado de janela e mãos-francesas
  './js/texturas-360.js',   // [360ª] texturas roladas (cabelo de anjo, travertino, projetada), tinta, clarear/escurecer, ação do tempo, ajuste nas 6 faces
  './js/janelas-bascula-mecanismo.js',   // [335ª] mecanismo de báscula, basculante alta com lado escolhido, modo estudo
  './js/janelas-partes.js',   // [348ª] janelas com partes de tamanhos e tipos próprios (janela 10 e janela 6), alumínio frisado, papel, contorno de madeira
  './js/objecttypes/banco-praca.js',   // [174ª] banco de praça
  './js/objetos/od-vaso-detalhado.js',   // [223ª] vaso sanitário detalhado
  './js/objetos/od-estrutura-concreto.js',   // [223ª] viga-calha, abóbada de berço, viga-parapeito
  './js/peitoril-359.js',   // [359ª] peitoril: destaque da parte em edição, corte numa janelinha, recorte das pontas e quina arredondada
  './js/objetos/od-piso-patamares.js',   // [264ª] piso em patamares (arquibancada)
  './js/objetos/od-cobertura-translucida.js',   // [252ª] cobertura translúcida (fibra de vidro, domus, alveolar)
  './js/core/BathroomSanitarySystem.js',   // [175ª] banheiros (peças sanitárias, ralos, consumíveis)
  './js/core/UndergroundSewageSystem.js',   // [176ª] esgoto subterrâneo
  './js/core/CustomMirrorSystem.js',   // [177ª] espelhos
  './js/core/MaterialLibrary.js',   // [180ª] alumínio PBR
  // /[161ª+]
  './js/cabletray/ct-draw.js',
  './js/map2d-depth-renderer.js',
  './js/piso-custom-edit.js',
  './js/modeler/modeler-mesh.js',
  './js/texto-simbolos-354.js',   // [354ª] símbolos no Texto (✓ ✔ ✅ 🙈 🙉 🙊 👋 ✋ 🖐 🤚) com poucos polígonos
  './js/modeler/modeler-gizmo.js',
  './js/modeler/modeler-render.js',
  './js/modeler/modeler-input.js',
  './js/modeler/modeler-ui.js',
  './js/modeler/modeler-core.js',
  './js/email.js',
  './js/autosave.js',
  './js/sync.js',
  './js/autoexport.js',
  './js/serverprefs.js',
  './js/servidor-app.js',   // [322ª] app rodando por servidor: info da rede, mapas e fotos guardados na pasta storage/ (só o que mudou), restaurar da pasta
  './js/p2p.js',
  './js/localbackup.js',
  './js/storagestatus.js',
  './js/table.js',
  './js/flashcards.js',
  './js/capture.js',
  './js/mapconfig.js',
  './js/mapselection.js',
  './js/mapview.js',
  './js/core/PainelHistorico.js',
  './js/mapview-camadas.js',   // [01/10/2026] NOVO -- janela Camadas extraída de mapview.js
  './js/mapa2d-utilidades.js',   // [255ª] duplicados, nomes na grade, ΔX/ΔY no rodapé
  './js/mapa2d-sem-salto.js',   // [348ª] o desenho do 2D não salta quando o rodapé da grade muda de altura
  './js/preservar-2d.js',   // [350ª] galeria e Camadas intactas ao voltar do 3D; vista do 2D gravada para o recarregar
  './js/janelas-modo-2d.js',   // [348ª] janelas que voltam ao entrar no Modo Desenho do 2D (configurável)
  './js/celular-348.js',   // [348ª] celular: 3D sem botões amontoados, ℹ️ (F8), modo e Ver em 3D à vista, pinça no Modo Desenho com trava, layout Simples do 2D
  './js/cabecalho-estavel-357.js',   // [357ª] cabeçalho 2D/3D: botões aparecem já nas posições finais
  './js/cabecalho-imediato-359.js',   // [359ª] cabeçalho 2D/3D: botões de cara nas posições finais (moldes) + opção em ⚙️2D/⚙️3D
  './js/campos-cor-359.js',   // [359ª] campos de cor: ↺ De fábrica, ⧉ Copiar e 📋 Colar
  './js/mapa2d-reedicao-segura.js',   // [294ª] reedição segura (gizmo) ao gravar/abrir outra janela
  './js/mapa2d-desempenho.js',   // [260ª] 2D com milhares de objetos
  './js/barras-editor-2d.js',   // [335ª] editor do cabeçalho e do rodapé do mapa 2D
  './js/mapa2d-geometria-gigante.js',   // [329ª] retângulos gigantes do 2D recortados na tela (zoom perto de 6400% sem travar: perna da viga-parapeito, ghosts)
  './js/empilhar-ao-mover.js',   // [324ª] empilhar ao mover: opção global (todos / só os tipos marcados / desativado)
  './js/mover-junto-sem-empilhar.js',   // [347ª] Mover tudo junto sem empilhar (durante e logo depois)
  './js/porta-cor-unica.js',   // [347ª] porta: um campo só de cor da folha + De fábrica
  './js/teclas-presas.js',   // [347ª] nenhuma tecla presa no 3D (iframe, foco, Esc)
  './js/bandejas-3d.js',   // [347ª] bandejas de botões do 3D (cabeçalho ↔ Ferramentas, ordem, seção)
  './js/segurar-arrastar.js',   // [347ª] segurar um botão e arrastá-lo como cartão entre o cabeçalho do 3D e as Ferramentas
  './js/planta-3d.js',   // [347ª] botão Planta (vista de cima com corte) no 3D
  './js/mostrar-tipos-3d.js',   // [348ª] 👁️ Mostrar: exibir/ocultar tipos de peças no 3D, como na extensão
  './js/marcas-3d.js',   // [349ª] marcas de tamanho fixo na tela presas a pontos do cenário (destaque de dispositivo, raio dos andares)
  './js/planta-janela-3d.js',   // [349ª] janela de controles da Planta: andares (Config. 2D ou raio vertical), giro, zoom, renderização especial, Mostrar
  './js/transicao-cena.js',   // [347ª] remontar a cena sem tranco: juntar pedidos, quadro congelado que esmaece, shaders compilados em segundo plano
  './js/medidas-profundidade.js',   // [347ª] medidas escondidas pela profundidade da GPU
  './js/exportar-mapa-inteiro.js',   // [347ª] exportar o mapa inteiro (abas/pastas/camadas/seleção) para Blender e CAD
  './js/camadas-trava.js',   // [224ª] camada bloqueada não aceita alterações
  './js/camadas/GridMatrixParser.js',   // [227ª] grade com mesclas
  './js/camadas/LayerTree.js',   // [227ª] árvore de camadas
  './js/camadas/GroupLayerSettings.js',   // [227ª] janela do grupo
  './js/camadas/LayerPanelManager.js',   // [227ª] painel de camadas
  './js/camadas/camadas-estrutura.js',   // [284ª] foco/copiar-colar de camada, pasta e aba; bloquear tudo; mover tudo junto
  './js/mover-tudo-junto.js',   // [313ª] "Mover tudo junto": faixa de aviso 2D/3D, seleção imediata, painel do 3D
  './js/ao-abrir-painel.js',   // [332ª] acréscimos das janelas de propriedades na hora em que a janela aparece
  './js/edicao-3d-selecao.js',   // [329ª] Ver em 3D: submodo 🎯 Selecionar pela mira + copiar/colar/recortar/excluir (barra e Ctrl+C/V/X/Del); botão Copiar no topo das janelas de propriedades
  './js/destaque-nao-verificado.js',   // [330ª] caixa 🚩 Não verificado nas propriedades (destaque vermelho no 2D)
  './js/portas-duas-folhas.js',   // [330ª] duplo clique na folha certa das portas de 2 folhas
  './js/parede-faces-ab-grade.js',   // [330ª] face A e face B da parede na grade (e no ghost)
  './js/paredes-359.js',   // [359ª] parede: topo inclinado, aberturas (como no Pilar) e face A/B no 3D
  './js/parede-360.js',   // [360ª] paredes: união só explícita, faces individuais, 4 pontos
  './js/portas-marco-cor.js',   // [331ª] marco das portas (medidas, tom, posição da folha) e peças soltas das aberturas
  './js/porta-abertura-angulo.js',   // [334ª] porta: ângulo máximo, abertura deslizante e script de abrir/fechar
  './js/portas-macaneta-grade.js',   // [334ª] portas: maçaneta (tipos/sem/furo do trinco), acabamento de madeira com cor, Porta 19 de grade
  './js/portas-furos-reais.js',   // [341ª] furos de verdade na folha (sem maçaneta / sem trinco)
  './js/portas-marco-folha-vao.js',   // [335ª] portas: trocar/ligar marco, folha e folga, vão = marco, mais detalhe no 2D
  './js/portas-aparencia-sem-refazer-parede.js',   // [341ª] mudar a aparência da porta sem refazer a parede
  './js/portas-planta-2d-do-3d.js',   // [341ª] desenho 2D das portas tirado do próprio 3D
  './js/portas-janelas-354.js',   // [354ª] lote F: Unir à parede sempre à mão (e escolhendo a parede), porta/janela solta quando a parede some, marco em U das portas, marco das janelas
  './js/ocultos-colisao.js',   // [331ª] ocultos: só invisíveis ou invisíveis e sem colisão
  './js/workspace-mapa-3d.js',   // [332ª] Workspace: o Ver em 3D acompanha a troca de mapa
  './js/personagem-sincronia-2d-3d.js',   // [333ª] personagem: 2D → 3D e 3D → 2D (controles no cabeçalho do 2D)
  './js/historico-adicoes-3d.js',   // [334ª] adições no Ver em 3D entram no histórico (Ctrl+Z / Ctrl+Y)
  './js/parede-dividir.js',   // [332ª] vértice no meio da parede: articulação ou divisão
  './js/parede-medida-ao-arrastar.js',   // [334ª] medida da parede enquanto se arrasta um vértice
  './js/camadas-arrastar-rolar.js',   // [329ª] janela Camadas: botão ✋/↕️ — arrastar reposiciona as camadas ou rola a lista
  './js/apoio-laje-3d.js',   // [314ª] alinhamento automático ao piso no 3D (Box3 + TWEEN, modo todos/lista)
  './js/parede-pontas.js',   // [284ª] parede: arrastar as pontas no 2D e seção Posição na janela
  './js/perpendicular.js',   // [285ª] Trena/Traço guia: perpendicular com prolongamentos, modos, limite e símbolo de ângulo reto
  './js/silhueta.js',   // [285ª] destaque por silhueta pontilhada (pós-processamento na GPU) e composer × renderer
  './js/tela-espera.js',   // [285ª] tela de espera cinematográfica (takes em órbita, troca de mapas, protetor de tela)
  './js/altura-y.js',   // [286ª] mapa 2D: PageUp/PageDown sobem/descem a seleção (eixo Y); "↕ Altura (Y)" no Mover tudo junto
  './js/colar-imediato.js',   // [286ª] colar um valor num campo das propriedades aplica na hora
  './js/ui-ajustes.js',   // [286ª] janela da porta sem espaços vazios; valor da medida junto do cursor quando sai da tela
  './js/agrupar.js',   // [286ª] agrupar / desagrupar objetos (Ctrl+G / Ctrl+Shift+G)
  './js/editor-texturas.js',   // [286ª] editor de texturas procedurais (ruído, Perlin, padrões, cores, vidro, sombras)
  './js/bandeja-lateral.js',   // [287ª] bandeja lateral direita do 2D: à frente, rolagem com degradê, cabe na parte visível
  './js/camadas-selecao.js',   // [287ª] Camadas: selecionar todos os objetos da aba/pasta/camada
  './js/grupos-3d.js',   // [287ª] grupos no 3D (destaque de todos os membros, cartão do grupo, Alt = um objeto)
  './js/clipboard-abas.js',   // [288ª] copiar e colar entre abas/navegadores (área de transferência + localStorage)
  './js/clipboard-estrutura-abas.js',   // [324ª] copiar/colar entre abas do navegador: camada, pasta, aba (com tudo dentro) e cópias grandes (imagens)
  './js/personagem-recarga.js',   // [288ª] personagem volta para onde estava depois de recarregar
  './js/medida-extras.js',   // [288ª] Medida: imagens no hover e descrição visível
  './js/rotulos3d.js',   // [289ª] medidas do 3D desenhadas na cena (sprites WebGL), não mais HTML/CSS
  './js/piso-recortes.js',   // [289ª] Piso: lista dos recortes na janela de propriedades
  './js/bezier-editor.js',   // [289ª] janela Curva Bézier (Cúpula de fechamento e Coberturas em arco)
  './js/piso-regioes.js',   // [290ª] Piso: regiões com outra textura e contorno de concreto em volta dos pilares
  './js/piso-volumes.js',   // [291ª] Piso: volumes de recorte (cilindro, esfera, cone, pirâmide, caixa) com orientação e ghost
  './js/desempenho.js',   // [292ª] aquecedor de shaders/texturas, medidas distantes, neblina no limite
  './js/oclusao-cena.js',   // [293ª] oclusão das paredes
  './js/shaders-cenario.js',   // [293ª] shaders simples/mínimos
  './js/parede-vinculos.js',   // [288ª] parede: ligações de vértice/aresta, desconectar, atrações, hover
  './js/parede-uniao.js',   // [326ª] paredes: pontas no mesmo x/z só se unem na mesma camada/andar/altura (ou por escolha), pergunta ao unir, desunir/unir no cabeçalho
  './js/parede-vertices.js',   // [326ª] paredes: botão ◉ Vértices no cabeçalho do 2D (bolinhas e área de clique das pontas)
  './js/parede-faces.js',   // [326ª] parede: material e cor próprios na face B (3D por face)
  './js/parede-pintura-357.js',   // [357ª] parede: a cor como pintura por cima da textura ou só a cor
  './js/otimizador-fps.js',   // [227ª] otimizador de FPS
  './js/interagir-objeto.js',   // [224ª] botão Interagir
  './js/fusao-objetos.js',   // [225ª] fundir/desfundir objetos
  './js/sem-texturas.js',   // [227ª] desligar texturas
  './js/lowpoly.js',   // [228ª] low poly
  './js/texturas/tijolo-laminado-tex.js',   // [227ª] textura tijolo laminado
  './js/photogrid.js',
  './js/view3d.js', './js/building-baking.js',
  './js/view3d-rede.js',
  './js/interacao.js',
  './js/mira-precisa-partes.js',   // [335ª] mira precisa: regra para partes interagíveis próximas, contorno da peça mirada, tomadas da Mesa 3
  './js/sessao-gravador.js',
  './js/atualizacao-incremental-3d.js',   // [296ª] refazer só o que mudou
  './js/render-realista.js',   // [296ª] render super-realista progressivo (path tracing em blocos)
  './js/camadas-3d.js',
  './js/hud-3d.js',
  './js/objdocs-dados.js', './js/objdocs.js',   // [208ª] documentação dos objetos
  './js/botao-documentacao.js',   // [314ª] botão 📖 Documentação em toda janela de propriedades (2D e cartões do 3D)
  './js/exportar-objeto.js',   // [322ª] 📤 Exportar objeto: .json do app (reconhecido na importação), .glb/.gltf, .obj+.mtl, .stl, .ply, .dae
  './js/doc-app-dados.js', './js/doc-app-inventario.js', './js/doc-app.js',   // [267ª] documentação do app e apresentação
  './js/pdf-352.js',   // [352ª] PDF (jsPDF): documentação em PDF, programa 📕 PDF do Escritório e app 📕 PDF dos PCs
  './js/doc-app-dicas.js',   // [348ª] Documentação: destaque do índice ao rolar, índice de largura fixa e ⭐ Dicas personalizadas
  './js/doc-app-lista-personalizada.js',   // [338ª] lista personalizada da documentação (escolher na tela, apresentar, copiar, baixar)
  './js/metro/metro-dados.js', './js/metro/metro-rede.js', './js/metro/metro-sim.js', './js/metro/metro-3d-pecas.js', './js/metro/metro-3d.js', './js/metro/metro-mapa.js', './js/objetos/od-empresa-metro.js',   // [268ª] simulador de metrô
  './js/modelos3d.js',
  './js/search.js',
  './js/verlistasimples.js',
  './js/exportdeps.js',
  './js/settings.js',
  './js/unify.js',
  './js/app.js',
  './js/steprecorder.js',   // [63ª] gravador de passos (step events)
  './js/cards/cards.css',
  './js/cards/object-card.js',
  './js/cards/foto-pin-card.js',
  './js/cards/tijolo-aglomerado-card.js',
  './js/cards/orphan-patrimonio-card.js',
  './js/cards/confirm-card.js',
  './js/cards/importar-objeto-card.js',
  './js/cards/object-panel-card.js',
  // [184ª] arquivos que o index.html carrega mas estavam fora do precache (o app abria offline só depois de visitar cada tela uma vez)
  './js/audio.js',
  './js/relogio-mundo.js',
  './js/windowmanager.js',
  './js/sceneobjects.js',
  './js/scripting.js',
  './js/components.js', './js/script-sandbox.js',
  './js/objectstandard.js',
  './js/cardsystem.js',
  './js/cards/changelog-card.js',
  './js/cards/download-app-card.js',
  './js/cards/map-panel-cards.js',
  './js/cards/map-dynamic-cards.js',
  './js/geradores-salas.js',
  './js/tijolos.js',
  './js/objecttypes/mesa.js',
  './js/objecttypes/pilar.js',
  './js/objecttypes/cadeira.js',
  './js/objecttypes/rack.js',
  './js/objecttypes/eletrocalha.js',
  './js/objecttypes/eletroduto.js',
  './js/objecttypes/canaleta.js',
  './js/objecttypes/leito.js',
  './js/objecttypes/rede-equip.js',
  './js/objecttypes/planta.js',
  './js/objecttypes/luminaria.js',
  './js/objecttypes/poste.js',
  './js/objecttypes/escada.js',
  './js/objecttypes/escada-acabamentos.js',   // [297ª] escada: texturas do Piso e guias visuais
  './js/objecttypes/mostrador-canvas.js',
  './js/objecttypes/relogio.js',
  './js/objecttypes/quadro-mesa.js',
  './js/objecttypes/folha-atlas.js',
  './js/objecttypes/folha-papel.js',
  './js/objecttypes/luminaria-mesa.js',
  './js/objecttypes/teto-gesso.js',
  './js/objecttypes/carro.js',
  './js/objecttypes/imagem.js',
  './js/objecttypes/objimport.js',
  './js/objecttypes/porta.js',
  './js/objecttypes/janela.js',
  './js/objecttypes/robo-copa.js',
  './js/objecttypes/robo-limpeza.js',
  './js/objecttypes/robo-recepcionista.js',
  './js/objecttypes/poltrona.js',
  './js/objecttypes/armario.js',
  './js/objecttypes/arquivo.js',
  './js/objecttypes/estante.js',
  './js/objecttypes/quadro.js',
  './js/objecttypes/quadro-parede.js',
  './js/objecttypes/geladeira.js',
  './js/objecttypes/ar-condicionado.js',
  './js/objecttypes/gabinete.js',
  './js/objecttypes/monitor.js',
  './js/objecttypes/notebook.js',
  './js/objecttypes/impressora.js',
  './js/objecttypes/switch.js',
  './js/objecttypes/estabilizador.js',
  './js/objecttypes/teclado.js',
  './js/objecttypes/mouse.js',
  './js/objecttypes/telefone.js',
  './js/objecttypes/grampeador.js',
  './js/objecttypes/caixa-som.js',
  './js/objecttypes/calculadora.js',
  './js/objecttypes/ventilador.js',
  './js/objecttypes/extintor.js',
  './js/objecttypes/bebedouro.js',
  './js/objecttypes/lixeira.js',
  './js/objecttypes/coluna.js',
  './js/objecttypes/caixa-generica.js',
  './js/objecttypes/piso.js',
  './js/objecttypes/teto-modular.js',
  './js/objecttypes/interruptor.js',
  './js/objecttypes/gabinete2.js',
  './js/objecttypes/monitor2.js',
  './js/objecttypes/teclado2.js',
  './js/objecttypes/mouse2.js',
  './js/objecttypes/robo.js',
  './js/objecttypes/pia.js',
  './js/objecttypes/cafeteira.js',
  './js/objecttypes/mictorio.js',
  './js/objecttypes/elevador-cabine.js',
  './js/objecttypes/elevador-botao-chamada.js',
  './js/objecttypes/disjuntor.js',
  './js/objecttypes/casa-robo.js',
  './js/objecttypes/casa-robo-telhado.js',
  './js/objecttypes/vaga-estacionamento.js',
  './js/objecttypes/cancela-poste.js',
  './js/objecttypes/cancela-haste.js',
  './js/objecttypes/interruptor-remoto.js',
  './js/mapview-rede-2d.js',
  './js/trena3d-icons.js',
  './js/trena3d.js',
  './js/infobar.js',
  './js/bsplayout.js',
  './js/console-app.js',   // [223ª] tela Console
  './js/serverbundles/receive-php-bundle.js',
  './js/serverbundles/receive-node-bundle.js',
  './js/classicmode.js',
  './js/workspace-troca-layout.js',   // [324ª] Clássico ⇄ Workspace: telas da esquerda/direita por modo, manter a ativa, voltar à esquerda/direita/última em foco
  './vendor/vanishcam/js/embed-api.js',
  './js/vanishcam-foto.js',   // [302ª] abrir uma foto do ambiente no VanishCam (saiu do mapview.js)
  './css/trena3d.css',
  './js/funcionalidades-ativas.js',   // [301ª] funcionalidades desta cópia (a versão exportada grava a seleção aqui)
  './js/padroes-app.js',   // [352ª] padrões do app gravados por 📌 Definir padrões (Configurações do app, 2D, 3D)
  './js/padroes-352.js',   // [352ª] botão 📌 Definir padrões: grava (servidor local) ou baixa js/padroes-app.js
  './js/modulos-app.js',   // [301ª] mapa funcionalidade → arquivos (ModulosApp)
  './js/arquivos-app.js',   // [313ª] ler os próprios arquivos do app (servidor: direto; file:///: pasta guardada)
  './js/exportar-app.js',   // [301ª] 📦 Exportar versão do app
  './js/menu-ajuda.js',   // [301ª] menu ❓ do cabeçalho (saiu do mapview.js)
  './js/telas-modulos.js',   // [302ª] telas e rodapé conforme os módulos da versão (Mapa › Fotos sem a Planta, Ruidário/VanishCam sozinhos)
  './js/importar-modulos.js',   // [302ª] importação de .json conforme os módulos da versão
  './js/previa-exportacao.js',   // [303ª] pré-visualização do exportador (dados isolados)
  './js/abertura-rapida.js',   // [347ª] estrutura do app na hora + arquivos em segundo plano
  './js/personalizar-botoes.js',   // [303ª] botões escondidos da versão exportada e "🎯 Escolher botões"
  './js/mapa-entrada.js',   // [303ª] entrada do Mapa e janela 🗺️ Mapas (Planta baixa e Fotos)
  './js/pedir-texto-352.js',   // [352ª] caixa de nome que recolhe o teclado do celular no OK (novo mapa, renomear)
  './js/foto-json.js',   // [304ª] foto do ambiente com as informações em .json (exportar, importar, copiar/colar no Organizar)
  './js/lista-arquivos-app.js',   // [301ª] lista dos arquivos da versão (estimativas e leitura por http)
];

/* [322ª] ESTRATÉGIA NOVA DE CACHE — pedido verbatim: "Quando o app estiver rodando por um servidor, deve haver alguma otimização
 * para isso. Os arquivos devem ir sendo carregados em segundo plano para não travar a abertura do app."
 * ANTES: (1) a instalação baixava os ~620 arquivos do APP_SHELL todos de uma vez (Promise.all) bem na hora em que a página também
 * estava abrindo — no "php -S", que atende um pedido por vez, isso dobrava a fila; (2) cada abertura ia à rede primeiro para TODOS os
 * arquivos (rede primeiro, cache só sem rede) — ou seja, 620 pedidos ao servidor a cada abertura, mesmo com tudo já guardado.
 * AGORA:
 *  • instalação leve: não baixa nada; o service worker assume na hora.
 *  • arquivos do app (js, css, imagens, modelos, pacotes do server/pacote.php): CACHE PRIMEIRO dentro desta versão (CACHE_VERSION
 *    muda a cada versão do app e o cache antigo é apagado na ativação — app.js recarrega a página uma vez quando isso acontece).
 *    Da 2ª abertura em diante nenhum script vai ao servidor.
 *  • a página, depois de aberta e ociosa, manda a lista do APP_SHELL ({tipo:'precache'}) e ele é guardado EM SEGUNDO PLANO, de 4 em 4,
 *    para funcionar offline (ver App._registerServiceWorker). Aberto pelo index.php (pacotes), os pacotes já ficam guardados sozinhos.
 *  • sempre REDE PRIMEIRO (com o cache como reserva sem rede): a página (index.html/index.php), server/ (receive.php, pacote sem hash),
 *    storage/ (dados gravados pelo servidor), assets/modelos/js/ (objetos importados podem ser regravados) e qualquer ?nocache.
 *  • nada que não seja GET passa por aqui (os POST do servidor vão direto). */
const _rede322 = (url) => /\/(server|storage)\//.test(url.pathname) && !/\/server\/pacote\.php$/.test(url.pathname)
  || /\/assets\/modelos\/js\//.test(url.pathname) || url.searchParams.has('nocache')
  || (/\/server\/pacote\.php$/.test(url.pathname) && !url.searchParams.get('h'));

self.addEventListener('install', () => { self.skipWaiting(); });

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

/* precache em segundo plano, de N em N, sem repetir o que já está guardado */
let _precacheRodando322 = false;
async function _precache322(lista, porVez) {
  if (_precacheRodando322) return; _precacheRodando322 = true;
  try {
    const cache = await caches.open(CACHE_VERSION);
    const fila = (lista && lista.length ? lista : APP_SHELL).slice();
    let feitos = 0;
    const trabalhador = async () => {
      while (fila.length) {
        const url = fila.shift();
        try { if (!(await cache.match(url))) { const res = await fetch(url, { cache: 'no-cache' }); if (res && res.ok) await cache.put(url, res); } } catch (e) { /* segue */ }
        feitos++;
      }
    };
    await Promise.all(Array.from({ length: Math.max(1, porVez || 4) }, trabalhador));
    const cl = await self.clients.matchAll(); cl.forEach((c) => c.postMessage({ tipo: 'precache-fim', feitos, versao: CACHE_VERSION }));
  } finally { _precacheRodando322 = false; }
}
self.addEventListener('message', (event) => {
  const d = event.data || {};
  if (d.tipo === 'precache') event.waitUntil ? event.waitUntil(_precache322(d.lista, d.porVez)) : _precache322(d.lista, d.porVez);
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  const isNavigation = req.mode === 'navigate' || url.pathname.endsWith('/') || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/index.php');
  if (isNavigation || _rede322(url)) {
    event.respondWith(
      fetch(req).then((res) => {
        if (res && res.ok && isNavigation) { const cp = res.clone(); caches.open(CACHE_VERSION).then((c) => c.put(req, cp)); }
        return res;
      }).catch(() => caches.match(req).then((cached) => cached || (isNavigation ? caches.match('./index.html') : undefined))),
    );
    return;
  }
  event.respondWith(
    caches.open(CACHE_VERSION).then((cache) => cache.match(req, { ignoreVary: true }).then((cached) => {
      if (cached) return cached;
      return fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') cache.put(req, res.clone()).catch(() => {});
        return res;
      });
    })),
  );
});
const CACHE_VERSION = 'catalogo-v1186';   // [06/12/2026, 361ª rodada, lote G] Fauna e flora: animais filhote e adulto com vida própria (andam, correm, pastam, brincam entre si e com borboletas), aves que voam entre janelas e árvores, insetos com rotina, aranhas e teias com pontos de fixação, flores; colmeia com o mundo por dentro; formigueiro com túneis; robôs abelha e formiga espiões assumíveis
// (anterior) const CACHE_VERSION = 'catalogo-v1185';   // [06/12/2026, 361ª rodada, lote F] Madeiras (24 espécies/chapas na biblioteca de materiais, árvores, peças macho-fêmea/sarrafo/caibro/ripa/terça/tora/chapas, modo estudo), prendedor, bandeja, forma culinária, centrífugas, autoclaves com ciclo real, cortina ao vento, motor trifásico com som, caixa de redução opaca/transparente, eixo e hélice acopláveis
// (anterior) const CACHE_VERSION = 'catalogo-v1184';   // [06/12/2026, 361ª rodada, lote E] telhados, tijolos, prédios
// (anterior) const CACHE_VERSION = 'catalogo-v1183';   // [06/12/2026, 361ª rodada, lote D] maçanetas, portas e janelas
// (anterior) const CACHE_VERSION = 'catalogo-v1182';   // [06/12/2026, 361ª rodada, lote C] paredes: perfil, aberturas, fusão
// (anterior) const CACHE_VERSION = 'catalogo-v1181';   // [06/12/2026, 361ª rodada, lote B] colar com portas e janelas, histórico do 3D, janelas sem pular
// (anterior) const CACHE_VERSION = 'catalogo-v1180';   // [06/12/2026, 361ª rodada, lote A] documentação e dicas, ↶/↷ só com a opção, ocultar cabeçalho/rodapé (borda e ⇕), histórico de notificações, bancos com tempo-limite, miniaturas com impressão digital do modelo, evitarAcaoPadrao nos scripts, NaN da Apresentação, medidas nas réguas, grade alto contraste, rodapé sem salto, nome repetido, Mover selecionados destacado, estilo das camadas, escavações nas Camadas, hit test pelo formato, notícias do tempo/prédios/obras
// (anterior) const CACHE_VERSION = 'catalogo-v1179';   // [06/12/2026, 360ª lote G] copiar/colar com o terreno (escavações, rampas e blocos) no 2D e no 3D, região, âncora, ΔX/ΔY/ΔZ, mesclar/substituir, fantasma; barra da ferramenta no Modo Edição do 3D (Parede: espessura e A|B; ⇆ ⛓; blocos)
// (anterior) const CACHE_VERSION = 'catalogo-v1178';   // [06/12/2026, 360ª lote F] aeronaves (avião, jatinho, dirigível, helicóptero: 24 versões históricas com ficha problema → decisão → resultado, hélices/rotores girando, escala de maquete) com modo estudo de 7 abas; Diário do Catálogo (o que é colocado vira notícia: jornal, site com atalho nos PCs, celular, emissoras e canal 2 de notícias na TV)
// (anterior) const CACHE_VERSION = 'catalogo-v1177';   // [06/12/2026, 360ª lote E] máquina de lavar (60×, E que não achava a máquina, energia/água opcionais, sem carcaça com motor/placa/tambor, janela do painel, aro da tampa, espuma do tambor), adaptadores funcionais (USB → RJ-45 na rede, benjamim na energia, conexões hidráulicas), PABX com ramais e placas, telefones IP e o painel de todos os telefones (DTMF)
// (anterior) const CACHE_VERSION = 'catalogo-v1176';   // [06/12/2026, 360ª lote D] bloco de terra/grama cultivável com medidas livres, grama em rolo/placas (assentar na superfície), colchão, roupeiro (abrir/fechar, cabides, roupas, correr/closet/arara/infantil), fruteiras (3 andares desmontável, suspensa, industrial), geladeira expositora (porta de vidro, sem z-fighting), núcleo com furos de verdade, chuveiros, placas de trânsito
// (anterior) const CACHE_VERSION = 'catalogo-v1175';   // [06/12/2026, 360ª lote C] portas (marco de alumínio em todas, Porta 25 sem veneziana), janela de várias bandeiras com ar-condicionado e mãos-francesas, texturas roladas (rolada, travertino, projetada) com relevo, lajota 51 (sulco de verdade e escurecida), tinta / clarear / ação do tempo (pisos, paredes, pilares, vigas), ajuste da textura nas 6 faces da parede
// (anterior) const CACHE_VERSION = 'catalogo-v1174';   // [06/12/2026, 360ª lotes A e B] mapa 2D (ordem por camada, sobrepostos, atalhos, setas dos campos, gizmo/ΔY, escavações no 2D, faces A/B de todas, A|B e ⇆, Trena), paredes (união só gravada, clique edita só a parede, faces uma a uma, 4 pontos), patamar, escada, peitoril, viga, tesoura de 1 água, telhado avulso, revestimento do pilar
// (anterior) const CACHE_VERSION = 'catalogo-v1173';   // [04/12/2026, 359ª correção] portas (posição entre as faces, trancas da Porta 16, prendedor) voltam a se instalar: marcador repetido com os pisos industriais
// (anterior) const CACHE_VERSION = 'catalogo-v1172';   // [04/12/2026, 359ª lote F] Modo Edição: ghost da porta/janela de verdade na parede (e a mira acha a parede assada); escavar com torrões saindo, a tampa da areia sai junto; chão abaixo de zero dentro da escavação; enterrados fora do desenho
// (anterior) const CACHE_VERSION = 'catalogo-v1171';   // [04/12/2026, 359ª lote E] pisos industriais (texturas e objeto: grade eletrofundida, chapa xadrez, perfurada, expandida, pranchas, piso wall), tetos (8 tipos + ação do tempo), meio-fio, granilite (juntas no shader: Junta (mm) e destaque de longe), Girar em qualquer ângulo
// (anterior) const CACHE_VERSION = 'catalogo-v1170';   // [04/12/2026, 359ª lote D] peitoril: destaque da parte em edição (corte e 3D), corte numa janelinha, recorte das pontas (meia-esquadria, quina reta/arredondada), friso da frente e de trás; janelas: veneziana de alumínio, vidro canelado, vidro liso fosco e alumínio com folhas empilhadas na vertical (1–3, maxim-ar em cima)
// (anterior) const CACHE_VERSION = 'catalogo-v1169';   // [03/12/2026, 359ª lote C] parede: topo inclinado (altura no fim, triângulo), aberturas como no Pilar, dimensões exatas no Modo Edição, tijolo de 6 furos aparente (deitado ou furos para fora), cobogós novos, face A/B no 3D, materiais novos das outras faces (concreto lavado…)
// (anterior) const CACHE_VERSION = 'catalogo-v1168';   // [03/12/2026, 359ª lote B] portas: ghost do tipo escolhido; trocar a dobradiça não duplica (peça refeita sai do assado na hora); maçaneta dentro da folha em todas; trancas da Porta 16 que funcionam; Porta 9 sem maçaneta inteira + puxadores concha e alça; abrir/fechar embutido (sem script de fábrica); posição entre as faces; prendedor de piso; Portas 26, 27 e 28
// (anterior) const CACHE_VERSION = 'catalogo-v1167';   // [03/12/2026, 359ª lote A] bancos: excluir o banco em uso (2 telas), botão Bancos já na troca de mapas; cabeçalhos 2D/3D de cara nas posições finais (moldes) com opção em ⚙️2D/⚙️3D; Selecionar este objeto arma Objetos (sai do Modo Navegação); dica do snap; deltas com 6 casas sem piscar; campos de cor com De fábrica/Copiar/Colar; parede "Sem cor"; recortar no 3D cola no 2D; Camadas 3D⇄2D nas Config 3D
// (anterior) const CACHE_VERSION = 'catalogo-v1166';   // [03/12/2026, 358ª lote D] mascote: corrigido o vigia do banheiro (357ª) que travava as decisões, sem órbita perto do alvo, vigia de progresso (vaivém/marchando no lugar), na escada o pé fica no degrau de verdade; janela dos bancos: todos os bancos IndexedDB do endereço com o que cada um é, baixar e excluir
// (anterior) const CACHE_VERSION = 'catalogo-v1165';   // [03/12/2026, 358ª lotes B e C] suculenta por cima do vaso; escada com intradorso até a quina do degrau de cima; texto: gizmo estica as letras ou só a caixa da quebra, Desesticar; Mesa 37: desmontar/unir sem criar mesas a mais, botões inativos depois, linhas guia da captura; divisória que se pega e leva (e encaixa de volta), divisória, tábua de junção e calha como objetos do catálogo; ghost do tamanho do modelo escolhido; Selecionar este objeto na Apresentação
// (anterior) const CACHE_VERSION = 'catalogo-v1164';   // [03/12/2026, 358ª lote A] Construtor de extensões: o scroll fica onde estava ao clicar; mesas: 0 m = não juntar e "pelas mesas do mapa" (mesas encostadas separadas); 👁️ objetos nas salas (grupos com só este, e cada objeto) no mapa gerado; cabeçalhos aparecem de uma vez assim que os botões conhecidos chegam; cabo de laboratório acompanha o objeto movido
// (anterior) const CACHE_VERSION = 'catalogo-v1163';   // [02/12/2026, 357ª lote D] mascotes vão ao banheiro: pegam o jornal do catálogo, abrem e fecham a porta, abrem a tampa, sentam no vaso, leem (viram as páginas, manchetes no balão), fazem as necessidades, usam o papel, dão a descarga, lavam as mãos e saem; objeto Jornal (dobrado, aberto, pilha); painel do mascote › 🚻 Banheiro
// (anterior) const CACHE_VERSION = 'catalogo-v1162';   // [02/12/2026, 357ª lote C3] mini PC Tiny (marca fictícia Orvento: portas da traseira e da frente, tampa que abre com as peças por dentro, fonte externa, funciona no simulador de PCs); dínamo didático à manivela (anel de Gramme, CC/CA) e placa de lâmpadas incandescentes; máquina de Wimshurst (faíscas, garrafas de Leyden); gerador de Van de Graaff; pêndulo simples — todos funcionais e com o 🔬 Modo estudo
// (anterior) const CACHE_VERSION = 'catalogo-v1161';   // [02/12/2026, 357ª lote C2] bobinas (250 a 10 000 espiras) e núcleos de ferro (barra I, U) que encaixam formando um transformador funcional (V2 = V1·N2/N1, núcleo aberto/fechado, CC não induz); placa didática de circuitos com blocos em trapézio, peças de 2 pinos, fios avulsos, energia por pilhas ou fonte, circuito resolvido e lâmpada/LED acendendo; modo estudo do transformador e da placa
// (anterior) const CACHE_VERSION = 'catalogo-v1160';   // [02/12/2026, 357ª lote C1] instrumentos de física funcionais: gerador de funções, osciloscópio digital e analógico (tela ao vivo, AUTOSET), multímetro, medidor de demonstração gigante (ponteiro), fonte de alimentação didática, cabos de laboratório (banana, jacaré, BNC) ligados entre bornes; modo estudo de cada um (e da Escada de Jacó) no estilo do monitor de tubo
// (anterior) const CACHE_VERSION = 'catalogo-v1159';   // [02/12/2026, 357ª lote B] móveis do laboratório de física: armário de aço azul (folhas de chapa, fechaduras, respiros, logo e haste opcionais), armário de madeira com folhas de vidro de correr, pia de inox com gabinete de veneziana, carrinho auxiliar (e outros 4 tipos), Escada de Jacó com o arco subindo, mesa de laboratório com cavaletes em H; estantes configuráveis (quantidade, altura de cada uma, material) e estante avulsa no catálogo
// (anterior) const CACHE_VERSION = 'catalogo-v1158';   // [02/12/2026, 357ª lote A] parede com a cor como pintura por cima da textura ou só a cor; botões do cabeçalho do mapa 2D e do Ver em 3D já nas posições finais; Fotos com o 👁️ Ocultar/Exibir por último; deltas atualizando com as setas mesmo quando o 1º selecionado não anda
// (anterior) const CACHE_VERSION = 'catalogo-v1157';   // [01/12/2026, 356ª] janela dos deltas com posição guardada (dentro da tela) e setas atualizando os campos; botões das Fotos tirando o texto aos poucos; escada com patamar até o último degrau; patamar com as texturas do Piso e "Como a Escada"; Porta 25 (folha lisa + bandeira de veneziana de alumínio); grupos de continuidade do desenho dos pisos (qualquer ângulo)
// (anterior) const CACHE_VERSION = 'catalogo-v1156';   // [30/11/2026, 355ª] Compilar sem paredes sumindo de cima, pontos por célula (Halton, até 64), registro do compilador e montagem que não trava; armários e 2ª folha/bandeira saindo da malha ao abrir; 2 cliques na bandeira; Deslocar seleção recíproco com ΔY; botões das Fotos numa linha; opções que mudaram junto; dicas (gravidade, lista no índice); granilite deslocar/inclinar/contínuo, critério de vizinho, cor real no Preenchimento; caixa de primeiros socorros; Mesa 39; Log de alterações 350–355
// (anterior) const CACHE_VERSION = 'catalogo-v1155';   // [30/11/2026, 354ª lote I] 🏗️ Compilar o cenário no Ver em 3D: fusão por região e material, instâncias, PVS pré-calculado por raios (voxels + células de visão, Web Workers, tabela guardada no IndexedDB, variantes com/sem telhado e piso), sombra e matrizes congeladas, shaders pré-compilados, loop sem alocação
// (anterior) const CACHE_VERSION = 'catalogo-v1154';   // [30/11/2026, 354ª lote H] busca de coordenadas tolerante (parênteses soltos, unidades, @ e x/y+8/z, alternador Absoluto | Relativo, card com o destino), nomes dos prédios e das salas no mapa clicável das extensões, passos 5 (Especificação) e 6 (Serviço) do assistente explicados e o serviço na descrição do pedido
// (anterior) const CACHE_VERSION = 'catalogo-v1153';   // [30/11/2026, 354ª lote G] armários (1 porta, aéreo 3 portas, fundo alto), ventilador de parede (pás no plano), Mesa 37 (rasgos na aba, montar/desmontar), Mesa 39, grade, árvore de natal, pisca-pisca, periféricos ligados ao PC sem cabo (selos no 2D, cabos em linhas leves), Y global da Medida, altura da Trena 3D de 10 em 10 cm, sistema de esgoto de ponta a ponta
// (anterior) const CACHE_VERSION = 'catalogo-v1152';   // [30/11/2026, 354ª lote F] Unir à parede sempre à mão (e escolhendo a parede), porta/janela sem parede solta, marco em U, marco da janela (tipos e medidas), Cor da folha real, maçaneta cilíndrica, Porta 5 detalhada no 2D, Portas 20 a 24 (alumínio 2 folhas, antipânico de barra móvel, grade), símbolos no Texto, Texto sem corte e com Δ no rodapé
// (anterior) const CACHE_VERSION = 'catalogo-v1151';   // [29/11/2026, 354ª lotes B, C, D e E] texturas do Piso (deslocar, contínuo entre pisos, inverter, lajota vinílica preta e outros materiais, cor da lajota no 3D, granilite com qualquer sequência e sem piscar, Piso no 2D); notificação para com o mouse em cima, janela da frente ao soltar, ✋ Deslocar seleção, setas com o mesmo Δ para todos, Texto (clique justo, quebra de linha), A|B no cabeçalho, objetos sobrepostos (Alt+roda), colar onde a câmera está, Editar nas Fotos, 🗄️ Bancos do app, reimportar mapas excluídos, lista de mapas viva, Última consulta, configurações em banco à parte, nome da exportação sem '_'; lote D: janela ⚡ Desempenho no 3D, ⏹ Desligar do Modo leve com os campos certos, ocultos sem colisão por padrão, LOD com ✕ nos tipos de fábrica, limites por quadro valendo, texturas por tipo, Empilhar objetos sozinho, cartão do Modo Edição sem Especificações/Histórico
// (anterior) const CACHE_VERSION = 'catalogo-v1150';   // [29/11/2026, 354ª lote A] tecla E nas portas com Script, duplo clique com o alvo da mira, porta assada sem "porta dupla", gancho destravado, painel sem ouvintes somados (lentidão com o tempo), um AudioContext só, Mover tudo junto com índice, gravador de passos com estado/tempo de resposta/travadas
// (anterior) const CACHE_VERSION = 'catalogo-v1149';   // [19/11/2026, 353ª — continuação 2] LOD troca todos os objetos do anel de uma vez (orçamento de 12 ms por passo, não 1 a cada 250 ms); anel do Modo leve 6 m
// (anterior) const CACHE_VERSION = 'catalogo-v1148';   // [19/11/2026, 353ª rodada — continuação] Modo leve não volta sozinho depois de desligado (mapa recusado) + "Não ligar sozinho de novo"; 🧊 Modo simples na janela Ferramentas do 2D; 3D fechado durante a montagem não quebra
// (anterior) const CACHE_VERSION = 'catalogo-v1147';   // [19/11/2026, 353ª rodada] gargalos do 3D em mapas grandes: índice no assar automático, protótipos (geometria compartilhada), setores sem refazer zonas, scripts só perto/desligados, ⚡ Modo leve (10 m, caixas fora do anel, materiais simples) + 🎥 Medir; Mesa 37 com medidas ajustáveis; cenário do IF 353
// (anterior) const CACHE_VERSION = 'catalogo-v1146';   // [19/11/2026, 352ª rodada — lotes D e E] tela de projeção com controle de parede e motor (5 cm/s), rack colorido metálico, Porta 4 antipânico, Porta 19 com marco largo/grade por fora, Mesa 37/38, Armários de madeira 5/6, pilhas, perfil "Cenário grande", cenário do IF
// (anterior) const CACHE_VERSION = 'catalogo-v1145';   // [18/11/2026, 352ª rodada — lote C] peças simples nos PCs (RAM/placas em 6 faces, ventoinhas em disco) e o anel funcional de 4 m, LOD com outros tipos de objeto, padrão priorizar o fps + teste de hardware na 1ª execução, pixel ratio explicado, Mover objetos com opções, rodapé com título e o ➕ Adicionar em uma coluna, cabeçalho do 3D na ordem pedida e o Sólido/Wireframe segurável, documentação uma seção por vez + PDF (jsPDF), 📕 PDF no Escritório e nos PCs
// (anterior) const CACHE_VERSION = 'catalogo-v1144';   // [18/11/2026, 352ª rodada — lotes A e B] formato por trecho sem execCommand, energia só com o cabo de força (⚡ Liga sem cabo), Acessar o PC pela projeção e várias saídas de vídeo, caixa do LOD com a cor do modelo; caixa de nome que recolhe o teclado, Exportar com imagens em 2 grupos e as 3 abas iguais, Ver lista simples por mapa, Tabela: Shift e Exportar selecionados, importar com nome diferente = outro mapa, 📌 Definir padrões, Organizar com gaveta lateral, Grade e pinça
// (anterior) const CACHE_VERSION = 'catalogo-v1143';   // [16/11/2026, 351ª rodada] nível de detalhe por tipo com o simplificador do three.js r187 (meshoptimizer: Leve, Médio, Silhueta, Blocos principais e Caixa na medida do objeto) + barras por tipo nas Configurações 3D e o 3D do IF leve na abertura, projetor recebendo a imagem do PC por cabo (HDMI/VGA) com efeito de projeção, janelas sempre por cima, 2D: cabeçalho reordenado, Exportar na Ferramentas, prédio/sala só desenho nas Extensões, pré-carga de setores carregar × desenhar, Desenho com formato por trecho e mesclar com colunas diferentes, PC da tela salvo e ligado num switch, interior do gamer só de perto e tampa de cima do mini PC
// (anterior) const CACHE_VERSION = 'catalogo-v1142';   // [16/11/2026, 350ª rodada — lote D] tela PC (computador simulado sem gabinete, IP próprio), Escritório em programas separados (Documento, Planilha, Desenho como o Draw, Imagem, Anotador), janela Abrir/Salvar do SO com pastas e Excluir, ~95 fórmulas novas e ajuda ao digitar na Planilha, os 4 gabinetes detalhados por dentro (tampa que abre), legendas nos teclados e mouse sem a placa
// (anterior) const CACHE_VERSION = 'catalogo-v1141';   // [16/11/2026, 350ª rodada — fim do lote C] monitor de tubo sem a tampa solta duplicada nem o interior atravessando a casca (+ furos reais opcionais), rack com trilhos 19" ajustáveis e janela de montagem arrastável (botão Montagem (peças) nas propriedades), z-fighting verificado nos gabinetes
// (anterior) const CACHE_VERSION = 'catalogo-v1140';   // [16/11/2026, 350ª rodada — lote C] famílias do catálogo (pc = gabinete, numeração, Variações entre tipos, busca por palavra), PC de laboratório das fotos (torre ATX, etiqueta de patrimônio), 4 monitores novos e propriedades do monitor (polegadas, resolução, taxa, entradas, fonte externa), projetor funcionando (imagem na tela/parede, menu, entradas, modelos, haste, invertido) + controle remoto com pilhas, tela de projeção retrátil, teclado ABNT2 com teclas e legendas, mouse sem a placa solta, faces/arestas/vértices/triângulos
// (anterior) const CACHE_VERSION = 'catalogo-v1139';   // [16/11/2026, 350ª rodada — lote B] gabinete fechado sem interior, otimização híbrida (caixa impostora/malha reduzida longe, lotes por sala) e controle de LOD, pixel ratio do 3D (cartão 🏎️ Desempenho Máximo), pré-carga dos setores não desenhada, paredes opacas ao sair do debug, assar por setor, Assar × Fundir explicados, destaque do selecionado assado no 2D, texturas liberadas ao sair do 3D, giro do Modelador no projetor, z-fighting e corrimão inclinado nos mapas simples
// (anterior) const CACHE_VERSION = 'catalogo-v1138';   // [15/11/2026, 350ª rodada — lote A] ficha do dispositivo editável (com Especificações e Histórico), Campos dos dispositivos por grupo, ordem das Ferramentas, Planta por toque e sem sumir a 100 m, Dispositivos com divisória e só dados reais, Mapa simples (json/js explicados), Construtor (salas ocultas, mais especificações, passos 7…), segurar 3 s configurável, selo de resolução, E nas portas nos dois modos, galeria/Camadas/vista do 2D preservadas, gabinetes sem subir a 10 m, sem bolinha cinza da elétrica
// (anterior) const CACHE_VERSION = 'catalogo-v1137';   // [15/11/2026, 349ª rodada] arrastar botões sem vai-e-vem (+ Ctrl+Z), janela da Planta (andares por raio vertical, giro, zoom fundo, renderização especial), 🖧 Dispositivos no 3D, ⏸️ sistemas em segundo plano, modo estudo exportado interativo, 🧩 Construtor de extensões, assistente configurável, barra Fluidez ⇄ Detalhe
// (anterior) const CACHE_VERSION = 'catalogo-v1136';   // [14/11/2026, 348ª rodada] sem quadro duplicado (porta/objeto), porta só descarrega depois de fechar, arrastar preciso, Planta só de cima, 👁️ Mostrar no 3D, paredes sem nome nos scripts, adaptativos em quadros, 2D mais fluido e sem salto, janelas do Modo Desenho, Dicas personalizadas, forro por módulos, rodapé reposicionável, haste e alavanca (4 barras), janelas 10 e 6 com partes, celular (3D recolhido, pinça, layout Simples), mapas navegador×servidor, gravar na extensão, iniciar-servidor, exportar o modo estudo
// (anterior) const CACHE_VERSION = 'catalogo-v1135';   // [14/11/2026, 347ª rodada] exportar o mapa inteiro (Blender: glb/OBJ/STL/PLY/DXF), transição sem tranco, abertura rápida, segurar e arrastar botões, Planta, duplicados identificados, blocos com textura, campos dos dispositivos e raio do Novo, mapa "como está" na extensão
// (anterior) const CACHE_VERSION = 'catalogo-v1134';   // [14/11/2026, 346ª rodada — 2ª entrega] campos adaptativos com prioridade/rodízio, Malha Adaptativa, HUD configurável, faixa do 3D, blocos e natureza, Ver tudo, janelas do objeto, ficha do dispositivo, busca de rede, URLs da extensão, versão Completo
// (anterior) const CACHE_VERSION = 'catalogo-v1133';   // [14/11/2026, 346ª rodada — 1ª entrega] pastas extensoes/ e vendor/, Porta.001 no mapa simples, nomes como no Blender, parede (nome, inverter)
// (anterior) CACHE_VERSION = 'catalogo-v1132';   // [14/11/2026, 345ª rodada — conclusão] chuva de temporal em 3D de verdade, mascotes nas superfícies + comportamento
// (anterior) CACHE_VERSION = 'catalogo-v1131';   // [14/11/2026, 345ª rodada] parede atrás do visor da Porta.034 (oclusão), 📋 Copiar relatório na barra de debug
// (anterior) CACHE_VERSION = 'catalogo-v1130';   // [14/11/2026, 344ª rodada] mira nos vãos, modo simples/Planta/dispositivos no Ver em 3D, exportar cenário, painel de depuração
// (anterior) CACHE_VERSION = 'catalogo-v1129';   // [13/11/2026, 343ª rodada] extensão do Znuny ativada no endereço real (/atendimento/?Action=…), setas ↑↓ no Voar, andar à mostra, câmera sem parede na frente, níveis de detalhe 0–5 e nível automático até 30 fps, .js do mapa para a pasta mapas, salas detectadas pelas paredes, pacote do Znuny para o servidor, 2ª extensão (Requisitar serviços pelo mapa), fechar notificação, Otimizações em ➕ › Ferramentas, botões da janela Camadas na Ferramentas, luminária/poste/relógio sem o 404 do .glb, voo pelo teclado sem gravidade
// (anterior) CACHE_VERSION = 'catalogo-v1128';   // [12/11/2026, 342ª rodada] grade de referência desligada por padrão, mapa simples (só caixas) em duas versões — navegável com detalhe a 20 m e lowpoly extremo —, janela 🧊 Mapa simples, visualizador leve em WebGL puro, extensão de navegador para o Znuny com inventário de rede (IP, MAC, máscara, racks, switches) e vínculo com os chamados
// (anterior) CACHE_VERSION = 'catalogo-v1127';   // [11/11/2026, 341ª rodada] memória do 2D (histórico compartilhado), assar automático e oclusão no interior, furos reais nas portas, vão em paredes sobrepostas, 2D das portas do 3D, Porta 19 com folhas escolhíveis, balcão da divisória, medidas atrás das paredes, resolução automática + selo, ordem do 2D, respingos, arraste das camadas, elétrica no editor de prédios
// (anterior) CACHE_VERSION = 'catalogo-v1126';   // [11/11/2026, 340ª rodada] esgoto ligado em todos os andares, busca geral (nome, IP, MAC, peças, salas, prédios) no 2D, no 3D e na aba Buscar, voo até o achado, placa-mãe detalhada, ventoinhas, o que é isto na mira, gargalos do 2D e do 3D e ajustes para mapas com milhares de objetos
// (anterior) CACHE_VERSION = 'catalogo-v1125';   // [10/11/2026, 339ª rodada] editor de prédios com escadas (como no IF, vai e volta, reta, em L, rampas; lances por andar, laje recortada, bloco externo) e banheiros (feminino/masculino, placas, box com chuveiro, armários e bancos, PCD) com água e esgoto controláveis; armários de metal pela furação (furos de verdade com forma escolhida, parafusos/rebites um por furo, diagonais nos furos, estantes e altura pela furação; cremalheiras nos armários de aço fechados); modo estudo do armário; inventário das janelas de objetos reconferido; botão do minimapa no Ver em 3D, E como interação geral (lista quando há mais de uma ação, botão E de toque), tela de espera com a resolução personalizada
// (anterior) CACHE_VERSION = 'catalogo-v1124';   // [09/11/2026, 338ª rodada] Ver em 3D parado atrás da tela de espera, editor de prédios (vários exemplos, corredor e salão por andar, árvore de camadas, arrastar da prévia 3D), documentação revista (Dicas e Janelas direto na seção, índice ☰ alterna, atalho sem atraso, inventário e dicas atualizados), apresentação passo a passo e ir direto a um passo, títulos sempre por cima, lista personalizada da documentação
// (anterior) CACHE_VERSION = 'catalogo-v1123';   // [09/11/2026, 337ª rodada] perda de objetos ao mudar a Bandeira da medida (3D fechado), posição do Texto ao reabrir, Configurações 3D sem autotrava (bloqueio e notas por botão, cartão Melhor desempenho 1000 m), modo só visualização e lista de otimizações, destaque das portas do armário só na Edição, menu Ajuda no lugar, tipo/modelo no cabeçalho e Galeria pronta para colocar, tela de espera em qualquer tela, girar tudo junto, colar camada na aba sem seleção, eixo das bandeiras (meio/em cima) e alavanca das fotos, editor de prédio do IF
// (anterior) CACHE_VERSION = 'catalogo-v1122';   // [08/11/2026, 336ª rodada] Armário 8 com as abas de cima, ver através do vidro (oclusão e ordem dos transparentes, estudo), lista dinâmica de objetos e modelos, carregamento dos mapas em Mapa 3D e aparelho, abertura do app gravada e mais leve, mapa exportado com a vista do 2D, tela de espera (desempenho atual, passadas por dentro, opções coerentes), opções dependentes das Configurações 3D desativadas, portas soltas duplicadas, chuva torrencial na GPU
// (anterior) CACHE_VERSION = 'catalogo-v1121';   // [08/11/2026, 335ª rodada] mapas carregados só ao abrir, mira certeira nas partes (tomadas da Mesa 3), basculante com lado e comando refeito (estudo), alavancas por bandeira, divisória com perfis/painéis/balcão em T, armários metálicos com furos/parafusos/diagonais/reforços, teclado de acesso e campainha, marco e folha das portas com o vão da parede, editor do cabeçalho/rodapé, opções só nos modelos certos, cor/material/textura claros
// (anterior) CACHE_VERSION = 'catalogo-v1120';   // [08/11/2026, 334ª rodada] Galeria "Selecionar este objeto", porta de grade (19), maçanetas e acabamento das portas, ângulo e abertura da porta, script de volta no editor do 3D, Ctrl+Z das adições no 3D, medida ao arrastar vértice, armários e janelas numerados, Mesa 6 e Armário de madeira 1
// (anterior) CACHE_VERSION = 'catalogo-v1119';   // [08/11/2026, 333ª rodada] janelas com folhas que abrem e fecham (cada uma por si), Bandeira/Grade/Cor funcionando, molduras de madeira que cobrem a parede, 2 janelas novas, render ao passar o cursor nas opções de Tipo/Modelo, personagem 2D ⇄ 3D
// (anterior) CACHE_VERSION = 'catalogo-v1118';   // [08/11/2026, 332ª rodada] portas voltam a abrir depois de mudar as medidas, papel nos vidros da Porta 4, botões da janela da Parede na hora, porta/janela herdam a altura da parede, Tipo em ordem, vértice no meio da parede (articulação/divisão), rodapé com o tipo e o nome, texto com brilho total, hover em dois tons, 3D acompanha o mapa no Workspace, Y mantido ao trocar o tipo da janela, cantoneira do forro no 2D
// (anterior) CACHE_VERSION = 'catalogo-v1117';   // [07/11/2026, 331ª rodada] peça solta das portas ao mudar a altura, Porta 18 azul lisa, maçanetas das portas 1-3 no catálogo, marco das portas (medidas, tom, posição da folha) e 2ª folha da Porta 10, porta na mira em vez da parede, cor das portas no 3D, ocultos sem colisão, pirâmide da Porta 5 para fora, comando lateral da esquadria, retângulos do 2D num caminho só
// (anterior) CACHE_VERSION = 'catalogo-v1116';   // [07/11/2026, 330ª rodada] Porta 5 com a chapa em pirâmide rasa, tracejados gigantes recortados em qualquer objeto do 2D (FPS a 6400 %), paredes/portas/janelas nos modos de retângulos, 🚩 não verificado, caixa do Mover selecionados no contorno, comando por haste da esquadria, rodapé fora da Parede, duplo clique na folha certa, faces A/B na grade, forro modular com tirantes, sulco, PVC e módulo entre eixos
// (anterior) CACHE_VERSION = 'catalogo-v1115';   // [05/11/2026, 329ª rodada] viga-parapeito sem saltos, outras faces da parede e troca A↔B, retângulos gigantes recortados no 2D (FPS a 6400%), chuva sob objetos elevados, medidas com resolução própria, parede com medida exata, Porta 5 com X em relevo, copiar na janela de propriedades, seleção no Ver em 3D, Camadas arrastar/rolar, portas numeradas e peças na Apresentação, mapa parado atrás do catálogo, animatrônicos 100 % por dentro da pele
// (anterior) CACHE_VERSION = 'catalogo-v1114';   // [03/11/2026, 328ª rodada] colidir e deslizar no andar do personagem, pré-carga do olhar por dentro, Face B no 3D, relevo dos pisos com transição suave, traço guia recortado na tela, friso da viga-calha, fita cassete (giro/fim) e engrenagens do CD, animatrônicos e caixinha mais detalhados, mover tudo junto na camada, rodapé como objeto
// (anterior) CACHE_VERSION = 'catalogo-v1113';   // [03/11/2026, 327ª rodada] paredes: tracejado do hover também na parede selecionada, ligar vértice em vértice sem atração (botão ◉ Vértices junto da atração), alturas diferentes; janelas só voltam se o cabeçalho sair da tela; degradê nas bordas e arrastar para rolar em qualquer barra/menu de botões (horizontal e vertical); peitoril com testeira mais grossa e frisos que cabem; 💡 luz do olhar por dentro; farol com relojoaria de verdade no pedestal; animatrônicos com juntas, servos ligados e mangueiras flexíveis sob a pele; caixinha de música com trem engrenado, corda por chave ou manivela, versões sem bailarina e de luxo, estilos e estudo ampliado; caixa surpresa com a música engrenada e estudo; nomes de arquivos sem número de rodada
// (anterior) CACHE_VERSION = 'catalogo-v1112';   // [03/11/2026, 326ª rodada] paredes: pontas no mesmo x/z só se unem na mesma camada/andar/altura (pergunta, desunir/unir), botão ◉ Vértices, clique só no desenho, face B com material próprio; peitoril com mais forma; agrupar paredes e objetos; relevo nas texturas da estrutura; rádio do cenário segue tocando no estudo; 🏷 textos do 3D; caixinha de música, caixa surpresa, animatrônico e palhaço
// (anterior) CACHE_VERSION = 'catalogo-v1111';   // [02/11/2026, 325ª rodada] rádio: dial clicável com sintonia suave, estação real nas propriedades e no estudo; fita cassete com enrolamento real e campos N/S; leitor de CD/DVD/BD por dentro com batida e servo de foco; Porta 5 com painel de cima opcional, régua dos painéis, postigo na folha, giro no pino e 2D igual ao 3D; destaques sólidos
// (anterior) CACHE_VERSION = 'catalogo-v1110';   // [02/11/2026, 324ª rodada] IBM PC 5150 com a tela como os PCs simulados e todos os comandos do PC DOS num estudo com tela MDA de época, sincronismo vertical/horizontal da TV de tubo controlável (V-HOLD/H-HOLD, painel e estudo, com titles), troca de canal na smart TV e menu do assistir que se esconde, fita com rolos coerentes pelo comprimento, CD bit a bit (até 1/1 000 000 000×) com rpm pela velocidade, cabeçote arrastável e câmeras no 3D, placa de circuito 3D detalhada com corrosão visível, destaque do mover tudo junto, aba em formato pasta em 'Todas', zoom/culling do 2D configuráveis, empilhar ao mover (todos/tipos/desativado), copiar/colar camadas, pastas e abas entre abas do navegador, dependências esmaecidas e desabilitadas, desenho da resolução, Clássico ⇄ Workspace configurável, farol com porta para fora e sem z-fighting
// (anterior) CACHE_VERSION = 'catalogo-v1109';   // [02/11/2026, 323ª rodada] tela da TV/monitor de tubo simulada na placa de vídeo (linhas, entrelaçado/progressivo com fósforo em buffer duplo, máscara de tríades, sinal analógico e interferência da antena com controle), modo assistir TV (sofá, perspectiva, de perto), estudo da TV com Por dentro sincronizado, Tela e tríades 2D/3D (tela arredondada/plana) e 50/60 Hz com a rede elétrica 2D/3D, rádio com estações de verdade, chiado de sintonia e timbre de cada tecnologia, estudo do rádio com abas no alto, velocidade, CD/DVD/Blu-ray (até os pits, ler e gravar) e fita (rolos de verdade, cabeçote) em 2D e 3D, 'perto de mim' que não trava, estudo de fabricação da placa de circuito, olhar dentro dos objetos sem gravidade, farol com a lanterna vista de dentro, travadas no 3D (prévias em segundo plano), aparelhos enviam arquivos ao servidor numa pasta por aparelho
// (anterior) CACHE_VERSION = 'catalogo-v1108';   // [02/11/2026, 322ª rodada] abertura rápida por servidor (index.php + server/pacote.php: ~620 scripts em ~15 pacotes, tela de abertura com progresso; service worker com cache primeiro e guardar para offline em segundo plano), pasta de dados storage/ na raiz do app (mapas e fotos guardados sozinhos, só o que mudou, lixeira), receive.js serve o app inteiro, iniciar-servidor.bat, importar objeto simples por servidor (✅ Testado, ✔ Concluir importação, grava na pasta), 📤 exportar objeto (.json do app, .glb, .gltf, .obj, .stl, .ply, .dae), Servidor e rede com links da rede local e passo a passo atrás de botão, importar nas Ferramentas do 3D e no painel Objetos do 2D, Montar por descrição de volta em Objetos, Canal Saber (canal 9 da TV: modo estudo narrado + comerciais), arrastar e soltar revisado
// (anterior) CACHE_VERSION = 'catalogo-v1107';   // [02/11/2026, 321ª rodada] réguas do 2D fora do quadro em cache (deslizam só no eixo), mover em grupo/Mover tudo junto preserva as elevações, hover do poste do corrimão só na camada ativa, apresentação dos objetos no 2D (ícones, retângulos com cor, ultrarrápido), mapa em texto simplificado/exato com tamanho e elevação, 3D simples ou como o Ver em 3D e navegação nova, plotter Calcomp 565, IBM PC 5150 com PC DOS/BASIC, disquete, Bresenham (artigo de 1965) e Bézier/De Casteljau com modo estudo
// (anterior) CACHE_VERSION = 'catalogo-v1106';   // [01/11/2026, 320ª rodada] livro folheável (capa dura, brochura, códice, papiro) com o volume das pilhas, fábricas de papel e de livros animadas, modo estudo do papel e do livro (linha com lupa das fibras, kraft com fator H, imposição por simulação das dobras, encadernação), Bíblia completa (Almeida Recebida) paginada em duas colunas com narração em foco, farol (Faros, clássico, moderno, no mar) com portas, escada em caracol, corda e modo estudo, Montar por descrição nas Ferramentas
// (anterior) CACHE_VERSION = 'catalogo-v1105';   // [01/11/2026, 319ª rodada] janela Camadas com seta e destaque no hover (abas, olho, engrenagem), formato de exibição árvore/pasta em qualquer pasta e subpasta, botões coerentes por tipo (Desfundir nas camadas fundidas), cópia de pasta/camada sem levar o grupo assado e os grupos do original, mapa em texto nas Ferramentas do 2D (aplica no mapa atual, confirmação, botão do meio só move)
// (anterior) CACHE_VERSION = 'catalogo-v1104';   // [01/11/2026, 318ª rodada] geometria virtual estilo Nanite (pedaços com níveis, erro em pixels, troca pontilhada, fila e descarte de memória), colisão global de chão e lateral pela malha (BVH), gancho na superfície real e Y mantido sem gravidade, cobertura retrátil dos estádios com sala de operações e modo automático na chuva, tirantes do arco presos, uma opção de E por vez, xadrez certeiro com órbita no botão do meio, cinematógrafo em 3D, Apagar no 3D com Ctrl+Z/Ctrl+Y, relevo POM no catálogo
// (anterior) CACHE_VERSION = 'catalogo-v1103';   // [01/11/2026, 317ª rodada] modo estudo dos veículos (Ackermann interativo em planta e mecanismo 3D, inclinação da moto, faróis), Torre de Pisa oca com pisos por andar e escada de 294 degraus, superfícies andáveis (Pisa, Coliseu, estádios), facho real dos faróis, xadrez contra si mesmo e robô humanoide, Render nas Ferramentas, títulos dos objetos, estádios oval/arco/torres, ORM, variação e relevo no catálogo
// (anterior) CACHE_VERSION = 'catalogo-v1102';   // [01/11/2026, 316ª rodada] estante com furos de verdade, cesto oco, escorredor que pega/põe louça, xadrez no tabuleiro 3D, escada da grua, rodas sem patinar/Ackermann/suspensão por roda, moto que inclina, faróis alto/baixo/auto/desligado com ofuscamento, filme correndo no cinematógrafo, paleteira e empilhadeira refeitas (pega paletes), sem 404 de .config.js, redes nítidas em tamanho real, estádios novos, Coliseu, Torre de Pisa e recursos do renderizador (LOD, POM, streaming, voo de câmera)
// (anterior) CACHE_VERSION = 'catalogo-v1101';   // [31/10/2026, 315ª rodada] porta-malas/destruição/faróis em todos os veículos, caminhão compactador refinado, editor de código que seleciona ao arrastar, importação de mapa em texto tolerante + janela de correspondência texto ↔ 2D/3D, paletes/paleteiras/empilhadeiras/bola/estádio, rádio com emissoras de verdade e chiado
// (anterior) CACHE_VERSION = 'catalogo-v1100';   // [31/10/2026, 314ª rodada — entrega parcial 3] cinematógrafo funcional (projeção, rolos, rolos do Diretor, modo estudo Lumière), grua de torre escalável, xadrez funcional, rádio 3 em 1 com modo estudo, veículos novos (sedã de motor traseiro, furgoneta, caminhonete, van, moto, trator, barco, canoa, transatlântico) e limpador de para-brisa
// (anterior) CACHE_VERSION = 'catalogo-v1099';   // [31/10/2026, 314ª rodada — entrega parcial 2] objetos novos (adaptadores de tomada e de vídeo, cadeado, garrafa, filtros de água, fitas, CD/DVD/BD, K7/VHS, aparelho cassete, hortifrúti, mercearia, caixa de cabo, bueiro, gradil/defensa, fruteira, escorredor, cestos), caneta de tubo que tira a tampa e escreve, alinhamento automático ao piso (Box3 + TWEEN, todos/lista)
// (anterior) CACHE_VERSION = 'catalogo-v1098';   // [31/10/2026, 314ª rodada — entrega parcial 1] ícones do Render 3D sem travar, apoio na laje configurável, tela do PC 1:1, 📖 Documentação em toda janela, relógios com script de fábrica, escritório exportável por programa, TV/monitor de tubo com padrões de vídeo e modo estudo
// (anterior) CACHE_VERSION = 'catalogo-v1097';   // [31/10/2026, 313ª rodada — conclusão] árvore de camadas verificada (bloqueio herdado, fundidas sem pastas, textos só Aba/Pasta); "Mover tudo junto" com seleção na hora, faixa de aviso 2D/3D e painel do 3D (js/mover-tudo-junto.js); 📦 App inteiro no exportador; leitura direta no servidor (js/arquivos-app.js)
// (anterior) CACHE_VERSION = 'catalogo-v1096';   // [31/10/2026, 313ª rodada — entrega parcial] Camadas só Aba/Pasta, desselecionar, nova pasta no topo, alças de redimensionar; altura 2,8–3 m da mobília; interruptor no Modo Edição; Anotador pelo Escritório; demonstração vista do alto
// (anterior) CACHE_VERSION = 'catalogo-v1095';   // [31/10/2026, 312ª rodada] Configurações (versão no topo, cadeado de seleção, gravador com mapa, log no IndexedDB sem limite), vanishCam por foto, apoio na laje, 2D Tour/Diretor + legenda à frente da régua, lista de demonstrações (js/demonstracoes.js + assets/demos), borracha/curvas/Saída/Delete no Diretor, 🗒️ Anotador (js/os-simulators/os-anotador.js)
// (anterior) catalogo-v1094:   // [31/10/2026, 311ª rodada] câmeras do cenário, animação de objetos/câmeras (keyframes, trilho, carrossel — js/animacao-filme.js), editor de trilhos 2D/3D (js/trilho-editor.js), quem está tocando no 3D e janelas sem pulo (js/reproducao-3d.js), despejo da construção, passeio opcional, chuva sob cobertura
// (anterior) catalogo-v1093:   // [30/10/2026, 310ª rodada] filme da construção de um mapa pronto (🏗️ em Ferramentas — js/construcao-mapa-pronto.js: construções, fases de obra, grafo de apoio, cenas, sem mexer no mapa); Diretor: trajetos aleatórios guardados em lista e trilhos do tour e da câmera do filme liga/desliga
// (anterior) catalogo-v1092:   // [30/10/2026, 309ª rodada] Diretor do tour como editor de vídeo (trilhas, cenas, miniaturas dos quadros, cursor só na régua, encaixe, desfazer — js/cinema-diretor-timeline.js); renderização do filme quadro a quadro em alta qualidade (MP4 H.264 / WebM VP9-VP8 / PNG, superamostragem, desfoque de movimento — js/cinema-render-video.js); pinça de dois dedos com "Mover tudo junto"
// (anterior) catalogo-v1088:   // [30/10/2026, 305ª rodada] traços guia nas ferramentas de seleção, piso com recortes sem travar no zoom máximo, bocel sobe acima da pisada (escada: alinhamento, destaques, texturas e documentação), texturas em metros nos objetos detalhados (viga/pilar…), habilitador do aviso da conferência e 📌 Definir padrões na versão exportada
// (anterior) catalogo-v1087:   // [30/10/2026, 304ª rodada] foto do ambiente com as informações em .json (⬇️ .json, Adicionar foto aceita .json, 📋/📥 no Organizar — js/foto-json.js), Ctrl+clique une a seleção no 2D, opções do 3D que remontam a cena voltam a valer, a distância manda também nos setores e na estrutura dos prédios abertos, aviso de atualização do app, exportador detalhado (menu ❓, lista fixa, rótulos)
// (anterior) catalogo-v1086:   // [30/10/2026, 303ª rodada] 📦 Exportar versão do app com abas ⚡ Simples / 🔬 Detalhada (botões de cada tela + pré-visualização: js/previa-exportacao.js, js/personalizar-botoes.js), Ruidário/VanishCam sozinhos ou dentro do app, Configurações conforme os módulos, rodapé some com uma tela só, entrada do Mapa compartilhada (js/mapa-entrada.js)
// (anterior) catalogo-v1085:   // [30/10/2026, 302ª rodada] nenhuma funcionalidade "sempre vai junto" na versão exportada (só 3D, só Planta baixa, só Fotos, só Ruidário, só VanishCam…), Mapa › Fotos sem a Planta baixa, Organizar selecionável, importação de .json conforme a versão (js/telas-modulos.js, js/importar-modulos.js, js/vanishcam-foto.js)
// (anterior) catalogo-v1084:   // [29/10/2026, 301ª rodada] app modular (js/modulos-app.js: funcionalidade → arquivos; o núcleo não depende mais do Mapa/3D), 📦 Exportar versão do app (.zip com os próprios arquivos, escolhendo as funcionalidades — sem a Planta baixa fica só a Conferência de patrimônios), menu ❓ no núcleo (js/menu-ajuda.js)
// (anterior) catalogo-v1083:   // [29/10/2026, 300ª rodada] opções do corte que atuam juntas (selos 🔗/↳ e estado ao vivo), titles em todas as opções dos seletores, simulador do corte, D-sub de cantos arredondados (macho/fêmea), case de HD com todas as peças montáveis
// (anterior) catalogo-v1082:   // [28/10/2026, 299ª rodada] a distância de renderização manda (tudo dentro dela é desenhado); conectores SATA de verdade com os cabos encaixados no HD e no DVD (que agora recebe dados e energia); gaiola do DVD sem z-fighting, com parafusos; nervuras da bandeja sem as hastes saltadas; cabos do testador deitados na mesa, saindo da fonte; HD/SSD no case com o painel; PS/2, P2 e C14 vazados; serigrafia e friso do espelho do I/O; rótulo HD
// (anterior) catalogo-v1081:   // [28/10/2026, 298ª rodada] escada: medidas (comprimento, profundidade, espessura) e posição (lateral, avanço) do bocel; Medida: descrição no estilo da bandeira e afastamento medido na tela (0 no texto, − sobe, + desce); zoom máximo do 2D com piso selecionado (geometria recortada na área visível); celular: página sem alargar, rodapé e telas na largura da tela, tela de abertura no meio
// (anterior) catalogo-v1080:   // [28/10/2026, 297ª rodada] testador de fonte funcional (24 + 8 pinos, cabos até a fonte, visor com PG), case de HD com painel/suporte/disco removíveis, gabinete com tampa direita e frente oca removíveis (viram peças), espelho recortado pela placa-mãe, plugues e conectores macho/fêmea detalhados, memórias SIMM 30 a DDR5, TV/monitor de tubo funcionais (interior, chiado, antena interna/externa, canais), escada de incêndio e porta de enrolar animadas sem pulo, escada (espessura perpendicular/vertical, bocel, texturas), Traço guia nas camadas, render realista (BVH, HDRI, PBR, denoiser)
// (anterior) catalogo-v1079:   // [27/10/2026, 296ª rodada] PC de laboratório das fotos (chassi galvanizado, frente com faixa prata, espelho recortado, plugues reais, parafusos 6-32), bancada (testador de fonte, case de HD, fonte 12 V), 3D refazendo só o objeto alterado, cabo ajustável (vassoura, rodo, pá, pazinha), biblioteca de materiais e cores, jardinagem viva com níveis, render realista progressivo
// (anterior) catalogo-v1078:   // [27/10/2026, 295ª rodada] Camadas: copiar/colar pasta, aba ou camada com a estrutura inteira (subpastas, configurações, nomes e objetos) pelos botões do cabeçalho e Ctrl+C/V, colando dentro da aba/pasta selecionada; objetos colam sempre na camada ativa da aba ativa; opção de arrastar abas (qualquer parte / só o olho / só rolar); visibilidade recíproca Camadas 2D × 3D; destaque de hover da parede também selecionada; escada: seta de subida no 2D (opcional); escada de incêndio com 1 sacada, passagem do alçapão livre e montantes próprios (quinas ou centro); óculos esportivo de aro inteiro; objetos sumindo no 3D (material provisório em vez de esconder; oclusão por GPU desligada por padrão)
// (anterior) catalogo-v1077:   // [26/10/2026, 294ª rodada] Camadas: abas (inclusive "Todas") reordenáveis arrastando (o arraste-para-rolar da barra não as engole mais) e roda do mouse rolando; Ctrl+V depois de clicar noutra camada cola o objeto copiado; neblina cobrindo o horizonte (opção); piso em reedição não some mais ao gravar (bandeira da medida); recortes do piso exatos vértice a vértice (sem a margem de 0,1–0,3 mm); excluir vértices de recorte (− Vértice, clique direito, Delete, Ctrl+Z); óculos esportivo no Debug
// (anterior) catalogo-v1076:   // [26/10/2026, 293ª rodada] Configurações 3D: "Aplicar" dos cartões do 🧩 Customizado não trava mais (texturas guardadas em userData eram serializadas como PNG a cada clone de material: 18–36 s → ~1 s); shaders do cenário completos/simples/mínimos; oclusão (paredes do mapa por linha de visão + consulta de oclusão na GPU); queda e altura do chão seguem a inclinação do piso girado; fósforo e fogo no botijão (apaga ao fechar o registro); porta de aço de enrolar; monitor e TV de tubo; lombada com perfil real
// (anterior) catalogo-v1075:   // [26/10/2026, 292ª rodada] Desempenho: aquecedor de shaders e texturas em segundo plano (objeto novo fica fora do desenho até o shader ficar pronto; sem a recompilação da cena inteira da pré-carga dos setores; programas fixos) — fim da travada ao voltar a andar; medidas da Trena só até 30 m e simplificadas além de 12 m; cartão 🚀 Prioridade FPS (4 m + neblina no limite da cena); Painel do quadro com o aquecimento; Piso: queda pelas aberturas dos volumes (que cabem o personagem) e recortes em concreto lavado; Cúpula de fechamento (laterais retas): boca da frente em arco de borda a borda e bordas grossas em esquadro L
// (anterior) catalogo-v1074:   // [26/10/2026, 291ª rodada] Rampa: recortes com pilar de referência vertical (padrão), perpendicular à inclinação ou livre (pitch/yaw) e ghost magenta; Piso: volumes de recorte (cilindro, esfera, cone, pirâmide, caixa — medidas e topo ajustáveis, perpendicular ao piso/ao chão/livre, paredes do furo e entalhe na lateral, ghost magenta); Cúpula de fechamento: novo modo de laterais da abertura retas e paralelas com borda engrossada (o modo em arco continua); Log de alterações sem rolagem horizontal
// (anterior) catalogo-v1073:   // [26/10/2026, 290ª rodada] Shift = 15° ao reposicionar pontas também do Traço guia; Piso com regiões de outra textura (🎨 Região, editáveis, 2D e 3D) e contorno de concreto em volta dos pilares; zoom alto no 2D sem rasterizar o ícone SVG gigante (bitmap fixo, até 160 px); 3D: pré-carga dos setores (raio em volta, frustum mais largo, atraso para descarregar, trocas espalhadas, GPU preparada) e grade de blocos que herda o estado (girar a câmera sem travar); ghost da Medida na cor/símbolo da bandeira escolhida no cabeçalho
// (anterior) catalogo-v1072:   // [25/10/2026, 289ª rodada] texturas do piso (desenho de baixo/laterais independentes, sem o relevo do cesteiro por cima; Forma de concreto com largura × comprimento editáveis); silhueta no piso/chão sem o amarelo piscando (cor do estado); medidas do 3D desenhadas na cena (WebGL); Medida (bandeira rápida no cabeçalho, descrição some com o zoom); Agrupar só quando há objeto fora do grupo; excluir camada leva junto medidas e traços; parede (confirmação ao cair na aresta e ao arrastar parede/cadeia sobre um vértice); piso (recorte com Shift 15°, vértice sobre vértice destacado, hover e cursor, lista de recortes, documentação com imagens); abóbada (destaque das nervuras ao editar); cúpula de fechamento (bordas da saia verticais, arco da saia grau a grau, nervuras estampadas em U e em L para dentro/fora, janela Bézier — também nas coberturas em arco —, fibra envelhecida laranja, Personalizado na cor da chapa, ação do tempo em todos os materiais, textura que se repete, campos da Forma atualizados)
// (anterior) catalogo-v1071:   // [25/10/2026, 288ª rodada] copiar/colar entre abas; precisão da Medida pelo snap (até 0,0001 cm); personagem volta para onde estava após recarregar; Configurações 3D (janela Modo de operação, silhueta com o tracejado do contorno simples, em paredes/pilares com a espessura, sem piscar, cores por estado escolhíveis, cantos das paredes no 3D); rampa (referência dos pilares por centro/lateral e início/fim/esquerda/direita, seção intacta com corte vertical); Medida (imagens no hover, descrição visível); parede (fechar cantos 2D/3D desligados, desconectar pontas, unir vértices com confirmação, ponta na aresta, atrações no cabeçalho, hover com preenchimento e contorno)
// (anterior) catalogo-v1070:   // [25/10/2026, 287ª rodada] bandeja lateral do 2D (à frente, degradê, cabe na tela); Camadas: selecionar tudo da aba/pasta (Fundir/Agrupar); grupos no 3D (Alt = um objeto, destaque roxo otimizado, cartão do grupo) e nome do grupo sem repetir; documentação (janela de propriedades, abre na hora) e da origem da posição; silhueta sem piscar (pulsar opcional); parede (precisão, 2D = 3D vértice a vértice, caixa nas pontas soltas, espessura sem limite); perpendicular (manter alvo, prolongamento pontilhado, destaque, ícones); rampa (corrimão com faces certas, pilar recortado, pilar redondo com corte inclinado); veículos (subida por roda, câmera > 20 km/h); editor de texturas (rolagem à direita, semente 🎲, sistema de placas, arquivo .json)
// (anterior) catalogo-v1069:   // [24/10/2026, 286ª rodada] agrupar/desagrupar objetos; editor de texturas procedurais; cobertura (cor personalizada, espessura com bordas, curvatura, nervuras no material, campos ao trocar de modelo); cúpula em fibra de vidro; valor junto do cursor (parede, trena, cotas); porta (janela sem vazios, cartão do 3D); pilar (concreto lavado estável, um só revestimento); granilite (contagem e meia junta); tela de espera (animações, carrossel Bézier); colar aplica na hora; atalhos das Configurações 3D; ΔX ΔZ ΔY; histórico com itens recuperados
// (anterior) catalogo-v1068:   // [24/10/2026, 285ª rodada] Mapa → Fotos (texto refinado, mover texto, olhos Exibir/Ocultar); nome único do objeto em segundo plano; nome do mapa no Ver em 3D; silhueta pontilhada e composer × renderer; piso com forma de 318 cm; gancho em qualquer superfície; destaques da rampa na forma real; pontas da parede; cobertura translúcida; Trena/Traço guia perpendicular e ângulo reto; botijão; tela de espera cinematográfica
// (anterior) catalogo-v1067:   // [24/10/2026, 284ª rodada] gancho no Modo Desenho; janela minimizada sem campos; camadas (nova camada na pasta, foco, copiar/colar estrutura, bloquear aba, mover tudo junto); bandeiras da Trena e documentação; traço guia; caminhão (volante, painel, rodas sem patinar); calha-cocho V × trapézio; rampa (grupos, hipotenusa, patamares em lista, novas peças no meio, destaques, pontas); rufo e pingadeira; piso com laterais; parede exata no 2D, pontas e Posição; materiais; boot; Mapa → Fotos (texto, desenho, destaque)
// (anterior) catalogo-v1066:   // [24/10/2026, 283ª rodada] rampa: pilares (3 por linha), viga transversal até o chão, altura do pilar e opções dependentes esmaecidas; abóbada com nervuras configuráveis uma a uma; novo objeto calha-cocho; escada sem tiras no intradorso da curva; parede de pedra grês com textura nas cabeceiras e no topo; tijolos sem cimento dentro dos dentes; caminhão de lixo com caixa oca e lixo dentro, cilindros e placa ejetora animados, pneus livres, limpadores, passageiro, tomar a direção, luzes controláveis
// (anterior) catalogo-v1065:   // [23/10/2026, 282ª rodada] rampa de acesso em formatos (reto, L e U com patamar), comprimento/inclinação, granilite, vigas/pilares/recortes configuráveis e corrimão de seção constante; escada (curva com intradorso liso, larguras fixas, pilares do patamar), objeto Patamar; canteiro leve (caixa texturizada) com densidade e marantas; parede de pedra grês; campos numéricos sem perder o foco; caminhão de lixo com portas e vidros, comporta/caçamba intertravadas, compactador e câmbio; tijolos (textura única, cimento opcional nos dentes, alinhamento no pilar, z-fighting); globo/planetário congelam ao parar e globinho Ø 10 cm
// (anterior) catalogo-v1064:   // [23/10/2026, 281ª rodada] objetos escolares (mochila, globo, planetário de 8 planetas), limpeza (sabão 500 mL, dispensers, pano de chão, tapetes), potes, margarina, cortadores de grama (4 rodas e flutuante), muro, portão de metal, telas e pneus; caminhão de lixo realista (robô motorista, Ackermann, suspensão, faróis, danos, pedestres/buzina, ruas) com coleta automatizada pelo basculador, contêineres ocos com sacos de lixo e saco de lixo preenchível; quadro branco com pincel; calçada em traçado livre com meio-fio e vias multi-material; rua sem calçada; cadeira de auditório, corrimão T curvo e Mesa 28 corrigidos; HUD acima de tudo no 3D; eletrônica (várias protoboards, Si/Ge, pull-up/down, CNC e estação de solda), PCs antigos, inventário, portas com chave, texturas e gráfico de FPS ao vivo
// (267ª: catalogo-v1050 — documentação do app e modo apresentação)
// (256ª: 'catalogo-v1039' — robôs policiais humanoides (ossos) e drones patrulheiros; trens na janela Objetos; escadas de alumínio, marinheiro e de incêndio)
// (255ª: 'catalogo-v1038' — pilar/viga com volumes, aberturas e projeções individuais; rampa; canteiro; patamar e parte de baixo da escada; camadas por aba; duplicados; trena)
// (254ª: 'catalogo-v1037' — editor de texto em páginas, formas ancoradas, quebra de linhas na placa, porta 3 afastada da parede)
