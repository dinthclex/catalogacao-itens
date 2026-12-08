/* =====================================================================================================================
 * [202ª] TERRENO COM RELEVO, SPLATTING E TÚNEIS (prompt 5, item 1) — tipo 'terreno' (categoria "🏙️ Objetos da cidade").
 *
 * • MAPA DE ALTURA: gerado (fBm de ruído de valor com semente: colinas, montanha, serra, vale) ou LIDO de uma imagem em tons de cinza
 *   (painel › Carregar mapa de altura: reduzida para 129 × 129, guardada no próprio objeto). A borda do terreno desce suavemente até 0
 *   para emendar com a cidade plana.
 * • TEXTURE SPLATTING NA GPU (sem polígonos extras): MeshStandardMaterial com onBeforeCompile — o vertex shader passa a posição e a
 *   normal de MUNDO; o fragment shader mistura 4 texturas (grama, terra, areia, pedra) + neve pelos pesos:
 *     inclinação s = 1 − n_y;  pedra = smoothstep(0,35; 0,6; s);  areia = (1 − smoothstep(0,4; 2,0; h))·(1 − pedra);
 *     terra = smoothstep(0,15; 0,35; s)·(1 − pedra);  neve = smoothstep(42; 55; h)·(1 − pedra);  grama = o que sobra.
 *   As texturas usam coordenadas de mundo (x, z)/8 m, então não esticam nas encostas íngremes.
 * • TÚNEIS — createTunnelPortal(malha, início, fim): para cada rua/avenida ('via-urbana') ou ferrovia que cruza o terreno, a faixa da
 *   via é recortada (MESH PUNCHING: os vértices dentro do corredor que ficam abaixo de 7 m descem ao nível da via, com talude de 3 m) e,
 *   onde a montanha passa de 7 m sobre o eixo da via, entra um túnel: abóbada de concreto ao longo do trecho, iluminação a cada 12 m e
 *   bocas (pórticos) nas duas pontas. Dentro do corredor do túnel a colisão do relevo é desligada: quem anda pela via passa por baixo.
 * • O jogador anda sobre o relevo (Mapping.alturaDoPiso consulta a grade de alturas já recortada).
 * Dados: obj.terreno = { modelo, altura, semente, res, hm (base64 de 129×129 bytes, opcional), tuneis ([248ª], ver abaixo) }.
 *
 * [248ª rodada, 15/10/2026] "a superfície do terreno deve ser recortada nas entradas dos túneis para essas vias (estradas/ferrovias)…
 *   deve ser adicionado ao objeto 'montanha' um túnel interno ou aberturas com tamanho configurável de acordo com o túnel feito."
 * • DETECÇÃO: estradas e ferrovias de traçado livre (Tracado.ehTracado) perto do terreno; Tracado.amostrar(via, 1) dá o eixo com greide e
 *   as faixas de túnel (A.tuneis: onde o relevo passa 1,5 m acima do greide, ou subsolo). As amostras vão para coordenadas LOCAIS do terreno.
 * • ABERTURA (padrão = anel da tuneladora que od-estradas/od-ferrovia passam ao Tracado.tunel3D: R = √(meia² + c²), centro c acima da
 *   pista; rodovia meia = largura/2 + 0,6, c = 2; ferrovia meia = 2,6, c = 2,6): meia largura a = R + extraL/2, altura hT = c + R + extraA;
 *   por túnel, obj.terreno.tuneis.por['idDaVia:i'] = { l (largura total), a (altura) } substitui o padrão. Abertura maior que o anel →
 *   emboque (abóbada curta, 3 m) + anel de fechamento até o anel da tuneladora.
 * • RECORTE DA GRADE (CPU, uma vez por mudança): cada vértice pega o ponto mais próximo do eixo (s, d, greide y) —
 *     trincheira (fora do túnel, até onde a obra chegou e 40 m antes/depois de cada boca aberta): h ≤ y − 0,15 + máx(0, d − w)·1,5
 *       (w = meia plataforma + 0,8 m, alargando até a + 0,3 m perto da boca);
 *     aterro sobre o falso túnel (da testa até a frente da escavação): h ≥ y + hT + 1 − máx(0, d − a − 0,8)·1 — o anel nunca fura a
 *       encosta nos trechos rasos e o interior do túnel fica sem relevo; além da frente da tuneladora o aterro morre a 1:1.
 * • MALHA: some cada triângulo que atravessa o plano da testa (s = s0 − 1,05 − emboque) dentro de |d| < a + 0,6 (era a rampa que tampava
 *   a boca); a TESTA de concreto (2 × diagonal da célula de espessura, furo = abertura, topo seguindo o aterro, abas morrendo no chão)
 *   cobre a borda do recorte.
 * • OBRA: obj.obra da via (Tracado.obraDe → frente = máx(terraplenagem/trilho, túnel)): a boca de entrada abre quando a tuneladora começa,
 *   a de saída só quando ela termina; o vigia (1,5 s) compara a assinatura e refaz o terreno quando a obra/traçado muda.
 * • PISO: Mapping.alturaDoPiso dentro do furo (até a meia largura útil, abaixo do teto) devolve o piso da via (greide + 0,03 / + 0,38 trem).
 * • Painel › "🚇 Túneis no relevo": Mostrar túneis internos, Abertura: largura extra / altura extra (m) e a lista dos túneis com largura e
 *   altura por túnel. obj.terreno.tuneis = { internos, extraL, extraA, por }.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, cl = (v, a, b) => Math.max(a, Math.min(b, v)), sst = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const ALT_TUNEL = 7.0, CORTE_TALUDE = 3.0;

  // ─────────────────────────── ruído e mapa de altura ───────────────────────────
  function ruido(semente) {
    const p = new Uint8Array(512); let s = (semente >>> 0) || 1; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647); const b = []; for (let i = 0; i < 256; i++) b.push(i); for (let i = 255; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } for (let i = 0; i < 512; i++) p[i] = b[i & 255];
    const v = (x, y) => p[(p[x & 255] + y) & 255] / 255, lerp = (a, c, t) => a + (c - a) * t, f = (t) => t * t * (3 - 2 * t);
    const n2 = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = f(x - xi), yf = f(y - yi); return lerp(lerp(v(xi, yi), v(xi + 1, yi), xf), lerp(v(xi, yi + 1), v(xi + 1, yi + 1), xf), yf); };
    return (x, y, oct) => { let a = 1, fr = 1, s2 = 0, n = 0; for (let o = 0; o < (oct || 5); o++) { s2 += a * n2(x * fr, y * fr); n += a; a *= 0.5; fr *= 2; } return s2 / n; };
  }
  const cfgDe = (o) => Object.assign({ modelo: (OD.REG.terreno && OD.modeloDe(o)) || 'colinas', altura: 30, semente: 7, res: 128 }, o.terreno || {});
  /** Altura bruta (sem recorte) no ponto local normalizado u,v ∈ [0,1]. */
  function alturaFn(o, W, D) {
    const c = cfgDe(o), H = cl(+c.altura || 30, 2, 150), N = ruido(+c.semente || 7), escala = Math.max(W, D) / 120;
    let hm = null; if (c.hm) { try { const bin = atob(c.hm); hm = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) hm[i] = bin.charCodeAt(i); } catch (e) { hm = null; } }
    const borda = (u, v) => sst(0, 0.12, Math.min(u, v, 1 - u, 1 - v));
    return (u, v) => {
      let h;
      if (hm) { const n = Math.round(Math.sqrt(hm.length)), x = u * (n - 1), y = v * (n - 1), xi = Math.min(n - 2, Math.floor(x)), yi = Math.min(n - 2, Math.floor(y)), fx = x - xi, fy = y - yi, g = (a, b) => hm[b * n + a] / 255; h = ((g(xi, yi) * (1 - fx) + g(xi + 1, yi) * fx) * (1 - fy) + (g(xi, yi + 1) * (1 - fx) + g(xi + 1, yi + 1) * fx) * fy); }
      else {
        const x = u * 4 * escala, y = v * 4 * escala, base = N(x, y, 5);
        if (c.modelo === 'montanha') { const d = Math.hypot(u - 0.5, v - 0.5) * 2; h = Math.pow(cl(1 - d, 0, 1), 1.6) * (0.75 + 0.25 * N(x * 2, y * 2, 4)) + base * 0.15; }
        else if (c.modelo === 'serra') { const d = Math.abs(v - 0.5 - 0.12 * Math.sin(u * 6.28)) * 2; h = Math.pow(cl(1 - d * 1.4, 0, 1), 1.3) * (0.6 + 0.4 * N(x * 3, 1.7, 4)) + base * 0.12; }
        else if (c.modelo === 'vale') { const d = Math.abs(u - 0.5) * 2; h = sst(0.15, 0.85, d) * (0.55 + 0.45 * base); }
        else h = Math.pow(base, 1.4) * 0.8;
      }
      return Math.max(0, h * H * borda(u, v));
    };
  }

  // ─────────────────────────── corredores de vias (corte e túnel) ───────────────────────────
  /** Vias que cruzam o terreno, em coordenadas LOCAIS do terreno: { a:{x,z}, b:{x,z}, meia (meia largura), tipo }. */
  function corredores(o, W, D) {
    const m = mapa(); if (!m) return []; const a0 = o.angulo || 0, c0 = Math.cos(a0), s0 = Math.sin(a0), loc = (x, z) => { const dx = x - o.x, dz = z - o.y; return { x: dx * c0 + dz * s0, z: -dx * s0 + dz * c0 }; }, out = [];
    (m.objects || []).forEach((v) => {
      if (v.tipo !== 'via-urbana' && v.tipo !== 'ferrovia') return; const mo = OD.modeloDe(v); if (mo === 'cruzamento' || (v.tipo === 'ferrovia' && mo !== 'reta')) return;
      const d = OD.REG[v.tipo].modelos[mo], L = +v.largura || d.w, Dv = +v.profundidade || d.d, a = v.angulo || 0, ux = Math.cos(a), uz = Math.sin(a);
      const A = loc(v.x - ux * L / 2, v.y - uz * L / 2), B = loc(v.x + ux * L / 2, v.y + uz * L / 2), meia = v.tipo === 'ferrovia' ? 3.2 : Dv / 2 + 0.6;
      const dentro = (p) => Math.abs(p.x) < W / 2 + meia && Math.abs(p.z) < D / 2 + meia; let toca = dentro(A) || dentro(B); for (let k = 1; k < 20 && !toca; k++) toca = dentro({ x: A.x + (B.x - A.x) * k / 20, z: A.z + (B.z - A.z) * k / 20 });
      if (toca) out.push({ a: A, b: B, meia, tipo: v.tipo, id: v.id });
    });
    return out;
  }
  const distSeg = (p, c) => { const dx = c.b.x - c.a.x, dz = c.b.z - c.a.z, l2 = dx * dx + dz * dz || 1, t = cl(((p.x - c.a.x) * dx + (p.z - c.a.z) * dz) / l2, 0, 1); return { d: Math.hypot(p.x - (c.a.x + dx * t), p.z - (c.a.z + dz * t)), t }; };
  /** Grade de alturas já recortada + trechos de túnel (o que a malha, a colisão e os túneis usam). */
  function gradeDe(o, W, D) {
    const c = cfgDe(o), n = cl(Math.round(+c.res || 128), 32, 256), f = alturaFn(o, W, D), H = new Float32Array((n + 1) * (n + 1)), cs = corredores(o, W, D);
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) H[j * (n + 1) + i] = f(i / n, j / n);
    const hAt = (x, z) => f(cl(x / W + 0.5, 0, 1), cl(z / D + 0.5, 0, 1));
    const tuneis = [];
    cs.forEach((cr) => {
      /* trechos do eixo com relevo acima de 7 m = túnel */
      const L = Math.hypot(cr.b.x - cr.a.x, cr.b.z - cr.a.z), passos = Math.max(10, Math.ceil(L / 2)); let ini = null;
      for (let k = 0; k <= passos; k++) { const t = k / passos, p = { x: cr.a.x + (cr.b.x - cr.a.x) * t, z: cr.a.z + (cr.b.z - cr.a.z) * t }, alto = hAt(p.x, p.z) > ALT_TUNEL && Math.abs(p.x) < W / 2 && Math.abs(p.z) < D / 2; if (alto && ini == null) ini = t; if ((!alto || k === passos) && ini != null) { const fim = alto ? t : (k - 1) / passos; if ((fim - ini) * L > 4 && ini > 0.002 && fim < 0.998) tuneis.push({ cr, t0: ini, t1: fim });   /* via que TERMINA dentro do morro: só corte (sem túnel cego) */ ini = null; } }
      /* MESH PUNCHING: dentro do corredor, abaixo de 7 m, o relevo desce ao nível da via (talude de 3 m) */
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
        const p = { x: (i / n - 0.5) * W, z: (j / n - 0.5) * D }, k = j * (n + 1) + i, ds = distSeg(p, cr); if (ds.d > cr.meia + CORTE_TALUDE) continue;
        const noTunel = tuneis.some((tu) => tu.cr === cr && ds.t >= tu.t0 - 0.002 && ds.t <= tu.t1 + 0.002) && H[k] > ALT_TUNEL - 0.5; if (noTunel) continue;
        const w = sst(cr.meia, cr.meia + CORTE_TALUDE, ds.d); H[k] = Math.min(H[k], H[k] * w);
      }
    });
    const G = { n, H, W, D, tuneis, hAt };
    try { aplicarTuneis(o, G); } catch (e) { console.warn('[Terreno] túneis do traçado:', e); G.tuneisTerreno = []; G.bores = []; G.sigTuneis = ''; }
    return G;
  }

  // ─────────────────────────── [248ª] túneis de estradas/ferrovias de traçado livre: bocas, emboque e furo no relevo ───────────────────────────
  const TUN_COB = 1.0, TUN_TALUDE = 1.5, TUN_APROX = 40, TUN_LADO = 1.0, TUN_DMAX = 34;
  const num = (v, d) => (Number.isFinite(+v) ? +v : d);
  /** Configuração dos túneis no relevo: obj.terreno.tuneis = { internos (bool), extraL, extraA, por: { 'idVia:i': { l, a } } }. */
  function cfgTun(o) { const t = (o.terreno && o.terreno.tuneis) || {}; return { internos: t.internos !== false, extraL: cl(num(t.extraL, 0), 0, 30), extraA: cl(num(t.extraA, 0), 0, 20), por: t.por && typeof t.por === 'object' ? t.por : {} }; }
  /** Seção do túnel igual à que od-estradas.js / od-ferrovia.js passam ao Tracado.tunel3D (anel da tuneladora): meia, c (centro acima da
   *  pista), meiaVia (meia largura da plataforma, p/ a trincheira) e off (altura do piso de rolamento sobre o greide). */
  function secaoTunel(q) {
    if (q.tipo === 'ferrovia') return { meia: 2.6, cc: 2.6, meiaVia: 3.6, off: 0.38 };
    const Wv = window.Estradas && Estradas.larguraDe ? Estradas.larguraDe(q) : 13; return { meia: Wv / 2 + 0.6, cc: 2.0, meiaVia: Wv / 2, off: 0.03 };
  }
  /** Frente da obra (s até onde a via/túnel existe) — o mesmo "ate" que estradas e ferrovias usam para desenhar os anéis. */
  function ateObra(q, L) { const TR = window.Tracado, ob = TR && TR.obraDe ? TR.obraDe(q, L) : null; return ob ? Math.max(ob.terra, ob.tunel) : Infinity; }
  /** Traçados (estrada / ferrovia livre) que passam pelo terreno, com as amostras do eixo em coordenadas LOCAIS do terreno e os túneis
   *  já com o tamanho da abertura: [{ q, pts:[{x,z,y,tx,tz,s}], L, ate, sec, R, tuneis:[{ key, i, f, a, hT, Lc, sh0, sh1, open0, open1, sB1 }] }]. */
  function tracadosNoTerreno(o, W, D) {
    const TR = window.Tracado, m = mapa(); if (!TR || !TR.amostrar || !TR.ehTracado || !m) return [];
    const cfg = cfgTun(o), a0 = o.angulo || 0, c0 = Math.cos(a0), s0 = Math.sin(a0), elT = +o.elevacao || 0, rT = Math.hypot(W, D) / 2, out = [];
    const lista = window.Desempenho && Desempenho.porTipo ? Desempenho.porTipo(m, 'estrada').concat(Desempenho.porTipo(m, 'ferrovia')) : (m.objects || []);
    lista.forEach((q) => {
      if (!TR.ehTracado(q)) return;
      const rq = Math.hypot(+q.largura || 0, +q.profundidade || 0) / 2 + 30; if (Math.hypot((+q.x || 0) - o.x, (+q.y || 0) - o.y) > rT + rq) return;
      let A; try { A = TR.amostrar(q, 1); } catch (e) { return; } if (!A || !A.pts || A.pts.length < 2) return;
      const da = (q.angulo || 0) - a0, cd = Math.cos(da), sd = Math.sin(da), el = +q.elevacao || 0;
      const pts = A.pts.map((p) => { const w = TR.paraMundo(q, p.x, p.z), dx = w.x - o.x, dz = w.z - o.y; return { x: dx * c0 + dz * s0, z: -dx * s0 + dz * c0, y: el + p.y - elT, tx: p.tx * cd - p.tz * sd, tz: p.tx * sd + p.tz * cd, s: p.s }; });
      const dentro = (p, mg) => Math.abs(p.x) < W / 2 + mg && Math.abs(p.z) < D / 2 + mg;
      if (!pts.some((p) => dentro(p, 10))) return;
      const ate = ateObra(q, A.L), sec = secaoTunel(q), R = TR.raioTunel ? TR.raioTunel(sec.meia, sec.cc) : Math.hypot(sec.meia, sec.cc);
      const P = { q, pts, L: A.L, ate, sec, R, tuneis: [], dentro };
      (A.tuneis || []).forEach((f, i) => {
        const key = q.id + ':' + i, ov = cfg.por[key] || {};
        const a = +ov.l > 0 ? Math.max(sec.meiaVia * 0.6, +ov.l / 2) : R + cfg.extraL / 2, hT = +ov.a > 0 ? Math.max(4.2, +ov.a) : sec.cc + R + cfg.extraA;
        const Lc = (a > R + 0.05 || hT > sec.cc + R + 0.05) ? 3 : 0, sh0 = f.s0 - 1.05 - Lc, sh1 = f.s1 + 1.05 + Lc;
        const tu = { key, i, f, a, hT, Lc, sh0, sh1, open0: ate > f.s0 + 0.5, open1: ate >= f.s1 - 0.01, tipo: f.tipo, padrao: { l: 2 * (R + cfg.extraL / 2), a: sec.cc + R + cfg.extraA }, ov: { l: +ov.l || 0, a: +ov.a || 0 } };
        tu.sB1 = tu.open1 ? sh1 : Math.min(f.s1, ate);
        const pIn = pts.filter((p) => p.s >= f.s0 && p.s <= f.s1); if (!pIn.some((p) => dentro(p, 0))) return;   /* túnel fora deste terreno */
        P.tuneis.push(tu);
      });
      /* túneis vizinhos muito próximos (o vale entre eles não cabe duas testas + trincheira) viram UM furo no relevo: aterro contínuo e uma
         galeria (abóbada do tamanho do anel) fechando o vão entre os anéis; as bocas são a primeira e a última. */
      const jun = [];
      P.tuneis.sort((x, y) => x.f.s0 - y.f.s0).forEach((tu) => {
        const ult = jun[jun.length - 1];
        if (ult && tu.f.s0 - ult.f.s1 < 2 * (1.05 + Math.max(ult.Lc, tu.Lc)) + 18) {
          ult.vaos = (ult.vaos || []).concat([[ult.f.s1, tu.f.s0]], tu.vaos || []); ult.f = { s0: ult.f.s0, s1: tu.f.s1, tipo: ult.f.tipo };
          ult.Lc = (ult.a > R + 0.05 || ult.hT > sec.cc + R + 0.05) ? 3 : 0;
          ult.sh0 = ult.f.s0 - 1.05 - ult.Lc; ult.sh1 = ult.f.s1 + 1.05 + ult.Lc; ult.open1 = tu.open1; ult.sB1 = ult.open1 ? ult.sh1 : Math.min(ult.f.s1, ate); ult.membros = (ult.membros || [ult.key]).concat([tu.key]);
        } else jun.push(tu);
      });
      P.tuneis = jun;
      out.push(P);
    });
    return out;
  }
  /** Ponto do eixo (local do terreno) na distância s, interpolado nas amostras. */
  function pontoNoS(pts, s) {
    const n = pts.length; if (s <= pts[0].s) return Object.assign({}, pts[0]); if (s >= pts[n - 1].s) return Object.assign({}, pts[n - 1]);
    let lo = 0, hi = n - 1; while (hi - lo > 1) { const md = (lo + hi) >> 1; if (pts[md].s <= s) lo = md; else hi = md; }
    const a = pts[lo], b = pts[hi], u = (s - a.s) / ((b.s - a.s) || 1), tx = a.tx + (b.tx - a.tx) * u, tz = a.tz + (b.tz - a.tz) * u, l = Math.hypot(tx, tz) || 1;
    return { x: a.x + (b.x - a.x) * u, z: a.z + (b.z - a.z) * u, y: a.y + (b.y - a.y) * u, tx: tx / l, tz: tz / l, s };
  }
  /** Assinatura do que muda o recorte (traçados, túneis, frente da obra quantizada, configuração) — refaz o terreno quando muda. */
  function sigTun(o, W, D, lista) {
    const cfg = cfgTun(o); if (!cfg.internos) return 'off'; lista = lista || tracadosNoTerreno(o, W, D);
    let s = JSON.stringify([cfg.extraL, cfg.extraA, cfg.por]);
    lista.forEach((P) => {
      let h = 0; P.pts.forEach((p, k) => { if (k % 3 === 0) h = (h * 31 + Math.round(p.x * 10) * 7 + Math.round(p.z * 10) * 3 + Math.round(p.y * 10)) | 0; });
      const sIn = P.pts.filter((p) => P.dentro(p, TUN_DMAX)), sA = sIn.length ? sIn[0].s - TUN_APROX - 5 : 0, sB = sIn.length ? sIn[sIn.length - 1].s + TUN_APROX + 5 : 0;
      const ateQ = P.ate === Infinity ? '∞' : Math.round(cl(P.ate, sA, sB) / 4);
      s += '|' + P.q.id + ':' + h + ':' + ateQ + ':' + P.tuneis.map((t) => t.f.s0.toFixed(1) + '-' + t.f.s1.toFixed(1) + (t.open0 ? 'a' : '') + (t.open1 ? 'b' : '') + Math.round(t.sB1 / 4)).join(',');
    });
    return s;
  }
  /** Recorte da grade de alturas: TRINCHEIRA (corte com talude 1,5:1) até as bocas e onde a via passa abaixo do relevo, ATERRO sobre o
   *  falso túnel (o relevo sobe até hT + 1 m sobre o eixo nos trechos rasos — assim o anel nunca fura a encosta e o interior fica limpo) e,
   *  para a malha, s e d de cada vértice (para sumir com os triângulos que atravessam a boca). Só o que a obra já alcançou. */
  function aplicarTuneis(o, G) {
    G.tuneisTerreno = []; G.bores = []; G.cortesTerreno = [];
    const cfg = cfgTun(o); if (!cfg.internos) { G.sigTuneis = 'off'; return; }
    const { n, H, W, D } = G, lista = tracadosNoTerreno(o, W, D); G.sigTuneis = sigTun(o, W, D, lista); if (!lista.length) return;
    const N1 = n + 1, dx = W / n, dz = D / n, diag = Math.hypot(dx, dz);
    lista.forEach((P) => {
      const pts = P.pts, sec = P.sec, best = new Float32Array(N1 * N1).fill(1e9), bS = new Float32Array(N1 * N1), bY = new Float32Array(N1 * N1);
      for (let k = 0; k < pts.length - 1; k++) {
        const a = pts[k], b = pts[k + 1]; if (!P.dentro(a, TUN_DMAX) && !P.dentro(b, TUN_DMAX)) continue;
        const i0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - TUN_DMAX + W / 2) / dx)), i1 = Math.min(n, Math.ceil((Math.max(a.x, b.x) + TUN_DMAX + W / 2) / dx));
        const j0 = Math.max(0, Math.floor((Math.min(a.z, b.z) - TUN_DMAX + D / 2) / dz)), j1 = Math.min(n, Math.ceil((Math.max(a.z, b.z) + TUN_DMAX + D / 2) / dz));
        const ex = b.x - a.x, ez = b.z - a.z, l2 = ex * ex + ez * ez || 1e-9;
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const px = i * dx - W / 2, pz = j * dz - D / 2, t = cl(((px - a.x) * ex + (pz - a.z) * ez) / l2, 0, 1), d = Math.hypot(px - a.x - ex * t, pz - a.z - ez * t), v = j * N1 + i;
          if (d < best[v]) { best[v] = d; bS[v] = a.s + (b.s - a.s) * t; bY[v] = a.y + (b.y - a.y) * t; }
        }
      }
      const tuns = P.tuneis, wBase = sec.meiaVia + 0.8;
      const largTr = (s) => { let w = wBase; tuns.forEach((tu) => { const ex2 = Math.max(0, tu.a + 0.3 - wBase); if (tu.open0 && s <= tu.sh0) w = Math.max(w, wBase + ex2 * cl(1 - (tu.sh0 - s) / 25, 0, 1)); if (tu.open1 && s >= tu.sh1) w = Math.max(w, wBase + ex2 * cl(1 - (s - tu.sh1) / 25, 0, 1)); }); return w; };
      const naAprox = (s) => tuns.some((tu) => (tu.open0 && s >= tu.sh0 - TUN_APROX && s <= tu.sh0) || (tu.open1 && s >= tu.sh1 && s <= tu.sh1 + TUN_APROX));
      let mexeu = 0;
      for (let v = 0; v < N1 * N1; v++) {
        const d = best[v]; if (d > TUN_DMAX) continue; const s = bS[v], yr = bY[v], h0 = H[v];
        const tu = tuns.find((t) => s >= t.sh0 && s <= t.sh1);
        if (tu) {
          if (!tu.open0) continue;   /* tuneladora ainda não começou: encosta intacta */
          let alvo = yr + tu.hT + TUN_COB - Math.max(0, d - (tu.a + 0.8)) * TUN_LADO;   /* aterro sobre o falso túnel / emboque */
          if (s > tu.sB1) alvo -= (s - tu.sB1) * TUN_LADO;   /* frente da escavação: o aterro morre suave além dela */
          if (alvo > h0) { H[v] = alvo; mexeu++; }
          continue;
        }
        if ((s <= P.ate || naAprox(s)) && !(tuns.some((t) => !t.open0 && s >= t.f.s0 - 2 && s <= t.f.s1 + 2))) {
          const lim = yr - 0.15 + Math.max(0, d - largTr(s)) * TUN_TALUDE;   /* trincheira com talude */
          if (lim < h0) { H[v] = Math.max(-2, lim); mexeu++; }
        }
      }
      /* bocas abertas (dentro do terreno): plano da testa, sentido para dentro e o que a malha/colisão precisam */
      tuns.forEach((tu) => {
        const portas = [];
        [[0, tu.sh0, 1], [1, tu.sh1, -1]].forEach(([lado, sh, sg]) => {
          if (!(lado === 0 ? tu.open0 : tu.open1)) return; const p = pontoNoS(pts, sh); if (!P.dentro(p, -1)) return;
          portas.push({ lado, sh, p, tin: { x: p.tx * sg, z: p.tz * sg }, sg, removidos: 0 });
        });
        const b0 = tu.open0 ? tu.sh0 : null, bPts = b0 == null ? [] : pts.filter((p) => p.s >= b0 - 0.01 && p.s <= tu.sB1 + 0.01);
        if (bPts.length > 1) G.bores.push({ pts: bPts, a: tu.a, meiaPiso: Math.max(sec.meiaVia * 0.8, tu.a - 0.4), hT: tu.hT, off: sec.off, x0: Math.min(...bPts.map((p) => p.x)) - tu.a, x1: Math.max(...bPts.map((p) => p.x)) + tu.a, z0: Math.min(...bPts.map((p) => p.z)) - tu.a, z1: Math.max(...bPts.map((p) => p.z)) + tu.a });
        G.tuneisTerreno.push({ key: tu.key, nome: P.q.nome || (P.q.tipo === 'ferrovia' ? 'Ferrovia' : 'Estrada'), via: P.q.id, tipoVia: P.q.tipo, tipo: tu.tipo, s0: tu.f.s0, s1: tu.f.s1, comp: tu.f.s1 - tu.f.s0, a: tu.a, hT: tu.hT, Lc: tu.Lc, R: P.R, cc: sec.cc, meiaVia: sec.meiaVia, open0: tu.open0, open1: tu.open1, sB1: tu.sB1, padrao: tu.padrao, ov: tu.ov, portas, pts, wTr: largTr(tu.sh0 - 0.5), wTr1: largTr(tu.sh1 + 0.5), corte: { best, bS }, vaos: tu.vaos || [], membros: tu.membros || [tu.key] });
      });
      if (mexeu || G.tuneisTerreno.length) G.cortesTerreno.push({ via: P.q.id, best, bS, mexeu });
    });
    G.diag = diag;
  }

  // ─────────────────────────── splatting (shader) ───────────────────────────
  function texturas(T) {
    const tex = (k, des) => OD.canvasTex(T, 'ter_' + k, 128, 128, des);
    const pont = (base, var1, n, sz) => (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < n; i++) { g.fillStyle = var1[Math.floor(Math.random() * var1.length)]; g.fillRect(Math.random() * w, Math.random() * h, sz, sz * (1 + Math.random() * 2)); } };
    return {
      grama: tex('grama', pont('#4f7a33', ['rgba(120,170,70,0.6)', 'rgba(40,80,30,0.6)', 'rgba(95,130,50,0.6)'], 2600, 1.5)),
      terra: tex('terra', pont('#7a5a3c', ['rgba(110,80,50,0.6)', 'rgba(70,50,35,0.6)', 'rgba(140,105,70,0.5)'], 2200, 2)),
      areia: tex('areia', pont('#cdb98a', ['rgba(220,200,150,0.6)', 'rgba(170,150,105,0.5)'], 2000, 1.2)),
      pedra: tex('pedra', (g, w, h) => { g.fillStyle = '#7d7a75'; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { const v = 90 + Math.random() * 70 | 0; g.fillStyle = 'rgb(' + v + ',' + v + ',' + (v - 4) + ')'; g.beginPath(); g.ellipse(Math.random() * w, Math.random() * h, 6 + Math.random() * 14, 3 + Math.random() * 8, Math.random() * 3, 0, 6.28); g.fill(); } g.strokeStyle = 'rgba(40,40,40,0.4)'; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(Math.random() * w, Math.random() * h); g.lineTo(Math.random() * w, Math.random() * h); g.stroke(); } }),
    };
  }
  function materialSplat(eng) {
    const C = eng._odMats = eng._odMats || new Map(); if (C.has('ter_splat')) return C.get('ter_splat');
    const T = eng.THREE, tx = texturas(T), m = new T.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, metalness: 0 });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { tGrama: { value: tx.grama }, tTerra: { value: tx.terra }, tAreia: { value: tx.areia }, tPedra: { value: tx.pedra }, uEscala: { value: 1 / 8 } });
      sh.vertexShader = 'varying vec3 vWPos;\nvarying vec3 vWNorm;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n  vWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\n  vWNorm = normalize(mat3(modelMatrix) * objectNormal);');
      sh.fragmentShader = 'uniform sampler2D tGrama; uniform sampler2D tTerra; uniform sampler2D tAreia; uniform sampler2D tPedra; uniform float uEscala;\nvarying vec3 vWPos;\nvarying vec3 vWNorm;\n' + sh.fragmentShader.replace('#include <map_fragment>', [
        '#include <map_fragment>',
        '  vec2 uvT = vWPos.xz * uEscala; float h = vWPos.y; float s = 1.0 - clamp(normalize(vWNorm).y, 0.0, 1.0);',
        '  float wP = smoothstep(0.35, 0.6, s);',
        '  float wA = (1.0 - smoothstep(0.4, 2.0, h)) * (1.0 - wP);',
        '  float wT = smoothstep(0.15, 0.35, s) * (1.0 - wP);',
        '  float wN = smoothstep(42.0, 55.0, h) * (1.0 - wP);',
        '  float wG = max(0.0, 1.0 - wP - wA - wT - wN);',
        '  vec3 cor = texture2D(tGrama, uvT).rgb * wG + texture2D(tTerra, uvT).rgb * wT + texture2D(tAreia, uvT).rgb * wA + texture2D(tPedra, uvT * 0.7).rgb * wP + vec3(0.93, 0.95, 0.98) * wN;',
        '  diffuseColor.rgb *= cor / max(1e-3, wG + wT + wA + wP + wN);',
      ].join('\n'));
    };
    m.customProgramCacheKey = () => 'od_terreno_splat_v1'; m.userData.odCompartilhado = true; C.set('ter_splat', m); return m;
  }

  // ─────────────────────────── túnel: abóbada + bocas ───────────────────────────
  /** createTunnelPortal(malha, início, fim): abóbada de concreto (meia-cana) entre os dois pontos LOCAIS, luzes e pórticos nas pontas. */
  function createTunnelPortal(P, K, inicio, fim, meia) {
    const T = K.T, dx = fim.x - inicio.x, dz = fim.z - inicio.z, L = Math.hypot(dx, dz); if (L < 1) return; const ang = Math.atan2(-dz, dx), cx = (inicio.x + fim.x) / 2, cz = (inicio.z + fim.z) / 2, R = meia + 0.4, Hp = 5.8;
    const ab = new T.CylinderGeometry(R, R, L, 24, 1, true, 0, Math.PI); ab.rotateZ(Math.PI / 2); ab.scale(1, Hp / R, 1);   /* meia-cana ao longo de x, achatada para 5,8 m */
    const conc = K.pintado(0xa8a9a6), concDS = K.wf ? conc : (() => { const m2 = conc.clone(); m2.side = T.DoubleSide; m2.userData = { odCompartilhado: true }; return m2; })();
    P.add(ab, concDS, cx, 0, cz, { ry: ang });
    const nx = -dz / L, nz = dx / L; [-1, 1].forEach((s) => P.caixa(L, 1.0, 0.3, cx + nx * s * (R - 0.15), 0.5, cz + nz * s * (R - 0.15), conc, { ry: ang }));   /* mureta na base das paredes */
    for (let d = -L / 2 + 6; d < L / 2; d += 12) P.caixa(1.2, 0.08, 0.2, cx + Math.cos(ang) * d, Hp - 0.3, cz - Math.sin(ang) * d, K.emissor(0xffe9b0, 1.4), { ry: ang });   /* luminárias */
    [inicio, fim].forEach((p) => { const portico = new T.RingGeometry(R, R + 1.4, 24, 1, 0, Math.PI); portico.scale(1, Hp / R, 1); const pm = K.wf ? K.pintado(0x8f9396) : (() => { const m3 = K.pintado(0x8f9396).clone(); m3.side = T.DoubleSide; m3.userData = { odCompartilhado: true }; return m3; })(); P.add(portico, pm, p.x, 0, p.z, { ry: ang + Math.PI / 2 }); P.caixa(0.6, 4.6, 2 * R + 7, p.x, Hp + 2.0, p.z, K.pintado(0x8f9396), { ry: ang }); [-1, 1].forEach((k) => P.caixa(0.6, Hp, 3.2, p.x + nx * k * (R + 2.0), Hp / 2, p.z + nz * k * (R + 2.0), K.pintado(0x8f9396), { ry: ang })); });   /* pórtico: arco + parede de testa sobre a boca + alas laterais */
  }

  // ─────────────────────────── [248ª] testa (emboque) das bocas abertas no relevo ───────────────────────────
  /** Contorno da abertura: elipse com centro cc acima da pista, meia largura a e topo hT (a = R, hT = cc + R → o próprio anel da
   *  tuneladora), cortada 0,35 m abaixo da pista (como o anel do Tracado.tunel3D). [[u, v], …] de um pé ao outro passando pelo topo. */
  function arcoTunel(a, hT, cc, nSeg) { const b = Math.max(0.5, hT - cc), th0 = Math.asin(cl((-0.35 - cc) / b, -1, 1)), out = []; for (let k = 0; k <= nSeg; k++) { const t = th0 + (Math.PI - 2 * th0) * k / nSeg; out.push([Math.cos(t) * a, cc + Math.sin(t) * b]); } return out; }
  /** Altura da grade (local do terreno, já recortada) no ponto (x, z) — bilinear. */
  function hGrade(G, x, z) { const n = G.n, fx = cl((x / G.W + 0.5) * n, 0, n - 1e-6), fz = cl((z / G.D + 0.5) * n, 0, n - 1e-6), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, h = (a, b) => G.H[b * (n + 1) + a]; return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v; }
  /** Matriz da boca: X = lateral (u), Y = vertical, Z = para dentro do túnel; origem no eixo, na cota do greide. */
  function baseBoca(T, p, tin) { const M = new T.Matrix4(); M.makeBasis(new T.Vector3(tin.z, 0, -tin.x), new T.Vector3(0, 1, 0), new T.Vector3(tin.x, 0, tin.z)); M.setPosition(p.x, p.y, p.z); return M; }
  function concretoDS(c) { const C = c.engine._odMats = c.engine._odMats || new Map(); if (!C.has('terrenoTunel_concDS')) { const m = c.K.pintado(0x9b9c98).clone(); m.side = c.T.DoubleSide; m.userData = { odCompartilhado: true }; C.set('terrenoTunel_concDS', m); } return C.get('terrenoTunel_concDS'); }
  /** TESTA de concreto na boca: parede espessa (2 × diagonal da célula da grade, cobre a borda do recorte) com o furo da abertura; o topo
   *  acompanha o aterro/encosta atrás dela e as abas morrem no chão. Com abertura maior que o anel: emboque (abóbada curta) + anel de
   *  fechamento entre a abertura e o anel da tuneladora. */
  function testaTunel(P, c, G, tu, pt) {
    const T = c.T, K = c.K, p = pt.p, tin = pt.tin, nU = { x: tin.z, z: -tin.x }, dg = G.diag + 0.2, a = tu.a, hT = tu.hT;
    const em = (u, w) => hGrade(G, p.x + nU.x * u + tin.x * w, p.z + nU.z * u + tin.z * w) - p.y;
    const monte = (u) => hT + TUN_COB - Math.max(0, Math.abs(u) - (a + 0.8)) * TUN_LADO;
    const topo = (u) => Math.min(hT + TUN_COB + 12, Math.max(monte(u), em(u, dg), em(u, dg * 0.5))) + 0.3;
    let U = a + 0.6 + G.diag + 0.5; const Umin = U;
    for (let u = Umin; u < 45; u += 0.5) { U = u; const m = monte(u); if (m <= -0.3 || (m <= Math.min(em(u, -dg), em(-u, -dg)) && m <= Math.min(em(u, dg), em(-u, dg)))) break; }
    const sh = new T.Shape(); sh.moveTo(-U, -0.6); sh.lineTo(U, -0.6);
    const passo = 0.5; for (let u = U; u >= -U - 1e-6; u -= passo) sh.lineTo(u, Math.max(topo(u), -0.3));
    const fur = new T.Path(), arc = arcoTunel(a - 0.03, hT - 0.03, tu.cc, 28); arc.forEach(([u, v], k) => (k ? fur.lineTo(u, v) : fur.moveTo(u, v))); fur.closePath(); sh.holes.push(fur);
    const geo = new T.ExtrudeGeometry(sh, { depth: 2 * dg, bevelEnabled: false, curveSegments: 4 }); geo.translate(0, 0, -dg); geo.applyMatrix4(baseBoca(T, p, tin));
    const conc = K.wf ? K.plastico() : K.pintado(0x9b9c98);
    P.add(geo, conc, 0, 0, 0);
    /* friso (pingadeira) no topo da abertura */
    P.add((() => { const g2 = new T.BoxGeometry(2 * a + 2.4, 0.5, 0.6); g2.translate(0, hT + 0.55, -dg - 0.25); g2.applyMatrix4(baseBoca(T, p, tin)); return g2; })(), K.wf ? K.plastico() : K.pintado(0x84857f), 0, 0, 0);
    if (tu.Lc > 0) {   /* abertura maior que o anel: emboque + anel de fechamento */
      const sAnel = pt.lado === 0 ? tu.s0 - 1.05 : tu.s1 + 1.05, s1 = Math.min(pt.sh, sAnel), s2 = Math.max(pt.sh, sAnel), lst = [];
      for (let s = s1; s <= s2 + 1e-6; s += 0.5) lst.push(pontoNoS(tu.pts, Math.min(s, s2)));
      const mDS = K.wf ? K.plastico() : concretoDS(c);
      if (lst.length > 1 && window.Tracado && Tracado.varrer) P.add(Tracado.varrer(T, lst, arcoTunel(a, hT, tu.cc, 24), { uvU: 6 }), mDS, 0, 0, 0);
      const pa = pontoNoS(tu.pts, sAnel), an = new T.Shape(), ext = arcoTunel(a, hT, tu.cc, 28); ext.forEach(([u, v], k) => (k ? an.lineTo(u, v) : an.moveTo(u, v))); an.lineTo(ext[ext.length - 1][0], -0.6); an.lineTo(ext[0][0], -0.6); an.closePath();
      const hr = new T.Path(), rg = arcoTunel(Math.min(tu.R + 0.02, a - 0.05), Math.min(tu.cc + tu.R + 0.02, hT - 0.05), tu.cc, 28); rg.forEach(([u, v], k) => (k ? hr.lineTo(u, v) : hr.moveTo(u, v))); hr.closePath(); an.holes.push(hr);
      const ga = new T.ShapeGeometry(an, 4); ga.applyMatrix4(baseBoca(T, pa, tin)); P.add(ga, mDS, 0, 0, 0);
    }
  }

  // ─────────────────────────── build ───────────────────────────
  const _rt = new Map();   /* id → { grade, g } (colisão) */
  function terreno(P, c) {
    const { K, T, W, D, obj } = c, G = gradeDe(obj, W, D), n = G.n;
    const geo = new T.PlaneGeometry(W, D, n, n); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position; for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getZ(i), ii = Math.round((x / W + 0.5) * n), jj = Math.round((z / D + 0.5) * n); pos.setY(i, G.H[jj * (n + 1) + ii]); }
    /* MESH PUNCHING na boca dos túneis: some o triângulo que, dentro do corredor da via, liga o piso do corte (≈ 0 m) ao morro sobre o
       túnel (≥ 7 m) — era ele que tampava a boca. O pórtico cobre a borda que sobra. */
    /* [248ª] bocas dos túneis de estradas/ferrovias livres: some o triângulo que ATRAVESSA o plano da testa dentro da largura da abertura
       (ligava o piso da trincheira ao aterro sobre o túnel e tampava a boca); a testa de concreto (espessa) cobre a borda do recorte. */
    const portasTunel = []; (G.tuneisTerreno || []).forEach((tu) => tu.portas.forEach((pt) => portasTunel.push({ tu, pt })));
    if (G.tuneis.length || portasTunel.length) {
      const idx = geo.index.array, novo = [], meio = (k) => ({ x: pos.getX(k), y: pos.getY(k), z: pos.getZ(k) });
      for (let t = 0; t < idx.length; t += 3) {
        const a1 = meio(idx[t]), b1 = meio(idx[t + 1]), c1 = meio(idx[t + 2]), ys = [a1.y, b1.y, c1.y], cen = { x: (a1.x + b1.x + c1.x) / 3, z: (a1.z + b1.z + c1.z) / 3 };
        let fura = G.tuneis.length && Math.max(...ys) - Math.min(...ys) > 3.5 && Math.min(...ys) < 2 && G.tuneis.some((tu) => { const ds = distSeg(cen, tu.cr); return ds.d < tu.cr.meia + 0.8 && ds.t > tu.t0 - 0.06 && ds.t < tu.t1 + 0.06; });
        if (!fura && portasTunel.length) {
          const vs = [idx[t], idx[t + 1], idx[t + 2]];
          for (const { tu, pt } of portasTunel) {
            const C = tu.corte; if (vs.some((v) => C.best[v] > TUN_DMAX)) continue;
            const ss = vs.map((v) => C.bS[v]), dm = (C.best[vs[0]] + C.best[vs[1]] + C.best[vs[2]]) / 3;
            if (Math.min(...ss) < pt.sh && Math.max(...ss) > pt.sh && dm < tu.a + 0.6 && Math.max(...ss) - Math.min(...ss) < G.diag * 1.5) { fura = true; pt.removidos++; break; }
          }
        }
        if (!fura) novo.push(idx[t], idx[t + 1], idx[t + 2]);
      }
      geo.setIndex(novo);
    }
    geo.computeVertexNormals(); geo.computeBoundingSphere();
    P.add(geo, K.wf ? K.plastico() : materialSplat(c.engine), 0, 0.02, 0, { solta: true, parte: 'relevo' });
    G.tuneis.forEach((tu) => { const a = tu.cr.a, b = tu.cr.b, p0 = { x: a.x + (b.x - a.x) * tu.t0, z: a.z + (b.z - a.z) * tu.t0 }, p1 = { x: a.x + (b.x - a.x) * tu.t1, z: a.z + (b.z - a.z) * tu.t1 }; createTunnelPortal(P, K, p0, p1, tu.cr.meia); });
    (G.tuneisTerreno || []).forEach((tu) => {   /* [248ª] testas das bocas abertas + galeria nos vãos entre túneis vizinhos unidos */
      tu.portas.forEach((pt) => { try { testaTunel(P, c, G, tu, pt); } catch (e) { console.warn('[Terreno] testa do túnel:', e); } });
      if (tu.open0 && window.Tracado && Tracado.varrer) tu.vaos.forEach(([g0, g1]) => { const fim = Math.min(g1 + 0.3, tu.sB1); if (fim <= g0) return; const lst = []; for (let s = g0 - 0.3; s < fim; s += 0.5) lst.push(pontoNoS(tu.pts, s)); lst.push(pontoNoS(tu.pts, fim)); if (lst.length > 1) P.add(Tracado.varrer(T, lst, arcoTunel(tu.R + 0.01, tu.cc + tu.R + 0.01, tu.cc, 24), { uvU: 6 }), K.wf ? K.plastico() : concretoDS(c), 0, 0, 0); });
    });
    c._grade = G;
  }
  function depoisTerreno(g, c) { _rt.set(c.obj.id, { obj: c.obj, grade: c._grade, g }); g.traverse((m) => { if (m.isMesh && m.userData.parte === 'relevo') { m.castShadow = false; m.receiveShadow = true; } }); }
  /** Altura do relevo (mundo) para quem anda — dentro do corredor de um túnel, abaixo do teto, vale a via. */
  function alturaTerreno(R, x, z, lim) {
    const o = R.obj, G = R.grade; if (!G) return null; const a = o.angulo || 0, c = Math.cos(a), s = Math.sin(a), dx = x - o.x, dz = z - o.y, lx = dx * c + dz * s, lz = -dx * s + dz * c;
    if (Math.abs(lx) > G.W / 2 || Math.abs(lz) > G.D / 2) return null;
    for (const tu of G.tuneis) { const ds = distSeg({ x: lx, z: lz }, tu.cr); if (ds.d < tu.cr.meia && ds.t >= tu.t0 && ds.t <= tu.t1 && (lim == null || lim < 5)) return 0; }
    /* [248ª] furo dos túneis de estradas/ferrovias livres (da testa até a frente da escavação): abaixo do teto, vale o piso da via */
    for (const B of G.bores || []) {
      if (lx < B.x0 || lx > B.x1 || lz < B.z0 || lz > B.z1) continue; let bd = 1e9, by = 0; const ps = B.pts;
      for (let k = 0; k < ps.length - 1; k++) { const a1 = ps[k], b1 = ps[k + 1], ex = b1.x - a1.x, ez = b1.z - a1.z, l2 = ex * ex + ez * ez || 1e-9, t = cl(((lx - a1.x) * ex + (lz - a1.z) * ez) / l2, 0, 1), d = Math.hypot(lx - a1.x - ex * t, lz - a1.z - ez * t); if (d < bd) { bd = d; by = a1.y + (b1.y - a1.y) * t; } }
      if (bd < B.meiaPiso && (lim == null || lim < by + B.hT - 1)) return by + B.off;
    }
    const n = G.n, fx = (lx / G.W + 0.5) * n, fz = (lz / G.D + 0.5) * n, i = Math.min(n - 1, Math.floor(fx)), j = Math.min(n - 1, Math.floor(fz)), u = fx - i, v = fz - j, h = (a2, b2) => G.H[b2 * (n + 1) + a2];
    return (h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v + 0.02;
  }
  function ganchoPiso() {
    const M = window.Mapping; if (!M || !M.alturaDoPiso || M._odTerrenoPiso) return; M._odTerrenoPiso = true; const orig = M.alturaDoPiso;
    M.alturaDoPiso = function (map, x, z, opc) {
      if (!_rt.size) return orig.apply(this, arguments); const o2 = Object.assign({}, opc || {}, { ignorarTipos: ((opc && opc.ignorarTipos) || []).concat(['terreno']) }), r = orig.call(this, map, x, z, o2), lim = opc && opc.limite; let melhor = null;   /* o topo da caixa do terreno não conta: vale a superfície do relevo */
      _rt.forEach((R, id) => { if (!R.g.parent) { _rt.delete(id); return; } const h = alturaTerreno(R, x, z, lim); if (h != null && (melhor == null || h > melhor)) melhor = h; });
      if (melhor == null) return r; if (lim != null && melhor > lim + 1.2) return r;   /* paredão alto demais: não "teleporta" para o topo */
      return Math.max(r === 0 ? -1e9 : r, melhor);
    };
  }

  // ─────────────────────────── painel ───────────────────────────
  function painel(obj) {
    const c = cfgDe(obj), R = _rt.get(obj.id), tun = R && R.grade ? R.grade.tuneis.length : null;
    const inp = (id, rot, v, ex) => '<label class="map-panel-field"><span>' + rot + '</span><input id="' + id + '" type="number" value="' + v + '" ' + (ex || '') + '></label>';
    return '<div class="map-panel-section"><div class="map-panel-section-title">⛰️ Relevo</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">' + inp('obj-ter-alt', 'Altura máxima (m)', c.altura, 'min="2" max="150" step="1"') + inp('obj-ter-sem', 'Semente', c.semente, 'min="1" max="99999" step="1"') + inp('obj-ter-res', 'Resolução (divisões)', c.res, 'min="32" max="256" step="16"') + '</div>'
      + '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px"><button type="button" class="btn btn-primary btn-sm" id="obj-ter-ok">Aplicar</button><label class="btn btn-sm" style="cursor:pointer">🖼️ Carregar mapa de altura<input id="obj-ter-img" type="file" accept="image/*" style="display:none"></label>' + (c.hm ? '<button type="button" class="btn btn-sm" id="obj-ter-semimg">Voltar ao relevo gerado</button>' : '') + '</div>'
      + '<div style="font-size:11px;opacity:.75;margin-top:4px">Texturas pela altura e inclinação (grama, terra, areia, pedra, neve). Ruas, avenidas e linhas de trem retas que cruzam o terreno ganham corte e, onde o morro passa de 7 m, um túnel' + (tun != null ? ' — túneis agora: ' + tun : '') + '. Branco = alto, preto = baixo na imagem.</div></div>'
      + painelTuneis(obj, R);
  }
  /** [248ª] Seção "Túneis no relevo": liga/desliga o recorte, folgas da abertura e a lista dos túneis detectados (com tamanho por túnel). */
  function painelTuneis(obj, R) {
    const ct = cfgTun(obj), mo = (OD.REG.terreno.modelos[OD.modeloDe(obj)] || {}), W = +obj.largura || mo.w || 200, D = +obj.profundidade || mo.d || 200;
    let lst = R && R.grade && R.grade.tuneisTerreno; if (!lst) { try { const G = { tuneisTerreno: [] }; tracadosNoTerreno(obj, W, D).forEach((P) => P.tuneis.forEach((t) => G.tuneisTerreno.push({ key: t.key, nome: P.q.nome || (P.q.tipo === 'ferrovia' ? 'Ferrovia' : 'Estrada'), tipo: t.tipo, comp: t.f.s1 - t.f.s0, padrao: t.padrao, ov: t.ov, open0: t.open0, open1: t.open1, portas: [] }))); lst = G.tuneisTerreno; } catch (e) { lst = []; } }
    const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
    const inp = (id, rot, v, ex) => '<label class="map-panel-field"><span>' + rot + '</span><input id="' + id + '" type="number" value="' + v + '" ' + (ex || '') + '></label>';
    const linhas = lst.map((t, k) => '<div style="display:grid;grid-template-columns:1fr 64px 64px;gap:3px;align-items:center;font-size:11px"><span title="' + esc(t.key) + '">' + (k + 1) + '. ' + esc(t.nome) + ' — ' + (t.tipo === 'subsolo' ? 'subsolo' : 'montanha') + ' ' + (t.comp || 0).toFixed(0) + ' m · bocas ' + (t.open0 ? '✔' : '⏳') + '/' + (t.open1 ? '✔' : '⏳') + '</span>'
      + '<input type="number" min="0" max="60" step="0.5" data-terreno-tunel="' + esc(t.key) + ':l" value="' + (t.ov && t.ov.l ? t.ov.l : '') + '" placeholder="' + (t.padrao ? t.padrao.l.toFixed(1) : '') + '" title="Largura da abertura (m) — vazio = padrão (diâmetro do anel da tuneladora + folga)">'
      + '<input type="number" min="0" max="40" step="0.5" data-terreno-tunel="' + esc(t.key) + ':a" value="' + (t.ov && t.ov.a ? t.ov.a : '') + '" placeholder="' + (t.padrao ? t.padrao.a.toFixed(1) : '') + '" title="Altura da abertura sobre a pista (m) — vazio = padrão"></div>').join('');
    return '<div class="map-panel-section"><div class="map-panel-section-title">🚇 Túneis no relevo (estradas e ferrovias)</div>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="obj-ter-tun-int"' + (ct.internos ? ' checked' : '') + ' style="width:auto"> <span title="Abre as bocas na encosta (trincheira até a boca, testa de concreto com o furo) e deixa o interior do túnel livre do relevo">Mostrar túneis internos</span></label>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">' + inp('obj-ter-tun-el', 'Abertura dos túneis: largura extra (m)', ct.extraL, 'min="0" max="30" step="0.5"') + inp('obj-ter-tun-ea', 'Abertura dos túneis: altura extra (m)', ct.extraA, 'min="0" max="20" step="0.5"') + '</div>'
      + (lst.length ? '<div style="display:grid;grid-template-columns:1fr 64px 64px;gap:3px;font-size:10px;opacity:.65;margin-top:4px"><span>Túnel detectado</span><span>largura</span><span>altura</span></div>' + linhas : '<div style="font-size:11px;opacity:.7;margin-top:4px">Nenhuma estrada ou ferrovia de traçado livre passa em túnel por este terreno.</div>')
      + '<div style="display:flex;gap:4px;margin-top:4px"><button type="button" class="btn btn-primary btn-sm" id="obj-ter-tun-ok">Aplicar túneis</button></div>'
      + '<div style="font-size:11px;opacity:.75;margin-top:4px">A abertura padrão é o anel da tuneladora (rodovia: meia largura + 0,6 m; ferrovia: Ø 7,4 m). As bocas só abrem quando a obra chega nelas: a boca de saída aparece quando a tuneladora termina de escavar.</div></div>';
  }
  function wire(panel, obj, ctx, salvar) {
    const q = (s) => panel.querySelector(s), ok = q('#obj-ter-ok'); if (ok) ok.addEventListener('click', () => salvar({ terreno: Object.assign({}, obj.terreno || {}, { altura: +q('#obj-ter-alt').value, semente: +q('#obj-ter-sem').value, res: +q('#obj-ter-res').value }), altura: +q('#obj-ter-alt').value }));
    const sm = q('#obj-ter-semimg'); if (sm) sm.addEventListener('click', () => { const t = Object.assign({}, obj.terreno || {}); delete t.hm; salvar({ terreno: t }); });
    const tk = q('#obj-ter-tun-ok'), ti = q('#obj-ter-tun-int'), lerTun = () => {   /* [248ª] túneis no relevo */
      const t0 = Object.assign({}, (obj.terreno && obj.terreno.tuneis) || {}), por = Object.assign({}, t0.por || {});
      panel.querySelectorAll('[data-terreno-tunel]').forEach((el) => { const s = el.dataset.terrenoTunel, i = s.lastIndexOf(':'), key = s.slice(0, i), k = s.slice(i + 1), v = parseFloat(el.value); const e = Object.assign({}, por[key] || {}); if (Number.isFinite(v) && v > 0) e[k] = v; else delete e[k]; if (Object.keys(e).length) por[key] = e; else delete por[key]; });
      return Object.assign(t0, { internos: ti ? ti.checked : true, extraL: Math.max(0, parseFloat(q('#obj-ter-tun-el').value) || 0), extraA: Math.max(0, parseFloat(q('#obj-ter-tun-ea').value) || 0), por });
    };
    const salvarTun = () => salvar({ terreno: Object.assign({}, obj.terreno || {}, { tuneis: lerTun() }) });
    if (tk) tk.addEventListener('click', salvarTun); if (ti) ti.addEventListener('change', salvarTun);
    const im = q('#obj-ter-img'); if (im) im.addEventListener('change', () => { const f = im.files && im.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { const img = new Image(); img.onload = () => { const n = 129, cv = document.createElement('canvas'); cv.width = cv.height = n; const g = cv.getContext('2d'); g.drawImage(img, 0, 0, n, n); const d = g.getImageData(0, 0, n, n).data; let bin = ''; for (let i = 0; i < n * n; i++) bin += String.fromCharCode(Math.round(d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114)); salvar({ terreno: Object.assign({}, obj.terreno || {}, { hm: btoa(bin) }) }); }; img.src = rd.result; }; rd.readAsDataURL(f); });
  }

  // ─────────────────────────── registro ───────────────────────────
  function garantirCategoria() { const C = window.ObjCategorias; if (!C || !C.CATEGORIAS || C.CATEGORIAS.some((x) => x.id === 'cidade')) return; const i = C.CATEGORIAS.findIndex((x) => x.id === 'outros'); C.CATEGORIAS.splice(i < 0 ? C.CATEGORIAS.length : i, 0, { id: 'cidade', label: 'Objetos da cidade', cor: '#f97316', icone: '🏙️' }); }
  garantirCategoria();
  if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar('terreno', { rotulo: 'Terreno com relevo (montanha, colinas, serra, vale)', categoria: 'cidade', especial: true, perfil: { w: 200, d: 200, h: 30, y0: 0, color: 0x4f7a33 }, icone: '<path d="M2 20l7-11 4 6 3-4 6 9z"/>', build: () => true });
  if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('terreno', 'cidade');
  const md = (rot, w, d, h, modelo) => ({ rotulo: rot, w, d, h, build: (P, c) => { c.obj.terreno = Object.assign({ modelo }, c.obj.terreno || {}, { modelo }); terreno(P, c); }, depois: depoisTerreno, colisores: () => [] });
  OD.registrar('terreno', { rotulo: 'Terreno com relevo', padrao: 'colinas', naoApoio: true, semEmpilhar: true, painelExtra: painel, wireExtra: wire, modelos: {
    colinas: md('Colinas suaves 200 × 200 m (até 30 m)', 200, 200, 30, 'colinas'),
    montanha: md('Montanha 260 × 260 m (pico de 60 m, neve no topo)', 260, 260, 60, 'montanha'),
    serra: md('Serra (espigão) 300 × 160 m (40 m)', 300, 160, 40, 'serra'),
    vale: md('Vale entre morros 240 × 200 m (35 m)', 240, 200, 35, 'vale'),
  } });
  const m0 = OD.REG.terreno.modelos; Object.keys(m0).forEach((k) => { const mm = m0[k]; const h0 = mm.h; mm.build = ((b) => function (P, c) { if (!c.obj.terreno || c.obj.terreno.altura == null) c.obj.terreno = Object.assign({}, c.obj.terreno || {}, { altura: h0 }); return b.call(this, P, c); })(mm.build); });
  ganchoPiso();
  /* [248ª] RE-CORTE em baixa frequência (a cada 1,5 s, nunca por quadro): se a assinatura dos traçados/túneis/frente da obra que cruzam um
     terreno montado mudou desde a construção dele, o terreno é refeito (uma vez; no máximo a cada 3 s). */
  const _vigiaTuneis = setInterval(() => {
    const V = window.View3D, E = V && V._engine; if (!E || !E._ready || !_rt.size || document.hidden) return; const agora = performance.now();
    _rt.forEach((R, id) => {
      if (!R.g || !R.g.parent || !R.grade) return; if (R.tRefazTuneis && agora - R.tRefazTuneis < 3000) return;
      let sg; try { sg = sigTun(R.obj, R.grade.W, R.grade.D); } catch (e) { return; }
      if (sg !== R.grade.sigTuneis) { R.tRefazTuneis = agora; R.grade.sigTuneis = sg; try { if (window.InfraTipos && InfraTipos.refazer) InfraTipos.refazer(id); else E.rebuildObjectIncremental(R.obj); } catch (e) { console.warn('[Terreno] re-corte dos túneis:', e); } }
    });
  }, 1500);
  window.ODTerreno = { alturaFn, gradeDe, corredores, createTunnelPortal, runtimes: _rt, alturaTerreno, /* [248ª] */ tracadosNoTerreno, sigTun, cfgTun, secaoTunel, hGrade, _vigiaTuneis };
})();
