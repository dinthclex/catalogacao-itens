/* js/mapa2d-geometria-gigante.js — [329ª] retângulos gigantes recortados na tela, em qualquer desenho do mapa 2D.
 *
 * Pedido (verbatim): "No mapa 2D, estava em um mapa selecionei vários objetos viga-parapeito com a ferramenta de seleção e o método
 * clicar e arrastar para gerar a área de seleção e selecionar os objetos (7 viga-parapeito). Depois, ampliei até o limite (6400%).
 * Quando estava chegando próximo do limite, começou a dar algumas travadas e cair significativamente o FPS. Verifique o que está
 * acontecendo e implemente a solução. Mesmo não tendo qualuqer objeto selecionado, em 6400% de zoom ou próximo disso, continua com o
 * FPS bem mais baixo do que o normal."
 *
 * O QUE ACONTECIA: a perna do T da viga-parapeito é desenhada na planta como um retângulo com contorno TRACEJADO (ctx.rect + setLineDash),
 * sempre, com ou sem seleção. A 6400% (~240 000 px por metro) a perna de 7,5 m vira um retângulo de ~1,8 milhão de px de lado: o
 * rasterizador (principalmente o da placa de vídeo) monta cada traço do tracejado do contorno INTEIRO — centenas de milhares de traços
 * por objeto, quase todos fora da tela — e o preenchimento também é feito com a geometria inteira. Com 7 vigas, eram alguns milhões de
 * traços por quadro. Perto do limite o custo cresce com o zoom; um pouco acima o Skia desiste do tracejado (limite de 1 milhão de
 * traços) e fica rápido de novo, por isso o travamento aparecia "chegando próximo do limite". Um teste com sondas no contexto do canvas
 * achou também o fantasma quadrado da ferramenta Parede (fillRect/strokeRect) nas mesmas condições.
 *
 * SOLUÇÃO: no contexto 2D do mapa, rect(), fillRect() e strokeRect() passam a recortar o retângulo na área visível (+ 64 px de folga, que
 * fica fora da tela) quando ele é maior que 4 telas — o mesmo critério do [298ª] (_poligonoVisivel298), mas agora valendo para todo
 * desenho que usa retângulos (objetos de qualquer módulo, ghosts, guias), sem precisar mexer em cada um. O recorte é feito em px de
 * tela (com a transformação atual, inclusive rotação e escala) e convertido de volta, então o desenho na tela fica igual e o custo deixa
 * de crescer com o zoom. Retângulos normais (a quase totalidade) seguem pelo caminho nativo sem custo extra. */
(function () {
  'use strict';
  const M = 64;   /* folga fora da tela: o contorno recortado cai nela (invisível) */
  function limites(ctx) { const W = ctx.canvas.width, H = ctx.canvas.height; return { W, H, lim: 4 * Math.max(W, H) }; }
  /* anel (px LOCAIS do ctx) → anel recortado (px locais), ou null se não precisa recortar; [] se sumiu da tela */
  function recortar(ctx, pts) {
    let m; try { m = ctx.getTransform(); } catch (e) { return null; }
    const { W, H, lim } = limites(ctx);
    const S = pts.map((p) => [m.a * p[0] + m.c * p[1] + m.e, m.b * p[0] + m.d * p[1] + m.f]);
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of S) { if (p[0] < x0) x0 = p[0]; if (p[0] > x1) x1 = p[0]; if (p[1] < y0) y0 = p[1]; if (p[1] > y1) y1 = p[1]; }
    if (x1 - x0 < lim && y1 - y0 < lim) return null;
    const a0 = -M, b0 = -M, a1 = W + M, b1 = H + M;
    if (x1 < a0 || x0 > a1 || y1 < b0 || y0 > b1) return [];
    const em = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t];
    const cortar = (P, dentro, cruza) => { const out = []; for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length], ia = dentro(A), ib = dentro(B); if (ia) out.push(A); if (ia !== ib) out.push(cruza(A, B)); } return out; };
    let Q = S;   /* Sutherland–Hodgman contra o retângulo da tela (+ folga) */
    Q = cortar(Q, (p) => p[0] >= a0, (A, B) => em(A, B, (a0 - A[0]) / (B[0] - A[0]))); if (Q.length < 3) return [];
    Q = cortar(Q, (p) => p[0] <= a1, (A, B) => em(A, B, (a1 - A[0]) / (B[0] - A[0]))); if (Q.length < 3) return [];
    Q = cortar(Q, (p) => p[1] >= b0, (A, B) => em(A, B, (b0 - A[1]) / (B[1] - A[1]))); if (Q.length < 3) return [];
    Q = cortar(Q, (p) => p[1] <= b1, (A, B) => em(A, B, (b1 - A[1]) / (B[1] - A[1]))); if (Q.length < 3) return [];
    let inv; try { inv = m.inverse(); } catch (e) { return null; }
    if (!isFinite(inv.a) || !isFinite(inv.d)) return null;
    return Q.map((p) => [inv.a * p[0] + inv.c * p[1] + inv.e, inv.b * p[0] + inv.d * p[1] + inv.f]);
  }
  const anelDoRet = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
  function instalar(ctx) {
    if (!ctx || ctx.__gigante329) return; ctx.__gigante329 = true;
    try { gravarCaminho(ctx); } catch (e) { /* ignora */ }   /* [330ª] */
    const P = CanvasRenderingContext2D.prototype, rect = P.rect, fillRect = P.fillRect, strokeRect = P.strokeRect;
    const grande = (ctx2, w, h) => { const m = ctx2.getTransform(), s = Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)); return Math.max(Math.abs(w), Math.abs(h)) * s >= limites(ctx2).lim; };
    ctx.rect = function (x, y, w, h) {
      const reg = (pts) => { if (this.__cam) { this.__cam.push(1, pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) this.__cam.push(2, pts[i][0], pts[i][1]); this.__cam.push(3); } };   /* [330ª] grava como subcaminho fechado (e os moveTo/lineTo abaixo usam o nativo) */
      const nm = this.__nat330 || CanvasRenderingContext2D.prototype;
      if (!(isFinite(w) && isFinite(h)) || !grande(this, w, h)) { reg(anelDoRet(x, y, w, h)); return rect.call(this, x, y, w, h); }
      const q = recortar(this, anelDoRet(x, y, w, h)); if (q === null) { reg(anelDoRet(x, y, w, h)); return rect.call(this, x, y, w, h); } if (!q.length) return; reg(q);
      nm.moveTo.call(this, q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) nm.lineTo.call(this, q[i][0], q[i][1]); nm.closePath.call(this);
    };
    const viaPath = (orig, metodo) => function (x, y, w, h) {
      if (!(isFinite(w) && isFinite(h)) || !grande(this, w, h)) return orig.call(this, x, y, w, h);
      const q = recortar(this, anelDoRet(x, y, w, h)); if (q === null) return orig.call(this, x, y, w, h); if (!q.length) return;
      const p = new Path2D(); p.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) p.lineTo(q[i][0], q[i][1]); p.closePath();
      return metodo === 'fill' ? this.fill(p) : this.stroke(p);
    };
    ctx.fillRect = viaPath(fillRect, 'fill');
    const sr0 = viaPath(strokeRect, 'stroke');
    ctx.strokeRect = function (x, y, w, h) {   /* [332ª] o retângulo de hover também em dois tons */
      const cor = String(this.strokeStyle || '').toLowerCase(); let dash = null; try { dash = this.getLineDash(); } catch (e) { /* ignora */ }
      if (!this.__hover332 && CORES_HOVER.has(cor) && dash && dash.length && ((window.MapConfig && MapConfig._cache) || {}).hover2DContraste332 !== false) { const p = new Path2D(); p.rect(x, y, w, h); return this.stroke(p); }
      return sr0.call(this, x, y, w, h);
    };
  }
  /* ─────────────── [330ª] TRACEJADO de qualquer caminho gigante (arcos, linhas, curvas) ───────────────
     Pedido (verbatim): "Sobre o Mapa 2D a 6400 %, do mesmo jeito que o FPS caía por causa do contorno tracejado da perna em T da viga,
     desenhado inteiro, com milhões de traços fora da tela, faça o teste para os demais objetos. Ou implemente uma sistemática de corte de
     qualquer objeto para desenhar só o que está na tela para não desenhar todo o objeto e ficar milhões de pixels diminuindo
     significativamente o FPS."
     O TESTE (t330-gig-todos: os ~2 800 alvos — todos os modelos do catálogo, todas as portas e janelas, paredes — com o quadro centrado em
     cada um a 6400 %) achou o mesmo problema em: arcos de giro TRACEJADOS de todas as portas (≈ 23 ms por quadro, cada um; o arco de
     1,2 m vira ~1,8 milhão de px de contorno), faixas tracejadas de vias/estradas/calçadas/posto e alguns veículos (17–25 ms). O que custa
     é sempre o mesmo: o rasterizador monta cada traço do tracejado do caminho INTEIRO, quase todo fora da tela.
     A SISTEMÁTICA: o contexto 2D do mapa grava o caminho que está sendo montado (moveTo/lineTo/arc/ellipse/curvas/rect — só os números, sem
     custo de desenho). No stroke() com tracejado, se o caminho na tela passa de 4 telas, ele é achatado (com passo pelo raio na tela, erro
     < 0,25 px), cortado na área visível (+ 64 px de folga) e cada trecho visível é traçado com o lineDashOffset da distância percorrida até
     ele — o tracejado fica no mesmo lugar ao arrastar o mapa. Depois o caminho original é refeito (um fill() logo em seguida continua
     certo). Caminhos normais e traços sem tracejado seguem pelo caminho nativo. */
  const OPS = { M: 1, L: 2, Z: 3, A: 4, E: 5, C: 6, Q: 7 };
  function gravarCaminho(ctx) {
    const P = CanvasRenderingContext2D.prototype, nat = {};
    ['beginPath', 'moveTo', 'lineTo', 'closePath', 'arc', 'ellipse', 'bezierCurveTo', 'quadraticCurveTo', 'arcTo', 'roundRect', 'stroke'].forEach((k) => { nat[k] = P[k]; });
    ctx.__cam = []; ctx.__camRuim = false; ctx.__nat330 = nat;
    ctx.beginPath = function () { this.__cam.length = 0; this.__camRuim = false; return nat.beginPath.call(this); };
    ctx.moveTo = function (x, y) { this.__cam.push(OPS.M, x, y); return nat.moveTo.call(this, x, y); };
    ctx.lineTo = function (x, y) { this.__cam.push(OPS.L, x, y); return nat.lineTo.call(this, x, y); };
    ctx.closePath = function () { this.__cam.push(OPS.Z); return nat.closePath.call(this); };
    ctx.arc = function (x, y, r, a0, a1, ccw) { this.__cam.push(OPS.A, x, y, r, r, 0, a0, a1, ccw ? 1 : 0); return nat.arc.apply(this, arguments); };
    ctx.ellipse = function (x, y, rx, ry, rot, a0, a1, ccw) { this.__cam.push(OPS.E, x, y, rx, ry, rot, a0, a1, ccw ? 1 : 0); return nat.ellipse.apply(this, arguments); };
    ctx.bezierCurveTo = function (a, b, c, d, e, f) { this.__cam.push(OPS.C, a, b, c, d, e, f); return nat.bezierCurveTo.apply(this, arguments); };
    ctx.quadraticCurveTo = function (a, b, c, d) { this.__cam.push(OPS.Q, a, b, c, d); return nat.quadraticCurveTo.apply(this, arguments); };
    ctx.arcTo = function () { this.__camRuim = true; return nat.arcTo.apply(this, arguments); };
    if (nat.roundRect) ctx.roundRect = function () { this.__camRuim = true; return nat.roundRect.apply(this, arguments); };
    ctx.stroke = function (path) {
      if (contrasteHover(this, nat, path)) return;   /* [332ª] */
      if (path || this.__camRuim || !this.__cam.length) return nat.stroke.apply(this, arguments);
      let dash; try { dash = this.getLineDash(); } catch (e) { dash = null; }
      if (!dash || !dash.length) return nat.stroke.call(this);
      if (!tracejadoGigante(this, nat)) return nat.stroke.call(this);
    };
  }
  /* [332ª] "Sobre o hover dos objetos no mapa 2D, quando tem muitos objetos acaba ficando muito claro 'atrás' do que a câmera observa [...]
     o destaque branco com traços finos do hover acaba não ficando muito visível. Deve ter algum jeito de resolvermos isso para todas as
     situações." — todo traço TRACEJADO nas cores do hover (cinzas/brancos dos destaques de hover do mapa) passa a ser desenhado em DOIS
     TONS: primeiro uma faixa escura contínua um pouco mais larga, depois os traços claros por cima. Fica legível sobre fundo claro (a faixa
     escura) e escuro (os traços claros), em qualquer quantidade de objetos. Configurações 2D › "Hover com contorno escuro" (padrão: ligado). */
  const CORES_HOVER = new Set(['#9d9ea0', '#848688', '#e6e7e7', '#c9cacb', '#a3a5a8']);
  function contrasteHover(ctx, nat, path) {
    if (((window.MapConfig && MapConfig._cache) || {}).hover2DContraste332 === false || ctx.__hover332) return false;
    const cor = String(ctx.strokeStyle || '').toLowerCase(); if (!CORES_HOVER.has(cor)) return false;
    let dash; try { dash = ctx.getLineDash(); } catch (e) { return false; } if (!dash || !dash.length) return false;
    ctx.__hover332 = true;
    try {
      const lw = ctx.lineWidth, ga = ctx.globalAlpha; ctx.save(); ctx.setLineDash([]); ctx.globalAlpha = Math.max(ga, 0.85); ctx.strokeStyle = 'rgba(6,8,12,0.9)'; ctx.lineWidth = lw + 2.5; if (path) nat.stroke.call(ctx, path); else nat.stroke.call(ctx); ctx.restore();
      ctx.save(); ctx.strokeStyle = '#f8fafc'; ctx.globalAlpha = Math.max(ga, 0.95); if (path) nat.stroke.call(ctx, path); else ctx.stroke(); ctx.restore();
    } finally { ctx.__hover332 = false; }
    return true;
  }
  /* devolve true se tratou (desenhou só os trechos visíveis); false = segue o nativo */
  function tracejadoGigante(ctx, nat) {
    let m; try { m = ctx.getTransform(); } catch (e) { return false; }
    const { W, H, lim } = limites(ctx), C = ctx.__cam, sc = Math.sqrt(Math.abs(m.a * m.d - m.b * m.c)) || 1;
    const tx = (x, y) => m.a * x + m.c * y + m.e, ty = (x, y) => m.b * x + m.d * y + m.f;
    /* 1) caixa do caminho na tela (arcos/elipses: centro ± raio) — se for pequena, nativo */
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; const caixa = (X, Y) => { if (X < x0) x0 = X; if (X > x1) x1 = X; if (Y < y0) y0 = Y; if (Y > y1) y1 = Y; };
    for (let i = 0; i < C.length;) {
      const op = C[i];
      if (op === OPS.M || op === OPS.L) { caixa(tx(C[i + 1], C[i + 2]), ty(C[i + 1], C[i + 2])); i += 3; }
      else if (op === OPS.Z) i += 1;
      else if (op === OPS.A || op === OPS.E) { const r = Math.max(C[i + 3], C[i + 4]) * sc, X = tx(C[i + 1], C[i + 2]), Y = ty(C[i + 1], C[i + 2]); caixa(X - r, Y - r); caixa(X + r, Y + r); i += 9; }
      else if (op === OPS.C) { for (let k = 0; k < 3; k++) caixa(tx(C[i + 1 + 2 * k], C[i + 2 + 2 * k]), ty(C[i + 1 + 2 * k], C[i + 2 + 2 * k])); i += 7; }
      else if (op === OPS.Q) { for (let k = 0; k < 2; k++) caixa(tx(C[i + 1 + 2 * k], C[i + 2 + 2 * k]), ty(C[i + 1 + 2 * k], C[i + 2 + 2 * k])); i += 5; }
      else return false;
    }
    if (x1 - x0 < lim && y1 - y0 < lim) return false;
    const Mx = M + Math.abs(+ctx.lineWidth || 1) * sc / 2 + 2;   /* folga + meia espessura do traço (anéis grossos de seleção) */
    const a0 = -Mx, b0 = -Mx, a1 = W + Mx, b1 = H + Mx;
    if (x1 < a0 || x0 > a1 || y1 < b0 || y0 > b1) return true;   /* inteiro fora da tela: nada a traçar (o caminho continua o mesmo para um fill) */
    let inv; try { inv = m.inverse(); } catch (e) { return false; } if (!isFinite(inv.a) || !isFinite(inv.d)) return false;
    /* 2) achata em px de tela, subcaminho por subcaminho (buffer reaproveitado; transformação em linha — caminhos de vias têm milhares de pontos) */
    const ma = m.a, mb = m.b, mc = m.c, md = m.d, me = m.e, mf = m.f;
    let B = tracejadoGigante._buf || (tracejadoGigante._buf = new Float64Array(1 << 16)), nB = 0; const subs = [];   /* subs: [início, fim) em B */
    let ini0 = -1, lastX = 0, lastY = 0, iniX = 0, iniY = 0; const extra = new Map();   /* índice do ponto final de um salto → comprimento que faltou */
    const cresce = (n) => { if (nB + n > B.length) { const B2 = new Float64Array(Math.max(B.length * 2, nB + n + 1024)); B2.set(B.subarray(0, nB)); B = tracejadoGigante._buf = B2; } };
    const abre = () => { if (ini0 >= 0 && nB - ini0 >= 4) subs.push([ini0, nB]); ini0 = nB; };
    const pt = (X, Y) => { if (ini0 < 0) { ini0 = nB; iniX = X; iniY = Y; } cresce(2); B[nB++] = X; B[nB++] = Y; lastX = X; lastY = Y; };
    for (let i = 0; i < C.length;) {
      const op = C[i];
      if (op === OPS.M) { abre(); const x = C[i + 1], y = C[i + 2], X = ma * x + mc * y + me, Y = mb * x + md * y + mf; ini0 = nB; iniX = X; iniY = Y; pt(X, Y); i += 3; }
      else if (op === OPS.L) { const x = C[i + 1], y = C[i + 2]; pt(ma * x + mc * y + me, mb * x + md * y + mf); i += 3; }
      else if (op === OPS.Z) { if (ini0 >= 0) { pt(iniX, iniY); const X = iniX, Y = iniY; abre(); pt(X, Y); } i += 1; }
      else if (op === OPS.A || op === OPS.E) {
        /* arcos/elipses: subdivisão recursiva — um pedaço cuja caixa (corda + flecha) não cruza a tela vira um salto reto (com a diferença de
           comprimento anotada para o tracejado não escorregar); só os pedaços visíveis são achatados no passo fino. Um arco de 50 m a 6400 %
           tem ~75 milhões de px de raio: achatar inteiro seriam centenas de milhares de pontos. */
        const cx = C[i + 1], cy = C[i + 2], rx = C[i + 3], ry = C[i + 4], rot = C[i + 5], ccw = C[i + 8] === 1, an0 = C[i + 6], an1 = C[i + 7], TAU = Math.PI * 2;
        let span;
        if (!ccw) { span = an1 - an0; if (span >= TAU) span = TAU; else { span = ((span % TAU) + TAU) % TAU; if (span === 0 && an1 !== an0) span = TAU; } }
        else { span = an0 - an1; if (span >= TAU) span = TAU; else { span = ((span % TAU) + TAU) % TAU; if (span === 0 && an1 !== an0) span = TAU; } span = -span; }
        const rs = Math.max(rx, ry) * sc, passo = Math.max(1e-6, Math.min(0.2, 2 * Math.sqrt(0.5 / Math.max(1, rs)))), cr = Math.cos(rot), sr = Math.sin(rot);
        const PX = (t) => { const ex = rx * Math.cos(t), ey = ry * Math.sin(t), lx0 = cx + ex * cr - ey * sr, ly0 = cy + ex * sr + ey * cr; return [ma * lx0 + mc * ly0 + me, mb * lx0 + md * ly0 + mf]; };
        const rec = (t0, t1, p0, p1, prof) => {
          const d = Math.abs(t1 - t0), sag = rs * (1 - Math.cos(Math.min(Math.PI, d) / 2)) + 1;
          if (Math.max(p0[0], p1[0]) + sag < a0 || Math.min(p0[0], p1[0]) - sag > a1 || Math.max(p0[1], p1[1]) + sag < b0 || Math.min(p0[1], p1[1]) - sag > b1) {
            pt(p1[0], p1[1]); extra.set(nB - 2, Math.max(0, rs * d - Math.hypot(p1[0] - p0[0], p1[1] - p0[1]))); return;   /* fora: salto reto */
          }
          if (d <= passo * 24 || prof > 60) { const n = Math.max(1, Math.ceil(d / passo)); cresce(2 * n + 2); for (let k = 1; k <= n; k++) { const q = PX(t0 + (t1 - t0) * k / n); pt(q[0], q[1]); } return; }
          const tm = (t0 + t1) / 2, pm = PX(tm); rec(t0, tm, p0, pm, prof + 1); rec(tm, t1, pm, p1, prof + 1);
        };
        const nP = Math.max(1, Math.ceil(Math.abs(span) / (Math.PI / 2))); let pa = PX(an0); pt(pa[0], pa[1]);
        for (let k = 0; k < nP; k++) { const t0 = an0 + span * k / nP, t1 = an0 + span * (k + 1) / nP, pb = PX(t1); rec(t0, t1, pa, pb, 0); pa = pb; }
        i += 9;
      } else if (op === OPS.C || op === OPS.Q) {
        const q = op === OPS.Q, P0x = ini0 >= 0 ? lastX : ma * C[i + 1] + mc * C[i + 2] + me, P0y = ini0 >= 0 ? lastY : mb * C[i + 1] + md * C[i + 2] + mf;
        const K = q ? 2 : 3, Px = [], Py = []; for (let k = 0; k < K; k++) { const x = C[i + 1 + 2 * k], y = C[i + 2 + 2 * k]; Px.push(ma * x + mc * y + me); Py.push(mb * x + md * y + mf); }
        let L = Math.hypot(Px[0] - P0x, Py[0] - P0y); for (let k = 1; k < K; k++) L += Math.hypot(Px[k] - Px[k - 1], Py[k] - Py[k - 1]);
        const n = Math.min(200000, Math.max(4, Math.ceil(L / 6))); cresce(2 * n + 4);
        for (let k = 1; k <= n; k++) { const t = k / n, u = 1 - t; if (q) pt(u * u * P0x + 2 * u * t * Px[0] + t * t * Px[1], u * u * P0y + 2 * u * t * Py[0] + t * t * Py[1]); else pt(u * u * u * P0x + 3 * u * u * t * Px[0] + 3 * u * t * t * Px[1] + t * t * t * Px[2], u * u * u * P0y + 3 * u * u * t * Py[0] + 3 * u * t * t * Py[1] + t * t * t * Py[2]); }
        i += q ? 5 : 7;
      } else return false;
    }
    abre();
    /* 3) corta cada segmento na tela (+ folga) — Liang–Barsky em linha, com rejeição rápida — e junta os trechos visíveis, com a distância
       percorrida até cada um (para o lineDashOffset) */
    const trechos = [];
    for (const [s0, s1] of subs) {
      let dist = 0, run = null;
      for (let k = s0; k + 3 < s1; k += 2) {
        const X0 = B[k], Y0 = B[k + 1], X1 = B[k + 2], Y1 = B[k + 3], dx = X1 - X0, dy = Y1 - Y0, len = Math.sqrt(dx * dx + dy * dy);
        const ex0 = extra.size ? (extra.get(k + 2) || 0) : 0;
        if ((X0 < a0 && X1 < a0) || (X0 > a1 && X1 > a1) || (Y0 < b0 && Y1 < b0) || (Y0 > b1 && Y1 > b1) || len === 0) { run = null; dist += len + ex0; continue; }
        let t0 = 0, t1 = 1, ok = true;
        if (dx !== 0) { let r0 = (a0 - X0) / dx, r1 = (a1 - X0) / dx; if (r0 > r1) { const z = r0; r0 = r1; r1 = z; } if (r0 > t0) t0 = r0; if (r1 < t1) t1 = r1; } else if (X0 < a0 || X0 > a1) ok = false;
        if (dy !== 0) { let r0 = (b0 - Y0) / dy, r1 = (b1 - Y0) / dy; if (r0 > r1) { const z = r0; r0 = r1; r1 = z; } if (r0 > t0) t0 = r0; if (r1 < t1) t1 = r1; } else if (Y0 < b0 || Y0 > b1) ok = false;
        if (ok && t1 >= t0) {
          if (run && t0 === 0) run.pts.push(X0 + dx * t1, Y0 + dy * t1); else { run = { d: dist + len * t0, pts: [X0 + dx * t0, Y0 + dy * t0, X0 + dx * t1, Y0 + dy * t1] }; trechos.push(run); }
          if (t1 < 1) run = null;
        } else run = null;
        dist += len + ex0;
      }
    }
    /* 4) traça os trechos (de volta em coordenadas locais) e refaz o caminho original para um fill() que venha depois */
    const off0 = ctx.lineDashOffset || 0, lx = (X, Y) => inv.a * X + inv.c * Y + inv.e, ly = (X, Y) => inv.b * X + inv.d * Y + inv.f, cam = C.slice(), ruim = ctx.__camRuim;
    trechos.forEach((tr) => {
      nat.beginPath.call(ctx); nat.moveTo.call(ctx, lx(tr.pts[0], tr.pts[1]), ly(tr.pts[0], tr.pts[1]));
      for (let k = 2; k < tr.pts.length; k += 2) nat.lineTo.call(ctx, lx(tr.pts[k], tr.pts[k + 1]), ly(tr.pts[k], tr.pts[k + 1]));
      ctx.lineDashOffset = off0 + tr.d / sc; nat.stroke.call(ctx);
    });
    ctx.lineDashOffset = off0;
    nat.beginPath.call(ctx);
    for (let i = 0; i < cam.length;) {
      const op = cam[i];
      if (op === OPS.M) { nat.moveTo.call(ctx, cam[i + 1], cam[i + 2]); i += 3; } else if (op === OPS.L) { nat.lineTo.call(ctx, cam[i + 1], cam[i + 2]); i += 3; } else if (op === OPS.Z) { nat.closePath.call(ctx); i += 1; }
      else if (op === OPS.A) { nat.arc.call(ctx, cam[i + 1], cam[i + 2], cam[i + 3], cam[i + 6], cam[i + 7], cam[i + 8] === 1); i += 9; }
      else if (op === OPS.E) { nat.ellipse.call(ctx, cam[i + 1], cam[i + 2], cam[i + 3], cam[i + 4], cam[i + 5], cam[i + 6], cam[i + 7], cam[i + 8] === 1); i += 9; }
      else if (op === OPS.C) { nat.bezierCurveTo.call(ctx, cam[i + 1], cam[i + 2], cam[i + 3], cam[i + 4], cam[i + 5], cam[i + 6]); i += 7; }
      else { nat.quadraticCurveTo.call(ctx, cam[i + 1], cam[i + 2], cam[i + 3], cam[i + 4]); i += 5; }
    }
    ctx.__cam = cam; ctx.__camRuim = ruim;
    return true;
  }
  function ligar() {
    const R = window.Map2DRenderer; if (!R || !R.prototype || R.prototype.__gigante329) { if (!R) setTimeout(ligar, 300); return; }
    R.prototype.__gigante329 = true;
    const orig = R.prototype._renderFrame;
    R.prototype._renderFrame = function (opts) { try { instalar(this.ctx); } catch (e) { /* ignora */ } return orig.call(this, opts); };
  }
  window.Mapa2DGeometriaGigante = { instalar, recortar, tracejadoGigante };
  ligar();
})();
