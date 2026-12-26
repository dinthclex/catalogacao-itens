/* =====================================================================================================================
 * [206ª] CIDADE POR TEXTO (prompts 1 e 2) — leitor de mapa ASCII da cidade em quadras + edificações RESIDENCIAIS e INDUSTRIAIS.
 *
 * GERADOR ('gerador-cidade', Objetos da cidade): um totem que, no painel, recebe o mapa em texto. Cada caractere é UMA célula:
 *   linhas com '-' ou '=' são linhas de RUA (13 m; 23 m se houver '=' = avenida); linhas com '~' ou 'e' são linhas de TRILHO (18 m);
 *   colunas com '|', '!' ou '+' são colunas de RUA (13 m; 23 m com '!'); as demais linhas/colunas são de QUADRA (lado configurável,
 *   80 m por padrão). '+' = cruzamento; '#' = rua atravessando o trilho (passagem de nível); 'e' = trilho com estação.
 *   Letras nas células de quadra = o que ocupa a quadra (legenda abaixo). O gerador junta as células seguidas em trechos únicos de rua,
 *   dimensiona cada cruzamento pelas vias que chegam nele, põe semáforos nos cruzamentos de 3 ou 4 braços, postes nas calçadas, pontos de
 *   ônibus nas avenidas, carros autônomos e pedestres; vira cada edificação de frente para a rua vizinha (sul, norte, leste, oeste);
 *   junta células 'M' vizinhas num único terreno com relevo; trilhos viram uma linha 'reta' com estações e VLT (ou metrô, quadra ≥ 130 m).
 *   Tudo o que é gerado leva obj.geradoPor = id do gerador ("Remover o que foi gerado" apaga só isso).
 * TIPOLOGIAS (prompt 1): o gerador fecha as 5 — EMERGENCY (H, h, B, P), INFRASTRUCTURE (G, E, S), COMMERCIAL (A, T, C, F),
 *   INDUSTRIAL (I, i) e RESIDENTIAL (R, b, r) — com os novos tipos 'predio-residencial' (torre de 16 andares com varandas, bloco de
 *   8 andares, sobrado) e 'galpao-industrial' (galpão logístico com docas, escritório, chaminé e silos; fábrica com cobertura shed).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, { registrar } = OD, TAU = Math.PI * 2, PI = Math.PI, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };

  // ─────────────────────────── texturas de fachada (canvas) ───────────────────────────
  /** Fachada residencial: nAnd andares × nVaos vãos; varanda = porta-balcão mais escura no meio; térreo com portaria. */
  const desFachRes = (nAnd, nVaos, cor, cfg) => (g, w, h) => {
    const fh = h / nAnd, vw = w / nVaos; g.fillStyle = cor; g.fillRect(0, 0, w, h);
    for (let a = 0; a < nAnd; a++) {
      const y0 = a * fh, terreo = a === nAnd - 1;
      g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(0, y0 + fh - 3, w, 3);   /* friso da laje */
      for (let v = 0; v < nVaos; v++) {
        const x0 = v * vw; if (terreo && cfg.portaria && Math.abs(v - (nVaos - 1) / 2) < 0.6) { g.fillStyle = '#3f2a1c'; g.fillRect(x0 + vw * 0.2, y0 + fh * 0.2, vw * 0.6, fh * 0.8); g.fillStyle = '#9fc4dc'; g.fillRect(x0 + vw * 0.27, y0 + fh * 0.27, vw * 0.46, fh * 0.45); continue; }
        const porta = cfg.varanda && v % 2 === 1 && !terreo, ww = porta ? 0.56 : 0.5, hh = porta ? 0.78 : 0.42, yy = porta ? 0.16 : 0.26;
        g.fillStyle = '#e5e7eb'; g.fillRect(x0 + vw * (0.5 - ww / 2) - 2, y0 + fh * yy - 2, vw * ww + 4, fh * hh + 4);
        const aceso = hash(a, v) < 0.15; g.fillStyle = aceso ? '#f2d28a' : (hash(v, a) < 0.5 ? '#5b7a91' : '#45657d'); g.fillRect(x0 + vw * (0.5 - ww / 2), y0 + fh * yy, vw * ww, fh * hh);
        g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x0 + vw * 0.5 - 1, y0 + fh * yy, 2, fh * hh);
        if (!porta && !terreo) { g.fillStyle = '#d6d3d1'; g.fillRect(x0 + vw * (0.5 - ww / 2) - 3, y0 + fh * (yy + hh), vw * ww + 6, 4); }   /* peitoril */
      }
    }
  };
  const desChapa = (cor) => (g, w, h) => { g.fillStyle = cor; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x, 0, 3, h); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x + 6, 0, 2, h); } };
  const desEnrolar = (g, w, h) => { g.fillStyle = '#9ca3af'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 6) { g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(0, y, w, 1.5); g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(0, y + 2, w, 1); } };
  /* [378ª] "partes incoerentes": o desenho da chapa, do tijolo e da telha era esticado sobre a face inteira — no galpão de 40 m cada onda da chapa tinha 5 m, e na
     fábrica cada tijolo tinha 8 m. Agora os desenhos se repetem em METROS: onda de 25 cm, tijolo de 24 × 7 cm, telha de 20 × 40 cm, régua da porta de 8 cm. */
  const emMetros = (c, chave, des, tu, tv) => (window.ObjDet && ObjDet.texMetro ? ObjDet.texMetro(c, chave, des, tu, tv, { roughness: 0.7 }) : c.K.textura(chave, des, 128, 128));
  const deitado = (des) => (g, w, h) => { g.save(); g.translate(0, h); g.rotate(-PI / 2); des(g, h, w); g.restore(); };   /* ondas na outra direção (sempre no sentido da água) */
  const chapaM = (c, cor, deitada) => emMetros(c, 'chapa378' + cor + (deitada ? 'D' : ''), deitada ? deitado(desChapa(cor)) : desChapa(cor), 2, 2);
  const tijoloM = (c) => emMetros(c, 'tijolo378', (g, w, h) => { g.fillStyle = '#8b3a26'; g.fillRect(0, 0, w, h); for (let r = 0; r < h / 8; r++) for (let i = 0; i <= w / 16; i++) { g.fillStyle = ['#8b3a26', '#94402a', '#7f3421', '#9a4730'][(r * 7 + i * 3) % 4]; g.fillRect(i * 16 - (r % 2 ? 8 : 0), r * 8, 16, 8); } g.fillStyle = '#c9b9a6'; for (let r = 0; r < h / 8; r++) { g.fillRect(0, r * 8, w, 1.2); for (let i = 0; i <= w / 16; i++) g.fillRect(i * 16 - (r % 2 ? 8 : 0), r * 8, 1.2, 8); } }, 1.92, 1.12);
  const telhaM = (c) => emMetros(c, 'telha378', (g, w, h) => { g.fillStyle = '#9a3b22'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(0,0,0,0.25)'; g.fillRect(x, 0, 4, h); g.fillStyle = 'rgba(255,220,190,0.14)'; g.fillRect(x + 8, 0, 4, h); } for (let y = 0; y < h; y += 32) { g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, y, w, 4); } }, 1.6, 1.6);
  const enrolarM = (c) => emMetros(c, 'enrolar378', (g, w, h) => { g.fillStyle = '#9ca3af'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 8) { g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(0, y, w, 2); g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(0, y + 3, w, 2); } }, 1.28, 1.28);
  const desJanelasEsc = (g, w, h) => { g.fillStyle = '#e7e5e4'; g.fillRect(0, 0, w, h); for (let a = 0; a < 2; a++) for (let v = 0; v < 6; v++) { g.fillStyle = '#6b8aa3'; g.fillRect(v * w / 6 + 6, a * h / 2 + 10, w / 6 - 12, h / 2 - 24); } };

  // ─────────────────────────── PRÉDIO RESIDENCIAL ───────────────────────────
  function predioRes(P, c, cfg) {
    const { K, T } = c, W = c.W, D = c.D, nA = cfg.andares, pe = cfg.pe, ter = cfg.terreo, Hc = ter + (nA - 1) * pe, cor = cfg.cor;
    const wall = K.pintado(parseInt(cor.slice(1), 16));
    P.caixa(W - 0.2, Hc, D - 0.2, 0, Hc / 2, 0, wall);
    const fr = K.textura('res_f_' + cfg.id, desFachRes(nA, cfg.vaosF, cor, { varanda: cfg.varanda, portaria: true }), 512, Math.min(1024, 64 * nA));
    const fs = K.textura('res_s_' + cfg.id, desFachRes(nA, cfg.vaosS, cor, { varanda: false }), 256, Math.min(1024, 64 * nA));
    P.plano(W, Hc, 0, Hc / 2, D / 2 + 0.01, fr); P.plano(W, Hc, 0, Hc / 2, -D / 2 - 0.01, cfg.fundos ? fr : fs, { ry: PI });
    P.plano(D, Hc, W / 2 + 0.01, Hc / 2, 0, fs, { ry: PI / 2 }); P.plano(D, Hc, -W / 2 - 0.01, Hc / 2, 0, fs, { ry: -PI / 2 });
    /* varandas: laje + guarda-corpo de vidro em cada andar (frente e, se houver, fundos) */
    if (cfg.varanda) {
      const conc = K.pintado(0xd6d3d1), gv = K.vidro(0xbfdbfe, 0.35), lados = cfg.fundos ? [1, -1] : [1];
      for (let a = 1; a < nA; a++) { const y = ter + (a - 1) * pe; lados.forEach((s) => { P.caixa(W * 0.86, 0.14, 1.4, 0, y - 0.07, s * (D / 2 + 0.7), conc); P.caixa(W * 0.86, 1.0, 0.04, 0, y + 0.5, s * (D / 2 + 1.38), gv); P.caixa(W * 0.86, 0.05, 0.08, 0, y + 1.02, s * (D / 2 + 1.38), K.metal(0x9ca3af, 0.3)); }); }
    }
    /* cobertura: platibanda, caixa d'água, casa de máquinas do elevador */
    P.caixa(W, 1.0, D, 0, Hc + 0.5, 0, K.pintado(0xa8a29e)); P.caixa(W - 0.6, 0.1, D - 0.6, 0, Hc + 1.02, 0, K.pintado(0x57534e));
    P.caixa(Math.min(6, W * 0.3), 3.2, Math.min(5, D * 0.4), 0, Hc + 2.6, -D * 0.1, wall); P.caixa(Math.min(6, W * 0.3) + 0.3, 0.2, Math.min(5, D * 0.4) + 0.3, 0, Hc + 4.3, -D * 0.1, K.pintado(0x78716c));
    /* térreo: marquise, portão e guarita, floreiras */
    P.caixa(6, 0.25, 2.6, 0, ter - 0.6, D / 2 + 1.3, K.pintado(0xf5f5f4)); [-2.6, 2.6].forEach((x) => P.cil(0.08, 0.08, ter - 0.6, x, (ter - 0.6) / 2, D / 2 + 2.4, K.metal(0x6b7280)));
    if (cfg.muro) { const zz = D / 2 + cfg.muro; [-1, 1].forEach((s) => P.caixa(W / 2 - 3, 1.8, 0.15, s * (W / 4 + 1.5), 0.9, zz, K.pintado(0xe7e5e4))); P.caixa(5.6, 2.0, 0.05, 0, 1.0, zz, K.metal(0x374151, 0.4)); P.caixa(1.8, 2.6, 1.8, W / 2 - 1.2, 1.3, zz - 1.2, K.vidro(0x8fb3c8, 0.5)); }
    [-1, 1].forEach((s) => { P.caixa(4, 0.5, 1, s * (W / 2 - 3), 0.25, D / 2 + 1.2, K.pintado(0x57534e)); P.esfera(0.55, s * (W / 2 - 3), 0.8, D / 2 + 1.2, K.planta(0x2f7d32)); });
    void T;
  }
  function sobrado(P, c) {
    const { K } = c, W = c.W, D = c.D, hw = 8, hd = 9, z0 = -D / 2 + hd / 2 + 1, h = 5.8, cor = c.obj && c.obj.corParede ? c.obj.corParede : ['#f5e6c8', '#e7f0e3', '#f3e1e1', '#e2e8f0', '#fde68a'][Math.floor(hash(c.obj ? (c.obj.x || 0) : 0, c.obj ? (c.obj.y || 0) : 0) * 5)];
    const parede = K.pintado(parseInt(cor.slice(1), 16)), telha = telhaM(c);
    P.caixa(hw, h, hd, 0, h / 2, z0, parede);
    /* telhado de 2 águas (cumeeira no eixo x) + oitões */
    const rise = 2.0, run = hd / 2 + 0.5, L = Math.hypot(run, rise), th = Math.atan2(rise, run);
    [1, -1].forEach((s) => P.caixa(hw + 0.8, 0.12, L, 0, h + rise / 2, z0 + s * run / 2, telha, { rx: s * th }));
    const sh = new c.T.Shape(); sh.moveTo(-hd / 2, 0); sh.lineTo(hd / 2, 0); sh.lineTo(0, rise); sh.lineTo(-hd / 2, 0);
    [-1, 1].forEach((s) => P.extrudar(sh, 0.2, s * (hw / 2 - 0.1), h, z0, parede, { ry: PI / 2 }));
    /* fachada: janelas, porta, portão basculante da garagem, beiral */
    const vid = K.vidro(0x6b8aa3, 0.8), esq = K.pintado(0xf8fafc), zf = z0 + hd / 2 + 0.03;
    [[-2.2, 4.3], [2.0, 4.3], [2.4, 1.4]].forEach(([x, y]) => { P.caixa(1.5, 1.2, 0.05, x, y, zf, esq); P.caixa(1.35, 1.05, 0.06, x, y, zf + 0.01, vid); });
    P.caixa(1.0, 2.15, 0.06, 0.2, 1.08, zf, K.madeira(0x6b4a2b)); P.caixa(3.0, 2.3, 0.06, -2.3, 1.15, zf, K.textura('portao_bascul', desEnrolar, 64, 64));
    P.caixa(hw + 0.6, 0.15, 1.2, 0, 3.0, zf + 0.5, K.pintado(0xe7e5e4));   /* laje/beiral do térreo (varanda do 2º andar) */
    P.caixa(hw + 0.6, 0.9, 0.06, 0, 3.6, zf + 1.07, K.metal(0x374151, 0.4));
    /* lote: muro baixo com portão, garagem, jardim */
    const zm = D / 2 - 0.1; [-1, 1].forEach((s) => P.caixa(W / 2 - 2.0, 1.2, 0.15, s * (W / 4 + 1.0), 0.6, zm, K.pintado(0xd6d3d1))); P.caixa(3.6, 1.3, 0.04, -2.3, 0.65, zm, K.metal(0x1f2937, 0.4));
    [-1, 1].forEach((s) => P.caixa(0.12, 1.2, D, s * (W / 2 - 0.06), 0.6, 0, K.pintado(0xd6d3d1)));
    P.caixa(W - 0.4, 0.04, D - hd - 1.2, 0, 0.02, (zf + zm) / 2, K.planta(0x3f8f3f)); P.caixa(3.0, 0.05, D - hd - 1.2, -2.3, 0.03, (zf + zm) / 2, K.pintado(0x9ca3af));
    P.esfera(0.9, 2.6, 1.0, (zf + zm) / 2, K.planta(0x2f7d32)); P.cil(0.6, 0.6, 1.0, -3.2, 6.6, z0 - 2.5, K.pintado(0x1e3a8a), { seg: 14 });   /* caixa d'água */
  }

  // ─────────────────────────── GALPÃO INDUSTRIAL ───────────────────────────
  function galpao(P, c) {
    const { K, T } = c, W = 40, D = 25, he = 9, rise = 2.2, base = K.pintado(0x9ca3af), chapa = chapaM(c, '#cbd5e1'), cob = chapaM(c, '#94a3b8');
    const z0 = -2;   /* corpo do galpão recuado: docas na frente (+z) */
    P.caixa(W, 1.2, D, 0, 0.6, z0, base); P.caixa(W - 0.1, he - 1.2, D - 0.1, 0, 1.2 + (he - 1.2) / 2, z0, chapa);
    const L = Math.hypot(D / 2 + 0.6, rise), th = Math.atan2(rise, D / 2 + 0.6);
    [1, -1].forEach((s) => P.caixa(W + 0.8, 0.15, L, 0, he + rise / 2, z0 + s * (D / 4 + 0.15), cob, { rx: s * th }));
    const sh = new T.Shape(); sh.moveTo(-D / 2, 0); sh.lineTo(D / 2, 0); sh.lineTo(0, rise); sh.lineTo(-D / 2, 0);
    [-1, 1].forEach((s) => P.extrudar(sh, 0.15, s * (W / 2 - 0.05), he, z0, chapa, { ry: PI / 2 }));
    for (let x = -W / 2 + 4; x < W / 2 - 2; x += 6) P.caixa(1.6, 0.6, 1.0, x, he + rise + 0.25, z0, K.metal(0x64748b, 0.4));   /* lanternins */
    /* docas: plataforma 1,2 m, 3 portas de enrolar, para-choques, niveladoras */
    const zf = z0 + D / 2; P.caixa(W * 0.6, 1.2, 3.2, -2, 0.6, zf + 1.6, K.pintado(0x78716c)); P.caixa(W * 0.6, 0.12, 0.3, -2, 1.26, zf + 3.1, K.pintado(0xfacc15));
    for (let k = -1; k <= 1; k++) { const x = -2 + k * 7.5; P.caixa(3.6, 4.0, 0.08, x, 1.2 + 2.0, zf + 0.05, enrolarM(c)); [-1, 1].forEach((s) => P.caixa(0.25, 0.4, 0.2, x + s * 1.5, 0.75, zf + 3.3, K.borracha ? K.borracha() : K.plastico(0x111111))); P.caixa(2.2, 0.05, 2.0, x, 1.22, zf + 2.0, K.metal(0x52525b, 0.6)); }
    /* escritório anexo (−x) */
    P.caixa(9, 7, 8, -W / 2 - 4.5, 3.5, zf - 4, K.textura('escritorio_galpao', desJanelasEsc, 256, 128)); P.caixa(9.4, 0.3, 8.4, -W / 2 - 4.5, 7.15, zf - 4, K.pintado(0x57534e));
    /* chaminé com faixas e silos (+x, fundos) */
    const xc = W / 2 - 3, zc = z0 - D / 2 - 2.5; for (let i = 0; i < 6; i++) P.cil(0.7, 0.75, 3.6, xc, 1.8 + i * 3.6, zc, K.pintado(i % 2 ? 0xdc2626 : 0xf8fafc), { seg: 14 });
    [[W / 2 + 4, z0 - 6], [W / 2 + 4, z0 + 1]].forEach(([x, z]) => { P.cil(2.6, 2.6, 11, x, 1.5 + 5.5, z, K.metal(0xd1d5db, 0.35), { seg: 22 }); P.cil(0.2, 2.6, 2.2, x, 13.1, z, K.metal(0xd1d5db, 0.35), { seg: 22 }); [-1, 1].forEach((a) => [-1, 1].forEach((b) => P.cil(0.12, 0.12, 1.5, x + a * 1.8, 0.75, z + b * 1.8, K.metal(0x6b7280)))); });
    P.caixa(W + 14, 0.03, 10, 3, 0.015, zf + 8, K.pintado(0x4b5563));   /* pátio de manobra */
    for (let x = -W / 2 + 2; x < W / 2 + 6; x += 3.5) P.caixa(0.12, 0.012, 6, x, 0.035, zf + 8, K.pintado(0xf8fafc));
  }
  function fabricaShed(P, c) {
    const { K, T } = c, W = 50, D = 30, he = 7, n = 5, tooth = W / n, rise = 3.2, tij = tijoloM(c), vid = K.vidro(0xbfdbfe, 0.45), cob = chapaM(c, '#94a3b8', true);
    P.caixa(W, he, D, 0, he / 2, 0, tij); P.caixa(W - 0.3, 0.02, D - 0.3, 0, he + 0.011, 0, K.pintado(0x39414b), { semArred: true });   /* [378ª] o fundo escuro que se vê pelos vidros (aparecia o tijolo do bloco) */
    for (let i = 0; i < n; i++) {   /* dentes de serra: água inclinada + face vertical envidraçada voltada para o sul (luz difusa) */
      const x0 = -W / 2 + i * tooth, L = Math.hypot(tooth, rise), th = Math.atan2(rise, tooth);
      P.caixa(L, 0.15, D + 0.3, x0 + tooth / 2, he + rise / 2, 0, cob, { rz: th }); P.caixa(0.1, rise, D - 0.24, x0 + tooth - 0.05, he + rise / 2, 0, vid);   /* [378ª] telha com beiral de 15 cm e vidro entre os oitões (as pontas estavam no plano das paredes: z-fighting) */
      const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(tooth, 0); sh.lineTo(tooth, rise); sh.lineTo(0, 0); [-1, 1].forEach((s) => P.extrudar(sh, 0.12, x0, he, s * (D / 2 - 0.06), tij));
    }
    for (let k = 0; k < 4; k++) P.caixa(6, 1.4, 0.06, -W / 2 + 8 + k * 11, 4.4, D / 2 + 0.03, vid);
    P.caixa(5, 4.5, 0.08, W / 2 - 6, 2.25, D / 2 + 0.04, enrolarM(c));
    for (let i = 0; i < 5; i++) P.cil(0.8, 0.85, 4, -W / 2 + 4, 2 + i * 4, -D / 2 - 2, tij, { seg: 16 });
    P.caixa(3, 3, 3, W / 2 + 2.5, 1.5, -D / 2 + 3, K.pintado(0x6b7280)); P.caixa(1.2, 0.08, 3.2, W / 2 + 2.5, 3.1, -D / 2 + 3, K.pintado(0xfacc15));   /* subestação */
  }

  // ─────────────────────────── registro dos tipos novos ───────────────────────────
  function garantirCategoria() { const C = window.ObjCategorias; if (!C || !C.CATEGORIAS || C.CATEGORIAS.some((x) => x.id === 'cidade')) return; const i = C.CATEGORIAS.findIndex((x) => x.id === 'outros'); C.CATEGORIAS.splice(i < 0 ? C.CATEGORIAS.length : i, 0, { id: 'cidade', label: 'Objetos da cidade', cor: '#f97316', icone: '🏙️' }); }
  const TU = window.TipologiasUrbanas;
  if (TU && TU.TIPO_TIPOLOGIA) Object.assign(TU.TIPO_TIPOLOGIA, { 'predio-residencial': 'RESIDENTIAL', 'galpao-industrial': 'INDUSTRIAL', 'predio-comercial': TU.TIPO_TIPOLOGIA['predio-comercial'] || 'COMMERCIAL', ete: 'INFRASTRUCTURE', 'empresa-servicos': 'INFRASTRUCTURE' });
  const painelTip = (obj) => { const t = window.TipologiasUrbanas && TipologiasUrbanas.info(obj); return t ? '<div class="map-panel-section"><div class="map-panel-section-title">🏙️ Tipologia urbana</div><div style="font-size:12px"><b style="color:' + t.cor + '">' + esc(TipologiasUrbanas.de(obj)) + '</b> — ' + esc(t.rotulo) + '<br><span style="opacity:.8">' + esc(t.energia) + '</span></div></div>' : ''; };
  const colCaixa = (W, D, H) => [[0, 0, W, D, H]];
  function reg(tipo, rotulo, cor, icone, def) {
    garantirCategoria(); const m0 = def.modelos[def.padrao];
    if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar(tipo, { rotulo, categoria: 'cidade', especial: true, perfil: { w: m0.w, d: m0.d, h: m0.h, y0: 0, color: cor }, icone, build: () => true });
    if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(tipo, 'cidade');
    registrar(tipo, Object.assign({ rotulo, naoApoio: true }, def));
  }
  const RES = {
    torre_16: { id: 't16', andares: 16, pe: 2.9, terreo: 4.0, vaosF: 6, vaosS: 6, cor: '#e7dcc8', varanda: true, fundos: true, muro: 4.5 },
    bloco_8: { id: 'b8', andares: 8, pe: 2.8, terreo: 3.0, vaosF: 10, vaosS: 4, cor: '#d9e3ea', varanda: true, fundos: false, muro: 4 },
    bloco_4: { id: 'b4', andares: 4, pe: 2.8, terreo: 3.0, vaosF: 8, vaosS: 3, cor: '#f1e3d3', varanda: false, fundos: false, muro: 3 },
  };
  const altRes = (r) => r.terreo + (r.andares - 1) * r.pe + 5;
  reg('predio-residencial', 'Prédio residencial / casa', 0x22c55e, '<rect x="5" y="3" width="14" height="18" rx="1"/><path d="M8 7h3M13 7h3M8 11h3M13 11h3M8 15h3M13 15h3"/>', { padrao: 'torre_16', painelExtra: painelTip, modelos: {
    torre_16: { rotulo: 'Torre residencial — 16 andares, varandas (22 × 22 m)', w: 22, d: 22, h: +altRes(RES.torre_16).toFixed(1), build: (P, c) => predioRes(P, c, RES.torre_16), colisores: colCaixa },
    bloco_8: { rotulo: 'Bloco residencial — 8 andares (26 × 12 m)', w: 26, d: 12, h: +altRes(RES.bloco_8).toFixed(1), build: (P, c) => predioRes(P, c, RES.bloco_8), colisores: colCaixa },
    bloco_4: { rotulo: 'Bloco de apartamentos — 4 andares, sem elevador (22 × 11 m)', w: 22, d: 11, h: +altRes(RES.bloco_4).toFixed(1), build: (P, c) => predioRes(P, c, RES.bloco_4), colisores: colCaixa },
    sobrado: { rotulo: 'Sobrado com garagem e jardim (lote 10 × 20 m)', w: 10, d: 20, h: 8.2, build: sobrado, colisores: (W, D) => [[0, -D / 2 + 5.5, 8, 9, 8]] },
  } });
  reg('galpao-industrial', 'Galpão / fábrica', 0x8b5cf6, '<path d="M3 21V11l5-3v3l5-3v3l5-3v13z"/><path d="M17 8V3h2v6"/>', { padrao: 'galpao_40', painelExtra: painelTip, modelos: {
    galpao_40: { rotulo: 'Galpão logístico 40 × 25 m — docas, escritório, chaminé e silos', w: 58, d: 42, h: 23.4, build: galpao, colisores: () => [[0, -2, 40, 25, 11], [-24.5, 6.5, 9, 8, 7], [24, -5.5, 6, 14, 14]] },
    fabrica_shed: { rotulo: 'Fábrica com cobertura shed (dente de serra) 50 × 30 m', w: 56, d: 36, h: 22, build: fabricaShed, colisores: () => [[0, 0, 50, 30, 10]] },
  } });

  // ─────────────────────────── LEITOR DO MAPA ASCII ───────────────────────────
  const LEG = {
    A: ['predio-comercial', 'espelhado_80', 'Arranha-céu de 80 andares (quadra ≥ 56 m)'], T: ['predio-comercial', 'espelhado_40', 'Torre comercial de 40 andares'], C: ['predio-comercial', 'verde_20', 'Edifício comercial de 20 andares'], F: ['predio-comercial', 'fume_12', 'Escritórios de 12 andares'],
    R: ['predio-residencial', 'torre_16', 'Torre residencial de 16 andares'], b: ['predio-residencial', 'bloco_8', '2 blocos residenciais de 8 andares'], r: ['predio-residencial', 'sobrado', 'Sobrados (casas) de frente para a rua'],
    I: ['galpao-industrial', 'galpao_40', 'Galpão logístico'], i: ['galpao-industrial', 'fabrica_shed', 'Fábrica com cobertura shed'],
    H: ['hospital', 'geral', 'Hospital geral'], h: ['hospital', 'ubs', 'UBS (posto de saúde)'], B: ['quartel-bombeiros', 'quartel', 'Corpo de Bombeiros'], P: ['delegacia-policia', 'delegacia', 'Delegacia de polícia'],
    G: ['posto-combustivel', 'completo', 'Posto de combustível'], E: ['ete', 'compacta', 'Estação de tratamento de esgoto'], S: ['empresa-servicos', 'galpao', 'Empresa de serviços urbanos (robôs)'],
    M: ['terreno', null, 'Morro (células M vizinhas viram um só relevo)'], '.': [null, null, 'Praça com árvores, bancos e lixeira'], '*': [null, null, 'Bosque (árvores)'],
  };
  const SIMB = [['+', 'cruzamento'], ['-', 'rua horizontal (13 m)'], ['=', 'avenida horizontal (23 m)'], ['|', 'rua vertical'], ['!', 'avenida vertical'], ['~', 'trilho'], ['e', 'trilho com estação'], ['#', 'rua cruzando o trilho (passagem de nível)'], [' ', 'vazio']];
  const EXEMPLO = [
    '+-----+=====+-----+-----+',
    '|  r  !  T  |  C  |  R  |',
    '+-----+=====+-----+-----+',
    '|  .  !  H  |  I  |  G  |',
    '+-----+=====+-----+-----+',
    '|  b  !  B  |  P  |  .  |',
    '#~~e~~#~~~~~#~~e~~#~~~~~#',
    '|  M  !  S  |  E  |  r  |',
    '+-----+=====+-----+-----+',
  ].join('\n');
  /** Lê o texto. Devolve { linhas, colunas, celulas, erros, avisos }; cada célula = { r, c, ch }. */
  function analisar(txt, Q) {
    Q = Q || 80; const erros = [], avisos = [];
    let L = String(txt || '').replace(/\r/g, '').replace(/\t/g, '    ').split('\n').map((l) => l.replace(/\s+$/, ''));
    while (L.length && !L[0].trim()) L.shift(); while (L.length && !L[L.length - 1].trim()) L.pop();
    if (!L.length) return { erros: ['Mapa vazio.'], avisos, linhas: [], colunas: [] };
    /* compacta colunas de quadra repetidas: "|  T  |" tem 5 células de quadra seguidas que valem UMA quadra (a letra no meio) */
    const nr = L.length, nc0 = Math.max(...L.map((l) => l.length)); L = L.map((l) => l.padEnd(nc0, ' '));
    const ehRuaV = (c) => L.some((l) => '|!+'.includes(l[c])), ehRuaH = (r) => /[-=]/.test(L[r]) && !/[A-Za-df-z.*]/.test(L[r].replace(/[-=+|!# ]/g, '')), ehTrilho = (r) => /[~]/.test(L[r]);
    const grupos = []; for (let c = 0; c < nc0;) { if (ehRuaV(c)) { grupos.push([c]); c++; continue; } const g = [c]; c++; while (c < nc0 && !ehRuaV(c)) g.push(c++); grupos.push(g); }
    const linhasT = L.map((_, r) => (ehTrilho(r) ? 'trilho' : ehRuaH(r) ? 'rua' : 'quadra'));
    /* linhas de quadra seguidas (sem rua no meio) também valem uma quadra só */
    const gl = []; for (let r = 0; r < nr;) { if (linhasT[r] !== 'quadra') { gl.push([r]); r++; continue; } const g = [r]; r++; while (r < nr && linhasT[r] === 'quadra') g.push(r++); gl.push(g); }
    const charDe = (rows, cols) => { let best = ' '; rows.forEach((r) => cols.forEach((c) => { const ch = L[r][c]; if (ch !== ' ' && ch !== '-' && ch !== '=' && ch !== '~') { if (best === ' ' || best === '-' || best === '=' || best === '~') best = ch; } else if (best === ' ' && ch !== ' ') best = ch; })); return best; };
    const colunas = grupos.map((g) => { const rua = g.length === 1 && ehRuaV(g[0]); const av = rua && L.some((l) => l[g[0]] === '!'); return { tipo: rua ? 'rua' : 'quadra', av, w: rua ? (av ? 23 : 13) : Q, src: g }; });
    const linhas = gl.map((g) => { const t = linhasT[g[0]], av = t === 'rua' && /=/.test(L[g[0]]); return { tipo: t, av, h: t === 'rua' ? (av ? 23 : 13) : t === 'trilho' ? 18 : Q, src: g }; });
    const celulas = linhas.map((ln, r) => colunas.map((co, c) => {
      const ch = charDe(ln.src, co.src);
      if (ln.tipo === 'quadra' && co.tipo === 'quadra' && ch !== ' ' && !LEG[ch]) erros.push('Letra desconhecida "' + ch + '" na quadra (linha ' + (ln.src[0] + 1) + ').');
      if (ln.tipo === 'rua' && co.tipo === 'rua' && ch !== '+' && ch !== ' ' && ch !== '-' && ch !== '=' && ch !== '|' && ch !== '!') erros.push('Cruzamento esperado ("+") na linha ' + (ln.src[0] + 1) + ', coluna ' + (co.src[0] + 1) + '.');
      if (ln.tipo === 'trilho' && co.tipo === 'rua' && !'#~ |!'.includes(ch)) erros.push('Use "#" onde a rua cruza o trilho (linha ' + (ln.src[0] + 1) + ').');
      if (ln.tipo !== 'quadra' && co.tipo === 'quadra' && LEG[ch] && ch !== '.') avisos.push('"' + ch + '" fora de quadra (linha ' + (ln.src[0] + 1) + ') — ignorado.');
      return { r, c, ch };
    }));
    return { erros, avisos, linhas, colunas, celulas, Q };
  }
  /** Converte a análise em uma lista de objetos { tipo, x, y, ex } (coordenadas do mapa, centradas em (cx, cy)). */
  function planejar(A, cx, cy, opc) {
    opc = Object.assign({ carros: true, pedestres: true, postes: true, semaforos: true }, opc || {});
    const out = [], add = (tipo, x, y, ex) => out.push({ tipo, x, y, ex: ex || {} }), Wt = A.colunas.reduce((s, c) => s + c.w, 0), Ht = A.linhas.reduce((s, l) => s + l.h, 0);
    const X0 = [], Z0 = []; let acc = cx - Wt / 2; A.colunas.forEach((c) => { X0.push(acc); acc += c.w; }); acc = cy - Ht / 2; A.linhas.forEach((l) => { Z0.push(acc); acc += l.h; });
    const ch = (r, c) => (A.celulas[r] && A.celulas[r][c] ? A.celulas[r][c].ch : ' '), xc = (c) => X0[c] + A.colunas[c].w / 2, zc = (r) => Z0[r] + A.linhas[r].h / 2;
    const nR = A.linhas.length, nC = A.colunas.length;
    const ehH = (r, c) => A.linhas[r].tipo === 'rua' && (ch(r, c) === '-' || ch(r, c) === '=' || (A.colunas[c].tipo === 'rua' && ch(r, c) === '+'));
    const ehV = (r, c) => A.colunas[c].tipo === 'rua' && ('|!#'.includes(ch(r, c)) || (A.linhas[r].tipo === 'rua' && ch(r, c) === '+'));
    /* cruzamentos: largura pela via vertical que chega, profundidade pela horizontal */
    const cruz = new Map();
    for (let r = 0; r < nR; r++) for (let c = 0; c < nC; c++) {
      if (ch(r, c) !== '+' || A.linhas[r].tipo !== 'rua' || A.colunas[c].tipo !== 'rua') continue;
      const braco = { n: r > 0 && ehV(r - 1, c) && ch(r - 1, c) !== ' ', s: r < nR - 1 && ehV(r + 1, c) && ch(r + 1, c) !== ' ', o: c > 0 && ehH(r, c - 1) && ch(r, c - 1) !== ' ', l: c < nC - 1 && ehH(r, c + 1) && ch(r, c + 1) !== ' ' };
      const W = A.colunas[c].av ? 23 : 13, D = A.linhas[r].av ? 23 : 13, nb = Object.values(braco).filter(Boolean).length;
      cruz.set(r + ',' + c, { r, c, x: xc(c), z: zc(r), W, D, nb, braco });
      if (nb >= 2) add('via-urbana', xc(c), zc(r), { modelo: 'cruzamento', largura: W, profundidade: D });
    }
    const segs = [];
    /* trechos horizontais */
    for (let r = 0; r < nR; r++) {
      if (A.linhas[r].tipo !== 'rua') continue; let c = 0;
      while (c < nC) {
        if (!(ehH(r, c) && ch(r, c) !== '+')) { c++; continue; } let b = c; const av = A.linhas[r].av; while (b < nC && ehH(r, b) && ch(r, b) !== '+') b++;
        const cA = cruz.get(r + ',' + (c - 1)), cB = cruz.get(r + ',' + b), xa = cA ? cA.x + cA.W / 2 : X0[c], xb = cB ? cB.x - cB.W / 2 : X0[b - 1] + A.colunas[b - 1].w;
        if (xb - xa > 4) { const D = av ? 23 : 13; add('via-urbana', (xa + xb) / 2, zc(r), { modelo: av ? 'avenida' : 'rua', largura: +(xb - xa).toFixed(2), profundidade: D, angulo: 0 }); segs.push({ x0: xa, z0: zc(r), x1: xb, z1: zc(r), D, av, ang: 0 }); }
        c = b;
      }
    }
    /* trechos verticais (passam pelos '#' do trilho) */
    for (let c = 0; c < nC; c++) {
      if (A.colunas[c].tipo !== 'rua') continue; let r = 0;
      while (r < nR) {
        const passa = (rr) => ehV(rr, c) && ch(rr, c) !== '+' && ch(rr, c) !== ' ';
        if (!passa(r)) { r++; continue; } let b = r; const av = A.colunas[c].av; while (b < nR && passa(b)) b++;
        const cA = cruz.get((r - 1) + ',' + c), cB = cruz.get(b + ',' + c), za = cA ? cA.z + cA.D / 2 : Z0[r], zb = cB ? cB.z - cB.D / 2 : Z0[b - 1] + A.linhas[b - 1].h;
        if (zb - za > 4) { const D = av ? 23 : 13; add('via-urbana', xc(c), (za + zb) / 2, { modelo: D > 13 ? 'avenida' : 'rua', largura: +(zb - za).toFixed(2), profundidade: D, angulo: PI / 2 }); segs.push({ x0: xc(c), z0: za, x1: xc(c), z1: zb, D, av: D > 13, ang: PI / 2 }); }
        r = b;
      }
    }
    /* semáforos (3–4 braços) e hidrantes */
    if (opc.semaforos) cruz.forEach((X) => { if (X.nb < 3) return; const { x, z, W, D } = X; add('semaforo', x + W / 2 + 1.5, z - (D / 2 + 1), { modelo: 'veicular', angulo: 0 }); add('semaforo', x - (W / 2 + 1.5), z + D / 2 + 1, { modelo: 'veicular', angulo: PI }); add('semaforo', x - (W / 2 + 1), z - (D / 2 + 1), { modelo: 'pedestre' }); add('semaforo', x + W / 2 + 1, z + D / 2 + 1, { modelo: 'pedestre' }); if ((X.r + X.c) % 2 === 0) add('hidrante', x + W / 2 + 2.2, z + D / 2 + 1.6); });
    /* postes, pontos de ônibus, carros e pedestres ao longo dos trechos */
    const MOD = ['hatch', 'sedan', 'suv', 'popular', 'picape', 'hatch', 'sedan'], ROUP = ['azul', 'vermelha', 'verde', 'amarela', 'branca'];
    let nCar = 0, nPed = 0; const maxCar = opc.carros ? Math.min(24, Math.round(segs.reduce((s, g) => s + Math.hypot(g.x1 - g.x0, g.z1 - g.z0), 0) / 110)) : 0, maxPed = opc.pedestres ? Math.min(16, Math.round(segs.length * 0.6)) : 0;
    segs.forEach((g, i) => {
      const len = Math.hypot(g.x1 - g.x0, g.z1 - g.z0), ux = (g.x1 - g.x0) / len, uz = (g.z1 - g.z0) / len, nx = -uz, nz = ux, p = (t, l) => [g.x0 + ux * t + nx * l, g.z0 + uz * t + nz * l], off = g.D / 2 - 1.1;
      if (opc.postes) for (let t = 10, k = 0; t < len - 8; t += 32, k++) { const s = k % 2 ? 1 : -1, [x, y] = p(t, s * off); add('poste', x, y, { modelo: g.av ? 'curvo_led' : 'reto', angulo: g.ang + (s < 0 ? PI / 2 : -PI / 2) }); }
      if (g.av && len > 50) { const [x, y] = p(len / 2, g.D / 2 - 1.6); add('ponto-onibus', x, y, { angulo: g.ang + PI }); const [lx, ly] = p(len / 2 + 4, g.D / 2 - 1.2); add('lixeira', lx, ly, { lixo: 20 }); }
      const faixas = g.av ? [2.75, 6.25] : [1.75];
      for (let k = 0; k < 2 && nCar < maxCar && len > 30; k++) { if (hash(i, k) < 0.35) continue; const dir = k ? -1 : 1, t = len * (0.3 + 0.4 * hash(k, i)), [x, y] = p(t, dir * faixas[faixas.length - 1]); add('carro', x, y, { modelo: MOD[(i + k) % MOD.length], angulo: g.ang + (dir < 0 ? PI : 0), veiculo: { autonomo: true } }); nCar++; }
      if (nPed < maxPed && len > 25 && hash(i, 9) < 0.7) { const s = hash(i, 3) < 0.5 ? 1 : -1, [x, y] = p(len * 0.5, s * (g.D / 2 - 1.5)); add('pedestre', x, y, { modelo: ROUP[i % ROUP.length], angulo: g.ang + (hash(i, 4) < 0.5 ? 0 : PI) }); nPed++; }
    });
    /* trilhos e estações */
    for (let r = 0; r < nR; r++) {
      if (A.linhas[r].tipo !== 'trilho') continue; let c = 0;
      while (c < nC) {
        const tr = (cc) => '~e#'.includes(ch(r, cc)); if (!tr(c)) { c++; continue; } let b = c; const est = []; while (b < nC && tr(b)) { if (ch(r, b) === 'e') est.push(b); b++; }
        const xa = X0[c], xb = X0[b - 1] + A.colunas[b - 1].w, L = xb - xa; if (L < 60) { c = b; continue; }
        const grande = A.Q >= 130, z = zc(r) - 3;
        add('ferrovia', (xa + xb) / 2, z, { modelo: 'reta', largura: +L.toFixed(2), profundidade: 8, nome: 'Linha ' + (r + 1), trem: grande ? { tipo: 'metro', vagoes: 4, composicoes: 1, parada: 15 } : { tipo: 'vlt', vagoes: 3, composicoes: 1, parada: 15 } });
        est.forEach((cc, k) => { const nome = 'Estação ' + ['Centro', 'Parque', 'Indústria', 'Jardim', 'Porto', 'Vila'][k % 6]; add('estacao-ferroviaria', xc(cc), z + (grande ? 4.7 : 3.7), { modelo: grande ? 'plataforma' : 'curta', largura: grande ? 130 : Math.min(45, A.colunas[cc].w - 4), nome, estacao: { nome } }); });
        c = b;
      }
    }
    /* quadras */
    const vizinho = (r, c) => { const t = (rr, cc) => rr >= 0 && rr < nR && cc >= 0 && cc < nC && (A.linhas[rr].tipo === 'rua' || A.colunas[cc].tipo === 'rua') && ch(rr, cc) !== ' '; if (t(r + 1, c)) return 0; if (t(r - 1, c)) return PI; if (t(r, c + 1)) return -PI / 2; if (t(r, c - 1)) return PI / 2; return 0; };
    const visto = new Set();
    for (let r = 0; r < nR; r++) for (let c = 0; c < nC; c++) {
      if (A.linhas[r].tipo !== 'quadra' || A.colunas[c].tipo !== 'quadra') continue; const k = ch(r, c), L = LEG[k]; if (!L) continue;
      const x = xc(c), z = zc(r), Q = Math.min(A.colunas[c].w, A.linhas[r].h), ang = vizinho(r, c), fr = { x: -Math.sin(ang), z: Math.cos(ang) };   /* frente da quadra (para a rua) */
      if (k === 'M') {
        if (visto.has(r + ',' + c)) continue; const comp = [], fila = [[r, c]]; visto.add(r + ',' + c);
        while (fila.length) { const [rr, cc] = fila.pop(); comp.push([rr, cc]); [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, dc]) => { const r2 = rr + dr, c2 = cc + dc, key = r2 + ',' + c2; if (r2 < 0 || c2 < 0 || r2 >= nR || c2 >= nC || visto.has(key) || ch(r2, c2) !== 'M') return; visto.add(key); fila.push([r2, c2]); }); }
        const x0 = Math.min(...comp.map(([, cc]) => X0[cc])) + 2, x1 = Math.max(...comp.map(([, cc]) => X0[cc] + A.colunas[cc].w)) - 2, z0 = Math.min(...comp.map(([rr]) => Z0[rr])) + 2, z1 = Math.max(...comp.map(([rr]) => Z0[rr] + A.linhas[rr].h)) - 2;
        const w = x1 - x0, d = z1 - z0; add('terreno', (x0 + x1) / 2, (z0 + z1) / 2, { modelo: comp.length > 1 ? 'montanha' : 'colinas', largura: +w.toFixed(1), profundidade: +d.toFixed(1), altura: +(Math.min(w, d) * (comp.length > 1 ? 0.35 : 0.3)).toFixed(1), terreno: { semente: (r * 31 + c * 17) % 997 } });
        continue;
      }
      if (k === '.' || k === '*') {
        const n = k === '*' ? 5 : 3, passo = (Q - 12) / (n - 1); for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { if (k === '.' && a === 1 && b === 1) continue; add('arvore-urbana', x - (Q - 12) / 2 + a * passo + (hash(a, b) - 0.5) * 2, z - (Q - 12) / 2 + b * passo + (hash(b, a) - 0.5) * 2, { modelo: (a + b) % 3 === 0 ? 'ipe' : 'sibipiruna' }); }
        if (k === '.') { [-1, 1].forEach((s) => add('banco_praca', x + s * 3, z + fr.z * 2 + fr.x * 0, { angulo: ang + PI })); add('lixeira', x + 5, z + 2, { lixo: 30 }); }
        continue;
      }
      const [tipo, modelo] = L, d = OD.REG[tipo], m = d && d.modelos[modelo]; if (!m) continue;
      if (k === 'r') {   /* sobrados lado a lado de frente para a rua */
        const n = Math.max(1, Math.floor((Q - 4) / 10.5)), dist = Q / 2 - 2 - 10;
        for (let i = 0; i < n; i++) { const t = -((n - 1) * 10.5) / 2 + i * 10.5; add(tipo, x + fr.x * dist + fr.z * t, z + fr.z * dist - fr.x * t, { modelo, angulo: ang }); }
        continue;
      }
      if (k === 'b') { [-1, 1].forEach((s) => { const t = s * Q / 4; add(tipo, x + fr.z * t, z - fr.x * t, { modelo, angulo: ang }); }); continue; }   /* 2 blocos lado a lado, ao longo da rua */
      if (Math.max(m.w, m.d) > Q - 2) A.avisos.push('"' + k + '" (' + m.w + ' × ' + m.d + ' m) é maior que a quadra de ' + Q + ' m.');
      const ex = { modelo, angulo: ang }; if (tipo === 'empresa-servicos') ex.servicos = { robos: 3 }; if (tipo === 'ete') ex.nome = 'ETE Municipal';
      add(tipo, x, z, ex);
    }
    return { objetos: out, largura: Wt, profundidade: Ht };
  }

  /** A cidade fica ao NORTE do totem: o centro dela está (metade da altura + 12 m) acima dele no mapa. */
  const centroSul = (A) => A.linhas.reduce((s, l) => s + l.h, 0) / 2 + 12;
  // ─────────────────────────── aplicar no mapa (2D e 3D) ───────────────────────────
  const mapasAbertos = (m0) => { const out = [m0]; [window.MapView && MapView._map, window.View3D && View3D._map].forEach((m) => { if (m && m !== m0 && m.id === m0.id && out.indexOf(m) < 0) out.push(m); }); return out; };
  function completar(o) {
    const d = OD.REG[o.tipo], md = d && d.modelos[o.ex.modelo || d.padrao]; const ex = Object.assign({ elevacao: 0 }, o.ex);
    if (md) { if (ex.largura == null) ex.largura = md.w; if (ex.profundidade == null) ex.profundidade = md.d; if (ex.altura == null) ex.altura = md.h; if (!ex.modelo) ex.modelo = d.padrao; }
    return ex;
  }
  async function aplicar(gen, mapa, objetos) {
    const mapas = mapasAbertos(mapa); remover(gen, mapa, true);
    objetos.forEach((o) => { const ex = Object.assign(completar(o), { geradoPor: gen.id }); const novo = Mapping.addObject(mapas[0], +o.x.toFixed(2), +o.y.toFixed(2), o.tipo, ex); void novo;   /* só no mapa do painel: o 3D (_afterMapMutated) sincroniza a cópia 2D */ });
    await depoisDeMudar(mapas);
    return objetos.length;
  }
  function remover(gen, mapa, semAtualizar) {
    const mapas = mapasAbertos(mapa); let n = 0;
    mapas.forEach((m) => { const ids = (m.objects || []).filter((o) => o.geradoPor === gen.id).map((o) => o.id); n = Math.max(n, ids.length); ids.forEach((id) => Mapping.removeObject(m, id)); });
    if (!semAtualizar) depoisDeMudar(mapas); return n;
  }
  async function depoisDeMudar(mapas) {
    mapas.forEach((m) => { try { Mapping.recalcBounds(m); } catch (e) { /* ignora */ } });
    if (window.ODTransito && ODTransito._reset) ODTransito._reset();
    const V = window.View3D; if (V && V._engine && V._map && mapas.indexOf(V._map) >= 0 && V._afterMapMutated) { try { await V._afterMapMutated(); } catch (e) { console.warn('[Cidade ASCII] 3D:', e); } }
    else if (window.MapView && MapView._map && mapas.indexOf(MapView._map) >= 0 && MapView._saveMap) { try { MapView._saveMap('cidade-ascii'); MapView._redrawDirty = true; } catch (e) { /* ignora */ } }
    else if (window.DB && DB.saveMap) DB.saveMap(mapas[0]);
  }

  // ─────────────────────────── objeto "gerador" (totem) + painel ───────────────────────────
  function totem(P, c) {
    const { K } = c; P.caixa(1.2, 0.2, 0.8, 0, 0.1, 0, K.pintado(0x374151)); P.caixa(1.0, 2.2, 0.25, 0, 1.3, 0, K.pintado(0x0f172a));
    const t = K.textura('gerador_cidade', (g, w, h) => { g.fillStyle = '#0f172a'; g.fillRect(0, 0, w, h); g.fillStyle = '#f97316'; g.fillRect(0, 0, w, 10); g.font = 'bold 30px Arial'; g.textAlign = 'center'; g.fillStyle = '#f8fafc'; g.fillText('CIDADE', w / 2, 70); g.font = '20px monospace'; g.fillStyle = '#fbbf24'; ['+-+=+-+', '|T!C|R|', '+-+=+-+', '|.!H|I|'].forEach((l, i) => g.fillText(l, w / 2, 120 + i * 26)); g.font = '16px Arial'; g.fillStyle = '#cbd5e1'; g.fillText('mapa em texto', w / 2, 240); }, 160, 256);
    [1, -1].forEach((s) => P.plano(0.94, 2.1, 0, 1.3, s * 0.13, t, { ry: s > 0 ? 0 : PI }));
  }
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  function painelGerador(obj) {
    const g = obj.gerador || {}, txt = g.texto || EXEMPLO, Q = g.quadra || 80;
    const leg = Object.entries(LEG).map(([k, v]) => '<code>' + esc(k) + '</code> ' + esc(v[2])).concat(SIMB.map(([k, v]) => '<code>' + (k === ' ' ? '␠' : esc(k)) + '</code> ' + esc(v))).join(' · ');
    const chk = (id, rot, v) => '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="' + id + '"' + (v !== false ? ' checked' : '') + ' style="width:auto"> <span>' + rot + '</span></label>';
    return '<div class="map-panel-section"><div class="map-panel-section-title">🏙️ Cidade por texto (mapa ASCII em quadras)</div>'
      + '<div style="font-size:11px;opacity:.8;margin-bottom:4px">Cada caractere é uma célula. Linhas com <code>-</code>/<code>=</code> são ruas/avenidas, colunas com <code>|</code>/<code>!</code> também; <code>+</code> = cruzamento. Letras = o que ocupa a quadra. A cidade é montada ao norte deste totem (ele fica 12 m ao sul da borda).</div>'
      + '<textarea id="obj-cid-txt" rows="12" spellcheck="false" style="width:100%;font-family:monospace;font-size:11px;line-height:1.15;white-space:pre;overflow:auto">' + esc(txt) + '</textarea>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px"><label class="map-panel-field"><span>Lado da quadra (m)</span><input id="obj-cid-q" type="number" min="40" max="200" step="5" value="' + Q + '"></label><div></div>'
      + chk('obj-cid-car', 'Carros autônomos', g.carros) + chk('obj-cid-ped', 'Pedestres', g.pedestres) + chk('obj-cid-pos', 'Postes, ônibus, lixeiras', g.postes) + chk('obj-cid-sem', 'Semáforos e hidrantes', g.semaforos) + '</div>'
      + '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px"><button type="button" class="btn btn-sm" id="obj-cid-ver">Conferir</button><button type="button" class="btn btn-primary btn-sm" id="obj-cid-gerar">Gerar cidade</button><button type="button" class="btn btn-sm" id="obj-cid-rem">Remover o que foi gerado</button><button type="button" class="btn btn-sm" id="obj-cid-ex">Exemplo</button></div>'
      + '<div id="obj-cid-st" style="font-size:11px;margin-top:4px;white-space:pre-wrap"></div>'
      + '<details style="font-size:11px;margin-top:4px"><summary>Legenda</summary>' + leg + '</details></div>';
  }
  function wireGerador(panel, obj, ctx, salvarCampo) {
    const q = (s) => panel.querySelector(s), st = q('#obj-cid-st'), ta = q('#obj-cid-txt');
    const ler = () => ({ texto: ta.value, quadra: cl(+q('#obj-cid-q').value || 80, 40, 200), carros: q('#obj-cid-car').checked, pedestres: q('#obj-cid-ped').checked, postes: q('#obj-cid-pos').checked, semaforos: q('#obj-cid-sem').checked });
    const conferir = () => { const g = ler(), A = analisar(g.texto, g.quadra); if (A.erros.length) { st.textContent = '⚠️ ' + A.erros.slice(0, 6).join('\n'); st.style.color = '#ef4444'; return null; } const pl = planejar(A, obj.x, obj.y - centroSul(A), g); st.style.color = ''; const cont = {}; pl.objetos.forEach((o) => { cont[o.tipo] = (cont[o.tipo] || 0) + 1; }); st.textContent = '✅ ' + A.colunas.length + ' × ' + A.linhas.length + ' células → ' + Math.round(pl.largura) + ' × ' + Math.round(pl.profundidade) + ' m, ' + pl.objetos.length + ' objetos (' + Object.entries(cont).map(([k, v]) => v + ' ' + k).join(', ') + ')' + (A.avisos.length ? '\n' + A.avisos.slice(0, 4).join('\n') : ''); return { g, pl }; };
    const bv = q('#obj-cid-ver'); if (bv) bv.addEventListener('click', conferir);
    const bx = q('#obj-cid-ex'); if (bx) bx.addEventListener('click', () => { ta.value = EXEMPLO; conferir(); });
    const bg = q('#obj-cid-gerar'); if (bg) bg.addEventListener('click', async () => { const r = conferir(); if (!r) return; salvarCampo({ gerador: r.g }); st.textContent += '\nGerando…'; const n = await aplicar(obj, ctx._map || (window.View3D && View3D._map) || MapView._map, r.pl.objetos); st.textContent = '🏙️ ' + n + ' objetos gerados. ' + (st.textContent.split('\n')[0] || ''); });
    const br = q('#obj-cid-rem'); if (br) br.addEventListener('click', () => { const n = remover(obj, ctx._map || (window.View3D && View3D._map) || MapView._map); st.textContent = '🗑️ ' + n + ' objetos removidos.'; });
  }
  reg('gerador-cidade', 'Gerador de cidade (mapa em texto)', 0xf97316, '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M7 8h10M7 12h10M7 16h6"/>', { padrao: 'totem', painelExtra: painelGerador, wireExtra: wireGerador, modelos: {
    totem: { rotulo: 'Totem do gerador de cidade (o mapa em texto fica no painel)', w: 1.2, d: 0.8, h: 2.4, build: totem },
  } });
  window.CidadeASCII = { analisar, planejar, aplicar, remover, centroSul, EXEMPLO, LEG, SIMB };
})();
