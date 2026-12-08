/* =====================================================================================================================
 * js/os-simulators/app-office-core/OfficeTextureEngine.js — [253ª] MOTOR DE IMPRESSÃO EM TEXTURA (window.OfficeTextureEngine).
 *
 * Rasteriza num canvas OCULTO (document.createElement('canvas')) o documento do DocWriter, a planilha do SheetCalc ou a placa de sinalização do
 * EditorConteudo, desenhando com a API Canvas 2D (fillText, lineTo, bezierCurveTo, drawImage) — nada de DOM ao vivo na cena. O resultado é um
 * PNG (dataURL) e/ou uma THREE.CanvasTexture (só se window.THREE existir): gerado UMA vez; depois a face do objeto custa o mesmo que qualquer
 * textura (zero CPU por quadro).
 *
 * RESOLUÇÃO DA FOLHA (presets): Rascunho 512 px · Normal 1024 px · Alta 2048 px · Máxima 4096 px = LARGURA do canvas em pixels; a altura sai da
 * proporção da face (largura/altura úteis do objeto, em metros). Se a altura passar de 4096 px, tudo é reduzido na mesma proporção.
 *
 * MODELOS (todos JSON puro, salvos no objeto ou no arquivo do PC):
 *   documento = { tipo:'documento', pagina:{ formato, orientacao, largura, altura (mm), margens:{sup,inf,esq,dir} (mm), fundo:'#fff'|'' },
 *                 estilo:{ fonte, tam (pt), cor }, blocos:[ {t:'p'|'h1'|'h2'|'h3'|'citacao'|'li', alin, recuo, lista:'ul'|'ol', nivel,
 *                 runs:[{texto,b,i,u,s,fonte,tam,cor,fundo}]} | {t:'img', src, largura (mm), alin} | {t:'tabela', larguras:[fr], borda,
 *                 linhas:[[{runs, fundo, alin}]]} | {t:'hr'} ], formas:[{tipo,x,y,w,h (mm),rot,preench,contorno,esp,texto,textoCor,textoTam,src}] }
 *   planilha  = formato do SheetCalc (celulas/estilos/mesclas/larguras…; os valores das fórmulas são calculados por um SheetCalc sem tela)
 *   placa     = { tipo:'placa', fundo, raio, filete:{ativo,cor,esp,margem}, linhas:[{alt, celulas:[{larg|'q', fundo, tipo:'texto'|'seta'|'imagem'|
 *                 'vazio', alinH, alinV, margem, linhas:[{texto,tam (% da altura da célula),cor,negrito,italico,fonte}], seta:{dir,cor,estilo,tam},
 *                 imagem:{src, ajuste:'conter'|'cobrir'}}]}] }
 *   envelope do EditorConteudo = { editor:'conteudo', modo:'documento'|'planilha'|'placa', documento, planilha, placa,
 *                 folha:{ resolucao, formato:'face'|'face-real'|'A4'|…, orientacao, encaixe:'ajustar'|'preencher'|'real' } }
 * ===================================================================================================================== */
(function () {
  'use strict';
  const C = window.OfficeCore;
  if (!C) { console.warn('[Escritório] OfficeCore ausente'); return; }
  const MAX = 4096, LH = 1.25;
  const PRESETS = [
    { id: 'rascunho', px: 512, rotulo: 'Rascunho — 512 px (murais distantes)' },
    { id: 'normal', px: 1024, rotulo: 'Normal — 1024 px' },
    { id: 'alta', px: 2048, rotulo: 'Alta — 2048 px (leitura de perto)' },
    { id: 'maxima', px: 4096, rotulo: 'Máxima — 4096 px (texto miúdo nítido)' },
  ];
  /** Estilo padrão de cada tipo de bloco (pt). */
  const BLOCO = {
    p: { tam: null, antes: 0, depois: 6 },
    h1: { tam: 24, b: true, antes: 12, depois: 6 },
    h2: { tam: 18, b: true, antes: 10, depois: 5 },
    h3: { tam: 14, b: true, antes: 8, depois: 4 },
    citacao: { tam: null, i: true, antes: 4, depois: 6, recuo: 1 },
    li: { tam: null, antes: 0, depois: 2 },
  };
  const RECUO_MM = 12.5, LISTA_MM = 7;

  function fonteCss(st, px) { return (st.i ? 'italic ' : '') + (st.b ? 'bold ' : '') + Math.max(0.5, px).toFixed(2) + 'px ' + C.pilhaFonte(st.fonte); }
  function semVazios(o) { const r = {}; Object.keys(o || {}).forEach((k) => { if (o[k] !== undefined && o[k] !== null && o[k] !== '') r[k] = o[k]; }); return r; }

  // ─────────────────────────── layout de texto corrido ───────────────────────────
  /**
   * Quebra runs (trechos com estilo) em linhas de no máximo `larg` px. k = px por mm. base = estilo herdado.
   * Linha = { itens:[{t,tipo,st,px,font,w}], w, maxPx, h, nEsp, forcada }.
   */
  function layoutLinhas(g, runs, larg, k, base) {
    const toks = [], baseTam = (base && base.tam) || 12;
    const lista = runs && runs.length ? runs : [{ texto: '' }];
    lista.forEach((r) => {
      const st = Object.assign({}, base, semVazios(r)); delete st.texto;
      const px = (st.tam || baseTam) * C.PT_MM * k, font = fonteCss(st, px);
      const tx = String(r.texto == null ? '' : r.texto);
      if (!tx) { toks.push({ t: '', tipo: 'vazio', st, px, font, w: 0 }); return; }
      tx.split(/(\n|[ \t ]+)/).forEach((t) => { if (t) toks.push({ t, tipo: t === '\n' ? 'nl' : /^[ \t ]+$/.test(t) ? 'esp' : 'pal', st, px, font, w: 0 }); });
    });
    let fAtual = null;
    toks.forEach((tk) => { if (tk.tipo === 'nl' || tk.tipo === 'vazio') return; if (fAtual !== tk.font) { g.font = tk.font; fAtual = tk.font; } tk.w = tk.tipo === 'esp' ? g.measureText(' ').width * tk.t.replace(/\t/g, '    ').length : g.measureText(tk.t).width; });
    const linhas = []; let cur = { itens: [], w: 0, maxPx: 0 };
    const fechar = (forcada) => {
      while (cur.itens.length && cur.itens[cur.itens.length - 1].tipo === 'esp') cur.w -= cur.itens.pop().w;
      cur.forcada = forcada; linhas.push(cur); cur = { itens: [], w: 0, maxPx: 0 };
    };
    toks.forEach((tk) => {
      if (tk.tipo === 'vazio') { cur.maxPx = Math.max(cur.maxPx, tk.px); return; }
      if (tk.tipo === 'nl') { cur.maxPx = Math.max(cur.maxPx, tk.px); fechar(true); cur.maxPx = tk.px; return; }
      if (tk.tipo === 'esp') { if (!cur.itens.length) return; cur.itens.push(tk); cur.w += tk.w; return; }
      if (cur.w + tk.w > larg + 0.01 && cur.itens.some((x) => x.tipo === 'pal')) fechar(false);
      if (tk.w > larg && larg > 0) {   /* palavra maior que a linha: quebra por letra */
        g.font = tk.font; fAtual = tk.font; let pedaco = '';
        for (const ch of tk.t) {
          const w2 = g.measureText(pedaco + ch).width;
          if (w2 > larg && pedaco) { cur.itens.push(Object.assign({}, tk, { t: pedaco, w: g.measureText(pedaco).width })); cur.w += g.measureText(pedaco).width; cur.maxPx = Math.max(cur.maxPx, tk.px); fechar(false); pedaco = ch; } else pedaco += ch;
        }
        if (pedaco) { const w3 = g.measureText(pedaco).width; cur.itens.push(Object.assign({}, tk, { t: pedaco, w: w3 })); cur.w += w3; cur.maxPx = Math.max(cur.maxPx, tk.px); }
        return;
      }
      cur.itens.push(tk); cur.w += tk.w; cur.maxPx = Math.max(cur.maxPx, tk.px);
    });
    fechar(true);
    const pxBase = baseTam * C.PT_MM * k;
    linhas.forEach((l) => { if (!l.maxPx) l.maxPx = pxBase; l.h = l.maxPx * LH; l.nEsp = l.itens.filter((x) => x.tipo === 'esp').length; });
    return linhas;
  }
  /** Desenha uma linha de layoutLinhas em (x, y = topo da linha) numa caixa de largura `larg`. */
  function desenharLinha(g, lin, x, y, larg, alin) {
    let xx = x, extra = 0;
    if (alin === 'center') xx = x + (larg - lin.w) / 2; else if (alin === 'right') xx = x + larg - lin.w;
    else if (alin === 'justify' && !lin.forcada && lin.nEsp > 0) extra = Math.max(0, (larg - lin.w) / lin.nEsp);
    const base = y + lin.maxPx * 0.97;
    g.textBaseline = 'alphabetic'; g.textAlign = 'left';
    lin.itens.forEach((it) => {
      const w = it.w + (it.tipo === 'esp' ? extra : 0), st = it.st;
      if (st.fundo) { g.fillStyle = st.fundo; g.fillRect(xx, y, w + 0.5, lin.h); }
      const cor = st.cor || '#000000';
      if (it.tipo === 'pal') { g.font = it.font; g.fillStyle = cor; g.fillText(it.t, xx, base); }
      if (st.u) { g.fillStyle = cor; g.fillRect(xx, base + it.px * 0.11, w, Math.max(1, it.px * 0.065)); }
      if (st.s) { g.fillStyle = cor; g.fillRect(xx, base - it.px * 0.3, w, Math.max(1, it.px * 0.065)); }
      xx += w;
    });
  }

  // ─────────────────────────── formas ───────────────────────────
  function desenharForma(g, f, k, ox, oy, imgs) {
    const fw = Math.max(0.01, C.num(f.w, 10)), fh = Math.max(0.01, C.num(f.h, 10)), w = fw * k, h = fh * k;
    g.save(); g.translate(ox + (C.num(f.x, 0) + fw / 2) * k, oy + (C.num(f.y, 0) + fh / 2) * k); g.rotate(C.num(f.rot, 0) * Math.PI / 180);
    if (f.tipo === 'imagem') {
      const im = imgs && imgs.get(f.src);
      if (im) g.drawImage(im, -w / 2, -h / 2, w, h); else { g.fillStyle = '#e5e7eb'; g.fillRect(-w / 2, -h / 2, w, h); }
      if (f.contorno) { g.strokeStyle = f.contorno; g.lineWidth = Math.max(1, C.num(f.esp, 0.5) * k); g.strokeRect(-w / 2, -h / 2, w, h); }
    } else if (f.tipo !== 'texto' || f.preench || f.contorno) {
      C.tracarCanvas(g, C.caminhoForma(f.tipo === 'texto' ? 'retangulo' : f.tipo, fw, fh, f), k, -w / 2, -h / 2);
      if (f.preench && !C.ehTraco(f.tipo)) { g.fillStyle = f.preench; g.fill(); }
      if (f.contorno) { g.strokeStyle = f.contorno; g.lineWidth = Math.max(1, C.num(f.esp, 0.5) * k); g.lineJoin = 'round'; g.lineCap = 'round'; g.stroke(); }
    }
    if (f.texto) {
      const px = C.num(f.textoTam, 14) * C.PT_MM * k, pad = Math.min(w, h) * 0.06 + 1;
      g.font = (f.textoItalico ? 'italic ' : '') + (f.textoNegrito ? 'bold ' : '') + px.toFixed(2) + 'px ' + C.pilhaFonte(f.textoFonte);
      const ls = C.quebrarTexto(g, f.texto, Math.max(4, w - 2 * pad)), lh = px * LH, al = f.textoAlin || 'center';
      g.fillStyle = f.textoCor || '#111111'; g.textBaseline = 'middle'; g.textAlign = al === 'left' ? 'left' : al === 'right' ? 'right' : 'center';
      const x = al === 'left' ? -w / 2 + pad : al === 'right' ? w / 2 - pad : 0;
      ls.forEach((l, i) => g.fillText(l, x, -ls.length * lh / 2 + lh * (i + 0.5)));
    }
    g.restore();
  }

  // ─────────────────────────── documento ───────────────────────────
  /**
   * [253ª] Grade lógica de uma tabela do documento: as linhas trazem só as células "de verdade" (as cobertas por uma mescla não aparecem,
   * como no HTML); cs/rs = quantas colunas/linhas a célula ocupa. Devolve { nr, nc, cels:[{ r, c, rs, cs, cel }] }.
   */
  function gradeTabela(b) {
    const linhas = (b && b.linhas) || [], ocup = [], cels = []; let nc = 0;
    const oc = (r, c) => !!(ocup[r] && ocup[r][c]);
    linhas.forEach((lin, r) => {
      let c = 0;
      (lin || []).forEach((cel) => {
        if (!cel) return; while (oc(r, c)) c++;
        const cs = Math.max(1, Math.round(C.num(cel.cs, 1))), rs = Math.max(1, Math.min(linhas.length - r, Math.round(C.num(cel.rs, 1))));
        for (let i = 0; i < rs; i++) { ocup[r + i] = ocup[r + i] || []; for (let j = 0; j < cs; j++) ocup[r + i][c + j] = true; }
        cels.push({ r, c, rs, cs, cel }); c += cs; nc = Math.max(nc, c);
      });
    });
    ocup.forEach((l) => { if (l) nc = Math.max(nc, l.length); });
    return { nr: linhas.length, nc: Math.max(1, nc), cels };
  }
  const margensDe = (pg) => { const m = (pg && pg.margens) || {}; return { sup: C.num(m.sup, 20), inf: C.num(m.inf, 20), esq: C.num(m.esq, 20), dir: C.num(m.dir, 20) }; };
  function srcsDocumento(doc) {
    const s = []; (doc.blocos || []).forEach((b) => { if (b.t === 'img' && b.src) s.push(b.src); }); (doc.formas || []).forEach((f) => { if (f.tipo === 'imagem' && f.src) s.push(f.src); }); return s;
  }
  /**
   * Layout paginado do documento na escala k (px/mm). Devolve { paginas: [[op]], W, H }. Cada op é desenhada por desenharOps.
   * A página continua até a margem de baixo; o que não cabe vai para a página seguinte (linha a linha; imagem/linha de tabela inteira).
   */
  function layoutDocumento(g, doc, k, imgs) {
    const pg = doc.pagina || {}, W = C.num(pg.largura, 210) * k, H = C.num(pg.altura, 297) * k, m = margensDe(pg);
    const x0 = m.esq * k, cw = Math.max(5, W - (m.esq + m.dir) * k), yMax = H - m.inf * k, yIni = m.sup * k;
    const est = Object.assign({ fonte: 'Arial', tam: 12, cor: '#000000' }, semVazios(doc.estilo));
    const paginas = [[]]; let y = yIni;
    const nova = () => { paginas.push([]); y = yIni; };
    const cabe = (h) => y + h <= yMax + 0.5 || y <= yIni + 0.5;
    const push = (op) => paginas[paginas.length - 1].push(op);
    const pt = (v) => v * C.PT_MM * k;
    const cont = [];   /* contadores das listas numeradas por nível */
    (doc.blocos || []).forEach((b) => {
      if (b.t !== 'li') cont.length = 0;
      if (b.t === 'hr') { const h = pt(12); if (!cabe(h)) nova(); push({ tipo: 'hr', x: x0, y: y + h / 2, w: cw }); y += h; return; }
      if (b.t === 'img') {
        const im = imgs.get(b.src); const nat = im ? (im.naturalHeight || im.height) / Math.max(1, im.naturalWidth || im.width) : 0.6;
        let w = Math.min(cw, C.num(b.largura, 80) * k), h = w * nat; if (h > yMax - yIni) { h = yMax - yIni; w = h / nat; }
        if (!cabe(h)) nova(); const xi = b.alin === 'center' ? x0 + (cw - w) / 2 : b.alin === 'right' ? x0 + cw - w : x0;
        push({ tipo: 'img', src: b.src, x: xi, y, w, h }); y += h + pt(6); return;
      }
      if (b.t === 'quebra') { if (y > yIni + 0.5) nova(); return; }
      if (b.t === 'tabela') {
        /* [253ª] tabela com células mescladas (cs = colspan, rs = rowspan): grade de ocupação como no HTML; linhas ligadas por um
           rowspan ficam juntas na mesma página */
        const G = gradeTabela(b); if (!G.cels.length) return;
        let fr = (b.larguras || []).slice(0, G.nc).map((v) => C.num(v, 1)); while (fr.length < G.nc) fr.push(1);
        const sfr = fr.reduce((s, v) => s + v, 0) || 1, xs = [x0]; fr.forEach((v) => xs.push(xs[xs.length - 1] + v / sfr * cw));
        const pad = 1.5 * k, borda = b.borda || '#000000', espB = Math.max(1, C.num(b.espBorda, 0.25) * k), semBorda = b.borda === 'nenhuma';
        G.cels.forEach((q) => { q.w = xs[q.c + q.cs] - xs[q.c]; q.ls = layoutLinhas(g, q.cel.runs, Math.max(4, q.w - 2 * pad), k, est); q.hc = q.ls.reduce((s, l) => s + l.h, 0) + 2 * pad; });
        const rh = new Array(G.nr).fill(pt(est.tam) * LH + 2 * pad);
        G.cels.forEach((q) => { if (q.rs === 1) rh[q.r] = Math.max(rh[q.r], q.hc); });
        G.cels.forEach((q) => { if (q.rs > 1) { let s = 0; for (let i = 0; i < q.rs; i++) s += rh[q.r + i]; if (q.hc > s) rh[q.r + q.rs - 1] += q.hc - s; } });
        const fim = rh.map((_, i) => i); G.cels.forEach((q) => { fim[q.r] = Math.max(fim[q.r], q.r + q.rs - 1); });
        let r = 0;
        while (r < G.nr) {
          let e = fim[r]; for (let q = r; q <= e; q++) e = Math.max(e, fim[q]);
          let hB = 0; for (let q = r; q <= e; q++) hB += rh[q]; if (!cabe(hB)) nova();
          const ys = {}; let yy = y; for (let q = r; q <= e; q++) { ys[q] = yy; yy += rh[q]; }
          G.cels.forEach((q) => { if (q.r < r || q.r > e) return; let h = 0; for (let i = 0; i < q.rs; i++) h += rh[q.r + i]; push({ tipo: 'celula', x: xs[q.c], y: ys[q.r], w: q.w, h, pad, ls: q.ls, fundo: q.cel.fundo, alin: q.cel.alin, valin: q.cel.valin, borda: semBorda ? '' : borda, esp: espB }); });
          y = yy; r = e + 1;
        }
        y += pt(6); return;
      }
      /* parágrafos, títulos, citações e itens de lista */
      const def = BLOCO[b.t] || BLOCO.p, base = Object.assign({}, est); if (def.tam) base.tam = def.tam; if (def.b) base.b = true; if (def.i) base.i = true;
      let recuo = (C.num(b.recuo, 0) + (def.recuo || 0)) * RECUO_MM * k, marca = null;
      if (b.t === 'li') {
        const nv = C.clamp(Math.round(C.num(b.nivel, 0)), 0, 8); cont.length = Math.min(cont.length, nv + 1); while (cont.length < nv + 1) cont.push(0);
        if (b.lista === 'ol') { cont[nv]++; marca = cont[nv] + '.'; } else { cont[nv] = 0; marca = ['•', '◦', '▪'][nv % 3]; }
        recuo += (nv + 1) * LISTA_MM * k;
      }
      if (y > yIni + 0.5) y += pt(def.antes);
      const ls = layoutLinhas(g, b.runs, Math.max(4, cw - recuo), k, base);
      ls.forEach((l, i) => {
        if (!cabe(l.h)) nova();
        if (i === 0 && marca) { const st0 = Object.assign({}, base, semVazios((b.runs || [])[0])); push({ tipo: 'marca', t: marca, x: x0 + recuo - LISTA_MM * 0.8 * k, y, px: l.maxPx, font: fonteCss(Object.assign({}, st0, { u: false }), l.maxPx), cor: st0.cor || est.cor }); }
        push({ tipo: 'linha', l, x: x0 + recuo, y, w: cw - recuo, alin: b.alin || 'left' }); y += l.h;
      });
      y += pt(def.depois);
    });
    /* formas: posição em mm a partir do topo da 1ª página (o editor mostra as páginas uma embaixo da outra) */
    (doc.formas || []).forEach((f) => {
      if (f.ancora && f.ancora !== 'pagina') return;   /* [254ª] sem DOM, só as formas fixas na folha (âncoras precisam do paginador do DocWriter) */
      const n = f.ancora ? Math.max(0, Math.round(C.num(f.pg, 0))) : Math.max(0, Math.floor(C.num(f.y, 0) / C.num(pg.altura, 297)));
      while (paginas.length <= n) paginas.push([]); paginas[n].push({ tipo: 'forma', f, dy: f.ancora ? 0 : -n * C.num(pg.altura, 297) });
    });
    return { paginas, W, H };
  }
  function desenharOps(g, ops, k, ox, oy, imgs) {
    ops.forEach((op) => {
      if (op.tipo === 'linha') desenharLinha(g, op.l, ox + op.x, oy + op.y, op.w, op.alin);
      else if (op.tipo === 'marca') { g.font = op.font; g.fillStyle = op.cor || '#000'; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.fillText(op.t, ox + op.x, oy + op.y + op.px * 0.97); }
      else if (op.tipo === 'hr') { g.fillStyle = '#9aa1ab'; g.fillRect(ox + op.x, oy + op.y, op.w, Math.max(1, 0.3 * k)); }
      else if (op.tipo === 'img') { const im = imgs.get(op.src); if (im) g.drawImage(im, ox + op.x, oy + op.y, op.w, op.h); else { g.fillStyle = '#e5e7eb'; g.fillRect(ox + op.x, oy + op.y, op.w, op.h); } }
      else if (op.tipo === 'celula') {
        const x = ox + op.x, y = oy + op.y;
        if (op.fundo) { g.fillStyle = op.fundo; g.fillRect(x, y, op.w, op.h); }
        const hT = op.ls.reduce((s, l) => s + l.h, 0);
        let yy = op.valin === 'middle' ? y + (op.h - hT) / 2 : op.valin === 'bottom' ? y + op.h - op.pad - hT : y + op.pad;
        op.ls.forEach((l) => { desenharLinha(g, l, x + op.pad, yy, op.w - 2 * op.pad, op.alin || 'left'); yy += l.h; });
        if (op.borda) { g.strokeStyle = op.borda; g.lineWidth = op.esp; g.strokeRect(x, y, op.w, op.h); }
      } else if (op.tipo === 'forma') desenharForma(g, Object.assign({}, op.f, { y: C.num(op.f.y, 0) + op.dy }), k, ox, oy, imgs);
    });
  }
  /** Desenha a página n do documento em (ox, oy) com k px/mm (fundo, conteúdo, recorte na folha). Devolve o nº total de páginas. */
  async function desenharDocumento(g, doc, k, ox, oy, n) {
    /* [254ª] com o DocWriter carregado, a página é desenhada a partir do DOM paginado (a mesma paginação do editor) */
    if (window.DocWriter && window.DocWriter.rasterizar && typeof document !== 'undefined' && document.body) return window.DocWriter.rasterizar(doc, n || 0, g, k, ox, oy);
    const imgs = await C.carregarImagens(srcsDocumento(doc));
    const L = layoutDocumento(g, doc, k, imgs), pg = doc.pagina || {};
    g.save(); g.beginPath(); g.rect(ox, oy, L.W, L.H); g.clip();
    if (pg.fundo) { g.fillStyle = pg.fundo; g.fillRect(ox, oy, L.W, L.H); }
    desenharOps(g, L.paginas[C.clamp(n || 0, 0, L.paginas.length - 1)] || [], k, ox, oy, imgs);
    g.restore();
    return L.paginas.length;
  }

  // ─────────────────────────── planilha ───────────────────────────
  const MM_PX = 25.4 / 96;
  function calcDe(planilha) {
    if (planilha && typeof planilha.exibicao === 'function') return planilha;
    if (!window.SheetCalc) return null;
    return new window.SheetCalc({ planilha });
  }
  /** Desenha a planilha (área usada ou área de impressão) na folha. opc.ajuste: 'largura' (amplia/reduz para caber) | 'nenhum' (100 %). */
  function desenharPlanilha(g, planilha, k, ox, oy) {
    const sc = calcDe(planilha); const pg = (planilha && planilha.pagina) || (sc && sc.pagina) || { largura: 297, altura: 210 };
    const W = C.num(pg.largura, 297) * k, H = C.num(pg.altura, 210) * k, m = margensDe(pg);
    g.save(); g.beginPath(); g.rect(ox, oy, W, H); g.clip();
    if (pg.fundo) { g.fillStyle = pg.fundo; g.fillRect(ox, oy, W, H); }
    if (!sc) { g.restore(); return; }
    const imp = sc.impressao || {}, area = sc.areaImpressao(); if (!area) { g.restore(); return; }
    const cols = [], rows = []; for (let c = area.c0; c <= area.c1; c++) cols.push(sc.larguraColuna(c)); for (let r = area.r0; r <= area.r1; r++) rows.push(sc.alturaLinha(r));
    const totW = cols.reduce((s, v) => s + v, 0) * MM_PX, totH = rows.reduce((s, v) => s + v, 0) * MM_PX;
    const cw = C.num(pg.largura, 297) - m.esq - m.dir, ch = C.num(pg.altura, 210) - m.sup - m.inf;
    const s = imp.ajuste === 'nenhum' ? 1 : Math.max(0.05, Math.min(cw / Math.max(1, totW), ch / Math.max(1, totH)));
    const q = MM_PX * k * s;   /* px do canvas por px da grade a 100 % */
    let x0 = ox + m.esq * k, y0 = oy + m.sup * k;
    if (imp.centralizar !== false && imp.ajuste !== 'nenhum') { x0 += Math.max(0, (cw - totW * s) * k / 2); }
    const xs = [x0], ys = [y0]; cols.forEach((w) => xs.push(xs[xs.length - 1] + w * q)); rows.forEach((h) => ys.push(ys[ys.length - 1] + h * q));
    const grade = imp.grade !== false, linhaFina = Math.max(1, 0.18 * k * s);
    const celRect = (r, c) => { const mg = sc.mesclaEm(r, c); const rs = mg ? mg.rs : 1, cs = mg ? mg.cs : 1; const ci = c - area.c0, ri = r - area.r0; return { x: xs[ci], y: ys[ri], w: xs[Math.min(cols.length, ci + cs)] - xs[ci], h: ys[Math.min(rows.length, ri + rs)] - ys[ri] }; };
    /* 1) fundos e grade */
    for (let r = area.r0; r <= area.r1; r++) for (let c = area.c0; c <= area.c1; c++) {
      if (sc.coberta(r, c)) continue; const R = celRect(r, c), st = sc.estiloDe(r, c);
      if (st.fundo) { g.fillStyle = st.fundo; g.fillRect(R.x, R.y, R.w, R.h); }
      if (grade) { g.strokeStyle = '#c8ced8'; g.lineWidth = linhaFina; g.strokeRect(R.x, R.y, R.w, R.h); }
    }
    /* 2) textos (recortados na célula; quebra automática se a célula pedir) */
    for (let r = area.r0; r <= area.r1; r++) for (let c = area.c0; c <= area.c1; c++) {
      if (sc.coberta(r, c)) continue; const ex = sc.exibicao(r, c); if (!ex.texto) continue; const R = celRect(r, c), st = ex.estilo;
      const px = C.num(st.tam, 10) * C.PT_MM * k * s, pad = 3 * q; g.font = fonteCss(st, px); g.fillStyle = ex.erro ? '#b91c1c' : (st.cor || '#111111');
      g.save(); g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip();
      const ls = st.quebra ? C.quebrarTexto(g, ex.texto, Math.max(4, R.w - 2 * pad)) : [ex.texto], lh = px * 1.2;
      const al = ex.alin; g.textAlign = al === 'center' ? 'center' : al === 'right' ? 'right' : 'left'; g.textBaseline = 'middle';
      const xx = al === 'center' ? R.x + R.w / 2 : al === 'right' ? R.x + R.w - pad : R.x + pad;
      const va = st.valin || 'middle', hT = ls.length * lh, yT = va === 'top' ? R.y + pad : va === 'bottom' ? R.y + R.h - pad - hT : R.y + (R.h - hT) / 2;
      ls.forEach((l, i) => { const yy = yT + lh * (i + 0.5); g.fillText(l, xx, yy); if (st.u || st.s) { const w = g.measureText(l).width, xl = al === 'center' ? xx - w / 2 : al === 'right' ? xx - w : xx; g.fillRect(xl, st.u ? yy + px * 0.42 : yy, w, Math.max(1, px * 0.06)); } });
      g.restore();
    }
    /* 3) bordas definidas pelo usuário */
    for (let r = area.r0; r <= area.r1; r++) for (let c = area.c0; c <= area.c1; c++) {
      if (sc.coberta(r, c)) continue; const st = sc.estiloDe(r, c), bd = st.bordas; if (!bd) continue; const R = celRect(r, c);
      g.strokeStyle = st.corBorda || '#111111'; g.lineWidth = Math.max(1, 0.35 * k * s * (st.espBorda || 1)); g.lineCap = 'square';
      /* [280ª] tipo da linha: tracejada, pontilhada ou dupla (duas linhas finas afastadas) */
      const lw = g.lineWidth; g.setLineDash(st.tipoBorda === 'tracejada' ? [lw * 4, lw * 2.5] : st.tipoBorda === 'pontilhada' ? [lw, lw * 1.6] : []);
      const linhas = (dd) => { g.beginPath(); if (bd.t) { g.moveTo(R.x, R.y + dd); g.lineTo(R.x + R.w, R.y + dd); } if (bd.b) { g.moveTo(R.x, R.y + R.h - dd); g.lineTo(R.x + R.w, R.y + R.h - dd); }
        if (bd.l) { g.moveTo(R.x + dd, R.y); g.lineTo(R.x + dd, R.y + R.h); } if (bd.r) { g.moveTo(R.x + R.w - dd, R.y); g.lineTo(R.x + R.w - dd, R.y + R.h); } g.stroke(); };
      if (st.tipoBorda === 'dupla') { const l0 = lw; g.lineWidth = Math.max(1, l0 / 3); linhas(-l0 / 3); linhas(l0 / 3); g.lineWidth = l0; } else linhas(0);
      g.setLineDash([]);
    }
    /* 4) formas soltas por cima da planilha (mm na folha) */
    g.restore();
    return { area, escala: s };
  }

  // ─────────────────────────── placa de sinalização ───────────────────────────
  /* [253ª] A placa é uma grade de LINHAS (alturas proporcionais) com CÉLULAS (larguras proporcionais ou 'q' = quadrada). Uma célula pode ser
     texto (várias linhas com tamanho em % da altura da célula, cor, negrito, itálico, fonte), seta (8 direções, traço de placa ou bloco),
     imagem (conter/cobrir/esticar), vazia ou GRADE: uma sub-placa dentro da célula (c.sub = { linhas, ... }) — é assim que se faz a divisão
     de células da faixa azul do quadro (salas da planta, "você está aqui"). Cada célula pode ter borda (cor + espessura em ‰ da largura da
     placa). Formas livres por cima (pl.formas) usam unidades em que a placa tem 1000 de largura. */
  const DIR_ANG = { dir: 0, 'dir-baixo': 45, baixo: 90, 'esq-baixo': 135, esq: 180, 'esq-cima': 225, cima: 270, 'dir-cima': 315 };
  function srcsPlaca(pl, s) {
    s = s || []; if (!pl) return s;
    (pl.linhas || []).forEach((l) => (l.celulas || []).forEach((c) => { if (!c) return; if (c.tipo === 'imagem' && c.imagem && c.imagem.src) s.push(c.imagem.src); if (c.tipo === 'grade' && c.sub) srcsPlaca(c.sub, s); }));
    if (pl.fundoImagem) s.push(pl.fundoImagem); (pl.formas || []).forEach((f) => { if (f.tipo === 'imagem' && f.src) s.push(f.src); });
    return s;
  }
  /** Retângulos das células (px) de UM nível — a mesma conta serve para desenhar e para clicar na prévia. */
  function layoutPlaca(pl, x, y, w, h) {
    const fl = (pl && pl.filete) || {}, mg = fl.ativo ? Math.min(w, h) * C.num(fl.margem, 7) / 100 : 0, pd = Math.min(w, h) * C.num(pl && pl.preenchimento, 0) / 100;
    const ax = x + mg + pd, ay = y + mg + pd, aw = Math.max(1, w - 2 * (mg + pd)), ah = Math.max(1, h - 2 * (mg + pd));
    const linhas = (pl && pl.linhas) || [], somaA = linhas.reduce((s, l) => s + Math.max(0.01, C.num(l.alt, 1)), 0) || 1, out = [];
    let yy = ay;
    linhas.forEach((l, li) => {
      const lh = ah * Math.max(0.01, C.num(l.alt, 1)) / somaA, cels = l.celulas || [];
      const fixo = cels.reduce((s, c) => s + (c && c.larg === 'q' ? Math.min(lh, aw) : 0), 0), somaL = cels.reduce((s, c) => s + (!c || c.larg === 'q' ? 0 : Math.max(0.01, C.num(c.larg, 1))), 0) || 1;
      const livre = Math.max(0, aw - fixo); let xx = ax;
      cels.forEach((c, ci) => { c = c || {}; const cw = c.larg === 'q' ? Math.min(lh, aw) : livre * Math.max(0.01, C.num(c.larg, 1)) / somaL; out.push({ li, ci, x: xx, y: yy, w: cw, h: lh, c, caminho: li + '.' + ci }); xx += cw; });
      yy += lh;
    });
    return { celulas: out, area: { x: ax, y: ay, w: aw, h: ah }, mg };
  }
  /** Todas as células de todos os níveis (grades dentro de células), com caminho "l.c/l.c" e profundidade. */
  function layoutPlacaProfundo(pl, x, y, w, h, pre, prof, out) {
    out = out || []; prof = prof || 0;
    layoutPlaca(pl, x, y, w, h).celulas.forEach((R) => {
      const cam = (pre ? pre + '/' : '') + R.caminho; out.push(Object.assign({}, R, { caminho: cam, prof }));
      if (R.c.tipo === 'grade' && R.c.sub) layoutPlacaProfundo(R.c.sub, R.x, R.y, R.w, R.h, cam, prof + 1, out);
    });
    return out;
  }
  /** Célula (objeto do modelo) pelo caminho "l.c/l.c". */
  function celulaPorCaminho(pl, caminho) {
    let p = pl, c = null;
    String(caminho || '').split('/').filter(Boolean).forEach((s) => { const [li, ci] = s.split('.').map(Number); const l = p && p.linhas && p.linhas[li]; c = l && l.celulas ? l.celulas[ci] : null; p = c && c.sub; });
    return c || null;
  }
  function desenharCelulaPlaca(g, R, pl, imgs, ctx) {
    const c = R.c || {};
    g.save(); g.beginPath(); g.rect(R.x, R.y, R.w, R.h); g.clip();
    if (c.fundo) { g.fillStyle = c.fundo; g.fillRect(R.x - 0.5, R.y - 0.5, R.w + 1, R.h + 1); }
    if (c.tipo === 'imagem' && c.imagem && c.imagem.src) {
      const im = imgs.get(c.imagem.src);
      if (im) { const iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, cobrir = c.imagem.ajuste === 'cobrir', esticar = c.imagem.ajuste === 'esticar'; const pad = cobrir || esticar ? 0 : Math.min(R.w, R.h) * C.num(c.margem, 4) / 100; const k = cobrir ? Math.max(R.w / iw, R.h / ih) : Math.min((R.w - 2 * pad) / iw, (R.h - 2 * pad) / ih); const dw = esticar ? R.w : iw * k, dh = esticar ? R.h : ih * k; g.drawImage(im, R.x + (R.w - dw) / 2, R.y + (R.h - dh) / 2, dw, dh); }
      else { g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(R.x, R.y, R.w, R.h); }
    } else if (c.tipo === 'seta') {
      const s = c.seta || {}, tam = Math.min(R.w, R.h) * C.num(s.tam, 78) / 100, est = s.estilo === 'bloco' ? 'seta' : 'setaLinha';
      const f = { tipo: est, x: -tam / 2, y: -tam * (est === 'seta' ? 0.32 : 0.5), w: tam, h: est === 'seta' ? tam * 0.64 : tam, rot: 0, preench: s.cor || '#ffffff', contorno: est === 'setaLinha' ? (s.cor || '#ffffff') : '', esp: tam * C.num(s.esp, 12) / 100 };
      const ox = R.w * C.num(s.dx, 0) / 100, oy = R.h * C.num(s.dy, 0) / 100;
      g.save(); g.translate(R.x + R.w / 2 + ox, R.y + R.h / 2 + oy); g.rotate((DIR_ANG[s.dir] == null ? 180 : DIR_ANG[s.dir]) * Math.PI / 180);
      desenharForma(g, f, 1, 0, 0, null); g.restore();
    } else if (c.tipo === 'grade' && c.sub) {
      desenharPlacaSync(g, c.sub, R.x, R.y, R.w, R.h, imgs, Object.assign({}, ctx, { pre: R.caminho, aninhada: true }));
    }
    if ((c.tipo === 'texto' || !c.tipo || c.tipo === 'seta') && c.linhas && c.linhas.length && (c.tipo !== 'seta' || c.textoComSeta)) {
      const ls = (c.linhas || []).filter((l) => l && l.texto != null), padH = R.h * C.num(c.margem, 8) / 100 + R.w * 0.01;
      const larg = Math.max(4, R.w - 2 * padH), esp = C.num(c.entrelinha, 1.22), altUtil = Math.max(4, R.h - 1.2 * padH);
      /* [254ª] ajuste de cada linha de texto: 'quebrar' (padrão — quebra por palavra; palavra maior que a célula quebra por letra), 'reduzir'
         (uma linha, diminui para caber na largura) ou 'linha' (uma linha só, sem reduzir). Se mesmo quebrando não couber na ALTURA da célula,
         aí sim as linhas que quebram/reduzem diminuem juntas até caber. Campo antigo encolher:false = 'linha'. */
      const modo = (l) => l.ajuste || c.ajuste || (c.encolher === false ? 'linha' : 'quebrar');
      const fonte = (l, px) => (l.italico ? 'italic ' : '') + (l.negrito ? 'bold ' : '') + px.toFixed(2) + 'px ' + C.pilhaFonte(l.fonte || c.fonte || pl.fonte || ctx.fonte);
      const montar = (f) => ls.map((l) => {
        const m = modo(l), t = String(l.texto); let px = R.h * C.num(l.tam, 25) / 100 * (m === 'linha' ? 1 : f); g.font = fonte(l, px);
        let partes = [t];
        if (m === 'quebrar') partes = C.quebrarTexto(g, t, larg);
        else if (m === 'reduzir') { const wt = g.measureText(t).width; if (wt > larg) px *= larg / wt; }
        return { l, px, font: fonte(l, px), partes };
      });
      const altura = (P) => P.reduce((s2, p) => s2 + p.px * esp * p.partes.length, 0);
      let prep = montar(1), fator = 1;
      for (let i = 0; i < 14 && altura(prep) > altUtil + 0.5; i++) { fator *= Math.max(0.5, Math.min(0.97, altUtil / altura(prep))); prep = montar(fator); }
      const hT = altura(prep), va = c.alinV || 'middle';
      let yy = va === 'top' ? R.y + padH * 0.6 : va === 'bottom' ? R.y + R.h - hT - padH * 0.6 : R.y + (R.h - hT) / 2;
      const al = c.alinH || 'left'; g.textAlign = al === 'center' ? 'center' : al === 'right' ? 'right' : 'left'; g.textBaseline = 'middle';
      const xx = al === 'center' ? R.x + R.w / 2 : al === 'right' ? R.x + R.w - padH : R.x + padH;
      prep.forEach((p) => {
        g.font = p.font; g.fillStyle = p.l.cor || c.cor || '#ffffff';
        /* [351ª] limitação da 350ª "negrito/itálico/cor só por LINHA": trechos com formato próprio dentro da linha (l.trechos) */
        if (Array.isArray(p.l.trechos) && p.l.trechos.length && p.l.trechos.map((r) => r.t).join('') === String(p.l.texto)) {   /* (texto mudado pelo painel: os trechos não valem mais) */
          const T = String(p.l.texto), fmt = []; let k0 = 0; p.l.trechos.forEach((r) => { const t = String(r.t || ''); for (let q = 0; q < t.length; q++) fmt[k0 + q] = r; k0 += t.length; });
          const fonteDe = (r) => fonte({ italico: r.i != null ? r.i : p.l.italico, negrito: r.n != null ? r.n : p.l.negrito, fonte: p.l.fonte }, p.px);
          let pos = 0;
          p.partes.forEach((tx) => {
            const yl = yy + p.px * esp / 2; let ini = T.indexOf(tx, pos); if (ini < 0) ini = pos; pos = ini + tx.length;
            const seg = []; for (let q = 0; q < tx.length; q++) { const r = fmt[ini + q] || {}; const ult = seg[seg.length - 1]; if (ult && ult.r === r) ult.t += tx[q]; else seg.push({ r, t: tx[q] }); }
            let wt = 0; seg.forEach((sg) => { g.font = fonteDe(sg.r); sg.w = g.measureText(sg.t).width; wt += sg.w; });
            let x = al === 'center' ? xx - wt / 2 : al === 'right' ? xx - wt : xx; const aa = g.textAlign; g.textAlign = 'left';
            seg.forEach((sg) => { g.font = fonteDe(sg.r); g.fillStyle = sg.r.cor || p.l.cor || c.cor || '#ffffff'; g.fillText(sg.t, x, yl); if ((sg.r.s != null ? sg.r.s : p.l.sublinhado) && sg.t) g.fillRect(x, yl + p.px * 0.42, sg.w, Math.max(1, p.px * 0.07)); x += sg.w; });
            g.textAlign = aa; yy += p.px * esp;
          });
          return;
        }
        p.partes.forEach((tx) => {
          const yl = yy + p.px * esp / 2; g.fillText(tx, xx, yl);
          if (p.l.sublinhado && tx) { const wt = g.measureText(tx).width, x0 = al === 'center' ? xx - wt / 2 : al === 'right' ? xx - wt : xx; g.fillRect(x0, yl + p.px * 0.42, wt, Math.max(1, p.px * 0.07)); }
          yy += p.px * esp;
        });
      });
    }
    g.restore();
    if (c.borda) { const e = Math.max(1, ctx.W0 * C.num(c.espBorda, 2) / 1000); g.save(); g.strokeStyle = c.borda; g.lineWidth = e; g.strokeRect(R.x + e / 2, R.y + e / 2, Math.max(0, R.w - e), Math.max(0, R.h - e)); g.restore(); }
  }
  function desenharPlacaSync(g, pl, x, y, w, h, imgs, ctx) {
    const L = layoutPlaca(pl, x, y, w, h), fl = pl.filete || {};
    g.save();
    const raio = Math.min(w, h) * C.num(pl.raio, 0) / 100;
    if (raio > 0) { C.tracarCanvas(g, C.caminhoForma('arredondado', w, h, { raio: raio / Math.min(w, h) }), 1, x, y); g.clip(); }
    if (pl.fundo) { g.fillStyle = pl.fundo; g.fillRect(x, y, w, h); }
    if (pl.fundoImagem && imgs.get(pl.fundoImagem)) g.drawImage(imgs.get(pl.fundoImagem), x, y, w, h);
    L.celulas.forEach((R) => { R.caminho = (ctx.pre ? ctx.pre + '/' : '') + R.caminho; desenharCelulaPlaca(g, R, pl, imgs, ctx); });
    if (fl.ativo) { const e = Math.max(1, Math.min(w, h) * C.num(fl.esp, 2.4) / 100); g.strokeStyle = fl.cor || '#ffffff'; g.lineWidth = e; g.strokeRect(L.area.x, L.area.y, L.area.w, L.area.h); }
    if (!ctx.aninhada && (pl.formas || []).length) {
      const k = w / 1000;
      pl.formas.forEach((f) => desenharForma(g, Object.assign({}, f, { textoTam: C.num(f.textoTam, 40) / C.PT_MM }), k, x, y, imgs));
    }
    g.restore();
    /* seleção (só no editor) */
    const sel = ctx.selecionada;
    if (sel && !ctx.aninhada) {
      const alvo = layoutPlacaProfundo(pl, x, y, w, h).find((R) => R.caminho === sel);
      if (alvo) { g.save(); g.strokeStyle = '#ff2d55'; g.setLineDash([Math.max(3, w * 0.006), Math.max(3, w * 0.004)]); g.lineWidth = Math.max(2, w * 0.003); g.strokeRect(alvo.x + 1, alvo.y + 1, alvo.w - 2, alvo.h - 2); g.restore(); }
    }
    if (ctx.formaSel != null && !ctx.aninhada && pl.formas && pl.formas[ctx.formaSel]) {
      const f = pl.formas[ctx.formaSel], k = w / 1000; g.save(); g.strokeStyle = '#ff2d55'; g.setLineDash([6, 4]); g.lineWidth = 2; g.translate(x + (C.num(f.x, 0) + C.num(f.w, 10) / 2) * k, y + (C.num(f.y, 0) + C.num(f.h, 10) / 2) * k); g.rotate(C.num(f.rot, 0) * Math.PI / 180); g.strokeRect(-C.num(f.w, 10) * k / 2 - 3, -C.num(f.h, 10) * k / 2 - 3, C.num(f.w, 10) * k + 6, C.num(f.h, 10) * k + 6); g.restore();
    }
    return L;
  }
  async function desenharPlaca(g, pl, x, y, w, h, opc) {
    pl = pl || {}; opc = opc || {};
    const imgs = await C.carregarImagens(srcsPlaca(pl));
    return desenharPlacaSync(g, pl, x, y, w, h, imgs, { W0: w, selecionada: opc.selecionada, formaSel: opc.formaSel, fonte: pl.fonte });
  }
  /** [253ª] Imagem inteira na face (aba "Imagem" do editor): conter / cobrir / esticar, com cor de fundo. */
  async function desenharImagem(g, im, W, H) {
    im = im || {}; if (im.fundo) { g.fillStyle = im.fundo; g.fillRect(0, 0, W, H); }
    const img = await C.carregarImagem(im.src); if (!img) return;
    const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height, aj = im.ajuste || 'conter';
    if (aj === 'esticar') { g.drawImage(img, 0, 0, W, H); return; }
    const k = aj === 'cobrir' ? Math.max(W / iw, H / ih) : Math.min(W / iw, H / ih); g.drawImage(img, (W - iw * k) / 2, (H - ih * k) / 2, iw * k, ih * k);
  }

  // ─────────────────────────── folha e composição na face ───────────────────────────
  /** Dimensões da folha (mm) a partir das opções da folha e da face (m). */
  function paginaDaFolha(folha, faceL, faceA) {
    folha = folha || {}; const L = Math.max(0.01, C.num(faceL, 0.297)) * 1000, A = Math.max(0.01, C.num(faceA, 0.21)) * 1000;
    if (folha.formato === 'face-real') return { largura: +L.toFixed(1), altura: +A.toFixed(1) };
    if (folha.formato === 'face' || !folha.formato) { const k = 210 / Math.min(L, A); return { largura: +(L * k).toFixed(1), altura: +(A * k).toFixed(1) }; }
    if (folha.formato === 'personalizado') return { largura: C.clamp(C.num(folha.largura, 210), 20, 5000), altura: C.clamp(C.num(folha.altura, 297), 20, 5000) };
    const f = C.FORMATOS[folha.formato] || C.FORMATOS.A4, pais = folha.orientacao === 'paisagem';
    return { largura: pais ? f.h : f.w, altura: pais ? f.w : f.h };
  }
  /** Largura × altura do canvas para a resolução escolhida (largura = resolução; altura pela proporção; nada passa de 4096). */
  function tamanhoFolha(res, prop) {
    let w = C.clamp(Math.round(C.num(res, 1024)), 64, MAX), h = Math.round(w / Math.max(1e-4, prop || 1));
    if (h > MAX) { w = Math.max(16, Math.round(w * MAX / h)); h = MAX; }
    return [w, Math.max(16, h)];
  }
  /** Retângulo (px) da folha dentro da face: ajustar (sem distorcer, centrada) | preencher (esticar) | real (tamanho real, centrada). */
  function encaixar(pagina, folha, faceL, faceA, W, H) {
    const pw = C.num(pagina.largura, 210), ph = C.num(pagina.altura, 297), modo = (folha && folha.encaixe) || 'ajustar';
    if (!folha || folha.formato === 'face' || folha.formato === 'face-real' || !folha.formato || modo === 'preencher') return { x: 0, y: 0, w: W, h: H, uniforme: Math.abs(pw / ph - W / H) < 0.01 };
    let s; if (modo === 'real') s = W / (Math.max(0.01, faceL) * 1000); else s = Math.min(W / pw, H / ph);
    const w = pw * s, h = ph * s, pos = (folha && folha.posicao) || 'centro';
    const x = /esq/.test(pos) ? 0 : /dir/.test(pos) ? W - w : (W - w) / 2, y = /sup/.test(pos) ? 0 : /inf/.test(pos) ? H - h : (H - h) / 2;
    return { x, y, w, h, uniforme: true, solta: true };
  }

  /**
   * [253ª] Canvas → dataURL. Padrão: PNG (sem perdas, com transparência) até 2048 px; acima disso WebP de alta qualidade (0,95, também com
   * transparência) quando o navegador sabe gerar — um 4096 em PNG passa fácil de 5 MB e vai inteiro para o mapa salvo.
   * opc.formato: 'png' | 'webp' | 'jpeg' força o formato.
   */
  function codificar(cv, opc) {
    opc = opc || {}; const f = opc.formato || (Math.max(cv.width, cv.height) > 2048 ? 'webp' : 'png');
    if (f === 'webp') { try { const u = cv.toDataURL('image/webp', C.num(opc.qualidade, 0.95)); if (/^data:image\/webp/.test(u)) return u; } catch (e) { /* cai no PNG */ } }
    if (f === 'jpeg') return cv.toDataURL('image/jpeg', C.num(opc.qualidade, 0.92));
    return cv.toDataURL('image/png');
  }
  class OfficeTextureEngine {
    static get PRESETS() { return PRESETS.slice(); }
    static get MAX() { return MAX; }
    static tamanhoFolha(res, prop) { return tamanhoFolha(res, prop); }
    static paginaDaFolha(folha, faceL, faceA) { return paginaDaFolha(folha, faceL, faceA); }
    static layoutPlaca(pl, x, y, w, h) { return layoutPlaca(pl, x, y, w, h); }
    static layoutLinhas(g, runs, larg, k, base) { return layoutLinhas(g, runs, larg, k, base); }
    static desenharForma(g, f, k, ox, oy, imgs) { return desenharForma(g, f, k, ox, oy, imgs); }
    static get BLOCO() { return BLOCO; }
    static layoutPlacaProfundo(pl, x, y, w, h) { return layoutPlacaProfundo(pl, x, y, w, h); }
    static celulaPorCaminho(pl, caminho) { return celulaPorCaminho(pl, caminho); }
    static gradeTabela(b) { return gradeTabela(b); }
    static codificar(cv, opc) { return codificar(cv, opc); }
    /** Nº de páginas do documento (layout sem desenhar). */
    static async contarPaginas(doc) { if (window.DocWriter && window.DocWriter.contarPaginas && document.body) return window.DocWriter.contarPaginas(doc); const cv = document.createElement('canvas'); cv.width = 8; cv.height = 8; const imgs = await C.carregarImagens(srcsDocumento(doc)); return layoutDocumento(cv.getContext('2d'), doc, 2, imgs).paginas.length; }

    constructor() { this.canvas = null; }
    /** Página n (0 = primeira) de um documento num canvas novo com `larguraPx` de largura. Devolve { canvas, paginas }. */
    async paginaDocumento(doc, larguraPx, n) {
      const pg = doc.pagina || {}, k = C.num(larguraPx, 1024) / C.num(pg.largura, 210);
      const cv = document.createElement('canvas'); cv.width = Math.round(C.num(pg.largura, 210) * k); cv.height = Math.round(C.num(pg.altura, 297) * k);
      const paginas = await desenharDocumento(cv.getContext('2d'), doc, k, 0, 0, n || 0); return { canvas: cv, paginas };
    }
    /** Planilha (modelo ou SheetCalc) desenhada na folha dela, num canvas de `larguraPx`. */
    async paginaPlanilha(planilha, larguraPx) {
      const pg = (planilha && planilha.pagina) || { largura: 297, altura: 210 }, k = C.num(larguraPx, 1024) / C.num(pg.largura, 297);
      const cv = document.createElement('canvas'); cv.width = Math.round(C.num(pg.largura, 297) * k); cv.height = Math.round(C.num(pg.altura, 210) * k);
      desenharPlanilha(cv.getContext('2d'), planilha, k, 0, 0); return { canvas: cv };
    }
    /** Placa num canvas w × h. */
    async placa(pl, w, h, opc) { const cv = document.createElement('canvas'); cv.width = Math.round(w); cv.height = Math.round(h); const L = await desenharPlaca(cv.getContext('2d'), pl, 0, 0, cv.width, cv.height, opc); return { canvas: cv, layout: L }; }
    /**
     * Gera a imagem final da face a partir do envelope do EditorConteudo.
     * opc = { largura, altura (m, área útil da face), resolucao (px de largura), transparente (fundo fora da folha), semDataUrl }.
     * Devolve { canvas, dataUrl, largura, altura }.
     */
    async gerar(env, opc) {
      opc = opc || {}; env = env || {};
      const faceL = C.num(opc.largura, 0.297), faceA = C.num(opc.altura, 0.21), folha = env.folha || {}, res = C.num(opc.resolucao, C.num(folha.resolucao, 1024));
      const [W, H] = tamanhoFolha(res, faceL / faceA);
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
      if (!opc.transparente && opc.fundo) { g.fillStyle = opc.fundo; g.fillRect(0, 0, W, H); }
      const modo = env.modo || 'documento';
      if (modo === 'placa') await desenharPlaca(g, env.placa, 0, 0, W, H);
      else if (modo === 'imagem') await desenharImagem(g, env.imagem, W, H);
      else {
        const modelo = modo === 'planilha' ? env.planilha : env.documento; if (!modelo) return { canvas: cv, dataUrl: opc.semDataUrl ? null : codificar(cv, opc), largura: W, altura: H };
        const pagina = modelo.pagina || paginaDaFolha(folha, faceL, faceA), R = encaixar(pagina, folha, faceL, faceA, W, H);
        const desenhar = async (gg, k, ox, oy) => { if (modo === 'planilha') desenharPlanilha(gg, modelo, k, ox, oy); else await desenharDocumento(gg, modelo, k, ox, oy, 0); };
        if (R.solta && pagina.fundo) {   /* folha solta (A4 num mural, por ex.): sombra leve por baixo */
          g.save(); g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(R.x + R.w * 0.008, R.y + R.w * 0.011, R.w, R.h); g.restore();
        }
        if (R.uniforme) await desenhar(g, R.w / C.num(pagina.largura, 210), R.x, R.y);
        else {   /* preencher com proporção diferente: desenha na proporção da folha e estica */
          const off = document.createElement('canvas'); off.width = W; off.height = Math.max(16, Math.min(MAX, Math.round(W * C.num(pagina.altura, 297) / C.num(pagina.largura, 210))));
          await desenhar(off.getContext('2d'), W / C.num(pagina.largura, 210), 0, 0); g.drawImage(off, R.x, R.y, R.w, R.h);
        }
      }
      this.canvas = cv;
      return { canvas: cv, dataUrl: opc.semDataUrl ? null : codificar(cv, opc), largura: W, altura: H };
    }
    /** [253ª] Atalho: gera e devolve também a THREE.CanvasTexture (desenhada uma vez; depois custa o mesmo que qualquer textura). */
    async paraTextura(env, opc) { const r = await this.gerar(env, opc); r.textura = this.criarTextura(r.canvas); return r; }
    /** THREE.CanvasTexture do canvas (opcional: só se three.js estiver carregado). needsUpdate = true; nada mais é desenhado depois. */
    criarTextura(canvas) {
      const T = window.THREE || (window.View3D && View3D._engine && View3D._engine.THREE); canvas = canvas || this.canvas; if (!T || !canvas) return null;
      const t = new T.CanvasTexture(canvas); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true; return t;
    }
  }
  OfficeTextureEngine.paginaDaFolha = paginaDaFolha;
  OfficeTextureEngine.desenharDocumento = desenharDocumento;
  OfficeTextureEngine.desenharPlanilha = desenharPlanilha;
  OfficeTextureEngine.desenharPlaca = desenharPlaca;
  OfficeTextureEngine.DIR_ANG = DIR_ANG;
  OfficeTextureEngine.desenharImagem = desenharImagem;
  window.OfficeTextureEngine = OfficeTextureEngine;
})();
