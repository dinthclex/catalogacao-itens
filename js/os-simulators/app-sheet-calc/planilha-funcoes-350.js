/* =====================================================================================================================
 * js/os-simulators/app-sheet-calc/planilha-funcoes-350.js — [350ª rodada] MAIS FÓRMULAS NA PLANILHA E AJUDA AO DIGITAR COMO NO GOOGLE PLANILHAS
 * (window.PlanilhaFuncoes350)
 *
 * Pedido literal: "Torne o app 'Planilha' com mais fórmulas e funcionais e com a sistemática de ajuda ao escrever a função como no Google
 * Sheets."
 *
 * O que faz:
 *  • ~95 funções novas (nomes em português, como no Excel/Calc/Planilhas em pt-BR, e os nomes em inglês): busca e referência (PROCV, PROCH,
 *    PROCX, ÍNDICE, CORRESP, ESCOLHER, LINS, COLS), condicionais (SES, PARÂMETRO, SOMASES, CONT.SES, MÉDIASE, MÉDIASES, MÁXIMOSES,
 *    MÍNIMOSES, XOU), matemática (ARREDONDAR.PARA.CIMA/BAIXO, TRUNCAR, SINAL, EXP, LN, LOG, LOG10, MDC, MMC, FATORIAL, PAR, ÍMPAR,
 *    ALEATÓRIO, ALEATÓRIOENTRE, SOMARPRODUTO, SOMAQUAD, QUOCIENTE, MARRED, TETO, PISO, RADIANOS, GRAUS, SEN, COS, TAN…), estatística (MED,
 *    MODO, DESVPAD, DESVPADP, VAR, VARP, MAIOR, MENOR, ORDEM, CONT.SE já existia), texto (ESQUERDA, DIREITA, EXT.TEXTO, ARRUMAR, SUBSTITUIR,
 *    MUDAR, LOCALIZAR, PROCURAR, REPT, TEXTO, VALOR, PRI.MAIÚSCULA, UNIRTEXTO, EXATO, CARACT, CÓDIGO, NÚM.CARACT já existia), data e hora
 *    (DATA, ANO, MÊS, DIA, HORA, MINUTO, SEGUNDO, DIA.DA.SEMANA, DIAS, DATADIF, FIMMÊS, DATAM, DIATRABALHOTOTAL, NÚMSEMANA), informação
 *    (ÉCÉL.VAZIA, ÉNÚM, ÉTEXTO, ÉERRO, ÉERROS, ÉLÓGICO, NÃO.DISP, TIPO) e finanças (PGTO, VP, VF, VPL, NPER, TAXA).
 *    Datas: aceita "dd/mm/aaaa" (e o número de série do Excel/Planilhas) e devolve "dd/mm/aaaa".
 *  • AJUDA AO DIGITAR (célula ou barra fx, começando com "="): lista das funções que começam com o que foi digitado (nome + sintaxe +
 *    resumo; ↑ ↓ escolhem, Tab/Enter completa com "NOME("); dentro dos parênteses, o cartão da função com o argumento atual em destaque, a
 *    descrição de cada argumento e um exemplo (Esc fecha; F1 abre/fecha o cartão). Botão "ƒ Funções" na barra fx: todas por categoria, com
 *    busca; clicar insere.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.PlanilhaFuncoes350 || !window.SheetCalc || !SheetCalc.Formula || !SheetCalc.Formula.FUN) return;
  const F = SheetCalc.Formula, FUN = F.FUN, Erro = F.Erro, num = F.paraNum, txt = F.paraTxt, bool = F.paraBool, nums = F.numeros, plano = F.plano, crit = F.criterio, v1 = F.val1, ehNum = F.ehNum, sa = F.semAcento;
  const E = (c) => new Erro(c);
  const arr = (v) => (Array.isArray(v) ? v : [v]);
  const forma = (v) => (Array.isArray(v) ? { L: v.lin || v.length, C: v.col || 1, v } : { L: 1, C: 1, v: [v] });
  const cel = (m, r, c) => m.v[r * m.C + c];
  const igual = (a, b) => (ehNum(a) && ehNum(b) ? a === b : sa(txt(a == null ? '' : a)) === sa(txt(b == null ? '' : b)));
  const arg = (a, i, d) => (a[i] ? a[i]() : d);
  const numsSemErro = (v) => arr(v).filter(ehNum);

  // ─────────────────────────── datas ("dd/mm/aaaa" ⇄ número de série 1900) ───────────────────────────
  const BASE = Date.UTC(1899, 11, 30), DIA = 86400000;
  function paraData(v) {
    v = v1(v); if (v instanceof Erro) throw v;
    if (typeof v === 'number') return new Date(BASE + Math.round(v * DIA));
    const s = String(v == null ? '' : v).trim(); let m = /^(\d{1,2})\/(\d{1,2})\/(\d{2,4})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(s);
    if (m) { let a = +m[3]; if (a < 100) a += a < 50 ? 2000 : 1900; return new Date(Date.UTC(a, +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0))); }
    m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s); if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
    const n = F.numeroBR(s); if (n != null) return new Date(BASE + Math.round(n * DIA));
    throw E('#VALOR!');
  }
  const serie = (d) => (d.getTime() - BASE) / DIA;
  const dataTxt = (d) => String(d.getUTCDate()).padStart(2, '0') + '/' + String(d.getUTCMonth() + 1).padStart(2, '0') + '/' + d.getUTCFullYear();
  const fimMes = (a, m) => new Date(Date.UTC(a, m + 1, 0));

  // ─────────────────────────── busca ───────────────────────────
  function procurarEm(valor, lista, aprox) {
    if (!aprox) { for (let i = 0; i < lista.length; i++) if (igual(lista[i], valor)) return i; const s = typeof valor === 'string' && /[*?]/.test(valor) ? new RegExp('^' + sa(valor).replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$') : null; if (s) for (let i = 0; i < lista.length; i++) if (s.test(sa(txt(lista[i])))) return i; return -1; }
    let best = -1; for (let i = 0; i < lista.length; i++) { const x = lista[i]; if (x === '' || x == null) continue; const menor = ehNum(valor) && ehNum(x) ? x <= valor : sa(txt(x)) <= sa(txt(valor)); if (menor) best = i; else break; } return best;
  }
  const NOVAS = {
    /* busca e referência */
    PROCV: (a) => { const valor = v1(a[0]()), m = forma(a[1]()), c = Math.floor(num(a[2]())) - 1, aprox = a[3] ? bool(a[3]()) : true; if (c < 0 || c >= m.C) throw E('#REF!'); const col0 = []; for (let r = 0; r < m.L; r++) col0.push(cel(m, r, 0)); const i = procurarEm(valor, col0, aprox); if (i < 0) throw E('#N/D'); return cel(m, i, c); },
    PROCH: (a) => { const valor = v1(a[0]()), m = forma(a[1]()), r = Math.floor(num(a[2]())) - 1, aprox = a[3] ? bool(a[3]()) : true; if (r < 0 || r >= m.L) throw E('#REF!'); const lin0 = []; for (let c = 0; c < m.C; c++) lin0.push(cel(m, 0, c)); const i = procurarEm(valor, lin0, aprox); if (i < 0) throw E('#N/D'); return cel(m, r, i); },
    PROCX: (a) => { const valor = v1(a[0]()), lb = arr(a[1]()), lr = forma(a[2]()), se = a[3] ? a[3]() : null; const i = procurarEm(valor, lb, false); if (i < 0) { if (se != null && se !== '') return v1(se); throw E('#N/D'); } return lr.C > 1 && lr.L === 1 ? cel(lr, 0, i) : lr.v[i]; },
    INDICE: (a) => { const m = forma(a[0]()); let r = a[1] ? Math.floor(num(a[1]())) : 1, c = a[2] ? Math.floor(num(a[2]())) : 1; if (m.L === 1 && !a[2]) { c = r; r = 1; } if (r < 1 || c < 1 || r > m.L || c > m.C) throw E('#REF!'); return cel(m, r - 1, c - 1); },
    CORRESP: (a) => { const valor = v1(a[0]()), L = arr(a[1]()), t = a[2] ? num(a[2]()) : 1; let i; if (t === 0) i = procurarEm(valor, L, false); else if (t > 0) i = procurarEm(valor, L, true); else { i = -1; for (let k = 0; k < L.length; k++) { const x = L[k]; if (ehNum(x) && ehNum(valor) ? x >= valor : sa(txt(x)) >= sa(txt(valor))) i = k; else break; } } if (i < 0) throw E('#N/D'); return i + 1; },
    ESCOLHER: (a) => { const i = Math.floor(num(a[0]())); if (i < 1 || i >= a.length) throw E('#VALOR!'); return v1(a[i]()); },
    LINS: (a) => forma(a[0]()).L, COLS: (a) => forma(a[0]()).C,
    /* condicionais */
    SES: (a) => { for (let i = 0; i + 1 < a.length; i += 2) if (bool(a[i]())) return v1(a[i + 1]()); throw E('#N/D'); },
    PARAMETRO: (a) => { const v = v1(a[0]()); let i = 1; for (; i + 1 < a.length; i += 2) if (igual(v, v1(a[i]()))) return v1(a[i + 1]()); if (i < a.length) return v1(a[i]()); throw E('#N/D'); },
    XOU: (a) => plano(a).filter((x) => bool(x)).length % 2 === 1,
    SOMASES: (a) => { const s = arr(a[0]()); const cs = []; for (let i = 1; i + 1 < a.length; i += 2) cs.push([arr(a[i]()), crit(v1(a[i + 1]()))]); let t = 0; s.forEach((x, k) => { if (ehNum(x) && cs.every(([L, f]) => f(L[k]))) t += x; }); return t; },
    'CONT.SES': (a) => { const cs = []; for (let i = 0; i + 1 < a.length; i += 2) cs.push([arr(a[i]()), crit(v1(a[i + 1]()))]); if (!cs.length) return 0; let n = 0; cs[0][0].forEach((x, k) => { if (cs.every(([L, f]) => !(L[k] instanceof Erro) && f(L[k]))) n++; }); return n; },
    MEDIASE: (a) => { const v = arr(a[0]()), f = crit(v1(a[1]())), s = a[2] ? arr(a[2]()) : v; const L = []; v.forEach((x, k) => { if (!(x instanceof Erro) && f(x) && ehNum(s[k])) L.push(s[k]); }); if (!L.length) throw E('#DIV/0!'); return L.reduce((p, q) => p + q, 0) / L.length; },
    MEDIASES: (a) => { const s = arr(a[0]()), cs = []; for (let i = 1; i + 1 < a.length; i += 2) cs.push([arr(a[i]()), crit(v1(a[i + 1]()))]); const L = s.filter((x, k) => ehNum(x) && cs.every(([M, f]) => f(M[k]))); if (!L.length) throw E('#DIV/0!'); return L.reduce((p, q) => p + q, 0) / L.length; },
    MAXIMOSES: (a) => { const s = arr(a[0]()), cs = []; for (let i = 1; i + 1 < a.length; i += 2) cs.push([arr(a[i]()), crit(v1(a[i + 1]()))]); const L = s.filter((x, k) => ehNum(x) && cs.every(([M, f]) => f(M[k]))); return L.length ? Math.max(...L) : 0; },
    MINIMOSES: (a) => { const s = arr(a[0]()), cs = []; for (let i = 1; i + 1 < a.length; i += 2) cs.push([arr(a[i]()), crit(v1(a[i + 1]()))]); const L = s.filter((x, k) => ehNum(x) && cs.every(([M, f]) => f(M[k]))); return L.length ? Math.min(...L) : 0; },
    /* matemática */
    'ARREDONDAR.PARA.CIMA': (a) => { const f = Math.pow(10, a[1] ? num(a[1]()) : 0), x = num(a[0]()); return Math.sign(x) * Math.ceil(Math.abs(x) * f - 1e-9) / f; },
    'ARREDONDAR.PARA.BAIXO': (a) => { const f = Math.pow(10, a[1] ? num(a[1]()) : 0), x = num(a[0]()); return Math.sign(x) * Math.floor(Math.abs(x) * f + 1e-9) / f; },
    TRUNCAR: (a) => { const f = Math.pow(10, a[1] ? num(a[1]()) : 0); return Math.trunc(num(a[0]()) * f) / f; },
    SINAL: (a) => Math.sign(num(a[0]())), EXP: (a) => Math.exp(num(a[0]())),
    LN: (a) => { const x = num(a[0]()); if (x <= 0) throw E('#NUM!'); return Math.log(x); },
    LOG: (a) => { const x = num(a[0]()), b = a[1] ? num(a[1]()) : 10; if (x <= 0 || b <= 0 || b === 1) throw E('#NUM!'); return Math.log(x) / Math.log(b); },
    LOG10: (a) => { const x = num(a[0]()); if (x <= 0) throw E('#NUM!'); return Math.log10(x); },
    MDC: (a) => nums(a).map((x) => Math.floor(Math.abs(x))).reduce((p, q) => { while (q) [p, q] = [q, p % q]; return p; }, 0),
    MMC: (a) => nums(a).map((x) => Math.floor(Math.abs(x))).reduce((p, q) => { if (!p || !q) return 0; let x = p, y = q; while (y) [x, y] = [y, x % y]; return p / x * q; }, 1),
    FATORIAL: (a) => { const n = Math.floor(num(a[0]())); if (n < 0) throw E('#NUM!'); if (n > 170) throw E('#NUM!'); let r = 1; for (let i = 2; i <= n; i++) r *= i; return r; },
    PAR: (a) => { const x = num(a[0]()), s = Math.sign(x) || 1, c = Math.ceil(Math.abs(x)); return s * (c % 2 ? c + 1 : c); },
    IMPAR: (a) => { const x = num(a[0]()), s = Math.sign(x) || 1, c = Math.ceil(Math.abs(x)); return s * (c % 2 ? c : c + 1); },
    ALEATORIO: () => Math.random(),
    ALEATORIOENTRE: (a) => { const lo = Math.ceil(num(a[0]())), hi = Math.floor(num(a[1]())); if (hi < lo) throw E('#NUM!'); return lo + Math.floor(Math.random() * (hi - lo + 1)); },
    SOMARPRODUTO: (a) => { const Ls = a.map((f) => arr(f())); const n = Ls[0].length; if (Ls.some((L) => L.length !== n)) throw E('#VALOR!'); let t = 0; for (let i = 0; i < n; i++) { let p = 1; for (const L of Ls) p *= ehNum(L[i]) ? L[i] : 0; t += p; } return t; },
    SOMAQUAD: (a) => nums(a).reduce((s, x) => s + x * x, 0),
    QUOCIENTE: (a) => { const d = num(a[1]()); if (d === 0) throw E('#DIV/0!'); return Math.trunc(num(a[0]()) / d); },
    MARRED: (a) => { const m = num(a[1]()); if (m === 0) return 0; return Math.round(num(a[0]()) / m) * m; },
    TETO: (a) => { const x = num(a[0]()), m = a[1] ? Math.abs(num(a[1]())) : 1; return m ? Math.ceil(x / m - 1e-12) * m : 0; },
    PISO: (a) => { const x = num(a[0]()), m = a[1] ? Math.abs(num(a[1]())) : 1; return m ? Math.floor(x / m + 1e-12) * m : 0; },
    RADIANOS: (a) => num(a[0]()) * Math.PI / 180, GRAUS: (a) => num(a[0]()) * 180 / Math.PI,
    SEN: (a) => Math.sin(num(a[0]())), COS: (a) => Math.cos(num(a[0]())), TAN: (a) => Math.tan(num(a[0]())), ASEN: (a) => Math.asin(num(a[0]())), ACOS: (a) => Math.acos(num(a[0]())), ATAN: (a) => Math.atan(num(a[0]())),
    /* estatística */
    MED: (a) => { const n = nums(a).sort((p, q) => p - q); if (!n.length) throw E('#NUM!'); const m = n.length >> 1; return n.length % 2 ? n[m] : (n[m - 1] + n[m]) / 2; },
    MODO: (a) => { const n = nums(a), c = new Map(); let best = null, bc = 1; n.forEach((x) => { const k = (c.get(x) || 0) + 1; c.set(x, k); if (k > bc) { bc = k; best = x; } }); if (best == null) throw E('#N/D'); return best; },
    DESVPAD: (a) => Math.sqrt(NOVAS.VAR(a)), DESVPADP: (a) => Math.sqrt(NOVAS.VARP(a)),
    VAR: (a) => { const n = nums(a); if (n.length < 2) throw E('#DIV/0!'); const m = n.reduce((s, x) => s + x, 0) / n.length; return n.reduce((s, x) => s + (x - m) * (x - m), 0) / (n.length - 1); },
    VARP: (a) => { const n = nums(a); if (!n.length) throw E('#DIV/0!'); const m = n.reduce((s, x) => s + x, 0) / n.length; return n.reduce((s, x) => s + (x - m) * (x - m), 0) / n.length; },
    MAIOR: (a) => { const n = numsSemErro(a[0]()).sort((p, q) => q - p), k = Math.floor(num(a[1]())); if (k < 1 || k > n.length) throw E('#NUM!'); return n[k - 1]; },
    MENOR: (a) => { const n = numsSemErro(a[0]()).sort((p, q) => p - q), k = Math.floor(num(a[1]())); if (k < 1 || k > n.length) throw E('#NUM!'); return n[k - 1]; },
    ORDEM: (a) => { const x = num(a[0]()), n = numsSemErro(a[1]()), asc = a[2] ? num(a[2]()) !== 0 : false; if (n.indexOf(x) < 0) throw E('#N/D'); return 1 + n.filter((y) => (asc ? y < x : y > x)).length; },
    'CONT.SE.VAZIO': (a) => plano(a).filter((x) => x === '' || x == null).length,
    /* texto */
    ESQUERDA: (a) => txt(a[0]()).slice(0, a[1] ? Math.max(0, Math.floor(num(a[1]()))) : 1),
    DIREITA: (a) => { const s = txt(a[0]()), n = a[1] ? Math.max(0, Math.floor(num(a[1]()))) : 1; return n ? s.slice(-n) : ''; },
    'EXT.TEXTO': (a) => { const s = txt(a[0]()), i = Math.floor(num(a[1]())), n = Math.floor(num(a[2]())); if (i < 1 || n < 0) throw E('#VALOR!'); return s.substr(i - 1, n); },
    ARRUMAR: (a) => txt(a[0]()).replace(/\s+/g, ' ').trim(),
    SUBSTITUIR: (a) => { const s = txt(a[0]()), de = txt(a[1]()), para = txt(a[2]()); if (!de) return s; if (a[3]) { const n = Math.floor(num(a[3]())); let i = -1; for (let k = 0; k < n; k++) { i = s.indexOf(de, i + 1); if (i < 0) return s; } return s.slice(0, i) + para + s.slice(i + de.length); } return s.split(de).join(para); },
    MUDAR: (a) => { const s = txt(a[0]()), i = Math.floor(num(a[1]())), n = Math.floor(num(a[2]())); return s.slice(0, i - 1) + txt(a[3]()) + s.slice(i - 1 + n); },
    LOCALIZAR: (a) => { const i = sa(txt(a[1]())).indexOf(sa(txt(a[0]())), a[2] ? Math.floor(num(a[2]())) - 1 : 0); if (i < 0) throw E('#VALOR!'); return i + 1; },
    PROCURAR: (a) => { const i = txt(a[1]()).indexOf(txt(a[0]()), a[2] ? Math.floor(num(a[2]())) - 1 : 0); if (i < 0) throw E('#VALOR!'); return i + 1; },
    REPT: (a) => { const n = Math.floor(num(a[1]())); if (n < 0 || n > 10000) throw E('#VALOR!'); return txt(a[0]()).repeat(n); },
    TEXTO: (a) => { const v = v1(a[0]()), f = txt(arg(a, 1, '')); if (/^d{1,2}[/.-]m{1,2}[/.-]a{2,4}$/i.test(f) || /^dd\/mm\/(aaaa|yyyy)$/i.test(f)) return dataTxt(paraData(v)); const n = num(v), m = /^([^0#]*)([#0.,]+)(%?)(.*)$/.exec(f); if (!m) return F.fmtGeral(n); const dec = (m[2].split(',')[1] || '').length, mil = /\./.test(m[2].split(',')[0]); const x = m[3] ? n * 100 : n; return m[1] + x.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec, useGrouping: mil }) + m[3] + m[4]; },
    VALOR: (a) => { const v = v1(a[0]()); if (ehNum(v)) return v; const n = F.numeroBR(String(v).trim(), true); if (n == null) throw E('#VALOR!'); return n; },
    'PRI.MAIUSCULA': (a) => txt(a[0]()).toLowerCase().replace(/(^|[^\p{L}])(\p{L})/gu, (m, p, l) => p + l.toUpperCase()),
    UNIRTEXTO: (a) => { const sep = txt(a[0]()), ign = bool(a[1]()); const L = []; for (let i = 2; i < a.length; i++) arr(a[i]()).forEach((x) => { const t = txt(x); if (!(ign && t === '')) L.push(t); }); return L.join(sep); },
    EXATO: (a) => txt(a[0]()) === txt(a[1]()),
    CARACT: (a) => String.fromCharCode(Math.floor(num(a[0]()))), CODIGO: (a) => { const s = txt(a[0]()); if (!s) throw E('#VALOR!'); return s.charCodeAt(0); },
    /* data e hora */
    DATA: (a) => { const d = new Date(Date.UTC(Math.floor(num(a[0]())), Math.floor(num(a[1]())) - 1, Math.floor(num(a[2]())))); return dataTxt(d); },
    ANO: (a) => paraData(a[0]()).getUTCFullYear(), MES: (a) => paraData(a[0]()).getUTCMonth() + 1, DIA: (a) => paraData(a[0]()).getUTCDate(),
    HORA: (a) => paraData(a[0]()).getUTCHours(), MINUTO: (a) => paraData(a[0]()).getUTCMinutes(), SEGUNDO: (a) => paraData(a[0]()).getUTCSeconds(),
    'DIA.DA.SEMANA': (a) => { const d = paraData(a[0]()).getUTCDay(), t = a[1] ? Math.floor(num(a[1]())) : 1; return t === 2 ? ((d + 6) % 7) + 1 : t === 3 ? (d + 6) % 7 : d + 1; },
    DIAS: (a) => Math.round(serie(paraData(a[0]())) - serie(paraData(a[1]()))),
    DATADIF: (a) => { const d0 = paraData(a[0]()), d1 = paraData(a[1]()), u = sa(txt(a[2]())); if (d1 < d0) throw E('#NUM!'); if (u === 'D') return Math.round(serie(d1) - serie(d0)); let m = (d1.getUTCFullYear() - d0.getUTCFullYear()) * 12 + d1.getUTCMonth() - d0.getUTCMonth(); if (d1.getUTCDate() < d0.getUTCDate()) m--; if (u === 'M') return m; if (u === 'Y' || u === 'A') return Math.floor(m / 12); if (u === 'YM' || u === 'AM') return m % 12; throw E('#NUM!'); },
    FIMMES: (a) => { const d = paraData(a[0]()), n = Math.floor(num(arg(a, 1, 0))); return dataTxt(fimMes(d.getUTCFullYear(), d.getUTCMonth() + n)); },
    DATAM: (a) => { const d = paraData(a[0]()), n = Math.floor(num(a[1]())), y = d.getUTCFullYear(), m = d.getUTCMonth() + n, ult = fimMes(y, m).getUTCDate(); return dataTxt(new Date(Date.UTC(y, m, Math.min(d.getUTCDate(), ult)))); },
    DIATRABALHOTOTAL: (a) => { let d0 = serie(paraData(a[0]())), d1 = serie(paraData(a[1]())), s = 1; if (d1 < d0) { [d0, d1] = [d1, d0]; s = -1; } const fer = a[2] ? arr(a[2]()).filter((x) => x !== '' && x != null).map((x) => Math.round(serie(paraData(x)))) : []; let n = 0; for (let k = Math.round(d0); k <= Math.round(d1); k++) { const wd = new Date(BASE + k * DIA).getUTCDay(); if (wd !== 0 && wd !== 6 && fer.indexOf(k) < 0) n++; } return s * n; },
    NUMSEMANA: (a) => { const d = paraData(a[0]()), j1 = Date.UTC(d.getUTCFullYear(), 0, 1), dj = new Date(j1).getUTCDay(); return Math.floor((Math.round((d.getTime() - j1) / DIA) + dj) / 7) + 1; },
    /* informação */
    'ECEL.VAZIA': (a) => { const v = v1(a[0]()); return v === '' || v == null; }, ENUM: (a) => { try { return ehNum(v1(a[0]())); } catch (e) { return false; } }, ETEXTO: (a) => { try { const v = v1(a[0]()); return typeof v === 'string' && v !== ''; } catch (e) { return false; } },
    EERRO: (a) => { try { const v = v1(a[0]()); return v instanceof Erro && v.cod !== '#N/D'; } catch (e) { return e instanceof Erro && e.cod !== '#N/D'; } },
    EERROS: (a) => { try { return v1(a[0]()) instanceof Erro; } catch (e) { return e instanceof Erro; } },
    ENAO_DISP: (a) => { try { const v = v1(a[0]()); return v instanceof Erro && v.cod === '#N/D'; } catch (e) { return e instanceof Erro && e.cod === '#N/D'; } },
    ELOGICO: (a) => { try { return typeof v1(a[0]()) === 'boolean'; } catch (e) { return false; } },
    'NAO.DISP': () => { throw E('#N/D'); },
    TIPO: (a) => { let v; try { v = v1(a[0]()); } catch (e) { return 16; } return ehNum(v) ? 1 : typeof v === 'boolean' ? 4 : v instanceof Erro ? 16 : Array.isArray(v) ? 64 : 2; },
    /* finanças (taxa por período; tipo 0 = fim, 1 = início) */
    PGTO: (a) => { const i = num(a[0]()), n = num(a[1]()), vp = num(a[2]()), vf = a[3] ? num(a[3]()) : 0, t = a[4] ? num(a[4]()) : 0; if (!i) return -(vp + vf) / n; const p = Math.pow(1 + i, n); return -(vp * p + vf) * i / ((1 + i * t) * (p - 1)); },
    VP: (a) => { const i = num(a[0]()), n = num(a[1]()), pg = num(a[2]()), vf = a[3] ? num(a[3]()) : 0, t = a[4] ? num(a[4]()) : 0; if (!i) return -(pg * n + vf); const p = Math.pow(1 + i, n); return -(vf + pg * (1 + i * t) * (p - 1) / i) / p; },
    VF: (a) => { const i = num(a[0]()), n = num(a[1]()), pg = num(a[2]()), vp = a[3] ? num(a[3]()) : 0, t = a[4] ? num(a[4]()) : 0; if (!i) return -(vp + pg * n); const p = Math.pow(1 + i, n); return -(vp * p + pg * (1 + i * t) * (p - 1) / i); },
    VPL: (a) => { const i = num(a[0]()); let t = 0, k = 1; for (let j = 1; j < a.length; j++) arr(a[j]()).forEach((x) => { if (ehNum(x)) { t += x / Math.pow(1 + i, k); k++; } }); return t; },
    NPER: (a) => { const i = num(a[0]()), pg = num(a[1]()), vp = num(a[2]()), vf = a[3] ? num(a[3]()) : 0, t = a[4] ? num(a[4]()) : 0; if (!i) { if (!pg) throw E('#NUM!'); return -(vp + vf) / pg; } const z = pg * (1 + i * t) / i, r = (z - vf) / (z + vp); if (r <= 0) throw E('#NUM!'); return Math.log(r) / Math.log(1 + i); },
    TAXA: (a) => { const n = num(a[0]()), pg = num(a[1]()), vp = num(a[2]()), vf = a[3] ? num(a[3]()) : 0, t = a[4] ? num(a[4]()) : 0; let i = a[5] ? num(a[5]()) : 0.1; const f = (x) => { if (Math.abs(x) < 1e-12) return vp + pg * n + vf; const p = Math.pow(1 + x, n); return vp * p + pg * (1 + x * t) * (p - 1) / x + vf; }; for (let k = 0; k < 100; k++) { const y = f(i), d = (f(i + 1e-6) - y) / 1e-6; if (!d) break; const ni = i - y / d; if (Math.abs(ni - i) < 1e-10) return ni; i = ni; } throw E('#NUM!'); },
  };
  NOVAS['E.NAO.DISP'] = NOVAS.ENAO_DISP;
  Object.keys(NOVAS).forEach((k) => { if (!FUN[k]) FUN[k] = NOVAS[k]; });
  /* nomes com acento (o motor tira os acentos ao procurar) e os nomes em inglês */
  const ALIAS = { VLOOKUP: 'PROCV', HLOOKUP: 'PROCH', XLOOKUP: 'PROCX', INDEX: 'INDICE', MATCH: 'CORRESP', CHOOSE: 'ESCOLHER', ROWS: 'LINS', COLUMNS: 'COLS', IFS: 'SES', SWITCH: 'PARAMETRO', XOR: 'XOU', SUMIFS: 'SOMASES', COUNTIFS: 'CONT.SES', AVERAGEIF: 'MEDIASE', AVERAGEIFS: 'MEDIASES', MAXIFS: 'MAXIMOSES', MINIFS: 'MINIMOSES',
    ROUNDUP: 'ARREDONDAR.PARA.CIMA', ROUNDDOWN: 'ARREDONDAR.PARA.BAIXO', TRUNC: 'TRUNCAR', SIGN: 'SINAL', LOG: 'LOG', GCD: 'MDC', LCM: 'MMC', FACT: 'FATORIAL', EVEN: 'PAR', ODD: 'IMPAR', RAND: 'ALEATORIO', RANDBETWEEN: 'ALEATORIOENTRE', SUMPRODUCT: 'SOMARPRODUTO', SUMSQ: 'SOMAQUAD', QUOTIENT: 'QUOCIENTE', MROUND: 'MARRED', CEILING: 'TETO', FLOOR: 'PISO', RADIANS: 'RADIANOS', DEGREES: 'GRAUS', SIN: 'SEN', ASIN: 'ASEN',
    MEDIAN: 'MED', MODE: 'MODO', STDEV: 'DESVPAD', STDEVP: 'DESVPADP', VARIANCE: 'VAR', LARGE: 'MAIOR', SMALL: 'MENOR', RANK: 'ORDEM', LEFT: 'ESQUERDA', RIGHT: 'DIREITA', MID: 'EXT.TEXTO', TRIM: 'ARRUMAR', SUBSTITUTE: 'SUBSTITUIR', REPLACE: 'MUDAR', SEARCH: 'LOCALIZAR', FIND: 'PROCURAR', TEXT: 'TEXTO', VALUE: 'VALOR', PROPER: 'PRI.MAIUSCULA', TEXTJOIN: 'UNIRTEXTO', EXACT: 'EXATO', CHAR: 'CARACT', CODE: 'CODIGO',
    DATE: 'DATA', YEAR: 'ANO', MONTH: 'MES', DAY: 'DIA', HOUR: 'HORA', MINUTE: 'MINUTO', SECOND: 'SEGUNDO', WEEKDAY: 'DIA.DA.SEMANA', DAYS: 'DIAS', DATEDIF: 'DATADIF', EOMONTH: 'FIMMES', EDATE: 'DATAM', NETWORKDAYS: 'DIATRABALHOTOTAL', WEEKNUM: 'NUMSEMANA', ISBLANK: 'ECEL.VAZIA', ISNUMBER: 'ENUM', ISTEXT: 'ETEXTO', ISERR: 'EERRO', ISERROR: 'EERROS', ISNA: 'ENAO_DISP', ISLOGICAL: 'ELOGICO', NA: 'NAO.DISP', TYPE: 'TIPO',
    PMT: 'PGTO', PV: 'VP', FV: 'VF', NPV: 'VPL', NPER: 'NPER', RATE: 'TAXA', MAXIMOSE: 'MAXIMOSES' };
  Object.keys(ALIAS).forEach((k) => { if (!FUN[k] && FUN[ALIAS[k]]) FUN[k] = FUN[ALIAS[k]]; });
  F.FUNCOES = Object.keys(FUN);

  // ─────────────────────────── catálogo da ajuda (nome como aparece, categoria, argumentos, descrição, exemplo) ───────────────────────────
  /* argumento: 'nome' (obrigatório) | '[nome]' (opcional) | 'nome…' (repete); descrição de cada argumento depois de ':' */
  const CAT = [
    ['SOMA', 'Matemática', ['valor1: número, célula ou intervalo', '[valor2…]: mais valores'], 'Soma todos os números.', '=SOMA(A2:A10)'],
    ['MÉDIA', 'Estatística', ['valor1: número ou intervalo', '[valor2…]'], 'Média aritmética dos números (ignora texto e vazias).', '=MÉDIA(B2:B20)'],
    ['MÍN', 'Estatística', ['valor1', '[valor2…]'], 'O menor número.', '=MÍN(C2:C9)'], ['MÁX', 'Estatística', ['valor1', '[valor2…]'], 'O maior número.', '=MÁX(C2:C9)'],
    ['CONT.NÚM', 'Estatística', ['valor1', '[valor2…]'], 'Quantas células têm número.', '=CONT.NÚM(A:A)'], ['CONT.VALORES', 'Estatística', ['valor1', '[valor2…]'], 'Quantas células não estão vazias.', '=CONT.VALORES(A2:A50)'],
    ['CONT.VAZIO', 'Estatística', ['intervalo'], 'Quantas células estão vazias.', '=CONT.VAZIO(B2:B30)'],
    ['CONT.SE', 'Estatística', ['intervalo: onde procurar', 'critério: ex. ">10", "Sim", A1'], 'Conta as células que atendem ao critério.', '=CONT.SE(D2:D40;"Sim")'],
    ['CONT.SES', 'Estatística', ['intervalo1', 'critério1', '[intervalo2; critério2…]'], 'Conta as linhas que atendem a TODOS os critérios.', '=CONT.SES(B2:B40;"TI";C2:C40;">5")'],
    ['SOMASE', 'Matemática', ['intervalo: onde testar o critério', 'critério', '[intervalo_soma]: o que somar (padrão: o próprio intervalo)'], 'Soma o que atende ao critério.', '=SOMASE(A2:A20;"Papel";C2:C20)'],
    ['SOMASES', 'Matemática', ['intervalo_soma', 'intervalo1', 'critério1', '[intervalo2; critério2…]'], 'Soma o que atende a todos os critérios.', '=SOMASES(D2:D50;B2:B50;"Lab 1";C2:C50;">=10")'],
    ['MÉDIASE', 'Estatística', ['intervalo', 'critério', '[intervalo_média]'], 'Média do que atende ao critério.', '=MÉDIASE(B2:B30;"Ativo";C2:C30)'],
    ['MÉDIASES', 'Estatística', ['intervalo_média', 'intervalo1', 'critério1', '[intervalo2; critério2…]'], 'Média do que atende a todos os critérios.', '=MÉDIASES(C2:C30;A2:A30;"Sala 2")'],
    ['MÁXIMOSES', 'Estatística', ['intervalo_máx', 'intervalo1', 'critério1', '[…]'], 'Maior valor entre as linhas que atendem aos critérios.', '=MÁXIMOSES(C2:C30;B2:B30;"Monitor")'],
    ['MÍNIMOSES', 'Estatística', ['intervalo_mín', 'intervalo1', 'critério1', '[…]'], 'Menor valor entre as linhas que atendem aos critérios.', '=MÍNIMOSES(C2:C30;B2:B30;"Monitor")'],
    ['SE', 'Lógica', ['teste_lógico: ex. A2>10', 'valor_se_verdadeiro', '[valor_se_falso]'], 'Devolve um valor ou outro conforme o teste.', '=SE(C2>=7;"Aprovado";"Reprovado")'],
    ['SES', 'Lógica', ['teste1', 'valor1', '[teste2; valor2…]'], 'O valor do primeiro teste verdadeiro (vários SE de uma vez).', '=SES(A2>=90;"A";A2>=70;"B";VERDADEIRO;"C")'],
    ['PARÂMETRO', 'Lógica', ['expressão', 'caso1', 'valor1', '[caso2; valor2…]', '[padrão]'], 'Compara a expressão com cada caso e devolve o valor dele.', '=PARÂMETRO(B2;1;"Jan";2;"Fev";"?")'],
    ['SEERRO', 'Lógica', ['valor', 'valor_se_erro'], 'O valor, ou outro se ele der erro.', '=SEERRO(A2/B2;0)'],
    ['E', 'Lógica', ['lógico1', '[lógico2…]'], 'VERDADEIRO se todos forem verdadeiros.', '=E(A2>0;B2<10)'], ['OU', 'Lógica', ['lógico1', '[lógico2…]'], 'VERDADEIRO se algum for verdadeiro.', '=OU(A2="Sim";B2="Sim")'],
    ['NÃO', 'Lógica', ['lógico'], 'Inverte o valor lógico.', '=NÃO(A2)'], ['XOU', 'Lógica', ['lógico1', '[lógico2…]'], 'VERDADEIRO se um número ÍMPAR de argumentos for verdadeiro.', '=XOU(A2;B2)'],
    ['PROCV', 'Busca', ['valor_procurado', 'intervalo: a 1ª coluna é onde procura', 'índice_coluna: qual coluna devolver (1 = a 1ª)', '[aproximado]: FALSO = exato'], 'Procura na 1ª coluna e devolve o valor da coluna pedida na mesma linha.', '=PROCV("PAT-0042";A2:D200;3;FALSO)'],
    ['PROCH', 'Busca', ['valor_procurado', 'intervalo: a 1ª linha é onde procura', 'índice_linha', '[aproximado]'], 'Como o PROCV, mas na horizontal.', '=PROCH("Mar";A1:M3;2;FALSO)'],
    ['PROCX', 'Busca', ['valor_procurado', 'onde_procurar', 'o_que_devolver', '[se_não_achar]'], 'Procura numa lista e devolve o item correspondente da outra (exato).', '=PROCX(F2;A2:A99;C2:C99;"não achou")'],
    ['ÍNDICE', 'Busca', ['intervalo', 'linha', '[coluna]'], 'O valor na linha e coluna do intervalo.', '=ÍNDICE(A2:C20;5;2)'],
    ['CORRESP', 'Busca', ['valor_procurado', 'intervalo (uma linha ou coluna)', '[tipo]: 0 exato, 1 menor ou igual, -1 maior ou igual'], 'A posição do valor no intervalo.', '=CORRESP("Sala 3";A2:A30;0)'],
    ['ESCOLHER', 'Busca', ['índice', 'valor1', '[valor2…]'], 'O valor da posição índice.', '=ESCOLHER(2;"P";"M";"G")'],
    ['LINS', 'Busca', ['intervalo'], 'Número de linhas do intervalo.', '=LINS(A2:A20)'], ['COLS', 'Busca', ['intervalo'], 'Número de colunas do intervalo.', '=COLS(A1:F1)'],
    ['ARRED', 'Matemática', ['número', '[casas]'], 'Arredonda para as casas decimais.', '=ARRED(3,14159;2)'],
    ['ARREDONDAR.PARA.CIMA', 'Matemática', ['número', '[casas]'], 'Arredonda sempre para cima (longe do zero).', '=ARREDONDAR.PARA.CIMA(2,1)'],
    ['ARREDONDAR.PARA.BAIXO', 'Matemática', ['número', '[casas]'], 'Arredonda sempre para baixo (perto do zero).', '=ARREDONDAR.PARA.BAIXO(2,9)'],
    ['TRUNCAR', 'Matemática', ['número', '[casas]'], 'Corta as casas decimais sem arredondar.', '=TRUNCAR(8,79;1)'], ['INT', 'Matemática', ['número'], 'Arredonda para baixo até o inteiro.', '=INT(7,8)'],
    ['MOD', 'Matemática', ['dividendo', 'divisor'], 'O resto da divisão.', '=MOD(17;5)'], ['QUOCIENTE', 'Matemática', ['numerador', 'denominador'], 'A parte inteira da divisão.', '=QUOCIENTE(17;5)'],
    ['ABS', 'Matemática', ['número'], 'Valor absoluto (sem sinal).', '=ABS(-4)'], ['SINAL', 'Matemática', ['número'], '1, 0 ou -1 conforme o sinal.', '=SINAL(A2)'],
    ['RAIZ', 'Matemática', ['número'], 'Raiz quadrada.', '=RAIZ(81)'], ['POTÊNCIA', 'Matemática', ['base', 'expoente'], 'Base elevada ao expoente (igual a ^).', '=POTÊNCIA(2;10)'],
    ['EXP', 'Matemática', ['número'], 'e elevado ao número.', '=EXP(1)'], ['LN', 'Matemática', ['número'], 'Logaritmo natural.', '=LN(10)'], ['LOG', 'Matemática', ['número', '[base]: padrão 10'], 'Logaritmo na base.', '=LOG(8;2)'], ['LOG10', 'Matemática', ['número'], 'Logaritmo na base 10.', '=LOG10(1000)'],
    ['MULT', 'Matemática', ['valor1', '[valor2…]'], 'Multiplica todos os números.', '=MULT(A2:A5)'], ['SOMARPRODUTO', 'Matemática', ['matriz1', '[matriz2…]'], 'Multiplica as listas item a item e soma.', '=SOMARPRODUTO(B2:B9;C2:C9)'],
    ['SOMAQUAD', 'Matemática', ['valor1', '[valor2…]'], 'Soma dos quadrados.', '=SOMAQUAD(3;4)'], ['MDC', 'Matemática', ['valor1', '[valor2…]'], 'Máximo divisor comum.', '=MDC(24;36)'], ['MMC', 'Matemática', ['valor1', '[valor2…]'], 'Mínimo múltiplo comum.', '=MMC(4;6)'],
    ['FATORIAL', 'Matemática', ['número'], 'n! = 1 × 2 × … × n.', '=FATORIAL(5)'], ['PAR', 'Matemática', ['número'], 'Arredonda para o próximo número par.', '=PAR(3)'], ['ÍMPAR', 'Matemática', ['número'], 'Arredonda para o próximo ímpar.', '=ÍMPAR(2)'],
    ['MARRED', 'Matemática', ['número', 'múltiplo'], 'Arredonda para o múltiplo mais próximo.', '=MARRED(23;5)'], ['TETO', 'Matemática', ['número', '[múltiplo]'], 'Arredonda para cima até o múltiplo.', '=TETO(23;5)'], ['PISO', 'Matemática', ['número', '[múltiplo]'], 'Arredonda para baixo até o múltiplo.', '=PISO(23;5)'],
    ['ALEATÓRIO', 'Matemática', [], 'Número aleatório entre 0 e 1 (muda a cada recálculo).', '=ALEATÓRIO()'], ['ALEATÓRIOENTRE', 'Matemática', ['inferior', 'superior'], 'Inteiro aleatório entre os dois.', '=ALEATÓRIOENTRE(1;6)'],
    ['PI', 'Matemática', [], 'O número π (3,14159…).', '=PI()*A2^2'], ['RADIANOS', 'Matemática', ['ângulo_em_graus'], 'Graus → radianos.', '=RADIANOS(180)'], ['GRAUS', 'Matemática', ['ângulo_em_radianos'], 'Radianos → graus.', '=GRAUS(PI())'],
    ['SEN', 'Matemática', ['ângulo (radianos)'], 'Seno.', '=SEN(RADIANOS(30))'], ['COS', 'Matemática', ['ângulo (radianos)'], 'Cosseno.', '=COS(0)'], ['TAN', 'Matemática', ['ângulo (radianos)'], 'Tangente.', '=TAN(RADIANOS(45))'],
    ['MED', 'Estatística', ['valor1', '[valor2…]'], 'Mediana (o valor do meio).', '=MED(A2:A20)'], ['MODO', 'Estatística', ['valor1', '[valor2…]'], 'O valor que mais se repete.', '=MODO(A2:A20)'],
    ['DESVPAD', 'Estatística', ['valor1', '[valor2…]'], 'Desvio padrão da amostra.', '=DESVPAD(B2:B30)'], ['DESVPADP', 'Estatística', ['valor1', '[valor2…]'], 'Desvio padrão da população.', '=DESVPADP(B2:B30)'],
    ['VAR', 'Estatística', ['valor1', '[valor2…]'], 'Variância da amostra.', '=VAR(B2:B30)'], ['VARP', 'Estatística', ['valor1', '[valor2…]'], 'Variância da população.', '=VARP(B2:B30)'],
    ['MAIOR', 'Estatística', ['intervalo', 'k: 1 = o maior'], 'O k-ésimo maior valor.', '=MAIOR(C2:C40;3)'], ['MENOR', 'Estatística', ['intervalo', 'k: 1 = o menor'], 'O k-ésimo menor valor.', '=MENOR(C2:C40;1)'],
    ['ORDEM', 'Estatística', ['número', 'intervalo', '[ordem]: 0 decrescente, 1 crescente'], 'A posição do número na lista.', '=ORDEM(C2;C$2:C$40)'],
    ['CONCATENAR', 'Texto', ['texto1', '[texto2…]'], 'Junta os textos (o & faz o mesmo).', '=CONCATENAR(A2;" - ";B2)'], ['UNIRTEXTO', 'Texto', ['delimitador', 'ignorar_vazio', 'texto1', '[texto2…]'], 'Junta textos e intervalos com o separador.', '=UNIRTEXTO(", ";VERDADEIRO;A2:A9)'],
    ['ESQUERDA', 'Texto', ['texto', '[quantos]'], 'Os primeiros caracteres.', '=ESQUERDA(A2;3)'], ['DIREITA', 'Texto', ['texto', '[quantos]'], 'Os últimos caracteres.', '=DIREITA(A2;4)'],
    ['EXT.TEXTO', 'Texto', ['texto', 'início (1 = o 1º caractere)', 'quantos'], 'Um trecho do meio do texto.', '=EXT.TEXTO(A2;5;3)'], ['NÚM.CARACT', 'Texto', ['texto'], 'Quantos caracteres tem o texto.', '=NÚM.CARACT(A2)'],
    ['MAIÚSCULA', 'Texto', ['texto'], 'Tudo em maiúsculas.', '=MAIÚSCULA(A2)'], ['MINÚSCULA', 'Texto', ['texto'], 'Tudo em minúsculas.', '=MINÚSCULA(A2)'], ['PRI.MAIÚSCULA', 'Texto', ['texto'], 'A Primeira Letra De Cada Palavra Maiúscula.', '=PRI.MAIÚSCULA(A2)'],
    ['ARRUMAR', 'Texto', ['texto'], 'Tira os espaços repetidos e os das pontas.', '=ARRUMAR(A2)'], ['SUBSTITUIR', 'Texto', ['texto', 'texto_antigo', 'texto_novo', '[ocorrência]'], 'Troca um trecho por outro.', '=SUBSTITUIR(A2;"-";"/")'],
    ['MUDAR', 'Texto', ['texto', 'início', 'quantos', 'texto_novo'], 'Troca os caracteres de uma posição.', '=MUDAR(A2;1;3;"PAT")'], ['LOCALIZAR', 'Texto', ['procurar', 'no_texto', '[início]'], 'A posição do trecho (sem diferenciar maiúsculas).', '=LOCALIZAR("sala";A2)'],
    ['PROCURAR', 'Texto', ['procurar', 'no_texto', '[início]'], 'A posição do trecho (diferencia maiúsculas).', '=PROCURAR("-";A2)'], ['REPT', 'Texto', ['texto', 'vezes'], 'Repete o texto.', '=REPT("★";B2)'],
    ['TEXTO', 'Texto', ['valor', 'formato: ex. "0,00", "#.##0", "0%", "dd/mm/aaaa"'], 'Número ou data como texto formatado.', '=TEXTO(B2;"#.##0,00")'], ['VALOR', 'Texto', ['texto'], 'Texto com número → número.', '=VALOR("1.234,5")'],
    ['EXATO', 'Texto', ['texto1', 'texto2'], 'VERDADEIRO se forem idênticos (maiúsculas contam).', '=EXATO(A2;B2)'], ['CARACT', 'Texto', ['código'], 'O caractere do código.', '=CARACT(65)'], ['CÓDIGO', 'Texto', ['texto'], 'O código do 1º caractere.', '=CÓDIGO("A")'],
    ['HOJE', 'Data', [], 'A data de hoje.', '=HOJE()'], ['AGORA', 'Data', [], 'Data e hora de agora.', '=AGORA()'], ['DATA', 'Data', ['ano', 'mês', 'dia'], 'Monta uma data.', '=DATA(2026;11;16)'],
    ['ANO', 'Data', ['data'], 'O ano da data.', '=ANO(A2)'], ['MÊS', 'Data', ['data'], 'O mês (1–12).', '=MÊS(A2)'], ['DIA', 'Data', ['data'], 'O dia do mês.', '=DIA(A2)'],
    ['HORA', 'Data', ['data_hora'], 'A hora (0–23).', '=HORA(AGORA())'], ['MINUTO', 'Data', ['data_hora'], 'Os minutos.', '=MINUTO(AGORA())'], ['SEGUNDO', 'Data', ['data_hora'], 'Os segundos.', '=SEGUNDO(AGORA())'],
    ['DIA.DA.SEMANA', 'Data', ['data', '[tipo]: 1 domingo=1, 2 segunda=1, 3 segunda=0'], 'O dia da semana como número.', '=DIA.DA.SEMANA(A2;2)'], ['NÚMSEMANA', 'Data', ['data'], 'A semana do ano.', '=NÚMSEMANA(A2)'],
    ['DIAS', 'Data', ['data_final', 'data_inicial'], 'Dias entre as duas datas.', '=DIAS(B2;A2)'], ['DATADIF', 'Data', ['data_inicial', 'data_final', 'unidade: "D", "M", "A" (anos), "AM"'], 'Diferença em dias, meses ou anos.', '=DATADIF(A2;HOJE();"A")'],
    ['FIMMÊS', 'Data', ['data', 'meses'], 'O último dia do mês, meses depois.', '=FIMMÊS(A2;0)'], ['DATAM', 'Data', ['data', 'meses'], 'A mesma data, meses depois.', '=DATAM(A2;12)'],
    ['DIATRABALHOTOTAL', 'Data', ['data_inicial', 'data_final', '[feriados]'], 'Dias úteis (segunda a sexta) entre as datas.', '=DIATRABALHOTOTAL(A2;B2;F2:F12)'],
    ['ÉCÉL.VAZIA', 'Informação', ['valor'], 'VERDADEIRO se estiver vazia.', '=ÉCÉL.VAZIA(A2)'], ['ÉNÚM', 'Informação', ['valor'], 'VERDADEIRO se for número.', '=ÉNÚM(A2)'], ['ÉTEXTO', 'Informação', ['valor'], 'VERDADEIRO se for texto.', '=ÉTEXTO(A2)'],
    ['ÉERRO', 'Informação', ['valor'], 'VERDADEIRO se for erro (menos #N/D).', '=ÉERRO(A2)'], ['ÉERROS', 'Informação', ['valor'], 'VERDADEIRO se for qualquer erro.', '=ÉERROS(A2/B2)'], ['ÉLÓGICO', 'Informação', ['valor'], 'VERDADEIRO se for VERDADEIRO/FALSO.', '=ÉLÓGICO(A2)'],
    ['NÃO.DISP', 'Informação', [], 'O erro #N/D (valor não disponível).', '=NÃO.DISP()'], ['TIPO', 'Informação', ['valor'], '1 número, 2 texto, 4 lógico, 16 erro, 64 matriz.', '=TIPO(A2)'],
    ['PGTO', 'Finanças', ['taxa: por período (ex. 2% ao mês)', 'nper: nº de parcelas', 'vp: valor presente (empréstimo)', '[vf]', '[tipo]: 0 fim, 1 início'], 'O valor da parcela fixa.', '=PGTO(2%;12;-5000)'],
    ['VP', 'Finanças', ['taxa', 'nper', 'pgto', '[vf]', '[tipo]'], 'Valor presente de parcelas.', '=VP(1%;24;-300)'], ['VF', 'Finanças', ['taxa', 'nper', 'pgto', '[vp]', '[tipo]'], 'Valor futuro de depósitos.', '=VF(0,5%;36;-200)'],
    ['VPL', 'Finanças', ['taxa', 'valor1', '[valor2…]'], 'Valor presente líquido dos fluxos.', '=VPL(10%;B2:B6)'], ['NPER', 'Finanças', ['taxa', 'pgto', 'vp', '[vf]', '[tipo]'], 'Quantos períodos.', '=NPER(1%;-500;10000)'],
    ['TAXA', 'Finanças', ['nper', 'pgto', 'vp', '[vf]', '[tipo]', '[estimativa]'], 'A taxa por período.', '=TAXA(12;-450;5000)'],
  ];
  const AJ = CAT.map(([nome, cat, args, desc, ex]) => ({ nome, chave: sa(nome), cat, args, desc, ex }));
  const porChave = new Map(); AJ.forEach((f) => porChave.set(f.chave, f));
  Object.keys(ALIAS).forEach((k) => { const f = porChave.get(ALIAS[k]); if (f && !porChave.has(k)) porChave.set(k, Object.assign({}, f, { nome: k, chave: k, ingles: f.nome })); });
  const sintaxe = (f, ativo) => esc(f.nome) + '(' + f.args.map((a, i) => { const n = a.split(':')[0]; return i === ativo ? '<b class="pf-at">' + esc(n) + '</b>' : esc(n); }).join('; ') + ')';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }

  // ─────────────────────────── análise do que está sendo digitado ───────────────────────────
  /** antes do cursor: { palavra (nome sendo digitado), chamada: { nome, arg } (função cujos parênteses contêm o cursor) } */
  function analisar(t) {
    if (!/^=/.test(t)) return null; let aspas = false; const pilha = [];
    for (let i = 1; i < t.length; i++) { const ch = t[i]; if (ch === '"') { aspas = !aspas; continue; } if (aspas) continue;
      if (ch === '(') { const m = /([A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ0-9_.]*)\s*$/.exec(t.slice(0, i)); pilha.push({ nome: m ? m[1] : '', arg: 0 }); }
      else if (ch === ')') pilha.pop(); else if ((ch === ';' || ch === ',') && pilha.length) { if (ch === ',' && /\d$/.test(t.slice(0, i)) && /^\d/.test(t.slice(i + 1))) continue; pilha[pilha.length - 1].arg++; } }
    if (aspas) return { palavra: '', chamada: pilha.length ? pilha[pilha.length - 1] : null };
    const m = /(^|[=(;,+\-*/^&<>\s:])([A-Za-zÀ-ÿ_][A-Za-zÀ-ÿ0-9_.]*)$/.exec(t), palavra = m ? m[2] : '';
    const ehRef = /^\$?[A-Za-z]{1,3}\$?\d+$/.test(palavra);
    return { palavra: ehRef ? '' : palavra, inicio: m ? t.length - palavra.length : t.length, chamada: pilha.length ? pilha[pilha.length - 1] : null };
  }
  function sugestoes(p) { const k = sa(p); if (!k) return []; const a = AJ.filter((f) => f.chave.indexOf(k) === 0), b = [...porChave.values()].filter((f) => f.ingles && f.chave.indexOf(k) === 0 && !a.some((x) => x.nome === f.ingles)); return a.concat(b).slice(0, 9); }

  // ─────────────────────────── a ajuda na tela ───────────────────────────
  const CSS = `.pf350{position:absolute;z-index:40;background:#fff;color:#1d2330;border:1px solid #cfd6e0;border-radius:8px;box-shadow:0 8px 24px rgba(0,0,0,.2);font:12.5px "Segoe UI",Arial,sans-serif;max-width:420px;min-width:260px;overflow:hidden}
.pf350 .it{display:flex;flex-direction:column;padding:5px 10px;cursor:pointer;border-left:3px solid transparent}.pf350 .it.on,.pf350 .it:hover{background:#eef4fe;border-left-color:#2563eb}.pf350 .it b{font-family:Consolas,monospace;font-size:12.5px}.pf350 .it small{color:#5b6474}
.pf350 .cart{padding:8px 10px}.pf350 .sx{font-family:Consolas,monospace;font-size:13px;margin-bottom:4px}.pf350 .pf-at{background:#fde68a;border-radius:3px;padding:0 2px}.pf350 .ds{color:#334155;margin:2px 0 6px}.pf350 .ar{color:#334155}.pf350 .ar b{font-family:Consolas,monospace}.pf350 .ex{margin-top:6px;color:#5b6474}.pf350 .ex code{background:#f1f5f9;padding:1px 4px;border-radius:3px;color:#0f172a}
.pf350 .rod{display:flex;justify-content:space-between;color:#8a93a3;font-size:11px;padding:4px 10px;border-top:1px solid #eef1f5;background:#fafbfc}
.pf350-lista{position:absolute;z-index:45;width:min(560px,92%);max-height:70%;display:flex;flex-direction:column;background:#fff;border:1px solid #cfd6e0;border-radius:10px;box-shadow:0 14px 40px rgba(0,0,0,.28);font:12.5px "Segoe UI",Arial,sans-serif;color:#1d2330}
.pf350-lista .cab{display:flex;gap:6px;align-items:center;padding:8px 10px;border-bottom:1px solid #e3e7ee}.pf350-lista .cab input{flex:1;height:28px;border:1px solid #cfd6e0;border-radius:5px;padding:0 8px;font:inherit}.pf350-lista .cab button{border:0;background:transparent;font-size:15px;cursor:pointer}
.pf350-lista .cp{overflow:auto;padding:4px 0}.pf350-lista h5{margin:8px 10px 2px;font-size:11px;color:#6b7484;text-transform:uppercase;letter-spacing:.04em}.pf350-lista .it{padding:4px 12px;cursor:pointer}.pf350-lista .it:hover{background:#eef4fe}.pf350-lista .it b{font-family:Consolas,monospace}.pf350-lista .it span{color:#5b6474;margin-left:6px}`;
  function injetar(raiz) { const rn = raiz.getRootNode ? raiz.getRootNode() : document; const alvo = rn === document ? document.head : rn; if (alvo.querySelector && alvo.querySelector('#pf350-css')) return; const s = document.createElement('style'); s.id = 'pf350-css'; s.textContent = CSS; alvo.appendChild(s); }
  function posicao(raiz, el) { const R = raiz.getBoundingClientRect(), r = el.getBoundingClientRect(), k = R.width / (raiz.offsetWidth || R.width) || 1; return { x: (r.left - R.left) / k, y: (r.bottom - R.top) / k + 2, w: r.width / k }; }
  /** liga a ajuda a uma caixa de texto (editor da célula ou barra fx) da planilha `sc` */
  function ligar(sc, inp) {
    if (!sc || !sc.ui || !inp || inp._pf350) return; inp._pf350 = true; const raiz = sc.ui.raiz; injetar(raiz); if (getComputedStyle(raiz).position === 'static') raiz.style.position = 'relative';
    const st = { box: null, itens: [], on: 0, fechado: false, cartaoOff: false };
    const fechar = () => { if (st.box) st.box.remove(); st.box = null; st.itens = []; };
    function mostrar() {
      const a = analisar(inp.value.slice(0, inp.selectionStart == null ? inp.value.length : inp.selectionStart)); if (!a || st.fechado) { fechar(); return; }
      const L = a.palavra ? sugestoes(a.palavra) : []; const f = !L.length && a.chamada && a.chamada.nome ? porChave.get(sa(a.chamada.nome)) : null;
      if (!L.length && (!f || st.cartaoOff)) { fechar(); return; }
      if (!st.box) { st.box = document.createElement('div'); st.box.className = 'pf350'; raiz.appendChild(st.box); st.box.addEventListener('mousedown', (e) => { e.preventDefault(); const it = e.target.closest('[data-i]'); if (it) completar(+it.dataset.i); }); }
      const p = posicao(raiz, inp); st.box.style.left = Math.max(0, Math.min(p.x, raiz.offsetWidth - 430)) + 'px'; st.box.style.top = p.y + 'px';
      if (L.length) { st.itens = L; st.on = Math.min(st.on, L.length - 1); st.a = a;
        st.box.innerHTML = L.map((x, i) => `<div class="it${i === st.on ? ' on' : ''}" data-i="${i}"><b>${sintaxe(x, -1)}</b><small>${esc(x.desc)}${x.ingles ? ' (= ' + esc(x.ingles) + ')' : ''}</small></div>`).join('') + '<div class="rod"><span>↑ ↓ escolhem · Tab completa</span><span>Esc fecha</span></div>'; }
      else { st.itens = []; const ai = Math.min(a.chamada.arg, Math.max(0, f.args.length - 1)), rep = f.args.length && /…/.test(f.args[f.args.length - 1]) && a.chamada.arg >= f.args.length - 1;
        const arg = f.args[rep ? f.args.length - 1 : ai] || '';
        st.box.innerHTML = `<div class="cart"><div class="sx">${sintaxe(f, rep ? f.args.length - 1 : (a.chamada.arg < f.args.length ? a.chamada.arg : -1))}</div><div class="ds">${esc(f.desc)}${f.ingles ? ' <small>(' + esc(f.ingles) + ')</small>' : ''}</div>${arg ? `<div class="ar"><b>${esc(arg.split(':')[0])}</b>${arg.indexOf(':') >= 0 ? ' — ' + esc(arg.split(':').slice(1).join(':').trim()) : ''}</div>` : ''}<div class="ex">Exemplo: <code>${esc(f.ex)}</code></div></div><div class="rod"><span>${esc(f.cat)}</span><span>F1 esconde · Esc fecha</span></div>`; }
    }
    function completar(i) {
      const x = st.itens[i]; if (!x) return; const pos = inp.selectionStart, a = st.a, ini = a.inicio, nome = x.nome;
      const depois = inp.value.slice(pos), abre = /^\s*\(/.test(depois) ? '' : '(';
      inp.value = inp.value.slice(0, ini) + nome + abre + depois; const np = ini + nome.length + abre.length; inp.setSelectionRange(np, np);
      inp.dispatchEvent(new Event('input', { bubbles: true })); st.on = 0; setTimeout(mostrar, 0); inp.focus();
    }
    inp.addEventListener('input', () => { st.fechado = false; st.on = 0; mostrar(); });
    inp.addEventListener('click', mostrar); inp.addEventListener('keyup', (e) => { if (/^(Arrow(Left|Right)|Home|End)$/.test(e.key)) mostrar(); });
    inp.addEventListener('blur', () => setTimeout(fechar, 120));
    inp.addEventListener('keydown', (e) => {
      if (e.key === 'F1') { e.preventDefault(); e.stopImmediatePropagation(); st.cartaoOff = !st.cartaoOff; mostrar(); return; }
      if (!st.box) return;
      if (st.itens.length && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) { e.preventDefault(); e.stopImmediatePropagation(); st.on = (st.on + (e.key === 'ArrowDown' ? 1 : -1) + st.itens.length) % st.itens.length; mostrar(); return; }
      if (st.itens.length && (e.key === 'Tab' || e.key === 'Enter')) { e.preventDefault(); e.stopImmediatePropagation(); completar(st.on); return; }
      if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); st.fechado = true; fechar(); }
    }, true);
  }
  /** janela "ƒ Funções": todas por categoria, com busca; clicar insere na barra fx */
  function listaFuncoes(sc) {
    const raiz = sc.ui.raiz; injetar(raiz); const ja = raiz.querySelector('.pf350-lista'); if (ja) { ja.remove(); return; }
    const d = document.createElement('div'); d.className = 'pf350-lista'; d.style.left = '50%'; d.style.top = '60px'; d.style.transform = 'translateX(-50%)';
    d.innerHTML = '<div class="cab"><b>ƒ Funções</b><input type="search" placeholder="Pesquisar função (nome ou o que faz)…"><button title="Fechar">✕</button></div><div class="cp"></div>';
    raiz.appendChild(d); const inp = d.querySelector('input'), cp = d.querySelector('.cp');
    const desenhar = () => { const b = sa(inp.value.trim()); const L = AJ.filter((f) => !b || f.chave.indexOf(b) >= 0 || sa(f.desc).indexOf(b) >= 0); const cats = [...new Set(L.map((f) => f.cat))];
      cp.innerHTML = cats.map((c) => '<h5>' + esc(c) + '</h5>' + L.filter((f) => f.cat === c).map((f) => `<div class="it" data-n="${esc(f.nome)}" title="${esc(f.desc + ' — ' + f.ex)}"><b>${sintaxe(f, -1)}</b><span>${esc(f.desc)}</span></div>`).join('')).join('') || '<p style="padding:10px;color:#6b7484">Nenhuma função.</p>'; };
    desenhar(); inp.addEventListener('input', desenhar); inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') d.remove(); }); d.querySelector('.cab button').onclick = () => d.remove();
    cp.addEventListener('click', (e) => { const it = e.target.closest('[data-n]'); if (!it) return; d.remove(); const fx = sc.ui.fx; const v = fx.value && /^=/.test(fx.value) ? fx.value : '='; fx.value = v + it.dataset.n + '('; fx.focus(); fx.setSelectionRange(fx.value.length, fx.value.length); fx.dispatchEvent(new Event('input', { bubbles: true })); });
    setTimeout(() => inp.focus(), 20);
  }
  /* ganchos no SheetCalc: a caixa da célula (ao abrir) e a barra fx (ao montar) */
  const pr = SheetCalc.prototype;
  if (pr._abrirEditor && !pr._pf350) {
    pr._pf350 = true; const a0 = pr._abrirEditor, m0 = pr.montar;
    pr._abrirEditor = function () { const r = a0.apply(this, arguments); try { if (this.ui && this.ui.ed) ligar(this, this.ui.ed); } catch (e) { /* ignora */ } return r; };
    pr.montar = function () { const r = m0.apply(this, arguments); try { if (this.ui && this.ui.fx) { ligar(this, this.ui.fx); const bar = this.ui.fx.parentNode; if (bar && !bar.querySelector('.pf350-bt')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'pf350-bt'; b.textContent = 'ƒ Funções'; b.title = '[350ª] Todas as funções da planilha, por categoria, com a sintaxe e um exemplo (clique para inserir)'; b.style.cssText = 'height:24px;border:1px solid #c9d2df;background:#fff;border-radius:4px;cursor:pointer;font:12px "Segoe UI",Arial;color:#1d2330;padding:0 8px;margin-left:4px'; b.addEventListener('mousedown', (e) => e.preventDefault()); b.onclick = () => listaFuncoes(this); bar.appendChild(b); } } } catch (e) { /* ignora */ } return r; };
  }
  window.PlanilhaFuncoes350 = { NOVAS, ALIAS, CATALOGO: AJ, analisar, sugestoes, ligar, listaFuncoes, paraData, dataTxt };
})();
