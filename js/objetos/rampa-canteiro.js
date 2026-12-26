/* =====================================================================================================================
 * js/objetos/rampa-canteiro.js — [282ª rodada, 23/10/2026] RAMPA DE ACESSO (formatos, comprimento, granilite, peças estruturais
 * individuais, recortes) e CANTEIRO DE PEDRA GRÊS (caixa simples, densidade, marantas). Substitui a construção/painel/2D da rampa e do
 * canteiro da 255ª (od-rampa-canteiro.js continua sendo a base: modelos, materiais e utilidades de perfil).
 *
 * Pedidos (rampa):
 *   • "As extremidades do corrimão vão se afinando, devem permanecer com sua seção transversal de extremidade a extremidade." → o corrimão
 *     é um tubo DOBRADO de seção constante (Pecas.tuboDobrado): curvas de raio 2,5 × r nos cantos e tampa nas pontas.
 *   • "controlar a quantidade de vigas verticais e suas posições. Podendo deixar nenhuma. Por padrão [...] a da extremidade direita, do
 *     centro e da extremidade esquerda. Uma sistemática como os objetos pilar e viga." → "vigas verticais" = as vigas que correm ao longo
 *     da rampa (verticais na planta 2D): lista própria (Vigas longitudinais), padrão esquerda + centro + direita.
 *   • "campo para definir o comprimento da rampa [...] as outras medidas [...] ajustadas de acordo com a inclinação" → Comprimento
 *     (projeção horizontal, como na NBR 9050: i = h × 100 / c); mudar comprimento, desnível, inclinação, formato ou o patamar recalcula o
 *     resto mantendo a inclinação (ou o desnível, quando é a inclinação que muda) e a pegada (Largura × Profundidade).
 *   • "A textura do piso com placas claras e escuras deve ser possível colocar na rampa também ('Granilite'). Assim como a sistemática de
 *     definição dos padrões da placa clara e da placa escura." → Piso "Granilite" com a mesma configuração do piso (ordem C/E, medidas,
 *     borda, cores — js/objetos/pisos-referencia.js), desenhada em cada lance/patamar ao longo da subida.
 *   • "A sistemática do formato da escada ('Reto', 'Em L, vira à direita', 'Em L, vira à esquerda', 'Em U, vira à direita' e 'Em U, vira à
 *     esquerda') deve ser inserida no objeto rampa também. Deve haver algum jeito de poder posicionar o patamar" → Formato + "1º lance (m)":
 *     comprimento do lance antes do patamar (no reto, com 1 patamar intermediário).
 *   • "Vigas de borda [...] 'cortadas ao nível do chão' (como é atualmente) ou se continuam com seção transversal intacta até a extremidade"
 *     → campo "Ponta de baixo" em cada viga longitudinal.
 *   • "A quantidade de pilares, sua posição, seção transversal e altura devem ser configuráveis individualmente [...] Todos os pilares e
 *     vigas [...] também no seu comprimento e da onde iniciam em relação a um lado" → listas de Pilares, Vigas longitudinais e Vigas
 *     transversais (js/objetos/estrutura-itens.js), cada peça com posição, seção, comprimento/altura e deslocamento.
 *   • "regiões vazias como um recorte de um pilar que é perpendicular ao chão passando por aquela região da rampa [...] seção transversal e
 *     a posição, além da quantidade" → lista de Recortes (retangular ou redondo) que atravessa laje, guia, vigas e o piso.
 * Pedidos (canteiro):
 *   • 147 m de altura derrubava o FPS: cada pedra era um objeto → por padrão o canteiro agora é UMA caixa (paredes externas, internas e o
 *     topo) com a textura das pedras (blocos, juntas, tons e limo desenhados em canvas, repetidos pelo tamanho real); "Pedras individuais"
 *     continua como opção.
 *   • "Deve ter um outro campo, o de densidade de vegetação." → Densidade (%) — multiplica touceiras, folhas, talos e tufos de grama.
 *   • "No campo 'Tipo de plantas', deve haver mais uma opção: 'marantas' [...] preencher a parte de cima com talos marrons, finos e
 *     inclinados" (foto 'quina do canteiro com pedra grês') → talos (pecíolos) marrons de 25–60 cm, inclinados, cobrindo toda a terra, com
 *     folhas listradas nas pontas e folhas secas no chão.
 * Convenções do ObjDet: frente = +z, base em y = 0, x = largura (+x = ESQUERDA de quem sobe olhando para +z). JavaScript global puro; funciona
 * em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.ODRampaCanteiro || !window.Itens282) return;
  const OD = window.ObjDet, RC = window.ODRampaCanteiro, IT = window.Itens282, REG = OD.REG;
  const num = (v, d) => (Number.isFinite(+v) && v !== '' && v != null ? +v : d);
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const cm = (m) => Math.round(m * 1000) / 10;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const fmt = (v, d) => (+v).toFixed(d == null ? 2 : d).replace('.', ',');
  const TAU = Math.PI * 2;
  const { valor, abaixar, fundoLaje, recortar, cruza, solidoUY, texConcreto, maxNbr, campo, sel, chk, cor, ligar, reabrir } = RC;

  /* ─────────────────────────── geometria auxiliar ─────────────────────────── */
  /** Recorta o polígono (u, y) entre u = a e u = b (Sutherland–Hodgman). */
  function clipU(poly, a, b) {
    const corta = (pts, dentro, inter) => { const out = []; for (let i = 0; i < pts.length; i++) { const P = pts[i], Q = pts[(i + 1) % pts.length], dp = dentro(P), dq = dentro(Q); if (dp) out.push(P); if (dp !== dq) out.push(inter(P, Q)); } return out; };
    const ix = (u) => (P, Q) => { const t = (u - P[0]) / ((Q[0] - P[0]) || 1e-12); return [u, P[1] + (Q[1] - P[1]) * t]; };
    let r = corta(poly, (p) => p[0] >= a - 1e-9, ix(a)); if (r.length < 3) return [];
    r = corta(r, (p) => p[0] <= b + 1e-9, ix(b)); return r.length < 3 ? [] : r;
  }
  /** Faixas livres de [lo, hi] fora dos intervalos ocupados. */
  function livres(lo, hi, ocup) {
    const out = []; let u = lo; ocup.slice().sort((p, q) => p[0] - q[0]).forEach(([p, q]) => { if (p > u + 1e-6) out.push([u, Math.min(p, hi)]); u = Math.max(u, q); }); if (hi > u + 1e-6) out.push([u, hi]);
    return out.filter(([p, q]) => q - p > 1e-6);
  }
  /** Quebras em x (bordas dos recortes dentro de [x0, x1]). */
  function quebrasX(x0, x1, recs) { const xs = [x0, x1]; recs.forEach((r) => { if (r.x0 > x0 && r.x0 < x1) xs.push(r.x0); if (r.x1 > x0 && r.x1 < x1) xs.push(r.x1); }); return xs.sort((a, b) => a - b); }
  /** solidoUY com recortes verticais (retângulos { x0, x1, u0, u1 }): faixas em x; em cada faixa, o polígono é cortado fora dos vazios. */
  function solidoUYRec(P, T, poly, x0, x1, z0, mat, recs) {
    const rs0 = (recs || []).filter((r) => r.x1 > x0 + 1e-6 && r.x0 < x1 - 1e-6);
    if (!rs0.length) return solidoUY(P, T, poly, x0, x1, z0, mat);
    /* [291ª] recortes oblíquos (fatias com o vazio no plano (u, y)): em cada faixa, a seção menos os vazios (pode virar furo) */
    if (rs0.some((r) => r.obl)) {
      const PB = window.PolyBool2D, xs = quebrasX(x0, x1, rs0);
      for (let i = 0; i < xs.length - 1; i++) {
        const a = xs[i], b = xs[i + 1]; if (b - a < 1e-5) continue; const xm = (a + b) / 2;
        const aqui = rs0.filter((r) => r.x0 <= xm && r.x1 >= xm), oc = aqui.filter((r) => !r.obl).map((r) => [r.u0, r.u1]), regs = aqui.filter((r) => r.obl).map((r) => r.reg);
        let umin = Infinity, umax = -Infinity; poly.forEach((p) => { umin = Math.min(umin, p[0]); umax = Math.max(umax, p[0]); });
        const pecas = oc.length ? livres(umin, umax, oc).map(([p, q]) => clipU(poly, p, q)).filter((c) => c.length >= 3) : [poly];
        pecas.forEach((pc) => {
          if (!regs.length) { solidoUY(P, T, pc, a, b, z0, mat); return; }
          const fs = PB && PB.diferenca ? PB.diferenca(pc, regs) : null;
          (fs || [{ outer: pc, holes: [] }]).forEach((f) => solidoUYFuros(P, T, f, a, b, z0, mat));
        });
      }
      return;
    }
    const rs = rs0;
    let umin = Infinity, umax = -Infinity; poly.forEach((p) => { umin = Math.min(umin, p[0]); umax = Math.max(umax, p[0]); });
    const xs = quebrasX(x0, x1, rs);
    for (let i = 0; i < xs.length - 1; i++) {
      const a = xs[i], b = xs[i + 1]; if (b - a < 1e-5) continue; const xm = (a + b) / 2;
      const oc = rs.filter((r) => r.x0 <= xm && r.x1 >= xm).map((r) => [r.u0, r.u1]);
      if (!oc.length) { solidoUY(P, T, poly, a, b, z0, mat); continue; }
      livres(umin, umax, oc).forEach(([p, q]) => { const c = clipU(poly, p, q); if (c.length >= 3) solidoUY(P, T, c, a, b, z0, mat); });
    }
  }
  /** Superfície de cima (piso) acompanhando o perfil, com recortes; UV: s = largura (0…1), t = comprimento inclinado (0…1). */
  function superficieTopo(P, T, top, x0, x1, recs, mat, dy) {
    const segs = []; let acc = 0;
    for (let i = 0; i < top.length - 1; i++) { const a = top[i], b = top[i + 1], du = b[0] - a[0]; if (du < 1e-6) continue; const l = Math.hypot(du, b[1] - a[1]); segs.push({ a, b, du, s0: acc, l }); acc += l; }
    if (!segs.length || x1 - x0 < 1e-4) return; const Ltot = acc, pos = [], uv = [], umin = top[0][0], umax = top[top.length - 1][0];
    const rs = (recs || []).filter((r) => r.x1 > x0 + 1e-6 && r.x0 < x1 - 1e-6), xs = quebrasX(x0, x1, rs), W = x1 - x0;
    const em = (sg, u) => { const t = (u - sg.a[0]) / sg.du; return [sg.a[1] + (sg.b[1] - sg.a[1]) * t + dy, (sg.s0 + sg.l * t) / Ltot]; };
    for (let i = 0; i < xs.length - 1; i++) {
      const xa = xs[i], xb = xs[i + 1]; if (xb - xa < 1e-5) continue; const xm = (xa + xb) / 2;
      livres(umin, umax, rs.filter((r) => r.x0 <= xm && r.x1 >= xm).map((r) => [r.u0, r.u1])).forEach(([p, q]) => {
        segs.forEach((sg) => {
          const ua = Math.max(p, sg.a[0]), ub = Math.min(q, sg.b[0]); if (ub - ua < 1e-5) return;
          const [ya, ta] = em(sg, ua), [yb, tb] = em(sg, ub), sa = (x1 - xa) / W, sb = (x1 - xb) / W;
          /* face para cima: (xa,ua) (xa,ub) (xb,ub) / (xa,ua) (xb,ub) (xb,ua) */
          pos.push(xa, ya, ua, xa, yb, ub, xb, yb, ub, xa, ya, ua, xb, yb, ub, xb, ya, ua);
          uv.push(sa, ta, sa, tb, sb, tb, sa, ta, sb, tb, sb, ta);
        });
      });
    }
    if (!pos.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.computeVertexNormals();
    P.add(g, mat, 0, 0, 0);
  }
  /* [291ª] Pedido (Rampa de acesso, recortes): "deve ser possível selecionar se o recorte é com base em um pilar vertical perpendicular em
   * relação ao nível do chão (o método atual) e [...] com base em um pilar perpendicular à inclinação da rampa. Ao manipular o recorte, um
   * ghost de pilar deve aparecer [...] com outra cor. Deve ter um terceiro método podendo controlar dois eixos de giro (como pitch e yaw de
   * câmera) deste pilar de referência. Por padrão, [...] vertical."
   *   • it.eixo291 = 'vertical' (padrão, o corte de sempre) | 'perp' (eixo = normal da superfície da rampa no ponto do recorte) | 'livre'
   *     (it.pitch291 = inclinação a partir da vertical, it.yaw291 = direção da inclinação: 0° = rampa acima, 90° = para a direita de quem sobe).
   *   • O pilar de referência passa pelo ponto (Na largura, Ao longo) da SUPERFÍCIE da rampa; a seção (largura × comprimento, retangular ou
   *     redonda/elíptica) é perpendicular ao eixo. Para o corte, o pilar é fatiado em faixas finas na largura (x): em cada faixa, o vazio no
   *     plano (u, y) é o paralelogramo (ou o polígono da elipse) da interseção do pilar com o plano x = meio da faixa — e esse vazio é
   *     subtraído da laje, da guia, das vigas e do piso (PolyBool2D.diferenca: o vazio pode ser um furo no meio da seção). O piso de granilite
   *     usa o trecho da superfície que cai dentro do vazio. */
  const V3m = { dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], norm: (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; } };
  /** eixo do pilar de referência do recorte, no referencial do trecho com vetores (x, u, y) */
  function eixoRecorte(it, w, top) {
    const modo = it.eixo291 === 'perp' || it.eixo291 === 'livre' ? it.eixo291 : 'vertical', xc = w / 2 - num(it.x, w / 2), uc = num(it.u, 1), yc = top ? valor(top, uc) : 0;
    let a = [0, 0, 1];
    if (modo === 'perp' && top) { let s = 0; for (let i = 1; i < top.length; i++) if (uc <= top[i][0] + 1e-9 || i === top.length - 1) { const du = top[i][0] - top[i - 1][0]; s = du > 1e-9 ? (top[i][1] - top[i - 1][1]) / du : 0; break; } const al = Math.atan(s); a = [0, -Math.sin(al), Math.cos(al)]; }
    else if (modo === 'livre') { const p = cl(num(it.pitch291, 0), -89, 89) * Math.PI / 180, yw = num(it.yaw291, 0) * Math.PI / 180; a = V3m.norm([-Math.sin(p) * Math.sin(yw), Math.sin(p) * Math.cos(yw), Math.cos(p)]); }
    const X = Math.abs(a[0]) > 0.98 ? [0, 1, 0] : [1, 0, 0], k = V3m.dot(X, a), e1 = V3m.norm([X[0] - k * a[0], X[1] - k * a[1], X[2] - k * a[2]]);
    let e2 = V3m.cross(a, e1); if (e2[1] < 0) e2 = e2.map((v) => -v);
    return { modo, c: [xc, uc, yc], a, e1, e2, b: Math.max(0.02, num(it.b, 0.3)), d: Math.max(0.02, num(it.d, 0.3)), circ: it.forma === 'circ' };
  }
  /** semiplanos (no plano x = xs) que formam a seção do pilar: [{ au, ay, b0 }] com au·u + ay·y ≤ b0 */
  function semiplanosPilar(E, xs) {
    const out = [], dx = xs - E.c[0], add = (n, h) => out.push({ au: n[1], ay: n[2], b0: h - n[0] * dx + n[1] * E.c[1] + n[2] * E.c[2] });
    if (!E.circ) { [[E.e1, E.b / 2], [E.e2, E.d / 2]].forEach(([e, h]) => { add(e, h); add(e.map((v) => -v), h); }); return out; }
    const N = 20, P = []; for (let k = 0; k < N; k++) { const t = k / N * TAU; P.push([Math.cos(t) * E.b / 2, Math.sin(t) * E.d / 2]); }
    for (let k = 0; k < N; k++) { const p = P[k], q = P[(k + 1) % N], ex = q[0] - p[0], ey = q[1] - p[1], l = Math.hypot(ex, ey) || 1, n2 = [ey / l, -ex / l], h = n2[0] * p[0] + n2[1] * p[1]; add([E.e1[0] * n2[0] + E.e2[0] * n2[1], E.e1[1] * n2[0] + E.e2[1] * n2[1], E.e1[2] * n2[0] + E.e2[2] * n2[1]], h); }
    return out;
  }
  /** polígono (u, y) do vazio na fatia x = xs: caixa grande recortada pelos semiplanos (vazio [] se não corta) */
  function vazioNaFatia(E, xs) {
    let poly = [[E.c[1] - 60, E.c[2] - 60], [E.c[1] + 60, E.c[2] - 60], [E.c[1] + 60, E.c[2] + 60], [E.c[1] - 60, E.c[2] + 60]];
    for (const hp of semiplanosPilar(E, xs)) {
      if (Math.abs(hp.au) < 1e-9 && Math.abs(hp.ay) < 1e-9) { if (hp.b0 < 0) return []; continue; }
      const f = (p) => hp.au * p[0] + hp.ay * p[1] - hp.b0, out = [];
      for (let i = 0; i < poly.length; i++) { const P = poly[i], Q = poly[(i + 1) % poly.length], fp = f(P), fq = f(Q); if (fp <= 0) out.push(P); if ((fp <= 0) !== (fq <= 0)) { const t = fp / (fp - fq); out.push([P[0] + (Q[0] - P[0]) * t, P[1] + (Q[1] - P[1]) * t]); } }
      poly = out; if (poly.length < 3) return [];
    }
    return poly;
  }
  /** trecho [u0, u1] da superfície (top) dentro do polígono convexo do vazio */
  function trechoTopoNoVazio(top, reg) {
    let lo = Infinity, hi = -Infinity; const dentro = (p) => { for (let i = 0; i < reg.length; i++) { const a = reg[i], b = reg[(i + 1) % reg.length]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) < -1e-9) return false; } return true; };
    const sgn = (() => { let ar = 0; for (let i = 0; i < reg.length; i++) { const a = reg[i], b = reg[(i + 1) % reg.length]; ar += a[0] * b[1] - b[0] * a[1]; } return ar >= 0 ? 1 : -1; })(), R = sgn > 0 ? reg : reg.slice().reverse();
    const dentroR = (p) => { for (let i = 0; i < R.length; i++) { const a = R[i], b = R[(i + 1) % R.length]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) < -1e-9) return false; } return true; }; void dentro;
    for (let i = 0; i < top.length - 1; i++) { const A = top[i], B = top[i + 1]; for (let k = 0; k <= 24; k++) { const t = k / 24, p = [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]; if (dentroR(p)) { lo = Math.min(lo, p[0]); hi = Math.max(hi, p[0]); } } }
    return lo <= hi ? [lo, hi] : null;
  }
  /** fatias do recorte oblíquo: [{ x0, x1, reg, u0, u1 }] (reg = vazio no plano (u, y)) */
  function fatiasRecorte(it, w, top) {
    const E = eixoRecorte(it, w, top), ys = top.map((p) => p[1]), y0 = Math.min(...ys) - 1.2, y1 = Math.max(...ys) + 0.6;
    const sA = Math.abs(E.a[2]) > 0.05 ? [(y0 - E.c[2]) / E.a[2], (y1 - E.c[2]) / E.a[2]] : [-4, 4];
    let xmin = Infinity, xmax = -Infinity; sA.forEach((sv) => [-1, 1].forEach((i) => [-1, 1].forEach((j) => { const x = E.c[0] + sv * E.a[0] + i * E.b / 2 * E.e1[0] + j * E.d / 2 * E.e2[0]; xmin = Math.min(xmin, x); xmax = Math.max(xmax, x); })));
    xmin = Math.max(xmin, -w / 2 - 0.5); xmax = Math.min(xmax, w / 2 + 0.5); const out = []; if (!(xmax > xmin)) return out;
    const N = Math.max(4, Math.min(28, Math.round((xmax - xmin) / 0.02)));
    for (let k = 0; k < N; k++) { const xa = xmin + (xmax - xmin) * k / N, xb = xmin + (xmax - xmin) * (k + 1) / N, reg = vazioNaFatia(E, (xa + xb) / 2); if (reg.length < 3) continue; const tu = trechoTopoNoVazio(top, reg); out.push({ x0: xa, x1: xb, reg, u0: tu ? tu[0] : E.c[1], u1: tu ? tu[1] : E.c[1], obl: true }); }
    return out;
  }
  /** [291ª] extrusão em x de uma face (u, y) com furos */
  function solidoUYFuros(P, T, face, x0, x1, z0, mat) {
    if (!face || !face.outer || face.outer.length < 3 || x1 - x0 < 1e-4) return;
    if (!face.holes || !face.holes.length) { solidoUY(P, T, face.outer, x0, x1, z0, mat); return; }
    const sh = new T.Shape(face.outer.map(([u, y]) => new T.Vector2(u, y))); face.holes.forEach((h) => { if (h && h.length >= 3) sh.holes.push(new T.Path(h.map(([u, y]) => new T.Vector2(u, y)))); });
    const g = new T.ExtrudeGeometry(sh, { depth: x1 - x0, bevelEnabled: false });
    g.applyMatrix4(new T.Matrix4().set(0, 0, -1, x1, 0, 1, 0, 0, 1, 0, 0, z0, 0, 0, 0, 1)); g.computeVertexNormals();
    (RC.porMaterial || ((p, t, q, m) => p.add(q, m, 0, 0, 0)))(P, T, g, mat);
  }
  /** Recortes de uma peça (item da lista) para retângulos no referencial do trecho (x = +w/2 na borda esquerda de quem sobe). */
  function retsDoRecorte(it, w, top) {
    if (top && (it.eixo291 === 'perp' || it.eixo291 === 'livre')) { try { return fatiasRecorte(it, w, top); } catch (e) { console.warn('[Rampa 291] recorte oblíquo', e); } }   /* [291ª] */
    const b = Math.max(0.02, num(it.b, 0.3)), d = Math.max(0.02, num(it.d, 0.3)), xc = w / 2 - num(it.x, w / 2), u = num(it.u, 1), out = [];
    if (it.forma === 'circ') { const N = 10; for (let k = 0; k < N; k++) { const xa = xc - b / 2 + b * k / N, xb = xa + b / N, xm = (xa + xb) / 2, f = Math.sqrt(Math.max(0, 1 - Math.pow((xm - xc) / (b / 2), 2))), h = d / 2 * Math.max(f, Math.sqrt(Math.max(0, 1 - Math.pow((Math.abs(xm - xc) + b / N / 2) / (b / 2), 2)))); out.push({ x0: xa, x1: xb, u0: u - Math.max(h, d / 2 * f), u1: u + Math.max(h, d / 2 * f) }); } }
    else out.push({ x0: xc - b / 2, x1: xc + b / 2, u0: u - d / 2, u1: u + d / 2 });
    return out;
  }
  /** Proxy de Pecas com a transformação do trecho (posição do início + giro em y). */
  function proxyTrecho(P, T, tr) {
    const M = new T.Matrix4().makeRotationY(tr.ry || 0).setPosition(tr.pos[0], 0, tr.pos[1]), e = new T.Euler(), q = new T.Quaternion(), v = new T.Vector3(), s = new T.Vector3(1, 1, 1);
    const add = (geo, mat, x, y, z, opc) => { opc = opc || {}; e.set(opc.rx || 0, opc.ry || 0, opc.rz || 0); q.setFromEuler(e); v.set(x || 0, y || 0, z || 0); s.set(opc.sx || 1, opc.sy || 1, opc.sz || 1); geo.applyMatrix4(new T.Matrix4().compose(v, q, s)); geo.applyMatrix4(M); return P.add(geo, mat, 0, 0, 0, { tinta: opc.tinta }); };
    return { add, caixa: (w, h, d, x, y, z, mat, opc) => add(new T.BoxGeometry(w, h, d), mat, x, y, z, opc), cil: (rt, rb, h, x, y, z, mat, opc) => add(new T.CylinderGeometry(rt, rb, h, (opc && opc.seg) || 20), mat, x, y, z, opc) };
  }

  /** [284ª] Faixa de espessura t abaixo da poligonal (deslocamento perpendicular, como fundoLaje) com as PONTAS PERPENDICULARES à faixa:
      o 1º e o último ponto do fundo saem da ponta da poligonal pela normal do trecho (seção preservada até as extremidades). */
  function faixaPerp(line, t) {
    const fl = fundoLaje(line, t).map((q) => q.slice()), nrm = (a, b) => { const du = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(du, dy) || 1; return [dy / l, -du / l]; };
    const a0 = line[0], a1 = line[1], n0 = nrm(a0, a1), z0 = line[line.length - 2], z1 = line[line.length - 1], n1 = nrm(z0, z1);
    fl[0] = [a0[0] + n0[0] * t, a0[1] + n0[1] * t]; fl[fl.length - 1] = [z1[0] + n1[0] * t, z1[1] + n1[1] * t];
    return fl;
  }
  /* ═══════════════════════════════════════ RAMPA — LAYOUT ═══════════════════════════════════════ */
  const FORMATOS = [['reto', 'Reto'], ['L-direita', 'Em L, vira à direita de quem sobe'], ['L-esquerda', 'Em L, vira à esquerda de quem sobe'], ['U-direita', 'Em U (volta), vira à direita'], ['U-esquerda', 'Em U (volta), vira à esquerda']];
  const fmtDe = (s) => { const f = String((s && s.formato) || 'reto'); return /^(L|U)-(direita|esquerda)$/.test(f) ? f : 'reto'; };
  const cfgDe = (obj, m) => RC.rampaCfg(obj, m);
  /** Perfil do reto com o 1º lance posicionável (1 patamar intermediário + run1). */
  /* [284ª] PATAMARES EM LISTA ("patamares: automático (o atual, distâncias iguais) + uma lista, como os volumes das vigas/pilares, com a
     posição a partir do início e da lateral, podendo não ocupar toda a largura"). s.patModo = 'auto' | 'lista'; s.patamaresL = [{ id, nome,
     on, u (início do patamar, m, medido na planta a partir do pé da rampa), L (comprimento), x0 (começa em, da borda esquerda de quem sobe;
     negativo = avança para fora), b (largura; 0 = a da rampa) }]. Os trechos inclinados entre eles têm a MESMA inclinação (o desnível e o
     comprimento do grupo não mudam: a pegada cresce com a soma dos patamares). */
  const patListaDe = (s) => (s && s.patModo === 'lista' && Array.isArray(s.patamaresL) ? s.patamaresL.filter((p) => p && p.on !== false) : null);
  const somaPat = (s) => { const PL = patListaDe(s); return PL ? PL.reduce((a, p) => a + cl(num(p.L, 1.2), 0.3, 20), 0) : null; };
  function perfilReto(W, D, H, s) {
    const PL = patListaDe(s);
    if (PL) {
      const fim = !!s.fim, Lpf = cl(num(s.compPat, 1.2), 0.3, 20), Li = Math.max(0.2, D - somaPat(s) - (fim ? Lpf : 0)), i = H / Li;
      const ord = PL.map((p) => ({ p, u: Math.max(0, num(p.u, 0)), L: cl(num(p.L, 1.2), 0.3, 20) })).sort((a, b) => a.u - b.u);
      const top = [[0, 0]], pats = [], segs = []; let u = 0, y = 0, inc = 0;
      ord.forEach((q) => { const a = Math.max(0, Math.min(q.u - u, Li - inc)); if (a > 1e-6) { u += a; y += a * i; inc += a; top.push([u, y]); segs.push(a); } q.ini = u; q.y = y; pats.push([u, u + q.L]); u += q.L; top.push([u, y]); });
      const rest = Li - inc; if (rest > 1e-6) { u += rest; y += rest * i; top.push([u, y]); segs.push(rest); }
      if (fim) { pats.push([u, u + Lpf]); u += Lpf; top.push([u, y]); }
      const ls = Math.max(0.01, ...segs);
      return { top, pats, Li, ls, hs: ls * i, i, Lp: Lpf, run1: null, run2: null, lista: ord.map((q) => ({ id: q.p.id, u0: q.ini, L: q.L, y: q.y, x0: num(q.p.x0, 0), b: num(q.p.b, 0) })) };
    }
    const pf = RC.perfilRampa(W, D, H, s), nI = cl(Math.round(num(s.inter, 0)), 0, 14);
    if (nI === 1 && num(s.run1, 0) > 0.05) {
      const Li = pf.Li, l1 = cl(+s.run1, Math.min(0.2, Li / 2), Math.max(Li / 2, Li - 0.2)), l2 = Li - l1, h1 = H * l1 / Li, Lp = pf.Lp, u2 = l1 + Lp;
      const top = [[0, 0], [l1, h1], [u2, h1], [u2 + l2, H]], pats = [[l1, u2]];
      if (s.fim) { top.push([u2 + l2 + Lp, H]); pats.push([u2 + l2, u2 + l2 + Lp]); }
      return { top, pats, Li, ls: Math.max(l1, l2), hs: Math.max(h1, H - h1), i: H / Li, Lp, run1: l1, run2: l2 };
    }
    return Object.assign({}, pf, { run1: nI === 1 ? pf.ls : null, run2: nI === 1 ? pf.ls : null });
  }
  /** Montagem da rampa em trechos (lances e patamares), coordenadas LOCAIS do objeto (centro, z = −D/2 no pé). */
  function layout(W, D, H, s) {
    const f = fmtDe(s);
    if (f === 'reto') {
      const pf = perfilReto(W, D, H, s);
      return { f, sx: 1, W, D, H, trechos: [{ nome: 'Rampa', tipo: 'lance', pos: [0, -D / 2], ry: 0, w: W, L: D, top: pf.top, pats: pf.pats, patL: pf.lista || null, guia: { esq: true, dir: true } }],
        i: pf.i, Lt: pf.Li, run1: pf.run1, run2: pf.run2, hs: pf.hs, ls: pf.ls, Wl: W, Lp: pf.Lp, pf };
    }
    const sx = /esquerda$/.test(f) ? -1 : 1, X = (x) => x * sx;
    if (f[0] === 'L') {
      const Wl = cl(num(s.lance, Math.min(W, D) / 2), 0.4, Math.max(0.4, Math.min(W, D) - 0.2)), r1 = Math.max(0.2, D - Wl), r2 = Math.max(0.2, W - Wl), Lt = r1 + r2, yL = H * r1 / Lt, zLs = D / 2 - Wl;
      return { f, sx, W, D, H, Wl, Lp: Wl, yL, zLs, i: H / Lt, Lt, run1: r1, run2: r2, hs: Math.max(yL, H - yL), ls: Math.max(r1, r2), trechos: [
        { nome: '1º lance', tipo: 'lance', pos: [X(W / 2 - Wl / 2), -D / 2], ry: 0, w: Wl, L: r1, top: [[0, 0], [r1, yL]], pats: [], guia: { esq: true, dir: true } },
        { nome: 'Patamar', tipo: 'patamar', pos: [X(W / 2 - Wl / 2), zLs], ry: 0, w: Wl, L: Wl, top: [[0, yL], [Wl, yL]], pats: [[0, Wl]], guia: { esq: sx > 0, dir: sx < 0, fim: true } },
        { nome: '2º lance', tipo: 'lance', pos: [X(W / 2 - Wl), D / 2 - Wl / 2], ry: -sx * Math.PI / 2, w: Wl, L: r2, top: [[0, yL], [r2, H]], pats: [], guia: { esq: true, dir: true } }] };
    }
    /* U */
    const Wl = cl(num(s.lance, Math.max(0.4, (W - 0.1) / 2)), 0.4, W / 2), gap = Math.max(0, W - 2 * Wl);
    const Lp = cl(num(s.compPat, Math.max(1.2, Wl)), 0.6, Math.max(0.6, D - 0.4)), avail = Math.max(0.2, D - Lp);
    let r1 = num(s.run1, avail), r2 = num(s.run2, avail); const mx = Math.max(r1, r2, 1e-6); r1 = Math.max(0.2, r1 * avail / mx); r2 = Math.max(0.2, r2 * avail / mx);
    const Lt = r1 + r2, yL = H * r1 / Lt, zLs = D / 2 - Lp;
    return { f, sx, W, D, H, Wl, Lp, gap, yL, zLs, i: H / Lt, Lt, run1: r1, run2: r2, hs: Math.max(yL, H - yL), ls: Math.max(r1, r2), trechos: [
      { nome: '1º lance', tipo: 'lance', pos: [X(W / 2 - Wl / 2), zLs - r1], ry: 0, w: Wl, L: r1, top: [[0, 0], [r1, yL]], pats: [], guia: { esq: true, dir: true } },
      { nome: 'Patamar', tipo: 'patamar', pos: [0, zLs], ry: 0, w: W, L: Lp, top: [[0, yL], [Lp, yL]], pats: [[0, Lp]], guia: { esq: true, dir: true, fim: true, ini: gap > 0.02 ? [-(W / 2 - Wl), W / 2 - Wl] : null } },
      { nome: '2º lance', tipo: 'lance', pos: [X(-W / 2 + Wl / 2), zLs], ry: Math.PI, w: Wl, L: r2, top: [[0, yL], [r2, H]], pats: [], guia: { esq: true, dir: true } }] };
  }
  /** Corrimãos (pontos do piso, já com o recuo e da borda) por lado de quem sobe: { esq: [[x, yPiso, z]…], dir: […] }. */
  function corrimaos(Lay, e) {
    const { W, D, H, f } = Lay;
    if (f === 'reto') { const top = Lay.trechos[0].top, lin = (x) => top.map((p) => [x, p[1], -D / 2 + p[0]]); return { esq: lin(W / 2 - e), dir: lin(-(W / 2 - e)) }; }
    const sx = Lay.sx, X = (x) => x * sx, { Wl, yL, zLs } = Lay;
    let fora, dentro;
    if (f[0] === 'L') {
      fora = [[X(W / 2 - e), 0, -D / 2], [X(W / 2 - e), yL, zLs], [X(W / 2 - e), yL, D / 2 - e], [X(W / 2 - Wl), yL, D / 2 - e], [X(-W / 2), H, D / 2 - e]];
      dentro = [[X(W / 2 - Wl + e), 0, -D / 2], [X(W / 2 - Wl + e), yL, zLs], [X(W / 2 - Wl + e), yL, zLs + e], [X(W / 2 - Wl), yL, zLs + e], [X(-W / 2), H, zLs + e]];
    } else {
      const z1 = zLs - Lay.run1, z2 = zLs - Lay.run2;
      fora = [[X(W / 2 - e), 0, z1], [X(W / 2 - e), yL, zLs], [X(W / 2 - e), yL, D / 2 - e], [X(-W / 2 + e), yL, D / 2 - e], [X(-W / 2 + e), yL, zLs], [X(-W / 2 + e), H, z2]];
      dentro = [[X(W / 2 - Wl + e), 0, z1], [X(W / 2 - Wl + e), yL, zLs], [X(W / 2 - Wl + e), yL, zLs + e], [X(-W / 2 + Wl - e), yL, zLs + e], [X(-W / 2 + Wl - e), yL, zLs], [X(-W / 2 + Wl - e), H, z2]];
    }
    return sx > 0 ? { esq: fora, dir: dentro } : { esq: dentro, dir: fora };
  }
  /** Contorno 2D (local, metros) da rampa em L/U — o 2D pinta só a pegada de verdade. */
  function contorno2D(obj) {
    if (!obj || obj.tipo !== 'rampa') return null;
    const M = medidas(obj), L = M.Lay; if (L.f === 'reto') return null;
    const { W, D, Wl, zLs } = L, X = (x) => x * L.sx;
    if (L.f[0] === 'L') return [[X(W / 2 - Wl), -D / 2], [X(W / 2), -D / 2], [X(W / 2), D / 2], [X(-W / 2), D / 2], [X(-W / 2), D / 2 - Wl], [X(W / 2 - Wl), D / 2 - Wl]];
    return [[X(W / 2), zLs - L.run1], [X(W / 2), D / 2], [X(-W / 2), D / 2], [X(-W / 2), zLs - L.run2], [X(-W / 2 + Wl), zLs - L.run2], [X(-W / 2 + Wl), zLs], [X(W / 2 - Wl), zLs], [X(W / 2 - Wl), zLs - L.run1]];
  }
  function medidas(obj) {
    const d = REG.rampa, m = d.modelos[obj && obj.modelo] || d.modelos[d.padrao], W = num(obj.largura, m.w), D = num(obj.profundidade, m.d), H = num(obj.altura, m.h), s = cfgDe(obj, m);
    return { d, m, W, D, H, s, Lay: layout(W, D, H, s) };
  }

  /* ─────────────────────────── listas (padrão a partir das medidas / gravadas) ─────────────────────────── */
  function padroes(s, Lay) {
    const t0 = cl(num(s.espessura, 0.12), 0.04, 0.6), vb = cl(num(s.vigaLongB, 0.15), 0.05, 0.8), vh = cl(num(s.vigaLongH, 0.3), 0.05, 2);
    /* [283ª] "Não era vigas verticais, era pilar mesmo": a linha padrão tem TRÊS PILARES (ponta esquerda, centro e ponta direita); as vigas
       longitudinais padrão ficam só nas bordas. Pilares, vigas transversais e vigas longitudinais são independentes (a largura da viga
       transversal não depende mais da do pilar e ela existe mesmo sem pilar). */
    const nLin = cl(Math.round(num(s.pilares, 2)), 0, 30), pb = cl(num(s.pilarB, 0.3), 0.08, 3), pd = cl(num(s.pilarD, 0.3), 0.08, 3), arr = s.arranjo === 'parede' || s.arranjo === 'centro' || s.arranjo === 'lados2' ? s.arranjo : 'tres';
    const vtOn = s.vigaTrans !== false, tb = cl(num(s.vigaTransB, 0.2), 0.05, 2), th = cl(num(s.vigaTransH, 0.4), 0.05, 3);
    const vl = [], vt = [], pl = [], multi = Lay.trechos.length > 1;
    Lay.trechos.forEach((tr, ti) => {
      const nm = (n) => n + (multi ? ' — ' + tr.nome : ''), w = tr.w;
      if (s.vigaLong !== false) {
        /* [284ª] nomes padrão "xxxx esquerda", "xxxx direita" (a 3ª que se acrescenta, no meio, é "xxxx centro"); ponta 'auto' = a opção Pontas */
        const xs = [['Viga longitudinal esquerda', vb / 2], ['Viga longitudinal direita', w - vb / 2]];
        xs.forEach(([n, x]) => vl.push({ id: 'vl' + ti + '_' + vl.length, nome: nm(n), on: true, t: ti, x: +x.toFixed(4), b: vb, h: vh, ini: 0, comp: 0, corte: 'auto' }));
      }
      if (tr.tipo === 'patamar') {
        if (nLin > 0) [[pd / 2, pb / 2], [pd / 2, w - pb / 2], [tr.L - pd / 2, pb / 2], [tr.L - pd / 2, w - pb / 2]].forEach(([u, x], k) => pl.push({ id: 'pl' + ti + '_' + k, nome: nm('Pilar ' + (k + 1)), on: true, t: ti, u: +u.toFixed(4), x: +x.toFixed(4), b: pb, d: pd, ateChao: true, topoAuto: true, alt: 1, y0: 0, forma: 'ret' }));
        if (vtOn) [tb / 2, tr.L - tb / 2].forEach((u, k) => vt.push({ id: 'vt' + ti + '_' + k, nome: nm(k ? 'Viga transversal do fundo' : 'Viga transversal da frente'), on: true, t: ti, u: +u.toFixed(4), b: tb, h: th, x0: 0, comp: 0, ateChao: false }));
        return;
      }
      const base = abaixar(fundoLaje(tr.top, t0), 0, 0), ult = ti === Lay.trechos.length - 1, u0 = cruza(base, 0.5);
      const uMin = Math.max(ti > 0 ? 0.6 : 0, u0 != null ? u0 : tr.L * 0.5), n = ult ? nLin : Math.max(0, nLin - 1), uMax = ult ? tr.L - Math.max(tb, pd) / 2 : tr.L - 0.6;
      const Lvt = num(s.vigaTransComp, 0) > 0.05 ? +s.vigaTransComp : w;
      for (let i = 1; i <= n; i++) {
        const u = n === 1 ? (ult ? uMax : (uMin + uMax) / 2) : uMin + (uMax - uMin) * (i - 1) / (n - 1);
        if (!(u > 0) || u > tr.L || valor(base, u) < 0.15) continue;
        if (vtOn) vt.push({ id: 'vt' + ti + '_' + vt.length, nome: nm('Viga transversal ' + (vt.length + 1)), on: true, t: ti, u: +u.toFixed(4), b: tb, h: th, x0: +((w - Lvt) / 2).toFixed(4), comp: Math.abs(Lvt - w) < 1e-4 ? 0 : Lvt, ateChao: false });
        const lin = arr === 'centro' ? [['centro', w / 2, pb]] : arr === 'parede' ? [['parede', w / 2, Math.min(num(s.paredeComp, 0) > 0.05 ? +s.paredeComp : Lvt, Lvt) - 0.006]] : arr === 'lados2' ? [['esquerda', pb / 2 + 0.003, pb], ['direita', w - pb / 2 - 0.003, pb]] : [['ponta esquerda', pb / 2 + 0.003, pb], ['centro', w / 2, pb], ['ponta direita', w - pb / 2 - 0.003, pb]];
        lin.forEach(([lado, x, b]) => pl.push({ id: 'pl' + ti + '_' + pl.length, nome: nm('Pilar (' + lado + ')' + (n > 1 ? ' — linha ' + i : '')),   /* [284ª] "Pilar (ponta esquerda)", "(ponta direita)", "(centro)" */ on: true, t: ti, u: +u.toFixed(4), x: +x.toFixed(4), b: +b.toFixed(4), d: pd, ateChao: true, topoAuto: true, alt: 1, y0: 0, forma: 'ret' }));
      }
    });
    return { vl, vt, pl };
  }
  function listas(s, Lay) {
    const p = (!Array.isArray(s.vigasL) || !Array.isArray(s.vigasT) || !Array.isArray(s.pilaresL)) ? padroes(s, Lay) : null;
    return { vl: Array.isArray(s.vigasL) ? s.vigasL : p.vl, vt: Array.isArray(s.vigasT) ? s.vigasT : p.vt, pl: Array.isArray(s.pilaresL) ? s.pilaresL : p.pl, rc: Array.isArray(s.recortes) ? s.recortes : [] };
  }
  /* [288ª] "Os pilares devem poder ser usado o seu centro como referência, sua lateral esquerda ou sua lateral direita [...] determinar a sua
     referência, ou seja, a partir do início da rampa, a partir do final da rampa e na outra direção, a partir da esquerda e a partir da direita."
     p.x / p.u guardam a distância DIGITADA; refX ('esq'|'dir') e refU ('ini'|'fim') dizem de qual borda da rampa/trecho ela é medida; ancX
     ('centro'|'esq'|'dir') e ancU ('centro'|'ini'|'fim') dizem qual ponto do pilar fica a essa distância (o centro ou uma das laterais). Ex.:
     pilar de 100 cm a 10 cm da borda direita → refX 'dir', ancX 'dir', x = 10 cm (antes: 60 cm pelo centro). */
  function plX(p, w) { const b = num(p.b, 0.3), v = num(p.x, w / 2), xl = p.refX === 'dir' ? w - v : v, a = p.ancX || 'centro'; return a === 'esq' ? xl + b / 2 : a === 'dir' ? xl - b / 2 : xl; }
  function plU(p, Lr) { const d = num(p.d, 0.3), v = num(p.u, Lr / 2), ul = p.refU === 'fim' ? Lr - v : v, a = p.ancU || 'centro'; return a === 'ini' ? ul + d / 2 : a === 'fim' ? ul - d / 2 : ul; }
  /** distância a guardar em p.x / p.u para o CENTRO (a partir da esquerda / do pé) ficar em c */
  function plXde(p, w, c) { const b = num(p.b, 0.3), a = p.ancX || 'centro', xl = a === 'esq' ? c - b / 2 : a === 'dir' ? c + b / 2 : c; return +(p.refX === 'dir' ? w - xl : xl).toFixed(4); }
  function plUde(p, Lr, c) { const d = num(p.d, 0.3), a = p.ancU || 'centro', ul = a === 'ini' ? c - d / 2 : a === 'fim' ? c + d / 2 : c; return +(p.refU === 'fim' ? Lr - ul : ul).toFixed(4); }
  const recsTrecho = (Ls, ti, w, top) => { const out = []; Ls.rc.filter((r) => r.on !== false && (num(r.t, 0) === ti)).forEach((r) => out.push(...retsDoRecorte(r, w, top))); return out; };   /* [291ª] top: recortes oblíquos */

  /* ═══════════════════════════════════════ RAMPA — 3D ═══════════════════════════════════════ */
  function matGranilite(K, cfgG, Wp, Lp) {
    const PR = window.PisosReferencia; if (!PR || !PR.desenharGranilite) return null;
    const a = Math.max(0.2, Wp), b = Math.max(0.2, Lp), k = Math.min(2048 / Math.max(a, b), 180), cw = Math.max(32, Math.round(a * k)), ch = Math.max(32, Math.round(b * k));
    const chave = 'rampa282_gr_' + a.toFixed(2) + 'x' + b.toFixed(2) + '_' + JSON.stringify(cfgG || {}).replace(/[^\w.#-]/g, '');
    return K.textura(chave, (g, w, h) => { try { g.drawImage(PR.desenharGranilite(a, b, cfgG), 0, 0, w, h); } catch (e) { g.fillStyle = '#d6d0c3'; g.fillRect(0, 0, w, h); } }, cw, ch, { roughness: 0.32, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  }
  /** cilindro com textura em metros (pilares redondos) */
  function cilT(g, m, b, h) { const X = window.Texturas375; if (X && m.userData && X.emMetros(m.userData.t375)) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * Math.PI * b, u.getY(i) * h); } return g; }
  /** caixa com textura em metros (pilares) */
  function caixaT(TP, T, b, h, d, x, y, z, m) { const X = window.Texturas375; if (X && m.userData && X.emMetros(m.userData.t375)) TP.add(X.uv(T, new T.BoxGeometry(b, h, d).toNonIndexed()), m, x, y, z); else TP.caixa(b, h, d, x, y, z, m); }
  function construirTrecho(TP, c, s, tr, ti, Ls, mats) {
    const { T, K } = c, top = tr.top, w = tr.w, Lr = tr.L, macico = s.preench === 'macico', t = cl(num(s.espessura, 0.12), 0.04, 0.6);
    const recs = recsTrecho(Ls, ti, w, top), gH = s.guia ? cl(num(s.guiaH, 0.08), 0.03, 0.3) : 0, gL = s.guia ? cl(num(s.guiaL, 0.12), 0.04, 0.4) : 0;
    /* [375ª] "Sobre o objeto Rampa, deve haver a opção de colocar todas as texturas dos objetos Piso e Parede." — a textura é da própria laje (as faces
       de cima, dos lados e de baixo têm cada uma a sua): os recortes furam a textura também (a placa por cima da 362ª passava por cima do vazio) */
    const baseM = s.piso === 'liso' || s.piso === 'granilite' ? mats.conc : mats.granilha, tx = s.tex375 || {}, topoM = s.piso === 'granilite' ? mats.conc : mats.m(s.piso, mats.granilha);
    const pisoMat = { porFace: true, topo: topoM, plano: s.pisoPat362 ? mats.m(s.pisoPat362, topoM) : topoM, lado: mats.m(tx.lados, baseM), fundo: mats.m(tx.fundo, baseM) }, pres = s.pontas === 'preservar', intac = s.pontas === 'intacta';   /* [288ª] */
    /* [284ª] destaques de edição: caixa (coordenadas do trecho) de cada peça, para DestaqueRampa */
    const caixas = c._rp284 || (c._rp284 = { itens: {} }), rec = (id, x0, x1, y0, y1, u0, u1, extra) => { if (id != null) caixas.itens[id] = Object.assign({ ti, pos: tr.pos, ry: tr.ry || 0, w, L: Lr, x0, x1, y0, y1, u0, u1 }, extra || {}); };
    /* [291ª] recortes: o destaque é o GHOST do pilar de referência (cor própria), ao longo do eixo escolhido */
    Ls.rc.filter((r) => r.on !== false && num(r.t, 0) === ti).forEach((r) => { const E = eixoRecorte(r, w, top), b = E.b, d = E.d; rec(r.id, E.c[0] - b / 2, E.c[0] + b / 2, E.c[2] - 1, E.c[2] + 1, E.c[1] - d / 2, E.c[1] + d / 2, { tipo: 'rc', eixo291: E, ytopo: Math.max(...top.map((q) => q[1])) }); });
    /* laje / corpo maciço — [284ª] "a rampa e as vigas longitudinais são cortadas no nível do chão e na perpendicular no início: opção de
       preservar a seção transversal até as extremidades ou cortar": Pontas = 'cortar' (padrão: o fundo da laje para no chão e a ponta é
       vertical) | 'preservar' (a laje mantém a espessura inteira até as pontas, com a face da ponta perpendicular à laje; a parte de baixo
       entra no chão) */
    /* [288ª] "Seção intacta até a ponta (corte vertical)": a espessura inteira até as pontas e a face da ponta VERTICAL (o fundo entra no chão) */
    /* [362ª] textura de Piso (desenho de referência) por cima do trecho: rampas inclinadas com a do campo Piso e trechos planos com a de
       "Piso dos patamares" (UV em metros ao longo do piso, como no Piso) */
    if (!macico) solidoUYRec(TP, T, top.concat((pres ? faixaPerp(top, t) : intac ? fundoLaje(top, t) : abaixar(fundoLaje(top, t), 0, 0)).reverse()), -w / 2, w / 2, 0, pisoMat, recs);
    else {
      const cap = 0.02, corpo = [[top[0][0], 0]].concat(abaixar(top, cap, 0)).concat([[top[top.length - 1][0], 0]]);
      solidoUYRec(TP, T, corpo, -w / 2, w / 2, 0, mats.m(tx.lados, mats.conc), recs);
      solidoUYRec(TP, T, top.concat(abaixar(top, cap, 0).reverse()), -w / 2, w / 2, 0, pisoMat, recs);
    }
    /* patamares da lista: a parte que passa da largura da rampa (Começa em negativo / largura maior) vira laje de patamar ao lado */
    (tr.patL || []).forEach((q) => {
      const lb = q.b > 0.01 ? q.b : w, a = q.x0, b = q.x0 + lb, partes = [];
      if (a < -0.005) partes.push([a, Math.min(0, b)]); if (b > w + 0.005) partes.push([Math.max(w, a), b]);
      partes.forEach(([xa, xb]) => { if (xb - xa > 0.005) solidoUYRec(TP, T, [[q.u0, q.y], [q.u0 + q.L, q.y], [q.u0 + q.L, q.y - t], [q.u0, q.y - t]], w / 2 - xb, w / 2 - xa, 0, pisoMat, []); });
      rec(q.id, w / 2 - b, w / 2 - a, q.y - t, q.y, q.u0, q.u0 + q.L, { tipo: 'pt', poly: [[q.u0, q.y], [q.u0 + q.L, q.y], [q.u0 + q.L, q.y - t], [q.u0, q.y - t]] });
    });
    /* granilite (placas claras e escuras) por cima, ao longo da subida */
    if (s.piso === 'granilite') {
      const xe = tr.guia.esq && tr.tipo === 'lance' ? w / 2 - gL : w / 2, xd = tr.guia.dir && tr.tipo === 'lance' ? -w / 2 + gL : -w / 2;
      let Ls_ = 0; for (let i = 0; i < top.length - 1; i++) Ls_ += Math.hypot(top[i + 1][0] - top[i][0], top[i + 1][1] - top[i][1]);
      const mg = matGranilite(K, mats.cfgGr, xe - xd, Ls_); if (mg) superficieTopo(TP, T, top, xd, xe, recs, mg, 0.0015);
    }
    /* guia de balizamento */
    if (s.guia) {
      if (tr.tipo === 'lance') {
        const gpl = top.map((p) => [p[0], p[1] + gH]).concat(top.slice().reverse());
        if (tr.guia.esq) solidoUYRec(TP, T, gpl, w / 2 - gL, w / 2, 0, mats.guia, recs);
        if (tr.guia.dir) solidoUYRec(TP, T, gpl, -w / 2, -w / 2 + gL, 0, mats.guia, recs);
      } else {
        const y = top[0][1], fimOn = !!tr.guia.fim, uMaxL = fimOn ? Lr - gL : Lr, cx = (x0, x1, u0, u1) => solidoUYRec(TP, T, [[u0, y], [u1, y], [u1, y + gH], [u0, y + gH]], x0, x1, 0, mats.guia, recs);
        if (tr.guia.esq) cx(w / 2 - gL, w / 2, 0, uMaxL);
        if (tr.guia.dir) cx(-w / 2, -w / 2 + gL, 0, uMaxL);
        if (fimOn) cx(-w / 2, w / 2, Lr - gL, Lr);
        if (tr.guia.ini) cx(tr.guia.ini[0], tr.guia.ini[1], 0, gL);
      }
    }
    if (macico) return;
    /* estrutura de baixo: vigas longitudinais, transversais e pilares (listas) */
    const base = abaixar(fundoLaje(top, t), 0, 0), baseLivre = fundoLaje(top, t), feitas = [], transv = [];
    Ls.vl.filter((v) => v.on !== false && num(v.t, 0) === ti).forEach((v) => {
      const b = cl(num(v.b, 0.15), 0.02, w), xc = w / 2 - cl(num(v.x, w / 2), 0, w), x0 = Math.max(-w / 2, xc - b / 2), x1 = Math.min(w / 2, xc + b / 2), h = cl(num(v.h, 0.3), 0.02, 5);
      const ua0 = cl(num(v.ini, 0), 0, Lr), ub = num(v.comp, 0) > 0.01 ? Math.min(Lr, ua0 + +v.comp) : Lr; if (x1 - x0 < 0.005 || ub - ua0 < 0.01) return;
      let topoV, fundoV; const corte = (v.corte == null || v.corte === 'auto') ? (pres ? 'perp' : intac ? 'intacta' : 'chao') : v.corte;   /* [284ª] */
      if (corte === 'perp') { const fl = faixaPerp(top, t), a = Math.max(ua0, fl[0][0]), bb = Math.min(ub, fl[fl.length - 1][0]); if (bb - a < 0.01) return; topoV = recortar(fl, a, bb); topoV[0] = fl[0][0] >= ua0 - 1e-9 ? fl[0].slice() : topoV[0]; fundoV = faixaPerp(topoV, h); }
      else if (corte === 'intacta') { topoV = recortar(baseLivre, ua0, ub); fundoV = topoV.map((p) => [p[0], p[1] - h]); }
      else { const a = cruza(base, 0.0005), ua = Math.max(ua0, a == null ? ub : a); if (ub - ua < 0.01) return; topoV = recortar(base, ua, ub); fundoV = abaixar(topoV, h, 0); }
      solidoUYRec(TP, T, topoV.concat(fundoV.slice().reverse()), x0, x1, 0, mats.est, recs);
      feitas.push({ x0, x1, fundo: fundoV, ua: topoV[0][0], ub: topoV[topoV.length - 1][0] });
      const ys = topoV.concat(fundoV).map((q) => q[1]), us = topoV.concat(fundoV).map((q) => q[0]); rec(v.id, x0, x1, Math.min(...ys), Math.max(...ys), Math.min(...us), Math.max(...us), { tipo: 'vl', h, poly: topoV.concat(fundoV.slice().reverse()) });   /* [285ª] poly = a seção real (o destaque segue a viga inclinada) */
    });
    const fundoVigas = (u, xa, xb) => { let y = Infinity; feitas.forEach((q) => { if (q.x1 > xa + 1e-4 && q.x0 < xb - 1e-4 && u >= q.ua - 1e-6 && u <= q.ub + 1e-6) y = Math.min(y, valor(q.fundo, u)); }); return y; };
    Ls.vt.filter((v) => v.on !== false && num(v.t, 0) === ti).forEach((v) => {
      const b = cl(num(v.b, 0.2), 0.02, Lr), u = cl(num(v.u, Lr / 2), b / 2, Lr - b / 2), ta = u - b / 2, tb = u + b / 2, h = cl(num(v.h, 0.4), 0.02, 5);
      const comp = num(v.comp, 0) > 0.01 ? +v.comp : w, x0w = num(v.x0, 0); let xa = w / 2 - x0w - comp, xb = w / 2 - x0w;
      if (Math.abs(xa + w / 2) < 0.002) xa = -w / 2 + 0.0015; if (Math.abs(xb - w / 2) < 0.002) xb = w / 2 - 0.0015;   /* ponta 1,5 mm para dentro da face da laje (sem faces coplanares) */
      const minBase = Math.min(valor(base, ta), valor(base, tb)), minV = Math.min(fundoVigas(ta, xa, xb), fundoVigas(tb, xa, xb));
      /* [283ª] "A viga transversal não deve desaparecer ao ir para baixo do nível do chão" + snap de altura até o chão: com v.ateChao a viga
         desce até y = 0; sem ele, a parte que passaria do chão é cortada no nível do chão (antes a viga inteira sumia) */
      if (minBase < 0.02) return;   /* a laje já está no chão aqui: não há vão para a viga */
      const yb = v.ateChao ? 0 : Math.max(0, Math.min(minBase - h, minV - 0.001));
      const tp = recortar(base, ta, tb); solidoUYRec(TP, T, tp.concat([[tb, yb], [ta, yb]]), xa, xb, 0, mats.est, recs);
      transv.push({ ta, tb, xa, xb, yb }); rec(v.id, xa, xb, yb, Math.max(...tp.map((q) => q[1])), ta, tb, { tipo: 'vt', poly: tp.concat([[tb, yb], [ta, yb]]) });
    });
    Ls.pl.filter((p) => p.on !== false && num(p.t, 0) === ti).forEach((p) => {
      const b = cl(num(p.b, 0.3), 0.03, 6), d = cl(num(p.d, 0.3), 0.03, 6), uc = cl(plU(p, Lr), 0, Lr), xc = w / 2 - plX(p, w), za = uc - d / 2   /* [288ª] referências do pilar */, zb = uc + d / 2, x0 = xc - b / 2, x1 = xc + b / 2;
      /* [283ª] altura do pilar controlável e independente: topoAuto (padrão) = o topo encosta na estrutura de cima (viga/laje); sem ele o pilar
         tem a Altura informada, a partir do chão (ateChao) ou da Elevação da base. Com topoAuto e sem ateChao, desce só a Altura (pendurado). */
      const ate = p.ateChao !== false, alt = Math.max(0.02, num(p.alt, 1)), auto = p.topoAuto !== false;
      const vt = transv.find((q) => q.yb > 0.02 && q.ta < zb - 1e-4 && q.tb > za + 1e-4 && q.xa < x1 - 1e-4 && q.xb > x0 + 1e-4);
      const fundo = (u) => Math.min(valor(base, cl(u, 0, Lr)), fundoVigas(cl(u, 0, Lr), x0, x1));
      if (!auto) {
        const y0 = ate ? 0 : Math.max(0, num(p.y0, 0)), y1 = y0 + alt; rec(p.id, x0, x1, y0, y1, za, zb, { tipo: 'pl', circ: p.forma === 'circ' });
        if (p.forma === 'circ') TP.add(cilT(new T.CylinderGeometry(b / 2, b / 2, alt, 24), mats.est, b, alt), mats.est, xc, (y0 + y1) / 2, uc, { sz: d / b }); else caixaT(TP, T, b, alt, d, xc, (y0 + y1) / 2, uc, mats.est);
        return;
      }
      if (vt) {
        const y1 = vt.yb; if (y1 < 0.05) return; const y0 = ate ? 0 : Math.max(0, y1 - alt); if (y1 - y0 < 0.02) return; rec(p.id, x0, x1, y0, y1, za, zb, { tipo: 'pl', circ: p.forma === 'circ' });
        if (p.forma === 'circ') TP.add(cilT(new T.CylinderGeometry(b / 2, b / 2, y1 - y0, 24), mats.est, b, y1 - y0), mats.est, xc, (y0 + y1) / 2, uc, { sz: d / b });
        else caixaT(TP, T, b, y1 - y0, d, xc, (y0 + y1) / 2, uc, mats.est);
        return;
      }
      if (p.forma === 'circ') {
        /* [287ª] "O pilar redondo deve ter um plano de corte inclinado quando 'Topo encosta na estrutura' está ativo": o topo do cilindro segue o
           fundo da laje/viga ponto a ponto (cada vértice do anel de cima sobe/desce até o fundo naquele ponto) — antes era plano, no ponto mais baixo. */
        const ys = [za, uc, zb].map(fundo), yMx = Math.max(...ys); if (!(yMx > 0.05)) return;
        const y0 = ate ? 0 : Math.max(0, Math.min(...ys.filter((v) => v > 0.05)) - alt), g = new T.CylinderGeometry(b / 2, b / 2, 1, 32, 1); g.translate(0, 0.5, 0);
        const pa = g.attributes.position, kz = d / b; let yTop = y0;
        for (let i = 0; i < pa.count; i++) if (pa.getY(i) > 0.5) { const yv = Math.max(y0 + 0.02, fundo(uc + pa.getZ(i) * kz)); pa.setY(i, yv - y0); yTop = Math.max(yTop, yv); }
        pa.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
        rec(p.id, x0, x1, y0, yTop, za, zb, { tipo: 'pl', circ: true }); TP.add(cilT(g, mats.est, b, yTop - y0), mats.est, xc, y0, uc, { sz: kz });
        return;
      }
      const us = [za, zb]; base.forEach((q) => { if (q[0] > za && q[0] < zb) us.push(q[0]); }); feitas.forEach((q) => q.fundo.forEach((r) => { if (r[0] > za && r[0] < zb) us.push(r[0]); }));
      us.sort((a, bb) => a - bb); let tp = us.map((u) => [u, fundo(u)]);
      /* [287ª] "O pilar desaparece com alguns valores" (Ao longo 3,41 m, seção 4,85 × 4,85 m): quando a pegada do pilar chegava ao trecho em que a
         laje já está no chão, o ponto mais baixo do topo ficava < 5 cm e o pilar inteiro era descartado. Agora o pilar é recortado: fica só a
         parte em que há vão (topo > base + 2 cm), com o ponto de cruzamento interpolado. */
      const yAlto = tp.filter((q) => q[1] > 0.05); if (!yAlto.length) return;
      const y0 = ate ? 0 : Math.max(0, Math.min(...yAlto.map((q) => q[1])) - alt), lim = y0 + 0.02, cl2 = [];
      for (let i = 0; i < tp.length; i++) {
        const q = tp[i], dentro = q[1] > lim;
        if (i) { const a = tp[i - 1], ad = a[1] > lim; if (ad !== dentro && Math.abs(q[1] - a[1]) > 1e-9) { const f = (lim - a[1]) / (q[1] - a[1]); cl2.push([a[0] + (q[0] - a[0]) * f, lim]); } }
        if (dentro) cl2.push(q);
      }
      tp = cl2; if (tp.length < 2 || tp[tp.length - 1][0] - tp[0][0] < 0.01) return;
      const ua = tp[0][0], ub = tp[tp.length - 1][0], polyP = [[ua, y0], [ub, y0]].concat(tp.slice().reverse());
      rec(p.id, x0, x1, y0, Math.max(...tp.map((q) => q[1])), za, zb, { tipo: 'pl', poly: polyP }); solidoUY(TP, T, polyP, x0, x1, 0, mats.est);   /* [283ª] polígono na ordem certa (antes cruzava e o pilar de topo inclinado sumia) */
    });
  }
  function construirRampa282(P, c) {
    const { K, T, W, H, D, obj, m } = c, s = cfgDe(obj, m), Lay = layout(W, D, H, s), Ls = listas(s, Lay);
    const PR = window.PisosReferencia, mats = { conc: texConcreto(K, 'liso', '#9c9d98', false), granilha: texConcreto(K, 'granilha', '#8f908b', true), cfgGr: PR && PR.cfgDe ? PR.cfgDe(obj, 'granilite') : null };
    try { mats.conc.userData.f362 = 1; mats.granilha.userData.f362 = 1; } catch (e) { /* ignora */ }   /* [362ª] faces que aceitam material próprio (js/rampa-patamar-362.js) */
    {   /* [375ª] materiais pela chave da lista única (js/texturas-faces-375.js) */
      const X = window.Texturas375, eng = (c && c.engine) || (window.View3D && View3D._engine) || window.__engineEstudio362, PC = window.PisoCustom, G = {};
      mats.m = (k0, pad) => { if (!k0) return pad; if (k0 === 'liso') return mats.conc; if (k0 === 'granilha' || !X || !eng) return k0 === 'granilha' ? mats.granilha : pad; const k = PC && PC.PADROES && PC.PADROES[k0] ? 'piso:' + k0 : k0; if (G[k]) return G[k]; const q = X.material(eng, k); if (!q) return pad; const n = q.clone(); if (Object.prototype.hasOwnProperty.call(q, 'onBeforeCompile')) { n.onBeforeCompile = q.onBeforeCompile; n.customProgramCacheKey = q.customProgramCacheKey; } n.userData = Object.assign({}, q.userData, { f362: 1 }); return (G[k] = n); };
      const tx = s.tex375 || {}; mats.guia = mats.m(tx.guia, mats.conc); mats.est = mats.m(tx.estrutura, mats.conc);
    }
    c._rp284 = { itens: {} };
    Lay.trechos.forEach((tr, ti) => construirTrecho(proxyTrecho(P, T, tr), c, s, tr, ti, Ls, mats));
    if (c.g) c.g.userData.rp284 = c._rp284;   /* [284ª] caixas das peças para os destaques de edição */
    /* corrimão / guarda-corpo: tubo dobrado de seção constante, contínuo pelos lances e patamares */
    const tipo = s.corrimao, lados = s.lados;
    if (tipo !== 'nenhum' && lados !== 'nenhum') {
      const r = cl(num(s.diam, 0.045), 0.02, 0.08) / 2, met = K.pintado(s.corCorrimao || '#e8b81a'), alturas = tipo === 'simples' ? [0.92] : tipo === 'guarda' ? [0.7, 0.92, 1.05] : [0.7, 0.92];
      const topoC = Math.max(...alturas), pr = cl(num(s.prolong, 0.3), 0, 1), passo = cl(num(s.passo, 1.5), 0.5, 4), gL = s.guia ? cl(num(s.guiaL, 0.12), 0.04, 0.4) : 0, gH = s.guia ? cl(num(s.guiaH, 0.08), 0.03, 0.3) : 0;
      const CR = corrimaos(Lay, s.guia ? gL / 2 : 0.06), usar = [];
      if (lados === 'ambos' || lados === 'esquerdo') usar.push(CR.esq);
      if (lados === 'ambos' || lados === 'direito') usar.push(CR.dir);
      usar.forEach((pts0) => {
        const pts = []; pts0.forEach((p) => { const q = pts[pts.length - 1]; if (!q || Math.hypot(q[0] - p[0], q[2] - p[2]) > 1e-4 || Math.abs(q[1] - p[1]) > 1e-4) pts.push(p); }); if (pts.length < 2) return;
        const dirPlan = (a, b) => { const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; };
        const d0 = dirPlan(pts[0], pts[1]), dN = dirPlan(pts[pts.length - 2], pts[pts.length - 1]), A = pts[0], Z = pts[pts.length - 1];
        alturas.forEach((ha) => {
          const linha = pts.map((p) => [p[0], p[1] + ha, p[2]]);
          if (pr > 0.01) { linha.unshift([A[0] - d0[0] * pr, A[1] + ha, A[2] - d0[1] * pr]); linha.unshift([A[0] - d0[0] * pr, A[1] + ha - 0.1, A[2] - d0[1] * pr]); linha.push([Z[0] + dN[0] * pr, Z[1] + ha, Z[2] + dN[1] * pr]); linha.push([Z[0] + dN[0] * pr, Z[1] + ha - 0.1, Z[2] + dN[1] * pr]); }
          P.tuboDobrado(linha, r, met, { seg: 12, raio: Math.max(r * 2.5, 0.06) });
        });
        /* montantes: a cada "passo" ao longo da planta + nos cantos */
        const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][2] - pts[i - 1][2]));
        const Ltot = cum[cum.length - 1], ss = new Set(); const n = Math.max(1, Math.ceil((Ltot - 0.2) / passo)); for (let i = 0; i <= n; i++) ss.add(+(0.1 + (Ltot - 0.2) * i / n).toFixed(3));
        for (let i = 1; i < pts.length - 1; i++) { const dA = dirPlan(pts[i - 1], pts[i]), dB = dirPlan(pts[i], pts[i + 1]); if (Math.abs(dA[0] * dB[1] - dA[1] * dB[0]) > 0.3 && cum[i] > 0.15 && cum[i] < Ltot - 0.15) ss.add(+cum[i].toFixed(3)); }
        [...ss].sort((a, b) => a - b).forEach((sv) => {
          let k = 1; while (k < cum.length - 1 && cum[k] < sv) k++; const a = pts[k - 1], b = pts[k], f = (sv - cum[k - 1]) / Math.max(1e-6, cum[k] - cum[k - 1]);
          const x = a[0] + (b[0] - a[0]) * f, z = a[2] + (b[2] - a[2]) * f, y = a[1] + (b[1] - a[1]) * f + gH;
          P.cil(r, r, topoC - gH, x, y + (topoC - gH) / 2, z, met, { seg: 10 });
        });
      });
    }
    c._rampaPerfil = Lay.pf || { top: Lay.trechos[0].top, pats: [], i: Lay.i, hs: Lay.hs, ls: Lay.ls, Li: Lay.Lt };
  }
  Object.keys(RC.RAMPA_MODELOS).forEach((k) => { RC.RAMPA_MODELOS[k].build = construirRampa282; });

  /* ═══════════════════════════════════════ RAMPA — superfície, 2D ═══════════════════════════════════════ */
  function paraTrecho(tr, lx, lz) { const dx = lx - tr.pos[0], dz = lz - tr.pos[1], c = Math.cos(tr.ry), sn = Math.sin(tr.ry); return [dx * c - dz * sn, dx * sn + dz * c]; }
  function doTrecho(tr, x, u) { const c = Math.cos(tr.ry), sn = Math.sin(tr.ry); return [tr.pos[0] + x * c + u * sn, tr.pos[1] - x * sn + u * c]; }
  RC.SUPERFICIE.rampa = function (o, lx, lz) {
    const M = medidas(o), L = M.Lay; if (Math.abs(lx) > M.W / 2 + 1e-6 || Math.abs(lz) > M.D / 2 + 1e-6) return null;
    const Ls = Array.isArray(M.s.recortes) && M.s.recortes.length ? { rc: M.s.recortes } : null;
    for (let i = 0; i < L.trechos.length; i++) {
      const tr = L.trechos[i], [x, u] = paraTrecho(tr, lx, lz);
      if (Math.abs(x) <= tr.w / 2 + 1e-6 && u >= -1e-6 && u <= tr.L + 1e-6) {
        if (Ls && recsTrecho(Ls, i, tr.w).some((r) => x >= r.x0 && x <= r.x1 && u >= r.u0 && u <= r.u1)) return 0;
        return valor(tr.top, u);
      }
    }
    return 0;
  };
  function draw2D(renderer, ctx, obj, box, strokeColor, strokeW) {
    const M = medidas(obj), L = M.Lay, s = M.s, kx = box.w / M.W, kz = box.h / M.D, P2 = (q) => [q[0] * kx, q[1] * kz], Ls = listas(s, L);
    ctx.save(); ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = Math.max(1, strokeW * 0.6); ctx.setLineDash([]);
    const fs = Math.max(7, Math.min(12, Math.min(box.w, box.h) * 0.08)); ctx.font = fs + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(0,0,0,0.6)';
    L.trechos.forEach((tr, ti) => {
      const poly = [[-tr.w / 2, 0], [tr.w / 2, 0], [tr.w / 2, tr.L], [-tr.w / 2, tr.L]].map(([x, u]) => P2(doTrecho(tr, x, u)));
      ctx.beginPath(); poly.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.stroke();
      (tr.pats || []).forEach(([a, b]) => { if (tr.tipo === 'patamar') return; const q = [[-tr.w / 2, a], [tr.w / 2, a], [tr.w / 2, b], [-tr.w / 2, b]].map(([x, u]) => P2(doTrecho(tr, x, u))); ctx.beginPath(); q.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.stroke(); });
      if (tr.tipo === 'patamar') { const cc = P2(doTrecho(tr, 0, tr.L / 2)); if (Math.min(tr.w * kx, tr.L * kz) > fs * 4) ctx.fillText('patamar', cc[0], cc[1]); }
      else {   /* seta de subida em cada trecho inclinado */
        const segs = []; for (let i = 0; i < tr.top.length - 1; i++) if (tr.top[i + 1][1] > tr.top[i][1] + 1e-6) segs.push([tr.top[i][0], tr.top[i + 1][0]]);
        segs.forEach(([a, b]) => { const pa = P2(doTrecho(tr, 0, a + (b - a) * 0.12)), pb = P2(doTrecho(tr, 0, b - (b - a) * 0.12)), dx = pb[0] - pa[0], dy = pb[1] - pa[1], l = Math.hypot(dx, dy); if (l < 10) return; const ux = dx / l, uy = dy / l, ah = Math.min(10, l * 0.3), aw = Math.min(tr.w * Math.min(kx, kz) * 0.25, ah * 0.8);
          ctx.beginPath(); ctx.moveTo(pa[0], pa[1]); ctx.lineTo(pb[0], pb[1]); ctx.stroke(); ctx.beginPath(); ctx.moveTo(pb[0], pb[1]); ctx.lineTo(pb[0] - ux * ah - uy * aw, pb[1] - uy * ah + ux * aw); ctx.lineTo(pb[0] - ux * ah + uy * aw, pb[1] - uy * ah - ux * aw); ctx.closePath(); ctx.fill(); });
      }
      /* recortes (vazio: branco com X) e pilares (tracejados, ficam embaixo) */
      recsTrecho(Ls, ti, tr.w).forEach((r) => { const q = [[r.x0, r.u0], [r.x1, r.u0], [r.x1, r.u1], [r.x0, r.u1]].map(([x, u]) => P2(doTrecho(tr, x, u))); ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.beginPath(); q.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); });
      if (s.preench !== 'macico') { ctx.save(); ctx.setLineDash([3, 2]); Ls.pl.filter((p) => p.on !== false && num(p.t, 0) === ti).forEach((p) => { const xc = tr.w / 2 - plX(p, tr.w), b = num(p.b, 0.3), d = num(p.d, 0.3), u = plU(p, tr.L);   /* [288ª] */ const q = [[xc - b / 2, u - d / 2], [xc + b / 2, u - d / 2], [xc + b / 2, u + d / 2], [xc - b / 2, u + d / 2]].map(([x, uu]) => P2(doTrecho(tr, x, uu))); ctx.beginPath(); q.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.closePath(); ctx.stroke(); }); ctx.restore(); }
    });
    if (L.f === 'reto' && box.h > fs * 6) { ctx.save(); ctx.translate(box.w * 0.22, 0); ctx.rotate(Math.PI / 2); ctx.fillText('SOBE ' + fmt(L.i * 100, 1) + ' %', 0, 0); ctx.restore(); }
    ctx.restore();
  }
  if (window.ObjectTypes) { const t = ObjectTypes.get('rampa'); if (t) { t.matchesDraw2D = (o) => o.tipo === 'rampa'; t.draw2D = draw2D; } }

  /* ═══════════════════════════════════════ RAMPA — painel ═══════════════════════════════════════ */
  const modeloDe = (obj) => RC.modeloDe(obj, REG.rampa);
  /** Pegada (largura × profundidade) + patch da rampa para um comprimento total Lt, fração f1 do 1º lance e desnível H. */
  function pegada(M, Lt, f1, H, extra) {
    const s = Object.assign({}, M.s, extra || {}), f = fmtDe(s), r1 = Lt * cl(f1, 0.05, 0.95), r2 = Lt - r1, out = { altura: +H.toFixed(4), rampa: Object.assign({}, extra || {}) }, r4 = (v) => +(+v).toFixed(4);
    if (f === 'reto') {
      const nI = cl(Math.round(num(s.inter, 0)), 0, 14), nP = nI + (s.fim ? 1 : 0), Lp = cl(num(s.compPat, 1.2), 0.3, 20);
      const sp = somaPat(s); out.profundidade = r4(Lt + (sp != null ? sp + (s.fim ? Lp : 0) : nP * Lp)); if (nI === 1 && sp == null) out.rampa.run1 = r4(r1);   /* [284ª] patamares em lista */ if (extra && extra._largura) out.largura = r4(extra._largura);
    } else if (f[0] === 'L') {
      const Wl = cl(num(s.lance, M.Lay.Wl || 1.2), 0.4, 20); out.profundidade = r4(r1 + Wl); out.largura = r4(r2 + Wl); out.rampa.lance = r4(Wl);
    } else {
      const Wl = cl(num(s.lance, M.Lay.Wl || 1.2), 0.4, 20), gap = Math.max(0, num(s._gap, M.Lay.gap != null ? M.Lay.gap : 0.1)), Lp = cl(num(s.compPat, Math.max(1.2, Wl)), 0.6, 20);
      out.profundidade = r4(Math.max(r1, r2) + Lp); out.largura = r4(2 * Wl + gap); out.rampa.lance = r4(Wl); out.rampa.run1 = r4(r1); out.rampa.run2 = r4(r2); out.rampa.compPat = r4(Lp);
    }
    delete out.rampa._gap; delete out.rampa._largura; return out;
  }
  function campoTxt(rot, id, val, ex, tit) { return campo(rot, id, val, ex, tit); }
  /* [284ª] grupo Desnível/Comprimento/Inclinação: qual fica fixo quando se edita k */
  const NOMEG = { h: 'Desnível', c: 'Comprimento', i: 'Inclinação' };
  function fixoPara(s, k) {
    if (['h', 'c', 'i'].includes(s.grpFixo) && s.grpFixo !== k) return s.grpFixo;
    const ord = Array.isArray(s.grpOrdem) ? s.grpOrdem : []; const o = ord.find((x) => x !== k && NOMEG[x]); if (o) return o;
    return k === 'c' ? 'h' : 'c';
  }
  /** Novo (H, projeção Lt) depois de editar k com valor v (H em m, c em m, θ em rad), mantendo fixoPara(s, k). */
  function resolverGrupo(s, H0, Lt0, k, v) {
    const th0 = Math.atan2(H0, Lt0), c0 = Math.hypot(H0, Lt0), fx = fixoPara(s, k), MAXT = 60 * Math.PI / 180;
    let H = H0, Lt = Lt0;
    if (k === 'h') { H = v; if (fx === 'c') { H = Math.min(H, c0 * Math.sin(MAXT)); Lt = Math.sqrt(Math.max(1e-6, c0 * c0 - H * H)); } else Lt = H / Math.tan(th0); }
    else if (k === 'c') { const c = Math.max(0.05, v); if (fx === 'i') { H = c * Math.sin(th0); Lt = c * Math.cos(th0); } else { H = Math.min(H0, c * Math.sin(MAXT)); Lt = Math.sqrt(Math.max(1e-6, c * c - H * H)); } }
    else { const th = cl(v, 0.003, MAXT); if (fx === 'h') Lt = H0 / Math.tan(th); else { H = c0 * Math.sin(th); Lt = c0 * Math.cos(th); } }
    return { H: cl(H, 0.01, 15), Lt: cl(Lt, 0.2, 200) };
  }
  const OPC_PISO362 = () => [['granilha', 'Concreto lavado (granilha)'], ['liso', 'Concreto liso'], ['granilite', 'Granilite (placas claras e escuras)']].concat(window.PisoCustom && PisoCustom.PADROES ? Object.keys(PisoCustom.PADROES).filter((k) => k !== 'nenhum' && k !== 'granilite').map((k) => [k, 'Piso: ' + PisoCustom.PADROES[k]]) : []).concat(window.Texturas375 ? Texturas375.grupos().slice(1).reduce((l, g) => l.concat(g[1].map((x) => [x[0], x[1] + ' (' + g[0] + ')'])), []) : []);   /* [375ª] + Parede e Biblioteca */
  const tex375 = (id, rot, v, vazio) => '<label class="map-panel-field"><span>' + rot + '</span><select id="' + id + '">' + (window.Texturas375 ? Texturas375.opcoes(v || '', vazio) : '<option value="">' + vazio + '</option>') + '</select></label>';
  const PAD_OK362 = (v) => !!v && OPC_PISO362().some((x) => x[0] === v);
  function painel282(obj) {
    const M = medidas(obj), s = M.s, L = M.Lay, f = L.f, ip = L.i * 100, gr = Math.atan(L.i) * 180 / Math.PI, mx = maxNbr(L.hs), ok = mx != null && ip <= mx + 0.005;
    const nbr = 'Maior segmento: ' + fmt(cm(L.hs), 1) + ' cm de desnível em ' + fmt(L.ls) + ' m → ' + fmt(ip) + ' % (' + fmt(gr) + '°). '
      + (mx == null ? 'NBR 9050: desnível do segmento acima de 1,50 m — divida com patamares.' : ok ? '✓ NBR 9050 (máx. ' + String(mx).replace('.', ',') + ' % para este desnível).' : '⚠ NBR 9050: máx. ' + String(mx).replace('.', ',') + ' % para este desnível por segmento.');
    const comp = L.Lt, inclinado = comp * Math.sqrt(1 + L.i * L.i), vao = s.preench !== 'macico', reto = f === 'reto', nI = cl(Math.round(num(s.inter, 0)), 0, 14);
    const PR = window.PisosReferencia;
    let h = '<div class="map-panel-section rp282"><div class="map-panel-section-title">♿ Rampa — formato, comprimento e inclinação</div>'
      + sel('rp-fmt', 'Formato', FORMATOS, f, 'Reto: a rampa em linha (com patamares intermediários opcionais). L: o 2º lance sai para o lado depois do patamar do canto. U: o 2º lance volta ao lado do 1º. A pegada (Largura × Profundidade) é recalculada mantendo o comprimento e a inclinação.')
      /* [284ª] GRUPOS: Desnível, Comprimento e Inclinação são um grupo (i = h ÷ c·cos θ); mudar um deles mantém o que foi definido por último
         (ou o escolhido em "Manter fixo") e recalcula só o terceiro e a FORMA (pegada). Comprimento = HIPOTENUSA (o comprimento inclinado
         dos trechos que sobem; o cateto paralelo ao chão é a projeção, mostrada abaixo); Inclinação = ângulo entre o chão e a hipotenusa. */
      + '<div class="rp284-grupo" style="border:1px solid var(--border,#3a4250);border-radius:6px;padding:4px 6px;margin:4px 0">'
      + '<div style="font-size:11.5px;font-weight:600;margin:0 0 2px">📐 Desnível · Comprimento · Inclinação</div>'
      + campo('Desnível (cm)', 'rp-h', cm(M.H), ' min="1" max="1500" step="1"', 'Altura que a rampa vence (topo do piso no fim, cateto vertical).')
      + campo('Comprimento (m, inclinado — hipotenusa)', 'rp-comp', +inclinado.toFixed(3), ' min="0.2" max="200" step="0.01"', 'Comprimento ao longo do piso dos trechos que sobem (a hipotenusa; os patamares não entram). A projeção no chão (cateto paralelo ao chão) aparece abaixo.')
      + campo('Inclinação (graus)', 'rp-g', +gr.toFixed(3), ' min="0.3" max="40" step="0.01"', 'Ângulo entre o chão e a hipotenusa (8,33 % ≈ 4,76°; 5 % ≈ 2,86°).')
      + campo('Inclinação (%)', 'rp-i', +ip.toFixed(3), ' min="0.5" max="80" step="0.01"', 'A mesma inclinação em porcentagem (NBR 9050: i = h × 100 ÷ c, com c = projeção horizontal).')
      + sel('rp-fixo', 'Manter fixo ao editar', [['auto', 'Automático (o último que você definiu)'], ['h', 'Desnível'], ['c', 'Comprimento'], ['i', 'Inclinação']], ['h', 'c', 'i'].includes(s.grpFixo) ? s.grpFixo : 'auto', 'Qual valor do grupo fica parado quando você muda outro (o terceiro é recalculado).')
      + '<div style="font-size:11px;opacity:.8;margin:2px 0 0">🔒 Mudar o desnível mantém: <b>' + NOMEG[fixoPara(s, 'h')] + '</b> · o comprimento mantém: <b>' + NOMEG[fixoPara(s, 'c')] + '</b> · a inclinação mantém: <b>' + NOMEG[fixoPara(s, 'i')] + '</b>.</div></div>'
      + '<div style="font-size:11px;opacity:.8;margin:2px 0 4px">' + esc(nbr) + ' Projeção horizontal (cateto no chão) ' + fmt(comp) + ' m; pegada ' + fmt(M.W) + ' × ' + fmt(M.D) + ' m.</div>';
    if (reto) {
      const lst = s.patModo === 'lista';
      h += '<div style="font-size:11.5px;font-weight:600;margin:6px 0 0">▭ Patamares</div>'
        + sel('rp-patmodo', 'Patamares', [['auto', 'Automático (distâncias iguais)'], ['lista', 'Lista (posição, comprimento e largura de cada um)']], lst ? 'lista' : 'auto', 'Automático: N patamares iguais, com lances do mesmo tamanho. Lista: cada patamar com a sua posição (a partir do pé), comprimento, lateral e largura. Nos dois casos o desnível, o comprimento e a inclinação não mudam: só a pegada.');
      /* [362ª] "Se a opção 'Patamar de chegada (no topo)' está desabilitada, então, os campos de controle devem ficar esmaecidos e desativados." */
      if (lst) h += painelPatamares(obj, s, L) + chk('rp-fim', 'Patamar de chegada (no topo)', !!s.fim, 'Trecho plano no fim da rampa, no nível de cima.') + dimF(campo('Comprimento do patamar de chegada (cm)', 'rp-lp', cm(num(s.compPat, 1.2)), ' min="30" max="2000" step="1"'), !!s.fim, 'Ligue "Patamar de chegada (no topo)" para editar');
      else h += campo('Patamares intermediários', 'rp-inter', nI, ' min="0" max="14" step="1"', 'Divide a rampa em segmentos com patamares planos entre eles (NBR 9050: ≥ 1,20 m).')
        + (nI === 1 ? campo('1º lance — posição do patamar (m)', 'rp-run1', +num(L.run1, comp / 2).toFixed(3), ' min="0.2" step="0.01"', 'Comprimento horizontal do lance antes do patamar (o 2º lance fica com o resto). Muda onde o patamar fica, sem mudar o comprimento nem a inclinação.') : '')
        + chk('rp-fim', 'Patamar de chegada (no topo)', !!s.fim, 'Trecho plano no fim da rampa, no nível de cima.')
        + dimF(campo('Comprimento dos patamares (cm)', 'rp-lp', cm(num(s.compPat, 1.2)), ' min="30" max="2000" step="1"', 'NBR 9050: mínimo 1,20 m, recomendado 1,50 m.'), nI > 0 || !!s.fim, 'Sem patamares: ponha patamares intermediários ou ligue o patamar de chegada para editar');
    } else {
      h += campo('1º lance — posição do patamar (m)', 'rp-run1', +L.run1.toFixed(3), ' min="0.2" step="0.01"', 'Comprimento horizontal do 1º lance, até o patamar do canto; o 2º lance fica com o resto do comprimento. A pegada muda junto.')
        + '<div style="font-size:11px;opacity:.8;margin:-2px 0 4px">Patamar a ' + fmt(cm(L.yL), 1) + ' cm de altura (' + fmt(L.yL / M.H * 100, 0) + ' % do desnível); 2º lance: ' + fmt(L.run2) + ' m.</div>'
        + campo('Largura de cada lance (cm)', 'rp-lance', cm(L.Wl), ' min="40" max="2000" step="1"', 'Largura útil de cada lance (no L, também o lado do patamar quadrado do canto).')
        + (f[0] === 'U' ? campo('Profundidade do patamar (cm)', 'rp-lp', cm(L.Lp), ' min="60" max="2000" step="1"', 'Comprimento do patamar no sentido de quem sobe (a largura dele é a da rampa inteira). NBR 9050: ≥ 1,20 m.')
          + campo('Vão entre os lances (cm)', 'rp-gap', cm(L.gap), ' min="0" max="2000" step="1"', 'Espaço entre o 1º e o 2º lance (poço). 0 = lances encostados.') : '');
    }
    h += campo('Espessura da laje (cm)', 'rp-t', cm(num(s.espessura, 0.12)), ' min="4" max="60" step="0.5"', 'Laje do piso da rampa (medida na perpendicular).')
      + sel('rp-pontas', 'Pontas da laje e das vigas longitudinais', [['cortar', 'Cortadas no chão (ponta vertical)'], ['intacta', 'Seção intacta até a ponta (corte vertical)'], ['preservar', 'Seção preservada até as pontas (corte perpendicular)']], s.pontas === 'preservar' || s.pontas === 'intacta' ? s.pontas : 'cortar', 'Cortadas: o fundo da laje e das vigas para no nível do chão e a ponta é vertical. Intacta: a espessura inteira até a extremidade, com a face da ponta vertical (a parte de baixo entra no chão). Preservada: a seção continua inteira até as extremidades, com a face da ponta perpendicular à laje. Cada viga longitudinal pode escolher outra em "Ponta de baixo".')
      + sel('rp-pre', 'Embaixo da rampa', [['vao', 'Vão livre (laje sobre vigas e pilares)'], ['macico', 'Maciço (aterro até o chão)']], vao ? 'vao' : 'macico', 'Vão livre: dá para passar por baixo, com vigas e pilares. Maciço: fechado até o chão.')
      /* [362ª] "deve ter nas opções da rampa e para os patamares da rampa [...] todas as opções de textura que tem no piso" — os desenhos de
         referência do Piso (lajotas, cerâmica, ladrilho, concreto, pisos industriais…) entram na lista; "Piso dos patamares" escolhe à parte */
      + sel('rp-piso', 'Piso', OPC_PISO362(), PAD_OK362(s.piso) ? s.piso : 'granilha', 'Acabamento do piso. Granilite: placas claras e escuras configuráveis como no piso (ordem, medidas, borda e cores).')
      + sel('rp-pisopat', 'Piso dos patamares', [['', 'O mesmo da rampa']].concat(OPC_PISO362().filter((x) => x[0] !== 'granilite')), PAD_OK362(s.pisoPat362) && s.pisoPat362 !== 'granilite' ? s.pisoPat362 : '', 'Textura só dos trechos planos (patamares intermediários e de chegada).')
      + (s.piso === 'granilite' && PR && PR.painelHtml ? '<div style="font-size:11.5px;font-weight:600;margin:4px 0 0">Granilite — placas (ao longo da subida)</div>' + PR.painelHtml(obj, 'granilite') : '')
      + tex375('rp-tx-lados', vao ? 'Lados da laje' : 'Lados do aterro', (s.tex375 || {}).lados, 'Concreto') + tex375('rp-tx-fundo', 'Fundo da laje', (s.tex375 || {}).fundo, 'Concreto') + tex375('rp-tx-estrutura', 'Vigas e pilares', (s.tex375 || {}).estrutura, 'Concreto liso') + tex375('rp-tx-guia', 'Guia de balizamento', (s.tex375 || {}).guia, 'Concreto liso')
      + '</div>';
    return h + painelGuia(s) + (vao ? painelEstrutura(obj, s, L) : dimF(painelEstrutura(obj, s, L), false, 'Escolha "Vão livre" em Embaixo da rampa para editar as vigas e os pilares')) + painelRecortes(obj, s, L);
  }
  /* [283ª] opção que depende de outra (habilitadora) desligada: esmaecida e desabilitada, no lugar */
  function dimF(html, on, porque) {
    if (on) return html;
    return '<div data-esmaecido="1" title="' + esc(porque || 'Desativado: depende de outra opção') + '" style="opacity:.45">' + html.replace(/<(input|select|textarea|button)(?![^>]*\bdisabled\b)/g, '<$1 disabled') + '</div>';
  }
  function painelGuia(s) {
    const gOn = !!s.guia, cOn = s.corrimao !== 'nenhum';
    return '<div class="map-panel-section"><div class="map-panel-section-title">🦯 Guia e corrimão</div>'
      + chk('rp-guia', 'Guia de balizamento', !!s.guia, 'Meio-fio baixo nas bordas (NBR 9050: ≥ 5 cm onde não há parede).')
      + dimF(campo('Guia — altura (cm)', 'rp-gh', cm(num(s.guiaH, 0.08)), ' min="3" max="30" step="0.5"') + campo('Guia — largura (cm)', 'rp-gl', cm(num(s.guiaL, 0.12)), ' min="4" max="40" step="0.5"'), gOn, 'Ligue "Guia de balizamento" para editar')
      + sel('rp-cor', 'Corrimão', [['duplo', 'Duplo — 0,70 e 0,92 m (NBR 9050)'], ['simples', 'Simples — 0,92 m'], ['guarda', 'Guarda-corpo 1,05 m + corrimãos 0,70 e 0,92 m'], ['nenhum', 'Sem corrimão']], s.corrimao, 'Alturas medidas do piso; o tubo tem a mesma seção de ponta a ponta (curvas calandradas nos cantos e no prolongamento).')
      + dimF(sel('rp-lados', 'Lados', [['ambos', 'Os dois lados'], ['direito', 'Só à direita de quem sobe'], ['esquerdo', 'Só à esquerda de quem sobe']], s.lados, '')
      + campo('Diâmetro do tubo (cm)', 'rp-d', cm(num(s.diam, 0.045)), ' min="2" max="8" step="0.1"', 'NBR 9050: seção circular de 3,0 a 4,5 cm.')
      + campo('Montantes a cada (m)', 'rp-passo', num(s.passo, 1.5), ' min="0.5" max="4" step="0.05"') + campo('Prolongamento nas pontas (cm)', 'rp-pr', cm(num(s.prolong, 0.3)), ' min="0" max="100" step="1"', 'NBR 9050: ≥ 30 cm no início e no fim, com a ponta virada para baixo.')
      + cor('rp-cc', 'Cor do corrimão', s.corCorrimao || '#e8b81a'), cOn, 'Escolha um corrimão para editar') + '</div>';
  }
  const TRECHOS = (L) => L.trechos.map((tr, i) => [String(i), tr.nome]);
  /* [284ª] "As novas vigas/pilares devem surgir no meio das outras" + "as três primeiras com nomes padrão 'xxxx esquerda', 'xxxx direita',
     'xxxx centro' (pilar: '(ponta esquerda)', '(ponta direita)', '(centro)')": noMeio(valores, lo, hi) = 0 peças → borda esquerda (lo);
     1 → a borda mais longe dela; 2+ → meio do MAIOR vão entre duas peças vizinhas. antes = valor da vizinha de baixo (para inserir a peça
     nova logo depois dela na lista). */
  function noMeio(vals, lo, hi) {
    const v = vals.filter(Number.isFinite).sort((a, b) => a - b);
    if (!v.length) return { v: lo, antes: null };
    if (v.length === 1) return Math.abs(v[0] - lo) >= Math.abs(hi - v[0]) ? { v: lo, antes: null } : { v: hi, antes: v[0] };
    let k = 0, g = -1; for (let i = 0; i < v.length - 1; i++) if (v[i + 1] - v[i] > g) { g = v[i + 1] - v[i]; k = i; }
    return { v: (v[k] + v[k + 1]) / 2, antes: v[k] };
  }
  function nomePadrao(base, n, pilar) { const L3 = pilar ? [' (ponta esquerda)', ' (ponta direita)', ' (centro)'] : [' esquerda', ' direita', ' centro']; return n < 3 ? base + L3[n] : base + ' ' + (n + 1); }
  function nomeTransv(n) { return n < 3 ? 'Viga transversal ' + ['do início', 'do fim', 'do meio'][n] : 'Viga transversal ' + (n + 1); }
  function posNaLista(lst, grupo, antes) {
    if (antes == null) { const p = grupo.length ? lst.indexOf(grupo[0]) : lst.length; return p < 0 ? lst.length : p; }
    const viz = grupo.find((q) => [num(q.x, NaN), num(q.u, NaN)].some((z) => Math.abs(z - antes) < 1e-6)); const p = viz ? lst.indexOf(viz) : -1; return p < 0 ? lst.length : p + 1;
  }
  function cfgListas(obj, s, L) {
    const Ls = listas(s, L), tre = TRECHOS(L), multi = tre.length > 1, campoT = multi ? [{ f: 't', rot: 'Trecho', tipo: 'sel', ops: tre, tit: 'Lance ou patamar onde a peça fica (as posições são medidas a partir do início dele e da borda esquerda de quem sobe)' }] : [];
    const W_ = (it) => (L.trechos[num(it.t, 0)] || L.trechos[0]).w, L_ = (it) => (L.trechos[num(it.t, 0)] || L.trechos[0]).L;
    const snapX = (f, nomeB) => [{ rot: '⇤', tit: 'Encostar na borda esquerda de quem sobe', f, v: (it) => +(num(it[nomeB], 0.2) / 2).toFixed(4) }, { rot: '◎', tit: 'No centro da largura', f, v: (it) => +(W_(it) / 2).toFixed(4) }, { rot: '⇥', tit: 'Encostar na borda direita de quem sobe', f, v: (it) => +(W_(it) - num(it[nomeB], 0.2) / 2).toFixed(4) }];
    const snapU = (f, nomeD) => [{ rot: '⤒', tit: 'No início do trecho (pé)', f, v: (it) => +(num(it[nomeD], 0.2) / 2).toFixed(4) }, { rot: '↕', tit: 'No meio do trecho', f, v: (it) => +(L_(it) / 2).toFixed(4) }, { rot: '⤓', tit: 'No fim do trecho (topo)', f, v: (it) => +(L_(it) - num(it[nomeD], 0.2) / 2).toFixed(4) }];
    /* [288ª] encostes dos pilares respeitando as referências escolhidas (o valor guardado é o da referência) */
    const snapXpl = () => [{ rot: '⇤', tit: 'Encostar na borda esquerda de quem sobe', f: 'x', v: (it) => plXde(it, W_(it), num(it.b, 0.3) / 2) }, { rot: '◎', tit: 'No centro da largura', f: 'x', v: (it) => plXde(it, W_(it), W_(it) / 2) }, { rot: '⇥', tit: 'Encostar na borda direita de quem sobe', f: 'x', v: (it) => plXde(it, W_(it), W_(it) - num(it.b, 0.3) / 2) }];
    const snapUpl = () => [{ rot: '⤒', tit: 'No início do trecho (pé)', f: 'u', v: (it) => plUde(it, L_(it), num(it.d, 0.3) / 2) }, { rot: '↕', tit: 'No meio do trecho', f: 'u', v: (it) => plUde(it, L_(it), L_(it) / 2) }, { rot: '⤓', tit: 'No fim do trecho (topo)', f: 'u', v: (it) => plUde(it, L_(it), L_(it) - num(it.d, 0.3) / 2) }];
    /** trocar refX/ancX (ou refU/ancU) mantém o pilar no lugar: recalcula a distância guardada com a referência nova */
    const refMuda = (eixo) => (it, campo, antigo) => { const velho = Object.assign({}, it, { [campo]: antigo }); if (eixo === 'x') it.x = plXde(it, W_(it), plX(velho, W_(velho))); else it.u = plUde(it, L_(it), plU(velho, L_(velho))); };
    return {
      vl: { id: 'rp282-vl', pref: 'rpvl', titulo: '↕ Vigas longitudinais (de borda e intermediárias)', rotNovo: 'Viga longitudinal', lista: Ls.vl, dica: 'As vigas que correm ao longo da rampa. Padrão: só as de borda. Posição = centro da viga a partir da borda esquerda de quem sobe.',
        campos: campoT.concat([{ f: 'x', rot: 'Posição (cm, da esquerda)', minV: 0 }, { f: 'b', rot: 'Largura b (cm)', minV: 0.02 }, { f: 'h', rot: 'Altura h abaixo da laje (cm)', minV: 0.02 }, { f: 'ini', rot: 'Começa em (cm, do pé)', minV: 0, tit: 'Distância do início do trecho até onde a viga começa' }, { f: 'comp', rot: 'Comprimento (cm, 0 = até o fim)', minV: 0 },
          { f: 'corte', rot: 'Ponta de baixo', tipo: 'sel', ops: [['auto', 'Como a laje (opção Pontas)'], ['chao', 'Cortada no nível do chão'], ['intacta', 'Seção intacta até a ponta (corte vertical)'], ['perp', 'Seção preservada (corte perpendicular)']], tit: 'Como a laje: segue a opção "Pontas da laje e das vigas longitudinais". Cortada: a viga acaba onde a laje encontra o chão. Intacta: mantém a seção inteira até a extremidade. Preservada: seção inteira com a ponta perpendicular à viga.' }]),
        snaps: snapX('x', 'b'), novo: (lst) => { const u = lst[lst.length - 1] || { t: 0, x: 0.075, b: 0.15, h: 0.3, ini: 0, comp: 0, corte: 'auto' }, t = num(u.t, 0), b = num(u.b, 0.15); const doT = lst.filter((q) => num(q.t, 0) === t); const r = noMeio(doT.map((q) => num(q.x, 0)), b / 2, W_(u) - b / 2); return { item: Object.assign({}, u, { id: IT.uid('vl'), nome: nomePadrao('Viga longitudinal', doT.length, false), on: true, x: +r.v.toFixed(4) }), pos: posNaLista(lst, doT, r.antes) }; } },
      vt: { id: 'rp282-vt', pref: 'rpvt', titulo: '↔ Vigas transversais (de lado a lado)', rotNovo: 'Viga transversal', lista: Ls.vt, dica: 'Posição = centro da viga a partir do início do trecho; "Começa em" = deslocamento a partir da borda esquerda de quem sobe (negativo: avança para fora).',
        campos: campoT.concat([{ f: 'u', rot: 'Posição (cm, do pé)', minV: 0 }, { f: 'b', rot: 'Largura b (cm)', minV: 0.02 }, { f: 'x0', rot: 'Começa em (cm, da esquerda)' }, { f: 'comp', rot: 'Comprimento (cm, 0 = largura)', minV: 0 },
          { f: 'ateChao', rot: '⤓ Completar até o chão', tipo: 'chk', tit: 'Snap de altura: a viga desce até o chão (a Altura h deixa de valer). Desmarcado: altura h abaixo da laje, cortada no nível do chão onde passaria dele.' }, { f: 'h', rot: 'Altura h (cm)', minV: 0.02, hab: (it) => !it.ateChao }]),
        snaps: snapU('u', 'b'), novo: (lst) => { const u = lst[lst.length - 1] || { t: 0, u: 1, b: 0.2, h: 0.4, x0: 0, comp: 0 }, t = num(u.t, 0), b = num(u.b, 0.2); const doT = lst.filter((q) => num(q.t, 0) === t); const r = noMeio(doT.map((q) => num(q.u, 0)), b / 2, L_(u) - b / 2); return { item: Object.assign({}, u, { id: IT.uid('vt'), nome: nomeTransv(doT.length), on: true, u: +r.v.toFixed(4) }), pos: posNaLista(lst, doT, r.antes) }; } },
      pl: { id: 'rp282-pl', pref: 'rppl', titulo: '🏛️ Pilares', rotNovo: 'Pilar', lista: Ls.pl, dica: 'Independentes das vigas: cada pilar tem posição, seção e altura próprias (base no chão ou elevada; topo encostando na viga/laje ou com altura fixa). Posições pelo centro do pilar. Padrão: três por linha (pontas e centro).',
        campos: campoT.concat([
          /* [288ª] referências: de qual borda da rampa a distância é medida e qual ponto do pilar (centro ou lateral) fica a essa distância;
             trocar uma referência recalcula a distância para o pilar não sair do lugar */
          { f: 'refU', rot: 'Ao longo, medido', tipo: 'sel', ops: [['ini', 'a partir do início (pé)'], ['fim', 'a partir do fim (topo)']], aoMudar: refMuda('u'), tit: 'De qual ponta do trecho a distância "Ao longo" é medida' },
          { f: 'ancU', rot: 'Ponto do pilar (ao longo)', tipo: 'sel', ops: [['centro', 'Centro do pilar'], ['ini', 'Face do lado do início'], ['fim', 'Face do lado do fim']], aoMudar: refMuda('u'), tit: 'Qual ponto do pilar fica na distância "Ao longo": o centro ou uma das faces' },
          { f: 'u', rot: 'Ao longo (cm)', minV: -50, tit: 'Distância a partir da ponta escolhida em "Ao longo, medido" até o ponto do pilar escolhido' },
          { f: 'refX', rot: 'Na largura, medido', tipo: 'sel', ops: [['esq', 'a partir da esquerda'], ['dir', 'a partir da direita']], aoMudar: refMuda('x'), tit: 'De qual borda da rampa (de quem sobe) a distância "Na largura" é medida' },
          { f: 'ancX', rot: 'Ponto do pilar (largura)', tipo: 'sel', ops: [['centro', 'Centro do pilar'], ['esq', 'Lateral esquerda do pilar'], ['dir', 'Lateral direita do pilar']], aoMudar: refMuda('x'), tit: 'Qual ponto do pilar fica na distância "Na largura": o centro, a lateral esquerda ou a lateral direita. Ex.: pilar de 100 cm a 10 cm da borda direita → medido a partir da direita + lateral direita + 10 cm' },
          { f: 'x', rot: 'Na largura (cm)', tit: 'Distância a partir da borda escolhida em "Na largura, medido" até o ponto do pilar escolhido' },
          { f: 'b', rot: 'Seção — largura (cm)', minV: 0.03 }, { f: 'd', rot: 'Seção — espessura (cm)', minV: 0.03 },
          { f: 'forma', rot: 'Seção', tipo: 'sel', ops: [['ret', 'Retangular'], ['circ', 'Redonda (Ø = largura)']] }, { f: 'ateChao', rot: 'Base no chão', tipo: 'chk', tit: 'Marcado: o pilar nasce no chão. Desmarcado: nasce na Elevação da base (ou desce só a Altura, se o topo encosta na estrutura)' },
          { f: 'topoAuto', rot: 'Topo encosta na estrutura', tipo: 'chk', tit: 'Marcado: o topo vai até o fundo da viga/laje em cima. Desmarcado: o pilar tem exatamente a Altura informada' },
          { f: 'alt', rot: 'Altura (cm)', minV: 0.02, hab: (it) => !(it.ateChao !== false && it.topoAuto !== false), tit: 'Altura do pilar (vale quando a base não está no chão ou o topo não encosta na estrutura)' },
          { f: 'y0', rot: 'Elevação da base (cm)', minV: 0, hab: (it) => it.ateChao === false && it.topoAuto === false, tit: 'Altura do chão até a base do pilar (só quando a base não está no chão e o topo não encosta)' }]),
        snaps: snapXpl().concat(snapUpl()), novo: (lst) => { const u = lst[lst.length - 1] || { t: 0, u: 1, x: 0.15, b: 0.3, d: 0.3, ateChao: true, topoAuto: true, alt: 1, y0: 0, forma: 'ret' }, t = num(u.t, 0), b = num(u.b, 0.3), uc0 = plU(u, L_(u)); const fila = lst.filter((q) => num(q.t, 0) === t && Math.abs(plU(q, L_(q)) - uc0) < 0.005); const r = noMeio(fila.map((q) => plX(q, W_(q))), b / 2 + 0.003, W_(u) - b / 2 - 0.003); const it = Object.assign({}, u, { id: IT.uid('pl'), nome: nomePadrao('Pilar', fila.length, true), on: true }); it.x = plXde(it, W_(it), r.v); return { item: it, pos: posNaLista(lst, fila, r.antes) }; } },   /* [288ª] pelas posições reais (centros), com as referências do pilar copiado */
      rc: { id: 'rp282-rc', pref: 'rprc', titulo: '🕳️ Recortes (vazios na rampa)', rotNovo: 'Recorte', lista: Ls.rc, padrao: false, dica: 'Vazio que atravessa a laje, a guia, as vigas e o piso (como para um pilar ou árvore passar) — o pilar de referência pode ser vertical, perpendicular à inclinação ou livre (pitch/yaw); ao editar, o ghost do pilar aparece em magenta. Posições pelo centro, na superfície da rampa.',
        campos: campoT.concat([{ f: 'u', rot: 'Ao longo (cm, do pé)', minV: 0 }, { f: 'x', rot: 'Na largura (cm, da esquerda)' }, { f: 'b', rot: 'Largura (cm)', minV: 0.02 }, { f: 'd', rot: 'Comprimento (cm)', minV: 0.02 }, { f: 'forma', rot: 'Forma', tipo: 'sel', ops: [['ret', 'Retangular'], ['circ', 'Redonda / elíptica']] },
          /* [291ª] pilar de referência do recorte: vertical (padrão), perpendicular à inclinação da rampa ou inclinação livre (pitch e yaw) */
          { f: 'eixo291', rot: 'Pilar de referência', tipo: 'sel', ops: [['vertical', 'Vertical (perpendicular ao chão)'], ['perp', 'Perpendicular à inclinação da rampa'], ['livre', 'Inclinação livre (pitch e yaw)']], tit: 'O recorte é o vazio que um pilar com esta seção abriria passando pelo ponto (Na largura, Ao longo) da superfície da rampa. Vertical = o de sempre; Perpendicular = o pilar fica no ângulo reto com a superfície inclinada; Livre = você escolhe a inclinação (pitch) e a direção (yaw)' },
          { f: 'pitch291', rot: 'Inclinação — pitch (°)', tipo: 'num', min: -89, max: 89, hab: (it) => it.eixo291 === 'livre', tit: 'Quanto o pilar inclina a partir da vertical (0° = vertical; 90° seria deitado)' },
          { f: 'yaw291', rot: 'Direção — yaw (°)', tipo: 'num', min: -360, max: 360, hab: (it) => it.eixo291 === 'livre', tit: 'Para que lado o pilar inclina, girando em volta da vertical: 0° = rampa acima, 90° = para a direita de quem sobe, 180° = rampa abaixo, −90° = para a esquerda' }]),
        snaps: snapX('x', 'b').concat(snapU('u', 'd')), novo: (lst) => { const u = lst[lst.length - 1]; return u ? Object.assign({}, u, { id: IT.uid('rc'), nome: 'Recorte ' + (lst.length + 1), on: true, u: +Math.min(L_(u), num(u.u, 0) + 0.8).toFixed(4) }) : { id: IT.uid('rc'), nome: 'Recorte 1', on: true, t: 0, u: +(L.trechos[0].L / 2).toFixed(3), x: +(L.trechos[0].w / 2).toFixed(3), b: 0.4, d: 0.4, forma: 'ret' }; } },
      /* [284ª] patamares em lista (só no formato reto, com Patamares = Lista) */
      pt: { id: 'rp282-pt', pref: 'rppt', titulo: '▭ Patamares (lista)', rotNovo: 'Patamar', lista: Array.isArray(s.patamaresL) ? s.patamaresL : [], padrao: false, dica: 'Posição = início do patamar, medido na planta a partir do pé da rampa (os trechos que sobem entre eles mantêm a inclinação). Dentro da largura da rampa o patamar vai de lado a lado (o piso precisa ser contínuo); "Começa em" negativo ou largura maior que a rampa estendem o patamar para fora (área de descanso, porta ao lado). Largura 0 = a da rampa.',
        campos: [{ f: 'u', rot: 'Posição (cm, do pé)', minV: 0 }, { f: 'L', rot: 'Comprimento (cm)', minV: 0.3, tit: 'NBR 9050: patamar ≥ 1,20 m (recomendado 1,50 m)' }, { f: 'x0', rot: 'Começa em (cm, da esquerda)', tit: 'Lateral: distância da borda esquerda de quem sobe até o começo do patamar (negativo: avança para fora)' }, { f: 'b', rot: 'Largura (cm, 0 = a da rampa)', minV: 0 }],
        snaps: [{ rot: '⇤', tit: 'Alinhar com a borda esquerda (Começa em = 0)', f: 'x0', v: () => 0 }],
        novo: (lst) => { const pats = (L.trechos[0].patL || []), us = pats.map((q) => q.u0), Lp = cl(num((lst[lst.length - 1] || {}).L, 1.2), 0.3, 20), tot = L.trechos[0].L; const ini = [0].concat(pats.map((q) => q.u0 + q.L)), fins = pats.map((q) => q.u0).concat([tot - (s.fim ? cl(num(s.compPat, 1.2), 0.3, 20) : 0)]); let best = 0; ini.forEach((a, k) => { if (fins[k] - a > fins[best] - ini[best]) best = k; }); const uNovo = Math.max(0, (ini[best] + fins[best]) / 2 - Lp / 2); void us; return { item: { id: IT.uid('pt'), nome: 'Patamar ' + (lst.length + 1), on: true, u: +uNovo.toFixed(4), L: Lp, x0: 0, b: 0 }, pos: lst.length }; } },   /* [284ª] no meio do maior trecho que sobe */
    };
  }
  const CHAVE = { vl: 'vigasL', vt: 'vigasT', pl: 'pilaresL', rc: 'recortes', pt: 'patamaresL' };
  function painelPatamares(obj, s, L) { const C = cfgListas(obj, s, L); return '<div class="rp282-pt">' + IT.secao(C.pt) + '</div>'; }
  function painelEstrutura(obj, s, L) {
    const C = cfgListas(obj, s, L);
    return '<div class="map-panel-section rp282-est"><div class="map-panel-section-title">🏗️ Vigas e pilares (embaixo)</div>' + IT.secao(C.vl) + IT.secao(C.vt) + IT.secao(C.pl)
      + '<div style="font-size:11px;opacity:.75">"↺ Padrão" volta à distribuição automática (acompanha as medidas). Ao trocar o formato, as listas voltam ao padrão.</div></div>';
  }
  function painelRecortes(obj, s, L) { const C = cfgListas(obj, s, L); return '<div class="map-panel-section rp282-rc">' + IT.secao(C.rc) + '</div>'; }
  function wire282(panel, obj, ctx, salvar) {
    const vivo = () => (((ctx && ctx._map && ctx._map.objects) || []).find((o) => o.id === obj.id)) || obj;
    const M = () => medidas(vivo()), up = (p, re) => { salvar({ rampa: Object.assign({}, vivo().rampa || {}, p) }); if (re) reabrir(panel, obj, ctx); };
    const aplicar = (pg) => { const o = vivo(), patch = { altura: pg.altura, rampa: Object.assign({}, o.rampa || {}, pg.rampa) }; if (pg.profundidade != null) patch.profundidade = pg.profundidade; if (pg.largura != null) patch.largura = pg.largura; salvar(patch); reabrir(panel, obj, ctx); };
    const f1 = (m) => (m.Lay.run1 != null && m.Lay.Lt > 0 ? m.Lay.run1 / m.Lay.Lt : 0.5);
    ligar(panel, 'rp-fmt', (v) => {
      const m = M(), f0 = m.Lay.f, Wl0 = f0 === 'reto' ? m.W : m.Lay.Wl, ext = { formato: v, lance: Wl0, run1: null, run2: null, vigasL: null, vigasT: null, pilaresL: null, recortes: null };
      if (v === 'reto') { ext._largura = Wl0; ext.inter = num(m.s.inter, 0); }
      if (v[0] === 'U') { ext._gap = m.Lay.gap != null ? m.Lay.gap : 0.1; ext.compPat = Math.max(1.2, num(m.s.compPat, 1.2)); }
      aplicar(pegada(m, m.Lay.Lt, v === 'reto' ? 0.5 : 0.5, m.H, ext));
    }, 'txt');
    /* [284ª] grupo: mantém o último definido (ou o escolhido em "Manter fixo") e recalcula o terceiro + a pegada */
    const grupo = (k, v) => { const m = M(), r = resolverGrupo(m.s, m.H, m.Lay.Lt, k, v), ord = [k].concat((Array.isArray(m.s.grpOrdem) ? m.s.grpOrdem : []).filter((x) => x !== k)).slice(0, 3); aplicar(pegada(m, r.Lt, f1(m), r.H, { grpOrdem: ord })); };
    ligar(panel, 'rp-h', (v) => grupo('h', cl(v / 100, 0.01, 15)));
    ligar(panel, 'rp-comp', (v) => grupo('c', cl(v, 0.2, 200)));
    ligar(panel, 'rp-i', (v) => { if (v > 0) grupo('i', Math.atan(v / 100)); });
    ligar(panel, 'rp-g', (v) => { if (v > 0 && v < 60) grupo('i', v * Math.PI / 180); });
    ligar(panel, 'rp-fixo', (v) => up({ grpFixo: v === 'auto' ? null : v }, true), 'txt');
    ligar(panel, 'rp-pontas', (v) => up({ pontas: v }), 'txt');
    ligar(panel, 'rp-patmodo', (v) => {
      const m = M(), s0 = m.s, Lp = cl(num(s0.compPat, 1.2), 0.3, 20);
      if (v === 'lista') {
        let lst = Array.isArray(s0.patamaresL) ? s0.patamaresL : null;
        if (!lst) { const pats = (m.Lay.trechos[0].pats || []).slice(0, s0.fim ? -1 : undefined); lst = pats.map((pp, k) => ({ id: IT.uid('pt'), nome: 'Patamar ' + (k + 1), on: true, u: +pp[0].toFixed(4), L: +(pp[1] - pp[0]).toFixed(4), x0: 0, b: 0 })); }
        const s1 = Object.assign({}, s0, { patModo: 'lista', patamaresL: lst }); salvar({ rampa: Object.assign({}, vivo().rampa || {}, { patModo: 'lista', patamaresL: lst }), profundidade: +(m.Lay.Lt + somaPat(s1) + (s1.fim ? Lp : 0)).toFixed(4) });
      } else {
        const n = cl((patListaDe(s0) || []).length, 0, 14); salvar({ rampa: Object.assign({}, vivo().rampa || {}, { patModo: 'auto', inter: n, run1: null }), profundidade: +(m.Lay.Lt + (n + (s0.fim ? 1 : 0)) * Lp).toFixed(4) });
      }
      reabrir(panel, obj, ctx);
    }, 'txt');
    ligar(panel, 'rp-run1', (v) => { const m = M(), Lt = m.Lay.Lt; aplicar(pegada(m, Lt, cl(v, 0.1, Lt - 0.1) / Lt, m.H)); });
    ligar(panel, 'rp-lance', (v) => { const m = M(); aplicar(pegada(m, m.Lay.Lt, f1(m), m.H, { lance: cl(v / 100, 0.4, 20) })); });
    ligar(panel, 'rp-gap', (v) => { const m = M(); aplicar(pegada(m, m.Lay.Lt, f1(m), m.H, { _gap: cl(v / 100, 0, 20) })); });
    /* patamares do reto (mantém a inclinação) e do U */
    const comPat = (p) => { const m = M(); if (m.Lay.f[0] === 'U') { aplicar(pegada(m, m.Lay.Lt, f1(m), m.H, p)); return; } const s1 = Object.assign({}, m.s, p), sp = somaPat(s1), nP = cl(Math.round(num(s1.inter, 0)), 0, 14) + (s1.fim ? 1 : 0), Lp1 = cl(num(s1.compPat, 1.2), 0.3, 20); const patch = Object.assign({}, p); if ('inter' in p) patch.run1 = null; salvar({ rampa: Object.assign({}, vivo().rampa || {}, patch), profundidade: +(m.Lay.Lt + (sp != null ? sp + (s1.fim ? Lp1 : 0) : nP * Lp1)).toFixed(4) }); reabrir(panel, obj, ctx); };   /* [284ª] lista */
    ligar(panel, 'rp-inter', (v) => comPat({ inter: cl(Math.round(v), 0, 14) })); ligar(panel, 'rp-fim', (v) => comPat({ fim: v }), 'chk'); ligar(panel, 'rp-lp', (v) => comPat({ compPat: cl(v / 100, 0.3, 20) }));
    ligar(panel, 'rp-t', (v) => up({ espessura: cl(v / 100, 0.04, 0.6) })); ligar(panel, 'rp-pre', (v) => up({ preench: v }, true), 'txt'); ligar(panel, 'rp-piso', (v) => up({ piso: v }, true), 'txt'); ligar(panel, 'rp-pisopat', (v) => up({ pisoPat362: v || null }, true), 'txt'); ['lados', 'fundo', 'estrutura', 'guia'].forEach((k) => ligar(panel, 'rp-tx-' + k, (v) => { const t = Object.assign({}, ((obj && obj.rampa) || {}).tex375 || {}); if (v) t[k] = v; else delete t[k]; up({ tex375: t }); }, 'txt'));
    ligar(panel, 'rp-guia', (v) => up({ guia: v }, true), 'chk'); ligar(panel, 'rp-gh', (v) => up({ guiaH: cl(v / 100, 0.03, 0.3) })); ligar(panel, 'rp-gl', (v) => up({ guiaL: cl(v / 100, 0.04, 0.4) }));
    ligar(panel, 'rp-cor', (v) => up({ corrimao: v }, true), 'txt'); ligar(panel, 'rp-lados', (v) => up({ lados: v }), 'txt'); ligar(panel, 'rp-d', (v) => up({ diam: cl(v / 100, 0.02, 0.08) }));
    ligar(panel, 'rp-passo', (v) => up({ passo: cl(v, 0.5, 4) })); ligar(panel, 'rp-pr', (v) => up({ prolong: cl(v / 100, 0, 1) })); ligar(panel, 'rp-cc', (v) => up({ corCorrimao: v }), 'txt');
    if (window.PisosReferencia && PisosReferencia.ligarPainel && panel.querySelector('.rp282 #obj-pisoref-wrap')) PisosReferencia.ligarPainel(panel, vivo(), salvar);
    /* listas (pilares, vigas, recortes) */
    const m0 = M(), C = cfgListas(vivo(), m0.s, m0.Lay);
    ['vl', 'vt', 'pl', 'rc', 'pt'].forEach((k) => {
      const cfg = C[k]; if (!cfg) return;
      cfg.gravar = k === 'pt'
        ? (lista) => { const m = M(), s1 = Object.assign({}, m.s, { patamaresL: lista || [] }), Lp = cl(num(s1.compPat, 1.2), 0.3, 20); salvar({ rampa: Object.assign({}, vivo().rampa || {}, { patamaresL: lista || [] }), profundidade: +(m.Lay.Lt + (somaPat(s1) || 0) + (s1.fim ? Lp : 0)).toFixed(4) }); }   /* [284ª] a pegada acompanha a soma dos patamares */
        : (lista) => salvar({ rampa: Object.assign({}, vivo().rampa || {}, { [CHAVE[k]]: lista }) });
      cfg.aoNovo = (it) => { DestaqueRampa.sel = { id: String(it.id), f: null, t: Date.now() }; };   /* [284ª] a peça nova já aparece destacada */
      cfg.redesenhar = () => reabrir(panel, obj, ctx); IT.ligar(panel, cfg);
    });
    DestaqueRampa.vigiar(panel, obj, ctx);
  }
  /* [284ª] DESTAQUES DE EDIÇÃO DAS PEÇAS DA RAMPA ("destaques com superfícies e linhas guia como nos objetos pilar/viga ao alterar"): com a
     janela da rampa aberta no 3D, a peça do cartão em edição (viga longitudinal/transversal, pilar ou patamar da lista) fica com as faces
     em azul-claro translúcido e as arestas marcadas; o campo em edição ganha uma cota amarela de onde a medida é contada (borda esquerda de
     quem sobe, início do trecho, chão…) e a linha de referência (borda/início) em azul. A peça recém-acrescentada já aparece destacada. */
  const DestaqueRampa = {
    _t: 0, _alvo: null, sel: null,
    vigiar(panel, obj, ctx) {
      this._alvo = { panel, id: obj.id, ctx };
      const marcar = (e) => { const card = e.target && e.target.closest && e.target.closest('.it282'); const host = card && card.closest('[data-it282^="rp282-"]'); if (!card || !host) return; const f = e.target.dataset && e.target.dataset.f; this.sel = { id: card.dataset.id, f: f && f !== 'on' && f !== 'nome' ? f : null, t: Date.now() }; this._passo(); };
      panel.addEventListener('focusin', marcar); panel.addEventListener('pointerdown', marcar);
      if (!this._t) this._t = setInterval(() => this._passo(), 300); setTimeout(() => this._passo(), 50);
    },
    _limpar(eng) { const G = eng && eng._group; if (!G) return; const fora = []; G.traverse((o) => { if (o.userData && o.userData.rp284Marca) fora.push(o); }); fora.forEach((o) => { if (o.parent) o.parent.remove(o); o.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); }); },
    _passo() {
      const a = this._alvo, eng = a && a.ctx && a.ctx._engine, aberto = a && a.panel.isConnected && a.panel.getClientRects().length > 0 && (!a.panel.dataset.entityId || a.panel.dataset.entityId === String(a.id));
      if (!aberto || !eng || !eng._group) { if (eng) this._limpar(eng); if (!aberto) { clearInterval(this._t); this._t = 0; this._alvo = null; } return; }
      let g = null; eng._group.children.some((ch) => { let ok = false; ch.traverse((m) => { if (!ok && m.userData && m.userData.pick && m.userData.pick.ref && m.userData.pick.ref.id === a.id) ok = true; }); if (ok) g = ch; return ok; });
      const v = g && g.userData.rp284, it = v && this.sel && v.itens[this.sel.id]; if (!it) { this._limpar(eng); return; }
      const chave = JSON.stringify([this.sel.id, this.sel.f, it]); const ja = g.children.find((x) => x.userData && x.userData.rp284Marca); if (ja && ja.userData.chave === chave) return; this._limpar(eng);
      const T = eng.THREE, grp = new T.Group(); grp.userData = { rp284Marca: true, chave, semPick: true };
      const faceM = new T.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.26, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const linM = new T.LineBasicMaterial({ color: 0x22d3ee, depthTest: false, transparent: true, opacity: 0.95 }), cotaM = new T.LineBasicMaterial({ color: 0xffd166, depthTest: false, transparent: true, opacity: 1 }), refM = new T.LineBasicMaterial({ color: 0x60a5fa, depthTest: false, transparent: true, opacity: 0.9 });
      const c = Math.cos(it.ry), sn = Math.sin(it.ry), V = (x, y, u) => new T.Vector3(it.pos[0] + x * c + u * sn, y, it.pos[1] - x * sn + u * c);
      const linha = (pts, mat) => { const l = new T.Line(new T.BufferGeometry().setFromPoints(pts), mat || linM); l.renderOrder = 1000; grp.add(l); };
      const quad = (p) => { grp.add(new T.Mesh(new T.BufferGeometry().setFromPoints([p[0], p[1], p[2], p[0], p[2], p[3]]), faceM)); const l = new T.LineLoop(new T.BufferGeometry().setFromPoints(p), linM); l.renderOrder = 999; grp.add(l); };
      const cota = (A, B) => { linha([A, B], cotaM); const d = B.clone().sub(A).normalize(), up = Math.abs(d.y) > 0.9 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0), tk = up.multiplyScalar(0.04); [A, B].forEach((P0) => linha([P0.clone().sub(tk), P0.clone().add(tk)], cotaM)); };
      const { x0, x1, y0, y1, u0, u1, w } = it, xm = (x0 + x1) / 2, um = (u0 + u1) / 2, xe = w / 2;   /* x = +w/2 é a borda ESQUERDA de quem sobe */
      /* [285ª] "Os destaques devem seguir a forma da parte destacada" (a viga longitudinal sob a rampa inclinada virava uma caixa de faces
         horizontais e verticais, longe da viga): com it.poly (a seção real no plano (u, y), a mesma do sólido) o destaque é o PRISMA da peça —
         as duas faces laterais com o contorno exato, as faces de ligação e as arestas; pilar redondo vira cilindro; sem poly, a caixa. */
      if (it.eixo291) {
        /* [291ª] GHOST do pilar de referência do recorte (magenta, para não confundir com os destaques ciano das peças): prisma/cilindro ao longo
           do eixo (vertical, perpendicular à inclinação ou livre), passando pelo ponto da superfície, com a linha do eixo e um anel no ponto */
        const E = it.eixo291, gM = new T.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide }), gL = new T.LineBasicMaterial({ color: 0xf472b6, depthTest: false, transparent: true, opacity: 0.95 });
        const Pt = (q) => V(q[0], q[2], q[1]), soma = (...vs) => vs.reduce((acc, v) => [acc[0] + v[0], acc[1] + v[1], acc[2] + v[2]], [0, 0, 0]), mul = (v, k) => [v[0] * k, v[1] * k, v[2] * k];
        const ya = Math.abs(E.a[2]) > 0.05 ? E.a[2] : 1, s0 = (-0.05 - E.c[2]) / ya, s1 = ((it.ytopo || E.c[2]) + 1.2 - E.c[2]) / ya, sA = Math.min(s0, s1), sB = Math.max(s0, s1);
        const N = E.circ ? 28 : 4, sec = []; for (let k = 0; k < N; k++) { const t = E.circ ? k / N * Math.PI * 2 : [Math.PI / 4, 3 * Math.PI / 4, 5 * Math.PI / 4, 7 * Math.PI / 4][k], r1 = E.circ ? E.b / 2 * Math.cos(t) : (Math.cos(t) > 0 ? 1 : -1) * E.b / 2, r2 = E.circ ? E.d / 2 * Math.sin(t) : (Math.sin(t) > 0 ? 1 : -1) * E.d / 2; sec.push(soma(mul(E.e1, r1), mul(E.e2, r2))); }
        const anel = (sv) => sec.map((q) => Pt(soma(E.c, mul(E.a, sv), q))), A = anel(sA), B = anel(sB), C0 = anel(0);
        for (let k = 0; k < N; k++) { const k2 = (k + 1) % N; grp.add(new T.Mesh(new T.BufferGeometry().setFromPoints([A[k], A[k2], B[k2], A[k], B[k2], B[k]]), gM)); if (!E.circ || k % 7 === 0) linha([A[k], B[k]], gL); }
        [A, B, C0].forEach((pp, i) => { const l = new T.LineLoop(new T.BufferGeometry().setFromPoints(pp), gL); l.renderOrder = 1000 + i; grp.add(l); });
        linha([Pt(soma(E.c, mul(E.a, sA))), Pt(soma(E.c, mul(E.a, sB)))], gL);
      } else if (it.poly && it.poly.length >= 3) {
        const P = it.poly.filter((q, i, a) => i === 0 || Math.hypot(q[0] - a[i - 1][0], q[1] - a[i - 1][1]) > 1e-6);
        let tri = []; try { tri = T.ShapeUtils.triangulateShape(P.map((q) => new T.Vector2(q[0], q[1])), []); } catch (e) { tri = []; }
        [x0, x1].forEach((xx) => { const pos = []; tri.forEach((t3) => t3.forEach((i) => { const v = V(xx, P[i][1], P[i][0]); pos.push(v.x, v.y, v.z); })); const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); grp.add(new T.Mesh(geo, faceM)); const l = new T.LineLoop(new T.BufferGeometry().setFromPoints(P.map((q) => V(xx, q[1], q[0]))), linM); l.renderOrder = 999; grp.add(l); });
        P.forEach((q, i) => { const r = P[(i + 1) % P.length]; quad([V(x0, q[1], q[0]), V(x1, q[1], q[0]), V(x1, r[1], r[0]), V(x0, r[1], r[0])]); });
      } else if (it.circ) {
        const n = 28, rx = (x1 - x0) / 2, rz = (u1 - u0) / 2, cx = (x0 + x1) / 2, cu = (u0 + u1) / 2, anel = (yy) => Array.from({ length: n }, (_, k) => V(cx + rx * Math.cos(k / n * Math.PI * 2), yy, cu + rz * Math.sin(k / n * Math.PI * 2)));
        const A = anel(y0), B = anel(y1); [A, B].forEach((pp) => { const l = new T.LineLoop(new T.BufferGeometry().setFromPoints(pp), linM); l.renderOrder = 999; grp.add(l); });
        for (let k = 0; k < n; k++) { const k2 = (k + 1) % n; grp.add(new T.Mesh(new T.BufferGeometry().setFromPoints([A[k], A[k2], B[k2], A[k], B[k2], B[k]]), faceM)); if (k % 7 === 0) linha([A[k], B[k]]); }
      } else
      [[[x0, y0, u0], [x1, y0, u0], [x1, y1, u0], [x0, y1, u0]], [[x0, y0, u1], [x1, y0, u1], [x1, y1, u1], [x0, y1, u1]], [[x0, y0, u0], [x0, y0, u1], [x0, y1, u1], [x0, y1, u0]], [[x1, y0, u0], [x1, y0, u1], [x1, y1, u1], [x1, y1, u0]], [[x0, y0, u0], [x1, y0, u0], [x1, y0, u1], [x0, y0, u1]], [[x0, y1, u0], [x1, y1, u0], [x1, y1, u1], [x0, y1, u1]]].forEach((q) => quad(q.map((p) => V(p[0], p[1], p[2]))));
      const f = this.sel.f, yc = Math.max(0.01, y0 - 0.02);
      if (f === 'x' || f === 'x0' || f === null && it.tipo === 'vl') { linha([V(xe, 0.005, 0), V(xe, 0.005, it.L)], refM); cota(V(xe, yc, um), V(f === 'x0' ? x1 : xm, yc, um)); }
      if (f === 'u' || f === null && (it.tipo === 'vt' || it.tipo === 'pt')) { linha([V(-xe, 0.005, 0), V(xe, 0.005, 0)], refM); cota(V(xm, yc, 0), V(xm, yc, f === 'u' && it.tipo === 'pt' ? u0 : um)); }
      if (f === null && it.tipo === 'pl') { linha([V(xe, 0.005, 0), V(xe, 0.005, it.L)], refM); linha([V(-xe, 0.005, 0), V(xe, 0.005, 0)], refM); cota(V(xe, 0.01, um), V(xm, 0.01, um)); cota(V(xm, 0.01, 0), V(xm, 0.01, um)); }
      if (f === 'ini') { linha([V(-xe, 0.005, 0), V(xe, 0.005, 0)], refM); cota(V(xm, yc, 0), V(xm, yc, u0)); }
      if (f === 'comp' || f === 'L' || f === 'd') cota(V(x1 + 0.05, y1, u0), V(x1 + 0.05, y1, u1));
      if (f === 'b') cota(V(x0, y0 - 0.03, um), V(x1, y0 - 0.03, um));
      if (f === 'h' || f === 'alt' || f === 'ateChao' || f === 'topoAuto') cota(V(x1 + 0.05, y0, um), V(x1 + 0.05, y1, um));
      if (f === 'y0') { linha([V(x0 - 0.2, 0.005, um), V(x1 + 0.2, 0.005, um)], refM); cota(V(x1 + 0.05, 0, um), V(x1 + 0.05, y0, um)); }
      grp.traverse((o) => { o.raycast = () => {}; o.frustumCulled = false; });
      g.add(grp); if (eng.requestRender) try { eng.requestRender(); } catch (e) { /* ignora */ }
    },
  };
  RC.DEF_RAMPA.painelExtra = painel282; RC.DEF_RAMPA.wireExtra = wire282;
  /* [362ª] o layout de verdade (formato, trechos, perfil do topo) para as paredes embaixo (js/rampa-patamar-362.js) */
  RC.layout362 = (obj) => { const d = REG.rampa, m = d.modelos[obj && obj.modelo] || d.modelos[d.padrao], W = num(obj.largura, m.w), D = num(obj.profundidade, m.d), H = num(obj.altura, m.h), s = cfgDe(obj, m); return { W, D, H, s, Lay: layout(W, D, H, s) }; };
  if (REG.rampa) { REG.rampa.painelExtra = painel282; REG.rampa.wireExtra = wire282; }

  window.ODRampa282 = { layout, medidas, listas, padroes, noMeio, resolverGrupo, faixaPerp, DestaqueRampa, contorno2D, corrimaos, clipU, solidoUYRec, superficieTopo, retsDoRecorte, proxyTrecho, pegada, FORMATOS, construirRampa282 };
})();

/* ═══════════════════════════════════════ CANTEIRO DE PEDRA GRÊS (282ª) ═══════════════════════════════════════ */
(function () {
  'use strict';
  if (!window.ObjDet || !window.ODRampaCanteiro) return;
  const OD = window.ObjDet, RC = window.ODRampaCanteiro, REG = OD.REG;
  const num = (v, d) => (Number.isFinite(+v) && v !== '' && v != null ? +v : d);
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const TAU = Math.PI * 2;
  const rng = (s) => { let x = (Math.abs(Math.floor(s)) % 2147483646) + 1; return () => { x = (x * 16807) % 2147483647; return (x - 1) / 2147483646; }; };
  const semente = (obj) => { const id = String((obj && obj.id) || 'x'); let h = 7; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 1000003; return h; };
  const { cantCfg, contornoCanteiro, paraDentro, areaPol, dentroPol, pontoDentro, folha, TONS } = RC;
  const hexRgb = (h) => { const x = String(h || '#c0b0a0').replace('#', ''); return [parseInt(x.slice(0, 2), 16) || 0, parseInt(x.slice(2, 4), 16) || 0, parseInt(x.slice(4, 6), 16) || 0]; };

  /** [282ª] Textura das pedras (módulo = 2 blocos × 2 fiadas, aparelho corrido): blocos com tons sorteados, grãos, marcas do picão, arestas
   *  gastas e juntas; limo = mancha verde da base de cada bloco (só nas fiadas de baixo). Compartilhada por combinação de medidas/cores. */
  function texPedras(K, opc) {
    const { cb, hc, j, tons, rust, limo, corJunta, limoInt } = opc, chave = 'gres282_' + [cb, hc, j].map((v) => v.toFixed(3)).join('x') + tons.join('') + (rust ? 'R' : 'S') + (limo ? 'L' + (limoInt || 1) : '') + corJunta;
    const W = 512, H = cl(Math.round(W * hc / cb), 64, 1024);
    return K.textura(chave, (g, w, h) => desenharPedras(g, w, h, opc, chave), W, H, { roughness: 0.95 });
  }
  /** Desenho (canvas) do módulo de pedras — usado pelo canteiro e pela parede de pedra grês. */
  function desenharPedras(g, w, h, opc, chave) {
    const { cb, hc, j, tons, rust, limo, corJunta, limoInt } = opc;
    {
      g.fillStyle = corJunta || '#d9d2c3'; g.fillRect(0, 0, w, h);
      const R = rng(chave.length * 131 + Math.round(cb * 1000) + Math.round(hc * 7000)), kx = w / (2 * cb), ky = h / (2 * hc), jx = Math.max(1.5, j * kx), jy = Math.max(1.5, j * ky);
      const bloco = (x0, y0, x1, y1) => {
        const base = tons[(R() * tons.length) | 0], [r0, g0, b0] = hexRgb(base); g.fillStyle = base; g.fillRect(x0, y0, x1 - x0, y1 - y0);
        const n = Math.round((x1 - x0) * (y1 - y0) * 0.35);
        for (let i = 0; i < n; i++) { const v = (R() * 90 - 45) | 0, rr = R() < 0.18 ? 30 : 0; g.fillStyle = 'rgba(' + cl(r0 + v + rr, 0, 255) + ',' + cl(g0 + v, 0, 255) + ',' + cl(b0 + v, 0, 255) + ',0.55)'; const sz = 1 + R() * (rust ? 2.4 : 1.3); g.fillRect(x0 + R() * (x1 - x0), y0 + R() * (y1 - y0), sz, sz); }
        if (rust) for (let i = 0; i < n * 0.04; i++) { g.fillStyle = 'rgba(55,45,38,' + (0.1 + R() * 0.15) + ')'; g.beginPath(); g.arc(x0 + R() * (x1 - x0), y0 + R() * (y1 - y0), 0.8 + R() * 1.8, 0, TAU); g.fill(); }
        const gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, 'rgba(40,35,30,0.16)'); gr.addColorStop(0.1, 'rgba(40,35,30,0)'); gr.addColorStop(0.88, 'rgba(40,35,30,0)'); gr.addColorStop(1, 'rgba(40,35,30,0.24)'); g.fillStyle = gr; g.fillRect(x0, y0, x1 - x0, y1 - y0);
        if (limo) { const k = limoInt || 1, gl = g.createLinearGradient(0, y0, 0, y1); gl.addColorStop(0, 'rgba(70,90,50,0)'); gl.addColorStop(1, 'rgba(70,92,48,' + (0.4 * k).toFixed(2) + ')'); g.fillStyle = gl; g.fillRect(x0, y0, x1 - x0, y1 - y0); for (let i = 0; i < 6 * k; i++) { g.fillStyle = 'rgba(80,100,55,0.13)'; g.beginPath(); g.ellipse(x0 + R() * (x1 - x0), y0 + (0.4 + R() * 0.6) * (y1 - y0), 4 + R() * 16, 2 + R() * 6, 0, 0, TAU); g.fill(); } }
      };
      /* fiada de baixo (v 0…0,5 → metade de baixo do canvas) e de cima, deslocada meio bloco */
      [[h / 2, h, 0], [0, h / 2, cb / 2]].forEach(([ya, yb, off]) => { for (let k = -1; k <= 2; k++) { const x0 = (off + k * cb) * kx + jx / 2, x1 = (off + (k + 1) * cb) * kx - jx / 2; if (x1 < 0 || x0 > w) continue; bloco(x0, ya + jy / 2, x1, yb - jy / 2); } });
    }
  }
  /** Parede do canteiro como UMA casca extrudada (contorno de fora − contorno de dentro), UVs em metros/módulo. */
  function cascaPedras(P, T, poly, dentro, y0, y1, mat, cb, hc) {
    if (y1 - y0 < 1e-4) return;
    const sh = new T.Shape(); poly.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z))); sh.closePath();
    const ho = new T.Path(); dentro.slice().reverse().forEach(([x, z], i) => (i ? ho.lineTo(x, -z) : ho.moveTo(x, -z))); ho.closePath(); sh.holes.push(ho);
    let g = new T.ExtrudeGeometry(sh, { depth: y1 - y0, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, y0, 0); if (g.index) g = g.toNonIndexed(); g.computeVertexNormals();
    const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, mu = 2 * cb, mv = 2 * hc;
    for (let i = 0; i < p.count; i += 3) {
      let nx = 0, ny = 0, nz = 0; for (let k = 0; k < 3; k++) { nx += n.getX(i + k); ny += n.getY(i + k); nz += n.getZ(i + k); }
      for (let k = 0; k < 3; k++) { const x = p.getX(i + k), y = p.getY(i + k), z = p.getZ(i + k); if (Math.abs(ny) > Math.max(Math.abs(nx), Math.abs(nz))) uv.setXY(i + k, x / mu, z / mv); else if (Math.abs(nz) >= Math.abs(nx)) uv.setXY(i + k, x / mu, y / mv); else uv.setXY(i + k, z / mu, y / mv); }
    }
    uv.needsUpdate = true; P.add(g, mat, 0, 0, 0);
  }
  function construirCanteiro282(P, c) {
    const { K, T, W, H, D, obj, m } = c, s = cantCfg(obj, m);
    if (s.pedras === 'individuais') return RC.construirCanteiro(P, c);
    const R = rng(semente(obj) + 11), poly = contornoCanteiro(W, D, s);
    const e = cl(num(s.blocoE, 0.15), 0.05, Math.min(W, D) / 2.2), j = cl(num(s.junta, 0.012), 0.002, 0.04), cb = cl(num(s.blocoC, 0.3), 0.08, 2);
    const nf = Math.max(1, Math.round(H / cl(num(s.blocoA, 0.15), 0.04, 1))), hc = H / nf, rust = s.acabamento !== 'serrado', tons = TONS[s.tom] || TONS.natural;
    const dentro = paraDentro(poly, e), op = { cb, hc, j, tons, rust, corJunta: s.corJunta || '#d9d2c3' };
    const fl = s.limo ? Math.min(nf, Math.ceil(nf / 2)) : 0, yL = fl * hc;
    if (fl > 0) cascaPedras(P, T, poly, dentro, 0, yL, texPedras(K, Object.assign({ limo: true, limoInt: 1 }, op)), cb, hc);
    cascaPedras(P, T, poly, dentro, yL, H, texPedras(K, Object.assign({ limo: false }, op)), cb, hc);
    /* terra, grama e plantas (mesma terra da 255ª) */
    const den = paraDentro(poly, e + 0.002), shp = () => { const sh = new T.Shape(); den.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z))); return sh; };
    if (s.preench !== 'vazio') {
      const yT = cl(H - cl(num(s.nivel, 0.05), 0, H - 0.05), 0.03, H), terra = K.textura('terra_canteiro', (g, w, h) => { g.fillStyle = '#4a3526'; g.fillRect(0, 0, w, h); const r = rng(5); for (let i = 0; i < 5000; i++) { const v = (r() * 50 - 25) | 0; g.fillStyle = 'rgba(' + (85 + v) + ',' + (62 + v) + ',' + (44 + v) + ',0.6)'; g.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5); } for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(120,90,50,0.35)'; g.fillRect(r() * w, r() * h, 3 + r() * 8, 1); } }, 128, 128, { roughness: 1 });
      const gt = new T.ExtrudeGeometry(shp(), { depth: Math.max(0.01, yT - 0.02), bevelEnabled: false }); gt.rotateX(-Math.PI / 2); gt.translate(0, 0.02, 0); P.add(gt, terra, 0, 0, 0);
      plantas282(P, c, s, den, yT, R);
    }
  }
  /** Vegetação (255ª) + densidade e marantas (282ª). */
  function plantas282(P, c, s, poly, yT, R) {
    const { K, T } = c, ar = Math.abs(areaPol(poly)), dens = cl(num(s.densidade, 100), 0, 400) / 100;
    if (s.grama) {
      const grama = K.textura('grama_canteiro', (g, w, h) => { g.fillStyle = '#3f6e2a'; g.fillRect(0, 0, w, h); const r = rng(9); for (let i = 0; i < 4000; i++) { const v = (r() * 60 - 30) | 0; g.fillStyle = 'rgba(' + (70 + v) + ',' + (120 + v) + ',' + (50 + v) + ',0.6)'; g.fillRect(r() * w, r() * h, 1, 2 + r() * 3); } }, 128, 128, { roughness: 1 });
      const sh = new T.Shape(); poly.forEach(([x, z], i) => (i ? sh.lineTo(x, -z) : sh.moveTo(x, -z)));
      const gc = new T.ShapeGeometry(sh); gc.rotateX(-Math.PI / 2); const uv = gc.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * 3);
      P.add(gc, grama, 0, yT + 0.003, 0);
      const nT = Math.min(5000, Math.round(ar * 420 * dens)), pos = [];
      for (let i = 0; i < nT; i++) { const [x, z] = pontoDentro(poly, R, 0.01); for (let k = 0; k < 3; k++) { const a = R() * TAU, hh = 0.04 + R() * 0.06, w = 0.006, ix = Math.cos(a) * w, iz = Math.sin(a) * w, lx = Math.cos(a + 1.3) * hh * 0.35, lz = Math.sin(a + 1.3) * hh * 0.35; pos.push(x - ix, yT, z - iz, x + ix, yT, z + iz, x + lx, yT + hh, z + lz); } }
      if (pos.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0.5), 2)); g.computeVertexNormals(); P.add(g, K.planta(0x4c8a32), 0, 0, 0); }
    }
    const tipo = s.tipoArbusto, v1 = K.planta(0x2f6b2a), v2 = K.planta(0x3d7f35), v3 = K.planta(0x5c8f3e);
    const flT = () => K.textura('calathea', (g, w, h) => { g.fillStyle = '#2c6b3a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(210,235,215,0.8)'; g.lineWidth = 2; for (let k = 1; k < 9; k++) { g.beginPath(); g.moveTo(w / 2, h * k / 9); g.lineTo(w * 0.05, h * k / 9 - h * 0.08); g.moveTo(w / 2, h * k / 9); g.lineTo(w * 0.95, h * k / 9 - h * 0.08); g.stroke(); } g.fillStyle = 'rgba(220,240,220,0.9)'; g.fillRect(w / 2 - 1, 0, 2, h); }, 64, 64, { roughness: 0.7, side: T.DoubleSide });
    if (tipo === 'maranta') {
      /* [282ª] marantas (foto da quina do canteiro): talos (pecíolos) marrons finos e inclinados cobrindo toda a terra; folhas listradas de
         verde-escuro e verde-claro nas pontas de parte dos talos; folhas secas caídas sobre a terra. Tudo junta em poucas malhas. */
      const fl = K.textura('maranta282', (g, w, h) => { g.fillStyle = '#28553a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(205,232,205,0.92)'; g.lineWidth = 3; for (let k = 1; k < 12; k++) { const y = h * k / 12; g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w * 0.28, y - h * 0.04, w * 0.06, y - h * 0.1); g.moveTo(w / 2, y); g.quadraticCurveTo(w * 0.72, y - h * 0.04, w * 0.94, y - h * 0.1); g.stroke(); } g.fillStyle = 'rgba(230,245,225,0.95)'; g.fillRect(w / 2 - 1.5, 0, 3, h); }, 128, 128, { roughness: 0.6, side: T.DoubleSide });
      const talo = K.planta(0x6b4428), talo2 = K.planta(0x7a5232), seca = K.planta(0x8a6a44), nS = Math.min(900, Math.max(6, Math.round(ar * 70 * dens)));
      for (let i = 0; i < nS; i++) {
        const [x, z] = pontoDentro(poly, R, 0.03), a = R() * TAU, inc = 0.25 + R() * 0.55, L = 0.22 + R() * 0.4, r = 0.0022 + R() * 0.0014;
        const tx = x + Math.cos(a) * Math.sin(inc) * L, tz = z + Math.sin(a) * Math.sin(inc) * L, ty = yT + Math.cos(inc) * L;
        const g = new T.CylinderGeometry(r * 0.7, r, L, 4, 1, true); g.translate(0, L / 2, 0); g.rotateZ(-inc); g.rotateY(-a); P.add(g, i % 3 ? talo : talo2, x, yT, z);
        if (R() < 0.55) folha(P, T, tx, ty, tz, 0.13 + R() * 0.09, 0.06 + R() * 0.025, -a + Math.PI / 2, -0.35 - R() * 0.7, fl);
      }
      const nSeca = Math.min(160, Math.round(ar * 14 * dens)); for (let i = 0; i < nSeca; i++) { const [x, z] = pontoDentro(poly, R, 0.02); folha(P, T, x, yT + 0.004, z, 0.12 + R() * 0.08, 0.05, R() * TAU, -0.04 + R() * 0.08, seca); }
    } else {
      const nA = cl(Math.round(num(s.arbustos, 0)), 0, 40), mult = Math.max(0.2, dens);
      for (let i = 0; i < nA; i++) {
        const [x, z] = pontoDentro(poly, R, 0.12), hh = 0.35 + R() * 0.35;
        if (tipo === 'capim') { const n = Math.round(16 * mult); for (let k = 0; k < n; k++) { const a = R() * TAU, l = hh * (0.6 + R() * 0.5); folha(P, T, x, yT + 0.01, z, l, 0.025, a, -0.25 - R() * 0.7, k % 2 ? v2 : v3); } }
        else if (tipo === 'dracena') { const n = Math.round(12 * mult); for (let k = 0; k < n; k++) { const a = R() * TAU, l = hh * (0.7 + R() * 0.5), g = new T.ConeGeometry(0.018, l, 4); g.scale(1, 1, 0.25); g.translate(0, l / 2, 0); P.add(g, k % 2 ? v1 : v2, x, yT, z, { ry: a, rz: (R() - 0.5) * 0.5, rx: (R() - 0.5) * 0.5 }); } }
        else { const fl = flT(), n = Math.round(9 * mult); for (let k = 0; k < n; k++) { const a = k / Math.max(1, n) * TAU + R() * 0.5, rr = 0.04 + R() * 0.08, hy = hh * (0.55 + R() * 0.45), px = x + Math.cos(a) * rr, pz = z + Math.sin(a) * rr; P.tubo([[x, yT, z], [px, yT + hy, pz]], 0.003, K.planta(0x6b3b2a)); folha(P, T, px, yT + hy, pz, 0.16 + R() * 0.08, 0.07, -a + Math.PI / 2, -0.5 - R() * 0.6, fl); } }
      }
    }
    if (s.arvore && s.arvore !== 'nenhuma') {
      const so = Object.assign({}, s, { grama: false, arbustos: 0, tipoArbusto: 'folhagem' });
      try { RC._plantas255(P, c, so, poly, yT, R); } catch (e) { /* ignora */ }
    }
  }
  RC._plantas255 = RC._plantas255 || RC._plantas;   /* a árvore continua a da 255ª */
  RC._plantas = plantas282;                           /* "pedras individuais" também ganha densidade e marantas */
  Object.keys(RC.CANT_MODELOS).forEach((k) => { RC.CANT_MODELOS[k].build = construirCanteiro282; });

  /* painel: Pedras (caixa simples × individuais), densidade, marantas */
  const D = RC.DEF_CANT, pe0 = D.painelExtra, we0 = D.wireExtra;
  D.painelExtra = function (obj) {
    const s = cantCfg(obj, RC.modeloDe(obj, D)); let h = pe0.call(this, obj);
    const pedras = '<label class="map-panel-field" title="Caixa simples (padrão, leve): só as superfícies de fora, de dentro e o topo, com a textura das pedras — custo constante em qualquer tamanho. Pedras individuais: cada bloco é uma peça com relevo (pesado em canteiros grandes)."><span>Pedras</span><select id="ct-pedras"><option value="caixa"' + (s.pedras !== 'individuais' ? ' selected' : '') + '>Caixa simples com textura (leve)</option><option value="individuais"' + (s.pedras === 'individuais' ? ' selected' : '') + '>Pedras individuais (relevo, pesado)</option></select></label>';
    h = h.replace('<div class="map-panel-section-title">🪨 Blocos de pedra grês</div>', '<div class="map-panel-section-title">🪨 Blocos de pedra grês</div>' + pedras);
    h = h.replace(/(<select id="ct-tarb">[\s\S]*?)(<\/select>)/, (m0, a, b) => a + '<option value="maranta"' + (s.tipoArbusto === 'maranta' ? ' selected' : '') + '>Marantas (talos marrons inclinados, folhas listradas)</option>' + b);
    h = h.replace(/(<label class="map-panel-field"[^>]*><span>Plantas \(folhagens\/arbustos\)<\/span>[^<]*<input[^>]*><\/label>)/, (m0) => m0 + '<label class="map-panel-field" title="Quanto da vegetação: multiplica as touceiras/folhas, os tufos de grama e, nas marantas, os talos que cobrem a terra (100 % = padrão)."><span>Densidade da vegetação (%)</span><input type="number" step="any" id="ct-dens" min="0" max="400" value="' + num(s.densidade, 100) + '"></label>');
    return h;
  };
  D.wireExtra = function (panel, obj, ctx, salvar) {
    we0.call(this, panel, obj, ctx, salvar);
    const up = (p) => salvar({ canteiro: Object.assign({}, (((ctx && ctx._map && ctx._map.objects) || []).find((o) => o.id === obj.id) || obj).canteiro || {}, p) });
    const ped = panel.querySelector('#ct-pedras'); if (ped) ped.addEventListener('change', () => up({ pedras: ped.value }));
    const dn = panel.querySelector('#ct-dens'); if (dn) dn.addEventListener('change', () => { const v = parseFloat(String(dn.value).replace(',', '.')); if (Number.isFinite(v)) up({ densidade: cl(v, 0, 400) }); });
  };
  window.ODCanteiro282 = { construirCanteiro282, plantas282, texPedras, cascaPedras, desenharPedras, TONS };
})();
