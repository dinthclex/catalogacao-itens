/* =====================================================================================================================
 * js/objetos/od-xadrez.js — [314ª rodada, 31/10/2026] TABULEIRO DE XADREZ FUNCIONAL (peças, regras e partida)
 *
 * Pedido verbatim: "tábua de xadrez funcional com peças funcionais e sistemática de jogo;"
 *
 * Pesquisa (assets/pesquisas/cinematografo-lumiere-xadrez-radio-grua-veiculos.md): Leis do Xadrez da FIDE (movimentos, roque, en passant,
 *  promoção, xeque-mate, afogamento, empate por material insuficiente, regra dos 50 lances, tríplice repetição) e as Diretrizes da FIDE para
 *  o material: casa de 5 a 6 cm; rei de 8,5 a 10,5 cm de altura com base de 40–50 % da altura; peças estilo Staunton.
 * MODELOS: tabuleiro de torneio (casa 5,5 cm, rei 9,5 cm), dobrável de madeira (casa 4,5 cm), magnético de viagem (casa 2,6 cm) e a mesa de
 *  praça com tabuleiro embutido (casa 5 cm).
 * FUNCIONAL: as peças 3D ficam onde a partida está (obj.xadrez = { fen, lances: [SAN], pos: [fen…] }). E no tabuleiro abre a partida: clique
 *  na peça e na casa (lances legais marcados), promoção com escolha, desfazer, nova partida, girar o tabuleiro, contra outra pessoa ou contra o
 *  computador (procura 2 lances à frente com valor das peças). Detecta xeque, xeque-mate, afogamento, material insuficiente, 50 lances e
 *  tríplice repetição. O mesmo motor responde no painel de propriedades ("♟️ Jogar").
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const OD = window.ObjDet, CC = window.CatalogoCasa;
  const INICIAL = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const toast = (t, ty) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { type: ty || 'ok', duration: 2600 }); } catch (e) { /* ignora */ } };

  /* ═════════ MOTOR DE REGRAS ═════════ */
  /** estado: { b: [64] (a8 = 0 … h1 = 63; 'P','n'… ou null), v: 'w'|'b', c: 'KQkq', ep: índice|-1, hm, fm } */
  function lerFen(fen) {
    const [pos, v, c, ep, hm, fm] = String(fen || INICIAL).split(' '), b = [];
    pos.split('/').forEach((l) => { for (const ch of l) { if (/\d/.test(ch)) for (let i = 0; i < +ch; i++) b.push(null); else b.push(ch); } });
    return { b, v: v || 'w', c: c && c !== '-' ? c : '', ep: ep && ep !== '-' ? casa(ep) : -1, hm: +hm || 0, fm: +fm || 1 };
  }
  function fenDe(s) {
    let p = ''; for (let r = 0; r < 8; r++) { let n = 0; for (let f = 0; f < 8; f++) { const x = s.b[r * 8 + f]; if (!x) n++; else { if (n) { p += n; n = 0; } p += x; } } if (n) p += n; if (r < 7) p += '/'; }
    return p + ' ' + s.v + ' ' + (s.c || '-') + ' ' + (s.ep >= 0 ? nome(s.ep) : '-') + ' ' + s.hm + ' ' + s.fm;
  }
  const casa = (n) => (8 - +n[1]) * 8 + 'abcdefgh'.indexOf(n[0]);
  const nome = (i) => 'abcdefgh'[i % 8] + (8 - Math.floor(i / 8));
  const branca = (p) => p && p === p.toUpperCase();
  const cor = (p) => (p ? (branca(p) ? 'w' : 'b') : null);
  const DIR = { n: [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]], b: [[-1, -1], [-1, 1], [1, -1], [1, 1]], r: [[-1, 0], [1, 0], [0, -1], [0, 1]], k: [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]] };
  DIR.q = DIR.b.concat(DIR.r);
  /** a casa i é atacada pelo lado `por`? */
  function atacada(s, i, por) {
    const r = Math.floor(i / 8), f = i % 8, em = (rr, ff) => (rr >= 0 && rr < 8 && ff >= 0 && ff < 8 ? s.b[rr * 8 + ff] : undefined);
    const dp = por === 'w' ? 1 : -1; for (const df of [-1, 1]) { const p = em(r + dp, f + df); if (p && cor(p) === por && p.toLowerCase() === 'p') return true; }
    for (const [dr, df] of DIR.n) { const p = em(r + dr, f + df); if (p && cor(p) === por && p.toLowerCase() === 'n') return true; }
    for (const [dr, df] of DIR.k) { const p = em(r + dr, f + df); if (p && cor(p) === por && p.toLowerCase() === 'k') return true; }
    for (const [dr, df] of DIR.q) { for (let k = 1; k < 8; k++) { const p = em(r + dr * k, f + df * k); if (p === undefined) break; if (!p) continue; if (cor(p) === por) { const t = p.toLowerCase(), diag = dr && df; if (t === 'q' || (diag && t === 'b') || (!diag && t === 'r')) return true; } break; } }
    return false;
  }
  const reiDe = (s, v) => s.b.indexOf(v === 'w' ? 'K' : 'k');
  const emXeque = (s, v) => atacada(s, reiDe(s, v), v === 'w' ? 'b' : 'w');
  /** lances pseudolegais { de, para, prom, roque, ep } */
  function pseudo(s) {
    const out = [], v = s.v, ad = v === 'w' ? 'b' : 'w';
    for (let i = 0; i < 64; i++) {
      const p = s.b[i]; if (!p || cor(p) !== v) continue; const t = p.toLowerCase(), r = Math.floor(i / 8), f = i % 8;
      const add = (j, ex) => out.push(Object.assign({ de: i, para: j }, ex || {}));
      if (t === 'p') {
        const d = v === 'w' ? -1 : 1, r1 = r + d, ult = v === 'w' ? 0 : 7, ini = v === 'w' ? 6 : 1;
        const promo = (j) => { if (Math.floor(j / 8) === ult) ['q', 'r', 'b', 'n'].forEach((q) => add(j, { prom: q })); else add(j); };
        if (r1 >= 0 && r1 < 8 && !s.b[r1 * 8 + f]) { promo(r1 * 8 + f); if (r === ini && !s.b[(r + 2 * d) * 8 + f]) add((r + 2 * d) * 8 + f, { duplo: true }); }
        for (const df of [-1, 1]) { const ff = f + df; if (ff < 0 || ff > 7 || r1 < 0 || r1 > 7) continue; const j = r1 * 8 + ff; if (s.b[j] && cor(s.b[j]) === ad) promo(j); else if (j === s.ep) add(j, { ep: true }); }
        continue;
      }
      const lista = DIR[t], desliza = t === 'b' || t === 'r' || t === 'q';
      for (const [dr, df] of lista) { for (let k = 1; k < 8; k++) { const rr = r + dr * k, ff = f + df * k; if (rr < 0 || rr > 7 || ff < 0 || ff > 7) break; const j = rr * 8 + ff, q = s.b[j]; if (q && cor(q) === v) break; add(j); if (q || !desliza) break; } }
      if (t === 'k') {   /* roque */
        const base = v === 'w' ? 60 : 4, K = v === 'w' ? 'K' : 'k', Q = v === 'w' ? 'Q' : 'q';
        if (i === base && !atacada(s, base, ad)) {
          if (s.c.includes(K) && !s.b[base + 1] && !s.b[base + 2] && s.b[base + 3] && s.b[base + 3].toLowerCase() === 'r' && !atacada(s, base + 1, ad) && !atacada(s, base + 2, ad)) add(base + 2, { roque: 'k' });
          if (s.c.includes(Q) && !s.b[base - 1] && !s.b[base - 2] && !s.b[base - 3] && s.b[base - 4] && s.b[base - 4].toLowerCase() === 'r' && !atacada(s, base - 1, ad) && !atacada(s, base - 2, ad)) add(base - 2, { roque: 'q' });
        }
      }
    }
    return out;
  }
  function aplicar(s, m) {
    const n = { b: s.b.slice(), v: s.v === 'w' ? 'b' : 'w', c: s.c, ep: -1, hm: s.hm + 1, fm: s.fm + (s.v === 'b' ? 1 : 0) };
    const p = n.b[m.de], cap = n.b[m.para];
    n.b[m.para] = m.prom ? (s.v === 'w' ? m.prom.toUpperCase() : m.prom) : p; n.b[m.de] = null;
    if (m.ep) n.b[m.para + (s.v === 'w' ? 8 : -8)] = null;
    if (m.roque === 'k') { n.b[m.para - 1] = n.b[m.para + 1]; n.b[m.para + 1] = null; }
    if (m.roque === 'q') { n.b[m.para + 1] = n.b[m.para - 2]; n.b[m.para - 2] = null; }
    if (m.duplo) n.ep = (m.de + m.para) / 2;
    if (p.toLowerCase() === 'p' || cap || m.ep) n.hm = 0;
    const tira = (ch) => { n.c = n.c.replace(ch, ''); };
    if (p === 'K') { tira('K'); tira('Q'); } if (p === 'k') { tira('k'); tira('q'); }
    [[63, 'K'], [56, 'Q'], [7, 'k'], [0, 'q']].forEach(([i, ch]) => { if (m.de === i || m.para === i) tira(ch); });
    return n;
  }
  const legais = (s) => pseudo(s).filter((m) => !emXeque(aplicar(s, m), s.v));
  const PT = { K: 'R', Q: 'D', R: 'T', B: 'B', N: 'C', P: '' };
  /** notação algébrica (SAN, com as letras em português) */
  function san(s, m) {
    if (m.roque) return m.roque === 'k' ? 'O-O' : 'O-O-O';
    const p = s.b[m.de], t = PT[p.toUpperCase()], cap = !!s.b[m.para] || m.ep;   /* notação em português: R rei, D dama, T torre, B bispo, C cavalo */
    let x = '';
    if (t === '') x = (cap ? nome(m.de)[0] + 'x' : '') + nome(m.para) + (m.prom ? '=' + PT[m.prom.toUpperCase()] : '');
    else {
      const out = legais(s).filter((o) => o.para === m.para && o.de !== m.de && s.b[o.de] === p); let d = '';
      if (out.length) { const mesmaCol = out.some((o) => o.de % 8 === m.de % 8), mesmaLin = out.some((o) => Math.floor(o.de / 8) === Math.floor(m.de / 8)); d = !mesmaCol ? nome(m.de)[0] : !mesmaLin ? nome(m.de)[1] : nome(m.de); }
      x = t + d + (cap ? 'x' : '') + nome(m.para);
    }
    const n = aplicar(s, m), xq = emXeque(n, n.v); if (xq) x += legais(n).length ? '+' : '#';
    return x;
  }
  /** situação: { fim, texto } */
  function situacao(s, pos) {
    const L = legais(s), xq = emXeque(s, s.v), quem = s.v === 'w' ? 'Brancas' : 'Pretas', outro = s.v === 'w' ? 'Pretas' : 'Brancas';
    if (!L.length) return xq ? { fim: true, texto: '♚ Xeque-mate! ' + outro + ' vencem.' } : { fim: true, texto: '🤝 Afogamento (rei sem lance e fora de xeque): empate.' };
    const pc = s.b.filter((p) => p && p.toLowerCase() !== 'k').map((p) => p.toLowerCase());
    if (!pc.length || (pc.length === 1 && (pc[0] === 'b' || pc[0] === 'n'))) return { fim: true, texto: '🤝 Material insuficiente para dar mate: empate.' };
    if (s.hm >= 100) return { fim: true, texto: '🤝 50 lances sem captura nem movimento de peão: empate.' };
    if (pos && pos.length) { const k = fenDe(s).split(' ').slice(0, 4).join(' '); if (pos.filter((f) => f.split(' ').slice(0, 4).join(' ') === k).length >= 3) return { fim: true, texto: '🤝 Tríplice repetição da posição: empate.' }; }
    return { fim: false, texto: (xq ? '⚠️ Xeque! ' : '') + 'Vez das ' + quem + '.' };
  }
  /* computador: minimax de 2 lances (+ capturas de valor) com valores das peças e um pouco de centro */
  const VAL = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
  function avaliar(s) { let v = 0; for (let i = 0; i < 64; i++) { const p = s.b[i]; if (!p) continue; const t = p.toLowerCase(), r = Math.floor(i / 8), f = i % 8, centro = (t === 'n' || t === 'p' || t === 'b') ? (3.5 - Math.abs(3.5 - f)) * 4 + (3.5 - Math.abs(3.5 - r)) * 4 : 0, av = t === 'p' ? (branca(p) ? 6 - r : r - 1) * 6 : 0; v += (branca(p) ? 1 : -1) * (VAL[t] + centro + av); } return v; }
  function busca(s, prof, a, b) {
    const L = legais(s); if (!L.length) return emXeque(s, s.v) ? (s.v === 'w' ? -100000 - prof : 100000 + prof) : 0;
    if (prof === 0) return avaliar(s);
    L.sort((x, y) => (s.b[y.para] ? VAL[s.b[y.para].toLowerCase()] : 0) - (s.b[x.para] ? VAL[s.b[x.para].toLowerCase()] : 0));
    if (s.v === 'w') { let m = -Infinity; for (const mv of L) { m = Math.max(m, busca(aplicar(s, mv), prof - 1, a, b)); a = Math.max(a, m); if (a >= b) break; } return m; }
    let m = Infinity; for (const mv of L) { m = Math.min(m, busca(aplicar(s, mv), prof - 1, a, b)); b = Math.min(b, m); if (a >= b) break; } return m;
  }
  function melhor(s, prof) {
    const L = legais(s); if (!L.length) return null; let best = [], bv = s.v === 'w' ? -Infinity : Infinity;
    L.forEach((m) => { const v = busca(aplicar(s, m), (prof || 3) - 1, -Infinity, Infinity) + (Math.random() - 0.5) * 8; if (s.v === 'w' ? v > bv : v < bv) { bv = v; best = [m]; } });
    return best[0];
  }

  /* ═════════ PEÇAS 3D (Staunton) ═════════ */
  /** perfis de torno [[r, y]] para altura 1 (o rei); o resto em proporção */
  const PERFIL = {
    p: { h: 0.52, p: [[0.001, 0], [0.42, 0], [0.42, 0.08], [0.3, 0.14], [0.2, 0.3], [0.13, 0.62], [0.24, 0.66], [0.13, 0.7], [0.001, 0.7]], topo: 'bola' },
    r: { h: 0.6, p: [[0.001, 0], [0.45, 0], [0.45, 0.1], [0.32, 0.16], [0.26, 0.7], [0.36, 0.76], [0.36, 1.0], [0.001, 1.0]], topo: 'ameias' },
    n: { h: 0.68, p: [[0.001, 0], [0.45, 0], [0.45, 0.1], [0.32, 0.16], [0.3, 0.3], [0.001, 0.3]], topo: 'cavalo' },
    b: { h: 0.76, p: [[0.001, 0], [0.43, 0], [0.43, 0.08], [0.3, 0.14], [0.17, 0.5], [0.3, 0.55], [0.17, 0.6], [0.22, 0.72], [0.18, 0.86], [0.06, 0.94], [0.001, 0.95]], topo: 'bola' },
    q: { h: 0.9, p: [[0.001, 0], [0.46, 0], [0.46, 0.08], [0.32, 0.14], [0.17, 0.62], [0.32, 0.67], [0.18, 0.72], [0.28, 0.9], [0.18, 0.92], [0.001, 0.92]], topo: 'coroa' },
    k: { h: 1.0, p: [[0.001, 0], [0.46, 0], [0.46, 0.08], [0.32, 0.14], [0.18, 0.6], [0.32, 0.65], [0.18, 0.7], [0.26, 0.86], [0.18, 0.88], [0.001, 0.88]], topo: 'cruz' },
  };
  function peca(P, K, t, x, z, y0, H, mat, branca_) {
    const pf = PERFIL[t], h = H * pf.h, k = h / Math.max(...pf.p.map((q) => q[1]));
    P.torno(pf.p.map(([r, y]) => [r * H * 0.42, y * k]), x, y0, z, mat, { seg: 20 });
    const top = y0 + pf.p[pf.p.length - 1][1] * k;
    if (pf.topo === 'bola') P.esfera(H * 0.07, x, top + H * 0.04, z, mat, { seg: 12, segV: 8 });
    else if (pf.topo === 'ameias') for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; P.caixa(H * 0.06, H * 0.07, H * 0.06, x + Math.cos(a) * H * 0.13, top + H * 0.03, z + Math.sin(a) * H * 0.13, mat, { semArred: true }); }
    else if (pf.topo === 'coroa') { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; P.esfera(H * 0.025, x + Math.cos(a) * H * 0.1, top + H * 0.02, z + Math.sin(a) * H * 0.1, mat, { seg: 8, segV: 6 }); } P.esfera(H * 0.045, x, top + H * 0.05, z, mat, { seg: 10, segV: 8 }); }
    else if (pf.topo === 'cruz') { P.caixa(H * 0.04, H * 0.14, H * 0.04, x, top + H * 0.07, z, mat, { semArred: true }); P.caixa(H * 0.11, H * 0.04, H * 0.04, x, top + H * 0.1, z, mat, { semArred: true }); }
    else if (pf.topo === 'cavalo') {   /* cabeça do cavalo: pescoço inclinado + focinho, virada para o adversário */
      const s = branca_ ? -1 : 1;
      P.caixa(H * 0.22, H * 0.42, H * 0.28, x, top + H * 0.18, z + s * H * 0.02, mat, { rx: s * 0.25, r: H * 0.04 });
      P.caixa(H * 0.18, H * 0.14, H * 0.3, x, top + H * 0.32, z + s * H * 0.14, mat, { rx: s * -0.35, r: H * 0.04 });
      [-1, 1].forEach((e) => P.caixa(H * 0.04, H * 0.08, H * 0.04, x + e * H * 0.06, top + H * 0.42, z - s * H * 0.04, mat, { semArred: true }));   /* orelhas */
    }
  }
  function tabuleiro(P, c, s) {
    const { K, obj } = c, q = s.casa, N = q * 8, borda = s.borda, e = s.esp, y0 = s.y0 || 0;
    const clara = s.clara ? K.madeira(0xe8c896) : K.plastico(0xf1ead8, 0.5), escura = s.clara ? K.madeira(0x7a4b26) : K.plastico(0x3f6d4e, 0.5);
    if (s.mesa) { const conc = K.plastico(0x9ca3af, 0.92); P.cil(0.08, 0.12, 0.72, 0, 0.36, 0, conc, { seg: 16 }); P.caixa(0.75, 0.06, 0.75, 0, 0.75, 0, conc, { r: 0.01 }); [[1, 0], [-1, 0]].forEach(([a]) => { P.cil(0.16, 0.18, 0.45, a * 0.7, 0.225, 0, conc, { seg: 14 }); }); }
    P.caixa(N + borda * 2, e, N + borda * 2, 0, y0 + e / 2, 0, s.clara ? K.madeira(0x5a3418) : K.plastico(0x1f2937, 0.5), { r: Math.min(0.006, borda / 2) });
    for (let i = 0; i < 64; i++) { const r = Math.floor(i / 8), f = i % 8, x = (f - 3.5) * q, z = (r - 3.5) * q; P.caixa(q, 0.001, q, x, y0 + e + 0.0005, z, (r + f) % 2 ? escura : clara, { semArred: true }); }
    /* coordenadas na borda */
    if (borda > 0.012) P.caixa(N + borda * 2 - 0.002, 0.0006, N + borda * 2 - 0.002, 0, y0 + e + 0.0001, 0, K.textura('xadrezBorda', (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#f3e7cf'; g.font = 'bold ' + Math.round(w * 0.028) + 'px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; const m = w * borda / (N + borda * 2) / 2; for (let i = 0; i < 8; i++) { const p = m * 2 + (i + 0.5) * (w - m * 4) / 8; g.fillText('abcdefgh'[i], p, h - m); g.fillText(String(8 - i), m, p); } }, 512, 512, { transparent: true }), { semArred: true });
    /* peças da partida */
    const st = lerFen((obj && obj.xadrez && obj.xadrez.fen) || INICIAL), mb = K.plastico(0xf5efe0, 0.35), mp = K.plastico(0x1c1917, 0.3), H = s.rei, yb = y0 + e + 0.001;
    for (let i = 0; i < 64; i++) { const p = st.b[i]; if (!p) continue; const r = Math.floor(i / 8), f = i % 8; peca(P, K, p.toLowerCase(), (f - 3.5) * q, (r - 3.5) * q, yb, H, branca(p) ? mb : mp, branca(p)); }
    if (s.ima) { /* tabuleiro magnético dobrável (dobradiça no meio) */ P.caixa(N + borda * 2, 0.002, 0.004, 0, y0 + 0.001, 0, K.metal(0x9ca3af, 0.3), { semArred: true }); }
  }
  /* [316ª] medidas de cada modelo (o modo 3D precisa saber onde ficam as casas no tabuleiro do cenário) */
  const SPEC_XZ = { torneio: { casa: 0.055, borda: 0.02, esp: 0.012, rei: 0.095 }, madeira: { casa: 0.045, borda: 0.02, esp: 0.018, rei: 0.085, clara: true }, magnetico: { casa: 0.026, borda: 0.008, esp: 0.01, rei: 0.04, ima: true }, mesa_praca: { casa: 0.05, borda: 0.012, esp: 0.006, rei: 0.085, mesa: true, y0: 0.78 } };
  CC.reg('xadrez', { rotulo: 'Tabuleiro de xadrez funcional (torneio, madeira dobrável, magnético, mesa de praça)', icone: '♟️', cat: 'casa', ligarSemParte: false,
    modelos: {
      torneio: { rotulo: 'Tabuleiro de torneio (casa 5,5 cm, 48 × 48 cm) com peças Staunton — rei 9,5 cm', info: 'E no tabuleiro: jogar a partida (clique na peça e na casa).', w: 0.5, d: 0.5, h: 0.1, build: (P, c) => tabuleiro(P, c, { casa: 0.055, borda: 0.02, esp: 0.012, rei: 0.095 }) },
      madeira: { rotulo: 'Tabuleiro de madeira (casa 4,5 cm, 40 × 40 cm) com peças — rei 8,5 cm', w: 0.4, d: 0.4, h: 0.1, build: (P, c) => tabuleiro(P, c, { casa: 0.045, borda: 0.02, esp: 0.018, rei: 0.085, clara: true }) },
      magnetico: { rotulo: 'Xadrez magnético de viagem (casa 2,6 cm, 22 × 22 cm)', w: 0.23, d: 0.23, h: 0.05, build: (P, c) => tabuleiro(P, c, { casa: 0.026, borda: 0.008, esp: 0.01, rei: 0.04, ima: true }) },
      mesa_praca: { rotulo: 'Mesa de xadrez de praça (concreto) com tabuleiro embutido (casa 5 cm) e 2 bancos', w: 1.75, d: 0.75, h: 0.88, build: (P, c) => tabuleiro(P, c, { casa: 0.05, borda: 0.012, esp: 0.006, rei: 0.085, mesa: true, y0: 0.78 }) },
    },
    painelExtra: (obj) => { const x = obj.xadrez || {}, s = lerFen(x.fen || INICIAL), si = situacao(s, x.pos); return '<div class="map-panel-section"><div class="map-panel-section-title">♟️ Partida</div><div style="font-size:12px">' + (x.lances && x.lances.length ? x.lances.length + ' meio-lances · ' : 'Posição inicial · ') + si.texto + '</div><button type="button" class="btn secondary sm" id="xz-jogar" style="margin-top:6px">♟️ Jogar (janela 2D)</button> ' + (window.View3D && View3D._running ? '<button type="button" class="btn secondary sm" id="xz-3d" style="margin-top:6px">🧊 Jogar no 3D</button> ' : '') + '<button type="button" class="btn secondary sm" id="xz-nova">↺ Nova partida</button></div>'; },
    wireExtra: (panel, obj, ctx, salvar) => { const j = panel.querySelector('#xz-jogar'); if (j) j.addEventListener('click', () => jogar(obj, salvar)); const j3 = panel.querySelector('#xz-3d'); if (j3) j3.addEventListener('click', () => { const vivo = ((window.View3D && View3D._map && View3D._map.objects) || []).find((o) => o.id === obj.id) || obj; modo3D(vivo); }); const n = panel.querySelector('#xz-nova'); if (n) n.addEventListener('click', () => salvar({ xadrez: { fen: INICIAL, lances: [], pos: [INICIAL] } })); },
  });

  /* ═════════ PARTIDA (regras + estado gravado no objeto), usada pela janela 2D e pelo modo 3D ═════════ */
  const SIMB = { K: '♔', Q: '♕', R: '♖', B: '♗', N: '♘', P: '♙', k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' };
  function partida(obj, salvar, aoMudar) {
    const gravar = salvar || ((patch) => (CC.gravarObj ? CC.gravarObj(obj, patch) : Object.assign(obj, patch)));
    const P = {
      sel: -1, ult: null, pensando: false,
      X() { const x = obj.xadrez || {}; return { fen: x.fen || INICIAL, lances: (x.lances || []).slice(), pos: (x.pos || [x.fen || INICIAL]).slice(), hist: (x.hist || []).slice(), modo: x.modo || '2' }; },
      estado() { return lerFen(P.X().fen); },
      salvarX(x) { gravar({ xadrez: x }); obj.xadrez = x; },
      vezDoPc() { const x = P.X(), st = lerFen(x.fen); return (x.modo === 'pc-b' && st.v === 'b') || (x.modo === 'pc-w' && st.v === 'w'); },
      lance(m) {
        const x = P.X(), st = lerFen(x.fen), sn = san(st, m), n = aplicar(st, m);
        x.hist.push(x.fen); x.fen = fenDe(n); x.lances.push(sn); x.pos.push(x.fen); P.ult = m; P.sel = -1; P.salvarX(x); aoMudar && aoMudar();
        const si = situacao(n, x.pos); if (si.fim) { toast(si.texto); return; }
        P.jogarPc();
      },
      jogarPc() {
        const x = P.X(), st = lerFen(x.fen); if (!P.vezDoPc() || situacao(st, x.pos).fim) return;
        P.pensando = true; aoMudar && aoMudar();
        setTimeout(() => { const m = melhor(lerFen(P.X().fen), 3); if (!m) { P.pensando = false; aoMudar && aoMudar(); return; } if (P.robo && P.robo.animar) P.robo.animar(m, () => { P.pensando = false; P.lance(m); }); else { P.pensando = false; P.lance(m); } }, 250);   /* [317ª] com o robô: ele leva a peça antes do lance valer */
      },
      /** clique numa casa: seleciona a peça ou faz o lance */
      clique(i) {
        const x = P.X(), st = lerFen(x.fen); if (situacao(st, x.pos).fim || P.vezDoPc() || P.pensando) return;
        const L = legais(st);
        if (P.sel >= 0) { const ms = L.filter((m) => m.de === P.sel && m.para === i); if (ms.length) { if (ms.length > 1) { const q = (window.prompt('Promover para: D (dama), T (torre), B (bispo) ou C (cavalo)?', 'D') || 'D').toUpperCase(); const mp = { D: 'q', T: 'r', B: 'b', C: 'n' }[q[0]] || 'q'; P.lance(ms.find((m) => m.prom === mp) || ms[0]); } else P.lance(ms[0]); return; } }
        P.sel = st.b[i] && cor(st.b[i]) === st.v ? i : -1; aoMudar && aoMudar();
      },
      alvos() { if (P.sel < 0) return []; return legais(P.estado()).filter((m) => m.de === P.sel).map((m) => m.para); },
      xeque() { const st = P.estado(); return emXeque(st, st.v) ? reiDe(st, st.v) : -1; },
      nova(modo) { const x = { fen: INICIAL, lances: [], pos: [INICIAL], hist: [], modo: modo || P.X().modo }; P.ult = null; P.sel = -1; P.salvarX(x); aoMudar && aoMudar(); P.jogarPc(); },
      desfazer() { const x = P.X(); const voltas = x.modo === '2' || x.modo === 'eu' ? 1 : 2; for (let k = 0; k < voltas && x.hist.length; k++) { x.fen = x.hist.pop(); x.lances.pop(); x.pos.pop(); } P.ult = null; P.sel = -1; P.salvarX(x); aoMudar && aoMudar(); },
      modo(v) { const x = P.X(); x.modo = v; P.salvarX(x); aoMudar && aoMudar(); P.jogarPc(); },
      textoLances() { return P.X().lances.map((l, i) => (i % 2 ? '' : '<b>' + (i / 2 + 1) + '.</b> ') + l + (i % 2 ? '<br>' : ' ')).join('') || '<i>sem lances</i>'; },
      status() { const x = P.X(); return P.pensando ? '🤖 Pensando…' : situacao(lerFen(x.fen), x.pos).texto; },
    };
    return P;
  }

  /* ═════════ JANELA 2D ═════════ */
  /* [316ª] "A versão 2D deve ter o quadriculado com tamanho fixo. Atualmente, alguns quadrados ficam 'amassados'": o tabuleiro era uma grade
     de 8 frações (1fr) dentro de um flex que encolhia — com a lista de lances ao lado, algumas colunas ficavam mais estreitas. Agora cada casa
     tem tamanho FIXO (--q, 48 px; menor só em telas estreitas), linhas e colunas iguais, e o tabuleiro não encolhe (flex: none). */
  /** [317ª] robô humanoide fictício (desenho próprio) para a janela 2D */
  function roboSvg(pensa) {
    const olho = pensa ? '#38bdf8' : '#22d3ee';
    return '<svg width="58" height="74" viewBox="0 0 58 74" aria-label="robô"><line x1="29" y1="2" x2="29" y2="9" stroke="#64748b" stroke-width="2"/><circle cx="29" cy="3" r="2.5" fill="' + (pensa ? '#f59e0b' : '#94a3b8') + '"><animate attributeName="opacity" values="1;.3;1" dur="' + (pensa ? '0.6s' : '2.4s') + '" repeatCount="indefinite"/></circle>'
      + '<rect x="14" y="9" width="30" height="22" rx="7" fill="#f1f5f9" stroke="#475569" stroke-width="1.5"/><rect x="18" y="14" width="22" height="9" rx="4" fill="#0f172a"/><circle cx="24" cy="18.5" r="2.4" fill="' + olho + '"/><circle cx="34" cy="18.5" r="2.4" fill="' + olho + '"/><rect x="25" y="26" width="8" height="2" rx="1" fill="#94a3b8"/>'
      + '<rect x="12" y="34" width="34" height="26" rx="6" fill="#e2e8f0" stroke="#475569" stroke-width="1.5"/><circle cx="29" cy="45" r="5" fill="#0ea5e9" opacity=".85"/><rect x="3" y="35" width="8" height="22" rx="4" fill="#cbd5e1" stroke="#475569"/><rect x="47" y="35" width="8" height="22" rx="4" fill="#cbd5e1" stroke="#475569"' + (pensa ? ' transform="rotate(-25 51 36)"' : '') + '/>'
      + '<rect x="17" y="61" width="9" height="12" rx="3" fill="#94a3b8"/><rect x="32" y="61" width="9" height="12" rx="3" fill="#94a3b8"/></svg>';
  }
  /** [317ª] "Quando for contra a máquina, deve aparecer um robô humanoide": robô fictício (placas brancas, juntas escuras, visor azul) do
   *  outro lado do tabuleiro no modo 3D. Braço direito com cinemática inversa de 2 segmentos (ombro → cotovelo → mão): estica, pega a peça
   *  da casa de saída e a leva até a de chegada; o tronco inclina para alcançar as casas do fundo; a cabeça segue a mão e o visor pisca
   *  enquanto ele "pensa". */
  function criarRobo(T, H) {
    const k = H / 1.6, br = new T.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.35, metalness: 0.15 }), ju = new T.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.5 }), vis = new T.MeshStandardMaterial({ color: 0x0f172a, emissive: 0x0ea5e9, emissiveIntensity: 0.8, roughness: 0.2 });
    const g = new T.Group(); g.name = 'xadrez317-robo';
    const caixa = (w, h, d, mat, x, y, z, pai) => { const m = new T.Mesh(new T.BoxGeometry(w * k, h * k, d * k), mat); m.position.set(x * k, y * k, z * k); m.castShadow = true; (pai || g).add(m); return m; };
    const esf = (r, mat, x, y, z, pai) => { const m = new T.Mesh(new T.SphereGeometry(r * k, 16, 12), mat); m.position.set(x * k, y * k, z * k); (pai || g).add(m); return m; };
    [-1, 1].forEach((sd) => { caixa(0.13, 0.42, 0.15, br, sd * 0.1, 0.24, 0); caixa(0.12, 0.38, 0.13, br, sd * 0.1, 0.66, 0); esf(0.065, ju, sd * 0.1, 0.46, 0); caixa(0.14, 0.05, 0.24, ju, sd * 0.1, 0.025, 0.04); });
    const tronco = new T.Group(); tronco.position.y = 0.86 * k; g.add(tronco);
    caixa(0.36, 0.14, 0.2, ju, 0, 0.04, 0, tronco); caixa(0.42, 0.44, 0.24, br, 0, 0.36, 0, tronco); esf(0.06, vis, 0, 0.36, 0.12, tronco);
    const cab = new T.Group(); cab.position.y = 0.62 * k; tronco.add(cab);
    caixa(0.07, 0.08, 0.07, ju, 0, 0.0, 0, cab); caixa(0.26, 0.24, 0.24, br, 0, 0.15, 0, cab); const visor = caixa(0.2, 0.07, 0.02, vis, 0, 0.17, 0.12, cab); caixa(0.02, 0.1, 0.02, ju, 0, 0.32, 0, cab); esf(0.022, vis, 0, 0.38, 0, cab);
    const a = 0.44 * k, b = 0.44 * k, bracos = [-1, 1].map((sd) => {
      const ombro = new T.Group(); ombro.position.set(sd * 0.27 * k, 0.53 * k, 0); tronco.add(ombro); esf(0.07, ju, 0, 0, 0, ombro);
      const sup = new T.Mesh(new T.CylinderGeometry(0.045 * k, 0.05 * k, a, 12), br); sup.position.y = -a / 2; ombro.add(sup);
      const cot = new T.Group(); cot.position.y = -a; ombro.add(cot); cot.add(new T.Mesh(new T.SphereGeometry(0.05 * k, 12, 10), ju));
      const ant = new T.Mesh(new T.CylinderGeometry(0.035 * k, 0.045 * k, b, 12), br); ant.position.y = -b / 2; cot.add(ant);
      const mao = new T.Group(); mao.position.y = -b; cot.add(mao); const palma = new T.Mesh(new T.BoxGeometry(0.07 * k, 0.07 * k, 0.03 * k), ju); palma.position.y = -0.03 * k; mao.add(palma);
      const dedos = [-1, 1].map((f) => { const d = new T.Mesh(new T.BoxGeometry(0.015 * k, 0.06 * k, 0.02 * k), ju); d.position.set(f * 0.025 * k, -0.09 * k, 0); mao.add(d); return d; });
      return { sd, ombro, cot, mao, dedos };
    });
    return { g, tronco, cab, visor, vis, bracos, a, b, k, mats: [br, ju, vis] };
  }
  /** cinemática inversa: leva a mão do braço B até o ponto P (coordenadas do mundo) */
  function ikBraco(T, R, B, Pw) {
    R.g.updateMatrixWorld(true);
    const Pl = R.tronco.worldToLocal(Pw.clone()), S = B.ombro.position.clone(), v = Pl.clone().sub(S), a = R.a, b = R.b;
    const d = Math.max(0.05, Math.min(a + b - 0.002, v.length())), dir = v.clone().normalize();
    const pole = new T.Vector3(B.sd * 0.7, 0.25, -0.6), u = pole.sub(dir.clone().multiplyScalar(pole.dot(dir))).normalize();
    const al = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d))));
    const E = S.clone().addScaledVector(dir, a * Math.cos(al)).addScaledVector(u, a * Math.sin(al));
    const qO = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, -1, 0), E.clone().sub(S).normalize()); B.ombro.quaternion.copy(qO);
    const P2 = S.clone().addScaledVector(dir, d), w = P2.sub(E).normalize().applyQuaternion(qO.clone().invert());
    B.cot.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), w);
  }
  let J = null;
  function jogar(obj, salvar) {
    if (J) J.remove();
    try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ }
    if (!document.getElementById('xz314-css')) { const s = document.createElement('style'); s.id = 'xz314-css'; s.textContent = '.xz314{--q:48px;position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:10500;background:#f8fafc;color:#0f172a;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.45);font:13px system-ui;width:min(760px,96vw);max-height:96vh;overflow:auto}@media (max-width:520px){.xz314{--q:calc((96vw - 32px) / 8)}}.xz314 .cab{display:flex;gap:8px;align-items:center;padding:8px 12px;border-bottom:1px solid #e2e8f0;cursor:move}.xz314 .cab b{flex:1}.xz314 .corpo{display:flex;gap:12px;padding:10px;flex-wrap:wrap;align-items:flex-start}.xz314 .tab{display:grid;grid-template-columns:repeat(8,var(--q));grid-template-rows:repeat(8,var(--q));width:calc(var(--q) * 8);height:calc(var(--q) * 8);flex:none;box-sizing:content-box;border:3px solid #5a3418;user-select:none}.xz314 .c{width:var(--q);height:var(--q);min-width:0;min-height:0;overflow:hidden;display:flex;align-items:center;justify-content:center;font-size:calc(var(--q) * 0.8);line-height:1;cursor:pointer;position:relative}.xz314 .c.cl{background:#ecd6ae}.xz314 .c.es{background:#9a6a3e}.xz314 .c.sel{outline:3px solid #2563eb;outline-offset:-3px}.xz314 .c.ult{box-shadow:inset 0 0 0 3px rgba(250,204,21,.8)}.xz314 .c.alvo::after{content:"";position:absolute;width:26%;height:26%;border-radius:50%;background:rgba(37,99,235,.55)}.xz314 .c.xq{background:#f87171}.xz314 .lado{flex:1;min-width:200px;display:flex;flex-direction:column;gap:6px}.xz314 .lances{background:#fff;border:1px solid #e2e8f0;border-radius:6px;padding:6px;height:220px;overflow:auto;font:12px ui-monospace,monospace}.xz314 .st{font-weight:600}.xz314 button,.xz314 select{font:inherit}'; document.head.appendChild(s); }
    const el = document.createElement('div'); el.className = 'xz314'; J = el;
    el.innerHTML = '<div class="cab"><b>♟️ Xadrez — ' + String(obj.nome || 'tabuleiro').replace(/</g, '&lt;') + '</b><button data-a="x">✕</button></div><div class="corpo"><div class="tab" data-tab></div><div class="lado"><div class="st" data-st></div>'
      + '<label>Adversário <select data-a="modo"><option value="eu">eu mesmo (o tabuleiro vira a cada lance)</option><option value="2">outra pessoa</option><option value="pc-b">computador (pretas) — robô</option><option value="pc-w">computador (brancas) — robô</option></select></label>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button data-a="desf">↶ Desfazer</button><button data-a="nova">↺ Nova partida</button><button data-a="gira">⇅ Girar</button>' + (window.View3D && View3D._running ? '<button data-a="3d" title="Joga no próprio tabuleiro do cenário: clique nas peças e nas casas do 3D">🧊 Jogar no 3D</button>' : '') + '</div><div class="lances" data-lances></div><small style="opacity:.7">Clique na peça e na casa de destino. Roque: mova o rei duas casas. As peças do tabuleiro no 3D acompanham a partida.</small></div></div>';
    document.body.appendChild(el);
    try { if (window.JanelaArrastavel) JanelaArrastavel.ligar(el, el.querySelector('.cab')); } catch (e) { /* ignora */ }
    let girado = false;
    const P = partida(obj, salvar, () => desenhar());
    const modoSel = el.querySelector('[data-a="modo"]'); modoSel.value = P.X().modo;
    function desenhar() {
      if (!el.isConnected) return;
      const st = P.estado(), alvos = P.alvos(), xq = P.xeque(), ult = P.ult;
      if (P.X().modo === 'eu') girado = st.v === 'b';   /* [317ª] "jogar contra si mesmo": o tabuleiro vira para o lado de quem joga */
      const tab = el.querySelector('[data-tab]'); let h = '';
      desenharRobo2D();
      for (let k = 0; k < 64; k++) { const i = girado ? 63 - k : k, r = Math.floor(i / 8), f = i % 8, p = st.b[i]; h += '<div class="c ' + ((r + f) % 2 ? 'es' : 'cl') + (i === P.sel ? ' sel' : '') + (alvos.indexOf(i) >= 0 ? ' alvo' : '') + (ult && (ult.de === i || ult.para === i) ? ' ult' : '') + (i === xq ? ' xq' : '') + '" data-i="' + i + '" title="' + nome(i) + '">' + (p ? '<span style="color:' + (branca(p) ? '#fff;text-shadow:0 0 2px #000,0 0 2px #000' : '#111') + '">' + SIMB[p] + '</span>' : '') + '</div>'; }
      tab.innerHTML = h;
      el.querySelector('[data-st]').textContent = P.status();
      el.querySelector('[data-lances]').innerHTML = P.textoLances();
      tab.querySelectorAll('[data-i]').forEach((c) => { c.onclick = () => P.clique(+c.dataset.i); });
    }
    /* [317ª] contra a máquina, o robô humanoide aparece ao lado do tabuleiro (e "pensa") */
    function desenharRobo2D() {
      let rb = el.querySelector('[data-robo]'); const x = P.X(), pc = x.modo === 'pc-b' || x.modo === 'pc-w';
      if (!pc) { if (rb) rb.remove(); return; }
      if (!rb) { rb = document.createElement('div'); rb.dataset.robo = '1'; rb.style.cssText = 'display:flex;gap:8px;align-items:center;background:#e2e8f0;border-radius:10px;padding:6px'; el.querySelector('.lado').insertBefore(rb, el.querySelector('.lado').firstChild); }
      rb.innerHTML = roboSvg(P.pensando) + '<div style="font-size:12px;line-height:1.35"><b>Robô enxadrista</b><br>' + (P.pensando ? 'Hmm… calculando 3 lances à frente.' : (P.vezDoPc() ? 'Minha vez.' : 'Sua vez. Jogo com as ' + (x.modo === 'pc-b' ? 'pretas' : 'brancas') + '.')) + '</div>';
    }
    el.querySelector('[data-a="x"]').onclick = () => { el.remove(); if (J === el) J = null; };
    el.querySelector('[data-a="gira"]').onclick = () => { girado = !girado; desenhar(); };
    el.querySelector('[data-a="nova"]').onclick = () => P.nova(modoSel.value);
    el.querySelector('[data-a="desf"]').onclick = () => P.desfazer();
    const b3 = el.querySelector('[data-a="3d"]'); if (b3) b3.onclick = () => { el.remove(); if (J === el) J = null; modo3D(obj); };
    modoSel.onchange = () => { girado = modoSel.value === 'pc-w'; P.modo(modoSel.value); };
    desenhar(); P.jogarPc();
    return el;
  }

  /* ═════════ MODO 3D — joga no próprio tabuleiro do cenário ═════════ */
  /* [316ª] "Sobre o jogo de xadrez, deve ter um modo 3D, usando o próprio tabuleiro do cenário." E no tabuleiro abre este modo (a janela 2D
     continua no botão "🗔 Janela 2D" e no painel): a câmera vai para o lado das brancas (ou das pretas, ⇅), o ponteiro fica livre, e o clique
     nas casas/peças do tabuleiro 3D faz a jogada. Marcas no tabuleiro: casa escolhida (azul), lances possíveis (pontos), último lance
     (amarelo), rei em xeque (vermelho). Andar (W/A/S/D), E ou Esc saem. */
  let M3 = null;
  function raizDe(eng, obj) { let r = null; (eng && eng._group ? eng._group.children : []).forEach((n) => { if (!r && n.userData && n.userData.objRef && n.userData.objRef.id === obj.id) r = n; }); return r; }
  function modo3D(obj, viewArg) {
    const V = viewArg || window.View3D; if (!V || !V._engine || !V._camera) { jogar(obj); return; }
    if (M3) sair3D();
    const eng = V._engine, T = eng.THREE, sp = SPEC_XZ[obj.modelo] || SPEC_XZ.torneio, q = sp.casa, yTop = (sp.y0 || 0) + sp.esp + 0.002;
    const root0 = raizDe(eng, obj); if (!root0) { jogar(obj); return; }
    const marcas = new T.Group(); marcas.name = 'xadrez316-marcas'; eng.scene.add(marcas);
    const matDe = (c, o) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
    const MAT = { sel: matDe(0x2563eb, 0.55), alvo: matDe(0x2563eb, 0.65), ult: matDe(0xfacc15, 0.45), xq: matDe(0xef4444, 0.6), mira: matDe(0xffffff, 0.25) };
    const geoC = new T.PlaneGeometry(q * 0.96, q * 0.96).rotateX(-Math.PI / 2), geoP = new T.CircleGeometry(q * 0.16, 16).rotateX(-Math.PI / 2);
    let lado = 'w';
    const st = { obj, V, marcas, lado };
    const P = partida(obj, null, () => { ladoEu(); atualizar(); hud(); robo(); });
    if (P.X().modo === 'pc-w') lado = 'b';
    if (P.X().modo === 'eu') lado = P.estado().v;
    /* [317ª] "deve ser possível jogar contra si mesmo": a câmera passa para o lado de quem tem a vez a cada lance */
    function ladoEu() { if (P.X().modo !== 'eu') return; const v = P.estado().v; if (v !== lado) { lado = v; posCamera(); st.trava = V._sentado; } }
    /* [317ª] robô humanoide do lado da máquina */
    const RB = { r: null, alvo: null, de: null, t: 1, dur: 1, fila: [], lean: 0 };
    const casaW = (i, dy) => { const R0 = raiz(); R0.updateMatrixWorld(true); const v = localCasa(i); v.y += dy; return R0.localToWorld(v); };
    function repouso() { const r = RB.r; if (!r) return null; r.g.updateMatrixWorld(true); const B = r.bracos[1]; return r.tronco.localToWorld(B.ombro.position.clone().add(new T.Vector3(0, -(r.a + r.b) * 0.8, 0.16 * r.k))); }
    function robo() {
      const x = P.X(), pc = x.modo === 'pc-b' || x.modo === 'pc-w';
      if (!pc) { if (RB.r) { RB.r.g.parent && RB.r.g.parent.remove(RB.r.g); RB.r.g.traverse((m) => { if (m.geometry) m.geometry.dispose(); }); RB.r.mats.forEach((m) => m.dispose()); RB.r = null; } P.robo = null; return; }
      const zs = x.modo === 'pc-b' ? -1 : 1, R0 = raiz(); R0.updateMatrixWorld(true);
      const alt = (V._map && V._map.alturaPiso) || 2.8, chao = (obj.piso || 0) * alt, topo = R0.localToWorld(new T.Vector3(0, yTop, 0)).y - chao;
      const k = Math.max(0.45, Math.min(1.25, (topo + 0.42) / 1.39));
      if (RB.r && (Math.abs(RB.r.k - k) > 0.02 || RB.zs !== zs)) { RB.r.g.parent && RB.r.g.parent.remove(RB.r.g); RB.r = null; }
      if (!RB.r) { RB.r = criarRobo(T, k * 1.6); eng.scene.add(RB.r.g); RB.zs = zs; RB.alvo = null; }
      const D = q * 4 + (sp.borda || 0.02) + 0.17 * k, pos = R0.localToWorld(new T.Vector3(0, 0, zs * D)), cen = R0.localToWorld(new T.Vector3(0, 0, 0));
      RB.r.g.position.set(pos.x, chao, pos.z); RB.r.g.rotation.set(0, Math.atan2(cen.x - pos.x, cen.z - pos.z), 0);
      if (!RB.alvo) { RB.alvo = repouso(); RB.de = RB.alvo.clone(); }
      P.robo = { animar: (m, feito) => {
        const hP = sp.rei;
        RB.fila.push({ p: () => casaW(m.de, hP + 0.1), d: 0.75 }, { p: () => casaW(m.de, hP * 0.75), d: 0.3, pega: true }, { p: () => casaW(m.de, hP + 0.12), d: 0.3 }, { p: () => casaW(m.para, hP + 0.12), d: 0.7 }, { p: () => casaW(m.para, hP * 0.75), d: 0.3, solta: feito }, { p: () => casaW(m.para, hP + 0.15), d: 0.3 }, { p: repouso, d: 0.8 });
      } };
    }
    function quadroRobo(dt) {
      const r = RB.r; if (!r) return;
      if (RB.t >= 1 && RB.fila.length) { const f = RB.fila.shift(); RB.de = RB.alvo.clone(); RB.alvoFn = f.p; RB.dur = f.d; RB.t = 0; RB.passo = f; }
      let alvoAgora = RB.alvo;
      if (RB.t < 1) { RB.t = Math.min(1, RB.t + dt / RB.dur); const fim = RB.alvoFn(), e = RB.t * RB.t * (3 - 2 * RB.t); alvoAgora = RB.de.clone().lerp(fim, e); if (RB.t >= 1) { RB.alvo = fim; const ps = RB.passo; if (ps && ps.solta) { const f = ps.solta; ps.solta = null; try { f(); } catch (e2) { /* ignora */ } } } }
      else if (!RB.fila.length) { const rp = repouso(); if (rp) { RB.alvo.lerp(rp, Math.min(1, dt * 3)); alvoAgora = RB.alvo; } }
      /* tronco inclina para alcançar o fundo do tabuleiro; cabeça acompanha a mão; visor pisca pensando */
      r.g.updateMatrixWorld(true); const quadril = r.tronco.getWorldPosition(new T.Vector3()), hz = Math.hypot(alvoAgora.x - quadril.x, alvoAgora.z - quadril.z);
      const leanAlvo = Math.max(0, Math.min(0.42, (hz - 0.3 * r.k) * 1.1)); RB.lean += (leanAlvo - RB.lean) * Math.min(1, dt * 4); r.tronco.rotation.x = RB.lean;
      ikBraco(T, r, r.bracos[1], alvoAgora); ikBraco(T, r, r.bracos[0], r.tronco.localToWorld(r.bracos[0].ombro.position.clone().add(new T.Vector3(0, -(r.a + r.b) * 0.92, 0.05))));
      const fech = RB.passo && RB.t < 1 && (RB.passo.pega || RB.passo === null) ? 0.6 : 0; r.bracos[1].dedos.forEach((d, i) => { d.rotation.z = (i ? -1 : 1) * fech * 0.5; });
      const cl = r.cab.worldToLocal(alvoAgora.clone()); r.cab.rotation.y += (Math.atan2(cl.x, cl.z) * 0.6 - r.cab.rotation.y) * Math.min(1, dt * 5); r.cab.rotation.x += (Math.max(-0.2, Math.min(0.6, Math.atan2(-cl.y, Math.hypot(cl.x, cl.z)))) - r.cab.rotation.x) * Math.min(1, dt * 5);
      r.vis.emissiveIntensity = P.pensando ? 0.6 + 0.6 * Math.abs(Math.sin(performance.now() / 160)) : 0.8;
    }
    let rafR = 0, tR = performance.now(); const laçoR = () => { const a = performance.now(), dt = Math.min(0.25, (a - tR) / 1000); tR = a; try { quadroRobo(dt); } catch (e) { /* ignora */ } rafR = requestAnimationFrame(laçoR); }; rafR = requestAnimationFrame(laçoR);
    function raiz() { return raizDe(eng, obj) || root0; }
    function localCasa(i) { const r = Math.floor(i / 8), f = i % 8; return new T.Vector3((f - 3.5) * q, yTop, (r - 3.5) * q); }
    function atualizar() {
      while (marcas.children.length) marcas.remove(marcas.children[0]);
      const R = raiz(); if (!R) return; R.updateMatrixWorld(true); marcas.matrix.copy(R.matrixWorld); marcas.matrixAutoUpdate = false; marcas.matrixWorldNeedsUpdate = true;
      const add = (geo, mat, i, dy) => { const m = new T.Mesh(geo, mat); m.position.copy(localCasa(i)); m.position.y += dy || 0; m.renderOrder = 5; marcas.add(m); };
      if (P.ult) { add(geoC, MAT.ult, P.ult.de, 0.0004); add(geoC, MAT.ult, P.ult.para, 0.0004); }
      const xq = P.xeque(); if (xq >= 0) add(geoC, MAT.xq, xq, 0.0006);
      if (P.sel >= 0) add(geoC, MAT.sel, P.sel, 0.0008);
      P.alvos().forEach((i) => add(geoP, MAT.alvo, i, 0.001));
      if (st.mira >= 0) add(geoC, MAT.mira, st.mira, 0.0002);
    }
    /* câmera: de pé (ou sentado) do lado de quem joga, olhando o tabuleiro de cima, a ~45° */
    /* [318ª] "Deve ser possível girar em volta com o botão do meio do mouse": órbita (ângulo em volta, elevação e distância) em torno do centro do
       tabuleiro; o lado de quem joga dá o ângulo inicial; a roda do mouse aproxima/afasta */
    const ORB = { da: 0, el: null, dist: null };
    function posCamera() {
      const R = raiz(); R.updateMatrixWorld(true);
      const s = lado === 'w' ? 1 : -1, pc = /^pc/.test(P.X().modo);
      const el0 = Math.atan2(pc ? 7.6 : 7.2, pc ? 9.5 : 7.5), d0 = q * Math.hypot(pc ? 7.6 : 7.2, pc ? 9.5 : 7.5), el = ORB.el == null ? el0 : ORB.el, dist = ORB.dist == null ? d0 : ORB.dist, ang = (s > 0 ? 0 : Math.PI) + ORB.da;
      const alvoL = new T.Vector3(0, yTop + (pc && !ORB.el ? q * 2.5 : 0), 0), olhoL = alvoL.clone().add(new T.Vector3(Math.sin(ang) * Math.cos(el) * dist, Math.sin(el) * dist, Math.cos(ang) * Math.cos(el) * dist));
      if (pc && ORB.da === 0 && ORB.el == null) alvoL.z = -s * q * 1.2;
      const olho = R.localToWorld(olhoL), alvo = R.localToWorld(alvoL);   /* [317ª] contra a máquina: enquadra também o robô do outro lado */
      const d = alvo.clone().sub(olho), yaw = Math.atan2(-d.x, d.z), pitch = -Math.atan2(d.y, Math.hypot(d.x, d.z));   /* frente da câmera = (−sen yaw·cos p, −sen p, cos yaw·cos p): pitch positivo olha para baixo */
      const alt = (V._map && V._map.alturaPiso) || 2.8, chao = (obj.piso || 0) * alt;
      V._sentado = { o: obj, x: olho.x, z: olho.z, y: olho.y, chao, fx: Math.sin(yaw) * -1, fz: Math.cos(yaw), xadrez316: true };
      Object.assign(V._camera, { x: olho.x, y: olho.y, z: olho.z, yaw, pitch });
      st.trava = V._sentado;   /* [318ª] a vigia não confunde a câmera nova (girar/lado) com sair do modo */
    }
    function casaSob(ev) {
      /* [318ª] "O raycaster do xadrez não está sendo certeiro nas peças": o retângulo era o do CONTÊINER do 3D (com as barras), não o do desenho —
         o raio saía deslocado; e a câmera do motor só era atualizada no quadro seguinte. Agora: retângulo do canvas e a pose da câmera na hora. */
      /* o canvas do motor fica FORA da página (o quadro é copiado para o #v3d-canvas visível): o retângulo certo é o do canvas que aparece */
      const vis = (c) => { if (!c) return null; const r = c.getBoundingClientRect(); return r.width > 1 && r.height > 1 ? r : null; };
      const rc = (V._caixaImagem3D329 && vis(V._container && V._container.querySelector('#v3d-canvas')) && V._caixaImagem3D329())   /* [380ª] sem as barras pretas de "Caber" */ || vis(V._container && V._container.querySelector('#v3d-canvas')) || vis(eng.renderer && eng.renderer.domElement) || (V._container && V._container.getBoundingClientRect()); if (!rc || !(rc.width > 1)) return -1;
      const cam = eng.camera3 || eng.camera; if (!cam) return -1;
      { const c = V._camera; cam.position.set(c.x, c.y, c.z); cam.lookAt(c.x - Math.sin(c.yaw) * Math.cos(c.pitch), c.y - Math.sin(c.pitch), c.z + Math.cos(c.yaw) * Math.cos(c.pitch)); cam.updateMatrixWorld(true); }
      const ray = new T.Raycaster(); ray.setFromCamera(new T.Vector2(((ev.clientX - rc.left) / rc.width) * 2 - 1, -((ev.clientY - rc.top) / rc.height) * 2 + 1), cam);
      const R = raiz(); R.updateMatrixWorld(true);
      /* plano do tampo do tabuleiro (as peças são clicáveis pela casa onde estão: o raio é projetado no plano das casas) */
      const inv = new T.Matrix4().copy(R.matrixWorld).invert(), o = ray.ray.origin.clone().applyMatrix4(inv), dir = ray.ray.direction.clone().transformDirection(inv);
      /* acerta a malha do tabuleiro/peças: o ponto atingido (no tampo ou na lateral de uma peça) cai dentro da casa daquela peça */
      let peca = -1; const hit = ray.intersectObject(R, true).find((h) => h.object && h.object.visible !== false);
      if (hit) { const lp = R.worldToLocal(hit.point.clone()); if (lp.y > yTop - 0.004) { const f = Math.floor(lp.x / q + 4), r = Math.floor(lp.z / q + 4); if (f >= 0 && f < 8 && r >= 0 && r < 8) peca = r * 8 + f; } }
      /* casa do plano (atrás de uma peça que a esconde): com uma peça escolhida, se o plano cai num lance possível e a peça atingida não é alvo, vale o plano */
      let plano = -1; if (Math.abs(dir.y) > 1e-6) { const t = (yTop - o.y) / dir.y; if (t > 0) { const f = Math.floor((o.x + dir.x * t) / q + 4), r = Math.floor((o.z + dir.z * t) / q + 4); if (f >= 0 && f < 8 && r >= 0 && r < 8) plano = r * 8 + f; } }
      if (P.sel >= 0 && plano >= 0) { const al = P.alvos(); if (al.indexOf(plano) >= 0 && al.indexOf(peca) < 0) return plano; }
      if (peca >= 0) return peca;
      if (Math.abs(dir.y) < 1e-6) return -1; const t = (yTop - o.y) / dir.y; if (t <= 0) return -1;
      const px = o.x + dir.x * t, pz = o.z + dir.z * t, f = Math.floor(px / q + 4), r = Math.floor(pz / q + 4);
      return f >= 0 && f < 8 && r >= 0 && r < 8 ? r * 8 + f : -1;
    }
    /* clique no 3D: captura antes do View3D (que travaria o ponteiro) */
    const dentro = (ev) => V._container && V._container.contains(ev.target) && ev.target && ev.target.tagName === 'CANVAS';   /* só o desenho do 3D (botões da tela continuam funcionando) */
    let girar = null;
    const onDown = (ev) => {
      if (!dentro(ev)) return;
      if (ev.button === 1) { ev.preventDefault(); ev.stopImmediatePropagation(); girar = { x: ev.clientX, y: ev.clientY, da: ORB.da, el: ORB.el == null ? Math.atan2(7.2, 7.5) : ORB.el }; return; }
      if (ev.button !== 0) return; ev.preventDefault(); ev.stopImmediatePropagation(); const i = casaSob(ev); if (i >= 0) P.clique(i);
    };
    const onUp = (ev) => { if (girar && ev.button === 1) { girar = null; ev.preventDefault(); ev.stopImmediatePropagation(); } };
    const onRoda = (ev) => { if (!dentro(ev)) return; ev.preventDefault(); ev.stopImmediatePropagation(); const d0 = ORB.dist == null ? q * Math.hypot(7.2, 7.5) : ORB.dist; ORB.dist = Math.max(q * 3, Math.min(q * 30, d0 * (ev.deltaY > 0 ? 1.1 : 1 / 1.1))); posCamera(); st.trava = V._sentado; };
    const onMove = (ev) => {
      if (girar) { ev.preventDefault(); ORB.da = girar.da - (ev.clientX - girar.x) * 0.008; ORB.el = Math.max(0.12, Math.min(1.5, girar.el + (ev.clientY - girar.y) * 0.006)); posCamera(); st.trava = V._sentado; return; }
      if (!dentro(ev)) return; const i = casaSob(ev); if (i !== st.mira) { st.mira = i; atualizar(); } V._container.style.cursor = i >= 0 ? 'pointer' : ''; };
    const engole = (ev) => { if (dentro(ev)) { ev.preventDefault(); ev.stopImmediatePropagation(); } };
    const onKey = (ev) => { if (ev.code === 'Escape' || ev.code === 'KeyE' || /^Key[WASD]$/.test(ev.code)) { if (ev.code !== 'Escape' || true) { ev.preventDefault(); ev.stopImmediatePropagation(); } sair3D(); } };
    document.addEventListener('pointerdown', onDown, true); document.addEventListener('mousedown', engole, true); document.addEventListener('click', engole, true); document.addEventListener('dblclick', engole, true);
    document.addEventListener('pointermove', onMove, true); document.addEventListener('keydown', onKey, true);
    document.addEventListener('pointerup', onUp, true); document.addEventListener('wheel', onRoda, { capture: true, passive: false }); document.addEventListener('auxclick', engole, true);
    /* painel pequeno no canto do 3D */
    const hd = document.createElement('div'); st.hud = hd;
    hd.style.cssText = 'position:absolute;right:12px;top:110px;z-index:60;width:230px;background:rgba(15,23,42,.88);color:#f8fafc;border-radius:10px;padding:8px 10px;font:12.5px system-ui;box-shadow:0 6px 20px rgba(0,0,0,.4)';
    (V._container.querySelector('.view3d-wrap') || V._container).appendChild(hd);
    function hud() {
      if (!hd.isConnected) return; const x = P.X();
      hd.innerHTML = '<div style="display:flex;align-items:center;gap:6px;margin-bottom:4px"><b style="flex:1">♟️ Xadrez no 3D</b><button data-a="sair" title="Sair (Esc, E ou andar)" style="font:inherit;background:#334155;color:#f8fafc;border:0;border-radius:6px;padding:3px 7px;cursor:pointer">✕</button></div>'
        + '<div style="font-weight:600;margin-bottom:4px">' + P.status() + '</div>'
        + '<label style="display:block;margin-bottom:4px">Adversário <select data-a="modo" style="font:inherit;max-width:130px;background:#334155;color:#f8fafc;border:0;border-radius:6px;padding:2px 4px"><option value="eu">eu mesmo (o tabuleiro vira a cada lance)</option><option value="2">outra pessoa</option><option value="pc-b">computador (pretas) — robô</option><option value="pc-w">computador (brancas) — robô</option></select></label>'
        + '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-bottom:4px"><button data-a="desf" style="font:inherit;background:#334155;color:#f8fafc;border:0;border-radius:6px;padding:3px 7px;cursor:pointer">↶ Desfazer</button><button data-a="nova" style="font:inherit;background:#334155;color:#f8fafc;border:0;border-radius:6px;padding:3px 7px;cursor:pointer">↺ Nova</button><button data-a="gira" style="font:inherit;background:#334155;color:#f8fafc;border:0;border-radius:6px;padding:3px 7px;cursor:pointer" title="Ver do outro lado">⇅ Lado</button><button data-a="2d" style="font:inherit;background:#334155;color:#f8fafc;border:0;border-radius:6px;padding:3px 7px;cursor:pointer">🗔 Janela 2D</button></div>'
        + '<div style="max-height:120px;overflow:auto;background:rgba(255,255,255,.08);border-radius:6px;padding:4px;font:11.5px ui-monospace,monospace">' + P.textoLances() + '</div>'
        + '<div style="opacity:.7;font-size:11px;margin-top:4px">Clique na peça e na casa. Esc, E ou andar: sair.</div>';
      hd.querySelector('[data-a="modo"]').value = x.modo;
      hd.querySelector('[data-a="sair"]').onclick = () => sair3D();
      hd.querySelector('[data-a="desf"]').onclick = () => P.desfazer();
      hd.querySelector('[data-a="nova"]').onclick = () => P.nova();
      hd.querySelector('[data-a="gira"]').onclick = () => { lado = lado === 'w' ? 'b' : 'w'; posCamera(); };
      hd.querySelector('[data-a="2d"]').onclick = () => { sair3D(); jogar(obj); };
      hd.querySelector('[data-a="modo"]').onchange = (e) => { const v = e.target.value; if (v === 'pc-w' && lado === 'w') { lado = 'b'; posCamera(); st.trava = V._sentado; } if (v === 'pc-b' && lado === 'b') { lado = 'w'; posCamera(); st.trava = V._sentado; } P.modo(v); };
    }
    /* o tabuleiro é remontado a cada lance (as peças são uma malha só): as marcas seguem a raiz nova */
    const vigia = setInterval(() => { if (!M3 || M3 !== st) { clearInterval(vigia); return; } if (V._sentado !== st.trava) { sair3D(true); return; } atualizar(); }, 250);
    st.limpar = () => {
      clearInterval(vigia); cancelAnimationFrame(rafR); P.robo = null;
      if (RB.r) { if (RB.r.g.parent) RB.r.g.parent.remove(RB.r.g); RB.r.g.traverse((m) => { if (m.geometry) m.geometry.dispose(); }); RB.r.mats.forEach((m) => m.dispose()); RB.r = null; }
      document.removeEventListener('pointerdown', onDown, true); document.removeEventListener('mousedown', engole, true); document.removeEventListener('click', engole, true); document.removeEventListener('dblclick', engole, true);
      document.removeEventListener('pointermove', onMove, true); document.removeEventListener('keydown', onKey, true);
      document.removeEventListener('pointerup', onUp, true); document.removeEventListener('wheel', onRoda, { capture: true }); document.removeEventListener('auxclick', engole, true);
      if (marcas.parent) marcas.parent.remove(marcas); [geoC, geoP].forEach((g) => g.dispose()); Object.values(MAT).forEach((m) => m.dispose());
      hd.remove(); if (V._container) V._container.style.cursor = '';
    };
    M3 = st; st.casaSob = casaSob; st.P = P;
    try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ }
    posCamera(); st.trava = V._sentado; st.mira = -1; atualizar(); hud(); robo(); P.jogarPc();
    st.RB = RB;
    toast('♟️ Xadrez no 3D: clique na peça e na casa do tabuleiro. Esc, E ou andar para sair.');
    return st;
  }
  function sair3D(jaSaiu) {
    const st = M3; if (!st) return; M3 = null; st.limpar();
    const V = st.V; if (!jaSaiu && V && V._sentado === st.trava) { try { if (window.Interacao && Interacao.levantar) Interacao.levantar(V); else V._sentado = null; } catch (e) { V._sentado = null; } }
  }
  (function ganchos() {
    const I = window.Interacao; if (!I || !I.registrar) { setTimeout(ganchos, 600); return; } if (I._xz314) return; I._xz314 = true;
    I.registrar({ id: 'xadrez-314', prioridade: 30, alvo(m, view) { const o = m.obj; if (!o || o.tipo !== 'xadrez' || m.dist > 2.5) return null; return { rotulo: 'jogar xadrez (no próprio tabuleiro)', executar: () => modo3D(o, view) }; } });   /* [316ª] E no tabuleiro: modo 3D */
  })();
  const D0 = { r: 'Tabuleiro de xadrez com peças Staunton e a partida de verdade: as regras da FIDE (roque, en passant, promoção, xeque-mate, afogamento e empates).', u: 'E no tabuleiro (ou ♟️ Jogar no painel) abre a partida: clique na peça e na casa (os lances legais ficam marcados). Contra outra pessoa ou contra o computador; desfazer, nova partida, girar. As peças 3D acompanham a partida (gravada no objeto).', m: 'Diretrizes da FIDE: casa de 5 a 6 cm (torneio 5,5 cm); rei de 8,5 a 10,5 cm com base de 40–50 % da altura; peão ~ metade do rei; tabuleiro com a casa clara à direita de cada jogador (h1 clara). Notação algébrica em português (R rei, D dama, T torre, B bispo, C cavalo; peão sem letra): Cf3, exd5, O-O, e8=D, + xeque, # mate.', faz: ['Lances legais (inclui roque, en passant e promoção)', 'Xeque, xeque-mate, afogamento, material insuficiente, 50 lances, tríplice repetição', 'Computador (procura 2 lances à frente)', 'Lista de lances em notação algébrica'], fontes: ['FIDE Laws of Chess: https://handbook.fide.com/chapter/E012023', 'FIDE — Standards of Chess Equipment and tournament venue: https://handbook.fide.com/chapter/StandardsOfChessEquipment', 'Staunton chess set (Wikipedia): https://en.wikipedia.org/wiki/Staunton_chess_set'] };
  D0.u += ' Adversário: eu mesmo (o tabuleiro/câmera vira para o lado de quem tem a vez a cada lance), outra pessoa, ou o computador — aí um robô humanoide aparece do outro lado do tabuleiro (no 3D ele estica o braço, pega a peça e a leva até a casa; na janela 2D, ele aparece ao lado com o que está pensando).';   /* [317ª] */
  (function docs() { const D = window.ObjDocsDados && ObjDocsDados.D; if (!D) { setTimeout(docs, 600); return; } if (!D.xadrez) D.xadrez = D0; })();
  window.Xadrez = { modo3D, sair3D, _m3: () => M3, _ik: (T, r, B, p) => ikBraco(T, r, B, p), partida, SPEC_XZ, INICIAL, lerFen, fenDe, legais, aplicar, san, situacao, melhor, emXeque, jogar, casa, nome };
})();
