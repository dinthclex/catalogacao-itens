/* js/objetos/casas-madeira-366.js — [366ª, lote 8] CASAS DETALHADAS: CHALÉ DE MADEIRA E CASA TÉRREA COM GARAGEM E JARDIM (window.CasasMadeira366)
 *
 * Pedido: "Faça paredes com tiras de madeira (uma parede com a textura de tiras de madeira), porta, janelas detalhadas, porão, sótão, estrutura
 * de madeira do telhado (tesoura, vigas, caibros, ripas, espigão, frechal, testeira), telhado. Cômodos (cozinha, banheiro, área de serviço),
 * móveis (pia, cama, vasos de plantas, máquina de lavar, roupeiro, varal, cesto de roupa, tapete, armários (de cozinha e de utensílios)). Deve
 * ser como um chalé [...] o 2º andar [...] já se pode ver as estruturas de sustentação do telhado, que devem ficar à mostra por dentro.
 * Lâmpadas incandescentes iluminando essa parte, com interruptores. Tomadas elétricas espalhadas pela casa. A escada deve ser de madeira e ir
 * costeando uma parede, logo após a porta de entrada da casa. [...] Além da casa que foi descrita, faça outros modelos tão detalhados quanto,
 * podendo ter garagem com controle, tudo que se tem em uma casa, jardim também."
 *
 * Tipo 'casa-madeira366' (categoria Construções), modelos:
 *  • chale — chalé de madeira da serra (7,2 × 9,0 m de corpo): PORÃO de pedra com pé-direito de 2,25 m (porta nos fundos, basculantes,
 *    pilares e viga central sob o barroteamento do assoalho), VARANDA na frente com guarda-corpo, escada externa lateral e alpendre;
 *    TÉRREO com paredes de tábuas horizontais (fora e dentro), sala, cozinha (pia com armários, aéreos, fogão, geladeira, mesa,
 *    paneleiro), banheiro (vaso, pia com gabinete e espelho, box com chuveiro, azulejos) e área de serviço (máquina de lavar, tanque, varal
 *    de teto, cesto de roupa, armário de utensílios); a ESCADA de madeira sobe costeando a parede esquerda logo depois da porta de entrada;
 *    SÓTÃO aberto sob o telhado com a estrutura à mostra — tesouras de linha alta (empenas, linha alta, pendural, escoras), terças,
 *    cumeeira, caibros, ripas, frechal sobre as paredes, testeiras e, nas duas pontas, a TACANIÇA (meia-água) com os ESPIGÕES —; cama de
 *    casal, criados-mudos, roupeiro (portas abrem), cesto, tapete, vasos; telhas francesas por cima.
 *  • terrea — casa térrea de madeira (tábua e mata-junta) com telhado de 4 águas (espigões), GARAGEM com portão basculante que abre pelo
 *    CONTROLE remoto (E no controle pendurado ao lado da porta, no portão ou o botão do painel), sala, cozinha, banheiro, quarto,
 *    área de serviço e JARDIM (grama, canteiros com flores, caminho de pedras, árvore, cerca, portão, caixa de correio).
 * Elétrica: lâmpadas incandescentes (bulbo que acende + luz de verdade, uma por circuito) com INTERRUPTORES (E no interruptor; o sótão tem
 * interruptor paralelo em cima e embaixo da escada) e TOMADAS padrão brasileiro (3 pinos) espalhadas, com eletroduto aparente.
 * Portas: abrem/fecham com E (partes móveis do ObjDet). Andar por dentro: colisão global pela malha (pisos, degraus, paredes).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.CasasMadeira366) return;
  const TAU = Math.PI * 2, R2 = Math.SQRT2, A = Math.SQRT1_2;

  /* ═════════════ materiais (texturas desenhadas em canvas, em metros) ═════════════ */
  const ruido = (g, w, h, n, cores, sz) => { for (let i = 0; i < n; i++) { g.fillStyle = cores[i % cores.length]; g.fillRect(Math.random() * w, Math.random() * h, sz || 1, sz || 1); } };
  function veios(g, x, y, w, h, cor, n) { g.strokeStyle = cor; g.lineWidth = 0.6; for (let i = 0; i < n; i++) { const yy = y + Math.random() * h; g.beginPath(); g.moveTo(x, yy); for (let k = 1; k <= 6; k++) g.lineTo(x + (w * k) / 6, yy + (Math.random() - 0.5) * h * 0.25); g.stroke(); } }
  /** tábuas horizontais (4 por desenho), com sombra no encaixe macho-fêmea */
  const desTabuas = (base, esc, cl) => (g, w, h) => {
    const n = 4, bh = h / n; for (let i = 0; i < n; i++) { const y = i * bh, t = (i * 37) % 7; g.fillStyle = base[t % base.length]; g.fillRect(0, y, w, bh); veios(g, 0, y + 2, w, bh - 4, cl, 5);
      const gr = g.createLinearGradient(0, y, 0, y + bh); gr.addColorStop(0, 'rgba(255,255,255,.10)'); gr.addColorStop(0.75, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.28)'); g.fillStyle = gr; g.fillRect(0, y, w, bh);
      g.fillStyle = esc; g.fillRect(0, y + bh - 2, w, 2); if (i % 2) g.fillRect(w * 0.62, y, 1.5, bh); else g.fillRect(w * 0.18, y, 1.5, bh); }
  };
  /** tábua e mata-junta (vertical) */
  const desMataJunta = (base, mj) => (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); veios(g, 0, 0, w, h, 'rgba(0,0,0,.06)', 10); for (let i = 0; i < 4; i++) { const x = (i + 0.5) * w / 4; g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x - 6, 0, 1.5, h); g.fillRect(x + 5, 0, 1.5, h); g.fillStyle = mj; g.fillRect(x - 5, 0, 10, h); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x - 5, 0, 2, h); } };
  const desAssoalho = (g, w, h) => { const n = 8, bw = w / n; for (let i = 0; i < n; i++) { const x = i * bw; g.fillStyle = ['#9a6a3e', '#a8744a', '#8f5f37', '#a26e42'][i % 4]; g.fillRect(x, 0, bw, h); veios(g, x, 0, bw, h, 'rgba(60,30,10,.18)', 0); g.strokeStyle = 'rgba(70,40,15,.25)'; g.lineWidth = 0.6; for (let k = 0; k < 4; k++) { g.beginPath(); const xx = x + 2 + Math.random() * (bw - 4); g.moveTo(xx, 0); g.lineTo(xx + (Math.random() - 0.5) * 3, h); g.stroke(); } g.fillStyle = 'rgba(40,20,5,.55)'; g.fillRect(x, 0, 1.2, h); g.fillRect(x, ((i * 53) % 100) / 100 * h, bw, 1.2); } };
  const desPedra = (g, w, h) => { g.fillStyle = '#6b6760'; g.fillRect(0, 0, w, h); let y = 0; while (y < h) { const rh = 14 + Math.random() * 14; let x = -Math.random() * 20; while (x < w) { const rw = 18 + Math.random() * 26, c = 95 + Math.random() * 60 | 0; g.fillStyle = 'rgb(' + c + ',' + (c - 4) + ',' + (c - 12) + ')'; g.beginPath(); g.ellipse(x + rw / 2, y + rh / 2, rw / 2 - 1.5, rh / 2 - 1.5, (Math.random() - 0.5) * 0.3, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.ellipse(x + rw / 2 - 2, y + rh / 2 - 2, rw / 3, rh / 4, 0, 0, TAU); g.fill(); x += rw; } y += rh; } ruido(g, w, h, 900, ['rgba(0,0,0,.15)', 'rgba(255,255,255,.08)']); };
  const desAzulejo = (cor, rej) => (g, w, h) => { g.fillStyle = rej; g.fillRect(0, 0, w, h); const n = 4, s = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = cor; g.fillRect(i * s + 1, j * s + 1, s - 2, s - 2); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(i * s + 2, j * s + 2, s * 0.5, 2); } };
  const desGrama = (g, w, h) => { g.fillStyle = '#4a7f2e'; g.fillRect(0, 0, w, h); ruido(g, w, h, 5000, ['#5b9437', '#3d6d26', '#6aa544', '#557f2c', '#2f5a1f'], 1.4); };
  const desCaminho = (g, w, h) => { g.fillStyle = '#7d7464'; g.fillRect(0, 0, w, h); for (let i = 0; i < 9; i++) { const x = (i % 3) * w / 3 + 6 + Math.random() * 10, y = Math.floor(i / 3) * h / 3 + 6 + Math.random() * 10, c = 150 + Math.random() * 40 | 0; g.fillStyle = 'rgb(' + c + ',' + (c - 6) + ',' + (c - 18) + ')'; g.beginPath(); g.ellipse(x + 12, y + 12, 15, 12, Math.random(), 0, TAU); g.fill(); } };
  const desTerra = (g, w, h) => { g.fillStyle = '#5a3d26'; g.fillRect(0, 0, w, h); ruido(g, w, h, 2500, ['#6b4a30', '#4a3020', '#7a5636'], 1.5); };
  const desConcreto = (g, w, h) => { g.fillStyle = '#9b9891'; g.fillRect(0, 0, w, h); ruido(g, w, h, 2500, ['#a7a49d', '#8d8a83', '#b1aea6'], 1.3); };
  /** telha francesa (Marselha): fiadas de ~33 cm, telhas de ~21 cm com dois canais */
  function texTelha(T, cor) {
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 256; const g = cv.getContext('2d'), base = cor || [170, 82, 52];
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
      const x0 = c * 128, y0 = r * 128, k = (r * 2 + c) * 9 - 10, cc = (v) => Math.max(0, Math.min(255, v + k));
      const gr = g.createLinearGradient(0, y0, 0, y0 + 128); gr.addColorStop(0, 'rgb(' + cc(base[0] + 25) + ',' + cc(base[1] + 15) + ',' + cc(base[2] + 10) + ')'); gr.addColorStop(0.85, 'rgb(' + cc(base[0]) + ',' + cc(base[1]) + ',' + cc(base[2]) + ')'); gr.addColorStop(1, 'rgb(' + cc(base[0] - 70) + ',' + cc(base[1] - 40) + ',' + cc(base[2] - 30) + ')');
      g.fillStyle = gr; g.fillRect(x0, y0, 128, 128);
      [0.3, 0.7].forEach((f) => { const xc = x0 + 128 * f, gg = g.createLinearGradient(xc - 16, 0, xc + 16, 0); gg.addColorStop(0, 'rgba(0,0,0,.28)'); gg.addColorStop(0.5, 'rgba(255,230,200,.12)'); gg.addColorStop(1, 'rgba(0,0,0,.05)'); g.fillStyle = gg; g.fillRect(xc - 16, y0 + 4, 32, 118); });
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x0, y0 + 122, 128, 6); g.fillRect(x0 + 126, y0, 2, 128);
    }
    ruido(g, 256, 256, 1500, ['rgba(0,0,0,.08)', 'rgba(255,255,255,.06)', 'rgba(60,70,40,.08)']);
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1 / 0.42, 1 / 0.66); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  function mats(c) {
    const { K, T, engine } = c, C = engine && engine._odMats; const k = 'cm366' + (c.wf ? 'wf' : ''); if (C && C.has(k)) return C.get(k);
    const TM = (ch, fn, tu, tv, ex, px) => (window.ObjDet && ObjDet.texMetro && !c.wf ? ObjDet.texMetro(c, 'cm366' + ch, fn, tu, tv, ex, px) : K.madeira(0x9a6a3e));
    const M = {
      tabuas: TM('tab', desTabuas(['#a8703f', '#9c653a', '#b27a46', '#a06b3c'], 'rgba(40,20,5,.7)', 'rgba(70,35,10,.25)'), 1.6, 0.6, { roughness: 0.7 }, 256),
      tabuasInt: TM('tabi', desTabuas(['#d2a46c', '#c99a62', '#d8ad78', '#cfa068'], 'rgba(90,55,25,.55)', 'rgba(120,70,30,.18)'), 1.6, 0.6, { roughness: 0.6 }, 256),
      mataJunta: TM('mj', desMataJunta('#e9e4d6', '#f4f1e8'), 1.2, 1.2, { roughness: 0.75 }, 256),
      mataJuntaInt: TM('mji', desMataJunta('#f1ead9', '#f6f1e4'), 1.2, 1.2, { roughness: 0.8 }, 256),
      assoalho: TM('ass', desAssoalho, 1.2, 1.2, { roughness: 0.55 }, 256),
      pedra: TM('ped', desPedra, 1.0, 1.0, { roughness: 0.95 }, 256),
      azulejo: TM('azu', desAzulejo('#eef3f5', '#bfc8cc'), 0.6, 0.6, { roughness: 0.25 }),
      azulejoAzul: TM('azb', desAzulejo('#cfe3ee', '#a9bcc6'), 0.6, 0.6, { roughness: 0.25 }),
      piso: TM('pis', desAzulejo('#c8c0b0', '#8d877c'), 1.2, 1.2, { roughness: 0.4 }),
      grama: TM('gra', desGrama, 1.0, 1.0, { roughness: 1 }, 256),
      caminho: TM('cam', desCaminho, 0.9, 0.9, { roughness: 0.95 }),
      terra: TM('ter', desTerra, 0.8, 0.8, { roughness: 1 }),
      concreto: TM('con', desConcreto, 1.0, 1.0, { roughness: 0.9 }),
      madeira: K.madeira(0x8a5a33), madeiraClara: K.madeira(0xc4935c), madeiraEscura: K.madeira(0x5a3a22), viga: K.madeira(0x9b6b3d),
      branco: K.plastico(0xf4f4f0, 0.5), creme: K.plastico(0xece4d2, 0.6), inox: K.metal(0xc9ced3, 0.25), cromo: K.metal(0xe5e7ea, 0.1), ferro: K.metal(0x3a3d42, 0.5), preto: K.plastico(0x1d1f22, 0.5),
      granito: K.plastico(0x2b2b2e, 0.25), vidro: K.vidro(0xcfe6ee, 0.28), espelho: K.metal(0xdfe7ec, 0.02), porcelana: K.plastico(0xfbfbf8, 0.15),
      tecidoCama: K.tecido(0x8fa9c9), tecidoSofa: K.tecido(0x6b7a5a), tapete: K.tecido(0xa44b38), tapete2: K.tecido(0x3e5c76), colchao: K.tecido(0xefe9de),
      vaso: K.plastico(0xb35a35, 0.7), folha: K.plastico(0x2f7d32, 0.8), folha2: K.plastico(0x4c9a2a, 0.8), terraVaso: K.plastico(0x3b2a1c, 1),
      tomada: K.plastico(0xf7f7f5, 0.35), eletroduto: K.plastico(0xe8e8e4, 0.5), fio: K.plastico(0x1d1f22, 0.6), bocal: K.plastico(0x2c2c2c, 0.6),
      vermelho: K.plastico(0xb91c1c, 0.5), amarelo: K.plastico(0xeab308, 0.5), azul: K.plastico(0x2563eb, 0.5), portao: K.pintado(0xdedbd2),
    };
    const tel = (nome, cor) => { const m = new T.MeshStandardMaterial({ map: c.wf ? null : texTelha(T, cor), color: c.wf ? 0xb05a38 : 0xffffff, roughness: 0.85, side: T.DoubleSide }); m.userData.odCompartilhado = true; m.userData.manterTextura = true; return m; };
    M.telha = tel('telha'); M.telhaEsc = tel('telhaEsc', [128, 62, 44]);
    if (C) C.set(k, M); return M;
  }
  /** bulbo incandescente: um material por circuito (o interruptor muda só o brilho, sem refazer o objeto) */
  function matBulbo(c, circ, ligado) { const m = new c.T.MeshStandardMaterial({ color: 0xfff3d6, emissive: 0xffb54a, emissiveIntensity: ligado ? 2.2 : 0, roughness: 0.2, transparent: true, opacity: 0.92 }); m.userData.circ366 = circ; m.userData.odLampada = true; m.userData.manterPBR = true; return m; }

  /* ═════════════ geometria: barras, placas em planos, paredes com vãos ═════════════ */
  const V = (T, x, y, z) => new T.Vector3(x, y, z);
  /** barra retangular de a até b (larg × alt na seção; "alt" fica no plano de dir e cima) */
  function barra(Q, T, a, b, larg, alt, mat, cima) {
    const pa = V(T, a[0], a[1], a[2]), pb = V(T, b[0], b[1], b[2]), d = pb.clone().sub(pa), L = d.length(); if (L < 1e-4) return; d.normalize();
    let up = cima ? V(T, cima[0], cima[1], cima[2]) : V(T, 0, 1, 0); if (Math.abs(up.dot(d)) > 0.98) up = V(T, 1, 0, 0);
    const lado = d.clone().cross(up).normalize(), u = lado.clone().cross(d).normalize();
    const geo = new T.BoxGeometry(L, alt, larg); const m = new T.Matrix4().makeBasis(d, u, lado); m.setPosition(pa.clone().add(pb).multiplyScalar(0.5)); geo.applyMatrix4(m); Q.add(geo, mat, 0, 0, 0, {});
  }
  function cilEntre(Q, T, a, b, r, mat, seg) {
    const pa = V(T, a[0], a[1], a[2]), pb = V(T, b[0], b[1], b[2]), d = pb.clone().sub(pa), L = d.length(); if (L < 1e-4) return;
    const geo = new T.CylinderGeometry(r, r, L, seg || 8); const q = new T.Quaternion().setFromUnitVectors(V(T, 0, 1, 0), d.normalize()); geo.applyQuaternion(q); const c = pa.add(pb).multiplyScalar(0.5); geo.translate(c.x, c.y, c.z); Q.add(geo, mat, 0, 0, 0, {});
  }
  /** placa num plano: polígono 3D (coplanar), espessura para dentro (−n); e1 = direção da "horizontal" da textura (UV em metros) */
  function placa(Q, T, pts, n, e1, esp, mat, uvEsc) {
    const N = V(T, n[0], n[1], n[2]).normalize(), E1 = V(T, e1[0], e1[1], e1[2]).normalize(), E2 = N.clone().cross(E1).normalize(), O = V(T, pts[0][0], pts[0][1], pts[0][2]);
    const sh = new T.Shape(pts.map((p) => { const v = V(T, p[0], p[1], p[2]).sub(O); return new T.Vector2(v.dot(E1), v.dot(E2)); }));
    const geo = new T.ExtrudeGeometry(sh, { depth: esp, bevelEnabled: false, curveSegments: 1 }); geo.translate(0, 0, -esp);
    if (uvEsc) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * uvEsc, uv.getY(i) * uvEsc); }
    const m = new T.Matrix4().makeBasis(E1, E2, N); m.setPosition(O); geo.applyMatrix4(m); Q.add(geo, mat, 0, 0, 0, {});
  }
  /** parede reta com vãos: eixo 'x' (z constante) ou 'z' (x constante); furos = [[a0, a1, y0, y1], …] na coordenada do eixo */
  function parede(Q, mat, ax, cst, a0, a1, y0, y1, e, furos) {
    const F = (furos || []).slice().sort((p, q) => p[0] - q[0]); const bx = (b0, b1, yy0, yy1) => { if (b1 - b0 < 1e-3 || yy1 - yy0 < 1e-3) return; const L = b1 - b0, h = yy1 - yy0, m = (b0 + b1) / 2, ym = (yy0 + yy1) / 2; if (ax === 'x') Q.caixa(L, h, e, m, ym, cst, mat); else Q.caixa(e, h, L, cst, ym, m, mat); };
    let p = a0; F.forEach(([f0, f1, fy0, fy1]) => { bx(p, f0, y0, y1); bx(f0, f1, y0, fy0); bx(f0, f1, fy1, y1); p = f1; }); bx(p, a1, y0, y1);
  }
  /** parede de oitão (pentágono/trapézio) no plano x-y, em z = zc, com vãos retangulares */
  function oitao(Q, T, mat, pts, zc, e, furos) {
    const sh = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y))); (furos || []).forEach(([x0, x1, y0, y1]) => { const h = new T.Path(); h.moveTo(x0, y0); h.lineTo(x0, y1); h.lineTo(x1, y1); h.lineTo(x1, y0); h.lineTo(x0, y0); sh.holes.push(h); });
    Q.extrudar(sh, e, 0, 0, zc, mat, {});
  }

  /* ═════════════ esquadrias ═════════════ */
  /** janela de abrir com 2 folhas de vidro (pinázios), batente, peitoril e venezianas de madeira abertas junto à parede.
   *  plano 'x' (parede em z = cst, normal fora = s) ou 'z' (parede em x = cst). a = centro no eixo; y0 = peitoril; w × h */
  function janela(Q, T, M, ax, cst, s, a, y0, w, h, e, opc) {
    opc = opc || {}; const cor = opc.cor || M.madeiraEscura, P = (u, y, d) => (ax === 'x' ? [a + u, y, cst + s * d] : [cst + s * d, y, a + u]);
    const bx = (wu, hh, dd, u, y, d, mat) => { const p = P(u, y, d); if (ax === 'x') Q.caixa(wu, hh, dd, p[0], p[1], p[2], mat); else Q.caixa(dd, hh, wu, p[0], p[1], p[2], mat); };
    const bt = 0.06; bx(w + 2 * bt, bt, e + 0.02, 0, y0 + h + bt / 2, 0, cor); bx(bt, h, e + 0.02, -w / 2 - bt / 2, y0 + h / 2, 0, cor); bx(bt, h, e + 0.02, w / 2 + bt / 2, y0 + h / 2, 0, cor);   /* batente */
    bx(w + 0.16, 0.035, e + 0.12, 0, y0 - 0.0175, 0.05, M.madeira);                                                            /* peitoril (pingadeira para fora) */
    const fw = w / 2, d = -e * 0.1; [-1, 1].forEach((k) => { const uc = k * fw / 2; const fr = 0.05;
      /* [369ª lote 9] "Todas as janelas devem ter a interação de poder abri-las": cada folha é uma parte móvel (E abre/fecha), com a
         dobradiça no batente de fora da folha, abrindo para dentro da casa; a chave sai da posição da janela (fica a mesma ao refazer). */
      const H = P(k * fw, 0, d), chave = 'jan:' + ax + ':' + (+cst).toFixed(2) + ':' + (+a).toFixed(2) + ':' + (+y0).toFixed(2) + ':' + (k > 0 ? 'd' : 'e');
      const ang = (ax === 'x' ? -s * k : s * k) * 1.45;
      Q.sub(H[0], H[1], H[2], { movel: { chave, tipo: 'porta', eixo: 'y', angulo: ang, rotulos: ['abrir a janela', 'fechar a janela'] } }, (F) => {
        const bxF = (wu, hh, dd, u, y, dz, mat) => { const p = P(u, y, dz); if (ax === 'x') F.caixa(wu, hh, dd, p[0] - H[0], p[1] - H[1], p[2] - H[2], mat); else F.caixa(dd, hh, wu, p[0] - H[0], p[1] - H[1], p[2] - H[2], mat); };
        bxF(fw, fr, 0.045, uc, y0 + fr / 2, d, cor); bxF(fw, fr, 0.045, uc, y0 + h - fr / 2, d, cor); bxF(fr, h, 0.045, uc - k * (fw / 2 - fr / 2), y0 + h / 2, d, cor); bxF(fr, h, 0.045, uc + k * (fw / 2 - fr / 2), y0 + h / 2, d, cor);
        bxF(fw - 2 * fr, h - 2 * fr, 0.006, uc, y0 + h / 2, d, M.vidro);                                                                /* vidro */
        const np = opc.pinazios == null ? 2 : opc.pinazios; for (let i = 1; i <= np; i++) bxF(fw - 2 * fr, 0.022, 0.03, uc, y0 + fr + (h - 2 * fr) * i / (np + 1), d, cor); bxF(0.022, h - 2 * fr, 0.03, uc, y0 + h / 2, d, cor);
        bxF(0.015, 0.1, 0.03, uc - k * (fw / 2 - fr - 0.02), y0 + h / 2, d - s * 0.035, M.cromo || cor);   /* fecho */
      });
      if (opc.semVeneziana) return;
      /* [374ª G] "as folhas azuis das janelas devem poder ser abertas e fechadas" — a veneziana era desenhada fixa, aberta contra a parede. Agora
         cada folha é uma parte móvel (E ou duplo clique), com a dobradiça no batente de fora do vão: aberta (padrão, como antes da 374ª) fica
         encostada na parede ao lado; fechada, gira 180° por fora e cobre a metade do vão dela. */
      const cv = opc.corVen || M.madeira, dv = e / 2 + 0.03, Hv = P(k * (w / 2 + bt), y0, dv), chV = 'ven:' + ax + ':' + (+cst).toFixed(2) + ':' + (+a).toFixed(2) + ':' + (+y0).toFixed(2) + ':' + (k > 0 ? 'd' : 'e');
      const angV = (ax === 'x' ? s * k : -s * k) * Math.PI;
      Q.sub(Hv[0], Hv[1], Hv[2], { movel: { chave: chV, tipo: 'porta', eixo: 'y', angulo: angV, legado: true, rotulos: ['fechar a veneziana', 'abrir a veneziana'] } }, (F) => {
        /* desenhada FECHADA (cobrindo a metade do vão): o centro da folha fica a fw/2 da dobradiça, para dentro do vão */
        const uc = k * (w / 2 + bt) - k * (fw / 2 + 0.01);
        const bxV = (wu, hh, dd, u, y, dz, mat) => { const p = P(u, y, dz); if (ax === 'x') F.caixa(wu, hh, dd, p[0] - Hv[0], p[1] - Hv[1], p[2] - Hv[2], mat); else F.caixa(dd, hh, wu, p[0] - Hv[0], p[1] - Hv[1], p[2] - Hv[2], mat); };
        bxV(fw, 0.06, 0.03, uc, y0 + 0.03, dv, cv); bxV(fw, 0.06, 0.03, uc, y0 + h - 0.03, dv, cv); bxV(0.06, h, 0.03, uc - fw / 2 + 0.03, y0 + h / 2, dv, cv); bxV(0.06, h, 0.03, uc + fw / 2 - 0.03, y0 + h / 2, dv, cv);
        const na = Math.floor((h - 0.12) / 0.07); for (let i = 0; i < na; i++) { const p = P(uc, y0 + 0.08 + i * 0.07, dv); const g = new T.BoxGeometry(ax === 'x' ? fw - 0.1 : 0.008, 0.06, ax === 'x' ? 0.008 : fw - 0.1); g.rotateX(ax === 'x' ? s * 0.6 : 0); g.rotateZ(ax === 'z' ? -s * 0.6 : 0); g.translate(p[0] - Hv[0], p[1] - Hv[1], p[2] - Hv[2]); F.add(g, cv, 0, 0, 0, {}); }
        [0.18, h - 0.18].forEach((yy) => { const p = P(k * (w / 2 + bt) - k * 0.01, y0 + yy, dv); if (ax === 'x') F.cil(0.008, 0.008, 0.07, p[0] - Hv[0], p[1] - Hv[1], p[2] - Hv[2], M.cromo || cv, { seg: 8 }); else F.cil(0.008, 0.008, 0.07, p[0] - Hv[0], p[1] - Hv[1], p[2] - Hv[2], M.cromo || cv, { seg: 8 }); });   /* dobradiças */
      });
    });
  }
  /** porta almofadada com batente e maçaneta; folha é parte móvel (E abre/fecha). dobra = lado da dobradiça (−1/+1 no eixo) */
  function porta(Q, T, M, ax, cst, s, a, y0, w, h, e, chave, opc) {
    opc = opc || {}; const cor = opc.cor || M.madeira, bt = 0.07, P = (u, y, d) => (ax === 'x' ? [a + u, y, cst + s * d] : [cst + s * d, y, a + u]);
    const bx = (wu, hh, dd, u, y, d, mat, R) => { const p = P(u, y, d); if (ax === 'x') (R || Q).caixa(wu, hh, dd, p[0], p[1], p[2], mat); else (R || Q).caixa(dd, hh, wu, p[0], p[1], p[2], mat); };
    bx(w + 2 * bt, bt, e + 0.03, 0, y0 + h + bt / 2, 0, M.madeiraEscura); bx(bt, h, e + 0.03, -w / 2 - bt / 2, y0 + h / 2, 0, M.madeiraEscura); bx(bt, h, e + 0.03, w / 2 + bt / 2, y0 + h / 2, 0, M.madeiraEscura);
    if (opc.soleira !== false) bx(w, 0.02, e + 0.04, 0, y0 + 0.01, 0, M.madeiraEscura);
    const db = opc.dobra || -1, hp = P(db * w / 2, y0, -e / 2 + 0.03), ang = (opc.abre || 1) * (opc.angulo || 1.75) * -db * s * (ax === 'x' ? 1 : -1);
    Q.sub(hp[0], hp[1], hp[2], { ry: 0, movel: { chave, tipo: 'porta', eixo: 'y', angulo: ang, legado: opc.aberta !== false } }, (F) => {
      const fx = (wu, hh, dd, u, y, d, mat) => { const uu = -db * w / 2 + u; if (ax === 'x') F.caixa(wu, hh, dd, uu, y, s * d, mat); else F.caixa(dd, hh, wu, s * d, y, uu, mat); };
      fx(w - 0.01, h - 0.01, 0.04, 0, h / 2, 0, cor);
      if (opc.vidro) { fx(w * 0.6, h * 0.3, 0.046, 0, h * 0.75, 0, M.vidro); }
      [[0.25, 0.42], [0.62, 0.3]].forEach(([yc, hh]) => { if (opc.vidro && yc > 0.5) return; [-1, 1].forEach((k) => { if (opc.almofadas === 1 && k > 0) return; const wu = opc.almofadas === 1 ? w * 0.7 : w * 0.34; fx(wu, h * hh, 0.05, opc.almofadas === 1 ? 0 : k * w * 0.21, h * yc, 0, M.madeiraEscura); }); });
      /* [374ª G] "a porta da frente (vermelha) está com a fechadura para o lado da dobradiça (deve ser na outra extremidade da porta)" — a
         maçaneta era posta em +dobra·0,42·w, ou seja, 8 % da largura ao lado da dobradiça (em todas as portas desta casa; a troca de "dobra"
         da 369ª mudava a dobradiça E a maçaneta juntas). Agora fica a 8 % da largura da borda oposta, e a alavanca aponta para o centro. */
      const mq = -db * w * 0.42; [1, -1].forEach((k) => { fx(0.03, 0.16, 0.012, mq, 1.0, k * 0.027, M.cromo); fx(0.12, 0.022, 0.022, mq + db * 0.045, 1.02, k * 0.045, M.cromo); });
    });
  }

  /* ═════════════ móveis e elétrica ═════════════ */
  /** rot: 0 = de frente para +z; 1 = +x; 2 = −z; 3 = −x (o móvel é montado num sub girado) */
  const rotY = (r) => [0, Math.PI / 2, Math.PI, -Math.PI / 2][r & 3];
  function movel(Q, x, y, z, r, fn) { return Q.sub(x, y, z, { ry: rotY(r) }, fn); }
  function vasoPlanta(Q, M, x, y, z, esc) {
    const s = esc || 1; Q.torno([[0, 0], [0.11 * s, 0], [0.15 * s, 0.28 * s], [0.16 * s, 0.3 * s], [0.142 * s, 0.3 * s], [0.138 * s, 0.27 * s], [0, 0.27 * s]], x, y, z, M.vaso, { seg: 18 }); Q.cil(0.14 * s, 0.138 * s, 0.01, x, y + 0.272 * s + 0.004, z, M.terraVaso, { seg: 18 });   /* [378ª] a terra aparece dentro da boca do vaso (ele era tapado) */
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 0.05 * s + (i % 3) * 0.03 * s, hh = (0.3 + (i % 4) * 0.12) * s; Q.esfera(0.07 * s, x + Math.cos(a) * r, y + 0.3 * s + hh, z + Math.sin(a) * r, i % 2 ? M.folha : M.folha2, { seg: 7, segV: 5, sx: 1, sy: 1.6, sz: 0.5, ry: a }); Q.cil(0.006 * s, 0.006 * s, hh, x + Math.cos(a) * r * 0.5, y + 0.3 * s + hh / 2, z + Math.sin(a) * r * 0.5, M.folha, { seg: 4 }); }
  }
  function tapete(Q, M, x, y, z, w, d, mat) { Q.caixa(w, 0.012, d, x, y + 0.006, z, mat || M.tapete); Q.caixa(w - 0.12, 0.002, d - 0.12, x, y + 0.0125, z, M.creme); Q.caixa(w - 0.2, 0.003, d - 0.2, x, y + 0.013, z, mat || M.tapete); }
  function cama(Q, M, T) {   /* casal 1,38 × 1,88; cabeceira em −z */
    Q.caixa(1.5, 0.95, 0.06, 0, 0.475, -1.0, M.madeiraEscura); Q.caixa(1.5, 0.3, 0.05, 0, 0.27, 1.0, M.madeiraEscura); Q.caixa(0.05, 0.25, 2.0, -0.725, 0.3, 0, M.madeiraEscura); Q.caixa(0.05, 0.25, 2.0, 0.725, 0.3, 0, M.madeiraEscura);
    [[-0.7, -0.95], [0.7, -0.95], [-0.7, 0.95], [0.7, 0.95]].forEach(([x, z]) => Q.caixa(0.07, 0.25, 0.07, x, 0.125, z, M.madeiraEscura));
    Q.caixa(1.38, 0.24, 1.88, 0, 0.42, 0.02, M.colchao); Q.caixa(1.42, 0.06, 1.4, 0, 0.56, 0.27, M.tecidoCama); Q.caixa(1.42, 0.2, 0.02, 0, 0.47, 0.97, M.tecidoCama); [-1, 1].forEach((k) => Q.caixa(0.02, 0.2, 1.4, k * 0.71, 0.47, 0.27, M.tecidoCama));
    [-0.34, 0.34].forEach((x) => Q.esfera(0.3, x, 0.6, -0.72, M.colchao, { seg: 12, segV: 8, sx: 1, sy: 0.22, sz: 0.5 })); void T;
  }
  function criado(Q, M, x, z) { Q.caixa(0.45, 0.5, 0.4, x, 0.25, z, M.madeiraClara); Q.caixa(0.39, 0.15, 0.01, x, 0.36, z + 0.2, M.madeira); Q.caixa(0.08, 0.015, 0.015, x, 0.36, z + 0.21, M.cromo); Q.cil(0.07, 0.09, 0.02, x + 0.1, 0.51, z, M.creme, { seg: 12 }); Q.cil(0.01, 0.01, 0.25, x + 0.1, 0.64, z, M.cromo, { seg: 6 }); Q.cil(0.07, 0.11, 0.16, x + 0.1, 0.8, z, M.creme, { seg: 16, aberto: true }); Q.caixa(0.2, 0.006, 0.006, x + 0.1, 0.764, z, M.cromo); Q.caixa(0.006, 0.006, 0.2, x + 0.1, 0.764, z, M.cromo); }   /* [378ª] aranha que segura a cúpula do abajur */
  function roupeiro(Q, M, chave) {   /* 3 portas, 1,5 × 0,58 × 2,0, frente em +z */
    const w = 1.5, h = 2.0, d = 0.58; Q.caixa(w, h, 0.02, 0, h / 2, -d / 2 + 0.01, M.madeiraClara); Q.caixa(0.02, h, d, -w / 2 + 0.01, h / 2, 0, M.madeiraClara); Q.caixa(0.02, h, d, w / 2 - 0.01, h / 2, 0, M.madeiraClara); Q.caixa(w, 0.02, d, 0, h - 0.01, 0, M.madeiraClara); Q.caixa(w, 0.08, d, 0, 0.04, 0, M.madeiraClara);
    Q.caixa(w - 0.04, 0.02, d - 0.04, 0, 1.55, -0.01, M.madeiraClara); Q.cil(0.012, 0.012, w - 0.06, 0, 1.45, 0, M.cromo, { rz: Math.PI / 2, seg: 8 });
    [[-0.05, 0.9, 0.6, M.tecidoCama], [0.25, 0.85, 0.55, M.tapete2], [0.5, 0.95, 0.65, M.creme]].forEach(([x, , hh, m]) => Q.caixa(0.04, hh, 0.45, x, 1.45 - hh / 2, 0, m));
    /* [369ª lote 9] "a porta sem par do roupeiro deve ter a dobradiça pelo canto do roupeiro": portas 0 e 1 são o par (dobradiças nas pontas do
       par, encontram-se no meio do par); a porta 2 (sem par) gira pela lateral direita do roupeiro */
    const dw = (w - 0.04) / 3;
    [[-w / 2 + 0.02, 1], [-w / 2 + 0.02 + 2 * dw, -1], [w / 2 - 0.02, -1]].forEach(([xh, lado], i) => Q.sub(xh, 0.08, d / 2, { movel: { chave: chave + ':' + i, tipo: 'porta', eixo: 'y', angulo: -1.6 * lado } }, (F) => { F.caixa(dw - 0.006, h - 0.1, 0.02, lado * dw / 2, (h - 0.1) / 2, 0.01, M.madeiraClara); F.caixa(0.02, 0.3, 0.025, lado * (dw - 0.06), 1.0, 0.03, M.cromo); }));
  }
  function cesto(Q, M, x, y, z) { Q.torno([[0, 0], [0.18, 0], [0.22, 0.5], [0.21, 0.52], [0, 0.52]], x, y, z, M.madeiraClara, { seg: 20 }); for (let i = 0; i < 6; i++) Q.toro(0.185 + i * 0.007, 0.006, x, y + 0.06 + i * 0.08, z, M.madeira, { rx: Math.PI / 2, seg: 24 }); Q.esfera(0.16, x, y + 0.5, z, M.tecidoCama, { seg: 10, segV: 6, sy: 0.35 }); }
  function sofa(Q, M) { const m = M.tecidoSofa; Q.caixa(1.9, 0.42, 0.85, 0, 0.21, 0, m); Q.caixa(1.9, 0.45, 0.2, 0, 0.62, -0.33, m); Q.caixa(0.2, 0.25, 0.85, -0.85, 0.54, 0, m); Q.caixa(0.2, 0.25, 0.85, 0.85, 0.54, 0, m); [-0.42, 0.42].forEach((x) => Q.caixa(0.82, 0.12, 0.62, x, 0.48, 0.08, m)); [[-0.85, -0.35], [0.85, -0.35], [-0.85, 0.35], [0.85, 0.35]].forEach(([x, z]) => Q.cil(0.02, 0.015, 0.06, x, -0.03 + 0.03, z, M.madeiraEscura, { seg: 6 })); }
  function mesaCadeiras(Q, M, n) {
    Q.caixa(1.2, 0.04, 0.8, 0, 0.76, 0, M.madeiraClara); [[-0.55, -0.35], [0.55, -0.35], [-0.55, 0.35], [0.55, 0.35]].forEach(([x, z]) => Q.caixa(0.05, 0.74, 0.05, x, 0.37, z, M.madeiraClara));
    const cad = (x, z, r) => movel(Q, x, 0, z, r, (C) => { C.caixa(0.42, 0.03, 0.42, 0, 0.45, 0, M.madeira); [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].forEach(([a, b]) => C.caixa(0.035, 0.45, 0.035, a, 0.225, b, M.madeira)); C.caixa(0.035, 0.45, 0.035, -0.18, 0.7, -0.18, M.madeira); C.caixa(0.035, 0.45, 0.035, 0.18, 0.7, -0.18, M.madeira); [0.6, 0.78].forEach((y) => C.caixa(0.36, 0.05, 0.02, 0, y, -0.19, M.madeira)); });
    cad(-0.3, -0.62, 0); cad(0.3, -0.62, 0); cad(-0.3, 0.62, 2); if (n > 3) cad(0.3, 0.62, 2);
  }
  /** pia de cozinha com armário embaixo (portas e gavetas), tampo de granito, cuba inox e torneira; frente em +z; w = comprimento */
  /* [369ª lote 9] "as portas dos armários da casa devem abrir e ter os detalhes dos armários por dentro": corpo OCO (fundo, laterais, base,
     tampo e prateleiras) com a frente em +z; as portas/gavetas ficam por fora e o conteúdo aparece quando abrem */
  function oca(Q, mat, w, h, d, y0, prats, z0) { const zc = z0 || 0, t = 0.018;
    Q.caixa(w, h, t, 0, y0 + h / 2, zc - d / 2 + t / 2, mat); Q.caixa(t, h, d, -w / 2 + t / 2, y0 + h / 2, zc, mat); Q.caixa(t, h, d, w / 2 - t / 2, y0 + h / 2, zc, mat);
    Q.caixa(w, t, d, 0, y0 + t / 2, zc, mat); Q.caixa(w, t, d, 0, y0 + h - t / 2, zc, mat); (prats || []).forEach((y) => Q.caixa(w - 2 * t, t, d - t - 0.02, 0, y, zc - 0.01, mat)); }
  function portaArm(Q, chave, xh, y0, z, dw, hh, lado, mat, M, puxY) {   /* lado +1: dobradiça à esquerda (folha para +x) */
    return Q.sub(xh, y0, z, { movel: { chave, tipo: 'porta', eixo: 'y', angulo: -1.55 * lado } }, (F) => { F.caixa(dw - 0.006, hh, 0.02, lado * dw / 2, hh / 2, 0.01, mat); F.caixa(0.015, 0.12, 0.02, lado * (dw - 0.05), puxY == null ? hh / 2 : puxY, 0.03, M.inox); }); }
  function pratos(Q, M, x, y, z, n) { for (let i = 0; i < n; i++) Q.cil(0.11, 0.09, 0.012, x, y + 0.006 + i * 0.014, z, M.branco, { seg: 16 }); }
  function copos(Q, M, x, y, z, n) { for (let i = 0; i < n; i++) Q.cil(0.035, 0.03, 0.1, x + i * 0.08, y + 0.05, z, M.vidro, { seg: 10, aberto: true }); }
  function pia(Q, M, w, cubaX, chave) {
    if (chave) return piaOca(Q, M, w, cubaX, chave);
    Q.caixa(w, 0.8, 0.55, 0, 0.47, -0.01, M.branco); Q.caixa(w - 0.04, 0.1, 0.05, 0, 0.05, 0.23, M.preto);
    const np = Math.max(2, Math.round(w / 0.4)); for (let i = 0; i < np; i++) { const x = -w / 2 + (i + 0.5) * w / np; Q.caixa(w / np - 0.008, 0.58, 0.02, x, 0.42, 0.275, M.branco); Q.caixa(w / np - 0.008, 0.16, 0.02, x, 0.79, 0.275, M.branco); Q.caixa(0.12, 0.015, 0.02, x, 0.84, 0.29, M.inox); Q.caixa(0.015, 0.12, 0.02, x + (i % 2 ? -1 : 1) * (w / np / 2 - 0.05), 0.55, 0.29, M.inox); }
    Q.caixa(w + 0.02, 0.03, 0.6, 0, 0.885, 0.02, M.granito); Q.caixa(w + 0.02, 0.1, 0.02, 0, 0.95, -0.27, M.granito);
    const cx = cubaX || 0; Q.caixa(0.56, 0.004, 0.44, cx, 0.902, 0.02, M.inox); Q.caixa(0.5, 0.18, 0.38, cx, 0.81, 0.02, M.preto);
    Q.cil(0.015, 0.018, 0.25, cx, 1.02, -0.2, M.cromo, { seg: 10 }); Q.tubo([[cx, 1.14, -0.2], [cx, 1.22, -0.14], [cx, 1.17, -0.03]], 0.011, M.cromo, { curvo: true, seg: 8 }); Q.caixa(0.03, 0.02, 0.06, cx + 0.04, 1.1, -0.2, M.cromo);
  }
  function piaOca(Q, M, w, cubaX, chave) {
    const np = Math.max(2, Math.round(w / 0.4)), dw = w / np, cx = cubaX || 0;
    oca(Q, M.branco, w, 0.8, 0.55, 0.07, [0.4], -0.01); Q.caixa(w - 0.04, 0.1, 0.05, 0, 0.05, 0.23, M.preto);
    for (let i = 1; i < np; i++) Q.caixa(0.018, 0.78, 0.53, -w / 2 + i * dw, 0.47, -0.02, M.branco);   /* divisórias */
    Q.caixa(w - 0.04, 0.018, 0.53, 0, 0.71, -0.02, M.branco);   /* travessa sob as gavetas */
    for (let i = 0; i < np; i++) { const x = -w / 2 + (i + 0.5) * dw, lado = i % 2 ? -1 : 1, sobCuba = Math.abs(x - cx) < dw / 2 + 0.05;
      portaArm(Q, chave + ':p' + i, x - lado * dw / 2, 0.13, 0.265, dw, 0.58, lado, M.branco, M, 0.42);
      if (sobCuba) { Q.cil(0.02, 0.02, 0.25, cx, 0.6, -0.05, M.cromo, { seg: 8 }); Q.toro(0.05, 0.015, cx, 0.45, -0.05, M.cromo, { seg: 12 }); Q.cil(0.12, 0.1, 0.3, x + 0.08, 0.1 + 0.15, 0.0, M.azul, { seg: 10 }); Q.caixa(dw - 0.01, 0.16, 0.02, x, 0.79, 0.275, M.branco); Q.caixa(0.12, 0.015, 0.02, x, 0.84, 0.29, M.inox); continue; }
      /* gaveta (puxa para fora) com talheres */
      Q.sub(x, 0.72, 0.265, { movel: { chave: chave + ':g' + i, tipo: 'gaveta', curso: [0, 0, 0.36] } }, (G) => { G.caixa(dw - 0.01, 0.15, 0.02, 0, 0.075, 0.01, M.branco); G.caixa(0.12, 0.015, 0.02, 0, 0.12, 0.025, M.inox); G.caixa(dw - 0.06, 0.01, 0.42, 0, 0.012, -0.21, M.madeiraClara); [-1, 1].forEach((k) => G.caixa(0.01, 0.1, 0.42, k * (dw / 2 - 0.035), 0.055, -0.21, M.madeiraClara)); G.caixa(dw - 0.06, 0.1, 0.01, 0, 0.055, -0.42, M.madeiraClara); for (let t = 0; t < 5; t++) G.caixa(0.012, 0.004, 0.18, -0.1 + t * 0.045, 0.02, -0.2, M.inox); });
      /* conteúdo: panelas embaixo, potes na prateleira */
      Q.cil(0.1, 0.1, 0.12, x - 0.05, 0.155, -0.05, M.inox, { seg: 14 }); Q.cil(0.05, 0.05, 0.14, x + 0.1, 0.48, -0.05, M.creme, { seg: 10 }); Q.cil(0.045, 0.045, 0.1, x - 0.08, 0.46, -0.1, M.vermelho, { seg: 10 }); }
    Q.caixa(w + 0.02, 0.03, 0.6, 0, 0.885, 0.02, M.granito); Q.caixa(w + 0.02, 0.1, 0.02, 0, 0.95, -0.27, M.granito);
    Q.caixa(0.56, 0.004, 0.44, cx, 0.902, 0.02, M.inox); Q.caixa(0.5, 0.18, 0.38, cx, 0.81, 0.02, M.preto);
    Q.cil(0.015, 0.018, 0.25, cx, 1.02, -0.2, M.cromo, { seg: 10 }); Q.tubo([[cx, 1.14, -0.2], [cx, 1.22, -0.14], [cx, 1.17, -0.03]], 0.011, M.cromo, { curvo: true, seg: 8 }); Q.caixa(0.03, 0.02, 0.06, cx + 0.04, 1.1, -0.2, M.cromo);
  }
  function aereosOcos(Q, M, w, chave) {
    const np = Math.max(2, Math.round(w / 0.4)), dw = w / np; oca(Q, M.madeiraClara, w, 0.7, 0.34, 0, [0.35], -0.0);
    for (let i = 0; i < np; i++) { const x = -w / 2 + (i + 0.5) * dw, lado = i % 2 ? -1 : 1; portaArm(Q, chave + ':' + i, x - lado * dw / 2, 0.01, 0.17, dw, 0.68, lado, M.madeiraClara, M, 0.08);
      if (i % 2 === 0) pratos(Q, M, x, 0.018, -0.02, 6); else copos(Q, M, x - 0.08, 0.018, -0.03, 3); copos(Q, M, x - 0.08, 0.36, -0.03, 2); Q.cil(0.06, 0.06, 0.18, x + 0.1, 0.36 + 0.09, -0.04, M.creme, { seg: 10 }); }
  }
  function aereos(Q, M, w, chave) { if (chave) { aereosOcos(Q, M, w, chave); return; } const np = Math.max(2, Math.round(w / 0.4)); Q.caixa(w, 0.7, 0.34, 0, 0.35, 0, M.madeiraClara); for (let i = 0; i < np; i++) { const x = -w / 2 + (i + 0.5) * w / np; Q.caixa(w / np - 0.008, 0.68, 0.02, x, 0.35, 0.18, M.madeiraClara); Q.caixa(0.015, 0.12, 0.02, x + (i % 2 ? -1 : 1) * (w / np / 2 - 0.05), 0.08, 0.2, M.inox); } }
  function fogao(Q, M) { Q.caixa(0.55, 0.85, 0.6, 0, 0.425, 0, M.branco); Q.caixa(0.45, 0.32, 0.01, 0, 0.42, 0.3, M.vidro); Q.caixa(0.4, 0.015, 0.02, 0, 0.62, 0.31, M.inox); Q.caixa(0.55, 0.02, 0.6, 0, 0.86, 0, M.preto); [[-0.13, -0.13], [0.13, -0.13], [-0.13, 0.13], [0.13, 0.13]].forEach(([x, z]) => { Q.cil(0.05, 0.05, 0.02, x, 0.88, z, M.ferro, { seg: 12 }); Q.toro(0.07, 0.006, x, 0.9, z, M.ferro, { rx: Math.PI / 2, seg: 16 }); }); for (let i = 0; i < 4; i++) Q.cil(0.018, 0.018, 0.02, -0.18 + i * 0.12, 0.78, 0.31, M.preto, { rx: Math.PI / 2, seg: 10 }); Q.caixa(0.55, 0.12, 0.04, 0, 0.92, -0.28, M.branco); }
  /* [369ª lote 9] "a geladeira deve abrir e fechar e ter os detalhes por dentro": duplex (congelador em cima), gabinete oco com revestimento,
     prateleiras de vidro, gaveta de legumes, luz, alimentos; as portas (dobradiça à direita) têm prateleiras com garrafas e ovos */
  function geladeiraAbre(Q, M, chave) {
    const W = 0.7, H = 1.85, D = 0.62, yC = 1.3, t = 0.04; oca(Q, M.branco, W, H, D, 0, [yC, 0.45, 0.85], -0.03);
    [0.45, 0.85].forEach((y) => Q.caixa(W - 2 * t, 0.006, D - 0.08, 0, y + 0.012, -0.04, M.vidro));
    Q.caixa(W - 0.1, 0.18, D - 0.12, 0, 0.12, -0.04, M.vidro); Q.caixa(W - 0.12, 0.02, 0.02, 0, 0.21, 0.22, M.creme);   /* gaveta de legumes */
    [[-0.15, 0.08, M.vermelho], [0.0, 0.07, M.folha || M.amarelo], [0.15, 0.07, M.amarelo]].forEach(([x, r, m]) => Q.esfera(r, x, 0.1, -0.05, m, { seg: 10, segV: 7 }));
    Q.caixa(0.2, 0.12, 0.15, -0.15, 0.53, -0.1, M.creme); Q.cil(0.08, 0.08, 0.1, 0.12, 0.52, -0.08, M.vermelho, { seg: 12 }); Q.caixa(0.25, 0.1, 0.18, 0.05, 0.92, -0.08, M.amarelo); Q.cil(0.04, 0.04, 0.22, -0.2, 0.96, -0.1, M.branco, { seg: 10 });
    Q.caixa(0.08, 0.03, 0.04, 0, 1.25, -0.25, M.emissor || M.creme);   /* luz */
    Q.caixa(0.3, 0.15, 0.3, -0.1, yC + 0.1, -0.08, M.branco); Q.caixa(0.25, 0.08, 0.2, 0.14, yC + 0.06, -0.06, M.vidro);   /* congelador: gaveta e forminha */
    const portaG = (ch, y0, hh, prat) => Q.sub(W / 2, y0, D / 2 - 0.03, { movel: { chave: ch, tipo: 'porta', eixo: 'y', angulo: 1.7 } }, (F) => {
      F.caixa(W, hh - 0.008, t, -W / 2, hh / 2, t / 2, M.branco); F.caixa(W - 0.06, hh - 0.06, 0.02, -W / 2, hh / 2, -0.01, M.creme);   /* folha + revestimento */
      F.caixa(0.03, Math.min(0.4, hh * 0.5), 0.04, -W + 0.05, hh / 2, t + 0.02, M.inox);
      prat.forEach(([y, coisas]) => { F.caixa(W - 0.1, 0.01, 0.08, -W / 2, y, -0.05, M.vidro); F.caixa(W - 0.1, 0.05, 0.005, -W / 2, y + 0.025, -0.09, M.vidro);
        if (coisas === 'garrafas') [-0.5, -0.38, -0.26].forEach((x, i) => F.cil(0.03, 0.03, 0.26, x, y + 0.13, -0.05, [M.verde || M.folha || M.azul, M.branco, M.amarelo][i], { seg: 10 }));
        else if (coisas === 'ovos') for (let i = 0; i < 6; i++) F.esfera(0.022, -0.55 + i * 0.05, y + 0.03, -0.05, M.creme, { seg: 8, segV: 6, sy: 1.25 }); });
    });
    portaG(chave + ':geladeira', 0.0, yC, [[0.2, 'garrafas'], [0.75, 'ovos'], [1.05, null]]);
    portaG(chave + ':congelador', yC, H - yC, [[0.12, null]]);
  }
  function geladeira(Q, M, chave) { if (chave) { geladeiraAbre(Q, M, chave); return; } Q.caixa(0.7, 1.85, 0.68, 0, 0.925, 0, M.branco); Q.caixa(0.69, 0.006, 0.02, 0, 1.3, 0.34, M.creme); Q.caixa(0.03, 0.4, 0.04, -0.3, 1.0, 0.36, M.inox); Q.caixa(0.03, 0.25, 0.04, -0.3, 1.5, 0.36, M.inox); }
  function paneleiro(Q, M, chave) { oca(Q, M.madeiraClara, 0.8, 2.1, 0.5, 0, [0.5, 1.0, 1.5]); [[0.518, 'panela'], [1.018, 'pratos'], [1.518, 'potes'], [0.018, 'balde']].forEach(([y, k]) => { if (k === 'panela') { Q.cil(0.12, 0.12, 0.14, -0.15, y + 0.07, -0.03, M.inox, { seg: 14 }); Q.cil(0.1, 0.1, 0.1, 0.17, y + 0.05, -0.03, M.vermelho, { seg: 14 }); } else if (k === 'pratos') { pratos(Q, M, -0.15, y, -0.02, 8); copos(Q, M, 0.08, y, -0.05, 3); } else if (k === 'potes') { [-0.25, -0.05, 0.15].forEach((x, i) => Q.cil(0.06, 0.06, 0.16, x, y + 0.08, -0.05, [M.creme, M.amarelo, M.vidro][i], { seg: 10 })); } else { Q.caixa(0.3, 0.25, 0.25, 0.1, y + 0.125, -0.05, M.creme); } }); for (let i = 0; i < 2; i++) Q.sub(-0.4 + i * 0.8, 0.05, 0.25, { movel: { chave: chave + ':' + i, tipo: 'porta', eixo: 'y', angulo: i ? 1.6 : -1.6 } }, (F) => { const k = i ? -1 : 1; F.caixa(0.395, 2.0, 0.02, k * 0.2, 1.0, 0.01, M.madeiraClara); F.caixa(0.02, 0.25, 0.025, k * 0.37, 1.0, 0.03, M.inox); }); }
  function armUtensilios(Q, M, chave) {   /* armário de limpeza: vassoura, rodo, balde, panos */
    oca(Q, M.branco, 0.6, 1.9, 0.45, 0, []); Q.cil(0.012, 0.012, 1.3, -0.15, 0.75, 0, M.amarelo, { seg: 6 }); Q.caixa(0.3, 0.12, 0.06, -0.15, 0.08, 0, M.vermelho); Q.cil(0.012, 0.012, 1.3, 0.05, 0.75, 0.02, M.azul, { seg: 6 }); Q.caixa(0.04, 0.05, 0.4, 0.05, 0.1, 0.02, M.preto); Q.torno([[0, 0], [0.1, 0], [0.13, 0.25], [0, 0.25]], 0.17, 0.01, 0, M.azul, { seg: 14 }); Q.caixa(0.56, 0.02, 0.4, 0, 1.55, 0, M.branco);
    Q.sub(-0.3, 0.02, 0.225, { movel: { chave, tipo: 'porta', eixo: 'y', angulo: -1.7 } }, (F) => { F.caixa(0.6, 1.86, 0.02, 0.3, 0.93, 0.01, M.branco); for (let i = 0; i < 4; i++) F.caixa(0.5, 0.02, 0.025, 0.3, 1.5 + i * 0.05, 0.02, M.creme); F.caixa(0.02, 0.2, 0.03, 0.55, 1.0, 0.03, M.inox); });
  }
  function maquinaLavar(Q, M) { Q.caixa(0.6, 0.85, 0.6, 0, 0.425, 0, M.branco); Q.cil(0.2, 0.2, 0.03, 0, 0.42, 0.3, M.inox, { rx: Math.PI / 2, seg: 24 }); Q.cil(0.16, 0.16, 0.035, 0, 0.42, 0.305, M.vidro, { rx: Math.PI / 2, seg: 24 }); Q.caixa(0.58, 0.1, 0.02, 0, 0.78, 0.3, M.creme); Q.caixa(0.15, 0.07, 0.02, -0.18, 0.78, 0.31, M.branco); Q.cil(0.03, 0.03, 0.02, 0.15, 0.78, 0.31, M.inox, { rx: Math.PI / 2, seg: 14 }); Q.caixa(0.12, 0.03, 0.02, 0.0, 0.79, 0.312, M.preto); }
  function tanque(Q, M) { Q.caixa(0.6, 0.06, 0.55, 0, 0.88, 0, M.creme); Q.caixa(0.6, 0.25, 0.04, 0, 0.78, 0.255, M.creme); Q.caixa(0.04, 0.25, 0.55, -0.28, 0.78, 0, M.creme); Q.caixa(0.04, 0.25, 0.55, 0.28, 0.78, 0, M.creme); Q.caixa(0.52, 0.02, 0.47, 0, 0.66, 0, M.creme); Q.caixa(0.15, 0.66, 0.3, 0, 0.33, -0.05, M.creme); for (let i = 0; i < 8; i++) Q.caixa(0.48, 0.006, 0.012, 0, 0.92, 0.08 + i * 0.022, M.creme); Q.cil(0.012, 0.012, 0.2, 0, 1.05, -0.24, M.cromo, { seg: 8 }); Q.tubo([[0, 1.14, -0.24], [0, 1.16, -0.14]], 0.01, M.cromo, { seg: 8 }); }
  function varalTeto(Q, M, w, d, yTeto) { const y = yTeto - 0.6; [-1, 1].forEach((k) => { Q.caixa(0.05, 0.03, d, k * w / 2, y, 0, M.branco); cilEntreQ(Q, [k * w / 2, y, 0], [k * w / 2, yTeto, 0], 0.005, M.cromo); }); for (let i = 0; i < 6; i++) Q.cil(0.006, 0.006, w, 0, y - 0.01, -d / 2 + 0.05 + i * (d - 0.1) / 5, M.cromo, { rz: Math.PI / 2, seg: 6 });
    /* [374ª G] "os panos pendurados na lavanderia [...] devem ser 'macios' ao passar, ou seja, não devem servir como objetos sólidos" — eram
       caixas fundidas na malha da casa (entravam na colisão); agora são malhas próprias marcadas semColisao (a colisão por malha as ignora) e
       balançam de leve quando alguém passa perto (Casas366.panos) */
    [[-0.3, 1, M.tecidoCama, 0.6], [0.1, 2, M.tapete2, 0.45], [0.35, 4, M.creme, 0.5]].forEach(([x, i, m, hh]) => {
      const g = new Q.T.BoxGeometry(0.5, hh, 0.006); g.translate(0, -hh / 2, 0);   /* pivô na corda: o pano balança pendurado */
      const pm = Q.add(g, m, x, y - 0.02, -d / 2 + 0.05 + i * (d - 0.1) / 5, { solta: true, parte: 'pano366' }); if (pm) { pm.userData.semColisao = true; pm.userData.naoPick = true; pm.userData.semAssar = true; pm.userData.pano374 = true; pm.castShadow = false; }
    }); }
  let _T = null; const cilEntreQ = (Q, a, b, r, mat) => cilEntre(Q, _T, a, b, r, mat, 6);
  /* [374ª G] panos do varal: quem passa empurra o pano (gira na corda, afastando-se) e ele volta balançando; só os panos a menos de 8 m da
     câmera são vistos a cada quadro (a lista é refeita a cada 2 s pelo índice da cena) */
  const PANOS = { lista: [], t: 0 };
  (function ganchoPanos() {
    const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { setTimeout(ganchoPanos, 400); return; } if (E._panos374) return; E._panos374 = true;
    const v = { x: 0, y: 0, z: 0 };
    E.porQuadro.push((dt, view, eng) => { try {
      eng = eng || (view && view._engine); const cam = view && view._camera; if (!eng || !eng._group || !cam) return; const agora = performance.now(); dt = Math.min(dt || 0.016, 0.1);
      if (agora - PANOS.t > 2000) { PANOS.t = agora; const IC = window.IndiceCena372; if (IC && IC.filtrar) PANOS.lista = IC.filtrar(eng._group, 'pano374', (m) => !!(m.userData && m.userData.pano374)); else { const l = []; eng._group.traverse((m) => { if (m.userData && m.userData.pano374) l.push(m); }); PANOS.lista = l; } }
      PANOS.lista.forEach((m) => {
        const st = m.userData.pano374 === true ? (m.userData.pano374 = { a: 0, w: 0 }) : m.userData.pano374;
        const e = m.matrixWorld.elements; v.x = e[12]; v.y = e[13]; v.z = e[14];
        const dx = cam.x - v.x, dz = cam.z - v.z, d = Math.hypot(dx, dz); if (d > 8 && Math.abs(st.a) < 1e-3) return;
        /* normal do pano (eixo z local no mundo): de que lado está quem passa */
        const nx = e[8], nz = e[10], ln = Math.hypot(nx, nz) || 1, lado = (dx * nx + dz * nz) / ln, perto = d < 0.55 && cam.y > v.y - 1.2 && cam.y < v.y + 1.9;
        const alvo = perto ? -Math.sign(lado || 1) * 0.9 * (1 - d / 0.55) : 0;
        st.w += ((alvo - st.a) * 40 - st.w * 4) * dt; st.a += st.w * dt; if (Math.abs(st.a) < 1e-4 && Math.abs(st.w) < 1e-4) { st.a = 0; st.w = 0; }
        m.rotation.x = st.a;
      });
    } catch (er) { /* ignora */ } });
  })();
  function vasoSanitario(Q, M) { Q.torno([[0, 0], [0.12, 0], [0.13, 0.2], [0.17, 0.36], [0.19, 0.4], [0, 0.4]], 0, 0, 0.05, M.porcelana, { seg: 20, sz: 1.3 }); Q.caixa(0.36, 0.025, 0.46, 0, 0.415, 0.05, M.porcelana); Q.caixa(0.38, 0.35, 0.17, 0, 0.58, -0.27, M.porcelana); Q.caixa(0.06, 0.02, 0.04, 0.1, 0.765, -0.27, M.cromo); }
  function piaBanheiro(Q, M) { Q.caixa(0.6, 0.75, 0.45, 0, 0.375, 0, M.madeiraClara); Q.caixa(0.62, 0.15, 0.47, 0, 0.82, 0, M.porcelana); Q.caixa(0.44, 0.1, 0.3, 0, 0.86, 0.03, M.vidro); Q.cil(0.012, 0.015, 0.15, 0, 0.97, -0.17, M.cromo, { seg: 10 }); Q.tubo([[0, 1.04, -0.17], [0, 1.06, -0.09]], 0.009, M.cromo, { seg: 8 }); Q.caixa(0.55, 0.75, 0.02, 0, 1.55, -0.22, M.espelho); Q.caixa(0.59, 0.79, 0.015, 0, 1.55, -0.232, M.madeiraEscura); }
  function box(Q, M, w, d, hTeto) { Q.caixa(w, 0.04, d, 0, 0.02, 0, M.piso); Q.caixa(w, 1.95, 0.01, 0, 1.0, d / 2, M.vidro); Q.caixa(w, 0.03, 0.03, 0, 1.97, d / 2, M.cromo); Q.cil(0.012, 0.012, 0.5, -w / 2 + 0.1, 1.85, -d / 2 + 0.03, M.cromo, { seg: 8 }); Q.tubo([[-w / 2 + 0.1, 2.1, -d / 2 + 0.03], [-w / 2 + 0.1, 2.15, -d / 2 + 0.3]], 0.012, M.cromo, { seg: 8 }); Q.cil(0.07, 0.09, 0.08, -w / 2 + 0.1, 2.1, -d / 2 + 0.33, M.branco, { seg: 16 }); Q.cil(0.04, 0.04, 0.01, 0.1, 0.04, 0, M.cromo, { seg: 12 }); void hTeto; }
  function toalheiro(Q, M) { Q.cil(0.01, 0.01, 0.6, 0, 0, 0.06, M.cromo, { rz: Math.PI / 2, seg: 8 }); Q.caixa(0.02, 0.04, 0.06, -0.3, 0, 0.03, M.cromo); Q.caixa(0.02, 0.04, 0.06, 0.3, 0, 0.03, M.cromo); Q.caixa(0.45, 0.6, 0.015, 0, -0.28, 0.065, M.tapete2); }

  /* elétrica: interruptor (alavanca = parte), tomada 3 pinos (NBR 14136), eletroduto aparente, pendente com lâmpada incandescente */
  function interruptor(Q, T, M, x, y, z, rx, ry, circ, eletro) {
    Q.sub(x, y, z, { ry }, (S) => {
      S.caixa(0.08, 0.12, 0.045, 0, 0, 0.0225, M.tomada); S.caixa(0.066, 0.106, 0.004, 0, 0, 0.047, M.branco);
      S.sub(0, 0, 0.05, { parte: 'int366:' + circ, rx: rx ? -0.25 : 0.25 }, (A) => { A.caixa(0.03, 0.05, 0.012, 0, 0, 0.004, M.tomada); A.caixa(0.012, 0.004, 0.002, 0, 0.012, 0.011, M.vermelho); });
      if (eletro) S.cil(0.011, 0.011, eletro, 0, 0.06 + eletro / 2, 0.02, M.eletroduto, { seg: 8 });
    }); void T;
  }
  function tomada(Q, M, x, y, z, ry, eletro) {
    Q.sub(x, y, z, { ry }, (S) => { S.caixa(0.08, 0.08, 0.04, 0, 0, 0.02, M.tomada); S.cil(0.021, 0.021, 0.006, 0, 0, 0.042, M.creme, { rx: Math.PI / 2, seg: 16 }); [[-0.0095, 0.004], [0.0095, 0.004], [0, -0.008]].forEach(([a, b]) => S.cil(0.0023, 0.0023, 0.004, a, b, 0.0455, M.preto, { rx: Math.PI / 2, seg: 6 }));
      if (eletro) S.cil(0.011, 0.011, eletro, 0, 0.04 + eletro / 2, 0.02, M.eletroduto, { seg: 8 }); });
  }
  /** lâmpada incandescente pendente (fio, bocal, bulbo A60 que acende) — yTeto: onde o fio prende */
  function pendente(Q, M, mb, x, yTeto, z, queda) { const yb = yTeto - queda; Q.cil(0.003, 0.003, queda, x, yTeto - queda / 2, z, M.fio, { seg: 5 }); Q.cil(0.03, 0.03, 0.012, x, yTeto - 0.006, z, M.bocal, { seg: 10 }); Q.cil(0.017, 0.016, 0.05, x, yb - 0.02, z, M.bocal, { seg: 10 }); Q.torno([[0, 0], [0.012, 0.002], [0.028, 0.02], [0.03, 0.045], [0.022, 0.07], [0.013, 0.085], [0, 0.088]].map(([r, y]) => [r, -y]), x, yb - 0.045, z, mb, { seg: 14 }); Q.cil(0.013, 0.013, 0.02, x, yb - 0.05, z, M.cromo, { seg: 10 }); }
  /** plafon de porcelana com lâmpada aparente (teto baixo, porão) */
  function plafon(Q, M, mb, x, yTeto, z) { Q.cil(0.06, 0.05, 0.03, x, yTeto - 0.015, z, M.porcelana, { seg: 14 }); Q.cil(0.02, 0.016, 0.034, x, yTeto - 0.044, z, M.porcelana, { seg: 10 });   /* [378ª] soquete (a lâmpada ficava 2 cm solta da base) */ Q.torno([[0, 0], [0.012, 0.002], [0.028, 0.02], [0.03, 0.045], [0.022, 0.07], [0.013, 0.085], [0, 0.088]].map(([r, y]) => [r, -y]), x, yTeto - 0.05, z, mb, { seg: 14 }); }

  window.CasasMadeira366 = { mats, matBulbo, barra, cilEntre, placa, parede, oitao, janela, porta, movel, vasoPlanta, tapete, cama, criado, roupeiro, cesto, sofa, mesaCadeiras, pia, aereos, fogao, geladeira, paneleiro, armUtensilios, maquinaLavar, tanque, varalTeto, vasoSanitario, piaBanheiro, box, toalheiro, interruptor, tomada, pendente, plafon, setT: (T) => { _T = T; }, rotY };
})();
