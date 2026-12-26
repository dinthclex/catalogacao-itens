/* [363ª lote E] Cozinha, banheiro e lavanderia — pias de cozinha (120 e 160 cm) e tanque refeitos com o kit js/objetos/pias-363.js.
 *
 * "Pia de cozinha: gabinete de 120 cm […] deve ter uma cuba com 'ralo' de verdade. As portas devem abrir e fechar. A porta da direita deve
 *  abrir e fechar com as dobradiças na extremidade direita da pia. Deve ser possível abrir e fechar a torneira com água. Deve ter uma abertura
 *  atrás, no compensado da pia, para o cano corrugado." — o mesmo vale para a de 160 cm (4 portas).
 * "Tanque de lavar roupa com coluna […] Deve ter a 'bacia' dentro da cuba para acomodar a água. Não deve ter peças voando, inclusive a
 *  torneira. […] Dentro da coluna, deve ter o cano para a vazão da água que vem da cuba. Deve-se ter uma estrutura de rosqueamento para ligar
 *  a torneira ao sistema de água."
 */
(function () {
  'use strict';
  const OD = () => window.ObjDet, KIT = () => window.PiaKit363;

  /** Furo (Path) com o mesmo contorno da cuba (perimetroRet), no plano do Shape (x, z). */
  function furoRet(T, cx, cz, w, d, r) { const p = new T.Path(), per = KIT().perimetroRet(w, d, r, 6); per.forEach((q, i) => (i ? p.lineTo(cx + q.x, cz + q.z) : p.moveTo(cx + q.x, cz + q.z))); p.closePath(); return p; }
  /** Chapa horizontal (Shape no plano x/z, espessura descendo de y). */
  function chapa(P, T, sh, esp, y, mat) { const g = new T.ExtrudeGeometry(sh, { depth: esp, bevelEnabled: false, curveSegments: 10 }); g.rotateX(Math.PI / 2); return P.add(g, mat, 0, y, 0); }
  function retShape(T, x0, x1, z0, z1) { const s = new T.Shape(); s.moveTo(x0, z0); s.lineTo(x1, z0); s.lineTo(x1, z1); s.lineTo(x0, z1); s.closePath(); return s; }

  // ─────────────────────────── pia de cozinha com gabinete ───────────────────────────
  function piaCozinha(P, c) {
    const { K, T, W, H, D, cor } = c, kit = KIT(), inox = K.metal(0xc7ccd1, 0.28), inoxE = K.metal(0xaeb3b8, 0.36), mov = K.madeira(cor || 0xece8e1, 'mdf'), comp = K.madeira(0xc9a77a, 'compensado'), pvc = K.plastico(0xe8e8e4, 0.5);
    const D2 = D / 2, W2 = W / 2, eT = 0.03, hb = H - eT, y0 = 0.1, eL = 0.015, zF = D2 - 0.04, eP = 0.018;   /* zF: frente da caixa (as portas ficam na frente dela) */
    const zEsp = -D2 + 0.012;   /* face do espelho (a dobra de trás encosta na parede) */
    /* ── caixa do gabinete (MDF): laterais, base, travessa de cima, fundo de compensado COM o furo do cano corrugado ── */
    P.caixa(eL, hb - y0, D - 0.04 - 0.006, -W2 + eL / 2, y0 + (hb - y0) / 2, (zF + (-D2 + 0.006)) / 2, mov, { semArred: true, tinta: true });
    P.caixa(eL, hb - y0, D - 0.04 - 0.006, W2 - eL / 2, y0 + (hb - y0) / 2, (zF + (-D2 + 0.006)) / 2, mov, { semArred: true, tinta: true });
    P.caixa(W - 2 * eL, eL, D - 0.046, 0, y0 + eL / 2, (zF + (-D2 + 0.006)) / 2, mov, { semArred: true, tinta: true });
    P.caixa(W - 2 * eL, 0.06, eL, 0, hb - 0.03, zF - eL / 2, mov, { semArred: true, tinta: true });   /* travessa da frente, sob o tampo */
    P.caixa(W - 2 * eL, 0.06, eL, 0, hb - 0.03, -D2 + 0.06, mov, { semArred: true, tinta: true });    /* travessa de trás */
    P.caixa(W - 0.06, y0, eL, 0, y0 / 2, zF - 0.05, K.plastico(0x2b2b2b));                                                   /* rodapé recuado */
    /* cuba (inox, cantos arredondados) e sua posição: à esquerda, como na pia de 120 cm; a de 160 cm fica com a cuba no meio-esquerda */
    const cw = Math.min(0.5, W * 0.4), cd = 0.34, cx = W > 1.4 ? 0 : -W2 + 0.07 + cw / 2, cz = zEsp + 0.075 + cd / 2, prof = 0.15;
    /* fundo de compensado (6 mm) com o furo Ø 11 cm por onde passa o cano corrugado até o esgoto da parede */
    const yS = 0.42, xS = cx + 0.04;
    { const sh = new T.Shape(); sh.moveTo(-W2 + eL, y0 + eL); sh.lineTo(W2 - eL, y0 + eL); sh.lineTo(W2 - eL, hb); sh.lineTo(-W2 + eL, hb); sh.closePath(); const f = new T.Path(); f.absarc(xS, yS, 0.055, 0, Math.PI * 2, true); sh.holes.push(f); const f2 = new T.Path(); f2.absarc(cx - 0.12, yS + 0.12, 0.012, 0, Math.PI * 2, true); if (Math.hypot(cx - 0.12 - xS, 0.12) > 0.07) sh.holes.push(f2); P.extrudar(sh, 0.006, 0, 0, -D2 + 0.003, comp); }
    /* ── portas (MDF): metade da esquerda com dobradiças na borda esquerda, metade da direita na borda DIREITA (a última porta abre pela
       extremidade direita da pia); montantes onde uma dobradiça precisa de apoio ── */
    const n = Math.max(2, Math.round(W / 0.4)), fol = 0.003, pw = (W - fol * (n + 1)) / n, py0 = y0 + 0.004, py1 = hb - 0.004;
    for (let i = 0; i < n; i++) {
      const xL = -W2 + fol + i * (pw + fol), esq = i < Math.floor(n / 2), xh = esq ? xL : xL + pw, sg = esq ? 1 : -1;
      P.sub(xh, 0, zF, { movel: { chave: 'porta:' + i, tipo: 'porta', eixo: 'y', angulo: -sg * 1.75, rotulos: ['abrir a porta', 'fechar a porta'] } }, (Q) => {
        Q.caixa(pw, py1 - py0, eP, sg * pw / 2, (py0 + py1) / 2, eP / 2, mov, { r: 0.002, tinta: true });
        const xp = sg * (pw - 0.04), ym = py1 - 0.12;   /* puxador vertical de alumínio com 2 pés, perto da borda livre */
        Q.caixa(0.012, 0.13, 0.012, xp, ym, eP + 0.022, K.metal(0xb9bdc2, 0.3), { r: 0.004 });
        [-0.055, 0.055].forEach((dy) => Q.cil(0.004, 0.004, 0.018, xp, ym + dy, eP + 0.009, K.metal(0xb9bdc2, 0.3), { rx: Math.PI / 2, seg: 10 }));
        [py0 + 0.1, py1 - 0.1].forEach((yy) => Q.cil(0.018, 0.018, 0.012, sg * 0.03, yy, -0.002, K.metal(0x9aa0a6, 0.4), { rx: Math.PI / 2, seg: 16 }));   /* caneco da dobradiça (por dentro) */
      });
      /* montante entre duas portas com dobradiças do mesmo lado (apoia a dobradiça); no par do meio (bordas livres se encontrando) não há
         montante — é o vão do sifão. Sob a cuba, o montante para abaixo da válvula. */
      if (i < n - 1 && (i + 1 < Math.floor(n / 2) || i >= Math.floor(n / 2))) {
        const xm = xL + pw + fol / 2, sob = xm > cx - cw / 2 - 0.03 && xm < cx + cw / 2 + 0.03, yTop = sob ? H - prof - 0.1 : hb;
        P.caixa(eL, yTop - y0 - eL, D - 0.05, xm, y0 + eL + (yTop - y0 - eL) / 2, (zF - eL + (-D2 + 0.006)) / 2, mov, { semArred: true, tinta: true });
      }
    }
    /* ── tampo de inox: chapa com o recorte da cuba, aba da frente dobrada, frisos (saliências) nas bordas, espelho com a dobra para trás ── */
    { const sh = retShape(T, -W2, W2, zEsp, D2); sh.holes.push(furoRet(T, cx, cz, cw, cd, 0.045)); chapa(P, T, sh, 0.0015, H, inox); }
    P.caixa(W, 0.035, 0.0015, 0, H - 0.0175, D2 - 0.00075, inox, { semArred: true });                               /* aba da frente */
    P.caixa(0.0015, 0.035, D - 0.012, -W2 + 0.00075, H - 0.0175, (zEsp + D2) / 2, inox, { semArred: true }); P.caixa(0.0015, 0.035, D - 0.012, W2 - 0.00075, H - 0.0175, (zEsp + D2) / 2, inox, { semArred: true });
    [[0, D2 - 0.012, W - 0.03, 0], [-W2 + 0.012, (zEsp + D2) / 2 + 0.006, D - 0.04, Math.PI / 2], [W2 - 0.012, (zEsp + D2) / 2 + 0.006, D - 0.04, Math.PI / 2]].forEach(([x, z, L, ry]) => {
      const g = new T.CylinderGeometry(0.004, 0.004, L, 10, 1, false, 0, Math.PI); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2); P.add(g, inox, x, H, z, { ry });   /* friso anti-transbordo (meia-cana de 8 mm) */
    });
    P.caixa(W, 0.1, 0.0015, 0, H + 0.05, zEsp + 0.00075, inoxE, { semArred: true });                                   /* espelho (10 cm) */
    P.caixa(W, 0.0015, 0.012, 0, H + 0.1 - 0.00075, zEsp - 0.006, inoxE, { semArred: true });                           /* dobra para trás, até a parede */
    [-W2 + 0.00075, W2 - 0.00075].forEach((x) => { const s = new T.Shape([new T.Vector2(0, 0), new T.Vector2(0.012, 0), new T.Vector2(0.012, 0.1), new T.Vector2(0, 0.1)]); const g = new T.ExtrudeGeometry(s, { depth: 0.0015, bevelEnabled: false }); g.rotateY(Math.PI / 2); P.add(g, inoxE, x - 0.00075, H, zEsp); });   /* tampinhas das pontas do espelho */
    /* reforço por baixo (contorno) */
    P.caixa(W - 0.004, 0.025, 0.03, 0, H - 0.014, D2 - 0.017, inoxE, { semArred: true }); P.caixa(W - 0.004, 0.025, 0.03, 0, H - 0.014, zEsp + 0.016, inoxE, { semArred: true });
    /* escorredor estampado (nervuras em relevo) na área ao lado da cuba */
    const xE0 = cx + cw / 2 + 0.05, xE1 = W2 - 0.05; if (xE1 - xE0 > 0.1) for (let i = 0; i < 9; i++) P.caixa(xE1 - xE0, 0.0022, 0.008, (xE0 + xE1) / 2, H + 0.0011, cz - cd * 0.42 + i * cd * 0.105, inox, { r: 0.002 });
    /* ── cuba, válvula americana com cestinha, cano corrugado oco até a parede ── */
    const cb = kit.cubaRet(P, { cx, cz, w: cw, d: cd, r: 0.045, prof, rb: 0.03, rF: 0.044, esp: 0.0015, yTopo: H }, inox);
    const yV = kit.valvula(P, K, cx, cb.yFundo, cz, cb.rF, { americana: true, hCorpo: 0.06 });
    const rotaS = [[cx, yV + 0.004, cz], [cx, yV - 0.08, cz + 0.01], [cx + 0.02, yV - 0.2, cz - 0.03], [xS, yS + 0.02, -D2 + 0.1], [xS, yS, -D2 + 0.02], [xS, yS, -D2 - 0.03]];
    P.add(kit.sanfonado(T, rotaS, 0.02, 0.011), kit.matSanfona(T), 0, 0, 0);
    P.add(kit.tuboOco(T, [[xS, yS, -D2 + 0.004], [xS, yS, -D2 - 0.035]], 0.026, 0.0215), pvc, 0, 0, 0);   /* luva de encaixe no esgoto (DN 50) */
    /* ── torneira gourmet atrás da cuba, com água ── */
    const boca = kit.torneira(P, K, { x: cx, y: H, z: zEsp + 0.035, tipo: 'gourmet', alcance: cz - (zEsp + 0.035) + 0.01 });
    kit.agua(P, { boca, yFundo: cb.yFundo, cx, cz, rx: cw / 2 - 0.03, rz: cd / 2 - 0.03, rF: cb.rF, cano: rotaS, rCano: 0.011 });
    /* ── alimentação: engate flexível do registro (na parede) até a torneira, por dentro do gabinete ── */
    P.tubo([[cx - 0.12, yS + 0.12, -D2 - 0.01], [cx - 0.12, yS + 0.14, -D2 + 0.03], [cx - 0.04, H - 0.06, zEsp + 0.03], [cx, H - 0.01, zEsp + 0.035]], 0.0045, K.metal(0xc8ccd0, 0.5), { curvo: true, seg: 8 });
    /* [364ª F] z-fighting "na ponta do duto da torneira, atrás da pia" (Exemplo 361): a canopla do engate ia de -D2 a -D2 + 1 cm e a face de trás
       dela ficava NO MESMO PLANO da face de trás do fundo de compensado (-D2), as duas viradas para trás — as duas superfícies brigavam pelo
       mesmo pixel e piscavam. A canopla agora fica na frente do compensado (encostada nele por dentro do gabinete, 0,5 mm de folga) e o
       compensado ganhou o furo de Ø 2,4 cm por onde o engate passa. */
    P.cil(0.02, 0.02, 0.008, cx - 0.12, yS + 0.12, -D2 + 0.0105, K.cromo(), { rx: Math.PI / 2, seg: 16 });
  }

  // ─────────────────────────── tanque de lavar roupa com coluna ───────────────────────────
  function tanque(P, c) {
    const { K, T, W, H, D, cor } = c, kit = KIT(), lc = K.plastico(cor || 0xeeeeea, 0.3), pvc = K.plastico(0xe8e8e4, 0.5), W2 = W / 2, D2 = D / 2;
    const hT = 0.27, yC = H - hT, e = 0.022;   /* corpo de 27 cm em cima da coluna */
    const bw = W - 0.14, bd = 0.3, bcz = -D2 + 0.05 + bd / 2, prof = 0.22;   /* bacia (atrás), esfregador (na frente) */
    /* deck com o recorte da bacia */
    { const sh = retShape(T, -W2, W2, -D2, D2); sh.holes.push(furoRet(T, 0, bcz, bw, bd, 0.06)); chapa(P, T, sh, 0.025, H, lc); }
    /* paredes do corpo (saia) */
    P.caixa(W, hT - 0.025, e, 0, yC + (hT - 0.025) / 2, D2 - e / 2, lc, { semArred: true }); P.caixa(W, hT - 0.025, e, 0, yC + (hT - 0.025) / 2, -D2 + e / 2, lc, { semArred: true });
    P.caixa(e, hT - 0.025, D - 2 * e, -W2 + e / 2, yC + (hT - 0.025) / 2, 0, lc, { semArred: true }); P.caixa(e, hT - 0.025, D - 2 * e, W2 - e / 2, yC + (hT - 0.025) / 2, 0, lc, { semArred: true });
    /* fundo do corpo, com o furo por onde a válvula desce para dentro da coluna */
    { const sh = retShape(T, -W2 + e, W2 - e, -D2 + e, D2 - e); const f = new T.Path(); f.absarc(0, bcz, 0.05, 0, Math.PI * 2, true); sh.holes.push(f); chapa(P, T, sh, 0.02, yC + 0.02, lc); }
    /* bacia (marmorite, cantos e fundo bem arredondados) com ralo de verdade */
    const cb = kit.cubaRet(P, { cx: 0, cz: bcz, w: bw, d: bd, r: 0.06, prof, rb: 0.05, rF: 0.02, esp: 0.012, yTopo: H }, lc);
    const yV = kit.valvula(P, K, 0, cb.yFundo, bcz, cb.rF, { hCorpo: 0.04, porca: pvc });
    /* esfregador na frente: nervuras inclinadas para a bacia */
    const zE0 = bcz + bd / 2 + 0.02, zE1 = D2 - 0.03;
    for (let i = 0; i < 10; i++) { const z = zE0 + (i + 0.5) * (zE1 - zE0) / 10; P.caixa(bw - 0.04, 0.006, 0.008, 0, H + 0.003 - (i / 10) * 0.004, z, K.plastico(0xdcdcd6, 0.35), { r: 0.002 }); }
    /* tampão de borracha na corrente (E ou duplo clique: põe/tira do ralo) */
    P.sub(0.06, cb.yFundo + 0.006, bcz + 0.05, { movel: { chave: 'tampao', tipo: 'gaveta', curso: [-0.06, -0.004, -0.05], rotulos: ['pôr o tampão no ralo', 'tirar o tampão do ralo'] } }, (Q) => { Q.cil(0.022, 0.019, 0.012, 0, 0, 0, K.borracha(0x1c1d1f), { seg: 18 }); Q.cil(0.006, 0.006, 0.01, 0, 0.01, 0, K.metal(0xb9bdc2), { seg: 10 }); });
    /* coluna em "U" (frente e lados; aberta atrás, como as de louça) e o cano de esgoto DN 40 por DENTRO dela */
    const cwC = 0.26, cdC = 0.28, czC = bcz + 0.02, eC = 0.02;
    P.caixa(cwC, yC, eC, 0, yC / 2, czC + cdC / 2 - eC / 2, lc, { r: 0.006 });
    P.caixa(eC, yC, cdC - eC, -cwC / 2 + eC / 2, yC / 2, czC - eC / 2, lc, { r: 0.006 }); P.caixa(eC, yC, cdC - eC, cwC / 2 - eC / 2, yC / 2, czC - eC / 2, lc, { r: 0.006 });
    const rota = [[0, yV + 0.002, bcz], [0, 0.42, bcz], [0, 0.36, bcz - 0.04], [0, 0.34, -D2 + 0.03], [0, 0.34, -D2 - 0.04]];
    P.add(kit.tuboOco(T, rota, 0.02, 0.0175, { curvo: true }), pvc, 0, 0, 0);
    P.cil(0.034, 0.034, 0.008, 0, 0.34, -D2 + 0.004, K.cromo(), { rx: Math.PI / 2, seg: 18 });   /* canopla na parede */
    /* torneira de parede com rosca à vista (niple de ½" entra no joelho do ramal da parede) */
    const boca = kit.torneira(P, K, { x: 0, y: H + 0.2, z: -D2, tipo: 'parede', dirZ: 1 });
    kit.agua(P, { boca, yFundo: cb.yFundo, cx: 0, cz: bcz, rx: bw / 2 - 0.05, rz: bd / 2 - 0.05, rF: cb.rF, cano: rota, rCano: 0.012, bacia: { w: bw, d: bd, r: 0.06, rb: 0.05, max: prof - 0.03 } });
  }

  function instalar() {
    const O = OD(); if (!O || !O.REG || !O.REG.pia || !window.PiaKit363) return false;
    const M = O.REG.pia.modelos;
    if (M.cozinha) Object.assign(M.cozinha, { build: piaCozinha, depois: KIT().ligar, info: 'Cuba de inox com cantos arredondados e ralo vazado (válvula americana); 3 portas (a da direita abre pela extremidade direita); torneira gourmet que abre e fecha com água (E ou duplo clique na alavanca); furo no fundo de compensado para o cano corrugado' });
    if (M.cozinha_160) Object.assign(M.cozinha_160, { build: piaCozinha, depois: KIT().ligar, info: '4 portas (as duas da direita abrem pela direita); cuba com ralo vazado, torneira com água e furo no fundo para o cano corrugado' });
    if (M.tanque) Object.assign(M.tanque, { build: tanque, depois: KIT().ligar, info: 'Bacia com ralo e tampão (enche com o tampão; esvazia sem ele); torneira de parede com rosca à vista; cano de esgoto por dentro da coluna' });
    return true;
  }
  if (!instalar()) { let n = 0; const t = setInterval(() => { if (instalar() || ++n > 40) clearInterval(t); }, 250); }

  // ─────────────────────────── banheiro: lavatório PCD e bancada com cubas (BathroomSanitarySystem.B) ───────────────────────────
  /* "a cuba da pia está com uma reentrância na lateral interna direita da pia. Toda ela deve ser ovalada." / "o cano deve ser oco por dentro,
     tendo uma espessura definida para os tubos. Nenhuma peça deve ficar voando, inclusive a torneira, deve ser possível abrir e fechar a
     torneira com água de verdade, correndo pelas tubulações." — a cuba antiga era meia esfera achatada dentro de um furo extrudado com bisel
     (o bisel encolhia o furo de um lado e aparecia como reentrância); agora a cuba é UMA peça oval por revolução, com parede e furo. */
  const ENTRA = 0.05;
  function lavatorio(K0, add, o, d, D, g) {
    const T = K0.T, kit = KIT(), { P, K } = kit.pecasPara(T, K0.wf, 0xffffff), lc = K.plastico(0xf4f5f6, 0.22), pvc = K.plastico(0xf2f2ee, 0.5), zb = -D / 2;
    /* contorno: fundo reto na parede, frente em meia elipse (46 × 41 cm) */
    const contorno = (enc) => { const sh = new T.Shape(), A = 0.23 - enc, Bz = 0.2 - enc; sh.moveTo(-A, -zb - enc * 0.5); sh.lineTo(A, -zb - enc * 0.5); sh.lineTo(A, 0); sh.absellipse(0, 0, A, Bz, 0, -Math.PI, true); sh.closePath(); return sh; };
    const yTop = 0.17, a = 0.17, b = 0.13, czC = 0.02;
    { const sh = contorno(0); const f = new T.Path(); f.absellipse(0, -czC, a, b, 0, Math.PI * 2, false); sh.holes.push(f); const gD = new T.ExtrudeGeometry(sh, { depth: 0.018, bevelEnabled: false, curveSegments: 40 }); gD.rotateX(-Math.PI / 2); P.add(gD, lc, 0, yTop - 0.018, 0); }   /* tampo da louça com o furo oval */
    { const sh = contorno(0), ins = contorno(0.012); sh.holes.push(new T.Path(ins.getPoints(40).reverse())); const gS = new T.ExtrudeGeometry(sh, { depth: 0.14, bevelEnabled: false, curveSegments: 40 }); gS.rotateX(-Math.PI / 2); P.add(gS, lc, 0, 0.012, 0); }   /* saia */
    { const sh = contorno(0.012); const f = new T.Path(); f.absarc(0, -czC, 0.03, 0, Math.PI * 2, true); sh.holes.push(f); const gF = new T.ExtrudeGeometry(sh, { depth: 0.012, bevelEnabled: false, curveSegments: 40 }); gF.rotateX(-Math.PI / 2); P.add(gF, lc, 0, 0, 0); }   /* fundo com o furo da válvula */
    const cb = kit.cubaOval(P, { cx: 0, cz: czC, a: a + 0.002, b: b + 0.002, prof: 0.125, rF: 0.016, esp: 0.008, yTopo: yTop - 0.001 }, lc);
    const yV = kit.valvula(P, K, 0, cb.yFundo, czC, cb.rF, { hCorpo: 0.05 });
    /* sifão de copo (garrafa) com tubos OCOS: desce da válvula, copo, sobe e sai horizontal até dentro da parede */
    const yS = yV - 0.17;
    P.add(kit.tuboOco(T, [[0, yV + 0.004, czC], [0, yS + 0.05, czC]], 0.016, 0.0135), pvc, 0, 0, 0);
    P.cil(0.032, 0.032, 0.1, 0, yS, czC, pvc, { seg: 20 }); P.cil(0.034, 0.034, 0.014, 0, yS + 0.045, czC, pvc, { seg: 20 });   /* copo + porca */
    const rotaS = [[0, yS + 0.02, czC - 0.03], [0, yS + 0.02, zb - ENTRA]];
    P.add(kit.tuboOco(T, rotaS, 0.02, 0.0175), pvc, 0, 0, 0);
    add(new T.CylinderGeometry(0.034, 0.034, 0.008, 18), K0.cromo(), 0, yS + 0.02, zb + 0.004, 'canopla').rotation.x = Math.PI / 2;
    /* torneira (manual de alavanca ou com sensor) no tampo, atrás da cuba; engate flexível da parede até ela */
    const tz = zb + 0.05, boca = kit.torneira(P, K, { x: 0, y: yTop, z: tz, tipo: d.acionamento === 'sensor' ? 'sensor' : 'bica', alcance: Math.min(0.15, czC - tz) });
    P.tubo([[0.06, yTop - 0.25, zb - 0.01], [0.06, yTop - 0.22, zb + 0.02], [0.02, yTop - 0.06, tz], [0, yTop - 0.018, tz]], 0.004, K.metal(0xc8ccd0, 0.5), { curvo: true, seg: 8 });
    add(new T.CylinderGeometry(0.02, 0.02, 0.01, 16), K0.cromo(), 0.06, yTop - 0.25, zb + 0.005).rotation.x = Math.PI / 2;
    kit.agua(P, { boca, yFundo: cb.yFundo, cx: 0, cz: czC, rx: a - 0.05, rz: b - 0.04, rF: cb.rF, cano: [[0, yV, czC], [0, yS + 0.04, czC], [0, yS + 0.02, czC - 0.03], [0, yS + 0.02, zb - 0.02]], rCano: 0.008 });
    P.finalizar(g);
    if (d.barraU !== false) {   /* barra de apoio em "U" (PCD) — fixada na parede pelas 4 flanges */
      const r = 0.017, y = 0.02, ix = K0.inox(), tb = (pts) => { const path = new T.CurvePath(); for (let i = 0; i < pts.length - 1; i++) path.add(new T.LineCurve3(new T.Vector3(...pts[i]), new T.Vector3(...pts[i + 1]))); return new T.TubeGeometry(path, Math.max(4, (pts.length - 1) * 2), r, 8, false); };
      add(tb([[-0.33, 0.3, zb + 0.04], [-0.33, y, zb + 0.04], [-0.33, y, 0.3], [0.33, y, 0.3], [0.33, y, zb + 0.04], [0.33, 0.3, zb + 0.04]]), ix, 0, 0, 0, 'barra');
      [[-0.33, 0.3], [0.33, 0.3], [-0.33, y], [0.33, y]].forEach(([x, yy]) => { add(new T.CylinderGeometry(0.035, 0.035, 0.012, 16), ix, x, yy, zb + 0.006).rotation.x = Math.PI / 2; add(tb([[x, yy, zb + 0.006], [x, yy, zb + 0.04]]), ix); });
    }
    kit.ligar(g);
  }
  function bancada(K0, add, o, d, D, g) {
    const T = K0.T, kit = KIT(), { P, K } = kit.pecasPara(T, K0.wf, 0xffffff), lc = K.plastico(0xf4f5f6, 0.22), pvc = K.plastico(0xf2f2ee, 0.5);
    const L = (o.tipo === 'bancada_cubas' && +o.largura) || 1.4, n = Math.max(1, Math.min(6, d.cubas | 0 || 2)), zb = -D / 2, esp = 0.02, yT = 0.1, a = 0.2, b = 0.145;
    const xs = []; for (let i = 0; i < n; i++) xs.push(-L / 2 + L * (i + 0.5) / n);
    const sh = new T.Shape(); sh.moveTo(-L / 2, -zb); sh.lineTo(L / 2, -zb); sh.lineTo(L / 2, zb); sh.lineTo(-L / 2, zb); sh.closePath();
    xs.forEach((x) => { const h = new T.Path(); h.absellipse(x, 0, a, b, 0, Math.PI * 2, false); sh.holes.push(h); });
    const gT = new T.ExtrudeGeometry(sh, { depth: esp, bevelEnabled: false, curveSegments: 32 }); gT.rotateX(-Math.PI / 2);
    const gm = K0.granito(); if (gm.map) gm.map.repeat.set(L, D);
    add(gT, gm, 0, yT, 0, 'tampo'); add(new T.BoxGeometry(L, 0.1, 0.02), gm, 0, yT + esp + 0.05, zb + 0.01, 'frontao'); add(new T.BoxGeometry(L, 0.05, 0.02), gm, 0, yT - 0.015, -zb - 0.01, 'saia');
    const yC = yT - 0.42, zC = zb + 0.05;
    xs.forEach((x, i) => {
      const cb = kit.cubaOval(P, { cx: x, cz: 0, a: a + 0.004, b: b + 0.004, prof: 0.15, rF: 0.016, esp: 0.007, yTopo: yT + 0.001 }, lc);   /* cuba de embutir (por baixo do granito) */
      P.torno([[a + 0.004, 0], [a + 0.016, 0], [a + 0.016, 0.006], [a + 0.004, 0.006]], x, yT - 0.006, 0, lc, { seg: 40, sz: b / a });   /* aba de apoio sob o granito */
      const yV = kit.valvula(P, K, x, cb.yFundo, 0, cb.rF, { hCorpo: 0.045 });
      /* [364ª F] "o sifão sanfonado deve encaixar melhor no Tê": a ponta lisa do sifão agora desce RETA (prumo) e entra 3 cm dentro da bolsa do
         ramal do tê, com a borracha de vedação (anel preto) fechando a folga de 2 mm entre o sifão (Ø 36) e a bolsa (Ø 40) — antes chegava em
         diagonal e parava na boca do ramal, deixando fresta. */
      const rota = [[x, yV + 0.003, 0], [x, yV - 0.1, -0.01], [x + 0.03, yC + 0.17, zb + 0.13], [x, yC + 0.11, zC], [x, yC + 0.02, zC]];
      P.add(kit.sanfonado(T, rota, 0.018, 0.011), kit.matSanfona(T), 0, 0, 0);
      P.add(kit.tuboOco(T, [[x - 0.04, yC, zC], [x + 0.04, yC, zC]], 0.026, 0.022), pvc, 0, 0, 0);   /* tê do coletor */
      P.add(kit.tuboOco(T, [[x, yC + 0.015, zC], [x, yC + 0.05, zC]], 0.024, 0.02), pvc, 0, 0, 0);
      P.add(kit.tuboOco(T, [[x, yC + 0.042, zC], [x, yC + 0.05, zC]], 0.0202, 0.0172, { radial: 20 }), K.borracha(0x141414), 0, 0, 0);   /* borracha de vedação na boca do ramal */
      /* [364ª F] "colocar um tampão/plug roscável na ponta do Tê para não vazar": as pontas do tê que não seguem para o coletor (a da esquerda
         da 1ª cuba e a da direita da última) levam um tampão roscável (cap com rosca, cinza) — antes ficavam abertas. */
      [[-1, i === 0], [1, i === n - 1]].forEach(([sx, aberta]) => {
        if (!aberta) return; const xe = x + sx * 0.04;
        P.add(kit.tuboOco(T, [[xe - sx * 0.002, yC, zC], [xe + sx * 0.014, yC, zC]], 0.0285, 0.0262, { fundo: true, radial: 24 }), K.plastico(0x9ca3af, 0.5), 0, 0, 0);
        for (let q = 0; q < 4; q++) P.toro(0.0287, 0.0008, xe + sx * (0.002 + q * 0.003), yC, zC, K.plastico(0x8b939e, 0.5), { ry: Math.PI / 2, seg: 22, segT: 4 });
      });
      const ch = 'torneira:' + i, tz = zb + 0.06, boca = kit.torneira(P, K, { x, y: yT + esp, z: tz, tipo: d.acionamento === 'sensor' ? 'sensor' : 'bica', chave: ch, alcance: Math.min(0.15, -tz - 0.03) });
      /* [378ª] cada torneira da bancada ganhou o engate flexível até o cano de água fria (as torneiras não tinham por onde receber água) */
      P.tubo([[x, yT - 0.12, zb + 0.026], [x, yT - 0.1, zb + 0.05], [x, yT - 0.05, tz], [x, yT + 0.002, tz]], 0.004, K.metal(0xc8ccd0, 0.5), { curvo: true, seg: 8 });
      kit.agua(P, { chave: ch, boca, yFundo: cb.yFundo, cx: x, cz: 0, rx: a - 0.06, rz: b - 0.045, rF: cb.rF, cano: rota.concat([[x, yC + 0.005, zC], [x, yC, zC], [0, yC, zC], [0, yC, zb - 0.02]]), rCano: 0.008 });
    });
    const xa = Math.min(...xs, 0), xb2 = Math.max(...xs, 0);
    if (xb2 - xa > 0.01) P.add(kit.tuboOco(T, [[xa, yC, zC], [xb2, yC, zC]], 0.02, 0.0175), pvc, 0, 0, 0);   /* coletor DN 40 */
    P.add(kit.tuboOco(T, [[0, yC, zC], [0, yC, zb - ENTRA]], 0.02, 0.0175), pvc, 0, 0, 0);
    { const x0 = Math.min(...xs, 0.06) - 0.02, x1 = Math.max(...xs, 0.06) + 0.02, m = K.plastico(0x7a4a2a, 0.5); P.cilDeitado(0.0125, x1 - x0, 'x', (x0 + x1) / 2, yT - 0.12, zb + 0.014, m, { seg: 12 }); add(new T.CylinderGeometry(0.024, 0.024, 0.006, 16), K0.cromo(), 0.06, yT - 0.12, zb + 0.003).rotation.x = Math.PI / 2; }   /* [378ª] cano de água fria DN 25 atrás das cubas */
    add(new T.CylinderGeometry(0.034, 0.034, 0.008, 18), K0.cromo(), 0, yC, zb + 0.004, 'canopla').rotation.x = Math.PI / 2;
    /* [364ª F] "o lado triangular [mão-francesa] passa pela cuba": as mãos-francesas ficavam fixas a 15 cm das pontas e, com 2 cubas em 1,40 m,
       caíam DENTRO da cuba (x = ±0,55 com a cuba indo até ±0,57). Agora cada uma vai para a posição livre mais perto da ponta: fora da cuba
       (raio da cuba + 3 cm de folga) ou, se não houver, entre duas cubas; sem espaço livre, o triângulo encolhe até parar antes da cuba. */
    const livre = (xx) => xs.every((xc) => Math.abs(xx - xc) > a + 0.016 + 0.03);
    const posMao = (lado) => { for (let d = 0.04; d <= L / 2; d += 0.01) { const xx = lado * (L / 2 - d); if (livre(xx)) return xx; } return null; };
    const maos = [posMao(-1), posMao(1)].filter((v, i, arr) => v != null && arr.indexOf(v) === i);
    maos.forEach((x) => { const s = new T.Shape([new T.Vector2(0, 0), new T.Vector2(0.4, 0), new T.Vector2(0, -0.3)]); const m = add(new T.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }), K0.inox(), x - 0.01, yT, zb); m.rotation.y = -Math.PI / 2; });
    if (!maos.length) [-L / 2 + 0.02, L / 2 - 0.02].forEach((x) => { const c = Math.max(0.08, -b - 0.02 - zb), s = new T.Shape([new T.Vector2(0, 0), new T.Vector2(c, 0), new T.Vector2(0, -c * 0.75)]); const m = add(new T.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }), K0.inox(), x - 0.01, yT, zb); m.rotation.y = -Math.PI / 2; });   /* mãos-francesas */
    P.finalizar(g); kit.ligar(g);
  }
  function instalarBanheiro() {
    const B = window.BathroomSanitarySystem && BathroomSanitarySystem.B; if (!B || !window.PiaKit363 || !window.ObjDet || !ObjDet.Pecas) return false;
    B.lavatorio_suspenso = lavatorio; B.bancada_cubas = bancada; return true;
  }
  if (!instalarBanheiro()) { let n = 0; const t = setInterval(() => { if (instalarBanheiro() || ++n > 40) clearInterval(t); }, 250); }

  // ─────────────────────────── vasos: tecla E (além do duplo clique) ───────────────────────────
  /* "Todos os vasos sanitários devem ser interagíveis: abrir/fechar tampa/assento, dar descarga." — o duplo clique já fazia isso, mas parava
     de funcionar com o vaso ASSADO (fundido na malha da célula: ver BathroomSanitarySystem.parteVasoSob e VasoDetalhado.girar); agora também a
     tecla E (e o botão E no celular) age na peça mirada. */
  function instalarVasoE() {
    const I = window.Interacao, B = window.BathroomSanitarySystem; if (!I || !I.registrar || !B || !B.parteVasoSob) return false;
    I.registrar({ id: 'vaso363', prioridade: 3, alvo(m, view) {
      const o = m && m.obj; if (!o || !/^vaso_|^mictorio_coletivo$/.test(o.tipo || '')) return null;
      const eng = view && view._engine; if (!eng || !eng.centerRay) return null;
      const r = eng.centerRay(view._camera), T = eng.THREE, org = new T.Vector3(r.origin.x, r.origin.y, r.origin.z), dir = m.ponto ? m.ponto.clone().sub(org).normalize() : new T.Vector3(r.dir.x, r.dir.y, r.dir.z);
      const parte = B.parteVasoSob(eng, o, org, dir); if (!parte) return null;
      const sn = o.sanit || {}, rot = parte === 'caixa' ? 'dar a descarga' : parte === 'tampa' ? ((sn.tampaAberta || sn.assentoLevantado) ? 'fechar a tampa' : 'abrir a tampa') : (sn.assentoLevantado ? 'abaixar o assento' : 'levantar o assento');
      return { rotulo: rot, executar() { B.acaoParteVaso(o, parte, { grausPorSeg: 200 }); } };
    } });
    return true;
  }
  if (!instalarVasoE()) { let n = 0; const t = setInterval(() => { if (instalarVasoE() || ++n > 40) clearInterval(t); }, 250); }

  // ─────────────────────────── cafeteira elétrica de gotejamento ───────────────────────────
  /* "deve ser possível fazer café de verdade, servir o café, olhar por dentro da cafeteira, com suas partes internas (tubo, câmara de água,
     aquecedor, bomba, partes elétricas). Não devem ter partes voando. As animações devem ser feitas."
     Como funciona (pesquisa): a cafeteira de gotejamento não tem bomba mecânica — a "bomba" é o próprio tubo aquecido: a resistência em "U"
     fica colada ao tubo de alumínio por onde a água passa; a água ferve em bolhas que empurram a água quente para cima pelo tubo de subida
     (bomba de bolhas / termossifão); a válvula de retenção na saída do reservatório não deixa a água voltar. A água sai pelo chuveiro sobre o
     filtro com o pó, passa e goteja na jarra; a válvula antigotejamento do filtro fecha quando a jarra é tirada. O termostato (disco
     bimetálico) corta a resistência quando o tubo seca e mantém a chapa quente; o fusível térmico protege contra superaquecimento.
     Estado (obj.cafe363): agua (0–1 do reservatório de 1,2 L), po (0 vazio, 1 pó novo, 2 borra), jarra (na chapa), cafe (0–1 da jarra),
     ligado, raioX (carcaça transparente). */
  const CAF = { W: 0.2, D: 0.26, H: 0.33, hb: 0.055, cap: 1.2, dur: 60 };
  const cafCfg = (o) => Object.assign({ agua: 0.8, po: 1, jarra: true, cafe: 0, ligado: false, raioX: false }, (o && o.cafe363) || {});
  function perfilJarra() { return [[0.058, 0], [0.066, 0.01], [0.072, 0.05], [0.068, 0.09], [0.058, 0.115], [0.054, 0.128], [0.056, 0.135]]; }
  function jarraGeo(P, K, x, z, y0, nivel, comLiq) {
    const T = P.T, vid = K.vidro(0xeef4f7, 0.3), pr = K.plastico(0x1b1c1f, 0.4), pf = perfilJarra();
    const ext = pf.map(([r, y]) => [r, y0 + y]), int = pf.slice().reverse().map(([r, y]) => [Math.max(0.002, r - 0.0025), y0 + Math.max(0.004, y)]);
    P.torno(ext.concat(int).concat([[0, y0 + 0.004]]), x, 0, z, vid, { seg: 28, solta: true });
    P.torno([[0.0565, 0], [0.06, 0.004], [0.045, 0.012], [0.012, 0.014], [0, 0.014]], x, y0 + 0.133, z, pr, { seg: 24 });   /* tampa com o furo do gotejamento */
    P.cil(0.0075, 0.0075, 0.006, x, y0 + 0.146, z, pr, { seg: 12 });
    P.caixa(0.016, 0.1, 0.022, x, y0 + 0.07, z + 0.095, pr, { r: 0.006 });   /* alça */
    P.caixa(0.014, 0.014, 0.03, x, y0 + 0.115, z + 0.075, pr, { r: 0.004 }); P.caixa(0.014, 0.014, 0.03, x, y0 + 0.025, z + 0.075, pr, { r: 0.004 });
    P.toro(0.0685, 0.004, x, y0 + 0.1, z, pr, { rx: Math.PI / 2, seg: 28, segT: 6 });   /* aro da alça */
    let liq = null;
    if (comLiq) { liq = P.add(new T.CylinderGeometry(0.064, 0.06, 1, 26, 1, false), window.Liquido ? Liquido.matLiq(T, 'cafe') : K.plastico(0x2b1408, 0.2), x, y0 + 0.004, z, { solta: true, parte: 'cafe363:liq' }); liq.geometry.translate(0, 0.5, 0); liq.scale.y = Math.max(0.0005, nivel * 0.11); liq.visible = nivel > 0.004; }
    return liq;
  }
  function cafeteiraGot(P, c) {
    const { K, T, obj } = c, s = cafCfg(obj), W = CAF.W, D = CAF.D, H = CAF.H, hb = CAF.hb, sx = c.W / W, sy = c.H / H, sz = c.D / D;
    void sx; void sy; void sz;
    const cor = c.cor || 0x1b1c1f, casca = s.raioX ? K.vidro(0x9aa4ad, 0.22) : K.plastico(cor, 0.4), cascaI = s.raioX ? K.vidro(0x9aa4ad, 0.18) : K.plastico(0x2a2b2e, 0.6);
    const al = K.metal(0xb8bdc2, 0.35), cobre = K.metal(0xb87333, 0.35), fioV = K.plastico(0xc62828, 0.5), fioP = K.plastico(0x1d4ed8, 0.5), branco = K.plastico(0xf2f2ee, 0.5), zC0 = -D / 2, zC1 = -D / 2 + 0.085, zJ = zC1 + 0.075, yHead = H - 0.07;
    /* ── base (casca) e chapa aquecedora ── */
    P.caixa(W, 0.006, D, 0, 0.003, 0, cascaI, { r: 0.004 });                                    /* fundo */
    P.caixa(W, hb - 0.006, 0.004, 0, (hb + 0.006) / 2, D / 2 - 0.002, casca, { r: 0.002 });         /* frente */
    [-1, 1].forEach((k) => P.caixa(0.004, hb - 0.006, D, k * (W / 2 - 0.002), (hb + 0.006) / 2, 0, casca, { r: 0.002 }));
    P.caixa(W, 0.004, D - (zC1 - zC0), 0, hb - 0.002, (zC1 + D / 2) / 2, casca, { r: 0.002 });   /* tampo da base (a chapa assenta nele) */
    P.cil(0.066, 0.066, 0.004, 0, hb + 0.002, zJ, K.metal(0x3a3c40, 0.45), { seg: 32 });            /* chapa aquecedora */
    /* ── coluna (reservatório por dentro, visor de nível do lado) e cabeça ── */
    P.caixa(W, yHead - hb, 0.004, 0, (hb + yHead) / 2, zC0 + 0.002, casca, { r: 0.002 });         /* costas */
    P.caixa(W, yHead - hb, 0.004, 0, (hb + yHead) / 2, zC1 - 0.002, casca, { r: 0.002 });         /* frente da coluna */
    P.caixa(0.004, yHead - hb, zC1 - zC0, -W / 2 + 0.002, (hb + yHead) / 2, (zC0 + zC1) / 2, casca, { r: 0.002 });
    P.caixa(0.004, yHead - hb, zC1 - zC0, W / 2 - 0.002, (hb + yHead) / 2, (zC0 + zC1) / 2, casca, { r: 0.002 });
    P.caixa(0.002, (yHead - hb) * 0.7, 0.018, W / 2 + 0.0005, hb + (yHead - hb) * 0.45, zC1 - 0.02, K.vidro(0xd6eef8, 0.4));   /* visor de nível */
    P.caixa(W, 0.004, D - 0.01, 0, yHead + 0.002, -0.005, casca, { r: 0.002 });                    /* fundo da cabeça */
    P.caixa(W, 0.05, 0.004, 0, yHead + 0.027, D / 2 - 0.012, casca, { r: 0.002 }); [-1, 1].forEach((k) => P.caixa(0.004, 0.05, D - 0.01, k * (W / 2 - 0.002), yHead + 0.027, -0.005, casca, { r: 0.002 }));
    P.sub(0, H - 0.016, zC0 + 0.004, { movel: { chave: 'tampa', tipo: 'porta', eixo: 'x', angulo: -1.4, rotulos: ['abrir a tampa', 'fechar a tampa'] } }, (Q) => { Q.caixa(W, 0.016, D - 0.018, 0, 0.008, (D - 0.018) / 2, casca, { r: 0.004 }); for (let i = 0; i < 5; i++) Q.caixa(0.04, 0.002, 0.004, -0.06 + i * 0.03, 0.017, 0.03, cascaI); });   /* tampa (vapor sai pelas frestas) */
    /* reservatório translúcido + água */
    const tx = W / 2 - 0.012, tz0 = zC0 + 0.008, tz1 = zC1 - 0.016, ty0 = hb + 0.012, ty1 = yHead - 0.008, hRes = ty1 - ty0;
    P.caixa(tx * 2, hRes, 0.002, 0, (ty0 + ty1) / 2, tz0, K.vidro(0xe6f2f7, 0.25)); P.caixa(tx * 2, hRes, 0.002, 0, (ty0 + ty1) / 2, tz1, K.vidro(0xe6f2f7, 0.25));
    [-1, 1].forEach((k) => P.caixa(0.002, hRes, tz1 - tz0, k * tx, (ty0 + ty1) / 2, (tz0 + tz1) / 2, K.vidro(0xe6f2f7, 0.25))); P.caixa(tx * 2, 0.002, tz1 - tz0, 0, ty0, (tz0 + tz1) / 2, K.vidro(0xe6f2f7, 0.3));
    const agua = P.add(new T.BoxGeometry(tx * 2 - 0.004, 1, tz1 - tz0 - 0.004), new T.MeshStandardMaterial({ color: 0x8fc9f2, transparent: true, opacity: 0.55, roughness: 0.1, depthWrite: false }), 0, ty0 + 0.001, (tz0 + tz1) / 2, { solta: true, parte: 'cafe363:agua' });
    agua.geometry.translate(0, 0.5, 0); agua.scale.y = Math.max(0.0005, s.agua * (hRes - 0.004)); agua.visible = s.agua > 0.003; agua.userData.h363 = hRes - 0.004;
    /* ── água: reservatório → válvula de retenção → tubo aquecido (bomba de bolhas) → tubo de subida → chuveiro ── */
    const xIn = -0.05, xUp = 0.05, yAq = hb - 0.016;
    P.add(window.PiaKit363 ? PiaKit363.tuboOco(T, [[xIn, ty0, (tz0 + tz1) / 2], [xIn, yAq + 0.008, (tz0 + tz1) / 2], [xIn, yAq, zJ - 0.05]], 0.006, 0.0042, { curvo: true }) : new T.BoxGeometry(0.01, 0.01, 0.01), branco, 0, 0, 0);
    P.cil(0.009, 0.009, 0.016, xIn, ty0 - 0.014, (tz0 + tz1) / 2, K.plastico(0xe5e7eb, 0.4), { seg: 14 });   /* válvula de retenção (esfera dentro) */
    const uPts = []; for (let i = 0; i <= 16; i++) { const a = Math.PI * 0.75 + i / 16 * Math.PI * 1.5; uPts.push([Math.cos(a) * 0.048, yAq, zJ + Math.sin(a) * 0.048]); }
    P.tubo(uPts, 0.0055, al, { curvo: true, seg: 10 });                                              /* tubo de água de alumínio (em "U" sob a chapa) */
    P.tubo(uPts.map(([x, y, z]) => [x * 0.86, y - 0.006, zJ + (z - zJ) * 0.86]), 0.0035, cobre, { curvo: true, seg: 8 });   /* resistência (colada ao tubo) */
    P.caixa(0.1, 0.004, 0.1, 0, yAq + 0.008, zJ, al, { r: 0.004 });                                   /* chapa de alumínio que liga tudo à chapa aquecedora */
    const riser = [[uPts[16][0], yAq, uPts[16][2]], [xUp, yAq + 0.01, zC1 - 0.006], [xUp, hb + 0.02, zC1 - 0.006], [xUp, yHead - 0.012, zC1 - 0.006], [xUp * 0.4, yHead + 0.018, zC1 + 0.02], [0, yHead + 0.018, zJ]];
    P.add(window.PiaKit363 ? PiaKit363.tuboOco(T, riser, 0.0055, 0.004, { curvo: true }) : new T.BoxGeometry(0.01, 0.01, 0.01), K.vidro(0xf4f4f0, 0.55), 0, 0, 0);   /* tubo de subida (translúcido: dá para ver as bolhas) */
    P.cil(0.03, 0.03, 0.006, 0, yHead - 0.001, zJ, K.plastico(0x30333a, 0.4), { seg: 24 });          /* chuveiro (furos por baixo) */
    for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI * 2; P.cil(0.0018, 0.0018, 0.001, Math.cos(a) * 0.017, yHead - 0.0045, zJ + Math.sin(a) * 0.017, K.plastico(0x080808), { seg: 6 }); }
    /* ── partes elétricas: cabo, interruptor, termostato (disco bimetálico), fusível térmico, fios ── */
    P.cil(0.0035, 0.0035, 0.12, 0.06, 0.02, -D / 2 - 0.055, K.plastico(0x111111), { rx: Math.PI / 2, seg: 8 });   /* cabo de força saindo atrás */
    P.cil(0.006, 0.006, 0.012, 0.06, 0.02, -D / 2 + 0.004, K.plastico(0x111111), { rx: Math.PI / 2, seg: 10 });  /* bucha do cabo */
    P.cil(0.011, 0.011, 0.004, 0.035, yAq + 0.012, zJ - 0.05, K.metal(0xd4d4d8, 0.3), { seg: 16 }); P.caixa(0.03, 0.003, 0.012, 0.035, yAq + 0.0095, zJ - 0.05, K.plastico(0xf4f4f0, 0.6));   /* termostato */
    P.cil(0.003, 0.003, 0.022, -0.04, yAq + 0.004, zJ - 0.07, K.plastico(0xf4f4f0, 0.6), { rz: Math.PI / 2, seg: 8 });   /* fusível térmico */
    P.tubo([[0.06, 0.02, -D / 2 + 0.01], [0.05, 0.02, zJ - 0.08], [0.035, yAq + 0.012, zJ - 0.05]], 0.0016, fioV, { cabo: 1, curvo: true, seg: 6 });
    P.tubo([[0.055, 0.02, -D / 2 + 0.01], [-0.03, 0.02, zJ - 0.08], [-0.04, yAq + 0.004, zJ - 0.07], [-0.048, yAq - 0.004, zJ]], 0.0016, fioP, { cabo: 1, curvo: true, seg: 6 });
    P.tubo([[0.035, yAq + 0.012, zJ - 0.05], [0.06, 0.03, D / 2 - 0.02], [0.06, 0.028, D / 2 - 0.006]], 0.0016, fioV, { cabo: 1, curvo: true, seg: 6 });   /* termostato → interruptor */
    /* interruptor + luz piloto na frente da base */
    P.caixa(0.026, 0.016, 0.006, 0.06, 0.028, D / 2 + 0.001, K.plastico(0x111111, 0.5), { r: 0.002 });
    const led = P.add(new T.BoxGeometry(0.016, 0.006, 0.002), new T.MeshStandardMaterial({ color: s.ligado ? 0xff3b30 : 0x3a1414, emissive: s.ligado ? 0xff2a1a : 0x000000, emissiveIntensity: 1.2 }), 0.06, 0.03, D / 2 + 0.0045, { solta: true, parte: 'cafe363:led' });
    void led;
    /* ── porta-filtro (preso nos trilhos da cabeça) com o filtro de papel, o pó e a válvula antigotejamento ── */
    P.caixa(0.004, 0.006, 0.12, -0.064, yHead - 0.003, zJ, cascaI); P.caixa(0.004, 0.006, 0.12, 0.064, yHead - 0.003, zJ, cascaI);   /* trilhos */
    P.torno([[0.062, 0], [0.065, -0.004], [0.032, -0.058], [0.014, -0.062], [0.012, -0.058], [0.029, -0.054], [0.06, -0.004], [0.058, 0]], 0, yHead - 0.004, zJ, K.plastico(0x2a2b2e, 0.45), { seg: 28 });
    P.caixa(0.03, 0.008, 0.03, 0, yHead - 0.004, zJ + 0.075, K.plastico(0x2a2b2e, 0.45), { r: 0.003 });   /* cabo do porta-filtro */
    P.torno([[0.058, 0], [0.03, -0.05], [0, -0.052]], 0, yHead - 0.006, zJ, K.papel ? K.papel(0xf5efe2) : K.plastico(0xf5efe2, 0.9), { seg: 24 });   /* filtro de papel */
    if (s.po) P.torno([[0, -0.05], [0.026, -0.046], [0.042, -0.026], [0, -0.024]], 0, yHead - 0.006, zJ, K.plastico(s.po === 2 ? 0x2a1a10 : 0x4a2c1a, 0.95), { seg: 22 });   /* pó (ou borra) */
    P.cil(0.006, 0.006, 0.01, 0, yHead - 0.068, zJ, K.plastico(0x111111, 0.5), { seg: 12 });           /* válvula antigotejamento */
    /* ── jarra na chapa ── */
    if (s.jarra) jarraGeo(P, K, 0, zJ, hb + 0.004, s.cafe, true);
    /* gotas, bolhas e vapor (soltos; animados) */
    const mG = window.Liquido ? Liquido.matLiq(T, 'cafe') : K.plastico(0x2b1408, 0.2);
    for (let i = 0; i < 3; i++) P.add(new T.SphereGeometry(0.0028, 8, 6), mG, 0, yHead - 0.08, zJ, { solta: true, parte: 'cafe363:gota' });
    for (let i = 0; i < 6; i++) P.add(new T.SphereGeometry(0.0028, 8, 6), new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.7 }), 0, 0, 0, { solta: true, parte: 'cafe363:bolha' });
    for (let i = 0; i < 4; i++) P.add(new T.SphereGeometry(0.012, 10, 8), new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, depthWrite: false }), 0, H, -0.01, { solta: true, parte: 'cafe363:vapor' });
    c._caf363 = { riser, zJ, yHead, hb };
  }
  const CAFS = new Map();
  function depoisCaf(g, c) {
    const o = c && c.obj; if (!o) return; g.userData.objRef = o; const P = { agua: null, liq: null, led: null, gotas: [], bolhas: [], vapor: [] };
    g.traverse((x) => { const p = x.userData && x.userData.parte; if (typeof p !== 'string' || p.indexOf('cafe363:') !== 0) return; const k = p.slice(8); x.userData.semAssar = true; x.userData.semPick = k !== 'liq'; if (k === 'agua') P.agua = x; else if (k === 'liq') P.liq = x; else if (k === 'led') P.led = x; else if (k === 'gota') P.gotas.push(x); else if (k === 'bolha') P.bolhas.push(x); else if (k === 'vapor') P.vapor.push(x); if (/gota|bolha|vapor/.test(k)) x.visible = false; });
    const T = c.T, info = c._caf363 || {}; P.curva = info.riser ? new T.CatmullRomCurve3(info.riser.map((q) => new T.Vector3(q[0], q[1], q[2]))) : null;
    CAFS.set(o.id, { g, o, P, info, t: 0 }); ganchoCaf();
  }
  function gravarCaf(o, patch) {
    const s = Object.assign(cafCfg(o), patch); o.cafe363 = s;
    try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, { cafe363: s }); } catch (e) { /* ignora */ }
    try { const V = window.View3D, E = V && V._engine; [V && V._map, E && E.mapData].forEach((m) => { const oo = m && (m.objects || []).find((x) => x.id === o.id); if (oo) oo.cafe363 = JSON.parse(JSON.stringify(s)); }); const oo = E && (E.mapData.objects || []).find((x) => x.id === o.id); if (E && oo) E.rebuildObjectIncremental(oo); } catch (e) { /* ignora */ }
  }
  const toast = (t, ms) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: ms || 2000 }); } catch (e) { /* ignora */ } };
  function bipCaf(o, n) { try { const A = window.UnifiedAudioManager, S = window.AudioSynthesizer; if (A && A.tocarEm && S && S.bip) A.tocarEm({ x: o.x, y: (+o.elevacao || 0) + 0.2, z: o.y }, (ctx, d) => { for (let i = 0; i < (n || 1); i++) S.bip(ctx, d, { f: 1800, t: i * 0.25, dur: 0.12 }); }, { cat: 'efeitos', rotulo: 'bip da cafeteira', vol: 0.6 }); } catch (e) { /* ignora */ } }
  function ganchoCaf() {
    const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro || E._caf363) return; E._caf363 = true;
    E.porQuadro.push((dt) => {
      if (!CAFS.size) return; dt = Math.min(dt || 0.016, 0.1);   /* [378ª] real até 10 quadros por segundo (o limite de 0,05 s deixava tudo em câmera lenta abaixo de 20) */
      CAFS.forEach((R, id) => {
        let p = R.g; while (p && p.parent) p = p.parent; if (!p || !p.isScene) { CAFS.delete(id); return; }
        const s = cafCfg(R.o), P = R.P; R.t += dt;
        const passando = s.ligado && s.agua > 0.002 && s.po === 1 && s.jarra;
        if (passando) {
          const d = Math.min(s.agua, dt / CAF.dur); s.agua -= d; s.cafe = Math.min(1, s.cafe + d * 0.92); R.o.cafe363 = s;
          if (s.agua <= 0.002) { s.agua = 0; s.po = 2; bipCaf(R.o, 3); toast('☕ ' + (R.o.nome || 'Café') + ' pronto! (a chapa mantém quente — E para desligar)', 3000); gravarCaf(R.o, s); return; }
        }
        if (P.agua) { P.agua.scale.y = Math.max(0.0005, s.agua * (P.agua.userData.h363 || 0.2)); P.agua.visible = s.agua > 0.003; }
        if (P.liq) { P.liq.scale.y = Math.max(0.0005, s.cafe * 0.11); P.liq.visible = s.cafe > 0.004; }
        P.bolhas.forEach((b, i) => { b.visible = passando && !!P.curva; if (b.visible) b.position.copy(P.curva.getPointAt(((R.t * 0.6 + i / P.bolhas.length) % 1))); });
        const yTop = R.info.yHead - 0.075, yFim = CAF.hb + 0.004 + Math.max(0.01, s.cafe * 0.11);
        P.gotas.forEach((gt, i) => { gt.visible = passando; if (passando) { const f = (R.t * 1.8 + i / 3) % 1; gt.position.y = yTop - (yTop - yFim) * f * f; } });
        P.vapor.forEach((v, i) => { v.visible = !!(s.ligado && (passando || s.cafe > 0.05)); if (v.visible) { const f = (R.t * 0.25 + i / 4) % 1; v.position.set(Math.sin(i * 2.1 + R.t) * 0.02, CAF.H + f * 0.12, -0.01 + Math.cos(i * 1.3) * 0.02); v.scale.setScalar(0.6 + f * 1.6); v.material.opacity = 0.2 * (1 - f); } });
      });
    });
  }
  /** E na cafeteira: jarra (pegar), ligar/desligar, água, pó, ver por dentro. Com a jarra na mão: encaixe na chapa. */
  function instalarCaf() {
    const O = window.ObjDet, CC = window.CatalogoCasa, I = window.Interacao, M = window.MaoItens, Lq = window.Liquido; if (!O || !O.REG || !O.REG.cafeteira || !CC || !CC.reg || !I || !M || !Lq) return false;
    if (!O.REG['jarra-cafe363']) {
      CC.reg('jarra-cafe363', { rotulo: 'Jarra de vidro da cafeteira (1,2 L)', icone: '☕', cat: 'cozinha', mao: true, nomeMao: 'a jarra de café', modelos: { padrao: { rotulo: 'Jarra de vidro com tampa e alça — 1,2 L', info: 'Despeje nas xícaras/canecas (E com a jarra na mão, mirando a xícara); devolva à chapa da cafeteira', w: 0.15, d: 0.2, h: 0.15, build: (P, c) => { jarraGeo(P, c.K, 0, -0.012, 0, 0, false); Lq.desenhar(P, c, perfilJarra().map(([r, y]) => [r - 0.0025, Math.max(0.004, y)]).slice(0, 6), 0, -0.012, { seg: 26 }); } } } });
      Lq.registrar('jarra-cafe363', { cap: CAF.cap, tipoPadrao: 'cafe' });
    }
    const M0 = O.REG.cafeteira.modelos;
    if (!M0.eletrica._got363) { Object.assign(M0.eletrica, { _got363: true, rotulo: 'Cafeteira elétrica de gotejamento (jarra de vidro 1,2 L) — 20 × 26 × 33 cm', info: 'Faz café de verdade: água no reservatório, pó no filtro, jarra na chapa, E → ligar. Pegue a jarra e sirva nas xícaras. "Ver por dentro" mostra o tubo aquecido, a resistência, o termostato e os fios.', w: CAF.W, d: CAF.D, h: CAF.H, build: cafeteiraGot, depois: depoisCaf }); }
    const ehGot = (o) => o && o.tipo === 'cafeteira' && ((O.modeloDe && O.modeloDe(o)) || o.modelo || 'eletrica') === 'eletrica';
    /* a ação antiga "fazer café" (instantânea) não vale para esta cafeteira */
    (I.handlers || []).forEach((h) => { if (h.id === 'eletro' && !h._caf363) { const a0 = h.alvo; h._caf363 = true; h.alvo = function (m, v) { if (m && ehGot(m.obj)) return null; return a0.call(this, m, v); }; } });
    const loc = (m) => { if (!m.raiz || !m.ponto) return null; const p = m.raiz.worldToLocal(m.ponto.clone()); return p; };
    I.registrar({ id: 'cafe363', prioridade: 27, alvo(m, view) {
      const o = m && m.obj; if (!ehGot(o) || m.dist > 2.6) return null; const s = cafCfg(o), p = loc(m), zJ = -CAF.D / 2 + 0.16;
      if (p && s.jarra && p.y < CAF.hb + 0.15 && p.z > zJ - 0.09) return { rotulo: 'pegar a jarra' + (s.cafe > 0.01 ? ' (' + Math.round(s.cafe * CAF.cap * 1000) + ' mL de café)' : ' (vazia)'), executar: () => {
        const nivel = s.cafe; gravarCaf(o, { jarra: false, cafe: 0 }); M.segurar(view || window.View3D, 'jarra-cafe363', { modelo: 'padrao', liquido: { tipo: 'cafe', nivel } }, { desfazer: () => gravarCaf(o, { jarra: true, cafe: nivel }) });
      } };
      if (!s.ligado) { const falta = s.agua < 0.01 ? 'falta água' : s.po !== 1 ? (s.po === 2 ? 'troque a borra por pó novo' : 'falta pó no filtro') : !s.jarra ? 'falta a jarra na chapa' : ''; return { rotulo: 'ligar a cafeteira' + (falta ? ' (' + falta + ')' : ''), executar: () => { gravarCaf(o, { ligado: true }); bipCaf(o, 1); if (falta) toast('⚠️ Ligada, mas ' + falta + '.'); } }; }
      return { rotulo: 'desligar a cafeteira', executar: () => gravarCaf(o, { ligado: false }) };
    } });
    I.registrar({ id: 'cafe363-agua', prioridade: 26, alvo(m) { const o = m && m.obj; if (!ehGot(o) || m.dist > 2.6) return null; const s = cafCfg(o); if (s.agua > 0.98) return null; return { rotulo: 'encher o reservatório com água (' + Math.round((1 - s.agua) * CAF.cap * 1000) + ' mL)', executar: () => { gravarCaf(o, { agua: 1 }); toast('💧 Reservatório cheio: 1,2 L (≈ 10 xícaras).'); } }; } });
    I.registrar({ id: 'cafe363-po', prioridade: 26, alvo(m) { const o = m && m.obj; if (!ehGot(o) || m.dist > 2.6) return null; const s = cafCfg(o); if (s.po === 1) return null; return { rotulo: s.po === 2 ? 'jogar a borra fora e pôr pó novo (filtro de papel)' : 'pôr pó de café no filtro (≈ 70 g)', executar: () => gravarCaf(o, { po: 1 }) }; } });
    I.registrar({ id: 'cafe363-raiox', prioridade: 25, alvo(m) { const o = m && m.obj; if (!ehGot(o) || m.dist > 2.6) return null; const s = cafCfg(o); return { rotulo: s.raioX ? 'fechar a carcaça (opaca)' : 'ver por dentro (carcaça transparente)', executar: () => gravarCaf(o, { raioX: !s.raioX }) }; } });
    if (M.registrarAlvos && !M._caf363) { M._caf363 = true; M.registrarAlvos((view, tipo, mao) => {
      if (tipo !== 'jarra-cafe363') return []; const eng = view._engine, T = eng.THREE, out = [];
      CAFS.forEach((R) => { const s = cafCfg(R.o); if (s.jarra || !R.g.parent) return; R.g.updateMatrixWorld(true); const w = R.g.localToWorld(new T.Vector3(0, CAF.hb + 0.004, -CAF.D / 2 + 0.16)), q = R.g.getWorldQuaternion(new T.Quaternion());
        out.push({ w, q, rotulo: 'chapa da cafeteira', acao: 'Devolver a jarra à cafeteira', encaixar: (d) => { const L = d && d.liquido; gravarCaf(R.o, { jarra: true, cafe: L && /cafe/.test(L.tipo || 'cafe') ? +L.nivel || 0 : 0 }); } }); });
      /* com água num recipiente: despejar no reservatório */
      return out;
    }); }
    return true;
  }
  if (!instalarCaf()) { let n = 0; const t = setInterval(() => { if (instalarCaf() || ++n > 60) clearInterval(t); }, 250); }

  // ─────────────────────────── tipo antigo 'lavadora' → 'maquina-lavar' ───────────────────────────
  /* "há uma 'Lavadora', porém, no 3D, aparece apenas como uma caixa" — o exemplo 361 usava o tipo 'lavadora', que não existe no catálogo
     (virava a caixa genérica). O exemplo foi corrigido e mapas que tenham esse tipo são convertidos ao abrir. */
  function instalarAlias() {
    const Mp = window.Mapping; if (!Mp || !Mp.ensureNewFields || Mp._alias363) return !!(Mp && Mp._alias363); Mp._alias363 = true;
    const f0 = Mp.ensureNewFields;
    Mp.ensureNewFields = function (map) { try { (map && map.objects || []).forEach((o) => { if (o && o.tipo === 'lavadora') { o.tipo = 'maquina-lavar'; if (!o.modelo) o.modelo = 'superior_digital'; } }); } catch (e) { /* ignora */ } return f0.apply(this, arguments); };
    return true;
  }
  if (!instalarAlias()) { let n = 0; const t = setInterval(() => { if (instalarAlias() || ++n > 40) clearInterval(t); }, 250); }

  // ─────────────────────────── piso modular: o módulo retirado vai para a mão ───────────────────────────
  /* Limitação do lote H (362ª): "O módulo retirado some em vez de ficar largado ao lado" → "não deve desaparecer, deve poder pegar e depositar
     em algum lugar". Agora: E num módulo → a ventosa tira o módulo e ele fica NA MÃO (fantasma na mira); E longe de um vão deixa o módulo no
     cenário (objeto 'modulo-piso363', que pode ser pego de novo); mirando um vão vazio de qualquer piso elevado, E encaixa; Esc devolve ao
     lugar de onde saiu. Vão vazio sem módulo na mão: a ação avisa que é preciso trazer um. */
  const texPM = (K, perf) => K.textura(perf ? 'pmPerf362' : 'pmLisa362', (g, w, h) => { g.fillStyle = perf ? '#c9cbc7' : '#d9dad6'; g.fillRect(0, 0, w, h); if (perf) { g.fillStyle = '#26282a'; for (let y = 10; y < h - 6; y += 8) for (let x = 10; x < w - 6; x += 8) { g.beginPath(); g.arc(x, y, 2.6, 0, Math.PI * 2); g.fill(); } } g.strokeStyle = '#8a8c88'; g.lineWidth = 3; g.strokeRect(1, 1, w - 2, h - 2); }, 128, 128);
  function moduloSolto(P, c, tp) {
    if (window.PisoModulos364) { PisoModulos364.desenhar(P, c.K, c.T, tp, 0, 0.017, 0, 0.598, 0.598, 0.03); return; }   /* [364ª G] todos os tipos */
    const { K, T } = c, esp = 0.03, g = new T.BoxGeometry(0.598, esp, 0.598); P.add(g, texPM(K, tp === 'perf'), 0, esp / 2, 0);
    P.caixa(0.598, 0.004, 0.598, 0, 0.002, 0, K.metal(0x8f9499, 0.4), { semArred: true });   /* chapa de aço por baixo */
    if (tp === 'abert') { P.caixa(0.13, 0.002, 0.035, 0, esp + 0.0005, -0.24, K.plastico(0x1a1a1a, 0.8), { semArred: true }); P.caixa(0.1, 0.002, 0.012, 0, esp + 0.0008, -0.24, K.plastico(0x050505), { semArred: true }); }
  }
  function instalarPM() {
    const O = window.ObjDet, I = window.Interacao, M = window.MaoItens, H = window.Objetos362H; if (!O || !O.REG || !O.REG['piso-modular362'] || !I || !I.registrar || !M || !M.segurar || !H) return false;
    Object.values(O.REG['piso-modular362'].modelos).forEach((md) => { if (md._ref363) return; md._ref363 = true; const d0 = md.depois; md.depois = function (g, c) { if (c && c.obj) g.userData.objRef = c.obj; if (d0) return d0.apply(this, arguments); }; });   /* o grupo guarda o objeto (a mão acha os vãos por ele) */
    if (!O.REG['modulo-piso363']) O.registrar('modulo-piso363', { rotulo: 'Módulo de piso elevado 60 × 60 cm (solto)', padrao: 'lisa', icone: '▦', mao: true, nomeMao: 'o módulo do piso', modelos: {
      lisa: { rotulo: 'Módulo liso 60 × 60 × 3 cm', w: 0.6, d: 0.6, h: 0.034, build: (P, c) => moduloSolto(P, c, 'lisa') },
      perf: { rotulo: 'Módulo perfurado (insuflamento) 60 × 60 × 3 cm', w: 0.6, d: 0.6, h: 0.034, build: (P, c) => moduloSolto(P, c, 'perf') },
      abert: { rotulo: 'Módulo com abertura para a mão 60 × 60 × 3 cm', w: 0.6, d: 0.6, h: 0.034, build: (P, c) => moduloSolto(P, c, 'abert') } } });
    /* [364ª G] "Cada um dos módulos deve existir como objeto individual (no catálogo)": um modelo por tipo pesquisado */
    { const PM = window.PisoModulos364, md = O.REG['modulo-piso363'].modelos; if (PM) PM.ORDEM.forEach((k) => { md[k] = { rotulo: 'Módulo 60 × 60 × 3 cm — ' + PM.TIPOS[k].rot, w: 0.6, d: 0.6, h: 0.034, build: (P, c) => moduloSolto(P, c, k) }; }); O.REG['modulo-piso363'].rotulo = 'Módulo de piso elevado 60 × 60 cm (solto) — ' + (PM ? PM.ORDEM.length : 3) + ' tipos'; }
    const gravar = (o, s) => { if (I.gravarObj) I.gravarObj(o.id, { pm362: s }); try { const E = window.View3D && View3D._engine, oe = E && (E.mapData.objects || []).find((x) => x.id === o.id); if (oe) { oe.pm362 = JSON.parse(JSON.stringify(s)); if (window.InfraTipos && InfraTipos.refazer) InfraTipos.refazer(o.id); else E.rebuildObjectIncremental(oe); } } catch (e) { /* ignora */ } };
    const tipoDe = (s, cel) => (H.tipoCel ? H.tipoCel(s, cel) : cel.cortado ? 'lisa' : (s.tipos[cel.k] || (s.padrao === 'lisa' ? 'lisa' : H.tipoPad(cel.i, cel.j))));
    const parados = (s) => new Set(Array.isArray(s.parados364) ? s.parados364 : s.removidos || []);   /* [364ª G] módulos largados ao lado / flutuando */
    I.registrar({ id: 'pm363-modulo', prioridade: 25, alvo(m, view) {
      const o = m && m.obj; if (!o || o.tipo !== 'piso-modular362' || m.dist > 3.5 || !m.raiz || !m.ponto) return null;
      if (m.parte && String(m.parte).indexOf('pm364:') === 0) { if (M.segurando && M.segurando()) return null; const k = String(m.parte).slice(6), s0 = H.pmCfg(o), cel0 = H.celulas(+o.largura || 3.6, +o.profundidade || 3.6, (s0.recortes || []).filter((r) => Array.isArray(r) && r.length === 4)).find((q) => q.k === k); if (!cel0) return null;
        return { rotulo: 'pegar o módulo (fica na mão)', executar: () => { const pq = parados(s0); pq.delete(k); gravar(o, Object.assign({}, s0, { parados364: [...pq] })); M.segurar(view || window.View3D, 'modulo-piso363', { modelo: tipoDe(s0, cel0) }, { desfazer: () => { const s2 = H.pmCfg(o), p2 = parados(s2); p2.add(k); gravar(o, Object.assign({}, s2, { parados364: [...p2] })); } }); } }; }
      const p = m.raiz.worldToLocal(m.ponto.clone()), cel = H.celulaEm(o, p.x, p.z); if (!cel) return null;
      const s = H.pmCfg(o), fora = (s.removidos || []).includes(cel.k);
      if (fora) { if (M.segurando && M.segurando()) return null; return { rotulo: 'vão sem módulo — traga um módulo (pegue um solto) e encaixe aqui', executar: () => toast('▦ Pegue um módulo solto (E nele) e, com ele na mão, mire este vão e aperte E.', 2600) }; }
      return { rotulo: 'retirar o módulo (ventosa) — fica na mão', executar: () => {
        const tp = tipoDe(s, cel), r = new Set(s.removidos || []), pq = parados(s); r.add(cel.k); pq.delete(cel.k); gravar(o, Object.assign({}, s, { removidos: [...r], parados364: [...pq] }));
        M.segurar(view || window.View3D, 'modulo-piso363', { modelo: tp }, { desfazer: () => { const s2 = H.pmCfg(o), r2 = new Set(s2.removidos || []); r2.delete(cel.k); gravar(o, Object.assign({}, s2, { removidos: [...r2] })); } });
      } };
    } });
    if (M.registrarAlvos && !M._pm363) { M._pm363 = true; M.registrarAlvos((view, tipo) => {
      if (tipo !== 'modulo-piso363') return []; const eng = view._engine, T = eng.THREE, out = [];
      (eng._group.children || []).forEach((root) => { const o = root.userData && root.userData.objRef; if (!o || o.tipo !== 'piso-modular362') return;
        const s = H.pmCfg(o); if (!(s.removidos || []).length) return; const W = +o.largura || 3.6, D = +o.profundidade || 3.6, hT = Math.max(0.08, +o.altura || 0.3), rec = (s.recortes || []).filter((r) => Array.isArray(r) && r.length === 4);
        root.updateMatrixWorld(true); const q = root.getWorldQuaternion(new T.Quaternion());
        const pq0 = parados(s); H.celulas(W, D, rec).forEach((cel) => { if (!(s.removidos || []).includes(cel.k) || pq0.has(cel.k)) return; const [x0, x1, z0, z1] = cel.r, w = root.localToWorld(new T.Vector3((x0 + x1) / 2, hT - 0.03, (z0 + z1) / 2));
          out.push({ w, q, rotulo: 'vão do piso elevado', acao: 'Encaixar o módulo no vão' + (cel.cortado ? ' (o módulo é cortado na medida)' : ''), encaixar: (d) => { const s2 = H.pmCfg(o), r2 = new Set(s2.removidos || []), p2 = parados(s2); r2.delete(cel.k); if (p2.has(cel.k)) { p2.delete(cel.k); s2.parados364 = [...p2]; } const tps = Object.assign({}, s2.tipos); if (!cel.cortado && d && d.modelo) tps[cel.k] = d.modelo; gravar(o, Object.assign({}, s2, { removidos: [...r2], tipos: tps })); toast('▦ Módulo encaixado.'); } }); });
      });
      return out;
    }); }
    return true;
  }
  if (!instalarPM()) { let n = 0; const t = setInterval(() => { if (instalarPM() || ++n > 60) clearInterval(t); }, 250); }

  // ─────────────────────────── roupas: dobrar / estender e acomodar no roupeiro ───────────────────────────
  /* "As roupas devem poder ser estendíveis, dobráveis, movíveis e se acomodar em ambientes (por exemplo, o roupeiro para não atravessar as suas
     portas e paredes)" — E numa roupa: dobrar/estender (troca o modelo pelo par dobrado/estendido, com as medidas dele); ao deixar uma roupa
     (da mão) dentro do roupeiro, ela é dobrada se estendida não couber e fica dentro do vão (longe das portas e das laterais). */
  const PAR_ROUPA = { calca_jeans: 'calca_dobrada', calca_social: 'calca_dobrada', camiseta: 'camiseta_dobrada', camiseta_estampa: 'camiseta_dobrada', blusao: 'blusao_dobrado', manta: 'manta_dobrada', jaqueta_jeans: 'blusao_dobrado', corta_vento: 'blusao_dobrado', moletom: 'blusao_dobrado' };
  const VOLTA = { calca_dobrada: 'calca_jeans', camiseta_dobrada: 'camiseta', blusao_dobrado: 'blusao', manta_dobrada: 'manta' };
  function trocarModeloRoupa(o, novo) {
    const d = window.ObjDet && ObjDet.REG.roupa, md = d && d.modelos[novo]; if (!md) return;
    const patch = { modelo: novo, largura: md.w, profundidade: md.d, altura: md.h, roupaOrig363: o.roupaOrig363 || o.modelo };
    try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, patch); else Object.assign(o, patch); } catch (e) { Object.assign(o, patch); }
    try { const V = window.View3D, E = V && V._engine, oo = E && (E.mapData.objects || []).find((x) => x.id === o.id); if (oo) { Object.assign(oo, patch); E.rebuildObjectIncremental(oo); } } catch (e) { /* ignora */ }
  }
  function dentroRoupeiro(map, o) {
    const ang = (a) => (+a || 0) * Math.PI / 180;
    return (map && map.objects || []).find((r) => { if (r.tipo !== 'roupeiro' || !(window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(r, o) : (r.piso || 0) === (o.piso || 0))) return false; const a = ang(r.angulo), dx = o.x - r.x, dz = o.y - r.y, lx = dx * Math.cos(a) + dz * Math.sin(a), lz = -dx * Math.sin(a) + dz * Math.cos(a); return Math.abs(lx) < (+r.largura || 1) / 2 && Math.abs(lz) < (+r.profundidade || 0.55) / 2; }) || null;
  }
  function instalarRoupa() {
    const I = window.Interacao, M = window.MaoItens; if (!I || !I.registrar || !M || !M.criarObjeto) return false;
    I.registrar({ id: 'roupa363', prioridade: 27, alvo(m) {
      const o = m && m.obj; if (!o || o.tipo !== 'roupa' || m.dist > 2.6) return null; const md = o.modelo, dob = PAR_ROUPA[md], est = VOLTA[md] && (o.roupaOrig363 && !VOLTA[o.roupaOrig363] ? o.roupaOrig363 : VOLTA[md]);
      if (dob) return { rotulo: 'dobrar a roupa', executar: () => trocarModeloRoupa(o, dob) };
      if (est) return { rotulo: 'estender a roupa', executar: () => trocarModeloRoupa(o, est) };
      return null;
    } });
    if (!M._roupa363) { M._roupa363 = true; const c0 = M.criarObjeto; M.criarObjeto = function (view, dados) {
      const o = c0.apply(this, arguments); try {
        if (o && o.tipo === 'roupa' && view && view._map) { const r = dentroRoupeiro(view._map, o); if (r) {
          const a = (+r.angulo || 0) * Math.PI / 180, iw = (+r.largura || 1) / 2 - 0.04, id = (+r.profundidade || 0.55) / 2 - 0.05, dx = o.x - r.x, dz = o.y - r.y;
          let lx = dx * Math.cos(a) + dz * Math.sin(a), lz = -dx * Math.sin(a) + dz * Math.cos(a);
          if (PAR_ROUPA[o.modelo] && ((+o.largura || 0) > iw * 2 || (+o.profundidade || 0) > id * 2)) trocarModeloRoupa(o, PAR_ROUPA[o.modelo]);
          const hw = (+o.largura || 0.3) / 2, hd2 = (+o.profundidade || 0.3) / 2; lx = Math.max(-iw + hw, Math.min(iw - hw, lx)); lz = Math.max(-id + hd2, Math.min(id - hd2, lz));
          o.x = r.x + lx * Math.cos(a) - lz * Math.sin(a); o.y = r.y + lx * Math.sin(a) + lz * Math.cos(a); o.angulo = r.angulo || 0;
          try { const E = view._engine, oo = E && (E.mapData.objects || []).find((x) => x.id === o.id); if (oo) { Object.assign(oo, { x: o.x, y: o.y, angulo: o.angulo }); E.rebuildObjectIncremental(oo); } if (window.DB) DB.saveMap(view._map); } catch (e) { /* ignora */ }
          toast('👕 Roupa guardada no roupeiro' + (PAR_ROUPA[o.modelo] ? '' : ' (dobrada para caber)') + '.');
        } }
      } catch (e) { /* ignora */ }
      return o;
    }; }
    return true;
  }
  if (!instalarRoupa()) { let n = 0; const t = setInterval(() => { if (instalarRoupa() || ++n > 60) clearInterval(t); }, 250); }

  // ─────────────────────────── Escada de Jacó: E em qualquer parte liga/desliga ───────────────────────────
  /* "Sobre o objeto 'Escada de Jacó', deve ser possível interagir (fazê-lo funcionar)." — o liga/desliga era só o interruptor de 2 × 1 cm na
     frente da tábua (difícil de mirar); agora E (ou duplo clique) em qualquer parte da caixa liga e desliga, com o zumbido do arco. */
  function instalarJaco() {
    const I = window.Interacao; if (!I || !I.registrar || !I.alternarMovel) return false;
    I.registrar({ id: 'jaco363', prioridade: 26, alvo(m) {
      const o = m && m.obj; if (!o || o.tipo !== 'escada-jaco-357' || m.dist > 3 || !m.raiz) return null; let liga = null; m.raiz.traverse((x) => { if (x.userData && x.userData.odMovel && x.userData.odMovel.chave === 'liga') liga = x; });
      if (!liga) return null; const on = window.ObjDet && ObjDet.poseAberta(o, liga.userData.odMovel);
      return { rotulo: on ? 'desligar a Escada de Jacó' : 'ligar a Escada de Jacó (alta tensão: o arco sobe entre os fios)', executar: () => { I.alternarMovel(liga); zumbido(o, !on); } };
    } });
    return true;
  }
  const ZUMB = new Map();
  function zumbido(o, liga) {
    try {
      const A = window.UnifiedAudioManager; if (!A || !A.createSpatialSource) return;
      const id0 = ZUMB.get(o.id); if (id0) { try { A.remover(id0); } catch (e) { /* ignora */ } ZUMB.delete(o.id); }
      if (!liga) return;
      const id = A.createSpatialSource(o.id, (ctx, dest) => { const os = ctx.createOscillator(), g = ctx.createGain(), ns = ctx.createOscillator(), g2 = ctx.createGain(); os.type = 'sawtooth'; os.frequency.value = 120; g.gain.value = 0.05; ns.type = 'square'; ns.frequency.value = 3700; g2.gain.value = 0.006; os.connect(g); ns.connect(g2); g.connect(dest); g2.connect(dest); os.start(); ns.start(); return { parar() { try { os.stop(); ns.stop(); } catch (e) { /* ignora */ } }, dur: 1e9 }; }, { continuo: true, cat: 'efeitos', rotulo: 'zumbido da Escada de Jacó', vol: 0.8, refDistance: 1.5 });
      if (id) ZUMB.set(o.id, id);
    } catch (e) { /* ignora */ }
  }
  if (!instalarJaco()) { let n = 0; const t = setInterval(() => { if (instalarJaco() || ++n > 60) clearInterval(t); }, 250); }

  window.Objetos363E = { piaCozinha, tanque, lavatorio, bancada, cafeteiraGot, cafCfg };
})();
