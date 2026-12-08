/* =====================================================================================================================
 * js/objetos/od-piso-patamares.js — [264ª rodada, 20/10/2026] PISO EM PATAMARES (arquibancada de madeira) — tipo 'piso-patamares'.
 *
 * Pedido (verbatim): "####### arquibancada (Piso em patamares) ####### Esta arquibancada da foto tem altura total do degrau de 15,3cm. e é
 * de madeira. Espessura da tábua de 1,9cm (faz parte da altura total). A tábua da parte de cima do degrau projeta-se para fora 1cm. Se
 * estende em profundidade 90,5cm."
 *
 * Cada patamar (degrau largo onde ficam as cadeiras longarinas) tem: o ESPELHO (tábua vertical de 1,9 cm, do patamar de baixo até a tábua de
 * cima) e o PISO de tábuas corridas no sentido da largura (1,9 cm, faz parte dos 15,3 cm), com a tábua da frente saindo 1 cm para fora do
 * espelho (bocel); profundidade de 90,5 cm. Os patamares sobem para trás (−z); a frente (+z) fica no piso da sala.
 *   • Laterais e fundo fechados com tábuas (perfil em escada) — encostado na parede ou solto.
 *   • Corredor opcional (como o das fotos): degraus intermediários (metade da altura e da profundidade) numa faixa da largura, com as
 *     laterais dos patamares fechando o corredor dos dois lados.
 *   • Chão andável no 3D: Mapping.objectTopHeightAt devolve o topo do degrau sob o ponto (como na escada).
 * Painel: nº de patamares, altura do degrau, espessura da tábua, bocel, profundidade, largura das tábuas, corredor (sim/não, largura, posição).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TIPO = 'piso-patamares';
  /* [266ª] + acabamento ('madeira' | 'carpete', corCarpete), forma da FRENTE dos patamares ('reta' | 'arco' | 'poligonal', flecha em m —
     positiva = barriga para a frente —, arestas da poligonal) e DEGRAUS AVULSOS (s.degraus: [{ x, z, w, d, h, el, rot, forma, c, arestas }]) */
  const PAD = { n: 3, h: 0.153, e: 0.019, bocel: 0.01, p: 0.905, tabua: 0.1, corredor: false, larguraCorredor: 1.0, posCorredor: 0.5, acabamento: 'madeira', corCarpete: '#2c4f86', frente: 'reta', flecha: 0.6, arestas: 5, degraus: [] };
  const cfg = (o) => { const s = Object.assign({}, PAD, (o && o.patamares) || {}); s.flecha = Math.max(-3, Math.min(3, Number.isFinite(+s.flecha) ? +s.flecha : PAD.flecha)); s.arestas = Math.max(2, Math.min(24, Math.round(+s.arestas) || 5)); if (!['reta', 'arco', 'poligonal'].includes(s.frente)) s.frente = 'reta'; s.degraus = Array.isArray(s.degraus) ? s.degraus : []; s.n = Math.max(1, Math.min(20, Math.round(+s.n) || 1)); s.h = Math.max(0.05, Math.min(1, +s.h || PAD.h)); s.e = Math.max(0.008, Math.min(s.h * 0.5, +s.e || PAD.e)); s.bocel = Math.max(0, Math.min(0.05, +s.bocel)); s.p = Math.max(0.2, Math.min(3, +s.p || PAD.p)); s.tabua = Math.max(0.05, Math.min(0.4, +s.tabua || PAD.tabua)); return s; };
  const barriga = (s) => (s.frente === 'reta' ? 0 : Math.max(0, s.flecha));   /* quanto a frente curva avança além das laterais */
  const medidasDe = (s) => ({ d: s.n * s.p + s.bocel + barriga(s), h: s.n * s.h });
  /** faixas da largura: [{ x0, x1, aisle }] (corredor no meio quando ligado) */
  function faixas(s, W) {
    if (!s.corredor) return [{ x0: -W / 2, x1: W / 2, aisle: false }];
    const wc = Math.max(0.4, Math.min(W - 0.4, +s.larguraCorredor || 1)), c = -W / 2 + wc / 2 + (W - wc) * Math.max(0, Math.min(1, +s.posCorredor)), a0 = c - wc / 2, a1 = c + wc / 2, out = [];
    if (a0 > -W / 2 + 0.05) out.push({ x0: -W / 2, x1: a0, aisle: false });
    out.push({ x0: a0, x1: a1, aisle: true });
    if (a1 < W / 2 - 0.05) out.push({ x0: a1, x1: W / 2, aisle: false });
    return out;
  }
  /** degraus de uma faixa: [{ zf (face do espelho), zb (fundo), y (topo da tábua) }] — o corredor tem 2 degraus por patamar */
  function degraus(s, D, aisle) {
    const k = aisle ? 2 : 1, h = s.h / k, p = s.p / k, out = [], zF = D / 2 - s.bocel - barriga(s);
    for (let i = 1; i <= s.n * k; i++) out.push({ zf: zF - (i - 1) * p, zb: zF - i * p, y: i * h, h, p });
    return out;
  }
  /** [266ª] deslocamento da frente em x (0 nas laterais da largura total W, `flecha` no meio): arco de círculo ou poligonal inscrita nele */
  function curvaFrente(s, W) {
    if (s.frente === 'reta' || Math.abs(s.flecha) < 1e-4) return () => 0;
    const f = s.flecha, a = Math.abs(f), c = W / 2, R = (c * c + a * a) / (2 * a), arco = (x) => { const u = Math.max(-c, Math.min(c, x)); return Math.sign(f) * (Math.sqrt(Math.max(0, R * R - u * u)) - (R - a)); };
    if (s.frente === 'arco') return arco;
    const n = s.arestas, xs = []; for (let i = 0; i <= n; i++) { const t = -1 + 2 * i / n, ang = Math.asin(Math.max(-1, Math.min(1, c / R))) * t; xs.push(R * Math.sin(ang)); }   /* vértices igualmente espaçados no ângulo */
    const ys = xs.map(arco);
    return (x) => { const u = Math.max(-c, Math.min(c, x)); for (let i = 0; i < n; i++) if (u <= xs[i + 1] + 1e-9) { const t = (u - xs[i]) / Math.max(1e-9, xs[i + 1] - xs[i]); return ys[i] + (ys[i + 1] - ys[i]) * t; } return ys[n]; };
  }
  /** pontos de x amostrados numa faixa [x0, x1] (inclui os vértices da poligonal) */
  function amostrasX(s, W, x0, x1) {
    const out = [x0], n = s.frente === 'reta' ? 1 : s.frente === 'arco' ? Math.max(2, Math.ceil((x1 - x0) / 0.1)) : 0;
    if (s.frente === 'poligonal') { const c = W / 2, f = Math.abs(s.flecha) || 1e-4, R = (c * c + f * f) / (2 * f); for (let i = 1; i < s.arestas; i++) { const ang = Math.asin(Math.min(1, c / R)) * (-1 + 2 * i / s.arestas), x = R * Math.sin(ang); if (x > x0 + 1e-4 && x < x1 - 1e-4) out.push(x); } }
    else for (let i = 1; i < n; i++) out.push(x0 + (x1 - x0) * i / n);
    out.push(x1); return out.sort((a, b) => a - b);
  }
  function texCarpete(K, hex) {
    const cor = /^#[0-9a-f]{6}$/i.test(hex || '') ? hex : '#2c4f86';
    return K.textura('carpete_' + cor, (g, w, h) => {
      g.fillStyle = cor; g.fillRect(0, 0, w, h); const r = parseInt(cor.slice(1, 3), 16), gg = parseInt(cor.slice(3, 5), 16), b = parseInt(cor.slice(5, 7), 16);
      for (let i = 0; i < 9000; i++) { const k = (Math.random() * 46 - 23) | 0; g.fillStyle = 'rgba(' + Math.max(0, Math.min(255, r + k)) + ',' + Math.max(0, Math.min(255, gg + k)) + ',' + Math.max(0, Math.min(255, b + k)) + ',0.55)'; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 1.5, 1 + Math.random() * 1.5); }
      for (let i = 0; i < 220; i++) { g.strokeStyle = 'rgba(255,255,255,0.05)'; g.beginPath(); const x = Math.random() * w, y = Math.random() * h; g.moveTo(x, y); g.bezierCurveTo(x + 6, y - 4, x + 10, y + 5, x + 16, y); g.stroke(); }
    }, 256, 256, { roughness: 0.98, metalness: 0 });
  }
  /** prisma vertical: polígono de planta [[x, z]…] (z = frente +), de y0 a y1 */
  function prismaPlanta(P, T, pts, y0, y1, mat, o) {
    if (pts.length < 3 || !(y1 - y0 > 1e-4)) return;
    let area = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; area += a[0] * (-b[1]) - b[0] * (-a[1]); }
    const lista = area < 0 ? pts.slice().reverse() : pts;
    const sh = new T.Shape(lista.map(([x, z]) => new T.Vector2(x, -z)));
    P.extrudar(sh, y1 - y0, 0, (y0 + y1) / 2, 0, mat, Object.assign({ rx: -Math.PI / 2, curva: 4 }, o || {}));
  }
  /** [266ª] construção por PRISMAS (frente em arco/poligonal e/ou carpete): cada degrau é um prisma de planta (frente curva → fundo) */
  function construirPrismas(P, c, s, m) {
    const { K, T, W, D, H, cor } = c, sy = H / m.h, sz = D / m.d, Dm = m.d, carp = s.acabamento === 'carpete';
    const fr = curvaFrente(s, W), matC = carp ? texCarpete(K, s.corCarpete) : null, madA = K.madeira(cor || 0x6e2f1c), madB = K.madeira(0x5a2416), madC = K.madeira(0x84402a), espelho = carp ? K.plastico(0x1d3459, 0.95) : null;
    faixas(s, W).forEach((f, fi) => {
      const xsA = amostrasX(s, W, f.x0, f.x1), dg = degraus(s, Dm, f.aisle);
      dg.forEach((d, i) => {
        const y0 = d.y - d.h, frente = (dz) => xsA.map((x) => [x, (d.zf + fr(x) + dz) * sz]), fundo = [[f.x1, (-Dm / 2) * sz], [f.x0, (-Dm / 2) * sz]];
        if (carp) {
          prismaPlanta(P, T, frente(0).concat(fundo), y0 * sy, d.y * sy, matC, { tinta: true });
          prismaPlanta(P, T, frente(0.002).concat(frente(-0.004).reverse()), (y0 + 0.002) * sy, (d.y - 0.012) * sy, espelho);   /* sombra do espelho (carpete dobrado) */
        } else {
          prismaPlanta(P, T, frente(0).concat(fundo), y0 * sy, (d.y - s.e) * sy, [madB, madC][(i + fi) % 2], { tinta: true });
          prismaPlanta(P, T, frente(s.bocel).concat(fundo), (d.y - s.e) * sy, d.y * sy, [madA, madC, madB][(i + fi) % 3], { tinta: true });   /* tábua de cima com o bocel */
        }
      });
    });
  }
  /** [266ª] planta de um degrau avulso (local do degrau, frente = +z): reta, chanfrada nas quinas da frente, arco ou poligonal na frente */
  function plantaAvulso(q) {
    const w = Math.max(0.05, +q.w || 0.6), d = Math.max(0.05, +q.d || 0.3), c = Math.max(0, Math.min(Math.min(w, d) * 0.49, +q.c || 0)), W2 = w / 2, D2 = d / 2, forma = q.forma || 'reta';
    if (forma === 'chanfro') return [[-W2, -D2], [W2, -D2], [W2, D2 - c], [W2 - c, D2], [-W2 + c, D2], [-W2, D2 - c]];
    if (forma === 'arco' || forma === 'poligonal') {
      const sF = { frente: forma, flecha: Math.max(0.01, +q.c || 0.15), arestas: Math.max(2, Math.round(+q.arestas || 4)) }, fr = curvaFrente(sF, w), xs = amostrasX(sF, w, -W2, W2);
      return [[-W2, -D2]].concat([[W2, -D2]]).concat(xs.slice().reverse().map((x) => [x, D2 - sF.flecha + fr(x)]));
    }
    return [[-W2, -D2], [W2, -D2], [W2, D2], [-W2, D2]];
  }
  const ptsAvulso = (q) => { const a = (+q.rot || 0) * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a); return plantaAvulso(q).map(([x, z]) => [(+q.x || 0) + x * ca + z * sa, (+q.z || 0) - x * sa + z * ca]); };
  function construirAvulsos(P, c, s) {
    const { K, T, cor } = c, carp = s.acabamento === 'carpete', matC = carp ? texCarpete(K, s.corCarpete) : null, madA = K.madeira(cor || 0x6e2f1c), madB = K.madeira(0x5a2416);
    (s.degraus || []).forEach((q) => {
      const pts = ptsAvulso(q), el = Math.max(0, +q.el || 0), h = Math.max(0.01, +q.h || s.h);
      if (carp) prismaPlanta(P, T, pts, el, el + h, matC, { tinta: true });
      else { prismaPlanta(P, T, pts, el, el + h - s.e, madB, { tinta: true }); prismaPlanta(P, T, pts, el + h - s.e, el + h, madA, { tinta: true }); }
    });
  }
  function dentroPoli(pts, x, z) { let d = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; }
  function construir(P, c) {
    const s0 = cfg(c.obj), m0 = medidasDe(s0);
    if (s0.frente !== 'reta' || s0.acabamento === 'carpete') construirPrismas(P, c, s0, m0); else construirTabuas(P, c);
    construirAvulsos(P, c, s0);
  }
  function construirTabuas(P, c) {
    const { K, T, W, D, H, obj, cor } = c, s = cfg(obj), m = medidasDe(s), sy = H / m.h, sz = D / m.d;
    const madA = K.madeira(cor || 0x6e2f1c), madB = K.madeira(0x5a2416), madC = K.madeira(0x84402a), fresta = K.madeira(0x2a120b);
    const B = (x0, x1, y0, y1, z0, z1, mat, o) => { const w = x1 - x0, h = (y1 - y0) * sy, d = (z1 - z0) * sz; if (w > 1e-4 && h > 1e-4 && d > 1e-4) P.caixa(w, h, d, (x0 + x1) / 2, (y0 + y1) / 2 * sy, (z0 + z1) / 2 * sz, mat, Object.assign({ semArred: true }, o || {})); };
    const tons = [madA, madC, madB, madA, madB, madC];
    const Dm = m.d;
    faixas(s, W).forEach((f, fi) => {
      const dg = degraus(s, Dm, f.aisle), bx0 = f.aisle ? f.x0 : f.x0 + s.e, bx1 = f.aisle ? f.x1 : f.x1 - s.e;   /* faixas comuns: as tábuas param nas laterais */
      dg.forEach((d, i) => {
        const y0 = d.y - d.h;
        /* espelho: do patamar de baixo até a tábua de cima, logo atrás da face */
        B(bx0, bx1, y0, d.y - s.e, d.zf - s.e, d.zf, tons[(i + fi) % 6], { tinta: true });
        /* piso de tábuas corridas no sentido da largura: a da frente sai `bocel` para fora do espelho */
        const z1 = d.zf + s.bocel, z0 = d.zb, nT = Math.max(1, Math.round((z1 - z0) / s.tabua)), lt = (z1 - z0) / nT;
        for (let t = 0; t < nT; t++) {
          const za = z1 - (t + 1) * lt, zb = z1 - t * lt;
          B(bx0, bx1, d.y - s.e, d.y, za + (t === nT - 1 ? 0 : 0.0015), zb, tons[(i * 3 + t + fi) % 6], { tinta: true, r: t === 0 ? 0.004 : 0 });
          if (t < nT - 1) B(bx0 + 0.001, bx1 - 0.001, d.y - s.e, d.y - 0.0008, za, za + 0.0015, fresta);   /* fresta escura entre as tábuas */
        }
        /* recheio (barrotes) — tampa o vão por baixo do piso, invisível de fora */
        B(bx0 + 0.002, bx1 - 0.002, y0, d.y - s.e, d.zb + 0.013, d.zf - s.e, madB);
      });
      /* laterais em escada nas bordas da faixa (o corredor não tem: as laterais dos patamares o fecham) */
      if (!f.aisle) [[f.x0, 1], [f.x1, -1]].forEach(([x, sg]) => {
        const sh = new T.Shape(), zF = Dm / 2 - s.bocel; sh.moveTo(zF * sz, 0);
        dg.forEach((d) => { sh.lineTo(d.zf * sz, d.y * sy); sh.lineTo(d.zb * sz, d.y * sy); });
        sh.lineTo((-Dm / 2) * sz, 0); sh.closePath();
        const g = new T.ExtrudeGeometry(sh, { depth: s.e, bevelEnabled: false }); g.rotateY(-Math.PI / 2);   /* plano (z, y) → espessura ao longo de x */
        P.add(g, madB, sg > 0 ? x + s.e : x, 0, 0, { tinta: true });   /* a extrusão vai para −x: ocupa [x0, x0 + e] ou [x1 − e, x1] */
      });
    });
    /* fundo fechado (atrás do último patamar) */
    B(-W / 2, W / 2, 0, m.h - 0.0005, -Dm / 2, -Dm / 2 + s.e * 0.6, madB);
  }
  /** degraus como blocos (topo = piso de tábuas) — usado por quem precisar dos volumes (o chão andável vem do topoEm abaixo) */
  function estruturas(o) {
    const s = cfg(o), m = medidasDe(s), W = +o.largura || 4, D = +o.profundidade || m.d, H = +o.altura || m.h, sy = H / m.h, sz = D / m.d, blocos = [];
    faixas(s, W).forEach((f) => degraus(s, m.d, f.aisle).forEach((d) => blocos.push({ x: (f.x0 + f.x1) / 2, z: ((d.zf + s.bocel + d.zb) / 2) * sz, w: f.x1 - f.x0, d: (d.zf + s.bocel - d.zb) * sz, y0: 0, y1: d.y * sy })));
    return { blocos };
  }
  const ICONE = '<path d="M2 20h20M2 20v-4h6v-4h6v-4h8v12"/><path d="M8 16h14M14 12h8" opacity=".5"/>';
  function campo(rot, id, v, attrs, dica) { return '<label class="map-panel-field" title="' + (dica || '') + '"><span>' + rot + '</span><input type="number" id="' + id + '" value="' + v + '"' + (attrs || '') + '></label>'; }
  const sel = (rot, id, v, ops, dica, dis) => '<label class="map-panel-field" title="' + (dica || '') + '"><span>' + rot + '</span><select id="' + id + '"' + (dis ? ' disabled' : '') + '>' + ops.map(([k, t]) => '<option value="' + k + '"' + (String(v) === String(k) ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>';
  const FORMAS_AV = [['reta', 'Reta'], ['chanfro', 'Quinas da frente chanfradas'], ['arco', 'Frente em arco'], ['poligonal', 'Frente em várias arestas']];
  const painel = (obj) => {
    const s = cfg(obj), cm = (v) => +(v * 100).toFixed(2), curva = s.frente !== 'reta';
    let h = '<div class="map-panel-section" id="pp-sec"><div class="map-panel-section-title">🪜 Piso em patamares (arquibancada)</div>'
      + sel('Acabamento', 'pp-acab', s.acabamento, [['madeira', 'Madeira (tábuas com bocel)'], ['carpete', 'Carpete']], '[266ª] Madeira: tábuas corridas com o bocel. Carpete: forração em toda a arquibancada (degraus e avulsos), como no auditório das fotos.')
      + (s.acabamento === 'carpete' ? '<label class="map-panel-field" style="flex-direction:row;align-items:center;gap:6px"><span style="flex:1">Cor do carpete</span><input type="color" id="pp-ccar" value="' + s.corCarpete + '"></label>' : '')
      + campo('Patamares', 'pp-n', s.n, ' min="1" max="20" step="1"', 'Quantos degraus largos (patamares)')
      + campo('Altura do degrau (cm)', 'pp-h', cm(s.h), ' min="5" max="100" step="0.1"', 'Altura total de cada degrau, com a tábua (foto: 15,3 cm)')
      + campo('Espessura da tábua (cm)', 'pp-e', cm(s.e), ' min="0.8" max="8" step="0.1"', 'Faz parte da altura do degrau (foto: 1,9 cm)')
      + campo('Bocel — tábua de cima para fora (cm)', 'pp-b', cm(s.bocel), ' min="0" max="5" step="0.1"', 'Quanto a tábua do piso passa da face do espelho (foto: 1 cm)')
      + campo('Profundidade do patamar (cm)', 'pp-p', cm(s.p), ' min="20" max="300" step="0.5"', 'Foto: 90,5 cm')
      + campo('Largura das tábuas do piso (cm)', 'pp-t', cm(s.tabua), ' min="5" max="40" step="0.5"', '')
      + sel('Frente dos patamares', 'pp-fr', s.frente, [['reta', 'Reta'], ['arco', 'Arco'], ['poligonal', 'Várias arestas (poligonal)']], '[266ª] Formato da frente de cada patamar: reta, arco de círculo ou poligonal inscrita no arco (as arestas das fotos)')
      + campo('Flecha da frente (cm, + para a frente)', 'pp-fl', cm(s.flecha), ' min="-300" max="300" step="1"' + (curva ? '' : ' disabled'), 'Quanto o meio da frente avança (positivo) ou recua (negativo) em relação às laterais')
      + campo('Arestas (poligonal)', 'pp-ar', s.arestas, ' min="2" max="24" step="1"' + (s.frente === 'poligonal' ? '' : ' disabled'))
      + '<label class="map-panel-field" title="[265ª] Patamar único: cada degrau é um patamar só, na mesma altura em toda a largura (sem o 2º desnível). Com corredor: uma faixa da largura tem degraus intermediários (metade da altura e da profundidade), como o corredor das fotos."><span>Patamares</span><select id="pp-cor"><option value="unico"' + (s.corredor ? '' : ' selected') + '>Patamar único em toda a largura</option><option value="corredor"' + (s.corredor ? ' selected' : '') + '>Com corredor de degraus intermediários</option></select></label>'
      + campo('Largura do corredor (cm)', 'pp-cw', cm(s.larguraCorredor), ' min="40" max="400" step="1"' + (s.corredor ? '' : ' disabled'))
      + '<label class="map-panel-field"><span>Posição do corredor</span><input type="range" min="0" max="1" step="0.01" id="pp-cp" value="' + s.posCorredor + '"' + (s.corredor ? '' : ' disabled') + '></label>';
    /* [266ª] degraus avulsos */
    h += '<div class="map-panel-section-title" style="margin-top:6px">➕ Degraus avulsos (em qualquer lugar)</div>';
    (s.degraus || []).forEach((q, i) => {
      const c2 = (rot, k, v, at) => '<label class="map-panel-field" style="flex:1 1 45%"><span>' + rot + '</span><input type="number" data-pp-av="' + i + '" data-k="' + k + '" value="' + v + '"' + (at || '') + '></label>';
      h += '<div style="border:1px solid rgba(127,127,127,.35);border-radius:6px;padding:4px;margin:3px 0;display:flex;flex-wrap:wrap;gap:2px"><b style="flex:1 1 100%;font-size:12px">Degrau ' + (i + 1) + ' <button type="button" class="btn sm" data-pp-del="' + i + '" style="float:right">🗑️</button></b>'
        + c2('X (cm)', 'x', cm(+q.x || 0), ' step="1"') + c2('Z (cm, + frente)', 'z', cm(+q.z || 0), ' step="1"')
        + c2('Largura (cm)', 'w', cm(+q.w || 0.6), ' min="5" step="1"') + c2('Profundidade (cm)', 'd', cm(+q.d || 0.3), ' min="5" step="1"')
        + c2('Altura (cm)', 'h', cm(+q.h || s.h), ' min="1" step="0.1"') + c2('Elevação da base (cm)', 'el', cm(+q.el || 0), ' min="0" step="0.1"')
        + c2('Rotação (°)', 'rot', Math.round(+q.rot || 0), ' step="5"') + c2(q.forma === 'chanfro' ? 'Chanfro (cm)' : 'Flecha (cm)', 'c', cm(+q.c || 0.1), ' min="0" step="1"')
        + '<label class="map-panel-field" style="flex:1 1 45%"><span>Forma</span><select data-pp-av="' + i + '" data-k="forma">' + FORMAS_AV.map(([k, t]) => '<option value="' + k + '"' + ((q.forma || 'reta') === k ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>'
        + c2('Arestas', 'arestas', Math.round(+q.arestas || 4), ' min="2" max="24" step="1"') + '</div>';
    });
    h += '<div style="display:flex;flex-wrap:wrap;gap:3px">' + [['frente', 'Na frente'], ['tras-esq', 'Quina de trás (esq.)'], ['tras-dir', 'Quina de trás (dir.)'], ['lado-esq', 'Lateral esquerda'], ['lado-dir', 'Lateral direita']].map(([k, t]) => '<button type="button" class="btn sm" data-pp-add="' + k + '">+ ' + t + '</button>').join('') + '</div>'
      + '<div style="font-size:11px;opacity:.75">A Profundidade e a Altura do objeto acompanham (patamares × profundidade, patamares × altura). Os degraus avulsos são em metros (X/Z a partir do centro; frente = +Z) e dá para andar sobre eles e sobre os patamares no 3D; coloque as cadeiras com a Elevação = altura do patamar.</div></div>';
    return h;
  };
  const wire = (panel, obj, ctx, salvar) => {
    const refazer = () => { const sec = panel.querySelector('#pp-sec'); if (sec) { const tmp = document.createElement('div'); tmp.innerHTML = painel(obj); sec.replaceWith(tmp.firstElementChild); wire(panel, obj, ctx, salvar); } };
    const up = (p, re) => { const s = Object.assign(cfg(obj), p), m = medidasDe(cfg({ patamares: s })); obj.patamares = s; salvar({ patamares: s, profundidade: +m.d.toFixed(4), altura: +m.h.toFixed(4) }); if (re) refazer(); };
    const num = (id, fn) => { const el = panel.querySelector('#' + id); if (el) el.addEventListener('change', () => up(fn(+el.value))); };
    num('pp-n', (v) => ({ n: Math.max(1, Math.min(20, Math.round(v) || 1)) })); num('pp-h', (v) => ({ h: v / 100 })); num('pp-e', (v) => ({ e: v / 100 })); num('pp-b', (v) => ({ bocel: v / 100 }));
    num('pp-p', (v) => ({ p: v / 100 })); num('pp-t', (v) => ({ tabua: v / 100 })); num('pp-cw', (v) => ({ larguraCorredor: v / 100 })); num('pp-cp', (v) => ({ posCorredor: v }));
    num('pp-fl', (v) => ({ flecha: v / 100 })); num('pp-ar', (v) => ({ arestas: Math.max(2, Math.min(24, Math.round(v) || 5)) }));
    panel.querySelector('#pp-cor')?.addEventListener('change', (e) => { const on = e.target.value === 'corredor'; ['pp-cw', 'pp-cp'].forEach((id) => { const el = panel.querySelector('#' + id); if (el) el.disabled = !on; }); up({ corredor: on }); });   /* [265ª] select: patamar único / com corredor */
    panel.querySelector('#pp-acab')?.addEventListener('change', (e) => up({ acabamento: e.target.value === 'carpete' ? 'carpete' : 'madeira' }, true));
    panel.querySelector('#pp-ccar')?.addEventListener('change', (e) => up({ corCarpete: e.target.value }));
    panel.querySelector('#pp-fr')?.addEventListener('change', (e) => up({ frente: e.target.value }, true));
    const avs = () => cfg(obj).degraus.map((q) => Object.assign({}, q));
    panel.querySelectorAll('[data-pp-av]').forEach((el) => el.addEventListener('change', () => {
      const L = avs(), i = +el.dataset.ppAv, k = el.dataset.k; if (!L[i]) return;
      if (k === 'forma') L[i].forma = el.value; else { const v = parseFloat(String(el.value).replace(',', '.')); if (!Number.isFinite(v)) return; L[i][k] = (k === 'rot' || k === 'arestas') ? v : v / 100; }
      up({ degraus: L }, k === 'forma');
    }));
    panel.querySelectorAll('[data-pp-del]').forEach((b) => b.addEventListener('click', () => { const L = avs(); L.splice(+b.dataset.ppDel, 1); up({ degraus: L }, true); }));
    panel.querySelectorAll('[data-pp-add]').forEach((b) => b.addEventListener('click', () => {
      const s = cfg(obj), m = medidasDe(s), W = +obj.largura || 4, D = +obj.profundidade || m.d, L = avs(), k = b.dataset.ppAdd, w = 0.6, d = 0.3;
      const P = { frente: { x: 0, z: D / 2 + d / 2, w: 1.0, d, h: s.h / 2 }, 'tras-esq': { x: -W / 2 - w / 2, z: -D / 2 + d / 2, w, d, h: s.h, rot: 0, forma: 'chanfro', c: 0.08 }, 'tras-dir': { x: W / 2 + w / 2, z: -D / 2 + d / 2, w, d, h: s.h, forma: 'chanfro', c: 0.08 },
        'lado-esq': { x: -W / 2 - d / 2, z: 0, w: 1.0, d, h: s.h, rot: -90 }, 'lado-dir': { x: W / 2 + d / 2, z: 0, w: 1.0, d, h: s.h, rot: 90 } }[k];   /* a frente do degrau fica virada para fora */
      L.push(Object.assign({ x: 0, z: 0, w, d, h: s.h, el: 0, rot: 0, forma: 'reta', c: 0.1, arestas: 4 }, P)); up({ degraus: L }, true);
    }));
  };
  const m0 = medidasDe(PAD);
  const def = { rotulo: 'Piso em patamares (arquibancada de madeira)', padrao: 'madeira', semEmpilhar: true, painelExtra: painel, wireExtra: wire, modelos: {
    madeira: { rotulo: 'Arquibancada — degraus de 15,3 cm (madeira com bocel ou carpete), patamares de 90,5 cm, frente reta, em arco ou poligonal', info: '3 patamares por padrão; corredor opcional; degraus avulsos em qualquer lugar', w: 4, d: m0.d, h: m0.h, build: construir,
      medidasPara: (obj) => { const m = medidasDe(cfg(obj)); return { d: m.d, h: m.h }; } },
  } };
  OD.registrar(TIPO, def);
  try { if (window.InfraTipos && InfraTipos.registrar && !(InfraTipos.tipos && InfraTipos.tipos[TIPO])) InfraTipos.registrar(TIPO, { rotulo: def.rotulo, categoria: 'estrutura', especial: false, perfil: { w: 4, d: m0.d, h: m0.h, y0: 0, color: 0x6e2f1c }, icone: ICONE, build: () => true }); } catch (e) { /* ignora */ }
  try { if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(TIPO, 'estrutura'); } catch (e) { /* ignora */ }
  OD.registrar(TIPO, def);   /* de novo, depois do InfraTipos (mesma ordem do od-estrutura-concreto) */
  /* chão andável: o Mapping.objectTopHeightAt devolve o topo do degrau sob o ponto (como a escada) — antes de qualquer outra regra */
  function topoEm(o, x, y) {
    const s = cfg(o), m = medidasDe(s), W = +o.largura || 4, D = +o.profundidade || m.d, H = +o.altura || m.h, sy = H / m.h, sz = D / m.d;
    const a = o.angulo || 0, dx = x - o.x, dy = y - o.y, lx = dx * Math.cos(a) + dy * Math.sin(a), lz = (-dx * Math.sin(a) + dy * Math.cos(a)) / sz;
    /* [266ª] degraus avulsos (em metros, sem escala): o mais alto que cobre o ponto */
    let av = null; (s.degraus || []).forEach((q) => { if (dentroPoli(ptsAvulso(q), lx, lz * sz)) { const t = Math.max(0, +q.el || 0) + Math.max(0.01, +q.h || s.h); if (av == null || t > av) av = t; } });
    let base = null;
    if (Math.abs(lx) <= W / 2 + 1e-6 && Math.abs(lz) <= m.d / 2 + 1e-6) {
      const f = faixas(s, W).find((q) => lx >= q.x0 - 1e-6 && lx <= q.x1 + 1e-6) || faixas(s, W)[0], fr = curvaFrente(s, W)(lx);
      const d = degraus(s, m.d, f.aisle).filter((q) => lz <= q.zf + fr + s.bocel + 1e-6).pop();   /* o mais alto cuja frente está à frente do ponto */
      base = d ? d.y * sy : 0;
    }
    if (av == null && base == null) return null;
    return (+o.elevacao || 0) + Math.max(av || 0, base || 0);
  }
  const gancho = () => {
    const M = window.Mapping; if (!M || !M.objectTopHeightAt || M._patamares264) return !!(M && M._patamares264); M._patamares264 = true;
    const o0 = M.objectTopHeightAt;
    M.objectTopHeightAt = function (o, x, y) { if (o && o.tipo === TIPO) { const h = topoEm(o, x, y); if (h != null) return h; } return o0.apply(this, arguments); };
    return true;
  };
  if (!gancho()) { document.addEventListener('DOMContentLoaded', gancho); const t = setInterval(() => { if (gancho()) clearInterval(t); }, 300); setTimeout(() => clearInterval(t), 20000); }
  window.PisoPatamares = { cfg, medidasDe, faixas, degraus, estruturas, topoEm, PAD, curvaFrente, ptsAvulso };
})();
