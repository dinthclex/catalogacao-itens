# Fluidez no desenho por software: o que engines e programas 3D fazem e o que entrou no app (378ª)

Pergunta da rodada: como engines e programas de modelagem mantêm a navegação fluida, e o que disso serve para um navegador **sem placa de vídeo** (quem desenha é o processador, pelo WARP do Windows ou pelo SwiftShader do Chrome).

## O que as fontes dizem

| Fonte | O que faz | Números |
|---|---|---|
| 3ds Max — *Adaptive Degradation* | Enquanto se navega, os objetos caem para representações mais simples (até caixas) e voltam quando o mouse para. | *Maintain Frames Per Second*: 10 por padrão; *Improve Quality Progressively* ligado; *Never Degrade Selected* ligado |
| Navisworks | O que não dá tempo de desenhar no quadro é deixado de fora e aparece quando a navegação para. | — |
| Microsoft — guia do WARP | O desenho por software compila os shaders para SSE/AVX e divide o trabalho entre os núcleos. Recomenda baixar resolução e qualidade ao máximo; lotes grandes ajudam; filtro de textura é caro. | — |
| Unreal — *shader stuttering* | As travadas vêm de compilar shaders na hora do uso: a saída é ter poucos *pipelines* e prepará-los antes. | — |
| Unity — *Dynamic Resolution* e *Occlusion Culling* | Baixa a resolução de desenho por quadro; não desenha o que está atrás de paredes. | escala mínima 0,5 |
| Android — *Frame Pacing* | Intervalos desiguais (49, 16, 33 ms) parecem travada mesmo com a mesma média. | — |
| Gaffer on Games — *Fix Your Timestep* | O movimento usa o tempo real, em passos pequenos e fixos. | — |
| Intel — *Masked Software Occlusion Culling* | Testar no processador o que está escondido compensa. | 3× mais rápido que o método anterior, 98 % da precisão |
| Intel — otimização no Unreal 4 | Menos triângulos por nível de detalhe e menos chamadas. | LOD de 568 para 28 triângulos; chamadas de 569 para 143 |

## O que foi medido no app (2 núcleos, sem placa de vídeo, 7.436 objetos)

1. Cada chamada de desenho custa cerca de 0,1 ms e cada mil triângulos, 0,07 ms.
2. O que mais pesa é o número de pixels: 0,2 ms a cada mil. Trocar o filtro da textura ou tirar as texturas quase não muda; as luzes por ponto, sim.
3. A interface custava tanto quanto o desenho: mira, cortes, mais de 200 temporizadores e uma animação de CSS sem fim.
4. As travadinhas longas vinham de refazer tudo de uma vez: listas de corte (30 a 50 ms), peças simplificadas (60 a 120 ms) e limpeza de memória (300 a 700 ms).

## O que entrou

- **Célula única** (`js/celula-unica-378.js`): cada quadrado de 12 m vira uma malha só, com as texturas empilhadas (`TEXTURE_2D_ARRAY`), luz calculada no vértice e cinco níveis de detalhe escolhidos pelo erro em pixels, em blocos de 3 m desenhados do mais perto para o mais longe.
- **Oclusão por software** (`js/oclusao-software-378.js`), a técnica do artigo da Intel em versão pequena: até ~700 triângulos grandes e opacos (paredes com os vãos de verdade, pisos, lajes, telhados) são pintados pelo processador numa imagem de profundidade de 160 × 96, e a caixa de cada bloco de 3 m, de cada parte que se mexe e de cada peça solta é comparada com ela. Vale ao ar livre e entre andares. Custa cerca de 0,6 ms por quadro; olhando para uma parede, 81 mil triângulos viraram 8 mil.
- **Cuidado com a grade de oclusão 2D** (`js/oclusao-cena.js`): a célula tem 0,5 m e bastava a parede entrar um pouco nela para a célula inteira tapar. Numa porta de 0,9 m, as células dos dois batentes fechavam o vão, e a parede do fundo da sala vizinha sumia. Agora a ponta solta de uma parede não tapa a célula em que termina, e as malhas das células são cortadas só pela oclusão por software, bloco a bloco. Conferência: 172 posições sorteadas em cinco mapas, com e sem oclusão; só mudou o que se mexe sozinho.
- **Nível de detalhe e luz**: ao simplificar, o canto de uma face pode ficar com o vértice da face vizinha (a crista de cima de uma telha de 6 mm, o canto arredondado de uma caixa) e pegar a luz dela: o telhado e as paredes compridas ficam manchados, um tom por célula. Depois de cada simplificação, cada canto procura, a menos de 1,5 × o erro do nível, o vértice cuja normal combina com a face. No mapa do prédio médio, a área com a normal errada caiu de 12 % para 0,06 %.
- **Neblina na cor de tela**: o three.js mistura a neblina depois da conversão de cor. Misturada na conta linear, ela clareia demais o que é escuro (a 20 m, uma porta preta saía cinza).
- **Metal sem mapa de ambiente**: no material padrão a cor difusa cai com a metalicidade. A malha da célula tem de fazer a mesma conta, senão a ferragem muda de cor ao ser mexida.
- **Peça fina e nível de detalhe**: a conta de erro é por superfície, e um aro de 4 cm pode perder metade da grossura sem passar do limite. A 11 m ele tem 1 pixel e vira um pontilhado. Cada pedaço solto é medido sozinho: o que tem de 0,5 a 3 vezes o erro do nível (a espessura sai de 4 × volume ÷ superfície) fica com os triângulos do nível anterior. Custa de 8 a 20% mais triângulos e não muda o tempo do quadro de forma mensurável.
- **`polygonOffset` numa malha só**: o de verdade tem uma parte que cresce com a inclinação da face. Copiada só a parte fixa, um piso 8 mm abaixo da laje sumia visto de longe. A conta precisa do tamanho do pixel e da tangente do ângulo.
- **Textura comprida em camada quadrada**: o nível de *mipmap* sai pela direção mais apertada. Um letreiro 9:1 esticado em 512 × 512 virava borrão a 10 m. A imagem entra repetida k vezes na camada (k = potência de 2 mais perto da proporção) e o uv é dividido por k.
- **Emissivo sem mapa**: brilho branco por igual em cima de um desenho apaga o desenho. Placa, visor e letreiro acesos usam o próprio desenho como `emissiveMap`.
- **Partes que se mexem numa malha só**: como a *skinning* rígida das engines. Cada vértice sabe o número da sua parte e busca a matriz dela numa textura reescrita a cada quadro. No mapa só de objetos animados, vendo do meio, 597 chamadas de desenho viraram 125 (contando também o corte do que está escondido).
- **Luz pontual e farol só onde chegam**: as 6 luzes que o app mantém na cena eram calculadas em cada ponto da tela mesmo apagadas (metade do custo das células), e cada farol aceso entrava na conta de tudo. Agora a malha fora do alcance não calcula, e só os focos mais próximos iluminam.
- **Degradação ao mover**: com o quadro lento e a câmera andando, aceita mais erro; parou, o detalhe volta em cerca de 3 quadros.
- **Trabalho de fundo em outra thread** (Worker): a simplificação das peças não prende mais o quadro.
- **Orçamento por quadro**: montagem do cenário, cortes, mira e temporizadores dividem fatias curtas; o que é caro espera a câmera parar.
- **Sombreadores prontos antes de precisar** (`js/residencia-chunks.js`, `js/desempenho.js`), o *PSO precaching* do artigo da Unreal: o three.js compila um programa por material para cada número de luzes, e esse número mudava (lâmpada apagada contava, luz nova entrava com atraso, e o preparo antecipado usava outra conta). Agora ele é fixo: 200 programas viraram 100 no mapa com um de cada objeto. E, com a câmera parada, cada combinação de programa, formato de vértices e estado que ainda não apareceu é desenhada uma vez num ponto só da tela. O pior quadro da primeira volta da câmera caiu de 1,7 s para 0,23 s.
- **Passo de tempo real**: abaixo de 20 quadros por segundo o personagem andava em câmera lenta; agora anda na velocidade certa, em passos de até 0,05 s.
- **Foto por face nos gabinetes** (`js/gabinete-simplificado-365.js`): o modelo detalhado é desenhado uma vez, de frente para cada lado, só com a cor das peças (sem luz), e a imagem vai num quadro de 2 triângulos no lugar das peças daquele lado. Uma caixa escura fecha o miolo. A foto é guardada por modelo, cor e peças, e serve a todos os iguais. Onze modelos: de 1.496 a 9.506 triângulos para 298 a 1.552. Vale para objeto visto quase sempre de frente e fechado; de muito perto falta profundidade, e aí voltam as peças.
- **Objeto comprido em trechos** (`js/celula-unica-378.js`): o nível de detalhe era um só por malha, escolhido pela distância até a parte mais próxima. Uma avenida de 3 km passa perto da câmera e saía inteira no nível fino: 39 mil triângulos cada uma, e onze delas enchiam o limite por quadro; os prédios da cidade de teste ficavam de fora. Acima de 120 m, cada trecho de 48 m tem o seu nível: de 459 para 288 mil triângulos no mesmo ponto, com os prédios à vista.
- **Corte de instâncias** (`js/objetos/od-marginais-viarias.js`): postes, placas e defensas de uma via são uma malha instanciada cada, e iam todos para o desenho. As instâncias ao alcance do plano de corte ficam na frente da lista, e a malha desenha só essas: de 138 para 62 mil triângulos nos postes.
- **Visor menor que um ponto**: o que não entra na célula (mostrador de elevador, plaqueta com desenho próprio) custa uma chamada mesmo sem aparecer. Abaixo de 0,7 ponto não é desenhado: 72 chamadas a menos na cidade.
- **Opções ideais** para quem não tem placa de vídeo (`js/render-soft-378.js`), aplicadas uma vez e reversíveis. Um botão repete a medição no próprio computador: gira 360° em quatro resoluções, conta os quadros e fica com a maior que segura a meta.

## Fontes

- [3ds Max — Adaptive Degradation](https://help.autodesk.com/cloudhelp/2015/ENU/3DSMax/files/GUID-24328F1A-BBB7-418A-9421-1B0DEEA8C7B3.htm) · [opções](https://help.autodesk.com/cloudhelp/2016/ENU/3DSMax/files/GUID-486136D3-3BCC-4A95-823B-3E7F9F75C2C4.htm)
- [Navisworks — desempenho](https://help.autodesk.com/cloudhelp/2020/ENU/Navisworks/files/GUID-1A87025C-F276-4978-847D-52CD63AF3F29.htm)
- [Microsoft — WARP](https://learn.microsoft.com/en-us/windows/win32/direct3darticles/directx-warp)
- [Unreal — shader stuttering](https://www.unrealengine.com/tech-blog/game-engines-and-shader-stuttering-unreal-engines-solution-to-the-problem)
- [Unity — Dynamic Resolution](https://docs.unity.com/en-us/engine/current/manual/cameras/resolution-scale/dynamic-resolution/introduction) · [Occlusion Culling](https://docs.unity3d.com/6000.2/Documentation/Manual/OcclusionCulling.html)
- [Android — Frame Pacing](https://developer.android.com/games/sdk/frame-pacing)
- [Gaffer on Games — Fix Your Timestep](https://gafferongames.com/post/fix_your_timestep/)
- [Intel — Masked Software Occlusion Culling](https://intel.com/content/www/us/en/developer/articles/technical/masked-software-occlusion-culling.html) · [Unreal Engine 4, parte 2](https://www.intel.com/content/www/us/en/develop/articles/unreal-engine-4-optimization-tutorial-part-2.html)
- [Codrops — cenas eficientes no three.js](https://tympanus.net/codrops/2025/02/11/building-efficient-three-js-scenes-optimize-performance-while-maintaining-quality/)
