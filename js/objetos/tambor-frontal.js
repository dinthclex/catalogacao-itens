/* =====================================================================================================================
 * js/objetos/tambor-frontal.js — [262ª rodada, 20/10/2026] TAMBOR DE VERDADE para máquinas de abertura frontal (window.TamborFrontal).
 *
 * Pedidos (verbatim): "As máquinas de lavar do objeto Lavanderia devem ter tambor que gira de verdade, tampa de vidro e água de verdade" e
 * "A lavadora e a secadora com tambor deitado estão com z-fighting nas tampas. Devem ter tambores que giram de verdade."
 *
 * Causa do z-fighting: o corpo era uma caixa MACIÇA e, na frente, um disco preto encostado na face da caixa (mesmo plano) + o vidro da porta
 * por cima; o tambor ficava DENTRO da caixa (invisível). Agora, peças compartilhadas pela lavadora/secadora dos Eletrodomésticos e pelas
 * máquinas da Lavanderia (loja, avulsas e torre):
 *   • corpo(P, K, opc): gabinete oco — laterais, tampo, base, fundo e PAINEL FRONTAL COM FURO REDONDO (ExtrudeGeometry com buraco: nenhuma
 *     face coplanar), fole de borracha (gaxeta) e TANQUE (cuba) escuro visto por dentro (BackSide);
 *   • porta(Q, K, r, opc): aro + VIDRO CONVEXO (calota esférica que entra no fole, como nas máquinas reais) + puxador — fora do plano do painel;
 *   • partes(T, opc): grupo vivo (não fundido) no centro da boca: TAMBOR inox perfurado com 3 aletas (levantadores), fundo estampado e aro, que
 *     GIRA; ROUPAS que rolam (sobem com o tambor até ~95° e caem — "tumbling"; na centrifugação grudam na parede e giram junto); ÁGUA de
 *     verdade: segmento circular extrudado com o nível certo (só a parte de baixo do tambor deitado), superfície com espuma, que balança e é
 *     arrastada no sentido do giro; luz morna na secagem;
 *   • atualizar(tf, dt, { w, rot, nivel, espuma, secar, porta }): avança tudo (nível suavizado; geometria da água trocada por faixas de 2,5 %).
 * Medidas de referência: lavadora industrial 11 kg — tambor Ø 620 × 350 mm, 105 L, lavagem 49 rpm, centrifugação 1075 rpm (400 G), boca
 * Ø 410 mm; doméstica 11 kg — tambor Ø ≈ 500 mm, ≈ 65 L; água visível na lavagem ≈ 1/4 a 1/3 do diâmetro.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const CACHE = new WeakMap();   /* T → { mats, texs, geos } */
  function C(T) { let c = CACHE.get(T); if (!c) { c = { mats: new Map(), geos: new Map() }; CACHE.set(T, c); } return c; }
  function canvasTex(T, chave, w, h, fn) {
    const c = C(T); if (c.mats.has('tx:' + chave)) return c.mats.get('tx:' + chave); const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h);
    const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; c.mats.set('tx:' + chave, t); return t;
  }
  function mat(T, chave, criar) { const c = C(T); if (!c.mats.has(chave)) { const m = criar(); m.userData.odCompartilhado = true; c.mats.set(chave, m); } return c.mats.get(chave); }
  const texFuros = (T) => canvasTex(T, 'furos', 256, 128, (g, w, h) => { g.fillStyle = '#d4d8dd'; g.fillRect(0, 0, w, h); g.fillStyle = '#3f4650'; for (let y = 5; y < h; y += 10) for (let x = (y / 10 % 2) * 5 + 2; x < w; x += 10) { g.beginPath(); g.arc(x, y, 1.7, 0, TAU); g.fill(); } });
  const texFundo = (T) => canvasTex(T, 'fundo', 128, 128, (g, w, h) => { const cx = w / 2, cy = h / 2; g.fillStyle = '#c7ccd2'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8b939c'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(cx, cy, 14 + i * 16, 0, TAU); g.stroke(); } g.fillStyle = '#3f4650'; for (let a = 0; a < 24; a++) for (let r = 20; r < 60; r += 9) { const t = a * TAU / 24 + r * 0.02; g.beginPath(); g.arc(cx + Math.cos(t) * r, cy + Math.sin(t) * r, 1.6, 0, TAU); g.fill(); } });
  const texEspuma = (T) => canvasTex(T, 'espuma', 128, 64, (g, w, h) => { g.clearRect(0, 0, w, h); for (let i = 0; i < 260; i++) { const x = Math.random() * w, y = Math.random() * h, r = 1 + Math.random() * 4; g.fillStyle = 'rgba(255,255,255,' + (0.35 + Math.random() * 0.5).toFixed(2) + ')'; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); } });
  const M = {
    drum: (T) => mat(T, 'drum', () => new T.MeshStandardMaterial({ map: texFuros(T), metalness: 0.75, roughness: 0.32, side: T.DoubleSide })),
    fundo: (T) => mat(T, 'fundoDrum', () => new T.MeshStandardMaterial({ map: texFundo(T), metalness: 0.7, roughness: 0.35, side: T.DoubleSide })),
    aleta: (T) => mat(T, 'aleta', () => new T.MeshStandardMaterial({ color: 0xe5e7eb, metalness: 0.4, roughness: 0.45 })),
    agua: (T) => mat(T, 'agua', () => new T.MeshStandardMaterial({ color: 0x5aa9e6, emissive: 0x0b3b66, emissiveIntensity: 0.25, roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.58, depthWrite: false })),
    espuma: (T) => mat(T, 'espuma', () => new T.MeshStandardMaterial({ map: texEspuma(T), transparent: true, opacity: 0.9, depthWrite: false, roughness: 0.9 })),
    cuba: (T) => mat(T, 'cuba', () => new T.MeshStandardMaterial({ color: 0x2b3038, roughness: 0.7, metalness: 0.2, side: T.BackSide })),
    calor: (T) => mat(T, 'calor', () => new T.MeshBasicMaterial({ color: 0xff8a3d, transparent: true, opacity: 0, depthWrite: false })),
  };
  const CORES = [0xdc2626, 0x2563eb, 0xfacc15, 0x16a34a, 0xf472b6, 0xf8fafc, 0x7c3aed];

  /** Gabinete oco com boca redonda (frente +z). opc: { W, H, D, yc, r, mat, y0, esp, cuba (profundidade da cuba), K } — usa P.caixa/P.add/P.toro/P.cil */
  function corpo(P, K, opc) {
    const T = P.T || opc.T, W = opc.W, H = opc.H, D = opc.D, yc = opc.yc, r = opc.r, y0 = opc.y0 || 0, e = opc.esp || 0.018, m = opc.mat, zf = D / 2;
    P.caixa(e, H - 0.02, D - 0.02, -W / 2 + e / 2, y0 + H / 2, -0.01, m); P.caixa(e, H - 0.02, D - 0.02, W / 2 - e / 2, y0 + H / 2, -0.01, m);
    P.caixa(W, e, D, 0, y0 + H - e / 2, 0, m, { r: 0.01 }); P.caixa(W - 2 * e, 0.05, D - 0.02, 0, y0 + 0.025, -0.01, K.plastico ? K.plastico(0x374151) : m); P.caixa(W - 2 * e, H - 0.07, e, 0, y0 + H / 2 + 0.01, -D / 2 + e / 2, m);
    /* painel frontal com furo (extrusão de 15 mm: as bordas do furo também têm faces) */
    const sh = new T.Shape(); sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(W / 2, H - e); sh.lineTo(-W / 2, H - e); sh.lineTo(-W / 2, 0);
    const furo = new T.Path(); furo.absarc(0, yc - y0, r + 0.012, 0, TAU, true); sh.holes.push(furo);
    const geo = new T.ExtrudeGeometry(sh, { depth: 0.015, bevelEnabled: false, curveSegments: 28 }); P.add(geo, m, 0, y0, zf - 0.016, {});
    /* fole (gaxeta) e cuba vista por dentro */
    P.toro(r + 0.006, 0.022, 0, yc, zf - 0.004, K.borracha ? K.borracha() : K.plastico(0x111827), { seg: 36, segT: 8 });
    const prof = opc.cuba || Math.min(D - 0.12, 0.5);
    P.add(new T.CylinderGeometry(r + 0.004, r + 0.004, 0.07, 32, 1, true), K.borracha ? K.borracha() : K.plastico(0x111827), 0, yc, zf - 0.05, { rx: Math.PI / 2 });
    /* [363ª E] z-fighting no fundo do tambor: o fundo da cuba ficava no MESMO plano do fundo do tambor (zf − 0,1 − prof); agora a cuba vai 2 cm
       mais para trás */
    P.add(new T.CylinderGeometry(opc.rTambor + 0.03, opc.rTambor + 0.03, prof + 0.04, 32, 1, false), M.cuba(T), 0, yc, zf - 0.1 - prof / 2, { rx: Math.PI / 2 });
    return { prof };
  }
  /** Porta com aro e vidro convexo — conteúdo no referencial da dobradiça (dx = distância da dobradiça ao centro). Frente +z. */
  function porta(Q, K, r, opc) {
    const T = Q.T || opc.T, dx = opc.dx != null ? opc.dx : r + 0.04, aro = opc.inox ? (K.cromo ? K.cromo() : K.metal(0xd1d5db, 0.2)) : K.plastico(opc.corAro || 0xe5e7eb, 0.35), th = 0.95, Rb = (r - 0.015) / Math.sin(th), fundo = Rb * (1 - Math.cos(th));
    Q.toro(r + 0.012, 0.03, dx, 0, 0.03, aro, { seg: 40, segT: 10 }); Q.toro(r - 0.012, 0.014, dx, 0, 0.012, K.plastico(0x9ca3af, 0.4), { seg: 36, segT: 6 });
    const vid = new T.SphereGeometry(Rb, 36, 10, 0, TAU, 0, th); Q.add(vid, K.vidro(0xdbeafe, opc.opac != null ? opc.opac : 0.16), dx, 0, Rb * Math.cos(th) + 0.012, { rx: -Math.PI / 2 });
    Q.caixa(0.035, 0.11, 0.03, dx + r + 0.03, 0, 0.045, K.plastico(0x94a3b8)); Q.caixa(0.02, 0.06, 0.015, dx + r + 0.045, 0, 0.065, K.plastico(0x475569));
    Q.caixa(0.04, 0.07, 0.03, 0.005, 0.12, 0.02, K.metal ? K.metal(0x9ca3af, 0.4) : aro); Q.caixa(0.04, 0.07, 0.03, 0.005, -0.12, 0.02, K.metal ? K.metal(0x9ca3af, 0.4) : aro);   /* dobradiças */
    return { fundo };
  }
  /** geometria da água: segmento circular (de baixo até a altura h = n·2r) extrudado ao longo de z (centrado) */
  function geoAgua(T, r, prof, k) {
    const c = C(T), chave = 'ag:' + r.toFixed(3) + ':' + prof.toFixed(3) + ':' + k; if (c.geos.has(chave)) return c.geos.get(chave);
    const n = k / 40, h = Math.max(0.004, n * 2 * r), yTop = -r + h, a = Math.acos(cl(yTop / r, -1, 1)), sh = new T.Shape();
    sh.moveTo(-Math.sin(a) * r, yTop); sh.absarc(0, 0, r, Math.PI / 2 + a, Math.PI / 2 - a + TAU, false); sh.lineTo(-Math.sin(a) * r, yTop);
    const g = new T.ExtrudeGeometry(sh, { depth: prof, bevelEnabled: false, curveSegments: 28 }); g.translate(0, 0, -prof / 2); g.userData.compartilhado = true; c.geos.set(chave, g); return g;
  }
  /** Partes vivas: grupo no centro da boca (0, yc, zFrente). opc: { r (tambor), prof, secadora } */
  function partes(T, opc) {
    const r = opc.r, prof = opc.prof, g = new T.Group(); g.name = 'tamborFrontal';
    const centro = new T.Group(); centro.position.z = -0.1 - prof / 2; g.add(centro);
    const tambor = new T.Group(); centro.add(tambor);
    const casca = new T.Mesh(new T.CylinderGeometry(r, r, prof, 36, 1, true), M.drum(T)); casca.rotation.x = Math.PI / 2; tambor.add(casca);
    const fundo = new T.Mesh(new T.CircleGeometry(r, 36), M.fundo(T)); fundo.position.z = -prof / 2; tambor.add(fundo);
    const lip = new T.Mesh(new T.TorusGeometry(r - 0.004, 0.012, 6, 36), M.aleta(T)); lip.position.z = prof / 2; tambor.add(lip);
    for (let i = 0; i < 3; i++) { const a = i * TAU / 3, al = new T.Mesh(new T.BoxGeometry(0.035, opc.secadora ? 0.06 : 0.07, prof * 0.92), M.aleta(T)); al.position.set(Math.sin(a) * (r - 0.03), -Math.cos(a) * (r - 0.03), 0); al.rotation.z = a; tambor.add(al); }
    /* água + espuma (não giram com o tambor) */
    const agua = new T.Group(); centro.add(agua); const am = new T.Mesh(geoAgua(T, r - 0.006, prof * 0.96, 0), M.agua(T)); am.renderOrder = 2; agua.add(am); agua.visible = false;
    const em = M.espuma(T).clone(); em.map = M.espuma(T).map.clone(); em.map.needsUpdate = true; const esp = new T.Mesh(new T.PlaneGeometry(1, prof * 0.92), em);   /* material próprio: opacidade e deslocamento por máquina */ esp.rotation.x = -Math.PI / 2; esp.renderOrder = 3; esp.visible = false; esp.scale.x = 0.01; agua.add(esp);   /* [360ª] começa escondida e estreita: antes, até o 1º quadro de animação, era um plano de 1 m de largura saindo pelos lados da máquina */
    /* roupas: peças amassadas (esferas achatadas e "panos") */
    const roupas = []; const nR = opc.secadora ? 5 : 6;
    for (let i = 0; i < nR; i++) { const cor = CORES[(((i + (opc.semente || 0)) % CORES.length) + CORES.length) % CORES.length] /* [378ª] semente negativa (loja à esquerda da origem) dava cor indefinida */, m = mat(T, 'roupa' + cor, () => new T.MeshStandardMaterial({ color: cor, roughness: 0.95 })); const geo = i % 2 ? new T.SphereGeometry(0.07, 10, 7) : new T.BoxGeometry(0.16, 0.05, 0.12); const ms = new T.Mesh(geo, m); ms.scale.set(1, i % 2 ? 0.55 : 1, 1); centro.add(ms);
      roupas.push({ ms, fi: (i - nR / 2) * 0.22, rad: r - 0.07, z: -prof / 2 + 0.08 + (i / nR) * (prof - 0.16), cai: 0, lim: 1.35 + (i % 3) * 0.25, gir: Math.random() * TAU }); }
    const calor = new T.Mesh(new T.CircleGeometry(r * 0.9, 24), M.calor(T).clone()); calor.position.z = -prof / 2 + 0.01; centro.add(calor);
    g.traverse((x) => { if (x.isMesh) { x.castShadow = false; x.receiveShadow = false; } });
    /* [378ª] "partes voando": até o primeiro quadro as roupas ficavam todas juntas no CENTRO do tambor (no ar); nascem no fundo dele */
    roupas.forEach((p) => { p.ms.position.set(Math.sin(p.fi) * p.rad, Math.max(-r + 0.05, -Math.cos(p.fi) * p.rad), p.z); p.ms.rotation.z = p.fi; });
    return { g, centro, tambor, agua, am, esp, roupas, calor, r: r - 0.006, prof: prof * 0.96, T, nivel: 0, k: 0, t: 0, w: 0 };
  }
  /** Avança um quadro. o: { w (rad/s do tambor; usado nas roupas e na água), rot (ângulo absoluto opcional), nivel (0..0,45 do diâmetro), espuma 0..1, secar } */
  function atualizar(tf, dt, o) {
    if (!tf) return; dt = Math.min(0.1, dt || 0.016); tf.t += dt; const w = o.w || 0; tf.w = w;
    if (o.rot != null) tf.tambor.rotation.z = o.rot; else tf.tambor.rotation.z += w * dt;
    /* água: nível suavizado; geometria por faixa de 2,5 % */
    const alvo = cl(o.nivel || 0, 0, 0.45); tf.nivel += (alvo - tf.nivel) * Math.min(1, dt * 1.2); const k = Math.round(tf.nivel * 40);
    if (k !== tf.k) { tf.k = k; if (k > 0) tf.am.geometry = geoAgua(tf.T, tf.r, tf.prof, k); }
    tf.agua.visible = tf.nivel > 0.012;
    if (tf.agua.visible) {
      const h = tf.nivel * 2 * tf.r, yTop = -tf.r + h, corda = 2 * Math.sqrt(Math.max(0, tf.r * tf.r - yTop * yTop)); tf.esp.visible = (o.espuma || 0) > 0.05; tf.esp.position.y = yTop + 0.002; tf.esp.scale.x = Math.max(0.01, corda * 0.96); tf.esp.material.opacity = 0.9 * cl(o.espuma || 0, 0, 1);
      const arrasto = cl(-w * 0.035, -0.32, 0.32), onda = Math.sin(tf.t * 3.1) * 0.04 * Math.min(1, Math.abs(w) / 3) + Math.sin(tf.t * 1.3) * 0.015; tf.agua.rotation.z += ((arrasto + onda) - tf.agua.rotation.z) * Math.min(1, dt * 3);
      if (tf.esp.material.map) tf.esp.material.map.offset.x = (tf.esp.material.map.offset.x + w * dt * 0.05) % 1;
    }
    /* roupas: sobem presas às aletas e caem (lavagem/secagem); na centrifugação ficam na parede girando junto */
    const centrif = Math.abs(w) > 12, piso = -tf.r + 0.06, emAgua = tf.agua.visible ? -tf.r + tf.nivel * 2 * tf.r : -9;
    tf.roupas.forEach((p, i) => {
      if (centrif) { p.fi += w * dt; p.rad += ((tf.r - 0.05) - p.rad) * Math.min(1, dt * 4); p.cai = 0; }
      else if (Math.abs(w) > 0.3) {
        if (p.cai > 0) { p.cai -= dt; p.fi *= Math.max(0, 1 - dt * 7); p.rad += ((tf.r * 0.55) - p.rad) * Math.min(1, dt * 6); if (p.cai <= 0) p.rad = tf.r - 0.07; }
        else { p.fi += w * dt * 0.95; p.rad += ((tf.r - 0.07) - p.rad) * Math.min(1, dt * 5); if (Math.abs(p.fi) > p.lim) { p.cai = 0.35 + (i % 3) * 0.08; } }
      } else { p.fi += (((i - tf.roupas.length / 2) * 0.22) - p.fi) * Math.min(1, dt * 1.5); p.rad += ((tf.r - 0.07) - p.rad) * Math.min(1, dt * 2); }
      let x = Math.sin(p.fi) * p.rad, y = -Math.cos(p.fi) * p.rad; if (!centrif && y < piso) y = piso; if (!centrif && emAgua > y) y += Math.sin(tf.t * 2 + i) * 0.01;
      p.ms.position.set(x, y, p.z + Math.sin(tf.t * 0.7 + i) * 0.015); p.gir += (Math.abs(w) > 0.3 ? 2.2 : 0) * dt; p.ms.rotation.set(p.gir * 0.7, p.gir, p.fi);
    });
    tf.calor.material.opacity += ((o.secar && Math.abs(w) > 0.3 ? 0.22 + 0.05 * Math.sin(tf.t * 2) : 0) - tf.calor.material.opacity) * Math.min(1, dt * 2);
  }
  function descartar(tf) { if (!tf) return; tf.g.traverse((x) => { if (x.isMesh && x.geometry && !(x.geometry.userData && x.geometry.userData.compartilhado)) x.geometry.dispose(); }); try { tf.esp.material.map.dispose(); tf.esp.material.dispose(); tf.calor.material.dispose(); } catch (e) { /* ignora */ } if (tf.g.parent) tf.g.parent.remove(tf.g); }
  window.TamborFrontal = { corpo, porta, partes, atualizar, descartar, geoAgua };
})();
