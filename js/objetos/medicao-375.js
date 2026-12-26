/* js/objetos/medicao-375.js — [375ª K] TRENAS DE 5, 10 E 15 m, ROLO COM HASTE, RODA DE MEDIÇÃO E MEDIDOR LASER QUE MEDEM O CENÁRIO (window.Medir375)
 *
 * Pedido (verbatim): "Sobre um novo objeto, fita métrica (5m, 10m, 15m). Deve ser possível estender a fita para fazer uma medida de um ponto até
 * outro, colocar a sua trava para que não se recolha sozinha, deve ir até o seu limite apenas. Medidas cm e polegada, indicações de preto e
 * vermelho. Deve haver outros instrumentos de medida como o rolo (acompanha uma haste para ir estendendo a fita. Monte uma sistemática para
 * estendê-lo e recolhê-lo), medidor laser (monte uma sistemática para que as medidas sejam feitas com ele e possa se observar o valor medido)."
 *
 * COMO SE USA (Ver em 3D): mire o instrumento e aperte E → "medir com…". Ele vem para a mão.
 *  • Trena: 1º clique prende o gancho no ponto mirado; a fita sai da caixa e acompanha a mira; 2º clique põe a TRAVA. Sem a trava, a mola recolhe a
 *    fita ao soltar (R). No fim da fita ela para: passa do limite só com uma trena maior. E deixa a trena ali (travada fica estendida no cenário).
 *  • Rolo: o 1º clique crava a haste; ande com o rolo na mão, a fita vai saindo; clique trava; R recolhe girando a manivela.
 *  • Laser: o ponto vermelho segue a mira, com a leitura no visor; clique guarda a leitura; T encosta a base na superfície mirada e mede em esquadro
 *    até a superfície oposta; R troca o modo (distância, área, volume, altura indireta).
 *  • Roda: empurre andando; o contador soma o caminho; R zera; clique para e continua.
 * MEDIDAS: fita com centímetros (números pretos, cada 10 cm em vermelho, milímetros) numa borda e polegadas na outra (1/16", pés em vermelho, losango
 * preto a cada 19 3/16"). Roda: 318,5 mm de diâmetro, 1 m por volta, contador de 1 dm. Laser: 5 cm a 50 m, ±1,5 mm, 635 nm (nota de pesquisa 269).
 * A leitura vem da geometria do cenário (raio contra as malhas desenhadas), então confere com a trena do 2D.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Medir375) return;
  const V3 = () => window.View3D, IN = 0.0254, cl = (v, a, b) => Math.max(a, Math.min(b, v)), vg = (v, c) => (+v).toFixed(c).replace('.', ',');
  const toast = (t, ty) => { try { Utils.toast(t, { type: ty || 'ok', duration: 2600 }); } catch (e) { /* ignora */ } };
  const FITA = { trena5: { max: 5, w: 0.019, cx: [0.074, 0.068, 0.036] }, trena10: { max: 10, w: 0.025, cx: [0.088, 0.084, 0.045] }, trena15: { max: 15, w: 0.025, cx: [0.102, 0.098, 0.047] }, rolo30: { max: 30, w: 0.013, rolo: true } };
  /** polegadas em 1/16 */
  function pol(m, pes) { let s = Math.round(m / IN * 16), p = ''; if (pes) { const f = Math.floor(s / 192); if (f) p = f + "' "; s -= f * 192; } const i = Math.floor(s / 16); let n = s % 16, d = 16; while (n && n % 2 === 0) { n /= 2; d /= 2; } return p + (n ? (i ? i + ' ' : '') + n + '/' + d : i) + '"'; }

  /* ─────────── a fita impressa: um material por metro, feito quando aparece ─────────── */
  const TF = new Map();
  function matMetro(T, k, larg) {
    const ch = k + '|' + larg; if (TF.has(ch)) return TF.get(ch); const PX = 4096, h = Math.round(PX * larg), cv = document.createElement('canvas'); cv.width = PX; cv.height = h; const g = cv.getContext('2d'), X = (m) => (m - k) * PX;
    g.fillStyle = larg < 0.015 ? '#f6e27a' : '#f7d21e'; g.fillRect(0, 0, PX, h); g.textBaseline = 'middle'; const f = h * 0.26;
    for (let mm = 0; mm <= 1000; mm++) { const v = k * 1000 + mm, t = v % 10 === 0 ? 0.36 : v % 5 === 0 ? 0.24 : 0.15; g.fillStyle = v % 100 === 0 ? '#c81e1e' : '#111'; g.fillRect(mm * PX / 1000 - 0.7, 0, v % 10 === 0 ? 2 : 1.4, h * t); }
    g.textAlign = 'right'; for (let c = 1; c <= 100; c++) { const v = k * 100 + c, m = v % 100 === 0, d = v % 10 === 0; g.fillStyle = d ? '#c81e1e' : '#111'; g.font = (d ? '900 ' : '700 ') + f * (d ? 1.18 : 0.95) + 'px Arial'; const tx = m ? v / 100 + 'm' : String(v); g.fillText(tx, X(v / 100) - 3, h * 0.35, PX / 100 - 6); }
    const i0 = Math.floor(k / IN), i1 = Math.ceil((k + 1) / IN);
    for (let s = i0 * 16; s <= i1 * 16; s++) { const x = X(s * IN / 16); if (x < -2 || x > PX + 2) continue; const q = s % 16, t = q === 0 ? 0.36 : q % 8 === 0 ? 0.27 : q % 4 === 0 ? 0.21 : q % 2 === 0 ? 0.16 : 0.11; g.fillStyle = s % 192 === 0 ? '#c81e1e' : '#111'; g.fillRect(x - 0.8, h * (1 - t), q === 0 ? 2 : 1.4, h * t); }
    for (let i = Math.max(1, i0); i <= i1; i++) { const pe = i % 12 === 0, x = X(i * IN); g.fillStyle = pe || i % 16 === 0 ? '#c81e1e' : '#111'; g.font = (pe ? '900 ' : '700 ') + f + 'px Arial'; g.fillText(pe ? i / 12 + 'F' : String(i), x - 4, h * 0.7); }
    for (let j = 1; j * 19.2 <= i1; j++) { const x = X(j * 19.2 * IN), r = h * 0.075; g.fillStyle = '#111'; g.beginPath(); g.moveTo(x - r, h * 0.88); g.lineTo(x, h * 0.88 - r); g.lineTo(x + r, h * 0.88); g.lineTo(x, h * 0.88 + r); g.fill(); }   /* 8 pés ÷ 5 = 19,2" */
    const tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8; const m = new T.MeshStandardMaterial({ map: tx, roughness: 0.45, metalness: 0.05 }); m.userData.odCompartilhado = true; m.userData.manterTextura = true; TF.set(ch, m); return m;
  }
  /** fita esticada no eixo +x a partir do gancho (0 = gancho); .por(ext) muda o comprimento sem refazer o que já saiu */
  function fazerFita(T, larg) {
    const g = new T.Group(), verso = new T.MeshStandardMaterial({ color: larg < 0.015 ? 0xe9d67a : 0xd9b91f, roughness: 0.5, side: T.BackSide }), R = [-1, -0.4, 0.4, 1], sag = larg < 0.015 ? 0.0002 : 0.0028; let segs = [];
    const geo = () => { const b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(new Float32Array(24), 3)); b.setAttribute('uv', new T.BufferAttribute(new Float32Array(16), 2)); const ix = []; for (let r = 0; r < 3; r++) ix.push(r * 2, r * 2 + 2, r * 2 + 1, r * 2 + 1, r * 2 + 2, r * 2 + 3); b.setIndex(ix); return b; };
    const por = (b, a, z) => { const p = b.attributes.position, u = b.attributes.uv; R.forEach((q, r) => [a, z].forEach((x, i) => { p.setXYZ(r * 2 + i, x, sag * q * q, q * larg / 2); u.setXY(r * 2 + i, x - Math.floor(a), (1 - q) / 2); })); p.needsUpdate = u.needsUpdate = true; b.computeVertexNormals(); b.computeBoundingSphere(); };
    g.userData.por = (ext) => { const n = Math.max(1, Math.ceil(ext - 1e-6)); while (segs.length < n) { const k = segs.length, b = geo(), f = new T.Mesh(b, matMetro(T, k, larg)), v = new T.Mesh(b, verso); f.receiveShadow = true; f.castShadow = true; g.add(f, v); segs.push({ b, f, v, z: -1 }); }
      segs.forEach((s, k) => { const z = cl(ext, k, k + 1), on = z > k + 1e-5; s.f.visible = s.v.visible = on; if (on && s.z !== z) { s.z = z; por(s.b, k, z); } }); };
    g.userData.livre = () => { segs.forEach((s) => s.b.dispose()); verso.dispose(); segs = []; }; return g;
  }
  function gancho(T, K, larg) { const g = new T.Group(), m = K.metal(0xd4d7db, 0.3), a = new T.Mesh(new T.BoxGeometry(0.0011, 0.014, larg), m), b = new T.Mesh(new T.BoxGeometry(0.02, 0.0008, larg * 0.75), m); a.position.set(0.0006, -0.0055, 0); b.position.set(0.0105, 0.0009, 0); g.add(a, b); [-1, 1].forEach((k) => { const r = new T.Mesh(new T.SphereGeometry(0.0013, 8, 6), m); r.position.set(0.012, 0.0013, k * larg * 0.2); g.add(r); }); return g; }

  /* ─────────── modelos ─────────── */
  const medDe = (o) => Object.assign({ ext: 0, incl: 0, trava: false, leitura: null, modo: 'dist' }, (o && o.med375) || {});
  function rotTrena(K, k, L) { return K.textura('trena375' + k, (g, w, h) => { g.fillStyle = '#111827'; g.beginPath(); g.arc(w / 2, h / 2, w * 0.49, 0, 7); g.fill(); g.fillStyle = '#facc15'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 ' + h * 0.36 + 'px Arial'; g.fillText(L + 'm', w / 2, h * 0.47); g.fillStyle = '#fff'; g.font = '700 ' + h * 0.12 + 'px Arial'; g.fillText('MEDIX', w / 2, h * 0.76); }, 128, 128); }
  /** caixa da trena: frente em x = +cx/2, boca rente à base */
  function caixaTrena(P, c, mid, S) {
    const F = FITA[mid], [L, H, E] = F.cx, { T, K } = c, am = K.plastico(c.cor || 0xf2b90f, 0.4), bo = K.borracha(0x17181a), r = H * 0.36, sh = (d) => { const x0 = -L / 2 + d, x1 = L / 2 - d, y0 = d, y1 = H - d, q = r - d, s = new T.Shape(); s.moveTo(x0 + q * 0.3, y0); s.lineTo(x1 - 0.004, y0); s.lineTo(x1, y0 + 0.004); s.lineTo(x1, y1 - q * 1.2); s.quadraticCurveTo(x1, y1, x1 - q * 1.2, y1); s.lineTo(x0 + q, y1); s.quadraticCurveTo(x0, y1, x0, y1 - q); s.lineTo(x0, y0 + q * 0.3); s.quadraticCurveTo(x0, y0, x0 + q * 0.3, y0); return s; };
    P.extrudar(sh(0), E * 0.62, 0, 0, 0, bo, { bisel: 0.0012 }); P.extrudar(sh(0.005), E * 0.94, 0, 0, 0, am, { bisel: 0.0015, tinta: true });
    [-1, 1].forEach((k) => { const g = new T.CircleGeometry(H * 0.3, 28); if (k < 0) g.rotateY(Math.PI); P.add(g, rotTrena(K, mid, F.max), -L * 0.05, H * 0.5, k * (E * 0.47 + 0.0021)); });
    P.caixa(0.0012, 0.0045, F.w + 0.003, L / 2 + 0.0008, 0.0062, 0, K.plastico(0x050505, 0.6)); P.caixa(0.012, 0.0016, F.w + 0.004, L / 2 + 0.004, 0.0026, 0, bo);   /* boca e lábio */
    P.sub(L / 2 - 0.002, H * (S.trava ? 0.4 : 0.52), 0, { parte: 'trava375', rz: 0.12 }, (Q) => { Q.caixa(0.007, 0.02, 0.018, 0.003, 0, 0, K.plastico(S.trava ? 0xdc2626 : 0x27272a, 0.5), { r: 0.002 }); for (let i = 0; i < 3; i++) Q.caixa(0.0012, 0.0014, 0.015, 0.0068, -0.005 + i * 0.005, 0, bo); });
    P.caixa(L * 0.5, 0.012, 0.0015, -L * 0.06, H * 0.55, -E * 0.47 - 0.006, K.metal(0xc4c8cd, 0.3)); P.caixa(0.008, 0.012, 0.006, L * 0.17, H * 0.55, -E * 0.47 - 0.004, K.metal(0xc4c8cd, 0.3));   /* presilha de cinto */
  }
  /** rolo aberto com manivela; eixo em z; a fita sai em +x rente à base */
  function rolo(P, c, S) {
    const { T, K } = c, am = K.plastico(c.cor || 0xf2b90f, 0.4), pr = K.plastico(0x1b1c1f, 0.5), cy = 0.115, resta = 1 - S.ext / 30, rf = 0.032 + 0.05 * Math.sqrt(cl(resta, 0, 1));
    [-1, 1].forEach((k) => { P.toro(0.094, 0.0055, 0, cy, k * 0.016, am, { seg: 40, tinta: true }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.6; P.tubo([[Math.cos(a) * 0.012, cy + Math.sin(a) * 0.012, k * 0.016], [Math.cos(a) * 0.094, cy + Math.sin(a) * 0.094, k * 0.016]], 0.0035, am, { seg: 8, tinta: true }); } });
    P.cilDeitado(0.018, 0.04, 'z', 0, cy, 0, pr); P.cilDeitado(rf, 0.0135, 'z', 0, cy, 0, K.plastico(0xf1dc74, 0.5), { seg: 36 }); P.toro(rf * 0.8, 0.0006, 0, cy, 0.0071, K.plastico(0xc9b04a, 0.6), { seg: 30 });
    P.tubo([[0, cy, -0.028], [-0.03, cy + 0.06, -0.028], [-0.11, cy + 0.02, -0.02], [-0.19, cy - 0.04, 0]], 0.008, am, { curvo: true, tinta: true }); P.tubo([[0, cy, 0.028], [-0.03, cy + 0.06, 0.028], [-0.11, cy + 0.02, 0.02], [-0.19, cy - 0.04, 0]], 0.008, am, { curvo: true, tinta: true });
    P.cilDeitado(0.0165, 0.11, 'x', -0.235, cy - 0.04, 0, pr); P.caixa(0.05, 0.008, 0.05, 0.07, 0.004, 0, pr, { r: 0.003 }); P.tubo([[0.07, 0.006, -0.02], [0.05, 0.04, -0.028], [0, cy, -0.028]], 0.004, am, { tinta: true }); P.tubo([[0.07, 0.006, 0.02], [0.05, 0.04, 0.028], [0, cy, 0.028]], 0.004, am, { tinta: true });
    P.sub(0, cy, 0.036, { parte: 'manivela375' }, (Q) => { Q.caixa(0.012, 0.085, 0.005, 0, -0.032, 0, K.metal(0xc4c8cd, 0.35), { r: 0.002 }); Q.cilDeitado(0.0095, 0.034, 'z', 0, -0.068, 0.02, pr); });
    void T;
  }
  function haste(P, K, x, y) { P.cil(0.005, 0.005, 0.34, x, y + 0.13, 0, K.metal(0xd1d5db, 0.35)); P.cil(0.005, 0.0004, 0.05, x, y - 0.065, 0, K.metal(0xd1d5db, 0.35)); P.toro(0.026, 0.004, x, y + 0.325, 0, K.plastico(0xdc2626, 0.4)); P.cil(0.018, 0.018, 0.004, x, y + 0.004, 0, K.plastico(0xdc2626, 0.4)); }
  function visor(T, S) {   /* visor do laser */
    const cv = document.createElement('canvas'); cv.width = 256; cv.height = 192; const g = cv.getContext('2d'); g.fillStyle = '#a9c46c'; g.fillRect(0, 0, 256, 192); g.fillStyle = '#17210a'; g.font = '700 20px monospace'; g.fillText({ dist: '── distância', area: '▱ área', vol: '◫ volume', pit: '◺ altura' }[S.modo] || '', 10, 24); g.textAlign = 'right'; (S.linhas || []).slice(-2).forEach((t, i) => { g.font = '700 26px monospace'; g.fillText(t, 246, 62 + i * 32); }); g.font = '900 48px monospace'; g.fillText(S.leitura == null ? '-.---' : S.leitura, 246, 172, 238); const tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; return tx;
  }
  function laser(P, c, S) {   /* deitado: comprimento em x (saída em +x), 10,5 × 4,5 × 2,5 cm */
    const { T, K } = c, L = 0.105, W = 0.045, H = 0.025, az = K.plastico(c.cor || 0x155e8f, 0.45), pr = K.borracha(0x141517); P.caixa(L, H, W, 0, H / 2, 0, az, { r: 0.006, tinta: true }); [-1, 1].forEach((k) => P.caixa(L * 0.7, H * 0.8, 0.003, 0, H / 2, k * (W / 2 + 0.0006), pr, { r: 0.0012 }));
    P.caixa(0.0008, 0.015, 0.032, L / 2 + 0.0004, H * 0.5, 0, K.plastico(0x0a0a0a, 0.3)); P.cilDeitado(0.0055, 0.001, 'x', L / 2 + 0.001, H * 0.5, 0.008, K.vidro(0x3b0d18, 0.8), { seg: 20 }); P.cilDeitado(0.0022, 0.0012, 'x', L / 2 + 0.0011, H * 0.5, -0.009, K.led(0xff2020), { seg: 12 });
    P.caixa(0.037, 0.0008, 0.037, L / 2 - 0.029, H + 0.0004, 0, K.plastico(0x0b0f14, 0.2)); const g = new T.PlaneGeometry(0.034, 0.03); g.rotateX(-Math.PI / 2); g.rotateY(-Math.PI / 2); const m = new T.MeshBasicMaterial({ map: visor(T, S) }); m.userData.manterTextura = true; P.add(g, m, L / 2 - 0.029, H + 0.0011, 0, { solta: true, parte: 'visor375' });
    P.cil(0.0085, 0.0085, 0.0026, 0.002, H + 0.0012, 0, K.plastico(0xdc2626, 0.4), { seg: 24 }); [[-0.018, -0.011], [-0.018, 0.011], [-0.034, -0.011], [-0.034, 0.011]].forEach(([x, z]) => P.caixa(0.011, 0.002, 0.014, x, H + 0.001, z, pr, { r: 0.001 })); P.caixa(0.022, 0.0004, 0.03, -0.012, 0.0002, 0, K.textura('las375', (q, w, h) => { q.fillStyle = '#fde047'; q.fillRect(0, 0, w, h); q.fillStyle = '#111'; q.font = '700 15px Arial'; q.textAlign = 'center'; q.fillText('LASER CLASSE 2', w / 2, 26); q.fillText('635 nm  < 1 mW', w / 2, 48); }, 160, 64));
  }
  const RR = 0.3185 / 2;
  function roda(P, c, S) {   /* roda de 1 m por volta, cabo telescópico e contador */
    const { K } = c, al = K.metal(0xb9bec4, 0.4), pr = K.borracha(0x18191b), am = K.plastico(c.cor || 0xf2b90f, 0.4), pe = !!c.obj._mao375;
    P.sub(0, RR, 0, { parte: 'roda375' }, (Q) => { Q.toro(RR - 0.006, 0.006, 0, 0, 0, pr, { seg: 48 }); Q.torno([[RR - 0.022, -0.006], [RR - 0.011, -0.006], [RR - 0.011, 0.006], [RR - 0.022, 0.006], [RR - 0.022, -0.006]], 0, 0, 0, am, { rx: Math.PI / 2, seg: 44, tinta: true }); for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4; Q.caixa(RR - 0.03, 0.014, 0.006, Math.cos(a) * (RR - 0.02) / 2, Math.sin(a) * (RR - 0.02) / 2, 0, am, { rz: a, tinta: true }); } Q.cilDeitado(0.017, 0.03, 'z', 0, 0, 0, pr); });
    const i = pe ? 0.62 : 0.5, C = 0.98, dx = -Math.sin(i), dy = Math.cos(i), z = 0.028; P.tubo([[0, RR, z], [dx * C, RR + dy * C, z]], 0.009, al); P.tubo([[0, RR, z], [dx * C * 0.55, RR + dy * C * 0.55, z]], 0.0115, K.pintado(0x30343a)); P.cil(0.015, 0.015, 0.13, dx * (C + 0.05), RR + dy * (C + 0.05), z, pr, { rz: i }); P.cilDeitado(0.008, 0.05, 'z', 0, RR, 0.012, al);
    P.caixa(0.05, 0.036, 0.036, dx * 0.3, RR + dy * 0.3, z + 0.026, pr, { r: 0.004, rz: i }); const v = String(Math.round((+S.ext || 0) * 10)).padStart(5, '0'), t = K.textura('cont375' + v, (g, w, h) => { g.fillStyle = '#0b0b0c'; g.fillRect(0, 0, w, h); for (let q = 0; q < 5; q++) { g.fillStyle = q === 4 ? '#b91c1c' : '#1f2937'; g.fillRect(6 + q * 49, 8, 44, h - 16); g.fillStyle = '#fff'; g.font = '900 38px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(v[q], 28 + q * 49, h / 2 + 2); } }, 256, 64); P.caixa(0.044, 0.014, 0.0006, dx * 0.3, RR + dy * 0.3, z + 0.0444, t, { rz: i });
    if (!pe) { P.tubo([[dx * 0.36, RR + dy * 0.36, z], [0.16, 0.006, z + 0.05]], 0.004, al); P.caixa(0.03, 0.006, 0.016, 0.165, 0.003, z + 0.05, pr); }   /* descanso */
  }
  function construir(P, c) {
    const o = c.obj, mid = c.mid375 || ObjDet.modeloDe(o), S = medDe(o); if (mid === 'laser50') return laser(P, c, S); if (mid === 'roda') return roda(P, c, S); const F = FITA[mid]; if (F.rolo) rolo(P, c, S); else caixaTrena(P, c, mid, S);
    const ext = F.rolo ? Math.max(0.03, S.ext) : Math.max(0.018, S.ext), T = c.T, g = new T.Group(), f = fazerFita(T, F.w), x0 = F.rolo ? 0.075 : F.cx[0] / 2, y0 = F.rolo ? 0.012 : 0.0055; f.userData.por(ext); f.userData = {}; const h = F.rolo ? null : gancho(T, c.K, F.w);
    /* no objeto, o zero da fita fica longe da caixa: x' = ext − x */
    const eixo = new T.Group(); eixo.position.set(x0, y0, 0); eixo.rotation.z = S.ext > 0 ? S.incl : 0; g.position.set(ext, 0, 0); g.rotation.y = Math.PI; g.add(f); if (h) g.add(h); eixo.add(g); P.soltas.push(eixo);
    if (F.rolo) { if (S.ext > 0.05) P.sub(x0 + Math.cos(S.incl) * ext, y0 + Math.sin(S.incl) * ext, 0, {}, (Q) => haste(Q, c.K, 0, 0)); else P.sub(-0.02, 0.02, -0.05, { rz: Math.PI / 2 }, (Q) => haste(Q, c.K, 0, 0)); }
  }

  /* ─────────── na mão ─────────── */
  let S = null;
  const nomeInst = (mid) => ({ trena5: 'a trena de 5 m', trena10: 'a trena de 10 m', trena15: 'a trena de 15 m', rolo30: 'o rolo de 30 m', roda: 'a roda de medição', laser50: 'o medidor laser' })[mid];
  function som(tp) { try { const A = window.AudioContext || window.webkitAudioContext, c = som.c || (som.c = new A()), t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.connect(g); g.connect(c.destination); if (tp === 'bip') { o.frequency.value = 2400; g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(1e-4, t + 0.09); o.start(t); o.stop(t + 0.1); } else { o.type = 'square'; o.frequency.value = tp === 'trava' ? 320 : 170; g.gain.setValueAtTime(0.045, t); g.gain.exponentialRampToValueAtTime(1e-4, t + 0.05); o.start(t); o.stop(t + 0.06); } } catch (e) { /* ignora */ } }
  function mirarPonto(max) { const v = S.view, E = v._engine, T = E.THREE, r = E.centerRay(v._camera), O = new T.Vector3(r.origin.x, r.origin.y, r.origin.z), D = new T.Vector3(r.dir.x, r.dir.y, r.dir.z).normalize(); return raio(O, D, max); }
  function raio(O, D, max) { const E = S.view._engine, T = E.THREE, rc = new T.Raycaster(O, D, 0.01, max), h = rc.intersectObjects(MaoItens.malhasDeApoio(E, S.cache).filter((m) => !(m.userData.pick && m.userData.pick.ref && m.userData.pick.ref.id === S.id)), false)[0]; if (!h) return { O, D, p: null }; let n = null; if (h.face) { n = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (n.dot(D) > 0) n.negate(); } return { O, D, p: h.point.clone(), n, d: h.distance }; }
  function comecar(view, o) {
    if (S) terminar(false); const E = view._engine, T = E.THREE, mid = ObjDet.modeloDe(o), K = kitDe(E), g = new T.Group(), F = FITA[mid]; const ob = JSON.parse(JSON.stringify(o)); ob.med375 = Object.assign(medDe(ob), { ext: 0, incl: 0, trava: false }); ob._mao375 = true;
    S = { view, id: o.id, o, ob, mid, F, g, K, T, A: null, B: null, ext: 0, trava: false, modo: medDe(o).modo || 'dist', lidas: [], hist: [], caminho: 0, para: false, cache: { ext: null, mk: null }, nos: [], recolhe: 0, px: view._camera.x, pz: view._camera.z };
    S.corpo = desenhar(); g.add(S.corpo); if (F) { S.fita = fazerFita(T, F.w); S.gancho = F.rolo ? null : gancho(T, K, F.w); if (S.gancho) S.fita.add(S.gancho); g.add(S.fita); if (F.rolo) { S.haste = grupo((P) => haste(P, K, 0, 0)); g.add(S.haste); } }
    if (mid === 'laser50') { S.pt = new T.Mesh(new T.SphereGeometry(0.004, 10, 8), new T.MeshBasicMaterial({ color: 0xff2020 })); S.fx = new T.Line(new T.BufferGeometry().setAttribute('position', new T.BufferAttribute(new Float32Array(6), 3)), new T.LineBasicMaterial({ color: 0xff3030, transparent: true, opacity: 0.45 })); S.fx.frustumCulled = false; g.add(S.pt, S.fx); }
    g.traverse((x) => { x.raycast = () => {}; }); S.cache.ext = g; E.scene.add(g); esconder(true); ligarTeclas(); hud(); toast('🖐 ' + nomeInst(mid).replace(/^./, (x) => x.toUpperCase()) + ' na mão.');
  }
  const kitDe = (E) => (ObjDet.kit ? ObjDet.kit(E) : null);
  function grupo(fn) { const P = new ObjDet.Pecas(S ? S.T : window.THREE, S.K), g = new S.T.Group(); fn(P); P.finalizar(g); return g; }
  function desenhar() { const T = S.T, P = new ObjDet.Pecas(T, S.K), g = new T.Group(), c = { T, K: S.K, obj: S.ob, mid375: S.mid }, M = medDe(S.ob); if (S.mid === 'laser50') laser(P, c, M); else if (S.mid === 'roda') roda(P, c, M); else if (S.F.rolo) rolo(P, c, M); else caixaTrena(P, c, S.mid, M); P.finalizar(g); g.traverse((x) => { x.raycast = () => {}; }); return g; }
  function redesenhar(p) { S.ob.med375 = Object.assign(medDe(S.ob), p || {}); const v = S.corpo, n = desenhar(); n.position.copy(v.position); n.quaternion.copy(v.quaternion); S.g.remove(v); v.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); S.g.add(n); S.corpo = n; }
  function esconder(sim) { const E = S.view._engine; (E._group ? E._group.children : []).forEach((n) => { if (n.userData.odObjId === S.id) n.visible = !sim; }); }
  function gravarObj(p) { Interacao.gravarObj(S.id, p); const o = ((S.view._map && S.view._map.objects) || []).find((x) => x.id === S.id); try { if (o) S.view._engine.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } }
  function terminar(deixar) {
    if (!S) return; const q = S; desligarTeclas(); let patch = null;
    if (deixar) patch = ondeDeixar(); esconder(false); if (q.g.parent) q.g.parent.remove(q.g); q.g.traverse((x) => { if (x.geometry) x.geometry.dispose(); });
    if (patch) { gravarObj(patch); toast('📏 ' + nomeInst(q.mid).replace(/^./, (x) => x.toUpperCase()) + (patch.med375.ext > 0.05 && q.F ? ' ficou com ' + vg(patch.med375.ext, 2) + ' m de fita, travada.' : ' ficou aqui.')); }
    S = null; hud(null); try { if (window.MapView && MapView._externoMudou) MapView._externoMudou(); } catch (e) { /* ignora */ }
  }
  function ondeDeixar() {
    const alt = (S.view._map && S.view._map.alturaPiso) || 2.8, med = Object.assign(medDe(S.o), { modo: S.modo }); let p, ang = Math.atan2(S.dirH ? S.dirH.z : 1, S.dirH ? S.dirH.x : 0);
    if (S.F && S.A && S.trava && S.B) { p = S.B.clone(); const v = S.A.clone().sub(S.B); med.ext = +S.ext.toFixed(4); med.trava = true; med.incl = +Math.atan2(v.y, Math.hypot(v.x, v.z)).toFixed(5); if (Math.hypot(v.x, v.z) > 1e-3) ang = Math.atan2(v.z, v.x); const b = S.F.rolo ? 0.075 : S.F.cx[0] / 2; p.x -= Math.cos(ang) * b; p.z -= Math.sin(ang) * b; }
    else { const m = mirarPonto(3); if (!m.p || !m.n || m.n.y < 0.5) { toast('Mire uma superfície deitada (chão, mesa) para deixar.', 'error'); p = null; } else p = m.p; if (S.F) { med.ext = 0; med.trava = false; med.incl = 0; } if (S.mid === 'roda') med.ext = +S.caminho.toFixed(2); if (S.mid === 'laser50' && S.valor) { med.leitura = S.valor; med.linhas = S.lidas.map((x) => vg(x, 3)); } }
    if (!p) return { med375: med }; const piso = Math.max(0, Math.floor((p.y + 0.01) / alt)); return { med375: med, x: p.x, y: p.z, piso, elevacao: Math.max(0, p.y - piso * alt), angulo: ang, semY0: true, _naoEmpilhar: true, _elevAuto: false };
  }

  /* ações: clique, trava/encostar (T), recolher/modo/zerar (R), deixar (E), devolver (Esc) */
  function clique() {
    if (!S) return; if (S.mid === 'roda') { S.para = !S.para; som('trava'); return hud(); } if (S.mid === 'laser50') return ler(S.dist);
    if (S.recolhe) return; if (S.trava) { recolher(() => { }); return; }
    if (!S.A) { const m = mirarPonto(3); if (!m.p) return toast('Mire um ponto a até 3 m para prender ' + (S.F.rolo ? 'a haste.' : 'o gancho.'), 'error'); if (S.F.rolo && (!m.n || m.n.y < 0.5)) return toast('A haste é cravada no chão: mire o chão.', 'error'); S.A = m.p; if (S.F.rolo) S.A.y += 0.012; som('clique'); return hud(); }
    travar(true);
  }
  function travar(v) { if (!S || !S.F || !S.A) return; S.trava = v; som('trava'); redesenhar({ trava: v, ext: S.F.rolo ? S.ext : 0 }); hud(); }
  function recolher() { if (!S || !S.F || !S.A || S.recolhe) return; if (S.trava) travar(false); S.recolhe = S.ext; hud(); }
  function ler(d) {
    if (d == null) return toast('Sem retorno do laser: aponte para uma superfície a até 50 m.', 'error'); som('bip'); const m = S.modo, nec = m === 'area' ? 2 : m === 'vol' ? 3 : m === 'pit' ? 2 : 1; if (S.lidas.length >= nec) S.lidas = []; S.lidas.push(d); let tx = vg(d, 3) + ' m';
    if (S.lidas.length === nec) { const L = S.lidas; if (m === 'area') tx = vg(L[0] * L[1], 2) + ' m²'; if (m === 'vol') tx = vg(L[0] * L[1] * L[2], 2) + ' m³'; if (m === 'pit') { const a = Math.max(L[0], L[1]), b = Math.min(L[0], L[1]); tx = vg(Math.sqrt(a * a - b * b), 3) + ' m'; } S.hist.unshift({ m, tx, L: L.slice() }); S.hist.length = Math.min(8, S.hist.length); }
    S.valor = tx; redesenhar({ leitura: tx, modo: m, linhas: S.lidas.map((x) => vg(x, 3)) }); hud();
  }
  function encostar() { if (S.mid !== 'laser50') return S.F && S.A ? travar(!S.trava) : null; const m = mirarPonto(3); if (!m.p || !m.n) return toast('Mire a superfície onde a base vai encostar (até 3 m).', 'error'); const r = raio(m.p.clone().addScaledVector(m.n, 0.006), m.n.clone(), 50); if (!r.p) return toast('Nada em frente a até 50 m.', 'error'); S.fixo = { a: m.p, n: m.n, b: r.p, t: performance.now() }; ler(r.p.distanceTo(m.p)); }
  function teclaR() { if (S.mid === 'roda') { S.caminho = 0; som('clique'); redesenhar({ ext: 0 }); return hud(); } if (S.mid === 'laser50') { const L = ['dist', 'area', 'vol', 'pit']; S.modo = L[(L.indexOf(S.modo) + 1) % 4]; S.lidas = []; S.valor = null; redesenhar({ modo: S.modo, leitura: null, linhas: [] }); return hud(); } recolher(); }

  function quadro(dt) {
    if (!S) return; const v = S.view, E = v._engine; if (!E || !v._camera || !v._running) return terminar(false); const T = S.T, r = E.centerRay(v._camera), O = new T.Vector3(r.origin.x, r.origin.y, r.origin.z), D = new T.Vector3(r.dir.x, r.dir.y, r.dir.z).normalize(), up = new T.Vector3(0, 1, 0), dir = new T.Vector3().crossVectors(D, up); if (dir.lengthSq() < 1e-6) dir.set(1, 0, 0); dir.normalize(); const cima = new T.Vector3().crossVectors(dir, D), hx = new T.Vector3(D.x, 0, D.z); if (hx.lengthSq() < 1e-6) hx.set(1, 0, 0); hx.normalize(); S.dirH = hx;
    const mao = O.clone().addScaledVector(D, 0.42).addScaledVector(dir, 0.17).addScaledVector(cima, -0.15), base = (x, y) => { const z = new T.Vector3().crossVectors(x, y).normalize(), yy = new T.Vector3().crossVectors(z, x); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, yy, z)); };
    if (S.mid === 'roda') {
      const px = v._camera.x, pz = v._camera.z; if (S.px != null && !S.para) { const d = Math.hypot(px - S.px, pz - S.pz); if (d < 1.5 && d > 1e-5) { S.caminho += d; S.giro = (S.giro || 0) + d / RR; } } S.px = px; S.pz = pz;
      const chao = v._camera.y - (v.EYE_HEIGHT || 1.65); S.corpo.position.set(O.x + hx.x * 0.95, S.yRoda == null ? chao : S.yRoda, O.z + hx.z * 0.95); if (!S.tr || performance.now() - S.tr > 120) { S.tr = performance.now(); const h = raio(new T.Vector3(O.x + hx.x * 0.95, O.y, O.z + hx.z * 0.95), new T.Vector3(0, -1, 0), 4); S.yRoda = h.p ? h.p.y : chao; const n = Math.round(S.caminho * 10); if (n !== S.nR) { S.nR = n; redesenhar({ ext: S.caminho }); hud(); } }
      S.corpo.quaternion.copy(base(hx, up)); S.corpo.traverse((x) => { if (x.userData.parte === 'roda375') x.rotation.z = -(S.giro || 0); }); return;
    }
    if (S.mid === 'laser50') {
      const m = mirarPonto(50), fx = S.fixo && performance.now() - S.fixo.t < 4000 ? S.fixo : null, x = fx ? fx.n : D; S.corpo.position.copy(fx ? fx.a.clone().addScaledVector(fx.n, 0.0525) : mao); S.corpo.quaternion.copy(base(x, Math.abs(x.y) > 0.95 ? hx : cima)); const ini = fx ? fx.a : mao.clone().addScaledVector(D, -0.0525), fim = fx ? fx.b : m.p; S.dist = fim ? ini.distanceTo(fim) : null; if (S.dist != null && S.dist < 0.05) S.dist = null; S.pt.visible = S.fx.visible = !!fim;
      if (fim) { S.pt.position.copy(fim); S.pt.scale.setScalar(cl(O.distanceTo(fim) * 0.45, 0.6, 6)); const a = S.fx.geometry.attributes.position, s = S.corpo.position; a.setXYZ(0, s.x, s.y, s.z); a.setXYZ(1, fim.x, fim.y, fim.z); a.needsUpdate = true; } if (!S.th || performance.now() - S.th > 150) { S.th = performance.now(); hud(); } return;
    }
    /* trena e rolo */
    const larg = S.F.rolo ? 0.075 : S.F.cx[0] / 2; if (!S.A) { S.corpo.position.copy(mao); S.corpo.quaternion.copy(base(S.F.rolo ? hx : D, up)); S.ext = 0; const boca = mao.clone().add(new T.Vector3(larg, S.F.rolo ? 0.012 : 0.0055, 0).applyQuaternion(S.corpo.quaternion)); por(boca.clone().addScaledVector(S.F.rolo ? hx : D, 0.018), boca, up); if (S.haste) { const h = mirarPonto(3); S.haste.visible = !!h.p; if (h.p) S.haste.position.copy(h.p); } return; }
    if (S.recolhe) { S.recolhe = Math.max(0, S.recolhe - dt * (S.F.rolo ? 2.2 : 3.6)); if (S.F.rolo) { S.man = (S.man || 0) + dt * 2.2 / 0.07; S.corpo.traverse((x) => { if (x.userData.parte === 'manivela375') x.rotation.z = -S.man; }); } const di = S.A.clone().sub(S.B).normalize(); por(S.B.clone().addScaledVector(di, Math.max(0.02, S.recolhe)), S.B, up); if (S.haste) S.haste.visible = false; if (!S.recolhe) { S.A = S.B = null; S.ext = 0; som('clique'); redesenhar({ ext: 0, trava: false }); } hud(); return; }
    if (!S.trava) {
      const m = mirarPonto(3); let B = m.p ? m.p.clone() : O.clone().addScaledVector(D, 0.7).addScaledVector(cima, -0.12); if (S.esq) { const w = B.clone().sub(S.A), ax = [Math.abs(w.x), Math.abs(w.y), Math.abs(w.z)], i = ax.indexOf(Math.max(...ax)); B = S.A.clone(); B.setComponent(i, B.getComponent(i) + w.getComponent(i)); }
      const w = B.clone().sub(S.A), L = w.length(); S.fim = L > S.F.max; if (L > S.F.max + 3) { toast('A fita acabou: o ' + (S.F.rolo ? 'fim dela' : 'gancho') + ' soltou aos ' + S.F.max + ' m.', 'error'); S.B = S.A.clone().addScaledVector(w, S.F.max / L); S.ext = S.F.max; return recolher(); } if (S.fim) B = S.A.clone().addScaledVector(w, S.F.max / L); S.B = B; S.ext = Math.min(L, S.F.max);
      const di = S.A.clone().sub(B); if (di.lengthSq() < 1e-6) di.copy(hx); di.normalize(); S.corpo.quaternion.copy(base(di, Math.abs(di.y) > 0.98 ? hx : up)); S.corpo.position.copy(B).sub(new T.Vector3(larg, S.F.rolo ? 0.012 : 0.0055, 0).applyQuaternion(S.corpo.quaternion)); por(S.A, B, up); if (S.haste) { S.haste.visible = true; S.haste.position.copy(S.A); } if (!S.th || performance.now() - S.th > 60) { S.th = performance.now(); hud(); }
    }
    function por(a, b, u) { const w = b.clone().sub(a), L = w.length(); if (L < 1e-4) { S.fita.visible = false; return; } S.fita.visible = true; w.normalize(); S.fita.position.copy(a); S.fita.quaternion.copy(base(w, Math.abs(w.y) > 0.98 ? hx : u)); S.fita.userData.por(L); }
  }

  /* ─────────── visor na tela ─────────── */
  function hud(f) {
    let el = document.getElementById('med375-hud'); if (f === null || !S) { if (el) el.remove(); return; } const c = S.view._container, pai = c && (c.querySelector('.view3d-wrap') || c); if (!pai) return;
    if (!el) { el = document.createElement('div'); el.id = 'med375-hud'; el.style.cssText = 'position:absolute;left:50%;top:86px;transform:translateX(-50%);z-index:60;background:rgba(15,23,42,.9);color:#fff;border:1px solid rgba(255,255,255,.18);border-radius:12px;padding:8px 14px;font:13px system-ui;text-align:center;max-width:86%'; el.innerHTML = '<div data-v style="font:800 25px ui-monospace,monospace"></div><div data-s style="opacity:.9"></div><div data-b style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;margin-top:6px"></div>'; pai.appendChild(el);
      ['pointerdown', 'mousedown', 'click'].forEach((t) => el.addEventListener(t, (e) => { e.stopPropagation(); if (t !== 'click') return; const b = e.target.closest('[data-k]'); if (!b || !S) return; ({ c: clique, t: encostar, r: teclaR, e: () => terminar(true), x: () => terminar(false) })[b.dataset.k](); })); }
    let v = '', s = '', bs = [];
    if (S.F) { const L = S.recolhe || S.ext; v = !S.A ? '0,0 cm' : (L >= 1 ? vg(L, 3) + ' m' : vg(L * 100, 1) + ' cm') + '  ·  ' + pol(L); s = !S.A ? (S.F.rolo ? 'Clique no chão para cravar a haste.' : 'Clique para prender o gancho no ponto mirado.') + ' Fita de ' + S.F.max + ' m.' : S.recolhe ? 'recolhendo…' : pol(L, true) + ' · desnível ' + vg(Math.abs(S.A.y - (S.B || S.A).y) * 100, 1) + ' cm · ' + (S.fim ? '⛔ fim da fita (' + S.F.max + ' m)' : S.trava ? '🔒 travada' : '🔓 sem trava: solta, a fita volta'); bs = [['c', !S.A ? (S.F.rolo ? 'Clique: cravar a haste' : 'Clique: prender o gancho') : S.trava ? 'Clique: nova medida' : 'Clique: travar'], S.A && ['t', S.trava ? 'T: soltar a trava' : 'T: travar'], S.A && ['r', S.F.rolo ? 'R: recolher na manivela' : 'R: recolher']]; }
    else if (S.mid === 'roda') { v = vg(Math.floor(S.caminho * 10) / 10, 1) + ' m'; s = (S.para ? '⏸ contador parado' : 'Ande: 1 volta = 1 m') + ' · ' + pol(S.caminho, true); bs = [['c', S.para ? 'Clique: contar' : 'Clique: parar'], ['r', 'R: zerar']]; }
    else { const N = { dist: 'distância', area: 'área (2 leituras)', vol: 'volume (3 leituras)', pit: 'altura indireta (inclinada e reta)' }; v = S.dist == null ? '-.---' : vg(S.dist, 3) + ' m'; s = N[S.modo] + (S.lidas.length ? ' · ' + S.lidas.map((x) => vg(x, 3)).join(' × ') : '') + (S.valor ? ' = <b>' + S.valor + '</b>' : '') + ' · ' + (S.dist == null ? 'sem retorno' : pol(S.dist)) + ' · ±1,5 mm'; bs = [['c', 'Clique: medir'], ['t', 'T: encostar e medir em esquadro'], ['r', 'R: modo']]; }
    bs = bs.filter(Boolean).concat([['e', 'E: deixar aqui'], ['x', 'Esc: devolver']]); el.querySelector('[data-v]').textContent = v; el.querySelector('[data-s]').innerHTML = s; const h = bs.map(([k, t]) => '<button type="button" class="btn sm secondary" data-k="' + k + '">' + t + '</button>').join(''), b = el.querySelector('[data-b]'); if (b._h !== h) { b._h = h; b.innerHTML = h; }
  }
  const campo = (e) => e.target && (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable);
  const kd = (e) => { if (!S || campo(e)) return; if (e.key === 'Shift') S.esq = true; const f = { KeyE: () => terminar(true), KeyR: teclaR, KeyT: encostar, Enter: clique, Escape: () => terminar(false) }[e.code]; if (!f) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) f(); }, ku = (e) => { if (S && e.key === 'Shift') S.esq = false; };
  const travado = () => { const E = S && S.view._engine, cv = E && E.renderer && E.renderer.domElement; return document.pointerLockElement && (document.pointerLockElement === cv || document.pointerLockElement === E.canvas); };
  const ck = (e) => { if (!S || !travado() || e.button) return; e.preventDefault(); e.stopImmediatePropagation(); clique(); }, md = (e) => { if (S && travado()) { e.preventDefault(); e.stopImmediatePropagation(); if (e.button === 2) terminar(false); } };
  function ligarTeclas() { window.addEventListener('keydown', kd, true); window.addEventListener('keyup', ku, true); window.addEventListener('click', ck, true); window.addEventListener('mousedown', md, true); }
  function desligarTeclas() { window.removeEventListener('keydown', kd, true); window.removeEventListener('keyup', ku, true); window.removeEventListener('click', ck, true); window.removeEventListener('mousedown', md, true); }

  /* ─────────── no cenário: puxar, travar, medir em frente ─────────── */
  const ANIM = new Map();   /* fita que volta sozinha (sem trava) */
  function voltar(o) { const M = medDe(o); if (M.ext > 0) ANIM.set(o.id, { o, e: M.ext, t: 0 }); }
  function gravarMed(o, p) { const n = Object.assign(medDe(o), p); Interacao.gravarObj(o.id, { med375: n }); const V = V3(), x = V && V._map && (V._map.objects || []).find((q) => q.id === o.id); if (x) { x.med375 = n; try { V._engine.rebuildObjectIncremental(x); } catch (e) { /* ignora */ } } return n; }
  function medirFrente(o) {
    const V = V3(), E = V._engine, T = E.THREE, a = o.angulo || 0, g = E._group.children.find((x) => x.userData.odObjId === o.id); if (!g) return; const y = g.position.y + 0.0125, D = new T.Vector3(Math.cos(a), 0, Math.sin(a)), A = new T.Vector3(o.x, y, o.y).addScaledVector(D, -0.0525), s0 = S; S = { view: V, id: o.id, cache: { ext: null, mk: null } }; const r = raio(A.clone().addScaledVector(D, 0.11), D, 50); S = s0;
    if (!r.p) return toast('Sem retorno do laser: nada em frente a até 50 m.', 'error'); const d = r.p.distanceTo(A), tx = vg(d, 3) + ' m'; som('bip'); gravarMed(o, { leitura: tx, linhas: [], modo: 'dist' }); toast('📏 ' + tx + ' · ' + pol(d) + ' (da base do medidor até a superfície em frente)');
    const f = new T.Line(new T.BufferGeometry().setFromPoints([A, r.p]), new T.LineBasicMaterial({ color: 0xff3030 })), p = new T.Mesh(new T.SphereGeometry(0.006, 10, 8), new T.MeshBasicMaterial({ color: 0xff2020 })); p.position.copy(r.p); f.raycast = p.raycast = () => {}; E.scene.add(f, p); setTimeout(() => { E.scene.remove(f, p); f.geometry.dispose(); p.geometry.dispose(); }, 4000);
  }
  (function liga(n) {
    const I = window.Interacao, E = window.EnvironmentTimeSystem, CC = window.CatalogoCasa; if (!I || !I.registrar || !E || !E.porQuadro || !CC || !window.ObjDet || !window.MaoItens) { if (n < 300) setTimeout(() => liga(n + 1), 200); return; } if (I._med375) return; I._med375 = true;
    const R = {}; [['trena5', 'Trena de 5 m (fita de 19 mm, trava e gancho)'], ['trena10', 'Trena de 10 m (fita de 25 mm)'], ['trena15', 'Trena de 15 m (fita de 25 mm)']].forEach(([k, t]) => { const [w, h, d] = FITA[k].cx; R[k] = { rotulo: t, w, d, h, build: construir, semProto353: true }; });
    R.rolo30 = { rotulo: 'Rolo de fita de 30 m com manivela e haste de cravar', w: 0.42, d: 0.1, h: 0.22, build: construir, semProto353: true }; R.roda = { rotulo: 'Roda de medição (1 m por volta, contador)', w: 0.75, d: 0.12, h: 1.12, build: construir, semProto353: true }; R.laser50 = { rotulo: 'Medidor de distância a laser (5 cm a 50 m)', w: 0.105, d: 0.046, h: 0.026, build: construir, semProto353: true };
    CC.reg('medir375', { rotulo: 'Instrumento de medida (trenas de 5, 10 e 15 m, rolo com haste, roda, laser)', icone: '📏', cat: 'ferramentas', mao: true, nomeMao: 'o instrumento de medida', padrao: 'trena5', modelos: R,
      painelExtra: (o) => { const mid = ObjDet.modeloDe(o), F = FITA[mid], M = medDe(o); return '<div class="map-panel-section"><div class="map-panel-section-title">📏 Medida</div>' + (F ? '<label class="map-panel-field"><span>Fita para fora (cm, até ' + F.max * 100 + ')</span><input type="number" data-m375="ext" min="0" max="' + F.max * 100 + '" step="0.1" value="' + +(M.ext * 100).toFixed(1) + '"></label><label class="map-panel-field"><span>Inclinação da fita (°)</span><input type="number" data-m375="incl" min="-90" max="90" step="1" value="' + +(M.incl * 180 / Math.PI).toFixed(1) + '"></label><div style="font-size:12px;opacity:.85">Lê ' + vg(M.ext * 100, 1) + ' cm = ' + pol(M.ext) + '. A fita estendida fica com a trava; em 0 ela está recolhida.</div>' : '<div style="font-size:13px"><b>' + (mid === 'roda' ? vg(M.ext, 1) + ' m no contador' : M.leitura || 'sem leitura') + '</b></div>') + '<div style="font-size:11.5px;opacity:.75;margin-top:4px">Ver em 3D: mire e aperte E → medir.</div></div>'; },
      wireExtra: (p, o, ctx, salvar) => p.querySelectorAll('[data-m375]').forEach((i) => i.addEventListener('change', () => { const F = FITA[ObjDet.modeloDe(o)], v = parseFloat(i.value) || 0, M = medDe(o); if (i.dataset.m375 === 'ext') { M.ext = cl(v / 100, 0, F.max); M.trava = M.ext > 0; if (v / 100 > F.max) { i.value = F.max * 100; toast('A fita desta vai até ' + F.max + ' m.', 'error'); } } else M.incl = cl(v, -90, 90) * Math.PI / 180; salvar({ med375: M }); })) });
    (window.SEM_CAIXA375 = window.SEM_CAIXA375 || {}).medir375 = (o) => (o.med375 && o.med375.ext > 0.05 ? 60 : 8);
    const eh = (m, d) => m && m.obj && m.obj.tipo === 'medir375' && m.dist < (d || 3) && !S;
    I.registrar({ id: 'medir375', prioridade: 30, alvo(m, view) { if (!eh(m)) return null; return { rotulo: 'medir com ' + nomeInst(ObjDet.modeloDe(m.obj)), executar: () => comecar(view, m.obj) }; } });
    I.registrar({ id: 'medir375-trava', prioridade: 29, alvo(m) { if (!eh(m)) return null; const mid = ObjDet.modeloDe(m.obj), M = medDe(m.obj); if (mid === 'laser50') return { rotulo: 'medir a distância em frente a ele', executar: () => medirFrente(m.obj) }; if (!FITA[mid] || !(M.ext > 0.05)) return null; return { rotulo: mid === 'rolo30' ? 'recolher a fita na manivela' : 'soltar a trava (a mola recolhe a fita)', executar: () => voltar(m.obj) }; } });
    E.porQuadro.push(() => { const n = performance.now(), d = Math.min(0.5, (n - (som.t || n)) / 1000); som.t = n; try { quadro(d); } catch (e) { console.warn('[375ª] medir', e); terminar(false); } if (ANIM.size) ANIM.forEach((a, id) => { a.e = Math.max(0, a.e - d * 3); a.t += d; if (a.t > 0.09 || !a.e) { a.t = 0; gravarMed(a.o, { ext: a.e, trava: false }); } if (!a.e) { ANIM.delete(id); som('clique'); } }); });
  })(0);
  window.Medir375 = { get S() { return S; }, comecar, terminar, clique, encostar, teclaR, pol, medirFrente, FITA, fazerFita };
})();
