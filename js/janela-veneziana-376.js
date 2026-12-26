/* js/janela-veneziana-376.js — [376ª] JANELA DE MADEIRA COM VENEZIANAS, VIDRO QUE SOBE E GÁRGULAS (window.JanelaVeneziana376)
 *
 * Pedido: "Deve haver duas folhas de madeira feitas com veneziana de madeira (folhas abrem para fora). Do lado de dentro, tem uma folha de vidro que
 * abre e fecha (subindo e descendo verticalmente). Ao subir a folha com vidro, há duas traves para impedir que caia. Sobre as folhas que abrem para
 * fora devem ter gárgulas pesquenas de metal para prender cada folha. As gárgulas […] devem ser peças individuais do catálogo de objetos. Deve ser
 * possível pintar a janela. Por padrão, ela vez apenas na textura de madeira. Deve ser possível apenas aplicar um verniz, sem pintar com cor." e "As
 * maiores medidas são 80cm (largura) x 100cm (altura), que é de ponta a ponta do esquadro […] quantidade baixa de polígonos, embora preservando os
 * principais detalhes".
 *
 * Tirado das 10 fotos: esquadro liso com peitoril; vidraça de cima fixa e a de baixo móvel, cada uma com 3 vidros altos e travessa de baixo mais
 * larga com 2 puxadores; guias verticais em ripas; de cada lado, uma mão-francesa de metal que gira num pino e fica embaixo da vidraça levantada;
 * folhas com 22 réguas inclinadas, travessa de baixo larga, 2 dobradiças; no encontro, o mata-junta com a cremona: caixa, argola e vareta até o peitoril.
 * A folha direita leva o mata-junta por fora: ela abre primeiro e fecha por último, como numa janela de verdade.
 * [377ª] Pedido: "as dobradiças ficam do lado de dentro. De modo que nçao ficam visíveis quando as folhas de veneziana estão fechadas. Deve fazer o
 * movimento junto com a folha. Ao subir a vidraça, as traves devem ser postas para impedir que ela desça (deve haver a animação das traves se movendo). Ao
 * descer a vidraça, antes as traves devem ser recolhidas, para que a vidraça desça. Ao se fechar a folhas de veneziana, deve ser possível colocar a tranca
 * (a haste vertical que fica na folha de veneziana direita). Deve ter duas opções para esta tranca. Uma travando em cima e em baixo e outra travando
 * apenas em baixo (essa deve ser a padrão). A profundidade dessa janela é 10cm, sendo um desnível na madeira com profundidade de 3cm para encaixar as
 * folhas de veneziana. Sobrando 7cm (dos 10cm) para a parte de dentro da janela, onde desce a vidraça."
 * Causas: as abas da dobradiça estavam pregadas na face de fora da folha; o esquadro tinha a espessura da parede, sem desnível; as traves giravam no
 * último 1,5 % da subida (um ou dois quadros); a cremona era uma peça só, sem movimento.
 * Cada folha é uma malha por material (perto de 1.500 triângulos na janela inteira). JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TIPO = 'veneziana376', PI = Math.PI, num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d);
  const TONS = { cedro: ['Cedro', '#b5764a'], pinus: ['Pinus', '#d3ab72'], imbuia: ['Imbuia', '#6d4a30'], ipe: ['Ipê', '#7c5a34'] };
  const cfg = (j) => { const v = (j && j.ven376) || {}; return { acab: v.acab || (j && j.colorRGB ? 'pintada' : 'madeira'), tom: TONS[v.tom] ? v.tom : 'cedro', cor: v.cor || (j && j.colorRGB ? '#' + JanelasFolhas333.corEsquadria(j).toString(16).padStart(6, '0') : '#8fa3a8'), brilho: num(v.brilho, 0.35), tranca: v.tranca === 'dois' ? 'dois' : 'baixo', trancada: v.trancada === true, prof: Math.max(8, Math.min(30, num(v.prof, 10))) }; };
  const DEG = 0.03;   /* desnível onde encaixam as venezianas */
  let TX = null;
  function veio(T) {   /* veio claro, multiplicado pela cor; corre ao longo de v */
    if (TX) return TX; const cv = document.createElement('canvas'); cv.width = 128; cv.height = 512; const g = cv.getContext('2d'); g.fillStyle = '#f1e9df'; g.fillRect(0, 0, 128, 512); let s = 31; const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 110; i++) { const x = r() * 128, a = 0.06 + r() * 0.24, f = r() * 6; g.strokeStyle = 'rgba(74,44,20,' + a + ')'; g.lineWidth = 0.5 + r() * 1.8; g.beginPath(); for (let y = -8; y <= 520; y += 12) g.lineTo(x + Math.sin(y * 2 * PI / 512 + f) * 3 + Math.sin(y * 6 * PI / 512 + f) * 0.9, y); g.stroke(); }
    for (let i = 0; i < 2; i++) { const x = 30 + i * 64, y = 120 + i * 230; for (let k = 9; k > 0; k--) { g.strokeStyle = 'rgba(70,38,16,' + (0.1 + (9 - k) * 0.045) + ')'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(x, y, k * 1.3, k * 3.1, 0.1, 0, 2 * PI); g.stroke(); } }
    TX = new T.CanvasTexture(cv); TX.wrapS = TX.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) TX.colorSpace = T.SRGBColorSpace; TX.anisotropy = 4; return TX;
  }
  function materiais(T, wf, c) {
    if (wf) { const m = new T.MeshBasicMaterial({ color: 0x78c8ff, wireframe: true }); return { mad: m, met: m, massa: m, fer: m, par: m }; }
    const cor = new T.Color(c.acab === 'pintada' ? c.cor : TONS[c.tom][1]); if (c.acab === 'verniz') cor.multiplyScalar(0.84);
    const mad = new T.MeshStandardMaterial({ color: cor, map: veio(T), roughness: c.acab === 'madeira' ? 0.9 : c.acab === 'verniz' ? 0.24 : 0.85 - 0.6 * c.brilho, metalness: 0 });
    if (c.acab === 'pintada') { mad.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor.rgb = mix(diffuse, diffuseColor.rgb, 0.22);'); }; mad.customProgramCacheKey = () => 'ven376p'; }   /* a tinta cobre a cor, o veio só marca de leve */
    return { mad, met: new T.MeshStandardMaterial({ color: 0x4b4640, roughness: 0.55, metalness: 0.4 }), massa: new T.MeshStandardMaterial({ color: 0xcfcabd, roughness: 0.95 }), fer: new T.MeshStandardMaterial({ color: c.acab === 'pintada' ? cor : 0x8d877c, roughness: 0.5, metalness: c.acab === 'pintada' ? 0 : 0.35 }), par: new T.MeshStandardMaterial({ color: 0x3a3630, roughness: 0.6 }) };   /* fer: dobradiças, pintadas junto com a janela, como nas fotos */
  }
  /** junta caixas numa geometria só; o veio acompanha o lado mais comprido; sem: faces que ficam escondidas ('x','y','z' = pontas) */
  class Juntas {
    constructor(T) { this.T = T; this.p = []; this.n = []; this.u = []; this.i = []; }
    caixa(w, h, d, x, y, z, rx, sem, ry) {
      const T = this.T, M = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx || 0, ry || 0, 0)).setPosition(x, y, z), v = new T.Vector3(), L = [w, h, d], eL = L.indexOf(Math.max(w, h, d)), des = (Math.abs(x * 7.3 + y * 3.1) % 1);
      for (let e = 0; e < 3; e++) { if (sem && sem.indexOf('xyz'[e]) >= 0) continue; const a = (e + 1) % 3, b = (e + 2) % 3; for (const s of [-1, 1]) { const k = this.p.length / 3; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([q, r]) => { const c = [0, 0, 0]; c[e] = s * L[e] / 2; c[a] = q * L[a] / 2; c[b] = r * L[b] / 2; v.set(c[0], c[1], c[2]).applyMatrix4(M); this.p.push(v.x, v.y, v.z); const nn = [0, 0, 0]; nn[e] = s; v.set(nn[0], nn[1], nn[2]).transformDirection(M); this.n.push(v.x, v.y, v.z); const lo = eL === a ? c[a] : eL === b ? c[b] : c[a], la = eL === a ? c[b] : eL === b ? c[a] : c[b]; this.u.push(la / 0.16 + des, lo / 0.64 + des); }); if (s > 0) this.i.push(k, k + 1, k + 2, k, k + 2, k + 3); else this.i.push(k, k + 2, k + 1, k, k + 3, k + 2); } }
      return this;
    }
    quadro(w, h, d, bl, bt, bb, x, y, z) { return this.caixa(bl, h, d, x - w / 2 + bl / 2, y, z).caixa(bl, h, d, x + w / 2 - bl / 2, y, z).caixa(w - 2 * bl, bt, d, x, y + h / 2 - bt / 2, z, 0, 'x').caixa(w - 2 * bl, bb, d, x, y - h / 2 + bb / 2, z, 0, 'x'); }
    geo(g, x, y, z, rx, ry, rz) { const T = this.T, q = g.index ? g : g.toNonIndexed(), M = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0)).setPosition(x, y, z), k = this.p.length / 3; q.applyMatrix4(M); this.p.push(...q.attributes.position.array); this.n.push(...q.attributes.normal.array); this.u.push(...q.attributes.uv.array); const I = q.index ? [...q.index.array] : [...Array(q.attributes.position.count).keys()]; I.forEach((i) => this.i.push(i + k)); q.dispose(); return this; }
    malha(pai, mat) { const T = this.T, G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); G.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); G.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2)); G.setIndex(this.i); const m = new T.Mesh(G, mat); m.castShadow = m.receiveShadow = true; pai.add(m); return m; }
  }
  /** esquadro de 10 cm: 3 cm de desnível (vão maior, onde encaixam as folhas) + 7 cm para as vidraças; a face de fora fica 4 mm à frente da parede */
  function medidas(el, esp) {
    const W = Math.max(0.4, num(el.largura, 0.8)), H = Math.max(0.5, num(el.altura, 1)), D = cfg(el).prof / 100, e = 0.034, sol = 0.036, eo = 0.022, so = 0.024, wi = W - 2 * e, hi = H - e - sol, hs = hi / 2 + 0.02, zV = -(esp / 2 + 0.004), zi = zV + D; return { W, H, D, e, sol, eo, so, wi, hi, hs, y0: sol, yt: H - e, wr: W - 2 * eo, r0: so, r1: H - eo, sobe: hi - hs, zM: zi - 0.0252, zF: zi - 0.0538, zi, zV, zS: zV + DEG };
  }
  function vidraca(engine, pai, M, q, y, z, puxa) {   /* 3 vidros altos; a massa clara em volta do vidro é a das fotos */
    const T = engine.THREE, J = new Juntas(T), w = q.wi - 0.004, bl = 0.042, bt = 0.036, bb = 0.058, mu = 0.026, d = 0.024, hv = q.hs - bt - bb, yc = y + bb + hv / 2, vw = (w - 2 * bl - 2 * mu) / 3; J.quadro(w, q.hs, d, bl, bt, bb, 0, y + q.hs / 2, z); [-1, 1].forEach((s) => J.caixa(mu, hv, d, s * (vw + mu) / 2, yc, z, 0, 'y')); J.malha(pai, M.mad);
    const g = engine._buildGlassPane(w - 2 * bl, hv); g.position.set(0, yc, z); pai.add(g); const B = new Juntas(T); [-1, 0, 1].forEach((i) => B.caixa(vw, 0.007, 0.007, i * (vw + mu), y + bb + 0.0035, z + 0.006, 0, 'xy')); B.malha(pai, M.massa);
    if (puxa) { const P = new Juntas(T); [-1, 1].forEach((s) => P.caixa(0.034, 0.02, 0.0025, s * (vw + mu) / 2, y + bb * 0.42, z + d / 2 + 0.001).caixa(0.026, 0.005, 0.013, s * (vw + mu) / 2, y + bb * 0.42 + 0.0095, z + d / 2 + 0.0065)); P.malha(pai, M.met); }
  }
  /** folha de veneziana: eixo na dobradiça (x = 0, z = 0, rente à face de fora), corpo para o lado s; z de +0,001 (face de fora) a +0,028. Devolve as peças da tranca */
  const FG = 0.0035, FT = 0.027, FZ = 0.001;
  function folhaVen(T, G, M, q, s, c) {
    const w = q.wr / 2 - FG - 0.0005, h = q.r1 - q.r0 - 0.006, t = FT, zc = FZ + t / 2, y0 = q.r0 + 0.003, bl = 0.062, bt = 0.066, bb = 0.092, J = new Juntas(T), xc = s * (FG + w / 2), hv = h - bt - bb, n = Math.max(6, Math.round(hv / 0.0365)), ps = hv / n; J.quadro(w, h, t, bl, bt, bb, xc, y0 + h / 2, zc);
    for (let i = 0; i < n; i++) J.caixa(w - 2 * bl, 0.0065, 0.0395, xc, y0 + bb + (i + 0.5) * ps, zc, -0.82, 'x');   /* régua: a borda de fora fica mais baixa, a chuva escorre para a rua */
    /* dobradiça embutida: aba na borda da folha (escondida contra o batente quando fecha) e os 2 gomos do pino que andam com ela */
    const E = new Juntas(T), R = new Juntas(T); q.yDob.forEach((y) => { E.caixa(0.0012, 0.07, FT, s * (FG - 0.0006), y, FT / 2 + 0.0004); [-1, 1].forEach((k) => E.geo(new T.CylinderGeometry(0.0032, 0.0032, 0.0132, 8), 0, y + k * 0.0142, 0)); [-1, 0, 1].forEach((k) => R.geo(new T.CircleGeometry(0.0038, 8), s * (FG - 0.0014), y + k * 0.024, 0.0125 + (k ? 0.004 : -0.002), 0, -s * PI / 2, 0)); }); q.dob[s < 0 ? 1 : 0].push(E.malha(G, M.fer), R.malha(G, M.par));
    let tr = null; if (s < 0) {
      const xm = s * q.wr / 2; J.caixa(0.034, h, 0.004, xm, y0 + h / 2, -0.001); J.caixa(0.016, h, 0.005, xm + 0.011, y0 + h / 2, FZ + t + 0.0025);   /* mata-junta por fora e filete por dentro */
      /* cremona: caixa logo abaixo da vidraça fixa, argola que gira e a(s) vareta(s) que entram no peitoril (e na travessa de cima) */
      const zk = FZ + t, xk = xm + 0.03, yk = q.yt - q.hs - 0.072, dois = c.tranca === 'dois', C = new Juntas(T), g = new T.Group(); G.add(g); C.caixa(0.03, 0.13, 0.012, xk, yk, zk + 0.006); C.caixa(0.024, 0.012, 0.0125, xk, q.y0 + 0.055, zk + 0.00625); if (dois) { C.caixa(0.022, 0.012, 0.0064, xk, q.yt - 0.05, zk + 0.0032); C.caixa(0.02, 0.012, 0.0064, xk, q.yt - q.hs * 0.5, zk + 0.0032); } C.malha(g, M.met);
      const vara = (r, a, b, z) => { const m = new T.Group(); m.position.set(xk, 0, z); new Juntas(T).geo(new T.CylinderGeometry(r, r, b - a, 8), 0, (a + b) / 2, 0).malha(m, M.met); g.add(m); return m; };
      const arg = new T.Group(); arg.position.set(xk, yk + 0.022, zk + 0.012); g.add(arg); const A = new Juntas(T); A.geo(new T.CylinderGeometry(0.0075, 0.009, 0.007, 10), 0, 0, 0.0035, PI / 2); A.geo(new T.CylinderGeometry(0.0045, 0.0045, 0.008, 8), 0, 0, 0.0105, PI / 2); A.geo(new T.TorusGeometry(0.02, 0.0028, 6, 18), 0, -0.018, 0.0115, 0.1); A.malha(arg, M.met);
      tr = { g, arg, baixo: vara(0.004, q.y0 + 0.004, yk - 0.03, zk + 0.0065), cima: dois ? vara(0.0028, yk + 0.03, q.yt - 0.004, zk + 0.003) : null };
    }
    J.malha(G, M.mad); return tr;
  }
  const CURSO = 0.02, suave = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  function construir(engine, el, mapData) {
    const JF = window.JanelasFolhas333, T = engine.THREE, wf = engine.mode === 'wireframe', { pos, baseY, esp, rotY } = JF.posBase(engine, el, mapData, 1), q = medidas(el, esp), c = cfg(el), M = materiais(T, wf, c); const { W, H, D, e, sol, eo, so, wi, wr, zM, zF, zV, zS, zi } = q; q.yDob = [0.2, 0.8].map((f) => q.r0 + (q.r1 - q.r0) * f);
    const raiz = new T.Group(); raiz.position.set(pos.x, baseY, pos.y); raiz.rotation.y = rotY;
    const Q = new Juntas(T), dI = D - DEG, zI = zS + dI / 2, zO = zV + DEG / 2; [-1, 1].forEach((s) => Q.caixa(e, H, dI, s * (W / 2 - e / 2), H / 2, zI).caixa(eo, H, DEG, s * (W / 2 - eo / 2), H / 2, zO)); Q.caixa(W - 2 * e, e, dI, 0, H - e / 2, zI, 0, 'x').caixa(W - 2 * e, sol, dI, 0, sol / 2, zI, 0, 'x').caixa(W - 2 * eo, eo, DEG, 0, H - eo / 2, zO, 0, 'x').caixa(W - 2 * eo, so, DEG, 0, so / 2, zO, 0, 'x'); Q.caixa(W + 0.04, 0.02, 0.026, 0, 0.0095, zV - 0.0128);   /* esquadro com o desnível de 3 cm, peitoril e pingadeira */
    [[zi - 0.0088, 0.008], [zi - 0.0395, 0.0035], [zi - 0.0681, 0.0034]].forEach(([z, d]) => [-1, 1].forEach((s) => Q.caixa(0.01, q.hi, d, s * (wi / 2 - 0.005), q.y0 + q.hi / 2, z, 0, 'y')));   /* ripas das guias */
    Q.malha(raiz, M.mad);
    /* dobradiças: a aba e os 3 gomos presos no batente, dentro do desnível */
    q.dob = [[], []]; [-1, 1].forEach((s) => { const E = new Juntas(T), R = new Juntas(T); q.yDob.forEach((y) => { const x = s * wr / 2; E.caixa(0.0012, 0.07, FT, x - s * 0.0006, y, zV - 0.0005 + FT / 2 + 0.0004); [-1, 0, 1].forEach((k) => { E.geo(new T.CylinderGeometry(0.0032, 0.0032, 0.0132, 8), x, y + k * 0.0284, zV - 0.0005); R.geo(new T.CircleGeometry(0.0038, 8), x - s * 0.0014, y + k * 0.024, zV + 0.012 + (k ? 0.004 : -0.002), 0, -s * PI / 2, 0); }); }); const N = [E.malha(raiz, M.fer), R.malha(raiz, M.par)]; N.forEach((m) => { m.userData.semAssar = true; }); q.dob[s < 0 ? 0 : 1].push(...N); });   /* fora da malha assada: aparecem e somem com a folha */
    { const C = new Juntas(T), F = new Juntas(T), x = 0.03; C.caixa(0.03, 0.0012, 0.018, x, q.y0 + 0.0005, zS + 0.0095); F.geo(new T.CircleGeometry(0.0046, 10), x, q.y0 + 0.0014, zV + 0.0345, -PI / 2, 0, 0); if (c.tranca === 'dois') { C.caixa(0.03, 0.0012, 0.018, x, q.yt - 0.0005, zS + 0.0095); F.geo(new T.CircleGeometry(0.0034, 10), x, q.yt - 0.0014, zV + 0.0345, PI / 2, 0, 0); } C.malha(raiz, M.met); F.malha(raiz, M.par); }   /* chapa-testa com o furo da tranca */
    vidraca(engine, raiz, M, q, q.yt - q.hs, zF, false);
    const fV = new T.Group(); raiz.add(fV); vidraca(engine, fV, M, q, q.y0, zM, true);
    /* traves: mão-francesa num pino vertical do marco; recolhida aponta para a rua, rente ao marco; aberta vira para dentro e apoia a travessa de baixo da vidraça */
    const yT = q.y0 + q.sobe - 0.0004, zT = zi - 0.0415, traves = [-1, 1].map((s) => { const g = new T.Group(); g.position.set(s * (wi / 2 - 0.018), yT, zT); const J = new Juntas(T), sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(0.03, 0); sh.lineTo(0.03, -0.006); sh.quadraticCurveTo(0.017, -0.012, 0.011, -0.03); sh.lineTo(0, -0.036); sh.lineTo(0, 0); J.geo(new T.ExtrudeGeometry(sh, { depth: 0.002, bevelEnabled: false, curveSegments: 5 }), 0.001, 0, 0, 0, -PI / 2, 0); J.caixa(0.013, 0.0025, 0.03, 0, -0.00125, 0.015); J.geo(new T.CylinderGeometry(0.0028, 0.0028, 0.046, 8), 0, -0.024, 0); J.malha(g, M.met); g.traverse((m) => { if (m.isMesh) m.userData.trave376 = el.id; }); raiz.add(g); return { g, s }; });
    { const S = new Juntas(T); [-1, 1].forEach((s) => { S.caixa(0.002, 0.058, 0.013, s * (wi / 2 - 0.0009), yT - 0.028, zT - 0.0095); [-0.0105, -0.041].forEach((dy) => S.caixa(0.0185, 0.007, 0.006, s * (wi / 2 - 0.0095), yT + dy, zT - 0.0045)); }); S.malha(raiz, M.met); }   /* chapa e os dois olhais do pino */
    const fE = new T.Group(), fD = new T.Group(); fE.position.set(-wr / 2, 0, zV - 0.0005); fD.position.set(wr / 2, 0, zV - 0.0005); raiz.add(fE, fD); folhaVen(T, fE, M, q, 1, c); const tr = folhaVen(T, fD, M, q, -1, c);
    /* vidraça: sobe um dedo acima do ponto, as traves viram para dentro e ela assenta nelas; na descida, a ordem é a inversa */
    const mecV = { atualizar: (f) => { const sobe = suave(f / 0.62), viraT = suave((f - 0.64) / 0.26), assenta = suave((f - 0.91) / 0.09); fV.position.y = sobe * (q.sobe + 0.004) - assenta * 0.004; traves.forEach(({ g, s }) => { g.rotation.y = -s * (1 - viraT) * PI; }); } };
    const mecD = (i) => ({ atualizar: (v) => { const on = Math.abs(v) > 0.004; q.dob[i].forEach((m) => { m.visible = on; }); } });   /* folha fechada: a dobradiça fica toda dentro do desnível, sem aparecer por dentro nem por fora */
    const mecT = { atualizar: (f) => { const k = suave(f); tr.arg.rotation.z = -k * PI / 2; tr.baixo.position.y = -k * CURSO; if (tr.cima) tr.cima.position.y = k * CURSO; } };
    engine._group.add(raiz); raiz.userData.abertura331 = { kind: 'janela', id: el.id }; JF.registrarPick(engine, el, raiz, W, H, baseY, pos);
    const travada = () => cfg(el).trancada && !el.aberta, L = [
      { grupo: fE, nome: 'Veneziana esquerda', modo: 'giroY', ry0: 0, sinal: 1, max: PI, trava: 1, folga0: 0, mec: mecD(0), saida: { fora: wi / 2, dentro: 0 } }, { grupo: fD, nome: 'Veneziana direita', modo: 'giroY', ry0: 0, sinal: -1, max: PI, mec: mecD(1), saida: { fora: wi / 2, dentro: 0 } }, { grupo: fV, nome: 'Vidraça (sobe e desce)', modo: 'proprio', sinal: 1, max: 1, mec: mecV, vel377: 0.62, partes377: traves.map((t) => t.g), saida: { fora: 0, dentro: 0 } }, { grupo: tr.g, nome: 'Tranca', modo: 'proprio', sinal: 1, max: 1, mec: mecT, vel377: 2, partes377: [tr.arg, tr.baixo].concat(tr.cima || []), alvo377: () => (travada() ? 1 : 0), saida: { fora: 0, dentro: 0 } }];
    L[0].espera377 = L[1].espera377 = (d) => d > 0 && L[3].f > 0.01; L[3].espera377 = (d) => d > 0 && (L[0].f > 0.002 || L[1].f > 0.002);   /* a folha só abre depois da tranca sair; a tranca só entra com as folhas fechadas */
    JF.registrarRuntime(engine, el, raiz, L);
    if (el.grade) try { JF.grade(engine, el, raiz, W, H, esp, [{ saida: { fora: wi / 2, dentro: 0 } }], 0); } catch (x) { /* ignora */ }
    try { JF.desviarEntreFaces(engine, el, mapData, [raiz]); } catch (x) { /* ignora */ } return raiz;
  }
  /* ─────────── gárgulas ─────────── */
  const alvo = (el, i) => (el.aberta ? 1 : num(el.folhas333 && el.folhas333[i], 0));
  /** lugar da gárgula da folha s (−1 esquerda, 1 direita) no plano do mapa: no meio da folha aberta, na borda de baixo */
  function lugar(map, el, s) {
    const pos = Mapping.resolveDoorWindowPos(map, el), par = (map.walls || []).find((w) => w.id === el.parentWallId), esp = Math.max(0.05, (par && +par.espessura) || 0.15), q = medidas(el, esp), a = window.objAnguloToRotY ? objAnguloToRotY(pos.angulo || 0) : -(pos.angulo || 0), lx = s * (q.wi / 2 + q.wi * 0.27), lz = -(esp / 2 + 0.0335); const p = pos;
    return { x: p.x + lx * Math.cos(a) + lz * Math.sin(a), y: p.y - lx * Math.sin(a) + lz * Math.cos(a), angulo: (pos.angulo || 0) + PI, elev: num(el.alturaPeitoril, 1) + q.y0 - 0.075 - 0.9,   /* 0,9 = altura de fábrica da gárgula, somada pelo motor */ piso: (par ? par.piso : el.piso) || 0 };
  }
  function presas(map, el) { return [-1, 1].map((s) => { const L = lugar(map, el, s); return (map.objects || []).find((o) => o.tipo === 'gargula-janela376' && Math.hypot(o.x - L.x, o.y - L.y) < 0.2 && !(o.abertos && o.abertos.trava)); }); }
  function porGargulas(map, el, modelo) {
    const novos = []; [-1, 1].forEach((s) => { const L = lugar(map, el, s); if ((map.objects || []).some((o) => o.tipo === 'gargula-janela376' && Math.hypot(o.x - L.x, o.y - L.y) < 0.2)) return; const o = { id: Utils.uid('obj'), tipo: 'gargula-janela376', modelo: modelo || 'busto', nome: 'Gárgula ' + (s < 0 ? 'esquerda' : 'direita') + ' da janela', x: L.x, y: L.y, angulo: L.angulo, largura: 0.15, profundidade: 0.067, altura: 0.15, elevacao: L.elev, piso: L.piso, layerId: el.layerId || (map.layers && map.layers[0] && map.layers[0].id) || null, criadoEm: new Date().toISOString() }; novos.push(o); }); return novos;
  }
  function gargulas() {
    const OD = window.ObjDet; if (!OD || !OD.registrar) { setTimeout(gargulas, 400); return; } if (OD.REG['gargula-janela376']) return;
    const fer = (c) => c.K.metal(0x2f2d2b, 0.6), F = {
      busto(Q, c) { const m = fer(c); Q.torno([[0.0001, 0.071], [0.006, 0.07], [0.0105, 0.064], [0.0115, 0.057], [0.0095, 0.05], [0.006, 0.0455], [0.0065, 0.043], [0.017, 0.037], [0.0195, 0.03], [0.016, 0.018], [0.012, 0.008], [0.0125, 0]], 0, 0, 0, m, { seg: 10 }); Q.caixa(0.004, 0.007, 0.006, 0, 0.0565, 0.0115, m); Q.caixa(0.024, 0.004, 0.022, 0, 0.0665, 0, m); Q.torno([[0.0125, 0], [0.0095, -0.02], [0.007, -0.04], [0.0105, -0.052], [0.0125, -0.062], [0.009, -0.072], [0.0001, -0.075]], 0, 0, 0, m, { seg: 8 }); },
      folha(Q, c) { const T = c.T, s = new T.Shape(); s.moveTo(-0.008, 0); [[-0.022, 0.018], [-0.013, 0.024], [-0.021, 0.042], [-0.01, 0.046], [0, 0.074]].forEach(([x, y]) => s.lineTo(x, y)); [[0.01, 0.046], [0.021, 0.042], [0.013, 0.024], [0.022, 0.018], [0.008, 0], [0.006, -0.05], [0.012, -0.064], [0, -0.075], [-0.012, -0.064], [-0.006, -0.05]].forEach(([x, y]) => s.lineTo(x, y)); s.closePath(); Q.extrudar(s, 0.005, 0, 0, -0.0025, fer(c), { bevel: 0 }); Q.caixa(0.003, 0.1, 0.003, 0, 0.005, 0.0014, fer(c)); },
      simples(Q, c) { const m = fer(c); Q.caixa(0.018, 0.1, 0.005, 0, 0.022, 0, m); Q.cil(0.013, 0.013, 0.005, 0, 0.066, 0, m, { rx: PI / 2, seg: 12 }); Q.caixa(0.016, 0.045, 0.012, 0, -0.05, 0, m); } };
    const mod = (rotulo, k) => ({ rotulo, info: 'Presa na parede, segura a folha da janela aberta; E gira', w: 0.15, d: 0.067, h: 0.15, y0: 0.9, semProto353: true, build: (P, c) => { const { K, D, H } = c; P.cil(0.014, 0.014, 0.003, 0, H / 2, -D / 2 + 0.0015, fer(c), { rx: PI / 2, seg: 12 }); P.cil(0.0045, 0.0045, D * 0.76, 0, H / 2, -D * 0.12, fer(c), { rx: PI / 2, seg: 8 }); P.sub(0, H / 2, D * 0.27, { movel: { chave: 'trava', tipo: 'porta', eixo: 'z', angulo: PI / 2, rotulos: ['soltar a folha (gira de lado)', 'prender a folha (gira para cima)'] }, parte: 'trava' }, (Q) => { F[k](Q, c); Q.cil(0.007, 0.007, 0.006, 0, 0, k === 'busto' ? 0.013 : k === 'folha' ? 0.003 : 0.0055, K.metal(0x55504a, 0.5), { rx: PI / 2, seg: 6 }); }); } });
    OD.registrar('gargula-janela376', { rotulo: 'Gárgula de janela (prende a folha aberta)', padrao: 'busto', icone: '🗿', modelos: { busto: mod('Gárgula de janela — figura de ferro fundido', 'busto'), folha: mod('Gárgula de janela — folha recortada', 'folha'), simples: mod('Gárgula de janela — barra lisa', 'simples') } });
    if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('gargula-janela376', 'ferragens');
  }
  gargulas();
  /* ─────────── abrir e fechar pelo E ─────────── */
  const aviso = (t) => { try { Utils.toast(t, { duration: 3600 }); } catch (e) { /* ignora */ } };
  (function interagir() {
    const I = window.Interacao, JF = window.JanelasFolhas333; if (!I || !I.registrar || !JF) { setTimeout(interagir, 500); return; }
    const salvar = (v) => { try { DB.saveMap(v._map); } catch (e) { /* ignora */ } };
    I.registrar({ id: 'veneziana376', prioridade: 26, alvo(m, view) {
      const pk = m.malha && m.malha.userData.pick, el = pk && pk.type === 'janela' ? pk.ref : null; if (!el || el.tipo !== TIPO) return null; const fo = m.malha.userData.folha333, D = (i, f) => { JF.definirFolha(el.id, 3, i, f); salvar(view); };
      if (m.malha.userData.trave376) return alvo(el, 2) > 0.5 ? { rotulo: 'recolher as traves e descer a vidraça', executar: () => D(2, 0) } : null;
      const c = cfg(el), trancar = (on) => { copias(el.id).concat([el]).forEach((x) => { x.ven376 = Object.assign({}, x.ven376 || {}, { trancada: on }); }); salvar(view); }, abre = (i, f) => { if (f && c.trancada) trancar(false); D(i, f); }, dt = c.trancada ? 'destrancar e ' : '';
      if (fo && fo.i === 3) { const onde = c.tranca === 'dois' ? 'em cima e embaixo' : 'embaixo'; if (c.trancada) return { rotulo: 'soltar a tranca das venezianas', executar: () => trancar(false) }; const ab = [0, 1].some((i) => alvo(el, i) > 0.002); return { rotulo: ab ? 'trancar (feche as venezianas antes)' : 'trancar as venezianas (' + onde + ')', executar: () => { if (ab) { aviso('Feche as duas folhas de veneziana antes de colocar a tranca.'); return; } trancar(true); } }; }
      if (!fo) { const ab = [0, 1].some((i) => alvo(el, i) > 0.5); return { rotulo: ab ? 'fechar as duas venezianas' : dt + 'abrir as duas venezianas', executar: () => { if (ab && presas(view._map, el).some((g, i) => g && alvo(el, i) > 0.5)) { aviso('A gárgula está prendendo a folha. Gire a gárgula (E) antes de fechar.'); return; } abre(0, ab ? 0 : 1); abre(1, ab ? 0 : 1); } }; } if (fo.i === 2) { const ab = alvo(el, 2) > 0.5; return { rotulo: ab ? 'descer a vidraça (as traves recolhem antes)' : 'subir a vidraça (as traves seguram)', executar: () => D(2, ab ? 0 : 1) }; }
      const ab = alvo(el, fo.i) > 0.5, nome = fo.i === 0 ? 'esquerda' : 'direita';
      return { rotulo: (ab ? 'fechar' : dt + 'abrir') + ' a veneziana ' + nome + (!ab && fo.i === 0 && alvo(el, 1) < 0.5 ? ' (a direita abre junto)' : ab && fo.i === 1 && alvo(el, 0) > 0.5 ? ' (a esquerda fecha junto)' : ''), executar: () => {
        if (ab) { const pr = presas(view._map, el), quais = fo.i === 1 ? [0, 1] : [0]; if (quais.some((i) => alvo(el, i) > 0.5 && pr[i])) { aviso('A gárgula está prendendo a folha. Gire a gárgula (E) antes de fechar.'); return; } if (fo.i === 1) D(0, 0); D(fo.i, 0); } else { if (fo.i === 0) abre(1, 1); abre(fo.i, 1); } } };
    } });
  })();
  /* ─────────── janela de propriedades ─────────── */
  const ctxDe = (pn) => (pn.classList.contains('v3d-abertura-props') && window.View3D ? View3D : window.MapView), copias = (id) => { const s = new Set(); [window.MapView && MapView._map, window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData].forEach((m) => { const j = m && (m.janelas || []).find((x) => x && x.id === id); if (j) s.add(j); }); return [...s]; };
  function painel() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="janela"]').forEach((pn) => {
      const ctx = pn.isConnected && ctxDe(pn); if (!ctx || !ctx._map) return; const j = (ctx._map.janelas || []).find((x) => x && String(x.id) === pn.dataset.entityId); if (!j) return; let box = pn.querySelector('.jv376'); if (j.tipo !== TIPO) { if (box) box.remove(); return; }
      const c = cfg(j), as = JSON.stringify([j.id, c]); if (box && (box.dataset.as === as || box.contains(document.activeElement))) return; if (box) box.remove(); box = document.createElement('div'); box.className = 'map-panel-section jv376'; box.dataset.as = as; const op = (v, t, a) => '<option value="' + v + '"' + (v === a ? ' selected' : '') + '>' + t + '</option>', off = (x) => (x ? '' : ' style="opacity:.45"'), dis = (x) => (x ? '' : ' disabled');
      box.innerHTML = '<div class="map-panel-section-title">🪵 Madeira, verniz e tinta</div><label class="map-panel-field"><span>Acabamento</span><select data-jv="acab">' + op('madeira', 'Madeira crua', c.acab) + op('verniz', 'Só verniz (a madeira aparece)', c.acab) + op('pintada', 'Pintada', c.acab) + '</select></label><label class="map-panel-field"' + off(c.acab !== 'pintada') + '><span>Madeira</span><select data-jv="tom"' + dis(c.acab !== 'pintada') + '>' + Object.keys(TONS).map((k) => op(k, TONS[k][0], c.tom)).join('') + '</select></label><label class="map-panel-field"' + off(c.acab === 'pintada') + '><span>Cor da tinta</span><input type="color" data-jv="cor" value="' + c.cor + '"' + dis(c.acab === 'pintada') + '></label><label class="map-panel-field"' + off(c.acab === 'pintada') + '><span>Brilho da tinta</span><input type="range" min="0" max="1" step="0.05" data-jv="brilho" value="' + c.brilho + '"' + dis(c.acab === 'pintada') + '></label>'
        + '<div class="map-panel-section-title">🔩 Tranca das venezianas</div><label class="map-panel-field"><span>Trava</span><select data-jv="tranca">' + op('baixo', 'Só embaixo', c.tranca) + op('dois', 'Em cima e embaixo', c.tranca) + '</select></label><label class="map-panel-field"><span>Trancada</span><input type="checkbox" data-jv="trancada"' + (c.trancada ? ' checked' : '') + ' title="A haste da folha direita entra no peitoril quando as duas folhas estão fechadas"></label><label class="map-panel-field"><span>Profundidade do esquadro (cm)</span><input type="number" min="8" max="30" step="0.5" data-jv="prof" value="' + c.prof + '" title="3 cm são do desnível das venezianas; o resto fica para a vidraça"></label>'
        + '<div class="map-panel-section-title">🗿 Gárgulas</div><label class="map-panel-field"><span>Modelo</span><select data-gm>' + op('busto', 'Figura de ferro fundido') + op('folha', 'Folha recortada') + op('simples', 'Barra lisa') + '</select></label><button type="button" class="btn secondary sm" data-gg title="Põe na parede, do lado de fora, as duas peças que prendem as folhas abertas">Colocar as duas gárgulas</button>';
      const ref = pn.querySelector('#janela-cor'), lr = ref && ref.closest('label'); if (lr && lr.parentNode) lr.parentNode.insertBefore(box, lr.nextSibling); else pn.appendChild(box); box.addEventListener('pointerdown', (e) => e.stopPropagation());
      box.addEventListener('change', (e) => { const k = e.target.dataset.jv; if (!k) return; const v = Object.assign({}, j.ven376 || {}, { acab: c.acab, [k]: k === 'brilho' || k === 'prof' ? +e.target.value : k === 'trancada' ? e.target.checked : e.target.value }); copias(j.id).concat([j]).forEach((x) => { x.ven376 = Object.assign({}, v); }); try { ctx._saveMap && ctx._saveMap('🪵 Acabamento da janela'); } catch (x) { /* ignora */ } if (ctx === window.MapView) ctx._redrawDirty = true; try { const E = window.View3D && View3D._engine, je = E && ((E.mapData && E.mapData.janelas) || []).find((x) => x.id === j.id); if (je && E.rebuildAberturaIncremental) E.rebuildAberturaIncremental('janela', je, [je.parentWallId]); } catch (x) { /* ignora */ } setTimeout(() => { if (document.activeElement && box.contains(document.activeElement)) document.activeElement.blur(); painel(); }, 0); });
      box.querySelector('[data-gg]').addEventListener('click', () => { const N = porGargulas(ctx._map, j, box.querySelector('[data-gm]').value); if (!N.length) { aviso('Esta janela já tem as duas gárgulas.'); return; } const ms = new Set([ctx._map]); [window.MapView && MapView._map, window.View3D && View3D._map].forEach((m) => { if (m && m.id === ctx._map.id) ms.add(m); }); ms.forEach((m) => { m.objects = m.objects || []; N.forEach((o) => m.objects.push(ctx._map === m ? o : JSON.parse(JSON.stringify(o)))); }); try { ctx._saveMap && ctx._saveMap('🗿 Gárgulas da janela'); } catch (x) { /* ignora */ } if (window.MapView) MapView._redrawDirty = true; try { const V = window.View3D, E = V && V._engine; if (E && V._map) N.forEach((o) => E.rebuildObjectIncremental(V._map.objects.find((x) => x.id === o.id))); } catch (x) { /* ignora */ } aviso('Gárgulas colocadas. No 3D, E gira cada uma.'); });
    });
  }
  function instalar() {
    const WT = window.WINDOW_TYPES, E = window.Engine3D, JF = window.JanelasFolhas333; if (!WT || !E || !E.prototype || !E.prototype._buildDoorOrWindowMesh || !JF || !JF.registrarRuntime) return false; if (E.prototype._jv376) return true; E.prototype._jv376 = true;
    WT[TIPO] = { label: 'Madeira — venezianas para fora + vidraça que sobe, traves e cremona (80 × 100 cm)', color: '#bfe3ff', frameColor: '#a8693f', material: 'externa', preset: { largura: 0.8, altura: 1, alturaPeitoril: 1 } }; const b0 = E.prototype._buildDoorOrWindowMesh;
    E.prototype._buildDoorOrWindowMesh = function (el, kind, mapData) { if (kind !== 'janela' || !el || el.tipo !== TIPO || !mapData || (this._moldeGeoAjustada && this._moldeGeoAjustada('janela', 1, 1, 1))) return b0.apply(this, arguments); const g = this._group, antes = g ? g.children.length : 0; if (this._jf333) this._jf333.delete(el.id); try { construir(this, el, mapData); } catch (e) { console.warn('[Janela veneziana 376]', e); return b0.apply(this, arguments); } try { this._applyGrupoOpacidadeDestaque && this._applyGrupoOpacidadeDestaque(el, antes, this.mode === 'wireframe'); } catch (e) { /* ignora */ } };
    const J9 = window.Janelas359; if (J9 && J9.nomes) { const n0 = J9.nomes; J9.nomes = (j) => (j && j.tipo === TIPO ? ['Veneziana esquerda', 'Veneziana direita', 'Vidraça (sobe e desce)'] : n0(j)); } return true;
  }
  (function tentar(n) { if (!instalar() && n < 120) setTimeout(() => tentar(n + 1), 250); })(0);
  setInterval(() => { try { painel(); } catch (e) { /* ignora */ } }, 500); (function reg(n) { if (window.AoPainel332) AoPainel332(painel); else if (n < 80) setTimeout(() => reg(n + 1), 250); })(0);
  window.JanelaVeneziana376 = { TIPO, cfg, construir, medidas, lugar, presas, porGargulas };
})();
