# 236 — Serra de fita horizontal, serra circular de bancada e desfoque de movimento na rotação (365ª, lote 2)

## Serra de fita horizontal para metais (a "4×6" e a "7×12")
- **Arco basculante**: a carcaça dos dois volantes (o "arco") é articulada num pino na ponta do motor, com o eixo do pino perpendicular à fita.
  O arco desce girando em volta do pino e a fita corta sempre no MESMO plano (o plano da fita); a morsa prende a barra perpendicular a ele.
- **Fita**: laço fechado (ex.: 2 362 × 19 × 0,9 mm na 7×12; 1 638 × 12,7 × 0,6 mm na 4×6), 6 a 14 dentes por polegada (mais dentes para
  tubos e paredes finas: pelo menos 3 dentes na parede). Nos volantes ela corre DEITADA, apoiada na banda de borracha do aro; entre as guias,
  os rolamentos (2 de lado + 1 de encosto em cima, em cada guia) a TORCEM para ficar em pé, dentes para baixo — é o trecho que corta.
  Nas máquinas reais os volantes ficam inclinados uns 45° para a torção ser menor.
- **Velocidade da fita**: 20–40 m/min para aço inox e ferramenta, 40–80 m/min para aço carbono, até 100+ m/min para alumínio e latão
  (polias de 3 ou 4 degraus, ou redutor de rosca sem fim + motor de 0,37–1,1 kW).
- **Descida controlada**: cilindro hidráulico (amortecedor) entre a base e o arco, com válvula de agulha (vazão = velocidade de descida) e
  válvula liga/desliga que segura o arco parado em qualquer altura; algumas usam mola de contrapeso. Fim de curso no fim do corte: um batente
  aperta a chave e o motor desliga sozinho.
- **Fluido de corte**: tanque na base com emulsão de óleo solúvel (5–10 % em água), bomba elétrica pequena, mangueira até o bico na guia.
- **Morsa**: mordentes ATRÁS do plano da fita (a fita passa rente a eles), fuso com volante; batente de comprimento na frente.
- No app: o arco gira em volta do pino em (0,62; 0,80) m; fita torcida entre as guias; cilindro ligado a um braço do arco; barra = objeto à parte
  que vira dois no fim do corte (fresta de 1,3 mm).

## Serra circular de bancada
- Disco de 10" (254 mm), 3 000–5 000 rpm (≈ 40–65 m/s na ponta), fenda de 3 mm (largura dos dentes de metal duro), cunha separadora atrás
  do disco (impede a madeira de fechar no disco — o "coice"), coifa transparente, guia paralela (corte ao longo do veio) e esquadro de
  meia-esquadria (corte transversal).
- A peça é EMPURRADA pela mesa contra o disco (o disco não se move): no app ela anda pela mesa até passar inteira pelo disco, soltando
  serragem, e então vira duas (o eixo cortado é o que atravessa o plano do disco: ao longo do veio, a peça perde largura; no transversal,
  comprimento).

## Desfoque de movimento (motion blur) para peças que giram rápido
- **Por que aparece o "efeito roda de carroça"**: a 60 quadros/s, uma serra a 3 600 rpm gira 60 voltas/s = 1 volta por quadro; uma peça com
  n dentes/raios parece parada, girando para trás ou devagar (aliasing temporal). Acima de ≈ 20° por quadro o olho já não acompanha.
- **Motion blur por pixel** (pós-processamento com buffer de velocidade — McGuire et al. 2012, "A Reconstruction Filter for Plausible
  Motion Blur"; o efeito de câmera dos motores de jogo): uma passada extra na tela inteira por quadro, várias amostras por pixel; caro para o
  Ver em 3D com sombras e milhares de peças, e borra também a câmera.
- **Acumulação / cópias fantasma** (o "accumulation buffer" do OpenGL clássico feito só na peça): desenhar a peça mais N vezes, transparente,
  nos ângulos intermediários do quadro (θ − Δθ·i/(N+1)). Custo: N chamadas de desenho a mais, só enquanto gira rápido. É o escolhido.
- **Disco de desfoque** (blur disc, usado em hélices e rotores de helicóptero em simuladores de voo): acima de uma velocidade, um disco
  translúcido com faixas radiais no círculo varrido, e as pás de verdade ficam mais apagadas.
- No app (js/desfoque-movimento-365.js): Δθ medido por quadro em cada parte que gira; > 0,35 rad → 3 fantasmas (opacidade 0,42/0,28/0,16 ×
  força); > 1,2 rad → disco. Vale para serra circular, volantes, motores 361, minimotores, hélices, discos da Wimshurst, roda do dínamo.

Fontes: manuais de serras de fita 4×6 e 7×12 (Grizzly G0561/G9742, Jet HVBS-712), Starrett "Band saw blade selection", Freud/Bosch (discos de
10"), OSHA 1910.213 (cunha e coifa), McGuire et al. (2012, HPG), documentação de efeitos de rotor de simuladores (X-Plane "prop disc").
