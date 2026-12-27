/* [363ª lote E] Kit de pias, cubas, torneiras, água e tubos ocos — usado pelas pias de cozinha (od-copa-clima.js), pelo tanque, pela pia do
 * laboratório (lab-moveis-357.js) e pelas peças do banheiro (BathroomSanitarySystem.js: lavatório PCD e bancada com cubas).
 *
 * Pedidos (363ª): "deve ter uma cuba com 'ralo' de verdade", "Deve ser possível abrir e fechar a torneira com água", "Deve ter uma abertura
 * atrás, no compensado da pia, para o cano corrugado", "o cano deve ser oco por dentro, tendo uma espessura definida para os tubos",
 * "Nenhuma peça deve ficar voando, inclusive a torneira", "A cuba da pia tem quinas arredondadas".
 *
 * O que há aqui:
 *  - cubaRet(): cuba de inox (ou louça) com cantos arredondados na planta E no fundo (raio de dobra), parede com espessura (superfície de
 *    dentro + de fora) e FURO de verdade no fundo; válvula com flange, grelha vazada e corpo oco escuro.
 *  - cubaOval(): cuba oval (louça) por revolução, também com espessura e furo.
 *  - tuboOco(): tubo com parede (raio de fora e de dentro) e anéis nas pontas — PVC, sifões, conexões.
 *  - sanfonado(): sifão sanfonado oco (anéis da sanfona) — só a casca, com o lado de dentro visível nas pontas.
 *  - torneira(): torneiras de mesa (gourmet, bica alta, curta) e de parede (tanque, com rosca à vista), com a ALAVANCA como parte móvel
 *    (userData.odMovel, chave 'torneira' ou 'torneira:N') presa ao corpo — E ou duplo clique abre/fecha.
 *  - agua(): malhas da água (jato, respingo, lâmina no fundo, redemoinho no ralo, descida pela válvula e o filete dentro do cano), invisíveis
 *    com a torneira fechada; ligar(g) liga cada torneira à sua água e anima a cada quadro (EnvironmentTimeSystem.porQuadro).
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2;

  // ─────────────────────────── utilidades de geometria ───────────────────────────
  /** Inverte a face (ordem dos vértices e normais) de uma geometria indexada ou não. */
  function inverter(g) {
    if (g.index) { const a = g.index.array; for (let i = 0; i + 2 < a.length; i += 3) { const t = a[i + 1]; a[i + 1] = a[i + 2]; a[i + 2] = t; } g.index.needsUpdate = true; }
    else { const P = g.attributes; Object.keys(P).forEach((k) => { const at = P[k], n = at.itemSize, arr = at.array; for (let i = 0; i + 2 < at.count; i += 3) for (let j = 0; j < n; j++) { const t = arr[(i + 1) * n + j]; arr[(i + 1) * n + j] = arr[(i + 2) * n + j]; arr[(i + 2) * n + j] = t; } at.needsUpdate = true; }); }
    const nn = g.attributes.normal; if (nn) { for (let i = 0; i < nn.array.length; i++) nn.array[i] = -nn.array[i]; nn.needsUpdate = true; }
    return g;
  }
  /** Garante que a face do primeiro triângulo aponte para `esperado` (Vector3); senão inverte a geometria toda. */
  function orientar(T, g, esperado) {
    const p = g.attributes.position, ix = g.index ? g.index.array : null, i0 = ix ? ix[0] : 0, i1 = ix ? ix[1] : 1, i2 = ix ? ix[2] : 2;
    const a = new T.Vector3().fromBufferAttribute(p, i0), b = new T.Vector3().fromBufferAttribute(p, i1), c = new T.Vector3().fromBufferAttribute(p, i2);
    const n = b.sub(a).cross(c.sub(a)); if (n.lengthSq() < 1e-20) return g;
    if (n.dot(esperado) < 0) inverter(g);
    return g;
  }
  /** Junta várias geometrias (já posicionadas) numa só (posição, normal, uv). */
  function juntar(T, geos) { const I = new T.Matrix4(); return window.ObjDet && ObjDet.juntar ? ObjDet.juntar(T, geos.filter(Boolean).map((geo) => ({ geo, m: I }))) : geos[0]; }
  /** Anel (arruela plana) de r0 a r1 no ponto p, de frente para dir. */
  function anel(T, p, dir, r0, r1, seg) {
    const g = new T.RingGeometry(r0, r1, seg || 16, 1); const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), dir.clone().normalize());
    g.applyQuaternion(q); g.translate(p.x, p.y, p.z); return g;
  }
  function curvaDe(T, pts, curvo) {
    const V = pts.map((p) => new T.Vector3(p[0], p[1], p[2]));
    if (curvo) return new T.CatmullRomCurve3(V, false, 'centripetal');
    const c = new T.CurvePath(); for (let i = 0; i < V.length - 1; i++) c.add(new T.LineCurve3(V[i], V[i + 1])); return c;
  }
  /** Tubo OCO: casca de fora (rExt), casca de dentro (rInt, virada para dentro) e as duas bordas (anéis) — "o cano deve ser oco por dentro,
   *  tendo uma espessura definida". opc: { curvo, seg, radial, fundo (fecha a ponta final) } */
  function tuboOco(T, pts, rExt, rInt, opc) {
    opc = opc || {}; const cv = pts && pts.getPointAt ? pts : curvaDe(T, pts, opc.curvo), L = cv.getLength(), nT = opc.seg || Math.max(4, Math.min(64, Math.round(L / 0.02) + (pts.length - 1) * 2)), nR = opc.radial || 14;
    const fora = new T.TubeGeometry(cv, nT, rExt, nR, false), dentro = inverter(new T.TubeGeometry(cv, nT, rInt, nR, false));
    const p0 = cv.getPointAt(0), p1 = cv.getPointAt(1), t0 = cv.getTangentAt(0), t1 = cv.getTangentAt(1);
    const a0 = anel(T, p0, t0.clone().negate(), rInt, rExt, nR), a1 = opc.fundo ? new T.CircleGeometry(rExt, nR) : anel(T, p1, t1, rInt, rExt, nR);
    if (opc.fundo) { a1.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), t1)); a1.translate(p1.x, p1.y, p1.z); }
    return juntar(T, [fora, dentro, a0, a1]);
  }
  /** Sifão sanfonado: casca com as ondas da sanfona (oco; vê-se o lado de dentro nas pontas) — material de dois lados. */
  function sanfonado(T, pts, r, passo) {
    passo = passo || 0.012; const cv = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2])), false, 'centripetal'), L = cv.getLength(), nT = Math.max(24, Math.round(L / passo * 4)), nR = 12;
    const g = new T.TubeGeometry(cv, nT, r, nR, false), p = g.attributes.position;
    for (let i = 0; i <= nT; i++) {
      const c = cv.getPointAt(i / nT), u = (i / nT) * L, f = (u < 0.03 || u > L - 0.03) ? 1 : 1 + 0.13 * Math.sin(u / passo * TAU);   /* pontas lisas (luvas de encaixe) */
      for (let j = 0; j <= nR; j++) { const k = i * (nR + 1) + j; p.setXYZ(k, c.x + (p.getX(k) - c.x) * f, c.y + (p.getY(k) - c.y) * f, c.z + (p.getZ(k) - c.z) * f); }
    }
    p.needsUpdate = true; g.computeVertexNormals(); return g;
  }
  /** Perímetro de um retângulo de cantos arredondados (w × d, raio r) no plano XZ, centrado em (0,0): pontos e normais para fora. */
  function perimetroRet(w, d, r, nA) {
    r = Math.max(0.002, Math.min(r, w / 2 - 1e-4, d / 2 - 1e-4)); nA = nA || 6;
    const C = [[w / 2 - r, d / 2 - r, 0], [-(w / 2 - r), d / 2 - r, Math.PI / 2], [-(w / 2 - r), -(d / 2 - r), Math.PI], [w / 2 - r, -(d / 2 - r), Math.PI * 1.5]], out = [];
    C.forEach(([cx, cz, a0]) => { for (let i = 0; i <= nA; i++) { const a = a0 + (i / nA) * Math.PI / 2, nx = Math.cos(a), nz = Math.sin(a); out.push({ x: cx + nx * r, z: cz + nz * r, nx, nz }); } });
    return out;
  }
  /** Casca da cuba (uma superfície): paredes retas, dobra do fundo (raio rb) e fundo até o furo (raio rF). s = deslocamento para fora (espessura). */
  function cascaCuba(T, w, d, r, prof, rb, rF, s) {
    const per = perimetroRet(w, d, r, 6), N = per.length, prof2 = [[0, 0], [0, -(prof - rb)]];
    const nB = 5; for (let t = 1; t <= nB; t++) { const f = (t / nB) * Math.PI / 2; prof2.push([rb - rb * Math.cos(f), -(prof - rb) - rb * Math.sin(f)]); }
    const M = prof2.length, pos = [], uv = [];
    per.forEach((q, i) => {
      prof2.forEach(([ins, y], j) => { const k = ins - s, yy = y - (j > 1 ? s : 0); pos.push(q.x - q.nx * k, yy, q.z - q.nz * k); uv.push(i / N, j / (M + 2)); });
      /* fundo: do fim da dobra até o furo, na direção do centro (dois passos) */
      const bx = q.x - q.nx * (rb - s), bz = q.z - q.nz * (rb - s), ang = Math.atan2(bz, bx), hx = Math.cos(ang) * (rF + s * 0.2), hz = Math.sin(ang) * (rF + s * 0.2), yF = -prof - s;
      [0.5, 1].forEach((u, m) => { pos.push(bx + (hx - bx) * u, yF + (s ? 0 : 0.0015 * u * 0), bz + (hz - bz) * u); uv.push(i / N, (M + m + 1) / (M + 2)); });
    });
    const C = M + 2, idx = [];
    for (let i = 0; i < N; i++) { const i2 = (i + 1) % N; for (let j = 0; j < C - 1; j++) { const a = i * C + j, b = i2 * C + j, c2 = i2 * C + j + 1, d2 = i * C + j + 1; idx.push(a, b, d2, b, c2, d2); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  /** Cuba retangular de cantos arredondados (inox de pia de cozinha / tanque). o: { cx, cz, w, d, r, prof, rb, rF, esp, yTopo }
   *  Devolve { yFundo, rF }. A boca fica em yTopo (o tampo, com o recorte, cobre a borda). */
  function cubaRet(P, o, mat) {
    const T = P.T, esp = o.esp || 0.0015, rb = o.rb || 0.025, rF = o.rF || 0.021;
    const dentro = orientar(T, cascaCuba(T, o.w, o.d, o.r || 0.04, o.prof, rb, rF, 0), new T.Vector3(-1, 0, 0));
    const fora = orientar(T, cascaCuba(T, o.w, o.d, o.r || 0.04, o.prof, rb, rF, esp), new T.Vector3(1, 0, 0));
    /* primeiro ponto do perímetro: (w/2, ·, d/2 − r) → normal de fora = +x; o lado de dentro olha para −x */
    P.add(juntar(T, [dentro, fora]), mat, o.cx, o.yTopo, o.cz);
    return { yFundo: o.yTopo - o.prof, rF };
  }
  /** Cuba oval de louça (lavatório, cubas de embutir): perfil girado e achatado em z. o: { cx, cz, a (semi-eixo x), b (semi-eixo z), prof, rF, esp, yTopo } */
  function cubaOval(P, o, mat) {
    const T = P.T, a = o.a, b = o.b, R = a, rF = o.rF || 0.018, esp = o.esp || 0.008, n = 14, pf = [], pfF = [];
    for (let i = 0; i <= n; i++) { const t = i / n, ang = t * Math.PI / 2, r = rF + (R - rF) * Math.cos(ang) ** 0.85, y = -o.prof * Math.sin(ang) ** 1.3; pf.push(new T.Vector2(Math.max(rF, r), Math.min(0.004, y + (i === 0 ? 0.004 : 0)))); }
    pf.reverse();   /* do furo (fundo) até a borda */
    pf.forEach((v) => pfF.push(new T.Vector2(v.x + esp, v.y - esp * 0.8)));
    const gD = new T.LatheGeometry(pf, 40), gF = new T.LatheGeometry(pfF, 40);
    [gD, gF].forEach((g) => g.scale(1, 1, b / a));
    orientar(T, gD, new T.Vector3(0, 1, 0)); orientar(T, gF, new T.Vector3(0, -1, 0));
    const fundoAnel = new T.RingGeometry(rF, rF + esp, 24, 1); fundoAnel.rotateX(Math.PI / 2); fundoAnel.translate(0, pf[0].y - esp * 0.4, 0);
    P.add(juntar(T, [gD, gF, fundoAnel]), mat, o.cx, o.yTopo, o.cz);
    return { yFundo: o.yTopo + pf[0].y, rF };
  }
  /** Válvula de escoamento no furo do fundo: flange, grelha vazada (ou cestinha da válvula americana), corpo oco escuro e porca. */
  function valvula(P, K, cx, yF, cz, rF, opc) {
    opc = opc || {}; const T = P.T, inoxE = K.metal(0xb3b8be, 0.32), esc = matEscuro(T);
    P.torno([[rF - 0.0008, -0.003], [rF + 0.009, -0.003], [rF + 0.009, 0.0006], [rF + 0.006, 0.0022], [rF - 0.0008, 0.0022], [rF - 0.0008, -0.003]], cx, yF, cz, inoxE, { seg: 28 });   /* flange */
    if (opc.americana) {   /* cestinha perfurada (válvula americana 3 ½"): anel + 8 raios + miolo, vazada entre eles */
      const anelG = new T.TorusGeometry(rF * 0.72, 0.0025, 6, 28); anelG.rotateX(Math.PI / 2); P.add(anelG, inoxE, cx, yF - 0.006, cz);
      for (let i = 0; i < 8; i++) P.caixa(rF * 2 - 0.004, 0.0025, 0.003, cx, yF - 0.006, cz, inoxE, { ry: i * Math.PI / 8, semArred: true });
      P.cil(0.009, 0.009, 0.012, cx, yF - 0.002, cz, inoxE, { seg: 14 });
    } else {
      [0, Math.PI / 2].forEach((a) => P.caixa(2 * rF - 0.002, 0.003, 0.004, cx, yF - 0.004, cz, inoxE, { ry: a, semArred: true }));
      P.cil(0.006, 0.006, 0.004, cx, yF - 0.004, cz, inoxE, { seg: 12 });
    }
    const hC = opc.hCorpo || 0.05;
    P.add(tuboOco(T, [[cx, yF - 0.002, cz], [cx, yF - hC, cz]], rF - 0.0005, rF - 0.0025, { radial: 20 }), esc, 0, 0, 0);   /* corpo oco (escuro por dentro) */
    P.cil(rF + 0.004, rF + 0.004, 0.016, cx, yF - hC * 0.55, cz, opc.porca || K.plastico(0xe8e8e4, 0.5), { seg: 6 });   /* porca sextavada da válvula */
    return yF - hC;
  }
  let _matEsc = null, _matPVC2 = null;
  function matEscuro(T) { return _matEsc || (_matEsc = new T.MeshStandardMaterial({ color: 0x15171a, roughness: 0.8, metalness: 0.2, side: T.DoubleSide })); }
  function matSanfona(T, cor) { if (_matPVC2 && _matPVC2.color.getHex() === (cor || 0xe8e8e4)) return _matPVC2; return (_matPVC2 = new T.MeshStandardMaterial({ color: cor || 0xe8e8e4, roughness: 0.55, metalness: 0, side: T.DoubleSide })); }

  // ─────────────────────────── torneiras (alavanca móvel presa ao corpo) ───────────────────────────
  /** o: { x, y (base, no tampo ou na parede), z, tipo: 'gourmet'|'bica'|'curta'|'parede'|'sensor', chave, alcance (m até a saída),
   *  dirZ (1 = bica para +z), rosca (parede: mostra o niple/rosca) }. Devolve a boca da bica { x, y, z }. */
  function torneira(P, K, o) {
    const T = P.T, cr = K.cromo(), dz = o.dirZ || 1, chave = o.chave || 'torneira', tipo = o.tipo || 'bica';
    const mv = { chave, tipo: 'porta', eixo: 'x', angulo: 0.6 * dz, rotulos: ['abrir a torneira', 'fechar a torneira'] };
    if (tipo === 'parede' && window.HidPecas375) return HidPecas375.torneiraParede(P, K, Object.assign({}, o, { chave }));   /* [375ª F] corpo oco, esfera furada que abre/fecha e bica saindo do centro do corpo */
    if (tipo === 'parede') {   /* torneira de parede (tanque/lavanderia): canopla, niple com rosca à vista, corpo, bica curva e alavanca */
      const z0 = o.z, y = o.y, x = o.x;
      P.cil(0.03, 0.03, 0.008, x, y, z0 + 0.004 * dz, cr, { seg: 22, rx: Math.PI / 2 });                         /* canopla na parede */
      P.add(tuboOco(T, [[x, y, z0 - 0.03 * dz], [x, y, z0 + 0.03 * dz]], 0.0095, 0.0065), K.metal(0xb8a46a, 0.35), 0, 0, 0);   /* niple de latão (entra 3 cm na parede, no joelho do ramal) */
      for (let i = 0; i < 7; i++) { const tg = new T.TorusGeometry(0.0098, 0.0011, 4, 16); P.add(tg, K.metal(0xb8a46a, 0.35), x, y, z0 + (0.009 + i * 0.0026) * dz); }   /* filetes da rosca ½" */
      P.cil(0.016, 0.016, 0.05, x, y, z0 + 0.05 * dz, cr, { seg: 18, rx: Math.PI / 2 });                          /* corpo */
      P.cil(0.0185, 0.0185, 0.012, x, y, z0 + 0.03 * dz, cr, { seg: 6, rx: Math.PI / 2 });                         /* sextavado de aperto */
      const bz = z0 + ((o.alcance || 0.13) - 0.06) * dz; P.tubo([[x, y - 0.005, z0 + 0.06 * dz], [x, y - 0.02, bz + 0.03 * dz], [x, y - 0.06, bz + 0.055 * dz], [x, y - 0.085, bz + 0.06 * dz]], 0.008, cr, { curvo: true, seg: 12 });
      P.cil(0.0095, 0.0085, 0.012, x, y - 0.088, bz + 0.06 * dz, cr, { seg: 14 });                                 /* arejador */
      P.sub(x, y + 0.016, z0 + 0.055 * dz, { movel: Object.assign({}, mv, { eixo: 'z', angulo: 1.3 }) }, (Q) => {   /* alavanca de ¼ de volta (gira em z) */
        Q.cil(0.007, 0.007, 0.012, 0, 0.004, 0, cr, { seg: 12 }); Q.caixa(0.09, 0.01, 0.014, 0.045, 0.012, 0, cr, { r: 0.004 }); Q.esfera(0.008, 0.09, 0.012, 0, cr, { seg: 10, segV: 8 });
      });
      return { x, y: y - 0.094, z: bz + 0.06 * dz };
    }
    const x = o.x, y = o.y, z = o.z, alc = o.alcance || (tipo === 'gourmet' ? 0.22 : tipo === 'curta' ? 0.1 : 0.15);
    P.cil(0.026, 0.026, 0.006, x, y + 0.003, z, cr, { seg: 22 });                                                      /* canopla/base no tampo */
    if (tipo === 'sensor') {
      P.cil(0.02, 0.024, 0.12, x, y + 0.066, z, cr, { seg: 18 });
      P.tubo([[x, y + 0.12, z], [x, y + 0.15, z + 0.03 * dz], [x, y + 0.14, z + 0.09 * dz], [x, y + 0.115, z + 0.11 * dz]], 0.014, cr, { curvo: true, seg: 14 });
      P.sub(x, y + 0.085, z + 0.02 * dz, { movel: Object.assign({}, mv, { angulo: 0, rotulos: ['ligar (sensor)', 'desligar (sensor)'] }) }, (Q) => Q.caixa(0.026, 0.016, 0.006, 0, 0, 0.003 * dz, K.brilho(0x101214)));
      return { x, y: y + 0.103, z: z + 0.11 * dz };
    }
    const hC = tipo === 'gourmet' ? 0.07 : 0.06;
    P.cil(0.019, 0.022, hC, x, y + hC / 2 + 0.006, z, cr, { seg: 18 });                                               /* corpo (cartucho) */
    let boca;
    if (tipo === 'gourmet') {   /* bica alta em arco (pescoço de cisne) com a mola/arame e o chuveirinho na ponta */
      const pts = [[x, y + hC, z], [x, y + 0.3, z - 0.005 * dz], [x, y + 0.38, z + 0.05 * dz], [x, y + 0.36, z + 0.15 * dz], [x, y + 0.28, z + alc * dz]];
      P.tubo(pts, 0.011, cr, { curvo: true, seg: 14 });
      P.cil(0.017, 0.015, 0.06, x, y + 0.25, z + alc * dz, cr, { seg: 16 });                                         /* chuveirinho */
      P.cil(0.0155, 0.0155, 0.002, x, y + 0.219, z + alc * dz, K.borracha(0x2a2c2e), { seg: 16 });
      boca = { x, y: y + 0.218, z: z + alc * dz };
    } else {
      const hB = tipo === 'curta' ? 0.1 : 0.2;
      P.tubo([[x, y + hC, z], [x, y + hB, z], [x, y + hB + 0.03, z + 0.03 * dz], [x, y + hB, z + alc * dz], [x, y + hB - 0.03, z + alc * dz]], 0.0095, cr, { curvo: true, seg: 12 });
      P.cil(0.0105, 0.0105, 0.012, x, y + hB - 0.036, z + alc * dz, cr, { seg: 14 });
      boca = { x, y: y + hB - 0.043, z: z + alc * dz };
    }
    /* alavanca: o pivô fica NO topo do corpo (sem folga) — levantar abre */
    P.sub(x, y + hC + 0.006, z, { movel: mv }, (Q) => {
      Q.cil(0.0125, 0.0125, 0.014, 0, 0.007, 0, cr, { seg: 16 });
      Q.caixa(0.012, 0.01, 0.085, 0, 0.016, -0.04 * dz, cr, { r: 0.004, rx: 0.22 * dz });
      Q.esfera(0.0075, 0, 0.026, -0.082 * dz, cr, { seg: 10, segV: 8 });
    });
    return boca;
  }

  // ─────────────────────────── água ───────────────────────────
  function texAgua(T) {
    if (texAgua._t) return texAgua._t;
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const g = cv.getContext('2d');
    g.fillStyle = 'rgba(205,232,252,0.55)'; g.fillRect(0, 0, 64, 128);
    for (let i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.3 + Math.random() * 0.6) + ')'; g.fillRect(Math.random() * 64, Math.random() * 128, 1 + Math.random() * 2, 8 + Math.random() * 40); }
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; texAgua._t = t; return t;
  }
  const mAgua = (T) => new T.MeshStandardMaterial({ color: 0xdff2ff, emissive: 0x1e3a4f, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.01, depthWrite: false, map: texAgua(T).clone() });   /* opacidade > 0: o Assador vê que a peça tem algo que desenha e não esconde o objeto inteiro */
  /** Malhas da água de uma torneira. o: { chave, boca {x,y,z}, yFundo, cx, cz, rx, rz (meias medidas da lâmina), rF, cano: [[x,y,z]…] (filete
   *  dentro do sifão/ramal), rCano, nivel (m de água parada na bacia, opcional — tanque/bacia), bacia {w,d} } */
  function agua(P, o) {
    const T = P.T, ch = 'agua363:' + (o.chave || 'torneira') + ':', b = o.boca, yF = o.yFundo;
    const h = Math.max(0.02, b.y - yF);
    P.add(new T.CylinderGeometry(0.0042, 0.0055, h, 12, 1, true), mAgua(T), b.x, yF + h / 2, b.z, { solta: true, parte: ch + 'jato' });
    const lam = new T.RingGeometry(o.rF * 1.05, Math.min(o.rx, o.rz) * 0.95, 40, 1); lam.rotateX(-Math.PI / 2); lam.scale(o.rx / Math.min(o.rx, o.rz), 1, o.rz / Math.min(o.rx, o.rz));
    P.add(lam, mAgua(T), o.cx, yF + 0.0025, o.cz, { solta: true, parte: ch + 'lamina' });
    const resp = new T.RingGeometry(0.004, 0.03, 24, 1); resp.rotateX(-Math.PI / 2); P.add(resp, mAgua(T), b.x, yF + 0.003, b.z, { solta: true, parte: ch + 'respingo' });
    const red = new T.RingGeometry(0.004, o.rF - 0.002, 24, 1, 0, Math.PI * 1.6); red.rotateX(-Math.PI / 2); P.add(red, mAgua(T), o.cx, yF - 0.003, o.cz, { solta: true, parte: ch + 'redemoinho' });
    P.add(new T.CylinderGeometry(o.rF - 0.006, 0.004, 0.04, 14, 1, true), mAgua(T), o.cx, yF - 0.024, o.cz, { solta: true, parte: ch + 'desce' });
    if (o.cano && o.cano.length > 1) P.add(new T.TubeGeometry(curvaDe(T, o.cano, true), 40, o.rCano || 0.008, 8, false), mAgua(T), 0, 0, 0, { solta: true, parte: ch + 'cano' });
    if (o.bacia) {   /* água parada (com o tampão no ralo, a bacia enche até o nível máximo; tirando o tampão, escoa) */
      const sh = new T.Shape(), per = perimetroRet(o.bacia.w - 0.006, o.bacia.d - 0.006, o.bacia.r || 0.04, 5); per.forEach((q, i) => (i ? sh.lineTo(q.x, -q.z) : sh.moveTo(q.x, -q.z)));
      const gN = new T.ShapeGeometry(sh, 4); gN.rotateX(-Math.PI / 2);
      const m = P.add(gN, mAgua(T), o.cx, yF + 0.002, o.cz, { solta: true, parte: ch + 'nivel' }); m.userData.nivel363 = { yF, h0: o.bacia.h0 || 0, max: o.bacia.max || 0.15, rb: o.bacia.rb || 0.03, w: o.bacia.w, d: o.bacia.d };
    } else {   /* [378ª] cubas de lavatório, bancada e gabinete não tinham água parada nem tampão: a água só escorria. Lâmina que sobe com o volume + tampão de borracha */
      const max = Math.min(0.095, h * 0.5), gN = new T.CircleGeometry(1, 36); gN.rotateX(-Math.PI / 2); gN.scale(o.rx * 0.96, 1, o.rz * 0.96);
      const m = P.add(gN, mAgua(T), o.cx, yF + 0.002, o.cz, { solta: true, parte: ch + 'nivel' }); m.userData.nivel363 = { yF, h0: 0, max, oval: true };
      P.add(new T.CylinderGeometry(o.rF * 1.05, o.rF * 0.9, 0.009, 22), new T.MeshStandardMaterial({ color: 0x1b1d20, roughness: 0.85 }), o.cx, yF + 0.0055, o.cz, { solta: true, parte: ch + 'plugue' });
    }
  }
  /** Liga as torneiras de g (partes móveis com chave 'torneira…') à água e anima. Chamada no `depois` do modelo (ou no fim do construtor). */
  const PIAS = new Set(), foraDaCena379 = (n) => { let p = n; while (p && p.parent) p = p.parent; return !p || !p.isScene; };
  window.addEventListener('od:motor-fechado', () => PIAS.forEach((S) => { if (foraDaCena379(S.g)) PIAS.delete(S); }));   /* [379ª] as pias da cena que fechou */
  /** [378ª] o que a simulação (js/agua-378.js) diz desta torneira: f = fração de água na cuba, tem = chegou água, auto = acionada por sensor ou por alguém, plug = tampão no ralo */
  function sim(S) {
    const A = window.Agua378; if (!A || !A.ap || A.cfg().ativo === false) return null; const mv = S.alav.userData.odMovel, a = mv.obj && A.ap(mv.obj.id); if (!a) return null;
    if (a.comps.gelada) return { f: null, tem: a.comps.gelada.q > 0.004, auto: false, plug: false };   /* bebedouro: sem água na serpentina, a bica seca */
    const i = +((String(mv.chave).match(/:(\d+)/) || [0, 0])[1]), n = a.comps['cuba' + i] || (i ? null : a.comps.agua); if (!n) return null; const ab = A.API.aberto;
    return { f: n.q / n.V, tem: A.temAgua(mv.obj), auto: a.est.auto > 0 && (a.est.autoI || 0) === i, plug: i ? ab(mv.obj, 'tampao:' + i) : ab(mv.obj, 'tampao') || ab(mv.obj, 'tampao:0') };
  }
  function ligar(g) {
    const tor = {}, ag = {};
    g.traverse((x) => {
      const mv = x.userData && x.userData.odMovel; if (mv && /^torneira/.test(mv.chave)) tor[mv.chave] = x;
      const p = x.userData && x.userData.parte;
      if (x.isMesh && typeof p === 'string' && p.indexOf('agua363:') === 0) { const i = p.lastIndexOf(':'), ch = p.slice(8, i); (ag[ch] = ag[ch] || {})[p.slice(i + 1)] = x; x.visible = false; x.renderOrder = 3; x.castShadow = false; x.receiveShadow = false; x.raycast = () => {}; x.userData.semPick = true; x.userData.semAssar = true; }
    });
    let plug = null; const plugs = {}; g.traverse((x) => { const mv = x.userData && x.userData.odMovel; if (mv && /^tampao/.test(mv.chave)) { plug = x; plugs[mv.chave.slice(6)] = x; } });   /* [375ª F] duas cubas: cada tampão vale para a sua ('tampao:1' ↔ 'torneira:1') */
    Object.keys(tor).forEach((ch) => { if (ag[ch]) PIAS.add({ g, alav: tor[ch], agua: ag[ch], t: 0, lam: 0, h: ag[ch].nivel && ag[ch].nivel.userData.nivel363 ? ag[ch].nivel.userData.nivel363.h0 || 0 : 0, plug: plugs[ch.replace(/^torneira/, '')] || plug }); });
    gancho();
  }
  function gancho() {
    const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro || E._agua363) return; E._agua363 = true;
    E.porQuadro.push((dt) => {
      if (!PIAS.size) return; dt = Math.min(dt || 0.016, 0.25);   /* tempo real mesmo com poucos quadros por segundo (o nível da bacia não pode depender do FPS) */
      const vistos = new Map();   /* objeto reconstruído: a entrada antiga (grupo velho) sai e fica só a mais nova */
      PIAS.forEach((S) => { const o = S.alav.userData.odMovel.obj, k = o ? o.id + '|' + S.alav.userData.odMovel.chave : null; if (!k) return; const a = vistos.get(k); if (a) { S.h = Math.max(S.h, a.h); S.lam = Math.max(S.lam, a.lam); PIAS.delete(a); } vistos.set(k, S); });
      PIAS.forEach((S) => {
        let p = S.g; while (p && p.parent) p = p.parent; if (!p || !p.isScene) { PIAS.delete(S); return; }
        const mv = S.alav.userData.odMovel; let k = Math.max(0, Math.min(1, mv.angulo === 0 ? (mv.k > 0.5 ? 1 : 0) : (mv.k || 0))); const a = S.agua; S.t += dt;
        const M = sim(S); if (M && M.auto) k = 1; const corre = k > 0.03 && (!M || M.tem), tampado = !!(S.plug && (S.plug.userData.odMovel.k || 0) > 0.9) || !!(M && M.plug); if (a.plugue) a.plugue.visible = tampado && !S.plug;
        S.lam = corre ? Math.min(1, S.lam + dt / 0.8) : Math.max(0, S.lam - dt / 1.2);   /* espalha em ~0,8 s; escoa em ~1,2 s depois de fechar */
        if (a.nivel) {   /* bacia: enche com o tampão (≈ 6 mm/s com a torneira toda aberta), esvazia sem ele (≈ 12 mm/s) */
          const N = a.nivel.userData.nivel363; if (M && M.f != null) S.h += (N.max * Math.min(1, M.f) - S.h) * (1 - Math.exp(-dt * 7)); else S.h = Math.max(0, Math.min(N.max, S.h + ((tampado ? k * 0.006 : 0) - (tampado ? 0 : 0.012)) * dt));
          a.nivel.visible = S.h > 0.002; a.nivel.position.y = N.yF + S.h;
          if (N.oval) { const g = 0.42 + 0.58 * Math.sqrt(Math.min(1, S.h / N.max)); a.nivel.scale.set(g, 1, g); } else { const f = S.h < N.rb ? Math.max(0.55, Math.sqrt(S.h / N.rb)) : 1; a.nivel.scale.set(1 - (1 - f) * N.rb * 2 / N.w, 1, 1 - (1 - f) * N.rb * 2 / N.d); }
          if (a.nivel.visible) a.nivel.material.opacity = 0.5;
          if (S.h > 0.006) S.lam = Math.max(S.lam, 0.6);
        }
        const vis = corre || S.lam > 0.01;
        Object.keys(a).forEach((n) => { if (n === 'nivel' || n === 'plugue') return; a[n].visible = vis && (corre || !/^(jato\d*|respingo)$/.test(n)) && !(tampado && /^(redemoinho|desce|cano)$/.test(n)) && !(S.h > 0.01 && n === 'lamina'); });
        if (!vis) return;
        const op = (m, v) => { if (m && m.material) m.material.opacity = v; };
        op(a.jato, 0.85 * k); for (const n in a) if (/^jato\d/.test(n)) op(a[n], 0.85 * k); op(a.respingo, 0.6 * k); op(a.lamina, 0.45 * S.lam); op(a.redemoinho, 0.7 * S.lam); op(a.desce, 0.8 * S.lam); op(a.cano, 0.75 * S.lam);
        if (a.jato && a.jato.material.map) a.jato.material.map.offset.y = S.t * 2.4;
        if (a.desce && a.desce.material.map) a.desce.material.map.offset.y = S.t * 3;
        if (a.cano && a.cano.material.map) a.cano.material.map.offset.x = -S.t * 2;
        if (a.redemoinho) a.redemoinho.rotation.y = -S.t * 9;
        if (a.respingo) { const s = 1 + 0.12 * Math.sin(S.t * 30); a.respingo.scale.set(s, 1, s); }
        if (a.lamina) a.lamina.scale.set(0.3 + 0.7 * S.lam, 1, 0.3 + 0.7 * S.lam);
        if (a.jato) a.jato.scale.set(0.4 + 0.6 * k, 1, 0.4 + 0.6 * k);
      });
    });
  }

  /** Motor de materiais para quem não está no ObjDet (peças do banheiro): Pecas + kit com cache próprio. */
  let _eng = null;
  function pecasPara(T, wf, cw) { if (!_eng || _eng.THREE !== T) _eng = { THREE: T, _odMats: new Map(), _config: (window.View3D && View3D._engine && View3D._engine._config) || {} }; const K = ObjDet.kit(_eng, wf, cw); return { P: new ObjDet.Pecas(T, K), K }; }

  window.PiaKit363 = { inverter, orientar, juntar, anel, tuboOco, sanfonado, cubaRet, cubaOval, valvula, torneira, agua, ligar, pecasPara, matEscuro, matSanfona, perimetroRet, PIAS };
})();
