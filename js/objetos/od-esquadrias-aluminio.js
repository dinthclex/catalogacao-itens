/* =====================================================================================================================
 * js/objetos/od-esquadrias-aluminio.js — [265ª rodada, 20/10/2026] ESQUADRIAS DAS FOTOS DO INSTITUTO (window.EsquadriasAluminio):
 * "Porta 4" (alumínio com vidro e bandeira fixa), "Porta 5" (metal amarela de 2 folhas com X em relevo) e a "esquadria de alumínio com
 * vidro" (janela do chão até a viga, com bandeira maxim-ar).
 *
 * Pedido (resumo das medidas do usuário):
 *   porta 4 — folha 115 × 213 cm (sem o encaixe no perfil); haste do meio 10 cm; 271 cm de altura total com a bandeira fixa; "segue o mesmo
 *             tipo de estrutura" da esquadria.
 *   porta 5 — recorte na parede 213 × 272,3 cm; painel de baixo (X em relevo) 92,8 × 103,7 cm por dentro do contorno de 5 cm; painel do meio
 *             104 cm de altura; retângulo de cima 40 cm; marco das laterais 3 cm; 3 dobradiças por lado, 8,2 cm em duas partes de 4,1 cm.
 *   esquadria — 176,5 × 274,5 cm de fora a fora, 1 cm acima do chão; perfil de contorno 2,5 cm (face) × 3,7 cm (profundidade); segundo
 *             contorno de 8 cm onde vai o vidro; haste do meio 10 cm; 220 cm do pé do perfil de baixo ao topo do perfil logo abaixo da bandeira;
 *             bandeira: 50,7 cm entre os perfis, moldura de 2,4 cm em 45° (como um quadro), moldura interna de 1,4 cm 2 mm mais funda, 0,5 cm
 *             de borracha; por dentro: perfil de 1 cm, vão de 1,9 cm e mais 8,2 cm até o vidro.
 * Construção (catálogos de linhas de esquadria de alumínio — porta de giro e maxim-ar, bitola de 25–32 mm, guarnição de EPDM preta, vidro
 * preso por baguete): MARCO de perfil tubular na face de fora; CAIXILHO (contorno de 8 cm) com o vidro de 6 mm na guarnição de EPDM e o
 * BAGUETE (moldura interna) encaixado por dentro; travessa do meio de 10 cm. A bandeira da esquadria é MAXIM-AR (articulada em cima, abre a
 * parte de baixo para fora com dois braços de articulação e o fecho de alavanca na lateral) — "aberta" (duplo clique / painel) a deixa a 30°.
 * A Porta 5 é uma porta de abrir de 2 folhas de chapa de aço com quadros de 5 cm e painéis estampados em "X" (pirâmide rasa), dobradiças de
 * 2 partes (macho e fêmea de 4,1 cm), maçaneta e cilindro na folha ativa e ferrolhos na passiva; a passiva abre junto ("Abrir as duas
 * folhas", ligado por padrão).
 * Ganchos: Engine3D.prototype._buildDoorOrWindowMesh (portas e a janela), _updateDoorAnimations (2ª folha da Porta 5), DOOR_TYPES /
 * WINDOW_TYPES (tipos no painel; o preset preenche Largura/Altura/Peitoril), PortasModelos.painelHtml/ligarPainel (seção "Detalhes do
 * modelo"), MetalDoors.presetDe/desenho2D (símbolo 2D). JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const ALU = 0xd5cfbf, AMARELO = 0xf2c318;
  const PORTAS = {
    aluminio_vidro_bandeira: { label: 'Porta 4 — alumínio com vidro, haste do meio e bandeira maxim-ar (folha 115 × 213 cm, 271 cm com a bandeira)', preset: { largura: 1.21, altura: 2.71 }, cor: ALU,
      cfg: { folhaAltura: 2.13, haste: 0.10, alturaHaste: 0.98, contorno: 0.08, perfil: 0.025, prof: 0.037 } },
    metal_amarela_x: { label: 'Porta 5 — metal amarela de 2 folhas com X em relevo (vão 213 × 272,3 cm)', preset: { largura: 2.13, altura: 2.723 }, cor: AMARELO,
      cfg: { marco: 0.03, contorno: 0.05, painelLarg: 0.928, painelBaixo: 1.037, painelMeio: 1.04, painelCima: 0.40, dobradicas: 3, dobAltura: 0.082, ambasFolhas: true, relevo: 0.014 } },
  };
  const JANELAS = {
    aluminio_maximar: { label: 'Esquadria de alumínio com vidro — do chão à viga, haste do meio e bandeira maxim-ar (176,5 × 274,5 cm)', color: '#bfe3ff', frameColor: '#d5cfbf', material: 'aba', detalhe: 'maximar265',
      preset: { largura: 1.765, altura: 2.735, alturaPeitoril: 0.01 }, cfg: { perfil: 0.025, prof: 0.037, contorno: 0.08, haste: 0.10, alturaHaste: 0.92, baixo: 2.20, bandeira: 0.507, moldura: 0.024, molduraInt: 0.014, borracha: 0.005, abertura: 30 } },
  };
  const num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d);
  const EXT = {};   /* [354ª] tipo → { montar(ctx) → zF, dupla, painelHtml, ligarPainel } (portas-novas-354.js) */
  const ehPorta = (el) => !!(el && PORTAS[el.tipo]);
  const ehJanela = (el) => !!(el && JANELAS[el.tipo]);
  const cfgDe = (el) => Object.assign({}, ((PORTAS[el.tipo] || JANELAS[el.tipo]) || {}).cfg || {}, (el && el.portaModelo) || {});

  // ─────────────────────────── coletor (junta por material) ───────────────────────────
  function juntar(T, geos) {
    let n = 0; const prep = geos.map((g0) => { const g = g0.index ? g0.toNonIndexed() : g0; if (!g.attributes.normal) g.computeVertexNormals(); if (!g.attributes.uv) g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2)); n += g.attributes.position.count; return g; });
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
    prep.forEach((g) => { const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); U.set(g.attributes.uv.array.subarray(0, c * 2), o * 2); o += c; g.dispose(); });
    const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(P, 3)); out.setAttribute('normal', new T.BufferAttribute(N, 3)); out.setAttribute('uv', new T.BufferAttribute(U, 2)); out.computeBoundingSphere(); return out;
  }
  /** [375ª F] dados das peças da maçaneta do modelo: 'espelho' (fixo) ou 'alavanca' (gira na animação de abrir — js/objetos-363d.js) */
  function MAC375(qual, x, y, e, lado, giro) { const u = { macModelo375: qual }; if (qual === 'alavanca') u.piv363 = { x, y, za: -e / 2, zb: e / 2, giro: giro || 'alavanca', sinal375: -lado }; return u; }
  /** [375ª F] a 2ª folha está presa pelos ferrolhos? */
  const presa375 = (el) => !!(el && el.trancas375 && (el.trancas375.cima || el.trancas375.baixo));
  class Coletor {
    constructor(T) { this.T = T; this.porMat = new Map(); this.soltas = []; this.pecas375 = []; }
    /** [375ª F] "a animação da maçaneta acabou produzindo duplicatas" — a maçaneta destes modelos era FUNDIDA com a ferragem da folha (uma malha
     *  só, com os dois lados): "trocar a maçaneta" não conseguia escondê-la, e a nova se mexia por cima da antiga, parada. Agora a maçaneta, o
     *  espelho e os ferrolhos do modelo são peças próprias: peca(dados, F => …) junta por material só dentro da peça. */
    peca(ud, fn) { const ant = this.porMat; this.porMat = new Map(); try { fn(this); } finally { this.pecas375.push({ ud, porMat: this.porMat }); this.porMat = ant; } }
    geo(g, mat, x, y, z, rx, ry, rz) { const T = this.T; if (rx || ry || rz) g.userData.girada375 = true; g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x || 0, y || 0, z || 0), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)), new T.Vector3(1, 1, 1))); if (!this.porMat.has(mat)) this.porMat.set(mat, []); this.porMat.get(mat).push(g); }
    caixa(w, h, d, x, y, z, mat, rx, ry, rz) { if (w > 1e-4 && h > 1e-4 && d > 1e-4) this.geo(new this.T.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz); }
    /** caixa por limites */
    lim(x0, x1, y0, y1, z0, z1, mat) { this.caixa(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, mat); }
    cil(r, h, x, y, z, mat, eixo, seg) { this.geo(new this.T.CylinderGeometry(r, r, h, seg || 14), mat, x, y, z, eixo === 'z' ? Math.PI / 2 : 0, 0, eixo === 'x' ? Math.PI / 2 : 0); }
    /** moldura com as quinas a 45° (4 trapézios extrudados): retângulo externo w × h centrado em (cx, cy), largura b, profundidade d centrada em z */
    mitrada(w, h, b, d, cx, cy, z, mat) {
      const T = this.T, W2 = w / 2, H2 = h / 2;
      const quads = [[[-W2, -H2], [W2, -H2], [W2 - b, -H2 + b], [-W2 + b, -H2 + b]], [[W2, -H2], [W2, H2], [W2 - b, H2 - b], [W2 - b, -H2 + b]], [[W2, H2], [-W2, H2], [-W2 + b, H2 - b], [W2 - b, H2 - b]], [[-W2, H2], [-W2, -H2], [-W2 + b, -H2 + b], [-W2 + b, H2 - b]]];
      quads.forEach((q) => { const g = new T.ExtrudeGeometry(new T.Shape(q.map(([u, v]) => new T.Vector2(u, v))), { depth: d, bevelEnabled: false }); g.translate(0, 0, -d / 2); this.geo(g, mat, cx, cy, z); });
    }
    /** anel retangular de 4 caixas (quinas retas, montantes inteiros) */
    anel(w, h, b, d, cx, cy, z, mat) { this.caixa(b, h, d, cx - w / 2 + b / 2, cy, z, mat); this.caixa(b, h, d, cx + w / 2 - b / 2, cy, z, mat); this.caixa(w - 2 * b, b, d, cx, cy - h / 2 + b / 2, z, mat); this.caixa(w - 2 * b, b, d, cx, cy + h / 2 - b / 2, z, mat); }
    vidro(engine, w, h, x, y, z) { const v = engine._buildGlassPane ? engine._buildGlassPane(Math.max(0.02, w), Math.max(0.02, h)) : new this.T.Mesh(new this.T.PlaneGeometry(w, h), new this.T.MeshBasicMaterial({ color: 0xbfe2ec, transparent: true, opacity: 0.3 })); v.position.set(x, y, z); this.soltas.push(v); }
    fechar(grupo) {
      this.pecas375.forEach(({ ud, porMat }) => porMat.forEach((geos, mat) => { const m = new this.T.Mesh(geos.length > 1 ? juntar(this.T, geos) : geos[0], mat); m.castShadow = true; m.receiveShadow = true; Object.assign(m.userData, ud); grupo.add(m); }));
      /* [375ª F] folha que vai receber furos de verdade (fechadura retirada): as caixas retas da faixa da fechadura ficam separadas (js/portas-furos-reais.js recorta caixas) */
      if (Coletor.furar375) { const T = this.T, bb = new T.Box3(); this.porMat.forEach((gs) => gs.forEach((g) => { g.computeBoundingBox(); bb.union(g.boundingBox); }));
        this.porMat.forEach((gs, mat) => { const fica = []; gs.forEach((g) => { const b = g.boundingBox, reta = g.type === 'BoxGeometry' && !g.userData.girada375, y = bb.min.y + 1; if (reta && b.min.y < y + 0.13 && b.max.y > y - 0.13 && (b.min.x < bb.min.x + 0.13 || b.max.x > bb.max.x - 0.13)) { const m = new T.Mesh(g, mat); m.castShadow = m.receiveShadow = true; grupo.add(m); } else fica.push(g); }); if (fica.length) this.porMat.set(mat, fica); else this.porMat.delete(mat); }); }
      if (Coletor.semJuntar354) { this.porMat.forEach((geos, mat) => geos.forEach((g) => grupo.add(new this.T.Mesh(g, mat)))); this.soltas.forEach((s) => grupo.add(s)); return grupo; }   /* [354ª] planta 2D detalhada (portas-planta-2d-do-3d.js): uma malha por peça */
      this.porMat.forEach((geos, mat) => { const m = new this.T.Mesh(juntar(this.T, geos), mat); m.castShadow = true; m.receiveShadow = true; grupo.add(m); }); this.soltas.forEach((s) => grupo.add(s)); return grupo; }
  }
  function materiais(T, wf, cw, cor) {
    if (wf) { const b = new T.MeshBasicMaterial({ color: cw, wireframe: true }); return { alu: b, aluE: b, borr: b, cromo: b, pint: b, pintE: b, preto: b }; }
    const c = new T.Color(cor);
    return {
      alu: new T.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.12 }),   /* sem mapa de ambiente, metal alto fica escuro: alumínio anodizado fosco */
      aluE: new T.MeshStandardMaterial({ color: c.clone().multiplyScalar(0.78), roughness: 0.5, metalness: 0.12 }),
      borr: new T.MeshStandardMaterial({ color: 0x141414, roughness: 0.9, metalness: 0 }),
      cromo: new T.MeshStandardMaterial({ color: 0xc9ced6, roughness: 0.28, metalness: 0.85 }),
      pint: new T.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.08 }),
      pintE: new T.MeshStandardMaterial({ color: c.clone().multiplyScalar(0.86), roughness: 0.55, metalness: 0.08 }),
      preto: new T.MeshStandardMaterial({ color: 0x1b1c1e, roughness: 0.6, metalness: 0.2 }),
    };
  }

  // ─────────────────────────── vidraça de alumínio (contorno, guarnição, baguete) ───────────────────────────
  /** Vão de vidro de w × h (medidas do vão interno do caixilho), centro (cx, cy), caixilho de profundidade d centrado em z0.
   *  Vidro de 6 mm no meio; de FORA (+z): guarnição de EPDM de 0,5 cm; de DENTRO (−z): baguete de 1,4 cm (2 mm abaixo da face) + EPDM. */
  function vidraca(C, engine, M, w, h, cx, cy, z0, d, opc) {
    const o = opc || {}, bg = o.baguete != null ? o.baguete : 0.014, ep = o.borracha != null ? o.borracha : 0.005, fora = z0 + d / 2, dentro = z0 - d / 2;
    /* guarnição (EPDM) nas duas faces, encostada no vão */
    C.anel(w, h, ep, 0.006, cx, cy, fora - 0.006 - 0.0005, M.borr);
    /* baguete por dentro (2 mm mais fundo que a face) + guarnição entre ele e o vidro */
    C.anel(w, h, bg, d / 2 - 0.006 - 0.002, cx, cy, dentro + 0.002 + (d / 2 - 0.006 - 0.002) / 2, M.aluE);
    C.anel(w - 2 * bg, h - 2 * bg, ep, 0.005, cx, cy, z0 - 0.0055, M.borr);
    C.vidro(engine, w - 0.004, h - 0.004, cx, cy, z0);
  }
  /** Perfil de dentro (lado do prédio): perfil de 1 cm, vão (sulco) de 1,9 cm e a face do caixilho — desenhado como o sulco escuro na face. */
  function sulcoInterno(C, M, w, h, cx, cy, zFace) { const p = 0.01, s = 0.019; C.anel(w - 2 * p, h - 2 * p, s, 0.004, cx, cy, zFace + 0.0015, M.borr); }

  // ─────────────────────────── PORTA 4 (alumínio, vidro, haste, bandeira fixa) ───────────────────────────
  function folhaAluminio(T, engine, M, Wf, Hf, e, s, lado, opc) {   /* [354ª] opc = { semMacaneta, ferrolhos } (folha passiva das portas de 2 folhas) */
    opc = opc || {};
    const C = new Coletor(T), ct = Math.max(0.03, num(s.contorno, 0.08)), hs = Math.max(0.03, num(s.haste, 0.10)), yH = Math.max(ct + 0.2, Math.min(Hf - ct - 0.2, num(s.alturaHaste, 0.98) - 0.005)) - Hf / 2;
    C.anel(Wf, Hf, ct, e, 0, 0, 0, M.alu);                                                               /* caixilho de 8 cm */
    C.caixa(Wf - 2 * ct, hs, e, 0, yH, 0, M.alu);                                                        /* haste do meio, 10 cm */
    const wv = Wf - 2 * ct, hB = yH - hs / 2 - (-Hf / 2 + ct), hC = Hf / 2 - ct - (yH + hs / 2);
    vidraca(C, engine, M, wv, hB, 0, -Hf / 2 + ct + hB / 2, 0, e);
    vidraca(C, engine, M, wv, hC, 0, yH + hs / 2 + hC / 2, 0, e);
    /* [332ª] "Sobre a porta 4, deve ter uma opção para cobrir as partes de vidro com papel." — s.papelVidro: 'baixo' | 'cima' | 'ambos'
       (padrão: nenhum); a folha de papel fica colada no vidro, na face de dentro ('dentro'), de fora ('fora') ou nas duas, na cor escolhida
       (papel pardo, branco, jornal…) — opaca: não se vê através */
    const pv = s.papelVidro || 'nenhum';
    if (pv !== 'nenhum') {
      const corP = /^#[0-9a-f]{6}$/i.test(s.papelCor || '') ? parseInt(s.papelCor.slice(1), 16) : 0xe9dfc6, matP = M.papel331 || (M.papel331 = new T.MeshLambertMaterial({ color: corP, side: T.DoubleSide }));
      const faces = s.papelFace === 'fora' ? [1] : s.papelFace === 'ambas' ? [-1, 1] : [-1];
      const cola = (h, cy) => faces.forEach((f) => C.caixa(wv - 0.03, h - 0.03, 0.0008, 0, cy, f * 0.0036, matP));
      if (pv === 'baixo' || pv === 'ambos') cola(hB, -Hf / 2 + ct + hB / 2);
      if (pv === 'cima' || pv === 'ambos') cola(hC, yH + hs / 2 + hC / 2);
    }
    sulcoInterno(C, M, Wf, Hf, 0, 0, -e / 2 - 0.002);
    /* maçaneta de alavanca (2 faces) + espelho com cilindro, no montante livre, logo acima da haste */
    const xm = -lado * (Wf / 2 - ct / 2), ym = yH + hs / 2 + 0.06;
    if (opc.ferrolhos) [Hf / 2 - 0.12, -Hf / 2 + 0.12].forEach((y) => { C.caixa(0.022, 0.16, 0.006, xm, y, -e / 2 - 0.003, M.cromo); C.peca({ ferrolho375: Math.sign(y) }, () => { C.cil(0.004, 0.05, xm, y + Math.sign(y) * 0.1 - Math.sign(y) * 0.02, -e / 2 - 0.006, M.cromo, 'y', 8); C.caixa(0.012, 0.012, 0.012, xm, y, -e / 2 - 0.01, M.cromo); }); });   /* [354ª] ferrolhos de embutir (passiva) */
    if (!opc.semMacaneta) [-1, 1].forEach((k) => {
      C.peca(MAC375('espelho', xm, ym, e, lado), () => { C.caixa(0.026, 0.16, 0.006, xm, ym - 0.03, k * (e / 2 + 0.003), M.cromo); C.cil(0.008, 0.004, xm, ym - 0.085, k * (e / 2 + 0.008), M.latao || M.cromo, 'z', 12); });
      C.peca(MAC375('alavanca', xm, ym, e, lado), () => { C.cil(0.009, 0.05, xm, ym, k * (e / 2 + 0.03), M.cromo, 'z', 12); C.caixa(0.12, 0.016, 0.016, xm + lado * 0.055, ym, k * (e / 2 + 0.055), M.cromo); });
    });
    /* 3 dobradiças de alumínio na borda da dobradiça */
    [-Hf / 2 + 0.2, 0, Hf / 2 - 0.2].forEach((y) => C.cil(0.009, 0.1, lado * (Wf / 2 + 0.004), y, e / 2 - 0.006, M.aluE, 'y', 10));
    return C.fechar(new T.Group());
  }
  /** [270ª] alturas (no referencial da folha, centro) das dobradiças da Porta 5 */
  function dobradicasY(s, Hf) { const nD = Math.max(2, Math.min(5, Math.round(num(s.dobradicas, 3)))), out = []; for (let i = 0; i < nD; i++) out.push(-Hf / 2 + 0.25 + i * (Hf - 0.5) / (nD - 1)); return out; }
  // ─────────────────────────── PORTA 5 (metal amarela, 2 folhas, X em relevo) ───────────────────────────
  /** painel estampado em X: pirâmide rasa (4 triângulos) de w × h, altura a, na face z */
  function piramide(C, w, h, a, x, y, z, mat, sinal) {
    const T = C.T, W2 = w / 2, H2 = h / 2, s = sinal || 1, A = [0, 0, s * a], c = [[-W2, -H2, 0], [W2, -H2, 0], [W2, H2, 0], [-W2, H2, 0]], pos = [];
    for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4]; if (s > 0) pos.push(...p, ...q, ...A); else pos.push(...q, ...p, ...A); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); C.geo(g, mat, x, y, z);
  }
  /* [330ª] (as nervuras em X da 329ª saíram: o relevo verdadeiro é a chapa em pirâmide rasa, logo abaixo) */
  /** [330ª] "Sobre a porta 5, o 'X', não é um 'X' na porta é um relevo que se assemelha a um 'X'. O ponto de encontro entre os dois traços
     do 'X' fica um pouco mais em relevo como uma pirâmide com baixa altura cuja base não existe, só fica as faces das laterais dessa
     pirâmide." — a chapa do painel É a pirâmide: 4 faces triangulares do contorno do painel até o vértice no centro (saltado `a`), sem a
     base (não há chapa plana atrás). O verso é a mesma chapa vista por trás (côncava), afastada a espessura `esp`. As 4 arestas que sobem
     dos cantos até o vértice formam o "X" que se vê na porta — com luz, cada face fica num tom diferente (como nas fotos). */
  function chapaPiramide(C, w, h, a, esp, x, y, z, matF, matV, sent) {
    /* [331ª] "Sobre a porta 5, o topo da pirâmide fica para o outro lado (lado de fora)." — sent = −1 (padrão agora): o vértice sai para o
       −z da folha (o lado de fora, o mesmo das dobradiças/abertura); o verso côncavo fica do lado de dentro */
    const sg = sent === 1 ? 1 : -1;
    piramide(C, w, h, a, x, y, z, matF, sg);                                   /* face convexa (o vértice para o lado de fora) */
    const T = C.T, W2 = w / 2, H2 = h / 2, A = [0, 0, sg * (a - esp)], zb = -sg * esp, c = [[-W2, -H2, zb], [W2, -H2, zb], [W2, H2, zb], [-W2, H2, zb]], pos = [];
    for (let i = 0; i < 4; i++) { const p = c[i], q = c[(i + 1) % 4]; if (sg > 0) pos.push(...q, ...p, ...A); else pos.push(...p, ...q, ...A); }   /* verso côncavo, voltado para o outro lado */
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); C.geo(g, matV, x, y, z);
  }
  /** [325ª] "Deve ser possível habilitar/desabilitar o painel de cima [...] A lógica da altura dos painéis deve funcionar de tal jeito que o do
     meio se ajuste. Do mesmo modo com o painel de cima e o do meio." — de baixo para cima: o de BAIXO e o de CIMA têm a altura escolhida e o
     do MEIO fica com o que sobra (sem o de cima, o do meio vai até o quadro de cima); nenhum fica menor que 10 cm. */
  function alturasPaineis(s, Hf) {
    const ct = Math.max(0.02, num(s.contorno, 0.05)), cima = s.painelCimaAtivo !== false, n = cima ? 3 : 2, livre = Hf - (n + 1) * ct, MIN = 0.1;
    let pb = Math.max(MIN, num(s.painelBaixo, 1.037)), pc = cima ? Math.max(MIN, num(s.painelCima, 0.40)) : 0;
    if (pb + pc + MIN > livre) { const k = (livre - MIN) / Math.max(1e-6, pb + pc); pb *= k; pc *= k; }
    return { ct, cima, pb, pm: livre - pb - pc, pc, livre };
  }
  function folhaAmarelaX(T, M, Wf, Hf, e, s, lado, ativa, engine) {
    const C = new Coletor(T), A = alturasPaineis(s, Hf), ct = A.ct, pb = A.pb, pm = A.pm, rel = Math.max(0, num(s.relevo, 0.014));
    const wp = Wf - 2 * ct, esp = 0.0015;
    /* quadro de 5 cm (montantes e travessas) e as 3 (ou 2) chapas estampadas */
    const ys = A.cima ? [-Hf / 2 + ct, -Hf / 2 + ct + pb, -Hf / 2 + 2 * ct + pb, -Hf / 2 + 2 * ct + pb + pm, -Hf / 2 + 3 * ct + pb + pm, Hf / 2 - ct]
      : [-Hf / 2 + ct, -Hf / 2 + ct + pb, -Hf / 2 + 2 * ct + pb, Hf / 2 - ct];
    C.caixa(ct, Hf, e, -Wf / 2 + ct / 2, 0, 0, M.pint); C.caixa(ct, Hf, e, Wf / 2 - ct / 2, 0, 0, M.pint);
    const travessas = A.cima ? [[-Hf / 2, ys[0]], [ys[1], ys[2]], [ys[3], ys[4]], [ys[5], Hf / 2]] : [[-Hf / 2, ys[0]], [ys[1], ys[2]], [ys[3], Hf / 2]];
    travessas.forEach(([a, b]) => C.caixa(wp, b - a, e, 0, (a + b) / 2, 0, M.pint));
    const paineis = A.cima ? [[ys[0], ys[1]], [ys[2], ys[3]], [ys[4], ys[5]]] : [[ys[0], ys[1]], [ys[2], ys[3]]];
    /* [325ª] "Ao habilitar o 'Postigo (vidro na folha)', o vidro não está cruzando o metal da porta." — o postigo agora É o painel do meio:
       aro de 3 cm atravessando a folha toda e o vidro no meio da espessura (dá para ver através), no lugar da chapa estampada */
    const comPostigo = s.postigo === true, iPost = 1;
    paineis.forEach(([a, b], ip) => {
      const h = b - a, y = (a + b) / 2;
      if (comPostigo && ip === iPost) {
        const ar = 0.03; C.anel(wp, h, ar, e, 0, y, 0, M.pint); C.anel(wp - 2 * ar, h - 2 * ar, 0.008, 0.012, 0, y, e / 2 - 0.006, M.borr || M.pintE); C.anel(wp - 2 * ar, h - 2 * ar, 0.008, 0.012, 0, y, -e / 2 + 0.006, M.borr || M.pintE);
        if (engine && C.vidro) C.vidro(engine, wp - 2 * ar - 0.004, h - 2 * ar - 0.004, 0, y, 0); else C.caixa(wp - 2 * ar, h - 2 * ar, 0.006, 0, y, 0, M.vidro || M.pintE);
        return;
      }
      if (s.estampaX === 'relevo') {
        /* [330ª] relevo verdadeiro = a chapa estampada em pirâmide rasa (sem base): o painel não tem mais a chapa plana nem as nervuras da 329ª */
        const ap = Math.max(0.004, Math.min(0.12, num(s.alturaPiramide, 0.03))), z0 = -0.001;
        chapaPiramide(C, wp - 0.002, h - 0.002, ap, 0.0015, 0, y, -z0, M.pint, M.pintE, s.ladoPiramide === 'dentro' ? 1 : -1);
      } else {
        C.caixa(wp, h, e - 0.012, 0, y, 0, M.pintE);                                                     /* chapa (recuada 6 mm de cada face) */
        piramide(C, wp - 0.004, h - 0.004, rel, 0, y, (e - 0.012) / 2, M.pint, 1);                          /* X em relevo na frente */
        piramide(C, wp - 0.004, h - 0.004, rel * 0.6, 0, y, -(e - 0.012) / 2, M.pintE, -1);                 /* e o fundo da estampa atrás */
      }
      C.anel(wp, h, 0.006, esp + 0.004, 0, y, e / 2 - 0.004, M.pintE);                                    /* filete do quadro em volta da chapa */
    });
    /* dobradiças de 2 partes (4,1 + 4,1 cm, macho e fêmea), 3 por folha, na borda da dobradiça */
    /* [270ª] "A porta amarela deve aparecer as dobradiças de 8,2cm (divididas em duas partes de 4,1cm. Três em cada folha). Pois elas ficam
       soldadas sobre o marco da porta": a dobradiça de solda (tipo "gonzo") fica APARENTE na face, sobre a fresta entre a folha e o marco.
       A metade de CIMA (4,1 cm) é soldada na folha (aqui, gira junto); a de BAIXO é soldada no marco (construirPorta) — pino entre as duas. */
    for (const y of dobradicasY(s, Hf)) {
      const hd = num(s.dobAltura, 0.082), x = lado * (Wf / 2 + 0.0015), z = e / 2 + 0.004 + 0.0095 * 0.6;
      C.cil(0.0095, hd / 2 - 0.0008, x, y + hd / 4, z, M.pint, 'y', 14);                                   /* metade da folha */
      C.cil(0.0098, 0.002, x, y + hd / 2 - 0.0005, z, M.pintE, 'y', 14);                                   /* tampinha de cima */
      C.caixa(0.022, hd / 2 - 0.004, 0.004, x - lado * 0.011, y + hd / 4, e / 2 + 0.002, M.pintE);        /* cordão de solda na folha */
    }
    const xl = -lado * (Wf / 2 - ct / 2), yM = -Hf / 2 + 1.06;
    if (ativa) {
      [-1, 1].forEach((k) => {
        C.peca(MAC375('espelho', xl, yM, e, lado), () => { C.caixa(0.03, 0.2, 0.006, xl, yM - 0.04, k * (e / 2 + 0.003), M.cromo); C.cil(0.007, 0.004, xl, yM - 0.1, k * (e / 2 + 0.008), M.preto, 'z', 12); });
        C.peca(MAC375('alavanca', xl, yM, e, lado), () => { C.cil(0.009, 0.05, xl, yM, k * (e / 2 + 0.03), M.cromo, 'z', 12); C.caixa(0.11, 0.016, 0.016, xl + lado * 0.05, yM, k * (e / 2 + 0.055), M.cromo); });
      });
      C.caixa(0.003, 0.24, e - 0.008, -lado * (Wf / 2 + 0.0005), yM - 0.03, 0, M.cromo);                  /* testa da fechadura */
    } else {
      /* ferrolhos de embutir (em cima e embaixo) e a mata-junta que cobre a fresta entre as folhas */
      [Hf / 2 - 0.12, -Hf / 2 + 0.12].forEach((y) => C.caixa(0.02, 0.14, 0.006, xl, y, e / 2 + 0.003, M.cromo));
      C.caixa(0.03, Hf - 0.01, 0.004, -lado * (Wf / 2 + 0.012), 0, e / 2 + 0.002, M.pint);
    }
    return C.fechar(new T.Group());
  }


  // ─────────────────────────── [352ª] SISTEMA ANTIPÂNICO / CORTA-FOGO (Porta 4) ───────────────────────────
  /* Pedido literal: "Sobre a porta de vidro com alumínio, deve ter o sistema de porta 'corta fogo' como na foto." — na foto: barra
     antipânico horizontal na folha (lado de quem sai), placa "SAÍDA" verde em cima e a mola aérea que fecha a porta sozinha.
     Referências: NBR 11785 (barra antipânico: acionamento a 0,90–1,10 m do piso, abre empurrando no sentido da fuga), NBR 9077 (saídas de
     emergência: a porta abre no sentido do fluxo), NBR 13434-2 (placa S12 "SAÍDA": letras brancas sobre verde, fotoluminescente).
     Malhas: barra de empurrar (tubo Ø 3,2 cm a 7 cm da folha, de um mecanismo ao outro), 2 caixas de mecanismo, a lingueta/trinco vertical
     de cima, a mola aérea (corpo + braço) do lado para onde a folha abre e a placa SAÍDA na face de quem sai (acima do marco). */
  const TEX352 = {};
  function texSaida352(T) {
    if (TEX352.saida) return TEX352.saida;
    const c = document.createElement('canvas'); c.width = 256; c.height = 112; const g = c.getContext('2d');
    g.fillStyle = '#00873e'; g.fillRect(0, 0, 256, 112); g.strokeStyle = '#ffffff'; g.lineWidth = 4; g.strokeRect(5, 5, 246, 102);
    g.fillStyle = '#ffffff'; g.font = 'bold 54px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SAÍDA', 128, 58);
    const t = new T.CanvasTexture(c); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; return (TEX352.saida = t);
  }
  function antipanico352(T, wf, cw, el, f, s, sw, W, H, prof, z0, dPerfil) {
    const Mt = (cor, o) => wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : new T.MeshStandardMaterial(Object.assign({ color: cor, roughness: 0.35, metalness: 0.7 }, o || {}));
    const inox = Mt(0xc9cdd2), preto = Mt(0x1b1c1e, { metalness: 0.2, roughness: 0.6 }), corpoMola = Mt(0x9ea3a9, { metalness: 0.5 });
    const box = (pai, w, h, d, x, y, z, m) => { const k = new T.Mesh(new T.BoxGeometry(w, h, d), m); k.position.set(x, y, z); pai.add(k); return k; };
    const Wf = f.Wf, Hf = f.Hf, e = 0.037, hs = f.hingeSign, zE = -sw * (e / 2), zM = sw * (e / 2);   /* lado de quem empurra (sai) e lado para onde abre */
    const leaf = f.g, yB = -Hf / 2 + Math.max(0.9, Math.min(1.1, num(s.alturaHaste, 0.98))), xa = hs * (Wf / 2 - 0.1), xb = -hs * (Wf / 2 - 0.07);
    /* barra: 2 mecanismos (caixa 8 × 9 × 7 cm) e o tubo entre eles, a 7 cm da folha */
    [xa, xb].forEach((x) => box(leaf, 0.08, 0.09, 0.07, x, yB, zE - sw * 0.035, preto));
    const bar = new T.Mesh(new T.CylinderGeometry(0.016, 0.016, Math.abs(xb - xa), 16), inox); bar.rotation.z = Math.PI / 2; bar.position.set((xa + xb) / 2, yB, zE - sw * 0.07); leaf.add(bar);
    box(leaf, 0.02, Hf / 2 - 0.1, 0.012, xb, yB + (Hf / 2 - yB) / 2, zE - sw * 0.01, inox);    /* haste do trinco vertical (até o topo) */
    box(leaf, 0.04, 0.05, 0.03, xb, Hf / 2 - 0.03, zE - sw * 0.015, preto);                        /* trinco de cima */
    /* mola aérea (lado para onde abre): corpo 25 × 5 × 4,5 cm perto das dobradiças + braço articulado dobrado */
    box(leaf, 0.25, 0.05, 0.045, hs * (Wf / 2 - 0.2), Hf / 2 - 0.06, zM + sw * 0.0225, corpoMola);
    box(leaf, 0.24, 0.016, 0.012, hs * (Wf / 2 - 0.2) - hs * 0.12, Hf / 2 - 0.02, zM + sw * 0.05, preto);
    /* placa SAÍDA no marco, acima da porta, na face de quem sai */
    const q = new T.Group(); q.userData.parte = 'placaSaida352';
    const placa = new T.Mesh(new T.BoxGeometry(0.36, 0.16, 0.02), wf ? Mt(0) : [Mt(0x00873e, { metalness: 0 }), Mt(0x00873e, { metalness: 0 }), Mt(0x00873e, { metalness: 0 }), Mt(0x00873e, { metalness: 0 }),
      new T.MeshStandardMaterial({ map: texSaida352(T), emissive: 0x0b3d1f, emissiveMap: texSaida352(T), emissiveIntensity: 0.6, roughness: 0.5 }), new T.MeshStandardMaterial({ map: texSaida352(T), emissive: 0x0b3d1f, emissiveMap: texSaida352(T), emissiveIntensity: 0.6, roughness: 0.5 })]);
    placa.position.set(0, H + 0.12, -sw * (prof / 2 + 0.012)); if (sw > 0) placa.rotation.y = Math.PI; q.add(placa);
    box(q, 0.02, 0.06, 0.02, 0, H + 0.03, -sw * (prof / 2 + 0.012), preto);
    return q;
  }
  /* [352ª] a mola fecha a porta sozinha: aberta há mais de 4 s (sem ninguém segurando), volta devagar (25°/s) */
  function molaFecha352(engine) {
    const portas = engine.mapData && engine.mapData.portas; if (!portas) return; const agora = performance.now();
    for (const el of portas) {
      if (!el || el.tipo !== 'aluminio_vidro_bandeira') continue; const c352 = cfgDe(el); if (!(c352.antipanico352 || el.antipanico352) || c352.molaFecha352 === false || el.molaFecha352 === false) continue;
      const ab = el.aberta || (el.anguloAbertura != null && +el.anguloAbertura > 0);
      if (!ab) { el._abertaDesde352 = 0; continue; }
      if (!el._abertaDesde352) { el._abertaDesde352 = agora; continue; }
      if (agora - el._abertaDesde352 > 4000) { el._abertaDesde352 = 0; el._velocidadeGrausPorSeg = 25; el.aberta = false; if (el.anguloAbertura != null) el.anguloAbertura = 0; }
    }
  }
  // ─────────────────────────── montagem das portas no motor ───────────────────────────
  /** [325ª] "O giro das folhas da porta deve ser no eixo das dobradiças. Atualmente, está fora do eixo de giro das dobradiças." — a folha gira
     em volta do PINO da dobradiça (que fica na face da frente, um pouco para fora da borda), não da borda no meio da espessura.
     pino = { dx: além da borda (m), dz: à frente do meio da folha (m) }. */
  function poseFolhaPino(c, ang, largura, hingeSign, phi, rotY, sw, pino) {
    const ax = Math.cos(ang), az = Math.sin(ang), nx = -Math.sin(ang), nz = Math.cos(ang), dx = (pino && pino.dx) || 0, dz = ((pino && pino.dz) || 0) * (sw < 0 ? -1 : 1);
    const ux = hingeSign * (largura / 2 + dx), Px = c.x + ax * ux + nx * dz, Pz = c.z + az * ux + nz * dz;   /* o pino no mundo */
    const th = hingeSign * phi * sw, lx = -ux, lz = -dz, rx = lx * Math.cos(th) + lz * Math.sin(th), rz = -lx * Math.sin(th) + lz * Math.cos(th);
    return { x: Px + ax * rx + nx * rz, z: Pz + az * rx + nz * rz, rotY: rotY + th };
  }
  function poseFolha(c, ang, largura, hingeSign, phi, rotY, sw) {
    const ax = Math.cos(ang), az = Math.sin(ang), px = -Math.sin(ang) * sw, pz = Math.cos(ang) * sw;
    const hx = c.x + ax * hingeSign * (largura / 2), hz = c.z + az * hingeSign * (largura / 2);
    const v0x = -hingeSign * ax * (largura / 2), v0z = -hingeSign * az * (largura / 2), v1x = px * (largura / 2), v1z = pz * (largura / 2);
    return { x: hx + Math.cos(phi) * v0x + Math.sin(phi) * v1x, z: hz + Math.cos(phi) * v0z + Math.sin(phi) * v1z, rotY: rotY + hingeSign * phi * sw };
  }
  function construirPorta(engine, el, mapData) {
    const T = engine.THREE, m = PORTAS[el.tipo], s = cfgDe(el), wf = engine.mode === 'wireframe', cw = 0x78c8ff;
    const pos = window.Mapping ? Mapping.resolveDoorWindowPos(mapData, el) : { x: el.x, y: el.y, angulo: el.angulo || 0 };
    const parede = el.parentWallId ? (mapData.walls || []).find((w) => w.id === el.parentWallId) : null;
    const aP = mapData.alturaPiso || 2.8, pisoY = ((parede ? parede.piso : el.piso) || 0) * aP, baseY = pisoY + (el.elevacaoBase || 0) + (el.alturaPeitoril || 0);
    const W = el.largura || m.preset.largura, H = el.altura || m.preset.altura, prof = Math.max(0.035, Math.min(0.6, (parede && parede.espessura) || 0.12));
    const ang = pos.angulo || 0, rotY = window.objAnguloToRotY ? objAnguloToRotY(ang) : -ang, px = -Math.sin(ang), pz = Math.cos(ang);
    const hs = el.abertura === 'esquerda' ? -1 : 1, sw = el.sentidoAbertura === 'tras' ? -1 : 1;
    const cor = el.colorRGB ? (el.colorRGB[0] << 16) | (el.colorRGB[1] << 8) | el.colorRGB[2] : m.cor, M = materiais(T, wf, cw, cor);
    const C = new Coletor(T), folhas = [], extras = [];   /* [270ª] extras = bandeira móvel e alavanca (grupos próprios, entram no quadro) */
    let zF;
    if (EXT[el.tipo] && EXT[el.tipo].montar) {   /* [354ª] portas novas (js/objetos/portas-novas-354.js) usando as mesmas peças */
      Coletor.furar375 = !!(window.FechaduraFolha375 && FechaduraFolha375.vaiFurar(el));
      try { zF = EXT[el.tipo].montar({ T, engine, el, s, M, C, folhas, extras, W, H, prof, hs, sw, wf, cw, baseY, H4: HELP }); } finally { Coletor.furar375 = false; }
    } else if (el.tipo === 'aluminio_vidro_bandeira') {
      /* marco de perfil 2,5 × 3,7 cm rente à face de fora; travessa entre a folha e a bandeira; bandeira fixa com moldura em 45° */
      const p = num(s.perfil, 0.025), d = num(s.prof, 0.037), z0 = prof / 2 - d / 2, hF = Math.min(H - 0.15, num(s.folhaAltura, 2.13)), folga = 0.004;
      C.caixa(p, H, d, -W / 2 + p / 2, H / 2, z0, M.alu); C.caixa(p, H, d, W / 2 - p / 2, H / 2, z0, M.alu); C.caixa(W - 2 * p, p, d, 0, H - p / 2, z0, M.alu);
      const yT = hF + folga; C.caixa(W - 2 * p, p, d, 0, yT + p / 2, z0, M.alu);                              /* travessa (topo da folha) */
      const hb = H - p - (yT + p), wb = W - 2 * p;
      /* [270ª] "A bandeira da porta de perfil de alumínio com vidro também [abre e fecha]. Há uma alavanca … próximo às dobradiças que permite
         controlar a bandeira de cima": a bandeira virou MAXIM-AR (articulada em cima, abre a parte de baixo para fora) e é comandada pela
         ALAVANCA na travessa, do lado das dobradiças (E / clique nela ou na bandeira) */
      extras.push(...bandeiraMaximAr(T, engine, M, el, 'bandeiraAberta', wb - 0.006, hb - 0.006, d - 0.008, 0.024, 0.014, 0.005, H - p - 0.003, z0, wb, 30));
      extras.push(alavancaBandeira(T, M, el, 'bandeiraAberta', hs * (W / 2 - p - 0.07), yT + p / 2, z0 - d / 2 - 0.004));
      sulcoInterno(C, M, W, H, 0, H / 2, z0 - d / 2 - 0.002);
      [-1, 1].forEach((k) => C.caixa(W + 0.02, 0.01, 0.01, 0, 0.005, z0 + k * 0.012, M.aluE));                /* soleira de alumínio */
      const Wf = W - 2 * p - 2 * folga, e = d;
      zF = z0;
      folhas.push({ g: folhaAluminio(T, engine, M, Wf, hF - folga, e, s, hs), Wf, Hf: hF - folga, yF0: folga, hingeSign: hs, principal: true });
      if (s.antipanico352 || el.antipanico352) try { extras.push(antipanico352(T, wf, cw, el, folhas[folhas.length - 1], s, sw, W, H, prof, z0, d)); } catch (e2) { console.warn('[antipânico 352]', e2); }
    } else {
      /* Porta 5: marco de 3 cm (laterais e em cima) da profundidade da parede; 2 folhas de chapa com quadro de 5 cm */
      const mc = Math.max(0.01, num(s.marco, 0.03)), pm = prof + 0.004, e = 0.04, folga = 0.01, gap = 0.003;
      C.caixa(mc, H, pm, -W / 2 + mc / 2, H / 2, 0, M.pintE); C.caixa(mc, H, pm, W / 2 - mc / 2, H / 2, 0, M.pintE); C.caixa(W - 2 * mc, mc, pm, 0, H - mc / 2, 0, M.pintE);
      C.caixa(0.012, H - mc, 0.02, -W / 2 + mc + 0.006, (H - mc) / 2, prof / 2 - 0.004 - 0.01, M.pintE); C.caixa(0.012, H - mc, 0.02, W / 2 - mc - 0.006, (H - mc) / 2, prof / 2 - 0.004 - 0.01, M.pintE);   /* batentes */
      const Wf = (W - 2 * mc - 3 * gap) / 2, Hf = H - mc - folga - gap; zF = prof / 2 - e / 2 - 0.002;
      s.postigo = el.postigo === true;   /* [325ª] o postigo é montado dentro da folha (ver folhaAmarelaX) */
      [hs, -hs].forEach((lado, i) => folhas.push({ g: folhaAmarelaX(T, M, Wf, Hf, e, s, lado, i === 0, engine), Wf, Hf, yF0: folga, hingeSign: lado, principal: i === 0, centro: lado * (W / 2 - mc - gap - Wf / 2), pino: { dx: 0.0015, dz: e / 2 + 0.0097 } }));
      /* [270ª] metade de BAIXO das dobradiças, soldada no marco (aparente na face), com o pino */
      const hd = num(s.dobAltura, 0.082), zD = prof / 2 + 0.004 * 0 + 0.0095 * 0.6 + 0.002;
      [hs, -hs].forEach((lado) => dobradicasY(s, Hf).forEach((yl) => {
        const x = lado * (W / 2 - mc - gap / 2 - 0.0015 + 0.0015), y = folga + Hf / 2 + yl;
        C.cil(0.0095, hd / 2 - 0.0008, x, y - hd / 4, zD, M.pint, 'y', 14);
        C.cil(0.0098, 0.002, x, y - hd / 2 + 0.0005, zD, M.pintE, 'y', 14);
        C.cil(0.0034, hd + 0.003, x, y, zD, M.cromo, 'y', 10);                                         /* pino */
        C.caixa(0.016, hd / 2 - 0.004, 0.004, x + lado * 0.009, y - hd / 4, prof / 2 + 0.003, M.pintE); /* cordão de solda no marco */
      }));
    }
    const quadro = C.fechar(new T.Group()); extras.forEach((x) => quadro.add(x)); quadro.position.set(pos.x, baseY, pos.y); quadro.rotation.y = rotY; engine._group.add(quadro);
    const half = { x: W / 2, y: H / 2, z: prof / 2 + 0.05 }, pPos = { x: pos.x, y: baseY + H / 2, z: pos.y };
    const pickQ = { id: el.id, type: 'porta', ref: el, pos: pPos, center: pPos, radius: Math.max(W, H) / 2, obb: { half, rotY } };
    engine.pickables.push(pickQ); quadro.traverse((o) => { if (o.isMesh) { o.userData.pick = pickQ; engine._pickMeshes.push(o); } });
    if (!engine._doorRuntime) engine._doorRuntime = new Map();
    const alvo = (el.anguloAbertura != null) ? Math.max(0, Math.min(135, +el.anguloAbertura)) : (el.aberta ? 90 : 0), phi = alvo * Math.PI / 180;
    let rt = null;
    folhas.forEach((f) => {
      const ax = Math.cos(ang), az = Math.sin(ang), cl = f.centro || 0, c = { x: pos.x + ax * cl + px * zF, z: pos.y + az * cl + pz * zF }, yF = baseY + f.yF0 + f.Hf / 2;
      const ab = f.principal ? phi : presa375(el) ? 0 : ((s.ambasFolhas !== false && el.ambasFolhas !== false) ? phi : Math.max(0, Math.min(90, +el.anguloFolha2 || 0)) * Math.PI / 180),   /* [354ª] 2ª folha aberta sozinha já nasce aberta */ p = f.pino ? poseFolhaPino(c, ang, f.Wf, f.hingeSign, ab, rotY, sw, f.pino) : poseFolha(c, ang, f.Wf, f.hingeSign, ab, rotY, sw);
      f.g.position.set(p.x, yF, p.z); f.g.rotation.y = p.rotY; engine._group.add(f.g);
      const pk = { id: el.id, type: 'porta', ref: el, pos: { x: p.x, y: yF, z: p.z }, center: null, radius: Math.max(f.Wf, f.Hf) / 2, obb: { half: { x: f.Wf / 2, y: f.Hf / 2, z: 0.03 }, rotY: p.rotY } };
      pk.center = pk.pos; engine.pickables.push(pk); f.g.traverse((o) => { if (o.isMesh) { o.userData.pick = pk; engine._pickMeshes.push(o); } }); f.g.userData.pick = pk;
      const info = { pos: { x: c.x, y: c.z, angulo: ang }, largura: f.Wf, altura: f.Hf, baseY: yF - f.Hf / 2, rotY, sw, pino: f.pino || null, hingeSign: f.hingeSign };
      if (f.principal) rt = { leafMesh: f.g, pivotInfo: info, manetaMesh: null, anguloAtualAnim: alvo, esq265: true, pino325: f.pino ? { mesh: f.g, info } : null };
      else if (rt) rt.folha2_265 = { mesh: f.g, info, hingeSign: f.hingeSign, ang: ab * 180 / Math.PI };
    });
    if (rt) engine._doorRuntime.set(el.id, rt);
  }
  /** 2ª folha da Porta 5: acompanha a principal ("Abrir as duas folhas", padrão) */
  function animarFolha2(engine, dt) {
    const portas = engine.mapData && engine.mapData.portas; if (!portas || !engine._doorRuntime) return;
    for (const el of portas) {
      if (el.tipo !== 'metal_amarela_x' && !(EXT[el.tipo] && EXT[el.tipo].dupla)) continue; const rt = engine._doorRuntime.get(el.id); if (!rt) continue;   /* [354ª] + portas novas de 2 folhas */
      if (rt.pino325 && Number.isFinite(rt.anguloAtualAnim)) { const I = rt.pino325.info, p = poseFolhaPino({ x: I.pos.x, z: I.pos.y }, I.pos.angulo, I.largura, I.hingeSign, rt.anguloAtualAnim * Math.PI / 180, I.rotY, I.sw, I.pino); rt.pino325.mesh.position.set(p.x, I.baseY + I.altura / 2, p.z); rt.pino325.mesh.rotation.y = p.rotY; const pk = rt.pino325.mesh.userData.pick; if (pk) { pk.pos = { x: p.x, y: I.baseY + I.altura / 2, z: p.z }; pk.center = pk.pos; if (pk.obb) pk.obb.rotY = p.rotY; } }
      if (!rt.folha2_265) continue;
      const F = rt.folha2_265, s = cfgDe(el), alvo = presa375(el) ? 0 : (s.ambasFolhas !== false && el.ambasFolhas !== false) ? (Number.isFinite(rt.anguloAtualAnim) ? rt.anguloAtualAnim : 0) : Math.max(0, Math.min(90, +el.anguloFolha2 || 0));
      if (Math.abs(alvo - F.ang) < 0.01) { F._t329 = 0; continue; }
      if (!F.mesh.userData._solta355 && window.Assador && Assador.soltarNo354) { F.mesh.userData._solta355 = true; try { Assador.soltarNo354(engine, F.mesh, el); } catch (e) { /* ignora */ } }   /* [355ª] 2ª folha sai da malha fundida antes de se mexer (sem "porta dupla") */ const d = alvo - F.ang, tR = performance.now(), dR = F._t329 ? Math.min(0.25, (tR - F._t329) / 1000) : 0; F._t329 = tR; F.ang += Math.sign(d) * Math.min(Math.abs(d), 200 * Math.max(0.016, dt || 0, dR));   /* [329ª] tempo real (PC lento) */
      const I = F.info, p = I.pino ? poseFolhaPino({ x: I.pos.x, z: I.pos.y }, I.pos.angulo, I.largura, F.hingeSign, F.ang * Math.PI / 180, I.rotY, I.sw, I.pino) : poseFolha({ x: I.pos.x, z: I.pos.y }, I.pos.angulo, I.largura, F.hingeSign, F.ang * Math.PI / 180, I.rotY, I.sw);
      F.mesh.position.set(p.x, I.baseY + I.altura / 2, p.z); F.mesh.rotation.y = p.rotY;
      const pk = F.mesh.userData.pick; if (pk) { pk.pos = { x: p.x, y: I.baseY + I.altura / 2, z: p.z }; pk.center = pk.pos; if (pk.obb) pk.obb.rotY = p.rotY; }
    }
  }

  // ─────────────────────────── [270ª] BANDEIRA MAXIM-AR MÓVEL + ALAVANCA DE COMANDO ───────────────────────────
  window.addEventListener('od:motor-fechado', () => BAND.forEach((it) => { let p = it.g; while (p && p.parent) p = p.parent; if (!p || !p.isScene) BAND.delete(it); }));   /* [379ª] a folha continuava presa ao caixilho dela, e o teste "sem pai" nunca a soltava: toda bandeira de toda visita ficava na lista, percorrida a cada quadro */
  const BAND = new Set();   /* { g (folha da bandeira), bracos[], lev, el, chave, max, k } */
  /** Folha maxim-ar (articulada em cima, no y = yTopo) + 2 braços de articulação; devolve [folha, braço, braço]. */
  function bandeiraMaximAr(T, engine, M, el, chave, wB, hB, dB, mb, mi, br, yTopo, z0, wVao, maxGraus) {
    const B = new Coletor(T);
    B.mitrada(wB, hB, mb, dB, 0, -hB / 2, 0, M.alu);
    B.mitrada(wB - 2 * mb, hB - 2 * mb, mi, dB - 0.004, 0, -hB / 2, -0.002, M.aluE);
    B.anel(wB - 2 * mb - 2 * mi, hB - 2 * mb - 2 * mi, br, 0.006, 0, -hB / 2, 0, M.borr);
    B.vidro(engine, wB - 2 * mb - 2 * mi - 2 * br, hB - 2 * mb - 2 * mi - 2 * br, 0, -hB / 2, 0);
    B.caixa(0.012, 0.06, 0.02, wB / 2 - mb / 2, -hB * 0.55, -dB / 2 - 0.01, M.preto);   /* fecho de alavanca na lateral */
    const g = B.fechar(new T.Group()); g.position.set(0, yTopo, z0);
    const max = Math.max(0, Math.min(60, +maxGraus || 30)) * Math.PI / 180, k = el[chave] ? 1 : 0;
    g.rotation.x = -max * k; g.userData.bandeira270 = { el, chave };
    const bracos = [-1, 1].map((sg) => { const b = new T.Mesh(new T.BoxGeometry(0.012, 0.004, 1), M.cromo); b.userData.bandeira270 = { el, chave }; b.userData.lado = sg; return b; });
    const it = { g, bracos, el, chave, max, k, hB, wVao, yTopo, z0 }; BAND.add(it); g.userData.band270 = it; poseBand(it);
    return [g].concat(bracos);
  }
  /** Alavanca de comando (punho de 12 cm num eixo): para baixo = bandeira fechada; girada 90° = aberta. */
  function alavancaBandeira(T, M, el, chave, x, y, z) {
    const C = new Coletor(T);
    C.caixa(0.05, 0.05, 0.006, 0, 0, 0, M.aluE);                       /* espelho */
    C.cil(0.008, 0.018, 0, 0, -0.01, M.cromo, 'z', 12);                /* eixo */
    C.caixa(0.016, 0.12, 0.012, 0, -0.06, -0.02, M.preto);             /* punho */
    C.caixa(0.02, 0.025, 0.016, 0, -0.115, -0.02, M.preto);
    const g = C.fechar(new T.Group()); g.position.set(x, y, z); g.userData.bandeira270 = { el, chave };
    g.traverse((o) => { if (o.isMesh) o.userData.bandeira270 = { el, chave }; });
    BAND.forEach((it) => { if (it.el === el && it.chave === chave) it.lev = g; });
    g.rotation.z = (el[chave] ? 1 : 0) * Math.PI / 2;
    return g;
  }
  /** [330ª] "Sobre o objeto Janela do tipo 'Esquadria de alumínio com vidro', a haste com alavanca que controla a bandeira é diferente. A
     alavanca fica na parte do meio (das três partes da estrutura, a bandeira é a terceira parte de baixo para cima) e com uma haste vai até
     o meio da bandeira ligada a uma estrutura semelhante a uma alavanca também. O mecanismo funciona assim, mexe na alavanca na parte do meio
     e a bandeira se mexe de acordo. O movimento é transmitido pela haste que liga as duas partes."
     Comando por haste: a ALAVANCA fica na haste do meio (o punho na altura da mão, na parte do meio); dela sobe uma HASTE vertical (guiada
     por duas presilhas) pelo meio da esquadria até perto da bandeira; no alto, um BRAÇO articulado (a "alavanca de cima") liga a ponta da
     haste ao meio do perfil de baixo da bandeira. Girar a alavanca empurra a haste para cima, o braço gira e abre a bandeira — e vice-versa
     (abrir pelo painel/clique na bandeira move a alavanca e a haste juntos). O braço tem comprimento fixo: a posição da haste sai da
     posição da bandeira (cinemática de biela). */
  function comandoHaste330(T, M, it, xL, yL, zIn) {
    const el = it.el, chave = it.chave, ud = { el, chave }, marcar = (o) => { o.userData.bandeira270 = ud; o.traverse && o.traverse((q) => { if (q.isMesh) q.userData.bandeira270 = ud; }); return o; };
    const g = new T.Group();
    /* alavanca: espelho, eixo, punho (para baixo = fechada; 90° = aberta) e a manivela que puxa a haste */
    const L = new Coletor(T); L.caixa(0.05, 0.07, 0.006, 0, 0, 0, M.aluE); L.cil(0.008, 0.018, 0, 0, -0.01, M.cromo, 'z', 12);
    const espelho = marcar(L.fechar(new T.Group())); espelho.position.set(xL, yL, zIn + 0.009); g.add(espelho);
    const P = new Coletor(T); P.caixa(0.016, 0.12, 0.012, 0, -0.06, 0, M.preto); P.caixa(0.02, 0.025, 0.016, 0, -0.115, 0, M.preto); P.caixa(0.012, 0.045, 0.008, 0, 0.022, 0.004, M.cromo);   /* punho + manivela */
    const lev = marcar(P.fechar(new T.Group())); lev.position.set(xL, yL, zIn - 0.002); g.add(lev);
    /* haste vertical (Ø 8 mm) e o braço de cima (chato, 2 × 0,5 cm) — escalados em z (comprimento) a cada pose */
    const haste = marcar(new T.Mesh(new T.CylinderGeometry(0.004, 0.004, 1, 10), M.cromo)); g.add(haste);
    const braco = marcar(new T.Mesh(new T.BoxGeometry(0.02, 0.005, 1), M.cromo)); g.add(braco);
    const pinoA = marcar(new T.Mesh(new T.CylinderGeometry(0.006, 0.006, 0.02, 10), M.cromo)); pinoA.rotation.z = Math.PI / 2; g.add(pinoA);
    const pinoB = pinoA.clone(); marcar(pinoB); g.add(pinoB);
    const sup = marcar(new T.Mesh(new T.BoxGeometry(0.03, 0.02, 0.016), M.aluE)); g.add(sup);   /* suporte do braço no perfil da bandeira */
    const guias = [0, 1].map(() => { const q = marcar(new T.Mesh(new T.BoxGeometry(0.024, 0.012, 0.016), M.aluE)); g.add(q); return q; });
    const ponto2 = (a) => { const qy = -it.hB + 0.012, qz = -0.02 - 0.006, c = Math.cos(a), sn = Math.sin(a); return { y: it.yTopo + qy * c + qz * sn, z: it.z0 - qy * sn + qz * c }; };
    const dzMax = Math.abs(ponto2(it.max).z - zIn), Lk = Math.max(0.12, dzMax * 1.3), p20 = ponto2(0), yTop0 = p20.y - Math.sqrt(Math.max(1e-6, Lk * Lk - (p20.z - zIn) * (p20.z - zIn)));
    const yBase0 = yL + 0.03, Lr = Math.max(0.05, yTop0 - yBase0);
    guias[0].position.set(xL, yBase0 + 0.05, zIn + 0.004); guias[1].position.set(xL, yTop0 - 0.06, zIn + 0.004);
    const vA = new T.Vector3(), vB = new T.Vector3();
    it.cmd330 = (a, k) => {
      const p2 = ponto2(a), dz = p2.z - zIn, yTop = p2.y - Math.sqrt(Math.max(1e-6, Lk * Lk - dz * dz)), sobe = yTop - yTop0;
      lev.rotation.z = k * Math.PI / 2;
      haste.scale.set(1, Lr, 1); haste.position.set(xL, yBase0 + sobe + Lr / 2, zIn);
      vA.set(xL, yTop, zIn); vB.set(xL, p2.y, p2.z); pinoA.position.copy(vA); pinoB.position.copy(vB); sup.position.set(xL, p2.y + 0.004, p2.z + 0.004); sup.rotation.x = -a;
      braco.position.copy(vA).add(vB).multiplyScalar(0.5); braco.scale.set(1, 1, vA.distanceTo(vB));
    };
    /* o braço aponta de A para B girando só em x (o comando fica no plano x = xL) */
    it.cmd330 = ((f) => (a, k) => { f(a, k); const dy = vB.y - vA.y, dz = vB.z - vA.z; braco.rotation.set(-Math.atan2(dy, dz), 0, 0); })(it.cmd330);
    it.cmd330(it.max * it.k, it.k);
    return g;
  }
  function poseBand(it) {
    const a = it.max * it.k; it.g.rotation.x = -a;
    const L = it.hB * 0.55, yA = it.yTopo - L * 0.2, comp = Math.max(0.001, L * Math.sin(a) + 0.02);
    it.bracos.forEach((b) => { b.visible = a > 0.01; b.scale.set(1, 1, comp); b.position.set(b.userData.lado * (it.wVao / 2 - 0.012), yA, it.z0 + comp / 2 - 0.01); });
    if (it.lev) it.lev.rotation.z = it.k * Math.PI / 2;
    if (it.cmd330) it.cmd330(a, it.k);   /* [330ª] comando por haste da esquadria */
  }
  function animarBandeiras(dt) {
    BAND.forEach((it) => {
      let p = it.g; while (p && p.parent) p = p.parent; if (!p || !p.isScene) { if (!it.g.parent) BAND.delete(it); return; }
      const alvo = it.el[it.chave] ? 1 : 0; if (Math.abs(alvo - it.k) < 1e-3) { it._t329 = 0; return; }
      if (!it.g.userData._solta355 && window.Assador && Assador.soltarNo354) { it.g.userData._solta355 = true; try { const E = window.View3D && View3D._engine; if (E) Assador.soltarNo354(E, it.g, it.el); } catch (e) { /* ignora */ } }   /* [355ª] bandeira sai da malha fundida antes de abrir */
      const tR = performance.now(), dR = it._t329 ? Math.min(0.25, (tR - it._t329) / 1000) : 0; it._t329 = tR;   /* [329ª] tempo real (PC lento) */
      it.k += Math.sign(alvo - it.k) * Math.min(Math.abs(alvo - it.k), Math.max(0.016, dt || 0, dR) / 0.6); poseBand(it);
    });
  }
  /** grava em todas as cópias do mapa (2D, 3D, motor) */
  function alternarBandeira(el, chave) {
    const novo = !el[chave], V = window.View3D, mapas = [V && V._map, V && V._engine && V._engine.mapData, window.MapView && MapView._map].filter(Boolean);
    mapas.forEach((m) => ['portas', 'janelas'].forEach((k) => (m[k] || []).forEach((x) => { if (x.id === el.id) x[chave] = novo; })));
    el[chave] = novo;
    clearTimeout(alternarBandeira._t); alternarBandeira._t = setTimeout(() => { try { if (V && V._map && window.DB) DB.saveMap(V._map); } catch (e) { /* ignora */ } }, 400);
    return novo;
  }
  function instalarInteracao() {
    const I = window.Interacao; if (!I || !I.registrar || instalarInteracao._ok) return !!instalarInteracao._ok; instalarInteracao._ok = true;
    I.registrar({ id: 'bandeira270', prioridade: 35, alvo(m) {
      let p = m && m.malha, b = null; while (p && !b) { b = p.userData && p.userData.bandeira270; p = p.parent; } if (!b) return null;
      const ab = !!b.el[b.chave]; return { rotulo: ab ? 'fechar a bandeira' : 'abrir a bandeira', executar: () => { alternarBandeira(b.el, b.chave); } };
    } });
    return true;
  }
  if (!instalarInteracao()) { document.addEventListener('DOMContentLoaded', instalarInteracao); setTimeout(instalarInteracao, 1500); }

  // ─────────────────────────── ESQUADRIA (janela do chão à viga, bandeira maxim-ar) ───────────────────────────
  function construirJanela(engine, el, mapData) {
    const T = engine.THREE, m = JANELAS[el.tipo], s = cfgDe(el), wf = engine.mode === 'wireframe', cw = 0x78c8ff;
    const pos = window.Mapping ? Mapping.resolveDoorWindowPos(mapData, el) : { x: el.x, y: el.y, angulo: el.angulo || 0 };
    const parede = el.parentWallId ? (mapData.walls || []).find((w) => w.id === el.parentWallId) : null;
    const pisoY = ((parede ? parede.piso : el.piso) || 0) * (mapData.alturaPiso || 2.8), baseY = (el.alturaPeitoril != null ? el.alturaPeitoril : m.preset.alturaPeitoril) + pisoY + (el.elevacaoBase || 0);
    const W = el.largura || m.preset.largura, H = el.altura || m.preset.altura, prof = Math.max(0.035, Math.min(0.6, (parede && parede.espessura) || 0.12));
    const cor = el.colorRGB ? (el.colorRGB[0] << 16) | (el.colorRGB[1] << 8) | el.colorRGB[2] : ALU, M = materiais(T, wf, cw, cor), C = new Coletor(T);
    const p = num(s.perfil, 0.025), d = num(s.prof, 0.037), z0 = prof / 2 - d / 2, ct = num(s.contorno, 0.08), hs = num(s.haste, 0.10);
    /* proporções: as medidas do usuário valem para 274,5 cm; com outra altura, a parte de baixo e a bandeira acompanham */
    const kH = H / m.preset.altura, yBx = Math.min(H - 0.2, num(s.baixo, 2.20) * kH), hBand = Math.max(0.1, H - yBx - p);
    /* marco: perfil de contorno 2,5 × 3,7 cm (laterais, em cima, embaixo) + o perfil logo abaixo da bandeira */
    C.caixa(p, H, d, -W / 2 + p / 2, H / 2, z0, M.alu); C.caixa(p, H, d, W / 2 - p / 2, H / 2, z0, M.alu);
    C.caixa(W - 2 * p, p, d, 0, p / 2, z0, M.alu); C.caixa(W - 2 * p, p, d, 0, H - p / 2, z0, M.alu); C.caixa(W - 2 * p, p, d, 0, yBx - p / 2, z0, M.alu);
    /* parte de baixo: caixilho fixo de 8 cm com a haste de 10 cm e 2 vidros */
    const wi = W - 2 * p, hi = yBx - 2 * p, cyB = p + hi / 2, yH = Math.max(ct + 0.15, Math.min(hi - ct - 0.15, num(s.alturaHaste, 0.92) * kH - p));
    C.anel(wi, hi, ct, d - 0.004, 0, cyB, z0, M.alu);
    C.caixa(wi - 2 * ct, hs, d - 0.004, 0, p + yH, z0, M.alu);
    const wv = wi - 2 * ct, h1 = yH - hs / 2 - ct, h2 = hi - ct - (yH + hs / 2);
    vidraca(C, engine, M, wv, h1, 0, p + ct + h1 / 2, z0, d - 0.004);
    vidraca(C, engine, M, wv, h2, 0, p + yH + hs / 2 + h2 / 2, z0, d - 0.004);
    sulcoInterno(C, M, W, yBx, 0, yBx / 2, z0 - d / 2 - 0.002);
    const quadro = C.fechar(new T.Group());
    /* bandeira maxim-ar: caixilho com moldura em 45° (2,4 cm), baguete de 1,4 cm 2 mm mais fundo, EPDM de 0,5 cm; articulada em cima.
       [270ª] "deve ser possível abrir e fechar a bandeira (na parte de cima)": a bandeira anima (E / clique na bandeira ou na ALAVANCA de
       comando, no perfil logo abaixo dela) — os braços de articulação acompanham */
    bandeiraMaximAr(T, engine, M, el, 'aberta', wi - 0.006, hBand - 0.006, d - 0.008, num(s.moldura, 0.024), num(s.molduraInt, 0.014), num(s.borracha, 0.005), H - p - 0.003, z0, wi, num(s.abertura, 30)).forEach((x) => quadro.add(x));
    { /* [330ª] a alavanca saiu do perfil de baixo da bandeira: agora fica na haste do meio, com a haste que sobe até o meio da bandeira */
      let itB = null; BAND.forEach((it) => { if (it.el === el && it.chave === 'aberta') itB = it; });
      /* [331ª] "a sistemática de abertura e fechamento é na lateral dos vidros, não no meio. Pesquise sobre esses janelões e o sistema de
         alavanca na parte mais alta." — como nos comandos à distância de maxim-ar (alavanca no montante, haste subindo rente ao perfil
         lateral e o braço que abre a folha no canto de baixo da bandeira), o conjunto vai para a lateral, colado ao montante esquerdo
         (s.ladoComando = 'direita' leva para o direito); a alavanca continua na altura da mão (na haste do meio). */
      const xCmd = (s.ladoComando === 'direita' ? 1 : -1) * (wi / 2 - ct * 0.5);
      if (itB) quadro.add(comandoHaste330(T, M, itB, xCmd, p + yH + hs / 2 + 0.12, z0 - d / 2 - 0.012));
      else quadro.add(alavancaBandeira(T, M, el, 'aberta', -(wi / 2 - 0.09), yBx - p / 2, z0 - d / 2 - 0.004));
    }
    const rotY = window.objAnguloToRotY ? objAnguloToRotY(pos.angulo || 0) : -(pos.angulo || 0);
    quadro.position.set(pos.x, baseY, pos.y); quadro.rotation.y = rotY; engine._group.add(quadro);
    const half = { x: W / 2, y: H / 2, z: 0.06 }, pPos = { x: pos.x, y: baseY + H / 2, z: pos.y };
    const pick = { id: el.id, type: 'janela', ref: el, pos: pPos, center: pPos, radius: Math.max(W, H) / 2, obb: { half, rotY } };
    engine.pickables.push(pick); quadro.traverse((o) => { if (o.isMesh) { o.userData.pick = pick; engine._pickMeshes.push(o); } });
  }

  // ─────────────────────────── 2D, painel e registro ───────────────────────────
  function desenho2D(ctx, door, larguraPx, cor) {
    const m = PORTAS[door.tipo]; if (!m) return false;
    if (door.tipo === 'metal_amarela_x') return desenho2DPorta5(ctx, door, larguraPx, cor, m);
    const W = door.largura || m.preset.largura, k = larguraPx / W, sw = door.sentidoAbertura === 'tras' ? -1 : 1, hs = door.abertura === 'esquerda' ? -1 : 1, s = cfgDe(door);
    const ang = (door.anguloAbertura != null && door.anguloAbertura !== '') ? Math.max(0, Math.min(90, +door.anguloAbertura)) : (door.aberta ? 90 : 0);
    if (sw < 0) ctx.scale(1, -1);
    const duas = door.tipo === 'metal_amarela_x', mc = duas ? num(s.marco, 0.03) : num(s.perfil, 0.025), Wf = duas ? (W - 2 * mc) / 2 : W - 2 * mc;
    ctx.fillStyle = cor; [-1, 1].forEach((q) => ctx.fillRect(q * (W / 2 - mc / 2) * k - Math.max(1, mc * k) / 2, -3, Math.max(1, mc * k), 6));
    const folha = (hx, sinal, w, g) => { const fechado = sinal > 0 ? Math.PI : 0, aberto = Math.PI / 2, a = fechado + (aberto - fechado) * g / 90; ctx.strokeStyle = cor; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.arc(hx, 0, w, Math.min(fechado, aberto), Math.max(fechado, aberto), false); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.moveTo(hx, 0); ctx.lineTo(hx + w * Math.cos(a), w * Math.sin(a)); ctx.lineWidth = 2; ctx.stroke(); };
    if (duas) { folha(hs * (W / 2 - mc) * k, hs, Wf * k, ang); folha(-hs * (W / 2 - mc) * k, -hs, Wf * k, (s.ambasFolhas !== false && door.ambasFolhas !== false) ? ang : 0); }
    else folha(hs * (W / 2 - mc) * k, hs, Wf * k, ang);
    if (sw < 0) ctx.scale(1, -1);
    return true;
  }
  /** [325ª] "O desenho que representa o objeto porta no mapa 2D deve ser correspondente ao 3D, a espessura e dimensões. Se no mapa 2D, o lado
     da frente da porta está alinhado com um pilar do lado, deve ficar alinhado com o pilar do lado, no 3D" — o símbolo 2D agora desenha o que o
     3D monta, em escala: o marco com a profundidade da parede (+2 mm), as folhas de 4 cm rentes à face da frente (a 2 mm dela), as dobradiças
     na face e o arco de abertura em volta do pino. */
  function desenho2DPorta5(ctx, door, larguraPx, cor, m) {
    const W = door.largura || m.preset.largura, k = larguraPx / W, sw = door.sentidoAbertura === 'tras' ? -1 : 1, hs = door.abertura === 'esquerda' ? -1 : 1, s = cfgDe(door);
    const mapa = (window.MapView && MapView._map) || (window.View3D && View3D._map), parede = door.parentWallId && mapa ? (mapa.walls || []).find((w) => w.id === door.parentWallId) : null;
    const prof = Math.max(0.035, Math.min(0.6, (parede && parede.espessura) || 0.12)), mc = Math.max(0.01, num(s.marco, 0.03)), pm = prof + 0.004, e = 0.04, gap = 0.003, Wf = (W - 2 * mc - 3 * gap) / 2;
    const ang = (door.anguloAbertura != null && door.anguloAbertura !== '') ? Math.max(0, Math.min(90, +door.anguloAbertura)) : (door.aberta ? 90 : 0), ab2 = (s.ambasFolhas !== false && door.ambasFolhas !== false) ? ang : 0;
    const zF = prof / 2 - e / 2 - 0.002, zP = zF + e / 2 + 0.0097;
    ctx.save(); if (sw < 0) ctx.scale(1, -1);
    ctx.fillStyle = cor; [-1, 1].forEach((q) => ctx.fillRect((q * (W / 2 - mc / 2) - mc / 2) * k, -pm / 2 * k, Math.max(1, mc * k), Math.max(1, pm * k)));   /* marco */
    const folha = (lado, g) => {
      const px = lado * (W / 2 - mc - gap / 2), th = lado * (g * Math.PI / 180);
      ctx.save(); ctx.translate(px * k, zP * k); ctx.rotate(-th);
      ctx.fillStyle = cor; ctx.globalAlpha = 0.85; ctx.fillRect(lado > 0 ? (-Wf - 0.0015) * k : 0.0015 * k, (-zP + zF - e / 2) * k, Wf * k, Math.max(1.5, e * k)); ctx.globalAlpha = 1;
      ctx.restore();
      ctx.strokeStyle = cor; ctx.lineWidth = 1; ctx.setLineDash([4, 3]); ctx.beginPath(); const r = (Wf + 0.0015) * k; if (lado > 0) ctx.arc(px * k, zP * k, r, Math.PI / 2, Math.PI); else ctx.arc(px * k, zP * k, r, 0, Math.PI / 2); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = '#9ca3af'; ctx.beginPath(); ctx.arc(px * k, zP * k, Math.max(1.5, 0.0095 * k), 0, Math.PI * 2); ctx.fill();   /* pino da dobradiça */
    };
    folha(hs, ang); folha(-hs, ab2);
    ctx.restore(); return true;
  }
  function painelHtml(d) {
    if (!ehPorta(d)) return '';
    const s = cfgDe(d), cm = (v) => +(v * 100).toFixed(2), campo = (rot, id, val, ex, tit) => '<label class="map-panel-field" title="' + (tit || '') + '"><span>' + rot + '</span><input type="number" step="any" id="' + id + '" value="' + val + '"' + (ex || '') + '></label>';
    let h = '<div class="map-panel-field porta-modelo" style="display:flex; flex-direction:column; gap:2px; align-items:stretch"><span>Detalhes do modelo</span>';
    if (EXT[d.tipo] && EXT[d.tipo].painelHtml) { h += EXT[d.tipo].painelHtml(d, s, { campo, cm, num }); } else
    if (d.tipo === 'aluminio_vidro_bandeira') {
      h += campo('Altura da folha (cm)', 'pe-hf', cm(num(s.folhaAltura, 2.13)), ' min="150" max="300"', 'O que sobra até a Altura total é a bandeira fixa');
      h += campo('Altura da haste do meio (cm, centro)', 'pe-ah', cm(num(s.alturaHaste, 0.98)), ' min="40" max="200"');
      h += campo('Haste do meio (cm)', 'pe-hs', cm(num(s.haste, 0.10)), ' min="3" max="30"');
      h += campo('Contorno do caixilho (cm)', 'pe-ct', cm(num(s.contorno, 0.08)), ' min="3" max="20"');
      h += '<label title="Bandeira maxim-ar: abre a parte de baixo para fora (também pela alavanca na travessa, no Ver em 3D)"><input type="checkbox" id="pe-band"' + (d.bandeiraAberta ? ' checked' : '') + '> Bandeira aberta</label>';
      /* [352ª] sistema antipânico / corta-fogo (como na foto) */
      h += '<label title="Barra antipânico (NBR 11785) do lado de quem sai, mola aérea que fecha a porta sozinha e placa SAÍDA verde (NBR 13434) em cima"><input type="checkbox" id="pe-anti352"' + (s.antipanico352 ? ' checked' : '') + '> Sistema antipânico (corta-fogo): barra, mola e placa SAÍDA</label>';
      if (s.antipanico352) h += '<label title="Com a mola, a porta volta a fechar sozinha uns 4 s depois de aberta"><input type="checkbox" id="pe-mola352"' + (s.molaFecha352 !== false ? ' checked' : '') + '> Mola fecha a porta sozinha</label>';
      h += '<label class="map-panel-field" title="Papel colado nos vidros (pardo, branco, jornal…): cobre e não deixa ver através"><span>Papel nos vidros</span><select id="pe-papel">' + [['nenhum', 'Sem papel'], ['baixo', 'Vidro de baixo'], ['cima', 'Vidro de cima'], ['ambos', 'Os dois vidros']].map(([k, r]) => '<option value="' + k + '"' + ((s.papelVidro || 'nenhum') === k ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>';
      if ((s.papelVidro || 'nenhum') !== 'nenhum') h += '<label class="map-panel-field"><span>Lado do papel</span><select id="pe-papel-face">' + [['dentro', 'Face de dentro'], ['fora', 'Face de fora'], ['ambas', 'As duas faces']].map(([k, r]) => '<option value="' + k + '"' + ((s.papelFace || 'dentro') === k ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label><label class="map-panel-field" style="flex-direction:row;align-items:center;gap:6px"><span style="flex:1">Cor do papel</span><input type="color" id="pe-papel-cor" value="' + (/^#[0-9a-f]{6}$/i.test(s.papelCor || '') ? s.papelCor : '#e9dfc6') + '"></label>';
    } else {
      h += '<label title="A folha passiva abre junto com a principal"><input type="checkbox" id="pe-ambas"' + (s.ambasFolhas !== false ? ' checked' : '') + '> Abrir as duas folhas</label>';
      h += campo('Marco (cm)', 'pe-mc', cm(num(s.marco, 0.03)), ' min="1" max="15"');
      h += campo('Contorno das folhas (cm)', 'pe-ctx', cm(num(s.contorno, 0.05)), ' min="2" max="15"');
      const A = alturasPaineis(s, (d.altura || 2.723) - num(s.marco, 0.03) - 0.013);
      /* [329ª] "uma com o verdadeiro relevo dos X nas folhas da porta e uma com a textura apenas" */
      h += '<label class="map-panel-field" title="Relevo verdadeiro: a chapa de cada painel é uma pirâmide rasa sem base (só as 4 faces laterais); as arestas que sobem dos cantos até o vértice no centro formam o X. Só a textura: a estampa rasa de antes, sobre a chapa plana."><span>Estampa do X</span><select id="pe-estampa"><option value="relevo"' + (s.estampaX === 'relevo' ? ' selected' : '') + '>Relevo verdadeiro (chapa em pirâmide rasa)</option><option value="textura"' + (s.estampaX !== 'relevo' ? ' selected' : '') + '>Só a textura (estampa rasa)</option></select></label>';
      if (s.estampaX === 'relevo') h += campo('Altura da pirâmide (cm)', 'pe-apir', cm(num(s.alturaPiramide, 0.03)), ' min="0.4" max="12"', 'Quanto o vértice (o encontro dos traços do X) salta do contorno do painel');
      if (s.estampaX === 'relevo') h += '<label class="map-panel-field" title="Para que lado da folha o vértice da pirâmide salta"><span>Vértice da pirâmide</span><select id="pe-ladopir"><option value="fora"' + (s.ladoPiramide !== 'dentro' ? ' selected' : '') + '>Para o lado de fora</option><option value="dentro"' + (s.ladoPiramide === 'dentro' ? ' selected' : '') + '>Para o lado de dentro</option></select></label>';
      h += '<label title="Liga/desliga o painel de cima (o X de cima de cada folha). Desligado: ficam os dois de baixo e o do meio vai até o quadro de cima."><input type="checkbox" id="pe-pctop"' + (A.cima ? ' checked' : '') + '> Painel de cima (X)</label>';
      h += '<div style="display:flex;gap:10px;align-items:flex-start;margin:4px 0" title="Arraste as barras entre os painéis: só os dois vizinhos mudam (até 10 cm de cada um)"><canvas id="pe-regua" width="70" height="230" style="width:70px;height:230px;cursor:ns-resize;background:#111827;border-radius:6px;touch-action:none"></canvas><div style="font-size:11.5px;line-height:1.45" id="pe-regua-txt"></div></div>';
      /* [329ª] "A ordem dos campos deve ser de acordo com o que é na realidade. De cima para baixo, 'Painel de cima', 'Painel do meio' e
         'Painel de baixo'." */
      h += A.cima ? campo('Painel de cima (altura, cm)', 'pe-pc', cm(A.pc), ' min="10" max="150"', 'Altura do painel de cima; o do meio se ajusta') : '';
      h += '<label class="map-panel-field" title="O que sobra entre o de baixo e o de cima"><span>Painel do meio (altura, cm) — automático</span><input type="number" id="pe-pm" value="' + cm(A.pm) + '" disabled></label>';
      h += campo('Painel de baixo (altura, cm)', 'pe-pb', cm(A.pb), ' min="10" max="250"', 'Altura do painel de baixo; o do meio se ajusta');
      h += campo('Dobradiças por folha', 'pe-nd', Math.round(num(s.dobradicas, 3)), ' min="2" max="5" step="1"');
      if (s.estampaX !== 'relevo') h += campo('Relevo do X (cm)', 'pe-rel', cm(num(s.relevo, 0.014)), ' min="0" max="5"');
    }
    return h + '</div>';
  }
  function ligarPainel(panel, d, salvar, refazer) {
    if (!ehPorta(d)) return;
    const cm = (v) => +(v * 100).toFixed(2);
    const up = (patch, recarregar) => { const v = Object.assign({}, d.portaModelo || {}, patch); d.portaModelo = v; salvar({ portaModelo: v }); if (recarregar && refazer) setTimeout(refazer, 0); };
    if (EXT[d.tipo] && EXT[d.tipo].ligarPainel) return EXT[d.tipo].ligarPainel(panel, d, salvar, refazer, up);   /* [354ª] */
    /* [329ª] "Ao clicar em um campo e apertar para cima, após a variação de uma unidade, perde o foco." — cada mudança refazia a janela
       inteira (para atualizar o painel do meio, que é automático) e o campo com o foco era destruído. Agora a janela fica; só os valores dos
       OUTROS campos dos painéis e a régua são atualizados no lugar (o campo em edição não é tocado). */
    let sincPaineis = () => {};
    const cmN = (id, chave, mn, mx, inteiro) => { const el = panel.querySelector('#' + id); if (!el) return; el.addEventListener('change', () => { let v = parseFloat(String(el.value).replace(',', '.')); if (!Number.isFinite(v)) return; v = Math.max(mn, Math.min(mx, v)); up({ [chave]: inteiro ? Math.round(v) : +(v / 100).toFixed(4) }); if (chave === 'painelBaixo' || chave === 'painelCima' || chave === 'marco' || chave === 'contorno') sincPaineis(el); }); };
    cmN('pe-hf', 'folhaAltura', 150, 300); cmN('pe-ah', 'alturaHaste', 40, 200); cmN('pe-hs', 'haste', 3, 30); cmN('pe-ct', 'contorno', 3, 20);
    cmN('pe-mc', 'marco', 1, 15); cmN('pe-ctx', 'contorno', 2, 15); cmN('pe-pb', 'painelBaixo', 10, 250); cmN('pe-pc', 'painelCima', 10, 150);   /* [325ª] o do meio é automático */ cmN('pe-nd', 'dobradicas', 2, 5, true); cmN('pe-rel', 'relevo', 0, 5); cmN('pe-apir', 'alturaPiramide', 0.4, 12); panel.querySelector('#pe-ladopir')?.addEventListener('change', (e) => up({ ladoPiramide: e.target.value }));   /* [331ª] */
    panel.querySelector('#pe-estampa')?.addEventListener('change', (e) => up({ estampaX: e.target.value }, true));   /* [329ª] (mostra/esconde os campos das nervuras) */
    panel.querySelector('#pe-ambas')?.addEventListener('change', (e) => up({ ambasFolhas: e.target.checked }));
    panel.querySelector('#pe-pctop')?.addEventListener('change', (e) => up({ painelCimaAtivo: e.target.checked }, true));
    /* [325ª] régua vertical: a folha com os painéis; arrastar uma barra entre dois painéis muda só esses dois (mínimo 10 cm) */
    const cvR = panel.querySelector('#pe-regua');
    if (cvR) {
      const g = cvR.getContext('2d'), Hf = () => (d.altura || 2.723) - num(cfgDe(d).marco, 0.03) - 0.013;
      let A = alturasPaineis(cfgDe(d), Hf()), arr = null;
      const kY = () => 222 / Hf(), Y = (m) => 226 - m * kY();
      const bordas = () => { const ct = A.ct, b = [ct + A.pb, ct + A.pb + ct + A.pm]; return A.cima ? b : [b[0]]; };
      const desenhar = () => {
        g.clearRect(0, 0, 70, 230); g.fillStyle = '#f2c318'; g.fillRect(12, Y(Hf()), 46, Hf() * kY());
        const ct = A.ct, pan = [[ct, ct + A.pb]]; pan.push([ct + A.pb + ct, ct + A.pb + ct + A.pm]); if (A.cima) pan.push([ct + A.pb + 2 * ct + A.pm, ct + A.pb + 2 * ct + A.pm + A.pc]);
        pan.forEach(([a, b]) => { g.fillStyle = '#d4a514'; g.fillRect(16, Y(b), 38, (b - a) * kY()); g.strokeStyle = '#8a6d0a'; g.beginPath(); g.moveTo(16, Y(b)); g.lineTo(54, Y(a)); g.moveTo(54, Y(b)); g.lineTo(16, Y(a)); g.stroke(); });
        bordas().forEach((y) => { g.fillStyle = arr && arr.y === y ? '#7dd3fc' : '#2563eb'; g.fillRect(2, Y(y + A.ct / 2) - 3, 66, 6); g.fillStyle = '#e0f2fe'; g.fillRect(30, Y(y + A.ct / 2) - 1, 10, 2); });
        const t = panel.querySelector('#pe-regua-txt'); if (t) t.innerHTML = (A.cima ? 'cima: <b>' + cm(A.pc) + ' cm</b><br>' : '') + 'meio: <b>' + cm(A.pm) + ' cm</b> (ajusta sozinho)<br>baixo: <b>' + cm(A.pb) + ' cm</b><br><span style="opacity:.7">arraste as barras azuis</span>';
      };
      const yM = (e) => { const r = cvR.getBoundingClientRect(); return (226 - (e.clientY - r.top) * 230 / r.height) / kY(); };
      cvR.addEventListener('pointerdown', (e) => { const y = yM(e), b = bordas(); let i = -1, dm = 0.08; b.forEach((v, k) => { const dd = Math.abs(v + A.ct / 2 - y); if (dd < dm) { dm = dd; i = k; } }); if (i < 0) return; arr = { i, y: b[i] }; try { cvR.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ } desenhar(); });
      /* [329ª] "ao clicar e arrastar nas barras arrastáveis que definem as divisões da porta na janela do propriedades, as alterações não
         estão sendo imediatas" — antes só gravava ao soltar; agora grava durante o arraste (no máximo a cada 120 ms) e os campos acompanham */
      let tGrava = 0, pend = null;
      const gravarJa = () => { pend = null; tGrava = performance.now(); up(A.cima ? { painelBaixo: +A.pb.toFixed(4), painelCima: +A.pc.toFixed(4) } : { painelBaixo: +A.pb.toFixed(4) }); };
      const campos = (exceto) => ['pb', 'pm', 'pc'].forEach((k) => { const i = panel.querySelector('#pe-' + k); if (i && i !== exceto && i !== document.activeElement) i.value = cm(A[k]); });
      sincPaineis = (exceto) => { A = alturasPaineis(cfgDe(d), Hf()); campos(exceto); desenhar(); };
      cvR.addEventListener('pointermove', (e) => { if (!arr) return; const y = yM(e), MIN = 0.1, ct = A.ct;
        if (arr.i === 0) { const lim = A.cima ? A.pb + A.pm - MIN : A.pb + A.pm - MIN; A.pb = Math.max(MIN, Math.min(lim, y - ct - ct / 2)); A.pm = A.livre - A.pb - A.pc; }
        else { const topoMeio = y - ct / 2, pmN = topoMeio - (ct + A.pb + ct); const pmC = Math.max(MIN, Math.min(A.pm + A.pc - MIN, pmN)); A.pc = A.pm + A.pc - pmC; A.pm = pmC; }
        arr.y = bordas()[arr.i]; desenhar(); campos();
        if (performance.now() - tGrava > 120) gravarJa(); else if (!pend) pend = setTimeout(() => { if (pend) gravarJa(); }, 130); });
      const soltar = () => { if (!arr) return; arr = null; if (pend) { clearTimeout(pend); pend = null; } desenhar(); gravarJa(); campos(); };
      cvR.addEventListener('pointerup', soltar); cvR.addEventListener('pointercancel', soltar);
      desenhar();
    }
    panel.querySelector('#pe-papel')?.addEventListener('change', (e) => up({ papelVidro: e.target.value }, true));   /* [332ª] */
    panel.querySelector('#pe-papel-face')?.addEventListener('change', (e) => up({ papelFace: e.target.value }));
    panel.querySelector('#pe-papel-cor')?.addEventListener('change', (e) => up({ papelCor: e.target.value }));
    panel.querySelector('#pe-band')?.addEventListener('change', (e) => { d.bandeiraAberta = e.target.checked; salvar({ bandeiraAberta: e.target.checked }); });   /* [270ª] */
    panel.querySelector('#pe-anti352')?.addEventListener('change', (e) => up({ antipanico352: e.target.checked || undefined }, true));   /* [352ª] */
    panel.querySelector('#pe-mola352')?.addEventListener('change', (e) => up({ molaFecha352: e.target.checked ? undefined : false }));
  }
  function registrar() {
    const D = window.DOOR_TYPES, J = window.WINDOW_TYPES; if (!D || !J) return false;
    Object.keys(PORTAS).forEach((k) => { if (!D[k]) D[k] = { label: PORTAS[k].label, color: '#' + PORTAS[k].cor.toString(16).padStart(6, '0'), material: 'metal', preset: PORTAS[k].preset }; });
    Object.keys(JANELAS).forEach((k) => { if (!J[k]) { const j = Object.assign({}, JANELAS[k]); delete j.cfg; J[k] = j; } });
    const MD = window.MetalDoors;
    if (MD && !MD._esq265) {
      MD._esq265 = true;
      const p0 = MD.presetDe; if (p0) MD.presetDe = function (tipo) { if (PORTAS[tipo]) return Object.assign({ colorRGB: null }, PORTAS[tipo].preset); return p0.call(this, tipo); };
      const d0 = MD.desenho2D; if (d0) MD.desenho2D = function (ctx, door, larguraPx, cor) { if (PORTAS[door.tipo]) return desenho2D(ctx, door, larguraPx, cor); return d0.call(this, ctx, door, larguraPx, cor); };
    }
    const PM = window.PortasModelos;
    if (PM && !PM._esq265) {
      PM._esq265 = true; const h0 = PM.painelHtml, l0 = PM.ligarPainel;
      PM.painelHtml = function (d) { return ehPorta(d) ? painelHtml(d) : h0.call(this, d); };
      PM.ligarPainel = function (panel, d, salvar, refazer) { if (ehPorta(d)) return ligarPainel(panel, d, salvar, refazer); return l0.call(this, panel, d, salvar, refazer); };
    }
    return true;
  }
  if (!registrar()) document.addEventListener('DOMContentLoaded', registrar);
  const E = window.Engine3D;
  if (E && E.prototype && !E.prototype._esq265) {
    E.prototype._esq265 = true;
    const b0 = E.prototype._buildDoorOrWindowMesh;
    E.prototype._buildDoorOrWindowMesh = function (el, kind, mapData) {
      const minha = mapData && ((kind === 'porta' && ehPorta(el)) || (kind === 'janela' && ehJanela(el)));
      if (minha && !(this._moldeGeoAjustada && this._moldeGeoAjustada(kind, 1, 1, 1))) {
        const antes = this._group ? this._group.children.length : 0;
        try { if (kind === 'porta') construirPorta(this, el, mapData); else construirJanela(this, el, mapData); } catch (e) { console.warn('[Esquadrias 265]', e); return b0.call(this, el, kind, mapData); }
        try { if (this._applyGrupoOpacidadeDestaque) this._applyGrupoOpacidadeDestaque(el, antes, this.mode === 'wireframe'); } catch (e) { /* ignora */ }
        return;
      }
      return b0.call(this, el, kind, mapData);
    };
    const a0 = E.prototype._updateDoorAnimations;
    if (a0) E.prototype._updateDoorAnimations = function (dt) { const r = a0.call(this, dt); try { animarFolha2(this, dt); animarBandeiras(dt); molaFecha352(this); } catch (e) { /* ignora */ } return r; };   /* [270ª] + bandeiras maxim-ar */
  }
  const HELP = { MAC375, presa375, Coletor, folhaAluminio, vidraca, sulcoInterno, bandeiraMaximAr, alavancaBandeira, texSaida352, dobradicasY, materiais, num };
  window.EsquadriasAluminio = { EXT, HELP, desenhoFiel2D: (d) => !!d && d.tipo === 'metal_amarela_x', alturasPaineis, PORTAS, JANELAS, cfgDe, construirPorta, construirJanela, desenho2D, BAND, alternarBandeira, animarBandeiras };
})();
