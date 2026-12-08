# Bancada de PC, conectores, memórias, TV/monitor de tubo e render realista

Pesquisa da 297ª rodada (28/10/2026). Ela reúne as medidas e o funcionamento reais usados nos objetos. Todas as medidas estão em metros (ou em mm, quando indicado). As marcas usadas são fictícias.

## 1. Testador de fonte ATX (funcional)

- **Formato comum.** É uma caixa de ~110 × 70 × 25 mm. O conector de 20/24 pinos fica de um lado e o de 4/8 pinos (EPS/P4) do outro. Nas laterais ficam as entradas PCIe 6/8, SATA e Molex/FDD. Há três famílias:
  - visor LCD com as tensões: +12 V1, +12 V2, +5 V, +3,3 V, −12 V, +5 VSB e o PG em ms;
  - corpo de alumínio escovado;
  - versão só com LEDs.
- **Funcionamento.** O testador aterra o PS_ON#, e então a fonte liga e a ventoinha gira. O PWR_OK (PG) sobe de 100 a 500 ms depois que as tensões estabilizam. Esse atraso aparece no visor. Se faltar uma tensão, o testador apita.
- **Conector.** Molex Mini-Fit Jr., passo de 4,20 mm e 2 fileiras. As cores ATX são:
  - amarelo +12 V, vermelho +5 V, laranja +3,3 V e preto GND;
  - verde PS_ON, cinza PWR_OK, roxo +5 VSB e azul −12 V.
- **No app.** O 24 pinos fica em +x e o 8 pinos em −x. Os cabos saem da face da fonte voltada para o testador. O visor é por aparelho, com o atraso do PG. A fonte avulsa conectada esconde o próprio chicote de 24 pinos.

## 2. Case de HD externo e gabinete

- **Case de HD.** É um tubo de alumínio oco, com uma gaveta/painel onde o disco é parafusado e um suporte para ficar em pé. Cada parte pode ser carregada na mão e encaixada de novo, com alvos verdes.
- **Gabinete.** As partes removíveis são:
  - a tampa lateral direita, chapa de 0,6–0,8 mm com dobras em U nas bordas e furos dos parafusos 6-32;
  - a frente (bezel), que é oca: casca de 2,5 mm com nervuras, encaixes e as aberturas das baias.
- **Espelho de I/O.** Tem 158,75 × 44,45 mm. Os recortes seguem as portas reais da placa-mãe.

## 3. Conectores (macho/fêmea)

| Conector | Medidas reais usadas |
|---|---|
| VGA (DE-15) | Casca "E", 3 fileiras (5/5/5), parafusos 4-40 (UNC), passo de 2,29 mm |
| Serial (DE-9) e paralela (DB-25) | Casca "E" com 9 pinos e casca "B" com 25 pinos, passo de 2,77 mm, D trapezoidal de 10° |
| DVI-D / DVI-I | 24 pinos (3 × 8). O DVI-I tem mais 4 pinos analógicos e a lâmina em cruz; o DVI-D tem só a lâmina |
| HDMI tipo A | 13,9 × 4,45 mm, 19 contatos alternados |
| DisplayPort | 20 contatos, canto chanfrado, travas com botão |
| RJ45 (8P8C) | Corpo transparente, trava, fios T568B |
| PS/2 (mini-DIN 6) | Blindagem, 6 pinos e chave plástica |
| USB 2.0 / 3.0 tipo A | Língua com 4 contatos, mais 5 contatos SS recuados no 3.0 (língua azul) |
| USB tipo B 3.0 | Corpo com "chapéu" |

## 4. Memórias (SIMM 30 até DDR5)

| Tipo | Comprimento × altura | Contatos | Entalhes e travas |
|---|---|---|---|
| SIMM 30 | 89 × 17 mm | 30 | Canto chanfrado e furo de trava |
| SIMM 72 | 108 × 25 mm | 72 | Entalhe central e canto chanfrado |
| SDRAM DIMM | 133,35 × 30 mm | 168 | 2 entalhes; chips TSOP |
| DDR | 133,35 mm | 184 | 1 entalhe; chips TSOP |
| DDR2 | 133,35 mm | 240 | 1 entalhe em outra posição; chips FBGA |
| DDR3 | 133,35 mm | 240 | 1 entalhe em outra posição; chips FBGA |
| DDR4 | 133,35 mm | 288, passo de 0,85 mm | Borda de contato curva no meio |
| DDR5 | 133,35 mm | 288 | Entalhe central deslocado; PMIC na própria placa |

- O pente pode ser de uma face (single-sided) ou de duas faces (double-sided).
- A placa também tem o chip SPD (EEPROM), componentes passivos e a etiqueta.
- As posições dos entalhes de DDR4/DDR5 são aproximadas, conforme o DIMM da Wikipedia e as fichas JEDEC resumidas.

## 5. TV e monitor de tubo (CRT) funcionais

- **Interior.** Os componentes modelados são:
  - tela de vidro grossa (face plate) com cinta de tensão e 4 orelhas de fixação;
  - funil com revestimento de grafite (aquadag) e pescoço de vidro;
  - canhão de elétrons com as grades G1–G4, 3 catodos, getter e o filamento aquecido (brilho laranja com o aparelho ligado);
  - jugo de deflexão (bobinas em sela) e anéis de convergência/pureza;
  - bobina desmagnetizadora (degauss) em volta do funil;
  - ventosa do anodo (~25 kV) com o fio vermelho até o flyback;
  - placa de fenolite com dissipadores e eletrolíticos.
  - Só a TV tem sintonizador, entrada F/IEC da antena e alto-falante.
- **Sinal.** Os canais VHF usam a portadora de vídeo dos canais 2 (55,25 MHz), 4 (67,25), 7 (175,25) e 11 (199,25). Os nomes das emissoras são fictícios.
  - A antena interna em V capta menos, e ainda menos com as hastes fechadas ou no VHF alto.
  - A antena externa Yagi (9 elementos, mastro de 2,6 m, a até 40 m) dá imagem limpa.
  - Sem antena, só chuvisco.
  - Com sinal fraco aparecem chuvisco, "fantasma" (eco deslocado) e perda de sincronismo vertical.
  - O chiado é ruído branco filtrado (passa-altas), proporcional à falta de sinal, ao volume e à distância.
- **Monitor.** Mostra o PC ligado pelo VGA (o mais próximo, a até 2,5 m, ou o escolhido no painel). Sem PC, aparece "SEM SINAL". O botão DEGAUSS faz a imagem ondular e dá um estalo.

## 6. Render realista (anexo "prompt-IA_render_realista")

- **Path tracing.**
  - BVH com divisão por SAH em textura (DataTexture), percorrido na GPU (WebGL2).
  - Amostragem por importância do ambiente HDRI, com CDF marginal e condicional e MIS.
  - Mapas PBR (cor, rugosidade, metal, normal, emissão) num atlas com mipmaps.
  - Filtragem anisotrópica.
  - Denoiser à-trous que preserva arestas, guiado por normal, profundidade e albedo.
- **Rasterizado acumulado.** Subamostragem por jitter de Halton e sol com jitter para as sombras suaves.
- **Escolha de mapeamento de tons.** "Neutro" é o Khronos PBR Neutral sem o "toe", para casar com a vista em tempo real.

## 7. Correções de animação

- **Porta de enrolar.** A fração da animação em andamento fica guardada (K_VIVO), então reconstruir o objeto no meio do movimento não faz a porta pular.
- **Escada de incêndio.** A escada de descida desce animada (3,2 s, suavizada).

## Fontes

- [DIMM — Wikipedia](https://en.wikipedia.org/wiki/DIMM)
- [D-subminiature — Wikipedia](https://en.wikipedia.org/wiki/D-subminiature)
- [DB9 / DB25 connector — TekWiki](https://w140.com/tekwiki/wiki/DB9_connector)
- [Mini-Fit Jr 4,20 mm (24 pinos ATX) — Electrokit](https://www.electrokit.com/en/stiftlist-mini-fit-24-pol-atx-kontakt-rak)
- [Rexus PST-3 20/24pin Power Supply Tester — Legit Reviews](https://www.legitreviews.com/rexus-pst-3-2024pin-power-supply-tester_809/2)
- [ATX power supply tester with LCD — Discount Electronics](https://shop.discountelectronics.com/atx-power-supply-tester-with-lcd-20-24-pin-more/)
- [Yagi–Uda antenna — Wikipedia](https://en.wikipedia.org/wiki/Yagi%E2%80%93Uda_antenna)
- [GE Techni-Talk 1958 (serviço de TV: jugo, flyback, alta tensão)](https://worldradiohistory.com/Archive-Company-Publications/GE-Techni-Talk/GE-Techni-Talk-1958-02-03.pdf)
- [US6686695 — CRT com bobina desmagnetizadora (USPTO)](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/6686695)
- [US5036246A — jugo de deflexão compensado (Google Patents)](https://patents.google.com/patent/US5036246)
