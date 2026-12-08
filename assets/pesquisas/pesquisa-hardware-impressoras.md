# Pesquisa — PCs, peças de mercado e impressoras (out/2026)

Base de dados do simulador de PC (152ª rodada, `js/pc/pc-catalogo.js`) e da futura sistemática de impressoras. Itens com [~] são aproximados ou variam por fabricante.

## Contexto de mercado (2026)
- RAM e SSD muito mais caros desde o fim de 2025 (demanda de IA); previsão de preços altos até 2027/28.
- NVIDIA adiou a linha RTX 50 Super (falta de GDDR7).
- Intel lançou o Core Ultra 200S Plus (Arrow Lake Refresh) em 26/03/2026.

## Placas-mãe
| Formato | Dimensões (mm) | RAM | PCIe x16 | M.2 |
|---|---|---|---|---|
| E-ATX | 305 × 330 | 4–8 | 3–4 | 4–6 |
| ATX | 305 × 244 | 4 | 2–3 | 3–5 |
| Micro-ATX | 244 × 244 | 2–4 | 1–2 | 2–3 |
| Mini-ITX | 170 × 170 | 2 | 1 | 1–2 |

| Socket | CPUs | Chipsets | RAM |
|---|---|---|---|
| LGA1700 | Core 12ª–14ª | H610, B760, Z790 | DDR4 **ou** DDR5 (a placa suporta um só) |
| LGA1851 | Core Ultra 200S / 200S Plus | H810, B860, Z890 | só DDR5 (inclui CUDIMM) |
| AM4 | Ryzen 1000–5000 | A520, B550, X570 | só DDR4 |
| AM5 | Ryzen 7000/8000G/9000 | A620, B650(E), X670(E), B840, B850, X870(E) | só DDR5 |

X870/X870E: USB4 obrigatório; A620 pode limitar a CPU a 65–120 W; B860 só faz overclock de memória.

## CPUs (núcleos/threads · base/boost GHz · TDP · vídeo integrado)
- LGA1700: i3-14100 4/8 3,5/4,7 60 W UHD 730 · i5-12400F 6/12 65 W sem vídeo · i5-14400 10/16 65 W UHD 730 · i7-14700K 20/28 125/253 W · i9-14900K 24/32 6,0 GHz 125/253 W.
- LGA1851 (sem Hyper-Threading; GPU Xe + NPU, exceto KF): Ultra 5 225 10C 65 W [~] · Ultra 5 245K 14C 125/159 W · Ultra 7 265K 20C 125/250 W · Ultra 9 285K 24C 125/250 W · 250K Plus / 270K Plus (Plus).
- AM4: Ryzen 5 5500 (sem vídeo) · 5600G (Vega 7) · 5700X · 5700X3D 105 W.
- AM5: Ryzen 5 7600 · 8600G (760M) · 9600X 65 W · Ryzen 7 9700X · 9800X3D 120 W (96 MB L3) · Ryzen 9 9950X 16/32 170 W.

## Coolers
Box Intel/AMD 65 W (47–60 mm) · torre simples 150–220 W (154–159 mm) · torre dupla 220–250 W+ (155–168 mm) · AIO 240 ~250 W · AIO 360 ~300 W. LGA1700/1851 mesma furação; AM4/AM5 mesmas presilhas.

## Memória
DDR4 3200 CL16 / 3600 CL18 (1,2 V); DDR5 5600 CL36–40, 6000 CL30, 6400 CL32 (1,1 V). DIMM DDR4 e DDR5 têm 288 pinos com chanfro em posições diferentes (não encaixam um no outro); SO-DIMM 260 (DDR4) / 262 (DDR5). Dois pentes: slots A2/B2.

## Placas de vídeo
| Modelo | VRAM | TGP | Força | Comprimento |
|---|---|---|---|---|
| RTX 4060 | 8 GB | 115 W | 1× 8p | ~240 mm |
| RTX 5060 | 8 GB GDDR7 | 145 W | 1× 8p | ~245 mm |
| RTX 5070 | 12 GB | 250 W | 12V-2x6 | 242–300 mm |
| RTX 5080 | 16 GB | 360 W | 12V-2x6 | 304–330 mm |
| RTX 5090 | 32 GB | 575 W | 12V-2x6 | 304–360 mm |
| RX 9060 XT | 16 GB | 160 W | 1× 8p | ~250 mm |
| RX 9070 XT | 16 GB | 304 W | 2× 8p | 312–330 mm |
| Arc B580 | 12 GB | 190 W | 1× 8p | ~272 mm |

Saídas típicas: 1× HDMI 2.1 + 3× DisplayPort 2.1.

## Fontes
450–1200 W; 80 Plus (a 50 % de carga, 115 V): White 80 %, Bronze 85 %, Silver 88 %, Gold 90 %, Platinum 92 %, Titanium 94 %. ATX 3.0 traz 12VHPWR; ATX 3.1 troca por 12V-2x6 (até 600 W). Conectores: ATX 24p (20+4), EPS 8p (4+4), PCIe 6+2 (150 W cada), 12V-2x6, SATA, Molex. Recomendação por GPU: RTX 5060 550 W; 5070 650 W; RX 9070 XT 750 W; 5080 850 W; 5090 1000 W.

## Armazenamento
NVMe Gen3 ~3500/3000 MB/s · Gen4 6000–7300 MB/s · Gen5 14500–14700 MB/s · SSD SATA 2,5" 500–560 MB/s · HD 3,5" 5400/7200 RPM ~150–220 MB/s.

## Gabinetes e I/O
Mid tower ~420–480 × 210–235 × 450–500 mm (GPU até 330–400 mm, cooler 160–170 mm); frente 3×120 mm, traseira 1×120 mm. Painel frontal: 2× USB-A 5 Gb/s, USB-C 10 Gb/s, P2. Traseira: USB 2.0 (preto), 3.2 Gen1 (azul), Gen2 (vermelho), RJ45 1G/2.5G/5G, Wi-Fi 6E/7, P2 azul/verde/rosa, HDMI/DP do vídeo integrado (só com CPU que tem vídeo).

## Monitores
21,5"–34"; 1080p a 4K; 60–360 Hz; HDMI, DP, USB-C. LED: branco/azul ligado; âmbar ou piscando = standby/"Sem sinal".

## Ethernet
Cat5e (1G/2.5G a 100 m), Cat6 (1G a 100 m; 10G até ~37–55 m), Cat6A (10G a 100 m). Canal máximo 100 m = 90 m de link permanente + 10 m de patch cords. Autonegociação pela maior velocidade comum (placa 2.5G em switch 100 Mb/s → 100 Mb/s); par rompido derruba para 100 Mb/s.

## Impressoras
- **Jato de tinta (cartucho)**: HP DeskJet Ink Advantage 2874, Canon PIXMA — ~7,5/5,5 ppm, bandeja 60, cartucho ~120/100 pág, USB/Wi-Fi.
- **Tanque de tinta**: Epson EcoTank L3250 (10/5 ppm, 4.500/7.500 pág), HP Smart Tank 581 (12/5 ppm), Canon MegaTank G3110, Brother DCP-T430W — bandeja 100–150, Wi-Fi, ~12 W.
- **Laser mono**: HP Laser 107w (20 ppm, 150 folhas, 320 W imprimindo, toner 105A ~1.000 pág), Brother HL-L2350DW (30 ppm, duplex, 250 folhas, TN-2370 ~2.600 pág), HP LaserJet Pro 4003 (~40 ppm, Ethernet). Aquecimento ~8–15 s.
- **Laser colorida**: HP Color Laser 150nw, Color LaserJet Pro M255dw — 4 toners CMYK, 300–450 W.
- **LED**: Brother HL-L3240CDW (26 ppm, duplex, 250 folhas, Wi-Fi/Ethernet/USB, 400 W imprimindo).
- **Matricial**: Epson LX-350 (9 agulhas, 347 cps, original + 4 cópias, formulário contínuo); FX-890II, LQ-590II.
- **Plotter**: HP DesignJet T230/T250 24", T650 36"; rolos de 610 mm e 914 mm (45–91 m).
- **Térmica**: Epson TM-T20X (cupom 80/58 mm, 200 mm/s, guilhotina), Elgin i9, Bematech MP-4200 TH; etiquetas Zebra ZD220/ZD230, Elgin L42 Pro, Argox OS-214 Plus.
- **Estados/erros**: atolamento (bandeja/interno/traseiro/duplex), sem papel, tampa aberta, toner baixo (imprime) / substitua o toner (bloqueia), fim do cilindro, tinta baixa, cartucho não reconhecido, papel próximo do fim (térmica), offline/pausada, erro de cabeçote, guilhotina travada.

## Impressão em rede
IP estático fora da faixa do DHCP (ou reserva por MAC). Portas: 9100 RAW/JetDirect, 515 LPD, 631 IPP (IPPS), 161/UDP SNMP (status), 3702/5357 WSD, 5353 mDNS, 80/443 página web, 445 SMB. Spooler (Windows) / CUPS (Linux): fila com estados Na fila, Em spool, Imprimindo, Pausado, Erro, Offline. Ping responde mas não imprime → porta/protocolo/driver; não responde → IP, cabo ou rede.

## Fontes
- https://en.wikipedia.org/wiki/GeForce_RTX_50_series
- https://en.wikipedia.org/wiki/RDNA_4
- https://www.guru3d.com/review/review-intel-arc-b580-limited-edition-graphics-card/
- https://wccftech.com/intel-core-ultra-200s-arrow-lake-desktop-cpus-launch-specs-prices-performance/
- https://www.tomshardware.com/pc-components/cpus/intel-claims-arrow-lake-refresh-cpus-deliver-15-percent-higher-gaming-performance-and-multi-threaded-boost-core-ultra-7-270k-and-core-ultra-5-250k-come-with-more-cores-faster-memory-and-a-price-cut
- https://wccftech.com/roundup/amd-ryzen-9000-zen-5-desktop-cpus/
- https://www.techspot.com/guides/2901-amd-ryzen-x870-b850-b840-x670-b650-a620-motherboards/
- https://hwbusters.com/psus/atx-v3-1-pcie-cem-5-1-are-official/
- https://www.adrenaline.com.br/hardware/precos-altos-de-memorias-ram-ddr4-e-ddr5-podem-durar-ate-2028/
- https://compraguia.com.br/melhor-impressora-tanque-tinta/
- https://support.brother.com/g/b/spec.aspx?c=pt&lang=pt&prod=hll2350dw_us_eu_as
- https://files.support.epson.com/pdf/lx350_/lx350_spec.pdf
- https://epson.com.br/Para-empresas/Impressoras/Impressoras-de-Pontos-de-Venda/Impressora-de-Recibos-Epson-TM-T20X-(Ethernet)/p/C31CH26032
- https://learn.microsoft.com/pt-br/troubleshoot/windows-server/printing/standard-port-monitor-for-tcpip
- https://chicagonetworksolutions.com/how-far-can-cat6-run/
