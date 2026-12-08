# Pesquisa da 283ª rodada (24/10/2026)

## 1. Calha-cocho em coberturas de abóbadas de concreto
- Na foto do usuário (cobertura de abóbadas de berço de concreto aparente com nervuras em arco), na borda da laje, no encontro de duas abóbadas — logo abaixo das nervuras —, há peças curtas em "V" de concreto claro que recolhem a água do vale e a lançam para fora da fachada: funcionam como **bica/gárgula** (buzinote) de concreto.
- "Cocho" é o canal aberto em V/trapézio (como o cocho de alimentar o gado). Em pré-moldados de concreto, as calhas aparecem como **viga-calha U** (até ≈ 10 m) e **viga-calha I** (canal embutido que leva a água às pontas, ≈ 40 cm de largura, 70–120 cm de altura), com buzinotes de extravasão contra entupimento (Manual Munte de pré-moldados).
- Medidas adotadas no modelo (faixas usuais de peças de concreto): bica curta 40–60 cm de comprimento, boca 30–45 cm, altura 15–25 cm, parede 4–6 cm, caimento 5–15 %; calha corrida no vale: boca 40–50 cm, fundo 20–25 cm, caimento ≥ 0,5–1 % (NBR 10844 — instalações de águas pluviais).
- Detalhes: ponta de trás fechada (bica em balanço), abas para embutir na borda da laje, **pingadeira** sob a boca (a água pinga em vez de escorrer por baixo).
- Implementação: seção extrudada com parede de espessura constante (cadeia de dentro = a de fora deslocada pela normal, cantos em esquadria), tampas que enchem só o canal (sem faces coplanares com a parede), caimento por rotação do conjunto.

## 2. Abóbada de berço — nervuras
- Nervuras (arcos) salientes por fora da casca: cada uma com posição, largura (ao longo da profundidade) e saliência; a profundidade é fatiada nas bordas de todas as nervuras e cada fatia usa a maior saliência que a cobre (sobreposição sem faces duplicadas).

## 3. Escada helicoidal (leque) com intradorso liso
- O fundo de um degrau em leque é uma superfície regrada (helicoide) cujo eixo é uma reta vertical no canto de dentro: os triângulos junto do eixo são verticais. A orientação deles pelo sinal da normal era arbitrária (metade sumia com o culling → "tiras transparentes"); agora entram com as duas faces e com a normal média do fundo (sombreado contínuo).

## 4. Caminhão compactador — caixa, comporta e cilindros
- Rear loader: a **tampa traseira** carrega o funil (hopper), a placa varredora/compactadora (sweep/slide) movida por cilindros hidráulicos laterais e o elevador de contêineres; a caixa tem **placa ejetora** empurrada por cilindro telescópico para a descarga; em basculantes, cilindro telescópico de 3–4 estágios na frente da caixa e articulação traseira no falso chassi.
- Folgas de roda: a carroceria e o piso da cabine precisam ficar acima do topo do pneu (pneu 275/80 R22.5 ≈ 1,04 m de diâmetro + folga de suspensão) e os degraus fora do giro do esterço.
- Limpadores: eixos na base do para-brisa, braço e palheta varrendo o vidro, motor com varão de articulação; modos desligado/intermitente/normal/rápido.

## Fontes
- Manual Munte de pré-moldados (calhas VCU/VCI, buzinotes): https://wwwp.feb.unesp.br/pbastos/pre-moldados/Manual%20Munte.pdf
- Processo construtivo e expressão das cascas em concreto armado no Brutalismo (Docomomo Brasil): https://anais.docomomobrasil.com/brasil/sdbr10/sdbr10-003/
- Tipos de abóbadas: https://engenharia360.com/tipos-de-abobadas-arquitetura-e-engenharia/
- Pré-fabricados de concreto (AECweb): https://www.aecweb.com.br/produto/pre-fabricados-de-concreto-fenix/46075
- Tesauro SIPA — gárgula/bica: https://vocabs.rossio.fcsh.unl.pt/pub/tesauro-sipa/en/page/c_0780b840?clang=pt
- Garbage truck (Wikipedia): https://en.wikipedia.org/wiki/Garbage_truck
- US6234739B1 — Compaction mechanism for refuse vehicles: https://patents.google.com/patent/US6234739
- US12397988B2 — Rear loading refuse vehicle with a modular packer: https://patents.google.com/patent/US12397988
- US4029224 — Tailgate for a rear loading refuse vehicle: https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/4029224
