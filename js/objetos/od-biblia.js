/* =====================================================================================================================
 * js/objetos/od-biblia.js — [320ª rodada] OBJETO BÍBLIA (texto completo, folheável, com NARRAÇÃO EM FOCO) e o seu MODO ESTUDO — window.Biblia320.
 *
 * Pedido verbatim: "Sobre um novo objeto Bíblia, deve ter o modo estudo. E na sua apresentação deve ter um 3D detalhado do livro da bíblia com o
 * volume de páginas que varia de ambos lados do livro, assim como os rolos do cinematógrafo que esvazia o rolo de um lado e enche o rolo do outro
 * lado. Deve ser possível folheá-lo no cenário 3D e no modo de estudo. Quando uma escritura for citada com o narrador, uma janela ou na tela cheia
 * deve aparecer uma animação focando no(s) versículo(s) em que se está narrando. Ambas páginas devem ser renderizadas e as curvas do papel quando o
 * livro está aberto devem ser renderizadas toda a escritura das páginas visíveis deve aparecer, tendo a escritura narrada em foco. As que estão no
 * entorno ficam desfocadas neste momento. [...] As transições, entre o início e o fim, duram o tempo da narração com margens de tempo no início e
 * no fim." (prompt "2 prompt-IA bíblia, livro.txt": ObjetoBiblia — texto embutido comprimido, índice Livro → Capítulo → Versículo, paginação
 * dinâmica, sumário clicável, irParaVersiculo, iniciarNarracao, dispose).
 *
 * TEXTO: Almeida Recebida (AR) 1.7, domínio público (almeidarecebida.org), em assets/biblia/almeida-recebida-ar.js (JSON gzip + base64, 1,7 MB),
 * carregado SOB DEMANDA (tag <script> dinâmica — funciona em file:///) e descompactado com DecompressionStream('gzip'). [palavras] = acréscimos do
 * tradutor, impressos em itálico (como nas edições impressas).
 * PAGINAÇÃO: a Bíblia inteira é paginada de verdade em DUAS COLUNAS (cada versículo começa numa linha, número em vermelho; cada livro começa numa
 * página nova, com o título nas duas colunas; "CAPÍTULO N" no alto do capítulo; cabeçalho corrido e número da página). A largura das palavras vem
 * de uma tabela de larguras por letra medida uma vez na fonte (rápido: ~700 mil palavras em décimos de segundo). Folha de papel-bíblia ~0,045 mm:
 * as duas pilhas têm o volume certo para cada abertura (Gênesis: quase tudo à direita; Apocalipse: quase tudo à esquerda).
 * NARRAÇÃO EM FOCO (janela ou tela cheia): a Bíblia aberta na página do versículo, as DUAS páginas com todo o texto e a curva do papel; um shader
 * mistura a página nítida com a página desfocada usando o retângulo do versículo (borda suave) — o versículo narrado fica nítido e o entorno
 * desfocado e um pouco escurecido; vinheta. A câmera chega perto (margem inicial), desliza ao longo do versículo com um leve giro durante a fala
 * (voz do navegador, pt-BR) e se afasta na margem final; versículos seguintes: o foco escorrega para o próximo (ou para a outra página — a
 * "transição para o outro lado"); se o próximo está em outra abertura, a câmera recua, as folhas viram e ela volta a mergulhar.
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const CC = window.CatalogoCasa, PI = Math.PI;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, suave = (p) => p * p * (3 - 2 * p);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, ty) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { type: ty || 'ok', duration: 2800 }); } catch (e) { /* ignora */ } };
  const L3 = () => window.Livro320, E3 = () => window.Estudo320;
  const ARQ = 'assets/biblia/almeida-recebida-ar.js';
  const sem = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

  /* ═════════════════════════════ 1. TEXTO (carga sob demanda + índice) ═════════════════════════════ */
  const BT = { dados: null, _p: null, V: null };
  function carregarScript() {
    return new Promise((ok, falha) => {
      if (window.BibliaDados320 && window.BibliaDados320.ar) { ok(); return; }
      const s = document.createElement('script'); s.src = ARQ; s.async = true;
      s.onload = () => ok(); s.onerror = () => falha(new Error('não foi possível ler ' + ARQ));
      document.head.appendChild(s);
    });
  }
  async function descompactar(b64) {
    const bin = atob(b64), u8 = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    if (typeof DecompressionStream === 'undefined') throw new Error('este navegador não tem DecompressionStream (gzip)');
    const txt = await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
    return JSON.parse(txt);
  }
  /** carrega e indexa: V = { l, c, v (Uint16Array), t (textos) }, ini[l][c] = índice global do 1º versículo */
  BT.carregar = function () {
    if (BT.dados) return Promise.resolve(BT.dados);
    if (BT._p) return BT._p;
    BT._p = (async () => {
      await carregarScript();
      const d = await descompactar(window.BibliaDados320.ar.gz);
      if (window.Apocrifos376 && Apocrifos376.carregar) await Apocrifos376.carregar();   /* [376ª] deuterocanônicos completos */
      let n = 0; d.livros.forEach((L) => L.c.forEach((c) => { n += c.length; }));
      const l = new Uint8Array(n), c = new Uint16Array(n), v = new Uint16Array(n), t = new Array(n), ini = [];
      let k = 0; d.livros.forEach((L, li) => { ini[li] = []; L.c.forEach((cap, ci) => { ini[li][ci] = k; cap.forEach((txt, vi) => { l[k] = li; c[k] = ci; v[k] = vi; t[k] = txt; k++; }); }); });
      BT.V = { l, c, v, t, n, ini }; BT.dados = d;
      try { window.BibliaDados320.ar.gz = null; } catch (e) { /* libera a string base64 */ }
      return d;
    })();
    BT._p.catch(() => { BT._p = null; });
    return BT._p;
  };
  BT.pronto = () => !!BT.dados;
  /** [365ª] número de palavras do texto (sem os colchetes dos acréscimos do tradutor), contado uma vez */
  BT.palavras = () => { if (BT._np != null) return BT._np; let n = 0; const t = BT.V ? BT.V.t : []; for (let i = 0; i < t.length; i++) { const w = BT.limpo(t[i]).trim(); if (w) n += w.split(/\s+/).length; } BT._np = n; return n; };
  /* [376ª] perguntas que servem à Bíblia e aos apócrifos (índices a partir de 100000: ver apocrifos-dados-376.js) */
  const apo = (gi) => (gi >= 100000 && window.Apocrifos376) || null;
  BT.tx = (gi) => { const A = apo(gi); if (A) { const x = A.item(gi); return x ? x.t : undefined; } return BT.V.t[gi]; };
  BT.lv = (gi) => { const A = apo(gi); if (A) { const x = A.item(gi); return x ? 1000 + x.l : undefined; } return BT.V.l[gi]; };
  BT.cp = (gi) => { const A = apo(gi); if (A) { const x = A.item(gi); return x ? x.c : undefined; } return BT.V.c[gi] + 1; };
  BT.vs = (gi) => { const A = apo(gi); if (A) { const x = A.item(gi); return x ? x.v : undefined; } return BT.V.v[gi] + 1; };
  BT.nomeLivro = (gi) => { const A = apo(gi); return A ? A.livro(gi).cur : BT.dados.livros[BT.V.l[gi]].n; };
  BT.nome = (gi) => { const A = apo(gi); if (A) return A.nome(gi); const V = BT.V; return BT.dados.livros[V.l[gi]].n + ' ' + (V.c[gi] + 1) + ':' + (V.v[gi] + 1); };
  BT.limpo = (s) => String(s || '').replace(/[\[\]]/g, '');
  BT.indice = (l, c, v) => { const V = BT.V; if (!V || !V.ini[l] || V.ini[l][c] == null) return -1; const g = V.ini[l][c] + v; return (g < V.n && V.l[g] === l && V.c[g] === c) ? g : -1; };
  /* [376ª] "O interpretador textual deve ser robusto": nomes, siglas, vírgula depois do livro, espaços a mais, sigla da versão, "26:59 - 26:62" —
     tudo em js/objetos/biblia-refs-376.js */
  BT.livro = (txt) => window.BibliaRefs376.livroEm(BT.dados, txt);
  BT.refs = (txt) => window.BibliaRefs376.refs(BT, txt);
  BT.nomeLista = (lista) => window.BibliaRefs376.nomeLista(BT, lista);

  /* ═════════════════════════════ 2. PAGINAÇÃO (a Bíblia inteira, duas colunas) ═════════════════════════════ */
  /* unidades de referência: página de 1000 × 1480 (a proporção 14,5 × 21,5 cm); o canvas real é escalado */
  const LAY = { W: 1000, H: 1480, mExt: 78, mInt: 72, topo: 118, pe: 96, gut: 34, fonte: 20.5, lh: 24.4, fam: 'Georgia, "Times New Roman", serif' };
  LAY.colW = (LAY.W - LAY.mExt - LAY.mInt - LAY.gut) / 2; LAY.nLin = Math.floor((LAY.H - LAY.topo - LAY.pe) / LAY.lh);
  const FRENTE = 4;   /* páginas antes de Gênesis: 0 rosto · 1–2 sumário · 3 nota da versão */
  let PG = null;
  function fontes() { return { F: LAY.fonte + 'px ' + LAY.fam, FI: 'italic ' + LAY.fonte + 'px ' + LAY.fam, FN: 'bold 12.5px ' + LAY.fam }; }
  /* [378ª] "Folhear páginas, se estão sendo impressas corretamente" — conferidas linha por linha, 30 % das linhas do meio dos versículos paravam
     antes da margem direita. Causas: (1) o número do versículo era medido com a letra do texto (20,5) e não com a dele (12,5 em negrito), então a
     1ª linha quebrava cedo demais; (2) nenhuma palavra era dividida em sílabas (ver js/quebra-linhas-378.js) e o desenho parava de abrir os
     espaços em 2,4×. Agora todas as linhas do meio encostam nas duas margens. Item de linha: palavras de a até b − 1; ac = letra em que a primeira
     começa (0 = inteira); bc = letra em que a última é cortada (0 = inteira). */
  function paginarTudo() {
    if (PG) return PG;
    const V = BT.V, f = fontes(), cv = document.createElement('canvas'), g = cv.getContext('2d'); g.font = f.F;
    const tab = new Float64Array(0x2100).fill(-1); tab[91] = tab[93] = 0;   /* colchetes: só marcam o itálico */
    const larg = (w) => { let s = 0; for (let i = 0; i < w.length; i++) { const c = w.charCodeAt(i); let x = tab[c]; if (x === undefined || x < 0) { x = g.measureText(w[i]).width; if (c < 0x2100) tab[c] = x; } s += x; } return s; };
    const sp = g.measureText(' ').width, hy = g.measureText('-').width; g.font = f.FN; const numW = []; for (let n = 0; n < 200; n++) numW.push(g.measureText(String(n)).width + 5); g.font = f.F;
    const QL = window.QuebraLinhas378.criar({ W: LAY.colW, sp, hy, larg });
    const pags = [], vPag = new Int32Array(V.n), livroPag = [], N = LAY.nLin;
    let pag = null, col = 0, lin = 0;
    const nova = () => { pag = { it: [], ini: 0, l: -1, c0: -1, c1: -1 }; pags.push(pag); col = 0; lin = 0; };
    const cabe = (n) => { if (lin + n <= N) return; if (col === 0) { col = 1; lin = pag.ini; } else nova(); };
    const marcar = (gi) => { const l = V.l[gi], c = V.c[gi]; if (pag.l < 0) { pag.l = l; pag.c0 = c; } pag.c1 = c; pag.l1 = l; };
    let lAnt = -1, cAnt = -1;
    for (let gi = 0; gi < V.n; gi++) {
      const l = V.l[gi], c = V.c[gi];
      if (l !== lAnt) { nova(); livroPag[l] = pags.length - 1; pag.it.push({ k: 'L', l }); pag.ini = 4; lin = 4; lAnt = l; cAnt = -1; }
      if (c !== cAnt) { cabe(3); pag.it.push({ k: 'C', c, l, col, lin }); lin += 2; cAnt = c; }
      const ls = QL.linhas(V.t[gi].split(/\s+/), numW[V.v[gi] + 1]);
      for (let i = 0; i < ls.length; i++) { const q = ls[i]; cabe(1); marcar(gi); if (!i) vPag[gi] = pags.length - 1; pag.it.push({ k: 'V', g: gi, a: q.a, ac: q.ac, b: q.b, bc: q.bc, n: !i, col, lin, fim: i === ls.length - 1 }); lin++; }
    }
    const total = 2 * Math.ceil((FRENTE + pags.length + 1) / 2);
    PG = { pags, vPag, livroPag, total, folhas: total / 2 };
    return PG;
  }
  /** página (índice do livro inteiro) de um versículo; abertura (folhas viradas) que a mostra */
  const idxDe = (gi) => FRENTE + paginarTudo().vPag[gi];
  /** [378ª] nome de uma abertura, com os números IMPRESSOS nas duas páginas: usado no painel e no Folhear em 3D. Causa: o Folhear mostrava a contagem
      das folhas desde a capa (Levítico 10:10 saía "páginas 109–110", e o papel traz 106 e 107). */
  function nomeAbertura(k, curto) {
    const P = paginarTudo(), um = (i) => { if (i < 0 || i >= FRENTE + P.pags.length) return ''; if (i < FRENTE) return ['rosto', 'sumário', 'sumário', 'nota da versão'][i]; const p = P.pags[i - FRENTE]; return 'p. ' + (i - FRENTE + 1).toLocaleString('pt-BR') + (curto ? '' : ' ' + BT.dados.livros[p.l].n + ' ' + (p.c0 + 1)); };
    const a = um(2 * k - 1), b = um(2 * k); if (a === b) return a; return [a, b].filter(Boolean).join(' · ') || (k ? 'fim' : 'capa');
  }
  const aberturaDe = (idx) => (idx % 2 === 0 ? idx / 2 : (idx + 1) / 2);
  /** posições (unidades de referência) das colunas: a página da direita (índice par) tem a margem interna à esquerda */
  const colX = (idx, col) => (idx % 2 === 0 ? LAY.mInt : LAY.mExt) + col * (LAY.colW + LAY.gut);
  const linY = (lin) => LAY.topo + lin * LAY.lh;
  /** retângulos do versículo gi (x0, y0, x1, y1 normalizados 0–1 no canvas da página), por página */
  function retangulos(gi) {
    const P = paginarTudo(), out = new Map();
    for (let p = P.vPag[gi]; p < P.pags.length && p <= P.vPag[gi] + 1; p++) {
      P.pags[p].it.forEach((it) => { if (it.k !== 'V' || it.g !== gi) return; const idx = FRENTE + p, k = idx + ':' + it.col; const x0 = colX(idx, it.col) - 6, x1 = x0 + LAY.colW + 12, y0 = linY(it.lin) + 3, y1 = linY(it.lin + 1) - 1;
        const r = out.get(k); if (r) { r.y0 = Math.min(r.y0, y0); r.y1 = Math.max(r.y1, y1); } else out.set(k, { idx, x0, x1, y0, y1 }); });
    }
    return Array.from(out.values()).map((r) => ({ idx: r.idx, x0: r.x0 / LAY.W, x1: r.x1 / LAY.W, y0: r.y0 / LAY.H, y1: r.y1 / LAY.H }));
  }

  /* ═════════════════════════════ 3. DESENHO DAS PÁGINAS ═════════════════════════════ */
  const COR = { papel: '#f5f0e3', tinta: '#1d1813', vermelho: '#8b1d2c', regua: 'rgba(40,30,20,.45)' };
  function fundo(g, idx) {
    g.fillStyle = COR.papel; g.fillRect(0, 0, LAY.W, LAY.H);
    const dir = idx % 2 === 0, gr = g.createLinearGradient(dir ? 0 : LAY.W, 0, dir ? LAY.W * 0.1 : LAY.W * 0.9, 0); gr.addColorStop(0, 'rgba(60,40,20,.20)'); gr.addColorStop(1, 'rgba(60,40,20,0)'); g.fillStyle = gr; g.fillRect(0, 0, LAY.W, LAY.H);
    if (BT.pronto()) verso(g, idx);
  }
  /** papel fino: a sombra do que está impresso no verso. [378ª] Causa: eram faixas iguais em todas as páginas, começando sempre na margem de fora:
      nas da direita passavam 6 unidades da coluna, e apareciam até quando o outro lado está em branco (fim do livro). Agora são as linhas do verso
      de verdade, espelhadas, com o comprimento de cada uma; como nas Bíblias, caem atrás das linhas da frente. */
  function verso(g, idx) {
    const v = idx % 2 === 0 ? idx + 1 : idx - 1, P = paginarTudo(), p = P.pags[v - FRENTE]; g.fillStyle = 'rgba(40,30,20,.042)'; const faixa = (x, y, w, h) => g.fillRect(LAY.W - x - w, y, w, h || 7);
    if (v < 0) return; if (v < FRENTE) { const D = BT.dados.livros; if (v === 0) { faixa(320, 505, 360, 50); faixa(265, 596, 470, 50); } else if (v < 3) (v === 1 ? D.slice(0, 39) : D.slice(39)).forEach((b, i) => { const y = v === 1 ? 240 + i * 29.5 : 190 + i * 38; faixa(LAY.mExt + 30, y, b.n.length * 9.6); faixa(LAY.W - 142, y, 34); }); return; }
    if (!p) return; const f = fontes();
    p.it.forEach((it) => {
      if (it.k === 'L') { const w = BT.dados.livros[it.l].n.length * 27; faixa((LAY.W - w) / 2, LAY.topo + 18, w, 28); return; }
      const x = colX(v, it.col), y = linY(it.lin) + 8; if (it.k === 'C') { faixa(x + LAY.colW / 2 - 56, linY(it.lin + 1) - 8, 112, 9); return; }
      let w = LAY.colW; if (it.fim) { g.font = f.F; w = Math.min(w, g.measureText(BT.limpo(BT.V.t[it.g].split(/\s+/).slice(it.a, it.b).join(' ').slice(it.ac))).width + (it.n ? 16 : 0)); } faixa(x, y, w);
    });
  }
  function desenharFrente(g, idx) {
    const P = paginarTudo(), D = BT.dados, W = LAY.W; g.fillStyle = COR.tinta; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    if (idx === 0) { g.font = 'bold 74px ' + LAY.fam; g.fillText('BÍBLIA', W / 2, 560); g.fillText('SAGRADA', W / 2, 650); g.font = 'italic 28px ' + LAY.fam; g.fillText('Antigo e Novo Testamento', W / 2, 740); g.font = '24px ' + LAY.fam; g.fillText('Tradução de João Ferreira de Almeida', W / 2, 1050); g.fillText('Almeida Recebida (AR)', W / 2, 1090); g.fillStyle = COR.vermelho; g.fillRect(W / 2 - 120, 690, 240, 3); return; }
    if (idx === 1 || idx === 2) {
      g.font = 'bold 34px ' + LAY.fam; g.fillText(idx === 1 ? 'SUMÁRIO' : '', W / 2, 150);
      g.font = 'bold 22px ' + LAY.fam; g.fillStyle = COR.vermelho; g.fillText(idx === 1 ? 'ANTIGO TESTAMENTO' : 'NOVO TESTAMENTO', W / 2, idx === 1 ? 205 : 150);
      const lista = idx === 1 ? D.livros.slice(0, 39) : D.livros.slice(39), base = idx === 1 ? 0 : 39, y0 = idx === 1 ? 250 : 200, lh = idx === 1 ? 29.5 : 38;
      const x0 = idx % 2 === 0 ? LAY.mInt + 30 : LAY.mExt + 30, x1 = W - (idx % 2 === 0 ? LAY.mExt : LAY.mInt) - 30;
      lista.forEach((b, i) => { const y = y0 + i * lh; g.textAlign = 'left'; g.fillStyle = COR.tinta; g.font = '21px ' + LAY.fam; g.fillText(b.n, x0, y); g.textAlign = 'right'; const pn = String(P.livroPag[base + i] + 1); g.fillText(pn, x1, y); const wn = g.measureText(b.n).width; g.textAlign = 'left'; g.fillStyle = 'rgba(40,30,20,.45)'; let s = ''; while (g.measureText(s + ' .').width < x1 - x0 - wn - g.measureText(pn).width - 24) s += ' .'; g.fillText(s, x0 + wn + 6, y); });
      return;
    }
    if (idx === 3) { g.font = 'italic 22px ' + LAY.fam; const txt = ['Texto: Almeida Recebida (AR), versão 1.7,', 'domínio público (almeidarecebida.org).', '', 'Palavras em itálico foram acrescentadas pelo', 'tradutor para dar sentido em português.', '', '66 livros · 1.189 capítulos · ' + BT.V.n.toLocaleString('pt-BR') + ' versículos', BT.palavras().toLocaleString('pt-BR') + ' palavras', P.pags.length.toLocaleString('pt-BR') + ' páginas em duas colunas']; txt.forEach((t, i) => g.fillText(t, W / 2, 560 + i * 34));   /* [365ª] + o número de palavras (antes das páginas) */ }
  }
  /** [375ª E] posição de cada palavra de uma linha (a mesma conta do desenho), para a leitura palavra a palavra */
  function leiauteLinha(g, it, idx) {
    const V = BT.V, f = fontes(), ws = V.t[it.g].split(/\s+/), x0 = colX(idx, it.col), ac = it.ac || 0, bc = it.bc || 0;
    /* itálico: estado de colchete no começo da linha */
    let ital = false; const andar = (w, n) => { for (let j = 0; j < n; j++) { if (w[j] === '[') ital = true; else if (w[j] === ']') ital = false; } }; for (let i = 0; i < it.a; i++) andar(ws[i], ws[i].length); if (ac) andar(ws[it.a], ac);
    let x = x0; if (it.n) { g.font = f.FN; x += g.measureText(String(V.v[it.g] + 1)).width + 5; }
    /* pedaços (palavra, itálico?) e larguras reais; [378ª] a primeira e a última podem ser só um pedaço da palavra: o hífen entra aqui */
    const pedacos = []; let tot = 0;
    for (let i = it.a; i < it.b; i++) {
      const w = ws[i], de = i === it.a ? ac : 0, ate = i === it.b - 1 && bc ? bc : w.length, partes = []; let buf = de && w[de - 1] === '-' ? '-' : '', it2 = ital;
      for (let j = de; j < ate; j++) { const ch = w[j]; if (ch === '[' || ch === ']') { if (buf) partes.push([buf, it2]); buf = ''; it2 = ch === '['; ital = it2; } else buf += ch; }
      if (ate < w.length && w[ate - 1] !== '-') buf += '-';
      if (buf) partes.push([buf, it2]); ital = it2;
      let lw = 0; partes.forEach((p) => { g.font = p[1] ? f.FI : f.F; p.push(g.measureText(p[0]).width); lw += p[2]; });
      pedacos.push({ i, partes, lw, u0: de / w.length, u1: ate / w.length }); tot += lw;
    }
    g.font = f.F; const sp = g.measureText(' ').width, livre = x0 + LAY.colW - x, nEsp = Math.max(1, pedacos.length - 1);
    const esp = (!it.fim && pedacos.length > 1) ? Math.min(sp * 7, (livre - tot) / nEsp) : Math.min(sp, (livre - tot) / nEsp);
    pedacos.forEach((p) => { p.x = x; x += p.lw + esp; }); return { x0, pedacos };
  }
  function desenharLinhaV(g, it, idx) {
    const V = BT.V, f = fontes(), y = linY(it.lin + 1) - 6, L = leiauteLinha(g, it, idx);
    if (it.n) { g.font = f.FN; g.fillStyle = COR.vermelho; g.textAlign = 'left'; g.fillText(String(V.v[it.g] + 1), L.x0, y - 6); }
    g.fillStyle = COR.tinta; g.textAlign = 'left';
    L.pedacos.forEach((p) => { let x = p.x; p.partes.forEach((q) => { g.font = q[1] ? f.FI : f.F; g.fillText(q[0], x, y); x += q[2]; }); });
  }
  /** palavras do versículo gi com o retângulo de cada uma (0–1 na página idx) e a coluna (cx0–cx1). [378ª] uma palavra dividida no fim da linha vem
      em dois itens com o mesmo i; u0–u1 = que parte da palavra é cada um */
  let _med375 = null;
  function palavrasDe(gi) {
    const P = paginarTudo(), g = _med375 || (_med375 = document.createElement('canvas').getContext('2d')), out = [];
    for (let p = P.vPag[gi]; p < P.pags.length && p <= P.vPag[gi] + 1; p++) P.pags[p].it.forEach((it) => {
      if (it.k !== 'V' || it.g !== gi) return; const idx = FRENTE + p, L = leiauteLinha(g, it, idx), c0 = colX(idx, it.col) - 6, y0 = (linY(it.lin) + 3) / LAY.H, y1 = (linY(it.lin + 1) - 1) / LAY.H;
      L.pedacos.forEach((q) => out.push({ i: q.i, u0: q.u0, u1: q.u1, gi, idx, col: it.col, linha: it.lin, x0: (q.x - 2) / LAY.W, x1: (q.x + q.lw + 2) / LAY.W, y0, y1, cx0: c0 / LAY.W, cx1: (c0 + LAY.colW + 12) / LAY.W }));
    });
    return out;
  }
  function desenharPaginaBiblia(idx, g, W, H) {
    g.setTransform(W / LAY.W, 0, 0, H / LAY.H, 0, 0); fundo(g, idx);
    if (!BT.pronto()) return;
    const P = paginarTudo();
    if (idx < FRENTE) { desenharFrente(g, idx); return; }
    const p = P.pags[idx - FRENTE]; if (!p) return;
    const D = BT.dados, dir = idx % 2 === 0;
    /* cabeçalho corrido e número */
    g.fillStyle = COR.tinta; g.textBaseline = 'alphabetic'; g.font = 'italic 20px ' + LAY.fam; g.textAlign = 'center';
    const ln = D.livros[p.l] ? D.livros[p.l].n : ''; g.fillText(ln.toUpperCase() + ' ' + (p.c0 + 1) + (p.c1 !== p.c0 && p.l1 === p.l ? '–' + (p.c1 + 1) : ''), LAY.W / 2, 72);
    g.font = 'bold 21px ' + LAY.fam; g.textAlign = dir ? 'right' : 'left'; g.fillText(String(idx - FRENTE + 1), dir ? LAY.W - LAY.mExt : LAY.mExt, 72);
    g.fillStyle = COR.regua; g.fillRect(dir ? LAY.mInt : LAY.mExt, 86, LAY.colW * 2 + LAY.gut, 1.5);
    /* fio entre as colunas */
    const xm = colX(idx, 0) + LAY.colW + LAY.gut / 2; g.fillRect(xm - 0.6, linY(p.ini) - 4, 1.2, LAY.nLin * LAY.lh - linY(p.ini) + LAY.topo);
    p.it.forEach((it) => {
      if (it.k === 'L') { g.fillStyle = COR.tinta; g.textAlign = 'center'; g.font = 'bold 40px ' + LAY.fam; g.fillText(D.livros[it.l].n.toUpperCase(), LAY.W / 2, LAY.topo + 46); g.fillStyle = COR.vermelho; g.fillRect(LAY.W / 2 - 60, LAY.topo + 62, 120, 2.5); return; }
      if (it.k === 'C') { g.fillStyle = COR.vermelho; g.textAlign = 'center'; g.font = 'bold 17px ' + LAY.fam; g.fillText((D.livros[it.l].n === 'Salmos' ? 'SALMO ' : 'CAPÍTULO ') + (it.c + 1), colX(idx, it.col) + LAY.colW / 2, linY(it.lin + 1) + 2); return; }
      desenharLinhaV(g, it, idx);
    });
    g.fillStyle = COR.regua; g.font = '17px ' + LAY.fam; g.textAlign = 'center'; g.fillText(String(idx - FRENTE + 1), LAY.W / 2, LAY.H - 46);
  }

  /* ═════════════════════════════ 4. RUNTIME (o livro de Livro320 + foco com desfoque) ═════════════════════════════ */
  function blurDe(cvSrc) {
    const cv = document.createElement('canvas'); cv.width = cvSrc.width; cv.height = cvSrc.height; const g = cv.getContext('2d');
    if ('filter' in g) { g.filter = 'blur(' + Math.max(2, cvSrc.width / 260).toFixed(1) + 'px)'; g.drawImage(cvSrc, 0, 0); g.filter = 'none'; }
    else { const p = document.createElement('canvas'); p.width = Math.max(8, cvSrc.width / 7 | 0); p.height = Math.max(8, cvSrc.height / 7 | 0); p.getContext('2d').drawImage(cvSrc, 0, 0, p.width, p.height); g.imageSmoothingEnabled = true; g.drawImage(p, 0, 0, cv.width, cv.height); }
    return cv;
  }
  let RT_CLASSE = null;
  function classeRT() {
    if (RT_CLASSE) return RT_CLASSE;
    const Base = L3().LivroRT;
    RT_CLASSE = class BibliaRT extends Base {
      montar() { super.montar(); if (this.c.foco) { [this.mE, this.mD].forEach((m) => this._foco(m)); this.atualizarTex(); } }   /* o atualizarTex da base rodou antes dos uniforms existirem */
      _foco(m) {
        const T = this.T, u = { mapBlur: { value: null }, focos: { value: [new T.Vector4(0, 0, 0, 0), new T.Vector4(0, 0, 0, 0), new T.Vector4(0, 0, 0, 0)] }, ativo: { value: 0 }, pena: { value: 0.06 }, forca: { value: 1 }, escuro: { value: 0.2 }, realce: { value: 0 }, lidos: { value: Array.from({ length: 4 }, () => new T.Vector4(0, 0, 0, 0)) } };   /* [374ª F] rampa larga e suave (era 0,0035) */
        m.userData.u320 = u; m.userData.alvos320 = [new T.Vector4(0, 0, 0, 0), new T.Vector4(0, 0, 0, 0), new T.Vector4(0, 0, 0, 0)]; m.userData.ativoAlvo = 0;
        /* [375ª E] "Atualmente, acabou ficando sem o desfoque do entorno do versículo(s) que está em destaque" / "continua aparecendo a textura do
           Levítico" — o "material do cenário" (Lambert/Basic/Matcap do Modo leve e dos perfis) trocava este material por um sem o shader do foco e
           com a página da hora da troca. Estas marcas deixam o material das páginas fora da troca. */
        m.userData.semShader293 = true; m.userData.manterPBR = true; m.userData.manterTextura = true;
        m.onBeforeCompile = (sh) => {
          Object.assign(sh.uniforms, u);
          sh.fragmentShader = 'uniform sampler2D mapBlur; uniform vec4 focos[3]; uniform vec4 lidos[4]; uniform float ativo; uniform float pena; uniform float forca; uniform float escuro; uniform float realce;\n' + sh.fragmentShader.replace('#include <map_fragment>', [
            '#ifdef USE_MAP',
            /* [374ª F] "o desfoque dos demais versículos que não estão em foco deve ser suave. E a transição entre o versículo que está em foco e
               o entorno deve ser suave e não abrupta." — antes: borda de 0,35 % da página (degrau) e troca direta nítido→borrado. Agora a
               distância até o retângulo do versículo (caixa com cantos arredondados) dá uma rampa larga (pena ≈ 6 % da página, curva
               suave); no meio da rampa o texto vai perdendo nitidez aos poucos (amostra o mipmap com viés crescente — desfoque progressivo),
               e só longe dela entra o desfoque gaussiano completo; o escurecimento segue a mesma rampa. */
            '  vec4 nitido = texture2D( map, vMapUv ); vec4 borrado = texture2D( mapBlur, vMapUv );',
            '  vec2 q = vec2( vMapUv.x, 1.0 - vMapUv.y ); float mk = 0.0;',
            '  for ( int i = 0; i < 3; i ++ ) { vec4 r = focos[ i ]; if ( r.z <= r.x ) continue;',
            '    vec2 cc = 0.5 * ( r.xy + r.zw ), hh = 0.5 * ( r.zw - r.xy ); vec2 dd = abs( q - cc ) - hh + 0.004; float d = length( max( dd, 0.0 ) ) + min( max( dd.x, dd.y ), 0.0 );',
            '    float a = 1.0 - smoothstep( 0.0, pena, d ); a = a * a * ( 3.0 - 2.0 * a );',
            '    mk = max( mk, a ); }',
            '  float nit = 1.0 - ativo * forca * ( 1.0 - mk ), cla = 1.0 - ativo * ( 1.0 - mk );',
            '  vec4 meio = texture2D( map, vMapUv, ( 1.0 - nit ) * 2.2 );',
            '  vec4 cor = nit > 0.5 ? mix( meio, nitido, ( nit - 0.5 ) * 2.0 ) : mix( borrado, meio, nit * 2.0 ); cor.rgb *= mix( 1.0 - escuro, 1.0, cla );',
            '  if ( realce > 0.0 ) { float li = 0.0; for ( int i = 0; i < 4; i ++ ) { vec4 r = lidos[ i ]; if ( r.z > r.x && q.x >= r.x && q.x <= r.z && q.y >= r.y && q.y <= r.w ) li = 1.0; } float lum = smoothstep( 0.05, 0.75, dot( cor.rgb, vec3( 0.333 ) ) ); cor.rgb = mix( cor.rgb, mix( vec3( 0.42, 0.012, 0.03 ), cor.rgb, lum ), li * realce ); }',
            '  diffuseColor *= cor;',
            '#endif'].join('\n'));
        };
        m.customProgramCacheKey = () => 'biblia320foco375'; m.needsUpdate = true;
      }
      texBlur(idx) {
        this.blur = this.blur || new Map(); if (this.blur.has(idx)) return this.blur.get(idx);
        const t0 = this.textura(idx), T = this.T, t = new T.CanvasTexture(blurDe(t0.image)); t.colorSpace = T.SRGBColorSpace; this.blur.set(idx, t);
        while (this.blur.size > 4) { const k = this.blur.keys().next().value, x = this.blur.get(k); this.blur.delete(k); if (![this.mE, this.mD].some((m) => m.userData.u320 && m.userData.u320.mapBlur.value === x)) x.dispose(); }
        return t;
      }
      atualizarTex() {
        super.atualizarTex(); if (!this.c.foco) return;
        [[this.mE, 2 * this.k - 1], [this.mD, 2 * this.k]].forEach(([m, i]) => { if (m.userData.u320) m.userData.u320.mapBlur.value = this.texBlur(i < 0 || i >= this.nFolhas * 2 ? -1 : i); });
      }
      /* [378ª] a página que aparece debaixo da folha que vira ficava, no foco, com o desfoque da página anterior até a folha pousar */
      virar(dir, opc) { const ok = super.virar(dir, opc); if (ok && this.c.foco && this.vira) { const m = this.vira.dir > 0 ? this.mD : this.mE, i = m.map && m.map.userData ? m.map.userData.idx : -1; if (m.userData.u320) m.userData.u320.mapBlur.value = this.texBlur(i); } return ok; }
      /** foco: lista de retângulos {idx, x0, y0, x1, y1}; os da página esquerda/direita da abertura atual vão para o material dela */
      focar(rets, liga) {
        const L = 2 * this.k - 1, R = 2 * this.k;
        [[this.mE, L], [this.mD, R]].forEach(([m, i]) => { const al = m.userData.alvos320; if (!al) return; const meus = (rets || []).filter((r) => r.idx === i).slice(0, 3); for (let j = 0; j < 3; j++) { const r = meus[j]; if (r) al[j].set(r.x0, r.y0, r.x1, r.y1); else if (!liga && !meus.length) { /* desligando: o retângulo fica e o foco some pelo "ativo" */ } else al[j].set(0, 0, 0, 0); } m.userData.ativoAlvo = liga ? 1 : 0; });   /* a outra página também fica desfocada (todo o entorno) */
      }
      /** [375ª E] trechos já lidos (ou a palavra da vez) impressos em vermelho */
      lidos(rets, realce) {
        [[this.mE, 2 * this.k - 1], [this.mD, 2 * this.k]].forEach(([m, i]) => { const u = m.userData.u320; if (!u) return; u.realce.value = realce || 0; const meus = (rets || []).filter((r) => r.idx === i); for (let j = 0; j < 4; j++) { const r = meus[j]; if (r) u.lidos.value[j].set(r.x0, r.y0, r.x1, r.y1); else u.lidos.value[j].set(0, 0, 0, 0); } });
      }
      tickFoco(dt) {
        const lt = this.leitura375, k = 1 - Math.exp(-dt * (lt ? lt.k : 5));
        [this.mE, this.mD].forEach((m) => { const u = m.userData.u320; if (!u) return; if (lt) { u.pena.value = lt.pena; u.forca.value = lt.forca; u.escuro.value = lt.escuro; } u.ativo.value += (m.userData.ativoAlvo - u.ativo.value) * k; u.focos.value.forEach((v, j) => { const a = m.userData.alvos320[j]; if (a.z <= a.x) v.set(0, 0, 0, 0); else if (v.z <= v.x) v.copy(a); else v.lerp(a, k); }); });
      }
      tick(dt) { super.tick(dt); if (this.c.foco) this.tickFoco(dt); }
      dispose() { super.dispose(); if (this.blur) { this.blur.forEach((t) => t.dispose()); this.blur.clear(); } }
      /** ponto 3D (mundo) de uma posição (x, y normalizados no canvas) da página idx da abertura atual */
      pontoMundo(idx, x, y) {
        const T = this.T, c = this.c, dir = idx % 2 === 0, s = dir ? 1 : -1, u = dir ? x : 1 - x, h = dir ? this.hD : this.hE;
        const p = new T.Vector3(s * (0.002 + u * c.pw), this.yb + L3().perfilY(u, h, this.bojo(h)) + 0.0004, (y - 0.5) * c.ph);
        this.grp.updateWorldMatrix(true, false); return this.grp.localToWorld(p);
      }
      /** vai para o versículo (folheando) */
      irParaVersiculo(gi, opc) { const k = aberturaDe(idxDe(gi)); this.irPara(k, opc); return k; }
    };
    return RT_CLASSE;
  }
  const RTS = () => L3().RTS;

  /* ═════════════════════════════ 5. OBJETO 'biblia' ═════════════════════════════ */
  const MODELOS = {
    classica: { rotulo: 'Bíblia de estudo (couro preto, bordas douradas, fita vermelha, papel-bíblia)', w: 0.32, d: 0.235, h: 0.03, pw: 0.145, ph: 0.215, espFolha: 0.000045, capa: { tipo: 'flexivel', cor: 0x16120f, esp: 0.0022 }, papel: '#f5f0e3', fita: 0x9b1b2a, dourada: true },
    pulpito: { rotulo: 'Bíblia de púlpito (grande, sobre a estante de madeira)', w: 0.62, d: 0.5, h: 1.22, pw: 0.21, ph: 0.30, espFolha: 0.00006, capa: { tipo: 'dura', cor: 0x4a1418, esp: 0.004 }, papel: '#f3ecdc', fita: 0xc8a24a, dourada: true, pulpito: true },
    bolso: { rotulo: 'Bíblia de bolso (capa flexível marrom)', w: 0.21, d: 0.16, h: 0.025, pw: 0.095, ph: 0.145, espFolha: 0.00004, capa: { tipo: 'flexivel', cor: 0x5b3a22, esp: 0.0015 }, papel: '#f6f2e7', fita: 0x1e3a8a, dourada: false },
  };
  /* [378ª] o livro fechado tinha 490 folhas e o aberto 554: fechar a Bíblia afinava 3 mm. Agora o fechado usa as folhas da paginação (ou o número dela,
     enquanto o texto não carregou). */
  const nFolhas378 = () => (PG ? PG.folhas : 544);
  /* [363ª G] "Sobre o objeto Bíblia de púlpito, verifique se não tem partes voando e todas estão ligadas umas as outros, no púlpito." —
     havia duas folgas: a coluna terminava em 1,00 m e o tampo inclinado começava em 1,02 m (2 cm de vão: o tampo flutuava), e o livro ficava
     2 mm acima do tampo (a origem dele subia 2 cm na vertical, mas o tampo está inclinado 0,25 rad — a distância medida na normal era outra).
     Agora a coluna entra no tampo (com um capitel que o abraça) e o livro assenta exatamente na face de cima do tampo (YLIV). */
  const INCL = 0.25, YLIV = 1.04 + 0.0175 / Math.cos(INCL);
  /* [378ª] o que a fita encontra no púlpito, medido a partir do livro: a régua da frente (de z0 a z1, altura h), a borda de trás (zt) e a espessura do tampo */
  const BEIRA = { incl: INCL, z0: 0.185, z1: 0.215, h: 0.0305, zt: -0.21, esp: 0.0355 };
  function estante(P, c) {
    const { K } = c, mad = K.madeira(0x6b4226), esc2 = K.madeira(0x4e2f1a);
    P.caixa(0.5, 0.05, 0.4, 0, 0.025, 0, esc2);
    P.cil(0.05, 0.065, 0.99, 0, 0.05 + 0.495, 0, mad, { seg: 14 });
    P.caixa(0.16, 0.05, 0.12, 0, 1.0, 0, mad);   /* capitel sob o tampo */
    P.sub(0, 1.04, 0, { rx: 0.25 }, (Q) => { Q.caixa(0.56, 0.035, 0.42, 0, 0, 0, mad); Q.caixa(0.56, 0.035, 0.03, 0, 0.03, 0.2, esc2); });
  }
  function fechada(P, c, m) {
    const { K } = c, t = nFolhas378() * m.espFolha, e = m.capa.esp, y0 = m.pulpito ? YLIV : 0;
    const capa = K.plastico(m.capa.cor, 0.6), bloco = m.dourada ? K.metal(0xc8a24a, 0.35) : K.papel(0xf2ead8);
    P.sub(0, y0, 0, { rx: m.pulpito ? 0.25 : 0 }, (Q) => {
      Q.caixa(m.pw + 0.005, e, m.ph + 0.008, 0, e / 2, 0, capa, { semArred: true });
      Q.caixa(m.pw, t, m.ph, 0.001, e + t / 2, 0, bloco, { semArred: true });
      Q.caixa(m.pw + 0.005, e, m.ph + 0.008, 0, e * 1.5 + t, 0, capa, { semArred: true });
      Q.cilDeitado((t + 2 * e) / 2, m.ph + 0.008, 'z', -(m.pw / 2 + 0.001), (t + 2 * e) / 2, 0, capa, { seg: 14 });
      Q.caixa(0.002, 0.001, m.ph * 0.4, -0.02, e * 2 + t + 0.0005, 0, K.metal(0xc8a24a, 0.3), { semArred: true });   /* fio dourado na capa */
    });
  }
  /* [365ª] "Faça testes com a nitidez maior das palavras renderizadas sobre as folhas [...] principalmente o que estiver em foco": foco 1200 →
     1600 px de largura (≈ 1,8 ms a mais por página, só 6 em cache), Folhear em 3D 640 → 1024 px; no cenário continua 640 px */
  const TW365 = (obj, foco) => (foco ? (obj && obj.bibliaPerto ? 2200 : 1600) : obj && obj.bibliaNitida ? 1024 : 640);
  /* [375ª E] "verifique se vai para a página certa na posição certa": no cenário, o versículo pedido no campo sai com marca-texto na página */
  const MARCA = new Map();
  function marcaTexto(id, idx, g) { const L = MARCA.get(id); if (!L) return; g.save(); g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgba(253,224,71,.55)'; L.forEach((gi) => retangulos(gi).forEach((r) => { if (r.idx === idx) g.fillRect(r.x0 * LAY.W, r.y0 * LAY.H, (r.x1 - r.x0) * LAY.W, (r.y1 - r.y0) * LAY.H); })); g.restore(); }
  function marcar375(id, L) { const antes = MARCA.get(id) || []; if (L && L.length) MARCA.set(id, L.slice(0, 60)); else MARCA.delete(id); const r = RTS().get(id); if (!r || !r.tex) return; const pg = new Set(); antes.concat(L || []).forEach((gi) => retangulos(gi).forEach((q) => pg.add(q.idx))); let ref = false;
    pg.forEach((i) => { const t = r.tex.get(i); if (!t) return; if (r._emUso(t)) ref = true; r.tex.delete(i); t.dispose(); }); if (ref && !r.vira && !r._corr) r.atualizarTex(); }
  function cfgBiblia(obj, m, foco) {
    const P = paginarTudo();
    return { pw: m.pw, ph: m.ph, folhas: P.folhas, espFolha: m.espFolha, capa: m.capa, papel: m.papel, fita: m.fita, dourada: m.dourada, bojo: 0.8, beira: m.pulpito ? BEIRA : null,
      texW: TW365(obj, foco), texH: Math.round(TW365(obj, foco) * LAY.H / LAY.W), cache: foco ? (obj.bibliaPerto ? 4 : 6) : 8, foco: !!foco,
      pagina: (idx, g, W, H) => { desenharPaginaBiblia(idx, g, W, H); marcaTexto(obj.id, idx, g); } };
  }
  function criarRT(g, c, m) {
    const obj = c.obj, T = c.T, R = RTS();
    const ant = R.get(obj.id); if (ant) try { ant.dispose(); } catch (e) { /* ignora */ }
    if (obj.livroPag == null) obj.livroPag = 2;   /* aberta em Gênesis */
    const prov = g.children.find((x) => x.userData && x.userData.parte === 'provisoria320'); if (prov) { g.remove(prov); prov.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); }
    const C = classeRT(), alvo = m.pulpito ? new T.Group() : g;
    if (m.pulpito) { alvo.position.set(0, YLIV, 0); alvo.rotation.x = INCL; g.add(alvo); }
    const rt = new C(T, obj, alvo, cfgBiblia(obj, m, obj.bibliaFoco));
    rt.aoVirar = (k) => { if (obj.bibliaFoco) { obj.livroPag = k; return; }   /* [365ª] a cena do foco remontada continua na mesma abertura */ const ch = { livroPag: k }; Object.assign(obj, ch); try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(obj.id, ch); } catch (e) { /* ignora */ } if (!rt.estudo320) window.dispatchEvent(new CustomEvent('biblia-abertura378', { detail: { id: obj.id, k } })); };
    R.set(obj.id, rt); g.userData.livro320 = rt;
    if (L3().registrarMira375) L3().registrarMira375(g, obj);
    if (Biblia320._aoCriar) try { Biblia320._aoCriar(rt, obj); } catch (e) { /* ignora */ }
    return rt;
  }
  function depois(g, c, m) {
    const obj = c.obj; if (!obj) return;
    if (obj.livroAberto === false) return;
    if (BT.pronto()) { criarRT(g, c, m); return; }
    const tk = g.userData.tk320 = Math.random();
    BT.carregar().then(() => { if (g.userData.tk320 !== tk) return; let n = g; while (n && n.type !== 'Scene') n = n.parent; if (!n && !obj.bibliaFoco) return; criarRT(g, c, m); }).catch((e) => toast('Bíblia: ' + e.message, 'error'));
  }

  /* ═════════════════════════════ 6. NARRAÇÃO EM FOCO ═════════════════════════════ */
  /* [365ª] "O fundo atrás fica tremendo. Faça um ajuste fino do cenário usado para renderizar a Bíblia": o chão quadriculado de 30 cm (linhas
     finas e muito repetidas), visto de perto, rasante e com a câmera girando de leve, cintilava (serrilhado/moiré) atrás do livro. Na cena do
     foco o chão do mundo e a grade saem; o livro fica sobre um tampo de madeira liso e escuro, sem padrão fino que possa cintilar. */
  function mesaFoco(s) {
    try { const E = s.E, T = s.T; if (!E || !T) return; if (E._floorMesh) E._floorMesh.visible = false; ['_refGrid', '_gridHelper', '_refGridHelper'].forEach((k) => { if (E[k] && E[k].isObject3D) E[k].visible = false; });
      if (s._mesa365 && s._mesa365.parent) return; const y = s.raiz ? s.raiz.position.y : 0, x = s.raiz ? s.raiz.position.x : 0, z = s.raiz ? s.raiz.position.z : 0;
      const m = new T.Mesh(new T.PlaneGeometry(6, 6), new T.MeshStandardMaterial({ color: 0x2b1c12, roughness: 0.82, metalness: 0 })); m.rotation.x = -Math.PI / 2; m.position.set(x, y - 0.0004, z); m.receiveShadow = true; m.userData.mesa365 = true; E.scene.add(m); s._mesa365 = m;
    } catch (e) { /* ignora */ }
  }
  /** monta, numa aba/janela do Estudo320, a cena da leitura e narra a lista de versículos — [375ª E] agora em js/objetos/biblia-leitura-375.js
      (livro aberto ou página infinita; versículo, linha a linha ou palavra a palavra; desfoque opcional) */
  function palcoFoco(api, lista, opc) {
    if (api._listaFoco375 && !(opc && opc._novo)) { lista = api._listaFoco375; api._listaFoco375 = null; }
    if (!window.BibliaLeitura375) { api.texto('Leitura indisponível.'); return Promise.resolve({}); }
    return BibliaLeitura375.palco(api, lista, opc);
  }
  /* [378ª] "modo estudo em todo o lugar que aparece": aberta pelo painel (Narrar em foco) ou por uma citação, a janela não sabia de que objeto era, e o
     "💾 Exportar página" só oferecia a gravação. Agora a página exportada abre no mesmo trecho e com as mesmas configurações; as gravuras (13 MB) só
     vão junto quando a opção delas está ligada. */
  function exportavel(api, o, i) {
    if (!api) return; if (i != null) api._origem349 = { tipo: 'biblia', i, rotulo: '🎙️ Narração em foco' }; const L = () => (window.BibliaLeitura375 ? BibliaLeitura375.cfg() : {});
    api.estadoExportar378 = () => { const inp = api.ctl && api.ctl.querySelector('input[type=text]'); return { ref: (inp && inp.value) || o.ref || undefined, modelo: o.modelo, cfg: L() }; };
    api.arquivosExportar378 = () => [/^assets\/biblia\//].concat(L().artes ? [/^assets\/artes-biblicas\//] : []);
  }
  /** janela "Narração em foco" (também em tela cheia) — chamada pelo painel, pela documentação e por quem citar uma escritura */
  let JF = null;
  async function narrarEscritura(ref, opc) {
    const o = opc || {}; try { await BT.carregar(); } catch (e) { toast('Bíblia: ' + e.message, 'error'); return null; }
    const lista = Array.isArray(ref) ? ref : BT.refs(ref); if (!lista.length) { toast('Referência não encontrada: ' + ref, 'warning'); return null; }
    if (JF && JF.vivo) JF.fechar();
    JF = E3().janela({ titulo: '🎙️ Narração em foco — ' + BT.nomeLista(lista), voz: true, abas: [{ id: 'foco', rotulo: '📖 ' + BT.nomeLista(lista) }], aoTrocar: (id, api) => { palcoFoco(api, lista, o).then((s) => { api._st = s; if (o.telaCheia) try { api.palco.requestFullscreen(); } catch (e) { /* ignora */ } }); } });
    exportavel(JF, o, 1); return JF;
  }

  /* ═════════════════════════════ 7. REGISTRO DO TIPO ═════════════════════════════ */
  /** [378ª] "Abertura 412: p. 820 Mateus 5 · p. 821 Mateus 6". Causa do defeito: a linha era criada depois de o painel ser montado; ao gravar, o
      painel é refeito aproveitando os elementos que já estão na tela, e a linha recebia o texto do parágrafo de baixo — a página em que o livro está
      sumia no primeiro clique em ◀ ▶, Sumário ou Ir. Agora ela faz parte do painel. */
  function rotAbertura(obj, k0) { try { if (!BT.pronto()) return ''; const r = RTS().get(obj.id), k = k0 != null ? k0 : r ? r.k : obj.livroPag == null ? 2 : cl(Math.round(+obj.livroPag) || 0, 0, paginarTudo().folhas); return 'Abertura ' + k + ': ' + nomeAbertura(k); } catch (e) { return ''; } }
  CC.reg('biblia', { rotulo: 'Bíblia (texto completo, folheável, narração em foco)', icone: '📖', cat: 'cultura',
    modelos: Object.fromEntries(Object.entries(MODELOS).map(([k, m]) => [k, { rotulo: m.rotulo, w: m.w, d: m.d, h: m.h,
      build: (P, c) => { const o = c.obj || {}; if (m.pulpito) estante(P, c); if (o.livroAberto === false) fechada(P, c, m); else if (!BT.pronto()) P.sub(0, 0, 0, { parte: 'provisoria320' }, (Q) => fechada(Q, c, m)); },   /* fechada enquanto o texto carrega */
      depois: (g, c) => depois(g, c, m) }])),
    painelExtra: (obj) => '<div class="map-panel-section"><div class="map-panel-section-title">📖 Bíblia (Almeida Recebida)</div>'
      + '<div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center"><input type="text" id="bb-ref" value="' + esc(obj.bibliaRef || 'Levítico 10:10') + '" style="width:140px" title="Ex.: Levítico 10:10 · Lv 10:8-11 · João 3:16"><button type="button" class="btn secondary sm" id="bb-ex" title="Referências prontas, separadas por livro">Exemplos ▾</button><button type="button" class="btn secondary sm" id="bb-ir">Ir</button><button type="button" class="btn primary sm" id="bb-narrar">🎙️ Narrar em foco</button></div>'
      + '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px"><button type="button" class="btn secondary sm" id="bb-ant">◀</button><button type="button" class="btn secondary sm" id="bb-prox">▶</button><button type="button" class="btn secondary sm" id="bb-sum">📑 Sumário</button><button type="button" class="btn secondary sm" id="bb-abrir">' + (obj.livroAberto === false ? '📖 Abrir' : '📕 Fechar') + '</button></div>'
      + '<div id="bb-pag" style="font-size:11px;opacity:.8;margin-top:3px">' + esc(rotAbertura(obj)) + '</div>'
      + '<div style="font-size:11px;opacity:.75;margin-top:4px">No 3D: E na página da direita vira para a frente; na esquerda volta; no sumário, E vai para o livro. Teclado (mirando o livro): PageDown/PageUp viram, Home sumário, End fim, O abre/fecha. "Narrar em foco" abre a janela (⛶ tela cheia) com o versículo nítido e o entorno desfocado.</div>'
      + '<button type="button" class="btn secondary sm" id="bb-estudo" style="margin-top:6px">🔬 Modo estudo da Bíblia</button></div>',
    wireExtra: (panel, obj, ctx, salvar) => {
      const q = (s) => panel.querySelector(s), rt = () => RTS().get(obj.id);
      const ir = async () => { await BT.carregar(); const L = BT.refs(q('#bb-ref').value); if (!L.length) { toast('Referência não encontrada', 'warning'); return; } if (L[0] >= 100000) { toast('Este texto é um apócrifo e não está nesta Bíblia. Use "Narrar em foco".', 'warning'); return; } const r = rt(), k = aberturaDe(idxDe(L[0])); const ref = q('#bb-ref').value; MARCA.set(obj.id, L.slice(0, 60));
        /* [375ª E] "Faça testes de colocar referências no campo […] e verifique se vai para a página certa": não ia. Gravar a referência refazia o
           objeto no 3D (nascia um livro novo) e a ordem de folhear era dada ao livro ANTIGO, já descartado. Agora, com o livro à vista, a
           referência é gravada sem refazer nada e quem folheia é o livro que está na cena. */
        if (r && r.grp && r.grp.parent && obj.livroAberto !== false) { Object.assign(obj, { bibliaRef: ref }); try { window.Interacao.gravarObj(obj.id, { bibliaRef: ref }); } catch (e) { /* ignora */ } const vai = rt() || r; marcar375(obj.id, L); vai.irParaVersiculo(L[0]); } else salvar({ bibliaRef: ref, livroPag: k, livroAberto: true }); const pi = q('#bb-pag'); if (pi) pi.textContent = rotPag(k); };
      if (q('#bb-ir')) q('#bb-ir').onclick = ir;
      if (q('#bb-ex')) q('#bb-ex').onclick = async (e) => { const b = e.currentTarget; await BT.carregar(); window.BibliaRefs376.abrirExemplos(BT, b, (ref) => { q('#bb-ref').value = ref; const L = BT.refs(ref); if (L[0] >= 100000) { obj.bibliaRef = ref; narrarEscritura(ref, { modelo: obj.modelo }); } else ir(); }); };
      if (q('#bb-ref')) q('#bb-ref').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') ir(); });
      if (q('#bb-narrar')) q('#bb-narrar').onclick = () => { obj.bibliaRef = q('#bb-ref').value; narrarEscritura(q('#bb-ref').value, { modelo: obj.modelo }); };
      /* [365ª] "Os botões 'Fechar' (deve trocar para 'Abrir' quando clicado e vice-versa), sumário e os botões de avançar e retroceder devem
         funcionar": sem o 3D aberto (no 2D) não havia livro vivo e os botões não faziam nada; agora mudam a abertura gravada (livroPag), que o
         3D usa ao abrir; fechado, ◀ ▶ e Sumário abrem o livro antes. O rótulo Fechar/Abrir troca na hora. */
      const nF = () => { try { return paginarTudo().folhas; } catch (e) { return 1e6; } };
      /* [378ª] abertura gravada: a 0 (rosto) também vale. Causa: "+livroPag || 2" trocava o 0 por 2 e o ▶ saltava da folha de rosto para o Gênesis */
      const ab0 = () => (obj.livroPag == null ? 2 : cl(Math.round(+obj.livroPag) || 0, 0, nF()));
      const abrirSe = () => { if (obj.livroAberto === false) { salvar({ livroAberto: true }); rotAbrir(); return true; } return false; };
      const mover = async (fn) => { await BT.carregar(); const ab = abrirSe(); const r = rt(); const k0 = r ? r.k : ab0(), k = Math.max(0, Math.min(nF(), fn(k0)));
        if (r && !ab) { if (Math.abs(k - r.k) === 1) r.virar(k - r.k, { imediato: true }); else r.irPara(k); } else salvar({ livroPag: k });
        const info = q('#bb-pag'); if (info) info.textContent = rotPag(k); };
      const rotPag = (k) => rotAbertura(obj, k);
      const rotAbrir = () => { const b = q('#bb-abrir'); if (b) b.textContent = obj.livroAberto === false ? '📖 Abrir' : '📕 Fechar'; };
      if (q('#bb-ant')) { q('#bb-ant').title = 'Página anterior (volta uma folha)'; q('#bb-ant').onclick = () => mover((k) => k - 1); }
      if (q('#bb-prox')) { q('#bb-prox').title = 'Próxima página (vira uma folha)'; q('#bb-prox').onclick = () => mover((k) => k + 1); }
      if (q('#bb-sum')) { q('#bb-sum').title = 'Vai ao sumário (as duas páginas com os 66 livros)'; q('#bb-sum').onclick = () => mover(() => 1); }
      if (q('#bb-abrir')) q('#bb-abrir').onclick = () => { salvar({ livroAberto: obj.livroAberto === false }); rotAbrir(); };
      { const pg = q('#bb-pag'); if (pg) BT.carregar().then(() => { const t = rotPag(rt() ? rt().k : ab0()); if (pg.textContent !== t) pg.textContent = t; }).catch(() => {});
        /* [378ª] virando pelo E, pelas teclas ou clicando no livro com o painel aberto, o texto da abertura ficava parado na antiga */
        const ouve = (e) => { if (!pg || !pg.isConnected) { window.removeEventListener('biblia-abertura378', ouve); return; } if (e.detail.id === obj.id) { const t = rotPag(e.detail.k); if (pg.textContent !== t) pg.textContent = t; } }; window.addEventListener('biblia-abertura378', ouve); }
      if (q('#bb-estudo')) q('#bb-estudo').onclick = () => { const E = window.ObjDocsEstudos && ObjDocsEstudos.biblia; if (E && E[0]) E[0].abrir({ modelo: obj.modelo }); else abrirEstudo({ aba: 'folhear', modelo: obj.modelo }); };
    },
  });

  /* E no sumário: vai para o livro (antes do "virar a página" do livro320) */
  function livroNoSumario(rt, pLocal) {
    if (!BT.pronto() || rt.k !== 1) return -1; const c = rt.c, dir = pLocal.x >= 0, u = (Math.abs(pLocal.x) - 0.002) / c.pw, v = pLocal.z / c.ph + 0.5; if (u < 0 || u > 1 || v < 0 || v > 1) return -1;
    const y = v * LAY.H, i = dir ? Math.round((y - 200) / 38) : Math.round((y - 250) / 29.5);
    if (dir) return i >= 0 && i < 27 ? 39 + i : -1; return i >= 0 && i < 39 ? i : -1;
  }
  (window.SEM_CAIXA375 = window.SEM_CAIXA375 || {}).biblia = 6;   /* [375ª E] no Modo leve a Bíblia a até 6 m é montada de verdade (ver lod-objetos-351.js) */
  (function interacao() {
    const I = window.Interacao; if (!I || !I.registrar) { setTimeout(interacao, 600); return; } if (I._biblia320) return; I._biblia320 = true;
    I.registrar({ id: 'biblia320', prioridade: 28, alvo(m) {
      const o = m.obj; if (!o || o.tipo !== 'biblia' || m.dist > 3 || !m.ponto) return null; const rt = RTS().get(o.id); if (!rt) return null;
      const l = livroNoSumario(rt, rt.grp.worldToLocal(m.ponto.clone())); if (l < 0) return null;
      return { rotulo: 'ir para ' + BT.dados.livros[l].n, executar: () => rt.irPara(aberturaDe(FRENTE + paginarTudo().livroPag[l])) };
    } });
  })();

  /* [363ª G] "a sistemática com os botões do teclado estão funcionando corretamente. Deve ser possível abrir e fechar a bíblia." — no 3D só havia
     o E (vira a página do lado mirado / abre o livro fechado); fechar só pelo painel. Agora, mirando uma Bíblia ou um livro a até 3 m:
     PageDown / PageUp viram a página para a frente / para trás, Home volta ao sumário, End vai ao fim, e a tecla O abre ou fecha o livro.
     As teclas só são "consumidas" quando há um livro na mira (fora disso, seguem para o resto do app). */
  function livroMirado() {
    const v = window.View3D, I = window.Interacao; if (!v || !v._engine || v._carroControlado || !I || !I.resolver) return null;
    let r = null; try { r = I.resolver(v); } catch (e) { return null; } const m = r && r.m; if (!m || !m.obj || !/^(biblia|livro)$/.test(m.obj.tipo) || (m.dist != null && m.dist > 3)) return null; return m.obj;
  }
  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return; const t = (e.target && e.target.tagName) || ''; if (/INPUT|TEXTAREA|SELECT/.test(t) || (e.target && e.target.isContentEditable)) return;
    if (!/^(PageDown|PageUp|Home|End|KeyO)$/.test(e.code)) return; const o = livroMirado(); if (!o) return;
    const rt = RTS().get(o.id) || (L3() && L3().RTS && L3().RTS.get(o.id)); e.preventDefault(); e.stopPropagation();
    if (e.code === 'KeyO') { const ch = { livroAberto: o.livroAberto === false }; Object.assign(o, ch); try { window.Interacao.gravarObj(o.id, ch); } catch (er) { /* ignora */ } try { if (window.InfraTipos && InfraTipos.refazer) InfraTipos.refazer(o.id); } catch (er) { /* ignora */ } toast(ch.livroAberto ? '📖 Livro aberto' : '📕 Livro fechado'); return; }
    if (!rt || o.livroAberto === false) { toast('Abra o livro (O ou E) para folhear.', 'warning'); return; }
    if (e.code === 'PageDown') rt.virar(1, { imediato: true }); else if (e.code === 'PageUp') rt.virar(-1, { imediato: true }); else if (e.code === 'Home') rt.irPara(rt.nFolhas != null ? 1 : 0); else if (e.code === 'End') rt.irPara(rt.nFolhas != null ? 1e6 : 1);   /* rolo: 0–1 */
  }, true);

  /* ═════════════════════════════ 8. MODO ESTUDO ═════════════════════════════ */
  const GRUPOS = [[0, 4, 'Pentateuco', '#b45309'], [5, 16, 'Históricos', '#a16207'], [17, 21, 'Poéticos', '#65a30d'], [22, 26, 'Profetas maiores', '#0f766e'], [27, 38, 'Profetas menores', '#0e7490'], [39, 42, 'Evangelhos', '#1d4ed8'], [43, 43, 'Atos', '#4338ca'], [44, 56, 'Cartas de Paulo', '#7e22ce'], [57, 64, 'Cartas gerais', '#a21caf'], [65, 65, 'Apocalipse', '#be123c']];
  const grupoDe = (l) => GRUPOS.find((g) => l >= g[0] && l <= g[1]);
  function estrutura(api) {
    const st = E3().tela2D(api, (g, W, H, t, dt, s) => desenharEstrutura(g, W, H, s), { aoClicar: (x, y, s) => { const b = (s.caixas || []).find((c) => x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h); if (b) { s.sel = b.l; mostrar(b.l); } } });
    st.sel = 2;
    const mostrar = (l) => { const L = BT.dados.livros[l], nv = L.c.reduce((a, c) => a + c.length, 0), gr = grupoDe(l); api.texto('<b>' + esc(L.n) + '</b> (' + esc(L.a) + ') — ' + gr[2] + ' · ' + L.c.length + ' capítulos · ' + nv.toLocaleString('pt-BR') + ' versículos · começa na página ' + (paginarTudo().livroPag[l] + 1) + '. <button type="button" data-ir>📖 Abrir no 3D</button>'); const b = api.txtEl.querySelector('[data-ir]'); if (b) b.onclick = () => { api._ir = BT.indice(l, 0, 0); api.trocar('folhear'); }; };
    mostrar(2); return st;
  }
  function desenharEstrutura(g, W, H, st) {
    const D = E3().D, Ls = BT.dados.livros; g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
    const nv = Ls.map((L) => L.c.reduce((a, c) => a + c.length, 0)), totAT = nv.slice(0, 39).reduce((a, b) => a + b, 0), totNT = nv.slice(39).reduce((a, b) => a + b, 0);
    const esc2 = (W - 60 - 39 * 2) / totAT, caixas = []; st.caixas = caixas;
    [[0, 39, 70, 'ANTIGO TESTAMENTO — 39 livros · ' + totAT.toLocaleString('pt-BR') + ' versículos'], [39, 66, H * 0.5 + 10, 'NOVO TESTAMENTO — 27 livros · ' + totNT.toLocaleString('pt-BR') + ' versículos (mesma escala)']].forEach(([a, b, y0, tit]) => {
      D.rot(g, tit, 30, y0 - 18, { tam: 12.5, peso: 'bold', cor: '#fde68a', al: 'left' });
      const hEst = H * 0.3; let x = 30;
      for (let l = a; l < b; l++) { const w = Math.max(4, nv[l] * esc2), gr = grupoDe(l), alt = hEst * (0.72 + 0.28 * ((l * 7) % 5) / 4), y = y0 + hEst - alt, on = st.sel === l;
        g.fillStyle = gr[3]; g.fillRect(x, y, w, alt); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x, y, Math.min(3, w), alt);
        if (on) { g.strokeStyle = '#facc15'; g.lineWidth = 2.5; g.strokeRect(x - 1, y - 1, w + 2, alt + 2); }
        if (w > 11) { g.save(); g.translate(x + w / 2, y + alt - 8); g.rotate(-PI / 2); g.fillStyle = '#f8fafc'; g.font = (w > 16 ? 11 : 9) + 'px system-ui'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(w > 26 ? Ls[l].n : Ls[l].a, 0, 0); g.restore(); }
        caixas.push({ x, y, w, h: alt, l }); x += w + 2; }
      g.fillStyle = '#5b3a22'; g.fillRect(24, y0 + hEst, x - 18, 6);
    });
    let lx = 30; GRUPOS.forEach((gr) => { g.fillStyle = gr[3]; g.fillRect(lx, H - 26, 10, 10); D.rot(g, gr[2], lx + 14, H - 21, { tam: 10.5, al: 'left', cor: '#cbd5e1' }); lx += g.measureText(gr[2]).width + 30; });
    D.rot(g, 'Largura de cada lombada = nº de versículos do livro · clique numa lombada', W - 20, 24, { tam: 11, al: 'right', cor: '#94a3b8' });
  }
  function paginacao(api) {
    const P = paginarTudo(); let idx = idxDe(BT.refs('Levítico 10:10')[0]); const cvP = document.createElement('canvas'); cvP.width = 600; cvP.height = Math.round(600 * LAY.H / LAY.W);
    const redesenhar = () => { const g = cvP.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); desenharPaginaBiblia(idx, g, cvP.width, cvP.height); };
    redesenhar();
    /* [375ª E] "Na aba 'Paginação e papel-bíblia', deve ser possível dar zoom na página de exemplo […] dar zoom tomando como referência o cursor do
       mouse e poder deslocar para os 4 sentidos." — roda = zoom no ponto do cursor; arrastar (qualquer botão) desloca; 2 cliques volta. A página
       é redesenhada na resolução do zoom (o texto continua nítido). */
    const vista = { z: 1, x: 0, y: 0 }; let nit = null, arr = null, tu = 0;
    const base = (H) => { const ph = H - 30; return { x0: 20, y0: 15, pw: ph * LAY.W / LAY.H, ph }; };
    const dentro = (x, y, s) => { const b = base(s.H || 400); return x >= b.x0 && x <= b.x0 + b.pw && y >= b.y0 && y <= b.y0 + b.ph; };
    const limitar = (s) => { const b = base(s.H || 400); vista.z = cl(vista.z, 1, 14); vista.x = cl(vista.x, b.pw * (1 - vista.z), 0); vista.y = cl(vista.y, b.ph * (1 - vista.z), 0); nit = null; clearTimeout(tu); tu = setTimeout(() => { nit = 'pedir'; }, 160); rotZ(); };
    const zoomEm = (x, y, s, f) => { const b = base(s.H || 400), z0 = vista.z, z1 = cl(z0 * f, 1, 14), px = x - b.x0, py = y - b.y0; vista.x = px - (px - vista.x) * z1 / z0; vista.y = py - (py - vista.y) * z1 / z0; vista.z = z1; limitar(s); };
    let rz = null; const rotZ = () => { if (rz) rz.textContent = Math.round(vista.z * 100) + ' %'; };
    const st = E3().tela2D(api, (g, W, H, t, dt, s) => { s.H = H;
      if (nit === 'pedir' && vista.z > 1.15) { const b = base(H), dpr = Math.min(2, window.devicePixelRatio || 1), c = document.createElement('canvas'); c.width = Math.round(b.pw * dpr); c.height = Math.round(b.ph * dpr); const q = c.getContext('2d'), k = b.pw * vista.z / LAY.W * dpr; const m0 = q.setTransform.bind(q); q.setTransform = (a, b2, c2, d) => m0(a, 0, 0, d, vista.x * dpr, vista.y * dpr); desenharPaginaBiblia(idx, q, k * LAY.W, k * LAY.H); nit = { c }; }
      desenharPaginacao(g, W, H, s, cvP, idx, P, vista, nit && nit.c); },
      { aoRoda: (dy, x, y, s) => { if (dentro(x, y, s)) zoomEm(x, y, s, dy > 0 ? 1 / 1.18 : 1.18); },
        aoArrastar: (x, y, s, ini) => { if (ini) { arr = dentro(x, y, s) ? { x, y, vx: vista.x, vy: vista.y } : null; if (arr && s.cv) s.cv.style.cursor = 'grabbing'; return; } if (arr) { vista.x = arr.vx + x - arr.x; vista.y = arr.vy + y - arr.y; limitar(s); } },
        aoSoltar: (x, y, s) => { arr = null; if (s.cv) s.cv.style.cursor = ''; } });
    st.cv.addEventListener('dblclick', () => { vista.z = 1; vista.x = vista.y = 0; limitar(st); }); st.vista375 = vista;
    st.grade = true;
    E3().controles(api, [['range', 'Página', 1, P.pags.length, 1, idx - FRENTE + 1, (v) => { idx = FRENTE + v - 1; redesenhar(); nit = vista.z > 1.15 ? 'pedir' : null; }, (v) => 'p. ' + v], ['check', 'grade (margens, colunas, linhas)', true, (v) => { st.grade = v; }],
      ['botao', '➖', () => { const b = base(st.H || 400); zoomEm(b.x0 + b.pw / 2, b.y0 + b.ph / 2, st, 1 / 1.3); }, 'Afastar a página'], ['span', '<span data-z375 style="min-width:46px;display:inline-block;text-align:center">100 %</span>'], ['botao', '➕', () => { const b = base(st.H || 400); zoomEm(b.x0 + b.pw / 2, b.y0 + b.ph / 2, st, 1.3); }, 'Aproximar a página (ou a roda do mouse, no ponto do cursor)'], ['botao', '⤢ inteira', () => { vista.z = 1; vista.x = vista.y = 0; limitar(st); }, 'A página inteira (2 cliques sobre ela)']]);
    rz = api.ctl.querySelector('[data-z375]');
    let ch = 0, pal = 0; for (let i = 0; i < BT.V.n; i++) { ch += BT.V.t[i].length; } BT.V.t.forEach((t) => { pal += t.split(/\s+/).length; });
    let linhas = 0, hif = 0; P.pags.forEach((p) => p.it.forEach((it) => { if (it.k === 'V') { linhas++; if (it.bc) hif++; } }));
    st.stats = { ch, pal, linhas, hif };
    api.texto('<b>Paginação de verdade</b>: o texto inteiro (' + ch.toLocaleString('pt-BR') + ' caracteres, ' + pal.toLocaleString('pt-BR') + ' palavras) corre em duas colunas de ' + LAY.nLin + ' linhas; a largura de cada palavra vem de uma tabela de larguras por letra medida na fonte (por isso as ~700 mil palavras paginam em décimos de segundo). Cada versículo começa numa linha nova; cada livro, numa página nova. A linha é <b>justificada</b> (o espaço entre as palavras cresce até encostar na margem), menos a última do versículo. Quando esse espaço ficaria largo demais, a palavra do fim é <b>dividida em sílabas</b>, com hífen — nunca entre duas vogais, nem deixando uma letra sozinha. Se a divisão cai num hífen que a palavra já tem (disse-lhe), ele é repetido no começo da linha de baixo, como pede o Acordo Ortográfico (Base XX).');
    return st;
  }
  function desenharPaginacao(g, W, H, st, cvP, idx, P, vista, nitida) {
    const D = E3().D; g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
    const z = vista ? vista.z : 1, ph0 = H - 30, pw0 = ph0 * LAY.W / LAY.H, phV = ph0, pwV = pw0;
    g.save(); g.beginPath(); g.rect(20, 15, pwV, phV); g.clip();
    const ph = ph0 * z, pw = pw0 * z, x0 = 20 + (vista ? vista.x : 0), y0 = 15 + (vista ? vista.y : 0), k = pw / LAY.W;
    if (nitida) g.drawImage(nitida, 20, 15, pwV, phV); else g.drawImage(cvP, x0, y0, pw, ph);
    if (st.grade) {
      const dir = idx % 2 === 0; g.strokeStyle = 'rgba(56,189,248,.8)'; g.lineWidth = 1; g.setLineDash([4, 3]);
      g.strokeRect(x0 + (dir ? LAY.mInt : LAY.mExt) * k, y0 + LAY.topo * k, (LAY.colW * 2 + LAY.gut) * k, LAY.nLin * LAY.lh * k);
      g.setLineDash([]); g.strokeStyle = 'rgba(244,63,94,.6)'; [0, 1].forEach((c) => g.strokeRect(x0 + colX(idx, c) * k, y0 + LAY.topo * k, LAY.colW * k, LAY.nLin * LAY.lh * k));
      g.strokeStyle = 'rgba(56,189,248,.18)'; for (let i = 0; i <= LAY.nLin; i++) { g.beginPath(); g.moveTo(x0 + LAY.mExt * k * 0.9, y0 + linY(i) * k); g.lineTo(x0 + pw - LAY.mExt * k * 0.9, y0 + linY(i) * k); g.stroke(); }
      D.rot(g, 'margem interna (calha)', x0 + (dir ? 4 : pw - 4), y0 + ph / 2, { tam: 10, cor: '#7dd3fc', al: dir ? 'left' : 'right', fundo: 'rgba(2,6,23,.7)' });
    }
    g.restore(); g.strokeStyle = '#334155'; g.lineWidth = 1; g.strokeRect(20, 15, pwV, phV); if (z > 1.01) D.rot(g, 'arraste para deslocar · roda: zoom no cursor · 2 cliques: página inteira', 24 + pwV / 2 - 4, 15 + phV - 10, { tam: 10, cor: '#e2e8f0', fundo: 'rgba(2,6,23,.75)' });
    /* números ao lado */
    const sx = 20 + pwV + 30, s = st.stats || {}, folhas = P.folhas, linhasTot = P.pags.length * LAY.nLin * 2;
    const L = [['Páginas de texto', P.pags.length.toLocaleString('pt-BR') + ' (+' + FRENTE + ' iniciais)'], ['Folhas (2 páginas cada)', folhas.toLocaleString('pt-BR')], ['Linhas de texto usadas', (s.linhas || 0).toLocaleString('pt-BR') + ' de ' + linhasTot.toLocaleString('pt-BR')], ['Coluna', LAY.nLin + ' linhas × ~' + Math.round(LAY.colW / 8.9) + ' letras'], ['Média de letras por linha', s.linhas ? Math.round(s.ch / s.linhas) : '—'], ['Linhas que terminam em hífen', s.linhas ? (s.hif || 0).toLocaleString('pt-BR') + ' (' + (100 * s.hif / s.linhas).toFixed(1).replace('.', ',') + ' %)' : '—']];
    L.forEach(([a, b], i) => { D.rot(g, a, sx, 40 + i * 24, { tam: 12, al: 'left', cor: '#94a3b8' }); D.rot(g, String(b), sx + 200, 40 + i * 24, { tam: 12.5, al: 'left', cor: '#f8fafc', peso: 'bold' }); });
    /* espessura do miolo: papel-bíblia × papel comum */
    const by = 40 + L.length * 24 + 30; D.rot(g, 'Espessura do miolo (' + folhas + ' folhas):', sx, by, { tam: 12.5, al: 'left', cor: '#fde68a', peso: 'bold' });
    [['papel-bíblia ~30 g/m² (0,045 mm)', 0.045, '#f5f0e3'], ['papel de livro 75 g/m² (0,10 mm)', 0.10, '#e7dfcc'], ['papel 90 g/m² (0,11 mm)', 0.11, '#d6cdb6']].forEach(([n, e, cor], i) => { const mm = folhas * e, w = mm * 3.2, y = by + 22 + i * 30; g.fillStyle = cor; g.fillRect(sx, y, w, 18); D.rot(g, n + ' → ' + mm.toFixed(0) + ' mm', sx + w + 8, y + 9, { tam: 11.5, al: 'left', cor: '#e2e8f0' }); });
    D.quebrar(g, 'O papel-bíblia é fino e leve, mas precisa ser opaco (cargas minerais, como dióxido de titânio, impedem que o verso apareça demais) e forte (fibras longas). É por isso que uma Bíblia de mais de mil páginas cabe numa mão; as bordas douradas protegem o corte do papel da umidade e da sujeira.', sx, by + 122, Math.max(180, W - sx - 20), 16, { tam: 12, cor: '#cbd5e1' });
  }
  const MARCOS_B = [
    { a: 'séc. III a.C. – séc. I', t: 'Rolos', d: 'Os textos hebraicos eram copiados em rolos de pergaminho ou papiro; o Grande Rolo de Isaías, achado em Qumran (Manuscritos do Mar Morto), tem cerca de 7,3 m e 54 colunas.', des: 'rolo' },
    { a: 'séc. IV', t: 'Códices', d: 'Códices de pergaminho com o texto grego da Bíblia inteira: o Sinaítico tem 4 colunas por página; o Vaticano, 3. O códice permite ir direto a um trecho — com o rolo, era preciso desenrolar.', des: 'codice' },
    { a: 'c. 1227', t: 'Capítulos', d: 'A divisão em capítulos usada até hoje é atribuída a Stephen Langton, em Paris, numa Bíblia latina.', des: 'cap' },
    { a: 'c. 1455', t: 'Bíblia de Gutenberg', d: 'O primeiro grande livro impresso com tipos móveis na Europa: duas colunas de 42 linhas por página, cerca de 1.280 páginas em dois volumes; as letras iniciais e os títulos em vermelho eram pintados à mão.', des: 'gutenberg' },
    { a: '1551–1555', t: 'Versículos', d: 'Robert Estienne (Stephanus) numera os versículos do Novo Testamento grego (1551) e da Bíblia inteira na Vulgata (1555): nasce o endereço Livro → Capítulo → Versículo.', des: 'versiculo' },
    { a: '1681', t: 'Almeida — Novo Testamento', d: 'João Ferreira de Almeida publica em Amsterdã o Novo Testamento traduzido para o português.', des: 'livro' },
    { a: '1748–1753', t: 'Almeida — Bíblia completa', d: 'O Antigo Testamento, concluído por outros tradutores após a morte de Almeida (1691), é impresso na Batávia (atual Jacarta): a Bíblia completa em português.', des: 'livro' },
    { a: '1875', t: 'Papel-bíblia', d: 'A Oxford University Press lança Bíblias em papel indiano (India paper): fino, opaco e resistente — mil páginas com poucos centímetros de espessura.', des: 'papel' },
    { a: 'hoje', t: 'Almeida Recebida', d: 'Revisão em português moderno do texto de Almeida segundo o Texto Recebido, disponível em domínio público (almeidarecebida.org) — o texto usado por esta Bíblia do app.', des: 'digital' },
  ];
  function historia(api) {
    const st = E3().tela2D(api, (g, W, H, t, dt, s) => desenharHist(g, W, H, t, s), { aoClicar: (x, y, s) => { const i = Math.round((x - 40) / ((s.W - 80) / (MARCOS_B.length - 1))); if (i >= 0 && i < MARCOS_B.length) { s.sel = i; mostrar(); } } });
    /* [375ª E] "Na aba 'Do rolo à Bíblia impressa', deve ser possível ativar/desativar a narração. Por padrão, a narração já fica ativa, para ir
       narrando." — a narração começa ligada, lê cada data e passa para a próxima ao terminar; desligada, só o texto (a escolha fica guardada). */
    const CHN = 'biblia.historia.narrar375', lig = () => localStorage.getItem(CHN) !== 'nao', cx = api.el.querySelector('[data-voz]'); let vez = 0;
    const falarMarco = (m) => { const meu = ++vez; E3().calar(); if (!lig()) return; const t = m.a.replace(/séc\./g, 'século').replace(/a\.C\./g, 'antes de Cristo').replace(/^c\. /, 'cerca de ') + '. ' + m.t + '. ' + m.d, t0 = performance.now(); let est = 0;
      const f = E3().falar(t, { voz: true, fim: () => { if (meu !== vez || !api.vivo || api.aba !== 'historia' || !lig()) return; const falta = Math.max(700, est - (performance.now() - t0)); setTimeout(() => { if (meu === vez && api.vivo && api.aba === 'historia' && lig() && st.sel < MARCOS_B.length - 1) { st.sel++; mostrar(); } }, falta); } }); est = performance.now() - t0 > 400 ? 0 : (f && f.dur ? f.dur * 1000 * 0.9 : 0); };
    st.sel = 0; const mostrar = () => { const m = MARCOS_B[st.sel]; api.texto('<b>' + m.a + ' — ' + m.t + '</b>: ' + m.d); falarMarco(m); };
    api.limpezas.push(() => { vez++; if (cx && cx._antes375 != null) { cx.checked = cx._antes375; cx._antes375 = null; } }); if (cx) { cx._antes375 = cx.checked; cx.checked = lig(); }
    E3().controles(api, [['botao', '◀', () => { st.sel = Math.max(0, st.sel - 1); mostrar(); }], ['botao', '▶', () => { st.sel = Math.min(MARCOS_B.length - 1, st.sel + 1); mostrar(); }],
      ['check', '🔊 narração (lê e passa para a próxima data)', lig(), (v) => { localStorage.setItem(CHN, v ? 'sim' : 'nao'); if (cx) cx.checked = v; if (v) falarMarco(MARCOS_B[st.sel]); else { vez++; E3().calar(); } }]]);
    if (cx) cx.addEventListener('change', () => { if (api.aba !== 'historia') return; const c2 = [...api.ctl.querySelectorAll('input[type=checkbox]')].pop(); if (c2 && c2.checked !== cx.checked) { c2.checked = cx.checked; c2.onchange({ target: c2 }); } });
    mostrar(); return st;
  }
  function desenharHist(g, W, H, t, st) {
    const D = E3().D; st.W = W; g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
    const y = H - 60, x0 = 40, passo = (W - 80) / (MARCOS_B.length - 1);
    g.strokeStyle = '#475569'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0, y); g.lineTo(W - 40, y); g.stroke();
    MARCOS_B.forEach((m, i) => { const x = x0 + i * passo, on = i === st.sel; g.fillStyle = on ? '#facc15' : '#64748b'; g.beginPath(); g.arc(x, y, on ? 8 : 5, 0, 2 * PI); g.fill(); D.rot(g, m.a, x, y + 18, { tam: 10, cor: on ? '#fde68a' : '#94a3b8' }); D.rot(g, m.t, x, y + 32 + (i % 2) * 13, { tam: 9.5, cor: on ? '#f8fafc' : '#64748b' }); });
    const m = MARCOS_B[st.sel], cx = W / 2, cy = (y - 30) / 2 + 14, s = Math.min(W, y) * 0.34;
    const pag = (x, yy, w, h, cols, lin, cor) => { g.fillStyle = cor || '#efe6cf'; g.fillRect(x, yy, w, h); const cw = (w - 12 - (cols - 1) * 6) / cols; for (let c = 0; c < cols; c++) for (let i = 0; i < lin; i++) { g.fillStyle = 'rgba(40,30,20,.55)'; g.fillRect(x + 6 + c * (cw + 6), yy + 8 + i * (h - 16) / lin, cw * (0.8 + 0.2 * ((i * 7 + c) % 3) / 2), Math.max(1, (h - 16) / lin * 0.45)); } };
    g.save(); g.translate(cx, cy);
    const des = {
      rolo: () => { const w = s * 1.2; pag(-w / 2, -s * 0.35, w, s * 0.7, 4, 14, '#d9c38f'); [-1, 1].forEach((k) => { g.fillStyle = '#b89a5c'; g.beginPath(); g.ellipse(k * (w / 2 + s * 0.06), 0, s * 0.07, s * 0.4, 0, 0, 2 * PI); g.fill(); g.fillStyle = '#5a3a1c'; g.fillRect(k * (w / 2 + s * 0.06) - 2, -s * 0.47, 4, s * 0.94); }); D.rot(g, '~7,3 m de pergaminho, lido coluna a coluna', 0, s * 0.62, { tam: 11 }); },
      codice: () => { pag(-s * 0.62, -s * 0.42, s * 0.6, s * 0.84, 4, 18); pag(s * 0.02, -s * 0.42, s * 0.6, s * 0.84, 4, 18); D.rot(g, 'códice: 4 colunas por página', 0, s * 0.6, { tam: 11 }); },
      cap: () => { pag(-s * 0.3, -s * 0.42, s * 0.6, s * 0.84, 1, 16); g.fillStyle = '#8b1d2c'; g.font = 'bold 14px Georgia'; g.textAlign = 'left'; g.fillText('CAP. X', -s * 0.25, -s * 0.18); D.rot(g, 'capítulos (Langton)', 0, s * 0.6, { tam: 11 }); },
      gutenberg: () => { pag(-s * 0.62, -s * 0.42, s * 0.6, s * 0.84, 2, 42); pag(s * 0.02, -s * 0.42, s * 0.6, s * 0.84, 2, 42); g.fillStyle = '#b91c1c'; g.fillRect(-s * 0.56, -s * 0.36, 12, 14); g.fillRect(s * 0.08, -s * 0.2, 12, 14); D.rot(g, '2 colunas × 42 linhas; iniciais em vermelho', 0, s * 0.6, { tam: 11 }); },
      versiculo: () => { pag(-s * 0.3, -s * 0.42, s * 0.6, s * 0.84, 1, 14); g.fillStyle = '#8b1d2c'; g.font = 'bold 10px Georgia'; for (let i = 0; i < 7; i++) g.fillText(String(i + 1), -s * 0.36, -s * 0.36 + i * s * 0.12); D.rot(g, 'versículos numerados (Estienne)', 0, s * 0.6, { tam: 11 }); },
      livro: () => { g.fillStyle = '#16120f'; g.fillRect(-s * 0.3, -s * 0.42, s * 0.6, s * 0.84); g.fillStyle = '#c8a24a'; g.font = 'bold 13px Georgia'; g.textAlign = 'center'; g.fillText('BÍBLIA', 0, -s * 0.1); g.fillText('SAGRADA', 0, s * 0.02); D.rot(g, 'tradução de João Ferreira de Almeida', 0, s * 0.6, { tam: 11 }); },
      papel: () => { [[0.11, '90 g/m²'], [0.045, 'papel-bíblia']].forEach(([e, n], i) => { const h = e * 1000 * 0.9 * s / 100, x = -s * 0.5 + i * s * 0.6; g.fillStyle = i ? '#f5f0e3' : '#d6cdb6'; g.fillRect(x, s * 0.4 - h, s * 0.4, h); D.rot(g, n, x + s * 0.2, s * 0.48, { tam: 11 }); }); D.rot(g, 'mil folhas: a pilha de papel-bíblia tem menos da metade da altura', 0, s * 0.62, { tam: 11 }); },
      /* [365ª] "Na última etapa ('hoje Almeida Recebida'), o desenho está aparecendo um código JSON, em vez de aparecer o desenho": agora é um
         desenho — a Bíblia impressa aberta (duas colunas, versículos em vermelho) ao lado de um tablet com o mesmo texto */
      digital: () => {
        g.fillStyle = '#16120f'; g.fillRect(-s * 0.72, -s * 0.4, s * 0.86, s * 0.8);
        pag(-s * 0.7, -s * 0.38, s * 0.4, s * 0.76, 2, 20, '#f5f0e3'); pag(-s * 0.28, -s * 0.38, s * 0.4, s * 0.76, 2, 20, '#f5f0e3');
        g.fillStyle = '#8b1d2c'; for (let i = 0; i < 6; i++) { g.fillRect(-s * 0.68, -s * 0.33 + i * s * 0.12, 3, 3); g.fillRect(-s * 0.26, -s * 0.31 + i * s * 0.12, 3, 3); }
        g.fillStyle = '#9b1b2a'; g.fillRect(-s * 0.31, -s * 0.4, 4, s * 0.9);   /* fita marcadora */
        const tx = s * 0.26, tw = s * 0.42, th = s * 0.62; g.fillStyle = '#111827'; g.beginPath(); if (g.roundRect) g.roundRect(tx, -th / 2, tw, th, 10); else g.rect(tx, -th / 2, tw, th); g.fill();
        g.fillStyle = '#f8fafc'; g.fillRect(tx + 8, -th / 2 + 10, tw - 16, th - 26);
        g.fillStyle = '#1d1813'; g.font = 'bold 11px Georgia'; g.textAlign = 'left'; g.fillText('João 3', tx + 14, -th / 2 + 26);
        for (let i = 0; i < 11; i++) { g.fillStyle = i % 4 === 0 ? '#8b1d2c' : 'rgba(40,30,20,.6)'; g.fillRect(tx + 14, -th / 2 + 36 + i * 11, (tw - 28) * (i % 4 === 0 ? 0.06 : 0.85 - (i % 3) * 0.12), 4); }
        g.fillStyle = '#334155'; g.beginPath(); g.arc(tx + tw / 2, th / 2 - 8, 3.5, 0, 2 * PI); g.fill();
        D.rot(g, 'Almeida Recebida: o mesmo texto no livro impresso e na tela', 0, s * 0.6, { tam: 11 });
      },
    };
    (des[m.des] || des.livro)(); g.restore();
    D.rot(g, m.a + ' — ' + m.t, W / 2, 18, { tam: 15, peso: 'bold', cor: '#fde68a' });
  }
  async function folhear(api, opc) {
    const o = opc || {}; await BT.carregar();
    const gi0 = api._ir != null ? api._ir : BT.refs('Levítico 10:10')[0]; api._ir = null;
    const st = await E3().cena3D(api, { tipo: 'biblia', modelo: o.modelo || 'classica', campos: { livroPag: aberturaDe(idxDe(gi0)), bibliaNitida: true }, nomes: { capa: 'Capa de couro', folhas: 'Folhas (papel-bíblia)', fita: 'Fita marcadora' }, textos: { folhas: 'Cerca de ' + paginarTudo().folhas + ' folhas de ~0,045 mm: as duas pilhas mudam de altura a cada folha virada — em Gênesis quase tudo está à direita; no Apocalipse, à esquerda.' }, hora: 11, afastar: 0.95, fov: 36,
      aoMontar: (s) => { const rt = RTS().get(s.obj.id); if (rt) { rt.estudo320 = true; s.rt = rt; } },
      porQuadro: (dt, E, raiz, s) => { if (s.rt) s.rt.tick(dt || 0.016); },
      aoClicar3D: (hit, s) => { if (!hit || !s.rt) return; const l = livroNoSumario(s.rt, s.rt.grp.worldToLocal(hit.point.clone())); if (l >= 0) { s.rt.irPara(aberturaDe(FRENTE + paginarTudo().livroPag[l])); return; } const p = s.rt.grp.worldToLocal(hit.point.clone()); s.rt.virar(p.x >= 0 ? 1 : -1, { imediato: true }); } });
    api.limpezas.push(() => { RTS().forEach((r, id) => { if (r.estudo320 && !(r.c && r.c.foco)) { try { r.dispose(); } catch (e) { /* ignora */ } RTS().delete(id); } }); });
    const box = document.createElement('span'); box.innerHTML = '<input type="text" value="' + esc(BT.nome(gi0)) + '" style="width:150px;background:#0b1220;color:#e2e8f0;border:1px solid #475569;border-radius:6px;padding:4px 6px">'; api.ctl.appendChild(box); const inp = box.querySelector('input');
    /* [366ª] "no modo estudo, digitar 'Mateus 5:3-10' no campo ao lado do Ir não navega": o Ir só agia se o livro 3D já estivesse registrado
       em st.rt (no 1º segundo, ou depois de trocar o Modelo, não estava) e, quando ia, não dava sinal nenhum. Agora: acha o livro do estudo,
       vai até a abertura, DESTACA os versículos pedidos (como a narração em foco) e mostra "📖 Mateus 5:3-10 — p. 1.0xx"; referência
       inválida avisa (formatos: Mateus 5:3-10 · Mt 5:3 · Mateus 5 · João 3:16; Salmos 23). */
    const stat = document.createElement('span'); stat.style.cssText = 'margin-left:6px;font-size:12px;color:#fde68a'; box.appendChild(stat);
    let idIr = 0;
    const ir = async () => {
      const L = BT.refs(inp.value), meu = ++idIr; if (!L.length) { stat.textContent = '⚠️ referência não encontrada (ex.: Mateus 5:3-10)'; toast('Referência não encontrada: ' + inp.value + ' (ex.: Mateus 5:3-10, Mt 5:3, João 3:16)', 'warning'); return; }
      let r = st.rt || [...RTS().values()].find((x) => x.estudo320 && !(x.c && x.c.foco)); if (!r) { api._ir = L[0]; stat.textContent = '…'; api.trocar('folhear'); return; } st.rt = r;
      marcar375(st.obj.id, L);   /* [375ª E] o destaque aqui é o marca-texto na página (o do foco não existe nesta aba) */
      const k = aberturaDe(idxDe(L[0])); stat.textContent = '📖 ' + BT.nomeLista(L) + ' — indo…'; r.irParaVersiculo(L[0]);
      const t0 = performance.now(); while (performance.now() - t0 < 12000) { await new Promise((ok) => setTimeout(ok, 120)); if (meu !== idIr || !api.vivo) return; if (r.k === k && !r.vira && !(r.fila && r.fila.length) && !r._corr) break; }
      stat.textContent = '📖 ' + BT.nomeLista(L) + ' — ' + nomeAbertura(r.k, true) + (L.length > 1 ? ' (' + L.length + ' versículos em destaque)' : ' (em destaque)');
    };
    inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') ir(); });
    ['keyup', 'keypress'].forEach((t) => inp.addEventListener(t, (e) => e.stopPropagation()));
    E3().controles(api, [['botao', 'Ir', ir], ['botao', '🎙️ Narrar em foco', () => { api._refFoco = inp.value; api.trocar('foco'); }], ['botao', '◀', () => st.rt && st.rt.virar(-1, { imediato: true }), 'Página anterior'], ['botao', '▶', () => st.rt && st.rt.virar(1, { imediato: true }), 'Próxima página'], ['botao', '📑 Sumário', () => st.rt && st.rt.irPara(1)], ['botao', '⏮ Gênesis', () => st.rt && st.rt.irPara(2)], ['botao', 'Apocalipse ⏭', () => st.rt && st.rt.irParaVersiculo(BT.indice(65, 0, 0))], ['select', 'Modelo', [['classica', 'Bíblia de estudo'], ['pulpito', 'Bíblia de púlpito'], ['bolso', 'Bíblia de bolso']], o.modelo || 'classica', (v) => { api.limpar(); folhear(api, { modelo: v }); }]]);
    E3().controles3D(api, st, {});
    api.texto('O texto inteiro, paginado em duas colunas. Clique na página da direita para virar para a frente e na da esquerda para voltar; no <b>sumário</b>, clique no livro. Note as pilhas: ao ir de Gênesis ao Apocalipse, a da direita esvazia e a da esquerda enche — como os rolos do cinematógrafo.');
    return st;
  }
  let JE = null;
  function abrirEstudo(opc) {
    const o = opc || {}; if (JE && JE.vivo) JE.fechar();
    JE = E3().janela({ titulo: '🔬 Bíblia — modo estudo', voz: !!o.voz, aba: o.aba || 'folhear',
      abas: [{ id: 'folhear', rotulo: '📖 Folhear em 3D' }, { id: 'foco', rotulo: '🎙️ Narração em foco' }, { id: 'estrutura', rotulo: '📚 Livros, capítulos, versículos' }, { id: 'paginacao', rotulo: '📐 Paginação e papel-bíblia' }, { id: 'historia', rotulo: '📜 Do rolo à Bíblia impressa' }],
      aoTrocar: (id, api) => {
        const carregando = () => api.texto('Carregando o texto da Bíblia…');
        if (!BT.pronto()) { carregando(); BT.carregar().then(() => { if (api.vivo && api.aba === id) api.trocar(id); }).catch((e) => api.texto('Não foi possível carregar o texto: ' + esc(e.message))); return; }
        if (id === 'folhear') { folhear(api, o).then((s) => { api._st = s; }); return; }
        if (id === 'foco') { const L = BT.refs(api._refFoco || o.ref || 'Levítico 10:10'); api._refFoco = null; palcoFoco(api, L, { modelo: o.modelo, auto: true }).then((s) => { api._st = s; }); return; }
        if (id === 'estrutura') { api._st = estrutura(api); return; }
        if (id === 'paginacao') { api._st = paginacao(api); return; }
        if (id === 'historia') { api._st = historia(api); }
      } });
    exportavel(JE, o); return JE;
  }
  function docs() {
    const D = window.ObjDocsDados && window.ObjDocsDados.D; if (!D) return false;
    if (!D.biblia) D.biblia = { r: 'Bíblia com o texto completo (Almeida Recebida, domínio público), paginada em duas colunas: as duas pilhas de folhas mudam de volume a cada folha virada; folheável no 3D e no modo estudo; "Narrar em foco" mostra o versículo nítido e o entorno desfocado enquanto a voz lê.', u: 'Painel: referência (ex.: Levítico 10:10, Lv 10:8-11, João 3:16) → Ir ou 🎙️ Narrar em foco; ◀ ▶; 📑 Sumário. No 3D: E na página direita/esquerda vira; no sumário, E vai para o livro.', m: '66 livros · 1.189 capítulos · 31.102 versículos. Papel-bíblia de ~30 g/m² (~0,045 mm); couro com bordas douradas; fita marcadora. Página de 14,5 × 21,5 cm em duas colunas.', fontes: ['Almeida Recebida — download: https://www.almeidarecebida.org/download-portuguese-bible-almeida-recebida-xml/', 'thiagobodruk/bible (várias versões em JSON): https://github.com/thiagobodruk/bible', 'thiagobodruk/open-bible: https://github.com/thiagobodruk/open-bible', 'seven1m/open-bibles: https://github.com/seven1m/open-bibles'] };
    window.ObjDocsEstudos = window.ObjDocsEstudos || {};
    window.ObjDocsEstudos.biblia = [
      { rotulo: '📖 Folhear em 3D', abrir: (x) => abrirEstudo({ aba: 'folhear', modelo: x && x.modelo }) },
      { rotulo: '🎙️ Narração em foco', abrir: (x) => abrirEstudo({ aba: 'foco', ref: x && x.ref, modelo: x && x.modelo }) },
      { rotulo: '📚 Livros, capítulos, versículos', abrir: () => abrirEstudo({ aba: 'estrutura' }) },
      { rotulo: '📐 Paginação e papel-bíblia', abrir: () => abrirEstudo({ aba: 'paginacao' }) },
      { rotulo: '📜 Do rolo à Bíblia impressa', abrir: () => abrirEstudo({ aba: 'historia' }) },
    ];
    return true;
  }
  if (!docs()) { const t = setInterval(() => { if (docs()) clearInterval(t); }, 600); setTimeout(() => clearInterval(t), 20000); }

  const Biblia320 = window.Biblia320 = { texto: BT, paginar: paginarTudo, retangulos, palavrasDe, marcar: marcar375, interno: { mesaFoco }, noSumario: (rt, ponto) => livroNoSumario(rt, rt.grp.worldToLocal(ponto.clone())), idxDe, aberturaDe, desenharPagina: desenharPaginaBiblia, narrar: narrarEscritura, iniciarNarracao: narrarEscritura, abrirEstudo, MODELOS, LAY, FRENTE, get RTS() { return RTS(); } };
  window.BibliaTexto320 = BT;
})();
