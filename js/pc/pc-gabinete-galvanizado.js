/* =====================================================================================================================
 * js/pc/pc-gabinete-galvanizado.js — [296ª rodada, 27/10/2026] MINITORRE DE LABORATÓRIO (chassi galvanizado, frente preta brilhante) e
 * DETALHES DE CHAPA PARA TODOS OS GABINETES (window.PCGabGalv), chamados pelo construirDesktop de js/pc/pc-3d.js.
 *
 * Pedido (verbatim): "Há fotos do gabinete aberto e sem o painel da frente. Para poder detalhar os PCs deste modelo e similares. Os demais
 * gabinetes devem seguir este nível de detalhamento. Analise as fotos para colocar mais detalhes ao chassi do gabinete, partes de alumínio,
 * recortes, furos, dobras etc. O painel deve ter mais detalhes, recortes, furos, dobras, formas, curvas. Os conectores e os encaixes devem ser
 * detalhados."
 *
 * O que as fotos mostram (pasta "fotos") e como entrou aqui:
 *   • FRENTE (painel de plástico preto brilhante, 22 mm de espessura, laterais arredondadas): moldura externa com uma borda saliente em volta;
 *     2 tampas de baia de 5,25" em cima (cada uma com o friso do meio); logo abaixo, um rebaixo com 2 USB; a FAIXA PRATA atravessando a
 *     frente, com o POWER (redondo, ⏻) numa ponta, o RESET na outra e o rasgo do LED no meio; abaixo, o rebaixo da etiqueta de patrimônio;
 *     embaixo, a faixa de furos de ventilação (tomada de ar da ventoinha da frente).
 *   • CHASSI (aço galvanizado, por dentro): parede da frente com as aberturas das baias e a GRADE DE ARCOS concêntricos da ventoinha de
 *     80/92 mm embaixo; gaiola de baias com as chapas laterais de abas e rasgos (5,25") e furos redondos (3,5"); trilhos de cima com os
 *     rasgos em "buraco de fechadura" (onde a tampa de cima encaixa); suporte da fonte em cima; fundo com os 4 pés prensados e o rebaixo
 *     retangular; tampas laterais com as bordas dobradas (trilhos enrolados em cima e embaixo, abas de encaixe e o rebaixo meia-lua de puxar).
 *   • TRASEIRA: parafusos 6-32 de cabeça sextavada com arruela e fenda Phillips (fonte, tampas de slot, tampa lateral); tampas de slot com
 *     o vazado "+ − +"; o espelho do I/O com os recortes de cada porta, as molas (dedos) de aterramento nas USB/rede e a borda dobrada.
 * Os itens de chapa (parafusos, tampas, fundo, espelho recortado) valem para TODOS os gabinetes; a frente e o interior, para este modelo.
 * Marcas: nenhuma (o modelo do catálogo é genérico).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MM = 0.001;
  const _tx = {}, _mt = {};
  /** textura de canvas compartilhada (não é descartada com a cena) */
  function tex(T, chave, w, h, desenhar) {
    if (_tx[chave]) return _tx[chave]; const cv = document.createElement('canvas'); cv.width = w; cv.height = h; desenhar(cv.getContext('2d'), w, h);
    const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.userData = { compartilhado: true }; _tx[chave] = t; return t;
  }
  /** material compartilhado (Lambert/Phong) — marcado como compartilhado para o descarte da cena não destruí-lo */
  function mat(T, chave, criar) { if (_mt[chave] && _mt[chave]._T === T) return _mt[chave]; const m = criar(); m.userData.compartilhado = true; m._T = T; _mt[chave] = m; return m; }
  const brilhoPreto = (T) => mat(T, 'gv_brilho', () => new T.MeshPhongMaterial({ color: 0x272a30, specular: 0x9aa0aa, shininess: 80 }));
  const prata = (T) => mat(T, 'gv_prata', () => new T.MeshPhongMaterial({ color: 0xc9cdd3, specular: 0xffffff, shininess: 80 }));
  const galv = (T) => mat(T, 'gv_galv', () => new T.MeshLambertMaterial({ color: 0xaab0b6 }));
  const escuro = (T) => mat(T, 'gv_escuro', () => new T.MeshLambertMaterial({ color: 0x050506 }));
  const zinco = (T) => mat(T, 'gv_zinco', () => new T.MeshPhongMaterial({ color: 0xb9bec5, specular: 0xd9dde2, shininess: 60 }));
  /** junta geometrias (cada uma com a sua matriz) numa só — menos chamadas de desenho para peças repetidas (parafusos, abas, molas) */
  function juntar(T, itens) {
    const pos = [], nor = [], uv = [];
    itens.forEach(({ geo, m }) => {
      const g = (geo.index ? geo.toNonIndexed() : geo.clone()); g.applyMatrix4(m);
      const p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
      for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); if (n) nor.push(n.getX(i), n.getY(i), n.getZ(i)); else nor.push(0, 0, 1); if (u) uv.push(u.getX(i), u.getY(i)); else uv.push(0, 0); }
      g.dispose();
    });
    if (!pos.length) return null;
    const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); b.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    b.computeBoundingSphere(); return b;
  }
  /** retângulo de cantos arredondados (Shape) centrado na origem */
  function retArred(T, w, h, r, furo) {
    const s = furo ? new T.Path() : new T.Shape(), x0 = -w / 2, y0 = -h / 2; r = Math.min(r, w / 2, h / 2);
    s.moveTo(x0 + r, y0); s.lineTo(x0 + w - r, y0); s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r); s.lineTo(x0 + w, y0 + h - r); s.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h);
    s.lineTo(x0 + r, y0 + h); s.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0); return s;
  }

  // ─────────────────────────── PARAFUSO 6-32 (cabeça sextavada com arruela, fenda Phillips) ───────────────────────────
  /** acumula um parafuso com a cabeça virada para `n` ('-z' traseira, '-x'/'+x' laterais) em (x, y, z); `acc` = { met: [], fen: [] } */
  function parafuso(T, acc, x, y, z, n) {
    const m = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(n === '-z' ? -Math.PI / 2 : 0, 0, n === '-x' ? Math.PI / 2 : n === '+x' ? -Math.PI / 2 : n === '+z' ? 0 : 0);
    if (n === '+z') e.set(Math.PI / 2, 0, 0);
    q.setFromEuler(e);
    const em = (geo, dy, lista, extraRot) => { const qq = q.clone(); if (extraRot) qq.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), extraRot)); const off = new T.Vector3(0, dy, 0).applyQuaternion(q); m.compose(new T.Vector3(x + off.x, y + off.y, z + off.z), qq, new T.Vector3(1, 1, 1)); lista.push({ geo, m: m.clone() }); };
    em(new T.CylinderGeometry(4.6 * MM, 4.6 * MM, 0.7 * MM, 18), 0.35 * MM, acc.met);                 /* arruela incorporada (Ø 9,2 mm) */
    em(new T.CylinderGeometry(3.2 * MM, 3.2 * MM, 2.6 * MM, 6), 2.0 * MM, acc.met);                   /* cabeça sextavada (1/4") */
    em(new T.BoxGeometry(3.6 * MM, 0.25 * MM, 0.75 * MM), 3.35 * MM, acc.fen);                       /* fenda Phillips (cruz) */
    em(new T.BoxGeometry(0.75 * MM, 0.25 * MM, 3.6 * MM), 3.35 * MM, acc.fen);
  }
  function fecharParafusos(T, acc, add, parte) {
    const gm = juntar(T, acc.met), gf = juntar(T, acc.fen);
    if (gm) add(new T.Mesh(gm, zinco(T)), parte); if (gf) add(new T.Mesh(gf, escuro(T)), parte);
  }

  // ─────────────────────────── FRENTE (painel de plástico) ───────────────────────────
  function frente(X) {
    const { T, mk, add, caixa, pos, gab, lay, p } = X, { L, A, P } = lay, z = P / 2;
    /* corpo do painel: retângulo de cantos arredondados com bisel (laterais curvas), 22 mm de profundidade.
       [297ª] OCO: placa da frente de 2,5 mm (com a ABERTURA das baias onde há drive — antes o corpo era maciço e o DVD ficava dentro dele,
       brigando com as faces) + o anel das laterais; por dentro é vazio (a peça solta mostra as nervuras e as garras — PCGabPecas) */
    const bT = 0.004, prof = 0.016, espF = 0.0025, nB = gab.baias525 || 0;
    const contF = retArred(T, L - 2 * bT, A - 2 * bT, 0.01);
    for (let i = 0; i < nB; i++) if (p && (p.optico || [])[i]) { const yb = A - 0.014 - i * 0.043 - 0.0205 - A / 2; const h = new T.Path(), x0 = -0.0745, y0 = yb - 0.02125; h.moveTo(x0, y0); h.lineTo(x0, y0 + 0.0425); h.lineTo(x0 + 0.149, y0 + 0.0425); h.lineTo(x0 + 0.149, y0); h.closePath(); contF.holes.push(h); }   /* abertura da baia com drive */
    const placaF = new T.ExtrudeGeometry(contF, { depth: espF, bevelEnabled: true, bevelThickness: 0.003, bevelSize: bT, bevelSegments: 3, curveSegments: 6 });
    const mc = new T.Mesh(placaF, brilhoPreto(T)); mc.position.set(0, A / 2, z - espF - 0.003); add(mc, 'frente');
    const anelF = retArred(T, L - 2 * bT + 2 * bT, A - 2 * bT + 2 * bT, 0.012); anelF.holes.push(retArred(T, L - 0.005, A - 0.005, 0.01, true));
    const ma0 = new T.Mesh(new T.ExtrudeGeometry(anelF, { depth: prof + 0.003 - espF - 0.003, bevelEnabled: false, curveSegments: 6 }), brilhoPreto(T)); ma0.position.set(0, A / 2, z - prof - 0.003); add(ma0, 'frente');
    /* borda saliente em volta (moldura de 1,5 mm de altura, 4 mm de largura) */
    const anel = retArred(T, L - 0.022, A - 0.03, 0.009); anel.holes.push(retArred(T, L - 0.03, A - 0.038, 0.006, true));
    const ma = new T.Mesh(new T.ExtrudeGeometry(anel, { depth: 0.0015, bevelEnabled: false, curveSegments: 6 }), brilhoPreto(T)); ma.position.set(0, A / 2, z); add(ma, 'frente');
    /* tampas de 5,25" (sem drive na baia): placa brilhante com o friso do meio e a fresta em volta */
    for (let i = 0; i < (gab.baias525 || 0); i++) {
      if (p && (p.optico || [])[i]) continue;
      const y = A - 0.014 - i * 0.043 - 0.0205;
      add(pos(caixa(T, mk, L - 0.044, 0.04, 0.0012, 0x000000), 0, y, z + 0.0004), 'frente');                                            /* fresta */
      const tp = new T.Mesh(new T.BoxGeometry(L - 0.047, 0.037, 0.0025), brilhoPreto(T)); tp.position.set(0, y, z + 0.0015); add(tp, 'frente');
      add(pos(caixa(T, mk, 0.0009, 0.034, 0.0008, 0x3a3e46), -0.006, y, z + 0.0029), 'frente');                                           /* friso vertical */
    }
    /* rebaixo das USB (as portas em si vêm do pc-3d, nas posições do catálogo) */
    const fr = gab.frontal || {}, yU = lay.yFrente, xs = fr.xUsb || [0.04, 0.054], xU = (Math.min(...xs) + Math.max(...xs)) / 2, wU = Math.max(...xs) - Math.min(...xs) + 0.02;
    const reb = new T.Mesh(new T.ExtrudeGeometry(retArred(T, wU, 0.014, 0.003), { depth: 0.0008, bevelEnabled: false }), mat(T, 'gv_reb', () => new T.MeshLambertMaterial({ color: 0x050506 }))); reb.position.set(xU, yU, z + 0.0002); add(reb, 'frente');
    /* faixa prata com POWER (ponta esquerda), RESET (ponta direita) e o rasgo do LED no meio */
    const ySt = gab.powerPos ? A * gab.powerPos[1] : yU - 0.03, wSt = L - 0.036;
    const st = new T.Mesh(new T.ExtrudeGeometry(retArred(T, wSt, 0.018, 0.009), { depth: 0.0018, bevelEnabled: true, bevelThickness: 0.0006, bevelSize: 0.0006, bevelSegments: 2 }), prata(T)); st.position.set(0, ySt, z + 0.0002); add(st, 'frente');
    add(pos(caixa(T, mk, wSt * 0.5, 0.0034, 0.0008, 0x16181c), 0, ySt, z + 0.0028), 'frente');
    const led = new T.Mesh(new T.BoxGeometry(wSt * 0.48, 0.0018, 0.0008), new T.MeshLambertMaterial({ color: 0x1e293b, emissive: 0x000000 })); led.position.set(0, ySt, z + 0.0031); led.userData.pcLed = 'power'; add(led, 'frente');
    const rt = tex(T, 'gv_faixa_txt', 512, 40, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#3f4349'; c.font = 'bold 22px Arial'; c.textBaseline = 'middle'; c.fillText('POWER', 52, h / 2); c.textAlign = 'right'; c.fillText('RESET', w - 52, h / 2); });
    const ptx = new T.Mesh(new T.PlaneGeometry(wSt * 0.98, 0.0045), new T.MeshBasicMaterial({ map: rt, transparent: true, depthWrite: false })); ptx.position.set(0, ySt - 0.0058, z + 0.0027); add(ptx, 'frente');
    const xR = wSt / 2 - 0.009, rs = new T.Mesh(new T.CylinderGeometry(0.0042, 0.0042, 0.0025, 20), prata(T)); rs.rotation.x = Math.PI / 2; rs.position.set(xR, ySt, z + 0.0032); add(rs, 'reset');
    add(pos(new T.Mesh(new T.TorusGeometry(0.0047, 0.0005, 6, 20), escuro(T)), xR, ySt, z + 0.0026), 'reset');
    /* etiqueta de patrimônio no rebaixo (genérica) */
    const yE = ySt - 0.045;
    add(pos(caixa(T, mk, 0.064, 0.036, 0.0008, 0x0c0d10), 0, yE, z + 0.0002), 'frente');
    const et = tex(T, 'gv_etiqueta', 256, 144, (c, w, h) => { c.fillStyle = '#f4f4f0'; c.fillRect(0, 0, w, h); c.fillStyle = '#1d4ed8'; c.font = 'bold italic 26px Arial'; c.fillText('Laboratório', 14, 34); c.fillStyle = '#334155'; c.font = '16px Arial'; ['Sala:', 'Usuário:', 'Senha:'].forEach((t, i) => { c.fillText(t, 14, 66 + i * 26); c.fillRect(90, 70 + i * 26, w - 110, 1); }); });
    const pe = new T.Mesh(new T.PlaneGeometry(0.056, 0.03), new T.MeshLambertMaterial({ map: et })); pe.position.set(0, yE, z + 0.0007); add(pe, 'frente');
    /* tomada de ar: faixa de furos embaixo (os furos deixam ver a grade de arcos da parede do chassi atrás) */
    const tf = tex(T, 'gv_furos_frente', 512, 96, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#000'; for (let j = 0; j < 4; j++) for (let i = 0; i < 38; i++) { const x = 18 + i * 12.8 + (j % 2) * 6.4, y = 18 + j * 20; if (x > w - 14) continue; c.beginPath(); c.arc(x, y, 4.2, 0, 7); c.fill(); } });
    const pf = new T.Mesh(new T.PlaneGeometry(L - 0.05, 0.016), new T.MeshBasicMaterial({ map: tf, transparent: true, depthWrite: false, color: 0x000000 })); pf.position.set(0, 0.026, z + 0.0016); add(pf, 'frente');
  }

  // ─────────────────────────── INTERIOR (chassi galvanizado) ───────────────────────────
  function interior(X) {
    const { T, mk, add, caixa, pos, gab, lay, p, d, tubo } = X, { L, A, P } = lay, zP = P / 2 - 0.024;
    const furado = (chave, w, h, desenhar) => new T.MeshLambertMaterial({ map: tex(T, chave, Math.round(w * 2000), Math.round(h * 2000), desenhar), alphaTest: 0.5, side: T.DoubleSide });
    /* parede da frente: aberturas das baias (vazadas), grade de arcos da ventoinha embaixo, furos de fixação e as abas dobradas */
    const nB = gab.baias525 || 0, yB0 = A - 0.014 - nB * 0.043;
    const mF = furado('gv_parede_frente_' + nB + '_' + Math.round(A * 1000), L - 0.008, A - 0.008, (c, w, h) => {
      const k = w / (L - 0.008); c.fillStyle = '#aab0b6'; c.fillRect(0, 0, w, h);
      const fura = (x, y, ww, hh) => c.clearRect(x * k, y * k, ww * k, hh * k);
      const yTop = (A - 0.008) - (A - 0.004 - 0.014);   /* topo das baias, medido de cima */
      fura(0.016, yTop, L - 0.04, nB * 0.043);                                                                  /* vão das baias de 5,25" */
      fura(0.03, yTop + nB * 0.043 + 0.012, L - 0.068, 0.026);                                                  /* baia externa de 3,5" (sem uso) */
      c.globalCompositeOperation = 'destination-out'; const cx = (L - 0.008) / 2 * k, cy = (A - 0.008 - 0.07) * k;
      for (let r = 0.012; r < 0.043; r += 0.0075) { c.lineWidth = 0.0042 * k; c.beginPath(); for (let a0 = 0; a0 < 4; a0++) { c.arc(cx, cy, r * k, a0 * Math.PI / 2 + 0.22, (a0 + 1) * Math.PI / 2 - 0.22); c.moveTo(cx + r * k * Math.cos((a0 + 1) * Math.PI / 2 + 0.22), cy + r * k * Math.sin((a0 + 1) * Math.PI / 2 + 0.22)); } c.stroke(); }   /* arcos com 4 nervuras */
      c.beginPath(); c.arc(cx, cy, 0.006 * k, 0, 7); c.fill();
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => { c.beginPath(); c.arc(cx + a * 0.0412 * k, cy + b * 0.0412 * k, 0.0022 * k, 0, 7); c.fill(); });   /* fixação da ventoinha de 92 mm */
      for (let y = 0.03; y < A - 0.06; y += 0.03) [0.006, L - 0.014].forEach((x) => { c.beginPath(); c.arc(x * k, y * k, 0.0016 * k, 0, 7); c.fill(); });   /* furos das travas do painel */
      c.globalCompositeOperation = 'source-over'; c.strokeStyle = 'rgba(0,0,0,.18)'; c.lineWidth = 3; c.strokeRect(4, 4, w - 8, h - 8);
    });
    const pf = new T.Mesh(new T.PlaneGeometry(L - 0.008, A - 0.008), mF); pf.position.set(0, A / 2, zP); add(pf, 'carcaca');
    [-1, 1].forEach((s) => add(pos(caixa(T, mk, 0.0008, A - 0.01, 0.012, 0xa4aab0), s * (L / 2 - 0.0045), A / 2, zP - 0.006), 'carcaca'));   /* abas dobradas da parede da frente */
    /* gaiola de baias: chapas laterais (abas de apoio e rasgos nas de 5,25"; furos redondos nas de 3,5") e prateleiras */
    const nS = (gab.baias25 || 0) + (gab.baias35 || 0), yG0 = yB0 - 0.024, yBase = yG0 - Math.max(0, nS - 1) * 0.03 - 0.022, hC = A - 0.008 - yBase, profC = 0.17, zc = zP - 0.004 - profC / 2;
    const mG = furado('gv_gaiola_' + nB + '_' + nS, profC, hC, (c, w, h) => {
      const k = w / profC; c.fillStyle = '#aab0b6'; c.fillRect(0, 0, w, h); c.globalCompositeOperation = 'destination-out';
      const rasgo = (x, y, ww, hh) => { c.beginPath(); if (c.roundRect) c.roundRect(x * k, y * k, ww * k, hh * k, hh * k / 2); else c.rect(x * k, y * k, ww * k, hh * k); c.fill(); };
      for (let i = 0; i < nB; i++) { const y = 0.006 + i * 0.043; rasgo(0.02, y + 0.012, 0.05, 0.007); rasgo(0.095, y + 0.012, 0.05, 0.007); c.beginPath(); c.arc(0.08 * k, (y + 0.03) * k, 0.0032 * k, 0, 7); c.fill(); }
      const y35 = nB * 0.043 + 0.012; for (let j = 0; j < 7; j++) for (let i = 0; i < 9; i++) { if ((i + j) % 4 === 3) continue; c.beginPath(); c.arc((0.014 + i * 0.018) * k, (y35 + 0.01 + j * 0.016) * k, 0.0042 * k, 0, 7); c.fill(); }
      c.globalCompositeOperation = 'source-over'; c.fillStyle = 'rgba(0,0,0,.16)'; for (let i = 0; i <= nB; i++) c.fillRect(0, (0.004 + i * 0.043) * k, w, 3);
    });
    /* [299ª] "Há z-fighting na lateral do driver de CD/DVD": o corpo do drive (146 mm, centrado em x = −2 mm) ia de −75 a +71 mm e a chapa
       esquerda da gaiola estava EXATAMENTE em −75 mm (mesmo plano). A gaiola agora é simétrica ao drive com 1,5 mm de folga de cada lado
       (baia de 5,25" = 149 mm por dentro): chapas em −76,5 e +72,5 mm. */
    const XG299 = [-0.0765, 0.0725];
    XG299.forEach((x) => { const m = new T.Mesh(new T.PlaneGeometry(profC, hC), mG); m.rotation.y = Math.PI / 2; m.position.set(x, yBase + hC / 2, zc); add(m, 'carcaca'); });
    /* abas de apoio das baias de 5,25" (dobradas para dentro) e as prateleiras */
    const abas = { met: [], fen: [] };
    for (let i = 0; i < nB; i++) XG299.forEach((x) => [0.05, -0.04].forEach((dz) => { const m = new T.Matrix4().makeTranslation(x + (x < 0 ? 0.0025 : -0.0025), A - 0.014 - i * 0.043 - 0.0425, zc + dz); abas.met.push({ geo: new T.BoxGeometry(0.005, 0.0008, 0.012), m }); }));
    const ga = juntar(T, abas.met); if (ga) add(new T.Mesh(ga, galv(T)), 'carcaca');
    /* [299ª] "Detalhe mais os encaixes": a unidade de CD/DVD presa na gaiola por 2 parafusos M3 de cada lado (pelos rasgos da chapa, nos furos
       da lateral do drive: 20 mm e 60 mm atrás da frente do corpo) */
    { const accD = { met: [], fen: [] }, zO = P / 2 + 0.0004 - 0.085; let tem = false;
      for (let i = 0; i < nB; i++) { if (!(p && (p.optico || [])[i])) continue; tem = true; const yc = A - 0.014 - i * 0.043 - 0.0205 + 0.0058;   /* no rasgo, no furo de cima da lateral do drive */
        [0.02, -0.06].forEach((dz) => { parafuso(T, accD, XG299[0] - 0.0004, yc, zO + dz, '-x'); parafuso(T, accD, XG299[1] + 0.0004, yc, zO + dz, '+x'); }); }
      if (tem) fecharParafusos(T, accD, add, 'carcaca'); }
    add(pos(caixa(T, mk, 0.149, 0.0008, profC, 0xa4aab0), -0.002, yB0 - 0.003, zc), 'carcaca');   /* [299ª] prateleiras na largura nova da gaiola */
    add(pos(caixa(T, mk, 0.149, 0.0008, profC, 0xa4aab0), -0.002, yBase, zc), 'carcaca');
    /* trilhos de cima com os rasgos "buraco de fechadura" (encaixe da tampa de cima) */
    const mT = new T.MeshLambertMaterial({ map: tex(T, 'gv_fechadura', 1024, 48, (c, w, h) => { c.fillStyle = '#aab0b6'; c.fillRect(0, 0, w, h); c.fillStyle = '#0b0c0e'; for (let x = 40; x < w - 40; x += 120) { c.beginPath(); c.arc(x, h / 2, 9, 0, 7); c.fill(); c.fillRect(x, h / 2 - 4, 34, 8); } c.fillStyle = 'rgba(255,255,255,.25)'; c.fillRect(0, 2, w, 2); }) });
    [-1, 1].forEach((s) => { const m = new T.Mesh(new T.PlaneGeometry(P - 0.05, 0.012), mT); m.rotation.y = -s * Math.PI / 2; m.position.set(s * (L / 2 - 0.0046), A - 0.012, 0); add(m, 'carcaca'); add(pos(caixa(T, mk, 0.008, 0.0008, P - 0.05, 0xa4aab0), s * (L / 2 - 0.0085), A - 0.0058, 0), 'carcaca'); });
    /* suporte da fonte (em cima, atrás): cantoneira com 2 furos */
    if (gab.psuTopo) { add(pos(caixa(T, mk, L - 0.012, 0.012, 0.0008, 0xa4aab0), 0, lay.yPsu - 0.049, -P / 2 + 0.152), 'carcaca'); add(pos(caixa(T, mk, L - 0.012, 0.0008, 0.016, 0xa4aab0), 0, lay.yPsu - 0.0435, -P / 2 + 0.144), 'carcaca'); }
    /* bandeja da placa (galvanizada, por dentro) com os espaçadores (standoffs) — [297ª] sem a tampa direita, a bandeja recortada vem do PCGabPecas */
    if (!(X.obj && X.obj.pc && X.obj.pc.tampaDirAberta)) add(pos(caixa(T, mk, 0.0008, A - 0.012, P - 0.04, 0xa9afb5), L / 2 - 0.0046, A / 2, -0.005), 'carcaca');
    /* memórias: engates (travas) brancas nas pontas de cada slot */
    const mb = lay.mb;
    if (mb) {
      const uR = lay.sock.u + 0.06, tr = [];
      for (let i = 0; i < mb.slotsRam; i++) { const b = lay.B(uR + i * 0.0095, 0.085, 0.004); [-1, 1].forEach((s) => tr.push({ geo: new T.BoxGeometry(0.009, 0.007, 0.0072), m: new T.Matrix4().makeTranslation(b[0], b[1] + s * 0.0738, b[2]) })); }
      const gt = juntar(T, tr); if (gt) add(new T.Mesh(gt, mat(T, 'gv_trava', () => new T.MeshLambertMaterial({ color: 0xf3efe6 }))), 'peca:placaMae:0');
      /* cabos SATA de dados laranja: das portas no canto da placa até cada disco */
      const portaSata = (i) => lay.B(lay.wu - 0.014 - (i % 2) * 0.012, lay.hv - 0.05 - Math.floor(i / 2) * 0.015, 0.004);
      if (!d.cabosInternos || d.cabosInternos.sata !== false) (p.sata || []).forEach((k, i) => {
        if (!k) return; const e = lay.enc.find((q) => q.familia === 'sata' && q.slot === i); if (!e) return; const b = portaSata(i), zc2 = e.p[2] - 0.0735 - 0.006, xc = e.p[0] - 0.025;
        const rp = X.recep && X.recep('sata', i, 'dados');   /* [299ª] plugue de dados de verdade encaixado no receptáculo do disco */
        if (rp && X.plugar) { X.plugar(rp, 'dados', [[b[0] - 0.006, b[1], b[2]], [b[0] - 0.03, b[1], b[2]], [b[0] - 0.03, 0.035 + i * 0.006, b[2] + 0.01], [rp[0], 0.035 + i * 0.006, rp[2] - 0.07]], 0.0026, 0xf59e0b, 'peca:sata:' + i, 0xb45309); add(pos(caixa(T, mk, 0.008, 0.009, 0.011, 0x111111), b[0], b[1], b[2]), 'peca:placaMae:0'); return; }
        tubo([[b[0] - 0.006, b[1], b[2]], [b[0] - 0.03, b[1], b[2]], [b[0] - 0.03, 0.035 + i * 0.006, b[2] + 0.01], [xc, 0.035 + i * 0.006, zc2 - 0.03], [xc, e.p[1] - 0.005, zc2 - 0.012], [xc, e.p[1] - 0.005, zc2]], 0.0026, 0xf59e0b);
        add(pos(caixa(T, mk, 0.012, 0.007, 0.008, 0x1b1b1b), xc, e.p[1] - 0.005, zc2), 'peca:sata:' + i);
        add(pos(caixa(T, mk, 0.008, 0.009, 0.011, 0x111111), b[0], b[1], b[2]), 'peca:placaMae:0');
      });
      /* [299ª] cabo SATA de dados também até a unidade de CD/DVD (porta seguinte da placa), subindo por trás da gaiola até a traseira do drive */
      if ((!d.cabosInternos || d.cabosInternos.sata !== false) && X.recep && X.plugar) { const nS = (p.sata || []).length; (Array.isArray(p.optico) ? p.optico : [p.optico]).forEach((k, j) => { if (!k) return; const rp = X.recep('optico', j, 'dados'); if (!rp) return; const b = portaSata(nS + j);
        X.plugar(rp, 'dados', [[b[0] - 0.006, b[1], b[2]], [b[0] - 0.03, b[1], b[2]], [b[0] - 0.03, Math.max(b[1], rp[1]) - 0.004 - j * 0.006, b[2] + 0.01], [rp[0], rp[1] - 0.004, rp[2] - 0.08]], 0.0026, 0xf59e0b, 'peca:optico:' + j, 0xb45309);
        add(pos(caixa(T, mk, 0.008, 0.009, 0.011, 0x111111), b[0], b[1], b[2]), 'peca:placaMae:0'); }); }
    }
  }

  // ─────────────────────────── DEPOIS (todos os gabinetes): parafusos, fundo, laterais, tampas, espelho recortado ───────────────────────────
  function depois(X) {
    const { T, add, gab, lay, p, rt, obj, d, g } = X, { L, A, P } = lay, zT = -P / 2 - 0.0006, acc = { met: [], fen: [] };
    /* fonte: 4 parafusos em volta da traseira dela (só com a fonte instalada) */
    if (p.psu) [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([a, b]) => parafuso(T, acc, a * 0.0685, lay.yPsu + b * 0.0365, zT - 0.0004, '-z'));
    /* tampas de slot / suportes das placas: 1 parafuso por abertura, na aba de cima */
    (rt._slotsY || []).forEach((yk) => parafuso(T, acc, lay.xB - 0.1205, yk, zT, '-z'));
    /* tampa lateral (lado de acesso, −x): 2 parafusos na borda de trás */
    if (!d.tampaAberta) [0.28, 0.72].forEach((f) => parafuso(T, acc, -L / 2 + 0.0055, A * f, zT, '-z'));
    if (!(d && obj && obj.pc && obj.pc.tampaDirAberta)) [0.28, 0.72].forEach((f) => parafuso(T, acc, L / 2 - 0.0055, A * f, zT, '-z'));   /* [297ª] a tampa direita também sai */
    fecharParafusos(T, acc, add, 'traseira');
    /* fundo: rebaixo retangular e os 4 pés prensados (visto por baixo) */
    const fd = tex(T, 'gv_fundo', 256, 512, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 4; c.beginPath(); if (c.roundRect) c.roundRect(40, 70, w - 80, h - 140, 30); else c.rect(40, 70, w - 80, h - 140); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 2; c.beginPath(); if (c.roundRect) c.roundRect(44, 74, w - 88, h - 148, 28); c.stroke(); [[32, 40], [w - 32, 40], [32, h - 40], [w - 32, h - 40]].forEach(([x, y]) => { c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 5; c.beginPath(); c.arc(x, y, 20, 0, 7); c.stroke(); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, 15, 0, 7); c.stroke(); }); });
    const pfd = new T.Mesh(new T.PlaneGeometry(L - 0.01, P - 0.01), mat(T, 'gv_fundo_m', () => new T.MeshBasicMaterial({ map: fd, transparent: true, depthWrite: false }))); pfd.rotation.x = Math.PI / 2; pfd.position.set(0, -0.0002, 0); add(pfd, 'carcaca');
    /* laterais de chapa: borda dobrada atrás (flange) e o rebaixo meia-lua de puxar (embaixo, atrás) */
    if (gab.tampaSolida) {
      const lat = tex(T, 'gv_lateral', 512, 512, (c, w, h) => { c.clearRect(0, 0, w, h); c.strokeStyle = 'rgba(0,0,0,.28)'; c.lineWidth = 3; c.strokeRect(14, 14, w - 28, h - 28); c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 2; c.strokeRect(18, 18, w - 36, h - 36); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.arc(42, h - 46, 26, Math.PI * 0.5, Math.PI * 1.5, true); c.fill(); c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.arc(40, h - 46, 22, Math.PI * 0.5, Math.PI * 1.5, true); c.fill(); });
      const ml = mat(T, 'gv_lateral_m', () => new T.MeshBasicMaterial({ map: lat, transparent: true, depthWrite: false }));
      [-1, 1].forEach((s) => { if (s < 0 && d.tampaAberta) return; if (s > 0 && obj && obj.pc && obj.pc.tampaDirAberta) return; const pl = new T.Mesh(new T.PlaneGeometry(P - 0.006, A - 0.006), ml); pl.rotation.y = s * Math.PI / 2; if (s > 0) pl.scale.x = -1; pl.position.set(s * (L / 2 + 0.0004), A / 2, 0); add(pl, s < 0 ? 'tampa' : 'tampaDir'); });
    }
    /* espelho do I/O recortado (com as portas que a placa tem) */
    try { espelhoRecortado(X); } catch (e) { console.warn('[296ª] espelho recortado', e); }
    void obj; void g;
  }

  // ─────────────────────────── ESPELHO DO I/O RECORTADO ───────────────────────────
  /** dimensões do recorte de cada tipo de porta no espelho (mm, com a folga de 0,5 mm) — [largura, altura, redondo?] */
  const RECORTE = { usb: [14, 6.6], usbc: [9.6, 4], hdmi: [15.6, 6.4], dp: [17, 6.2], vga: [31.5, 10.6], dvi: [40, 14.6], rj45: [16.8, 14.8], p2: [7.4, 7.4, true], ps2: [13.4, 13.4, true], serial: [31.5, 10.6], paralela: [54, 10.6], svideo: [10, 10, true] };   /* [300ª] D-sub: 10,6 mm = o "D" com folga (a flange fica atrás do espelho; só o D e as colunas passam) — antes 13,4 juntava o VGA com o DVI num retângulo só */
  function espelhoRecortado(X) {
    const { T, add, lay, rt, obj } = X, S = window.PCSim; if (!S) return;
    const sp = (rt.snaps || []).find((s) => s.typeAccepted === 'espelho'); if (!sp || !sp.attachedMesh) return;
    const furos = [];
    X.g.children.forEach((c) => {
      let parte = c.userData && c.userData.pcParte; if (!parte) c.traverse((q) => { if (!parte && q.userData && q.userData.pcParte && /^legado:/.test(q.userData.pcParte)) parte = q.userData.pcParte; });
      if (!parte) return; let tipo = null;
      if (/^porta:/.test(parte)) { const id = parte.slice(6); if (id === 'ac' || /_gpu\d+$|_nic\d+$|^fusb|^fp2/.test(id)) return; const pt = S.portas(obj).find((q) => q.id === id); if (!pt || pt.normal[2] >= 0) return; tipo = pt.tipo; }
      else if (/^legado:/.test(parte)) tipo = parte.slice(7);
      const R = RECORTE[tipo]; if (!R) return;
      const vert = Math.abs(Math.sin(c.rotation.z)) > 0.7, w = (vert ? R[1] : R[0]) * MM, h = (vert ? R[0] : R[1]) * MM;
      furos.push({ x: c.position.x - sp.position.x, y: c.position.y - sp.position.y, w, h, red: !!R[2], tipo, vert });
    });
    const mp = sp.attachedMesh, cx = -0.022, cy = -0.0795, W = 0.0445, H = 0.159;
    /* sem portas (sem placa): recortes genéricos de um espelho de placa mATX (PS/2, USB, rede, áudio) */
    if (!furos.length) [[0, 0.06, 13.4, 13.4, true], [-0.008, 0.035, 14, 15], [0.008, 0.035, 14, 15], [0, 0.005, 16.8, 30], [0, -0.03, 31.5, 13.4], [-0.012, -0.06, 7.4, 7.4, true], [0, -0.06, 7.4, 7.4, true], [0.012, -0.06, 7.4, 7.4, true]].forEach(([x, y, w, h, r]) => furos.push({ x: cx + x, y: cy + y, w: w * MM, h: h * MM, red: !!r, tipo: 'gen' }));
    /* une recortes que se sobrepõem (o triangulador não aceita furos encostados) e limita à chapa */
    const caixas = furos.map((f) => ({ x0: f.x - f.w / 2, x1: f.x + f.w / 2, y0: f.y - f.h / 2, y1: f.y + f.h / 2, red: f.red, tipo: f.tipo, vert: !!f.vert }));
    let mudou = true; while (mudou) { mudou = false; for (let i = 0; i < caixas.length && !mudou; i++) for (let j = i + 1; j < caixas.length; j++) { const a = caixas[i], b = caixas[j]; if (a.x0 < b.x1 + 0.0012 && b.x0 < a.x1 + 0.0012 && a.y0 < b.y1 + 0.0012 && b.y0 < a.y1 + 0.0012) { caixas[i] = { x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), y0: Math.min(a.y0, b.y0), y1: Math.max(a.y1, b.y1), red: false, tipo: a.tipo === b.tipo ? a.tipo : 'misto', uniao: true }; caixas.splice(j, 1); mudou = true; break; } } }
    /* [297ª] "O espelho deve ser de acordo com os conectores da placa mãe, tendo os recortes de acordo": os recortes calculados aqui ficam
       guardados no PC (rt._recortesEspelho) — o espelho retirado leva os MESMOS recortes para a mão e para o cenário (peca.recortes) */
    rt._recortesEspelho = caixas.map((b) => ({ x0: +b.x0.toFixed(5), x1: +b.x1.toFixed(5), y0: +b.y0.toFixed(5), y1: +b.y1.toFixed(5), red: !!b.red, tipo: b.tipo, vert: !!b.vert, uniao: !!b.uniao }));
    aplicarRecortes(T, sp.attachedMesh, caixas);
    void add; void lay; void obj;
  }
  /** troca a chapa lisa do espelho (1º filho) pela recortada com as molas de aterramento — usado no PC e no espelho avulso/na mão */
  function aplicarRecortes(T, mp, caixas) {
    const cx = -0.022, cy = -0.0795, W = 0.0445, H = 0.159;
    const mx = 0.0016, lim = { x0: cx - W / 2 + mx, x1: cx + W / 2 - mx, y0: cy - H / 2 + mx, y1: cy + H / 2 - mx };
    const sh = new T.Shape(); sh.moveTo(cx - W / 2, cy - H / 2); sh.lineTo(cx + W / 2, cy - H / 2); sh.lineTo(cx + W / 2, cy + H / 2); sh.lineTo(cx - W / 2, cy + H / 2); sh.closePath();
    const molas = [];
    caixas.forEach((b) => {
      const x0 = Math.max(lim.x0, b.x0), x1 = Math.min(lim.x1, b.x1), y0 = Math.max(lim.y0, b.y0), y1 = Math.min(lim.y1, b.y1); if (x1 - x0 < 0.002 || y1 - y0 < 0.002) return;
      const fu = new T.Path();
      /* [300ª] "Os conectores VGA, DB25 e RS232 devem ter arredondamentos nos cantos": no espelho, o recorte das D-sub é o "D" de cantos
         arredondados (com folga em volta da casca do macho) e os 2 furos redondos por onde passam as colunas sextavadas — como nos espelhos
         estampados; recorte que juntou portas (ou cortado pela borda da chapa) continua retangular */
      const RD = !b.uniao && !b.red && window.PCDsub && PCDsub.recorteEspelho(b.tipo);
      if (RD && x0 === b.x0 && x1 === b.x1 && y0 === b.y0 && y1 === b.y1) {
        const mx0 = (x0 + x1) / 2, my0 = (y0 + y1) / 2, tr = (px, py) => b.vert ? [mx0 - py, my0 + px] : [mx0 + px, my0 + py];
        const pts = PCDsub.pontosD(RD.w, RD.h, RD.r, 5); pts.forEach(([px, py], i) => { const [X, Y] = tr(px, py); if (i) fu.lineTo(X, Y); else fu.moveTo(X, Y); }); fu.closePath(); sh.holes.push(fu);
        [-1, 1].forEach((sx) => { const [X, Y] = tr(sx * RD.furos / 2 * MM, 0), c = new T.Path(); c.absarc(X, Y, RD.rFuro * MM, 0, Math.PI * 2, true); sh.holes.push(c); });
        return;
      }
      if (b.red) { fu.absarc((x0 + x1) / 2, (y0 + y1) / 2, Math.min(x1 - x0, y1 - y0) / 2, 0, Math.PI * 2, true); }
      else { fu.moveTo(x0, y0); fu.lineTo(x0, y1); fu.lineTo(x1, y1); fu.lineTo(x1, y0); fu.closePath(); }
      sh.holes.push(fu);
      /* molas de aterramento (dedos dobrados para dentro) nas bocas de USB e rede */
      if (/usb|rj45|misto/.test(b.tipo)) for (let x = x0 + 0.002; x < x1 - 0.0015; x += 0.0034) [[y1, -1], [y0, 1]].forEach(([y, s]) => { const m = new T.Matrix4().compose(new T.Vector3(x, y + s * 0.0006, 0.0011), new T.Quaternion().setFromEuler(new T.Euler(s * 0.55, 0, 0)), new T.Vector3(1, 1, 1)); molas.push({ geo: new T.BoxGeometry(0.0018, 0.0026, 0.0003), m }); });
    });
    /* troca a chapa lisa (1º filho do espelho) pela recortada; molduras e dedos laterais continuam */
    const met = new T.MeshPhongMaterial({ color: 0xc3c8ce, specular: 0xe5e7eb, shininess: 70, side: T.DoubleSide });
    const geo = new T.ExtrudeGeometry(sh, { depth: 0.0006, bevelEnabled: false, curveSegments: 12 }); geo.translate(0, 0, -0.0003);
    const chapa = new T.Mesh(geo, met); chapa.userData.pcParte = 'peca:espelho:0';
    const plana = mp.children[0]; if (plana && plana.isMesh) { mp.remove(plana); try { plana.geometry.dispose(); } catch (e) { /* ignora */ } }
    mp.add(chapa);
    const gm = juntar(T, molas); if (gm) { const mm = new T.Mesh(gm, met); mm.userData.pcParte = 'peca:espelho:0'; mp.add(mm); }
    /* [299ª] "Detalhe mais os conectores e conexões do pc, espelho e recorte": serigrafia do espelho (nome de cada porta impresso junto do
       recorte, como nos espelhos de verdade) e o friso prensado em volta da chapa — textura transparente por cima da face de fora */
    try {
      const PX = 6000, cw = Math.round(W * PX), chh = Math.round(H * PX), cv = document.createElement('canvas'); cv.width = cw; cv.height = chh; const c = cv.getContext('2d');
      const U = (x) => (cx + W / 2 - x) * PX, V = (y) => (cy + H / 2 - y) * PX;   /* plano girado 180° (olhando de fora): x espelhado */
      c.strokeStyle = 'rgba(70,76,84,.55)'; c.lineWidth = 3; c.strokeRect(0.0012 * PX, 0.0012 * PX, cw - 0.0024 * PX, chh - 0.0024 * PX);   /* friso prensado */
      c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 2; c.strokeRect(0.0016 * PX, 0.0016 * PX, cw - 0.0032 * PX, chh - 0.0032 * PX);
      const NOME = { usb: 'USB', usbc: 'USB-C', hdmi: 'HDMI', dp: 'DP', vga: 'VGA', dvi: 'DVI', rj45: 'LAN', p2: '♪', ps2: 'KB/MS', serial: 'COM', paralela: 'LPT', svideo: 'S-VID' };   /* recorte que juntou portas diferentes (misto): sem nome */
      c.fillStyle = 'rgba(38,42,48,.9)'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold ' + Math.round(0.0019 * PX) + 'px Arial';
      const ocupado = caixas.map((b) => [Math.min(U(b.x0), U(b.x1)), Math.min(V(b.y0), V(b.y1)), Math.max(U(b.x0), U(b.x1)), Math.max(V(b.y0), V(b.y1))]);
      caixas.forEach((b) => { const nome = NOME[b.tipo]; if (!nome) return; const u = (U(b.x0) + U(b.x1)) / 2, vTopo = Math.min(V(b.y0), V(b.y1)), y = vTopo - 0.0016 * PX;
        if (y < 0.0022 * PX || ocupado.some((r) => u > r[0] - 2 && u < r[2] + 2 && y > r[1] - 0.0012 * PX && y < r[3] + 0.0012 * PX)) return; c.fillText(nome, u, y); });
      const tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4;
      const mt = new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
      const pl = new T.Mesh(new T.PlaneGeometry(W, H), mt); pl.rotation.y = Math.PI; pl.position.set(cx, cy, -0.00031); pl.userData.pcParte = 'peca:espelho:0'; pl.renderOrder = 2; mp.add(pl);
    } catch (e) { /* sem canvas: só a chapa */ }
  }

  window.PCGabGalv = { frente, interior, depois, parafuso, fecharParafusos, juntar, espelhoRecortado, aplicarRecortes };
})();
