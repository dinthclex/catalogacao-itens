/* =====================================================================================================================
 * js/quebra-linhas-378.js — [378ª] DIVISÃO EM SÍLABAS E LINHAS JUSTIFICADAS — window.QuebraLinhas378.
 *
 * Pedido: "Faça testes especiais no objeto Bíblia, teste tudo […] Folhear páginas, se estão sendo impressas corretamente".
 *
 * CAUSA: conferidas as 1.102 páginas, linha por linha, 22.925 das 75.127 linhas do meio dos versículos (30 %) paravam antes da margem direita,
 * mesmo com o espaço entre as palavras já aberto até o limite. Nenhuma palavra era dividida e, numa coluna de ~44 letras, o que sobra no fim da
 * linha só se preenche dividindo palavras, como nas Bíblias impressas em duas colunas.
 *
 * O que faz:
 *   • cortes(palavra)  — onde a palavra pode ser dividida (sílabas do português): nunca entre vogais, nunca dentro de pr, bl, ch, lh, nh…; "rr", "ss",
 *     "sc", "xc" se separam; ao menos 2 letras de cada lado; não divide quando o pedaço vira outra palavra infeliz ("após-tolo").
 *   • linhas(palavras, medidas) — reparte as palavras em linhas de largura fixa. Primeiro o jeito rápido (enche a linha; se o vão ficaria grande,
 *     divide a palavra seguinte); se ainda sobra linha ruim, procura a melhor divisão do versículo inteiro (soma dos defeitos de todas as linhas).
 * Palavra que já tem hífen ("disse-lhes") pode ser cortada nele; o hífen se repete no começo da linha seguinte (Acordo Ortográfico, Base XX, 6º).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const T = new Uint8Array(0x180);   /* 1 = consoante, 2 = vogal */
  'bcdfghjklmnpqrstvwxzçñ'.split('').forEach((c) => { T[c.charCodeAt(0)] = T[c.toUpperCase().charCodeAt(0)] = 1; });
  'aeiouyáàâãäéèêëíìîïóòôõöúùûü'.split('').forEach((c) => { T[c.charCodeAt(0)] = T[c.toUpperCase().charCodeAt(0)] = 2; });
  const tipo = (w, i) => { const c = w.charCodeAt(i); return c < 0x180 ? T[c] : 0; };
  const JUNTAS = new Set('bl br cl cr dr fl fr gl gr pl pr tl tr vl vr ch lh nh'.split(' '));
  /* pedaços que, sozinhos no fim ou no começo da linha, formam outra palavra */
  const RUIM_FIM = /^(cus?|vaga|pinta|puta|nu)$/i, RUIM_INI = /^(tol[oa]s?|nuas?|rolas?|putas?|cona|mulas?|caga|mija)$/i, letras = (s) => s.replace(/[^\p{L}]/gu, '');

  /** posições (índice na palavra) onde ela pode ser cortada; a palavra pode trazer pontuação e colchetes */
  function cortes(w) {
    const n = w.length, out = []; if (n < 4) return out; let i = 0;
    const conta = (a, b) => { let q = 0; for (let k = a; k < b; k++) if (tipo(w, k)) q++; return q; };
    while (i < n) {
      const t = tipo(w, i); if (w[i] === '-') { if (conta(0, i) >= 2 && conta(i + 1, n) >= 2) out.push(i + 1); i++; continue; }
      if (t !== 1) { i++; continue; }
      let j = i; while (j < n && tipo(w, j) === 1) j++;   /* as consoantes entre duas vogais */
      if (i > 0 && j < n && tipo(w, i - 1) === 2 && tipo(w, j) === 2) {
        let c = j - i >= 2 && JUNTAS.has(w.slice(j - 2, j).toLowerCase()) ? j - 2 : j - 1;
        if (c === 2 && /^sub[lr]/i.test(w) && !/^sublim/i.test(w)) c = 3;   /* sub-levar */
        const a = w.lastIndexOf('-', c - 1) + 1; let b = w.indexOf('-', c); if (b < 0) b = n;
        if (conta(a, c) >= 2 && conta(c, b) >= 2 && !RUIM_FIM.test(letras(w.slice(a, c))) && !RUIM_INI.test(letras(w.slice(c, b)))) out.push(c);
      }
      i = j;
    }
    return out;
  }

  /** M: { W largura, sp espaço normal, hy largura do hífen, larg(texto) } → { linhas(ws, recuo) } com as medidas guardadas por palavra */
  function criar(M) {
    const { W, sp, hy, larg } = M, G = new Map();
    /* medida de cada palavra; os cortes só são calculados quando alguém precisa deles */
    const pal = (w) => { let o = G.get(w); if (!o) G.set(w, o = { w, l: larg(w), c: null }); return o; };
    const cts = (o) => { if (!o.c) o.c = cortes(o.w).map((p) => ({ p, l: larg(o.w.slice(0, p)), h: o.w[p - 1] === '-' ? 0 : hy, r: o.w[p - 1] === '-' ? hy : 0, curto: o.w.length - p < 3 })); return o.c; };
    const LIM = 1.6, RUIM = 2.4, min = sp * 0.97;

    /* linha: { a, ac, b, bc } = palavras de a até b − 1; a primeira começa na letra ac; se bc > 0, a última é cortada antes da letra bc */
    function gulosa(P, recuo) {
      const out = []; let a = 0, ac = 0, q = 0, tx = 0, disp = W - recuo, pior = 0, seg = 0, i = 0, ini = 0, extra = 0;
      while (i < P.length) {
        const o = P[i], l = o.l - ini + extra;
        if (!q || tx + l + q * sp <= disp) { tx += l; q++; i++; ini = extra = 0; continue; }
        const r0 = q > 1 ? (disp - tx) / (q - 1) / sp : 99; let ach = null, ant = null;
        if (r0 > LIM) for (const c of cts(o)) { if (c.l <= ini) continue; if (tx + c.l - ini + extra + c.h + q * sp <= disp) { ant = ach; ach = c; } else break; }
        if (ach && ach.curto && ant && (disp - tx - (ant.l - ini + extra) - ant.h) / q / sp < 2) ach = ant;   /* não deixa 2 letras para a outra linha se houver corte melhor */
        if (ach) { const r = (disp - tx - (ach.l - ini + extra) - ach.h) / q / sp; pior = Math.max(pior, r); seg++; if (seg > 2) pior = 9; out.push({ a, ac, b: i + 1, bc: ach.p }); a = i; ac = ach.p; ini = ach.l; extra = ach.r; }
        else { pior = Math.max(pior, r0); seg = 0; out.push({ a, ac, b: i, bc: 0 }); a = i; ac = ini ? ac : 0; if (!ini) extra = 0; }
        q = 0; tx = 0; disp = W;
      }
      out.push({ a, ac, b: P.length, bc: 0 }); out.pior = ac && a === P.length - 1 ? 9 : pior;   return out;   /* a última linha não pode ser só um pedaço de palavra */
    }

    /* a melhor divisão do versículo: menor soma dos defeitos (espaço muito aberto ou fechado, hífen, hífens seguidos) */
    let cap = 0, L, F, H, R, Wd, Ct, best, de, hif;
    function otima(P, recuo) {
      let n = 0; P.forEach((o) => { n += 1 + cts(o).length; });
      if (n + 1 > cap) { cap = n + 64; L = new Float64Array(cap); H = new Float64Array(cap); R = new Float64Array(cap); best = new Float64Array(cap); F = new Uint8Array(cap); hif = new Uint8Array(cap); Wd = new Int32Array(cap); Ct = new Int32Array(cap); de = new Int32Array(cap); }
      let k = 0; P.forEach((o, i) => { let ant = 0, r = 0; o.c.forEach((c) => { L[k] = c.l - ant; F[k] = c.curto ? 2 : 0; H[k] = c.h; R[k] = r; Wd[k] = i; Ct[k] = c.p; ant = c.l; r = c.r; k++; }); L[k] = o.l - ant; F[k] = 1; H[k] = 0; R[k] = r; Wd[k] = i; Ct[k] = 0; k++; });
      for (let i = 0; i <= n; i++) { best[i] = 1e18; hif[i] = 0; } best[0] = 0;
      for (let s = 0; s < n; s++) {
        if (best[s] >= 1e18) continue; let x = (s ? 0 : recuo) + R[s], nb = 0;
        for (let e = s; e < n; e++) {
          x += L[e]; if (e > s && F[e - 1] === 1) nb++; if (e > s && x + nb * min > W + 0.01) break;
          let c = 0;
          if (e < n - 1) {
            const sl = W - x - H[e]; if (sl < nb * min && e > s) continue; const r = nb ? sl / nb / sp : (sl < 2 ? 1 : 9), q = (r - 1.2) / 0.9; c = r < 1.2 ? q * q * 20 : q * q * q * 100; if (r > 6) c = 1e5;
            if (F[e] !== 1) { c += H[e] ? 22 : 8; if (F[e] === 2) c += 14; if (hif[s]) c += 60; } c = c * c / 100 + c * 0.2;
          } else if (nb === 0 && s) c = F[s - 1] !== 1 ? 70 : L[e] < 30 ? 12 : 0;   /* última linha só com um pedaço de palavra, ou com uma palavrinha */
          const t = best[s] + c + 4; if (t < best[e + 1]) { best[e + 1] = t; de[e + 1] = s; hif[e + 1] = F[e] === 1 || e === n - 1 ? 0 : 1; }
        }
      }
      if (best[n] >= 1e18) return null; const out = [];
      for (let e = n; e > 0;) { const s = de[e]; out.push({ a: Wd[s], ac: s && F[s - 1] !== 1 ? Ct[s - 1] : 0, b: Wd[e - 1] + 1, bc: F[e - 1] === 1 ? 0 : Ct[e - 1] }); e = s; }
      return out.reverse();
    }
    return { linhas(ws, recuo) { const P = ws.map(pal), g = gulosa(P, recuo || 0); return g.pior > RUIM ? otima(P, recuo || 0) || g : g; }, gulosa: (ws, r) => gulosa(ws.map(pal), r || 0), otima: (ws, r) => otima(ws.map(pal), r || 0) };
  }
  window.QuebraLinhas378 = { cortes, criar };
})();
