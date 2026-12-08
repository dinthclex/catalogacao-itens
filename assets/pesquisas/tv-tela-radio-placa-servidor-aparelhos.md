# Tela da TV na placa de vídeo, rádio (estações, CD/DVD/BD, fita), placa de circuito, servidor com aparelhos (323ª rodada)

Pedidos (resumo; verbatim nos comentários `[323ª]` do código): imagem da TV do cenário como no modo estudo (entrelaçado/progressivo,
qualquer linhas/frequência/sistema, "duplo buffering", interferência da antena com controle real por padrão); modo assistir TV; Por dentro
sincronizado; tela inteira com as tríades em 2D e 3D (tela arredondada/plana); 50/60 Hz com a rede elétrica e a visão dos elétrons em 2D e
3D; rádio (rolos da fita de verdade, CD com pits e opções DVD/capacidade/gravação, 2D e 3D, cabeçote funcional, estações de verdade com
chiado, som de cada tecnologia, "perto de mim" travado); placa de circuito (fabricação, percloreto, limpeza, soldagem, ligar em
bateria/fonte); olhar dentro dos objetos sem gravidade; farol sem as faces de dentro; travadas no 3D; aparelhos enviando arquivos ao PC.

## 1. Travadas no 3D (exemplo 322, configurações de fábrica)

Medido com o desenho do WebGL desligado (só o JavaScript de cada quadro, câmera girando 15 s): **picos de 150–280 ms a cada ~0,7 s**.
Causa: depois de "restaurar a fábrica", o cache das prévias da Trena 3D (Configurações 3D) fica vazio e elas eram geradas em segundo plano
com `requestIdleCallback(fn, { timeout: 500 })`. Com o laço do 3D rodando a página nunca fica ociosa, o prazo vencia e cada prévia (um 2º
contexto WebGL, materiais novos → compilação de shaders, render e `toDataURL`, que espera a GPU) rodava no meio dos quadros. Agora só gera
com folga real (≥ 30 ms ociosos), com o 3D parado há 2 s e no máximo uma a cada 1,5 s: **máximo de 83 ms** na mesma medição (ruído do
navegador sem GPU). O resto do quadro (painéis, sistemas, rótulos) ficou abaixo de 10 % do tempo.

## 2. A tela da TV na placa de vídeo

- **Buffer duplo do fósforo** (ping-pong de dois render targets): uma textura com **uma linha por linha ativa** do padrão (320/377/400/
  480/576/737/1035) × 640 amostras. A cada quadro, para cada linha, o shader calcula quando o feixe passou por ela no intervalo [t0, t1]:
  fase = paridade·Tc + (linha do campo + intervalo vertical + posição horizontal)/linhas por campo · Tc; repete a cada P (Tc no progressivo,
  2·Tc no entrelaçado). Soma exata para n passagens: `E · e^(−(t1−ts)/τ) · (1 − e^(−nP/τ))`, com o que já estava decaindo por `e^(−Δt/τ)`.
  τ ≈ 45 ms (fósforo P22 + persistência da visão). Funciona com qualquer taxa de quadros do 3D e mostra o "pente" do entrelaçado em
  movimento e o tremor de linha.
- **Sinal analógico**: luminância com ~4,2 MHz (sistema M), 5 MHz (PAL B/G), 6 MHz (SECAM), crominância ~1,3 MHz (a cor escorre); linha
  ativa ≈ 52,6 µs → meio ciclo da maior frequência ≈ 1/(2·BW·52,6 µs) da largura.
- **Interferência**: chuvisco de faixa limitada (riscos horizontais), CAG (o contraste cai e o ruído sobe), "color killer" abaixo de ~30–55 %
  de sinal, fantasma (multipercurso, eco deslocado ~2–3 µs), perda de sincronismo H (linhas tremendo/rasgando) e V (rolando). Controle no
  painel: "Real (pela antena)" (padrão: antena interna/externa/nenhuma, hastes, distância às emissoras) ou fixa.
- **Vidro**: perfil gaussiano do feixe (σ maior em linha clara — blooming), máscara de sombra em delta (~0,75 mm na TV de 20" → ~530
  tríades), grade de abertura/fendas (monitor ~0,27 mm), esmaecida quando menor que o pixel (sem moiré).

## 3. Rede elétrica (aba 50/60 Hz)

Gerador síncrono de 2 polos: 3600 rpm → 60 Hz, 3000 rpm → 50 Hz (lei de Faraday: fem = −dΦ/dt). Geração em ~13,8 kV; transformador
elevador para 138–500 kV (corrente menor, perdas I²R menores); subestações abaixadoras para 13,8 kV (distribuição); transformador do poste
para 127/220 V. Elétrons: deriva de micrômetros por ciclo (velocidade de deriva ~mm/s em DC) sobre a agitação térmica (~10⁵–10⁶ m/s); a
energia segue o campo eletromagnético em volta dos fios.

## 4. CD, DVD e Blu-ray

| | λ | NA | passo | pit mín. | largura | v linear | capacidade |
|---|---|---|---|---|---|---|---|
| CD | 780 nm | 0,45 | 1,6 µm | 0,833 µm (3T) | 0,5 µm | 1,2–1,4 m/s | 650–700 MB |
| DVD | 650 nm | 0,60 | 0,74 µm | 0,40 µm | ~0,32 µm | 3,49 m/s | 4,7 GB/camada |
| BD | 405 nm | 0,85 | 0,32 µm | 0,149 µm (2T) | ~0,13 µm | 4,92 m/s | 25 GB/camada |

Ponto do laser ≈ 1,22·λ/NA (CD ≈ 2,1 µm). Profundidade do pit ≈ λ/4 no policarbonato → interferência destrutiva (pit escuro). EFM (CD,
3T–11T, 14 bits por byte), EFM+ (DVD, 3T–14T), 17PP (BD, 2T–8T). CLV: ~500 rpm no começo, ~200 rpm no fim (CD). Trilha: π(r₁² − r₀²)/p ≈
5,4–5,7 km. **Gravação**: CD-R — corante (cianina, ftalocianina, azo) sobre um sulco-guia com wobble (22,05 kHz, ATIP); o laser sobe para
~20 mW em pulsos e o corante (~250 °C) se decompõe: a marca reflete menos. CD-RW — liga de mudança de fase (AgInSbTe/GeSbTe): escrita
(~12–14 mW) funde acima de ~600 °C e o resfriamento rápido deixa amorfa; apagamento (~5–7 mW, ~200 °C) recristaliza; ~1000 ciclos.

## 5. Fita cassete

4,76 cm/s; fita de 3,81 mm; C60 ~92 m (18 µm), C90 ~135 m (12 µm), C120 ~180 m (9 µm); cubos de ~22 mm de diâmetro; raio do rolo
r = √(r_cubo² + L·e/π). Cabeçote: núcleo em anel (permalloy/ferrite), bobina, entreferro ~1 µm; gravação com polarização AC de ~100 kHz;
apagamento antes; cabrestante + rolete de pressão; almofada de feltro com mola no casco.

## 6. Rádio do cenário: estações de verdade, chiado e timbre

Mesmo diretório do estudo (Radio Browser). Timbre por tecnologia (Web Audio): válvulas AM ~150–3500 Hz + saturação (tanh) + ronco 60 Hz;
transistor ~180–6000 Hz; FM ~60–13 000 Hz. Só é possível processar emissoras com CORS (o Icecast 2.4+ envia por padrão); sem CORS toca
direto. **"Perto de mim" travado**: além do pedido de localização que podia ficar sem resposta, o `new Audio()` do estudo pegava o
`Audio` do three.js (o `lib/three.global.js` cria um `Audio` global de áudio 3D depois que o 3D abre) — a função caía antes de buscar as
emissoras. Agora `document.createElement('audio')`, vigia de 9 s e localização aproximada pela rede (GeoJS, ipwho.is).

## 7. Placa de circuito (fabricação caseira)

Limpeza: lixa 400–600, álcool isopropílico/acetona, teste da água. Transferência: impressão a laser espelhada em papel brilhante, ferro
3–5 min, água morna ~5 min. Percloreto de ferro: ~200 g/300 ml (ou 250 g/500 ml), 40–45 °C (nunca > 60 °C), agitar a cada 30–60 s, 10–20
min a 40 °C (25–40 min a 25 °C); bandeja de plástico/vidro; luvas nitrílicas, óculos, ventilação; FeCl₃ + Cu → FeCl₂ + CuCl; descarte
neutralizando com bicarbonato (nunca na pia). Furos 0,8 / 1,0 / 1,2–1,5 mm. Solda: pad e terminal juntos, solda pelo lado oposto à ponta,
2–4 s, sem mexer; Sn63/Pb37 funde a 183 °C (ponta ~320–350 °C), SAC305 ~217–220 °C (ponta ~350–380 °C). Solda fria: pouco calor,
superfície suja/oxidada, fluxo fraco ou peça mexida. Ligar: polaridade, fusível, limite de corrente, diodo contra inversão, 100 nF por CI,
R = (V − Vf)/I.

## 8. Aparelhos enviando para o PC

Um ID por aparelho (gerado e guardado nele) e um nome; pasta `storage/aparelhos/<nome>__<id>/` com `itens/` (um .json por patrimônio),
`mapas/`, `fotos/` e `aparelho.json`. O PC lista e mescla quando quiser (o importador pergunta o que fazer com os repetidos). Os itens do
salvamento automático que vêm de outro aparelho também vão para a pasta dele (o catálogo do PC não muda até a mesclagem).

Fontes: [zbotic — DIY PCB etching (toner transfer e FeCl₃)](https://zbotic.in/diy-pcb-etching-at-home-toner-transfer-and-fecl3-method/) ·
[ASEE — An unsophisticated PCB fabrication process](https://peer.asee.org/an-unsophisticated-printed-circuit-board-fabrication-process-requiring-only-a-laser-printer-and-copper-etchant.pdf) ·
[Best PCBs — cold solder joint × good joint](https://www.bestpcbs.com/blog/2026/01/what-is-a-cold-solder-joint-cold-solder-joint-vs-good-solder-joint/) ·
[Sony — Manufacturing Technology of the Compact Disc](https://vidachestvo.ru/images/a/af/Sony._Manufacturing_Technology_of_the_Compact_Disc.pdf) ·
[ITWissen — compact disc](https://itwissen.info/compact-disc-CD-108018.html) ·
[Scientific American — How do rewriteable CDs work?](https://www.scientificamerican.com/article/how-do-rewriteable-cds-wo/) ·
[CACM — Phase-change recording](https://cacmb4.acm.org/magazines/2000/11/7521-phase-change-recording/fulltext) ·
[Wikipedia — Audio tape specifications](https://en.wikipedia.org/wiki/Audio_tape_specifications) ·
[NAB Cassette Tape Standard (1976)](https://www.richardhess.com/tape/history/NAB/NAB_Cassette_Tape_Standard_1976_searchable.pdf) ·
[ipwhois.io (ipwho.is)](https://ipwho.is/)
