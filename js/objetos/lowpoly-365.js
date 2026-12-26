/* =====================================================================================================================
 * js/objetos/lowpoly-365.js — [365ª rodada, lote 7] TIPO LOWPOLY de objetos comuns (window.Lowpoly365)
 *
 * Pedido: "Independente de configurações específicas de quantidade de polígonos, texturas ou outras configurações de desempenho, faça um tipo de
 * objeto lowpoly (apenas lowpoly) dos objetos: Gabinete, Monitor (com a tela e a base), Teclado, Mouse, Impressora, Mesa (com as pernas), Porta
 * (com a(s) maçaneta(s)), Janela (que abre, fecha e em vidro), Pia (com cuba, espelho, portas e torneira funcionais). Deve aparecer como mais um
 * tipo daquele objeto específico. Será um tipo lowpoly."
 *
 * Cada um ganha o modelo "lowpoly" (mais uma opção em Modelo/Tipo, ao lado dos detalhados): só caixas e cilindros/esferas de poucos lados, o
 * detalhe fino (teclas, grade, botões) vai para TEXTURA de canvas; nada de cantos arredondados (semArred). Faces ≈ dezenas a poucas centenas:
 *   gabinete ~130 · monitor ~60 · teclado ~40 · mouse ~110 · impressora ~110 · mesa 60 · pia ~400 (+ a água, invisível com a torneira fechada).
 * Porta e Janela vivem em mapData.portas/janelas e ganharam o tipo "lowpoly365" nos seus próprios construtores (engine3d.js e
 * janelas-folhas-moveis.js). A Impressora era só uma caixa genérica: virou tipo do catálogo detalhado com 2 modelos — "caixa" (o visual de
 * antes, padrão, para os mapas antigos não mudarem) e "lowpoly".
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.Lowpoly365) return;
  const SA = { semArred: true };
  const o = (x) => Object.assign({ semArred: true }, x || {});

  /* ─────────── texturas (o detalhe fica no desenho, não na malha) ─────────── */
  function texTeclas(K) {
    return K.textura('lp365_teclas', (g, w, h) => {
      g.fillStyle = '#1f2328'; g.fillRect(0, 0, w, h);
      const lin = [[14, 1], [14, 1], [14, 1], [13, 1], [12, 1]], kw = w * 0.78 / 15, kh = h / 6.2;
      for (let r = 0; r < 5; r++) for (let i = 0; i < lin[r][0]; i++) { const x = 6 + i * kw * (15 / lin[r][0]), y = 6 + r * (kh + 4); g.fillStyle = '#3a3f46'; g.fillRect(x, y, kw * (15 / lin[r][0]) - 4, kh); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(x, y, kw * (15 / lin[r][0]) - 4, 3); }
      g.fillStyle = '#3a3f46'; g.fillRect(6 + kw * 4, 6 + 5 * (kh + 4), kw * 6, kh * 0.9);   /* barra de espaço */
      for (let r = 0; r < 5; r++) for (let i = 0; i < 4; i++) { g.fillStyle = '#3a3f46'; g.fillRect(w * 0.8 + i * (w * 0.19 / 4) + 2, 6 + r * (kh + 4), w * 0.19 / 4 - 4, kh); }   /* teclado numérico */
    }, 512, 160, { roughness: 0.7 });
  }
  function texFrenteGab(K) {
    return K.textura('lp365_gabfrente', (g, w, h) => {
      g.fillStyle = '#16181b'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#25282d'; for (let i = 0; i < 2; i++) g.fillRect(w * 0.1, h * (0.06 + i * 0.09), w * 0.8, h * 0.07);   /* baias de 5,25" */
      g.fillStyle = '#2c3036'; for (let y = h * 0.32; y < h * 0.95; y += 9) g.fillRect(w * 0.12, y, w * 0.76, 4);   /* entrada de ar */
      g.fillStyle = '#9aa0a6'; g.fillRect(w * 0.1, h * 0.25, w * 0.2, h * 0.02);   /* USB */ g.fillRect(w * 0.35, h * 0.25, w * 0.2, h * 0.02);
    }, 128, 256, { roughness: 0.6 });
  }
  function texTraseiraGab(K) {
    return K.textura('lp365_gabtras', (g, w, h) => {
      g.fillStyle = '#9aa0a6'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#2b2f33'; g.fillRect(w * 0.08, h * 0.05, w * 0.6, h * 0.16);   /* fonte */ g.beginPath(); g.arc(w * 0.38, h * 0.13, h * 0.06, 0, 6.3); g.fillStyle = '#555'; g.fill();
      g.fillStyle = '#d9dcdf'; g.fillRect(w * 0.08, h * 0.25, w * 0.25, h * 0.26);   /* espelho de I/O */
      g.fillStyle = '#3b82f6'; g.fillRect(w * 0.12, h * 0.3, w * 0.07, h * 0.02); g.fillStyle = '#16181b'; for (let i = 0; i < 4; i++) g.fillRect(w * 0.12, h * (0.34 + i * 0.03), w * 0.05, h * 0.02);
      g.fillStyle = '#6b7075'; for (let i = 0; i < 7; i++) g.fillRect(w * 0.08, h * (0.56 + i * 0.05), w * 0.6, h * 0.03);   /* tampas dos slots */
      g.strokeStyle = '#6b7075'; g.lineWidth = 2; for (let r = 0; r < 4; r++) { g.beginPath(); g.arc(w * 0.82, h * 0.3, 6 + r * 8, 0, 6.3); g.stroke(); }   /* grade do exaustor (desenhada) */
    }, 128, 256, { roughness: 0.5, metalness: 0.4 });
  }
  function texPainelImp(K) {
    return K.textura('lp365_imp', (g, w, h) => { g.fillStyle = '#2b2f33'; g.fillRect(0, 0, w, h); g.fillStyle = '#7dd3fc'; g.fillRect(w * 0.06, h * 0.2, w * 0.4, h * 0.6); ['#22c55e', '#e5e7eb', '#e5e7eb', '#ef4444'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(w * (0.56 + i * 0.11), h * 0.5, h * 0.18, 0, 6.3); g.fill(); }); }, 128, 32, { roughness: 0.5 });
  }

  /* ─────────── modelos ─────────── */
  function gabinete(P, c) {
    const { K } = c, W = c.W || 0.2, H = c.H || 0.43, D = c.D || 0.45, chapa = K.pintado(0x2b2f33);
    P.caixa(W, H - 0.02, D, 0, 0.02 + (H - 0.02) / 2, 0, chapa, SA);   /* corpo (chapa) */
    P.caixa(W + 0.004, H - 0.02 + 0.004, 0.02, 0, 0.02 + (H - 0.02) / 2, D / 2 + 0.008, texFrenteGab(K), SA);   /* frente de plástico (entra 2 mm no corpo) */
    P.cil(0.009, 0.009, 0.006, W * 0.25, H - 0.05, D / 2 + 0.02, K.plastico(0x9aa0a6, 0.3), { rx: Math.PI / 2, seg: 8 });   /* botão liga */
    P.caixa(0.004, 0.004, 0.004, -W * 0.2, H - 0.05, D / 2 + 0.0185, K.led(0x22c55e), SA);
    P.caixa(W - 0.01, H - 0.03, 0.004, 0, 0.02 + (H - 0.02) / 2, -D / 2 - 0.0015, texTraseiraGab(K), SA);   /* traseira (desenho de fonte, I/O, slots e exaustor) */
    [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => P.caixa(0.03, 0.022, 0.05, sx * (W / 2 - 0.025), 0.011, sz * (D / 2 - 0.04), K.borracha(0x111111), SA)));   /* pés */
  }
  function monitor(P, c) {
    const { K } = c, W = c.W || 0.54, H = c.H || 0.42, D = c.D || 0.18, hs = Math.min(H * 0.78, W * 0.6), ys = H - hs / 2, plast = K.plastico(0x1c1e22, 0.45);
    P.caixa(W, hs, 0.04, 0, ys, 0.02, plast, SA);   /* moldura + traseira */
    P.caixa(W - 0.02, hs - 0.03, 0.002, 0, ys + 0.004, 0.0405, K.tela(0x0b0f14), o({ parte: 'tela' }));   /* tela (sai 0,5 mm da moldura) */
    P.sub(0, ys + 0.004, 0.0419, { parte: 'f378:acesa' }, (Q) => Q.plano(W - 0.02, hs - 0.03, 0, 0, 0, K.plastico(0x0f3d6e, 0.3))).visible = false;   /* [379ª] tela ligada (E) */
    P.caixa(0.06, ys - 0.012, 0.03, 0, (ys - 0.012) / 2 + 0.012, -0.015, plast, SA);   /* pescoço */
    P.caixa(Math.min(0.26, W * 0.5), 0.012, Math.min(0.18, D), 0, 0.006, -0.005, plast, SA);   /* base */
  }
  function teclado(P, c) {
    const { K } = c, W = c.W || 0.44, D = c.D || 0.14, H = c.H || 0.03;
    P.caixa(W, H * 0.6, D, 0, H * 0.3, 0, K.plastico(0x16181b, 0.5), SA);   /* base */
    P.caixa(W - 0.012, H * 0.4 + 0.002, D - 0.014, 0, H * 0.6 + H * 0.2 - 0.001, 0.002, texTeclas(K), SA);   /* bloco das teclas (desenhadas na textura; entra 1 mm na base) */
  }
  function mouse(P, c) {
    const { K } = c, W = c.W || 0.065, D = c.D || 0.115, H = c.H || 0.038;
    const casco = new c.T.SphereGeometry(0.5, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2); casco.scale(W, H * 2, D); P.add(casco, K.plastico(0x1c1e22, 0.4), 0, 0, 0);   /* casco: meia esfera achatada (10 × 4 lados) */
    P.caixa(W * 0.9, 0.004, D * 0.9, 0, 0.002, 0, K.plastico(0x0f1012, 0.6), SA);   /* sola */
    P.caixa(0.002, H * 0.2, D * 0.35, 0, H * 0.82, D * 0.2, K.plastico(0x0f1012, 0.6), SA);   /* risco entre os botões */
    P.sub(0, H * 0.93, D * 0.22, { parte: 'f378:roda' }, (Q) => Q.caixa(0.008, 0.012, 0.02, 0, 0, 0, K.borracha(0x3a3f46), SA));   /* rodinha ([379ª] gira com o E) */
  }
  function impressoraCaixa(P, c) { P.caixa(c.W || 0.45, c.H || 0.3, c.D || 0.4, 0, (c.H || 0.3) / 2, 0, c.K.plastico(c.cor || 0xd7dee6, 0.5), { tinta: true }); }
  function impressora(P, c) {
    const { K } = c, W = c.W || 0.45, H = c.H || 0.3, D = c.D || 0.4, corpo = K.plastico(c.cor || 0xd7dee6, 0.5), esc = K.plastico(0x4b5563, 0.5), papel = K.papel(0xfbfbf7);
    P.caixa(W, H * 0.78, D, 0, H * 0.39, 0, corpo, o({ tinta: true }));   /* corpo */
    P.caixa(W - 0.01, H * 0.22, D * 0.62, 0, H * 0.89 - 0.002, -D * 0.19, corpo, o({ tinta: true }));   /* tampa do scanner (entra 2 mm) */
    P.caixa(W * 0.8, 0.008, D * 0.36, 0, H * 0.78, D * 0.22, esc, SA);   /* saída do papel (bandeja de cima) */
    P.caixa(W * 0.7, 0.012, D * 0.5, 0, H * 0.25, D / 2 + D * 0.2, esc, o({ rx: 0.0 }));   /* bandeja de saída aberta (frente) */
    P.caixa(W * 0.62, 0.0015, D * 0.45, 0, H * 0.257, D / 2 + D * 0.2, papel, SA);   /* folha na bandeja */
    P.sub(0, H * 0.27, D * 0.27, { parte: 'f378:folha' }, (Q) => Q.caixa(W * 0.62, 0.0008, D * 0.45, 0, 0, 0, papel, SA)).visible = false;   /* [379ª] folha que sai ao imprimir (E) */
    P.caixa(W * 0.6, H * 0.06, 0.004, 0, H * 0.12, D / 2 + 0.0015, esc, SA);   /* gaveta de papel (frente) */
    P.caixa(W * 0.38, 0.03, 0.006, W * 0.24, H * 0.62, D / 2 + 0.0025, texPainelImp(K), SA);   /* painel (visor e botões desenhados) */
  }
  function mesa(P, c) {
    const { K } = c, W = c.W || 1.2, D = c.D || 0.6, H = c.H || 0.75, tampo = 0.025, mad = c.cor ? K.plastico(c.cor, 0.5) : K.madeira(0x9a6a3e), pe = K.pintado(0x2b2f33);
    P.caixa(W, tampo, D, 0, H - tampo / 2, 0, mad, o({ tinta: true }));
    [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => P.caixa(0.04, H - tampo + 0.002, 0.04, sx * (W / 2 - 0.05), (H - tampo + 0.002) / 2, sz * (D / 2 - 0.05), pe, SA)));   /* pernas (entram 2 mm no tampo) */
    P.caixa(W - 0.14, 0.06, 0.02, 0, H - tampo - 0.03 + 0.001, -(D / 2 - 0.05), pe, SA);   /* travessa de trás (saia), liga as pernas */
  }
  function pia(P, c) {
    const { K, T } = c, W = c.W || 1.0, D = c.D || 0.55, H = 0.9, KIT = window.PiaKit363;
    const mov = K.plastico(0xf2f2ee, 0.5), inox = K.metal(0xc9ced3, 0.35), ped = K.plastico(0x9ca3af, 0.6), cr = K.cromo ? K.cromo() : inox;
    const hg = H - 0.03, yT = H - 0.015;   /* gabinete até 87 cm; tampo de 3 cm */
    /* gabinete: laterais, fundo, piso e rodapé */
    [-1, 1].forEach((s) => P.caixa(0.018, hg - 0.1, D - 0.04, s * (W / 2 - 0.009), 0.1 + (hg - 0.1) / 2, -0.02, mov, SA));
    P.caixa(W - 0.036, hg - 0.1, 0.01, 0, 0.1 + (hg - 0.1) / 2, -D / 2 + 0.005, mov, SA);
    P.caixa(W - 0.036, 0.018, D - 0.05, 0, 0.109, -0.025, mov, SA);
    P.caixa(W - 0.06, 0.1, 0.02, 0, 0.05, D / 2 - 0.08, mov, SA);   /* rodapé recuado */
    /* tampo com o furo da cuba (4 tiras) */
    const cw = Math.min(0.5, W * 0.5), cd = 0.36, cz = 0.02, ladoX = (W - cw) / 2;
    [-1, 1].forEach((s) => P.caixa(ladoX, 0.03, D, s * (cw / 2 + ladoX / 2), yT, 0, ped, SA));
    P.caixa(cw, 0.03, D / 2 - cd / 2 + cz, 0, yT, -(D / 2) + (D / 2 - cd / 2 + cz) / 2, ped, SA);
    P.caixa(cw, 0.03, D / 2 - cd / 2 - cz, 0, yT, D / 2 - (D / 2 - cd / 2 - cz) / 2, ped, SA);
    /* cuba: fundo + 4 paredes (a borda fica 1 mm abaixo do tampo, por baixo dele) */
    const pc = 0.17, yF = H - 0.031 - pc;
    P.caixa(cw - 0.004, 0.004, cd - 0.004, 0, yF, cz, inox, SA);
    [-1, 1].forEach((s) => { P.caixa(0.004, pc, cd - 0.004, s * (cw / 2 - 0.004), yF + pc / 2, cz, inox, SA); P.caixa(cw - 0.012, pc, 0.004, 0, yF + pc / 2, cz + s * (cd / 2 - 0.004), inox, SA); });
    P.cil(0.03, 0.03, 0.003, 0, yF + 0.0035, cz, K.metal(0x6b7280, 0.4), { seg: 8 });   /* ralo */
    /* frontão (espelho de pedra) e ESPELHO sobre a pia */
    P.caixa(W, 0.1, 0.02, 0, H + 0.05, -D / 2 + 0.01, ped, SA);
    P.caixa(Math.min(0.8, W * 0.8), 0.6, 0.02, 0, H + 0.55, -D / 2 + 0.01, K.plastico(0x2b2f33, 0.5), SA);   /* moldura */
    P.caixa(Math.min(0.8, W * 0.8) - 0.04, 0.56, 0.004, 0, H + 0.55, -D / 2 + 0.0215, K.metal(0xe5eef3, 0.04), o({ parte: 'espelho' }));   /* espelho (metal polido: reflete o céu/ambiente) */
    /* portas (2, dobradiças nas laterais) */
    const pw = (W - 0.04) / 2, ph = hg - 0.13;
    [-1, 1].forEach((s) => P.sub(s * (W / 2 - 0.018), 0.12 + ph / 2, D / 2 - 0.02 + 0.009, { parte: 'porta365', movel: { chave: 'porta' + (s < 0 ? 'E' : 'D'), tipo: 'porta', eixo: 'y', angulo: s * 1.6, rotulos: ['abrir a porta ' + (s < 0 ? 'esquerda' : 'direita'), 'fechar a porta ' + (s < 0 ? 'esquerda' : 'direita')] } }, (Q) => {
      Q.caixa(pw - 0.003, ph, 0.018, -s * pw / 2, 0, 0, mov, SA); Q.caixa(0.012, 0.12, 0.016, -s * (pw - 0.05), ph * 0.3, 0.017, inox, SA);   /* folha + puxador */
    }));
    /* torneira: base, corpo, bica e ALAVANCA (abre e fecha com água — mesma água das outras pias: PiaKit363) */
    const tz = -D / 2 + 0.07, yb = H;
    P.cil(0.025, 0.028, 0.02, 0, yb + 0.01, tz, cr, { seg: 8 });
    P.cil(0.014, 0.014, 0.2, 0, yb + 0.11, tz, cr, { seg: 8 });
    P.caixa(0.022, 0.022, 0.2, 0, yb + 0.2, tz + 0.09, cr, SA);   /* bica reta (entra no corpo) */
    P.cil(0.011, 0.011, 0.03, 0, yb + 0.18, tz + 0.18, cr, { seg: 8 });   /* arejador */
    P.sub(0, yb + 0.21, tz - 0.006, { parte: 'alavanca', movel: { chave: 'torneira', tipo: 'porta', eixo: 'x', angulo: 0.6, rotulos: ['abrir a torneira', 'fechar a torneira'] } }, (Q) => { Q.caixa(0.016, 0.016, 0.1, 0, 0.012, -0.045, cr, SA); });
    if (KIT && KIT.agua) KIT.agua(P, { chave: 'torneira', boca: { x: 0, y: yb + 0.165, z: tz + 0.18 }, yFundo: yF + 0.003, cx: 0, cz, rx: cw / 2 - 0.01, rz: cd / 2 - 0.01, rF: 0.03 });
  }

  const LP = {
    gabinete: { rotulo: 'Lowpoly — torre ATX (~130 faces; frente e traseira desenhadas na textura)', w: 0.2, d: 0.45, h: 0.43, build: gabinete },
    monitor: { rotulo: 'Lowpoly — 24" com tela, pescoço e base (~60 faces)', w: 0.54, d: 0.18, h: 0.42, build: monitor },
    teclado: { rotulo: 'Lowpoly — teclado completo, teclas na textura (~40 faces)', w: 0.44, d: 0.14, h: 0.03, build: teclado },
    mouse: { rotulo: 'Lowpoly — mouse (~110 faces)', w: 0.065, d: 0.115, h: 0.038, build: mouse },
    mesa: { rotulo: 'Lowpoly — tampo e 4 pernas (60 faces)', w: 1.2, d: 0.6, h: 0.75, build: mesa },
    pia: { rotulo: 'Lowpoly — cuba, espelho, 2 portas e torneira com água (~400 faces)', w: 1.0, d: 0.55, h: 1.5, build: pia, depois: (g) => { try { window.PiaKit363 && PiaKit363.ligar(g); } catch (e) { /* ignora */ } } },
  };
  function instalar(n) {
    const OD = window.ObjDet; if (!OD || !OD.REG || !OD.REG.mesa || !OD.REG.pia || !OD.REG.gabinete) { if (n < 200) setTimeout(() => instalar(n + 1), 300); return; }
    Object.keys(LP).forEach((t) => { const R = OD.REG[t]; if (R && !R.modelos.lowpoly) R.modelos.lowpoly = Object.assign({ lowpoly365: true, info: 'Tipo lowpoly: poucas faces, detalhe na textura.' }, LP[t]); });
    if (!OD.REG.impressora) OD.registrar('impressora', { rotulo: 'Impressora', icone: '🖨️', padrao: 'lowpoly' /* [378ª] o padrão era uma caixa lisa */, modelos: {
      caixa: { rotulo: 'Caixa simples — 45 × 40 × 30 cm', w: 0.45, d: 0.4, h: 0.3, y0: 0.75, build: impressoraCaixa },
      lowpoly: { rotulo: 'Lowpoly — multifuncional com scanner, bandejas e painel (~110 faces)', w: 0.45, d: 0.4, h: 0.3, y0: 0.75, lowpoly365: true, build: impressora },
    } });
  }
  instalar(0);
  window.Lowpoly365 = { LP, gabinete, monitor, teclado, mouse, impressora, mesa, pia };
})();
