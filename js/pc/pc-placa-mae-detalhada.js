/* =====================================================================================================================
 * js/pc/pc-placa-mae-detalhada.js — [340ª rodada, 11/11/2026] PLACA-MÃE DETALHADA, VENTOINHAS DE VERDADE E "O QUE É ISTO?" NA MIRA
 * (window.PCPlacaMae340)
 *
 * Pedido (verbatim): "Os PCs e as interações que há no 3D devem ser aperfeiçoadas, inclusive os seus modelos 3D devem ser mais detalhados:
 * conectores, peças dentro do gabinete (memórias RAM e tipos delas, HDs/SSDs, GPU, ventoinhas, placa de rede sem fio, conexões USB, conexão
 * de rede, todas da placa mãe), o próprio gabinete (detalhes do chassi), tampas laterais." e, depois, "Cuide o z-fighting."
 *
 * O que já existia (192ª–300ª): memórias por geração (SIMM…DDR5), SSD/HD com discos, placas de vídeo, fontes, placas PCIe (rede, Wi-Fi),
 * conectores e plugues da traseira, SATA, chassi galvanizado, tampas e painel removíveis. A PLACA-MÃE em si era uma chapa com meia dúzia de
 * blocos. Este arquivo acrescenta:
 *
 * 1) PLACA-MÃE (chamado por js/pc/pc-3d.js › malhaPeca 'placaMae'):
 *    • serigrafia: trilhas, ilhas dos furos de fixação e o NOME de cada conector impresso na placa (CPU_FAN, DIMM_A1, PCIEX16, SATA1…);
 *    • alimentação: EPS 12 V de 8 pinos (2 × 4), aletas nos dissipadores do VRM, indutores e capacitores sólidos em volta do soquete,
 *      moldura e alavanca do soquete, trava do slot PCIe x16;
 *    • armazenamento: portas SATA (com a língua em "L"), soquete M.2 (chave M) com os postes 2242/2260/2280;
 *    • conectores internos (pinos de 0,64 mm no passo de 2,54 mm): F_PANEL (2 × 5 sem o pino 10), USB 2.0 (2 × 5 sem o pino 9), USB 3.x de
 *      20 pinos (azul, com guia), USB-C frontal (chave A), HD_AUDIO (2 × 5 sem o pino 8), CPU_FAN / CPU_OPT / SYS_FAN (4 pinos com guia),
 *      RGB 12 V (4 pinos) e ARGB 5 V (3 de 4), TPM, COM, alto-falante e o jumper CLR_CMOS;
 *    • rede e som: chip da rede, cristal, codec de áudio e os capacitores dourados; placa de rede sem fio M.2 2230 (chave E) com a
 *      blindagem e os dois cabinhos coaxiais (IPEX/MHF4) até os conectores de antena, quando a placa tem Wi-Fi;
 *    • bateria CR2032 no suporte, BIOS (SOIC-8), Super I/O (QFP) e LEDs de diagnóstico.
 *    Tudo vai em UMA malha (cor por vértice) + 1 plano de serigrafia por placa: +2 chamadas de desenho, não +300.
 * 2) VENTOINHAS (pc-3d.js › ventoinha): 9 pás curvas com passo (no lugar de 7 tábuas), cubo com o adesivo (modelo, 12 V, corrente),
 *    4 hastes e, nas ventoinhas de gabinete, a moldura quadrada de 25 mm com os 4 furos. Cada ventoinha passa de 14 malhas para 3.
 * 3) NA MIRA: com o gabinete aberto, mirando uma peça, um conector ou um ponto da placa-mãe a até 1,6 m aparece o que é
 *    ("Memória — DDR4 8 GB", "Placa-mãe › F_PANEL: botões e LEDs da frente"). Não usa tecla: o E continua pegando/encaixando.
 * 4) TAMPA LATERAL DE VIDRO: faixa preta serigrafada em volta e 4 parafusos de dedo recartilhados com arruela de borracha.
 * 5) INTERIOR À VISTA (pc-3d.js › fabricaMat): cada material ganha um pouco de luz própria — com a tampa aberta as peças não ficam mais pretas.
 *
 * Z-FIGHTING: nenhuma face nova fica no mesmo plano de outra — as peças nascem 0,5 mm DENTRO da placa, têm medidas diferentes das peças
 * que as cobrem (plugues, dissipadores) e só são postas onde há lugar livre (retângulos ocupados); a serigrafia fica 0,2 mm acima da placa
 * e ainda usa polygonOffset; o adesivo do cubo fica 0,3 mm à frente dele.
 * Coordenadas da placa (as do pc-3d.js): u = de trás para a frente (+z local), v = de cima para baixo (−y local), n = saindo da placa (−x).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const C = () => window.PCCatalogo, S = () => window.PCSim;
  const U_SLOT = 0.0176, PASSO = 0.00254, N0 = -0.0005;   /* as peças começam 0,5 mm dentro da placa (face da placa em n = 0,8 mm) */
  const FACE = 0.0008;

  // ─────────────────────────── lote: muitas formas, uma malha ───────────────────────────
  function Lote(T) {
    const pos = [], nor = [], col = [], idx = []; let n = 0; const cor = new T.Color(), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s1 = new T.Vector3(1, 1, 1);
    const L = {
      vazio: () => n === 0,
      /** junta uma geometria já pronta, com a matriz e a cor dadas */
      juntar(geo, matriz, hex) {
        if (matriz) geo.applyMatrix4(matriz); const P = geo.attributes.position, N = geo.attributes.normal, I = geo.index; cor.setHex(hex);
        for (let i = 0; i < P.count; i++) { pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i)); col.push(cor.r, cor.g, cor.b); }
        if (I) for (let i = 0; i < I.count; i++) idx.push(I.getX(i) + n); else for (let i = 0; i < P.count; i++) idx.push(i + n);
        n += P.count; geo.dispose();
      },
      mat(x, y, z, rx, ry, rz) { e.set(rx || 0, ry || 0, rz || 0); q.setFromEuler(e); return m4.clone().compose(v.set(x, y, z), q, s1); },
      /** caixa em coordenadas da PLACA: centro (u, v), base em n0, tamanho du × dv × dn */
      caixa(du, dv, dn, u, vv, hex, n0) { n0 = n0 == null ? N0 : n0; L.juntar(new T.BoxGeometry(dn, dv, du), L.mat(-(n0 + dn / 2), -vv, u), hex); },
      /** cilindro de pé na placa (eixo = normal da placa) */
      cil(r, h, u, vv, hex, n0, seg) { n0 = n0 == null ? N0 : n0; L.juntar(new T.CylinderGeometry(r, r, h, seg || 12), L.mat(-(n0 + h / 2), -vv, u, 0, 0, Math.PI / 2), hex); },
      /** caixa em coordenadas livres (x, y, z) */
      bloco(w, h, d, x, y, z, hex, rx, ry, rz) { L.juntar(new T.BoxGeometry(w, h, d), L.mat(x, y, z, rx, ry, rz), hex); },
      malha(mk, opc) {
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx); g.computeBoundingSphere();
        const prova = mk(0x808080); let mat = prova;
        if (!prova.wireframe) { prova.dispose(); mat = new T.MeshLambertMaterial(Object.assign({ vertexColors: true, emissive: 0x2a2a2a }, opc || {})); }
        return new T.Mesh(g, mat);
      },
    };
    return L;
  }

  // ─────────────────────────── placa-mãe ───────────────────────────
  /** onde cada coisa fica: devolve { ocup, zonas, itens } para a placa `it` (do catálogo) */
  function plano(it) {
    const [hv, wu] = ((C() && C().FORMATO_MM[it.formato]) || [305, 244]).map((x) => x / 1000), itx = it.formato === 'ITX';
    const su = Math.min(0.115, wu * 0.5), sv = 0.085, uR = su + 0.06, vR = itx ? 0.075 : 0.085, vS = itx ? hv - 0.02 : Math.min(0.175, hv - 0.035);
    const cu = Math.min(wu - 0.04, 0.17), cv = Math.min(hv - 0.05, 0.22), nR = it.slotsRam || 2;
    const ocup = [], zonas = [];
    const oc = (u0, u1, v0, v1, nome, desc) => { ocup.push([u0, u1, v0, v1]); if (nome) zonas.push({ u0, u1, v0, v1, nome, desc: desc || '' }); };
    const livre = (u0, u1, v0, v1) => u0 >= 0.002 && u1 <= wu - 0.002 && v0 >= 0.002 && v1 <= hv - 0.0015 && !ocup.some((r) => u0 < r[1] && u1 > r[0] && v0 < r[3] && v1 > r[2]);
    /* o que já existe na placa (pc-3d.js, pc-pecas-detalhe.js, pc-gabinete-galvanizado.js) */
    oc(0, 0.0125, 0.004, 0.166, 'Painel traseiro (I/O)', 'USB, vídeo, rede e áudio que saem pela traseira do gabinete');
    oc(0.014, 0.086, 0.019, 0.041, 'Dissipador do VRM', 'reguladores de tensão do processador');
    oc(0.014, 0.036, 0.054, 0.126, 'Dissipador do VRM', 'reguladores de tensão do processador');
    oc(su - 0.0285, su + 0.0285, sv - 0.0285, sv + 0.0285, 'Soquete ' + (it.socket || 'do processador'), 'onde o processador encaixa');
    oc(uR - 0.0045, uR + (nR - 1) * 0.0095 + 0.0045, vR - 0.079, vR + 0.079, 'Slots de memória ' + (it.ram || ''), nR + ' slot(s) DIMM — o entalhe do pente só deixa encaixar a geração certa');
    oc(U_SLOT - 0.002, U_SLOT + 0.097, vS - 0.0048, vS + 0.0048, 'Slot PCIe x16' + (it.pcieGpu ? ' (' + it.pcieGpu + ')' : ''), 'placa de vídeo');
    [1, 3, 4].filter((k) => vS + k * 0.02032 < hv - 0.008).slice(0, it.pciex1 || 0).forEach((k) => oc(U_SLOT - 0.002, U_SLOT + 0.0275, vS + k * 0.02032 - 0.0045, vS + k * 0.02032 + 0.0045, 'Slot PCIe x1', 'placas de expansão: rede, Wi-Fi, som, captura'));
    for (let i = 0; i < (it.m2 || 0); i++) { const vm = Math.min(hv - 0.02, vS - 0.03 + i * 0.07); oc(0.042, 0.137, vm - 0.0118, vm + 0.0118, 'Slot M.2 ' + (i + 1), 'SSD NVMe (chave M), preso por um parafuso no poste de 80 mm'); }
    oc(cu - 0.026, cu + 0.026, cv - 0.026, cv + 0.026, 'Chipset ' + (it.chipset || ''), 'controla USB, SATA e os slots PCIe');
    oc(wu - 0.0195, wu - 0.0045, 0.094, 0.146, 'ATX 24 pinos', 'alimentação principal da placa (3,3 V, 5 V, 12 V)');
    oc(wu - 0.041, wu - 0.019, hv - 0.011, hv, null);   /* plugue do cabo do painel frontal */
    const itens = [];   /* { tipo, u, v, ... } */
    const por = (tipo, cands, du, dv, nome, desc, extra) => { for (const [u, vv] of cands) { const r = [u - du / 2, u + du / 2, vv - dv / 2, vv + dv / 2]; if (!livre(r[0], r[1], r[2], r[3])) continue; oc(r[0] - 0.0006, r[1] + 0.0006, r[2] - 0.0006, r[3] + 0.0006, nome, desc); const o = Object.assign({ tipo, u, v: vv, du, dv }, extra || {}); itens.push(o); return o; } return null; };
    /* EPS 8 pinos: exatamente sob o plugue do cabo (u = 20 mm, v = 12 mm), sem entrar na tampa do I/O */
    por('eps', [[0.0222, 0.012]], 0.0185, 0.0105, 'EPS 12 V (8 pinos)', 'alimentação do processador');
    /* SATA: nas mesmas posições de onde saem os cabos laranja (pc-gabinete-galvanizado.js › portaSata) */
    for (let i = 0; i < (it.sata || 0); i++) por('sata', [[wu - 0.014 - (i % 2) * 0.012, hv - 0.05 - Math.floor(i / 2) * 0.015]], 0.0104, 0.0058, 'SATA' + (i + 1), 'porta SATA 6 Gb/s (dados) para HD, SSD e unidade óptica', { i });
    /* F_PANEL: sob o plugue do cabo do painel frontal */
    zonas.push({ u0: wu - 0.041, u1: wu - 0.019, v0: hv - 0.011, v1: hv, nome: 'F_PANEL', desc: 'botões Power/Reset e LEDs da frente do gabinete' }); itens.push({ tipo: 'pinos', u: wu - 0.030, v: hv - 0.0045, du: 5 * PASSO + 0.0012, dv: 2 * PASSO + 0.0012, cols: 5, falta: 9, rot: 'F_PANEL' });
    const pinos = (rot, cands, cols, falta, nome, desc, extra) => por('pinos', cands, cols * PASSO + 0.0012, 2 * PASSO + 0.0012, nome, desc, Object.assign({ cols, falta, rot }, extra || {}));
    const vb = hv - 0.0048;   /* fileira da borda de baixo */
    pinos('HD_AUDIO', [[0.022, vb], [0.03, vb - 0.012]], 5, 7, 'HD_AUDIO', 'áudio da frente do gabinete (fone e microfone); falta o pino 8');
    pinos('COM', [[0.042, vb], [0.05, vb - 0.012]], 5, 9, 'COM', 'porta serial (RS-232) por cabo até a traseira');
    por('pinos1', [[0.060, vb]], 4 * PASSO + 0.0012, PASSO + 0.0012, 'RGB 12 V (4 pinos)', 'fita de LED RGB comum: 12 V, G, R, B', { cols: 4, rot: 'RGB' });
    por('pinos1', [[0.075, vb]], 4 * PASSO + 0.0012, PASSO + 0.0012, 'ARGB 5 V (3 pinos)', 'fita de LED endereçável: 5 V, dados, (vazio), terra', { cols: 4, falta: 2, rot: 'ARGB' });
    pinos('USB2_1', [[0.094, vb], [0.1, vb - 0.012]], 5, 8, 'USB 2.0 (conector interno)', 'duas portas USB 2.0 da frente; falta o pino 9');
    pinos('USB2_2', [[0.113, vb]], 5, 8, 'USB 2.0 (conector interno)', 'duas portas USB 2.0 da frente; falta o pino 9');
    pinos('TPM', [[0.134, vb]], 7, 3, 'TPM', 'módulo de segurança (SPI)');
    por('fan', [[0.158, vb], [0.158, vb - 0.012]], 0.0115, 0.0036, 'SYS_FAN2', 'ventoinha do gabinete (4 pinos: terra, 12 V, rotação, PWM)', { rot: 'SYS_FAN2' });
    por('pinos1', [[wu - 0.052, vb]], 4 * PASSO + 0.0012, PASSO + 0.0012, 'SPEAKER', 'alto-falante de bipes (4 pinos)', { cols: 4, rot: 'SPK' });
    por('pinos1', [[wu - 0.068, vb]], 2 * PASSO + 0.0012, PASSO + 0.0012, 'CLR_CMOS', 'jumper que apaga as configurações da BIOS', { cols: 2, rot: 'CLRTC', jumper: true });
    por('fan', [[su + 0.022, 0.0075]], 0.0115, 0.0036, 'CPU_FAN', 'ventoinha do cooler do processador (4 pinos, PWM)', { rot: 'CPU_FAN' });
    por('fan', [[su + 0.04, 0.0075]], 0.0115, 0.0036, 'CPU_OPT', 'segunda ventoinha do cooler ou bomba do water cooler', { rot: 'CPU_OPT' });
    por('fan', [[0.02, vS - 0.011], [0.02, 0.172]], 0.0115, 0.0036, 'SYS_FAN1', 'ventoinha traseira do gabinete (4 pinos)', { rot: 'SYS_FAN1' });
    por('usb3', [[wu - 0.0115, 0.165], [wu - 0.0115, 0.076]], 0.0105, 0.0305, 'USB 3.x (20 pinos)', 'duas portas USB 3.x da frente do gabinete');
    por('usbc', [[wu - 0.0105, 0.196], [wu - 0.0105, 0.056]], 0.0085, 0.0145, 'USB-C frontal (chave A)', 'porta USB-C da frente do gabinete');
    /* em volta do soquete */
    /* moldura e alavanca do soquete: reserva o lugar antes dos indutores e capacitores */
    oc(su - 0.0316, su + 0.0352, sv - 0.0316, sv + 0.0372, null); itens.push({ tipo: 'moldura', su, sv });
    for (let k = 0; k < 6; k++) por('indutor', [[su - 0.0275 + k * 0.011, 0.0495]], 0.0072, 0.0072, null);
    for (let k = 0; k < 5; k++) por('indutor', [[0.044, sv - 0.022 + k * 0.011]], 0.0072, 0.0072, null);
    for (let k = 0; k < 5; k++) por('cap', [[0.0535, sv - 0.0165 + k * 0.011]], 0.0054, 0.0054, null);
    /* rede sem fio M.2 2230 (chave E) e os cabinhos até as antenas */
    if (it.wifi) por('wifi', [[0.0255, 0.1435], [0.0255, vS + 0.03]], 0.0225, 0.0305, 'Rede sem fio (M.2 2230)', (typeof it.wifi === 'string' ? it.wifi : 'Wi-Fi') + ' + Bluetooth; dois cabos coaxiais levam o sinal até as antenas da traseira');
    por('lan', [[0.03, vS - 0.025], [0.09, vS + 0.0125], [0.105, vS + 0.0125], [wu - 0.06, hv - 0.03]], 0.0085, 0.0085, 'Controlador de rede', 'rede cabeada ' + (it.lan || '1G') + ' (RJ45 da traseira)');
    por('cristal', [[0.044, vS - 0.025], [0.06, vS + 0.0125], [0.14, vS + 0.0125], [wu - 0.05, hv - 0.02]], 0.0115, 0.0048, null);
    /* bateria, BIOS, Super I/O, áudio */
    por('bateria', [[0.0305, vS + 0.0405], [0.075, vS + 0.0405], [wu - 0.035, cv + 0.045], [0.16, vS - 0.02], [wu - 0.06, vS + 0.02], [0.07, 0.132], [0.16, hv - 0.03]], 0.0225, 0.0262, 'Bateria CR2032', 'mantém o relógio e as configurações da BIOS com o PC desligado (3 V)');
    por('soic', [[0.06, vS + 0.0125], [0.11, vS + 0.0125], [wu - 0.05, cv - 0.04]], 0.0058, 0.0062, 'BIOS (memória flash)', 'guarda o firmware (UEFI) da placa');
    por('qfp', [[0.075, vS + 0.0405], [0.118, vS + 0.0405], [0.12, hv - 0.03], [0.165, hv - 0.03], [wu - 0.03, cv + 0.06], [0.16, vS - 0.02]], 0.0145, 0.0145, 'Super I/O', 'sensores de temperatura, ventoinhas, serial e teclado PS/2');
    por('codec', [[0.0135, hv - 0.03], [0.0135, hv - 0.02]], 0.0062, 0.0062, 'Codec de áudio', 'som da placa (saídas e entradas de 3,5 mm)');
    for (let k = 0; k < 4; k++) por('capOuro', [[0.0085 + k * 0.0075, hv - 0.0185]], 0.0054, 0.0054, null);
    for (let k = 0; k < 4; k++) por('led', [[wu - 0.0265, 0.078 + k * 0.004]], 0.0022, 0.0016, k === 0 ? 'LEDs de diagnóstico' : null, 'CPU, DRAM, VGA e BOOT: o que ficar aceso mostra onde a partida parou', { k });
    itens.push({ tipo: 'trava16', u: U_SLOT + 0.0935, v: vS, vS });
    for (let i = 0; i < (it.m2 || 0); i++) { const vm = Math.min(hv - 0.02, vS - 0.03 + i * 0.07); itens.push({ tipo: 'm2', u: 0.05, v: vm, i }); }
    /* furos de fixação (aproximados do padrão ATX; os dois de trás, sob a tampa do I/O, ficam de fora) */
    const furos = (itx ? [[0.1638, 0.033], [0.1638, 0.165]] : [[0.1638, 0.0102], [0.2375, 0.033], [0.1638, 0.165], [0.2375, 0.165], [0.0064, hv - 0.0065], [0.1638, hv - 0.0065], [0.2375, hv - 0.0065]]).filter(([u, vv]) => u < wu - 0.004 && vv < hv - 0.004 && livre(u - 0.0042, u + 0.0042, vv - 0.0042, vv + 0.0042));
    furos.forEach(([u, vv]) => { ocup.push([u - 0.0045, u + 0.0045, vv - 0.0045, vv + 0.0045]); itens.push({ tipo: 'furo', u, v: vv }); });
    return { hv, wu, su, sv, uR, vR, vS, cu, cv, nR, itx, ocup, zonas, itens };
  }
  const _planos = new Map();
  const planoDe = (it) => { let p = _planos.get(it.id); if (!p) _planos.set(it.id, (p = plano(it))); return p; };

  const _tex = new Map();
  /** serigrafia da placa (trilhas, ilhas, nomes) — uma textura por modelo de placa */
  function serigrafia(T, it, pl) {
    let t = _tex.get(it.id); if (t) return t;
    const esc = 4200, W = Math.round(pl.wu * esc), H = Math.round(pl.hv * esc), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), X = (u) => u * esc, Y = (vv) => vv * esc;
    c.fillStyle = '#1b2e24'; c.fillRect(0, 0, W, H);
    /* trilhas (pseudoaleatórias, sempre iguais para a mesma placa) */
    let sem = 0; String(it.id).split('').forEach((ch) => { sem = (sem * 31 + ch.charCodeAt(0)) >>> 0; }); const rnd = () => { sem = (sem * 1664525 + 1013904223) >>> 0; return sem / 4294967296; };
    c.strokeStyle = 'rgba(88,140,108,0.6)'; c.lineWidth = 1.3;
    for (let i = 0; i < 150; i++) { let x = rnd() * W, y = rnd() * H; c.beginPath(); c.moveTo(x, y); for (let k = 0; k < 4; k++) { const d = 20 + rnd() * 110, dir = Math.floor(rnd() * 8) * Math.PI / 4; x += Math.cos(dir) * d; y += Math.sin(dir) * d; c.lineTo(x, y); } c.stroke(); }
    /* feixes de trilhas do soquete para as memórias e para o slot */
    c.strokeStyle = 'rgba(86,130,100,0.6)'; c.lineWidth = 1; for (let k = 0; k < 26; k++) { const y0 = Y(pl.sv - 0.024 + k * 0.0019); c.beginPath(); c.moveTo(X(pl.su + 0.029), y0); c.lineTo(X(pl.uR - 0.006), y0 + (k - 13) * 0.6); c.stroke(); }
    /* contorno das zonas e nomes */
    const rot = (txt, u, vv, px, vert) => { c.save(); c.translate(X(u), Y(vv)); if (vert) c.rotate(-Math.PI / 2); c.font = '700 ' + (px || 15) + 'px Arial, sans-serif'; c.fillStyle = '#e8ece9'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(txt, 0, 0); c.restore(); };
    c.strokeStyle = 'rgba(232,236,233,0.8)'; c.lineWidth = 1.6;
    pl.itens.forEach((o) => {
      if (o.tipo === 'furo') { c.fillStyle = '#b9bcc0'; c.beginPath(); c.arc(X(o.u), Y(o.v), 0.0042 * esc, 0, 7); c.fill(); c.fillStyle = '#17231d'; for (let k = 0; k < 8; k++) { c.beginPath(); c.arc(X(o.u) + Math.cos(k * Math.PI / 4) * 0.0031 * esc, Y(o.v) + Math.sin(k * Math.PI / 4) * 0.0031 * esc, 1.6, 0, 7); c.fill(); } return; }
      if (o.rot) { c.strokeRect(X(o.u - o.du / 2) - 2, Y(o.v - o.dv / 2) - 2, o.du * esc + 4, o.dv * esc + 4); const cima = o.v > pl.hv - 0.02; rot(o.rot, o.u, o.v + (cima ? -1 : 1) * (o.dv / 2 + 0.0026), 13); }
      if (o.tipo === 'sata') rot('SATA' + (o.i + 1), o.u, o.v - 0.0052, 11);
      if (o.tipo === 'bateria') rot('CR2032', o.u, o.v + 0.0135, 12);
      if (o.tipo === 'led') rot(['CPU', 'DRAM', 'VGA', 'BOOT'][o.k], o.u - 0.0058, o.v, 10);
      if (o.tipo === 'eps') rot('ATX_12V', o.u + 0.0185, o.v, 12);
      if (o.tipo === 'usb3') rot('USB3', o.u - 0.0085, o.v, 12, true);
      if (o.tipo === 'usbc') rot('USB_C', o.u - 0.0075, o.v, 11, true);
      if (o.tipo === 'wifi') rot('M2_WIFI', o.u, o.v + 0.018, 11);
      if (o.tipo === 'm2') { rot('M2_' + (o.i + 1), o.u + 0.094, o.v, 12, true); [0.042, 0.06, 0.08].forEach((d, k) => rot(['2242', '2260', '2280'][k], o.u + d, o.v + 0.0155, 9)); }
    });
    for (let i = 0; i < pl.nR; i++) rot('DIMM_' + 'AB'[Math.floor(i / 2) % 2] + (i % 2 + 1), pl.uR + i * 0.0095, pl.vR + 0.0835, 9, true);
    rot('PCIEX16', U_SLOT + 0.045, pl.vS + 0.0082, 13); rot('ATX_PWR', pl.wu - 0.024, 0.12, 12, true);
    rot((it.marca || '') + ' ' + (it.linha || it.chipset || ''), pl.su, pl.sv + 0.0385, 17);
    rot(String(it.rotulo || it.id).split(' (')[0], Math.min(pl.wu - 0.05, 0.15), Math.min(pl.hv - 0.012, pl.vS + 0.105), 20);
    /* linha de isolação do áudio (canto de baixo, atrás) */
    c.strokeStyle = 'rgba(214,176,70,0.85)'; c.lineWidth = 2; c.beginPath(); c.moveTo(X(0.002), Y(pl.hv - 0.045)); c.lineTo(X(0.038), Y(pl.hv - 0.045)); c.lineTo(X(0.046), Y(pl.hv - 0.03)); c.lineTo(X(0.046), Y(pl.hv - 0.002)); c.stroke();
    t = new T.CanvasTexture(cv); t.anisotropy = 4; if ('colorSpace' in t) t.colorSpace = T.SRGBColorSpace || 'srgb'; t.userData = { compartilhado: true }; _tex.set(it.id, t); return t;
  }

  /** pinos dourados num bloco preto: cols × linhas no passo de 2,54 mm; `falta` = índice do pino ausente (chave) */
  function pinosEm(L, u, vv, cols, linhas, falta, jumper) {
    const cu = cols * PASSO, cv = linhas * PASSO;
    L.caixa(cu + 0.0008, cv + 0.0008, 0.0026 + 0.0013, u, vv, 0x141414);   /* base de plástico (2,5 mm) */
    for (let r = 0; r < linhas; r++) for (let k = 0; k < cols; k++) { if (r * cols + k === falta) continue; L.caixa(0.00064, 0.00064, 0.0062, u - cu / 2 + PASSO / 2 + k * PASSO, vv - cv / 2 + PASSO / 2 + r * PASSO, 0xd4af37, FACE + 0.002); }
    if (jumper) L.caixa(2 * PASSO + 0.0002, PASSO + 0.0004, 0.0052, u, vv, 0x1d4ed8, FACE + 0.0034);
  }
  /** porta SATA de pé: moldura oca + língua em "L" */
  function sataEm(L, u, vv) {
    const w = 0.0104, d = 0.0058, h = 0.0072, t = 0.0009;
    L.caixa(w, t, h, u, vv - d / 2 + t / 2, 0x1a1a1a); L.caixa(w, t, h, u, vv + d / 2 - t / 2, 0x1a1a1a); L.caixa(t, d - 2 * t + 0.0002, h, u - w / 2 + t / 2, vv, 0x1a1a1a); L.caixa(t, d - 2 * t + 0.0002, h, u + w / 2 - t / 2, vv, 0x1a1a1a);
    L.caixa(w - 0.0024, 0.0011, h - 0.0012, u, vv + 0.0004, 0x2a2a2a); L.caixa(0.0011, 0.0022, h - 0.0012, u - w / 2 + 0.0019, vv - 0.0004, 0x2a2a2a);   /* língua em L (a perna é a chave) */
    for (let k = 0; k < 7; k++) L.caixa(0.0006, 0.0003, h - 0.0016, u - 0.0036 + k * 0.00127 + 0.0006, vv - 0.0003, 0xd4af37);
  }

  /** Acrescenta os detalhes ao grupo `g` da placa-mãe (coordenadas do pc-3d.js: x = −n, y = −v, z = u). */
  function placa(T, mk, it, g) {
    if (!it || !g || g.userData.mb340) return; const pl = planoDe(it), L = Lote(T);
    pl.itens.forEach((o) => {
      const u = o.u, vv = o.v;
      if (o.tipo === 'pinos') pinosEm(L, u, vv, o.cols, 2, o.falta, false);
      else if (o.tipo === 'pinos1') pinosEm(L, u, vv, o.cols, 1, o.falta, o.jumper);
      else if (o.tipo === 'fan') { L.caixa(0.0112, 0.0030, 0.0026 + 0.0013, u, vv, 0xe9e6dc); L.caixa(0.0078, 0.0008, 0.0085, u - 0.0013, vv + 0.0014, 0xe9e6dc, FACE + 0.0004); for (let k = 0; k < 4; k++) L.caixa(0.00064, 0.00064, 0.0062, u - 0.00381 + k * PASSO, vv - 0.0002, 0xd4af37, FACE + 0.002); }
      else if (o.tipo === 'eps') { const w = 0.0182, d = 0.0102, h = 0.0098; L.caixa(w, d, h, u, vv, 0x18181a); for (let r = 0; r < 2; r++) for (let k = 0; k < 4; k++) L.caixa(0.0032, 0.0032, 0.0008, u - 0.0063 + k * 0.0042, vv - 0.0021 + r * 0.0042, 0x050505, N0 + h - 0.0006); L.caixa(0.0052, 0.0012, 0.0052, u, vv - d / 2 - 0.0004, 0x18181a, FACE + 0.0036); }
      else if (o.tipo === 'sata') sataEm(L, u, vv);
      else if (o.tipo === 'usb3') { const w = 0.0102, d = 0.0302, h = 0.0092, t = 0.0011; L.caixa(w, t, h, u, vv - d / 2 + t / 2, 0x1d4ed8); L.caixa(w, t, h, u, vv + d / 2 - t / 2, 0x1d4ed8); L.caixa(t, d - 2 * t + 0.0002, h, u - w / 2 + t / 2, vv, 0x1d4ed8); L.caixa(t, d - 2 * t + 0.0002, h, u + w / 2 - t / 2, vv, 0x1d4ed8); L.caixa(w - 0.002, d - 0.002, 0.0022, u, vv, 0x1e3a8a); L.caixa(0.0012, 0.0044, h + 0.0004, u + w / 2 + 0.0004, vv, 0x1d4ed8);
        for (let r = 0; r < 2; r++) for (let k = 0; k < 10; k++) { if (r === 1 && k === 9) continue; L.caixa(0.0005, 0.0005, 0.0058, u - 0.001 + r * 0.002, vv - 0.009 + k * 0.002, 0xd4af37, FACE + 0.0012); } }
      else if (o.tipo === 'usbc') { L.caixa(0.0082, 0.0142, 0.0062, u, vv, 0xb9bcc0); L.caixa(0.0042, 0.0102, 0.0008, u, vv, 0x0a0a0a, N0 + 0.0062 - 0.0006); }
      else if (o.tipo === 'indutor') { L.caixa(0.0068, 0.0068, 0.0046, u, vv, 0x2b2d31); L.caixa(0.0046, 0.0046, 0.0004, u, vv, 0x55585e, N0 + 0.0046 - 0.0002); }
      else if (o.tipo === 'cap') { L.cil(0.0025, 0.0085, u, vv, 0x9aa0a6); L.cil(0.0027, 0.0012, u, vv, 0x2b3a67, 0.006, 12); }
      else if (o.tipo === 'capOuro') { L.cil(0.0025, 0.0078, u, vv, 0xc9a23a); L.cil(0.0021, 0.0004, u, vv, 0x8c6d1f, N0 + 0.0078 - 0.0002, 12); }
      else if (o.tipo === 'moldura') { const a = 0.0302, t = 0.0022, h = 0.0052;   /* moldura do soquete (fora do quadrado de 55 mm) e alavanca */
        L.caixa(2 * a + t, t, h, o.su, o.sv - a, 0x9ea3a8); L.caixa(2 * a + t, t, h, o.su, o.sv + a, 0x9ea3a8); L.caixa(t, 2 * a - t - 0.0004, h, o.su - a, o.sv, 0x9ea3a8); L.caixa(t, 2 * a - t - 0.0004, h, o.su + a, o.sv, 0x9ea3a8);
        L.caixa(0.0014, 2 * a + 0.006, 0.0014, o.su + a + 0.0028, o.sv + 0.003, 0xc9ccd1, FACE + 0.0046); L.caixa(0.0052, 0.0014, 0.0014, o.su + a + 0.0047, o.sv + a + 0.0055, 0xc9ccd1, FACE + 0.0046); }
      else if (o.tipo === 'wifi') { const w = 0.022, d = 0.030; L.caixa(w, 0.0052, 0.0046, u, vv - d / 2 + 0.0026, 0x1a1a1a); L.caixa(w, d - 0.0045, 0.0009, u, vv + 0.0022, 0x14532d, FACE + 0.0022); L.caixa(0.0182, 0.0152, 0.0016, u, vv + 0.0005, 0xc3c7cc, FACE + 0.003); L.cil(0.0024, 0.0018, u, vv + d / 2 - 0.0022, 0xb9bcc0, FACE + 0.0004, 10); L.cil(0.0016, 0.0007, u, vv + d / 2 - 0.0022, 0x2b2b2b, FACE + 0.0031, 6);
        /* dois conectores MHF4 e os cabinhos coaxiais (preto e cinza) por cima do dissipador, até os conectores de antena (v = 10 mm) */
        [[-0.0052, 0x101010, 0.0205], [0.0052, 0x8b8f94, 0.0495]].forEach(([du, corC, uc]) => { L.cil(0.0011, 0.0012, u + du, vv + 0.0105, 0xd4af37, FACE + 0.003, 8); const nC = 0.0218 + (du > 0 ? 0.0013 : 0);   /* por cima das aletas do VRM (21,1 mm) */
          L.caixa(0.0011, 0.0011, nC - 0.004, u + du, vv + 0.0105, corC, FACE + 0.004); L.caixa(Math.abs(uc - (u + du)) + 0.0011, 0.0011, 0.0011, (uc + u + du) / 2, vv + 0.0105, corC, FACE + nC - 0.0011); L.caixa(0.0011, vv + 0.0105 - 0.0112, 0.0011, uc, (vv + 0.0105 + 0.0112) / 2, corC, FACE + nC - 0.0011); L.caixa(0.0011, 0.0011, Math.max(0.001, 0.0302 - (FACE + nC)), uc, 0.0112, corC, FACE + nC - 0.0004); }); }
      else if (o.tipo === 'lan') { L.caixa(0.0082, 0.0082, 0.0015, u, vv, 0x18181a); L.caixa(0.0032, 0.0032, 0.0003, u - 0.0016, vv - 0.0016, 0x9aa0a6, N0 + 0.0015 - 0.0001); }
      else if (o.tipo === 'cristal') { L.caixa(0.0112, 0.0046, 0.0034, u, vv, 0xc9ccd1); }
      else if (o.tipo === 'bateria') { L.cil(0.0111, 0.0016, u, vv, 0x1a1a1a, N0, 24); L.cil(0.01, 0.0032, u, vv, 0xd5d8dc, 0.0009, 28); L.caixa(0.0042, 0.0212, 0.0006, u, vv, 0xc3a23a, 0.0039); L.caixa(0.0222, 0.0018, 0.0052, u, vv - 0.0118, 0x1a1a1a); }
      else if (o.tipo === 'soic') { L.caixa(0.0052, 0.004, 0.0018, u, vv, 0x18181a); for (let k = 0; k < 4; k++) [-1, 1].forEach((s) => L.caixa(0.0004, 0.001, 0.0006, u - 0.0019 + k * 0.00127, vv + s * 0.0025, 0xc9ccd1)); }
      else if (o.tipo === 'qfp') { L.caixa(0.012, 0.012, 0.0016, u, vv, 0x18181a); [-1, 1].forEach((s) => { L.caixa(0.0112, 0.0009, 0.0006, u, vv + s * 0.0066, 0xb9bcc0); L.caixa(0.0009, 0.0112, 0.0006, u + s * 0.0066, vv, 0xb9bcc0); }); L.cil(0.0006, 0.0003, u - 0.0045, vv - 0.0045, 0x55585e, N0 + 0.0016 - 0.0001, 8); }
      else if (o.tipo === 'codec') { L.caixa(0.0058, 0.0058, 0.0012, u, vv, 0x18181a); }
      else if (o.tipo === 'led') { L.caixa(0.002, 0.0013, 0.0009, u, vv, [0xef4444, 0xf59e0b, 0xf8fafc, 0x22c55e][o.k]); }
      else if (o.tipo === 'trava16') { L.caixa(0.0052, 0.0092, 0.0102, u, o.vS, 0x23252a); L.caixa(0.0062, 0.0042, 0.0022, u + 0.0026, o.vS, 0x23252a, FACE + 0.0086); }
      else if (o.tipo === 'm2') { L.caixa(0.0056, 0.0222, 0.0042, u - 0.0034, vv, 0x18181a); L.caixa(0.0006, 0.0182, 0.0006, u - 0.0003, vv, 0xd4af37, FACE + 0.0012); [0.042, 0.06, 0.0822].forEach((d) => L.cil(0.0021, 0.0018 + 0.0013, u + d, vv, 0xb08d3c, N0, 6)); }
      else if (o.tipo === 'furo') { L.cil(0.0031, 0.0019, u, vv, 0xb9bcc0, FACE - 0.0004, 14); L.caixa(0.0036, 0.0007, 0.0003, u, vv, 0x44474c, FACE + 0.00145); L.caixa(0.0007, 0.0036, 0.0003, u, vv, 0x44474c, FACE + 0.00145); }
    });
    /* aletas nos dois dissipadores do VRM (por cima dos blocos de 16 mm: de 16,5 a 21 mm, 1 mm para dentro das bordas) */
    for (let k = 0; k < 9; k++) L.caixa(0.0016, 0.018, 0.0046, 0.019 + k * 0.0078, 0.03, 0x4a4f57, 0.0165);
    for (let k = 0; k < 9; k++) L.caixa(0.018, 0.0016, 0.0046, 0.025, 0.059 + k * 0.0078, 0x4a4f57, 0.0165);
    /* aletas baixas no dissipador do chipset (8 mm de altura; a etiqueta com a marca fica no meio, a 9,2 mm) */
    for (let k = 0; k < 6; k++) { if (k === 2 || k === 3) continue; L.caixa(0.046, 0.0022, 0.0019, pl.cu, pl.cv - 0.0205 + k * 0.0082, 0x3a3e45, 0.0085); }
    if (!L.vazio()) { const m = L.malha(mk); m.userData.mb340 = true; g.add(m); }
    /* serigrafia 0,2 mm acima da face da placa (e com polygonOffset, para nunca brigar com ela de longe) */
    const prova = mk(0x808080);
    if (!prova.wireframe) { const mat = new T.MeshLambertMaterial({ map: serigrafia(T, it, pl), emissive: 0x2c2c2c, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); const pm = new T.Mesh(new T.PlaneGeometry(pl.wu - 0.0006, pl.hv - 0.0006), mat); pm.rotation.y = -Math.PI / 2; pm.position.set(-(FACE + 0.0002), -pl.hv / 2, pl.wu / 2); pm.userData.mb340 = true; g.add(pm); }
    prova.dispose();
    g.userData.mb340 = { id: it.id };
  }
  /** nome do que há no ponto (u, v) da placa */
  function zonaEm(it, u, vv) { const pl = planoDe(it); let b = null; for (const z of pl.zonas) { if (u >= z.u0 - 0.002 && u <= z.u1 + 0.002 && vv >= z.v0 - 0.002 && vv <= z.v1 + 0.002) { const a = (z.u1 - z.u0) * (z.v1 - z.v0); if (!b || a < b.a) b = { z, a }; } } return b ? b.z : null; }

  // ─────────────────────────── ventoinha ───────────────────────────
  const _texAdesivo = {};
  function adesivo(T, r) {
    const mm = Math.round(r * 2000 / 10) * 10, k = String(mm); if (_texAdesivo[k]) return _texAdesivo[k];
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const c = cv.getContext('2d');
    c.fillStyle = '#d9dde2'; c.beginPath(); c.arc(64, 64, 63, 0, 7); c.fill(); c.strokeStyle = '#1f2937'; c.lineWidth = 3; c.beginPath(); c.arc(64, 64, 58, 0, 7); c.stroke();
    c.fillStyle = '#111827'; c.textAlign = 'center'; c.font = '700 20px Arial'; c.fillText('VENTUS', 64, 46); c.font = '600 13px Arial'; c.fillText(mm + ' mm · DC 12 V', 64, 68); c.fillText(mm >= 110 ? '0,25 A' : mm >= 85 ? '0,18 A' : '0,12 A', 64, 86); c.font = '600 10px Arial'; c.fillText('ROLAMENTO FLUIDO', 64, 102);
    const t = new T.CanvasTexture(cv); if ('colorSpace' in t) t.colorSpace = T.SRGBColorSpace || 'srgb'; t.userData = { compartilhado: true }; _texAdesivo[k] = t; return t;
  }
  /** Monta a ventoinha no grupo `g` (parte fixa) e no `rotor` (parte que gira). Eixo = z local. quadro = moldura quadrada de gabinete. */
  function ventoinha(T, mk, g, rotor, r, quadro) {
    const F = Lote(T), R = Lote(T), prof = Math.min(0.025, r * 0.42);
    /* fixo: aro, 4 hastes do motor, base do motor */
    F.juntar(new T.TorusGeometry(r * 0.965, r * 0.045, 6, 32), null, 0x1a1a1d);
    for (let i = 0; i < 4; i++) { const a = Math.PI / 4 + i * Math.PI / 2 + 0.22; F.bloco(r * 0.7, r * 0.05, r * 0.035, Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, -prof * 0.42, 0x1a1a1d, 0, 0, a); }
    F.juntar(new T.CylinderGeometry(r * 0.3, r * 0.3, r * 0.06, 20), F.mat(0, 0, -prof * 0.42, Math.PI / 2, 0, 0), 0x202024);
    if (quadro) {
      const a = r * 1.035, t = Math.max(0.002, r * 0.05);
      [-1, 1].forEach((sz) => { [-1, 1].forEach((s) => { F.bloco(2 * a, t, t, 0, s * (a - t / 2), sz * (prof / 2 - t / 2), 0x1c1c20); F.bloco(t, 2 * a - 2 * t - 0.0004, t, s * (a - t / 2), 0, sz * (prof / 2 - t / 2), 0x1c1c20); }); });
      [-1, 1].forEach((sx) => [-1, 1].forEach((sy) => { const cx = sx * (a - r * 0.105), cy = sy * (a - r * 0.105); F.bloco(r * 0.2, r * 0.2, prof - 2 * t - 0.0006, cx, cy, 0, 0x1c1c20); F.juntar(new T.CylinderGeometry(r * 0.036, r * 0.036, prof + 0.0006, 10), F.mat(cx, cy, 0, Math.PI / 2, 0, 0), 0x050505); }));
    }
    const mf = F.malha(mk); g.add(mf);
    /* rotor: cubo, eixo e 9 pás curvas com passo */
    R.juntar(new T.CylinderGeometry(r * 0.285, r * 0.285, prof * 0.62, 24), R.mat(0, 0, 0, Math.PI / 2, 0, 0), 0x2a2a2e);
    R.juntar(new T.CylinderGeometry(r * 0.05, r * 0.05, prof * 0.9, 8), R.mat(0, 0, -prof * 0.1, Math.PI / 2, 0, 0), 0x9aa0a6);
    const NP = 9, J = 6, r0 = r * 0.27, r1 = r * 0.9;
    for (let i = 0; i < NP; i++) {
      const base = i / NP * Math.PI * 2, P = [], I = [];
      for (let j = 0; j <= J; j++) { const f = j / J, rho = r0 + (r1 - r0) * f, varr = 0.42 * f * f + 0.1 * f, larg = (Math.PI * 2 / NP) * (0.92 - 0.2 * f), z = prof * 0.26 * (1 - 0.25 * f);
        const aL = base + varr + larg / 2, aT = base + varr - larg / 2; P.push(Math.cos(aL) * rho, Math.sin(aL) * rho, z, Math.cos(aT) * rho, Math.sin(aT) * rho, -z); }
      for (let j = 0; j < J; j++) { const a = j * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
      const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals(); R.juntar(geo, null, 0x34343a);
    }
    const mr = R.malha(mk, { side: T.DoubleSide }); rotor.add(mr);
    const prova = mk(0x808080);
    if (!prova.wireframe) { const ad = new T.Mesh(new T.CircleGeometry(r * 0.25, 24), new T.MeshLambertMaterial({ map: adesivo(T, r), emissive: 0x333333, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); ad.position.set(0, 0, prof * 0.31 + 0.0003); rotor.add(ad); }
    prova.dispose();
    return true;
  }

  // ─────────────────────────── tampa lateral de vidro: faixa serigrafada e 4 parafusos de dedo ───────────────────────────
  /** A tampa de vidro era só a lâmina. Agora tem a faixa preta serigrafada em volta (14 mm, esconde a borda do chassi) e os 4 parafusos
   *  de dedo recartilhados com arruela de borracha nos cantos. Tudo por FORA do vidro (que não escreve profundidade): não há briga de faces. */
  function tampaVidro(X) {
    const { T, mk, add, lay } = X, { L: Lg, A, P } = lay, B = Lote(T), x0 = -Lg / 2, h = A - 0.01, w = P - 0.01, f = 0.014;
    B.bloco(0.0006, f, w, x0 - 0.0005, 0.005 + f / 2, 0, 0x0b0c0e); B.bloco(0.0006, f, w, x0 - 0.0005, A - 0.005 - f / 2, 0, 0x0b0c0e);
    [-1, 1].forEach((sz) => B.bloco(0.0006, h - 2 * f - 0.0004, f, x0 - 0.0005, A / 2, sz * (w / 2 - f / 2), 0x0b0c0e));
    [[0.005 + 0.016, -1], [0.005 + 0.016, 1], [A - 0.005 - 0.016, -1], [A - 0.005 - 0.016, 1]].forEach(([y, sz]) => { const z = sz * (w / 2 - 0.016);
      B.juntar(new T.CylinderGeometry(0.0078, 0.0078, 0.0013, 20), B.mat(x0 - 0.00115, y, z, 0, 0, Math.PI / 2), 0x151515);            /* arruela de borracha */
      B.juntar(new T.CylinderGeometry(0.0064, 0.0064, 0.0052, 18), B.mat(x0 - 0.0042, y, z, 0, 0, Math.PI / 2), 0xa9aeb4);               /* cabeça */
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2; B.bloco(0.0048, 0.0011, 0.0009, x0 - 0.0042, y + Math.sin(a) * 0.0065, z + Math.cos(a) * 0.0065, 0x8b9096, a, 0, 0); }   /* recartilhado */
      B.bloco(0.0005, 0.0074, 0.0012, x0 - 0.00695, y, z, 0x3a3d42); B.bloco(0.0005, 0.0012, 0.0074, x0 - 0.00705, y, z, 0x3a3d42); });   /* fenda em cruz */
    const m = B.malha(mk); add(m, 'tampa');
  }

  // ─────────────────────────── "o que é isto?" na mira ───────────────────────────
  const NOME_FAM = { cpu: 'Processador', cooler: 'Cooler do processador', ram: 'Memória', gpu: 'Placa de vídeo', psu: 'Fonte', placaMae: 'Placa-mãe', m2: 'SSD M.2', sata: 'Disco (SATA)', nic: 'Placa de expansão', optico: 'Unidade óptica', espelho: 'Espelho do I/O', painelFrontal: 'Cabo do painel frontal (F_PANEL, USB, áudio)' };
  let _el = null, _tUlt = 0;
  function mostrar(view, titulo, sub) {
    const c = view && view._container; if (!c) return;
    if (!_el || !_el.isConnected) { _el = document.createElement('div'); _el.id = 'pc-oque340'; _el.style.cssText = 'position:absolute;left:50%;top:calc(50% + 26px);transform:translateX(-50%);z-index:30;pointer-events:none;background:rgba(15,23,42,.86);color:#f1f5f9;border:1px solid rgba(148,163,184,.5);border-radius:8px;padding:5px 10px;font-size:12.5px;line-height:1.35;text-align:center;max-width:min(420px,80vw)'; (c.querySelector('.view3d-wrap') || c).appendChild(_el); }
    const h = '🔎 <b>' + String(titulo).replace(/[&<>]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[x])) + '</b>' + (sub ? '<br><span style="opacity:.85">' + String(sub).replace(/[&<>]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[x])) + '</span>' : '');
    if (_el._h !== h) { _el.innerHTML = h; _el._h = h; } _el.style.display = ''; _tUlt = performance.now();
  }
  function esconder() { if (_el && _el.style.display !== 'none') _el.style.display = 'none'; }
  /** descreve o que a mira `m` (Interacao.mira) está tocando num PC: { titulo, sub } ou null */
  function oQueE(m, view) {
    if (!m || !m.malha || m.dist > 1.9 || !S() || !C()) return null;
    /* a mira geral só enxerga a carcaça; aqui o raio é testado contra TODAS as malhas do PC mirado (como faz o pegar/encaixar do PC) */
    const P3 = window.PCSim3D, obj0 = m.obj;
    if (view && P3 && P3.rtDe && obj0 && S().classeDe(obj0.tipo) === 'desktop') {
      const rt = P3.rtDe(obj0.id), eng = view._engine, T = eng && eng.THREE;
      if (rt && rt.grupo && T) { const raio = P3.raioDaView ? P3.raioDaView(view) : eng.centerRay(view._camera), rc = oQueE._rc || (oQueE._rc = new T.Raycaster()); rc.set(new T.Vector3(raio.origin.x, raio.origin.y, raio.origin.z), new T.Vector3(raio.dir.x, raio.dir.y, raio.dir.z).normalize()); rc.near = 0.02; rc.far = 1.9;
        const h = rc.intersectObject(rt.grupo, true).find((x) => { let q = x.object; while (q && q !== rt.grupo) { if (q.visible === false) return false; q = q.parent; } const mt = x.object.material; return !(mt && mt.transparent && mt.opacity < 0.5); });
        if (!h || h.distance > 1.6) return null; m = { malha: h.object, ponto: h.point, dist: h.distance, obj: obj0 }; }
    }
    if (m.dist > 1.6) return null;
    let n = m.malha, parte = null, grupoMb = null; while (n) { if (!parte && n.userData && n.userData.pcParte) parte = n.userData.pcParte; if (!grupoMb && n.userData && n.userData.mb340 && n.userData.mb340.id) grupoMb = n; n = n.parent; }
    if (!parte) return null; const obj = m.obj; if (!obj || S().classeDe(obj.tipo) !== 'desktop') return null;
    const pm = /^peca:([A-Za-z0-9]+):(\d+)$/.exec(parte);
    if (pm) {
      const fam = pm[1], slot = +pm[2]; let pecas = {}; try { pecas = S().dadosPC(obj).pecas || {}; } catch (e) { pecas = {}; }
      const bruto = pecas[fam], id = Array.isArray(bruto) ? bruto[slot] : bruto, cat = fam === 'm2' || fam === 'sata' ? 'armaz' : fam; let it = null; try { it = id ? C().get(cat, id) : null; } catch (e) { it = null; }
      if (fam === 'placaMae' && it) {
        const g = grupoMb || (m.malha.parent && m.malha.parent.userData && m.malha.parent.userData.mb340 ? m.malha.parent : null);
        if (g && m.ponto) { const p = g.worldToLocal(m.ponto.clone()), z = zonaEm(it, p.z, -p.y); if (z) return { titulo: 'Placa-mãe › ' + z.nome, sub: z.desc }; }
        return { titulo: 'Placa-mãe', sub: String(it.rotulo || '') };
      }
      const nome = NOME_FAM[fam] || fam, det = it ? String(it.rotulo || it.nome || id) : '';
      return { titulo: nome + (fam === 'ram' || fam === 'sata' || fam === 'm2' || fam === 'nic' ? ' ' + (slot + 1) : ''), sub: det };
    }
    const pp = /^porta:(.+)$/.exec(parte);
    if (pp) { let pt = null; try { pt = S().portas(obj).find((q) => q.id === pp[1]); } catch (e) { pt = null; } if (pt) return { titulo: 'Conector ' + String(pt.rotulo || pt.tipo || pp[1]), sub: pt.tipo && pt.rotulo && String(pt.rotulo).toLowerCase().indexOf(String(pt.tipo).toLowerCase()) < 0 ? 'tipo ' + pt.tipo : '' }; }
    if (/^tampaSlot:/.test(parte)) return { titulo: 'Tampa de slot', sub: 'fecha a abertura de uma placa de expansão que não está instalada' };
    if (parte === 'chavePsu') return { titulo: 'Chave da fonte', sub: 'I = ligada · O = desligada' };
    const fixas = { tampa: ['Tampa lateral', 'fecha o lado de acesso às peças; tire-a para mexer dentro'], tampaDir: ['Tampa lateral direita', 'fica atrás da bandeja da placa-mãe (passagem dos cabos)'], frente: ['Painel da frente', 'botões, portas USB e áudio; sai inteiro, preso por garras'], shroud: ['Cobertura da fonte', 'esconde a fonte e os cabos'] };
    if (fixas[parte]) return { titulo: fixas[parte][0], sub: fixas[parte][1] };
    return null;
  }
  function instalarMira() {
    const I = window.Interacao; if (!I || !I.registrar || instalarMira.feito) return !!instalarMira.feito; instalarMira.feito = true;
    /* não devolve ação (a tecla E continua com o pegar/encaixar do PC): só aproveita a mira que a dica do E já calcula 5 vezes por segundo */
    I.registrar({ id: 'pc-oque-340', prioridade: 0, alvo(m, view) { try { const r = oQueE(m, view); if (r) mostrar(view, r.titulo, r.sub); else esconder(); } catch (e) { /* ignora */ } return null; } });
    setInterval(() => { if (_el && _el.style.display !== 'none' && performance.now() - _tUlt > 650) esconder(); }, 320);
    return true;
  }
  if (!instalarMira()) document.addEventListener('DOMContentLoaded', () => { instalarMira(); setTimeout(instalarMira, 1500); });

  window.PCPlacaMae340 = { placa, plano: planoDe, zonaEm, ventoinha, tampaVidro, oQueE, Lote, _limpar() { _planos.clear(); } };
})();
