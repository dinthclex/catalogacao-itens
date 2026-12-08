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
  BT.nome = (gi) => { const V = BT.V; return BT.dados.livros[V.l[gi]].n + ' ' + (V.c[gi] + 1) + ':' + (V.v[gi] + 1); };
  BT.limpo = (s) => String(s || '').replace(/[\[\]]/g, '');
  BT.indice = (l, c, v) => { const V = BT.V; if (!V || !V.ini[l] || V.ini[l][c] == null) return -1; const g = V.ini[l][c] + v; return (g < V.n && V.l[g] === l && V.c[g] === c) ? g : -1; };
  /** acha o livro por nome ou abreviação (sem acento, "1 sm" = "1sm", "salmo" = "Salmos") */
  BT.livro = (txt) => {
    const q = sem(txt).replace(/\.$/, ''), qj = q.replace(/\s/g, ''); if (!q) return -1;
    const L = BT.dados.livros; let i = L.findIndex((b) => sem(b.n) === q || sem(b.a).replace(/\s/g, '') === qj); if (i >= 0) return i;
    i = L.findIndex((b) => sem(b.n).replace(/\s/g, '').startsWith(qj)); return i;
  };
  /** "Levítico 10:10-11; João 3:16; Sl 23" → [índices globais] */
  BT.refs = (txt) => {
    const out = []; if (!BT.dados) return out;
    String(txt || '').split(/[;\n]+/).forEach((parte) => {
      const m = parte.match(/^\s*((?:[1-3]\s*)?[^\d:]+?)\s*(\d+)(?:\s*[:.,]\s*(\d+)(?:\s*[-–]\s*(\d+))?)?\s*$/); if (!m) return;
      const l = BT.livro(m[1]); if (l < 0) return; const c = +m[2] - 1, cap = BT.dados.livros[l].c[c]; if (!cap) return;
      const v0 = m[3] ? +m[3] - 1 : 0, v1 = m[4] ? +m[4] - 1 : (m[3] ? v0 : cap.length - 1);
      for (let v = v0; v <= Math.min(v1, cap.length - 1); v++) { const g = BT.indice(l, c, v); if (g >= 0) out.push(g); }
    });
    return out;
  };
  /** nome curto de uma lista contínua: "Levítico 10:8-11" */
  BT.nomeLista = (lista) => {
    if (!lista.length) return ''; const V = BT.V, a = lista[0], b = lista[lista.length - 1];
    if (a === b) return BT.nome(a);
    if (V.l[a] === V.l[b] && V.c[a] === V.c[b]) return BT.dados.livros[V.l[a]].n + ' ' + (V.c[a] + 1) + ':' + (V.v[a] + 1) + '-' + (V.v[b] + 1);
    return BT.nome(a) + ' – ' + BT.nome(b);
  };

  /* ═════════════════════════════ 2. PAGINAÇÃO (a Bíblia inteira, duas colunas) ═════════════════════════════ */
  /* unidades de referência: página de 1000 × 1480 (a proporção 14,5 × 21,5 cm); o canvas real é escalado */
  const LAY = { W: 1000, H: 1480, mExt: 78, mInt: 72, topo: 118, pe: 96, gut: 34, fonte: 20.5, lh: 24.4, fam: 'Georgia, "Times New Roman", serif' };
  LAY.colW = (LAY.W - LAY.mExt - LAY.mInt - LAY.gut) / 2; LAY.nLin = Math.floor((LAY.H - LAY.topo - LAY.pe) / LAY.lh);
  const FRENTE = 4;   /* páginas antes de Gênesis: 0 rosto · 1–2 sumário · 3 nota da versão */
  let PG = null;
  function fontes() { return { F: LAY.fonte + 'px ' + LAY.fam, FI: 'italic ' + LAY.fonte + 'px ' + LAY.fam, FN: 'bold 12.5px ' + LAY.fam }; }
  function paginarTudo() {
    if (PG) return PG;
    const V = BT.V, f = fontes(), cv = document.createElement('canvas'), g = cv.getContext('2d'); g.font = f.F;
    const tab = new Map(), larg = (w) => { let s = 0; for (let i = 0; i < w.length; i++) { const ch = w[i]; if (ch === '[' || ch === ']') continue; let x = tab.get(ch); if (x == null) { x = g.measureText(ch).width; tab.set(ch, x); } s += x; } return s; };
    const sp = g.measureText(' ').width; g.font = f.FN; const numW = (n) => g.measureText(String(n)).width + 5; g.font = f.F;
    const pags = [], vPag = new Int32Array(V.n), livroPag = [], N = LAY.nLin, colW = LAY.colW;
    let pag = null, col = 0, lin = 0;
    const nova = () => { pag = { it: [], ini: 0, l: -1, c0: -1, c1: -1 }; pags.push(pag); col = 0; lin = 0; };
    const cabe = (n) => { if (lin + n <= N) return; if (col === 0) { col = 1; lin = pag.ini; } else nova(); };
    const marcar = (gi) => { const l = V.l[gi], c = V.c[gi]; if (pag.l < 0) { pag.l = l; pag.c0 = c; } pag.c1 = c; pag.l1 = l; };
    let lAnt = -1, cAnt = -1;
    for (let gi = 0; gi < V.n; gi++) {
      const l = V.l[gi], c = V.c[gi];
      if (l !== lAnt) { nova(); livroPag[l] = pags.length - 1; pag.it.push({ k: 'L', l }); pag.ini = 4; lin = 4; lAnt = l; cAnt = -1; }
      if (c !== cAnt) { cabe(3); pag.it.push({ k: 'C', c, l, col, lin }); lin += 2; cAnt = c; }
      const ws = V.t[gi].split(/\s+/); let a = 0, w = numW(V.v[gi] + 1), primeira = true;
      for (let i = 0; i < ws.length; i++) {
        const ww = larg(ws[i]);
        if (i > a && w + sp + ww > colW) { cabe(1); marcar(gi); if (primeira) vPag[gi] = pags.length - 1; pag.it.push({ k: 'V', g: gi, a, b: i, n: primeira, col, lin }); lin++; primeira = false; a = i; w = ww; }
        else w += (i > a ? sp : 0) + ww;
      }
      cabe(1); marcar(gi); if (primeira) vPag[gi] = pags.length - 1; pag.it.push({ k: 'V', g: gi, a, b: ws.length, n: primeira, col, lin, fim: true }); lin++;
    }
    const total = 2 * Math.ceil((FRENTE + pags.length + 1) / 2);
    PG = { pags, vPag, livroPag, total, folhas: total / 2 };
    return PG;
  }
  /** página (índice do livro inteiro) de um versículo; abertura (folhas viradas) que a mostra */
  const idxDe = (gi) => FRENTE + paginarTudo().vPag[gi];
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
    /* papel fino: a sombra do verso aparece de leve (as linhas do outro lado) */
    g.fillStyle = 'rgba(40,30,20,.035)'; for (let i = 0; i < LAY.nLin; i++) { g.fillRect(LAY.mExt, LAY.topo + i * LAY.lh + 8, LAY.colW * 2 + LAY.gut, 7); }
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
    if (idx === 3) { g.font = 'italic 22px ' + LAY.fam; const txt = ['Texto: Almeida Recebida (AR), versão 1.7,', 'domínio público (almeidarecebida.org).', '', 'Palavras em itálico foram acrescentadas pelo', 'tradutor para dar sentido em português.', '', '66 livros · 1.189 capítulos · ' + BT.V.n.toLocaleString('pt-BR') + ' versículos', P.pags.length.toLocaleString('pt-BR') + ' páginas em duas colunas']; txt.forEach((t, i) => g.fillText(t, W / 2, 560 + i * 34)); }
  }
  function desenharLinhaV(g, it, idx) {
    const V = BT.V, f = fontes(), ws = V.t[it.g].split(/\s+/), x0 = colX(idx, it.col), y = linY(it.lin + 1) - 6;
    /* itálico: estado de colchete no começo da linha */
    let ital = false; for (let i = 0; i < it.a; i++) { const w = ws[i]; for (let j = 0; j < w.length; j++) { if (w[j] === '[') ital = true; else if (w[j] === ']') ital = false; } }
    let x = x0;
    if (it.n) { g.font = f.FN; g.fillStyle = COR.vermelho; g.textAlign = 'left'; g.fillText(String(V.v[it.g] + 1), x, y - 6); x += g.measureText(String(V.v[it.g] + 1)).width + 5; }
    /* pedaços (palavra, itálico?) e larguras reais */
    const pedacos = []; let tot = 0;
    for (let i = it.a; i < it.b; i++) {
      const w = ws[i], partes = []; let buf = '', it2 = ital;
      for (let j = 0; j < w.length; j++) { const ch = w[j]; if (ch === '[' || ch === ']') { if (buf) partes.push([buf, it2]); buf = ''; it2 = ch === '['; ital = it2; } else buf += ch; }
      if (buf) partes.push([buf, it2]); ital = it2;
      let lw = 0; partes.forEach((p) => { g.font = p[1] ? f.FI : f.F; p.push(g.measureText(p[0]).width); lw += p[2]; });
      pedacos.push({ partes, lw }); tot += lw;
    }
    g.font = f.F; const sp = g.measureText(' ').width, livre = x0 + LAY.colW - x, nEsp = Math.max(1, pedacos.length - 1);
    const esp = (!it.fim && pedacos.length > 1) ? Math.min(sp * 2.4, (livre - tot) / nEsp) : sp;
    g.fillStyle = COR.tinta; g.textAlign = 'left';
    pedacos.forEach((p) => { p.partes.forEach((q) => { g.font = q[1] ? f.FI : f.F; g.fillText(q[0], x, y); x += q[2]; }); x += esp; });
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
        const T = this.T, u = { mapBlur: { value: null }, focos: { value: [new T.Vector4(0, 0, 0, 0), new T.Vector4(0, 0, 0, 0), new T.Vector4(0, 0, 0, 0)] }, ativo: { value: 0 }, pena: { value: 0.0035 } };
        m.userData.u320 = u; m.userData.alvos320 = [new T.Vector4(0, 0, 0, 0), new T.Vector4(0, 0, 0, 0), new T.Vector4(0, 0, 0, 0)]; m.userData.ativoAlvo = 0;
        m.onBeforeCompile = (sh) => {
          Object.assign(sh.uniforms, u);
          sh.fragmentShader = 'uniform sampler2D mapBlur; uniform vec4 focos[3]; uniform float ativo; uniform float pena;\n' + sh.fragmentShader.replace('#include <map_fragment>', [
            '#ifdef USE_MAP',
            '  vec4 nitido = texture2D( map, vMapUv ); vec4 borrado = texture2D( mapBlur, vMapUv );',
            '  vec2 q = vec2( vMapUv.x, 1.0 - vMapUv.y ); float mk = 0.0;',
            '  for ( int i = 0; i < 3; i ++ ) { vec4 r = focos[ i ]; if ( r.z <= r.x ) continue;',
            '    float a = smoothstep( r.x - pena, r.x, q.x ) * ( 1.0 - smoothstep( r.z, r.z + pena, q.x ) ) * smoothstep( r.y - pena, r.y, q.y ) * ( 1.0 - smoothstep( r.w, r.w + pena, q.y ) );',
            '    mk = max( mk, a ); }',
            '  float nit = mix( 1.0, mk, ativo );',
            '  vec4 cor = mix( borrado, nitido, nit ); cor.rgb *= mix( 0.74, 1.0, nit );',
            '  diffuseColor *= cor;',
            '#endif'].join('\n'));
        };
        m.customProgramCacheKey = () => 'biblia320foco'; m.needsUpdate = true;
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
      /** foco: lista de retângulos {idx, x0, y0, x1, y1}; os da página esquerda/direita da abertura atual vão para o material dela */
      focar(rets, liga) {
        const L = 2 * this.k - 1, R = 2 * this.k;
        [[this.mE, L], [this.mD, R]].forEach(([m, i]) => { const al = m.userData.alvos320; if (!al) return; const meus = (rets || []).filter((r) => r.idx === i).slice(0, 3); for (let j = 0; j < 3; j++) { const r = meus[j]; if (r) al[j].set(r.x0, r.y0, r.x1, r.y1); else if (!liga && !meus.length) { /* desligando: o retângulo fica e o foco some pelo "ativo" */ } else al[j].set(0, 0, 0, 0); } m.userData.ativoAlvo = liga ? 1 : 0; });   /* a outra página também fica desfocada (todo o entorno) */
      }
      tickFoco(dt) {
        const k = 1 - Math.exp(-dt * 5);
        [this.mE, this.mD].forEach((m) => { const u = m.userData.u320; if (!u) return; u.ativo.value += (m.userData.ativoAlvo - u.ativo.value) * k; u.focos.value.forEach((v, j) => { const a = m.userData.alvos320[j]; if (a.z <= a.x) v.set(0, 0, 0, 0); else if (v.z <= v.x) v.copy(a); else v.lerp(a, k); }); });
      }
      tick(dt) { super.tick(dt); if (this.c.foco) this.tickFoco(dt); }
      dispose() { if (this.blur) { this.blur.forEach((t) => t.dispose()); this.blur.clear(); } super.dispose(); }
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
    bolso: { rotulo: 'Bíblia de bolso (capa flexível marrom)', w: 0.21, d: 0.16, h: 0.022, pw: 0.095, ph: 0.145, espFolha: 0.00004, capa: { tipo: 'flexivel', cor: 0x5b3a22, esp: 0.0015 }, papel: '#f6f2e7', fita: 0x1e3a8a, dourada: false },
  };
  const PAG_EST = 980;
  function estante(P, c) {
    const { K } = c, mad = K.madeira(0x6b4226), esc2 = K.madeira(0x4e2f1a);
    P.caixa(0.5, 0.05, 0.4, 0, 0.025, 0, esc2);
    P.cil(0.05, 0.065, 0.95, 0, 0.05 + 0.475, 0, mad, { seg: 14 });
    P.sub(0, 1.04, 0, { rx: 0.25 }, (Q) => { Q.caixa(0.56, 0.035, 0.42, 0, 0, 0, mad); Q.caixa(0.56, 0.035, 0.03, 0, 0.03, 0.2, esc2); });
  }
  function fechada(P, c, m) {
    const { K } = c, t = PAG_EST / 2 * m.espFolha, e = m.capa.esp, y0 = m.pulpito ? 1.04 + 0.02 : 0;
    const capa = K.plastico(m.capa.cor, 0.6), bloco = m.dourada ? K.metal(0xc8a24a, 0.35) : K.papel(0xf2ead8);
    P.sub(0, y0, 0, { rx: m.pulpito ? 0.25 : 0 }, (Q) => {
      Q.caixa(m.pw + 0.005, e, m.ph + 0.008, 0, e / 2, 0, capa, { semArred: true });
      Q.caixa(m.pw, t, m.ph, 0.001, e + t / 2, 0, bloco, { semArred: true });
      Q.caixa(m.pw + 0.005, e, m.ph + 0.008, 0, e * 1.5 + t, 0, capa, { semArred: true });
      Q.cilDeitado((t + 2 * e) / 2, m.ph + 0.008, 'z', -(m.pw / 2 + 0.001), (t + 2 * e) / 2, 0, capa, { seg: 14 });
      Q.caixa(0.002, 0.001, m.ph * 0.4, -0.02, e * 2 + t + 0.0005, 0, K.metal(0xc8a24a, 0.3), { semArred: true });   /* fio dourado na capa */
    });
  }
  function cfgBiblia(obj, m, foco) {
    const P = paginarTudo();
    return { pw: m.pw, ph: m.ph, folhas: P.folhas, espFolha: m.espFolha, capa: m.capa, papel: m.papel, fita: m.fita, dourada: m.dourada, bojo: 0.8,
      texW: foco ? 1200 : 640, texH: Math.round((foco ? 1200 : 640) * LAY.H / LAY.W), cache: foco ? 5 : 8, foco: !!foco,
      pagina: (idx, g, W, H) => desenharPaginaBiblia(idx, g, W, H) };
  }
  function criarRT(g, c, m) {
    const obj = c.obj, T = c.T, R = RTS();
    const ant = R.get(obj.id); if (ant) try { ant.dispose(); } catch (e) { /* ignora */ }
    if (obj.livroPag == null) obj.livroPag = 2;   /* aberta em Gênesis */
    const prov = g.children.find((x) => x.userData && x.userData.parte === 'provisoria320'); if (prov) { g.remove(prov); prov.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); }
    const C = classeRT(), alvo = m.pulpito ? new T.Group() : g;
    if (m.pulpito) { alvo.position.set(0, 1.04 + 0.02, 0); alvo.rotation.x = 0.25; g.add(alvo); }
    const rt = new C(T, obj, alvo, cfgBiblia(obj, m, obj.bibliaFoco));
    rt.aoVirar = (k) => { if (obj.bibliaFoco) return; const ch = { livroPag: k }; Object.assign(obj, ch); try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(obj.id, ch); } catch (e) { /* ignora */ } };
    R.set(obj.id, rt); g.userData.livro320 = rt;
    g.traverse((x) => { if (x.isMesh && !x.userData.pick && g.userData.pick) x.userData.pick = g.userData.pick; });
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
  /** monta, numa aba/janela do Estudo320, a cena da Bíblia aberta e narra a lista de versículos com o foco */
  async function palcoFoco(api, lista, opc) {
    const o = opc || {}; await BT.carregar();
    if (!lista || !lista.length) lista = BT.refs('Levítico 10:10');
    const k0 = aberturaDe(idxDe(lista[0]));
    const vinheta = document.createElement('div'); vinheta.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 50%,rgba(0,0,0,0) 38%,rgba(3,26,30,.55) 72%,rgba(2,16,20,.9) 100%);z-index:2';
    const leg = document.createElement('div'); leg.style.cssText = 'position:absolute;left:14px;top:12px;z-index:3;font:600 14px Georgia,serif;color:#fde68a;text-shadow:0 1px 3px #000;pointer-events:none';
    const sub = document.createElement('div'); sub.style.cssText = 'position:absolute;left:8%;right:8%;bottom:14px;z-index:3;text-align:center;font:16px Georgia,serif;color:#f8fafc;text-shadow:0 1px 4px #000;pointer-events:none;display:none';
    const st = await E3().cena3D(api, { tipo: 'biblia', modelo: o.modelo || 'classica', campos: { livroPag: k0, bibliaFoco: true }, nomesOn: false, hora: 10.5, fov: 34, afastar: 0.9,
      aoMontar: (s) => { const rt = RTS().get(s.obj.id); if (rt) { rt.estudo320 = true; s.rt = rt; } },
      porQuadro: (dt, E, raiz, s) => { if (s.rt) s.rt.tick(dt || 0.016); quadroCam(dt || 0.016, s); } });
    api.palco.appendChild(vinheta); api.palco.appendChild(leg); api.palco.appendChild(sub);
    api.limpezas.push(() => { RTS().forEach((r, id) => { if (r.estudo320 && r.c && r.c.foco) { try { r.dispose(); } catch (e) { /* ignora */ } RTS().delete(id); } }); });
    if (!st.rt) { api.texto('3D indisponível.'); return st; }
    st.camLivre = true; try { api.el.querySelector('[data-voz]').checked = true; } catch (e) { /* ignora */ }
    const T = st.T, rt = st.rt, cam = st.E.camera3;
    /* câmera: estado atual (cur) persegue o desejado (des) com suavização */
    const centro = () => { rt.grp.updateWorldMatrix(true, false); return rt.grp.localToWorld(new T.Vector3(0, rt.yb + Math.max(rt.hE, rt.hD), 0)); };
    const geral = () => ({ p: centro(), d: Math.max(rt.c.pw, rt.c.ph) * 2.1, roll: 0, tilt: 0.6 });
    st.cur = geral(); st.des = geral(); st.mov = null;
    function quadroCam(dt, s) {
      if (!s.cur) return; const D = s.des;
      if (s.mov) { const M = s.mov; M.t += dt; const p = cl(M.t / M.dur, 0, 1); D.p = M.a.clone().lerp(M.b, p); D.d = lerp(M.d0, M.d1, p); D.roll = lerp(M.r0, M.r1, p); }
      const k = 1 - Math.exp(-dt * (s.rapida || 2.2)), C = s.cur; C.p.lerp(D.p, k); C.d += (D.d - C.d) * k; C.roll += (D.roll - C.roll) * k; C.tilt += (D.tilt - C.tilt) * k;
      cam.fov = 34; cam.near = 0.004; cam.far = 50;
      cam.position.set(C.p.x, C.p.y + Math.sin(C.tilt + 0.55) * C.d, C.p.z + Math.cos(C.tilt + 0.55) * C.d);
      cam.up.set(0, 1, 0); cam.lookAt(C.p); cam.rotateZ(C.roll); cam.updateProjectionMatrix();
    }
    /* sessão: um versículo por vez */
    let sessao = 0, falando = null;
    const espera = (s, id) => new Promise((ok) => { const t0 = performance.now(); const f = () => { if (id !== sessao || !api.vivo) { ok(false); return; } if (performance.now() - t0 >= s * 1000) ok(true); else requestAnimationFrame(f); }; f(); });
    const ate = (cond, id, max) => new Promise((ok) => { const t0 = performance.now(); const f = () => { if (id !== sessao || !api.vivo) { ok(false); return; } if (cond() || performance.now() - t0 > (max || 20) * 1000) ok(true); else requestAnimationFrame(f); }; f(); });
    const parar = () => { sessao++; try { if (window.speechSynthesis) speechSynthesis.cancel(); } catch (e) { /* ignora */ } st.mov = null; rt.focar([], false); st.des = geral(); leg.textContent = ''; sub.style.display = 'none'; };
    async function narrar(L) {
      parar(); const id = ++sessao; if (!L.length) return;
      leg.textContent = '📖 ' + BT.nomeLista(L);
      st.des = geral(); if (!await espera(0.6, id)) return;
      for (let i = 0; i < L.length; i++) {
        const gi = L[i], k = aberturaDe(idxDe(gi));
        if (rt.k !== k) { rt.focar([], false); st.mov = null; st.des = geral(); await espera(0.7, id); rt.irPara(k, { max: 6 }); if (!await ate(() => !rt.vira && !rt.fila.length, id, 30)) return; await espera(0.3, id); }
        const rs = retangulos(gi).filter((r) => r.idx === 2 * rt.k - 1 || r.idx === 2 * rt.k); if (!rs.length) continue;
        rt.focar(rs, true);
        const r0 = rs[0], r1 = rs[rs.length - 1], xc0 = (r0.x0 + r0.x1) / 2, xc1 = (r1.x0 + r1.x1) / 2;
        const a = rt.pontoMundo(r0.idx, xc0, r0.y0 + Math.min(0.02, (r0.y1 - r0.y0) / 2)), b = rt.pontoMundo(r1.idx, xc1, Math.max(r1.y0, r1.y1 - 0.02));
        const texto = BT.limpo(BT.V.t[gi]), fala = (i === 0 || BT.V.c[gi] !== BT.V.c[L[i - 1]] ? BT.nome(gi).replace(':', ', versículo ') + '. ' : '') + texto;
        const est = Math.max(2.2, fala.split(/\s+/).length / 150 * 60 / (st.rate || 1));
        sub.textContent = texto; sub.style.display = st.legenda ? 'block' : 'none';
        /* margem inicial: a câmera mergulha até o começo do versículo */
        const dPerto = rt.c.pw * 0.62;
        st.mov = null; st.des = { p: a.clone(), d: dPerto * 1.08, roll: -0.045, tilt: 0.25 }; st.rapida = 2.6;
        if (!await espera(1.3, id)) return;
        /* fala: a câmera desliza ao longo do versículo, aproximando e girando de leve */
        let acabou = false, semVoz = !api.voz(); falando = E3().falar(fala, { rate: st.rate || 1, fim: () => { acabou = true; if (st.mov && st.mov.t < est * 0.25) semVoz = true; }, voz: api.voz() });
        const dur = Math.max(est, falando && falando.dur ? falando.dur : 0);
        st.mov = { t: 0, dur, a: a.clone(), b: b.clone(), d0: dPerto * 1.08, d1: dPerto * 0.92, r0: -0.045, r1: 0.035 }; st.rapida = 1.8;
        /* sem voz (ou a voz terminou na hora — navegador sem vozes): o tempo estimado manda */
        let iniciou = false; try { if (falando && falando.u) falando.u.onstart = () => { iniciou = true; }; } catch (e) { /* ignora */ }
        await ate(() => { const t = st.mov ? st.mov.t : 0, semFala = semVoz || !falando || !falando.u || (!iniciou && t > 1.5); return (acabou && !semFala) || (semFala && t >= est) || t > dur * 1.6 + 1.5; }, id, dur * 2 + 6);
        if (id !== sessao) return;
        /* margem final */
        if (!await espera(1.1, id)) return;
      }
      st.mov = null; rt.focar([], false); st.des = geral(); st.rapida = 1.6; sub.style.display = 'none';
      if (o.aoFim) try { o.aoFim(); } catch (e) { /* ignora */ }
    }
    api.limpezas.push(parar);
    st.narrar = (L) => narrar(L); st.parar = parar; st.lista = lista;
    if (!o.semControles) {
      const ref = BT.nomeLista(lista);
      const box = document.createElement('div'); box.style.cssText = 'display:inline-flex;gap:6px;align-items:center';
      box.innerHTML = '<input type="text" value="' + esc(ref) + '" style="width:170px;background:#0b1220;color:#e2e8f0;border:1px solid #475569;border-radius:6px;padding:4px 6px" title="Ex.: Levítico 10:10 · Lv 10:8-11 · João 3:16; Sl 23:1-3">';
      api.ctl.appendChild(box); const inp = box.querySelector('input');
      E3().controles(api, [
        ['botao', '🎙️ Narrar', () => { const L = BT.refs(inp.value); if (!L.length) { toast('Referência não encontrada (ex.: Levítico 10:10)', 'warning'); return; } st.lista = L; narrar(L); }],
        ['botao', '⏹', () => parar(), 'Parar'],
        ['select', 'Exemplos', [['', '—'], ['Levítico 10:10', 'Levítico 10:10'], ['Levítico 10:8-11', 'Levítico 10:8-11'], ['Salmos 23:1-6', 'Salmos 23'], ['João 1:1-5', 'João 1:1-5'], ['Gênesis 1:1-5', 'Gênesis 1:1-5'], ['Mateus 5:3-10', 'Mateus 5:3-10']], '', (v) => { if (!v) return; inp.value = v; const L = BT.refs(v); st.lista = L; narrar(L); }],
        ['select', 'Voz', [['1', 'normal'], ['0.85', 'pausada'], ['1.15', 'rápida']], '1', (v) => { st.rate = +v; }],
        ['check', 'legenda', false, (v) => { st.legenda = v; sub.style.display = v && sub.textContent ? 'block' : 'none'; }],
        ['botao', '⛶ Tela cheia', () => { const el = api.palco; try { if (document.fullscreenElement) document.exitFullscreen(); else el.requestFullscreen(); } catch (e) { /* ignora */ } }],
      ]);
      inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') { const L = BT.refs(inp.value); if (L.length) { st.lista = L; narrar(L); } } });
    }
    api.texto('A Bíblia aberta na página do versículo, com as <b>duas páginas inteiras</b> e a curva do papel. Durante a narração o versículo fica nítido e o entorno desfocado (um shader mistura a página nítida e a desfocada pelo retângulo do versículo); a câmera chega perto (margem inicial), desliza pelo versículo enquanto a voz lê e se afasta (margem final). Vários versículos: o foco escorrega para o próximo — ou para a outra página; em outra abertura, as folhas viram.');
    if (o.auto !== false) setTimeout(() => narrar(lista), 500);
    return st;
  }
  /** janela "Narração em foco" (também em tela cheia) — chamada pelo painel, pela documentação e por quem citar uma escritura */
  let JF = null;
  async function narrarEscritura(ref, opc) {
    const o = opc || {}; try { await BT.carregar(); } catch (e) { toast('Bíblia: ' + e.message, 'error'); return null; }
    const lista = Array.isArray(ref) ? ref : BT.refs(ref); if (!lista.length) { toast('Referência não encontrada: ' + ref, 'warning'); return null; }
    if (JF && JF.vivo) JF.fechar();
    JF = E3().janela({ titulo: '🎙️ Narração em foco — ' + BT.nomeLista(lista), voz: true, abas: [{ id: 'foco', rotulo: '📖 ' + BT.nomeLista(lista) }], aoTrocar: (id, api) => { palcoFoco(api, lista, o).then((s) => { api._st = s; if (o.telaCheia) try { api.palco.requestFullscreen(); } catch (e) { /* ignora */ } }); } });
    return JF;
  }

  /* ═════════════════════════════ 7. REGISTRO DO TIPO ═════════════════════════════ */
  CC.reg('biblia', { rotulo: 'Bíblia (texto completo, folheável, narração em foco)', icone: '📖', cat: 'cultura',
    modelos: Object.fromEntries(Object.entries(MODELOS).map(([k, m]) => [k, { rotulo: m.rotulo, w: m.w, d: m.d, h: m.h,
      build: (P, c) => { const o = c.obj || {}; if (m.pulpito) estante(P, c); if (o.livroAberto === false) fechada(P, c, m); else if (!BT.pronto()) P.sub(0, 0, 0, { parte: 'provisoria320' }, (Q) => fechada(Q, c, m)); },   /* fechada enquanto o texto carrega */
      depois: (g, c) => depois(g, c, m) }])),
    painelExtra: (obj) => '<div class="map-panel-section"><div class="map-panel-section-title">📖 Bíblia (Almeida Recebida)</div>'
      + '<div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center"><input type="text" id="bb-ref" value="' + esc(obj.bibliaRef || 'Levítico 10:10') + '" style="width:140px" title="Ex.: Levítico 10:10 · Lv 10:8-11 · João 3:16"><button type="button" class="btn secondary sm" id="bb-ir">Ir</button><button type="button" class="btn primary sm" id="bb-narrar">🎙️ Narrar em foco</button></div>'
      + '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px"><button type="button" class="btn secondary sm" id="bb-ant">◀</button><button type="button" class="btn secondary sm" id="bb-prox">▶</button><button type="button" class="btn secondary sm" id="bb-sum">📑 Sumário</button><button type="button" class="btn secondary sm" id="bb-abrir">' + (obj.livroAberto === false ? '📖 Abrir' : '📕 Fechar') + '</button></div>'
      + '<div style="font-size:11px;opacity:.75;margin-top:4px">No 3D: E na página da direita vira para a frente; na esquerda volta; no sumário, E vai para o livro. "Narrar em foco" abre a janela (⛶ tela cheia) com o versículo nítido e o entorno desfocado.</div>'
      + '<button type="button" class="btn secondary sm" id="bb-estudo" style="margin-top:6px">🔬 Modo estudo da Bíblia</button></div>',
    wireExtra: (panel, obj, ctx, salvar) => {
      const q = (s) => panel.querySelector(s), rt = () => RTS().get(obj.id);
      const ir = async () => { await BT.carregar(); const L = BT.refs(q('#bb-ref').value); if (!L.length) { toast('Referência não encontrada', 'warning'); return; } salvar({ bibliaRef: q('#bb-ref').value }); const r = rt(); if (r) r.irParaVersiculo(L[0]); };
      if (q('#bb-ir')) q('#bb-ir').onclick = ir;
      if (q('#bb-ref')) q('#bb-ref').addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') ir(); });
      if (q('#bb-narrar')) q('#bb-narrar').onclick = () => { obj.bibliaRef = q('#bb-ref').value; narrarEscritura(q('#bb-ref').value, { modelo: obj.modelo }); };
      if (q('#bb-ant')) q('#bb-ant').onclick = () => { const r = rt(); if (r) r.virar(-1); };
      if (q('#bb-prox')) q('#bb-prox').onclick = () => { const r = rt(); if (r) r.virar(1); };
      if (q('#bb-sum')) q('#bb-sum').onclick = () => { const r = rt(); if (r) r.irPara(1); };
      if (q('#bb-abrir')) q('#bb-abrir').onclick = () => salvar({ livroAberto: obj.livroAberto === false });
      if (q('#bb-estudo')) q('#bb-estudo').onclick = () => abrirEstudo({ aba: 'folhear' });
    },
  });

  /* E no sumário: vai para o livro (antes do "virar a página" do livro320) */
  function livroNoSumario(rt, pLocal) {
    if (!BT.pronto() || rt.k !== 1) return -1; const c = rt.c, dir = pLocal.x >= 0, u = (Math.abs(pLocal.x) - 0.002) / c.pw, v = pLocal.z / c.ph + 0.5; if (u < 0 || u > 1 || v < 0 || v > 1) return -1;
    const y = v * LAY.H, i = dir ? Math.round((y - 200) / 38) : Math.round((y - 250) / 29.5);
    if (dir) return i >= 0 && i < 27 ? 39 + i : -1; return i >= 0 && i < 39 ? i : -1;
  }
  (function interacao() {
    const I = window.Interacao; if (!I || !I.registrar) { setTimeout(interacao, 600); return; } if (I._biblia320) return; I._biblia320 = true;
    I.registrar({ id: 'biblia320', prioridade: 28, alvo(m) {
      const o = m.obj; if (!o || o.tipo !== 'biblia' || m.dist > 3 || !m.ponto) return null; const rt = RTS().get(o.id); if (!rt) return null;
      const l = livroNoSumario(rt, rt.grp.worldToLocal(m.ponto.clone())); if (l < 0) return null;
      return { rotulo: 'ir para ' + BT.dados.livros[l].n, executar: () => rt.irPara(aberturaDe(FRENTE + paginarTudo().livroPag[l])) };
    } });
  })();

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
    const st = E3().tela2D(api, (g, W, H, t, dt, s) => desenharPaginacao(g, W, H, s, cvP, idx, P));
    st.grade = true;
    E3().controles(api, [['range', 'Página', 1, P.pags.length, 1, idx - FRENTE + 1, (v) => { idx = FRENTE + v - 1; redesenhar(); }, (v) => 'p. ' + v], ['check', 'grade (margens, colunas, linhas)', true, (v) => { st.grade = v; }]]);
    let ch = 0, pal = 0; for (let i = 0; i < BT.V.n; i++) { ch += BT.V.t[i].length; } BT.V.t.forEach((t) => { pal += t.split(/\s+/).length; });
    let linhas = 0; P.pags.forEach((p) => p.it.forEach((it) => { if (it.k === 'V') linhas++; }));
    st.stats = { ch, pal, linhas };
    api.texto('<b>Paginação de verdade</b>: o texto inteiro (' + ch.toLocaleString('pt-BR') + ' caracteres, ' + pal.toLocaleString('pt-BR') + ' palavras) corre em duas colunas de ' + LAY.nLin + ' linhas; a largura de cada palavra vem de uma tabela de larguras por letra medida na fonte (por isso as ~700 mil palavras paginam em décimos de segundo). Cada versículo começa numa linha nova; cada livro, numa página nova. A linha é <b>justificada</b> (o espaço entre as palavras cresce até encostar na margem), menos a última do versículo.');
    return st;
  }
  function desenharPaginacao(g, W, H, st, cvP, idx, P) {
    const D = E3().D; g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
    const ph = H - 30, pw = ph * LAY.W / LAY.H, x0 = 20, y0 = 15, k = pw / LAY.W;
    g.drawImage(cvP, x0, y0, pw, ph);
    if (st.grade) {
      const dir = idx % 2 === 0; g.strokeStyle = 'rgba(56,189,248,.8)'; g.lineWidth = 1; g.setLineDash([4, 3]);
      g.strokeRect(x0 + (dir ? LAY.mInt : LAY.mExt) * k, y0 + LAY.topo * k, (LAY.colW * 2 + LAY.gut) * k, LAY.nLin * LAY.lh * k);
      g.setLineDash([]); g.strokeStyle = 'rgba(244,63,94,.6)'; [0, 1].forEach((c) => g.strokeRect(x0 + colX(idx, c) * k, y0 + LAY.topo * k, LAY.colW * k, LAY.nLin * LAY.lh * k));
      g.strokeStyle = 'rgba(56,189,248,.18)'; for (let i = 0; i <= LAY.nLin; i++) { g.beginPath(); g.moveTo(x0 + LAY.mExt * k * 0.9, y0 + linY(i) * k); g.lineTo(x0 + pw - LAY.mExt * k * 0.9, y0 + linY(i) * k); g.stroke(); }
      D.rot(g, 'margem interna (calha)', x0 + (dir ? 4 : pw - 4), y0 + ph / 2, { tam: 10, cor: '#7dd3fc', al: dir ? 'left' : 'right', fundo: 'rgba(2,6,23,.7)' });
    }
    /* números ao lado */
    const sx = x0 + pw + 30, s = st.stats || {}, folhas = P.folhas, linhasTot = P.pags.length * LAY.nLin * 2;
    const L = [['Páginas de texto', P.pags.length.toLocaleString('pt-BR') + ' (+' + FRENTE + ' iniciais)'], ['Folhas (2 páginas cada)', folhas.toLocaleString('pt-BR')], ['Linhas de texto usadas', (s.linhas || 0).toLocaleString('pt-BR') + ' de ' + linhasTot.toLocaleString('pt-BR')], ['Coluna', LAY.nLin + ' linhas × ~' + Math.round(LAY.colW / 8.9) + ' letras'], ['Média de letras por linha', s.linhas ? Math.round(s.ch / s.linhas) : '—']];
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
    st.sel = 0; const mostrar = () => { const m = MARCOS_B[st.sel]; api.texto('<b>' + m.a + ' — ' + m.t + '</b>: ' + m.d, api.voz() ? m.t + '. ' + m.d : null); };
    E3().controles(api, [['botao', '◀', () => { st.sel = Math.max(0, st.sel - 1); mostrar(); }], ['botao', '▶', () => { st.sel = Math.min(MARCOS_B.length - 1, st.sel + 1); mostrar(); }]]);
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
      digital: () => { g.fillStyle = '#1e293b'; g.fillRect(-s * 0.55, -s * 0.3, s * 0.45, s * 0.6); g.fillStyle = '#38bdf8'; g.font = '12px monospace'; g.textAlign = 'left'; ['{ livros: [', ' { n: "Gênesis",', '   c: [[ ... ]] },', ' ... ]}'].forEach((l, i) => g.fillText(l, -s * 0.52, -s * 0.2 + i * 16)); g.fillStyle = '#facc15'; g.fillText('→', -s * 0.02, 0); pag(s * 0.1, -s * 0.36, s * 0.42, s * 0.72, 2, 22); D.rot(g, 'texto em JSON compactado → páginas em 2 colunas', 0, s * 0.6, { tam: 11 }); },
    };
    (des[m.des] || des.livro)(); g.restore();
    D.rot(g, m.a + ' — ' + m.t, W / 2, 18, { tam: 15, peso: 'bold', cor: '#fde68a' });
  }
  async function folhear(api, opc) {
    const o = opc || {}; await BT.carregar();
    const gi0 = api._ir != null ? api._ir : BT.refs('Levítico 10:10')[0]; api._ir = null;
    const st = await E3().cena3D(api, { tipo: 'biblia', modelo: o.modelo || 'classica', campos: { livroPag: aberturaDe(idxDe(gi0)) }, nomes: { capa: 'Capa de couro', folhas: 'Folhas (papel-bíblia)', fita: 'Fita marcadora' }, textos: { folhas: 'Cerca de ' + paginarTudo().folhas + ' folhas de ~0,045 mm: as duas pilhas mudam de altura a cada folha virada — em Gênesis quase tudo está à direita; no Apocalipse, à esquerda.' }, hora: 11, afastar: 0.95, fov: 36,
      aoMontar: (s) => { const rt = RTS().get(s.obj.id); if (rt) { rt.estudo320 = true; s.rt = rt; } },
      porQuadro: (dt, E, raiz, s) => { if (s.rt) s.rt.tick(dt || 0.016); },
      aoClicar3D: (hit, s) => { if (!hit || !s.rt) return; const l = livroNoSumario(s.rt, s.rt.grp.worldToLocal(hit.point.clone())); if (l >= 0) { s.rt.irPara(aberturaDe(FRENTE + paginarTudo().livroPag[l])); return; } const p = s.rt.grp.worldToLocal(hit.point.clone()); s.rt.virar(p.x >= 0 ? 1 : -1); } });
    api.limpezas.push(() => { RTS().forEach((r, id) => { if (r.estudo320) { try { r.dispose(); } catch (e) { /* ignora */ } RTS().delete(id); } }); });
    const box = document.createElement('span'); box.innerHTML = '<input type="text" value="' + esc(BT.nome(gi0)) + '" style="width:150px;background:#0b1220;color:#e2e8f0;border:1px solid #475569;border-radius:6px;padding:4px 6px">'; api.ctl.appendChild(box); const inp = box.querySelector('input');
    const ir = () => { const L = BT.refs(inp.value); if (L.length && st.rt) st.rt.irParaVersiculo(L[0]); };
    inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') ir(); });
    E3().controles(api, [['botao', 'Ir', ir], ['botao', '🎙️ Narrar em foco', () => { api._refFoco = inp.value; api.trocar('foco'); }], ['botao', '◀', () => st.rt && st.rt.virar(-1)], ['botao', '▶', () => st.rt && st.rt.virar(1)], ['botao', '📑 Sumário', () => st.rt && st.rt.irPara(1)], ['botao', '⏮ Gênesis', () => st.rt && st.rt.irPara(2)], ['botao', 'Apocalipse ⏭', () => st.rt && st.rt.irParaVersiculo(BT.indice(65, 0, 0))], ['select', 'Modelo', [['classica', 'Bíblia de estudo'], ['pulpito', 'Bíblia de púlpito'], ['bolso', 'Bíblia de bolso']], o.modelo || 'classica', (v) => { api.limpar(); folhear(api, { modelo: v }); }]]);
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
    return JE;
  }
  function docs() {
    const D = window.ObjDocsDados && window.ObjDocsDados.D; if (!D) return false;
    if (!D.biblia) D.biblia = { r: 'Bíblia com o texto completo (Almeida Recebida, domínio público), paginada em duas colunas: as duas pilhas de folhas mudam de volume a cada folha virada; folheável no 3D e no modo estudo; "Narrar em foco" mostra o versículo nítido e o entorno desfocado enquanto a voz lê.', u: 'Painel: referência (ex.: Levítico 10:10, Lv 10:8-11, João 3:16) → Ir ou 🎙️ Narrar em foco; ◀ ▶; 📑 Sumário. No 3D: E na página direita/esquerda vira; no sumário, E vai para o livro.', m: '66 livros · 1.189 capítulos · 31.102 versículos. Papel-bíblia de ~30 g/m² (~0,045 mm); couro com bordas douradas; fita marcadora. Página de 14,5 × 21,5 cm em duas colunas.', fontes: ['Almeida Recebida — download: https://www.almeidarecebida.org/download-portuguese-bible-almeida-recebida-xml/', 'thiagobodruk/bible (várias versões em JSON): https://github.com/thiagobodruk/bible', 'thiagobodruk/open-bible: https://github.com/thiagobodruk/open-bible', 'seven1m/open-bibles: https://github.com/seven1m/open-bibles'] };
    window.ObjDocsEstudos = window.ObjDocsEstudos || {};
    window.ObjDocsEstudos.biblia = [
      { rotulo: '📖 Folhear em 3D', abrir: () => abrirEstudo({ aba: 'folhear' }) },
      { rotulo: '🎙️ Narração em foco', abrir: () => abrirEstudo({ aba: 'foco' }) },
      { rotulo: '📚 Livros, capítulos, versículos', abrir: () => abrirEstudo({ aba: 'estrutura' }) },
      { rotulo: '📐 Paginação e papel-bíblia', abrir: () => abrirEstudo({ aba: 'paginacao' }) },
      { rotulo: '📜 Do rolo à Bíblia impressa', abrir: () => abrirEstudo({ aba: 'historia' }) },
    ];
    return true;
  }
  if (!docs()) { const t = setInterval(() => { if (docs()) clearInterval(t); }, 600); setTimeout(() => clearInterval(t), 20000); }

  const Biblia320 = window.Biblia320 = { texto: BT, paginar: paginarTudo, retangulos, idxDe, aberturaDe, desenharPagina: desenharPaginaBiblia, narrar: narrarEscritura, iniciarNarracao: narrarEscritura, abrirEstudo, MODELOS, LAY, FRENTE, get RTS() { return RTS(); } };
  window.BibliaTexto320 = BT;
})();
