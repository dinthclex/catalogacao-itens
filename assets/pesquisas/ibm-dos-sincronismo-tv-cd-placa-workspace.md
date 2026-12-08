# IBM PC 5150 e PC DOS, sincronismo da TV de tubo, CD bit a bit, fita, placa e ajustes do app (324ª rodada, 02/11/2026)

## PC DOS 1.0 / 1.1 (IBM PC 5150)
- O PC DOS 1.0 saiu em agosto de 1981, junto com o 5150; o 1.1 em 1982 (dupla face, EXE2BIN). Os comandos **internos** ficam no COMMAND.COM: COPY, DATE, DEL/ERASE, DIR, PAUSE, REM, REN/RENAME, TIME, TYPE e a troca de unidade (A:, B:). Os **externos** são programas no disquete: CHKDSK, COMP, DEBUG, DISKCOMP, DISKCOPY, EDLIN, FORMAT, MODE, SYS, LINK, além de BASIC/BASICA.
- CLS e VER só vieram no DOS 2.0 (1983). No app eles continuam aceitos e aparecem marcados como "DOS 2.0".
- O disquete de 5¼" do 5150 tinha 160 KB (uma face, 40 trilhas, 8 setores de 512 bytes). Por isso o CHKDSK simulado mostra 160 256 bytes.
- O 5150 não tinha relógio com bateria: a data e a hora eram digitadas a cada partida.
- COPY CON arquivo cria um texto digitando. O fim é ^Z (tecla F6) + Enter.

## Tela de época: MDA e monitor 5151
- O MDA mostra 80 × 25 caracteres em células de 9 × 14 pontos, ou seja, 720 × 350.
- O monitor 5151 usa fósforo verde de persistência longa (P39): o texto "demora a apagar".
- O cursor do MDA é um sublinhado que pisca (linhas 12–13 da célula).
- No app:
  - a tela do estudo desenha o texto numa camada própria, só quando ele muda, e uma cópia borrada por cima dá o brilho do fósforo;
  - linhas de varredura e vinheta são CSS por cima do canvas.

## Sincronismo da TV de tubo (V-HOLD / H-HOLD)
- O oscilador vertical e o oscilador horizontal da TV correm "soltos" e só travam no sinal se estiverem perto dele, dentro da **faixa de captura**.
  - Vertical fora da faixa: a imagem **rola** para cima ou para baixo, na velocidade da diferença entre os dois.
  - Horizontal fora da faixa: a imagem **rasga** em faixas diagonais.
- Os botões V-HOLD e H-HOLD trazem os osciladores de volta para a faixa.
- No app:
  - modo automático (sempre trava, como as TVs com AFC e as digitais);
  - modo manual: fv = campos × (1 + 0,25·V), fh = linhas × campos/2 × (1 + 0,15·H), com captura de 5 % (V) e 3 % (H);
  - velocidade do rolamento: (fv_sinal − fv)/fv_sinal × 3; rasgo: |Δfh|/fh × 6.

## Fita cassete: rolos pelo comprimento
- O cabrestante puxa a fita a velocidade constante: 4,76 cm/s (1 7/8 ips).
- Cada carretel gira com ω = v / r. O raio de cada rolo sai da área enrolada: π(r² − r0²) = comprimento × espessura. Por isso o rolo que esvazia acelera e o que enche desacelera.
- No avanço e no rebobinamento, o motor puxa direto pelo carretel (ω do motor constante), então a velocidade linear muda com o raio.

## CD / DVD / Blu-ray: bit a bit
- Velocidade linear constante (CLV) de 1,2–1,4 m/s no CD. Rotação = v / (2πr): cerca de 500 rpm no começo da trilha (raio de 23 mm) e cerca de 200 rpm na borda (58 mm).
- Na escala de 1 bit (T ≈ 278 nm a 1,3 m/s, isto é, ~4,3 Mbit/s de canal), ver bit a bit pede câmera lenta de 10⁻⁸ a 10⁻⁹. Daí o controle até 1/1 000 000 000×. O rpm "na tela" é o rpm real × a velocidade escolhida.
- Posição do cabeçote a partir do raio: espiral de passo p, comprimento lido s = π(r² − r0²)/p.

## Placa de circuito
- O percloreto ataca primeiro as bordas e onde há mais agitação, e a frente avança de forma irregular. O cobre exposto escurece (óxido) antes de sumir, e então aparece a fenolite (FR-1, bege-claro).
- Z-fighting acontecia porque o cobre estava 0,01 mm acima do topo da base. Agora o cobre é uma face própria, com polygonOffset.

## 2D: quadro em cache durante o zoom
- Com mapas grandes (≥ 1 500 objetos), o gesto reaproveita o último quadro transformado. Ao afastar, a borda nova só aparece no refinamento ("cortado"). Ao aproximar, o quadro antigo é ampliado ("borrado").
- O corte pela tela (culling) usa uma folga de 40 px e não era o causador.
- Agora as duas coisas são configuráveis, junto com a folga do culling.

## Fontes
- PCjs — IBM PC DOS 1.00: https://www.pcjs.org/software/pcx86/sys/dos/ibm/1.00
- PCjs — IBM PC DOS 1.10: https://www.pcjs.org/software/pcx86/sys/dos/ibm/1.10
- Manual IBM DOS 1.0 (jan/1982, bitsavers): https://ia801708.us.archive.org/35/items/bitsavers_ibmpcdos61_7006095/6172220_DOS_1.0_Jan82.pdf
- IBM Monochrome Display Adapter (Wikipedia): https://en.wikipedia.org/wiki/IBM_Monochrome_Display_Adapter
- MDA: notas técnicas (seasip.info): https://seasip.info/VintagePC/mda.html
- IBM 5151 (Wikipedia): https://www.wikipedia.org/wiki/IBM_5151
- Sam's FAQ — TV: perda do travamento vertical: https://repairfaq.org/samnew/tvfaq/tvvlockl.htm
- Radio Shack — TV Tube Symptoms & Troubles (1973): https://www.worldradiohistory.com/BOOKSHELF-ARH/Technology/Radio-Shack/Radio-Shack-TV-Tube-Symptoms-&-Troubles-1973-Middleton.pdf
