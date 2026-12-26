/* =====================================================================================================================
 * [189ª] Objetos detalhados — ILUMINAÇÃO: luminárias (tipo "luminaria") + LÂMPADAS escolhíveis.
 *
 * Pedido verbatim: "Sobre a luz, deve haver lâmpada incandescente, fluorescente, lâmpadas domésticas também."
 *
 * • "Modelo" (painel do objeto): calha 2 × T8, régua 1 × T8, aletada de embutir 2 × T5, painel LED 60 × 60, plafon LED, plafon de
 *   vidro 2 × E27, pendente cúpula, pendente globo, bocal no fio, lustre de 5 braços, spot de embutir, trilho com 3 spots,
 *   arandela, refletor LED, luminária de chão e abajur.
 * • Bloco "💡 Lâmpada" (painel): tipo de lâmpada compatível com o soquete do modelo (E27, E14, GU10, T8/G13, T5/G5 ou LED
 *   integrado) e temperatura de cor. Incandescente (bulbo e vela), halógena dicroica, fluorescente tubular T8/T5, compacta espiral
 *   e 3U, LED bulbo A60, bolinha G45, filamento ST64 e vela C35, LED tubular T8/T5 e LED dicroica GU10 — cada uma com o seu
 *   formato (filamento aparente, espiral, 3U, tubo com soquetes, refletor) e a sua luz: cor pela temperatura (2200–6500 K) e
 *   força pelo fluxo luminoso (lm) somado das lâmpadas.
 * • Grava obj.lampada = { id, K } e espelha em obj.eletrica { lampada: 'led'|'fluorescente'|'incandescente', potencia } — o mesmo
 *   campo que os insetos (InsectSwarmSystem) e o sistema elétrico/HVAC já leem (potência = nº de lâmpadas × W).
 * • Luminária de teto: a elevação é a do TETO (3 m por padrão, como sempre foi) e a peça fica PENDURADA abaixo dela (ObjDet
 *   `pendura`); arandela, refletor, luminária de chão e abajur nascem na altura própria (1,72 m, 2,50 m, chão).
 * • Luz real (PointLight) segue as MESMAS regras da luminária antiga: modo "leve" sem luz real, limite MAX_LUMINARIA_LIGHTS,
 *   userData.ownerObjId/_intensidadeOriginal (interruptores e sistema elétrico continuam acendendo/apagando).
 * Medidas: assets/pesquisas/pesquisa-objetos-detalhados.md (seção 4). Frente = +z local; base em y = 0.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const { registrar } = window.ObjDet;
  const TAU = Math.PI * 2;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));

  // ─────────────────────────── LÂMPADAS (medidas de catálogo) ───────────────────────────
  const LEDT = [2700, 3000, 4000, 5000, 6500], FLT = [2700, 4000, 6500];
  const LAMP = {
    inc_a60: { rotulo: 'Incandescente 60 W — bulbo A60 claro', base: 'e27', cat: 'incandescente', W: 60, lm: 650, K: 2700, temps: [2700], forma: 'bulbo', claro: true, d: 0.060, L: 0.105 },
    inc_a60_leit: { rotulo: 'Incandescente 100 W — bulbo A60 leitoso', base: 'e27', cat: 'incandescente', W: 100, lm: 1340, K: 2700, temps: [2700], forma: 'bulbo', d: 0.060, L: 0.105 },
    inc_vela: { rotulo: 'Incandescente 40 W — vela clara', base: 'e14', cat: 'incandescente', W: 40, lm: 415, K: 2700, temps: [2700], forma: 'vela', claro: true, d: 0.035, L: 0.098 },
    hal_gu10: { rotulo: 'Halógena dicroica 50 W (GU10)', base: 'gu10', cat: 'incandescente', W: 50, lm: 350, K: 2900, temps: [2900], forma: 'gu10', d: 0.050, L: 0.054 },
    cfl_espiral: { rotulo: 'Fluorescente compacta espiral 25 W', base: 'e27', cat: 'fluorescente', W: 25, lm: 1520, K: 6500, temps: FLT, forma: 'espiral', d: 0.048, L: 0.142 },
    cfl_3u: { rotulo: 'Fluorescente compacta 3U 15 W', base: 'e27', cat: 'fluorescente', W: 15, lm: 840, K: 6500, temps: FLT, forma: '3u', d: 0.045, L: 0.125 },
    led_a60: { rotulo: 'LED bulbo A60 9 W (806 lm)', base: 'e27', cat: 'led', W: 9, lm: 806, K: 6500, temps: LEDT, forma: 'bulbo', ledBase: true, d: 0.060, L: 0.108 },
    led_g45: { rotulo: 'LED bolinha G45 4,9 W', base: 'e27', cat: 'led', W: 4.9, lm: 470, K: 3000, temps: LEDT, forma: 'bulbo', d: 0.045, L: 0.077 },
    led_st64: { rotulo: 'LED filamento ST64 6 W (vintage, vidro âmbar)', base: 'e27', cat: 'led', W: 6, lm: 806, K: 2200, temps: [2200, 2700], forma: 'bulbo', claro: true, filLed: true, ambar: true, d: 0.064, L: 0.140 },
    led_vela: { rotulo: 'LED vela C35 filamento 3,8 W', base: 'e14', cat: 'led', W: 3.8, lm: 470, K: 2700, temps: [2700, 4000], forma: 'vela', claro: true, filLed: true, d: 0.035, L: 0.098 },
    led_gu10: { rotulo: 'LED dicroica 5 W, 36° (GU10)', base: 'gu10', cat: 'led', W: 5, lm: 430, K: 3000, temps: LEDT, forma: 'gu10', d: 0.050, L: 0.054 },
    fl_t8: { rotulo: 'Fluorescente tubular T8 36 W (1,20 m)', base: 't8', cat: 'fluorescente', W: 36, lm: 3350, K: 4000, temps: FLT, forma: 'tubo', d: 0.026, L: 1.2136 },
    led_t8: { rotulo: 'LED tubular T8 18 W (1,20 m)', base: 't8', cat: 'led', W: 18, lm: 1850, K: 6500, temps: LEDT, forma: 'tuboLed', d: 0.0255, L: 1.211 },
    fl_t5: { rotulo: 'Fluorescente tubular T5 28 W (1,15 m)', base: 't5', cat: 'fluorescente', W: 28, lm: 2600, K: 4000, temps: FLT, forma: 'tubo', d: 0.016, L: 1.149 },
    led_t5: { rotulo: 'LED tubular T5 16 W (1,15 m)', base: 't5', cat: 'led', W: 16, lm: 2400, K: 4000, temps: LEDT, forma: 'tuboLed', d: 0.016, L: 1.149 },
    led_int: { rotulo: 'LED integrado', base: 'integrado', cat: 'led', W: 0, lm: 0, K: 4000, temps: [3000, 4000, 6500], forma: 'integrado' },
  };
  const BASE_ROT = { e27: 'E27 (rosca comum)', e14: 'E14 (rosca fina)', gu10: 'GU10 (dicroica)', t8: 'G13 — tubo T8', t5: 'G5 — tubo T5', integrado: 'LED integrado (sem lâmpada trocável)' };

  /** Lâmpada efetiva do objeto: a escolhida (se couber no soquete do modelo) ou a padrão do modelo. */
  function lampadaDe(obj) {
    const d = window.ObjDet.REG.luminaria; const m = d && d.modelos[window.ObjDet.modeloDe(obj)]; if (!m) return null;
    const esc = obj.lampada && LAMP[obj.lampada.id] && LAMP[obj.lampada.id].base === m.base ? obj.lampada.id : m.lamp;
    const L = LAMP[esc]; let K = obj.lampada && +obj.lampada.K; if (!(L.temps.indexOf(K) >= 0)) K = (m.base === 'integrado' && m.integrado && m.integrado.K) || L.K;
    const W1 = m.base === 'integrado' ? m.integrado.W : L.W, lm1 = m.base === 'integrado' ? m.integrado.lm : L.lm, n = m.base === 'integrado' ? 1 : (m.n || 1);
    return { id: esc, L, K, n, W: W1 * n, lm: lm1 * n, m };
  }

  // ─────────────────────────── cor da luz pela temperatura (aprox. de corpo negro, T. Helland) ───────────────────────────
  function kRGB(K) {
    const t = K / 100; let r, g, b;
    if (t <= 66) { r = 255; g = 99.4708025861 * Math.log(t) - 161.1195681661; b = t <= 19 ? 0 : 138.5177312231 * Math.log(t - 10) - 305.0447927307; }
    else { r = 329.698727446 * Math.pow(t - 60, -0.1332047592); g = 288.1221695283 * Math.pow(t - 60, -0.0755148492); b = 255; }
    return [cl(r, 0, 255), cl(g, 0, 255), cl(b, 0, 255)];
  }
  /** mistura com branco (fração w) → hex. A luz da cena usa pouca saturação para não "pintar" o ambiente de laranja. */
  const corK = (K, w) => { const c = kRGB(K); return c.map((v) => Math.round(v + (255 - v) * w)).reduce((a, v) => a * 256 + v, 0); };

  /** Material que ACENDE (marcado odLampada → o sistema elétrico só mexe nele). Apagada (obj.ligado === false): vidro cinza sem brilho. */
  function matLuz(c, hex, int, op) {
    const { K, engine, T } = c; if (K.wf) return K.plastico();
    const apagada = c.obj.ligado === false, C = engine._odMats, k = 'lz' + hex + '_' + int + '_' + (op || 1) + (apagada ? '_off' : '');
    if (!C.has(k)) {
      const m = apagada ? new T.MeshStandardMaterial({ color: 0xd9dadc, roughness: 0.35, metalness: 0, transparent: !!op, opacity: op || 1 })
        : new T.MeshStandardMaterial({ color: hex, emissive: hex, emissiveIntensity: int, roughness: 0.35, metalness: 0, transparent: !!op, opacity: op || 1, side: op ? T.DoubleSide : T.FrontSide });
      m.userData.odCompartilhado = true; m.userData.odLampada = true; C.set(k, m);
    }
    return C.get(k);
  }

  // ─────────────────────────── desenho das lâmpadas ───────────────────────────
  /** Rosca E27/E14 + isolante; s = +1 (lâmpada para cima) ou −1 (pendurada, rosca em cima). Devolve o comprimento da base. */
  function rosca(P, c, base, x, y, z, s) {
    const { K } = c, rb = base === 'e14' ? 0.007 : 0.0135, bl = base === 'e14' ? 0.02 : 0.025, me = K.metal(0xc9ccd0, 0.3), rx = s < 0 ? Math.PI : 0;
    P.torno([[0.003, 0], [rb * 0.6, 0.0015], [rb, 0.004], [rb, bl], [rb + 0.0015, bl]], x, y, z, me, { seg: 20, rx });
    for (let i = 0; i < 3; i++) P.toro(rb, 0.0011, x, y + s * (0.008 + i * (bl - 0.01) / 2.4), z, me, { rx: Math.PI / 2, seg: 18, segT: 5 });
    P.cil(0.0035, 0.0035, 0.003, x, y + s * 0.0005, z, K.plastico(0x111111), { seg: 10 });
    return { rb, bl };
  }
  /** Perfil do bulbo (A60, G45, ST64): pescoço → esfera, gerado pela medida (Ø d, comprimento L). */
  function perfilBulbo(d, L, rb, bl) {
    const R = d / 2, yc = L - R, r0 = rb + 0.0015, a0 = -Math.acos(cl(r0 * 1.15 / R, 0.05, 0.95)), pts = [[r0, bl], [r0 * 1.04, bl + 0.006]];
    for (let i = 0; i <= 14; i++) { const a = a0 + (Math.PI / 2 - a0) * i / 14; pts.push([R * Math.cos(a), yc + R * Math.sin(a)]); }
    pts[pts.length - 1][0] = 0; return { pts, R, yc };
  }
  function perfilVela(d, L, rb, bl) {
    const R = d / 2; return { pts: [[rb + 0.0015, bl], [R * 0.92, bl + 0.012], [R, bl + 0.03], [R * 0.96, bl + 0.05], [R * 0.7, L - 0.014], [R * 0.32, L - 0.004], [0, L]], R, yc: bl + 0.035 };
  }
  /** Lâmpada de rosca/dicroica no soquete (x, y, z). s = +1 para cima, −1 pendurada. */
  function lampada(P, c, lp, x, y, z, s) {
    const { K } = c, L = lp.L, rx = s < 0 ? Math.PI : 0, Y = (v) => y + s * v;
    const brilho = corK(lp.K, 0.45);
    if (L.forma === 'gu10') {   /* dicroica: corpo cônico (refletor) + vidro frontal que acende + 2 pinos */
      P.torno([[0.008, 0], [0.0095, 0.006], [0.017, 0.016], [0.025, 0.05], [0.025, L.L]], x, y, z, L.cat === 'led' ? K.plastico(0xe6e8eb, 0.4) : K.metal(0xd4d7db, 0.2), { seg: 24, rx });
      P.cil(0.023, 0.023, 0.003, x, Y(L.L - 0.0015), z, matLuz(c, brilho, 1.2), { seg: 24 });
      [-1, 1].forEach((k) => { P.cil(0.0025, 0.0025, 0.006, x + k * 0.0055, Y(-0.003), z, K.metal(0xb8bcc2)); P.cil(0.0035, 0.0035, 0.002, x + k * 0.0055, Y(-0.006), z, K.metal(0xb8bcc2)); });
      return;
    }
    const { rb, bl } = rosca(P, c, lp.m.base, x, y, z, s);
    if (L.forma === 'espiral' || L.forma === '3u') {   /* compacta: reator (copo branco) + tubo em espiral ou 3 "U" */
      const hb = 0.035; P.torno([[rb + 0.0015, bl], [0.02, bl + 0.008], [0.0215, bl + 0.028], [0.019, bl + hb], [0, bl + hb]], x, y, z, K.plastico(0xf3f3f1, 0.45), { seg: 24, rx });
      const y0 = bl + hb, mt = matLuz(c, brilho, 1.1), rt = 0.0055;
      if (L.forma === 'espiral') {
        const Rh = L.d / 2 - rt, alt = L.L - y0 - 0.008, voltas = 5, pts = [];
        for (let i = 0; i <= voltas * 14; i++) { const a = i / 14 * TAU, h = alt * i / (voltas * 14); pts.push([x + Math.cos(a) * Rh, Y(y0 + h), z + Math.sin(a) * Rh]); }
        P.tubo(pts, rt, mt, { curvo: true, seg: 7 }); P.esfera(rt * 1.05, pts[pts.length - 1][0], pts[pts.length - 1][1], pts[pts.length - 1][2], mt, { seg: 8, segV: 6 });
        P.tubo([[x + Rh, Y(y0), z], [x + Rh * 0.3, Y(y0 + alt * 0.5), z], [x, Y(L.L - 0.01), z]], rt * 0.8, mt, { curvo: true, seg: 6 });
      } else {
        const alt = L.L - y0 - 0.006;
        for (let i = 0; i < 3; i++) {
          const a = i * TAU / 3, a1 = a - 0.42, a2 = a + 0.42, rr = 0.013;
          P.tubo([[x + Math.cos(a1) * rr, Y(y0), z + Math.sin(a1) * rr], [x + Math.cos(a1) * rr, Y(y0 + alt - 0.008), z + Math.sin(a1) * rr], [x + Math.cos(a) * rr * 1.1, Y(y0 + alt), z + Math.sin(a) * rr * 1.1], [x + Math.cos(a2) * rr, Y(y0 + alt - 0.008), z + Math.sin(a2) * rr], [x + Math.cos(a2) * rr, Y(y0), z + Math.sin(a2) * rr]], rt, mt, { curvo: true, seg: 7 });
        }
      }
      return;
    }
    const pf = L.forma === 'vela' ? perfilVela(L.d, L.L, rb, bl) : perfilBulbo(L.d, L.L, rb, bl);
    if (L.claro) {   /* vidro transparente: filamento aparente (incandescente: espiral de tungstênio; LED: tiras de filamento) */
      P.torno(pf.pts, x, y, z, K.vidro(L.ambar ? 0xd99a4e : 0xf2f0ea, L.ambar ? 0.42 : 0.22), { seg: 24, rx, solta: true });
      P.torno([[rb * 0.96, bl - 0.002], [rb * 0.6, bl + 0.003], [0.004, bl + 0.008], [0.0025, pf.yc - 0.002], [0, pf.yc - 0.002]], x, y, z, K.vidro(0xeeeeee, 0.35), { seg: 10, rx });   /* haste de vidro — [378ª] com o pé soldado na rosca (o filamento e a haste flutuavam) */
      const quente = matLuz(c, corK(Math.min(lp.K, 2700), 0.25), 2.2);
      if (L.filLed) {
        const nF = 4, rf = pf.R * 0.38, y1 = pf.yc - pf.R * 0.45, y2 = pf.yc + pf.R * 0.35;
        for (let i = 0; i < nF; i++) { const a = i * TAU / nF; P.tubo([[x, Y(pf.yc - pf.R * 0.55), z], [x + Math.cos(a) * rf, Y(y1), z + Math.sin(a) * rf], [x + Math.cos(a) * rf, Y(y2), z + Math.sin(a) * rf]], 0.0009, quente, { seg: 5 }); }
      } else {
        const me = K.metal(0x9aa0a6, 0.4), wf = pf.R * 0.32;
        [-1, 1].forEach((k) => P.tubo([[x + k * 0.002, Y(pf.yc - pf.R * 0.6), z], [x + k * wf, Y(pf.yc), z]], 0.0004, me, { seg: 4 }));
        const pts = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU * 6; pts.push([x - wf + 2 * wf * i / 40, Y(pf.yc) + Math.sin(a) * 0.0012, z + Math.cos(a) * 0.0012]); }
        P.tubo(pts, 0.00045, quente, { curvo: true, seg: 4 }); P.esfera(0.004, x, Y(pf.yc), z, matLuz(c, corK(lp.K, 0.6), 1.6, 0.35), { seg: 10, segV: 8 });   /* brilho do filamento */
      }
      return;
    }
    /* leitosa / LED fosca: o vidro todo acende; LED bulbo tem o corpo branco (dissipador) até o meio */
    P.torno(pf.pts, x, y, z, matLuz(c, brilho, 0.95), { seg: 24, rx });
    if (L.ledBase) P.torno([[rb + 0.0016, bl - 0.001], [rb + 0.003, bl + 0.004], [pf.R * 0.72, pf.yc - pf.R * 0.55], [pf.R * 0.88, pf.yc - pf.R * 0.32]], x, y, z, K.plastico(0xf4f4f2, 0.5), { seg: 24, rx });
  }
  /** Tubo T8/T5 deitado no eixo x (comprimento comp), com soquetes de alumínio e pinos. */
  function tubo(P, c, lp, x, y, z, comp) {
    const { K, T } = c, L = lp.L, r = L.d / 2, len = Math.min(L.L, comp), mt = matLuz(c, corK(lp.K, 0.5), 1.05), alu = K.metal(0xcfd3d7, 0.3);
    P.cilDeitado(r, len - 0.03, 'x', x, y, z, mt, { seg: 14 });
    [-1, 1].forEach((k) => {
      P.cilDeitado(r * 1.04, 0.016, 'x', x + k * (len / 2 - 0.008), y, z, alu, { seg: 14 });
      [-1, 1].forEach((j) => P.cilDeitado(0.0012, 0.006, 'x', x + k * (len / 2 + 0.003), y, z + j * (L.base === 't5' ? 0.0025 : 0.00635), K.metal(0xb9bdc2), { seg: 6 }));
    });
    if (L.forma === 'tuboLed') P.add(new T.CylinderGeometry(r * 1.03, r * 1.03, len - 0.03, 14, 1, true, 0, Math.PI), alu, x, y, z, { rz: Math.PI / 2 });   /* metade de cima: dissipador de alumínio */
  }

  // ─────────────────────────── luminárias ───────────────────────────
  const branco = (c) => c.K.pintado(c.cor || 0xf4f5f6);
  const canopla = (P, c, H, r, cor) => { P.torno([[r, H - 0.025], [r, H - 0.006], [r * 0.92, H], [0, H]], 0, 0, 0, cor || branco(c), { seg: 24 }); P.cil(r * 0.98, r * 0.98, 0.001, 0, H - 0.025, 0, cor || branco(c), { seg: 24 }); };
  const fio = (P, c, y1, y2, cor) => P.cil(0.003, 0.003, y2 - y1, 0, (y1 + y2) / 2, 0, c.K.plastico(cor || 0x1b1c1e, 0.6), { seg: 8 });
  function setLuz(c, x, y, z) { c.luzPos = [x, y, z]; }

  function calha(P, c, s) {
    const { K, W, H, D } = c, lp = lampadaDe(c.obj), cp = branco(c), plast = K.plastico(0xf1f1ef, 0.5);
    P.caixa(W, 0.012, D, 0, H - 0.006, 0, cp, { tinta: true });                                       /* chapa de aço (pintura epóxi branca) */
    if (s.regua) {
      P.caixa(W - 0.02, H - 0.03, D * 0.75, 0, H - 0.012 - (H - 0.03) / 2, 0, cp, { r: 0.004, tinta: true });   /* canal do reator */
    } else {
      [-1, 1].forEach((k) => P.caixa(W - 0.02, H - 0.012, 0.0025, 0, (H - 0.012) / 2, k * (D / 2 - 0.0013), cp, { tinta: true }));
      P.caixa(W - 0.06, 0.016, D * 0.32, 0, H - 0.02, 0, K.pintado(0xe8eaed));                           /* tampa do reator */
      for (let i = 0; i < 3; i++) P.caixa(0.03, 0.0015, 0.012, (i - 1) * W * 0.3, H - 0.0285, 0, K.pintado(0xcfd3d7));
    }
    [-1, 1].forEach((k) => P.caixa(0.015, H, D, k * (W / 2 - 0.0075), H / 2, 0, cp, { tinta: true }));  /* cabeceiras */
    const zs = s.regua ? [0] : [-D * 0.25, D * 0.25], yT = s.regua ? 0.016 : H * 0.36;
    zs.forEach((z) => {
      [-1, 1].forEach((k) => P.caixa(0.02, 0.03, 0.028, k * (W / 2 - 0.026), yT + 0.004, z, plast, { r: 0.004 }));   /* soquetes */
      tubo(P, c, lp, 0, yT, z, W - 0.035);
    });
    setLuz(c, 0, -0.05, 0);
  }
  function aletada(P, c) {
    const { K, W, H, D } = c, lp = lampadaDe(c.obj), e = 0.008, cp = branco(c), alu = K.metal(0xe3e6ea, 0.16);
    [-1, 1].forEach((k) => { P.caixa(W, e, 0.022, 0, e / 2, k * (D / 2 - 0.011), cp, { tinta: true }); P.caixa(0.022, e, D, k * (W / 2 - 0.011), e / 2, 0, cp, { tinta: true }); });   /* moldura (fica abaixo do forro) */
    { const mb = K.pintado(0xd8dbdf), hb = H - e; P.caixa(W - 0.02, 0.002, D - 0.02, 0, H - 0.001, 0, mb); [-1, 1].forEach((k) => { P.caixa(W - 0.02, hb, 0.002, 0, e + hb / 2, k * (D / 2 - 0.011), mb); P.caixa(0.002, hb, D - 0.02, k * (W / 2 - 0.011), e + hb / 2, 0, mb); }); }   /* corpo embutido no forro — [378ª] "faces invisíveis": era um bloco maciço que escondia as lâmpadas, o refletor e as aletas; agora é uma caixa aberta embaixo */
    const zs = [-D * 0.22, D * 0.22];
    zs.forEach((z) => {
      [-1, 1].forEach((k) => P.caixa(W - 0.05, 0.002, 0.05, 0, e + 0.022, z + k * 0.032, alu, { rx: k * 0.75 }));   /* refletor parabólico em V */
      tubo(P, c, lp, 0, e + 0.034, z, W - 0.05);
    });
    for (let i = 0; i < 14; i++) P.caixa(0.002, 0.026, D - 0.045, -W / 2 + 0.04 + i * (W - 0.08) / 13, e + 0.013, 0, alu);   /* aletas transversais */
    setLuz(c, 0, -0.06, 0);
  }
  function painel(P, c, s) {
    const { K, W, H, D } = c, lp = lampadaDe(c.obj), cp = branco(c), mt = matLuz(c, corK(lp.K, 0.55), 0.9);
    if (s.embutido) {
      const e = 0.01;
      [-1, 1].forEach((k) => { P.caixa(W, e, 0.012, 0, e / 2, k * (D / 2 - 0.006), cp, { tinta: true }); P.caixa(0.012, e, D, k * (W / 2 - 0.006), e / 2, 0, cp, { tinta: true }); });
      P.caixa(W - 0.024, 0.003, D - 0.024, 0, 0.004, 0, mt);                                               /* difusor (acende) */
      P.caixa(W - 0.02, H - e, D - 0.02, 0, e + (H - e) / 2, 0, K.pintado(0xcfd3d7));                       /* corpo + dissipador (acima do forro) */
      P.caixa(0.16, 0.025, 0.06, W * 0.2, H + 0.0125, 0, K.plastico(0xf2f2f0));                              /* driver */
    } else {
      P.caixa(W, H - 0.008, D, 0, 0.008 + (H - 0.008) / 2, 0, cp, { r: 0.02, chanfro: 0.008, tinta: true });
      P.caixa(W - 0.02, 0.01, D - 0.02, 0, 0.005, 0, mt, { r: 0.014, chanfro: 0.003 });
    }
    setLuz(c, 0, -0.05, 0);
  }
  function plafonVidro(P, c) {
    const { K, W, H } = c, lp = lampadaDe(c.obj), R = W / 2, cp = branco(c), hb = 0.018;
    P.cil(R * 0.72, R * 0.72, hb, 0, H - hb / 2, 0, cp, { seg: 32, tinta: true });                        /* base metálica */
    [-1, 1].forEach((k) => { P.cil(0.017, 0.017, 0.025, k * R * 0.32, H - hb - 0.0125, 0, K.plastico(0xf2f1ee, 0.5), { seg: 14 }); lampada(P, c, lp, k * R * 0.32, H - hb - 0.025, 0, -1); });
    P.cil(R * 0.985, R * 0.985, 0.004, 0, H - hb - 0.002, 0, cp, { seg: 36, tinta: true });   /* [378ª] prato onde o vidro se apoia (ele ficava solto da base) */
    const pts = []; for (let i = 0; i <= 12; i++) { const a = (Math.PI / 2) * i / 12; pts.push([R * Math.cos(a), (H - hb) * (1 - Math.sin(a)) * 0.98]); }
    P.torno(pts, 0, 0, 0, matLuz(c, corK(lp.K, 0.75), 0.45, 0.88), { seg: 36 });                         /* cúpula de vidro jateado */
    P.toro(R * 0.985, 0.004, 0, H - hb - 0.002, 0, K.metal(0xd7dadf, 0.3), { rx: Math.PI / 2, seg: 36 });
    for (let i = 0; i < 3; i++) { const a = i * TAU / 3; P.cil(0.004, 0.004, 0.012, Math.cos(a) * R * 0.99, H - hb - 0.01, Math.sin(a) * R * 0.99, K.metal(0xb8bcc2), { rz: Math.PI / 2 }); }   /* parafusos de fixação */
    setLuz(c, 0, H * 0.3, 0);
  }
  function pendente(P, c, s) {
    const { K, W, H } = c, lp = lampadaDe(c.obj), R = W / 2, preto = K.plastico(0x1b1c1e, 0.5);
    canopla(P, c, H, 0.05, s.globo ? K.metal(0xb08d57, 0.35) : null);
    if (s.globo) {   /* globo de vidro leitoso */
      const rg = R; fio(P, c, rg * 2 - 0.005, H - 0.025);
      P.cil(0.035, 0.03, 0.03, 0, rg * 2 - 0.005, 0, K.metal(0xb08d57, 0.35), { seg: 20 });
      P.cil(0.016, 0.016, 0.035, 0, rg * 2 - 0.035, 0, K.plastico(0x2a2a2a), { seg: 12 });
      lampada(P, c, lp, 0, rg * 2 - 0.052, 0, -1);
      P.esfera(rg, 0, rg, 0, matLuz(c, corK(lp.K, 0.8), 0.4, 0.82), { seg: 32, segV: 20, theta0: 0.28, thetaL: Math.PI - 0.28 });
      setLuz(c, 0, rg, 0); return;
    }
    const yC = 0.27, cupula = K.pintado(c.cor || 0x1f2124);
    fio(P, c, yC + 0.015, H - 0.025);   /* [378ª] o fio entra no soquete (parava 1 cm acima) */
    const ext = [[0.03, yC + 0.01], [0.05, yC], [0.1, yC - 0.035], [0.145, yC - 0.13], [R * 0.97, yC - 0.24], [R, yC - 0.27]];
    P.torno(ext, 0, 0, 0, cupula, { seg: 40, tinta: true });                                              /* cúpula de alumínio pintado (fora) */
    P.torno(ext.slice().reverse().map(([r, y]) => [r * 0.985, y + 0.003]), 0, 0, 0, K.pintado(0xf1f1ef), { seg: 40 });   /* dentro branco */
    P.toro(R * 0.995, 0.003, 0, 0.0, 0, cupula, { rx: Math.PI / 2, seg: 40 });
    P.cil(0.018, 0.02, 0.05, 0, yC - 0.005, 0, preto, { seg: 14 }); P.cil(0.031, 0.031, 0.006, 0, yC + 0.0095, 0, preto, { seg: 18 });   /* soquete e a arruela que segura a cúpula */
    lampada(P, c, lp, 0, yC - 0.03, 0, -1);
    setLuz(c, 0, 0.08, 0);
  }
  function bocal(P, c) {
    const { K, H } = c, lp = lampadaDe(c.obj), yS = 0.115;
    canopla(P, c, H, 0.035);
    [-1, 1].forEach((k) => P.tubo([[k * 0.0025, yS + 0.05, 0], [k * 0.0025, H - 0.025, 0]], 0.0022, K.plastico(0xf2f2ee, 0.6), { cabo: 1, seg: 6 }));   /* fio paralelo branco */
    P.torno([[0.018, yS], [0.02, yS + 0.012], [0.019, yS + 0.045], [0.012, yS + 0.058], [0.006, yS + 0.062]], 0, 0, 0, K.plastico(0x2b2c2e, 0.35), { seg: 20 });   /* bocal de baquelite */
    lampada(P, c, lp, 0, yS, 0, -1);
    setLuz(c, 0, 0.04, 0);
  }
  function lustre(P, c) {
    const { K, W, H } = c, lp = lampadaDe(c.obj), lat = K.metal(c.cor || 0xb08d57, 0.32), R = W / 2 - 0.05, n = c.m.n || 5;
    canopla(P, c, H, 0.06, lat);
    P.cil(0.006, 0.006, H - 0.33, 0, 0.3 + (H - 0.33) / 2, 0, lat, { seg: 10 });                           /* haste */
    [[0.32, 0.02], [0.42, 0.016], [H - 0.06, 0.018]].forEach(([y, r]) => P.esfera(r, 0, y, 0, lat, { seg: 14, segV: 10 }));
    P.torno([[0, 0.12], [0.03, 0.13], [0.05, 0.17], [0.045, 0.22], [0.02, 0.27], [0.012, 0.3]], 0, 0, 0, lat, { seg: 24 });   /* corpo torneado */
    P.esfera(0.018, 0, 0.11, 0, K.vidro(0xffffff, 0.5), { seg: 12, segV: 8 });
    for (let i = 0; i < n; i++) {
      const a = i * TAU / n, cs = Math.cos(a), sn = Math.sin(a), P2 = (r, y) => [cs * r, y, sn * r];
      P.tubo([P2(0.04, 0.2), P2(0.13, 0.15), P2(R * 0.85, 0.17), P2(R, 0.24), P2(R, 0.27)], 0.0055, lat, { curvo: true, seg: 8 });
      const [x, , z] = P2(R, 0);
      P.torno([[0, 0.27], [0.035, 0.275], [0.04, 0.285], [0.012, 0.283]], x, 0, z, lat, { seg: 18 });       /* bobeche (prato) */
      P.cil(0.012, 0.012, 0.05, x, 0.31, z, K.plastico(0xf5f2ea, 0.4), { seg: 12 });                        /* "vela" de porcelana */
      lampada(P, c, lp, x, 0.335, z, 1);
      P.add(new c.T.OctahedronGeometry(0.012, 0), K.vidro(0xffffff, 0.55), x * 0.75, 0.13, z * 0.75, { sy: 1.8 });   /* pingente de cristal */
    }
    setLuz(c, 0, 0.4, 0);
  }
  function spot(P, c) {
    const { K, W } = c, lp = lampadaDe(c.obj), e = 0.006, cp = branco(c);
    P.torno([[W / 2, 0], [W / 2, e * 0.5], [W / 2 - 0.006, e], [0.034, e], [0.033, 0]], 0, 0, 0, cp, { seg: 28, tinta: true });   /* aro (abaixo do forro) */
    P.torno([[0.026, 0.055], [0.03, 0.03], [0.033, e]], 0, 0, 0, K.metal(0xc9ccd1, 0.25), { seg: 24 });                 /* cone interno */
    lampada(P, c, lp, 0, e + lp.L.L + 0.002, 0, -1);
    [-1, 1].forEach((k) => P.caixa(0.004, 0.035, 0.012, k * 0.036, e + 0.02, 0, K.metal(0xbfc3c8), { rz: k * 0.4 }));  /* molas */
    [0, 1, 2].forEach((i) => { const a = i * TAU / 3 + 0.5; P.caixa(0.012, 0.003, 0.006, Math.cos(a) * 0.0285, e + 0.004, Math.sin(a) * 0.0285, K.metal(0xbfc3c8), { ry: -a }); });   /* [378ª] garras que prendem a dicroica no aro */
    setLuz(c, 0, -0.08, 0);
  }
  function trilho(P, c) {
    const { K, W, H } = c, lp = lampadaDe(c.obj), preto = K.pintado(c.cor || 0x1d1e20), n = c.m.n || 3;
    P.caixa(W, 0.034, 0.034, 0, H - 0.017, 0, preto, { tinta: true }); P.caixa(W - 0.01, 0.004, 0.012, 0, H - 0.034, 0, K.plastico(0x0e0e0f));   /* perfil eletrificado */
    [-1, 1].forEach((k) => P.caixa(0.008, 0.036, 0.036, k * W / 2, H - 0.017, 0, preto));
    const rx = -0.5, ax = [0, Math.cos(rx), Math.sin(rx)];
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * (W / n), yA = H - 0.06, yc = yA - 0.075;
      P.caixa(0.03, 0.028, 0.04, x, H - 0.048, 0, preto, { r: 0.004 });                                     /* adaptador */
      P.cil(0.004, 0.004, 0.04, x, yA - 0.01, 0, preto); P.caixa(0.075, 0.006, 0.012, x, yA - 0.03, 0, preto);
      [-1, 1].forEach((k) => P.caixa(0.005, 0.05, 0.012, x + k * 0.037, yA - 0.055, 0, preto));               /* garfo */
      P.cil(0.033, 0.033, 0.1, x, yc, 0, preto, { rx, seg: 22, tinta: true });                               /* canhão */
      const f = (d) => [x, yc - ax[1] * d, -ax[2] * d];
      const [, yf, zf] = f(0.05); P.cil(0.026, 0.026, 0.003, x, yf - 0.0015 * ax[1], zf, matLuz(c, corK(lp.K, 0.45), 1.2), { rx, seg: 20 });
      P.toro(0.029, 0.003, x, yf, zf, K.metal(0x2a2b2d), { rx: rx + Math.PI / 2, seg: 22 });
      const [, yb, zb] = f(-0.05); P.cil(0.018, 0.018, 0.01, x, yb, zb, preto, { rx, seg: 16 });
    }
    setLuz(c, 0, 0.0, 0.25);
  }
  function arandela(P, c) {
    const { K, W, H, D, T } = c, lp = lampadaDe(c.obj), R = W / 2, met = K.metal(c.cor || 0x2b2c2e, 0.4), zb = -D / 2 + 0.008;
    P.caixa(0.07, 0.11, 0.012, 0, H / 2, -D / 2 + 0.006, met, { r: 0.006, tinta: true });                  /* base presa na parede */
    const sz = (D - 0.012) / R, mt = matLuz(c, corK(lp.K, 0.75), 0.5, 0.88);
    P.add(new T.CylinderGeometry(R, R, H, 32, 1, true, -Math.PI / 2, Math.PI), mt, 0, H / 2, zb, { sz });   /* meia-lua de vidro jateado */
    P.add(new T.CircleGeometry(R, 32, 0, Math.PI), met, 0, 0.002, zb, { rx: Math.PI / 2, sy: sz }); P.add(new T.CircleGeometry(R, 32, 0, Math.PI), met, 0, 0.0032, zb, { rx: -Math.PI / 2, rz: Math.PI, sy: sz });   /* tampa de baixo — [378ª] com o lado de cima, visto pelo vidro */
    P.add(new T.CircleGeometry(R, 32, 0, Math.PI), met, 0, H - 0.002, zb, { rx: -Math.PI / 2, rz: Math.PI, sy: sz });   /* tampa de cima */
    P.toro(R, 0.003, 0, H - 0.002, zb, met, { rx: Math.PI / 2, seg: 32, arco: Math.PI, sy: sz });
    P.caixa(0.03, 0.012, 0.05, 0, 0.012, zb + 0.022, met); P.cil(0.016, 0.016, 0.03, 0, 0.025, zb + 0.045, K.plastico(0xf2f1ee), { seg: 14 });   /* [378ª] braço do bocal até a base (o bocal e a tampa de baixo não encostavam nela) */
    lampada(P, c, lp, 0, 0.04, zb + 0.045, 1);
    setLuz(c, 0, H * 0.6, D / 2 + 0.15);
  }
  function refletor(P, c) {
    const { K, W, H, D } = c, lp = lampadaDe(c.obj), preto = K.pintado(c.cor || 0x24262a), a = 0.6, cs = Math.cos(a), sn = Math.sin(a);
    const zc = 0.02, yc = H * 0.5, n = [-sn, cs];   /* normal da frente (y, z) depois de girar a em x */
    P.caixa(0.06, 0.05, 0.012, 0, H - 0.04, -D / 2 + 0.006, preto, { r: 0.005 });                         /* base na parede */
    /* [378ª] braço, travessa e garfo ligados (o garfo flutuava ao lado do corpo): a travessa passa atrás das aletas e as laterais descem dela até o pivô */
    const zt = zc - 0.032, dy = H - 0.04 - yc, dz = zt - zc; P.caixa(0.03, 0.012, zt + D / 2, 0, H - 0.04, (zt - D / 2) / 2, preto); P.caixa(W + 0.02, 0.012, 0.02, 0, H - 0.04, zt, preto);
    [-1, 1].forEach((k) => P.caixa(0.008, Math.hypot(dy, dz) + 0.02, 0.022, k * (W / 2 + 0.006), yc + dy / 2, zc + dz / 2, preto, { rx: Math.atan2(dz, dy) }));   /* garfo */
    P.caixa(W, 0.16, 0.03, 0, yc, zc, preto, { rx: a, r: 0.006, tinta: true });                             /* corpo de alumínio */
    for (let i = 0; i < 9; i++) P.caixa(0.003, 0.14, 0.018, -W / 2 + 0.02 + i * (W - 0.04) / 8, yc - n[0] * 0.024, zc - n[1] * 0.024, preto, { rx: a });   /* aletas de dissipação (atrás) */
    P.caixa(W - 0.024, 0.135, 0.003, 0, yc + n[0] * 0.016, zc + n[1] * 0.016, matLuz(c, corK(lp.K, 0.5), 1.1), { rx: a });   /* placa de LED / vidro */
    P.caixa(W - 0.01, 0.15, 0.002, 0, yc + n[0] * 0.0185, zc + n[1] * 0.0185, K.vidro(0xffffff, 0.15), { rx: a });
    P.cil(0.006, 0.006, 0.06, W / 2 - 0.03, yc - 0.1, zc - 0.03, K.plastico(0x111111), { seg: 8 });          /* prensa-cabo */
    setLuz(c, 0, yc + n[0] * 0.6, zc + n[1] * 0.6);
    void sn; void cs;
  }
  function deChao(P, c, s) {
    const { K, H } = c, lp = lampadaDe(c.obj), met = K.metal(c.cor || 0x1f2023, 0.35);
    if (s.abajur) {   /* base de cerâmica + cúpula de tecido */
      P.torno([[0.0, 0], [0.06, 0], [0.075, 0.03], [0.08, 0.1], [0.06, 0.18], [0.025, 0.22], [0.018, 0.24], [0, 0.24]], 0, 0, 0, K.brilho(c.cor || 0x7d8f7a), { seg: 32, tinta: true });
      P.cil(0.005, 0.005, 0.05, 0, 0.265, 0, K.metal(0xb08d57)); P.cil(0.015, 0.015, 0.035, 0, 0.29, 0, K.plastico(0x2b2c2e), { seg: 12 });
      lampada(P, c, lp, 0, 0.3, 0, 1);
      P.add(new c.T.CylinderGeometry(0.1, 0.14, 0.2, 36, 1, true), matLuz(c, 0xf3e6c8, 0.3, 0.97), 0, 0.37, 0, {});   /* cúpula (tecido iluminado por dentro) */
      for (let i = 0; i < 3; i++) { const a = i * TAU / 3; P.tubo([[0, 0.39, 0], [Math.cos(a) * 0.098, 0.465, Math.sin(a) * 0.098]], 0.0012, K.metal(0xb08d57), { seg: 4 }); }
      P.tubo([[0.05, 0.02, -0.05], [0.12, 0.004, -0.12], [0.3, 0.004, -0.2]], 0.0025, K.plastico(0xf2f2ee), { cabo: 1, curvo: true, seg: 5 });   /* fio */
      setLuz(c, 0, 0.38, 0); return;
    }
    P.torno([[0, 0], [0.14, 0], [0.145, 0.008], [0.135, 0.022], [0.03, 0.03], [0.014, 0.035], [0, 0.035]], 0, 0, 0, met, { seg: 36, tinta: true });   /* base pesada */
    P.cil(0.011, 0.011, H - 0.33, 0, 0.035 + (H - 0.33) / 2, 0, met, { seg: 14 });                          /* haste */
    P.cil(0.018, 0.018, 0.04, 0, H * 0.55, 0, met, { seg: 14 });                                             /* luva de emenda */
    P.cil(0.017, 0.017, 0.04, 0, H - 0.27, 0, K.plastico(0x2b2c2e), { seg: 14 });
    lampada(P, c, lp, 0, H - 0.25, 0, 1);
    P.add(new c.T.CylinderGeometry(0.15, 0.2, 0.28, 40, 1, true), matLuz(c, 0xf1e7d0, 0.28, 0.97), 0, H - 0.15, 0, {});   /* cúpula de tecido */
    [H - 0.29, H - 0.01].forEach((y, i) => P.toro(i ? 0.15 : 0.2, 0.002, 0, y, 0, K.metal(0xd0d3d7), { rx: Math.PI / 2, seg: 40 }));
    for (let i = 0; i < 3; i++) { const a = i * TAU / 3; P.tubo([[0, H - 0.2, 0], [Math.cos(a) * 0.148, H - 0.01, Math.sin(a) * 0.148]], 0.0015, K.metal(0xd0d3d7), { seg: 4 }); }
    P.tubo([[0.02, 0.02, -0.12], [0.1, 0.004, -0.3], [0.35, 0.004, -0.35]], 0.0028, K.plastico(0x1b1c1e), { cabo: 1, curvo: true, seg: 5 });
    P.caixa(0.06, 0.02, 0.04, 0.12, 0.01, -0.29, K.plastico(0x1b1c1e), { r: 0.006 });                        /* interruptor de pé */
    setLuz(c, 0, H - 0.17, 0);
  }

  // ─────────────────────────── luz de verdade (mesmas regras da luminária antiga) ───────────────────────────
  function criarLuz(g, c) {
    const eng = c.engine, T = c.T, obj = c.obj, E = window.Engine3D || {}; if (c.wf || obj.ligado === false) return;
    if (eng._config && eng._config.modoLuminarias3D === 'leve') return;
    const max = typeof eng._maxLuzesReais === 'function' ? eng._maxLuzesReais() : 24; if ((eng._dynamicLights || []).filter((l) => !(l.userData && l.userData.ownerObjId === obj.id)).length >= max) return;
    const lp = lampadaDe(obj); if (!lp) return;
    const f = cl(Math.sqrt(lp.lm / 6700), 0.3, 1.5), base = E.LUZ_LUMINARIA_INTENSITY || 1.15, alc = E.LUZ_LUMINARIA_DISTANCE || 5.5;
    const int = base * f, luz = new T.PointLight(corK(lp.K, 0.35), int, alc * cl(0.55 + 0.6 * f, 0.7, 1.45), 2);
    const p = c.luzPos || [0, 0, 0], v = new T.Vector3(p[0], p[1], p[2]); g.updateMatrixWorld(true); g.localToWorld(v); luz.position.copy(v);
    luz.userData.ownerObjId = obj.id; luz.userData._intensidadeOriginal = int; luz.userData.odLampada = lp.id;
    luzPonto(eng, luz);
  }
  /** [190ª] Põe a luz na cena tirando antes a luz antiga do MESMO objeto (refazer só um objeto — trocar a lâmpada no painel — não acumula luzes). */
  function luzPonto(eng, luz) {
    const id = luz.userData.ownerObjId, L = eng._dynamicLights = eng._dynamicLights || [];
    for (let i = L.length - 1; i >= 0; i--) if (L[i].userData && L[i].userData.ownerObjId === id && L[i].userData.odLampada) { if (L[i].parent) L[i].parent.remove(L[i]); L.splice(i, 1); }
    if (!luz.userData.odLampada) luz.userData.odLampada = true;
    eng.scene.add(luz); L.push(luz);
  }

  // ─────────────────────────── painel: bloco "💡 Lâmpada" ───────────────────────────
  const escH = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const fmt = (v) => String(Math.round(v * 10) / 10).replace('.', ',');
  function painelExtra(obj) {
    const lp = lampadaDe(obj); if (!lp) return '';
    const m = lp.m, ops = Object.keys(LAMP).filter((k) => LAMP[k].base === m.base).map((k) => '<option value="' + k + '"' + (k === lp.id ? ' selected' : '') + '>' + escH(k === 'led_int' ? 'LED integrado ' + fmt(m.integrado.W) + ' W' : LAMP[k].rotulo) + '</option>').join('');
    const tps = lp.L.temps.map((K) => '<option value="' + K + '"' + (K === lp.K ? ' selected' : '') + '>' + K + ' K' + (K <= 2700 ? ' (amarela)' : K >= 6000 ? ' (branca fria)' : K >= 4000 ? ' (neutra)' : '') + '</option>').join('');
    return '<div class="map-panel-section od-lamp"><div class="map-panel-section-title">💡 Lâmpada</div>'
      + '<label class="map-panel-field"><span>Tipo</span><select id="obj-od-lamp">' + ops + '</select></label>'
      + '<label class="map-panel-field"><span>Temperatura de cor</span><select id="obj-od-lampK"' + (lp.L.temps.length < 2 ? ' disabled' : '') + '>' + tps + '</select></label>'
      + '<div style="font-size:11px;opacity:.75;margin-top:2px">Soquete: ' + escH(BASE_ROT[m.base]) + ' · ' + (lp.n > 1 ? lp.n + ' × ' + fmt(lp.W / lp.n) + ' W = ' : '') + fmt(lp.W) + ' W · ' + Math.round(lp.lm) + ' lm'
      + (lp.L.d ? ' · lâmpada ' + Math.round(lp.L.d * 1000) + ' × ' + Math.round(lp.L.L * 1000) + ' mm' : '') + '</div></div>';
  }
  function wireExtra(panel, obj, ctx, salvarCampo) {
    const ins = panel.querySelector('#ins-lamp'); if (ins) { const s = ins.closest('.map-panel-section'); if (s) s.style.display = 'none'; }   /* o tipo de lâmpada agora é escolhido aqui (e alimenta os insetos) */
    const sel = panel.querySelector('#obj-od-lamp'), tk = panel.querySelector('#obj-od-lampK'); if (!sel) return;
    const gravar = (trocouTipo) => {
      const L = LAMP[sel.value]; if (!L) return; let K = trocouTipo ? L.K : +(tk && tk.value); if (L.temps.indexOf(K) < 0) K = L.K;   /* lâmpada nova nasce na cor dela (incandescente 2700 K, tubular 4000 K…) */
      const lp = lampadaDe(Object.assign({}, obj, { lampada: { id: sel.value, K } }));
      salvarCampo({ lampada: { id: sel.value, K }, eletrica: Object.assign({}, obj.eletrica || {}, { lampada: L.cat, potencia: Math.round(lp.W * 10) / 10, potenciaAuto: true }) });
    };
    sel.addEventListener('change', () => gravar(true)); if (tk) tk.addEventListener('change', () => gravar(false));
  }

  // ─────────────────────────── registro ───────────────────────────
  const TETO = 3.0;   /* mesma altura "de teto" que o Mapping sempre deu à luminária */
  const modelos = {
    calha_2t8: { rotulo: 'Calha de sobrepor 2 × T8 (1,20 m) — chapa branca', info: 'Ref. 1245 × 145 × 55 mm, para 2 tubos de 36 W ou LED tubular 18 W', w: 1.245, d: 0.145, h: 0.055, y0: TETO, pendura: true, base: 't8', n: 2, lamp: 'fl_t8', build: (P, c) => calha(P, c, {}) },
    regua_1t8: { rotulo: 'Calha aberta (régua) 1 × T8', info: 'Tubo aparente, comum em garagens, depósitos e cozinhas', w: 1.24, d: 0.06, h: 0.06, y0: TETO, pendura: true, base: 't8', n: 1, lamp: 'led_t8', build: (P, c) => calha(P, c, { regua: true }) },
    aletada_2t5: { rotulo: 'Luminária de embutir aletada 2 × T5 (forro)', info: 'Refletor e aletas de alumínio; só a moldura fica abaixo do forro', w: 1.175, d: 0.243, h: 0.065, y0: TETO, pendura: 0.008, base: 't5', n: 2, lamp: 'fl_t5', build: aletada },
    painel_6060: { rotulo: 'Painel LED de embutir 60 × 60 (forro modular) — 36 W', info: '3600 lm; espessura 34 mm', w: 0.595, d: 0.595, h: 0.034, y0: TETO, pendura: 0.01, base: 'integrado', integrado: { W: 36, lm: 3600, K: 4000 }, lamp: 'led_int', build: (P, c) => painel(P, c, { embutido: true }) },
    plafon_led: { rotulo: 'Plafon LED de sobrepor 30 × 30 — 24 W', info: 'Fluxo aproximado de 1800 lm', w: 0.3, d: 0.3, h: 0.04, y0: TETO, pendura: true, base: 'integrado', integrado: { W: 24, lm: 1800, K: 6500 }, lamp: 'led_int', build: (P, c) => painel(P, c, {}) },
    plafon_vidro: { rotulo: 'Plafon de vidro jateado 2 × E27 (Ø 30 cm)', info: 'Uso doméstico (quarto, corredor)', w: 0.3, d: 0.3, h: 0.17, y0: TETO, pendura: true, base: 'e27', n: 2, lamp: 'led_a60', build: plafonVidro },
    pendente_cupula: { rotulo: 'Pendente cúpula de alumínio Ø 35 cm', info: 'Cabo de 65 cm; sobre mesa, deixe o pendente 80–90 cm acima do tampo', w: 0.35, d: 0.35, h: 0.95, y0: TETO, pendura: true, base: 'e27', n: 1, lamp: 'led_st64', build: (P, c) => pendente(P, c, {}) },
    pendente_globo: { rotulo: 'Pendente globo de vidro leitoso Ø 25 cm', w: 0.25, d: 0.25, h: 0.75, y0: TETO, pendura: true, base: 'e27', n: 1, lamp: 'led_a60', build: (P, c) => pendente(P, c, { globo: true }) },
    bocal: { rotulo: 'Bocal com lâmpada no fio (soquete simples)', info: 'A "lâmpada pendurada" de obra, garagem e depósito', w: 0.07, d: 0.07, h: 0.45, y0: TETO, pendura: true, base: 'e27', n: 1, lamp: 'inc_a60', build: bocal },
    lustre_5: { rotulo: 'Lustre de 5 braços com velas (E14)', info: 'Latão envelhecido e pingentes de cristal', w: 0.62, d: 0.62, h: 0.65, y0: TETO, pendura: true, base: 'e14', n: 5, lamp: 'inc_vela', build: lustre },
    spot_embutir: { rotulo: 'Spot de embutir com dicroica GU10', info: 'Aro de Ø 9 cm; só o aro fica abaixo do forro', w: 0.09, d: 0.09, h: 0.065, y0: TETO, pendura: 0.006, base: 'gu10', n: 1, lamp: 'led_gu10', build: spot },
    trilho_3: { rotulo: 'Trilho eletrificado 1 m com 3 spots GU10', info: 'Spots direcionáveis (vitrines, salas, galerias)', w: 1.0, d: 0.08, h: 0.19, y0: TETO, pendura: true, base: 'gu10', n: 3, lamp: 'led_gu10', build: trilho },
    arandela: { rotulo: 'Arandela meia-lua de vidro (parede, E27)', info: 'Instalada a 1,60–1,80 m do piso (banheiro: 1,70–1,80 m)', w: 0.3, d: 0.11, h: 0.15, y0: 1.72, base: 'e27', n: 1, lamp: 'led_a60', build: arandela },
    refletor_50: { rotulo: 'Refletor LED 50 W (parede/área externa)', info: 'Aprox. 4500 lm; instalado a 2,50 m', w: 0.21, d: 0.17, h: 0.2, y0: 2.5, base: 'integrado', integrado: { W: 50, lm: 4500, K: 6500 }, lamp: 'led_int', build: refletor },
    coluna: { rotulo: 'Luminária de chão (coluna) com cúpula de tecido — 1,60 m', w: 0.4, d: 0.4, h: 1.6, base: 'e27', n: 1, lamp: 'led_a60', build: (P, c) => deChao(P, c, {}) },
    abajur: { rotulo: 'Abajur de mesa/cabeceira com cúpula de tecido', info: 'Coloque sobre o criado-mudo ou a mesa (empilha sozinho)', w: 0.28, d: 0.28, h: 0.48, base: 'e27', n: 1, lamp: 'led_g45', build: (P, c) => deChao(P, c, { abajur: true }) },
  };
  Object.keys(modelos).forEach((k) => { modelos[k].depois = criarLuz; });
  registrar('luminaria', { rotulo: 'Luminária / lâmpada', padrao: 'calha_2t8', elevTipo: TETO, modelos, painelExtra, wireExtra });
  /* o perfil 3D da luminária fica com y0 = 0: a altura vem da elevação do objeto (teto = 3 m), como sempre */
  if (window.OBJECT3D_PROFILES && OBJECT3D_PROFILES.luminaria) OBJECT3D_PROFILES.luminaria.y0 = 0;

  // ─────────────────────────── integrações ───────────────────────────
  /** Insetos: a categoria (LED/fluorescente/incandescente) vem da lâmpada escolhida aqui. */
  function ganchoInsetos() {
    const I = window.InsectSwarmSystem; if (!I || !I.tipoLampada || I._odLamp) return; I._odLamp = true;
    const t0 = I.tipoLampada.bind(I);
    I.tipoLampada = function (o) { if (o && o.tipo === 'luminaria') { const lp = lampadaDe(o); if (lp) return lp.L.cat; } return t0(o); };
  }
  /** Elétrica: potência da luminária = nº de lâmpadas × W da lâmpada (a não ser que a pessoa tenha digitado outra no painel ⚡). */
  function ganchoEletrica() {
    const E = window.Eletrica; if (!E || !E.eDe || E._odLamp) return; E._odLamp = true;
    const e0 = E.eDe.bind(E);
    E.eDe = function (o) {
      const r = e0(o); if (!o || o.tipo !== 'luminaria') return r;
      const tem = o.eletrica && o.eletrica.potencia != null && !o.eletrica.potenciaAuto; if (tem) return r;
      const lp = lampadaDe(o); if (lp) { r.potencia = Math.round(lp.W * 10) / 10; r.lampada = lp.L.cat; } return r;
    };
  }
  ganchoInsetos(); ganchoEletrica();
  document.addEventListener('DOMContentLoaded', () => { ganchoInsetos(); ganchoEletrica(); });

  window.ObjDetLuz = { LAMP, lampadaDe, corK, kRGB, desenharLampada: lampada, desenharTubo: tubo, matLuz, luzPonto };
})();
