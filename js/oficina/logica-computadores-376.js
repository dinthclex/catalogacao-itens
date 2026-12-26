/* =====================================================================================================================
 * js/oficina/logica-computadores-376.js — [376ª] A CONTA POR TRÁS DOS PRIMEIROS COMPUTADORES (window.LogicaComp376).
 *
 * Pedido: "Pesquise sobre os primeiros computadores […] a arquitetura de John von neumann, as contribuições de Alan Turing […] ULA, a possibilidade de
 *   carregar valores e aplicar operações na interação. […] Citação do ábaco como instrumento de cáculo e metodologia de uso […] semelhança com o
 *   funcionamento da organela ribossomo aplicada aos computadores com cabeçote e fita perfurada."
 *
 * Só contas, sem tela: a mesma lógica move as máquinas do Ver em 3D e o modo estudo.
 *   Abaco: passos(op, a, b, n) → cada movimento de contas com a explicação · Turing: programas e passo · Ula: relés que ligam, na ordem em que ligam ·
 *   Cpu: máquina de 16 palavras, em micropassos · Ribo: código genético e leitura de três em três.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const CASA = ['unidade', 'dezena', 'centena', 'milhar', 'dezena de milhar', 'centena de milhar', 'milhão', 'dezena de milhão', 'centena de milhão'], casa = (c) => CASA[c] || 'casa ' + (c + 1);

  /* ═════════ ÁBACO ═════════ */
  /** cols[0] = unidade. Devolve { P: [{c, v, txt, cols}], cols, r, resto, qi } — um item por haste mexida */
  function passos(op, a, b, n) {
    n = n || 13; a = Math.max(0, Math.trunc(+a) || 0); b = Math.max(0, Math.trunc(+b) || 0); const cols = Array(n).fill(0), P = [], put = (c, v, txt) => { cols[c] = v; P.push({ c, v, txt, cols: cols.slice() }); }, dig = (v) => String(v).split('').reverse().map(Number);
    const soma = (c, d, pre) => { if (!d || c >= n) return; const v = cols[c], t = v + d; pre = pre || ''; if (t < 10) { put(c, t, pre + (v < 5 && t >= 5 && d < 5 ? `Faltam contas de 1 na ${casa(c)}: desça a conta de 5 e tire ${5 - d}. ${v} + ${d} = ${t}.` : `Some ${d} na ${casa(c)}: ${v} + ${d} = ${t}.`)); } else { put(c, t - 10, pre + `${v} + ${d} passa de 9 na ${casa(c)}: tire ${10 - d} (o que falta para 10) e fica ${t - 10}.`); soma(c + 1, 1, 'Vai um. '); } };
    const sub = (c, d, pre) => { if (!d || c >= n) return; const v = cols[c]; pre = pre || ''; if (v >= d) put(c, v - d, pre + `Tire ${d} da ${casa(c)}: ${v} − ${d} = ${v - d}.`); else { put(c, v + 10 - d, pre + `Na ${casa(c)} há só ${v}, menos que ${d}: pegue 10 da casa vizinha e devolva ${10 - d}. Fica ${v + 10 - d}.`); sub(c + 1, 1, 'Pague o empréstimo. '); } };
    if (op === '+' || op === '-') { if (op === '-' && b > a) return { P: [], cols, r: a - b, erro: 'O ábaco não mostra número negativo: o primeiro número precisa ser maior ou igual ao segundo.' }; dig(a).forEach((d, c, L) => { const k = L.length - 1 - c; if (L[k]) put(k, L[k], `Marque ${L[k]} na ${casa(k)}.`); }); const L = dig(b); for (let k = L.length - 1; k >= 0; k--) (op === '+' ? soma : sub)(k, L[k]); return { P, cols, r: op === '+' ? a + b : a - b }; }
    if (op === '*') { const A = dig(a), B = dig(b); for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) { const p = A[i] * B[j]; if (!p) continue; const pre = `${A[i]} × ${B[j]} = ${p}. `; soma(i + j + 1, Math.floor(p / 10), pre); soma(i + j, p % 10, p > 9 ? '' : pre); } return { P, cols, r: a * b }; }
    if (!b) return { P: [], cols, r: 0, erro: 'Não existe divisão por zero.' };
    const Q = Math.floor(a / b), tq = String(Q).length, qi = n - tq; dig(a).slice().forEach((d, c, L) => { const k = L.length - 1 - c; if (L[k]) put(k, L[k], `Marque ${L[k]} na ${casa(k)}.`); }); const Bd = dig(b); let r = a;
    for (let e = tq - 1; e >= 0; e--) { const q = Math.floor(r / (b * Math.pow(10, e))); if (!q) continue; put(qi + e, q, `${b * Math.pow(10, e)} cabe ${q} ${q > 1 ? 'vezes' : 'vez'} em ${r}: anote ${q} à esquerda.`); for (let j = Bd.length - 1; j >= 0; j--) { const p = q * Bd[j]; if (!p) continue; const pre = `${q} × ${Bd[j]} = ${p}. `; sub(e + j + 1, Math.floor(p / 10), pre); sub(e + j, p % 10, p > 9 ? '' : pre); } r -= q * b * Math.pow(10, e); }
    return { P, cols, r: Q, resto: r, qi };
  }
  /** contas encostadas na barra central para o algarismo v: [de cima, de baixo] */
  const contas = (M, v) => (M.sup ? [v >= 5 ? 1 : 0, v % 5] : [0, v]);
  const valorConta = (M, s, i) => s * 5 + i, valor = (cols) => cols.reduce((s, v, i) => s + v * Math.pow(10, i), 0);

  /* ═════════ MÁQUINA DE TURING ═════════  regra: estado → símbolo → [escreve, anda (E, D ou P), próximo estado] ; '_' = casa em branco */
  const PROG = {
    inc: { nome: 'Somar 1 em binário', entrada: '1011', pos: 0, info: 'Vai até o fim do número, volta trocando 1 por 0 e para no primeiro 0, que vira 1.', q0: 'A', R: { A: { 0: ['0', 'D', 'A'], 1: ['1', 'D', 'A'], _: ['_', 'E', 'B'] }, B: { 1: ['0', 'E', 'B'], 0: ['1', 'P', 'FIM'], _: ['1', 'P', 'FIM'] } }, E: { A: 'procurar o fim do número', B: 'somar 1 com vai-um' } },
    soma: { nome: 'Somar em palitos (unário)', entrada: '111+11', pos: 0, info: 'Cada 1 é um palito. O + vira 1, e um palito sobra no fim: basta apagá-lo.', q0: 'A', R: { A: { 1: ['1', 'D', 'A'], '+': ['1', 'D', 'B'] }, B: { 1: ['1', 'D', 'B'], _: ['_', 'E', 'C'] }, C: { 1: ['_', 'P', 'FIM'] } }, E: { A: 'procurar o sinal +', B: 'ir até o fim', C: 'apagar o palito que sobrou' } },
    par: { nome: 'Conferir paridade', entrada: '110101', pos: 0, info: 'Conta se há um número par de 1s e escreve no fim o bit que falta: o mesmo truque que denuncia erro de transmissão.', q0: 'P', R: { P: { 0: ['0', 'D', 'P'], 1: ['1', 'D', 'I'], _: ['0', 'P', 'FIM'] }, I: { 0: ['0', 'D', 'I'], 1: ['1', 'D', 'P'], _: ['1', 'P', 'FIM'] } }, E: { P: 'até aqui, quantidade par de 1s', I: 'até aqui, quantidade ímpar de 1s' } },
    copia: { nome: 'Copiar uma fila de palitos', entrada: '111', pos: 0, info: 'Marca um palito com x, corre até o fim, escreve outro e volta. Mostra como uma máquina tão simples lembra onde parou: anotando na própria fita.', q0: 'A', R: { A: { 1: ['x', 'D', 'B'], _: ['_', 'E', 'E'] }, B: { 1: ['1', 'D', 'B'], _: ['_', 'D', 'C'] }, C: { 1: ['1', 'D', 'C'], _: ['1', 'E', 'D'] }, D: { 1: ['1', 'E', 'D'], _: ['_', 'E', 'D2'] }, D2: { 1: ['1', 'E', 'D2'], x: ['x', 'D', 'A'] }, E: { x: ['1', 'E', 'E'], _: ['_', 'P', 'FIM'] } }, E: { A: 'pegar o próximo palito', B: 'sair do original', C: 'chegar ao fim da cópia', D: 'voltar pela cópia', D2: 'voltar pelo original até o x', E: 'desfazer as marcas' } },
    pal: { nome: 'Ver se é palíndromo', entrada: '10101', pos: 0, info: 'Compara a primeira casa com a última, apaga as duas e repete. Termina com 1 (é igual de trás para a frente) ou 0.', q0: 'A', R: { A: { 0: ['_', 'D', 'Z'], 1: ['_', 'D', 'U'], _: ['1', 'P', 'FIM'] }, Z: { 0: ['0', 'D', 'Z'], 1: ['1', 'D', 'Z'], _: ['_', 'E', 'Z2'] }, U: { 0: ['0', 'D', 'U'], 1: ['1', 'D', 'U'], _: ['_', 'E', 'U2'] }, Z2: { 0: ['_', 'E', 'V'], 1: ['_', 'E', 'N'], _: ['1', 'P', 'FIM'] }, U2: { 1: ['_', 'E', 'V'], 0: ['_', 'E', 'N'], _: ['1', 'P', 'FIM'] }, V: { 0: ['0', 'E', 'V'], 1: ['1', 'E', 'V'], _: ['_', 'D', 'A'] }, N: { 0: ['_', 'E', 'N'], 1: ['_', 'E', 'N'], _: ['0', 'P', 'FIM'] } }, E: { A: 'ler a ponta esquerda', Z: 'levar o 0 até a outra ponta', U: 'levar o 1 até a outra ponta', Z2: 'conferir se é 0', U2: 'conferir se é 1', V: 'voltar ao começo', N: 'não é: apagar o resto' } },
    castor: { nome: 'Castor ocupado de 3 estados', entrada: '', pos: 0, info: 'Com 3 estados e fita em branco, nenhuma máquina que para escreve mais que seis 1s. Não existe programa que calcule esse recorde para qualquer número de estados.', q0: 'A', R: { A: { _: ['1', 'D', 'B'], 1: ['1', 'D', 'FIM'] }, B: { _: ['_', 'D', 'C'], 1: ['1', 'D', 'B'] }, C: { _: ['1', 'E', 'C'], 1: ['1', 'E', 'A'] } }, E: { A: 'estado A', B: 'estado B', C: 'estado C' } },
  };
  const novaT = (prog, ent) => { const p = PROG[prog] || PROG.inc, F = {}; String(ent == null ? p.entrada : ent).split('').forEach((c, i) => { if (c !== '_' && c !== ' ') F[i] = c; }); return { F, pos: p.pos, q: p.q0, n: 0 }; };
  const lerT = (m, i) => m.F[i] || '_', regraT = (prog, m) => { const r = (PROG[prog] || PROG.inc).R[m.q]; return (r && r[lerT(m, m.pos)]) || null; };
  function passoT(prog, m) { const r = regraT(prog, m); if (!r) return null; const F = Object.assign({}, m.F); if (r[0] === '_') delete F[m.pos]; else F[m.pos] = r[0]; return { F, pos: m.pos + (r[1] === 'D' ? 1 : r[1] === 'E' ? -1 : 0), q: r[2], n: m.n + 1 }; }
  const textoT = (m) => { const k = Object.keys(m.F).map(Number); if (!k.length) return ''; let s = ''; for (let i = Math.min(...k); i <= Math.max(...k); i++) s += lerT(m, i); return s; };

  /* ═════════ ULA DE RELÉS ═════════ */
  const OPS = [['+', 'A + B'], ['-', 'A − B'], ['&', 'A E B'], ['|', 'A OU B'], ['^', 'A OU-EXCLUSIVO B'], ['~', 'NÃO A']];
  /** L[bit] = { a, b, p, g, c, s } com a onda (instante) em que cada relé fecha; bandeiras zero, negativo, vai-um e estouro */
  function ula(a, b, op, n) {
    n = n || 4; const m = (1 << n) - 1, sub = op === '-' ? 1 : 0, ar = op === '+' || op === '-'; a &= m; b &= m; const L = []; let c = sub, on = 3, cAnt = 0; for (let i = 0; i < n; i++) { const x = (a >> i) & 1, y0 = (b >> i) & 1, y = y0 ^ sub, p = x ^ y, g = x & y, ce = ar ? c : 0; let s; if (ar) s = p ^ c; else s = op === '&' ? g : op === '|' ? p | g : op === '^' ? p : x ^ 1; cAnt = c; const cs = ar ? (g | (p & c)) : 0; L.push({ a: x, b: y0, y, p, g, c: ce, s, cs, oa: 0, ob: 0, op: 1, og: 1, oc: ar ? 2 + i : 9, os: ar ? 3 + i : 2 }); c = cs; if (ar) on = 4 + i; }
    const r = L.reduce((q, l, i) => q | (l.s << i), 0), sinal = (v) => (v >> (n - 1) ? v - (1 << n) : v); return { a, b, op, n, L, r, ondas: ar ? on + 1 : 4, C: ar ? c : 0, Z: r === 0 ? 1 : 0, N: r >> (n - 1), V: ar ? c ^ cAnt : 0, sinal: sinal(r), sa: sinal(a), sb: sinal(b) };
  }
  const bin = (v, n) => (v >>> 0).toString(2).padStart(n || 4, '0').slice(-(n || 4));

  /* ═════════ MÁQUINA DE VON NEUMANN ═════════  16 palavras de 8 bits: 4 da ordem e 4 do endereço */
  const ORD = { 0: ['PARE', 'parar'], 1: ['CARREGUE', 'copiar da memória para o acumulador'], 2: ['SOME', 'somar a memória ao acumulador'], 3: ['SUBTRAIA', 'subtrair a memória do acumulador'], 4: ['GUARDE', 'copiar o acumulador para a memória'], 5: ['SALTE', 'continuar em outro endereço'], 6: ['SALTE SE ZERO', 'saltar só se o acumulador for 0'], 7: ['MOSTRE', 'mandar o acumulador para a saída'] };
  const PC = { soma: ['Somar dois números', [0x1E, 0x2F, 0x4D, 0x70, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 28, 14]], conta: ['Contagem regressiva', [0x1F, 0x70, 0x66, 0x3E, 0x4F, 0x50, 0x00, 0, 0, 0, 0, 0, 0, 0, 1, 5]], mult: ['Multiplicar somando (6 × 7)', [0x1E, 0x69, 0x3C, 0x4E, 0x1D, 0x2F, 0x4D, 0x50, 0, 0x1D, 0x70, 0x00, 1, 0, 6, 7]] };
  const novaC = (k) => ({ M: (PC[k] || PC.soma)[1].slice(), PC: 0, REM: 0, RDM: 0, RI: 0, AC: 0, S: [], fase: 0, fim: false, n: 0, ev: null });
  /** um micropasso: muda c e devolve { txt, de, para, v, end } para o desenho */
  function micro(c) {
    if (c.fim) return null; const op = c.RI >> 4, ad = c.RI & 15; let e;
    if (c.fase === 0) { c.REM = c.PC; e = { txt: `Buscar: o contador de programa diz que a próxima ordem está no endereço ${c.PC}.`, de: 'PC', para: 'REM', v: c.PC, end: c.PC }; c.fase = 1; }
    else if (c.fase === 1) { c.RDM = c.M[c.REM]; e = { txt: `A memória entrega o conteúdo do endereço ${c.REM}: ${bin(c.RDM, 8)}.`, de: 'M', para: 'RDM', v: c.RDM, end: c.REM }; c.fase = 2; }
    else if (c.fase === 2) { c.RI = c.RDM; c.PC = (c.PC + 1) & 15; const o = ORD[c.RI >> 4] || ORD[0]; e = { txt: `Decodificar: ${bin(c.RI >> 4, 4)} quer dizer ${o[0]}${(c.RI >> 4) && (c.RI >> 4) !== 7 ? ', endereço ' + (c.RI & 15) : ''}. O contador já aponta para ${c.PC}.`, de: 'RDM', para: 'RI', v: c.RI }; c.fase = 3; }
    else if (c.fase === 3) {
      if (op === 0 || !ORD[op]) { c.fim = true; e = { txt: 'PARE: o relógio deixa de avançar.', de: 'RI', para: 'UC', v: 0 }; c.fase = 0; c.n++; }
      else if (op <= 4) { c.REM = ad; e = { txt: `Executar: pedir à memória o endereço ${ad}, que veio dentro da ordem.`, de: 'RI', para: 'REM', v: ad, end: ad }; c.fase = 4; }
      else if (op === 5) { c.PC = ad; e = { txt: `SALTE: o contador passa a ${ad}. É assim que se faz uma repetição.`, de: 'RI', para: 'PC', v: ad }; c.fase = 0; c.n++; }
      else if (op === 6) { const z = c.AC === 0; if (z) c.PC = ad; e = { txt: z ? `O acumulador é 0: saltar para ${ad}.` : `O acumulador é ${c.AC}, não é 0: seguir em frente.`, de: 'AC', para: 'PC', v: z ? ad : c.PC }; c.fase = 0; c.n++; }
      else { c.S = c.S.concat(c.AC); e = { txt: `MOSTRE: a saída recebe ${c.AC}.`, de: 'AC', para: 'S', v: c.AC }; c.fase = 0; c.n++; }
    } else if (c.fase === 4) { if (op === 4) { c.RDM = c.AC; e = { txt: `O acumulador (${c.AC}) vai para o registrador de dados.`, de: 'AC', para: 'RDM', v: c.AC }; } else { c.RDM = c.M[c.REM]; e = { txt: `A memória entrega o dado do endereço ${c.REM}: ${c.RDM}.`, de: 'M', para: 'RDM', v: c.RDM, end: c.REM }; } c.fase = 5; }
    else { const a = c.AC; if (op === 1) { c.AC = c.RDM; e = { txt: `O acumulador recebe ${c.AC}.`, de: 'RDM', para: 'AC', v: c.AC }; } else if (op === 4) { c.M = c.M.slice(); c.M[c.REM] = c.RDM; e = { txt: `O endereço ${c.REM} da memória passa a guardar ${c.RDM}.`, de: 'RDM', para: 'M', v: c.RDM, end: c.REM, grava: true }; } else { c.AC = (op === 2 ? a + c.RDM : a - c.RDM) & 255; e = { txt: `A ULA faz ${a} ${op === 2 ? '+' : '−'} ${c.RDM} = ${c.AC} e devolve ao acumulador.`, de: 'ULA', para: 'AC', v: c.AC, op: op === 2 ? '+' : '−', a, b: c.RDM }; } c.fase = 0; c.n++; }
    c.ev = e; return e;
  }
  const lerOrdem = (w) => { const o = ORD[w >> 4]; return o ? o[0] + ((w >> 4) && (w >> 4) !== 7 ? ' ' + (w & 15) : '') : '?'; };

  /* ═════════ RIBOSSOMO ═════════ */
  const AA = 'FFLLSSSSYY**CC*WLLLLPPPPHHQQRRRRIIIMTTTTNNKKSSRRVVVVAAAADDEEGGGG', B4 = 'UCAG', NAA = { F: ['Fen', 'fenilalanina'], L: ['Leu', 'leucina'], S: ['Ser', 'serina'], Y: ['Tir', 'tirosina'], C: ['Cis', 'cisteína'], W: ['Trp', 'triptofano'], P: ['Pro', 'prolina'], H: ['His', 'histidina'], Q: ['Gln', 'glutamina'], R: ['Arg', 'arginina'], I: ['Ile', 'isoleucina'], M: ['Met', 'metionina'], T: ['Tre', 'treonina'], N: ['Asn', 'asparagina'], K: ['Lis', 'lisina'], V: ['Val', 'valina'], A: ['Ala', 'alanina'], D: ['Asp', 'ácido aspártico'], E: ['Glu', 'ácido glutâmico'], G: ['Gli', 'glicina'], '*': ['PARE', 'fim'] };
  const aa = (cod) => { const i = [0, 1, 2].map((k) => B4.indexOf(cod[k])); return i.some((q) => q < 0) ? null : AA[i[0] * 16 + i[1] * 4 + i[2]]; }, par = { A: 'U', U: 'A', C: 'G', G: 'C' }, corAA = (a) => (a === '*' ? '#ef4444' : 'hsl(' + ('FLSYCWPHQRIMTNKVADEG'.indexOf(a) * 137.5 % 360) + ',62%,58%)');
  const limpaRNA = (s) => String(s || '').toUpperCase().replace(/T/g, 'U').replace(/[^UCAG]/g, '').slice(0, 90);
  /** acha o AUG e devolve { ini, cod: [códons até a parada], para: índice do códon de parada ou −1 } */
  function lerRNA(s) { s = limpaRNA(s); const ini = s.indexOf('AUG'), cod = []; let para = -1; if (ini >= 0) for (let i = ini; i + 3 <= s.length; i += 3) { const c = s.slice(i, i + 3); cod.push(c); if (aa(c) === '*') { para = cod.length - 1; break; } } return { s, ini, cod, para }; }
  const RNA = { curto: ['Peça curta', 'GCAUGGCUAAAGGUUGGUAA'], oxi: ['Ocitocina (9 aminoácidos)', 'AUGUGCUACAUCCAGAACUGCCCCCUGGGCUGA'], sem: ['Sem fim: falta o códon de parada', 'GGAUGUUUCCGAAACUGGCA'] };
  window.LogicaComp376 = { Abaco: { passos, contas, valorConta, valor, casa }, Turing: { PROG, nova: novaT, ler: lerT, regra: regraT, passo: passoT, texto: textoT }, Ula: { OPS, calc: ula, bin }, Cpu: { ORD, PROG: PC, nova: novaC, micro, ler: lerOrdem }, Ribo: { AA: NAA, aa, par, cor: corAA, limpa: limpaRNA, ler: lerRNA, RNA } };
})();
