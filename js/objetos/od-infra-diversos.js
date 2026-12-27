/* =====================================================================================================================
 * [190ª] Objetos detalhados — os que ainda eram só caixa/cilindro: ESTRUTURA (pilar, viga), TI (servidor de rack), INFRA ELÉTRICA
 * avulsa (eletrocalha, leito, canaleta, eletroduto), ÁREA EXTERNA (poste, vaga, cancela), ELEVADOR (cabine, botoeira),
 * AUTOMAÇÃO (interruptor remoto) e ROBÔS (base, limpeza, copa, recepcionista, casa e telhado).
 * Medidas: assets/pesquisas/pesquisa-objetos-detalhados.md (seção 5). Frente = +z local; base em y = 0; eixo x = largura.
 * Objetos animados por Script (cancela, elevador, robôs) continuam funcionando: ver ObjDet.construir (malhas "achatadas").
 * Visual genérico, sem marcas. JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const { registrar, canvasTex } = window.ObjDet;
  const TAU = Math.PI * 2;

  // ─────────────────────────── texturas (canvas, cache) ───────────────────────────
  /** Material com textura repetida (rx × ry vezes) — chave inclui a repetição (o comprimento muda a escala). */
  function texRep(c, chave, desenhar, rx, ry, ex) {
    const { K, engine, T } = c; if (K.wf) return K.plastico();
    rx = Math.max(1, Math.round(rx * 2) / 2); ry = Math.max(1, Math.round(ry * 2) / 2);
    const C = engine._odMats, k = 'tr' + chave + '_' + rx + '_' + ry;
    if (!C.has(k)) {
      const t = canvasTex(T, chave, 128, 128, desenhar).clone(); t.needsUpdate = true; t.repeat.set(rx, ry); t.wrapS = t.wrapT = T.RepeatWrapping;
      const m = new T.MeshStandardMaterial(Object.assign({ map: t, roughness: 0.6, metalness: 0 }, ex || {})); m.userData.odCompartilhado = true; C.set(k, m);
    }
    return C.get(k);
  }
  /** [305ª] textura em METROS (ObjDet.texMetro): mesma densidade em todas as faces, em qualquer medida — antes texRep, que espremia/esticava o desenho
   *  nas faces com outra medida (pedido: "Sobre o objeto Viga, dependendo das dimensões, fica embaçada a textura [...] implementando a solução para todos") */
  const texM = (c, chave, desenhar, tu, tv, ex) => (window.ObjDet.texMetro ? window.ObjDet.texMetro(c, chave, desenhar, tu, tv, ex) : texRep(c, chave, desenhar, (c.W || 1) / tu, (c.H || 1) / tv, ex));
  const desConcreto = (g, w, h) => { g.fillStyle = '#9ea2a6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { const v = 140 + Math.random() * 40 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v + 3) + ',0.35)'; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } g.strokeStyle = 'rgba(70,72,76,0.35)'; g.lineWidth = 1; for (let y = 0; y < h; y += 32) { g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(w, y + 0.5); g.stroke(); } g.fillStyle = 'rgba(60,60,64,0.5)'; [[30, 16], [98, 16], [30, 80], [98, 80]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 2, 0, TAU); g.fill(); }); };
  const desTijolo = (g, w, h) => { g.fillStyle = '#c9c2b6'; g.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let i = -1; i < 3; i++) { const x = i * 64 + (r % 2 ? 32 : 0) + 2, y = r * 16 + 2; const v = Math.random() * 30 - 15; g.fillStyle = 'rgb(' + (168 + v | 0) + ',' + (78 + v / 2 | 0) + ',' + (52 + v / 3 | 0) + ')'; g.fillRect(x, y, 60, 12); } };
  const desPerfurada = (g, w, h) => { g.fillStyle = '#b9bec4'; g.fillRect(0, 0, w, h); g.fillStyle = '#4a4f55'; for (let y = 16; y < h; y += 32) for (let x = 20; x < w; x += 44) { g.beginPath(); g.ellipse(x, y, 9, 4, 0, 0, TAU); g.fill(); } for (let i = 0; i < 300; i++) { g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(Math.random() * w, Math.random() * h, 3, 1); } };
  const desInox = (g, w, h) => { g.fillStyle = '#c6cacf'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y++) { const v = 185 + Math.random() * 30 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v + 4) + ',0.45)'; g.fillRect(0, y, w, 1); } };
  const desXadrez = (g, w, h) => { g.fillStyle = '#8f949a'; g.fillRect(0, 0, w, h); g.fillStyle = '#b5babf'; for (let y = 0; y < h; y += 16) for (let x = (y / 16 % 2) * 8; x < w; x += 16) g.fillRect(x, y + 3, 9, 3); };
  const desTelha = (g, w, h) => { g.fillStyle = '#8f3f2c'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) { g.fillStyle = 'rgba(40,10,5,0.45)'; g.fillRect(0, y, w, 3); for (let x = (y / 16 % 2) * 16; x < w; x += 32) { g.fillStyle = 'rgba(255,190,150,0.12)'; g.fillRect(x + 4, y + 4, 20, 10); g.fillStyle = 'rgba(30,8,4,0.35)'; g.fillRect(x, y + 3, 2, 13); } } };
  const desTabuas = (g, w, h) => { for (let x = 0; x < w; x += 16) { const v = Math.random() * 24 - 12; g.fillStyle = 'rgb(' + (176 + v | 0) + ',' + (128 + v | 0) + ',' + (82 + v | 0) + ')'; g.fillRect(x, 0, 16, h); g.fillStyle = 'rgba(60,35,15,0.55)'; g.fillRect(x, 0, 1.5, h); } };

  // ─────────────────────────── PILAR e VIGA ───────────────────────────
  /* [255ª] Base em TODOS os modelos ("A opção de 'Base' presente ou não deve estar presente em todos os modelos"): nos que nasceram sem ela
     (redondo, 41 × 41 com reentrâncias) fica desligada por padrão. pilarBase: true/false = escolha da pessoa. */
  const comBaseDe = (c) => { const o = c.obj || {}; return o.pilarBase === true || (o.pilarBase !== false && !(c.m && c.m.semBase)); };
  /** [255ª] Chapas do perfil H: no topo, chapa W × D; embaixo, sem base = igual à de cima; com base = chapa maior (W + 10 cm) com 4
   *  chumbadores (barra, arruela e porca sextavada) FORA do perfil — antes os chumbadores ficavam dentro das mesas e a "Base" não aparecia. */
  function placasMetal(P, c, comBase) {
    const { K, W, H, D } = c, chapa = K.pintado(0x4a545f), aco = K.metal(0x8a8f95);
    P.caixa(W, 0.02, D, 0, H - 0.01, 0, chapa);
    if (!comBase) { P.caixa(W, 0.02, D, 0, 0.01, 0, chapa); return; }
    const bw = W + 0.10, bd = D + 0.10, e = 0.025; P.caixa(bw, e, bd, 0, e / 2, 0, chapa);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => {
      const x = sx * (W / 2 + 0.025), z = sz * (D / 2 + 0.025);
      P.cil(0.0095, 0.0095, 0.06, x, e + 0.025, z, aco, { seg: 10 });            /* barra roscada (o pé fica dentro da chapa) */
      P.cil(0.02, 0.02, 0.004, x, e + 0.002, z, aco, { seg: 14 });              /* arruela */
      P.cil(0.017, 0.017, 0.014, x, e + 0.004 + 0.007, z, aco, { seg: 6 });     /* porca sextavada */
    });
  }
  function pilar(P, c, s) {
    const { K, W, H, D } = c, comBase = comBaseDe(c);   /* [214ª] base (rodapé/chumbadores) opcional: sem ela, a parte de baixo fica igual à de cima */
    if (s.redondo) {
      const r = Math.min(W, D) / 2; P.cil(r, r, H, 0, H / 2, 0, texRep(c, 'concreto', desConcreto, 2 * Math.PI * r / 0.5, H / 0.5), { seg: 32, tinta: true });
      if (comBase) P.cil(r + 0.01, r + 0.01, 0.059, 0, 0.0305, 0, K.pintado(0x6f7377), { seg: 32 });   /* [255ª] rodapé redondo */
      return;
    }
    if (s.metal) {   /* perfil H (W 250) com chapa de topo e de base (chumbadores opcionais) */
      const mt = K.pintado(c.cor || 0x5d6a78), ab = Math.min(0.02, W * 0.08), al = Math.min(0.012, W * 0.05), y0 = comBase ? 0.025 : 0.02, hc = H - 0.02 - y0;
      [-1, 1].forEach((k) => P.caixa(W * 0.9, hc, ab, 0, y0 + hc / 2, k * (D * 0.45 - ab / 2), mt, { tinta: true, semArred: true }));
      P.caixa(al, hc, D * 0.9 - ab * 2, 0, y0 + hc / 2, 0, mt, { tinta: true, semArred: true });
      placasMetal(P, c, comBase);
      return;
    }
    const mat = s.tijolo ? texM(c, 'tijolo', desTijolo, 0.25, 0.26) : texM(c, 'concreto', desConcreto, 0.5, 0.5);   /* [305ª] em metros */
    /* [255ª] "Mesmo a opção 'Cantos arredondados' estando desativada, os cantos do pilar estão ficando com o chanfrado padrão de 1,2 cm": sem a
       opção, quinas vivas; com ela, o raio/chanfro escolhido */
    P.caixa(W, H, D, 0, H / 2, 0, mat, P.arred > 0 ? { r: P.arred, tinta: true } : { tinta: true, semArred: true });
    if (!s.tijolo && comBase) P.caixa(W + 0.02, 0.059, D + 0.02, 0, 0.0305, 0, K.pintado(0x6f7377));   /* rodapé de proteção (1 mm acima do chão: sem face dupla embaixo) */
  }
  /* [226ª] Pilar 41 × 41 cm com reentrâncias: "Dentro deste volume, na frente e atrás, há uma reentrância de 20 cm × 14 cm que se estende pela
     extensão do pilar. Na extremidade, também ficam os 10,5 cm. [...] contorno interno de 10,5 cm. Deve ser possível colocar mais um volume
     de contorno no meio, com posição e espessura ajustáveis. Tanto o contorno de baixo quanto o de cima são opcionais. Desabilitados, ficam
     dois volumes de 10,5 cm de cima a baixo; com o do meio, fica um 'H' na frente e atrás."
     Peças: alma central (entre as reentrâncias), 2 montantes laterais de altura inteira e, dentro de cada reentrância, os volumes de
     contorno (baixo / cima / meio) que fecham a reentrância — tudo lado a lado, sem faces sobrepostas. */
  const PRE_PAD = { reLarg: 0.20, reProf: 0.14, borda: 0.105, baixo: true, cima: true, meio: false, meioPos: null, meioEsp: 0.105 };
  const preCfg = (o) => Object.assign({}, PRE_PAD, (o && o.pilarRe) || {});
  function pilarReentrancia(P, c) {
    const { W, H, D, obj } = c, s = preCfg(obj), mat = texM(c, 'concreto', desConcreto, 0.5, 0.5);   /* [305ª] em metros */
    const rw = Math.max(0.02, Math.min(s.reLarg, W - 0.04)), rd = Math.max(0.01, Math.min(s.reProf, D / 2 - 0.01)), lado = (W - rw) / 2, b = Math.max(0.005, Math.min(s.borda, H / 3));
    [-1, 1].forEach((k) => P.caixa(lado, H, D, k * (rw / 2 + lado / 2), H / 2, 0, mat, { tinta: true }));                    /* montantes laterais (10,5 cm de cada lado) */
    P.caixa(rw, H, D - 2 * rd, 0, H / 2, 0, mat, { tinta: true });                                                             /* alma entre as reentrâncias */
    const vols = [];
    if (s.baixo) vols.push([0, b]);
    if (s.cima) vols.push([H - b, H]);
    if (s.meio) { const e = Math.max(0.01, Math.min(+s.meioEsp || 0.105, H)), yc = Math.max(e / 2, Math.min(H - e / 2, s.meioPos == null ? H / 2 : +s.meioPos)); vols.push([yc - e / 2, yc + e / 2]); }
    vols.forEach(([y0, y1]) => [-1, 1].forEach((k) => P.caixa(rw, y1 - y0, rd, 0, (y0 + y1) / 2, k * (D / 2 - rd / 2), mat, { tinta: true })));   /* contornos que fecham a reentrância na frente e atrás */
  }
  function viga(P, c, s) {
    const { K, W, H, D } = c;
    if (s.metal) { const mt = K.pintado(c.cor || 0x8b3a2b), ab = Math.min(0.016, H * 0.06); [ab / 2, H - ab / 2].forEach((y) => P.caixa(W, ab, D, 0, y, 0, mt, { tinta: true })); P.caixa(W, H - ab * 2, Math.min(0.01, D * 0.08), 0, H / 2, 0, mt, { tinta: true }); for (let x = -W / 2 + 0.5; x < W / 2; x += 1) [-1, 1].forEach((k) => P.caixa(0.008, H - ab * 2, D / 2 - 0.01, x, H / 2, k * D / 4, mt)); return; }   /* perfil I com enrijecedores */
    if (s.madeira) { const km = K.madeira(c.cor || 0xb98a55); P.caixa(W, H, D, 0, H / 2, 0, km.map && window.ObjDet.texMetro ? window.ObjDet.texMetro(c, 'madeiraViga' + (c.cor || 0xb98a55), km.map, 1.2, 0.6, { roughness: 0.62 }) : km, { r: 0.006, tinta: true });   /* [305ª] madeira em metros (antes 1 desenho esticado na viga inteira) */ for (let i = 1; i < 5; i++) P.caixa(W + 0.001, 0.0015, D + 0.001, 0, i * H / 5, 0, K.madeira(0x8a5f35)); return; }   /* madeira laminada colada (lamelas) */
    P.caixa(W, H, D, 0, H / 2, 0, texM(c, 'concreto', desConcreto, 0.5, 0.5) /* [305ª] em metros (era W/0,5 × H/0,5 em todas as faces) */, P.arred > 0 ? { r: P.arred, tinta: true } : { tinta: true, semArred: true });   /* [255ª] sem o chanfro fixo de 1,2 cm */
  }
  /* [214ª] Pedido verbatim: "A parte de baixo do objeto pilar (que fica na base) deve ser opcional nas propriedades (deixando em cima e em
     baixo do mesmo jeito)." Caixa "Base" no painel: desmarcada, some o rodapé de proteção (concreto) ou os chumbadores (perfil H). */
  /* [255ª] Os controles antigos do modelo com reentrâncias (largura/profundidade, contornos de baixo/cima, volume do meio, "⇕ Volume no meio da
     altura") saíram: o pedido foi trocá-los pela lista de volumes por face (js/objetos/od-reentrancias.js, que monta as seções de todos os
     modelos — Base, Posições, Reentrâncias, Aberturas — e od-pilar-projecoes.js, Projeções). Aqui fica só a Base, em TODOS os modelos
     (reserva, caso aqueles módulos não carreguem). */
  const painelPilar = (obj) => { const d = window.ObjDet.REG.pilar, m = d && d.modelos[window.ObjDet.modeloDe(obj)]; const on = obj.pilarBase === true || (obj.pilarBase !== false && !(m && m.semBase)); return '<div class="map-panel-section"><div class="map-panel-section-title">🏛️ Pilar</div><label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="obj-pilar-base" style="width:auto"' + (on ? ' checked' : '') + '><span>Base (rodapé de proteção / chumbadores)</span></label><div style="font-size:11px;opacity:.75">Desmarcada, a parte de baixo fica igual à de cima.</div></div>'; };
  const wirePilar = (panel, obj, ctx, salvarCampo) => { const c = panel.querySelector('#obj-pilar-base'); if (c) c.addEventListener('change', () => salvarCampo({ pilarBase: c.checked })); };
  /* [252ª] Pedido: "no Pilar, remover 'Pilar de concreto 120 x 60 cm (pé-direito)' e 'Pilar de tijolo aparente' (o tijolo vai para o campo
     'Tipo' do revestimento)". O padrão passa a ser o de 30 × 30 cm; medidas livres continuam pelo "Personalizado". */
  registrar('pilar', { padrao: 'concreto_30x30', alturaDoAndar: true /* [217ª] a altura acompanha o pé-direito: não conta para "Personalizado" */, painelExtra: painelPilar, wireExtra: wirePilar, modelos: {
    concreto_30x30: { rotulo: 'Pilar de concreto 30 × 30 cm', w: 0.3, d: 0.3, h: 2.8, build: (P, c) => pilar(P, c, {}) },
    redondo_40: { rotulo: 'Pilar redondo de concreto Ø 40 cm', semBase: true, w: 0.4, d: 0.4, h: 2.8, build: (P, c) => pilar(P, c, { redondo: true }) },
    metalico_h: { rotulo: 'Pilar metálico perfil H 25 × 25 cm, com chapa de base e chumbadores', w: 0.25, d: 0.25, h: 2.8, build: (P, c) => pilar(P, c, { metal: true }), placas: placasMetal },
    reentrancia_41: { rotulo: 'Pilar de concreto 41 × 41 cm com reentrâncias de 20 × 14 cm na frente e atrás (contorno de 10,5 cm)', info: 'Volumes de contorno por face (de cima, do meio, de baixo e extras), com nome e snap', semBase: true, reentrancia: true, w: 0.41, d: 0.41, h: 2.8, build: pilarReentrancia },   /* [226ª] */
  } });
  registrar('viga', { semEmpilhar: true, padrao: 'concreto', modelos: {
    concreto: { rotulo: 'Viga de concreto armado 20 × 40 cm', w: 3.0, d: 0.2, h: 0.4, y0: 2.4, build: (P, c) => viga(P, c, {}) },
    metalica_i: { rotulo: 'Viga metálica perfil I 20 × 30 cm (pintura de fundo)', w: 3.0, d: 0.2, h: 0.3, y0: 2.5, build: (P, c) => viga(P, c, { metal: true }) },
    madeira: { rotulo: 'Viga de madeira laminada colada 12 × 30 cm', w: 3.0, d: 0.12, h: 0.3, y0: 2.5, build: (P, c) => viga(P, c, { madeira: true }) },
  } });

  // ─────────────────────────── SERVIDOR DE RACK (19", EIA-310) ───────────────────────────
  function servidor(P, c, s) {
    const { K, W, H, D } = c, orelha = 0.0165, Wc = W - orelha * 2, preto = K.plastico(c.cor || 0x24272c, 0.45);
    P.caixa(Wc, H - 0.001, D - 0.02, 0, H / 2, -0.01, K.pintado(0x3a3f46), { tinta: true });                       /* chassi */
    [-1, 1].forEach((k) => { P.caixa(orelha, H, 0.003, k * (W / 2 - orelha / 2), H / 2, D / 2 - 0.0015, K.metal(0x9ea3a9)); for (let u = 0; u < s.u; u++) P.cil(0.003, 0.003, 0.004, k * (W / 2 - orelha / 2), 0.0222 + u * 0.04445, D / 2 + 0.001, K.metal(0xd0d3d7), { rx: Math.PI / 2, seg: 8 }); });   /* orelhas com parafusos */
    const nB = s.baias, cols = s.cols, linhas = Math.ceil(nB / cols);
    const fr = K.textura('srv_baia', (g, w, h) => { g.fillStyle = '#1b1d21'; g.fillRect(0, 0, w, h); g.fillStyle = '#2e3238'; for (let y = 6; y < h - 6; y += 6) g.fillRect(6, y, w * 0.62, 3); g.fillStyle = '#5a6068'; g.fillRect(w * 0.72, 4, w * 0.22, h - 8); g.fillStyle = '#22c55e'; g.fillRect(w * 0.76, h * 0.2, 6, 6); g.fillStyle = '#3b82f6'; g.fillRect(w * 0.76, h * 0.6, 6, 6); }, 64, 128);
    const larg = Wc * 0.78, bw = larg / cols, bh = (H - 0.008) / linhas;
    for (let i = 0; i < nB; i++) { const col = i % cols, lin = Math.floor(i / cols); P.caixa(bw - 0.002, bh - 0.002, 0.004, -Wc / 2 + 0.065 + bw * (col + 0.5), 0.004 + bh * (lin + 0.5), D / 2 + 0.001, fr); }   /* baias de disco */
    P.caixa(0.06, H - 0.006, 0.004, -Wc / 2 + 0.031, H / 2, D / 2 + 0.001, preto);                                     /* painel de controle */
    P.cil(0.005, 0.005, 0.004, -Wc / 2 + 0.032, H * 0.65, D / 2 + 0.004, K.led(0x60a5fa), { rx: Math.PI / 2, seg: 12 });
    P.cil(0.0025, 0.0025, 0.004, -Wc / 2 + 0.02, H * 0.3, D / 2 + 0.004, K.led(0x22c55e), { rx: Math.PI / 2, seg: 8 });
    const gw = Wc - 0.07 - larg; P.caixa(gw, H - 0.008, 0.003, Wc / 2 - gw / 2 - 0.002, H / 2, D / 2 + 0.001, K.textura('srv_grade', (g, w, h) => { g.fillStyle = '#2a2d33'; g.fillRect(0, 0, w, h); g.fillStyle = '#0d0e10'; for (let y = 3; y < h; y += 6) for (let x = 3 + (y / 6 % 2) * 3; x < w; x += 6) { g.beginPath(); g.arc(x, y, 1.8, 0, TAU); g.fill(); } }, 64, 64));
    /* traseira: 2 fontes redundantes + portas */
    [-1, 1].forEach((k, i) => { P.caixa(0.075, Math.min(H - 0.006, 0.04), 0.004, k * (Wc / 2 - 0.05), Math.min(H - 0.006, 0.04) / 2 + 0.003, -D / 2 - 0.001, preto); P.cil(0.0025, 0.0025, 0.003, k * (Wc / 2 - 0.02), 0.012, -D / 2 - 0.003, K.led(i ? 0x22c55e : 0xf59e0b), { rx: Math.PI / 2, seg: 8 }); });
    for (let i = 0; i < 4; i++) P.caixa(0.012, 0.01, 0.003, -0.05 + i * 0.018, 0.012, -D / 2 - 0.001, K.metal(0x8a8f95));
  }
  registrar('servidor_rack', { padrao: 'u2', modelos: {
    u1: { rotulo: 'Servidor 1U (19", 10 baias 2,5")', info: '1U = 44,45 mm; largura com orelhas 482,6 mm', w: 0.4826, d: 0.7, h: 0.04445, build: (P, c) => servidor(P, c, { u: 1, baias: 10, cols: 10 }) },
    u2: { rotulo: 'Servidor 2U (19", 12 baias 3,5")', w: 0.4826, d: 0.7, h: 0.0889, build: (P, c) => servidor(P, c, { u: 2, baias: 12, cols: 4 }) },
    u4: { rotulo: 'Storage 4U (19", 24 baias)', w: 0.4826, d: 0.75, h: 0.1778, build: (P, c) => servidor(P, c, { u: 4, baias: 24, cols: 6 }) },
  } });

  // ─────────────────────────── ELETROCALHA, LEITO, CANALETA, ELETRODUTO (peça avulsa, comprimento em z) ───────────────────────────
  function eletrocalha(P, c, s) {
    const { K, W, H, D } = c, ch = 0.0015, gal = s.lisa ? K.metal(0xc5cad0, 0.35) : texM(c, 'perfurada', desPerfurada, 0.06, 0.1, { metalness: 0.6, roughness: 0.4 });
    P.caixa(W, ch, D, 0, ch / 2, 0, gal, { tinta: true });
    [-1, 1].forEach((k) => { P.caixa(ch, H, D, k * (W / 2 - ch / 2), H / 2, 0, gal, { tinta: true }); P.caixa(0.012, ch, D, k * (W / 2 - 0.006), H - ch / 2, 0, K.metal(0xc5cad0, 0.35)); });   /* abas */
    if (s.tampa) P.caixa(W + 0.006, ch, D, 0, H + ch / 2, 0, K.metal(0xcfd3d8, 0.32));
    [-1, 1].forEach((k) => P.caixa(W - 0.004, H * 0.8, 0.06, 0, H * 0.4 + ch, k * (D / 2 - 0.03), K.metal(0xaeb4ba, 0.4), { sx: 1 }));   /* emendas nas pontas */
    for (let z = -D / 2 + 0.25; z < D / 2; z += 1.0) P.caixa(W + 0.04, 0.04, 0.04, 0, -0.02, z, K.pintado(0x8d939a));   /* perfilado de apoio */
  }
  function perfilado(P, c) {
    const { K, W, H, D } = c, gal = texM(c, 'perfurada', desPerfurada, 0.03, 0.05, { metalness: 0.6, roughness: 0.4 }), ch = 0.0019;
    P.caixa(W, ch, D, 0, H - ch / 2, 0, gal, { tinta: true }); [-1, 1].forEach((k) => { P.caixa(ch, H, D, k * (W / 2 - ch / 2), H / 2, 0, gal, { tinta: true }); P.caixa(0.008, ch, D, k * (W / 2 - 0.004 - ch), ch / 2, 0, gal); });
  }
  function leito(P, c, s) {
    const { K, W, H, D } = c, ar = K.metal(0xd4d8dd, 0.3);
    if (s.escada) {   /* leito tipo escada: 2 longarinas em C + travessas a cada 30 cm */
      [-1, 1].forEach((k) => { P.caixa(0.002, H, D, k * W / 2, H / 2, 0, ar, { tinta: true }); [0.001, H - 0.001].forEach((y) => P.caixa(0.02, 0.002, D, k * (W / 2 - 0.01), y, 0, ar)); });
      for (let z = -D / 2 + 0.15; z < D / 2; z += 0.3) P.caixa(W, 0.015, 0.03, 0, 0.0075, z, ar);
      return;
    }
    const r = 0.0022, n = Math.max(3, Math.round(W / 0.05));   /* aramado: fios longitudinais + "U" transversais a cada 10 cm */
    for (let i = 0; i <= n; i++) P.cilDeitado(r, D, 'z', -W / 2 + i * W / n, r, 0, ar, { seg: 6 });
    [-1, 1].forEach((k) => [H * 0.5, H].forEach((y) => P.cilDeitado(r, D, 'z', k * W / 2, y, 0, ar, { seg: 6 })));
    for (let z = -D / 2 + 0.05; z < D / 2; z += 0.1) P.tubo([[-W / 2, H, z], [-W / 2, 0, z], [W / 2, 0, z], [W / 2, H, z]], r * 1.1, ar, { seg: 5 });
  }
  function canaleta(P, c, s) {
    const { K, W, H, D } = c, pvc = K.plastico(c.cor || 0xf2f2ee, 0.5), e = 0.0015;
    P.caixa(W, e, D, 0, e / 2, 0, pvc, { tinta: true }); [-1, 1].forEach((k) => P.caixa(e, H - e, D, k * (W / 2 - e / 2), (H - e) / 2, 0, pvc, { tinta: true }));
    P.caixa(W + 0.002, e * 1.4, D, 0, H - e * 0.7, 0, pvc, { r: 0.002, tinta: true }); [-1, 1].forEach((k) => P.caixa(e, 0.004, D, k * (W / 2 + 0.0008), H - 0.003, 0, pvc));   /* tampa de encaixe */
    if (s.dupla) P.caixa(e, H * 0.85, D, 0, H * 0.43, 0, pvc);
    [-1, 1].forEach((k) => P.caixa(W + 0.004, H + 0.003, 0.008, 0, (H + 0.003) / 2, k * (D / 2 - 0.004), pvc, { r: 0.002 }));   /* tampas de extremidade */
  }
  function eletroduto(P, c, s) {
    const { K, W, D } = c, r = W / 2, cor = s.galv ? K.metal(0xb8bdc3, 0.32) : s.corrugado ? K.plastico(c.cor || 0xf2c230, 0.5) : K.plastico(c.cor || 0x2b2e33, 0.45);
    if (s.corrugado) { P.cilDeitado(r * 0.9, D, 'z', 0, r, 0, cor, { seg: 14, tinta: true }); for (let z = -D / 2 + 0.006; z < D / 2; z += 0.012) P.toro(r * 0.93, r * 0.12, 0, r, z, cor, { seg: 14, segT: 4 }); return; }
    P.cilDeitado(r, D, 'z', 0, r, 0, cor, { seg: 16, tinta: true });
    [-1, 1].forEach((k) => P.cilDeitado(r * 1.18, 0.05, 'z', 0, r, k * (D / 2 - 0.025), s.galv ? K.metal(0xa3a9af, 0.3) : cor, { seg: 16 }));   /* luvas */
    for (let z = -D / 2 + 0.5; z < D / 2; z += 1.0) P.tubo([[-r - 0.012, 0.001, z], [-r - 0.001, 0.001, z], [-r - 0.002, r * 1.6, z], [0, r * 2 + 0.002, z], [r + 0.002, r * 1.6, z], [r + 0.001, 0.001, z], [r + 0.012, 0.001, z]], 0.0018, K.metal(0xc9cdd2), { curvo: true, seg: 5 });   /* abraçadeiras tipo D */
  }
  registrar('eletrocalha', { padrao: 'perfurada', modelos: {
    perfurada: { rotulo: 'Eletrocalha perfurada tipo U 200 × 100 mm (2 m)', info: 'Chapa de aço galvanizado #22; comprimento no eixo da profundidade', w: 0.2, d: 2, h: 0.1, build: (P, c) => eletrocalha(P, c, {}) },
    lisa_tampa: { rotulo: 'Eletrocalha lisa 100 × 50 mm com tampa (2 m)', w: 0.1, d: 2, h: 0.05, build: (P, c) => eletrocalha(P, c, { lisa: true, tampa: true }) },
    perfilado: { rotulo: 'Perfilado perfurado 38 × 38 mm (2 m)', w: 0.038, d: 2, h: 0.038, build: perfilado },
  } });
  registrar('leito', { padrao: 'aramado', modelos: {
    aramado: { rotulo: 'Leito aramado (eletrocalha de arame) 300 × 50 mm (2 m)', w: 0.3, d: 2, h: 0.05, build: (P, c) => leito(P, c, {}) },
    escada: { rotulo: 'Leito para cabos tipo escada 300 × 100 mm (2 m)', w: 0.3, d: 2, h: 0.1, build: (P, c) => leito(P, c, { escada: true }) },
  } });
  registrar('canaleta', { padrao: 'simples', modelos: {
    simples: { rotulo: 'Canaleta PVC 50 × 20 mm com tampa (2 m)', w: 0.05, d: 2, h: 0.02, build: (P, c) => canaleta(P, c, {}) },
    dupla: { rotulo: 'Canaleta PVC 110 × 20 mm com divisória (2 m)', w: 0.11, d: 2, h: 0.02, build: (P, c) => canaleta(P, c, { dupla: true }) },
  } });
  registrar('eletroduto', { padrao: 'pvc', modelos: {
    pvc: { rotulo: 'Eletroduto rígido PVC 3/4" (Ø 25 mm) com luvas e abraçadeiras', w: 0.025, d: 2, h: 0.025, build: (P, c) => eletroduto(P, c, {}) },
    galvanizado: { rotulo: 'Eletroduto de aço galvanizado 1" (Ø 33 mm)', w: 0.0334, d: 2, h: 0.0334, build: (P, c) => eletroduto(P, c, { galv: true }) },
    corrugado: { rotulo: 'Eletroduto corrugado flexível 3/4" (amarelo)', w: 0.025, d: 2, h: 0.025, build: (P, c) => eletroduto(P, c, { corrugado: true }) },
  } });

  /* [191ª] o POSTE mudou para js/objetos/od-postes.js (modelos clássicos/ornamentados e vidros removíveis/quebrados) */

  // ─────────────────────────── VAGA DE ESTACIONAMENTO (pintura no piso) ───────────────────────────
  function vaga(P, c, s) {
    const { K, W, D, T } = c, y = 0.004, lw = 0.1, br = K.pintado(s.amarela ? 0xf2c230 : 0xf4f4f0);
    const faixa = s.faixa || 0, Wv = W - faixa, x0 = -W / 2 + faixa;   /* faixa de proteção (PCD) do lado esquerdo */
    const pl = (w, d, x, z, m) => P.add(new T.PlaneGeometry(w, d), m, x, y, z, { rx: -Math.PI / 2 });
    if (s.fundo) pl(Wv - lw, D - lw, x0 + Wv / 2, lw / 2, K.pintado(s.fundo));
    pl(lw, D, x0 + lw / 2, 0, br); pl(lw, D, W / 2 - lw / 2, 0, br); pl(Wv, lw, x0 + Wv / 2, -D / 2 + lw / 2, br);   /* 2 laterais + fundo (a frente fica aberta) */
    if (faixa) { pl(lw, D, -W / 2 + lw / 2, 0, br); for (let z = -D / 2 + 0.4; z < D / 2 - 0.2; z += 0.5) P.add(new T.PlaneGeometry(0.08, faixa * 1.3), br, -W / 2 + faixa / 2, y, z, { rx: -Math.PI / 2, rz: Math.PI / 4 }); }   /* zebrado da faixa */
    if (s.simbolo) {
      const tx = K.textura('vaga_' + s.simbolo, (g, w, h) => { g.fillStyle = '#1f5fbf'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.strokeStyle = '#fff'; if (s.simbolo === 'pcd') { g.beginPath(); g.arc(w * 0.5, h * 0.2, w * 0.08, 0, TAU); g.fill(); g.lineWidth = w * 0.07; g.lineCap = 'round'; g.beginPath(); g.moveTo(w * 0.46, h * 0.32); g.lineTo(w * 0.44, h * 0.56); g.lineTo(w * 0.66, h * 0.56); g.lineTo(w * 0.74, h * 0.78); g.stroke(); g.beginPath(); g.moveTo(w * 0.45, h * 0.42); g.lineTo(w * 0.62, h * 0.42); g.stroke(); g.lineWidth = w * 0.05; g.beginPath(); g.arc(w * 0.44, h * 0.66, w * 0.2, Math.PI * 0.65, Math.PI * 2.05); g.stroke(); } else { g.font = 'bold ' + (h * 0.26 | 0) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('IDOSO', w / 2, h / 2); } }, 256, 256);
      P.add(new T.PlaneGeometry(0.9, 0.9), tx, x0 + Wv / 2, y + 0.001, D / 2 - 1.2, { rx: -Math.PI / 2 });
    }
    if (s.numero !== false) { const n = String(c.obj.numeroVaga || ((c.obj.nome || '').match(/\d+/) || [''])[0] || ''); if (n) P.add(new T.PlaneGeometry(0.5, 0.35), K.textura('vaga_n' + n, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#3a3d42'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f4f0'; g.font = 'bold ' + (h * 0.8 | 0) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, w / 2, h / 2 + 2); }, 128, 90), x0 + Wv / 2, y + 0.001, -D / 2 + 0.45, { rx: -Math.PI / 2 }); }
    if (s.batente) P.caixa(Math.min(1.6, Wv * 0.6), 0.1, 0.15, x0 + Wv / 2, 0.05, -D / 2 + 0.7, texM(c, 'concreto', desConcreto, 0.5, 0.5), { r: 0.02, chanfro: 0.02 });   /* batente de roda */
  }
  registrar('vaga-estacionamento', { naoApoio: true, padrao: 'carro', modelos: {
    carro: { rotulo: 'Vaga de carro 2,50 × 5,00 m (pintura branca)', info: 'Linhas de 10 cm; frente aberta (lado +z)', w: 2.5, d: 5, h: 0.02, build: (P, c) => vaga(P, c, {}) },
    carro_batente: { rotulo: 'Vaga de carro 2,50 × 5,00 m com batente de roda', w: 2.5, d: 5, h: 0.12, build: (P, c) => vaga(P, c, { batente: true }) },
    pcd: { rotulo: 'Vaga PCD 2,50 × 5,00 m + faixa de 1,20 m (símbolo azul)', info: 'Faixa de circulação zebrada à esquerda', w: 3.7, d: 5, h: 0.02, build: (P, c) => vaga(P, c, { faixa: 1.2, simbolo: 'pcd' }) },
    idoso: { rotulo: 'Vaga de idoso 2,50 × 5,00 m', w: 2.5, d: 5, h: 0.02, build: (P, c) => vaga(P, c, { simbolo: 'idoso' }) },
    moto: { rotulo: 'Vaga de moto 1,00 × 2,00 m (pintura amarela)', w: 1.0, d: 2.0, h: 0.02, build: (P, c) => vaga(P, c, { amarela: true }) },
  } });

  // ─────────────────────────── CANCELA ───────────────────────────
  function cancelaPoste(P, c, s) {
    const { K, W, H, D } = c, corpo = K.pintado(c.cor || 0xd23a3a), cinza = K.pintado(0x3a3e45);
    if (s.apoio) {   /* poste de apoio da haste (garfo) */
      P.cil(0.04, 0.04, H - 0.1, 0, (H - 0.1) / 2, 0, corpo, { seg: 14, tinta: true }); P.caixa(0.16, 0.01, 0.16, 0, 0.005, 0, cinza);
      [-1, 1].forEach((k) => P.caixa(0.012, 0.14, 0.03, 0, H - 0.07, k * 0.05, corpo)); P.caixa(0.03, 0.01, 0.13, 0, H - 0.14, 0, K.borracha());
      return;
    }
    P.caixa(W, H - 0.06, D, 0, 0.02 + (H - 0.06) / 2, 0, corpo, { r: 0.015, tinta: true });                               /* gabinete de aço */
    P.caixa(W + 0.03, 0.04, D + 0.03, 0, H - 0.02, 0, cinza, { r: 0.01 }); P.caixa(W + 0.04, 0.02, D + 0.04, 0, 0.01, 0, cinza);   /* tampa e base */
    P.caixa(W * 0.7, H * 0.55, 0.004, 0, H * 0.42, D / 2 + 0.002, K.pintado(0xc23434));                                     /* porta de inspeção */
    P.cil(0.008, 0.008, 0.01, W * 0.25, H * 0.55, D / 2 + 0.007, K.cromo(), { rx: Math.PI / 2, seg: 10 });                   /* fechadura */
    for (let i = 0; i < 5; i++) P.caixa(W * 0.5, 0.006, 0.003, 0, H * 0.2 + i * 0.03, -D / 2 - 0.002, cinza);                 /* ventilação */
    P.cil(0.06, 0.06, 0.05, W / 2 + 0.025, H - 0.14, 0, cinza, { rz: Math.PI / 2, seg: 18 });                                /* cubo do eixo (lado +x) */
    P.caixa(W * 0.9, 0.02, D * 0.9, 0, H + 0.005, 0, K.led(0x22c55e));                                                      /* faixa de LED no topo */
  }
  function cancelaHaste(P, c, s) {
    const { K, W, H, D, T } = c, r = Math.min(H, D) / 2, faixa = K.textura('haste_listra', (g, w, h) => { for (let x = 0; x < w; x += 32) { g.fillStyle = (x / 32) % 2 ? '#d71f26' : '#f6f6f2'; g.fillRect(x, 0, 32, h); } }, 256, 16, { roughness: 0.35 });
    const geo = new T.CylinderGeometry(r, r, W - 0.04, 18, 1); const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * (W / 0.5), uv.getX(i));   /* listras ao longo do comprimento */
    if (faixa.map) { faixa.map.wrapS = faixa.map.wrapT = T.RepeatWrapping; }
    /* [378ª] a haste inteira gira no eixo (a braçadeira da ponta esquerda): E levanta e baixa. Na cancela automática, o E no gabinete comanda a haste encostada nele */
    const xe = -W / 2 + 0.06, ye = H / 2;
    P.sub(xe, ye, 0, { movel: { chave: 'haste', tipo: 'porta', eixo: 'z', angulo: 1.48, dur: 2.2, rotulos: ['levantar a cancela', 'baixar a cancela'] } }, (Q) => {
      Q.add(geo, faixa, -xe, H / 2 - ye, 0, { rz: Math.PI / 2, sz: D > H ? 1.3 : 1 });
      Q.caixa(W - 0.06, 0.02, r * 1.2, -xe, 0.004 - ye, 0, K.borracha(0x1c1c1c));                                                    /* borracha de proteção embaixo */
      Q.cil(r * 1.08, r * 1.08, 0.03, W / 2 - 0.015 - xe, H / 2 - ye, 0, K.plastico(0x1c1c1c), { rz: Math.PI / 2, seg: 18 });            /* ponteira */
      Q.caixa(0.12, H * 1.6, D * 1.6, -W / 2 + 0.06 - xe, H / 2 - ye, 0, K.pintado(0x3a3e45), { r: 0.01 });                              /* fixação no eixo */
      if (s.led) for (let i = 0; i < 8; i++) Q.caixa((W - 0.3) / 8 - 0.02, 0.008, 0.004, -W / 2 + 0.2 + (i + 0.5) * (W - 0.3) / 8 - xe, H / 2 - ye, r * (D > H ? 1.3 : 1) + 0.0008, K.led(i % 2 ? 0xef4444 : 0x22c55e));   /* [378ª] a fita de LED estava dentro da haste (que é ovalada) */
      if (s.grade) for (let x = -W / 2 + 0.3; x < W / 2 - 0.1; x += 0.15) Q.cil(0.006, 0.006, 0.45, x - xe, -0.22 - ye, 0, K.metal(0xcfd3d7), { seg: 6 });   /* saia de grade */
    });
  }
  registrar('cancela-poste', { padrao: 'gabinete', modelos: {
    gabinete: { rotulo: 'Cancela automática — gabinete de aço 30 × 30 × 100 cm', info: 'Motor e controlador dentro; a haste sai do lado +x (medidas aproximadas)', w: 0.3, d: 0.3, h: 1.0, build: (P, c) => cancelaPoste(P, c, {}) },
    apoio: { rotulo: 'Poste de apoio da haste (garfo)', w: 0.16, d: 0.16, h: 0.9, build: (P, c) => cancelaPoste(P, c, { apoio: true }) },
  } });
  registrar('cancela-haste', { semEmpilhar: true, padrao: 'listrada', modelos: {
    listrada: { rotulo: 'Haste de alumínio 2,2 m com faixas refletivas', w: 2.2, d: 0.08, h: 0.08, y0: 0.9, build: (P, c) => cancelaHaste(P, c, {}) },
    led: { rotulo: 'Haste 3 m com LED (vermelho/verde)', w: 3.0, d: 0.1, h: 0.08, y0: 0.9, build: (P, c) => cancelaHaste(P, c, { led: true }) },
    grade: { rotulo: 'Haste 3 m com saia de grade', w: 3.0, d: 0.08, h: 0.08, y0: 0.9, build: (P, c) => cancelaHaste(P, c, { grade: true }) },
  } });

  // ─────────────────────────── ELEVADOR ───────────────────────────
  function cabine(P, c, s) {
    const { K, W, H, D } = c, inox = texRep(c, 'inox', desInox, 2, 2, { metalness: 0.75, roughness: 0.32 }), e = 0.04, piso = 0.08;
    const parede = s.vidro ? K.vidro(0xcfe3ee, 0.28) : inox, carga = s.carga;
    P.caixa(W, piso, D, 0, piso / 2, 0, carga ? texM(c, 'xadrez', desXadrez, 0.3, 0.3, { metalness: 0.7, roughness: 0.4 }) : K.pintado(0x3b3f45));   /* piso */
    P.caixa(W, 0.1, D, 0, H - 0.05, 0, K.pintado(0xe9ebee));                                                               /* teto */
    for (let i = 0; i < 2; i++) P.caixa(W * 0.6, 0.006, 0.12, 0, H - 0.103, -D * 0.2 + i * D * 0.4, window.ObjDetLuz ? window.ObjDetLuz.matLuz(c, 0xf3f6ff, 1.0) : K.emissor(0xf3f6ff));   /* luminárias LED do teto */
    P.caixa(W, H - piso - 0.1, e, 0, piso + (H - piso - 0.1) / 2, -D / 2 + e / 2, parede, { tinta: !s.vidro });               /* fundo */
    [-1, 1].forEach((k) => P.caixa(e, H - piso - 0.1, D - e, k * (W / 2 - e / 2), piso + (H - piso - 0.1) / 2, e / 2, parede, { tinta: !s.vidro }));
    if (s.vidro) { [-1, 1].forEach((k) => { P.caixa(0.05, H - 0.18, 0.05, k * (W / 2 - 0.025), H / 2, -D / 2 + 0.025, inox); }); P.caixa(W, 0.05, 0.05, 0, 1.0, -D / 2 + 0.025, inox); }
    if (!carga && !s.vidro) P.caixa(W * 0.7, 1.0, 0.006, 0, 1.45, -D / 2 + e + 0.003, K.cromo());                            /* espelho no fundo */
    /* corrimão a 87,5 cm (NM 313) */
    if (!carga) { const rz = -D / 2 + e + 0.05; P.cilDeitado(0.018, W - 0.3, 'x', 0, 0.875, rz, K.cromo(), { seg: 12 }); [-1, 1].forEach((k) => P.tubo([[k * (W / 2 - 0.15), 0.875, rz], [k * (W / 2 - 0.12), 0.875, rz - 0.04], [k * (W / 2 - 0.12), 0.875, -D / 2 + e]], 0.016, K.cromo(), { curvo: true, seg: 6 })); }
    if (carga) for (let y = 0.3; y < H - 0.3; y += 0.4) [-1, 1, 0].forEach((k) => P.caixa(k ? 0.03 : W - 0.1, 0.12, k ? D - 0.1 : 0.03, k * (W / 2 - e - 0.015), y, k ? 0.02 : -D / 2 + e + 0.015, K.madeira(0x9a7448)));   /* protetores de madeira */
    /* frente: marco + portas de 2 folhas (central). Aberta: folhas recolhidas nas laterais */
    const vao = Math.min(W - 0.3, s.vao || 0.9), zf = D / 2 - 0.03, laterais = (W - vao) / 2;
    [-1, 1].forEach((k) => P.caixa(laterais, H - piso - 0.1, 0.05, k * (W / 2 - laterais / 2), piso + (H - piso - 0.1) / 2, zf, inox, { tinta: true }));
    P.caixa(vao, 0.12, 0.05, 0, H - 0.16, zf, inox); P.caixa(W, 0.03, 0.12, 0, piso + 0.015, D / 2 - 0.06, K.metal(0xa9aeb4, 0.3));   /* travessa e soleira */
    const hp = H - piso - 0.22;
    [-1, 1].forEach((k) => { const x = s.aberta ? k * (vao / 2 + vao / 4 - 0.02) : k * vao / 4; P.caixa(vao / 2 - 0.004, hp, 0.025, x, piso + hp / 2, zf + 0.04, inox, { tinta: true }); });
    P.caixa(W - 0.1, 0.25, 0.01, 0, -0.12, D / 2 - 0.005, K.pintado(0x50555c));                                             /* avental (guarda-pés) */
    /* botoeira de cabine (lado direito, junto à porta) */
    const bx = W / 2 - e - 0.006, bz = D / 2 - 0.25;
    P.caixa(0.008, 0.6, 0.14, bx, 1.15, bz, K.cromo());
    const tex = K.textura('cop', (g, w, h) => { g.fillStyle = '#c7cbd0'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.fillRect(w * 0.15, h * 0.04, w * 0.7, h * 0.12); g.fillStyle = '#ef4444'; g.font = 'bold 26px monospace'; g.textAlign = 'center'; g.fillText('▲ 3', w / 2, h * 0.13); g.font = 'bold 18px sans-serif'; for (let i = 0; i < 8; i++) { const x = w * (i % 2 ? 0.68 : 0.32), y = h * (0.26 + Math.floor(i / 2) * 0.13); g.fillStyle = '#2f3237'; g.beginPath(); g.arc(x, y, 14, 0, TAU); g.fill(); g.strokeStyle = '#60a5fa'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#fff'; g.fillText(String(i), x, y + 6); } g.fillStyle = '#facc15'; g.beginPath(); g.arc(w * 0.5, h * 0.86, 15, 0, TAU); g.fill(); }, 128, 512);
    P.caixa(0.002, 0.56, 0.12, bx - 0.005, 1.15, bz, tex, { ry: -Math.PI / 2 });
  }
  function botoeira(P, c, s) {
    const { K, W, H, D } = c, inox = texRep(c, 'inox', desInox, 1, 2, { metalness: 0.75, roughness: 0.3 }), zf = -D / 2 + 0.006;
    P.caixa(W, H, 0.006, 0, H / 2, zf, inox, { r: 0.004, tinta: true });
    const bt = (y, seta) => {
      P.cil(0.02, 0.02, 0.008, 0, y, zf + 0.007, K.metal(0xa7adb3, 0.25), { rx: Math.PI / 2, seg: 24 });
      P.cil(0.016, 0.016, 0.006, 0, y, zf + 0.012, K.textura('bt_' + seta, (g, w, h) => { g.fillStyle = '#2b2e33'; g.fillRect(0, 0, w, h); g.fillStyle = '#e5e7eb'; g.beginPath(); if (seta === 'up') { g.moveTo(w / 2, h * 0.25); g.lineTo(w * 0.75, h * 0.68); g.lineTo(w * 0.25, h * 0.68); } else { g.moveTo(w / 2, h * 0.75); g.lineTo(w * 0.75, h * 0.32); g.lineTo(w * 0.25, h * 0.32); } g.fill(); }, 64, 64), { rx: Math.PI / 2, ry: Math.PI / 2, seg: 24 });   /* ry: gira a tampa para a seta ficar em pé */
      P.toro(0.0175, 0.0018, 0, y, zf + 0.0135, K.led(0x60a5fa), { seg: 24 });   /* anel de LED */
      for (let i = 0; i < 3; i++) P.esfera(0.0012, 0.03, y - 0.004 + i * 0.004, zf + 0.004, K.metal(0xd8dbe0), { seg: 6, segV: 4 });   /* braile */
    };
    if (s.dupla) { bt(H * (s.display ? 0.42 : 0.66), 'up'); bt(H * (s.display ? 0.2 : 0.3), 'down'); } else bt(H * 0.28, s.desce ? 'down' : 'up');
    if (s.display) { P.caixa(W * 0.7, H * 0.18, 0.004, 0, H * 0.75, zf + 0.004, K.tela(0x050505)); P.caixa(W * 0.5, H * 0.12, 0.001, 0, H * 0.75, zf + 0.0065, K.textura('elev_disp', (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#ef4444'; g.font = 'bold ' + (h * 0.8 | 0) + 'px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('▲ 3', w / 2, h / 2 + 2); }, 128, 48, { emissive: 0xffffff, emissiveIntensity: 0.6 })); }
  }
  registrar('elevador-cabine', { padrao: 'passageiros', modelos: {
    passageiros: { rotulo: 'Cabine de passageiros 2,0 × 2,0 m (inox, portas fechadas)', info: 'Corrimão a 87,5 cm, espelho, botoeira de cabine (NM 313)', w: 2.0, d: 2.0, h: 2.2, build: (P, c) => cabine(P, c, { vao: 0.9 }) },
    passageiros_aberta: { rotulo: 'Cabine de passageiros 2,0 × 2,0 m — portas abertas', w: 2.0, d: 2.0, h: 2.2, build: (P, c) => cabine(P, c, { vao: 0.9, aberta: true }) },
    nm313_tipo1: { rotulo: 'Cabine acessível NM 313 tipo 1 (1,10 × 1,30 m interna)', info: 'Porta de 80 cm', w: 1.2, d: 1.4, h: 2.2, build: (P, c) => cabine(P, c, { vao: 0.8, aberta: true }) },
    panoramica: { rotulo: 'Cabine panorâmica (paredes de vidro) 1,5 × 1,5 m', w: 1.6, d: 1.6, h: 2.3, build: (P, c) => cabine(P, c, { vidro: true, vao: 0.9 }) },
    carga: { rotulo: 'Cabine de carga 2,0 × 2,5 m (piso xadrez, protetores)', w: 2.0, d: 2.5, h: 2.3, build: (P, c) => cabine(P, c, { carga: true, vao: 1.6, aberta: true }) },
  } });
  registrar('elevador-botao-chamada', { semEmpilhar: true, padrao: 'subir_descer', modelos: {
    subir_descer: { rotulo: 'Botoeira de pavimento (subir/descer) com indicador', info: 'Botões entre 0,90 e 1,10 m do piso (NM 313)', w: 0.1, d: 0.02, h: 0.32, y0: 0.88, build: (P, c) => botoeira(P, c, { dupla: true, display: true }) },
    subir_descer_simples: { rotulo: 'Botoeira de pavimento (subir/descer), sem indicador', w: 0.08, d: 0.02, h: 0.2, y0: 0.9, build: (P, c) => botoeira(P, c, { dupla: true }) },
    terreo: { rotulo: 'Botoeira de pavimento extremo (só subir)', w: 0.08, d: 0.02, h: 0.14, y0: 0.95, build: (P, c) => botoeira(P, c, {}) },
  } });

  // ─────────────────────────── INTERRUPTOR REMOTO (sem fio) ───────────────────────────
  function interruptorRemoto(P, c, s) {
    const { K, W, H, D } = c, zf = -D / 2, T7 = window.Teclas377;
    if (T7) {   /* [377ª] "todos devem ser funcionais e ter os símbolos nas teclas e na carcaça": carcaça, teclas e símbolos em controles-teclas-377.js */
      const S = T7.plantaDe(Object.assign({}, c.obj, { tipo: 'interruptor-remoto', modelo: s.touch ? 'touch' : s.controle ? 'controle' : 'botao' }));
      if (s.controle) { P.caixa(W, H, 0.01, 0, H / 2, zf + 0.005, K.plastico(0xf2f2f0, 0.4), { r: 0.006 }); T7.noModelo(P, c, S, 0, H * 0.5, zf + 0.0098); [-1, 1].forEach((k) => P.caixa(0.004, 0.05, 0.02, k * 0.0255, H * 0.25, zf + 0.018, K.plastico(0xf2f2f0, 0.4), { r: 0.0015 })); P.caixa(0.055, 0.006, 0.02, 0, H * 0.5 - 0.0715, zf + 0.018, K.plastico(0xf2f2f0, 0.4), { r: 0.0015 }); }   /* o controle fica encaixado no suporte (abas dos lados e embaixo) */
      else T7.noModelo(P, c, S, 0, H / 2, zf); return;
    }
    if (s.touch) {   /* painel touch de vidro 4×2 (2 teclas) com LEDs */
      P.caixa(W, H, D * 0.6, 0, H / 2, zf + D * 0.3, K.plastico(0x1a1b1e, 0.3), { r: 0.004 });
      P.caixa(W - 0.002, H - 0.002, 0.003, 0, H / 2, zf + D * 0.6 + 0.0015, K.vidro(0x0b0c0f, 0.85));
      [0.32, 0.68].forEach((f) => { P.toro(0.011, 0.0012, 0, H * f, zf + D * 0.6 + 0.0035, K.led(0x60a5fa), { seg: 24 }); P.cil(0.0015, 0.0015, 0.001, 0, H * f + 0.017, zf + D * 0.6 + 0.0035, K.led(0x22c55e), { rx: Math.PI / 2, seg: 8 }); });
      return;
    }
    if (s.controle) {   /* controle remoto no suporte de parede */
      P.caixa(W, H, 0.01, 0, H / 2, zf + 0.005, K.plastico(0xf2f2f0, 0.4), { r: 0.006 });
      P.caixa(W * 0.75, H * 0.85, D - 0.012, 0, H * 0.48, zf + 0.01 + (D - 0.012) / 2, K.plastico(0x2b2d31, 0.45), { r: 0.008 });
      for (let i = 0; i < 6; i++) P.cil(0.004, 0.004, 0.003, (i % 2 ? 1 : -1) * W * 0.16, H * (0.25 + Math.floor(i / 2) * 0.17), zf + D - 0.001, K.plastico(i < 2 ? 0x22c55e : 0x9aa0a6), { rx: Math.PI / 2, seg: 10 });
      P.cil(0.003, 0.003, 0.003, 0, H * 0.8, zf + D - 0.001, K.led(0xef4444), { rx: Math.PI / 2, seg: 8 });
      return;
    }
    /* botão sem fio (pulsador redondo) */
    P.caixa(W, H, 0.008, 0, H / 2, zf + 0.004, K.plastico(0xf4f4f2, 0.35), { r: 0.008 });
    P.cil(W * 0.32, W * 0.34, D - 0.008, 0, H / 2, zf + 0.008 + (D - 0.008) / 2, K.plastico(0xe9ebee, 0.3), { rx: Math.PI / 2, seg: 28 });
    P.toro(W * 0.33, 0.0012, 0, H / 2, zf + D - 0.001, K.led(0x60a5fa), { seg: 28 });
  }
  registrar('interruptor-remoto', { semEmpilhar: true, padrao: 'touch', modelos: {
    touch: { rotulo: 'Interruptor touch sem fio 4×2 (vidro, 2 teclas)', info: 'Centro a 1,10 m do piso', w: 0.075, d: 0.035, h: 0.12, y0: 1.04, build: (P, c) => interruptorRemoto(P, c, { touch: true }) },
    botao: { rotulo: 'Botão sem fio redondo (cena / campainha)', w: 0.086, d: 0.02, h: 0.086, y0: 1.06, build: (P, c) => interruptorRemoto(P, c, {}) },
    controle: { rotulo: 'Controle remoto RF no suporte de parede', w: 0.06, d: 0.03, h: 0.16, y0: 1.02, build: (P, c) => interruptorRemoto(P, c, { controle: true }) },
  } });

  // ─────────────────────────── ROBÔS ───────────────────────────
  function robo(P, c, s) {
    const { K, W, H, D } = c, R = Math.min(W, D) / 2, corpo = K.plastico(c.cor || s.cor || 0xe9ebee, 0.35), escuro = K.plastico(0x1d1f23, 0.45);
    const rodas = (hr) => { [-1, 1].forEach((k) => P.cilDeitado(hr, 0.03, 'x', k * R * 0.62, hr, 0, escuro, { seg: 16 })); P.esfera(hr * 0.5, 0, hr * 0.5, R * 0.6, escuro, { seg: 10, segV: 6 }); };
    if (s.tipo === 'aspirador') {   /* robô aspirador: disco, para-choque, torre do LIDAR, escova lateral */
      rodas(0.018); P.torno([[0, 0.012], [R * 0.92, 0.012], [R * 0.92, H * 0.6], [R, H * 0.655], [R, H - 0.018], [0, H - 0.018]], 0, 0, 0, corpo, { seg: 40, tinta: true });   /* [379ª] recuado debaixo do para-choque: a 2 mm dele, o corpo aparecia por cima do para-choque a alguns metros */
      P.torno([[R * 0.98, 0.012], [R * 1.01, 0.02], [R * 1.01, H * 0.62], [R * 0.98, H * 0.66]], 0, 0, 0, escuro, { seg: 40 });   /* para-choque */
      P.cil(R * 0.92, R * 0.95, 0.006, 0, H - 0.015, 0, K.brilho(0x2a2d33), { seg: 40 });
      P.cil(0.042, 0.045, 0.024, 0, H + 0.004, -R * 0.15, corpo, { seg: 24 }); P.cil(0.038, 0.038, 0.003, 0, H + 0.017, -R * 0.15, escuro, { seg: 24 });   /* LIDAR */
      P.caixa(0.03, 0.004, 0.012, 0, H - 0.011, R * 0.45, K.led(0x22c55e), { r: 0.002 });
      P.sub(R * 0.62, 0.008, R * 0.55, { gira: { eixo: 'y', vel: 8 } }, (Q) => { for (let i = 0; i < 3; i++) Q.caixa(0.08, 0.002, 0.004, Math.cos(i * TAU / 3) * 0.04, 0, Math.sin(i * TAU / 3) * 0.04, K.plastico(0x9aa0a6), { ry: -i * TAU / 3 }); });   /* escova lateral girando */
      return;
    }
    if (s.tipo === 'industrial') {   /* robô de limpeza comercial (lava-seca) */
      rodas(0.05); P.caixa(W * 0.92, H * 0.7, D * 0.92, 0, 0.05 + H * 0.35, 0, corpo, { r: 0.08, chanfro: 0.03, tinta: true });
      P.caixa(W * 0.8, 0.06, 0.05, 0, 0.03, -D / 2 + 0.03, K.borracha(0x2b2d31)); P.caixa(W, 0.04, 0.06, 0, 0.04, D / 2 - 0.02, K.plastico(0xf2c230));   /* rodo + para-choque */
      P.caixa(W * 0.7, H * 0.2, D * 0.6, 0, H * 0.82, -D * 0.08, K.plastico(0x3b82f6, 0.3), { r: 0.04 });   /* tanque */
      P.caixa(W * 0.35, 0.12, 0.012, 0, H * 0.72, D * 0.43, K.tela(), { rx: -0.4 });
      P.cil(0.05, 0.05, 0.075, 0, H * 0.92 + 0.0375, D * 0.12, escuro, { seg: 20 }); P.caixa(0.04, 0.03, 0.01, 0, H * 0.82, D * 0.22 + 0.004, K.led(0xf59e0b));
      return;
    }
    if (s.tipo === 'bandejas') {   /* robô garçom: base, coluna e 4 bandejas, cabeça com tela de "rosto" */
      P.cil(R * 0.96, R, 0.22, 0, 0.11, 0, corpo, { seg: 36, tinta: true }); P.toro(R * 0.98, 0.012, 0, 0.03, 0, escuro, { rx: Math.PI / 2, seg: 36 });
      [-1, 1].forEach((k) => P.caixa(0.05, H * 0.62, 0.06, k * R * 0.55, 0.22 + H * 0.31, -R * 0.55, corpo, { r: 0.02, tinta: true }));
      P.caixa(R * 1.15, H * 0.62, 0.05, 0, 0.22 + H * 0.31, -R * 0.62, corpo, { r: 0.02, tinta: true });
      for (let i = 0; i < 4; i++) { const y = 0.36 + i * (H * 0.62 - 0.1) / 3.4; P.caixa(R * 1.4, 0.02, R * 1.3, 0, y, R * 0.02, K.plastico(0x2b2d31, 0.5), { r: 0.04 }); P.caixa(R * 1.36, 0.004, R * 1.24, 0, y + 0.012, R * 0.02, K.borracha(0x3a3d42)); }
      const yc = H - 0.13, yt = 0.22 + H * 0.62; P.cil(0.05, 0.06, yc - 0.12 - yt + 0.02, 0, (yt + yc - 0.12) / 2, -R * 0.55, escuro, { seg: 14 });   /* [378ª] pescoço */ P.caixa(R * 1.25, 0.26, R * 0.95, 0, yc, -R * 0.2, corpo, { r: 0.09, chanfro: 0.04, tinta: true });
      P.caixa(R * 0.95, 0.17, 0.006, 0, yc + 0.005, -R * 0.2 + R * 0.475 + 0.002, K.textura('robo_rosto', (g, w, h) => { g.fillStyle = '#0b0d12'; g.fillRect(0, 0, w, h); g.fillStyle = '#7dd3fc'; [0.34, 0.66].forEach((x) => { g.beginPath(); g.ellipse(w * x, h * 0.45, w * 0.07, h * 0.16, 0, 0, TAU); g.fill(); }); g.strokeStyle = '#7dd3fc'; g.lineWidth = 4; g.beginPath(); g.arc(w / 2, h * 0.62, w * 0.08, 0.2, Math.PI - 0.2); g.stroke(); }, 128, 96, { emissive: 0xffffff, emissiveIntensity: 0.5 }));
      [-1, 1].forEach((k) => P.cil(0.03, 0.04, 0.07, k * R * 0.42, yc + 0.15, -R * 0.2, corpo, { seg: 3, tinta: true }));   /* "orelhas" */
      return;
    }
    if (s.tipo === 'compartimento') {   /* robô de entrega fechado (portas) */
      rodas(0.05); P.caixa(W * 0.95, H - 0.08, D * 0.95, 0, 0.06 + (H - 0.08) / 2, 0, corpo, { r: 0.1, chanfro: 0.03, tinta: true });
      for (let i = 0; i < 2; i++) { P.caixa(W * 0.78, (H - 0.45) / 2 - 0.02, 0.01, 0, 0.2 + i * (H - 0.45) / 2 + (H - 0.45) / 4, D * 0.475 + 0.004, K.vidro(0x1d2530, 0.75)); P.caixa(0.012, 0.08, 0.012, W * 0.33, 0.2 + i * (H - 0.45) / 2 + (H - 0.45) / 4, D * 0.475 + 0.012, K.cromo()); }
      P.caixa(W * 0.55, 0.14, 0.008, 0, H - 0.14, D * 0.475 + 0.004, K.tela()); P.caixa(W * 0.85, 0.012, 0.01, 0, H - 0.03, D * 0.47, K.led(0x60a5fa));
      return;
    }
    if (s.tipo === 'tablet') {   /* robô recepcionista "tablet sobre base" */
      rodas(0.045); P.torno([[0, 0.02], [R * 0.95, 0.02], [R, 0.08], [R * 0.9, 0.24], [R * 0.45, 0.32], [0, 0.32]], 0, 0, 0, corpo, { seg: 40, tinta: true });
      P.toro(R * 0.96, 0.008, 0, 0.12, 0, K.led(0x60a5fa), { rx: Math.PI / 2, seg: 40 });
      P.cil(0.025, 0.03, H - 0.55, 0, 0.32 + (H - 0.55) / 2, -R * 0.1, K.metal(0xd1d5db, 0.3), { seg: 16 });
      P.cil(0.014, 0.02, 0.17, 0, H - 0.165, -R * 0.1 - 0.012, K.metal(0xd1d5db, 0.3), { seg: 10 });   /* [378ª] braço do tablet (ele flutuava acima da coluna) */ P.caixa(0.27, 0.19, 0.02, 0, H - 0.12, -R * 0.1 + 0.01, corpo, { r: 0.012, rx: -0.25 });
      P.caixa(0.25, 0.165, 0.003, 0, H - 0.12 + 0.005, -R * 0.1 + 0.022, K.textura('robo_tablet', (g, w, h) => { g.fillStyle = '#0f172a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e0f2fe'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.fillText('Bem-vindo!', w / 2, h * 0.42); g.font = '14px sans-serif'; g.fillStyle = '#93c5fd'; g.fillText('Toque para atendimento', w / 2, h * 0.7); }, 192, 128, { emissive: 0xffffff, emissiveIntensity: 0.55 }), { rx: -0.25 });
      P.cil(0.012, 0.012, 0.01, 0, H - 0.02, -R * 0.1, escuro, { rx: Math.PI / 2, seg: 10 });   /* câmera */
      return;
    }
    if (s.tipo === 'humanoide') {   /* recepcionista humanoide genérico (cabeça, braços, tablet no peito) */
      P.torno([[0, 0], [R, 0], [R * 0.95, 0.2], [R * 0.55, 0.55], [R * 0.6, 0.78], [R * 0.5, 0.9], [0.06, 0.92]], 0, 0, 0, corpo, { seg: 36, tinta: true });
      P.esfera(0.13, 0, 1.03, 0, corpo, { seg: 28, segV: 20 }); [-1, 1].forEach((k) => { P.esfera(0.024, k * 0.05, 1.05, 0.11, K.led(0x7dd3fc), { seg: 12, segV: 8 }); P.esfera(0.035, k * 0.13, 1.03, 0, K.plastico(0xd1d5db), { seg: 12, segV: 8 }); });
      [-1, 1].forEach((k) => { P.esfera(0.05, k * R * 0.62, 0.84, 0, corpo); P.tubo([[k * R * 0.66, 0.82, 0], [k * R * 0.75, 0.62, 0.04], [k * R * 0.72, 0.45, 0.1]], 0.032, corpo, { curvo: true, seg: 8 }); P.esfera(0.035, k * R * 0.72, 0.43, 0.11, K.plastico(0x9aa0a6)); });
      P.caixa(0.226, 0.166, 0.03, 0, 0.66, R * 0.58 + 0.008, K.plastico(0x2b2f36, 0.45), { rx: -0.14, r: 0.006 }); P.caixa(0.2, 0.14, 0.003, 0, 0.6622, R * 0.58 + 0.0237, K.tela(), { rx: -0.14 });   /* [378ª] tablet com moldura presa ao peito (a tela estava dentro do corpo: só apareciam os cantos) */
      return;
    }
    /* base AMR redonda: corpo, para-choque, LIDAR, faixa de LED, plataforma de carga */
    rodas(0.04); P.cil(R, R, H - 0.06, 0, 0.04 + (H - 0.06) / 2, 0, corpo, { seg: 40, tinta: true });
    P.toro(R * 1.0, 0.018, 0, 0.07, 0, escuro, { rx: Math.PI / 2, seg: 40 }); P.toro(R * 1.002, 0.006, 0, H * 0.6, 0, K.led(0x60a5fa), { rx: Math.PI / 2, seg: 40 });
    P.cil(R * 0.92, R * 0.92, 0.015, 0, H - 0.01, 0, K.borracha(0x2b2d31), { seg: 40 }); P.cil(0.04, 0.045, 0.05, 0, H + 0.02, R * 0.55, escuro, { seg: 20 });
    P.caixa(0.08, 0.012, 0.004, 0, H * 0.4, R + 0.001, K.led(0x22c55e));
  }
  registrar('robo', { manterForma: true, padrao: 'base', modelos: {
    base: { rotulo: 'Robô base (AMR) Ø 40 × 30 cm — LIDAR, para-choque, faixa de LED', w: 0.4, d: 0.4, h: 0.3, build: (P, c) => robo(P, c, {}) },
  } });
  registrar('robo-limpeza', { manterForma: true, padrao: 'aspirador', modelos: {
    aspirador: { rotulo: 'Robô aspirador Ø 34 × 9,5 cm (LIDAR, escova lateral girando)', info: 'Altura típica de 6 a 9 cm sem a torre', w: 0.34, d: 0.34, h: 0.095, build: (P, c) => robo(P, c, { tipo: 'aspirador', cor: 0x5a5f6b }) },
    industrial: { rotulo: 'Robô de limpeza comercial (lava-seca) 55 × 60 × 65 cm', w: 0.55, d: 0.6, h: 0.65, build: (P, c) => robo(P, c, { tipo: 'industrial', cor: 0xe5e7eb }) },
  } });
  registrar('robo-copa', { manterForma: true, padrao: 'bandejas', modelos: {
    bandejas: { rotulo: 'Robô garçom com 4 bandejas — 56,5 × 53,7 × 129 cm', info: 'Bandejas de 41 × 50 cm; até 10 kg por bandeja', w: 0.565, d: 0.537, h: 1.29, build: (P, c) => robo(P, c, { tipo: 'bandejas', cor: 0xf2f3f5 }) },
    compartimento: { rotulo: 'Robô de entrega fechado (2 portas) 50 × 50 × 110 cm', w: 0.5, d: 0.5, h: 1.1, build: (P, c) => robo(P, c, { tipo: 'compartimento', cor: 0xf2f3f5 }) },
  } });
  registrar('robo-recepcionista', { manterForma: true, padrao: 'tablet', modelos: {
    tablet: { rotulo: 'Robô recepcionista com tablet — 35 × 45 × 100 cm', w: 0.35, d: 0.45, h: 1.0, build: (P, c) => robo(P, c, { tipo: 'tablet', cor: 0xf4f5f6 }) },
    humanoide: { rotulo: 'Robô recepcionista humanoide 48 × 43 × 120 cm', w: 0.48, d: 0.43, h: 1.2, build: (P, c) => robo(P, c, { tipo: 'humanoide', cor: 0xf4f5f6 }) },
  } });

  // ─────────────────────────── CASA DO ROBÔ + TELHADO ───────────────────────────
  function casa(P, c, s) {
    const { K, W, H, D, T } = c, tab = texM(c, 'tabuas', desTabuas, 0.8, 0.8), e = 0.05;
    if (s.doca) {   /* base de carregamento */
      P.caixa(W, H * 0.25, D, 0, H * 0.125, 0, K.plastico(c.cor || 0x2b2d31, 0.4), { r: 0.02, tinta: true });
      P.caixa(W * 0.9, H, 0.04, 0, H / 2, -D / 2 + 0.02, K.plastico(c.cor || 0x2b2d31, 0.4), { r: 0.02, tinta: true });
      [-1, 1].forEach((k) => P.caixa(0.04, 0.004, D * 0.5, k * W * 0.22, H * 0.25 + 0.002, D * 0.1, K.metal(0xd4b26a, 0.25)));   /* contatos */
      P.caixa(0.03, 0.01, 0.004, 0, H * 0.75, -D / 2 + 0.041, K.led(0x22c55e));
      return;
    }
    P.caixa(W + 0.1, 0.1, D + 0.1, 0, 0.05, 0, texM(c, 'concreto', desConcreto, 0.5, 0.5));                          /* base de concreto */
    const vao = Math.min(W * 0.55, 1.1), hv = H * 0.75, ys = 0.1 + (H - 0.1) / 2, hp = H - 0.1;
    P.caixa(W, hp, e, 0, ys, -D / 2 + e / 2, tab, { tinta: true }); [-1, 1].forEach((k) => P.caixa(e, hp, D, k * (W / 2 - e / 2), ys, 0, tab, { tinta: true }));
    const lat = (W - vao) / 2; [-1, 1].forEach((k) => P.caixa(lat, hp, e, k * (W / 2 - lat / 2), ys, D / 2 - e / 2, tab, { tinta: true }));
    P.caixa(vao, hp - hv, e, 0, 0.1 + hv + (hp - hv) / 2, D / 2 - e / 2, tab, { tinta: true });
    const arco = new T.Shape(); arco.absarc(0, 0, vao / 2 + 0.06, 0, Math.PI, false); arco.lineTo(-vao / 2 - 0.06, -0.06); arco.lineTo(vao / 2 + 0.06, -0.06);
    const furo = new T.Path(); furo.absarc(0, 0, vao / 2, 0, Math.PI, false); furo.lineTo(-vao / 2, -0.06); furo.lineTo(vao / 2, -0.06); arco.holes.push(furo);
    P.extrudar(arco, 0.03, 0, 0.1 + hv - 0.001, D / 2 + 0.012, K.pintado(0xf4f1ea));                                         /* moldura em arco */
    [-1, 1].forEach((k) => P.caixa(0.04, hv, 0.03, k * (vao / 2 + 0.02), 0.1 + hv / 2, D / 2 + 0.012, K.pintado(0xf4f1ea)));
    P.caixa(0.35, 0.03, 0.25, 0, 0.115, -D / 2 + 0.3, K.plastico(0x2b2d31)); P.caixa(0.3, 0.2, 0.04, 0, 0.2, -D / 2 + 0.07, K.plastico(0x2b2d31)); P.caixa(0.03, 0.01, 0.004, 0, 0.27, -D / 2 + 0.091, K.led(0x22c55e));   /* doca de recarga dentro */
    P.caixa(0.4, 0.05, 0.12, 0, H * 0.85, D / 2 + 0.03, K.textura('casa_placa', (g, w, h) => { g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h); g.fillStyle = '#334155'; g.font = 'bold ' + (h * 0.6 | 0) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ROBÔ', w / 2, h / 2 + 1); }, 128, 32), { rx: Math.PI / 2 });
  }
  function telhado(P, c, s) {
    const { K, W, H, D, T } = c, beiral = 0.15, tel = texM(c, 'telha', desTelha, 0.6, 0.6, { roughness: 0.75 }), mad = K.madeira(0x8a5a33);
    if (s.cone) {   /* telhado cônico de telhas (o formato do antigo) */
      const R = Math.min(W, D) / 2; P.add(new T.ConeGeometry(R, H, 32, 1, true), tel, 0, H / 2, 0, { tinta: true }); P.cil(R, R, 0.02, 0, 0.01, 0, mad, { seg: 32 }); P.esfera(0.06, 0, H, 0, K.pintado(0x8a3a2a)); return;
    }
    if (s.umaAgua) { const a = Math.atan2(H, D), L = Math.hypot(H, D) + beiral; P.caixa(W + beiral * 2, 0.04, L, 0, H / 2, 0, tel, { rx: a, tinta: true }); P.caixa(W + beiral * 2, 0.06, 0.05, 0, 0.03, D / 2, mad); P.caixa(W + beiral * 2, 0.06, 0.05, 0, H, -D / 2, mad); [-1, 1].forEach((k) => { const tri = new T.Shape([new T.Vector2(-D / 2, 0), new T.Vector2(D / 2, 0), new T.Vector2(D / 2, H)]); P.extrudar(tri, 0.03, k * (W / 2 - 0.015), 0, 0, mad, { ry: Math.PI / 2 }); }); return; }
    /* 2 águas: 2 panos de telha, cumeeira, beirais e oitões de madeira */
    const a = Math.atan2(H, D / 2), L = Math.hypot(H, D / 2) + beiral;
    [-1, 1].forEach((k) => P.caixa(W + beiral * 2, 0.04, L, 0, H / 2 - Math.sin(a) * beiral / 2 + 0.02, k * (D / 4 + Math.cos(a) * beiral / 2), tel, { rx: k * a, tinta: true }));
    P.cilDeitado(0.07, W + beiral * 2, 'x', 0, H + 0.03, 0, K.pintado(0x7a3524), { seg: 12 });                                 /* cumeeira */
    [-1, 1].forEach((k) => { const tri = new T.Shape([new T.Vector2(-D / 2, 0), new T.Vector2(D / 2, 0), new T.Vector2(0, H)]); P.extrudar(tri, 0.03, k * (W / 2 - 0.015), 0, 0, mad, { ry: Math.PI / 2 }); });   /* oitões */
  }
  registrar('casa-robo', { padrao: 'casinha', modelos: {
    casinha: { rotulo: 'Casa do robô 2,2 × 2,2 m (tábuas, entrada em arco, doca de recarga)', w: 2.2, d: 2.2, h: 1.6, build: (P, c) => casa(P, c, {}) },
    doca: { rotulo: 'Doca de recarga (sem casa) 40 × 35 × 12 cm', w: 0.4, d: 0.35, h: 0.12, build: (P, c) => casa(P, c, { doca: true }) },
  } });
  registrar('casa-robo-telhado', { padrao: 'duas_aguas', modelos: {
    duas_aguas: { rotulo: 'Telhado de 2 águas com telhas cerâmicas', w: 2.2, d: 2.2, h: 0.9, y0: 1.6, build: (P, c) => telhado(P, c, {}) },
    uma_agua: { rotulo: 'Telhado de 1 água', w: 2.2, d: 2.2, h: 0.5, y0: 1.6, build: (P, c) => telhado(P, c, { umaAgua: true }) },
    conico: { rotulo: 'Telhado cônico de telhas', w: 3.4, d: 3.4, h: 0.9, y0: 1.6, build: (P, c) => telhado(P, c, { cone: true }) },
  } });
})();
