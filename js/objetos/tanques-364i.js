/* =====================================================================================================================
 * js/objetos/tanques-364i.js — [364ª rodada, lote I, 13/12/2026] TANQUES: DE GUERRA (DIRIGÍVEL, TORRE, CANHÃO, DESTRUIÇÃO) E DE UTILIDADE.
 *
 * Pedido (verbatim): "Sobre novos objetos, tanque (todos os significados e variantes). Tanque de guerra com motores, lagartas (esteira
 * contínua), correias, abertura em cima, canhão, controles internos, sistemática de movimentação, dirigibilidade e destruição. Tipos de
 * camuflagens e outras configurações. Outros tipos de tanque e variações, tanque de plástico para lavar roupas, tanque de inox, tanque
 * agrícola, tanque para lavar caixas, tanque para fluidos, tanque para combustível, tanque de água. Pesquise sobre cada um, formatos,
 * modelos, tipos, medidas, variações. Tanto os industriais quanto os usados no comércio."
 *
 * 1. 'tanque-guerra364' — carro de combate (nomes genéricos, sem marcas): principal moderno 120 mm, médio dos anos 1940 (75 mm), leve de
 *    reconhecimento (30 mm) e romboide da 1ª Guerra (canhões nas casamatas). Partes:
 *    • lagartas de ESTEIRA CONTÍNUA: uma fita fechada que envolve roda motriz (dentada, atrás), roda guia (frente), rodas de apoio e roletes;
 *      a textura dos elos corre com a velocidade de CADA lado (no giro sobre o eixo um lado vai para a frente e o outro para trás) e as
 *      rodas giram junto;
 *    • motor no compartimento traseiro (tampa que abre com E): bloco em V, cabeçotes, radiador, ventoinhas e CORREIAS nas polias;
 *    • ABERTURA EM CIMA: escotilha do comandante na torre e do motorista no casco (E ou H dirigindo);
 *    • CANHÃO na torre (a torre gira e o canhão eleva), metralhadora no teto, antena, saias laterais, tanques externos (opções);
 *    • CONTROLES INTERNOS: banco e alavancas/manche do motorista, pedais, painel com mostradores, banco e periscópio/mira do atirador,
 *      culatra do canhão e munição (vistos pela escotilha aberta ou na câmera de dentro).
 *    DIRIGIBILIDADE (pelo sistema dos veículos: E entra/sai, C troca a câmera): W/S acelera e freia/ré, A/D esterça por diferença de
 *    velocidade das lagartas (parado, gira no próprio eixo — "pivot steer"), ←/→ gira a torre, ↑/↓ eleva o canhão, Espaço dispara,
 *    H abre/fecha a escotilha. DESTRUIÇÃO: o projétil segue trajetória balística; ao bater no chão, num objeto ou num veículo explode
 *    (clarão, fumaça, estilhaços) e causa dano em volta; o tanque atingido perde mobilidade, depois a torre; a 100% pega fogo e fica a
 *    carcaça fumegando (a torre é arrancada). Reparar no painel.
 *    CAMUFLAGENS: verde-oliva, areia (deserto), floresta (3 cores), inverno, urbana, digital (pixels) e listrada; número na torre.
 * 2. 'tanque364' — tanques de utilidade (comércio e indústria): lavar roupa de plástico (coluna ou parede), de mármore sintético, de inox
 *    (lavanderia, cuba dupla), resfriador de leite, tanque agrícola de polietileno, carreta pipa, lavadora de caixas, IBC 1000 L, tanque
 *    vertical de fluidos (aço, com escada), tanque aéreo de combustível (bacia de contenção), tanque de água vertical de polietileno e
 *    reservatório elevado tipo taça. Abertos mostram a água no nível escolhido.
 * Pesquisa: assets/pesquisas/tanques-364.md (nota 234). JavaScript global puro; file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const V3 = () => window.View3D, OD = () => window.ObjDet;
  const toast = (t, d) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: d || 2200 }); } catch (e) { /* ignora */ } };
  const gravar = (o, patch) => { try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, patch); else Object.assign(o, patch); } catch (e) { Object.assign(o, patch); } };
  const TQ = (o) => Object.assign({ camuflagem: 'oliva', numero: '', saias: true, metralhadora: true, antena: true, tanquesExt: false, torre: 0, elev: 0, dano: 0 }, (o && o.tq364) || {});

  /* ═════════════════════ CAMUFLAGENS ═════════════════════ */
  const CAMU = {
    oliva: { rot: 'Verde-oliva (liso)', cores: ['#4b5320'] },
    areia: { rot: 'Areia (deserto)', cores: ['#c2a878', '#a88f62'] },
    floresta: { rot: 'Floresta (verde, marrom e preto)', cores: ['#4b5a2a', '#6b4f2a', '#1f2418'] },
    inverno: { rot: 'Inverno (branco com cinza)', cores: ['#e8eae6', '#9aa09a', '#5d625c'] },
    urbana: { rot: 'Urbana (blocos cinza)', cores: ['#9a9d9e', '#5c6063', '#d1d3d0'] },
    digital: { rot: 'Digital (pixels)', cores: ['#6d7246', '#9b8e5f', '#3d4128', '#c2b58a'] },
    listrada: { rot: 'Listrada (faixas)', cores: ['#77703f', '#2d2a1c'] },
  };
  function desenharCamu(k) {
    return (g, w, h) => {
      const C = CAMU[k] || CAMU.oliva; let s = k.length * 131 + 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
      g.fillStyle = C.cores[0]; g.fillRect(0, 0, w, h);
      if (k === 'digital') { const p = 8; for (let y = 0; y < h; y += p) for (let x = 0; x < w; x += p) { const t = (Math.sin(x * 0.03 + Math.sin(y * 0.05) * 2) + Math.cos(y * 0.04 - x * 0.01)) + r() * 0.8; const i = t > 1.2 ? 3 : t > 0.6 ? 2 : t > 0 ? 1 : 0; g.fillStyle = C.cores[i % C.cores.length]; g.fillRect(x, y, p, p); } }
      else if (k === 'urbana') { for (let i = 0; i < 60; i++) { g.fillStyle = C.cores[1 + (i % 2)]; g.fillRect(r() * w, r() * h, 20 + r() * 70, 14 + r() * 40); } }
      else if (k === 'listrada') { g.fillStyle = C.cores[1]; for (let i = 0; i < 9; i++) { const x0 = r() * w; g.beginPath(); g.moveTo(x0, 0); g.bezierCurveTo(x0 + 40, h * 0.3, x0 - 30, h * 0.6, x0 + 25, h); g.lineTo(x0 + 25 + 14 + r() * 14, h); g.bezierCurveTo(x0 - 10, h * 0.6, x0 + 60, h * 0.3, x0 + 18 + r() * 12, 0); g.fill(); } }
      else if (C.cores.length > 1) { for (let c = 1; c < C.cores.length; c++) for (let i = 0; i < (k === 'inverno' ? 10 : 16); i++) { g.fillStyle = C.cores[c]; g.beginPath(); const cx = r() * w, cy = r() * h, n = 7; for (let j = 0; j <= n; j++) { const a = j / n * TAU, rr = (18 + r() * 30) * (c === 2 ? 0.6 : 1); const x = cx + Math.cos(a) * rr * 1.6, y = cy + Math.sin(a) * rr; if (j) g.lineTo(x, y); else g.moveTo(x, y); } g.closePath(); g.fill(); } }
      for (let i = 0; i < 1500; i++) { g.fillStyle = 'rgba(0,0,0,' + (0.03 + r() * 0.05) + ')'; g.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2); }   /* sujeira/poeira */
    };
  }
  const matCamu = (K, o, dano) => { const c = TQ(o), k = CAMU[c.camuflagem] ? c.camuflagem : 'oliva', m = K.textura('tq364camu_' + k + (dano >= 100 ? '_q' : ''), (g, w, h) => { desenharCamu(k)(g, w, h); if (dano >= 100) { g.fillStyle = 'rgba(20,16,12,0.82)'; g.fillRect(0, 0, w, h); } }, 256, 256, { roughness: 0.78, metalness: 0.2 }); if (m && m.userData) m.userData.manterTextura = true; return m; };

  /* ═════════════════════ ESTEIRA CONTÍNUA (fita fechada em volta das rodas) ═════════════════════ */
  function cascoConvexo(pts) {
    pts = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], up = []; pts.forEach((p) => { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); });
    for (let i = pts.length - 1; i >= 0; i--) { const p = pts[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); }
    up.pop(); lo.pop(); return lo.concat(up);   /* anti-horário */
  }
  /** rodas = [[x, y, r]…] → contorno da esteira (x frente, y altura) e comprimento */
  function trilha(rodas, esp) {
    const pts = []; rodas.forEach(([x, y, r]) => { for (let i = 0; i < 28; i++) { const a = i / 28 * TAU; pts.push([x + Math.cos(a) * (r + esp), y + Math.sin(a) * (r + esp)]); } });
    const h = cascoConvexo(pts); let L = 0; const s = [0]; for (let i = 1; i <= h.length; i++) { const a = h[i - 1], b = h[i % h.length]; L += Math.hypot(b[0] - a[0], b[1] - a[1]); s.push(L); }
    return { h, s, L };
  }
  function geoEsteira(T, tr, larg, esp, z0, elo) {
    const n = tr.h.length, nElo = Math.max(8, Math.round(tr.L / elo)), kU = nElo / tr.L, pos = [], uv = [], idx = [];
    const nor = (i) => { const a = tr.h[(i - 1 + n) % n], b = tr.h[(i + 1) % n]; const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; };   /* para fora (contorno anti-horário) */
    for (let i = 0; i <= n; i++) {
      const p = tr.h[i % n], nn = nor(i % n), u = tr.s[i] * kU, pi = [p[0] - nn[0] * esp, p[1] - nn[1] * esp];
      [[p, -1], [p, 1], [pi, -1], [pi, 1]].forEach(([q, sz], j) => { pos.push(q[0], q[1], z0 + sz * larg / 2); uv.push(u, j % 2 ? 1 : 0); });
    }
    for (let i = 0; i < n; i++) {
      const a = i * 4, b = (i + 1) * 4;
      idx.push(a, b, a + 1, a + 1, b, b + 1);              /* face de fora (garras) */
      idx.push(a + 2, a + 3, b + 2, a + 3, b + 3, b + 2);  /* face de dentro */
      idx.push(a, a + 2, b, a + 2, b + 2, b);              /* lados */
      idx.push(a + 1, b + 1, a + 3, a + 3, b + 1, b + 3);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  let _texElo = null;
  function texElo(T) {
    if (_texElo) return _texElo; const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64; const g = cv.getContext('2d');
    g.fillStyle = '#2b2b29'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#4a4945'; g.fillRect(4, 4, 56, 56); g.fillStyle = '#1a1a19'; g.fillRect(0, 28, 64, 8);   /* placa do elo e garra */
    g.fillStyle = '#5e5c56'; g.fillRect(28, 0, 8, 64); g.fillStyle = 'rgba(120,90,60,0.35)'; for (let i = 0; i < 80; i++) g.fillRect(Math.random() * 64, Math.random() * 64, 2, 2);   /* pino central e barro */
    _texElo = new T.CanvasTexture(cv); _texElo.wrapS = _texElo.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) _texElo.colorSpace = T.SRGBColorSpace; return _texElo;
  }

  /* ═════════════════════ MODELOS DE GUERRA (x = frente, z = direita) ═════════════════════ */
  const GUERRA = {
    mbt: { rotulo: 'Carro de combate principal moderno (canhão 120 mm, 4 tripulantes) — 9,8 × 3,7 × 2,4 m', L: 7.9, W: 3.7, H: 2.4, canhao: 5.3, cal: 0.12, rodas: 7, rw: 0.36, alt: 1.05, torre: { x: -0.2, w: 3.4, l: 3.6, h: 0.75, forma: 'cunha' },
      esp: { massa: 62000, cv: 1500, vmax: 68, t100: 60, wb: 4.6 }, tripulacao: 4 },
    medio40: { rotulo: 'Tanque médio dos anos 1940 (canhão 75 mm, torre fundida arredondada) — 5,9 × 2,6 × 2,7 m', L: 5.9, W: 2.6, H: 2.7, canhao: 2.4, cal: 0.075, rodas: 5, rw: 0.33, alt: 1.15, torre: { x: 0.1, w: 1.9, l: 2.0, h: 0.8, forma: 'redonda' },
      esp: { massa: 30000, cv: 400, vmax: 40, t100: 70, wb: 3.4 }, tripulacao: 5, inclinado: true },
    leve: { rotulo: 'Tanque leve de reconhecimento (canhão automático 30 mm) — 4,6 × 2,4 × 2,1 m', L: 4.6, W: 2.4, H: 2.1, canhao: 2.0, cal: 0.03, rodas: 5, rw: 0.27, alt: 0.95, torre: { x: -0.1, w: 1.6, l: 1.7, h: 0.6, forma: 'cunha' },
      esp: { massa: 12000, cv: 330, vmax: 60, t100: 25, wb: 2.6 }, tripulacao: 3 },
    romboide: { rotulo: 'Tanque romboide da 1ª Guerra (esteiras em volta do casco, canhões nas casamatas laterais) — 8,0 × 4,2 × 2,5 m', L: 8.0, W: 4.2, H: 2.5, canhao: 1.2, cal: 0.057, rodas: 0, rw: 0.2, alt: 0, romboide: true,
      esp: { massa: 28000, cv: 105, vmax: 6.5, t100: 200, wb: 4.5 }, tripulacao: 8 },
  };
  /* rodas de cada lado: motriz (atrás, alta), guia (frente, alta), apoio (no chão), roletes de retorno */
  function rodasDe(m) {
    if (m.romboide) { const L = m.L, H = m.H; return [[-L / 2 + 0.5, 0.45, 0.42], [L / 2 - 0.25, H * 0.68, 0.32], [L / 2 - 1.2, 0.3, 0.28], [-L / 2 + 1.4, 0.3, 0.28], [-L / 2 + 0.25, H * 0.82, 0.32], [L / 2 - 0.9, H - 0.25, 0.22], [-L / 2 + 1.0, H - 0.25, 0.22]]; }
    const L = m.L, rw = m.rw, n = m.rodas, x0 = -L / 2 + 0.95, x1 = L / 2 - 1.0, out = [];
    for (let i = 0; i < n; i++) out.push([x0 + (x1 - x0) * i / (n - 1), rw + 0.06, rw]);
    out.motriz = [-L / 2 + 0.38, m.alt * 0.72, 0.32]; out.guia = [L / 2 - 0.35, m.alt * 0.62, 0.3];
    out.roletes = [0.3, -0.3, 0.9, -0.9].slice(0, n > 5 ? 3 : 2).map((x) => [x * L / 4, m.alt * 0.86, 0.1]);
    return out;
  }
  function construirGuerra(P, c, mk) {
    const { T, K, obj } = c, m = GUERRA[mk], q = TQ(obj), dano = +q.dano || 0, morto = dano >= 100;
    const camu = matCamu(K, obj, dano), aco = K.metal(morto ? 0x1b1a18 : 0x3d3f3b, 0.55), esc = K.plastico(0x1d1f1c, 0.7), borr = K.borracha(0x151515);
    const L = m.L, W = m.W, tw = Math.min(0.65, W * 0.18), zT = W / 2 - tw / 2, alt = m.alt;
    const rods = rodasDe(m), R = c.g.userData;
    R.tq364 = { mk, lados: {}, rodas: { e: [], d: [] } };
    /* ── lagartas (esteira contínua) e rodas, um conjunto por lado ── */
    const todas = m.romboide ? rods : rods.concat([rods.motriz, rods.guia], rods.roletes);
    const tr = trilha(todas, 0.04);
    [-1, 1].forEach((sd) => {
      const lado = sd < 0 ? 'e' : 'd', tex = texElo(T).clone(); tex.needsUpdate = true; tex.repeat.set(1, 1);
      const mat = new T.MeshStandardMaterial({ map: tex, roughness: 0.85, metalness: 0.45, color: morto ? 0x555555 : 0xffffff }); mat.userData = { manterTextura: true };
      P.sub(0, 0, 0, { parte: 'esteira:' + lado }, (Q) => { Q.add(geoEsteira(T, tr, tw, 0.07, sd * zT, 0.16), mat, 0, 0, 0); });
      R.tq364.lados[lado] = { tex, L: tr.L };
      todas.forEach(([x, y, r], i) => {
        const g = P.sub(x, y, sd * zT, { parte: 'roda364' }, (Q) => {
          Q.cil(r, r, tw * 0.82, 0, 0, 0, aco, { rx: Math.PI / 2, seg: 20 }); Q.cil(r * 0.98, r * 0.98, tw * 0.86, 0, 0, 0, borr, { rx: Math.PI / 2, seg: 20 });
          Q.cil(r * 0.35, r * 0.35, tw * 0.9, 0, 0, 0, K.metal(0x6b6d68, 0.4), { rx: Math.PI / 2, seg: 10 });
          if (!m.romboide && rods.motriz && x === rods.motriz[0] && y === rods.motriz[1]) for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; Q.caixa(0.06, 0.07, tw * 0.5, Math.cos(a) * (r + 0.03), Math.sin(a) * (r + 0.03), 0, aco, { rz: a, semArred: true }); }   /* dentes da roda motriz */
          for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; Q.caixa(0.03, 0.03, 0.02, Math.cos(a) * r * 0.62, Math.sin(a) * r * 0.62, sd * tw * 0.44, aco, { semArred: true }); }   /* parafusos (mostram o giro) */
        });
        R.tq364.rodas[lado].push({ g, r });
        void i;
      });
    });
    if (m.romboide) {
      /* [378ª] chapas laterais em losango por dentro da lagarta (como nos tanques de 1916): as rodas giravam no ar, sem nada que as segurasse */
      const pc = todas.map(([x, y]) => [x, y]).sort((a, b) => a[0] - b[0] || a[1] - b[1]), cruz = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), meia = (L2) => { const h = []; L2.forEach((p) => { while (h.length > 1 && cruz(h[h.length - 2], h[h.length - 1], p) <= 0) h.pop(); h.push(p); }); h.pop(); return h; };
      const cas = meia(pc).concat(meia(pc.slice().reverse())), sh = new T.Shape(); cas.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y))); sh.closePath();
      [-1, 1].forEach((sd) => P.extrudar(sh, tw * 0.5, 0, 0, sd * zT, camu)); construirRomboide(P, c, m, camu, aco, esc, q); return;
    }
    /* ── casco (perfil lateral com glacis inclinado, extrudado na largura entre as lagartas) ── */
    const hw = W - 2 * tw - 0.04, yb = 0.42, yt = alt + 0.25, gl = m.inclinado ? 1.4 : 1.1;
    const sh = new T.Shape([[-L / 2, yb], [L / 2 - gl * 0.75, yb], [L / 2, yb + 0.35], [L / 2 - gl * 0.2, yt - 0.12], [L / 2 - gl, yt], [-L / 2 + 0.1, yt], [-L / 2, yt - 0.25]].map(([x, y]) => new T.Vector2(x, y)));
    const gC = new T.ExtrudeGeometry(sh, { depth: hw, bevelEnabled: false }); gC.translate(0, 0, -hw / 2);
    /* [378ª] as escotilhas e a tampa do motor abriam PARA DENTRO, sobre a chapa fechada do casco: o motor, o banco e o painel nunca apareciam. Agora elas abrem
       para fora e a chapa de cima tem os vãos (motor, motorista e anel da torre); por dentro, o casco é escuro (antes se veria através dele). */
    {
      const p0 = gC.attributes.position, ps = [], v0 = [], xT0 = -L / 2 + 0.1, xT1 = L / 2 - gl; for (let i = 0; i < p0.count; i += 3) { if ([0, 1, 2].every((k) => Math.abs(p0.getY(i + k) - yt) < 1e-4)) continue; for (let k = 0; k < 3; k++) ps.push(p0.getX(i + k), p0.getY(i + k), p0.getZ(i + k)); } void v0;
      const gA = new T.BufferGeometry(); gA.setAttribute('position', new T.Float32BufferAttribute(ps, 3)); gA.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(ps.length / 3 * 2), 2)); gA.computeVertexNormals(); P.add(gA, camu, 0, 0, 0);
      const inB = K.plastico(0x2a2d22, 0.9).clone(); inB.side = T.BackSide; P.add(gA.clone(), inB, 0, 0, 0, { sx: 0.995, sy: 0.995, sz: 0.99 });
      const tp = new T.Shape([[xT0, -hw / 2], [xT1, -hw / 2], [xT1, hw / 2], [xT0, hw / 2]].map(([x, z]) => new T.Vector2(x, z))), furo = (x, z, r) => { const h = new T.Path(); h.absarc(x, z, r, 0, TAU, true); tp.holes.push(h); }, a0 = -L / 2 + 0.31, a1 = -L / 2 + 0.25 + 2.02, zm = hw * 0.42, rT = m.torre.w * 0.4;
      const hm = new T.Path(); hm.moveTo(a0, -zm); hm.lineTo(a0, zm); hm.lineTo(a1, zm); hm.lineTo(a1, -zm); hm.closePath(); tp.holes.push(hm); furo(L / 2 - gl - 0.3, hw * 0.22 - 0.3, 0.27); if (m.torre.x - rT > a1 + 0.05 && m.torre.x + rT < L / 2 - gl - 0.62) furo(m.torre.x, 0, rT);
      const gT2 = new T.ExtrudeGeometry(tp, { depth: 0.03, bevelEnabled: false, curveSegments: 10 }); gT2.rotateX(-Math.PI / 2); P.add(gT2, camu, 0, yt - 0.03, 0);
    }
    /* para-lamas sobre as lagartas (com saias opcionais) */
    [-1, 1].forEach((sd) => { P.caixa(L * 0.96, 0.04, tw + 0.08, 0, yt - 0.02, sd * zT, camu, { semArred: true }); if (q.saias) P.caixa(L * 0.86, alt * 0.52, 0.025, -0.05, yt - alt * 0.27, sd * (W / 2 + 0.02), camu, { semArred: true }); });
    if (q.tanquesExt) [-1, 1].forEach((sd) => P.cilDeitado(0.22, 0.9, 'x', -L / 2 + 0.6, yt + 0.22, sd * (hw / 2 - 0.3), K.pintado(0x3a3f2a)));
    /* faróis, ganchos de reboque, escapamento */
    [-1, 1].forEach((sd) => { P.cil(0.08, 0.08, 0.08, L / 2 - gl * 0.35, yt - 0.03, sd * (hw / 2 - 0.15), K.emissor(0xfff1c4, 0.6), { rz: Math.PI / 2, seg: 12 }); P.toro(0.07, 0.02, L / 2 + 0.02, yb + 0.25, sd * hw * 0.3, aco, { ry: Math.PI / 2 }); P.caixa(0.05, 0.14, 0.3, -L / 2 - 0.02, yt - 0.18, sd * hw * 0.25, esc, { semArred: true }); });
    /* ── compartimento do motor (atrás): tampa que abre; motor em V, radiador, ventoinhas e correias ── */
    const xm = -L / 2 + 1.25, lm = 2.1;
    P.sub(-L / 2 + 0.25, yt, 0, { parte: 'motor364', movel: { chave: 'motor364', tipo: 'porta', eixo: 'z', angulo: 1.4, rotulos: ['abrir a tampa do motor', 'fechar a tampa do motor'] } }, (Q) => {
      Q.caixa(lm, 0.05, hw * 0.9, lm / 2, 0.025, 0, camu, { semArred: true }); for (let k = 0; k < 6; k++) Q.caixa(lm * 0.3, 0.012, hw * 0.06, lm * 0.62, 0.055, (k - 2.5) * hw * 0.12, esc, { semArred: true });   /* grades */
    });
    P.caixa(lm - 0.1, 0.02, hw - 0.03, xm, yt - 0.6, 0, K.metal(0x2a2b28, 0.6), { semArred: true });
    const blocoW = hw * 0.32; [-1, 1].forEach((sd) => { P.caixa(1.2, 0.32, blocoW, xm + 0.1, yt - 0.35, sd * blocoW * 0.62, K.metal(0x55585a, 0.4), { rx: sd * 0.5, semArred: true }); for (let k = 0; k < 6; k++) P.caixa(0.15, 0.08, blocoW * 0.7, xm - 0.4 + k * 0.19, yt - 0.17, sd * blocoW * 0.85, K.metal(0x8a8f93, 0.35), { rx: sd * 0.5, semArred: true }); });   /* bloco em V e cabeçotes */
    P.caixa(0.12, 0.45, hw * 0.8, xm + lm / 2 - 0.15, yt - 0.3, 0, K.metal(0x7c7f80, 0.5), { semArred: true });   /* radiador */
    [-1, 1].forEach((sd) => { const px = xm + lm / 2 - 0.3, pz = sd * hw * 0.22; P.cil(0.2, 0.2, 0.03, px, yt - 0.25, pz, esc, { rz: Math.PI / 2, seg: 16 }); P.cil(0.03, 0.03, 0.12, px + 0.06, yt - 0.25, pz, K.metal(0x7c7f80, 0.5), { rz: Math.PI / 2, seg: 8 }); for (let k = 0; k < 6; k++) P.caixa(0.01, 0.16, 0.05, px - 0.02, yt - 0.25, pz, K.metal(0x2c2c2c, 0.5), { rx: k * Math.PI / 3, semArred: true }); });   /* ventoinhas */
    /* correias: polia do virabrequim → alternador e polias das ventoinhas */
    const pol = [[xm + lm / 2 - 0.42, yt - 0.48, 0.08], [xm + lm / 2 - 0.42, yt - 0.18, 0.05], [xm + lm / 2 - 0.42, yt - 0.28, 0.05]];
    pol.forEach(([x, y, r], i) => P.cil(r, r, 0.04, x, y, (i === 2 ? 1 : -1) * 0.18, K.metal(0x9aa0a6, 0.3), { rx: Math.PI / 2, seg: 16 }));
    [[0, 1], [0, 2]].forEach(([a, b]) => { const A = pol[a], B = pol[b], zz = (b === 2 ? 1 : -1) * 0.18; P.tubo([[A[0] - A[2], A[1], zz], [B[0] - B[2], B[1], zz]], 0.008, K.borracha(0x111111)); P.tubo([[A[0] + A[2], A[1], zz], [B[0] + B[2], B[1], zz]], 0.008, K.borracha(0x111111)); });
    /* ── posto do motorista (frente): escotilha, alavancas/manche, pedais, painel ── */
    const xd = L / 2 - gl - 0.3, zd = -hw * 0.22;
    P.sub(xd, yt, zd, { parte: 'escotilhaMot364', movel: { chave: 'escMot364', tipo: 'porta', eixo: 'x', angulo: -1.6, rotulos: ['abrir a escotilha do motorista', 'fechar a escotilha do motorista'] } }, (Q) => { Q.cil(0.3, 0.3, 0.05, 0, 0.03, 0.3, camu, { seg: 20 }); });
    /* [378ª] posto do motorista sobre um estrado no fundo do casco (nos tanques baixos o banco e os pedais saíam por baixo dele; painel e pedais flutuavam) */
    const yB = Math.max(yb + 0.02, yt - 1.0), yS = Math.max(yb + 0.2, yt - 0.85); P.caixa(1.3, 0.03, 0.62, xd + 0.05, yB, zd, aco, { semArred: true }); P.caixa(0.2, yS - yB, 0.2, xd - 0.15, (yS + yB) / 2, zd, aco, { semArred: true }); P.caixa(0.05, yt - 0.42 - yB, 0.3, xd + 0.5, (yt - 0.42 + yB) / 2, zd, aco, { semArred: true });
    P.caixa(0.45, 0.06, 0.45, xd - 0.15, yS, zd, K.tecido(0x3a3a2a));   /* banco */ P.caixa(0.06, 0.4, 0.45, xd - 0.4, yS + 0.21, zd, K.tecido(0x3a3a2a));
    [-1, 1].forEach((sd) => P.tubo([[xd + 0.15, yB, zd + sd * 0.12], [xd + 0.05, yS + 0.4, zd + sd * 0.12]], 0.015, K.metal(0x222222, 0.4)));   /* alavancas de esterço */
    P.caixa(0.3, 0.2, 0.5, xd + 0.38, yt - 0.42, zd, K.plastico(0x2b2f2a, 0.6)); for (let k = 0; k < 3; k++) P.cil(0.035, 0.035, 0.01, xd + 0.23, yt - 0.38, zd - 0.15 + k * 0.15, K.emissor(0x9fe870, 0.5), { rz: Math.PI / 2, seg: 12 });   /* painel com mostradores */
    [-1, 0, 1].forEach((k) => P.caixa(0.04, 0.12, 0.08, xd + 0.45, yB + 0.07, zd + k * 0.13, aco, { rz: -0.4, semArred: true }));   /* pedais */
    P.caixa(0.04, 0.06, 0.26, xd + 0.05, yt + 0.06, zd, K.vidro(0x5b7f88, 0.5));   /* periscópio */
    /* ── torre (gira) com canhão (eleva), escotilha do comandante, metralhadora, antena e controles do atirador ── */
    const t = m.torre, ty = yt, tx = t.x;
    const gT = P.sub(tx, ty + (morto ? 0.35 : 0), 0, { parte: 'torre364', ry: (q.torre || 0) + (morto ? 0.5 : 0), rx: morto ? 0.12 : 0 }, (Q) => {
      const hx = -t.l * 0.15 + 0.33, hz = t.w * 0.22, esc2 = K.plastico(0x23261c, 0.9);
      if (t.forma === 'redonda') { Q.torno([[0, 0], [t.w / 2, 0], [t.w / 2 * 0.98, t.h * 0.5], [t.w / 2 * 0.8, t.h]], 0, 0, 0, camu, { seg: 28 }); { const tt = new T.Shape(), hh = new T.Path(); tt.absarc(0, 0, t.w / 2 * 0.8, 0, TAU, false); hh.absarc(hx, -hz, 0.3, 0, TAU, true); if (Math.hypot(hx, hz) + 0.31 < t.w / 2 * 0.8) tt.holes.push(hh); const gg = new T.ShapeGeometry(tt, 28); gg.rotateX(-Math.PI / 2); Q.add(gg, camu, 0, t.h, 0); Q.cil(0.3, 0.3, t.h * 0.96, hx, t.h * 0.52, hz, esc2, { seg: 18, aberto: true }); Q.cil(0.3, 0.3, 0.01, hx, t.h * 0.05, hz, esc2, { seg: 18 }); } Q.cil(t.w * 0.5, t.w * 0.5, 0.08, 0, -0.03, 0, aco, { seg: 28 }); }
      else { const s2 = new T.Shape([[-t.l / 2, -t.w / 2], [t.l * 0.2, -t.w / 2], [t.l / 2, -t.w * 0.18], [t.l / 2, t.w * 0.18], [t.l * 0.2, t.w / 2], [-t.l / 2, t.w / 2]].map(([x, z]) => new T.Vector2(x, z))); { const hh = new T.Path(); hh.absarc(hx, hz, 0.3, 0, TAU, true); s2.holes.push(hh); Q.cil(0.299, 0.299, 0.01, hx, 0.06, hz, esc2, { seg: 18 }); }
        const g2 = new T.ExtrudeGeometry(s2, { depth: t.h, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 }); g2.rotateX(Math.PI / 2); g2.translate(0, t.h, 0); Q.add(g2, camu, 0, 0, 0);
        Q.caixa(t.l * 0.35, t.h * 0.7, t.w * 0.9, -t.l / 2 - t.l * 0.15, t.h * 0.5, 0, camu); }   /* nicho traseiro (cesto) */
      Q.cil(t.w * 0.42, t.w * 0.42, 0.06, 0, 0, 0, aco, { seg: 24 });   /* anel da torre */
      /* escotilha do comandante (abertura em cima) */
      Q.sub(-t.l * 0.15, t.h, t.w * 0.22, { parte: 'escotilha364', movel: { chave: 'escotilha364', tipo: 'porta', eixo: 'z', angulo: 1.9, rotulos: ['abrir a escotilha da torre', 'fechar a escotilha da torre'] } }, (H) => { H.cil(0.33, 0.33, 0.05, 0.33, 0.03, 0, camu, { seg: 22 }); H.caixa(0.06, 0.05, 0.12, 0.33, 0.07, 0, aco, { semArred: true }); });
      Q.cil(0.4, 0.4, 0.08, -t.l * 0.15 + 0.33, t.h + 0.02, t.w * 0.22, aco, { seg: 22, aberto: true });   /* aro da escotilha */
      for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; Q.caixa(0.08, 0.08, 0.06, -t.l * 0.15 + 0.33 + Math.cos(a) * 0.45, t.h + 0.05, t.w * 0.22 + Math.sin(a) * 0.45, K.vidro(0x4c6e78, 0.6)); }   /* periscópios */
      if (q.metralhadora) { Q.cil(0.12, 0.12, 0.06, -t.l * 0.1, t.h + 0.05, -t.w * 0.22, aco, { seg: 12 }); Q.cil(0.03, 0.04, 0.18, -t.l * 0.1, t.h + 0.13, -t.w * 0.22, aco, { seg: 10 }); Q.caixa(0.06, 0.06, 0.06, -0.05, t.h + 0.13, -t.w * 0.22, aco); Q.caixa(Math.abs(-0.05 + t.l * 0.1) + 0.06, 0.03, 0.06, (-0.05 - t.l * 0.1) / 2, t.h + 0.115, -t.w * 0.22, aco);   /* [378ª] pedestal até a arma */ Q.cilDeitado(0.02, 1.1, 'x', 0.35, t.h + 0.22, -t.w * 0.22, K.metal(0x1d1d1d, 0.4)); Q.caixa(0.35, 0.12, 0.1, -0.05, t.h + 0.2, -t.w * 0.22, K.metal(0x262626, 0.4)); }
      if (q.antena) Q.cil(0.006, 0.008, 2.2, t.forma === 'redonda' ? -t.w * 0.27 : -t.l * 0.45, t.h + 1.1, t.w * (t.forma === 'redonda' ? 0.25 : 0.38), K.metal(0x222222, 0.4), { seg: 6 });
      Q.caixa(0.35, 0.3, 0.3, t.l * 0.15, t.h + 0.12, t.w * 0.32, K.plastico(0x2f322c, 0.6));   /* mira do atirador */
      Q.caixa(0.1, 0.18, 0.4, t.l * 0.18, t.h + 0.13, t.w * 0.32, K.vidro(0x3d6670, 0.4));
      if (q.numero) { const mn = K.textura('tq364num_' + q.numero, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,0)'; g.fillRect(0, 0, w, h); g.fillStyle = '#f2f2ee'; g.font = 'bold 96px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(q.numero).slice(0, 4), w / 2, h / 2); }, 256, 128, { transparent: true }); if (mn.userData) mn.userData.manterTextura = true; [-1, 1].forEach((sd) => { const pl = new T.PlaneGeometry(0.7, 0.35); if (sd < 0) pl.rotateY(Math.PI); Q.add(pl, mn, -0.15, t.h * 0.55, sd * (t.w / 2 + 0.06)); }); }
      /* controles internos: banco do atirador, culatra e munição */
      Q.caixa(0.4, 0.06, 0.4, -0.2, -0.5, t.w * 0.25, K.tecido(0x3a3a2a)); Q.tubo([[-0.38, -0.48, t.w * 0.25], [-0.42, -0.2, t.w * 0.3], [-0.3, 0, t.w * 0.33]], 0.022, aco);   /* banco pendurado no anel da torre ([378ª]) */ Q.caixa(0.6, 0.35, 0.35, -0.35, 0.05, 0, K.metal(0x4a4d4f, 0.4));
      for (let k = 0; k < 8; k++) Q.cilDeitado(m.cal * 0.6, 0.8, 'x', -t.l / 2 - t.l * 0.12, t.h * 0.25 + (k % 2) * m.cal * 1.3, -t.w * 0.3 + Math.floor(k / 2) * m.cal * 1.3, K.metal(0xb08d57, 0.35));
      /* canhão (eleva em torno do munhão) */
      const fr = t.forma === 'redonda' ? t.w / 2 * 0.95 : t.l / 2;
      Q.sub(fr - 0.1, t.h * 0.5, 0, { parte: 'canhao364', rz: q.elev || 0 }, (Cn) => {
        Cn.caixa(0.5, 0.42, 0.7, 0.15, 0, 0, camu);   /* mantelete */
        Cn.cilDeitado(m.cal * 1.05, m.canhao, 'x', 0.4 + m.canhao / 2, 0, 0, aco);
        if (m.cal >= 0.07) Cn.cilDeitado(m.cal * 1.9, 0.9, 'x', 0.4 + m.canhao * 0.45, 0, 0, aco);   /* evacuador de fumos */
        Cn.cilDeitado(m.cal * 1.35, 0.25, 'x', 0.4 + m.canhao - 0.12, 0, 0, aco);   /* freio de boca */
      });
    });
    R.tq364.torre = gT;
  }
  function construirRomboide(P, c, m, camu, aco, esc, q) {
    const { T, K } = c, L = m.L, W = m.W, tw = 0.6, hw = W - 2 * tw - 0.04;
    /* caixa central — [378ª] oca, com o vão da escotilha no teto (a tampa abria sobre um bloco maciço) */
    { const lc = L * 0.72, hc = m.H * 0.62, yc = m.H * 0.5, inn = K.plastico(0x2a2d22, 0.9); [-1, 1].forEach((sd) => { P.caixa(lc, hc, 0.04, 0, yc, sd * (hw / 2 - 0.02), camu, { semArred: true }); P.caixa(lc - 0.08, hc - 0.04, 0.004, 0, yc, sd * (hw / 2 - 0.043), inn, { semArred: true }); P.caixa(0.04, hc, hw - 0.08, sd * (lc / 2 - 0.02), yc, 0, camu, { semArred: true }); P.caixa(0.004, hc - 0.04, hw - 0.09, sd * (lc / 2 - 0.043), yc, 0, inn, { semArred: true }); }); P.caixa(lc - 0.08, 0.04, hw - 0.08, 0, yc - hc / 2 + 0.02, 0, camu, { semArred: true });
      const tp = new T.Shape([[-lc / 2, -hw / 2], [lc / 2, -hw / 2], [lc / 2, hw / 2], [-lc / 2, hw / 2]].map(([x, z]) => new T.Vector2(x, z))), h = new T.Path(); h.moveTo(-0.97, -0.27); h.lineTo(-0.97, 0.27); h.lineTo(-0.43, 0.27); h.lineTo(-0.43, -0.27); h.closePath(); tp.holes.push(h); const g3 = new T.ExtrudeGeometry(tp, { depth: 0.04, bevelEnabled: false }); g3.rotateX(-Math.PI / 2); P.add(g3, camu, 0, yc + hc / 2 - 0.04, 0); }
    P.caixa(1.6, 1.0, 1.1, 0.8, m.H * 0.98, 0, camu);   /* cabine de comando no teto */
    [-1, 1].forEach((sd) => { P.caixa(1.5, 0.85, (W / 2 + 0.15 - hw / 2) + 0.1, 0, m.H * 0.45, sd * (W / 2 + 0.15 + hw / 2) / 2, camu);   /* [378ª] estrutura lateral entre a caixa e a casamata, por dentro da lagarta */ P.caixa(1.6, 0.95, 0.55, 0, m.H * 0.45, sd * (W / 2 + 0.15), camu); P.cilDeitado(m.cal, m.canhao, 'x', 0.6 + m.canhao / 2, m.H * 0.5, sd * (W / 2 + 0.25), aco); });   /* casamatas com canhões */
    P.sub(-1.0, m.H * 0.81 + 0.01, 0, { parte: 'escotilha364', movel: { chave: 'escotilha364', tipo: 'porta', eixo: 'z', angulo: 1.6, rotulos: ['abrir a escotilha', 'fechar a escotilha'] } }, (H) => { H.caixa(0.6, 0.05, 0.6, 0.3, 0.02, 0, camu, { semArred: true }); });
    P.caixa(0.5, 0.06, 0.5, -0.3, 0.6, -0.4, K.tecido(0x3a3a2a)); P.caixa(0.12, 0.2, 0.12, -0.3, 0.5, -0.4, aco); P.tubo([[0.17, 0.42, -0.4], [0.3, 1.1, -0.4]], 0.02, K.metal(0x222222, 0.4));   /* banco e alavanca de câmbio */
    P.caixa(1.8, 0.7, 0.9, -1.4, 0.75, 0, K.metal(0x55585a, 0.4)); P.cil(0.15, 0.15, 0.04, -0.5, 0.95, 0.42, K.metal(0x9aa0a6, 0.3), { rx: Math.PI / 2 }); P.cil(0.08, 0.08, 0.04, -0.5, 0.55, 0.42, K.metal(0x9aa0a6, 0.3), { rx: Math.PI / 2 });
    P.tubo([[-0.65, 0.95, 0.44], [-0.58, 0.55, 0.44]], 0.008, K.borracha(0x111111)); P.tubo([[-0.35, 0.95, 0.44], [-0.42, 0.55, 0.44]], 0.008, K.borracha(0x111111));   /* motor de 6 cilindros com correia */
    P.cil(0.08, 0.1, 0.9, -L * 0.3, m.H * 0.81 + 0.43, 0.3, esc, { seg: 10 });   /* escape */
    void q; void T;
  }

  /* ═════════════════════ DINÂMICA (dirigir pelo sistema dos veículos) ═════════════════════ */
  const GRP = new Map();   /* id → { g, eng, pick, R } */
  const S = { tiros: [], fx: null, fxEng: null, tecla: {}, explosoes: [] };
  function espec(o) { const m = GUERRA[OD().modeloDe(o)] || GUERRA.mbt; return Object.assign({ L: m.L + (m.canhao ? 0 : 0), W: m.W, H: m.H, estilo: 'maquina', nome: m.rotulo, pneu: 'esteira', motor: { cil: 12, comb: 'Diesel', desc: 'Motor diesel de ' + m.esp.cv + ' cv' } }, m.esp); }
  function posMot(o) { const m = GUERRA[OD().modeloDe(o)] || GUERRA.mbt; return m.romboide ? { x: 1.0, z: 0, y: m.H * 1.05 } : { x: m.torre.x - 0.3, z: 0.3, y: m.alt + 0.25 + m.torre.h + 0.55 }; }
  function sincronizar(view, o) {
    const R = GRP.get(o.id); if (!R || !R.g.parent) return; const H = (view._map && view._map.alturaPiso) || 2.8;
    R.g.position.set(o.x, (o.piso || 0) * H + (o.elevacao || 0), o.y); R.g.rotation.y = -(o.angulo || 0);
    if (!R.pick) R.pick = ((R.eng && R.eng.pickables) || []).find((k) => k.ref === o) || null;
    if (R.pick) { R.pick.pos.x = o.x; R.pick.pos.z = o.y; if (R.pick.center && R.pick.center !== R.pick.pos) { R.pick.center.x = o.x; R.pick.center.z = o.y; } if (R.pick.obb) R.pick.obb.rotY = -(o.angulo || 0); }
  }
  function animarLagartas(o, vE, vD, dt) {
    const R = GRP.get(o.id), D = R && R.g.userData.tq364; if (!D) return;
    [['e', vE], ['d', vD]].forEach(([k, v]) => { const L = D.lados[k]; if (L) { const n = Math.max(8, Math.round(L.L / 0.16)); L.tex.offset.x -= v * dt * n / L.L; } (D.rodas[k] || []).forEach((w) => { w.g.rotation.z -= v * dt / w.r; }); });
  }
  function dirigirTanque(view, dt) {
    const o = view._carroControlado, m = espec(o), q = TQ(o), k = view._keys || {}, dano = +q.dano || 0;
    if (!o._tq) o._tq = { v: 0, w: 0, torre: q.torre || 0, elev: q.elev || 0, recarga: 0 };
    const st = o._tq, mov = dano < 60 ? 1 - dano / 120 : dano < 100 ? 0.25 : 0;
    const vmax = m.vmax / 3.6 * mov, acel = 27.78 / m.t100 * 1.4 * (mov > 0 ? 1 : 0), W_ = k.KeyW, S_ = k.KeyS, A_ = k.KeyA, D_ = k.KeyD;
    let v = st.v; if (W_ && !S_) v += acel * dt; else if (S_ && !W_) v -= (v > 0.2 ? 6 : acel * 0.6) * dt; else v -= Math.sign(v) * Math.min(Math.abs(v), 3 * dt);
    v = cl(v, -vmax * 0.35, vmax);
    /* esterço por diferença das lagartas: rápido parado (pivot), mais lento andando */
    const wMax = (0.9 / (1 + Math.abs(v) / 6)) * (mov > 0 ? 1 : 0), alvoW = (D_ && !A_ ? 1 : A_ && !D_ ? -1 : 0) * wMax * (v < -0.1 ? -1 : 1);
    st.w += cl(alvoW - st.w, -2.5 * dt, 2.5 * dt);
    const ang1 = (o.angulo || 0) + st.w * dt, nx = o.x + Math.cos(ang1) * v * dt, nz = o.y + Math.sin(ang1) * v * dt;
    const VE = window.ObjDetVeiculos, hit = VE && VE.colisao && (Math.abs(v) > 0.01 || Math.abs(st.w) > 0.01) ? VE.colisao(view, o, nx, nz, ang1, m) : null;
    if (hit) { if (hit.ref && hit.ref.tipo && Math.abs(v) > 2) { /* o tanque passa por cima de carros: amassa */ if (hit.ref.tipo === 'carro' && VE.danificar) VE.danificar(hit.ref, Math.abs(v) * 12, 'Atropelado por um tanque'); } v = hit.tipo === 'parede' ? -v * 0.1 : v * 0.3; if (!(hit.ref && hit.ref.tipo === 'carro')) { st.v = v; } else { o.angulo = ang1; o.x = nx; o.y = nz; } }
    else { o.angulo = ang1; o.x = nx; o.y = nz; }
    st.v = v; o._velocidade = v; o._acel = 0;
    const meio = st.w * (m.W - 0.6) / 2; animarLagartas(o, v - meio, v + meio, dt);   /* lado esquerdo (z−) e direito (z+) */
    /* torre (←/→) e canhão (↑/↓) */
    const tDano = dano < 100 ? 1 : 0, gm = GUERRA[OD().modeloDe(o)] || GUERRA.mbt;
    if (!gm.romboide) {
      if (k.ArrowLeft) st.torre += 0.6 * dt * tDano; if (k.ArrowRight) st.torre -= 0.6 * dt * tDano;
      if (k.ArrowUp) st.elev = Math.min(0.35, st.elev + 0.3 * dt * tDano); if (k.ArrowDown) st.elev = Math.max(-0.12, st.elev - 0.3 * dt * tDano);
      const R = GRP.get(o.id), D = R && R.g.userData.tq364; if (D && D.torre) { D.torre.rotation.y = st.torre; const cn = D.torre.children.find((x) => x.userData && x.userData.parte === 'canhao364'); if (cn) cn.rotation.z = st.elev; }
    }
    st.recarga = Math.max(0, st.recarga - dt);
    if (k.Space && !S.tecla.Space && st.recarga <= 0 && dano < 100) { atirar(view, o); st.recarga = gm.cal >= 0.07 ? 4 : 0.35; }
    S.tecla.Space = !!k.Space;
    if (k.KeyH && !S.tecla.KeyH) { const ab = Object.assign({}, o.abertos || {}); ab.escotilha364 = !ab.escotilha364; gravar(o, { abertos: ab }); toast(ab.escotilha364 ? '🔓 Escotilha aberta' : 'Escotilha fechada'); }
    S.tecla.KeyH = !!k.KeyH;
    sincronizar(view, o);
    try { if (window.AudioFX && AudioFX.tocarSomMotorCarro) AudioFX.tocarSomMotorCarro(mov > 0 && (Math.abs(v) > 0.1 || W_ || A_ || D_), v * 0.6); } catch (e) { /* ignora */ }
  }
  function guardarPose(o) { if (!o || !o._tq) return; const q = Object.assign({}, TQ(o), { torre: +o._tq.torre.toFixed(3), elev: +o._tq.elev.toFixed(3) }); gravar(o, { tq364: q, x: o.x, y: o.y, angulo: o.angulo }); }

  /* ═════════════════════ TIRO, EXPLOSÃO E DANO ═════════════════════ */
  function som(dur, f0, vol) {
    try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; const ac = som.ac || (som.ac = new AC()); const n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3); const s = ac.createBufferSource(); s.buffer = b; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = f0; const g = ac.createGain(); g.gain.value = vol; s.connect(f); f.connect(g); g.connect(ac.destination); s.start(); } catch (e) { /* ignora */ }
  }
  function fx(eng) {
    if (S.fx && S.fxEng === eng && S.fx.pontos.parent) return S.fx; if (!window.ParticleEmitter || !eng || !eng.scene) return null;
    S.fx = new ParticleEmitter(eng.THREE, { max: 2500, gravidade: 1.2, arrasto: 0.6, vida: 3, tam: 0.5, cresce: 1.6, corA: 0x3a3734, corB: 0x6b6560, alfa: 0.6, nome: 'tq364-fumaca' }); S.fxEng = eng; eng.scene.add(S.fx.pontos); return S.fx;
  }
  function atirar(view, o) {
    const eng = view._engine, R = GRP.get(o.id), D = R && R.g.userData.tq364, T = eng && eng.THREE; if (!T || !D) return;
    const gm = GUERRA[OD().modeloDe(o)] || GUERRA.mbt; let p, dir;
    if (D.torre) { const cn = D.torre.children.find((x) => x.userData && x.userData.parte === 'canhao364'); cn.updateMatrixWorld(true); p = cn.localToWorld(new T.Vector3(0.4 + gm.canhao + 0.1, 0, 0)); const b = cn.localToWorld(new T.Vector3(0, 0, 0)); dir = p.clone().sub(b).normalize(); }
    else { R.g.updateMatrixWorld(true); p = R.g.localToWorld(new T.Vector3(0.6 + gm.canhao, gm.H * 0.5, gm.W / 2 + 0.25)); dir = new T.Vector3(Math.cos(o.angulo || 0), 0.02, Math.sin(o.angulo || 0)); }
    const vel = gm.cal >= 0.07 ? 220 : 160, bala = new T.Mesh(new T.SphereGeometry(Math.max(0.04, gm.cal * 0.6), 10, 8), new T.MeshBasicMaterial({ color: 0xffd27a }));
    bala.position.copy(p); bala.userData.semPick = true; eng.scene.add(bala);
    S.tiros.push({ m: bala, v: dir.multiplyScalar(vel), dono: o, t: 0, eng, cal: gm.cal });
    /* clarão na boca e fumaça; recuo */
    const f = fx(eng); if (f) f.emitir(gm.cal >= 0.07 ? 40 : 8, p, { x: dir.x * 0.02, y: 0.5, z: dir.z * 0.02 }, 1.2, { vida: 1.6, tam: 0.6 });
    const luz = new T.PointLight(0xffb060, 300, 30, 1.5); luz.position.copy(p); eng.scene.add(luz); setTimeout(() => { eng.scene.remove(luz); }, 90);
    if (window.Acess376) Acess376.som(p, { rotulo: gm.cal >= 0.07 ? 'tiro de canhão' : 'rajada', cat: 'impacto' }); 
    som(gm.cal >= 0.07 ? 1.2 : 0.25, gm.cal >= 0.07 ? 700 : 2200, gm.cal >= 0.07 ? 0.9 : 0.4);
    if (o._tq && gm.cal >= 0.07) o._tq.v -= 0.4;
  }
  function pontoEmObjeto(eng, x, y, z, ignora) {
    for (const k of (eng && eng.pickables) || []) {
      const r = k.ref; if (!r || r === ignora || !k.obb || k.type !== 'object' || /^(piso|vaga|telha|teto)/.test(r.tipo || '')) continue;
      const dy = y - k.pos.y; if (Math.abs(dy) > k.obb.half.y) continue; const rot = k.obb.rotY || 0, c2 = Math.cos(rot), s2 = Math.sin(rot), dx = x - k.pos.x, dz = z - k.pos.z;
      const lx = dx * c2 - dz * s2, lz = dx * s2 + dz * c2; if (Math.abs(lx) < k.obb.half.x && Math.abs(lz) < k.obb.half.z) return r;
    }
    return null;
  }
  function explodir(eng, p, forca, atingido) {
    const T = eng.THREE, f = fx(eng); if (f) { f.emitir(Math.round(60 * forca), p, { x: 0, y: 2.5, z: 0 }, 3 * forca, { vida: 3.5, tam: 0.9 * forca }); }
    const bola = new T.Mesh(new T.SphereGeometry(1, 16, 12), new T.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.95, blending: T.AdditiveBlending, depthWrite: false })); bola.position.copy(p); bola.userData.semPick = true; bola.raycast = () => {}; eng.scene.add(bola);
    const luz = new T.PointLight(0xffc27a, 600 * forca, 40, 1.6); luz.position.copy(p).add(new T.Vector3(0, 1, 0)); eng.scene.add(luz);
    const N = 24, est = []; for (let i = 0; i < N; i++) { const e = new T.Mesh(new T.BoxGeometry(0.12, 0.04, 0.1), new T.MeshStandardMaterial({ color: 0x2a2520 })); e.position.copy(p); e.userData.semPick = true; eng.scene.add(e); const a = Math.random() * TAU, s = 3 + Math.random() * 8 * forca; est.push({ e, v: [Math.cos(a) * s, 3 + Math.random() * 7, Math.sin(a) * s] }); }
    S.explosoes.push({ bola, luz, est, t: 0, eng, forca, y0: p.y });
    if (window.Acess376) Acess376.som(p, { rotulo: 'explosão', cat: 'impacto' }); 
    som(1.4, 500, 0.8 * Math.min(1, forca));
    /* dano em volta: tanques, carros e estruturas */
    const V = V3(), map = V && V._map, raio = 3 + 3 * forca;
    ((map && map.objects) || []).forEach((q) => {
      const d = Math.hypot(q.x - p.x, q.y - p.z); if (d > raio && q !== atingido) return; const dm = q === atingido ? 40 + 25 * forca : 45 * forca * (1 - d / raio);
      if (q.tipo === 'tanque-guerra364') danificarTanque(q, dm); else if (q.tipo === 'carro' && window.ObjDetVeiculos && ObjDetVeiculos.danificar) ObjDetVeiculos.danificar(q, dm * 1.4, 'Explosão de projétil');
      else if (q === atingido && window.DestructionEngine && DestructionEngine.danificarEstrutura) { try { DestructionEngine.danificarEstrutura(q, p.x, p.z, dm, 'Projétil de tanque'); } catch (e) { /* ignora */ } }
    });
  }
  function danificarTanque(o, d) {
    const q = TQ(o), antes = +q.dano || 0, novo = Math.min(100, antes + d); if (novo === antes) return;
    gravar(o, { tq364: Object.assign({}, q, { dano: Math.round(novo), destruidoEm: novo >= 100 && antes < 100 ? Date.now() : q.destruidoEm }) });
    toast((novo >= 100 ? '🔥 Tanque destruído' : novo >= 60 ? '💥 Lagarta danificada — tanque quase imóvel' : '💥 Tanque atingido') + ' (' + Math.round(novo) + '%)', 2400);
    try { const V = V3(); if (V && V._engine && V._engine.rebuildObjectIncremental) { const R = GRP.get(o.id); V._engine.rebuildObjectIncremental(o); if (R && V._carroControlado === o) setTimeout(() => sincronizar(V, o), 50); } } catch (e) { /* ignora */ }
    if (novo >= 100) { const V = V3(); if (V && V._carroControlado === o && V._sairDoCarro) { try { V._sairDoCarro(); } catch (e) { /* ignora */ } toast('🚪 Tripulação abandonou o tanque em chamas!', 2600); } }
  }
  function quadro(dt, view) {
    dt = Math.min(0.1, dt || 0.016);   /* [378ª] real até 10 quadros por segundo (o limite de 0,05 s deixava tudo em câmera lenta abaixo de 20) */
    for (let i = S.tiros.length - 1; i >= 0; i--) {
      const B = S.tiros[i]; B.t += dt; let fim = null; const sub = 6;
      for (let s = 0; s < sub && !fim; s++) {
        const h = dt / sub; B.v.y -= 9.81 * h; B.m.position.addScaledVector(B.v, h); const p = B.m.position;
        if (p.y <= 0.02) fim = { p: p.clone(), alvo: null }; else { const r = pontoEmObjeto(B.eng, p.x, p.y, p.z, B.dono); if (r) fim = { p: p.clone(), alvo: r }; }
      }
      if (fim || B.t > 8) { B.eng.scene.remove(B.m); B.m.geometry.dispose(); B.m.material.dispose(); S.tiros.splice(i, 1); if (fim) explodir(B.eng, fim.p, B.cal >= 0.07 ? 1 : 0.35, fim.alvo); }
    }
    for (let i = S.explosoes.length - 1; i >= 0; i--) {
      const X = S.explosoes[i]; X.t += dt; const t = X.t;
      X.bola.scale.setScalar((0.4 + 3 * (1 - Math.exp(-t * 8))) * X.forca); X.bola.material.opacity = Math.max(0, 0.95 - t * 1.6); X.luz.intensity = 600 * X.forca * Math.exp(-t * 6);
      X.est.forEach((E) => { E.v[1] -= 9.81 * dt; E.e.position.x += E.v[0] * dt; E.e.position.y = Math.max(0.02, E.e.position.y + E.v[1] * dt); E.e.position.z += E.v[2] * dt; if (E.e.position.y <= 0.021) { E.v[0] *= 0.6; E.v[2] *= 0.6; E.v[1] = 0; } E.e.rotation.x += dt * 6; });
      if (t > 6) { [X.bola, X.luz].concat(X.est.map((E) => E.e)).forEach((m) => { X.eng.scene.remove(m); if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); }); S.explosoes.splice(i, 1); }
    }
    /* carcaças fumegando (fogo nos primeiros 30 s) */
    const eng = view && view._engine; S.acum = (S.acum || 0) + dt;
    if (eng && S.acum > 0.12) { S.acum = 0; GRP.forEach((R, id) => { const o = R.g.userData.objRef364; if (!o || !R.g.parent) return; const q = TQ(o); if ((+q.dano || 0) < 100) return; const f = fx(eng); if (!f) return; const T = eng.THREE, p = R.g.localToWorld(new T.Vector3(0, (GUERRA[OD().modeloDe(o)] || GUERRA.mbt).H, 0)); const fogo = q.destruidoEm && Date.now() - q.destruidoEm < 30000; f.emitir(fogo ? 3 : 1, p, { x: 0.2, y: 1.5, z: 0 }, 0.4, { vida: 4, tam: 0.8, cor: fogo && Math.random() < 0.4 ? new T.Color(0xff7a2a) : null }); void id; }); }
    if (S.fx) S.fx.update(dt);
  }

  /* ═════════════════════ TANQUES DE UTILIDADE ═════════════════════ */
  const U = {};
  const mt = (m) => { if (m && m.userData) m.userData.manterTextura = true; return m; };
  const agua = (K) => K.vidro(0x4f8fb0, 0.55);
  function nivelAgua(P, K, o, x, y0, z, w, h, d, forma) { const n = cl(o && o.tq364u && o.tq364u.nivel != null ? +o.tq364u.nivel : 50, 0, 100) / 100; if (n <= 0.01) return; const hh = h * n; if (forma === 'cil') P.cil(w / 2, w / 2, hh, x, y0 + hh / 2, z, agua(K), { seg: 28 }); else P.caixa(w, hh, d, x, y0 + hh / 2, z, agua(K), { semArred: true }); }
  /* cuba aberta: fundo + 4 paredes */
  function cuba(P, mat, x, y, z, w, h, d, e) { P.caixa(w, e, d, x, y + e / 2, z, mat, { semArred: true }); P.caixa(w, h, e, x, y + h / 2, z - d / 2 + e / 2, mat, { semArred: true }); P.caixa(w, h, e, x, y + h / 2, z + d / 2 - e / 2, mat, { semArred: true }); P.caixa(e, h, d, x - w / 2 + e / 2, y + h / 2, z, mat, { semArred: true }); P.caixa(e, h, d, x + w / 2 - e / 2, y + h / 2, z, mat, { semArred: true }); }
  function torneira(P, K, x, y, z, ry) { P.sub(x, y, z, { ry: ry || 0 }, (Q) => { Q.cil(0.015, 0.015, 0.08, 0, 0.04, 0, K.cromo(), { seg: 10 }); Q.tubo([[0, 0.08, 0], [0, 0.12, 0], [0.12, 0.12, 0], [0.14, 0.08, 0]], 0.011, K.cromo()); Q.caixa(0.06, 0.015, 0.015, 0, 0.1, 0, K.cromo(), { semArred: true }); }); }
  function esfregador(P, mat, x, y, z, w, d, inc) { P.sub(x, y, z, { rx: inc }, (Q) => { Q.caixa(w, 0.02, d, 0, 0, 0, mat, { semArred: true }); for (let k = 0; k < Math.floor(d / 0.025); k++) Q.caixa(w * 0.9, 0.012, 0.01, 0, 0.012, -d / 2 + 0.015 + k * 0.025, mat, { semArred: true }); }); }
  U.plastico_coluna = { rotulo: 'Tanque de lavar roupa de plástico com coluna (polipropileno, 26 L, esfregador) — 56 × 50 × 85 cm', w: 0.56, d: 0.5, h: 0.85, build(P, c) { const { K, obj } = c, m = K.plastico(0xf3f3ef, 0.45); cuba(P, m, 0, 0.6, 0.05, 0.56, 0.25, 0.4, 0.02); esfregador(P, m, 0, 0.78, -0.13, 0.5, 0.2, -0.25); P.cil(0.09, 0.15, 0.6, 0, 0.3, 0.05, m, { seg: 20 }); nivelAgua(P, K, obj, 0, 0.62, 0.05, 0.5, 0.2, 0.36); torneira(P, K, 0.18, 0.85, 0.27, Math.PI); P.cil(0.03, 0.03, 0.01, 0, 0.615, 0.1, K.metal(0x9aa0a6, 0.3), { seg: 12 }); } };
  U.plastico_parede = { rotulo: 'Tanque de lavar roupa de plástico de parede (suspenso, 18 L) — 50 × 44 × 30 cm', w: 0.5, d: 0.44, h: 0.3, y0: 0.6, build(P, c) { const { K, obj } = c, m = K.plastico(0xe9ece9, 0.45); cuba(P, m, 0, 0, 0.04, 0.5, 0.24, 0.36, 0.02); esfregador(P, m, 0, 0.18, -0.12, 0.44, 0.18, -0.25); P.caixa(0.5, 0.06, 0.02, 0, 0.27, -0.21, m, { semArred: true }); nivelAgua(P, K, obj, 0, 0.02, 0.04, 0.45, 0.2, 0.32); } };
  U.sintetico = { rotulo: 'Tanque de mármore sintético (granilite) com esfregador, 32 L — 60 × 55 × 30 cm (sobre coluna ou bancada)', w: 0.6, d: 0.55, h: 0.88, build(P, c) { const { K, obj } = c, m = mt(K.textura('tq364granilite', (g, w, h) => { g.fillStyle = '#e8e4dc'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { g.fillStyle = ['#9c9389', '#6f6a64', '#c9bfb2', '#b08f72'][i % 4]; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 3, 1 + Math.random() * 3); } }, 128, 128, { roughness: 0.4 })); cuba(P, m, 0, 0.58, 0.06, 0.6, 0.3, 0.42, 0.035); esfregador(P, m, 0, 0.8, -0.14, 0.54, 0.2, -0.22); P.caixa(0.28, 0.58, 0.28, 0, 0.29, 0.06, m); nivelAgua(P, K, obj, 0, 0.62, 0.06, 0.52, 0.24, 0.34); torneira(P, K, 0.2, 0.88, 0.29, Math.PI); } };
  U.inox_lavanderia = { rotulo: 'Tanque de inox para lavanderia (AISI 304, cuba 60 × 50 × 35 cm, pés reguláveis, válvula 1½") — 70 × 60 × 90 cm', w: 0.7, d: 0.6, h: 0.9, build(P, c) { const { K, obj } = c, m = K.metal(0xd8dadc, 0.32); cuba(P, m, 0, 0.55, 0.03, 0.7, 0.35, 0.54, 0.012); P.caixa(0.7, 0.2, 0.06, 0, 0.8, -0.27, m, { semArred: true }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { P.cil(0.02, 0.02, 0.55, a * 0.32, 0.275, b * 0.26 + 0.03, m, { seg: 10 }); P.cil(0.025, 0.03, 0.03, a * 0.32, 0.015, b * 0.26 + 0.03, K.plastico(0x222222)); }); P.caixa(0.62, 0.02, 0.46, 0, 0.18, 0.03, m, { semArred: true }); nivelAgua(P, K, obj, 0, 0.57, 0.03, 0.66, 0.3, 0.5); torneira(P, K, 0, 0.9, -0.24); } };
  U.inox_cuba_dupla = { rotulo: 'Tanque de inox com 2 cubas e escorredor (comercial/cozinha industrial) — 1,40 × 0,60 × 0,90 m', w: 1.4, d: 0.6, h: 0.9, build(P, c) { const { K, obj } = c, m = K.metal(0xd8dadc, 0.3); [-0.4, 0.15].forEach((x) => { cuba(P, m, x, 0.55, 0.03, 0.5, 0.32, 0.5, 0.012); nivelAgua(P, K, obj, x, 0.57, 0.03, 0.46, 0.28, 0.46); torneira(P, K, x, 0.9, -0.25); }); P.caixa(0.4, 0.02, 0.56, 0.6, 0.86, 0.02, m, { semArred: true }); for (let k = 0; k < 8; k++) P.caixa(0.36, 0.004, 0.01, 0.6, 0.872, -0.2 + k * 0.06, m, { semArred: true }); P.caixa(1.4, 0.2, 0.05, 0, 0.8, -0.27, m, { semArred: true }); [[-0.65, -0.24], [0.65, -0.24], [-0.65, 0.26], [0.65, 0.26]].forEach(([x, z]) => P.cil(0.02, 0.02, 0.86, x, 0.43, z, m, { seg: 10 })); P.caixa(1.3, 0.02, 0.5, 0, 0.2, 0.02, m, { semArred: true }); } };
  U.resfriador_leite = { rotulo: 'Tanque resfriador de leite a granel (expansão direta, 2 000 L, inox, agitador e unidade de frio) — 2,6 × 1,4 × 1,6 m', w: 2.6, d: 1.4, h: 1.6, build(P, c) { const { K } = c, m = K.metal(0xd6d8da, 0.28); P.sub(0, 0.95, 0, { rx: 0 }, (Q) => { Q.cilDeitado(0.58, 2.2, 'x', 0, 0, 0, m); [-1, 1].forEach((s) => Q.esfera(0.58, s * 1.1, 0, 0, m, { sx: 0.25 })); }); [[-0.8, -0.4], [0.8, -0.4], [-0.8, 0.4], [0.8, 0.4]].forEach(([x, z]) => P.cil(0.03, 0.03, 0.45, x, 0.225, z, m, { seg: 10 })); P.sub(-0.3, 1.5, 0, { parte: 'tampa364u', movel: { chave: 'tampa364u', tipo: 'porta', eixo: 'x', angulo: -1.4, rotulos: ['abrir a tampa', 'fechar a tampa'] } }, (Q) => { Q.cil(0.25, 0.25, 0.04, 0, 0.02, 0.25, m, { seg: 20 }); }); P.cil(0.1, 0.12, 0.25, 0.5, 1.62, 0, K.pintado(0x2b6cb0), { seg: 16 }); P.caixa(0.6, 0.55, 0.5, -1.05, 0.28, 0.45, K.pintado(0xe5e7eb)); P.caixa(0.02, 0.4, 0.4, -0.74, 0.3, 0.45, K.metal(0x555555, 0.5), { semArred: true }); P.cilDeitado(0.04, 0.27, 'z', 1.0, 0.5, -0.49, m); P.caixa(0.25, 0.2, 0.08, 0.9, 1.1, 0.6, K.plastico(0x1e293b)); P.caixa(0.15, 0.06, 0.01, 0.9, 1.12, 0.645, K.emissor(0x22c55e, 0.6), { semArred: true }); } };
  U.agricola_pe = { rotulo: 'Tanque agrícola vertical de polietileno (5 000 L, verde, com tampa de inspeção e registro) — Ø1,9 × 2,1 m', w: 1.9, d: 1.9, h: 2.1, build(P, c) { const { K } = c, m = K.plastico(0x2f6b3a, 0.5); P.torno([[0, 0], [0.95, 0], [0.95, 1.85], [0.8, 2.02], [0.25, 2.08], [0, 2.08]], 0, 0, 0, m, { seg: 36 }); P.cil(0.24, 0.24, 0.06, 0, 2.11, 0, K.plastico(0x1d3d24), { seg: 20 }); for (let k = 0; k < 6; k++) P.cil(0.962, 0.962, 0.04, 0, 0.3 + k * 0.28, 0, m, { seg: 36 }); P.cilDeitado(0.04, 0.25, 'x', 1.05, 0.1, 0, K.plastico(0x222222)); P.caixa(0.04, 0.08, 0.1, 1.17, 0.16, 0, K.pintado(0xdc2626)); } };
  U.carreta_pipa = { rotulo: 'Carreta pipa agrícola rebocável (tanque de 4 000 L em aço, 2 eixos, bomba e mangueira) — 4,8 × 2,0 × 2,0 m', w: 4.8, d: 2.0, h: 2.0, build(P, c) { const { K } = c, m = K.pintado(0xd97706); P.cilDeitado(0.8, 3.2, 'x', 0.2, 1.25, 0, m); [-1, 1].forEach((s) => P.esfera(0.8, 0.2 + s * 1.6, 1.25, 0, m, { sx: 0.2 })); P.caixa(3.6, 0.12, 0.9, 0.2, 0.42, 0, K.pintado(0x1f2937)); P.caixa(1.6, 0.08, 0.1, -2.1, 0.42, 0, K.pintado(0x1f2937)); P.toro(0.06, 0.02, -2.9, 0.42, 0, K.metal(0x555555, 0.4), { rx: Math.PI / 2 }); [-0.6, 1.0].forEach((x) => [-1, 1].forEach((s) => { P.cil(0.4, 0.4, 0.25, x, 0.4, s * 0.85, K.borracha(), { rx: Math.PI / 2, seg: 22 }); P.cil(0.22, 0.22, 0.27, x, 0.4, s * 0.85, K.metal(0xd1d5db, 0.4), { rx: Math.PI / 2, seg: 16 }); })); P.cil(0.25, 0.25, 0.1, 0.2, 2.08, 0, m, { seg: 18 }); P.caixa(0.4, 0.3, 0.3, 1.9, 0.75, 0.5, K.pintado(0x2563eb)); P.tubo([[1.9, 0.75, 0.65], [2.2, 0.6, 0.9], [2.3, 0.3, 1.0]], 0.03, K.borracha(0x111111), { curvo: true }); } };
  U.lavadora_caixas = { rotulo: 'Tanque para lavar caixas plásticas (inox, grelha, chuveiros de enxágue e esgotamento) — 1,5 × 0,8 × 1,0 m', w: 1.5, d: 0.8, h: 1.25, build(P, c) { const { K, obj } = c, m = K.metal(0xd8dadc, 0.3); cuba(P, m, 0, 0.35, 0, 1.5, 0.55, 0.8, 0.015); nivelAgua(P, K, obj, 0, 0.37, 0, 1.46, 0.45, 0.76); for (let k = 0; k < 12; k++) P.caixa(0.012, 0.02, 0.76, -0.68 + k * 0.124, 0.7, 0, m, { semArred: true }); [[-0.7, -0.35], [0.7, -0.35], [-0.7, 0.35], [0.7, 0.35]].forEach(([x, z]) => P.cil(0.025, 0.025, 0.35, x, 0.175, z, m, { seg: 10 })); P.tubo([[-0.7, 1.2, -0.38], [0.7, 1.2, -0.38]], 0.018, m); [-0.7, 0.7].forEach((x) => P.tubo([[x, 0.9, -0.38], [x, 1.2, -0.38]], 0.018, m)); for (let k = 0; k < 6; k++) P.cil(0.012, 0.02, 0.05, -0.55 + k * 0.22, 1.17, -0.38, K.metal(0x9aa0a6, 0.3), { seg: 8 }); P.caixa(0.45, 0.32, 0.6, 0.25, 0.86, 0.05, K.plastico(0x1d4ed8, 0.6)); P.caixa(0.45, 0.32, 0.6, -0.35, 0.86, 0.05, K.plastico(0xdc2626, 0.6)); P.cilDeitado(0.03, 0.2, 'x', 0.85, 0.42, 0.2, m); P.caixa(0.04, 0.12, 0.04, 0.95, 0.5, 0.2, K.pintado(0xdc2626)); } };
  U.ibc_1000 = { rotulo: 'Contêiner IBC de 1 000 L para fluidos (bombona de PEAD em gaiola de aço galvanizado sobre palete, válvula de 2") — 1,2 × 1,0 × 1,16 m', w: 1.2, d: 1.0, h: 1.16, build(P, c) { const { K, obj } = c, gal = K.metal(0xb8bcc0, 0.45); P.caixa(1.2, 0.15, 1.0, 0, 0.075, 0, K.pintado(0x4b5563)); P.caixa(1.12, 0.94, 0.94, 0, 0.62, 0, K.vidro(0xf2f2ea, 0.75)); nivelAgua(P, K, obj, 0, 0.152, 0, 1.08, 0.92, 0.9); for (let k = 0; k <= 6; k++) { const x = -0.58 + k * 0.193; [-1, 1].forEach((s) => P.caixa(0.02, 0.98, 0.02, x, 0.64, s * 0.49, gal, { semArred: true })); } for (let k = 0; k <= 5; k++) { const z = -0.48 + k * 0.192; [-1, 1].forEach((s) => P.caixa(0.02, 0.98, 0.02, s * 0.59, 0.64, z, gal, { semArred: true })); } [0.17, 0.64, 1.12].forEach((y) => [-1, 1].forEach((s) => { P.caixa(1.2, 0.02, 0.02, 0, y, s * 0.49, gal, { semArred: true }); P.caixa(0.02, 0.02, 1.0, s * 0.59, y, 0, gal, { semArred: true }); })); P.cil(0.075, 0.075, 0.05, 0, 1.112, 0, K.plastico(0x2563eb), { seg: 16 }); P.cilDeitado(0.04, 0.12, 'x', 0.62, 0.24, 0, K.plastico(0x111111)); } };
  U.fluidos_vertical = { rotulo: 'Tanque vertical de aço para fluidos/produtos químicos (10 m³, escada marinheiro, boca de visita, respiro) — Ø2,4 × 3,0 m', w: 2.6, d: 2.6, h: 3.4, build(P, c) { const { K } = c, m = K.pintado(0xe5e7eb); P.cil(1.2, 1.2, 2.6, 0, 1.6, 0, m, { seg: 36 }); P.torno([[1.2, 0], [1.2, 0.03], [0.2, 0.35], [0, 0.36]], 0, 2.9, 0, m, { seg: 36 }); [0, 1, 2, 3].forEach((k) => { const a = k / 4 * TAU + 0.4; P.caixa(0.15, 0.3, 0.15, Math.cos(a) * 1.0, 0.15, Math.sin(a) * 1.0, K.pintado(0x374151)); }); P.cil(0.3, 0.3, 0.06, 0, 2.6, 0, K.pintado(0x9ca3af), { rx: Math.PI / 2 - 0.05 }); P.cilDeitado(0.28, 0.12, 'z', 0, 0.75, 1.24, K.pintado(0x9ca3af)); P.sub(0, 0, 0, { ry: 0.55 }, (Q) => { const am = K.metal(0xfacc15, 0.4); [-0.2, 0.2].forEach((x) => { Q.caixa(0.04, 3.0, 0.04, x, 1.6, 1.33, am, { semArred: true }); [0.5, 1.6, 2.7].forEach((y) => Q.caixa(0.03, 0.03, 0.17, x, y, 1.25, am, { semArred: true })); }); for (let k = 0; k < 10; k++) Q.cilDeitado(0.012, 0.4, 'x', 0, 0.3 + k * 0.3, 1.33, am, { seg: 8 }); });   /* [378ª] escada de marinheiro presa por 6 suportes (estava solta ao lado do costado curvo) */ P.cil(0.05, 0.05, 0.3, -0.5, 3.2, 0, K.metal(0x6b7280, 0.4), { seg: 10 }); P.cilDeitado(0.06, 0.3, 'x', 1.3, 0.3, 0, K.metal(0x6b7280, 0.4)); P.caixa(0.6, 0.35, 0.01, 0, 1.8, 1.205, mt(K.textura('tq364rot', (g, w, h) => { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.font = 'bold 34px sans-serif'; g.fillText('PRODUTO: ____', 10, 44); g.fillStyle = '#dc2626'; g.beginPath(); g.moveTo(w - 70, 10); g.lineTo(w - 10, 60); g.lineTo(w - 70, 110); g.lineTo(w - 130, 60); g.closePath(); g.fill(); }, 256, 128)), { semArred: true }); } };
  U.combustivel_aereo = { rotulo: 'Tanque aéreo de combustível (diesel 15 m³, horizontal em berços, bacia de contenção, respiro e bomba) — 6,4 × 3,4 × 3,0 m', w: 6.4, d: 3.4, h: 3.0, build(P, c) { const { K } = c, m = K.pintado(0xf5f5f4), con = K.plastico(0x9ca3af, 0.85); [[6.4, 0.6, 0.15, 0, -1.62], [6.4, 0.6, 0.15, 0, 1.62]].forEach(([w, h, d, x, z]) => P.caixa(w, h, d, x, h / 2, z, con)); [-1, 1].forEach((s) => P.caixa(0.15, 0.6, 3.4, s * 3.12, 0.3, 0, con)); P.caixa(6.2, 0.04, 3.2, 0, 0.02, 0, con, { semArred: true }); [-1.6, 1.6].forEach((x) => P.caixa(0.3, 0.9, 1.8, x, 0.45, 0, K.pintado(0x6b7280))); P.cilDeitado(1.1, 4.6, 'x', 0, 1.95, 0, m); [-1, 1].forEach((s) => P.esfera(1.1, s * 2.3, 1.95, 0, m, { sx: 0.18 })); P.cil(0.25, 0.25, 0.08, 0.8, 3.08, 0, K.pintado(0x9ca3af), { seg: 18 }); P.cil(0.03, 0.03, 0.8, -1.5, 3.4, 0, K.metal(0x6b7280, 0.4), { seg: 8 }); P.esfera(0.06, -1.5, 3.82, 0, K.metal(0x6b7280, 0.4)); P.caixa(0.5, 1.4, 0.4, 2.6, 0.7, 1.25, K.pintado(0xdc2626)); P.tubo([[2.6, 1.2, 1.05], [2.6, 1.3, 0.6], [2.3, 1.4, 0.2]], 0.03, K.metal(0x374151, 0.4)); P.caixa(1.6, 0.5, 0.02, 0, 2.0, 1.105, mt(K.textura('tq364diesel', (g, w, h) => { g.fillStyle = '#f5f5f4'; g.fillRect(0, 0, w, h); g.fillStyle = '#b91c1c'; g.font = 'bold 54px sans-serif'; g.textAlign = 'center'; g.fillText('ÓLEO DIESEL', w / 2, 60); g.fillStyle = '#111'; g.font = '26px sans-serif'; g.fillText('INFLAMÁVEL · 15 000 L · ONU 1202', w / 2, 100); }, 512, 128)), { semArred: true }); } };
  U.agua_vertical_pe = { rotulo: 'Tanque de água vertical de polietileno (10 000 L, azul, tampa rosqueada, saídas de 1½") — Ø2,4 × 2,6 m', w: 2.4, d: 2.4, h: 2.65, build(P, c) { const { K } = c, m = K.plastico(0x2563eb, 0.45); P.torno([[0, 0], [1.2, 0], [1.2, 2.35], [1.0, 2.55], [0.35, 2.62], [0, 2.62]], 0, 0, 0, m, { seg: 40 }); for (let k = 0; k < 7; k++) P.cil(1.215, 1.215, 0.05, 0, 0.3 + k * 0.3, 0, m, { seg: 40 }); P.cil(0.3, 0.3, 0.08, 0, 2.66, 0, K.plastico(0x1e3a8a), { seg: 22 }); [0.15, 2.2].forEach((y) => P.cilDeitado(0.04, 0.16, 'x', 1.27, y, 0, K.plastico(0x111111))); } };
  U.reservatorio_taca = { rotulo: 'Reservatório elevado de água tipo taça (aço, 30 m³, torre de 12 m, escada com guarda-corpo) — Ø4 × 16 m', w: 4.2, d: 4.2, h: 16, build(P, c) { const { K } = c, m = K.pintado(0xe5e7eb), az = K.pintado(0x1d4ed8); P.cil(0.6, 0.9, 12, 0, 6, 0, m, { seg: 24 }); P.torno([[0.6, 12], [2.0, 13.2], [2.0, 15.2], [1.2, 15.8], [0, 15.9]].map(([r, y]) => [r, y]), 0, 0, 0, az, { seg: 36 }); P.cil(2.05, 2.05, 0.1, 0, 15.2, 0, K.metal(0xfacc15, 0.4), { seg: 36, aberto: true }); for (let k = 0; k < 38; k++) P.cilDeitado(0.012, 0.4, 'x', 0.75, 0.3 + k * 0.31, 0, K.metal(0x9ca3af, 0.4)); P.caixa(1.6, 0.4, 1.6, 0, 0.2, 0, K.pintado(0x9ca3af)); } };
  const UTIL_DOC = 'Tanques de utilidade (comércio e indústria): lavar roupa (plástico com coluna ou de parede, granilite), inox de lavanderia e de 2 cubas, resfriador de leite, agrícola de polietileno, carreta pipa, lavadora de caixas, IBC 1 000 L, vertical de aço para fluidos, aéreo de combustível com bacia de contenção, água em polietileno e reservatório elevado tipo taça.';

  /* ═════════════════════ PAINÉIS ═════════════════════ */
  function painelGuerra(o) {
    const q = TQ(o), op = (v, t, s) => '<option value="' + v + '"' + (s ? ' selected' : '') + '>' + t + '</option>', chk = (k, t) => '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-tq="' + k + '"' + (q[k] ? ' checked' : '') + ' style="width:auto"> ' + t + '</label>';
    return '<div class="map-panel-section" id="tq364"><div class="map-panel-section-title">🪖 Tanque de guerra</div>'
      + '<label class="map-panel-field"><span>Camuflagem</span><select data-tq="camuflagem">' + Object.keys(CAMU).map((k) => op(k, CAMU[k].rot, q.camuflagem === k)).join('') + '</select></label>'
      + '<label class="map-panel-field"><span>Número na torre</span><input type="text" maxlength="4" data-tq="numero" value="' + String(q.numero || '').replace(/"/g, '') + '"></label>'
      + chk('saias', 'Saias laterais (blindagem das lagartas)') + chk('metralhadora', 'Metralhadora no teto') + chk('antena', 'Antena de rádio') + chk('tanquesExt', 'Tanques de combustível externos')
      + '<label class="map-panel-field"><span>Torre: ' + Math.round((q.torre || 0) * 180 / Math.PI) + '° · canhão: ' + Math.round((q.elev || 0) * 180 / Math.PI) + '°</span><input type="range" data-tq="torreG" min="-180" max="180" step="5" value="' + Math.round((q.torre || 0) * 180 / Math.PI) + '"></label>'
      + '<label class="map-panel-field"><span>Dano: ' + Math.round(q.dano || 0) + '% ' + ((q.dano || 0) >= 100 ? '(destruído)' : (q.dano || 0) >= 60 ? '(lagarta quebrada)' : '') + '</span><input type="range" data-tq="dano" min="0" max="100" step="5" value="' + Math.round(q.dano || 0) + '"></label>'
      + '<div style="display:flex;gap:6px"><button type="button" class="btn sm" data-tq="reparar">🔧 Reparar</button><button type="button" class="btn sm" data-tq="explodir">💥 Explodir</button></div>'
      + '<div style="font-size:11px;opacity:.75;margin-top:4px;line-height:1.4">No 3D: E perto do tanque entra/sai. W/S acelera/ré, A/D gira (parado gira no próprio eixo), ←/→ torre, ↑/↓ canhão, <b>Espaço</b> dispara, H escotilha, C câmera. E na tampa traseira mostra o motor e as correias.</div></div>';
  }
  function wireGuerra(panel, o, salvar) {
    const box = panel.querySelector('#tq364'); if (!box) return; const up = (p) => salvar({ tq364: Object.assign({}, TQ(o), p) });
    box.addEventListener('change', (e) => { const k = e.target.dataset.tq; if (!k) return; if (e.target.type === 'checkbox') up({ [k]: e.target.checked }); else if (k === 'torreG') up({ torre: (+e.target.value || 0) * Math.PI / 180 }); else if (k === 'dano') up({ dano: +e.target.value || 0, destruidoEm: +e.target.value >= 100 ? Date.now() : null }); else up({ [k]: e.target.value }); });
    box.addEventListener('click', (e) => { const k = e.target.dataset && e.target.dataset.tq; if (k === 'reparar') up({ dano: 0, destruidoEm: null }); if (k === 'explodir') { const V = V3(); if (V && V._engine && document.body.classList.contains('view3d-aberto')) { const T = V._engine.THREE; explodir(V._engine, new T.Vector3(o.x, 1, o.y), 1.2, null); danificarTanque(o, 100); } else up({ dano: 100, destruidoEm: Date.now() }); } });
  }
  function painelUtil(o) { const lava = window.TanquesAgua375 && TanquesAgua375.temBacia(OD().modeloDe(o)), n = o.tq364u && o.tq364u.nivel != null ? +o.tq364u.nivel : lava ? 0 : 50; return '<div class="map-panel-section" id="tq364u"><div class="map-panel-section-title">💧 ' + (lava ? 'Água na bacia ao abrir o mapa (só fica com o tampão no ralo)' : 'Nível do líquido') + '</div><label class="map-panel-field"><span>' + n + '%</span><input type="range" min="0" max="100" step="5" value="' + n + '" data-tqu="nivel"></label></div>'; }
  function wireUtil(panel, o, salvar) { const r = panel.querySelector('[data-tqu="nivel"]'); if (r) r.addEventListener('change', () => salvar({ tq364u: Object.assign({}, o.tq364u || {}, { nivel: +r.value }) })); }

  /* ═════════════════════ REGISTRO ═════════════════════ */
  function registrar() {
    const O = OD(); if (!O || !O.registrar) return false; if (O.REG['tanque-guerra364']) return true;
    const mods = {}; Object.keys(GUERRA).forEach((k) => { const m = GUERRA[k]; mods[k] = { rotulo: m.rotulo, w: m.L + (m.romboide ? 0 : Math.max(0, m.canhao - (m.L / 2 - m.torre.x - m.torre.l / 2)) * 0), d: m.W, h: m.H, semProto353: true, build: (P, c) => construirGuerra(P, c, k), depois(g, c) { if (!c.wf && c.obj && !(c.engine && c.engine._estudio3d)) { g.userData.objRef364 = c.obj; GRP.set(c.obj.id, { g, eng: c.engine, pick: null }); } } }; });
    O.registrar('tanque-guerra364', { rotulo: 'Tanque de guerra (dirigível: lagartas, torre, canhão que dispara, motor, escotilhas, camuflagens, destruição)', padrao: 'mbt', icone: '🪖', semProto353: true, semEmpilhar: true, modelos: mods, painelExtra: painelGuerra, wireExtra: (panel, o, ctx, salvar) => wireGuerra(panel, o, salvar) });
    const um = {}; Object.keys(U).forEach((k) => { um[k] = Object.assign({ semProto353: true }, U[k]); });
    O.registrar('tanque364', { rotulo: 'Tanque (lavar roupa, inox, agrícola, lavar caixas, fluidos, combustível, água)', padrao: 'plastico_coluna', icone: '🛢️', semProto353: true, modelos: um, painelExtra: painelUtil, wireExtra: (panel, o, ctx, salvar) => wireUtil(panel, o, salvar) });
    try { if (window.ObjCategorias && ObjCategorias.definir) { ObjCategorias.definir('tanque-guerra364', 'cidade'); ObjCategorias.definir('tanque364', 'copa'); } } catch (e) { /* ignora */ }
    return true;
  }
  function ganchoDirigir() {
    const D = window.ODDirigir, CS = window.CarroSistema; if (!D || !D.espec || !CS || !CS.dirigir) return false; if (D._tq364) return true; D._tq364 = true;
    D.DIRIGIVEIS['tanque-guerra364'] = 1;
    const e0 = D.espec, p0 = D.posMotorista; D.espec = function (o) { return o && o.tipo === 'tanque-guerra364' ? espec(o) : e0.apply(this, arguments); }; D.posMotorista = function (o) { return o && o.tipo === 'tanque-guerra364' ? posMot(o) : p0.apply(this, arguments); };
    const d0 = CS.dirigir; CS.dirigir = function (dt, X) { const o = this._carroControlado; if (o && o.tipo === 'tanque-guerra364') { for (let q = Math.min(dt || 0.016, 0.2); q > 0.001 && this._carroControlado === o; q -= 0.05) dirigirTanque(this, Math.min(q, 0.05)); return; }   /* [378ª] tempo real em passos curtos */
      return d0.apply(this, arguments); };
    const V = V3(); if (V && V._sairDoCarro && !V._tq364sair) { V._tq364sair = true; const s0 = V._sairDoCarro; V._sairDoCarro = function () { const o = this._carroControlado; if (o && o.tipo === 'tanque-guerra364') { guardarPose(o); o._tq = null; } return s0.apply(this, arguments); }; }
    if (V && V._entrarNoCarro && !V._tq364entrar) { V._tq364entrar = true; const e1 = V._entrarNoCarro; V._entrarNoCarro = function (o) { if (o && o.tipo === 'tanque-guerra364' && (TQ(o).dano || 0) >= 100) { toast('🔥 Este tanque está destruído — repare no painel.'); return; } const r = e1.apply(this, arguments); if (o && o.tipo === 'tanque-guerra364') toast('🪖 W/S anda · A/D gira · ←/→ torre · ↑/↓ canhão · Espaço dispara · H escotilha · E sai', 4200); return r; }; }
    return true;
  }
  function ganchoQuadro() { const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) return false; if (E._tq364) return true; E._tq364 = true; E.porQuadro.push((dt, view) => { try { quadro(dt, view || V3()); } catch (e) { /* ignora */ } }); return true; }
  function docs() {
    const D = window.ObjDocsDados && ObjDocsDados.D; if (!D) return false;
    if (!D['tanque-guerra364']) D['tanque-guerra364'] = { r: 'Tanques de guerra (nomes genéricos): carro de combate principal moderno (120 mm), médio dos anos 1940 (75 mm), leve de reconhecimento (30 mm) e romboide da 1ª Guerra.', u: 'Dirigível: E entra/sai, W/S, A/D (gira no eixo parado), ←/→ torre, ↑/↓ canhão, Espaço dispara (projétil balístico, explosão e dano em volta), H escotilha, C câmera. Painel: camuflagem, número, saias, metralhadora, antena, tanques externos, dano/reparar.', m: 'Principal: ~62 t, 1 500 cv, 68 km/h, 9,8 m com o canhão. Médio 1940: ~30 t, 400 cv, 40 km/h. Leve: ~12 t, 60 km/h. Romboide: ~28 t, 105 cv, 6 km/h.' };
    if (!D.tanque364) D.tanque364 = { r: UTIL_DOC, u: 'Nos abertos, o painel ajusta o nível da água. Resfriador de leite: E abre a tampa.', m: 'Lavar roupa de plástico: ~56 × 50 cm, 18–36 L. Inox lavanderia: cuba 60 × 50 × 35 cm. IBC: 1,2 × 1,0 × 1,16 m, 1 000 L. Combustível aéreo: 15 m³ com bacia de contenção (110% do volume).' };
    return true;
  }
  const passos = [registrar, ganchoDirigir, ganchoQuadro, docs], feitos = passos.map(() => false); let n = 0;
  const tm = setInterval(() => { passos.forEach((f, i) => { if (!feitos[i]) try { feitos[i] = !!f(); } catch (e) { console.warn('[364I] tanques', e); feitos[i] = true; } }); if (feitos.every(Boolean) || ++n > 160) clearInterval(tm); }, 250);
  window.Tanques364 = { GUERRA, U, CAMU, espec, atirar, explodir, danificarTanque, trilha, S, GRP };
})();
