/* =====================================================================================================================
 * js/objetos/od-vaso-detalhado.js — [223ª rodada] VASO SANITÁRIO DETALHADO (window.VasoDetalhado).
 *
 * Pedido: "os objetos que são vaso sanitário devem poder mudar de cor de acordo com a cor que se coloca nas propriedades. Refaça a pesquisa
 * [...] coloque mais detalhes e todas as partes do vaso: a parte interna, encaixe para cano, anel de vedação, botão alavanca de
 * funcionamento ou cordinha. Na caixa, boia, mecanismo de saída, mecanismo de entrada, tubo de ladrão, além de outras. O Assento e a Tampa
 * devem assemelhar-se ao que é no real. Atualmente, parece um toroide com seção transversal circular. A tampa deve poder ser
 * removível/colocável nas configurações e se poder abrir/fechar a tampa. Também, poder dar a descarga (por botão ou cordinha, dependendo do
 * modelo) e ter uma sistemática de água (com renderização extremamente simples para a água cristalina). Tome cuidado com o z-fighting."
 *
 * Usado pelo BathroomSanitarySystem (B.vaso_caixa_acoplada / B.vaso_valvula / B.vaso_caixa_elevada) — que também serve ao tipo antigo
 * "vaso-sanitario" do catálogo (ObjDet delega para os tipos do banheiro). Convenção do motor: frente = +z, costas na parede (z = −D/2),
 * y = 0 na base. Medidas e fontes: assets/pesquisas/pesquisa-objetos-detalhados.md, seção 36.
 *
 * PEÇAS
 *   Louça (cor = cor do objeto): bacia (perfil de revolução oval: pé, bojo, borda achatada e o poço por dentro, numa peça só), corpo traseiro
 *   (esconde o sifão), sifão interno em "S" (com o selo d'água), furos de lavagem sob a borda, saída do sifão no fundo, capas dos parafusos
 *   de fixação; caixa acoplada OCA (paredes de 1 cm) com tampa removível.
 *   Assento e tampa: contorno "ovo" (superelipse, traseira mais reta junto das dobradiças) extrudado com borda arredondada (bevel) — nada de
 *   toro; abertura oval no assento, 4 batentes de borracha, 2 dobradiças; tampa abre/fecha (eixo das dobradiças) e pode ser retirada.
 *   Caixa acoplada (por dentro): água, válvula de ENTRADA (torre + boia de copo que sobe e desce), válvula de SAÍDA (torre com o obturador de
 *   borracha), TUBO LADRÃO (extravasor, 2,5 cm acima do nível), tubo de reposição, hastes do botão duplo 3/6 L, parafusos e anel de vedação
 *   da caixa, engate flexível e registro na parede.
 *   Piso: flange + ANEL DE VEDAÇÃO de PVC flexível (DN 100) e o tubo de esgoto descendo (aparece com "raio-X" ou no subsolo).
 *   Válvula de descarga: placa com tecla na parede, tubo de ligação com canopla até a entrada da bacia.
 *   Caixa elevada (CORDINHA): caixa plástica a 1,80 m, tubo de descida, alavanca e cordinha com puxador; por dentro, boia de bola e sino.
 * OPÇÕES (obj.sanit): tampa (padrão true) · tampaAberta · assentoLevantado · tampaCaixa (padrão true) · raioX (louça translúcida).
 * DESCARGA: VasoDetalhado.descarga(obj) — botão afunda / cordinha desce / tecla afunda; o obturador levanta, a caixa esvazia e enche de novo
 * (boia acompanha), e na bacia a água gira, sobe, desce e volta ao nível (disco transparente simples + um anel girando).
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  const vivos = new Map();   /* obj.id → { partes } da última construção (para a animação da descarga) */

  /* ───────── helpers geométricos ───────── */
  /** Contorno "ovo" (superelipse): traseira (z < 0) mais quadrada, frente redonda. Devolve [{x,z}] no sentido anti-horário. */
  function contornoOvo(a, b, n, nTras, desloc) {
    const pts = [];
    for (let i = 0; i < n; i++) {
      const t = (i / n) * TAU, c = Math.cos(t), s = Math.sin(t), e = s < 0 ? nTras : 2.2;
      pts.push({ x: a * Math.sign(c) * Math.pow(Math.abs(c), 2 / e), z: (desloc || 0) + b * Math.sign(s) * Math.pow(Math.abs(s), 2 / e) });
    }
    return pts;
  }
  /** Placa horizontal com furo opcional, borda arredondada; base em y = 0, espessura h. */
  function placa(T, ext, furo, h, bevel) {
    const sh = new T.Shape(ext.map((p) => new T.Vector2(p.x, -p.z)));
    if (furo) sh.holes.push(new T.Path(furo.slice().reverse().map((p) => new T.Vector2(p.x, -p.z))));
    const g = new T.ExtrudeGeometry(sh, { depth: Math.max(0.002, h - 2 * bevel), bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 6 });
    g.rotateX(-Math.PI / 2); g.translate(0, bevel, 0);
    return g;
  }
  /** Caixa de cantos verticais arredondados (y de 0 a h). */
  function caixaArred(T, w, d, h, r) {
    r = Math.min(r, w / 2 - 0.001, d / 2 - 0.001);
    const s = new T.Shape(), x = w / 2, z = d / 2;
    s.moveTo(-x + r, -z); s.lineTo(x - r, -z); s.quadraticCurveTo(x, -z, x, -z + r); s.lineTo(x, z - r); s.quadraticCurveTo(x, z, x - r, z); s.lineTo(-x + r, z); s.quadraticCurveTo(-x, z, -x, z - r); s.lineTo(-x, -z + r); s.quadraticCurveTo(-x, -z, -x + r, -z);
    const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 5 }); g.rotateX(-Math.PI / 2); return g;
  }
  /** Junta várias geometrias (posição/normal) numa só — menos draw calls para as peças pequenas repetidas. */
  function juntar(T, geos) {
    const pos = [], nor = [];
    geos.forEach((g0) => { const g = g0.index ? g0.toNonIndexed() : g0; const p = g.attributes.position.array, n = g.attributes.normal.array; for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(n[i]); } if (g !== g0) g.dispose(); g0.dispose(); });
    const out = new T.BufferGeometry(); out.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); out.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); out.computeBoundingSphere(); return out;
  }
  /* [253ª] "a tampa e o assento devem ficar Low poly também, quando esta opção estiver habilitada" — o contorno do assento/tampa é uma lista
     de pontos (não uma curva), então o LowPoly (que limita os segmentos das CURVAS das extrusões) não o reduzia: com "Modelos 3D › poucos
     polígonos" ligado, o contorno passa a ter 12 pontos (furo do assento: 10), como as outras peças low poly. */
  const nLP = (n) => (window.LowPoly && window.LowPoly.ativo) ? Math.min(n, n > 50 ? 12 : 10) : n;
  const corDe = (o) => (o && typeof o.cor === 'string' && /^#[0-9a-fA-F]{6}$/.test(o.cor)) ? parseInt(o.cor.slice(1), 16) : null;
  const opc = (o) => Object.assign({ tampa: true, tampaAberta: false, assentoLevantado: false, tampaCaixa: true, raioX: false, alertaNBR: false, aroLavagem: false, corAssento: '', haste: true, corpoTraseiro: true, pesAssento: true }, (o && o.sanit) || {});

  function materiais(K, o) {
    const T = K.T, cor = corDe(o), op = opc(o);
    const louca = K.louca(cor == null ? undefined : cor);
    if (op.raioX && !K.wf) { louca.transparent = true; louca.opacity = 0.26; louca.depthWrite = false; }
    /* [227ª] "Deve ser possível colocar assento e tampa de outra cor, por exemplo, marrom." — sanit.corAssento (vazio = acompanha a louça) */
    const corA = (typeof op.corAssento === 'string' && /^#[0-9a-fA-F]{6}$/.test(op.corAssento)) ? parseInt(op.corAssento.slice(1), 16) : null;
    const plastico = K.plast(corA != null ? corA : (cor == null ? 0xf7f7f5 : cor));   /* assento/tampa acompanham a cor da louça (ou a própria) */
    const agua = K.wf ? K.plast(0x9cc6dd) : new T.MeshStandardMaterial({ color: 0xd2ecf7, roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.42, depthWrite: false });
    const escuro = K.escuro(), borracha = K.plast(0x2b2f33), vermelho = K.plast(0xc0392b), branco = K.plast(0xeef0f2), cromo = K.cromo(), pvc = K.pvc();
    return { louca, plastico, agua, escuro, borracha, vermelho, branco, cromo, pvc };
  }

  /* ───────── bacia (comum aos 3 modelos) ───────── */
  const ESC_Z = 1.32;   /* bacia oval: o perfil de revolução é esticado no eixo z */
  function bacia(K, add, g, o, M, zc, zParede, op, modelo) {
    const T = K.T, parts = {};
    /* perfil único (raio, y): pé → bojo → borda achatada → poço (por dentro) até a saída do sifão */
    const prof = [[0.112, 0.0], [0.104, 0.06], [0.099, 0.16], [0.112, 0.225], [0.145, 0.275], [0.172, 0.325], [0.184, 0.365], [0.185, 0.388], [0.181, 0.398], [0.172, 0.402], [0.152, 0.402], [0.142, 0.396],
      [0.134, 0.378], [0.12, 0.345], [0.098, 0.31], [0.074, 0.282], [0.052, 0.262], [0.038, 0.248], [0.026, 0.24]].map(([r, y]) => new T.Vector2(r, y));
    const bowl = add(new T.LatheGeometry(prof, 40), M.louca, 0, 0, zc, 'louca'); bowl.scale.z = ESC_Z; bowl.material.side = T.DoubleSide;
    /* corpo traseiro (envolve o sifão e faz a ligação com a parede/caixa) */
    /* embaixo (até 30 cm) vai por baixo da bacia, da largura do pé; em cima fica atrás do poço (não entra na bacia) */
    /* [227ª] "As caixas, na parte de trás dos vasos sanitários, estão saindo para fora e adentrando na parte onde fica a água. Remodele esta
       parte." — CAUSA: o bloco de baixo subia até 30 cm e ia até 5 cm do centro da bacia (o topo dele aparecia DENTRO do poço, sob a água) e o
       de cima ia até 19 cm do centro (a boca da bacia tem 20 cm de raio no sentido da profundidade). Agora são 3 faixas que só chegam até
       a PAREDE da louça em cada altura: pé (até 23,5 cm de altura, por baixo do poço), meio (até 13,5 cm do centro, fora do poço) e topo
       (até 21,2 cm do centro, dentro da espessura da borda — entre a boca de 20 cm e o contorno externo de 24 cm). Sem nada no poço. */
    const zA = zParede + (modelo === 'acoplada' ? 0.005 : 0.012), topo = modelo === 'acoplada' ? 0.405 : 0.37;
    const zB1 = zc - 0.03, zBm = zc - 0.135, zB2 = zc - 0.212;
    if (modelo !== 'externa') add(caixaArred(T, 0.205, zB1 - zA, 0.235, 0.05), M.louca, 0, 0, (zA + zB1) / 2, 'louca');   /* [253ª] o modelo de caixa externa tem pé próprio (sifão aparente) */
    /* [227ª] "Alguns vasos sanitários não têm aquela caixa atrás [...] fica o cano que desce a água com uma curva naquela parte" — sanit.corpoTraseiro=false: sem o bloco de trás (só o pé) */
    if ((op.corpoTraseiro !== false || modelo === 'acoplada') && modelo !== 'externa') {
      if (zBm > zA) add(caixaArred(T, 0.215, zBm - zA, 0.3 - 0.235, 0.04), M.louca, 0, 0.235, (zA + zBm) / 2, 'louca');
      if (zB2 > zA) add(caixaArred(T, 0.235, zB2 - zA, topo - 0.3, 0.05), M.louca, 0, 0.3, (zA + zB2) / 2, 'louca');
    }
    parts.zEntradaBacia = zc - 0.235;   /* fundo da bacia por fora, na altura da entrada de água — onde os tubos de ligação encostam */
    /* furos de lavagem sob a borda (14) — esferas escuras meio embutidas na louça: sem plano coplanar, sem z-fighting */
    const furos = [];
    for (let i = 0; i < 14; i++) { const t = (i / 14) * TAU; const s = new T.SphereGeometry(0.0045, 6, 4); s.translate(Math.cos(t) * 0.137, 0.389, zc + Math.sin(t) * 0.137 * ESC_Z); furos.push(s); }
    add(juntar(T, furos), M.escuro, 0, 0, 0, 'furosLavagem');
    /* [227ª] "alguns modelos têm uma saia (anel de lavagem) voltada para dentro" — aro (rebordo) interno: aba de louça que desce por dentro
       da borda e esconde o canal de lavagem; a água sai pelos furos debaixo dela. Opcional (sanit.aroLavagem); sem ele = bacia "rimless". */
    if (op.aroLavagem) {
      const aro = add(new T.LatheGeometry([[0.153, 0.401], [0.134, 0.397], [0.124, 0.386], [0.125, 0.372], [0.134, 0.369], [0.141, 0.381], [0.150, 0.390], [0.153, 0.401]].map(([r, y]) => new T.Vector2(r, y)), 40), M.louca, 0, 0, zc, 'aroLavagem');
      aro.scale.z = ESC_Z; aro.material.side = T.DoubleSide;
    }
    /* saída do sifão no fundo do poço (vista através da água) e jato do sifão */
    const saida = add(new T.CircleGeometry(0.03, 20), M.escuro, 0, 0.2425, zc - 0.012, 'saidaSifao'); saida.rotation.x = -Math.PI / 2; saida.scale.y = 1.15;
    /* água: disco transparente no nível do selo hídrico (+ anel que gira durante a descarga) */
    const agua = add(new T.CircleGeometry(1, 36), M.agua, 0, 0.268, zc - 0.006, 'agua'); agua.rotation.x = -Math.PI / 2; agua.scale.set(0.072, 0.072 * ESC_Z * 0.98, 1); agua.renderOrder = 2;
    const giro = add(new T.RingGeometry(0.55, 0.95, 32, 1, 0, TAU * 0.8), M.agua.clone(), 0, 0.27, zc - 0.006, 'aguaGiro'); giro.rotation.x = -Math.PI / 2; giro.scale.set(0.09, 0.09 * ESC_Z, 1); giro.visible = false; giro.renderOrder = 3;
    parts.agua = agua; parts.giro = giro; parts.zc = zc;
    /* sifão interno em "S" (louça), só visível com raio-X: poço → selo → crista → desce até a saída no piso */
    const zOut = zParede + (modelo === 'externa' ? 0.25 : 0.28);   /* [253ª] caixa externa: saída sob o bloco de trás (mesmo eixo de BathroomSanitarySystem.saidaEsgoto) */
    /* [227ª] "Deve haver ligação com a parte de baixo do cano para escoar a água após a descarga. Por baixo, por dentro, a extremidade do cano
       não está ligada." — o sifão agora começa DENTRO da saída do poço e termina 8 cm dentro do tubo de esgoto (passa pela flange e pelo anel) */
    const curva = new T.CatmullRomCurve3([[0, 0.255, zc - 0.012], [0, 0.2, zc - 0.08], [0, 0.235, zc - 0.15], [0, 0.31, zc - 0.17], [0, 0.25, zc - 0.21], [0, 0.12, Math.max(zOut + 0.02, zc - 0.2)], [0, 0.02, zOut], [0, -0.08, zOut]].map((p) => new T.Vector3(p[0], p[1], p[2])));
    const sif = add(new T.TubeGeometry(curva, 40, 0.028, 10, false), K.louca(0xdfe3e6), 0, 0, 0, 'sifaoInterno'); sif.visible = !!op.raioX;
    /* piso: flange + anel de vedação (PVC flexível DN 100) + tubo de esgoto descendo */
    const fl = add(new T.CylinderGeometry(0.075, 0.075, 0.006, 24), M.pvc, 0, 0.003, zOut, 'flange');
    const anel = add(new T.TorusGeometry(0.056, 0.011, 8, 24), M.borracha, 0, 0.016, zOut, 'anelVedacao'); anel.rotation.x = Math.PI / 2;
    const tE = add(new T.CylinderGeometry(0.05, 0.05, 0.3, 18, 1, true), K.pvc(), 0, -0.15, zOut, 'tuboEsgoto'); tE.material.side = T.DoubleSide;
    [fl, anel, tE].forEach((m) => { m.visible = !!op.raioX; });   /* embaixo do vaso / do piso: só com o raio-X */
    /* parafusos de fixação no piso com as capas (louça) nas laterais do pé */
    if (modelo !== 'externa') [-1, 1].forEach((s) => { const cap = add(new T.SphereGeometry(0.013, 10, 6, 0, TAU, 0, Math.PI / 2), M.louca, s * 0.107, 0.012, zc - 0.03, 'capaParafuso'); cap.scale.y = 0.9; });
    /* assento e tampa (dobradiças no fundo do assento) */
    const zS = zc + 0.012, aS = 0.186, bS = 0.2175, ySeat = 0.41;
    const ext = contornoOvo(aS, bS, nLP(56), 3.2, 0), furo = contornoOvo(0.112, 0.138, nLP(44), 2.6, 0.018);
    const zDob = zS - bS + 0.028, yDob = ySeat + 0.024;
    const pivAss = new T.Group(); pivAss.position.set(0, yDob, zDob); g.add(pivAss);
    const assento = new T.Mesh(placa(T, ext, furo, 0.022, 0.0065), M.plastico); assento.position.set(0, ySeat - yDob, zS - zDob); assento.userData.parte = 'assento'; assento.castShadow = true; pivAss.add(assento);
    /* [227ª] "As partes pretas nos assentos devem ser opcionais." — pés de borracha sob o assento: sanit.pesAssento */
    if (op.pesAssento !== false) [[-0.11, 0.06], [0.11, 0.06], [-0.13, -0.11], [0.13, -0.11]].forEach(([x, z]) => { const p = new T.Mesh(new T.CylinderGeometry(0.009, 0.009, 0.008, 10), M.borracha); p.position.set(x, ySeat - 0.004 - yDob, zS + z - zDob); pivAss.add(p); });   /* batentes de borracha */
    pivAss.rotation.x = op.assentoLevantado ? -1.62 : 0;
    [-1, 1].forEach((s) => { const d = add(new T.CylinderGeometry(0.012, 0.012, 0.04, 12), M.plastico, s * 0.075, yDob, zDob, 'dobradica'); d.rotation.z = Math.PI / 2; add(new T.BoxGeometry(0.03, 0.012, 0.045), M.plastico, s * 0.075, 0.406, zDob - 0.012, 'dobradica'); });
    let pivTampa = null;
    if (op.tampa) {
      pivTampa = new T.Group(); pivTampa.position.set(0, yDob, zDob); g.add(pivTampa);
      const tampa = new T.Mesh(placa(T, contornoOvo(aS + 0.002, bS + 0.002, nLP(56), 3.2, 0), null, 0.018, 0.006), M.plastico); tampa.position.set(0, ySeat + 0.0225 - yDob, zS - zDob); tampa.userData.parte = 'tampa'; tampa.castShadow = true; pivTampa.add(tampa);
      const abre = modelo === 'acoplada' ? -1.6 : -1.78;
      pivTampa.rotation.x = op.tampaAberta || op.assentoLevantado ? abre : 0;
      if (op.assentoLevantado && !op.tampaAberta) pivTampa.rotation.x = abre;
    }
    parts.pivTampa = pivTampa; parts.pivAss = pivAss; parts.abreTampa = modelo === 'acoplada' ? -1.6 : -1.78; parts.abreAss = -1.62;   /* [225ª] ângulos para a animação */
    return parts;
  }

  /* ───────── modelos ───────── */
  function vasoCaixaAcoplada(K, add, o, d, D, g) {
    const T = K.T, op = opc(o), M = materiais(K, o), zP = -D / 2, zc = D / 2 - 0.243;
    const parts = bacia(K, add, g, o, M, zc, zP, op, 'acoplada');
    /* caixa acoplada OCA: fundo + 4 paredes (1 cm) com cantos arredondados; tampa removível com botão duplo 3/6 L */
    /* [227ª] a caixa nunca avança sobre a boca da bacia: a frente dela para na borda de trás (21,5 cm do centro); se faltar profundidade, a caixa fica mais fina (mín. 9 cm) */
    const Dc = Math.max(0.09, Math.min(0.165, (zc - 0.215) - (zP + 0.006))), W = 0.36, y0 = 0.42, H = 0.34, e = 0.011, zt = zP + 0.006 + Dc / 2;
    add(new T.BoxGeometry(W, e, Dc), M.louca, 0, y0 + e / 2, zt, 'louca');
    add(new T.BoxGeometry(W, H, e), M.louca, 0, y0 + H / 2, zt + Dc / 2 - e / 2, 'louca');
    add(new T.BoxGeometry(W, H, e), M.louca, 0, y0 + H / 2, zt - Dc / 2 + e / 2, 'louca');
    [-1, 1].forEach((s) => add(new T.BoxGeometry(e, H, Dc - 2 * e), M.louca, s * (W / 2 - e / 2), y0 + H / 2, zt, 'louca'));
    [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => add(new T.CylinderGeometry(0.012, 0.012, H, 10), M.louca, sx * (W / 2 - 0.006), y0 + H / 2, zt + sz * (Dc / 2 - 0.006), 'louca')));
    const yAgua0 = y0 + e + 0.004, hAgua = 0.26;   /* nível cheio: 2,5 cm abaixo do topo do tubo ladrão */
    const aguaC = add(new T.BoxGeometry(W - 2 * e - 0.004, 1, Dc - 2 * e - 0.004), M.agua, 0, yAgua0 + hAgua / 2, zt, 'aguaCaixa'); aguaC.scale.y = hAgua; aguaC.renderOrder = 2;
    /* válvula de ENTRADA (esquerda): torre, cabeça, boia de copo (sobe e desce com o nível), tubo de reposição até o tubo ladrão */
    const xE = -0.12;
    add(new T.CylinderGeometry(0.011, 0.014, 0.29, 12), M.branco, xE, y0 + e + 0.145, zt, 'valvulaEntrada');
    add(new T.CylinderGeometry(0.02, 0.02, 0.03, 14), M.branco, xE, y0 + e + 0.3, zt, 'valvulaEntrada');
    const boia = add(new T.CylinderGeometry(0.03, 0.03, 0.055, 16), M.branco, xE, yAgua0 + hAgua - 0.022, zt, 'boia');
    /* válvula de SAÍDA (centro): base, obturador de borracha, torre, TUBO LADRÃO (extravasor), hastes do botão duplo */
    const xS = 0.035;
    add(new T.CylinderGeometry(0.045, 0.045, 0.018, 20), M.branco, xS, y0 + e + 0.009, zt, 'valvulaSaida');
    const obt = add(new T.CylinderGeometry(0.036, 0.036, 0.012, 20), M.vermelho, xS, y0 + e + 0.024, zt, 'obturador');
    add(new T.CylinderGeometry(0.026, 0.026, 0.2, 14, 1, true), M.branco, xS, y0 + e + 0.14, zt, 'valvulaSaida').material.side = T.DoubleSide;
    add(new T.CylinderGeometry(0.011, 0.011, yAgua0 + hAgua + 0.025 - (y0 + e), 10), M.branco, xS + 0.055, (y0 + e + yAgua0 + hAgua + 0.025) / 2, zt, 'tuboLadrao');
    const hasteY0 = y0 + e + 0.24, hasteH = y0 + H - hasteY0;
    [-0.012, 0.012].forEach((dx) => add(new T.CylinderGeometry(0.003, 0.003, hasteH, 6), M.branco, xS + dx, hasteY0 + hasteH / 2, zt, 'hasteBotao'));
    add(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(xE + 0.015, y0 + e + 0.3, zt), new T.Vector3(-0.03, y0 + e + 0.31, zt + 0.03), new T.Vector3(xS + 0.055, yAgua0 + hAgua + 0.03, zt)]), 16, 0.003, 6), M.borracha, 0, 0, 0, 'tuboReposicao');
    /* parafusos da caixa na bacia + anel de vedação entre a caixa e a bacia */
    [-0.08, 0.13].forEach((x) => add(new T.CylinderGeometry(0.006, 0.006, 0.03, 8), M.cromo, x, y0 + e + 0.012, zt, 'parafusoCaixa'));
    const anelC = add(new T.TorusGeometry(0.035, 0.007, 6, 18), M.borracha, xS, y0 - 0.004, zt, 'anelCaixa'); anelC.rotation.x = Math.PI / 2;
    /* [227ª] ligação da saída da caixa com a bacia: a água desce pela válvula de saída, atravessa o anel e entra no canal da louça até a borda (só no raio-X) */
    const lig = add(new T.CylinderGeometry(0.022, 0.022, y0 - 0.33, 12, 1, true), K.louca(0xdfe3e6), xS, (y0 + 0.33) / 2, zt, 'canalCaixaBacia'); lig.material.side = T.DoubleSide; lig.visible = !!op.raioX;
    /* tampa da caixa (removível) + botão duplo (meia-lua 3 L / 6 L) */
    let botoes = null;
    if (op.tampaCaixa) {
      add(new T.BoxGeometry(W + 0.012, 0.022, Dc + 0.012), M.louca, 0, y0 + H + 0.011, zt, 'tampaCaixa');
      const yb = y0 + H + 0.022;
      botoes = [-1, 1].map((s) => { const b = add(new T.CylinderGeometry(0.024, 0.024, 0.01, 18, 1, false, s < 0 ? Math.PI : 0, Math.PI), M.cromo, xS + s * 0.0015, yb + 0.004, zt, 'botaoDescarga'); b.userData.yBase = b.position.y; b.userData.litros = s < 0 ? 3 : 6; return b; });
    }
    /* água da rede: registro na parede + engate flexível até a válvula de entrada (por baixo da caixa) */
    const reg = add(new T.CylinderGeometry(0.014, 0.014, 0.06, 12), M.cromo, xE, 0.2, zP + 0.03, 'registro'); reg.rotation.x = Math.PI / 2;
    add(new T.BoxGeometry(0.05, 0.01, 0.012), M.cromo, xE, 0.218, zP + 0.055, 'registro');
    add(new T.TubeGeometry(new T.CatmullRomCurve3([new T.Vector3(xE, 0.2, zP + 0.06), new T.Vector3(xE - 0.03, 0.3, zP + 0.09), new T.Vector3(xE, y0 - 0.01, zt)]), 20, 0.006, 8), K.inox(), 0, 0, 0, 'engateFlexivel');
    Object.assign(parts, { modelo: 'caixa', aguaC, yAgua0, hAgua, boia, boiaY: boia.position.y, obt, obtY: obt.position.y, botoes });
    return parts;
  }

  function vasoValvula(K, add, o, d, D, g) {
    const T = K.T, op = opc(o), M = materiais(K, o), zP = -D / 2, zc = D / 2 - 0.243;
    const parts = bacia(K, add, g, o, M, zc, zP, op, 'valvula');
    /* válvula de descarga embutida: acabamento na parede a ~1,0 m — placa, tecla e cruz cromada; tubo de descida embutido */
    add(new T.BoxGeometry(0.13, 0.13, 0.012), M.branco, 0, 1.0, zP + 0.006, 'valvula');
    const tecla = add(new T.BoxGeometry(0.06, 0.06, 0.008), M.escuro, 0, 1.0, zP + 0.016, 'tecla'); tecla.userData.zBase = tecla.position.z;
    [Math.PI / 4, -Math.PI / 4].forEach((a) => { const c = add(new T.BoxGeometry(0.07, 0.01, 0.006), M.cromo, 0, 1.0, zP + 0.021); c.rotation.z = a; });
    const tdesc = add(new T.CylinderGeometry(0.02, 0.02, 0.62, 12), M.pvc, 0, 0.66, zP - 0.03, 'tuboDescidaEmbutido'); tdesc.visible = !!op.raioX;
    /* tubo de ligação (DN 40) da parede até a entrada da bacia, com canopla e o anel de vedação da entrada (spud) */
    const yT = 0.355;
    /* [227ª] o tubo de ligação vai da parede até ENCOSTAR na bacia (antes parava a 10 cm da parede e sobrava um vão) */
    const zEnt = Math.max(zP + 0.04, parts.zEntradaBacia + 0.01), Ltl = zEnt - (zP + 0.004);
    const tl = add(new T.CylinderGeometry(0.02, 0.02, Ltl, 14), M.cromo, 0, yT, zP + 0.004 + Ltl / 2, 'tuboLigacao'); tl.rotation.x = Math.PI / 2;
    const can = add(new T.CylinderGeometry(0.034, 0.034, 0.008, 18), M.cromo, 0, yT, zP + 0.004, 'canopla'); can.rotation.x = Math.PI / 2;
    const sp = add(new T.TorusGeometry(0.024, 0.006, 6, 16), M.borracha, 0, yT, zEnt - 0.012, 'anelEntrada'); sp.rotation.x = Math.PI / 2;
    Object.assign(parts, { modelo: 'valvula', tecla });
    return parts;
  }

  function vasoCaixaElevada(K, add, o, d, D, g) {
    const T = K.T, op = opc(o), M = materiais(K, o), zP = -D / 2, zc = D / 2 - 0.243;
    const parts = bacia(K, add, g, o, M, zc, zP, op, 'elevada');
    /* caixa de descarga elevada de plástico (37 × 34 × 13,7 cm, 6–9 L) a 1,80 m — OCA, com a tampa */
    const W = 0.37, H = 0.34, Dc = 0.137, y0 = 1.8, e = 0.008, zt = zP + 0.01 + Dc / 2, cx = M.branco, plast = K.plast(0xf3f3f1);
    add(new T.BoxGeometry(W, e, Dc), plast, 0, y0 + e / 2, zt, 'caixaElevada');
    [[W, H, e, 0, zt + Dc / 2 - e / 2], [W, H, e, 0, zt - Dc / 2 + e / 2]].forEach(([w, h, dd, x, z]) => add(new T.BoxGeometry(w, h, dd), plast, x, y0 + H / 2, z, 'caixaElevada'));
    [-1, 1].forEach((s) => add(new T.BoxGeometry(e, H, Dc - 2 * e), plast, s * (W / 2 - e / 2), y0 + H / 2, zt, 'caixaElevada'));
    if (op.tampaCaixa) add(new T.BoxGeometry(W + 0.01, 0.014, Dc + 0.01), plast, 0, y0 + H + 0.007, zt, 'tampaCaixa');
    const yAgua0 = y0 + e + 0.003, hAgua = 0.24;
    const aguaC = add(new T.BoxGeometry(W - 2 * e - 0.004, 1, Dc - 2 * e - 0.004), M.agua, 0, yAgua0 + hAgua / 2, zt, 'aguaCaixa'); aguaC.scale.y = hAgua; aguaC.renderOrder = 2;
    /* por dentro: torneira de boia com braço e BOIA de bola, sino (mecanismo de saída) e tubo ladrão */
    add(new T.CylinderGeometry(0.012, 0.012, 0.05, 10), cx, -0.15, y0 + H - 0.05, zt, 'torneiraBoia');
    const braco = add(new T.CylinderGeometry(0.004, 0.004, 0.17, 6), cx, -0.07, yAgua0 + hAgua + 0.02, zt, 'bracoBoia'); braco.rotation.z = Math.PI / 2;
    const boia = add(new T.SphereGeometry(0.04, 14, 10), K.plast(0xd9dde2), 0.015, yAgua0 + hAgua - 0.01, zt, 'boia');
    const sino = add(new T.CylinderGeometry(0.035, 0.045, 0.12, 16, 1, true), cx, 0.1, y0 + e + 0.06, zt, 'sino'); sino.material.side = T.DoubleSide;
    add(new T.CylinderGeometry(0.01, 0.01, hAgua + 0.019, 8), cx, 0.15, yAgua0 + 0.001 + (hAgua + 0.019) / 2, zt, 'tuboLadrao');   /* [253ª] 1 mm acima do fundo da água (sem face coplanar) */
    /* alavanca (lado direito) + CORDINHA com puxador */
    /* [227ª] "deve ser possível habilitar ou não aquela haste, de modo que a cordinha fique rente à caixa" — sanit.haste=false: sem a alavanca, a
       cordinha desce colada na frente da caixa, perto da quina direita */
    const comH = op.haste !== false;
    const alav = comH ? add(new T.BoxGeometry(0.12, 0.012, 0.012), M.cromo, W / 2 + 0.05, y0 + H - 0.03, zt + Dc / 2 - 0.02, 'alavanca') : null; if (alav) alav.userData.rotBase = 0;
    const xC = comH ? W / 2 + 0.1 : W / 2 - 0.04, zC = comH ? zt + Dc / 2 - 0.02 : zt + Dc / 2 + 0.006, yC = comH ? y0 + H - 0.03 : y0 + 0.02;
    const comp = 0.62, cord = add(new T.CylinderGeometry(0.0025, 0.0025, comp, 6), M.branco, xC, yC - comp / 2, zC, 'cordinha');
    const pux = add(new T.CylinderGeometry(0.012, 0.016, 0.06, 12), K.plast(0xe9e3d3), xC, yC - comp - 0.03, zC, 'puxador');
    cord.userData.yBase = cord.position.y; pux.userData.yBase = pux.position.y;
    /* tubo de descida (DN 40) da caixa até a entrada da bacia, junto da parede, com a curva de 90° e o anel de vedação da entrada */
    const yT = 0.355, zTubo = zP + 0.03;
    add(new T.CylinderGeometry(0.02, 0.02, y0 - yT, 12), M.pvc, 0, (y0 + yT) / 2, zTubo, 'tuboDescida');
    const curvaT = add(new T.TorusGeometry(0.03, 0.02, 8, 12, Math.PI / 2), M.pvc, 0, yT + 0.03, zTubo + 0.03, 'curva90'); curvaT.rotation.y = Math.PI / 2; curvaT.rotation.z = Math.PI;
    const zEnt = Math.max(zTubo + 0.07, parts.zEntradaBacia + 0.01), Ltl = zEnt - (zTubo + 0.03);   /* [227ª] até encostar na bacia */
    const tl = add(new T.CylinderGeometry(0.02, 0.02, Ltl, 12), M.pvc, 0, yT, zTubo + 0.03 + Ltl / 2, 'tuboLigacao'); tl.rotation.x = Math.PI / 2;
    const sp = add(new T.TorusGeometry(0.024, 0.006, 6, 16), M.borracha, 0, yT, zEnt - 0.012, 'anelEntrada'); sp.rotation.x = Math.PI / 2;
    /* abraçadeiras do tubo na parede */
    [0.8, 1.4].forEach((y) => { const ab = add(new T.TorusGeometry(0.024, 0.004, 6, 14), M.cromo, 0, y, zTubo, 'abracadeira'); ab.rotation.x = Math.PI / 2; });
    Object.assign(parts, { modelo: 'cordinha', aguaC, yAgua0, hAgua, boia, boiaY: boia.position.y, cord, pux, alav });
    return parts;
  }

  /* ───────── [253ª] tubo por pontos com CURVAS DE VERDADE ─────────
     Cada vértice da polilinha vira um arco de círculo (setor de toro) de raio `raio` (número ou lista por vértice), tangente aos dois trechos
     retos — o tubo reto é recortado pelo comprimento da tangente t = R·tan(θ/2). Nada de TubeGeometry com cantos (que torcia a seção nas
     quinas) nem esfera no lugar do joelho. opc.bolsas: bolsas (luvas) de PVC nas duas pontas de cada curva, como um joelho/curva de verdade.
     Devolve UMA geometria (posição/normal) já no lugar. */
  function tuboCurvas(T, pts, r, raio, opc) {
    opc = opc || {}; const V = (p) => new T.Vector3(p[0], p[1], p[2]), P = pts.map(V), n = P.length, geos = [], seg = opc.seg || 12;
    const A = [], B = [];
    for (let i = 0; i < n; i++) { A[i] = P[i].clone(); B[i] = P[i].clone(); }
    for (let i = 1; i < n - 1; i++) {
      const u = P[i].clone().sub(P[i - 1]), v = P[i + 1].clone().sub(P[i]), lu = u.length(), lv = v.length(); u.normalize(); v.normalize();
      const th = Math.acos(Math.max(-1, Math.min(1, u.dot(v)))); if (th < 1e-3) continue;
      let R = Array.isArray(raio) ? (raio[i - 1] != null ? raio[i - 1] : raio[raio.length - 1]) : raio;
      const tMax = Math.min(i === 1 ? lu : lu / 2, i === n - 2 ? lv : lv / 2) * 0.999; let t = R * Math.tan(th / 2); if (t > tMax) { t = tMax; R = t / Math.tan(th / 2); }
      A[i] = P[i].clone().addScaledVector(u, -t); B[i] = P[i].clone().addScaledVector(v, t);
      const nn = v.clone().addScaledVector(u, -u.dot(v)).normalize(), C = A[i].clone().addScaledVector(nn, R);
      const X = nn.clone().negate(), Y = u.clone(), Z = new T.Vector3().crossVectors(X, Y);
      const tor = new T.TorusGeometry(R, r, seg, Math.max(3, Math.ceil(th / (Math.PI / 16))), th);
      tor.applyMatrix4(new T.Matrix4().makeBasis(X, Y, Z).setPosition(C)); geos.push(tor);
      if (opc.bolsas) [[A[i], u, -1], [B[i], v, 1]].forEach(([p0, d, s]) => geos.push(cilEntre(T, p0, p0.clone().addScaledVector(d, s * opc.bolsas), r * 1.16, seg)));
    }
    for (let i = 0; i < n - 1; i++) { const a = B[i], b = A[i + 1]; if (a.distanceTo(b) > 1e-4) geos.push(cilEntre(T, a, b, r, seg)); }
    return juntar(T, geos);
  }
  /** Cilindro (aberto) de a até b. */
  function cilEntre(T, a, b, r, seg) {
    const d = b.clone().sub(a), L = d.length(), g = new T.CylinderGeometry(r, r, L, seg || 12, 1, true);
    g.applyMatrix4(new T.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), new T.Vector3(1, 1, 1)));
    return g;
  }

  /* ───────── [253ª] vaso convencional com CAIXA DE DESCARGA EXTERNA (fotos "vaso sanitário" do usuário) ─────────
     ESTIMADO pelas fotos/pesquisa: bacia convencional sem o bloco traseiro dos outros modelos — o pé é estreito na frente, o sifão aparece
     por fora na lateral (tubo de louça inclinado subindo da frente-baixo para trás-alto), embaixo dele um vão e a aba da base com os parafusos
     de fixação à mostra; atrás, um bloco vertical estreito que leva o sifão até a saída do esgoto e sustenta o deck da borda (dobradiças).
     Água: caixa de descarga externa de plástico de sobrepor 36 × 29 × 16 cm, 9 L (referência Cipla C‑4 9 L: saída 40 mm, entrada 1/2",
     cordinha "puxe e solte"), costas rentes à parede, base a ~1,85 m. Tubo de descida PVC DN 40 (Ø 40 mm) saindo do centro do fundo da caixa
     (8 cm da parede): desce 22 cm, faz um DESVIO inclinado (~11°, 6 cm em 32 cm) até encostar na parede — assim a parte de trás da caixa e a
     do tubo ficam no mesmo plano, ambos rentes à parede — desce colado na parede e vira em "L" (curva de raio 9 cm) entrando atrás da bacia,
     logo abaixo do deck, com o ANEL DE BORRACHA (espude) de encaixe. Profundidade total 78 cm (folga de ~19 cm entre o bloco de trás e a parede). */
  function vasoCaixaExterna(K, add, o, d, D, g) {
    const T = K.T, op = opc(o), M = materiais(K, o), zP = -D / 2, zc = D / 2 - 0.243;
    const parts = bacia(K, add, g, o, M, zc, zP, op, 'externa');
    /* pé próprio: aba da base, sifão aparente (tubo de louça achatado), bloco de trás e deck da borda */
    const zBk = zc - 0.31;   /* face de trás do bloco (onde entra o tubo de água) */
    add(caixaArred(T, 0.2, 0.19, 0.03, 0.045), M.louca, 0, 0, zc - 0.215, 'louca');
    const caminho = new T.CatmullRomCurve3([[0, 0.06, zc - 0.05], [0, 0.1, zc - 0.12], [0, 0.24, zc - 0.215], [0, 0.33, zc - 0.262]].map((p) => new T.Vector3(p[0], p[1], p[2])));
    const sifG = new T.TubeGeometry(caminho, 20, 0.05, 14, false); sifG.scale(1.9, 1, 1);
    add(sifG, M.louca, 0, 0, 0, 'louca');
    add(caixaArred(T, 0.18, 0.095, 0.372, 0.035), M.louca, 0, 0, zBk + 0.0475, 'louca');
    add(caixaArred(T, 0.21, 0.125, 0.03, 0.045), M.louca, 0, 0.369, zc - 0.2475, 'louca');
    /* parafusos de fixação à mostra na aba (porca + arruela de inox) */
    [-1, 1].forEach((s) => { add(new T.CylinderGeometry(0.011, 0.011, 0.003, 12), M.cromo, s * 0.072, 0.0315, zc - 0.17, 'parafuso'); add(new T.CylinderGeometry(0.006, 0.006, 0.012, 6), M.cromo, s * 0.072, 0.039, zc - 0.17, 'parafuso'); });
    /* caixa de descarga externa (OCA: dá para ver o mecanismo sem a tampa) */
    const W = 0.36, H = 0.29, Dc = 0.16, y0 = 1.85, e = 0.006, zt = zP + 0.003 + Dc / 2, plast = K.plast(0xf3f3f1), cx = M.branco;
    add(new T.BoxGeometry(W - 0.01, e, Dc - 0.01), plast, 0, y0 + e / 2, zt, 'caixaElevada');
    add(new T.BoxGeometry(W - 0.03, H - 0.01, e), plast, 0, y0 + (H - 0.01) / 2, zt + Dc / 2 - e / 2, 'caixaElevada');
    add(new T.BoxGeometry(W - 0.03, H - 0.01, e), plast, 0, y0 + (H - 0.01) / 2, zt - Dc / 2 + e / 2, 'caixaElevada');
    [-1, 1].forEach((s) => add(new T.BoxGeometry(e, H - 0.01, Dc - 0.03), plast, s * (W / 2 - e / 2), y0 + (H - 0.01) / 2, zt, 'caixaElevada'));
    [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => add(new T.CylinderGeometry(0.015, 0.015, H - 0.01, 10), plast, sx * (W / 2 - 0.015), y0 + (H - 0.01) / 2, zt + sz * (Dc / 2 - 0.015), 'caixaElevada')));
    /* fundo afunilado até a saída, gargalo e luva do tubo */
    const fun = add(new T.CylinderGeometry(0.085, 0.03, 0.062, 18), plast, 0, y0 - 0.029, zt, 'caixaElevada'); fun.scale.z = 0.85;
    add(new T.CylinderGeometry(0.025, 0.025, 0.03, 14), plast, 0, y0 - 0.075, zt, 'caixaElevada');
    add(new T.CylinderGeometry(0.0255, 0.0255, 0.05, 16), M.pvc, 0, y0 - 0.11, zt, 'luva');
    if (op.tampaCaixa) add(new T.BoxGeometry(W + 0.006, 0.014, Dc + 0.004), plast, 0, y0 + H - 0.01 + 0.008, zt + 0.001, 'tampaCaixa');
    /* entrada de água 1/2" na cabeceira direita (tampão redondo) */
    const ent = add(new T.CylinderGeometry(0.018, 0.018, 0.008, 14), cx, W / 2 + 0.004, y0 + H - 0.06, zt, 'valvulaEntrada'); ent.rotation.z = Math.PI / 2;
    const yAgua0 = y0 + e + 0.002, hAgua = 0.2;
    const aguaC = add(new T.BoxGeometry(W - 2 * e - 0.02, 1, Dc - 2 * e - 0.02), M.agua, 0, yAgua0 + hAgua / 2, zt, 'aguaCaixa'); aguaC.scale.y = hAgua; aguaC.renderOrder = 2;
    add(new T.CylinderGeometry(0.011, 0.011, 0.05, 10), cx, W / 2 - 0.05, y0 + H - 0.06, zt, 'torneiraBoia');
    const braco = add(new T.CylinderGeometry(0.004, 0.004, 0.16, 6), cx, W / 2 - 0.13, yAgua0 + hAgua + 0.02, zt, 'bracoBoia'); braco.rotation.z = Math.PI / 2;
    const boia = add(new T.SphereGeometry(0.038, 14, 10), K.plast(0xd9dde2), W / 2 - 0.2, yAgua0 + hAgua - 0.01, zt, 'boia');
    const sino = add(new T.CylinderGeometry(0.035, 0.045, 0.11, 16, 1, true), cx, 0, y0 + e + 0.055, zt, 'sino'); sino.material.side = T.DoubleSide;
    add(new T.CylinderGeometry(0.01, 0.01, hAgua + 0.019, 8), cx, -0.08, yAgua0 + 0.001 + (hAgua + 0.019) / 2, zt, 'tuboLadrao');   /* [253ª] 1 mm acima do fundo da água (sem face coplanar) */
    /* alavanca na cabeceira esquerda + cordinha com puxador (mesmo acionamento da caixa elevada) */
    const comH = op.haste !== false;
    const alav = comH ? add(new T.BoxGeometry(0.1, 0.012, 0.012), M.cromo, -W / 2 - 0.045, y0 + H - 0.04, zt + Dc / 2 - 0.025, 'alavanca') : null; if (alav) alav.userData.rotBase = 0;
    const xC = comH ? -W / 2 - 0.09 : -W / 2 + 0.04, zC = comH ? zt + Dc / 2 - 0.025 : zt + Dc / 2 + 0.006, yC = comH ? y0 + H - 0.04 : y0 + 0.03;
    const comp = 0.6, cord = add(new T.CylinderGeometry(0.0025, 0.0025, comp, 6), M.branco, xC, yC - comp / 2, zC, 'cordinha');
    const pux = add(new T.CylinderGeometry(0.012, 0.016, 0.06, 12), K.plast(0xe9e3d3), xC, yC - comp - 0.03, zC, 'puxador');
    cord.userData.yBase = cord.position.y; pux.userData.yBase = pux.position.y;
    /* tubo de descida: reto → desvio inclinado → rente à parede → curva em "L" → entra atrás da bacia (2 cm dentro do bloco) */
    const zRente = zP + 0.003 + 0.02, yT = 0.335;
    const tub = tuboCurvas(T, [[0, y0 - 0.1, zt], [0, y0 - 0.32, zt], [0, y0 - 0.64, zRente], [0, yT, zRente], [0, yT, zBk + 0.02]], 0.02, [0.15, 0.15, 0.09], { seg: 14 });
    add(tub, M.pvc, 0, 0, 0, 'tuboDescida');
    /* anel de borracha (espude) prensado contra a louça, 1 mm afastado da face */
    const esp = add(new T.LatheGeometry([[0.0205, 0], [0.036, 0], [0.036, 0.007], [0.03, 0.011], [0.0205, 0.011], [0.0205, 0]].map(([x, y]) => new T.Vector2(x, y)), 24), M.borracha, 0, yT, zBk - 0.001, 'anelEntrada');
    esp.rotation.x = -Math.PI / 2;
    /* abraçadeira do tubo na parede */
    const ab = add(new T.TorusGeometry(0.0235, 0.0035, 6, 16), M.cromo, 0, 1.0, zRente, 'abracadeira'); ab.rotation.x = Math.PI / 2;
    Object.assign(parts, { modelo: 'cordinha', aguaC, yAgua0, hAgua, boia, boiaY: boia.position.y, cord, pux, alav });
    return parts;
  }

  function construir(nome, K, add, o, d, D, g) {
    const fn = nome === 'vaso_valvula' ? vasoValvula : nome === 'vaso_caixa_elevada' ? vasoCaixaElevada : nome === 'vaso_caixa_externa' ? vasoCaixaExterna : vasoCaixaAcoplada;
    const parts = fn(K, add, o, d, D, g);
    if (o && o.id) { vivos.set(o.id, { parts, g, t: performance.now(), nb: 0.4, nc: 1 }); setTimeout(() => sincronizar(o.id, true), 0); }
    g.userData.vasoPartes = parts;
    return parts;
  }

  /* ───────── descarga (animação simples) ───────── */
  const ativos = new Map();
  let raf = 0;
  const suave = (x) => x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x);
  function quadro() {
    raf = 0; const agora = performance.now();
    ativos.forEach((a, id) => {
      const v = vivos.get(id), P = v && v.parts; if (!P || !v.g.parent) { ativos.delete(id); return; }
      const t = (agora - a.t0) / 1000, dur = a.litros === 3 ? 4.5 : 6;
      /* acionador */
      const press = t < 0.35 ? Math.sin((t / 0.35) * Math.PI) : 0;
      if (P.botoes) P.botoes.forEach((b) => { b.position.y = b.userData.yBase - ((b.userData.litros === a.litros) ? 0.005 * press : 0); });
      if (P.tecla) P.tecla.position.z = P.tecla.userData.zBase - 0.004 * press;
      if (P.cord) { const puxa = t < 0.6 ? Math.sin((t / 0.6) * Math.PI) * 0.05 : 0; P.cord.position.y = P.cord.userData.yBase - puxa; P.pux.position.y = P.pux.userData.yBase - puxa; if (P.alav) P.alav.rotation.z = -puxa * 3; }
      if (P.aguaC && a.sim) { const e = Agua378.ap(id), ab = !!(e && e.est.desc > 0); if (P.obt) P.obt.position.y = P.obtY + (ab ? 0.03 : 0); }   /* [378ª] o nível é o do volume contado */
      /* caixa: obturador abre, nível cai e volta (boia acompanha) */
      if (P.aguaC && !a.sim) {
        const frac = a.litros === 3 ? 0.5 : 0.85;
        const desce = suave((t - 0.25) / 1.6), sobe = suave((t - 2.2) / (dur - 2.6));
        const nivel = Math.max(0.06, 1 - frac * desce + frac * sobe);
        P.aguaC.scale.y = Math.max(0.004, P.hAgua * nivel); P.aguaC.position.y = P.yAgua0 + P.aguaC.scale.y / 2;
        if (P.boia) P.boia.position.y = P.boiaY - P.hAgua * (1 - nivel);
        if (P.obt) P.obt.position.y = P.obtY + (t > 0.2 && t < 2.0 ? 0.03 * suave((t - 0.2) / 0.2) * (1 - suave((t - 1.7) / 0.3)) : 0);
      }
      /* bacia: a água gira, sobe, desce e volta ao nível */
      if (a.sim) { if (t >= dur) ativos.delete(id); return; }
      const w = P.agua, gi = P.giro, base = 0.072;
      if (t < 1.4) { const k = suave(t / 0.6); w.position.y = 0.268 + 0.03 * k; const r = base + 0.045 * k; w.scale.set(r, r * ESC_Z * 0.98, 1); gi.visible = true; gi.rotation.z = -t * 9; gi.position.y = w.position.y + 0.002; gi.material.opacity = 0.45 * k; }
      else if (t < 2.4) { const k = suave((t - 1.4) / 0.6); w.position.y = 0.298 - 0.05 * k; const r = base + 0.045 - 0.06 * k; w.scale.set(Math.max(0.02, r), Math.max(0.02, r) * ESC_Z * 0.98, 1); gi.rotation.z = -t * 9; gi.material.opacity = 0.45 * (1 - k); gi.position.y = w.position.y + 0.002; }
      else { gi.visible = false; const k = suave((t - 2.4) / 1.6); w.position.y = 0.248 + 0.02 * k; const r = 0.03 + (base - 0.03) * k; w.scale.set(r, r * ESC_Z * 0.98, 1); }
      if (t >= dur) {
        w.position.y = 0.268; w.scale.set(base, base * ESC_Z * 0.98, 1); gi.visible = false;
        if (P.aguaC) { P.aguaC.scale.y = P.hAgua; P.aguaC.position.y = P.yAgua0 + P.hAgua / 2; if (P.boia) P.boia.position.y = P.boiaY; if (P.obt) P.obt.position.y = P.obtY; }
        ativos.delete(id);
      }
    });
    if (ativos.size) raf = requestAnimationFrame(quadro);
  }
  /** Dá a descarga do vaso `o` (objeto do mapa). `litros` 3 ou 6 (botão duplo); padrão 6. Devolve true se havia malha para animar. */
  function descarga(o, litros) {
    const id = o && (o.id || o), A = window.Agua378, sim = !!(id && A && A.evento && A.evento(id, 'descarga', litros === 3 ? 3 : 6));   /* [378ª] a água anda mesmo com o vaso fora da cena */
    if (!id || !vivos.has(id)) return sim;
    ativos.set(id, { t0: performance.now(), litros: litros === 3 ? 3 : 6, sim });
    if (!raf) raf = requestAnimationFrame(quadro);
    return true;
  }
  const emDescarga = (id) => ativos.has(id);

  /* ───────── [378ª] a água da caixa e da bacia na altura do volume contado ─────────
     Pedido: "… todos devem ser funcionais e ter água dentro, esvaziando e enchendo os compartimentos."
     CAUSA de a caixa "encher" em 3 s mesmo com a casa sem água: a altura vinha de uma curva de tempo fixa. Agora vem de js/agua-378.js: a caixa só
     enche se chegar água, no tempo que a boia leva, e a bacia sobe, é puxada pelo sifão e volta ao fecho hídrico. */
  const segue = new Map(); let rafS = 0, tS = 0;
  function nivelSim(id) { const A = window.Agua378; if (!A || !A.nivel) return null; const b = A.nivel(id, 'bacia'); if (b == null) return null; const a = A.ap(id), e = a.est; return { b, c: A.nivel(id, 'caixa'), puxa: !!(e.sifao || e.desc > 0) }; }
  function pintaNivel(P, v, q) {
    v.nb = q.b; if (q.c != null) v.nc = q.c; const w = P.agua, gi = P.giro, f = q.b;
    if (w) { const alto = f > 0.4, k = alto ? (f - 0.4) / 0.6 : f / 0.4, r = alto ? 0.072 + 0.045 * k : 0.072 * Math.max(0.16, Math.sqrt(k)); w.visible = f > 0.015; w.position.y = alto ? 0.268 + 0.03 * k : 0.232 + 0.036 * k; w.scale.set(r, r * ESC_Z * 0.98, 1); if (gi) { gi.visible = q.g > 0.03 && f > 0.03; if (gi.visible) { gi.rotation.z = -performance.now() / 1000 * 9; gi.position.y = w.position.y + 0.002; gi.material.opacity = 0.45 * q.g; } } }
    if (P.aguaC && q.c != null) { P.aguaC.visible = q.c > 0.01; P.aguaC.scale.y = Math.max(0.003, P.hAgua * q.c); P.aguaC.position.y = P.yAgua0 + P.aguaC.scale.y / 2; if (P.boia) P.boia.position.y = P.boiaY - P.hAgua * (1 - Math.max(0.12, q.c)); }
  }
  function sincronizar(id, ja) {
    const v = vivos.get(id), P = v && v.parts; if (!P || !v.g.parent) return; const n = nivelSim(id); if (!n) return;
    if (ja) { pintaNivel(P, v, { b: n.b, c: n.c, g: 0 }); return; }
    if (segue.has(id) || (Math.abs(n.b - v.nb) < 0.004 && (n.c == null || Math.abs(n.c - v.nc) < 0.004) && !n.puxa)) return;
    segue.set(id, { b: v.nb, c: v.nc, g: 0 }); if (!rafS) { tS = performance.now(); rafS = requestAnimationFrame(seguir); }
  }
  function seguir() {
    rafS = 0; const t = performance.now(), dt = Math.min(0.1, (t - tS) / 1000 || 0.016); tS = t;
    segue.forEach((q, id) => {
      const v = vivos.get(id), P = v && v.parts, n = P && v.g.parent ? nivelSim(id) : null; if (!n) { segue.delete(id); return; }
      const k = 1 - Math.exp(-dt * 8); q.b += (n.b - q.b) * k; if (n.c == null) q.c = null; else q.c += (n.c - q.c) * k; q.g += ((n.puxa ? 1 : 0) - q.g) * (1 - Math.exp(-dt * 6));
      const fim = !n.puxa && q.g < 0.03 && Math.abs(n.b - q.b) < 0.002 && (n.c == null || Math.abs(n.c - q.c) < 0.002); if (fim) { q.b = n.b; q.c = n.c; q.g = 0; segue.delete(id); } pintaNivel(P, v, q);
    });
    if (segue.size) rafS = requestAnimationFrame(seguir);
  }
  (function liga(n) { const A = window.Agua378; if (!A || !A.ouvir) { if (n < 200) setTimeout(() => liga(n + 1), 300); return; } A.ouvir((R) => { if (!R || R.vazia || !vivos.size) return; vivos.forEach((v, id) => { if (v.g.parent) sincronizar(id); }); }); })(0);

  /* ───────── [225ª] tampa e assento animados (script do duplo clique, como a porta "Padrão (madeira)") ─────────
     A velocidade vem do script (graus/s calculados pelo intervalo entre os 2 cliques); aqui só se gira os pivôs das dobradiças do ângulo
     atual até o alvo — sem reconstruir a malha. Os campos do painel (tampaAberta/assentoLevantado) guardam o estado final. */
  const giros = new Map();
  let rafG = 0;
  function quadroGiro() {
    rafG = 0; const agora = performance.now();
    giros.forEach((gi, id) => {
      const v = vivos.get(id), P = v && v.parts; if (!P || !v.g.parent) { giros.delete(id); return; }
      const dt = Math.min(0.25, (agora - gi.t) / 1000); gi.t = agora; let fim = true;
      const passo = (piv, alvo) => { if (!piv) return; const d = alvo - piv.rotation.x, m = gi.vel * dt; if (Math.abs(d) <= m) piv.rotation.x = alvo; else { piv.rotation.x += Math.sign(d) * m; fim = false; } };
      passo(P.pivTampa, gi.alvoT); passo(P.pivAss, gi.alvoA);
      if (fim) giros.delete(id);
    });
    if (giros.size) rafG = requestAnimationFrame(quadroGiro);
  }
  /** Gira tampa/assento do vaso `o` até o estado `est` ({ tampaAberta, assentoLevantado }) a `grausPorSeg`. Devolve a duração (s), 0 se não havia malha. */
  function girar(o, est, grausPorSeg) {
    const id = o && (o.id || o), v = id && vivos.get(id), P = v && v.parts; if (!P) return 0;
    const alvoA = est.assentoLevantado ? P.abreAss : 0, alvoT = (est.tampaAberta || est.assentoLevantado) ? P.abreTampa : 0;
    const vel = Math.max(0.5, (+grausPorSeg || 160) * Math.PI / 180);
    const dA = P.pivAss ? Math.abs(alvoA - P.pivAss.rotation.x) : 0, dT = P.pivTampa ? Math.abs(alvoT - P.pivTampa.rotation.x) : 0;
    /* [363ª E] vaso assado (fundido na malha da célula): tampa e assento saem da fusão antes de girar — senão a malha fundida continuava
       desenhando a pose antiga e o vaso parecia não responder */
    try { const E = window.View3D && View3D._engine; if (E && window.Assador && Assador.soltarNo354) { if (P.pivTampa) Assador.soltarNo354(E, P.pivTampa, o); if (P.pivAss) Assador.soltarNo354(E, P.pivAss, o); } } catch (e) { /* ignora */ }
    giros.set(id, { alvoT, alvoA, vel, t: performance.now() });
    if (!rafG) rafG = requestAnimationFrame(quadroGiro);
    return Math.max(dA, dT) / vel;
  }

  /** Campos do painel (data-bss → gravados em obj.sanit pelo BathroomSanitarySystem). */
  function camposHtml(o) {
    const op = opc(o), cb = (k, txt, tit, dis) => '<label class="map-panel-field" title="' + tit + '"><input type="checkbox" data-bss="' + k + '"' + (op[k] ? ' checked' : '') + (dis ? ' disabled' : '') + '> ' + txt + '</label>';
    const temCaixa = o.tipo !== 'vaso_valvula';
    return '<div class="map-panel-section-title" style="margin-top:6px">🚽 Vaso</div>'
      + cb('tampa', 'Tampa colocada', 'Desmarque para retirar a tampa do assento')
      + cb('tampaAberta', 'Tampa aberta', 'Abre/fecha a tampa (gira nas dobradiças)', !op.tampa)
      + cb('assentoLevantado', 'Assento levantado', 'Levanta o assento (a tampa sobe junto)')
      + (temCaixa ? cb('tampaCaixa', 'Tampa da caixa colocada', 'Desmarque para ver o mecanismo da caixa (boia, entrada, saída, tubo ladrão)') : '')
      + cb('raioX', 'Raio-X (louça translúcida)', 'Mostra as partes internas: sifão, anel de vedação, flange, tubo de esgoto')
      + cb('aroLavagem', 'Aro de lavagem (saia voltada para dentro)', 'Rebordo interno de louça na borda da bacia, que esconde o canal de lavagem (a água sai pelos furos debaixo dele). Desmarcado = bacia sem aro (rimless), mais fácil de limpar.')
      + cb('pesAssento', 'Pés de borracha do assento (partes pretas)', 'Os 4 apoios pretos sob o assento')
      + (o.tipo !== 'vaso_caixa_acoplada' && o.tipo !== 'vaso_caixa_externa' ? cb('corpoTraseiro', 'Bloco de trás da bacia', 'Desmarcado: sem o bloco de louça atrás da bacia — fica só o cano de água chegando com a curva na entrada da bacia') : '')
      + (o.tipo === 'vaso_caixa_elevada' || o.tipo === 'vaso_caixa_externa' ? cb('haste', 'Haste (alavanca) da cordinha', 'Desmarcado: sem a haste lateral — a cordinha desce rente à frente da caixa') : '')
      + '<label class="map-panel-field" title="Cor do assento e da tampa (desmarque “própria” para acompanhar a cor da louça)"><span>Cor do assento e da tampa</span><input type="color" data-bss="corAssento" value="' + (/^#[0-9a-fA-F]{6}$/.test(op.corAssento || '') ? op.corAssento : '#f7f7f5') + '" style="width:48px"></label>'
      + '<label class="map-panel-field"><button type="button" class="btn secondary sm" data-bss-cor-assento-limpa title="Volta o assento e a tampa para a mesma cor da louça">Mesma cor da louça</button></label>'
      + cb('alertaNBR', 'Faixa de alerta NBR no chão', 'Faixa vermelha translúcida na frente do vaso quando o afastamento não atende a norma (eixo ≥ 40 cm da parede/divisória lateral e ≥ 60 cm livres na frente). Vem desmarcada; marque para mostrá-la. A verificação (e o aviso em texto) continua.');   /* [224ª] o "tapete" opcional */
  }

  window.VasoDetalhado = { tuboCurvas, cilEntre, construir, descarga, emDescarga, girar, camposHtml, contornoOvo, opcoes: opc, _vivos: vivos };
})();
