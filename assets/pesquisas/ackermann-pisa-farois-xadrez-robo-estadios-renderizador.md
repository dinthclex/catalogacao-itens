# 317ª rodada — Ackermann, Torre de Pisa andável, faróis, xadrez com robô, estádios icônicos e renderização no catálogo

## 1. Geometria de Ackermann (modo estudo dos veículos)

- **Definição**: arranjo de ligações da direção que faz as rodas de dentro e de fora da curva descreverem circunferências de diâmetros diferentes; o centro de viragem fica na reta que prolonga o eixo fixo (traseiro). Os braços de direção são inclinados para dentro de modo que, com as rodas retas, seus prolongamentos se cruzam no centro do eixo traseiro; uma barra (ou a cremalheira) liga os braços.
- **Condição**: com L = entre-eixos e b = distância entre os pinos-mestres, `cot δe − cot δi = b / L` (sai de `tan δi = L/(R − b/2)` e `tan δe = L/(R + b/2)`). Porcentagem de Ackermann = (δi − δe)/(δi − δe ideal) × 100.
- **História**: Erasmus Darwin (1758, carruagens); Georg Lankensperger (Munique, 1816); Rudolph Ackermann, seu agente em Londres, patenteia (1817–1818, a Wikipédia em português diz 1817 e a inglesa 1818); Jeantaud e Bollée na França (fim do século XIX).
- **Na prática**: carros modernos não usam Ackermann puro — em alta velocidade os pneus trabalham com ângulo de deriva; corrida às vezes usa anti-Ackermann (menos temperatura nos pneus, pior em manobra). Vale sobretudo para baixas velocidades.
- **No app**: o quadrilátero articulado é resolvido de verdade (cada manga pelo comprimento fixo da barra/tirante, raiz mais próxima da anterior = continuidade); o batente sai do próprio mecanismo (quando o quadrilátero alinharia). Modo "ideal" com o centro arrastável e régua em mm, como no gif enviado (raio, ângulo externo e interno). Mecanismo 3D: KPI ~12° e cáster ~5° (McPherson), 8°/3° (eixo rígido); relação ~15:1 (carro), ~22:1 (ônibus/caminhão); pinhão de raio = braço·cos β / relação (≈ 9 mm no carro).
- **Moto**: `tan φ = v²/(g·R)`; contraesterço para iniciar a curva; R ≈ L/tan δ.

## 2. Faróis alto × baixo

- Farol baixo: linha de corte nítida e assimétrica (no halógeno sobe ~15° do lado do acostamento); inclinação inicial ~1 % (1 cm por metro — ex.: pré-inclinação de 1 % citada pela HELLA). A 0,65 m de altura e 1 %, o facho toca o chão a ~65 m.
- Farol alto: facho concentrado com eixo na horizontal (> 100 m), ofusca. Regulador de altura compensa a carga (nivelamento automático nos LED/xenônio).
- No app: cone visível (aditivo) com a BORDA DE CIMA do baixo caindo 1,5 % (a linha de corte) e a de baixo tocando o chão a ~3 m; alto reto, 110 m; mancha de luz no chão; SpotLights do carro dirigido com a mesma mira.

## 3. Torre de Pisa (andável)

- 294 degraus da escada helicoidal dentro da parede (≈ 17 cm cada até a cela dos sinos); 8 andares; poço central oco. No app: poço r = 3 m, corredor da escada entre 3,25 e 4,35 m, 75 degraus por volta (~3,9 voltas), portas nos patamares de cada galeria; lajes do poço e da galeria são piso; cela dos sinos e terraço (escada de marinheiro).
- Superfícies andáveis com a inclinação: o ponto (x, z) do objeto é levado ao referencial da torre para cada altura de piso h (`x' = (x + h·sen θ)/cos θ`, θ = −inclinação), testado no piso e devolvido na altura do mundo.

## 4. Estádios (prompt "1 prompt-IA estádio de futebol e otimização")

- **Maracanã**: capacidade atual 73.139 (≈ 78 mil no projeto de 2013); campo 105 × 68 m; cobertura de membrana de fibra de vidro com PTFE, tensionada, cobrindo 95 % dos lugares; reconstrução dos anos 2010 trocou os 2 anéis por um anel único.
- **Wembley**: 90 mil lugares; arco de 133 m de altura e 315 m de vão, 7 m de diâmetro interno; cobertura de 40.000 m² (13.722 m² móveis), 52 m acima do gramado; inaugurado em 2007 (Foster + Partners e HOK Sport/Populous).
- **San Siro**: 75.817 (limitado) / 80.018; 3º anel (1987–1990) sobre 11 torres de concreto com rampas helicoidais; 4 delas, nos cantos, sustentam a cobertura de vigas vermelhas (Ragazzi, Hoffer e Finzi); 2º anel com 19 rampas de 200 m.
- **Nanite**: é um recurso da Unreal Engine 5 (malha virtualizada em clusters, streaming e LOD por pixel na GPU) — não existe em WebGL/three.js. O equivalente no app: LOD por distância com transição em pontilhado, instâncias, impostores (planos recortados) para as colunas, texturas por distância e mipmaps com cobertura.
- **Material PBR + POM**: cor, normal, POM com passos mín./máx. pelo ângulo de visão (Configurações 3D), altura do relevo e **escala da textura**; **ORM empacotado** (R = oclusão, G = rugosidade, B = metal — a convenção do three.js para aoMap/roughnessMap/metalnessMap); **variação no mundo** contra a repetição (faz o papel dos decals) e **mistura com o terreno** na base (o papel da Runtime Virtual Texture).
- **Mipmapping e streaming**: mipmaps em todas as texturas; texturas de 256 px de longe e 1024 perto; mipmaps de cobertura nas texturas recortadas.

## 5. Xadrez

- Modos: eu mesmo (tabuleiro/câmera viram a cada lance), outra pessoa, computador (pretas/brancas). Robô humanoide fictício (desenho próprio) com braço de 2 segmentos por cinemática inversa analítica (lei dos cossenos, vetor polar para o cotovelo).

## Fontes

- Geometria de Ackermann — Wikipédia (pt): https://pt.wikipedia.org/wiki/Geometria_de_Ackermann
- Ackermann steering geometry — Wikipedia (en): https://en.wikipedia.org/wiki/Ackermann_steering_geometry
- HELLA TechWorld — distribuição da luz (farol baixo, alto, linha de corte): https://www.hella.com/techworld/br/tecnica/iluminacao/distribuicao-da-luz/
- Maracanã Stadium — Wikipedia: https://en.wikipedia.org/wiki/Maracan%C3%A3_Stadium
- Wembley Stadium — Wikipedia: https://en.wikipedia.org/wiki/Wembley_Stadium
- San Siro — Wikipedia: https://en.wikipedia.org/wiki/San_Siro
- Structurae — Wembley Stadium: https://structurae.net/en/structures/wembley-stadium
- Structurae — Stadio Giuseppe Meazza: https://structurae.net/en/structures/stadio-giuseppe-meazza
- Leaning Tower of Pisa — Wikipedia: https://en.wikipedia.org/wiki/Leaning_Tower_of_Pisa
- three.js — MeshStandardMaterial (aoMap/roughnessMap/metalnessMap): https://threejs.org/docs/#api/en/materials/MeshStandardMaterial
- Imagem de referência enviada pelo usuário: "geometria de Ackermann.png" (eixo, braços, barra e "Centre of turning circle"); gif da sistemática (raio, ângulo externo e interno); foto da manga de corrida com bandeja dupla.
