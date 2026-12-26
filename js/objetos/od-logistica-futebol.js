/* =====================================================================================================================
 * js/objetos/od-logistica-futebol.js — [315ª rodada, 01/11/2026] PALETEIRAS, PALETES, EMPILHADEIRAS, BOLA DE FUTEBOL E ESTÁDIO
 *
 * Pedido verbatim: "Novos objetos, para todos os novos objetos faça pesquisa sobre modelos, tipos, formatos, medidas, documentação e outras
 * referências em sites especializados. Novos objetos: paleteira (manual e elétrica); paletes; empilhadeira; bola de futebol; estádio de futebol."
 *
 * (pesquisa em assets/pesquisas/codemirror-caminhao-veiculos-logistica-futebol-radio-mapa-txt.md)
 *  • 'palete' — PBR (padrão brasileiro, 1,00 × 1,20 × 0,14 m, 9 blocos, 4 entradas), Europalete EPAL (0,80 × 1,20 × 0,144 m), plástico
 *    (1,00 × 1,20 m), meio palete (0,60 × 0,80 m) e palete com carga (caixas e filme stretch).
 *  • 'paleteira' — manual (2 500 kg, garfos 1,15 m × 0,54 m, 85 mm abaixada / 200 mm erguida, rodas de direção Ø 200 mm e roletes duplos)
 *    e elétrica (bateria, timão com botões). E no timão/alavanca: sobe/desce os garfos.
 *  • 'empilhadeira' — contrabalançada a GLP 2,5 t (torre dupla, elevação 3 m, cilindro de gás atrás), elétrica 1,8 t e retrátil (patolas).
 *    Dirigível (E entra; W/A/S/D; R sobe e F desce os garfos; B buzina); painel com a altura dos garfos.
 *  • 'bola-futebol' — oficial tamanho 5 (Ø ~22 cm, 68–70 cm de circunferência, 410–450 g), clássica de 32 gomos (12 pentágonos + 20
 *    hexágonos), de futsal (tamanho 4, menos quique) e de society. E na bola: CHUTA na direção em que você olha (rola e para com atrito);
 *    esbarrando, a física do cenário empurra.
 *  • 'estadio-futebol' — campo oficial 105 × 68 m com as marcações da Regra 1 (área 16,5 m, pequena área 5,5 m, círculo 9,15 m, marca do
 *    pênalti 11 m), gols 7,32 × 2,44 m com redes, arquibancadas em degraus, cobertura, 4 torres de iluminação que acendem à noite e o
 *    placar; também só o campo oficial e um campo society (sintético, alambrado).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const OD = window.ObjDet, CC = window.CatalogoCasa, TAU = Math.PI * 2;
  const toast = (t, ty) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { type: ty || 'ok', duration: 2400 }); } catch (e) { /* ignora */ } };
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  function gravarObj(o, patch) { if (CC.gravarObj) CC.gravarObj(o, patch); else Object.assign(o, patch); }

  /* ═════════ PALETES ═════════ */
  function palete(P, c, s) {
    const { K } = c, mad = s.plastico ? K.plastico(0x1d4ed8, 0.6) : K.madeira(0xc8a06a), bloco = s.plastico ? mad : K.madeira(0xb08350);
    const W = s.W, D = s.D, H = s.H;
    /* tábuas de cima (7 no PBR), travessas, 9 blocos, tábuas de baixo (3) */
    const nT = s.tabuas || 7, tw = (W - 0.02) / nT * 0.72;
    if (s.plastico) { P.caixa(W, 0.03, D, 0, H - 0.015, 0, mad, { r: 0.008 }); for (let i = 0; i < 6; i++) P.caixa(W * 0.9, 0.032, 0.02, 0, H - 0.015, -D * 0.42 + i * D * 0.17, K.plastico(0x1e40af, 0.6)); }
    else for (let i = 0; i < nT; i++) P.caixa(tw, 0.022, D, -W / 2 + tw / 2 + i * (W - tw) / (nT - 1), H - 0.011, 0, mad, { semArred: true });
    [-1, 0, 1].forEach((k) => P.caixa(W, 0.022, 0.1, 0, H - 0.033, k * (D / 2 - 0.05), mad, { semArred: true }));   /* travessas */
    [-1, 0, 1].forEach((i) => [-1, 0, 1].forEach((k) => P.caixa(i ? 0.145 : 0.12, H - 0.066, 0.1, i * (W / 2 - 0.0725), 0.022 + (H - 0.066) / 2, k * (D / 2 - 0.05), bloco, { semArred: true })));   /* 9 blocos */
    [-1, 0, 1].forEach((i) => P.caixa(0.1, 0.022, D, i * (W / 2 - 0.05), 0.011, 0, mad, { semArred: true }));   /* tábuas de baixo */
    if (!s.plastico) P.caixa(0.05, 0.02, 0.0005, 0, H * 0.5, D / 2 + 0.0003, K.textura('carimboPBR', (g, w, h) => { g.fillStyle = '#c8a06a'; g.fillRect(0, 0, w, h); g.fillStyle = '#3b2412'; g.font = 'bold ' + Math.round(h * 0.5) + 'px sans-serif'; g.textAlign = 'center'; g.fillText(s.carimbo || 'PBR', w / 2, h * 0.68); }, 64, 32), { semArred: true });
    if (s.carga) {
      const cx = K.papel(0xb08a57), fit = K.vidro(0xe2e8f0, 0.25);
      for (let a = 0; a < 3; a++) for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) P.caixa(W / 2 - 0.02, 0.3095, D / 3 - 0.02, (i - 0.5) * W / 2, H + 0.1555 + a * 0.31, (k - 1) * D / 3, cx, { r: 0.004 });
      P.caixa(W + 0.01, 0.95, D + 0.01, 0, H + 0.48, 0, fit, { r: 0.02 });   /* filme stretch */
    }
  }
  CC.reg('palete', { rotulo: 'Palete (PBR, Europalete, plástico, meio palete, com carga)', icone: '🪵', cat: 'ferramentas', modelos: {
    pbr: { rotulo: 'Palete PBR 1,00 × 1,20 × 0,14 m (madeira, 9 blocos, 4 entradas, 1 200 kg dinâmico)', w: 1.0, d: 1.2, h: 0.14, build: (P, c) => palete(P, c, { W: 1.0, D: 1.2, H: 0.14, carimbo: 'PBR' }) },
    europalete: { rotulo: 'Europalete EPAL 0,80 × 1,20 × 0,144 m', w: 0.8, d: 1.2, h: 0.144, build: (P, c) => palete(P, c, { W: 0.8, D: 1.2, H: 0.144, tabuas: 5, carimbo: 'EPAL' }) },
    plastico: { rotulo: 'Palete de plástico 1,00 × 1,20 m (PEAD, lavável)', w: 1.0, d: 1.2, h: 0.15, build: (P, c) => palete(P, c, { W: 1.0, D: 1.2, H: 0.15, plastico: true }) },
    meio: { rotulo: 'Meio palete 0,60 × 0,80 m (display)', w: 0.6, d: 0.8, h: 0.144, build: (P, c) => palete(P, c, { W: 0.6, D: 0.8, H: 0.144, tabuas: 4 }) },
    carga: { rotulo: 'Palete PBR com carga (18 caixas e filme stretch) — 1,00 × 1,20 × 1,10 m', w: 1.0, d: 1.2, h: 1.1, build: (P, c) => palete(P, c, { W: 1.0, D: 1.2, H: 0.14, carga: true }) },
  } });

  /* ═════════ PALETEIRA (manual e elétrica) ═════════ */
  /* [316ª] "Refine os modelos das paleteiras, o mecanismo que faz subir deve ter junto as rodas. As rodas não devem ficar voando, mas sim
     ligadas a um mecanismo hidráulico da paleteira." Como numa transpaleteira de verdade: a UNIDADE DE DIREÇÃO (2 rodas Ø 200 mm no garfo
     da roda, a bomba hidráulica em cima e o timão articulado no cabeçote) fica no chão; ao bombear, a haste cromada da bomba sai e ERGUE o
     chassi (garfos 85 → 200 mm). Na ponta de cada garfo, os roletes de carga (tandem Ø 80 mm) ficam numa BALANÇA (bogie) presa por pino ao
     garfo e empurrada por uma HASTE que corre por dentro do garfo desde a alavanca no calcanhar: com o garfo em cima, a balança gira e os
     roletes continuam no chão — tudo ligado, nada solto. A geometria é refeita para a altura atual (E no timão sobe/desce). */
  const barraEntre = (P, a, b, larg, esp, mat) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); P.caixa(L, larg, esp, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, a[2], mat, { rz: Math.atan2(dy, dx), semArred: true }); };
  function paleteira(P, c, s) {
    const { K, obj } = c, aco = K.pintado(s.cor || 0xd97706), preto = K.plastico(0x111111, 0.5), cromo = K.cromo(), ferro = K.metal(0x4b5563, 0.45);
    const curso = 0.115, alt = obj && obj.garfoAlt315 ? curso : 0, Lg = 1.15, Wg = 0.16, sep = s.larg || 0.54, hG = 0.06, yTopo = 0.085 + alt;
    const zG = (k) => k * (sep / 2 - Wg / 2), xP = 0.22;   /* xP = eixo da unidade de direção (bomba + rodas) */
    /* ── chassi (sobe): garfos em perfil "C", calcanhar e colar da bomba ── */
    P.sub(0, alt, 0, { parte: 'garfos' }, (Q) => {
      [-1, 1].forEach((k) => {
        const z = zG(-k * 0) + k * (sep / 2 - Wg / 2);
        Q.caixa(Lg, 0.006, Wg, -Lg / 2, 0.085 - 0.003, z, aco, { semArred: true });   /* chapa de cima do garfo */
        [-1, 1].forEach((e) => Q.caixa(Lg, hG, 0.005, -Lg / 2, 0.085 - hG / 2, z + e * (Wg / 2 - 0.0025), aco, { semArred: true }));   /* abas do "C" */
        Q.caixa(0.06, 0.03, Wg - 0.01, -Lg + 0.03, 0.06, z, aco, { r: 0.008 });   /* ponteira arredondada */
        Q.caixa(0.012, 0.012, Wg - 0.02, -Lg + 0.25, 0.085 - 0.012, z, ferro, { semArred: true });   /* rolete de entrada no palete */
      });
      Q.caixa(0.14, 0.11, sep, 0.02, 0.035 + 0.02, 0, aco, { r: 0.012 });   /* calcanhar (une os garfos) */
      Q.caixa(0.06, 0.38, sep * 0.8, 0.05, 0.085 + 0.19, 0, aco, { r: 0.01 });   /* encosto de carga */
      Q.caixa(0.16, 0.04, 0.16, xP, 0.255, 0, aco, { r: 0.01 });   /* colar do chassi na cabeça da haste da bomba */
      Q.caixa(xP - 0.03, 0.04, 0.1, (xP + 0.06) / 2, 0.255, 0, aco, { semArred: true });   /* braço que liga o colar ao calcanhar */
    });
    /* ── unidade de direção (no chão): garfo da roda, 2 rodas Ø 200, bomba, haste e timão ── */
    const Rd = 0.1, yBomba0 = 0.2;
    [-1, 1].forEach((k) => P.sub(xP, Rd, k * 0.07, { parte: 'roda' }, (Q) => { Q.cil(Rd, Rd, 0.05, 0, 0, 0, K.borracha(0x1f2937), { rx: Math.PI / 2, seg: 22 }); Q.cil(Rd * 0.55, Rd * 0.55, 0.054, 0, 0, 0, K.plastico(0xe5e7eb, 0.5), { rx: Math.PI / 2, seg: 16 }); }));
    P.cil(0.012, 0.012, 0.2, xP, Rd, 0, ferro, { rx: Math.PI / 2, seg: 10 });   /* eixo das rodas */
    [-1, 1].forEach((k) => P.caixa(0.06, yBomba0 - Rd + 0.01, 0.01, xP, (Rd + yBomba0) / 2, k * 0.105, aco, { semArred: true }));   /* garfo da roda (placas) */
    P.caixa(0.09, 0.02, 0.22, xP, yBomba0, 0, aco, { semArred: true });   /* travessa do garfo (rolamento de direção) */
    P.cil(0.055, 0.06, 0.13, xP, yBomba0 + 0.075, 0, aco, { seg: 18 });   /* corpo da bomba (cilindro) */
    const hHaste = 0.035 + alt; P.cil(0.022, 0.022, hHaste, xP, yBomba0 + 0.14 + hHaste / 2, 0, cromo, { seg: 12 });   /* haste cromada (sai ao bombear) */
    if (s.eletrica) {
      /* elétrica: carenagem sobre a unidade (motor de tração e bateria de lítio) */
      P.caixa(0.36, 0.5, 0.56, xP + 0.08, 0.2 + 0.25, 0, K.pintado(0x1f2937), { r: 0.04 });
      P.caixa(0.32, 0.02, 0.5, xP + 0.08, 0.71, 0, K.plastico(0xfacc15, 0.5));
      P.caixa(0.05, 0.035, 0.035, xP - 0.11, 0.6, 0.2, K.emissor(0x22c55e, 1.2));   /* indicador de bateria */
      [-1, 1].forEach((k) => P.sub(xP + 0.18, 0.04, k * 0.22, { parte: 'roda' }, (Q) => Q.cil(0.04, 0.04, 0.04, 0, 0, 0, K.borracha(0x1f2937), { rx: Math.PI / 2, seg: 14 })));   /* rodízios estabilizadores */
      [-1, 1].forEach((k) => P.caixa(0.05, 0.16, 0.012, xP + 0.18, 0.12, k * 0.22, aco, { semArred: true }));
    }
    /* timão: articulado no cabeçote da bomba (pino), inclinado ~20° para trás */
    P.sub(xP, yBomba0 + 0.15, 0, { parte: 'timao' }, (Q) => {
      Q.caixa(0.06, 0.05, 0.12, 0, 0, 0, aco, { r: 0.01 });   /* cabeçote/pino */
      Q.cil(0.018, 0.018, 1.0, 0.17, 0.48, 0, aco, { rz: -0.35, seg: 8 });
      Q.caixa(0.05, 0.07, 0.38, 0.34, 0.94, 0, preto, { r: 0.02 });   /* alça */
      Q.caixa(0.035, 0.025, 0.07, 0.3, 0.9, 0, s.eletrica ? K.plastico(0x1d4ed8, 0.4) : K.metal(0x9ca3af, 0.3));   /* gatilho (subir/neutro/descer) */
    });
    /* ── ligação hidráulica → roletes: alavanca no calcanhar, hastes dentro dos garfos e balanças nas pontas ── */
    const yHaste = 0.085 - hG / 2 + alt;
    barraEntre(P, [xP - 0.02, yBomba0 + 0.02, 0], [0.04, yHaste, 0], 0.02, 0.06, ferro);   /* alavanca: unidade de direção → hastes */
    [-1, 1].forEach((k) => {
      const z = k * (sep / 2 - Wg / 2), xPino = -Lg + 0.16, yPino = 0.085 - 0.02 + alt, Rr = 0.04, xRol = -Lg + 0.1;
      P.caixa(Lg - 0.18, 0.012, 0.02, (0.04 + xPino) / 2, yHaste, z, ferro, { semArred: true });   /* haste dentro do garfo */
      [-1, 1].forEach((e) => barraEntre(P, [xPino, yPino, z + e * 0.045], [xRol, Rr, z + e * 0.045], 0.03, 0.008, ferro));   /* placas da balança (pino → eixo dos roletes) */
      P.cil(0.008, 0.008, 0.1, xPino, yPino, z, cromo, { rx: Math.PI / 2, seg: 8 });   /* pino da balança */
      [-0.045, 0.045].forEach((dx) => P.sub(xRol + dx, Rr, z, { parte: 'roda' }, (Q) => Q.cil(Rr, Rr, 0.07, 0, 0, 0, K.plastico(0x1d4ed8, 0.4), { rx: Math.PI / 2, seg: 16 })));   /* roletes tandem Ø 80 */
    });
  }
  CC.reg('paleteira', { rotulo: 'Paleteira (transpaleteira manual e elétrica)', icone: '🛻', cat: 'ferramentas', modelos: {
    manual: { rotulo: 'Paleteira manual 2 500 kg — garfos 1,15 × 0,54 m (85 → 200 mm)', info: 'E no timão: sobe/desce os garfos (bomba hidráulica); um palete em cima dos garfos sobe junto.', w: 1.6, d: 0.54, h: 1.25, build: (P, c) => paleteira(P, c, {}) },
    manual_larga: { rotulo: 'Paleteira manual larga — garfos 1,15 × 0,685 m', w: 1.6, d: 0.69, h: 1.25, build: (P, c) => paleteira(P, c, { larg: 0.685, cor: 0xdc2626 }) },
    eletrica: { rotulo: 'Paleteira elétrica 1 500 kg (bateria de lítio, timão com botões)', w: 1.75, d: 0.62, h: 1.3, build: (P, c) => paleteira(P, c, { eletrica: true, cor: 0xf59e0b }) },
  } });

  /* ═════════ EMPILHADEIRA (dirigível, garfos sobem, pega paletes) ═════════ */
  /* [316ª] "Os veículos empilhadeiras não devem ter peças voando. Devem ter as mesmas sistemáticas e nível de detalhes dos demais veículos. A
     empilhadeira deve poder pegar os paletes e ter seu modelo 3D mais detalhado." Refeita peça por peça, cada uma apoiada na de baixo:
     chassi entre as rodas, para-lamas/degraus sobre as dianteiras, contrapeso atrás (por cima das traseiras), capô com o banco em cima,
     coluna de direção saindo do painel até o volante, teto de proteção (FOPS) com 4 colunas apoiadas no chassi e no contrapeso, faróis e
     giroflex presos nas colunas/teto, cilindro de GLP no berço do contrapeso. Torre: externa presa ao eixo dianteiro (pinos de inclinação +
     2 cilindros de inclinação ao chassi), interna que sobe acima de 1,5 m (elevação total 3 m), carro porta-garfos com encosto de carga,
     correntes nas polias do cabeçote e garfos classe II (1 070 × 100 × 40 mm). Rodas: dianteiras de tração, TRASEIRAS esterçam (como as reais);
     dano, faróis (4 modos) e fogo pelo mesmo sistema dos outros veículos novos; rodas/suspensão por js/objetos/veiculos-rodas.js.
     PEGAR PALETE: dirigindo, encoste os garfos (baixos) dentro das entradas de um palete e aperte R — o palete sobe com os garfos e acompanha
     a empilhadeira; F desce até apoiar no chão (ou numa superfície) e solta. */
  function empilhadeira(P, c, s) {
    const { K } = c, tinta = K.pintado(s.cor || 0xf59e0b), preto = K.plastico(0x111111, 0.5), cinza = K.metal(0x4b5563, 0.45), grafite = K.pintado(0x374151), cromo = K.cromo();
    const ret = !!s.retratil, Rf = ret ? 0.17 : 0.33, Rt = ret ? 0.17 : 0.28, xF = ret ? 0.1 : 0.55, xT = ret ? -0.95 : -1.05, zF = 0.43, zT = 0.40;
    const roda = (x, z, R, l, traseira) => P.sub(x, R, z, { parte: 'roda' }, (Q) => {
      Q.cil(R, R, l, 0, 0, 0, K.borracha(0x111111), { rx: Math.PI / 2, seg: 24 });
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; Q.caixa(0.03, 0.02, l * 0.96, Math.cos(a) * R, Math.sin(a) * R, 0, K.borracha(0x0b0b0b), { rz: a, semArred: true }); }   /* garras do pneu (sólido/superelástico) */
      Q.cil(R * 0.58, R * 0.58, l + 0.006, 0, 0, 0, K.pintado(traseira ? 0xe5e7eb : 0xd1d5db), { rx: Math.PI / 2, seg: 18 });
      Q.cil(R * 0.18, R * 0.18, l + 0.012, 0, 0, 0, cinza, { rx: Math.PI / 2, seg: 10 });
    });
    [-1, 1].forEach((k) => { roda(xF, k * zF, Rf, ret ? 0.12 : 0.22, false); roda(xT, k * zT, Rt, 0.17, true); });
    P.caixa(0.12, 0.12, zF * 2 - 0.2, xF, Rf, 0, cinza, { semArred: true });   /* eixo de tração (diferencial) */
    P.caixa(0.1, 0.1, zT * 2 - 0.16, xT, Rt, 0, cinza, { semArred: true });   /* eixo de direção traseiro */
    /* chassi entre as rodas */
    const yCh0 = 0.16, yCh1 = 0.75;
    P.caixa(xF - xT + 0.3, yCh1 - yCh0, 0.62, (xF + xT) / 2 - 0.05, (yCh0 + yCh1) / 2, 0, tinta, { r: 0.04 });
    /* para-lamas/degraus sobre as rodas dianteiras (apoiados no chassi) */
    [-1, 1].forEach((k) => { P.caixa(0.75, 0.05, 0.27, xF - 0.08, Rf * 2 + 0.06, k * 0.445, tinta, { r: 0.02 }); P.caixa(0.75, Rf * 2 + 0.06 - yCh1 + 0.25, 0.02, xF - 0.08, (yCh1 - 0.25 + Rf * 2 + 0.06) / 2, k * 0.31, tinta, { semArred: true }); P.caixa(0.3, 0.02, 0.22, xF - 0.32, 0.36, k * 0.43, K.metal(0x9ca3af, 0.5), { semArred: true }); });   /* + degrau antiderrapante */
    /* contrapeso: por cima e atrás das rodas traseiras */
    const xC0 = xT - 0.45, xC1 = xT + 0.22, yC1 = 1.12;
    P.caixa(xC1 - xC0, yC1 - (Rt * 2 + 0.06), 1.12, (xC0 + xC1) / 2, (yC1 + Rt * 2 + 0.06) / 2, 0, grafite, { r: 0.1 });
    P.caixa(0.26, Rt * 2 + 0.06 - yCh0, 1.12, xC0 + 0.13, (Rt * 2 + 0.06 + yCh0) / 2, 0, grafite, { r: 0.06 });
    [-1, 1].forEach((k) => P.caixa(0.04, 0.1, 0.18, xC0 - 0.005, 0.85, k * 0.42, K.emissor(0xdc2626, 1.2), { semArred: true }));   /* lanternas traseiras (no contrapeso) */
    P.caixa(0.04, 0.12, 0.12, xC0 - 0.005, 0.45, 0, cinza, { semArred: true });   /* pino de reboque */
    /* capô (motor/bateria) entre o contrapeso e o painel, com o banco em cima */
    const xH0 = xC1 - 0.02, xH1 = xF - 0.35, yH = 0.98;
    /* [378ª] o capô era um bloco maciço que abria PARA BAIXO, com o banco parado no ar. Agora é uma tampa oca, com o banco preso nela (como nas empilhadeiras
       de verdade), que levanta pela dobradiça de trás e mostra a bateria (ou o motor) */
    const lwH = xH1 - xH0, hH = yH - yCh1;
    P.sub(xH0, yH, 0, { parte: 'capo', movel: { chave: 'capo', tipo: 'porta', eixo: 'z', angulo: 0.95, rotulos: ['abrir o capô (motor/bateria)', 'fechar o capô'] } }, (Q) => {
      Q.caixa(lwH, 0.03, 0.82, lwH / 2, -0.015, 0, tinta, { r: 0.012 }); [-1, 1].forEach((k) => Q.caixa(lwH, hH - 0.03, 0.025, lwH / 2, -hH / 2 - 0.015, k * 0.397, tinta, { semArred: true })); Q.caixa(0.025, hH - 0.03, 0.77, lwH - 0.0125, -hH / 2 - 0.015, 0, tinta, { semArred: true });
      Q.caixa(0.42, 0.1, 0.46, 0.3, 0.05, 0, preto, { r: 0.04 }); Q.caixa(0.08, 0.42, 0.46, 0.1, 0.31, 0, preto, { r: 0.04 }, 0);   /* banco e encosto */
      Q.caixa(0.06, 0.04, 0.04, 0.25, 0.12, 0.25, K.pintado(0xf97316), { semArred: true });   /* cinto de segurança (fivela) */
    });
    P.sub((xH0 + xH1) / 2, yCh1 + 0.071, 0, {}, (Q) => { if (s.eletrica) { Q.caixa(Math.min(0.62, lwH - 0.08), 0.14, 0.6, 0, 0, 0, K.pintado(0x1d4ed8)); for (let i = 0; i < 12; i++) Q.cil(0.022, 0.022, 0.02, (-0.25 + (i % 6) * 0.1) * Math.min(1, (lwH - 0.08) / 0.62), 0.08, i < 6 ? -0.16 : 0.16, K.plastico(0xdc2626, 0.4), { seg: 8 }); } else { Q.caixa(Math.min(0.5, lwH - 0.08), 0.14, 0.42, 0, 0, 0, cinza); for (let i = 0; i < 4; i++) Q.cil(0.035, 0.035, 0.05, -0.18 + i * 0.12, 0.09, 0, K.metal(0x9ca3af, 0.35), { seg: 10 }); } });
    /* painel e coluna de direção (do painel ao volante) */
    const xPn = xH1 + 0.02; P.caixa(0.14, 0.4, 0.7, xPn + 0.07, yCh1 + 0.2, 0, tinta, { r: 0.04 });   /* painel dianteiro */
    const ca = [xPn + 0.05, yCh1 + 0.38], cb = [xPn - 0.18, yCh1 + 0.72]; barraEntre(P, [ca[0], ca[1], 0], [cb[0], cb[1], 0], 0.06, 0.06, preto);
    P.cil(0.16, 0.16, 0.025, cb[0] - 0.01, cb[1] + 0.02, 0, preto, { rz: -0.85, seg: 22 }); P.cil(0.02, 0.02, 0.06, cb[0], cb[1] + 0.02, 0.12, preto, { rz: -0.85, seg: 8 });   /* volante e pomo */
    [0, 1, 2].forEach((i) => barraEntre(P, [xPn + 0.13, yCh1 + 0.38, -0.12 + i * 0.07], [xPn + 0.05, yCh1 + 0.62, -0.12 + i * 0.07], 0.012, 0.012, cinza));   /* alavancas de elevação, inclinação e deslocamento */
    P.caixa(0.03, 0.08, 0.16, xPn + 0.141, yCh1 + 0.3, -0.2, K.plastico(0x0b1215, 0.3));   /* mostrador */
    /* teto de proteção (FOPS): colunas da frente nos para-lamas, de trás no contrapeso */
    const yTeto = ret ? 2.15 : 2.12, xCF = xF - 0.3, xCT = xC1 - 0.06;
    [-1, 1].forEach((k) => { barraEntre(P, [xCF, Rf * 2 + 0.08, k * 0.47], [xCF - 0.12, yTeto, k * 0.47], 0.06, 0.06, preto); barraEntre(P, [xCT, yC1, k * 0.47], [xCT + 0.04, yTeto, k * 0.47], 0.06, 0.06, preto); });
    P.caixa(xCF - xCT - 0.1, 0.05, 1.0, (xCF + xCT - 0.08) / 2, yTeto + 0.025, 0, preto, { semArred: true });
    for (let i = 0; i < 6; i++) P.caixa(xCF - xCT - 0.2, 0.03, 0.025, (xCF + xCT - 0.08) / 2, yTeto + 0.06, -0.4 + i * 0.16, cinza, { semArred: true });   /* grade do teto */
    /* faróis de trabalho presos nas colunas da frente (suporte + farol) e giroflex sobre o teto */
    [-1, 1].forEach((k) => { const yL = yTeto - 0.25, xL = xCF - 0.12 * (yL - Rf * 2) / (yTeto - Rf * 2); P.caixa(0.06, 0.03, 0.05, xL + 0.04, yL, k * 0.47, preto, { semArred: true }); P.caixa(0.06, 0.08, 0.1, xL + 0.1, yL, k * 0.47, grafite, { r: 0.01 }); P.cil(0.035, 0.035, 0.01, xL + 0.135, yL, k * 0.47, K.emissor(0xfff7d6, 1.8), { rz: Math.PI / 2, seg: 14 }); });
    P.sub(xCT + 0.1, yTeto + 0.05, 0.3, { parte: 'giroflex316' }, (Q) => { Q.cil(0.04, 0.045, 0.02, 0, 0.01, 0, preto, { seg: 14 }); Q.cil(0.035, 0.035, 0.07, 0, 0.055, 0, K.emissor(0xffa000, 1.05), { seg: 14 }); });
    /* cilindro de GLP (20 kg) deitado no berço do contrapeso */
    if (!s.eletrica) { [-0.25, 0.25].forEach((z) => P.caixa(0.22, 0.05, 0.05, xT - 0.05, yC1 + 0.025, z, cinza, { semArred: true })); P.cil(0.15, 0.15, 0.72, xT - 0.05, yC1 + 0.05 + 0.15 - 0.02, 0, K.pintado(0xe5e7eb), { rx: Math.PI / 2, seg: 20 }); P.cil(0.03, 0.03, 0.07, xT - 0.05, yC1 + 0.2, 0.39, K.metal(0xc9a24a, 0.3), { rx: Math.PI / 2, seg: 8 }); P.tubo([[xT - 0.05, yC1 + 0.2, 0.42], [xT + 0.15, yC1 + 0.1, 0.45], [xH0 + 0.1, yCh1 + 0.1, 0.41]], 0.008, preto); }
    /* ── torre (mastro duplo) ── */
    const xM = ret ? 0.35 : xF + 0.27, hM = 2.0, yM0 = 0.1;
    [-1, 1].forEach((k) => { P.cil(0.03, 0.03, 0.12, xM - 0.08, Rf, k * 0.36, cromo, { rx: Math.PI / 2, seg: 10 }); });   /* pinos de inclinação no eixo dianteiro */
    [-1, 1].forEach((k) => { barraEntre(P, [xPn + 0.08, yCh1 - 0.1, k * 0.25], [xM - 0.02, yM0 + 1.0, k * 0.3], 0.07, 0.07, grafite); barraEntre(P, [xPn + 0.3, yCh1 + 0.02, k * 0.25], [xM - 0.02, yM0 + 1.0, k * 0.3], 0.035, 0.035, cromo); });   /* cilindros de inclinação (corpo + haste) */
    P.sub(xM, yM0, 0, { parte: 'torre' }, (Q) => {
      [-1, 1].forEach((k) => { Q.caixa(0.1, hM, 0.04, 0, hM / 2, k * 0.38, cinza); Q.caixa(0.1, hM, 0.012, 0, hM / 2, k * 0.36, cinza); Q.caixa(0.012, hM, 0.04, 0.044, hM / 2, k * 0.36, cinza); });   /* perfis "C" externos */
      Q.caixa(0.1, 0.08, 0.8, 0, 0.06, 0, cinza); Q.caixa(0.1, 0.06, 0.8, 0, hM - 0.03, 0, cinza);   /* travessas de baixo e de cima */
      Q.cil(0.045, 0.045, 1.55, -0.03, 0.06 + 0.775, 0, grafite, { seg: 12 });   /* corpo do cilindro de elevação (central) */
      /* torre interna: sobe acima de 1,5 m */
      Q.sub(0, 0, 0, { parte: 'torreInterna316' }, (R) => {
        [-1, 1].forEach((k) => { R.caixa(0.08, hM, 0.03, 0.05, hM / 2 + 0.03, k * 0.32, K.metal(0x6b7280, 0.4)); });
        R.caixa(0.08, 0.06, 0.7, 0.05, hM, 0, K.metal(0x6b7280, 0.4));   /* cabeçote */
        [-1, 1].forEach((k) => R.cil(0.05, 0.05, 0.04, 0.09, hM - 0.02, k * 0.15, cromo, { rx: Math.PI / 2, seg: 14 }));   /* polias das correntes */
        R.cil(0.025, 0.025, 1.55, -0.03, 0.06 + 1.55 / 2 + 0.6, 0, cromo, { seg: 10 });   /* haste do cilindro de elevação */
        const carro = R.sub(0.12, -0.088, 0, { parte: 'garfos' }, (C) => {
          C.caixa(0.05, 0.42, 1.0, 0, 0.21, 0, grafite);   /* placa porta-garfos (ISO 2328) */
          C.caixa(0.03, 1.0, 1.0, -0.005, 0.42 + 0.5, 0, preto); for (let i = 0; i < 8; i++) C.caixa(0.02, 1.0, 0.02, 0.01, 0.92, -0.45 + i * 0.128, preto);   /* encosto de carga (grade) */
          [-1, 1].forEach((k) => { C.caixa(0.04, 0.45, 0.1, 0.045, 0.225, k * 0.3, cinza); C.caixa(1.07, 0.04, 0.1, 0.065 + 0.535, 0.02, k * 0.3, cinza); C.caixa(0.05, 0.05, 0.1, 0.06, 0.045, k * 0.3, cinza, { rz: 0.785, semArred: true }); });   /* garfos classe II 1 070 × 100 × 40 */
          [-1, 1].forEach((k) => C.cil(0.006, 0.006, 1.7, -0.03, 0.85, k * 0.15, K.metal(0x111111, 0.3), { seg: 5 }));   /* correntes (do carro até a polia) */
        });
        if (carro) carro.userData.garfos315 = { y0: -0.088 };   /* garfos encostam no chão (1,2 cm) com a torre a 10 cm */
      });
    });
    if (ret) [-1, 1].forEach((k) => { P.caixa(1.1, 0.1, 0.12, 0.85, 0.12, k * 0.45, tinta); P.sub(1.35, 0.06, k * 0.45, { parte: 'roda' }, (Q) => Q.cil(0.06, 0.06, 0.08, 0, 0, 0, K.plastico(0x1d4ed8, 0.4), { rx: Math.PI / 2, seg: 14 })); });   /* patolas com roletes */
  }
  const EMP = {
    glp_25: { rotulo: 'Empilhadeira a GLP 2,5 t — torre dupla, elevação 3,0 m (3,6 × 1,15 × 2,15 m com os garfos)', w: 3.6, d: 1.15, h: 2.2, esp: { massa: 3900, cv: 55, t100: 99, vmax: 19, wb: 1.6, pneu: '7.00-12' }, build: (P, c) => empilhadeira(P, c, {}) },
    eletrica_18: { rotulo: 'Empilhadeira elétrica 1,8 t (bateria tracionária 48 V)', w: 3.3, d: 1.1, h: 2.15, esp: { massa: 3200, cv: 15, t100: 99, vmax: 16, wb: 1.4, pneu: '18x7-8' }, build: (P, c) => empilhadeira(P, c, { eletrica: true, cor: 0xdc2626 }) },
    retratil: { rotulo: 'Empilhadeira retrátil (patolas, para corredores estreitos) 1,6 t', w: 2.6, d: 1.15, h: 2.2, esp: { massa: 2800, cv: 12, t100: 99, vmax: 12, wb: 1.3, pneu: '' }, build: (P, c) => empilhadeira(P, c, { eletrica: true, retratil: true, cor: 0x2563eb }) },
  };
  const GARFOS = new Map();
  Object.values(EMP).forEach((m) => { m.depois = (g, c) => { if (c.wf || !c.obj) return; let car = null, interna = null, giro = null; g.traverse((x) => { if (!car && x.userData && x.userData.garfos315) car = x; if (x.userData && x.userData.parte === 'torreInterna316') interna = x; if (x.userData && x.userData.parte === 'giroflex316') giro = x; }); GARFOS.set(c.obj.id, { g, o: c.obj, car, interna, giro, eng: c.engine }); }; });
  CC.reg('empilhadeira', { rotulo: 'Empilhadeira (GLP, elétrica, retrátil) — dirigível, garfos sobem, pega paletes', icone: '🏗️', cat: 'ferramentas', semEmpilhar: true, modelos: EMP,
    painelExtra: (o) => '<div class="map-panel-section"><div class="map-panel-section-title">🏗️ Garfos</div><label class="map-panel-field"><span>Altura dos garfos (m)</span><input type="number" id="emp315" min="0" max="3" step="0.1" value="' + (+o.garfoAlt315 || 0) + '"></label><div style="font-size:11px;opacity:.75">Dirigindo: R sobe e F desce os garfos. Para pegar um palete: garfos embaixo, entre nas aberturas do palete e aperte R; F desce e solta. L faróis (alto/baixo/auto/desligado).</div></div>',
    wireExtra: (panel, o, ctx, salvar) => { const i = panel.querySelector('#emp315'); if (i) i.addEventListener('change', () => salvar({ garfoAlt315: cl(+i.value || 0, 0, 3) })); },
  });
  /* dirigível pelo sistema dos carros (como as máquinas de obra) */
  (function dirigir() {
    const D = window.ODDirigir; if (!D || !D.espec) { setTimeout(dirigir, 700); return; } if (D._emp315) return; D._emp315 = true;
    D.DIRIGIVEIS.empilhadeira = 1;
    const e0 = D.espec, p0 = D.posMotorista;
    D.espec = function (o) { if (!o || o.tipo !== 'empilhadeira') return e0.apply(this, arguments); const m = EMP[OD.modeloDe(o)] || EMP.glp_25; return Object.assign({ L: m.w, W: m.d, H: m.h, estilo: 'maquina', nome: m.rotulo, motor: { cil: 4, comb: /eletric|retrat/.test(OD.modeloDe(o)) ? 'Elétrico' : 'GLP', desc: m.rotulo } }, m.esp); };
    D.posMotorista = function (o) { if (!o || o.tipo !== 'empilhadeira') return p0.apply(this, arguments); return { x: OD.modeloDe(o) === 'retratil' ? -0.55 : -0.5, z: 0, y: 1.95 }; };
  })();
  /* ── pegar paletes ── */
  const LIGADOS = new Map();   /* id da empilhadeira → { pal, da, dx, dz, base } */
  /** ponto do meio dos garfos (mundo) e a altura do topo dos garfos */
  function garfosNoMundo(G, H) {
    const o = G.o, a = o.angulo || 0, mo = OD.modeloDe(o), xM = mo === 'retratil' ? 0.35 : 0.82, xc = xM + 0.12 + 0.065 + 0.535;
    return { x: o.x + Math.cos(a) * xc, z: o.y + Math.sin(a) * xc, a, y: (o.piso || 0) * H + (o.elevacao || 0) + 0.1 - 0.088 + cl(o._garfo || 0, 0, 3) + 0.04 };   /* y = topo dos garfos */
  }
  function paleteNosGarfos(view, G, H) {
    const f = garfosNoMundo(G, H), objs = (view._map && view._map.objects) || []; let melhor = null, dm = 0.45;
    objs.forEach((p) => {
      if (!p || p.tipo !== 'palete' || p === G.o) return;
      const d = Math.hypot(p.x - f.x, p.y - f.z); if (d > dm) return;
      let da = Math.abs(((((p.angulo || 0) - f.a) % (Math.PI / 2)) + Math.PI / 2) % (Math.PI / 2)); da = Math.min(da, Math.PI / 2 - da); if (da > 0.25) return;
      const pb = (p.piso || 0) * H + (+p.elevacao || 0), entrada = pb + 0.022, topo = pb + (+p.altura > 0.3 ? 0.14 : (+p.altura || 0.14)) - 0.022;
      if (f.y - 0.04 < entrada - 0.02 || f.y > topo + 0.03) return;   /* garfos dentro da abertura (entre as tábuas de baixo e as de cima) */
      dm = d; melhor = p;
    });
    return melhor;
  }
  function moverPalete(view, p, x, z, ang, elev) {
    p.x = x; p.y = z; p.angulo = ang; p.elevacao = Math.max(0, elev);
    const eng = view._engine, H = (view._map && view._map.alturaPiso) || 2.8;
    if (eng && eng._group) eng._group.children.forEach((g) => { if (g.userData && g.userData.objRef === p) { g.position.set(x, (p.piso || 0) * H + p.elevacao, z); g.rotation.y = -ang; g.matrixWorldNeedsUpdate = true; g.traverse((m) => { const pk = m.userData && m.userData.pick; if (pk && pk.pos) { pk.pos.x = x; pk.pos.z = z; } }); } });
  }
  function soltarPalete(view, idEmp) {
    const L = LIGADOS.get(idEmp); if (!L) return; LIGADOS.delete(idEmp);
    try { if (window.InfraTipos && InfraTipos.paraTodos) { InfraTipos.paraTodos(L.pal.id, (x) => { x.x = L.pal.x; x.y = L.pal.y; x.angulo = L.pal.angulo; x.elevacao = L.pal.elevacao; }); InfraTipos.salvar && InfraTipos.salvar(); } else if (window.DB && view._map) DB.saveMap(view._map); } catch (e) { /* ignora */ }
    toast('🪵 Palete apoiado.');
  }
  /* garfos: R sobe / F desce dirigindo; a posição acompanha o veículo dirigido */
  const teclas = { up: false, dn: false };
  window.addEventListener('keydown', (e) => { const V = window.View3D, o = V && V._carroControlado; if (!o || o.tipo !== 'empilhadeira') return; if (e.code === 'KeyR') { teclas.up = true; e.stopPropagation(); } if (e.code === 'KeyF') { teclas.dn = true; e.stopPropagation(); } }, true);
  window.addEventListener('keyup', (e) => { if (e.code === 'KeyR') teclas.up = false; if (e.code === 'KeyF') teclas.dn = false; }, true);
  (function laco() {
    const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { setTimeout(laco, 600); return; } if (E._emp315) return; E._emp315 = true;
    E.porQuadro.push((dt, view) => {
      try {
        dt = Math.min(0.1, dt || 0.016);
        const ctrl = view && view._carroControlado, H = (view && view._map && view._map.alturaPiso) || 2.8;
        GARFOS.forEach((G, id) => {
          if (!G.g.parent) { GARFOS.delete(id); return; }
          const o = G.o; if (o._garfo == null) o._garfo = +o.garfoAlt315 || 0;
          const g0 = o._garfo;
          if (ctrl === o) { if (teclas.up) o._garfo = Math.min(3, o._garfo + dt * 0.45); if (teclas.dn) o._garfo = Math.max(0, o._garfo - dt * 0.5); if (teclas.up || teclas.dn) { o.garfoAlt315 = +o._garfo.toFixed(2); } }
          else if (Math.abs((+o.garfoAlt315 || 0) - o._garfo) > 0.001) o._garfo += cl((+o.garfoAlt315 || 0) - o._garfo, -dt * 0.5, dt * 0.5);
          /* dois estágios: o carro sobe 1,5 m dentro da torre interna; acima disso a torre interna sobe junto */
          const lev = cl(o._garfo, 0, 3), ext = Math.max(0, lev - 1.5);
          if (G.interna) G.interna.position.y = ext;
          if (G.car) G.car.position.y = G.car.userData.garfos315.y0 + lev - ext;
          if (G.giro) { const on = ctrl === o; G.giro.traverse((m) => { if (m.isMesh && m.material && m.material.emissive && m.material.emissiveIntensity > 0.5) m.material.emissiveIntensity = on && Math.sin(performance.now() / 110) > 0 ? 2.4 : 0.6; }); }
          if (ctrl === o) { G.g.position.set(o.x, (o.piso || 0) * H + (o.elevacao || 0), o.y); G.g.rotation.y = -(o.angulo || 0); }
          /* paletes */
          const L = LIGADOS.get(id);
          if (!L && ctrl === o && o._garfo > g0 + 1e-5) { const p = paleteNosGarfos(view, G, H); if (p) { const f = garfosNoMundo(G, H), ca = Math.cos(-f.a), sa = Math.sin(-f.a), dx = p.x - f.x, dz = p.y - f.z; LIGADOS.set(id, { pal: p, da: (p.angulo || 0) - f.a, lx: dx * ca - dz * sa, lz: dx * sa + dz * ca, dy: ((p.piso || 0) * H + (+p.elevacao || 0)) - (f.y - 0.04 - 0.022) }); toast('🪵 Palete nos garfos — F desce e solta.'); } }
          const L2 = LIGADOS.get(id);
          if (L2) {
            if (!(view._map && (view._map.objects || []).includes(L2.pal))) { LIGADOS.delete(id); return; }
            const f = garfosNoMundo(G, H), ca = Math.cos(f.a), sa = Math.sin(f.a), x = f.x + L2.lx * ca - L2.lz * sa, z = f.z + L2.lx * sa + L2.lz * ca;
            let elev = f.y - 0.096 - (L2.pal.piso || 0) * H;   /* o topo dos garfos encosta embaixo do tablado do palete (0,096 m acima da base) */
            /* desceu até o chão (ou numa superfície): solta */
            let chao = 0; try { chao = window.Mapping && Mapping.alturaDoPiso ? Mapping.alturaDoPiso(view._map, x, z, { limite: (L2.pal.piso || 0) * H + elev + 0.05 }) - (L2.pal.piso || 0) * H : 0; } catch (e) { chao = 0; }
            if (!Number.isFinite(chao)) chao = 0;
            if (elev <= chao + 0.002 && o._garfo < g0) { moverPalete(view, L2.pal, x, z, f.a + L2.da, chao); soltarPalete(view, id); }
            else moverPalete(view, L2.pal, x, z, f.a + L2.da, Math.max(chao, elev));
          }
          if (L2 && ctrl !== o && view && view._carroControlado == null) { /* saiu da empilhadeira com o palete em cima: fica nos garfos (gravado) */ soltarPalete(view, id); }
        });
      } catch (er) { /* ignora */ }
    });
  })();

  /* ═════════ BOLA DE FUTEBOL (chutar) ═════════ */
  function texBola(K, tipo) {
    return K.textura('bola315_' + tipo, (g, w, h) => {
      g.fillStyle = tipo === 'futsal' ? '#fde047' : '#f8fafc'; g.fillRect(0, 0, w, h);
      /* gomos: pentágonos pretos no padrão do icosaedro truncado (projeção equiretangular aproximada) */
      g.fillStyle = tipo === 'classica' ? '#111' : tipo === 'futsal' ? '#1d4ed8' : '#dc2626'; g.strokeStyle = '#475569'; g.lineWidth = 1.5;
      const pts = [[0.5, 0.0], [0.5, 1.0]]; for (let i = 0; i < 5; i++) { pts.push([(i / 5) % 1, 0.35]); pts.push([((i + 0.5) / 5) % 1, 0.65]); }
      pts.forEach(([u, v]) => { const cx = u * w, cy = v * h, r = (v === 0 || v === 1) ? h * 0.13 : h * 0.1; g.beginPath(); for (let k = 0; k < 5; k++) { const a = k / 5 * TAU - Math.PI / 2; const x = cx + Math.cos(a) * r * 1.6, y = cy + Math.sin(a) * r; k ? g.lineTo(x, y) : g.moveTo(x, y); } g.closePath(); g.fill(); });
      for (let i = 0; i < 40; i++) { g.beginPath(); const y = (i / 40) * h; g.moveTo(0, y); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * 0.05 + i) * 3); g.globalAlpha = 0.06; g.stroke(); g.globalAlpha = 1; }   /* costuras */
    }, 512, 256);
  }
  function bola(P, c, s) { P.esfera(s.R, 0, s.R, 0, texBola(c.K, s.tipo), { seg: 32, segV: 20 }); }
  CC.reg('bola-futebol', { rotulo: 'Bola de futebol (oficial nº 5, clássica de 32 gomos, futsal, society) — E chuta', icone: '⚽', cat: 'casa', mao: true, nomeMao: 'a bola', modelos: {
    oficial: { rotulo: 'Bola oficial nº 5 — Ø 22 cm, 68–70 cm de circunferência, 410–450 g', w: 0.22, d: 0.22, h: 0.22, build: (P, c) => bola(P, c, { R: 0.11, tipo: 'oficial' }) },
    classica: { rotulo: 'Bola clássica de 32 gomos (12 pentágonos pretos + 20 hexágonos brancos)', w: 0.22, d: 0.22, h: 0.22, build: (P, c) => bola(P, c, { R: 0.11, tipo: 'classica' }) },
    futsal: { rotulo: 'Bola de futsal nº 4 (Ø 20 cm, 400–440 g, quique menor)', w: 0.2, d: 0.2, h: 0.2, build: (P, c) => bola(P, c, { R: 0.1, tipo: 'futsal' }) },
  } });
  (function fisica() { const F = window.ODFisica; if (!F || !F.SOLTOS) { setTimeout(fisica, 700); return; } F.SOLTOS['bola-futebol'] = [0.43, 0.11, 0.05, false]; F.SOLTOS.palete = [25, 0.6, 0.45, false]; F.SOLTOS.paleteira = [70, 0.55, 0.3, false]; })();
  /** chute: a bola rola na direção do olhar (velocidade inicial ~8 m/s), girando, e para com o atrito de rolamento */
  const ROLANDO = new Map();
  function chutar(view, o) {
    const cam = view._camera, eng = view._engine; if (!cam || !eng) return;
    let g = null; eng._group.children.forEach((x) => { if (!g && x.userData && x.userData.objRef === o) g = x; });
    const dx = -Math.sin(cam.yaw || 0), dz = Math.cos(cam.yaw || 0);   /* frente da câmera (convenção do motor: rotY(yaw) de {0,0,1}) */
    const v = 7 + Math.random() * 3; ROLANDO.set(o.id, { o, g, vx: dx * v, vz: dz * v, R: (+o.altura || 0.22) / 2 });
    toast('⚽ Chute!');
  }
  (function rolar() {
    const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { setTimeout(rolar, 600); return; } if (E._bola315) return; E._bola315 = true;
    E.porQuadro.push((dt, view) => {
      if (!ROLANDO.size) return; dt = Math.min(0.1, dt || 0.016);   /* [378ª] real até 10 quadros por segundo (o limite de 0,05 s deixava tudo em câmera lenta abaixo de 20) */
      ROLANDO.forEach((B, id) => {
        const sp = Math.hypot(B.vx, B.vz); if (sp < 0.15) { ROLANDO.delete(id); try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(id, { x: B.o.x, y: B.o.y }); } catch (e) { /* ignora */ } return; }
        const desac = Math.max(0, sp - (0.6 + 0.02 * sp * sp) * dt) / sp; B.vx *= desac; B.vz *= desac;
        let nx = B.o.x + B.vx * dt, nz = B.o.y + B.vz * dt;
        /* paredes: quica */
        try { const M = view._map; (M.walls || []).forEach((w) => { const ax = w.x1, ay = w.y1, bx = w.x2, by = w.y2, L = Math.hypot(bx - ax, by - ay) || 1, t = cl(((nx - ax) * (bx - ax) + (nz - ay) * (by - ay)) / (L * L), 0, 1), px = ax + t * (bx - ax), pz = ay + t * (by - ay), d = Math.hypot(nx - px, nz - pz); if (d < B.R + (+w.espessura || 0.15) / 2) { const n0 = (nx - px) / (d || 1), n1 = (nz - pz) / (d || 1), vn = B.vx * n0 + B.vz * n1; if (vn < 0) { B.vx -= 1.6 * vn * n0; B.vz -= 1.6 * vn * n1; nx = B.o.x; nz = B.o.y; } } }); } catch (e) { /* ignora */ }
        B.o.x = nx; B.o.y = nz;
        if (B.g) { B.g.position.x = nx; B.g.position.z = nz; const ax = new (view._engine.THREE.Vector3)(B.vz, 0, -B.vx).normalize(); B.g.rotateOnWorldAxis(ax, sp * dt / B.R); }
      });
    });
  })();
  /** [316ª] paleteira: o palete que está em cima dos garfos sobe/desce 115 mm junto */
  function paletePaleteira316(o, sobe) {
    const V = window.View3D, map = V && V._map; if (!map) return; const a = o.angulo || 0, xc = -0.575, fx = o.x + Math.cos(a) * xc, fz = o.y + Math.sin(a) * xc;
    (map.objects || []).forEach((p) => { if (!p || p.tipo !== 'palete') return; const lx = (p.x - fx) * Math.cos(-a) - (p.y - fz) * Math.sin(-a), lz = (p.x - fx) * Math.sin(-a) + (p.y - fz) * Math.cos(-a); if (Math.abs(lx) > 0.45 || Math.abs(lz) > 0.35) return; if (Math.abs((+p.elevacao || 0) - (o.elevacao || 0) - (sobe ? 0 : 0.115)) > 0.03) return;
      const el = Math.max(0, (+p.elevacao || 0) + (sobe ? 0.115 : -0.115)); if (V) moverPalete(V, p, p.x, p.y, p.angulo || 0, el); if (window.InfraTipos && InfraTipos.paraTodos) { InfraTipos.paraTodos(p.id, (x) => { x.elevacao = el; }); InfraTipos.salvar && InfraTipos.salvar(); } });
  }
  (function interacao() {
    const I = window.Interacao; if (!I || !I.registrar) { setTimeout(interacao, 600); return; } if (I._bola315) return; I._bola315 = true;
    I.registrar({ id: 'bola-315', prioridade: 40, alvo(m) { const o = m.obj; if (!o || o.tipo !== 'bola-futebol' || m.dist > 2.2) return null; return { rotulo: 'chutar a bola', executar: () => chutar(window.View3D, o) }; } });
    I.registrar({ id: 'paleteira-315', prioridade: 35, alvo(m) { const o = m.obj; if (!o || o.tipo !== 'paleteira' || m.dist > 2.5) return null; return { rotulo: o.garfoAlt315 ? 'baixar os garfos' : 'subir os garfos (bombear)', executar: () => { paletePaleteira316(o, !o.garfoAlt315); gravarObj(o, { garfoAlt315: !o.garfoAlt315 }); try { window.InfraTipos && InfraTipos.refazer && InfraTipos.refazer(o.id); } catch (e) { /* ignora */ } } }; } });
  })();

  /* ═════════ ESTÁDIO / CAMPO DE FUTEBOL ═════════ */
  function texCampo(K, L, W, society) {
    return K.textura('campo315_' + (society ? 's' : 'o'), (g, w, h) => {
      const sx = w / L, sy = h / W;
      for (let i = 0; i < 18; i++) { g.fillStyle = i % 2 ? '#2f8a3a' : '#3a9a45'; g.fillRect(i * w / 18, 0, w / 18 + 1, h); }   /* faixas do corte da grama */
      g.strokeStyle = '#f8fafc'; g.lineWidth = Math.max(2, 0.12 * sx); const R = (x, y, a, b) => g.strokeRect(x * sx, y * sy, a * sx, b * sy);
      R(0.06, 0.06, L - 0.12, W - 0.12); g.beginPath(); g.moveTo(L / 2 * sx, 0); g.lineTo(L / 2 * sx, h); g.stroke();
      const c9 = society ? 3 : 9.15, ga = society ? 6 : 16.5, gl = society ? 14 : 40.32, pa = society ? 2 : 5.5, pl = society ? 7 : 18.32, pen = society ? 6 : 11;
      g.beginPath(); g.arc(L / 2 * sx, W / 2 * sy, c9 * sx, 0, TAU); g.stroke();
      [0, 1].forEach((k) => {
        const x0 = k ? L - ga : 0; R(x0, (W - gl) / 2, ga, gl); R(k ? L - pa : 0, (W - pl) / 2, pa, pl);
        g.fillStyle = '#f8fafc'; g.beginPath(); g.arc((k ? L - pen : pen) * sx, W / 2 * sy, 0.3 * sx, 0, TAU); g.fill();
        if (!society) { g.beginPath(); const cx = (k ? L - pen : pen) * sx, ang = Math.acos((ga - pen) / 9.15); g.arc(cx, W / 2 * sy, 9.15 * sx, k ? Math.PI - ang : -ang, k ? Math.PI + ang : ang); g.stroke(); }
      });
      [[0, 0], [L, 0], [0, W], [L, W]].forEach(([x, y]) => { g.beginPath(); g.arc(x * sx, y * sy, 1 * sx, 0, TAU); g.stroke(); });
      g.fillStyle = '#f8fafc'; g.beginPath(); g.arc(L / 2 * sx, W / 2 * sy, 0.3 * sx, 0, TAU); g.fill();
    }, 2048, Math.round(2048 * W / L), { roughness: 0.95 });
  }
  /* [316ª] redes de verdade: "a rede de contorno do estádio [está] embaçada, quando se olha de perto e está fora de um tamanho real (muito
     grande e esticada horizontalmente)". A textura antiga era UMA imagem de 256 px esticada na peça inteira (56 m de alambrado → losangos de
     3 m de largura por 44 cm de altura, borrados). Agora cada rede usa a textura de UMA malha repetida em METROS (Monumentos316.matRede):
     rede de gol e de proteção de polietileno com malha de 12 × 12 cm e fio de 4 mm, alambrado de arame galvanizado com losango de 5 cm e fio
     de 2,5 mm — nítidas de perto e, de longe, com mipmaps que preservam a cobertura do fio (não somem nem viram borrão). */
  const redeDe = (c, K, tipo, tile, fio, cor) => (window.Monumentos316 && c ? Monumentos316.matRede(c, tipo, tile, fio, cor) : K.textura('rede315', (g, ww, hh) => { g.clearRect(0, 0, ww, hh); g.strokeStyle = 'rgba(245,245,245,.85)'; g.lineWidth = 2; for (let i = 0; i <= ww; i += 12) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, hh); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(ww, i); g.stroke(); } }, 256, 256, { transparent: true, alphaTest: 0.3, side: 2 }));
  function gol(P, K, x, k, w, h, c) {
    const br = K.pintado(0xf8fafc), rede = redeDe(c, K, 'quadrada', 0.12, 0.004, '#f5f5f5'), ferro = K.metal(0x9ca3af, 0.35);
    [-1, 1].forEach((z) => P.cil(0.06, 0.06, h, x, h / 2, z * w / 2, br, { seg: 12 }));
    P.cil(0.06, 0.06, w, x, h, 0, br, { rx: Math.PI / 2, seg: 12 });
    /* rede: teto de 0,8 m, fundo inclinado até 2,0 m no chão, laterais; armação de tubos atrás (suportes da rede) */
    const pT = 0.8 * k, pB = 2.0 * k, ang = Math.atan2(h, Math.abs(pB - pT)), Lf = Math.hypot(h, pB - pT);
    P.caixa(Math.abs(pT), 0.006, w, x + pT / 2, h, 0, rede, { semArred: true });
    P.caixa(0.006, Lf, w, x + (pT + pB) / 2, h / 2, 0, rede, { rz: k * (Math.PI / 2 - ang), semArred: true });
    [-1, 1].forEach((z) => { const sh = new c.T.Shape(); sh.moveTo(0, 0); sh.lineTo(pB, 0); sh.lineTo(pT, h); sh.lineTo(0, h); sh.lineTo(0, 0); const g2 = new c.T.ShapeGeometry(sh); P.add(g2, rede, x, 0, z * w / 2); });
    [-1, 1].forEach((z) => { P.tubo([[x, h, z * w / 2], [x + pT, h, z * w / 2], [x + pB, 0.02, z * w / 2]], 0.02, ferro); });
    P.tubo([[x + pB, 0.02, -w / 2], [x + pB, 0.02, w / 2]], 0.02, ferro);
  }
  /** cerca do campo: alambrado (losango 5 cm) até 2 m + rede de proteção (12 cm) até `hT`, postes a cada 3 m e cabo de aço em cima */
  function cerca(P, c, K, x0, z0, x1, z1, hT) {
    const L = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(z1 - z0, x1 - x0), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, ry = -ang;
    const alamb = redeDe(c, K, 'losango', 0.05, 0.0025, '#c7cbd1'), rede = redeDe(c, K, 'quadrada', 0.12, 0.004, '#1f2a1f'), poste = K.metal(0xb8bec6, 0.3);
    P.caixa(L, 2.0, 0.004, cx, 1.0, cz, alamb, { ry, semArred: true });
    if (hT > 2.05) P.caixa(L, hT - 2.0, 0.004, cx, 2.0 + (hT - 2.0) / 2, cz, rede, { ry, semArred: true });
    const n = Math.max(1, Math.round(L / 3)); for (let i = 0; i <= n; i++) { const f = i / n, x = x0 + (x1 - x0) * f, z = z0 + (z1 - z0) * f; P.cil(0.03, 0.03, hT + 0.1, x, (hT + 0.1) / 2, z, poste, { seg: 10 }); }
    [0.05, 2.0, hT].forEach((y) => P.cil(0.012, 0.012, L, cx, y, cz, poste, { rz: Math.PI / 2, ry, seg: 6 }));   /* tubo de baixo, travessa e cabo de aço */
  }
  /** contorno "pista de atletismo" (retas de comprimento L ao longo de x, curvas de raio R) deslocado de `d` */
  function formaPista(T, L, R) { const sh = new T.Shape(); sh.moveTo(-L / 2, -R); sh.lineTo(L / 2, -R); sh.absarc(L / 2, 0, R, -Math.PI / 2, Math.PI / 2, false); sh.lineTo(-L / 2, R); sh.absarc(-L / 2, 0, R, Math.PI / 2, Math.PI * 1.5, false); return sh; }
  function anelPista(T, L, R0, R1, alt) { const sh = formaPista(T, L, R1), h = formaPista(T, L, R0); sh.holes.push(new T.Path(h.getPoints(48).reverse())); const g = new T.ExtrudeGeometry(sh, { depth: alt, bevelEnabled: false, curveSegments: 24 }); g.rotateX(-Math.PI / 2); return g; }
  function estadio(P, c, s) {
    const { K } = c, L = s.L, W = s.W, conc = K.plastico(0xa8a29e, 0.95);
    P.caixa(L + 8, 0.05, W + 8, 0, 0.025, 0, K.plastico(s.society ? 0x15803d : 0x2f7a35, 0.95), { semArred: true });   /* entorno */
    P.caixa(L, 0.02, W, 0, 0.055, 0, texCampo(K, L, W, s.society), { semArred: true });
    [-1, 1].forEach((k) => gol(P, K, k * (L / 2), k, s.society ? 5 : 7.32, s.society ? 2.0 : 2.44, c));
    [-1, 1].forEach((k) => [-1, 1].forEach((j) => P.cil(0.02, 0.02, 1.5, k * (L / 2 - 0.05), 0.75, j * (W / 2 - 0.05), K.pintado(0xfacc15), { seg: 6 })));   /* bandeirinhas de escanteio */
    if (s.society) { const ex = L / 2 + 3, ez = W / 2 + 3; cerca(P, c, K, -ex, -ez, ex, -ez, 6); cerca(P, c, K, ex, -ez, ex, ez, 6); cerca(P, c, K, ex, ez, -ex, ez, 6); cerca(P, c, K, -ex, ez, -ex, -ez, 6); return; }   /* [316ª] alambrado 2 m + rede de proteção até 6 m */
    if (!s.arquibancada && !s.pista) { [-1, 1].forEach((k) => cerca(P, c, K, k * (L / 2 + 4), -10, k * (L / 2 + 4), 10, 6)); return; }   /* [316ª] campo oficial: rede de proteção atrás dos gols */
    if (s.pista) {
      /* [316ª] estádio olímpico: pista de 400 m (retas de 84,39 m, curvas de raio 36,5 m, 8 raias de 1,22 m) em volta do campo */
      const T = c.T, Lr = 84.39, R0 = 36.5, nR = 8, lr = 1.22, R1 = R0 + nR * lr;
      P.add(anelPista(T, Lr, R0 - 0.5, R1 + 1.5, 0.04), K.plastico(0xb4442e, 0.85), 0, 0.03, 0);
      for (let i = 0; i <= nR; i++) P.add(anelPista(T, Lr, R0 + i * lr - 0.025, R0 + i * lr + 0.025, 0.005), K.plastico(0xf8fafc, 0.6), 0, 0.071, 0);
      const nF = 20, conc = K.plastico(0xa8a29e, 0.95), cad = [K.plastico(0x1d4ed8, 0.5), K.plastico(0xf8fafc, 0.5)];
      for (let f = 0; f < nF; f++) { const r0 = R1 + 5 + f * 0.8, y = 1.0 + f * 0.4; P.add(anelPista(T, Lr, r0, r0 + 0.8, y), conc, 0, 0, 0); if (f % 2 === 0) P.add(anelPista(T, Lr, r0 + 0.1, r0 + 0.5, 0.22), cad[(f / 2) % 2], 0, y, 0); }
      P.add(anelPista(T, Lr, R1 + 5 + nF * 0.8 * 0.45, R1 + 5 + nF * 0.8 + 2, 0.3), K.metal(0xd1d5db, 0.35), 0, 1.0 + nF * 0.4 + 7, 0);   /* cobertura anelar */
      const rP = R1 + 5 + nF * 0.8 + 1.5; for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, x = Math.cos(a) * (Lr / 2 + rP) * (Math.abs(Math.cos(a)) > 0.5 ? 1 : 0.7), z = Math.sin(a) * rP; P.cil(0.4, 0.4, 1.0 + nF * 0.4 + 7, x, (1.0 + nF * 0.4 + 7) / 2, z, K.metal(0x9ca3af, 0.35), { seg: 10 }); }
      return;
    }
    if (!s.arquibancada) return;
    /* arquibancadas em degraus (40 cm de altura e 80 cm de piso por fileira), dos 4 lados, com cadeiras coloridas */
    const nF = s.fileiras || 22, recuo = 8, cadeira = [K.plastico(0x1d4ed8, 0.5), K.plastico(0xdc2626, 0.5), K.plastico(0xfacc15, 0.5)];
    const lado = (comp, x0, z0, ang) => P.sub(x0, 0, z0, { ry: ang }, (Q) => {
      for (let i = 0; i < nF; i++) { const y = 1.2 + i * 0.4, z = i * 0.8; Q.caixa(comp, 0.4 + y - 0.4, 0.8, 0, (y) / 2, z + 0.4, conc, { semArred: true }); if (i % 2 === 0) Q.caixa(comp * 0.98, 0.22, 0.42, 0, y + 0.11, z + 0.3, cadeira[(i / 2) % 3], { semArred: true }); }
      Q.caixa(comp, 1.2, 0.25, 0, 0.6, -0.15, K.pintado(0x1f2937), { semArred: true });   /* muro do fosso com placas */
      Q.caixa(comp * 0.96, 0.9, 0.02, 0, 0.75, -0.29, K.textura('placasPub315', (g, w, h) => { const cores = ['#0ea5e9', '#f97316', '#22c55e', '#a855f7', '#eab308']; for (let i = 0; i < 10; i++) { g.fillStyle = cores[i % 5]; g.fillRect(i * w / 10, 0, w / 10, h); g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(h * 0.4) + 'px sans-serif'; g.textAlign = 'center'; g.fillText(['ÁGUA VIVA', 'BOLA 10', 'CAMPO VERDE', 'GOL+', 'TORCIDA'][i % 5], (i + 0.5) * w / 10, h * 0.65); } }, 1024, 64), { semArred: true });
      if (s.cobertura) { Q.caixa(comp, 0.3, nF * 0.8 * 0.825 + 1, 0, 1.2 + nF * 0.4 + 6, nF * 0.8 * 0.5875 + 0.5, K.metal(0xd1d5db, 0.35), { semArred: true });   /* [378ª] até os pilares (parava 1,5 m antes deles) */ for (let x = -comp / 2 + 5; x < comp / 2; x += 15) Q.cil(0.3, 0.3, 1.2 + nF * 0.4 + 6, x, (1.2 + nF * 0.4 + 6) / 2, nF * 0.8 + 0.5, K.metal(0x9ca3af, 0.35), { seg: 10 }); }
    });
    lado(L + 10, 0, W / 2 + recuo, 0); lado(L + 10, 0, -(W / 2 + recuo), Math.PI); lado(W + 4, L / 2 + recuo, 0, -Math.PI / 2); if (!s.ferradura) lado(W + 4, -(L / 2 + recuo), 0, Math.PI / 2);   /* [316ª] ferradura: aberto atrás de um gol */
    if (s.cobertaTotal) {
      /* [316ª] arena: cobertura total. [318ª] o vão central (73,5 × 40,8 m) agora é um TETO RETRÁTIL: duas metades em abóbada (vidro sobre
         arcos de aço) que correm sobre trilhos para as pontas, estacionando sobre a cobertura fixa (como os tetos deslizantes das arenas) */
      const ext = nF * 0.8 + recuo + 2, yR = 1.2 + nF * 0.4 + 9, mt = K.metal(0xd1d5db, 0.35), hx = L / 2 + ext, hz = W / 2 + ext, oL = L * 0.35, oW = W * 0.3;
      P.caixa(2 * hx, 0.5, hz - oW, 0, yR, (hz + oW) / 2, mt, { semArred: true }); P.caixa(2 * hx, 0.5, hz - oW, 0, yR, -(hz + oW) / 2, mt, { semArred: true });
      P.caixa(hx - oL, 0.5, 2 * oW, (hx + oL) / 2, yR, 0, mt, { semArred: true }); P.caixa(hx - oL, 0.5, 2 * oW, -(hx + oL) / 2, yR, 0, mt, { semArred: true });
      { const pil = K.metal(0x9ca3af, 0.35), xs = hx - 1, zs = hz - 1; for (let i = 0; i <= 8; i++) [1, -1].forEach((k) => P.cil(0.45, 0.45, yR, -xs + i * xs / 4, yR / 2, k * zs, pil, { seg: 10 })); for (let i = 1; i < 6; i++) [1, -1].forEach((k) => P.cil(0.45, 0.45, yR, k * xs, yR / 2, -zs + i * zs / 3, pil, { seg: 10 })); }   /* [378ª] pilares da cobertura (ela pairava sobre as arquibancadas) */
      for (let i = -2; i <= 2; i++) [1, -1].forEach((k) => P.caixa(0.6, 1.8, hz - oW - 1, i * oL / 2, yR + 1.1, k * (hz + oW + 1) / 2, K.metal(0x9ca3af, 0.35), { semArred: true }));   /* treliças (fora do vão) */
      [1, -1].forEach((k) => P.caixa(2 * hx - 4, 0.3, 0.5, 0, yR + 0.4, k * (oW + 0.6), K.metal(0x64748b, 0.4), { semArred: true }));   /* trilhos */
      if (!c.stub) {
        const vid = K.vidro(0xe0f2fe, 0.35), arc = K.metal(0x94a3b8, 0.4);
        [1, -1].forEach((k, i) => painel318(P, k * oL / 2, yR + 0.55, 0, [k * (oL + 1), 0.15, 0], 1.6, i * 0.25, (Q) => {
          const ab = abobada318(c.T, oL + 0.6, 2 * oW + 1.6, 4.5, 28); Q.add(ab.geo, vid, 0, 0, 0);
          for (let j = 0; j <= 6; j++) { const x = -(oL + 0.6) / 2 + j * (oL + 0.6) / 6, pts = []; for (let q = 0; q <= 12; q++) { const f = -ab.f0 + 2 * ab.f0 * q / 12; pts.push([x, ab.R * Math.cos(f) - ab.R * Math.cos(ab.f0) + 0.08, ab.R * Math.sin(f)]); } Q.tubo(pts, 0.18, arc, { seg: 6 }); }   /* arcos */
          [1, -1].forEach((z) => Q.caixa(oL + 0.6, 0.35, 0.6, 0, 0.1, z * (oW + 0.8), arc, { semArred: true }));   /* vigas-carro sobre os trilhos */
        }));
        salaOperacoes318(P, c, 0, -(W / 2 + 5.8), 0);   /* sala de operações na beira do campo */
      }
    }
    /* torres de iluminação nos cantos (acendem à noite — parte 'refletores') */
    const hT = 45;
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => {
      const x = a * (L / 2 + recuo + nF * 0.8 + 4), z = b * (W / 2 + recuo + nF * 0.8 + 4);
      P.cil(0.6, 1.0, hT, x, hT / 2, z, K.metal(0x9ca3af, 0.35), { seg: 10 });
      P.sub(x, hT, z, { ry: Math.atan2(-x, -z) }, (Q) => { Q.caixa(6, 4, 0.6, 0, 1.5, 0, K.pintado(0x374151)); for (let i = 0; i < 12; i++) Q.caixa(0.8, 0.8, 0.1, -2.4 + (i % 6) * 0.95, 0.5 + Math.floor(i / 6) * 1.9, 0.33, K.emissor(0xfffbeb, 2.2), { semArred: true }); });
    });
    /* placar eletrônico atrás de um gol */
    P.sub(-(L / 2 + recuo + nF * 0.8 + 1), 1.2 + nF * 0.4 + 2, 0, { ry: Math.PI / 2 }, (Q) => { Q.caixa(18, 8, 0.6, 0, 4, 0, K.pintado(0x111827)); [-6.5, 6.5].forEach((x) => Q.caixa(0.7, 3.2 + nF * 0.4 + 6, 0.7, x, 3 - (3.2 + nF * 0.4) / 2, -0.6, K.metal(0x64748b, 0.4))); /* [378ª] as duas colunas do placar */ Q.caixa(17, 7, 0.05, 0, 4, 0.31, K.textura('placar315', (g, w, h) => { g.fillStyle = '#020617'; g.fillRect(0, 0, w, h); g.fillStyle = '#facc15'; g.font = 'bold ' + Math.round(h * 0.3) + 'px monospace'; g.textAlign = 'center'; g.fillText('CASA 0 × 0 VISITANTE', w / 2, h * 0.45); g.fillStyle = '#e2e8f0'; g.font = Math.round(h * 0.2) + 'px monospace'; g.fillText("1º TEMPO  00:00", w / 2, h * 0.8); }, 512, 200, { emissive: 0xffffff, emissiveIntensity: 0.5 })); });
  }
  /* ═════════════════ [317ª] ESTÁDIOS ICÔNICOS (prompt "1 prompt-IA estádio de futebol e otimização") ═════════════════
     "Estádios de Futebol (Maracanã, Wembley, San Siro) ... fidelidade máxima para visualização em primeiríssimo plano (close-up), mas devem
     rodar de forma extremamente otimizada" — três modelos inspirados nas formas desses estádios (sem marcas, nomes de clubes ou logotipos):
     · oval com cobertura em membrana (como o Maracanã de 2013): bacia oval de anel único, fachada de pilares inclinados, cobertura tensionada
       de membrana branca entre o anel de compressão (fora) e o de tração (dentro), cabos radiais;
     · bacia de 3 anéis com o ARCO (como Wembley): arco treliçado de 315 m de vão e 133 m de altura, inclinado sobre a cobertura, com tirantes;
     · retangular de 3 anéis com 11 TORRES de rampas helicoidais e as vigas vermelhas da cobertura sobre as 4 torres dos cantos (como San Siro).
     Concreto e pedra com o material PBR do renderizador (cor + normal + ORM empacotado + POM perto + variação no mundo + sujeira na base);
     arquibancadas em anéis (poucas malhas), pisos andáveis (superficies-andaveis.js: ANEIS317). */
  const ANEIS317 = {};
  function dentroForma(f, x, z, k) {   /* k = 0 (contorno interno) | 1 (externo) */
    if (f.forma === 'elipse') { const a = k ? f.a1 : f.a0, b = k ? f.b1 : f.b0; return (x / a) ** 2 + (z / b) ** 2 <= 1; }
    if (f.forma === 'pista') { const r = k ? f.r1 : f.r0, ax = Math.abs(x), d = ax <= f.Lr / 2 ? Math.abs(z) : Math.hypot(ax - f.Lr / 2, z); return d <= r; }
    const hw = k ? f.w1 : f.w0, hd = k ? f.d1 : f.d0, r = Math.min(f.rc || 8, hw, hd), qx = Math.abs(x) - (hw - r), qz = Math.abs(z) - (hd - r); return qx <= 0 || qz <= 0 ? (Math.abs(x) <= hw && Math.abs(z) <= hd) : Math.hypot(qx, qz) <= r;
  }
  function formaRet(T, hw, hd, r) { const s = new T.Shape(); r = Math.min(r, hw, hd); s.moveTo(-hw + r, -hd); s.lineTo(hw - r, -hd); s.absarc(hw - r, -hd + r, r, -Math.PI / 2, 0, false); s.lineTo(hw, hd - r); s.absarc(hw - r, hd - r, r, 0, Math.PI / 2, false); s.lineTo(-hw + r, hd); s.absarc(-hw + r, hd - r, r, Math.PI / 2, Math.PI, false); s.lineTo(-hw, -hd + r); s.absarc(-hw + r, -hd + r, r, Math.PI, Math.PI * 1.5, false); return s; }
  function anelForma(T, f, alt) {
    let sh, h;
    if (f.forma === 'elipse') { sh = new T.Shape(); sh.absellipse(0, 0, f.a1, f.b1, 0, TAU, false); h = new T.Path(); h.absellipse(0, 0, f.a0, f.b0, 0, TAU, true); sh.holes.push(h); }
    else if (f.forma === 'pista') { sh = formaPista(T, f.Lr, f.r1); sh.holes.push(new T.Path(formaPista(T, f.Lr, f.r0).getPoints(40).reverse())); }
    else { sh = formaRet(T, f.w1, f.d1, f.rc || 8); sh.holes.push(new T.Path(formaRet(T, f.w0, f.d0, f.rc || 8).getPoints(12).reverse())); }
    const g = new T.ExtrudeGeometry(sh, { depth: alt, bevelEnabled: false, curveSegments: f.forma === 'ret' ? 8 : 64 }); g.rotateX(-Math.PI / 2); return g;
  }
  /** anel genérico interpolado: f(t) entre o contorno interno (t = 0) e o externo (t = 1) */
  function anelEm(base, t0, t1) {
    const L = (a, b, t) => a + (b - a) * t, o = { forma: base.forma, Lr: base.Lr, rc: base.rc };
    if (base.forma === 'elipse') Object.assign(o, { a0: L(base.a0, base.a1, t0), b0: L(base.b0, base.b1, t0), a1: L(base.a0, base.a1, t1), b1: L(base.b0, base.b1, t1) });
    else if (base.forma === 'pista') Object.assign(o, { r0: L(base.r0, base.r1, t0), r1: L(base.r0, base.r1, t1) });
    else Object.assign(o, { w0: L(base.w0, base.w1, t0), d0: L(base.d0, base.d1, t0), w1: L(base.w0, base.w1, t1), d1: L(base.d0, base.d1, t1) });
    return o;
  }
  /** um anel de arquibancada: n degraus (cada um de 2 fileiras: 0,8 m × 2 de piso e 0,45 × 2 de altura), do y0 para cima, com faixas de assentos */
  function arquibancada317(P, c, base, y0, n, aneis, cores) {
    const { T, K } = c, conc = c.stub ? null : window.Monumentos316 ? Monumentos316.matPedra(c, 'concreto', 0) : K.plastico(0xa8a29e, 0.95), passo = 0.9;
    for (let i = 0; i < n; i++) {
      const f = anelEm(base, i / n, (i + 1) / n), y = y0 + (i + 1) * passo; P.add(anelForma(T, f, y - (i ? y0 + i * passo - 0.6 : 0)), conc, 0, i ? y0 + i * passo - 0.6 : 0, 0);
      aneis.push(Object.assign({ y }, f));
      if (cores) { const fs = anelEm(base, (i + 0.15) / n, (i + 0.55) / n); P.add(anelForma(T, fs, 0.42), K.plastico(cores[i % cores.length], 0.5), 0, y, 0); }
    }
  }
  function anelInclinado(T, f0, y0, f1, y1, seg) {   /* superfície entre duas elipses em alturas diferentes (cobertura) */
    const pos = [], idx = [], uv = [], n = seg || 96;
    for (let i = 0; i <= n; i++) { const t = i / n * TAU; pos.push(f0.a * Math.cos(t), y0, f0.b * Math.sin(t), f1.a * Math.cos(t), y1, f1.b * Math.sin(t)); uv.push(i / n * 24, 0, i / n * 24, 1); }
    for (let i = 0; i < n; i++) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  function campoBase(P, c, L, W) {
    const { K } = c; P.caixa(L + 16, 0.05, W + 16, 0, 0.025, 0, K.plastico(0x2f7a35, 0.95), { semArred: true }); P.caixa(L, 0.02, W, 0, 0.055, 0, texCampo(K, L, W, false), { semArred: true });
    [-1, 1].forEach((k) => gol(P, K, k * (L / 2), k, 7.32, 2.44, c));
    [-1, 1].forEach((k) => [-1, 1].forEach((j) => P.cil(0.02, 0.02, 1.5, k * (L / 2 - 0.05), 0.75, j * (W / 2 - 0.05), K.pintado(0xfacc15), { seg: 6 })));
  }
  /** [317ª] os anéis (pisos) de um estádio icônico sem montar malhas — para andar sobre ele antes/fora da construção */
  function aneisDe(tipo) {
    if (ANEIS317[tipo]) return ANEIS317[tipo];
    const T = window.THREE || (window.View3D && View3D._engine && View3D._engine.THREE); if (!T) return null;
    const nada = () => null, P = new Proxy({}, { get: () => nada }), K = new Proxy({}, { get: () => () => ({}) });
    try { estadioIconico(P, { T, K, stub: true }, tipo); } catch (e) { return null; }
    return ANEIS317[tipo] || null;
  }
  /* [318ª] "os que tiverem cobertura recolhível, devem ter a animação da cobertura sendo arqueada ou recolhida, o controle disso deve ficar na
     sala de operações do estádio. O Estádio de Wembley, por exemplo, tem a cobertura parcialmente recolhível, isto deve poder ser controlado.
     Uma das opções é deixar no automático […] Quando começar a chover, por exemplo, a cobertura é estendida/arqueada para cobrir o estádio."
     Painéis móveis: cada um é um sub-grupo próprio (parte 'cobertura318' — fica fora da geometria virtual/Nanite, que é estática) com o
     deslocamento de "recolhida" em userData.cob318 = { d: [dx, dy, dz], arco (m que o painel sobe no meio do curso), ordem 0…1 (atraso) }.
     Pose 0 = estendida (cobrindo), 1 = recolhida. Quem anima: Cobertura318 (fim do arquivo). */
  function setor318(T, r0, r1, a0, a1, alt) {   /* setor de coroa circular no plano xz (ângulos de mundo: x = cos, z = sin), espessura alt para cima */
    const pts = [], n = Math.max(4, Math.ceil(Math.abs(a1 - a0) / 0.06));
    for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push(new T.Vector2(r1 * Math.cos(a), -r1 * Math.sin(a))); }
    for (let i = n; i >= 0; i--) { const a = a0 + (a1 - a0) * i / n; pts.push(new T.Vector2(r0 * Math.cos(a), -r0 * Math.sin(a))); }
    const g = new T.ExtrudeGeometry(new T.Shape(pts), { depth: alt, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return g;
  }
  function abobada318(T, comp, corda, flecha, n) {   /* casca em arco (abóbada de berço): eixo em x, arco no plano yz, bordas em y = 0; as duas faces */
    const R = (corda * corda / 4 + flecha * flecha) / (2 * flecha), f0 = Math.asin(corda / 2 / R), pos = [], idx = [], uv = []; n = n || 24;
    for (let j = 0; j <= n; j++) { const f = -f0 + 2 * f0 * j / n, z = R * Math.sin(f), y = R * Math.cos(f) - R * Math.cos(f0); pos.push(-comp / 2, y, z, comp / 2, y, z); uv.push(0, j / n * 6, comp / 6, j / n * 6); }
    for (let j = 0; j < n; j++) { const a = j * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2, a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return { geo: g, R, f0 };
  }
  function painel318(P, x, y, z, d, arco, ordem, fn) { const g = P.sub(x, y, z, { parte: 'cobertura318' }, fn); g.userData.cob318 = { d, arco, ordem, base: [x, y, z] }; return g; }
  /** Sala de operações: cabine envidraçada na beira do campo (mesa com consoles, telas, o painel da cobertura); E nela abre o controle. */
  function salaOperacoes318(P, c, x, z, ry) {
    const { K } = c;
    return P.sub(x, 0, z, { parte: 'operacoes318', ry }, (Q) => {
      const par = K.plastico(0x334155, 0.8), vid = K.vidro(0xbfdbfe, 0.3), mesa = K.plastico(0x1f2937, 0.6);
      Q.caixa(6.4, 0.2, 3.4, 0, 0.1, 0, K.plastico(0x475569, 0.9), { semArred: true });   /* piso elevado */
      Q.caixa(6.4, 3, 0.15, 0, 1.6, -1.62, par, { semArred: true });   /* fundo */
      [-1, 1].forEach((k) => Q.caixa(0.15, 3, 3.4, k * 3.12, 1.6, 0, par, { semArred: true }));   /* laterais */
      Q.caixa(6.6, 0.25, 3.7, 0, 3.2, 0, par, { semArred: true });   /* teto */
      Q.caixa(6.4, 1.0, 0.12, 0, 0.7, 1.64, par, { semArred: true }); Q.caixa(6.4, 1.8, 0.04, 0, 2.1, 1.66, vid, { semArred: true });   /* peitoril + vidro para o campo */
      Q.caixa(5.2, 0.08, 0.9, 0, 0.95, 0.9, mesa, { semArred: true }); Q.caixa(5.2, 0.85, 0.08, 0, 0.5, 1.3, mesa, { semArred: true });   /* bancada */
      for (let i = 0; i < 4; i++) { const xx = -1.95 + i * 1.3; Q.caixa(1.1, 0.65, 0.05, xx, 1.42, 0.62, mesa, { rx: -0.25, semArred: true }); Q.caixa(1.0, 0.56, 0.01, xx, 1.42, 0.65, K.emissor(i === 1 ? 0x38bdf8 : i === 2 ? 0x22c55e : 0x93c5fd, 1.2), { rx: -0.25, semArred: true }); }   /* telas */
      Q.caixa(1.0, 0.06, 0.5, 0, 1.02, 1.0, K.plastico(0x0f172a, 0.5), { rx: -0.2, semArred: true });   /* console da cobertura */
      [[-0.3, 0x22c55e], [0, 0xfacc15], [0.3, 0xef4444]].forEach(([dx, cor]) => Q.cil(0.05, 0.05, 0.04, dx, 1.07, 1.02, K.emissor(cor, 1.4), { seg: 10 }));   /* botões: abrir / auto / fechar */
      Q.caixa(1.6, 0.35, 0.03, 0, 2.75, -1.53, K.textura('salaOp318', (gx, w, h) => { gx.fillStyle = '#0f172a'; gx.fillRect(0, 0, w, h); gx.fillStyle = '#e2e8f0'; gx.font = 'bold ' + Math.round(h * 0.5) + 'px sans-serif'; gx.textAlign = 'center'; gx.fillText('SALA DE OPERAÇÕES', w / 2, h * 0.68); }, 512, 96), { semArred: true });
    });
  }
  function estadioIconico(P, c, tipo) {
    const { T, K } = c, L = 105, W = 68, aneis = [], M = window.Monumentos316, conc = c.stub ? null : M ? M.matPedra(c, 'concreto', 0) : K.plastico(0xa8a29e, 0.95), aco = K.metal(0xe5e7eb, 0.35);
    if (!c.stub) campoBase(P, c, L, W);
    if (tipo === 'maracana') {
      /* bacia oval de anel único (~78 mil lugares no projeto de 2013), fachada de pilares inclinados, cobertura de membrana */
      const base = { forma: 'elipse', a0: 62, b0: 45, a1: 94, b1: 77 };
      arquibancada317(P, c, base, 0.8, 22, aneis, [0x1d4ed8, 0xfacc15, 0xf8fafc, 0x16a34a]);
      const yTop = 0.8 + 22 * 0.9;
      P.add(anelForma(T, { forma: 'elipse', a0: 94, b0: 77, a1: 97, b1: 80 }, yTop + 1.2), conc, 0, 0, 0);   /* anel de circulação/fachada */
      aneis.push({ forma: 'elipse', a0: 94, b0: 77, a1: 97, b1: 80, y: yTop + 1.2 });
      for (let i = 0; i < 60; i++) { const t = i / 60 * TAU, x = 99 * Math.cos(t), z = 82 * Math.sin(t), ry = -Math.atan2(82 * Math.cos(t), -99 * Math.sin(t)); P.caixa(1.0, 32, 1.6, x, 16, z, conc, { ry, rz: 0, rx: 0, semArred: true }); P.caixa(1.0, 3.5, 4.5, x * 0.985, 30.5, z * 0.985, conc, { ry, semArred: true }); }   /* pilares externos */
      P.add(anelForma(T, { forma: 'elipse', a0: 96.5, b0: 79.5, a1: 100.5, b1: 83.5 }, 1.6), conc, 0, 31.5, 0);   /* anel de compressão */
      const memb = K.plastico(0xf8fafc, 0.55); memb.side = T.DoubleSide;
      P.add(anelInclinado(T, { a: 99, b: 82 }, 33, { a: 66, b: 49 }, 30), memb, 0, 0, 0);   /* membrana (fibra de vidro com PTFE) */
      P.add(anelInclinado(T, { a: 66, b: 49 }, 30, { a: 99, b: 82 }, 33), memb, 0, -0.05, 0);
      for (let i = 0; i < 60; i++) { const t = (i + 0.5) / 60 * TAU; P.tubo([[99 * Math.cos(t), 33.1, 82 * Math.sin(t)], [66 * Math.cos(t), 30.1, 49 * Math.sin(t)]], 0.06, aco, { seg: 5 }); }   /* cabos radiais */
      P.add(new T.TorusGeometry(1, 0.012, 6, 120).scale(66, 49, 1), aco, 0, 30, 0, { rx: Math.PI / 2 });   /* anel de tração */
      for (let i = 0; i < 24; i++) { const t = i / 24 * TAU; P.caixa(3, 1, 0.4, 67 * Math.cos(t), 29.6, 50 * Math.sin(t), K.emissor(0xfffbeb, 1.8), { ry: -t, semArred: true }); }   /* refletores na borda */
      ANEIS317.maracana = aneis; return;
    }
    if (tipo === 'wembley') {
      /* bacia de 3 anéis (90 mil lugares), cobertura de 52 m, ARCO de 315 m de vão e 133 m de altura */
      const Lr = 70, t1 = { forma: 'pista', Lr, r0: 46, r1: 66 }, t2 = { forma: 'pista', Lr, r0: 68, r1: 82 }, t3 = { forma: 'pista', Lr, r0: 84, r1: 104 };
      arquibancada317(P, c, t1, 0.8, 12, aneis, [0xb91c1c]);
      P.add(anelForma(T, { forma: 'pista', Lr, r0: 66, r1: 68 }, 13.0), conc, 0, 0, 0); aneis.push({ forma: 'pista', Lr, r0: 66, r1: 68, y: 13 });
      arquibancada317(P, c, t2, 14, 8, aneis, [0xb91c1c]);
      P.add(anelForma(T, { forma: 'pista', Lr, r0: 82, r1: 84 }, 22.4), conc, 0, 0, 0); aneis.push({ forma: 'pista', Lr, r0: 82, r1: 84, y: 22.4 });
      arquibancada317(P, c, t3, 23, 14, aneis, [0xb91c1c]);
      P.add(anelForma(T, { forma: 'pista', Lr, r0: 104, r1: 106 }, 46), K.vidro(0xcbd5e1, 0.55), 0, 0, 0);   /* fachada envidraçada */
      /* [378ª] "partes voando": a cobertura começava 6 m acima da fachada, sem nada entre as duas; agora 40 colunas a sustentam */
      { const cl = K.metal(0xcbd5e1, 0.4), pt = []; for (let i = 0; i <= 7; i++) [-1, 1].forEach((s) => pt.push([-Lr / 2 + i * Lr / 7, s * 105])); for (let i = 1; i <= 12; i++) { const a = -Math.PI / 2 + i * Math.PI / 13; [-1, 1].forEach((s) => pt.push([s * (Lr / 2 + Math.cos(a) * 105), Math.sin(a) * 105])); } pt.forEach(([x, z]) => P.cil(0.45, 0.45, 6.2, x, 49, z, cl, { seg: 6 })); }
      /* [318ª] cobertura PARCIALMENTE recolhível (como a de Wembley: painéis que correm sobre trilhos para os lados sul, leste e oeste, para o
         sol chegar ao gramado; o lado norte, sob o arco, é fixo). Fixo: o anel externo (r 84–107) + a faixa interna norte (reta e 45° de cada
         ponta). Móvel: a faixa interna r 62–84 do lado sul (5 painéis retos) e das pontas (5 setores em cada) — recolhidos, sobem e correm 22 m
         para fora, estacionando sobre o anel fixo. */
      const tel = K.metal(0xd1d5db, 0.4); P.add(anelForma(T, { forma: 'pista', Lr, r0: 84, r1: 107 }, 0.6), tel, 0, 52, 0);   /* anel fixo */
      if (!c.stub) {
        const telM = K.metal(0xe5e7eb, 0.32), Rm = 22, A45 = Math.PI / 4;
        P.caixa(Lr, 0.6, 22, 0, 52.3, 73, tel, { semArred: true });   /* faixa interna norte, fixa (sob o arco) */
        [1, -1].forEach((k) => P.add(setor318(T, 62, 84, k > 0 ? A45 : Math.PI / 2, k > 0 ? Math.PI / 2 : Math.PI - A45, 0.6), tel, k * Lr / 2, 52, 0));
        P.add(anelForma(T, { forma: 'pista', Lr, r0: 84, r1: 85.2 }, 0.35), K.metal(0x64748b, 0.4), 0, 52.6, 0);   /* trilho de estacionamento dos painéis */
        let ord = 0; const nTot = 15, prox = () => ord++ / (nTot - 1);
        for (let i = 0; i < 5; i++) { const x = -Lr / 2 + (i + 0.5) * Lr / 5; painel318(P, x, 52, -73, [0, 0.75, -Rm], 3, prox(), (Q) => { Q.caixa(Lr / 5 - 0.1, 0.6, 22, 0, 0.3, 0, telM, { semArred: true }); for (let j = -1; j <= 1; j++) Q.caixa(0.4, 0.9, 22, j * 4.5, 0.75, 0, K.metal(0x94a3b8, 0.4), { semArred: true }); }); }
        [1, -1].forEach((k) => { for (let i = 0; i < 5; i++) {   /* pontas: de −90° (sul) a +45° (k = 1); espelhado na ponta oeste */
          const a0 = -Math.PI / 2 + i * (3 * Math.PI / 4) / 5, a1 = a0 + (3 * Math.PI / 4) / 5, w0 = k > 0 ? a0 : Math.PI - a1, w1 = k > 0 ? a1 : Math.PI - a0, wm = (w0 + w1) / 2;
          painel318(P, k * Lr / 2, 52, 0, [Math.cos(wm) * Rm, 0.75, Math.sin(wm) * Rm], 3, prox(), (Q) => { Q.add(setor318(T, 62.05, 83.95, w0 + 0.002, w1 - 0.002, 0.6), telM, 0, 0, 0); Q.tubo([[Math.cos(wm) * 62.5, 0.8, Math.sin(wm) * 62.5], [Math.cos(wm) * 83.5, 0.8, Math.sin(wm) * 83.5]], 0.25, K.metal(0x94a3b8, 0.4), { seg: 6 }); });
        } });
        salaOperacoes318(P, c, 0, -41.5, 0);   /* sala de operações na beira do campo (lado sul), vidro voltado para o gramado */
      }
      /* o arco: 4 banzos tubulares e anéis a cada ~8 m (treliça), inclinado ~22° sobre a cobertura norte, 7 m de diâmetro */
      const N = 64, pts = [], inc = 22 * Math.PI / 180; for (let i = 0; i <= N; i++) { const tt = i / N * 2 - 1, h = 133 * (1 - tt * tt); pts.push(new T.Vector3(157.5 * tt, h * Math.cos(inc), h * Math.sin(inc) + 20)); }
      const cur = new T.CatmullRomCurve3(pts), branco = K.metal(0xf8fafc, 0.3);
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => { const pp = []; for (let i = 0; i <= 120; i++) { const u = i / 120, p = cur.getPointAt(u), tg = cur.getTangentAt(u), n1 = new T.Vector3(0, 0, 1).cross(tg).normalize(), n2 = tg.clone().cross(n1).normalize(); pp.push(p.clone().addScaledVector(n1, a * 2.4).addScaledVector(n2, b * 2.4)); } P.add(new T.TubeGeometry(new T.CatmullRomCurve3(pp), 160, 0.5, 6, false), branco, 0, 0, 0); });
      P.add(new T.TubeGeometry(cur, 160, 1.1, 10, false), branco, 0, 0, 0);   /* núcleo (de longe o arco é lido como um tubo branco de 7 m) */
      for (let i = 1; i < 40; i++) { const u = i / 40, p = cur.getPointAt(u), tg = cur.getTangentAt(u), q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), tg), e = new T.Euler().setFromQuaternion(q); P.add(new T.TorusGeometry(3.4, 0.2, 5, 16), branco, p.x, p.y, p.z, { rx: e.x, ry: e.y, rz: e.z }); }
      [-1, 1].forEach((k) => P.caixa(14, 6, 14, k * 157.5, 3, 20, conc, { semArred: true }));   /* bases do arco */
      /* [318ª] "está com os arames na parte de cima voando. Devem ficar fixos à estrutura": cada tirante vai do arco até a BORDA INTERNA da cobertura
         (contorno de raio 62 m da pista: antes o ponto caía no vão aberto do meio, no ar), com uma placa de ancoragem nas duas pontas */
      const bordaZ = (x, r) => { r = r || 62; const ax = Math.abs(x), dx = Math.max(0, ax - Lr / 2); return dx >= r - 0.5 ? null : Math.sqrt(r * r - dx * dx); };
      /* [318ª] onde a borda de 62 m é painel MÓVEL (sul e pontas), o tirante prende na borda do anel fixo (84 m) — não fica solto quando recolhe */
      const movel = (x, z) => { const ax = Math.abs(x); if (ax <= Lr / 2) return z < 0; return Math.atan2(z, ax - Lr / 2) < Math.PI / 4; };
      for (let i = 1; i < 14; i++) { const u = i / 14, p = cur.getPointAt(u); if (p.y < 60) continue; [1, -1].forEach((sz) => { const x = p.x * 0.75; let z = bordaZ(x); if (z != null && movel(x, sz * z)) z = bordaZ(x, 84); if (z == null) return; const q = [x, 52.3, sz * (z + 0.4)]; P.tubo([[p.x, p.y - 3.4, p.z], q], 0.08, aco, { seg: 4 }); P.caixa(1.2, 0.3, 1.2, q[0], 52.15, q[2], aco, { semArred: true }); }); }   /* tirantes que sustentam a cobertura */
      ANEIS317.wembley = aneis; return;
    }
    /* San Siro: 3 anéis retangulares, 11 torres cilíndricas com rampas helicoidais, vigas vermelhas da cobertura */
    const a1 = { forma: 'ret', w0: 60, d0: 42, w1: 80, d1: 62, rc: 10 }, a2 = { forma: 'ret', w0: 82, d0: 64, w1: 98, d1: 80, rc: 12 }, a3 = { forma: 'ret', w0: 100, d0: 82, w1: 114, d1: 96, rc: 14 };
    arquibancada317(P, c, a1, 0.8, 12, aneis, [0xdc2626, 0x1d4ed8]);
    P.add(anelForma(T, { forma: 'ret', w0: 80, d0: 62, w1: 82, d1: 64, rc: 10 }, 12.6), conc, 0, 0, 0); aneis.push({ forma: 'ret', w0: 80, d0: 62, w1: 82, d1: 64, rc: 10, y: 12.6 });
    arquibancada317(P, c, a2, 13.5, 10, aneis, [0xdc2626, 0x1d4ed8]);
    P.add(anelForma(T, { forma: 'ret', w0: 98, d0: 80, w1: 100, d1: 82, rc: 12 }, 23.2), conc, 0, 0, 0); aneis.push({ forma: 'ret', w0: 98, d0: 80, w1: 100, d1: 82, rc: 12, y: 23.2 });
    arquibancada317(P, c, a3, 24, 12, aneis, [0xdc2626, 0x1d4ed8]);
    const torres = []; [[-120, -102], [120, -102], [-120, 102], [120, 102]].forEach((p) => torres.push({ x: p[0], z: p[1], canto: true }));
    [[-60, -104], [0, -104], [60, -104], [-60, 104], [60, 104], [-124, 0], [124, 0]].forEach((p) => torres.push({ x: p[0], z: p[1] }));
    const vermelho = K.pintado(0xc81e1e);
    torres.forEach((tw) => {
      const H = tw.canto ? 62 : 46, r = 6.2; P.cil(r, r, H, tw.x, H / 2, tw.z, conc, { seg: 32 });
      /* rampa helicoidal em volta (faixa de 2,6 m, 5 voltas) e guarda-corpo */
      const pos = [], voltas = 5, nS = voltas * 40, hR = Math.min(H - 6, 40);
      for (let i = 0; i < nS; i++) { const a0 = i / 40 * TAU, a1b = (i + 1) / 40 * TAU, y0 = i / nS * hR + 0.4, y1 = (i + 1) / nS * hR + 0.4, p = (rr, a, y) => [tw.x + Math.cos(a) * rr, y, tw.z + Math.sin(a) * rr]; const A = p(r, a0, y0), B = p(r + 2.6, a0, y0), C = p(r + 2.6, a1b, y1), D = p(r, a1b, y1); pos.push(...A, ...C, ...B, ...A, ...D, ...C, ...A, ...B, ...C, ...A, ...C, ...D); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); g.computeVertexNormals(); P.add(g, conc, 0, 0, 0);
      const hp = []; for (let i = 0; i <= nS; i += 4) { const a = i / 40 * TAU, X = tw.x + Math.cos(a) * (r + 2.6), Z = tw.z + Math.sin(a) * (r + 2.6), Y = i / nS * hR; hp.push([X, Y + 1.4, Z]); if (i % 8 === 0) P.caixa(0.07, 1.5, 0.07, X, Y + 0.68, Z, aco, { semArred: true }); } P.tubo(hp, 0.05, aco, { seg: 4 });   /* [378ª] corrimão com montantes (pairava 1 m acima da rampa) e com 1/4 dos triângulos */
    });
    /* vigas vermelhas: 2 longitudinais (entre as torres dos cantos) e 2 transversais, treliças-caixão de 6 m; cobertura translúcida */
    const yV = 62, viga = (x0, z0, x1, z1) => { const Lv = Math.hypot(x1 - x0, z1 - z0), ry = -Math.atan2(z1 - z0, x1 - x0); P.caixa(Lv, 0.6, 6, (x0 + x1) / 2, yV + 2.7, (z0 + z1) / 2, vermelho, { ry, semArred: true }); P.caixa(Lv, 0.6, 6, (x0 + x1) / 2, yV - 2.7, (z0 + z1) / 2, vermelho, { ry, semArred: true }); for (let i = 0; i <= Math.round(Lv / 6); i++) { const t = i / Math.round(Lv / 6), x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; P.caixa(0.5, 5.4, 6, x, yV, z, vermelho, { ry, semArred: true }); } };
    viga(-120, -102, 120, -102); viga(-120, 102, 120, 102); viga(-120, -102, -120, 102); viga(120, -102, 120, 102);
    P.add(anelForma(T, { forma: 'ret', w0: 66, d0: 48, w1: 118, d1: 100, rc: 14 }, 0.3), K.vidro(0xe2e8f0, 0.35), 0, yV - 3.3, 0);   /* cobertura translúcida (policarbonato) */
    ANEIS317.san_siro = aneis;
  }
  CC.reg('estadio-futebol', { rotulo: 'Estádio / campo de futebol (estádio, olímpico, ferradura, arena, oval com membrana, com arco, com torres, campo oficial, society)', icone: '🏟️', cat: 'cidade', naoApoio: false,
    painelExtra: (o) => '<div class="map-panel-section"><div class="map-panel-section-title">🏟️ Estádio</div><button type="button" class="btn secondary sm" id="mon-voo">🎥 Voo: aérea → gramado</button>'
      + (window.Cobertura318 && Cobertura318.temCobertura(o) ? ' <button type="button" class="btn secondary sm" id="est-op318" title="Console da cobertura retrátil (no 3D: E na cabine envidraçada à beira do campo)">🎛️ Sala de operações</button>' : '') + '</div>',   /* [318ª] */
    wireExtra: (p, o) => { const b = p.querySelector('#mon-voo'); if (b) b.onclick = () => { if (window.Monumentos316) Monumentos316.vooObjeto(o, [-20, 1.7, 8], [10, 1.2, 0]); }; const s = p.querySelector('#est-op318'); if (s) s.onclick = () => Cobertura318.abrir(o); },
    modelos: {
    estadio: { rotulo: 'Estádio de futebol — campo 105 × 68 m, arquibancadas nos 4 lados com cobertura, refletores e placar', w: 105 + 2 * (8 + 22 * 0.8 + 6), d: 68 + 2 * (8 + 22 * 0.8 + 6), h: 50, build: (P, c) => estadio(P, c, { L: 105, W: 68, arquibancada: true, cobertura: true }) , depois: (g, c) => { if (window.Monumentos316 && Monumentos316.nanite318) Monumentos316.nanite318(g, c); } },   /* [318ª] níveis de detalhe (geometria virtual) */
    campo_oficial: { rotulo: 'Campo oficial 105 × 68 m (Regra 1 da IFAB) com gols e marcações', w: 113, d: 76, h: 2.6, build: (P, c) => estadio(P, c, { L: 105, W: 68 }) },
    society: { rotulo: 'Campo society 30 × 50 m (grama sintética, alambrado de 2 m e rede de proteção até 6 m)', w: 56, d: 36, h: 6, build: (P, c) => estadio(P, c, { L: 50, W: 30, society: true }) },
    olimpico: { rotulo: 'Estádio olímpico — campo 105 × 68 m dentro da pista de atletismo de 400 m (8 raias), arquibancada oval coberta', w: 84.39 + 2 * (36.5 + 9.76 + 5 + 16 + 4), d: 2 * (36.5 + 9.76 + 5 + 16 + 4), h: 18, build: (P, c) => estadio(P, c, { L: 105, W: 68, pista: true }) , depois: (g, c) => { if (window.Monumentos316 && Monumentos316.nanite318) Monumentos316.nanite318(g, c); } },   /* [318ª] níveis de detalhe (geometria virtual) */
    ferradura: { rotulo: 'Estádio em ferradura — arquibancadas em 3 lados (aberto atrás de um gol)', w: 105 + 2 * (8 + 22 * 0.8 + 6), d: 68 + 2 * (8 + 22 * 0.8 + 6), h: 50, build: (P, c) => estadio(P, c, { L: 105, W: 68, arquibancada: true, cobertura: true, ferradura: true }) , depois: (g, c) => { if (window.Monumentos316 && Monumentos316.nanite318) Monumentos316.nanite318(g, c); } },   /* [318ª] níveis de detalhe (geometria virtual) */
    arena: { rotulo: 'Arena multiuso — arquibancadas nos 4 lados e cobertura total com claraboia', w: 105 + 2 * (8 + 22 * 0.8 + 6), d: 68 + 2 * (8 + 22 * 0.8 + 6), h: 50, build: (P, c) => estadio(P, c, { L: 105, W: 68, arquibancada: true, cobertaTotal: true }) , depois: (g, c) => { if (window.Cobertura318) Cobertura318.inicial(g, c.obj); if (window.Monumentos316 && Monumentos316.nanite318) Monumentos316.nanite318(g, c); } },   /* [318ª] níveis de detalhe (geometria virtual) */
    /* [317ª] estádios icônicos (prompt de estádios) */
    maracana: { rotulo: 'Estádio oval com cobertura de membrana (inspirado no Maracanã, 2013) — anel único de 22 degraus, 60 pilares, membrana tensionada', w: 202, d: 168, h: 34, build: (P, c) => estadioIconico(P, c, 'maracana') , depois: (g, c) => { if (window.Monumentos316 && Monumentos316.nanite318) Monumentos316.nanite318(g, c); } },   /* [318ª] níveis de detalhe (geometria virtual) */
    wembley: { rotulo: 'Estádio de 3 anéis com arco de 315 m (inspirado em Wembley) — arco treliçado de 133 m inclinado sobre a cobertura', w: 330, d: 216, h: 134, build: (P, c) => estadioIconico(P, c, 'wembley') , depois: (g, c) => { if (window.Cobertura318) Cobertura318.inicial(g, c.obj); if (window.Monumentos316 && Monumentos316.nanite318) Monumentos316.nanite318(g, c); } },   /* [318ª] níveis de detalhe (geometria virtual) */
    san_siro: { rotulo: 'Estádio de 3 anéis com 11 torres de rampas helicoidais e vigas vermelhas (inspirado em San Siro)', w: 266, d: 230, h: 66, build: (P, c) => estadioIconico(P, c, 'san_siro') , depois: (g, c) => { if (window.Monumentos316 && Monumentos316.nanite318) Monumentos316.nanite318(g, c); } },   /* [318ª] níveis de detalhe (geometria virtual) */
  } });

  const DOCS = {
    palete: { r: 'Paletes: PBR (padrão brasileiro de 1,00 × 1,20 m), Europalete EPAL (0,80 × 1,20 m), de plástico, meio palete e com carga.', u: 'Coloque no chão do depósito; esbarrando, a física do cenário empurra.', m: 'PBR: 1 000 × 1 200 × ~140 mm, 9 blocos, 4 entradas, carga dinâmica ~1 200 kg (estática até ~4 t); Europalete EPAL/EUR: 800 × 1 200 × 144 mm, 5 tábuas em cima, carimbos EPAL e IPPC (tratamento fitossanitário ISPM 15 para exportação).', fontes: ['ABRAS — Palete Padrão Brasileiro (PBR)', 'EPAL — European Pallet Association: https://www.epal-pallets.org', 'ISO 6780 — Flat pallets for intercontinental materials handling', 'ISPM 15 (FAO/IPPC)'] },
    paleteira: { r: 'Paleteira (transpaleteira): manual com bomba hidráulica e elétrica com bateria.', u: 'E no timão: sobe/desce os garfos.', m: 'Manual: 2 500 kg, garfos de 1 150 mm, largura total 540 ou 685 mm, altura abaixada 85 mm e erguida ~200 mm, rodas de direção Ø 200 mm e roletes de carga Ø 80 mm. Elétrica: 1 500–2 000 kg, bateria de lítio 24 V.', fontes: ['NR-11 — Transporte, movimentação, armazenagem e manuseio de materiais'] },
    empilhadeira: { r: 'Empilhadeiras: contrabalançada a GLP 2,5 t, elétrica 1,8 t e retrátil.', u: 'Dirigível: E entra, W/A/S/D, R sobe e F desce os garfos, L faróis, B buzina. Painel: altura dos garfos. E no capô.', m: 'GLP 2,5 t: comprimento até a face dos garfos ~2,5 m (≈ 3,6 m com garfos de 1,07 m), largura ~1,15 m, teto de proteção a ~2,15 m, torre dupla de 3,0 m de elevação, cilindro de GLP de 20 kg atrás. Retrátil: patolas e torre que avança, para corredores de ~2,7 m. NR-11: operador treinado e habilitado; cinto e teto de proteção (FOPS).', fontes: ['NR-11', 'ISO 3691-1 — Industrial trucks: safety requirements'] },
    'bola-futebol': { r: 'Bolas de futebol: oficial nº 5, clássica de 32 gomos, de futsal nº 4.', u: 'E na bola: chuta na direção em que você olha (rola, quica nas paredes e para). Também vai para a mão.', m: 'Regra 2 da IFAB: esférica, circunferência de 68–70 cm, massa de 410–450 g no início da partida, pressão de 0,6–1,1 atm. Clássica (Telstar, 1970): icosaedro truncado — 12 pentágonos e 20 hexágonos. Futsal nº 4: 62–64 cm, 400–440 g, quique menor.', fontes: ['IFAB — Laws of the Game, Law 2 (The Ball): https://www.theifab.com/laws/latest/the-ball/', 'Truncated icosahedron (Wikipedia): https://en.wikipedia.org/wiki/Truncated_icosahedron'] },
    'estadio-futebol': { r: 'Estádio de futebol com campo oficial de 105 × 68 m, arquibancadas, cobertura, refletores e placar; também só o campo oficial e o campo society.', u: 'Os refletores ficam acesos; a bola pode ser chutada no campo. Com arco e arena: cobertura retrátil controlada da sala de operações (cabine envidraçada à beira do campo — E no console, ou o botão no painel): automático (estende quando chove), recolher ou estender.', m: 'Regra 1 da IFAB: campo de 90–120 × 45–90 m (jogos internacionais 100–110 × 64–75 m; FIFA recomenda 105 × 68 m), linhas de até 12 cm, círculo central de 9,15 m, área penal 16,5 m (40,32 m de largura), área de meta 5,5 m (18,32 m), marca do pênalti a 11 m, gol 7,32 × 2,44 m, quarto de círculo de escanteio de 1 m. Arquibancadas: fileiras de ~0,8 m de piso por ~0,4 m de altura; iluminação de transmissão ≥ 2 000 lux vertical (FIFA).', fontes: ['IFAB — Laws of the Game, Law 1 (The Field of Play): https://www.theifab.com/laws/latest/the-field-of-play/', 'FIFA Stadium Guidelines', 'ABNT NBR 9050 (acessibilidade em arquibancadas)'] },
  };
  (function docs() { const D = window.ObjDocsDados && ObjDocsDados.D; if (!D) { setTimeout(docs, 600); return; } Object.keys(DOCS).forEach((k) => { if (!D[k]) D[k] = DOCS[k]; }); })();
  /* ───── [318ª] Cobertura retrátil: animação + sala de operações ─────
     Modos (obj.cobertura318): 'auto' (padrão — recolhida com tempo seco, estendida quando chove ou há tempestade), 'aberta' (recolhida) e
     'fechada' (estendida). obj.coberturaDur318 = duração do curso inteiro (s). A fração viva de cada estádio fica em KC (id → 0…1), para a
     animação continuar de onde estava se o 3D reconstruir o objeto. */
  const Cobertura318 = (function () {
    const KC = new Map(), MODELOS = { wembley: 'parcialmente recolhível (lados sul, leste e oeste)', arena: 'teto retrátil (duas metades em abóbada)' };
    const chovendo = () => { const W = window.WeatherEnvironmentSystem; return !!W && (W.estado === 'RAIN' || W.estado === 'STORM'); };
    const modo = (o) => (o && /^(auto|aberta|fechada)$/.test(o.cobertura318) ? o.cobertura318 : 'auto');
    const alvoDe = (o) => { const m = modo(o); return m === 'aberta' ? 1 : m === 'fechada' ? 0 : (chovendo() ? 0 : 1); };   /* 1 = recolhida */
    const temCobertura = (o) => { const m = OD && OD.modeloDe ? OD.modeloDe(o) : o.modelo; return o && o.tipo === 'estadio-futebol' && !!MODELOS[m]; };
    const objDe = (id) => { const V = window.View3D, mp = V && V._map; return mp && (mp.objects || []).find((x) => x && x.id === id) || null; };
    function pose(g, s) {
      const u = g.userData.cob318, e0 = Math.max(0, Math.min(1, (s - u.ordem * 0.35) / 0.65)), e = e0 * e0 * (3 - 2 * e0);
      g.position.set(u.base[0] + u.d[0] * e, u.base[1] + u.d[1] * e + u.arco * Math.sin(Math.PI * e), u.base[2] + u.d[2] * e);   /* sobe em arco no meio do curso */
    }
    let _t = 0; const vistos = new Map();   /* id → { g, paineis } */
    function quadro(dt, view) {
      const eng = view && view._engine; if (!eng || !eng._group || (window.Desempenho && Desempenho.semTipo && Desempenho.semTipo(view._map, 'estadio-futebol'))) return;
      _t -= dt; if (_t <= 0) {   /* a cada 1 s: estádios com cobertura móvel na cena */
        _t = 1; vistos.clear();
        eng._group.children.forEach((g) => { if (!g.userData || g.userData.odTipo !== 'estadio-futebol') return; if (!g.userData._cob318) { const ps = []; g.traverse((x) => { if (x.userData && x.userData.cob318) ps.push(x); }); g.userData._cob318 = ps; } if (g.userData._cob318.length) vistos.set(g.userData.odObjId, { g, ps: g.userData._cob318 }); });
      }
      vistos.forEach(({ ps }, id) => {
        const o = objDe(id), alvo = alvoDe(o); let k = KC.get(id); const novo = k == null; if (novo) k = alvo;
        if (k !== alvo || novo || ps._k !== k) {
          const dur = Math.max(3, +(o && o.coberturaDur318) || 30), k1 = alvo > k ? Math.min(alvo, k + dt / dur) : Math.max(alvo, k - dt / dur);
          KC.set(id, k1); ps._k = k1; ps.forEach((g) => pose(g, k1));
        }
      });
    }
    function ligar() { const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { setTimeout(ligar, 500); return; } if (E._cob318) return; E._cob318 = true; E.porQuadro.push((dt, view) => { try { quadro(dt, view); } catch (e) { /* nunca derruba o laço */ } }); }
    ligar();
    /* janela da sala de operações (console da cobertura) */
    let JAN = null;
    function abrir(o) {
      if (!o) return; if (JAN) JAN._fechar();
      try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ }
      const mdl = OD && OD.modeloDe ? OD.modeloDe(o) : o.modelo, el = document.createElement('div');
      el.style.cssText = 'position:fixed;right:16px;top:72px;z-index:9000;width:min(360px,calc(100vw - 32px));background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.45);font:13px system-ui,sans-serif';
      const bt = (m, t) => '<button type="button" data-m="' + m + '" style="flex:1;padding:8px 4px;border-radius:6px;border:1px solid #475569;background:#1e293b;color:#e2e8f0;cursor:pointer">' + t + '</button>';
      el.innerHTML = '<div data-cab style="display:flex;justify-content:space-between;align-items:center;padding:8px 10px;border-bottom:1px solid #334155;cursor:move"><b>🎛️ Sala de operações — cobertura</b><button type="button" data-x style="background:none;border:0;color:#e2e8f0;font-size:16px;cursor:pointer">✕</button></div>'
        + '<div style="padding:10px;display:flex;flex-direction:column;gap:8px"><div style="opacity:.8">' + (MODELOS[mdl] ? 'Cobertura ' + MODELOS[mdl] + '.' : 'Este estádio não tem cobertura móvel.') + '</div>'
        + '<div style="display:flex;gap:6px">' + bt('auto', '🌦️ Automático') + bt('aberta', '☀️ Recolher') + bt('fechada', '☔ Estender') + '</div>'
        + '<div style="height:10px;background:#1e293b;border-radius:5px;overflow:hidden"><div data-barra style="height:100%;width:0;background:linear-gradient(90deg,#38bdf8,#22c55e)"></div></div>'
        + '<div data-est style="font-size:12px"></div>'
        + '<label style="display:flex;gap:6px;align-items:center;font-size:12px">Duração do curso <select data-dur style="background:#1e293b;color:#e2e8f0;border:1px solid #475569;border-radius:4px"><option value="10">10 s</option><option value="30">30 s</option><option value="120">2 min</option><option value="600">10 min</option></select></label>'
        + '<div style="font-size:11px;opacity:.7">Automático: estende (cobre o estádio) quando começa a chover ou há tempestade e recolhe com tempo seco, para o sol chegar ao gramado.</div></div>';
      document.body.appendChild(el); JAN = el;
      try { if (window.JanelaArrastavel) JanelaArrastavel.ligar(el, el.querySelector('[data-cab]')); } catch (e) { /* ignora */ }
      const sel = el.querySelector('[data-dur]'); sel.value = String(+o.coberturaDur318 || 30); if (!sel.value) sel.value = '30';
      const gravar = (patch) => { Object.assign(o, patch); const ob = objDe(o.id); if (ob && ob !== o) Object.assign(ob, patch); try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, patch); else if (window.DB && View3D._map) DB.saveMap(View3D._map); } catch (e) { /* ignora */ } };
      el.querySelectorAll('[data-m]').forEach((b) => { b.onclick = () => { gravar({ cobertura318: b.dataset.m }); atualizar(); }; });
      sel.onchange = () => gravar({ coberturaDur318: +sel.value });
      const atualizar = () => {
        const ob = objDe(o.id) || o, m = modo(ob), k = KC.has(o.id) ? KC.get(o.id) : alvoDe(ob), alvo = alvoDe(ob), W = window.WeatherEnvironmentSystem;
        el.querySelectorAll('[data-m]').forEach((b) => { const on = b.dataset.m === m; b.style.background = on ? '#0369a1' : '#1e293b'; b.style.borderColor = on ? '#38bdf8' : '#475569'; });
        el.querySelector('[data-barra]').style.width = Math.round((1 - k) * 100) + '%';
        const est = k === alvo ? (k >= 1 ? 'recolhida' : 'estendida (cobrindo)') : (alvo > k ? 'recolhendo…' : 'estendendo…');
        el.querySelector('[data-est]').textContent = 'Cobertura ' + est + ' — ' + Math.round((1 - k) * 100) + '% fechada · tempo: ' + ({ CLEAN: 'limpo', CLOUDY: 'nublado', RAIN: 'chuva', STORM: 'tempestade' }[W && W.estado] || '—') + (m === 'auto' ? (chovendo() ? ' → estender' : ' → recolher') : '');
      };
      atualizar(); const iv = setInterval(atualizar, 250);
      const tecla = (e) => { if (e.key === 'Escape') { e.stopPropagation(); fechar(); } };
      const fechar = () => { clearInterval(iv); document.removeEventListener('keydown', tecla, true); el.remove(); if (JAN === el) JAN = null; };
      document.addEventListener('keydown', tecla, true); el.querySelector('[data-x]').onclick = fechar; el._fechar = fechar;
      return el;
    }
    function ligarInteracao() {
      const I = window.Interacao; if (!I || !I.registrar) { setTimeout(ligarInteracao, 500); return; } if (I._op318) return; I._op318 = true;
      I.registrar({ id: 'sala-operacoes318', prioridade: 26, alvo(m) {
        if (m.parte !== 'operacoes318' || m.dist > 5) return null;
        const o = m.obj || (m.raiz && objDe(m.raiz.userData.odObjId)); if (!o) return null;
        return { rotulo: 'usar o console da cobertura (sala de operações)', executar: () => abrir(o) };
      } });
    }
    ligarInteracao();
    /** pose inicial ao (re)construir: a fração viva (se estava animando) ou a do modo atual — sem "pulo" no primeiro quadro */
    function inicial(g, o) { if (!o) return; const ps = []; g.traverse((x) => { if (x.userData && x.userData.cob318) ps.push(x); }); if (!ps.length) return; const k = KC.has(o.id) ? KC.get(o.id) : alvoDe(o); ps._k = k; ps.forEach((p) => pose(p, k)); g.userData._cob318 = ps; }
    return { KC, MODELOS, abrir, quadro, temCobertura, alvoDe, modo, chovendo, inicial };
  })();
  window.Cobertura318 = Cobertura318;
  window.LogisticaFutebol = { chutar, ROLANDO, GARFOS, EMP, LIGADOS, garfosNoMundo, paleteNosGarfos, ANEIS317, dentroForma, estadioIconico, aneisDe };
})();
