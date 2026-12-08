# Pesquisa da 282ª rodada (23/10/2026)

## 1. Rampa de acesso (ABNT NBR 9050)
- Inclinação **i = h × 100 / c** (h = desnível, c = comprimento horizontal). Até 5 % é calçada inclinada; de 5 % a 8,33 % é rampa, com desnível máximo por segmento e **patamares** (≥ 1,20 m no sentido do movimento) entre segmentos e nas mudanças de direção — base do aviso "NBR" do painel e dos formatos reto/L/U com patamar.
- Corrimãos dos dois lados a **0,92 m e 0,70 m**, prolongados ≥ 0,30 m nas pontas, com seção circular de 30–45 mm **contínua** (a ponta não pode afinar) — no modelo o corrimão é um tubo dobrado com raio de curvatura e tampa, a mesma seção de ponta a ponta.
- Guia de balizamento (≥ 5 cm) nas bordas livres.

## 2. Granilite (piso fundido / placas)
- Mistura de cimento com granilha de mármore/granito, polida; aplicado em quadros separados por **juntas plásticas** ou metálicas (placas de ≈ 1 × 1 m, ou faixas), em cores claras e escuras alternadas para desenhar padrões — no modelo: placa clara/escura configurável (PisosReferencia), UV em metros sobre o topo inclinado da rampa.

## 3. Junta denteada e amarração da alvenaria
- Em especificações de obra ("alvenaria de vedação"), a ligação parede–pilar e parede–parede é feita pela **amarração** (fiadas alternadas que avançam meio tijolo, trançando) ou deixando **esperas** (junta denteada: dentes nas fiadas alternadas) para a continuação; na ligação com pilar de concreto usam-se ferros-cabelo/telas a cada 2 fiadas.
- O dente é um tijolo inteiro saltado, com a junta de assentamento **embaixo** dele; em cima do dente não há argamassa até a próxima etapa da parede encostar (por isso o "cimento em cima do dente" ficou opcional e desligado).

## 4. Implementação (desempenho e z-fighting)
- Muitos tijolos como peças separadas = muitos vértices; opções: **juntar as geometrias por material** (já é o que o Pecas faz), **InstancedMesh** (uma chamada para milhares de cópias iguais) ou **uma caixa por fiada com textura** de tijolo + junta em metros, gerando geometria só nas pontas (dentes) — escolhido como opção "Parede com uma textura": 6 faces por fiada.
- **Z-fighting** acontece quando duas faces ficam no mesmo plano (o núcleo de argamassa tinha o topo no plano do topo da última fiada). Soluções: não gerar faces coplanares (afastar ≥ alguns mm, ou não gerar faces internas) ou `polygonOffset` no material de cima. No modelo: núcleo começa 2 mm acima e termina 3 mm abaixo; na opção de textura, as faces internas nem existem.
- Alinhamento com a textura do revestimento do pilar: a plaqueta usa UV = coordenada/tamanho (fiadas de 8 cm a partir da origem da malha, juntas verticais a cada 24 cm, deslocadas 12 cm nas fiadas pares) — os dentes seguem as mesmas fiadas e começam numa junta vertical.

## 5. Caminhão compactador de carga traseira
- A **tampa traseira (tailgate)** carrega o funil (hopper), a placa varredora/compactadora e o elevador de contêineres; o ciclo de compactação varre o lixo do funil para dentro da caixa. Na descarga, a tampa é erguida por cilindros e o lixo é empurrado pela placa ejetora ou a caixa **bascula** — só com a tampa toda aberta (intertravamento).
- Prompt do usuário (dirigibilidade): rotação da roda = distância / raio; esterço por **Ackermann** (modelo de bicicleta, R = L / tan δ; tan δᵢ = L / (R − t/2), tan δₑ = L / (R + t/2)); volante sincronizado; câmbio −1 … 6 com rpm, marcha lenta e limite; faróis SpotLight; tampa ~60° em tween lento; basculamento 45° só com a tampa aberta.
- Câmbio do modelo: relações 6,0 / 3,8 / 2,3 / 1,4 / 1,0 / 0,75, diferencial 4,1, ré 6,5, roda R = 0,52 m; marcha lenta 800 rpm, troca para cima a 2 100 rpm, para baixo a 1 000 rpm, corte 2 600 rpm.

## 6. Maranta
- *Maranta leuconeura* (planta-oração): folhas ovais com listras/nervuras marcadas sobre pecíolos finos, que se erguem e inclinam; forma touceiras densas — no modelo: talos finos marrons inclinados enchendo o topo do canteiro, folhas listradas e algumas folhas secas.

## Fontes
- ORSE/CEHOP-SE — especificação de alvenaria: https://orse.cehop.se.gov.br/esp/ES00066.pdf
- Prefeitura de Humaitá — especificações técnicas (alvenaria, amarração): https://humaita.rs.gov.br/wp-content/uploads/2021/09/Especificacoes_Tecnicas_.pdf
- E. M. S. Moreira, dissertação EESC-USP (ligações em alvenaria): https://producaocientifica.eesc.usp.br/producao/2007ME_ElianMarcosdaSilvaMoreira.pdf
- three.js forum — z-fighting: https://discourse.threejs.org/t/fix-z-fighting-issues/13506 · https://discourse.threejs.org/t/z-fighting-among-triangles/53752
- three.js — InstancedMesh: https://threejs.org/docs/pages/InstancedMesh.html · juntar geometrias: https://discourse.threejs.org/t/how-to-merge-multiple-geometries/42257
- Garbage truck (Wikipedia): https://en.wikipedia.org/wiki/Garbage_truck
- US4029224 — Tailgate for a rear loading refuse vehicle: https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/4029224
- US6234739B1 — Compaction mechanism for refuse vehicles: https://patents.google.com/patent/US6234739
- MathWorks — ackermannKinematics: https://www.mathworks.com/help//releases/R2021a/robotics/ref/ackermannkinematics.html
- Isaac Sim — Ackermann steering: https://docs.isaacsim.omniverse.nvidia.com/5.1.0/py/source/extensions/isaacsim.robot.wheeled_robots/docs/ogn/OgnAckermann.html
- Granilite — dicas de uso: https://blog.se.com/br/residencial/2019/07/26/como-usar-granilite-confira-algumas-dicas · juntas plásticas: https://www.aecweb.com.br/produto/juntas-plasticas/4654
- NBR 9050 (rampas) — questões e projetos de referência: https://questoes.grancursosonline.com.br/questoes-de-concursos/arquitetura-circulacoes-verticais-e-horizontais-402955
- Maranta leuconeura: https://en.wikipedia.org/wiki/Maranta_leuconeura · https://www.rhs.org.uk/plants/119598/wd/details
