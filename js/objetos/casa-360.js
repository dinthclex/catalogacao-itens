/* js/objetos/casa-360.js — [360ª, lote D] COLCHÃO (tipos, medidas, formatos), ROUPEIRO (abrir/fechar, cabides e roupas, tipos novos),
 * FRUTEIRAS (3 andares desmontável, suspensa, industrial de chão), GELADEIRA EXPOSITORA (porta de vidro, opção), CHUVEIROS (mais modelos e
 * mais simples) e GRAMA EM ROLO (window.Casa360).
 *
 * Pedidos (verbatim, resumidos):
 *  • "Sobre um novo objeto, o colchão. Já tem o objeto cama, deve ter o objeto colchão. Pesquise sobre tipos, medidas e formatos."
 *  • "Sobre o objeto roupeiro, deve ser possível abrir e fechar suas portas e gavetas, colocar e tirar cabides. Colocar e tirar roupas. Pesquise
 *    sobre mais tipos e implemente no nosso projeto."
 *  • Fruteiras: "um cesto de frutas de 3 andares desmontável (os cestos e as hastes verticais) [...] O controle de cor deve ser para os cestos e
 *    para as hastes de encaixe. Os formatos devem ser encaixáveis. Deve-se ter uma sistemática de montagem e desmontagem. Outra variação é a
 *    fruteira suspensa. Outra variação [...] é a fruteira de chão aramada com madeira (Fruteira Industrial)."
 *  • "a geladeira expositora [...] deve ter uma opção de ser vidro na porta (isso deve ser o padrão)."
 *  • "Sobre o objeto chuveiro, faça mais modelos e alguns mais simples."
 *  • "Deve ter como aqueles rolos de terra com grama que se colocam em estádios de futebol. Monte uma sistemática para poder estender em cima de
 *    pisos, no chão, de modo geral, em superfícies."
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d), cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const OD = () => window.ObjDet, CC = () => window.CatalogoCasa;
  const toast = (t, k) => { try { Utils.toast(t, { type: k || 'info', duration: 2600 }); } catch (e) { /* ignora */ } };
  const hexCor = (v, d) => (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? parseInt(v.slice(1), 16) : typeof v === 'number' ? v : d);
  const vivoDe = (ctx, obj) => (((ctx && ctx._map && ctx._map.objects) || []).find((o) => o.id === obj.id)) || obj;

  /* ═════════════════════════ COLCHÃO ═════════════════════════ */
  /* medidas brasileiras (largura × comprimento, cm) e alturas típicas por tipo */
  const MED = { berco: [60, 130], solteiro: [88, 188], solteirao: [96, 203], viuva: [128, 188], casal: [138, 188], queen: [158, 198], king: [193, 203] };
  const TIPOS_C = {
    espuma: { rot: 'Espuma (D28/D33)', h: 0.18, pillow: false },
    molas: { rot: 'Molas ensacadas', h: 0.28, pillow: false },
    pillow: { rot: 'Molas ensacadas com pillow top', h: 0.32, pillow: true },
    ortopedico: { rot: 'Ortopédico (espuma D45, firme)', h: 0.2, pillow: false },
    latex: { rot: 'Látex natural', h: 0.22, pillow: false },
  };
  function texColchao(K, cor, chave) {
    return K.textura('colch360_' + chave + cor.toString(16), (g, w, h) => {
      const c = '#' + cor.toString(16).padStart(6, '0'); g.fillStyle = c; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(0,0,0,.14)'; g.lineWidth = 2; const p = w / 4;   /* matelassê: losangos costurados */
      for (let i = -4; i < 8; i++) { g.beginPath(); g.moveTo(i * p, 0); g.lineTo(i * p + h, h); g.stroke(); g.beginPath(); g.moveTo(i * p + h, 0); g.lineTo(i * p, h); g.stroke(); }
      for (let i = 0; i < 1200; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.05)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    }, 256, 256, { roughness: 0.95 });
  }
  function colchao(P, c, forma) {
    const { K, W, H, D, T, obj } = c, tp = TIPOS_C[(obj && obj.colchaoTipo360) || 'molas'] || TIPOS_C.molas, cor = hexCor(obj && obj.colchaoCor360, 0xf2f0ea), tampo = texColchao(K, cor, 'tampo'), lat = K.tecido(cor === 0xf2f0ea ? 0xdcd6c8 : cor), vivo = K.tecido(0x6a7a8a);
    if (forma === 'redondo') {
      const R = Math.min(W, D) / 2; P.cil(R, R, H * 0.92, 0, H * 0.46, 0, lat, { seg: 48 }); P.cil(R - 0.004, R - 0.004, 0.004, 0, H * 0.92 + 0.002, 0, tampo, { seg: 48 });
      if (tp.pillow) P.cil(R - 0.03, R - 0.02, 0.06, 0, H * 0.92 + 0.03, 0, tampo, { seg: 48 });
      [0.02, H * 0.92 - 0.004].forEach((y) => P.toro(R, 0.006, 0, y, 0, vivo, { rx: Math.PI / 2, seg: 64 })); return;
    }
    if (forma === 'inflavel') {
      const ve = K.plastico(cor === 0xf2f0ea ? 0x2c5d8a : cor, 0.35), n = Math.max(4, Math.round(W / 0.12));
      P.caixa(W, H * 0.25, D, 0, H * 0.125, 0, ve, { r: 0.04 }); for (let i = 0; i < n; i++) P.cilDeitado(H * 0.38, D - 0.04, 'z', -W / 2 + (i + 0.5) * W / n, H * 0.55, 0, ve, { seg: 16 });   /* gomos */
      P.cil(0.012, 0.012, 0.03, W / 2 - 0.08, H * 0.62, D / 2 - 0.06, K.plastico(0x111111), { seg: 10 }); return;   /* válvula */
    }
    if (forma === 'colchonete') { P.caixa(W, H, D, 0, H / 2, 0, lat, { r: Math.min(0.03, H / 2.2) }); P.caixa(W - 0.01, 0.003, D - 0.01, 0, H + 0.001, 0, tampo); return; }
    const hp = tp.pillow ? Math.min(0.07, H * 0.22) : 0, hc = H - hp, r = Math.min(0.03, hc / 3);
    P.caixa(W, hc, D, 0, hc / 2, 0, lat, { r });                                                                 /* corpo (faixa lateral) */
    P.caixa(W - 2 * r, 0.004, D - 2 * r, 0, hc + 0.002 - (hp ? 0 : 0.0), 0, tampo);                              /* tampo matelassê */
    [0.012, hc - 0.012].forEach((y) => { P.caixa(W + 0.006, 0.01, 0.01, 0, y, D / 2, vivo); P.caixa(W + 0.006, 0.01, 0.01, 0, y, -D / 2, vivo); P.caixa(0.01, 0.01, D + 0.006, W / 2, y, 0, vivo); P.caixa(0.01, 0.01, D + 0.006, -W / 2, y, 0, vivo); });   /* vivos (debrum) */
    if (hp) { P.caixa(W - 0.02, hp, D - 0.02, 0, hc + hp / 2, 0, tampo, { r: Math.min(0.03, hp / 2.2) }); }      /* pillow top */
    if (tp.h >= 0.25) [-1, 1].forEach((k) => P.caixa(0.12, 0.025, 0.008, k * W * 0.25, hc * 0.55, D / 2 + 0.004, K.tecido(0x8a8f96)));   /* alças laterais */
    for (let i = 0; i < 6; i++) P.cil(0.004, 0.004, 0.012, -W / 2 + 0.003, hc * 0.35 + (i % 2) * 0.05, -D / 3 + i * D / 9, K.metal(0xb0b5ba), { rz: Math.PI / 2, seg: 8 });   /* respiros */
    void T;
  }
  function regColchao() {
    if (!CC() || (OD().REG && OD().REG.colchao)) return !!(OD() && OD().REG && OD().REG.colchao);
    const mods = {}; const m = (k, rot, w, d, h, forma) => { mods[k] = { rotulo: rot, w, d, h, build: (P, c) => colchao(P, c, forma) }; };
    Object.keys(MED).forEach((k) => { const [w, d] = MED[k]; m(k, 'Colchão ' + { berco: 'de berço', solteiro: 'solteiro', solteirao: 'solteirão', viuva: 'viúva', casal: 'casal (padrão)', queen: 'queen', king: 'king' }[k] + ' — ' + w + ' × ' + d + ' cm', w / 100, d / 100, k === 'berco' ? 0.12 : 0.28, 'ret'); });
    m('redondo', 'Colchão redondo Ø 200 cm (cama redonda)', 2.0, 2.0, 0.28, 'redondo'); m('colchonete', 'Colchonete de espuma 60 × 180 × 5 cm (ginástica / visita)', 0.6, 1.8, 0.05, 'colchonete');
    m('inflavel', 'Colchão inflável casal 137 × 191 × 22 cm (com válvula)', 1.37, 1.91, 0.22, 'inflavel');
    CC().reg('colchao', { rotulo: 'Colchão (solteiro, casal, queen, king, berço, redondo, inflável)', icone: '🛏️', cat: 'casa', padrao: 'casal', modelos: mods,
      painelExtra: (obj) => '<div class="map-panel-section c360"><div class="map-panel-section-title">🛏️ Colchão</div><label class="map-panel-field"><span>Tipo</span><select id="c360-tipo">' + Object.keys(TIPOS_C).map((k) => '<option value="' + k + '"' + (((obj.colchaoTipo360) || 'molas') === k ? ' selected' : '') + '>' + TIPOS_C[k].rot + ' — ' + Math.round(TIPOS_C[k].h * 100) + ' cm</option>').join('') + '</select></label><label class="map-panel-field"><span>Cor do tecido</span><input type="color" id="c360-cor" value="' + (obj.colchaoCor360 || '#f2f0ea') + '"></label><div style="font-size:11px;opacity:.75">Escolher o tipo ajusta a Altura (espessura) para a típica dele. Medidas: solteiro 88 × 188, casal 138 × 188, queen 158 × 198, king 193 × 203 cm.</div></div>',
      wireExtra: (panel, obj, ctx, salvar) => { panel.querySelector('#c360-tipo')?.addEventListener('change', (e) => { const t = TIPOS_C[e.target.value]; const mdl = (obj.modelo || 'casal'); salvar(Object.assign({ colchaoTipo360: e.target.value }, mdl === 'colchonete' || mdl === 'inflavel' || mdl === 'berco' ? {} : { altura: t.h })); }); panel.querySelector('#c360-cor')?.addEventListener('change', (e) => salvar({ colchaoCor360: e.target.value })); } });
    return true;
  }

  /* ═════════════════════════ ROUPEIRO ═════════════════════════ */
  function regRoupeiro() {
    const d = OD() && OD().REG && OD().REG.roupeiro, CM = window.CasaMobilia; if (!d || !CM) return false; if (d._r360) return true; d._r360 = true;
    /* tipos novos */
    d.modelos.correr2 = { rotulo: 'Roupeiro de correr 2 portas com espelho — 180 × 60 × 220 cm', info: 'Portas de correr (deslizam em trilhos); uma delas com espelho', w: 1.8, d: 0.6, h: 2.2, build: (P, c) => roupeiroCorrer(P, c) };
    d.modelos.closet = { rotulo: 'Closet aberto (sem portas) — 200 × 50 × 220 cm, cabideiros, prateleiras e sapateira', w: 2.0, d: 0.5, h: 2.2, build: (P, c) => closet(P, c) };
    d.modelos.arara = { rotulo: 'Arara de roupas (cabideiro de chão com rodízios) — 120 × 45 × 160 cm', w: 1.2, d: 0.45, h: 1.6, build: (P, c) => arara(P, c) };
    d.modelos.infantil2 = { rotulo: 'Roupeiro infantil 2 portas + 2 gavetas — 90 × 45 × 160 cm', w: 0.9, d: 0.45, h: 1.6, build: (P, c) => CM.roupeiro(P, c, { portas: 2, gavetas: true, cor: 0xf6d6e0 }) };
    const p0 = d.painelExtra, w0 = d.wireExtra;
    d.painelExtra = function (obj) { const prev = p0 ? p0.apply(this, arguments) || '' : '', r = obj.roupas360 || {};
      return prev + '<div class="map-panel-section r360"><div class="map-panel-section-title">👕 Portas, gavetas, cabides e roupas</div>'
        + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn secondary sm" data-r360="abrir">🚪 Abrir tudo</button><button type="button" class="btn secondary sm" data-r360="fechar">Fechar tudo</button></div>'
        + '<div style="display:grid;grid-template-columns:1fr auto auto;gap:4px;align-items:center;margin-top:4px;font-size:12px"><span>Cabides por cabideiro</span><button type="button" class="btn secondary sm" data-r360="cab-">−</button><button type="button" class="btn secondary sm" data-r360="cab+">+</button>'
        + '<span>Roupas nos cabides (' + (r.semRoupa ? Math.max(0, 100 - r.semRoupa) : 100) + ' %)</span><button type="button" class="btn secondary sm" data-r360="rou-">Tirar</button><button type="button" class="btn secondary sm" data-r360="rou+">Colocar</button>'
        + '<span>Roupas dobradas nas prateleiras</span><button type="button" class="btn secondary sm" data-r360="dob-">Tirar</button><button type="button" class="btn secondary sm" data-r360="dob+">Colocar</button></div>'
        + '<div style="font-size:11px;opacity:.75;margin-top:3px">No Ver em 3D, mirando uma porta ou gaveta, E abre/fecha. ' + (r.cabides != null ? 'Cabides: ' + r.cabides + '. ' : '') + '</div></div>'; };
    d.wireExtra = function (panel, obj, ctx, salvar) {
      if (w0) w0.apply(this, arguments);
      panel.querySelector('.r360')?.addEventListener('click', (e) => {
        const b = e.target.closest('[data-r360]'); if (!b) return; const o = vivoDe(ctx, obj), r = Object.assign({}, o.roupas360 || {}), k = b.dataset.r360;
        if (k === 'abrir' || k === 'fechar') { const ab = {}; partesMoveis(o).forEach((ch) => { ab[ch] = k === 'abrir'; }); salvar({ abertos: Object.assign({}, o.abertos || {}, ab) }); toast(k === 'abrir' ? '🚪 Portas e gavetas abertas.' : 'Portas e gavetas fechadas.'); return; }
        if (k === 'cab-' || k === 'cab+') r.cabides = cl(num(r.cabides, 8) + (k === 'cab+' ? 1 : -1), 0, 30);
        if (k === 'rou-' || k === 'rou+') r.semRoupa = cl(num(r.semRoupa, 0) + (k === 'rou-' ? 25 : -25), 0, 100);
        if (k === 'dob-' || k === 'dob+') r.semDobradas = k === 'dob-';
        salvar({ roupas360: r });
      });
    };
    return true;
  }
  function partesMoveis(o) { const md = o.modelo || 'portas2', n = md === 'casal6' ? 6 : md === 'portas3' || md === 'madeira3' ? 3 : md === 'correr2' ? 2 : md === 'closet' || md === 'arara' ? 0 : 2, out = []; for (let i = 0; i < n; i++) out.push('porta' + i); const mods = md === 'casal6' ? 3 : 2; for (let m = 0; m < mods; m++) for (let g = 0; g < 2; g++) out.push('gaveta' + m + '_' + g); if (md === 'closet') out.push('gav360_0', 'gav360_1'); return out; }
  const CORES_R = [0x1f3a68, 0xc0392b, 0xf5f5f0, 0x2e7d32, 0x6d4c41, 0x111111, 0x7a5fc8, 0xe0a030];
  /* [378ª] "partes incoerentes": as mangas (a ±28,5 cm do cabideiro) furavam o fundo do closet e do roupeiro de correr. hd = metade do fundo livre do móvel; a roupa cabe nela */
  function cabideRoupa(P, K, x, y, z, i, semRoupa, hd) {
    hd = hd || 0.29; const lc = Math.min(0.2, hd - 0.02), mz = Math.min(0.24, hd - 0.05);
    const arame = K.metal(0x9aa0a6, 0.4); P.tubo([[x, y + 0.04, z], [x, y + 0.07, z], [x, y + 0.08, z - 0.015]], 0.002, arame, { curvo: true });
    P.tubo([[x, y, z - lc], [x, y + 0.035, z], [x, y, z + lc]], 0.0035, K.plastico(0x2b2d31), {}); if (semRoupa) return; const t = K.tecido(CORES_R[i % CORES_R.length]);
    if (i % 4 === 3) P.caixa(0.015, 0.36, Math.min(0.36, lc * 1.8), x, y - 0.18, z, t); else { P.caixa(0.03, 0.66, lc * 2, x, y - 0.33, z, t, { r: 0.012 }); P.caixa(0.026, 0.4, 0.09, x - 0.004, y - 0.24, z - mz, t); P.caixa(0.026, 0.4, 0.09, x - 0.004, y - 0.24, z + mz, t); }
  }
  function cabideiro(P, c, x0, x1, y, z, hd) {
    const { K, obj } = c, r = (obj && obj.roupas360) || {}, n = Math.max(0, Math.min(30, Math.round(num(r.cabides, Math.floor((x1 - x0 - 0.06) / 0.07))))), sem = num(r.semRoupa, 0) / 100;
    P.cilDeitado(0.012, x1 - x0, 'x', (x0 + x1) / 2, y, z, K.metal(0xc0c4c8, 0.25), { seg: 12 });
    for (let i = 0; i < n; i++) cabideRoupa(P, K, x0 + 0.04 + (n > 1 ? i * (x1 - x0 - 0.08) / (n - 1) : (x1 - x0) / 2 - 0.04), y - 0.08, z, i, (i * 0.618 % 1) < sem, hd);
  }
  function pilha(P, K, x, y, z, w, d, n, cores, h0) { for (let i = 0; i < n; i++) P.caixa(w, h0, d, x + (i % 2 ? 0.004 : -0.004), y + h0 * (i + 0.5), z, K.tecido(cores[i % cores.length]), { r: 0.008 }); }
  function roupeiroCorrer(P, c) {
    const { K, W, H, D, obj } = c, mad = K.madeira(c.cor || 0xe9e4dc, 'mdf'), e = 0.018, r = (obj && obj.roupas360) || {};
    P.caixa(W, e, D, 0, 0.06, 0, mad); P.caixa(W, e, D, 0, H - e / 2, 0, mad); [-1, 1].forEach((k) => P.caixa(e, H, D, k * (W / 2 - e / 2), H / 2, 0, mad)); P.caixa(W, H, 0.006, 0, H / 2, -D / 2 + 0.003, mad); P.caixa(e, H - 0.08, D - 0.08, 0, H / 2 + 0.03, -0.04, mad);
    cabideiro(P, c, -W / 2 + e, -e / 2, H - 0.4, -0.05, D / 2 - 0.065); P.caixa(W / 2 - e * 1.5, e, D - 0.1, -W / 4, H - 0.32, -0.05, mad);
    for (let i = 1; i <= 4; i++) { const y = 0.06 + i * (H - 0.1) / 5; P.caixa(W / 2 - e * 1.5, e, D - 0.1, W / 4, y, -0.05, mad); if (!r.semDobradas && i < 4) pilha(P, K, W / 4, y + e / 2, -0.05, W * 0.3, D * 0.5, 4, [0x1f3a68, 0xeeeeee, 0xc0392b], 0.03); }
    [0.012, H - 0.012].forEach((y) => P.caixa(W - 2 * e, 0.012, 0.05, 0, y + (y < 1 ? 0.06 : -0.02), D / 2 - 0.03, K.metal(0x9aa0a6, 0.3)));   /* trilhos */
    const wP = W / 2 + 0.02; [0, 1].forEach((i) => P.sub(-W / 4 + i * W / 2, (H + 0.06) / 2, D / 2 - (i ? 0.045 : 0.018), { movel: { chave: 'porta' + i, tipo: 'gaveta', curso: [(i ? -1 : 1) * (W / 2 - 0.05), 0, 0] } }, (Q) => {
      Q.caixa(wP, H - 0.1, 0.02, 0, 0, 0, mad); Q.caixa(0.02, 0.5, 0.03, (i ? -1 : 1) * (wP / 2 - 0.05), 0, 0.02, K.metal(0xb0b5ba, 0.25));
      if (i === 1) Q.caixa(wP - 0.12, H - 0.3, 0.004, 0, 0, 0.012, K.metal(0xe8eef2, 0.04), { solta: true }); }));   /* porta de correr; a de trás com espelho */
  }
  function closet(P, c) {
    const { K, W, H, D, obj } = c, mad = K.madeira(c.cor || 0x8a5a33), e = 0.025, r = (obj && obj.roupas360) || {}, n = 4, wm = (W - e) / n;
    P.caixa(W, H, 0.012, 0, H / 2, -D / 2 + 0.006, K.madeira(0xd8c8b0, 'mdf'));
    for (let i = 0; i <= n; i++) P.caixa(e, H, D, -W / 2 + e / 2 + i * wm, H / 2, 0, mad); P.caixa(W, e, D, 0, H - e / 2, 0, mad); P.caixa(W, e, D, 0, 0.08, 0, mad);
    for (let m = 0; m < n; m++) {
      const x0 = -W / 2 + e + m * wm, x1 = x0 + wm - e, xc = (x0 + x1) / 2;
      if (m === 0) { cabideiro(P, c, x0, x1, H - 0.35, 0, D / 2 - 0.02); cabideiro(P, c, x0, x1, H * 0.48, 0, D / 2 - 0.02); }
      else if (m === 3) { cabideiro(P, c, x0, x1, H - 0.35, 0, D / 2 - 0.02); for (let s = 0; s < 3; s++) { const y = 0.14 + s * 0.16; P.caixa(x1 - x0, 0.015, D * 0.8, xc, y, 0.0, mad, { rx: -0.25 }); for (let k = 0; k < 2; k++) P.caixa(0.09, 0.06, 0.26, xc + (k ? 0.08 : -0.08), y + 0.04, 0.02, K.plastico([0x111111, 0x6d4c41, 0xc0392b][s % 3], 0.6), { r: 0.02 }); } }   /* sapateira inclinada */
      else { for (let s = 1; s <= 5; s++) { const y = 0.08 + s * (H - 0.12) / 6; P.caixa(x1 - x0, 0.018, D - 0.02, xc, y, 0, mad); if (!r.semDobradas) pilha(P, K, xc, y + 0.009, 0, (x1 - x0) * 0.7, D * 0.6, 3, [[0xeeeeee, 0x4a90d9], [0x1f3a68, 0x37474f], [0xf6e8d8, 0xd8e8f6]][s % 3], 0.035); }
        if (m === 1) for (let g = 0; g < 2; g++) P.sub(xc, 0.18 + g * 0.0, D / 2 - 0.02 - 0.0, { movel: { chave: 'gav360_' + g, tipo: 'gaveta', curso: [0, 0, D * 0.7] } }, (Q) => { Q.caixa(x1 - x0 - 0.01, 0.07, 0.016, 0, g * 0.09, 0, mad); Q.caixa(0.1, 0.012, 0.02, 0, g * 0.09 + 0.01, 0.015, K.metal(0xb0b5ba)); }); }
    }
  }
  function arara(P, c) {
    const { K, W, H, D } = c, aco = K.metal(0xc9ccd0, 0.25);
    [-1, 1].forEach((k) => { P.cil(0.012, 0.012, H - 0.06, k * (W / 2 - 0.02), 0.06 + (H - 0.06) / 2, 0, aco); P.cilDeitado(0.012, D, 'z', k * (W / 2 - 0.02), 0.06, 0, aco); [-1, 1].forEach((z) => { P.cil(0.025, 0.025, 0.02, k * (W / 2 - 0.02), 0.035, z * (D / 2 - 0.02), K.borracha(), { rx: Math.PI / 2, seg: 12 }); }); });   /* colunas, pés e rodízios */
    P.cilDeitado(0.01, W - 0.04, 'x', 0, 0.12, -D * 0.2, aco); P.caixa(W - 0.06, 0.01, D * 0.7, 0, 0.14, 0, K.metal(0x8a8f96, 0.35));   /* prateleira de baixo */
    cabideiro(P, c, -W / 2 + 0.02, W / 2 - 0.02, H - 0.02, 0);
  }
  /* ═════════════════════════ FRUTEIRAS ═════════════════════════ */
  function frutas(P, K, cx, cy, cz, R, n, seed) {
    let s = seed || 1; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let i = 0; i < n; i++) { const t = r(), a = r() * TAU, d = r() * R * 0.6, x = cx + Math.cos(a) * d, z = cz + Math.sin(a) * d, y = cy + 0.035 + (i > 4 ? 0.04 : 0);
      if (t < 0.3) P.esfera(0.037, x, y, z, K.brilho(0xe08a1e), { seg: 12, segV: 10 });                                  /* laranja */
      else if (t < 0.6) { P.esfera(0.036, x, y, z, K.brilho(r() < 0.5 ? 0xc0262e : 0x8bbf3a), { seg: 12, segV: 10 }); P.cil(0.002, 0.002, 0.015, x, y + 0.04, z, K.madeira(0x5a3a1a), { seg: 4 }); }   /* maçã */
      else if (t < 0.8) P.tubo([[x - 0.07, y + 0.02, z], [x - 0.02, y - 0.005, z + 0.01], [x + 0.04, y + 0.0, z], [x + 0.08, y + 0.03, z - 0.01]], 0.017, K.brilho(0xf1d24a), { curvo: true, seg: 8 });   /* banana */
      else P.esfera(0.03, x, y, z, K.brilho(0xd9a64a), { seg: 10, segV: 8, sy: 1.2 }); }                                /* pera */
  }
  function cestoAramado(P, K, x, y, z, R, h, mat, nAros) {
    for (let i = 0; i <= nAros; i++) { const t = i / nAros, rr = R * (0.55 + 0.45 * t); P.toro(rr, 0.0022, x, y + t * h, z, mat, { rx: Math.PI / 2, seg: 36 }); }
    for (let k = 0; k < 12; k++) { const a = k * TAU / 12; P.tubo([[x + Math.cos(a) * R * 0.55, y, z + Math.sin(a) * R * 0.55], [x + Math.cos(a) * R, y + h, z + Math.sin(a) * R]], 0.002, mat); }
    P.cil(R * 0.55, R * 0.55, 0.003, x, y, z, mat, { seg: 24 });
  }
  /* 3 andares desmontável: base (cesto maior) → 4 hastes → cesto médio → 4 hastes → cesto pequeno → 4 hastes → tampinhas */
  const RF = [0.15, 0.125, 0.1], HH = 0.2;
  function fruteira3(P, c) {
    const { K, obj } = c, f = (obj && obj.fruteira360) || {}, mont = cl(Math.round(num(f.montado, 3)), 0, 3), corC = hexCor(f.corCesto, 0xd32f2f), corH = hexCor(f.corHaste, 0xc9ccd0), cesto = K.plastico(corC, 0.4), haste = K.metal(corH, 0.25), tampa = K.plastico(corC, 0.45), comFr = f.frutas !== false;
    const desmontado = mont < 3, solto = []; let y = 0;
    const cestoDe = (R, x, yy, z, nivel) => { P.torno([[R * 0.55, 0], [R * 0.6, 0.004], [R, 0.06], [R + 0.006, 0.066], [R - 0.004, 0.066], [R * 0.56, 0.008], [0, 0.008]], x, yy, z, cesto, { seg: 32, tinta: true });
      for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + TAU / 8, px = x + Math.cos(a) * R * 0.45, pz = z + Math.sin(a) * R * 0.45; P.cil(0.009, 0.009, 0.02, px, yy + 0.01, pz, cesto, { seg: 12 }); P.cil(0.0045, 0.0045, 0.0205, px, yy + 0.0105, pz, K.plastico(0x111111), { seg: 10 }); }   /* encaixes (buchas) */
      if (comFr) frutas(P, K, x, yy + 0.005, z, R, nivel === 0 ? 6 : nivel === 1 ? 5 : 3, 7 + nivel); };
    const hastes = (x, yy, z, R) => { for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + TAU / 8; P.cil(0.0042, 0.0042, HH, x + Math.cos(a) * R * 0.45, yy + HH / 2, z + Math.sin(a) * R * 0.45, haste, { seg: 10 }); } };
    for (let n = 0; n < 3; n++) {
      if (n < mont) { cestoDe(RF[n], 0, y, 0, n); hastes(0, y + 0.01, 0, Math.min(RF[n], RF[Math.min(2, n + 1)] + 0.02)); y += HH; }
      else solto.push(n);
    }
    if (mont === 3) for (let k = 0; k < 4; k++) { const a = k * TAU / 4 + TAU / 8, R = RF[2] + 0.02; P.torno([[0.0065, 0], [0.0065, 0.016], [0.004, 0.02], [0, 0.02]], Math.cos(a) * R * 0.45, y + 0.01, Math.sin(a) * R * 0.45, tampa, { seg: 12 }); }   /* tampinhas (ocas por dentro: o encaixe) */
    /* peças soltas ao lado (desmontada): cestos empilhados e o maço de hastes deitado */
    solto.forEach((n, i) => cestoDe(RF[n], 0.38 + i * 0.02, i * 0.07, 0, n + 10));
    if (desmontado) { const nh = (3 - mont) * 4 + (mont === 3 ? 0 : 0); for (let k = 0; k < nh; k++) P.cilDeitado(0.0042, HH, 'x', 0.38, 0.005 + (k % 4) * 0.0085, -0.25 + Math.floor(k / 4) * 0.02, haste, { seg: 8 }); for (let k = 0; k < 4; k++) P.cil(0.0065, 0.0065, 0.02, 0.5 + k * 0.02, 0.01, -0.25, tampa, { seg: 10 }); }
  }
  function fruteiraSuspensa(P, c) {
    const { K, H, obj } = c, f = (obj && obj.fruteira360) || {}, mat = K.metal(hexCor(f.corCesto, 0x2b2d31), 0.35), cad = K.metal(hexCor(f.corHaste, 0xb08a3a), 0.3), comFr = f.frutas !== false;
    P.toro(0.02, 0.003, 0, H - 0.02, 0, cad, { seg: 16 });   /* gancho/argola no teto */
    const Rs = [0.11, 0.135, 0.16]; let y = H - 0.12;
    Rs.forEach((R, i) => { const yb = y - 0.08; for (let k = 0; k < 3; k++) { const a = k * TAU / 3; P.tubo([i ? [Math.cos(a) * Rs[i - 1], y + 0.12, Math.sin(a) * Rs[i - 1]] : [0, y + 0.08, 0], [Math.cos(a) * R, yb + 0.06, Math.sin(a) * R]], 0.0015, cad); }   /* [378ª] as correntes de baixo saem da borda do cesto de cima */ cestoAramado(P, K, 0, yb, 0, R, 0.06, mat, 4); if (comFr) frutas(P, K, 0, yb, 0, R, 3 + i, 20 + i); y = yb - 0.06; });
  }
  function fruteiraIndustrial(P, c) {
    const { K, W, H, D, obj } = c, f = (obj && obj.fruteira360) || {}, preto = K.metal(hexCor(f.corHaste, 0x1f2124), 0.45), arame = K.metal(hexCor(f.corCesto, 0x2a2c2e), 0.4), mad = K.madeira(0xa0703f), comFr = f.frutas !== false;
    const tb = 0.02, ts = 0.012, ta = 0.0025, n = Math.max(1, Math.min(5, Math.round(num(f.niveis, 3)))), y0 = 0.08, hUtil = H - 0.04 - y0 - 0.04;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => P.caixa(tb, H - 0.03, tb, a * (W / 2 - tb / 2), (H - 0.03) / 2, b * (D / 2 - tb / 2), preto));   /* 4 colunas do chão ao topo */
    P.caixa(W + 0.03, 0.03, D + 0.03, 0, H - 0.015, 0, mad, { tinta: true });                                                  /* tampo de madeira */
    [[W, tb * 1.25, 0, -D / 2 + tb / 2], [W, tb * 1.25, 0, D / 2 - tb / 2]].forEach(([w, t, x, z]) => P.caixa(w, t, t, x, y0, z, preto)); [-1, 1].forEach((a) => P.caixa(tb * 1.25, tb * 1.25, D, a * (W / 2 - tb / 2), y0, 0, preto));   /* anel de sustentação (o mais grosso), um pouco acima do chão */
    for (let i = 0; i < n; i++) {
      const yl = y0 + 0.06 + i * hUtil / n, wC = W - 2 * tb - 0.02, dC = D - 0.04, hC = Math.min(0.14, hUtil / n - 0.06);
      [-1, 1].forEach((a) => P.caixa(ts, ts, D - 2 * tb, a * (W / 2 - tb - ts / 2), yl, 0, preto));                            /* trilhos frente-trás (metade da grossura) */
      P.sub(0, yl + ts / 2, 0, { movel: { chave: 'cesto' + i, tipo: 'gaveta', curso: [0, 0, dC * 0.6], interior: [-wC / 2, wC / 2, 0, hC, -dC / 2, dC / 2] }, parte: 'cesto' + i }, (Q) => {
        for (let k = 0; k <= 8; k++) { const x = -wC / 2 + k * wC / 8; Q.caixa(ta, ta, dC, x, 0.002, 0, arame); }                /* fundo de arame */
        for (let k = 0; k <= 6; k++) { const z = -dC / 2 + k * dC / 6; Q.caixa(wC, ta, ta, 0, 0.002, z, arame); }
        [0.002, hC * 0.5, hC].forEach((yy) => { Q.caixa(wC, ta, ta, 0, yy, -dC / 2, arame); Q.caixa(wC, ta, ta, 0, yy, dC / 2, arame); [-1, 1].forEach((a) => Q.caixa(ta, ta, dC, a * wC / 2, yy, 0, arame)); });
        for (let k = 0; k <= 10; k++) { const x = -wC / 2 + k * wC / 10; Q.caixa(ta, hC, ta, x, hC / 2, -dC / 2, arame); Q.caixa(ta, hC, ta, x, hC / 2, dC / 2, arame); }
        [-1, 1].forEach((a) => { for (let k = 0; k <= 6; k++) Q.caixa(ta, hC, ta, a * wC / 2, hC / 2, -dC / 2 + k * dC / 6, arame); Q.caixa(0.008, 0.01, dC + 0.01, a * (wC / 2 + 0.004), 0.003, 0, arame); });   /* aba que corre no trilho */
        Q.tubo([[-0.05, hC, dC / 2], [-0.05, hC + 0.03, dC / 2 + 0.02], [0.05, hC + 0.03, dC / 2 + 0.02], [0.05, hC, dC / 2]], 0.0025, arame);   /* alça */
        if (comFr) frutas(Q, K, 0, 0, 0, Math.min(wC, dC) / 2, 7, 40 + i);
      });
    }
  }
  function regFruteiras() {
    /* já existe a 'fruteira' (aramada e de plástico, od-objetos-casa-midia-urbano.js): os modelos novos entram nela e o painel é somado */
    const R = OD() && OD().REG && OD().REG.fruteira; if (!R) return false; if (R._f360) return true; R._f360 = true;
    const def = { modelos: {
      andares3: { rotulo: 'Fruteira de 3 andares desmontável — cestos Ø 30/25/20 cm, 12 hastes e 4 tampinhas (46 cm)', info: 'Montar e desmontar no painel; cor dos cestos e das hastes', w: 0.3, d: 0.3, h: 0.62, build: fruteira3 },
      suspensa: { rotulo: 'Fruteira suspensa de 3 cestos aramados (corrente, gancho no teto) — Ø 32 cm × 75 cm', w: 0.32, d: 0.32, h: 0.75, y0: 1.3, build: fruteiraSuspensa },
      industrial: { rotulo: 'Fruteira industrial de chão — 4 colunas, tampo de madeira, cestos de arame deslizantes (50 × 35 × 85 cm)', info: 'Cada cesto corre no trilho (E abre/fecha); anel de sustentação embaixo', w: 0.5, d: 0.35, h: 0.85, build: fruteiraIndustrial },
      industrial5: { rotulo: 'Fruteira industrial de chão, 5 cestos (50 × 35 × 120 cm)', w: 0.5, d: 0.35, h: 1.2, build: (P, c) => { c.obj = Object.assign({}, c.obj || {}, { fruteira360: Object.assign({ niveis: 5 }, (c.obj && c.obj.fruteira360) || {}) }); fruteiraIndustrial(P, c); } },
    },
      painelExtra: (obj) => { const f = obj.fruteira360 || {}, mdl = obj.modelo || 'andares3', mont = cl(Math.round(num(f.montado, 3)), 0, 3);
        return '<div class="map-panel-section f360"><div class="map-panel-section-title">🍎 Fruteira</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px"><label class="map-panel-field"><span>Cor dos cestos</span><input type="color" data-f360="corCesto" value="' + (f.corCesto || (mdl === 'andares3' ? '#d32f2f' : '#2a2c2e')) + '"></label><label class="map-panel-field"><span>Cor das hastes</span><input type="color" data-f360="corHaste" value="' + (f.corHaste || (mdl === 'andares3' ? '#c9ccd0' : '#1f2124')) + '"></label></div>'
          + '<label style="display:flex;gap:6px;align-items:center;font-size:12px"><input type="checkbox" data-f360="frutas"' + (f.frutas !== false ? ' checked' : '') + '> Com frutas</label>'
          + (mdl === 'andares3' ? '<div style="font-size:12px;margin:4px 0">Montagem: <b>' + mont + ' de 3 andares</b>' + (mont === 3 ? ' (com as tampinhas)' : ' — o resto está ao lado, desmontado') + '</div><div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn secondary sm" data-f360b="-">⬇ Desmontar um andar</button><button type="button" class="btn secondary sm" data-f360b="+">⬆ Montar o próximo</button><button type="button" class="btn secondary sm" data-f360b="0">Tudo desmontado</button><button type="button" class="btn secondary sm" data-f360b="3">Tudo montado</button></div><div style="font-size:11px;opacity:.75;margin-top:3px">Ordem: cesto grande → 4 hastes → cesto médio → 4 hastes → cesto pequeno → 4 hastes → tampinhas. As hastes entram nas buchas dos cestos (os encaixes).</div>' : '')
          + (mdl.indexOf('industrial') === 0 ? '<div style="font-size:11px;opacity:.75">Os cestos deslizam nos trilhos: no Ver em 3D, mire um cesto e aperte E.</div>' : '') + '</div>'; },
      wireExtra: (panel, obj, ctx, salvar) => {
        const box = panel.querySelector('.f360'); if (!box) return; const f = () => Object.assign({}, vivoDe(ctx, obj).fruteira360 || {});
        box.addEventListener('change', (e) => { const k = e.target.dataset.f360; if (!k) return; const v = f(); v[k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value; salvar({ fruteira360: v }); });
        box.addEventListener('click', (e) => { const b = e.target.closest('[data-f360b]'); if (!b) return; const v = f(), m0 = cl(Math.round(num(v.montado, 3)), 0, 3), k = b.dataset.f360b; v.montado = k === '+' ? Math.min(3, m0 + 1) : k === '-' ? Math.max(0, m0 - 1) : +k; salvar({ fruteira360: v }); toast(v.montado === 3 ? '🍎 Fruteira montada.' : '🔧 ' + v.montado + ' de 3 andares montados.'); });
      } };
    Object.assign(R.modelos, def.modelos);
    const p0 = R.painelExtra, w0 = R.wireExtra, eh = (o) => !!def.modelos[(o && o.modelo) || ''];
    R.painelExtra = function (obj) { const prev = p0 ? p0.apply(this, arguments) || '' : ''; return eh(obj) ? prev + def.painelExtra(obj) : prev; };
    R.wireExtra = function (panel, obj, ctx, salvar) { if (w0) w0.apply(this, arguments); if (eh(obj)) def.wireExtra(panel, obj, ctx, salvar); };
    if (R.rotulo) R.rotulo = 'Fruteira (aramada, de plástico, 3 andares desmontável, suspensa, industrial de chão)';
    return true;
  }

  /* ═════════════════════════ GELADEIRA EXPOSITORA (opção da porta) ═════════════════════════ */
  function regGeladeira() {
    const d = OD() && OD().REG && OD().REG.geladeira; if (!d || !d._gel280) return false; if (d._g360) return true; d._g360 = true;
    const p0 = d.painelExtra, w0 = d.wireExtra;
    d.painelExtra = function (obj) { const prev = p0 ? p0.apply(this, arguments) || '' : ''; if ((obj.modelo || 'duplex') !== 'expositora') return prev; return prev + '<div class="map-panel-section g360"><label style="display:flex;gap:6px;align-items:center;font-size:12px"><input type="checkbox" id="g360-vidro"' + (obj.portaVidro360 !== false ? ' checked' : '') + '> Porta de vidro (as bebidas aparecem)</label></div>'; };
    d.wireExtra = function (panel, obj, ctx, salvar) { if (w0) w0.apply(this, arguments); panel.querySelector('#g360-vidro')?.addEventListener('change', (e) => salvar({ portaVidro360: e.target.checked ? undefined : false })); };
    return true;
  }

  /* ═════════════════════════ CHUVEIROS ═════════════════════════ */
  function chuveiroNovo(P, c, tipo) {
    const { K, H, D, cor } = c, cr = K.cromo(), pl = K.plastico(cor || 0xf4f4f2, 0.35), zW = -D / 2;
    const registro = (y) => { P.tubo([[0.1, y, zW + 0.01], [0.1, y, zW + 0.05]], 0.009, cr); P.cilDeitado(0.03, 0.01, 'z', 0.1, y, zW + 0.06, cr); P.caixa(0.05, 0.012, 0.012, 0.1, y, zW + 0.075, cr); };
    if (tipo === 'cano') {   /* só o cano com o chuveirinho de metal (o mais simples) */
      P.tubo([[0, H - 0.02, zW], [0, H - 0.02, zW + 0.18], [0, H - 0.12, zW + 0.2]], 0.01, K.metal(0x9aa0a6, 0.35), { curvo: true }); P.torno([[0.012, 0], [0.035, -0.03], [0.04, -0.035], [0, -0.035]], 0, H - 0.12, zW + 0.2, cr, { seg: 18 }); registro(1.1); return;
    }
    if (tipo === 'plastico') {   /* chuveiro frio de plástico (sem resistência) */
      P.tubo([[0, H - 0.02, zW], [0, H - 0.02, zW + 0.2], [0, H - 0.1, zW + 0.24]], 0.01, pl, { curvo: true }); P.torno([[0.012, 0.02], [0.05, -0.02], [0.055, -0.03], [0, -0.03]], 0, H - 0.12, zW + 0.24, pl, { seg: 24 }); P.cil(0.05, 0.05, 0.003, 0, H - 0.151, zW + 0.24, K.plastico(0x9aa0a6)); registro(1.1); return;
    }
    if (tipo === 'economico') {   /* elétrico 3 temperaturas, pequeno (4.500 W) */
      P.tubo([[0, H - 0.02, zW], [0, H - 0.02, zW + 0.2], [0, H - 0.07, zW + 0.24]], 0.011, pl, { curvo: true }); P.torno([[0, 0], [0.06, 0], [0.065, 0.015], [0.05, 0.1], [0.03, 0.14], [0, 0.145]], 0, H - 0.22, zW + 0.24, pl, { seg: 24 });
      P.cil(0.06, 0.06, 0.004, 0, H - 0.222, zW + 0.24, K.plastico(0xd8d8d4)); P.caixa(0.02, 0.012, 0.01, 0.045, H - 0.13, zW + 0.27, K.plastico(0xe53935), { ry: -0.6 }); P.tubo([[0.03, H - 0.09, zW + 0.24], [0.03, H - 0.03, zW + 0.04], [0.03, H, zW + 0.01]], 0.003, K.borracha(0xb71c1c), { cabo: 1, curvo: true }); registro(1.1); return;
    }
    if (tipo === 'redondo') { P.tubo([[0, H - 0.02, zW], [0, H - 0.02, zW + 0.3], [0, H - 0.06, zW + 0.34]], 0.01, cr, { curvo: true }); P.cil(0.1, 0.1, 0.012, 0, H - 0.07, zW + 0.34, cr, { seg: 40 }); P.cil(0.095, 0.095, 0.002, 0, H - 0.077, zW + 0.34, K.metal(0x8a8f96), { seg: 40 }); registro(1.1); return; }
    if (tipo === 'barra') {   /* barra deslizante com ducha de mão e mangueira */
      P.cil(0.011, 0.011, 0.7, 0.0, 1.45, zW + 0.04, cr, { seg: 14 }); [1.1, 1.8].forEach((y) => P.caixa(0.03, 0.03, 0.04, 0, y, zW + 0.02, cr)); P.caixa(0.04, 0.05, 0.03, 0, 1.62, zW + 0.06, cr);
      P.sub(0, 1.66, zW + 0.08, { rx: -0.35 }, (Q) => { Q.cil(0.013, 0.011, 0.2, 0, -0.05, 0, cr, { seg: 14 }); Q.cil(0.045, 0.045, 0.02, 0, 0.06, 0, cr, { seg: 28 }); });
      P.tubo([[0, 1.5, zW + 0.08], [0.06, 1.2, zW + 0.12], [0.06, 1.0, zW + 0.12], [0.1, 1.0, zW + 0.06]], 0.006, cr, { curvo: true }); registro(1.0); return;
    }
    if (tipo === 'piscina') {   /* coluna de chuveiro de área externa / piscina, com lava-pés */
      P.cil(0.025, 0.025, H - 0.05, 0, (H - 0.05) / 2, 0, cr, { seg: 16 }); P.cil(0.12, 0.12, 0.02, 0, 0.01, 0, K.metal(0x9aa0a6, 0.3), { seg: 24 });
      P.tubo([[0, H - 0.05, 0], [0, H, 0.08], [0, H - 0.05, 0.22]], 0.02, cr, { curvo: true }); P.cil(0.11, 0.11, 0.012, 0, H - 0.07, 0.24, cr, { seg: 32 }); P.cilDeitado(0.015, 0.06, 'z', 0, 0.45, 0.04, cr); P.cilDeitado(0.02, 0.012, 'x', 0.03, 1.1, 0, cr); return;
    }
  }
  function regChuveiros() {
    const d = OD() && OD().REG && OD().REG['chuveiro-eletrico']; if (!d) return false; if (d._c360) return true; d._c360 = true;
    const add = (k, rot, w, dd, h, t) => { d.modelos[k] = { rotulo: rot, w, d: dd, h, build: (P, c) => chuveiroNovo(P, c, t) }; };
    add('cano360', 'Chuveiro simples de cano com crivo de metal (sem aquecimento)', 0.1, 0.25, 2.1, 'cano');
    add('plastico360', 'Chuveiro de plástico simples (frio) — crivo Ø 11 cm', 0.12, 0.3, 2.1, 'plastico');
    add('economico360', 'Chuveiro elétrico econômico 4.500 W, 3 temperaturas', 0.14, 0.3, 2.15, 'economico');
    add('redondo360', 'Chuveiro de parede redondo de inox Ø 20 cm (aquecimento central)', 0.2, 0.45, 2.15, 'redondo');
    add('barra360', 'Ducha de mão com barra deslizante e mangueira', 0.15, 0.15, 1.9, 'barra');
    add('piscina360', 'Chuveiro de coluna para área externa / piscina, com lava-pés', 0.3, 0.4, 2.2, 'piscina');
    return true;
  }

  (function tentar(n) { const r = [regColchao(), regRoupeiro(), regFruteiras(), regGeladeira(), regChuveiros()]; if (r.some((x) => !x) && n < 200) setTimeout(() => tentar(n + 1), 300); })(0);
  window.Casa360 = { MED, TIPOS_C, colchao, fruteira3, fruteiraIndustrial, fruteiraSuspensa, chuveiroNovo, partesMoveis };
})();
