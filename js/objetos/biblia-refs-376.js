/* =====================================================================================================================
 * js/objetos/biblia-refs-376.js — [376ª] INTERPRETADOR DE REFERÊNCIAS (Bíblia e apócrifos) e JANELA DE EXEMPLOS — window.BibliaRefs376.
 *
 * Pedido: "Referências como 'Mateus 26:59 - 26:62' significam os versículos 59 e 62 do capítulo 26. Não de 59 até 62, para isso, seria
 * 'Mateus 26:59-62'. Deve considerar variações." · "O interpretador textual deve ser robusto para identificar essas variações, as abreviações e
 * mais de um caracter branco entre os caracteres visíveis (no início ou no final, também), também. Além de entradas como 'Mateus 5:15-16 ARC',
 * sendo interpretado a referência apenas" · "Também variações como 'Marcos 10:01' (em vez de 'Marcos 10:1'). Padronize, para os exemplos, o
 * formato sem vírgula." · "Como são várias referências, implemente algum jeito organizado e simples de apresentar, ao se clicar no campo exemplos."
 *
 * Causa: o interpretador era UMA expressão regular por trecho entre ";": qualquer coisa a mais (vírgula depois do livro, sigla da versão, dois
 * livros sem ";", "26:59 - 26:62") derrubava a referência inteira.
 *
 * O que faz: o texto vira uma fila de palavras, números e sinais. Em cada ponto procura-se o nome de livro mais comprido que sirva (nome, sigla,
 * começo do nome ou nome com um erro de digitação), com o ordinal em qualquer forma (1, 1ª, I, Primeira). Depois do livro lê-se a parte dos
 * números até aparecer outro livro. O que não for livro nem número (ARC, NVI, parênteses de comentário) é ignorado.
 *   "a:b-c"      do versículo b ao c            "a:b - a:c"    só os versículos b e c do capítulo a
 *   "a:b, c"     os versículos b e c            "a:b - d:e"    de a:b até d:e (capítulos diferentes)
 *   "a-b"        do capítulo a ao b             "a:b; c:d"     o mesmo livro vale para o trecho seguinte
 *
 * [378ª] "se as referência estão aparecendo corretamente" — testados 171 formatos, os 31.102 versículos pelo nome, todas as siglas e 3.000 listas
 * sorteadas. Erravam e foram corrigidos:
 *   "Jo 3, 16", "Mt 5, 3-10", "João 3 16"   lia capítulos (3 e 16); agora capítulo e versículo, salvo lista seguida ("5, 6, 7") ou versículo que
 *                                           não existe ("Salmos 23, 91" = dois salmos)
 *   "Evangelho segundo São João 1:1"        abria 2 João ("segundo" virava 2)
 *   "2ª Carta de São Paulo aos Coríntios"   não achava ("Paulo" no meio do nome)
 *   "João 3:16a-18"                         parava no 16 (letra da metade do versículo)
 *   "Rm 8:28s" / "Rm 8:28ss"                só o 28; agora "s" = e o seguinte, "ss" = e os seguintes, até o fim do capítulo
 *   "Mateus" numa linha e "5:3" na outra    abria Mateus 1:1 junto (texto colado)
 *   "Pseudo-Mateus 14"                      abria o Mateus da Bíblia (parava no hífen)
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const sem = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const BASE = 100000;   /* os índices dos apócrifos começam aqui; os da Bíblia vão de 0 a 31 mil */
  const AP = () => window.Apocrifos376;

  /* siglas e nomes que as pessoas usam, além do nome e da sigla da tradução */
  const EXTRA = { 'Gênesis': 'gn gen gên', 'Êxodo': 'ex exo', 'Levítico': 'lv lev', 'Números': 'nm num', 'Deuteronômio': 'dt deut', 'Josué': 'js jos', 'Juízes': 'jz jui', 'Rute': 'rt rut', '1 Samuel': '1sm 1sam', '2 Samuel': '2sm 2sam',
    '1 Reis': '1rs 1re', '2 Reis': '2rs 2re', '1 Crônicas': '1cr 1cro 1paralipomenos', '2 Crônicas': '2cr 2cro 2paralipomenos', 'Esdras': 'ed esd', 'Neemias': 'ne neh', 'Ester': 'et est', 'Jó': 'jo_ job', 'Salmos': 'sl sal salmo ps', 'Provérbios': 'pv prov pr', 'Eclesiastes': 'ec ecl coelet',
    'Cantares': 'ct cant canticos canticodoscanticos cantaresdesalomao', 'Cânticos': 'ct cant cantares canticodoscanticos cantaresdesalomao', 'Isaías': 'is isa', 'Jeremias': 'jr jer', 'Lamentações': 'lm lam', 'Ezequiel': 'ez eze', 'Daniel': 'dn dan', 'Oseias': 'os ose', 'Joel': 'jl', 'Amós': 'am', 'Obadias': 'ob abdias', 'Jonas': 'jn jon', 'Miqueias': 'mq miq', 'Naum': 'na', 'Habacuque': 'hc hab habacuc', 'Sofonias': 'sf sof', 'Ageu': 'ag', 'Zacarias': 'zc zac', 'Malaquias': 'ml mal',
    'Mateus': 'mt mat evangelhodemateus evangelhosegundomateus saomateus', 'Marcos': 'mc mar mr evangelhodemarcos evangelhosegundomarcos saomarcos', 'Lucas': 'lc luc evangelhodelucas evangelhosegundolucas saolucas', 'João': 'jo joa evangelhodejoao evangelhosegundojoao saojoao', 'Atos': 'at act atosdosapostolos',
    'Romanos': 'rm rom', '1 Coríntios': '1co 1cor', '2 Coríntios': '2co 2cor', 'Gálatas': 'gl gal', 'Efésios': 'ef efe', 'Filipenses': 'fp fl fil', 'Colossenses': 'cl col', '1 Tessalonicenses': '1ts 1tes', '2 Tessalonicenses': '2ts 2tes', '1 Timóteo': '1tm 1tim', '2 Timóteo': '2tm 2tim', 'Tito': 'tt tit', 'Filemom': 'fm flm filemon', 'Hebreus': 'hb heb', 'Tiago': 'tg tia',
    '1 Pedro': '1pe 1pd 1ped', '2 Pedro': '2pe 2pd 2ped', '1 João': '1jo 1joa', '2 João': '2jo 2joa', '3 João': '3jo 3joa', 'Judas': 'jd epistoladejudas cartadejudas', 'Apocalipse': 'ap apo apoc revelacao apocalipsedejoao' };
  const ORD = { '1': '1', '2': '2', '3': '3', i: '1', ii: '2', iii: '3', primeiro: '1', primeira: '1', segundo: '2', segunda: '2', terceiro: '3', terceira: '3' };
  const LIGA = /^(de|do|da|dos|das|livro|epistola|carta|evangelho|segundo|sao|santo|santa|a|o|aos|as|os|ao|paulo|apostolo|profeta)$/;

  let M = null, nomes = null, comAp = false;
  function mapa(D) {
    if (M && comAp === !!AP()) return M; M = new Map(); nomes = []; comAp = !!AP();
    const por = (k, r, forte) => { k = sem(k).replace(/[^a-z0-9]/g, ''); if (!k) return; if (forte || !M.has(k)) M.set(k, r); };
    D.livros.forEach((L, i) => { const r = { l: i }; por(L.n, r, true); por(L.a, r, true); nomes.push([sem(L.n).replace(/[^a-z0-9]/g, ''), r]);
      Object.keys(EXTRA).forEach((n) => { if (sem(n) === sem(L.n)) EXTRA[n].split(' ').forEach((a) => { if (!a.endsWith('_')) por(a, r); }); }); });
    if (AP()) AP().LIVROS.forEach((L, i) => { const r = { ap: i }; [L.n].concat(L.ab || []).forEach((a) => por(a, r, true)); nomes.push([sem(L.n).replace(/[^a-z0-9]/g, ''), r]); });
    return M;
  }
  /* distância de edição ≤ 1 (com troca de letras vizinhas) */
  function quase(a, b) {
    if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; if (i === a.length && i === b.length) return true;
    const r = (x, y) => a.slice(x) === b.slice(y); return r(i + 1, i + 1) || r(i + 1, i) || r(i, i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && r(i + 2, i + 2));
  }
  const romano = (s) => { if (!/^(?=.)m{0,3}(cm|cd|d?c{0,3})(xc|xl|l?x{0,3})(ix|iv|v?i{0,3})$/.test(s)) return 0; const V = { i: 1, v: 5, x: 10, l: 50, c: 100, d: 500, m: 1000 }; let t = 0; for (let i = 0; i < s.length; i++) { const a = V[s[i]], b = V[s[i + 1]] || 0; t += a < b ? -a : a; } return t; };
  /* fila de sinais: palavra, número, ou um de  : , ; - ( ) */
  function fila(txt) {
    const s = sem(String(txt || '').normalize('NFC').replace(/(^|[^\p{L}])j\u00f3(?=[^\p{L}]|$)/giu, '$1job')).replace(/[\u2010-\u2015\u2212]/g, '-').replace(/(\d)\s*[ªº°]/g, '$1 ')
      .replace(/evangelho\s+segundo\s/g, 'evangelho de ').replace(/pseudo\s*-\s*/g, 'pseudo ').replace(/([a-z]{2,}\.?)[^\S\n]*\n\s*(?=\d+\s*(?:[:.,;\-\n]|$))/g, '$1 ')
      .replace(/(\d+)s(?![a-z])/g, (m, d) => (d.length < 4 ? d + '-' + (+d + 1) : m)).replace(/(\d)ss(?![a-z])/g, '$1-999').replace(/(\d)[a-d](?![a-z])(?!\s*\d)/g, '$1'), T = [], re = /[a-z]+|\d+|[:;,.()\-\n]/g; let m, fim = 0;
    while ((m = re.exec(s))) { const v = m[0], k = /[a-z]/.test(v) ? 'p' : /\d/.test(v) ? 'n' : v === '\n' ? ';' : v; T.push({ k, v, esp: m.index > fim }); fim = m.index + v.length; }
    return T;
  }
  /* livro que começa em i: { r, j } (j = primeiro sinal depois do nome). O nome mais comprido vence. */
  function livroEm(D, T, i) {
    const mp = mapa(D); let j = i, pre = '', achou = null; const o = T[i]; if (!o) return null;
    const tentar = (ini, prefixo) => { let q = prefixo; for (let k = ini, n = 0; k < T.length && n < 9; k++) { const t = T[k]; if (t.k === '.' && n) continue; if (t.k !== 'p' && !(t.k === 'n' && n)) break; q += t.v; n++; const r = mp.get(q); if (r && (!achou || k + 1 > achou.j)) achou = { r, j: k + 1, forte: true, q }; } };
    if (o.k === 'p') tentar(i, ''); else if (o.k === 'n' && !ORD[o.v]) tentar(i + 1, o.v);
    if (ORD[o.v]) { pre = ORD[o.v]; j = i + 1; while (T[j] && (T[j].k === '.' || (T[j].k === 'p' && /^(a|o)$/.test(T[j].v)) || (T[j].k === 'p' && LIGA.test(T[j].v) && T[j + 1] && T[j + 1].k === 'p'))) j++; const antes = achou; achou = null; tentar(j, pre); if (!achou) achou = antes; }
    if (achou) return achou;
    /* começo do nome ("apocal", "deuter") ou um erro de digitação ("Apocalispe") */
    const w = T[j]; if (!w || w.k !== 'p' || w.v.length < 3 || LIGA.test(w.v)) return null; const q = pre + w.v;
    let h = nomes.find(([n]) => n.startsWith(q)); if (!h && w.v.length >= 5) h = nomes.find(([n]) => quase(n, q)); return h ? { r: h[1], j: j + 1, fraco: true } : null;
  }
  /** texto livre → [{ r: livro, c, v0, v1 } | …] (c e v a partir de 1; v0 nulo = capítulo inteiro) */
  function analisar(D, txt) {
    const T = fila(txt), out = []; let i = 0, liv = null;
    const unico = (r) => (r.ap != null ? !!AP().LIVROS[r.ap].sec : D.livros[r.l].c.length === 1);
    while (i < T.length) {
      const L = livroEm(D, T, i);
      if (L) { let j = L.j; while (T[j] && /^[,.:(]$/.test(T[j].k)) j++; const t = T[j];
        const num = t && (t.k === 'n' || (t.k === 'p' && (/^(cap|caps|capitulo|capitulos|versiculo|versiculos|vers|ver|v|vv|pagina)$/.test(t.v) || (L.r.ap != null && romano(t.v)) || (!livroEm(D, T, j) && romano(t.v) && t.v.length > 1))));
        if (num) { liv = L.r; i = numeros(j); continue; }
        if (L.forte && L.q.length > 3 && !(t && t.k === 'p' && L.r.ap == null)) { liv = L.r; out.push({ r: L.r, c: L.r.ap != null ? null : 1, v0: L.r.ap != null ? null : 1, v1: L.r.ap != null ? null : 1, todo: L.r.ap != null }); i = L.j; continue; }
        i++; continue; }
      if (T[i].k === 'n' && liv && i > 0 && /^[;,]$/.test(T[i - 1].k)) { i = numeros(i); continue; }   /* "João 3:16; 4:2": o livro continua */
      i++;
    }
    return out;

    function numeros(i0) {
      let k = i0, cap = null, ult = null, esperaV = unico(liv), viuV = false; const so1 = unico(liv);
      const num = (p) => { const t = T[p]; if (!t) return 0; if (t.k === 'n') return +t.v; if (t.k === 'p') return romano(t.v); return 0; };
      const por = (c, v0, v1) => { ult = { r: liv, c, v0, v1 }; out.push(ult); };
      /* número depois do capítulo c, separado por vírgula ou espaço: é versículo? (ver o cabeçalho) */
      const versoEm = (p, c) => { const v = +T[p].v, q = T[p + 1], q2 = T[p + 2]; if (q && q.k === ':' && q2 && q2.k === 'n') return false; const cap1 = liv.ap != null ? AP().capitulo(liv.ap, c) : D.livros[liv.l].c[c - 1]; if (!cap1 || v < 1 || v > cap1.length) return false;
        return v !== c + 1 || !!(q && (q.k === '-' || (q.k === 'p' && /^(a|ate|ao)$/.test(q.v))) && q2 && q2.k === 'n' && !(T[p + 3] && T[p + 3].k === ':')); };
      while (k < T.length) {
        const t = T[k];
        if (k > i0 && (t.k === 'p' || t.k === 'n') && livroEm(D, T, k)) { const L = livroEm(D, T, k); let j = L.j; while (T[j] && /^[,.:(]$/.test(T[j].k)) j++; if ((L.forte || t.k === 'p') && T[j] && (T[j].k === 'n' || romano(T[j].v || '-')) && !(t.k === 'p' && t.v.length < 2)) return k; if (t.k === 'p' && L.forte && t.v.length > 3) return k; }
        if (t.k === 'p' && /^(cap|caps|capitulo|capitulos|c)$/.test(t.v) && num(k + (T[k + 1] && T[k + 1].k === '.' ? 2 : 1))) { esperaV = so1; k++; continue; }
        if (t.k === 'p' && /^(versiculo|versiculos|vers|ver|v|vv|vs)$/.test(t.v) && (cap != null || so1) && num(k + (T[k + 1] && T[k + 1].k === '.' ? 2 : 1))) { esperaV = true; k++; continue; }
        if (t.k === '.' || t.k === ',' || t.k === ':' || t.k === '(' || t.k === ')') { k++; continue; }
        if (t.k === ';') { return k + 1 < T.length && T[k + 1].k === 'n' && !livroEm(D, T, k + 1) ? numerosNovo(k + 1) : k + 1; }
        const e = t.k === 'p' && /^(e)$/.test(t.v), ate = t.k === '-' || (t.k === 'p' && /^(a|ate|ao)$/.test(t.v));
        if (e && num(k + 1) && T[k + 1].k === 'n') { k++; continue; }
        if (ate && num(k + 1) && ult) {
          const n1 = num(k + 1), dois = T[k + 2] && T[k + 2].k === ':' && num(k + 3);
          if (dois) { const n2 = num(k + 3); if (n1 === ult.c) por(ult.c, n2, n2); else { const a = ult; out.pop(); out.push({ r: liv, c: a.c, v0: a.v0 || 1, c1: n1, v1: n2 }); ult = { r: liv, c: n1, v0: n2, v1: n2 }; cap = n1; } k += 4; viuV = true; continue; }
          if (ult.v0 != null) ult.v1 = Math.max(ult.v0, n1); else if (n1 > ult.c) { const a = ult; out.pop(); out.push({ r: liv, c: a.c, v0: null, c1: n1, v1: null }); }
          k += 2; continue;
        }
        const n = num(k); if (!n || (t.k === 'p' && t.v.length === 1 && cap != null)) return k + (t.k === 'p' ? 0 : 1) + (t.k === 'p' ? 1 : 0);
        const sep = T[k + 1], sep2 = sep && /^[:.,]$/.test(sep.k) && T[k + 2] && T[k + 2].k === 'n';
        if (!so1 && sep && sep.k === ':' && sep2) { cap = n; esperaV = true; k += 2; const v = num(k); por(cap, v, v); viuV = true; k++; continue; }
        if (so1) { if (sep && sep.k === ':' && sep2 && n === 1) { k += 2; const v = num(k); por(1, v, v); k++; continue; } por(liv.ap != null ? null : 1, n, n); k++; continue; }
        if (cap == null) { cap = n; if (sep2 && !sep.esp && !T[k + 2].esp && !(T[k + 3] && T[k + 3].k === ':')) { k += 2; const v = num(k); por(cap, v, v); viuV = true; k++; continue; }   /* "Jo 3,16" e "Jo 3.16" */
          { const iv = sep2 && sep.k !== ':' ? k + 2 : sep && sep.k === 'n' && !livroEm(D, T, k + 1) ? k + 1 : 0; if (iv && versoEm(iv, n)) { k = iv; const v = num(k); por(cap, v, v); viuV = true; k++; continue; } }   /* [378ª] "Jo 3, 16" e "João 3 16" */
          const q = T[k + 1], q2 = T[k + 2]; const vem = (x) => x && x.k === 'p' && /^(versiculo|versiculos|vers|ver|v|vv|vs)$/.test(x.v); if (vem(q) || (q && /^[,.]$/.test(q.k) && vem(q2))) { k++; esperaV = true; continue; }
          por(cap, null, null); k++; continue; }
        if (viuV || esperaV) { por(cap, n, n); viuV = true; k++; continue; }
        cap = n; por(cap, null, null); k++;
      }
      return k;
    }
    function numerosNovo(p) { return numeros(p); }
  }
  /** texto livre → índices globais dos versículos (Bíblia: 0…; apócrifos: 100000…) */
  function refs(BT, txt) {
    if (!BT.dados) return []; const D = BT.dados, out = [], por = (g) => { if (g >= 0 && out.indexOf(g) < 0) out.push(g); };
    analisar(D, txt).forEach((x) => {
      if (x.r.ap != null) { if (x.todo) { AP().todos(x.r.ap).slice(0, AP().LIVROS[x.r.ap].inteiro && AP().LIVROS[x.r.ap].sec ? 60 : 1).forEach(por); return; } if (x.c != null && x.v0 == null) { AP().capitulo(x.r.ap, x.c).forEach(por); return; } AP().faixa(x.r.ap, x.c, x.v0, x.c1 == null ? x.c : x.c1, x.v1).forEach(por); return; }
      const caps = D.livros[x.r.l].c, c0 = x.c - 1, c1 = (x.c1 || x.c) - 1; if (!caps[c0]) return;
      for (let c = c0; c <= Math.min(c1, caps.length - 1); c++) { const a = c === c0 && x.v0 ? x.v0 - 1 : 0, b = c === c1 && x.v1 ? x.v1 - 1 : caps[c].length - 1; for (let v = a; v <= Math.min(b, caps[c].length - 1); v++) por(BT.indice(x.r.l, c, v)); }
    });
    return out;
  }
  /** nome da lista: trechos contínuos com "-", separados por "; " (o livro só é repetido quando muda) */
  function nomeLista(BT, L) {
    if (!L.length) return ''; const tr = []; L.forEach((g) => { const u = tr[tr.length - 1]; if (u && u[1] === g - 1 && BT.lv(g) === BT.lv(u[1]) && (g < BASE || BT.cp(g) !== BT.cp(u[1]) || BT.vs(g) === BT.vs(u[1]) + 1)) u[1] = g; else tr.push([g, g]); });
    let ant = null; return tr.map(([a, b]) => { const l = BT.lv(a), n = BT.nome(a), pre = l === ant ? n.slice(BT.nomeLivro(a).length + 1) : n; ant = l; if (a === b) return pre; if (BT.cp(a) === BT.cp(b)) return pre + '-' + BT.vs(b); return pre + ' a ' + BT.cp(b) + ':' + BT.vs(b); }).join('; ');
  }

  /* ═══════════════════ exemplos, por livro ═══════════════════ */
  const EXEMPLOS = ['Gênesis 1:1-5', 'Gênesis 3:16', 'Gênesis 6:7-8', 'Gênesis 6:16-17', 'Gênesis 6:17-19', 'Gênesis 11:6-7', 'Êxodo 1:15-16', 'Êxodo 3:8 - 3:10', 'Êxodo 7:17-18', 'Êxodo 9:1-6', 'Êxodo 9:14', 'Êxodo 10:21-22', 'Êxodo 11:5', 'Êxodo 13:21',
    'Êxodo 14:15-16', 'Êxodo 14:21', 'Êxodo 30:23-24', 'Êxodo 31:18', 'Êxodo 32:19', 'Êxodo 34:27', 'Levítico 10:8-11', 'Levítico 10:10', 'Levítico 11:45', 'Levítico 19:12', 'Levítico 24:20', '2 Crônicas 36:15', 'Salmos 23:1-6', 'Salmos 37:8-9', 'Jeremias 50:40', 'Daniel 12:4', 'Sofonias 1:14-15',
    'Mateus 5:3-10', 'Mateus 8:16', 'Mateus 13:55', 'Mateus 24:14', 'Mateus 24:24', 'Mateus 26:21', 'Mateus 26:59 - 26:62', 'Mateus 27:44', 'Marcos 6:13', 'Marcos 9:47-48', 'Marcos 10:1', 'Marcos 13:8', 'Marcos 16:9', 'Lucas 8:20-21', 'João 1:1-5', 'João 1:46', 'João 2:15', 'João 3:36', 'João 19:25', 'João 20:18', 'João 20:27 - 20:29',
    'Atos 2:20', 'Romanos 12:19', '1 Coríntios 6:13', '1 João 4:1', 'Apocalipse 1:20', 'Apocalipse 6:12', 'Apocalipse 9:18', 'Apocalipse 11:7', 'Apocalipse 13:1', 'Apocalipse 15:1', 'Apocalipse 20:4', 'Apocalipse 21:2', 'Apocalipse 21:8'];
  const css = '.ex376{position:fixed;z-index:2147483000;width:min(560px,94vw);max-height:min(560px,80vh);display:flex;flex-direction:column;background:#0f172a;color:#e2e8f0;border:1px solid #475569;border-radius:10px;box-shadow:0 14px 44px rgba(0,0,0,.6);font:13px system-ui}'
    + '.ex376 .t{display:flex;gap:6px;padding:8px;border-bottom:1px solid #1e293b;align-items:center}.ex376 .t input{flex:1;min-width:80px;background:#0b1220;color:#e2e8f0;border:1px solid #475569;border-radius:6px;padding:5px 8px;font:inherit}.ex376 .t button{background:#1e293b;color:#e2e8f0;border:1px solid #334155;border-radius:6px;padding:4px 9px;cursor:pointer;font:inherit}.ex376 .t button.on{background:#1d4ed8;border-color:#3b82f6}'
    + '.ex376 .c{overflow:auto;padding:4px 10px 10px}.ex376 h5{margin:10px 0 4px;font:600 12px system-ui;color:#fbbf24;letter-spacing:.03em}.ex376 .l{display:grid;grid-template-columns:128px 1fr;gap:6px;padding:4px 0;border-top:1px solid #1e293b;align-items:start}.ex376 .l>b{font-weight:600;padding-top:4px}'
    + '.ex376 .r{display:flex;flex-wrap:wrap;gap:5px}.ex376 .r button{background:#1e293b;color:#e2e8f0;border:1px solid #334155;border-radius:14px;padding:3px 10px;cursor:pointer;font:inherit}.ex376 .r button:hover,.ex376 .r button:focus-visible{background:#1d4ed8;border-color:#60a5fa}.ex376 .p{padding:7px 10px;border-top:1px solid #1e293b;min-height:34px;font:italic 13px Georgia,serif;color:#cbd5e1}@media(max-width:560px){.ex376 .l{grid-template-columns:1fr}}';
  let AB = null; const fecharEx = () => { if (AB) { AB.fechar(); AB = null; } };
  /** janela presa ao campo: exemplos agrupados por parte e livro; passar o mouse mostra o começo do texto; clicar escolhe */
  function abrirExemplos(BT, ancora, escolher) {
    if (AB) { const m = AB.anc === ancora; fecharEx(); if (m) return; }
    if (!document.getElementById('ex376-css')) { const s = document.createElement('style'); s.id = 'ex376-css'; s.textContent = css; document.head.appendChild(s); }
    const el = document.createElement('div'); el.className = 'ex376'; el.innerHTML = '<div class="t"><input type="search" placeholder="Procurar livro ou referência…"><button data-g="">Todos</button><button data-g="at">Antigo</button><button data-g="nt">Novo</button><button data-g="ap">Apócrifos</button><button data-x title="Fechar">✕</button></div><div class="c"></div><div class="p">Passe o mouse sobre uma referência para ver o começo do texto.</div>';
    (document.fullscreenElement || document.body).appendChild(el); const c = el.querySelector('.c'), p = el.querySelector('.p'), inp = el.querySelector('input'); let g = '';
    const grupos = { at: new Map(), nt: new Map(), ap: new Map() };
    EXEMPLOS.forEach((e) => { const L = refs(BT, e); if (!L.length) return; const l = BT.lv(L[0]), k = l < 39 ? 'at' : 'nt', n = BT.nomeLivro(L[0]); if (!grupos[k].has(n)) grupos[k].set(n, []); grupos[k].get(n).push([e.slice(n.length + 1), e, L[0]]); });
    if (AP()) AP().EXEMPLOS.forEach((e) => { const L = refs(BT, e.ref); if (!L.length) return; const n = e.livro; if (!grupos.ap.has(n)) grupos.ap.set(n, []); grupos.ap.get(n).push([e.rot, e.ref, L[0]]); });
    const pintar = () => { const q = sem(inp.value).trim(); let h = ''; [['at', 'Antigo Testamento'], ['nt', 'Novo Testamento'], ['ap', 'Apócrifos']].forEach(([k, t]) => { if (g && g !== k) return; let x = ''; grupos[k].forEach((rs, n) => { const ok = rs.filter((r) => !q || sem(n + ' ' + r[0]).includes(q) || sem(r[1]).includes(q)); if (ok.length) x += '<div class="l"><b>' + esc(n) + '</b><div class="r">' + ok.map((r) => '<button data-ref="' + esc(r[1]) + '" data-gi="' + r[2] + '">' + esc(r[0]) + '</button>').join('') + '</div></div>'; }); if (x) h += '<h5>' + t.toUpperCase() + '</h5>' + x; });
      c.innerHTML = h || '<p style="opacity:.7">Nenhum exemplo com esse texto.</p>'; el.querySelectorAll('[data-g]').forEach((b) => b.classList.toggle('on', b.dataset.g === g)); };
    pintar(); inp.oninput = pintar; inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') fecharEx(); if (e.key === 'Enter') { const b = c.querySelector('[data-ref]'); if (b) b.click(); } });
    const ver = (e) => { const b = e.target.closest('[data-ref]'); if (b) { const t = BT.limpo(BT.tx(+b.dataset.gi)); p.textContent = b.dataset.ref + ' — ' + (t.length > 150 ? t.slice(0, 150) + '…' : t); } }; c.addEventListener('pointerover', ver); c.addEventListener('focusin', ver);
    el.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.g != null) { g = b.dataset.g; pintar(); } else if (b.dataset.ref) { const r = b.dataset.ref; fecharEx(); escolher(r); } else fecharEx(); });
    const r = ancora.getBoundingClientRect(), w = el.offsetWidth, h = el.offsetHeight; el.style.left = Math.max(6, Math.min(innerWidth - w - 6, r.left)) + 'px'; el.style.top = Math.max(6, r.bottom + h + 6 < innerHeight ? r.bottom + 4 : r.top - h - 4) + 'px';
    const fora = (e) => { if (!el.contains(e.target) && !ancora.contains(e.target)) fecharEx(); }, tecla = (e) => { if (e.key === 'Escape') { e.stopPropagation(); fecharEx(); } };
    setTimeout(() => { document.addEventListener('pointerdown', fora, true); document.addEventListener('keydown', tecla, true); }, 0);
    AB = { el, anc: ancora, fechar() { document.removeEventListener('pointerdown', fora, true); document.removeEventListener('keydown', tecla, true); el.remove(); } }; inp.focus({ preventScroll: true });
  }
  window.BibliaRefs376 = { zerar: () => { M = null; }, BASE, refs, analisar, nomeLista, livroEm: (D, t) => { const L = livroEm(D, fila(t), 0); return L && L.r.l != null ? L.r.l : -1; }, EXEMPLOS, abrirExemplos, fecharExemplos: fecharEx };
})();
