/* js/objetos/adaptadores-360.js — [360ª, lote E] ADAPTADORES (informática, elétrica, hidráulica) FUNCIONAIS (window.Adaptadores360)
 *
 * Pedido (verbatim): "Sobre novos objetos, os adaptadores. Pesquise sobre quais são os adaptadores disponibilizados no mercado para informática,
 * eletricidade, tubulação (sistemas hidráulicos). Pesquise sobre os vários tipos que tem em cada nicho, veja o formato, medidas e outras
 * especificações. Depois, implemente no nosso projeto. Deve ser funcionais. Por exemplo, para informática deve ter um adaptador de USB para RJ-45."
 *
 * COMO FUNCIONAM
 *  • Informática e elétrica entram no SIMULADOR DE CABOS do app (PCSim): cada adaptador tem PORTAS de verdade (entra uma, sai outra) e se liga
 *    com os mesmos cabos dos computadores (no 3D, tecla de cabos / janela do PC). Ex.: USB → RJ-45: o plugue USB vai numa porta USB do PC e o
 *    cabo de rede sai do adaptador até o switch/espelho — o grafo da rede (NetworkManager) passa a ligar o PC à rede por ele (ping, DHCP,
 *    "conectado" no PC simulado), como uma placa de rede USB. O hub USB-C também tem RJ-45. Os de vídeo (USB-C → HDMI, HDMI → VGA, DP → HDMI)
 *    têm as portas e entram no cabeamento.
 *  • Elétrica: adaptador T (benjamim), padrão antigo ↔ novo (NBR 14136) e de viagem universal são "RÉGUAS" do PCSim: recebem energia pelo
 *    plugue e redistribuem nas próprias tomadas (a cadeia de energia do simulador segue por eles). O 10 A → 20 A também.
 *  • Hidráulica: conexões de PVC e de mangueira com as medidas de mercado (soldável DN 20/25/32/40/50; rosca 1/2", 3/4", 1"); o painel mostra
 *    a ENTRADA e a SAÍDA e o que encaixa em cada lado; dois adaptadores encostados com a mesma bitola mostram "encaixado".
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const OD = () => window.ObjDet, TAU = Math.PI * 2;
  /* entrada/saída de cada modelo (portas do PCSim); local em metros a partir do centro da base; normal = para onde a porta aponta */
  const INF = {
    usb_rj45: { rot: 'Adaptador USB 3.0 → RJ-45 (placa de rede USB Gigabit) — 6 × 2,5 × 1,8 cm + cabo', w: 0.06, d: 0.1, h: 0.018, portas: [['usb', 'usb', 'Plugue USB-A (vai no PC)', 0, 0.009, -0.05, 0, 0, -1, true], ['rj45', 'rj45', 'Porta RJ-45 Gigabit', 0, 0.009, 0.05, 0, 0, 1]], rede: true },
    usbc_rj45: { rot: 'Adaptador USB-C → RJ-45 Gigabit', w: 0.055, d: 0.095, h: 0.017, portas: [['usb', 'usb', 'Plugue USB-C (vai no PC/notebook)', 0, 0.0085, -0.047, 0, 0, -1, true], ['rj45', 'rj45', 'Porta RJ-45 Gigabit', 0, 0.0085, 0.0475, 0, 0, 1]], rede: true },
    hub_usbc: { rot: 'Hub USB-C 5 em 1 (2 × USB-A, HDMI 4K, RJ-45, USB-C PD) — 11 × 3 × 1,2 cm', w: 0.11, d: 0.13, h: 0.012, portas: [['usb', 'usb', 'Plugue USB-C (vai no notebook)', 0, 0.006, -0.065, 0, 0, -1, true], ['usb1', 'usb', 'USB-A 1', -0.055, 0.006, 0.0, -1, 0, 0], ['usb2', 'usb', 'USB-A 2', -0.055, 0.006, 0.02, -1, 0, 0], ['hdmi', 'hdmi', 'HDMI 4K', 0.055, 0.006, 0.0, 1, 0, 0], ['rj45', 'rj45', 'RJ-45', 0.055, 0.006, 0.025, 1, 0, 0]], rede: true },
    usbc_hdmi: { rot: 'Adaptador USB-C → HDMI 4K (DP Alt Mode)', w: 0.04, d: 0.09, h: 0.012, portas: [['usbc', 'usbc', 'Plugue USB-C', 0, 0.006, -0.045, 0, 0, -1, true], ['hdmi', 'hdmi', 'HDMI (fêmea)', 0, 0.006, 0.045, 0, 0, 1]] },   /* [378ª] as portas ficavam 2 cm para dentro do corpo: não apareciam, e o cabo atravessava o adaptador */
    hdmi_vga: { rot: 'Conversor HDMI → VGA (com saída de áudio P2)', w: 0.045, d: 0.09, h: 0.015, portas: [['hdmi_in', 'hdmi', 'Plugue HDMI', 0, 0.0075, -0.045, 0, 0, -1, true], ['vga', 'vga', 'VGA (fêmea)', 0, 0.0075, 0.045, 0, 0, 1], ['p2', 'p2', 'Áudio P2', 0.0225, 0.0075, 0.02, 1, 0, 0]] },
    dp_hdmi: { rot: 'Adaptador DisplayPort → HDMI', w: 0.025, d: 0.07, h: 0.012, portas: [['dp', 'dp', 'Plugue DisplayPort', 0, 0.006, -0.035, 0, 0, -1, true], ['hdmi', 'hdmi', 'HDMI (fêmea)', 0, 0.006, 0.035, 0, 0, 1]] },
    otg: { rot: 'Adaptador OTG USB-C (macho) → USB-A (fêmea)', w: 0.02, d: 0.03, h: 0.008, portas: [['usbc', 'usb', 'Plugue USB-C', 0, 0.004, -0.015, 0, 0, -1, true], ['usba', 'usb', 'USB-A (fêmea)', 0, 0.004, 0.012, 0, 0, 1]] },
  };
  const ELE = {
    t_benjamim: { rot: 'Adaptador T (benjamim) 10 A — 1 plugue → 3 tomadas (NBR 14136)', w: 0.06, d: 0.06, h: 0.07, saidas: 3, amp: 10 },
    antigo_novo: { rot: 'Adaptador do padrão antigo (pinos chatos) → novo NBR 14136, 10 A', w: 0.045, d: 0.045, h: 0.04, saidas: 1, amp: 10 },
    universal: { rot: 'Adaptador universal de viagem (EUA/UE/UK/AU) com 2 USB', w: 0.05, d: 0.07, h: 0.06, saidas: 1, amp: 10, usb: true },
    a10_20: { rot: 'Adaptador de 10 A (pino 4 mm) para tomada de 20 A (pino 4,8 mm)', w: 0.04, d: 0.04, h: 0.035, saidas: 1, amp: 10 },
  };
  /* hidráulica: [entrada, saída] com o padrão e a bitola */
  const HID = {
    luva_red: { rot: 'Luva de redução soldável PVC 32 × 25 mm', ent: 'soldável 32 mm', sai: 'soldável 25 mm', forma: 'luva', d1: 0.038, d2: 0.031, L: 0.06 },
    bucha_red: { rot: 'Bucha de redução soldável curta 25 × 20 mm', ent: 'soldável 25 mm (por dentro de uma conexão de 25)', sai: 'soldável 20 mm', forma: 'bucha', d1: 0.025, d2: 0.026, L: 0.03 },
    adapt_rosca: { rot: 'Adaptador soldável curto com bolsa e rosca 25 mm × 3/4"', ent: 'soldável 25 mm', sai: 'rosca 3/4" (macho)', forma: 'rosca', d1: 0.032, d2: 0.026, L: 0.045 },
    joelho90: { rot: 'Joelho 90° soldável PVC 25 mm', ent: 'soldável 25 mm', sai: 'soldável 25 mm (a 90°)', forma: 'joelho', d1: 0.031, d2: 0.031, L: 0.035 },
    te: { rot: 'Tê 90° soldável PVC 25 mm', ent: 'soldável 25 mm', sai: 'soldável 25 mm (2 saídas)', forma: 'te', d1: 0.031, d2: 0.031, L: 0.07 },
    niple: { rot: 'Niple roscável 3/4" (macho × macho)', ent: 'rosca 3/4"', sai: 'rosca 3/4"', forma: 'niple', d1: 0.026, d2: 0.026, L: 0.04 },
    engate_mangueira: { rot: 'Engate rápido de torneira 3/4" → mangueira 1/2"', ent: 'rosca 3/4" (fêmea, na torneira)', sai: 'mangueira 1/2" (espigão)', forma: 'engate', d1: 0.034, d2: 0.016, L: 0.07 },
    adapt_cobre: { rot: 'Conector de transição PVC 25 mm → cobre 22 mm', ent: 'soldável PVC 25 mm', sai: 'cobre 22 mm (solda/compressão)', forma: 'luva', d1: 0.031, d2: 0.024, L: 0.055, cobre: true },
  };

  /* ═════ 3D ═════ */
  function buildInf(P, c, k) {
    const { K, W, D, H } = c, d = INF[k], cor = K.plastico(0x1f2124, 0.5), met = K.metal(0xc8ccd0, 0.3);
    if (k === 'otg') { P.caixa(W, H, D * 0.5, 0, H / 2, -D * 0.1, cor, { r: 0.002 }); P.caixa(0.008, 0.0026, 0.007, 0, H / 2, -D / 2 + 0.002, met); P.caixa(0.0125, 0.0045, 0.012, 0, H / 2, D / 2 - 0.006, met); return; }
    const corpoD = Math.min(D * 0.62, 0.07), zc = D / 2 - corpoD / 2;
    P.caixa(W, H, corpoD, 0, H / 2, zc, cor, { r: Math.min(0.004, H / 2.5) });
    const cabo = D - corpoD - 0.02; if (cabo > 0.005) { P.cilDeitado(0.002, cabo + 0.005, 'z', 0, H / 2, -D / 2 + 0.0175 + cabo / 2, K.plastico(0x111111), { seg: 8 }); }
    /* plugue de entrada */
    const ent = d.portas[0], tp = ent[1], zp = -D / 2 + 0.01;
    if (tp === 'usb' && k !== 'usbc_rj45' && k !== 'hub_usbc') { P.caixa(0.016, 0.009, 0.018, 0, H / 2, zp, cor, { r: 0.001 }); P.caixa(0.012, 0.0045, 0.012, 0, H / 2, zp - 0.012, met); }
    else if (tp === 'hdmi') { P.caixa(0.022, 0.011, 0.02, 0, H / 2, zp, cor); P.caixa(0.014, 0.0045, 0.01, 0, H / 2, zp - 0.012, met); }
    else if (tp === 'dp') { P.caixa(0.02, 0.01, 0.018, 0, H / 2, zp, cor); P.caixa(0.016, 0.0045, 0.01, 0, H / 2, zp - 0.012, met); }
    else { P.caixa(0.012, 0.007, 0.016, 0, H / 2, zp, cor, { r: 0.002 }); P.caixa(0.0083, 0.0026, 0.007, 0, H / 2, zp - 0.01, met, { r: 0.001 }); }
    /* portas fêmea (faces) */
    d.portas.slice(1).forEach((pt) => { const [, t, , x, y, z, nx, , nz] = pt, w = t === 'rj45' ? 0.0159 : t === 'vga' ? 0.031 : t === 'hdmi' ? 0.015 : t === 'p2' ? 0.006 : 0.012, h = t === 'rj45' ? 0.0135 : t === 'vga' ? 0.011 : t === 'hdmi' ? 0.0055 : t === 'p2' ? 0.006 : 0.005, ry = nx ? Math.PI / 2 : 0;
      P.caixa(w, Math.min(h, H * 0.9), 0.003, x + nx * 0.0015, Math.min(y, H / 2), z + (nz ? nz * 0.0015 : 0), K.plastico(t === 'rj45' ? 0x0b0b0b : 0x050505, 0.7), { ry }); if (t === 'rj45') P.caixa(w - 0.004, 0.003, 0.002, x, Math.min(y, H / 2) + 0.003, z + nz * 0.003, K.metal(0xd4b45a, 0.3), { ry }); });
    if (d.rede) { P.caixa(0.003, 0.002, 0.002, W / 2 - 0.006, H, D / 2 - 0.006, K.led(0x22c55e)); P.caixa(0.003, 0.002, 0.002, W / 2 - 0.012, H, D / 2 - 0.006, K.led(0xf59e0b)); }
  }
  function tomadaFace(P, K, x, y, z, ry) {   /* tomada NBR 14136 (sextavada, 3 furos) */
    /* [378ª] a face sextavada fica deitada (3,9 × 2,7 cm) e virada para FORA do corpo: nas laterais do benjamim ela estava de frente, atravessando a quina */
    const T = P.T, sh = new T.Shape(); [[-0.0195, 0], [-0.0118, -0.0135], [0.0118, -0.0135], [0.0195, 0], [0.0118, 0.0135], [-0.0118, 0.0135], [-0.0195, 0]].forEach((q, i) => (i ? sh.lineTo(q[0], q[1]) : sh.moveTo(q[0], q[1])));
    const g = new T.ExtrudeGeometry(sh, { depth: 0.0055, bevelEnabled: false }); g.translate(0, 0, -0.003); g.rotateY(ry); P.add(g, K.plastico(0xf2f2ee, 0.4), x, y, z);
    [[-0.0095, 0.0012], [0.0095, 0.0012], [0, -0.0024]].forEach(([dx, dy]) => { const f = new T.CylinderGeometry(0.0025, 0.0025, 0.0006, 10); f.rotateX(Math.PI / 2); f.translate(dx, dy, 0.0025); f.rotateY(ry); P.add(f, K.plastico(0x1a1a1a), x, y, z); });
  }
  function buildEle(P, c, k) {
    const { K, W, D, H } = c, d = ELE[k], br = K.plastico(0xf2f2ee, 0.4), pino = K.metal(0xc0c4c8, 0.3);
    P.caixa(W, H * 0.8, D, 0, H * 0.4 + H * 0.2, 0, br, { r: 0.006 });
    [[-0.0095, 0], [0.0095, 0], [0, -0.008]].slice(0, k === 'antigo_novo' ? 2 : 3).forEach(([dx, dz]) => P.cil(k === 'a10_20' ? 0.002 : 0.002, 0.002, H * 0.22, dx, H * 0.11, dz, pino, { seg: 8 }));   /* pinos (embaixo: vai na parede) */
    if (k === 't_benjamim') { tomadaFace(P, K, 0, H * 0.6, D / 2 + 0.003, 0); tomadaFace(P, K, W / 2 + 0.003, H * 0.6, 0, Math.PI / 2); tomadaFace(P, K, -W / 2 - 0.003, H * 0.6, 0, -Math.PI / 2); }
    else tomadaFace(P, K, 0, H * 0.6, D / 2 + 0.003, 0);
    if (d.usb) [-0.01, 0.01].forEach((x) => P.caixa(0.012, 0.005, 0.004, x, H * 0.25, -D / 2 - 0.001, K.plastico(0x1d4ed8)));
  }
  /* [363ª E] "todos devem ser ocos para a passagem de água com a espessura de tubo adequada para cada um" — cada conexão agora tem casca de
     fora, furo (casca de dentro, virada para dentro) e as bordas; a redução tem o degrau (ombro) por dentro; o joelho é uma curva oca; o tê
     tem o ramal encaixado em "sela" sobre o corpo, com o furo do corpo aberto embaixo do ramal. Paredes: soldável 25 mm ≈ 2,5–3 mm,
     rosca 3/4" ≈ 2,5 mm, espigão de 1/2" ≈ 2 mm, cobre 22 mm ≈ 0,8 mm (bolsa de PVC 3 mm). */
  function cascaX(T, r, x0, x1, nx, nt, dentro, fora) {   /* cilindro ao longo de x (casca), sem os triângulos cujo centro cai em `fora(x, y, z)` */
    const pos = [], idx = []; for (let i = 0; i <= nx; i++) for (let j = 0; j <= nt; j++) { const x = x0 + (x1 - x0) * i / nx, a = j / nt * Math.PI * 2; pos.push(x, Math.cos(a) * r, Math.sin(a) * r); }
    const v = (i, j) => i * (nt + 1) + j, P3 = (k) => [pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2]];
    for (let i = 0; i < nx; i++) for (let j = 0; j < nt; j++) {
      [[v(i, j), v(i + 1, j), v(i + 1, j + 1)], [v(i, j), v(i + 1, j + 1), v(i, j + 1)]].forEach((t) => {
        const c = [0, 1, 2].map((q) => (P3(t[0])[q] + P3(t[1])[q] + P3(t[2])[q]) / 3); if (fora && fora(c[0], c[1], c[2])) return;
        idx.push(...(dentro ? t : [t[0], t[2], t[1]]));
      });
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function ramalSela(T, r, rCorpo, y1, nt, dentro) {   /* ramal ao longo de +y, a borda de baixo assentada no cilindro do corpo (raio rCorpo, eixo x) */
    const pos = [], idx = []; for (let j = 0; j <= nt; j++) { const a = j / nt * Math.PI * 2, x = Math.cos(a) * r, z = Math.sin(a) * r, ys = Math.sqrt(Math.max(0, rCorpo * rCorpo - z * z)); pos.push(x, ys, z, x, y1, z); }
    for (let j = 0; j < nt; j++) { const a = j * 2, b = a + 2; idx.push(...(dentro ? [a, b, a + 1, b, b + 1, a + 1] : [a, a + 1, b, b, a + 1, b + 1])); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function buildHid(P, c, k) {
    const { K, T, H } = c, KIT = window.PiaKit363, d = HID[k], pvc = d.cobre ? K.metal(0xb87333, 0.35) : K.plastico(k === 'niple' || k === 'adapt_rosca' ? 0xf2f2ee : 0xd9d9d6, 0.45), r1 = d.d1 / 2, r2 = d.d2 / 2, L = d.L, y = Math.max(r1, r2);
    const e1 = d.forma === 'bucha' ? 0.0025 : 0.003, e2 = d.cobre ? 0.0008 : d.forma === 'engate' ? 0.002 : 0.0028;
    const rosca = (x0, x1, r) => { for (let x = x0; x <= x1; x += 0.0025) P.toro(r, 0.0007, x, y, 0, pvc, { ry: Math.PI / 2, seg: 18, segT: 4 }); };
    const oco = (x0, x1, rE, rI, mat) => P.add(KIT.tuboOco(T, [[x0, y, 0], [x1, y, 0]], rE, rI, { radial: 24 }), mat || pvc, 0, 0, 0);
    if (!KIT || !T) return;
    if (d.forma === 'joelho') {   /* curva oca (raio curto, como o joelho soldável) */
      const R = r1 * 1.05, cv = new T.CurvePath(); cv.add(new T.LineCurve3(new T.Vector3(-L, y, 0), new T.Vector3(-R, y, 0)));
      cv.add(new T.QuadraticBezierCurve3(new T.Vector3(-R, y, 0), new T.Vector3(0, y, 0), new T.Vector3(0, y + R, 0))); cv.add(new T.LineCurve3(new T.Vector3(0, y + R, 0), new T.Vector3(0, y + L, 0)));
      P.add(KIT.tuboOco(T, cv, r1, r1 - e1, { seg: 36, radial: 22 }), pvc, 0, 0, 0); return;
    }
    if (d.forma === 'te') {   /* corpo com o furo aberto sob o ramal + ramal em sela */
      const ri = r1 - e1, sob = (rr) => (x, yy, z) => yy > 0 && x * x + z * z < rr * rr;
      const corpo = [cascaX(T, r1, -L / 2, L / 2, 28, 28, false, sob(r1 * 0.98)), cascaX(T, ri, -L / 2, L / 2, 28, 28, true, sob(ri * 0.98))];
      corpo.push(KIT.anel(T, new T.Vector3(-L / 2, 0, 0), new T.Vector3(-1, 0, 0), ri, r1, 28), KIT.anel(T, new T.Vector3(L / 2, 0, 0), new T.Vector3(1, 0, 0), ri, r1, 28));
      corpo.push(ramalSela(T, r1, r1, L / 2, 28, false), ramalSela(T, ri, ri, L / 2, 28, true), KIT.anel(T, new T.Vector3(0, L / 2, 0), new T.Vector3(0, 1, 0), ri, r1, 28));
      P.add(KIT.juntar(T, corpo), pvc, 0, y, 0); return;
    }
    if (d.forma === 'engate') {   /* porca sextavada oca (rosca fêmea 3/4") + corpo + espigão oco de 1/2" com os anéis de retenção */
      const lar = K.plastico(0xe0a030, 0.5), ver = K.plastico(0x2e7d32, 0.5);
      P.add(KIT.tuboOco(T, [[-L / 2, y, 0], [-L * 0.1, y, 0]], r1, r1 - 0.004, { radial: 6 }), lar, 0, 0, 0);
      oco(-L * 0.1, L * 0.15, r2 * 1.4, r2 - e2, ver);
      oco(L * 0.15, L / 2, r2 * 0.8, r2 * 0.8 - e2);
      for (let i = 0; i < 4; i++) P.cil(r2 * (1.0 - i * 0.05), r2 * 0.8, 0.008, L * 0.2 + i * 0.008, y, 0, pvc, { rz: Math.PI / 2, seg: 16 });
      return;
    }
    /* luva / bucha / adaptador / niple / transição: dois trechos ocos e o ombro (degrau) por dentro */
    const rI1 = r1 - e1, rI2 = r2 - e2;
    oco(-L / 2, 0, r1, rI1); oco(0, L / 2, r2, rI2);
    if (Math.abs(rI1 - rI2) > 1e-4) P.add(KIT.anel(T, new T.Vector3(0, y, 0), new T.Vector3(rI1 > rI2 ? -1 : 1, 0, 0), Math.min(rI1, rI2), Math.max(rI1, rI2), 24), pvc, 0, 0, 0);
    if (Math.abs(r1 - r2) > 1e-4) P.add(KIT.anel(T, new T.Vector3(0, y, 0), new T.Vector3(r1 > r2 ? 1 : -1, 0, 0), Math.min(r1, r2), Math.max(r1, r2), 24), pvc, 0, 0, 0);
    if (d.forma === 'rosca' || d.forma === 'niple') rosca(d.forma === 'niple' ? -L / 2 + 0.003 : 0.004, L / 2 - 0.003, r2 + 0.0004);
    if (d.forma !== 'niple') P.add(KIT.tuboOco(T, [[-0.002, y, 0], [0.002, y, 0]], Math.max(r1, r2) + 0.002, Math.max(r1, r2) - 0.0005, { radial: 24 }), pvc, 0, 0, 0);   /* anel de batente */
    else P.add(KIT.tuboOco(T, [[-0.004, y, 0], [0.004, y, 0]], r1 + 0.003, rI1, { radial: 6 }), pvc, 0, 0, 0);   /* sextavado do niple */
    void H;
  }

  /* ═════ PCSim: régua (energia) e portas (informática) ═════ */
  const ehAd = (o) => !!(o && o.tipo === 'adaptador');
  const mdl = (o) => (OD() && OD().modeloDe ? OD().modeloDe(o) : o.modelo) || 'usb_rj45';
  function portas(o) {
    const k = mdl(o);
    if (INF[k]) return INF[k].portas.map(([id, tipo, rotulo, x, y, z, nx, ny, nz, direto]) => ({ id, tipo, rotulo, local: [x, y, z], normal: [nx, ny, nz], ativa: true, direto: !!direto }));
    if (ELE[k]) { const d = ELE[k], out = [{ id: 'plugue', tipo: 'ac', rotulo: 'Plugue (vai na tomada)', local: [0, 0, 0], normal: [0, -1, 0], ativa: true, direto: true }]; const pos = [[0, 0.6, 1], [1, 0.6, 0], [-1, 0.6, 0]]; for (let i = 0; i < d.saidas; i++) { const [nx, fy, nz] = pos[i]; out.push({ id: 's' + (i + 1), tipo: 'ac', saida: true, rotulo: 'Tomada ' + (i + 1) + ' do adaptador (' + d.amp + ' A)', local: [nx * 0.033, fy * (+o.altura || 0.06), nz * 0.033], normal: [nx, 0, nz], ativa: true }); } return out; }
    return [];
  }
  function regPCSim() {
    const PC = window.PCSim; if (!PC || !PC.registrarRegua) return false; if (regPCSim.feito) return true; regPCSim.feito = true;
    PC.registrarRegua({ eh: (o) => ehAd(o) && !HID[mdl(o)], portas, ligada: () => true });
    return true;
  }
  /* rede: PC —(USB)— adaptador —(RJ-45)— switch: o núcleo do PC passa a ter enlace com a porta RJ-45 do adaptador */
  function regRede() {
    const NM = window.NetworkManager, PC = window.PCSim; if (!NM || !NM._grafoReal || !PC) return false; if (NM._ad360) return true; NM._ad360 = true;
    const g0 = NM._grafoReal;
    NM._grafoReal = function (map) {
      const adj = g0.apply(this, arguments);
      try {
        const objs = map.objects || [], porId = new Map(objs.map((o) => [o.id, o])), liga = (a, b, mbps) => { [[a, b], [b, a]].forEach(([x, y]) => { if (!adj.has(x)) adj.set(x, []); adj.get(x).push({ para: y, comp: 0.3, mbps, cabo: null }); }); };
        PC.cabos(map).forEach((c) => {
          if (c.tipo !== 'usb') return; const oa = porId.get(c.a.obj), ob = porId.get(c.b.obj); if (!oa || !ob) return;
          const [ad, host] = ehAd(oa) ? [oa, ob] : ehAd(ob) ? [ob, oa] : [null, null]; if (!ad || !INF[mdl(ad)] || !INF[mdl(ad)].rede) return;
          const cl = PC.classeDe ? PC.classeDe(host.tipo) : null; if (cl !== 'desktop' && cl !== 'notebook') return;
          if (!NM.ativo || NM.ativo(map, host)) liga(host.id + '#', ad.id + ':rj45', 1000);
        });
      } catch (e) { console.warn('[Adaptadores360] rede', e); }
      return adj;
    };
    return true;
  }

  /* ═════ registro ═════ */
  function painelHtml(obj) {
    const k = mdl(obj), esc = (s) => String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
    if (HID[k]) { const d = HID[k], m = (window.View3D && View3D._map) || (window.MapView && MapView._map), viz = ((m && m.objects) || []).filter((o) => o.id !== obj.id && o.tipo === 'adaptador' && HID[mdl(o)] && Math.hypot(o.x - obj.x, o.y - obj.y) < 0.12);
      const enc = viz.filter((o) => { const e = HID[mdl(o)]; return [e.ent, e.sai].some((x) => x.split(' (')[0] === d.ent.split(' (')[0] || x.split(' (')[0] === d.sai.split(' (')[0]); });
      return '<div class="map-panel-section ad360"><div class="map-panel-section-title">🔧 Conexão hidráulica</div><div style="font-size:12px;line-height:1.55">⬅️ Entrada: <b>' + esc(d.ent) + '</b><br>➡️ Saída: <b>' + esc(d.sai) + '</b><br>' + (enc.length ? '✅ Encaixado em: ' + enc.map((o) => esc(o.nome || HID[mdl(o)].rot)).join(', ') : viz.length ? '⚠️ Encostado em peça de bitola diferente' : 'Encoste outra conexão (até 12 cm) com a mesma bitola para encaixar.') + '</div></div>'; }
    const pts = portas(obj), PC = window.PCSim, m = PC && PC.mapaAtivo ? PC.mapaAtivo() : null;
    const lin = pts.map((p) => { const c = m && PC.caboNaPorta ? PC.caboNaPorta(m, obj.id, p.id) : null; let alvo = ''; if (c) { const o2 = PC.obj ? PC.obj(c.a.obj === obj.id ? c.b.obj : c.a.obj, m) : null; alvo = ' → ' + esc((o2 && (o2.nome || o2.tipo)) || 'ligado'); } return '<div>' + (p.saida ? '⚡' : p.tipo === 'rj45' ? '🌐' : p.tipo === 'ac' ? '🔌' : '🔗') + ' ' + esc(p.rotulo) + (c ? ' <b style="color:#22c55e">ligada' + alvo + '</b>' : ' <span style="opacity:.6">livre</span>') + '</div>'; }).join('');
    return '<div class="map-panel-section ad360"><div class="map-panel-section-title">🔌 Portas do adaptador</div><div style="font-size:12px;line-height:1.55">' + lin + '</div><div style="font-size:11px;opacity:.75;margin-top:3px">' + (INF[k] && INF[k].rede ? 'Ligue o plugue USB numa porta USB do computador (cabo USB) e o cabo de rede da porta RJ-45 até um switch/espelho: o computador passa a ter rede por ele.' : ELE[k] ? 'Ligue o plugue numa tomada; as tomadas do adaptador repassam a energia (respeite a corrente: ' + ELE[k].amp + ' A).' : 'Ligue o plugue no aparelho e o cabo do outro tipo na saída.') + '</div></div>';
  }
  function reg() {
    if (!OD() || !OD().registrar) return false; if (OD().REG && OD().REG.adaptador) return true;
    try { if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('adaptador', { rotulo: 'Adaptadores (informática, elétrica, hidráulica)', categoria: 'hardware', especial: false, perfil: { w: 0.06, d: 0.1, h: 0.018, y0: 0, color: 0x1f2124 }, icone: '<rect x="3" y="9" width="9" height="6" rx="1"/><path d="M12 12h3"/><rect x="15" y="8" width="6" height="8" rx="1"/>', build: () => true }); } catch (e) { /* ignora */ }
    const mods = {};
    Object.keys(INF).forEach((k) => { mods[k] = { rotulo: '💻 ' + INF[k].rot, w: INF[k].w, d: INF[k].d, h: INF[k].h, build: (P, c) => buildInf(P, c, k) }; });
    Object.keys(ELE).forEach((k) => { mods[k] = { rotulo: '⚡ ' + ELE[k].rot, w: ELE[k].w, d: ELE[k].d, h: ELE[k].h, build: (P, c) => buildEle(P, c, k) }; });
    Object.keys(HID).forEach((k) => { const d = HID[k]; mods[k] = { rotulo: '🚰 ' + d.rot, w: d.forma === 'joelho' ? d.L * 1.3 : d.L, d: Math.max(d.d1, d.d2) + 0.006, h: d.forma === 'joelho' ? d.L * 1.2 : d.forma === 'te' ? d.L * 0.8 : Math.max(d.d1, d.d2), build: (P, c) => buildHid(P, c, k) }; });
    OD().registrar('adaptador', { rotulo: 'Adaptador (USB → RJ-45, USB-C → HDMI, HDMI → VGA, benjamim T, padrão de tomada, conexões de PVC, engate de mangueira…)', padrao: 'usb_rj45', icone: '🔌', modelos: mods, painelExtra: painelHtml, wireExtra: () => {} });
    try { if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('adaptador', 'hardware'); } catch (e) { /* ignora */ }
    return true;
  }
  (function tentar(n) { const r = [reg(), regPCSim(), regRede()]; if (r.some((x) => !x) && n < 200) setTimeout(() => tentar(n + 1), 300); })(0);
  window.Adaptadores360 = { INF, ELE, HID, portas };
})();
