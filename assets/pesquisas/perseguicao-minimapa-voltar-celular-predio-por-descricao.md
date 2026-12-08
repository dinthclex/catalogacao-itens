# 52. Perseguição policial (estilo *World's Scariest Police Chases*), minimapa 2D no 3D, botão voltar do celular, prédio/cidade/mapa por descrição, limite de objetos e faces/vértices/arestas (239ª rodada, 13/10/2026)

## 1. *World's Scariest Police Chases* (PlayStation, 2001) — o que copiar da sistemática

Fontes: [Wikipedia](https://en.wikipedia.org/wiki/World%27s_Scariest_Police_Chases_(video_game)), [Giant Bomb](https://www.giantbomb.com/wd/3030-12282), [PSX Datacenter (SLUS-01165)](https://psxdatacenter.com/games/U/W/SLUS-01165.html).

- O jogo é baseado no programa de TV de mesmo nome, e o jogador é um policial dirigindo uma viatura.
- **Missões:** 20 ao todo, de tipos diferentes:
  - perseguir e parar criminosos;
  - buscar e capturar;
  - correr até um ponto;
  - escoltar autoridades;
  - intervenções.
- **Modos:**
  - Perseguição (*Pursuit*);
  - Patrulha livre (*Free Patrol*), em que a cidade fica aberta e os chamados chegam pelo rádio;
  - modo para 2 jogadores, um dirigindo e outro atirando.
- **Veículos e armas:**
  - 13 viaturas com dirigibilidade diferente;
  - o desempenho piora com o dano (*vehicle performance degradation*);
  - armas, como a espingarda, disparadas pelo parceiro.
- **Cenário e câmera:**
  - uma cidade fictícia com dezenas de km de ruas;
  - dia/noite e chuva/neblina;
  - narração no estilo do programa de TV;
  - replay com vários ângulos de câmera.
- **HUD:**
  - minimapa no canto inferior esquerdo;
  - indicador do alvo;
  - dano no canto superior esquerdo;
  - arma no canto superior direito.

**Como ficou no app:** as falas, os nomes e a cidade são originais, e nada foi copiado do jogo.

| Jogo | App (od-perseguicao.js) |
|---|---|
| tipos de missão | Perseguição, Corrida até a ocorrência, Escolta de autoridade (com atacante), Patrulha livre (chamados da Central) |
| viaturas | sedã (modelo "viatura"), SUV, interceptor esportivo, picape (física própria de cada modelo; giroflex no teto quando não é o modelo viatura) |
| parceiro atira | F: espingarda (6 no pente + 30), recarga, acerto cai com a distância, tiro no pneu reduz a velocidade máxima |
| abalroar / PIT | batida na lateral traseira faz o suspeito rodar e parar ~2,5 s; outras batidas tiram velocidade |
| dano degrada | mesmo sistema de dano dos carros (fumaça, fogo); viatura ≥ 80 % = missão perdida; suspeito ≥ 80 % = motor inutilizado |
| narrador / rádio | legendas originais + voz do navegador (speechSynthesis, opcional); mensagens da Central com rumo (norte, sul…) |
| câmeras e replay | perseguição, helicóptero, painel, rua (TV); gravação a 10 amostras/s e replay com as mesmas câmeras |
| HUD e minimapa | dano (sup. esq.), arma (sup. dir.), tempo/distância (topo), minimapa 2D com o suspeito |

**IA do suspeito:**
- Dirige pelo grafo de ruas do trânsito (vias e cruzamentos) em pista de faixa, freando para as curvas.
- Em cada cruzamento escolhe a saída que mais o afasta da viatura, com um pouco de acaso.
- Fura o trânsito batendo e ignora semáforos.
- **Prisão:** quando o suspeito fica parado e a viatura para ao lado.
- **Fuga:** quando ele passa de 220 m de distância por 12 s, ou quando o tempo acaba.

**Sirene:** os carros autônomos à frente da viatura encostam à direita e reduzem a velocidade. Foi feito com um gancho pequeno no od-transito.

## 2. Minimapa 2D como textura

O minimapa usa uma instância própria do `Map2DRenderer` num canvas fora da tela, de 1024², com lado = 6 × raio.

- **Quando a textura é refeita:**
  - quando a assinatura do mapa muda (ignorando carros e pessoas, que andam o tempo todo);
  - quando o zoom muda;
  - quando a câmera chega perto da borda da região desenhada.
- **O resto do tempo:** a janela só recorta e gira a textura, cerca de 12 vezes por segundo (`drawImage`).
- **Medido no teste:** em 8 quadros a textura não foi refeita nenhuma vez; ao andar 200 m, foi refeita uma vez.

## 3. Botão voltar do Android/iOS em app web

Fontes: [Framework7 — PWA and back button on Android](https://forum.framework7.io/t/pwa-and-back-button-on-android/11891), [Framework7 — Android hardware back button & pushState](https://forum.framework7.io/t/android-hardware-back-button-pushstate-problem/12008), [Ionic — PWA back button not closing modal](https://forum.ionicframework.com/t/ionic-4-pwa-back-button-not-closing-modal/148663), [Mozilla Bugzilla 1935935](https://bugzilla.mozilla.org/show_bug.cgi?id=1935935).

- **Técnica:** o app empilha uma entrada "guarda" no histórico (`history.pushState`). O voltar do sistema dispara `popstate`; a guarda é empilhada de novo e o app faz o voltar dele.
- **Ordem do voltar do app:**
  1. fecha a janela da frente;
  2. sai do 3D;
  3. volta para a tela anterior;
  4. sem tela anterior, não faz nada.
- **Detalhes:**
  - o Chrome ignora, no botão voltar, entradas criadas sem gesto do usuário, então a guarda é recriada no 1º toque;
  - no navegador do PC nada muda.

## 4. Por que o prédio como objeto único é muito mais rápido

Fontes: [three.js forum — otimizar draw calls](https://discourse.threejs.org/t/how-to-optimize-draw-calls-in-three-js-when-updating-polyline-in-real-time/69203), [three.js forum — geometria complexa](https://discourse.threejs.org/t/what-is-the-most-efficient-way-to-render-complex-geometry/25326), [three.js forum — mesclar com grupos de material](https://discourse.threejs.org/t/merge-buffer-geometries-with-multiple-materials-and-groups/5264).

1. **Chamadas de desenho:**
   - Cada malha visível custa, na CPU, uma chamada de desenho: troca de material, envio de matrizes e estado do WebGL.
   - O objeto único funde tudo o que tem o mesmo material: são cerca de 18 chamadas para o exterior inteiro.
   - A versão de peças tem milhares de malhas: paredes, portas, PCs, cabos e cada cadeira.
2. **Custo por objeto fora da GPU:**
   - Cada peça é uma entidade do mapa, com dados, pick, lista de culling, nó do grafo de rede/elétrica e cabos.
   - Cada quadro percorre essas listas para o culling, a mira, as matrizes e o limite de objetos.
   - Com cerca de 9 mil peças, só esse trabalho já come o quadro.
3. **Setores:**
   - O objeto único só cria o interior do andar onde a câmera está, mais os núcleos dos andares vizinhos, e descarta o resto.
   - A versão de peças mantém todas as peças existindo; o culling só esconde.
4. **Construção e memória:** montar e descartar milhares de malhas, materiais e caixas de colisão é caro. No objeto único as texturas e os materiais são compartilhados.

## 5. Limite de objetos por quadro (peças)

- **Causa do "2215 com limite 100":** a lista do orçamento só tinha as malhas do culling por distância. Paredes, portas, PCs, interruptores e cabos de rede ficavam fora e eram desenhados sempre.
- **Correção:**
  - essas entidades e cada cabo entram no orçamento como unidades de peso 1;
  - o índice é refeito só quando a cena muda.
- **Medido:** com o limite em 100, o rodapé mostra 100 desenhados, e as malhas visíveis caíram de 737 para cerca de 370.

## 6. Faces, vértices e arestas no rodapé

- **Como é contado:** um embrulho em `renderBufferDirect` conta só o que a câmera principal desenhou, sem os passes de sombra.
  - Vértices são contados pelo índice (ou pela posição).
  - Faces são triângulos.
  - Arestas únicas são calculadas uma vez por geometria, com orçamento de 3 ms por quadro. Até lá a contagem fica marcada como "≈".
- **Observação:** malhas instanciadas contam todas as instâncias.

## 7. Revestimento (lajota/azulejo)

- **Geometria:**
  - a malha é clonada e escalada para fora pela espessura da peça (1,2–1,5 cm), o que dá um volume pequeno acrescentado;
  - as UVs são recalculadas por projeção de caixa, em unidades da peça.
- **Material:** uma textura de canvas com rejunte, compartilhada por tipo e cor.
- **Tipos:**
  - lajota 30×30;
  - porcelanato 60×60;
  - azulejo 15×15;
  - metrô 20×10 (desencontrado);
  - pastilha;
  - pedra 40×40.
- **Limitação:** em formas curvas a escala uniforme é aproximada.

## 8. Prédio, cidade e mapa por descrição

- **Interpretador em português:**
  - número de andares;
  - forma (retângulo, L, U, H, T, cruz, duas torres, escalonado, rampa de skate);
  - dimensões;
  - elevadores, escadas, banheiros, copas, sala de disjuntores, câmeras, heliponto;
  - fachada e uso;
  - nome entre aspas;
  - "N andares no meio".
- **Exemplo do pedido** ("22 andares, rampa de skate com duas alas…"):
  - as alas ficam com 22 andares;
  - a parte central desce em curva, com n = Nmín + (N − Nmín)·|t|^2,2.
- **Cidades:** o texto vira o mapa ASCII do gerador de cidade.
- **Listas** ("duas escolas e uma torre de relógio"): cada item vira um objeto do catálogo, montado em fila pelo "Montar por descrição".
