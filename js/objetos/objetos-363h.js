/* js/objetos/objetos-363h.js — [363ª, lote H] OBJETOS NOVOS: esponja, sabão em barra, serra de fita para metais, serra circular de bancada (corta
 * a madeira do cenário em duas), roda d'água com canaleta, caderno, bloco de anotações, lápis sem borracha, panetone/chocotone e pães — window.Objetos363H
 *
 * Pedido (verbatim): "Sobre novos objetos, esponja, sabão em barra, máquina para cortar metais (com lubrificação com água, serra, motor detalhes do
 * pistão de controle da descida e outras características), máquina para cortar madeira (deve ser funcional cortar os objetos madeira do cenário
 * transformando 1 objeto madeira em dois cortados), roda d'água (com todos os detalhes e uma canaleta de madeira que conduz água para que a roda
 * gire), caderno, bloco de anotações, lápis (sem a borracha na ponta, apenas o lápis), panetone (chocotone e o panetone com frutas, com caixa ou em
 * saco estilizado, 400g, 300g e o mini, pesquise sobre tipos para implementar no nosso projeto), pão (cacetinho, pão de forma, outros tipos de pães
 * com embalagem ou não deve ser opcional nas configurações)."
 *  • Serra de fita horizontal (metais): base com tanque de fluido de corte (água + óleo solúvel) e bomba, morsa com volante, arco articulado com
 *    os dois volantes da fita, guias, motor + redutor, CILINDRO HIDRÁULICO que controla a descida (válvula liga/desliga + pressão de corte), mangueira
 *    e bico do fluido. E liga: a fita corre, o fluido pinga no corte, o arco desce no ritmo da pressão e a máquina desliga sozinha no fim do corte
 *    (como as de verdade); E de novo levanta o arco.
 *  • Serra circular de bancada (madeira): mesa, disco de 10" com cunha separadora e coifa, guia paralela, motor. Com ela LIGADA, E corta a peça de
 *    madeira que estiver sobre a mesa (peças de madeira, madeiras de telhado, tábuas…) NO PLANO DO DISCO: o objeto vira dois objetos de verdade
 *    (cada um com o seu comprimento; a fresta de 3 mm do disco some em serragem).
 *  • Roda d'água "de cima" (copeira): aros, raios, 24 cubos (caçambas), eixo, mancais em pilares, CANALETA de madeira sobre cavaletes que traz a
 *    água até o alto da roda; a água corre na canaleta e cai nas caçambas, e o PESO da água gira a roda (≈ 21/√D rpm). E abre/fecha a comporta.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v, d) => (Number.isFinite(+v) ? +v : d);
  const OD = () => window.ObjDet, V3 = () => window.View3D;
  const toast = (t, d) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: d || 2200 }); } catch (e) { /* ignora */ } };
  const grupoDe = (o) => { const v = V3(), eng = v && v._engine; if (!eng || !eng._group) return null; const gs = eng._group.children.filter((r) => r.userData && r.userData.odObjId === o.id); return gs.find((r) => r.visible) || gs[gs.length - 1] || null; };
  const parteDe = (g, k) => { let a = null; if (g) g.traverse((x) => { if (!a && x.userData && x.userData.parte === k) a = x; }); return a; };
  function gravar(o, patch) { Object.assign(o, patch); try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, patch); } catch (e) { /* ignora */ } }
  function refazer(o) { try { const v = V3(); if (v && v._engine && v._engine.rebuildObjectIncremental) v._engine.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } }

  /* ═════════════════ texturas ═════════════════ */
  const ruido = (g, w, h, n, cores, tam) => { for (let i = 0; i < n; i++) { g.fillStyle = cores[i % cores.length]; const s = (tam || 2) * (0.5 + Math.random()); g.fillRect(Math.random() * w, Math.random() * h, s, s); } };
  const txEspuma = (cor, poros) => (g, w, h) => { g.fillStyle = cor; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(120,90,0,' + (0.08 + Math.random() * 0.18) + ')'; const r = 0.6 + Math.random() * (poros || 2.4); g.beginPath(); g.arc(Math.random() * w, Math.random() * h, r, 0, TAU); g.fill(); } };
  const txFibra = (g, w, h) => { g.fillStyle = '#1f7a3a'; g.fillRect(0, 0, w, h); g.lineWidth = 1; for (let i = 0; i < 500; i++) { g.strokeStyle = Math.random() < 0.5 ? 'rgba(10,50,20,.7)' : 'rgba(80,170,90,.6)'; const x = Math.random() * w, y = Math.random() * h, a = Math.random() * TAU, l = 4 + Math.random() * 10; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); } };
  const txPautado = (cor) => (g, w, h) => { g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, w, h); g.strokeStyle = cor || 'rgba(70,120,200,.55)'; g.lineWidth = 1; for (let y = h * 0.1; y < h * 0.97; y += h / 31) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.strokeStyle = 'rgba(220,60,60,.7)'; g.beginPath(); g.moveTo(w * 0.12, 0); g.lineTo(w * 0.12, h); g.stroke(); };
  function txCapa(cor1, cor2, titulo, sub) {
    return (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, cor1); gr.addColorStop(1, cor2); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.globalAlpha = 0.18; g.fillStyle = '#fff'; for (let i = 0; i < 9; i++) { g.beginPath(); g.arc(w * (0.15 + 0.1 * i), h * (0.25 + 0.55 * ((i * 37) % 10) / 10), 6 + (i % 4) * 9, 0, TAU); g.fill(); } g.globalAlpha = 1;
      g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(w * 0.14, h * 0.62, w * 0.72, h * 0.2); g.strokeStyle = 'rgba(0,0,0,.25)'; g.strokeRect(w * 0.14, h * 0.62, w * 0.72, h * 0.2);
      g.fillStyle = '#1e293b'; g.font = 'bold ' + Math.round(h * 0.06) + 'px sans-serif'; g.textAlign = 'center'; g.fillText(titulo, w / 2, h * 0.7); g.font = Math.round(h * 0.035) + 'px sans-serif'; g.fillText(sub || '', w / 2, h * 0.77);
      for (let i = 0; i < 2; i++) { g.strokeStyle = 'rgba(30,41,59,.35)'; g.beginPath(); g.moveTo(w * 0.2, h * (0.79 + i * 0.012)); g.lineTo(w * 0.8, h * (0.79 + i * 0.012)); g.stroke(); }
    };
  }
  /* caixa/saco do panetone: estampa natalina estilizada (sem marca) */
  function txPanetone(tipo, peso, fundo, faixa) {
    return (g, w, h) => {
      g.fillStyle = fundo; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,255,255,.14)'; for (let i = 0; i < 40; i++) { const x = (i * 53) % w, y = (i * 97) % h; estrela(g, x, y, 4 + (i % 3) * 3, 5); }
      g.fillStyle = faixa; g.fillRect(0, h * 0.42, w, h * 0.22);
      g.fillStyle = '#fff7d6'; g.font = 'bold ' + Math.round(h * 0.12) + 'px Georgia, serif'; g.textAlign = 'center'; g.fillText(tipo, w / 2, h * 0.56);
      g.font = 'bold ' + Math.round(h * 0.07) + 'px sans-serif'; g.fillText(peso, w / 2, h * 0.84);
      g.fillStyle = '#ffd34d'; estrela(g, w * 0.5, h * 0.22, h * 0.09, 5);
      g.strokeStyle = 'rgba(255,215,80,.85)'; g.lineWidth = 3; g.strokeRect(6, 6, w - 12, h - 12);
    };
  }
  function estrela(g, x, y, r, n) { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); }
  const txMiolo = (choc) => (g, w, h) => { g.fillStyle = '#c9822f'; g.fillRect(0, 0, w, h); ruido(g, w, h, 500, ['rgba(110,60,15,.35)', 'rgba(240,190,110,.35)'], 2); const cores = choc ? ['#3b2314', '#2a170c', '#4a2c18'] : ['#c62828', '#2e7d32', '#ef6c00', '#f9a825', '#6d4c41']; for (let i = 0; i < 70; i++) { g.fillStyle = cores[i % cores.length]; const x = Math.random() * w, y = h * 0.1 + Math.random() * h * 0.85; if (choc) { g.beginPath(); g.arc(x, y, 2.2 + Math.random() * 1.6, 0, TAU); g.fill(); } else g.fillRect(x, y, 3 + Math.random() * 3, 3 + Math.random() * 3); } };
  const txForminha = (g, w, h) => { g.fillStyle = '#8a5a1e'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 6) { g.fillStyle = x % 12 ? 'rgba(255,220,150,.25)' : 'rgba(60,30,5,.3)'; g.fillRect(x, 0, 3, h); } g.fillStyle = '#d4a84a'; for (let x = 8; x < w; x += 24) estrela(g, x, h * 0.5, 4, 5); };
  const txCasca = (escura) => (g, w, h) => { g.fillStyle = escura ? '#8a4f1c' : '#c98a3a'; g.fillRect(0, 0, w, h); ruido(g, w, h, 700, ['rgba(240,200,130,.5)', 'rgba(120,70,20,.35)'], 2); };
  const txMioloPao = (integral) => (g, w, h) => { g.fillStyle = integral ? '#b9955f' : '#f3e6c8'; g.fillRect(0, 0, w, h); ruido(g, w, h, 900, integral ? ['rgba(90,60,30,.45)', 'rgba(230,210,170,.4)'] : ['rgba(200,170,120,.35)', 'rgba(255,255,255,.4)'], 2); };
  const txSacoPao = (cor, nome) => (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(0, 0, w, h); g.fillStyle = cor; g.fillRect(0, h * 0.06, w, h * 0.16); g.fillRect(0, h * 0.8, w, h * 0.06); g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(h * 0.1) + 'px sans-serif'; g.textAlign = 'center'; g.fillText(nome, w / 2, h * 0.18); for (let i = 0; i < 18; i++) { g.fillStyle = 'rgba(250,204,21,.55)'; g.beginPath(); g.arc((i * 61) % w, h * 0.3 + ((i * 37) % 40) / 40 * h * 0.45, 3, 0, TAU); g.fill(); } };
  const txKraft = (g, w, h) => { g.fillStyle = '#b58a5a'; g.fillRect(0, 0, w, h); ruido(g, w, h, 600, ['rgba(90,60,30,.2)', 'rgba(220,190,150,.25)'], 2); g.fillStyle = 'rgba(70,40,20,.75)'; g.font = 'bold ' + Math.round(h * 0.08) + 'px Georgia, serif'; g.textAlign = 'center'; g.fillText('PADARIA', w / 2, h * 0.5); };
  const txSabao = (cor, txt) => (g, w, h) => { g.fillStyle = cor; g.fillRect(0, 0, w, h); ruido(g, w, h, 200, ['rgba(255,255,255,.15)', 'rgba(0,0,0,.06)'], 3); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 4; g.strokeRect(w * 0.08, h * 0.12, w * 0.84, h * 0.76); g.fillStyle = 'rgba(0,0,0,.2)'; g.font = 'bold ' + Math.round(h * 0.3) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2); };
  const txAgua = (g, w, h) => { g.fillStyle = 'rgba(70,140,200,.75)'; g.fillRect(0, 0, w, h); for (let i = 0; i < 60; i++) { g.strokeStyle = 'rgba(220,240,255,' + (0.2 + Math.random() * 0.4) + ')'; g.lineWidth = 1 + Math.random() * 2; const x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 6, y + 10, x, y + 22); g.stroke(); } };

  /* materiais de água animados (a textura corre) */
  const AGUAS = new Set();
  function matAgua(K) {
    const m = K.textura('agua363h', txAgua, 128, 256, { transparent: true, opacity: 0.82, roughness: 0.08, metalness: 0.05 });
    try { if (m.map && !m.map._r363) { const T = window.THREE || (m.map.constructor && null); m.map.wrapS = m.map.wrapT = 1000; m.map.repeat.set(1, 3); m.map.needsUpdate = true; m.map._r363 = true; } } catch (e) { /* ignora */ }
    AGUAS.add(m); return m;
  }
  /* [365ª] "a água caindo deve ficar ligada a parte do fluxo de cima. A animação deve ir para o lado em que a água está fluindo" — a água que
     corre vira UMA fita contínua (canaleta → borda → queda em parábola até as caçambas) com a coordenada v da textura = distância ao longo do
     fluxo; o material próprio rola o desenho no sentido de v (antes eram caixas soltas e a textura corria no sentido da face de cada caixa) */
  function matFluxo(K, T) {
    const m = K.textura('agua365fluxo', txAgua, 128, 256, { transparent: true, opacity: 0.82, roughness: 0.08, metalness: 0.05, side: T.DoubleSide, depthWrite: false });
    try { if (m.map && !m.map._r365) { m.map.wrapS = m.map.wrapT = 1000; m.map.repeat.set(1, 1.5); m.map.needsUpdate = true; m.map._r365 = true; } } catch (e) { /* ignora */ }
    AGUAS.add(m); return m;
  }
  /** fita de água: caminho [[x, y]…] no plano xy (em ordem, no sentido do fluxo), largura em z centrada em z0 */
  function fitaAgua(T, pts, larg, z0) {
    const pos = [], uv = [], ix = []; let s = 0;
    pts.forEach((p, i) => { if (i) s += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); pos.push(p[0], p[1], (z0 || 0) - larg / 2, p[0], p[1], (z0 || 0) + larg / 2); uv.push(0, s, 1, s); if (i) { const k = (i - 1) * 2; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g;
  }

  /* ═════════════════ ESPONJA E SABÃO ═════════════════ */
  function esponja(P, c, k) {
    const { K, T, W, D, H } = c;
    if (k === 'aco') { const g = new T.IcosahedronGeometry(1, 3); const pos = g.attributes.position; for (let i = 0; i < pos.count; i++) { const q = Math.sin(Math.round(pos.getX(i) * 1e3) * 0.1271 + Math.round(pos.getY(i) * 1e3) * 0.3117 + Math.round(pos.getZ(i) * 1e3) * 0.0747) * 43758.5, f = 0.84 + (q - Math.floor(q)) * 0.32;   /* [378ª] o mesmo ponto recebe o mesmo valor: a bucha é uma malha fechada (eram 320 triângulos soltos) */ pos.setXYZ(i, pos.getX(i) * f, pos.getY(i) * f, pos.getZ(i) * f); } g.computeVertexNormals(); g.scale(W / 2, H / 2, D / 2); P.add(g, K.metal(0xb9bec4, 0.55), 0, H / 2, 0); return; }
    if (k === 'banho') { const g = new T.SphereGeometry(1, 28, 14); g.scale(W / 2, H / 2, D / 2); P.add(g, K.textura('esp_banho', txEspuma('#f4a6c1', 3.2), 256, 256), 0, H / 2, 0); return; }
    const hf = H * 0.24, cor = k === 'cozinha_azul' ? '#5fb4e6' : '#f6d24a';
    P.caixa(W, H - hf, D, 0, hf + (H - hf) / 2, 0, K.textura('esp_' + k, txEspuma(cor), 256, 256), { r: Math.min(0.006, H / 3) });
    P.caixa(W * 0.995, hf, D * 0.995, 0, hf / 2, 0, K.textura('esp_fibra', txFibra, 256, 256), { r: 0.002 });
    if (k === 'cozinha_pega') P.caixa(W * 0.9, 0.004, 0.012, 0, hf + (H - hf) * 0.55, -D / 2 - 0.0005, K.plastico(0xb08a1a, 0.8));   /* sulco para os dedos */
  }
  function sabao(P, c, k) {
    const { K, W, D, H } = c, cfg = { coco: ['#f3efe3', 'COCO'], glicerina: ['#e3a24a', 'GLICERINA'], azul: ['#7fb2e0', 'AZUL'], neutro: ['#efe7d6', 'NEUTRO'] }[k] || ['#f3efe3', 'SABÃO'];
    if (k === 'pacote5') { const w1 = W / 5; for (let i = 0; i < 5; i++) P.caixa(w1 * 0.96, H * 0.92, D * 0.94, -W / 2 + w1 * (i + 0.5), H * 0.46, 0, K.textura('sab_coco', txSabao('#f3efe3', 'COCO'), 256, 160), { r: 0.006 }); P.caixa(W * 1.01, H * 0.98, D * 0.99, 0, H * 0.49, 0, K.vidro(0xffffff, 0.22), { r: 0.006 }); P.caixa(W * 0.3, H * 0.6, 0.001, 0, H * 0.5, D * 0.5 + 0.001, K.textura('sab_rot', (g, w, h) => { g.fillStyle = '#1565c0'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.fillText('SABÃO EM BARRA', w / 2, h * 0.45); g.font = '20px sans-serif'; g.fillText('5 × 200 g', w / 2, h * 0.75); }, 256, 128)); return; }
    const m = k === 'glicerina' ? K.vidro(0xd98a2b, 0.78) : K.textura('sab_' + k, txSabao(cfg[0], cfg[1]), 256, 160);
    P.caixa(W, H, D, 0, H / 2, 0, m, { r: Math.min(0.008, H / 3) });
    if (k === 'azul') for (let i = 0; i < 6; i++) P.caixa(W * 0.15, H * 0.02, D * 0.05, -W * 0.3 + i * W * 0.12, H + 0.0002, (i % 2 - 0.5) * D * 0.3, K.plastico(0x2d6fb5, 0.4), { ry: i * 0.7 });   /* veios */
  }

  /* ═════════════════ PAPELARIA ═════════════════ */
  function espiral(P, c, x0, x1, y0, h, z, n, r) { const { K } = c; for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * (i + 0.5) / n; P.toro(r, 0.0007, x, y0 + h / 2, z, K.metal(0xc8ccd0, 0.3), { rz: Math.PI / 2, ry: Math.PI / 2, seg: 14, segT: 5 }); } }
  function caderno(P, c, k) {
    const { K, W, D, H } = c, capa = K.textura('cad_' + k, txCapa(k === 'brochura' ? '#2e7d32' : k === 'pequeno' ? '#c2185b' : '#1565c0', k === 'brochura' ? '#81c784' : k === 'pequeno' ? '#f48fb1' : '#64b5f6', 'CADERNO', k === 'pequeno' ? '96 folhas' : '1 matéria · 96 folhas'), 256, 360), miolo = K.papel(0xf7f5ee), pautado = K.textura('pautado', txPautado(), 256, 360);
    if (k === 'aberto') {   /* aberto sobre a mesa: as duas metades com as folhas pautadas */
      const w2 = W / 2;
      [-1, 1].forEach((s) => { P.caixa(w2 - 0.004, 0.0012, D, s * (w2 / 2 + 0.002), 0.0006, 0, capa); P.caixa(w2 - 0.008, H - 0.002, D - 0.006, s * (w2 / 2 + 0.002), 0.0012 + (H - 0.002) / 2, 0, miolo); P.plano(w2 - 0.008, D - 0.006, s * (w2 / 2 + 0.002), H + 0.0003, 0, pautado, { rx: -Math.PI / 2 }); });
      espiral(P, c, 0, 0.0001, 0, 0.004, 0, 1, 0.0001); for (let i = 0; i < 22; i++) P.toro(0.004, 0.0007, 0, H * 0.6, -D / 2 + D * (i + 0.5) / 22, K.metal(0xc8ccd0, 0.3), { seg: 14, segT: 5 });
      return;
    }
    const e = 0.0012;
    P.caixa(W, e, D, 0, e / 2, 0, capa); P.caixa(W, e, D, 0, H - e / 2, 0, capa);
    P.caixa(W - 0.004, H - 2 * e, D - 0.004, 0.002, H / 2, 0, miolo);
    P.plano(W - 0.002, D, 0, H + 0.0002, 0, capa, { rx: -Math.PI / 2 });
    if (k === 'brochura') P.caixa(0.006, H + 0.0008, D, -W / 2 + 0.002, H / 2, 0, K.plastico(0x1b5e20, 0.5));   /* lombada colada/grampeada */
    else for (let i = 0; i < Math.round(D / 0.0085); i++) P.toro(H * 0.62, 0.0007, -W / 2 + 0.002, H / 2, -D / 2 + 0.006 + i * 0.0085, K.metal(0xc8ccd0, 0.3), { seg: 14, segT: 5 });
  }
  function bloco(P, c, k) {
    const { K, W, D, H } = c;
    if (k === 'autoadesivo') { const cores = [0xfff176, 0xfff59d, 0xffee58]; P.caixa(W, H, D, 0, H / 2, 0, K.papel(0xfff176)); for (let i = 0; i < 8; i++) P.caixa(W * 0.999, 0.0002, D * 0.999, 0, H * (i + 1) / 9, 0, K.papel(cores[i % 3])); P.caixa(W, 0.0003, D * 0.98, 0.002, H + 0.0003, 0.002, K.papel(0xfff59d), { rz: 0.04, rx: -0.03 }); return; }
    const pautado = K.textura('pautado_b', txPautado('rgba(60,60,60,.35)'), 256, 360);
    P.caixa(W, 0.0015, D, 0, 0.00075, 0, K.plastico(0x5d4037, 0.85));   /* papelão de trás */
    P.caixa(W - 0.001, H - 0.002, D - 0.002, 0, 0.0015 + (H - 0.002) / 2, 0.001, K.papel(0xf7f5ee));
    P.plano(W - 0.001, D - 0.004, 0, H + 0.0002, 0.002, pautado, { rx: -Math.PI / 2 });
    if (k === 'espiral_topo') for (let i = 0; i < Math.round(W / 0.007); i++) P.toro(H * 0.7, 0.0006, -W / 2 + 0.004 + i * 0.007, H / 2, -D / 2 + 0.001, K.metal(0xc8ccd0, 0.3), { ry: Math.PI / 2, seg: 12, segT: 4 });
    else P.caixa(W, 0.004, 0.012, 0, H - 0.0005, -D / 2 + 0.006, K.plastico(0xb71c1c, 0.6));   /* cola + fita do topo (bloco rasgável) */
  }
  /* lápis sem borracha: corpo sextavado (ou redondo/oval), ponta apontada (madeira + grafite) e o topo cortado reto com o grafite à mostra */
  function lapisSem(P, c, s) {
    const { K, T } = c, L = s.L || 0.175, r = s.r || 0.0037, seg = s.seg || 6, corpo = L - 0.02, mCorpo = s.natural ? K.madeira(0xd8b27a) : K.plastico(s.cor, 0.4), mGraf = K.plastico(s.grafite || 0x333333, 0.55);
    P.sub(0, r, 0, { rz: Math.PI / 2 }, (Q) => {
      const g = new T.CylinderGeometry(r, r, corpo, seg); if (s.oval) g.scale(1.9, 1, 1); Q.add(g, mCorpo, 0, 0, 0);
      Q.cil(r * 0.98, 0.0009, 0.02, 0, -corpo / 2 - 0.01, 0, K.madeira(0xe0b47a), { seg }); Q.cil(0.0009, 0.0001, 0.005, 0, -corpo / 2 - 0.0225, 0, mGraf, { seg: 8 });
      Q.cil(r * 0.98, r * 0.98, 0.0006, 0, corpo / 2 + 0.0003, 0, K.madeira(0xe6c08c), { seg }); Q.cil(0.0011, 0.0011, 0.0008, 0, corpo / 2 + 0.0005, 0, mGraf, { seg: 10 });   /* topo cortado: madeira + grafite */
      if (s.faixa) Q.cil(r * 1.01, r * 1.01, 0.012, 0, corpo / 2 - 0.012, 0, K.plastico(0x111111, 0.4), { seg });
    });
  }

  /* ═════════════════ PANETONE ═════════════════ */
  const PANET = {
    frutas_400_caixa: ['Panetone de frutas 400 g — caixa', 0.15, 0.115, 'frutas', 'caixa', '400 g'],
    frutas_400_saco: ['Panetone de frutas 400 g — saco estilizado com laço', 0.15, 0.115, 'frutas', 'saco', '400 g'],
    frutas_300_saco: ['Panetone de frutas 300 g — saco', 0.135, 0.1, 'frutas', 'saco', '300 g'],
    frutas_500_caixa: ['Panetone de frutas 500 g — caixa', 0.16, 0.125, 'frutas', 'caixa', '500 g'],
    chocotone_400_caixa: ['Chocotone (gotas de chocolate) 400 g — caixa', 0.15, 0.115, 'choc', 'caixa', '400 g'],
    chocotone_300_saco: ['Chocotone 300 g — saco estilizado', 0.135, 0.1, 'choc', 'saco', '300 g'],
    mini_frutas_80: ['Mini panetone de frutas 80 g — caixinha', 0.075, 0.065, 'frutas', 'caixa', '80 g'],
    mini_chocotone_80: ['Mini chocotone 80 g — saquinho', 0.075, 0.065, 'choc', 'saco', '80 g'],
    frutas_400_sem: ['Panetone de frutas 400 g — sem embalagem (forminha de papel)', 0.15, 0.115, 'frutas', 'nada', ''],
    chocotone_400_sem: ['Chocotone 400 g — sem embalagem', 0.15, 0.115, 'choc', 'nada', ''],
  };
  function panetone(P, c, k) {
    const { K } = c, [, Dm, Hm, sabor, emb, peso] = PANET[k], choc = sabor === 'choc', r = Dm / 2, hf = Hm * 0.72;
    const corpo = (y0) => {
      P.torno([[r * 0.97, 0], [r, 0.002], [r, hf]], 0, y0, 0, K.textura('forminha', txForminha, 256, 64), { seg: 36 });   /* forminha de papel */
      const casca = K.textura('pan_topo' + (choc ? 'c' : 'f'), (g, w, h) => { txCasca(true)(g, w, h); if (choc) { for (let i = 0; i < 40; i++) { g.fillStyle = '#2a170c'; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 3, 0, TAU); g.fill(); } } else for (let i = 0; i < 25; i++) { g.fillStyle = ['#c62828', '#2e7d32', '#ef6c00'][i % 3]; g.fillRect(Math.random() * w, Math.random() * h, 4, 3); } }, 256, 128);
      P.torno([[r * 1.03, hf - 0.003], [r * 1.04, hf + 0.004], [r * 0.95, hf + (Hm - hf) * 0.6], [r * 0.7, hf + (Hm - hf) * 0.92], [r * 0.3, Hm], [0, Hm + 0.002]], 0, y0, 0, casca, { seg: 36 });   /* cúpula dourada transbordando */
      P.add(new c.T.CircleGeometry(r * 0.975, 32), K.textura('forminha', txForminha, 256, 64), 0, y0 + 0.0006, 0, { rx: Math.PI / 2 });   /* [378ª] fundo da forminha: o disco olhava para cima, dentro do bolo, e por baixo o panetone era oco */
      P.torno([[r * 0.42, Hm * 0.98], [r * 0.18, Hm * 1.035], [0, Hm * 1.04]], 0, y0, 0, K.plastico(choc ? 0x3a2212 : 0xe9e0cf, 0.5), { seg: 24 });   /* corte em cruz/glaceado no alto */
    };
    if (emb === 'caixa') {
      const L = Dm + 0.012, Hc = Hm + 0.012, est = K.textura('panbox_' + sabor + peso, txPanetone(choc ? 'Chocotone' : 'Panetone', peso, choc ? '#4e2a12' : '#8e1b1b', choc ? '#c79a3a' : '#1b5e20'), 256, 256);
      P.caixa(L, Hc, L, 0, Hc / 2, 0, est); P.caixa(L * 0.55, 0.004, 0.025, 0, Hc + 0.002, 0, K.plastico(0xffd34d, 0.4));   /* alça */
      P.caixa(L * 0.5, Hc * 0.4, 0.001, 0, Hc * 0.55, L / 2 + 0.0008, K.vidro(0xffffff, 0.25));   /* janela de celofane */
      corpo(0.004);
      return;
    }
    corpo(0);
    if (emb === 'saco') {   /* saco estilizado de celofane estampado, franzido no alto com laço */
      const cor = choc ? 0x7a4a1a : 0xc62828;
      P.torno([[r * 1.12, 0], [r * 1.16, Hm * 0.5], [r * 1.1, Hm * 1.05], [r * 0.5, Hm * 1.22], [r * 0.12, Hm * 1.3], [r * 0.25, Hm * 1.48], [r * 0.32, Hm * 1.55]], 0, 0, 0, K.vidro(0xfff3d6, 0.3), { seg: 28 });
      P.toro(r * 0.13, 0.004, 0, Hm * 1.3, 0, K.plastico(cor, 0.35), { rx: Math.PI / 2, seg: 18 });
      [-1, 1].forEach((s) => { P.caixa(r * 0.45, 0.003, 0.02, s * r * 0.24, Hm * 1.3, 0, K.plastico(cor, 0.35), { rz: s * 0.5 }); P.caixa(0.012, 0.002, r * 0.5, s * r * 0.1, Hm * 1.24, r * 0.2, K.plastico(cor, 0.35), { rx: 0.9, rz: s * 0.3 }); });
      P.plano(r * 1.2, Hm * 0.45, 0, Hm * 0.45, r * 1.17, K.textura('pansaco_' + sabor + peso, txPanetone(choc ? 'Chocotone' : 'Panetone', peso, choc ? '#4e2a12' : '#8e1b1b', '#c79a3a'), 256, 160));
    }
  }

  /* ═════════════════ PÃES ═════════════════ */
  const PAES = {
    cacetinho: ['Cacetinho (pão francês do RS, 50 g, com pestana)', 0.11, 0.07, 0.06, 'papel'],
    forma: ['Pão de forma tradicional 500 g (fatiado)', 0.22, 0.11, 0.115, 'plastico'],
    forma_integral: ['Pão de forma integral 500 g (fatiado)', 0.22, 0.11, 0.115, 'plastico'],
    baguete: ['Baguete (60 cm)', 0.6, 0.065, 0.055, 'papel'],
    caseiro: ['Pão caseiro / sovado (redondo)', 0.2, 0.2, 0.1, 'plastico'],
    sirio: ['Pão sírio (pita) — pacote com 6', 0.2, 0.2, 0.04, 'plastico'],
    hotdog: ['Pão de cachorro-quente — 4 unidades', 0.18, 0.17, 0.055, 'plastico'],
    broa: ['Broa de milho', 0.13, 0.13, 0.08, 'papel'],
    pao_queijo: ['Pão de queijo — 6 unidades', 0.15, 0.1, 0.04, 'papel'],
  };
  function paoNovo(P, c, k) {
    const { K, T, W, D, H } = c, casca = K.textura('casca_' + (k === 'broa' ? 'b' : k === 'forma_integral' ? 'i' : 'n'), txCasca(k === 'forma_integral'), 256, 128);
    const elip = (rx, ry, rz, x, y, z, m, opc) => { const g = new T.SphereGeometry(1, 24, 14); g.scale(rx, ry, rz); P.add(g, m || casca, x, y, z, opc); };
    if (k === 'cacetinho') { elip(W / 2, H / 2, D / 2, 0, H / 2, 0); P.add(window.CatalogoCasa.corteDePao(T, W / 2, H / 2, D / 2, W * 0.74, 0.017, 0, 0.12), K.plastico(0xe8c48a, 0.8), 0, H / 2, 0); }
    else if (k === 'forma' || k === 'forma_integral') {
      const n = 18, e = (W - 0.02) / n, miolo = K.textura('miolo_' + k, txMioloPao(k === 'forma_integral'), 128, 128);
      for (let i = 0; i < n; i++) { const x = -W / 2 + 0.01 + e * (i + 0.5); P.caixa(e * 0.96, H * 0.82, D * 0.96, x, H * 0.41, 0, miolo); P.cil(D * 0.48, D * 0.48, e * 0.96, x, H * 0.82, 0, casca, { rz: Math.PI / 2, seg: 20, thetaL: Math.PI }); }
      [-1, 1].forEach((s) => P.caixa(0.01, H * 0.9, D, s * (W / 2 - 0.005), H * 0.45, 0, casca, { r: 0.004 }));   /* as pontas (casca) */
    } else if (k === 'baguete') { elip(W / 2, H / 2, D / 2, 0, H / 2, 0); for (let i = 0; i < 5; i++) P.add(window.CatalogoCasa.corteDePao(T, W / 2, H / 2, D / 2, 0.075, 0.016, -W * 0.34 + i * W * 0.17, 0.45), K.plastico(0xe8c48a, 0.8), 0, H / 2, 0); }
    else if (k === 'caseiro') { elip(W / 2, H / 2, D / 2, 0, H / 2, 0); P.add(window.CatalogoCasa.corteDePao(T, W / 2, H / 2, D / 2, W * 0.62, D * 0.13, 0, 0.1), K.plastico(0xe8c48a, 0.8), 0, H / 2, 0); }
    else if (k === 'sirio') { for (let i = 0; i < 6; i++) { const g = new T.CylinderGeometry(W / 2, W / 2, 0.006, 32); P.add(g, K.textura('sirio', (g2, w, h) => { g2.fillStyle = '#e8cfa0'; g2.fillRect(0, 0, w, h); for (let j = 0; j < 40; j++) { g2.fillStyle = 'rgba(150,90,30,.4)'; g2.beginPath(); g2.arc(Math.random() * w, Math.random() * h, 4 + Math.random() * 6, 0, TAU); g2.fill(); } }, 128, 128), 0, 0.003 + i * 0.0062, 0); } }
    else if (k === 'hotdog') { for (let i = 0; i < 4; i++) { const z = -D / 2 + D * (i + 0.5) / 4; elip(W / 2, H / 2, D / 9, 0, H / 2, z); } }
    else if (k === 'broa') { P.torno([[W * 0.3, 0], [W * 0.44, H * 0.08], [W / 2, H * 0.36], [W * 0.43, H * 0.74], [W * 0.22, H * 0.96], [0, H]], 0, 0, 0, K.textura('broa', (g, w, h) => { g.fillStyle = '#d9a53a'; g.fillRect(0, 0, w, h); ruido(g, w, h, 600, ['rgba(130,80,10,.4)', 'rgba(255,230,150,.5)'], 2); }, 128, 128), { seg: 28, suave: 14 }); }
    else if (k === 'pao_queijo') { for (let i = 0; i < 6; i++) { const x = -W / 3 + (i % 3) * W / 3, z = i < 3 ? -D / 4 : D / 4; elip(0.022, 0.018, 0.022, x, 0.018, z, K.textura('pqueijo', (g, w, h) => { g.fillStyle = '#e8c26a'; g.fillRect(0, 0, w, h); ruido(g, w, h, 300, ['rgba(160,100,20,.4)', 'rgba(255,240,180,.5)'], 3); }, 128, 128)); } }
  }
  /* embalagem opcional (Configurações do objeto › "Com embalagem"): saco plástico estampado com fecho ou saco de papel pardo */
  function embalagemPao(P, c, tipoEmb) {
    const { K, W, D, H } = c;
    if (tipoEmb === 'papel') { P.caixa(W * 1.08, H * 1.25, D * 1.15, 0, H * 0.62, 0, K.textura('kraft', txKraft, 256, 256), { r: 0.004 }); P.caixa(W * 1.08, 0.012, D * 1.15 * 0.6, 0, H * 1.25 + 0.004, 0, K.textura('kraft', txKraft, 256, 256), { rx: 0.2 }); return; }
    P.caixa(W * 1.06, H * 1.06, D * 1.08, 0, H * 0.53, 0, K.vidro(0xffffff, 0.18), { r: Math.min(0.02, H / 3) });
    P.plano(W * 0.9, H * 0.8, 0, H * 0.5, D * 0.54 + 0.001, K.textura('saco_pao', txSacoPao('#c62828', 'PÃO'), 256, 200));
    P.cil(0.006, 0.006, 0.02, W * 0.53 + 0.012, H * 0.53, 0, K.plastico(0x1565c0, 0.4), { rz: Math.PI / 2, seg: 10 });   /* fecho (lacre) */
    P.torno([[0.002, 0], [0.012, 0.004], [D * 0.3, 0.03], [D * 0.36, 0.045]], W * 0.53 + 0.03, H * 0.53, 0, K.vidro(0xffffff, 0.2), { seg: 14, rz: -Math.PI / 2 });   /* a sobra do saco franzida */
  }

  /* ═════════════════ SERRA DE FITA PARA METAIS ═════════════════ */
  /* [365ª, lote 2] REFEITA. Pedido: "serra de fita horizontal, pesquise sobre a mecânica […] a lâmina não pode ficar flutuando por baixo das
   * polias; a peça de metal cortada deve virar 2 objetos com as dimensões reduzidas; o tubo preto está flutuando e há partes invisíveis; o
   * pistão hidráulico deve acompanhar a mesa; ligar/desligar/levantar/abaixar". Como as serras de fita horizontais de verdade (4×6", 7×12"):
   *  • o ARCO é articulado num pino na ponta do motor (eixo z, atrás do volante de tração) e desce girando no plano da fita: o corte fica sempre
   *    no mesmo plano (z = zF), como a lâmina de verdade (antes o arco girava para trás e a lâmina "andava" pela peça);
   *  • a FITA é um laço fechado: abraça os dois volantes (anel em volta de cada um), o trecho de cima corre deitado e o de baixo sai deitado
   *    dos volantes e é TORCIDO 90° pelos rolamentos das guias, ficando em pé (dentes para baixo) entre as guias — onde corta;
   *  • a MORSA prende a barra só de um lado da fita (a fita passa rente aos mordentes) e a barra é um OBJETO de verdade ('barra-metal-365'):
   *    no fim do corte (fim de curso) a máquina desliga e a barra vira DOIS objetos, cada um com o seu comprimento (a fresta de 1 mm da fita
   *    some em cavaco) — dá para pegar as peças com a mão (E) como qualquer objeto;
   *  • o CILINDRO HIDRÁULICO liga a base ao braço do arco e acompanha o arco o tempo todo (corpo preso embaixo, haste presa no braço);
   *  • a MANGUEIRA do fluido sai da bomba, sobe colada no gabinete até o pino da articulação e segue presa no arco até o bico da guia.
   * Medidas (m, origem no centro da base, y = chão): gabinete 1,30 × 0,52 × 0,70; mesa a 0,72 com fenda para a fita; pino em (0,62; 0,80). */
  const SF = { yMesa: 0.72, piv: [0.62, 0.80], zF: 0.05, R: 0.17, xRoda: 0.42, yRoda: 0.897, yFita: 0.727, xGuia: 0.2, ang0: 0.42, aCont: 0.115,
    cilB: [0.25, 0.42, -0.30], cilA: [0.25, 0.85] };
  const rot2 = (x, y, a) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a)];
  function serraFita(P, c) {
    const { K } = c, ver = K.pintado(0x2e7d32), cinza = K.pintado(0x5f6b73), aco = K.metal(0xb8bec4, 0.3), pre = K.plastico(0x1d1f22, 0.6), fitaM = K.metal(0xd9dde1, 0.25), y = SF.yMesa, zF = SF.zF;
    /* gabinete (tanque do fluido dentro), rodapé, visor de nível, bomba e botoeira */
    P.caixa(1.3, 0.68, 0.52, 0, 0.36, 0, ver, { r: 0.008 }); P.caixa(1.34, 0.05, 0.58, 0, 0.025, 0, cinza);
    P.caixa(0.16, 0.05, 0.004, -0.4, 0.2, 0.262, K.plastico(0x0b1d2a, 0.3)); P.caixa(0.14, 0.03, 0.002, -0.4, 0.195, 0.265, K.plastico(0xbcd7e6, 0.3));   /* visor do nível do fluido */
    /* mesa (bandeja de cavacos) em duas partes com a FENDA por onde a fita passa no fim do corte */
    const zA = zF - 0.015, zB = zF + 0.015; P.caixa(1.36, 0.02, zA + 0.3, 0, y - 0.01, (-0.3 + zA) / 2, cinza); P.caixa(1.36, 0.02, 0.3 - zB, 0, y - 0.01, (zB + 0.3) / 2, cinza);
    P.caixa(1.36, 0.03, 0.02, 0, y + 0.005, -0.29, cinza); P.caixa(1.36, 0.03, 0.02, 0, y + 0.005, 0.29, cinza);   /* bordas da bandeja */
    P.caixa(0.08, 0.16, 0.06, 0.55, 0.52, 0.29, cinza); [[0x16a34a, 0.56], [0xdc2626, 0.48]].forEach(([cor, yy]) => P.cil(0.012, 0.012, 0.012, 0.55, yy, 0.326, K.plastico(cor, 0.4), { rx: Math.PI / 2, seg: 12 }));   /* botoeira */
    P.cil(0.045, 0.045, 0.1, 0.7, 0.32, 0.1, K.pintado(0x1565c0), { seg: 16 }); P.caixa(0.06, 0.06, 0.06, 0.68, 0.24, 0.1, cinza);   /* bomba do fluido (presa na lateral) */
    P.tuboDobrado([[0.7, 0.37, 0.1], [0.7, 0.7, 0.1], [0.7, 0.76, 0.06], [SF.piv[0] + 0.03, SF.piv[1], 0.06]], 0.007, K.borracha(0x111111), { raio: 0.03 });   /* mangueira até o pino */
    for (let i = 0; i < 3; i++) P.caixa(0.016, 0.012, 0.03, 0.7, 0.45 + i * 0.1, 0.1, aco);   /* braçadeiras (a mangueira fica colada) */
    /* MORSA: mordente fixo e móvel só ATRÁS da fita (z < zF − 0,025), fuso e volante; batente de comprimento na frente */
    const zM1 = -0.28, zM2 = zF - 0.025, dM = zM2 - zM1, zcM = (zM1 + zM2) / 2;
    P.caixa(0.06, 0.1, dM, -0.056, y + 0.05, zcM, cinza); P.caixa(0.06, 0.1, dM, 0.056, y + 0.05, zcM, cinza);
    P.caixa(0.012, 0.08, dM, -0.02, y + 0.045, zcM, K.metal(0x7a8288, 0.5)); P.caixa(0.012, 0.08, dM, 0.02, y + 0.045, zcM, K.metal(0x7a8288, 0.5));   /* placas de aço dos mordentes */
    P.cilDeitado(0.012, 0.34, 'x', 0.26, y + 0.05, zcM, aco); P.toro(0.07, 0.008, 0.44, y + 0.05, zcM, pre, { ry: Math.PI / 2, seg: 22 }); for (let i = 0; i < 3; i++) P.caixa(0.004, 0.13, 0.008, 0.44, y + 0.05, zcM, aco, { rx: i * Math.PI / 3 });
    P.caixa(0.04, 0.03, 0.04, 0.42, y + 0.015, zcM, cinza);
    P.cilDeitado(0.006, 0.2, 'z', -0.12, y + 0.03, 0.39, aco); P.caixa(0.05, 0.08, 0.01, -0.12, y + 0.06, 0.4, cinza);   /* batente */
    /* pino da articulação: dois olhais na mesa + pino */
    [-0.17, 0.02].forEach((z) => P.caixa(0.08, 0.12, 0.02, SF.piv[0], y + 0.06, z, cinza)); P.cilDeitado(0.02, 0.24, 'z', SF.piv[0], SF.piv[1], -0.07, aco);
    /* suporte do cilindro na traseira do gabinete */
    P.caixa(0.06, 0.06, 0.06, SF.cilB[0], SF.cilB[1], -0.29, cinza);
    /* ARCO (gira em torno do pino; coordenadas do arco = objeto − pino) */
    const px = SF.piv[0], py = SF.piv[1], L = (x, yy) => [x - px, yy - py];
    P.sub(px, py, 0, { parte: 'arco363' }, (Q) => {
      const [xc, yW] = L(0, SF.yRoda), xE = xc - SF.xRoda, xD = xc + SF.xRoda, yF = SF.yFita - py;
      Q.caixa(1.0, 0.12, 0.05, xc, yW, -0.025, cinza, { r: 0.01 });   /* viga do arco (atrás dos volantes) */
      const [bx, by] = L(0.58, 0.85); Q.caixa(0.16, 0.12, 0.15, bx, by, -0.075, cinza);   /* braço do pino */
      [xE, xD].forEach((xr) => { Q.cilDeitado(0.02, 0.04, 'z', xr, yW, 0.015, aco); Q.cilDeitado(SF.R + 0.03, 0.01, 'z', xr, yW, 0.006, ver, { seg: 32 }); });   /* eixos e tampas de trás */
      /* volantes (giram) e o anel da fita em volta de cada um */
      [[-1, xE], [1, xD]].forEach(([s, xr]) => { Q.sub(xr, yW, zF, { parte: 'volante363_' + s, rx: Math.PI / 2 }, (R) => { R.cil(SF.R - 0.004, SF.R - 0.004, 0.03, 0, 0, 0, aco, { seg: 32 }); R.cil(0.03, 0.03, 0.04, 0, 0, 0, pre, { seg: 14 }); for (let i = 0; i < 4; i++) R.caixa(SF.R * 1.7, 0.006, 0.02, 0, 0.016, 0, cinza, { ry: i * Math.PI / 4 }); R.cil(SF.R + 0.0006, SF.R + 0.0006, 0.024, 0, 0, 0, fitaM, { seg: 40, aberto: true }); }); });
      /* fita: trecho de cima, deitado */
      Q.caixa(SF.xRoda * 2, 0.0009, 0.024, xc, yW + SF.R + 0.0006, zF, fitaM);
      /* trecho de baixo: sai deitado dos volantes, torce 90° até as guias e fica em pé entre elas (dentes para baixo) */
      const xg1 = xc - SF.xGuia, xg2 = xc + SF.xGuia, nT = 6;
      [[xE, xg1], [xD, xg2]].forEach(([x0, x1]) => { for (let i = 0; i < nT; i++) { const f = (i + 0.5) / nT, xx = x0 + (x1 - x0) * f; Q.caixa(Math.abs(x1 - x0) / nT + 0.001, 0.0009, 0.024, xx, yF, zF, fitaM, { rx: f * Math.PI / 2 }); } });
      Q.caixa(xg2 - xg1, 0.024, 0.0009, xc, yF, zF, fitaM);
      for (let i = 0; i < 48; i++) Q.caixa(0.0035, 0.004, 0.0013, xg1 + 0.004 + i * (xg2 - xg1 - 0.008) / 47, yF - 0.013, zF, K.metal(0x9aa1a8, 0.3));   /* dentes */
      /* guias: braço que desce da viga, bloco em U por cima da fita e rolamentos dos dois lados + o de encosto */
      [xg1, xg2].forEach((xg, i) => {
        const yTop = yW - 0.06, yBl = yF + 0.03; Q.caixa(0.04, yTop - yBl, 0.03, xg, (yTop + yBl) / 2, 0.0, cinza);
        Q.caixa(0.05, 0.025, 0.06, xg, yBl, zF - 0.01, cinza); [-1, 1].forEach((s) => Q.cil(0.011, 0.011, 0.014, xg, yF + 0.005, zF + s * 0.0115, K.metal(0x8a9096, 0.4), { seg: 14 }));
        Q.cilDeitado(0.01, 0.012, 'z', xg, yF + 0.023, zF, K.metal(0x8a9096, 0.4), { seg: 14 });
        if (i === 0) { Q.cil(0.004, 0.003, 0.035, xg + 0.03, yF + 0.03, zF + 0.02, K.metal(0xd4d4d8, 0.3), { seg: 10 }); }   /* bico do fluido */
      });
      /* mangueira presa no arco: do pino até o bico da guia da esquerda */
      Q.tuboDobrado([[0.03, 0, 0.06], [-0.1, 0.17, 0.02], [xg1 + 0.03, yW + 0.07, 0.02], [xg1 + 0.03, yF + 0.05, zF + 0.02]], 0.006, K.borracha(0x111111), { raio: 0.03 });
      /* motor + redutor de rosca sem fim no volante de tração (direita), alça na ponta livre (esquerda) */
      Q.caixa(0.14, 0.14, 0.1, xD, yW + 0.03, -0.1, cinza, { r: 0.01 });
      Q.cilDeitado(0.07, 0.22, 'x', xD - 0.13, yW + 0.12, -0.12, K.pintado(0x37474f), { seg: 20 }); for (let i = 0; i < 6; i++) Q.caixa(0.2, 0.004, 0.012, xD - 0.13, yW + 0.12 + Math.cos(i) * 0.07, -0.12 + Math.sin(i) * 0.07, K.pintado(0x263238));
      Q.caixa(0.02, 0.07, 0.02, xE - 0.12, yW + 0.09, -0.025, cinza); Q.caixa(0.02, 0.07, 0.02, xE + 0.06, yW + 0.09, -0.025, cinza); Q.cilDeitado(0.014, 0.2, 'x', xE - 0.03, yW + 0.125, -0.025, pre);
      /* braço do cilindro: da viga até o plano do cilindro (z = −0,30) */
      const [ax, ay] = L(SF.cilA[0], SF.cilA[1]); Q.caixa(0.04, 0.04, 0.27, ax, ay, -0.165, cinza); Q.caixa(0.05, 0.05, 0.03, ax, ay, -0.3, cinza);
    });
    /* cilindro hidráulico: corpo (preso embaixo) + haste (presa no braço do arco), no plano z = −0,30 — orientados a cada quadro */
    const [bx0, by0, bz0] = SF.cilB;
    P.sub(bx0, by0, bz0, { parte: 'cilindro363' }, (Q) => { Q.cil(0.028, 0.028, 0.22, 0, 0.11, 0, K.pintado(0xc62828), { seg: 16 }); Q.cil(0.032, 0.032, 0.02, 0, 0.0, 0, cinza, { seg: 16 }); Q.cil(0.032, 0.032, 0.02, 0, 0.22, 0, cinza, { seg: 16 }); Q.cil(0.008, 0.008, 0.04, 0.03, 0.19, 0, aco, { rz: Math.PI / 2, seg: 8 }); Q.cil(0.014, 0.014, 0.02, 0.055, 0.19, 0, K.plastico(0x111111, 0.5), { rz: Math.PI / 2, seg: 12 }); });
    P.sub(bx0, by0, bz0, { parte: 'haste363' }, (Q) => Q.cil(0.012, 0.012, 0.3, 0, 0.15, 0, K.cromo(), { seg: 12 }));
    P.sub(0, 0, 0, { parte: 'gotas363' }, (Q) => { for (let i = 0; i < 10; i++) Q.esfera(0.004, 0, 0, 0, K.vidro(0xe6f0f7, 0.7), { seg: 6, segV: 4 }); });
    P.sub(0, 0, 0, { parte: 'cavaco365' }, (Q) => { for (let i = 0; i < 12; i++) Q.caixa(0.004, 0.0015, 0.002, 0, 0, 0, K.metal(0x9aa1a8, 0.4)); });
  }
  const ESTADO = new Map();
  const est = (o) => { let s = ESTADO.get(o.id); if (!s) { s = { a: o.arcoBaixo363 ? 0 : SF.ang0, fase: o.ligada363 ? 1 : 0, t: 0, som: null }; ESTADO.set(o.id, s); } return s; };
  /** ponto do arco (coords do objeto em a = 0) → coords do objeto no ângulo a (a > 0 = levantado) */
  const noArco = (x, yy, a) => { const [rx, ry] = rot2(x - SF.piv[0], yy - SF.piv[1], -a); return [SF.piv[0] + rx, SF.piv[1] + ry]; };
  /** altura da borda dos dentes sobre a barra (x = 0) no ângulo a */
  const yDentes = (a) => noArco(0, SF.yFita - 0.012, a)[1];
  function poseSerra(g, a) {
    const arco = parteDe(g, 'arco363'); if (!arco) return; arco.rotation.set(0, 0, -a);
    const [ax, ay] = noArco(SF.cilA[0], SF.cilA[1], a), [bx, by] = SF.cilB, dx = ax - bx, dy = ay - by, Lc = Math.hypot(dx, dy) || 0.1, rz = -Math.atan2(dx, dy);
    const c = parteDe(g, 'cilindro363'); if (c) c.rotation.set(0, 0, rz);
    const h = parteDe(g, 'haste363'); if (h) { h.rotation.set(0, 0, rz); h.scale.y = Math.max(0.2, (Lc - 0.12) / 0.3); h.position.set(bx + dx / Lc * 0.12, by + dy / Lc * 0.12, SF.cilB[2]); }
  }
  /* barras que estão na morsa (no plano do corte, na altura da mesa) */
  const BARRAS = /^(barra-metal-365|vergalhao|tubo-aco|perfil-aco|cantoneira)/;
  function barraNaMorsa(serra) {
    const V = V3(), mapa = V && V._map; if (!mapa) return null;
    const a = -(+serra.angulo || 0), ca = Math.cos(a), sa = Math.sin(a), yM = (+serra.elevacao || 0) + SF.yMesa;
    const local = (o) => { const dx = o.x - serra.x, dz = o.y - serra.y; return [dx * ca - dz * sa, dx * sa + dz * ca]; };
    const c = (mapa.objects || []).filter((o) => o !== serra && BARRAS.test(o.tipo || '') && Math.abs((+o.elevacao || 0) - yM) < 0.06).map((o) => ({ o, l: local(o) })).filter(({ l }) => Math.abs(l[0]) < 0.12 && Math.abs(l[1]) < 0.7);
    c.sort((p, q) => Math.abs(p.l[0]) - Math.abs(q.l[0])); return c.length ? c[0].o : null;
  }
  /** põe uma barra redonda de aço na morsa (atravessando o plano da fita) */
  function porBarra(serra, modelo) {
    const V = V3(), mapa = (V && V._map) || (window.MapView && MapView._map); if (!mapa) return null;
    const sa = +serra.angulo || 0, th = -sa, lz = -0.01, md = OD().REG['barra-metal-365'].modelos[modelo || 'redonda_50'];
    const o = { id: 'obj_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), tipo: 'barra-metal-365', modelo: modelo || 'redonda_50', nome: 'Barra de aço', x: +(serra.x + lz * Math.sin(th)).toFixed(4), y: +(serra.y + lz * Math.cos(th)).toFixed(4), elevacao: +((+serra.elevacao || 0) + SF.yMesa).toFixed(4), angulo: sa + Math.PI / 2, piso: serra.piso || 0, largura: 0.6, profundidade: md.d, altura: md.h };
    if (serra.layerId) o.layerId = serra.layerId;
    mapa.objects.push(o);
    try { if (V && V._engine && V._map === mapa && V._engine.rebuildObjectIncremental(o) === false && V._rebuildScene) V._rebuildScene(); } catch (e) { /* ignora */ }
    try { if (window.DB) DB.saveMap(mapa); } catch (e) { /* ignora */ }
    return o;
  }

  /* ═════════════════ BARRAS / TUBOS / PERFIS DE AÇO (cortáveis) ═════════════════ */
  /* [365ª] a peça que a serra de fita corta é um objeto à parte: comprimento = largura (eixo x local); seção na profundidade × altura */
  const BARRA_MOD = {
    redonda_50: ['Barra redonda de aço SAE 1020 Ø 50 mm', 0.05, 0.05],
    redonda_25: ['Barra redonda de aço Ø 1" (25,4 mm)', 0.0254, 0.0254],
    quadrada_40: ['Barra quadrada de aço 40 × 40 mm', 0.04, 0.04],
    sextavada_32: ['Barra sextavada de aço 32 mm', 0.037, 0.032],
    chata_50x10: ['Barra chata 2" × 3/8" (50 × 10 mm)', 0.05, 0.01],
    tubo_48: ['Tubo redondo Ø 48,3 × 3,2 mm (1 1/2")', 0.0483, 0.0483],
    tubo_q40: ['Tubo quadrado (metalon) 40 × 40 × 2 mm', 0.04, 0.04],
    cantoneira_50: ['Cantoneira de abas iguais 2" × 3/16" (50 × 5 mm)', 0.05, 0.05],
    perfil_u: ['Perfil U enrijecido 75 × 40 mm', 0.04, 0.075],
  };
  function barraMetal(P, c, k) {
    const { K, T, W } = c, d = BARRA_MOD[k][1], h = BARRA_MOD[k][2], aco = K.metal(0x8e959c, 0.42), r = d / 2;
    const ext = (shape) => P.extrudar(shape, W, 0, 0, 0, aco, { ry: Math.PI / 2, curva: 20 });
    const ret = (x0, y0, x1, y1, buraco) => { const s = new T.Shape(); s.moveTo(x0, y0); s.lineTo(x1, y0); s.lineTo(x1, y1); s.lineTo(x0, y1); s.lineTo(x0, y0); if (buraco) s.holes.push(buraco); return s; };
    if (k === 'redonda_50' || k === 'redonda_25') { P.cilDeitado(r, W, 'x', 0, r, 0, aco, { seg: 24 }); return; }
    if (k === 'sextavada_32') { P.cilDeitado(h / 2 / Math.cos(Math.PI / 6), W, 'x', 0, h / 2, 0, aco, { seg: 6, ry: 0 }); return; }
    if (k === 'quadrada_40' || k === 'chata_50x10') { P.caixa(W, h, d, 0, h / 2, 0, aco); return; }
    if (k === 'tubo_48') { const s = new T.Shape(); s.absarc(0, r, r, 0, Math.PI * 2, false); const b = new T.Path(); b.absarc(0, r, r - 0.0032, 0, Math.PI * 2, true); s.holes.push(b); ext(s); return; }
    if (k === 'tubo_q40') { const e = 0.002, b = new T.Path(); b.moveTo(-r + e, e); b.lineTo(-r + e, h - e); b.lineTo(r - e, h - e); b.lineTo(r - e, e); b.lineTo(-r + e, e); ext(ret(-r, 0, r, h, b)); return; }
    if (k === 'cantoneira_50') { const e = 0.005, s = new T.Shape(); s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, e); s.lineTo(-r + e, e); s.lineTo(-r + e, h); s.lineTo(-r, h); s.lineTo(-r, 0); ext(s); return; }
    if (k === 'perfil_u') { const e = 0.003, s = new T.Shape(); s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, 0.015); s.lineTo(r - e, 0.015); s.lineTo(r - e, e); s.lineTo(-r + e, e); s.lineTo(-r + e, h - e); s.lineTo(r - e, h - e); s.lineTo(r - e, h - 0.015); s.lineTo(r, h - 0.015); s.lineTo(r, h); s.lineTo(-r, h); s.lineTo(-r, 0); ext(s); }
  }

  /* ═════════════════ SERRA CIRCULAR DE BANCADA ═════════════════ */
  const SC = { yMesa: 0.86, W: 1.0, D: 0.72, rDisco: 0.127, xDisco: 0.0 };
  function serraCircular(P, c) {
    const { K } = c, y = SC.yMesa, cinza = K.pintado(0x546e7a), ama = K.pintado(0xf9a825), aco = K.metal(0xc2c7cc, 0.28);
    P.caixa(SC.W, 0.03, SC.D, 0, y - 0.015, 0, K.metal(0xa7adb3, 0.4));   /* mesa de ferro fundido */
    P.caixa(0.012, 0.031, 0.3, SC.xDisco, y - 0.015, 0.05, K.plastico(0xd32f2f, 0.5));   /* inserto da fenda (vermelho) */
    [[-0.45, -0.31], [0.45, -0.31], [-0.45, 0.31], [0.45, 0.31]].forEach(([x, z]) => { P.caixa(0.05, y - 0.03, 0.05, x, (y - 0.03) / 2, z, cinza); });   /* pés */
    P.caixa(0.82, 0.4, 0.58, 0, y - 0.25, 0, cinza, { r: 0.01 }); P.caixa(0.86, 0.03, 0.62, 0, 0.12, 0, cinza);   /* gabinete + travessa */
    P.cil(0.08, 0.08, 0.1, 0.25, y - 0.28, -0.1, ama, { rz: Math.PI / 2, seg: 18 }); P.cilDeitado(0.06, 0.12, 'x', 0.25, y - 0.28, -0.1, K.pintado(0x37474f)); P.caixa(0.1, 0.12, 0.1, 0.25, y - 0.4, -0.1, cinza);   /* motor (correia até o eixo do disco) */
    P.cil(0.05, 0.05, SC.D / 2 - 0.27, -0.3, y - 0.3, (SC.D / 2 + 0.29) / 2, K.plastico(0x212121, 0.5), { rx: Math.PI / 2, seg: 16 });   /* saída de pó — [378ª] sai do gabinete */
    P.caixa(0.03, 0.03, SC.D / 2 - 0.29, 0.3, y - 0.1, (SC.D / 2 + 0.28) / 2, cinza); P.cil(0.008, 0.008, SC.D / 2 - 0.26, 0, y - 0.18, (SC.D / 2 + 0.3) / 2, aco, { rx: Math.PI / 2, seg: 10 }); [0, 1, 2].forEach((i) => P.caixa(0.012, 0.058, 0.006, Math.sin(i * TAU / 3) * 0.029, y - 0.18 + Math.cos(i * TAU / 3) * 0.029, SC.D / 2 + 0.02, aco, { rz: -i * TAU / 3 }));   /* [378ª] suporte da chave, eixo e raios do volante */
    P.caixa(0.1, 0.08, 0.04, 0.3, y - 0.1, SC.D / 2 + 0.01, ama); P.cil(0.016, 0.016, 0.014, 0.28, y - 0.09, SC.D / 2 + 0.035, K.plastico(0x16a34a, 0.4), { rx: Math.PI / 2, seg: 12 }); P.cil(0.016, 0.016, 0.014, 0.32, y - 0.09, SC.D / 2 + 0.035, K.plastico(0xdc2626, 0.4), { rx: Math.PI / 2, seg: 12 });   /* chave liga/desliga */
    P.toro(0.06, 0.008, 0, y - 0.18, SC.D / 2 + 0.02, K.plastico(0x111111, 0.5), { seg: 20 });   /* volante de altura do disco */
    /* guia paralela (à esquerda do disco) e trilho */
    P.caixa(SC.W + 0.2, 0.04, 0.04, 0, y - 0.02, SC.D / 2 + 0.02, aco); P.caixa(0.05, 0.06, SC.D, -0.2, y + 0.03, 0, ama); P.caixa(0.08, 0.08, 0.06, -0.2, y + 0.0, SC.D / 2 + 0.05, ama);
    /* esquadro de meia-esquadria na canaleta da direita */
    P.caixa(0.02, 0.01, SC.D, 0.2, y + 0.002, 0, aco); P.caixa(0.18, 0.05, 0.02, 0.2, y + 0.03, -0.18, K.plastico(0x212121, 0.5)); P.cil(0.05, 0.05, 0.012, 0.2, y + 0.06, -0.16, K.plastico(0x212121, 0.5), { seg: 20 });
    /* cunha separadora + coifa transparente */
    P.caixa(0.003, 0.13, 0.12, SC.xDisco, y + 0.05, -0.17, aco); P.caixa(0.06, 0.1, 0.32, SC.xDisco, y + 0.15, 0.0, K.vidro(0xe8f2f6, 0.35), { r: 0.01 });
    /* disco (gira quando ligada) */
    P.sub(0, 0, 0, { parte: 'po365' }, (Q) => { for (let i = 0; i < 18; i++) Q.caixa(0.003, 0.003, 0.003, 0, 0, 0, K.madeira(0xd9b27a)); });   /* [365ª] serragem (aparece enquanto a peça passa) */
    P.sub(SC.xDisco, y - 0.035, 0.03, { rz: Math.PI / 2 }, (Q0) => Q0.sub(0, 0, 0, { parte: 'disco363' }, (Q) => { Q.cil(SC.rDisco, SC.rDisco, 0.0028, 0, 0, 0, aco, { seg: 48 }); Q.cil(0.03, 0.03, 0.006, 0, 0, 0, K.metal(0x6b7280, 0.3), { seg: 16 }); for (let i = 0; i < 40; i++) { const a = i / 40 * TAU; Q.caixa(0.008, 0.0035, 0.006, Math.cos(a) * (SC.rDisco + 0.002), 0, Math.sin(a) * (SC.rDisco + 0.002), K.metal(0x4b5563, 0.25), { ry: -a }); } }));
  }
  /* tipos de madeira que a serra corta */
  const MADEIRAS = /^(peca-madeira361|madeira-telhado361|estrutura-cobertura361|madeira-construcao|tabua|caibro|ripa|viga-madeira|prancha)/;
  const novoId = () => 'obj_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  /** [365ª] corte genérico: divide o objeto o pelo plano vertical que passa por B (mapa) com normal n (mapa); kerf = largura do corte.
   *  O eixo da peça mais "atravessado" pelo plano (largura ou profundidade) é o que encurta. Devolve { o, novo, L1, L2 } ou uma mensagem. */
  function dividir(o, B, n, kerf, mapa) {
    const oa = -(+o.angulo || 0), eixos = [[Math.cos(oa), -Math.sin(oa), 'largura'], [Math.sin(oa), Math.cos(oa), 'profundidade']];
    eixos.sort((p, q) => Math.abs(q[0] * n[0] + q[1] * n[1]) - Math.abs(p[0] * n[0] + p[1] * n[1]));
    const [ex, ez, campo] = eixos[0], md = OD() && OD().REG[o.tipo] && OD().REG[o.tipo].modelos[OD().modeloDe(o)];
    const L = +o[campo] || (md ? (campo === 'largura' ? md.w : md.d) : 1), dn = ex * n[0] + ez * n[1];
    if (Math.abs(dn) < 0.2) return 'A peça está paralela ao corte — gire-a para atravessar a lâmina.';
    const t = ((B[0] - o.x) * n[0] + (B[1] - o.y) * n[1]) / dn;
    if (Math.abs(t) > L / 2 - 0.005) return 'A lâmina não passa pela peça — empurre-a até a lâmina.';
    const L1 = t + L / 2 - kerf / 2, L2 = L / 2 - t - kerf / 2, c1 = -L / 2 + L1 / 2, c2 = t + kerf / 2 + L2 / 2;
    const x0 = o.x, y0 = o.y, nome0 = o.nome;
    const novo = JSON.parse(JSON.stringify(o)); novo.id = novoId();
    novo.nome = String(nome0 || (OD().REG[o.tipo] && OD().REG[o.tipo].rotulo) || 'Peça') + ' (parte 2)';
    if (nome0 && !/\(parte \d\)$/.test(nome0)) gravar(o, { nome: nome0 + ' (parte 1)' });
    gravar(o, { [campo]: +L1.toFixed(4), x: +(x0 + ex * c1).toFixed(4), y: +(y0 + ez * c1).toFixed(4) });
    Object.assign(novo, { [campo]: +L2.toFixed(4), x: +(x0 + ex * c2).toFixed(4), y: +(y0 + ez * c2).toFixed(4) });
    mapa.objects.push(novo);
    const V = V3();
    try { const E = V._engine; E.rebuildObjectIncremental(o); if (E.rebuildObjectIncremental(novo) === false && V._rebuildScene) V._rebuildScene(); } catch (e) { try { V._rebuildScene(); } catch (er) { /* ignora */ } }
    try { if (window.DB) DB.saveMap(mapa); } catch (e) { /* ignora */ }
    try { if (window.History && History.push) History.push({ label: 'cortar ' + (campo === 'largura' ? 'a peça' : 'a peça'), undo: async () => { const i = mapa.objects.indexOf(novo); if (i >= 0) mapa.objects.splice(i, 1); gravar(o, { [campo]: L, x: x0, y: y0, nome: nome0 }); DB.saveMap(mapa); V._rebuildScene(); }, redo: async () => { } }); } catch (e) { /* ignora */ }
    return { o, novo, L1, L2 };
  }
  /** serra circular: com a serra ligada, a peça de madeira sobre a mesa é EMPURRADA contra o disco (anda pela mesa até passar inteira pela
   *  lâmina, soltando serragem) e só então vira dois objetos — o corte segue o plano do disco */
  function cortarMadeira(serra) {
    const V = V3(), mapa = V && V._map; if (!mapa) return;
    const a = -(+serra.angulo || 0), ca = Math.cos(a), sa = Math.sin(a);   /* objAnguloToRotY: rotation.y = −ângulo */
    const lx = SC.xDisco, lz = 0.03, B = [serra.x + lx * ca + lz * sa, serra.y - lx * sa + lz * ca], n = [ca, -sa], zDir = [sa, ca];
    const yTopo = (+serra.elevacao || 0) + SC.yMesa;
    const local = (o) => { const dx = o.x - serra.x, dz = o.y - serra.y; return [dx * ca - dz * sa, dx * sa + dz * ca]; };
    const cand = (mapa.objects || []).filter((o) => o !== serra && MADEIRAS.test(o.tipo || '') && Math.abs((+o.elevacao || 0) - yTopo) < 0.25).map((o) => ({ o, l: local(o) })).filter(({ l }) => Math.abs(l[0]) < SC.W / 2 + 0.6 && Math.abs(l[1]) < SC.D / 2 + 0.8);
    if (!cand.length) { toast('🪚 Ponha uma peça de madeira sobre a mesa da serra (na altura da mesa, ' + yTopo.toFixed(2).replace('.', ',') + ' m) para cortar.', 3200); return; }
    cand.sort((p, q) => Math.hypot(p.l[0], p.l[1]) - Math.hypot(q.l[0], q.l[1]));
    const o = cand[0].o, s = est(serra); if (s.empurra) return;
    /* quanto a peça precisa andar (para trás, −z da serra) até sair inteira do outro lado do disco */
    const oa = -(+o.angulo || 0), md = OD() && OD().REG[o.tipo] && OD().REG[o.tipo].modelos[OD().modeloDe(o)], W = +o.largura || (md ? md.w : 1), D = +o.profundidade || (md ? md.d : 0.1);
    const hz = Math.abs(Math.cos(oa) * zDir[0] - Math.sin(oa) * zDir[1]) * W / 2 + Math.abs(Math.sin(oa) * zDir[0] + Math.cos(oa) * zDir[1]) * D / 2;
    const zAlvo = lz - SC.rDisco - hz - 0.03, dist = cand[0].l[1] - zAlvo;
    const teste = dividirTeste(o, B, n); if (teste) { toast(teste); return; }
    if (dist <= 0.01) { fimCorte(); return; }
    const g = grupoDe(o), p0 = g ? { x: g.position.x, z: g.position.z } : null, T0 = performance.now(), dur = cl(dist / 0.25, 0.8, 4) * 1000;
    s.empurra = { prog: 0, g, p0, dist, dur, T0, n, B, fim: fimCorte, zDir };
    function fimCorte() {
      const r = dividir(o, B, n, 0.003, mapa); s.empurra = null;
      if (typeof r === 'string') { toast(r); return; }
      somCorte(); toast('🪚 Cortada em duas: ' + (r.L1 * 100).toFixed(1).replace('.', ',') + ' cm + ' + (r.L2 * 100).toFixed(1).replace('.', ',') + ' cm (3 mm viraram serragem).', 3000);
    }
  }
  /** confere (sem mexer) se o plano passa pela peça */
  function dividirTeste(o, B, n) {
    const oa = -(+o.angulo || 0), eixos = [[Math.cos(oa), -Math.sin(oa), 'largura'], [Math.sin(oa), Math.cos(oa), 'profundidade']];
    eixos.sort((p, q) => Math.abs(q[0] * n[0] + q[1] * n[1]) - Math.abs(p[0] * n[0] + p[1] * n[1]));
    const [ex, ez, campo] = eixos[0], md = OD() && OD().REG[o.tipo] && OD().REG[o.tipo].modelos[OD().modeloDe(o)], L = +o[campo] || (md ? (campo === 'largura' ? md.w : md.d) : 1), dn = ex * n[0] + ez * n[1];
    if (Math.abs(dn) < 0.2) return 'A peça está paralela ao disco — gire-a para atravessar a lâmina.';
    const t = ((B[0] - o.x) * n[0] + (B[1] - o.y) * n[1]) / dn; if (Math.abs(t) > L / 2 - 0.005) return 'O disco não passa pela peça — empurre-a até a lâmina (a fenda vermelha).';
    return '';
  }
  /** anima o empurrão da peça (a cada quadro) e solta serragem; no fim grava a posição nova e corta */
  function quadroEmpurra(serra, s, dt) {
    const e = s.empurra; if (!e) return;
    const f = cl((performance.now() - e.T0) / e.dur, 0, 1), d = e.dist * f, mapa = V3()._map, o = (mapa.objects || []).find((x) => e.g && x.id === e.g.userData.odObjId);
    if (e.g) { e.g.position.x = e.p0.x - e.zDir[0] * d; e.g.position.z = e.p0.z - e.zDir[1] * d; }
    s.pó = (s.pó || 0) + dt;
    if (f >= 1) {
      if (o) gravar(o, { x: +(o.x - e.zDir[0] * e.dist).toFixed(4), y: +(o.y - e.zDir[1] * e.dist).toFixed(4) });
      e.fim();
    }
  }

  /* ═════════════════ RODA D'ÁGUA ═════════════════ */
  function rodaDagua(P, c, k) {
    const { K, T, obj } = c, peq = k === 'pequena', R = peq ? 0.8 : 1.5, larg = peq ? 0.35 : 0.6, yE = R + (peq ? 0.25 : 0.4), n = peq ? 16 : 24, ma = K.madeira(0x7a5230), maE = K.madeira(0x5a3a20), fe = K.metal(0x4b5563, 0.5), corre = obj && obj.agua363 !== false;
    /* pilares + mancais */
    [-1, 1].forEach((s) => { const z = s * (larg / 2 + 0.12); P.caixa(0.3, yE - 0.05, 0.16, 0, (yE - 0.05) / 2, z, K.textura('pedra363', (g, w, h) => { g.fillStyle = '#8d8a84'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 16) for (let x = (y / 16) % 2 * 16; x < w; x += 32) { g.strokeStyle = 'rgba(40,40,40,.4)'; g.strokeRect(x, y, 32, 16); } ruido(g, w, h, 300, ['rgba(0,0,0,.12)', 'rgba(255,255,255,.1)'], 2); }, 128, 128)); P.caixa(0.16, 0.08, 0.14, 0, yE - 0.02, z, fe); });
    /* canal de saída (embaixo) */
    P.caixa(R * 2.6, 0.06, larg + 0.3, 0, 0.03, 0, K.pintado(0x6d6a63));
    /* RODA (gira com a água) */
    const vel = corre ? -(21 / Math.sqrt(R * 2 * 3.281)) * TAU / 60 * 1.6 : 0;
    P.sub(0, yE, 0, { parte: 'roda363', gira: vel ? { eixo: 'z', vel } : undefined, giro: 'roda363', giroEixo: 'z' }, (Q) => {
      [-1, 1].forEach((s) => { const z = s * larg / 2; Q.toro(R, 0.03, 0, 0, z, ma, { seg: 48, segT: 6 }); Q.toro(R * 0.62, 0.02, 0, 0, z, ma, { seg: 40, segT: 6 });
        for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; Q.caixa(R * 2 - 0.06, 0.06, 0.04, 0, 0, z, ma, { rz: a }); } });   /* aros e raios (os dois lados) */
      Q.cilDeitado(0.09, larg + 0.04, 'z', 0, 0, 0, maE, { seg: 16 }); Q.cilDeitado(0.04, larg + 0.5, 'z', 0, 0, 0, fe, { seg: 14 });   /* cubo + eixo */
      for (let i = 0; i < n; i++) {   /* caçambas: fundo + parede, entre os aros */
        const a = i / n * TAU, ca = Math.cos(a), sa = Math.sin(a);
        Q.caixa(0.2 * R / 1.5, 0.018, larg, ca * (R - 0.02), sa * (R - 0.02), 0, ma, { rz: a + Math.PI / 2 });
        Q.caixa(0.15 * R / 1.5, 0.016, larg, ca * (R - 0.11 * R / 1.5), sa * (R - 0.11 * R / 1.5), 0, ma, { rz: a + 0.35 });
        if (corre && sa > 0.1 && ca > -0.2) Q.caixa(0.08 * R / 1.5, 0.05, larg * 0.92, ca * (R - 0.07), sa * (R - 0.07) + 0.01, 0, matAgua(K), { rz: a + 0.2 });   /* água nas caçambas do lado que desce */
      }
    });
    /* CANALETA de madeira sobre cavaletes: chega por trás (−x) até passar do alto da roda */
    const yC = yE + R + 0.14, comp = R * 2.6, x1 = R * 0.15, x0 = x1 - comp;
    P.caixa(comp, 0.03, larg * 0.8, (x0 + x1) / 2, yC, 0, ma);   /* fundo */
    [-1, 1].forEach((s) => P.caixa(comp, 0.16, 0.03, (x0 + x1) / 2, yC + 0.08, s * (larg * 0.4 + 0.015), ma));   /* laterais */
    for (let i = 0; i < 4; i++) { const x = x0 + 0.2 + i * (comp - 0.5) / 3; [-1, 1].forEach((s) => P.caixa(0.08, yC - 0.015, 0.08, x - (i === 3 ? R * 0.9 : 0), (yC - 0.015) / 2, s * (larg * 0.4 + 0.08), maE)); P.caixa(0.08, 0.06, larg + 0.3, x - (i === 3 ? R * 0.9 : 0), yC - 0.045, 0, maE); }   /* cavaletes */
    P.caixa(0.03, 0.2, larg * 0.8, x0 + 0.6, yC + 0.12, 0, maE, {});   /* comporta (tábua corrediça) */
    if (corre) {
      /* [365ª] canaleta + queda numa fita só: corre na canaleta (+x), passa a borda e cai em parábola (v ≈ 1 m/s) até as caçambas do alto */
      const yA = yC + 0.06, pts = [[x0 + 0.62, yA], [x1 - 0.3, yA], [x1 - 0.05, yA], [x1 + 0.005, yA - 0.004]];
      for (let i = 1; i <= 8; i++) { const t = i / 8 * 0.24; pts.push([x1 + 0.005 + 1.0 * t, yA - 0.004 - 4.9 * t * t]); }
      P.add(fitaAgua(T, pts, larg * 0.76, 0), matFluxo(K, T), 0, 0, 0);
      /* canal de saída: a água sai pelo pé da roda no sentido em que o aro de baixo anda (−x) */
      P.add(fitaAgua(T, [[R * 1.28, 0.068], [0, 0.068], [-R * 1.28, 0.068]], larg + 0.08, 0), matFluxo(K, T), 0, 0, 0);
    } else { P.caixa(0.6, 0.12, larg * 0.78, x0 + 0.3, yC + 0.07, 0, matAgua(K)); P.caixa(R * 2.6, 0.012, larg + 0.1, 0, 0.065, 0, matAgua(K)); }   /* represada atrás da comporta; poça parada no canal de baixo */
  }

  /* ═════════════════ som (corte) ═════════════════ */
  let AC = null; const ac = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { AC = null; } return AC; };
  function somCorte() { const c = ac(); if (!c) return; const d = 0.9, b = c.createBuffer(1, c.sampleRate * d, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.sin(i / x.length * Math.PI); const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2600; f.Q.value = 1.5; const g = c.createGain(); g.gain.value = 0.25; s.connect(f).connect(g).connect(c.destination); s.start(); }
  function zumbido(on, s, freq, quem) {
    if (on && quem) if (window.Acess376) Acess376.cont('serra:' + quem.id, quem, { rotulo: 'serra ligada', cat: 'maquinas', forca: 0.9 }); 
    const c = ac(); if (!c) return;
    if (on && !s.som) { const o = c.createOscillator(), g = c.createGain(), n = c.createBufferSource(), b = c.createBuffer(1, c.sampleRate, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; n.buffer = b; n.loop = true; const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq * 8; f.Q.value = 3; o.type = 'sawtooth'; o.frequency.value = freq; const g2 = c.createGain(); g2.gain.value = 0.03; o.connect(g2).connect(g); n.connect(f).connect(g); g.gain.value = 0.0; g.gain.linearRampToValueAtTime(0.12, c.currentTime + 0.6); g.connect(c.destination); o.start(); n.start(); s.som = { o, n, g }; }
    if (!on && s.som) { const { o, n, g } = s.som; s.som = null; try { g.gain.cancelScheduledValues(c.currentTime); g.gain.setValueAtTime(g.gain.value, c.currentTime); g.gain.linearRampToValueAtTime(0, c.currentTime + 1.2); o.stop(c.currentTime + 1.3); n.stop(c.currentTime + 1.3); } catch (e) { /* ignora */ } }
  }

  /* ═════════════════ quadro (animações) ═════════════════ */
  function quadro(dt, view) {
    const v = view || V3(); if (!v || !v._map || !v._engine) return; dt = Math.min(0.1, dt || 0.016); if (window.Desempenho && Desempenho.semTipo && Desempenho.semTipo(v._map, /-363$/)) return;
    AGUAS.forEach((m) => { if (m.map) m.map.offset.y -= dt * 0.9; });
    (v._map.objects || []).forEach((o) => {
      if (o.tipo === 'serra-metais-363') {
        const s = est(o), g = grupoDe(o); if (!g) return;
        const p = cl(num(o.pressao363, 0.5), 0.1, 1);   /* pressão de corte (válvula do cilindro): maior = desce mais rápido */
        const barra = s.modo === 'desce' ? (s.bT > 0 ? s.barra : (s.bT = 1, s.barra = barraNaMorsa(o))) : null; if (s.bT) { s.bT -= dt; if (s.bT <= 0) s.bT = 0; }
        const md = barra && OD().REG[barra.tipo] && OD().REG[barra.tipo].modelos[OD().modeloDe(barra)], topo = barra ? (+barra.altura || (md && md.h) || 0.05) + SF.yMesa : -1;
        const tocando = !!barra && yDentes(s.a) <= topo + 0.0005;
        s.cortando = false;
        if (s.modo === 'desce') {
          if (tocando && !o.ligada363) { s.modo = null; toast('⚠️ A fita encostou na barra com o motor desligado — ligue a serra para cortar (E).', 2600); }
          else {
            const v = tocando ? 0.006 * (0.4 + p * 1.6) : 0.1 * (0.4 + p); s.cortando = tocando && o.ligada363;
            s.a = Math.max(0, s.a - dt * v);
            if (s.a <= 0.0005) {
              s.a = 0; s.modo = null; const pat = { arcoBaixo363: true }; if (o.ligada363) pat.ligada363 = false; gravar(o, pat);
              const bar = barraNaMorsa(o);
              if (bar && pat.ligada363 === false) {
                const th = -(+o.angulo || 0), B = [o.x + SF.zF * Math.sin(th), o.y + SF.zF * Math.cos(th)], n = [Math.sin(th), Math.cos(th)];
                const r = dividir(bar, B, n, 0.0013, V3()._map);
                if (typeof r === 'string') toast(r); else { somCorte(); toast('✅ Corte concluído — a serra desligou sozinha (fim de curso). A barra virou duas: ' + (r.L1 * 100).toFixed(1).replace('.', ',') + ' cm + ' + (r.L2 * 100).toFixed(1).replace('.', ',') + ' cm. E levanta o arco.', 3600); }
              } else if (pat.ligada363 === false) toast('Fim de curso — a serra desligou sozinha. E levanta o arco.', 2600);
            }
          }
        } else if (s.modo === 'sobe') { s.a = Math.min(SF.ang0, s.a + dt * 0.5); if (s.a >= SF.ang0) { s.modo = null; gravar(o, { arcoBaixo363: false }); } }
        poseSerra(g, s.a);
        if (o.ligada363) [-1, 1].forEach((k) => { const w = parteDe(g, 'volante363_' + k); if (w) w.rotation.y += dt * 9; });
        const [nx, ny] = noArco(SF.piv[0] - 0.62 - SF.xGuia + 0.03, SF.yFita + 0.012, s.a);
        const gotas = parteDe(g, 'gotas363'); if (gotas) { gotas.visible = !!o.ligada363 && o.fluido363 !== false; if (gotas.visible) { s.t += dt; const yB = barra ? topo : SF.yMesa; gotas.children.forEach((m, i) => { const f = ((s.t * 1.6 + i / 10) % 1); m.position.set(nx + Math.sin(i) * 0.004 + f * 0.05, Math.max(yB, ny - f * (ny - yB)), SF.zF + 0.02 - f * 0.015); }); } }
        const cav = parteDe(g, 'cavaco365'); if (cav) { cav.visible = s.cortando; if (cav.visible) { s.tc = (s.tc || 0) + dt; const yc = yDentes(s.a); cav.children.forEach((m, i) => { const f = ((s.tc * 2.2 + i / 12) % 1), lado = i % 2 ? 1 : -1; m.position.set(0.03 + f * 0.12, yc + 0.01 - f * f * 0.1, SF.zF + lado * (0.004 + f * 0.03)); m.rotation.set(f * 9 + i, f * 7, i); }); } }
        zumbido(!!o.ligada363, s, 95, o);
      } else if (o.tipo === 'serra-madeira-363') {
        const s = est(o), g = grupoDe(o); if (!g) return; const d = parteDe(g, 'disco363');
        s.w = (s.w || 0) + ((o.ligada363 ? 60 : 0) - (s.w || 0)) * Math.min(1, dt * (o.ligada363 ? 1.5 : 0.6)); if (d) d.rotation.y += s.w * dt;
        quadroEmpurra(o, s, dt);
        const po = parteDe(g, 'po365'); if (po) { po.visible = !!s.empurra; if (po.visible) { s.tp = (s.tp || 0) + dt; po.children.forEach((m, i) => { const f = ((s.tp * 1.8 + i / po.children.length) % 1), ang = (i * 2.399) % 1; m.position.set(SC.xDisco + (ang - 0.5) * 0.03, SC.yMesa + 0.01 + f * 0.12 - f * f * 0.2, 0.03 + SC.rDisco * 0.5 + f * 0.35); }); } }
        zumbido(!!o.ligada363, s, 180, o);
      }
    });
    ESTADO.forEach((s, id) => { if (s.som && !(v._map.objects || []).some((o) => o.id === id && o.ligada363)) zumbido(false, s); });
  }

  /* ═════════════════ registro ═════════════════ */
  function registrar() {
    const R = window.CatalogoCasa; if (!OD() || !OD().REG || !R || !R.reg || !window.Interacao || !Interacao.registrar || !OD().REG.lapis || !OD().REG.pao) return false;
    if (OD().REG['serra-metais-363']) return true;
    R.reg('esponja-363', { rotulo: 'Esponja (dupla face de cozinha, banho, palha de aço)', icone: '🧽', cat: 'casa', mao: true, padrao: 'cozinha', modelos: {
      cozinha: { rotulo: 'Esponja dupla face (espuma + fibra verde) 11 × 7,5 cm', w: 0.11, d: 0.075, h: 0.023, build: (P, c) => esponja(P, c, 'cozinha') },
      cozinha_pega: { rotulo: 'Esponja dupla face com pega para os dedos', w: 0.11, d: 0.075, h: 0.025, build: (P, c) => esponja(P, c, 'cozinha_pega') },
      cozinha_azul: { rotulo: 'Esponja dupla face (espuma azul, não risca)', w: 0.11, d: 0.075, h: 0.023, build: (P, c) => esponja(P, c, 'cozinha_azul') },
      banho: { rotulo: 'Esponja de banho (oval, macia)', w: 0.14, d: 0.09, h: 0.045, build: (P, c) => esponja(P, c, 'banho') },
      aco: { rotulo: 'Palha de aço (bucha)', w: 0.08, d: 0.07, h: 0.04, build: (P, c) => esponja(P, c, 'aco') },
    } });
    R.reg('sabao-barra-363', { rotulo: 'Sabão em barra (coco, glicerina, azul, neutro, pacote com 5)', icone: '🧼', cat: 'casa', mao: true, padrao: 'coco', modelos: {
      coco: { rotulo: 'Sabão de coco 200 g', w: 0.095, d: 0.06, h: 0.03, build: (P, c) => sabao(P, c, 'coco') },
      glicerina: { rotulo: 'Sabão de glicerina 200 g (translúcido)', w: 0.095, d: 0.06, h: 0.03, build: (P, c) => sabao(P, c, 'glicerina') },
      azul: { rotulo: 'Sabão azul (pedra) 200 g', w: 0.095, d: 0.06, h: 0.03, build: (P, c) => sabao(P, c, 'azul') },
      neutro: { rotulo: 'Sabão neutro 200 g', w: 0.095, d: 0.06, h: 0.03, build: (P, c) => sabao(P, c, 'neutro') },
      pacote5: { rotulo: 'Pacote com 5 barras de 200 g', w: 0.32, d: 0.065, h: 0.033, build: (P, c) => sabao(P, c, 'pacote5') },
    } });
    R.reg('caderno-363', { rotulo: 'Caderno (espiral universitário, brochura, pequeno, aberto)', icone: '📓', cat: 'papelaria', mao: true, padrao: 'espiral', modelos: {
      espiral: { rotulo: 'Caderno universitário espiral 200 × 275 mm, 96 folhas', w: 0.2, d: 0.275, h: 0.014, build: (P, c) => caderno(P, c, 'espiral') },
      brochura: { rotulo: 'Caderno brochura 190 × 245 mm (costura/grampo)', w: 0.19, d: 0.245, h: 0.01, build: (P, c) => caderno(P, c, 'brochura') },
      pequeno: { rotulo: 'Caderno pequeno espiral 140 × 200 mm', w: 0.14, d: 0.2, h: 0.012, build: (P, c) => caderno(P, c, 'pequeno') },
      aberto: { rotulo: 'Caderno espiral aberto (folhas pautadas)', w: 0.41, d: 0.275, h: 0.008, build: (P, c) => caderno(P, c, 'aberto') },
    } });
    R.reg('bloco-anotacoes-363', { rotulo: 'Bloco de anotações (autoadesivo, espiral no topo, rasgável)', icone: '🗒️', cat: 'papelaria', mao: true, padrao: 'espiral_topo', modelos: {
      espiral_topo: { rotulo: 'Bloco de bolso com espiral no topo 90 × 140 mm (pautado)', w: 0.09, d: 0.14, h: 0.01, build: (P, c) => bloco(P, c, 'espiral_topo') },
      rasgavel: { rotulo: 'Bloco rasgável A5 colado no topo (pautado)', w: 0.148, d: 0.21, h: 0.012, build: (P, c) => bloco(P, c, 'rasgavel') },
      autoadesivo: { rotulo: 'Bloco autoadesivo 76 × 76 mm (100 folhas)', w: 0.076, d: 0.076, h: 0.012, build: (P, c) => bloco(P, c, 'autoadesivo') },
    } });
    /* lápis: modelos SEM borracha (o pedido) */
    { const L = OD().REG.lapis; L.rotulo = 'Lápis (grafite e de cor; sem borracha ou com borracha)';
      Object.assign(L.modelos, {
        sem_borracha: { rotulo: 'Lápis grafite HB sextavado SEM borracha — 17,5 cm', w: 0.175, d: 0.008, h: 0.008, build: (P, c) => lapisSem(P, c, { cor: 0x2f6f3e, faixa: false }) },
        natural: { rotulo: 'Lápis grafite B madeira natural (sem borracha)', w: 0.175, d: 0.008, h: 0.008, build: (P, c) => lapisSem(P, c, { natural: true }) },
        redondo: { rotulo: 'Lápis grafite 2B redondo preto (sem borracha)', w: 0.175, d: 0.008, h: 0.008, build: (P, c) => lapisSem(P, c, { cor: 0x111111, seg: 16 }) },
        carpinteiro: { rotulo: 'Lápis de carpinteiro (oval, chato) 17,5 cm', w: 0.175, d: 0.014, h: 0.008, build: (P, c) => lapisSem(P, c, { cor: 0xc62828, seg: 16, oval: true, r: 0.0038 }) },
        cor: { rotulo: 'Lápis de cor (azul) sem borracha', w: 0.175, d: 0.008, h: 0.008, build: (P, c) => lapisSem(P, c, { cor: 0x1e5bd8, grafite: 0x1e5bd8 }) },
      });
      L.padrao = 'sem_borracha'; }
    R.reg('panetone-363', { rotulo: 'Panetone e chocotone (caixa ou saco estilizado; 500, 400, 300 g e mini 80 g)', icone: '🎄', cat: 'alimentos', mao: true, padrao: 'frutas_400_caixa',
      modelos: Object.fromEntries(Object.keys(PANET).map((k) => { const [rot, Dm, Hm, , emb] = PANET[k]; const L = emb === 'caixa' ? Dm + 0.012 : emb === 'saco' ? Dm * 1.16 : Dm * 1.04; return [k, { rotulo: rot, w: L, d: L, h: emb === 'caixa' ? Hm + 0.014 : emb === 'saco' ? Hm * 1.55 : Hm * 1.05, build: (P, c) => panetone(P, c, k) }]; })) });
    /* pães: novos modelos + embalagem opcional (também para o francês e a bisnaguinha que já existiam) */
    { const D = OD().REG.pao; D.rotulo = 'Pães (francês, cacetinho, de forma, baguete, caseiro, sírio, cachorro-quente, broa, pão de queijo) — embalagem opcional';
      Object.keys(PAES).forEach((k) => { const [rot, w, d, h, emb] = PAES[k]; D.modelos[k] = { rotulo: rot, w, d, h, emb363: emb, build: (P, c) => { paoNovo(P, c, k); if (c.obj && c.obj.embalagem363) embalagemPao(P, c, emb); } }; });
      [['frances', 'papel'], ['bisnaguinha', 'plastico']].forEach(([k, emb]) => { const m = D.modelos[k]; if (!m || m._e363) return; const b0 = m.build; m.emb363 = emb; m._e363 = true; m.build = function (P, c) { const r = b0.call(this, P, c); if (c.obj && c.obj.embalagem363) embalagemPao(P, c, emb); return r; }; });
      const h0 = D.painelExtra, w0 = D.wireExtra;
      D.painelExtra = (obj) => (h0 ? (h0(obj) || '') : '') + '<div class="map-panel-section pao363"><label class="map-panel-field" style="display:flex;gap:6px;align-items:center;flex-direction:row"><input type="checkbox" class="pao363-emb"' + (obj.embalagem363 ? ' checked' : '') + '> Com embalagem (saco plástico com fecho ou saco de papel, conforme o pão)</label></div>';
      D.wireExtra = (panel, obj, ctx, salvar) => { if (w0) w0(panel, obj, ctx, salvar); const cb = panel.querySelector('.pao363-emb'); if (cb) cb.addEventListener('change', () => salvar({ embalagem363: cb.checked })); };
      D.semProto353 = true; }
    R.reg('barra-metal-365', { rotulo: 'Barra / tubo / perfil de aço (para a serra de fita — o corte vira duas peças)', icone: '🔩', cat: 'ferramentas', mao: true, padrao: 'redonda_50', semProto353: true,
      modelos: Object.fromEntries(Object.keys(BARRA_MOD).map((k) => { const [rot, d, h] = BARRA_MOD[k]; return [k, { rotulo: rot, w: 0.6, d, h, build: (P, c) => barraMetal(P, c, k) }]; })) });
    R.reg('serra-metais-363', { rotulo: 'Serra de fita horizontal para metais (fluido de corte, cilindro hidráulico de descida)', icone: '⚙️', cat: 'ferramentas', padrao: 'fita_7', semProto353: true, modelos: {
      fita_7: { rotulo: 'Serra de fita horizontal 7" (corte até 178 mm) — motor 0,75 kW, fita 2,36 m', w: 1.36, d: 0.62, h: 1.3, build: serraFita },
    }, painelExtra: (obj) => { const st = est(obj), baixo = st.a < SF.ang0 * 0.5, bt = (c, t) => '<button type="button" class="btn secondary sm ' + c + '" style="width:100%;margin-top:4px">' + t + '</button>';
        return '<div class="map-panel-section sf363"><label class="map-panel-field">Pressão de corte (válvula do cilindro: velocidade de descida) <input type="range" class="sf363-p" min="0.1" max="1" step="0.05" value="' + num(obj.pressao363, 0.5) + '"></label><label class="map-panel-field" style="display:flex;gap:6px;align-items:center;flex-direction:row"><input type="checkbox" class="sf363-f"' + (obj.fluido363 !== false ? ' checked' : '') + '> Fluido de corte (água + óleo solúvel)</label>'
          + bt('sf363-l', obj.ligada363 ? '⏹ Desligar' : '▶ Ligar e cortar') + bt('sf365-sobe', '⬆ Levantar o arco') + bt('sf365-desce', '⬇ Abaixar o arco (sem ligar)')
          + '<label class="map-panel-field" style="margin-top:6px">Barra para a morsa <select class="sf365-bm">' + Object.keys(BARRA_MOD).map((k) => '<option value="' + k + '">' + BARRA_MOD[k][0] + '</option>').join('') + '</select></label>' + bt('sf365-bar', '🔩 Pôr a barra na morsa')
          + '<div style="font-size:11px;opacity:.8;margin-top:4px">' + (baixo ? 'Arco embaixo.' : 'Arco levantado.') + ' E: liga e corta / desliga / levanta. No fim do corte a máquina desliga sozinha e a barra vira duas peças (objetos), que dá para pegar.</div></div>'; },
      wireExtra: (panel, obj, ctx, salvar) => { const p = panel.querySelector('.sf363-p'), f = panel.querySelector('.sf363-f'), b = panel.querySelector('.sf363-l'), q = (c) => panel.querySelector(c);
        if (p) p.addEventListener('change', () => salvar({ pressao363: +p.value })); if (f) f.addEventListener('change', () => salvar({ fluido363: f.checked }));
        if (b) b.addEventListener('click', () => { if (obj.ligada363) acaoFita(obj, 'desligar'); else acaoFita(obj, 'ligar'); b.textContent = obj.ligada363 ? '⏹ Desligar' : '▶ Ligar e cortar'; });
        const sb = q('.sf365-sobe'), ds = q('.sf365-desce'), br = q('.sf365-bar'), bm = q('.sf365-bm');
        if (sb) sb.addEventListener('click', () => acaoFita(obj, 'levantar')); if (ds) ds.addEventListener('click', () => acaoFita(obj, 'abaixar'));
        if (br) br.addEventListener('click', () => { if (barraNaMorsa(obj)) { toast('Já há uma barra na morsa.'); return; } porBarra(obj, bm && bm.value); toast('🔩 Barra presa na morsa, atravessando a fita.'); }); } });
    R.reg('serra-madeira-363', { rotulo: 'Serra circular de bancada (corta as madeiras do cenário em duas)', icone: '🪚', cat: 'ferramentas', padrao: 'bancada_10', semProto353: true, modelos: {
      bancada_10: { rotulo: 'Serra circular de bancada, disco 10" (254 mm), motor 1,5 kW', w: 1.0, d: 0.76, h: 1.05, build: serraCircular },
    }, painelExtra: (obj) => '<div class="map-panel-section sc363"><button type="button" class="btn secondary sm sc363-l" style="width:100%">' + (obj.ligada363 ? '⏹ Desligar' : '▶ Ligar') + '</button><button type="button" class="btn secondary sm sc363-c" style="width:100%;margin-top:4px">🪚 Cortar a madeira que está na mesa</button><div style="font-size:11px;opacity:.8;margin-top:4px">Ponha uma peça de madeira sobre a mesa (elevação = elevação da serra + 0,86 m), atravessando a fenda vermelha. O corte segue o plano do disco.</div></div>',
      wireExtra: (panel, obj) => { const b = panel.querySelector('.sc363-l'), c2 = panel.querySelector('.sc363-c'); if (b) b.addEventListener('click', () => { gravar(obj, { ligada363: !obj.ligada363 }); b.textContent = obj.ligada363 ? '⏹ Desligar' : '▶ Ligar'; }); if (c2) c2.addEventListener('click', () => { if (!obj.ligada363) gravar(obj, { ligada363: true }); cortarMadeira(obj); }); } });
    R.reg('roda-dagua-363', { rotulo: "Roda d'água copeira (de cima) com canaleta de madeira", icone: '💧', cat: 'rural', padrao: 'copeira', semProto353: true, modelos: {
      copeira: { rotulo: "Roda d'água copeira Ø 3 m, 24 caçambas, canaleta sobre cavaletes", w: 4.3, d: 1.1, h: 3.9, build: (P, c) => rodaDagua(P, c, 'copeira') },
      pequena: { rotulo: "Roda d'água de jardim Ø 1,6 m, 16 caçambas", w: 2.4, d: 0.7, h: 2.2, build: (P, c) => rodaDagua(P, c, 'pequena') },
    }, painelExtra: (obj) => '<div class="map-panel-section rd363"><label class="map-panel-field" style="display:flex;gap:6px;align-items:center;flex-direction:row"><input type="checkbox" class="rd363-a"' + (obj.agua363 !== false ? ' checked' : '') + "> Comporta aberta (a água corre e gira a roda)</label></div>",
      wireExtra: (panel, obj, ctx, salvar) => { const a = panel.querySelector('.rd363-a'); if (a) a.addEventListener('change', () => salvar({ agua363: a.checked })); } });

    Interacao.registrar({ id: 'objetos363h', prioridade: 16, alvo(m) {
      const o = m && m.obj; if (!o) return null;
      if (o.tipo === 'serra-metais-363') return { rotulo: o.ligada363 ? 'desligar a serra (Shift+E levanta)' : (est(o).a < SF.ang0 * 0.5 ? 'levantar o arco' : 'ligar e cortar (Shift+E só abaixa)'), executar: (ev) => { if (ev && ev.shiftKey) acaoFita(o, est(o).a < SF.ang0 * 0.5 || o.ligada363 ? 'levantar' : 'abaixar'); else acaoFita(o); } };
      if (o.tipo === 'serra-madeira-363') return { rotulo: o.ligada363 ? 'cortar a madeira na mesa (Shift+E desliga)' : 'ligar a serra', executar: (ev) => { if (!o.ligada363) { gravar(o, { ligada363: true }); return; } if (ev && ev.shiftKey) { gravar(o, { ligada363: false }); return; } cortarMadeira(o); } };
      if (o.tipo === 'roda-dagua-363') return { rotulo: o.agua363 === false ? 'abrir a comporta' : 'fechar a comporta', executar: () => { gravar(o, { agua363: o.agua363 === false }); refazer(o); } };
      return null;
    } });
    const ET = window.EnvironmentTimeSystem; if (ET && ET.porQuadro) ET.porQuadro.push((dt, view) => { try { quadro(dt, view); } catch (e) { /* ignora */ } });
    else { const iv = setInterval(() => { const E2 = window.EnvironmentTimeSystem; if (E2 && E2.porQuadro) { clearInterval(iv); E2.porQuadro.push((dt, view) => { try { quadro(dt, view); } catch (e) { /* ignora */ } }); } }, 500); }
    return true;
  }
  /** ações da serra de fita: ligar (e cortar), desligar, levantar, abaixar (sem ligar) — sem ação: o que o E faz no estado atual */
  function acaoFita(o, acao) {
    const s = est(o), baixo = s.a < SF.ang0 * 0.5;
    if (!acao) acao = o.ligada363 ? 'desligar' : baixo ? 'levantar' : 'ligar';
    if (acao === 'desligar') { gravar(o, { ligada363: false }); s.modo = null; toast('⏹ Serra desligada (a válvula fecha e o arco para onde está).'); return; }
    if (acao === 'levantar') { if (o.ligada363) gravar(o, { ligada363: false }); s.modo = 'sobe'; return; }
    if (acao === 'abaixar') { s.modo = 'desce'; s.bT = 0; return; }
    if (baixo) { s.modo = 'sobe'; toast('Levante o arco primeiro (E) — depois ligue para cortar.'); return; }
    if (!barraNaMorsa(o)) { porBarra(o, 'redonda_50'); toast('🔩 Pus uma barra de aço Ø 50 mm na morsa para o corte.', 2400); }
    s.modo = 'desce'; s.bT = 0; gravar(o, { ligada363: true, arcoBaixo363: false }); toast('⚙️ Serra ligada: a fita corre, o fluido molha o corte e o cilindro hidráulico deixa o arco descer devagar.', 3000);
  }
  (function tentar(n) { let ok = false; try { ok = registrar(); } catch (e) { console.warn('[Objetos363H]', e); } if (!ok && n < 80) setTimeout(() => tentar(n + 1), 400); })(0);

  window.Objetos363H = { cortarMadeira, SF, SC, PANET, PAES, est, quadro, dividir, acaoFita, barraNaMorsa, porBarra, yDentes, BARRA_MOD };
})();
