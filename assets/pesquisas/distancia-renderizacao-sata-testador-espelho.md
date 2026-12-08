# Distância de renderização obrigatória, conectores SATA, testador, case de HD e espelho do I/O

Pesquisa da 299ª rodada (28/10/2026). Medidas em metros (mm quando indicado); marcas fictícias.

## 1. "Se é 150 m, tudo dentro dos 150 m deve aparecer"

**O que testei.** O mapa do campus que você mandou, com a sua configuração 3D (distância 150 m, Fim/far 150 m, chunks ativos com raio de 32 m, limite de 1 200 objetos por quadro). Em 12 posições, as peças assadas (fundidas) apareciam pela malha fundida, e as malhas fundidas e instanciadas dentro do campo de visão estavam todas visíveis. Num mapa de teste com objetos de 6 em 6 m até 140 m:

| Faixa de distância | Antes | Agora |
|---|---|---|
| Até 32 m | 23 de 23 | 23 de 23 |
| 32 a 80 m | 11 de 110 | 110 de 110 |
| 80 a 150 m | 0 de 245 | 245 de 245 |

**Causa.** Cortes de desempenho tiravam objetos de dentro da distância:
- "chunks ativos": além do raio, só objetos grandes, paredes e estrutura;
- raio dos cabos (10 m) e fios finos (3 m);
- limite de objetos e limite de chamadas por quadro;
- "objetos pequenos só de perto";
- distância adaptativa, que encurtava a distância e o Fim.

**Regra nova.** "A distância de renderização manda" (Configurações 3D, logo abaixo da distância; ligada por padrão): tudo dentro de min(distância, Fim) é desenhado.
- O raio dos chunks ativos e o dos cabos passam a ser, no mínimo, essa distância.
- Os limites por quadro, o LOD de pequenos e a distância adaptativa ficam desligados.
- A fusão de peças (assados/HLOD) continua, porque ela desenha os mesmos objetos, só que juntos.
- Desligando a opção, volta tudo como antes.

## 2. Conectores SATA (receptáculo e plugue)

**Padrão SATA.**
- Dados: 7 contatos (GND, A+, A−, GND, B−, B+, GND).
- Energia: 15 contatos (3 × 3,3 V, 3 × GND, 3 × 5 V, 3 × GND, 3 × 12 V, com contatos de pré-carga mais longos).
- Passo de 1,27 mm.
- Os dois têm língua em "L": a perna do L é a chave que impede encaixar invertido.
- O plugue de dados costuma ter trava metálica.
- O de energia tem 5 fios: amarelo 12 V, preto, vermelho 5 V, preto, laranja 3,3 V.

**No app.** A ligação ficou assim:
1. **Receptáculo.** Todo HD, SSD e drive de CD/DVD tem receptáculos de verdade: trilhos, paredes, língua em L e contatos um a um. Ficam 0,3 mm para fora da traseira, sem dividir o plano com a carcaça.
2. **Plugue.** O cabo termina num plugue com a boca em L. O de dados tem a trava; o de energia, os 5 fios.
3. **Encaixe.** O PC acha onde está cada receptáculo (já montado na baia) e encaixa o plugue exatamente ali, com o último trecho reto, entrando pela traseira.
4. **Drive de CD/DVD.** Agora recebe energia da fonte e dados da placa-mãe (porta SATA seguinte).

## 3. Gabinete

- **Hastes saltadas.** As duas nervuras prensadas da bandeja eram meio-cilindros girados com o eixo para fora da chapa. Agora deitam ao longo da chapa.
- **Z-fighting do DVD.**
  - O corpo do drive tem 146 mm, centrado em x = −2 mm. A chapa esquerda da gaiola estava no mesmo plano da lateral do drive.
  - A gaiola agora tem 149 mm por dentro (1,5 mm de folga de cada lado), como uma baia de 5,25".
  - O drive fica preso por 2 parafusos M3 de cada lado, pelos rasgos da gaiola.

## 4. Testador e case de HD

- **Testador.**
  - Antes, o cabo era uma curva com um ponto 4 cm acima da ponta, e fazia laços no ar.
  - Agora o chicote parte do passa-cabo marcado na própria fonte e sai reto da face. Desce e corre deitado na mesa, com os cantos arredondados (retas e Bézier quadráticas, sem passar do ponto), e entra reto no plugue encaixado no testador.
- **Case de HD.**
  - Com o painel no case e sem disco, o HD/SSD na mão encaixa mirando o case e liga no conector SATA do painel.
  - O painel solto também aceita o disco, como antes.

## 5. Conectores do PC e espelho do I/O

- **PS/2 e P2.** O anel colorido era um disco cheio por cima da boca. Agora é uma coroa: aparecem os 6 furos, a chave e a blindagem do PS/2, e o furo de 3,5 mm do P2.
- **Entrada C14 (IEC 60320).** A moldura era uma placa cheia e a chapa da fonte tampava o fundo. Agora a moldura é vazada e aparecem o rebaixo, com os cantos de cima chanfrados, e as 3 lâminas.
- **Espelho do I/O.** Ganhou o friso prensado em volta e o nome de cada porta impresso junto do recorte (KB/MS, USB, LAN, VGA, DVI, HDMI, DP, ♪, COM, LPT). O recorte que junta portas diferentes fica sem nome.
- **Rótulo do HD.** O HD sem marca saía como "SSD"; agora sai "HD 7200 RPM · SATA".

## Fontes

- [SATA-IO — TP 037 (conectores SATA)](https://sata-io.org/sites/default/files/TP_037_SATA_TechProp_C110v1_1.pdf)
- [What are SATA connectors? — Assured Systems](https://www.assured-systems.com/uk/faq/what-are-sata-connectors/)
- [SATA — NIU (pinagem)](https://faculty.cs.niu.edu/~berezin/463/Study/sata.html)
- [Interpower — IEC 60320 C14 snap-in inlets](https://interpower.com/ic/news/interpower-iec-60320-c14-c16-and-c18-snap-in-inlets.html)
- [Drive bay — Wikipedia](https://en.wikipedia.org/wiki/Drive_bay)
- [How to do frustum culling with InstancedMesh — three.js forum](https://discourse.threejs.org/t/how-to-do-frustum-culling-with-instancedmesh/22633)
