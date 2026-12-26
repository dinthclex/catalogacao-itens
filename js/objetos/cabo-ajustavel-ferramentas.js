/* =====================================================================================================================
 * js/objetos/cabo-ajustavel-ferramentas.js — [296ª rodada, 27/10/2026] CABO AJUSTÁVEL: VASSOURA, RODO, PÁ DE LIXO E PAZINHA DE JARDIM
 *
 * Pedido (verbatim): "-o cabo do rodo, vassoura e pazinha devem poder ser alterados (comprimento etc)."
 *
 * O que dá para mudar (painel do objeto › seção "🪵 Cabo"), gravado em obj.cabo = { comp, diam, mat, cor, ponta, grip }:
 *   • Comprimento (cm) — cabos comerciais: vassoura/rodo 1,20 m (há 0,80 a 1,60 m; telescópicos até 2,2 m), pá de lixo longa 0,75 m,
 *     pazinha 12 cm (cabo do transplantador) — a altura/profundidade do objeto acompanha (a seção Forma é atualizada);
 *   • Diâmetro (mm) — padrão de rosca italiana 22–24 mm (vassoura, rodo), cabo de pazinha 28–32 mm;
 *   • Material — de fábrica, madeira (eucalipto/pinus), bambu, alumínio, aço pintado, inox, plástico (PP), fibra de vidro;
 *   • Cor própria (opcional) — senão, a cor típica do material (ou a do modelo, se for o mesmo material);
 *   • Ponta — tampa simples, tampa com gancho/furo para pendurar, ou sem ponteira;
 *   • Empunhadura emborrachada — luva de borracha na parte de cima (na pazinha, no cabo inteiro).
 * Construtores: vassoura, rodo e pá de lixo são refeitos aqui com o cabo como parâmetro (mesmas peças do od-casa-mobilia.js); a pazinha de
 * jardim e o rodo com pano de chão reaproveitam o construtor original trocando só a chamada do cabo (P.cil) por um cabo parametrizado.
 * JavaScript global puro; funciona em file:///. Sem dependências novas.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const OD = window.ObjDet; if (!OD || !OD.REG) return;
  const REG = OD.REG;

  /* materiais do cabo: cor típica + construtor do kit (K) */
  const MATS = {
    madeira: { rotulo: 'Madeira (eucalipto)', cor: 0xc9a46b, f: (K, c) => K.madeira(c) },
    bambu: { rotulo: 'Bambu', cor: 0xd8c27a, f: (K, c) => K.madeira(c, 'bambu') },
    aluminio: { rotulo: 'Alumínio', cor: 0xd8dadc, f: (K, c) => K.metal(c, 0.32) },
    aco: { rotulo: 'Aço pintado (eletrostático)', cor: 0x1e5aa8, f: (K, c) => K.pintado(c) },
    inox: { rotulo: 'Aço inox', cor: 0xc9ced3, f: (K, c) => K.metal(c, 0.22) },
    plastico: { rotulo: 'Plástico (polipropileno)', cor: 0x2e7d32, f: (K, c) => K.plastico(c, 0.4) },
    fibra: { rotulo: 'Fibra de vidro', cor: 0xf2c94c, f: (K, c) => K.plastico(c, 0.22) },
  };
  const PONTAS = { tampa: 'Tampa simples', gancho: 'Tampa com gancho (pendurar)', furo: 'Furo para pendurar (sem tampa)', sem: 'Sem ponteira' };

  /* cabo de fábrica de cada modelo (comprimento e diâmetro em metros) e limites do comprimento */
  const DEF = {
    'vassoura:pelo': { comp: 1.2, diam: 0.023, mat: 'plastico', cor: 0x2e7d32, ponta: 'gancho', corPonta: 0x111111, min: 0.4, max: 2.2 },
    'vassoura:piacava': { comp: 1.2, diam: 0.023, mat: 'madeira', cor: 0x9c6b3e, ponta: 'tampa', corPonta: 0x111111, min: 0.4, max: 2.2 },
    'rodo:r40': { comp: 1.2, diam: 0.022, mat: 'aluminio', cor: 0xd8dadc, ponta: 'tampa', corPonta: 0xd32f2f, min: 0.4, max: 2.2 },
    'rodo:r60': { comp: 1.2, diam: 0.022, mat: 'aluminio', cor: 0xd8dadc, ponta: 'tampa', corPonta: 0xd32f2f, min: 0.4, max: 2.2 },
    'pa-lixo:longa': { comp: 0.75, diam: 0.022, mat: 'aluminio', cor: 0xc0c4c8, ponta: 'tampa', corPonta: null, min: 0.3, max: 1.4 },
    'pa-lixo:curta': { comp: 0.14, diam: 0.028, mat: 'plastico', cor: null, ponta: 'furo', corPonta: null, min: 0.06, max: 0.4 },
    'pazinha-jardim:estreita': { comp: 0.12, diam: 0.032, mat: 'madeira', cor: 0xb07a45, ponta: 'sem', min: 0.06, max: 0.6 },
    'pazinha-jardim:larga': { comp: 0.12, diam: 0.032, mat: 'plastico', cor: 0x2e8b3e, ponta: 'sem', min: 0.06, max: 0.6 },
    'pazinha-jardim:garfo': { comp: 0.12, diam: 0.032, mat: 'madeira', cor: 0xb07a45, ponta: 'sem', min: 0.06, max: 0.6 },
    'pano-chao:rodo': { comp: 1.2, diam: 0.024, mat: 'madeira', cor: 0xc9a46b, ponta: 'sem', min: 0.4, max: 2.2 },
  };
  const modeloDe = (obj, tipo) => { try { return OD.modeloDe(obj); } catch (e) { return (obj && obj.modelo) || (REG[tipo] && REG[tipo].padrao); } };
  const defDe = (obj) => obj && DEF[obj.tipo + ':' + modeloDe(obj, obj.tipo)];
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));
  /** cabo efetivo do objeto (o de fábrica + o que a pessoa mudou) */
  function caboDe(obj, d) {
    d = d || defDe(obj) || DEF['vassoura:pelo']; const u = (obj && obj.cabo) || {};
    const comp = lim(Number.isFinite(+u.comp) && +u.comp > 0 ? +u.comp : d.comp, d.min, d.max);
    const diam = lim(Number.isFinite(+u.diam) && +u.diam > 0 ? +u.diam : d.diam, 0.012, 0.045);
    const mat = MATS[u.mat] ? u.mat : d.mat, ponta = PONTAS[u.ponta] ? u.ponta : d.ponta;
    return { comp, diam, mat, ponta, cor: u.cor || null, grip: !!u.grip, d };
  }
  function matCabo(K, cb, corModelo) {
    const M = MATS[cb.mat] || MATS.madeira;
    const cor = cb.cor ? K.hex(cb.cor, M.cor) : (cb.mat === cb.d.mat && (corModelo != null || cb.d.cor != null) ? (corModelo != null ? corModelo : cb.d.cor) : M.cor);
    return M.f(K, cor);
  }
  /* cabo vertical (eixo y) da base y0 até y0 + comp, com ponteira e empunhadura */
  function caboVertical(P, c, cb, x, y0, z, corModelo) {
    const { K } = c, r = cb.diam / 2, L = cb.comp, m = matCabo(K, cb, corModelo);
    P.cil(r, r, L, x, y0 + L / 2, z, m, { seg: 14 });
    P.cil(r + 0.0012, r + 0.0012, 0.012, x, y0 + 0.006, z, K.plastico(0x222222, 0.6), { seg: 14 });   /* luva da rosca na base */
    if (cb.grip) { const gL = Math.min(0.25, L * 0.3); P.cil(r + 0.0022, r + 0.0022, gL, x, y0 + L - 0.02 - gL / 2, z, K.borracha(0x1f2937), { seg: 14 }); for (let i = 1; i < 6; i++) P.toro(r + 0.0022, 0.0009, x, y0 + L - 0.02 - gL * i / 6, z, K.borracha(0x111827), { rx: Math.PI / 2, seg: 16, segT: 5 }); }
    ponteira(P, c, cb, x, y0 + L, z, r);
  }
  function ponteira(P, c, cb, x, yTopo, z, r) {
    const { K } = c, corP = cb.d.corPonta != null ? cb.d.corPonta : 0x111111, mp = K.plastico(corP, 0.45);
    if (cb.ponta === 'sem') return;
    if (cb.ponta === 'furo') { P.toro(r * 0.45, r * 0.18, x, yTopo - r * 1.4, z, K.plastico(0x0b0b0b, 0.8), { seg: 14, segT: 5 }); return; }
    P.cil(r + 0.0015, r + 0.0015, 0.02, x, yTopo, z, mp, { seg: 14 }); P.esfera(r + 0.0015, x, yTopo + 0.01, z, mp, { seg: 14, segV: 6, thetaL: Math.PI / 2 });
    if (cb.ponta === 'gancho') P.toro(0.011, 0.0028, x, yTopo + 0.01 + r + 0.009, z, mp, { seg: 18, segT: 6 });   /* argola para pendurar */
  }

  /* ─────────── construtores refeitos com o cabo como parâmetro (mesmas peças do od-casa-mobilia.js) ─────────── */
  function vassoura(P, c, s) {
    const { K } = c, cb = caboDe(c.obj, DEF['vassoura:' + s.mod]);
    caboVertical(P, c, cb, 0, 0.12, 0, s.caboCor);
    P.caixa(0.3, 0.04, 0.045, 0, 0.11, 0, K.plastico(s.baseCor || 0x2e7d32, 0.4), { r: 0.01 });
    const cer = s.piacava ? K.tecido(0x8b5e2b) : K.plastico(0xf2c94c, 0.8);
    for (let i = 0; i < 15; i++) for (let j = 0; j < 3; j++) P.caixa(0.016, 0.1, 0.01, -0.13 + i * 0.0185, 0.045, -0.013 + j * 0.013, cer, { rz: (i - 7) * 0.012 });
  }
  function rodo(P, c, s) {
    const { K } = c, cb = caboDe(c.obj, DEF['rodo:' + s.mod]);
    caboVertical(P, c, cb, 0, 0.06, 0, null);
    P.caixa(s.w, 0.04, 0.03, 0, 0.05, 0, K.plastico(0xd32f2f, 0.4), { r: 0.006 }); P.caixa(s.w - 0.004, 0.035, 0.006, 0, 0.0175, 0, K.borracha(0x111111));
  }
  function pa(P, c, s) {
    const { K } = c, cor = s.cor || 0x1e5aa8, pl = K.plastico(cor, 0.45);
    if (s.longo) {
      const cb = caboDe(c.obj, DEF['pa-lixo:longa']), L = cb.comp, r = cb.diam / 2;
      P.cil(r, r, L, 0, 0.12 + L / 2, -0.02, matCabo(K, cb, null), { seg: 12 });
      if (cb.grip) P.cil(r + 0.0022, r + 0.0022, Math.min(0.2, L * 0.3), 0, 0.12 + L - 0.02 - Math.min(0.2, L * 0.3) / 2, -0.02, K.borracha(0x1f2937), { seg: 12 });
      if (cb.ponta !== 'sem') P.caixa(0.04, 0.03, 0.03, 0, 0.12 + L + 0.01, -0.02, pl, { r: 0.008 });   /* punho (tampa) */
      if (cb.ponta === 'gancho' || cb.ponta === 'furo') P.toro(0.008, 0.0025, 0, 0.12 + L + 0.034, -0.02, pl, { seg: 16, segT: 5 });
      P.caixa(0.27, 0.005, 0.2, 0, 0.0025, 0.08, pl); [-1, 1].forEach((k) => P.caixa(0.005, 0.12, 0.2, k * 0.133, 0.06, 0.08, pl)); P.caixa(0.27, 0.12, 0.005, 0, 0.06, -0.02, pl);
      P.sub(0, 0.12, -0.02, { movel: { chave: 'tampa', tipo: 'porta', eixo: 'x', angulo: 1.2, rotulos: ['abrir a tampa basculante', 'fechar a tampa basculante'] } }, (Q) => Q.caixa(0.27, 0.005, 0.2, 0, 0, 0.1, pl));
    } else {
      const cb = caboDe(c.obj, DEF['pa-lixo:curta']), L = cb.comp, dm = cb.diam;
      P.caixa(0.24, 0.004, 0.2, 0, 0.002, 0.03, pl, { rx: 0.05 }); [-1, 1].forEach((k) => P.caixa(0.004, 0.04, 0.2, k * 0.118, 0.02, 0.03, pl)); P.caixa(0.24, 0.05, 0.005, 0, 0.025, -0.07, pl);
      /* cabo curto: inclinado 0,15 rad, nasce na parede de trás (z = −0,07) */
      const cz = -0.07 - L / 2 * Math.cos(0.15), cy = 0.035 + L / 2 * Math.sin(0.15) - 0.01, mc = cb.mat === 'plastico' && !cb.cor ? pl : matCabo(K, cb, cor);
      P.caixa(dm * 1.07, dm * 0.9, L, 0, cy, cz, mc, { r: Math.min(0.008, dm * 0.3), rx: 0.15 });   /* [378ª] a ponta sobe (o sinal estava trocado: a peça descia e o furo ficava no ar) */
      if (cb.grip) P.caixa(dm * 1.07 + 0.003, dm * 0.9 + 0.003, L * 0.6, 0, cy + L * 0.2 * Math.sin(0.15), cz - L * 0.2 * Math.cos(0.15), K.borracha(0x1f2937), { r: Math.min(0.008, dm * 0.3), rx: 0.15 });
      if (cb.ponta === 'furo' || cb.ponta === 'gancho') P.toro(dm * 0.22, dm * 0.07, 0, cy + (L / 2 - dm * 0.5) * Math.sin(0.15) + dm * 0.46, cz - (L / 2 - dm * 0.5) * Math.cos(0.15), K.plastico(0x0b0b0b, 0.8), { rx: Math.PI / 2 + 0.15, seg: 14, segT: 5 });
    }
  }

  /* ─────────── construtores originais com o cabo trocado (pazinha de jardim, rodo com pano) ─────────── */
  /** roda build0 trocando a 1ª chamada P.cil que bate com (rt, rb, h) pelo desenho de fn(args) */
  function trocarCil(P, c, build0, alvo, fn) {
    const c0 = P.cil; let feito = false;
    P.cil = function (rt, rb, h, x, y, z, mat, opc) {
      if (!feito && Math.abs(rt - alvo[0]) < 1e-6 && Math.abs(rb - alvo[1]) < 1e-6 && Math.abs(h - alvo[2]) < 1e-6) { feito = true; return fn.call(this, c0, [rt, rb, h, x, y, z, mat, opc]); }
      return c0.apply(this, arguments);
    };
    try { return build0(P, c); } finally { if (Object.prototype.hasOwnProperty.call(P, 'cil')) delete P.cil; if (P.cil !== c0) P.cil = c0; }
  }
  function pazinhaComCabo(build0, mod) {
    return function (P, c) {
      const cb = caboDe(c.obj, DEF['pazinha-jardim:' + mod]);
      return trocarCil(P, c, build0, [0.016, 0.014, 0.12], function (cil, a) {
        const { K } = c, L = cb.comp, r = cb.diam / 2, mat = cb.mat === cb.d.mat && !cb.cor ? a[6] : matCabo(K, cb, null);
        /* cabo ao longo de +z: começa na virola (z ≈ 0,01) e cresce para trás; afina 12 % na ponta como o original */
        const out = cil.call(this, r, r * 0.875, L, 0, 0.016, 0.01 + L / 2, mat, { rx: Math.PI / 2, seg: 14 });
        if (cb.grip) cil.call(this, r + 0.0018, r * 0.875 + 0.0018, L * 0.85, 0, 0.016, 0.01 + L * 0.55, K.borracha(0x1f2937), { rx: Math.PI / 2, seg: 14 });
        if (cb.ponta === 'furo' || cb.ponta === 'gancho') this.toro(r * 0.38, r * 0.12, 0, 0.016, 0.01 + L - r * 1.2, K.plastico(0x0b0b0b, 0.8), { ry: Math.PI / 2, seg: 14, segT: 5 });
        else if (cb.ponta === 'tampa') this.esfera(r * 0.9, 0, 0.016, 0.01 + L, mat, { rx: Math.PI / 2, seg: 14, segV: 6, thetaL: Math.PI / 2 });
        return out;
      });
    };
  }
  const TH = 0.25, Y_BASE = 0.62 - 0.6 * Math.cos(TH), Z_BASE = -0.05 + 0.6 * Math.sin(TH);   /* ponta de baixo do cabo do rodo com pano */
  function panoRodoComCabo(build0) {
    return function (P, c) {
      const cb = caboDe(c.obj, DEF['pano-chao:rodo']);
      return trocarCil(P, c, build0, [0.012, 0.012, 1.2], function (cil, a) {
        const { K } = c, L = cb.comp, r = cb.diam / 2, mat = cb.mat === cb.d.mat && !cb.cor ? a[6] : matCabo(K, cb, null);
        const yc = Y_BASE + L / 2 * Math.cos(TH), zc = Z_BASE - L / 2 * Math.sin(TH);
        const out = cil.call(this, r, r, L, 0, yc, zc, mat, { rx: -TH, seg: 12 });
        const yT = Y_BASE + L * Math.cos(TH), zT = Z_BASE - L * Math.sin(TH);
        if (cb.grip) { const gL = Math.min(0.25, L * 0.3), t = L - 0.02 - gL / 2; cil.call(this, r + 0.0022, r + 0.0022, gL, 0, Y_BASE + t * Math.cos(TH), Z_BASE - t * Math.sin(TH), K.borracha(0x1f2937), { rx: -TH, seg: 12 }); }
        if (cb.ponta === 'tampa' || cb.ponta === 'gancho') { cil.call(this, r + 0.0015, r + 0.0015, 0.02, 0, yT, zT, K.plastico(0x111111, 0.45), { rx: -TH, seg: 12 }); if (cb.ponta === 'gancho') this.toro(0.011, 0.0028, 0, yT + 0.022 * Math.cos(TH) + 0.009, zT - 0.022 * Math.sin(TH), K.plastico(0x111111, 0.45), { rx: -TH, seg: 18, segT: 6 }); }
        return out;
      });
    };
  }

  /* ─────────── medidas do modelo que acompanham o cabo (altura ou profundidade) ─────────── */
  const MEDIDAS = {
    'vassoura': (cb) => ({ h: 0.14 + cb.comp + (cb.ponta === 'gancho' ? 0.03 : 0) }),
    'rodo': (cb) => ({ h: 0.09 + cb.comp + (cb.ponta === 'gancho' ? 0.03 : 0) }),
    'pa-lixo:longa': (cb) => ({ h: 0.15 + cb.comp }),
    'pa-lixo:curta': (cb) => ({ d: 0.32 + (cb.comp - 0.14) * Math.cos(0.15) }),
    'pazinha-jardim': (cb) => ({ d: 0.31 + (cb.comp - 0.12) }),
    'pano-chao:rodo': (cb) => ({ h: 1.3 + (cb.comp - 1.2) * Math.cos(TH), d: 0.4 + Math.max(0, (cb.comp - 1.2) * Math.sin(TH)) }),
  };
  const medFn = (tipo, mod) => MEDIDAS[tipo + ':' + mod] || MEDIDAS[tipo];

  /* ─────────── painel "🪵 Cabo" ─────────── */
  const hexStr = (n) => '#' + (n >>> 0).toString(16).padStart(6, '0').slice(-6);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  function painelCabo(obj) {
    const d = defDe(obj); if (!d) return '';
    const cb = caboDe(obj, d), M = MATS[cb.mat] || MATS.madeira, corAtual = cb.cor || hexStr(cb.mat === d.mat && d.cor != null ? d.cor : M.cor);
    const row = 'class="map-panel-field" style="flex-direction:row;align-items:center;gap:6px"';
    return '<div class="map-panel-section od-sec od-cabo"><div class="map-panel-section-title">🪵 Cabo</div>'
      + '<label class="map-panel-field" title="De fábrica: ' + Math.round(d.comp * 100) + ' cm. Limites: ' + Math.round(d.min * 100) + ' a ' + Math.round(d.max * 100) + ' cm. A altura/profundidade do objeto acompanha."><span>Comprimento (cm)</span><input type="number" id="cabo-comp" min="' + Math.round(d.min * 100) + '" max="' + Math.round(d.max * 100) + '" step="1" value="' + Math.round(cb.comp * 1000) / 10 + '"></label>'
      + '<label class="map-panel-field" title="De fábrica: ' + Math.round(d.diam * 1000) + ' mm (12 a 45 mm)"><span>Diâmetro (mm)</span><input type="number" id="cabo-diam" min="12" max="45" step="0.5" value="' + Math.round(cb.diam * 10000) / 10 + '"></label>'
      + '<label class="map-panel-field"><span>Material</span><select id="cabo-mat">' + Object.keys(MATS).map((k) => '<option value="' + k + '"' + (k === cb.mat ? ' selected' : '') + '>' + esc(MATS[k].rotulo) + (k === d.mat ? ' (de fábrica)' : '') + '</option>').join('') + '</select></label>'
      + '<label ' + row + ' title="Desmarcado: a cor típica do material (ou a do modelo, se for o material de fábrica)"><input type="checkbox" id="cabo-cor-on"' + (cb.cor ? ' checked' : '') + ' style="width:auto"><span style="flex:1">Cor própria</span><input type="color" id="cabo-cor" value="' + esc(corAtual) + '"' + (cb.cor ? '' : ' disabled') + '></label>'
      + '<label class="map-panel-field"><span>Ponta</span><select id="cabo-ponta">' + Object.keys(PONTAS).map((k) => '<option value="' + k + '"' + (k === cb.ponta ? ' selected' : '') + '>' + PONTAS[k] + (k === d.ponta ? ' (de fábrica)' : '') + '</option>').join('') + '</select></label>'
      + '<label ' + row + '><input type="checkbox" id="cabo-grip"' + (cb.grip ? ' checked' : '') + ' style="width:auto"><span>Empunhadura emborrachada</span></label>'
      + '<button type="button" id="cabo-fabrica" class="btn btn-sm" style="margin-top:4px">↺ Cabo de fábrica</button></div>';
  }
  function ligarCabo(panel, obj, ctx, salvar) {
    const d = defDe(obj); if (!d) return;
    const q = (id) => panel.querySelector('#' + id);
    const gravar = (novo) => {
      const tipo = obj.tipo, mod = modeloDe(obj, tipo), f = medFn(tipo, mod), m0 = REG[tipo] && REG[tipo].modelos[mod];
      const antes = f ? f(caboDe(obj, d)) : {}, patch = { cabo: novo };
      const depois = f ? f(caboDe({ tipo, modelo: obj.modelo, cabo: novo }, d)) : {};
      /* a medida do objeto acompanha a diferença do cabo (vale também para medidas personalizadas) */
      if (depois.h != null) patch.altura = Math.max(0.01, Math.round(((+obj.altura || (m0 && m0.h) || antes.h) + depois.h - antes.h) * 10000) / 10000);
      if (depois.d != null) patch.profundidade = Math.max(0.01, Math.round(((+obj.profundidade || (m0 && m0.d) || antes.d) + depois.d - antes.d) * 10000) / 10000);
      obj.cabo = novo; salvar(patch);
    };
    const atual = () => Object.assign({}, obj.cabo || {});
    const num = (el) => { const v = parseFloat(String(el.value).replace(',', '.')); return Number.isFinite(v) ? v : NaN; };
    const comp = q('cabo-comp'), diam = q('cabo-diam'), mat = q('cabo-mat'), corOn = q('cabo-cor-on'), cor = q('cabo-cor'), ponta = q('cabo-ponta'), grip = q('cabo-grip'), fab = q('cabo-fabrica');
    if (comp) comp.addEventListener('change', () => { const v = num(comp); if (!(v > 0)) return; const c = atual(); c.comp = lim(v / 100, d.min, d.max); comp.value = Math.round(c.comp * 1000) / 10; gravar(c); });
    if (diam) diam.addEventListener('change', () => { const v = num(diam); if (!(v > 0)) return; const c = atual(); c.diam = lim(v / 1000, 0.012, 0.045); diam.value = Math.round(c.diam * 10000) / 10; gravar(c); });
    if (mat) mat.addEventListener('change', () => { const c = atual(); c.mat = mat.value; if (!c.cor && cor) { const M = MATS[c.mat]; cor.value = hexStr(c.mat === d.mat && d.cor != null ? d.cor : M.cor); } gravar(c); });
    if (corOn) corOn.addEventListener('change', () => { const c = atual(); if (cor) cor.disabled = !corOn.checked; if (corOn.checked) c.cor = cor ? cor.value : '#888888'; else delete c.cor; gravar(c); });
    if (cor) cor.addEventListener('change', () => { if (corOn && !corOn.checked) return; const c = atual(); c.cor = cor.value; gravar(c); });
    if (ponta) ponta.addEventListener('change', () => { const c = atual(); c.ponta = ponta.value; gravar(c); });
    if (grip) grip.addEventListener('change', () => { const c = atual(); c.grip = grip.checked; gravar(c); });
    if (fab) fab.addEventListener('click', () => {
      gravar({});
      setTimeout(() => { if (!panel.isConnected || !ctx || typeof ctx._openObjectPanel !== 'function') return; const st = panel.scrollTop; Promise.resolve(ctx._openObjectPanel(((ctx._map && ctx._map.objects) || []).find((o) => o.id === obj.id) || obj, ctx._engine ? { modoVer3D: true } : undefined)).then((p) => { if (p) p.scrollTop = st; }).catch(() => {}); }, 0);
    });
  }

  /* ─────────── instalação nos tipos ─────────── */
  function instalar(tipo, construtores) {
    const def = REG[tipo]; if (!def || def._cabo296) return; def._cabo296 = true;
    Object.keys(construtores).forEach((mod) => {
      const md = def.modelos[mod]; if (!md) return;
      const b0 = md.build, novo = construtores[mod](b0);
      md.build = function (P, c) { if (c && c.g && c.obj) c.g.userData.objRef = c.obj; return novo.call(this, P, c); };   /* mantém o objRef do [280ª] */
      md.build._ref280 = true;
      const f = medFn(tipo, mod), m0 = { w: md.w, d: md.d, h: md.h }, d0 = DEF[tipo + ':' + mod];
      if (f) { const base = f(caboDe({ tipo, modelo: mod }, d0)), mp0 = md.medidasPara; md.medidasPara = function (obj) { const r = Object.assign({}, mp0 ? mp0.call(this, obj) || {} : {}), cur = f(caboDe(Object.assign({}, obj || {}, { tipo, modelo: mod }), d0)); if (cur.h != null) r.h = Math.round((m0.h + cur.h - base.h) * 10000) / 10000; if (cur.d != null) r.d = Math.round((m0.d + cur.d - base.d) * 10000) / 10000; return r; }; }
    });
    const h0 = def.painelExtra, w0 = def.wireExtra;
    def.painelExtra = (obj) => (h0 ? (h0(obj) || '') : '') + painelCabo(obj);
    def.wireExtra = (panel, obj, ctx, salvar) => { if (w0) w0(panel, obj, ctx, salvar); ligarCabo(panel, obj, ctx, salvar); };
  }
  function instalarTodos() {
    instalar('vassoura', { pelo: () => (P, c) => vassoura(P, c, { mod: 'pelo' }), piacava: () => (P, c) => vassoura(P, c, { mod: 'piacava', piacava: true, caboCor: 0x9c6b3e, baseCor: 0x9c6b3e }) });
    instalar('rodo', { r40: () => (P, c) => rodo(P, c, { mod: 'r40', w: 0.4 }), r60: () => (P, c) => rodo(P, c, { mod: 'r60', w: 0.6 }) });
    instalar('pa-lixo', { curta: () => (P, c) => pa(P, c, {}), longa: () => (P, c) => pa(P, c, { longo: true }) });
    instalar('pazinha-jardim', { estreita: (b0) => pazinhaComCabo(b0, 'estreita'), larga: (b0) => pazinhaComCabo(b0, 'larga'), garfo: (b0) => pazinhaComCabo(b0, 'garfo') });
    instalar('pano-chao', { rodo: (b0) => panoRodoComCabo(b0) });
  }
  instalarTodos();
  /* tipos registrados depois deste arquivo (ordem de carga diferente): tenta de novo quando a página termina de carregar */
  if (document.readyState !== 'complete') window.addEventListener('load', instalarTodos);
  window.CaboAjustavel = { DEF, MATS, PONTAS, caboDe, painelCabo };
})();
