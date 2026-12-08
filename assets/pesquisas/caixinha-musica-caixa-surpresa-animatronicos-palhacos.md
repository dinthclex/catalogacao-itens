# Caixinha de música, caixa surpresa, animatrônicos e palhaços (326ª rodada, 03/11/2026)

Base dos dossiês dos objetos novos (`js/objetos/od-brinquedos-mecanicos.js`) e das correções feitas sobre o prompt.

## Caixinha de música
- **Antes do pente.** Cilindros com pinos são anteriores à caixinha:
  - Banū Mūsā, Bagdá, séc. IX: órgão hidráulico com cilindros de pinos trocáveis;
  - carrilhões medievais com tambores de pinos tocando sinos;
  - Nicholas Vallin, 1598: relógio de parede com tambor de pinos e sinos;
  - Ahasuerus Fromanteel, Londres, 1665: relógio de mesa com tambores trocáveis;
  - Ransonet, Nancy, 1772: relógio de bolso que tocava lâminas de aço afinadas.
- **1796:** o relojoeiro de Genebra Antoine Favre-Salomon troca a pilha de sinos por um PENTE de lâminas de aço pré-afinadas, beliscado por um cilindro horizontal.
- **1885:** Symphonion lança as caixas de disco de metal (depois vêm Polyphon e Regina). O fonógrafo (Edison, 1877) e o gramofone acabam com a indústria.
- **Mecânica.** O motor é uma mola espiral num tambor. Um regulador de palhetas (o "voador", num sem-fim) segura o andamento: a resistência do ar cresce com a velocidade.
- **Afinação.** A frequência de uma lâmina presa numa ponta é f ∝ espessura / L²:
  - os graves são longos e às vezes levam chumbo por baixo;
  - os agudos são curtos.
- **Correção do prompt ("eliminação do atrito por cubas de mercúrio" nos relógios).**
  - Nos relógios, o atrito foi combatido com óleos finos e, desde 1704 (Fatio de Duillier e os irmãos Debaufre), com mancais de pedra (rubis).
  - O mercúrio do pêndulo de George Graham (1721) compensava a dilatação térmica, não o atrito.
  - Flutuar peças pesadas em mercúrio para quase anular o atrito é dos faróis: lentes de Fresnel, por volta de 1890 (ver a nota do farol, 320ª).
- **Melodia do objeto:** "Für Elise" (Beethoven, 1810), domínio público.

## Caixa surpresa (jack-in-the-box)
- **Nome francês:** "diable en boîte". Uma das explicações liga o brinquedo à lenda de Sir John Schorne (reitor de North Marston, Buckinghamshire, fim do séc. XIII e começo do XIV), que teria prendido o diabo numa bota.
- **Datas do termo e do brinquedo:**
  - "Jacke of the boxe": 1547 (Crônica dos Greyfriars de Londres);
  - 1563: Foxe, como apelido de trapaceiro;
  - o boneco de mola na caixa: 1702.
- **No século XVIII** os mecanismos melhores levaram o brinquedo para além da corte.
- **A música.** Muitas versões tocam "Pop Goes the Weasel" (tradicional, séc. XIX) e abrem no "pop". No objeto, o ressalto excêntrico do cilindro empurra a trava justamente na nota do "pop", a última que o cilindro toca.
- **O salto.** Hooke (F = k·x) com amortecimento. A curva Elastic.Out do TweenJS foi escrita no próprio arquivo (sem biblioteca nova):
  `1 + 2^(−10k)·sen((k − 0,1)·5π)`.

## Palhaços de circo
- **1768, Londres:** Philip Astley cria o picadeiro circular de números equestres (o circo moderno). Palhaços preenchem os intervalos com quedas e paródias.
- **Linhagem do Branco:** bufões, commedia dell'arte (Arlequim, Pierrô) e Joseph Grimaldi (início do séc. XIX), que fixou o palhaço de cara branca na pantomima inglesa.
- **O Augusto.** A lenda de Tom Belling (Berlim, c. 1869) diz que ele tropeçou no picadeiro com roupas folgadas e o público gritou "Auguste!" (bobo). Muitos a tratam como lenda.
- **O nariz vermelho:**
  - ligado ao Augusto e à caricatura do bêbado;
  - os Fratellini (séc. XX) consagraram o trio Branco / Augusto / contra-augusto;
  - "a menor máscara do mundo" costuma ser atribuída a Jacques Lecoq.
- **Correção do prompt.** A explicação de que o nariz servia para enxergar o palhaço em lonas escuras é popular, mas não aparece nas fontes. O dossiê diz isso.

## Animatrônicos
- **Disney:**
  - Audio-Animatronics, 1963 (pássaros do Enchanted Tiki Room);
  - Lincoln, Feira Mundial de Nova York, 1964 (primeira figura humana);
  - Mary Poppins, 1964 (primeiros animatrônicos no cinema).
- **Peles:**
  - espuma de látex, já em O Mágico de Oz (1939);
  - hoje, silicone (de platina, translúcido) moldado de esculturas em argila e pintado em camadas; poliuretano como alternativa mais barata.
- **Atuadores:**
  - servomotores: precisos, para rosto e olhos;
  - pneumáticos: leves e rápidos, de batente a batente, força limitada;
  - hidráulicos: lentos e fortíssimos, completam o pneumático nas figuras grandes;
  - cabos de aço em capas (cable-driven): os motores ficam fora da cabeça.
- **Jurassic Park (1993):** o T. rex de Stan Winston tinha cerca de 6 m de altura, 12 m de comprimento e até 4 t (9 000 lb).
  - Era comandado por um "waldo": um modelo pequeno com sensores. O nome vem do conto Waldo, de Robert Heinlein (1942).
  - A fonte consultada não descreve o T. rex como hidráulico: diz que figuras grandes usam hidráulica junto com a pneumática. O dossiê fala da regra geral.

## Fontes
- Wikipedia — Music box: https://en.wikipedia.org/wiki/Music_box
- Wikipedia — Jack-in-the-box: https://en.wikipedia.org/wiki/Jack-in-the-box
- Wikipedia — John Schorne: https://en.wikipedia.org/wiki/John_Schorne
- Wikipedia — Philip Astley: https://en.wikipedia.org/wiki/Philip_Astley
- Mental Floss — Why do clowns wear red noses?: https://www.mentalfloss.com/article/83611/why-do-clowns-wear-red-noses
- Wikipedia — Animatronics: https://en.wikipedia.org/wiki/Animatronics
- Wikipedia — Audio-Animatronics: https://en.wikipedia.org/wiki/Audio-Animatronics
- TechRadar — Jurassic Park's 40-foot, 9,000 lb T-Rex: https://www.techradar.com/news/world-of-tech/cgi-pah-watch-how-engineers-built-jurassic-park-s-40-foot-9-000lbs-t-rex-1143024
