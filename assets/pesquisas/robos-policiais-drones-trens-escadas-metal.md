# Pesquisa 69 — 256ª rodada (19/10/2026)

Robôs policiais humanoides e drones patrulheiros (ossos, rotinas, visão pelo robô, scripts), trens na listagem dos objetos (composição, carro motor e vagão), escadas de metal (alumínio portátil, marinheiro e de incêndio) e o modelo "Canteiro com arbustos".

## 1. Canteiro de pedra grês
- O modelo "Canteiro em L com arbustos" passou a se chamar **"Canteiro com arbustos"**. A forma (retangular/quadrado ou em L) é escolhida no campo **Formato**.
- A chave interna `em_L` foi mantida, assim os mapas salvos continuam abrindo. O modelo começa com o formato em L.

## 2. Robôs humanoides usados na China (referência para os robôs policiais)

| Robô | O que interessa para o projeto |
|---|---|
| **EngineAI PM01** (Shenzhen) | 1,38 m, 23 graus de liberdade: 6 por perna, 5 por braço e cintura que gira 320°; anda a até 2 m/s. Patrulhou com a polícia de Shenzhen em 2025 usando colete refletivo, apertando mãos e respondendo a comandos de voz. |
| **Unitree H1** | 1,80 m, 47 kg, até 3,3 m/s; pernas com joelho e tornozelo de alto torque. |
| **UBTech Walker S** | Humanoide industrial de 1,7 m, com mãos de vários dedos. |
| **"Hangxing nº 1"** (Hangzhou, dez/2025) | Robô agente de trânsito no cruzamento. Faz os gestos padronizados de "pare", "siga" e "dobre", usa apito eletrônico, tem câmeras que detectam infrações (capacete, faixa de pedestres) e bateria de 6 a 8 h com troca rápida. |

- **Estética:** dos filmes "A.I. Inteligência Artificial" (2001) e "Eu, Robô" (2004) veio só a ideia geral — casca metálica reluzente, juntas aparentes, rosto liso com visor. Nenhum personagem foi reproduzido.
  - Os robôs têm desenho próprio: elmo cromado, visor ciano, crachá "POLÍCIA", giroflex nos ombros e pistões nas articulações.
  - Modelos: patrulheiro, agente de trânsito (colete e luvas brancas), tático (titânio) e compacto.
- **Ossos (rigid skinning):**
  - Um esqueleto `THREE.Skeleton` de 23 ossos: pelve, coluna, peito, pescoço, cabeça, e de cada lado ombro, cotovelo, mão, dedos, polegar, quadril, joelho, tornozelo e artelho.
  - Cada peça fica presa a um osso com peso 1, e todas as peças do mesmo material formam **uma** `SkinnedMesh`. Resultado: 4 a 6 chamadas de desenho por robô, e só as matrizes dos ossos vão à placa de vídeo.
  - As poses são procedurais, com transição suave por amortecimento exponencial: andar/correr, gestos de trânsito, saudar, apontar, investigar, recarga e falar.
  - Nível de detalhe: o robô é animado a cada quadro até 30 m, a cada 2 quadros até 80 m e a cada 4 quadros além disso. Fica oculto a mais de 200 m (600 m para os drones).
- **Drones patrulheiros:** quadricóptero, hexacóptero e VTOL.
  - Sobrevoam em "cortador de grama" o retângulo que envolve todos os objetos do mapa, mais uma margem.
  - Têm gimbal com câmera, holofote à noite, trem de pouso que recolhe e voltam à base para recarregar.
  - Seguem o alvo que a central indicar.
- **Rotinas (ligam e desligam no painel e por script):** patrulha, trânsito, abordagem, atendimento, vigia, recarga e outras.
  - Há uma central de chamados que despacha o robô mais próximo.
  - "Ver pelo robô": câmera em primeira pessoa com HUD; funciona mesmo enquanto o robô executa as rotinas.

## 3. Trens na janela Objetos
- **Trem (composição completa, parada):** 2 a 10 carros com engate de 0,8 m e cabine nas duas pontas.
- **Carro motor:** cabine do maquinista, truques motores e pantógrafo nos trens de catenária.
- **Vagão:** carro reboque, sem cabine.
- **Modelos** (os mesmos carros da ferrovia, com comprimento × largura × altura da caixa):

  | Modelo | Medidas |
  |---|---|
  | Metrô | 21,0 × 3,10 × 3,55 m |
  | Metropolitano vermelho | 20,0 × 3,0 × 3,7 m |
  | VLT | 12,0 × 2,65 × 3,4 m |
  | Metropolitano inox | 21,5 × 2,98 × 3,65 m |

- **Opções:**
  - Sobre trilhos: lastro, dormentes a cada 0,6 m e bitola de 1,60 m.
  - Portas abertas.
  - Número de carros.

## 4. Escada de alumínio portátil (OSHA 1910.23 / 1926.1053; ANSI A14.2)
- Degraus a cada 25 a 36 cm (no projeto: 30 cm). Largura livre de pelo menos 29 cm (11,5 in).
- **Regra 4:1:** a base fica afastada 1/4 da altura de apoio, o que dá cerca de 75,5° com o chão. A escada deve passar 1 m (3 ft) acima do ponto onde a pessoa desembarca.
- **Extensível:** dois lanços com sobreposição mínima de cerca de 1 m (3 ft), guias, travas de degrau, roldana e corda.
- **De abrir (tesoura):** degraus planos de 9 cm e abridores travando as pernas. O tampo do alto **não** é degrau.
- **Plataforma:** plataforma no alto com guarda-corpo de cerca de 90 cm.
- **No 3D:**
  - W sobe e S desce; Espaço solta.
  - E pega a escada e leva junto, deitada ao lado do corpo.
  - E de novo apoia a escada à frente, virada para quem a colocou.

## 5. Escada marinheiro (NR-35, anexo III; NR-12; normas técnicas de concessionárias)
- **Medidas:**
  - largura de 40 a 60 cm entre montantes;
  - degraus a cada 25 a 30 cm, com Ø de 19 a 25 mm, a pelo menos 15 a 20 cm da parede.
- **Proteção:**
  - gaiola a partir de 2,0 a 3,0 m do piso;
  - sem gaiola, trava-quedas em trilho ou cabo (linha de vida vertical).
- **Lances e plataformas:** lances de no máximo 6 m, com plataformas de descanso quando a escada passa de cerca de 10 m. Os lances são desalinhados.
- **Saída e fixação:** os montantes passam 1,10 a 1,20 m acima do topo. Fixações com mãos-francesas chumbadas a cada 2 m, no máximo.
- **Atenção:** a Portaria MTE nº 1.259/2026 alterou o anexo III da NR-35. Confira o texto vigente antes de usar estas medidas num projeto real.
- **Modelos:** sem gaiola, com gaiola, com trava-quedas, alta (com plataformas de descanso) e galvanizada.
- **No 3D:** no alto, segurando W, a pessoa passa para a laje ou cobertura, se houver piso lá.

## 6. Escada de incêndio externa (Nova York — Multiple Dwelling Law §53)
- **Sacadas:**
  - profundidade de pelo menos 3 ft (0,91 m);
  - piso em grade de barras chatas;
  - guarda-corpo com corrimão superior (1,07 m), intermediário, rodapé e balaústres.
- **Escadas entre as sacadas:**
  - inclinação de no máximo 60°;
  - piso de pelo menos 6 in (15 cm) e espelho de no máximo 9 in (23 cm);
  - sentido alternado a cada andar;
  - alçapão de 21 × 28 in na sacada de cima.
- **Sacada mais baixa:** fica a no máximo 16 ft (4,88 m) da calçada e tem a **escada de descida** (drop ladder, 15 in de largura). Ela fica recolhida, pendurada sob a 2ª sacada, e desliza até o chão.
- **Cobertura:** escada "pescoço de ganso" (gooseneck) da última sacada até a cobertura.
- **Material:** ferro ou aço pintado, com mãos-francesas chumbadas na fachada.
- **No 3D:**
  - as sacadas e as escadas são piso em vários níveis — `Mapping.alturaDoPiso` repassa o limite de alcance;
  - o guarda-corpo segura quem está na sacada;
  - mirando nela, E baixa ou recolhe a escada de descida.

Mapa de exemplo: `assets/exemplos/mapa-exemplo-256-robos-trens-escadas.json`. Ele tem:
- um cruzamento com semáforos, os 4 tipos de robô, 2 drones e um carro autônomo;
- os trens: composição, carro motor, vagões e VLT;
- as 4 escadas de alumínio, 2 escadas marinheiro e a escada de incêndio, encostadas em blocos de 6 m e 16 m;
- o canteiro com arbustos (formato em L).

### Fontes
- [Interesting Engineering — China's humanoid robot cops](https://interestingengineering.com/innovation/china-humanoid-robot-cops)
- [Shenzhen Government Online — robôs humanoides na cidade](https://www.sz.gov.cn/en_szgov/news/latest/content/post_12010214.html)
- [Interesting Engineering — China deploys humanoid traffic robot](https://interestingengineering.com/ai-robotics/china-deploys-humanoid-traffic-robot)
- [eHangzhou — Hangzhou debuts first AI traffic officer](https://www.ehangzhou.gov.cn/2025-12/02/c_295763.htm) · [AI traffic robot "Hangxing-1"](https://www.ehangzhou.gov.cn/2025-12/04/c_295779.htm)
- [Unitree H1 — especificações](https://unitree.com/h1)
- [OSHA 3124 — Stairways and Ladders](https://osha.gov/Publications/osha3124.pdf) · [Requisitos OSHA 1910.23 / 1926.1053](https://wcsafety.com/blogs/reference/osha-ladder-requirements)
- [SindusCon-SP — Anexo III (Escadas) da NR-35](https://sindusconsp.com.br/wp-content/uploads/2026/05/Anexo-III-Escadas-da-NR.35-Gianfranco.pdf) · [Portaria MTE nº 1.259 — alteração do anexo III da NR-35](https://www.gov.br/trabalho-e-emprego/pt-br/assuntos/inspecao-do-trabalho/seguranca-e-saude-no-trabalho/sst-portarias/2026-1/portaria-mte-no-1-259-alteracao-do-anexo-iii-da-nr-35.pdf)
- [Jormax — escada tipo marinheiro (catálogo técnico)](https://jormax.com/wp-content/uploads/jormax-escada-tipo-marinheiro-4.pdf)
- [Sanepar — Nota técnica 03, meios de acesso e proteção](https://site.sanepar.com.br/sites/site.sanepar.com.br/files/informacoes-tecnicas/mps-versao-2023/nota_tecnica_03_meios_acesso_protecao_r4.pdf)
- [N.Y. Multiple Dwelling Law §53 — fire escapes](https://newyork.public.law/laws/n.y._multiple_dwelling_law_section_53)
- [NYC DOB — 1 RCNY 15-10 (inspeção de escadas de incêndio)](https://www.nyc.gov/html/dob/downloads/rules/1_RCNY_15-10.pdf)
- [HUD — NSPIRE Standard: Fire Escape](https://www.hud.gov/sites/dfiles/PIH/documents/NSPIRE-Standard-Fire-Escape_20230620.pdf)
- [Fire Engineering — The dangers of fire escapes](https://www.fireengineering.com/fire-prevention-protection/the-dangers-of-fire-escapes/)
- three.js — `SkinnedMesh`, `Skeleton`, `Bone` (documentação r160).
