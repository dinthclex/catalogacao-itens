# Nomes únicos como no Blender; pastas extensoes/ e vendor/; portas soltas no mapa simples; gravação de passos

**346ª rodada — 14/11/2026.** Nota 160.

## Pedidos (verbatim, trechos)

- "Reorganize as pastas do app. As pastas 'extensao-requisitar-servicos', 'extensao-znuny' e 'servidor-znuny' coloque em uma pasta chamada
  'extensoes'. As pastas 'ruidario' e 'vanishcam' coloque em uma pasta chamada 'vendor' (fornecedor)."
- "No mapa 'IF-mapa.json', ao clicar no botão 'Mapa simples' [...] e, depois, no botão 'Ver navegável', por algum motivo a porta 'Porta.001'
  (do 2º andar) não é representada. [...] Inclusive, pesquise como o Blender resolve isso e implemente no nosso projeto)."

## Como o Blender trata nomes repetidos

No Blender, cada bloco de dados (objeto, malha, material…) tem um nome único dentro do seu tipo. Quando um nome que já existe é dado a outro
bloco — ao criar, duplicar, colar, renomear ou ao trazer de outro arquivo (Append/Link) —, o Blender acrescenta um sufixo numérico de três
dígitos (".001", ".002"…), tirando antes o sufixo que o nome já tinha: o nome-base de "Porta.001" é "Porta" e o novo nome é o menor número
livre a partir dele. O bloco que já estava com o nome não muda; só o que chega. (Comportamento conhecido do Blender; a página de Data-Blocks
do manual é a referência, mas o texto dela não pôde ser lido nesta rodada.)

No app: a criação e o renomear já davam nome único (sufixo .001), mas pelo nome inteiro ("Porta.001.001"). Agora o sufixo sai do nome-base,
e os mapas antigos com nomes repetidos (o IF-mapa tem 34 "Porta.001") recebem um aviso com "Renomear como no Blender": a primeira peça de
cada nome fica, as outras recebem o próximo número livre.

## Porta solta no mapa simples

As Porta.001 do IF-mapa são portas SOLTAS (sem parede-mãe), postas em cima da parede e ABERTAS. O exportador do mapa simples tratava porta
solta e aberta como "passagem livre" e não a desenhava; no térreo parecia certo porque não há parede ali. Agora: porta solta procura a parede
em que está (mesmo alinhamento, dentro da espessura, alturas que se cruzam) e corta o vão; aberta, a folha é desenhada girada 90° na
dobradiça (duas folhas nas portas de duas folhas). Medido: 34 de 34 Porta.001 representadas (antes, 0).

## Gravação de passos do usuário (passos-20261114-015314.json, 720 passos)

- Abertura do app: 47 tarefas longas somando 25,1 s (maiores: 6,8 s, 5,5 s e 2,9 s); o app só fica ocioso aos 32 s. É o maior gargalo
  visto — a montagem do mapa grande (IF) e do 3D na abertura. Leitura do IndexedDB: 0,57 s (1,8 MB do mapa) — não é o gargalo.
- Avisos do console: "Texture marked for update but no image data found" (35×; cópias da textura do tijolo laminado marcadas antes da
  imagem carregar — corrigido), "parameter 'map' has value of undefined" (80×; não reproduzido aqui), ".encoding replaced by .colorSpace"
  (assador — corrigido), "[Relevo 326]" e "[Vão 335]" (tarefas adiadas que rodavam com o 3D já fechado — corrigido).

## Fontes

- Blender Manual — Data-Blocks (nomes e sufixos): https://docs.blender.org/manual/en/5.0/files/data_blocks.html
- Blender Manual (pt) — Blocos de dados: https://docs.blender.org/manual/pt/4.5/files/data_blocks.html
- Gravação de passos do usuário: passos-20261114-015314.json (Configurações do app › Mapa, 3D e aparelho › ⏺ Gravador de passos).
