/* =====================================================================================================================
 * js/objetos/od-casa-mobilia.js — [280ª rodada, 23/10/2026] CASA: MÓVEIS, ENXOVAL E LIMPEZA
 *
 *   • armario-parede (aéreo de cozinha/lavanderia): 2 portas 80 × 35 × 60 cm, 3 portas 120 × 35 × 70 cm, basculante 80 × 35 × 35 cm —
 *     portas abrem (E), prateleira interna; instalação a 1,50 m;
 *   • espelheira (armário com espelho de banheiro): 60 × 14 × 55 cm e 45 × 13 × 60 cm, porta espelhada que abre, 2 prateleiras;
 *   • cama: solteiro 88 × 188, casal 138 × 188, queen 158 × 198, king 193 × 203 cm — de madeira (cabeceira e pés) ou box; colchão, lençol,
 *     travesseiros e manta;
 *   • roupeiro (guarda-roupa): 2 portas 90 × 55 × 190, 3 portas com gavetas 120 × 55 × 210, casal 6 portas 240 × 55 × 230 cm — portas e gavetas
 *     abrem; cabideiro com roupas penduradas (camisas, calças, vestido) e prateleiras com roupas dobradas, toalhas e lençóis;
 *   • escrivaninha: 100 × 50 × 75 cm com 2 gavetas e 120 × 55 × 75 cm com nicho e gaveteiro;
 *   • saboneteira: de bancada (cerâmica), de parede (aramada, inox) e dispenser de sabonete líquido (bomba);
 *   • vassoura (piaçava e cerdas de pelo), pá de lixo (cabo curto e cabo longo com tampa basculante), rodo (40 e 60 cm);
 *   • toalha de mesa (retangular com caimento, xadrez/lisa/renda), caminho de mesa, toalha de banho e de rosto (dobradas ou penduradas).
 * Medidas: catálogos de móveis planejados e enxoval (medidas padrão ABNT de colchão: 88 × 188, 138 × 188, 158 × 198, 193 × 203 cm).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const CC = window.CatalogoCasa, TAU = Math.PI * 2;
  const ladoPorta = (P, x, y, z, w, h, e, mat, chave, abreDir, fn) => P.sub(x + (abreDir ? w / 2 : -w / 2), y, z, { movel: { chave, tipo: 'porta', eixo: 'y', angulo: abreDir ? 1.9 : -1.9 /* [281ª] abre para FORA (antes girava para dentro) */ } }, (Q) => { const ox = abreDir ? -w / 2 : w / 2; Q.caixa(w, h, e, ox, 0, 0, mat, { tinta: true, r: 0.002 }); if (fn) fn(Q, ox); });
  const gaveta = (P, x, y, z, w, h, d, mat, chave, pux) => P.sub(x, y, z, { movel: { chave, tipo: 'gaveta', curso: [0, 0, d * 0.8] } }, (Q) => {
    Q.caixa(w, h, 0.018, 0, 0, 0, mat, { tinta: true, r: 0.002 });
    Q.caixa(w - 0.03, 0.012, d - 0.03, 0, -h / 2 + 0.02, -d / 2, mat); [-1, 1].forEach((k) => Q.caixa(0.012, h - 0.03, d - 0.03, k * (w / 2 - 0.02), -0.005, -d / 2, mat)); Q.caixa(w - 0.03, h - 0.03, 0.012, 0, -0.005, -d + 0.02, mat);
    if (pux) Q.caixa(Math.min(0.12, w * 0.35), 0.012, 0.012, 0, 0, 0.016, pux, { r: 0.004 });
  });

  // ─────────────────────────── ARMÁRIO AÉREO ───────────────────────────
  function aereo(P, c, s) {
    const { K, W, H, D } = c, mdf = K.madeira(c.cor || s.cor || 0xf2efe8, 'mdf'), pux = K.metal(0x9aa0a6, 0.3), e = 0.015;
    P.caixa(W, e, D, 0, e / 2, 0, mdf); P.caixa(W, e, D, 0, H - e / 2, 0, mdf); [-1, 1].forEach((k) => P.caixa(e, H, D, k * (W / 2 - e / 2), H / 2, 0, mdf)); P.caixa(W, H, 0.006, 0, H / 2, -D / 2 + 0.003, mdf);
    if (!s.basc) P.caixa(W - 2 * e, e, D - 0.03, 0, H * 0.5, -0.01, mdf);   /* prateleira */
    if (s.basc) P.sub(0, H, D / 2, { movel: { chave: 'porta', tipo: 'porta', eixo: 'x', angulo: -1.4, rotulos: ['abrir a porta basculante', 'fechar a porta basculante'] } }, (Q) => { Q.caixa(W - 0.004, H - 0.004, 0.018, 0, -H / 2, 0.009, mdf, { tinta: true }); Q.caixa(0.16, 0.012, 0.014, 0, -H + 0.04, 0.025, pux, { r: 0.004 }); });
    /* [354ª] "deve ser possível colocar 3 portas nele [...] podendo escolher o lado de abertura das portas" e "os armários com duas portas,
       deve ser possível colocá-los com uma única porta, podendo escolher o lado" — obj.portasArm354 (1, 2 ou 3) e obj.ladoPortas354
       ('esquerda' | 'direita' = lado das dobradiças de todas; vazio = o de fábrica, alternado) — campos na janela de propriedades (objetos-354.js) */
    else { const o354 = c.obj || {}, n = Math.max(1, Math.min(4, Math.round(+o354.portasArm354 || s.portas))), LD = o354.ladoPortas354, w = (W - 0.004) / n; for (let i = 0; i < n; i++) { const dir = LD === 'direita' ? true : LD === 'esquerda' ? false : (i % 2 === 1 || (n === 3 && i === 2)); ladoPorta(P, -W / 2 + w * (i + 0.5), H / 2, D / 2 + 0.009, w - 0.003, H - 0.004, 0.018, mdf, 'porta' + i, dir, (Q, ox) => Q.caixa(0.012, 0.13, 0.014, ox + (dir ? -1 : 1) * (w / 2 - 0.04), -H / 2 + 0.1, 0.016, pux, { r: 0.004 })); } }
  }
  CC.reg('armario-parede', { rotulo: 'Armário de parede (aéreo)', icone: '🗄️', cat: 'casa', semEmpilhar: true, modelos: {
    portas2: { rotulo: 'Armário aéreo 2 portas — 80 × 35 × 60 cm (MDF branco)', info: 'Instalado a 1,50 m do piso; portas abrem (E)', w: 0.8, d: 0.35, h: 0.6, y0: 1.5, build: (P, c) => aereo(P, c, { portas: 2 }) },
    portas3: { rotulo: 'Armário aéreo 3 portas — 120 × 35 × 70 cm', w: 1.2, d: 0.35, h: 0.7, y0: 1.5, build: (P, c) => aereo(P, c, { portas: 3 }) },
    basculante: { rotulo: 'Armário aéreo basculante — 80 × 35 × 35 cm (porta abre para cima)', w: 0.8, d: 0.35, h: 0.35, y0: 1.75, build: (P, c) => aereo(P, c, { basc: true }) },
    madeira: { rotulo: 'Armário aéreo 2 portas de madeira — 80 × 33 × 60 cm', w: 0.8, d: 0.33, h: 0.6, y0: 1.5, build: (P, c) => aereo(P, c, { portas: 2, cor: 0x8a5a33 }) },
  } });

  // ─────────────────────────── ESPELHEIRA ───────────────────────────
  function espelheira(P, c) {
    const { K, W, H, D } = c, corpo = K.plastico(c.cor || 0xf4f4f2, 0.4), esp = K.metal(0xe8eef2, 0.04), e = 0.012;
    P.caixa(W, e, D, 0, e / 2, 0, corpo); P.caixa(W, e, D, 0, H - e / 2, 0, corpo); [-1, 1].forEach((k) => P.caixa(e, H, D, k * (W / 2 - e / 2), H / 2, 0, corpo)); P.caixa(W, H, 0.005, 0, H / 2, -D / 2 + 0.0025, corpo);
    [0.36, 0.68].forEach((f) => P.caixa(W - 2 * e, 0.006, D - 0.03, 0, H * f, -0.008, K.vidro(0xdfeeee, 0.5), { solta: true }));
    [[-0.12, 0.36, 0x2563eb], [-0.06, 0.36, 0xffffff], [0.02, 0.68, 0xd946ef], [0.1, 0.36, 0x16a34a]].forEach(([x, f, cor]) => P.cil(0.015, 0.015, 0.1, x * W / 0.6, H * f + 0.053, -0.01, K.plastico(cor, 0.4), { seg: 12 }));   /* frascos */
    ladoPorta(P, 0, H / 2, D / 2 + 0.006, W - 0.004, H - 0.004, 0.012, corpo, 'porta', true, (Q, ox) => { Q.caixa(W - 0.03, H - 0.03, 0.004, ox, 0, 0.008, esp, { solta: true }); });
  }
  CC.reg('espelheira', { rotulo: 'Armário com espelho (espelheira de banheiro)', icone: '🪞', cat: 'casa', semEmpilhar: true, modelos: {
    m60: { rotulo: 'Espelheira 60 × 14 × 55 cm (porta espelhada, 2 prateleiras de vidro)', w: 0.6, d: 0.14, h: 0.55, y0: 1.2, build: espelheira },
    m45: { rotulo: 'Espelheira 45 × 13 × 60 cm', w: 0.45, d: 0.13, h: 0.6, y0: 1.2, build: espelheira },
  } });

  // ─────────────────────────── CAMA ───────────────────────────
  function cama(P, c, s) {
    const { K, W, H, D, T } = c, mad = K.madeira(c.cor || 0x7a4a2a), lencol = K.tecido(s.lencol || 0xe8eef6), manta = K.tecido(s.manta || 0x6b7fa8), trav = K.tecido(0xf6f2ea);
    const hBase = s.box ? 0.33 : 0.3, hCol = s.colchao || 0.25, yC = hBase;
    if (s.box) { P.caixa(W, hBase - 0.05, D, 0, 0.05 + (hBase - 0.05) / 2, 0, K.tecido(0x3a3f47), { r: 0.01 }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => P.cil(0.025, 0.02, 0.05, a * (W / 2 - 0.06), 0.025, b * (D / 2 - 0.06), K.plastico(0x111111), { seg: 12 })); }
    else {
      [-1, 1].forEach((k) => P.caixa(0.03, 0.18, D, k * (W / 2 - 0.015), 0.22, 0, mad));   /* laterais */
      P.caixa(W, 0.18, 0.03, 0, 0.22, D / 2 - 0.015, mad); for (let i = 0; i < 9; i++) P.caixa(W - 0.06, 0.018, 0.07, 0, 0.27, -D / 2 + 0.1 + i * (D - 0.2) / 8, K.madeira(0xb08860));   /* estrado */
      [[-1, 1], [1, 1]].forEach(([a, b]) => P.caixa(0.05, 0.3, 0.05, a * (W / 2 - 0.025), 0.15, b * (D / 2 - 0.025), mad));
    }
    /* cabeceira */
    P.caixa(W + (s.box ? 0.04 : 0), s.box ? 1.1 : 0.95, 0.04, 0, (s.box ? 1.1 : 0.95) / 2, -D / 2 - 0.02, s.box ? K.tecido(0x8b7b6b) : mad, { r: 0.01 });
    if (s.box) for (let i = 0; i < Math.round(W / 0.25); i++) P.caixa(0.005, 0.7, 0.01, -W / 2 + 0.125 + i * 0.25, 0.75, -D / 2 + 0.002, K.tecido(0x7a6a5a));   /* gomos */
    /* colchão + lençol + manta + travesseiros */
    P.caixa(W - 0.02, hCol, D - 0.02, 0, yC + hCol / 2, 0, K.tecido(0xf2f2f2), { r: 0.03 });
    P.caixa(W, hCol * 0.4, D, 0, yC + hCol * 0.8, 0, lencol, { r: 0.02 });
    const zA = -0.21 * D, zB = D / 2 + 0.036, zM = (zA + zB) / 2, dM = zB - zA; P.caixa(W + 0.066, 0.03, dM, 0, yC + hCol + 0.01, zM, manta, { r: 0.012 });   /* [378ª] a manta vai até o caimento do pé (parava 5% antes e o pano da frente ficava solto) */
    [-1, 1].forEach((k) => P.caixa(0.012, hCol * 0.85, dM - 0.004, k * (W / 2 + 0.03), yC + hCol * 0.6, zM - 0.002, manta, { r: 0.004 }));   /* caimento lateral da manta */
    P.caixa(W + 0.06, hCol * 0.8, 0.012, 0, yC + hCol * 0.62, D / 2 + 0.03, manta, { r: 0.004 });
    P.caixa(W + 0.04, 0.04, 0.3, 0, yC + hCol + 0.018, -D * 0.12, lencol, { r: 0.02 });   /* dobra do lençol */
    const nT = W > 1.1 ? 2 : 1; for (let i = 0; i < nT; i++) { const x = nT === 1 ? 0 : (i ? 1 : -1) * W * 0.24; P.esfera(1, x, yC + hCol + 0.06, -D / 2 + 0.25, trav, { sx: W / nT * 0.42, sy: 0.07, sz: 0.2, seg: 18 }); }
  }
  CC.reg('cama', { rotulo: 'Cama (solteiro, casal, queen, king; madeira ou box)', icone: '🛏️', cat: 'casa', semEmpilhar: true, modelos: {
    solteiro: { rotulo: 'Cama de solteiro de madeira — colchão 88 × 188 cm', w: 0.94, d: 1.96, h: 0.95, build: (P, c) => cama(P, c, {}) },
    casal: { rotulo: 'Cama de casal de madeira — colchão 138 × 188 cm', w: 1.44, d: 1.96, h: 0.95, build: (P, c) => cama(P, c, { manta: 0x8a3c3c }) },
    casal_box: { rotulo: 'Cama box de casal — 138 × 188 cm, cabeceira estofada', w: 1.42, d: 1.9, h: 1.1, build: (P, c) => cama(P, c, { box: true, colchao: 0.28 }) },
    queen_box: { rotulo: 'Cama box queen — 158 × 198 cm', w: 1.62, d: 2.0, h: 1.1, build: (P, c) => cama(P, c, { box: true, colchao: 0.3, manta: 0x3d5a40 }) },
    king_box: { rotulo: 'Cama box king — 193 × 203 cm', w: 1.97, d: 2.05, h: 1.1, build: (P, c) => cama(P, c, { box: true, colchao: 0.32, manta: 0x5a4a7a }) },
  } });

  // ─────────────────────────── ROUPEIRO + VESTUÁRIO ───────────────────────────
  const CORES_ROUPA = [0x1f3a68, 0xc0392b, 0xf5f5f0, 0x2e7d32, 0x6d4c41, 0x111111, 0x8e44ad, 0xe0a800, 0x5d6d7e, 0xd35400];
  /* [363ª E] "as roupas devem poder ficar dentro do roupeiro, sem atravessar as portas e paredes" — a camisa tinha as mangas a ±30 cm do
     cabideiro (60 cm no total) num móvel de 55 cm de fundo: as mangas atravessavam a porta e o fundo. Agora as peças cabem no fundo útil
     (hd = metade da profundidade livre): as mangas caem junto do corpo e tudo fica entre o fundo e a porta. */
  function cabide(P, K, x, y, z, cor, tipo, i, hd) {
    hd = hd || 0.235; const lc = Math.min(0.21, hd - 0.02);
    const arame = K.metal(0x9aa0a6, 0.4); P.tubo([[x, y + 0.04, z], [x, y + 0.07, z], [x, y + 0.08, z - 0.015]], 0.002, arame, { curvo: true });
    P.tubo([[x, y, z - lc], [x, y + 0.035, z], [x, y, z + lc]], 0.0035, K.plastico(0x2b2d31), {});
    if (tipo === 'vazio') return;   /* [360ª] cabide sem roupa */
    const t = K.tecido(cor);
    if (tipo === 'calca') { P.caixa(0.015, 0.36, Math.min(0.38, lc * 1.8), x, y - 0.18, z, t); }
    else if (tipo === 'vestido') { P.caixa(0.02, 0.85, Math.min(0.36, lc * 1.7), x, y - 0.42, z, t, { r: 0.01 }); }
    else { const cw = Math.min(0.42, lc * 2), mz = Math.min(0.25, hd - 0.05); P.caixa(0.03, 0.68, cw, x, y - 0.34, z, t, { r: 0.012 }); P.caixa(0.026, 0.42, 0.08, x - 0.004, y - 0.25, z - mz, t, { rx: 0.08 }); P.caixa(0.026, 0.42, 0.08, x - 0.004, y - 0.25, z + mz, t, { rx: -0.08 }); }   /* camisa: corpo + mangas caídas junto do corpo */
  }
  function pilhaDobrada(P, K, x, y, z, w, d, n, cores, h0) { for (let i = 0; i < n; i++) P.caixa(w, h0 || 0.035, d, x + (i % 2 ? 0.004 : -0.004), y + (h0 || 0.035) * (i + 0.5), z, K.tecido(cores[i % cores.length]), { r: 0.008 }); }
  function roupeiro(P, c, s) {
    const { K, W, H, D } = c, mad = K.madeira(c.cor || s.cor || 0xf1ece4, 'mdf'), pux = K.metal(0xb0b5ba, 0.25), e = 0.018, nP = s.portas, wP = (W - 0.004) / nP;
    P.caixa(W, e, D, 0, 0.06, 0, mad); P.caixa(W, e, D, 0, H - e / 2, 0, mad); P.caixa(W, 0.06, 0.018, 0, 0.03, D / 2 - 0.03, mad); [-1, 1].forEach((k) => P.caixa(e, H, D, k * (W / 2 - e / 2), H / 2, 0, mad)); P.caixa(W, H, 0.006, 0, H / 2, -D / 2 + 0.003, mad);
    /* módulos: metade cabideiro, metade prateleiras/gavetas */
    const nMod = Math.max(2, Math.round(nP / 2) * (nP >= 3 ? 1 : 1)), wM = (W - 2 * e) / nMod;
    for (let m = 0; m < nMod; m++) {
      const x0 = -W / 2 + e + m * wM, xc = x0 + wM / 2;
      if (m > 0) P.caixa(e, H - 0.08, D - 0.02, x0, (H + 0.06) / 2, -0.005, mad);
      if (m % 2 === 0) {   /* cabideiro com roupas */
        P.caixa(wM - 0.01, e, D - 0.03, xc, H - 0.32, -0.01, mad);   /* maleiro */
        if (!(c.obj && c.obj.roupas360 && c.obj.roupas360.semDobradas)) pilhaDobrada(P, K, xc - wM * 0.22, H - 0.31, 0, wM * 0.38, D * 0.55, 4, [0xe8eef6, 0xf6e8d8, 0xd8e8f6, 0xf6f6f6], 0.05);   /* lençóis */
        P.cil(0.012, 0.012, wM - 0.02, xc, H - 0.4, 0, K.metal(0xc0c4c8, 0.25), { rz: Math.PI / 2, seg: 12 });
        /* [360ª] "colocar e tirar cabides. Colocar e tirar roupas" — obj.roupas360 = { cabides (por cabideiro), semRoupa (% dos cabides vazios), semDobradas } */
        const R360 = (c.obj && c.obj.roupas360) || {}, n = R360.cabides != null ? Math.max(0, Math.min(30, Math.round(+R360.cabides))) : Math.max(3, Math.floor((wM - 0.06) / 0.07)), sem = (+R360.semRoupa || 0) / 100;
        for (let i = 0; i < n; i++) cabide(P, K, x0 + 0.05 + (n > 1 ? i * (wM - 0.1) / (n - 1) : (wM - 0.1) / 2), H - 0.48, 0, CORES_ROUPA[(i + m * 3) % CORES_ROUPA.length], (i * 0.618 % 1) < sem ? 'vazio' : i % 4 === 3 ? 'calca' : i % 7 === 5 ? 'vestido' : 'camisa', i, D / 2 - 0.045);
      } else {   /* prateleiras com roupas dobradas e toalhas + gavetas embaixo */
        const nPr = 4; for (let i = 1; i <= nPr; i++) { const y = 0.06 + (H - 0.1) * (0.32 + i * 0.15); if (y < H - 0.05) P.caixa(wM - 0.01, e, D - 0.03, xc, y, -0.01, mad); }
        [[0.47, 'toalhas', [0xffffff, 0x4a90d9, 0xf5b7b1]], [0.62, 'camisetas', [0x111111, 0xc0392b, 0x1f3a68, 0xeeeeee]], [0.77, 'calcas', [0x1f3a68, 0x3e2723, 0x37474f]]].forEach(([f, , cores], k) => { if (c.obj && c.obj.roupas360 && c.obj.roupas360.semDobradas) return; const y = 0.06 + (H - 0.1) * (0.32 + (k + 1) * 0.15) + e / 2; pilhaDobrada(P, K, xc - wM * 0.2, y, 0, wM * 0.36, D * 0.6, k === 0 ? 3 : 4, cores, k === 0 ? 0.055 : 0.03); pilhaDobrada(P, K, xc + wM * 0.2, y, 0, wM * 0.36, D * 0.6, 3, cores.slice().reverse(), k === 0 ? 0.055 : 0.03); });
        if (s.gavetas) for (let g = 0; g < 2; g++) gaveta(P, xc, 0.17 + g * 0.2, D / 2 - 0.06, wM - 0.02, 0.18, D - 0.1, mad, 'gaveta' + m + '_' + g, pux);
      }
    }
    /* [363ª E] "O roupeiro de 3 portas, a porta que fica sem par deve ter as dobradiças na extremidade do roupeiro, não na parte de dentro" —
       com número ímpar de portas, a última (sem par) abre pela lateral do móvel */
    for (let i = 0; i < nP; i++) { const dir = i % 2 === 1 || (nP % 2 === 1 && i === nP - 1); ladoPorta(P, -W / 2 + 0.002 + wP * (i + 0.5), (H + 0.06) / 2, D / 2 + 0.01, wP - 0.003, H - 0.07, 0.018, mad, 'porta' + i, dir, (Q, ox) => Q.caixa(0.014, 0.4, 0.016, ox + (dir ? -1 : 1) * (wP / 2 - 0.04), 0.05, 0.018, pux, { r: 0.005 })); }
  }
  CC.reg('roupeiro', { rotulo: 'Roupeiro (guarda-roupa) com roupas', icone: '🚪', cat: 'casa', semEmpilhar: true, modelos: {
    portas2: { rotulo: 'Roupeiro 2 portas — 90 × 55 × 190 cm', info: 'Cabideiro com roupas, prateleiras com roupas dobradas e toalhas; portas abrem (E)', w: 0.9, d: 0.55, h: 1.9, build: (P, c) => roupeiro(P, c, { portas: 2 }) },
    portas3: { rotulo: 'Roupeiro 3 portas com 2 gavetas — 120 × 55 × 210 cm', w: 1.2, d: 0.55, h: 2.1, build: (P, c) => roupeiro(P, c, { portas: 3, gavetas: true }) },
    casal6: { rotulo: 'Roupeiro casal 6 portas com gavetas — 240 × 55 × 230 cm', w: 2.4, d: 0.55, h: 2.3, build: (P, c) => roupeiro(P, c, { portas: 6, gavetas: true }) },
    madeira3: { rotulo: 'Roupeiro de madeira 3 portas — 130 × 52 × 200 cm', w: 1.3, d: 0.52, h: 2.0, build: (P, c) => roupeiro(P, c, { portas: 3, gavetas: true, cor: 0x7a4a2a }) },
  } });

  // ─────────────────────────── ESCRIVANINHA ───────────────────────────
  function escrivaninha(P, c, s) {
    const { K, W, H, D } = c, mad = K.madeira(c.cor || s.cor || 0xd9c7a6, 'mdf'), pux = K.metal(0x9aa0a6, 0.3), e = 0.018;
    P.caixa(W, 0.025, D, 0, H - 0.0125, 0, mad, { tinta: true, r: 0.003 });
    P.caixa(e, H - 0.025, D - 0.02, -W / 2 + e / 2, (H - 0.025) / 2, 0, mad);
    if (s.gaveteiro) { const wG = 0.4, xG = W / 2 - wG / 2; [-1, 1].forEach((k) => P.caixa(e, H - 0.025, D - 0.02, xG + k * (wG / 2 - e / 2), (H - 0.025) / 2, 0, mad)); P.caixa(wG, e, D - 0.02, xG, 0.06, 0, mad); for (let g = 0; g < 3; g++) gaveta(P, xG, 0.17 + g * 0.17, D / 2 - 0.01, wG - 0.04, 0.15, D - 0.1, mad, 'gaveta' + g, pux); P.caixa(W - wG, e, D * 0.4, -wG / 2, 0.35, -D * 0.25, mad); }
    else { P.caixa(e, H - 0.025, D - 0.02, W / 2 - e / 2, (H - 0.025) / 2, 0, mad); P.caixa(W - 2 * e, 0.12, e, 0, H - 0.1, -D / 2 + 0.03, mad); P.caixa(0.055, 0.1, D - 0.07, 0, H - 0.075, 0, mad); [-1, 1].forEach((k) => P.caixa(0.0125, 0.02, D - 0.1, k * (W / 2 - 0.0245), H - 0.08, 0, pux));   /* [378ª] divisória e corrediças (as gavetas não encostavam em nada) */ [-1, 1].forEach((k) => gaveta(P, k * W / 4, H - 0.08, D / 2 - 0.02, W / 2 - 0.06, 0.08, D - 0.1, mad, 'gaveta' + (k > 0 ? 1 : 0), pux)); }
  }
  CC.reg('escrivaninha', { rotulo: 'Escrivaninha (casa)', icone: '🖋️', cat: 'casa', semEmpilhar: true, modelos: {
    gavetas2: { rotulo: 'Escrivaninha 100 × 50 × 75 cm com 2 gavetas', w: 1.0, d: 0.5, h: 0.75, build: (P, c) => escrivaninha(P, c, {}) },
    gaveteiro: { rotulo: 'Escrivaninha 120 × 55 × 75 cm com gaveteiro de 3 gavetas e prateleira', w: 1.2, d: 0.55, h: 0.75, build: (P, c) => escrivaninha(P, c, { gaveteiro: true, cor: 0xf2efe8 }) },
  } });

  // ─────────────────────────── SABONETEIRA ───────────────────────────
  function saboneteira(P, c, s) {
    const { K } = c;
    if (s.tipo === 'bancada') { P.torno([[0, 0], [0.045, 0], [0.055, 0.018], [0.05, 0.02], [0.04, 0.008], [0, 0.008]], 0, 0, 0, K.plastico(c.cor || 0xf6f4ef, 0.2), { seg: 32, sz: 0.72 }); for (let i = -2; i <= 2; i++) P.caixa(0.05, 0.003, 0.004, 0, 0.0095, i * 0.008, K.plastico(0xe8e6e0, 0.2)); P.caixa(0.07, 0.022, 0.045, 0, 0.021, 0, K.plastico(0xf0d4e4, 0.5), { r: 0.01 }); }
    else if (s.tipo === 'parede') { const inox = CC.M.inox(K); P.caixa(0.03, 0.04, 0.01, 0, 0.03, -0.055, inox, { r: 0.004 }); for (let i = 0; i < 7; i++) P.cil(0.0022, 0.0022, 0.11, -0.045 + i * 0.015, 0.012, 0, inox, { rx: Math.PI / 2, seg: 8 }); [-0.05, 0.05].forEach((z) => P.cil(0.0025, 0.0025, 0.1, 0, 0.012, z, inox, { rz: Math.PI / 2, seg: 8 })); P.caixa(0.075, 0.022, 0.05, 0, 0.026, 0, K.plastico(0xfaf3d0, 0.5), { r: 0.01 }); }
    else { const corpo = K.vidro(0xf8f8ff, 0.35); P.torno([[0, 0], [0.032, 0], [0.034, 0.01], [0.034, 0.13], [0.012, 0.15], [0.012, 0.16], [0, 0.16]], 0, 0, 0, corpo, { seg: 28, solta: true }); P.cil(0.03, 0.03, 0.08, 0, 0.05, 0, K.plastico(0xf0a0c0, 0.3), { seg: 24 }); P.cil(0.012, 0.012, 0.025, 0, 0.17, 0, K.plastico(0x222222), { seg: 14 }); P.caixa(0.05, 0.012, 0.014, 0.018, 0.185, 0, K.plastico(0x222222), { r: 0.004 }); }
  }
  CC.reg('saboneteira', { rotulo: 'Saboneteira (bancada, parede, dispenser)', icone: '🧼', cat: 'saude', mao: true, modelos: {
    bancada: { rotulo: 'Saboneteira de bancada de cerâmica com sabonete', w: 0.11, d: 0.08, h: 0.032, build: (P, c) => saboneteira(P, c, { tipo: 'bancada' }) },
    parede: { rotulo: 'Saboneteira de parede aramada (inox) com sabonete', w: 0.11, d: 0.12, h: 0.06, y0: 1.0, build: (P, c) => saboneteira(P, c, { tipo: 'parede' }) },
    dispenser: { rotulo: 'Dispenser de sabonete líquido (bomba) 300 mL', w: 0.07, d: 0.07, h: 0.2, build: (P, c) => saboneteira(P, c, { tipo: 'dispenser' }) },
  } });

  // ─────────────────────────── LIMPEZA: VASSOURA, PÁ, RODO ───────────────────────────
  /* em pé (cabo vertical), base em y = 0 */
  function vassoura(P, c, s) {
    const { K } = c, cabo = K.plastico(s.caboCor || 0x2e7d32, 0.4), L0 = 1.2;
    P.cil(0.0115, 0.0115, L0, 0, 0.12 + L0 / 2, 0, cabo, { seg: 12 }); P.cil(0.013, 0.013, 0.02, 0, 0.12 + L0, 0, K.plastico(0x111111), { seg: 12 });
    P.caixa(0.3, 0.04, 0.045, 0, 0.11, 0, K.plastico(s.baseCor || 0x2e7d32, 0.4), { r: 0.01 });
    const cer = s.piacava ? K.tecido(0x8b5e2b) : K.plastico(0xf2c94c, 0.8);
    for (let i = 0; i < 15; i++) for (let j = 0; j < 3; j++) P.caixa(0.016, 0.1, 0.01, -0.13 + i * 0.0185, 0.045, -0.013 + j * 0.013, cer, { rz: (i - 7) * 0.012 });
  }
  function pa(P, c, s) {
    const { K } = c, pl = K.plastico(s.cor || 0x1e5aa8, 0.45);
    if (s.longo) {
      P.cil(0.011, 0.011, 0.75, 0, 0.12 + 0.375, -0.02, K.metal(0xc0c4c8, 0.3), { seg: 12 }); P.caixa(0.04, 0.03, 0.03, 0, 0.88, -0.02, pl, { r: 0.008 });
      P.caixa(0.27, 0.005, 0.2, 0, 0.0025, 0.08, pl); [-1, 1].forEach((k) => P.caixa(0.005, 0.12, 0.2, k * 0.133, 0.06, 0.08, pl)); P.caixa(0.27, 0.12, 0.005, 0, 0.06, -0.02, pl);
      P.sub(0, 0.12, -0.02, { movel: { chave: 'tampa', tipo: 'porta', eixo: 'x', angulo: 1.2, rotulos: ['abrir a tampa basculante', 'fechar a tampa basculante'] } }, (Q) => Q.caixa(0.27, 0.005, 0.2, 0, 0, 0.1, pl));
    } else {
      P.caixa(0.24, 0.004, 0.2, 0, 0.002, 0.03, pl, { rx: 0.05 }); [-1, 1].forEach((k) => P.caixa(0.004, 0.04, 0.2, k * 0.118, 0.02, 0.03, pl)); P.caixa(0.24, 0.05, 0.005, 0, 0.025, -0.07, pl);
      P.caixa(0.03, 0.025, 0.14, 0, 0.035, -0.14, pl, { r: 0.008, rx: -0.15 }); P.toro(0.011, 0.0035, 0, 0.0242, -0.218, pl, { rx: Math.PI / 2 - 0.15, seg: 14, segT: 6 });
    }
  }
  function rodo(P, c, s) {
    const { K } = c, L0 = 1.2, cabo = K.metal(0xd8dadc, 0.35); P.cil(0.011, 0.011, L0, 0, 0.06 + L0 / 2, 0, cabo, { seg: 12 }); P.cil(0.013, 0.013, 0.03, 0, 0.06 + L0, 0, K.plastico(0xd32f2f), { seg: 12 });
    P.caixa(s.w, 0.04, 0.03, 0, 0.05, 0, K.plastico(0xd32f2f, 0.4), { r: 0.006 }); P.caixa(s.w - 0.004, 0.035, 0.006, 0, 0.0175, 0, K.borracha(0x111111));
  }
  CC.reg('vassoura', { rotulo: 'Vassoura', icone: '🧹', cat: 'casa', mao: true, modelos: {
    pelo: { rotulo: 'Vassoura de cerdas de plástico (pelo) — base 30 cm, cabo 1,20 m', w: 0.3, d: 0.05, h: 1.34, build: (P, c) => vassoura(P, c, {}) },
    piacava: { rotulo: 'Vassoura de piaçava — base 30 cm, cabo de madeira', w: 0.3, d: 0.05, h: 1.34, build: (P, c) => vassoura(P, c, { piacava: true, caboCor: 0x9c6b3e, baseCor: 0x9c6b3e }) },
  } });
  CC.reg('pa-lixo', { rotulo: 'Pá de lixo', icone: '🧹', cat: 'casa', mao: true, modelos: {
    curta: { rotulo: 'Pá de lixo de cabo curto (plástico)', w: 0.24, d: 0.32, h: 0.06, build: (P, c) => pa(P, c, {}) },
    longa: { rotulo: 'Pá de lixo de cabo longo com tampa basculante — 90 cm', w: 0.28, d: 0.22, h: 0.9, build: (P, c) => pa(P, c, { longo: true }) },
  } });
  CC.reg('rodo', { rotulo: 'Rodo', icone: '🧽', cat: 'casa', mao: true, modelos: {
    r40: { rotulo: 'Rodo de borracha 40 cm, cabo de alumínio 1,20 m', w: 0.4, d: 0.03, h: 1.29, build: (P, c) => rodo(P, c, { w: 0.4 }) },
    r60: { rotulo: 'Rodo de borracha 60 cm (dupla lâmina)', w: 0.6, d: 0.03, h: 1.29, build: (P, c) => rodo(P, c, { w: 0.6 }) },
  } });

  // ─────────────────────────── TOALHAS ───────────────────────────
  function texXadrez(K, cor1, cor2, chave) { return K.textura('xad' + chave, (g, w, h) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h); const n = 8, t = w / n; g.fillStyle = cor1; for (let i = 0; i < n; i++) g.fillRect(i * t, 0, t / 2, h); g.globalAlpha = 0.6; g.fillStyle = cor2; for (let j = 0; j < n; j++) g.fillRect(0, j * t, w, t / 2); g.globalAlpha = 1; }, 256, 256, { roughness: 0.92 }); }
  function toalhaMesa(P, c, s) {
    const { K, W, D } = c, cai = s.caimento || 0.25, mat = s.padrao === 'xadrez' ? texXadrez(K, '#c0392b', '#c0392b', 'vm') : s.padrao === 'renda' ? K.tecido(0xf4efe2) : K.tecido(c.cor || s.cor || 0xf2f2ee);
    if (s.caminho) { P.caixa(W, 0.003, D, 0, 0.0015, 0, mat); [-1, 1].forEach((k) => { P.caixa(0.04, 0.003, D, k * (W / 2 + 0.02), 0.0015, 0, mat); }); for (let i = 0; i < 14; i++) [-1, 1].forEach((k) => P.caixa(0.002, 0.04, 0.003, k * (W / 2 - 0.01) + 0, -0.02, -D / 2 + 0.02 + i * (D - 0.04) / 13, K.tecido(0xd4af37))); return; }
    const tW = W - 2 * cai, tD = D - 2 * cai;   /* W × D = toalha aberta; o tampo coberto = W − 2·caimento */
    P.caixa(tW, 0.003, tD, 0, 0.0015, 0, mat);
    [-1, 1].forEach((k) => { P.caixa(tW + 0.01, cai, 0.004, 0, -cai / 2 + 0.002, k * (tD / 2 + 0.003), mat); P.caixa(0.004, cai, tD + 0.01, k * (tW / 2 + 0.003), -cai / 2 + 0.002, 0, mat); });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => P.caixa(0.03, cai * 0.9, 0.03, a * (tW / 2 + 0.006), -cai * 0.45, b * (tD / 2 + 0.006), mat, { r: 0.012 }));   /* dobra das quinas */
    if (s.padrao === 'renda') for (let i = 0; i < 30; i++) [-1, 1].forEach((k) => P.toro(0.012, 0.0015, -tW / 2 + i * tW / 29, -cai + 0.005, k * (tD / 2 + 0.006), K.tecido(0xf8f4ea), { seg: 10 }));
  }
  CC.reg('toalha-mesa', { rotulo: 'Toalha de mesa / caminho de mesa', icone: '🧺', cat: 'casa', mao: true, modelos: {
    retangular_4: { rotulo: 'Toalha de mesa retangular 1,40 × 2,00 m (mesa de 4 lugares, caimento 25 cm), xadrez', info: 'Coloque a elevação na altura do tampo da mesa', w: 1.4, d: 2.0, h: 0.25, y0: 0.75, build: (P, c) => toalhaMesa(P, c, { padrao: 'xadrez' }) },
    lisa_6: { rotulo: 'Toalha de mesa lisa 1,60 × 2,50 m (6 lugares)', w: 1.6, d: 2.5, h: 0.25, y0: 0.75, build: (P, c) => toalhaMesa(P, c, { cor: 0xf2f2ee }) },
    renda_redonda: { rotulo: 'Toalha de renda 1,50 × 1,50 m', w: 1.5, d: 1.5, h: 0.25, y0: 0.75, build: (P, c) => toalhaMesa(P, c, { padrao: 'renda' }) },
    caminho: { rotulo: 'Caminho de mesa 35 × 160 cm (franja dourada)', w: 0.35, d: 1.6, h: 0.004, y0: 0.75, build: (P, c) => toalhaMesa(P, c, { caminho: true, cor: 0x7a2e2e }) },
  } });
  /** [375ª F] Pano único dobrado sobre uma barra: ha = queda da frente, hb = queda de trás, (yB, zB, rB) = eixo e raio de apoio, e = espessura.
   *  O caimento forma pregas suaves que crescem para baixo; as bordas são fechadas (o pano tem espessura). */
  function panoNaBarra(T, w, ha, hb, yB, zB, rB, e) {
    const nx = 26, arco = Math.PI * rB, L = ha + arco + hb, us = []; for (let i = 0; i <= 14; i++) us.push(ha * i / 14); for (let i = 1; i <= 10; i++) us.push(ha + arco * i / 10); for (let i = 1; i <= 14; i++) us.push(ha + arco + hb * i / 14);
    const pt = (u, x) => { const pr = (q) => 0.0075 * q * (Math.sin(x * 34) + 0.5 * Math.sin(x * 61 + 1)); let y, z, ny, nz;
      if (u < ha) { const q = 1 - u / ha; y = yB - ha + u; z = zB + rB + 0.004 * q + Math.abs(pr(q)) * 0.9; ny = 0; nz = 1; } else if (u <= ha + arco) { const a = (u - ha) / rB; y = yB + rB * Math.sin(a); z = zB + rB * Math.cos(a); ny = Math.sin(a); nz = Math.cos(a); } else { const q = (u - ha - arco) / hb; y = yB - hb * q; z = zB - rB - 0.002 * q - Math.abs(pr(q)) * 0.35; ny = 0; nz = -1; }
      return [y, z, ny, nz]; };
    const pos = [], uv = [], idx = [], N = nx + 1, R = us.length;
    [1, 0].forEach((fora) => us.forEach((u) => { for (let i = 0; i <= nx; i++) { const x = -w / 2 + w * i / nx, p = pt(u, x); pos.push(x, p[0] + p[2] * e * fora, p[1] + p[3] * e * fora); uv.push(i / nx, u / L); } }));
    const f = (k, r, i) => k * R * N + r * N + i;
    for (let r = 0; r < R - 1; r++) for (let i = 0; i < nx; i++) { idx.push(f(0, r, i), f(0, r, i + 1), f(0, r + 1, i), f(0, r, i + 1), f(0, r + 1, i + 1), f(0, r + 1, i)); idx.push(f(1, r, i), f(1, r + 1, i), f(1, r, i + 1), f(1, r, i + 1), f(1, r + 1, i), f(1, r + 1, i + 1)); }
    const g0 = new T.BufferGeometry(); g0.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g0.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g0.setIndex(idx); g0.computeVertexNormals();
    const bp = [], bu = [], q = (a, b, c, d) => [a, b, c, a, c, d].forEach((v) => { bp.push(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]); bu.push(uv[v * 2], uv[v * 2 + 1]); });   /* bainhas (4 bordas) */
    for (let r = 0; r < R - 1; r++) { q(f(0, r, 0), f(0, r + 1, 0), f(1, r + 1, 0), f(1, r, 0)); q(f(0, r, nx), f(1, r, nx), f(1, r + 1, nx), f(0, r + 1, nx)); }
    for (let i = 0; i < nx; i++) { q(f(0, 0, i), f(1, 0, i), f(1, 0, i + 1), f(0, 0, i + 1)); q(f(0, R - 1, i), f(0, R - 1, i + 1), f(1, R - 1, i + 1), f(1, R - 1, i)); }
    const g1 = new T.BufferGeometry(); g1.setAttribute('position', new T.Float32BufferAttribute(bp, 3)); g1.setAttribute('uv', new T.Float32BufferAttribute(bu, 2)); g1.computeVertexNormals();
    const I = new T.Matrix4(); return ObjDet.juntar(T, [{ geo: g0, m: I }, { geo: g1, m: I }]);
  }
  function toalhaBanho(P, c, s) {
    const { K } = c, t = K.tecido(c.cor || s.cor || 0x4a90d9), barra = K.tecido(0xffffff);
    /* [375ª F] "o modelo da toalha deve fazer a volta na haste horizontal. E deve ser um pedaço de tecido único": eram duas placas soltas, uma
       de cada lado da barra. Agora é uma faixa só, que sobe pela frente, contorna a barra e desce por trás (ver panoNaBarra). */
    if (s.pendurada) {
      const w = s.w, zB = -0.01, rB = 0.0115, ix = K.pintado(0xccd2d8); P.cil(rB, rB, w + 0.1, 0, s.h, zB, ix, { rz: Math.PI / 2, seg: 14 });
      [-1, 1].forEach((k) => { P.caixa(0.018, 0.034, 0.05, k * (w / 2 + 0.059), s.h, -0.02, ix, { r: 0.005 }); P.caixa(0.034, 0.05, 0.006, k * (w / 2 + 0.059), s.h, -0.0425, ix, { r: 0.002 }); });
      const hx = '#' + (c.cor || s.cor || 0x4a90d9).toString(16).padStart(6, '0'), fe = K.textura('toalha375' + hx, (g, tw, th) => { g.fillStyle = hx; g.fillRect(0, 0, tw, th); for (let i = 0; i < 5200; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.10)' : 'rgba(0,0,0,.08)'; g.fillRect(Math.random() * tw, Math.random() * th, 1.5, 2.5); } [0.07, 0.93].forEach((v) => { g.fillStyle = '#f7f7f2'; g.fillRect(0, th * v - 7, tw, 14); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(0, th * v - 8, tw, 1.5); g.fillRect(0, th * v + 7, tw, 1.5); }); }, 256, 512, { roughness: 0.95 });
      if (fe.userData) fe.userData.manterTextura = true; P.add(panoNaBarra(c.T, w - 0.06, s.h - 0.04, s.h - 0.1, s.h, zB, rB + 0.0006, 0.0045), fe, 0, 0, 0); return; }
    const n = s.n || 1; for (let i = 0; i < n; i++) { P.caixa(s.w, 0.03, s.d, (i % 2 ? 0.004 : 0), 0.015 + i * 0.03, 0, i % 2 ? K.tecido(0xf5f5f0) : t, { r: 0.012 }); P.caixa(s.w + 0.002, 0.012, 0.03, 0, 0.015 + i * 0.03, s.d / 2 - 0.03, barra); }
  }
  CC.reg('toalha', { rotulo: 'Toalha de banho / rosto', icone: '🧻', cat: 'casa', mao: true, modelos: {
    banho_dobrada: { rotulo: 'Toalha de banho dobrada (70 × 140 cm aberta)', w: 0.35, d: 0.28, h: 0.03, build: (P, c) => toalhaBanho(P, c, { w: 0.35, d: 0.28 }) },
    rosto_dobrada: { rotulo: 'Toalha de rosto dobrada (48 × 80 cm aberta)', w: 0.24, d: 0.2, h: 0.03, build: (P, c) => toalhaBanho(P, c, { w: 0.24, d: 0.2, cor: 0xf5b7b1 }) },
    pilha: { rotulo: 'Pilha de 4 toalhas dobradas', w: 0.36, d: 0.28, h: 0.12, build: (P, c) => toalhaBanho(P, c, { w: 0.35, d: 0.28, n: 4 }) },
    pendurada: { rotulo: 'Toalha de banho pendurada no toalheiro de barra (60 cm)', w: 0.72, d: 0.07, h: 0.72, y0: 0.9, build: (P, c) => toalhaBanho(P, c, { pendurada: true, w: 0.6, h: 0.7 }) },
  } });

  window.CasaMobilia = { aereo, espelheira, cama, roupeiro, escrivaninha, saboneteira, vassoura, pa, rodo, toalhaMesa, toalhaBanho, gaveta, ladoPorta };
})();
