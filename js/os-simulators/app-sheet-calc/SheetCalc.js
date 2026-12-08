/* =====================================================================================================================
 * js/os-simulators/app-sheet-calc/SheetCalc.js — [253ª] PLANILHA ELETRÔNICA MODULAR (window.SheetCalc), estilo Excel/Calc.
 *
 * Substitui a planilha simples do PC simulado (js/os-simulators/os-apps.js) e serve ao editor de conteúdo dos murais/placas. Classe pura (sem
 * three.js, sem nada do app): `new SheetCalc({ planilha })` funciona SEM tela (motor de fórmulas, API scriptável, textura) e `montar(el)`
 * desenha a interface (no app, no Shadow DOM do PC ou numa página HTML sozinha).
 *
 * MOTOR LÓGICO: matriz [linha][coluna] de células { v: texto digitado, s: estilo }; fórmulas no padrão brasileiro (=SOMA(A1:A5); vírgula
 * decimal; ";" entre argumentos): SOMA, MÉDIA, MÍN, MÁX, CONT.NÚM, CONT.VALORES, CONT.VAZIO, CONT.SE, SOMASE, SE, SEERRO, E, OU, NÃO, ARRED, INT,
 * MOD, ABS, RAIZ, POTÊNCIA, MULT, PI, HOJE, AGORA, CONCATENAR, MAIÚSCULA, MINÚSCULA, NÚM.CARACT (+ nomes em inglês: SUM, AVERAGE, IF…);
 * operadores + − * / ^ & % e comparações; referências A1, $A$1 (absolutas) e intervalos A1:B5. Recálculo INCREMENTAL por dependências (grafo
 * de quem depende de quem) com detecção de referência circular (#CICLO!). Copiar/colar e Ctrl+D ajustam as referências relativas.
 * MESCLAR CÉLULAS (colspan/rowspan lógicos) e desfazer mesclagem; estilos (negrito, itálico, sublinhado, fonte, tamanho, cor do texto, cor de
 * fundo, alinhamento horizontal/vertical, quebra de texto, bordas, formato de número); largura de colunas e altura de linhas (arrastando o
 * cabeçalho ou digitando); desfazer/refazer.
 *
 * FORMATO SALVO (compatível com o .planilha antigo, que só tinha "celulas"): { tipo:'planilha', versao, linhas, colunas, celulas:{A1:'=SOMA(…)'},
 *   estilos:{A1:{b,i,u,fonte,tam,cor,fundo,alin,valin,quebra,bordas:{t,b,l,r},fmt}}, mesclas:['A1:B2'], larguras:{A:120}, alturas:{'3':30},
 *   pagina:{…}, impressao:{grade, ajuste:'largura'|'nenhum', area:'A1:F20'} }
 * API: ler('B3'), lerFormula('B3'), escrever('B3','=SOMA(A1:A2)'), escreverIntervalo('A1', [[1,2],[3,4]]), mesclar('A1:C1'), desmesclar('A1'),
 *   estilo('A1:C1', {b:true, fundo:'#ffee00'}), larguraColuna('B', 140), matriz(), csv(), texto(), getPlanilha(), setPlanilha(), desfazer(), refazer().
 * ===================================================================================================================== */
(function () {
  'use strict';
  const C = window.OfficeCore;
  if (!C) { console.warn('[Planilha] OfficeCore ausente'); return; }
  const esc = C.esc;
  const MAXC = 1024;
  const KEY = (r, c) => r * MAXC + c;
  const KR = (k) => Math.floor(k / MAXC), KC = (k) => k % MAXC;
  function colNome(c) { let s = ''; c = c + 1; while (c > 0) { const m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); } return s; }
  function colIndice(s) { let n = 0; for (const ch of String(s).toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; }
  const refNome = (r, c) => colNome(c) + (r + 1);
  function lerRef(s) { const m = /^\s*\$?([A-Za-z]{1,3})\$?(\d{1,6})\s*$/.exec(String(s || '')); if (!m) return null; return { r: +m[2] - 1, c: colIndice(m[1]) }; }
  function lerIntervalo(s) {
    const p = String(s || '').split(':'); const a = lerRef(p[0]); if (!a) return null; const b = p[1] ? lerRef(p[1]) : a; if (!b) return null;
    return { r0: Math.min(a.r, b.r), c0: Math.min(a.c, b.c), r1: Math.max(a.r, b.r), c1: Math.max(a.c, b.c) };
  }
  const nomeIntervalo = (R) => refNome(R.r0, R.c0) + (R.r1 !== R.r0 || R.c1 !== R.c0 ? ':' + refNome(R.r1, R.c1) : '');
  const semAcento = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase();

  // ═══════════════════════════════ MOTOR DE FÓRMULAS ═══════════════════════════════
  class Erro { constructor(cod) { this.cod = cod; } toString() { return this.cod; } }
  const ERROS = /^#(DIV\/0!|VALOR!|REF!|NOME\?|CICLO!|ERRO!|N\/D|NUM!)$/;
  /** Número no padrão brasileiro: "1.234,5", "12,5", "12.5" (um ponto sem 3 casas = decimal), "10%" (opcional). */
  function numeroBR(s, aceitaPct) {
    let t = String(s).trim().replace(/^R\$\s*/, ''); let pct = false;
    if (aceitaPct && /%$/.test(t)) { pct = true; t = t.slice(0, -1).trim(); }
    if (!/^[-+]?(\d{1,3}(\.\d{3})+(,\d+)?|\d+(,\d+)?|\d*\.\d+|\d+,|\d+\.\d+)$/.test(t)) return null;
    let n; if (/,/.test(t) || /\.\d{3}(\.|$)/.test(t)) n = parseFloat(t.replace(/\.(?=\d{3}(\D|$))/g, '').replace(',', '.')); else n = parseFloat(t);
    if (!Number.isFinite(n)) return null; return pct ? n / 100 : n;
  }
  /** Tokens com posição (para reescrever referências ao copiar). */
  function tokens(s) {
    const out = []; let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (/\d/.test(ch) || ((ch === ',' || ch === '.') && /\d/.test(s[i + 1] || ''))) {
        let j = i; while (j < s.length && /[\d.,]/.test(s[j])) j++;
        /* "1,5" = número; mas "SOMA(1,2)" no estilo inglês também aparece: vírgula seguida de não-dígito fecha o número */
        let raw = s.slice(i, j); if (/,$/.test(raw)) { raw = raw.slice(0, -1); j--; }
        const n = numeroBR(raw); out.push({ t: 'num', v: n == null ? NaN : n, ini: i, fim: j }); i = j; continue;
      }
      if (ch === '"') { let j = i + 1, v = ''; while (j < s.length) { if (s[j] === '"') { if (s[j + 1] === '"') { v += '"'; j += 2; continue; } break; } v += s[j++]; } out.push({ t: 'str', v, ini: i, fim: j + 1 }); i = j + 1; continue; }
      if (ch === '#') { const m = /^#[A-Z/0-9]+[!?]?/.exec(s.slice(i)); if (m) { out.push({ t: 'err', v: m[0], ini: i, fim: i + m[0].length }); i += m[0].length; continue; } }
      if (/[$A-Za-zÀ-ÿ_]/.test(ch)) {
        let j = i; while (j < s.length && /[$A-Za-zÀ-ÿ0-9_.]/.test(s[j])) j++;
        const txt = s.slice(i, j), m = /^(\$?)([A-Za-z]{1,3})(\$?)(\d{1,6})$/.exec(txt);
        if (m && !(s[j] === '(')) out.push({ t: 'ref', absC: !!m[1], c: colIndice(m[2]), absR: !!m[3], r: +m[4] - 1, ini: i, fim: j });
        else out.push({ t: 'id', v: txt, ini: i, fim: j });
        i = j; continue;
      }
      const dois = s.slice(i, i + 2); if (dois === '<>' || dois === '<=' || dois === '>=') { out.push({ t: 'op', v: dois, ini: i, fim: i + 2 }); i += 2; continue; }
      out.push({ t: 'op', v: ch === ',' ? ';' : ch, ini: i, fim: i + 1 }); i++;
    }
    return out;
  }
  /** Analisa a fórmula (sem o "=") e devolve a árvore. Lança Erro('#ERRO!') se a sintaxe não fechar. */
  function analisar(expr) {
    const tk = tokens(expr); let i = 0;
    const ver = () => tk[i], prox = () => tk[i++];
    const eh = (v) => tk[i] && tk[i].t === 'op' && tk[i].v === v;
    const espera = (v) => { if (!eh(v)) throw new Erro('#ERRO!'); i++; };
    function comp() { let a = conc(); while (tk[i] && tk[i].t === 'op' && ['=', '<>', '<', '>', '<=', '>='].includes(tk[i].v)) { const op = prox().v; a = { k: 'bin', op, a, b: conc() }; } return a; }
    function conc() { let a = som(); while (eh('&')) { i++; a = { k: 'bin', op: '&', a, b: som() }; } return a; }
    function som() { let a = mul(); while (eh('+') || eh('-')) { const op = prox().v; a = { k: 'bin', op, a, b: mul() }; } return a; }
    function mul() { let a = pot(); while (eh('*') || eh('/')) { const op = prox().v; a = { k: 'bin', op, a, b: pot() }; } return a; }
    function pot() { let a = un(); while (eh('^')) { i++; a = { k: 'bin', op: '^', a, b: un() }; } return a; }
    function un() { if (eh('-')) { i++; return { k: 'neg', a: un() }; } if (eh('+')) { i++; return un(); } return pct(); }
    function pct() { let a = prim(); while (eh('%')) { i++; a = { k: 'pct', a }; } return a; }
    function prim() {
      const t = prox(); if (!t) throw new Erro('#ERRO!');
      if (t.t === 'num') { if (!Number.isFinite(t.v)) throw new Erro('#ERRO!'); return { k: 'num', v: t.v }; }
      if (t.t === 'str') return { k: 'str', v: t.v };
      if (t.t === 'err') return { k: 'err', v: t.v };
      if (t.t === 'op' && t.v === '(') { const v = comp(); espera(')'); return v; }
      if (t.t === 'ref') {
        if (eh(':')) { i++; const b = prox(); if (!b || b.t !== 'ref') throw new Erro('#REF!'); return { k: 'rng', a: { r: t.r, c: t.c }, b: { r: b.r, c: b.c } }; }
        return { k: 'ref', r: t.r, c: t.c };
      }
      if (t.t === 'id') {
        const nm = semAcento(t.v);
        if (eh('(')) { i++; const args = []; if (!eh(')')) { args.push(comp()); while (eh(';')) { i++; args.push(eh(')') || eh(';') ? { k: 'vazio' } : comp()); } } espera(')'); return { k: 'fn', nome: nm, args }; }
        if (nm === 'VERDADEIRO' || nm === 'TRUE') return { k: 'bool', v: true };
        if (nm === 'FALSO' || nm === 'FALSE') return { k: 'bool', v: false };
        return { k: 'nome', v: t.v };
      }
      throw new Erro('#ERRO!');
    }
    const arv = comp(); if (i < tk.length) throw new Erro('#ERRO!'); return arv;
  }
  /** Referências (chaves) usadas por uma árvore — intervalos grandes são limitados a 20 000 células. */
  function refsDe(arv, out) {
    out = out || new Set(); if (!arv) return out;
    if (arv.k === 'ref') out.add(KEY(arv.r, arv.c));
    else if (arv.k === 'rng') { const r0 = Math.min(arv.a.r, arv.b.r), r1 = Math.max(arv.a.r, arv.b.r), c0 = Math.min(arv.a.c, arv.b.c), c1 = Math.max(arv.a.c, arv.b.c); let n = 0; for (let r = r0; r <= r1 && n < 20000; r++) for (let c = c0; c <= c1 && n < 20000; c++, n++) out.add(KEY(r, c)); }
    else { if (arv.a) refsDe(arv.a, out); if (arv.b) refsDe(arv.b, out); if (arv.args) arv.args.forEach((x) => refsDe(x, out)); }
    return out;
  }
  const ehNum = (v) => typeof v === 'number' && Number.isFinite(v);
  function paraNum(v) {
    if (v instanceof Erro) throw v; if (Array.isArray(v)) { if (v.length === 1) return paraNum(v[0]); throw new Erro('#VALOR!'); }
    if (typeof v === 'number') return v; if (typeof v === 'boolean') return v ? 1 : 0; if (v === '' || v == null) return 0;
    const n = numeroBR(v, true); if (n == null) throw new Erro('#VALOR!'); return n;
  }
  const paraTxt = (v) => { if (v instanceof Erro) throw v; if (Array.isArray(v)) v = v[0]; if (typeof v === 'boolean') return v ? 'VERDADEIRO' : 'FALSO'; if (typeof v === 'number') return fmtGeral(v); return String(v == null ? '' : v); };
  const paraBool = (v) => { if (v instanceof Erro) throw v; if (Array.isArray(v)) v = v[0]; if (typeof v === 'boolean') return v; if (typeof v === 'number') return v !== 0; if (v === '' || v == null) return false; const s = semAcento(v); if (s === 'VERDADEIRO' || s === 'TRUE') return true; if (s === 'FALSO' || s === 'FALSE') return false; throw new Erro('#VALOR!'); };
  /** Valores de todos os argumentos: intervalos só contam números; argumentos diretos são convertidos. */
  function numeros(args) {
    const out = []; args.forEach((th) => { const v = th(); if (Array.isArray(v)) v.forEach((x) => { if (x instanceof Erro) throw x; if (ehNum(x)) out.push(x); }); else if (v !== '' && v != null) out.push(paraNum(v)); }); return out;
  }
  const plano = (args) => [].concat(...args.map((th) => { const v = th(); return Array.isArray(v) ? v : [v]; }));
  function criterio(cr) {
    if (typeof cr === 'number' || typeof cr === 'boolean') return (x) => x === cr;
    const m = /^(<>|<=|>=|=|<|>)?(.*)$/.exec(String(cr == null ? '' : cr)), op = m[1] || '=', alvo = m[2], n = numeroBR(alvo, true);
    return (x) => {
      if (n != null && (ehNum(x) || numeroBR(x, true) != null)) { const v = ehNum(x) ? x : numeroBR(x, true); return op === '=' ? v === n : op === '<>' ? v !== n : op === '<' ? v < n : op === '>' ? v > n : op === '<=' ? v <= n : v >= n; }
      const a = semAcento(x == null ? '' : x), b = semAcento(alvo); if (op === '=') return a === b; if (op === '<>') return a !== b; return op === '<' ? a < b : op === '>' ? a > b : op === '<=' ? a <= b : a >= b;
    };
  }
  const FUN = {
    SOMA: (a) => numeros(a).reduce((s, x) => s + x, 0),
    MEDIA: (a) => { const n = numeros(a); if (!n.length) throw new Erro('#DIV/0!'); return n.reduce((s, x) => s + x, 0) / n.length; },
    MIN: (a) => { const n = numeros(a); return n.length ? Math.min(...n) : 0; },
    MAX: (a) => { const n = numeros(a); return n.length ? Math.max(...n) : 0; },
    'CONT.NUM': (a) => plano(a).filter(ehNum).length,
    'CONT.VALORES': (a) => plano(a).filter((x) => x !== '' && x != null).length,
    'CONT.VAZIO': (a) => plano(a).filter((x) => x === '' || x == null).length,
    'CONT.SE': (a) => { const v = a[0](), f = criterio(a[1] ? a[1]() : ''); return (Array.isArray(v) ? v : [v]).filter((x) => !(x instanceof Erro) && f(x)).length; },
    SOMASE: (a) => { const v = a[0](), f = criterio(a[1] ? a[1]() : ''), s = a[2] ? a[2]() : v; const lv = Array.isArray(v) ? v : [v], ls = Array.isArray(s) ? s : [s]; let t = 0; lv.forEach((x, i) => { if (!(x instanceof Erro) && f(x) && ehNum(ls[i])) t += ls[i]; }); return t; },
    SE: (a) => (paraBool(a[0] ? a[0]() : false) ? (a[1] ? val1(a[1]()) : true) : (a[2] ? val1(a[2]()) : false)),
    SEERRO: (a) => { try { const v = val1(a[0]()); if (v instanceof Erro) throw v; return v; } catch (e) { if (e instanceof Erro) return a[1] ? val1(a[1]()) : ''; throw e; } },
    E: (a) => plano(a).every((x) => paraBool(x)),
    OU: (a) => plano(a).some((x) => paraBool(x)),
    NAO: (a) => !paraBool(a[0] ? a[0]() : false),
    ARRED: (a) => { const f = Math.pow(10, a[1] ? paraNum(a[1]()) : 0); const x = paraNum(a[0]()); return Math.round((x + Math.sign(x) * 1e-12) * f) / f; },
    INT: (a) => Math.floor(paraNum(a[0]())),
    MOD: (a) => { const d = paraNum(a[1]()); if (d === 0) throw new Erro('#DIV/0!'); const n = paraNum(a[0]()); return n - d * Math.floor(n / d); },
    ABS: (a) => Math.abs(paraNum(a[0]())),
    RAIZ: (a) => { const x = paraNum(a[0]()); if (x < 0) throw new Erro('#NUM!'); return Math.sqrt(x); },
    POTENCIA: (a) => Math.pow(paraNum(a[0]()), paraNum(a[1]())),
    MULT: (a) => numeros(a).reduce((s, x) => s * x, 1),
    PI: () => Math.PI,
    HOJE: () => new Date().toLocaleDateString('pt-BR'),
    AGORA: () => new Date().toLocaleString('pt-BR'),
    CONCATENAR: (a) => plano(a).map(paraTxt).join(''),
    MAIUSCULA: (a) => paraTxt(a[0]()).toUpperCase(),
    MINUSCULA: (a) => paraTxt(a[0]()).toLowerCase(),
    'NUM.CARACT': (a) => paraTxt(a[0]()).length,
  };
  Object.assign(FUN, { SUM: FUN.SOMA, AVERAGE: FUN.MEDIA, COUNT: FUN['CONT.NUM'], COUNTA: FUN['CONT.VALORES'], IF: FUN.SE, IFERROR: FUN.SEERRO, ROUND: FUN.ARRED, AND: FUN.E, OR: FUN.OU, NOT: FUN.NAO, CONCAT: FUN.CONCATENAR, COUNTIF: FUN['CONT.SE'], SUMIF: FUN.SOMASE, SQRT: FUN.RAIZ, POWER: FUN.POTENCIA, PRODUCT: FUN.MULT, CONT: FUN['CONT.NUM'] });
  const val1 = (v) => (Array.isArray(v) ? (v.length ? v[0] : '') : v);
  /** Avalia a árvore. ctx.ref(r, c) → valor (pode ser Erro); ctx.rng(a, b) → lista de valores. Erros sobem como exceção. */
  function avaliar(arv, ctx) {
    switch (arv.k) {
      case 'num': case 'str': case 'bool': return arv.v;
      case 'vazio': return '';
      case 'err': throw new Erro(arv.v);
      case 'nome': throw new Erro('#NOME?');
      case 'ref': { const v = ctx.ref(arv.r, arv.c); if (v instanceof Erro) throw v; return v; }
      case 'rng': return ctx.rng(arv.a, arv.b);
      case 'neg': return -paraNum(avaliar(arv.a, ctx));
      case 'pct': return paraNum(avaliar(arv.a, ctx)) / 100;
      case 'fn': { const f = FUN[arv.nome]; if (!f) throw new Erro('#NOME?'); return f(arv.args.map((x) => () => avaliar(x, ctx))); }
      case 'bin': {
        const a = val1(avaliar(arv.a, ctx)), b = val1(avaliar(arv.b, ctx));
        if (a instanceof Erro) throw a; if (b instanceof Erro) throw b;
        switch (arv.op) {
          case '+': return paraNum(a) + paraNum(b);
          case '-': return paraNum(a) - paraNum(b);
          case '*': return paraNum(a) * paraNum(b);
          case '/': { const d = paraNum(b); if (d === 0) throw new Erro('#DIV/0!'); return paraNum(a) / d; }
          case '^': return Math.pow(paraNum(a), paraNum(b));
          case '&': return paraTxt(a) + paraTxt(b);
          default: {
            const num = typeof a === 'number' || typeof b === 'number';
            const x = num ? paraNum(a) : semAcento(paraTxt(a)), y = num ? paraNum(b) : semAcento(paraTxt(b));
            return arv.op === '=' ? x === y : arv.op === '<>' ? x !== y : arv.op === '<' ? x < y : arv.op === '>' ? x > y : arv.op === '<=' ? x <= y : x >= y;
          }
        }
      }
      default: throw new Erro('#ERRO!');
    }
  }
  /** Reescreve as referências relativas da fórmula deslocada (dr linhas, dc colunas). Fora da planilha vira #REF!. */
  function deslocarFormula(raw, dr, dc) {
    const s = String(raw); if (s[0] !== '=' || (!dr && !dc)) return s;
    const corpo = s.slice(1), tk = tokens(corpo); let out = '', pos = 0;
    tk.forEach((t) => {
      if (t.t !== 'ref') return; out += corpo.slice(pos, t.ini); pos = t.fim;
      const r = t.absR ? t.r : t.r + dr, c = t.absC ? t.c : t.c + dc;
      out += r < 0 || c < 0 || c >= MAXC ? '#REF!' : (t.absC ? '$' : '') + colNome(c) + (t.absR ? '$' : '') + (r + 1);
    });
    return '=' + out + corpo.slice(pos);
  }
  // ─────────────────────────── formatação ───────────────────────────
  function fmtGeral(v) { if (!Number.isFinite(v)) return '#NUM!'; if (Math.abs(v) >= 1e15 || (Math.abs(v) < 1e-9 && v !== 0)) return v.toExponential(4).replace('.', ','); return v.toLocaleString('pt-BR', { maximumFractionDigits: 10 }); }
  const FORMATOS = { geral: 'Geral', int: 'Inteiro (1.235)', num2: 'Número (1.234,56)', moeda: 'Moeda (R$ 1.234,56)', pct: 'Porcentagem (12,5%)', texto: 'Texto' };
  function formatar(v, fmt) {
    if (v instanceof Erro) return v.cod; if (typeof v === 'boolean') return v ? 'VERDADEIRO' : 'FALSO'; if (v == null) return '';
    if (typeof v !== 'number') return String(v);
    switch (fmt) {
      case 'int': return Math.round(v).toLocaleString('pt-BR');
      case 'num2': return v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      case 'moeda': return (v < 0 ? '-R$ ' : 'R$ ') + Math.abs(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      case 'pct': return (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + '%';
      default: return fmtGeral(v);
    }
  }
  /** Valor de um texto digitado que não é fórmula. */
  function literal(raw, fmt) {
    if (raw == null || raw === '') return '';
    const s = String(raw); if (fmt === 'texto') return s; if (s[0] === "'") return s.slice(1);
    const n = numeroBR(s, true); if (n != null) return n;
    const b = semAcento(s.trim()); if (b === 'VERDADEIRO') return true; if (b === 'FALSO') return false;
    if (ERROS.test(s.trim())) return new Erro(s.trim());
    return s;
  }

  // ═══════════════════════════════ CSS da interface ═══════════════════════════════
  const CSS = `
.ofc-sc{display:flex;flex-direction:column;height:100%;min-height:0;background:#fff;color:#1d2330;font:13px "Segoe UI",Roboto,Arial,sans-serif;box-sizing:border-box;position:relative}
.ofc-sc *{box-sizing:border-box}
.ofc-sc .ofc-bar{display:flex;gap:2px;flex-wrap:wrap;align-items:center;padding:4px 6px;border-bottom:1px solid #dde3ec;background:#f5f7fb}
.ofc-sc .ofc-bar button,.ofc-sc .ofc-bar select,.ofc-sc .ofc-bar input{font:inherit;font-size:12px;height:26px;margin:0;color:#1d2330;width:auto;max-width:none;min-width:0;display:inline-block;flex:none;box-sizing:border-box}
.ofc-sc .ofc-bar button{min-width:26px;padding:0 6px;border:1px solid transparent;background:transparent;border-radius:4px;cursor:pointer;line-height:1}
.ofc-sc .ofc-bar button:hover{background:#e3e9f3;border-color:#c9d2df}.ofc-sc .ofc-bar button.on{background:#d6e2f7;border-color:#9db6e3}
.ofc-sc .ofc-bar select,.ofc-sc .ofc-bar input[type=text],.ofc-sc .ofc-bar input[type=number]{border:1px solid #c9d2df;border-radius:4px;background:#fff;padding:0 4px}
.ofc-sc .ofc-bar input[type=color]{width:28px;padding:0 1px;border:1px solid #c9d2df;border-radius:4px;background:#fff;cursor:pointer}
.ofc-sc .ofc-sep{width:1px;height:20px;background:#d5dbe5;margin:0 4px}
.ofc-sc .ofc-rot{font-size:11px;color:#5b6474;margin:0 2px 0 4px}
.ofc-sc .ofc-fx{display:flex;gap:4px;align-items:center;padding:4px 6px;border-bottom:1px solid #dde3ec}
.ofc-sc .ofc-fx input{display:inline-block;box-sizing:border-box;font:inherit;height:26px;border:1px solid #c9d2df;border-radius:4px;padding:0 6px;background:#fff;color:#111;margin:0}
.ofc-sc .ofc-sc-ref{width:92px;text-align:center;font-weight:600}.ofc-sc .ofc-sc-fxi{flex:1;min-width:60px;font-family:Consolas,"Courier New",monospace}
.ofc-sc .ofc-sc-grade{flex:1;overflow:auto;position:relative;outline:none;background:#fff;min-height:80px}
.ofc-sc table.ofc-sc-t{border-collapse:separate;border-spacing:0;table-layout:fixed;font-size:13px;color:#111;margin:0;width:auto;background:#fff}
.ofc-sc .ofc-sc-t td,.ofc-sc .ofc-sc-t th{border-right:1px solid #e0e4ea;border-bottom:1px solid #e0e4ea;padding:0 4px;white-space:nowrap;overflow:hidden;text-overflow:clip;line-height:1.15;user-select:none;font-weight:normal;text-align:left;vertical-align:middle;background-clip:padding-box}
.ofc-sc .ofc-sc-t th{background:#eef2f7;color:#475063;font-weight:600;text-align:center;position:sticky;top:0;z-index:2;font-size:12px}
.ofc-sc .ofc-sc-t th.rh{position:sticky;left:0;z-index:1;text-align:center}
.ofc-sc .ofc-sc-t th.cn{left:0;z-index:3}
.ofc-sc .ofc-sc-t th.hs{background:#d6e2f7;color:#1d3f7a}
.ofc-sc .ofc-sc-t td.sel{box-shadow:inset 0 0 0 9999px rgba(37,99,235,.12)}
.ofc-sc .ofc-sc-t td.at{outline:2px solid #2563eb;outline-offset:-2px}
.ofc-sc .ofc-sc-t td.wr{white-space:normal;word-break:break-word}
.ofc-sc .ofc-rz{position:absolute;right:-3px;top:0;width:6px;height:100%;cursor:col-resize;z-index:4}
.ofc-sc .ofc-rzr{position:absolute;left:0;bottom:-3px;height:6px;width:100%;cursor:row-resize;z-index:4}
.ofc-sc .ofc-sc-ed{position:absolute;z-index:6;border:2px solid #2563eb;padding:0 3px;font:13px Arial,sans-serif;background:#fff;color:#111;outline:none;box-shadow:0 2px 8px rgba(0,0,0,.25);margin:0}
.ofc-sc .ofc-st{display:flex;gap:14px;align-items:center;padding:3px 8px;border-top:1px solid #dde3ec;font-size:12px;color:#5b6474;background:#f5f7fb;min-height:22px;flex-wrap:wrap}
.ofc-sc .ofc-st b{color:#1d2330;font-weight:600}
`;

  // ═══════════════════════════════ CLASSE ═══════════════════════════════
  const ESTILO_PADRAO = { fonte: 'Arial', tam: 10 };
  const LARG_PADRAO = 80, ALT_PADRAO = 22;
  class SheetCalc {
    /** opc: { planilha, linhas, colunas, onChange(planilha), acoes:{novo,abrir,salvar,imprimir, extras:[{rotulo,titulo,fn}]}, somenteLeitura } */
    constructor(opc) {
      opc = opc || {}; this.opc = opc;
      this.desf = []; this.ref = [];
      this.clip = null; this.ui = null;
      this.sel = { r: 0, c: 0 }; this.selFim = { r: 0, c: 0 };
      this._carregar(opc.planilha || null, opc);
    }
    // ─────────── modelo ───────────
    _carregar(p, opc) {
      opc = opc || {}; p = p || {};
      if (typeof p === 'string') { try { p = JSON.parse(p); } catch (e) { p = {}; } }
      this.nLin = C.clamp(Math.round(C.num(p.linhas, opc.linhas || 100)), 10, 5000);
      this.nCol = C.clamp(Math.round(C.num(p.colunas, opc.colunas || 26)), 1, 260);
      this.cel = [];
      const est = p.estilos || {};
      Object.keys(p.celulas || {}).forEach((k) => { const R = lerRef(k); if (!R) return; const raw = p.celulas[k]; if (raw === '' || raw == null) return; this._c(R.r, R.c, true).v = String(raw); this.nLin = Math.max(this.nLin, R.r + 1); this.nCol = Math.max(this.nCol, R.c + 1); });
      Object.keys(est).forEach((k) => { const R = lerRef(k); if (!R || !est[k]) return; this._c(R.r, R.c, true).s = Object.assign({}, est[k]); });
      this.mesclas = (p.mesclas || []).map((m) => (typeof m === 'string' ? lerIntervalo(m) : m && m.r0 != null ? m : m && m.r != null ? { r0: m.r, c0: m.c, r1: m.r + (m.rs || 1) - 1, c1: m.c + (m.cs || 1) - 1 } : null)).filter((m) => m && (m.r1 > m.r0 || m.c1 > m.c0));
      this.larguras = {}; Object.keys(p.larguras || {}).forEach((k) => { const c = /^\d+$/.test(k) ? +k : colIndice(k); this.larguras[c] = C.clamp(C.num(p.larguras[k], LARG_PADRAO), 12, 1200); });
      this.alturas = {}; Object.keys(p.alturas || {}).forEach((k) => { this.alturas[+k - (/^\d+$/.test(k) && p.versao ? 1 : 0)] = C.clamp(C.num(p.alturas[k], ALT_PADRAO), 10, 600); });
      this.pagina = Object.assign({ formato: 'A4', orientacao: 'paisagem', largura: 297, altura: 210, margens: { sup: 12, inf: 12, esq: 12, dir: 12 }, fundo: '#ffffff' }, p.pagina || {});
      this.impressao = Object.assign({ grade: true, ajuste: 'largura', area: '' }, p.impressao || {});
      this.formas = Array.isArray(p.formas) ? C.copia(p.formas) : [];
      this._indiceMesclas(); this.recalcularTudo();
    }
    _c(r, c, criar) { let L = this.cel[r]; if (!L) { if (!criar) return null; L = this.cel[r] = []; } let x = L[c]; if (!x && criar) x = L[c] = {}; return x || null; }
    _indiceMesclas() { this._mi = new Map(); this.mesclas.forEach((m) => { for (let r = m.r0; r <= m.r1; r++) for (let c = m.c0; c <= m.c1; c++) this._mi.set(KEY(r, c), m); }); }
    /** Formato JSON salvo (compatível com o .planilha antigo: "celulas"). */
    getPlanilha() {
      const celulas = {}, estilos = {};
      this.cel.forEach((L, r) => { if (!L) return; L.forEach((x, c) => { if (!x) return; const k = refNome(r, c); if (x.v != null && x.v !== '') celulas[k] = x.v; if (x.s && Object.keys(x.s).length) estilos[k] = x.s; }); });
      const larguras = {}; Object.keys(this.larguras).forEach((c) => { larguras[colNome(+c)] = this.larguras[c]; });
      const alturas = {}; Object.keys(this.alturas).forEach((r) => { alturas[String(+r + 1)] = this.alturas[r]; });
      return C.copia({ tipo: 'planilha', versao: 1, linhas: this.nLin, colunas: this.nCol, celulas, estilos, mesclas: this.mesclas.map(nomeIntervalo), larguras, alturas, pagina: this.pagina, impressao: this.impressao, formas: this.formas });
    }
    setPlanilha(p) { this._carregar(p, this.opc); this.sel = { r: 0, c: 0 }; this.selFim = { r: 0, c: 0 }; this._redesenhar(); }
    // ─────────── fórmulas e dependências ───────────
    recalcularTudo() {
      this.arv = new Map(); this.deps = new Map(); this.rdeps = new Map(); this.val = new Map();
      this.cel.forEach((L, r) => { if (L) L.forEach((x, c) => { if (x && x.v != null && String(x.v)[0] === '=') this._registrar(KEY(r, c), x.v); }); });
      this.cel.forEach((L, r) => { if (L) L.forEach((x, c) => { if (x && x.v) this.valor(r, c); }); });
    }
    _registrar(k, raw) {
      const ant = this.deps.get(k); if (ant) ant.forEach((d) => { const s = this.rdeps.get(d); if (s) { s.delete(k); if (!s.size) this.rdeps.delete(d); } });
      this.deps.delete(k); this.arv.delete(k);
      if (raw == null || String(raw)[0] !== '=') return;
      let a; try { a = analisar(String(raw).slice(1)); } catch (e) { a = { k: 'err', v: e instanceof Erro ? e.cod : '#ERRO!' }; }
      this.arv.set(k, a); const refs = refsDe(a); this.deps.set(k, refs);
      refs.forEach((d) => { let s = this.rdeps.get(d); if (!s) this.rdeps.set(d, s = new Set()); s.add(k); });
    }
    /** Recalcula só quem depende (direta ou indiretamente) das células alteradas. */
    _recalcular(chaves) {
      const afet = new Set(), fila = [...chaves];
      while (fila.length) { const k = fila.pop(); if (afet.has(k)) continue; afet.add(k); const s = this.rdeps.get(k); if (s) s.forEach((d) => { if (!afet.has(d)) fila.push(d); }); }
      afet.forEach((k) => this.val.delete(k));
      afet.forEach((k) => this.valor(KR(k), KC(k)));
      return afet;
    }
    /** Valor calculado da célula (número, texto, booleano, '' ou Erro). */
    valor(r, c) {
      const k = KEY(r, c); if (this.val.has(k)) return this.val.get(k);
      const m = this._mi.get(k); if (m && (m.r0 !== r || m.c0 !== c)) return '';
      const x = this._c(r, c); const raw = x && x.v; let v;
      if (raw == null || raw === '') v = '';
      else if (String(raw)[0] !== '=') v = literal(raw, x.s && x.s.fmt);
      else {
        this._visita = this._visita || new Set();
        if (this._visita.has(k)) throw new Erro('#CICLO!');
        let a = this.arv.get(k); if (!a) { this._registrar(k, raw); a = this.arv.get(k); }
        this._visita.add(k);
        try {
          v = val1(avaliar(a, { ref: (rr, cc) => this.valor(rr, cc), rng: (A, B) => { const out = []; const r0 = Math.min(A.r, B.r), r1 = Math.max(A.r, B.r), c0 = Math.min(A.c, B.c), c1 = Math.max(A.c, B.c); for (let i = r0; i <= r1; i++) for (let j = c0; j <= c1; j++) { let vv; try { vv = this.valor(i, j); } catch (e) { vv = e instanceof Erro ? e : new Erro('#ERRO!'); } out.push(vv); } out.lin = r1 - r0 + 1; out.col = c1 - c0 + 1; out.r0 = r0; out.c0 = c0; return out; } }));   /* [350ª] o formato (linhas × colunas) do intervalo: PROCV, ÍNDICE, CORRESP… */
          if (v === undefined || v === null) v = '';
          if (typeof v === 'number' && !Number.isFinite(v)) v = new Erro('#NUM!');
        } catch (e) { v = e instanceof Erro ? e : new Erro('#ERRO!'); }
        this._visita.delete(k);
      }
      this.val.set(k, v); return v;
    }
    // ─────────── API scriptável ───────────
    /** Valor calculado: ler('B3') ou ler(2, 1). */
    ler(a, b) { const R = typeof a === 'number' ? { r: a, c: b } : lerRef(a); if (!R) return null; const v = this.valor(R.r, R.c); return v instanceof Erro ? v.cod : v; }
    /** [253ª] Atalhos da API de scripts: planilha.definir('B2', '=SOMA(A1:A3)'); planilha.celula('B2').valor / .formula / .texto. */
    definir(ref, valor) { return this.escrever(ref, valor); }
    celula(ref) {
      const self = this, R = lerRef(ref); if (!R) return null; const nome = refNome(R.r, R.c);
      return {
        ref: nome,
        get valor() { return self.ler(nome); }, set valor(v) { self.escrever(nome, v); },
        get formula() { return self.lerFormula(nome); }, get texto() { return self.exibicao(R.r, R.c).texto; },
        get estilo() { return self.estiloDe(R.r, R.c); },
        definir(v) { self.escrever(nome, v); return this; },
        estilizar(patch) { self.estilo(nome, patch); return this; },
        toString() { return String(self.ler(nome)); },
      };
    }
    lerFormula(a, b) { const R = typeof a === 'number' ? { r: a, c: b } : lerRef(a); if (!R) return null; const x = this._c(R.r, R.c); return x && x.v != null ? x.v : ''; }
    /** Escreve texto/número/fórmula numa célula (recalcula quem depende dela). */
    escrever(a, b, d) {
      let R, raw; if (typeof a === 'number') { R = { r: a, c: b }; raw = d; } else { R = lerRef(a); raw = b; } if (!R) return false;
      this._snap(); this._definir(R.r, R.c, raw); this._mudou(); return true;
    }
    /** Escreve uma matriz de valores a partir de uma célula: escreverIntervalo('A1', [[1,2],[3,4]]). */
    escreverIntervalo(ref, mat) {
      const R = lerRef(ref); if (!R || !Array.isArray(mat)) return false; this._snap();
      const ks = []; mat.forEach((lin, i) => (Array.isArray(lin) ? lin : [lin]).forEach((v, j) => { ks.push(this._definir(R.r + i, R.c + j, v, true)); }));
      this._recalcular(ks.filter((k) => k != null)); this._mudou(); return true;
    }
    _definir(r, c, raw, semRecalc) {
      if (r < 0 || c < 0 || c >= MAXC) return null;
      const m = this._mi.get(KEY(r, c)); if (m) { r = m.r0; c = m.c0; }
      const txt = raw == null ? '' : typeof raw === 'number' ? (Number.isInteger(raw) ? String(raw) : String(raw).replace('.', ',')) : typeof raw === 'boolean' ? (raw ? 'VERDADEIRO' : 'FALSO') : String(raw);
      if (txt === '') { const x = this._c(r, c); if (x) delete x.v; } else this._c(r, c, true).v = txt;
      this.nLin = Math.max(this.nLin, r + 1); this.nCol = Math.max(this.nCol, c + 1);
      const k = KEY(r, c); this._registrar(k, txt);
      if (!semRecalc) this._recalcular([k]);
      return k;
    }
    /** Mescla um intervalo ('A1:C2' ou índices). O conteúdo fica na primeira célula (se ela estiver vazia, sobe o primeiro valor achado). */
    mesclar(a, b, d, e) {
      let R = typeof a === 'number' ? { r0: Math.min(a, d), c0: Math.min(b, e), r1: Math.max(a, d), c1: Math.max(b, e) } : lerIntervalo(a); if (!R || (R.r0 === R.r1 && R.c0 === R.c1)) return false;
      this._snap();
      /* mesclas que tocam o intervalo: o intervalo cresce para cobri-las e elas saem */
      let mudou = true; while (mudou) { mudou = false; this.mesclas.forEach((m) => { if (m.r0 <= R.r1 && m.r1 >= R.r0 && m.c0 <= R.c1 && m.c1 >= R.c0 && (m.r0 < R.r0 || m.c0 < R.c0 || m.r1 > R.r1 || m.c1 > R.c1)) { R = { r0: Math.min(R.r0, m.r0), c0: Math.min(R.c0, m.c0), r1: Math.max(R.r1, m.r1), c1: Math.max(R.c1, m.c1) }; mudou = true; } }); }
      this.mesclas = this.mesclas.filter((m) => !(m.r0 <= R.r1 && m.r1 >= R.r0 && m.c0 <= R.c1 && m.c1 >= R.c0));
      const ancora = this._c(R.r0, R.c0, true); let primeiro = null; const ks = [];
      for (let r = R.r0; r <= R.r1; r++) for (let c = R.c0; c <= R.c1; c++) { if (r === R.r0 && c === R.c0) continue; const x = this._c(r, c); if (x && x.v != null && x.v !== '') { if (primeiro == null) primeiro = x.v; delete x.v; ks.push(KEY(r, c)); this._registrar(KEY(r, c), ''); } }
      if ((ancora.v == null || ancora.v === '') && primeiro != null) { ancora.v = primeiro; this._registrar(KEY(R.r0, R.c0), primeiro); ks.push(KEY(R.r0, R.c0)); }
      this.mesclas.push(R); this._indiceMesclas();
      for (let r = R.r0; r <= R.r1; r++) for (let c = R.c0; c <= R.c1; c++) ks.push(KEY(r, c));
      this._recalcular(ks); this.sel = { r: R.r0, c: R.c0 }; this.selFim = { r: R.r1, c: R.c1 }; this._mudou(); return true;
    }
    /** Desfaz a mesclagem que contém a célula (ou todas dentro do intervalo). */
    desmesclar(a, b) {
      const R = typeof a === 'number' ? { r0: a, c0: b, r1: a, c1: b } : lerIntervalo(a); if (!R) return false;
      const antes = this.mesclas.length, fora = this.mesclas.filter((m) => !(m.r0 <= R.r1 && m.r1 >= R.r0 && m.c0 <= R.c1 && m.c1 >= R.c0));
      if (fora.length === antes) return false; this._snap();
      const ks = []; this.mesclas.forEach((m) => { if (fora.indexOf(m) < 0) for (let r = m.r0; r <= m.r1; r++) for (let c = m.c0; c <= m.c1; c++) ks.push(KEY(r, c)); });
      this.mesclas = fora; this._indiceMesclas(); this._recalcular(ks); this._mudou(); return true;
    }
    /** Aplica estilo a um intervalo. patch.bordas: 'todas' | 'externas' | 'nenhuma' | 'inferior' | {t,b,l,r}. */
    estilo(intervalo, patch, semSnap) {
      const R = typeof intervalo === 'string' ? lerIntervalo(intervalo) : intervalo; if (!R || !patch) return false;
      if (!semSnap) this._snap();
      const p = Object.assign({}, patch), bd = p.bordas; delete p.bordas;
      for (let r = R.r0; r <= R.r1; r++) for (let c = R.c0; c <= R.c1; c++) {
        if (this.coberta(r, c)) continue; const x = this._c(r, c, true); const s = Object.assign({}, x.s || {}, p);
        Object.keys(s).forEach((k) => { if (s[k] === null || s[k] === '' || s[k] === false) delete s[k]; });
        if (bd !== undefined) {
          const m = this.mesclaEm(r, c) || { r1: r, c1: c }; const r1 = m.r1 != null ? m.r1 : r, c1 = m.c1 != null ? m.c1 : c;
          let b = null;
          if (bd === 'todas') b = { t: 1, b: 1, l: 1, r: 1 };
          else if (bd === 'externas') { b = Object.assign({}, s.bordas || {}); if (r === R.r0) b.t = 1; if (r1 >= R.r1) b.b = 1; if (c === R.c0) b.l = 1; if (c1 >= R.c1) b.r = 1; }
          else if (bd === 'inferior') { b = Object.assign({}, s.bordas || {}); if (r1 >= R.r1) b.b = 1; }
          /* [280ª] "na 'Planilha', coloque maiores opções para as bordas": superior, esquerda, direita, internas, só horizontais/verticais
             internas, externa grossa, inferior dupla e "tudo + grossa por fora" */
          else if (bd === 'superior') { b = Object.assign({}, s.bordas || {}); if (r === R.r0) b.t = 1; }
          else if (bd === 'esquerda') { b = Object.assign({}, s.bordas || {}); if (c === R.c0) b.l = 1; }
          else if (bd === 'direita') { b = Object.assign({}, s.bordas || {}); if (c1 >= R.c1) b.r = 1; }
          else if (bd === 'internas' || bd === 'horizontais' || bd === 'verticais') { b = Object.assign({}, s.bordas || {}); if (bd !== 'verticais' && r1 < R.r1) b.b = 1; if (bd !== 'verticais' && r > R.r0) b.t = 1; if (bd !== 'horizontais' && c1 < R.c1) b.r = 1; if (bd !== 'horizontais' && c > R.c0) b.l = 1; }
          else if (bd === 'grossa') { b = Object.assign({}, s.bordas || {}); if (r === R.r0) b.t = 1; if (r1 >= R.r1) b.b = 1; if (c === R.c0) b.l = 1; if (c1 >= R.c1) b.r = 1; if (r === R.r0 || r1 >= R.r1 || c === R.c0 || c1 >= R.c1) s.espBorda = 2.5; }
          else if (bd === 'dupla_inf') { b = Object.assign({}, s.bordas || {}); if (r1 >= R.r1) { b.b = 1; s.tipoBorda = 'dupla'; s.espBorda = Math.max(3, s.espBorda || 0); } }
          else if (bd === 'nenhuma') { delete s.espBorda; delete s.tipoBorda; }
          else if (bd && typeof bd === 'object') b = bd;
          if (b && Object.keys(b).some((k) => b[k])) s.bordas = b; else delete s.bordas;
        }
        x.s = s;
        if (p.fmt !== undefined) { const k = KEY(r, c); this._recalcular([k]); }
      }
      this._mudou(); return true;
    }
    larguraColuna(c, px) { if (typeof c === 'string') c = colIndice(c); if (px === undefined) return this.larguras[c] || LARG_PADRAO; this._snap(); this.larguras[c] = C.clamp(Math.round(px), 12, 1200); this._mudou(); return this.larguras[c]; }
    alturaLinha(r, px) { if (px === undefined) return this.alturas[r] || ALT_PADRAO; this._snap(); this.alturas[r] = C.clamp(Math.round(px), 10, 600); this._mudou(); return this.alturas[r]; }
    /** Matriz [linha][coluna] da área usada: { valor, texto, formula, estilo, mescla }. */
    matriz(intervalo) {
      const R = intervalo ? lerIntervalo(intervalo) : this.areaUsada(); if (!R) return [];
      const out = []; for (let r = R.r0; r <= R.r1; r++) { const L = []; for (let c = R.c0; c <= R.c1; c++) { const x = this._c(r, c), v = this.valor(r, c); L.push({ ref: refNome(r, c), valor: v instanceof Erro ? v.cod : v, texto: this.exibicao(r, c).texto, formula: x && x.v && String(x.v)[0] === '=' ? x.v : '', estilo: (x && x.s) || {}, mescla: this.mesclaEm(r, c) ? nomeIntervalo(this.mesclaEm(r, c)) : this.coberta(r, c) ? 'coberta' : '' }); } out.push(L); }
      return out;
    }
    areaUsada() {
      let r0 = Infinity, c0 = Infinity, r1 = -1, c1 = -1;
      this.cel.forEach((L, r) => { if (L) L.forEach((x, c) => { if (!x) return; const s = x.s || {}; if ((x.v != null && x.v !== '') || s.fundo || s.bordas) { r0 = Math.min(r0, r); c0 = Math.min(c0, c); r1 = Math.max(r1, r); c1 = Math.max(c1, c); } }); });
      this.mesclas.forEach((m) => { if (r1 < 0) return; if (m.r0 <= r1 && m.c0 <= c1 && m.r1 >= r0 && m.c1 >= c0) { r1 = Math.max(r1, m.r1); c1 = Math.max(c1, m.c1); r0 = Math.min(r0, m.r0); c0 = Math.min(c0, m.c0); } });
      return r1 < 0 ? null : { r0, c0, r1, c1 };
    }
    /** Área impressa na textura: a área de impressão definida ou a área usada (a partir de A1, para manter a posição). */
    areaImpressao() {
      const a = this.impressao && this.impressao.area ? lerIntervalo(this.impressao.area) : null; if (a) return a;
      const u = this.areaUsada(); if (!u) return null; return { r0: 0, c0: 0, r1: u.r1, c1: u.c1 };
    }
    mesclaEm(r, c) { const m = this._mi.get(KEY(r, c)); return m && m.r0 === r && m.c0 === c ? { r0: m.r0, c0: m.c0, r1: m.r1, c1: m.c1, rs: m.r1 - m.r0 + 1, cs: m.c1 - m.c0 + 1 } : null; }
    coberta(r, c) { const m = this._mi.get(KEY(r, c)); return !!m && (m.r0 !== r || m.c0 !== c); }
    estiloDe(r, c) { const x = this._c(r, c); return Object.assign({}, ESTILO_PADRAO, (x && x.s) || {}); }
    /** Como a célula aparece: { texto, alin, estilo, erro }. */
    exibicao(r, c) {
      const st = this.estiloDe(r, c), v = this.valor(r, c), erro = v instanceof Erro;
      const alin = st.alin || (erro || typeof v === 'boolean' ? 'center' : typeof v === 'number' ? 'right' : 'left');
      return { texto: formatar(v, st.fmt), alin, estilo: st, erro };
    }
    csv(sep) {
      sep = sep || ';'; const R = this.areaUsada(); if (!R) return ''; const out = [];
      for (let r = 0; r <= R.r1; r++) { const L = []; for (let c = 0; c <= R.c1; c++) { const s = this.exibicao(r, c).texto; L.push(new RegExp('[' + sep + '"\\n]').test(s) ? '"' + s.replace(/"/g, '""') + '"' : s); } out.push(L.join(sep)); }
      return out.join('\n');
    }
    /** Texto alinhado em colunas (para a impressora do PC simulado, que imprime texto). */
    texto() {
      const R = this.areaUsada(); if (!R) return ''; const larg = [];
      for (let c = 0; c <= R.c1; c++) { let w = 2; for (let r = 0; r <= R.r1; r++) w = Math.max(w, this.exibicao(r, c).texto.length); larg[c] = Math.min(30, w); }
      const out = []; for (let r = 0; r <= R.r1; r++) { const L = []; for (let c = 0; c <= R.c1; c++) { const e = this.exibicao(r, c), t = e.texto.slice(0, larg[c]); L.push(e.alin === 'right' ? t.padStart(larg[c]) : t.padEnd(larg[c])); } out.push(L.join('  ').replace(/\s+$/, '')); }
      return out.join('\n');
    }
    /** Importa CSV (";" ou ","). */
    importarCSV(txt) {
      this._snap(); this._carregar({}, this.opc); const sep = (String(txt).split('\n')[0].match(/;/g) || []).length >= (String(txt).split('\n')[0].match(/,/g) || []).length ? ';' : ',';
      String(txt || '').split(/\r?\n/).forEach((l, r) => { const cel = []; let cur = '', q = false; for (let i = 0; i < l.length; i++) { const ch = l[i]; if (q) { if (ch === '"') { if (l[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += ch; } else if (ch === '"') q = true; else if (ch === sep) { cel.push(cur); cur = ''; } else cur += ch; } cel.push(cur); cel.forEach((v, c) => { if (v !== '') this._definir(r, c, v, true); }); });
      this.recalcularTudo(); this._mudou();
    }
    // ─────────── desfazer ───────────
    _snap() { this.desf.push(JSON.stringify(this.getPlanilha())); if (this.desf.length > 120) this.desf.shift(); this.ref.length = 0; }
    desfazer() { if (!this.desf.length) return false; this.ref.push(JSON.stringify(this.getPlanilha())); this._carregar(JSON.parse(this.desf.pop()), this.opc); this._mudou(); return true; }
    refazer() { if (!this.ref.length) return false; this.desf.push(JSON.stringify(this.getPlanilha())); this._carregar(JSON.parse(this.ref.pop()), this.opc); this._mudou(); return true; }
    _mudou() { this._redesenhar(); if (typeof this.opc.onChange === 'function') try { this.opc.onChange(this); } catch (e) { /* ignora */ } }

    // ═══════════════════════════════ INTERFACE ═══════════════════════════════
    montar(el) {
      if (this.ui) this.desmontar();
      C.injetarCSS(el, 'sheetcalc', CSS);
      const a = this.opc.acoes || {};
      const raiz = document.createElement('div'); raiz.className = 'ofc-sc';
      const B = (id, rot, tit, ex) => `<button type="button" data-a="${id}" title="${esc(tit)}"${ex || ''}>${rot}</button>`;
      const arq = (a.novo ? B('novo', '🗋', 'Nova planilha') : '') + (a.abrir ? B('abrir', '📂', 'Abrir…') : '') + (a.salvar ? B('salvar', '💾', 'Salvar (Ctrl+S)') : '') + (a.imprimir ? B('imprimir', '🖨️', 'Imprimir') : '') + (a.extras || []).map((x, i) => B('extra' + i, x.rotulo, x.titulo || x.rotulo)).join('');
      raiz.innerHTML = `<div class="ofc-bar">${arq}${arq ? '<span class="ofc-sep"></span>' : ''}${B('desfazer', '↶', 'Desfazer (Ctrl+Z)')}${B('refazer', '↷', 'Refazer (Ctrl+Y)')}<span class="ofc-sep"></span>
        <select data-a="fonte" title="Fonte">${Object.keys(C.FONTES).map((f) => `<option>${esc(f)}</option>`).join('')}</select>
        <select data-a="tam" title="Tamanho da letra (pt)">${[6, 7, 8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 36, 48, 72].map((t) => `<option value="${t}">${t}</option>`).join('')}</select>
        ${B('b', '<b>N</b>', 'Negrito (Ctrl+B)')}${B('i', '<i>I</i>', 'Itálico (Ctrl+I)')}${B('u', '<u>S</u>', 'Sublinhado (Ctrl+U)')}
        <span class="ofc-rot">A</span><input type="color" data-a="cor" value="#111111" title="Cor do texto"><span class="ofc-rot">▧</span><input type="color" data-a="fundo" value="#ffff00" title="Cor de fundo (clique em ⌫ para tirar)">${B('semfundo', '⌫', 'Sem cor de fundo')}
        <span class="ofc-sep"></span>${B('esq', '⯇', 'Alinhar à esquerda')}${B('cen', '≡', 'Centralizar')}${B('dir', '⯈', 'Alinhar à direita')}${B('vtop', '⤒', 'Alinhar em cima')}${B('vmeio', '↕', 'Centralizar na vertical')}${B('vbaixo', '⤓', 'Alinhar embaixo')}${B('quebra', '↵', 'Quebrar texto automaticamente')}
        <span class="ofc-sep"></span><select data-a="bordas" title="Bordas"><option value="">Bordas…</option><option value="todas">▦ Todas</option><option value="externas">▢ Externas</option><option value="inferior">▁ Inferior</option><option value="superior">▔ Superior</option><option value="esquerda">▏ Esquerda</option><option value="direita">▕ Direita</option><option value="internas">┼ Internas</option><option value="horizontais">═ Horizontais internas</option><option value="verticais">║ Verticais internas</option><option value="grossa">▣ Externa grossa</option><option value="dupla_inf">‗ Inferior dupla</option><option value="nenhuma">✕ Nenhuma</option></select>
        <input type="color" data-a="corBorda" value="#111111" title="[280ª] Cor da borda (aplica nas células selecionadas)"><select data-a="espBorda" title="[280ª] Espessura da borda"><option value="1">─ fina</option><option value="2">━ média</option><option value="3">▬ grossa</option></select><select data-a="tipoBorda" title="[280ª] Estilo da linha da borda"><option value="">contínua</option><option value="tracejada">tracejada</option><option value="pontilhada">pontilhada</option><option value="dupla">dupla</option></select>
        <select data-a="fmt" title="Formato de número">${Object.keys(FORMATOS).map((k) => `<option value="${k}">${esc(FORMATOS[k])}</option>`).join('')}</select>
        <span class="ofc-sep"></span>${B('mesclar', '⊞ Mesclar', 'Mesclar células selecionadas')}${B('desmesclar', '⊟', 'Desfazer mesclagem')}
        <span class="ofc-sep"></span><span class="ofc-rot">Larg.</span><input type="number" data-a="larg" min="12" max="1200" style="width:56px" title="Largura da coluna (px)"><span class="ofc-rot">Alt.</span><input type="number" data-a="alt" min="10" max="600" style="width:50px" title="Altura da linha (px)">
        <span class="ofc-rot">Linhas</span><input type="number" data-a="nlin" min="10" max="5000" style="width:58px" title="Número de linhas"><span class="ofc-rot">Col.</span><input type="number" data-a="ncol" min="1" max="260" style="width:46px" title="Número de colunas"></div>
        <div class="ofc-fx"><input class="ofc-sc-ref" title="Célula ativa (digite uma referência ou intervalo e Enter)"><b style="color:#5b6474;font-style:italic">fx</b><input class="ofc-sc-fxi" placeholder="valor ou fórmula, ex.: =SOMA(A1:A5)" spellcheck="false"></div>
        <div class="ofc-sc-grade" tabindex="0"></div><div class="ofc-st"></div>`;
      el.appendChild(raiz);
      const q = (s) => raiz.querySelector(s);
      this.ui = { el, raiz, grade: q('.ofc-sc-grade'), fx: q('.ofc-sc-fxi'), refBox: q('.ofc-sc-ref'), st: q('.ofc-st'), ed: null, editando: false };
      this._ligarUI(); this._redesenhar();
      return this;
    }
    desmontar() { if (!this.ui) return; try { this.ui.raiz.remove(); } catch (e) { /* ignora */ } (this._limpar || []).forEach((f) => f()); this._limpar = []; this.ui = null; }
    focar() { if (this.ui) this.ui.grade.focus(); }
    faixa() { const a = this.sel, b = this.selFim; let R = { r0: Math.min(a.r, b.r), c0: Math.min(a.c, b.c), r1: Math.max(a.r, b.r), c1: Math.max(a.c, b.c) }; let mudou = true; while (mudou) { mudou = false; this.mesclas.forEach((m) => { if (m.r0 <= R.r1 && m.r1 >= R.r0 && m.c0 <= R.c1 && m.c1 >= R.c0 && (m.r0 < R.r0 || m.c0 < R.c0 || m.r1 > R.r1 || m.c1 > R.c1)) { R = { r0: Math.min(R.r0, m.r0), c0: Math.min(R.c0, m.c0), r1: Math.max(R.r1, m.r1), c1: Math.max(R.c1, m.c1) }; mudou = true; } }); } return R; }
    _redesenhar() {
      const U = this.ui; if (!U) return;
      const sx = U.grade.scrollLeft, sy = U.grade.scrollTop;
      let totW = 42; for (let c = 0; c < this.nCol; c++) totW += this.larguraColuna(c);
      let h = '<table class="ofc-sc-t" style="width:' + totW + 'px"><colgroup><col style="width:42px">';
      for (let c = 0; c < this.nCol; c++) h += `<col style="width:${this.larguraColuna(c)}px">`;
      h += '</colgroup><tr style="height:22px"><th class="cn" data-todos="1"></th>';
      for (let c = 0; c < this.nCol; c++) h += `<th data-hc="${c}">${colNome(c)}<div class="ofc-rz" data-rzc="${c}"></div></th>`;
      h += '</tr>';
      for (let r = 0; r < this.nLin; r++) {
        h += `<tr style="height:${this.alturaLinha(r)}px"><th class="rh" data-hr="${r}">${r + 1}<div class="ofc-rzr" data-rzr="${r}"></div></th>`;
        for (let c = 0; c < this.nCol; c++) {
          if (this.coberta(r, c)) continue;
          const m = this.mesclaEm(r, c), e = this.exibicao(r, c), s = e.estilo;
          let css = `text-align:${e.alin};`;
          if (s.b) css += 'font-weight:bold;'; if (s.i) css += 'font-style:italic;'; if (s.u) css += 'text-decoration:underline;';
          if (s.cor || e.erro) css += `color:${e.erro ? '#b91c1c' : s.cor};`; if (s.fundo) css += `background:${s.fundo};`;
          if (s.tam && s.tam !== 10) css += `font-size:${s.tam * 1.333}px;`; else css += 'font-size:13.3px;';
          if (s.fonte && s.fonte !== 'Arial') css += `font-family:${C.pilhaFonte(s.fonte).replace(/"/g, "'")};`; else css += 'font-family:Arial,Helvetica,sans-serif;';
          if (s.valin) css += `vertical-align:${s.valin === 'top' ? 'top' : s.valin === 'bottom' ? 'bottom' : 'middle'};`;
          const bd = s.bordas; if (bd) { const cb = s.corBorda || '#111', tb = s.tipoBorda === 'tracejada' ? 'dashed' : s.tipoBorda === 'pontilhada' ? 'dotted' : s.tipoBorda === 'dupla' ? 'double' : 'solid', eb = Math.max(s.tipoBorda === 'dupla' ? 3 : 1, Math.round(s.espBorda || 1)) + 'px ' + tb + ' ' + cb; if (bd.t) css += `border-top:${eb};`; if (bd.b) css += `border-bottom:${eb};`; if (bd.l) css += `border-left:${eb};`; if (bd.r) css += `border-right:${eb};`; }   /* [280ª] espessura, tipo e cor */
          h += `<td data-r="${r}" data-c="${c}"${m ? ` rowspan="${m.rs}" colspan="${m.cs}"` : ''}${s.quebra ? ' class="wr"' : ''} style="${css}">${esc(e.texto)}</td>`;
        }
        h += '</tr>';
      }
      U.grade.innerHTML = h + '</table>';
      U.grade.scrollLeft = sx; U.grade.scrollTop = sy;
      if (U.ed) { U.grade.appendChild(U.ed); this._posEditor(); }
      this._marcar();
    }
    _td(r, c) { return this.ui && this.ui.grade.querySelector(`td[data-r="${r}"][data-c="${c}"]`); }
    _marcar() {
      const U = this.ui; if (!U) return;
      U.grade.querySelectorAll('td.sel,td.at,th.hs').forEach((x) => x.classList.remove('sel', 'at', 'hs'));
      const R = this.faixa(), n = (R.r1 - R.r0 + 1) * (R.c1 - R.c0 + 1);
      if (n <= 6000) for (let r = R.r0; r <= R.r1; r++) for (let c = R.c0; c <= R.c1; c++) { const td = this._td(r, c); if (td) td.classList.add('sel'); }
      for (let c = R.c0; c <= R.c1; c++) { const th = U.grade.querySelector(`th[data-hc="${c}"]`); if (th) th.classList.add('hs'); }
      for (let r = R.r0; r <= R.r1; r++) { const th = U.grade.querySelector(`th[data-hr="${r}"]`); if (th) th.classList.add('hs'); }
      const at = this._td(this.sel.r, this.sel.c); if (at) at.classList.add('at');
      U.refBox.value = n > 1 ? nomeIntervalo(R) : refNome(this.sel.r, this.sel.c);
      if (!U.editando && document.activeElement !== U.fx && !(U.fx.getRootNode().activeElement === U.fx)) U.fx.value = this.lerFormula(this.sel.r, this.sel.c);
      /* barra de ferramentas reflete a célula ativa */
      const s = this.estiloDe(this.sel.r, this.sel.c), q = (k) => U.raiz.querySelector(`[data-a="${k}"]`);
      ['b', 'i', 'u'].forEach((k) => q(k).classList.toggle('on', !!s[k])); q('quebra').classList.toggle('on', !!s.quebra);
      q('fonte').value = C.nomeFonte(s.fonte) || 'Arial'; q('tam').value = String(s.tam || 10); q('fmt').value = s.fmt || 'geral';
      const ae = document.activeElement, rootAE = U.raiz.getRootNode().activeElement;
      [['larg', this.larguraColuna(this.sel.c)], ['alt', this.alturaLinha(this.sel.r)], ['nlin', this.nLin], ['ncol', this.nCol]].forEach(([k, v]) => { const i = q(k); if (i !== ae && i !== rootAE) i.value = v; });
      /* status: soma/média/contagem da seleção */
      if (n > 1 && n <= 20000) { let s2 = 0, ct = 0, cv = 0; for (let r = R.r0; r <= R.r1; r++) for (let c = R.c0; c <= R.c1; c++) { const v = this.valor(r, c); if (v !== '' && v != null) cv++; if (ehNum(v)) { s2 += v; ct++; } } U.st.innerHTML = `Soma: <b>${esc(fmtGeral(s2))}</b> · Média: <b>${ct ? esc(fmtGeral(s2 / ct)) : '—'}</b> · Contagem: <b>${cv}</b> · ${esc(nomeIntervalo(R))}`; }
      else { const x = this._c(this.sel.r, this.sel.c); U.st.innerHTML = `${esc(refNome(this.sel.r, this.sel.c))}${x && x.v && String(x.v)[0] === '=' ? ' · fórmula: <b>' + esc(x.v) + '</b>' : ''}${this.mesclaEm(this.sel.r, this.sel.c) ? ' · mesclada ' + esc(nomeIntervalo(this.mesclaEm(this.sel.r, this.sel.c))) : ''}`; }
    }
    _irPara(r, c, estender) {
      r = C.clamp(r, 0, this.nLin - 1); c = C.clamp(c, 0, this.nCol - 1);
      const m = this._mi.get(KEY(r, c)); if (m && !estender) { r = m.r0; c = m.c0; }
      if (estender) this.selFim = { r, c }; else { this.sel = { r, c }; this.selFim = { r, c }; }
      this._marcar(); const td = this._td(estender ? r : this.sel.r, estender ? c : this.sel.c) || (m ? this._td(m.r0, m.c0) : null);
      if (td && td.scrollIntoView) { const G = this.ui.grade, tr = td.getBoundingClientRect(), gr = G.getBoundingClientRect(), k = C.escalaDe(G); if (tr.bottom > gr.bottom) G.scrollTop += (tr.bottom - gr.bottom) / k + 4; else if (tr.top < gr.top + 24 * k) G.scrollTop -= (gr.top + 24 * k - tr.top) / k; if (tr.right > gr.right) G.scrollLeft += (tr.right - gr.right) / k + 4; else if (tr.left < gr.left + 42 * k) G.scrollLeft -= (gr.left + 42 * k - tr.left) / k; }
    }
    _mover(dr, dc, estender) {
      const base = estender ? this.selFim : this.sel; let r = base.r + dr, c = base.c + dc;
      if (!estender) { const m = this._mi.get(KEY(base.r, base.c)); if (m) { if (dr > 0) r = m.r1 + 1; if (dc > 0) c = m.c1 + 1; if (dr < 0) r = m.r0 - 1; if (dc < 0) c = m.c0 - 1; } }
      this._irPara(r, c, estender);
    }
    // ─────────── edição de célula ───────────
    _abrirEditor(inicial) {
      const U = this.ui; if (!U) return; if (U.ed) this._fecharEditor(false);
      const ed = document.createElement('input'); ed.type = 'text'; ed.className = 'ofc-sc-ed'; ed.spellcheck = false;
      ed.value = inicial != null ? inicial : this.lerFormula(this.sel.r, this.sel.c);
      U.ed = ed; U.editando = true; U.grade.appendChild(ed); this._posEditor();
      U.fx.value = ed.value;
      ed.addEventListener('input', () => { U.fx.value = ed.value; this._autoLargura(); });
      ed.addEventListener('keydown', (e) => this._teclaEditor(e, ed));
      ed.addEventListener('blur', () => { setTimeout(() => { if (U.ed === ed && !this._escolhendo && U.raiz.getRootNode().activeElement !== U.fx && document.activeElement !== U.fx) this._fecharEditor(true); }, 0); });
      ed.focus(); try { ed.setSelectionRange(ed.value.length, ed.value.length); } catch (e) { /* ignora */ }
      this._autoLargura();
    }
    _posEditor() {
      const U = this.ui; if (!U || !U.ed) return; const td = this._td(this.sel.r, this.sel.c); if (!td) return;
      const m = this.mesclaEm(this.sel.r, this.sel.c);
      Object.assign(U.ed.style, { left: (td.offsetLeft - 1) + 'px', top: (td.offsetTop - 1) + 'px', height: (td.offsetHeight + 2) + 'px', minWidth: (td.offsetWidth + 2) + 'px', width: (td.offsetWidth + 2) + 'px', fontSize: td.style.fontSize || '13px' }); void m;
    }
    _autoLargura() { const U = this.ui; if (!U || !U.ed) return; const td = this._td(this.sel.r, this.sel.c); const w0 = td ? td.offsetWidth + 2 : 80; U.ed.style.width = Math.max(w0, Math.min(600, U.ed.value.length * 8 + 16)) + 'px'; }
    _fecharEditor(gravar, valor) {
      const U = this.ui; if (!U || !U.ed) return; const ed = U.ed; U.ed = null; U.editando = false;
      const v = valor != null ? valor : ed.value; try { ed.remove(); } catch (e) { /* ignora */ }
      if (gravar && v !== this.lerFormula(this.sel.r, this.sel.c)) { this._snap(); this._definir(this.sel.r, this.sel.c, v); this._mudou(); }
      else this._marcar();
    }
    _teclaEditor(e, inp) {
      e.stopPropagation();
      const U = this.ui;
      if (e.key === 'Enter') { e.preventDefault(); const v = inp.value; if (inp === U.fx) { if (U.ed) this._fecharEditor(true, v); else if (v !== this.lerFormula(this.sel.r, this.sel.c)) { this._snap(); this._definir(this.sel.r, this.sel.c, v); this._mudou(); } } else this._fecharEditor(true); this._mover(e.shiftKey ? -1 : 1, 0); U.grade.focus(); }
      else if (e.key === 'Tab') { e.preventDefault(); if (inp === U.fx && !U.ed) { const v = inp.value; if (v !== this.lerFormula(this.sel.r, this.sel.c)) { this._snap(); this._definir(this.sel.r, this.sel.c, v); this._mudou(); } } else this._fecharEditor(true, inp.value); this._mover(0, e.shiftKey ? -1 : 1); U.grade.focus(); }
      else if (e.key === 'Escape') { e.preventDefault(); if (U.ed) this._fecharEditor(false); U.fx.value = this.lerFormula(this.sel.r, this.sel.c); U.grade.focus(); }
    }
    /** Clicar numa célula enquanto edita uma fórmula insere a referência (arrastando, o intervalo). */
    _modoFormula() { const U = this.ui; const inp = U.ed || ((U.raiz.getRootNode().activeElement === U.fx || document.activeElement === U.fx) ? U.fx : null); return inp && /^=/.test(inp.value) ? inp : null; }
    // ─────────── eventos ───────────
    _ligarUI() {
      const U = this.ui, G = U.grade, self = this; this._limpar = [];
      const cel = (e) => { const td = e.target.closest && e.target.closest('td[data-r]'); return td ? { r: +td.dataset.r, c: +td.dataset.c, td } : null; };
      const deTela = (e) => { const rn = U.raiz.getRootNode(), el = (rn && rn.elementFromPoint ? rn : document).elementFromPoint(e.clientX, e.clientY); return el && el.closest ? el.closest('td[data-r]') : null; };
      G.addEventListener('mousedown', (e) => {
        if (e.button !== 0) return;
        const rz = e.target.closest('[data-rzc],[data-rzr]');
        if (rz) {   /* redimensionar coluna/linha arrastando a borda do cabeçalho */
          e.preventDefault(); const col = rz.dataset.rzc != null, i = +(col ? rz.dataset.rzc : rz.dataset.rzr), k = C.escalaDe(G), x0 = e.clientX, y0 = e.clientY, v0 = col ? this.larguraColuna(i) : this.alturaLinha(i); let snap = false;
          const mv = (ev) => { if (!snap) { this._snap(); snap = true; } const v = v0 + ((col ? ev.clientX - x0 : ev.clientY - y0) / k); if (col) this.larguras[i] = C.clamp(Math.round(v), 12, 1200); else this.alturas[i] = C.clamp(Math.round(v), 10, 600); const cg = G.querySelectorAll('col')[i + 1]; if (col && cg) cg.style.width = this.larguras[i] + 'px'; else if (!col) { const tr = G.querySelectorAll('tr')[i + 1]; if (tr) tr.style.height = this.alturas[i] + 'px'; } };
          const up = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); if (snap) this._mudou(); };
          addEventListener('mousemove', mv); addEventListener('mouseup', up); return;
        }
        const hc = e.target.closest('th[data-hc]'), hr = e.target.closest('th[data-hr]'), todos = e.target.closest('th[data-todos]');
        if (hc || hr || todos) { e.preventDefault(); if (U.ed) this._fecharEditor(true); if (todos) { this.sel = { r: 0, c: 0 }; this.selFim = { r: this.nLin - 1, c: this.nCol - 1 }; } else if (hc) { const c = +hc.dataset.hc; if (e.shiftKey) this.selFim = { r: this.nLin - 1, c }; else { this.sel = { r: 0, c }; this.selFim = { r: this.nLin - 1, c }; } } else { const r = +hr.dataset.hr; if (e.shiftKey) this.selFim = { r, c: this.nCol - 1 }; else { this.sel = { r, c: 0 }; this.selFim = { r, c: this.nCol - 1 }; } } this._marcar(); G.focus(); return; }
        const p = cel(e); if (!p) return;
        const fx = this._modoFormula();
        if (fx && !(p.r === this.sel.r && p.c === this.sel.c && U.ed)) {   /* inserir referência na fórmula */
          e.preventDefault(); this._escolhendo = true;
          const ini = fx.selectionStart != null ? fx.selectionStart : fx.value.length, fim = fx.selectionEnd != null ? fx.selectionEnd : ini;
          const antes = fx.value.slice(0, ini), depois = fx.value.slice(fim); let ins = refNome(p.r, p.c);
          const por = (t) => { fx.value = antes + t + depois; const pos = antes.length + t.length; try { fx.setSelectionRange(pos, pos); } catch (er) { /* ignora */ } if (fx === U.ed) U.fx.value = fx.value; else if (U.ed) U.ed.value = fx.value; };
          por(ins);
          const mv = (ev) => { const td = deTela(ev); if (!td) return; const r2 = +td.dataset.r, c2 = +td.dataset.c; ins = r2 === p.r && c2 === p.c ? refNome(p.r, p.c) : nomeIntervalo({ r0: Math.min(p.r, r2), c0: Math.min(p.c, c2), r1: Math.max(p.r, r2), c1: Math.max(p.c, c2) }); por(ins); };
          const up = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); this._escolhendo = false; fx.focus(); };
          addEventListener('mousemove', mv); addEventListener('mouseup', up); return;
        }
        if (U.ed) this._fecharEditor(true);
        e.preventDefault(); G.focus();
        if (e.shiftKey) this._irPara(p.r, p.c, true); else this._irPara(p.r, p.c);
        const mv = (ev) => { const td = deTela(ev); if (td) { const r2 = +td.dataset.r, c2 = +td.dataset.c; if (r2 !== this.selFim.r || c2 !== this.selFim.c) { this.selFim = { r: r2, c: c2 }; this._marcar(); } } };
        const up = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); };
        addEventListener('mousemove', mv); addEventListener('mouseup', up);
      });
      G.addEventListener('dblclick', (e) => { const p = cel(e); if (!p) return; this._irPara(p.r, p.c); this._abrirEditor(); });
      G.addEventListener('keydown', (e) => {
        if (e.target !== G) return;
        const k = e.key, ctrl = e.ctrlKey || e.metaKey; e.stopPropagation();
        if (ctrl && /^[zZ]$/.test(k) && !e.shiftKey) { e.preventDefault(); this.desfazer(); return; }
        if (ctrl && (/^[yY]$/.test(k) || (/^[zZ]$/.test(k) && e.shiftKey))) { e.preventDefault(); this.refazer(); return; }
        if (ctrl && /^[bB]$/.test(k)) { e.preventDefault(); this._alternar('b'); return; }
        if (ctrl && /^[iI]$/.test(k)) { e.preventDefault(); this._alternar('i'); return; }
        if (ctrl && /^[uU]$/.test(k)) { e.preventDefault(); this._alternar('u'); return; }
        if (ctrl && /^[sS]$/.test(k)) { e.preventDefault(); if (this.opc.acoes && this.opc.acoes.salvar) this.opc.acoes.salvar(this); return; }
        if (ctrl && /^[cCxX]$/.test(k)) { e.preventDefault(); this._copiar(/^[xX]$/.test(k)); return; }
        if (ctrl && /^[vV]$/.test(k)) { if (this.clip) { e.preventDefault(); this._colar(); } return; }
        if (ctrl && /^[dD]$/.test(k)) { e.preventDefault(); this._preencherAbaixo(); return; }
        if (ctrl && /^[aA]$/.test(k)) { e.preventDefault(); this.sel = { r: 0, c: 0 }; this.selFim = { r: this.nLin - 1, c: this.nCol - 1 }; this._marcar(); return; }
        if (k === 'ArrowUp') { e.preventDefault(); this._mover(-1, 0, e.shiftKey); } else if (k === 'ArrowDown') { e.preventDefault(); this._mover(1, 0, e.shiftKey); }
        else if (k === 'ArrowLeft') { e.preventDefault(); this._mover(0, -1, e.shiftKey); } else if (k === 'ArrowRight') { e.preventDefault(); this._mover(0, 1, e.shiftKey); }
        else if (k === 'Enter') { e.preventDefault(); this._mover(e.shiftKey ? -1 : 1, 0); } else if (k === 'Tab') { e.preventDefault(); this._mover(0, e.shiftKey ? -1 : 1); }
        else if (k === 'Home') { e.preventDefault(); this._irPara(ctrl ? 0 : this.sel.r, 0); } else if (k === 'PageDown') { e.preventDefault(); this._mover(20, 0, e.shiftKey); } else if (k === 'PageUp') { e.preventDefault(); this._mover(-20, 0, e.shiftKey); }
        else if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); this._limparFaixa(); }
        else if (k === 'F2') { e.preventDefault(); this._abrirEditor(); }
        else if (k.length === 1 && !ctrl && !e.altKey) { e.preventDefault(); this._abrirEditor(k); }
      });
      G.addEventListener('paste', (e) => { const t = e.clipboardData && e.clipboardData.getData('text/plain'); if (!t) return; e.preventDefault(); this._colarTexto(t); });
      ['keyup', 'keypress'].forEach((ev) => G.addEventListener(ev, (e) => e.stopPropagation()));
      /* barra de fórmulas */
      U.fx.addEventListener('focus', () => { if (!U.ed) U.fx.value = this.lerFormula(this.sel.r, this.sel.c); });
      U.fx.addEventListener('input', () => { if (U.ed) U.ed.value = U.fx.value; });
      U.fx.addEventListener('keydown', (e) => this._teclaEditor(e, U.fx));
      U.refBox.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key !== 'Enter') return; e.preventDefault(); const R = lerIntervalo(U.refBox.value); if (R) { this.sel = { r: C.clamp(R.r0, 0, this.nLin - 1), c: C.clamp(R.c0, 0, this.nCol - 1) }; this.selFim = { r: C.clamp(R.r1, 0, this.nLin - 1), c: C.clamp(R.c1, 0, this.nCol - 1) }; this._marcar(); } G.focus(); });
      /* barra de ferramentas */
      const bar = U.raiz.querySelector('.ofc-bar'), a = this.opc.acoes || {};
      bar.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
      bar.addEventListener('keydown', (e) => e.stopPropagation());
      bar.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-a]'); if (!b) return; const id = b.dataset.a, R = this.faixa();
        if (U.ed) this._fecharEditor(true);
        if (id === 'novo') a.novo && a.novo(this); else if (id === 'abrir') a.abrir && a.abrir(this); else if (id === 'salvar') a.salvar && a.salvar(this); else if (id === 'imprimir') a.imprimir && a.imprimir(this);
        else if (/^extra\d+$/.test(id)) { const x = (a.extras || [])[+id.slice(5)]; if (x && x.fn) x.fn(this); }
        else if (id === 'desfazer') this.desfazer(); else if (id === 'refazer') this.refazer();
        else if (id === 'b' || id === 'i' || id === 'u' || id === 'quebra') this._alternar(id);
        else if (id === 'esq' || id === 'cen' || id === 'dir') this.estilo(R, { alin: { esq: 'left', cen: 'center', dir: 'right' }[id] });
        else if (id === 'vtop' || id === 'vmeio' || id === 'vbaixo') this.estilo(R, { valin: { vtop: 'top', vmeio: 'middle', vbaixo: 'bottom' }[id] });
        else if (id === 'semfundo') this.estilo(R, { fundo: null });
        else if (id === 'mesclar') { if (!this.mesclar(R.r0, R.c0, R.r1, R.c1)) this._aviso('Selecione duas ou mais células para mesclar.'); }
        else if (id === 'desmesclar') { if (!this.desmesclar(nomeIntervalo(R))) this._aviso('Não há células mescladas na seleção.'); }
        G.focus();
      });
      const on = (id, ev, fn) => { const el = bar.querySelector(`[data-a="${id}"]`); el.addEventListener(ev, () => { if (U.ed) this._fecharEditor(true); fn(el); }); };
      on('fonte', 'change', (el) => { this.estilo(this.faixa(), { fonte: el.value }); G.focus(); });
      on('tam', 'change', (el) => { this.estilo(this.faixa(), { tam: +el.value }); G.focus(); });
      on('cor', 'change', (el) => this.estilo(this.faixa(), { cor: el.value }));
      on('fundo', 'change', (el) => this.estilo(this.faixa(), { fundo: el.value }));
      on('bordas', 'change', (el) => { if (el.value) this.estilo(this.faixa(), { bordas: el.value }); el.value = ''; G.focus(); });
      on('corBorda', 'change', (el) => { this.estilo(this.faixa(), { corBorda: el.value }); G.focus(); });   /* [280ª] */
      on('espBorda', 'change', (el) => { this.estilo(this.faixa(), { espBorda: +el.value > 1 ? +el.value : null }); G.focus(); });
      on('tipoBorda', 'change', (el) => { this.estilo(this.faixa(), { tipoBorda: el.value || null }); G.focus(); });
      on('fmt', 'change', (el) => { this.estilo(this.faixa(), { fmt: el.value === 'geral' ? null : el.value }); G.focus(); });
      on('larg', 'change', (el) => { const v = C.num(el.value, 0); if (v >= 12) { const R = this.faixa(); this._snap(); for (let c = R.c0; c <= R.c1; c++) this.larguras[c] = C.clamp(Math.round(v), 12, 1200); this._mudou(); } });
      on('alt', 'change', (el) => { const v = C.num(el.value, 0); if (v >= 10) { const R = this.faixa(); this._snap(); for (let r = R.r0; r <= R.r1; r++) this.alturas[r] = C.clamp(Math.round(v), 10, 600); this._mudou(); } });
      on('nlin', 'change', (el) => { const v = Math.round(C.num(el.value, this.nLin)); this._snap(); this.nLin = C.clamp(v, 10, 5000); this._mudou(); });
      on('ncol', 'change', (el) => { const v = Math.round(C.num(el.value, this.nCol)); this._snap(); this.nCol = C.clamp(v, 1, 260); this._mudou(); });
      void self;
    }
    _aviso(t) { const U = this.ui; if (!U) return; U.st.innerHTML = '<b style="color:#b45309">' + esc(t) + '</b>'; }
    _alternar(k) { const R = this.faixa(), s = this.estiloDe(this.sel.r, this.sel.c); this.estilo(R, { [k]: !s[k] }); }
    _limparFaixa() { const R = this.faixa(); this._snap(); const ks = []; for (let r = R.r0; r <= R.r1; r++) for (let c = R.c0; c <= R.c1; c++) { const x = this._c(r, c); if (x && x.v != null) { delete x.v; const k = KEY(r, c); this._registrar(k, ''); ks.push(k); } } this._recalcular(ks); this._mudou(); }
    _copiar(cortar) {
      const R = this.faixa(), linhas = [];
      for (let r = R.r0; r <= R.r1; r++) { const L = []; for (let c = R.c0; c <= R.c1; c++) { const x = this._c(r, c); L.push({ v: x && x.v != null ? x.v : '', s: x && x.s ? C.copia(x.s) : null }); } linhas.push(L); }
      const mesc = this.mesclas.filter((m) => m.r0 >= R.r0 && m.r1 <= R.r1 && m.c0 >= R.c0 && m.c1 <= R.c1).map((m) => ({ r0: m.r0 - R.r0, c0: m.c0 - R.c0, r1: m.r1 - R.r0, c1: m.c1 - R.c0 }));
      this.clip = { R, linhas, mesc, cortar: !!cortar };
      const tsv = []; for (let r = R.r0; r <= R.r1; r++) { const L = []; for (let c = R.c0; c <= R.c1; c++) L.push(this.exibicao(r, c).texto); tsv.push(L.join('\t')); }
      try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(tsv.join('\n')).catch(() => {}); } catch (e) { /* ignora */ }
      this._aviso((cortar ? 'Recortado: ' : 'Copiado: ') + nomeIntervalo(R) + ' — Ctrl+V cola (as referências relativas se ajustam).');
    }
    _colar() {
      const K = this.clip; if (!K) return; this._snap();
      const r0 = this.sel.r, c0 = this.sel.c, dr = r0 - K.R.r0, dc = c0 - K.R.c0, ks = [];
      if (K.cortar) { for (let r = K.R.r0; r <= K.R.r1; r++) for (let c = K.R.c0; c <= K.R.c1; c++) { const x = this._c(r, c); if (x) { delete x.v; delete x.s; ks.push(KEY(r, c)); this._registrar(KEY(r, c), ''); } } this.mesclas = this.mesclas.filter((m) => !(m.r0 >= K.R.r0 && m.r1 <= K.R.r1 && m.c0 >= K.R.c0 && m.c1 <= K.R.c1)); }
      const alvo = { r0, c0, r1: r0 + K.linhas.length - 1, c1: c0 + K.linhas[0].length - 1 };
      this.mesclas = this.mesclas.filter((m) => !(m.r0 <= alvo.r1 && m.r1 >= alvo.r0 && m.c0 <= alvo.c1 && m.c1 >= alvo.c0));
      K.linhas.forEach((L, i) => L.forEach((x, j) => { const r = r0 + i, c = c0 + j; const raw = K.cortar ? x.v : deslocarFormula(x.v, dr, dc); const cc = this._c(r, c, true); if (raw === '') delete cc.v; else cc.v = raw; if (x.s) cc.s = C.copia(x.s); else delete cc.s; this._registrar(KEY(r, c), raw); ks.push(KEY(r, c)); this.nLin = Math.max(this.nLin, r + 1); this.nCol = Math.max(this.nCol, c + 1); }));
      K.mesc.forEach((m) => this.mesclas.push({ r0: m.r0 + r0, c0: m.c0 + c0, r1: m.r1 + r0, c1: m.c1 + c0 }));
      this._indiceMesclas(); this._recalcular(ks);
      if (K.cortar) this.clip = null;
      this.selFim = { r: alvo.r1, c: alvo.c1 }; this._mudou();
    }
    _colarTexto(t) {
      const linhas = String(t).replace(/\r/g, '').replace(/\n$/, '').split('\n').map((l) => l.split('\t'));
      this._snap(); const ks = []; linhas.forEach((L, i) => L.forEach((v, j) => { ks.push(this._definir(this.sel.r + i, this.sel.c + j, v, true)); }));
      this._recalcular(ks.filter((k) => k != null)); this.selFim = { r: this.sel.r + linhas.length - 1, c: this.sel.c + Math.max(...linhas.map((l) => l.length)) - 1 }; this._mudou();
    }
    /** Ctrl+D: copia a primeira linha da seleção para as de baixo (fórmulas com referências ajustadas). */
    _preencherAbaixo() {
      const R = this.faixa(); if (R.r1 <= R.r0) return; this._snap(); const ks = [];
      for (let c = R.c0; c <= R.c1; c++) { const x = this._c(R.r0, c); const raw = x && x.v != null ? x.v : ''; for (let r = R.r0 + 1; r <= R.r1; r++) { const cc = this._c(r, c, true); const v = deslocarFormula(raw, r - R.r0, 0); if (v === '') delete cc.v; else cc.v = v; if (x && x.s) cc.s = C.copia(x.s); this._registrar(KEY(r, c), v); ks.push(KEY(r, c)); } }
      this._recalcular(ks); this._mudou();
    }
  }
  /** Compatibilidade com o motor de fórmulas antigo do PC (window.OSFormula): avaliar(expr, get(ref)), tokens, intervalo, pos. */
  const FormulaCompat = {
    avaliar(expr, get) {
      const a = analisar(String(expr)); const v = val1(avaliar(a, { ref: (r, c) => get(refNome(r, c)), rng: (A, B) => { const out = []; for (let r = Math.min(A.r, B.r); r <= Math.max(A.r, B.r); r++) for (let c = Math.min(A.c, B.c); c <= Math.max(A.c, B.c); c++) out.push(get(refNome(r, c))); out.lin = Math.abs(A.r - B.r) + 1; out.col = Math.abs(A.c - B.c) + 1; return out; } }));
      return v;
    },
    tokens: (s) => tokens(String(s)).map((t) => ({ t: t.t === 'ref' ? 'id' : t.t, v: t.t === 'ref' ? String(s).slice(t.ini, t.fim) : t.v })),
    intervalo(a, b) { const R = lerIntervalo(a + ':' + b); const out = []; for (let r = R.r0; r <= R.r1; r++) for (let c = R.c0; c <= R.c1; c++) out.push(refNome(r, c)); return out; },
    pos(ref) { const R = lerRef(ref); return R ? { c: R.c, r: R.r } : null; },
  };
  SheetCalc.Erro = Erro;
  SheetCalc.Formula = { analisar, avaliar, tokens, deslocarFormula, refsDe, formatar, literal, numeroBR, colNome, colIndice, refNome, lerRef, lerIntervalo, nomeIntervalo, FUNCOES: Object.keys(FUN),
    /* [350ª] para js/os-simulators/app-sheet-calc/planilha-funcoes-350.js (mais funções + ajuda ao digitar): a tabela de funções e os conversores */
    FUN, Erro, paraNum, paraTxt, paraBool, numeros, plano, criterio, val1, ehNum, semAcento, get fmtGeral() { return typeof fmtGeral === 'function' ? fmtGeral : String; } };
  SheetCalc.FormulaCompat = FormulaCompat;
  SheetCalc.FORMATOS = FORMATOS;
  /** Lê o texto de um arquivo .planilha (JSON) ou .csv. */
  SheetCalc.deArquivo = function (texto, nome) {
    const t = String(texto || '');
    if (/\.csv$/i.test(nome || '') && !/^\s*\{/.test(t)) { const s = new SheetCalc({}); s.importarCSV(t); s.desf.length = 0; return s.getPlanilha(); }
    try { return JSON.parse(t || '{}'); } catch (e) { return {}; }
  };
  window.SheetCalc = SheetCalc;
})();
