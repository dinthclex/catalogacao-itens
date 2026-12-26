/* =====================================================================================================================
 * js/objetos/radios-363g.js — [363ª rodada, lote G, 13/12/2026] APARELHOS DE RÁDIO POR DENTRO (os 6 modelos)
 *
 * Pedido verbatim: "Sobre os objetos 'Aparelho de rádio', dos 6 modelos que há, detalhe mais os modelos. Coloque peças internas, placa
 * eletrônica, correia dos botões de mudança de estação, alto-falante. Deve ser possível ver por dentro."
 *
 * Por que faltava: os 6 modelos do tipo 'radio-receptor' (valvulado, portátil e rádio-relógio em od-telecom.js; de mesa AM/FM, 3 em 1 e
 * boombox em radio-estudo-3em1.js) eram só a CASCA — uma caixa com a frente desenhada; dentro não havia nada, e o gabinete era opaco.
 *
 * O que este módulo faz (instala-se POR CIMA dos modelos existentes, sem mexer nos arquivos deles):
 *  • envolve o build de cada modelo: a 1ª caixa desenhada é o gabinete — guardamos as medidas dele e, com "🔍 Ver por dentro" ligado no
 *    painel, ele é desenhado em acrílico fumê transparente (o resto da frente continua igual);
 *  • monta o INTERIOR dentro do gabinete, sem encostar nas paredes (folga ≥ 3 mm) e sem atravessar a frente:
 *      – placa de circuito impresso (verde, com trilhas de cobre) sobre 4 espaçadores presos no fundo; resistores, capacitores
 *        eletrolíticos, transformadores de FI (latinhas de blindagem), circuito integrado, bobina de antena em bastão de ferrite;
 *      – o rádio valvulado tem CHASSI de aço com 5 VÁLVULAS (vidro, placa interna e filamento que acende quando ligado), transformador de
 *        força e de saída — como os rádios de mesa dos anos 1950;
 *      – capacitor variável (o "tandem" de sintonia) com o TAMBOR do cordão: o CORDÃO DO DIAL (a "correia") dá a volta no tambor e numa
 *        roldana-guia atrás da escala, e o ponteiro anda preso a ele; o eixo do botão de sintonia enrola o cordão no tambor;
 *      – ALTO-FALANTE atrás da tela: carcaça, cone de papel, domo e ímã;
 *      – o rádio-relógio é digital (sintonia por PLL): no lugar do cordão tem o mostrador de LED com o circuito do relógio.
 * Medidas: placas de 1,6 mm, espaçadores de 6 mm, alto-falantes de 2" a 6½", válvulas miniatura de 7 pinos (Ø 19 mm × 50 mm).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TAU = Math.PI * 2;

  /* posição (no aparelho) da tela do alto-falante e da escala do dial de cada modelo — copiadas dos builds originais */
  const CFG = {
    valvulado: { alto: [-0.06, 0.19, 0.085], dial: [0.16, 0.25, 0.13], valv: true },
    portatil: { alto: [-0.05, 0.065, 0.04], dial: [0.06, 0.09, 0.075] },
    relogio: { alto: [0.065, 0.04, 0.022], digital: true },
    mesa_amfm: { alto: [-0.07, 0.07, 0.05], dial: [0.085, 0.1, 0.11] },
    tres_em_um: { dialRel: [-0.3, 0.82, 0.34], cheio: true },
    radio_cd_portatil: { altos: [[-0.35, 0.45, 0.28], [0.35, 0.45, 0.28]], dialRel: [-0.3, 0.82, 0.3], cheio: true },
  };

  function texPCB(K) { return K.textura('pcb363', (g, w, h) => { g.fillStyle = '#1d5e34'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c99a4a'; g.lineWidth = 3; for (let i = 0; i < 26; i++) { g.beginPath(); let x = (i * 37) % w, y = (i * 53) % h; g.moveTo(x, y); for (let k = 0; k < 3; k++) { if (k % 2) y = (y + 40 + i * 7) % h; else x = (x + 50 + i * 11) % w; g.lineTo(x, y); } g.stroke(); g.fillStyle = '#d9b56a'; g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); } }, 256, 256); }

  /** alto-falante voltado para +z (cone de papel, carcaça, domo, ímã); zf = face da frente do aro */
  function altoFalante(P, K, x, y, zf, R) {
    const fundo = R * 0.55, RX = Math.PI / 2, aro = K.metal(0x52525b, 0.5);
    /* cone: perfil de trás (y=0) para a frente (y=fundo), raio crescendo — após rx=+90° o eixo y vira +z */
    P.torno([[R * 0.18, 0], [R * 0.4, fundo * 0.35], [R * 0.7, fundo * 0.75], [R * 0.92, fundo]], x, y, zf - fundo, K.pintado(0x2b2620), { rx: RX, seg: 24 });
    P.torno([[R * 0.9, 0], [R, 0.002], [R, 0.004], [R * 0.9, 0.006]], x, y, zf - 0.006, aro, { rx: RX, seg: 24 });   // aro de fixação
    P.esfera(R * 0.2, x, y, zf - fundo + R * 0.02, K.pintado(0x1c1917), { seg: 14, segV: 6, thetaL: Math.PI / 2, rx: RX });   // domo
    P.cil(R * 0.32, R * 0.32, R * 0.2, x, y, zf - fundo - R * 0.1, K.metal(0x6b7280, 0.4), { rx: RX, seg: 18 });             // ímã (encosta no fundo do cone)
    [0, 1, 2, 3].forEach((k) => { const a = k * TAU / 4 + 0.6; P.tubo([[x + Math.cos(a) * R * 0.95, y + Math.sin(a) * R * 0.95, zf - 0.006], [x + Math.cos(a) * R * 0.34, y + Math.sin(a) * R * 0.34, zf - fundo]], 0.0018, aro, { seg: 4 }); }); // braços da carcaça
  }
  /** cordão do dial: dá a volta no tambor (x1) e na roldana-guia (x2), na mesma altura y e profundidade z */
  function cordao(P, K, x1, r1, x2, r2, y, z) {
    const pts = [], n = 10; for (let i = 0; i <= n; i++) { const a = Math.PI / 2 + i / n * Math.PI; pts.push([x1 + Math.cos(a) * r1, y + Math.sin(a) * r1, z]); }
    for (let i = 0; i <= n; i++) { const a = -Math.PI / 2 + i / n * Math.PI; pts.push([x2 + Math.cos(a) * r2, y + Math.sin(a) * r2, z]); }
    pts.push(pts[0]); P.tubo(pts, 0.0008, K.pintado(0xe7e5e4), { seg: 4 });
  }

  function interior(P, c, cfg, cs, mod) {
    const K = c.K, obj = c.obj, lig = !!(obj && obj.receptor && obj.receptor.ligado);
    const [W, H, D, x0, y0, z0] = cs, t = Math.min(0.01, Math.max(0.003, Math.min(W, H, D) * 0.05)), xi = W / 2 - t - 0.003, yb = y0 - H / 2 + t, zf = z0 + D / 2 - t - 0.002, zt = z0 - D / 2 + t + 0.003;
    const metal = K.metal(0x9ca3af, 0.35), lata = K.metal(0xd1d5db, 0.25), preto = K.plastico(0x111111, 0.5);
    const rel = (v, i) => (i === 0 ? x0 + v * W : i === 1 ? y0 - H / 2 + v * H : 0);
    const alto = cfg.alto ? [[x0 + cfg.alto[0], cfg.alto[1], cfg.alto[2]]] : (cfg.altos || []).map(([fx, fy, fr]) => [x0 + fx * W, y0 - H / 2 + fy * H, fr * H]);
    const dial = cfg.dial ? [x0 + cfg.dial[0], cfg.dial[1], cfg.dial[2]] : cfg.dialRel ? [rel(cfg.dialRel[0], 0) + cfg.dialRel[2] * W * 0.5, rel(cfg.dialRel[1], 1), cfg.dialRel[2] * W] : null;
    if (cfg.valv) {
      /* chassi de aço (bandeja em U) sobre o fundo do gabinete, atrás do alto-falante */
      const ch = { w: W * 0.8, h: 0.045, d: zf - zt - 0.004 }, zc = zt + ch.d / 2, yc = yb + ch.h / 2, yt = yb + ch.h;
      P.caixa(ch.w, ch.h, ch.d, x0, yc, zc, K.metal(0x8b8f94, 0.45), { semArred: true });
      [-0.03, 0.03, 0.09, 0.15, 0.2].forEach((x, i) => { const xv = x0 + x, zv = zt + (i % 2 ? 0.065 : 0.035), hv = i === 4 ? 0.065 : 0.05;
        P.cil(0.013, 0.013, 0.006, xv, yt + 0.003, zv, preto, { seg: 14 });                                         // soquete
        P.cil(0.0095, 0.0095, hv, xv, yt + 0.006 + hv / 2, zv, K.vidro(0xdbe4ea, 0.35), { seg: 16 });               // bulbo
        P.esfera(0.0095, xv, yt + 0.006 + hv, zv, K.vidro(0xdbe4ea, 0.35), { seg: 12, segV: 5, thetaL: Math.PI / 2 }); // topo
        P.caixa(0.011, hv * 0.55, 0.004, xv, yt + 0.006 + hv * 0.45, zv, K.metal(0x4b5563, 0.5), { semArred: true }); // placa (anodo)
        P.caixa(0.002, hv * 0.4, 0.002, xv, yt + 0.006 + hv * 0.45, zv + 0.0035, lig ? K.emissor(0xff7a1a, 2.2) : K.pintado(0x5b3a1a)); }); // filamento
      P.caixa(0.06, 0.05, 0.045, x0 - ch.w / 2 + 0.04, yt + 0.025, zc - 0.01, K.metal(0x3f3f46, 0.5), { semArred: true }); // transformador de força
      P.caixa(0.035, 0.03, 0.028, x0 - 0.01, yt + 0.015, zc - ch.d / 2 + 0.02, K.metal(0x3f3f46, 0.5), { semArred: true }); // transformador de saída
      P.cil(0.012, 0.012, 0.055, x0 + 0.04, yt + 0.0275, zc - ch.d / 2 + 0.018, lata, { seg: 14 });               // capacitor de filtro (lata)
      /* capacitor variável (tandem) sob a escala e o tambor do cordão */
      if (dial) { const xg = dial[0] - dial[2] / 2 + 0.02, zg = zf - 0.035; P.caixa(0.05, 0.04, 0.045, xg, yt + 0.02, zg, metal, { semArred: true });
        for (let i = 0; i < 6; i++) P.cil(0.017, 0.017, 0.0008, xg, yt + 0.02, zg - 0.018 + i * 0.007, lata, { rx: Math.PI / 2, seg: 16, thetaL: Math.PI });
        P.cil(0.003, 0.003, 0.03, xg, yt + 0.02, zg + 0.037, metal, { rx: Math.PI / 2, seg: 8 });
        const yd = dial[1], rT = 0.022; P.cil(rT, rT, 0.008, xg, yd, zf - 0.012, K.metal(0xa8a29e, 0.4), { rx: Math.PI / 2, seg: 22 });
        P.caixa(0.004, yd - yt - 0.04, 0.004, xg, (yd + yt + 0.04) / 2 - rT / 2, zf - 0.012, metal, { semArred: true });   // suporte do tambor
        P.cil(0.008, 0.008, 0.006, xg + dial[2] - 0.03, yd, zf - 0.012, K.plastico(0xf5f5f4, 0.4), { rx: Math.PI / 2, seg: 14 });
        P.caixa(0.003, yd - yt + 0.008, 0.003, xg + dial[2] - 0.03, (yd + yt) / 2, zf - 0.016, metal, { semArred: true }); // suporte da roldana
        cordao(P, K, xg, rT, xg + dial[2] - 0.03, 0.008, yd, zf - 0.012); }
    } else {
      /* placa de circuito impresso no fundo, sobre espaçadores */
      const pw = Math.min(W * 0.78, W - 2 * t - 0.01), pd = Math.min(D * 0.55, D - 2 * t - 0.012), zp = zt + pd / 2 + 0.002, yp = yb + 0.006 + 0.0008;
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => P.cil(0.003, 0.003, 0.006, x0 + a * (pw / 2 - 0.006), yb + 0.003, zp + b * (pd / 2 - 0.006), preto, { seg: 8 }));
      P.caixa(pw, 0.0016, pd, x0, yp, zp, texPCB(K), { semArred: true }); const yc = yp + 0.0008;
      const s = Math.min(1, H / 0.12);   // aparelhos baixos (rádio-relógio): componentes menores
      for (let i = 0; i < 5; i++) { const xx = x0 - pw * 0.4 + i * pw * 0.08; P.cil(0.0015, 0.0015, 0.007, xx, yc + 0.002, zp + pd * 0.3, K.pintado([0xd6b98c, 0x8ab4d6, 0xd6b98c, 0xc4a3d6, 0xd6b98c][i]), { rz: Math.PI / 2, seg: 6 }); }  // resistores
      [[-0.2, 0.012], [0.05, 0.018], [0.32, 0.01]].forEach(([f, h], i) => P.cil(0.004 * s + 0.002, 0.004 * s + 0.002, h * s, x0 + f * pw, yc + h * s / 2, zp - pd * 0.25, K.plastico(i === 1 ? 0x1e3a8a : 0x111827, 0.4), { seg: 12 })); // eletrolíticos
      [-0.05, 0.02, 0.09].forEach((f) => P.caixa(0.008, 0.01 * s, 0.008, x0 + f * pw, yc + 0.005 * s, zp + pd * 0.05, lata, { semArred: true }));   // transformadores de FI
      P.caixa(0.018, 0.003, 0.007, x0 + 0.22 * pw, yc + 0.0015, zp + pd * 0.15, preto, { semArred: true });                                       // circuito integrado
      P.cil(0.004, 0.004, pw * 0.55, x0 - pw * 0.05, yc + 0.012 * s, zp - pd * 0.42, K.pintado(0x3f3f46), { rz: Math.PI / 2, seg: 10 });         // ferrite da antena
      P.cil(0.0048, 0.0048, pw * 0.18, x0 - pw * 0.05, yc + 0.012 * s, zp - pd * 0.42, K.metal(0xb45309, 0.4), { rz: Math.PI / 2, seg: 10 });    // bobina
      [-1, 1].forEach((k) => P.caixa(0.003, 0.012 * s - 0.004, 0.004, x0 - pw * 0.05 + k * pw * 0.22, yc + (0.012 * s - 0.004) / 2, zp - pd * 0.42, preto, { semArred: true })); // suportes do bastão
      if (cfg.digital) {   /* rádio-relógio: módulo do mostrador de LED (atrás da janela) e cristal do relógio */
        P.caixa(0.08, Math.max(0.01, H * 0.32), 0.006, x0 - 0.03, yc + Math.max(0.01, H * 0.32) / 2, zf - 0.008, preto, { semArred: true });
        P.cil(0.0025, 0.0025, 0.008, x0 + 0.02, yc + 0.0025, zp, lata, { rz: Math.PI / 2, seg: 8 });
      } else if (dial) {
        /* capacitor variável (tandem) e cordão do dial: tambor no eixo do capacitor, roldana-guia na outra ponta da escala */
        const yd = Math.min(dial[1], y0 + H / 2 - t - 0.02), half = dial[2] / 2, xg = dial[0] - half + 0.012, rT = Math.min(0.014, (y0 + H / 2 - t - yd) - 0.002, yd - yc - 0.02), zc = zf - 0.007;
        const hb = Math.max(0.006, yd - rT - 0.012 - yc); P.caixa(0.022, hb, 0.02, xg, yc + hb / 2, zc - 0.016, metal, { semArred: true });    // corpo do tandem
        P.caixa(0.003, yd - yc - hb, 0.003, xg, yc + hb + (yd - yc - hb) / 2, zc - 0.012, metal, { semArred: true });                          // eixo vertical do tambor
        P.cil(Math.max(0.006, rT), Math.max(0.006, rT), 0.005, xg, yd, zc, K.metal(0xa8a29e, 0.4), { rx: Math.PI / 2, seg: 18 });
        const xr = dial[0] + half - 0.012; P.cil(0.005, 0.005, 0.004, xr, yd, zc, K.plastico(0xf5f5f4, 0.4), { rx: Math.PI / 2, seg: 12 });
        P.caixa(0.0025, yd - yc, 0.0025, xr, (yd + yc) / 2, zc - 0.004, metal, { semArred: true });
        cordao(P, K, xg, Math.max(0.006, rT), xr, 0.005, yd, zc);
      }
    }
    alto.forEach(([x, y, R]) => { R = Math.min(R, (H / 2 - t - 0.004), Math.abs(xi) * 0.95); const fundoMax = (zf - zt) * 0.7; const Rf = Math.min(R, fundoMax / 0.65); altoFalante(P, K, x, y, zf, Rf); });
  }

  function envolver(d, k) {
    const m = d.modelos[k], cfg = CFG[k]; if (!m || !cfg || m._g363) return; const b0 = m.build; m._g363 = true;
    m.build = function (P, c) {
      const dentro = !!(c.obj && c.obj.porDentro363), orig = P.caixa; let cs = null;
      P.caixa = function (w, h, dd, x, y, z, mat, opc) { if (!cs) { cs = [w, h, dd, x, y, z]; if (dentro) mat = c.K.vidro(0x9aa5ad, 0.16); } return orig.call(P, w, h, dd, x, y, z, mat, opc); };
      try { b0.call(this, P, c); } finally { delete P.caixa; if (P.caixa !== orig) P.caixa = orig; }
      if (cs && !c.wf) { try { interior(P, c, cfg, cs, k); } catch (e) { console.warn('[363ª G] interior do rádio', k, e); } }
    };
  }
  let tent = 0;
  (function instalar() {
    const OD = window.ObjDet, d = OD && OD.REG && OD.REG['radio-receptor'];
    if (!d || !d.modelos.mesa_amfm) { if (tent++ < 40) setTimeout(instalar, 400); return; }
    Object.keys(CFG).forEach((k) => envolver(d, k));
    if (d._g363) return; d._g363 = true; const h0 = d.painelExtra, w0 = d.wireExtra;
    d.painelExtra = (obj) => (h0 ? (h0(obj) || '') : '') + '<div class="map-panel-section rad363"><label class="map-panel-field" style="display:flex;gap:6px;align-items:center"><input type="checkbox" class="rad363-dentro"' + (obj.porDentro363 ? ' checked' : '') + '> 🔍 Ver por dentro (gabinete transparente: placa, cordão do dial, alto-falante)</label></div>';
    d.wireExtra = (panel, obj, ctx, salvar) => { if (w0) w0(panel, obj, ctx, salvar); const cb = panel.querySelector('.rad363-dentro'); if (cb) cb.addEventListener('change', () => salvar({ porDentro363: cb.checked })); };
  })();
  window.Radios363G = { CFG, interior };
})();
