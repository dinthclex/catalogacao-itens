# Pesquisa 77 — 264ª rodada (20/10/2026)

Esta rodada:
- corrige duas cadeiras feitas na 252ª;
- refaz a cúpula de fechamento em "L";
- traz móveis novos das fotos do laboratório e o piso em patamares (arquibancada).

## 1. Cadeiras da 252ª (`js/objetos/od-mobiliario-real4.js`)

### Cadeira 1 (empilhável azul-clara)
- **Laterais:** o trecho de cima do "U" invertido encurtou de 39 para 30,5 cm (z +0,17 … −0,135). Os pés continuam a 50,5 cm um do outro, então as pernas ficam mais abertas, como na foto.
- **Travessas sob o assento:** vão da face de dentro de um tubo até a do outro (x = ±(X − r)).
  - Não atravessam mais o tubo do "U".
  - Perderam as ponteiras que saíam para fora.

### Cadeira 2 (universitária)

| Base do trapézio | Antes | Agora |
|---|---|---|
| Maior (no chão) | 53 cm | 56 cm (z −0,30 … 0,26) |
| Menor (no topo, a 43 cm) | 36 cm | 28 cm (z −0,13 … 0,15) |
| Diferença entre as bases | 17 cm | 28 cm |

- **Grade porta-livros e 3ª haste da prancheta:** acompanham a nova inclinação das pernas.
- **Capas plásticas atrás do encosto** (onde entram as hastes): dobraram de tamanho, de 11 para 22 cm de comprimento e de 3 × 2,2 para 4,4 × 3,2 cm de seção. A boca de baixo ficou no mesmo lugar.

## 2. Cúpula de fechamento em "L" (`js/objetos/od-estrutura-concreto.js`, `cupulaCilindros`)

### Leitura das fotos
Vista de lado, cada corte da cúpula (x = constante) é um "L" com o canto arredondado:
- **Perna horizontal:** casca de cilindro horizontal. É o mesmo arco da abóbada de berço, com o eixo ao longo da passarela.
- **Junção:** um quarto de elipse, tangente às duas pernas.
- **Perna vertical:** casca de cilindro vertical, que é a saia. Em planta, é um arco que vai de uma ponta à outra do lado aberto.

As duas nervuras ficam nas emendas da junção com cada cilindro. Elas saem juntas das quinas do "L", que são as pontas do arco no lado aberto: ali o cilindro horizontal, a junção e a saia se encontram. Na foto da extremidade vista de frente aparecem, de cima para baixo:
1. o arco;
2. a nervura de cima (em arco);
3. a junção;
4. a nervura de baixo (reta, no topo da saia);
5. a faixa vertical da saia.

### Implementação
- **Grade única:** uma só grade CascoFacetado, com as linhas ao longo do "L" e as colunas de uma ponta do arco à outra (48 colunas no modo normal, 12 no Low poly). Dela saem as cascas de fora e de dentro, as tampas, a aba de contorno e as duas nervuras, todas assentadas nas facetas.
- **Aba de contorno:** desce pelas pontas da saia (perna vertical do "L") e passa pelo arco.
- **Parâmetros:**

| Parâmetro | Controla | Valores |
|---|---|---|
| "Curvatura" | arco do cilindro horizontal | existente |
| "Curvatura da planta" | cilindro vertical | 0 = arco de círculo; até 0,95 = achatado/Bézier, com a mesma curva cúbica da abóbada |
| "Junção" | fração da profundidade ocupada pela curva | 10–100 %, padrão 60 % |

- **Forma:** "Dois cilindros + junção (L)" é o novo padrão. "Revolução" mantém a meia cúpula de antes, com os estilos de nervura dela.

## 3. Mesas 25 e 26 com tomadas (`js/objetos/od-mobiliario-real6.js`)
O "vão entre as pernas" foi lido como vão livre. As pernas de fora a fora medem o vão mais duas seções, o que dá beirais coerentes com as fotos:

| | Mesa 25 ("mesa 6") | Mesa 26 ("mesa 7") |
|---|---|---|
| Tampo | 200 × 99 cm × 3,5 cm (espessura estimada pela foto) | 120 × 80 × 3 cm |
| Topo | 78 cm | 79 cm |
| Pernas | 6,3 × 6,3 cm | 6,5 × 6,5 cm |
| Pernas de fora a fora | 194,1 × 95,3 cm | 103,7 × 63,8 cm |
| Beiral | 3 cm e 1,9 cm | ~8 cm nos quatro lados, como na foto |
| Aba | 13,2 × 2,5 cm, recuada 0,5 cm em relação às pernas | 15 × 2,5 cm, madeira clara |

### Tomadas
- **Caixas:** de sobrepor, 7,8 × 7,8 × 4,2 cm, com espelho redondo 2P+T (padrão NBR 14136). Ficam na face de fora da aba, em quantas quiser por lado (frente, trás, esquerda, direita).
- **Fiação:**
  - fase vermelha, neutro branco e terra verde;
  - entra pela aba e corre grampeada por dentro dela;
  - sob o tampo, vai até a caixa de passagem no canto de trás;
  - o cabo PP desce pela perna até o plugue no chão.
- **Simulador de PC:** a mesa é uma régua de energia (`PCSim.registrarRegua`), como a bancada da 222ª. A porta 'ac' é o plugue; as saídas são as tomadas. O "Circuito ligado" fica no painel.

## 4. Banco de madeira ("banco 1")
- **Assento:** 30,7 × 29,8 × 2,3 cm, cantos de raio 2,5 cm e a quina de cima boleada (9 mm) nos quatro lados.
- **Aba:** 7,7 cm.
- **Pernas:** 3,3 × 3,3 cm, montadas como prismas inclinados. Abrem de 26,2 × 26,4 cm (em cima) para 34,5 × 36 cm (no chão).
- **Travessas:** 4 × 2 cm, com o topo a 14,4 cm (frente e trás) e a 19,3 cm (laterais).
- **Altura do assento:** não foi informada. Pela foto, com o banco ao lado da Mesa 26, estimei 58 cm; dá para mudar pela Altura.

## 5. Cadeira longarina ("cadeira 4")
As fotos mostram uma longarina de auditório com:
- assento e encosto estofados em tecido azul;
- blindagem de polipropileno preto embaixo do assento e atrás do encosto, com um painel em relevo;
- encosto em "escudo" sextavado;
- lâmina de aço do assento ao encosto;
- viga retangular;
- pés em "T" com sapatas.

O termo de referência de cadeiras da [Câmara Municipal de Porto Alegre](https://transparencia.camarapoa.rs.gov.br/contratos/docs/3406/TR_cadeiras_e_afins.pdf) (longarina de 3 lugares, item 1.2.1.6) especifica:

| Peça | Especificação |
|---|---|
| Assento | 480 × 455 mm, PP com fibra de vidro, espuma de 55 kg/m³ |
| Encosto | 450 × 450 mm, lâmina de aço de 6,35 mm com vinco, blindagem de PP |
| Travessa (viga) | tubo de aço 60 × 40 mm |
| Pés | tubo oblongo 29 × 58 mm, sapatas reguláveis, pintura epóxi preta |

Ofertas de varejo de longarinas de 3 lugares (ex.: [MadeiraMadeira](https://www.madeiramadeira.com.br/-292984071.html)) confirmam o formato.

No app:
- passo de 53,5 cm por lugar;
- assento a 45 cm;
- encosto inclinado ~11°;
- viga com o topo a 35 cm;
- pés nos assentos das pontas, mais um a cada 3 lugares.

O painel "Lugares juntos" vai de 1 (individual) a 12, e a Largura acompanha.

## 6. Pia de inox de canto
- **Tampo de inox:** 96 × 55,3 cm até as paredes, com:
  - aba da frente dobrada;
  - frontão no fundo e na direita;
  - reforço só no contorno.
- **Cuba:** 46 × 32 × 14 cm.
- **Torneira:** de mesa, com bica "pescoço de cisne".
- **Apoios:** parede de alvenaria à esquerda (10,5 cm de espessura × 51,8 cm de profundidade) e requadro de 4,5 cm junto à parede do canto, na direita.
- **Portas:** duas, de madeira pintada, que abrem por E ou duplo clique.
- **Sifão:** sanfonado, feito com um `TubeGeometry` de raio ondulado a cada 1,2 cm, da válvula até a parede.
- **Base:** elevação de concreto de 6 cm.
- **Altura:** o pedido repete 51,8 cm também para a altura do tampo. Nas fotos, porém, o tampo fica acima da Mesa 26 (79 cm), e as portas são mais altas que largas. Por isso o padrão é 86 cm, ajustável pela Altura.

## 7. Piso em patamares (`js/objetos/od-piso-patamares.js`, tipo `piso-patamares`)
- **Patamares:**
  - espelho de 1,9 cm;
  - piso de tábuas corridas no sentido da largura, com frestas;
  - a tábua da frente sai 1 cm do espelho (bocel);
  - degrau de 15,3 cm no total, com a tábua incluída;
  - 90,5 cm de profundidade.
- **Fechamento:** laterais em escada e fundo.
- **Corredor (opcional):** como nas fotos, com dois degraus por patamar (meia altura e meia profundidade).
- **Andar sobre os patamares:** `Mapping.objectTopHeightAt` devolve o topo do degrau sob o ponto, como na escada. Teste: 0,153 / 0,306 / 0,459 m nos patamares e 0,076 no 1º degrau do corredor.

## 8. Testes (Chromium headless, t68 e t69)
- Cadeiras 1 e 2, cúpula com e sem saia (perfil em "L" e as 2 nervuras saindo da quina), mesas com tomadas e fiação, banco, longarinas de 1 e 3 lugares, pia com as portas abertas e o sifão, arquibancada com corredor.
- Sem erros no console.
- `PCSim.portas` da Mesa 25 devolve: ac, t0, t1, t2, t3.
