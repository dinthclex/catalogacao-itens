/* js/pc/pc-catalogo.js — [152ª rodada, 04/10/2026] Catálogo de HARDWARE do novo simulador de PC (window.PCCatalogo).
 *
 * Substitui o antigo js/hardware-catalog.js (28/09/2026). Pedido: "Já há objetos para o pc em 'Objetos' [...] na seção 'Hardware / Montagem de
 * PC'. Você pode excluir tudo e refazer do zero." + prompt 1_pc.txt ("JSON de hardware: Placa-mãe ATX/ITX, socket IC-1/OM-5, RAM DDR4/DDR5,
 * CPU, GPU, RAM, PSU, SSD/HD") + "pesquise sobre pcs, peças disponíveis no mercado e impressoras também" (pesquisa de out/2026: modelos e números
 * reais de mercado — ver claude/pesquisa-hardware-impressoras.md no projeto).
 *
 * LÓGICA PURA (sem Three.js, sem DOM): dados congelados + regras de compatibilidade + consumo. Quem monta um PC guarda só as CHAVES (obj.pc.pecas),
 * nunca uma cópia dos dados. Medidas em metros (3D) e milímetros (ficha técnica).
 */
(function (raiz) {
  'use strict';
  const F = (o) => Object.freeze(o);
  const mapa = (lista) => F(lista.reduce((acc, it) => { acc[it.id] = F(it); return acc; }, {}));

  // ───────────────────────── GABINETES (dimensões externas em m: L × A × P) ─────────────────────────
  // [154ª] estilo da frente ('malha' airflow | 'vidro' | 'solida'), cor da chapa e ventoinhas (frente / topo); mais modelos de mercado.
  const GABINETES = mapa([
    /* [357ª] mini PC ("Tiny", 1 litro) das fotos — carcaça em dois "U", fonte externa; o 3D é o de js/pc/mini-pc-357.js */
    { id: 'gab_tiny_orvento', rotulo: 'Orvento OrbiCentre Tiny (mini PC 1 litro, 17,9 × 3,4 × 18,2 cm, fonte externa) — marca fictícia', marca: 'Orvento', tiny: true, formatos: ['TINY'], L: 0.179, A: 0.034, P: 0.182, fansFrente: 0, fanTraseira: false, gpuMaxMm: 0, coolerMaxMm: 25, baias35: 0, baias25: 1, frontal: { usbA: 2, usbC: 0, p2: true }, estilo: 'solida', cor: 0x16171a },
    { id: 'gab_mid_atx', rotulo: 'Mid Tower ATX (vidro lateral, 3 fans frontais)', formatos: ['ATX', 'mATX', 'ITX'], L: 0.215, A: 0.47, P: 0.44, fansFrente: 3, fanTraseira: true, gpuMaxMm: 360, coolerMaxMm: 165, baias35: 2, baias25: 2, frontal: { usbA: 2, usbC: 1, p2: true }, estilo: 'solida', cor: 0x1d1f23 },
    { id: 'gab_mid_airflow', rotulo: 'Mid Tower airflow (frente em malha, 3×140 mm)', formatos: ['E-ATX', 'ATX', 'mATX', 'ITX'], L: 0.23, A: 0.49, P: 0.46, fansFrente: 3, fan140: true, fanTraseira: true, fansTopo: 2, gpuMaxMm: 400, coolerMaxMm: 170, baias35: 2, baias25: 3, frontal: { usbA: 2, usbC: 1, p2: true }, estilo: 'malha', cor: 0x16181b },
    { id: 'gab_mid_branco', rotulo: 'Mid Tower branco (vidro frontal e lateral, 4 fans RGB)', formatos: ['ATX', 'mATX', 'ITX'], L: 0.22, A: 0.475, P: 0.45, fansFrente: 3, fanTraseira: true, fansTopo: 1, gpuMaxMm: 370, coolerMaxMm: 165, baias35: 1, baias25: 2, frontal: { usbA: 2, usbC: 1, p2: true }, estilo: 'vidro', cor: 0xeef0f2 },
    { id: 'gab_aquario', rotulo: 'Aquário dual chamber (vidro panorâmico, fans laterais)', formatos: ['ATX', 'mATX', 'ITX'], L: 0.285, A: 0.455, P: 0.46, fansFrente: 0, fansLado: 3, fanTraseira: true, fansTopo: 3, gpuMaxMm: 410, coolerMaxMm: 170, baias35: 2, baias25: 2, frontal: { usbA: 2, usbC: 1, p2: true }, estilo: 'vidro', cor: 0x1a1c20, panoramico: true },
    { id: 'gab_mini_matx', rotulo: 'Mini Tower Micro-ATX', formatos: ['mATX', 'ITX'], L: 0.2, A: 0.41, P: 0.39, fansFrente: 2, fanTraseira: true, gpuMaxMm: 320, coolerMaxMm: 155, baias35: 1, baias25: 2, frontal: { usbA: 2, usbC: 0, p2: true }, estilo: 'solida', cor: 0x202227 },
    { id: 'gab_sff', rotulo: 'Compacto SFF de escritório (Micro-ATX, cooler baixo)', formatos: ['mATX', 'ITX'], L: 0.175, A: 0.36, P: 0.35, fansFrente: 1, fanTraseira: true, gpuMaxMm: 260, coolerMaxMm: 70, baias35: 1, baias25: 1, frontal: { usbA: 4, usbC: 0, p2: true }, estilo: 'solida', cor: 0x2a2d33 },
    { id: 'gab_itx', rotulo: 'Compacto Mini-ITX (18 L)', formatos: ['ITX'], L: 0.185, A: 0.29, P: 0.376, fansFrente: 0, fanTraseira: true, gpuMaxMm: 330, coolerMaxMm: 155, baias35: 0, baias25: 2, frontal: { usbA: 2, usbC: 1, p2: true }, estilo: 'malha', cor: 0x1b1d21 },
    { id: 'gab_full_eatx', rotulo: 'Full Tower E-ATX (workstation)', formatos: ['E-ATX', 'ATX', 'mATX', 'ITX'], L: 0.24, A: 0.55, P: 0.52, fansFrente: 3, fanTraseira: true, fansTopo: 3, gpuMaxMm: 420, coolerMaxMm: 185, baias35: 4, baias25: 4, frontal: { usbA: 4, usbC: 1, p2: true }, estilo: 'vidro', cor: 0x111316 },
    // [167ª] marcas de escritório (OEM) — pedido: "deve ter mais tipos de gabinetes. Pesquise em sites, busque por marcas [...]. deve ter gabinetes comuns de casa também." Medidas externas de fichas técnicas (L × A × P; ver claude/pesquisa-rodadas-161-171.md);
    // estilo 'oem': frente sólida com faixa perfurada; tampaSolida: lateral de chapa (sem vidro) com grade sobre o processador; slotsExp: tampas na traseira;
    // recuoPlaca: distância da bandeja da placa à tampa direita (torres estreitas de 14–15 cm).
    { id: 'gab_oem_vertice', rotulo: 'Vértice Torre Office (escritório, 15,4 × 32,4 × 29,3 cm)', marca: 'Vértice', formatos: ['mATX', 'ITX'], L: 0.154, A: 0.324, P: 0.293, fansFrente: 0, fanTraseira: true, gpuMaxMm: 240, coolerMaxMm: 75, baias35: 1, baias25: 1, frontal: { usbA: 4, usbC: 1, p2: true }, estilo: 'oem', ventFrente: 'faixa', cor: 0x16171a, tampaSolida: true, recuoPlaca: 0.018, slotsExp: 4 },
    { id: 'gab_oem_nordica', rotulo: 'Nórdica Torre T2 (torre, 14,5 × 34 × 29,8 cm)', marca: 'Nórdica', formatos: ['mATX', 'ITX'], L: 0.145, A: 0.34, P: 0.298, fansFrente: 0, fanTraseira: true, gpuMaxMm: 210, coolerMaxMm: 75, baias35: 1, baias25: 1, frontal: { usbA: 4, usbC: 1, p2: true }, estilo: 'oem', ventFrente: 'baixo', cor: 0x111214, tampaSolida: true, recuoPlaca: 0.016, slotsExp: 4 },
    { id: 'gab_oem_arauto', rotulo: 'Arauto Torre Pro (15,5 × 33,7 × 30,3 cm)', marca: 'Arauto', formatos: ['mATX', 'ITX'], L: 0.155, A: 0.337, P: 0.303, fansFrente: 0, fanTraseira: true, gpuMaxMm: 220, coolerMaxMm: 75, baias35: 1, baias25: 1, frontal: { usbA: 4, usbC: 1, p2: true }, estilo: 'oem', ventFrente: 'lados', cor: 0x1b1c1f, tampaSolida: true, recuoPlaca: 0.018, slotsExp: 4 },
    { id: 'gab_oem_pioneira', rotulo: 'Pioneira Mestra (minitorre de escritório, ≈ 17 × 36 × 36 cm)', marca: 'Pioneira', formatos: ['mATX', 'ITX'], L: 0.17, A: 0.36, P: 0.36, fansFrente: 0, fanTraseira: true, gpuMaxMm: 250, coolerMaxMm: 120, baias35: 1, baias25: 1, frontal: { usbA: 4, usbC: 0, p2: true }, estilo: 'oem', ventFrente: 'faixa', cor: 0x202226, tampaSolida: true, recuoPlaca: 0.022, slotsExp: 4 },
    { id: 'gab_oem_aceno', rotulo: 'Aceno Torre M (torre, ≈ 16,3 × 38 × 36 cm)', marca: 'Aceno', formatos: ['mATX', 'ITX'], L: 0.163, A: 0.38, P: 0.36, fansFrente: 0, fanTraseira: true, gpuMaxMm: 260, coolerMaxMm: 120, baias35: 1, baias25: 1, baias525: 1, frontal: { usbA: 4, usbC: 1, p2: true }, estilo: 'oem', ventFrente: 'lados', cor: 0x141518, tampaSolida: true, recuoPlaca: 0.02, slotsExp: 4 },
    // [167ª] gabinetes comuns de casa. O primeiro reproduz as fotos enviadas (pasta "pc"): minitorre mATX preta, frente escovada com 2 tampas de baia
    // 5,25", linha de botões (POWER, 2 LEDs, USB 2.0 ×2, fone e microfone, USB 3.0) e faixa vermelha com "POWER"; fonte ATX EM CIMA; lateral de chapa
    // com grade sobre o cooler; traseira com grade colmeia (sem ventoinha) e 4 tampas de slot.
    { id: 'gab_casa_escovado', rotulo: 'Minitorre de casa mATX (frente escovada, faixa vermelha, fonte em cima)', formatos: ['mATX', 'ITX'], L: 0.175, A: 0.4, P: 0.34, fansFrente: 0, fanTraseira: false, grelhaTraseira: true, gpuMaxMm: 260, coolerMaxMm: 140, baias35: 1, baias25: 1, baias525: 2, frontal: { usbA: 3, usbC: 0, p2: true, linha: true }, estilo: 'escovado', faixa: 0xc8102e, cor: 0x141517, psuTopo: true, tampaSolida: true, slotsExp: 4 },
    { id: 'gab_casa_prata_dvd', rotulo: 'Gabinete de casa clássico (prata, gaveta de DVD, fonte em cima)', formatos: ['ATX', 'mATX', 'ITX'], L: 0.18, A: 0.42, P: 0.42, fansFrente: 0, fanTraseira: true, gpuMaxMm: 280, coolerMaxMm: 150, baias35: 2, baias25: 1, baias525: 2, dvd: true, frontal: { usbA: 2, usbC: 0, p2: true, linha: true }, estilo: 'escovado', cor: 0xa9adb3, psuTopo: true, tampaSolida: true, slotsExp: 7 },
    // [263ª] "implemente este novo pc" (fotos): minitorre de casa PRETA, frente brilhante (2 tampas de 5,25" — a de cima é o gravador de DVD —, leitor
    // de cartões XD/SD/CF/MS na baia de 3,5" com USB + fone + microfone ao lado, faixa central brilhante com o logotipo aceso, POWER com LED azul à
    // direita, frestas verticais nas laterais da moldura); FONTE EM CIMA, atrás (350 W, ventoinha para baixo); lateral de chapa com grade
    // perfurada retangular sobre as placas de expansão; traseira com grade de furos redondos no lugar da ventoinha de 120 mm e 4 tampas de slot;
    // por dentro: gaiola de baias na frente (2 × 5,25" + 3 × 3,5", com rasgos e furos), SSD em adaptador na 1ª baia de 3,5", HD logo abaixo,
    // tomada de ar perfurada embaixo na frente; fundo com 4 pés de borracha e 2 grupos de 3 × 3 furos de ventilação.
    { id: 'gab_casa_preto_leitor', rotulo: 'Minitorre de casa preta (frente brilhante, leitor de cartões, fonte em cima)', marca: 'Sino+', formatos: ['mATX', 'ITX'], L: 0.18, A: 0.36, P: 0.4, fansFrente: 0, fanTraseira: false, grelhaTraseira: 'redonda', gpuMaxMm: 250, coolerMaxMm: 140, baias35: 2, baias25: 1, baias525: 2, dvd: true, leitorCartao: true, gaiola: true, frontal: { usbA: 1, usbC: 0, p2: true, frontalY: 0.36 - 0.119, xUsb: [0.026], xP2: 0.058 }, powerPos: [0.062, 0.52], estilo: 'brilho', cor: 0x0d0e10, corChassi: 0xa9aeb4, psuTopo: true, tampaSolida: true, grelhaLateral: 'ret', recuoPlaca: 0.02, slotsExp: 4, furosFundo: true },
    // [296ª] "Há fotos do gabinete aberto e sem o painel da frente [...] Analise as fotos para colocar mais detalhes ao chassi do gabinete": minitorre
    // de laboratório — frente de plástico preto brilhante (2 tampas de 5,25", faixa prata com POWER e RESET, 2 USB, etiqueta, furos de ventilação
    // embaixo), chassi de aço galvanizado (parede da frente com a grade de arcos da ventoinha, gaiola de baias com abas e furos, trilhos com rasgos
    // "buraco de fechadura"), fonte em cima, espelho do I/O de placa mATX, 4 tampas de slot com o vazado "+ − +", tampas laterais de chapa.
    { id: 'gab_lab_galvanizado', rotulo: 'Minitorre de laboratório (frente preta brilhante, faixa prata POWER/RESET, chassi galvanizado)', formatos: ['mATX', 'ITX'], L: 0.18, A: 0.37, P: 0.39, fansFrente: 0, fanTraseira: false, grelhaTraseira: 'redonda', gpuMaxMm: 240, coolerMaxMm: 140, baias35: 2, baias25: 0, baias525: 2, gaiola: true, frontal: { usbA: 2, usbC: 0, p2: false, frontalY: 0.37 - 0.112, xUsb: [0.038, 0.054] }, powerPos: [-0.064, 0.66], estilo: 'galvanizado', cor: 0x07080a, corChassi: 0xaab0b6, psuTopo: true, tampaSolida: true, recuoPlaca: 0.02, slotsExp: 4 },
    // [350ª] "Novo modelo de PC do laboratório a partir das fotos (pasta pc)": torre ATX preta de chapa (laterais lisas), FONTE EM CIMA com a
    // chave AUTO SWITCH e a C14, grade redonda de 120 mm logo abaixo (sem ventoinha), 7 tampas de slot ventiladas, frente preta com 2 baias de
    // 5,25"; etiqueta de patrimônio vermelha e branca na lateral, perto da traseira (marca fictícia "Torquato Informática").
    { id: 'gab_lab_atx_preto', rotulo: 'Torre ATX preta de laboratório (fonte em cima, etiqueta de patrimônio na lateral)', marca: 'Torquato', formatos: ['ATX', 'mATX'], L: 0.185, A: 0.415, P: 0.43, fansFrente: 0, fanTraseira: false, grelhaTraseira: 'redonda', gpuMaxMm: 280, coolerMaxMm: 150, baias35: 2, baias25: 0, baias525: 2, gaiola: true, frontal: { usbA: 2, usbC: 0, p2: true, frontalY: 0.415 - 0.13, xUsb: [0.03, 0.046], xP2: 0.064 }, estilo: 'solida', cor: 0x0b0c0e, corChassi: 0x9ea3a9, psuTopo: true, tampaSolida: true, recuoPlaca: 0.02, slotsExp: 7, etiquetaLateral350: { marca: 'TORQUATO', cor: '#c62828' } },
    { id: 'gab_casa_gamer_led', rotulo: 'Gabinete gamer de entrada (frente com fita de LED, vidro lateral)', formatos: ['ATX', 'mATX', 'ITX'], L: 0.2, A: 0.44, P: 0.41, fansFrente: 3, fanTraseira: true, gpuMaxMm: 330, coolerMaxMm: 160, baias35: 1, baias25: 2, frontal: { usbA: 3, usbC: 0, p2: true }, estilo: 'solida', faixaLed: true, cor: 0x101113 },
    { id: 'gab_torre_servidor', rotulo: 'Torre servidor (8 baias hot-swap, frente em malha)', formatos: ['E-ATX', 'ATX'], L: 0.24, A: 0.56, P: 0.6, fansFrente: 3, fanTraseira: true, gpuMaxMm: 330, coolerMaxMm: 160, baias35: 8, baias25: 2, frontal: { usbA: 2, usbC: 0, p2: false }, estilo: 'malha', cor: 0x2e3238 },
  ]);

  // ───────────────────────── PLACAS-MÃE (formato em mm: ATX 305×244, mATX 244×244, ITX 170×170, E-ATX 305×330) ─────────────────────────
  const FORMATO_MM = F({ 'E-ATX': [305, 330], ATX: [305, 244], mATX: [244, 244], ITX: [170, 170], TINY: [170, 158] });   /* [378ª] TINY: a placa do mini PC de 1 litro (js/pc/mini-pc-357.js) */
  const PLACAS_MAE = mapa([
    { id: 'mb_ih1m_ddr4', rotulo: 'IH1M (IC-1, DDR4, Micro-ATX)', socket: 'IC-1', chipset: 'IH1', formato: 'mATX', ram: 'DDR4', slotsRam: 2, m2: 1, sata: 4, pcieGpu: '4.0', video: ['hdmi', 'vga'], lan: '1G', wifi: false, usbTras: 4 , pciex1: 1, ioIntegrado: false},
    { id: 'mb_ib3m_ddr5', rotulo: 'IB3M WiFi (IC-1, DDR5, Micro-ATX)', socket: 'IC-1', chipset: 'IB3', formato: 'mATX', ram: 'DDR5', slotsRam: 4, m2: 2, sata: 4, pcieGpu: '4.0', video: ['hdmi', 'dp'], lan: '2.5G', wifi: 'Wi-Fi 6E', usbTras: 6 , pciex1: 1, ioIntegrado: false},
    { id: 'mb_iz3_ddr5', rotulo: 'IZ3 (IC-1, DDR5, ATX)', socket: 'IC-1', chipset: 'IZ3', formato: 'ATX', ram: 'DDR5', slotsRam: 4, m2: 4, sata: 6, pcieGpu: '5.0', video: ['hdmi', 'dp'], lan: '2.5G', wifi: 'Wi-Fi 7', usbTras: 8 , pciex1: 2, ioIntegrado: true},
    { id: 'mb_ib4m', rotulo: 'IB4M WiFi (IC-2, DDR5, Micro-ATX)', socket: 'IC-2', chipset: 'IB4', formato: 'mATX', ram: 'DDR5', slotsRam: 4, m2: 2, sata: 4, pcieGpu: '5.0', video: ['hdmi', 'dp'], lan: '2.5G', wifi: 'Wi-Fi 6E', usbTras: 6 , pciex1: 1, ioIntegrado: false},
    { id: 'mb_iz4', rotulo: 'IZ4 (IC-2, DDR5, ATX)', socket: 'IC-2', chipset: 'IZ4', formato: 'ATX', ram: 'DDR5', slotsRam: 4, m2: 4, sata: 4, pcieGpu: '5.0', video: ['hdmi', 'dp'], lan: '5G', wifi: 'Wi-Fi 7', usbTras: 8 , pciex1: 2, ioIntegrado: true},
    { id: 'mb_oa2m', rotulo: 'OA2M (OM-4, DDR4, Micro-ATX)', socket: 'OM-4', chipset: 'OA2', formato: 'mATX', ram: 'DDR4', slotsRam: 2, m2: 1, sata: 4, pcieGpu: '3.0', video: ['hdmi', 'dp'], lan: '1G', wifi: false, usbTras: 6 , pciex1: 1, ioIntegrado: false},
    { id: 'mb_ob2', rotulo: 'OB2 (OM-4, DDR4, ATX)', socket: 'OM-4', chipset: 'OB2', formato: 'ATX', ram: 'DDR4', slotsRam: 4, m2: 2, sata: 6, pcieGpu: '4.0', video: ['hdmi', 'dp'], lan: '2.5G', wifi: false, usbTras: 6 , pciex1: 2, ioIntegrado: false},
    { id: 'mb_oa3m', rotulo: 'OA3M (OM-5, DDR5, Micro-ATX)', socket: 'OM-5', chipset: 'OA3', formato: 'mATX', ram: 'DDR5', slotsRam: 2, m2: 1, sata: 4, pcieGpu: '4.0', video: ['hdmi', 'dp'], lan: '1G', wifi: false, usbTras: 6, tdpMaxCpu: 120 , pciex1: 1, ioIntegrado: false},
    { id: 'mb_ob3m', rotulo: 'OB3M WiFi (OM-5, DDR5, Micro-ATX)', socket: 'OM-5', chipset: 'OB3', formato: 'mATX', ram: 'DDR5', slotsRam: 4, m2: 2, sata: 4, pcieGpu: '4.0', video: ['hdmi', 'dp'], lan: '2.5G', wifi: 'Wi-Fi 6E', usbTras: 6 , pciex1: 1, ioIntegrado: false},
    { id: 'mb_ob3i', rotulo: 'OB3I (OM-5, DDR5, Mini-ITX)', socket: 'OM-5', chipset: 'OB3', formato: 'ITX', ram: 'DDR5', slotsRam: 2, m2: 2, sata: 2, pcieGpu: '4.0', video: ['hdmi', 'dp'], lan: '2.5G', wifi: 'Wi-Fi 6E', usbTras: 6 , pciex1: 0, ioIntegrado: true},
    /* [378ª] "Testes abrir, trocar peças": o mini PC tinha uma placa Mini-ITX de 17 × 17 cm com pentes de 13 cm, que não caberiam nele. Agora tem a placa
       dele: memória e SSD de notebook, sem slot PCIe, alimentada pela entrada DC da traseira. */
    { id: 'mb_tiny_ob3', rotulo: 'Placa Orvento Tiny (OM-5, 2 slots SO-DIMM DDR5, 2 slots M.2, mini PC)', marca: 'ORVENTO', mini: true, socket: 'OM-5', chipset: 'OB3', formato: 'TINY', ram: 'DDR5', slotsRam: 2, m2: 2, sata: 1, pcieGpu: '—', video: ['dp', 'vga'], lan: '1G', wifi: 'Wi-Fi 6E', usbTras: 4, pciex1: 0, ioIntegrado: true, w: 10 },
    { id: 'mb_ox3e', rotulo: 'OX3E (OM-5, DDR5, ATX, USB4)', socket: 'OM-5', chipset: 'OX3E', formato: 'ATX', ram: 'DDR5', slotsRam: 4, m2: 4, sata: 4, pcieGpu: '5.0', video: ['hdmi', 'usbc'], lan: '5G', wifi: 'Wi-Fi 7', usbTras: 10 , pciex1: 2, ioIntegrado: true},
    { id: 'mb_wrx_eatx', rotulo: 'Workstation E-ATX (OM-5, DDR5, 2× LAN)', socket: 'OM-5', chipset: 'OX3E', formato: 'E-ATX', ram: 'DDR5', slotsRam: 4, m2: 5, sata: 8, pcieGpu: '5.0', video: ['hdmi', 'dp'], lan: '10G', wifi: 'Wi-Fi 7', usbTras: 10 , pciex1: 3, ioIntegrado: true},
    // [192ª] marcas fictícias: mesmos campos de compatibilidade + nome no dissipador do chipset
    { id: 'mb_prisma_ib3m', rotulo: 'Prisma IB3M-A AX D4 (IC-1, DDR4, Micro-ATX 24,4 × 24,4 cm, Wi-Fi 6)', marca: 'PRISMA', linha: 'IB3M-A', marcaCor: '#93c5fd', socket: 'IC-1', chipset: 'IB3', formato: 'mATX', ram: 'DDR4', slotsRam: 4, m2: 2, sata: 4, pcieGpu: '4.0', video: ['hdmi', 'dp'], lan: '2.5G', wifi: 'Wi-Fi 6', usbTras: 6, pciex1: 1, ioIntegrado: false },
    { id: 'mb_orbita_ob3', rotulo: 'Órbita OB3 Astro AX (OM-5, DDR5, ATX, Wi-Fi 6E)', marca: 'ÓRBITA', linha: 'OB3 ASTRO AX', marcaCor: '#f97316', socket: 'OM-5', chipset: 'OB3', formato: 'ATX', ram: 'DDR5', slotsRam: 4, m2: 3, sata: 4, pcieGpu: '4.0', video: ['hdmi', 'dp'], lan: '2.5G', wifi: 'Wi-Fi 6E', usbTras: 10, pciex1: 2, ioIntegrado: true, m2Dissipador: true },
    { id: 'mb_malta_ob2', rotulo: 'Malta OB2 Bastião (OM-4, DDR4, ATX)', marca: 'MALTA', linha: 'OB2 BASTIÃO', marcaCor: '#facc15', socket: 'OM-4', chipset: 'OB2', formato: 'ATX', ram: 'DDR4', slotsRam: 4, m2: 2, sata: 6, pcieGpu: '4.0', video: ['hdmi', 'dp'], lan: '2.5G', wifi: false, usbTras: 8, pciex1: 2, ioIntegrado: true, m2Dissipador: true },
    { id: 'mb_rochedo_ib3m', rotulo: 'Rochedo IB3M Forte (IC-1, DDR5, Micro-ATX)', marca: 'ROCHEDO', linha: 'IB3M FORTE', marcaCor: '#e5e7eb', socket: 'IC-1', chipset: 'IB3', formato: 'mATX', ram: 'DDR5', slotsRam: 4, m2: 2, sata: 4, pcieGpu: '4.0', video: ['hdmi', 'dp'], lan: '2.5G', wifi: false, usbTras: 6, pciex1: 1, ioIntegrado: false, m2Dissipador: true },
    // [263ª] a placa das fotos (marca fictícia): Micro-ATX de 1ª geração — socket IC-0 (mesma furação de cooler do IC-1), DDR3 em 4 slots (2 azuis,
    // 2 pretos), PCIe x16 + PCIe x1 + 2 PCI brancos, 4 SATA vermelhos no canto, dissipador de alumínio no chipset, bateria CR2032 e bipe.
    { id: 'mb_pontual_ph55', rotulo: 'Pontual P-H55B (IC-0, DDR3, Micro-ATX, 1ª geração)', marca: 'PONTUAL', linha: 'P-H55B', marcaCor: '#e5e7eb', socket: 'IC-0', chipset: 'H55', formato: 'mATX', ram: 'DDR3', slotsRam: 4, m2: 0, sata: 4, pcieGpu: '2.0', video: ['vga'], lan: '1G', wifi: false, usbTras: 6, pciex1: 1, pci: 2, ioIntegrado: false, ps2: true, corSlotsRam: [0x1d4ed8, 0x111111], sataVermelhos: true },
  ]);

  /* [281ª] "A conexão paralela deve aparecer em um pc mais antigo" — placas antigas (marca fictícia Vetusta): porta PARALELA (LPT, DB-25 fêmea,
     vinho no padrão PC99), serial DB-9, PS/2; vídeo onboard VGA (e DVI na G41); memórias SDRAM/DDR/DDR2. */
  const PLACAS_ANTIGAS = mapa([
    { id: 'mb_vetusta_845_sdram', rotulo: 'Vetusta V845 (S-478, SDRAM PC133, ATX, AGP — 2002)', marca: 'VETUSTA', linha: 'V845', marcaCor: '#e5e7eb', socket: 'S-478', chipset: '845', formato: 'ATX', ram: 'SDRAM', slotsRam: 3, m2: 0, sata: 0, pcieGpu: 'AGP 4x', video: ['vga'], lan: '100M', wifi: false, usbTras: 2, pciex1: 0, ioIntegrado: false, ps2: true, paralela: true, antiga: true },
    { id: 'mb_vetusta_845_ddr', rotulo: 'Vetusta V845PE (S-478, DDR 400, Micro-ATX — 2003)', marca: 'VETUSTA', linha: 'V845PE', marcaCor: '#e5e7eb', socket: 'S-478', chipset: '845PE', formato: 'mATX', ram: 'DDR', slotsRam: 2, m2: 0, sata: 2, pcieGpu: 'AGP 8x', video: ['vga'], lan: '100M', wifi: false, usbTras: 4, pciex1: 0, ioIntegrado: false, ps2: true, paralela: true, antiga: true },
    { id: 'mb_vetusta_g41_ddr2', rotulo: 'Vetusta G41M (S-775, DDR2 800, Micro-ATX, VGA + DVI — 2009)', marca: 'VETUSTA', linha: 'G41M', marcaCor: '#e5e7eb', socket: 'S-775', chipset: 'G41', formato: 'mATX', ram: 'DDR2', slotsRam: 2, m2: 0, sata: 4, pcieGpu: '1.1', video: ['vga', 'dvi'], lan: '1G', wifi: false, usbTras: 4, pciex1: 1, ioIntegrado: false, ps2: true, paralela: true, antiga: true },
    { id: 'mb_vetusta_g41_ddr3', rotulo: 'Vetusta G41M-D3 (S-775, DDR3 1333, Micro-ATX, VGA + DVI — 2010)', marca: 'VETUSTA', linha: 'G41M-D3', marcaCor: '#e5e7eb', socket: 'S-775', chipset: 'G41', formato: 'mATX', ram: 'DDR3', slotsRam: 2, m2: 0, sata: 4, pcieGpu: '1.1', video: ['vga', 'dvi'], lan: '1G', wifi: false, usbTras: 4, pciex1: 1, ioIntegrado: false, ps2: true, paralela: false, antiga: true },
  ]);

  // ───────────────────────── CPUs (núcleos/threads, GHz base/boost, TDP, vídeo integrado) ─────────────────────────
  const CPUS = mapa([
    /* [281ª] CPUs antigas (as placas antigas tinham o vídeo no chipset da placa — aqui o "igpu" representa esse vídeo onboard) */
    { id: 'cpu_pentagono4_24', rotulo: 'Ícone Pentágono 4 2,4 GHz (1C/1T, S-478, 2002)', socket: 'S-478', nucleos: 1, threads: 1, base: 2.4, boost: 2.4, tdp: 57, igpu: 'Vídeo do chipset (northbridge)', marca: 'Ícone' },
    { id: 'cpu_duplo_e7500', rotulo: 'Ícone Núcleo Duplo E7500 2,93 GHz (2C/2T, S-775, 2009)', socket: 'S-775', nucleos: 2, threads: 2, base: 2.93, boost: 2.93, tdp: 65, igpu: 'Vídeo do chipset G41', marca: 'Ícone' },
    { id: 'cpu_v3_410', rotulo: 'Ícone V3-410 (4C/8T, 4,7 GHz)', socket: 'IC-1', nucleos: 4, threads: 8, base: 3.5, boost: 4.7, tdp: 60, igpu: 'Gráfico Ícone G1', marca: 'Ícone' },
    { id: 'cpu_v5_650', rotulo: 'Ícone V5-650 (2C/4T, 3,2 GHz, vídeo integrado — 1ª geração)', socket: 'IC-0', nucleos: 2, threads: 4, base: 3.2, boost: 3.46, tdp: 73, igpu: 'Gráfico Ícone HD (1ª geração)', marca: 'Ícone' },   // [263ª]
    { id: 'cpu_v5_240f', rotulo: 'Ícone V5-240F (6C/12T, sem vídeo)', socket: 'IC-1', nucleos: 6, threads: 12, base: 2.5, boost: 4.4, tdp: 65, igpu: null, marca: 'Ícone' },
    { id: 'cpu_v5_440', rotulo: 'Ícone V5-440 (10C/16T, 4,7 GHz)', socket: 'IC-1', nucleos: 10, threads: 16, base: 2.5, boost: 4.7, tdp: 65, igpu: 'Gráfico Ícone G1', marca: 'Ícone' },
    { id: 'cpu_v7_470k', rotulo: 'Ícone V7-470K (20C/28T, 5,6 GHz)', socket: 'IC-1', nucleos: 20, threads: 28, base: 3.4, boost: 5.6, tdp: 125, pico: 253, igpu: 'Gráfico Ícone G2', marca: 'Ícone' },
    { id: 'cpu_v9_490k', rotulo: 'Ícone V9-490K (24C/32T, 6,0 GHz)', socket: 'IC-1', nucleos: 24, threads: 32, base: 3.2, boost: 6.0, tdp: 125, pico: 253, igpu: 'Gráfico Ícone G2', marca: 'Ícone' },
    { id: 'cpu_vx5_520', rotulo: 'Ícone VX5-520 (10C, 4,9 GHz)', socket: 'IC-2', nucleos: 10, threads: 10, base: 3.3, boost: 4.9, tdp: 65, igpu: 'Gráfico Ícone G3 (4 núcleos)', marca: 'Ícone' },
    { id: 'cpu_vx7_560k', rotulo: 'Ícone VX7-560K (20C, 5,5 GHz)', socket: 'IC-2', nucleos: 20, threads: 20, base: 3.9, boost: 5.5, tdp: 125, pico: 250, igpu: 'Gráfico Ícone G3 (4 núcleos)', marca: 'Ícone' },
    { id: 'cpu_vx9_580k', rotulo: 'Ícone VX9-580K (24C, 5,7 GHz)', socket: 'IC-2', nucleos: 24, threads: 24, base: 3.7, boost: 5.7, tdp: 125, pico: 250, igpu: 'Gráfico Ícone G3 (4 núcleos)', marca: 'Ícone' },
    { id: 'cpu_z5_550', rotulo: 'Ômega Z5-550 (6C/12T, sem vídeo)', socket: 'OM-4', nucleos: 6, threads: 12, base: 3.6, boost: 4.2, tdp: 65, igpu: null, marca: 'Ômega' },
    { id: 'cpu_z5_560g', rotulo: 'Ômega Z5-560G (6C/12T, gráfico de 7 CUs)', socket: 'OM-4', nucleos: 6, threads: 12, base: 3.9, boost: 4.4, tdp: 65, igpu: 'Gráfico (7 CUs)', marca: 'Ômega' },
    { id: 'cpu_z7_570c', rotulo: 'Ômega Z7-570C (8C/16T, sem vídeo)', socket: 'OM-4', nucleos: 8, threads: 16, base: 3.0, boost: 4.1, tdp: 105, igpu: null, marca: 'Ômega' },
    { id: 'cpu_z5_860g', rotulo: 'Ômega Z5-860G (6C/12T, gráfico de 8 CUs)', socket: 'OM-5', nucleos: 6, threads: 12, base: 4.3, boost: 5.0, tdp: 65, igpu: 'Gráfico (8 CUs)', marca: 'Ômega' },
    { id: 'cpu_z5_860t', rotulo: 'Ômega Z5-860T (6C/12T, 35 W, gráfico de 8 CUs, mini PC)', socket: 'OM-5', nucleos: 6, threads: 12, base: 3.1, boost: 4.7, tdp: 35, igpu: 'Gráfico (8 CUs)', marca: 'Ômega' },   /* [378ª] versão de baixo consumo: cabe na fonte externa de 65 W */
    { id: 'cpu_z5_960x', rotulo: 'Ômega Z5-960X (6C/12T, 5,4 GHz)', socket: 'OM-5', nucleos: 6, threads: 12, base: 3.9, boost: 5.4, tdp: 65, igpu: 'Gráfico (2 CUs)', marca: 'Ômega' },
    { id: 'cpu_z7_980c', rotulo: 'Ômega Z7-980C (8C/16T, 96 MB L3)', socket: 'OM-5', nucleos: 8, threads: 16, base: 4.7, boost: 5.2, tdp: 120, igpu: 'Gráfico (2 CUs)', marca: 'Ômega' },
    { id: 'cpu_z9_995x', rotulo: 'Ômega Z9-995X (16C/32T, 5,7 GHz)', socket: 'OM-5', nucleos: 16, threads: 32, base: 4.3, boost: 5.7, tdp: 170, igpu: 'Gráfico (2 CUs)', marca: 'Ômega' },
  ]);

  // ───────────────────────── COOLERS (TDP suportado, altura mm; IC-1/1851 = mesma furação; OM-4/OM-5 = mesmas presilhas) ─────────────────────────
  const TODOS_SOCKETS = ['IC-0', 'IC-1', 'IC-2', 'OM-4', 'OM-5', 'S-775'];   /* [263ª] + IC-0 — [281ª] + S-775 (torres de 120 mm têm kit para o 775) */
  const COOLERS = mapa([
    { id: 'cl_box_ic', rotulo: 'Cooler box padrão Ícone (73 W)', tipo: 'box', tdpMax: 73, alturaMm: 47, sockets: ['IC-0', 'IC-1', 'IC-2'],   /* [263ª] + IC-0 (mesma furação) */ fans: 1 },
    { id: 'cl_box_om', rotulo: 'Cooler box padrão Ômega (65 W)', tipo: 'box', tdpMax: 65, alturaMm: 54, sockets: ['OM-4', 'OM-5'], fans: 1 },
    { id: 'cl_blower_tiny', rotulo: 'Cooler de mini PC: dissipador de cobre + tubo de calor + ventoinha radial (65 W, 22 mm)', tipo: 'box', tdpMax: 65, alturaMm: 22, sockets: ['OM-4', 'OM-5'], fans: 1, mini: true },   /* [357ª] mini PC Tiny: "cooler baixo" que cabe em 25 mm */
    { id: 'cl_box_legado', rotulo: 'Cooler box antigo de alumínio (S-478 / S-775, 89 W)', tipo: 'box', tdpMax: 89, alturaMm: 62, sockets: ['S-478', 'S-775'], fans: 1 },
    { id: 'cl_torre_120', rotulo: 'Air cooler torre 120 mm (≈180 W)', tipo: 'torre', tdpMax: 180, alturaMm: 155, sockets: TODOS_SOCKETS, fans: 1 },
    { id: 'cl_torre_dupla', rotulo: 'Air cooler torre dupla (≈250 W)', tipo: 'torre2', tdpMax: 250, alturaMm: 158, sockets: TODOS_SOCKETS, fans: 2 },
    { id: 'cl_aio_240', rotulo: 'Water cooler AIO 240 mm (≈250 W)', tipo: 'aio', tdpMax: 250, alturaMm: 52, sockets: TODOS_SOCKETS, fans: 2, radiadorMm: 240 },
    { id: 'cl_aio_360', rotulo: 'Water cooler AIO 360 mm (≈300 W)', tipo: 'aio', tdpMax: 300, alturaMm: 52, sockets: TODOS_SOCKETS, fans: 3, radiadorMm: 360 },
  ]);

  // ───────────────────────── MEMÓRIA (DIMM: DDR4 e DDR5 têm o chanfro em posições diferentes — não encaixam um no outro) ─────────────────────────
  const RAM = mapa([
    { id: 'ddr4_8_3200', rotulo: 'DDR4 8 GB 3200 MT/s CL16', tipo: 'DDR4', gb: 8, mts: 3200, cl: 16, w: 3 },
    { id: 'ddr3_4_1333', rotulo: 'DDR3 4 GB 1333 MT/s CL9', tipo: 'DDR3', gb: 4, mts: 1333, cl: 9, w: 3 },   // [263ª]
    /* [281ª] "Memórias antes da tecnologia DDR (também DDR, DDR2, DDR3 devem estar presentes)": SDRAM (168 pinos, 3,3 V, PC100/PC133), DDR
       (184 pinos, 2,5 V, PC3200), DDR2 (240 pinos, 1,8 V, PC2-6400), DDR3 (240 pinos, 1,5 V, PC3-12800) — cada geração com o entalhe próprio */
    /* [297ª] "e antes desta tecnologia": SIMM de 30 pinos (8 bits, 5 V, ~1989) e de 72 pinos (32 bits, FPM/EDO, 5 V, ~1994) — só ficam
       como peça avulsa (nenhuma placa-mãe do catálogo tem soquete SIMM); lados = 1 (face única) ou 2 (dupla face) */
    { id: 'simm30_1mb', rotulo: 'SIMM 30 pinos 1 MB FPM 70 ns (8 bits, 5 V, face única)', tipo: 'SIMM30', gb: 1 / 1024, mts: 0, cl: 0, w: 2, chips: 3, lados: 1 },
    { id: 'simm72_8mb', rotulo: 'SIMM 72 pinos 8 MB EDO 60 ns (32 bits, 5 V, face única)', tipo: 'SIMM72', gb: 8 / 1024, mts: 0, cl: 0, w: 3, chips: 8, lados: 1 },
    { id: 'simm72_32mb', rotulo: 'SIMM 72 pinos 32 MB EDO 60 ns (32 bits, 5 V, dupla face)', tipo: 'SIMM72', gb: 32 / 1024, mts: 0, cl: 0, w: 4, chips: 8, lados: 2 },
    { id: 'sdram_128_100', rotulo: 'SDRAM 128 MB PC100 (168 pinos, 3,3 V)', tipo: 'SDRAM', gb: 0.125, mts: 100, cl: 2, w: 2, chips: 8 },
    { id: 'sdram_256_133', rotulo: 'SDRAM 256 MB PC133 (168 pinos, 3,3 V)', tipo: 'SDRAM', gb: 0.25, mts: 133, cl: 3, w: 2, chips: 8 },
    { id: 'ddr_512_400', rotulo: 'DDR 512 MB PC3200 400 MT/s (184 pinos, 2,5 V)', tipo: 'DDR', gb: 0.5, mts: 400, cl: 3, w: 3, chips: 8 },
    { id: 'ddr_1_400', rotulo: 'DDR 1 GB PC3200 400 MT/s (184 pinos, 2,5 V)', tipo: 'DDR', gb: 1, mts: 400, cl: 3, w: 3, chips: 8 },
    { id: 'ddr2_1_667', rotulo: 'DDR2 1 GB PC2-5300 667 MT/s (240 pinos, 1,8 V)', tipo: 'DDR2', gb: 1, mts: 667, cl: 5, w: 3, chips: 8 },
    { id: 'ddr2_2_800', rotulo: 'DDR2 2 GB PC2-6400 800 MT/s (240 pinos, 1,8 V)', tipo: 'DDR2', gb: 2, mts: 800, cl: 6, w: 3, chips: 8 },
    { id: 'ddr3_8_1600', rotulo: 'DDR3 8 GB PC3-12800 1600 MT/s (240 pinos, 1,5 V)', tipo: 'DDR3', gb: 8, mts: 1600, cl: 11, w: 3, chips: 8 },
    { id: 'ddr3_4_1600_1f', rotulo: 'DDR3 4 GB PC3-12800 1600 MT/s (240 pinos, 1,5 V, face única)', tipo: 'DDR3', gb: 4, mts: 1600, cl: 11, w: 3, chips: 8, lados: 1 },   /* [297ª] */
    { id: 'ddr4_32_3200_2f', rotulo: 'DDR4 32 GB 3200 MT/s (288 pinos, 1,2 V, dupla face, 16 chips)', tipo: 'DDR4', gb: 32, mts: 3200, cl: 22, w: 4, chips: 8, lados: 2 },   /* [297ª] */
    { id: 'ddr4_16_3200', rotulo: 'DDR4 16 GB 3200 MT/s CL16', tipo: 'DDR4', gb: 16, mts: 3200, cl: 16, w: 3 },
    { id: 'ddr4_16_3600', rotulo: 'DDR4 16 GB 3600 MT/s CL18 (RGB)', tipo: 'DDR4', gb: 16, mts: 3600, cl: 18, w: 4, rgb: true },
    { id: 'ddr5_8_4800', rotulo: 'DDR5 8 GB 4800 MT/s CL40', tipo: 'DDR5', gb: 8, mts: 4800, cl: 40, w: 4 },
    { id: 'ddr5_16_5600', rotulo: 'DDR5 16 GB 5600 MT/s CL36', tipo: 'DDR5', gb: 16, mts: 5600, cl: 36, w: 5 },
    /* [378ª] SO-DIMM: o pente curto (69,6 × 30 mm) dos notebooks e mini PCs; não entra no slot dos pentes de 13 cm, nem o contrário */
    { id: 'ddr5s_8_5600', rotulo: 'DDR5 SO-DIMM 8 GB 5600 MT/s CL46 (pente curto, notebook e mini PC)', tipo: 'DDR5', gb: 8, mts: 5600, cl: 46, w: 2, forma: 'sodimm', lados: 1 },
    { id: 'ddr5s_16_5600', rotulo: 'DDR5 SO-DIMM 16 GB 5600 MT/s CL46 (pente curto, notebook e mini PC)', tipo: 'DDR5', gb: 16, mts: 5600, cl: 46, w: 3, forma: 'sodimm', lados: 1 },
    { id: 'ddr5s_32_5600', rotulo: 'DDR5 SO-DIMM 32 GB 5600 MT/s CL46 (pente curto, notebook e mini PC)', tipo: 'DDR5', gb: 32, mts: 5600, cl: 46, w: 4, forma: 'sodimm', lados: 2 },
    { id: 'ddr5_16_6000', rotulo: 'DDR5 16 GB 6000 MT/s CL30 (RGB)', tipo: 'DDR5', gb: 16, mts: 6000, cl: 30, w: 5, rgb: true },
    { id: 'ddr5_32_6400', rotulo: 'DDR5 32 GB 6400 MT/s CL32', tipo: 'DDR5', gb: 32, mts: 6400, cl: 32, w: 6 },
    // [192ª] marcas reais (medidas dos fabricantes; ver claude/pesquisa-objetos-detalhados.md, seção 7): estilo = desenho do dissipador
    { id: 'ram_cors_baixa_16_3200', rotulo: 'Corsário Sentinela Baixa DDR4 16 GB 3200 MT/s CL16 (34 mm)', marca: 'Corsário', tipo: 'DDR4', gb: 16, mts: 3200, cl: 16, w: 3, estilo: 'baixa', alturaMm: 34 },
    { id: 'ram_cors_sent_ddr5_16_5600', rotulo: 'Corsário Sentinela DDR5 16 GB 5600 MT/s CL36 (35 mm)', marca: 'Corsário', tipo: 'DDR5', gb: 16, mts: 5600, cl: 36, w: 5, estilo: 'sentinela', alturaMm: 35 },
    { id: 'ram_cors_sentrgb_ddr5_32_6000', rotulo: 'Corsário Sentinela RGB DDR5 32 GB 6000 MT/s CL30 (44 mm, RGB)', marca: 'Corsário', tipo: 'DDR5', gb: 32, mts: 6000, cl: 30, w: 6, rgb: true, estilo: 'sentinela_rgb', alturaMm: 44 },
    { id: 'ram_reino_fera_ddr4_8_3200', rotulo: 'Reino Fera DDR4 8 GB 3200 MT/s CL16 (34,1 mm)', marca: 'Reino', tipo: 'DDR4', gb: 8, mts: 3200, cl: 16, w: 3, estilo: 'fera', alturaMm: 34.1 },
    { id: 'ram_reino_fera_ddr5_16_5600', rotulo: 'Reino Fera DDR5 16 GB 5600 MT/s CL36 (34,9 mm)', marca: 'Reino', tipo: 'DDR5', gb: 16, mts: 5600, cl: 36, w: 5, estilo: 'fera', alturaMm: 34.9 },
    { id: 'ram_reino_ferargb_ddr5_32_6000', rotulo: 'Reino Fera RGB DDR5 32 GB 6000 MT/s CL30 (42,2 mm)', marca: 'Reino', tipo: 'DDR5', gb: 32, mts: 6000, cl: 30, w: 6, rgb: true, estilo: 'fera_rgb', alturaMm: 42.2 },
    { id: 'ram_reino_basica_ddr4_8_2666', rotulo: 'Reino Básica DDR4 8 GB 2666 MT/s (sem dissipador)', marca: 'Reino', tipo: 'DDR4', gb: 8, mts: 2666, cl: 19, w: 3, alturaMm: 31.25 },
    { id: 'ram_cerne_ddr4_16_3200', rotulo: 'Cerne DDR4 16 GB 3200 MT/s CL22 (padrão, sem dissipador)', marca: 'Cerne', tipo: 'DDR4', gb: 16, mts: 3200, cl: 22, w: 3, alturaMm: 31.25 },
    { id: 'ram_cerne_ddr5_16_5600', rotulo: 'Cerne DDR5 16 GB 5600 MT/s CL46 (padrão)', marca: 'Cerne', tipo: 'DDR5', gb: 16, mts: 5600, cl: 46, w: 5, alturaMm: 31.25, chips: 4 },
    { id: 'ram_cerne_pro_ddr5_32_6000', rotulo: 'Cerne Pro DDR5 32 GB 6000 MT/s CL36 (com dissipador)', marca: 'Cerne', tipo: 'DDR5', gb: 32, mts: 6000, cl: 36, w: 6, estilo: 'cerne_pro', alturaMm: 35 },
    { id: 'ram_gladio_coroa_ddr5_32_6400', rotulo: 'Gládio Coroa RGB DDR5 32 GB 6400 MT/s CL32 (42,5 mm)', marca: 'Gládio', tipo: 'DDR5', gb: 32, mts: 6400, cl: 32, w: 6, rgb: true, estilo: 'coroa', alturaMm: 42.5 },
    { id: 'ram_gladio_serra_ddr4_16_3600', rotulo: 'Gládio Serra DDR4 16 GB 3600 MT/s CL18 (42 mm)', marca: 'Gládio', tipo: 'DDR4', gb: 16, mts: 3600, cl: 18, w: 4, estilo: 'serra', alturaMm: 42 },
  ]);

  // ───────────────────────── PLACAS DE VÍDEO (TGP, conector de força, comprimento mm, slots, saídas) ─────────────────────────
  const GPUS = mapa([
    /* [281ª] "A conexão DVI deve ser implementada em algum PC antigo e em placa de vídeo offboard" */
    { id: 'gpu_vx84_passiva', rotulo: 'Verdia VX 84 GS 256 MB (passiva: DVI + S-Video + VGA, perfil de 1 slot — 2008)', marca: 'VERDIA', parceiro: 'Clássica', vram: 0.25, tgp: 25, conector: 'nenhum', comprimentoMm: 168, slots: 1, fans: 0, estilo: 'passivo', saidas: ['dvi', 'svideo', 'vga'], psuMin: 300 },   /* [296ª] a placa das fotos: dissipador preto de aletas, sem ventoinha */
    { id: 'gpu_vx96_dvi', rotulo: 'Verdia VX 96 GT 512 MB (DVI + VGA, 1 slot, 2008)', marca: 'VERDIA', parceiro: 'Clássica', vram: 0.5, tgp: 50, conector: 'nenhum', comprimentoMm: 190, slots: 1, fans: 1, saidas: ['dvi', 'vga'], psuMin: 350 },
    { id: 'gpu_vx55_dvi', rotulo: 'Verdia VX 55 Ti 1 GB (2× DVI + mini-HDMI, 2011)', marca: 'VERDIA', parceiro: 'Clássica', vram: 1, tgp: 116, conector: '6p', comprimentoMm: 210, slots: 2, fans: 1, saidas: ['dvi', 'dvi', 'hdmi'], psuMin: 450 },
    { id: 'gpu_vx46', rotulo: 'Verdia VX 46 8 GB', marca: 'VERDIA', vram: 8, tgp: 115, conector: '8p', comprimentoMm: 240, slots: 2, fans: 2, saidas: ['hdmi', 'dp', 'dp', 'dp'], psuMin: 550 },
    { id: 'gpu_vx56', rotulo: 'Verdia VX 56 8 GB GDDR7', marca: 'VERDIA', vram: 8, tgp: 145, conector: '8p', comprimentoMm: 245, slots: 2, fans: 2, saidas: ['hdmi', 'dp', 'dp', 'dp'], psuMin: 550 },
    { id: 'gpu_vx57', rotulo: 'Verdia VX 57 12 GB', marca: 'VERDIA', vram: 12, tgp: 250, conector: '12v-2x6', comprimentoMm: 300, slots: 2.5, fans: 3, saidas: ['hdmi', 'dp', 'dp', 'dp'], psuMin: 650 },
    { id: 'gpu_vx58', rotulo: 'Verdia VX 58 16 GB', marca: 'VERDIA', vram: 16, tgp: 360, conector: '12v-2x6', comprimentoMm: 330, slots: 3, fans: 3, saidas: ['hdmi', 'dp', 'dp', 'dp'], psuMin: 850 },
    { id: 'gpu_vx59', rotulo: 'Verdia VX 59 32 GB', marca: 'VERDIA', vram: 32, tgp: 575, conector: '12v-2x6', comprimentoMm: 357, slots: 3.5, fans: 3, saidas: ['hdmi', 'dp', 'dp', 'dp'], psuMin: 1000 },
    { id: 'gpu_rb96t', rotulo: 'Rubi R96 T 16 GB', marca: 'Ômega', vram: 16, tgp: 160, conector: '8p', comprimentoMm: 250, slots: 2, fans: 2, saidas: ['hdmi', 'dp', 'dp'], psuMin: 550 },
    { id: 'gpu_rb97t', rotulo: 'Rubi R97 T 16 GB', marca: 'Ômega', vram: 16, tgp: 304, conector: '2x8p', comprimentoMm: 320, slots: 3, fans: 3, saidas: ['hdmi', 'dp', 'dp'], psuMin: 750 },
    { id: 'gpu_lume_l58', rotulo: 'Ícone Lume L58 12 GB', marca: 'Ícone', vram: 12, tgp: 190, conector: '8p', comprimentoMm: 272, slots: 2, fans: 2, saidas: ['hdmi', 'dp', 'dp', 'dp'], psuMin: 600 },
    // [192ª] mais tipos: perfil baixo, blower (workstation), duas ventoinhas de entrada
    { id: 'gpu_vt13_lp', rotulo: 'Verdia VT 13 2 GB perfil baixo (1 slot, 1 ventoinha, 30 W)', marca: 'VERDIA', serie: 'VERDIA VT', parceiro: 'Low Profile', vram: 2, tgp: 30, conector: 'nenhum', comprimentoMm: 150, alturaMm: 69, slots: 1, fans: 1, perfilBaixo: true, saidas: ['hdmi', 'dp'], psuMin: 300 },
    { id: 'gpu_vs20', rotulo: 'Verdia VS 20 6 GB (workstation, blower, perfil baixo, 167 mm, 70 W)', marca: 'VERDIA', serie: 'VERDIA VS 20', parceiro: 'Workstation', vram: 6, tgp: 70, conector: 'nenhum', comprimentoMm: 167, alturaMm: 69, slots: 2, fans: 1, estilo: 'blower', perfilBaixo: true, cor: 0x1d1e21, acento: 0x76b900, saidas: ['dp', 'dp', 'dp', 'dp'], saidasMini: true, psuMin: 300 },
    { id: 'gpu_vx36', rotulo: 'Verdia VX 36 12 GB (2 ventoinhas, 242 mm)', marca: 'VERDIA', parceiro: 'Dual', vram: 12, tgp: 170, conector: '8p', comprimentoMm: 242, slots: 2, fans: 2, tubos: 3, saidas: ['hdmi', 'dp', 'dp', 'dp'], psuMin: 550 },
    { id: 'gpu_rb76', rotulo: 'Rubi R76 8 GB (2 ventoinhas, 204 mm)', marca: 'Ômega', parceiro: 'Dual', vram: 8, tgp: 165, conector: '8p', comprimentoMm: 204, slots: 2, fans: 2, tubos: 2, saidas: ['hdmi', 'dp', 'dp', 'dp'], psuMin: 550 },
  ]);

  // ───────────────────────── FONTES (ATX 3.x: 24p, EPS 4+4, PCIe 6+2, 12V-2x6 até 600 W, SATA) ─────────────────────────
  const PSUS = mapa([
    { id: 'psu_230_atx', rotulo: 'Fonte ATX 230 W reais genérica (não modular, sem selo)', watts: 230, selo: '—', ef: 0.7, atx: '2.x', modular: 'nao', eps: 1, pcie8: 0, h12v2x6: false, sata: 2 },   // [167ª]
    { id: 'psu_350_generica', rotulo: 'Fonte ATX 350 W genérica KP-526 (chave I/O e seletor 110/220 V)', watts: 350, selo: '—', ef: 0.72, atx: '2.x', modular: 'nao', eps: 1, pcie8: 0, h12v2x6: false, sata: 3, seletor: true, cor: 0x9ea3a8, marca: 'FONTE PARA PC', linha: 'KP-526', fanTraseira: true, etiquetaBranca: true },   // [263ª]
    /* [378ª] o adaptador de mesa do mini PC (o "tijolo" no meio do cabo) */
    { id: 'psu_ext_65', rotulo: 'Fonte externa 65 W (20 V, 3,25 A, plugue retangular, mini PC)', watts: 65, selo: 'VI', ef: 0.88, atx: '—', modular: 'nao', eps: 0, pcie8: 0, h12v2x6: false, sata: 1, externa: true },
    { id: 'psu_ext_90', rotulo: 'Fonte externa 90 W (20 V, 4,5 A, plugue retangular, mini PC)', watts: 90, selo: 'VI', ef: 0.89, atx: '—', modular: 'nao', eps: 0, pcie8: 0, h12v2x6: false, sata: 1, externa: true },
    { id: 'psu_450_white', rotulo: 'Fonte 450 W 80 Plus White (não modular)', watts: 450, selo: 'White', ef: 0.80, atx: '2.x', modular: 'nao', eps: 1, pcie8: 1, h12v2x6: false, sata: 4 },
    { id: 'psu_550_bronze', rotulo: 'Fonte 550 W 80 Plus Bronze', watts: 550, selo: 'Bronze', ef: 0.85, atx: '3.0', modular: 'nao', eps: 1, pcie8: 2, h12v2x6: false, sata: 5 },
    { id: 'psu_650_bronze', rotulo: 'Fonte 650 W 80 Plus Bronze (semimodular)', watts: 650, selo: 'Bronze', ef: 0.85, atx: '3.1', modular: 'semi', eps: 2, pcie8: 2, h12v2x6: true, sata: 6 },
    { id: 'psu_750_gold', rotulo: 'Fonte 750 W 80 Plus Gold (ATX 3.1, modular)', watts: 750, selo: 'Gold', ef: 0.90, atx: '3.1', modular: 'full', eps: 2, pcie8: 3, h12v2x6: true, sata: 8 },
    { id: 'psu_850_gold', rotulo: 'Fonte 850 W 80 Plus Gold (ATX 3.1, modular)', watts: 850, selo: 'Gold', ef: 0.90, atx: '3.1', modular: 'full', eps: 2, pcie8: 4, h12v2x6: true, sata: 8 },
    { id: 'psu_1000_plat', rotulo: 'Fonte 1000 W 80 Plus Platinum (ATX 3.1)', watts: 1000, selo: 'Platinum', ef: 0.92, atx: '3.1', modular: 'full', eps: 2, pcie8: 4, h12v2x6: true, sata: 10 },
    { id: 'psu_1200_tit', rotulo: 'Fonte 1200 W 80 Plus Titanium (ATX 3.1)', watts: 1200, selo: 'Titanium', ef: 0.94, atx: '3.1', modular: 'full', eps: 2, pcie8: 6, h12v2x6: true, sata: 12 },
    // [192ª] marcas e formatos (ATX 150 × 86 mm; SFX 125 × 63,5 × 100 mm)
    { id: 'psu_cors_m850', rotulo: 'Corsário M850 850 W 80 Plus Gold (modular, ventoinha 135 mm; 150 × 86 × 160 mm)', marca: 'CORSÁRIO', linha: 'M850', watts: 850, selo: 'Gold', ef: 0.90, atx: '3.1', modular: 'full', eps: 2, pcie8: 4, h12v2x6: true, sata: 10, profMm: 160, fanMm: 135 },
    { id: 'psu_cors_c550', rotulo: 'Corsário C550 550 W 80 Plus Bronze (não modular; 150 × 86 × 125 mm)', marca: 'CORSÁRIO', linha: 'C550', watts: 550, selo: 'Bronze', ef: 0.85, atx: '2.x', modular: 'nao', eps: 1, pcie8: 2, h12v2x6: false, sata: 4, profMm: 125 },
    { id: 'psu_cors_s750', rotulo: 'Corsário S750 750 W 80 Plus Platinum SFX (125 × 63,5 × 100 mm)', marca: 'CORSÁRIO', linha: 'S750', watts: 750, selo: 'Platinum', ef: 0.92, atx: '3.1', modular: 'full', eps: 2, pcie8: 4, h12v2x6: true, sata: 8, formato: 'SFX', profMm: 100 },
    { id: 'psu_polar_p650', rotulo: 'Polar P650 650 W 80 Plus Bronze', marca: 'POLAR', linha: 'P650 Bronze', watts: 650, selo: 'Bronze', ef: 0.85, atx: '3.1', modular: 'nao', eps: 1, pcie8: 2, h12v2x6: false, sata: 6, profMm: 140 },
  ]);

  // ───────────────────────── ARMAZENAMENTO (NVMe M.2 2280, SSD SATA 2,5", HDD 3,5") ─────────────────────────
  const ARMAZ = mapa([
    { id: 'nvme_g3_500', rotulo: 'SSD NVMe M.2 PCIe 3.0 500 GB (3500/3000 MB/s)', tipo: 'nvme', gb: 500, leitura: 3500, escrita: 3000, w: 4 },
    { id: 'nvme_g4_1t', rotulo: 'SSD NVMe M.2 PCIe 4.0 1 TB (6000/4000 MB/s)', tipo: 'nvme', gb: 1000, leitura: 6000, escrita: 4000, w: 5 },
    { id: 'nvme_g4_2t', rotulo: 'SSD NVMe M.2 PCIe 4.0 2 TB (7250/6300 MB/s)', tipo: 'nvme', gb: 2000, leitura: 7250, escrita: 6300, w: 6 },
    { id: 'nvme_g5_2t', rotulo: 'SSD NVMe M.2 PCIe 5.0 2 TB (14700/13400 MB/s)', tipo: 'nvme', gb: 2000, leitura: 14700, escrita: 13400, w: 9, gen5: true },
    { id: 'ssd_sata_480', rotulo: 'SSD SATA 2,5" 480 GB (500/450 MB/s)', tipo: 'sata25', gb: 480, leitura: 500, escrita: 450, w: 3 },
    { id: 'ssd_sata_1t', rotulo: 'SSD SATA 2,5" 1 TB (560/530 MB/s)', tipo: 'sata25', gb: 1000, leitura: 560, escrita: 530, w: 3 },
    { id: 'hdd_1t_7200', rotulo: 'HD 3,5" 1 TB 7200 RPM', tipo: 'hdd35', gb: 1000, leitura: 190, escrita: 180, rpm: 7200, w: 7 },
    { id: 'hdd_4t_5400', rotulo: 'HD 3,5" 4 TB 5400 RPM', tipo: 'hdd35', gb: 4000, leitura: 180, escrita: 170, rpm: 5400, w: 6 },
    // [192ª] marcas reais — SSD NVMe (M.2 2280), SSD SATA 2,5" e HDs 3,5"/2,5" (pratos = discos dentro do HD)
    { id: 'ssd_sansao_s9_2t', rotulo: 'Sansão S9 Pro 2 TB NVMe PCIe 4.0 (7450/6900 MB/s)', marca: 'Sansão', modelo: 'M83044', tipo: 'nvme', gb: 2000, leitura: 7450, escrita: 6900, w: 6, rotuloEstilo: 'sansao_s9' },
    { id: 'ssd_sansao_s9d_1t', rotulo: 'Sansão S9 Pro com dissipador 1 TB (80 × 24,3 × 8,2 mm)', marca: 'Sansão', modelo: 'M18348', tipo: 'nvme', gb: 1000, leitura: 7450, escrita: 6900, w: 6, rotuloEstilo: 'sansao_s9', dissipador: { alturaMm: 8.2, cor: 0x1b1c1f } },
    { id: 'ssd_od_preto_1t', rotulo: 'OD Preto P85 com dissipador 1 TB (7300 MB/s)', marca: 'Ocidente Digital', modelo: 'M83480', tipo: 'nvme', gb: 1000, leitura: 7300, escrita: 6300, w: 6, rotuloEstilo: 'od_preto', dissipador: { alturaMm: 10.3, cor: 0x141416 } },
    { id: 'ssd_od_azul_1t', rotulo: 'OD Azul A58 1 TB NVMe PCIe 4.0 (4150 MB/s)', marca: 'Ocidente Digital', modelo: 'M86237', tipo: 'nvme', gb: 1000, leitura: 4150, escrita: 4150, w: 4, rotuloEstilo: 'od_azul_m2' },
    { id: 'ssd_reino_trilha_1t', rotulo: 'Reino Trilha 1 TB NVMe PCIe 4.0 (6000/4000 MB/s)', marca: 'Reino', modelo: 'M48589', tipo: 'nvme', gb: 1000, leitura: 6000, escrita: 4000, w: 5, rotuloEstilo: 'reino_trilha' },
    { id: 'ssd_reino_corcel_2t', rotulo: 'Reino Corcel 2 TB NVMe PCIe 4.0 (7300 MB/s)', marca: 'Reino', modelo: 'M69452', tipo: 'nvme', gb: 2000, leitura: 7300, escrita: 7000, w: 6, rotuloEstilo: 'reino_corcel' },
    { id: 'ssd_cerne_c3_1t', rotulo: 'Cerne C3 Mais 1 TB NVMe PCIe 4.0 (5000 MB/s)', marca: 'Cerne', modelo: 'M88352', tipo: 'nvme', gb: 1000, leitura: 5000, escrita: 3600, w: 4, rotuloEstilo: 'cerne_c3' },
    { id: 'ssd_maralto_brasa_2t', rotulo: 'Mar Alto Brasa 2 TB NVMe PCIe 4.0 (7300 MB/s)', marca: 'Mar Alto', modelo: 'M28063', tipo: 'nvme', gb: 2000, leitura: 7300, escrita: 6900, w: 6, rotuloEstilo: 'maralto_brasa' },
    { id: 'ssd_sansao_s7_1t', rotulo: 'Sansão S7 1 TB SATA 2,5" (560/530 MB/s; 100 × 69,85 × 6,8 mm)', marca: 'Sansão', modelo: 'M24020', tipo: 'sata25', gb: 1000, leitura: 560, escrita: 530, w: 3, rotuloEstilo: 'sansao_s7', espessuraMm: 6.8, corCaixa: 0x1d1d1f },
    { id: 'ssd_reino_r4_480', rotulo: 'Reino R4 480 GB SATA 2,5" (500/450 MB/s; 100 × 69,9 × 7 mm)', marca: 'Reino', modelo: 'M36899', tipo: 'sata25', gb: 480, leitura: 500, escrita: 450, w: 3, rotuloEstilo: 'reino_r4', espessuraMm: 7, corCaixa: 0x2a2c30 },
    { id: 'ssd_od_azul_sata_1t', rotulo: 'OD Azul A51 1 TB SATA 2,5" (560/520 MB/s)', marca: 'Ocidente Digital', modelo: 'M26636', tipo: 'sata25', gb: 1000, leitura: 560, escrita: 520, w: 3, rotuloEstilo: 'od_azul_sata', espessuraMm: 7, corCaixa: 0x1e4fa8 },
    { id: 'ssd_cerne_c5_1t', rotulo: 'Cerne C5 1 TB SATA 2,5" (560/510 MB/s)', marca: 'Cerne', modelo: 'M30857', tipo: 'sata25', gb: 1000, leitura: 560, escrita: 510, w: 3, rotuloEstilo: 'cerne_c5', espessuraMm: 7, corCaixa: 0x5b6068 },
    { id: 'hd_od_azul_1t', rotulo: 'OD Azul 1 TB 3,5" 7200 RPM (147 × 101,6 × 25,4 mm; 1 prato)', marca: 'Ocidente Digital', modelo: 'M31267', tipo: 'hdd35', gb: 1000, leitura: 150, escrita: 150, rpm: 7200, w: 7, rotuloEstilo: 'od_azul_hd', pratos: 1, espessuraMm: 25.4 },
    { id: 'hd_od_vermelho_4t', rotulo: 'OD Vermelho 4 TB 3,5" 5400 RPM (NAS; 3 pratos)', marca: 'Ocidente Digital', modelo: 'M94042', tipo: 'hdd35', gb: 4000, leitura: 180, escrita: 180, rpm: 5400, w: 5, rotuloEstilo: 'od_vermelho_hd', pratos: 3, espessuraMm: 26.1 },
    { id: 'hd_od_roxo_2t', rotulo: 'OD Roxo 2 TB 3,5" (CFTV; 2 pratos)', marca: 'Ocidente Digital', modelo: 'M80699', tipo: 'hdd35', gb: 2000, leitura: 145, escrita: 145, rpm: 5400, w: 5, rotuloEstilo: 'od_roxo_hd', pratos: 2, espessuraMm: 26.1 },
    { id: 'hd_maralto_onda_2t', rotulo: 'Mar Alto Onda 2 TB 3,5" (146,99 × 101,85 × 20,2 mm; 1 prato)', marca: 'Mar Alto', modelo: 'M66088', tipo: 'hdd35', gb: 2000, leitura: 190, escrita: 190, rpm: 7200, w: 5, rotuloEstilo: 'maralto_onda', pratos: 1, espessuraMm: 20.2 },
    { id: 'hd_maralto_farol_4t', rotulo: 'Mar Alto Farol 4 TB 3,5" 5400 RPM (NAS; 2 pratos)', marca: 'Mar Alto', modelo: 'M77032', tipo: 'hdd35', gb: 4000, leitura: 202, escrita: 202, rpm: 5400, w: 5, rotuloEstilo: 'maralto_farol', pratos: 2, espessuraMm: 26.1 },
    { id: 'hd_od_azul_1t_25', rotulo: 'OD Azul 1 TB 2,5" 5400 RPM (100,2 × 69,85 × 7 mm)', marca: 'Ocidente Digital', modelo: 'M38884', tipo: 'hdd25', gb: 1000, leitura: 120, escrita: 120, rpm: 5400, w: 2, rotuloEstilo: 'od_azul_25', pratos: 1, espessuraMm: 7 },
    { id: 'hd_maralto_onda_2t_25', rotulo: 'Mar Alto Onda 2 TB 2,5" 5400 RPM (7 mm)', marca: 'Mar Alto', modelo: 'M88342', tipo: 'hdd25', gb: 2000, leitura: 140, escrita: 140, rpm: 5400, w: 2, rotuloEstilo: 'maralto_onda_25', pratos: 2, espessuraMm: 7 },
  ]);

  // ───────────────────────── [154ª] PLACAS DE REDE (PCIe x1) e ESPELHO DO I/O ─────────────────────────
  const NICS = mapa([
    { id: 'nic_1g', rotulo: 'Placa de rede PCIe 1 Gb/s', lan: '1G', mbps: 1000, porta: 'rj45', w: 2 },
    { id: 'nic_25g', rotulo: 'Placa de rede PCIe 2,5 Gb/s', lan: '2.5G', mbps: 2500, porta: 'rj45', w: 3 },
    { id: 'nic_10g', rotulo: 'Placa de rede PCIe 10 Gb/s (RJ45)', lan: '10G', mbps: 10000, porta: 'rj45', w: 6 },
    { id: 'nic_wifi7', rotulo: 'Placa Wi-Fi 7 + Bluetooth PCIe (2 antenas)', lan: 'Wi-Fi 7', mbps: 2900, porta: null, wifi: true, w: 4 },
    // [192ª] mais placas PCIe (classe: rede / wifi / som / captura). As que não têm porta de rede não entram na rede do mapa.
    { id: 'nic_2x10g', rotulo: 'Placa de rede 2 × 10 GbE RJ45 (PCIe 3.0 x4, perfil baixo)', classe: 'rede', marcaTexto: 'DX-210', lan: '10G', mbps: 10000, porta: 'rj45', portas: 2, pcieX: 4, perfilBaixo: true, dissipador: true, comprimentoMm: 140, alturaMm: 68, w: 11 },
    { id: 'nic_sfp_25g', rotulo: 'Placa de rede 2 × SFP28 25 GbE (fibra, PCIe 3.0 x8)', classe: 'rede', marcaTexto: 'FX-25', lan: '25G', mbps: 25000, porta: 'sfp', portas: 2, pcieX: 8, perfilBaixo: true, dissipador: true, comprimentoMm: 145, alturaMm: 68, w: 12 },
    { id: 'nic_wifi6', rotulo: 'Elo Brisa W6 — Wi-Fi 6 AX3000 + Bluetooth (PCIe x1)', classe: 'wifi', marcaTexto: 'Elo', lan: 'Wi-Fi 6', mbps: 2402, porta: null, wifi: true, pcieX: 1, comprimentoMm: 100, alturaMm: 68, w: 4 },
    { id: 'nic_wifi_n150', rotulo: 'Placa Wi-Fi N 150 Mbps com antena (PCIe x1)', classe: 'wifi', marcaTexto: 'WIRELESS N', lan: 'Wi-Fi 4', mbps: 150, porta: null, wifi: true, antenas: 1 /* [273ª] uma antena só (as fotos) */, pcieX: 1, comprimentoMm: 120, alturaMm: 60, w: 3 },   // [263ª]
    { id: 'som_51_lp', rotulo: 'Placa de som 5.1 Sonora FX (PCIe x1, perfil baixo; 121 × 117 mm)', classe: 'som', marcaTexto: 'SONORA', lan: null, mbps: 0, porta: null, pcieX: 1, perfilBaixo: true, comprimentoMm: 121, alturaMm: 68, pcb: 0x111111, w: 3 },
    { id: 'cap_4k60', rotulo: 'Placa de captura 4K60 HDMI entrada/saída (PCIe x4)', classe: 'captura', marcaTexto: 'CAPTURA 4K60', lan: null, mbps: 0, porta: null, pcieX: 4, comprimentoMm: 165, alturaMm: 110, pcb: 0x111111, w: 7 },
  ]);
  /* [273ª] UNIDADES ÓPTICAS (baia de 5,25") — "deve ser possível retirar e colocar o driver de CD/DVD; deve ser funcional e poder ser aberto,
     tendo os detalhes na parte de dentro". Gaveta (tray) motorizada, SATA, 146 × 41,5 × 170 mm (padrão de mercado para drives de 5,25"). */
  const OPTICOS = mapa([
    { id: 'dvd_rw_sata', rotulo: 'Gravador de DVD±RW SATA (gaveta, 24×)', tipo: 'dvd', marcaTexto: 'DVD RW', leGrava: 'DVD±RW / CD-RW', corBezel: 0x0b0c0f, w: 5, pico: 25 },
    { id: 'dvd_rom_sata', rotulo: 'Leitor de DVD-ROM SATA (gaveta, 16×)', tipo: 'dvd', marcaTexto: 'DVD-ROM', leGrava: 'DVD / CD (só leitura)', corBezel: 0x1a1b1e, w: 4, pico: 20 },
    { id: 'bd_re_sata', rotulo: 'Gravador de Blu-ray BD-RE SATA (gaveta)', tipo: 'bd', marcaTexto: 'BD-RE', leGrava: 'BD / DVD / CD', corBezel: 0x0b0c0f, w: 6, pico: 27 },
    { id: 'dvd_rw_prata', rotulo: 'Gravador de DVD±RW SATA prata (gabinete prata)', tipo: 'dvd', marcaTexto: 'DVD RW', leGrava: 'DVD±RW / CD-RW', corBezel: 0xc9cdd2, w: 5, pico: 25 },
  ]);
  const ESPELHOS = mapa([{ id: 'espelho_io', rotulo: 'Espelho do painel traseiro (I/O shield) da placa-mãe', w: 0 }]);

  // ───────────────────────── MONITORES ─────────────────────────
  const MONITORES = mapa([
    { id: 'mon_19_dvi', rotulo: 'Monitor 19" 1280 × 1024 75 Hz (VGA + DVI)', pol: 19, res: [1280, 1024], hz: 75, portas: ['vga', 'dvi'], w: 22, standby: 0.5 },
    { id: 'mon_215_fhd', rotulo: 'Monitor 21,5" Full HD 75 Hz (HDMI + VGA)', pol: 21.5, res: [1920, 1080], hz: 75, portas: ['hdmi', 'vga'], w: 18, standby: 0.3 },
    { id: 'mon_238_fhd', rotulo: 'Monitor 23,8" Full HD 100 Hz IPS (HDMI + DP)', pol: 23.8, res: [1920, 1080], hz: 100, portas: ['hdmi', 'dp'], w: 20, standby: 0.3 },
    { id: 'mon_27_qhd', rotulo: 'Monitor 27" QHD 180 Hz (2× HDMI + DP)', pol: 27, res: [2560, 1440], hz: 180, portas: ['hdmi', 'hdmi', 'dp'], w: 30, standby: 0.4 },
    { id: 'mon_315_4k', rotulo: 'Monitor 31,5" 4K 60 Hz (HDMI + DP + USB-C)', pol: 31.5, res: [3840, 2160], hz: 60, portas: ['hdmi', 'dp', 'usbc'], w: 40, standby: 0.5 },
    /* [350ª] "4 monitores novos (como Samsung SyncMaster 633NW, AOC e1621Sw, AOC e2050Sw e HP L176v), marcas fictícias": medidas e entradas dos
       reais (ver assets/pesquisas, nota 167) — fonte: 'externa' (adaptador de mesa 12–14 V) ou 'interna' (cabo de força direto no monitor) */
    { id: 'mon_156_sanmei633', rotulo: 'Sanmei SyncView 633W — 15,6" 1366 × 768 60 Hz (VGA, fonte externa)', marca: 'Sanmei', pol: 15.6, res: [1366, 768], hz: 60, portas: ['vga'], fonte: 'externa', w: 18, standby: 0.5 },
    { id: 'mon_156_aurea1621', rotulo: 'Aurea e1621W — 15,6" LED 1366 × 768 60 Hz (VGA, fonte externa)', marca: 'Aurea', pol: 15.6, res: [1366, 768], hz: 60, portas: ['vga'], fonte: 'externa', w: 12, standby: 0.5 },
    { id: 'mon_195_aurea2050', rotulo: 'Aurea e2050W — 19,5" LED 1600 × 900 60 Hz (VGA, fonte externa)', marca: 'Aurea', pol: 19.5, res: [1600, 900], hz: 60, portas: ['vga'], fonte: 'externa', w: 15, standby: 0.5 },
    { id: 'mon_17_helio176', rotulo: 'Hélio L176 — 17" 5:4 1280 × 1024 75 Hz (VGA, fonte interna)', marca: 'Hélio', pol: 17, res: [1280, 1024], hz: 75, portas: ['vga'], fonte: 'interna', w: 25, standby: 1 },
    { id: 'mon_34_uw', rotulo: 'Monitor 34" ultrawide 3440×1440 144 Hz', pol: 34, res: [3440, 1440], hz: 144, portas: ['hdmi', 'hdmi', 'dp'], w: 45, standby: 0.5 },
  ]);

  const CATALOGOS = F({ gabinete: GABINETES, placaMae: F(Object.assign({}, PLACAS_MAE, PLACAS_ANTIGAS)),   /* [281ª] + placas antigas */ cpu: CPUS, cooler: COOLERS, ram: RAM, gpu: GPUS, psu: PSUS, armaz: ARMAZ, nic: NICS, espelho: ESPELHOS, monitor: MONITORES, optico: OPTICOS });   /* [273ª] + optico */
  const FAMILIAS = F({
    placaMae: 'Placa-mãe', optico: 'Unidade óptica (CD/DVD)', nic: 'Placa de rede', espelho: 'Espelho do I/O', cpu: 'Processador (CPU)', cooler: 'Cooler do processador', ram: 'Memória RAM', gpu: 'Placa de vídeo (GPU)', psu: 'Fonte de alimentação (PSU)', armaz: 'Armazenamento', gabinete: 'Gabinete', monitor: 'Monitor',
  });

  // ───────────────────────── PRESETS (configurações iniciais dos objetos) ─────────────────────────
  const PRESETS = F({
    // [167ª] PC de escritório de marca (vídeo integrado) e PC de casa (o das fotos: IH1M, i3, 1 pente, SSD SATA, fonte 230 W em cima)
    pc_escritorio: F({ gabinete: 'gab_oem_vertice', placaMae: 'mb_ih1m_ddr4', cpu: 'cpu_v3_410', cooler: 'cl_box_ic', ram: ['ddr4_8_3200', 'ddr4_8_3200'], gpu: null, psu: 'psu_450_white', m2: ['nvme_g3_500'], sata: [], nic: [], espelho: 'espelho_io' }),
    pc_casa: F({ gabinete: 'gab_casa_escovado', placaMae: 'mb_ih1m_ddr4', cpu: 'cpu_v3_410', cooler: 'cl_box_ic', ram: ['ddr4_8_3200'], gpu: null, psu: 'psu_230_atx', m2: [], sata: ['ssd_sata_480'], nic: [], espelho: 'espelho_io' }),
    pc_casa_preto: F({ gabinete: 'gab_casa_preto_leitor', placaMae: 'mb_pontual_ph55', cpu: 'cpu_v5_650', cooler: 'cl_box_ic', ram: ['ddr3_4_1333', null, null, null], gpu: null, psu: 'psu_350_generica', m2: [], sata: ['ssd_sata_480', 'hdd_1t_7200', null], nic: ['nic_wifi_n150'], espelho: 'espelho_io', optico: ['dvd_rw_sata', null] }),   // [263ª] o PC das fotos — [273ª] com o gravador de DVD como peça
    pc_gabinete: F({ gabinete: 'gab_mid_atx', placaMae: 'mb_ib3m_ddr5', cpu: 'cpu_v5_440', cooler: 'cl_torre_120', ram: ['ddr5_16_5600', 'ddr5_16_5600'], gpu: 'gpu_vx46', psu: 'psu_650_bronze', m2: ['nvme_g4_1t'], sata: [], nic: [], espelho: 'espelho_io' }),
    workstation: F({ gabinete: 'gab_full_eatx', placaMae: 'mb_wrx_eatx', cpu: 'cpu_z9_995x', cooler: 'cl_aio_360', ram: ['ddr5_32_6400', 'ddr5_32_6400', 'ddr5_32_6400', 'ddr5_32_6400'], gpu: 'gpu_vx58', psu: 'psu_1000_plat', m2: ['nvme_g5_2t', 'nvme_g4_2t'], sata: ['hdd_4t_5400'], nic: ['nic_10g'], espelho: null }),
    /* [281ª] PC antigo (2009): G41 com DDR2, Núcleo Duplo E7500, VGA + DVI onboard, paralela/serial/PS2, placa de vídeo com DVI, gravador de DVD */
    pc_laboratorio: F({ gabinete: 'gab_lab_galvanizado', placaMae: 'mb_vetusta_g41_ddr2', cpu: 'cpu_duplo_e7500', cooler: 'cl_box_legado', ram: ['ddr2_2_800', 'ddr2_2_800'], gpu: 'gpu_vx84_passiva', psu: 'psu_350_generica', m2: [], sata: [null, 'hdd_1t_7200'], nic: [], espelho: 'espelho_io', optico: ['dvd_rw_sata', null] }),   // [296ª] o PC das fotos (minitorre galvanizada)
    pc_laboratorio_atx: F({ gabinete: 'gab_lab_atx_preto', placaMae: 'mb_pontual_ph55', cpu: 'cpu_v5_650', cooler: 'cl_box_ic', ram: ['ddr3_4_1333', 'ddr3_4_1333', null, null], gpu: null, psu: 'psu_350_generica', m2: [], sata: ['hdd_1t_7200', null], nic: [], espelho: 'espelho_io', optico: ['dvd_rw_sata', null] }),   // [350ª] o PC das fotos da pasta pc (torre ATX preta)
    pc_antigo: F({ gabinete: 'gab_casa_prata_dvd', placaMae: 'mb_vetusta_g41_ddr2', cpu: 'cpu_duplo_e7500', cooler: 'cl_box_legado', ram: ['ddr2_2_800', 'ddr2_2_800'], gpu: 'gpu_vx96_dvi', psu: 'psu_350_generica', m2: [], sata: ['hdd_1t_7200'], nic: [], espelho: 'espelho_io' }),
    /* [357ª] mini PC: placa dele, processador com vídeo integrado, 1 pente SO-DIMM, SSD M.2 e a fonte externa de 65 W ([378ª] peças do tamanho certo) */
    pc_mini: F({ gabinete: 'gab_tiny_orvento', placaMae: 'mb_tiny_ob3', cpu: 'cpu_z5_860t', cooler: 'cl_blower_tiny', ram: ['ddr5s_16_5600', null], gpu: null, psu: 'psu_ext_65', m2: ['nvme_g3_500'], sata: [], nic: [], espelho: null, optico: [] }),
    vazio: F({ gabinete: 'gab_mid_atx', placaMae: null, cpu: null, cooler: null, ram: [], gpu: null, psu: null, m2: [], sata: [], nic: [], espelho: null, optico: [] }),
  });

  const get = (fam, id) => (id && CATALOGOS[fam] && CATALOGOS[fam][id]) || null;
  const lista = (fam) => Object.values(CATALOGOS[fam] || {});
  const cabeFormato = (gab, formato) => !!(gab && gab.formatos.indexOf(formato) >= 0);

  /** [378ª] mini PC guardado com peças de computador de mesa (a placa Mini-ITX, os pentes de 13 cm e a fonte de 450 W que ele tinha até a 377ª):
   *  passa para as equivalentes dele, com a mesma capacidade. Peça que ele já tinha tirado continua fora. */
  function soMini(b) {
    if (b.placaMae && !(get('placaMae', b.placaMae) || {}).mini) b.placaMae = 'mb_tiny_ob3';
    if (b.cooler && !(get('cooler', b.cooler) || {}).mini) b.cooler = 'cl_blower_tiny';
    if (Array.isArray(b.ram)) b.ram = b.ram.map((k) => { const r = get('ram', k); return !r ? null : r.forma === 'sodimm' ? k : r.gb <= 8 ? 'ddr5s_8_5600' : r.gb <= 16 ? 'ddr5s_16_5600' : 'ddr5s_32_5600'; });
    if (b.psu && !(get('psu', b.psu) || {}).externa) b.psu = ((get('cpu', b.cpu) || {}).tdp || 0) > 35 ? 'psu_ext_90' : 'psu_ext_65';
    b.gpu = null; b.nic = []; b.optico = []; b.espelho = null;
  }

  /** Normaliza o objeto de peças (aceita dados antigos/parciais). Arrays de tamanho fixo pelos slots da placa-mãe. */
  function normalizar(p) {
    const base = Object.assign({}, PRESETS.vazio, p || {});
    if ((get('gabinete', base.gabinete) || {}).tiny) soMini(base);
    const mb = get('placaMae', base.placaMae);
    const out = { gabinete: get('gabinete', base.gabinete) ? base.gabinete : 'gab_mid_atx', placaMae: mb ? base.placaMae : null, cpu: get('cpu', base.cpu) ? base.cpu : null, cooler: get('cooler', base.cooler) ? base.cooler : null, gpu: get('gpu', base.gpu) ? base.gpu : null, psu: get('psu', base.psu) ? base.psu : null };
    const nRam = mb ? mb.slotsRam : 4, nM2 = mb ? mb.m2 : 2, gab = get('gabinete', out.gabinete), nSata = gab ? gab.baias25 + gab.baias35 : 2;
    const fixa = (arr, n, fam) => { const a = Array.isArray(arr) ? arr.slice(0, n) : []; while (a.length < n) a.push(null); return a.map((k) => (get(fam, k) ? k : null)); };
    // RAM: dois pentes ficam nos slots A2/B2 (2º e 4º) — prática do manual da placa; aqui a lista é só "slot 1..n".
    out.ram = fixa(base.ram, nRam, 'ram');
    out.m2 = fixa(base.m2, nM2, 'armaz').map((k) => (k && get('armaz', k).tipo === 'nvme' ? k : null));
    out.sata = fixa(base.sata, nSata, 'armaz').map((k) => (k && get('armaz', k).tipo !== 'nvme' ? k : null));
    out.nic = fixa(base.nic, mb ? (mb.pciex1 || 0) : 0, 'nic');
    /* [276ª] "o espelho deve ser possível colocá-lo e retirá-lo da parte de trás do gabinete — para todos os PCs": o espelho do I/O vale para
       qualquer placa-mãe. Nas placas que vinham "com o espelho integrado" (ioIntegrado), ele já vem colocado — a não ser que o usuário o tenha
       tirado (semEspelho, gravado por PCSim.remover) */
    out.semEspelho = !!(base.semEspelho && !get('espelho', base.espelho));
    /* [280ª] "o espelho deve ser um objeto à parte [...] Tirando a placa mãe, ele deve permanecer": o espelho é preso na TRASEIRA DO GABINETE,
       não na placa — sem placa-mãe ele continua no lugar (só sai se o usuário tirá-lo, deixando a abertura) */
    out.espelho = gab && gab.tiny ? null : get('espelho', base.espelho) ? base.espelho : (mb && mb.ioIntegrado && !out.semEspelho ? 'espelho_io' : null);   /* [378ª] no mini PC a traseira é a própria carcaça */
    /* [273ª] unidades ópticas nas baias de 5,25" — dados antigos (sem 'optico'): gabinete com gaveta de DVD (gab.dvd) vem com o gravador na 1ª baia */
    const opt0 = p && p.optico !== undefined ? p.optico : (gab && gab.dvd ? [gab.corChassi != null || gab.estilo === 'brilho' ? 'dvd_rw_sata' : 'dvd_rw_prata'] : []);
    out.optico = fixa(opt0, gab ? (gab.baias525 || 0) : 0, 'optico');
    return out;
  }

  /** Consumo estimado (W na tomada) — CPU (TDP), GPU (TGP), placa-mãe ~35 W, RAM, drives, fans ~2 W cada; dividido pela eficiência da fonte. ocioso=true → ~30 %. */
  function consumo(pecas, ocioso) {
    const p = normalizar(pecas), cpu = get('cpu', p.cpu), gpu = get('gpu', p.gpu), psu = get('psu', p.psu), cl = get('cooler', p.cooler), gab = get('gabinete', p.gabinete);
    const wPl = p.placaMae ? (get('placaMae', p.placaMae) || {}).w || 35 : 0, folga = gab && gab.tiny ? 8 : 30;   /* [378ª] a placa do mini PC gasta uns 10 W */
    let dc = wPl + (cpu ? cpu.tdp : 0) + (gpu ? gpu.tgp : 0);
    p.ram.forEach((k) => { if (k) dc += get('ram', k).w; });
    p.m2.concat(p.sata).forEach((k) => { if (k) dc += get('armaz', k).w; });
    (p.nic || []).forEach((k) => { if (k) dc += get('nic', k).w; });
    (p.optico || []).forEach((k) => { if (k) dc += get('optico', k).w; });   /* [273ª] */
    dc += ((cl ? cl.fans : 0) + (gab ? gab.fansFrente + (gab.fanTraseira ? 1 : 0) : 0)) * 2;
    if (ocioso) dc *= 0.3;
    const ef = psu ? psu.ef : 0.85;
    return { dc: Math.round(dc), ac: Math.round(dc / ef), picoDc: Math.round(wPl + (cpu ? (cpu.pico || cpu.tdp) : 0) + (gpu ? gpu.tgp * 1.15 : 0) + folga) };
  }

  /** Validação completa. Devolve { erros:[], avisos:[], ok } — erros impedem o boot (ou o encaixe); avisos só informam. */
  function validar(pecas) {
    const p = normalizar(pecas), erros = [], avisos = [];
    const gab = get('gabinete', p.gabinete), mb = get('placaMae', p.placaMae), cpu = get('cpu', p.cpu), cl = get('cooler', p.cooler), gpu = get('gpu', p.gpu), psu = get('psu', p.psu);
    if (!mb) erros.push('Sem placa-mãe.');
    if (mb && gab && !cabeFormato(gab, mb.formato)) erros.push(`A placa-mãe ${mb.formato} não cabe no gabinete (aceita ${gab.formatos.join(', ')}).`);
    if (!cpu) erros.push('Sem processador (CPU).');
    if (mb && cpu && mb.socket !== cpu.socket) erros.push(`Socket incompatível: CPU ${cpu.socket} × placa-mãe ${mb.socket}.`);
    if (mb && cpu && mb.tdpMaxCpu && (cpu.pico || cpu.tdp) > mb.tdpMaxCpu) avisos.push(`A placa ${mb.chipset} limita a CPU a ${mb.tdpMaxCpu} W (perde desempenho).`);
    if (!cl) erros.push('Sem cooler: o processador superaquece e o PC desliga no POST.');
    if (cl && cpu && cl.sockets.indexOf(cpu.socket) < 0) erros.push(`O cooler não tem suporte para o socket ${cpu.socket}.`);
    if (cl && cpu && (cpu.pico || cpu.tdp) > cl.tdpMax) avisos.push(`Cooler de ${cl.tdpMax} W para CPU de ${cpu.pico || cpu.tdp} W: vai esquentar e reduzir o clock (throttling).`);
    if (cl && gab && cl.tipo !== 'aio' && cl.alturaMm > gab.coolerMaxMm) erros.push(`Cooler de ${cl.alturaMm} mm não cabe (máx. ${gab.coolerMaxMm} mm no gabinete).`);
    if (cl && gab && cl.tipo === 'aio' && cl.radiadorMm === 360 && gab.fansFrente < 3) erros.push('Radiador de 360 mm não cabe neste gabinete.');
    const rams = p.ram.filter(Boolean).map((k) => get('ram', k));
    if (!rams.length) erros.push('Sem memória RAM (a placa emite bipes e não dá vídeo).');
    if (mb) rams.forEach((r) => { if (r.tipo !== mb.ram) erros.push(`Pente ${r.tipo} em placa ${mb.ram}: o chanfro não encaixa.`); });
    if (rams.length > 1 && new Set(rams.map((r) => r.mts)).size > 1) avisos.push('Pentes de velocidades diferentes: todos rodam na menor.');
    if (rams.length === 1) avisos.push('Um pente só: memória em canal simples (dual channel precisa de 2).');
    if (!psu) erros.push('Sem fonte de alimentação.');
    const c = consumo(p);
    if (psu && c.picoDc > psu.watts) erros.push(`Fonte ${psu.externa ? 'externa ' : ''}de ${psu.watts} W insuficiente (pico estimado de ${c.picoDc} W): desliga sob carga.`);
    if (psu && gpu && gpu.psuMin > psu.watts) avisos.push(`O fabricante da ${gpu.rotulo} recomenda fonte de ${gpu.psuMin} W.`);
    if (gpu && gab && gpu.comprimentoMm > gab.gpuMaxMm) erros.push(`Placa de vídeo de ${gpu.comprimentoMm} mm não cabe (máx. ${gab.gpuMaxMm} mm).`);
    if (gpu && psu) {
      if (gpu.conector === '12v-2x6' && !psu.h12v2x6) avisos.push('A fonte não tem 12V-2x6: precisa de adaptador (2–4× PCIe 8 pinos).');
      if (gpu.conector === '2x8p' && psu.pcie8 < 2) erros.push('A placa de vídeo pede 2× PCIe 8 pinos e a fonte só tem 1.');
    }
    if (!gpu && cpu && !cpu.igpu) avisos.push('CPU sem vídeo integrado e sem placa de vídeo: não há saída de imagem.');
    const nSata = p.sata.filter(Boolean).length, nOpt = (p.optico || []).filter(Boolean).length; if (psu && nSata + nOpt > psu.sata) erros.push('Conectores SATA da fonte insuficientes.');   /* [273ª] o drive óptico também usa um SATA de energia */
    if (!p.m2.some(Boolean) && !nSata) avisos.push('Sem disco: liga e dá vídeo, mas não há sistema operacional para carregar.');
    if (mb && !p.espelho && !(gab && gab.tiny)) avisos.push('Sem o espelho do I/O traseiro: entra poeira e as portas ficam sem apoio.');
    return { erros, avisos, ok: !erros.length, consumo: c };
  }

  /** "Esta peça pode ir neste slot?" — usado pelos SnapPoints (encaixe 3D) e pelas listas da bancada. Devolve null (pode) ou o motivo. */
  function podeEncaixar(pecas, familia, id, slot) {
    const p = normalizar(pecas), it = get(familia === 'm2' || familia === 'sata' ? 'armaz' : familia, id);
    if (!it) return 'Peça desconhecida.';
    const mb = get('placaMae', p.placaMae), gab = get('gabinete', p.gabinete);
    if (familia === 'placaMae') return cabeFormato(gab, it.formato) ? null : `Placa ${it.formato} não cabe neste gabinete.`;
    /* [378ª] peças só do mini PC (fonte externa, carcaça, cooler baixo, pente curto) e o contrário */
    const tiny = !!(gab && gab.tiny);
    if (familia === 'psu') return !!it.externa === tiny ? null : tiny ? 'O mini PC usa fonte externa: não há lugar para uma fonte dentro dele.' : 'Fonte externa é só para o mini PC (plugue retangular na entrada DC).';
    if (familia === 'gabinete' && !!it.tiny !== tiny) return tiny ? 'As peças do mini PC só cabem na carcaça dele.' : 'A carcaça do mini PC não recebe peças de computador de mesa.';
    if (tiny && (familia === 'gpu' || familia === 'nic')) return 'A placa do mini PC não tem slot PCIe.';
    if (tiny && familia === 'espelho') return 'No mini PC a traseira é a própria carcaça: não há espelho.';
    if (tiny && familia === 'sata' && it.tipo === 'hdd35') return 'A baia do mini PC é de 2,5": um HD de 3,5" não cabe.';
    if (familia === 'gabinete') return !mb || cabeFormato(it, mb.formato) ? null : `A placa-mãe ${mb.formato} não cabe neste gabinete.`;
    if (familia === 'optico') return gab && (gab.baias525 || 0) > 0 ? null : 'Este gabinete não tem baia de 5,25" para unidade óptica.';   /* [273ª] */
    if (!mb && familia !== 'sata') return 'Instale a placa-mãe primeiro.';
    if (familia === 'cpu') return it.socket === mb.socket ? null : `Socket ${it.socket} ≠ ${mb.socket}.`;
    if (familia === 'cooler') { if (!p.cpu) return 'Instale o processador antes do cooler.'; if (!!it.mini !== !!mb.mini) return mb.mini ? 'No mini PC só cabe o cooler baixo dele (altura livre de 2,5 cm).' : 'Este cooler é do mini PC: as aletas dele encostam na grade da carcaça.'; return it.sockets.indexOf(mb.socket) >= 0 ? null : `Sem suporte ao socket ${mb.socket}.`; }
    if (familia === 'ram' && (it.forma === 'sodimm') !== !!mb.mini) return mb.mini ? 'Slot SO-DIMM: só entra o pente curto (7 cm), de notebook.' : 'O pente SO-DIMM (7 cm) é de notebook e mini PC: não entra no slot de 13 cm.';
    if (familia === 'ram') return it.tipo === mb.ram ? null : `Slot ${mb.ram}: pente ${it.tipo} não encaixa (chanfro diferente).`;
    if (familia === 'gpu') return gab && it.comprimentoMm > gab.gpuMaxMm ? `Não cabe: ${it.comprimentoMm} mm > ${gab.gpuMaxMm} mm.` : null;
    if (familia === 'm2') return it.tipo === 'nvme' ? null : 'Só SSD NVMe M.2 vai no slot M.2.';
    if (familia === 'sata') return it.tipo !== 'nvme' ? null : 'SSD NVMe vai no slot M.2 da placa-mãe.';
    if (familia === 'nic') return (mb.pciex1 || 0) > 0 ? null : 'Esta placa-mãe não tem slot PCIe x1 livre.';
    if (familia === 'espelho') return null;   /* [276ª] espelho colocável/removível em todas as placas */
    return null;
  }

  raiz.PCCatalogo = F({ CATALOGOS, FAMILIAS, PRESETS, FORMATO_MM, get, lista, normalizar, validar, consumo, podeEncaixar, cabeFormato });
})(typeof window !== 'undefined' ? window : globalThis);
