# Caixinha de música e caixa surpresa por dentro; relojoaria do farol; animatrônicos (327ª rodada, 03/11/2026)

Base do modo estudo ampliado da caixinha de música e da caixa surpresa (`js/objetos/od-brinquedos-mecanicos.js`), da relojoaria do farol (`js/objetos/od-farol.js`) e dos atuadores dos animatrônicos. Complementa a nota da 326ª (`caixinha-musica-caixa-surpresa-animatronicos-palhacos.md`).

## Caixinha de música: peças, tamanhos, materiais

### Pente
- **Material:** aço.
- **Número de dentes:** os pentes têm tipicamente 36, 72 ou 144 dentes (Reuge). As caixinhas pequenas comuns, como a do objeto, têm poucos.
- **Fabricação de época (MMD):**
  1. Cortar o bloco no tamanho.
  2. Abrir as fendas dos dentes.
  3. Aquecer até o vermelho-cereja e temperar em óleo.
  4. Revenir acompanhando as cores do aço (prata → castanho → palha → azul-claro → azul-púrpura).
- **Fabricação na Reuge hoje:** os dentes vão a 800 °C e são temperados em óleo morno.
- **Nota:**
  - mais curto = mais agudo;
  - mais pesado depois do ponto de flexão = mais grave;
  - graves com **chumbo** soldado por baixo (MMD), hoje liga **Zamak** (Reuge).
- **Afinação:** compara-se a vibração com a nota e desbasta-se o dente com rebolo (Reuge).
- **Amortecedores** ("damping feathers") vão colados sob os graves para cortar o zumbido (Reuge).
- **Notas repetidas:** precisam de vários dentes iguais. Os fabricantes do séc. XIX contavam cerca de 1 s entre repetições do mesmo dente (MMD).

### Cilindro
- **Fabricação:**
  - tubo de latão;
  - furação conforme o arranjo;
  - pinos de fio de aço cortados num torno de "pinar".
- **Quantidade de pinos:** um cilindro de 72 notas pode ter mais de **1 200 pinos** (Reuge).
- **Cimento:** por dentro vai uma resina que veda os furos e prende os pinos. O cilindro gira com ela mole e depois os pinos são retificados na mesma altura (MMD, Reuge).
- **Cilindros com várias músicas:**
  - até 3 músicas num pente de 72 (Reuge);
  - no passado, até 12 músicas num cilindro (MMD);
  - nas **changeantes** o cilindro desliza de lado depois de cada volta (Reuge).

### Motor e regulador
- **Motor:** mola num tambor, com corda dada pela chave (Reuge).
- **Regulador:** controla a velocidade de desenrolar da mola.
- **"Second wheel" (MBSI):** a roda do regulador que engrena no **sem-fim** e, pelo pinhão do seu eixo, se liga ao trem do cilindro.

### Placa, corda e pente seccional
- **Placa (bedplate):** de latão, que também ajuda a ressoar (Reuge).
- **Corda:**
  - **key-wind:** chave solta, nas caixas antigas;
  - **lever-wind:** alavanca presa com catraca, típica de meados e fim do séc. XIX (MBSI).
- **Pente seccional:** dentes em grupos de 1 a 5 presos separadamente, associados ao fim do séc. XVIII e começo do XIX (MBSI).

### Tempo de fabricação e duração da música
- **Etapas:** um movimento passa por 16 etapas:
  - cilindro: arranjo, furação, pinagem, inspeção, cimento, retífica;
  - pente: estampagem, usinagem, corte, têmpera, solda do Zamak, afinação, amortecedores;
  - montagem.
- **Tempo:** leva quase três meses (Reuge).
- **Duração da música:** uma volta do cilindro de uma caixa comum dura cerca de 50 a 60 s (MMD). Era um ofício "muito bem guardado" por técnicos (MMD).

## História: a primeira e as posteriores
- **1796:** Antoine Favre-Salomon (Genebra) põe o mecanismo de pente e cilindro num relógio de bolso. É a primeira caixinha de música (Reuge, Wikipedia).
- **Por volta de 1800:** agricultores do Jura faziam peças de relógio no inverno.
- **1810:** Sainte-Croix já era "a capital da caixinha de música" (Reuge).
- **1865:** Charles Reuge abre a oficina em Sainte-Croix.
- **1886:** a oficina vira fábrica (Reuge).
- **Antes de Favre:** cilindros de pinos para sinos e órgãos (ver a nota da 326ª). **Depois:** discos de metal (Symphonion, 1885). O fonógrafo (1877) leva ao declínio (Wikipedia).

## Como se trabalhava o metal (o que o estudo descreve)
- **Fundição:** latão e ferro em moldes de areia.
- **Chapas e fitas:** laminação e martelagem (a fita da mola).
- **Fios:** trefilação em fieira (os pinos).
- **Eixos e pivôs:** torno de relojoeiro.
- **Rodas e pontes:** recorte e lima.
- **Dentes das rodas:** máquina de dividir com fresa.
- **Dureza do aço:** têmpera e revenido.
- Esta parte é descrição geral das técnicas de relojoaria da época. As fontes acima confirmam têmpera, revenido, fio de aço e chapa de latão.

## Caixa surpresa
- **Mecanismo:** uma caixinha de música com manivela. Depois de voltas suficientes, normalmente no fim da melodia, a tampa abre e o boneco salta.
  - Algumas abrem ao acaso para surpreender mais.
  - As que tocam "Pop Goes the Weasel" abrem no "pop" (Wikipedia).
- **Materiais:**
  - de início, madeira;
  - depois, cartão impresso;
  - por volta dos anos 1930, brinquedo de corda de lata (Wikipedia).
- **Motivações:**
  - presente para crianças da realeza. A história do relojoeiro alemão "Claus", início do séc. XVI, é marcada como fonte não confiável;
  - no séc. XVIII, com mecanismos melhores, chega a todas as crianças;
  - cartunistas o usam há séculos para zombar de políticos (Wikipedia).
- **Energia:** uma mola comprimida guarda energia potencial e a trava, ao soltar, a transforma em cinética. O boneco precisa ser leve para não amassar a mola (The Kid Should See This).
- **No objeto:**
  - manivela com pinhão de 12 → roda de 36 no minicilindro (3 voltas da manivela por volta);
  - pente pequeno num bloco;
  - ressalto (came) no cilindro empurra a trava na nota do "pop";
  - sem mola nem regulador para a música: o andamento é o da mão.
  - Isto é a modelagem do app, coerente com a descrição acima. As fontes não detalham as razões de dentes.

## Relojoaria do farol (o que o modelo faz)
- **Onde fica:** a relojoaria dos faróis de lente de Fresnel ficava no pedestal, acionada por um peso que desce num tubo (ver a nota da 320ª).
- **No modelo:**
  - pedestal de ferro fundido com porta de vidro;
  - placas de latão (a da frente vazada);
  - tambor do cabo, com catraca e lingueta (força mantida ao dar corda);
  - roda 84 → pinhão 12;
  - roda 72 → pinhão 12 do eixo de saída;
  - cônicas 1:1 ligando ao fuso da lente;
  - roda 48 → pinhão 8 do regulador de palhetas.
- **Razões de dentes:** 84/12 · 72/12 = 42 voltas da lente por volta do tambor.

## Animatrônicos: atuadores (o que o modelo faz)
- **Servo de acionamento direto:**
  - o corpo vai na peça de cima;
  - o chifre e o suporte em U vão na peça que se move.
- **Cilindros pneumáticos e hidráulicos:**
  - um garfo em cada peça;
  - a haste entra e sai com o movimento;
  - mangueiras flexíveis saem das portas até o bloco de válvulas (curva de Bézier refeita a cada quadro).
- **Visibilidade:** tudo fica dentro das peles e só aparece no raio-X. A caracterização dos três tipos é a da nota da 326ª.

## Fontes
- Reuge — Mouvements à musique mécanique: https://reuge.com/en/factory/nos-savoirs-faire/mouvements-a-musique-mecanique
- Reuge — Histoire: https://reuge.com/en/factory/histoire
- Mechanical Music Digest — Music Box Rebuilding / construção: https://www.mmdigest.com/Archives/Digests/200206/2002.06.09.06.html
- MBSI — Glossary (Lever-wind Box): https://mbsi.org/glossary/?cat_id=49
- MBSI — Glossary (Second wheel, Sectional comb, Semi-helicoidal): https://mbsi.org/glossary_terms/page/22/
- Wikipedia — Music box: https://en.wikipedia.org/wiki/Music_box
- Wikipedia — Jack-in-the-box: https://en.wikipedia.org/wiki/Jack-in-the-box
- The Kid Should See This — How does a jack-in-the-box work?: https://thekidshouldseethis.com/post/how-does-a-jack-in-the-box-work-maddie-moate-look-inside
