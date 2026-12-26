/* js/objetos/cameras-363h.js — [363ª, lote H] CÂMERA FOTOGRÁFICA: da câmara escura à mirrorless, com as peças internas e o MODO ESTUDO
 * (window.Cameras363H)
 *
 * Pedido (verbatim): "Sobre um novo objeto, câmera fotográfica. Pesquise sobre a história das câmeras, quais foram as ideias para desenvolvê-las,
 * os problemas e soluções encontradas a cada época de acordo com a tecnologia disponível na época. Faça os primeiros modelos feitos, modelos feitos
 * ao longo da história e os modelos mais novos. Câmeras fotográficas simples, profissionais de diversos formatos, tipos e recursos diferentes. As
 * peças internas devem ser modeladas, as lentes, os visores (para as que tiverem), baterias/pilhas (tampa e encaixe com os contatos metálicos),
 * sensor de captação de luz (para as que tiverem), plaquinha eletrônica (para as que tiverem), botões, flash, capacitor que guarda a energia para dar
 * o flash e outras características que você observar. Faça o modo estudo assim como a televisão de tubo."
 *  • 12 modelos (tipo 'camera-foto-363'): câmara escura portátil, daguerreótipo de caixas deslizantes (1839), câmera de fole de campo (1880),
 *    caixão de rolo (1900), 35 mm de telêmetro (1925), reflex de duas objetivas — TLR (1929), reflex 35 mm — SLR (1970), instantânea (1972),
 *    compacta de filme com flash (1990), compacta digital (2005), DSLR (2010), mirrorless (2020).
 *  • Peças internas de verdade em cada uma: elementos de vidro da objetiva, diafragma, obturador (central ou de plano focal), espelho e pentaprisma,
 *    tela de focagem, visor, filme (chassi/cassete, carretel), sensor CCD/CMOS com o mosaico de Bayer, placa eletrônica, pilhas/bateria com a TAMPA
 *    que abre (E na tampa) e os contatos (mola e lâmina), flash: tubo de xenônio, refletor, CAPACITOR de ~330 V, bobina de disparo.
 *  • "Ver por dentro": a carcaça fica transparente. E no corpo = fotografar (o flash dispara, o capacitor recarrega com o chiado, conta as poses
 *    do filme). 🔬 Modo estudo: História (ideias, problemas, soluções), Câmara escura e lente (equação das lentes, foco), Exposição (diafragma,
 *    velocidade, ISO, profundidade de campo), Reflexo e obturador, Filme × sensor (Bayer), Flash e capacitor (circuito e carga), Pilhas e contatos.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)), f1 = (v, n) => String((Math.round(v * Math.pow(10, n || 0)) / Math.pow(10, n || 0))).replace('.', ',');
  const OD = () => window.ObjDet, V3 = () => window.View3D;
  const toast = (t, d) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: d || 2200 }); } catch (e) { /* ignora */ } };
  const grupoDe = (o) => { const v = V3(), eng = v && v._engine; if (!eng || !eng._group) return null; const gs = eng._group.children.filter((r) => r.userData && r.userData.odObjId === o.id); return gs.find((r) => r.visible) || gs[gs.length - 1] || null; };
  function gravar(o, patch) { Object.assign(o, patch); try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, patch); } catch (e) { /* ignora */ } }

  /* ═════════════ fichas dos modelos (medidas em metros: largura × profundidade × altura; a objetiva aponta para +z) ═════════════ */
  const CAM = {
    camara_escura: { rot: 'Câmara escura portátil de caixa (séc. XVIII–XIX) — espelho a 45° e vidro despolido', ano: 1800, w: 0.3, d: 0.5, h: 0.32, fam: 'escura', poses: 0 },
    daguerreotipo: { rot: 'Daguerreótipo de caixas deslizantes (1839) — chapa de cobre prateada', ano: 1839, w: 0.31, d: 0.5, h: 0.32, fam: 'dag', poses: 1 },
    fole: { rot: 'Câmera de fole de campo (1880) — chapas de vidro de colódio/gelatina', ano: 1880, w: 0.24, d: 0.38, h: 0.27, fam: 'fole', poses: 1 },
    caixao: { rot: 'Caixão de rolo (1900, estilo Brownie) — filme em rolo, lente de menisco', ano: 1900, w: 0.085, d: 0.13, h: 0.1, fam: 'caixao', poses: 6 },
    telemetro35: { rot: 'Compacta 35 mm de telêmetro (1925) — cassete de 35 mm, obturador de cortina', ano: 1925, w: 0.135, d: 0.07, h: 0.068, fam: 'tel', poses: 36 },
    tlr: { rot: 'Reflex de duas objetivas — TLR (1929), filme 120 (6 × 6 cm)', ano: 1929, w: 0.1, d: 0.11, h: 0.145, fam: 'tlr', poses: 12 },
    slr35: { rot: 'Reflex 35 mm — SLR mecânica (1970) com pentaprisma e fotômetro (pilha botão)', ano: 1970, w: 0.142, d: 0.09, h: 0.092, fam: 'slr', poses: 36 },
    instantanea: { rot: 'Instantânea (1972) — revelação na hora, pilha dentro do cartucho de filme', ano: 1972, w: 0.11, d: 0.15, h: 0.1, fam: 'inst', poses: 10 },
    compacta_filme: { rot: 'Compacta de filme 35 mm com flash (1990) — 2 pilhas AA, capacitor do flash', ano: 1990, w: 0.125, d: 0.05, h: 0.072, fam: 'comp', poses: 36 },
    compacta_digital: { rot: 'Compacta digital (2005) — sensor CCD, bateria de lítio, cartão SD', ano: 2005, w: 0.095, d: 0.03, h: 0.058, fam: 'dig', poses: 999 },
    dslr: { rot: 'DSLR (2010) — espelho, pentaprisma, sensor CMOS APS-C, flash embutido', ano: 2010, w: 0.13, d: 0.15, h: 0.1, fam: 'dslr', poses: 999 },
    mirrorless: { rot: 'Mirrorless (2020) — sensor full frame sempre exposto, visor eletrônico, estabilização no sensor', ano: 2020, w: 0.128, d: 0.14, h: 0.092, fam: 'mirr', poses: 999 },
  };
  const TEM_FLASH = { inst: true, comp: true, dig: true, dslr: true };

  /* ═════════════ texturas ═════════════ */
  const txCouro = (cor) => (g, w, h) => { g.fillStyle = cor; g.fillRect(0, 0, w, h); for (let i = 0; i < 1600; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.18)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } };
  const txBayer = (g, w, h) => { const s = 8; for (let y = 0; y < h; y += s) for (let x = 0; x < w; x += s) { const i = (x / s) % 2, j = (y / s) % 2; g.fillStyle = i === j ? '#2e9e4a' : i ? '#c0392b' : '#2f5fc4'; g.fillRect(x, y, s - 1, s - 1); } const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, 'rgba(255,255,255,.2)'); gr.addColorStop(1, 'rgba(120,0,160,.18)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); };
  const txPlaca = (g, w, h) => { g.fillStyle = '#1f6b3a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d4b45a'; g.lineWidth = 2; for (let i = 0; i < 40; i++) { let x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 3; k++) { if (Math.random() < 0.5) x += (Math.random() - 0.5) * w * 0.5; else y += (Math.random() - 0.5) * h * 0.5; g.lineTo(x, y); } g.stroke(); } for (let i = 0; i < 60; i++) { g.fillStyle = '#c9a74a'; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 2, 0, TAU); g.fill(); } };
  const txLcd = (g, w, h) => { g.fillStyle = '#0d2236'; g.fillRect(0, 0, w, h); const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#5aa0e0'); gr.addColorStop(0.55, '#a9d18e'); gr.addColorStop(1, '#4b7a3a'); g.fillStyle = gr; g.fillRect(w * 0.04, h * 0.06, w * 0.92, h * 0.88); g.fillStyle = 'rgba(255,255,255,.85)'; g.font = Math.round(h * 0.09) + 'px sans-serif'; g.fillText('F4,0  1/125  ISO 200', w * 0.07, h * 0.18); g.fillText('▮▮▮ 999', w * 0.68, h * 0.9); g.strokeStyle = 'rgba(255,255,255,.7)'; g.strokeRect(w * 0.42, h * 0.38, w * 0.16, h * 0.24); };
  const txFilme = (g, w, h) => { g.fillStyle = '#4a2a12'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a0d05'; for (let x = 4; x < w; x += 12) { g.fillRect(x, 3, 6, 6); g.fillRect(x, h - 9, 6, 6); } };
  const txPilha = (cor, txt) => (g, w, h) => { g.fillStyle = cor; g.fillRect(0, 0, w, h); g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, w, h * 0.14); g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(h * 0.28) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h * 0.58); };
  const txDespolido = (g, w, h) => { g.fillStyle = '#c9cfd3'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1500; i++) { g.fillStyle = 'rgba(255,255,255,' + Math.random() * 0.4 + ')'; g.fillRect(Math.random() * w, Math.random() * h, 1, 1); } g.strokeStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w / 2, h); g.moveTo(0, h / 2); g.lineTo(w, h / 2); g.stroke(); };

  /* ═════════════ peças ═════════════ */
  /* objetiva ao longo de +z: tubo (cilindro deitado), anéis, elementos de vidro dentro, tampa de lente opcional */
  function objetiva(P, c, x, y, z0, r, comp, s) {
    const { K } = c, o = s || {}, dentro = c.dentro, mTubo = dentro ? K.vidro(o.cor || 0x202226, 0.3) : (o.latao ? K.metal(0xc8a24a, 0.3) : o.cromo ? K.cromo() : K.plastico(o.cor || 0x1c1d20, 0.5));
    P.cilDeitado(r, comp, 'z', x, y, z0 + comp / 2, mTubo, { seg: 28, aberto: dentro });
    if (!o.latao) for (let i = 0; i < (o.aneis || 2); i++) { const zz = z0 + comp * (0.3 + i * 0.35); P.cilDeitado(r * 1.04, comp * 0.18, 'z', x, y, zz, dentro ? K.vidro(0x333333, 0.35) : K.borracha(0x141414), { seg: 28 }); }   /* anéis de foco/zoom (borracha estriada) */
    else P.cilDeitado(r * 1.12, comp * 0.12, 'z', x, y, z0 + comp * 0.9, K.metal(0xb38a36, 0.3), { seg: 28 });
    /* [378ª] os elementos de vidro flutuavam 2–4 mm longe do tubo: cada um agora está no seu aro. Com a carcaça fechada eles não são vistos, então só existem em "Ver por dentro" */
    const n = dentro ? (o.elementos || 3) : 0;
    for (let i = 0; i < n; i++) { const zz = z0 + comp * (0.12 + 0.76 * i / Math.max(1, n - 1)), rr = r * (0.84 - 0.12 * Math.abs(i - (n - 1) / 2) / n); P.cilDeitado(rr, comp * 0.06, 'z', x, y, zz, K.vidro(i === n - 1 ? 0x9fd3ff : 0xcfe6f5, 0.45), { seg: 20, parte: 'lente' }); P.toro((rr + r) / 2, (r - rr) / 2 + 0.0002, x, y, zz, K.metal(0x55585c, 0.45), { seg: 20, segT: 4 }); }
    P.add(new c.T.CircleGeometry(r * 0.8, 28), K.vidro(0x5b7fb5, 0.55), x, y, z0 + comp + 0.0005, {});   /* lente frontal (tratamento antirreflexo azulado) */
    if (dentro && o.diafragma !== false) P.toro(r * 0.66, r * 0.34, x, y, z0 + comp * 0.5, K.metal(0x2b2b2b, 0.5), { seg: 6, segT: 4 });   /* lâminas do diafragma (hexágono) */
  }
  function pilhaAA(P, c, x, y, z, eixo, n) {
    const { K } = c, L = 0.0505, r = 0.00725;
    for (let i = 0; i < (n || 2); i++) { const off = (i - ((n || 2) - 1) / 2) * r * 2.1; const px = eixo === 'x' ? x : x + off, pz = eixo === 'x' ? z + off : z;
      P.cilDeitado(r, L, eixo, px, y, pz, K.textura('pilhaAA', txPilha('#c62828', 'AA 1,5 V'), 128, 64), { seg: 18 }); P.cilDeitado(0.0028, 0.0015, eixo, eixo === 'x' ? px + L / 2 + 0.0007 : px, y, eixo === 'x' ? pz : pz + L / 2 + 0.0007, K.metal(0xd7dbe0, 0.2), { seg: 10 }); }
    /* contatos: mola (helicoide) num lado, lâmina no outro */
    const mola = []; for (let i = 0; i <= 40; i++) { const a = i / 40 * TAU * 5, d = i / 40 * 0.008; mola.push(eixo === 'x' ? [x - L / 2 - 0.009 + d, y + Math.cos(a) * 0.004, z + Math.sin(a) * 0.004] : [x + Math.cos(a) * 0.004, y + Math.sin(a) * 0.004, z - L / 2 - 0.009 + d]); }
    P.tubo(mola, 0.0005, K.metal(0xd7dbe0, 0.2), { curvo: true, seg: 5 });
    if (eixo === 'x') P.caixa(0.0008, 0.012, (n || 2) * r * 2.2, x + L / 2 + 0.002, y, z, K.metal(0xd4af37, 0.25)); else P.caixa((n || 2) * r * 2.2, 0.012, 0.0008, x, y, z + L / 2 + 0.002, K.metal(0xd4af37, 0.25));
  }
  /* tampa do compartimento: peça MÓVEL (E abre/fecha) presa numa dobradiça */
  function tampa(P, c, w, d, x, y, z, s) { const { K } = c; P.sub(x - w / 2, y, z, { movel: { chave: 'tampa:pilhas', tipo: 'porta', eixo: 'z', angulo: -1.6 }, parte: 'tampa_pilhas' }, (Q) => { Q.caixa(w, 0.0016, d, w / 2, 0, 0, K.plastico(s && s.cor || 0x1c1d20, 0.5)); Q.caixa(w * 0.3, 0.0008, d * 0.5, w * 0.7, -0.001, 0, K.plastico(0x333333, 0.6)); }); }
  function flash(P, c, x, y, z, w, h, s) {
    const { K } = c, o = s || {}, dentroF = c.dentro;
    P.sub(x, y, z, dentroF ? {} : { parte: 'flash363' }, (Q) => Q.caixa(w, h, 0.004, 0, 0, 0, K.vidro(0xfafafa, 0.55), {}));   /* janela (lente de Fresnel) — [378ª] acende no disparo (só o tubo, escondido no corpo, piscava) */
    if (!dentroF) return;
    P.sub(x, y, z - 0.004, { parte: 'flash363' }, (Q) => { Q.cilDeitado(Math.min(0.0022, h * 0.2), w * 0.85, 'x', 0, 0, 0, K.vidro(0xe0f2ff, 0.5), { seg: 10 }); Q.add(new c.T.CylinderGeometry(h * 0.45, h * 0.45, w * 0.9, 16, 1, true, 0, Math.PI), K.cromo(), 0, 0, -0.001, { rz: Math.PI / 2, ry: Math.PI / 2 }); });   /* tubo de xenônio + refletor */
    /* capacitor (eletrolítico ~330 V) + bobina de disparo, ligados por fios */
    const cx = o.capX != null ? o.capX : x, cy = o.capY != null ? o.capY : y - h, cz = o.capZ != null ? o.capZ : z - 0.012, cr = o.capR || 0.008, ch = o.capL || 0.03;
    P.cilDeitado(cr, ch, 'x', cx, cy, cz, K.textura('capflash', (g, w2, h2) => { g.fillStyle = '#1f3d8a'; g.fillRect(0, 0, w2, h2); g.fillStyle = '#e5e7eb'; g.fillRect(0, h2 * 0.15, w2 * 0.08, h2 * 0.7); g.font = 'bold ' + Math.round(h2 * 0.22) + 'px sans-serif'; g.fillText('330V 120µF', w2 * 0.18, h2 * 0.6); }, 128, 64), { seg: 18, parte: 'capacitor' });
    P.caixa(0.007, 0.006, 0.006, cx + ch / 2 + 0.006, cy, cz, K.plastico(0xd97706, 0.4));   /* transformador de disparo (4 kV) */
    P.tubo([[cx + ch / 2, cy, cz], [cx + ch / 2 + 0.004, cy + 0.004, cz], [x + w * 0.4, y, z - 0.005]], 0.0005, K.plastico(0xb91c1c, 0.5), { cabo: 1, curvo: true });
  }
  function placa(P, c, w, d, x, y, z, rot) { const { K } = c; P.caixa(w, 0.0012, d, x, y, z, K.textura('pcb363', txPlaca, 256, 256), Object.assign({ parte: 'placa' }, rot || {})); for (let i = 0; i < 4; i++) P.caixa(w * 0.18, 0.0015, d * 0.18, x - w * 0.3 + (i % 2) * w * 0.4, y + 0.0013, z - d * 0.2 + Math.floor(i / 2) * d * 0.4, K.plastico(0x111111, 0.4), rot || {}); }
  function sensor(P, c, w, h, x, y, z, s) { const { K } = c; P.caixa(w * 1.35, h * 1.45, 0.003, x, y, z, K.plastico(0xe9dcc8, 0.4)); P.plano(w, h, x, y, z + 0.0016, K.textura('bayer', txBayer, 128, 128), { parte: 'sensor' }); P.caixa(w * 1.1, h * 1.1, 0.0008, x, y, z + 0.0025, K.vidro(0xd8ecff, 0.25)); if (s && s.ibis) [-1, 1].forEach((k) => P.caixa(0.004, h * 1.6, 0.004, x + k * w * 0.85, y, z - 0.003, K.metal(0x9aa0a6, 0.4))); }
  function cassete(P, c, x, y, z, alt) { const { K } = c; P.cil(0.0125, 0.0125, alt || 0.038, x, y, z, K.metal(0xd8d8d8, 0.3), { seg: 20, parte: 'filme' }); P.cil(0.0035, 0.0035, 0.008, x, y + (alt || 0.038) / 2 + 0.004, z, K.metal(0x666666, 0.4), { seg: 10 }); }
  function filmeTira(P, c, x0, x1, y, z, h) { const { K } = c; P.caixa(Math.abs(x1 - x0), h || 0.035, 0.0006, (x0 + x1) / 2, y, z, K.textura('filme363', txFilme, 256, 64), { parte: 'filme' }); }
  function botao(P, c, x, y, z, r, cor, opc) { const { K } = c; P.cil(r, r, 0.004, x, y, z, K.plastico(cor || 0x222222, 0.35), Object.assign({ seg: 14 }, opc || {})); }
  function obturadorCortina(P, c, w, h, x, y, z) { const { K } = c; P.caixa(w, h, 0.0008, x, y, z, K.tecido(0x111111), { parte: 'obturador' }); P.caixa(w * 1.2, 0.004, 0.004, x, y + h / 2 + 0.003, z, K.metal(0x777777, 0.4)); P.caixa(w * 1.2, 0.004, 0.004, x, y - h / 2 - 0.003, z, K.metal(0x777777, 0.4)); }
  function espelho45(P, c, w, h, x, y, z) { const { K } = c; P.caixa(w, 0.0015, h * 1.41, x, y, z, K.cromo(), { rx: Math.PI / 4, parte: 'espelho' }); }
  function pentaprisma(P, c, w, x, y, z) { const { K, T } = c, s = new T.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w * 0.22, w * 0.55); s.lineTo(-w * 0.22, w * 0.55); s.closePath(); P.extrudar(s, w * 0.8, x, y, z, K.vidro(0xcfe8ff, 0.35), { ry: Math.PI / 2, parte: 'pentaprisma' }); }

  /* ═════════════ corpos por família ═════════════ */
  function camera(P, c) {
    const { K, T, obj } = c, mid = OD().modeloDe(obj), C = CAM[mid] || CAM.slr35, dentro = !!(obj && obj.porDentro363); c.dentro = dentro;
    const casca = (cor, couro) => (dentro ? K.vidro(cor, 0.22) : couro ? K.textura('couro' + couro, txCouro(couro), 256, 256) : K.plastico(cor, 0.45));
    const mad = (cor) => (dentro ? K.vidro(0xa0703a, 0.25) : K.madeira(cor || 0x8a5a33));
    const f = C.fam;
    if (f === 'escura') {
      const W = 0.3, D = 0.42, H = 0.26;
      P.caixa(W, H, D, 0, H / 2, -0.04, mad(0x6d4425)); P.caixa(W, 0.02, D, 0, H + 0.01, -0.04, mad(0x5a381c));
      objetiva(P, c, 0, H * 0.45, D / 2 - 0.04, 0.035, 0.1, { latao: true, elementos: 1, diafragma: false });
      if (dentro) espelho45(P, c, W - 0.004, H * 0.7, 0, H * 0.45, -0.04);   /* espelho a 45°: joga a imagem para cima */
      P.caixa(W * 0.8, 0.003, D * 0.6, 0, H + 0.022, -0.04, K.textura('despolido', txDespolido, 128, 128), { parte: 'vidro_despolido' });
      [-1, 1].forEach((s) => P.caixa(0.008, 0.12, D * 0.6, s * W * 0.42, H + 0.08, -0.04, mad(0x5a381c), { rz: s * 0.25 })); P.caixa(W * 0.85, 0.12, 0.008, 0, H + 0.08, -0.04 - D * 0.31, mad(0x5a381c), { rx: -0.2 });   /* capuz para ver a imagem na sombra */
      return;
    }
    if (f === 'dag') {
      const W = 0.3, H = 0.3;
      P.caixa(W, H, 0.28, 0, H / 2, 0.08, mad(0x7a4a24)); P.caixa(W - 0.02, H - 0.02, 0.26, 0, H / 2, -0.12, mad(0x8a5a33));   /* caixas: a de trás desliza dentro da da frente (foco) */
      objetiva(P, c, 0, H * 0.5, 0.22, 0.04, 0.1, { latao: true, elementos: 2, diafragma: false });
      P.cil(0.046, 0.046, 0.02, 0, H * 0.5, 0.33, K.metal(0xb8912f, 0.3), { rx: Math.PI / 2, seg: 24 });   /* tampa da lente = "obturador" (tira-se a tampa por minutos) */
      P.caixa(W * 0.75, H * 0.75, 0.004, 0, H / 2, -0.245, K.textura('despolido', txDespolido, 128, 128), { parte: 'vidro_despolido' });
      if (dentro) { P.caixa(W * 0.7, H * 0.7, 0.003, 0, H / 2, -0.2, K.metal(0xe5e7eb, 0.12), { parte: 'chapa' }); P.caixa(W - 0.022, H - 0.022, 0.006, 0, H / 2, -0.2045, K.madeira(0x7a4a24)); }   /* chapa de cobre prateada (sensibilizada com iodo) */
      return;
    }
    if (f === 'fole') {
      P.caixa(0.22, 0.012, 0.36, 0, 0.006, 0, mad(0x9a6a3a));   /* base / prancha */
      P.caixa(0.2, 0.2, 0.02, 0, 0.11, -0.15, mad(0x8a5a33)); P.caixa(0.17, 0.17, 0.003, 0, 0.11, -0.162, K.textura('despolido', txDespolido, 128, 128), { parte: 'vidro_despolido' });   /* traseira com vidro despolido */
      P.caixa(0.13, 0.13, 0.016, 0, 0.11, 0.12, mad(0x8a5a33));   /* frontal */
      [-1, 1].forEach((s) => { P.caixa(0.012, 0.1, 0.014, s * 0.071, 0.066, 0.12, mad(0x7a4a24)); P.caixa(0.007, 0.004, 0.31, s * 0.06, 0.014, 0.0, K.metal(0xc8a24a, 0.3)); P.cilDeitado(0.007, 0.01, 'x', s * 0.082, 0.1, 0.12, K.metal(0xc8a24a, 0.3), { seg: 10 }); }); P.caixa(0.154, 0.008, 0.04, 0, 0.02, 0.12, mad(0x7a4a24));   /* [378ª] o frontal desliza em dois trilhos (estava no ar) */
      { const pf = [], n = 10; for (let i = 0; i <= n * 2; i++) { const t = i / (n * 2); pf.push([(0.18 - t * 0.055 - (i % 2 ? 0.02 : 0)) / 2 * Math.SQRT2, -0.141 + t * 0.254]); } P.torno(pf, 0, 0.11, 0, dentro ? K.vidro(0x7a1010, 0.25) : K.tecido(0x5a0d0d), { seg: 4, rx: Math.PI / 2, ry: Math.PI / 4 }); }   /* [378ª] fole de verdade: sanfona contínua de 10 dobras (eram 9 caixas soltas) */
      objetiva(P, c, 0, 0.11, 0.128, 0.03, 0.05, { latao: true, elementos: 2 });
      P.caixa(0.18, 0.15, 0.012, 0, 0.11, -0.1695, mad(0x5a381c), { parte: 'chassi' });   /* chassi com a chapa de vidro */
      return;
    }
    if (f === 'caixao') {
      const W = 0.085, D = 0.13, H = 0.1;
      P.caixa(W, H, D, 0, H / 2, 0, casca(0x1a1a1a, '#1d1b18'), { r: 0.002 });
      P.caixa(W * 0.6, H * 0.6, 0.002, 0, H * 0.5, D / 2 + 0.001, K.metal(0x8a8f94, 0.4)); objetiva(P, c, 0, H * 0.5, D / 2, 0.009, 0.008, { cor: 0x111111, elementos: 1, aneis: 0, diafragma: false });
      P.caixa(0.012, 0.012, 0.002, W * 0.28, H * 0.82, D / 2 + 0.001, K.vidro(0x9fb7d0, 0.6)); P.caixa(0.002, 0.012, 0.012, W / 2 + 0.001, H * 0.82, D * 0.34, K.vidro(0x9fb7d0, 0.6));   /* visores reflexos (vertical e horizontal) */
      P.cilDeitado(0.006, 0.01, 'x', W / 2 + 0.005, H * 0.75, -D * 0.3, K.metal(0xb0b4b8, 0.3), { seg: 12 });   /* chave de avançar o filme */
      P.caixa(0.012, 0.004, 0.004, W / 2 + 0.002, H * 0.85, D * 0.1, K.metal(0xb0b4b8, 0.3));   /* alavanca do obturador rotativo */
      if (!dentro) return;   /* [378ª] carretéis, filme e espelhinho só aparecem em "Ver por dentro" */
      [-1, 1].forEach((s) => P.cil(0.011, 0.011, W - 0.003, 0, H * 0.5 + s * H * 0.33, -D * 0.33, K.metal(0x888888, 0.4), { rz: Math.PI / 2, seg: 16, parte: 'filme' }));   /* carretéis do filme em rolo */
      P.caixa(W * 0.86, H * 0.66, 0.0006, 0, H * 0.5, -D * 0.33 - 0.0112, K.textura('filme363', txFilme, 256, 64), { parte: 'filme' });
      espelho45(P, c, 0.03, 0.012, W * 0.32, H * 0.82, D * 0.38);
      return;
    }
    if (f === 'tel') {
      const W = 0.135, D = 0.032, H = 0.068, y0 = H / 2;
      P.caixa(W, H, D, 0, y0, 0, casca(0xd9dcdf), { r: 0.012 }); if (!dentro) P.caixa(W * 0.98, H * 0.6, D * 1.02, 0, y0, 0, K.textura('couro#1a1a1a', txCouro('#1a1a1a'), 256, 256), { r: 0.01 });
      objetiva(P, c, 0, y0, D / 2, 0.02, 0.035, { cromo: true, elementos: 4 });
      [-0.045, 0.035].forEach((x) => P.caixa(0.014, 0.01, 0.002, x, H * 0.82, D / 2 + 0.001, K.vidro(0x9fb7d0, 0.6)));   /* janelas do telêmetro/visor */
      if (dentro) { cassete(P, c, -W * 0.36, y0, -0.002, 0.04); P.cil(0.01, 0.01, 0.04, W * 0.36, y0, -0.002, K.metal(0x777777, 0.4), { seg: 16 }); filmeTira(P, c, -W * 0.33, W * 0.33, y0, -D / 2 + 0.006);
      obturadorCortina(P, c, 0.038, 0.026, 0, y0, -D / 2 + 0.0085); }
      P.cil(0.008, 0.008, 0.008, -W * 0.36, H + 0.004, 0, K.cromo(), { seg: 18 }); P.cil(0.009, 0.009, 0.006, W * 0.33, H + 0.003, 0, K.cromo(), { seg: 18 }); botao(P, c, W * 0.22, H + 0.003, 0.004, 0.004, 0xcccccc);   /* botões de rebobinar, avançar e disparo */
      return;
    }
    if (f === 'tlr') {
      const W = 0.1, D = 0.08, H = 0.13;
      P.caixa(W, H, D, 0, H / 2, 0, casca(0x111111, '#141414'), { r: 0.004 });
      objetiva(P, c, 0, H * 0.72, D / 2, 0.019, 0.03, { cromo: true, elementos: 3, diafragma: false }); objetiva(P, c, 0, H * 0.32, D / 2, 0.02, 0.034, { cromo: true, elementos: 4 });   /* objetiva de visar (alto) e de tomar (embaixo, obturador central) */
      if (dentro) espelho45(P, c, W - 0.003, 0.05, 0, H * 0.72, 0.005);
      P.caixa(W * 0.77, 0.002, D * 0.78, 0, H + 0.0008, 0, K.textura('despolido', txDespolido, 128, 128), { parte: 'vidro_despolido' });
      [-1, 1].forEach((s) => P.caixa(0.002, 0.05, D * 0.8, s * W * 0.39, H + 0.025, 0, K.pintado(0x222222))); P.caixa(W * 0.8, 0.05, 0.002, 0, H + 0.025, -D * 0.4, K.pintado(0x222222));   /* capuz do visor de cintura */
      P.cil(0.012, 0.012, 0.006, W / 2 + 0.003, H * 0.55, 0, K.cromo(), { rz: Math.PI / 2, seg: 20 }); P.caixa(0.004, 0.03, 0.004, W / 2 + 0.008, H * 0.62, 0.008, K.cromo());   /* manivela */
      if (!dentro) return;
      P.cil(0.01, 0.01, W - 0.003, 0, H * 0.12, -D * 0.25, K.metal(0x777777, 0.4), { rz: Math.PI / 2, seg: 16, parte: 'filme' }); P.cil(0.01, 0.01, W - 0.003, 0, H * 0.5, -D * 0.35, K.metal(0x777777, 0.4), { rz: Math.PI / 2, seg: 16, parte: 'filme' }); P.caixa(W * 0.62, 0.06, 0.0006, 0, H * 0.3, -D * 0.4, K.textura('filme363', txFilme, 256, 64), { parte: 'filme' });   /* filme 120 */
      return;
    }
    if (f === 'slr' || f === 'dslr' || f === 'mirr') {
      const dig = f !== 'slr', W = f === 'dslr' ? 0.13 : f === 'mirr' ? 0.128 : 0.142, D = f === 'dslr' ? 0.075 : f === 'mirr' ? 0.05 : 0.048, H = f === 'dslr' ? 0.085 : f === 'mirr' ? 0.075 : 0.07, y0 = H / 2;
      P.caixa(W, H, D, 0, y0, 0, casca(f === 'slr' ? 0xcfd2d5 : 0x1c1d20), { r: 0.006 });
      if (f === 'slr' && !dentro) P.caixa(W * 0.98, H * 0.62, D * 1.02, 0, y0 * 0.95, 0, K.textura('couro#1a1a1a', txCouro('#1a1a1a'), 256, 256), { r: 0.005 });
      if (f !== 'slr') P.caixa(0.03, H * 0.95, D * 1.35, -W / 2 + 0.017, y0, D * 0.15, casca(0x1c1d20, '#191a1c'), { r: 0.01 });   /* empunhadura (com a bateria dentro) */
      /* corcunda: pentaprisma (SLR/DSLR) ou visor eletrônico (mirrorless) */
      P.caixa(0.055, 0.03, D * 0.8, 0, H + 0.012, -0.002, casca(f === 'slr' ? 0xcfd2d5 : 0x1c1d20), { r: 0.006 });
      const zb = D / 2, rl = f === 'slr' ? 0.03 : 0.034, cl2 = f === 'slr' ? 0.045 : f === 'dslr' ? 0.07 : 0.085;
      P.cilDeitado(0.026, 0.006, 'z', 0, y0, zb + 0.003, K.metal(0x9aa0a6, 0.3), { seg: 28 });   /* baioneta */
      objetiva(P, c, 0, y0, zb + 0.006, rl, cl2, { cor: 0x1c1d20, elementos: f === 'slr' ? 6 : 9, aneis: f === 'slr' ? 2 : 2 });
      { const pr = 0.1 * D + 0.008; P.caixa(0.022, 0.016, pr, 0, H + 0.012, -D / 2 - 0.003 + pr / 2, K.borracha(0x141414)); P.caixa(0.016, 0.011, 0.002, 0, H + 0.012, -D / 2 - 0.0035, K.vidro(0x223344, 0.7)); }   /* [378ª] a ocular tem a moldura de borracha que a prende na corcunda (ficava solta 3–6 mm atrás dela) */
      if (!dentro) { /* carcaça fechada: nada do interior é visto */ } else if (f !== 'mirr') { espelho45(P, c, 0.036, 0.024, 0, y0, zb - 0.02); [-1, 1].forEach((s) => P.caixa(0.002, H - 0.006, 0.03, s * 0.019, y0, zb - 0.018, K.plastico(0x111111, 0.6))); pentaprisma(P, c, 0.032, 0, H - 0.002, -0.004); P.caixa(0.04, 0.002, 0.026, 0, H - 0.004, zb - 0.02, K.textura('despolido', txDespolido, 128, 128), { parte: 'vidro_despolido' }); }   /* espelho, prisma, tela de focagem, ocular */
      else P.caixa(0.022, 0.016, 0.03, 0, H + 0.012, -0.008, K.plastico(0x0f172a, 0.3));   /* visor eletrônico (microtela OLED + ocular) */
      if (dig) { if (dentro) { sensor(P, c, f === 'mirr' ? 0.036 : 0.0236, f === 'mirr' ? 0.024 : 0.0156, 0, y0, -D / 2 + 0.0085, { ibis: f === 'mirr' }); placa(P, c, W * 0.86, D * 0.8, 0.004, y0, -D / 2 + 0.006, { rx: Math.PI / 2 }); P.caixa(W - 0.012, 0.006, 0.004, 0, y0 - D * 0.4, -D / 2 + 0.004, K.metal(0x8a9096, 0.4)); }
        P.caixa(0.075, 0.05, 0.003, 0.012, y0, -D / 2 - 0.0015, K.textura('lcd363', txLcd, 256, 170)); P.caixa(0.082, 0.056, 0.002, 0.012, y0, -D / 2 - 0.0005, K.plastico(0x111111, 0.3));   /* tela de LCD traseira */
        if (dentro) P.caixa(0.026, 0.056, 0.022, -W / 2 + 0.017, 0.0305, D * 0.15, K.textura('bateriaLi', txPilha('#263238', 'Li-ion 7,2 V'), 128, 64), { parte: 'bateria' });   /* bateria de lítio na empunhadura */
        tampa(P, c, 0.028, 0.03, -W / 2 + 0.017, 0.0008, D * 0.15); if (dentro) P.caixa(0.024, 0.032, 0.002, -W / 2 + 0.003, y0, -0.01, K.textura('sd363', (g, w, h) => { g.fillStyle = '#1e3a8a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 22px sans-serif'; g.fillText('SD', w * 0.3, h * 0.5); g.fillStyle = '#d4af37'; for (let i = 0; i < 8; i++) g.fillRect(6 + i * 7, 4, 4, 14); }, 64, 96), { ry: Math.PI / 2 }); }   /* cartão SD */
      else { if (dentro) cassete(P, c, -W * 0.36, y0, -0.006, 0.038); if (dentro) P.cil(0.011, 0.011, 0.038, W * 0.36, y0, -0.006, K.metal(0x777777, 0.4), { seg: 16 }); if (dentro) filmeTira(P, c, -W * 0.33, W * 0.33, y0, -D / 2 + 0.008); if (dentro) P.cil(0.0058, 0.0058, 0.0054, W * 0.3, 0.003, 0.004, K.metal(0xcfd2d5, 0.2), { seg: 18, parte: 'pilha_botao' }); P.cil(0.008, 0.008, 0.0015, W * 0.3, 0.0004, 0.004, K.metal(0x9aa0a6, 0.3), { seg: 18 }); }   /* filme + pilha botão do fotômetro (tampa rosqueada embaixo) */
      if (dentro) obturadorCortina(P, c, 0.038, 0.026, 0, y0, -D / 2 + (dig ? 0.0145 : 0.0105));
      botao(P, c, -W / 2 + 0.017, H + 0.0018, D * 0.3, 0.005, f === 'slr' ? 0xcccccc : 0x333333); P.cil(0.011, 0.011, 0.006, W * 0.34, H + 0.003, 0, f === 'slr' ? K.cromo() : K.plastico(0x222222, 0.4), { seg: 20 }); if (f === 'slr') P.caixa(0.03, 0.003, 0.008, W * 0.3, H + 0.007, 0.006, K.cromo(), { ry: 0.4 });   /* disparo, dial, alavanca de avanço */
      if (f === 'dslr') flash(P, c, 0.0, H + 0.03, 0.006, 0.03, 0.01, { capX: 0.01, capY: H - 0.004, capZ: -0.012, capR: 0.006, capL: 0.022 });   /* flash embutido (pop-up) no alto do prisma */
      return;
    }
    if (f === 'inst') {
      const W = 0.11, D = 0.14, H = 0.095;
      P.caixa(W, H, D, 0, H / 2, 0, casca(0x1e1f22), { r: 0.008 }); P.caixa(W * 1.01, H * 0.28, D * 0.6, 0, H * 0.14, 0.02, casca(0xf2f2f2), { r: 0.004 });
      objetiva(P, c, -0.012, H * 0.55, D / 2, 0.016, 0.012, { elementos: 2, aneis: 1 });
      P.caixa(0.016, 0.012, 0.002, 0.03, H * 0.82, D / 2 + 0.001, K.vidro(0x9fb7d0, 0.6));
      flash(P, c, 0.025, H * 0.62, D / 2 + 0.002, 0.03, 0.014, { capX: 0.015, capY: H * 0.45, capZ: D / 2 - 0.02 });
      /* cartucho de filme instantâneo: 10 folhas + a PILHA chata (fica dentro do cartucho) */
      if (dentro) P.caixa(W * 0.86, 0.02, D * 0.7, 0, 0.0145, -0.005, K.plastico(0x222222, 0.5), { parte: 'filme' }); if (dentro) P.caixa(W * 0.6, 0.003, D * 0.45, 0, 0.0035, -0.005, K.textura('pilhaChata', txPilha('#475569', '6 V'), 128, 64), { parte: 'bateria' });
      if (dentro) [-1, 1].forEach((s) => P.cil(0.004, 0.004, W - 0.003, 0, H * 0.3 + s * 0.005, D / 2 - 0.01, K.metal(0x9aa0a6, 0.3), { rz: Math.PI / 2, seg: 12 }));   /* rolos que espalham o reagente na saída da foto */
      P.caixa(W * 0.8, 0.003, 0.01, 0, H * 0.3, D / 2 + 0.002, K.plastico(0x111111, 0.4));   /* fenda de saída */
      if (dentro) { placa(P, c, W * 0.5, D * 0.3, 0.02, H * 0.75, 0.0); [-1, 1].forEach((s) => P.caixa(0.006, 0.006, D * 0.3, 0.02 + s * W * 0.25 + (s < 0 ? -0.0 : 0), H * 0.75 - 0.003, 0, K.plastico(0x333333, 0.6))); P.caixa(W - 0.003, 0.004, 0.008, 0, H * 0.75 - 0.0075, 0, K.plastico(0x333333, 0.6)); } botao(P, c, 0.04, H * 0.62, D / 2 + 0.002, 0.005, 0xc62828, { rx: Math.PI / 2 });
      return;
    }
    if (f === 'comp' || f === 'dig') {
      const digi = f === 'dig', W = digi ? 0.095 : 0.125, D = digi ? 0.024 : 0.045, H = digi ? 0.058 : 0.072, y0 = H / 2;
      P.caixa(W, H, D, 0, y0, 0, casca(digi ? 0xb7bcc2 : 0x2a2c30), { r: digi ? 0.006 : 0.01 });
      objetiva(P, c, digi ? 0.012 : 0.008, y0 - (digi ? 0.002 : 0), D / 2, digi ? 0.014 : 0.018, digi ? 0.016 : 0.018, { cor: digi ? 0x9aa0a6 : 0x1c1d20, elementos: digi ? 6 : 4, aneis: digi ? 2 : 1 });   /* zoom telescópico */
      flash(P, c, digi ? -0.03 : 0.045, H * 0.82, D / 2 + 0.002, 0.018, 0.01, { capX: digi ? -0.012 : -0.035, capY: H * 0.55, capZ: 0.0, capR: digi ? 0.0055 : 0.008, capL: digi ? 0.024 : 0.032 });
      P.caixa(0.014, 0.009, 0.002, -0.035, H * 0.82, D / 2 + 0.001, K.vidro(0x9fb7d0, 0.6));   /* visor óptico / sensor de luz */
      if (dentro) { placa(P, c, W * 0.8, H * 0.7, 0, y0, -D / 2 + 0.006, { rx: Math.PI / 2 }); P.caixa(W - 0.022, 0.005, 0.003, 0, y0, -D / 2 + 0.004, K.plastico(0x333333, 0.6)); }
      if (digi) { if (dentro) sensor(P, c, 0.0062, 0.0046, 0.012, y0, -D / 2 + 0.0082); P.caixa(0.064, 0.048, 0.002, -0.008, y0, -D / 2 - 0.001, K.textura('lcd363', txLcd, 256, 170)); if (dentro) P.caixa(0.035, 0.005, 0.02, -0.03, 0.0035, 0.0, K.textura('bateriaLi', txPilha('#263238', 'Li-ion 3,7 V'), 128, 64), { parte: 'bateria' }); tampa(P, c, 0.048, D * 0.9, -0.028, 0.0008, 0); }
      else { if (dentro) { P.sub(-0.045, y0 - 0.002, 0, { rx: Math.PI / 2 }, (Q) => pilhaAA(Q, c, 0, 0, 0, 'z', 2)); P.caixa(0.034, 0.002, 0.018, -0.045, 0.0055, 0, K.plastico(0x333333, 0.6)); cassete(P, c, 0.045, y0, -0.006, 0.038); filmeTira(P, c, -0.02, 0.04, y0, -D / 2 + 0.0078); } tampa(P, c, 0.034, D * 0.9, -0.045, 0.0008, 0); }
      botao(P, c, W * 0.3, H + 0.002, 0.0, 0.005, 0xc0c0c0); botao(P, c, W * 0.12, H + 0.002, 0.004, 0.003, 0x333333);
      for (let i = 0; i < (digi ? 5 : 0); i++) botao(P, c, W * 0.32, y0 - 0.018 + i * 0.009, -D / 2 - 0.001, 0.0028, 0x333333, { rx: Math.PI / 2 });
    }
  }

  /* ═════════════ disparar (flash, som, poses) ═════════════ */
  let AC = null; const ac = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); } catch (e) { AC = null; } return AC; };
  function somClique(c, t, forte) { const b = c.createBuffer(1, c.sampleRate * 0.06, c.sampleRate), x = b.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.exp(-i / (c.sampleRate * 0.008)); const s = c.createBufferSource(); s.buffer = b; const g = c.createGain(); g.gain.value = forte ? 0.5 : 0.3; s.connect(g).connect(c.destination); s.start(t); }
  function somRecarga(c, t, dur) { const o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(2200, t); o.frequency.exponentialRampToValueAtTime(9000, t + dur); g.gain.setValueAtTime(0.0, t); g.gain.linearRampToValueAtTime(0.025, t + 0.1); g.gain.linearRampToValueAtTime(0.0, t + dur); o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.05); }
  const CARGA = new Map();
  function fotografar(o) {
    const mid = OD().modeloDe(o), C = CAM[mid] || CAM.slr35, f = C.fam, agora = performance.now() / 1000, n = (+o.fotos363 || 0);
    if (C.poses && C.poses < 999 && n >= C.poses) { toast('🎞 Filme acabado (' + C.poses + ' poses). Use "Trocar o filme" no painel.'); return; }
    const c = ac(); const usaFlash = TEM_FLASH[f] && o.flash363 !== false;
    if (usaFlash && CARGA.has(o.id) && agora < CARGA.get(o.id)) { toast('⚡ O capacitor do flash ainda está carregando (luz de "pronto" apagada)…', 1600); return; }
    if (c) { const t = c.currentTime; if (f === 'slr' || f === 'dslr') { somClique(c, t, true); somClique(c, t + 0.07, true); } else if (f === 'dag' || f === 'escura' || f === 'fole') { /* sem som: tira-se a tampa */ } else somClique(c, t, false); if (usaFlash) somRecarga(c, t + 0.15, f === 'comp' ? 4 : 2); }
    if (usaFlash) { CARGA.set(o.id, agora + (f === 'comp' ? 4 : 2)); piscar(o); }
    gravar(o, { fotos363: n + 1 });
    const msg = { escura: 'A câmara escura só projeta: para guardar a imagem, desenhava-se sobre o papel.', dag: '📸 Exposição de minutos com a tampa da lente tirada (1839): fique imóvel!', fole: '📸 Chapa exposta — troque o chassi para a próxima.' }[f];
    toast(msg || ('📸 Foto ' + (n + 1) + (C.poses < 999 ? ' de ' + C.poses : '') + (usaFlash ? ' — flash disparado (o capacitor de ~330 V descarregou no tubo de xenônio)' : '')), 2400);
  }
  function piscar(o) {
    const v = V3(), E = v && v._engine, g = grupoDe(o); if (!E || !g) return; const T = E.THREE;
    const p = new T.Vector3(); g.getWorldPosition(p); p.y += 0.08; const fw = new T.Vector3(0, 0, 0.3).applyQuaternion(g.getWorldQuaternion(new T.Quaternion()));
    const L = new T.PointLight(0xffffff, 60, 9, 2); L.position.copy(p).add(fw); E.scene.add(L);
    let fl = null; g.traverse((x) => { if (x.userData && x.userData.parte === 'flash363') fl = x; });
    const mats = []; if (fl) fl.traverse((x) => { if (x.isMesh && x.material && x.material.emissive) { mats.push([x.material, x.material.emissive.getHex(), x.material.emissiveIntensity]); x.material.emissive.setHex(0xffffff); x.material.emissiveIntensity = 4; } });
    try { E.requestRender && E.requestRender(); } catch (e) { /* ignora */ }
    setTimeout(() => { E.scene.remove(L); mats.forEach(([m, h, i]) => { m.emissive.setHex(h); m.emissiveIntensity = i; }); try { E.requestRender && E.requestRender(); } catch (e) { /* ignora */ } }, 90);
  }

  /* ═════════════ MODO ESTUDO ═════════════ */
  const HIST = [
    { ano: 1800, t: 'Câmara escura e o sonho de fixar a imagem', i: 'A câmara escura (caixa com um furo ou lente e um espelho) já projetava a cena, e artistas a usavam para desenhar.', p: 'A imagem sumia quando a luz acabava: não havia como GUARDÁ-LA.', s: 'Thomas Wedgwood (c. 1800) tentou com sais de prata, mas as silhuetas escureciam por inteiro — só temporárias.' },
    { ano: 1826, t: 'Niépce: a primeira foto que sobreviveu', i: 'Usar um material que endurece com a luz (betume) numa placa dentro da câmara.', p: 'Era pouquíssimo sensível: a exposição levou pelo menos 8 horas (o sol "anda" e ilumina os dois lados).', s: 'Ainda não havia solução — mas provou que fixar a imagem era possível (1826 ou 1827).' },
    { ano: 1839, t: 'Daguerreótipo', i: 'Chapa de cobre prateada, sensibilizada com iodo; a imagem latente é revelada com vapor de mercúrio.', p: 'Imagem única (sem cópias), espelhada, frágil; poses de minutos.', s: 'Daguerre (1839): a exposição caiu de vários minutos para poucos segundos com os aperfeiçoamentos; caixas deslizantes para focar.' },
    { ano: 1841, t: 'Calótipo: negativo e positivo', i: 'Talbot: um NEGATIVO em papel permite tirar várias cópias positivas.', p: 'O papel deixava a imagem menos nítida que o daguerreótipo.', s: 'Concebido em 1835 e patenteado em 1841 — a base de toda a fotografia de filme até o digital.' },
    { ano: 1851, t: 'Colódio úmido em vidro', i: 'Frederick Scott Archer: emulsão em chapa de VIDRO (transparente, nítida).', p: 'A chapa tinha de ser preparada, exposta e revelada ainda MOLHADA — laboratório portátil no campo.', s: 'Câmeras de fole e chassis; mais tarde as chapas secas de gelatina dispensaram o laboratório.' },
    { ano: 1888, t: 'Kodak nº 1: "Você aperta o botão, nós fazemos o resto"', i: 'Filme em ROLO e uma câmera de caixa simples, já carregada.', p: 'Fotografar exigia técnica e química; era coisa de profissional.', s: 'A pessoa mandava a câmera inteira para a fábrica revelar e recarregar.' },
    { ano: 1900, t: 'Brownie: a câmera de todo mundo', i: 'Caixão de papelão barato, lente simples, foco fixo, filme em rolo recarregável pelo próprio usuário.', p: 'Preço e complexidade.', s: 'Lente de menisco com diafragma pequeno: tudo razoavelmente nítido sem focar.' },
    { ano: 1925, t: '35 mm de bolso', i: 'Usar o filme de CINEMA (35 mm) em uma câmera pequena; ampliar depois.', p: 'Negativo pequeno exige lentes muito boas.', s: 'Leica (1925) leva o 35 mm à fotografia; obturador de cortina no plano focal e telêmetro para focar.' },
    { ano: 1929, t: 'Reflex de duas objetivas (TLR)', i: 'Uma objetiva só para ver (com espelho fixo e tela de focagem) e outra igual para fotografar.', p: 'A imagem do visor é invertida lado a lado e, de perto, há PARALAXE (as objetivas veem de lugares diferentes).', s: 'Rolleiflex (1929): visor de cintura, filme 120 com fotos 6 × 6 cm.' },
    { ano: 1936, t: 'Reflex de uma objetiva (SLR)', i: 'Um ESPELHO a 45° atrás da objetiva mostra no visor exatamente o que vai sair na foto.', p: 'Na hora do disparo o espelho precisa sair do caminho; o visor de cintura era invertido.', s: 'Kine Exakta (1936), 1ª SLR 35 mm; Contax S (1949) acrescenta o PENTAPRISMA: visor ao nível do olho, imagem direita.' },
    { ano: 1948, t: 'Instantânea', i: 'Revelar a foto dentro da própria câmera.', p: 'Esperar dias pelo laboratório.', s: 'Edwin Land (Polaroid, 1948): reagentes espalhados por rolos ao ejetar a foto.' },
    { ano: 1973, t: 'O sensor eletrônico (CCD)', i: 'Trocar o filme por uma grade de fotodiodos que conta a luz.', p: 'Poucos pixels, memória cara.', s: 'Fairchild lança o 1º CCD grande de imagem (100 × 100 pixels, 1973); Steven Sasson (Kodak, 1975) monta uma câmera eletrônica com CCD monocromático.' },
    { ano: 1987, t: 'Foco automático eletrônico', i: 'Motores na objetiva e contatos elétricos na baioneta.', p: 'Focar a mão objetos em movimento.', s: 'Canon EOS 650 (1987), a 1ª da baioneta EF totalmente eletrônica.' },
    { ano: 1989, t: 'Digitais à venda', i: 'Guardar a foto num cartão de memória.', p: 'Resolução e preço.', s: 'Fujix DS-1P (1988, cartão de 2 MB, 10 fotos) e DS-X (1989), a 1ª totalmente digital vendida; o mosaico de BAYER dá cor a um sensor monocromático.' },
    { ano: 2000, t: 'Câmera no celular', i: 'Tirar e compartilhar fotos pelo telefone.', p: 'Lentes e sensores minúsculos.', s: 'Philippe Kahn compartilha a 1ª foto por celular (1997); J-Phone J-SH04 (2000) é o 1º celular com câmera à venda.' },
    { ano: 2008, t: 'Sem espelho (mirrorless)', i: 'Tirar o espelho e o prisma: o sensor fica sempre exposto e o visor é uma telinha.', p: 'Visor eletrônico com atraso e bateria.', s: 'Surgem no fim de 2008; hoje têm estabilização no sensor e foco por detecção de fase no próprio sensor.' },
  ];
  function desenharHist(g, W, H, st) {
    g.fillStyle = '#020617'; g.fillRect(0, 0, W, H);
    const x0 = 40, x1 = W - 40, yL = H * 0.22, a0 = 1795, a1 = 2025, X = (a) => x0 + (a - a0) / (a1 - a0) * (x1 - x0);
    g.strokeStyle = '#475569'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, yL); g.lineTo(x1, yL); g.stroke();
    st._hits = [];
    HIST.forEach((h, i) => { const x = X(h.ano), y = yL + (i % 2 ? 26 : -26), sel = i === st.sel; g.fillStyle = sel ? '#fde047' : '#38bdf8'; g.beginPath(); g.arc(x, yL, sel ? 8 : 5, 0, TAU); g.fill(); g.strokeStyle = 'rgba(148,163,184,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, yL); g.lineTo(x, y); g.stroke(); g.fillStyle = sel ? '#fde047' : '#cbd5e1'; g.font = (sel ? 'bold ' : '') + '11px system-ui'; g.textAlign = 'center'; g.fillText(String(h.ano), x, y + (i % 2 ? 12 : -4)); st._hits.push([x - 12, yL - 40, x + 12, yL + 40, i]); });
    const h = HIST[st.sel || 0]; g.textAlign = 'left';
    const caixa = (yy, cor, tit, txt) => { g.fillStyle = 'rgba(15,23,42,.9)'; g.strokeStyle = cor; g.lineWidth = 1.5; g.beginPath(); g.roundRect ? g.roundRect(40, yy, W - 80, 62, 8) : g.rect(40, yy, W - 80, 62); g.fill(); g.stroke(); g.fillStyle = cor; g.font = 'bold 12px system-ui'; g.fillText(tit, 52, yy + 18); g.fillStyle = '#e2e8f0'; g.font = '12px system-ui'; quebra(g, txt, 52, yy + 36, W - 104, 15); };
    g.fillStyle = '#f8fafc'; g.font = 'bold 16px system-ui'; g.fillText(h.ano + ' — ' + h.t, 40, H * 0.36);
    caixa(H * 0.41, '#38bdf8', '💡 Ideia', h.i); caixa(H * 0.41 + 72, '#f87171', '⚠️ Problema da época', h.p); caixa(H * 0.41 + 144, '#4ade80', '✅ Solução', h.s);
    g.fillStyle = '#94a3b8'; g.font = '11px system-ui'; g.fillText('Clique num ano da linha do tempo.', 40, H - 12);
  }
  function quebra(g, txt, x, y, w, lh) { const ps = String(txt).split(' '); let l = ''; for (const p of ps) { const t = l ? l + ' ' + p : p; if (g.measureText(t).width > w && l) { g.fillText(l, x, y); y += lh; l = p; } else l = t; } if (l) g.fillText(l, x, y); }
  /* lente fina: 1/f = 1/do + 1/di */
  function desenharLente(g, W, H, st) {
    g.fillStyle = '#020617'; g.fillRect(0, 0, W, H);
    const esc = W / 1.4, cx = W * 0.45, cy = H * 0.5, f = st.f, dObj = st.dobj, di = 1 / (1 / f - 1 / dObj), hObj = 0.12, hImg = -hObj * di / dObj, sensorX = cx + st.dsens * esc;
    g.strokeStyle = '#334155'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(10, cy); g.lineTo(W - 10, cy); g.stroke(); g.setLineDash([]);
    [-1, 1].forEach((s) => { g.fillStyle = '#facc15'; g.beginPath(); g.arc(cx + s * f * esc, cy, 3, 0, TAU); g.fill(); g.fillStyle = '#94a3b8'; g.font = '11px system-ui'; g.fillText('F', cx + s * f * esc - 3, cy + 16); });
    g.fillStyle = 'rgba(147,197,253,.35)'; g.strokeStyle = '#93c5fd'; g.beginPath(); g.ellipse(cx, cy, 8, H * 0.32, 0, 0, TAU); g.fill(); g.stroke();
    const ox = cx - dObj * esc, oy = cy - hObj * esc; g.strokeStyle = '#4ade80'; g.lineWidth = 3; g.beginPath(); g.moveTo(ox, cy); g.lineTo(ox, oy); g.stroke(); g.fillStyle = '#4ade80'; g.font = 'bold 12px system-ui'; g.fillText('objeto', ox - 20, cy + 18);
    const ix = cx + di * esc, iy = cy - hImg * esc;
    if (di > 0 && di < 2) { g.strokeStyle = 'rgba(248,113,113,.9)'; g.lineWidth = 3; g.beginPath(); g.moveTo(ix, cy); g.lineTo(ix, iy); g.stroke(); g.fillStyle = '#f87171'; g.fillText('imagem (invertida)', ix - 30, iy + 16); }
    g.lineWidth = 1.5; [[ox, oy, cx, oy, ix, iy], [ox, oy, cx, cy, ix, iy]].forEach(([a, b, c2, d, e, h]) => { g.strokeStyle = '#fde68a'; g.beginPath(); g.moveTo(a, b); g.lineTo(c2, d); g.lineTo(e + (e - c2) * 0.6, h + (h - d) * 0.6); g.stroke(); });
    g.strokeStyle = '#a78bfa'; g.lineWidth = 4; g.beginPath(); g.moveTo(sensorX, cy - H * 0.3); g.lineTo(sensorX, cy + H * 0.3); g.stroke(); g.fillStyle = '#a78bfa'; g.fillText('filme / sensor', sensorX - 30, cy - H * 0.32);
    const desf = Math.abs(sensorX - ix) / esc / Math.max(0.01, di) * (st.f / st.N) * esc; g.strokeStyle = '#a78bfa'; g.beginPath(); g.arc(sensorX, cy - hImg * esc * (st.dsens / di), Math.max(1, desf * 0.5), 0, TAU); g.stroke();
    st._di = di; st._desf = desf;
  }
  function desenharExpo(g, W, H, st) {
    g.fillStyle = '#020617'; g.fillRect(0, 0, W, H);
    const cx = W * 0.22, cy = H * 0.45, R = Math.min(W, H) * 0.2, ab = R / st.N * 1.4;
    g.fillStyle = '#111827'; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fill();
    for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + st.t * 0.02; g.fillStyle = i % 2 ? '#1f2937' : '#273244'; g.beginPath(); g.moveTo(cx + Math.cos(a) * ab, cy + Math.sin(a) * ab); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.lineTo(cx + Math.cos(a + 0.9) * R, cy + Math.sin(a + 0.9) * R); g.lineTo(cx + Math.cos(a + 0.9) * ab, cy + Math.sin(a + 0.9) * ab); g.fill(); }
    g.fillStyle = '#e0f2fe'; g.beginPath(); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + st.t * 0.02; g.lineTo(cx + Math.cos(a) * ab, cy + Math.sin(a) * ab); } g.fill();
    g.fillStyle = '#e2e8f0'; g.font = 'bold 13px system-ui'; g.textAlign = 'center'; g.fillText('diafragma f/' + f1(st.N, 1), cx, cy + R + 22); g.textAlign = 'left';
    /* exposição: EV = log2(N²/t) − log2(ISO/100); a cena pede ~EV 15 ao sol (regra do "sol 16": f/16, 1/ISO s) e ~EV 8 num interior claro */
    const ev = Math.log2(st.N * st.N / st.tExp) - Math.log2(st.iso / 100), dif = st.evCena - ev, x0 = W * 0.45, y0 = H * 0.12, w = W * 0.5, h = H * 0.4;
    const luz = cl(0.5 + dif * 0.18, 0, 1), gr = g.createLinearGradient(x0, y0, x0, y0 + h); gr.addColorStop(0, 'rgb(' + Math.round(80 + 175 * luz) + ',' + Math.round(130 + 125 * luz) + ',' + Math.round(200 + 55 * luz) + ')'); gr.addColorStop(1, 'rgb(' + Math.round(40 + 150 * luz) + ',' + Math.round(90 + 120 * luz) + ',' + Math.round(40 + 80 * luz) + ')'); g.fillStyle = gr; g.fillRect(x0, y0, w, h);
    /* profundidade de campo: árvores em 3 distâncias, desfocadas conforme a abertura */
    [[0.2, 0.9, 1], [0.55, 0.62, 0], [0.85, 0.45, 2]].forEach(([fx, s, k]) => { const borr = k === 0 ? 0 : (8 / st.N) * (k === 2 ? 1.6 : 1.2); g.filter = borr > 0.3 ? 'blur(' + borr.toFixed(1) + 'px)' : 'none'; g.fillStyle = 'rgba(20,60,20,' + (0.5 + luz * 0.4) + ')'; g.beginPath(); g.arc(x0 + w * fx, y0 + h * (1 - s * 0.6), 26 * s, 0, TAU); g.fill(); g.fillStyle = '#5b3a1e'; g.fillRect(x0 + w * fx - 4 * s, y0 + h * (1 - s * 0.6) + 20 * s, 8 * s, h * 0.6 * s * 0.5); });
    g.filter = 'none';
    /* tremido: objeto que anda */
    const mov = cl(st.tExp * 60, 0, 60); g.fillStyle = 'rgba(239,68,68,.9)'; for (let k = 0; k < 8; k++) { g.globalAlpha = 0.9 / (1 + k); g.beginPath(); g.arc(x0 + w * 0.35 + (k / 8) * mov, y0 + h * 0.75, 8, 0, TAU); g.fill(); } g.globalAlpha = 1;
    g.fillStyle = '#e2e8f0'; g.font = '12px system-ui'; g.fillText('exposição ' + (Math.abs(dif) < 0.5 ? 'correta' : dif > 0 ? 'clara demais (+' + f1(dif, 1) + ' EV)' : 'escura (' + f1(dif, 1) + ' EV)'), x0, y0 + h + 18);
  }
  function desenharReflex(g, W, H, st) {
    g.fillStyle = '#020617'; g.fillRect(0, 0, W, H);
    const fase = st.disparo ? cl((st.t - st.t0) / 0.25, 0, 1) : 0, sobe = fase < 0.5 ? fase * 2 : 2 - fase * 2, cx = W * 0.42, cy = H * 0.58;
    g.fillStyle = '#1f2937'; g.fillRect(cx - 150, cy - 70, 230, 140); g.fillStyle = '#334155'; g.beginPath(); g.moveTo(cx - 60, cy - 70); g.lineTo(cx - 20, cy - 140); g.lineTo(cx + 40, cy - 140); g.lineTo(cx + 80, cy - 70); g.fill();
    g.fillStyle = 'rgba(147,197,253,.4)'; g.beginPath(); g.moveTo(cx - 50, cy - 75); g.lineTo(cx - 18, cy - 130); g.lineTo(cx + 38, cy - 130); g.lineTo(cx + 70, cy - 75); g.closePath(); g.fill(); g.fillStyle = '#93c5fd'; g.font = '11px system-ui'; g.fillText('pentaprisma', cx - 10, cy - 100);
    g.fillStyle = '#0f172a'; g.fillRect(cx - 260, cy - 45, 110, 90); for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(147,197,253,.5)'; g.beginPath(); g.ellipse(cx - 240 + i * 26, cy, 5, 38 - i * 3, 0, 0, TAU); g.fill(); } g.fillStyle = '#94a3b8'; g.fillText('objetiva', cx - 240, cy + 60);
    const ang = Math.PI / 4 * (1 - sobe), mx = cx - 40; g.strokeStyle = '#e5e7eb'; g.lineWidth = 4; g.beginPath(); g.moveTo(mx - Math.cos(ang) * 40, cy + Math.sin(ang) * 40); g.lineTo(mx + Math.cos(ang) * 40, cy - Math.sin(ang) * 40); g.stroke(); g.fillStyle = '#e5e7eb'; g.fillText('espelho', mx - 20, cy + 55);
    const ccort = cx + 60; g.fillStyle = '#111'; const ab = st.disparo && fase > 0.35 && fase < 0.75; g.fillRect(ccort, cy - 45, 8, ab ? 0 : 90); g.fillStyle = '#a78bfa'; g.fillRect(ccort + 12, cy - 45, 6, 90); g.fillStyle = '#94a3b8'; g.fillText('obturador', ccort - 20, cy + 62); g.fillText(st.digital ? 'sensor' : 'filme', ccort + 8, cy - 52);
    g.strokeStyle = '#fde68a'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx - 270, cy); g.lineTo(mx, cy); if (sobe < 0.5) { g.lineTo(mx, cy - 60); g.lineTo(cx + 20, cy - 110); g.lineTo(cx + 120, cy - 110); } else g.lineTo(ccort + 12, cy); g.stroke();
    g.fillStyle = '#e2e8f0'; g.font = '12px system-ui'; g.fillText(sobe < 0.5 ? 'Luz → espelho → tela de focagem → pentaprisma → olho (o que você vê é o que sai na foto)' : 'Espelho levantado: a cortina abre e a luz vai ao ' + (st.digital ? 'sensor' : 'filme'), 20, 24);
    if (st.disparo && fase >= 1) st.disparo = false;
  }
  function desenharSensor(g, W, H, st) {
    g.fillStyle = '#020617'; g.fillRect(0, 0, W, H);
    if (st.digital) {
      const n = 8, s = Math.min(W * 0.5, H * 0.75) / n, x0 = 30, y0 = (H - n * s) / 2;
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const k = i % 2 === j % 2 ? 'G' : i % 2 ? 'R' : 'B', luz = 0.5 + 0.5 * Math.sin(st.t * 1.2 + i * 0.6 + j * 0.4), cor = { R: [255, 60, 60], G: [60, 220, 90], B: [70, 110, 255] }[k]; g.fillStyle = 'rgba(' + cor.join(',') + ',' + (0.25 + 0.75 * luz) + ')'; g.fillRect(x0 + i * s, y0 + j * s, s - 2, s - 2); if (s > 24) { g.fillStyle = '#0f172a'; g.font = '10px system-ui'; g.fillText(k, x0 + i * s + 4, y0 + j * s + 12); } }
      g.fillStyle = '#e2e8f0'; g.font = '12px system-ui'; quebra(g, 'Mosaico de Bayer: cada fotodiodo só vê UMA cor (verde em cantos opostos de cada 2 × 2, porque o olho tira o brilho principalmente do verde). As cores que faltam em cada pixel são interpoladas dos vizinhos. CCD: um amplificador para todos; CMOS: um por pixel (gasta menos).', W * 0.58, H * 0.2, W * 0.38, 16);
    } else {
      const x0 = 30, y0 = H * 0.2, w = W * 0.5, h = H * 0.55; g.fillStyle = '#4a2a12'; g.fillRect(x0, y0, w, h); for (let i = 0; i < 1600; i++) { const x = x0 + Math.random() * w, y = y0 + Math.random() * h, lit = Math.sin((x - x0) / w * 6 + st.t) > 0.2; g.fillStyle = lit ? 'rgba(15,10,5,.9)' : 'rgba(230,200,150,.25)'; g.fillRect(x, y, 2, 2); }
      g.fillStyle = '#e2e8f0'; g.font = '12px system-ui'; quebra(g, 'Filme: cristais de haleto de prata numa gelatina. A luz cria a imagem LATENTE; o revelador transforma os cristais atingidos em prata metálica (preta) — o NEGATIVO. Filme colorido: três camadas (azul, verde, vermelho).', W * 0.58, H * 0.2, W * 0.38, 16);
    }
  }
  function desenharFlash(g, W, H, st) {
    g.fillStyle = '#020617'; g.fillRect(0, 0, W, H);
    const V = st.V, C = st.C * 1e-6, E = 0.5 * C * V * V;
    /* circuito */
    const y = H * 0.32, bx = 40; g.strokeStyle = '#64748b'; g.lineWidth = 2; g.beginPath(); g.moveTo(bx, y); g.lineTo(W - 40, y); g.moveTo(bx, y + 90); g.lineTo(W - 40, y + 90); g.stroke();
    const bloco = (x, txt, cor) => { g.fillStyle = '#0f172a'; g.strokeStyle = cor; g.lineWidth = 2; g.fillRect(x - 44, y - 10, 88, 110); g.strokeRect(x - 44, y - 10, 88, 110); g.fillStyle = cor; g.font = 'bold 11px system-ui'; g.textAlign = 'center'; txt.split('\n').forEach((l, i) => g.fillText(l, x, y + 30 + i * 14)); g.textAlign = 'left'; };
    bloco(W * 0.1, 'PILHAS\n3 V', '#facc15'); bloco(W * 0.28, 'OSCILADOR +\nTRANSFORMADOR\n(o chiado)', '#38bdf8'); bloco(W * 0.46, 'DIODO\n(só um\nsentido)', '#a78bfa'); bloco(W * 0.64, 'CAPACITOR\n' + Math.round(st.C) + ' µF', '#4ade80'); bloco(W * 0.84, 'TUBO DE\nXENÔNIO', '#f8fafc');
    const pronto = st.v >= V * 0.9; g.fillStyle = pronto ? '#ef4444' : '#450a0a'; g.beginPath(); g.arc(W * 0.64, y + 120, 6, 0, TAU); g.fill(); g.fillStyle = '#94a3b8'; g.font = '11px system-ui'; g.fillText('luz de "pronto"', W * 0.64 + 10, y + 124);
    if (st.flashT > 0) { g.fillStyle = 'rgba(255,255,255,' + st.flashT + ')'; g.beginPath(); g.arc(W * 0.84, y + 40, 60 * st.flashT + 10, 0, TAU); g.fill(); }
    /* curva de carga V(t) = V(1 − e^(−t/τ)) */
    const gx = 50, gy = H * 0.72, gw = W - 100, gh = H * 0.22; g.strokeStyle = '#334155'; g.strokeRect(gx, gy, gw, gh);
    g.strokeStyle = '#4ade80'; g.lineWidth = 2; g.beginPath(); (st.hist || []).forEach((v, i) => { const x = gx + i / 300 * gw, yy = gy + gh - v / 350 * gh; if (i) g.lineTo(x, yy); else g.moveTo(x, yy); }); g.stroke();
    g.fillStyle = '#e2e8f0'; g.font = '12px system-ui'; g.fillText('tensão no capacitor: ' + Math.round(st.v) + ' V   ·   energia guardada E = ½·C·V² = ' + f1(0.5 * C * st.v * st.v, 1) + ' J (cheio: ' + f1(E, 1) + ' J)', gx, gy - 8);
  }
  function desenharPilhas(g, W, H, st) {
    g.fillStyle = '#020617'; g.fillRect(0, 0, W, H);
    const y = H * 0.45, x0 = W * 0.15, L = W * 0.25, r = 26;
    for (let i = 0; i < 2; i++) { const yy = y + (i ? 70 : 0), inv = i === 1; g.fillStyle = '#c62828'; g.fillRect(x0, yy - r, L, 2 * r); g.fillStyle = '#e5e7eb'; g.fillRect(inv ? x0 - 8 : x0 + L, yy - 7, 8, 14); g.fillStyle = '#fff'; g.font = 'bold 14px system-ui'; g.fillText(inv ? '−   AA   +' : '+   AA   −', x0 + 30, yy + 5);
      g.strokeStyle = '#cbd5e1'; g.lineWidth = 2; g.beginPath(); const mx = inv ? x0 + L + 4 : x0 - 30; for (let k = 0; k <= 30; k++) { const xx = mx + k, yy2 = yy + Math.sin(k * 1.2) * 12; if (k) g.lineTo(xx, yy2); else g.moveTo(xx, yy2); } g.stroke();
      g.fillStyle = '#d4af37'; g.fillRect(inv ? x0 - 14 : x0 + L + 8, yy - 14, 4, 28); }
    g.strokeStyle = '#38bdf8'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0 + L + 12, y); g.lineTo(x0 + L + 40, y); g.lineTo(x0 + L + 40, y + 70); g.lineTo(x0 + L + 34, y + 70); g.stroke();
    g.fillStyle = '#e2e8f0'; g.font = '12px system-ui'; quebra(g, 'Compartimento de pilhas: a MOLA (helicoidal) encosta no polo negativo (o fundo chato) e empurra a pilha contra a LÂMINA do positivo (o "botãozinho"). As pilhas ficam invertidas uma em relação à outra e uma lâmina de ligação as põe em SÉRIE: 1,5 V + 1,5 V = 3 V. A tampa (com trava) fecha o circuito. Câmeras digitais usam bateria de lítio (3,7 V por célula) com contatos chatos e um terminal de temperatura; a instantânea leva a pilha chata DENTRO do cartucho de filme.', W * 0.58, H * 0.2, W * 0.38, 16);
  }
  function abrirEstudo(obj) {
    if (!window.EstudoLab357) { toast('Modo estudo indisponível.'); return; }
    const mid = obj ? OD().modeloDe(obj) : 'slr35', C = CAM[mid] || CAM.slr35, digital = C.ano >= 2000;
    EstudoLab357.abrir({
      titulo: 'Câmera fotográfica — ' + C.rot.split(' — ')[0], icone: '📷',
      st: { sel: HIST.findIndex((h) => h.ano >= C.ano - 2) < 0 ? 0 : HIST.findIndex((h) => h.ano >= C.ano - 2), f: 0.05, dobj: 0.4, dsens: 0.0571, N: 11, tExp: 1 / 250, iso: 100, evCena: 15, digital, disparo: false, t0: 0, V: 330, C: 120, v: 0, hist: [], flashT: 0 },
      abas: [
        { k: 'hist', rot: '📜 História', desenhar: (g, W, H, st) => desenharHist(g, W, H, st), entrar: (st) => { setTimeout(() => { const cv = document.querySelector('.eL357 .palco canvas'); if (cv && !cv._c363) { cv._c363 = true; cv.addEventListener('click', (e) => { const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, h = (st._hits || []).find((a) => x >= a[0] && x <= a[2] && y >= a[1] && y <= a[3]); if (h) { st.sel = h[4]; const t = document.querySelector('.eL357 .txt'); if (t) t.innerHTML = textoHist(st); } }); } }, 50); }, texto: textoHist },
        { k: 'lente', rot: '🔭 Câmara escura e lente', ctl: [{ k: 'f', rot: 'Distância focal', tipo: 'range', min: 0.02, max: 0.15, step: 0.005, fmt: (v) => Math.round(v * 1000) + ' mm' }, { k: 'dobj', rot: 'Objeto a', tipo: 'range', min: 0.16, max: 1.2, step: 0.01, fmt: (v) => f1(v, 2) + ' m' }, { k: 'dsens', rot: 'Filme/sensor a', tipo: 'range', min: 0.02, max: 0.3, step: 0.001, fmt: (v) => Math.round(v * 1000) + ' mm' }, { k: 'N', rot: 'f/', tipo: 'range', min: 1.4, max: 22, step: 0.1, fmt: (v) => f1(v, 1) }], desenhar: desenharLente,
          texto: (st) => '<h4>A imagem na câmara escura</h4><p>A luz de cada ponto do objeto passa pela lente e converge num ponto atrás dela: a imagem fica <b>invertida</b>. A distância da imagem segue a <b>equação das lentes</b>: 1/f = 1/d<sub>objeto</sub> + 1/d<sub>imagem</sub>.</p><p>Agora: f = ' + Math.round(st.f * 1000) + ' mm, objeto a ' + f1(st.dobj, 2) + ' m → a imagem nítida se forma a <b>' + (st._di > 0 ? Math.round(st._di * 1000) + ' mm' : '—') + '</b>. Focar = mover a lente (ou o filme) até coincidir com essa distância. Fora dela cada ponto vira um <b>círculo de confusão</b>, menor quanto mais fechado o diafragma (f/ maior).</p>' },
        { k: 'expo', rot: '☀️ Exposição', ctl: [{ k: 'N', rot: 'Abertura f/', tipo: 'range', min: 1.4, max: 22, step: 0.1, fmt: (v) => f1(v, 1) }, { k: 'tExp', rot: 'Velocidade', tipo: 'select', ops: [[1 / 1000, '1/1000 s'], [1 / 250, '1/250 s'], [1 / 125, '1/125 s'], [1 / 30, '1/30 s'], [1 / 8, '1/8 s'], [0.5, '1/2 s']] }, { k: 'iso', rot: 'ISO', tipo: 'select', ops: [[100, '100'], [200, '200'], [400, '400'], [800, '800'], [3200, '3200']] }, { k: 'evCena', rot: 'Luz da cena', tipo: 'select', ops: [[16, 'sol forte na areia/neve'], [15, 'dia ensolarado'], [12, 'nublado/sombra'], [8, 'interior claro'], [5, 'rua à noite']] }], desenhar: (g, W, H, st) => desenharExpo(g, W, H, st),
          texto: (st) => '<h4>Os três controles</h4><p><b>Diafragma</b> (f/): lâminas que abrem ou fecham o furo. Cada "ponto" (f/4 → f/5,6) deixa passar metade da luz. Mais fechado = mais coisas nítidas (<b>profundidade de campo</b> maior).</p><p><b>Velocidade do obturador</b>: quanto tempo a luz entra. Lenta = o que se mexe sai <b>tremido</b>.</p><p><b>ISO</b>: sensibilidade do filme/sensor; alto = mais granulação/ruído.</p><p>Hoje: f/' + f1(st.N, 1) + ', ' + (st.tExp >= 0.1 ? f1(st.tExp, 2) : '1/' + Math.round(1 / st.tExp)) + ' s, ISO ' + st.iso + '.</p>' },
        { k: 'reflex', rot: '🪞 Espelho e obturador', ctl: [{ tipo: 'botao', rot: '📸 Disparar', acao: (st) => { st.disparo = true; st.t0 = st.t; } }, { k: 'digital', rot: 'digital', tipo: 'check' }], desenhar: (g, W, H, st) => desenharReflex(g, W, H, st),
          texto: () => '<h4>Reflex de uma objetiva</h4><p>O espelho a 45° desvia a luz para a <b>tela de focagem</b>; o <b>pentaprisma</b> a endireita e a leva ao olho. No disparo: o espelho sobe, a 1ª cortina do obturador de plano focal corre, a luz expõe o filme/sensor, a 2ª cortina fecha e o espelho desce. Na <b>mirrorless</b> não há espelho: o sensor fica sempre exposto e a imagem vai para um visor eletrônico.</p>' },
        { k: 'sensor', rot: '🎞️ Filme × sensor', ctl: [{ k: 'digital', rot: 'sensor digital', tipo: 'check' }], desenhar: (g, W, H, st) => desenharSensor(g, W, H, st), texto: () => '<h4>Onde a imagem é gravada</h4><p>Filme (químico) ou sensor (fotodiodos que convertem fótons em carga elétrica; a placa eletrônica lê, converte em números e grava no cartão).</p>' },
        { k: 'flash', rot: '⚡ Flash e capacitor', ctl: [{ k: 'C', rot: 'Capacitor', tipo: 'range', min: 47, max: 330, step: 1, fmt: (v) => Math.round(v) + ' µF' }, { k: 'V', rot: 'Tensão final', tipo: 'range', min: 200, max: 350, step: 5, fmt: (v) => Math.round(v) + ' V' }, { tipo: 'botao', rot: '⚡ Disparar o flash', acao: (st) => { if (st.v >= st.V * 0.9) { st.flashT = 1; st.v = 0; } } }],
          desenhar: (g, W, H, st, dt) => { const tau = st.C / 120 * 1.2; st.v += (st.V - st.v) * (1 - Math.exp(-(dt || 0.016) / tau)); st.flashT = Math.max(0, st.flashT - (dt || 0.016) * 6); st.hist.push(st.v); if (st.hist.length > 300) st.hist.shift(); desenharFlash(g, W, H, st); },
          texto: () => '<h4>Por que o flash precisa de um capacitor</h4><p>As pilhas dão só 3 V e pouca corrente. O <b>oscilador</b> liga e desliga a corrente num transformador muitas vezes por segundo (é o <b>chiado</b> que se ouve), elevando a tensão; o <b>diodo</b> a torna contínua e ela carrega um <b>capacitor</b> grande até ~300 V. No disparo, a <b>bobina de disparo</b> eleva um pulso a 1 000–4 000 V numa plaquinha encostada no tubo: o <b>xenônio</b> ioniza, vira condutor e o capacitor se descarrega nele num clarão de milésimos de segundo, sincronizado com o obturador. A luz de "pronto" acende quando a carga basta.</p>' },
        { k: 'pilhas', rot: '🔋 Pilhas e contatos', desenhar: (g, W, H, st) => desenharPilhas(g, W, H, st), texto: () => '<h4>Compartimento e contatos</h4><p>No 3D, a <b>tampa</b> das pilhas abre com E (mire nela). Marque <b>Ver por dentro</b> para ver mola, lâmina, capacitor, placa e sensor.</p>' },
      ],
      roteiro: [
        { aba: 'hist', txt: 'A ideia de fixar a imagem da câmara escura levou 30 anos de tentativas até o daguerreótipo.', st: { sel: 0 } },
        { aba: 'lente', txt: 'A lente forma uma imagem invertida; focar é pôr o filme na distância certa.' },
        { aba: 'expo', txt: 'Abertura, velocidade e ISO controlam quanta luz chega e como fica a foto.' },
        { aba: 'reflex', txt: 'Na reflex, o espelho mostra a cena e sobe na hora do disparo.' },
        { aba: 'sensor', txt: 'O filme grava com prata; o sensor, com fotodiodos e o mosaico de Bayer.', st: { digital: true } },
        { aba: 'flash', txt: 'O flash guarda energia num capacitor de ~300 V e a solta no tubo de xenônio.' },
      ],
    }, { aba: 'hist' });
  }
  function textoHist(st) { const h = HIST[st.sel || 0]; return '<h4>' + h.ano + ' — ' + h.t + '</h4><p><b>Ideia:</b> ' + h.i + '</p><p><b>Problema:</b> ' + h.p + '</p><p><b>Solução:</b> ' + h.s + '</p><p style="opacity:.75">Os 12 modelos do objeto seguem esta linha do tempo: câmara escura → daguerreótipo → fole → caixão de rolo → 35 mm → TLR → SLR → instantânea → compacta com flash → digital → DSLR → mirrorless.</p>'; }

  /* ═════════════ registro ═════════════ */
  function registrar() {
    const R = window.CatalogoCasa; if (!OD() || !OD().REG || !R || !R.reg || !window.Interacao || !Interacao.registrar) return false;
    if (OD().REG['camera-foto-363']) return true;
    const modelos = {}; Object.keys(CAM).forEach((k) => { const C = CAM[k]; modelos[k] = { rotulo: C.rot, w: C.w, d: C.d, h: C.h, build: camera }; });
    R.reg('camera-foto-363', { rotulo: 'Câmera fotográfica (da câmara escura à mirrorless) — peças internas e modo estudo', icone: '📷', cat: 'eletronica', mao: true, padrao: 'slr35', semProto353: true, modelos,
      painelExtra: (obj) => { const C = CAM[OD().modeloDe(obj)] || CAM.slr35; return '<div class="map-panel-section cam363"><label class="map-panel-field" style="display:flex;gap:6px;align-items:center;flex-direction:row"><input type="checkbox" class="cam363-dentro"' + (obj.porDentro363 ? ' checked' : '') + '> Ver por dentro (carcaça transparente)</label>' + (TEM_FLASH[C.fam] ? '<label class="map-panel-field" style="display:flex;gap:6px;align-items:center;flex-direction:row"><input type="checkbox" class="cam363-flash"' + (obj.flash363 !== false ? ' checked' : '') + '> Flash ligado</label>' : '') + '<div style="font-size:11px;opacity:.8">Poses: ' + (+obj.fotos363 || 0) + (C.poses < 999 ? ' de ' + C.poses : '') + '</div><button type="button" class="btn secondary sm cam363-foto" style="width:100%">📸 Fotografar (E)</button>' + (C.poses < 999 ? '<button type="button" class="btn secondary sm cam363-filme" style="width:100%;margin-top:4px">🎞 Trocar o filme/chapa</button>' : '') + '<button type="button" class="btn secondary sm cam363-estudo" style="width:100%;margin-top:4px">🔬 Modo estudo</button></div>'; },
      wireExtra: (panel, obj, ctx, salvar) => { const q = (s) => panel.querySelector(s); const d = q('.cam363-dentro'), fl = q('.cam363-flash'); if (d) d.addEventListener('change', () => salvar({ porDentro363: d.checked })); if (fl) fl.addEventListener('change', () => salvar({ flash363: fl.checked })); const b = q('.cam363-foto'); if (b) b.addEventListener('click', () => fotografar(obj)); const t = q('.cam363-filme'); if (t) t.addEventListener('click', () => { salvar({ fotos363: 0 }); toast('🎞 Filme novo carregado.'); }); const e = q('.cam363-estudo'); if (e) e.addEventListener('click', () => abrirEstudo(obj)); } });
    Interacao.registrar({ id: 'camera363', prioridade: 15, alvo(m) { const o = m && m.obj; if (!o || o.tipo !== 'camera-foto-363' || m.movel) return null; return { rotulo: 'fotografar', executar: () => fotografar(o) }; } });
    if (window.EstudoLab357 && EstudoLab357.registrar) EstudoLab357.registrar('camera-foto-363', 'Câmera fotográfica: história, lente, exposição, reflex, sensor, flash e pilhas', () => abrirEstudo(null));
    return true;
  }
  (function tentar(n) { let ok = false; try { ok = registrar(); } catch (e) { console.warn('[Cameras363H]', e); } if (!ok && n < 80) setTimeout(() => tentar(n + 1), 400); })(0);
  window.Cameras363H = { CAM, HIST, fotografar, abrirEstudo };
})();
