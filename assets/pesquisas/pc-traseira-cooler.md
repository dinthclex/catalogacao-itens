# Pesquisa 276 — traseira funcional dos PCs, antena removível, cooler box detalhado e orientação da peça pega com E

**Rodada:** 276ª (22/10/2026)

**Fotos de referência:** pasta `pc` no computador do usuário, com 11 fotos: traseira, interior, componentes, lado, frente e embaixo.

## 1. Traseira dos PCs (todos os desktops)

### Pedido

- Ao tirar a fonte, ainda fica a parte preta da tomada.
- O espelho deve poder ser colocado e retirado em todos os PCs.
- Os furos da traseira devem ser reais, vistos por dentro.
- Nada na traseira deve ser só textura: tudo deve ser peça colocável/removível, com medidas coerentes.

### Chapa traseira recortada de verdade (ExtrudeGeometry com furos)

- **Vão da fonte:** padrão ATX, 150 × 86 mm (270ª).
- **Abertura do espelho do I/O:** 159 × 44,5 mm, a medida padrão ATX.
- **Aberturas dos slots de expansão:**
  - no passo padrão de 20,32 mm (0,8");
  - cada abertura tem 10,3 × 1,24 cm.
- **Ventilação:** furos redondos Ø 5 mm em passo de 7 mm, dentro do círculo da ventoinha de 120 mm, mais os 4 furos de fixação (105 mm).
  - Furos que encostariam em outra abertura são descartados.
  - Na minitorre preta ficam 181 furos.
- **Texturas retiradas:** a grade redonda e a grade colmeia que eram textura saíram.

### Portas

Cada porta só aparece se a peça que a tem estiver no PC:

- entrada C14 → fonte;
- USB, RJ45, vídeo e áudio de trás → placa-mãe;
- saídas de vídeo → placa de vídeo.

**Teste:** sem a fonte, a malha `porta:ac` não existe mais. Era ela a "parte preta da tomada".

As portas de trás agora têm profundidade: vão da face de fora até a placa, passando pelo espelho.

### Espelho do I/O (família `espelho`)

- **Todas as placas:** vale para qualquer placa-mãe. As placas que vinham "com espelho integrado" já o trazem colocado; se o usuário tirar, fica `pecas.semEspelho`.
- **Peça:**
  - chapa de 159 × 44,5 mm;
  - moldura dobrada por dentro;
  - dedos de aterramento.
- **Tirar e colocar:**
  - clique/E no espelho tira (funciona pela traseira, com a tampa lateral fechada, e com o PC ligado);
  - com o espelho na mão, o encaixe verde na abertura o recoloca;
  - E fora de um encaixe deixa o espelho no cenário como peça avulsa (`pc_peca_espelho`).

### Tampas dos slots

- **Estado:** `obj.pc.semTampaSlot = [k…]`.
- **A tampa:** chapa de 120 × 18,4 mm com rasgos de ventilação e a aba dobrada. Fica encostada por dentro da traseira, atrás da abertura.
- **Tirar e recolocar:** clique/E na tampa tira; no vão vazio (área de clique invisível), recoloca.
- **Slot com placa:** o slot fica fechado pelo suporte (bracket) da própria placa:
  - a placa de vídeo ocupa o x16 e mais o de baixo, se tiver 2 slots;
  - as placas de rede usam os PCIe x1 nos slots 1, 3 e 4.

### Geometria coerente

| Ajuste | Antes | Agora |
|---|---|---|
| Borda de trás da placa-mãe (`zR`) | 3 cm da traseira | 1,2 cm |
| Conector do slot | — | a 1,76 cm da borda da placa |
| Suporte das placas | flutuando | encostado por dentro da chapa traseira |
| Slots PCIe x1 | acima do x16, atrás do espelho do I/O | passo de 20,32 mm (x16, x1, PCI, PCI, como na placa das fotos) |
| Placa-mãe com a fonte em cima | 3,5 cm mais baixa (a Micro-ATX de 24,4 cm passava do fundo) | 5 mm abaixo da fonte |

Na minitorre preta, os 4 slots caem nas 4 aberturas.

### Antena Wi-Fi

- **Conector RP-SMA (é da placa):**
  - porca sextavada de 8 mm presa no suporte, e a contraporca;
  - corpo rosqueado de 1/4"-36 (Ø 6,35 mm), que atravessa a abertura do slot e sai 7,5 mm para fora do gabinete.
- **A antena** rosqueia na ponta:
  - a base recartilhada cobre os últimos 6,5 mm da rosca;
  - clique no corpo continua mudando a pose: em pé, 45° ou deitada;
  - clique na base desrosqueia (`obj.pc.antenasFora`);
  - sem a antena, clique no conector dourado rosqueia de novo.

## 2. Cooler box detalhado

**Pedido:** "Detalhe mais a ventoinha. Há quatro hastes, quatro engates para a placa-mãe e um dissipador com várias chapas."

Mais tarde, o usuário completou: "A ventoinha fica logo acima do dissipador, podendo girar livremente."

**Referência de mercado:** cooler box das plataformas LGA115x (ex.: o de 80 mm e 2500 rpm). Tem um dissipador radial de alumínio extrudado e uma ventoinha de 80 mm por cima, presos por 4 engates push-pin nos cantos de um quadrado de 75 × 75 mm. A altura fica em torno de 47 mm.

### No app (`coolerBox` em `pc-pecas-detalhe.js`)

- **Dissipador:**
  - base lisa e núcleo cilíndrico;
  - 52 aletas radiais curvas: cada uma em 2 trechos, todas numa geometria só, com Ø ≈ 91 mm.
- **Moldura plástica preta:**
  - anel em volta da ventoinha;
  - as **4 hastes**: os raios que seguram o motor, por cima das pás, e os braços até os cantos;
  - as **4 pernas** com os **engates**: pé fendido que atravessa a placa, pino de trava branco e a seta "gire para soltar".
- **Ventoinha:**
  - 7 pás curvas (4 trechos de inclinação crescente);
  - fica logo acima das aletas (1 mm) e dentro do anel: as pás vão até Ø 78 mm e o anel tem Ø 81 mm;
  - abaixo dos raios do motor; nada encosta nas pás, que giram soltas com o PC ligado;
  - o adesivo fica no motor, a parte fixa.

## 3. Peça pega com E

**Pedido:** "Ao se pegar uma peça com o E, ela deve ficar na mesma orientação que estava ao pressionar o E para deixá-la em um novo lugar."

- **Na mão:** a peça fica num grupo com a orientação do mundo de quando foi pega:
  - `obj.angulo`, se era uma peça avulsa;
  - a do PC de onde saiu;
  - para uma peça nova, a da primeira vista.
- **Pose:** a peça já aparece deitada como fica no cenário (`_poseLivre`, a mesma conta de `construirPecaAvulsa`).
- **Soltar com E:** o objeto recriado recebe essa orientação. O pendrive segue a mesma regra.
- **Encaixe verde:** encostada num encaixe, a peça assume a pose dele, como antes.
- **Teste:** um pente de RAM avulso com ângulo 1,1 foi pego, a câmera girou para 2,5 rad e, solto, o pente voltou com ângulo 1,1.

## Fontes

- [Intel E97379-003 — cooler de 80 mm para LGA115x (gigante.co.uk)](https://gigante.co.uk/collections/all/products/intel-e97379-003-intel-socket-80mm-2500rpm-black-oem-heatsink-fan-cpu-cooler-reliable-and-efficient-cooling-solution-designed-for-intel-lga115x-processors)
- [Intel E97379-003 — medidas (galaxus)](https://www.galaxus.it/en/s1/product/intel-e97379-003-4870-mm-cpu-coolers-34506075)
- [Tampa de slot PCI para gabinete (electrokit)](https://www.electrokit.com/en/slot-cover-pci-for-pc-case)
- [StarTech — tampas de slot de expansão de perfil completo](https://shop.avoira.com/catalog/product/view/id/9124197/category/3)
- [ATX — Wikipedia (espelho do I/O de 159 × 44,5 mm, passo dos slots de 0,8")](https://en.wikipedia.org/wiki/ATX)
- [SMA connector, RP-SMA — Wikipedia](https://en.wikipedia.org/wiki/SMA_connector)
