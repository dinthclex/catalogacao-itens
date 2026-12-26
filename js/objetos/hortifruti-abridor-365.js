/* =====================================================================================================================
 * js/objetos/hortifruti-abridor-365.js — [365ª rodada, lote 7] VERDURAS, LEGUMES E ABRIDORES DE LATA (window.Hortifruti365)
 *
 * Pedido: "Sobre novos objetos, verduras e legumes. Faça os que ainda não tem no catálogo. Coloque características o suficiente no modelo
 * de cada um para que possa se reconhecer o que é. Cuide o z-fighting e não deixe partes voando nem apenas sobrepostas, mas sim fazendo
 * parte do modelo. Pesquise sobre como representar as suas texturas de forma procedural e, nas cores, cores que melhor representem cada um."
 * + "Sobre um novo objeto, abridor de latas. Pesquise sobre tipos, formatos, modelos, medidas. Implemente alguns tipos no catálogo."
 *
 * Já existiam (tipo "legume"): cebola, alho, cenoura, batata, aipim e couve-manteiga. Novos:
 *  • tipo "verdura365" — Folhosas: repolho, alface, espinafre, rúcula, agrião, acelga, chicória · Flores: brócolis, couve-flor, alcachofra ·
 *    Hastes/talos: aipo (salsão), aspargo, palmito, ruibarbo.
 *  • tipo "legume365" — Frutos: tomate, pepino, abobrinha, berinjela, pimentão (verde/vermelho/amarelo), chuchu, abóbora, quiabo, vagem ·
 *    Raízes: beterraba, rabanete, nabo, batata-doce · Tubérculos: inhame, cará · Bulbos: alho-poró, erva-doce (funcho).
 *  • tipo "abridor-lata365" — de ponta (bico de papagaio), de borboleta com rodinha de corte, "chave de igreja", militar P-38 dobrável e elétrico.
 *
 * Como (nota de pesquisa 238): formas de TORNO deformadas (gomos do tomate e da abóbora, 4 lóbulos do pimentão, 5 sulcos do chuchu, quinas
 * do quiabo), FOLHAS como malhas curvas (contorno, concha, ondulado da borda, curvatura ao longo) — cada folha nasce DENTRO do miolo/talo, para
 * não ficar solta nem só encostada; TEXTURAS feitas em canvas (nervuras com a nervura central mais clara, sardas, listras, pintas, anéis,
 * lenticelas, pelos) e cores medidas de fotos de feira. Sem faces coincidentes: camadas sempre com folga ≥ 1 mm ou interpenetrando.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.Hortifruti365) return;
  const TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  function rnd(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; }; }

  /* ═════════════ geometria ═════════════ */
  /** torno (eixo Y) com deformação f(x, y, z, r, th, v) → [x, y, z] */
  function torno(T, pts, seg, f) {
    if (pts.length > 3 && pts.length < 12) pts = new T.SplineCurve(pts.map((p) => new T.Vector2(p[0], p[1]))).getPoints(13).map((q) => [q.x, q.y]);   /* [378ª] contorno arredondado (beterraba, rabanete, nabo e outros saíam com quinas) */
    const g = new T.LatheGeometry(pts.map((p) => new T.Vector2(Math.max(0.0001, p[0]), p[1])), Math.min(24, seg || 24)), p = g.attributes.position, uv = g.attributes.uv;
    if (f) for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z), th = Math.atan2(x, z), q = f(x, y, z, r, th, uv.getY(i)); p.setXYZ(i, q[0], q[1], q[2]); }
    g.computeVertexNormals();
    { const nn = g.attributes.normal, np = pts.length, ult = p.count - np; for (let j = 0; j < np; j++) { const x = nn.getX(j) + nn.getX(ult + j), y = nn.getY(j) + nn.getY(ult + j), z = nn.getZ(j) + nn.getZ(ult + j), l = Math.hypot(x, y, z) || 1; nn.setXYZ(j, x / l, y / l, z / l); nn.setXYZ(ult + j, x / l, y / l, z / l); } }   /* [378ª] sem o risco de luz na emenda */
    return g;
  }
  /** folha: comprimento em +Y, largura em X, face em +Z; curva > 0 dobra a ponta para +Z */
  function folha(T, o) {
    const nx = o.nx || 6, ny = o.ny || 12, g = new T.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i) + 0.5, v = p.getY(i) + 0.5, e = (u - 0.5) * 2;
      let wf = o.forma ? o.forma(v) : Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + v * 0.94)), 0.75);
      if (o.pec) wf *= v < o.pec ? 0.12 : Math.pow(Math.sin(Math.PI * Math.min(1, (v - o.pec) / (1 - o.pec) * 0.94 + 0.06)), 0.75) / Math.max(0.12, wf);
      if (o.lobos) wf *= 0.5 + 0.5 * Math.abs(Math.sin(v * o.lobos * Math.PI));
      if (o.dentes) wf *= 1 - 0.14 * (0.5 + 0.5 * Math.sin(v * o.dentes * TAU));
      const x = e * 0.5 * o.W * wf;
      const z = (o.concha || 0) * e * e * o.W * 0.5 * wf + (o.ondas || 0) * e * e * Math.sin(v * (o.freq || 8) * Math.PI + e * 2.2) * wf + (o.torcao || 0) * e * v;
      const s = v * o.L, k = o.curva || 0; let y = s, zz = z; if (k) { const a = k * s; y = Math.sin(a) / k - z * Math.sin(a); zz = (1 - Math.cos(a)) / k + z * Math.cos(a); }
      p.setXYZ(i, x, y, zz);
    }
    g.computeVertexNormals(); return g;
  }
  /** coloca a folha: base em (x, y, z), apontando para o azimute az (0 = +Z) com elevação el (rad, 0 = deitada, π/2 = em pé) e giro próprio rl */
  function por(g, x, y, z, az, el, rl) { if (rl) g.rotateY(rl); g.rotateX(Math.PI / 2 - el); g.rotateY(az); g.translate(x, y, z); return g; }

  /* ═════════════ texturas procedurais (canvas) ═════════════ */
  const hx = (c) => '#' + (c >>> 0).toString(16).padStart(6, '0');
  function mix(a, b, t) { const A = [(a >> 16) & 255, (a >> 8) & 255, a & 255], B = [(b >> 16) & 255, (b >> 8) & 255, b & 255]; return 'rgb(' + A.map((x, i) => Math.round(x + (B[i] - x) * t)).join(',') + ')'; }
  function texFolha(K, T, nome, base, ponta, nerv, o) {
    o = o || {};
    return K.textura('hf365_' + nome, (g, w, h) => {
      const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, hx(base)); gr.addColorStop(1, hx(ponta)); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      const r = rnd(nome.length * 97 + 3); for (let i = 0; i < 400; i++) { g.fillStyle = 'rgba(' + (r() < 0.5 ? '255,255,255,' : '0,0,0,') + (0.03 + r() * 0.05) + ')'; g.fillRect(r() * w, r() * h, 2 + r() * 4, 2 + r() * 4); }
      g.strokeStyle = hx(nerv); g.lineCap = 'round';
      g.lineWidth = o.central || 7; g.beginPath(); g.moveTo(w / 2, h); g.lineTo(w / 2, h * 0.02); g.stroke();   /* nervura central */
      g.lineWidth = o.lat || 2.2; const n = o.n || 9; for (let i = 1; i <= n; i++) { const y = h - (i / (n + 1)) * h * 0.98; [-1, 1].forEach((s) => { g.beginPath(); g.moveTo(w / 2, y); g.quadraticCurveTo(w / 2 + s * w * 0.18, y - h * 0.04, w / 2 + s * w * 0.48, y - h * (o.inc || 0.1)); g.stroke(); }); }
      if (o.bolhas) for (let i = 0; i < 240; i++) { g.fillStyle = 'rgba(255,255,255,0.07)'; g.beginPath(); g.arc(r() * w, r() * h, 2 + r() * 5, 0, TAU); g.fill(); }
    }, 128, 256, { roughness: o.rough || 0.62, side: T.DoubleSide });
  }
  function texCasca(K, nome, fn, w, h, ex) { return K.textura('hc365_' + nome, fn, w || 128, h || 128, Object.assign({ roughness: 0.55 }, ex || {})); }
  const sardas = (g, w, h, cor, n, a, seed) => { const r = rnd(seed || 7); for (let i = 0; i < n; i++) { g.fillStyle = cor.replace('A', (a * (0.4 + r() * 0.6)).toFixed(3)); g.beginPath(); g.ellipse(r() * w, r() * h, 0.6 + r() * 1.8, 0.6 + r() * 1.8, 0, 0, TAU); g.fill(); } };
  const listras = (g, w, h, cor, n, larg) => { g.fillStyle = cor; for (let i = 0; i < n; i++) { const x = (i + 0.5) / n * w; g.beginPath(); for (let y = 0; y <= h; y += 8) g.lineTo(x + Math.sin(y * 0.05 + i) * 2, y); for (let y = h; y >= 0; y -= 8) g.lineTo(x + larg + Math.sin(y * 0.05 + i) * 2, y); g.fill(); } };
  const lisa = (K, nome, cor, ex) => texCasca(K, nome, (g, w, h) => { g.fillStyle = hx(cor); g.fillRect(0, 0, w, h); sardas(g, w, h, 'rgba(255,255,255,A)', 60, 0.05, 3); sardas(g, w, h, 'rgba(0,0,0,A)', 60, 0.05, 5); }, 64, 64, ex);

  /* ═════════════ VERDURAS ═════════════ */
  function verdura(P, c, k) {
    const { K, T } = c, r = rnd(k.length * 131 + 7);
    if (k === 'repolho') {
      /* [378ª] "partes incoerentes": as folhas de fora nasciam dentro da cabeça e só as beiradas saíam, como aletas em pé. Agora cada folha é um pedaço de
         casca que abraça a cabeça, uma por cima da outra, com a borda de cima virada para fora. */
      const m = texFolha(K, T, 'repolho', 0xcfe3a6, 0xa6c97a, 0xeef6d8, { central: 9, lat: 3, n: 7, inc: 0.18 }), mv = texFolha(K, T, 'repolho-fora', 0x9cc46c, 0x7dab4f, 0xe3efc6, { central: 9, lat: 3, n: 7, inc: 0.18 });
      const casca = (az, larg, t0, t1, lev, aba, sm) => { const g = new T.PlaneGeometry(1, 1, 9, 8), p = g.attributes.position;
        for (let i = 0; i < p.count; i++) { const e = p.getX(i) * 2, v = p.getY(i) + 0.5, th = t0 + (t1 - t0) * v, fo = Math.pow(Math.sin(Math.PI * Math.min(1, 0.12 + v * 0.74)), 0.6), an = az + e * larg * fo, d = lev + aba * v * v * v + 0.003 * e * e * v + Math.sin(e * 8 + sm) * 0.003 * v * v + Math.sin(v * 10 + sm * 2) * 0.0015 * e, R = (0.074 + d) * Math.sin(th); p.setXYZ(i, Math.sin(an) * R, 0.08 + (0.068 + d) * Math.cos(th), Math.cos(an) * R); }
        g.computeVertexNormals(); return g; };
      { const g = new T.SphereGeometry(1, 18, 12); g.scale(0.074, 0.068, 0.074); P.add(g, lisa(K, 'repolho-miolo', 0xc6de9a), 0, 0.08, 0); }   /* cabeça compacta */
      for (let i = 0; i < 4; i++) P.add(casca(i / 4 * TAU + 0.4, 1.05, 2.95, 0.12 + (i % 2) * 0.12, 0.0015 + i * 0.0014, 0.002, i * 1.7), m, 0, 0, 0);
      for (let i = 0; i < 5; i++) P.add(casca(i / 5 * TAU + r() * 0.2, 0.92, 3.0, 0.72 + r() * 0.12, 0.007 + (i % 3) * 0.0016, 0.026, i * 2.3 + 1), mv, 0, 0, 0);   /* folhas de fora */
      P.cil(0.012, 0.016, 0.016, 0, 0.008, 0, K.plastico(0xe6edc8, 0.7), { seg: 10 });   /* talo cortado */
      return;
    }
    if (k === 'alface') {
      const m = texFolha(K, T, 'alface', 0xd7ecb0, 0x6fae3c, 0xf2f9e4, { central: 8, lat: 2, n: 8, bolhas: true });
      P.cil(0.018, 0.022, 0.03, 0, 0.015, 0, K.plastico(0xe8f2d0, 0.7), { seg: 10 });
      for (let i = 0; i < 16; i++) { const camada = i < 6 ? 0 : i < 11 ? 1 : 2, az = i * 2.39996, el = [0.45, 0.85, 1.25][camada], L = [0.16, 0.13, 0.09][camada];
        P.add(por(folha(T, { L, W: L * 0.95, concha: 0.35, ondas: 0.012, freq: 14, curva: camada === 0 ? 6 : -4, nx: 8, ny: 12, pec: 0.15 }), Math.sin(az) * 0.012, 0.022 + camada * 0.006, Math.cos(az) * 0.012, az, el, 0), m, 0, 0, 0); }
      return;
    }
    if (k === 'espinafre' || k === 'rucula' || k === 'agriao') {   /* maços deitados, amarrados com elástico */
      const cfg = { espinafre: { b: 0x2f6a2a, p: 0x24561f, n: 0x5d9a4c, L: 0.25, W: 0.08, pec: 0.35, lobos: 0, n0: 11 }, rucula: { b: 0x4a8a34, p: 0x3d7a2a, n: 0x9cc77d, L: 0.2, W: 0.05, pec: 0.25, lobos: 5, n0: 14 }, agriao: { b: 0x3f7f31, p: 0x2f6b25, n: 0x7fb05c, L: 0.2, W: 0.035, pec: 0.4, lobos: 0, n0: 12 } }[k];
      const m = texFolha(K, T, k, cfg.b, cfg.p, cfg.n, { central: 6, lat: 2, n: k === 'rucula' ? 5 : 7 }), talo = K.plastico(k === 'espinafre' ? 0x8fbf6a : 0x9dc77f, 0.6);
      const ax = -0.1; for (let i = 0; i < cfg.n0; i++) { const dz = (r() - 0.5) * 0.035, dy = 0.006 + r() * 0.018, ang = (r() - 0.5) * 0.5;
        P.tubo([[ax - 0.01, 0.012, dz * 0.4], [ax + 0.06, dy * 0.7, dz * 0.8], [ax + cfg.L * cfg.pec + 0.03, dy, dz]], 0.0022, talo, { curvo: true, seg: 4 });   /* talos */
        if (k === 'agriao') { for (let j = 0; j < 5; j++) { const t = 0.35 + j * 0.13, x = ax + 0.03 + cfg.L * t, z = dz + (j % 2 ? 1 : -1) * 0.012; P.tubo([[x - 0.012, dy, dz], [x, dy + 0.003, z]], 0.0012, talo, { seg: 3 }); const gl = folha(T, { L: 0.018, W: 0.016, concha: 0.3, nx: 4, ny: 5 }); P.add(por(gl, x - 0.002, dy + 0.003, z, (j % 2 ? 0 : Math.PI) + ang, 0.15, 0), m, 0, 0, 0); } P.tubo([[ax + cfg.L * cfg.pec + 0.03, dy, dz], [ax + cfg.L + 0.02, dy + 0.004, dz]], 0.0016, talo, { seg: 3 }); const gl2 = folha(T, { L: 0.022, W: 0.02, concha: 0.3, nx: 4, ny: 5 }); P.add(por(gl2, ax + cfg.L + 0.015, dy + 0.004, dz, Math.PI / 2 + ang, 0.12, 0), m, 0, 0, 0); continue; }
        const g = folha(T, { L: cfg.L * (1 - cfg.pec), W: cfg.W, lobos: cfg.lobos, concha: 0.25, ondas: k === 'espinafre' ? 0.004 : 0, curva: -1.5, nx: 6, ny: k === 'rucula' ? 16 : 10 });
        P.add(por(g, ax + cfg.L * cfg.pec + 0.025, dy, dz, Math.PI / 2 + ang * 0.6, 0.1 + r() * 0.15, (r() - 0.5) * 1.2), m, 0, 0, 0); }
      P.toro(0.012, 0.0022, ax + 0.03, 0.012, 0, K.plastico(0xd9472b, 0.5), { ry: Math.PI / 2, seg: 16, segT: 6 });   /* elástico em volta dos talos */
      return;
    }
    if (k === 'acelga') {   /* acelga (como a do Brasil): cabeça alongada, base branca de talos largos e ponta verde-clara */
      const m = texCasca(K, 'acelga', (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#f2f3e4'); gr.addColorStop(0.55, '#e6efc8'); gr.addColorStop(1, '#a8cf72'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 3; for (let i = 0; i < 10; i++) { g.beginPath(); g.moveTo(i * w / 10 + 6, h); g.lineTo(i * w / 10 + 6, h * 0.25); g.stroke(); } g.strokeStyle = 'rgba(80,120,40,.25)'; g.lineWidth = 1; for (let y = 0; y < h * 0.5; y += 6) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x * 0.3) * 2); g.stroke(); } }, 128, 256, { roughness: 0.6 });
      P.add(torno(T, [[0.0001, 0], [0.045, 0.01], [0.06, 0.08], [0.058, 0.2], [0.045, 0.27], [0.02, 0.3], [0.0001, 0.305]], 24, (x, y, z, rr, th) => { const f = 1 + 0.05 * Math.sin(th * 6) * Math.min(1, y / 0.1) + 0.03 * Math.sin(th * 13 + y * 40) * (y > 0.2 ? 1 : 0); return [x * f, y, z * f]; }), m, 0, 0, 0);
      for (let i = 0; i < 4; i++) { const az = i * 1.7; P.add(por(folha(T, { L: 0.28, W: 0.11, concha: 0.6, curva: -2, ondas: 0.006, freq: 10, nx: 8, ny: 12 }), Math.sin(az) * 0.03, 0.004, Math.cos(az) * 0.03, az, 1.38, 0), texFolha(K, T, 'acelgaF', 0xf4f5e8, 0xb5d88a, 0xffffff, { central: 14, lat: 2, n: 6 }), 0, 0, 0); }
      return;
    }
    if (k === 'chicoria') {   /* escarola/chicória: roseta de folhas estreitas, recortadas e crespas, miolo amarelado */
      const mf = texFolha(K, T, 'chicoria', 0xe9efb3, 0x4f8f2f, 0xf3f6d0, { central: 6, lat: 1.5, n: 10 });
      P.cil(0.014, 0.018, 0.025, 0, 0.0125, 0, K.plastico(0xeef1d0, 0.7), { seg: 10 });
      for (let i = 0; i < 26; i++) { const c3 = i < 10 ? 0 : i < 19 ? 1 : 2, az = i * 2.39996, L = [0.2, 0.15, 0.09][c3];
        P.add(por(folha(T, { L, W: L * 0.4, dentes: 9, lobos: 3, ondas: 0.01, freq: 18, concha: 0.2, curva: c3 === 2 ? -6 : 4, nx: 6, ny: 16 }), Math.sin(az) * 0.008, 0.02 + c3 * 0.004, Math.cos(az) * 0.008, az, [0.4, 0.8, 1.3][c3], 0), mf, 0, 0, 0); }
      return;
    }
    if (k === 'brocolis') {   /* talo grosso que se ramifica em floretes (botões verde-escuros em cachos) */
      const talo = texCasca(K, 'brotalo', (g, w, h) => { g.fillStyle = '#9cc17a'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(70,110,50,.35)'; for (let x = 0; x < w; x += 9) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 3, h); g.stroke(); } }, 64, 64), bot = texCasca(K, 'brobot', (g, w, h) => { g.fillStyle = '#2e5a2a'; g.fillRect(0, 0, w, h); const q = rnd(11); for (let i = 0; i < 500; i++) { g.fillStyle = q() < 0.5 ? 'rgba(90,140,70,.55)' : 'rgba(20,40,20,.5)'; g.beginPath(); g.arc(q() * w, q() * h, 1.2 + q() * 1.6, 0, TAU); g.fill(); } }, 64, 64, { roughness: 0.85 });
      P.cil(0.016, 0.02, 0.07, 0, 0.035, 0, talo, { seg: 12 });
      for (let i = 0; i < 11; i++) { const az = i * 2.39996, d = 0.018 + (i % 3) * 0.018, yt = 0.075 + (1 - d / 0.06) * 0.04, x = Math.sin(az) * d, z = Math.cos(az) * d;
        P.tubo([[0, 0.06, 0], [x * 0.6, yt - 0.015, z * 0.6], [x, yt, z]], 0.007, talo, { curvo: true, seg: 6 });
        for (let j = 0; j < 7; j++) { const a2 = j * 2.39996 + i, dd = j === 0 ? 0 : 0.009 + (j % 2) * 0.004; P.esfera(0.011 - (j ? 0.002 : 0), x + Math.sin(a2) * dd, yt + 0.008 - (j ? 0.003 : 0), z + Math.cos(a2) * dd, bot, { seg: 8, segV: 6 }); } }   /* cada florete: cacho de botões sobre o seu galho */
      return;
    }
    if (k === 'couveflor') {   /* "cabeça" branca de pequenos domos (fractal) protegida por folhas */
      const coal = texCasca(K, 'cfcoal', (g, w, h) => { g.fillStyle = '#f4ecd6'; g.fillRect(0, 0, w, h); const q = rnd(5); for (let i = 0; i < 400; i++) { g.fillStyle = q() < 0.5 ? 'rgba(255,255,255,.6)' : 'rgba(190,170,120,.35)'; g.beginPath(); g.arc(q() * w, q() * h, 1 + q() * 2, 0, TAU); g.fill(); } }, 64, 64, { roughness: 0.8 });
      P.add(torno(T, [[0.0001, 0.03], [0.06, 0.04], [0.075, 0.07], [0.06, 0.1], [0.0001, 0.115]], 24), coal, 0, 0, 0);
      for (let i = 0; i < 34; i++) { const t = (i + 0.5) / 34, ph = Math.acos(1 - t * 0.95), az = i * 2.39996, rr = 0.072; P.esfera(0.02 - t * 0.006, Math.sin(ph) * Math.sin(az) * rr, 0.045 + Math.cos(ph) * rr * 0.85, Math.sin(ph) * Math.cos(az) * rr, coal, { seg: 9, segV: 6 }); }   /* floretes (domos) que afloram da cabeça */
      const mf = texFolha(K, T, 'couveflorF', 0x9bbf86, 0x4f7f55, 0xdbe9cf, { central: 9, lat: 2.5, n: 7 }); for (let i = 0; i < 8; i++) { const az = i / 8 * TAU; P.add(por(folha(T, { L: 0.16, W: 0.1, concha: 0.6, curva: -5, nx: 7, ny: 10 }), Math.sin(az) * 0.04, 0.01, Math.cos(az) * 0.04, az, 1.15, 0), mf, 0, 0, 0); }
      P.cil(0.02, 0.025, 0.02, 0, 0.01, 0, K.plastico(0xdfe7c6, 0.7), { seg: 10 });
      return;
    }
    if (k === 'alcachofra') {   /* brácteas em espiral (filotaxia de 137,5°), verde com pontas arroxeadas, sobre o talo */
      const mb = texCasca(K, 'alcabract', (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#9fb87a'); gr.addColorStop(0.7, '#6f8f4e'); gr.addColorStop(1, '#6b4a6e'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.15)'; for (let x = 8; x < w; x += 10) { g.beginPath(); g.moveTo(x, h); g.lineTo(w / 2 + (x - w / 2) * 0.4, 0); g.stroke(); } }, 64, 128, { roughness: 0.6, side: T.DoubleSide });
      P.add(torno(T, [[0.0001, 0.04], [0.03, 0.05], [0.042, 0.08], [0.035, 0.11], [0.012, 0.13], [0.0001, 0.132]], 18), K.plastico(0x7e9a5c, 0.6), 0, 0, 0);
      for (let i = 0; i < 46; i++) { const t = i / 46, az = i * 2.39996, y = 0.045 + t * 0.08, rr = 0.034 * Math.sin(Math.PI * (0.12 + t * 0.8)) + 0.004; P.add(por(folha(T, { L: 0.045 - t * 0.015, W: 0.04 - t * 0.012, concha: 0.7, curva: -14, nx: 4, ny: 5, forma: (v) => Math.sqrt(Math.max(0, 1 - v * v)) * (v < 0.9 ? 1 : 0.4) }), Math.sin(az) * rr * 0.7, y - 0.012, Math.cos(az) * rr * 0.7, az, 0.95 + t * 0.45, 0), mb, 0, 0, 0); }
      P.cil(0.011, 0.012, 0.05, 0, 0.025, 0, K.plastico(0x8aa66a, 0.6), { seg: 10 });
      return;
    }
    if (k === 'aipo') {   /* salsão: maço de talos em "C" com nervuras, folhas recortadas no alto */
      const mt = texCasca(K, 'aipotalo', (g, w, h) => { g.fillStyle = '#b9d98c'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 6) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x, 0, 2, h); g.fillStyle = 'rgba(60,100,30,.25)'; g.fillRect(x + 3, 0, 1, h); } }, 64, 64, { roughness: 0.5 });
      const sh = new T.Shape(); sh.absarc(0, 0, 0.011, Math.PI * 0.15, Math.PI * 0.85, false); sh.absarc(0, 0.004, 0.006, Math.PI * 0.85, Math.PI * 0.15, true); sh.closePath();
      P.cil(0.03, 0.032, 0.02, 0, 0.01, 0, K.plastico(0xe5edc6, 0.7), { seg: 14 });   /* base do maço (onde os talos nascem) */
      for (let i = 0; i < 9; i++) { const az = i / 9 * TAU + r() * 0.2, d = 0.02 + (i % 2) * 0.005, H = 0.26 + r() * 0.05, inc = 0.08 + r() * 0.06;
        const g = new T.ExtrudeGeometry(sh, { depth: H, bevelEnabled: false, curveSegments: 6 }); g.rotateX(-Math.PI / 2); g.rotateY(az + Math.PI); g.translate(Math.sin(az) * d, 0.012, Math.cos(az) * d); const pz = g.attributes.position; for (let j = 0; j < pz.count; j++) { const y = pz.getY(j); pz.setX(j, pz.getX(j) + Math.sin(az) * y * inc); pz.setZ(j, pz.getZ(j) + Math.cos(az) * y * inc); } g.computeVertexNormals(); P.add(g, mt, 0, 0, 0);
        const tx = Math.sin(az) * (d + H * inc), tz = Math.cos(az) * (d + H * inc); for (let j = 0; j < 3; j++) P.add(por(folha(T, { L: 0.07, W: 0.05, lobos: 3, dentes: 6, concha: 0.2, curva: 5, nx: 5, ny: 9 }), tx, H, tz, az + (j - 1) * 0.7, 0.9, 0), texFolha(K, T, 'aipoF', 0x5e9a3a, 0x3f7f2a, 0x9fd07a, { n: 5 }), 0, 0, 0); }
      return;
    }
    if (k === 'aspargo') {   /* maço de 10 turiões em pé com pontas de escamas, amarrado */
      const mt = texCasca(K, 'aspargo', (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#e9eccc'); gr.addColorStop(0.3, '#8fb35c'); gr.addColorStop(1, '#5c7f3a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let y = 30; y < h * 0.9; y += 28) { g.fillStyle = 'rgba(110,70,90,.5)'; g.beginPath(); g.moveTo(w * 0.3, y); g.lineTo(w * 0.5, y - 10); g.lineTo(w * 0.7, y); g.fill(); } }, 32, 256, { roughness: 0.5 });
      for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, d = i === 0 ? 0 : 0.012, x = Math.sin(a) * d * (i % 2 ? 1 : 0.6), z = Math.cos(a) * d * (i % 2 ? 1 : 0.6), H = 0.2 + r() * 0.02;
        P.cil(0.0055, 0.0065, H, x, H / 2, z, mt, { seg: 8 }); P.add(torno(T, [[0.0055, 0], [0.0062, 0.006], [0.004, 0.016], [0.0001, 0.022]], 8, (xx, yy, zz, rr, th) => { const f = 1 + 0.12 * Math.max(0, Math.sin(th * 5 + yy * 900)); return [xx * f, yy, zz * f]; }), K.plastico(0x55703a, 0.6), x, H - 0.001, z); }
      P.toro(0.021, 0.003, 0, 0.05, 0, K.plastico(0x3b82f6, 0.5), { rx: Math.PI / 2, seg: 20, segT: 6 }); P.toro(0.021, 0.003, 0, 0.14, 0, K.plastico(0x3b82f6, 0.5), { rx: Math.PI / 2, seg: 20, segT: 6 });
      return;
    }
    if (k === 'palmito') {   /* palmito in natura: bainhas externas verde-palha em camadas, miolo creme com anéis no corte */
      const capa = texCasca(K, 'palmcapa', (g, w, h) => { g.fillStyle = '#c9c39a'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 4) { g.fillStyle = 'rgba(120,110,60,' + (0.15 + (x % 12) / 60) + ')'; g.fillRect(x, 0, 1, h); } }, 64, 64), corte = texCasca(K, 'palmcorte', (g, w, h) => { g.fillStyle = '#f6efd8'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(200,180,120,.6)'; for (let rr = 4; rr < w / 2; rr += 5) { g.beginPath(); g.arc(w / 2, h / 2, rr, 0, TAU); g.stroke(); } }, 64, 64);
      P.cil(0.018, 0.022, 0.3, 0.0, 0.022, 0, capa, { rz: Math.PI / 2, seg: 16 }); P.cil(0.0215, 0.0235, 0.08, -0.11, 0.022, 0, K.plastico(0x9d8f5c, 0.8), { rz: Math.PI / 2, seg: 16 });   /* bainha externa cobrindo a base */
      P.cil(0.0175, 0.0175, 0.004, 0.151, 0.022, 0, corte, { rz: Math.PI / 2, seg: 16 }); P.cil(0.012, 0.0175, 0.03, 0.165, 0.022, 0, K.plastico(0xf3e9c8, 0.5), { rz: Math.PI / 2, seg: 16 });   /* ponta macia */
      return;
    }
    if (k === 'ruibarbo') {   /* talos vermelhos com folhas largas e onduladas */
      const mt = texCasca(K, 'ruitalo', (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#d23a4a'); gr.addColorStop(0.6, '#b8324a'); gr.addColorStop(1, '#7fa04a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 5) { g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x, 0, 1, h); } }, 32, 128, { roughness: 0.45 });
      const mf = texFolha(K, T, 'ruiF', 0x4f8a2f, 0x3d7225, 0xc84b5a, { central: 7, lat: 3, n: 6, inc: 0.2 });
      for (let i = 0; i < 4; i++) { const dz = (i - 1.5) * 0.02, L = 0.17 + i * 0.015; P.tubo([[-0.2, 0.012, dz], [-0.2 + L * 0.5, 0.016, dz * 0.8], [-0.2 + L, 0.02, dz * 0.6]], 0.0085, mt, { curvo: true, seg: 8 });
        P.add(por(folha(T, { L: 0.2, W: 0.2, ondas: 0.02, freq: 10, concha: 0.15, curva: -2, nx: 10, ny: 10, forma: (v) => Math.pow(Math.sin(Math.PI * Math.min(1, 0.15 + v * 0.85)), 0.5) }), -0.2 + L - 0.004, 0.022 + i * 0.006, dz * 0.6, Math.PI / 2 + (i - 1.5) * 0.25, 0.2, (i - 1.5) * 0.07), mf, 0, 0, 0); }   /* [378ª] folhas quase deitadas, uma sobre a outra: tombadas de lado, a borda entrava 5 cm na mesa */
      return;
    }
  }

  /* ═════════════ LEGUMES ═════════════ */
  function calice(P, T, K, x, y, z, R, n, cor, cab) {   /* cálice em estrela (sépalas) + pedúnculo, encaixados na casca */
    const sh = new T.Shape(); for (let i = 0; i <= n * 2; i++) { const a = i / (n * 2) * TAU, rr = i % 2 ? R * 0.22 : R; const p = [Math.sin(a) * rr, Math.cos(a) * rr]; if (i) sh.lineTo(p[0], p[1]); else sh.moveTo(p[0], p[1]); }
    const g = new T.ExtrudeGeometry(sh, { depth: 0.0015, bevelEnabled: false }); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const d = Math.hypot(p.getX(i), p.getZ(i)); p.setY(i, p.getY(i) - d * d * 6); } g.computeVertexNormals(); P.add(g, K.plastico(cor || 0x3f7a2a, 0.6), x, y - 0.0012, z);
    P.cil(cab ? cab[0] : 0.0025, cab ? cab[0] * 1.3 : 0.003, cab ? cab[1] : 0.014, x, y + (cab ? cab[1] : 0.014) / 2 - 0.002, z, K.plastico(cor || 0x4a7f2e, 0.6), { seg: 8 });
  }
  function legume(P, c, k) {
    const { K, T } = c, r = rnd(k.length * 71 + 1);
    if (k === 'tomate') {
      const m = texCasca(K, 'tomate', (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#e0402a'); gr.addColorStop(0.75, '#d22d1e'); gr.addColorStop(1, '#c8451c'); g.fillStyle = gr; g.fillRect(0, 0, w, h); sardas(g, w, h, 'rgba(255,220,180,A)', 90, 0.25, 9); }, 64, 64, { roughness: 0.28 });
      P.add(torno(T, [[0.0001, 0.002], [0.025, 0.006], [0.038, 0.022], [0.04, 0.036], [0.033, 0.052], [0.012, 0.058], [0.0001, 0.055]], 30, (x, y, z, rr, th) => { const f = 1 + 0.045 * Math.cos(th * 5) * Math.sin(Math.PI * cl(y / 0.058, 0, 1)); return [x * f, y, z * f]; }), m, 0, 0, 0);
      calice(P, T, K, 0, 0.0565, 0, 0.016, 5); return;
    }
    if (k === 'pepino' || k === 'abobrinha') {
      const ab = k === 'abobrinha', L = ab ? 0.22 : 0.2, R = ab ? 0.024 : 0.021;
      const m = texCasca(K, k, (g, w, h) => { g.fillStyle = ab ? '#7fa95a' : '#2f5a26'; g.fillRect(0, 0, w, h); listras(g, w, h, ab ? 'rgba(210,230,170,.5)' : 'rgba(150,190,110,.45)', 8, 4); sardas(g, w, h, ab ? 'rgba(235,245,210,A)' : 'rgba(200,230,170,A)', 260, ab ? 0.6 : 0.7, 21); }, 128, 128, { roughness: 0.4 });
      const g = torno(T, [[0.0001, 0], [R * 0.55, 0.006], [R * 0.95, 0.03], [R, L * 0.5], [R * (ab ? 0.85 : 0.97), L - 0.03], [R * 0.6, L - 0.008], [0.0001, L]], 22, (x, y, z, rr, th) => { const f = ab ? 1 + 0.03 * Math.cos(th * 5) : 1 + 0.035 * Math.max(0, Math.sin(th * 7 + y * 140) * Math.sin(y * 210)); return [x * f, y, z * f]; });
      g.rotateZ(-Math.PI / 2); g.translate(-L / 2, R, 0); P.add(g, m, 0, 0, 0);
      P.cil(ab ? 0.007 : 0.003, ab ? 0.008 : 0.004, ab ? 0.025 : 0.01, -L / 2 - (ab ? 0.01 : 0.003), R, 0, K.plastico(ab ? 0x8fa86a : 0x6a7f3a, 0.7), { rz: Math.PI / 2, seg: 8 }); return;
    }
    if (k === 'berinjela') {
      const m = texCasca(K, 'berinjela', (g, w, h) => { g.fillStyle = '#2b1036'; g.fillRect(0, 0, w, h); const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0.4, 'rgba(120,70,150,0)'); gr.addColorStop(0.5, 'rgba(160,110,190,.35)'); gr.addColorStop(0.6, 'rgba(120,70,150,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, 64, 64, { roughness: 0.18, metalness: 0.05 });
      const L = 0.2, g = torno(T, [[0.0001, 0], [0.022, 0.01], [0.036, 0.05], [0.038, 0.09], [0.03, 0.14], [0.02, 0.18], [0.012, L]], 24); g.rotateZ(-Math.PI / 2); g.translate(-L / 2, 0.037, 0); P.add(g, m, 0, 0, 0);
      const cal = torno(T, [[0.012, -0.004], [0.0165, 0.006], [0.015, 0.02], [0.006, 0.03], [0.003, 0.05]], 10, (x, y, z, rr, th) => { const f = y < 0.015 ? 1 + 0.25 * Math.max(0, Math.cos(th * 5)) : 1; return [x * f, y, z * f]; }); cal.rotateZ(-Math.PI / 2); cal.translate(L / 2 - 0.006, 0.037, 0); P.add(cal, K.plastico(0x4d6b33, 0.75), 0, 0, 0); return;
    }
    if (k.indexOf('pimentao') === 0) {
      const cor = { pimentao: 0x2f7a22, pimentaoVermelho: 0xc4161c, pimentaoAmarelo: 0xf2b705 }[k];
      const m = lisa(K, k, cor, { roughness: 0.22 });
      P.add(torno(T, [[0.0001, 0.004], [0.022, 0.006], [0.034, 0.03], [0.035, 0.07], [0.033, 0.095], [0.012, 0.1], [0.006, 0.096]], 32, (x, y, z, rr, th) => { const lob = Math.pow(Math.abs(Math.cos(th * 2)), 0.6), f = 0.88 + 0.16 * lob - (y < 0.012 ? 0.25 * (1 - lob) * (1 - y / 0.012) : 0); return [x * f, y + (y < 0.012 ? 0.006 * lob : 0), z * f]; }), m, 0, 0, 0);
      P.cil(0.005, 0.007, 0.022, 0, 0.104, 0, K.plastico(0x4a6d2c, 0.6), { seg: 8 }); P.cil(0.009, 0.011, 0.005, 0, 0.097, 0, K.plastico(0x4a6d2c, 0.6), { seg: 10 }); return;
    }
    if (k === 'chuchu') {   /* forma de pera, 5 sulcos que terminam numa "boca" enrugada; verde-claro */
      const m = texCasca(K, 'chuchu', (g, w, h) => { g.fillStyle = '#b6d38a'; g.fillRect(0, 0, w, h); sardas(g, w, h, 'rgba(90,130,60,A)', 120, 0.35, 4); g.strokeStyle = 'rgba(255,255,255,.25)'; for (let x = 0; x < w; x += 13) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 2, h); g.stroke(); } }, 64, 64, { roughness: 0.5 });
      P.add(torno(T, [[0.0001, 0.0], [0.02, 0.004], [0.038, 0.025], [0.04, 0.05], [0.03, 0.085], [0.015, 0.105], [0.0001, 0.11]], 36, (x, y, z, rr, th) => { const s = Math.pow(Math.abs(Math.sin(th * 2.5)), 6), f = 1 - 0.18 * s * Math.sin(Math.PI * cl(y / 0.08, 0, 1)) - (y < 0.02 ? 0.1 * Math.abs(Math.sin(th * 7)) * (1 - y / 0.02) : 0); return [x * f, y, z * f]; }), m, 0, 0, 0);
      P.cil(0.004, 0.006, 0.012, 0, 0.112, 0, K.plastico(0x6f8f45, 0.7), { seg: 8 }); return;
    }
    if (k === 'abobora') {   /* moranga/cabotiá: achatada com 10 gomos fundos e cabo lenhoso */
      const m = texCasca(K, 'abobora', (g, w, h) => { g.fillStyle = '#d9781e'; g.fillRect(0, 0, w, h); for (let i = 0; i < 10; i++) { const x = (i + 0.5) / 10 * w; g.fillStyle = 'rgba(160,70,10,.35)'; g.fillRect(x - 2, 0, 4, h); } sardas(g, w, h, 'rgba(255,200,120,A)', 200, 0.35, 13); }, 128, 64, { roughness: 0.55 });
      P.add(torno(T, [[0.0001, 0.012], [0.06, 0.004], [0.11, 0.035], [0.125, 0.08], [0.1, 0.13], [0.04, 0.15], [0.012, 0.14], [0.0001, 0.135]], 60, (x, y, z, rr, th) => { const f = 1 - 0.09 * Math.pow(Math.abs(Math.sin(th * 5)), 0.35) * Math.sin(Math.PI * cl(y / 0.15, 0, 1)); return [x * f, y, z * f]; }), m, 0, 0, 0);
      P.add(torno(T, [[0.014, -0.004], [0.012, 0.02], [0.009, 0.04], [0.011, 0.045], [0.0001, 0.046]], 10, (x, y, z, rr, th) => { const f = 1 + 0.15 * Math.cos(th * 5); return [x * f + y * 0.12, y, z * f]; }), K.madeira ? K.madeira(0x7a6a3a) : K.plastico(0x7a6a3a, 0.9), 0, 0.136, 0); return;
    }
    if (k === 'quiabo') {   /* vagem pentagonal (5 quinas) afinando, verde com penugem */
      const m = texCasca(K, 'quiabo', (g, w, h) => { g.fillStyle = '#5f9a3a'; g.fillRect(0, 0, w, h); for (let i = 0; i < 5; i++) { g.fillStyle = 'rgba(200,230,160,.4)'; g.fillRect((i + 0.5) / 5 * w - 1, 0, 2, h); } sardas(g, w, h, 'rgba(230,250,210,A)', 300, 0.25, 6); }, 64, 64, { roughness: 0.8 });
      const L = 0.1, g = torno(T, [[0.0001, 0], [0.004, 0.004], [0.009, 0.02], [0.0085, 0.06], [0.0045, 0.09], [0.0001, L]], 20, (x, y, z, rr, th) => { const f = 0.85 + 0.22 * Math.pow(Math.abs(Math.cos(th * 2.5)), 3); return [x * f, y, z * f]; }); g.rotateZ(-Math.PI / 2 + 0.05); g.translate(-L / 2, 0.009, 0); P.add(g, m, 0, 0, 0);
      P.cil(0.005, 0.006, 0.006, -L / 2 - 0.002, 0.009, 0, K.plastico(0x7a9a4a, 0.7), { rz: Math.PI / 2, seg: 8 }); P.cil(0.0025, 0.003, 0.016, -L / 2 - 0.012, 0.0095, 0, K.plastico(0x6a8a3a, 0.7), { rz: Math.PI / 2, seg: 6 }); return;
    }
    if (k === 'vagem') {   /* vagem fina e levemente curva, com o volume dos grãos e as pontas */
      const m = lisa(K, 'vagem', 0x4c9a33, { roughness: 0.45 });
      const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14; pts.push([-0.075 + t * 0.15, 0.006 + Math.sin(t * Math.PI) * 0.01, Math.sin(t * Math.PI) * 0.012]); }
      const curva = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2]))), g = new T.TubeGeometry(curva, 40, 0.005, 8, false), pp = g.attributes.position;
      for (let i = 0; i < pp.count; i++) { const t = (Math.floor(i / 9) / 40), y0 = pp.getY(i), c0 = curva.getPoint(t), f = (0.75 + 0.25 * Math.abs(Math.sin(t * Math.PI * 7))) * Math.min(1, Math.sin(Math.PI * t) * 4 + 0.15); pp.setXYZ(i, c0.x + (pp.getX(i) - c0.x) * f, c0.y + (y0 - c0.y) * f, c0.z + (pp.getZ(i) - c0.z) * f); }
      g.computeVertexNormals(); P.add(g, m, 0, 0, 0); P.cil(0.0012, 0.0025, 0.012, 0.08, 0.0068, 0, K.plastico(0x5a8a3a, 0.6), { rz: -Math.PI / 2 - 0.3, seg: 6 }); return;
    }
    if (k === 'beterraba' || k === 'rabanete' || k === 'nabo') {
      const cfg = { beterraba: { R: 0.04, H: 0.075, cor: '#5a1530', cor2: '#7a2040', rabo: 0.06, tal: 0x9a2050 }, rabanete: { R: 0.016, H: 0.03, cor: '#d42a4a', cor2: '#e8506a', rabo: 0.04, tal: 0x6aa040 }, nabo: { R: 0.035, H: 0.065, cor: '#f4f0e8', cor2: '#8a3a8a', rabo: 0.05, tal: 0x7aa050 } }[k];
      const m = texCasca(K, k, (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, k === 'rabanete' ? '#f4f0ea' : cfg.cor); gr.addColorStop(k === 'nabo' ? 0.55 : 0.25, cfg.cor); gr.addColorStop(1, cfg.cor2); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,.12)'; for (let y = 10; y < h; y += 9) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 10) g.lineTo(x, y + Math.sin(x * 0.2 + y) * 1.5); g.stroke(); } }, 64, 128, { roughness: 0.55 });
      const R = cfg.R, H = cfg.H; P.add(torno(T, [[0.0001, -cfg.rabo], [0.0015, -cfg.rabo * 0.6], [R * 0.25, 0.0], [R * 0.85, H * 0.3], [R, H * 0.55], [R * 0.8, H * 0.85], [R * 0.25, H], [0.0001, H]], 24, (x, y, z, rr, th) => { const f = 1 + 0.03 * Math.sin(th * 3 + y * 60); return [x * f + (y < 0 ? Math.sin(y * 80) * 0.003 : 0), y, z * f]; }), m, 0, cfg.rabo, 0);
      for (let i = 0; i < 6; i++) { const az = i / 6 * TAU; P.tubo([[Math.sin(az) * R * 0.1, cfg.rabo + H - 0.004, Math.cos(az) * R * 0.1], [Math.sin(az) * R * 0.35, cfg.rabo + H + 0.03, Math.cos(az) * R * 0.35]], 0.0022, K.plastico(cfg.tal, 0.5), { seg: 5 }); }   /* talos cortados */
      return;
    }
    if (k === 'batatadoce') {   /* fuso irregular, casca roxo-avermelhada com lenticelas e raízes finas */
      const m = texCasca(K, 'batatadoce', (g, w, h) => { g.fillStyle = '#8a3a4a'; g.fillRect(0, 0, w, h); sardas(g, w, h, 'rgba(240,200,190,A)', 120, 0.4, 17); g.strokeStyle = 'rgba(50,10,20,.3)'; for (let i = 0; i < 12; i++) { g.beginPath(); const q = rnd(31 + i); g.moveTo(q() * w, 0); g.lineTo(q() * w, h); g.stroke(); } }, 64, 64, { roughness: 0.7 });
      const L = 0.18, g = torno(T, [[0.0001, 0], [0.008, 0.01], [0.028, 0.05], [0.033, 0.09], [0.026, 0.13], [0.01, 0.165], [0.0001, L]], 20, (x, y, z, rr, th) => { const f = 1 + 0.08 * Math.sin(th * 2 + y * 30) + 0.04 * Math.sin(th * 5 - y * 50); return [x * f + Math.sin(y * 20) * 0.006, y, z * f]; }); g.rotateZ(-Math.PI / 2); g.translate(-L / 2, 0.031, 0); P.add(g, m, 0, 0, 0);
      P.tubo([[L / 2 - 0.002, 0.031, 0], [L / 2 + 0.03, 0.025, 0.01]], 0.0012, K.plastico(0x7a3a3a, 0.8), { seg: 4 }); return;
    }
    if (k === 'inhame' || k === 'cara') {   /* inhame (taro): oval com anéis e fibras; cará: alongado, casca áspera escura */
      const ca = k === 'cara', m = texCasca(K, k, (g, w, h) => { g.fillStyle = ca ? '#6b4a30' : '#7a5a3a'; g.fillRect(0, 0, w, h); if (!ca) { g.strokeStyle = 'rgba(40,25,10,.65)'; g.lineWidth = 2; for (let y = 6; y < h; y += 11) { g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 8) g.lineTo(x, y + Math.sin(x * 0.25 + y) * 2); g.stroke(); } } const q = rnd(ca ? 19 : 23); for (let i = 0; i < (ca ? 500 : 300); i++) { g.strokeStyle = 'rgba(' + (ca ? '30,20,10' : '200,170,130') + ',' + (0.2 + q() * 0.3) + ')'; g.lineWidth = 1; const x = q() * w, y = q() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (q() - 0.5) * 6, y + (q() - 0.5) * 6); g.stroke(); } }, 64, 64, { roughness: 0.95 });
      if (!ca) { P.add(torno(T, [[0.0001, 0], [0.02, 0.006], [0.032, 0.03], [0.03, 0.06], [0.016, 0.085], [0.004, 0.092], [0.0001, 0.093]], 22, (x, y, z, rr, th) => { const f = 1 + 0.04 * Math.sin(th * 3 + y * 40); return [x * f, y, z * f]; }), m, 0, 0, 0); P.cil(0.004, 0.006, 0.01, 0, 0.096, 0, K.plastico(0xb59a7a, 0.8), { seg: 8 }); return; }
      const L = 0.22, g = torno(T, [[0.0001, 0], [0.015, 0.01], [0.034, 0.05], [0.04, 0.11], [0.035, 0.17], [0.018, 0.21], [0.0001, L]], 22, (x, y, z, rr, th) => { const f = 1 + 0.1 * Math.sin(th * 2 + y * 22) + 0.06 * Math.sin(th * 4 + y * 61); return [x * f, y, z * f * 0.85]; }); g.rotateZ(-Math.PI / 2); g.translate(-L / 2, 0.035, 0); P.add(g, m, 0, 0, 0); return;
    }
    if (k === 'alhoporo') {   /* alho-poró: fuste branco que vira folhas verde-azuladas achatadas em leque, raízes na base */
      const m = texCasca(K, 'alhoporo', (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#f6f4e8'); gr.addColorStop(0.4, '#eef0d6'); gr.addColorStop(0.55, '#b6cf86'); gr.addColorStop(1, '#4e7a4a'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.3)'; for (let x = 0; x < w; x += 5) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } }, 32, 256, { roughness: 0.5 });
      const L = 0.2, g = new T.CylinderGeometry(0.016, 0.018, L, 16, 6); g.rotateZ(-Math.PI / 2); g.translate(-0.08, 0.018, 0); P.add(g, m, 0, 0, 0);
      const mf = texFolha(K, T, 'alhoporoF', 0x9bbf6a, 0x3f6a45, 0x7fa874, { central: 3, lat: 0.6, n: 3 }); for (let i = 0; i < 6; i++) { const ang = (i - 2.5) * 0.12; P.add(por(folha(T, { L: 0.24, W: 0.035, concha: 0.9, curva: -0.8 + (i % 2) * 1.6, nx: 4, ny: 10, forma: (v) => v < 0.95 ? 1 : (1 - v) * 20 }), 0.015, 0.018 + (i % 3) * 0.003, (i - 2.5) * 0.003, Math.PI / 2 + ang, 0.04 + (i % 2) * 0.06, Math.PI / 2), mf, 0, 0, 0); }
      for (let i = 0; i < 14; i++) { const a = r() * TAU; P.tubo([[-0.179, 0.018, 0], [-0.19, 0.018 + Math.sin(a) * 0.012, Math.cos(a) * 0.012], [-0.2, 0.015 + Math.sin(a) * 0.018, Math.cos(a) * 0.018]], 0.0008, K.plastico(0xe9dcc0, 0.9), { curvo: true, seg: 3 }); }
      P.cil(0.012, 0.016, 0.004, -0.18, 0.018, 0, K.plastico(0xd9cdb0, 0.9), { rz: Math.PI / 2, seg: 12 }); return;
    }
    if (k === 'ervadoce') {   /* funcho: bulbo de camadas sobrepostas, talos que sobem e folhagem plumosa */
      const m = texCasca(K, 'ervadoce', (g, w, h) => { const gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#f2f4e2'); gr.addColorStop(1, '#c9dfa0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(150,180,110,.4)'; for (let x = 0; x < w; x += 7) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 2, 0); g.stroke(); } }, 64, 128, { roughness: 0.45, side: T.DoubleSide });   /* [378ª] as camadas de fora só tinham a face de dentro */
      P.add(torno(T, [[0.0001, 0.0], [0.03, 0.004], [0.045, 0.03], [0.04, 0.06], [0.02, 0.085], [0.012, 0.09]], 24, (x, y, z, rr, th) => { const f = 1 + 0.08 * Math.pow(Math.abs(Math.cos(th)), 2) - 0.05; return [x * f * 1.15, y, z * f * 0.8]; }), m, 0, 0, 0);
      for (let i = 0; i < 3; i++) P.add(por(folha(T, { L: 0.08, W: 0.09, concha: 0.9, curva: -6, nx: 6, ny: 8 }), (i - 1) * 0.012, 0.003, (i - 1) * 0.008, i * 2.1, 1.25, 0), m, 0, 0, 0);   /* camadas externas do bulbo */
      const talo = K.plastico(0x9cc46a, 0.5), plum = K.plastico(0x5e9a3a, 0.7); for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.22, x1 = Math.sin(a) * 0.12, y1 = 0.24; P.tubo([[Math.sin(a) * 0.01, 0.07, 0], [x1 * 0.6, 0.17, 0], [x1, y1, (i % 2 - 0.5) * 0.02]], 0.0045, talo, { curvo: true, seg: 6 });
        for (let j = 0; j < 14; j++) { const b = j * 2.4, l = 0.03 + (j % 3) * 0.012; P.tubo([[x1, y1, 0], [x1 + Math.sin(b) * l, y1 + 0.01 + (j % 4) * 0.008, Math.cos(b) * l]], 0.0006, plum, { seg: 3 }); } }   /* folhagem plumosa (filamentos) */
      return;
    }
  }

  /* ═════════════ ABRIDORES DE LATA ═════════════ */
  function abridor(P, c, k) {
    const { K, T } = c, aco = K.metal(0xd5d9dd, 0.42), acoE = K.metal(0x9aa0a6, 0.45), pl = (cor) => K.plastico(cor, 0.45);
    if (k === 'ponta') {   /* "bico de papagaio": lâmina com gancho e ponta de corte, cabo de madeira ou plástico; corta em alavanca ao longo da borda */
      P.caixa(0.11, 0.016, 0.022, -0.03, 0.011, 0, K.madeira ? K.madeira(0x8a5a33) : pl(0x8a5a33), { r: 0.006 }); [-0.07, 0.01].forEach((x) => P.cil(0.0025, 0.0025, 0.0225, x, 0.011, 0, K.metal(0xb87333, 0.3), { rx: Math.PI / 2, seg: 8 }));
      const sh = new T.Shape(); sh.moveTo(0, -0.006); sh.lineTo(0.035, -0.006); sh.lineTo(0.05, -0.012); sh.lineTo(0.058, -0.004); sh.lineTo(0.05, 0.0); sh.lineTo(0.04, 0.006); sh.lineTo(0.03, 0.01); sh.lineTo(0.034, 0.016); sh.lineTo(0.024, 0.014); sh.lineTo(0.018, 0.006); sh.lineTo(0, 0.006); sh.closePath();
      P.extrudar(sh, 0.0025, 0.012, 0.011, 0, aco, {}); P.caixa(0.05, 0.008, 0.0024, 0.0, 0.011, 0, aco, { semArred: true }); return;   /* a lâmina entra no cabo (espiga) */
    }
    if (k === 'borboleta') {   /* manual de rodinha (corte lateral ou por cima): 2 cabos em alicate, roda dentada de arrasto, disco de corte e a borboleta */
      [-1, 1].forEach((s) => P.sub(0, 0.018, s * 0.004, { parte: 'cabo365', movel: { chave: 'cabos', tipo: 'porta', eixo: 'y', angulo: s * 0.22, rotulos: ['abrir os cabos', 'fechar os cabos'] } }, (Q) => { Q.caixa(0.15, 0.016, 0.014, -0.085, 0, s * 0.006, pl(0xd92b2b), { r: 0.006 }); Q.caixa(0.03, 0.012, 0.006, -0.01, 0, 0, aco, { semArred: true }); }));
      P.cil(0.022, 0.022, 0.014, 0.012, 0.018, 0, aco, { rx: Math.PI / 2, seg: 24 });   /* cabeça */
      P.sub(0.012, 0.018, 0.0088, { parte: 'rodaArrasto', gira: { eixo: 'z', vel: 0 } }, (Q) => { Q.cil(0.009, 0.009, 0.004, 0, 0, 0, acoE, { rx: Math.PI / 2, seg: 18 }); for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; Q.caixa(0.002, 0.002, 0.004, Math.cos(a) * 0.0095, Math.sin(a) * 0.0095, 0, acoE, { rz: a, semArred: true }); } });
      P.cil(0.011, 0.011, 0.0015, 0.016, 0.012, -0.0076, aco, { rx: Math.PI / 2, seg: 24 });   /* disco de corte */
      P.sub(0.012, 0.018, -0.008, { parte: 'borboleta', gira: { eixo: 'z', vel: 0 } }, (Q) => { Q.cil(0.003, 0.003, 0.012, 0, 0, -0.006, acoE, { rx: Math.PI / 2, seg: 8 }); Q.caixa(0.05, 0.012, 0.006, 0, 0, -0.014, pl(0xd92b2b), { r: 0.005 }); }); return;
    }
    if (k === 'igreja') {   /* "chave de igreja" (church key): numa ponta o furador triangular de latas, na outra o abridor de garrafas */
      const sh = new T.Shape(); sh.moveTo(-0.055, -0.009); sh.lineTo(0.045, -0.009); sh.lineTo(0.058, -0.002); sh.lineTo(0.06, 0.004); sh.lineTo(0.045, 0.009); sh.lineTo(-0.055, 0.009); sh.closePath();
      const furo = new T.Path(); furo.moveTo(-0.048, -0.004); furo.lineTo(-0.035, -0.004); furo.lineTo(-0.035, 0.004); furo.lineTo(-0.048, 0.004); furo.closePath(); sh.holes.push(furo);
      P.extrudar(sh, 0.002, 0, 0.0015, 0, aco, { rx: -Math.PI / 2 }); const pt = new T.Shape(); pt.moveTo(0, -0.007); pt.lineTo(0.014, 0); pt.lineTo(0, 0.007); pt.closePath(); P.extrudar(pt, 0.002, 0.056, 0.004, 0, aco, { rz: -0.5 });   /* ponta triangular dobrada (fura a lata) */
      return;
    }
    if (k === 'p38') {   /* P-38 militar (1942): chapa de 38 mm com lâmina-gancho dobrável numa dobradiça */
      P.caixa(0.038, 0.0012, 0.017, 0, 0.0006, 0, acoE, { semArred: true }); P.cil(0.0018, 0.0018, 0.004, 0.015, 0.0012, 0, aco, { rx: Math.PI / 2, seg: 8 }); P.toro(0.003, 0.0008, -0.016, 0.0012, 0, aco, { rx: Math.PI / 2, seg: 10, segT: 4 });
      P.sub(0.012, 0.0016, 0, { parte: 'lamina', movel: { chave: 'lamina', tipo: 'porta', eixo: 'z', angulo: 1.57, rotulos: ['abrir a lâmina', 'fechar a lâmina'] } }, (Q) => { const sh = new T.Shape(); sh.moveTo(0, -0.0015); sh.lineTo(-0.012, -0.0015); sh.lineTo(-0.016, -0.004); sh.lineTo(-0.014, 0.0015); sh.lineTo(0, 0.0015); sh.closePath(); Q.extrudar(sh, 0.004, 0, 0, 0, aco, { rx: Math.PI / 2 }); }); return;
    }
    if (k === 'eletrico') {   /* elétrico de bancada: corpo, alavanca com ímã que segura a tampa, roda de arrasto e disco de corte */
      P.caixa(0.15, 0.2, 0.11, 0, 0.1, 0, pl(0xf2f2f0), { r: 0.02 }); P.caixa(0.1, 0.008, 0.08, 0, 0.004, 0, pl(0x333333), { r: 0.004 });
      P.sub(0.0, 0.17, 0.056, { parte: 'alavanca', movel: { chave: 'alavanca', tipo: 'porta', eixo: 'x', angulo: 0.35, rotulos: ['baixar a alavanca (cortar)', 'levantar a alavanca'] } }, (Q) => { Q.caixa(0.06, 0.03, 0.014, 0, -0.01, 0.006, pl(0x9ca3af), { r: 0.006 }); Q.cil(0.007, 0.007, 0.006, 0, -0.03, 0.014, K.metal(0x4b5563, 0.3), { rx: Math.PI / 2, seg: 12 }); });   /* alavanca + ímã */
      P.sub(0.0, 0.13, 0.058, { parte: 'rodaArrasto', gira: { eixo: 'z', vel: 3 } }, (Q) => { Q.cil(0.008, 0.008, 0.004, 0, 0, 0, acoE, { rx: Math.PI / 2, seg: 16 }); }); P.cil(0.011, 0.011, 0.0015, 0.006, 0.142, 0.059, aco, { rx: Math.PI / 2, seg: 20 });
      P.caixa(0.06, 0.012, 0.004, 0, 0.06, 0.056, pl(0x6b7280), { r: 0.002 }); return;
    }
  }

  /* ═════════════ registro ═════════════ */
  const V = {
    repolho: ['Repolho verde (cabeça Ø 16 cm, ~1,2 kg)', 0.18, 0.18, 0.16], alface: ['Alface crespa (pé Ø 28 cm)', 0.3, 0.3, 0.14], espinafre: ['Espinafre — maço', 0.32, 0.12, 0.05], rucula: ['Rúcula — maço (folhas recortadas)', 0.3, 0.1, 0.04], agriao: ['Agrião — maço (folhinhas redondas)', 0.3, 0.1, 0.04],
    acelga: ['Acelga (cabeça alongada ~31 cm)', 0.14, 0.14, 0.31], chicoria: ['Chicória / escarola (pé recortado e crespo)', 0.32, 0.32, 0.14], brocolis: ['Brócolis ramoso (Ø 13 cm)', 0.14, 0.14, 0.12], couveflor: ['Couve-flor com folhas (Ø 18 cm)', 0.22, 0.22, 0.15], alcachofra: ['Alcachofra (Ø 9 cm)', 0.09, 0.09, 0.14],
    aipo: ['Aipo / salsão — maço (32 cm)', 0.14, 0.14, 0.34], aspargo: ['Aspargo verde — maço de 10', 0.05, 0.05, 0.23], palmito: ['Palmito in natura (tolete de 35 cm)', 0.36, 0.05, 0.05], ruibarbo: ['Ruibarbo — talos com folhas', 0.4, 0.22, 0.06],
  };
  const L = {
    tomate: ['Tomate (Ø 8 cm)', 0.085, 0.085, 0.072], pepino: ['Pepino japonês/comum (20 cm)', 0.21, 0.045, 0.045], abobrinha: ['Abobrinha italiana (22 cm)', 0.25, 0.05, 0.05], berinjela: ['Berinjela (20 cm)', 0.24, 0.08, 0.08],
    pimentao: ['Pimentão verde', 0.075, 0.075, 0.13], pimentaoVermelho: ['Pimentão vermelho', 0.075, 0.075, 0.13], pimentaoAmarelo: ['Pimentão amarelo', 0.075, 0.075, 0.13], chuchu: ['Chuchu (11 cm)', 0.085, 0.085, 0.125],
    abobora: ['Abóbora cabotiá / moranga (Ø 25 cm)', 0.26, 0.26, 0.19], quiabo: ['Quiabo (10 cm)', 0.13, 0.02, 0.02], vagem: ['Vagem (feijão-vagem, 15 cm)', 0.17, 0.03, 0.025],
    beterraba: ['Beterraba (Ø 8 cm, talos cortados)', 0.08, 0.08, 0.17], rabanete: ['Rabanete (Ø 3 cm)', 0.035, 0.035, 0.1], nabo: ['Nabo (Ø 7 cm)', 0.07, 0.07, 0.15], batatadoce: ['Batata-doce roxa (18 cm)', 0.22, 0.07, 0.065],
    inhame: ['Inhame (taro) — 9 cm', 0.065, 0.065, 0.1], cara: ['Cará (22 cm)', 0.22, 0.07, 0.07], alhoporo: ['Alho-poró (44 cm)', 0.45, 0.06, 0.05], ervadoce: ['Erva-doce / funcho (bulbo com talos)', 0.25, 0.1, 0.28],
  };
  const A = { ponta: ['Abridor de ponta ("bico de papagaio"), cabo de madeira — 16 cm', 0.16, 0.025, 0.02], borboleta: ['Abridor de rodinha com borboleta (corte lateral) — 20 cm', 0.2, 0.05, 0.05], igreja: ['Abridor "chave de igreja" (lata + garrafa) — 11,5 cm', 0.12, 0.02, 0.01], p38: ['Abridor militar P-38 dobrável — 3,8 cm', 0.04, 0.017, 0.005], eletrico: ['Abridor elétrico de bancada — 15 × 11 × 20 cm', 0.15, 0.11, 0.2] };
  function modelos(tab, fn) { const o = {}; Object.keys(tab).forEach((k) => { const [rot, w, d, h] = tab[k]; o[k] = { rotulo: rot, w, d, h, semProto353: true, build: (P, c) => fn(P, c, k) }; }); return o; }
  const DOCS = {
    verdura365: { r: 'Verduras (folhas, flores e hastes): repolho, alface, espinafre, rúcula, agrião, acelga, chicória; brócolis, couve-flor, alcachofra; aipo, aspargo, palmito e ruibarbo. (A couve-manteiga está em "Hortaliça/legume".)', u: 'Objetos de mão.', m: 'Folhas modeladas como malhas curvas que nascem dentro do talo/miolo (concha, borda ondulada, curvatura); nervuras e cores em textura procedural (canvas).' },
    legume365: { r: 'Legumes (frutos, raízes, tubérculos e bulbos): tomate, pepino, abobrinha, berinjela, pimentão (3 cores), chuchu, abóbora, quiabo, vagem; beterraba, rabanete, nabo, batata-doce; inhame, cará; alho-poró e erva-doce. (Cebola, alho, cenoura, batata e aipim estão em "Hortaliça/legume".)', u: 'Objetos de mão.', m: 'Formas de torno deformadas: 5 gomos do tomate, 4 lóbulos do pimentão, 5 sulcos do chuchu, 10 gomos da abóbora, 5 quinas do quiabo; cascas em textura procedural (sardas, listras, pintas, anéis, lenticelas, fibras).' },
    'abridor-lata365': { r: 'Abridores de lata: de ponta ("bico de papagaio"), de rodinha com borboleta, "chave de igreja", militar P-38 e elétrico.', u: 'Objeto de mão. E: abre/fecha os cabos (rodinha), a lâmina (P-38) e baixa a alavanca (elétrico).', m: 'De ponta: 14–17 cm, lâmina de aço carbono com gancho; rodinha: 18–22 cm, disco de corte Ø ~22 mm e roda de arrasto serrilhada, corte por cima (deixa borda afiada) ou lateral (abre pela costura, sem borda cortante); chave de igreja: 10–12 cm; P-38: 38 × 17 mm (patente de 1942, ração C dos EUA); elétrico: 60–100 W, ímã que segura a tampa.' },
  };
  (function registrar(n) {
    const CC = window.CatalogoCasa; if (!CC || !CC.reg || !window.ObjDet) { if (n < 200) setTimeout(() => registrar(n + 1), 300); return; } if (ObjDet.REG.verdura365) return;
    CC.reg('verdura365', { rotulo: 'Verdura (folhas, flores e hastes: repolho, alface, espinafre, rúcula, agrião, acelga, chicória, brócolis, couve-flor, alcachofra, aipo, aspargo, palmito, ruibarbo)', icone: '🥬', cat: 'alimentos', mao: true, nomeMao: 'a verdura', modelos: modelos(V, verdura) });
    CC.reg('legume365', { rotulo: 'Legume (frutos, raízes, tubérculos e bulbos: tomate, pepino, abobrinha, berinjela, pimentão, chuchu, abóbora, quiabo, vagem, beterraba, rabanete, nabo, batata-doce, inhame, cará, alho-poró, erva-doce)', icone: '🍅', cat: 'alimentos', mao: true, nomeMao: 'o legume', modelos: modelos(L, legume) });
    CC.reg('abridor-lata365', { rotulo: 'Abridor de latas (de ponta, de rodinha, chave de igreja, P-38, elétrico)', icone: '🥫', cat: 'cozinha', mao: true, nomeMao: 'o abridor', modelos: modelos(A, abridor) });
    (function docs(m) { const D = window.ObjDocsDados && ObjDocsDados.D; if (!D) { if (m < 100) setTimeout(() => docs(m + 1), 500); return; } Object.keys(DOCS).forEach((k) => { if (!D[k]) D[k] = DOCS[k]; }); })(0);
  })(0);
  window.Hortifruti365 = { verdura, legume, abridor, folha, torno, V, L, A };
})();
