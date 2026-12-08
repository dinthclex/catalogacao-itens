# Papel e livro, Bíblia (texto, paginação, narração em foco) e farol — 320ª rodada

Pesquisa de apoio aos pedidos da 320ª rodada:
- "novos objetos relacionados ao processo de concepção de folha e construção de livros [...] no modo estudo, deve ser feita uma explicação do processo de fabricação do papel e do livro, com desenhos 2D e 3D";
- "um novo objeto Bíblia [...] 3D detalhado do livro da bíblia com o volume de páginas que varia de ambos lados [...] Quando uma escritura for citada com o narrador [...] focando no(s) versículo(s) [...] As que estão no entorno ficam desfocadas";
- "Pesquise sobre o repositório no GitHub do Thiago Bodruk [...] almeidarecebida.org";
- "Farol [...] espelho polido de bronze, lente de Fresnel, engrenagens, sistemas de painéis solares e engenharia aplicada as versões com fundação no mar".

## 1. Papel: do tronco à folha

- Madeira: ~50 % de água; da parte seca, ~40–45 % celulose, ~25–30 % hemiceluloses e ~20–30 % lignina (a "cola" entre as fibras). Fibra curta (eucalipto, ~1 mm) e longa (pinus, ~3 mm).
- Polpação **kraft** (Dahl, 1879/1884): cavacos cozidos em licor branco (NaOH + Na₂S) a 150–170 °C por 1–3 h; a lignina dissolve e vai para o licor negro, queimado na caldeira de recuperação (energia + químicos de volta). O **fator H** (Vroom, 1957) junta tempo e temperatura: soma da velocidade relativa e^(43,2 − 16 113/T), valendo 1 a 100 °C.
- Máquina de papel (Fourdrinier): caixa de entrada com ~0,2–1 % de fibra → tela formadora (sai com ~20 % de sólidos) → prensas com feltros (~40–50 %) → secaria com cilindros a vapor (~90–95 %) → calandra → enroladeira. Máquinas modernas passam de 1 500 m/min. Ao secar, as fibras se ligam por pontes de hidrogênio.
- História: papiro (Egito, ~3000 a.C., tiras cruzadas), pergaminho (pele preparada; com ele surge o códice), Cai Lun (105), Samarcanda (751), moinhos de Xàtiva (séc. XII), Fabriano (1264: pilões, colagem com gelatina, marca d'água), Gutenberg (c. 1455), Robert (patente de 1799), irmãos Fourdrinier (1806), pasta mecânica de Keller (1844).

## 2. Livro: imposição e encadernação

- **Imposição**: a folha grande é impressa com várias páginas de cada lado; dobrada (1, 2 ou 3 vezes) vira um caderno de 4, 8 ou 16 páginas. No app, os números não vêm de tabela: o código simula as dobras (cada metade gira em torno do vinco, vai por cima, a pilha que se move é invertida e as faces trocam) e numera a pilha final — a mesma simulação diz onde imprimir cada página e quais ficam de cabeça para baixo ("cabeça com cabeça").
- **Encadernação em capa dura** (casebound): cadernos → costura Smyth pela dobra → cola flexível na lombada → arredondamento e encaixe → gaze (tarlatana) → papel kraft e cabeceado → fita marcadora → capa (papelão + revestimento) → casamento (guardas coladas na capa) → vinco na prensa. Marcas de colação na lombada conferem a ordem dos cadernos (formam uma "escada").

## 3. Bíblia: texto e paginação

- **thiagobodruk/bible**: Bíblias em JSON/XML em várias línguas e versões (inclui Almeida em português); **thiagobodruk/open-bible**: projeto de texto aberto. Em português, as versões livres de direitos mais seguras são a Almeida Recebida (AR) e textos antigos de Almeida.
- **Almeida Recebida (AR)**: revisão moderna do texto de Almeida segundo o Texto Recebido, declarada de domínio público pelo almeidarecebida.org (download em XML/SQL). Usada a versão 1.7 (`pt_nar.sql` enviada pelo usuário): 66 livros, 1.189 capítulos, 31.102 versículos. As "ARC" vendidas por editoras modernas não são de domínio público — por isso o versículo de Levítico 10:10 no app tem o texto da AR, não o da ARC do vídeo.
- Compactação: JSON {livros:[{n, a, c:[[versículos]]}]} ≈ 4,0 MB → gzip nível 9 ≈ 1,26 MB → base64 ≈ 1,7 MB num `.js` (a tag `<script>` funciona em `file:///`, onde `fetch` não funciona). Descompactação no navegador com `DecompressionStream('gzip')` (API de Compression Streams).
- Capítulos: Stephen Langton (c. 1227); versículos: Robert Estienne (NT grego de 1551; Vulgata inteira de 1555). Bíblia de Gutenberg: duas colunas de 42 linhas. Almeida: NT de 1681 (Amsterdã); AT concluído por outros e impresso na Batávia (1748–1753). Papel-bíblia ("India paper", Oxford University Press, 1875): fino, opaco (cargas minerais como dióxido de titânio) e resistente.

## 4. Narração em foco (o efeito do vídeo)

- O vídeo mostra a página aberta bem de perto, com **profundidade de campo rasa** (o versículo nítido, o entorno borrado), vinheta escura e um movimento lento de câmera (deriva, leve giro e aproximação) durante a narração; a "transição para o outro lado" é a câmera indo para a outra página.
- Sem bibliotecas novas (o EffectComposer/BokehPass do three.js não faz parte do projeto), o efeito é feito no material da página: duas texturas (nítida e desfocada com `filter: blur()` do canvas 2D) misturadas por uma máscara com borda suave (o retângulo do versículo, calculado pela paginação) — o mesmo resultado visual de um desfoque por profundidade de campo, sem custo de pós-processamento.
- Voz: Web Speech API (`speechSynthesis`, pt-BR); a duração da câmera é a da fala (evento `onend`), com margens no começo e no fim; sem voz disponível, usa a estimativa de ~150 palavras por minuto.

## 5. Farol

- **Faros de Alexandria** (c. 280 a.C.): ~100 m (estimativas de 103–118 m), três andares — quadrado, octogonal e cilíndrico; fogo no topo e, segundo relatos, um grande espelho de metal polido.
- **Smeaton (Eddystone, 1759)**: blocos de granito encaixados em rabo-de-andorinha, base larga (perfil de tronco), cal hidráulica. **Bell Rock (1810)**, Robert Stevenson.
- **Argand + refletores parabólicos** (catóptrico, fim do séc. XVIII): no foco de uma parábola os raios saem paralelos.
- **Fresnel (1822)**: lente de anéis de prismas — dióptricos no centro, catadióptricos (reflexão total) em cima e embaixo; primeira em Cordouan (1823). Ordens pela distância focal: 1ª 920 mm, 2ª 700, 3ª 500, 4ª 250, 5ª 187,5, 6ª 150 mm.
- **Rotação**: relojoaria de contrapeso (o peso desce pela torre; o faroleiro dava corda a cada poucas horas), regulador de palhetas; banho de **mercúrio** (~1890) para a lente flutuar quase sem atrito.
- **Automação**: válvula solar de Gustaf Dalén (Nobel de Física de 1912) com acetileno; hoje, lanternas LED com lentes de PMMA, motor brushless de acionamento direto ou lampejo eletrônico, painéis solares e baterias.
- **Fundações no mar**: estacas de rosca de Alexander Mitchell (Maplin, 1838–41), caixões afundados e cheios (Rothersand, 1885), hoje bases de gravidade e monoestacas. Energia da onda por m²: E = ρgH²/8.

## Fontes

- Almeida Recebida — download: https://www.almeidarecebida.org/download-portuguese-bible-almeida-recebida-xml/
- thiagobodruk/bible: https://github.com/thiagobodruk/bible
- thiagobodruk/open-bible: https://github.com/thiagobodruk/open-bible
- seven1m/open-bibles: https://github.com/seven1m/open-bibles
- MDN — Compression Streams API: https://developer.mozilla.org/en-US/docs/Web/API/Compression_Streams_API
- MDN — SpeechSynthesis: https://developer.mozilla.org/en-US/docs/Web/API/SpeechSynthesis
- Wikipedia — History of paper: https://en.wikipedia.org/wiki/History_of_paper
- Britannica — Papermaking: https://www.britannica.com/technology/papermaking
- UBC Fibre Lab — Papermaking introduction: https://www.fibrelab.ubc.ca/files/2013/01/Topic-11-Papermaking-Introduction-text.pdf
- Yokogawa — Kraft pulping: https://www.yokogawa.com/ca/library/resources/application-notes/kraft-pulping/
- PrintNinja — Casebound hardcover bookbinding: https://printninja.com/casebound-hardcover-bookbinding/
- Wikipedia — Lighthouse of Alexandria: https://en.wikipedia.org/wiki/Lighthouse_of_Alexandria
- USLHS — Lens rotation: https://uslhs.org/resources/lighthouse-technology/lens-rotation
- Wikipedia — Cordouan Lighthouse: https://en.wikipedia.org/wiki/Cordouan_Lighthouse
- Phare de Cordouan — first lens: https://cordouan.culture.gouv.fr/en/cordouans-first-lens
- MyLearning — John Smeaton and the Eddystone Lighthouse: https://www.mylearning.org/stories/john-smeaton/the-eddystone-lighthouse
