# 270 — Apocalipse, profetas, Gênesis, Êxodo e a mesa da Ceia (375ª rodada)

## De onde veio cada forma
Cada cena segue o texto da Bíblia offline do app; o painel do objeto mostra a passagem e o botão "Ler". Onde o texto não diz a forma (rosto, cor da roupa, cavalo com ou sem sela), a escolha é do app.

| Objeto | O que o texto diz e está no modelo |
|---|---|
| Taças da ira (Ap 15:7; 16) | sete taças de ouro, uma por flagelo: terra, mar, rios, sol, trono da besta, Eufrates, ar |
| Besta do mar (Ap 13:1-2) | dez chifres, sete cabeças, dez diademas; corpo de leopardo, pés de urso, boca de leão |
| Besta da terra (Ap 13:11-18) | dois chifres como de cordeiro; o número é 666 |
| Dragão (Ap 12:3) | vermelho, sete cabeças, dez chifres, sete diademas |
| Trono (Ap 4) | arco-íris, vinte e quatro anciãos, sete lâmpadas, mar de vidro, quatro seres viventes com seis asas |
| Nova Jerusalém (Ap 21) | doze portas de pérola, doze fundamentos de pedras, comprimento = largura = altura |
| Coluna do templo (Ap 3:12) | três nomes gravados: de Deus, da cidade e o novo nome |
| Jaquim e Boaz (1Rs 7:15-22) | 18 côvados de altura, 12 de circunferência, capitéis de 5 côvados, romãs e lírios |
| Estátua (Dn 2) | ouro, prata, bronze, ferro, pés de ferro e barro, a pedra |
| Rodas (Ez 1) | roda dentro de roda, aros cheios de olhos |
| Castiçal (Zc 4) | bacia, sete lâmpadas, duas oliveiras |
| Arca (Gn 6:15) | 300 × 50 × 30 côvados, três pavimentos, uma janela e a porta ao lado (no app, em miniatura) |

## A palavra "taça"
- Em Apocalipse é *phiále* (φιάλη): vasilha larga e rasa, tigela ou bacia; aparece 12 vezes no Novo Testamento, todas em Apocalipse. Por isso o objeto é uma tigela baixa, sem haste, e não um cálice.

## Babel
- O zigurate Etemenanki, na Babilônia, tinha base de cerca de 91 × 91 m (Koldewey mediu 91,48 × 91,66 m) e, segundo a tábua de Uruk, sete terraços e 91 m de altura. O modelo usa terraços e rampa; a ligação do zigurate com o relato bíblico é uma interpretação comum, não um fato provado.

## A mesa da Ceia
- A mesa comprida com todos do mesmo lado vem da pintura. Entre os estudiosos há duas leituras: o triclínio (mesas baixas em U, comensais reclinados) e uma sala judaica modesta, com esteiras e travessas comuns; o costume de reclinar da Mishná (Pesachim 10.1) pode ser do século III.
- O app traz as três: mesa alta, triclínio e mesa baixa com esteiras.

## Leituras do Apocalipse
- As duas bestas são lidas de quatro formas: historicista, preterista, futurista e idealista. O app mostra o que está escrito e não escolhe uma delas.

## Como foi feito
- `js/objetos/biblico-kit-375.js`: peças torneadas, chifres, asas, figuras, fogo e letreiros gerados por código. Cada ação do E muda um valor gravado no mapa (`obj.biblico375`) e a passagem é animada em tempo real.
- Causa de uma falha achada no teste: o "assado automático" olha a marca `semAssar` em cada malha, não no grupo. Sem a marca nas malhas, o objeto perdia ouro, roupas e luz e parava de se mexer.

## Fontes lidas
- Bíblia do app: Ap 1, 3–6, 8–9, 11–22; Dn 2, 5, 7, 8, 12; Ez 1, 4, 37, 40, 47; Zc 4, 5, 6, 9; Is 2, 6, 7, 11, 25, 53; Jr 1, 19, 24, 27, 50; Am 7–8; Jl 2; Mq 5; Ml 4; Gn 3, 6–9, 11, 19, 28, 41; Êx 3, 7–12, 14; 1Rs 7; Mt 24, 26; Mc 9, 14; Lc 8, 22; Jo 13, 19; Lv 19, 24; Sf 1; 1Co 6; Rm 12; Sl 37
- biblehub.com/greek/5357.htm
- livius.org, Etemenanki
- jewishvirtuallibrary.org, Jachin and Boaz
- biblicalarchaeology.org, a disposição da Última Ceia, e o resumo em library.biblicalarchaeology.org
- thecollector.com, as duas bestas do Apocalipse
