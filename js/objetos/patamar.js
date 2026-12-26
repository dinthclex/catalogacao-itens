/* =====================================================================================================================
 * js/objetos/patamar.js — [282ª rodada, 23/10/2026] PATAMAR (objeto individual) para escadas e rampas.
 *
 * Pedido: "Apesar de a escada e a rampa ter como colocar patamar, deve ter um objeto patamar individual para poder colocar em escadas e rampas."
 * e "Deve ser possível colocar no patamar nenhum pilar ou a quantidade que se selecionar, podendo posicioná-los e definir a sua seção
 * transversal, altura (podendo ir até o chão ou não). Mesma sistemática dos 'Volumes' do pilar/viga, só que são pilares."
 *   • Laje de concreto Largura × Profundidade com o PISO na Altura do objeto (o nível do patamar); espessura configurável; embaixo: vão livre
 *     (laje sobre pilares) ou preenchido até o chão.
 *   • Pilares: lista (js/objetos/estrutura-itens.js) — nenhum ou quantos quiser, cada um com posição, seção (retangular/redonda), "vai até
 *     o chão" ou altura própria. Padrão: um em cada canto.
 *   • Piso: concreto liso, concreto lavado (granilha) ou granilite (placas claras/escuras configuráveis como no piso); guia de balizamento e
 *     guarda-corpo/corrimão opcionais em cada lado (tubo de seção constante), para fechar os lados livres quando encostado numa escada/rampa.
 *   • Dá para andar em cima no Ver em 3D (superfície = Altura) e passar por baixo do vão livre.
 * Convenções do ObjDet: frente = +z, base em y = 0, x = largura. JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.Itens282 || !window.ODRampaCanteiro) return;
  const OD = window.ObjDet, IT = window.Itens282, RC = window.ODRampaCanteiro;
  const num = (v, d) => (Number.isFinite(+v) && v !== '' && v != null ? +v : d);
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const cm = (m) => Math.round(m * 1000) / 10;
  const PAD = { espessura: 0.12, cheio: false, piso: 'liso', guia: false, guiaH: 0.08, guiaL: 0.12, lados: { frente: false, tras: false, esq: false, dir: false }, corrimao: 'guarda', corCorrimao: '#e8b81a', diam: 0.045, curva: 0.12 };
  const cfgModelo = (o) => { const d = OD.REG.patamar, m = d && (d.modelos[o && o.modelo] || d.modelos[d.padrao]); return (m && m.cfg) || {}; };
  const cfg = (o) => { const mc = cfgModelo(o), r = Object.assign({}, PAD, mc, (o && o.patamar282) || {}); r.lados = Object.assign({}, PAD.lados, mc.lados || {}, ((o && o.patamar282) || {}).lados || {}); return r; };
  function padraoPilares(W, D) { const b = 0.2, d = 0.2; return [[d / 2, b / 2], [d / 2, W - b / 2], [D - d / 2, b / 2], [D - d / 2, W - b / 2]].map(([u, x], i) => ({ id: 'pp' + i, nome: 'Pilar ' + (i + 1), on: true, u: +u.toFixed(4), x: +x.toFixed(4), b, d, ateChao: true, alt: 1, forma: 'ret' })); }
  /* [375ª] contorno livre (octógono, trapézio…) sem lista própria: um pilar perto de cada quina, sempre embaixo da laje */
  const pilaresDe = (o, s, W, D) => { if (Array.isArray(s.pilares)) return s.pilares; const P = window.PisoCustom; if (!(P && P.tem(o)) || !window.Faces375 || retangular(o)) return padraoPilares(W, D); const c = recuado(contornoDe(o, W, D), 0.16), passo = Math.max(1, Math.ceil(c.length / 8)); return c.filter((_, i) => i % passo === 0).map((p, i) => ({ id: 'pp' + i, nome: 'Pilar ' + (i + 1), on: true, u: +(p[1] + D / 2).toFixed(4), x: +(p[0] + W / 2).toFixed(4), b: 0.2, d: 0.2, ateChao: true, alt: 1, forma: 'ret' })); };

  /* ═════════ [375ª] contorno livre, lados e texturas ═════════
     Pedido: "Sobre o objeto Patamar, deve ser possível escolher a textura dos lados também. E deve ser possível escolher as texturas de cada um dos pilares,
     individualmente. Quando está marcado 'preenchido até o chão', deve ser um bloco/parede separada unida à laje, podendo-se escolher a sua textura e a
     altura também. A laje do patamar deve ter a sua própria textura e espessura." + "Organizar melhor a parte de 'Lados livres (guia e guarda-corpo)' e
     melhorar os cantos/curvas do guarda-corpo." + formas livres (vértices e recortes) como no Piso.
     CAUSA do que faltava: laje e enchimento eram UMA caixa só (uma textura, uma espessura), e o tubo dobrava com raio de 6 cm em cima de um montante na
     quina — a curva sumia dentro do poste. */
  const PCu = () => window.PisoCustom, T5 = () => window.Texturas375;
  const contornoDe = (o, W, D) => { const P = PCu(); return P && P.tem(o) ? o.pisoPoligono.contorno.map((p) => [p[0], p[1]]) : [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]]; };
  const furosDe = (o) => { const P = PCu(); return P && P.tem(o) ? (o.pisoPoligono.furos || []) : []; };
  const ORDEM = ['tras', 'dir', 'frente', 'esq'], NOMES = { tras: 'Trás (−y)', dir: 'Direita (+x)', frente: 'Frente (+y)', esq: 'Esquerda (−x)' };
  /** o que cada lado do contorno tem: [{ g: guia, c: guarda-corpo }] — patamares antigos (frente/trás/esq/dir + duas chaves gerais) valem para os 4 lados */
  function livresDe(o, s, n) {
    const v = s.livres375; if (v) return Array.from({ length: n }, (_, i) => ({ g: !!(v[i] && v[i].g), c: !!(v[i] && v[i].c) }));
    return Array.from({ length: n }, (_, i) => { const on = n === 4 && !!s.lados[ORDEM[i]]; return { g: on && !!s.guia, c: on && s.corrimao !== 'nenhum' }; });
  }
  const nomeLado = (o, i, n) => { const F = window.Faces375; if (n === 4 && !(PCu() && PCu().tem(o) && !retangular(o))) return NOMES[ORDEM[i]]; const M = medidas(o), A = F ? F.arestas(contornoDe(o, M.W, M.D), {})[i] : null; return 'Lado ' + (i + 1) + (A ? ' — ' + String(Math.round(A.L * 100) / 100).replace('.', ',') + ' m' : ''); };
  const retangular = (o) => { const c = o.pisoPoligono.contorno, M = medidas(o); return c.length === 4 && [[-1, -1], [1, -1], [1, 1], [-1, 1]].every((q, i) => Math.abs(c[i][0] - q[0] * M.W / 2) < 1e-3 && Math.abs(c[i][1] - q[1] * M.D / 2) < 1e-3); };
  /** contorno recuado de e para dentro (quinas em meia-esquadria) */
  function recuado(cont, e) { const F = window.Faces375, A = F.arestas(cont, {}), n = A.length; return cont.map((p, i) => { const a = A[(i + n - 1) % n].n, b = A[i].n, k = 1 + a[0] * b[0] + a[1] * b[1]; const q = k < 0.15 ? 1 : 1 / k; return [p[0] - (a[0] + b[0]) * e * q, p[1] - (a[1] + b[1]) * e * q]; }); }
  /** sólido vertical com o contorno (e recortes), de y0 a y1; devolve as faces separadas { topo, fundo, lado } em metros */
  function solido(T, cont, furos, y0, y1, f375) {
    const P = PCu(), fs = P && P.faces ? P.faces(cont, furos) : [{ outer: cont, holes: [] }], shs = [];
    fs.forEach((f) => { if (!f.outer || f.outer.length < 3) return; const arr = (r, h) => { const q = r.map((v) => new T.Vector2(v[0], v[1])); return T.ShapeUtils.isClockWise(q) === h ? q : q.reverse(); }; const sh = new T.Shape(arr(f.outer, false)); f.holes.forEach((h) => { if (h.length > 2) sh.holes.push(new T.Path(arr(h, true))); }); shs.push(sh); });
    if (!shs.length) return {}; const h = Math.max(0.001, y1 - y0); let g = new T.ExtrudeGeometry(shs, { depth: h, bevelEnabled: false }); g.rotateX(Math.PI / 2); g.translate(0, h, 0); if (g.index) g = g.toNonIndexed(); g.clearGroups();
    if (f375 && window.Faces375) { const fn = Faces375.deformadorLaje(cont, h, f375), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = fn(p.getX(i), p.getY(i), p.getZ(i)); if (q) p.setXYZ(i, q[0], q[1], q[2]); } }
    g.translate(0, y0, 0); g.computeVertexNormals(); return RC.separarFaces(T, g, true);
  }
  function construir(P, c) {
    const { K, T, W, H, D, obj } = c, s = cfg(obj), t = cl(num(s.espessura, 0.12), 0.03, Math.max(0.03, H)), conc = RC.texConcreto(K, 'liso', '#9c9d98', false), gran = RC.texConcreto(K, 'granilha', '#8f908b', true);
    /* [356ª] "deve ser possível colocar qualquer textura, assim como o objeto Piso e o objeto Escada [...] Deve ser possível deixar a textura que
       já vem, por padrão, no objeto Escada." — além de concreto liso/lavado e granilite: qualquer desenho da lista do Piso (o mesmo material do
       Piso, em metros) e "Como a Escada" (a cor lisa da escada, #8a92a3 ou a Cor do patamar). [375ª] + texturas da Parede e da Biblioteca. */
    const eng = window.View3D && View3D._engine, X = T5(), txs = s.tex375 || {};
    const mat = (k, pad) => { if (!k || !X || !eng) return pad; if (k === 'liso') return conc; if (k === 'granilha') return gran; return X.material(eng, k) || pad; };
    const marca = (m) => { const q = m && m.clone ? m.clone() : m; try { q.userData = Object.assign({}, m.userData, { f362: 1 }); } catch (e) { /* ignora */ } return q; };   /* [362ª] a laje e o bloco aceitam material por face (js/rampa-patamar-362.js); os pilares e a guia têm os seus */
    let topo = s.piso === 'granilha' ? gran : conc;
    if (s.piso === 'escada') topo = new T.MeshLambertMaterial({ color: new T.Color(typeof obj.cor === 'string' && /^#[0-9a-f]{6}$/i.test(obj.cor) ? obj.cor : '#8a92a3') });
    const base = topo; let mPiso = null; const PC = PCu();
    if (PC && PC.PADROES && PC.PADROES[s.piso] && s.piso !== 'granilite' && s.piso !== 'nenhum') mPiso = mat('piso:' + s.piso, null); else if (/^par:/.test(s.piso) || (X && window.BibliotecaMateriais && BibliotecaMateriais.MAT[s.piso])) mPiso = mat(s.piso, null);
    let bruta = false;
    if (s.piso === 'granilite' && window.PisosReferencia && PisosReferencia.desenharGranilite) {
      const cfgG = PisosReferencia.cfgDe ? PisosReferencia.cfgDe(obj, 'granilite') : null, k = Math.min(2048 / Math.max(W, D), 180); bruta = true;
      mPiso = K.textura('patamar282_gr_' + W.toFixed(2) + 'x' + D.toFixed(2) + JSON.stringify(cfgG || {}).replace(/[^\w.#-]/g, ''), (g, w, h) => { try { g.drawImage(PisosReferencia.desenharGranilite(W, D, cfgG), 0, 0, w, h); } catch (e) { g.fillStyle = '#d6d0c3'; g.fillRect(0, 0, w, h); } }, Math.max(32, Math.round(W * k)), Math.max(32, Math.round(D * k)), { roughness: 0.32 });
    }
    const cont = contornoDe(obj, W, D), furos = furosDe(obj), n = cont.length, yl = Math.max(0, H - t);
    const porLado = (gs, mT, mF, mL, cru) => { if (gs.topo) { if (cru) { const p = gs.topo.attributes.position, u = gs.topo.attributes.uv; for (let i = 0; i < p.count; i++) u.setXY(i, p.getX(i) / W + 0.5, 0.5 - p.getZ(i) / D); } P.add(gs.topo, marca(mT), 0, 0, 0); } if (gs.fundo) P.add(gs.fundo, marca(mF), 0, 0, 0); if (gs.lado) P.add(gs.lado, marca(mL), 0, 0, 0); };
    /* laje: textura e espessura próprias */
    porLado(solido(T, cont, furos, yl, H, obj.faces375), mPiso || topo, mat(txs.fundo, base), mat(txs.lados, base), bruta);
    /* bloco embaixo da laje, unido a ela */
    const altB = s.cheio ? cl(s.blocoAlt == null || s.blocoAlt === '' ? yl : num(s.blocoAlt, yl), 0, yl) : 0, yb0 = yl - altB, mB = mat(txs.bloco, base);
    if (altB > 0.002) { const g = solido(T, cont, furos, yb0, yl); delete g.topo; porLado(g, mB, mB, mB); }
    /* guia de balizamento: um trecho por lado marcado, com as quinas em meia-esquadria onde os dois lados têm guia */
    const L = livresDe(obj, s, n), gH = cl(num(s.guiaH, 0.08), 0.03, 0.3), gL = cl(num(s.guiaL, 0.12), 0.04, 0.4), F = window.Faces375, A = F ? F.arestas(cont, {}) : [], dentro = recuado(cont, gL), mG = mat(txs.guia, conc);
    A.forEach((a, i) => {
      if (!L[i].g) return; const j = (i + 1) % n, ant = L[(i + n - 1) % n].g, prox = L[j].g, q = [a.a, a.b, prox ? dentro[j] : [a.b[0] - a.n[0] * gL, a.b[1] - a.n[1] * gL], ant ? dentro[i] : [a.a[0] - a.n[0] * gL, a.a[1] - a.n[1] * gL]];
      const gs = solido(T, q, [], H, H + gH); if (gs.topo) P.add(gs.topo, mG, 0, 0, 0); if (gs.lado) P.add(gs.lado, mG, 0, 0, 0);
    });
    /* guarda-corpo / corrimão: o tubo de cima sobe do piso, corre pelos lados e desce na outra ponta numa peça só, com curva de verdade nas quinas; os
       montantes ficam antes e depois da curva (nunca em cima dela) */
    if (s.corrimao !== 'nenhum' && L.some((x) => x.c)) {
      const r = cl(num(s.diam, 0.045), 0.02, 0.08) / 2, met = K.pintado(s.corCorrimao || '#e8b81a'), R = cl(num(s.curva, 0.12), r * 2, 0.5), alts = s.corrimao === 'simples' ? [0.92] : s.corrimao === 'duplo' ? [0.7, 0.92] : [0.7, 0.92, 1.05], top = alts[alts.length - 1];
      const e = L.some((x, i) => x.c && L[i].g) ? gL / 2 : Math.max(0.05, r + 0.02), pt = recuado(cont, e), todos = L.every((x) => x.c), trechos = [];
      if (todos) trechos.push({ i0: 0, q: n, fecha: true }); else for (let i = 0; i < n; i++) if (L[i].c && !L[(i + n - 1) % n].c) { let q = 1; while (L[(i + q) % n].c) q++; trechos.push({ i0: i, q }); }
      const chao = (i) => H + (L[i].g ? gH : 0);
      trechos.forEach((tr) => {
        const pts = []; for (let k = 0; k <= tr.q; k++) pts.push(pt[(tr.i0 + k) % n].slice());
        if (!tr.fecha) { /* pontas: o tubo termina no fim do lado, recuado do raio do tubo */ const A0 = A[tr.i0], A1 = A[(tr.i0 + tr.q - 1) % n], u0 = [(A0.b[0] - A0.a[0]) / A0.L, (A0.b[1] - A0.a[1]) / A0.L], u1 = [(A1.b[0] - A1.a[0]) / A1.L, (A1.b[1] - A1.a[1]) / A1.L]; pts[0] = [A0.a[0] - A0.n[0] * e + u0[0] * (r + 0.02), A0.a[1] - A0.n[1] * e + u0[1] * (r + 0.02)]; pts[pts.length - 1] = [A1.b[0] - A1.n[0] * e - u1[0] * (r + 0.02), A1.b[1] - A1.n[1] * e - u1[1] * (r + 0.02)]; }
        const meio = [(pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2], volta = tr.fecha ? [meio].concat(pts.slice(1, -1), [pts[0]], [meio]) : null;
        alts.forEach((ha, ai) => {
          const y = H + ha; if (tr.fecha) { P.tuboDobrado(volta.map((p) => [p[0], y, p[1]]), r, met, { seg: 12, raio: R }); return; }
          const lin = pts.map((p) => [p[0], y, p[1]]);
          if (ai === alts.length - 1) { const a = pts[0], b = pts[pts.length - 1]; P.tuboDobrado([[a[0], chao(tr.i0), a[1]]].concat(lin, [[b[0], chao((tr.i0 + tr.q - 1) % n), b[1]]]), r, met, { seg: 12, raio: R }); } else P.tuboDobrado(lin, r, met, { seg: 12, raio: R });
        });
        for (let k = 0; k < tr.q; k++) {
          const a = pts[k], b = pts[k + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), ci = tr.fecha || k > 0, cf = tr.fecha || k < tr.q - 1, m0 = ci ? R + 0.05 : 0, m1 = cf ? R + 0.05 : 0, util = l - m0 - m1; if (l < 0.05) continue;
          const us = []; if (util < 0.1) { if (ci && cf) us.push(l / 2); } else { const q = Math.max(1, Math.ceil(util / 1.4)); for (let z = 0; z <= q; z++) { if ((z === 0 && !ci) || (z === q && !cf)) continue; us.push(m0 + util * z / q); } }
          const y0 = chao((tr.i0 + k) % n); us.forEach((u) => { const f = u / l; P.cil(r * 0.9, r * 0.9, H + top - y0, a[0] + (b[0] - a[0]) * f, (y0 + H + top) / 2, a[1] + (b[1] - a[1]) * f, met, { seg: 10 }); P.cil(r * 1.9, r * 1.9, 0.008, a[0] + (b[0] - a[0]) * f, y0 + 0.004, a[1] + (b[1] - a[1]) * f, met, { seg: 14 }); });
        }
        if (!tr.fecha) [0, pts.length - 1].forEach((k) => P.cil(r * 1.9, r * 1.9, 0.008, pts[k][0], chao(k ? (tr.i0 + tr.q - 1) % n : tr.i0) + 0.004, pts[k][1], met, { seg: 14 }));
      });
    }
    /* pilares (lista): cada um com a sua textura; com bloco que não chega ao chão, eles o sustentam */
    const y1p = s.cheio ? yb0 : yl;
    if (y1p > 0.02) pilaresDe(obj, s, W, D).forEach((p) => {
      if (p.on === false) return; const b = cl(num(p.b, 0.2), 0.03, W), d = cl(num(p.d, 0.2), 0.03, D), yb = p.ateChao === false ? Math.max(0, y1p - Math.max(0.02, num(p.alt, 1))) : 0; if (y1p - yb < 0.02) return;
      const x = -W / 2 + num(p.x, b / 2), z = -D / 2 + num(p.u, d / 2), mP = mat(p.tex, conc);
      let g = p.forma === 'circ' ? new T.CylinderGeometry(b / 2, b / 2, y1p - yb, 24) : new T.BoxGeometry(b, y1p - yb, d); if (p.forma === 'circ') g.scale(1, 1, d / b);
      if (X && X.emMetros(p.tex)) { if (p.forma === 'circ') { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * Math.PI * (b + d) / 2, u.getY(i) * (y1p - yb)); } else g = X.uv(T, g.toNonIndexed()); }
      P.add(g, mP, x, (y1p + yb) / 2, z);
    });
  }
  const sel = RC.sel, campo = RC.campo, chk = RC.chk;
  function cfgLista(o, s, W, D) {
    const r4 = (v) => +(+v).toFixed(4);
    return { id: 'pat282-pil', pref: 'patpl', titulo: '🏛️ Pilares', rotNovo: 'Pilar', lista: pilaresDe(o, s, W, D), dica: 'Nenhum ou quantos quiser. Posição pelo centro: X a partir da borda −x (esquerda no 2D sem giro), Y a partir da borda −y (de cima no 2D).',
      campos: [{ f: 'x', rot: 'X (cm)' }, { f: 'u', rot: 'Y (cm)' }, { f: 'b', rot: 'Seção — largura (cm)', minV: 0.03 }, { f: 'd', rot: 'Seção — profundidade (cm)', minV: 0.03 }, { f: 'forma', rot: 'Seção', tipo: 'sel', ops: [['ret', 'Retangular'], ['circ', 'Redonda (Ø = largura)']] },
        { f: 'ateChao', rot: 'Vai até o chão', tipo: 'chk', tit: 'Desmarcado: o pilar desce só a Altura abaixo da laje' }, { f: 'alt', rot: 'Altura (cm)', minV: 0.02, se: (it) => it.ateChao === false },
        { f: 'tex', rot: 'Textura', tipo: 'sel', ops: [['', 'Concreto liso']].concat(T5() ? T5().grupos().reduce((l, g) => l.concat(g[1].map((x) => [x[0], x[1] + ' (' + g[0] + ')'])), []) : []) }],
      snaps: [{ rot: '⇤', tit: 'Borda −x', f: 'x', v: (it) => r4(num(it.b, 0.2) / 2) }, { rot: '◎', tit: 'Centro em x', f: 'x', v: () => r4(W / 2) }, { rot: '⇥', tit: 'Borda +x', f: 'x', v: (it) => r4(W - num(it.b, 0.2) / 2) },
        { rot: '⤒', tit: 'Borda −y', f: 'u', v: (it) => r4(num(it.d, 0.2) / 2) }, { rot: '↕', tit: 'Centro em y', f: 'u', v: () => r4(D / 2) }, { rot: '⤓', tit: 'Borda +y', f: 'u', v: (it) => r4(D - num(it.d, 0.2) / 2) }],
      novo: (lst) => { const u = lst[lst.length - 1] || { x: 0.1, u: 0.1, b: 0.2, d: 0.2, ateChao: true, alt: 1, forma: 'ret' }; return Object.assign({}, u, { id: IT.uid('pp'), nome: 'Pilar ' + (lst.length + 1), on: true, x: r4(Math.min(W - num(u.b, 0.2) / 2, num(u.x, 0) + 0.5)) }); } };
  }
  const medidas = (o) => { const d = OD.REG.patamar, m = d.modelos[o.modelo] || d.modelos[d.padrao]; return { W: num(o.largura, m.w), D: num(o.profundidade, m.d), H: num(o.altura, m.h) }; };
  OD.registrar('patamar', { rotulo: 'Patamar (escadas e rampas)', padrao: 'laje', semEmpilhar: true, naoApoio: false, icone: '⬛', modelos: {
    laje: { rotulo: 'Patamar de concreto sobre pilares — 1,20 × 1,20 m, piso a 0,90 m', info: 'Laje de 12 cm com um pilar em cada canto (lista editável)', w: 1.2, d: 1.2, h: 0.9, build: construir },
    largo: { rotulo: 'Patamar largo de escada em U — 2,70 × 1,30 m, piso a 1,44 m', w: 2.7, d: 1.3, h: 1.44, build: construir },
    rampa: { rotulo: 'Patamar de rampa (NBR 9050: 1,50 × 1,50 m), piso a 0,80 m, guarda-corpo em dois lados', w: 1.5, d: 1.5, h: 0.8, cfg: { guia: true, lados: { frente: true, dir: true } }, build: construir },
    macico: { rotulo: 'Patamar maciço (preenchido até o chão) — 1,20 × 1,20 m, piso a 0,54 m', w: 1.2, d: 1.2, h: 0.54, cfg: { cheio: true }, build: construir },
  },
  painelExtra(o) {
    const s = cfg(o), M = medidas(o), PR = window.PisosReferencia, X = T5(), txs = s.tex375 || {}, n = contornoDe(o, M.W, M.D).length, L = livresDe(o, s, n), vg = (v) => String(cm(v)).replace('.', ',');
    const yl = Math.max(0, M.H - num(s.espessura, 0.12)), alt = s.blocoAlt == null || s.blocoAlt === '' ? yl : cl(num(s.blocoAlt, yl), 0, yl);
    const tex = (id, rot, v, vazio, tit) => '<label class="map-panel-field" title="' + (tit || '') + '"><span>' + rot + '</span><select id="' + id + '">' + (X ? X.opcoes(v || '', vazio) : '<option value="">' + vazio + '</option>') + '</select></label>';
    const PISO = [['escada', 'Como a Escada (o padrão dela: cor lisa)'], ['liso', 'Concreto liso'], ['granilha', 'Concreto lavado (granilha)'], ['granilite', 'Granilite do corredor (placas claras e escuras, 125 / 125 / 250 / 250 cm)']].concat(window.PisoCustom && PisoCustom.PADROES ? Object.keys(PisoCustom.PADROES).filter((k) => k !== 'nenhum' && k !== 'granilite').map((k) => [k, PisoCustom.PADROES[k] + ' (do Piso)']) : []).concat(X ? X.grupos().slice(1).reduce((l, g) => l.concat(g[1].map((x) => [x[0], x[1] + ' (' + g[0] + ')'])), []) : []);
    return '<div class="map-panel-section pat282"><div class="map-panel-section-title">⬛ Laje do patamar</div>'
      + '<div style="font-size:11px;opacity:.8">A Altura do objeto é o nível do piso do patamar (' + vg(M.H) + ' cm). Encoste-o no fim de um lance de escada ou de rampa.</div>'
      + campo('Espessura da laje (cm)', 'pt-esp', cm(num(s.espessura, 0.12)), ' min="3" max="100" step="0.5"', '')
      + sel('pt-piso', 'Piso (em cima)', PISO, s.piso, 'Os mesmos desenhos do Piso, da Escada, da Parede e da Biblioteca de materiais')
      + (s.piso === 'granilite' && PR && PR.painelHtml ? PR.painelHtml(o, 'granilite') : '')
      + tex('pt-tx-lados', 'Lados da laje', txs.lados, 'Como o piso (concreto)', 'Textura das faces laterais da laje. Um lado de cada vez: 🎨 Faces, mais abaixo.') + tex('pt-tx-fundo', 'Fundo da laje', txs.fundo, 'Como o piso (concreto)', '') + '</div>'
      + '<div class="map-panel-section"><div class="map-panel-section-title">🧱 Embaixo da laje</div>'
      + sel('pt-cheio', 'Embaixo', [['vao', 'Vão livre (laje sobre pilares)'], ['cheio', 'Bloco unido à laje']], s.cheio ? 'cheio' : 'vao', '')
      + (s.cheio ? campo('Altura do bloco (cm)', 'pt-blo', cm(alt), ' min="0" max="' + cm(yl) + '" step="0.5"', 'Medida da laje para baixo. No máximo, vai até o chão (' + vg(yl) + ' cm); menor que isso, os pilares sustentam o bloco.') + tex('pt-tx-bloco', 'Textura do bloco', txs.bloco, 'Como a laje (concreto)', '') + '<div style="font-size:11px;opacity:.8">' + (alt >= yl - 1e-4 ? 'O bloco vai até o chão (' + vg(yl) + ' cm).' : 'Do bloco ao chão ficam ' + vg(yl - alt) + ' cm livres.') + '</div>' : '') + '</div>'
      + '<div class="map-panel-section"><div class="map-panel-section-title">🦯 Lados livres</div><table class="pt-livres" style="width:100%;font-size:12px;border-collapse:collapse"><tr style="opacity:.75"><th style="text-align:left;font-weight:600">Lado</th><th style="font-weight:600" title="Meio-fio baixo na borda">Guia</th><th style="font-weight:600">Guarda-corpo</th></tr>'
      + L.map((x, i) => '<tr><td>' + nomeLado(o, i, n) + '</td><td style="text-align:center"><input type="checkbox" data-ptl="' + i + '" data-k="g" style="width:auto"' + (x.g ? ' checked' : '') + '></td><td style="text-align:center"><input type="checkbox" data-ptl="' + i + '" data-k="c" style="width:auto"' + (x.c ? ' checked' : '') + '></td></tr>').join('')
      + '<tr><td style="opacity:.75">Todos</td><td style="text-align:center"><input type="checkbox" data-ptl="t" data-k="g" style="width:auto"' + (L.every((x) => x.g) ? ' checked' : '') + '></td><td style="text-align:center"><input type="checkbox" data-ptl="t" data-k="c" style="width:auto"' + (L.every((x) => x.c) ? ' checked' : '') + '></td></tr></table>'
      + (L.some((x) => x.c) ? sel('pt-cor', 'Guarda-corpo', [['guarda', '1,05 m + corrimãos 0,70 e 0,92 m'], ['duplo', 'Corrimão duplo 0,70 e 0,92 m'], ['simples', 'Corrimão 0,92 m']], s.corrimao === 'nenhum' ? 'guarda' : s.corrimao, '') + campo('Diâmetro do tubo (cm)', 'pt-diam', cm(num(s.diam, 0.045)), ' min="2" max="8" step="0.1"', 'NBR 9050: 3,0 a 4,5 cm') + campo('Raio das curvas (cm)', 'pt-curva', cm(num(s.curva, 0.12)), ' min="4" max="50" step="1"', 'Curva do tubo nas quinas e nas pontas') + RC.cor('pt-cc', 'Cor do tubo', s.corCorrimao || '#e8b81a') : '')
      + (L.some((x) => x.g) ? campo('Guia — altura (cm)', 'pt-gh', cm(num(s.guiaH, 0.08)), ' min="3" max="30" step="0.5"', '') + campo('Guia — largura (cm)', 'pt-gl', cm(num(s.guiaL, 0.12)), ' min="4" max="40" step="0.5"', '') + tex('pt-tx-guia', 'Textura da guia', txs.guia, 'Concreto liso', '') : '') + '</div>'
      + (s.cheio && alt >= yl - 0.02 ? '' : '<div class="map-panel-section">' + IT.secao(cfgLista(o, s, M.W, M.D)) + '</div>');
  },
  wireExtra(panel, obj, ctx, salvar) {
    const vivo = () => (((ctx && ctx._map && ctx._map.objects) || []).find((o) => o.id === obj.id)) || obj, up = (p, re) => { salvar({ patamar282: Object.assign({}, vivo().patamar282 || {}, p) }); if (re) RC.reabrir(panel, obj, ctx); };
    RC.ligar(panel, 'pt-esp', (v) => up({ espessura: cl(v / 100, 0.03, 1) })); RC.ligar(panel, 'pt-cheio', (v) => up({ cheio: v === 'cheio' }, true), 'txt'); RC.ligar(panel, 'pt-piso', (v) => up({ piso: v }, true), 'txt');
    RC.ligar(panel, 'pt-blo', (v) => { const M = medidas(vivo()), yl = Math.max(0, M.H - num(cfg(vivo()).espessura, 0.12)); up({ blocoAlt: v / 100 >= yl - 1e-4 ? null : cl(v / 100, 0, yl) }, true); });
    ['lados', 'fundo', 'bloco', 'guia'].forEach((k) => RC.ligar(panel, 'pt-tx-' + k, (v) => { const t = Object.assign({}, (vivo().patamar282 || {}).tex375 || {}); if (v) t[k] = v; else delete t[k]; up({ tex375: t }); }, 'txt'));
    if (panel._ptl375) panel.removeEventListener('change', panel._ptl375);
    panel._ptl375 = (ev) => { const el = ev.target; if (!el || !el.matches || !el.matches('[data-ptl]')) return; const o = vivo(), M = medidas(o), n = contornoDe(o, M.W, M.D).length, s = cfg(o), L = livresDe(o, s, n), k = el.dataset.k; (el.dataset.ptl === 't' ? L : [L[+el.dataset.ptl]]).forEach((x) => { if (x) x[k] = el.checked; }); const m = {}; L.forEach((x, i) => { if (x.g || x.c) m[i] = x; }); up(Object.assign({ livres375: m }, s.corrimao === 'nenhum' && L.some((x) => x.c) ? { corrimao: 'guarda' } : {}), true); }; panel.addEventListener('change', panel._ptl375);
    RC.ligar(panel, 'pt-gh', (v) => up({ guiaH: cl(v / 100, 0.03, 0.3) })); RC.ligar(panel, 'pt-gl', (v) => up({ guiaL: cl(v / 100, 0.04, 0.4) })); RC.ligar(panel, 'pt-diam', (v) => up({ diam: cl(v / 100, 0.02, 0.08) })); RC.ligar(panel, 'pt-curva', (v) => up({ curva: cl(v / 100, 0.04, 0.5) }));
    RC.ligar(panel, 'pt-cor', (v) => up({ corrimao: v }), 'txt'); RC.ligar(panel, 'pt-cc', (v) => up({ corCorrimao: v }), 'txt');
    if (window.PisosReferencia && PisosReferencia.ligarPainel && panel.querySelector('.pat282 #obj-pisoref-wrap')) PisosReferencia.ligarPainel(panel, vivo(), salvar);
    const M = medidas(vivo()), c = cfgLista(vivo(), cfg(vivo()), M.W, M.D); c.gravar = (lista) => up({ pilares: lista }); c.redesenhar = () => RC.reabrir(panel, obj, ctx); IT.ligar(panel, c);
  } });
  if (window.InfraTipos && InfraTipos.registrar && !(InfraTipos.tipos && InfraTipos.tipos.patamar)) InfraTipos.registrar('patamar', { rotulo: 'Patamar (escadas e rampas)', categoria: 'estrutura', especial: false, perfil: { w: 1.2, d: 1.2, h: 0.9, y0: 0, color: 0x9c9d98 }, icone: '<rect x="3" y="9" width="18" height="5"/><path d="M5 14v6M19 14v6"/>', build: () => true });
  if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('patamar', 'estrutura');
  OD.registrar('patamar', OD.REG.patamar);   /* de novo depois do InfraTipos (mesmo padrão da rampa/canteiro) */
  /* superfície para andar (topo = Altura) */
  if (RC.SUPERFICIE) RC.SUPERFICIE.patamar = (o, lx, lz) => { const M = medidas(o); if (Math.abs(lx) > M.W / 2 + 1e-6 || Math.abs(lz) > M.D / 2 + 1e-6) return null; if (PCu() && PCu().tem(o) && (!RC.dentroPol(contornoDe(o), lx, lz) || furosDe(o).some((f) => RC.dentroPol(f, lx, lz)))) return null; return M.H; };   /* [375ª] contorno livre e recortes */
  /* 2D: contorno e pilares tracejados */
  if (window.ObjectTypes) { const t = ObjectTypes.get('patamar') || {}; t.matchesDraw2D = (o) => o.tipo === 'patamar'; t.draw2D = (renderer, ctx, o, box, sc, sw) => {
    const M = medidas(o), s = cfg(o), kx = box.w / M.W, kz = box.h / M.D; ctx.save(); ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = Math.max(1, sw * 0.7);
    const fs = Math.max(7, Math.min(12, Math.min(box.w, box.h) * 0.16)); ctx.font = fs + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(0,0,0,0.6)'; if (box.w > fs * 5) ctx.fillText('patamar ' + cm(M.H) + ' cm', 0, 0);
    if (!s.cheio) { ctx.setLineDash([3, 2]); pilaresDe(o, s, M.W, M.D).forEach((p) => { if (p.on === false) return; const b = num(p.b, 0.2), d = num(p.d, 0.2), x = -M.W / 2 + num(p.x, 0), z = -M.D / 2 + num(p.u, 0); ctx.strokeRect((x - b / 2) * kx, (z - d / 2) * kz, b * kx, d * kz); }); }
    ctx.restore(); }; }
  window.Patamar282 = { cfg, construir, padraoPilares, medidas, contornoDe, livresDe };
})();
