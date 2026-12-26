/* =====================================================================================================================
 * js/objetos/portao-automatico-369.js — [369ª rodada, lote 7] PORTÃO AUTOMÁTICO (deslizante, basculante, pivotante) + CONTROLE
 * (window.PortaoAuto369)
 *
 * Pedido (verbatim): "Sobre um novo objeto, portão automático. Pesquise sobre tipos, modelos, os que abrem o portão para o lado, os que
 * levantam o portão. Faça o detalhamento das engrenagens, motor, controle, pode ser texturizado, para não encher de faces."
 *
 * Modelos:
 *   • deslizante — folha corre para o lado sobre o trilho em V (roldanas de canal), cremalheira presa embaixo da folha e o motor
 *     (caixa com tampa) no chão com o pinhão engrenado nela; guia de roletes no alto e batentes de fim de curso.
 *   • basculante — folha sobe girando nos braços laterais (pivô a 2/3 da altura) e fica quase deitada sob o teto; motor de fuso
 *     (trilho com rosca sem-fim) no centro do vão.
 *   • pivotante — folha de abrir (como porta) com o motor de braço articulado preso na coluna.
 *   • controle — controle remoto de 4 botões (433 MHz), e a central de comando (caixa com placa) vai junto do motor.
 * Os dentes da cremalheira e do pinhão, a coroa e o sem-fim do redutor são TEXTURA (desenho com recorte), não geometria: poucas faces.
 * "Interior do motor" (painel) mostra o motor elétrico, o redutor (sem-fim e coroa), o pinhão e a central com a tampa transparente.
 * No 3D: E (ou duplo clique) abre/fecha. As medidas do objeto (Largura × Altura) valem para a folha.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.PortaoAuto369) return;
  const TAU = Math.PI * 2;
  const num = (v, d, a, b) => { const n = +String(v == null ? '' : v).replace(',', '.'); return Number.isFinite(n) && v !== '' && v != null ? Math.max(a, Math.min(b, n)) : d; };

  /* ─────────── texturas que se repetem (dentes, lambril) — materiais próprios, marcados como compartilhados ─────────── */
  const CACHE = {};
  function texRep(T, chave, w, h, desenhar, ex) {
    if (CACHE[chave]) return CACHE[chave];
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; desenhar(cv.getContext('2d'), w, h);
    const tx = new T.CanvasTexture(cv); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.anisotropy = 8;
    if ('colorSpace' in tx && T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace;
    const m = new T.MeshStandardMaterial(Object.assign({ map: tx, roughness: 0.55, metalness: 0.2 }, ex || {})); m.userData.odCompartilhado = true;
    CACHE[chave] = m; return m;
  }
  /* dentes de cremalheira/pinhão: 8 dentes por ladrilho, fundo transparente (alphaTest) */
  const dentes = (cor) => (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = cor; g.fillRect(0, h * 0.55, w, h * 0.45); const p = w / 8; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(i * p + p * 0.05, h * 0.56); g.lineTo(i * p + p * 0.3, h * 0.05); g.lineTo(i * p + p * 0.7, h * 0.05); g.lineTo(i * p + p * 0.95, h * 0.56); g.closePath(); g.fill(); } g.fillStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 8; i++) g.fillRect(i * p + p * 0.48, h * 0.1, 1, h * 0.45); };
  const lambril = (cor) => (g, w, h) => { g.fillStyle = cor; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += h / 8) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, y, w, 2); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(0, y + 2, w, 2); } };
  const engrenagem = (cor, nd) => (g, w, h) => { g.clearRect(0, 0, w, h); const c = w / 2, R = w * 0.48, r = w * 0.4; g.fillStyle = cor; g.beginPath(); for (let i = 0; i < nd * 2; i++) { const a = i * Math.PI / nd, rr = i % 2 ? r : R; g.lineTo(c + Math.cos(a) * rr, c + Math.sin(a) * rr); } g.closePath(); g.fill(); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(c, c, w * 0.12, 0, TAU); g.fill(); g.strokeStyle = 'rgba(0,0,0,.2)'; g.lineWidth = 2; g.beginPath(); g.arc(c, c, w * 0.3, 0, TAU); g.stroke(); };
  const semFim = (cor) => (g, w, h) => { g.fillStyle = cor; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 3; for (let x = -h; x < w + h; x += 10) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h * 0.5, h); g.stroke(); } };
  /** plano com UV em ladrilhos (u = comprimento/passo) */
  function plano(T, w, h, ru, rv) { const g = new T.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * ru, uv.getY(i) * rv); return g; }
  /** disco com a textura da engrenagem (dentes desenhados, recorte por alphaTest) — frente e verso */
  function disco(P, T, mat, r, x, y, z, opc) { const g = new T.CircleGeometry(r, 28); P.add(g, mat, x, y, z, opc); }

  const cfgPA = (o) => Object.assign({ cor: '#3b3f45', interior: false, folha: 'lambril', abrePara: 1, curso: 0.95, vel: 0.18 }, (o && o.pa369) || {});
  const velPA = (c) => num(c.vel, 0.18, 0.03, 1.5);   /* m/s na ponta da folha */
  const COR_FOLHA = { lambril: null, grade: null };

  /* ─────────── motor deslizante (de chão) ───────────
     [374ª G] "o motor ficou do lado contrário. O motor deve ficar em contato com a cremalheira." — (1) o motor estava na ponta da folha que
     SE AFASTA ao abrir: aberto, a cremalheira saía de cima do pinhão. Agora ele fica no trecho que a cremalheira cobre nas duas posições
     (perto do batente do lado para onde o portão abre). (2) O pinhão era um disco deitado 2,3 cm abaixo dos dentes; agora é uma engrenagem
     de dentes retos com o eixo perpendicular à folha, saindo da frente da caixa, com os dentes de cima a 1,5 mm dos dentes da cremalheira
     (os manuais pedem 1 a 2 mm entre pinhão e cremalheira, para o peso da folha não descansar no motor). */
  const Y_CREM = 0.368;   /* ponta dos dentes da cremalheira (dentes para baixo) */
  function motorDeslizante(P, T, K, x, zCrem, c) {
    const cinza = K.plastico(0x2f3337, 0.5), tampa = c.interior ? K.vidro(0xcfd8e0, 0.25) : K.plastico(0x9aa1a8, 0.45), aco = K.metal(0x8d939a, 0.4);
    const Rp = 0.044, yP = Y_CREM - 0.0015 - Rp, zFr = zCrem - 0.018, z = zFr - 0.085;   /* caixa atrás do pinhão (frente a 1,8 cm do plano da cremalheira) */
    P.caixa(0.3, 0.02, 0.2, x, 0.01, z, aco, { r: 0.003 });   /* base chumbada */
    P.caixa(0.26, 0.28, 0.17, x, 0.16, z, tampa, { r: 0.03 });   /* tampa */
    P.caixa(0.27, 0.03, 0.18, x, 0.035, z, cinza, { r: 0.01 });   /* carcaça de baixo */
    P.caixa(0.08, yP - 0.25, 0.05, x, 0.25 + (yP - 0.25) / 2, zFr - 0.02, tampa, { r: 0.01 });   /* torre do eixo de saída (acima da tampa) */
    const mE = texRep(T, 'pa-eng-pinhao', 128, 128, engrenagem('#c9ced4', 14), { alphaTest: 0.5, side: T.DoubleSide, metalness: 0.6, roughness: 0.35 });
    P.sub(x, yP, zCrem, { giro: 'pinhao', giroEixo: 'z' }, (Q) => {
      Q.cil(0.012, 0.012, 0.05, 0, 0, -0.025, aco, { seg: 12, rx: Math.PI / 2 });   /* eixo, da torre até o pinhão */
      Q.cil(Rp * 0.9, Rp * 0.9, 0.022, 0, 0, 0, K.metal(0x9aa0a6, 0.35), { seg: 20, rx: Math.PI / 2 });
      [-0.0115, 0.0115].forEach((dz) => disco(Q, T, mE, Rp + 0.002, 0, 0, dz, { ry: dz < 0 ? Math.PI : 0 }));
    });
    if (c.interior) {   /* motor + redutor (sem-fim e coroa) + central */
      P.cil(0.045, 0.045, 0.12, x - 0.05, 0.13, z, K.metal(0x6b7178, 0.4), { seg: 16, rz: Math.PI / 2 });
      P.cil(0.012, 0.012, 0.11, x + 0.06, 0.13, z, texRep(T, 'pa-semfim', 64, 32, semFim('#b08d57'), { metalness: 0.6, roughness: 0.35 }), { seg: 12, rz: Math.PI / 2 });
      const mC = texRep(T, 'pa-eng-coroa', 128, 128, engrenagem('#b08d57', 30), { alphaTest: 0.5, side: T.DoubleSide, metalness: 0.6, roughness: 0.35 });
      disco(P, T, mC, 0.06, x + 0.06, 0.2, z, { rx: -Math.PI / 2 });
      P.caixa(0.1, 0.07, 0.012, x - 0.04, 0.22, z - 0.06, K.plastico(0x0f5132, 0.5), { semArred: true });   /* placa da central */
      P.caixa(0.012, 0.012, 0.012, x - 0.07, 0.24, z - 0.052, K.plastico(0x111111, 0.5), { semArred: true }); P.caixa(0.03, 0.02, 0.01, x - 0.02, 0.21, z - 0.05, K.plastico(0x1d4ed8, 0.5), { semArred: true });
    }
    P.cil(0.002, 0.002, 0.16, x - 0.1, 0.38, z - 0.06, K.plastico(0x111111, 0.4), { seg: 6 });   /* antena */
  }
  /* ─────────── folha (moldura em metalon + lambril ou grade) ─────────── */
  function folha(Q, T, K, W, H, c, y0) {
    const cor = c.cor || '#3b3f45', mF = K.pintado(cor), t = 0.05;
    Q.caixa(W, t, 0.05, 0, y0 + t / 2, 0, mF, { semArred: true }); Q.caixa(W, t, 0.05, 0, y0 + H - t / 2, 0, mF, { semArred: true });
    Q.caixa(t, H - 2 * t, 0.05, -W / 2 + t / 2, y0 + H / 2, 0, mF, { semArred: true }); Q.caixa(t, H - 2 * t, 0.05, W / 2 - t / 2, y0 + H / 2, 0, mF, { semArred: true });
    if (c.folha === 'grade') { const n = Math.max(2, Math.round((W - 2 * t) / 0.12)); for (let i = 1; i < n; i++) Q.caixa(0.02, H - 2 * t, 0.02, -W / 2 + t + i * (W - 2 * t) / n, y0 + H / 2, 0, mF, { semArred: true }); Q.caixa(W - 2 * t, 0.03, 0.03, 0, y0 + H * 0.5, 0, mF, { semArred: true }); }
    else { const mL = texRep(T, 'pa-lambril-' + cor, 64, 128, lambril(cor), { roughness: 0.5, metalness: 0.25 }); const g = plano(T, W - 2 * t, H - 2 * t, Math.max(1, (W - 2 * t) / 0.6), (H - 2 * t) / 0.8); Q.add(g, mL, 0, y0 + H / 2, 0.012); Q.add(g.clone(), mL, 0, y0 + H / 2, -0.012, { ry: Math.PI }); Q.caixa(W - 2 * t, H - 2 * t, 0.02, 0, y0 + H / 2, 0, mF, { semArred: true }); }
  }

  function buildDeslizante(P, ctx) {
    const { T, K, obj } = ctx, c = cfgPA(obj), W = Math.max(1, ctx.W || 3), H = Math.max(0.8, ctx.H || 1.8), dir = c.abrePara >= 0 ? -1 : 1, aco = K.metal(0x7d838a, 0.45);
    const L = W * 2 + 0.3;   /* o trilho vai da folha fechada até a folha aberta */
    /* trilho em V (cantoneira invertida) no chão, do vão até a área de recolhimento */
    const xt = dir * W / 2; P.caixa(L, 0.012, 0.03, xt, 0.006, 0, aco, { semArred: true }); P.caixa(L, 0.014, 0.012, xt, 0.016, 0, aco, { semArred: true, rx: Math.PI / 4 });
    /* batentes de fim de curso */
    [xt - dir * (L / 2 - 0.02), -dir * (W / 2 + 0.08)].forEach((x) => P.caixa(0.04, 0.06, 0.06, x, 0.03, 0, K.pintado('#f2c200'), { r: 0.005 }));
    /* coluna da guia no alto (lado de recolhimento) com 2 roletes */
    const xg = dir * (W / 2 + 0.15); P.caixa(0.08, H + 0.15, 0.08, xg, (H + 0.15) / 2, -0.12, K.pintado(c.cor), { semArred: true });
    [-0.04, 0.04].forEach((dz) => P.cil(0.025, 0.025, 0.05, xg - dir * 0.05, H - 0.02, dz, K.plastico(0x222222, 0.5), { seg: 14 })); P.caixa(0.05, 0.012, 0.2, xg - dir * 0.05, H + 0.011, -0.03, K.pintado(c.cor), { semArred: true });   /* [378ª] suporte dos dois roletes */
    /* folha + cremalheira + roldanas (parte móvel) */
    const curso = W * num(c.curso, 0.95, 0.3, 1);
    /* [374ª G] "Deve ter uma opção de controlar a velocidade de abertura" — duração = curso ÷ velocidade (padrão 0,18 m/s ≈ 11 m/min, como os
       motores de portão deslizante residenciais) */
    P.sub(0, 0, 0, { movel: { chave: 'portao', tipo: 'gaveta', curso: [dir * curso, 0, 0], suave: true, dur: curso / velPA(c), rotulos: ['abrir o portão', 'fechar o portão'] } }, (Q) => {
      folha(Q, T, K, W, H - 0.06, c, 0.06);
      [-W / 2 + 0.2, W / 2 - 0.2].forEach((x) => { Q.cil(0.04, 0.04, 0.025, x, 0.045, 0, K.metal(0xa3a9b0, 0.35), { seg: 20, rx: Math.PI / 2 }); Q.caixa(0.1, 0.03, 0.06, x, 0.09, 0, K.pintado(c.cor), { r: 0.004 }); });
      /* cremalheira (nylon/aço) do lado de dentro, dentes para baixo — a altura do pinhão do motor */
      const mR = texRep(T, 'pa-crem', 256, 32, dentes('#d8d8d2'), { alphaTest: 0.5, side: T.DoubleSide, roughness: 0.6, metalness: 0.1 }), passo = 0.0126 * 8;
      Q.caixa(W, 0.022, 0.022, 0, 0.395, -0.05, K.plastico(0xe8e8e2, 0.5), { semArred: true });
      Q.add(plano(T, W, 0.016, W / passo, 1), mR, 0, Y_CREM + 0.008, -0.0395);
      Q.add(plano(T, W, 0.016, W / passo, 1), mR, 0, Y_CREM + 0.008, -0.0605, { ry: Math.PI });
      for (let xb = -W / 2 + 0.15; xb <= W / 2 - 0.1; xb += 0.5) Q.caixa(0.03, 0.02, 0.016, xb, 0.395, -0.032, K.metal(0x8d939a, 0.4), { semArred: true });   /* [374ª G] suportes: a cremalheira ficava solta, 1,4 cm afastada da folha */
    });
    /* o motor fica no trecho que a cremalheira cobre fechada E aberta: [−W/2, W/2] ∩ [−W/2 + dir·curso, W/2 + dir·curso] */
    const a0 = Math.max(-W / 2, -W / 2 + dir * curso), a1 = Math.min(W / 2, W / 2 + dir * curso), xm = (a0 + a1) / 2;
    motorDeslizante(P, T, K, xm, -0.05, c);
  }
  /* [374ª G] BASCULANTE — "são dois movimentos, um deles já está fazendo. O outro movimento é o de subida (ao abrir) e descida (ao fechar). A
     posição final do portão, quando estiver aberto, é em cima. [...] há uma correia dentada na haste vertical. Há uma haste horizontal com uma
     caixa cinza claro na ponta que fica voando nesse portão." — a folha só girava no pivô (a 2/3 da altura) e parava deitada no meio das
     colunas. Agora é a cinemática do basculante de contrapeso (pivô a 1/3 da altura): o pivô lateral (carrinho com roldanas) SOBE pelo trilho vertical da coluna,
     puxado pela correia dentada, enquanto a folha gira 90°; o topo da folha corre no trilho horizontal (y = altura do vão) e, aberta, a folha
     fica deitada em cima, rente ao teto, com a ponta de baixo formando a marquise para fora. Com pivô a uma distância a do chão e giro φ:
     subida do pivô = (H − a)·(1 − cos φ), topo em z = −(H − a)·sen φ (mesma chave 'portao' em dois grupos aninhados: o de fora sobe, o de
     dentro gira). A "haste com a caixa cinza" era o trilho do fuso e o motor no teto, sem nada que os segurasse: agora o trilho é preso na
     parede acima do vão (chapa) e pendurado no teto por 2 cantoneiras, e o carrinho do fuso corre no trilho preso ao topo da folha. */
  function buildBasculante(P, ctx) {
    const { T, K, obj } = ctx, c = cfgPA(obj), W = Math.max(1, ctx.W || 2.6), H = Math.max(1, ctx.H || 2.2), aco = K.metal(0x7d838a, 0.45), a = H * 0.34, hS = H - a;   /* pivô a 1/3 da altura: aberta, ~1/3 da folha fica para fora (marquise) e 2/3 para dentro, como nos basculantes de contrapeso */
    const dur = (Math.PI / 2) * Math.max(a, hS) / velPA(c), mv = (o) => Object.assign({ chave: 'portao', dur, rotulos: ['abrir o portão', 'fechar o portão'] }, o);
    const mRail = K.metal(0x9aa0a6, 0.4), mCorreia = texRep(T, 'pa-correia', 32, 128, (g, w, h) => { g.fillStyle = '#1b1b1b'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a3a3a'; for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 4); }, { roughness: 0.9, metalness: 0 });
    /* colunas com o trilho vertical em U (lado de dentro), a correia dentada e as polias de cima e de baixo */
    [-1, 1].forEach((sd) => {
      const xc = sd * (W / 2 + 0.04);
      P.caixa(0.06, H + 0.1, 0.1, xc, (H + 0.1) / 2, -0.05, aco, { semArred: true });
      P.caixa(0.05, H + 0.06, 0.006, xc - sd * 0.005, (H + 0.06) / 2, -0.103, mRail, { semArred: true });   /* fundo do trilho */
      [-1, 1].forEach((k) => P.caixa(0.006, H + 0.06, 0.03, xc - sd * 0.005 + k * 0.022, (H + 0.06) / 2, -0.118, mRail, { semArred: true }));   /* abas */
      P.add(plano(T, 0.012, H - 0.1, 1, (H - 0.1) / 0.05), mCorreia, xc - sd * 0.005, H / 2 + 0.02, -0.107);   /* correia dentada (ramo de trás) */
      [0.06, H + 0.02].forEach((y) => P.cil(0.022, 0.022, 0.03, xc - sd * 0.005, y, -0.118, K.metal(0x6b7178, 0.4), { seg: 16, rx: Math.PI / 2 }));   /* polias */
    });
    /* folha: grupo de fora sobe (pivô) e o de dentro gira */
    P.sub(0, a, 0, { movel: mv({ tipo: 'gaveta', curso: [0, hS, 0], curvaK: 'cos' }) }, (S) => {
      [-1, 1].forEach((sd) => {   /* carrinho de roldanas dentro do trilho + ponto da correia */
        S.caixa(0.04, 0.12, 0.024, sd * (W / 2 + 0.035), 0, -0.118, K.pintado('#2b2f34'), { r: 0.004 });
        [-0.04, 0.04].forEach((dy) => S.cil(0.016, 0.016, 0.012, sd * (W / 2 + 0.035), dy, -0.118, K.plastico(0x111111, 0.5), { seg: 14, rx: Math.PI / 2 }));
        S.cil(0.012, 0.012, 0.07, sd * (W / 2 - 0.0), 0, -0.07, K.metal(0xa3a9b0, 0.35), { seg: 12, rz: Math.PI / 2 });   /* eixo do pivô até a folha */
      });
      S.sub(0, 0, 0, { movel: mv({ tipo: 'porta', eixo: 'x', angulo: -Math.PI / 2 }) }, (Q) => {
        folha(Q, T, K, W - 0.04, H - 0.02, c, -a + 0.01);
        [-1, 1].forEach((sd) => Q.caixa(0.03, 0.12, 0.04, sd * (W / 2 - 0.05), 0, -0.04, aco, { semArred: true }));   /* chapas do pivô na folha */
        Q.caixa(0.1, 0.03, 0.06, 0, hS - 0.03, -0.05, K.pintado('#222'), { r: 0.004 });   /* olhal do braço do fuso no topo da folha */
      });
    });
    /* motor de fuso no teto: trilho do vão para dentro, preso na parede acima do vão e pendurado no teto */
    const LF = hS + 0.45, zf = -LF / 2 - 0.04, yT = H + 0.07, mS = texRep(T, 'pa-fuso', 64, 32, semFim('#9aa0a6'), { metalness: 0.6, roughness: 0.35 });
    P.caixa(0.08, 0.05, LF, 0, yT, zf, aco, { semArred: true }); P.cil(0.012, 0.012, LF - 0.05, 0, yT - 0.02, zf, mS, { seg: 12, rx: Math.PI / 2 });
    P.caixa(0.16, 0.12, 0.008, 0, yT + 0.02, 0.0, aco, { semArred: true });   /* chapa na parede, acima do vão */
    [zf + LF * 0.1, zf - LF * 0.35].forEach((zz) => { P.caixa(0.03, 0.35, 0.004, 0.035, yT + 0.2, zz, aco, { semArred: true }); P.caixa(0.06, 0.004, 0.05, 0.035, yT + 0.375, zz, aco, { semArred: true }); });   /* cantoneiras até o teto (35 cm acima) */
    P.caixa(0.22, 0.18, 0.28, 0, yT, zf - LF / 2 - 0.14, c.interior ? K.vidro(0xcfd8e0, 0.25) : K.plastico(0x9aa1a8, 0.45), { r: 0.03 });
    if (c.interior) P.cil(0.045, 0.045, 0.14, 0, yT, zf - LF / 2 - 0.14, K.metal(0x6b7178, 0.4), { seg: 16, rx: Math.PI / 2 });
    /* carrinho do fuso: corre no trilho (z = −hS·sen φ) e segura o olhal do topo da folha por um braço curto */
    P.sub(0, yT - 0.04, -0.05, { movel: mv({ tipo: 'gaveta', curso: [0, 0, -hS], curvaK: 'sin' }) }, (Q) => {
      Q.caixa(0.1, 0.05, 0.09, 0, 0, 0, K.pintado('#222'), { r: 0.006 });
      Q.caixa(0.02, 0.07, 0.02, 0, -0.05, 0, aco, { semArred: true });   /* braço até o olhal */
    });
  }
  /* [374ª G] PIVOTANTE — "tem um braço atrás que acaba ficando parado [...] acaba passando por dentro da porta" — o braço era um tubo fixo.
     Agora é o braço articulado de verdade: braço do motor (gira no eixo de saída) + braço da folha (preso numa orelha atrás da folha), unidos
     no cotovelo; a cada quadro o cotovelo é o ponto onde as duas barras se encontram (interseção de 2 círculos), escolhendo o lado de fora,
     longe da folha — ao abrir, o braço dobra e acompanha a folha sem atravessá-la. */
  function buildPivotante(P, ctx) {
    const { T, K, obj } = ctx, c = cfgPA(obj), W = Math.max(0.8, ctx.W || 1.6), H = Math.max(0.8, ctx.H || 1.8), aco = K.metal(0x7d838a, 0.45), s = c.abrePara >= 0 ? 1 : -1;
    const ang = s * 1.5, dur = Math.abs(ang) * W / velPA(c);
    P.caixa(0.12, H + 0.2, 0.12, -W / 2 - 0.08, (H + 0.2) / 2, 0, K.pintado(c.cor), { semArred: true });   /* coluna */
    const yM = H * 0.55, dG = Math.min(0.45, W * 0.35), eG = 0.07, M = { x: -W / 2 - 0.02, z: -s * 0.19 }, l1 = 0.3, l2 = Math.max(0.3, Math.hypot(dG - (M.x + W / 2) , -s * eG - M.z) + 0.02);
    P.sub(-W / 2, 0, 0, { movel: { chave: 'portao', tipo: 'porta', eixo: 'y', angulo: ang, dur, rotulos: ['abrir o portão', 'fechar o portão'] } }, (Q) => {
      Q.sub(W / 2, 0, 0, {}, (R) => folha(R, T, K, W - 0.02, H - 0.06, c, 0.06));   /* a folha é montada centrada: desloca para a dobradiça ficar no pivô */
      [0.3, H - 0.3].forEach((y) => Q.cil(0.022, 0.022, 0.1, 0, y, 0, K.metal(0x8d939a, 0.4), { seg: 12 }));   /* dobradiças */
      Q.caixa(0.05, 0.06, eG, dG, yM, -s * (eG / 2 + 0.025), aco, { semArred: true });   /* orelha do braço, soldada atrás da folha */
    });
    /* motor de braço articulado (na coluna, para dentro) */
    P.caixa(0.16, 0.12, 0.22, -W / 2 - 0.02, yM, M.z - s * 0.06, c.interior ? K.vidro(0xcfd8e0, 0.25) : K.plastico(0x9aa1a8, 0.45), { r: 0.02 });
    P.caixa(0.1, 0.1, 0.12, -W / 2 - 0.07, yM, -s * 0.1, aco, { semArred: true });   /* [378ª] suporte do motor na coluna */
    P.cil(0.014, 0.014, 0.04, M.x, yM + 0.07, M.z, aco, { seg: 10 });   /* eixo de saída */
    /* as duas barras (o "depois" do modelo as encaixa a cada quadro) */
    const b1 = P.sub(0, yM + 0.08, 0, { parte: 'braco1' }, (Q) => Q.caixa(l1, 0.025, 0.03, l1 / 2, 0, 0, aco, { r: 0.006 }));
    const b2 = P.sub(0, yM + 0.06, 0, { parte: 'braco2' }, (Q) => { Q.caixa(l2, 0.022, 0.025, l2 / 2, 0, 0, aco, { r: 0.006 }); Q.cil(0.016, 0.016, 0.05, 0, 0.01, 0, K.metal(0x8d939a, 0.4), { seg: 10 }); });
    b1.userData.braco374 = b2.userData.braco374 = { M, l1, l2, hinge: { x: -W / 2, z: 0 }, dG, eG: -s * (eG + 0.025), s };
  }
  /* ─── por quadro: pinhão do deslizante gira com o deslocamento; braços do pivotante seguem a folha ─── */
  const VIVOS = new Set();
  function ligarMecanismo(g) {
    let folhaG = null, pin = null, b1 = null, b2 = null;
    g.traverse((x) => { const ud = x.userData || {}; if (ud.odMovel && ud.odMovel.chave === 'portao' && !folhaG && (ud.odMovel.tipo === 'gaveta' || ud.odMovel.tipo === 'porta')) folhaG = x; if (ud.giro282 === 'pinhao') pin = x; if (ud.parte === 'braco1') b1 = x; if (ud.parte === 'braco2') b2 = x; });
    if (!folhaG || (!pin && !b1)) return; VIVOS.add({ g, folhaG, pin, b1, b2, k: -1 }); gancho();
  }
  function gancho() {
    const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro || E._pa374) return; E._pa374 = true;
    E.porQuadro.push(() => {
      if (!VIVOS.size) return;
      VIVOS.forEach((V) => {
        let p = V.g; while (p && p.parent) p = p.parent; if (!p || !p.isScene) { VIVOS.delete(V); return; }
        const mv = V.folhaG.userData.odMovel, k = mv.k || 0; if (k === V.k) return; V.k = k;
        if (V.pin) { const kk = mv.suave ? k * k * (3 - 2 * k) : k, dx = (mv.curso ? mv.curso[0] : 0) * kk; V.pin.rotation.z = -dx / 0.044; }
        if (V.b1 && V.b2) {
          const B = V.b1.userData.braco374, a = (mv.angulo || 0) * k, ca = Math.cos(a), sa = Math.sin(a);
          const G = { x: B.hinge.x + B.dG * ca + B.eG * sa, z: B.hinge.z - B.dG * sa + B.eG * ca }, M = B.M;
          const dx = G.x - M.x, dz = G.z - M.z, d = Math.max(Math.abs(B.l1 - B.l2) + 1e-3, Math.min(B.l1 + B.l2 - 1e-3, Math.hypot(dx, dz)));
          const aa = (B.l1 * B.l1 - B.l2 * B.l2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, B.l1 * B.l1 - aa * aa)), ux = dx / d, uz = dz / d;
          const c1 = { x: M.x + ux * aa - uz * hh, z: M.z + uz * aa + ux * hh }, c2 = { x: M.x + ux * aa + uz * hh, z: M.z + uz * aa - ux * hh };
          /* cotovelo: o lado mais longe da linha da folha (direção (cos a, −sen a) a partir da dobradiça) */
          const lado = (q) => Math.abs((q.x - B.hinge.x) * (-sa) - (q.z - B.hinge.z) * ca);
          const C = lado(c1) > lado(c2) ? c1 : c2;
          V.b1.position.x = M.x; V.b1.position.z = M.z; V.b1.rotation.y = Math.atan2(-(C.z - M.z), C.x - M.x);
          V.b2.position.x = C.x; V.b2.position.z = C.z; V.b2.rotation.y = Math.atan2(-(G.z - C.z), G.x - C.x);
          V.b2.scale.x = Math.hypot(G.x - C.x, G.z - C.z) / B.l2;
        }
      });
    });
  }
  function buildControle(P, ctx) {
    const T7 = window.Teclas377; if (T7) { T7.noModelo(P, ctx, T7.plantaDe({ tipo: 'portao-automatico369', modelo: 'controle' })); P.toro(0.006, 0.0015, 0, 0.006, -0.0345, ctx.K.metal(0xbfc4ca, 0.3), { seg: 14, segT: 6, rx: Math.PI / 2 }); return; }   /* [377ª] símbolos nas teclas e na carcaça */
    const { K } = ctx, corpo = K.plastico(0x1f2328, 0.35); P.caixa(0.035, 0.012, 0.06, 0, 0.006, 0, corpo, { r: 0.006 });
    [[-0.008, -0.012], [0.008, -0.012], [-0.008, 0.004], [0.008, 0.004]].forEach(([x, z], i) => P.cil(0.0055, 0.0055, 0.003, x, 0.013, z, K.plastico([0xe5e7eb, 0x9ca3af, 0x60a5fa, 0xf87171][i], 0.4), { seg: 12 }));
    P.cil(0.0015, 0.0015, 0.0012, 0, 0.0125, 0.02, K.emissor(0xff3b30, 0.6), { seg: 8 }); P.toro(0.006, 0.0015, 0, 0.006, -0.034, K.metal(0xbfc4ca, 0.3), { seg: 14, segT: 6, rx: Math.PI / 2 });
  }

  function registrar(n) {
    const CC = window.CatalogoCasa, OD = window.ObjDet; if (!CC || !CC.reg || !OD) { if (n < 200) setTimeout(() => registrar(n + 1), 250); return; } if (OD.REG['portao-automatico369']) return;
    const campos = (o) => { const c = cfgPA(o); return '<div class="map-panel-section" id="pa369"><div class="map-panel-section-title">🚘 Portão automático</div>'
      + '<label class="map-panel-field"><span>Folha</span><select data-pa369="folha"><option value="lambril"' + (c.folha !== 'grade' ? ' selected' : '') + '>Chapa lambril</option><option value="grade"' + (c.folha === 'grade' ? ' selected' : '') + '>Grade de barras</option></select></label>'
      + '<label class="map-panel-field"><span>Cor</span><input type="color" data-pa369="cor" value="' + c.cor + '"></label>'
      + '<label class="map-panel-field"><span>Abre para (+1 / −1)</span><input type="number" step="1" data-pa369="abrePara" value="' + c.abrePara + '"></label>'
      + '<label class="map-panel-field"><span>Curso (fração da largura)</span><input type="number" step="0.05" data-pa369="curso" value="' + c.curso + '"></label>'
      + '<label class="map-panel-field" title="Velocidade da ponta da folha ao abrir e fechar (deslizantes residenciais: 0,15 a 0,2 m/s; industriais até 0,3 m/s)"><span>Velocidade de abertura (m/s)</span><input type="number" step="0.01" min="0.03" max="1.5" data-pa369="vel" value="' + velPA(c) + '"></label>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-pa369="interior"' + (c.interior ? ' checked' : '') + '> Interior do motor (tampa transparente: motor, redutor sem-fim/coroa, pinhão, central)</label>'
      + '<div style="font-size:11px;opacity:.75">No 3D: E (ou duplo clique) abre/fecha. Largura × Altura do objeto = a folha.</div></div>'; };
    const wire = (pn, o, ctx, salvar) => pn.querySelectorAll('[data-pa369]').forEach((el) => el.addEventListener('change', () => { const cur = Object.assign({}, o.pa369 || {}), k = el.dataset.pa369; cur[k] = el.type === 'checkbox' ? el.checked : (el.type === 'number' ? +String(el.value).replace(',', '.') : el.value); o.pa369 = cur; try { salvar({ pa369: cur }); } catch (e) { /* ignora */ } }));
    CC.reg('portao-automatico369', { rotulo: 'Portão automático (deslizante, basculante, pivotante) com motor, engrenagens e controle', icone: '🚘', cat: 'estrutura', semEmpilhar: true, padrao: 'deslizante', modelos: {
      deslizante: { rotulo: 'Deslizante 3 × 1,8 m — trilho em V, cremalheira, motor de chão com pinhão', w: 3.0, d: 0.3, h: 1.8, build: buildDeslizante, depois: (g) => ligarMecanismo(g) },
      basculante: { rotulo: 'Basculante 2,6 × 2,2 m — sobe girando (pivô na correia dentada da coluna), motor de fuso no teto', w: 2.6, d: 0.3, h: 2.2, build: buildBasculante },
      pivotante: { rotulo: 'Pivotante (de abrir) 1,6 × 1,8 m — motor de braço articulado', w: 1.6, d: 0.3, h: 1.8, build: buildPivotante, depois: (g) => ligarMecanismo(g) },
      controle: { rotulo: 'Controle remoto de 4 botões (433 MHz)', w: 0.035, d: 0.06, h: 0.015, build: buildControle },
    }, painelExtra: (o) => (ObjDet.modeloDe(o) === 'controle' ? '' : campos(o)), wireExtra: wire });
  }
  registrar(0);
  window.PortaoAuto369 = { cfgPA, buildDeslizante, buildBasculante, buildPivotante };
})();
