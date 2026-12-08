/* =====================================================================================================================
 * js/objetos/od-predio-configuravel.js — [239ª rodada, 13/10/2026] PRÉDIOS CONFIGURÁVEIS (painel ou descrição em texto) e MONTADOR POR
 * DESCRIÇÃO (prédios, cidades e mapas) — window.PredioConfiguravel.
 *
 * Pedido: "prédios configuráveis, por exemplo: 'Um prédio de 22 andares, no formato de rampa de skate com duas alas ligadas por uma parte
 * central ao longo dos andares, com elevadores, copas, banheiros, sala de disjuntores, escadas e câmeras'. Fazer configurações em um painel
 * ou descrever textualmente o prédio. Então o prédio é 'montado' conforme as características informadas. Deve servir para cidades ou mapas
 * também."
 *
 * PRÉDIO ('predio-configuravel', objeto único como o teatro e o arranha-céu compacto):
 *   • FORMAS (planta em BLOCOS retangulares; cada bloco tem o seu número de andares):
 *       retângulo · L · U · H · T · cruz · duas torres com passarela · escalonado (recuos) · RAMPA DE SKATE (half-pipe): duas alas na altura
 *       total ligadas por uma parte central cujos andares seguem a curva de uma pista em U (h = hmín + (hmáx − hmín)·|t|^2,2, t de −1 a 1);
 *       por cima dos degraus dos andares corre a "pista" (casca curva contínua de concreto com o coping de tubo nas bordas das alas).
 *   • NÚCLEO em cada ala (bloco com os dois lados ≥ 10 m), ao longo do lado maior: hall no meio; de um lado os poços dos elevadores (0 a 8,
 *     com portas de inox) e os sanitários masculino/feminino; do outro a copa, a SALA DE DISJUNTORES (quadros com disjuntores), o shaft e o
 *     DML; nas pontas, 1 ou 2 escadas em U andáveis (20 espelhos de 18 cm, Blondel). Poços e escadas furam todas as lajes.
 *   • CÂMERAS de CFTV: domos no teto do hall e câmeras PTZ giratórias nos salões (giram de um lado para o outro).
 *   • Uso: escritórios (estações de trabalho com cadeiras voltadas para as mesas, salas de reunião), residencial/hotel (quartos com cama,
 *     criado-mudo e sofá ao longo da fachada).
 *   • Desempenho (igual ao 238): exterior fundido por material; interior por ANDAR (setor) só com a câmera dentro — andar da câmera completo,
 *     vizinhos ±1 só com os núcleos; andares a mais de 2 de distância descartados; elevador com E no hall.
 * DESCRIÇÃO EM TEXTO (português, tolerante): andares ("22 andares", "térreo + 10"), forma ("rampa de skate", "em L/U/H/T", "cruz",
 *   "duas torres", "escalonado"), medidas ("60 x 30 m"), quantidades ("4 elevadores", "2 escadas"), recursos (copas, banheiros, sala de
 *   disjuntores, câmeras, heliponto; "sem ..." desliga), fachada (vidro azul/verde/espelhado, concreto, tijolo, branca), uso, nome entre aspas.
 * MONTADOR ('montador-descricao'): um totem com uma caixa de texto. Entende PRÉDIOS (vira um 'predio-configuravel'), CIDADES ("uma cidade
 *   de 4 x 3 quarteirões com hospital, escola, avenida e trem" → mapa ASCII do gerador de cidade da 206ª, aplicado na hora) e MAPAS (lista de
 *   coisas: "um prédio de 10 andares, uma escola, uma igreja e um posto" → os objetos lado a lado). "Remover o que foi montado" desfaz.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const PE = 3.6, FORRO = 0.6;
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, tipo) => { try { if (window.InfraUI && InfraUI.toast) InfraUI.toast(t, tipo || 'ok'); else if (window.Utils && Utils.toast) Utils.toast(t, { duration: 2600 }); } catch (e) { /* ignora */ } };
  const FORMAS = { retangulo: 'Retângulo', L: 'Em L', U: 'Em U', H: 'Em H', T: 'Em T', cruz: 'Cruz', 'duas-torres': 'Duas torres com passarela', escalonado: 'Escalonado (recuos)', 'rampa-skate': 'Rampa de skate (half-pipe): duas alas ligadas pela parte central' };
  const FACH = { 'vidro-azul': { rot: 'Vidro azul', c0: '#163a57', c1: '#5b8fb8', esp: '#1c2a38', vidro: true }, 'vidro-verde': { rot: 'Vidro verde', c0: '#12423a', c1: '#5fa597', esp: '#1a2f2a', vidro: true }, espelhado: { rot: 'Vidro espelhado', c0: '#5d6974', c1: '#d7dee5', esp: '#3a424a', vidro: true }, concreto: { rot: 'Concreto aparente com janelas', c0: '#9a9d9c', c1: '#b6b9b8', esp: '#2e3a44', vidro: false }, tijolo: { rot: 'Tijolo aparente com janelas', c0: '#8a4b33', c1: '#a45e42', esp: '#2b3a46', vidro: false }, branca: { rot: 'Pintura branca com janelas', c0: '#e7e5e0', c1: '#f5f4f0', esp: '#33475b', vidro: false } };
  const USOS = { escritorios: 'Escritórios', residencial: 'Residencial (apartamentos)', hotel: 'Hotel (quartos)' };

  /* ─────────────────────────── configuração ─────────────────────────── */
  function cfgDe(o) {
    const c = Object.assign({ nome: 'EDIFÍCIO', andares: 12, forma: 'retangulo', largura: null, profundidade: null, ala: 14, andaresMin: null, elevadores: null, escadas: null, banheiros: true, copas: true, disjuntores: true, cameras: true, heliponto: false, fachada: 'vidro-azul', uso: 'escritorios' }, (o && o.predioCfg) || {});
    c.andares = Math.round(cl(+c.andares || 12, 1, 80)); if (!FORMAS[c.forma]) c.forma = 'retangulo'; if (!FACH[c.fachada]) c.fachada = 'vidro-azul'; if (!USOS[c.uso]) c.uso = 'escritorios';
    const padW = { retangulo: 40, L: 44, U: 50, H: 50, T: 46, cruz: 48, 'duas-torres': 60, escalonado: 42, 'rampa-skate': 72 }[c.forma], padD = { retangulo: 26, L: 40, U: 40, H: 40, T: 40, cruz: 48, 'duas-torres': 22, escalonado: 30, 'rampa-skate': 24 }[c.forma];
    c.W = cl(+c.largura || +(o && o.largura) || padW, 16, 200); c.D = cl(+c.profundidade || +(o && o.profundidade) || padD, 12, 200);
    c.ala = cl(+c.ala || 14, 10, Math.min(c.W, c.D)); c.andaresMin = Math.round(cl(c.andaresMin == null ? Math.max(2, Math.round(c.andares * 0.25)) : +c.andaresMin, 1, c.andares));
    c.elevadores = Math.round(cl(c.elevadores == null ? (c.andares >= 20 ? 3 : c.andares >= 5 ? 2 : c.andares >= 3 ? 1 : 0) : +c.elevadores, 0, 8));
    c.escadas = Math.round(cl(c.escadas == null ? (c.andares > 8 ? 2 : 1) : +c.escadas, c.andares > 1 ? 1 : 0, 2));
    return c;
  }

  /* ─────────────────────────── planta: blocos ─────────────────────────── */
  /** Blocos { x0, x1, z0, z1, k0, n, ala } (k0 = 1º andar do bloco, n = nº de andares). */
  function blocos(c) {
    const W = c.W, D = c.D, a = Math.min(c.ala, W / 2.2, D / 1.2), N = c.andares, B = [], b = (x0, x1, z0, z1, n, ala, k0) => B.push({ x0, x1, z0, z1, n: Math.max(1, n), ala: !!ala, k0: k0 || 0 });
    switch (c.forma) {
      case 'L': b(-W / 2, W / 2, -D / 2, -D / 2 + a, N, true); b(-W / 2, -W / 2 + a, -D / 2 + a, D / 2, N, true); break;
      case 'U': b(-W / 2, W / 2, -D / 2, -D / 2 + a, N, true); b(-W / 2, -W / 2 + a, -D / 2 + a, D / 2, N, true); b(W / 2 - a, W / 2, -D / 2 + a, D / 2, N, true); break;
      case 'H': b(-W / 2, -W / 2 + a, -D / 2, D / 2, N, true); b(W / 2 - a, W / 2, -D / 2, D / 2, N, true); b(-W / 2 + a, W / 2 - a, -a / 2, a / 2, N, false); break;
      case 'T': b(-W / 2, W / 2, -D / 2, -D / 2 + a, N, true); b(-a / 2, a / 2, -D / 2 + a, D / 2, N, true); break;
      case 'cruz': b(-W / 2, W / 2, -a / 2, a / 2, N, true); b(-a / 2, a / 2, -D / 2, -a / 2, N, false); b(-a / 2, a / 2, a / 2, D / 2, N, false); break;
      case 'duas-torres': { const t = Math.min(a * 1.4, W / 2.5); b(-W / 2, -W / 2 + t, -D / 2, D / 2, N, true); b(W / 2 - t, W / 2, -D / 2, D / 2, N, true); const kp = Math.max(1, Math.round(N * 0.6)); if (N > 3) b(-W / 2 + t, W / 2 - t, -3, 3, 2, false, Math.min(kp, N - 2)); break; }
      case 'escalonado': { const faixas = Math.min(4, Math.max(1, Math.ceil(N / 6))), por = Math.ceil(N / faixas); for (let f = 0, k = 0; k < N; f++, k += por) { const enc = 1 - f * 0.14, w2 = W * enc / 2, d2 = D * enc / 2; b(-w2, w2, -d2, d2, Math.min(por, N - k), true, k); } break; }
      case 'rampa-skate': {
        b(-W / 2, -W / 2 + a, -D / 2, D / 2, N, true); b(W / 2 - a, W / 2, -D / 2, D / 2, N, true);
        const x0 = -W / 2 + a, x1 = W / 2 - a, M = Math.max(4, Math.round((x1 - x0) / 4)), lw = (x1 - x0) / M;
        for (let j = 0; j < M; j++) { const xa = x0 + j * lw, xb = xa + lw, t = ((xa + xb) / 2 - (x0 + x1) / 2) / ((x1 - x0) / 2), n = Math.round(c.andaresMin + (N - c.andaresMin) * Math.pow(Math.abs(t), 2.2)); b(xa, xb, -D / 2, D / 2, n, false); }
        break;
      }
      default: b(-W / 2, W / 2, -D / 2, D / 2, N, true);
    }
    B.forEach((q, i) => { q.i = i; q.cx = (q.x0 + q.x1) / 2; q.cz = (q.z0 + q.z1) / 2; q.w = q.x1 - q.x0; q.d = q.z1 - q.z0; q.kTopo = q.k0 + q.n; });
    return B;
  }
  /** Altura da "pista" da rampa de skate na posição x (curva contínua) — null fora da parte central. */
  function alturaRampa(c, x) { const a = Math.min(c.ala, c.W / 2.2, c.D / 1.2), x0 = -c.W / 2 + a, x1 = c.W / 2 - a; if (x < x0 || x > x1) return null; const t = (x - (x0 + x1) / 2) / ((x1 - x0) / 2); return PE * (c.andaresMin + (c.andares - c.andaresMin) * Math.pow(Math.abs(t), 2.2)); }

  /* ─────────────────────────── núcleo de uma ala ─────────────────────────── */
  /** Núcleo em coordenadas locais do prédio. Eixo u = lado maior do bloco. Devolve null se o bloco não comporta núcleo. */
  function nucleo(c, q) {
    if (!q.ala || Math.min(q.w, q.d) < 10) return null;
    const porX = q.w >= q.d, lado = porX ? q.w : q.d, prof = porX ? q.d : q.w, CVn = Math.min(4, prof / 2 - 1.5), CCn = 1.2;
    if (CVn < 2.6) return null;
    const nE = c.elevadores, nS = c.escadas, ladoA = [], ladoB = [];
    for (let i = 0; i < nE; i++) ladoA.push({ id: 'elev', n: i, w: 2.4, nome: 'Elevador ' + (i + 1) });
    if (c.banheiros) ladoA.push({ id: 'wcm', w: 3.6, nome: 'Sanitário masculino' }, { id: 'wcf', w: 3.6, nome: 'Sanitário feminino' });
    if (c.copas) ladoB.push({ id: 'copa', w: 3.6, nome: 'Copa' });
    if (c.disjuntores) ladoB.push({ id: 'disj', w: 2.8, nome: 'Sala de disjuntores' });
    ladoB.push({ id: 'shaft', w: 1.6, nome: 'Shaft técnico' });
    const meio = Math.max(ladoA.reduce((s, x) => s + x.w, 0), ladoB.reduce((s, x) => s + x.w, 0), 4), Lc0 = meio + nS * 5.6, Lc = Math.min(Lc0, lado - 3);
    if (Lc < 8) return null;
    const escala = Lc < Lc0 ? (Lc - nS * 5.6) / meio : 1, u0 = -Lc / 2 + (nS >= 2 ? 5.6 : 0);
    const posiciona = (lista, r) => { let u = u0; lista.forEach((s) => { s.w *= escala; s.u0 = u; s.u1 = u + s.w; u += s.w; s.r = r; }); const fim = nS >= 1 ? Lc / 2 - 5.6 : Lc / 2; if (u < fim - 0.3) lista.push({ id: r > 0 ? 'deposito' : 'dml', w: fim - u, u0: u, u1: fim, r, nome: r > 0 ? 'Depósito' : 'DML' }); };
    posiciona(ladoA, 1); posiciona(ladoB, -1);
    const escs = []; if (nS >= 1) escs.push({ su: 1 }); if (nS >= 2) escs.push({ su: -1 });
    escs.forEach((e) => { const s = e.su; e.land = s > 0 ? [Lc / 2 - 5.6, Lc / 2 - 4.2] : [-Lc / 2 + 4.2, -Lc / 2 + 5.6]; e.voo = s > 0 ? [Lc / 2 - 4.2, Lc / 2 - 1.4] : [-Lc / 2 + 1.4, -Lc / 2 + 4.2]; e.meio = s > 0 ? [Lc / 2 - 1.4, Lc / 2] : [-Lc / 2, -Lc / 2 + 1.4]; e.b1 = [-1.75, -0.1]; e.b2 = [0.1, 1.75]; e.u0 = Math.min(e.land[0], e.meio[0]); e.u1 = Math.max(e.land[1], e.meio[1]); });
    /* local do núcleo (u, v) → prédio (x, z) */
    const L = (u, v) => (porX ? { x: q.cx + u, z: q.cz + v } : { x: q.cx + v, z: q.cz + u });
    const R = (u0, u1, v0, v1) => { const a = L(u0, v0), b = L(u1, v1); return { x0: Math.min(a.x, b.x), x1: Math.max(a.x, b.x), z0: Math.min(a.z, b.z), z1: Math.max(a.z, b.z) }; };
    const salas = ladoA.concat(ladoB).filter((s) => s.id !== 'elev'), elev = ladoA.filter((s) => s.id === 'elev');
    const furos = escs.map((e) => R(Math.min(e.voo[0], e.meio[0]), Math.max(e.voo[1], e.meio[1]), -1.75, 1.75)).concat(elev.map((e) => R(e.u0 + 0.1, e.u1 - 0.1, CCn + 0.12, CVn - 0.1)));
    return { q, porX, Lc, CV: CVn, CC: CCn, salas, elev, escs, L, R, furos, caixa: R(-Lc / 2, Lc / 2, -CVn, CVn), hall: R(-Lc / 2 + (nS >= 2 ? 5.6 : 0), Lc / 2 - (nS >= 1 ? 5.6 : 0), -CCn, CCn) };
  }
  const _pl = new Map();
  function plano(c) {
    const k = JSON.stringify([c.forma, c.W, c.D, c.ala, c.andares, c.andaresMin, c.elevadores, c.escadas, c.banheiros, c.copas, c.disjuntores]); if (_pl.has(k)) return _pl.get(k);
    const B = blocos(c), nucs = B.map((q) => nucleo(c, q)).filter(Boolean), kMax = Math.max.apply(null, B.map((q) => q.kTopo));
    const P = { B, nucs, kMax }; _pl.set(k, P); if (_pl.size > 40) _pl.delete(_pl.keys().next().value); return P;
  }
  /** Retângulo menos furos (alinhados aos eixos) → [{x0,x1,z0,z1}] */
  function retMenos(r, furos) {
    const xs = [r.x0, r.x1]; furos.forEach((f) => { if (f.x0 > r.x0 && f.x0 < r.x1) xs.push(f.x0); if (f.x1 > r.x0 && f.x1 < r.x1) xs.push(f.x1); });
    xs.sort((a, b) => a - b); const out = [];
    for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1]; if (b - a < 1e-3) continue; const m = (a + b) / 2; const zs = furos.filter((f) => f.x0 < m && f.x1 > m).map((f) => [Math.max(r.z0, f.z0), Math.min(r.z1, f.z1)]).filter((q) => q[1] > q[0]).sort((p, q) => p[0] - q[0]); let z = r.z0; zs.forEach(([z0, z1]) => { if (z0 > z + 1e-3) out.push({ x0: a, x1: b, z0: z, z1: z0 }); z = Math.max(z, z1); }); if (r.z1 > z + 1e-3) out.push({ x0: a, x1: b, z0: z, z1: r.z1 }); }
    return out;
  }
  function trechos(a, b, vaos) { const v = (vaos || []).map((q) => [q.x - q.w / 2, q.x + q.w / 2]).filter((q) => q[1] > a && q[0] < b).sort((p, q) => p[0] - q[0]); const out = []; let x = a; v.forEach(([v0, v1]) => { if (v0 > x + 0.02) out.push([x, v0]); x = Math.max(x, v1); }); if (b > x + 0.02) out.push([x, b]); return out; }
  /** Faces externas de cada bloco: segmentos de fachada com faixa de altura [y0, y1] (descontando o que encosta num bloco vizinho mais alto). */
  function fachadas(c, B) {
    const out = [], EPS = 0.05;
    B.forEach((q) => {
      const yB = q.k0 * PE, yT = q.kTopo * PE;
      [['z', q.z1, q.x0, q.x1, 1], ['z', q.z0, q.x0, q.x1, -1], ['x', q.x1, q.z0, q.z1, 1], ['x', q.x0, q.z0, q.z1, -1]].forEach(([eixo, pos, a, b, s]) => {
        /* pedaços [t0,t1] ao longo da face; cada um com a altura coberta pelos vizinhos colados */
        const cortes = [a, b]; const viz = B.filter((o) => o !== q && (eixo === 'z' ? Math.abs((s > 0 ? o.z0 : o.z1) - pos) < EPS : Math.abs((s > 0 ? o.x0 : o.x1) - pos) < EPS));
        viz.forEach((o) => { const oa = eixo === 'z' ? o.x0 : o.z0, ob = eixo === 'z' ? o.x1 : o.z1; [oa, ob].forEach((t) => { if (t > a + EPS && t < b - EPS) cortes.push(t); }); });
        cortes.sort((p, r) => p - r);
        for (let i = 0; i < cortes.length - 1; i++) {
          const t0 = cortes[i], t1 = cortes[i + 1]; if (t1 - t0 < EPS) continue; const m = (t0 + t1) / 2;
          const cob = viz.filter((o) => { const oa = eixo === 'z' ? o.x0 : o.z0, ob = eixo === 'z' ? o.x1 : o.z1; return m > oa && m < ob; });
          let faixas = [[yB, yT]]; cob.forEach((o) => { const o0 = o.k0 * PE, o1 = o.kTopo * PE; const nv = []; faixas.forEach(([f0, f1]) => { if (o1 <= f0 || o0 >= f1) nv.push([f0, f1]); else { if (o0 > f0) nv.push([f0, o0]); if (o1 < f1) nv.push([o1, f1]); } }); faixas = nv; });
          faixas.forEach(([y0, y1]) => { if (y1 - y0 > 0.05) out.push({ q, eixo, pos, s, t0, t1, y0, y1 }); });
        }
      });
    });
    return out;
  }

  /* ─────────────────────────── materiais e texturas (por motor) ─────────────────────────── */
  function texCanvas(T, w, h, des) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; des(cv.getContext('2d'), w, h); const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.userData = { odCompartilhado: true }; return t; }
  function mats(eng, cf) {
    const T = eng.THREE, M = eng._predioConfigMats || (eng._predioConfigMats = {}), F = FACH[cf.fachada], kf = 'f_' + cf.fachada, std = (o) => { const m = new T.MeshStandardMaterial(o); m.userData.odCompartilhado = true; return m; };
    if (!M[kf]) M[kf] = std({ map: texCanvas(T, 128, 256, (g, w, h) => {
      if (F.vidro) { const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, F.c1); gr.addColorStop(0.45, F.c0); gr.addColorStop(0.7, F.c1); gr.addColorStop(1, F.c0); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,0.10)'; g.beginPath(); g.moveTo(w * 0.15, 0); g.lineTo(w * 0.55, 0); g.lineTo(w * 0.2, h * 0.75); g.lineTo(0, h * 0.75); g.closePath(); g.fill(); g.fillStyle = F.esp; g.fillRect(0, h * 0.75, w, h * 0.25); g.fillStyle = '#c3cbd3'; g.fillRect(0, 0, 4, h); g.fillRect(0, h - 4, w, 4); g.fillRect(0, h * 0.75 - 2, w, 3); }
      else { g.fillStyle = F.c0; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(0,0,0,' + Math.random() * 0.06 + ')'; g.fillRect(Math.random() * w, Math.random() * h, 3, 2); } if (cf.fachada === 'tijolo') { g.strokeStyle = 'rgba(230,220,210,.35)'; for (let y = 0; y < h; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (let x = (y / 8 % 2) * 12; x < w; x += 24) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 8); g.stroke(); } } } g.fillStyle = '#e7e5e0'; g.fillRect(w * 0.12 - 3, h * 0.2 - 3, w * 0.76 + 6, h * 0.5 + 8); const gr = g.createLinearGradient(0, h * 0.2, 0, h * 0.7); gr.addColorStop(0, '#6f8ea6'); gr.addColorStop(1, F.esp); g.fillStyle = gr; g.fillRect(w * 0.12, h * 0.2, w * 0.76, h * 0.5); g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(w * 0.5 - 1, h * 0.2, 2, h * 0.5); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, h - 5, w, 5); }
    }), roughness: F.vidro ? 0.18 : 0.85, metalness: F.vidro ? 0.55 : 0.02, side: T.FrontSide });
    if (!M.forro) { const t = texCanvas(T, 256, 256, (g, w, h) => { g.fillStyle = '#e9e7e1'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,0.10)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); } g.fillStyle = '#fffdf3'; g.fillRect(w * 0.31, h * 0.06, w * 0.38, h * 0.13); g.fillRect(w * 0.31, h * 0.56, w * 0.38, h * 0.13); }); const e = texCanvas(T, 256, 256, (g, w, h) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff6dc'; g.fillRect(w * 0.31, h * 0.06, w * 0.38, h * 0.13); g.fillRect(w * 0.31, h * 0.56, w * 0.38, h * 0.13); }); M.forro = std({ map: t, emissive: 0xffffff, emissiveMap: e, emissiveIntensity: 0.9, roughness: 0.9, metalness: 0, side: T.DoubleSide }); }
    if (!M.carpete) M.carpete = std({ map: texCanvas(T, 128, 128, (g, w, h) => { g.fillStyle = '#4b5563'; g.fillRect(0, 0, w, h); for (let i = 0; i < 1600; i++) { const k = Math.random() * 30 - 15; g.fillStyle = 'rgba(' + (75 + k | 0) + ',' + (85 + k | 0) + ',' + (99 + k | 0) + ',0.6)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }), roughness: 0.95 });
    if (!M.madeiraPiso) M.madeiraPiso = std({ map: texCanvas(T, 256, 128, (g, w, h) => { for (let y = 0; y < h; y += 16) { g.fillStyle = 'hsl(28,' + (40 + Math.random() * 10) + '%,' + (38 + Math.random() * 8) + '%)'; g.fillRect(0, y, w, 16); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y, w, 1); g.fillRect(Math.random() * w, y, 1, 16); } }), roughness: 0.6 });
    if (!M.quadro) M.quadro = std({ map: texCanvas(T, 128, 192, (g, w, h) => { g.fillStyle = '#9ca3af'; g.fillRect(0, 0, w, h); g.fillStyle = '#4b5563'; g.fillRect(8, 8, w - 16, h - 16); g.fillStyle = '#111827'; for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) { g.fillRect(14 + i * 17, 22 + r * 40, 12, 26); g.fillStyle = i % 5 === 0 ? '#dc2626' : '#e5e7eb'; g.fillRect(16 + i * 17, 26 + r * 40, 8, 8); g.fillStyle = '#111827'; } g.fillStyle = '#facc15'; g.fillRect(w / 2 - 14, h - 26, 28, 12); }), roughness: 0.5, metalness: 0.3 });
    if (!M.divisoria) { M.divisoria = new T.MeshLambertMaterial({ color: 0xd7e8f2, transparent: true, opacity: 0.22, depthWrite: false, side: T.DoubleSide }); M.divisoria.userData.odCompartilhado = true; }
    return M;
  }
  function uvFaixa(g, su, sv, ov) { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv + (ov || 0)); uv.needsUpdate = true; return g; }

  /* ─────────────────────────── EXTERIOR ─────────────────────────── */
  function construir(P, c) {
    const { T, K, obj, engine } = c, cf = cfgDe(obj), PL = plano(cf), M = engine ? mats(engine, cf) : null, matF = M ? M['f_' + cf.fachada] : K.pintado(0x335577);
    const perfil = K.metal(0x9aa4ae, 0.35), concreto = K.pintado(0xb8b4ab), escuro = K.pintado(0x30363d), vT = K.vidro(0xa9c6d8, 0.32);
    const segs = fachadas(cf, PL.B), frente = PL.B.filter((q) => q.k0 === 0).sort((a, b) => b.z1 - a.z1)[0];
    segs.forEach((s) => {
      const w = s.t1 - s.t0, h = s.y1 - s.y0, m = (s.t0 + s.t1) / 2, ym = (s.y0 + s.y1) / 2;
      const ry = s.eixo === 'z' ? (s.s > 0 ? 0 : Math.PI) : (s.s > 0 ? Math.PI / 2 : -Math.PI / 2), x = s.eixo === 'z' ? m : s.pos, z = s.eixo === 'z' ? s.pos : m;
      if (s.y0 < 0.01 && FACH[cf.fachada].vidro) {   /* térreo envidraçado (a porta de entrada fica na face da frente do bloco da frente) */
        const hP = Math.min(PE, h), porta = frente && s.q === frente && s.eixo === 'z' && s.s > 0 && m - w / 2 < -1.5 && m + w / 2 > 1.5;
        if (porta) { [[s.t0, -2.2], [2.2, s.t1]].forEach(([a, b]) => { if (b - a > 0.1) P.add(new T.PlaneGeometry(b - a, hP - 0.4), vT, (a + b) / 2, (hP - 0.4) / 2, z, { ry }); }); } else P.add(new T.PlaneGeometry(w, hP - 0.4), vT, x, (hP - 0.4) / 2, z, { ry });
        P.caixa(s.eixo === 'z' ? w : 0.3, 0.4, s.eixo === 'z' ? 0.3 : w, x, hP - 0.2, z, escuro);
        if (h > PE + 0.01) P.add(uvFaixa(new T.PlaneGeometry(w, h - PE), w / 1.5, (h - PE) / PE, 0), matF, x, PE + (h - PE) / 2, z, { ry });
      } else P.add(uvFaixa(new T.PlaneGeometry(w, h), w / 1.5, h / PE, s.y0 / PE), matF, x, ym, z, { ry });
    });
    /* cobertura de cada bloco: laje + platibanda; casa de máquinas sobre os núcleos */
    PL.B.forEach((q) => { const yT = q.kTopo * PE; P.caixa(q.w, 0.3, q.d, q.cx, yT + 0.15, q.cz, concreto); if (q.k0 > 0) P.caixa(q.w, 0.3, q.d, q.cx, q.k0 * PE - 0.15, q.cz, concreto); [[q.w + 0.25, 0.25, q.cx, q.z1], [q.w + 0.25, 0.25, q.cx, q.z0], [0.25, q.d, q.x1, q.cz], [0.25, q.d, q.x0, q.cz]].forEach(([w, d, x, z]) => P.caixa(w, 1.1, d, x, yT + 0.55, z, perfil)); });
    PL.nucs.forEach((n) => { if (!n.elev.length) return; const a = n.elev[0], b = n.elev[n.elev.length - 1], r = n.R(a.u0, b.u1, n.CC, n.CV), yT = n.q.kTopo * PE; P.caixa(r.x1 - r.x0 + 0.4, 3.6, r.z1 - r.z0 + 0.4, (r.x0 + r.x1) / 2, yT + 1.8, (r.z0 + r.z1) / 2, concreto); });
    /* rampa de skate: a "pista" curva por cima da parte central + coping nas bordas das alas + aletas de apoio */
    if (cf.forma === 'rampa-skate') {
      const a = Math.min(cf.ala, cf.W / 2.2, cf.D / 1.2), x0 = -cf.W / 2 + a, x1 = cf.W / 2 - a, n = 64, sh = new T.Shape(), hs = (x) => alturaRampa(cf, x) + PE * 0.5 + 0.1;
      for (let i = 0; i <= n; i++) { const x = x0 + (x1 - x0) * i / n; if (i === 0) sh.moveTo(x, hs(x)); else sh.lineTo(x, hs(x)); }
      for (let i = n; i >= 0; i--) { const x = x0 + (x1 - x0) * i / n; sh.lineTo(x, hs(x) - 0.35); }
      P.extrudar(sh, cf.D - 0.6, 0, 0, 0, K.pintado(0xcfd4d8)); [x0, x1].forEach((x) => P.cilDeitado(0.12, cf.D - 0.6, 'z', x, hs(x) + 0.12, 0, K.metal(0xd1d5db, 0.2)));
      PL.B.filter((q) => !q.ala).forEach((q) => { const yT = q.kTopo * PE, yS = hs(q.cx) - 0.35; if (yS - yT > 0.3) [-1, 1].forEach((s) => P.caixa(0.25, yS - yT, 0.25, q.cx, yT + (yS - yT) / 2, s * (cf.D / 2 - 1.5), concreto)); });
    }
    /* heliponto no bloco mais alto */
    if (cf.heliponto) { const q = PL.B.slice().sort((p, r) => r.kTopo - p.kTopo || r.w * r.d - p.w * p.d)[0], yT = q.kTopo * PE + 0.32; P.cil(Math.min(q.w, q.d) * 0.4, Math.min(q.w, q.d) * 0.4, 0.04, q.cx, yT, q.cz, K.textura('predioConfig_heli', (g, w, h) => { g.fillStyle = '#374151'; g.fillRect(0, 0, w, h); g.strokeStyle = '#facc15'; g.lineWidth = 10; g.beginPath(); g.arc(w / 2, h / 2, w * 0.42, 0, TAU); g.stroke(); g.fillStyle = '#f9fafb'; g.font = 'bold ' + (h * 0.55) + 'px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('H', w / 2, h / 2 + 4); }, 256, 256), { seg: 32 }); }
    /* marquise e nome na entrada */
    if (frente) { const z = frente.z1, nome = String(cf.nome || 'EDIFÍCIO').slice(0, 28), ch = ('predioConfig_nome_' + nome).replace(/[^\w]/g, '_'); P.caixa(8, 0.3, 3.5, frente.cx, 3.4, z + 1.75, concreto); P.caixa(7, 0.55, 0.06, frente.cx, 3.4, z + 3.52, K.textura(ch, (g, w, h) => { g.fillStyle = '#0f172a'; g.fillRect(0, 0, w, h); g.fillStyle = '#e2e8f0'; g.font = 'bold ' + Math.round(h * 0.62) + 'px system-ui,Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nome, w / 2, h / 2 + 1); }, 512, 40, { emissive: 0x333333 })); [-1, 1].forEach((s) => P.sub(frente.cx + s * 1.05, 0, z + 0.05, { parte: 'porta' + (s < 0 ? 'E' : 'D') }, (Q) => { Q.caixa(2.1, 2.55, 0.03, 0, 1.3, 0, K.vidro(0xcfe3ef, 0.28)); Q.caixa(0.06, 2.55, 0.06, -s * 1.02, 1.3, 0, perfil); })); }
    P.caixa(cf.W + 8, 0.12, cf.D + 8, 0, 0.06, 0, K.pintado(0x9a9a92));
  }

  /* ─────────────────────────── INTERIOR: um andar (setor) ─────────────────────────── */
  const _geos = new WeakMap();
  function geoJunta(T, partes) { const it = partes.map(([w, h, d, x, y, z, rx]) => ({ geo: new T.BoxGeometry(w, h, d), m: new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx || 0, 0, 0)), new T.Vector3(1, 1, 1)) })); return OD.juntar ? OD.juntar(T, it) : null; }
  function geos(T) {
    const r = _geos.get(T); if (r) return r;
    const o = {
      mesa: geoJunta(T, [[1.6, 0.04, 0.8, 0, 0.74, 0], [0.04, 0.72, 0.7, -0.76, 0.36, 0], [0.04, 0.72, 0.7, 0.76, 0.36, 0], [1.5, 0.3, 0.02, 0, 0.55, -0.38], [0.45, 0.02, 0.15, 0, 0.77, 0.15]]),
      cad: geoJunta(T, [[0.5, 0.08, 0.5, 0, 0.47, 0], [0.48, 0.55, 0.06, 0, 0.8, 0.25, -0.1], [0.06, 0.4, 0.06, 0, 0.22, 0], [0.55, 0.04, 0.06, 0, 0.04, 0], [0.06, 0.04, 0.55, 0, 0.04, 0]]),
      mon: geoJunta(T, [[0.6, 0.36, 0.03, 0, 1.12, -0.25], [0.06, 0.2, 0.04, 0, 0.86, -0.27], [0.22, 0.02, 0.16, 0, 0.77, -0.27]]),
      cama: geoJunta(T, [[1.5, 0.3, 2.0, 0, 0.2, 0], [1.45, 0.2, 1.95, 0, 0.45, 0.02], [1.6, 0.9, 0.08, 0, 0.55, -1.02], [0.45, 0.45, 0.4, -1.1, 0.23, -0.8], [0.45, 0.45, 0.4, 1.1, 0.23, -0.8]]),
    };
    Object.values(o).forEach((g) => { if (g) g.userData.predioConfigComp = true; }); _geos.set(T, o); return o;
  }
  function instanciar(T, geo, mat, pos, nome) { if (!pos.length || !geo) return null; const im = new T.InstancedMesh(geo, mat, pos.length), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s = new T.Vector3(1, 1, 1); pos.forEach(([x, y, z, a], i) => { e.set(0, a || 0, 0); q.setFromEuler(e); v.set(x, y, z); m4.compose(v, q, s); im.setMatrixAt(i, m4); }); im.instanceMatrix.needsUpdate = true; if (im.computeBoundingSphere) im.computeBoundingSphere(); im.name = nome; im.castShadow = false; im.receiveShadow = true; im.userData.setorInfo = { tipo: 'mobilia', nome }; return im; }
  const dentroRet = (r, x, z, m) => x > r.x0 - (m || 0) && x < r.x1 + (m || 0) && z > r.z0 - (m || 0) && z < r.z1 + (m || 0);
  function andar(R, k) {
    const T = R.T, eng = R.eng, K = OD.kit(eng, false), cf = R.cf, PL = R.PL, M = mats(eng, cf), y = k * PE, G = geos(T);
    const g = new T.Group(); g.name = 'predioConfig:andar:' + k; const nucleoG = new T.Group(), salasWrap = new T.Group(), salasG = new T.Group(); g.add(nucleoG); g.add(salasWrap); salasWrap.add(salasG);
    const Pn = new OD.Pecas(T, K), Ps = new OD.Pecas(T, K), cams = [], portasElev = {};
    const parede = K.pintado(0xcfc9bd), inox = K.metal(0xc0c6cc, 0.25), preto = K.pintado(0x1f2937), loucas = K.brilho ? K.brilho(0xf8fafc) : K.pintado(0xf8fafc), mont = K.metal(0x9aa4ae, 0.35), vI = K.vidro(0xbfd8e6, 0.16);
    const blocosK = PL.B.filter((q) => k >= q.k0 && k < q.kTopo), segs = fachadas(cf, PL.B).filter((s) => s.y0 <= y + 0.05 && s.y1 >= y + PE - 0.05 && blocosK.includes(s.q));
    const mesas = [], cads = [], camas = [], piso = cf.uso === 'escritorios' ? (k === 0 ? M.madeiraPiso : M.carpete) : M.madeiraPiso;
    blocosK.forEach((q) => {
      const nuc = PL.nucs.find((n) => n.q === q), furos = nuc ? nuc.furos : [], rect = { x0: q.x0 + 0.05, x1: q.x1 - 0.05, z0: q.z0 + 0.05, z1: q.z1 - 0.05 };
      retMenos(rect, furos).forEach((r) => { const w = r.x1 - r.x0, d = r.z1 - r.z0; Pn.add(uvFaixa(new T.PlaneGeometry(w, d), w / 1.2, d / 1.2), piso, (r.x0 + r.x1) / 2, y + 0.012, (r.z0 + r.z1) / 2, { rx: -Math.PI / 2 }); if (k > 0) Pn.caixa(w, 0.22, d, (r.x0 + r.x1) / 2, y - 0.11, (r.z0 + r.z1) / 2, K.pintado(0x9a958c)); Ps.add(uvFaixa(new T.PlaneGeometry(w, d), w / 2.5, d / 2.5), M.forro, (r.x0 + r.x1) / 2, y + PE - FORRO, (r.z0 + r.z1) / 2, { rx: Math.PI / 2 }); });
      /* NÚCLEO */
      if (nuc) {
        const hN = PE - 0.02, t = 0.2, L = nuc.L, CC = nuc.CC, CV = nuc.CV, Lc = nuc.Lc;
        const parU = (v, a, b, vaos) => trechos(a, b, vaos).forEach(([u0, u1]) => { const p = L((u0 + u1) / 2, v); Pn.caixa(nuc.porX ? u1 - u0 : t, hN, nuc.porX ? t : u1 - u0, p.x, y + hN / 2, p.z, parede); });
        const parV = (u, v0, v1) => { const p = L(u, (v0 + v1) / 2); Pn.caixa(nuc.porX ? t : v1 - v0, hN, nuc.porX ? v1 - v0 : t, p.x, y + hN / 2, p.z, parede); };
        const vaosA = [], vaosB = []; nuc.elev.forEach((e) => vaosA.push({ x: (e.u0 + e.u1) / 2, w: 1.1, elev: e })); nuc.salas.forEach((s) => (s.r > 0 ? vaosA : vaosB).push({ x: (s.u0 + s.u1) / 2, w: s.id === 'shaft' ? 0.7 : 0.9 }));
        parU(CV, -Lc / 2, Lc / 2); parU(-CV, -Lc / 2, Lc / 2); parU(CC, nuc.escs.some((e) => e.su < 0) ? -Lc / 2 + 5.6 : -Lc / 2, nuc.escs.some((e) => e.su > 0) ? Lc / 2 - 5.6 : Lc / 2, vaosA); parU(-CC, nuc.escs.some((e) => e.su < 0) ? -Lc / 2 + 5.6 : -Lc / 2, nuc.escs.some((e) => e.su > 0) ? Lc / 2 - 5.6 : Lc / 2, vaosB);
        const div = new Set(); nuc.salas.concat(nuc.elev).forEach((s) => { div.add(s.r + ':' + s.u0.toFixed(3)); div.add(s.r + ':' + s.u1.toFixed(3)); }); div.forEach((s) => { const [r, u] = s.split(':').map(Number); parV(u, r > 0 ? CC : -CV, r > 0 ? CV : -CC); });
        /* caixas das escadas: paredes laterais (o lado do hall é aberto: entra-se direto no patamar) */
        nuc.escs.forEach((e) => { parU(1.85, e.u0, e.u1); parU(-1.85, e.u0, e.u1); parV(e.su > 0 ? Lc / 2 : -Lc / 2, -CV, CV); [[-CV, -1.85], [1.85, CV]].forEach(([v0, v1]) => parV(e.su > 0 ? e.u0 : e.u1, v0, v1)); });
        /* portas dos elevadores (folhas que deslizam) */
        const geoF = new T.BoxGeometry(0.55, 2.15, 0.04);
        nuc.elev.forEach((e) => { const um = (e.u0 + e.u1) / 2, p = L(um, CC - 0.11); Pn.caixa(nuc.porX ? 1.24 : 0.08, 0.08, nuc.porX ? 0.08 : 1.24, p.x, y + 2.19, p.z, preto); const ind = L(um, CC - 0.12); Pn.caixa(nuc.porX ? 0.5 : 0.03, 0.14, nuc.porX ? 0.03 : 0.5, ind.x, y + 2.35, ind.z, K.emissor(0xf59e0b, 1.2));
          portasElev[q.i + ':' + e.n] = [-1, 1].map((sd) => { const f = new T.Mesh(geoF, inox), pp = L(um + sd * 0.275, CC - 0.11); f.position.set(pp.x, y + 1.075, pp.z); if (!nuc.porX) f.rotation.y = Math.PI / 2; f.userData = { x0: pp.x, z0: pp.z, lado: sd, porX: nuc.porX }; nucleoG.add(f); return f; }); });
        /* salas do núcleo */
        nuc.salas.forEach((s) => {
          const w = s.u1 - s.u0, um = (s.u0 + s.u1) / 2, r = s.r, vF = r * (CV - 0.35), box = (bw, bh, bd, u, v, yy, mat) => { const p = L(u, v); Pn.caixa(nuc.porX ? bw : bd, bh, nuc.porX ? bd : bw, p.x, y + yy, p.z, mat); };
          const folha = L(um - 0.42, r * (CC + 0.55)); Pn.caixa(nuc.porX ? 0.04 : 0.85, 2.1, nuc.porX ? 0.85 : 0.04, folha.x, y + 1.05, folha.z, s.id.indexOf('wc') === 0 ? K.pintado(0x8a5a33) : K.pintado(0x6b7280));   /* folha aberta para dentro, do lado da dobradiça */
          if (s.id === 'wcm' || s.id === 'wcf') { const n = Math.max(1, Math.floor((w - 0.2) / 1.0)), lg = (w - 0.2) / n; for (let i = 0; i < n; i++) { const u = s.u0 + 0.1 + lg * (i + 0.5); box(0.38, 0.4, 0.55, u, vF - r * 0.1, 0.2, loucas); box(lg - 0.12, 1.9, 0.04, u, r * (CV - 1.45), 1.05, K.pintado(0x475569)); if (i > 0) box(0.04, 1.9, 1.3, u - lg / 2, r * (CV - 0.78), 1.05, K.pintado(0x64748b)); } box(0.55, 0.06, Math.min(1.3, CV - CC - 1.9), s.u1 - 0.32, r * (CC + 0.8), 0.86, preto); }
          else if (s.id === 'copa') { box(w - 0.3, 0.9, 0.6, um, vF, 0.45, K.pintado(0xe5e7eb)); box(w - 0.3, 0.04, 0.62, um, vF, 0.92, K.pintado(0x111827)); box(0.7, 1.8, 0.65, s.u1 - 0.5, r * (CC + 1.0), 0.9, K.metal(0xd1d5db, 0.3)); }
          else if (s.id === 'disj') { const n = Math.max(1, Math.floor((w - 0.4) / 0.8)); for (let i = 0; i < n; i++) box(0.7, 1.2, 0.18, s.u0 + 0.5 + i * 0.8, vF + r * 0.15, 1.3, M.quadro); box(w - 0.4, 0.15, 0.1, um, vF + r * 0.18, 2.3, K.pintado(0x52525b)); }
          else if (s.id === 'shaft') { [0.35, 0.8, 1.25].forEach((du, i) => { if (du < w) box(0.16, hN, 0.16, s.u0 + du, r * ((CC + CV) / 2), hN / 2, K.pintado([0x2563eb, 0x16a34a, 0xdc2626][i])); }); }
          else box(Math.max(0.4, w - 0.4), 1.8, 0.45, um, vF, 0.9, K.pintado(0x94a3b8));
        });
        /* escadas deste andar (até o penúltimo andar do bloco) */
        if (k < q.kTopo - 1) nuc.escs.forEach((e) => {
          const nD = 10, eD = PE / 2 / nD, dir = e.su, ua = e.su > 0 ? e.voo[0] : e.voo[1], comp = e.voo[1] - e.voo[0], pD = comp / nD;
          const box = (bw, bh, bd, u, v, yy) => { const p = L(u, v); Pn.caixa(nuc.porX ? bw : bd, bh, nuc.porX ? bd : bw, p.x, y + yy, p.z, K.pintado(0x9ca3af)); };
          for (let i = 0; i < nD; i++) { const h1 = eD * (i + 1); box(pD + 0.01, h1, 1.65, ua + dir * pD * (i + 0.5), -0.925, h1 / 2); const h2 = PE / 2 + eD * (i + 1); box(pD + 0.01, eD + 0.15, 1.65, ua + dir * (comp - pD * (i + 0.5)), 0.925, h2 - (eD + 0.15) / 2); }
          box(e.meio[1] - e.meio[0], 0.2, 3.5, (e.meio[0] + e.meio[1]) / 2, 0, PE / 2 - 0.1); box(comp, PE, 0.2, (e.voo[0] + e.voo[1]) / 2, 0, PE / 2);
        });
        /* domos de CFTV no teto do hall */
        if (cf.cameras) [-0.3, 0.3].forEach((f) => { const p = L(f * Lc / 2, 0); Pn.esfera(0.12, p.x, y + PE - FORRO - 0.01, p.z, K.pintado(0x1f2937), { seg: 12, segV: 6, theta0: Math.PI / 2, thetaL: Math.PI / 2 }); });
      }
      /* fachada por dentro: vidro, peitoril e montantes */
      segs.filter((s) => s.q === q).forEach((s) => {
        const w = s.t1 - s.t0, m = (s.t0 + s.t1) / 2, inw = s.s * -0.06, x = s.eixo === 'z' ? m : s.pos + inw, z = s.eixo === 'z' ? s.pos + inw : m, ry = s.eixo === 'z' ? (s.s > 0 ? Math.PI : 0) : (s.s > 0 ? -Math.PI / 2 : Math.PI / 2);
        if (y > 0.01 || !FACH[cf.fachada].vidro) { Ps.add(new T.PlaneGeometry(w, PE - 0.9), vI, x, y + 0.9 + (PE - 0.9) / 2, z, { ry }); Ps.caixa(s.eixo === 'z' ? w : 0.12, 0.9, s.eixo === 'z' ? 0.12 : w, x, y + 0.45, z, K.pintado(0x2b3036)); }
        const n = Math.round(w / 1.5); for (let j = 0; j <= n; j++) { const tt = s.t0 + w * j / n; Ps.caixa(s.eixo === 'z' ? 0.05 : 0.12, PE - FORRO, s.eixo === 'z' ? 0.12 : 0.05, s.eixo === 'z' ? tt : x, y + (PE - FORRO) / 2, s.eixo === 'z' ? z : tt, mont); }
      });
      /* MOBÍLIA (fora do núcleo, longe da fachada) */
      const porX = q.w >= q.d, livre = (x, z, mx, mz) => x - mx > q.x0 + 1.2 && x + mx < q.x1 - 1.2 && z - mz > q.z0 + 1.2 && z + mz < q.z1 - 1.2 && !(nuc && (dentroRet(nuc.caixa, x, z, Math.max(mx, mz) + 1.6)));
      if (k === 0 && q === PL.B.filter((b) => b.k0 === 0).sort((a, b) => b.z1 - a.z1)[0]) { Ps.caixa(4, 1.1, 0.7, q.cx - 6, y + 0.55, q.z1 - 5, K.pintado(0xe7e5e4)); Ps.caixa(4.2, 0.05, 0.85, q.cx - 6, y + 1.12, q.z1 - 5, K.pintado(0x1c1917)); [-1, 1].forEach((s2) => Ps.caixa(2.2, 0.45, 0.85, q.cx + 6, y + 0.22, q.z1 - 5 + s2 * 1.4, K.tecido ? K.tecido(0x334155) : K.pintado(0x334155))); }
      else if (cf.uso === 'escritorios' && q.ala) {
        const uA = porX ? q.x0 : q.z0, uB = porX ? q.x1 : q.z1, vA = porX ? q.z0 : q.x0, vB = porX ? q.z1 : q.x1;
        for (let v = vA + 2.6; v <= vB - 2.6; v += 3.6) for (let u = uA + 2.0; u <= uB - 2.0; u += 1.7) {
          const x = porX ? u : v, z = porX ? v : u; if (!livre(x, z, porX ? 0.9 : 1.5, porX ? 1.5 : 0.9)) continue;
          if (porX) { mesas.push([x, y, z - 0.42, Math.PI], [x, y, z + 0.42, 0]); cads.push([x, y, z - 1.0, Math.PI], [x, y, z + 1.0, 0]); }
          else { mesas.push([x - 0.42, y, z, -Math.PI / 2], [x + 0.42, y, z, Math.PI / 2]); cads.push([x - 1.0, y, z, -Math.PI / 2], [x + 1.0, y, z, Math.PI / 2]); }
        }
      } else if (q.ala) {   /* residencial / hotel: quartos ao longo das duas fachadas maiores, divisórias a cada 4 m */
        const uA = porX ? q.x0 : q.z0, uB = porX ? q.x1 : q.z1;
        [porX ? q.z0 : q.x0, porX ? q.z1 : q.x1].forEach((vf, lado) => { const sv = lado ? -1 : 1; for (let u = uA + 0.5; u < uB - 3.5; u += 4) { const cu = u + 2, cv = vf + sv * 2.6, x = porX ? cu : cv, z = porX ? cv : cu; if (!livre(x, z, 1.2, 1.2)) continue; camas.push([x, y, z, porX ? (lado ? 0 : Math.PI) : (lado ? Math.PI / 2 : -Math.PI / 2)]); const dx = porX ? u : vf + sv * 2.4, dz = porX ? vf + sv * 2.4 : u; Ps.caixa(porX ? 0.1 : 4.6, PE - FORRO, porX ? 4.6 : 0.1, dx, y + (PE - FORRO) / 2, dz, K.pintado(0xe7e3da)); } });
      } else { for (let i = 0; i < 3; i++) { const x = q.cx + (i - 1) * Math.min(4, q.w / 4), z = q.cz; if (!livre(x, z, 1, 0.5)) continue; Ps.caixa(2, 0.42, 0.85, x, y + 0.21, z, K.tecido ? K.tecido(0x475569) : K.pintado(0x475569)); } }
      /* câmera PTZ giratória no salão do bloco */
      if (cf.cameras && Math.min(q.w, q.d) >= 6) { const cg = new T.Group(), Q = new OD.Pecas(T, K); Q.caixa(0.08, 0.25, 0.08, 0, -0.12, 0, K.pintado(0xe5e7eb)); Q.caixa(0.22, 0.14, 0.32, 0, -0.32, 0.08, K.pintado(0xf3f4f6)); Q.cil(0.05, 0.05, 0.06, 0, -0.32, 0.26, preto, { rx: Math.PI / 2, seg: 10 }); Q.caixa(0.03, 0.03, 0.01, 0.07, -0.26, 0.24, K.emissor(0xef4444, 1.5)); Q.finalizar(cg); const px = nuc ? (nuc.porX ? q.cx : q.x0 + 1.6) : q.cx, pz = nuc ? (nuc.porX ? q.z0 + 1.6 : q.cz) : q.cz; cg.position.set(px, y + PE - FORRO, pz); cg.userData.base = Math.atan2(q.cx - px, q.cz - pz); cg.userData.fase = q.i * 1.7 + k; cg.rotation.y = cg.userData.base; salasG.add(cg); cams.push(cg); }
    });
    [['predioConfig:mesas', G.mesa, K.madeira ? K.madeira(0xb08968, 'mdf') : K.pintado(0xb08968), mesas], ['predioConfig:cadeiras', G.cad, K.tecido ? K.tecido(0x1f2937) : K.pintado(0x1f2937), cads], ['predioConfig:monitores', G.mon, K.tela ? K.tela(0x0f172a) : K.pintado(0x0f172a), mesas], ['predioConfig:camas', G.cama, K.tecido ? K.tecido(0xe2e8f0) : K.pintado(0xe2e8f0), camas]].forEach(([nome, geo, mat, pos]) => { const im = instanciar(T, geo, mat, pos, nome); if (im) salasG.add(im); });
    Pn.finalizar(nucleoG); Ps.finalizar(salasG);
    g.traverse((x) => { if (x.isMesh) { x.castShadow = false; x.receiveShadow = true; } });
    return { g, nucleoG, salasG, salasWrap, k, cams, portasElev, nMesas: mesas.length / 2, nCamas: camas.length };
  }

  /* ─────────────────────────── RUNTIME ─────────────────────────── */
  const RT = new Map();
  const interiorPermitido = () => { const F = window.PerformanceConfigManager && PerformanceConfigManager.flags; return !(F && F.interiorLODLevel === 0); };
  function liberar(g) { if (!g) return; if (g.parent) g.parent.remove(g); g.traverse((x) => { if (x.geometry && !(x.geometry.userData && x.geometry.userData.predioConfigComp)) x.geometry.dispose(); const ms = Array.isArray(x.material) ? x.material : [x.material]; ms.forEach((m) => { if (m && !(m.userData && (m.userData.odCompartilhado || m.userData.compartilhado))) m.dispose(); }); }); }
  function depois(g0, c) {
    const o = c.obj, ant = RT.get(o.id); if (ant) descartarTudo(ant); if (c.wf) return;
    const cf = cfgDe(o), R = { id: o.id, obj: o, g: g0, T: c.T, eng: c.engine, cf, PL: plano(cf), andares: new Map(), tFora: 0, viagem: null, abrir: null, hud: null, portaK: 0 };
    R.portas = ['portaE', 'portaD'].map((n) => g0.children.find((x) => x.userData && x.userData.parte === n)).filter(Boolean); R.portas.forEach((p) => { p.userData.x0 = p.position.x; });
    RT.set(o.id, R);
  }
  function descartarAndar(R, k) { const A = R.andares.get(k); if (!A) return; liberar(A.g); R.andares.delete(k); if (A.cull && A.cull.zonas) A.cull.zonas.length = 0; }
  function montarPocos(R) {
    if (R.pocos) return; const T = R.T, K = OD.kit(R.eng, false), g = new T.Group(), P = new OD.Pecas(T, K), cab = {}; g.name = 'predioConfig:pocos';
    R.PL.nucs.forEach((n) => n.elev.forEach((e) => {
      const um = (e.u0 + e.u1) / 2, vm = (n.CC + n.CV) / 2, c0 = n.L(um, vm), y0 = n.q.k0 * PE, y1 = n.q.kTopo * PE;
      [e.u0 + 0.2, e.u1 - 0.2].forEach((u) => { const p = n.L(u, vm); P.caixa(0.06, y1 - y0 + 1, 0.06, p.x, (y0 + y1) / 2, p.z, K.metal(0x52525b, 0.4)); });
      const Q = new OD.Pecas(T, K), w = e.u1 - e.u0 - 0.5, d = n.CV - n.CC - 0.45, met = K.metal(0xa8a29e, 0.3); Q.caixa(n.porX ? w : d, 0.08, n.porX ? d : w, 0, 0, 0, K.pintado(0x44403c)); Q.caixa(n.porX ? w : d, 0.06, n.porX ? d : w, 0, 2.6, 0, K.pintado(0xd6d3d1)); Q.caixa(0.8, 0.04, 0.4, 0, 2.56, 0, K.emissor(0xfffbeb, 1.4));
      const fundo = n.L(um, vm + d / 2), lat = [n.L(um - w / 2, vm), n.L(um + w / 2, vm)]; Q.caixa(n.porX ? w : 0.05, 2.55, n.porX ? 0.05 : w, fundo.x - c0.x, 1.3, fundo.z - c0.z, met); lat.forEach((p) => Q.caixa(n.porX ? 0.05 : d, 2.55, n.porX ? d : 0.05, p.x - c0.x, 1.3, p.z - c0.z, met));
      const cg = new T.Group(); Q.finalizar(cg); const kP = n.q.k0 + ((e.n * 3 + n.q.i) % n.q.n); cg.position.set(c0.x, kP * PE + 0.04, c0.z); g.add(cg); cab[n.q.i + ':' + e.n] = cg;
    }));
    P.finalizar(g); R.g.add(g); R.pocos = g; R.cabines = cab;
  }
  function soltarPocos(R) { if (R.pocos) { liberar(R.pocos); R.pocos = null; R.cabines = null; } }
  function descartarTudo(R) { [...R.andares.keys()].forEach((k) => descartarAndar(R, k)); soltarPocos(R); hud(R, null); RT.delete(R.id); }
  function camLocal(R, cam) { R.g.updateWorldMatrix(true, false); const inv = R._inv || (R._inv = new R.T.Matrix4()); inv.copy(R.g.matrixWorld).invert(); return (R._v || (R._v = new R.T.Vector3())).set(cam.x, cam.y, cam.z).applyMatrix4(inv); }
  function relativo(R, view) {
    const p = camLocal(R, view._camera), pes = p.y - (view.EYE_HEIGHT || 1.65), k = Math.max(0, Math.floor((pes + 0.3) / PE));
    const q = R.PL.B.find((b) => p.x > b.x0 - 0.2 && p.x < b.x1 + 0.2 && p.z > b.z0 - 0.2 && p.z < b.z1 + 0.2 && k >= b.k0 && k <= b.kTopo) || null;
    const dx = Math.max(0, Math.abs(p.x) - R.cf.W / 2), dz = Math.max(0, Math.abs(p.z) - R.cf.D / 2);
    return { p: { x: p.x, y: p.y, z: p.z }, pes, k, q, dentro: !!q && pes > -1, dist: Math.hypot(dx, dz) };
  }
  function desejados(R, rel) {
    const d = new Map(), N = R.PL.kMax; if (!interiorPermitido() || R.viagem) return d;
    if (rel.dentro) { const k = Math.min(rel.k, N - 1); d.set(k, 'cheio'); if (k > 0) d.set(k - 1, 'nucleo'); if (k + 1 < N) d.set(k + 1, 'nucleo'); }
    else if (rel.dist < 22 && rel.pes < PE * 1.5) d.set(0, 'cheio');
    return d;
  }
  function montarAndar(R, k) { montarPocos(R); const A = andar(R, k); R.g.add(A.g); A.cull = window.InteriorCulling ? InteriorCulling.criar([{ nome: 'nucleo:' + k, g: A.nucleoG }, { nome: 'salas:' + k, g: A.salasG }]) : null; R.andares.set(k, A); return A; }
  const noHall = (R, rel) => { if (!rel.dentro) return null; return R.PL.nucs.find((n) => n.q === rel.q && n.elev.length && dentroRet(n.hall, rel.p.x, rel.p.z, 0.3)) || null; };
  function quadro(dt, view, eng) {
    if (eng && !eng._rdCidade && window.ODPredio && ODPredio.instalarDistanciaCidade && RT.size) ODPredio.instalarDistanciaCidade(eng);
    if (!RT.size || !view || !view._camera) return;
    const agora = performance.now(), dtR = Math.min(0.25, Math.max(0, (agora - (quadro._t || agora)) / 1000)); quadro._t = agora;
    RT.forEach((R, id) => {
      let p = R.g; while (p && p.parent) p = p.parent; if (!R.g.parent || p !== eng.scene) { descartarTudo(R); RT.delete(id); return; }
      if (R.viagem) { viajar(R, view, dtR); return; }
      const rel = relativo(R, view); R.rel = rel;
      const fr = R.PL.B.filter((b) => b.k0 === 0).sort((a, b) => b.z1 - a.z1)[0];
      if (fr && R.portas.length) { const dP = Math.hypot(rel.p.x - fr.cx, rel.p.z - fr.z1), alvo = dP < 4 && rel.pes < 2 ? 1 : 0; R.portaK += (alvo - R.portaK) * Math.min(1, dtR * 4); R.portas.forEach((pt) => { pt.position.x = pt.userData.x0 + Math.sign(pt.userData.x0 - fr.cx || 1) * 1.9 * R.portaK; }); }
      const quero = desejados(R, rel);
      if (!quero.size) { if (R.andares.size) { R.tFora += dtR; if (R.tFora > 1) { [...R.andares.keys()].forEach((k) => descartarAndar(R, k)); soltarPocos(R); } } }
      else { R.tFora = 0; R.andares.forEach((A, k) => { if (!quero.has(k) && (!rel.dentro || Math.abs(k - rel.k) > 2)) descartarAndar(R, k); }); }
      const falta = [...quero.keys()].filter((k) => !R.andares.has(k)).sort((a, b) => Math.abs(a - rel.k) - Math.abs(b - rel.k));
      if (falta.length) { try { montarAndar(R, falta[0]); } catch (e) { console.warn('[Prédio configurável] andar ' + falta[0], e); } }
      const t = agora / 1000;
      R.andares.forEach((A, k) => { const modo = quero.get(k); A.g.visible = !!modo; A.salasWrap.visible = modo === 'cheio'; if (modo && A.cull) A.cull.passo(view); A.modo = modo || null; if (modo === 'cheio') A.cams.forEach((cg) => { cg.rotation.y = cg.userData.base + 0.9 * Math.sin(t * 0.45 + cg.userData.fase); }); });
      if (R.abrir) { const A = R.andares.get(R.abrir.k), F = A && A.portasElev[R.abrir.chave]; if (A) R.abrir.t += dtR; const tt = R.abrir.t, f = tt < 0.8 ? tt / 0.8 : tt < 3.8 ? 1 : tt < 4.6 ? 1 - (tt - 3.8) / 0.8 : 0; if (F) F.forEach((m) => { if (m.userData.porX) m.position.x = m.userData.x0 + m.userData.lado * 0.52 * f; else m.position.z = m.userData.z0 + m.userData.lado * 0.52 * f; }); if (tt >= 4.6 || (!A && tt > 6)) R.abrir = null; }
      if (R.hud && !noHall(R, rel)) hud(R, null);
    });
  }
  function hud(R, rel) {
    if (!rel) { if (R.hud) { R.hud.remove(); R.hud = null; } return; } if (R.hud) return; const n = noHall(R, rel); if (!n) return;
    const cont = (window.View3D && View3D._container && (View3D._container.querySelector('.view3d-wrap') || View3D._container)) || document.body, h = R.hud = document.createElement('div'); h.className = 'arranhaCompacto-elevador';
    const ks = []; for (let k = n.q.k0; k < n.q.kTopo; k++) ks.push(k);
    h.innerHTML = '<div class="arranhaCompacto-el-cab">🛗 Elevador — ' + esc(R.cf.nome) + ' · você está no <b>' + (rel.k === 0 ? 'térreo' : rel.k + 'º andar') + '</b> <button type="button" class="arranhaCompacto-x" title="Fechar">✕</button></div><div class="arranhaCompacto-el-bt">' + ks.map((k) => '<button type="button" data-k="' + k + '"' + (k === rel.k ? ' disabled' : '') + '>' + (k === 0 ? 'T' : k) + '</button>').join('') + '</div>';
    cont.appendChild(h); ['pointerdown', 'mousedown', 'wheel'].forEach((ev) => h.addEventListener(ev, (e) => e.stopPropagation()));
    h.addEventListener('click', (e) => { e.stopPropagation(); if (e.target.closest('.arranhaCompacto-x')) { hud(R, null); return; } const b = e.target.closest('button[data-k]'); if (b) chamar(R, +b.dataset.k); });
  }
  function chamar(R, alvo) {
    const V = window.View3D; if (!V || !V._camera) return false; const rel = relativo(R, V), n = noHall(R, rel) || R.PL.nucs.find((x) => x.elev.length && x.q === rel.q); if (!n) return false;
    alvo = Math.round(cl(alvo, n.q.k0, n.q.kTopo - 1)); if (alvo === rel.k) return false;
    const e = n.elev.slice().sort((a, b) => Math.abs((a.u0 + a.u1) / 2 - (n.porX ? rel.p.x - n.q.cx : rel.p.z - n.q.cz)) - Math.abs((b.u0 + b.u1) / 2 - (n.porX ? rel.p.x - n.q.cx : rel.p.z - n.q.cz)))[0];
    const dur = cl(Math.abs(alvo - rel.k) * PE / 4, 2.5, 18); montarPocos(R);
    R.viagem = { de: rel.k * PE, para: alvo * PE, t: 0, t0: performance.now(), dur, alvo, n, e, cab: R.cabines && R.cabines[n.q.i + ':' + e.n] }; R.abrir = null;
    [...R.andares.keys()].forEach((k) => descartarAndar(R, k)); hud(R, null); if (V._vel) V._vel.y = 0;
    toast('🛗 Indo para o ' + (alvo === 0 ? 'térreo' : alvo + 'º andar') + ' (' + dur.toFixed(0) + ' s)'); return true;
  }
  function viajar(R, view, dt) {
    const v = R.viagem; v.t = Math.min(v.dur, Math.max(v.t + (dt || 0), (performance.now() - v.t0) / 1000)); const u = v.t / v.dur, ez = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2, y = v.de + (v.para - v.de) * ez;
    const um = (v.e.u0 + v.e.u1) / 2, c0 = v.n.L(um, (v.n.CC + v.n.CV) / 2); if (v.cab) v.cab.position.y = y + 0.04;
    R.g.updateWorldMatrix(true, false); const w = (R._w || (R._w = new R.T.Vector3())).set(c0.x, y, c0.z).applyMatrix4(R.g.matrixWorld), cam = view._camera;
    cam.x = w.x; cam.z = w.z; cam.y = w.y + 0.08 + (view.EYE_HEIGHT || 1.65); if (view._vel) view._vel.y = 0; view._grounded = true;
    if (v.t >= v.dur) { R.viagem = null; R.abrir = { k: v.alvo, chave: v.n.q.i + ':' + v.e.n, t: 0 }; const s0 = v.n.L(um, v.n.CC - 0.8), s = (R._w2 || (R._w2 = new R.T.Vector3())).set(s0.x, v.para, s0.z).applyMatrix4(R.g.matrixWorld); cam.x = s.x; cam.z = s.z; cam.y = s.y + 0.02 + (view.EYE_HEIGHT || 1.65); toast('🛗 ' + (v.alvo === 0 ? 'Térreo' : v.alvo + 'º andar')); }
  }

  /* ─────────────────────────── ESTRUTURAS ─────────────────────────── */
  function estruturas(o) {
    const cf = cfgDe(o), PL = plano(cf), out = { paredes: [], blocos: [], lajes: [], rampas: [], raio: Math.hypot(cf.W, cf.D) / 2 + 15 };
    const fr = PL.B.filter((q) => q.k0 === 0).sort((a, b) => b.z1 - a.z1)[0];
    fachadas(cf, PL.B).forEach((s) => {
      const seg = (a, b, y0, y1) => out.paredes.push(s.eixo === 'z' ? [a, s.pos, b, s.pos, y0, y1, 0.25] : [s.pos, a, s.pos, b, y0, y1, 0.25]);
      if (fr && s.q === fr && s.eixo === 'z' && s.s > 0 && s.y0 < 0.01 && s.t0 < fr.cx - 2.1 && s.t1 > fr.cx + 2.1) { seg(s.t0, fr.cx - 2.1, s.y0, s.y1); seg(fr.cx + 2.1, s.t1, s.y0, s.y1); seg(fr.cx - 2.1, fr.cx + 2.1, 2.65, s.y1); }
      else seg(s.t0, s.t1, s.y0, s.y1);
    });
    PL.B.forEach((q) => {
      const nuc = PL.nucs.find((n) => n.q === q), r0 = { x0: q.x0 + 0.1, x1: q.x1 - 0.1, z0: q.z0 + 0.1, z1: q.z1 - 0.1 };
      for (let k = Math.max(1, q.k0); k <= q.kTopo; k++) retMenos(r0, nuc && k < q.kTopo ? nuc.furos : []).forEach((r) => out.lajes.push({ x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2, w: r.x1 - r.x0, d: r.z1 - r.z0, y: k * PE }));
      if (!nuc) return; const yA = q.k0 * PE, yB = q.kTopo * PE, L = nuc.L, Lc = nuc.Lc;
      const pU = (v, a, b, vaos) => trechos(a, b, vaos).forEach(([u0, u1]) => { const p = L(u0, v), p2 = L(u1, v); out.paredes.push([p.x, p.z, p2.x, p2.z, yA, yB, 0.2]); });
      const pV = (u, v0, v1) => { const p = L(u, v0), p2 = L(u, v1); out.paredes.push([p.x, p.z, p2.x, p2.z, yA, yB, 0.2]); };
      const sMin = nuc.escs.some((e) => e.su < 0) ? -Lc / 2 + 5.6 : -Lc / 2, sMax = nuc.escs.some((e) => e.su > 0) ? Lc / 2 - 5.6 : Lc / 2;
      pU(nuc.CV, -Lc / 2, Lc / 2); pU(-nuc.CV, -Lc / 2, Lc / 2);
      pU(nuc.CC, sMin, sMax, nuc.salas.filter((s) => s.r > 0).map((s) => ({ x: (s.u0 + s.u1) / 2, w: 0.9 }))); pU(-nuc.CC, sMin, sMax, nuc.salas.filter((s) => s.r < 0).map((s) => ({ x: (s.u0 + s.u1) / 2, w: s.id === 'shaft' ? 0.7 : 0.9 })));
      nuc.escs.forEach((e) => { pU(1.85, e.u0, e.u1); pU(-1.85, e.u0, e.u1); pV(e.su > 0 ? Lc / 2 : -Lc / 2, -nuc.CV, nuc.CV);
        for (let k = q.k0; k < q.kTopo - 1; k++) { const y = k * PE, cu = (e.voo[0] + e.voo[1]) / 2, comp = e.voo[1] - e.voo[0], a1 = L(cu, -0.925), a2 = L(cu, 0.925), m = L((e.meio[0] + e.meio[1]) / 2, 0);
          out.rampas.push({ x: a1.x, z: a1.z, w: nuc.porX ? comp : 1.65, d: nuc.porX ? 1.65 : comp, y0: y, y1: y + PE / 2, eixo: nuc.porX ? 'x' : 'z', sobe: e.su });
          out.lajes.push({ x: m.x, z: m.z, w: nuc.porX ? e.meio[1] - e.meio[0] : 3.5, d: nuc.porX ? 3.5 : e.meio[1] - e.meio[0], y: y + PE / 2 });
          out.rampas.push({ x: a2.x, z: a2.z, w: nuc.porX ? comp : 1.65, d: nuc.porX ? 1.65 : comp, y0: y + PE / 2, y1: y + PE, eixo: nuc.porX ? 'x' : 'z', sobe: -e.su }); } });
    });
    if (fr) out.lajes.push({ x: fr.cx, z: fr.z1 + 1.75, w: 8, d: 3.5, y: 3.55 });
    return out;
  }

  /* ─────────────────────────── DESCRIÇÃO EM TEXTO ─────────────────────────── */
  const NUMS = { um: 1, uma: 1, dois: 2, duas: 2, 'três': 3, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50 };
  const normal = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  function numeros(t) { return t.replace(/\b(vinte|trinta|quarenta|cinquenta) e (um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove)\b/g, (m, a, b) => String(NUMS[a] + NUMS[b])).replace(/\b(um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|quatorze|catorze|quinze|dezesseis|dezessete|dezoito|dezenove|vinte|trinta|quarenta|cinquenta)\b/g, (m) => String(NUMS[m])); }
  /** Texto → configuração de prédio (o que não for dito fica no padrão). Devolve { cfg, entendido: [..] }. */
  function interpretarPredio(texto) {
    const orig = String(texto || ''), t = numeros(normal(orig)), cfg = {}, ent = [];
    let m = /(\d+)\s*(andares|pavimentos|pisos|andar)/.exec(t) || /terreo\s*\+\s*(\d+)/.exec(t); if (m) { cfg.andares = +m[1] + (/terreo\s*\+/.test(m[0]) ? 1 : 0); ent.push(cfg.andares + ' andares'); }
    if (/rampa de skate|half[- ]?pipe|meia[- ]?pista|pista de skate/.test(t)) cfg.forma = 'rampa-skate';
    else if (/duas torres|torres gemeas|torre dupla/.test(t)) cfg.forma = 'duas-torres';
    else if (/\bem l\b|formato de l\b|forma de l\b/.test(t)) cfg.forma = 'L'; else if (/\bem u\b|formato de u\b|forma de u\b/.test(t)) cfg.forma = 'U'; else if (/\bem h\b|formato de h\b|forma de h\b/.test(t)) cfg.forma = 'H'; else if (/\bem t\b|formato de t\b|forma de t\b/.test(t)) cfg.forma = 'T';
    else if (/\bcruz\b|em x\b|formato de x\b|em \+/.test(t)) cfg.forma = 'cruz'; else if (/escalonad|piramid|recuos|degraus/.test(t)) cfg.forma = 'escalonado';
    else if (/duas alas/.test(t)) cfg.forma = /centr/.test(t) ? 'H' : 'U';
    if (cfg.forma) ent.push('forma: ' + FORMAS[cfg.forma]);
    m = /(\d+(?:[.,]\d+)?)\s*(?:m|metros)?\s*(?:x|por|×)\s*(\d+(?:[.,]\d+)?)\s*(?:m|metros)?/.exec(t); if (m && !/quarteir|quadras/.test(t.slice(m.index, m.index + 40))) { cfg.largura = +m[1].replace(',', '.'); cfg.profundidade = +m[2].replace(',', '.'); ent.push(cfg.largura + ' × ' + cfg.profundidade + ' m'); }
    m = /(\d+)\s*elevador/.exec(t); if (m) { cfg.elevadores = +m[1]; ent.push(m[1] + ' elevadores'); } else if (/sem elevador/.test(t)) { cfg.elevadores = 0; ent.push('sem elevador'); } else if (/elevador/.test(t)) ent.push('elevadores');
    m = /(\d+)\s*escadas?/.exec(t); if (m) { cfg.escadas = Math.min(2, +m[1]); ent.push(cfg.escadas + ' escada(s)'); } else if (/escada/.test(t)) { cfg.escadas = 2; ent.push('escadas'); }
    [['banheiros', /banheir|sanitari/, 'banheiros'], ['copas', /\bcopas?\b|cozinha/, 'copas'], ['disjuntores', /disjuntor|quadro eletric|sala eletric|sala de energia/, 'sala de disjuntores'], ['cameras', /camera|cftv|monitoramento|vigilancia/, 'câmeras'], ['heliponto', /heliponto|heliporto|helicoptero/, 'heliponto']].forEach(([k, re, rot]) => { const sem = new RegExp('sem (?:\\w+ ){0,2}(?:' + re.source + ')').test(t); if (sem) { cfg[k] = false; ent.push('sem ' + rot); } else if (re.test(t)) { cfg[k] = true; ent.push(rot); } });
    if (/espelhad/.test(t)) cfg.fachada = 'espelhado'; else if (/vidro verde|verde/.test(t)) cfg.fachada = 'vidro-verde'; else if (/vidro|azul/.test(t)) cfg.fachada = 'vidro-azul'; else if (/concreto/.test(t)) cfg.fachada = 'concreto'; else if (/tijol/.test(t)) cfg.fachada = 'tijolo'; else if (/branc/.test(t)) cfg.fachada = 'branca';
    if (cfg.fachada) ent.push('fachada: ' + FACH[cfg.fachada].rot);
    if (/hotel|hospedagem/.test(t)) cfg.uso = 'hotel'; else if (/residencial|apartament|moradia/.test(t)) cfg.uso = 'residencial'; else if (/escritori|corporativ|comercial|empresarial/.test(t)) cfg.uso = 'escritorios';
    if (cfg.uso) ent.push('uso: ' + USOS[cfg.uso]);
    m = /["“']([^"”']{2,40})["”']/.exec(orig) || /(?:chamad[oa]|nome)\s+([A-ZÁÉÍÓÚÂÊÔÃÕÇ][\wÁÉÍÓÚÂÊÔÃÕÇáéíóúâêôãõç ]{1,30})/.exec(orig); if (m) { cfg.nome = m[1].trim().toUpperCase(); ent.push('nome: ' + cfg.nome); }
    if (cfg.forma === 'rampa-skate') { m = /(\d+)\s*andares?\s*(?:no|na)\s*(?:meio|centro|parte central)/.exec(t); if (m) { cfg.andaresMin = +m[1]; ent.push(m[1] + ' andares no meio'); } }
    return { cfg, entendido: ent };
  }
  /** Texto de cidade → mapa ASCII do gerador de cidade (206ª). */
  function interpretarCidade(texto) {
    const t = numeros(normal(texto)), ent = [];
    let nC = 4, nR = 3, m = /(\d+)\s*(?:x|por|×)\s*(\d+)\s*(?:quarteiroes|quadras|quarteirao)/.exec(t);
    if (m) { nC = +m[1]; nR = +m[2]; } else if ((m = /(\d+)\s*(?:quarteiroes|quadras)/.exec(t))) { const n = +m[1]; nC = Math.ceil(Math.sqrt(n * 1.4)); nR = Math.ceil(n / nC); }
    nC = Math.round(cl(nC, 1, 12)); nR = Math.round(cl(nR, 1, 10)); ent.push(nC + ' × ' + nR + ' quadras');
    const pedidos = [], conta = (re) => { const mm = new RegExp('(\\d+)\\s*(?:' + re.source + ')').exec(t); return mm ? +mm[1] : re.test(t) ? 1 : 0; };
    [['H', /hospita/], ['h', /posto de saude|ubs/], ['B', /bombeir/], ['P', /policia|delegacia|batalhao/], ['G', /posto de (?:gasolina|combustivel)|posto(?! de saude)/], ['E', /esgoto|ete\b/], ['.', /pracas?/], ['*', /bosques?|parques?/], ['M', /morros?|montanha/], ['A', /arranha-?ceus?/], ['T', /torres? comercia/], ['C', /comercio|lojas|escritorios|edificios? comercia/], ['R', /predios? residencia|torres? residencia/], ['b', /blocos/], ['r', /casas|sobrados|residencias/], ['I', /galpo|galpao|logistic/], ['i', /fabrica|industria/], ['S', /servicos urbanos|empresa de servicos/]]
      .forEach(([ch, re]) => { const n = conta(re); for (let i = 0; i < n; i++) pedidos.push(ch); if (n) ent.push(n + '× ' + ((window.CidadeASCII && CidadeASCII.LEG && CidadeASCII.LEG[ch] && CidadeASCII.LEG[ch][2]) || ch)); });
    const total = nC * nR, mix = ['r', 'R', 'C', '.', 'b', 'r', 'F', 'r', '*', 'R'], cel = []; for (let i = 0; i < total; i++) cel.push(pedidos[i] || mix[i % mix.length]);
    const aven = /avenida/.test(t), trem = /trem|metro|trilho|ferrovia|vlt/.test(t), aC = aven ? Math.floor(nC / 2) : -1;
    if (aven) ent.push('avenida'); if (trem) ent.push('trilho com estação');
    const larg = 5, linhaRua = () => { let s = '+'; for (let c = 0; c < nC; c++) s += (c === aC - 0 && false ? '=' : '-').repeat(larg) + (c === aC - 1 ? '+' : '+'); return s; };
    const linhas = [], rR = trem ? Math.floor(nR / 2) : -1;
    for (let r = 0; r <= nR; r++) {
      if (r === rR && trem) { let s = '#'; for (let c = 0; c < nC; c++) s += (c % 2 === 0 ? '~~e~~' : '~~~~~') + '#'; linhas.push(s); } else { let s = '+'; for (let c = 0; c < nC; c++) s += (aven && r === Math.floor(nR / 2) && !trem ? '=' : '-').repeat(larg) + '+'; linhas.push(s); }
      if (r < nR) { let s = '|'; for (let c = 0; c < nC; c++) s += '  ' + cel[r * nC + c] + '  ' + (c === aC - 1 ? '!' : '|'); linhas.push(s); }
    }
    void linhaRua;
    return { texto: linhas.join('\n'), entendido: ent, nC, nR };
  }
  const ehCidade = (t) => /\bcidade\b|\bbairro\b|quarteir|\bquadras\b|\bruas\b/.test(normal(t));
  /** Texto de mapa → lista de itens { tipo, ex, rot } (prédios configuráveis e objetos do catálogo por palavra-chave). */
  function interpretarMapa(texto) {
    const partes = String(texto || '').split(/[,;\n]+|\s+e\s+(?=um|uma|dois|duas|\d)/i).map((s) => s.trim()).filter(Boolean), itens = [], REG = OD.REG || {};
    const primeiro = (re) => Object.keys(REG).find((k) => re.test(k));
    const CAT = [[/predio|edificio|torre(?!\s+d[eo]\s+relogio)|arranha/, null], [/escola/, () => primeiro(/^escola-/)], [/igreja|capela|templo/, () => primeiro(/^igreja-/) || primeiro(/^capela/)], [/cemiterio/, () => primeiro(/^cemiterio-/)], [/torre do relogio|relogio/, () => primeiro(/^torre-relogio-/)], [/teatro/, () => (REG['teatro-municipal'] ? 'teatro-municipal' : primeiro(/^teatro-/))], [/opera/, () => primeiro(/^opera-/)], [/museu/, () => primeiro(/^museu/)], [/biblioteca/, () => primeiro(/^biblioteca/)], [/hospital/, () => 'hospital'], [/posto/, () => 'posto-combustivel'], [/bombeir/, () => 'quartel-bombeiros'], [/policia|delegacia/, () => 'delegacia-policia'], [/estacionamento|vaga/, () => 'vaga-estacionamento'], [/arvore|bosque|praca/, () => primeiro(/^arvore/) || 'arvore-urbana']];
    partes.forEach((p) => {
      const n = normal(p), q = numeros(n), mq = /^(\d+)\s/.exec(q), qtd = mq ? Math.min(20, +mq[1]) : 1;
      for (const [re, fn] of CAT) { if (!re.test(n)) continue; if (!fn) { const r = interpretarPredio(p); itens.push({ tipo: 'predio-configuravel', ex: { predioCfg: r.cfg }, rot: 'prédio (' + (r.entendido.join(', ') || 'padrão') + ')' }); } else { const tipo = fn(); if (tipo) for (let i = 0; i < qtd; i++) itens.push({ tipo, ex: {}, rot: tipo }); } break; }
    });
    return itens;
  }

  /* ─────────────────────────── painel do prédio ─────────────────────────── */
  function painel(obj) {
    const c = cfgDe(obj), R = RT.get(obj.id), PL = plano(c), mont = R ? [...R.andares.keys()].sort((a, b) => a - b) : [];
    const sel = (id, opts, v) => '<select data-pc="' + id + '">' + Object.keys(opts).map((k) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + opts[k] + '</option>').join('') + '</select>';
    const cb = (id, rot, v) => '<label style="display:flex;gap:5px;align-items:center;font-size:12px"><input type="checkbox" data-pc="' + id + '"' + (v ? ' checked' : '') + ' style="width:auto"> ' + rot + '</label>';
    return '<div class="map-panel-section predioConfig"><div class="map-panel-section-title">🏗️ Prédio configurável — ' + esc(c.nome) + ' (' + c.andares + ' andares, ' + PL.B.length + ' bloco' + (PL.B.length > 1 ? 's' : '') + ', ' + PL.nucs.length + ' núcleo' + (PL.nucs.length > 1 ? 's' : '') + ')</div>'
      + '<label class="map-panel-field" title="Descreva o prédio em português e clique em Montar"><span>Descrever o prédio</span><textarea data-pc-texto rows="3" style="width:100%;resize:vertical" placeholder="Ex.: Um prédio de 22 andares, no formato de rampa de skate com duas alas ligadas por uma parte central, com elevadores, copas, banheiros, sala de disjuntores, escadas e câmeras">' + esc(obj.predioTexto || '') + '</textarea></label>'
      + '<button type="button" class="btn sm primary" data-pc-montar style="width:100%">📝 Montar pela descrição</button><div data-pc-ent style="font-size:11px;opacity:.8;margin:3px 0 6px">' + esc((obj.predioEntendido || []).join(' · ')) + '</div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px"><label class="map-panel-field"><span>Nome</span><input data-pc="nome" value="' + esc(c.nome) + '" maxlength="28"></label><label class="map-panel-field"><span>Andares (1–80)</span><input data-pc="andares" type="number" min="1" max="80" value="' + c.andares + '"></label>'
      + '<label class="map-panel-field" style="grid-column:1/3"><span>Forma</span>' + sel('forma', FORMAS, c.forma) + '</label>'
      + '<label class="map-panel-field"><span>Largura total (m)</span><input data-pc="largura" type="number" min="16" max="200" value="' + c.W + '"></label><label class="map-panel-field"><span>Profundidade (m)</span><input data-pc="profundidade" type="number" min="12" max="200" value="' + c.D + '"></label>'
      + '<label class="map-panel-field"><span>Largura das alas (m)</span><input data-pc="ala" type="number" min="10" max="60" value="' + c.ala + '"></label><label class="map-panel-field" title="Rampa de skate: andares na parte mais baixa do meio"><span>Andares no meio (rampa)</span><input data-pc="andaresMin" type="number" min="1" max="80" value="' + c.andaresMin + '"></label>'
      + '<label class="map-panel-field"><span>Elevadores por núcleo</span><input data-pc="elevadores" type="number" min="0" max="8" value="' + c.elevadores + '"></label><label class="map-panel-field"><span>Escadas por núcleo</span><input data-pc="escadas" type="number" min="0" max="2" value="' + c.escadas + '"></label>'
      + '<label class="map-panel-field"><span>Fachada</span>' + sel('fachada', Object.fromEntries(Object.keys(FACH).map((k) => [k, FACH[k].rot])), c.fachada) + '</label><label class="map-panel-field"><span>Uso</span>' + sel('uso', USOS, c.uso) + '</label></div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:2px;margin-top:4px">' + cb('banheiros', 'Banheiros', c.banheiros) + cb('copas', 'Copas', c.copas) + cb('disjuntores', 'Sala de disjuntores', c.disjuntores) + cb('cameras', 'Câmeras (CFTV)', c.cameras) + cb('heliponto', 'Heliponto', c.heliponto) + '</div>'
      + '<button type="button" class="btn sm" data-pc-ok style="width:100%;margin-top:4px">Aplicar</button>'
      + '<div style="font-size:11px;opacity:.8;margin-top:4px">De fora: só o exterior (objeto único). Dentro: andar da câmera completo + vizinhos só com os núcleos' + (mont.length ? ' (montados: ' + mont.map((k) => (k === 0 ? 'T' : k)).join(', ') + ')' : '') + '. E no hall chama o elevador.</div></div>';
  }
  function wire(panel, obj, ctx, salvar) {
    const box = panel.querySelector('.predioConfig'); if (!box) return; const q = (s) => box.querySelector(s);
    const aplicar = (cfgNovo, extra) => { const c = cfgDe(Object.assign({}, obj, { predioCfg: cfgNovo })); salvar(Object.assign({ predioCfg: cfgNovo, largura: c.W, profundidade: c.D, altura: +(c.andares * PE + 4).toFixed(1) }, extra || {})); };
    q('[data-pc-montar]').addEventListener('click', () => { const tx = q('[data-pc-texto]').value, r = interpretarPredio(tx), novo = Object.assign({}, obj.predioCfg || {}, r.cfg); q('[data-pc-ent]').textContent = '✅ Entendido: ' + (r.entendido.join(' · ') || 'nada de novo (padrões mantidos)'); aplicar(novo, { predioTexto: tx, predioEntendido: r.entendido }); });
    q('[data-pc-ok]').addEventListener('click', () => { const novo = Object.assign({}, obj.predioCfg || {}); box.querySelectorAll('[data-pc]').forEach((el) => { const k = el.dataset.pc; novo[k] = el.type === 'checkbox' ? el.checked : el.type === 'number' ? +el.value : el.value; }); aplicar(novo); });
  }

  /* ─────────────────────────── MONTADOR POR DESCRIÇÃO ─────────────────────────── */
  async function depoisDeMudar(map) { try { if (window.DB && DB.saveMap) await DB.saveMap(map); } catch (e) { /* ignora */ } try { if (window.View3D && View3D._engine && View3D._map === map && View3D._engine.setScene) View3D._engine.setScene(map); } catch (e) { /* ignora */ } try { if (window.MapView) MapView._redrawDirty = true; } catch (e) { /* ignora */ } }
  function removerMontados(map, gen) { if (typeof gen === 'string') gen = { id: gen }; const antes = (map.objects || []).length; map.objects = (map.objects || []).filter((o) => o.montadoPor !== gen.id); if (window.CidadeASCII && CidadeASCII.remover) { (map.objects || []).filter((o) => o.tipo === 'gerador-cidade' && o.montadoPor === gen.id).forEach((g2) => { try { CidadeASCII.remover(g2, map, true); } catch (e) { /* ignora */ } }); } return antes - (map.objects || []).length; }
  async function montar(map, gen, texto) {
    const M = window.Mapping; if (!M || !map) return { n: 0, msg: 'Mapa não disponível.' };
    removerMontados(map, gen); const ent = []; let n = 0, x = (+gen.x || 0) + 8;
    if (ehCidade(texto) && window.CidadeASCII) {
      const c = interpretarCidade(texto), G = M.addObject(map, x + 60, +gen.y || 0, 'gerador-cidade', { montadoPor: gen.id, geradoPor: gen.id, cidade: { texto: c.texto } }); ent.push.apply(ent, c.entendido);
      try { const A = CidadeASCII.analisar(c.texto, 80), pl = CidadeASCII.planejar(A, G.x, G.y - (CidadeASCII.centroSul ? CidadeASCII.centroSul(A) : 0), {}); pl.objetos.forEach((o) => { o.ex = Object.assign({}, o.ex || {}, { montadoPor: gen.id }); }); n += await CidadeASCII.aplicar(G, map, pl.objetos); (map.objects || []).forEach((o) => { if (o.geradoPor === G.id) o.montadoPor = gen.id; }); x += pl.largura + 20; } catch (e) { console.warn('[Montador] cidade:', e); }
      gen.montadorTexto = texto; gen.montadorEntendido = ent; await depoisDeMudar(map); return { n: n + 1, msg: 'Cidade: ' + ent.join(' · ') };
    }
    let itens = interpretarMapa(texto); if (!itens.length) { const r = interpretarPredio(texto); itens = [{ tipo: 'predio-configuravel', ex: { predioCfg: r.cfg }, rot: 'prédio (' + r.entendido.join(', ') + ')' }]; }
    itens.forEach((it) => { const W = it.tipo === 'predio-configuravel' ? cfgDe({ predioCfg: it.ex.predioCfg }).W : Math.max(6, +(OD.REG[it.tipo] && OD.REG[it.tipo].modelos && Object.values(OD.REG[it.tipo].modelos)[0].w) || 8); const ex = Object.assign({ montadoPor: gen.id, _naoEmpilhar: true }, it.ex); if (it.tipo === 'predio-configuravel') { const c = cfgDe({ predioCfg: it.ex.predioCfg }); Object.assign(ex, { largura: c.W, profundidade: c.D, altura: +(c.andares * PE + 4).toFixed(1), predioTexto: texto }); } try { M.addObject(map, x + W / 2, (+gen.y || 0) - (it.tipo === 'predio-configuravel' ? cfgDe({ predioCfg: it.ex.predioCfg }).D / 2 + 4 : 4), it.tipo, ex); n++; ent.push(it.rot); } catch (e) { console.warn('[Montador]', it.tipo, e); } x += W + 10; });
    gen.montadorTexto = texto; gen.montadorEntendido = ent; await depoisDeMudar(map); return { n, msg: ent.join(' · ') };
  }
  function painelMontador(obj) {
    return '<div class="map-panel-section montarDescricao"><div class="map-panel-section-title">📝 Montar por descrição</div><textarea data-mt-texto rows="5" style="width:100%;resize:vertical" placeholder="Prédio: &quot;Um prédio de 22 andares no formato de rampa de skate, com elevadores, copas, banheiros, sala de disjuntores, escadas e câmeras&quot;\nCidade: &quot;Uma cidade de 4 x 3 quarteirões com hospital, escola, 2 praças, avenida e trem&quot;\nMapa: &quot;um prédio de 10 andares em L, uma escola, uma igreja e um posto&quot;">' + esc(obj.montadorTexto || '') + '</textarea>'
      + '<div style="display:flex;gap:4px;margin-top:4px"><button type="button" class="btn sm primary" data-mt-montar style="flex:1">Montar</button><button type="button" class="btn sm" data-mt-remover>Remover o que foi montado</button></div><label style="display:flex;gap:6px;align-items:center;font-size:12px;margin-top:4px" title="Mostra a construção como um filme em capítulos e takes (estrutura, paredes, portas e janelas, prédios, objetos, setores), com avançar, voltar, parar, recomeçar, sair e câmera fixa/personagem. A construção é real: ao sair, tudo fica no mapa."><input type="checkbox" data-mt-filme style="width:auto"> 🎬 Ver a construção como filme</label><div data-mt-st style="font-size:11px;opacity:.85;margin-top:4px;white-space:pre-wrap">' + esc((obj.montadorEntendido || []).join(' · ')) + '</div></div>';
  }
  function wireMontador(panel, obj, ctx) {
    const box = panel.querySelector('.montarDescricao'); if (!box) return; const map = (ctx && (ctx._map || ctx.map)) || mapa(), vivo = () => (map && (map.objects || []).find((o) => o.id === obj.id)) || obj, st = box.querySelector('[data-mt-st]');
    box.querySelector('[data-mt-montar]').addEventListener('click', () => executarMontador(map, vivo(), box));
    box.querySelector('[data-mt-remover]').addEventListener('click', async () => { const n = removerMontados(map, vivo()); await depoisDeMudar(map); st.textContent = '🗑️ ' + n + ' objeto(s) removido(s).'; });
  }
  /** monta pelo texto da caixa (painel do totem ou janela da ferramenta) — com o filme da construção, se marcado */
  async function executarMontador(map, gen, box) {
    const st = box.querySelector('[data-mt-st]');
    {
      st.textContent = '⏳ Montando…'; const filme = !!(box.querySelector('[data-mt-filme]') || {}).checked && window.FilmeConstrucao;
      const LS = ['walls', 'portas', 'janelas', 'objects'], antes = {}; LS.forEach((l) => { antes[l] = new Set((map[l] || []).map((e) => e.id)); });
      const r = await montar(map, gen, box.querySelector('[data-mt-texto]').value); st.textContent = '✅ ' + r.n + ' item(ns) — ' + r.msg; toast('📝 Montado: ' + r.n + ' item(ns)');
      if (filme) {   /* [246ª] a construção (já feita no mapa) vira um filme: o player tira as peças novas e as devolve take a take */
        const novas = []; LS.forEach((l) => (map[l] || []).forEach((e) => { if (!antes[l].has(e.id) && e.tipo !== 'montador-descricao') novas.push({ lista: l, e }); }));
        try {
          if (!(window.View3D && View3D._engine && View3D._map && View3D._map.id === map.id) && window.App && App.openView3D) { await DB.saveMap(map, { immediate: true }); await App.openView3D(map.id); for (let i = 0; i < 100 && !(View3D._engine && View3D._engine._ready && View3D._map && View3D._map.id === map.id); i++) await new Promise((res) => setTimeout(res, 100)); }
          const vm = View3D._map, ids = new Set(novas.map((x) => x.e.id)), vivas = []; LS.forEach((l) => (vm[l] || []).forEach((e) => { if (ids.has(e.id)) vivas.push({ lista: l, e }); }));
          await FilmeConstrucao.filmarEntidades(vivas, { titulo: 'Construção por descrição' });
        } catch (e) { console.warn('[Montador] filme', e); }
      }
    }
  }
  /* [320ª] "Este objeto (em Objetos › 🏙️ Objetos da cidade › 'Montar por descrição (prédios, cidades e mapas)') deve ficar na janela 'Ferramentas'."
     — ferramenta "📝 Montar" na janela Ferramentas do 2D: abre a mesma caixa de texto numa janela; ao montar, o totem do montador é criado no
     centro da vista 2D (ou reaproveitado: o último criado por esta ferramenta) e tudo é montado ao lado dele, como pelo painel do objeto.
     "Remover o que foi montado" desfaz o que este totem montou. O objeto continua também no catálogo. */
  let JAN320 = null;
  function abrirJanelaMontador() {
    const MV = window.MapView, map = MV && MV._map; if (!map) { toast('Abra um mapa no 2D primeiro.', 'warn'); return; }
    if (JAN320) { JAN320.remove(); JAN320 = null; }
    const totem = () => (map.objects || []).find((o) => o.tipo === 'montador-descricao' && o.id === map.montadorFerramenta320) || null;
    const t0 = totem() || { montadorTexto: '', montadorEntendido: [] };
    const el = document.createElement('div'); el.className = 'map2d-props-panel montador320';
    el.style.cssText = 'position:fixed;top:80px;left:calc(50% - 210px);width:420px;max-width:94vw;max-height:80vh;overflow:auto;z-index:99980;';
    el.innerHTML = '<div class="map-panel-head"><b>📝 Montar por descrição (prédios, cidades e mapas)</b><button type="button" class="icon-btn sm" data-x title="Fechar">✕</button></div>'
      + painelMontador(t0) + '<div style="font-size:11px;opacity:.75;margin-top:6px">O que for montado nasce ao lado de um totem "Montar por descrição" no centro da vista 2D (ele guarda o texto e o "Remover o que foi montado"; dá para movê-lo ou apagá-lo depois). O mesmo objeto está em Objetos › 🏙️ Objetos da cidade.</div>';
    document.body.appendChild(el); JAN320 = el;
    ['pointerdown', 'keydown', 'wheel', 'dblclick'].forEach((ev) => el.addEventListener(ev, (e) => e.stopPropagation()));
    el.querySelector('[data-x]').onclick = () => { el.remove(); if (JAN320 === el) JAN320 = null; };
    try { if (window.JanelaArrastavel) JanelaArrastavel.ligar(el, el.querySelector('.map-panel-head')); } catch (e) { /* ignora */ }
    const box = el.querySelector('.montarDescricao');
    const garantirTotem = () => {
      let g = totem(); if (g) return g;
      const R = MV._renderer, cx = R && R.view ? +R.view.cx || 0 : 0, cy = R && R.view ? +R.view.cy || 0 : 0;
      g = window.Mapping.addObject(map, cx, cy, 'montador-descricao', { layerId: MV._activeLayerId || undefined, nome: 'Montar por descrição' });
      map.montadorFerramenta320 = g.id; return g;
    };
    box.querySelector('[data-mt-montar]').addEventListener('click', async () => { const g = garantirTotem(); await executarMontador(map, g, box); try { MV._renderer && MV._renderer.setMapData && MV._renderer.setMapData(map); MV._redrawDirty = true; } catch (e) { /* ignora */ } });
    box.querySelector('[data-mt-remover]').addEventListener('click', async () => { const g = totem(); const st = box.querySelector('[data-mt-st]'); if (!g) { st.textContent = 'Nada montado por esta janela ainda.'; return; } const n = removerMontados(map, g); await depoisDeMudar(map); st.textContent = '🗑️ ' + n + ' objeto(s) removido(s).'; });
    setTimeout(() => { const ta = box.querySelector('[data-mt-texto]'); if (ta) { ta.focus(); ta.addEventListener('keydown', (e) => e.stopPropagation()); } }, 30);
  }
  (function ferramenta320() {
    const MV = window.MapView; if (!MV || !Array.isArray(MV.PTOOLS) || typeof MV._setPTool !== 'function') { setTimeout(ferramenta320, 600); return; }
    if (!MV.PTOOLS.some((t) => t.id === 'montar-descricao')) MV.PTOOLS.push({ id: 'montar-descricao', icon: '📝', label: 'Montar', title: 'Montar por descrição: escreva um prédio ("um prédio de 22 andares em L…"), uma cidade ("uma cidade de 4 x 3 quarteirões com hospital…") ou uma lista de coisas, e o mapa é montado' });
    if (!MV._montador320) { MV._montador320 = true; const s0 = MV._setPTool; MV._setPTool = function (tool) { if (tool === 'montar-descricao') { abrirJanelaMontador(); return; } return s0.apply(this, arguments); }; }
  })();
  function totemMontador(P, c) { const { K } = c; P.caixa(0.9, 1.3, 0.5, 0, 0.65, 0, K.pintado(0x334155)); P.caixa(0.75, 0.5, 0.04, 0, 1.0, 0.26, K.textura('montarDescricao_tela', (g, w, h) => { g.fillStyle = '#0f172a'; g.fillRect(0, 0, w, h); g.fillStyle = '#22d3ee'; g.font = 'bold 22px monospace'; g.fillText('> montar_', 12, 40); g.fillStyle = '#94a3b8'; g.font = '14px monospace'; g.fillText('prédios · cidades · mapas', 12, 70); }, 256, 96, { emissive: 0x223344 })); }

  /* ─────────────────────────── registro ─────────────────────────── */
  if (window.InfraTipos && InfraTipos.registrar) { InfraTipos.registrar('predio-configuravel', { rotulo: 'Prédio configurável (painel ou descrição)', categoria: 'cidade', especial: true, perfil: { w: 40, d: 26, h: 47, y0: 0, color: 0x1e3a5f }, icone: '<path d="M4 22V8l6-4v18M10 22V10h10v12"/><path d="M13 13h4M13 16h4M13 19h4"/>', build: () => true }); InfraTipos.registrar('montador-descricao', { rotulo: 'Montar por descrição (prédios, cidades, mapas)', categoria: 'cidade', especial: true, perfil: { w: 0.9, d: 0.5, h: 1.3, y0: 0, color: 0x334155 }, icone: '<rect x="4" y="4" width="16" height="12" rx="1"/><path d="M7 9l2 2-2 2M11 13h5M8 20h8"/>', build: () => true }); }
  if (window.ObjCategorias && ObjCategorias.definir) { ObjCategorias.definir('predio-configuravel', 'cidade'); ObjCategorias.definir('montador-descricao', 'formas'); }   /* [322ª] "No mapa 2D, na janela 'Ferramentas', o 'Montar por descrição' deve continuar também em 'Objetos', não só ali." — volta para a lista de Objetos (categoria Formas e Anotações / Ferramentas) e continua como 📝 Montar nas Ferramentas */   /* [320ª] "Este objeto (...) deve ficar na janela 'Ferramentas'": sai da lista de Objetos (categoria que nenhuma aba mostra); abre pelo 📝 Montar das Ferramentas do 2D */
  OD.registrar('predio-configuravel', { rotulo: 'Prédio configurável (painel ou descrição em texto)', padrao: 'padrao', naoApoio: true, semEmpilhar: true, painelExtra: painel, wireExtra: wire, modelos: { padrao: { rotulo: 'Prédio configurável — forma, andares, núcleos e recursos pelo painel ou por descrição', w: 40, d: 26, h: 47, build: construir, depois, colisores: () => [] } } });
  OD.registrar('montador-descricao', { rotulo: 'Montar por descrição (prédios, cidades e mapas)', padrao: 'totem', naoApoio: true, painelExtra: painelMontador, wireExtra: wireMontador, modelos: { totem: { rotulo: 'Terminal do montador — escreva o que quer montar', w: 0.9, d: 0.5, h: 1.3, build: totemMontador } } });
  if (window.Estruturas) Estruturas.registrar('predio-configuravel', estruturas);
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro);
  function registrarE() { const I = window.Interacao; if (!I || !I.resolver || registrarE.feito) return; registrarE.feito = true; const r0 = I.resolver; I.resolver = function (view) { const r = r0.call(this, view); if (r) return r; for (const R of RT.values()) { const rel = R.rel; if (!rel || R.viagem) continue; if (noHall(R, rel)) return { id: 'predioConfig-elevador', m: null, rotulo: 'chamar o elevador', executar: () => hud(R, relativo(R, view)) }; } return null; }; }
  registrarE(); document.addEventListener('DOMContentLoaded', registrarE); setTimeout(registrarE, 1800);
  const docs = { r: 'Prédio montado pelo que você descreve (painel ou texto): formas retângulo, L, U, H, T, cruz, duas torres, escalonado e rampa de skate (duas alas ligadas por uma parte central em curva); núcleos com elevadores, escadas, banheiros, copa, sala de disjuntores e câmeras.', u: 'Painel: escreva a descrição e clique "Montar pela descrição", ou ajuste os campos e "Aplicar". O objeto "Montar por descrição" monta também cidades ("cidade de 4 x 3 quarteirões com hospital e trem") e mapas ("um prédio de 10 andares, uma escola e uma igreja").', m: 'Pé-direito 3,6 m; núcleo com hall de 2,4 m; escada em U com 20 espelhos de 18 cm. Pesquisa: assets/pesquisas/pesquisa-239-*.md.' };
  if (window.ODCivico && ODCivico.docs) { ODCivico.docs('predio-configuravel', docs); ODCivico.docs('montador-descricao', { r: 'Terminal que monta prédios, cidades e mapas a partir de uma descrição em português.', u: docs.u, m: docs.m }); }
  window.PredioConfiguravel = { abrirJanelaMontador, executarMontador, cfgDe, blocos, plano, nucleo, fachadas, alturaRampa, interpretarPredio, interpretarCidade, interpretarMapa, ehCidade, montar, removerMontados, estruturas, RT, chamar: (id, k) => { const R = RT.get(id); return R ? chamar(R, k) : false; }, relativo: (id) => { const R = RT.get(id); return R && R.rel; }, FORMAS, PE };
})();
