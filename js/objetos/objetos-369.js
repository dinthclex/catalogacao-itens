/* =====================================================================================================================
 * js/objetos/objetos-369.js — [369ª rodada, lote 5] OBJETOS NOVOS: BEBEDOURO, VEGETAÇÃO, PERFILADOS DE TETO E GUARDANAPO
 * (window.Objetos369)
 *
 * Pedidos (verbatim, trechos):
 *  • "Sobre um novo objeto, 'bebedouro'. Foto 'bebedouro.jpg' [...]. A altura do chão até a parte de cima é 89,9cm. A parte de trás tem
 *    26,1cm. Da parte de trás até a parte da frente (parte em arco) tem 27,5cm. Esse bebedoura tem uma serpentina atrás e uma estrutura para
 *    gelar a água, além de ser ligado a tubulação de água. Um outro tubo flexível leva a água que cai no 'ralo' que tem na parte de cima.
 *    Pesquise sobre outros bebedouros, medidas, modelos e implemente no nosso projeto."
 *  • "Sobre nova vegetação, bananeiras e bambus. Fotos na pasta 'vegetação' [...]. Há outras vegetações nas demais fotos. Implemente-as."
 *  • "Sobre os perfis de alumínio para ser usado para ligar lâmpadas e passar fiações no telhado. Deve ser possível fazer estrturas com as
 *    das fotos. [...] As curvas e a colocação da luminária."
 *  • "Sobre um novo objeto, guardanapo."
 *
 * O que entrou (medidas e modelos na nota de pesquisa assets/pesquisas/bebedouros-vegetacao-perfilados-guardanapo-369.md):
 *  • 🚰 Bebedouro (bebedouro369): coluna de inox da foto (89,9 × 26,1 × 27,5 cm, frente em arco, cuba com ralo, jato + torneira de copo,
 *    serpentina do condensador atrás, registro na parede com mangueira de entrada e mangueira de dreno até o ralo do chão); "Interior à
 *    mostra" (painel de trás transparente: reservatório com a serpentina de gelar, compressor, filtro); garrafão (galão de 20 L), de
 *    pressão de parede, purificador de bancada e industrial de 3 torneiras.
 *  • 🌿 Vegetação (vegetacao369): bananeira (touceira), bambu (touceira densa com folhas secas no chão), bambu-de-jardim, alpínia (folhas
 *    largas), palmeira-areca, palmeira-fênix alta, resedá (tronco liso manchado), trapoeraba-roxa (forração, segue a largura × profundidade).
 *    Folhas são cartões com textura recortada (poucas faces, uma malha por material).
 *  • ⚡ Perfilado de teto (perfilado369): perfilado perfurado 38 × 38 mm galvanizado — reto, cruzeta (X), tê, curva de 90°, curva de 45°,
 *    desvio de viga (sobe/desce) — com tirantes roscados até a laje; luminária pendente de 2 lâmpadas tubulares (no perfilado ou avulsa);
 *    caixa de passagem; tomada pendente (eletroduto preto + caixa). Peças se encaixam pelas pontas (comprimento = largura do objeto).
 *  • 🧻 Guardanapo (guardanapo369): folha aberta, dobrado em 4, em triângulo, amassado, pacote, porta-guardanapo com a pilha, de pano.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.Objetos369) return;
  const TAU = Math.PI * 2;
  const num = (v, d, a, b) => { const n = +String(v == null ? '' : v).replace(',', '.'); return Number.isFinite(n) && v !== '' && v != null ? Math.max(a, Math.min(b, n)) : d; };
  let semente = 1; const rnd = () => { semente ^= semente << 13; semente ^= semente >>> 17; semente ^= semente << 5; return ((semente >>> 0) % 100000) / 100000; };
  const semear = (s) => { semente = (Math.abs(s | 0) || 1) * 2654435761 >>> 0 || 1; };
  const hashId = (o) => { const s = String((o && o.id) || 'x'); let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; };

  /* ═════════════════════════ texturas de folhas (canvas, cache por chave) ═════════════════════════ */
  function matFolha(K, chave, desenhar, w, h) { return K.textura('f369-' + chave, desenhar, w || 256, h || 512, { alphaTest: 0.45, side: K.T.DoubleSide, roughness: 0.75, transparent: false }); }
  const fBanana = (g, w, h) => {   /* folha de bananeira: oblonga, nervura central, rasgos laterais */
    g.clearRect(0, 0, w, h); const cx = w / 2;
    g.fillStyle = '#4f8f2f'; g.beginPath(); g.moveTo(cx, h * 0.01); g.bezierCurveTo(w * 0.98, h * 0.08, w * 0.99, h * 0.9, cx, h * 0.995); g.bezierCurveTo(w * 0.01, h * 0.9, w * 0.02, h * 0.08, cx, h * 0.01); g.fill();
    const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(30,70,20,.35)'); gr.addColorStop(0.5, 'rgba(160,200,90,.15)'); gr.addColorStop(1, 'rgba(30,70,20,.35)'); g.fillStyle = gr; g.globalCompositeOperation = 'source-atop'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(40,80,25,.45)'; g.lineWidth = 1; for (let y = h * 0.04; y < h * 0.98; y += 5) { g.beginPath(); g.moveTo(cx, y); g.lineTo(2, y + 14); g.moveTo(cx, y); g.lineTo(w - 2, y + 14); g.stroke(); }
    g.fillStyle = '#c9d98a'; g.fillRect(cx - 3, 0, 6, h);   /* nervura */
    g.globalCompositeOperation = 'destination-out'; semear(11);
    for (let i = 0; i < 9; i++) { const y = h * (0.15 + rnd() * 0.75), lado = rnd() < 0.5 ? 0 : w; g.beginPath(); g.moveTo(lado, y); g.lineTo(cx + (lado ? 8 : -8), y + 10 + rnd() * 10); g.lineTo(lado, y + 4 + rnd() * 6); g.fill(); }
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = 'rgba(120,90,40,.55)'; for (let i = 0; i < 5; i++) { const y = h * (0.6 + rnd() * 0.35); g.fillRect(rnd() < 0.5 ? 2 : w - 18, y, 16, 6); }   /* bordas secas */
  };
  const fBambu = (g, w, h) => {   /* ramo de bambu: várias folhas lanceoladas */
    g.clearRect(0, 0, w, h); semear(23); g.strokeStyle = '#6b7b3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 0); g.stroke();
    for (let i = 0; i < 26; i++) { const y = h * (0.05 + 0.9 * i / 26), lado = i % 2 ? 1 : -1, L = w * (0.28 + rnd() * 0.18), a = lado * (0.6 + rnd() * 0.5);
      g.save(); g.translate(w / 2, y); g.rotate(a); g.fillStyle = rnd() < 0.2 ? '#8a9a45' : (rnd() < 0.5 ? '#4e7d2a' : '#5f8f32'); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(L * 0.12, -L * 0.5, 0, -L); g.quadraticCurveTo(-L * 0.12, -L * 0.5, 0, 0); g.fill(); g.restore(); }
  };
  const fPalma = (g, w, h) => {   /* fronde pinada (areca, fênix): ráquis e folíolos */
    g.clearRect(0, 0, w, h); semear(37); g.strokeStyle = '#a0a050'; g.lineWidth = 3; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, 0); g.stroke();
    for (let y = h * 0.04; y < h * 0.97; y += 7) { const k = 1 - y / h, L = w * 0.47 * (0.35 + 0.65 * Math.sin(Math.PI * Math.min(1, (h - y) / h * 1.15))); g.strokeStyle = rnd() < 0.3 ? '#5a8a2c' : '#3f7524'; g.lineWidth = 3.2;
      [-1, 1].forEach((s) => { g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + s * L * 0.6, y - 6 - k * 4, w / 2 + s * L, y + 10); g.stroke(); }); }
  };
  const fLarga = (g, w, h) => {   /* alpínia / helicônia: lanceolada, brilhante */
    g.clearRect(0, 0, w, h); const cx = w / 2; g.fillStyle = '#2f6e2a'; g.beginPath(); g.moveTo(cx, 2); g.bezierCurveTo(w * 0.95, h * 0.25, w * 0.9, h * 0.8, cx, h - 2); g.bezierCurveTo(w * 0.1, h * 0.8, w * 0.05, h * 0.25, cx, 2); g.fill();
    g.globalCompositeOperation = 'source-atop'; const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, 'rgba(0,30,0,.3)'); gr.addColorStop(0.5, 'rgba(140,200,110,.25)'); gr.addColorStop(1, 'rgba(0,30,0,.3)'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(190,230,150,.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(cx, 0); g.lineTo(cx, h); g.stroke(); g.lineWidth = 1; for (let y = 20; y < h; y += 9) { g.beginPath(); g.moveTo(cx, y); g.lineTo(4, y + 26); g.moveTo(cx, y); g.lineTo(w - 4, y + 26); g.stroke(); }
    g.globalCompositeOperation = 'source-over';
  };
  const fMiuda = (cores) => (g, w, h) => {   /* copa / forração: folhinhas espalhadas num cartão */
    g.clearRect(0, 0, w, h); semear(cores.length * 7 + 3);
    for (let i = 0; i < 160; i++) { const x = w * (0.08 + 0.84 * rnd()), y = h * (0.08 + 0.84 * rnd()), r = (0.035 + rnd() * 0.05) * w, a = rnd() * TAU;
      if (Math.hypot(x - w / 2, y - h / 2) > w * 0.46) continue; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = cores[(rnd() * cores.length) | 0];
      g.beginPath(); g.ellipse(0, 0, r, r * 0.45, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 1; g.beginPath(); g.moveTo(-r, 0); g.lineTo(r, 0); g.stroke(); g.restore(); }
  };
  const fTrapoeraba = (g, w, h) => {   /* Tradescantia zebrina: folha ovalada roxa com 2 faixas prateadas */
    g.clearRect(0, 0, w, h); semear(51);
    for (let i = 0; i < 40; i++) { const x = w * (0.1 + 0.8 * rnd()), y = h * (0.1 + 0.8 * rnd()), r = w * (0.07 + rnd() * 0.04), a = rnd() * TAU; g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = rnd() < 0.35 ? '#3d6b33' : '#5b2a5e'; g.beginPath(); g.ellipse(0, 0, r, r * 0.5, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(200,215,225,.55)'; g.beginPath(); g.ellipse(0, -r * 0.2, r * 0.8, r * 0.1, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(0, r * 0.2, r * 0.8, r * 0.1, 0, 0, TAU); g.fill(); g.restore(); }
  };
  const texSerapilheira = (g, w, h) => { g.fillStyle = '#7a5a36'; g.fillRect(0, 0, w, h); semear(61); for (let i = 0; i < 900; i++) { g.save(); g.translate(rnd() * w, rnd() * h); g.rotate(rnd() * TAU); const c = 120 + rnd() * 80 | 0; g.fillStyle = 'rgb(' + c + ',' + (c * 0.75 | 0) + ',' + (c * 0.45 | 0) + ')'; g.fillRect(-12, -2, 24 + rnd() * 10, 4); g.restore(); } };
  const texColmo = (cor) => (g, w, h) => { g.fillStyle = cor; g.fillRect(0, 0, w, h); for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(255,255,255,' + (0.05 + i % 3 * 0.03) + ')'; g.fillRect(i * w / 8, 0, 3, h); } g.fillStyle = 'rgba(60,60,20,.55)'; g.fillRect(0, h - 10, w, 6); g.fillStyle = 'rgba(255,255,220,.35)'; g.fillRect(0, h - 4, w, 3); };
  const texCasca = (base, man) => (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); semear(71); for (let i = 0; i < 90; i++) { g.fillStyle = man[(rnd() * man.length) | 0]; g.beginPath(); g.ellipse(rnd() * w, rnd() * h, 6 + rnd() * 22, 10 + rnd() * 40, 0, 0, TAU); g.fill(); } };
  const texBananeira = (g, w, h) => { g.fillStyle = '#8f9a5a'; g.fillRect(0, 0, w, h); semear(81); for (let i = 0; i < 40; i++) { g.fillStyle = rnd() < 0.5 ? 'rgba(90,70,40,.45)' : 'rgba(170,175,110,.45)'; g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 5, 20 + rnd() * 80); } for (let i = 0; i < 18; i++) { g.fillStyle = 'rgba(60,45,25,.5)'; g.fillRect(0, rnd() * h, w, 2); } };

  /** folha dobrada: plano (largura × comprimento) com a base na origem, saindo com a inclinação 'el' (rad, 0 = horizontal) e caindo com
   *  'curva' (1/m); 'dobra' = V na nervura; gira 'ry' em volta do Y */
  function folha(P, T, mat, larg, comp, x, y, z, ry, el, curva, dobra, segs) {
    const g = new T.PlaneGeometry(larg, comp, 2, segs || 8), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i), s = (p.getY(i) + comp / 2);   /* s = distância ao longo da folha */
      const ang = el - curva * s; let fx = 0, fy = 0; const n = 6, ds = s / n; let a = el; for (let k = 0; k < n; k++) { a = el - curva * (k + 0.5) * ds; fx += Math.cos(a) * ds; fy += Math.sin(a) * ds; }
      void ang; p.setXYZ(i, u, fy - Math.abs(u) * (dobra || 0), fx);
    }
    g.computeVertexNormals(); return P.add(g, mat, x, y, z, { ry });
  }
  const cartaoCruzado = (P, T, mat, w, h, x, y, z, ry) => { P.add(new T.PlaneGeometry(w, h), mat, x, y, z, { ry }); P.add(new T.PlaneGeometry(w, h), mat, x, y, z, { ry: ry + Math.PI / 2 }); };

  /* ═════════════════════════ 🚰 BEBEDOURO ═════════════════════════ */
  const padBeb = () => ({ interior: false, mangueiras: true, copo: true, registroAlt: 0.55, ralo: 0.35, corpo: 'inox' });
  const cfgBeb = (o) => Object.assign(padBeb(), (o && o.beb369) || {});
  /* inox escovado: metalness moderado para não ficar preto sem mapa de ambiente (o resto do app usa a mesma luz) */
  const texInox = (g, w, h) => { g.fillStyle = '#c3c8ce'; g.fillRect(0, 0, w, h); for (let i = 0; i < w; i++) { const v = 180 + ((i * 37) % 29) - 10; g.fillStyle = 'rgba(' + v + ',' + (v + 4) + ',' + (v + 9) + ',.55)'; g.fillRect(i, 0, 1, h); } };
  function inox(K) { return K.textura('inox369', texInox, 64, 64, { metalness: 0.5, roughness: 0.3, color: 0xeef2f6 }); }
  /** perfil da coluna: costas retas (largura L), frente em meio círculo; z de −P/2 (costas) a +P/2 (frente) */
  /* (o perfil é desenhado com y = −z: depois de rotateX(−90°) a frente fica em +z e a extrusão sobe em +y, sem espelhar as faces) */
  function contornoColuna(s, L, Pf, folga) { const r = L / 2 - (folga || 0), zc = Pf / 2 - L / 2, zt = -Pf / 2 + (folga || 0); s.moveTo(-r, -zt); s.lineTo(r, -zt); s.lineTo(r, -zc); s.absarc(0, -zc, r, 0, Math.PI, true); s.lineTo(-r, -zt); return s; }
  function shapeColuna(T, L, Pf) { return contornoColuna(new T.Shape(), L, Pf, 0); }
  const extr = (T, sh, depth) => new T.ExtrudeGeometry(sh, { depth, bevelEnabled: false, curveSegments: 18 }).rotateX(-Math.PI / 2);
  /* [374ª G] "na parte que entra para dentro (ficando um pouco mais baixo para não escorrer água para os lados) está com as faces invertidas" —
     o furo do tampo era desenhado no MESMO sentido do contorno de fora (os dois horários); o ExtrudeGeometry do three.js só acerta o sentido dos
     furos quando o contorno de fora é anti-horário, então as paredes da cuba saíam com as faces viradas para dentro do inox. comFuro() garante
     o sentido contrário. E "parece tudo uma única superfície": o corpo maciço subia até 2 cm do topo e a tampa dele cobria o fundo da cuba
     (3 cm mais baixo) — agora o corpo para abaixo do fundo e a borda da cuba é um anel vazado. */
  function comFuro(T, sh, furo) {
    const a = sh.getPoints(18), b = furo.getPoints(18);
    sh.holes.push(T.ShapeUtils.isClockWise(a) === T.ShapeUtils.isClockWise(b) ? new T.Path(b.reverse()) : furo); return sh;
  }
  function bebColuna(P, ctx, opc) {
    const { T, K, obj } = ctx, c = cfgBeb(obj), L = opc.L || 0.261, Pf = opc.P || 0.275, H = opc.H || 0.899, mI = inox(K), B = window.Bebedouros374;
    const st = B ? B.estado(obj) : { entrada: true, dreno: true, energia: true }, suf = opc.suf ? ':' + opc.suf : '';
    const corpoMat = c.interior ? K.vidro(0xd8e2ea, 0.25) : mI;
    const anel = (Lo, Po, alt) => extr(T, comFuro(T, contornoColuna(new T.Shape(), Lo, Po, 0), contornoColuna(new T.Path(), L, Pf, 0.03)), alt);
    /* corpo maciço até logo abaixo do fundo da cuba; daí para cima, a borda vazada (a cuba fica 4,6 cm abaixo do tampo) */
    P.add(extr(T, shapeColuna(T, L, Pf), H - 0.062), corpoMat, 0, 0.01, 0);
    P.add(anel(L, Pf, 0.03), corpoMat, 0, H - 0.052, 0);
    P.add(extr(T, shapeColuna(T, L - 0.006, Pf - 0.006), 0.012), K.borracha(0x1c1c1c), 0, 0, 0);   /* sapata */
    /* tampo: aba + cuba rebaixada com o ralo no meio */
    P.add(anel(L + 0.004, Pf + 0.004, 0.022), mI, 0, H - 0.022, 0);
    P.add(extr(T, shapeColuna(T, L - 0.06, Pf - 0.06), 0.004), K.metal(0xb5bbc2, 0.22), 0, H - 0.05, 0);   /* fundo da cuba */
    P.cil(0.018, 0.018, 0.003, 0, H - 0.044, 0.02, K.metal(0x8d939a, 0.4), { seg: 16 });   /* ralo */
    for (let i = 0; i < 5; i++) P.caixa(0.026, 0.002, 0.003, 0, H - 0.042, 0.02 - 0.01 + i * 0.005, K.borracha(0x222222), { semArred: true });
    /* jato (bico curto) e torneira de copo (pescoço de ganso), como na foto */
    P.cil(0.009, 0.011, 0.035, -0.06, H - 0.03, -0.06, mI, { seg: 12 }); P.esfera(0.011, -0.06, H - 0.01, -0.06, K.cromo(), { seg: 12, segV: 8 });
    P.cil(0.008, 0.009, 0.03, 0.06, H - 0.03, -0.075, mI, { seg: 12 });
    P.tubo([[0.06, H - 0.015, -0.075], [0.06, H + 0.1, -0.075], [0.06, H + 0.13, -0.045], [0.06, H + 0.09, -0.02]], 0.0045, K.cromo(), { curvo: true, seg: 10 });
    /* [374ª G] "Deve ser possível abrir e fechar a água que sai pela bica do bebedouro" — os dois botões da frente do tampo viram partes
       móveis (E ou duplo clique aperta/solta): o azul abre o jato, o branco a torneira de copo. Ficam na face curva da frente, cada um virado
       para fora (antes ficavam escondidos dentro da aba). */
    if (B) {
      const ro = (L + 0.004) / 2, zc = Pf / 2 - L / 2;
      [[-0.05, 'jato' + suf, 0x2e6bd8], [0.05, 'copo' + suf, 0xe5e7eb]].forEach(([x, ch, cor]) => {
        const zf = zc + Math.sqrt(ro * ro - x * x), a = Math.atan2(x, zf - zc), nx = Math.sin(a), nz = Math.cos(a);
        P.sub(x + nx * 0.0025, H - 0.011, zf + nz * 0.0025, { ry: a, movel: { chave: 'torneira:' + ch, tipo: 'gaveta', curso: [-nx * 0.0035, 0, -nz * 0.0035], rotulos: ['apertar o botão (abrir a água)', 'soltar o botão (fechar a água)'] } },
          (Q) => Q.cil(0.012, 0.012, 0.006, 0, 0, 0, K.plastico(cor, 0.3), { seg: 16, rx: Math.PI / 2 }));
      });
      /* água (só com a entrada de água ligada): o jato faz um arco do bico até a cuba; a torneira de copo cai no copo (ou na cuba) */
      if (st.entrada) {
        const yF = H - 0.046;
        B.agua(P, { chave: 'jato' + suf, boca: { x: -0.06, y: yF + 0.012, z: 0.035 }, yFundo: yF, cx: 0, cz: 0.02, rx: 0.092, rz: 0.085, rF: 0.018 });
        P.add(new T.TubeGeometry(new T.CatmullRomCurve3([[-0.06, H - 0.002, -0.06], [-0.06, H + 0.055, -0.035], [-0.06, H + 0.045, 0.005], [-0.06, yF + 0.01, 0.035]].map((q) => new T.Vector3(q[0], q[1], q[2]))), 24, 0.0035, 8, false),
          new T.MeshStandardMaterial({ color: 0xbfe3fb, transparent: true, opacity: 0, roughness: 0.05, depthWrite: false }), 0, 0, 0, { solta: true, parte: 'agua363:torneira:jato' + suf + ':cano' });
        if (c.copo !== false) aguaNoCopo(P, T, { chave: 'copo' + suf, boca: { x: 0.06, y: H + 0.086, z: -0.02 }, yFundo: yF + 0.004 });
        else B.agua(P, { chave: 'copo' + suf, boca: { x: 0.06, y: H + 0.086, z: -0.02 }, yFundo: yF, cx: 0, cz: 0.02, rx: 0.092, rz: 0.085, rF: 0.018 });
      }
      /* "Todos os bebedouros deve ser possível abrir e fechar a água e com um copo" — copo de plástico na cuba, debaixo da torneira de copo */
      if (c.copo !== false) B.copo(P, K, { x: 0.06, y: H - 0.046, z: -0.02, chave: 'copo' + suf });
    } else [-0.05, 0.05].forEach((x) => { P.cil(0.012, 0.012, 0.006, x, H - 0.012, Pf / 2 - 0.022, K.plastico(x < 0 ? 0x2e6bd8 : 0xe5e7eb, 0.3), { seg: 16, rx: Math.PI / 2 }); });
    /* etiqueta e selo */
    P.add(new T.PlaneGeometry(0.06, 0.09), K.textura('beb369-etq', (gg, w, h) => { gg.fillStyle = '#f5d33a'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#222'; gg.font = 'bold 22px Arial'; gg.fillText('ÁGUA', 10, 40); gg.font = '14px Arial'; ['GELADA', '220 V', 'Inox'].forEach((t, i) => gg.fillText(t, 10, 70 + i * 22)); }, 128, 192), L / 2 + 0.0008, H - 0.12, -0.02, { ry: Math.PI / 2 });
    /* serpentina do condensador (atrás): tubo em zigue-zague com aletas de arame */
    const zs = -Pf / 2 - 0.018, mS = K.metal(0x2b2e31, 0.6), pts = [], n = 9, y0 = 0.12, y1 = H - 0.2;
    for (let i = 0; i <= n; i++) { const y = y0 + (y1 - y0) * i / n, xe = i % 2 ? L / 2 - 0.04 : -L / 2 + 0.04, xo = i % 2 ? -L / 2 + 0.04 : L / 2 - 0.04; pts.push([xo, y, zs], [xe, y, zs]); }
    P.tubo(pts, 0.0035, mS, { seg: 6 });
    for (let x = -L / 2 + 0.05; x <= L / 2 - 0.05; x += 0.02) P.cil(0.0012, 0.0012, y1 - y0, x, (y0 + y1) / 2, zs - 0.004, mS, { seg: 4 });
    [[-L / 2 + 0.02, y0 - 0.01], [L / 2 - 0.02, y0 - 0.01]].forEach(([x]) => P.caixa(0.01, y1 - y0 + 0.06, 0.018, x, (y0 + y1) / 2, -Pf / 2 - 0.009, mS, { semArred: true }));   /* suportes */
    /* interior (com o corpo transparente): reservatório inox com a serpentina de gelar enrolada, compressor, filtro */
    if (c.interior) {
      P.cil(0.075, 0.075, 0.2, 0, H - 0.2, 0, mI, { seg: 22 });
      const esp = []; for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU * 6; esp.push([Math.cos(a) * 0.08, H - 0.29 + i / 48 * 0.18, Math.sin(a) * 0.08]); }
      P.tubo(esp, 0.004, K.metal(0xb87333, 0.35), { curvo: true, seg: 6 });   /* cobre */
      P.esfera(0.07, 0, 0.11, -0.02, K.pintado(0x1d1d1f), { seg: 16, segV: 10, sy: 0.85 }); P.caixa(0.18, 0.02, 0.16, 0, 0.035, -0.02, K.pintado(0x2a2a2a), { semArred: true });   /* compressor */
      P.cil(0.028, 0.028, 0.2, 0.08, 0.45, 0.05, K.plastico(0xe8e8e8, 0.4), { seg: 14 });   /* filtro */
      P.caixa(0.05, 0.03, 0.03, -0.08, 0.5, 0.06, K.plastico(0x333333, 0.5));   /* termostato */
    }
    /* registro na parede, mangueira de entrada e dreno até o ralo do chão; cabo até a tomada.
       [374ª G] "Deve ser possível ligar os tubos do bebedouro em canos e conexões de água e esgoto [...] Deve ser possível ligá-lo à energia
       elétrica. Tudo por meio da interação." — cada ligação tem dois estados (E mirando o bebedouro): ligada (mangueira no registro, dreno no
       ralo, plugue na tomada) ou solta (a ponta fica no chão, nunca no ar). */
    if (c.mangueiras && !opc.semLigacoes) mangueiras(P, K, { L, Pf, c, st, xDir: L / 2, xEsq: -L / 2, zTras: -Pf / 2 });
  }
  /** água da torneira de copo caindo dentro do copo: só o fio e o respingo (o copo enche — Bebedouros374) */
  function aguaNoCopo(P, T, o) {
    const ch = 'agua363:torneira:' + o.chave + ':', b = o.boca, h = Math.max(0.02, b.y - o.yFundo);
    const mat = () => new T.MeshStandardMaterial({ color: 0xbfe3fb, transparent: true, opacity: 0, roughness: 0.05, depthWrite: false });
    P.add(new T.CylinderGeometry(0.0035, 0.0045, h, 10, 1, true), mat(), b.x, o.yFundo + h / 2, b.z, { solta: true, parte: ch + 'jato' });
    const r = new T.RingGeometry(0.003, 0.016, 18, 1); r.rotateX(-Math.PI / 2); P.add(r, mat(), b.x, o.yFundo + 0.002, b.z, { solta: true, parte: ch + 'respingo' });
  }
  /** registro + mangueira de entrada, dreno até o ralo do chão e cabo até a tomada (ligados, ou soltos: no chão ou, nos de parede, pendurados).
   *  o: { c, st, xDir, xEsq, zTras, zParede, yr, yDreno, yCabo, yTomada, semRede, semDreno, pendurado } — medidas no espaço do modelo (y = 0 no chão
   *  para os de piso; nos de parede, y = 0 na base do aparelho) */
  function mangueiras(P, K, o) {
    const { c, st } = o, zw = o.zParede != null ? o.zParede : o.zTras - 0.085, xe = o.xEsq, cr = K.cromo(), mang = K.plastico(0xf2f2f2, 0.4), pend = !!o.pendurado;
    if (!o.semRede) {
      const xr = o.xDir + 0.06, zr = zw + 0.025, yr = o.yr != null ? o.yr : num(c.registroAlt, 0.55, 0.1, 1.5), ya = yr - 0.08;   /* ya: onde a mangueira entra no corpo */
      P.cil(0.012, 0.012, 0.05, xr, yr, zr, cr, { seg: 12, rx: Math.PI / 2 });
      if (st.entrada) { P.caixa(0.03, 0.006, 0.006, xr, yr + 0.02, zr + 0.01, cr); P.tubo([[xr, yr, zr + 0.025], [xr - 0.02, yr + 0.03, zr + 0.06], [o.xDir + 0.01, yr - 0.05, zr + 0.08], [o.xDir - 0.002, ya, zr + 0.1]], 0.006, mang, { curvo: true, seg: 8 }); }
      else { P.caixa(0.006, 0.03, 0.006, xr, yr + 0.012, zr + 0.01, cr);   /* registro fechado (alavanca atravessada); a mangueira solta */
        P.tubo(pend ? [[o.xDir - 0.002, ya, zr + 0.1], [o.xDir + 0.02, ya - 0.04, zr + 0.1], [o.xDir + 0.025, ya - 0.16, zr + 0.09]]
          : [[o.xDir - 0.002, ya, zr + 0.1], [o.xDir + 0.03, ya - 0.06, zr + 0.1], [o.xDir + 0.05, 0.05, zr + 0.11], [o.xDir + 0.09, 0.006, zr + 0.12], [o.xDir + 0.14, 0.006, zr + 0.15]], 0.006, mang, { curvo: true, seg: 8 }); }
    }
    if (!o.semDreno) {
      const yD = o.yDreno != null ? o.yDreno : 0.16, rx = o.xDir + 0.11, rz = num(c.ralo, 0.35, 0.1, 2) + o.zTras + 0.05, mD = K.plastico(0x8b8f86, 0.45);
      if (st.dreno) P.tubo([[xe + 0.03, yD, o.zTras + 0.04], [xe - 0.02, yD - 0.04, o.zTras - 0.03], [0.02, Math.min(0.04, yD * 0.25), o.zTras - 0.05], [rx * 0.6, 0.02, rz * 0.6], [rx, 0.008, rz]], 0.008, mD, { curvo: true, seg: 8 });
      else P.tubo(pend ? [[xe + 0.03, yD, o.zTras + 0.04], [xe - 0.01, yD - 0.05, o.zTras - 0.01], [xe - 0.02, yD - 0.2, o.zTras - 0.01]]
        : [[xe + 0.03, yD, o.zTras + 0.04], [xe - 0.02, yD - 0.04, o.zTras - 0.03], [xe - 0.05, 0.03, o.zTras - 0.04], [xe - 0.11, 0.008, o.zTras - 0.01]], 0.008, mD, { curvo: true, seg: 8 });
      P.cil(0.05, 0.05, 0.004, rx, 0.002, rz, K.metal(0x6b6f72, 0.5), { seg: 20 });   /* ralo do chão */
    }
    /* tomada na parede (espelho branco com os 2 furos) e o cabo com o plugue */
    const xt = xe - 0.06, yt = o.yTomada != null ? o.yTomada : 0.3, yc = o.yCabo != null ? o.yCabo : 0.2, cabo = K.borracha(0x111111), plg = K.plastico(0x1b1b1b, 0.5);
    P.caixa(0.07, 0.115, 0.008, xt, yt, zw + 0.004, K.plastico(0xf4f4f2, 0.4), { r: 0.004 });
    P.cil(0.018, 0.018, 0.003, xt, yt, zw + 0.0095, K.plastico(0xe2e2df, 0.4), { seg: 18, rx: Math.PI / 2 });
    [-0.006, 0.006].forEach((dx) => P.cil(0.0025, 0.0025, 0.001, xt + dx, yt, zw + 0.0112, K.plastico(0x2b2b2b, 0.6), { seg: 8, rx: Math.PI / 2 }));
    if (st.energia) { P.caixa(0.026, 0.034, 0.026, xt, yt - 0.004, zw + 0.024, plg, { r: 0.005 }); P.tubo([[xe + 0.02, yc, o.zTras - 0.005], [xe - 0.03, yc - 0.05, zw + 0.07], [xt, Math.min(yc, yt) - 0.04, zw + 0.06], [xt, yt - 0.03, zw + 0.03]], 0.003, cabo, { cabo: 1, curvo: true, seg: 6 }); }
    else if (pend) { P.caixa(0.026, 0.034, 0.026, xe - 0.03, yc - 0.2, o.zTras - 0.02, plg, { r: 0.005 }); P.tubo([[xe + 0.02, yc, o.zTras - 0.005], [xe - 0.025, yc - 0.06, o.zTras - 0.02], [xe - 0.03, yc - 0.183, o.zTras - 0.02]], 0.003, cabo, { cabo: 1, curvo: true, seg: 6 }); }
    else { P.caixa(0.026, 0.026, 0.034, xe - 0.16, 0.013, o.zTras + 0.03, plg, { r: 0.005 }); P.tubo([[xe + 0.02, yc, o.zTras - 0.005], [xe - 0.03, 0.05, o.zTras - 0.03], [xe - 0.1, 0.004, o.zTras - 0.02], [xe - 0.16, 0.004, o.zTras + 0.013]], 0.003, cabo, { cabo: 1, curvo: true, seg: 6 }); }
  }
  /** botão/torneira que abre a água (parte móvel) + a água + o copo — para os modelos que não são a coluna. b: { x, y, z, chave, cor, forma,
   *  curso, rotulos, boca {x,y,z}, yFundo, poça {cx, cz, rx, rz}, copo {x, y, z} | null } */
  function bicaBeb(P, T, K, st, b) {
    const B = window.Bebedouros374; if (!B) return;
    P.sub(b.x, b.y, b.z, { ry: b.ry || 0, movel: { chave: 'torneira:' + b.chave, tipo: b.tipo || 'gaveta', curso: b.curso || [0, 0, -0.004], eixo: b.eixo, angulo: b.angulo, rotulos: b.rotulos || ['apertar (abrir a água)', 'soltar (fechar a água)'] } }, b.desenho);
    if (st.entrada && b.boca) {
      if (b.copo || b.noCopo) aguaNoCopo(P, T, { chave: b.chave, boca: b.boca, yFundo: (b.copo || b.noCopo).y + 0.004 });   /* noCopo: cai num copo que outra bica já pôs */
      else if (b.poca) B.agua(P, { chave: b.chave, boca: b.boca, yFundo: b.yFundo, cx: b.poca.cx, cz: b.poca.cz, rx: b.poca.rx, rz: b.poca.rz, rF: b.poca.rF || 0.008 });
    }
    if (b.copo) B.copo(P, K, { x: b.copo.x, y: b.copo.y, z: b.copo.z, chave: b.chave, chaves: b.copo.chaves });
  }
  /** retângulo de cantos arredondados (no plano x, −z) — para os tampos com cuba */
  function retArred(s, w, d, r) { const x = w / 2, y = d / 2; r = Math.min(r, x, y); s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y); s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; }
  const estB = (obj) => (window.Bebedouros374 ? Bebedouros374.estado(obj) : { entrada: true, dreno: true, energia: true });
  function bebGarrafao(P, ctx) {
    const { T, K, obj } = ctx, c = cfgBeb(obj), st = estB(obj), mB = K.plastico(0xf4f4f2, 0.35), W = 0.31, D = 0.33, H = 1.0;
    P.caixa(W, H - 0.05, D, 0, (H - 0.05) / 2, 0, mB, { r: 0.02 });
    P.caixa(W - 0.04, 0.16, 0.03, 0, 0.78, D / 2 - 0.01, K.plastico(0x9aa5ae, 0.3), { r: 0.01 });   /* recuo das torneiras */
    P.caixa(0.2, 0.02, 0.1, 0, 0.66, D / 2 + 0.03, K.plastico(0x707b85, 0.4), { r: 0.006 });   /* bandeja */
    /* [374ª G] torneiras: o corpo fica preso no recuo e a TECLA da frente é a parte móvel (empurrar abre a água) */
    [[-0.06, 0x2563eb, 'natural'], [0.06, 0xdc2626, 'gelada']].forEach(([x, cor, ch]) => {
      P.caixa(0.035, 0.04, 0.045, x, 0.82, D / 2 + 0.0175, K.plastico(cor, 0.3), { r: 0.008 }); P.cil(0.006, 0.006, 0.02, x, 0.79, D / 2 + 0.03, K.plastico(0xdddddd, 0.3), { seg: 10 });
      if (window.Bebedouros374) bicaBeb(P, T, K, st, { x, y: 0.805, z: D / 2 + 0.043, chave: ch, curso: [0, 0, -0.005], rotulos: ['empurrar a tecla (abrir a água ' + ch + ')', 'soltar a tecla (fechar a água)'],
        desenho: (Q) => Q.caixa(0.026, 0.02, 0.006, 0, 0, 0, K.plastico(0xf8fafc, 0.35), { r: 0.003 }),
        boca: { x, y: 0.779, z: D / 2 + 0.03 }, yFundo: 0.671, poca: { cx: x, cz: D / 2 + 0.03, rx: 0.03, rz: 0.03 }, copo: c.copo !== false && ch === 'natural' ? { x, y: 0.67, z: D / 2 + 0.04 } : null });
    });
    P.cil(0.13, 0.11, 0.05, 0, H - 0.025, 0, mB, { seg: 24 });
    /* galão de 20 L de cabeça para baixo (azul translúcido); "tirar o galão" (E) deixa a base vazia */
    if (st.entrada) { P.torno([[0.02, 0], [0.025, 0.06], [0.135, 0.12], [0.14, 0.42], [0.12, 0.47], [0.0, 0.48]], 0, H, 0, K.vidro(0x5aa9e6, 0.42), { seg: 28 }); P.cil(0.1, 0.1, 0.32, 0, H + 0.22, 0, K.vidro(0xa8d4f5, 0.3), { seg: 24 }); }
    else P.cil(0.03, 0.03, 0.03, 0, H + 0.015, 0, K.plastico(0x3b82f6, 0.4), { seg: 14 });   /* a agulha/furador da base, à mostra */
    mangueiras(P, K, { c, st, xDir: W / 2, xEsq: -W / 2, zTras: -D / 2, semRede: true, semDreno: true });
  }
  function bebParede(P, ctx) {
    const { T, K, obj } = ctx, c = cfgBeb(obj), st = estB(obj), mI = inox(K), W = 0.33, D = 0.3, H = 0.4, y0 = 0.62, yT = y0 + H, yF = yT - 0.035;
    /* corpo até o fundo da cuba e, em cima, a moldura vazada (a cuba fica 3,5 cm abaixo da borda — antes era uma caixa por cima do tampo) */
    P.caixa(W, H - 0.035, D, 0, y0 + (H - 0.035) / 2, 0, mI, { r: 0.015 });
    const fr = retArred(new T.Shape(), W, D, 0.015); comFuro(T, fr, retArred(new T.Path(), W - 0.04, D - 0.05, 0.03));
    P.add(extr(T, fr, 0.035), mI, 0, yF, 0.0);
    P.caixa(W - 0.042, 0.002, D - 0.052, 0, yF + 0.001, 0, K.metal(0xb5bbc2, 0.22), { semArred: true });   /* fundo da cuba */
    P.cil(0.015, 0.015, 0.003, 0, yF + 0.0035, 0.02, K.metal(0x8d939a, 0.4), { seg: 14 });   /* ralo */
    P.cil(0.009, 0.011, 0.03, -0.07, yF + 0.015, -0.06, mI, { seg: 12 }); P.esfera(0.011, -0.07, yF + 0.035, -0.06, K.cromo(), { seg: 10, segV: 6 });   /* jato */
    /* [374ª G] torneira de copo (para o copo) ao lado do jato */
    P.cil(0.008, 0.009, 0.03, 0.08, yF + 0.015, -0.085, mI, { seg: 12 });
    P.tubo([[0.08, yF + 0.03, -0.085], [0.08, yT + 0.08, -0.085], [0.08, yT + 0.11, -0.06], [0.08, yT + 0.075, -0.035]], 0.0045, K.cromo(), { curvo: true, seg: 10 });
    P.caixa(W + 0.04, 0.04, 0.012, 0, y0 + H * 0.7, -D / 2 - 0.006, K.metal(0x555a60, 0.5));   /* suporte de parede */
    if (window.Bebedouros374) {
      bicaBeb(P, T, K, st, { x: -0.05, y: yT - 0.05, z: D / 2 + 0.004, chave: 'jato', curso: [0, 0, -0.005], desenho: (Q) => Q.cil(0.015, 0.015, 0.008, 0, 0, 0, K.plastico(0x2e6bd8, 0.3), { seg: 14, rx: Math.PI / 2 }),
        boca: { x: -0.07, y: yF + 0.012, z: 0.03 }, yFundo: yF + 0.002, poca: { cx: 0, cz: 0.02, rx: 0.13, rz: 0.1, rF: 0.015 } });
      bicaBeb(P, T, K, st, { x: 0.05, y: yT - 0.05, z: D / 2 + 0.004, chave: 'copo', curso: [0, 0, -0.005], desenho: (Q) => Q.cil(0.015, 0.015, 0.008, 0, 0, 0, K.plastico(0xe5e7eb, 0.3), { seg: 14, rx: Math.PI / 2 }),
        boca: { x: 0.08, y: yT + 0.072, z: -0.035 }, yFundo: yF + 0.002, poca: { cx: 0, cz: 0.02, rx: 0.13, rz: 0.1, rF: 0.015 }, copo: c.copo !== false ? { x: 0.08, y: yF + 0.002, z: -0.035 } : null });
      if (st.entrada) P.add(new T.TubeGeometry(new T.CatmullRomCurve3([[-0.07, yF + 0.046, -0.06], [-0.07, yF + 0.1, -0.035], [-0.07, yF + 0.09, 0.0], [-0.07, yF + 0.012, 0.03]].map((q) => new T.Vector3(q[0], q[1], q[2]))), 24, 0.0035, 8, false),
        new T.MeshStandardMaterial({ color: 0xbfe3fb, transparent: true, opacity: 0, roughness: 0.05, depthWrite: false }), 0, 0, 0, { solta: true, parte: 'agua363:torneira:jato:cano' });
    }
    /* dreno: sai por baixo do aparelho até o ralo; cabo e mangueira com as pontas penduradas quando soltos */
    mangueiras(P, K, { c, st, xDir: W / 2, xEsq: -W / 2, zTras: -D / 2, zParede: -D / 2 - 0.012, yr: y0 + 0.12, yDreno: y0 + 0.01, yCabo: y0 + 0.06, yTomada: y0 + 0.2, pendurado: true });
  }
  function bebBancada(P, ctx) {
    const { T, K, obj } = ctx, c = cfgBeb(obj), st = estB(obj), W = 0.27, D = 0.3, H = 0.42, mB = K.plastico(0xf1f2f3, 0.3);
    P.caixa(W, H, D, 0, H / 2, 0, mB, { r: 0.03 });
    P.caixa(W - 0.02, 0.18, 0.012, 0, 0.27, D / 2 + 0.002, K.plastico(0x1f2937, 0.25), { r: 0.01 });
    P.caixa(0.04, 0.03, 0.05, 0, 0.2, D / 2 + 0.02, K.cromo());
    P.caixa(0.2, 0.012, 0.09, 0, 0.012, D / 2 + 0.035, K.plastico(0x9ca3af, 0.4), { r: 0.004 });
    /* [374ª G] as duas teclas (natural e gelada) abrem a água na mesma bica */
    [[-0.05, 'natural', 0xe5e7eb], [0.05, 'gelada', 0x60a5fa]].forEach(([x, ch, cor], i) => {
      if (window.Bebedouros374) bicaBeb(P, T, K, st, { x, y: 0.33, z: D / 2 + 0.011, chave: ch, curso: [0, 0, -0.004], desenho: (Q) => Q.cil(0.01, 0.01, 0.006, 0, 0, 0, K.plastico(cor, 0.3), { seg: 14, rx: Math.PI / 2 }),
        boca: { x: 0, y: 0.184, z: D / 2 + 0.03 }, yFundo: 0.019, poca: { cx: 0, cz: D / 2 + 0.035, rx: 0.06, rz: 0.03 },
        copo: c.copo !== false && i === 0 ? { x: 0, y: 0.018, z: D / 2 + 0.035, chaves: ['natural', 'gelada'] } : null, noCopo: c.copo !== false && i === 1 ? { y: 0.018 } : null });
      else P.cil(0.01, 0.01, 0.006, x, 0.33, D / 2 + 0.01, K.plastico(cor, 0.3), { seg: 14, rx: Math.PI / 2 });
    });
    mangueiras(P, K, { c, st, xDir: W / 2, xEsq: -W / 2, zTras: -D / 2, yr: 0.25, yCabo: 0.08, yTomada: 0.15, semDreno: true });
  }
  function bebIndustrial(P, ctx) {
    const { T, K, obj } = ctx, c = cfgBeb(obj), st = estB(obj), mI = inox(K), W = 0.5, H = 1.35, R = W / 2;
    P.cil(R, R, H - 0.25, 0, (H - 0.25) / 2 + 0.12, 0, mI, { seg: 28 });
    [0, 1, 2, 3].forEach((i) => { const a = i / 4 * TAU + Math.PI / 4; P.cil(0.015, 0.015, 0.12, Math.cos(a) * 0.2, 0.06, Math.sin(a) * 0.2, mI, { seg: 8 }); });
    P.cil(R + 0.01, R + 0.01, 0.05, 0, H - 0.1, 0, mI, { seg: 28 }); P.cil(R - 0.05, 0.05, 0.08, 0, H - 0.04, 0, mI, { seg: 28 });
    /* [374ª G] as torneiras ficam encostadas no tanque (antes as das pontas ficavam 2 cm afastadas da parede curva) e a alavanca de cada uma
       gira para abrir; a bica de escoamento leva um suporte até o tanque */
    [-0.12, 0, 0.12].forEach((x, i) => {
      const zt = Math.sqrt(R * R - x * x), ch = 't' + (i + 1);
      P.caixa(0.03, 0.03, 0.06, x, 0.85, zt + 0.02, K.cromo());
      if (window.Bebedouros374) bicaBeb(P, T, K, st, { x, y: 0.87, z: zt + 0.045, chave: ch, tipo: 'porta', eixo: 'x', angulo: 0.6, rotulos: ['abrir a torneira', 'fechar a torneira'],
        desenho: (Q) => Q.caixa(0.012, 0.04, 0.012, 0, 0.02, 0, K.plastico(0x111111, 0.4)),
        boca: { x, y: 0.834, z: zt + 0.04 }, yFundo: 0.636, poca: { cx: x, cz: zt + 0.04, rx: 0.035, rz: 0.035 }, copo: c.copo !== false && i === 1 ? { x, y: 0.635, z: zt + 0.035 } : null });
      else P.caixa(0.012, 0.04, 0.012, x, 0.89, zt + 0.045, K.plastico(0x111111, 0.4));
    });
    P.caixa(0.4, 0.03, 0.14, 0, 0.62, R + 0.05, mI);   /* bica de escoamento */
    P.caixa(0.06, 0.06, 0.06, 0, 0.6, R - 0.0, mI);   /* suporte da bica, soldado no tanque */
    mangueiras(P, K, { c, st, xDir: 0.17, xEsq: -0.17, zTras: -0.2, zParede: -R - 0.06, yDreno: 0.14, yCabo: 0.3 });   /* pontas na parede curva do tanque */
  }
  const depBeb = (g, c) => { if (window.Bebedouros374) Bebedouros374.depois(g, c && c.obj); };   /* [374ª G] água, copo, ligações e som */
  const BEB = {
    coluna: { rotulo: 'Coluna de inox com jato e torneira de copo (89,9 × 26,1 × 27,5 cm)', w: 0.261, d: 0.275, h: 0.899, build: (P, c) => bebColuna(P, c, {}), depois: depBeb },
    colunaDupla: { rotulo: 'Coluna de inox conjugada (adulto + infantil, 2 cubas)', w: 0.56, d: 0.3, h: 1.0, build: (P, c) => { P.sub(-0.14, 0, 0, {}, (Q) => bebColuna(Q, c, { H: 1.0, L: 0.27, P: 0.3, suf: 'a' })); P.sub(0.15, 0, 0, {}, (Q) => bebColuna(Q, c, { H: 0.72, L: 0.25, P: 0.28, suf: 'b', semLigacoes: true })); }, depois: depBeb },
    garrafao: { rotulo: 'De garrafão (galão de 20 L em cima, água gelada e natural)', w: 0.31, d: 0.36, h: 1.48, build: bebGarrafao, depois: depBeb },
    parede: { rotulo: 'De pressão, de parede (cuba a 1 m do chão)', w: 0.33, d: 0.3, h: 1.06, build: bebParede, depois: depBeb },
    bancada: { rotulo: 'Purificador de água de bancada (refrigerado)', w: 0.27, d: 0.34, h: 0.42, build: bebBancada, depois: depBeb },
    industrial: { rotulo: 'Industrial de 3 torneiras (50 L, inox)', w: 0.5, d: 0.6, h: 1.35, build: bebIndustrial, depois: depBeb },
  };

  /* ═════════════════════════ 🌿 VEGETAÇÃO ═════════════════════════ */
  const padVeg = () => ({ altura: 0, densidade: 1, variar: 0 });
  const cfgVeg = (o) => Object.assign(padVeg(), (o && o.veg369) || {});
  /* [374ª G] "na vegetação de bambu, ao modificar a altura, não está variando a altura" — CAUSA: só o campo "Altura (m; 0 = a do modelo)" da
     seção 🌿 Vegetação valia; a Altura das propriedades do objeto (a que o 2D e a caixa usam) era ignorada pelo modelo. Agora, com o campo da
     seção em 0, vale a Altura do objeto. */
  function escalaAlt(o, pad) { const a = num(cfgVeg(o).altura, 0, 0, 40) || (+o.altura > 0.05 ? Math.min(40, +o.altura) : 0); return a > 0 ? a / pad : 1; }
  function vegBananeira(P, ctx) {
    const { T, K, obj } = ctx, s = escalaAlt(obj, 4.2), dens = num(cfgVeg(obj).densidade, 1, 0.3, 3); semear(hashId(obj) + 1);
    const mF = matFolha(K, 'banana', fBanana, 128, 512), mT = K.textura('veg369-pseudo', texBananeira, 128, 256, { roughness: 0.85 }), mSeca = K.planta(0x8a6a3a);
    const n = Math.max(1, Math.round(4 * dens));
    for (let i = 0; i < n; i++) {
      const a = rnd() * TAU, d = i ? 0.25 + rnd() * 0.45 : 0, x = Math.cos(a) * d, z = Math.sin(a) * d, h = (i ? 1.6 + rnd() * 1.8 : 2.9) * s, r = (i ? 0.07 + rnd() * 0.04 : 0.12) * Math.sqrt(s);
      P.cil(r * 0.75, r, h, x, h / 2, z, mT, { seg: 10 });
      const nf = 5 + (rnd() * 4 | 0);
      for (let k = 0; k < nf; k++) { const ry = rnd() * TAU, el = 0.9 + rnd() * 0.5 - (k / nf) * 0.4, L = (1.4 + rnd() * 0.9) * s, Wf = 0.42 * s; folha(P, T, mF, Wf, L, x, h - 0.05, z, ry, el, 0.9 / s, 0.08, 8); }
      for (let k = 0; k < 2; k++) { const ry = rnd() * TAU; folha(P, T, mSeca, 0.25 * s, 1.1 * s, x, h * 0.55, z, ry, -0.9, 0.2, 0.02, 4); }   /* folhas secas penduradas */
      if (i === 0 && h > 2.5 * s * 0.9) { P.tubo([[x, h, z], [x + 0.25, h + 0.1, z], [x + 0.45, h - 0.3, z]], 0.025, K.planta(0x5d7a33), { curvo: true, seg: 8 }); for (let b = 0; b < 6; b++) P.esfera(0.07, x + 0.4 + (b % 2) * 0.06, h - 0.35 - b * 0.07, z + (b % 3 - 1) * 0.05, K.plastico(0x7fa23a, 0.6), { seg: 8, segV: 6, sy: 1.6 }); P.esfera(0.06, x + 0.45, h - 0.85, z, K.plastico(0x6b1f3a, 0.5), { seg: 10, segV: 8, sy: 1.8 }); }   /* cacho e coração */
    }
  }
  function vegBambu(P, ctx, alto) {
    const { T, K, obj } = ctx, H0 = alto ? 7.5 : 2.6, s = escalaAlt(obj, H0), dens = num(cfgVeg(obj).densidade, 1, 0.3, 3), W = Math.max(0.4, +obj.largura || (alto ? 2.6 : 1.1)), D = Math.max(0.4, +obj.profundidade || (alto ? 2.0 : 0.9)); semear(hashId(obj) + 2);
    const mC = K.textura(alto ? 'veg369-colmo' : 'veg369-colmo2', texColmo(alto ? '#8f9a52' : '#6f8a3a'), 64, 64, { roughness: 0.55 }), mF = matFolha(K, 'bambu', fBambu, 128, 256);
    if (mC.map) mC.map.repeat.set(1, alto ? 18 : 8);
    const n = Math.round((alto ? 42 : 18) * dens * Math.min(3, W * D / (alto ? 5.2 : 1)));
    for (let i = 0; i < Math.min(n, 160); i++) {
      const x = (rnd() - 0.5) * W * 0.9, z = (rnd() - 0.5) * D * 0.9, h = H0 * s * (0.65 + rnd() * 0.4), r = (alto ? 0.022 + rnd() * 0.018 : 0.008 + rnd() * 0.006), lx = (rnd() - 0.5) * 0.25 * h / H0, lz = (rnd() - 0.5) * 0.25 * h / H0;
      P.add(new T.CylinderGeometry(r * 0.7, r, h, 7, 1, true).translate(0, h / 2, 0), mC, x, 0, z, { rx: lz * 0.25, rz: -lx * 0.25 });
      const topo = [x + lx * 0.5, h * 0.98, z + lz * 0.5], nf = alto ? 4 : 3;
      for (let k = 0; k < nf; k++) { const f = 0.55 + k / nf * 0.45, ry = rnd() * TAU, wl = (alto ? 0.9 : 0.5) * s; P.add(new T.PlaneGeometry(wl * 0.6, wl), mF, x + lx * f * 0.5, h * f, z + lz * f * 0.5, { ry, rx: 0.35 + rnd() * 0.5 }); }
      void topo;
    }
    if (alto) { P.add(new T.CircleGeometry(Math.max(W, D) * 0.6, 20).rotateX(-Math.PI / 2), K.textura('veg369-serap', texSerapilheira, 256, 256, { roughness: 0.95 }), 0, 0.006, 0, { sx: W / Math.max(W, D), sz: D / Math.max(W, D) }); }
    else { P.caixa(W, 0.35, D, 0, 0.175, 0, K.madeira(0x6b4b2e), { r: 0.02 }); P.caixa(W - 0.04, 0.02, D - 0.04, 0, 0.35, 0, K.terra()); }   /* bambu-de-jardim: na floreira */
  }
  function vegAlpinia(P, ctx) {
    const { T, K, obj } = ctx, s = escalaAlt(obj, 1.8), dens = num(cfgVeg(obj).densidade, 1, 0.3, 3); semear(hashId(obj) + 3);
    const mF = matFolha(K, 'larga', fLarga, 128, 384), mH = K.planta(0x3d6b2c);
    for (let i = 0; i < Math.round(9 * dens); i++) { const a = rnd() * TAU, d = rnd() * 0.35, x = Math.cos(a) * d, z = Math.sin(a) * d, h = (1.1 + rnd() * 0.8) * s;
      P.cil(0.012, 0.016, h, x, h / 2, z, mH, { seg: 6 });
      for (let k = 0; k < 5; k++) { const y = h * (0.45 + k * 0.12), ry = (k % 2 ? 0 : Math.PI) + rnd() * 0.6 + a; folha(P, T, mF, 0.14 * s, 0.55 * s, x, y, z, ry, 0.55 - k * 0.05, 1.1, 0.03, 6); }
      if (rnd() < 0.4) for (let b = 0; b < 5; b++) P.esfera(0.025, x, h + 0.05 + b * 0.04, z, K.plastico(b % 2 ? 0xf2f2f0 : 0xe86f8a, 0.4), { seg: 8, segV: 6, sy: 1.3 });   /* cacho de flores (alpínia) */
    }
  }
  function vegAreca(P, ctx) {
    const { T, K, obj } = ctx, s = escalaAlt(obj, 3.2), dens = num(cfgVeg(obj).densidade, 1, 0.3, 3); semear(hashId(obj) + 4);
    const mF = matFolha(K, 'palma', fPalma, 256, 512), mE = K.textura('veg369-areca', texColmo('#b8a45a'), 64, 64, { roughness: 0.6 }); if (mE.map) mE.map.repeat.set(1, 10);
    for (let i = 0; i < Math.round(7 * dens); i++) { const a = rnd() * TAU, d = rnd() * 0.3, x = Math.cos(a) * d, z = Math.sin(a) * d, h = (1.2 + rnd() * 1.4) * s, lx = Math.cos(a) * 0.2, lz = Math.sin(a) * 0.2;
      P.add(new T.CylinderGeometry(0.022, 0.035, h, 8, 1, true).translate(0, h / 2, 0), mE, x, 0, z, { rx: lz * 0.3, rz: -lx * 0.3 });
      for (let k = 0; k < 6; k++) folha(P, T, mF, 0.7 * s, 1.5 * s, x + lx * 0.3, h, z + lz * 0.3, k / 6 * TAU + rnd() * 0.5, 1.0 + rnd() * 0.3, 1.1 / s, 0.12, 8);
    }
  }
  function vegFenix(P, ctx) {
    const { T, K, obj } = ctx, s = escalaAlt(obj, 6.5); semear(hashId(obj) + 5);
    const mF = matFolha(K, 'palma', fPalma, 256, 512), mT = K.textura('veg369-fenix', (g, w, h) => { g.fillStyle = '#6b5a45'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 12) for (let x = (y / 12 % 2) * 10; x < w; x += 20) { g.fillStyle = 'rgba(40,30,20,.6)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 10, y + 12); g.lineTo(x - 10, y + 12); g.fill(); } }, 128, 128, { roughness: 0.9 }); if (mT.map) mT.map.repeat.set(2, 10);
    const h = 5.2 * s; P.tubo([[0, 0, 0], [0.25 * s, h * 0.4, 0.1], [0.1 * s, h * 0.8, -0.1], [0.3 * s, h, 0]], 0.17, mT, { curvo: true, seg: 10 });
    for (let k = 0; k < 22; k++) { const ry = k / 22 * TAU * 1.7 + rnd() * 0.3, el = k < 8 ? 1.2 : 0.4 + rnd() * 0.6; folha(P, T, mF, 0.9 * s, 2.6 * s, 0.3 * s, h + 0.1, 0, ry, el, 0.7 / s, 0.15, 10); }
    P.esfera(0.26, 0.3 * s, h + 0.05, 0, K.planta(0x5b6a2e), { seg: 10, segV: 8 });
  }
  function vegReseda(P, ctx) {
    const { T, K, obj } = ctx, s = escalaAlt(obj, 5), dens = num(cfgVeg(obj).densidade, 1, 0.3, 3); semear(hashId(obj) + 6);
    const mT = K.textura('veg369-casca', texCasca('#b9ab98', ['rgba(140,125,105,.6)', 'rgba(215,205,190,.6)', 'rgba(120,110,95,.5)']), 128, 256, { roughness: 0.6 }), mC = matFolha(K, 'reseda', fMiuda(['#4f7f2f', '#3f6f27', '#6a9a3a', '#5a8a35']), 256, 256), mFl = matFolha(K, 'reseda-fl', fMiuda(['#d75aa0', '#e57ab8', '#c74890', '#4f7f2f']), 256, 256);
    const nt = Math.max(2, Math.round(4 * Math.min(1.5, dens)));
    for (let i = 0; i < nt; i++) { const a = i / nt * TAU + rnd() * 0.5, x1 = Math.cos(a) * 0.7 * s, z1 = Math.sin(a) * 0.7 * s, h = (3.6 + rnd() * 1.2) * s;
      P.tubo([[Math.cos(a) * 0.05, 0, Math.sin(a) * 0.05], [x1 * 0.3, h * 0.35, z1 * 0.3], [x1 * 0.7, h * 0.7, z1 * 0.7], [x1, h, z1]], 0.06 * Math.sqrt(s), mT, { curvo: true, seg: 8 });
      for (let k = 0; k < 7; k++) { const pt = k ? 1 : 0, t = pt ? 0.55 + rnd() * 0.45 : (rnd(), 1), cx = x1 * t + (rnd() - 0.5) * 0.9 * s * pt, cy = h * t + (pt ? rnd() * 0.8 : rnd() * 0 + 0.1) * s, cz = z1 * t + (rnd() - 0.5) * 0.9 * s * pt;   /* [378ª] o 1º tufo cobre a ponta do tronco (sobrava o toco acima das folhas) */
        cartaoCruzado(P, T, rnd() < 0.25 ? mFl : mC, 1.2 * s, 1.0 * s, cx, cy, cz, rnd() * TAU); }
    }
  }
  function vegTrapoeraba(P, ctx) {
    const { T, K, obj } = ctx, W = Math.max(0.3, +obj.largura || 2), D = Math.max(0.3, +obj.profundidade || 1.5), dens = num(cfgVeg(obj).densidade, 1, 0.3, 3); semear(hashId(obj) + 7);
    const mF = matFolha(K, 'trapo', fTrapoeraba, 256, 256);
    P.add(new T.PlaneGeometry(W, D).rotateX(-Math.PI / 2), mF, 0, 0.02, 0);
    const n = Math.min(400, Math.round(W * D * 22 * dens));
    for (let i = 0; i < n; i++) { const x = (rnd() - 0.5) * W, z = (rnd() - 0.5) * D, w = 0.22 + rnd() * 0.15; P.add(new T.PlaneGeometry(w, w), mF, x, 0.05 + rnd() * 0.12, z, { rx: -Math.PI / 2 + (rnd() - 0.5) * 0.9, ry: rnd() * TAU }); }
  }
  const VEG = {
    bananeira: { rotulo: 'Bananeira (touceira com pseudocaules, cacho e folhas rasgadas, ~4,2 m)', w: 2.8, d: 2.8, h: 4.2, build: vegBananeira },
    bambu: { rotulo: 'Bambu (touceira densa de colmos, ~7,5 m, folhas secas no chão)', w: 2.6, d: 2.0, h: 7.5, build: (P, c) => vegBambu(P, c, true) },
    bambuJardim: { rotulo: 'Bambu-de-jardim (bambuzinho na floreira, ~2,6 m)', w: 1.1, d: 0.9, h: 2.6, build: (P, c) => vegBambu(P, c, false) },
    alpinia: { rotulo: 'Alpínia / helicônia (folhas largas, ~1,8 m)', w: 1.2, d: 1.2, h: 1.9, build: vegAlpinia },
    areca: { rotulo: 'Palmeira-areca (touceira, ~3,2 m)', w: 2.6, d: 2.6, h: 3.4, build: vegAreca },
    fenix: { rotulo: 'Palmeira-fênix alta (tronco escamado, ~6,5 m)', w: 5.0, d: 5.0, h: 6.5, build: vegFenix },
    reseda: { rotulo: 'Resedá (tronco liso manchado, vários troncos, ~5 m)', w: 3.5, d: 3.5, h: 5.2, build: vegReseda },
    trapoeraba: { rotulo: 'Trapoeraba-roxa (forração, segue largura × profundidade)', w: 2.0, d: 1.5, h: 0.2, build: vegTrapoeraba },
  };

  /* ═════════════════════════ ⚡ PERFILADO DE TETO 38 × 38 ═════════════════════════ */
  const PF = 0.038;
  const padPf = () => ({ tirante: 0.25, tiranteCada: 1.5, lum: 0, lumAltura: 0.8, desvioAlt: 0.35, desvioComp: 0.5, desvioAng: 45, largura: 0.038 });
  const cfgPf = (o) => Object.assign(padPf(), (o && o.pf369) || {});
  function matPerf(K, larg) {
    return K.textura('pf369-' + Math.round(larg * 1000), (g, w, h) => { g.fillStyle = '#c8ccd0'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(0, 0, w, 4); for (let x = 8; x < w; x += 32) { g.fillStyle = '#2a2d30'; g.beginPath(); g.ellipse(x + 8, h / 2, 9, 3.2, 0, 0, TAU); g.fill(); } }, 128, 32, { roughness: 0.4, metalness: 0.75, alphaTest: 0 });
  }
  /** trecho reto do perfilado (U virado para baixo: topo + 2 abas com os rasgos) de a até b (no plano XZ), na altura y (topo) */
  function trecho(P, K, ax, ay, az, bx, by, bz, larg) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, L = Math.hypot(dx, dy, dz); if (L < 1e-4) return;
    const ry = Math.atan2(-dz, dx), rz = Math.atan2(dy, Math.hypot(dx, dz)), m = matPerf(K, larg), mx = (ax + bx) / 2, my = (ay + by) / 2, mz = (az + bz) / 2;
    P.sub(mx, my, mz, { ry }, (Q) => Q.sub(0, 0, 0, { rz }, (R) => {
      R.caixa(L, 0.0015, larg, 0, -0.00075, 0, m, { semArred: true });
      [-1, 1].forEach((sd) => R.caixa(L, PF, 0.0015, 0, -PF / 2, sd * (larg / 2), m, { semArred: true }));
      [-1, 1].forEach((sd) => R.caixa(L, 0.0015, 0.008, 0, -PF + 0.00075, sd * (larg / 2 - 0.004), m, { semArred: true }));   /* bordas viradas para dentro */
    }));
  }
  /** [374ª G] perfilado em U seguindo um caminho no plano XY (x ao longo, y = topo do perfil): topo, 2 abas e as bordas viradas para dentro,
   *  cada um como faixa entre duas paralelas do caminho (meia-esquadria nas dobras) extrudada em z */
  function perfilCaminho(P, K, pts, larg) {
    const T = P.T, m = matPerf(K, larg), n = pts.length, dir = [], nor = [];
    for (let i = 0; i < n - 1; i++) { const dx = pts[i + 1][0] - pts[i][0], dy = pts[i + 1][1] - pts[i][1], l = Math.hypot(dx, dy) || 1; dir.push([dx / l, dy / l]); nor.push([-dy / l, dx / l]); }   /* normal "para cima" (à esquerda de quem anda em +x) */
    const desloc = (d) => pts.map((p, i) => {
      if (i === 0) return [p[0] + nor[0][0] * d, p[1] + nor[0][1] * d]; if (i === n - 1) return [p[0] + nor[n - 2][0] * d, p[1] + nor[n - 2][1] * d];
      const a = nor[i - 1], b = nor[i], k = 1 + a[0] * b[0] + a[1] * b[1]; return [p[0] + (a[0] + b[0]) * d / k, p[1] + (a[1] + b[1]) * d / k];
    });
    const faixa = (d0, d1, z0, prof) => {
      const A = desloc(d0), B = desloc(d1).reverse(), sh = new T.Shape(); A.concat(B).forEach((q, i) => (i ? sh.lineTo(q[0], q[1]) : sh.moveTo(q[0], q[1])));
      P.add(new T.ExtrudeGeometry(sh, { depth: prof, bevelEnabled: false }), m, 0, 0, z0);
    };
    faixa(0, -0.0015, -larg / 2, larg);   /* topo */
    [-1, 1].forEach((sd) => { faixa(-0.0015, -PF, sd < 0 ? -larg / 2 : larg / 2 - 0.0015, 0.0015);   /* abas */
      faixa(-PF, -PF + 0.0015, sd < 0 ? -larg / 2 + 0.0015 : larg / 2 - 0.0095, 0.008); });   /* bordas viradas para dentro */
  }
  function tirantes(P, K, pts, y, c) {
    const lt = num(c.tirante, 0.25, 0, 3); if (lt <= 0.005) return; const mR = K.metal(0x9aa0a6, 0.35);
    pts.forEach(([x, z]) => { P.cil(0.0032, 0.0032, lt, x, y + lt / 2, z, mR, { seg: 6 }); P.caixa(0.05, 0.004, 0.05, x, y + lt - 0.002, z, mR); P.caixa(0.04, 0.003, PF + 0.006, x, y + 0.0015, z, mR); });
  }
  function luminaria(P, K, x, y, z, ry, compr) {
    const mC = K.pintado(0xf2f2f0), mL = K.emissor(0xfffdf4, 0.9), L = compr || 1.25;
    P.sub(x, y, z, { ry }, (Q) => {
      Q.caixa(L, 0.05, 0.16, 0, 0.025, 0, mC, { r: 0.006 });
      [-0.04, 0.04].forEach((dz) => { Q.cil(0.013, 0.013, L - 0.06, 0, -0.012, dz, mL, { seg: 10, rz: Math.PI / 2 }); [-1, 1].forEach((s) => Q.caixa(0.02, 0.03, 0.03, s * (L / 2 - 0.02), -0.008, dz, K.plastico(0xdddddd, 0.4))); });
      [-1, 1].forEach((s) => Q.caixa(L, 0.03, 0.004, 0, 0.0, s * 0.08, mC, { semArred: true }));   /* abas refletoras */
    });
  }
  function pendurarLums(P, K, c, ax, az, bx, bz, y) {
    const n = Math.max(0, Math.round(num(c.lum, 0, 0, 12))); if (!n) return; const h = num(c.lumAltura, 0.8, 0.05, 4), ry = Math.atan2(-(bz - az), bx - ax), mR = K.metal(0x2b2b2b, 0.5);
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; [-0.45, 0.45].forEach((d) => { const xx = x + Math.cos(ry) * d, zz = z - Math.sin(ry) * d; P.cil(0.0025, 0.0025, h, xx, y - PF - h / 2, zz, mR, { seg: 5 }); }); luminaria(P, K, x, y - PF - h - 0.05, z, ry); }
  }
  function pfBuild(tipo) {
    return function (P, ctx) {
      const { K, obj } = ctx, c = cfgPf(obj), L = Math.max(0.1, +obj.largura || 3), larg = num(c.largura, PF, 0.03, 0.3), y = (+obj.altura || 0.05) - 0.0001, cada = num(c.tiranteCada, 1.5, 0.3, 6);
      const tirReto = (ax, az, bx, bz) => { const l = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(l / cada)); const out = []; for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; out.push([ax + (bx - ax) * t, az + (bz - az) * t]); } return out; };
      if (tipo === 'reto') { trecho(P, K, -L / 2, y, 0, L / 2, y, 0, larg); tirantes(P, K, tirReto(-L / 2, 0, L / 2, 0), y, c); pendurarLums(P, K, c, -L / 2, 0, L / 2, 0, y); return; }
      if (tipo === 'cruzeta' || tipo === 'te') {
        const a = Math.max(0.2, L / 2), b = Math.max(0.2, (+obj.profundidade || L) / 2);
        trecho(P, K, -a, y, 0, a, y, 0, larg); trecho(P, K, 0, y, larg / 2, 0, y, b, larg); if (tipo === 'cruzeta') trecho(P, K, 0, y, -larg / 2, 0, y, -b, larg);
        P.caixa(larg * 2.2, 0.002, larg * 2.2, 0, y + 0.001, 0, K.metal(0xb8bdc2, 0.35), { semArred: true });   /* chapa de emenda */
        tirantes(P, K, [[0, 0]], y, c); return;
      }
      if (tipo === 'curva90' || tipo === 'curva45') {
        const ang = tipo === 'curva90' ? Math.PI / 2 : Math.PI / 4, R = Math.max(0.1, L / 2), n = tipo === 'curva90' ? 6 : 3; let px = -R, pz = 0;
        for (let i = 1; i <= n; i++) { const t = i / n * ang, qx = -R + R * Math.sin(t) * 1 + 0, qz = R - R * Math.cos(t); trecho(P, K, px, y, pz, qx, y, qz, larg); px = qx; pz = qz; }
        tirantes(P, K, [[-R + R * Math.sin(ang / 2), R - R * Math.cos(ang / 2)]], y, c); return;
      }
      if (tipo === 'desvio') {
        /* [374ª G] "deve ser possível fazer um desvio como seguir reto horizontalmente, depois, uma parte que desce em ângulo, depois, continua
           horizontal, depois, sobe em ângulo, depois, continua horizontalmente" — os pontos antigos (−L/2 + r e −dC/2 − r) caíam no MESMO x
           (L = dC + 4r), então as "rampas" saíam sempre na vertical. Agora: ângulo das rampas configurável (padrão 45°), o trecho de baixo com o
           comprimento pedido e as pontas retas com o que sobra; o perfil inteiro é uma peça só, com as dobras em meia-esquadria (sem frestas
           nem sobreposição nas quinas). */
        const dA = num(c.desvioAlt, 0.35, 0.02, 2), ang = num(c.desvioAng, 45, 10, 90) * Math.PI / 180, run = ang >= Math.PI / 2 - 1e-3 ? 0 : dA / Math.tan(ang);
        let dC = num(c.desvioComp, 0.5, 0.05, 5), topo = (L - dC - 2 * run) / 2; if (topo < 0.05) { topo = 0.05; dC = Math.max(0.05, L - 2 * topo - 2 * run); }
        const x1 = -L / 2 + topo, x2 = x1 + run, x3 = x2 + dC, x4 = x3 + run;
        perfilCaminho(P, K, [[-L / 2, y], [x1, y], [x2, y - dA], [x3, y - dA], [x4, y], [x4 + topo, y]], larg);
        tirantes(P, K, [[-L / 2 + topo / 2, 0], [x4 + topo / 2, 0]], y, c); pendurarLums(P, K, c, x2, 0, x3, 0, y - dA); return;
      }
    };
  }
  function pfCaixa(P, ctx) { const { K, obj } = ctx, y = (+obj.altura || 0.12); P.caixa(0.1, 0.1, 0.1, 0, y - 0.05 - PF, 0, K.metal(0xc3c8cd, 0.35), { r: 0.003 }); trecho(P, K, -0.5, y, 0, -0.05, y, 0, PF); trecho(P, K, 0.05, y, 0, 0.5, y, 0, PF); }
  function pfTomada(P, ctx) {
    const { K, obj } = ctx, H = Math.max(0.3, +obj.altura || 1.2), mE = K.plastico(0x161616, 0.5);
    P.cil(0.0125, 0.0125, H - 0.12, 0, H - (H - 0.12) / 2, 0, mE, { seg: 12 });
    P.caixa(0.06, 0.1, 0.045, 0, 0.05, 0, K.madeira(0x8a4b2a), { r: 0.004 });   /* caixa (como nas fotos) */
    P.caixa(0.058, 0.098, 0.003, 0, 0.05, 0.024, K.plastico(0xf2f2f0, 0.4), { r: 0.004 });
    P.cil(0.017, 0.017, 0.004, 0, 0.05, 0.026, K.plastico(0xe5e5e0, 0.4), { seg: 20, rx: Math.PI / 2 }); [-0.006, 0.006].forEach((dx) => P.cil(0.0025, 0.0025, 0.004, dx, 0.05, 0.028, K.plastico(0x222222, 0.6), { seg: 8, rx: Math.PI / 2 })); P.cil(0.0025, 0.0025, 0.004, 0, 0.042, 0.028, K.plastico(0x222222, 0.6), { seg: 8, rx: Math.PI / 2 });
    P.tubo([[0, H, 0], [0.05, H + 0.02, 0], [0.12, H, 0]], 0.003, K.plastico(0x1d4ed8, 0.5), { cabo: 1, curvo: true, seg: 6 });
  }
  function pfLum(P, ctx) { const { K, obj } = ctx, H = Math.max(0.1, +obj.altura || 0.9), mR = K.metal(0x2b2b2b, 0.5); [-0.45, 0.45].forEach((x) => P.cil(0.0025, 0.0025, H - 0.05, x, 0.05 + (H - 0.05) / 2, 0, mR, { seg: 5 })); luminaria(P, K, 0, 0.0, 0, 0); }
  const PERF = {
    reto: { rotulo: 'Perfilado perfurado 38 × 38 mm — reto (comprimento = largura do objeto), com tirantes', w: 3, d: 0.05, h: 0.3, build: pfBuild('reto') },
    cruzeta: { rotulo: 'Cruzeta (X) — junção de 4 perfilados', w: 1.0, d: 1.0, h: 0.3, build: pfBuild('cruzeta') },
    te: { rotulo: 'Tê — junção de 3 perfilados', w: 1.0, d: 0.5, h: 0.3, build: pfBuild('te') },
    curva90: { rotulo: 'Curva horizontal de 90°', w: 0.6, d: 0.35, h: 0.3, build: pfBuild('curva90') },
    curva45: { rotulo: 'Curva horizontal de 45°', w: 0.6, d: 0.15, h: 0.3, build: pfBuild('curva45') },
    desvio: { rotulo: 'Desvio de viga (reto, desce em rampa, passa por baixo, sobe em rampa, reto)', w: 1.8, d: 0.05, h: 0.65, build: pfBuild('desvio') },
    caixa: { rotulo: 'Caixa de passagem no perfilado (10 × 10 cm)', w: 1.0, d: 0.1, h: 0.2, build: pfCaixa },
    luminaria: { rotulo: 'Luminária pendente 2 × tubular de 1,20 m (pendurar sob o perfilado)', w: 1.25, d: 0.16, h: 0.9, build: pfLum },
    tomada: { rotulo: 'Tomada pendente (eletroduto preto + caixa com tomada)', w: 0.1, d: 0.06, h: 1.2, build: pfTomada },
  };

  /* ═════════════════════════ 🧻 GUARDANAPO ═════════════════════════ */
  function texGuard(K, cor) { return K.textura('gd369-' + cor, (g, w, h) => { g.fillStyle = cor; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,.06)'; for (let i = 0; i < w; i += 6) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); } g.strokeStyle = 'rgba(0,0,0,.08)'; g.strokeRect(6, 6, w - 12, h - 12); }, 128, 128, { roughness: 0.95, side: K.T.DoubleSide }); }
  function gdFolha(P, ctx, dob) {
    const { T, K, obj } = ctx, m = texGuard(K, (obj && obj.corGuardanapo) || '#fbfbf7'), e = 0.0002;
    if (dob === 'aberto') P.add(new T.PlaneGeometry(0.33, 0.33).rotateX(-Math.PI / 2), m, 0, e, 0);
    else if (dob === 'quatro') { for (let i = 0; i < 4; i++) P.add(new T.PlaneGeometry(0.165, 0.165).rotateX(-Math.PI / 2), m, 0, e + i * 0.0003, 0); }
    else if (dob === 'triangulo') { const s = new T.Shape(); s.moveTo(-0.165, -0.0825); s.lineTo(0.165, -0.0825); s.lineTo(0, 0.0825); s.closePath(); for (let i = 0; i < 4; i++) P.add(new T.ShapeGeometry(s).rotateX(-Math.PI / 2), m, 0, e + i * 0.0003, 0); }
    else if (dob === 'amassado') { const g = new T.IcosahedronGeometry(0.035, 2), p = g.attributes.position; semear(hashId(obj) + 9); const am = new Map(); for (let i = 0; i < p.count; i++) { const q = Math.round(p.getX(i) * 1e4) + ',' + Math.round(p.getY(i) * 1e4) + ',' + Math.round(p.getZ(i) * 1e4); let k = am.get(q); if (k == null) am.set(q, k = 0.72 + rnd() * 0.5); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.8, p.getZ(i) * k); } g.computeVertexNormals(); P.add(g, m, 0, 0.028, 0); }   /* [378ª] cada triângulo sorteava os seus vértices e o papel se desmanchava em cacos: o amassado é por ponto, a folha continua inteira */
  }
  function gdPacote(P, ctx) { const { K } = ctx; P.caixa(0.165, 0.06, 0.165, 0, 0.03, 0, texGuard(K, '#fbfbf7'), { r: 0.004 }); P.caixa(0.168, 0.062, 0.168, 0, 0.031, 0, K.vidro(0xf0f6ff, 0.18), { r: 0.006 }); P.add(new K.T.PlaneGeometry(0.1, 0.04), K.textura('gd369-rot', (g, w, h) => { g.fillStyle = '#2563eb'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 20px Arial'; g.fillText('Guardanapos', 6, 28); g.font = '13px Arial'; g.fillText('50 folhas · 33 × 33 cm', 6, 52); }, 180, 72), 0, 0.03, 0.0846); }
  function gdPorta(P, ctx) {
    const { K } = ctx, mA = K.metal(0xd7dbe0, 0.25), m = texGuard(K, '#fbfbf7');
    P.caixa(0.18, 0.012, 0.1, 0, 0.006, 0, mA, { r: 0.004 });
    [-1, 1].forEach((s) => { P.caixa(0.004, 0.12, 0.08, s * 0.085, 0.072, 0, mA, { r: 0.002 }); });
    for (let i = 0; i < 30; i++) P.caixa(0.165, 0.0012, 0.0825, 0, 0.014 + i * 0.0026, 0, m, { semArred: true });   /* pilha dobrada */
    P.caixa(0.15, 0.006, 0.07, 0, 0.014 + 30 * 0.0026 + 0.004, 0, mA, { r: 0.002 });   /* peso */
  }
  function gdPano(P, ctx) { const { K, obj } = ctx, m = K.tecido((obj && obj.corGuardanapo) || '#b91c1c'); P.caixa(0.2, 0.012, 0.14, 0, 0.006, 0, m, { r: 0.004 }); P.toro(0.025, 0.006, 0, 0.014, 0, K.madeira(0x9a6a3a), { seg: 18, segT: 8, rx: Math.PI / 2, sz: 1 }); }
  const GUARD = {
    quatro: { rotulo: 'Guardanapo de papel dobrado em 4 (16,5 × 16,5 cm)', w: 0.165, d: 0.165, h: 0.002, build: (P, c) => gdFolha(P, c, 'quatro') },
    aberto: { rotulo: 'Guardanapo de papel aberto (33 × 33 cm)', w: 0.33, d: 0.33, h: 0.001, build: (P, c) => gdFolha(P, c, 'aberto') },
    triangulo: { rotulo: 'Guardanapo dobrado em triângulo', w: 0.33, d: 0.165, h: 0.002, build: (P, c) => gdFolha(P, c, 'triangulo') },
    amassado: { rotulo: 'Guardanapo amassado (usado)', w: 0.07, d: 0.07, h: 0.055, build: (P, c) => gdFolha(P, c, 'amassado') },
    pacote: { rotulo: 'Pacote de guardanapos (50 folhas)', w: 0.17, d: 0.17, h: 0.062, build: gdPacote },
    porta: { rotulo: 'Porta-guardanapo de inox com a pilha', w: 0.18, d: 0.1, h: 0.13, build: gdPorta },
    pano: { rotulo: 'Guardanapo de pano dobrado com argola', w: 0.2, d: 0.14, h: 0.03, build: gdPano },
  };

  /* ═════════════════════════ propriedades (campos simples) ═════════════════════════ */
  function campos(pref, titulo, lista, c, extra) {
    return '<div class="map-panel-section" id="' + pref + '369"><div class="map-panel-section-title">' + titulo + '</div>' + lista.map(([k, rot, tp, op]) => {
      if (tp === 'bool') return '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-' + pref + '="' + k + '"' + (c[k] ? ' checked' : '') + '> ' + rot + '</label>';
      if (tp === 'sel') return '<label class="map-panel-field"><span>' + rot + '</span><select data-' + pref + '="' + k + '">' + op.map(([v, t]) => '<option value="' + v + '"' + (String(c[k]) === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label>';
      return '<label class="map-panel-field"><span>' + rot + '</span><input type="number" step="any" data-' + pref + '="' + k + '" value="' + c[k] + '"></label>';
    }).join('') + (extra || '') + '</div>';
  }
  function ligar(pn, pref, chave, o, ctx, salvar) {
    pn.querySelectorAll('[data-' + pref + ']').forEach((el) => el.addEventListener('change', () => {
      const k = el.dataset[pref], cur = Object.assign({}, o[chave] || {}); cur[k] = el.type === 'checkbox' ? el.checked : (el.tagName === 'SELECT' ? el.value : +String(el.value).replace(',', '.'));
      o[chave] = cur; try { if (typeof salvar === 'function') salvar(); else if (ctx && ctx.salvar) ctx.salvar(); } catch (e) { /* ignora */ }
    }));
  }
  const CAMPOS_BEB = [['interior', 'Interior à mostra (corpo transparente: reservatório, serpentina de gelar, compressor, filtro)', 'bool'], ['mangueiras', 'Registro na parede, mangueira de entrada, dreno até o ralo e cabo', 'bool'], ['copo', 'Copo debaixo da bica (enche com a água; E no copo = beber)', 'bool'], ['registroAlt', 'Altura do registro (m)'], ['ralo', 'Distância do ralo do chão (m)']];
  const CAMPOS_VEG = [['altura', 'Altura (m; 0 = a do modelo)'], ['densidade', 'Densidade (0,3 a 3)']];
  const CAMPOS_PF = [['tirante', 'Tirante até a laje (m; 0 = sem)'], ['tiranteCada', 'Um tirante a cada (m)'], ['lum', 'Luminárias penduradas (quantidade)'], ['lumAltura', 'Luminária abaixo do perfilado (m)'], ['desvioAlt', 'Desvio: altura (m)'], ['desvioComp', 'Desvio: comprimento por baixo (m)'], ['desvioAng', 'Desvio: ângulo das rampas (°; 90 = degrau reto)'], ['largura', 'Largura do perfil (m; 0,038 = perfilado; maior = eletrocalha)']];

  /* ═════════════════════════ registro ═════════════════════════ */
  function registrar(n) {
    const CC = window.CatalogoCasa, OD = window.ObjDet; if (!CC || !CC.reg || !OD) { if (n < 200) setTimeout(() => registrar(n + 1), 250); return; } if (OD.REG.bebedouro369) return;
    CC.reg('bebedouro369', { rotulo: 'Bebedouro (coluna de inox, garrafão, de parede, purificador, industrial)', icone: '🚰', cat: 'copa', semEmpilhar: true, modelos: BEB,
      painelExtra: (o) => campos('bb', '🚰 Bebedouro', CAMPOS_BEB, cfgBeb(o)), wireExtra: (pn, o, ctx, s) => ligar(pn, 'bb', 'beb369', o, ctx, s) });
    CC.reg('vegetacao369', { rotulo: 'Vegetação (bananeira, bambu, alpínia, palmeiras, resedá, trapoeraba)', icone: '🌿', cat: 'externa', semEmpilhar: true, modelos: VEG,
      painelExtra: (o) => campos('vg', '🌿 Vegetação', CAMPOS_VEG, cfgVeg(o), '<div style="font-size:11px;opacity:.75">O bambu e a trapoeraba ocupam a largura × profundidade do objeto.</div>'), wireExtra: (pn, o, ctx, s) => ligar(pn, 'vg', 'veg369', o, ctx, s) });
    CC.reg('perfilado369', { rotulo: 'Perfilado de teto 38 × 38 (reto, cruzeta, tê, curvas, desvio de viga, luminária, tomada pendente)', icone: '⚡', cat: 'eletrica', semEmpilhar: true, modelos: PERF,
      painelExtra: (o) => campos('pf', '⚡ Perfilado de teto', CAMPOS_PF, cfgPf(o), '<div style="font-size:11px;opacity:.75">Coloque o objeto com a Elevação na altura do perfilado (o topo encosta nos tirantes). O comprimento do reto e do desvio é a largura do objeto.</div>'), wireExtra: (pn, o, ctx, s) => ligar(pn, 'pf', 'pf369', o, ctx, s) });
    CC.reg('guardanapo369', { rotulo: 'Guardanapo (papel, pacote, porta-guardanapo, de pano)', icone: '🧻', cat: 'copa', modelos: GUARD });
  }
  registrar(0);
  window.Objetos369 = { matPalma: (K) => matFolha(K, 'palma', fPalma, 256, 512), BEB, VEG, PERF, GUARD, folha, bicaBeb, mangueiras, aguaNoCopo, comFuro, retArred };
})();
