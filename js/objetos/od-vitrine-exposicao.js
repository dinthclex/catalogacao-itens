/* =====================================================================================================================
 * js/objetos/od-vitrine-exposicao.js — [265ª rodada, 20/10/2026] VITRINE DE EXPOSIÇÃO (museu do Instituto) — tipo 'vitrine-exposicao'.
 *
 * Medidas do usuário: rodapé (parte de baixo) de 9,5 cm; caixa de baixo de 24,7 cm de altura e 46 cm de profundidade; largura total de
 * 423,7 cm (outra vitrine igual com 224 cm); tábuas de 1,9 cm; 180 cm de vidro entre as caixas; caixa de cima de 58,7 cm — tábua de cima de
 * 6,4 cm, tábua de baixo de 16 cm e, no meio, placas plásticas brancas de 1 m de largura seguras por fora por um perfil de 6 × 6 mm
 * parafusado; atrás das peças, tábuas brancas de 14 cm com 1 cm entre uma e outra (painel canaletado).
 * Pelas fotos (estimado): rodapé preto recuado 3 cm; vidro temperado de 8 mm em portas de correr de ~75 cm (dois trilhos), com os
 * puxadores redondos pretos em cima e embaixo de cada junta; prateleiras de vidro encaixadas nas frestas do canaletado [272ª]; lateral de
 * madeira do lado da parede e de vidro do lado livre (painel: "Lateral esquerda/direita"). As portas de vidro correm (E ou duplo clique).
 * Convenções do ObjDet: frente = +z local, base em y = 0; esticando, as peças acompanham. JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TIPO = 'vitrine-exposicao';
  const VT = { rodape: 0.095, caixa: 0.247, vidro: 1.80, topo: 0.587, tabTopo: 0.064, tabBaixo: 0.16, esp: 0.019, d: 0.46, placa: 1.0, ripa: 0.14, fresta: 0.01, perfil: 0.006 };
  const H0 = VT.rodape + VT.caixa + VT.vidro + VT.topo;
  const PAD = { ladoEsq: 'madeira', ladoDir: 'vidro', prateleiras: 2, larguraPorta: 0.75 };
  const cfg = (o) => Object.assign({}, PAD, (o && o.vitrine) || {});
  /** [272ª/273ª] prateleiras (medidas sem a escala da altura): [{ y (face de baixo do vidro), yf (fresta), segs: [[x0, x1], …] }] */
  function prateleiras(s, W) {
    const e = VT.esp, W2 = W / 2, yC1 = VT.rodape + VT.caixa, yV1 = yC1 + VT.vidro, out = [];
    const nPr = Math.max(0, Math.min(5, Math.round(+s.prateleiras || 0))), nSeg = Math.max(1, Math.round((W - 2 * e) / 1.0)), wS = (W - 2 * e) / nSeg;
    const passo = VT.ripa + VT.fresta, y00 = yC1 + 0.004, frestas = [];
    for (let k = 1; y00 + k * passo <= yV1 - 0.10; k++) frestas.push(y00 + k * passo - VT.fresta);
    const usadas = new Set();
    for (let j = 0; j < nPr && frestas.length; j++) {
      const alvo = yC1 + VT.vidro * (j + 1) / (nPr + 1) + (j % 2 ? -0.06 : 0.04);
      let k = -1; frestas.forEach((f, i) => { if (!usadas.has(i) && (k < 0 || Math.abs(f - alvo) < Math.abs(frestas[k] - alvo))) k = i; }); if (k < 0) break; usadas.add(k);
      const yf = frestas[k], segs = [];
      for (let i = 0; i < nSeg; i++) { const x0 = -W2 + e + i * wS + 0.03; segs.push([x0, x0 + wS * (i % 2 ? 0.55 : 0.7)]); }
      out.push({ yf, y: yf + (VT.fresta - 0.008) / 2, segs });
    }
    return out.sort((a, b) => a.y - b.y);
  }
  /** [273ª] "Na vitrine, deve ser possível colocar objetos nas prateleiras": superfícies de apoio de dentro (coordenadas locais, m) —
   *  o fundo da exposição e o vidro de cada prateleira. O ObjDet (apoios) usa isto no empilhamento e no painel do objeto apoiado. */
  function apoios(obj) {
    const s = cfg(obj), W = +obj.largura || 4.237, H = +obj.altura || H0, D = +obj.profundidade || VT.d, sy = H / H0, sz = D / VT.d, e = VT.esp, D2 = VT.d / 2, yC1 = VT.rodape + VT.caixa;
    const l = [{ k: 'fundo', rotulo: 'Fundo da vitrine (forro azul)', y: (yC1 + 0.004) * sy, x0: -W / 2 + e, x1: W / 2 - e, z0: (-D2 + e) * sz, z1: (D2 - 0.05) * sz }];
    prateleiras(s, W).forEach((pr, i) => pr.segs.forEach(([x0, x1], n) => l.push({ k: 'prat' + (i + 1) + '_' + (n + 1), rotulo: 'Prateleira ' + (i + 1) + ' (vidro ' + (n + 1) + ')', y: (pr.y + 0.008) * sy, x0, x1, z0: (-D2 + 0.018) * sz, z1: (-D2 + 0.30) * sz })));
    return l;
  }
  function construir(P, c) {
    const { K, W, H, D, obj, cor } = c, s = cfg(obj), sy = H / H0, sz = D / VT.d, W2 = W / 2, D2 = VT.d / 2;
    const mad = K.madeira(cor || 0x8a5a2e), madE = K.madeira(0x6e4522), preto = K.plastico(0x111214, 0.6), branco = K.plastico(0xf4f1ea, 0.35), canal = K.plastico(0x7a5a3a, 0.7);
    const placa = K.plastico(0xf1f1ee, 0.18), perfil = K.metal(0xd9d4c8, 0.35), vidro = K.vidro(0xd8eef0, 0.22), pux = K.plastico(0x0d0d0e, 0.5), alu = K.metal(0xc8ccd0, 0.35);
    const B = (x0, x1, y0, y1, z0, z1, mat, o) => { const w = x1 - x0, h = (y1 - y0) * sy, d = (z1 - z0) * sz; if (w > 1e-4 && h > 1e-4 && d > 1e-4) P.caixa(w, h, d, (x0 + x1) / 2, (y0 + y1) / 2 * sy, (z0 + z1) / 2 * sz, mat, Object.assign({ semArred: true }, o || {})); };
    const e = VT.esp, yC0 = VT.rodape, yC1 = yC0 + VT.caixa, yV1 = yC1 + VT.vidro, yT1 = yV1 + VT.topo;
    /* rodapé preto recuado 3 cm */
    B(-W2 + 0.03, W2 - 0.03, 0, yC0, -D2 + 0.01, D2 - 0.03, preto);
    /* caixa de baixo (tábuas de 1,9 cm): frente, tampo, laterais e fundo */
    B(-W2, W2, yC0, yC1, D2 - e, D2, mad, { tinta: true });
    B(-W2, W2, yC1 - e, yC1, -D2, D2 - e, mad, { tinta: true });
    [-1, 1].forEach((k) => B(k < 0 ? -W2 : W2 - e, k < 0 ? -W2 + e : W2, yC0, yC1 - e, -D2, D2 - e, mad, { tinta: true }));
    /* fundo da exposição (forro azul-claro sobre o tampo, em placas) */
    const nB = Math.max(1, Math.round(W / 1.0)); for (let i = 0; i < nB; i++) { const x0 = -W2 + e + i * (W - 2 * e) / nB, x1 = x0 + (W - 2 * e) / nB; B(x0 + 0.004, x1 - 0.004, yC1, yC1 + 0.004, -D2 + e + 0.01, D2 - 0.05, K.plastico(0xc7d9e6, 0.6)); }
    /* painel canaletado atrás: ripas brancas de 14 cm com frestas de 1 cm (o fundo escuro aparece na fresta) */
    B(-W2 + e, W2 - e, yC1, yV1, -D2, -D2 + 0.006, canal);
    for (let y = yC1 + 0.004; y + VT.ripa <= yV1 + 1e-4; y += VT.ripa + VT.fresta) B(-W2 + e, W2 - e, y, y + VT.ripa, -D2 + 0.006, -D2 + 0.018, branco);
    /* laterais da parte de vidro: madeira (lado da parede) ou vidro */
    [[-1, s.ladoEsq], [1, s.ladoDir]].forEach(([k, tipo]) => { const x0 = k < 0 ? -W2 : W2 - (tipo === 'vidro' ? 0.008 : e), x1 = x0 + (tipo === 'vidro' ? 0.008 : e); B(x0, x1, yC1, yV1, -D2, D2 - 0.03, tipo === 'vidro' ? vidro : mad, tipo === 'vidro' ? {} : { tinta: true }); });
    /* caixa de cima: tábua de baixo (16 cm), placas plásticas brancas (1 m) com perfil de 6 × 6 mm parafusado, tábua de cima (6,4 cm) */
    const yP0 = yV1 + VT.tabBaixo, yP1 = yT1 - VT.tabTopo;
    B(-W2, W2, yV1, yP0, D2 - e, D2, mad, { tinta: true }); B(-W2, W2, yP1, yT1, D2 - e, D2, mad, { tinta: true });
    B(-W2, W2, yV1, yV1 + e, -D2, D2 - e, madE); B(-W2, W2, yT1 - e, yT1, -D2, D2 - e, mad, { tinta: true });
    [-1, 1].forEach((k) => B(k < 0 ? -W2 : W2 - e, k < 0 ? -W2 + e : W2, yV1 + e, yT1 - e, -D2, D2 - e, mad, { tinta: true }));
    B(-W2 + e, W2 - e, yV1 + e, yT1 - e, -D2, -D2 + e, madE);
    const nP = Math.max(1, Math.round((W - 2 * e) / VT.placa)), wP = (W - 2 * e) / nP, pf = VT.perfil;
    B(-W2 + e, W2 - e, yP0, yP1, D2 - e + 0.004, D2 - e + 0.008, placa);
    for (let i = 0; i <= nP; i++) { const x = -W2 + e + i * wP; B(x - pf / 2, x + pf / 2, yP0, yP1, D2 - e + 0.008, D2 - e + 0.008 + pf, perfil); }
    [yP0 + pf / 2, yP1 - pf / 2].forEach((y) => B(-W2 + e, W2 - e, y - pf / 2, y + pf / 2, D2 - e + 0.008, D2 - e + 0.008 + pf, perfil));
    for (let i = 0; i < nP; i++) { const x0 = -W2 + e + i * wP; [0.25, 0.75].forEach((f) => [yP0 + pf / 2, yP1 - pf / 2].forEach((y) => P.cil(0.0025, 0.0025, 0.002 * sz, (x0 + wP * f), y * sy, (D2 - e + 0.008 + pf + 0.001) * sz, K.metal(0xb8a46a, 0.3), { rx: Math.PI / 2, seg: 8 }))); }
    /* [272ª] prateleiras de vidro ENCAIXADAS nas frestas de 1 cm entre as ripas brancas do canaletado (sem mãos-francesas): cada placa
     * fica na altura de uma fresta e a borda de trás entra na fresta até o fundo escuro; por baixo, a aba dobrada (gancho) fica escondida
     * atrás da ripa de baixo, como as prateleiras de painel canaletado do mercado. */
    prateleiras(s, W).forEach((pr) => { const yf = pr.yf, y = pr.y; pr.segs.forEach(([x0, x1]) => {
      B(x0, x1, y, y + 0.008, -D2 + 0.007, -D2 + 0.30, vidro);
      B(x0 + 0.02, x1 - 0.02, yf - 0.035, yf, -D2 + 0.0065, -D2 + 0.0095, alu); /* gancho atrás da ripa (no vão do fundo) */
    }); });
    /* portas de vidro de correr (2 trilhos), com os puxadores redondos pretos em cima e embaixo de cada junta; trilhos de alumínio */
    const zF = D2 - 0.022, zT = D2 - 0.040, nPo = Math.max(2, Math.round((W - 2 * e) / Math.max(0.4, +s.larguraPorta || 0.75))), wPo = (W - 2 * e) / nPo;
    [zF, zT].forEach((z) => { B(-W2 + e, W2 - e, yC1, yC1 + 0.012, z - 0.008, z + 0.008, alu); B(-W2 + e, W2 - e, yV1 - 0.016, yV1, z - 0.008, z + 0.008, alu); });
    for (let i = 0; i < nPo; i++) {
      const x0 = -W2 + e + i * wPo, trilho = i % 2 ? zT : zF, sentido = i < nPo / 2 ? 1 : -1;
      P.sub((x0 + wPo / 2), 0, trilho * sz, { movel: { chave: 'porta:' + i, tipo: 'gaveta', curso: [sentido * wPo * 0.9, 0, 0] } }, (Q) => {
        Q.caixa(wPo + (i % 2 ? 0.02 : 0) - 0.004, (VT.vidro - 0.03) * sy, 0.008 * sz, 0, (yC1 + 0.012 + (VT.vidro - 0.03) / 2) * sy, 0, vidro, { semArred: true });
        [-1, 1].forEach((k) => [yC1 + 0.05, yV1 - 0.05].forEach((y) => Q.cil(0.017, 0.017, 0.016 * sz, k * (wPo / 2 - 0.04), y * sy, 0, pux, { rx: Math.PI / 2, seg: 16 })));
      });
    }
  }
  function campoSel(rot, id, v, ops) { return '<label class="map-panel-field"><span>' + rot + '</span><select id="' + id + '">' + ops.map(([k, t]) => '<option value="' + k + '"' + (String(v) === String(k) ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'; }
  const painel = (obj) => {
    const s = cfg(obj), lados = [['madeira', 'Madeira'], ['vidro', 'Vidro']];
    return '<div class="map-panel-section"><div class="map-panel-section-title">🏛️ Vitrine de exposição</div>'
      + campoSel('Lateral esquerda', 'vt-esq', s.ladoEsq, lados) + campoSel('Lateral direita', 'vt-dir', s.ladoDir, lados)
      + '<label class="map-panel-field"><span>Prateleiras de vidro</span><input type="number" id="vt-pr" min="0" max="5" step="1" value="' + s.prateleiras + '"></label>'
      + '<label class="map-panel-field"><span>Largura das portas de vidro (cm)</span><input type="number" id="vt-lp" min="40" max="150" step="1" value="' + Math.round(s.larguraPorta * 100) + '"></label>'
      + '<div style="font-size:11px;opacity:.75">As portas de vidro correm nos trilhos (E ou duplo clique). Rodapé 9,5 cm · caixa 24,7 cm · vidro 180 cm · caixa de cima 58,7 cm; canaletado de 14 + 1 cm.</div></div>';
  };
  const wire = (panel, obj, ctx, salvar) => {
    const up = (p) => salvar({ vitrine: Object.assign(cfg(obj), p) });
    panel.querySelector('#vt-esq')?.addEventListener('change', (e) => up({ ladoEsq: e.target.value }));
    panel.querySelector('#vt-dir')?.addEventListener('change', (e) => up({ ladoDir: e.target.value }));
    panel.querySelector('#vt-pr')?.addEventListener('change', (e) => up({ prateleiras: Math.max(0, Math.min(5, Math.round(+e.target.value) || 0)) }));
    panel.querySelector('#vt-lp')?.addEventListener('change', (e) => up({ larguraPorta: Math.max(0.4, Math.min(1.5, (+e.target.value || 75) / 100)) }));
  };
  const def = { rotulo: 'Vitrine de exposição (museu) — madeira, vidro de correr, canaletado branco', padrao: 'grande', painelExtra: painel, wireExtra: wire, icone: '🏛️', modelos: {
    grande: { rotulo: 'Vitrine de exposição 423,7 cm — caixa de baixo, 180 cm de vidro, caixa de cima com placas brancas', info: '423,7 × 46 × 272,9 cm', w: 4.237, d: VT.d, h: H0, build: construir, apoios },
    menor: { rotulo: 'Vitrine de exposição 224 cm (mesmas medidas, mais curta)', info: '224 × 46 × 272,9 cm', w: 2.24, d: VT.d, h: H0, build: construir, apoios },
  } };
  if (window.OBJECT3D_PROFILES) OBJECT3D_PROFILES[TIPO] = Object.assign({}, OBJECT3D_PROFILES[TIPO] || {}, { color: 0x8a5a2e });   /* cor de catálogo = madeira (o objeto novo não nasce "tingido" de cinza) */
  OD.registrar(TIPO, def);
  try { if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(TIPO, 'mobiliario'); } catch (e) { /* ignora */ }
  window.VitrineExposicao = { VT, H0, cfg };
})();
