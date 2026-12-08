/* =====================================================================================================================
 * js/objetos/vias-materiais.js — [281ª rodada, 23/10/2026] RUA SEM CALÇADA, CALÇADA COMO OBJETO PRÓPRIO E VIAS MULTI-MATERIAL
 *
 * Pedidos: "rua sem calçada"; "calçada como objeto separado, versátil como a Estrada, com meio-fio integrado e multi-material"; "Estrada
 * com multi-material"; "eliminar a Rua se for redundante".
 *  • ESTRADA ('estrada', js/objetos/od-estradas.js): modelo novo "Rua sem calçada (7,6 m)" e, no painel, o MATERIAL DA PISTA (asfalto,
 *    concreto em placas, paralelepípedo, bloquete intertravado, terra batida, cascalho) e o MATERIAL DAS CALÇADAS (os mesmos da Calçada) —
 *    ou "Sem calçadas" em qualquer modelo. As calçadas da estrada passam a ter MEIO-FIO de verdade (guia de concreto com chanfro) na borda da
 *    pista. A sinalização (faixas) continua pintada por cima no concreto, paralelepípedo e bloquete; terra e cascalho ficam sem pintura.
 *  • CALÇADA ('calcada', NOVO): traçado livre como a Estrada (✏️ Desenhar traçado: retas, curvas Bézier, arcos com Shift, circuito fechado,
 *    pontos editáveis), largura, altura do passeio, MEIO-FIO integrado (do lado da rua, do lado de dentro, dos dois ou nenhum) com SARJETA
 *    opcional, e FAIXAS DE MATERIAL lado a lado (multi-material): concreto, cimentado, ladrilho hidráulico, pedra portuguesa, bloquete
 *    intertravado, piso podotátil (direcional/alerta), grama (faixa de serviço/calçada verde) e basalto. Modelos prontos: simples,
 *    acessível (faixa livre + piso tátil + faixa de serviço gramada, NBR 9050), pedra portuguesa, intertravado, ladrilho, calçada verde e basalto.
 *  • A "Rua" da Rua/avenida/cruzamento ('via-urbana') NÃO é redundante: é ela que forma o GRAFO do trânsito (cruzamentos, semáforos, faixas,
 *    pedestres, ônibus, táxi, caminhão de lixo) — por isso continua; a Estrada cobre o traçado livre (curvas, viadutos, túneis).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.Tracado) return;
  const OD = window.ObjDet, TR = window.Tracado;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ruido = (g, w, h, n, f) => { for (let i = 0; i < n; i++) { g.fillStyle = f(); g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 2, 1 + Math.random() * 2); } };

  /* ─────────────────────────── materiais de calçada (tile = metros por repetição da textura) ─────────────────────────── */
  const MATS = {
    concreto: { rot: 'Concreto (placas com juntas)', tile: 1.5, cor: '#b9b6ae', draw: (g, w, h) => { g.fillStyle = '#bdbab2'; g.fillRect(0, 0, w, h); ruido(g, w, h, 5000, () => (Math.random() < 0.5 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.08)')); g.fillStyle = 'rgba(70,70,70,.55)'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h); } },
    cimentado: { rot: 'Cimentado (desempenado)', tile: 1, cor: '#a8a59c', draw: (g, w, h) => { g.fillStyle = '#a9a69d'; g.fillRect(0, 0, w, h); ruido(g, w, h, 7000, () => (Math.random() < 0.5 ? 'rgba(0,0,0,.08)' : 'rgba(255,255,255,.07)')); } },
    ladrilho: { rot: 'Ladrilho hidráulico 20 × 20 cm', tile: 0.4, cor: '#9b4a3a', draw: (g, w, h) => { const n = 2, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const x = i * s, y = j * s; g.fillStyle = '#9b4a3a'; g.fillRect(x, y, s, s); g.fillStyle = '#d6cfc0'; g.beginPath(); g.moveTo(x + s / 2, y + 4); g.lineTo(x + s - 4, y + s / 2); g.lineTo(x + s / 2, y + s - 4); g.lineTo(x + 4, y + s / 2); g.closePath(); g.fill(); g.fillStyle = '#9b4a3a'; g.beginPath(); g.arc(x + s / 2, y + s / 2, s * 0.14, 0, Math.PI * 2); g.fill(); g.strokeStyle = 'rgba(40,30,25,.6)'; g.lineWidth = 2; g.strokeRect(x + 1, y + 1, s - 2, s - 2); } } },
    pedra_portuguesa: { rot: 'Pedra portuguesa (mosaico em ondas)', tile: 2, cor: '#e7e2d6', draw: (g, w, h) => { g.fillStyle = '#ece7db'; g.fillRect(0, 0, w, h); g.fillStyle = '#26272a'; for (let k = 0; k < 2; k++) { g.beginPath(); for (let x = 0; x <= w; x += 4) { const y = h * (0.25 + k * 0.5) + Math.sin(x / w * Math.PI * 2) * h * 0.12; if (x) g.lineTo(x, y - h * 0.06); else g.moveTo(x, y - h * 0.06); } for (let x = w; x >= 0; x -= 4) g.lineTo(x, h * (0.25 + k * 0.5) + Math.sin(x / w * Math.PI * 2) * h * 0.12 + h * 0.06); g.closePath(); g.fill(); } g.strokeStyle = 'rgba(120,115,105,.45)'; g.lineWidth = 1; for (let i = 0; i < 2600; i++) { const x = Math.random() * w, y = Math.random() * h; g.strokeRect(x, y, 6 + Math.random() * 5, 6 + Math.random() * 5); } } },
    intertravado: { rot: 'Bloquete intertravado (paver 20 × 10 cm)', tile: 0.4, cor: '#8a8580', draw: (g, w, h) => { const bw = w / 2, bh = h / 4; for (let r = 0; r < 4; r++) for (let k = -1; k < 3; k++) { const x = k * bw + (r % 2 ? bw / 2 : 0); g.fillStyle = ['#8d8883', '#7f7a75', '#96918b'][(r + k + 3) % 3]; g.fillRect(x + 1.5, r * bh + 1.5, bw - 3, bh - 3); } g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#4b4845'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; } },
    podotatil: { rot: 'Piso podotátil direcional (amarelo)', tile: 0.25, cor: '#eab308', draw: (g, w, h) => { g.fillStyle = '#e2a90b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 4; i++) { g.fillStyle = '#f5c518'; g.fillRect(4, i * h / 4 + h / 16, w - 8, h / 8); g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(4, i * h / 4 + h / 16 + h / 8, w - 8, 2); } g.strokeStyle = 'rgba(0,0,0,.3)'; g.strokeRect(0.5, 0.5, w - 1, h - 1); } },
    alerta: { rot: 'Piso podotátil de alerta (amarelo)', tile: 0.25, cor: '#eab308', draw: (g, w, h) => { g.fillStyle = '#e2a90b'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) { g.fillStyle = '#f5c518'; g.beginPath(); g.arc((i + 0.5) * w / 5, (j + 0.5) * h / 5, w / 16, 0, Math.PI * 2); g.fill(); } } },
    grama: { rot: 'Grama (faixa de serviço / calçada verde)', tile: 1, cor: '#4d7c0f', draw: (g, w, h) => { g.fillStyle = '#4d7c0f'; g.fillRect(0, 0, w, h); ruido(g, w, h, 9000, () => ['rgba(101,163,13,.6)', 'rgba(54,83,20,.6)', 'rgba(132,204,22,.35)'][(Math.random() * 3) | 0]); } },
    basalto: { rot: 'Basalto (placas 40 × 40 cm)', tile: 0.8, cor: '#4b4d50', draw: (g, w, h) => { const s = w / 2; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = ['#4b4d50', '#55575a', '#46484b', '#505256'][i * 2 + j]; g.fillRect(i * s + 2, j * s + 2, s - 4, s - 4); } g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#2b2c2e'; g.fillRect(0, 0, w, h); g.globalCompositeOperation = 'source-over'; ruido(g, w, h, 3000, () => 'rgba(255,255,255,.05)'); } },
  };
  const MEIOFIO = { tile: 1, draw: (g, w, h) => { g.fillStyle = '#c9c6be'; g.fillRect(0, 0, w, h); ruido(g, w, h, 4000, () => (Math.random() < 0.5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.08)')); g.fillStyle = 'rgba(60,60,60,.5)'; g.fillRect(0, 0, 2, h); } };
  const matDe = (K, k) => { const M = MATS[k] || MATS.concreto; return K.textura('calc281_' + (MATS[k] ? k : 'concreto'), M.draw, 256, 256, { roughness: k === 'podotatil' || k === 'alerta' ? 0.6 : 0.92 }); };
  const matMeioFio = (K) => K.textura('meiofio281', MEIOFIO.draw, 256, 256, { roughness: 0.85 });

  /** varredura com UV em METROS (u ao longo do traçado, v ao longo do perfil) ÷ tile — a estampa fica no tamanho real em qualquer largura */
  function varrerUV(T, pts, perfil, tile) {
    const pos = [], idx = [], uv = [], m = perfil.length, acc = [0];
    for (let k = 1; k < m; k++) acc.push(acc[k - 1] + Math.hypot(perfil[k][0] - perfil[k - 1][0], perfil[k][1] - perfil[k - 1][1]));
    pts.forEach((p) => { const nx = -p.tz, nz = p.tx; perfil.forEach(([lo, hh], k) => { pos.push(p.x + nx * lo, p.y + hh, p.z + nz * lo); uv.push(p.s / tile, acc[k] / tile); }); });
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < m - 1; k++) { const a = i * m + k, b = a + 1, c = (i + 1) * m + k, d = c + 1; idx.push(a, c, b, b, c, d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  /**
   * Faixas de calçada de `a` (lado do lote) até `b` (lado do meio-fio), altura h (sobre y0). Regra de orientação do perfil (varredura): andando
   * para −lateral a face olha para CIMA; subindo, olha para +lateral; descendo, para −lateral.
   */
  function faixasCalcada(P, c, pts, a, b, h, faixas, opc) {
    const { T, K } = c, dir = Math.sign(b - a) || 1, y0 = opc.y0 || 0, curb = !!opc.meioFio, wc = curb ? 0.12 : 0, tot = Math.abs(b - a) - wc;
    const soma = faixas.reduce((t, f) => t + Math.max(0.05, +f.w || 0), 0) || 1; let x = a;
    faixas.forEach((f) => { const w = Math.max(0.05, +f.w || 0) / soma * tot, x2 = x + dir * w, M = MATS[f.m] || MATS.concreto, hi = Math.max(x, x2), lo = Math.min(x, x2);
      P.add(varrerUV(T, pts, [[hi, y0 + h], [lo, y0 + h]], M.tile), matDe(K, f.m), 0, 0, 0); x = x2; });
    /* borda do lado do lote: face vertical (olhando para fora) */
    const f0 = faixas[0] ? faixas[0].m : 'concreto';
    if (!opc.semBordaA) P.add(varrerUV(T, pts, dir > 0 ? [[a, y0 + h], [a, y0]] : [[a, y0], [a, y0 + h]], 1), matDe(K, f0 === 'grama' ? 'cimentado' : f0), 0, 0, 0);
    if (curb) {   /* MEIO-FIO (guia 12 cm, chanfro de 2 cm) + sarjeta opcional */
      const mf = matMeioFio(K), ybase = opc.yRua != null ? opc.yRua : y0;
      const perf = dir > 0 ? [[b, ybase], [b, y0 + h - 0.02], [b - 0.02, y0 + h], [b - wc, y0 + h]] : [[b + wc, y0 + h], [b + 0.02, y0 + h], [b, y0 + h - 0.02], [b, ybase]];
      P.add(varrerUV(T, pts, perf, 0.6), mf, 0, 0, 0);
      if (opc.sarjeta) { const s1 = b + dir * 0.3, yS = ybase + 0.006; P.add(varrerUV(T, pts, dir > 0 ? [[s1, yS + 0.012], [b, yS]] : [[b, yS], [s1, yS + 0.012]], 0.6), K.textura('sarjeta281', (g, w, hh) => { g.fillStyle = '#9e9b93'; g.fillRect(0, 0, w, hh); ruido(g, w, hh, 4000, () => 'rgba(0,0,0,.08)'); g.fillStyle = 'rgba(50,50,50,.5)'; g.fillRect(0, 0, 2, hh); }, 128, 128, { roughness: 0.9 }), 0, 0, 0); }
    } else if (!opc.semBordaB) P.add(varrerUV(T, pts, dir > 0 ? [[b, y0], [b, y0 + h]] : [[b, y0 + h], [b, y0]], 1), matDe(K, faixas.length ? faixas[faixas.length - 1].m : 'concreto'), 0, 0, 0);
  }

  /* ─────────────────────────── materiais da PISTA da Estrada ─────────────────────────── */
  const PISTAS = {
    asfalto: { rot: 'Asfalto' },
    concreto: { rot: 'Concreto (placas com juntas)', pinta: true },
    paralelepipedo: { rot: 'Paralelepípedo (granito)', pinta: true },
    bloquete: { rot: 'Bloquete intertravado', pinta: true },
    terra: { rot: 'Terra batida (sem pintura)' },
    cascalho: { rot: 'Cascalho / brita (sem pintura)' },
  };
  function desenharPista(S, mat) {
    return (g, w, h) => {
      const [a, b] = S.pista, larg = b - a, pu = w / 12, pv = h / larg;
      if (mat === 'concreto') { g.fillStyle = '#a9a7a1'; g.fillRect(0, 0, w, h); ruido(g, w, h, 9000, () => (Math.random() < 0.5 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.06)')); g.fillStyle = 'rgba(55,55,55,.6)'; for (let u = 0; u < 12; u += 4) g.fillRect(u * pu, 0, 2, h); for (let v = a + 3.5; v < b - 0.5; v += 3.5) g.fillRect(0, (1 - (v - a) / larg) * h, w, 2); }
      else if (mat === 'paralelepipedo') { g.fillStyle = '#3d3a36'; g.fillRect(0, 0, w, h); const su = 0.15 * pu, sv = 0.11 * pv; for (let y = 0, r = 0; y < h; y += sv, r++) for (let x = (r % 2) * su / 2 - su; x < w; x += su) { const t = 95 + Math.random() * 45 | 0; g.fillStyle = 'rgb(' + t + ',' + (t - 4) + ',' + (t - 10) + ')'; g.fillRect(x + 1.2, y + 1.2, su - 2.4, sv - 2.4); } }
      else if (mat === 'bloquete') { g.fillStyle = '#4b4845'; g.fillRect(0, 0, w, h); const su = 0.2 * pu, sv = 0.1 * pv; for (let y = 0, r = 0; y < h; y += sv, r++) for (let x = (r % 2) * su / 2 - su; x < w; x += su) { g.fillStyle = ['#8d8883', '#7f7a75', '#96918b'][(r + Math.round(x)) % 3 < 0 ? 0 : (r + Math.round(x)) % 3]; g.fillRect(x + 1, y + 1, su - 2, sv - 2); } }
      else if (mat === 'terra') { g.fillStyle = '#8a6a4a'; g.fillRect(0, 0, w, h); ruido(g, w, h, 12000, () => (Math.random() < 0.5 ? 'rgba(110,80,52,.6)' : 'rgba(160,125,90,.5)')); g.fillStyle = 'rgba(80,58,38,.35)'; [a + larg * 0.3, a + larg * 0.42, a + larg * 0.58, a + larg * 0.7].forEach((v) => g.fillRect(0, (1 - (v - a) / larg) * h - pv * 0.15, w, pv * 0.3)); }   /* trilhas das rodas */
      else if (mat === 'cascalho') { g.fillStyle = '#7e7a73'; g.fillRect(0, 0, w, h); for (let i = 0; i < 16000; i++) { const t = 90 + Math.random() * 90 | 0; g.fillStyle = 'rgb(' + t + ',' + (t - 3) + ',' + (t - 8) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 2, 2 + Math.random() * 2); } }
      if (!(PISTAS[mat] || {}).pinta) return;
      const yDe = (o) => (1 - (o - a) / larg) * h, lw = Math.max(3, h * 0.15 / larg);
      (S.linhas || []).forEach((L) => { g.fillStyle = L.cor; const y = yDe(L.o); if (L.duplo) { g.fillRect(0, y - lw * 1.6, w, lw); g.fillRect(0, y + lw * 0.6, w, lw); } else if (L.tracejada) { for (let x = 0; x < w; x += w / 2) g.fillRect(x, y - lw / 2, w / 4, lw); } else g.fillRect(0, y - lw / 2, w, lw); });
      if (S.bordas) { g.fillStyle = '#e5e7eb'; g.fillRect(0, yDe(a + 0.15) - lw / 2, w, lw); g.fillRect(0, yDe(b - 0.15) - lw / 2, w, lw); }
    };
  }

  /* ─────────────────────────── ESTRADA: rua sem calçada + multi-material ─────────────────────────── */
  function ganchoEstrada() {
    const E = window.Estradas, d = OD.REG.estrada; if (!E || !d) { setTimeout(ganchoEstrada, 500); return; } if (d._mat281) return; d._mat281 = true;
    E.SECOES.rua_sem_calcada = { rotulo: 'Rua sem calçada (7,6 m)', W: 7.6, pista: [-3.8, 3.8], faixas: [1.75], vmax: 40 / 3.6, linhas: [{ o: 0, cor: '#facc15', duplo: true }], bordas: true };
    d.modelos.rua_sem_calcada = Object.assign({}, d.modelos.rua, { rotulo: 'Rua sem calçada (7,6 m) — traçado livre com curvas, greide, viadutos e pilares (calçada à parte: objeto Calçada)', d: 9.6 });
    const CALC = 0xb8b2a7;
    const construir = function (P, c) {
      const o = c.obj || {}, S = E.secao(o), mp = PISTAS[o.materialPista] ? o.materialPista : 'asfalto', mc = MATS[o.materialCalcada] ? o.materialCalcada : 'concreto', K0 = c.K, modelo = OD.modeloDe(o);
      let matCalcSentinela = null;
      const K2 = Object.assign({}, K0, {
        textura: (chave, desenhar, w, h, ex) => (String(chave).indexOf('estradaTex_') === 0 && mp !== 'asfalto' && !K0.wf ? K0.textura('estrada281_' + mp + '_' + modelo, desenharPista(S, mp), 1024, 512, { roughness: mp === 'concreto' ? 0.85 : 0.97 }) : K0.textura(chave, desenhar, w, h, ex)),
        pintado: (cor) => { const m = K0.pintado(cor); if (cor === CALC) matCalcSentinela = m; return m; },
      });
      const Pp = Object.create(P); Pp.add = function (geo, mat, x, y, z, opc) { if (matCalcSentinela && mat === matCalcSentinela) return null; return P.add(geo, mat, x, y, z, opc); };   /* calçada antiga (sem meio-fio) sai: a nova vem abaixo */
      const AH = window.AsfaltoHiFi; if (mp !== 'asfalto') window.AsfaltoHiFi = null;
      try { E.construirEstrada(Pp, Object.assign({}, c, { K: K2 })); } finally { window.AsfaltoHiFi = AH; }
      if (S.calcada && !o.semCalcada) {   /* calçadas com meio-fio de verdade, no material escolhido */
        const A = TR.amostrar(o, 1), ob = TR.obraDe ? TR.obraDe(o, A.L) : null, pts = ob ? A.pts.filter((p) => p.s <= ob.asf + 1e-6) : A.pts; if (pts.length < 2) return;
        [-1, 1].forEach((sg) => { const borda = sg > 0 ? S.pista[1] : S.pista[0], lote = sg * S.W / 2; faixasCalcada(P, c, pts, lote, borda, 0.15, [{ m: mc, w: 1 }], { meioFio: true, y0: 0, yRua: 0.03 }); });
      }
    };
    Object.keys(d.modelos).forEach((k) => { d.modelos[k].build = construir; });
    const pe = d.painelExtra, we = d.wireExtra;
    d.painelExtra = (o) => (pe ? pe(o) || '' : '') + '<div class="map-panel-section"><div class="map-panel-section-title">🧱 Materiais da via</div>'
      + '<label class="map-panel-field"><span>Pista</span><select id="est281-pista">' + Object.entries(PISTAS).map(([k, v]) => '<option value="' + k + '"' + ((o.materialPista || 'asfalto') === k ? ' selected' : '') + '>' + v.rot + '</option>').join('') + '</select></label>'
      + (E.secao(o).calcada ? '<label class="map-panel-field"><span>Calçadas</span><select id="est281-calc">' + Object.entries(MATS).map(([k, v]) => '<option value="' + k + '"' + ((o.materialCalcada || 'concreto') === k ? ' selected' : '') + '>' + v.rot + '</option>').join('') + '</select></label>'
        + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="est281-sem"' + (o.semCalcada ? ' checked' : '') + ' style="width:auto"> <span>Sem calçadas (use o objeto Calçada à parte)</span></label>' : '')
      + '</div>';
    d.wireExtra = (p, o, ctx, salvar) => { if (we) we(p, o, ctx, salvar); const a = p.querySelector('#est281-pista'), b = p.querySelector('#est281-calc'), s = p.querySelector('#est281-sem'); if (a) a.addEventListener('change', () => salvar({ materialPista: a.value })); if (b) b.addEventListener('change', () => salvar({ materialCalcada: b.value })); if (s) s.addEventListener('change', () => salvar({ semCalcada: s.checked })); };
  }
  ganchoEstrada();

  /* ─────────────────────────── CALÇADA (objeto próprio, traçado livre) ─────────────────────────── */
  const PRESETS = {
    simples: { rot: 'Calçada de concreto 2,5 m', faixas: [{ m: 'concreto', w: 2.5 }] },
    acessivel: { rot: 'Calçada acessível 3 m — faixa livre + piso tátil + faixa de serviço gramada', faixas: [{ m: 'concreto', w: 1.2 }, { m: 'podotatil', w: 0.25 }, { m: 'concreto', w: 0.8 }, { m: 'grama', w: 0.75 }] },
    pedra_portuguesa: { rot: 'Calçada de pedra portuguesa 3,5 m', faixas: [{ m: 'pedra_portuguesa', w: 3.5 }] },
    intertravado: { rot: 'Calçada de bloquete intertravado 2,5 m', faixas: [{ m: 'intertravado', w: 2.5 }] },
    ladrilho: { rot: 'Calçada de ladrilho hidráulico 2 m', faixas: [{ m: 'ladrilho', w: 2 }] },
    verde: { rot: 'Calçada verde 2,8 m — grama + passeio + grama', faixas: [{ m: 'grama', w: 0.8 }, { m: 'concreto', w: 1.2 }, { m: 'grama', w: 0.8 }] },
    basalto: { rot: 'Calçada de basalto 2,5 m', faixas: [{ m: 'basalto', w: 2.5 }] },
  };
  const cfgCalc = (o) => { const pr = PRESETS[OD.modeloDe(o)] || PRESETS.simples, c = o.calcada281 || {}; return { faixas: Array.isArray(c.faixas) && c.faixas.length ? c.faixas : pr.faixas, altura: c.altura != null ? +c.altura : 0.15, meioFio: c.meioFio || 'fora', sarjeta: c.sarjeta !== false }; };
  const largCalc = (o) => { const c = cfgCalc(o); return c.faixas.reduce((t, f) => t + Math.max(0.05, +f.w || 0), 0) + (c.meioFio === 'ambos' ? 0.24 : c.meioFio === 'nenhum' ? 0 : 0.12); };
  function construirCalcada(P, c) {
    const o = c.obj, cf = cfgCalc(o), W = largCalc(o);
    if (!o.tracado) { const L = Math.max(4, +o.largura || 20); o.tracado = { pts: [[-L / 2, 0, 0], [L / 2, 0, 0]], fechado: false, auto: false, pilares: false }; }   /* calçada não sobe em viaduto sozinha */
    const pts = TR.amostrar(o, 0.5).pts; if (pts.length < 2) return;
    const h = Math.max(0.02, Math.min(0.4, cf.altura)), fora = cf.meioFio === 'fora' || cf.meioFio === 'ambos', dentro = cf.meioFio === 'dentro' || cf.meioFio === 'ambos';
    if (dentro && fora) {   /* meio-fio dos dois lados: as faixas ficam entre as duas guias (metade das larguras para cada função) */
      const meio = 0; faixasCalcada(P, c, pts, meio, W / 2, h, cf.faixas.slice(Math.ceil(cf.faixas.length / 2)).concat(cf.faixas.length === 1 ? cf.faixas : []), { meioFio: true, sarjeta: cf.sarjeta, semBordaA: true });
      faixasCalcada(P, c, pts, meio, -W / 2, h, cf.faixas.slice(0, Math.ceil(cf.faixas.length / 2)).reverse(), { meioFio: true, sarjeta: cf.sarjeta, semBordaA: true });
      return;
    }
    if (dentro) faixasCalcada(P, c, pts, W / 2, -W / 2, h, cf.faixas, { meioFio: true, sarjeta: cf.sarjeta });
    else faixasCalcada(P, c, pts, -W / 2, W / 2, h, cf.faixas, { meioFio: fora, sarjeta: cf.sarjeta });
  }
  function painelCalc(o) {
    const cf = cfgCalc(o);
    return TR.painelHtml(o) + '<div class="map-panel-section calc281"><div class="map-panel-section-title">🚶 Calçada</div>'
      + '<div style="font-size:12px">Largura total: <b>' + largCalc(o).toFixed(2).replace('.', ',') + ' m</b> (faixas + meio-fio)</div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px"><label class="map-panel-field"><span>Altura do passeio (m)</span><input type="number" data-calc-alt min="0.02" max="0.4" step="0.01" value="' + cf.altura + '"></label>'
      + '<label class="map-panel-field"><span>Meio-fio</span><select data-calc-mf>' + [['fora', 'do lado da rua (direito)'], ['dentro', 'do lado de dentro (esquerdo)'], ['ambos', 'dos dois lados'], ['nenhum', 'sem meio-fio']].map(([v, t]) => '<option value="' + v + '"' + (cf.meioFio === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label></div>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-calc-sarj' + (cf.sarjeta ? ' checked' : '') + ' style="width:auto"> <span>Sarjeta de concreto junto ao meio-fio (30 cm)</span></label>'
      + '<div style="font-size:12px;margin-top:4px"><b>Faixas</b> (do lado do lote para o meio-fio):</div>'
      + cf.faixas.map((f, i) => '<div style="display:grid;grid-template-columns:1fr 64px 28px;gap:4px;align-items:center;margin-top:3px"><select data-calc-fm="' + i + '">' + Object.entries(MATS).map(([k, v]) => '<option value="' + k + '"' + (f.m === k ? ' selected' : '') + '>' + v.rot + '</option>').join('') + '</select><input type="number" data-calc-fw="' + i + '" min="0.1" max="10" step="0.05" value="' + (+f.w || 1) + '" title="largura (m)"><button type="button" class="btn btn-sm" data-calc-del="' + i + '" title="Tirar esta faixa"' + (cf.faixas.length < 2 ? ' disabled' : '') + '>✕</button></div>').join('')
      + '<button type="button" class="btn btn-sm" data-calc-add style="margin-top:4px">➕ Faixa</button>'
      + '<div style="font-size:11px;opacity:.75;margin-top:4px">Desenhe o caminho da calçada no painel do traçado (✏️ Desenhar traçado): retas, curvas e arcos (Shift), como a Estrada.</div></div>';
  }
  function ligarCalc(p, o, ctx, salvar) {
    TR.ligarPainel(p, o, salvar);
    const q = (s) => p.querySelector('.calc281 ' + s), cur = () => JSON.parse(JSON.stringify(cfgCalc(o))), up = (patch) => { const c = Object.assign(cur(), patch); o.calcada281 = c; salvar({ calcada281: c }); };
    const al = q('[data-calc-alt]'); if (al) al.addEventListener('change', () => up({ altura: Math.max(0.02, Math.min(0.4, +al.value || 0.15)) }));
    const mf = q('[data-calc-mf]'); if (mf) mf.addEventListener('change', () => up({ meioFio: mf.value }));
    const sj = q('[data-calc-sarj]'); if (sj) sj.addEventListener('change', () => up({ sarjeta: sj.checked }));
    p.querySelectorAll('.calc281 [data-calc-fm]').forEach((el) => el.addEventListener('change', () => { const c = cur(); c.faixas[+el.dataset.calcFm].m = el.value; up({ faixas: c.faixas }); }));
    p.querySelectorAll('.calc281 [data-calc-fw]').forEach((el) => el.addEventListener('change', () => { const c = cur(); c.faixas[+el.dataset.calcFw].w = Math.max(0.1, Math.min(10, +el.value || 1)); up({ faixas: c.faixas }); }));
    p.querySelectorAll('.calc281 [data-calc-del]').forEach((el) => el.addEventListener('click', () => { const c = cur(); c.faixas.splice(+el.dataset.calcDel, 1); up({ faixas: c.faixas }); }));
    const ad = q('[data-calc-add]'); if (ad) ad.addEventListener('click', () => { const c = cur(); c.faixas.push({ m: 'concreto', w: 1 }); up({ faixas: c.faixas }); });
  }
  function draw2DCalc(renderer, ctx, o) {
    const cf = cfgCalc(o), W = largCalc(o), M = MATS[(cf.faixas[0] || {}).m] || MATS.concreto, z = renderer.view.zoom;
    TR.desenharBanda2D(renderer, ctx, o, W, M.cor, (pts) => {
      const linha = (off, cor, lw) => { ctx.beginPath(); pts.forEach((p, i) => { const x = (p.x - p.tz * off) * z, y = (p.z + p.tx * off) * z; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }); ctx.strokeStyle = cor; ctx.lineWidth = lw; ctx.stroke(); };
      let x = -W / 2 + (cf.meioFio === 'dentro' || cf.meioFio === 'ambos' ? 0.12 : 0); const tot = cf.faixas.reduce((t, f) => t + Math.max(0.05, +f.w || 0), 0);
      cf.faixas.forEach((f, i) => { const w = Math.max(0.05, +f.w || 0); if (i && f.m !== cf.faixas[i - 1].m) linha(x, 'rgba(0,0,0,.25)', 1); if (f.m !== (cf.faixas[0] || {}).m) { const m2 = MATS[f.m] || MATS.concreto; ctx.globalAlpha = 0.85; ctx.beginPath(); pts.forEach((p, k) => { const xx = (p.x - p.tz * (x + w / 2)) * z, yy = (p.z + p.tx * (x + w / 2)) * z; if (k) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); }); ctx.strokeStyle = m2.cor; ctx.lineWidth = Math.max(1, w * z); ctx.stroke(); ctx.globalAlpha = 1; } x += w; void tot; });
      if (cf.meioFio === 'fora' || cf.meioFio === 'ambos') linha(W / 2 - 0.06, '#e5e7eb', Math.max(1.5, 0.12 * z));
      if (cf.meioFio === 'dentro' || cf.meioFio === 'ambos') linha(-W / 2 + 0.06, '#e5e7eb', Math.max(1.5, 0.12 * z));
    });
  }
  const ICONE = '<path d="M3 20c4-5 8-9 18-14"/><path d="M6 21c4-5 8-8 15-12"/><path d="M8 17l2 2M12 14l2 2M16 11l2 2"/>';
  if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('calcada', { rotulo: 'Calçada em traçado livre (meio-fio, multi-material)', categoria: 'cidade', especial: true, perfil: { w: 20, d: 3, h: 0.2, y0: 0, color: 0xb9b6ae }, icone: ICONE, build: () => true });
  if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('calcada', 'cidade');
  const modelos = {}; Object.entries(PRESETS).forEach(([k, s]) => { modelos[k] = { rotulo: s.rot + ' — traçado livre, meio-fio integrado', info: 'Desenhe o caminho (✏️ Desenhar traçado); faixas de material, altura, meio-fio e sarjeta no painel.', w: 20, d: s.faixas.reduce((t, f) => t + f.w, 0) + 0.12, h: 0.2, build: construirCalcada, colisores: () => [] }; });
  OD.registrar('calcada', { rotulo: 'Calçada (traçado livre)', padrao: 'simples', naoApoio: true, semEmpilhar: true, painelExtra: painelCalc, wireExtra: ligarCalc, modelos });
  if (window.ObjectTypes && ObjectTypes.register) ObjectTypes.register('calcada', Object.assign({}, ObjectTypes.get('calcada') || {}, { semCaixa2D: true, matchesDraw2D: (o) => o.tipo === 'calcada', draw2D: draw2DCalc }));
  window.ViasMateriais281 = { MATS, PISTAS, faixasCalcada, varrerUV, construirCalcada, cfgCalc, largCalc, PRESETS };
})();
