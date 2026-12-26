/* =====================================================================================================================
 * js/objetos/grelha-portao-368.js — [368ª rodada, lote 4] GRELHAS DE CANALETA, CANTONEIRA (perfil L) de apoio, PORTÃO DE TUBOS (com os tubos e curvas
 * do corrimão "Alumínio (conexões roscadas)") e GRADE DE TUBOS — 4 objetos à parte, tudo com medidas editáveis na janela de propriedades.
 *
 * Pedido (resumido): grelha 1: largura 19,1 cm, espessura 6 mm, altura 2,5 cm, 75 vãos em 198,6 cm (76 barras de 6 mm). Grelha 2: largura 11,2 cm,
 * laterais 5 mm × 1,5 cm, barras 4,5 mm × 1,5 cm, 98 vãos em 236,3 cm (99 barras). Apoiadas em dois perfis L (aba horizontal 2 cm, aba vertical
 * rente ao topo da grelha) — os perfis L são objetos separados.
 * Portão: tela ondulada soldada em 4 perfis L (90 × 160,9 cm por fora, L de 2,6 cm × 4 mm), tubos de 6 cm com as curvas do corrimão nos cantos,
 * chapas embaixo 7 mm × 2,6 × 5,7 cm a 89,3 cm centro a centro (iguais até as pontas), em cima 5,5 cm, 3 chapas de lado 5,2 cm a 65,4 cm; tubo de
 * baixo a 6,7 cm do chão; chapa do cadeado 2,6 × 2,6 × 0,5 cm com furo de 1 cm. 2 dobradiças de tubo de 6,9 cm que deslizam no tubo, extrusões de
 * 1,2 cm em cima e embaixo, chapa de ligação 5 cm × 7 mm × 3,2 cm, 36,5 cm do chão até a base da chapa de baixo. Haste de fechamento: tubo de 6 cm
 * com 2 chapas em T aparafusadas na parede (parte da parede 19,9 × 5 × 0,6 cm, parte do tubo 6,8 cm × 5 cm × 6 mm), 138,1 cm entre elas, a de baixo
 * a 25,2 cm do chão, chapa do cadeado a 96,7 cm (alinhada com a do portão), tampa em cima. Grade (objeto à parte): perfis L 40 × 149 cm (2,6 × 2,6,
 * chapa de 4 mm), chapas em cima/embaixo a 30,2 cm, 3 chapas de lado a 59,3 cm com 5,4 cm, curvas nos cantos, topo alinhado com o portão,
 * cantoneiras de parede opcionais. Propriedade do portão: do lado das dobradiças, a grade (largura controlável) ou só uma haste vertical.
 * JavaScript global puro; file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const AMARELO = 0xf2c200;

  /* ─────────────────────────── utilidades ─────────────────────────── */
  const num = (v, d) => { const n = parseFloat(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) ? n : d; };
  function cfgDe(o, chave, pad) { const c = Object.assign({}, pad, (o && o[chave]) || {}); Object.keys(pad).forEach((k) => { if (typeof pad[k] === 'number') c[k] = num(c[k], pad[k]); }); return c; }
  /** campos numéricos (em cm na tela, m no objeto) + caixas de seleção */
  function campos(id, titulo, defs, c, extra) {
    return '<div class="map-panel-section" id="' + id + '"><div class="map-panel-section-title">' + titulo + '</div>' + defs.map(([k, rot, tipo, op]) => {
      if (tipo === 'bool') return '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-c368="' + k + '"' + (c[k] ? ' checked' : '') + '><span>' + rot + '</span></label>';
      if (tipo === 'sel') return '<label class="map-panel-field"><span>' + rot + '</span><select data-c368="' + k + '">' + op.map(([v, r]) => '<option value="' + v + '"' + (String(c[k]) === String(v) ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>';
      const cm = tipo !== 'n' && tipo !== 'g'; const v = cm ? +(c[k] * 100).toFixed(2) : c[k];
      return '<label class="map-panel-field"><span>' + rot + (cm ? ' (cm)' : tipo === 'g' ? ' (°)' : '') + '</span><input type="number" step="' + (cm ? '0.1' : '1') + '" data-c368="' + k + '" data-cm="' + (cm ? 1 : 0) + '" value="' + v + '"></label>';
    }).join('') + (extra || '') + '</div>';
  }
  function ligar(panel, id, chave, o, pad, salvar) {
    const s = panel.querySelector('#' + id); if (!s) return;
    s.addEventListener('change', (e) => {
      const k = e.target.getAttribute('data-c368'); if (!k) return; const c = cfgDe(o, chave, pad);
      if (e.target.type === 'checkbox') c[k] = e.target.checked; else if (e.target.tagName === 'SELECT') c[k] = e.target.value; else { const v = num(e.target.value, NaN); if (!Number.isFinite(v)) return; c[k] = e.target.getAttribute('data-cm') === '1' ? v / 100 : v; }
      salvar({ [chave]: c });
    });
  }

  /* ─────────────────────────── GRELHAS ─────────────────────────── */
  const GRELHAS = {
    m1: { rotulo: 'Grelha 19,1 cm — barras de 6 mm, 76 barras em 198,6 cm', largura: 0.191, comprimento: 1.986, altura: 0.025, lateral: 0.006, lateralAlt: 0.025, barra: 0.006, barraAlt: 0.025, barras: 76 },
    m2: { rotulo: 'Grelha 11,2 cm — laterais 5 mm, barras de 4,5 mm, 99 barras em 236,3 cm', largura: 0.112, comprimento: 2.363, altura: 0.015, lateral: 0.005, lateralAlt: 0.015, barra: 0.0045, barraAlt: 0.015, barras: 99 },
  };
  const padGrelha = (m) => { const g = GRELHAS[m] || GRELHAS.m1; return { largura: g.largura, comprimento: g.comprimento, lateral: g.lateral, lateralAlt: g.lateralAlt, barra: g.barra, barraAlt: g.barraAlt, barras: g.barras, cor: 'ferrugem' }; };
  const COR_GR = { ferrugem: [0x6b3a1f, 0.85, 0.35], preta: [0x1f2023, 0.6, 0.5], galvanizada: [0x9aa0a6, 0.45, 0.8], amarela: [AMARELO, 0.5, 0.2] };
  function matGrelha(K, cor) { const c = COR_GR[cor] || COR_GR.ferrugem; return K.metal(c[0], c[1]); }
  function buildGrelha(P, ctx) {
    const { obj, K } = ctx, mid = (obj && obj.modelo) || 'm1', c = cfgDe(obj, 'grelha368', padGrelha(mid)), m = matGrelha(K, c.cor);
    const L = c.comprimento, W = c.largura, n = Math.max(2, Math.round(c.barras));
    /* comprimento ao longo de x (como no 2D, a peça é comprida); laterais = barras chatas ao longo do comprimento */
    P.caixa(L, c.lateralAlt, c.lateral, 0, c.lateralAlt / 2, -W / 2 + c.lateral / 2, m, { semArred: true });
    P.caixa(L, c.lateralAlt, c.lateral, 0, c.lateralAlt / 2, W / 2 - c.lateral / 2, m, { semArred: true });
    const passo = (L - c.barra) / (n - 1), larg = W - 2 * c.lateral + 0.0004;
    for (let i = 0; i < n; i++) P.caixa(c.barra, c.barraAlt, larg, -L / 2 + c.barra / 2 + i * passo, c.lateralAlt - c.barraAlt / 2, 0, m, { semArred: true });
  }
  function painelGrelha(o) {
    const c = cfgDe(o, 'grelha368', padGrelha(o.modelo)), vao = (c.comprimento - c.barras * c.barra) / Math.max(1, c.barras - 1);
    return campos('gr368', '▦ Grelha de canaleta', [['largura', 'Largura'], ['comprimento', 'Comprimento'], ['lateral', 'Espessura das laterais'], ['lateralAlt', 'Altura das laterais'], ['barra', 'Espessura das barras'], ['barraAlt', 'Altura das barras'], ['barras', 'Número de barras', 'n'], ['cor', 'Acabamento', 'sel', [['ferrugem', 'Aço enferrujado'], ['preta', 'Pintada de preto'], ['galvanizada', 'Galvanizada'], ['amarela', 'Pintada de amarelo']]]], c,
      '<div style="font-size:11px;opacity:.75">' + (c.barras - 1) + ' vãos de ' + (vao * 100).toFixed(2).replace('.', ',') + ' cm. Apoie nas duas cantoneiras (objeto "Cantoneira de canaleta (perfil L)").</div>');
  }

  /* ─────────────────────────── CANTONEIRA (perfil L) ─────────────────────────── */
  const padCant = (m) => ({ comprimento: m === 'm2' ? 2.363 : 1.986, abaH: 0.02, abaV: (m === 'm2' ? 0.015 : 0.025) + 0.003, esp: 0.003, lado: 'esquerda', cor: 'ferrugem' });
  function buildCant(P, ctx) {
    const { obj, K } = ctx, c = cfgDe(obj, 'cantoneira368', padCant(obj && obj.modelo)), m = matGrelha(K, c.cor), s = c.lado === 'direita' ? -1 : 1;
    /* aba vertical encostada na parede da canaleta; aba horizontal para dentro, onde a grelha apoia */
    P.caixa(c.comprimento, c.abaV, c.esp, 0, c.abaV / 2, -s * (c.abaH / 2 - c.esp / 2), m, { semArred: true });
    P.caixa(c.comprimento, c.esp, c.abaH, 0, c.esp / 2, 0, m, { semArred: true });
  }
  function painelCant(o) { return campos('ct368', '∟ Cantoneira (perfil L)', [['comprimento', 'Comprimento'], ['abaH', 'Aba horizontal'], ['abaV', 'Aba vertical'], ['esp', 'Espessura'], ['lado', 'Lado da aba vertical', 'sel', [['esquerda', 'Esquerda (−z)'], ['direita', 'Direita (+z)']]], ['cor', 'Acabamento', 'sel', [['ferrugem', 'Aço enferrujado'], ['preta', 'Preta'], ['galvanizada', 'Galvanizada']]]], c0(o), '<div style="font-size:11px;opacity:.75">A grelha apoia na aba horizontal; a aba vertical fica rente ao topo da grelha (espessura + altura da grelha).</div>'); }
  const c0 = (o) => cfgDe(o, 'cantoneira368', padCant(o.modelo));

  /* ─────────────────────────── tubos e curvas do corrimão amarelo ─────────────────────────── */
  const TB = { d: 0.06, rb: 0.035, corpo: 0.066, colar: 0.07, colarL: 0.013, braco: 0.06 };
  function tuboV(P, m, x, y0, y1, z) { if (y1 - y0 > 0.001) P.cil(TB.d / 2, TB.d / 2, y1 - y0, x, (y0 + y1) / 2, z, m, { seg: 16 }); }
  function tuboH(P, m, x0, x1, y, z) { if (x1 - x0 > 0.001) P.cil(TB.d / 2, TB.d / 2, x1 - x0, (x0 + x1) / 2, y, z, m, { seg: 16, rz: Math.PI / 2 }); }
  /** curva roscada no canto (como a do corrimão): quarto de toro + 2 braços retos com colar nas bocas. canto (cx,cy); sx/sy = para onde vão os braços (±1) */
  function curva(P, T, m, cx, cy, z, sx, sy) {
    const rb = TB.rb, ang = sx > 0 ? (sy > 0 ? Math.PI : Math.PI / 2) : (sy > 0 ? -Math.PI / 2 : 0);
    /* o arco de 0..π/2 do TorusGeometry vai de +x a +y em volta do centro; o centro fica para dentro do canto */
    P.add(new T.TorusGeometry(rb, TB.corpo / 2, 12, 12, Math.PI / 2), m, cx + sx * rb, cy + sy * rb, z, { rz: ang });
    P.cil(TB.corpo / 2, TB.corpo / 2, TB.braco - rb, cx + sx * (rb + TB.braco) / 2, cy, z, m, { seg: 16, rz: Math.PI / 2 });
    P.cil(TB.corpo / 2, TB.corpo / 2, TB.braco - rb, cx, cy + sy * (rb + TB.braco) / 2, z, m, { seg: 16 });
    P.cil(TB.colar / 2, TB.colar / 2, TB.colarL, cx + sx * (TB.braco - TB.colarL / 2), cy, z, m, { seg: 18, rz: Math.PI / 2 });
    P.cil(TB.colar / 2, TB.colar / 2, TB.colarL, cx, cy + sy * (TB.braco - TB.colarL / 2), z, m, { seg: 18 });
  }
  /** moldura de tubo retangular com as 4 curvas (centros dos tubos em x0..x1, y0..y1) */
  function molduraTubo(P, T, m, x0, x1, y0, y1, z) {
    const b = TB.braco;
    tuboV(P, m, x0, y0 + b, y1 - b, z); tuboV(P, m, x1, y0 + b, y1 - b, z); tuboH(P, m, x0 + b, x1 - b, y0, z); tuboH(P, m, x0 + b, x1 - b, y1, z);
    curva(P, T, m, x0, y0, z, 1, 1); curva(P, T, m, x1, y0, z, -1, 1); curva(P, T, m, x0, y1, z, 1, -1); curva(P, T, m, x1, y1, z, -1, -1);
  }
  /* tela ondulada soldada (textura com recorte) — fios ondulados nas duas direções */
  const MALHA = {};
  /* [369ª] "dependendo do ângulo em que se olha (um ângulo bem inclinado) [...] não dá para ver a textura ondulada. Ela some." — os mipmaps
     automáticos faziam a média do recorte (fio fino + furo) e, de longe ou rasante, o alfa caía abaixo do alphaTest: a tela sumia. Agora cada
     nível do mipmap é DESENHADO no próprio tamanho com o fio de pelo menos ~1,6 px (a cobertura se mantém) e a anisotropia vai ao máximo. */
  function desenharMalha(n) {
    const cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d'); g.clearRect(0, 0, n, n);
    const s = n / 128; g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(1.6, 13 * s); g.lineCap = 'round';
    const onda = (horiz) => { g.beginPath(); for (let t = 0; t <= 128; t += 4) { const w = Math.sin(t / 128 * Math.PI * 4) * 3, a = t * s, b = (64 + w) * s; if (horiz) { if (t === 0) g.moveTo(a, b); else g.lineTo(a, b); } else { if (t === 0) g.moveTo(b, a); else g.lineTo(b, a); } } g.stroke(); };
    onda(true); onda(false); if (n <= 2) { g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(0, 0, n, n); }
    return cv;
  }
  function matMalha(T, cor, passo) {
    const k = cor + '_' + passo; if (MALHA[k]) return MALHA[k];
    const cv = desenharMalha(128);
    const tx = new T.CanvasTexture(cv); tx.wrapS = tx.wrapT = T.RepeatWrapping;
    try { const niveis = []; for (let n = 128; n >= 1; n >>= 1) niveis.push(n === 128 ? cv : desenharMalha(n)); tx.mipmaps = niveis; tx.generateMipmaps = false; tx.minFilter = T.LinearMipmapLinearFilter; } catch (e) { /* ignora */ }
    try { const E = window.View3D && View3D._engine, R = E && E.renderer; tx.anisotropy = R && R.capabilities ? Math.min(16, R.capabilities.getMaxAnisotropy() || 8) : 8; } catch (e) { tx.anisotropy = 8; }
    const m = new T.MeshStandardMaterial({ color: cor, map: tx, alphaMap: tx, transparent: false, alphaTest: 0.2, alphaToCoverage: true, side: T.DoubleSide, roughness: 0.5, metalness: 0.3 });
    m.userData.passo = passo; MALHA[k] = m; return m;
  }
  function tela(P, T, cor, w, h, x, y, z, passo) {
    const g = new T.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / passo, uv.getY(i) * h / passo);
    P.add(g, matMalha(T, cor, passo), x, y, z);
  }
  /** quadro de 4 perfis L (aba no plano da tela + aba perpendicular em z), cantos a 45° vistos como meia-esquadria (caixas sobrepostas) */
  function quadroL(P, m, x0, x1, y0, y1, z, a, e) {
    const w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    /* aba no plano (largura a, espessura e) */
    P.caixa(w, a, e, cx, y0 + a / 2, z, m, { semArred: true }); P.caixa(w, a, e, cx, y1 - a / 2, z, m, { semArred: true });
    P.caixa(a, h - 2 * a, e, x0 + a / 2, cy, z, m, { semArred: true }); P.caixa(a, h - 2 * a, e, x1 - a / 2, cy, z, m, { semArred: true });
    /* aba perpendicular (na borda de fora, para +z) */
    const zp = z + a / 2 - e / 2;
    P.caixa(w, e, a, cx, y0 + e / 2, zp, m, { semArred: true }); P.caixa(w, e, a, cx, y1 - e / 2, zp, m, { semArred: true });
    P.caixa(e, h - 2 * e, a, x0 + e / 2, cy, zp, m, { semArred: true }); P.caixa(e, h - 2 * e, a, x1 - e / 2, cy, zp, m, { semArred: true });
  }
  /** chapas de ligação (tubo ↔ quadro L): n chapas a 'dist' centro a centro, centradas em c; ao longo de 'eixo' */
  function chapas(P, m, n, dist, c, fixo, comp, horiz, z, esp, larg) {
    for (let i = 0; i < n; i++) {
      const p = c + (i - (n - 1) / 2) * dist;
      if (horiz) P.caixa(larg, comp, esp, p, fixo, z, m, { semArred: true });   /* chapa vertical entre tubo de baixo/cima e o quadro */
      else P.caixa(comp, larg, esp, fixo, p, z, m, { semArred: true });         /* chapa horizontal entre tubo do lado e o quadro */
    }
  }
  /** chapa do cadeado 2,6 × 2,6 × 0,5 cm com furo de 1 cm */
  function chapaCadeado(P, T, m, x, y, z, s, lado, furo, esp) {
    const sh = new T.Shape(); sh.moveTo(-lado / 2, -lado / 2); sh.lineTo(lado / 2, -lado / 2); sh.lineTo(lado / 2, lado / 2); sh.lineTo(-lado / 2, lado / 2); sh.closePath();
    const hole = new T.Path(); hole.absarc(s * lado * 0.12, 0, furo / 2, 0, Math.PI * 2, true); sh.holes.push(hole);
    const g = new T.ExtrudeGeometry(sh, { depth: esp, bevelEnabled: false, curveSegments: 16 }); g.translate(0, 0, -esp / 2);
    P.add(g, m, x, y, z);
  }

  /* ─────────────────────────── GRADE (também usada pelo portão do lado das dobradiças) ─────────────────────────── */
  const padGrade = () => ({ larguraL: 0.40, alturaL: 1.49, aba: 0.026, esp: 0.004, chapaLado: 0.054, chapasTopo: 2, distTopo: 0.302, chapasLado: 3, distLado: 0.593, topo: 1.908, yTuboBaixo: 0.097, passo: 0.05, cantoneiras: false, cantoneirasN: 2, cantoneiraComp: 0.10, ladoParede: 'esquerda', ateChao: true });
  /** constrói a grade com o tubo da DIREITA em x = xd (centro); devolve o x do tubo da esquerda */
  function grade(P, T, K, c, xd, z) {
    const m = K.pintado(AMARELO), r = TB.d / 2;
    const yT = c.topo - r, Ltop = yT - r - c.chapaLado, Lbot = Ltop - c.alturaL, yB = Math.min(c.yTuboBaixo, Lbot - r - 0.01);
    const xLd = xd - r - c.chapaLado, xLe = xLd - c.larguraL, xe = xLe - c.chapaLado - r;
    if (c.ateChao !== false) {   /* [369ª] "os tubos verticais vão até o chão" (foto 'grade de tubos e perfis em L'): curvas só em cima; o tubo de baixo encosta nos verticais */
      const b = TB.braco; tuboV(P, m, xe, 0, yT - b, z); tuboV(P, m, xd, 0, yT - b, z); tuboH(P, m, xe + b, xd - b, yT, z); curva(P, T, m, xe, yT, z, 1, -1); curva(P, T, m, xd, yT, z, -1, -1);
      tuboH(P, m, xe + r * 0.9, xd - r * 0.9, yB, z);
    } else molduraTubo(P, T, m, xe, xd, yB, yT, z);
    quadroL(P, m, xLe, xLd, Lbot, Ltop, z, c.aba, c.esp);
    tela(P, T, AMARELO, c.larguraL - c.aba, c.alturaL - c.aba, (xLe + xLd) / 2, (Lbot + Ltop) / 2, z + 0.004, c.passo);
    const cx = (xLe + xLd) / 2, cy = (Lbot + Ltop) / 2;
    chapas(P, m, c.chapasTopo, c.distTopo, cx, yT - r - c.chapaLado / 2, c.chapaLado, true, z, 0.007, 0.026);
    const compB = Lbot - (yB + r); if (compB > 0.002) chapas(P, m, c.chapasTopo, c.distTopo, cx, yB + r + compB / 2, compB, true, z, 0.007, 0.026);
    chapas(P, m, c.chapasLado, c.distLado, cy, xLe - c.chapaLado / 2, c.chapaLado, false, z, 0.007, 0.026);
    chapas(P, m, c.chapasLado, c.distLado, cy, xLd + c.chapaLado / 2, c.chapaLado, false, z, 0.007, 0.026);
    if (c.cantoneiras) {   /* cantoneiras em L do tubo de fora até a parede (perpendicular ao plano da grade) */
      const xs = c.ladoParede === 'direita' ? xd : xe, n = Math.max(1, Math.round(c.cantoneirasN));
      for (let i = 0; i < n; i++) { const y = yB + (yT - yB) * (n === 1 ? 0.5 : 0.15 + 0.7 * i / (n - 1)); P.caixa(0.03, 0.004, c.cantoneiraComp, xs, y, z - r - c.cantoneiraComp / 2, m, { semArred: true }); P.caixa(0.004, 0.03, c.cantoneiraComp, xs + 0.013, y + 0.015, z - r - c.cantoneiraComp / 2, m, { semArred: true }); P.caixa(0.05, 0.05, 0.004, xs, y + 0.01, z - r - c.cantoneiraComp, m, { semArred: true }); }
    }
    return xe;
  }
  function larguraGrade(c) { return TB.d + 2 * c.chapaLado + c.larguraL; }   /* de centro a centro dos tubos + 1 diâmetro */
  function buildGrade(P, ctx) { const { obj, T, K } = ctx, c = cfgDe(obj, 'grade368', padGrade()); const w = larguraGrade(c); grade(P, T, K, c, w / 2 - TB.d / 2 + 0, 0); }
  const camposGrade = [['larguraL', 'Largura do quadro L'], ['alturaL', 'Altura do quadro L'], ['aba', 'Aba do L'], ['esp', 'Chapa do L'], ['chapaLado', 'Chapas de ligação (comprimento)'], ['chapasTopo', 'Chapas em cima/embaixo', 'n'], ['distTopo', 'Distância entre elas'], ['chapasLado', 'Chapas de cada lado', 'n'], ['distLado', 'Distância entre elas (lado)'], ['topo', 'Topo do tubo (do chão)'], ['yTuboBaixo', 'Centro do tubo de baixo (do chão)'], ['passo', 'Malha da tela'], ['cantoneiras', 'Cantoneiras de parede', 'bool'], ['cantoneirasN', 'Quantas cantoneiras', 'n'], ['cantoneiraComp', 'Comprimento da cantoneira'], ['ladoParede', 'Parede de que lado', 'sel', [['esquerda', 'Esquerda'], ['direita', 'Direita']]], ['ateChao', 'Tubos verticais até o chão (curvas só em cima)', 'bool']];

  /* ─────────────────────────── PORTÃO ─────────────────────────── */
  const padPortao = () => ({ larguraL: 0.90, alturaL: 1.609, aba: 0.026, esp: 0.004, yTuboBaixo: 0.067, chapaBaixo: 0.057, chapaCima: 0.055, chapaLado: 0.052, chapasBaixo: 2, distBaixo: 0.45 /* [369ª] mais para o centro (a 1/4 da largura de cada ponta), não nas extremidades */, chapasLado: 3, distLado: 0.654, passo: 0.05,
    cadeado: 0.967, dobAlt: 0.069, dobExt: 0.012, dobLig: 0.05, dobBase: 0.365, dobBase2: 1.45, ladoDob: 'haste', gradeLargura: 0.40, haste: true, hasteAlt: 2.02, chapaT1: 0.252, chapaTDist: 1.381, abre: 1 });
  function dimsPortao(c) {
    const r = TB.d / 2, yB = c.yTuboBaixo + r, Lb = yB + r + c.chapaBaixo, Lt = Lb + c.alturaL, yT = Lt + c.chapaCima + r;
    const xLe = r + c.chapaLado, xLd = xLe + c.larguraL, xF = xLd + c.chapaLado + r;   /* x relativos ao tubo das dobradiças (0) */
    return { r, yB, Lb, Lt, yT, xLe, xLd, xF, topo: yT + r };
  }
  function buildPortao(P, ctx) {
    const { obj, T, K } = ctx, c = cfgDe(obj, 'portao368', padPortao()), D = dimsPortao(c), m = K.pintado(AMARELO), r = D.r, z = 0;
    const xFix = -(TB.colar / 2 + 0.005) - c.dobLig - r;       /* tubo fixo do lado das dobradiças */
    const xPoste = D.xF + r + 0.026 + r;                       /* haste de fechamento: as chapas do cadeado se encontram */
    const span0 = c.ladoDob === 'grade' ? xFix - larguraGrade({ chapaLado: 0.054, larguraL: c.gradeLargura }) + r : xFix - r;
    const span1 = c.haste ? xPoste + r : D.xF + r, ox = -(span0 + span1) / 2;   /* centraliza tudo no objeto */
    /* ── folha (gira em volta do tubo das dobradiças) ── */
    P.sub(ox, 0, 0, { movel: { chave: 'portao', tipo: 'porta', eixo: 'y', angulo: -1.6 * (c.abre >= 0 ? 1 : -1), rotulos: ['abrir o portão', 'fechar o portão'] } }, (Q) => {
      molduraTubo(Q, T, m, 0, D.xF, D.yB, D.yT, z);
      quadroL(Q, m, D.xLe, D.xLd, D.Lb, D.Lt, z, c.aba, c.esp);
      tela(Q, T, AMARELO, c.larguraL - c.aba, c.alturaL - c.aba, (D.xLe + D.xLd) / 2, (D.Lb + D.Lt) / 2, z + 0.004, c.passo);
      const cx = (D.xLe + D.xLd) / 2, cy = (D.Lb + D.Lt) / 2;
      chapas(Q, m, c.chapasBaixo, c.distBaixo, cx, D.yB + r + c.chapaBaixo / 2, c.chapaBaixo, true, z, 0.007, 0.026);
      chapas(Q, m, c.chapasBaixo, c.distBaixo, cx, D.yT - r - c.chapaCima / 2, c.chapaCima, true, z, 0.007, 0.026);
      chapas(Q, m, c.chapasLado, c.distLado, cy, D.xLe - c.chapaLado / 2, c.chapaLado, false, z, 0.007, 0.026);
      chapas(Q, m, c.chapasLado, c.distLado, cy, D.xLd + c.chapaLado / 2, c.chapaLado, false, z, 0.007, 0.026);
      chapaCadeado(Q, T, m, D.xF + r + 0.013, c.cadeado, z + 0.0025, -1, 0.026, 0.01, 0.005);
    });
    /* ── dobradiças de tubo (luvas que deslizam no tubo da folha) + chapa de ligação ao tubo fixo ── */
    [c.dobBase, c.dobBase2].forEach((yb) => {
      const yc = yb + 0.016; const rl = TB.colar / 2 + 0.005;
      P.cil(rl, rl, c.dobAlt, ox, yc, z, m, { seg: 20, aberto: true }); P.add(new T.RingGeometry(TB.d / 2, rl, 20), m, ox, yc + c.dobAlt / 2, z, { rx: -Math.PI / 2 }); P.add(new T.RingGeometry(TB.d / 2, rl, 20), m, ox, yc - c.dobAlt / 2, z, { rx: Math.PI / 2 });
      P.cil(TB.d / 2 + 0.003, TB.d / 2 + 0.003, c.dobExt, ox, yc + c.dobAlt / 2 + c.dobExt / 2, z, m, { seg: 18 });   /* extrusões (colar) em cima e embaixo */
      P.cil(TB.d / 2 + 0.003, TB.d / 2 + 0.003, c.dobExt, ox, yc - c.dobAlt / 2 - c.dobExt / 2, z, m, { seg: 18 });
      P.caixa(c.dobLig + 0.01, 0.032, 0.007, ox - rl - c.dobLig / 2 + 0.005, yb + 0.016, z, m, { semArred: true });
    });
    /* ── lado das dobradiças: haste simples ou a grade ── */
    if (c.ladoDob === 'grade') { const cg = Object.assign(padGrade(), { larguraL: c.gradeLargura, topo: D.topo, yTuboBaixo: D.yB }); grade(P, T, K, cg, ox + xFix, z); }
    else { tuboV(P, m, ox + xFix, 0, D.topo - 0.03, z); tampa(P, m, ox + xFix, D.topo - 0.03, z); }
    /* ── haste de fechamento com 2 chapas em T na parede e a chapa do cadeado ── */
    if (c.haste) {
      const xp = ox + xPoste; tuboV(P, m, xp, 0, c.hasteAlt - 0.04, z); tampa(P, m, xp, c.hasteAlt - 0.04, z);
      [c.chapaT1, c.chapaT1 + c.chapaTDist].forEach((y) => {
        const yc = y + 0.025, xw = xp + r + 0.068;
        P.caixa(0.068, 0.05, 0.006, xp + r + 0.034, yc, z, m, { semArred: true });            /* parte do tubo (6,8 × 5 × 0,6) */
        P.caixa(0.006, 0.05, 0.199, xw + 0.003, yc, z, m, { semArred: true });                 /* parte da parede (19,9 × 5 × 0,6) */
        [-0.08, 0.08].forEach((dz) => P.cil(0.006, 0.006, 0.004, xw + 0.008, yc, z + dz, K.metal(0x8a8f96, 0.4), { seg: 10, rz: Math.PI / 2 }));   /* parafusos */
      });
      chapaCadeado(P, T, m, xp - r - 0.013, c.cadeado, z - 0.0025, 1, 0.026, 0.01, 0.005);
    }
  }
  /** tampa da haste (como na foto: copo arredondado um pouco mais largo que o tubo) */
  function tampa(P, m, x, y, z) {
    const R = TB.d / 2 + 0.004; P.cil(R, R, 0.04, x, y + 0.02, z, m, { seg: 20 });
    P.add(new (P.T.SphereGeometry)(R, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), m, x, y + 0.04, z, { sy: 0.35 });
  }
  const camposPortao = [['larguraL', 'Largura do quadro L (tela)'], ['alturaL', 'Altura do quadro L'], ['aba', 'Aba do L'], ['esp', 'Chapa do L'], ['yTuboBaixo', 'Do chão ao tubo de baixo'], ['chapaBaixo', 'Chapas de baixo'], ['chapaCima', 'Chapas de cima'], ['chapaLado', 'Chapas do lado'], ['chapasBaixo', 'Chapas em cima/embaixo', 'n'], ['distBaixo', 'Distância entre elas'], ['chapasLado', 'Chapas de cada lado', 'n'], ['distLado', 'Distância entre elas (lado)'], ['passo', 'Malha da tela'], ['cadeado', 'Chapa do cadeado (do chão)'],
    ['dobAlt', 'Dobradiça: altura da luva'], ['dobExt', 'Dobradiça: extrusões'], ['dobLig', 'Dobradiça: chapa de ligação'], ['dobBase', 'Dobradiça de baixo (do chão à chapa)'], ['dobBase2', 'Dobradiça de cima (do chão à chapa)'],
    ['ladoDob', 'Lado das dobradiças', 'sel', [['haste', 'Haste vertical simples'], ['grade', 'Grade de tubos']]], ['gradeLargura', 'Largura da grade (quadro L)'], ['haste', 'Haste de fechamento', 'bool'], ['hasteAlt', 'Altura da haste'], ['chapaT1', 'Chapa em T de baixo (do chão)'], ['chapaTDist', 'Distância entre as chapas em T'], ['abre', 'Abre para (+1 / −1)', 'n']];

  /* ─────────────────────────── registro ─────────────────────────── */
  function registrar(n) {
    const CC = window.CatalogoCasa, OD = window.ObjDet; if (!CC || !CC.reg || !OD) { if (n < 200) setTimeout(() => registrar(n + 1), 250); return; } if (OD.REG['grelha-canaleta368']) return;
    CC.reg('grelha-canaleta368', { rotulo: 'Grelha de canaleta (barras de aço)', icone: '▦', cat: 'estrutura', semEmpilhar: false, modelos: Object.fromEntries(Object.entries(GRELHAS).map(([k, g]) => [k, { rotulo: g.rotulo, w: g.comprimento, d: g.largura, h: g.altura, build: buildGrelha }])), painelExtra: painelGrelha, wireExtra: (pn, o, ctx, s) => ligar(pn, 'gr368', 'grelha368', o, padGrelha(o.modelo), s) });
    CC.reg('cantoneira-canaleta368', { rotulo: 'Cantoneira de canaleta (perfil L de apoio da grelha)', icone: '∟', cat: 'estrutura', modelos: { m1: { rotulo: 'Para a grelha de 19,1 cm (L 2 × 2,8 cm, 198,6 cm)', w: 1.986, d: 0.02, h: 0.028, build: buildCant }, m2: { rotulo: 'Para a grelha de 11,2 cm (L 2 × 1,8 cm, 236,3 cm)', w: 2.363, d: 0.02, h: 0.018, build: buildCant } }, painelExtra: painelCant, wireExtra: (pn, o, ctx, s) => ligar(pn, 'ct368', 'cantoneira368', o, padCant(o.modelo), s) });
    const Dp = dimsPortao(padPortao());
    CC.reg('portao-tubos368', { rotulo: 'Portão de tubos (tubos e curvas do corrimão amarelo, tela ondulada em perfis L)', icone: '🚪', cat: 'estrutura', semEmpilhar: true, modelos: { tela: { rotulo: 'Tela ondulada 90 × 160,9 cm, dobradiças de tubo e haste de fechamento', w: Dp.xF + 0.3, d: 0.12, h: 2.02, build: buildPortao } },
      painelExtra: (o) => campos('pt368', '🚪 Portão de tubos', camposPortao, cfgDe(o, 'portao368', padPortao()), '<div style="font-size:11px;opacity:.75">No 3D: E abre/fecha a folha. A grade avulsa é o objeto "Grade de tubos".</div>'), wireExtra: (pn, o, ctx, s) => ligar(pn, 'pt368', 'portao368', o, padPortao(), s) });
    CC.reg('grade-tubos368', { rotulo: 'Grade de tubos (tela em perfis L, curvas do corrimão amarelo)', icone: '▥', cat: 'estrutura', semEmpilhar: true, modelos: { g40: { rotulo: 'Quadro L 40 × 149 cm, topo alinhado com o portão', w: larguraGrade(padGrade()), d: 0.08, h: 1.908, build: buildGrade } },
      painelExtra: (o) => campos('gt368', '▥ Grade de tubos', camposGrade, cfgDe(o, 'grade368', padGrade())), wireExtra: (pn, o, ctx, s) => ligar(pn, 'gt368', 'grade368', o, padGrade(), s) });
  }
  registrar(0);
  window.GrelhaPortao368 = { GRELHAS, padPortao, padGrade, dimsPortao, larguraGrade };
})();
