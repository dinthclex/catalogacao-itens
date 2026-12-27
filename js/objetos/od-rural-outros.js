/* =====================================================================================================================
 * js/objetos/od-rural-outros.js — [280ª rodada, 23/10/2026] OUTROS OBJETOS: óculos, fones, VIDRO (cor, envelhecimento, quebra com semente),
 * madeira (parede, porta e chão de folhas + sarrafos), porteira, cercados, fósforos, latas (querosene, tinta), alarme, cerca elétrica,
 * portão automático.
 *
 *   • ÓCULOS (as hastes dobram — E): de grau (acetato), de sol aviador (metal, lente G-15), wayfarer, de proteção (EPI, ampla visão) e de
 *     leitura meia-lua;
 *   • FONES: intra-auricular com fio (P2) e TWS no estojo, headphone sobre a orelha (arco ajustável, conchas giratórias) e headset com microfone;
 *   • VIDRO (objeto à parte — pode ficar de pé sobre paredes/peitoris ou deitado sobre mesas e objetos): cor (incolor, verde, fumê, bronze,
 *     azul, âmbar), espessura, ENVELHECIMENTO de 0 a 80 anos (sujeira escorrida, manchas de água dura, névoa/irisação, riscos, líquen nas
 *     bordas, amarelamento — até "décadas, severo") e QUEBRA independente por objeto com a SEMENTE guardada (obj.vidroSemente):
 *     inteiro, trincado (linhas a partir das bordas), teia (impacto: raios + anéis), estilhaçado (cacos que faltam, bordas em lasca) e furo
 *     (bala/pedra: cone de lascas). A mesma semente sempre gera o mesmo padrão; "🎲 Nova semente" sorteia outro;
 *   • MADEIRA: parede de tábuas (folhas verticais + sarrafos mata-junta), porta de fazenda (folhas + sarrafos em "Z", abre com E) e assoalho
 *     (tábuas sobre barrotes/sarrafos grossos aparentes) — redimensionáveis;
 *   • PORTEIRA de fazenda (madeira com travessas e diagonal; tubular galvanizada) presa no mourão — abre (E);
 *   • CERCADOS (o comprimento acompanha a largura): arame farpado 4 fios, arame liso 5 fios, tela alambrado, cerca de ripas, PVC, cerca viva;
 *   • FÓSFOROS (a gaveta da caixinha desliza — E), LATA DE QUEROSENE 5 L (bico; recipiente), LATA DE TINTA 18 L e galão 3,6 L (recipiente);
 *   • ALARME residencial (central + teclado + sensor IVP + sirene: E arma/desarma; armado, chegar a menos de 3 m de um sensor dispara a sirene),
 *     CERCA ELÉTRICA (hastes, isoladores, 6 fios, eletrificador com LED, placa de advertência; ligada, encostar nos fios dá "choque") e
 *     PORTÃO AUTOMÁTICO (deslizante com motor e cremalheira, basculante e pivotante — E ou o controle abrem/fecham).
 *   JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const OD = window.ObjDet, CC = window.CatalogoCasa, TAU = Math.PI * 2;
  const toast = (t) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: 2200 }); } catch (e) { /* ignora */ } };
  /** gerador pseudoaleatório com semente (mulberry32) — o padrão de quebra/envelhecimento é sempre o mesmo para a mesma semente */
  function rng(seed) { let a = (seed >>> 0) || 1; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  // ═════════════════════════════════════ ÓCULOS ═════════════════════════════════════
  function oculos(P, c, s) {
    const { K } = c, arm = s.metal ? K.metal(s.corArm || 0xc8a24a, 0.25) : K.plastico(c.cor || s.corArm || 0x1b1b1b, 0.25), lente = K.vidro(s.lente || 0xe8f0f4, s.op || 0.25), R = s.R || 0.025, dx = R + 0.009;
    const aro = (x) => { if (s.protecao) return; P.toro(R, s.metal ? 0.0012 : 0.0028, x, 0.025, 0, arm, { sx: s.sx || 1.15, sy: s.meia ? 0.6 : 1, seg: 28, segT: 6, tinta: !s.metal }); P.cil(R * (s.sx || 1.15), R * (s.sx || 1.15), 0.002, x, 0.025 - (s.meia ? R * 0.2 : 0), 0, lente, { rx: Math.PI / 2, seg: 28, sz: s.meia ? 0.6 : 1 }); };
    if (s.protecao) { P.caixa(0.15, 0.05, 0.004, 0, 0.025, 0, lente, { r: 0.012 }); P.caixa(0.15, 0.008, 0.012, 0, 0.051, -0.004, K.plastico(0x111111, 0.4), { r: 0.003 }); [-1, 1].forEach((k) => P.caixa(0.006, 0.045, 0.03, k * 0.074, 0.025, -0.014, lente)); }
    aro(-dx); aro(dx);
    if (!s.protecao) { P.tubo([[-0.008, 0.03, 0], [0, 0.034, 0.002], [0.008, 0.03, 0]], s.metal ? 0.0012 : 0.0025, arm, { curvo: true, seg: 6 }); if (s.metal) P.tubo([[-dx * 0.8, 0.048, 0], [0, 0.05, 0.002], [dx * 0.8, 0.048, 0]], 0.0011, arm, { curvo: true, seg: 6 }); [-1, 1].forEach((k) => { P.caixa(0.008, 0.006, 0.002, k * 0.008, 0.016, -0.006, K.plastico(0xf2f2f2, 0.3), { ry: k * 0.5 }); P.tubo([[k * (dx - R * (s.sx || 1.15) * 0.93), 0.017, 0], [k * 0.008, 0.016, -0.0055]], 0.0006, s.metal ? arm : K.metal(0xc8c8c8, 0.3), { seg: 4 }); }); }   /* ponte, duplo-ponte e plaquetas */
    const xl = s.protecao ? 0.075 : dx + R * (s.sx || 1.15); if (!s.protecao) [-1, 1].forEach((k) => P.caixa(0.005, 0.0045, 0.0045, k * (xl - 0.0014), 0.03, -0.0008, arm, { semArred: true }));   /* [378ª] charneira: a haste flutuava ao lado do aro */
    [-1, 1].forEach((k) => P.sub(k * xl, 0.03, -0.002, { movel: { chave: 'haste' + (k < 0 ? 'E' : 'D'), tipo: 'porta', eixo: 'y', angulo: k * 1.5, legado: false, rotulos: ['dobrar a haste', 'abrir a haste'] } }, (Q) => {
      Q.tubo([[0, 0, 0], [0, 0, -0.1], [0, -0.015, -0.135], [0, -0.03, -0.14]], s.metal ? 0.0013 : 0.0025, arm, { curvo: true, seg: 6 }); if (s.metal) Q.tubo([[0, -0.003, -0.11], [0, -0.016, -0.135], [0, -0.03, -0.14]], 0.002, K.plastico(0x2a2a2a, 0.4), { curvo: true, seg: 6 }); }));
  }
  CC.reg('oculos', { rotulo: 'Óculos (grau, sol, proteção, leitura)', icone: '👓', cat: 'casa', mao: true, nomeMao: 'os óculos', modelos: {
    grau: { rotulo: 'Óculos de grau (armação de acetato)', info: 'E dobra/abre as hastes', w: 0.14, d: 0.15, h: 0.05, build: (P, c) => oculos(P, c, { R: 0.022 }) },
    aviador: { rotulo: 'Óculos de sol aviador (metal dourado, lente G-15)', w: 0.145, d: 0.15, h: 0.06, build: (P, c) => oculos(P, c, { metal: true, R: 0.026, sx: 1.05, lente: 0x2f3a2a, op: 0.75 }) },
    wayfarer: { rotulo: 'Óculos de sol wayfarer (acetato preto)', w: 0.145, d: 0.15, h: 0.05, build: (P, c) => oculos(P, c, { R: 0.023, sx: 1.25, lente: 0x1b1b1b, op: 0.78 }) },
    protecao: { rotulo: 'Óculos de proteção (EPI, policarbonato incolor)', w: 0.16, d: 0.16, h: 0.055, build: (P, c) => oculos(P, c, { protecao: true, lente: 0xe8f4f8, op: 0.3 }) },
    leitura: { rotulo: 'Óculos de leitura meia-lua', w: 0.13, d: 0.15, h: 0.04, build: (P, c) => oculos(P, c, { metal: true, meia: true, R: 0.021, corArm: 0x9aa0a6 }) },
  } });

  // ═════════════════════════════════════ FONES ═════════════════════════════════════
  function fone(P, c, s) {
    const { K } = c, cor = K.plastico(c.cor || s.cor || 0x1b1b1b, 0.35), alm = K.tecido(0x2a2a2a);
    if (s.tipo === 'intra') {
      [-1, 1].forEach((k) => { P.esfera(0.009, k * 0.03, 0.009, -0.05, cor, { seg: 14, tinta: true }); P.esfera(0.0065, k * 0.03 + k * 0.006, 0.012, -0.052, K.borracha(0x333333), { seg: 10 }); P.cil(0.003, 0.0025, 0.02, k * 0.03, 0.006, -0.035, cor, { rx: Math.PI / 2, seg: 8 }); });
      P.tubo([[-0.03, 0.003, -0.025], [-0.02, 0.002, 0.02], [0, 0.002, 0.05], [0.02, 0.002, 0.02], [0.03, 0.003, -0.025]], 0.0012, cor, { cabo: 1, curvo: true, seg: 4 }); P.tubo([[0, 0.002, 0.05], [0.01, 0.002, 0.12], [-0.02, 0.002, 0.18]], 0.0015, cor, { cabo: 1, curvo: true, seg: 4 });
      P.cil(0.0035, 0.0035, 0.025, -0.02, 0.004, 0.195, K.metal(0xc8ccd0, 0.2), { rx: Math.PI / 2, seg: 10 }); P.cil(0.0018, 0.0018, 0.014, -0.02, 0.004, 0.214, K.metal(0xc8a24a, 0.2), { rx: Math.PI / 2, seg: 8 });   /* plugue P2 3,5 mm */
      return;
    }
    if (s.tipo === 'tws') { P.caixa(0.06, 0.028, 0.045, 0, 0.014, 0, K.plastico(0xf4f4f2, 0.2), { r: 0.014 }); P.caixa(0.006, 0.003, 0.002, 0, 0.012, 0.023, K.led(0x22c55e)); [-1, 1].forEach((k) => P.esfera(0.008, k * 0.014, 0.03, 0, K.plastico(0xf4f4f2, 0.2), { seg: 12 })); return; }
    /* headphone / headset (deitado sobre a mesa, arco para cima) */
    const R = 0.085;
    P.tubo(Array.from({ length: 13 }, (_, i) => { const a = Math.PI * i / 12; return [Math.cos(a) * R, 0.045 + Math.sin(a) * R * 1.05, 0]; }), 0.008, cor, { curvo: true, seg: 8, tinta: true });
    P.tubo(Array.from({ length: 9 }, (_, i) => { const a = Math.PI * (0.15 + 0.7 * i / 8); return [Math.cos(a) * R * 0.95, 0.045 + Math.sin(a) * R * 0.98, 0]; }), 0.011, alm, { curvo: true, seg: 8 });   /* almofada do arco */
    [-1, 1].forEach((k) => { P.caixa(0.008, 0.035, 0.012, k * R, 0.05, 0, K.metal(0x9aa0a6, 0.25)); P.sub(k * (R + 0.004), 0.045, 0, { rz: k * Math.PI / 2 }, (Q) => { Q.cil(0.042, 0.04, 0.025, 0, 0, 0, cor, { seg: 24, tinta: true }); Q.toro(0.032, 0.012, 0, -0.016, 0, K.plastico(0x2a2a2a, 0.7), { rx: Math.PI / 2, seg: 22 }); }); });   /* conchas giratórias + espuma */
    if (s.tipo === 'headset') { P.tubo([[-(R + 0.02), 0.03, 0.01], [-(R + 0.03), 0.02, 0.07], [-(R + 0.0), 0.02, 0.11]], 0.003, cor, { curvo: true, seg: 6 }); P.esfera(0.007, -R, 0.02, 0.115, K.tecido(0x111111), { seg: 10 }); P.caixa(0.002, 0.004, 0.012, -(R + 0.026), 0.06, 0.012, K.led(0xef4444)); }
  }
  CC.reg('fone', { rotulo: 'Fone de ouvido (intra-auricular, TWS, headphone, headset)', icone: '🎧', cat: 'eletronica', mao: true, nomeMao: 'o fone', modelos: {
    intra: { rotulo: 'Fone intra-auricular com fio (P2 3,5 mm)', w: 0.08, d: 0.27, h: 0.02, build: (P, c) => fone(P, c, { tipo: 'intra' }) },
    tws: { rotulo: 'Fone sem fio TWS no estojo de carga', w: 0.06, d: 0.045, h: 0.04, build: (P, c) => fone(P, c, { tipo: 'tws' }) },
    headphone: { rotulo: 'Headphone sobre a orelha (arco ajustável)', w: 0.22, d: 0.09, h: 0.15, build: (P, c) => fone(P, c, { tipo: 'headphone' }) },
    headset: { rotulo: 'Headset com microfone (LED)', w: 0.24, d: 0.14, h: 0.15, build: (P, c) => fone(P, c, { tipo: 'headset', cor: 0x111827 }) },
  } });

  // ═════════════════════════════════════ VIDRO (cor, envelhecimento, quebra com semente) ═════════════════════════════════════
  /* [281ª] "deve ser possível desligar a 'ação do tempo' e poder definir outras cores ao vidro. A cor de preenchimento pode ser a opção
   *  'Personalizado'" → cores novas (rosa, vermelho, roxo, espelhado, leitoso) + 'Personalizado' (seletor de cor e opacidade) e a caixa
   *  "Ação do tempo" (desligada = vidro limpo, sem névoa/sujeira/limo, mesmo com anos > 0; os anos ficam guardados). */
  const CORES_V = { incolor: [0xe2f0f4, 'Incolor'], verde: [0x9fd8b8, 'Verde'], fume: [0x5a6068, 'Fumê'], bronze: [0xa07a50, 'Bronze'], azul: [0x8ab8e0, 'Azul'], ambar: [0xd8a040, 'Âmbar'], rosa: [0xf0a8c0, 'Rosa'], vermelho: [0xd04848, 'Vermelho'], roxo: [0x8a6ac8, 'Roxo'], espelhado: [0x9aa4ac, 'Espelhado (refletivo)'], leitoso: [0xf4f4f0, 'Leitoso (jateado)'], personalizado: [0x66ccff, 'Personalizado…'] };
  const QUEBRAS = { inteiro: 'Inteiro', trincado: 'Trincado (rachaduras)', teia: 'Teia de impacto', estilhacado: 'Estilhaçado (faltam cacos)', furo: 'Furo (pedra/bala)' };
  const estV = (o) => ({ cor: (o && o.vidroCor) || 'incolor', corPers: (o && o.vidroCorPers) || '#66ccff', opPers: o && o.vidroOpPers != null ? Math.max(0.05, Math.min(0.95, +o.vidroOpPers)) : 0.4, tempo: !(o && o.vidroTempo === false), anos: (o && o.vidroTempo === false) ? 0 : Math.max(0, Math.min(80, +((o && o.vidroAnos) || 0))), anosGuard: Math.max(0, Math.min(80, +((o && o.vidroAnos) || 0))), quebra: (o && o.vidroQuebra) || 'inteiro', seed: ((o && o.vidroSemente) >>> 0) || 1, esp: +((o && o.vidroEsp) || 0.006), deitado: !!(o && o.vidroDeitado) });
  /** textura do envelhecimento e das trincas (canvas com alfa, por semente) */
  function texVidro(K, st, W, H) {
    const chave = 'vid280_' + st.anos + '_' + st.quebra + '_' + st.seed + '_' + Math.round(W * 100) + 'x' + Math.round(H * 100);
    return K.textura(chave, (g, w, h) => {
      const r = rng(st.seed * 7919 + 13), a = st.anos / 80; g.clearRect(0, 0, w, h);
      if (a > 0) {
        /* névoa geral + amarelamento */ g.fillStyle = 'rgba(' + Math.round(190 + 40 * a) + ',' + Math.round(190 + 20 * a) + ',' + Math.round(170 - 40 * a) + ',' + (0.05 + a * 0.35) + ')'; g.fillRect(0, 0, w, h);
        /* sujeira escorrida (de cima para baixo) */ for (let i = 0; i < 40 + a * 220; i++) { const x = r() * w, y0 = r() * h * 0.6, L = (0.1 + r() * 0.5) * h * (0.4 + a); const gr = g.createLinearGradient(x, y0, x, y0 + L); gr.addColorStop(0, 'rgba(90,75,50,0)'); gr.addColorStop(1, 'rgba(90,75,50,' + (0.05 + a * 0.25) + ')'); g.fillStyle = gr; g.fillRect(x, y0, 1 + r() * 3, L); }
        /* acúmulo embaixo */ const gb = g.createLinearGradient(0, h * (0.75 - a * 0.25), 0, h); gb.addColorStop(0, 'rgba(80,70,50,0)'); gb.addColorStop(1, 'rgba(70,60,40,' + (0.15 + a * 0.6) + ')'); g.fillStyle = gb; g.fillRect(0, 0, w, h);
        /* manchas de água dura */ for (let i = 0; i < a * 180; i++) { g.strokeStyle = 'rgba(240,240,230,' + (0.08 + r() * 0.2) + ')'; g.lineWidth = 1; g.beginPath(); g.arc(r() * w, r() * h, 2 + r() * 10, 0, TAU); g.stroke(); }
        /* riscos */ for (let i = 0; i < a * 60; i++) { g.strokeStyle = 'rgba(255,255,255,' + (0.1 + r() * 0.25) + ')'; g.beginPath(); const x = r() * w, y = r() * h, an = r() * TAU, L = 10 + r() * 80; g.moveTo(x, y); g.lineTo(x + Math.cos(an) * L, y + Math.sin(an) * L); g.stroke(); }
        /* irisação (vidro velho) */ if (a > 0.4) for (let i = 0; i < 12; i++) { const x = r() * w, y = r() * h, rr = 20 + r() * 60, gi = g.createRadialGradient(x, y, 0, x, y, rr); gi.addColorStop(0, 'rgba(180,120,220,' + 0.12 * a + ')'); gi.addColorStop(0.5, 'rgba(120,200,180,' + 0.08 * a + ')'); gi.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gi; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
        /* líquen/limo nas bordas (décadas) */ if (a > 0.55) for (let i = 0; i < (a - 0.55) * 900; i++) { const lado = (r() * 4) | 0, d = Math.pow(r(), 2.5) * w * 0.12 * a; const x = lado === 0 ? d : lado === 1 ? w - d : r() * w, y = lado === 2 ? d : lado === 3 ? h - d : r() * h; g.fillStyle = r() < 0.5 ? 'rgba(80,110,50,0.45)' : 'rgba(150,140,90,0.4)'; g.beginPath(); g.arc(x, y, 1 + r() * 4, 0, TAU); g.fill(); }
      }
      /* trincas (desenhadas; a geometria dos cacos é feita à parte) */
      if (st.quebra !== 'inteiro') {
        const [fx, fy] = impacto(st), ix = fx * w, iy = fy * h; g.lineCap = 'round';   /* mesmo ponto de impacto da geometria dos cacos */
        const linha = (x0, y0, ang, L, larg) => { g.lineWidth = larg; g.strokeStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.moveTo(x0, y0); let x = x0, y = y0; const n = 6 + (r() * 6 | 0); for (let i = 0; i < n; i++) { ang += (r() - 0.5) * 0.5; x += Math.cos(ang) * L / n; y += Math.sin(ang) * L / n; g.lineTo(x, y); } g.stroke(); g.lineWidth = larg * 0.4; g.strokeStyle = 'rgba(40,60,70,0.5)'; g.stroke(); return [x, y]; };
        if (st.quebra === 'trincado') { const n = 2 + (r() * 4 | 0); for (let i = 0; i < n; i++) { const b = (r() * 4) | 0, x0 = b === 0 ? 0 : b === 1 ? w : r() * w, y0 = b === 2 ? 0 : b === 3 ? h : r() * h, ang = Math.atan2(h / 2 - y0, w / 2 - x0) + (r() - 0.5) * 0.9, fim = linha(x0, y0, ang, (0.3 + r() * 0.7) * Math.hypot(w, h) * 0.6, 2); if (r() < 0.6) linha(fim[0], fim[1], ang + (r() - 0.5) * 1.6, 40 + r() * 120, 1.5); } }
        else {
          const nr = st.quebra === 'furo' ? 14 : 9 + (r() * 9 | 0); for (let i = 0; i < nr; i++) linha(ix, iy, i / nr * TAU + r() * 0.3, (st.quebra === 'furo' ? 0.25 : 0.5 + r() * 0.6) * Math.hypot(w, h) * 0.5, 2);
          const na = st.quebra === 'furo' ? 3 : 2 + (r() * 3 | 0); for (let k = 1; k <= na; k++) { const rr = k * (st.quebra === 'furo' ? 14 : 30 + r() * 40); g.lineWidth = 1.4; g.strokeStyle = 'rgba(255,255,255,0.6)'; g.beginPath(); for (let i = 0; i <= nr; i++) { const an = i / nr * TAU, q = rr * (0.8 + r() * 0.4); (i ? g.lineTo : g.moveTo).call(g, ix + Math.cos(an) * q, iy + Math.sin(an) * q); } g.stroke(); }
          if (st.quebra === 'furo') { const gr = g.createRadialGradient(ix, iy, 2, ix, iy, 22); gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.beginPath(); g.arc(ix, iy, 22, 0, TAU); g.fill(); }
        }
        g.__impacto = [ix / w, iy / h];
      }
    }, 512, Math.max(128, Math.round(512 * Math.min(4, H / Math.max(0.05, W)))), { transparent: true, depthWrite: false, roughness: 0.3 });
  }
  /** ponto de impacto (frações) — mesmo sorteio da textura */
  function impacto(st) { const r2 = rng(st.seed * 104729 + 7); return [0.25 + r2() * 0.5, 0.25 + r2() * 0.5]; }
  function vidro(P, c) {
    const { K, W, H, T } = c, st = estV(c.obj), pers = st.cor === 'personalizado', cor = pers ? K.hex(st.corPers, 0x66ccff) : (CORES_V[st.cor] || CORES_V.incolor)[0];
    const op = pers ? st.opPers : 0.22 + (st.cor === 'fume' ? 0.35 : st.cor === 'incolor' ? 0 : st.cor === 'leitoso' ? 0.5 : st.cor === 'espelhado' ? 0.45 : 0.15) + st.anos / 80 * 0.25, e = st.esp;
    const matV = st.cor === 'espelhado' ? K.metal(cor, 0.06) : K.vidro(cor, Math.min(0.92, op)), tex = texVidro(K, st, W, H);
    const grp = (fn) => { if (st.deitado) P.sub(0, e / 2, H / 2, { rx: -Math.PI / 2 }, fn); else fn(P); };   /* deitado: a altura vira profundidade */
    grp((Q) => {
      if (st.quebra !== 'estilhacado' && st.quebra !== 'furo') { Q.caixa(W, H, e, 0, H / 2, 0, matV); }
      else {
        /* CACOS: leque de triângulos em volta do impacto, com anéis; alguns somem (estilhaçado) ou só o miolo some (furo) */
        const r = rng(st.seed * 31337 + 3), [fx, fy] = impacto(st), ix = (fx - 0.5) * W, iy = (1 - fy) * H, nr = st.quebra === 'furo' ? 14 : 10 + (r() * 6 | 0), aneis = st.quebra === 'furo' ? [0.012, 0.05, 99] : [0.12, 0.3, 99];
        const borda = (an, d) => { const dx = Math.cos(an), dy = Math.sin(an); let t = d; const tx = dx > 0 ? (W / 2 - ix) / dx : dx < 0 ? (-W / 2 - ix) / dx : 1e9, ty = dy > 0 ? (H - iy) / dy : dy < 0 ? (0 - iy) / dy : 1e9; t = Math.min(t, tx, ty); return [ix + dx * t, iy + dy * t]; };
        const angs = []; for (let i = 0; i < nr; i++) angs.push(i / nr * TAU + (r() - 0.5) * 0.25);
        for (let i = 0; i < nr; i++) { const a0 = angs[i], a1 = angs[(i + 1) % nr] + (i === nr - 1 ? TAU : 0); let d0 = 0;
          aneis.forEach((d1, k) => { const falta = st.quebra === 'furo' ? k === 0 : r() < (k === 0 ? 0.65 : k === 1 ? 0.35 : 0.12); const pA = d0 ? borda(a0, d0) : [ix, iy], pB = d0 ? borda(a1, d0) : [ix, iy], pC = borda(a1, d1 * (0.85 + r() * 0.3)), pD = borda(a0, d1 * (0.85 + r() * 0.3)); d0 = d1;
            if (falta) return; const s = new T.Shape(); s.moveTo(pA[0], pA[1]); s.lineTo(pD[0], pD[1]); s.lineTo(pC[0], pC[1]); s.lineTo(pB[0], pB[1]); s.closePath(); Q.extrudar(s, e, 0, 0, 0, matV, {}); });
        }
      }
      Q.plano(W, H, 0, H / 2, e / 2 + 0.0004, tex); Q.plano(W, H, 0, H / 2, -e / 2 - 0.0004, tex, { ry: Math.PI });
    });
  }
  CC.reg('vidro', { rotulo: 'Vidro avulso (cor, envelhecimento, quebra)', icone: '🪟', cat: 'casa', modelos: {
    placa: { rotulo: 'Placa de vidro 60 × 90 cm (6 mm) — de pé', info: 'Cor, idade (até 80 anos) e quebra com semente no painel. Pode ficar de pé (sobre muros/peitoris) ou deitada (sobre mesas).', w: 0.6, d: 0.006, h: 0.9, build: vidro },
    janela: { rotulo: 'Vidro de janela 100 × 120 cm (4 mm)', w: 1.0, d: 0.004, h: 1.2, build: vidro },
    tampo: { rotulo: 'Tampo de vidro 120 × 80 cm (8 mm) — deitado', w: 1.2, d: 0.8, h: 0.8, build: (P, c) => { if (c.obj && c.obj.vidroDeitado == null) c.obj.vidroDeitado = true; if (c.obj && c.obj.vidroEsp == null) c.obj.vidroEsp = 0.008; vidro(P, c); } },
    caco: { rotulo: 'Caco de vidro (pedaço quebrado)', w: 0.15, d: 0.004, h: 0.12, build: (P, c) => { const { K, T } = c, st = estV(c.obj), r = rng(st.seed), s = new T.Shape(); s.moveTo(0, 0); s.lineTo(0.15, 0.02 + r() * 0.02); s.lineTo(0.08 + r() * 0.05, 0.12); s.closePath(); P.extrudar(s, 0.004, -0.075, 0.002, 0.04, K.vidro((CORES_V[st.cor] || CORES_V.incolor)[0], 0.35), { rx: -Math.PI / 2 }); } },
  },
  painelExtra: (o) => { const st = estV(o), opt = (m, v) => Object.keys(m).map((k) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + (Array.isArray(m[k]) ? m[k][1] : m[k]) + '</option>').join('');
    return '<div class="map-panel-section"><div class="map-panel-section-title">🪟 Vidro</div>'
      + '<label class="map-panel-field"><span>Cor</span><select id="vid-cor">' + opt(CORES_V, st.cor) + '</select></label>'
      + '<label class="map-panel-field"><span>Espessura (mm)</span><input type="number" id="vid-esp" min="2" max="25" step="1" value="' + Math.round(st.esp * 1000) + '"></label>'
      + '<label class="map-panel-field vid-pers"' + (st.cor === 'personalizado' ? '' : ' style="display:none"') + '><span>Cor personalizada</span><input type="color" id="vid-corp" value="' + st.corPers + '"></label>'
      + '<label class="map-panel-field vid-pers"' + (st.cor === 'personalizado' ? '' : ' style="display:none"') + '><span>Opacidade (%)</span><input type="number" id="vid-opp" min="5" max="95" step="5" value="' + Math.round(st.opPers * 100) + '"></label>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="vid-tempo"' + (st.tempo ? ' checked' : '') + ' style="width:auto"> <span>Ação do tempo (sujeira, névoa, limo)</span></label>'
      + '<label class="map-panel-field"' + (st.tempo ? '' : ' style="opacity:.45"') + '><span>Idade / ação do tempo (anos)</span><input type="range" id="vid-anos" min="0" max="80" step="1" value="' + st.anosGuard + '"' + (st.tempo ? '' : ' disabled') + '><b id="vid-anos-v">' + st.anosGuard + '</b></label>'
      + '<label class="map-panel-field"><span>Quebra</span><select id="vid-quebra">' + opt(QUEBRAS, st.quebra) + '</select></label>'
      + '<label class="map-panel-field"><span>Semente do padrão</span><input type="number" id="vid-seed" min="1" step="1" value="' + st.seed + '"> <button type="button" class="btn btn-sm" id="vid-dado">🎲 Nova semente</button></label>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="vid-deitado"' + (st.deitado ? ' checked' : '') + ' style="width:auto"> <span>Deitado (sobre mesa/objeto)</span></label>'
      + '<div style="font-size:11px;opacity:.75">Cada vidro guarda a própria semente: o padrão de quebra e de sujeira não muda ao reabrir o mapa.</div></div>'; },
  wireExtra: (panel, obj, ctx, salvar) => { const q = (id) => panel.querySelector(id); const sv = () => salvar({ vidroCor: q('#vid-cor').value, vidroCorPers: q('#vid-corp') ? q('#vid-corp').value : '#66ccff', vidroOpPers: Math.max(0.05, Math.min(0.95, (+(q('#vid-opp') || {}).value || 40) / 100)), vidroTempo: q('#vid-tempo') ? q('#vid-tempo').checked : true, vidroEsp: Math.max(0.002, (+q('#vid-esp').value || 6) / 1000), vidroAnos: +q('#vid-anos').value, vidroQuebra: q('#vid-quebra').value, vidroSemente: Math.max(1, +q('#vid-seed').value | 0), vidroDeitado: q('#vid-deitado').checked });
    ['#vid-cor', '#vid-esp', '#vid-quebra', '#vid-seed', '#vid-deitado', '#vid-anos', '#vid-corp', '#vid-opp', '#vid-tempo'].forEach((id) => { const el = q(id); if (el) el.addEventListener('change', sv); });
    const an = q('#vid-anos'); if (an) an.addEventListener('input', () => { const b = q('#vid-anos-v'); if (b) b.textContent = an.value; });
    const d = q('#vid-dado'); if (d) d.addEventListener('click', () => { q('#vid-seed').value = 1 + Math.floor(Math.random() * 999999); sv(); }); } });
  /* semente própria já na criação (objetos diferentes → padrões diferentes) */
  (function () { const d = OD.REG.vidro; Object.keys(d.modelos).forEach((k) => { const b = d.modelos[k].build; d.modelos[k].build = (P, c) => { if (c.obj && !c.obj.vidroSemente) { let h = 0; String(c.obj.id || Math.random()).split('').forEach((ch) => { h = (h * 31 + ch.charCodeAt(0)) >>> 0; }); c.obj.vidroSemente = (h % 999999) + 1; } b(P, c); }; }); })();

  // ═════════════════════════════════════ MADEIRA: parede, porta, chão ═════════════════════════════════════
  function texTabua(K, cor, k) { return K.madeira(cor || 0x9a6a3a, k || undefined); }
  function paredeMadeira(P, c, s) {
    const { K, W, H, D } = c, tab = texTabua(K, c.cor ? null : 0xa0703c), sar = K.madeira(0x7a5028), lt = s.larg || 0.2, n = Math.max(1, Math.round(W / lt)), lw = W / n, e = Math.min(0.025, D * 0.5);
    for (let i = 0; i < n; i++) P.caixa(lw - 0.004, H, e, -W / 2 + lw * (i + 0.5), H / 2, 0, tab, { tinta: true });   /* folhas/tábuas verticais (com fresta) */
    for (let i = 1; i < n; i++) P.caixa(0.004, H, e - 0.004, -W / 2 + lw * i, H / 2, 0.002, sar);   /* [378ª] fundo da fresta: vista de trás e de lado, dava para ver o céu entre as tábuas */
    for (let i = 1; i < n; i++) P.caixa(0.05, H, 0.012, -W / 2 + lw * i, H / 2, e / 2 + 0.006, sar);   /* sarrafos mata-junta */
    [0.15, H / 2, H - 0.15].forEach((y) => P.caixa(W, 0.07, 0.03, 0, y, -e / 2 - 0.015, sar));   /* travessas por trás */
  }
  function portaMadeira(P, c) {
    const { K, W, H } = c, tab = K.madeira(0xa0703c), sar = K.madeira(0x7a5028), n = Math.max(3, Math.round(W / 0.15)), lw = (W - 0.01) / n;
    P.caixa(0.06, H, 0.1, -W / 2 - 0.03, H / 2, 0, sar); P.caixa(0.06, H, 0.1, W / 2 + 0.03, H / 2, 0, sar); P.caixa(W + 0.12, 0.06, 0.1, 0, H + 0.03, 0, sar);   /* batentes */
    P.sub(-W / 2, 0, 0.02, { movel: { chave: 'porta', tipo: 'porta', eixo: 'y', angulo: -1.6 /* [281ª] para fora */, rotulos: ['abrir a porta', 'fechar a porta'] } }, (Q) => {
      for (let i = 0; i < n; i++) Q.caixa(lw - 0.003, H - 0.02, 0.022, 0.005 + lw * (i + 0.5), H / 2, 0, tab, { tinta: true });
      [0.2, H - 0.2].forEach((y) => Q.caixa(W - 0.03, 0.1, 0.025, W / 2, y, 0.024, sar)); const dy = H - 0.4, dx = W - 0.14, L = Math.hypot(dx, dy); Q.caixa(0.1, L - 0.05, 0.025, W / 2, H / 2, 0.024, sar, { rz: -Math.atan2(dx, dy) });   /* sarrafos em "Z" */
      [0.2, H - 0.2].forEach((y) => Q.caixa(0.16, 0.035, 0.004, 0.06, y, 0.04, K.metal(0x2a2a2a, 0.5))); Q.caixa(0.03, 0.12, 0.03, W - 0.08, H * 0.48, 0.045, K.metal(0x2a2a2a, 0.5)); Q.cil(0.008, 0.008, 0.14, W - 0.15, H * 0.5, 0.045, K.metal(0x2a2a2a, 0.5), { rz: Math.PI / 2 });   /* dobradiças, puxador e tramela */
    });
  }
  function chaoMadeira(P, c) {
    const { K, W, H, D } = c, tab = K.madeira(0xb07a45), bar = K.madeira(0x6a4424), lt = 0.15, n = Math.max(1, Math.round(D / lt)), ld = D / n, e = 0.02, hb = Math.max(0.05, H - e);
    for (let x = -W / 2 + 0.3; x < W / 2; x += 0.6) P.caixa(0.06, hb, D, x, hb / 2, 0, bar);   /* barrotes (sarrafos grossos 6 × 6) */
    for (let i = 0; i < n; i++) { let x0 = -W / 2, k = 0; const r = rng(i * 17 + 3); while (x0 < W / 2 - 0.01) { const L = Math.min(W / 2 - x0, 0.8 + r() * 1.6); P.caixa(L - 0.003, e, ld - 0.003, x0 + L / 2, hb + e / 2, -D / 2 + ld * (i + 0.5), tab, { tinta: true }); x0 += L; k++; } }
  }
  CC.reg('madeira-construcao', { rotulo: 'Madeira: parede de tábuas, porta de fazenda, assoalho (folhas + sarrafos)', icone: '🪵', cat: 'rural', semEmpilhar: true, modelos: {
    parede: { rotulo: 'Parede de tábuas verticais com mata-juntas (folhas 20 cm + sarrafos)', info: 'Redimensionável (largura/altura)', w: 2.0, d: 0.06, h: 2.6, build: (P, c) => paredeMadeira(P, c, {}) },
    parede_larga: { rotulo: 'Parede de tábuas largas 30 cm', w: 2.0, d: 0.06, h: 2.6, build: (P, c) => paredeMadeira(P, c, { larg: 0.3 }) },
    porta: { rotulo: 'Porta de fazenda (tábuas + sarrafos em Z)', info: 'Abre com E', w: 0.9, d: 0.12, h: 2.1, build: portaMadeira },
    assoalho: { rotulo: 'Assoalho de tábuas sobre barrotes aparentes', info: 'Redimensionável', w: 2.0, d: 2.0, h: 0.08, build: chaoMadeira },
  } });

  // ═════════════════════════════════════ PORTEIRA / CERCADOS ═════════════════════════════════════
  function porteira(P, c, s) {
    const { K, W, H } = c, mad = K.madeira(0x8a6a44), gal = K.metal(0xb8bec4, 0.3), mat = s.tubular ? gal : mad;
    P.cil(0.09, 0.1, H + 0.3, -W / 2 - 0.1, (H + 0.3) / 2, 0, K.madeira(0x5a4028), { seg: 10 }); P.cil(0.09, 0.1, H + 0.3, W / 2 + 0.1, (H + 0.3) / 2, 0, K.madeira(0x5a4028), { seg: 10 });   /* mourões */
    P.sub(-W / 2, 0.15, 0, { movel: { chave: 'porteira', tipo: 'porta', eixo: 'y', angulo: -1.7, rotulos: ['abrir a porteira', 'fechar a porteira'] } }, (Q) => {
      const h = H - 0.15, nT = s.tubular ? 5 : 4;
      for (let i = 0; i < nT; i++) { const y = 0.05 + i * (h - 0.1) / (nT - 1); if (s.tubular) Q.cil(0.022, 0.022, W, W / 2, y, 0, mat, { rz: Math.PI / 2, seg: 10 }); else Q.caixa(W, 0.1, 0.04, W / 2, y, 0, mat); }
      if (s.tubular) { Q.cil(0.025, 0.025, h, 0.03, h / 2, 0, mat, { seg: 10 }); Q.cil(0.025, 0.025, h, W - 0.03, h / 2, 0, mat, { seg: 10 }); Q.cil(0.018, 0.018, Math.hypot(W, h) * 0.95, W / 2, h / 2, 0, mat, { rz: Math.atan2(W, h) - Math.PI, seg: 8 }); }
      else { Q.caixa(0.1, h, 0.04, 0.05, h / 2, 0.035, mat); Q.caixa(0.1, h, 0.04, W - 0.05, h / 2, 0.035, mat); Q.caixa(0.1, Math.hypot(W - 0.1, h) * 0.98, 0.04, W / 2, h / 2, 0.035, mat, { rz: -Math.atan2(W - 0.1, h) }); }
      Q.caixa(0.06, 0.03, 0.04, W + 0.02, h * 0.6, 0, K.metal(0x2a2a2a, 0.5));   /* tramela */
    });
  }
  CC.reg('porteira', { rotulo: 'Porteira de fazenda (madeira, tubular)', icone: '🚪', cat: 'rural', semEmpilhar: true, modelos: {
    madeira: { rotulo: 'Porteira de madeira 3 m (4 travessas + diagonal)', info: 'Abre com E', w: 3.0, d: 0.2, h: 1.4, build: (P, c) => porteira(P, c, {}) },
    tubular: { rotulo: 'Porteira tubular galvanizada 4 m', w: 4.0, d: 0.2, h: 1.4, build: (P, c) => porteira(P, c, { tubular: true }) },
  } });
  function cerca(P, c, s) {
    const { K, W, H } = c, n = Math.max(1, Math.round(W / (s.vao || 2.5))), vao = W / n, mour = K.madeira(0x6a5030);
    if (s.tipo === 'viva') {   /* [378ª] sebe podada: um bloco de folhagem com a superfície irregular, sobre os troncos (eram bolas esticadas em fila) */
      const T = c.T, D = c.D || 0.7, yb = 0.12, hh = H - yb, r = rng(7), hash = (x, y, z) => { const v = Math.sin(x * 12.99 + y * 78.23 + z * 37.72) * 43758.55; return v - Math.floor(v); };
      const g = new T.BoxGeometry(W - 0.06, hh, D * 0.86, Math.max(4, Math.min(28, Math.round(W / 0.24))), Math.max(3, Math.round(hh / 0.24)), 3), p = g.attributes.position, uv = g.attributes.uv, nn = g.attributes.normal;
      for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), top = Math.max(0, (y / hh + 0.5 - 0.72) / 0.28), base = Math.max(0, (0.2 - (y / hh + 0.5)) / 0.2), ql = 1 - 0.13 * top * top - 0.1 * base * base, h1 = hash(Math.round(x * 50), Math.round(y * 50), Math.round(z * 50)) - 0.5, h2 = hash(Math.round(z * 50) + 9, Math.round(x * 50), Math.round(y * 50) + 5) - 0.5; const ax = Math.abs(nn.getX(i)), ay = Math.abs(nn.getY(i)); uv.setXY(i, (ax > 0.5 ? z : x) / 0.62, (ay > 0.5 ? z : y) / 0.62); p.setXYZ(i, x * (1 - 0.012 * top) + h2 * 0.05, y + yb + hh / 2 + (y > 0 ? h1 * 0.05 : 0), z * ql + h1 * 0.075); }
      g.computeVertexNormals(); P.add(g, K.textura('sebe', (q, w, h) => { q.fillStyle = '#23491f'; q.fillRect(0, 0, w, h); const cs = ['#2f6a2a', '#3c7f33', '#4b9440', '#2a5a26', '#5da34a']; for (let i = 0; i < 900; i++) { const x = r() * w, y = r() * h, a = r() * 6.28, t = 3 + r() * 4; q.fillStyle = cs[(r() * 5) | 0]; for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) { q.beginPath(); q.ellipse(x + dx, y + dy, t, t * 0.48, a, 0, 6.29); q.fill(); } } }, 128, 128, { roughness: 0.85 }), 0, 0, 0);
      const mt = K.madeira(0x5b4630), nt = Math.max(2, Math.round(W / 0.55)); for (let i = 0; i < nt; i++) P.cil(0.022, 0.028, yb + 0.12, -W / 2 + (i + 0.5) * W / nt, (yb + 0.12) / 2, (r() - 0.5) * 0.08, mt, { seg: 6 }); return;
    }
    for (let i = 0; i <= n; i++) { const x = -W / 2 + i * vao; if (s.tipo === 'pvc') P.caixa(0.1, H + 0.05, 0.1, x, (H + 0.05) / 2, 0, K.plastico(0xf4f4f2, 0.3)); else if (s.tipo === 'alambrado') P.cil(0.03, 0.03, H + 0.1, x, (H + 0.1) / 2, 0, K.metal(0xb8bec4, 0.3), { seg: 10 }); else P.cil(0.06, 0.07, H + 0.1, x, (H + 0.1) / 2, 0, mour, { seg: 8 }); }
    if (s.tipo === 'farpado' || s.tipo === 'liso') { const nf = s.tipo === 'farpado' ? 4 : 5, fio = K.metal(0x9aa0a6, 0.35); for (let f = 0; f < nf; f++) { const y = 0.3 + f * (H - 0.35) / (nf - 1); P.cil(0.0015, 0.0015, W, 0, y, 0.07, fio, { rz: Math.PI / 2, seg: 4 }); if (s.tipo === 'farpado') for (let x = -W / 2 + 0.06; x < W / 2; x += 0.12) { P.caixa(0.002, 0.018, 0.002, x, y, 0.07, fio, { rx: 0.8 }); P.caixa(0.002, 0.018, 0.002, x, y, 0.07, fio, { rx: -0.8 }); } } }
    else if (s.tipo === 'alambrado') { /* [317ª] "Aplique em todos os objetos do catálogo (cercado etc)": a tela usa a rede com mipmaps que preservam o fio (não some nem vira borrão de longe) e UV em metros — antes a textura era compartilhada e o repeat de um cercado mudava o de todos */ const tela = window.Monumentos316 && Monumentos316.matRede ? Monumentos316.matRede(c, 'losango', 0.06, 0.0032, '#c0c5ca') : K.textura('alamb', (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(190,195,200,1)'; g.lineWidth = 3; for (let i = -h; i < w; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); } }, 128, 128, { transparent: true, alphaTest: 0.3, side: 2, metalness: 0.6, roughness: 0.4 }); const tx = tela.map; if (!(window.Monumentos316 && Monumentos316.matRede) && tx && tx.repeat) tx.repeat.set(W / 0.5, H / 0.5); P.plano(W, H, 0, H / 2 + 0.05, 0, tela); P.cil(0.02, 0.02, W, 0, H + 0.05, 0, K.metal(0xb8bec4, 0.3), { rz: Math.PI / 2, seg: 8 }); }
    else if (s.tipo === 'ripas') { const tab = K.madeira(0xc49158); [0.25, H - 0.2].forEach((y) => P.caixa(W, 0.07, 0.025, 0, y, 0.05, K.madeira(0x8a6a44))); for (let x = -W / 2 + 0.05; x < W / 2; x += 0.14) P.extrudar((() => { const sh = new c.T.Shape(); sh.moveTo(-0.045, 0); sh.lineTo(0.045, 0); sh.lineTo(0.045, H - 0.05); sh.lineTo(0, H); sh.lineTo(-0.045, H - 0.05); sh.closePath(); return sh; })(), 0.018, x, 0, 0.075, tab, { tinta: true }); }
    else if (s.tipo === 'pvc') { [0.2, H / 2, H - 0.1].forEach((y) => P.caixa(W, 0.12, 0.04, 0, y, 0, K.plastico(0xf4f4f2, 0.3))); }
  }
  CC.reg('cercado', { rotulo: 'Cercado (arame farpado, liso, alambrado, ripas, PVC, cerca viva)', icone: '🧱', cat: 'rural', semEmpilhar: true, modelos: {
    farpado: { rotulo: 'Cerca de arame farpado 4 fios (mourões a 2,5 m)', info: 'Comprimento = largura do objeto', w: 10, d: 0.15, h: 1.4, build: (P, c) => cerca(P, c, { tipo: 'farpado' }) },
    liso: { rotulo: 'Cerca de arame liso 5 fios (gado)', w: 10, d: 0.15, h: 1.4, build: (P, c) => cerca(P, c, { tipo: 'liso', vao: 4 }) },
    alambrado: { rotulo: 'Alambrado (tela losangular galvanizada) 2 m', w: 6, d: 0.08, h: 2.0, build: (P, c) => cerca(P, c, { tipo: 'alambrado', vao: 2.5 }) },
    ripas: { rotulo: 'Cerca de ripas de madeira (pontas chanfradas)', w: 4, d: 0.12, h: 1.1, build: (P, c) => cerca(P, c, { tipo: 'ripas', vao: 2 }) },
    pvc: { rotulo: 'Cerca de PVC branco (3 travessas)', w: 4, d: 0.12, h: 1.2, build: (P, c) => cerca(P, c, { tipo: 'pvc', vao: 2 }) },
    viva: { rotulo: 'Cerca viva (arbustos podados)', w: 4, d: 0.7, h: 1.4, build: (P, c) => cerca(P, c, { tipo: 'viva' }) },
  } });

  // ═════════════════════════════════════ FÓSFOROS / LATAS ═════════════════════════════════════
  function fosforos(P, c) {
    const { K } = c, rot = CC.rotulo(K, 'fosf', { fundo: '#c62828', faixa: '#f2b705', nome: 'FAÍSCA', sub: '40 PALITOS · SEGURANÇA', cor: '#ffffff', corSub: '#c62828', subY: 0.72, w: 256, h: 160 });
    P.caixa(0.053, 0.016, 0.036, 0, 0.008, 0, K.papel(0xf4ead2)); P.plano(0.052, 0.035, 0, 0.0162, 0, rot, { rx: -Math.PI / 2 }); [-1, 1].forEach((k) => P.caixa(0.053, 0.014, 0.0005, 0, 0.008, k * 0.0181, K.textura('lixa', (g, w, h) => { g.fillStyle = '#5a2a1a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(Math.random() * w, Math.random() * h, 1, 1); } }, 64, 16)));   /* lixa */
    P.sub(0, 0.008, 0, { movel: { chave: 'gaveta', tipo: 'gaveta', curso: [0.035, 0, 0], rotulos: ['abrir a caixinha', 'fechar a caixinha'] } }, (Q) => { Q.caixa(0.05, 0.002, 0.033, 0, -0.006, 0, K.papel(0xf4ead2)); [-1, 1].forEach((k) => Q.caixa(0.05, 0.012, 0.001, 0, 0, k * 0.016, K.papel(0xf4ead2))); for (let i = 0; i < 12; i++) { const z = -0.013 + (i % 6) * 0.0052, y = -0.003 + Math.floor(i / 6) * 0.0025; Q.caixa(0.044, 0.002, 0.002, 0, y, z, K.madeira(0xe8c890)); Q.esfera(0.0018, (i % 2 ? 0.022 : -0.022), y, z, K.plastico(0x8a1a1a, 0.6), { seg: 6, segV: 5, sx: 1.4 }); } });
  }
  CC.reg('fosforos', { rotulo: 'Caixa de fósforos (40 palitos)', icone: '🔥', cat: 'casa', mao: true, nomeMao: 'a caixa de fósforos', modelos: { cx40: { rotulo: 'Caixa de fósforos de segurança 40 palitos', info: 'E desliza a gaveta', w: 0.06, d: 0.037, h: 0.017, build: fosforos } } });
  function lata(P, c, s) {
    const { K } = c, R = s.R, H = s.H, met = K.metal(s.corLata || 0xc8ccd0, 0.3);
    if (s.quadrada) { P.caixa(s.L, H, s.L, 0, H / 2, 0, met, { r: 0.006 }); P.plano(s.L * 0.9, H * 0.7, 0, H * 0.48, s.L / 2 + 0.0008, CC.rotulo(K, s.rk, s.rot)); P.cil(0.016, 0.016, 0.03, s.L * 0.25, H + 0.015, s.L * 0.25, met, { seg: 14 }); P.cil(0.018, 0.018, 0.012, s.L * 0.25, H + 0.032, s.L * 0.25, K.plastico(0xc62828, 0.4), { seg: 14 }); P.tubo([[-s.L * 0.3, H, 0], [-s.L * 0.3, H + 0.07, 0], [s.L * 0.05, H + 0.07, 0], [s.L * 0.05, H, 0]], 0.004, K.metal(0x2a2a2a, 0.4), { seg: 6 }); window.Liquido.desenhar(P, c, [[s.L * 0.48, 0.003], [s.L * 0.48, H - 0.01]], 0, 0, {}); return; }
    P.cil(R, R, H, 0, H / 2, 0, met, { seg: 32, aberto: true }); P.cil(R, R, 0.003, 0, 0.0015, 0, met, { seg: 32 }); [0.004, H - 0.004].forEach((y) => P.toro(R, 0.003, 0, y, 0, met, { rx: Math.PI / 2, seg: 32 }));
    P.cil(R * 1.003, R * 1.003, H * 0.7, 0, H * 0.48, 0, CC.rotulo(K, s.rk, Object.assign({ w: 512, h: 256 }, s.rot)), { seg: 32, aberto: true });
    P.sub(0, H, -R, { movel: { chave: 'tampa', tipo: 'porta', eixo: 'x', angulo: -1.9, rotulos: ['abrir a lata', 'fechar a lata'] } }, (Q) => { Q.cil(R * 0.97, R * 0.97, 0.008, 0, 0.004, R, met, { seg: 32 }); });
    P.tubo([[-R, H * 0.8, 0], [-R * 0.6, H + 0.12, 0], [R * 0.6, H + 0.12, 0], [R, H * 0.8, 0]], 0.0025, K.metal(0x8a8a8a, 0.4), { curvo: true, seg: 4 });   /* alça de arame */
    window.Liquido.desenhar(P, c, [[R * 0.97, 0.003], [R * 0.97, H - 0.012]], 0, 0, {});
  }
  CC.reg('lata', { rotulo: 'Lata (querosene, tinta)', icone: '🥫', cat: 'ferramentas', mao: true, nomeMao: 'a lata', modelos: {
    querosene_5: { rotulo: 'Lata de querosene 5 L (com bico)', info: 'Recipiente', w: 0.16, d: 0.16, h: 0.28, build: (P, c) => lata(P, c, { quadrada: true, L: 0.16, H: 0.24, corLata: 0xc62828, rk: 'quer', rot: { fundo: '#ffffff', faixa: '#c62828', nome: 'QUEROSENE', sub: 'INFLAMÁVEL · 5 L', cor: '#c62828', corSub: '#fff', subY: 0.72 } }) },
    tinta_18: { rotulo: 'Lata de tinta acrílica 18 L', info: 'Recipiente; abra a tampa (E)', w: 0.32, d: 0.32, h: 0.38, build: (P, c) => lata(P, c, { R: 0.155, H: 0.36, rk: 'tin18', rot: { fundo: '#ffffff', faixa: '#1565c0', nome: 'COR VIVA', sub: 'ACRÍLICA FOSCA · 18 L', cor: '#1565c0', corSub: '#fff', subY: 0.72 } }) },
    tinta_36: { rotulo: 'Galão de tinta 3,6 L', w: 0.17, d: 0.17, h: 0.2, build: (P, c) => lata(P, c, { R: 0.083, H: 0.19, rk: 'tin36', rot: { fundo: '#ffffff', faixa: '#16a34a', nome: 'COR VIVA', sub: 'ESMALTE · 3,6 L', cor: '#16a34a', corSub: '#fff', subY: 0.72 } }) },
  } });
  window.Liquido.registrar('lata', { cap: (m) => (m === 'tinta_18' ? 18 : m === 'tinta_36' ? 3.6 : 5), tipoPadrao: 'tinta', nivelPadrao: 0.9 });
  (function () { const d = OD.REG.lata, b = d.modelos.querosene_5.build; d.modelos.querosene_5.build = (P, c) => { if (c.obj && !c.obj.liquido) c.obj.liquido = { tipo: 'querosene', nivel: 0.8 }; b(P, c); }; })();

  // ═════════════════════════════════════ ALARME / CERCA ELÉTRICA / PORTÃO ═════════════════════════════════════
  function alarme(P, c, s) {
    const { K } = c, o = c.obj || {}, arm = !!o.armado, disp = !!o.disparado, br = K.plastico(0xf4f4f2, 0.35);
    if (s.peca === 'central') { P.caixa(0.25, 0.3, 0.08, 0, 0.15, 0, br, { r: 0.01 }); P.caixa(0.012, 0.012, 0.004, -0.08, 0.26, 0.042, arm ? K.led(0xef4444) : K.led(0x22c55e)); P.plano(0.18, 0.05, 0, 0.08, 0.0405, CC.rotulo(K, 'alm', { fundo: '#ffffff', nome: 'GUARDIÃO', sub: 'CENTRAL DE ALARME 8 ZONAS', cor: '#1d4ed8', corSub: '#333', w: 256, h: 72, tam: 0.38, nomeY: 0.35, subY: 0.78, tamSub: 0.16 })); return; }
    if (s.peca === 'teclado') { P.caixa(0.12, 0.15, 0.025, 0, 0.075, 0, br, { r: 0.008 }); P.caixa(0.08, 0.025, 0.002, 0, 0.12, 0.0135, K.tela(0x0a1520)); for (let i = 0; i < 12; i++) P.caixa(0.018, 0.012, 0.004, -0.025 + (i % 3) * 0.025, 0.09 - Math.floor(i / 3) * 0.018, 0.0135, K.plastico(0xd0d4d8, 0.4), { r: 0.002 }); P.caixa(0.006, 0.006, 0.003, 0.045, 0.14, 0.0135, arm ? K.led(0xef4444) : K.led(0x22c55e)); return; }
    if (s.peca === 'sensor') { P.caixa(0.065, 0.11, 0.045, 0, 0.055, 0, br, { r: 0.01 }); P.esfera(0.025, 0, 0.07, 0.022, K.vidro(0xf2f2f2, 0.6), { sz: 0.5, seg: 14 }); P.caixa(0.006, 0.006, 0.003, 0, 0.025, 0.023, disp ? K.led(0xef4444) : K.plastico(0x5a1010, 0.5)); return; }
    /* sirene */ P.cil(0.06, 0.08, 0.1, 0, 0.05, 0, K.plastico(0x1b1b1b, 0.5), { rx: Math.PI / 2, seg: 20 }); P.cil(0.03, 0.03, 0.002, 0, 0.05, 0.051, K.textura('grelha', (g, w, h) => { g.fillStyle = '#111'; g.fillRect(0, 0, w, h); g.fillStyle = '#444'; for (let i = 4; i < w; i += 8) g.fillRect(i, 0, 3, h); }, 32, 32), { rx: Math.PI / 2, seg: 16 }); P.caixa(0.05, 0.03, 0.035, 0, 0.133, -0.022, disp ? K.emissor(0xef4444, 2) : K.plastico(0x7a1010, 0.5), { r: 0.008 });   /* [378ª] o LED de aviso estava escondido dentro da corneta */
  }
  CC.reg('alarme-residencial', { rotulo: 'Alarme residencial (central, teclado, sensor IVP, sirene)', icone: '🚨', cat: 'casa', modelos: {
    central: { rotulo: 'Central de alarme 8 zonas', info: 'E arma/desarma TODO o sistema do mapa', w: 0.25, d: 0.08, h: 0.3, y0: 1.5, build: (P, c) => alarme(P, c, { peca: 'central' }) },
    teclado: { rotulo: 'Teclado LCD do alarme', w: 0.12, d: 0.025, h: 0.15, y0: 1.4, build: (P, c) => alarme(P, c, { peca: 'teclado' }) },
    sensor: { rotulo: 'Sensor de presença infravermelho (IVP), alcance 12 m', info: 'Com o alarme armado, chegar a menos de 3 m dispara', w: 0.065, d: 0.045, h: 0.11, y0: 2.2, build: (P, c) => alarme(P, c, { peca: 'sensor' }) },
    sirene: { rotulo: 'Sirene piezoelétrica 120 dB', w: 0.16, d: 0.1, h: 0.13, y0: 2.4, build: (P, c) => alarme(P, c, { peca: 'sirene' }) },
  } });
  function todosAlarme(mp) { return (window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(mp, 'alarme-residencial') : (mp.objects || [])).filter((o) => o.tipo === 'alarme-residencial'); }   /* [379ª] do índice por tipo */
  function armar(mp, v) { todosAlarme(mp).forEach((o) => CC.gravarObj(o, { armado: v, disparado: false })); toast(v ? '🔴 Alarme ARMADO — saia dos sensores.' : '🟢 Alarme desarmado.'); }
  function cercaEletrica(P, c) {
    const { K, W } = c, o = c.obj || {}, lig = o.ligado !== false, n = Math.max(1, Math.round(W / 2.5)), vao = W / n, haste = K.metal(0x5a5f64, 0.4), fio = K.metal(0xc8ccd0, 0.3);
    for (let i = 0; i <= n; i++) { const x = -W / 2 + i * vao; P.cil(0.012, 0.012, 0.6, x, 0.3, 0, haste, { seg: 8 }); for (let f = 0; f < 6; f++) P.cil(0.012, 0.012, 0.03, x, 0.08 + f * 0.1, 0.015, K.plastico(0x1b1b1b, 0.5), { rx: Math.PI / 2, seg: 10 }); }   /* hastes 4 isoladores… */
    for (let f = 0; f < 6; f++) P.cil(0.001, 0.001, W, 0, 0.08 + f * 0.1, 0.03, fio, { rz: Math.PI / 2, seg: 4 });
    P.caixa(0.2, 0.1, 0.004, -W / 2 + vao / 2, 0.25, 0.035, CC.rotulo(K, 'cerca', { fundo: '#f2b705', nome: '⚡ CUIDADO', sub: 'CERCA ELETRIFICADA', cor: '#111', corSub: '#111', w: 256, h: 128, tam: 0.3, nomeY: 0.35, subY: 0.75, tamSub: 0.16 }));
    if (o.comCentral !== false) { P.caixa(0.2, 0.14, 0.07, W / 2 - 0.15, -0.3, -0.05, K.plastico(0xf4f4f2, 0.35), { r: 0.008 }); P.caixa(0.008, 0.008, 0.004, W / 2 - 0.2, -0.26, -0.014, lig ? K.led(0xef4444) : K.plastico(0x5a1010, 0.5), { parte: 'led' }); P.tubo([[W / 2 - 0.1, -0.24, -0.05], [W / 2 - 0.02, -0.05, -0.05], [W / 2, 0.06, -0.005]], 0.006, K.borracha(0x111111), { curvo: true, seg: 5 }); }   /* [378ª] cabo do eletrificador até a haste */
  }
  CC.reg('cerca-eletrica', { rotulo: 'Cerca elétrica (6 fios, sobre o muro)', icone: '⚡', cat: 'rural', semEmpilhar: true, modelos: {
    f6: { rotulo: 'Cerca elétrica 6 fios com eletrificador (hastes a 2,5 m)', info: 'Ponha a elevação no topo do muro. E liga/desliga; ligada, encostar nos fios dá choque.', w: 5, d: 0.08, h: 0.6, y0: 2.0, build: cercaEletrica },
  } });
  CC.ligavel('cerca-eletrica', ['ligar a cerca elétrica', 'desligar a cerca elétrica']);
  /** dentes da cremalheira numa malha só (passo = π·módulo do pinhão de 18 dentes). [378ª] eram 348 caixinhas (4.176 triângulos) */
  function cremalheira(c, W, rp) { const T = c.T, p = TAU * rp / 18, n = Math.floor(W / p), V = [], I = [], z = 0.01, h = 0.012; for (let i = 0; i < n; i++) { const x = i * p, b = V.length / 3; [[0, 0], [p * 0.25, h], [p * 0.5, h], [p * 0.75, 0]].forEach(([u, y]) => V.push(x + u, y, z, x + u, y, -z)); for (let k = 0; k < 3; k++) { const q = b + k * 2; I.push(q, q + 2, q + 1, q + 2, q + 3, q + 1); } I.push(b, b + 6, b + 4, b, b + 4, b + 2, b + 1, b + 3, b + 5, b + 1, b + 5, b + 7); } const g0 = new T.BufferGeometry(); g0.setAttribute('position', new T.Float32BufferAttribute(V, 3)); g0.setIndex(I); const g = g0.toNonIndexed(); g.computeVertexNormals(); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); return g; }
  function portao(P, c, s) {
    const { K, W, H } = c, mat = K.pintado(c.cor || 0x2a2d31), grade = K.pintado(c.cor || 0x2a2d31);
    const folha = (Q) => { Q.caixa(W, 0.06, 0.05, W / 2, 0.03, 0, mat, { tinta: true }); Q.caixa(W, 0.06, 0.05, W / 2, H - 0.03, 0, mat, { tinta: true }); Q.caixa(0.06, H, 0.05, 0.03, H / 2, 0, mat, { tinta: true }); Q.caixa(0.06, H, 0.05, W - 0.03, H / 2, 0, mat, { tinta: true }); for (let x = 0.15; x < W - 0.1; x += 0.12) Q.caixa(0.02, H - 0.1, 0.02, x, H / 2, 0, grade, { tinta: true }); Q.caixa(W - 0.1, H * 0.35, 0.01, W / 2, H * 0.2, 0, K.metal(0x5a5f64, 0.4)); };
    if (s.tipo === 'deslizante') {
      P.caixa(W * 2 + 0.2, 0.05, 0.05, W / 2, 0.025, 0, K.metal(0x8a8f96, 0.35));   /* trilho */
      /* [378ª] "partes voando": o motor pairava a 10 cm do chão e a 2 m do portão. Agora está na base de concreto, na ponta da folha fechada — o único lugar por onde a cremalheira passa aberta e fechada —, e o pinhão gira na mesma medida em que ela anda */
      const xm = W / 2 - 0.05, rp = 0.045, giro = (W - 0.1) / rp; P.caixa(0.42, 0.1, 0.32, xm, 0.05, 0.27, K.pintado(0x9b9a95)); P.caixa(0.32, 0.3, 0.2, xm, 0.25, 0.27, K.plastico(0x1b1b1b, 0.4), { r: 0.02 }); P.cilDeitado(0.012, 0.14, 'z', xm, 0.198, 0.11, K.metal(0x9aa0a6, 0.3), { seg: 10 });
      P.sub(xm, 0.198, 0.04, { movel: { chave: 'portao', tipo: 'porta', eixo: 'z', angulo: giro, rotulos: ['abrir o portão (controle)', 'fechar o portão (controle)'] } }, (Q) => { const E = window.Engrena378, g = E && c.T && E.roda(c.T, 18, 2 * rp / 18, 0.02); if (g) Q.add(g, K.metal(0x8a8f96, 0.35), 0, 0, 0); else Q.cilDeitado(rp, 0.02, 'z', 0, 0, 0, K.metal(0x8a8f96, 0.35), { seg: 18 }); });
      P.caixa(0.02, 0.02, 0.006, xm - 0.1, 0.36, 0.372, (c.obj && c.obj.abertos && c.obj.abertos.portao) ? K.led(0x22c55e) : K.led(0xf59e0b));   /* motor deslizante */
      P.sub(-W / 2, 0.05, 0, { movel: { chave: 'portao', tipo: 'gaveta', curso: [W - 0.1, 0, 0], rotulos: ['abrir o portão (controle)', 'fechar o portão (controle)'] } }, (Q) => { folha(Q); Q.caixa(W, 0.03, 0.02, W / 2, 0.08, 0.04, K.plastico(0xe5e7eb, 0.4)); Q.add(cremalheira(c, W, rp), K.plastico(0xe5e7eb, 0.4), 0, 0.094, 0.04); [0.2, W - 0.2].forEach((x) => Q.cil(0.04, 0.04, 0.03, x, -0.01, 0, K.metal(0x8a8f96, 0.3), { rx: Math.PI / 2, seg: 14 })); });   /* folha com cremalheira e roldanas */
    } else if (s.tipo === 'basculante') {
      P.caixa(0.08, H + 0.1, 0.08, -W / 2 - 0.04, (H + 0.1) / 2, 0, mat); P.caixa(0.08, H + 0.1, 0.08, W / 2 + 0.04, (H + 0.1) / 2, 0, mat); P.caixa(0.5, 0.15, 0.2, 0, H + 0.2, -0.3, K.plastico(0x1b1b1b, 0.4), { r: 0.02 }); P.caixa(W + 0.16, 0.1, 0.08, 0, H + 0.15, 0, mat); P.caixa(0.12, 0.05, 0.3, 0, H + 0.17, -0.15, mat);   /* [378ª] travessa que segura o motor (ele pairava atrás do portão) */
      P.sub(-W / 2, H, 0, { movel: { chave: 'portao', tipo: 'porta', eixo: 'x', angulo: -1.45, rotulos: ['abrir o portão basculante', 'fechar o portão basculante'] } }, (Q) => { Q.sub(0, -H, 0, {}, (R) => folha(R)); });
    } else {
      P.caixa(0.1, H + 0.15, 0.1, -W / 2 - 0.05, (H + 0.15) / 2, 0, mat); P.caixa(0.1, H + 0.15, 0.1, W / 2 + 0.05, (H + 0.15) / 2, 0, mat);
      [[-1, -1.5], [1, 1.5]] /* [281ª] folhas abrem para fora */.forEach(([k, ang]) => P.sub(k * W / 2, 0.03, 0, { movel: { chave: 'portao', tipo: 'porta', eixo: 'y', angulo: ang, rotulos: ['abrir o portão pivotante', 'fechar o portão pivotante'] } }, (Q) => { Q.sub(k < 0 ? 0 : -W / 2, 0, 0, {}, (R) => { const Wh = W / 2; R.caixa(Wh, 0.06, 0.05, Wh / 2, 0.03, 0, mat); R.caixa(Wh, 0.06, 0.05, Wh / 2, H - 0.03, 0, mat); for (let x = 0.03; x < Wh; x += 0.12) R.caixa(0.02, H, 0.02, x, H / 2, 0, grade); }); }));
      P.caixa(0.35, 0.12, 0.12, -W / 2 + 0.12, H * 0.7, -0.15, K.plastico(0x1b1b1b, 0.4), { r: 0.02 }); P.caixa(0.08, 0.1, 0.1, -W / 2 - 0.04, H * 0.7, -0.08, mat);   /* braço articulado (motor), preso na coluna ([378ª]) */
    }
  }
  CC.reg('portao-automatico', { rotulo: 'Portão automático (deslizante, basculante, pivotante)', icone: '🚧', cat: 'rural', semEmpilhar: true, modelos: {
    deslizante: { rotulo: 'Portão deslizante 3,5 m com motor e cremalheira', info: 'E (ou o controle) abre/fecha', w: 3.5, d: 0.35, h: 2.0, build: (P, c) => portao(P, c, { tipo: 'deslizante' }) },
    basculante: { rotulo: 'Portão basculante 3 m', w: 3.0, d: 0.3, h: 2.2, build: (P, c) => portao(P, c, { tipo: 'basculante' }) },
    pivotante: { rotulo: 'Portão pivotante 2 folhas 3 m (braço articulado)', w: 3.0, d: 0.3, h: 1.8, build: (P, c) => portao(P, c, { tipo: 'pivotante' }) },
  } });
  /* controle remoto do portão (vai para a mão; R aciona o portão mais próximo) */
  CC.reg('controle-portao', { rotulo: 'Controle remoto de portão (433 MHz)', icone: '📟', cat: 'rural', mao: true, nomeMao: 'o controle do portão', modelos: { c2: { rotulo: 'Controle remoto 2 botões', info: 'Na mão: R abre/fecha o portão automático mais próximo (até 30 m)', w: 0.035, d: 0.06, h: 0.014, build: (P, c) => { const T7 = window.Teclas377; if (T7) { T7.noModelo(P, c, T7.plantaDe({ tipo: 'controle-portao' })); return; }   /* [377ª] */ const { K } = c; P.caixa(0.035, 0.012, 0.06, 0, 0.006, 0, K.plastico(0x1b1b1b, 0.35), { r: 0.008 }); [0.01, -0.01].forEach((z) => P.cil(0.006, 0.006, 0.004, 0, 0.013, z, K.plastico(0x9aa0a6, 0.4), { seg: 12 })); P.cil(0.0025, 0.0025, 0.002, 0, 0.0125, -0.022, K.led(0xef4444), { seg: 8 }); } } } });

  (function ganchos() {
    const I = window.Interacao, M = window.MaoItens, E = window.EnvironmentTimeSystem; if (!I || !I.registrar || !M || !M.registrarTeclaR || !E || !E.porQuadro) { setTimeout(ganchos, 400); return; } if (I._out280) return; I._out280 = true;
    I.registrar({ id: 'alarme-280', prioridade: 27, alvo(mi, view) { const o = mi.obj; if (!o || o.tipo !== 'alarme-residencial') return null; const mp = (view || window.View3D)._map; return { rotulo: o.armado ? (o.disparado ? 'desarmar e silenciar o alarme' : 'desarmar o alarme') : 'armar o alarme', executar: () => armar(mp, !o.armado) }; } });
    M.registrarTeclaR('controle-portao', (d, mao) => { const v = mao.view, mp = v._map, cam = v._camera; let best = null, bd = 900; (mp.objects || []).forEach((o) => { if (o.tipo !== 'portao-automatico') return; const dd = Math.pow(o.x - cam.x, 2) + Math.pow(o.y - cam.z, 2); if (dd < bd) { bd = dd; best = o; } }); if (!best) { toast('Nenhum portão automático a menos de 30 m.'); return null; } const ab = !(best.abertos && best.abertos.portao); CC.gravarObj(best, { abertos: Object.assign({}, best.abertos || {}, { portao: ab }) }); toast('📟 ' + (ab ? 'Abrindo' : 'Fechando') + ' o portão…'); return null; });
    let tl = 0; E.porQuadro.push((dt, view) => { try { const t = performance.now(); if (t - tl < 300 || !view || !view._map || !view._camera) return; tl = t; const mp = view._map, cam = view._camera;
      const als = todosAlarme(mp); if (als.some((o) => o.armado && !o.disparado)) { const sens = als.filter((o) => (o.modelo === 'sensor')); if (sens.some((o) => Math.hypot(o.x - cam.x, o.y - cam.z) < 3)) { als.forEach((o) => CC.gravarObj(o, { disparado: true })); toast('🚨 ALARME DISPARADO! (E na central/teclado desarma)'); try { if (window.UnifiedAudioManager && UnifiedAudioManager.tocarEm && window.AudioSynthesizer && AudioSynthesizer.bip) UnifiedAudioManager.tocarEm('alarme280', (ctx, d) => AudioSynthesizer.bip(ctx, d, { freq: 2600, dur: 0.25, vezes: 8, pausa: 0.08, vol: 0.5 }), { cat: 'efeitos', vol: 0.6 }); } catch (e) { /* ignora */ } } }
      (window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(mp, 'cerca-eletrica') : (mp.objects || [])).forEach((o) => { if (o.tipo !== 'cerca-eletrica' || o.ligado === false) return; const W = +o.largura || 5, a = window.objAnguloToRotY ? objAnguloToRotY(o.angulo || 0) : -(o.angulo || 0), dx = cam.x - o.x, dz = cam.z - o.y, lx = dx * Math.cos(a) - dz * Math.sin(a), lz = dx * Math.sin(a) + dz * Math.cos(a), y0 = (+o.elevacao || 2) + (o.piso || 0) * ((mp.alturaPiso) || 2.8);
        if (Math.abs(lx) < W / 2 && Math.abs(lz) < 0.35 && cam.y > y0 - 0.1 && cam.y < y0 + 0.7 && (!o._choque || t - o._choque > 2500)) { o._choque = t; toast('⚡ CHOQUE! (pulso de alta tensão da cerca elétrica)'); try { if (view._camera) view._camera.x += (lz > 0 ? 0.4 : -0.4) * Math.sin(a), view._camera.z += (lz > 0 ? 0.4 : -0.4) * Math.cos(a); } catch (e) { /* ignora */ } } });
    } catch (er) { /* ignora */ } });
  })();

  window.RuralOutros = { rng, oculos, fone, vidro, texVidro, estV, paredeMadeira, portaMadeira, chaoMadeira, porteira, cerca, fosforos, lata, alarme, cercaEletrica, portao, CORES_V, QUEBRAS };
})();
