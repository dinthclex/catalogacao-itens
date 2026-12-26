/* =====================================================================================================================
 * js/objetos/apocrifos-dados-376.js — [376ª] TEXTOS DOS APÓCRIFOS (dados e índice) — window.Apocrifos376.
 *
 * Pedido: "acrescente as referências que ainda não tiver, nos exemplos do modo estudo. Se houver algum apócrifo, pesquise sobre os livros
 * apócrifos e versões de domínio público."
 *
 * O que faz: guarda cada livro como uma lista de trechos numerados (sec: numeração única, como os ditos de Tomé ou as páginas do códice) ou de
 * capítulos e versículos, e responde às mesmas perguntas do texto da Bíblia (índices a partir de 100000), para a leitura em foco servir aos dois.
 * Os trechos marcados com cit: true são as citações pedidas, com as palavras do pedido. JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const BASE = 100000;
  const LIVROS = [
    { k: 'tome', n: 'Evangelho de Tomé', cur: 'Tomé', ab: ['tome', 'evangelho segundo tome', 'evangelho apocrifo de tome', 'ev de tome', 'evtome', 'evt', 'sao tome'], sec: true, tag: 'EVANGELHO APÓCRIFO', it: [
      [2, 'Jesus disse: “Aquele que busca continue buscando até encontrar. Quando encontrar, ele se perturbará. Ao se perturbar, ficará maravilhado e reinará sobre o Todo.”', true],
      [3, '“Pois bem, o reino está dentro de vós, e também está em vosso exterior. Quando conseguirdes conhecer a vós mesmos, então sereis conhecidos e compreendereis que sois filhos do Pai vivo.”', true],
      [114, '“Que Maria saia de nosso meio, pois as mulheres não são dignas da vida.” Jesus disse: “Eu mesmo vou guiá-la para torná-la macho, para que ela também possa tornar-se um espírito vivo semelhante a vós machos. Porque toda mulher que se tornar macho entrará no Reino do Céu.”', true]] },
    { k: 'filipe', n: 'Evangelho de Filipe', cur: 'Felipe', ab: ['felipe', 'filipe', 'evangelho de felipe', 'evangelho segundo felipe', 'evangelho segundo filipe', 'evangelho apocrifo de felipe', 'evangelho apocrifo de filipe'], sec: true, tag: 'EVANGELHO APÓCRIFO', it: [
      [32, 'Havia três que sempre caminhavam com o Senhor: sua mãe, Maria, sua irmã e Madalena, que era chamada sua companheira. Sua irmã, sua mãe e sua companheira todas chamavam-se Maria.', true]] },
    { k: 'judas', n: 'Evangelho de Judas', cur: 'Evangelho de Judas', ab: ['evangelho segundo judas', 'evangelho apocrifo de judas', 'evangelho de judas iscariotes'], sec: true, par: true, tag: 'EVANGELHO APÓCRIFO', it: [
      [36, '“Afaste-se dos outros e eu lhe contarei os mistérios do reino. É possível você alcançá-lo, mas você sofrerá muito.”', true],
      [56, '“Mas você excederá a todos eles. Pois você sacrificará o homem que me reveste.”', true]] },
    { k: 'maria', n: 'Evangelho de Maria Madalena', cur: 'Evangelho de Maria Madalena', ab: ['maria', 'maria madalena', 'maria magdalena', 'evangelho de maria', 'evangelho segundo maria', 'evangelho segundo maria magdalena', 'evangelho segundo maria madalena', 'evangelho de maria magdalena', 'evangelho apocrifo de maria madalena', 'evangelho apocrifo de maria magdalena', 'evangelho apocrifo de maria'], sec: true, tag: 'EVANGELHO APÓCRIFO', it: [
      [5, 'Maria Madalena se levantou, cumprimentou a todos e disse a seus irmãos: “Não vos lamentais nem sofrais, nem hesiteis, pois Sua Graça estará inteiramente convosco e vos protegerá. Antes, louvemos sua grandeza, pois Ele nos preparou e nos fez homens”.', true],
      [9, '“Será que ele realmente conversou em particular com uma mulher e não abertamente conosco? Devemos mudar de opinião e ouvirmos ela? Ele a preferiu a nós?”', true]] },
    { k: 'pedro', n: 'Evangelho de Pedro', cur: 'Evangelho de Pedro', ab: ['pedro', 'evangelho segundo pedro', 'evangelho apocrifo de pedro'], sec: true, tag: 'EVANGELHO APÓCRIFO', it: [
      [47, 'Depois todos se aproximaram, pedindo e suplicando que ordenasse ao centurião e aos soldados não contar a ninguém o que tinham visto.', true],
      [48, '“Para nós, diziam, é melhor ser culpado de gravíssimo pecado diante de Deus, do que cair nas mãos do povo judeu e ser lapidados”.', true],
      [49, 'Pilatos, então ordenou ao centurião e aos soldados que nada dissessem.', true]] },
  ];
  const EXEMPLOS = [
    { livro: 'Tomé', rot: 'II', ref: 'Tomé 2' }, { livro: 'Tomé', rot: 'III', ref: 'Tomé 3' }, { livro: 'Tomé', rot: 'CXIV (114)', ref: 'Tomé 114' }, { livro: 'Filipe (Felipe)', rot: '32', ref: 'Felipe 32' },
    { livro: 'Judas', rot: '36', ref: 'Evangelho de Judas (36)' }, { livro: 'Judas', rot: '56', ref: 'Evangelho de Judas (56)' }, { livro: 'Maria Madalena', rot: 'cap. 5 (pág. 9)', ref: 'Evangelho de Maria Madalena 5' }, { livro: 'Maria Madalena', rot: 'cap. 9 (pág. 17)', ref: 'Evangelho de Maria Madalena 9' },
    { livro: 'Pedro', rot: '47-49', ref: 'Evangelho de Pedro 47-49' }];
  let I = null, INI = null;
  function indice() { if (I) return I; I = []; INI = []; LIVROS.forEach((L, li) => { INI[li] = I.length; if (L.sec) L.it.forEach((x) => I.push({ l: li, c: null, v: x[0], t: x[1], cit: !!x[2], rot: x[3] })); else L.c.forEach((cap) => cap.v.forEach((x, i) => I.push({ l: li, c: cap.n, v: Array.isArray(x) ? x[0] : (cap.v0 || 1) + i, t: Array.isArray(x) ? x[1] : x }))); }); INI.push(I.length); return I; }
  const item = (g) => indice()[g - BASE], liv = (g) => { const x = item(g); return x && LIVROS[x.l]; };
  function nome(g) { const x = item(g); if (!x) return ''; const L = LIVROS[x.l]; return L.cur + (L.sep || ' ') + (x.c != null ? x.c + ':' + x.v : L.par ? '(' + x.v + ')' : x.v); }
  const todos = (l) => { indice(); const o = []; for (let i = INI[l]; i < INI[l + 1]; i++) o.push(BASE + i); return o; };
  const capitulo = (l, c) => todos(l).filter((g) => (item(g).c == null ? item(g).v === c : item(g).c === c));
  function faixa(l, c0, v0, c1, v1) { const p = (c, v) => (c || 0) * 1000 + v; const a = p(c0, v0), b = p(c1, v1 == null ? 999 : v1); return todos(l).filter((g) => { const x = item(g), q = x.c == null ? x.v : p(x.c, x.v); return q >= a && q <= b; }); }
  /** inclui (ou completa) um livro; os trechos já existentes com citação ficam como estão */
  function juntar(L) { const e = LIVROS.find((x) => x.k === L.k); I = null; if (!e) { LIVROS.push(L); return L; } const { it, ...r } = L; if (r.c) delete e.it; Object.assign(e, r, { ab: Array.from(new Set((e.ab || []).concat(L.ab || []))) }); if (it) { const cit = new Map(e.it.map((x) => [x[0], x])); e.it = it.map((x) => cit.get(x[0]) || x); cit.forEach((x, n) => { if (!it.some((y) => y[0] === n)) e.it.push(x); }); e.it.sort((a, b) => a[0] - b[0]); } return e; }
  window.Apocrifos376 = { BASE, LIVROS, EXEMPLOS, item, livro: liv, nome, todos, capitulo, faixa, juntar, tag: (g) => (liv(g) || {}).tag || 'LIVRO APÓCRIFO' };
})();
