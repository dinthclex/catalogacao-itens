# Leitores ópticos CD/DVD/Blu-ray por dentro, fita cassete, rádio e Porta 5 (325ª rodada, 02/11/2026)

## Os três formatos: medidas
| | CD | DVD | Blu-ray |
|---|---|---|---|
| Laser | 780 nm (infravermelho) | 650 nm (vermelho) | 405 nm (azul-violeta) |
| Abertura numérica da lente (NA) | 0,45 | 0,60 | 0,85 |
| Camada sobre os dados | 1,2 mm (o disco todo) | 0,6 mm (dois discos de 0,6 mm colados) | 0,1 mm (camada de cobertura) |
| Passo da trilha | 1,6 µm | 0,74 µm | 0,32 µm |
| Menor pit/marca | 0,83 µm | 0,40 µm | 0,149 µm |
| Capacidade (1 camada) | 650–700 MB (74–80 min de áudio) | 4,7 GB (8,5 GB em 2 camadas) | 25 GB (50 GB em 2 camadas) |
| Modulação | EFM (8 → 14 bits + 3 de junção) | EFMPlus (8 → 16) | 1-7PP |
| Correção de erros | CIRC (Reed-Solomon cruzado e intercalado) | RS-PC | LDC + BIS |
| Velocidade linear 1× | 1,2–1,4 m/s | 3,49 m/s | 4,92 m/s |

- O disco tem sempre 120 mm e 1,2 mm de espessura.
- Os documentos:
  - Red Book (CD-DA, IEC 60908);
  - Yellow Book (CD-ROM, publicado como ECMA-130);
  - os livros do DVD Forum;
  - os white papers da Blu-ray Disc Association.
- **Velocidade de giro.** No CLV (velocidade linear constante) o disco gira mais rápido no centro: um CD 1× vai de cerca de 500 rpm no começo a cerca de 200 rpm no fim. Por isso o app calcula o rpm pela posição do cabeçote.

## As peças do leitor e o que cada uma resolve
- **Motor do prato (spindle).**
  - É um motor sem escovas (brushless DC): bobinas no estator e uma "lata" de ímãs no rotor.
  - O disco fica no prato com um anel de borracha.
  - O disco é preso por um grampo magnético (ímã na tampa e chapa no grampo, ou o contrário).
- **Cabeçote óptico (OPU, pickup).** A luz passa, em ordem, por:
  1. diodo laser;
  2. grade de difração (gera os 2 feixes laterais do método de 3 feixes);
  3. divisor de feixe polarizado e lâmina de ¼ de onda;
  4. colimador;
  5. espelho a 45°;
  6. lente objetiva.
  - Na volta, uma **lente cilíndrica** deixa o ponto astigmático sobre um **fotodiodo de 4 quadrantes** (A, B, C, D).
- **Foco (método astigmático).**
  - Erro de foco: FE = (A + C) − (B + D).
  - Com o foco certo, o ponto no fotodiodo é redondo e FE = 0.
  - Com o disco perto ou longe demais, o ponto vira uma elipse numa diagonal ou na outra.
- **Atuador da lente (voice coil).**
  - A lente fica numa peça presa por 4 (ou 6) fios de suspensão, entre ímãs.
  - A bobina de foco sobe e desce a lente; as bobinas de trilha movem-na para os lados.
  - O servo de foco corrige centenas a milhares de vezes por segundo. É isso que segura a leitura quando o disco é empenado ou balança.
- **Trilha.**
  - No CD, pelo método de 3 feixes: TE = E − F, a diferença entre os feixes laterais.
  - No DVD e no BD, por push-pull: TE = (A + D) − (B + C). No DVD-ROM também por DPD (diferença de fase).
- **Carro (sled).**
  - O cabeçote inteiro anda do centro para a borda em duas guias.
  - Ele é levado por um motor com engrenagens e uma cremalheira (ou por um fuso).
  - O atuador faz o ajuste fino; o carro faz o deslocamento grosso.
- **Cabo flat.** Liga o carro à placa principal, com uma dobra em U de comprimento fixo que acompanha o carro.
- **Sinais elétricos.**
  - RF: a soma A + B + C + D, que é o "olho" dos pits.
  - FE e TE vão para os servos.
  - A placa tem o DSP (EFM/CIRC), o driver dos motores e o controle do laser (APC).

## Problemas do desenvolvimento e as soluções
- **Inclinação do disco (tilt) e NA maior.**
  - Quanto maior a NA, mais o tilt causa coma. Por isso a camada sobre os dados foi afinando: 1,2 mm → 0,6 mm → 0,1 mm.
  - O BD ganhou uma camada dura (hard coat) contra riscos.
  - Discos de 2 camadas precisam corrigir a aberração esférica, com um expansor de feixe ou cristal líquido no cabeçote.
- **Discos desbalanceados em alta rotação.** Acima de ~40× (≈ 10 000 rpm no centro), o disco vibra e pode até estilhaçar. Saídas:
  - limitar a velocidade (52× virou o teto do CD);
  - usar CAV/Z-CLV;
  - o **balanceador de esferas**, um anel com esferas soltas no prato que se arrumam do lado oposto ao desbalanceio (patentes US6061325A e US6243351).
- **Riscos e sujeira.** O CIRC intercala os dados por milhares de quadros, então um risco vira muitos erros pequenos e corrigíveis. Além disso, o foco fica na camada de dados, e a poeira na superfície fica fora de foco.
- **Buffer underrun na gravação.**
  - Se o computador não entrega os dados a tempo, a gravação estraga o disco.
  - O BURN-Proof (Sanyo, 2000) e similares pausam o laser e retomam exatamente no ponto.
- **Compatibilidade.** Um leitor de BD que lê DVD e CD tem 2 ou 3 lasers, lentes ou caminhos ópticos no mesmo cabeçote (HOP).
- **Batida no leitor.**
  - O disco oscila; no app, a oscilação é amortecida com ~6,5 Hz e some em ~1 s.
  - O servo de foco e o de trilha acompanham.
  - Se a pancada passar do alcance do atuador, a leitura perde o foco e o leitor refaz a busca (no áudio, o buffer anti-choque cobre).

## Fita cassete (o que o estudo mostra)
- **Fita.** Tem 3,81 mm de largura e corre a 4,76 cm/s. A espessura total depende da duração:
  - C60 ≈ 18 µm;
  - C90 ≈ 12 µm;
  - C120 ≈ 9 µm.
- **Caminho da fita.**
  1. Sai do carretel e passa pelas guias.
  2. Passa pela cabeça de apagar (só na gravação).
  3. Passa pela cabeça de gravação/leitura (entreferro de poucos µm) e pelo feltro de pressão.
  4. Passa entre o cabrestante (capstan, eixo que dá a velocidade) e o rolete de borracha.
  5. Chega ao outro carretel.
  - O raio de cada rolo vem do comprimento enrolado: r = √(r₀² + L·e/π).
- **Gravação.**
  - Usa polarização AC (bias de ~100 kHz) somada ao sinal, para a magnetização seguir o sinal de forma linear.
  - Equalização: 120 µs (ferro) e 70 µs (cromo/metal).
  - Na leitura, a tensão na cabeça é proporcional a dΦ/dt. Por isso o osciloscópio da leitura mostra a derivada.

## Rádio: estações de verdade
- As estações vêm do diretório aberto **Radio Browser** (radio-browser.info), pelos servidores espelho de1/de2/nl1/at1/fi1.api.radio-browser.info.
- A localização aproximada para "Perto de mim" vem de get.geojs.io / ipwho.is.

## Porta de 2 folhas: eixo de giro
- A folha gira em volta do **pino da dobradiça**, não da borda no meio da espessura.
- Na dobradiça de pino, o pino fica na face da folha, um pouco além da borda. Por isso a folha aberta encosta na face da parede.
- O 2D desenha o mesmo:
  - marco na espessura da parede;
  - folhas de 4 cm rentes à face;
  - pinos;
  - arco em volta do pino.

## Fontes
- ECMA-130 (CD-ROM): https://www.ecma-international.org/wp-content/uploads/ECMA-130_2nd_edition_june_1996.pdf
- Blu-ray Disc Format — White paper: https://gnusha.org/~nmz787/pdf/White_paper_Blu-ray_Disc_Format.pdf
- Diferença entre CD, DVD e Blu-ray (Samsung): https://www.samsung.com/in/support/tv-audio-video/what-is-the-difference-between-blu-ray-disc-dvd-and-cd/
- Óptica de leitores (Frontiers of Optoelectronics): https://journal.hep.com.cn/foe/EN/Y2014/V7/I4/409
- Patente — servo de foco (US 7764582) e cabeçote óptico (US 6946634), USPTO
- Balanceador de esferas: https://patents.google.com/patent/US6061325A e https://patents.google.com/patent/US6243351
- BURN-Proof / buffer underrun: https://www.safaribooksonline.com/library/view/pc-hardware-in/0596003536/ch11s04.html
- Problemas na gravação de CD: https://engelmann.com/en/pages/cd-brennen-probleme
- Radio Browser API: https://api.radio-browser.info/
