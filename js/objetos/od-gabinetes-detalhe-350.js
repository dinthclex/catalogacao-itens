/* =====================================================================================================================
 * js/objetos/od-gabinetes-detalhe-350.js — [350ª rodada] OS 4 MODELOS DO "GABINETE / CPU" DETALHADOS POR DENTRO E POR FORA
 * (window.GabinetesDetalhe350)
 *
 * Pedido literal: "Detalhe esses 4 modelos ('Torre corporativa — 15,4 × 29,2 × 32,4 cm', 'Compacto SFF (small form factor) — 9,5 × 29,2 ×
 * 29 cm', 'Mid-tower ATX gamer, lateral de vidro e ventoinhas RGB — 21 × 42 × 46 cm' e 'Mini PC — 11,7 × 11,2 × 5,4 cm'), conectores, placas
 * internas, cabos internos, tampas, furos, parafusos e rebites, painel frontal, sistemática de abertura (o pc mini é um pouco diferente,
 * pesquise sobre), chassi do gabinete, fonte, ventoinhas. [...] Os conectores que se projetam para trás do gabinete devem ter conexões reais
 * na placa mãe, tanto onboard quanto offboard. Cuide o z-fighting." + "Faça os detalhamentos sem deixar para uma próxima rodada."
 *
 * Causa (antes): os 4 modelos (js/objetos/od-escritorio.js) eram uma caixa maciça com a frente e uma textura de I/O colada atrás — sem
 * interior, sem tampa que abre; os "slots" de expansão estavam em pé (numa torre eles são tiras deitadas, empilhadas).
 *
 * O que faz (pesquisa: assets/pesquisas/gabinetes-escritorio-apps-tela-pc.md):
 *  • CHASSI oco de aço (laterais, topo, fundo, traseira com recortes de verdade), abas dobradas, rebites de montagem (cabeças abauladas) e
 *    parafusos Phillips (fonte, slots, ventoinha) e parafusos de dedo (tampa).
 *  • PLACA-MÃE na parede direita (componentes virados para a tampa da esquerda), com soquete + cooler, memórias nos slots, chipset, bateria
 *    CR2032, slot PCIe x16/x1, conector ATX de 24 pinos, EPS de 4/8 pinos, portas SATA e o conector do painel frontal.
 *  • CONECTORES TRASEIROS ONBOARD: cada um é um corpo de metal/plástico que SAI DA BORDA DA PLACA-MÃE e atravessa o espelho de I/O (USB-A 2.0
 *    preto e 3.x azul, RJ-45 com LEDs, VGA azul com parafusos, HDMI, DisplayPort, PS/2, áudio de 3 cores). OFFBOARD: placa no slot PCIe com o
 *    suporte (bracket) parafusado na traseira — placa de rede x1 (torre), placa de vídeo low-profile (SFF) e placa de vídeo de 2 slots com
 *    3 DP + 1 HDMI e cabo PCIe de 8 pinos (gamer). As aberturas são vãos (nada coplanar: tudo afastado ≥ 0,4 mm).
 *  • FONTE com grade de colmeia de furos reais (textura com recorte — alphaTest), ventoinha, entrada IEC C14 e chave; chicotes (24 pinos,
 *    EPS, SATA de força, PCIe) e cabo de dados SATA até o HD/SSD; cabos do painel frontal.
 *  • VENTOINHAS com pás que giram (traseira de 92 mm na torre, blower no SFF, 3 de 120 mm com anel RGB na frente + 1 atrás no gamer).
 *  • ABERTURA (E mirando a tampa, ou "abrir/fechar a tampa"): torre e SFF — a lateral esquerda corre para trás e sai (2 parafusos de dedo
 *    atrás); gamer — o vidro temperado gira na dobradiça de trás; MINI PC — como os NUC/mini PCs reais, abre POR BAIXO: o corpo levanta e
 *    vira para trás sobre a dobra traseira, deixando à mostra a placa (2 SODIMM e o SSD M.2) e a tampa de baixo fica na mesa com os 4 pés de
 *    borracha (os parafusos cativos ficam neles) e a baia de 2,5" com o cabo flat.
 *  • DESEMPENHO: o interior fica num grupo próprio, escondido enquanto a tampa está fechada (só o gamer, de vidro, mostra sempre).
 *  • [351ª] o gamer também: pelo vidro, o interior aparece só de perto (6 m), aberto ou de dentro; o MINI PC ganhou a tampa de cima (E abre).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.GabinetesDetalhe350 || !window.ObjDet || !ObjDet.REG) return;
  const PI = Math.PI;
  const EPS = 0.0004;   /* afastamento mínimo entre superfícies paralelas (sem z-fighting) */

  // ─────────────────────────── texturas ───────────────────────────
  /* chapa com furos de verdade (recorte por alphaTest): colmeia (fonte/ventoinha), furos redondos (respiro) ou fendas */
  function texFuros(K, chave, tipo, corFundo) {
    return K.textura('gab350_' + chave, (g, w, h) => {
      g.fillStyle = corFundo || '#2a2d31'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-out';
      if (tipo === 'colmeia') { const r = 5.2, dx = r * 1.85, dy = r * 1.6; for (let y = r, i = 0; y < h; y += dy, i++) for (let x = (i % 2 ? dx / 2 : 0) + r; x < w; x += dx) { g.beginPath(); for (let k = 0; k < 6; k++) { const a = PI / 6 + k * PI / 3; g.lineTo(x + Math.cos(a) * r * 0.82, y + Math.sin(a) * r * 0.82); } g.closePath(); g.fill(); } }
      else if (tipo === 'fendas') { for (let y = 6; y < h - 4; y += 10) g.fillRect(8, y, w - 16, 4.5); }
      else { for (let y = 4; y < h; y += 8) for (let x = ((y / 8) % 2 ? 8 : 4); x < w; x += 8) { g.beginPath(); g.arc(x, y, 2.4, 0, PI * 2); g.fill(); } }
    }, 128, 128, { alphaTest: 0.5, side: 2, roughness: 0.5, metalness: 0.45 });
  }
  /* grade circular de ventoinha (anéis + raios): recortada */
  function texGradeVent(K, chave, cor) {
    return K.textura('gab350_gv_' + chave, (g, w, h) => {
      g.fillStyle = cor || '#9aa0a6'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'destination-out';
      const cx = w / 2, cy = h / 2; for (let r = 12; r < w / 2 - 3; r += 9) { g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, r, 0, PI * 2); g.stroke(); }
      g.globalCompositeOperation = 'source-over'; g.strokeStyle = cor || '#9aa0a6'; g.lineWidth = 3; for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * w, cy + Math.sin(a) * w); g.stroke(); }
      g.fillStyle = cor || '#9aa0a6'; g.beginPath(); g.arc(cx, cy, 10, 0, PI * 2); g.fill();
    }, 128, 128, { alphaTest: 0.5, side: 2, roughness: 0.45, metalness: 0.6 });
  }
  function texPCB(K, cor) {   /* placa de circuito: verniz com trilhas e serigrafia (sem marcas) */
    const c = cor || '#1f3a2a';
    return K.textura('gab350_pcb_' + c, (g, w, h) => {
      g.fillStyle = c; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(160,190,150,0.28)'; g.lineWidth = 1.2;
      let s = 11; const rnd = () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
      for (let i = 0; i < 70; i++) { let x = rnd() * w, y = rnd() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { if (rnd() < 0.5) x += (rnd() - 0.5) * 60; else y += (rnd() - 0.5) * 60; g.lineTo(x, y); } g.stroke(); }
      g.fillStyle = 'rgba(235,235,225,0.55)'; for (let i = 0; i < 24; i++) g.fillRect(rnd() * w, rnd() * h, 6 + rnd() * 14, 2);
      g.fillStyle = 'rgba(210,180,90,0.7)'; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(rnd() * w, rnd() * h, 1.6, 0, PI * 2); g.fill(); }
    }, 256, 256, { roughness: 0.55, metalness: 0.1 });
  }

  // ─────────────────────────── peças pequenas ───────────────────────────
  /** parafuso de cabeça (Phillips) no eixo 'x' | 'y' | 'z'; s = sinal da face (+1 aponta para + do eixo) */
  function parafuso(P, K, x, y, z, eixo, s, r) {
    r = r || 0.0028; const hc = 0.0012, m = K.metal(0xc2c6cc, 0.3), f = K.plastico(0x2a2c30, 0.7), d = s * (hc / 2);
    if (eixo === 'z') { P.cilDeitado(r, hc, 'z', x, y, z + d, m, { seg: 12 }); P.caixa(r * 1.2, 0.0005, 0.0004, x, y, z + s * (hc + 0.0002), f); P.caixa(0.0005, r * 1.2, 0.0004, x, y, z + s * (hc + 0.0002), f); }
    else if (eixo === 'x') { P.cilDeitado(r, hc, 'x', x + d, y, z, m, { seg: 12 }); P.caixa(0.0004, r * 1.2, 0.0005, x + s * (hc + 0.0002), y, z, f); P.caixa(0.0004, 0.0005, r * 1.2, x + s * (hc + 0.0002), y, z, f); }
    else { P.cil(r, r, hc, x, y + d, z, m, { seg: 12 }); P.caixa(r * 1.2, 0.0004, 0.0005, x, y + s * (hc + 0.0002), z, f); P.caixa(0.0005, 0.0004, r * 1.2, x, y + s * (hc + 0.0002), z, f); }
  }
  /** parafuso de dedo (recartilhado), saliente na face z = s */
  function parafusoDedo(P, K, x, y, z, s) { const m = K.metal(0xb7bcc2, 0.35); P.cilDeitado(0.0052, 0.0045, 'z', x, y, z + s * 0.00225, m, { seg: 16 }); P.cilDeitado(0.0035, 0.0012, 'z', x, y, z + s * 0.0051, m, { seg: 12 }); }
  /** rebite (cabeça abaulada) na face 'x' | 'z' */
  function rebite(P, K, x, y, z, eixo, s) { const m = K.metal(0xaeb3b9, 0.35); if (eixo === 'z') P.esfera(0.0021, x, y, z, m, { seg: 10, segV: 5, thetaL: PI / 2, rx: s > 0 ? PI / 2 : -PI / 2 }); else P.esfera(0.0021, x, y, z, m, { seg: 10, segV: 5, thetaL: PI / 2, rz: s > 0 ? -PI / 2 : PI / 2 }); }

  /** CONECTOR TRASEIRO: casca (4 paredes + fundo) de zIn (dentro, na borda da placa) até zOut (para fora do espelho), com o miolo colorido.
   *  w × h no plano x/y; tipos: usb2, usb3, usbc, rj45, vga, hdmi, dp, ps2, audio (cor), dc (barril). */
  const DIM = { usb2: [0.0146, 0.0072], usb3: [0.0146, 0.0072], usbc: [0.0089, 0.0033], rj45: [0.0162, 0.0138], vga: [0.031, 0.0125], hdmi: [0.0152, 0.0062], dp: [0.0164, 0.006], ps2: [0.0135, 0.0135], audio: [0.0085, 0.0085], dc: [0.0095, 0.0095] };
  function conector(P, K, tp, x, y, zIn, zOut, cor) {
    const [w, h] = DIM[tp] || [0.012, 0.008], L = Math.abs(zOut - zIn), zc = (zIn + zOut) / 2, s = Math.sign(zOut - zIn) || -1, t = 0.0004;
    const casca = tp === 'vga' ? K.metal(0xb4b8bd, 0.35) : tp === 'audio' || tp === 'ps2' || tp === 'dc' ? K.plastico(cor || (tp === 'ps2' ? 0x7a4fa0 : 0x222326), 0.5) : K.metal(0xc9cdd2, 0.28);
    if (tp === 'audio' || tp === 'ps2' || tp === 'dc') {   /* redondos: corpo + furo escuro */
      P.caixa(w + 0.003, h + 0.003, L, x, y, zc, casca);
      P.cilDeitado(w / 2, 0.0005, 'z', x, y, zOut + s * 0.00026, K.plastico(cor || 0x2a2c30, 0.4), { seg: 16 });
      P.cilDeitado(tp === 'ps2' ? w * 0.3 : w * 0.22, 0.0006, 'z', x, y, zOut + s * 0.00056, K.plastico(0x050506), { seg: 12 });
      return;
    }
    P.caixa(w, t, L, x, y + h / 2 - t / 2, zc, casca); P.caixa(w, t, L, x, y - h / 2 + t / 2, zc, casca);
    P.caixa(t, h - 2 * t, L, x - w / 2 + t / 2, y, zc, casca); P.caixa(t, h - 2 * t, L, x + w / 2 - t / 2, y, zc, casca);
    P.caixa(w - 2 * t, h - 2 * t, 0.001, x, y, zIn - s * 0.0005, K.plastico(0x0b0b0c));   /* fundo (dentro) */
    const ins = tp === 'usb3' ? 0x2d63c8 : tp === 'vga' ? 0x2a4fae : 0x101112, prof = L * 0.6;
    if (tp === 'usb2' || tp === 'usb3') P.caixa(w * 0.72, h * 0.28, prof, x, y + h * 0.12, zOut - s * (prof / 2 + 0.0008), K.plastico(ins));   /* língua com os contatos */
    else if (tp === 'rj45') { P.caixa(w - 2 * t - 0.0005, h * 0.35, prof, x, y - h * 0.3, zOut - s * (prof / 2 + 0.0008), K.plastico(0x1a1b1d)); [-1, 1].forEach((k) => P.caixa(0.0028, 0.0018, 0.0006, x + k * (w / 2 - 0.0028), y + h / 2 - 0.0016, zOut + s * 0.0002, K.led(k < 0 ? 0x29d061 : 0xf5a524))); }
    else if (tp === 'vga') { P.caixa(w * 0.55, h * 0.62, prof, x, y, zOut - s * (prof / 2 + 0.0008), K.plastico(ins)); [-1, 1].forEach((k) => P.cilDeitado(0.0022, 0.004, 'z', x + k * (w / 2 + 0.0035), y, zOut + s * 0.0012, K.metal(0xc9cdd2, 0.3), { seg: 6 })); }
    else P.caixa(w * 0.62, h * 0.32, prof, x, y, zOut - s * (prof / 2 + 0.0008), K.plastico(ins));
  }
  /** ventoinha: moldura quadrada + cubo + pás que giram (sub com gira) — eixo 'z' (frente/trás) ou 'x' (lateral) */
  function ventoinha(P, K, lado, x, y, z, eixo, opc) {
    opc = opc || {}; const L = lado, esp = opc.esp || 0.025, mold = K.plastico(opc.corMold || 0x1b1c1f, 0.6), pa = K.plastico(opc.corPa || 0x232427, 0.5);
    const rot = eixo === 'x' ? { ry: PI / 2 } : eixo === 'y' ? { rx: -PI / 2 } : {};
    P.sub(x, y, z, rot, (Q) => {
      const b = L * 0.08; [[0, L / 2 - b / 2, L, b], [0, -L / 2 + b / 2, L, b], [L / 2 - b / 2, 0, b, L - 2 * b], [-L / 2 + b / 2, 0, b, L - 2 * b]].forEach(([cx, cy, w, h]) => Q.caixa(w, h, esp, cx, cy, 0, mold));
      Q.toro(L * 0.46, 0.0012, 0, 0, esp / 2 - 0.001, mold, { seg: 32 });
      if (opc.rgb) Q.toro(L * 0.44, 0.0022, 0, 0, esp / 2 - 0.002, K.emissor(opc.rgb, 1.5), { seg: 36 });
      Q.sub(0, 0, 0, { gira: { eixo: 'z', vel: opc.vel || 18 } }, (R) => {
        R.cilDeitado(L * 0.17, esp * 0.7, 'z', 0, 0, 0, pa, { seg: 20 });
        const n = opc.pas || 7; for (let k = 0; k < n; k++) { const a = k * 2 * PI / n; R.caixa(L * 0.27, 0.0012, esp * 0.55, Math.cos(a) * L * 0.3, Math.sin(a) * L * 0.3, 0, pa, { rz: a, ry: 0.45 }); }
      });
    });
  }
  /** pente de memória (DIMM/SODIMM) de pé na placa: comprimento c no eixo z, altura a saindo da placa (eixo -x) */
  function memoria(P, K, xb, y, z, c, a, rgb) {   /* DIMM em pé: comprimento c no eixo y (como numa torre), altura a para -x */
    P.caixa(0.0052, c + 0.012, 0.0062, xb - 0.0026, y, z, K.plastico(0x111214));                  /* slot (soquete preto) */
    P.caixa(a, c, 0.0013, xb - 0.0052 - a / 2, y, z, K.plastico(0x1d4d2b, 0.5));                   /* placa */
    P.caixa(a * 0.8, c * 0.96, 0.0032, xb - 0.0052 - a / 2 - a * 0.05, y, z, K.metal(rgb ? 0x2b2d31 : 0x6f757c, 0.4));   /* dissipador / chips */
    if (rgb) P.caixa(0.002, c * 0.96, 0.0034, xb - 0.0052 - a - 0.0012, y, z, K.emissor(rgb, 1.1));
  }
  /** chicote de cabos (vários fios lado a lado) entre os pontos */
  function chicote(P, K, pts, n, cor, r) { const mat = K.borracha(cor || 0x141416); r = r || 0.0011; for (let i = 0; i < n; i++) { const o = (i - (n - 1) / 2) * r * 2.1; P.tuboDobrado(pts.map((p, k) => [p[0], p[1] + (k === 0 || k === pts.length - 1 ? o : o * 0.8), p[2]]), r, mat, { cabo: 1, raio: 0.012 }); } }

  // ─────────────────────────── placa-mãe (na parede direita, componentes para -x) ───────────────────────────
  /** b = { xb (face da placa voltada para dentro), y0, y1, z0 (traseira), z1 (frente), slots: [y…] (centro de cada slot PCIe), ram: n, cooler: 'baixo'|'torre'|'blower', soquete:{y,z} } */
  /* [375ª J] "poder ir clicando nas peças do PC diretamente, laterais, peças internas e conexões": nos 4 modelos do "Gabinete / CPU" (Gabinete 9 a
     12) o interior era um grupo só, sem peças separadas: não havia o que tirar. Agora memórias, cooler, placas, discos, M.2 e fonte são partes
     próprias ('peca375:<id>'); as retiradas ficam em obj.pecasFora375 (js/pc/gabinete-mexer-375.js mostra a janela e faz o tirar/colocar). */
  const fora375 = (c, id) => !!(c && c.obj && c.obj.pecasFora375 && c.obj.pecasFora375[id]);
  const NADA375 = new Proxy({}, { get: () => () => NADA375 });   /* desenha em lugar nenhum: a conta das posições continua a mesma */
  function peca375(P, c, id, fn) { if (fora375(c, id)) return fn(NADA375); let r; P.sub(0, 0, 0, { parte: 'peca375:' + id }, (Q) => { r = fn(Q); }); return r; }
  const RAM375 = (n, cat) => Array.from({ length: n }, (_, i) => ({ id: 'ram' + i, fam: 'ram', cat: cat || 'ddr5_16_5600', rot: 'Memória ' + (i + 1) }));
  const PECAS375 = {
    torre_oem: [{ id: 'cooler', fam: 'cooler', cat: 'cl_torre_120', rot: 'Cooler do processador' }].concat(RAM375(2), [{ id: 'placa', fam: 'nic', cat: 'nic_1g', rot: 'Placa de rede (slot PCIe)' }, { id: 'disco', fam: 'sata', cat: 'hdd_1t_7200', rot: 'HD de 3,5"' }, { id: 'psu', fam: 'psu', cat: 'psu_650_bronze', rot: 'Fonte de alimentação' }]),
    sff: [{ id: 'cooler', fam: 'cooler', cat: 'cl_torre_120', rot: 'Cooler do processador' }].concat(RAM375(2), [{ id: 'placa', fam: 'gpu', cat: 'gpu_vx46', rot: 'Placa de vídeo low-profile' }, { id: 'disco', fam: 'sata', cat: 'ssd_sata_480', rot: 'SSD de 2,5"' }, { id: 'psu', fam: 'psu', cat: 'psu_650_bronze', rot: 'Fonte Flex ATX' }]),
    gamer_atx: [{ id: 'cooler', fam: 'cooler', cat: 'cl_torre_120', rot: 'Cooler do processador (torre)' }].concat(RAM375(4), [{ id: 'm2', fam: 'm2', cat: 'nvme_g4_1t', rot: 'SSD M.2' }, { id: 'placa', fam: 'gpu', cat: 'gpu_vx46', rot: 'Placa de vídeo' }]),
    mini_pc: RAM375(2, 'ddr5s_16_5600' /* [378ª] o que saía para a mão era um pente de 13 cm, maior que o slot: no mini PC é o SO-DIMM de 7 cm */).concat([{ id: 'm2', fam: 'm2', cat: 'nvme_g4_1t', rot: 'SSD M.2' }, { id: 'disco', fam: 'sata', cat: 'ssd_sata_480', rot: 'SSD de 2,5" (baia da tampa)' }]),
  };
  function placaMae(P, K, b) {
    const hb = b.y1 - b.y0, wb = b.z1 - b.z0, yc = (b.y0 + b.y1) / 2, zc = (b.z0 + b.z1) / 2;
    P.caixa(0.0016, hb, wb, b.xb + 0.0008, yc, zc, texPCB(K, b.cor));
    /* furos de fixação com os parafusos (standoffs atrás) */
    [[b.y1 - 0.008, b.z0 + 0.008], [b.y1 - 0.008, b.z1 - 0.008], [b.y0 + 0.008, b.z0 + 0.008], [b.y0 + 0.008, b.z1 - 0.008], [yc, zc]].forEach(([y, z]) => parafuso(P, K, b.xb - 0.0002, y, z, 'x', -1, 0.0026));
    /* soquete + cooler */
    const sy = b.soquete.y, sz = b.soquete.z;
    P.caixa(0.004, 0.044, 0.044, b.xb - 0.002, sy, sz, K.plastico(0x2b2c2f, 0.5));
    peca375(P, b.c, 'cooler', (P) => {
    if (b.cooler === 'torre') {
      for (let i = 0; i < 26; i++) P.caixa(0.11, 0.12, 0.0005, b.xb - 0.006 - 0.055, sy, sz - 0.026 + i * 0.002, K.metal(0xc0c4c9, 0.3));   /* aletas */
      [-0.012, -0.004, 0.004, 0.012].forEach((dy) => P.cilDeitado(0.003, 0.11, 'x', b.xb - 0.06, sy + dy, sz, K.metal(0xb87333, 0.3), { seg: 8 }));   /* heatpipes de cobre */
      ventoinha(P, K, 0.12, b.xb - 0.062, sy, sz - 0.042, 'z', { rgb: b.rgb ? 0xff2a6d : 0, esp: 0.025 });
    } else if (b.cooler === 'blower') {
      P.caixa(0.022, 0.07, 0.08, b.xb - 0.011 - 0.002, sy, sz, K.metal(0xb9bec4, 0.35)); P.caixa(0.0005, 0.062, 0.072, b.xb - 0.0245, sy, sz, K.plastico(0x1b1c1f));
      ventoinha(P, K, 0.06, b.xb - 0.03, sy, sz, 'x', { esp: 0.01, pas: 9 });
    } else {
      for (let i = 0; i < 18; i++) P.caixa(0.032, 0.0006, 0.07, b.xb - 0.004 - 0.016, sy - 0.034 + i * 0.004, sz, K.metal(0xb9bec4, 0.3));
      ventoinha(P, K, 0.07, b.xb - 0.041, sy, sz, 'x', { esp: 0.015 });
    }
    });
    /* memórias (atrás do soquete, lado da frente) */
    for (let i = 0; i < (b.ram || 2); i++) peca375(P, b.c, 'ram' + i, (P) => memoria(P, K, b.xb, sy, Math.min(b.z1 - 0.03 - ((b.ram || 2) - 1 - i) * 0.0085, sz + 0.045 + i * 0.0085), 0.133, 0.031, b.rgb ? [0x7a5cff, 0x05d9e8, 0xff2a6d, 0x5ab0ff][i % 4] : 0));
    /* ATX 24 pinos (borda da frente), EPS 8 pinos (canto de cima, atrás), chipset, bateria, SATA, painel frontal */
    P.caixa(0.012, 0.052, 0.009, b.xb - 0.006, sy - 0.01, b.z1 - 0.006, K.plastico(0xf2f2ee, 0.6));
    P.caixa(0.012, 0.019, 0.009, b.xb - 0.006, b.y1 - 0.009, b.z0 + 0.04, K.plastico(0xf2f2ee, 0.6));
    P.caixa(0.007, 0.032, 0.032, b.xb - 0.0035, b.y0 + Math.min(0.06, hb * 0.3), b.z1 - 0.05, K.metal(0x55595f, 0.4));
    P.cilDeitado(0.010, 0.0032, 'x', b.xb - 0.0016, b.y0 + 0.02, zc + 0.02, K.metal(0xd6d9dd, 0.25), { seg: 20 });
    for (let i = 0; i < 4; i++) P.caixa(0.007, 0.0065, 0.0095, b.xb - 0.0035, b.y0 + 0.012 + (i % 2) * 0.008, b.z1 - 0.008 - Math.floor(i / 2) * 0.011, K.plastico(0x1c1d20));
    P.caixa(0.008, 0.005, 0.02, b.xb - 0.004, b.y0 + 0.006, b.z1 - 0.04, K.plastico(0x1c1d20));
    /* capacitores da alimentação do processador (VRM) */
    for (let i = 0; i < 6; i++) P.cilDeitado(0.0035, 0.009, 'x', b.xb - 0.0045, sy + 0.032, sz - 0.03 + i * 0.009, K.metal(0x2b2d31, 0.4), { seg: 10 });
    /* slots PCIe */
    (b.slots || []).forEach((y, i) => P.caixa(0.008, 0.0072, i === 0 ? 0.089 : 0.025, b.xb - 0.004, y, b.z0 + 0.012 + (i === 0 ? 0.0445 : 0.0125) + 0.03, K.plastico(i === 0 ? 0x3a3d42 : 0x1c1d20)));
  }

  // ─────────────────────────── traseira (espelho de I/O, slots, fonte, ventoinha) ───────────────────────────
  /** parede traseira com recortes: retângulos vazados [x0,x1,y0,y1]; o resto vira chapa (faixas). */
  function paredeComVaos(P, mat, x0, x1, y0, y1, z, esp, vaos) {
    /* corta em faixas verticais pelos limites x dos vãos e preenche cada faixa nos trechos y que não são vão */
    const xs = [x0, x1]; vaos.forEach((v) => { xs.push(Math.max(x0, v[0]), Math.min(x1, v[1])); }); xs.sort((a, b) => a - b);
    for (let i = 0; i < xs.length - 1; i++) {
      const a = xs[i], bb = xs[i + 1]; if (bb - a < 1e-4) continue; const xm = (a + bb) / 2;
      const cortes = vaos.filter((v) => v[0] <= xm && v[1] >= xm).map((v) => [Math.max(y0, v[2]), Math.min(y1, v[3])]).sort((p, q) => p[0] - q[0]);
      let yy = y0; cortes.forEach(([c0, c1]) => { if (c0 - yy > 1e-4) P.caixa(bb - a, c0 - yy, esp, xm, (yy + c0) / 2, z, mat); yy = Math.max(yy, c1); });
      if (y1 - yy > 1e-4) P.caixa(bb - a, y1 - yy, esp, xm, (yy + y1) / 2, z, mat);
    }
  }
  function espelhoIO(P, K, x0, x1, y0, y1, z, s) {
    /* chapa do espelho de I/O (cinza, recuada 0,6 mm da traseira) com as bordas dobradas — os conectores passam por ela */
    const m = K.metal(0x9ea3a9, 0.35); P.caixa(x1 - x0, 0.0012, 0.004, (x0 + x1) / 2, y1 - 0.0006, z - s * 0.002, m); P.caixa(x1 - x0, 0.0012, 0.004, (x0 + x1) / 2, y0 + 0.0006, z - s * 0.002, m);
    P.caixa(0.0012, y1 - y0, 0.004, x0 + 0.0006, (y0 + y1) / 2, z - s * 0.002, m); P.caixa(0.0012, y1 - y0, 0.004, x1 - 0.0006, (y0 + y1) / 2, z - s * 0.002, m);
  }
  /** suporte (bracket) de placa offboard na traseira: tira deitada 0,12 m (ou low-profile 0,079 m) + parafuso no topo do lado da placa-mãe */
  function bracket(P, K, xPlaca, comp, y, z, s, conectores) {
    const m = K.metal(0xb4b8bd, 0.35), xc = xPlaca - comp / 2; P.caixa(comp, 0.0165, 0.0008, xc, y, z, m);
    P.caixa(0.012, 0.0165, 0.0008, xPlaca + 0.004, y, z + s * 0.0012, m); parafuso(P, K, xPlaca + 0.006, y, z + s * 0.0016, 'z', s);
    let x = xPlaca - 0.012; (conectores || []).forEach((tp) => { const w = (DIM[tp] || [0.012])[0]; conector(P, K, tp, x - w / 2, y, z - s * 0.012, z + s * 0.0016); x -= w + 0.004; });
  }
  function fonte(P, K, x, y, z, w, h, d, s, opc) {
    opc = opc || {}; const c = K.pintado(opc.cor || 0x2a2c30), zFace = z + s * d / 2;
    /* caixa da fonte (5 faces) + face traseira vazada (colmeia) + ventoinha atrás da grade, IEC C14 e chave */
    const e = 0.0008, zm = z - s * 0.001, dd = d - 0.002;   /* 4 paredes + frente (a traseira é a grade: dá para ver a ventoinha pelos furos) */
    P.caixa(w, e, dd, x, y + h / 2 - e / 2, zm, c); P.caixa(w, e, dd, x, y - h / 2 + e / 2, zm, c);
    P.caixa(e, h - 2 * e, dd, x - w / 2 + e / 2, y, zm, c); P.caixa(e, h - 2 * e, dd, x + w / 2 - e / 2, y, zm, c);
    P.caixa(w - 2 * e, h - 2 * e, e, x, y, zm - s * (dd / 2 - e / 2), c);
    const furos = texFuros(K, 'colmeia_fonte', 'colmeia', '#2a2c30');
    const xg = x - w * 0.18, wg = w * 0.6; P.plano(wg, h * 0.86, xg, y, zFace + s * 0.0006, furos, { ry: s > 0 ? 0 : PI });
    P.caixa(w - wg - 0.004, h * 0.86, 0.0012, x + w / 2 - (w - wg - 0.004) / 2 - 0.002, y, zFace - s * 0.0002, c);
    const xi = x + w / 2 - 0.022; P.caixa(0.026, 0.02, 0.012, xi, y + h * 0.18, zFace - s * 0.004, K.plastico(0x111111));   /* IEC C14 */
    P.caixa(0.019, 0.013, 0.003, xi, y + h * 0.18, zFace + s * 0.0021, K.plastico(0x0a0a0a)); [-0.006, 0, 0.006].forEach((dx, i) => P.caixa(0.0016, i === 1 ? 0.004 : 0.0052, 0.004, xi + dx, y + h * 0.18 + (i === 1 ? 0.003 : -0.001), zFace + s * 0.0024, K.metal(0xc9cdd2, 0.3)));
    P.caixa(0.012, 0.016, 0.004, xi, y - h * 0.22, zFace + s * 0.0021, K.plastico(0x111111)); P.caixa(0.008, 0.007, 0.002, xi, y - h * 0.22 + 0.003, zFace + s * 0.0042, K.plastico(0x1d1d1f));   /* chave I/O */
    [[x - w / 2 + 0.006, y + h / 2 - 0.006], [x + w / 2 - 0.006, y + h / 2 - 0.006], [x - w / 2 + 0.006, y - h / 2 + 0.006], [x + w / 2 - 0.006, y - h / 2 + 0.006]].forEach(([px, py]) => parafuso(P, K, px, py, zFace + s * 0.0006, 'z', s));
    if (!opc.semVent) ventoinha(P, K, Math.min(h, wg) * 0.92, xg, y, zFace - s * 0.016, 'z', { esp: 0.012, vel: 22 });
    return { saida: [x - w / 2 + 0.01, y + h / 2 - 0.01, z - s * d / 2] };   /* de onde saem os chicotes (lado de dentro) */
  }

  // ─────────────────────────── TORRE CORPORATIVA e SFF ───────────────────────────
  function gabOEM350(P, c, slim) {
    const { K, W, H, D, cor } = c, aco = K.pintado(cor || 0x2a2d31), galv = K.metal(0xb9bec4, 0.45), frente = K.plastico(0x1b1d20, 0.45), t = 0.0008;
    const pe = 0.012, yb = pe, yt = H, zt = -D / 2, zf = D / 2 - 0.016;   /* corpo de aço: de y=pe a H; frontal plástico de zf a D/2 */
    const yc = (yb + yt) / 2, hC = yt - yb;
    /* pés */
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => P.cil(0.012, 0.014, pe, sx * (W / 2 - 0.02), pe / 2, sz * (D / 2 - 0.03), K.borracha(), { seg: 10 }));
    /* chassi: parede direita (lado da placa), topo, fundo, parede interna da frente; abas dobradas e rebites */
    P.caixa(t, hC, zf - zt, W / 2 - t / 2, yc, (zt + zf) / 2, aco, { tinta: true });
    P.caixa(W - 2 * t, t, zf - zt, 0, yt - t / 2, (zt + zf) / 2, aco, { tinta: true });
    P.caixa(W - 2 * t, t, zf - zt, 0, yb + t / 2, (zt + zf) / 2, aco, { tinta: true });
    P.caixa(W - 2 * t, hC - 2 * t, t, 0, yc, zf - t / 2, galv);
    [[0, yt - t - 0.004], [0, yb + t + 0.004]].forEach(([, y]) => P.caixa(0.008, t, zf - zt - 0.01, -W / 2 + 0.004 + t, y, (zt + zf) / 2, galv));   /* abas onde a tampa encaixa */
    for (let i = 0; i < 5; i++) { const z = zt + 0.02 + i * (zf - zt - 0.04) / 4; rebite(P, K, -W / 2 + 0.006, yt - t - 0.0048, z, 'x', -1); rebite(P, K, -W / 2 + 0.006, yb + t + 0.0048, z, 'x', -1); }
    /* frontal de plástico (respiro, botão com LED, USB, áudio, bandeja de mídia) — como antes, afastado da chapa */
    P.caixa(W + 0.002, hC - 0.004, D / 2 - zf - 0.001, 0, yc, (zf + D / 2) / 2 + 0.0005, frente, { r: 0.005 });
    const gr = texFuros(K, 'frente_oem', 'redondo', '#202226');
    P.plano(W * 0.72, hC * 0.48, 0, yb + hC * 0.32, D / 2 + 0.0006, gr);
    const ybt = H - 0.035, xb = W * (slim ? 0 : 0.22);
    P.cilDeitado(0.009, 0.004, 'z', xb, ybt, D / 2 + 0.002, K.metal(0xc9cdd2, 0.3)); P.toro(0.0102, 0.0011, xb, ybt, D / 2 + 0.0012, K.led(0xffffff), { seg: 20 });
    const xu = -W * 0.18, yu = ybt - (slim ? 0.03 : 0);
    [-0.012, 0.012].forEach((dy) => conector(P, K, dy < 0 ? 'usb2' : 'usb3', xu, yu + dy, D / 2 - 0.01, D / 2 + 0.0025));
    conector(P, K, 'audio', xu + 0.02, yu - 0.035, D / 2 - 0.008, D / 2 + 0.0012, 0x2a2c30);
    if (!slim) { P.caixa(W * 0.75, 0.012, 0.0012, 0, H - 0.075, D / 2 + 0.0006, K.plastico(0x141518)); P.caixa(W * 0.7, 0.0015, 0.0012, 0, H - 0.075, D / 2 + 0.0018, K.plastico(0x050505)); }
    /* placa do painel frontal (atrás do frontal) e o cabo dela até a placa-mãe */
    P.caixa(0.04, 0.045, 0.0016, xu + 0.008, yu - 0.01, zf - t - 0.0012, texPCB(K, '#1d2f45'));

    /* geometria interna (comum aos dois) */
    const xb0 = W / 2 - t - 0.0062;   /* face da placa-mãe voltada para dentro (6 mm de espaçadores) */
    const psu = slim ? { w: 0.0815, h: 0.0405, d: 0.15 } : { w: 0.125, h: 0.0635, d: 0.1 };
    const yPsu = yb + t + psu.h / 2 + 0.001, xPsu = W / 2 - t - psu.w / 2 - 0.002, zPsu = zt + t + psu.d / 2 + 0.0015;
    const mb = { xb: xb0, y0: yb + t + psu.h + 0.008, y1: yt - t - 0.006, z0: zt + t + 0.006, z1: Math.min(zf - 0.03, zt + t + 0.006 + (slim ? 0.19 : 0.215)) };
    const ioX1 = xb0 - 0.0006, ioX0 = ioX1 - 0.044, ioY1 = mb.y1 - 0.006, ioY0 = ioY1 - (slim ? 0.118 : 0.135);
    const nSlots = slim ? 2 : 3, slotY = []; for (let i = 0; i < nSlots; i++) slotY.push(ioY0 - 0.016 - i * 0.0203);
    const compSlot = slim ? 0.079 : 0.112;
    const vent = slim ? null : { x: ioX0 - 0.052, y: ioY1 - 0.048, L: 0.092 };

    /* TRASEIRA de aço com vãos: espelho de I/O, faixa dos slots, fonte, ventoinha */
    const vaos = [[ioX0, ioX1, ioY0, ioY1], [xb0 - compSlot - 0.002, xb0 + 0.006, slotY[nSlots - 1] - 0.0095, slotY[0] + 0.0095], [xPsu - psu.w / 2, xPsu + psu.w / 2, yPsu - psu.h / 2, yPsu + psu.h / 2]];
    if (vent) vaos.push([vent.x - vent.L / 2, vent.x + vent.L / 2, vent.y - vent.L / 2, vent.y + vent.L / 2]);
    paredeComVaos(P, aco, -W / 2 + t, W / 2 - t, yb + t, yt - t, zt + t / 2, t, vaos);
    espelhoIO(P, K, ioX0, ioX1, ioY0, ioY1, zt + t, -1);
    /* conectores ONBOARD: saem da borda da placa-mãe (z = mb.z0) e passam 1,6 mm para fora da traseira */
    const zIn = mb.z0 + 0.004, zOut = zt - 0.0016, cx = (ioX0 + ioX1) / 2; let y = ioY1 - 0.012;
    conector(P, K, 'ps2', cx - 0.01, y, zIn, zOut); y -= 0.019;
    conector(P, K, 'usb2', cx, y + 0.004, zIn, zOut); conector(P, K, 'usb2', cx, y - 0.0045, zIn, zOut); y -= 0.02;
    conector(P, K, 'vga', cx, y, zIn, zOut); y -= 0.017;
    conector(P, K, slim ? 'dp' : 'hdmi', cx, y, zIn, zOut); y -= 0.012;
    if (!slim) { conector(P, K, 'dp', cx, y, zIn, zOut); y -= 0.016; }
    conector(P, K, 'rj45', cx, y, zIn, zOut); conector(P, K, 'usb3', cx, y - 0.0135, zIn, zOut); conector(P, K, 'usb3', cx, y - 0.0225, zIn, zOut); y -= 0.038;
    if (y - 0.012 > ioY0) [0x5aa7e6, 0x3cb371, 0xe8a0c8].forEach((cc, i) => conector(P, K, 'audio', cx - 0.012 + i * 0.012, y - 0.004, zIn, zOut, cc));
    /* slots: tampas (as livres) e o bracket da placa OFFBOARD no 1º (rede x1 na torre; vídeo low-profile no SFF) */
    slotY.forEach((sy, i) => {
      if (i === 0) bracket(P, K, xb0, compSlot, sy, zt - 0.0006, -1, slim ? ['dp', 'hdmi'] : ['rj45']);
      else { P.caixa(compSlot, 0.0165, 0.0008, xb0 - compSlot / 2, sy, zt - 0.0006, galv); for (let k = 0; k < 5; k++) P.caixa(compSlot * 0.12, 0.0025, 0.001, xb0 - compSlot * (0.25 + k * 0.12), sy, zt - 0.0011, K.plastico(0x050506)); parafuso(P, K, xb0 + 0.004, sy, zt - 0.0011, 'z', -1); }
    });
    /* ventoinha traseira de 92 mm atrás da grade com furos de verdade e 4 parafusos */
    if (vent) { P.plano(vent.L, vent.L, vent.x, vent.y, zt - 0.0006, texGradeVent(K, 'oem92', '#2a2d31'), { ry: PI }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, bb]) => parafuso(P, K, vent.x + a * vent.L * 0.41, vent.y + bb * vent.L * 0.41, zt - 0.0008, 'z', -1)); }
    /* fonte (a face traseira fica no plano da traseira, 1 mm para fora) */
    const F = peca375(P, c, 'psu', (P) => fonte(P, K, xPsu, yPsu, zPsu - 0.0005, psu.w, psu.h, psu.d, -1));
    /* parafusos de dedo da tampa (na aba traseira esquerda) */
    [yt - 0.04, yb + 0.06].forEach((yy) => { P.caixa(0.012, 0.016, t, -W / 2 + 0.006, yy, zt - t / 2 - EPS, aco); parafusoDedo(P, K, -W / 2 + 0.006, yy, zt - t - EPS, -1); });

    /* INTERIOR (grupo próprio: só aparece com a tampa aberta) */
    P.sub(0, 0, 0, { parte: 'interior350' }, (Q) => {
      Q.userData350 = true;
      const QF = fora375(c, 'psu') ? NADA375 : Q, QD = fora375(c, 'disco') ? NADA375 : Q;   /* sem a fonte/o disco, os chicotes dele também saem */
      placaMae(Q, K, Object.assign({}, mb, { c, slots: slotY, ram: 2, cooler: slim ? 'blower' : 'baixo', soquete: { y: (mb.y0 + mb.y1) / 2 + 0.01, z: mb.z0 + (mb.z1 - mb.z0) * 0.45 } }));
      /* placa OFFBOARD no 1º slot, encaixada (PCB deitado, da placa-mãe até o bracket) */
      const yS = slotY[0], pcbL = slim ? 0.12 : 0.1;
      peca375(Q, c, 'placa', (Q) => {
      Q.caixa(compSlot - 0.012, 0.0016, pcbL, xb0 - 0.006 - (compSlot - 0.012) / 2, yS + 0.0035, zt + t + 0.006 + pcbL / 2, texPCB(K, '#123b2a'));
      Q.caixa(0.006, 0.0016, pcbL * 0.6, xb0 - 0.003, yS + 0.0035, zt + 0.045 + 0.02, K.metal(0xd6b25e, 0.3));   /* dentes de contato no slot */
      if (slim) { Q.caixa(0.05, 0.012, 0.07, xb0 - 0.035, yS - 0.0035, zt + 0.06, K.metal(0x2b2d31, 0.4)); ventoinha(Q, K, 0.04, xb0 - 0.04, yS - 0.012, zt + 0.06, 'x', { esp: 0.008 }); }
      });
      /* armazenamento: HD 3,5" na baia (torre) ou SSD 2,5" no suporte (SFF), cabos SATA de dados (vermelho) e força */
      const hd = slim ? { w: 0.0698, h: 0.007, d: 0.1 } : { w: 0.1016, h: 0.0261, d: 0.147 };
      const xHd = slim ? -W / 2 + t + 0.004 + hd.w / 2 : -W / 2 + t + 0.004 + hd.w / 2, yHd = slim ? yb + hC * 0.42 : yPsu + 0.002, zHd = zf - t - 0.004 - hd.d / 2;
      [-1, 1].forEach((a) => Q.caixa(0.0008, hd.h + 0.012, hd.d, xHd + a * (hd.w / 2 + 0.0034), yHd, zHd, galv)); Q.caixa(hd.w + 0.0076, 0.0008, hd.d, xHd, yHd - hd.h / 2 - 0.0064, zHd, galv);   /* baia (gaiola) */
      peca375(Q, c, 'disco', (Q) => { Q.caixa(hd.w, hd.h, hd.d - 0.004, xHd, yHd, zHd, K.metal(slim ? 0x2b2d31 : 0xa8adb2, 0.35)); });
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, bb]) => parafuso(Q, K, xHd + a * (hd.w / 2 + 0.0031), yHd, zHd + bb * hd.d * 0.3, 'x', a));
      const sataHd = [xHd + hd.w * 0.25, yHd, zHd - hd.d / 2 - 0.002], sataMb = [mb.xb - 0.006, mb.y0 + 0.016, mb.z1 - 0.008];
      QD.tuboDobrado([sataHd, [sataHd[0], sataHd[1] + 0.02, sataHd[2] - 0.02], [sataMb[0] - 0.02, sataMb[1], sataMb[2] + 0.01], sataMb], 0.0018, K.borracha(0xb3262e), { cabo: 1, raio: 0.01 });
      /* chicotes da fonte: 24 pinos até o conector da borda da frente, EPS até o canto de cima, SATA de força até o disco */
      const s0 = F.saida, a24 = [mb.xb - 0.012, (mb.y0 + mb.y1) / 2 - 0.01 + 0.0, mb.z1 - 0.006];
      chicote(QF, K, [[s0[0], s0[1], s0[2] + 0.02], [s0[0] - 0.01, s0[1] + 0.02, mb.z1 + 0.012], [a24[0] - 0.02, a24[1] - 0.02, mb.z1 + 0.012], a24], 4, 0x141416, 0.0016);
      chicote(QF, K, [[s0[0] - 0.006, s0[1], s0[2] + 0.02], [-W / 2 + 0.02, s0[1] + 0.03, zt + 0.03], [-W / 2 + 0.02, mb.y1 - 0.012, zt + 0.03], [mb.xb - 0.012, mb.y1 - 0.009, mb.z0 + 0.04]], 2, 0x141416, 0.0014);
      (QF === NADA375 ? QF : QD).tuboDobrado([[s0[0] - 0.012, s0[1], s0[2] + 0.02], [xHd, yHd + hd.h / 2 + 0.01, zHd - hd.d / 2 - 0.012], [xHd - hd.w * 0.2, yHd, zHd - hd.d / 2 - 0.002]], 0.0016, K.borracha(0xe6c534), { cabo: 1, raio: 0.012 });
      /* cabo do painel frontal (fios finos) até o conector do canto */
      chicote(Q, K, [[xu + 0.008, yu - 0.03, zf - 0.004], [xu, mb.y0 + 0.01, zf - 0.02], [mb.xb - 0.012, mb.y0 + 0.006, mb.z1 - 0.04]], 3, 0x2a2c30, 0.0008);
      if (vent) ventoinha(Q, K, vent.L * 0.98, vent.x, vent.y, zt + t + 0.013, 'z', { esp: 0.025, vel: 20 });
    });

    /* TAMPA LATERAL ESQUERDA (removível): corre 3 cm para trás e sai — E abre/fecha */
    P.sub(0, 0, 0, { movel: { chave: 'lateral350', tipo: 'gaveta', curso: [-0.035, 0, -(D * 0.92)], dur: 0.8, rotulos: ['abrir a tampa lateral', 'fechar a tampa lateral'] } }, (Q) => {
      /* chapa com o vão do duto do processador (furos de verdade) */
      const zA = zt - 0.001, zB = zf + 0.001, yh = (mb.y0 + mb.y1) / 2 + 0.01, zh = mb.z0 + (mb.z1 - mb.z0) * 0.45, hh = 0.035, x0 = -W / 2 + t / 2;
      Q.caixa(t, yt - (yh + hh), zB - zA, x0, (yt + yh + hh) / 2, (zA + zB) / 2, aco, { tinta: true }); Q.caixa(t, (yh - hh) - yb, zB - zA, x0, (yb + yh - hh) / 2, (zA + zB) / 2, aco, { tinta: true });
      Q.caixa(t, 2 * hh, (zh - hh) - zA, x0, yh, (zA + zh - hh) / 2, aco, { tinta: true }); Q.caixa(t, 2 * hh, zB - (zh + hh), x0, yh, (zh + hh + zB) / 2, aco, { tinta: true });
      Q.plano(2 * hh, 2 * hh, x0, yh, zh, texFuros(K, 'furos_lat', 'redondo', '#2a2d31'), { ry: -PI / 2 });
      Q.caixa(0.0012, 0.03, 0.004, -W / 2 - 0.0006 - EPS, yc, zt + 0.004, K.plastico(0x1b1d20));   /* puxador */
    });
  }

  // ─────────────────────────── GAMER ATX (vidro) ───────────────────────────
  function gabGamer350(P, c) {
    const { K, W, H, D, cor } = c, aco = K.pintado(cor || 0x111214), t = 0.001, pe = 0.025, yb = pe, yt = H, zt = -D / 2, zf = D / 2, hC = yt - yb, yc = (yb + yt) / 2;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => P.caixa(0.04, pe, 0.06, sx * (W / 2 - 0.03), pe / 2, sz * (D / 2 - 0.05), K.borracha()));
    /* chassi: lado direito, fundo, topo com tela de filtro, frente em tela metálica (furos de verdade), traseira com vãos */
    P.caixa(t, hC, D, W / 2 - t / 2, yc, 0, aco, { tinta: true });
    P.caixa(W - 2 * t, t, D, 0, yb + t / 2, 0, aco, { tinta: true });
    const tela = texFuros(K, 'malha_gamer350', 'redondo', '#16171a');
    P.caixa(W - 2 * t, t, D * 0.25, 0, yt - t / 2, zt + D * 0.125, aco, { tinta: true }); P.caixa(W - 2 * t, t, D * 0.15, 0, yt - t / 2, zf - D * 0.075, aco, { tinta: true });
    P.plano(W - 2 * t, D * 0.6, 0, yt - t / 2, zt + D * 0.25 + D * 0.3, tela, { rx: -PI / 2 });
    P.plano(W - 0.016, hC - 0.02, 0, yc, zf - 0.0006, tela);
    P.caixa(0.008, hC, 0.004, -W / 2 + 0.004, yc, zf - 0.002, aco); P.caixa(0.008, hC, 0.004, W / 2 - 0.004, yc, zf - 0.002, aco);
    P.caixa(W, 0.008, 0.004, 0, yt - 0.004, zf - 0.002, aco); P.caixa(W, 0.008, 0.004, 0, yb + 0.004, zf - 0.002, aco);
    /* botões do topo (força, reset, USB-C, 2 USB-A) */
    P.cilDeitado(0.008, 0.003, 'y', 0, yt + 0.0015, zf - 0.04, K.metal(0xc9cdd2, 0.3)); P.toro(0.0088, 0.0009, 0, yt + 0.0009, zf - 0.04, K.emissor(0x05d9e8, 1.2), { rx: PI / 2 });
    [['usb3', -0.05], ['usb3', -0.03], ['usbc', 0.03]].forEach(([tp, x]) => { const d = DIM[tp]; P.caixa(d[0], 0.0006, d[1], x, yt + 0.0003, zf - 0.04, K.plastico(tp === 'usb3' ? 0x2d63c8 : 0x0b0b0c)); });
    /* placa-mãe ATX na bandeja (2,5 cm de espaço para cabos atrás), furos de passagem com borracha */
    const tray = W / 2 - 0.025; P.caixa(t, hC - 0.1, D - 0.06, tray + t / 2, yc + 0.045, -0.01, aco, { tinta: true });
    const mb = { xb: tray - 0.0062, y0: yt - 0.015 - 0.305, y1: yt - 0.015, z0: zt + 0.015, z1: zt + 0.015 + 0.244, rgb: true, cor: '#16181c' };
    [0.06, 0.15, 0.24].forEach((dy) => P.caixa(0.002, 0.03, 0.012, tray - 0.0004 - EPS, yb + 0.12 + dy, mb.z1 + 0.025, K.borracha(0x0c0c0d)));
    const ioX1 = tray - 0.0006, ioX0 = ioX1 - 0.044, ioY1 = mb.y1 - 0.008, ioY0 = ioY1 - 0.159;
    const slotY = []; for (let i = 0; i < 7; i++) slotY.push(ioY0 - 0.02 - i * 0.0203);
    const ventT = { x: ioX0 - 0.075, y: ioY1 - 0.06, L: 0.12 };
    const psu = { w: 0.15, h: 0.086, d: 0.14 }, xPsu = 0, yPsu = yb + t + psu.h / 2 + 0.002, zPsu = zt + psu.d / 2 + 0.0015;
    paredeComVaos(P, aco, -W / 2 + t, W / 2 - t, yb + t, yt - t, zt + t / 2, t, [[ioX0, ioX1, ioY0, ioY1], [tray - 0.125, tray + 0.006, slotY[6] - 0.01, slotY[0] + 0.01], [ventT.x - ventT.L / 2, ventT.x + ventT.L / 2, ventT.y - ventT.L / 2, ventT.y + ventT.L / 2], [xPsu - psu.w / 2, xPsu + psu.w / 2, yPsu - psu.h / 2, yPsu + psu.h / 2]]);
    espelhoIO(P, K, ioX0, ioX1, ioY0, ioY1, zt + t, -1);
    const zIn = mb.z0 + 0.004, zOut = zt - 0.0016, cx = (ioX0 + ioX1) / 2; let y = ioY1 - 0.01;
    for (let i = 0; i < 2; i++) { conector(P, K, 'usb2', cx, y, zIn, zOut); y -= 0.009; }
    conector(P, K, 'hdmi', cx, y - 0.003, zIn, zOut); y -= 0.015; conector(P, K, 'dp', cx, y, zIn, zOut); y -= 0.014;
    for (let i = 0; i < 4; i++) { conector(P, K, 'usb3', cx, y, zIn, zOut); y -= 0.0095; }
    conector(P, K, 'usbc', cx - 0.01, y, zIn, zOut); y -= 0.012;
    conector(P, K, 'rj45', cx, y - 0.004, zIn, zOut); y -= 0.022;
    [0x5aa7e6, 0x3cb371, 0xe8a0c8].forEach((cc, i) => conector(P, K, 'audio', cx - 0.012 + i * 0.012, y - 0.004, zIn, zOut, cc));
    /* slots: a placa de vídeo usa o 2º e o 3º (2 slots), as outras com tampa vazada */
    slotY.forEach((sy, i) => { if (i === 1) bracket(P, K, tray, 0.12, sy, zt - 0.0006, -1, ['dp', 'dp', 'dp', 'hdmi']); else if (i === 2) { P.caixa(0.12, 0.0165, 0.0008, tray - 0.06, sy, zt - 0.0006, K.metal(0xb4b8bd, 0.35)); for (let k = 0; k < 8; k++) P.caixa(0.008, 0.012, 0.001, tray - 0.012 - k * 0.013, sy, zt - 0.0011, K.plastico(0x050506)); parafuso(P, K, tray + 0.004, sy, zt - 0.0011, 'z', -1); } else { P.caixa(0.12, 0.0165, 0.0008, tray - 0.06, sy, zt - 0.0006, aco); parafuso(P, K, tray + 0.004, sy, zt - 0.0011, 'z', -1); } });
    P.plano(ventT.L, ventT.L, ventT.x, ventT.y, zt - 0.0006, texGradeVent(K, 'g120', '#111214'), { ry: PI });
    const F = fonte(P, K, xPsu, yPsu, zPsu - 0.0005, psu.w, psu.h, psu.d, -1, { semVent: true });
    P.plano(psu.w * 0.8, psu.d * 0.8, xPsu, yb + t + 0.0004 + EPS, zPsu, texFuros(K, 'filtro_baixo', 'redondo', '#111214'), { rx: -PI / 2 });   /* filtro de pó embaixo da fonte (entrada) */
    /* túnel da fonte (shroud) */
    P.caixa(W - 0.012, t, D - 0.02, 0, yb + 0.115, 0, aco, { tinta: true }); P.caixa(W - 0.012, 0.09, t, 0, yb + 0.07, zf - 0.03, aco);
    /* [351ª] limitação da 350ª "interior do gamer sempre visível": o interior agora é um grupo próprio (como nos outros gabinetes) — visível
       pelo vidro só de perto (até 6 m), com o vidro aberto ou de dentro; de longe, só o vidro escuro e o chassi */
    P.sub(0, 0, 0, { parte: 'interior350' }, (P) => {
    placaMae(P, K, Object.assign({}, mb, { c, slots: [slotY[1], slotY[3], slotY[5]], ram: 4, cooler: 'torre', soquete: { y: mb.y1 - 0.075, z: mb.z0 + 0.09 } }));
    peca375(P, c, 'm2', (P) => { P.caixa(0.016, 0.0016, 0.03, mb.xb - 0.006, slotY[0] + 0.008, mb.z0 + 0.12, K.metal(0x55595f, 0.4)); });   /* SSD M.2 sob o dissipador */
    /* placa de vídeo OFFBOARD de 2 slots: PCB no slot x16, cooler com 2 ventoinhas virado para baixo, backplate, cabo PCIe 8 pinos */
    const yG = slotY[1] + 0.004, zG0 = zt + t + 0.004, gL = 0.27, gx = tray - 0.006 - 0.06;
    peca375(P, c, 'placa', (P) => {
    P.caixa(0.12, 0.0016, gL, gx, yG, zG0 + gL / 2, texPCB(K, '#0e1a12')); P.caixa(0.118, 0.002, gL - 0.004, gx, yG + 0.0028, zG0 + gL / 2, K.metal(0x26282c, 0.4));
    P.caixa(0.12, 0.032, gL - 0.006, gx, yG - 0.017, zG0 + gL / 2, K.plastico(0x1c1d20, 0.45)); P.caixa(0.002, 0.004, gL - 0.02, gx - 0.06 - 0.0011, yG - 0.012, zG0 + gL / 2, K.emissor(0x05d9e8, 1.2));
    [0.07, 0.19].forEach((dz) => ventoinha(P, K, 0.088, gx, yG - 0.0336, zG0 + dz, 'z', { esp: 0.004, rgb: 0 }));
    P.caixa(0.009, 0.0016, 0.085, tray - 0.0045, yG, zG0 + 0.05, K.metal(0xd6b25e, 0.3));
    });
    const pcie = [gx - 0.03, yG + 0.006, zG0 + gL - 0.02]; chicote(fora375(c, 'placa') ? NADA375 : P, K, [F.saida.map((v, i) => v + (i === 1 ? 0.04 : i === 2 ? 0.03 : 0)), [gx - 0.03, yb + 0.13, zG0 + gL + 0.02], pcie], 3, 0x111112, 0.0015);
    /* 24 pinos (cabo trançado) pelo furo com borracha; EPS por cima */
    chicote(P, K, [[tray + 0.006, yb + 0.2, mb.z1 + 0.025], [tray - 0.004, yb + 0.25, mb.z1 + 0.025], [mb.xb - 0.012, mb.y1 - 0.14, mb.z1 - 0.006]], 6, 0x161618, 0.0016);
    chicote(P, K, [[tray + 0.006, mb.y1 + 0.006, zt + 0.06], [tray - 0.006, mb.y1 + 0.004, zt + 0.06], [mb.xb - 0.012, mb.y1 - 0.009, mb.z0 + 0.04]], 2, 0x161618, 0.0015);
    /* ventoinhas: 3 na frente (atrás da tela) e 1 atrás */
    [yt - 0.09, yt - 0.215, yt - 0.34].forEach((yy, i) => { if (yy - 0.06 > yb + 0.11) ventoinha(P, K, 0.12, 0, yy, zf - 0.022, 'z', { rgb: [0xff2a6d, 0x05d9e8, 0x7a5cff][i], esp: 0.025 }); });
    ventoinha(P, K, 0.12, ventT.x, ventT.y, zt + t + 0.014, 'z', { rgb: 0x7a5cff, esp: 0.025 });
    });   /* [351ª] fim do interior */
    /* VIDRO TEMPERADO (lado esquerdo) com 4 parafusos de dedo — gira na dobradiça de trás (E abre/fecha) */
    P.sub(-W / 2 - 0.002, 0, zt + 0.008, { movel: { chave: 'vidro350', tipo: 'porta', eixo: 'y', angulo: -1.75, dur: 0.7, rotulos: ['abrir o vidro lateral', 'fechar o vidro lateral'] } }, (Q) => {
      const L = D - 0.016; Q.caixa(0.004, hC - 0.02, L, 0, yc, L / 2, K.vidro(0x223040, 0.28), { solta: true, parte: 'vidroLateral' });
      [[yt - 0.02, 0.02], [yt - 0.02, L - 0.02], [yb + 0.03, 0.02], [yb + 0.03, L - 0.02]].forEach(([yy, zz]) => { Q.cilDeitado(0.006, 0.006, 'x', -0.005, yy, zz, K.metal(0xb7bcc2, 0.3), { seg: 16 }); });
    });
    void tela;
  }

  // ─────────────────────────── MINI PC (abre por baixo) ───────────────────────────
  function gabMini350(P, c) {
    const { K, W, H, D, cor } = c, casca = K.pintado(cor || 0x2b2e33), t = 0.0012, hb = 0.004;   /* hb = tampa de baixo */
    /* TAMPA DE BAIXO (fica na mesa): chapa + 4 pés de borracha com os parafusos cativos + baia de 2,5" com o cabo flat */
    P.caixa(W - 0.004, 0.002, D - 0.004, 0, hb - 0.001, 0, K.metal(0x8b9096, 0.4));
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { const x = sx * (W / 2 - 0.014), z = sz * (D / 2 - 0.014); P.cil(0.007, 0.0075, hb - 0.0012, x, (hb - 0.0012) / 2, z, K.borracha(), { seg: 12 }); parafuso(P, K, x, 0.0014, z, 'y', -1, 0.0022); });
    P.caixa(0.072, 0.002, 0.102, 0, hb + 0.001, 0, K.metal(0xb9bec4, 0.4));   /* suporte da baia (preso na tampa) */
    peca375(P, c, 'disco', (P) => { P.caixa(0.0698, 0.007, 0.1, 0, hb + 0.0055 + EPS, -0.001, K.metal(0x2b2d31, 0.4)); });   /* SSD 2,5" */
    P.caixa(0.02, 0.0005, 0.03, 0.02, hb + 0.0094, D / 2 - 0.03, K.plastico(0xc28a2c, 0.5));   /* cabo flat SATA */
    /* CORPO (casca + placa) — gira na dobra traseira e vira para trás, mostrando a placa por baixo */
    P.sub(0, 0, -D / 2, { movel: { chave: 'corpo350', tipo: 'porta', eixo: 'x', angulo: -1.75, dur: 0.8, rotulos: ['abrir o mini PC por baixo (tirar a tampa)', 'fechar o mini PC'] } }, (Q) => {
      const z0 = D / 2;   /* o sub está na traseira: z local = z + D/2 */
      Q.caixa(W, t, D, 0, H - t / 2, z0, casca, { tinta: true });
      /* [351ª] limitação da 350ª "mini PC sem abrir a tampa de cima": a tampa de cima (de encaixe, como nos mini PCs reais) levanta e vai para
         trás, mostrando a antena Wi-Fi, o dissipador e o blower por cima */
      Q.sub(0, H + 0.0006, z0, { movel: { chave: 'topo351', tipo: 'gaveta', curso: [0, 0.035, -(D * 0.75)], dur: 0.7, rotulos: ['abrir a tampa de cima', 'fechar a tampa de cima'] } }, (R) => {
        R.caixa(W - 0.01, 0.0015, D - 0.01, 0, 0, 0, K.plastico(0x1a1b1e, 0.35), { r: 0.01 });
        [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => R.caixa(0.006, 0.002, 0.004, sx * (W / 2 - 0.012), -0.0016, sz * (D / 2 - 0.012), K.plastico(0x111214)));   /* travas de encaixe */
      });
      Q.caixa(0.05, 0.0006, 0.008, -0.02, H - t - 0.0004, z0 + 0.03, K.plastico(0x111214)); Q.caixa(0.05, 0.0006, 0.008, -0.02, H - t - 0.0004, z0 - 0.03, K.plastico(0x111214));   /* antenas Wi-Fi coladas por dentro */
      Q.caixa(t, H - hb - t, D, -W / 2 + t / 2, (H + hb - t) / 2, z0, casca, { tinta: true }); Q.caixa(t, H - hb - t, D, W / 2 - t / 2, (H + hb - t) / 2, z0, casca, { tinta: true });
      /* frente: 2 USB-A, USB-C, fone, botão com LED; traseira: DC, 2 HDMI, RJ-45, 2 USB-A; laterais: respiros com furos de verdade */
      const fr = K.plastico(0x15161a, 0.4), yF = (H + hb) / 2;
      paredeComVaos(Q, fr, -W / 2 + t, W / 2 - t, hb, H - t, D - t / 2, t, [[-0.044, -0.03, yF - 0.004, yF + 0.004], [-0.026, -0.012, yF - 0.004, yF + 0.004], [-0.008, 0.001, yF - 0.002, yF + 0.002]]);
      conector(Q, K, 'usb3', -0.037, yF, D - 0.012, D + 0.0012); conector(Q, K, 'usb3', -0.019, yF, D - 0.012, D + 0.0012); conector(Q, K, 'usbc', -0.0035, yF, D - 0.01, D + 0.0012);
      conector(Q, K, 'audio', 0.012, yF, D - 0.008, D + 0.0012, 0x15161a);
      Q.cilDeitado(0.0055, 0.002, 'z', W / 2 - 0.02, yF, D + 0.001, K.metal(0xd8dbe0, 0.25)); Q.toro(0.0062, 0.0007, W / 2 - 0.02, yF, D + 0.0002, K.led(0x5ab0ff), { seg: 16 });
      const tr = [['dc', 0.044], ['hdmi', 0.026], ['hdmi', 0.008], ['rj45', -0.013], ['usb3', -0.036]];
      paredeComVaos(Q, fr, -W / 2 + t, W / 2 - t, hb, H - t, t / 2, t, tr.map(([tp, x]) => { const d = DIM[tp]; return [x - d[0] / 2 - 0.0005, x + d[0] / 2 + 0.0005, yF - d[1] / 2 - 0.0005, yF + d[1] / 2 + 0.0005]; }));
      tr.forEach(([tp, x]) => conector(Q, K, tp, x, yF, 0.014, -0.0016));
      /* PLACA (componentes para baixo): 2 SODIMM, SSD M.2, conector SATA flat; em cima: dissipador e blower */
      const yP = hb + 0.02; Q.caixa(W - 0.008, 0.0016, D - 0.01, 0, yP, z0, texPCB(K, '#13202a'));
      [0, 1].forEach((i) => { Q.caixa(0.069, 0.0042, 0.0062, -0.012, yP - 0.003, z0 - 0.012 + i * 0.008, K.plastico(0x111214)); });
      [0, 1].forEach((i) => peca375(Q, c, 'ram' + i, (Q) => { Q.caixa(0.0672, 0.001, 0.03, -0.012, yP - 0.0062 - i * 0.0018, z0 - 0.012 + i * 0.008 + 0.018, K.plastico(0x1d4d2b, 0.5)); for (let k = 0; k < 4; k++) Q.caixa(0.01, 0.0009, 0.01, -0.03 + k * 0.017, yP - 0.0072 - i * 0.0018, z0 + 0.012 + i * 0.008, K.plastico(0x0b0b0c)); }));
      peca375(Q, c, 'm2', (Q) => { Q.caixa(0.022, 0.0012, 0.08, W / 2 - 0.025, yP - 0.0015, z0 + 0.005, K.metal(0x2f3237, 0.4)); }); parafuso(Q, K, W / 2 - 0.025, yP - 0.0025, z0 + 0.045, 'y', -1, 0.0018);   /* M.2 2280 */
      Q.caixa(0.012, 0.003, 0.006, 0.02, yP - 0.0024, D - 0.03, K.plastico(0xf2f2ee, 0.6));
      Q.caixa(0.04, 0.012, 0.05, 0.025, yP + 0.0075, z0 - 0.005, K.metal(0xb87333, 0.35));   /* bloco de cobre + aletas (sai na grade de trás) */
      ventoinha(Q, K, 0.045, -0.03, yP + 0.0095, z0 + 0.02, 'y', { esp: 0.008, pas: 11 });   /* blower deitado */
    });
  }

  // ─────────────────────────── instala nos modelos e controla o interior ───────────────────────────
  const GRUPOS = new Set();
  function depois(g) {
    let interior = null, tampa = null; g.traverse((x) => { if (x.userData && x.userData.parte === 'interior350') interior = x; if (x.userData && x.userData.odMovel && /lateral350|vidro350/.test(x.userData.odMovel.chave)) tampa = x; });
    if (interior && tampa) { const vidro = /vidro350/.test(tampa.userData.odMovel.chave); g.userData.gab350 = { interior, tampa, vidro }; interior.visible = (tampa.userData.odMovel.k || 0) > 0.001 || (vidro && pertoDaCamera(g)); GRUPOS.add(g); laco(); }
  }
  /* [351ª] vidro: o interior aparece de perto (6 m; volta a sumir a 6,5 m) */
  const _v351 = { x: 0, y: 0, z: 0 };
  function pertoDaCamera(g, ja) { const c = window.View3D && View3D._camera; if (!c) return true; const e = g.matrixWorld.elements; _v351.x = e[12]; _v351.y = e[13]; _v351.z = e[14]; return Math.hypot(c.x - _v351.x, (c.y || 0) - _v351.y, c.z - _v351.z) < (ja ? 6.5 : 6); }
  let rodando = false;
  function laco() {
    if (rodando) return; rodando = true;
    const passo = () => {
      GRUPOS.forEach((g) => { if (!g.parent) { GRUPOS.delete(g); return; } const u = g.userData.gab350, o = u.tampa.userData.odMovel.obj; const v = (u.tampa.userData.odMovel.k || 0) > 0.001 || !!(o && o._dentro323) || (u.vidro && pertoDaCamera(g, u.interior.visible)); if (u.interior.visible !== v) u.interior.visible = v; });
      if (GRUPOS.size) requestAnimationFrame(passo); else rodando = false;
    };
    requestAnimationFrame(passo);
  }
  function instalar() {
    const R = ObjDet.REG.gabinete; if (!R || !R.modelos) return false; const M = R.modelos;
    const def = { torre_oem: (P, c) => gabOEM350(P, c, false), sff: (P, c) => gabOEM350(P, c, true), gamer_atx: gabGamer350, mini_pc: gabMini350 };
    Object.keys(def).forEach((k) => { if (!M[k]) return; M[k].build = def[k]; M[k].depois = depois; M[k].det350 = true; });
    if (M.torre_oem) M.torre_oem.info = 'Chassi de aço com placa-mãe, cooler, memórias, fonte, HD e ventoinha de 92 mm; conectores onboard saindo da placa pelo espelho de I/O e placa de rede offboard no slot; tampa lateral com 2 parafusos de dedo (E abre)';
    if (M.sff) M.sff.info = 'Slim: fonte Flex ATX, cooler blower, SSD 2,5", placa de vídeo low-profile no slot; tampa lateral de correr (E abre)';
    if (M.gamer_atx) M.gamer_atx.info = 'ATX com bandeja de cabos, cooler torre, 4 memórias RGB, placa de vídeo de 2 slots (3 DP + HDMI) com cabo PCIe, túnel da fonte, 4 ventoinhas; vidro temperado na dobradiça (E abre)';
    if (M.mini_pc) M.mini_pc.info = 'Abre por baixo: corpo vira sobre a dobra de trás e mostra 2 SODIMM e o SSD M.2; a tampa de baixo tem os 4 pés com parafusos cativos e a baia de 2,5" (E abre)';
    return true;
  }
  /* E mirando o gabinete fora da tampa (frente, topo…) também abre/fecha a tampa do modelo detalhado */
  function ganchoE() {
    if (!window.Interacao || !Interacao.registrar || !Interacao.alternarMovel) return false;
    Interacao.registrar({ id: 'gabinete-tampa350', prioridade: 19, alvo(m) {
      if (!m || m.movel || !m.obj || !/^gabinete2?$/.test(m.obj.tipo) || !m.raiz) return null; let g = null; m.raiz.traverse((x) => { if (!g && x.userData && x.userData.odMovel && /^(lateral350|vidro350|corpo350)$/.test(x.userData.odMovel.chave)) g = x; });
      if (!g) return null; const mv = g.userData.odMovel, ab = (mv.k || 0) >= 0.5; return { rotulo: (mv.rotulos || ['abrir a tampa', 'fechar a tampa'])[ab ? 1 : 0], executar: () => Interacao.alternarMovel(g) };
    } }); return true;
  }
  { let n = 0; const iv = setInterval(() => { if (ganchoE() || ++n > 60) clearInterval(iv); }, 300); }
  if (!instalar()) { let n = 0; const iv = setInterval(() => { if (instalar() || ++n > 40) clearInterval(iv); }, 250); }
  window.GabinetesDetalhe350 = { gabOEM350, gabGamer350, gabMini350, conector, DIM, GRUPOS, PECAS375 };
})();
