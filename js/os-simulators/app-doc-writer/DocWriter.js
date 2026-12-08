/* =====================================================================================================================
 * js/os-simulators/app-doc-writer/DocWriter.js — [253ª] PROCESSADOR DE TEXTO MODULAR (window.DocWriter), estilo Word/Writer.
 *
 * Classe pura (sem three.js e sem nada do resto do app; usa só window.OfficeCore e, para a prévia/impressão, window.OfficeTextureEngine):
 *   - `new DocWriter({ documento })` funciona SEM tela (API scriptável: adicionarParagrafo, adicionarTabela, texto()…);
 *   - `montar(el)` desenha a interface (no app, dentro do Shadow DOM do PC simulado ou numa página HTML sozinha).
 *
 * MODELO (JSON puro, o mesmo que o OfficeTextureEngine rasteriza na textura — o que se vê é o que se grava):
 *   { tipo:'documento', versao:1, pagina:{ formato, orientacao, largura, altura (mm), margens:{sup,inf,esq,dir} (mm), fundo },
 *     estilo:{ fonte, tam (pt), cor }, blocos:[ {t:'p'|'h1'|'h2'|'h3'|'citacao'|'li', alin, recuo, lista:'ul'|'ol', nivel,
 *     runs:[{texto,b,i,u,s,fonte,tam,cor,fundo}]} | {t:'img', src, largura (mm), alin} | {t:'tabela', larguras:[fr], borda, espBorda,
 *     linhas:[[{runs, fundo, alin, valin, cs, rs}]]} | {t:'hr'} | {t:'quebra'} ], formas:[{tipo,x,y,w,h (mm, a partir do topo da 1ª
 *     página),rot,preench,contorno,esp,texto,textoCor,textoTam,textoNegrito,src}] }
 *
 * EDIÇÃO: a folha é um contenteditable (texto, estilos, listas, tabelas, imagens) com uma camada de FORMAS por cima (arrastar, redimensionar,
 * girar). Ao salvar, o HTML da folha é convertido no modelo acima (e vice-versa ao abrir), lendo só tags e estilos inline conhecidos — o resto
 * é descartado (colar de outro site não traz scripts nem CSS estranho). Desfazer/refazer próprio (pilha de estados: texto + formas).
 * TABELAS: inserir (linhas × colunas), linha/coluna acima/abaixo/à esquerda/à direita, excluir linha/coluna, MESCLAR células (arraste para
 * selecionar várias) e desfazer mescla, cor de fundo, alinhamento vertical, borda, larguras das colunas.
 *
 * [254ª] PÁGINAS REAIS (layout de impressão, como Word/Writer): a edição acontece em folhas separadas. A folha continua sendo UM contenteditable
 * (cursor, seleção, colar, Enter/Backspace atravessam a fronteira de página naturalmente), mas o PAGINADOR mede as linhas no próprio DOM e
 * insere espaçadores não editáveis (`.ofc-pg`): antes do bloco que não cabe, no meio do parágrafo (no começo da linha que passa da margem de
 * baixo — o resto do parágrafo continua na folha seguinte) e entre linhas de tabela (linhas presas por mescla vertical vão juntas); a quebra
 * de página manual pula para a folha seguinte. Os espaçadores saem antes de cada edição (beforeinput) e voltam depois (input), e nunca entram no
 * modelo (o leitor do HTML os ignora; copiar/recortar também). A MESMA paginação serve à "Visualizar", à impressão e à textura: o motor de
 * textura monta o documento num contêiner oculto com o mesmo CSS, roda o mesmo paginador e desenha no canvas a partir das posições medidas no DOM
 * (texto palavra a palavra, fundos, bordas, imagens, marcadores, formas) — o que se vê no editor é o que vai para a folha.
 * [254ª] FORMAS COM ÂNCORA (como no Word): forma.ancora = 'texto' (alinhada ao texto: ocupa um lugar na linha, anda como um caractere — run
 * {forma:id}), 'paragrafo' (ancorada no parágrafo: marcador invisível {ancora:id} no começo do parágrafo; x a partir da borda esquerda da folha,
 * y a partir do topo do parágrafo — acompanha o parágrafo quando o texto de cima cresce/encolhe e muda de folha junto) ou 'pagina' (fixa na folha
 * forma.pg, x/y a partir do canto da folha). forma.quebra = 'frente' | 'atras' | 'quadrado' (quadrado: a forma vira um float do tamanho dela e
 * afasta o texto). Documentos antigos (y contado desde o topo da 1ª folha) abrem como 'pagina'.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const C = window.OfficeCore;
  if (!C) { console.warn('[Documento] OfficeCore ausente'); return; }
  const esc = C.esc;
  const TAM_FONT = { 1: 8, 2: 10, 3: 12, 4: 14, 5: 18, 6: 24, 7: 36 };
  const TAM_KW = { 'xx-small': 7, 'x-small': 7.5, small: 10, medium: 12, large: 13.5, 'x-large': 18, 'xx-large': 24, 'xxx-large': 36 };
  const RECUO_MM = 12.5;
  const MARCA_FONTE = 'ofc-marca-fonte';

  // ═══════════════════════════════ MODELO ═══════════════════════════════
  function paginaPadrao(p) {
    p = Object.assign({ formato: 'A4', orientacao: 'retrato', largura: 210, altura: 297, fundo: '#ffffff' }, p || {});
    p.margens = Object.assign({ sup: 20, inf: 20, esq: 20, dir: 20 }, p.margens || {});
    return p;
  }
  function docVazio(opc) {
    opc = opc || {};
    return { tipo: 'documento', versao: 1, pagina: paginaPadrao(opc.pagina), estilo: Object.assign({ fonte: 'Arial', tam: 12, cor: '#000000' }, opc.estilo || {}), blocos: [{ t: 'p', runs: [{ texto: '' }] }], formas: [] };
  }
  /** Aceita modelo, texto JSON, HTML (formato antigo do PC: '<!--documento-->…') ou texto puro. */
  function normalizar(d) {
    if (d == null || d === '') return docVazio();
    if (typeof d === 'string') {
      const t = d.trim();
      if (/^\{/.test(t)) { try { return normalizar(JSON.parse(t)); } catch (e) { /* cai no texto */ } }
      if (/^<!--documento-->|<\/(p|h\d|div|ul|ol|b|i|table|span)>/i.test(t)) return deHTML(t.replace(/^\s*<!--documento-->/, ''));
      return deTexto(d);
    }
    const doc = C.copia(d); const base = docVazio();
    doc.tipo = 'documento'; doc.versao = 1; doc.pagina = paginaPadrao(doc.pagina); doc.estilo = Object.assign(base.estilo, doc.estilo || {});
    if (!Array.isArray(doc.blocos) || !doc.blocos.length) doc.blocos = base.blocos; if (!Array.isArray(doc.formas)) doc.formas = [];
    /* [254ª] formas antigas (sem âncora; y desde o topo da 1ª folha) → fixas na folha */
    doc.formas.forEach((f) => {
      if (!f.id) f.id = C.uid();
      if (!f.ancora) { const H = C.num(doc.pagina.altura, 297), y = C.num(f.y, 0), pg = Math.max(0, Math.floor(y / H)); f.ancora = 'pagina'; f.pg = pg; f.y = +(y - pg * H).toFixed(2); }
      if (!f.quebra) f.quebra = 'frente';
    });
    return doc;
  }
  function deTexto(t) { const d = docVazio(); d.blocos = String(t || '').replace(/\r/g, '').split('\n').map((l) => ({ t: 'p', runs: [{ texto: l }] })); if (!d.blocos.length) d.blocos = [{ t: 'p', runs: [{ texto: '' }] }]; return d; }

  // ═══════════════════════════════ HTML → MODELO ═══════════════════════════════
  function ptDeCss(v, base) {
    if (!v) return null; const s = String(v).trim().toLowerCase(); if (TAM_KW[s]) return TAM_KW[s];
    const m = /^([\d.]+)(pt|px|em|rem|%)?$/.exec(s); if (!m) return null; const n = parseFloat(m[1]);
    if (m[2] === 'px' || !m[2]) return Math.round(n * 0.75 * 10) / 10; if (m[2] === 'pt') return n; if (m[2] === '%') return Math.round(n / 100 * (base || 12) * 10) / 10; return Math.round(n * (base || 12) * 10) / 10;
  }
  function estiloEl(el, herd, base) {
    const st = Object.assign({}, herd), tag = el.tagName;
    if (tag === 'B' || tag === 'STRONG') st.b = true; if (tag === 'I' || tag === 'EM') st.i = true; if (tag === 'U' || tag === 'INS') st.u = true; if (tag === 'S' || tag === 'STRIKE' || tag === 'DEL') st.s = true;
    if (tag === 'FONT') {
      const f = el.getAttribute('face'), c = el.getAttribute('color'), z = el.getAttribute('size');
      if (f && f !== MARCA_FONTE) st.fonte = C.nomeFonte(f); if (c) st.cor = C.corHex(c, st.cor); if (z && TAM_FONT[+z] && +z !== 7) st.tam = TAM_FONT[+z];
    }
    const s = el.style;
    if (s) {
      const fw = s.fontWeight; if (fw) st.b = fw === 'bold' || fw === 'bolder' || +fw >= 600;
      if (s.fontStyle) st.i = s.fontStyle === 'italic' || s.fontStyle === 'oblique';
      const td = (s.textDecorationLine || s.textDecoration || ''); if (td) { if (/underline/.test(td)) st.u = true; if (/line-through/.test(td)) st.s = true; if (/none/.test(td)) { st.u = false; st.s = false; } }
      if (s.color) st.cor = C.corHex(s.color, st.cor);
      if (s.backgroundColor) { const f = C.corHex(s.backgroundColor, ''); if (f) st.fundo = f; }
      if (s.fontSize) { const p = ptDeCss(s.fontSize, st.tam || base); if (p) st.tam = p; }
      if (s.fontFamily && s.fontFamily.indexOf(MARCA_FONTE) < 0) st.fonte = C.nomeFonte(s.fontFamily);
    }
    return st;
  }
  const CHAVES = ['b', 'i', 'u', 's', 'fonte', 'tam', 'cor', 'fundo'];
  function limparRun(st, texto, est) {
    const r = { texto };
    CHAVES.forEach((k) => { const v = st[k]; if (v === undefined || v === null || v === false || v === '') return; if (k === 'fonte' && v === est.fonte) return; if (k === 'tam' && +v === +est.tam) return; if (k === 'cor' && C.corHex(v) === C.corHex(est.cor)) return; r[k] = v; });
    return r;
  }
  const mesmoEstilo = (a, b) => CHAVES.every((k) => (a[k] || '') === (b[k] || ''));
  const INLINE = /^(B|STRONG|I|EM|U|INS|S|STRIKE|DEL|SPAN|FONT|A|SUB|SUP|SMALL|BIG|MARK|CODE|LABEL|ABBR)$/;
  /** Trechos (runs) de um nó (pula listas/tabelas/imagens aninhadas, tratadas como blocos). */
  function runsDe(no, est, herd, out, pular) {
    out = out || []; herd = herd || {};
    no.childNodes.forEach((n) => {
      if (n.nodeType === 3) { const t = n.nodeValue.replace(/[\r\n]+/g, ' '); if (t) out.push(limparRun(herd, t, est)); return; }
      if (n.nodeType !== 1) return; const tag = n.tagName;
      if (n.classList && n.classList.contains('ofc-pg')) return;   /* [254ª] espaçador de página: não é conteúdo */
      if (n.classList && n.classList.contains('ofc-ancora')) { if (n.dataset.fid) out.push({ texto: '', ancora: n.dataset.fid }); return; }
      if (n.classList && n.classList.contains('ofc-fm-in')) { if (n.dataset.fid) out.push({ texto: '', forma: n.dataset.fid }); return; }
      if (tag === 'BR') { out.push(limparRun(herd, '\n', est)); return; }
      if (pular && pular(n)) return;
      if (tag === 'IMG' || tag === 'SCRIPT' || tag === 'STYLE' || tag === 'TABLE' || tag === 'UL' || tag === 'OL' || tag === 'HR') return;
      if (n.classList && (n.classList.contains('ofc-dw-quebra'))) return;
      const st = estiloEl(n, herd, est.tam);
      if (!INLINE.test(tag) && out.length && !/\n$/.test(out[out.length - 1].texto)) out.push(limparRun(herd, '\n', est));   /* bloco dentro de bloco: quebra de linha */
      runsDe(n, est, st, out, pular);
    });
    /* junta trechos vizinhos com o mesmo estilo */
    const obj = (r) => r.ancora || r.forma;
    const j = []; out.forEach((r) => { const u = j[j.length - 1]; if (u && !obj(u) && !obj(r) && mesmoEstilo(u, r)) u.texto += r.texto; else j.push(r); });
    out.length = 0; j.forEach((r) => out.push(r));
    return out;
  }
  /** Trechos de um bloco: o <br> final que o navegador põe para a linha não sumir é só marcador — sai um "\n" do fim. */
  function runsBloco(el, est, herd, pular) {
    const rs = runsDe(el, est, herd || {}, [], pular); const u = rs[rs.length - 1];
    if (u && !u.ancora && !u.forma && /\n$/.test(u.texto)) { u.texto = u.texto.slice(0, -1); if (!u.texto && rs.length > 1) rs.pop(); }
    return rs;
  }
  function alinDe(el) { const a = el.style && el.style.textAlign || el.getAttribute && el.getAttribute('align'); return a === 'center' || a === 'right' || a === 'justify' ? a : a === 'start' || a === 'left' ? '' : ''; }
  function mmDeImg(img) {
    const w = img.style && img.style.width; if (w) { const m = /^([\d.]+)(mm|px|cm)?$/.exec(w.trim()); if (m) return m[2] === 'mm' ? +m[1] : m[2] === 'cm' ? +m[1] * 10 : +m[1] / C.PX_MM; }
    const a = img.getAttribute('width'); if (a && +a > 0) return +a / C.PX_MM; return 80;
  }
  /** [254ª] linhas da tabela sem os espaçadores de página. */
  const linhasReais = (tb) => Array.from(tb.rows).filter((tr) => !tr.classList.contains('ofc-pg'));
  function blocoTabela(tb, est) {
    const linhas = []; let larguras = null;
    try { larguras = JSON.parse(tb.getAttribute('data-larguras') || 'null'); } catch (e) { larguras = null; }
    linhasReais(tb).forEach((tr) => {
      const L = []; Array.from(tr.cells).forEach((td) => {
        const cel = { runs: runsBloco(td, est, td.tagName === 'TH' ? { b: true } : {}) };
        const f = C.corHex(td.style.backgroundColor, ''); if (f) cel.fundo = f; const al = alinDe(td); if (al) cel.alin = al;
        const va = td.style.verticalAlign; if (va === 'middle' || va === 'bottom') cel.valin = va;
        if (td.colSpan > 1) cel.cs = td.colSpan; if (td.rowSpan > 1) cel.rs = td.rowSpan; L.push(cel);
      });
      linhas.push(L);
    });
    const b = { t: 'tabela', linhas }; if (Array.isArray(larguras)) b.larguras = larguras;
    const bd = tb.getAttribute('data-borda'); if (bd) b.borda = bd; const eb = tb.getAttribute('data-esp'); if (eb) b.espBorda = +eb;
    return b;
  }
  /** Converte o HTML da folha (elemento ou texto) nos blocos do modelo. */
  function blocosDe(raiz, est) {
    const out = [];
    const paragrafo = (el, t) => {
      const imgs = el.querySelectorAll ? Array.from(el.querySelectorAll('img')) : [];
      const runs = runsBloco(el, est, {});
      const al = alinDe(el), temTexto = runs.some((r) => r.forma || r.ancora || r.texto.replace(/\n/g, '').trim());
      if (temTexto || !imgs.length) { const b = { t, runs: runs.length ? runs : [{ texto: '' }] }; if (al) b.alin = al; const rc = +(el.getAttribute && el.getAttribute('data-recuo')) || 0; if (rc) b.recuo = rc; out.push(b); }
      imgs.forEach((im) => { const b = { t: 'img', src: im.getAttribute('src') || '', largura: +mmDeImg(im).toFixed(1) }; if (al) b.alin = al; else if (im.style.display === 'block' && im.style.marginLeft === 'auto') b.alin = 'center'; if (b.src) out.push(b); });
    };
    const lista = (el, nivel) => {
      const tipo = el.tagName === 'OL' ? 'ol' : 'ul';
      Array.from(el.children).forEach((li) => {
        if (li.tagName === 'UL' || li.tagName === 'OL') { lista(li, nivel + 1); return; }
        const runs = runsBloco(li, est, {}, (n) => n.tagName === 'UL' || n.tagName === 'OL');
        const b = { t: 'li', lista: tipo, nivel, runs: runs.length ? runs : [{ texto: '' }] }; const al = alinDe(li); if (al) b.alin = al; out.push(b);
        Array.from(li.children).forEach((x) => { if (x.tagName === 'UL' || x.tagName === 'OL') lista(x, nivel + 1); });
      });
    };
    let solto = null;   /* texto/inline direto na raiz vira parágrafo */
    const fecharSolto = () => { if (solto) { paragrafo(solto, 'p'); solto = null; } };
    Array.from(raiz.childNodes).forEach((n) => {
      if (n.nodeType === 1 && n.classList.contains('ofc-pg')) return;
      if (n.nodeType === 3 || (n.nodeType === 1 && (INLINE.test(n.tagName) || n.tagName === 'BR' || n.tagName === 'IMG'))) {
        if (n.nodeType === 3 && !n.nodeValue.trim() && !solto) return;
        if (!solto) solto = document.createElement('p'); solto.appendChild(n.cloneNode(true)); return;
      }
      fecharSolto(); if (n.nodeType !== 1) return; const tag = n.tagName;
      if (n.classList.contains('ofc-pg')) return;
      if (n.classList.contains('ofc-dw-quebra')) out.push({ t: 'quebra' });
      else if (tag === 'H1' || tag === 'H2' || tag === 'H3') paragrafo(n, tag.toLowerCase());
      else if (tag === 'H4' || tag === 'H5' || tag === 'H6') paragrafo(n, 'h3');
      else if (tag === 'BLOCKQUOTE') { if (Array.from(n.children).some((x) => /^(P|DIV|H\d|UL|OL)$/.test(x.tagName))) { const ini = out.length; blocosDe(n, est).forEach((b) => out.push(b)); for (let i = ini; i < out.length; i++) if (out[i].t === 'p') out[i].t = 'citacao'; } else paragrafo(n, 'citacao'); }
      else if (tag === 'UL' || tag === 'OL') lista(n, 0);
      else if (tag === 'HR') out.push({ t: 'hr' });
      else if (tag === 'TABLE') out.push(blocoTabela(n, est));
      else if (tag === 'DIV' && Array.from(n.children).some((x) => /^(P|DIV|H\d|UL|OL|TABLE|HR|BLOCKQUOTE)$/.test(x.tagName))) blocosDe(n, est).forEach((b) => out.push(b));
      else if (tag === 'SCRIPT' || tag === 'STYLE') { /* descarta */ }
      else paragrafo(n, 'p');
    });
    fecharSolto();
    return out;
  }
  function deHTML(html, base) {
    const d = base ? normalizar(base) : docVazio(); const div = document.createElement('div');
    div.innerHTML = String(html || '').replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '');
    d.blocos = blocosDe(div, d.estilo); if (!d.blocos.length) d.blocos = [{ t: 'p', runs: [{ texto: '' }] }];
    return d;
  }

  // ═══════════════════════════════ MODELO → HTML ═══════════════════════════════
  function htmlRuns(runs, F) {
    const h = (runs || []).map((r) => {
      if (r.ancora || r.forma) { const f = F && F.get(r.ancora || r.forma); return f ? (r.ancora ? htmlAncora(f) : htmlInline(f)) : ''; }
      const t = esc(r.texto == null ? '' : r.texto).replace(/\n/g, '<br>'); if (!t) return '';
      let css = '';
      if (r.b) css += 'font-weight:bold;'; if (r.i) css += 'font-style:italic;';
      if (r.u || r.s) css += 'text-decoration:' + (r.u ? 'underline ' : '') + (r.s ? 'line-through' : '') + ';';
      if (r.cor) css += 'color:' + C.corHex(r.cor, '#000000') + ';'; if (r.fundo) css += 'background-color:' + C.corHex(r.fundo, '#ffff00') + ';';
      if (r.tam) css += 'font-size:' + C.num(r.tam, 12) + 'pt;'; if (r.fonte) css += 'font-family:' + C.pilhaFonte(r.fonte).replace(/"/g, "'") + ';';
      return css ? '<span style="' + css + '">' + t + '</span>' : t;
    }).join('');
    const soObjetos = !(runs || []).some((r) => !r.ancora && !r.forma && r.texto);   /* [254ª] parágrafo só com âncora: precisa do <br> para ter altura */
    return /<br>$/.test(h) || (soObjetos && h) ? h + '<br>' : h || '<br>';
  }
  function attrBloco(b) {
    let css = ''; if (b.alin) css += 'text-align:' + b.alin + ';'; const rc = C.num(b.recuo, 0); if (rc > 0) css += 'margin-left:' + (rc * RECUO_MM) + 'mm;';
    return (css ? ' style="' + css + '"' : '') + (rc > 0 ? ' data-recuo="' + rc + '"' : '');
  }
  function htmlTabela(b, F) {
    const G = window.OfficeTextureEngine ? window.OfficeTextureEngine.gradeTabela(b) : { nc: Math.max(1, ...(b.linhas || []).map((l) => l.length)) };
    let fr = (b.larguras || []).slice(0, G.nc).map((v) => C.num(v, 1)); while (fr.length < G.nc) fr.push(1); const s = fr.reduce((a, v) => a + v, 0) || 1;
    let h = '<table class="ofc-dw-tab" data-larguras="' + esc(JSON.stringify(fr)) + '"' + (b.borda ? ' data-borda="' + esc(b.borda) + '"' : '') + (b.espBorda ? ' data-esp="' + C.num(b.espBorda, 0.25) + '"' : '') + '><colgroup>' + fr.map((v) => '<col style="width:' + (v / s * 100).toFixed(3) + '%">').join('') + '</colgroup>';
    (b.linhas || []).forEach((L) => {
      h += '<tr>' + (L || []).map((c) => {
        c = c || {}; let css = ''; if (c.fundo) css += 'background-color:' + c.fundo + ';'; if (c.alin) css += 'text-align:' + c.alin + ';'; if (c.valin) css += 'vertical-align:' + c.valin + ';';
        if (b.borda && b.borda !== 'nenhuma') css += 'border-color:' + b.borda + ';';
        return '<td' + (C.num(c.cs, 1) > 1 ? ' colspan="' + C.num(c.cs, 1) + '"' : '') + (C.num(c.rs, 1) > 1 ? ' rowspan="' + C.num(c.rs, 1) + '"' : '') + (css ? ' style="' + css + '"' : '') + '>' + htmlRuns(c.runs, F) + '</td>';
      }).join('') + '</tr>';
    });
    return h + '</table>';
  }
  function paraHTML(doc) {
    doc = normalizar(doc); let h = ''; const pilha = [];   /* listas abertas: [{tipo, nivel}] */
    const F = new Map((doc.formas || []).map((f) => [f.id, f]));
    const fecharListas = (ate) => { while (pilha.length > ate) h += '</' + pilha.pop().tipo + '>'; };
    doc.blocos.forEach((b) => {
      if (b.t !== 'li') fecharListas(0);
      if (b.t === 'li') {
        const nv = C.clamp(Math.round(C.num(b.nivel, 0)), 0, 8), tipo = b.lista === 'ol' ? 'ol' : 'ul';
        while (pilha.length > nv + 1) h += '</' + pilha.pop().tipo + '>';
        if (pilha.length === nv + 1 && pilha[nv].tipo !== tipo) h += '</' + pilha.pop().tipo + '>';
        while (pilha.length < nv + 1) { h += '<' + tipo + '>'; pilha.push({ tipo }); }
        h += '<li' + attrBloco(b) + '>' + htmlRuns(b.runs, F) + '</li>'; return;
      }
      if (b.t === 'hr') { h += '<hr>'; return; }
      if (b.t === 'quebra') { h += '<div class="ofc-dw-quebra" contenteditable="false">quebra de página</div>'; return; }
      if (b.t === 'img') { h += '<p' + attrBloco({ alin: b.alin }) + '><img src="' + esc(b.src || '') + '" style="width:' + C.num(b.largura, 80) + 'mm"></p>'; return; }
      if (b.t === 'tabela') { h += htmlTabela(b, F); return; }
      const tag = b.t === 'h1' || b.t === 'h2' || b.t === 'h3' ? b.t : b.t === 'citacao' ? 'blockquote' : 'p';
      h += '<' + tag + attrBloco(b) + '>' + htmlRuns(b.runs, F) + '</' + tag + '>';
    });
    fecharListas(0);
    return h || '<p><br></p>';
  }
  /** Texto puro (para a impressora de texto do PC simulado e para buscas). */
  function paraTexto(doc) {
    doc = normalizar(doc); const out = []; const cont = [];
    doc.blocos.forEach((b) => {
      const tx = (b.runs || []).map((r) => r.texto || '').join('');
      if (b.t !== 'li') cont.length = 0;
      if (b.t === 'li') { const nv = C.num(b.nivel, 0); cont.length = Math.min(cont.length, nv + 1); while (cont.length < nv + 1) cont.push(0); cont[nv]++; out.push('  '.repeat(nv) + (b.lista === 'ol' ? cont[nv] + '. ' : '• ') + tx); }
      else if (b.t === 'hr') out.push('────────────────────────');
      else if (b.t === 'quebra') out.push('\f');
      else if (b.t === 'img') out.push('[imagem]');
      else if (b.t === 'tabela') (b.linhas || []).forEach((L) => out.push((L || []).map((c) => (c && c.runs || []).map((r) => r.texto || '').join('').replace(/\n/g, ' ')).join(' | ')));
      else if (b.t === 'h1') out.push(tx.toUpperCase(), '');
      else out.push(tx);
    });
    (doc.formas || []).forEach((f) => { if (f.texto) out.push('[' + ((C.FORMAS[f.tipo] || {}).rotulo || f.tipo) + ': ' + f.texto + ']'); });
    return out.join('\n');
  }

  // ═══════════════════════════════ TABELAS (grade lógica no DOM) ═══════════════════════════════
  function gradeDOM(tb) {
    const linhas = linhasReais(tb), cels = [], ocup = []; let nc = 0; const nr = linhas.length;
    linhas.forEach((tr, r) => {
      let c = 0;
      Array.from(tr.cells).forEach((td) => {
        while (ocup[r] && ocup[r][c]) c++;
        const cs = Math.max(1, td.colSpan || 1), rs = Math.max(1, Math.min(nr - r, td.rowSpan || 1));
        const cel = { td, r, c, rs, cs }; cels.push(cel);
        for (let i = 0; i < rs; i++) { ocup[r + i] = ocup[r + i] || []; for (let j = 0; j < cs; j++) ocup[r + i][c + j] = cel; }
        c += cs; nc = Math.max(nc, c);
      });
    });
    ocup.forEach((l) => { if (l) nc = Math.max(nc, l.length); });
    return { nr, nc, cels, ocup };
  }
  function celEm(G, r, c) { return G.ocup[r] && G.ocup[r][c] || null; }
  function novoTd(modelo) { const td = document.createElement('td'); td.innerHTML = '<br>'; if (modelo && modelo.style.borderColor) td.style.borderColor = modelo.style.borderColor; return td; }
  /** Completa buracos (posições sem célula) e reconstrói as linhas <tr> da tabela a partir da grade. */
  function reconstruir(tb, G) {
    const ocup = []; G.cels.forEach((q) => { for (let i = 0; i < q.rs; i++) { ocup[q.r + i] = ocup[q.r + i] || []; for (let j = 0; j < q.cs; j++) ocup[q.r + i][q.c + j] = q; } });
    for (let r = 0; r < G.nr; r++) for (let c = 0; c < G.nc; c++) if (!(ocup[r] && ocup[r][c])) { const q = { td: novoTd(G.cels[0] && G.cels[0].td), r, c, rs: 1, cs: 1 }; G.cels.push(q); ocup[r] = ocup[r] || []; ocup[r][c] = q; }
    Array.from(tb.rows).forEach((tr) => tr.remove());   /* inclusive espaçadores de página (o paginador refaz) */
    const corpo = tb.tBodies[0] || tb.appendChild(document.createElement('tbody')); corpo.innerHTML = '';
    for (let r = 0; r < G.nr; r++) {
      const tr = document.createElement('tr');
      G.cels.filter((q) => q.r === r).sort((a, b) => a.c - b.c).forEach((q) => { q.td.colSpan = q.cs; q.td.rowSpan = q.rs; if (q.cs === 1) q.td.removeAttribute('colspan'); if (q.rs === 1) q.td.removeAttribute('rowspan'); tr.appendChild(q.td); });
      corpo.appendChild(tr);
    }
    let fr = []; try { fr = JSON.parse(tb.getAttribute('data-larguras') || '[]'); } catch (e) { fr = []; }
    fr = fr.slice(0, G.nc); while (fr.length < G.nc) fr.push(1); larguras(tb, fr);
  }
  function larguras(tb, fr) {
    tb.setAttribute('data-larguras', JSON.stringify(fr)); const s = fr.reduce((a, v) => a + v, 0) || 1;
    let cg = tb.querySelector('colgroup'); if (!cg) { cg = document.createElement('colgroup'); tb.insertBefore(cg, tb.firstChild); }
    cg.innerHTML = fr.map((v) => '<col style="width:' + (v / s * 100).toFixed(3) + '%">').join('');
  }
  const Tabela = {
    inserirLinha(tb, ri) { const G = gradeDOM(tb); G.cels.forEach((q) => { if (q.r >= ri) q.r++; else if (q.r + q.rs > ri) q.rs++; }); G.nr++; reconstruir(tb, G); },
    inserirColuna(tb, ci) {
      const G = gradeDOM(tb); G.cels.forEach((q) => { if (q.c >= ci) q.c++; else if (q.c + q.cs > ci) q.cs++; }); G.nc++;
      let fr = []; try { fr = JSON.parse(tb.getAttribute('data-larguras') || '[]'); } catch (e) { fr = []; } while (fr.length < G.nc - 1) fr.push(1); fr.splice(ci, 0, fr[Math.max(0, ci - 1)] || 1); tb.setAttribute('data-larguras', JSON.stringify(fr));
      reconstruir(tb, G);
    },
    excluirLinha(tb, ri) {
      const G = gradeDOM(tb); if (G.nr <= 1) { tb.remove(); return; }
      G.cels = G.cels.filter((q) => { if (q.r === ri) { if (q.rs > 1) { q.rs--; return true; } return false; } if (q.r < ri && q.r + q.rs > ri) q.rs--; else if (q.r > ri) q.r--; return true; }); G.nr--; reconstruir(tb, G);
    },
    excluirColuna(tb, ci) {
      const G = gradeDOM(tb); if (G.nc <= 1) { tb.remove(); return; }
      G.cels = G.cels.filter((q) => { if (q.c === ci) { if (q.cs > 1) { q.cs--; return true; } return false; } if (q.c < ci && q.c + q.cs > ci) q.cs--; else if (q.c > ci) q.c--; return true; }); G.nc--;
      let fr = []; try { fr = JSON.parse(tb.getAttribute('data-larguras') || '[]'); } catch (e) { fr = []; } fr.splice(ci, 1); tb.setAttribute('data-larguras', JSON.stringify(fr));
      reconstruir(tb, G);
    },
    /** Mescla o retângulo r0..r1 × c0..c1 (cresce para englobar mesclas que ele corta). O conteúdo das outras células vai para a primeira. */
    mesclar(tb, R) {
      const G = gradeDOM(tb); let mudou = true;
      while (mudou) { mudou = false; G.cels.forEach((q) => { if (q.r <= R.r1 && q.r + q.rs - 1 >= R.r0 && q.c <= R.c1 && q.c + q.cs - 1 >= R.c0 && (q.r < R.r0 || q.c < R.c0 || q.r + q.rs - 1 > R.r1 || q.c + q.cs - 1 > R.c1)) { R = { r0: Math.min(R.r0, q.r), c0: Math.min(R.c0, q.c), r1: Math.max(R.r1, q.r + q.rs - 1), c1: Math.max(R.c1, q.c + q.cs - 1) }; mudou = true; } }); }
      const dentro = G.cels.filter((q) => q.r >= R.r0 && q.r <= R.r1 && q.c >= R.c0 && q.c <= R.c1).sort((a, b) => a.r - b.r || a.c - b.c);
      if (dentro.length < 2) return false;
      const alvo = dentro[0]; const extra = dentro.slice(1).map((q) => q.td.innerHTML).filter((h) => h.replace(/<br\s*\/?>/gi, '').trim());
      if (extra.length) { const base = alvo.td.innerHTML.replace(/<br\s*\/?>$/i, '').trim(); alvo.td.innerHTML = (base ? base + '<br>' : '') + extra.map((h) => h.replace(/<br\s*\/?>$/i, '')).join('<br>'); }
      alvo.rs = R.r1 - R.r0 + 1; alvo.cs = R.c1 - R.c0 + 1;
      G.cels = G.cels.filter((q) => q === alvo || dentro.indexOf(q) < 0); reconstruir(tb, G); return true;
    },
    desmesclar(tb, td) { const G = gradeDOM(tb); const q = G.cels.find((x) => x.td === td); if (!q || (q.rs === 1 && q.cs === 1)) return false; q.rs = 1; q.cs = 1; reconstruir(tb, G); return true; },
    nova(nl, nc, opc) {
      opc = opc || {}; let h = '<table class="ofc-dw-tab" data-larguras="' + esc(JSON.stringify(new Array(nc).fill(1))) + '"><colgroup>' + new Array(nc).fill('<col style="width:' + (100 / nc).toFixed(3) + '%">').join('') + '</colgroup>';
      for (let r = 0; r < nl; r++) h += '<tr>' + new Array(nc).fill(0).map(() => '<td' + (r === 0 && opc.cabecalho ? ' style="background-color:' + (opc.fundoCabecalho || '#dbe6f6') + ';font-weight:bold"' : '') + '><br></td>').join('') + '</tr>';
      return h + '</table><p><br></p>';
    },
  };

  // ═══════════════════════════════ [254ª] PÁGINAS, ÂNCORAS E DESENHO A PARTIR DO DOM ═══════════════════════════════
  const PX = C.PX_MM;          /* px CSS por mm */
  const VAO = 16;              /* px CSS entre uma folha e a seguinte (no editor e no contêiner oculto do motor de textura) */
  const ehLista = (n) => n && (n.tagName === 'UL' || n.tagName === 'OL');
  function geometria(doc) { const p = doc.pagina, m = p.margens; return { W: C.num(p.largura, 210) * PX, H: C.num(p.altura, 297) * PX, VAO, sup: C.num(m.sup, 20) * PX, inf: C.num(m.inf, 20) * PX }; }
  /** Largura, margens e fonte base da folha (as mesmas no editor e no contêiner oculto). */
  function estiloPagina(ed, doc) {
    const p = doc.pagina, m = p.margens, e = doc.estilo;
    Object.assign(ed.style, { width: p.largura + 'mm', padding: `${m.sup}mm ${m.dir}mm ${m.inf}mm ${m.esq}mm`, fontFamily: C.pilhaFonte(e.fonte), fontSize: e.tam + 'pt', color: e.cor || '#000' });
  }
  function despaginar(raiz) { raiz.querySelectorAll('.ofc-pg').forEach((x) => x.remove()); }
  /** Converte retângulos da tela em px CSS relativos ao canto da 1ª folha (desfaz zoom do editor e a escala do PC simulado). */
  function medidor(ed) {
    const r = ed.getBoundingClientRect(), s = (r.width / (ed.offsetWidth || 1)) || 1;
    return { s, rel: (q) => ({ top: (q.top - r.top) / s, bottom: (q.bottom - r.top) / s, left: (q.left - r.left) / s, right: (q.right - r.left) / s, w: q.width / s, h: q.height / s }) };
  }
  function blocoDe(n, ed) { let b = n.parentNode; while (b && b !== ed && !(b.nodeType === 1 && /^(P|H[1-6]|BLOCKQUOTE|LI|TD|TH|DIV)$/.test(b.tagName))) b = b.parentNode; return b && b !== ed ? b : null; }
  /** Linhas da tabela agrupadas: linhas ligadas por mescla vertical (rowspan) não se separam. */
  function gruposLinhas(tb) {
    const trs = linhasReais(tb), out = []; let ini = 0, fim = -1;
    trs.forEach((tr, i) => { if (i > fim && i > 0) { out.push(trs.slice(ini, i)); ini = i; } Array.from(tr.cells).forEach((td) => { fim = Math.max(fim, i + Math.max(1, td.rowSpan || 1) - 1); }); });
    if (trs.length) out.push(trs.slice(ini)); return out;
  }
  /** Unidades do fluxo, em ordem: parágrafos/títulos/itens (quebram por linha), grupos de linhas de tabela, linhas horizontais, quebras manuais. */
  function unidades(ed) {
    const out = [];
    const lista = (ul) => Array.from(ul.children).forEach((li) => {
      if (li.classList.contains('ofc-pg')) return; if (ehLista(li)) { lista(li); return; }
      out.push({ tipo: 'texto', el: li }); Array.from(li.children).forEach((x) => { if (ehLista(x)) lista(x); });
    });
    Array.from(ed.children).forEach((n) => {
      if (n.classList.contains('ofc-pg')) return; const t = n.tagName;
      if (n.classList.contains('ofc-dw-quebra')) out.push({ tipo: 'quebra', el: n });
      else if (ehLista(n)) lista(n);
      else if (t === 'TABLE') gruposLinhas(n).forEach((g, i) => out.push({ tipo: 'linhas', el: g[0], trs: g, tabela: n, primeira: i === 0 }));
      else if (t === 'HR' || t === 'IMG') out.push({ tipo: 'bloco', el: n });
      else out.push({ tipo: 'texto', el: n });
    });
    return out;
  }
  /** Linhas (topo/base em px CSS) de um bloco de texto, medidas nos fragmentos de texto, imagens e formas na linha. */
  function linhasTexto(el, M) {
    const rs = [], rg = document.createRange();
    const add = (q) => { if (q.width <= 0 && q.height <= 0) return; rs.push(M.rel(q)); };
    (function vis(n) {
      n.childNodes.forEach((c) => {
        if (c.nodeType === 3) { if (!c.nodeValue) return; rg.selectNodeContents(c); Array.from(rg.getClientRects()).forEach(add); return; }
        if (c.nodeType !== 1) return; const cl = c.classList;
        if (cl.contains('ofc-pg') || cl.contains('ofc-ancora') || (el.tagName === 'LI' && ehLista(c))) return;
        if (c.tagName === 'IMG' || c.tagName === 'BR' || c.tagName === 'HR' || cl.contains('ofc-fm-in')) { add(c.getBoundingClientRect()); return; }
        vis(c);
      });
    })(el);
    if (!rs.length) { const q = el.getBoundingClientRect(); if (q.height > 0) rs.push(M.rel(q)); }
    rs.sort((a, b) => a.top - b.top);
    const L = []; rs.forEach((r) => { const u = L[L.length - 1]; if (u && r.top < u.bottom - 1) { u.bottom = Math.max(u.bottom, r.bottom); u.top = Math.min(u.top, r.top); } else L.push({ top: r.top, bottom: r.bottom }); });
    return L;
  }
  function linhasUnidade(u, M) {
    if (u.tipo === 'texto') return linhasTexto(u.el, M);
    if (u.tipo === 'linhas') { const a = M.rel(u.trs[0].getBoundingClientRect()), b = M.rel(u.trs[u.trs.length - 1].getBoundingClientRect()); return [{ top: a.top, bottom: b.bottom }]; }
    const r = M.rel(u.el.getBoundingClientRect()); return r.h > 0 || r.w > 0 ? [{ top: r.top, bottom: r.bottom }] : [];
  }
  /** Posição (nó de texto + deslocamento, ou elemento) onde começa a linha de topo `topo` dentro de `el`. */
  function inicioLinha(el, topo, M) {
    const rg = document.createRange(); let achou = null;
    (function vis(n) {
      for (const c of Array.from(n.childNodes)) {
        if (achou) return;
        if (c.nodeType === 3) {
          const t = c.nodeValue; if (!t) continue; rg.selectNodeContents(c); const rr = rg.getClientRects(); if (!rr.length) continue;
          if (M.rel(rr[rr.length - 1]).top < topo - 0.5) continue;   /* o nó inteiro está em linhas anteriores */
          for (let i = 0; i < t.length; i++) { rg.setStart(c, i); rg.setEnd(c, i + 1); const q = rg.getBoundingClientRect(); if (q.height > 0 && M.rel(q).top >= topo - 0.5) { achou = { no: c, off: i }; return; } }
          continue;
        }
        if (c.nodeType !== 1) continue; const cl = c.classList;
        if (cl.contains('ofc-pg') || (el.tagName === 'LI' && ehLista(c))) continue;
        if (cl.contains('ofc-ancora')) continue;
        if (c.tagName === 'IMG' || c.tagName === 'BR' || cl.contains('ofc-fm-in')) { const q = c.getBoundingClientRect(); if (q.height > 0 && M.rel(q).top >= topo - 0.5) { achou = { antes: c }; return; } continue; }
        vis(c);
      }
    })(el);
    return achou;
  }
  function espacador(tag, D) { const e = document.createElement(tag); e.className = 'ofc-pg'; e.setAttribute('contenteditable', 'false'); e.style.height = D.toFixed(2) + 'px'; if (tag === 'span') e.style.display = 'block'; return e; }
  function colunasTabela(tb) { let n = 0; linhasReais(tb).forEach((tr) => { let s = 0; Array.from(tr.cells).forEach((td) => { s += Math.max(1, td.colSpan || 1); }); n = Math.max(n, s); }); return Math.max(1, n); }
  /** Empurra a unidade (j = 0) ou a linha j dela D px para baixo. */
  function inserirEspaco(u, j, linha, D, M) {
    if (j === 0) {
      if (u.tipo === 'linhas' && !u.primeira) {
        const tr = document.createElement('tr'); tr.className = 'ofc-pg'; tr.setAttribute('contenteditable', 'false');
        const td = document.createElement('td'); td.colSpan = colunasTabela(u.tabela); td.style.cssText = 'height:' + D.toFixed(2) + 'px;padding:0;border:none;background:transparent'; tr.appendChild(td);
        u.trs[0].parentNode.insertBefore(tr, u.trs[0]); return tr;
      }
      const alvo = u.tipo === 'linhas' ? u.tabela : u.el, e = espacador('div', D); alvo.parentNode.insertBefore(e, alvo); return e;
    }
    if (u.tipo !== 'texto') return false;
    const pos = inicioLinha(u.el, linha.top, M); if (!pos) return false;
    const sp = espacador('span', D);
    if (pos.no) { if (pos.off > 0) { const resto = pos.no.splitText(pos.off); resto.parentNode.insertBefore(sp, resto); } else pos.no.parentNode.insertBefore(sp, pos.no); }
    else pos.antes.parentNode.insertBefore(sp, pos.antes);
    return sp;
  }
  /**
   * PAGINADOR: percorre as unidades medindo as linhas no DOM; a linha que passa da margem de baixo da folha k (ou que caiu no vão entre folhas)
   * vai para o topo da área útil da folha seguinte; quebra manual pula de folha. Devolve o nº de folhas.
   */
  function paginar(ed, doc, M) {
    const G = geometria(doc), P = G.H + G.VAO; M = M || medidor(ed);
    const pagDe = (y) => Math.max(0, Math.floor(y / P)), cTop = (k) => k * P + G.sup, cBot = (k) => k * P + G.H - G.inf;
    let quebra = null, fim = 0, n = 1;
    unidades(ed).forEach((u) => {
      if (u.tipo === 'quebra') { quebra = u; return; }
      let L = linhasUnidade(u, M); if (!L.length) return;
      if (quebra) { const qb = M.rel(quebra.el.getBoundingClientRect()), D = cTop(pagDe(qb.top) + 1) - L[0].top; if (D > 0.5 && inserirEspaco(u, 0, L[0], D, M)) L = linhasUnidade(u, M); quebra = null; }
      for (let j = 0, guarda = 0; j < L.length && guarda < 4000; guarda++) {
        const ln = L[j], k = pagDe(ln.top); let alvo = null;
        if (ln.top < cTop(k) - 0.5) alvo = cTop(k);
        else if (ln.bottom > cBot(k) + 0.5 && ln.top > cTop(k) + 0.5) alvo = cTop(k + 1);
        if (alvo == null) { j++; continue; }
        const D = alvo - ln.top; if (D <= 0.5) { j++; continue; }
        const esp = inserirEspaco(u, j, ln, D, M); if (!esp) { j++; continue; }
        const L2 = linhasUnidade(u, M);
        /* segurança: se a linha não desceu (posição de início não achada direito, float…), desfaz e segue — nunca entra em laço */
        if (!L2[j] || L2[j].top < ln.top + D * 0.5) { esp.remove(); L = linhasUnidade(u, M); j++; continue; }
        L = L2;
      }
      fim = Math.max(fim, L[L.length - 1].bottom);
    });
    n = pagDe(Math.max(0, fim - 0.5)) + 1;
    if (quebra) n = Math.max(n, pagDe(M.rel(quebra.el.getBoundingClientRect()).top) + 2);   /* quebra no fim: folha em branco depois */
    (doc.formas || []).forEach((f) => { if (f.ancora === 'pagina') n = Math.max(n, Math.round(C.num(f.pg, 0)) + 1); });
    return n;
  }
  /** Formas "quadrado" ancoradas: float do tamanho da forma; aqui só a margem lateral (x é contado da borda esquerda da folha). */
  function aplicarAncoras(ed, doc, M) {
    const F = new Map((doc.formas || []).map((f) => [f.id, f]));
    ed.querySelectorAll('.ofc-ancora.ofc-flut').forEach((sp) => {
      const f = F.get(sp.dataset.fid), b = blocoDe(sp, ed); if (!f || !b) return;
      const r = M.rel(b.getBoundingClientRect()), cs = getComputedStyle(b);
      const esq = r.left + parseFloat(cs.paddingLeft) + parseFloat(cs.borderLeftWidth), dir = r.right - parseFloat(cs.paddingRight) - parseFloat(cs.borderRightWidth);
      const w = Math.max(1, C.num(f.w, 10) * PX), x = C.num(f.x, 0) * PX, direita = x + w / 2 > (esq + dir) / 2;
      const st = direita ? { float: 'right', marginLeft: '0px', marginRight: (dir - x - w).toFixed(2) + 'px' } : { float: 'left', marginRight: '0px', marginLeft: (x - esq).toFixed(2) + 'px' };
      Object.keys(st).forEach((k) => { if (sp.style[k] !== st[k]) sp.style[k] = st[k]; });
    });
  }
  /** Posição de cada forma (px CSS, relativa ao canto da 1ª folha) depois da paginação. */
  function posicoesFormas(ed, doc, M) {
    const G = geometria(doc), P = G.H + G.VAO, out = new Map();
    (doc.formas || []).forEach((f) => {
      const w = Math.max(0.01, C.num(f.w, 10)) * PX, h = Math.max(0.01, C.num(f.h, 10)) * PX, an = f.ancora || 'pagina'; let left, top;
      if (an === 'pagina') { top = Math.max(0, Math.round(C.num(f.pg, 0))) * P + C.num(f.y, 0) * PX; left = C.num(f.x, 0) * PX; }
      else {
        const sp = ed.querySelector('[data-fid="' + String(f.id).replace(/"/g, '') + '"]'); if (!sp) return;
        if (an === 'texto' || sp.classList.contains('ofc-flut')) { const r = M.rel(sp.getBoundingClientRect()); left = r.left; top = r.top + (an === 'texto' ? (r.h - h) / 2 : 0); }
        else { const b = blocoDe(sp, ed); if (!b) return; const r = M.rel(b.getBoundingClientRect()), cs = getComputedStyle(b); top = r.top + parseFloat(cs.paddingTop) + parseFloat(cs.borderTopWidth) + C.num(f.y, 0) * PX; left = C.num(f.x, 0) * PX; }
      }
      out.set(f.id, { left, top, w, h, pg: Math.floor((top + 0.5) / P) });
    });
    return out;
  }
  /** Conteúdo visual de uma forma (SVG em mm + texto), usado no editor e na forma "na linha". */
  function svgForma(f) {
    const w = Math.max(0.01, C.num(f.w, 10)), h = Math.max(0.01, C.num(f.h, 10)), tr = C.ehTraco(f.tipo), hd = Math.max(h, tr ? 2 : 0.01);
    let s = '';
    if (f.tipo === 'imagem') s += f.src ? `<img src="${esc(f.src)}" alt="">` : '';
    if (f.tipo !== 'imagem' && (f.tipo !== 'texto' || f.preench || f.contorno)) {
      const path = C.svgPath(C.caminhoForma(f.tipo === 'texto' ? 'retangulo' : f.tipo, w, h, f));
      s += `<svg viewBox="0 ${-(hd - h) / 2} ${w} ${hd}" preserveAspectRatio="none"><path d="${path}" fill="${f.preench && !tr ? esc(f.preench) : 'none'}" stroke="${f.contorno ? esc(f.contorno) : 'none'}" stroke-width="${C.num(f.esp, 0.5)}" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
    } else if (f.tipo === 'imagem' && f.contorno) s += `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none"><rect x="0" y="0" width="${w}" height="${h}" fill="none" stroke="${esc(f.contorno)}" stroke-width="${C.num(f.esp, 0.5)}"/></svg>`;
    if (f.texto) s += `<div class="tx" style="color:${esc(f.textoCor || '#111')};font-size:${C.num(f.textoTam, 14)}pt;font-weight:${f.textoNegrito ? 'bold' : 'normal'};font-family:${esc(C.pilhaFonte(f.textoFonte)).replace(/&quot;/g, "'")}">${esc(f.texto)}</div>`;
    return s;
  }
  /** Marcador da âncora no parágrafo: invisível; com quebra "quadrado" vira um float do tamanho da forma (o texto contorna). */
  function htmlAncora(f) {
    const id = esc(f.id);
    if (f.quebra === 'quadrado') return `<span class="ofc-ancora ofc-flut" data-fid="${id}" contenteditable="false" style="float:left;width:${C.num(f.w, 10)}mm;height:${Math.max(0.5, C.num(f.h, 10))}mm;margin-top:${C.num(f.y, 0)}mm"></span>`;
    return `<span class="ofc-ancora" data-fid="${id}" contenteditable="false">​</span>`;
  }
  /** Forma alinhada ao texto: ocupa um lugar na linha (anda junto com o texto como um caractere). */
  function htmlInline(f) {
    const w = Math.max(0.01, C.num(f.w, 10)), h = Math.max(0.01, C.num(f.h, 10)), hd = Math.max(h, C.ehTraco(f.tipo) ? 2 : 0.01);
    return `<span class="ofc-fm-in" data-fid="${esc(f.id)}" contenteditable="false" style="width:${w}mm;height:${hd}mm${C.num(f.rot, 0) ? ';transform:rotate(' + C.num(f.rot, 0) + 'deg)' : ''}">${svgForma(f)}</span>`;
  }
  function criarDeHTML(h) { const t = document.createElement('template'); t.innerHTML = h; return t.content.firstChild; }

  // ─────────── contêiner oculto (motor de textura, "Visualizar", impressão) ───────────
  let oculto = null, fila = Promise.resolve();
  const emFila = (fn) => { const p = fila.then(fn, fn); fila = p.catch(() => {}); return p; };
  function liberarOculto() { if (!oculto) return; clearTimeout(oculto.t); try { oculto.raiz.remove(); } catch (e) { /* ignora */ } oculto = null; }
  async function montarOculto(doc) {
    doc = normalizar(doc); const chave = JSON.stringify(doc);
    if (oculto && oculto.chave === chave && oculto.raiz.isConnected) { clearTimeout(oculto.t); oculto.t = setTimeout(liberarOculto, 6000); return oculto; }
    liberarOculto();
    C.injetarCSS(document.body, 'docwriter', CSS);
    const raiz = document.createElement('div'); raiz.className = 'ofc-dw ofc-dw-oculto'; raiz.setAttribute('aria-hidden', 'true');
    const ed = document.createElement('div'); ed.className = 'ofc-dw-pag'; raiz.appendChild(ed); document.body.appendChild(raiz);
    estiloPagina(ed, doc); ed.innerHTML = paraHTML(doc);
    await Promise.all(Array.from(ed.querySelectorAll('img')).map((im) => (im.complete ? null : new Promise((res) => { im.onload = im.onerror = res; setTimeout(res, 4000); }))));
    try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) { /* ignora */ }
    const M = medidor(ed); aplicarAncoras(ed, doc, M); const n = paginar(ed, doc, M);
    oculto = { chave, raiz, ed, n, doc, t: setTimeout(liberarOculto, 6000) };
    return oculto;
  }
  /** Nº de folhas do documento (a mesma conta do editor). */
  function contarPaginas(doc) { return emFila(async () => (await montarOculto(doc)).n); }
  /**
   * Desenha a folha n (0…) do documento no canvas `g`, com `kmm` px por mm, a partir de (ox, oy). Tudo vem das posições medidas no DOM
   * paginado: fundos, bordas de tabela, texto palavra a palavra (fonte/cor/sublinhado/tachado de cada trecho), marcadores de lista, imagens e
   * formas (atrás do texto primeiro). Devolve o nº de folhas.
   */
  function rasterizar(doc, n, g, kmm, ox, oy) {
    return emFila(async () => {
      const O = await montarOculto(doc), ed = O.ed, d = O.doc, G = geometria(d), P = G.H + G.VAO, y0 = (n || 0) * P, kp = kmm / PX, M = medidor(ed);
      const X = (x) => ox + x * kp, Y = (y) => oy + (y - y0) * kp, vis = (r) => r.bottom >= y0 - 1 && r.top <= y0 + G.H + 1;
      const fora = (el) => !!el.closest('.ofc-pg,.ofc-fm-in,.ofc-ancora');
      const transp = (c) => !c || c === 'transparent' || /rgba\([^)]*,\s*0\)$/.test(c);
      g.save(); g.beginPath(); g.rect(ox, oy, G.W * kp, G.H * kp); g.clip();
      if (d.pagina.fundo) { g.fillStyle = d.pagina.fundo; g.fillRect(ox, oy, G.W * kp, G.H * kp); }
      const pos = posicoesFormas(ed, d, M), E = window.OfficeTextureEngine;
      const imgs = await C.carregarImagens((d.formas || []).filter((f) => f.tipo === 'imagem').map((f) => f.src));
      const forma = (f) => { const p = pos.get(f.id); if (!p || !E || !vis({ top: p.top, bottom: p.top + p.h })) return; E.desenharForma(g, Object.assign({}, f, { x: p.left / PX, y: (p.top - y0) / PX }), kmm, ox, oy, imgs); };
      (d.formas || []).forEach((f) => { if (f.quebra === 'atras' && f.ancora !== 'texto') forma(f); });
      /* fundos (células, realce) */
      ed.querySelectorAll('*').forEach((el) => { if (fora(el)) return; const bg = getComputedStyle(el).backgroundColor; if (transp(bg)) return; g.fillStyle = bg; Array.from(el.getClientRects()).forEach((q) => { const r = M.rel(q); if (vis(r)) g.fillRect(X(r.left), Y(r.top), r.w * kp, r.h * kp); }); });
      /* bordas de tabela e linhas horizontais (a borda tracejada "sem borda" é só guia do editor) */
      ed.querySelectorAll('td,th,hr').forEach((el) => {
        if (fora(el)) return; const cs = getComputedStyle(el), r = M.rel(el.getBoundingClientRect()); if (!vis(r)) return;
        [['Top', r.left, r.top, r.right, r.top], ['Bottom', r.left, r.bottom, r.right, r.bottom], ['Left', r.left, r.top, r.left, r.bottom], ['Right', r.right, r.top, r.right, r.bottom]].forEach(([s, x1, y1, x2, y2]) => {
          const w = parseFloat(cs['border' + s + 'Width']), est = cs['border' + s + 'Style'], cor = cs['border' + s + 'Color'];
          if (!w || est === 'none' || est === 'hidden' || est === 'dashed' || transp(cor)) return;
          g.strokeStyle = cor; g.lineWidth = Math.max(1, w * kp); g.beginPath(); g.moveTo(X(x1), Y(y1)); g.lineTo(X(x2), Y(y2)); g.stroke();
        });
      });
      /* texto */
      const rg = document.createRange(), tw = document.createTreeWalker(ed, NodeFilter.SHOW_TEXT); let no;
      while ((no = tw.nextNode())) {
        const pai = no.parentElement; if (!pai || fora(pai) || !/\S/.test(no.nodeValue)) continue;
        const cs = getComputedStyle(pai), px = parseFloat(cs.fontSize) * kp;
        g.font = `${cs.fontStyle} ${cs.fontWeight} ${px.toFixed(2)}px ${cs.fontFamily}`; g.fillStyle = cs.color; g.textBaseline = 'alphabetic'; g.textAlign = 'left';
        const mt = g.measureText('Hg'), asc = mt.fontBoundingBoxAscent != null ? mt.fontBoundingBoxAscent : px * 0.8;
        let sub = false, tac = false; for (let x = pai; x && x !== ed; x = x.parentElement) { const t = getComputedStyle(x).textDecorationLine || ''; if (/underline/.test(t)) sub = true; if (/line-through/.test(t)) tac = true; }
        const txt = no.nodeValue, re = /\S+/g; let mm;
        while ((mm = re.exec(txt))) {
          rg.setStart(no, mm.index); rg.setEnd(no, mm.index + mm[0].length); const rr = rg.getClientRects();
          if (rr.length === 1) { const r = M.rel(rr[0]); if (vis(r)) g.fillText(mm[0], X(r.left), Y(r.top) + asc); }
          else for (let i = 0; i < mm[0].length; i++) { rg.setStart(no, mm.index + i); rg.setEnd(no, mm.index + i + 1); const q = rg.getBoundingClientRect(); if (!q.width) continue; const r = M.rel(q); if (vis(r)) g.fillText(mm[0][i], X(r.left), Y(r.top) + asc); }
        }
        if (sub || tac) { rg.selectNodeContents(no); Array.from(rg.getClientRects()).forEach((q) => { const r = M.rel(q); if (!vis(r) || r.w < 0.5) return; const base = Y(r.top) + asc, e = Math.max(1, px * 0.065); if (sub) g.fillRect(X(r.left), base + px * 0.11, r.w * kp, e); if (tac) g.fillRect(X(r.left), base - px * 0.3, r.w * kp, e); }); }
      }
      /* marcadores das listas */
      ed.querySelectorAll('li').forEach((li) => {
        if (fora(li)) return; const cs = getComputedStyle(li); if (cs.listStyleType === 'none') return;
        const lista = li.parentElement; let marca;
        if (lista && lista.tagName === 'OL') { let i = 0; for (const x of lista.children) { if (x.tagName === 'LI' && !x.classList.contains('ofc-pg')) i++; if (x === li) break; } marca = i + '.'; }
        else { let p = 0; for (let x = lista; x && x !== ed; x = x.parentElement) if (ehLista(x)) p++; marca = ['•', '◦', '▪'][Math.max(0, p - 1) % 3]; }
        const L = linhasTexto(li, M); if (!L.length || !vis(L[0])) return; const rl = M.rel(li.getBoundingClientRect()), px = parseFloat(cs.fontSize) * kp;
        g.font = `${cs.fontStyle} ${cs.fontWeight} ${px.toFixed(2)}px ${cs.fontFamily}`; g.fillStyle = cs.color; g.textAlign = 'right';
        const mt = g.measureText('Hg'), asc = mt.fontBoundingBoxAscent != null ? mt.fontBoundingBoxAscent : px * 0.8;
        g.fillText(marca, X(rl.left) - px * 0.35, Y(L[0].top) + asc); g.textAlign = 'left';
      });
      /* imagens */
      ed.querySelectorAll('img').forEach((im) => { if (fora(im)) return; const r = M.rel(im.getBoundingClientRect()); if (!vis(r) || !im.complete || !im.naturalWidth) return; try { g.drawImage(im, X(r.left), Y(r.top), r.w * kp, r.h * kp); } catch (e) { /* ignora */ } });
      /* formas na frente / quadrado / na linha */
      (d.formas || []).forEach((f) => { if (!(f.quebra === 'atras' && f.ancora !== 'texto')) forma(f); });
      g.restore();
      return O.n;
    });
  }

  // ═══════════════════════════════ CSS ═══════════════════════════════
  /* [254ª] o conteúdo da folha usa PADDING (não margem) para o espaço antes/depois dos parágrafos — margens colapsam e deixariam a conta da
     paginação diferente entre o editor e o motor de textura; e zera o que o CSS da página (ou do sistema simulado) poderia herdar/impor. */
  const CSS = `
.ofc-dw{display:flex;flex-direction:column;height:100%;min-height:0;background:#e9edf3;color:#1d2330;font:13px "Segoe UI",Roboto,Arial,sans-serif;box-sizing:border-box;position:relative}
.ofc-dw *{box-sizing:border-box}
.ofc-dw.ofc-dw-oculto{display:block;position:fixed;left:-40000px;top:0;height:auto;width:auto;visibility:hidden;pointer-events:none;background:none;contain:layout style}
.ofc-dw .ofc-bar{display:flex;gap:2px;flex-wrap:wrap;align-items:center;padding:3px 6px;border-bottom:1px solid #dde3ec;background:#f5f7fb}
.ofc-dw .ofc-bar button,.ofc-dw .ofc-bar select,.ofc-dw .ofc-bar input{font:inherit;font-size:12px;height:26px;margin:0;color:#1d2330;width:auto;max-width:none;min-width:0;display:inline-block;flex:none;box-sizing:border-box}
.ofc-dw .ofc-bar button{min-width:26px;padding:0 6px;border:1px solid transparent;background:transparent;border-radius:4px;cursor:pointer;line-height:1;white-space:nowrap}
.ofc-dw .ofc-bar button:hover{background:#e3e9f3;border-color:#c9d2df}.ofc-dw .ofc-bar button.on{background:#d6e2f7;border-color:#9db6e3}
.ofc-dw .ofc-bar select,.ofc-dw .ofc-bar input[type=text],.ofc-dw .ofc-bar input[type=number]{border:1px solid #c9d2df;border-radius:4px;background:#fff;padding:0 4px}
.ofc-dw .ofc-bar input[type=color]{width:28px;padding:0 1px;border:1px solid #c9d2df;border-radius:4px;background:#fff;cursor:pointer}
.ofc-dw .ofc-sep{width:1px;height:20px;background:#d5dbe5;margin:0 4px}.ofc-dw .ofc-rot{font-size:11px;color:#5b6474;margin:0 2px 0 4px}
.ofc-dw .ofc-ctx{background:#fff8e6;border-bottom:1px solid #f0d9a8;display:none}.ofc-dw .ofc-ctx.vis{display:flex}
.ofc-dw .ofc-ctx b.t{font-size:11px;color:#8a5a00;margin-right:4px}
.ofc-dw .ofc-dw-fundo{flex:1;overflow:auto;padding:18px 12px 30px;min-height:60px;position:relative}
.ofc-dw .ofc-dw-escala{position:relative;margin:0 auto}
.ofc-dw .ofc-dw-folha{position:absolute;left:0;top:0;transform-origin:0 0}
.ofc-dw .ofc-dw-folhas{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:0}
.ofc-dw .ofc-dw-folhas>div{position:absolute;left:0;width:100%;box-shadow:0 2px 12px rgba(0,0,0,.28)}
.ofc-dw .ofc-dw-folhas>div>i{position:absolute;right:2px;top:100%;font:10px Arial,sans-serif;color:#6b7484;font-style:normal;line-height:14px}
.ofc-dw .ofc-dw-pag{outline:none;color:#000;line-height:1.25;word-wrap:break-word;overflow-wrap:break-word;user-select:text;-webkit-user-select:text;cursor:text;position:relative;z-index:1;background:transparent;
  letter-spacing:normal;word-spacing:normal;text-transform:none;text-indent:0;white-space:normal;font-weight:normal;font-style:normal;font-variant:normal;font-stretch:normal;text-shadow:none;hyphens:manual;tab-size:8;text-align:left;margin:0;border:0}
.ofc-dw .ofc-dw-pag :where(p,h1,h2,h3,h4,h5,h6,blockquote,ul,ol,li,table,tbody,tr,td,th,hr,img,div){letter-spacing:normal;word-spacing:normal;text-transform:none;text-indent:0;font-family:inherit;color:inherit;line-height:inherit;text-shadow:none;float:none;max-width:none;min-width:0;box-shadow:none}
.ofc-dw .ofc-dw-pag p{margin:0;padding:0 0 6pt;font-size:inherit}
.ofc-dw .ofc-dw-pag h1{font-size:24pt;font-weight:bold;margin:0;padding:12pt 0 6pt}.ofc-dw .ofc-dw-pag h2{font-size:18pt;font-weight:bold;margin:0;padding:10pt 0 5pt}.ofc-dw .ofc-dw-pag h3{font-size:14pt;font-weight:bold;margin:0;padding:8pt 0 4pt}
.ofc-dw .ofc-dw-pag blockquote{margin:0 0 0 12.5mm;padding:4pt 0 6pt;font-style:italic;border:0}.ofc-dw .ofc-dw-pag ul,.ofc-dw .ofc-dw-pag ol{margin:0;padding:0 0 6pt 7mm}.ofc-dw .ofc-dw-pag li{margin:0;padding:0 0 2pt}
.ofc-dw .ofc-dw-pag ul ul,.ofc-dw .ofc-dw-pag ol ol,.ofc-dw .ofc-dw-pag ul ol,.ofc-dw .ofc-dw-pag ol ul{padding-bottom:0}
.ofc-dw .ofc-dw-pag hr{border:0;border-top:1px solid #9aa1ab;margin:6pt 0;height:0}
.ofc-dw .ofc-dw-pag img{max-width:100%;cursor:pointer;height:auto}.ofc-dw .ofc-dw-pag img.ofc-sel{outline:2px solid #2563eb;outline-offset:2px}
.ofc-dw .ofc-dw-pag table.ofc-dw-tab{border-collapse:collapse;border-spacing:0;width:100%;table-layout:fixed;margin:0 0 6pt}
.ofc-dw .ofc-dw-pag table.ofc-dw-tab td,.ofc-dw .ofc-dw-pag table.ofc-dw-tab th{border:1px solid #000;padding:1.5mm;vertical-align:top;font-size:inherit;font-weight:inherit;text-align:inherit}
.ofc-dw .ofc-dw-pag table.ofc-dw-tab[data-borda="nenhuma"] td{border:1px dashed #c3c9d3}
.ofc-dw .ofc-dw-pag td.ofc-cel-sel{box-shadow:inset 0 0 0 9999px rgba(37,99,235,.18)}
.ofc-dw .ofc-dw-quebra{border-top:2px dashed #7b8494;color:#7b8494;font:10px Arial,sans-serif;text-align:center;margin:0;padding:2px 0 6px;user-select:none}
.ofc-dw .ofc-pg{user-select:none;pointer-events:none}
.ofc-dw .ofc-ancora{display:inline-block;width:0;height:0;overflow:hidden;vertical-align:top;user-select:none}
.ofc-dw .ofc-ancora.ofc-flut{display:block;overflow:visible;shape-outside:border-box;shape-margin:2mm;margin-bottom:0}
.ofc-dw .ofc-fm-in{display:inline-block;position:relative;vertical-align:baseline;cursor:pointer;line-height:1.2}
.ofc-dw .ofc-fm-in svg,.ofc-dw .ofc-fm svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible}
.ofc-dw .ofc-fm-in .tx,.ofc-dw .ofc-fm .tx{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;text-align:center;white-space:pre-wrap;overflow:hidden;line-height:1.2;padding:1mm}
.ofc-dw .ofc-fm-in img,.ofc-dw .ofc-fm img{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none;max-width:none}
.ofc-dw .ofc-fm-in.sel{outline:1.5px dashed #2563eb;outline-offset:2px}
.ofc-dw .ofc-dw-camada{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;z-index:2}.ofc-dw .ofc-dw-camada.atras{z-index:0}
.ofc-dw .ofc-fm{position:absolute;pointer-events:auto;cursor:move}
.ofc-dw .ofc-fm.sel{outline:1.5px dashed #2563eb;outline-offset:2px}
.ofc-dw .ofc-fm .al{position:absolute;right:-6px;bottom:-6px;width:11px;height:11px;background:#2563eb;border:2px solid #fff;border-radius:2px;cursor:nwse-resize;display:none}
.ofc-dw .ofc-fm .gi{position:absolute;left:50%;top:-18px;width:11px;height:11px;margin-left:-5px;background:#16a34a;border:2px solid #fff;border-radius:50%;cursor:grab;display:none}
.ofc-dw .ofc-fm.sel .al,.ofc-dw .ofc-fm.sel .gi{display:block}
.ofc-dw .ofc-anc{position:absolute;font:12px Arial,sans-serif;color:#2563eb;pointer-events:none;z-index:3}
.ofc-dw .ofc-st{display:flex;gap:14px;align-items:center;padding:3px 8px;border-top:1px solid #dde3ec;font-size:12px;color:#5b6474;background:#f5f7fb;min-height:22px;flex-wrap:wrap}
.ofc-dw .ofc-pop{position:absolute;z-index:20;background:#fff;border:1px solid #c9d2df;border-radius:6px;box-shadow:0 8px 24px rgba(0,0,0,.25);padding:8px;font-size:12px}
.ofc-dw .ofc-pop .gr{display:grid;grid-template-columns:repeat(10,16px);gap:2px;margin:6px 0}.ofc-dw .ofc-pop .gr i{width:16px;height:16px;border:1px solid #c9d2df;background:#fff;display:block;cursor:pointer}.ofc-dw .ofc-pop .gr i.on{background:#bcd0f5;border-color:#6d93d8}
.ofc-dw .ofc-pop button{font:inherit;font-size:12px;padding:3px 8px;margin:2px;border:1px solid #c9d2df;background:#f5f7fb;border-radius:4px;cursor:pointer}
.ofc-dw .ofc-prev{position:absolute;inset:0;z-index:30;background:rgba(40,46,58,.92);overflow:auto;padding:14px;display:flex;flex-direction:column;align-items:center;gap:14px}
.ofc-dw .ofc-prev img{max-width:min(860px,96%);box-shadow:0 2px 14px rgba(0,0,0,.5);background:#fff}.ofc-dw .ofc-prev .cab{color:#fff;display:flex;gap:10px;align-items:center;position:sticky;top:0}
.ofc-dw .ofc-prev .cab button{font:inherit;padding:4px 12px;border-radius:5px;border:0;cursor:pointer}
.ofc-dw .ofc-prev .cab button.fe{background:#dc2626;color:#fff;font-weight:700;box-shadow:0 1px 4px rgba(0,0,0,.4)}.ofc-dw .ofc-prev .cab button.fe:hover{background:#b91c1c}
/* [350ª] "No 'Documento', 'Visualizar', o botão 'x fechar' não tem contraste, deve ser vermelho" */
`;

  // ═══════════════════════════════ CLASSE ═══════════════════════════════
  class DocWriter {
    /** opc: { documento, onChange(dw), acoes:{novo,abrir,salvar,imprimir, extras:[{rotulo,titulo,fn}]}, zoom, semPagina } */
    constructor(opc) {
      opc = opc || {}; this.opc = opc; this.doc = normalizar(opc.documento); this.ui = null;
      this.desf = []; this.ref = []; this.zoom = C.num(opc.zoom, 1); this.formaSel = -1;
    }
    // ─────────── modelo ───────────
    /** Modelo JSON atual (lê a folha, se a interface estiver montada). */
    getDocumento() { this._lerUI(); return C.copia(this.doc); }
    setDocumento(d, semSnap) { if (!semSnap) this._snap(); this.doc = normalizar(d); this.formaSel = -1; this._escreverUI(); this._mudou(); }
    _lerUI() {
      if (!this.ui) return; this.doc.blocos = blocosDe(this.ui.ed, this.doc.estilo); if (!this.doc.blocos.length) this.doc.blocos = [{ t: 'p', runs: [{ texto: '' }] }];
      /* [254ª] forma ancorada/na linha cujo marcador sumiu com o texto apagado sai junto (como no Word) */
      const ids = new Set(); const ver = (runs) => (runs || []).forEach((r) => { if (r.ancora) ids.add(r.ancora); if (r.forma) ids.add(r.forma); });
      this.doc.blocos.forEach((b) => { ver(b.runs); (b.linhas || []).forEach((L) => (L || []).forEach((c) => ver(c && c.runs))); });
      const sel = this.doc.formas[this.formaSel];
      this.doc.formas = this.doc.formas.filter((f) => f.ancora === 'pagina' || ids.has(f.id));
      this.formaSel = sel ? this.doc.formas.indexOf(sel) : -1;
    }
    _escreverUI() { if (!this.ui) return; this.ui.ed.innerHTML = paraHTML(this.doc); this._aplicarPagina(); this._repaginar(); this._estadoAtual = this._estado(); }
    texto() { return paraTexto(this.getDocumento()); }
    html() { return paraHTML(this.getDocumento()); }
    // ─────────── API scriptável ───────────
    _bloco(b) { this._snap(); this._lerUI(); const bl = this.doc.blocos; if (bl.length === 1 && bl[0].t === 'p' && !(bl[0].runs || []).some((r) => r.texto)) bl.length = 0; bl.push(b); this._escreverUI(); this._mudou(); return this; }
    /** adicionarParagrafo('Texto', { b, i, u, cor, tam, fonte, fundo, alin, t:'h1'|'citacao' }) */
    adicionarParagrafo(texto, est) { est = est || {}; const r = { texto: String(texto == null ? '' : texto) }; CHAVES.forEach((k) => { if (est[k] != null && est[k] !== false) r[k] = est[k]; }); const b = { t: est.t || 'p', runs: [r] }; if (est.alin) b.alin = est.alin; return this._bloco(b); }
    adicionarTitulo(texto, nivel, est) { return this.adicionarParagrafo(texto, Object.assign({}, est, { t: 'h' + C.clamp(Math.round(C.num(nivel, 1)), 1, 3) })); }
    adicionarLista(itens, numerada) { this._snap(); this._lerUI(); (itens || []).forEach((t) => this.doc.blocos.push({ t: 'li', lista: numerada ? 'ol' : 'ul', nivel: 0, runs: [{ texto: String(t) }] })); this._escreverUI(); this._mudou(); return this; }
    /** adicionarTabela([['A','B'],['1','2']], { cabecalho:true, fundoCabecalho:'#dbe6f6', larguras:[2,1], borda:'#000', mesclas:[{r:0,c:0,rs:1,cs:2}] }) */
    adicionarTabela(matriz, opc) {
      opc = opc || {}; const mesc = opc.mesclas || []; const cob = new Set();
      mesc.forEach((m) => { for (let i = 0; i < (m.rs || 1); i++) for (let j = 0; j < (m.cs || 1); j++) if (i || j) cob.add((m.r + i) + ',' + (m.c + j)); });
      const linhas = (matriz || []).map((L, r) => (L || []).map((v, c) => { if (cob.has(r + ',' + c)) return null; const cel = { runs: [{ texto: String(v == null ? '' : v) }] }; if (r === 0 && opc.cabecalho) { cel.runs[0].b = true; cel.fundo = opc.fundoCabecalho || '#dbe6f6'; } const m = mesc.find((x) => x.r === r && x.c === c); if (m) { if (m.cs > 1) cel.cs = m.cs; if (m.rs > 1) cel.rs = m.rs; } return cel; }).filter(Boolean));
      const b = { t: 'tabela', linhas }; if (opc.larguras) b.larguras = opc.larguras; if (opc.borda) b.borda = opc.borda; return this._bloco(b);
    }
    adicionarImagem(src, largura, alin) { return this._bloco({ t: 'img', src: String(src || ''), largura: C.num(largura, 80), alin: alin || 'center' }); }
    adicionarLinha() { return this._bloco({ t: 'hr' }); }
    adicionarQuebra() { return this._bloco({ t: 'quebra' }); }
    /** adicionarForma('seta', { x, y, w, h (mm), preench, contorno, texto, rot }) */
    /**
     * [254ª] adicionarForma('seta', { ancora:'paragrafo'|'texto'|'pagina', quebra:'frente'|'atras'|'quadrado', bloco (índice do bloco âncora),
     * pg (folha, se fixa), x (mm da borda esquerda da folha), y (mm do topo do parágrafo ou da folha), w, h, preench, contorno, texto, rot }).
     * Padrão: ancorada no parágrafo do cursor (sem tela: no último parágrafo, ou no bloco `bloco`).
     */
    adicionarForma(tipo, opc) {
      opc = Object.assign({}, opc || {}); this._snap(); this._lerUI();
      const an = ['texto', 'paragrafo', 'pagina'].indexOf(opc.ancora) >= 0 ? opc.ancora : 'paragrafo';
      const f = C.novaForma(C.FORMAS[tipo] ? tipo : 'retangulo', C.num(opc.x, 30), C.num(opc.y, 0), opc);
      f.ancora = an; f.quebra = ['frente', 'atras', 'quadrado'].indexOf(opc.quebra) >= 0 ? opc.quebra : 'frente'; if (!f.id) f.id = C.uid();
      if (an === 'pagina') f.pg = Math.max(0, Math.round(C.num(opc.pg, 0)));
      else if (this.ui && opc.bloco == null) {
        const ed = this.ui.ed; let blk = this._blocoAtual();
        if (!blk || blk.closest('.ofc-pg')) blk = Array.from(ed.querySelectorAll('p,h1,h2,h3,blockquote,li')).filter((b) => !b.closest('td,th')).pop() || null;
        if (!blk) { blk = document.createElement('p'); blk.innerHTML = '<br>'; ed.appendChild(blk); }
        despaginar(ed);
        if (an === 'texto') { const el = criarDeHTML(htmlInline(f)), r = this._range; if (r && blk.contains(r.startContainer)) { const rr = r.cloneRange(); rr.collapse(false); rr.insertNode(el); } else blk.appendChild(el); }
        else blk.insertBefore(criarDeHTML(htmlAncora(f)), blk.firstChild);
      } else {
        const bl = this.doc.blocos, ok = (b) => b && Array.isArray(b.runs);
        let i = opc.bloco != null ? C.clamp(Math.round(C.num(opc.bloco, 0)), 0, bl.length - 1) : bl.length - 1; while (i > 0 && !ok(bl[i])) i--;
        if (!ok(bl[i])) { bl.push({ t: 'p', runs: [{ texto: '' }] }); i = bl.length - 1; }
        if (an === 'texto') bl[i].runs.push({ texto: '', forma: f.id }); else bl[i].runs.unshift({ texto: '', ancora: f.id });
        this.doc.formas.push(f); this.formaSel = this.doc.formas.length - 1;
        if (this.ui) this._escreverUI(); this._mudou(); return f;
      }
      this.doc.formas.push(f); this.formaSel = this.doc.formas.length - 1;
      if (this.ui) { this._repaginar(); this._estadoAtual = this._estado(); }
      this._mudou(); return f;
    }
    limpar() { this.setDocumento(docVazio({ pagina: this.doc.pagina, estilo: this.doc.estilo })); return this; }
    definirPagina(p) { this._snap(); this._lerUI(); this.doc.pagina = paginaPadrao(Object.assign({}, this.doc.pagina, p)); this._aplicarPagina(); this._repaginar(); this._mudou(); return this; }
    // ─────────── desfazer ───────────
    _estado() { this._lerUI(); return JSON.stringify({ blocos: this.doc.blocos, formas: this.doc.formas, pagina: this.doc.pagina, estilo: this.doc.estilo }); }
    _snap() { const e = this._estado(); if (this._estadoAtual && this._estadoAtual !== e) this.desf.push(this._estadoAtual); this.desf.push(e); this._estadoAtual = null; if (this.desf.length > 150) this.desf.splice(0, this.desf.length - 150); this.ref.length = 0; }
    /** Digitação: guarda o estado anterior quando o texto muda (agrupado a cada pausa). */
    _registrar() { const e = this._estado(); if (this._estadoAtual == null) { this._estadoAtual = e; return; } if (e !== this._estadoAtual) { this.desf.push(this._estadoAtual); this._estadoAtual = e; this.ref.length = 0; if (this.desf.length > 150) this.desf.shift(); } }
    _aplicarEstado(s) { const o = JSON.parse(s); Object.assign(this.doc, o); this.formaSel = -1; if (this.ui) { this.ui.ed.innerHTML = paraHTML(this.doc); this._aplicarPagina(); this._repaginar(); } this._estadoAtual = s; }
    desfazer() { clearTimeout(this._tReg); this._registrar(); let alvo = this.desf.pop(); while (alvo != null && alvo === this._estadoAtual) alvo = this.desf.pop(); if (alvo == null) return false; this.ref.push(this._estadoAtual); this._aplicarEstado(alvo); this._mudou(); return true; }
    refazer() { if (!this.ref.length) return false; this.desf.push(this._estadoAtual || this._estado()); this._aplicarEstado(this.ref.pop()); this._mudou(); return true; }
    _mudou() { if (this.ui) this._status(); if (typeof this.opc.onChange === 'function') { clearTimeout(this._tCh); this._tCh = setTimeout(() => { try { this.opc.onChange(this); } catch (e) { /* ignora */ } }, 250); } }

    // ═══════════════════════════════ INTERFACE ═══════════════════════════════
    montar(el) {
      if (this.ui) this.desmontar();
      C.injetarCSS(el, 'docwriter', CSS);
      const a = this.opc.acoes || {};
      const B = (id, rot, tit) => `<button type="button" data-a="${id}" title="${esc(tit)}">${rot}</button>`;
      const raiz = document.createElement('div'); raiz.className = 'ofc-dw';
      const arq = (a.novo ? B('novo', '🗋', 'Novo documento') : '') + (a.abrir ? B('abrir', '📂', 'Abrir…') : '') + (a.salvar ? B('salvar', '💾', 'Salvar (Ctrl+S)') : '') + (a.imprimir ? B('imprimir', '🖨️', 'Imprimir') : '') + (a.extras || []).map((x, i) => B('extra' + i, x.rotulo, x.titulo || x.rotulo)).join('');
      const formas = Object.keys(C.FORMAS).map((k) => `<option value="${k}">${C.FORMAS[k].icone} ${esc(C.FORMAS[k].rotulo)}</option>`).join('');
      raiz.innerHTML = `<div class="ofc-bar">${arq}${arq ? '<span class="ofc-sep"></span>' : ''}${B('desfazer', '↶', 'Desfazer (Ctrl+Z)')}${B('refazer', '↷', 'Refazer (Ctrl+Y)')}<span class="ofc-sep"></span>
        <select data-a="bloco" title="Estilo do parágrafo"><option value="p">Normal</option><option value="h1">Título 1</option><option value="h2">Título 2</option><option value="h3">Título 3</option><option value="blockquote">Citação</option></select>
        <select data-a="fonte" title="Fonte">${Object.keys(C.FONTES).map((f) => `<option>${esc(f)}</option>`).join('')}</select>
        <input type="number" data-a="tam" min="4" max="999" step="0.5" style="width:56px" title="Tamanho da letra (pt) — digite qualquer valor">
        ${B('b', '<b>N</b>', 'Negrito (Ctrl+B)')}${B('i', '<i>I</i>', 'Itálico (Ctrl+I)')}${B('u', '<u>S</u>', 'Sublinhado (Ctrl+U)')}${B('s', '<s>T</s>', 'Tachado')}
        <span class="ofc-rot">A</span><input type="color" data-a="cor" value="#c00000" title="Cor da letra"><span class="ofc-rot">🖍</span><input type="color" data-a="marca" value="#ffff00" title="Cor de realce (marca-texto)">${B('semmarca', '⌫', 'Tirar o realce')}
        <span class="ofc-sep"></span>${B('esq', '⯇', 'Alinhar à esquerda')}${B('cen', '≡', 'Centralizar')}${B('dir', '⯈', 'Alinhar à direita')}${B('jus', '☰', 'Justificar')}
        <span class="ofc-sep"></span>${B('ul', '•', 'Lista com marcadores')}${B('ol', '1.', 'Lista numerada')}${B('recuoMenos', '⇤', 'Diminuir recuo')}${B('recuoMais', '⇥', 'Aumentar recuo')}${B('hr', '―', 'Linha horizontal')}${B('quebra', '⤓', 'Quebra de página')}</div>
        <div class="ofc-bar"><span class="ofc-rot">Inserir</span>${B('img', '🖼️ Imagem', 'Inserir imagem do dispositivo')}${B('tab', '▦ Tabela', 'Inserir tabela (linhas × colunas)')}
        <select data-a="forma" title="Inserir forma (seta, retângulo, círculo, caixa de texto…)"><option value="">◇ Forma…</option>${formas}</select>
        <span class="ofc-sep"></span><span class="ofc-rot">Página</span><select data-a="formato" title="Formato da folha">${Object.keys(C.FORMATOS).map((k) => `<option value="${k}">${esc(C.FORMATOS[k].rotulo)}</option>`).join('')}<option value="personalizado">Personalizado…</option></select>
        <select data-a="orient" title="Orientação"><option value="retrato">Retrato</option><option value="paisagem">Paisagem</option></select>
        <span class="ofc-rot">L×A</span><input type="number" data-a="pl" min="20" max="5000" step="0.1" style="width:62px" title="Largura da folha (mm)"><input type="number" data-a="pa" min="20" max="5000" step="0.1" style="width:62px" title="Altura da folha (mm)">
        <span class="ofc-rot">Margem</span><input type="number" data-a="marg" min="0" max="200" step="0.5" style="width:50px" title="Margens (mm)">
        <span class="ofc-rot">Fundo</span><input type="color" data-a="pfundo" title="Cor da folha">
        <span class="ofc-sep"></span><select data-a="zoom" title="Zoom">${[0.5, 0.75, 1, 1.25, 1.5, 2].map((z) => `<option value="${z}">${Math.round(z * 100)}%</option>`).join('')}</select>${B('ver', '👁 Visualizar', 'Visualizar as páginas como serão impressas/gravadas na textura')}</div>
        <div class="ofc-bar ofc-ctx" data-ctx="tabela"><b class="t">Tabela</b>${B('tLinAcima', '+ linha ↑', 'Inserir linha acima')}${B('tLinAbaixo', '+ linha ↓', 'Inserir linha abaixo')}${B('tColEsq', '+ col ←', 'Inserir coluna à esquerda')}${B('tColDir', '+ col →', 'Inserir coluna à direita')}${B('tExcLin', '− linha', 'Excluir linha')}${B('tExcCol', '− coluna', 'Excluir coluna')}
          <span class="ofc-sep"></span>${B('tMesclar', '⊞ Mesclar', 'Mesclar as células selecionadas (arraste sobre as células para selecionar)')}${B('tDesmesclar', '⊟ Desfazer mescla', 'Desfazer a mesclagem da célula')}
          <span class="ofc-rot">Fundo</span><input type="color" data-a="tFundo" value="#dbe6f6" title="Cor de fundo das células selecionadas">${B('tSemFundo', '⌫', 'Sem cor de fundo')}
          ${B('tVTop', '⤒', 'Alinhar em cima')}${B('tVMeio', '↕', 'Centralizar na vertical')}${B('tVBaixo', '⤓', 'Alinhar embaixo')}
          <span class="ofc-rot">Borda</span><input type="color" data-a="tBorda" value="#000000" title="Cor da borda">${B('tSemBorda', '▢̸', 'Sem borda (só a linha guia tracejada no editor)')}
          <span class="ofc-rot">Larguras</span><input type="text" data-a="tLarg" style="width:90px" title="Proporção das colunas, separada por ponto e vírgula (ex.: 1;2;1)">${B('tExcluir', '🗑', 'Excluir a tabela')}</div>
        <div class="ofc-bar ofc-ctx" data-ctx="img"><b class="t">Imagem</b><span class="ofc-rot">Largura (mm)</span><input type="number" data-a="iLarg" min="5" max="2000" step="1" style="width:64px">${B('iEsq', '⯇', 'À esquerda')}${B('iCen', '≡', 'Centralizada')}${B('iDir', '⯈', 'À direita')}${B('iExcluir', '🗑', 'Excluir a imagem')}</div>
        <div class="ofc-bar ofc-ctx" data-ctx="forma"><b class="t">Forma</b><span class="ofc-rot">Preench.</span><input type="color" data-a="fPre">${B('fSemPre', '⌫', 'Sem preenchimento')}<span class="ofc-rot">Contorno</span><input type="color" data-a="fCon">${B('fSemCon', '⌫', 'Sem contorno')}
          <input type="number" data-a="fEsp" min="0" max="50" step="0.1" style="width:48px" title="Espessura do contorno (mm)"><span class="ofc-rot">Texto</span><input type="text" data-a="fTx" style="width:130px" title="Texto dentro da forma"><input type="color" data-a="fTxCor" title="Cor do texto"><input type="number" data-a="fTxTam" min="4" max="999" step="1" style="width:50px" title="Tamanho do texto (pt)">${B('fTxN', '<b>N</b>', 'Texto em negrito')}
          <span class="ofc-rot">Giro</span><input type="number" data-a="fRot" min="-360" max="360" step="1" style="width:52px" title="Rotação (graus)"><span class="ofc-rot">L×A</span><input type="number" data-a="fW" min="1" step="0.5" style="width:54px" title="Largura (mm)"><input type="number" data-a="fH" min="0.01" step="0.5" style="width:54px" title="Altura (mm)">
          <span class="ofc-rot">Âncora</span><select data-a="fAnc" title="Como a forma acompanha o texto"><option value="texto">Alinhado ao texto</option><option value="paragrafo">Ancorado no parágrafo</option><option value="pagina">Fixo na página</option></select>
          <select data-a="fQue" title="Quebra de texto ao redor da forma"><option value="quadrado">Quebra: quadrado</option><option value="frente">Na frente do texto</option><option value="atras">Atrás do texto</option></select>
          ${B('fFrente', '⬆', 'Trazer para a frente')}${B('fTras', '⬇', 'Enviar para trás')}${B('fDup', '⧉', 'Duplicar')}${B('fExc', '🗑', 'Excluir a forma (Delete)')}</div>
        <div class="ofc-dw-fundo"><div class="ofc-dw-escala"><div class="ofc-dw-folha"><div class="ofc-dw-folhas"></div><div class="ofc-dw-camada atras"></div><div class="ofc-dw-pag" contenteditable="true" spellcheck="false"></div><div class="ofc-dw-camada frente"></div></div></div></div>
        <div class="ofc-st"></div>`;
      el.appendChild(raiz);
      const q = (s) => raiz.querySelector(s);
      this.ui = { el, raiz, ed: q('.ofc-dw-pag'), folha: q('.ofc-dw-folha'), escala: q('.ofc-dw-escala'), folhas: q('.ofc-dw-folhas'), camFrente: q('.ofc-dw-camada.frente'), camAtras: q('.ofc-dw-camada.atras'), fundo: q('.ofc-dw-fundo'), st: q('.ofc-st'), bar: (k) => raiz.querySelector(`[data-a="${k}"]`) };
      this._escreverUI(); this._ligarUI(); this._status();
      try { if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (this.ui) this._repaginar(); }); } catch (e) { /* ignora */ }
      this.desf.length = 0; this.ref.length = 0; this._estadoAtual = this._estado();
      return this;
    }
    desmontar() { if (!this.ui) return; this._lerUI(); (this._limpar || []).forEach((f) => f()); this._limpar = []; try { this.ui.raiz.remove(); } catch (e) { /* ignora */ } this.ui = null; }
    focar() { if (this.ui) this.ui.ed.focus(); }
    _aplicarPagina() {
      const U = this.ui; if (!U) return; const p = this.doc.pagina, m = p.margens, e = this.doc.estilo;
      U.folha.style.width = p.largura + 'mm'; estiloPagina(U.ed, this.doc);   /* [254ª] folhas reais: ver _repaginar/_folhas */
      const b = U.bar; b('formato').value = C.FORMATOS[p.formato] ? p.formato : 'personalizado'; b('orient').value = p.orientacao === 'paisagem' ? 'paisagem' : 'retrato';
      if (!b('tam').value) b('tam').value = e.tam || 12;
      b('pl').value = p.largura; b('pa').value = p.altura; b('marg').value = m.esq; b('pfundo').value = C.corHex(p.fundo, '#ffffff') || '#ffffff'; b('zoom').value = String(this.zoom);
    }
    // ─────────── seleção e comandos ───────────
    _sel() { return C.selecaoDe(this.ui.ed); }
    _guardarSel() { const s = this._sel(); if (s && s.rangeCount) { const r = s.getRangeAt(0); if (this.ui.ed.contains(r.commonAncestorContainer)) this._range = r.cloneRange(); } }
    /** Volta a seleção guardada só quando o foco saiu da folha (caixa de fonte/tamanho, cor…); com o cursor na folha, a seleção atual vale
     *  (a guardada pelo selectionchange pode estar atrasada em relação à digitação). */
    _restaurarSel() {
      const s = this._sel(), ed = this.ui.ed;
      const dentro = s && s.rangeCount && ed.contains(s.getRangeAt(0).commonAncestorContainer);
      const ativo = ed.getRootNode().activeElement === ed || document.activeElement === ed;
      if (dentro && ativo) return;
      ed.focus(); if (this._range && s) { try { s.removeAllRanges(); s.addRange(this._range); } catch (e) { /* ignora */ } }
    }
    _cmd(k, v, css) { this._restaurarSel(); despaginar(this.ui.ed); try { document.execCommand('styleWithCSS', false, css !== false); document.execCommand(k, false, v == null ? null : v); } catch (e) { /* ignora */ } this._normalizarFont(); this._repaginar(); this._guardarSel(); this._registrar(); this._mudou(); this._refletir(); }
    /** Tamanho e fonte: o execCommand marca com <font size=7>/<font face=marca> e a marca vira <span> com o valor exato (pt / família). */
    _normalizarFont() {
      const U = this.ui; if (!U) return;
      U.ed.querySelectorAll('font[size="7"]').forEach((f) => { const sp = document.createElement('span'); sp.style.fontSize = (this._ultTam || 12) + 'pt'; while (f.firstChild) sp.appendChild(f.firstChild); sp.querySelectorAll('[style*="font-size"]').forEach((x) => { x.style.fontSize = ''; }); f.replaceWith(sp); });
      U.ed.querySelectorAll('font[face="' + MARCA_FONTE + '"]').forEach((f) => { const sp = document.createElement('span'); sp.style.fontFamily = C.pilhaFonte(this._ultFonte || 'Arial'); while (f.firstChild) sp.appendChild(f.firstChild); sp.querySelectorAll('[style*="font-family"]').forEach((x) => { x.style.fontFamily = ''; }); f.replaceWith(sp); });
      U.ed.querySelectorAll('span[style*="' + MARCA_FONTE + '"]').forEach((sp) => { sp.style.fontFamily = C.pilhaFonte(this._ultFonte || 'Arial'); });
    }
    _blocoAtual() { const s = this._sel(); let n = s && s.anchorNode; if (!n || !this.ui.ed.contains(n)) n = this._range && this._range.startContainer; while (n && n !== this.ui.ed && !(n.nodeType === 1 && /^(P|H1|H2|H3|H4|H5|H6|BLOCKQUOTE|LI|DIV|TD|TH)$/.test(n.tagName))) n = n.parentNode; return n && n !== this.ui.ed ? n : null; }
    _blocosSel() {
      const s = this._sel(); const r = (s && s.rangeCount && this.ui.ed.contains(s.getRangeAt(0).commonAncestorContainer)) ? s.getRangeAt(0) : this._range; if (!r) return [];
      const todos = Array.from(this.ui.ed.querySelectorAll('p,h1,h2,h3,blockquote,li,td,th')).filter((b) => { if (b.closest('.ofc-pg')) return false; try { return r.intersectsNode(b); } catch (e) { return false; } });
      return todos.filter((b) => !todos.some((x) => x !== b && b.contains(x) && x.tagName !== 'LI')).filter((b) => !(b.tagName === 'TD' && b.querySelector('p')));
    }
    _tdAtual() { const s = this._sel(); let n = (s && s.anchorNode && this.ui.ed.contains(s.anchorNode)) ? s.anchorNode : this._range && this._range.startContainer; while (n && n !== this.ui.ed) { if (n.nodeType === 1 && (n.tagName === 'TD' || n.tagName === 'TH')) return n; n = n.parentNode; } return null; }
    _refletir() {
      const U = this.ui; if (!U) return; const s = this._sel(); let n = s && s.anchorNode; if (!n || !U.ed.contains(n)) return; if (n.nodeType === 3) n = n.parentNode;
      let cs; try { cs = getComputedStyle(n); } catch (e) { return; }
      const b = U.bar, on = (k, v) => { const el = b(k); if (el) el.classList.toggle('on', !!v); };
      on('b', +cs.fontWeight >= 600 || cs.fontWeight === 'bold'); on('i', cs.fontStyle === 'italic');
      let u = false, st = false; for (let x = n; x && x !== U.ed; x = x.parentNode) { const t = x.nodeType === 1 ? (getComputedStyle(x).textDecorationLine || '') : ''; if (/underline/.test(t)) u = true; if (/line-through/.test(t)) st = true; } on('u', u); on('s', st);
      const tam = Math.round(parseFloat(cs.fontSize) * 0.75 * 2) / 2; const ti = b('tam'); if (ti && U.raiz.getRootNode().activeElement !== ti && document.activeElement !== ti) ti.value = tam;
      const fn = C.nomeFonte(cs.fontFamily); if (C.FONTES[fn]) b('fonte').value = fn;
      const bl = this._blocoAtual(); if (bl) { const al = getComputedStyle(bl).textAlign; on('esq', al === 'left' || al === 'start'); on('cen', al === 'center'); on('dir', al === 'right' || al === 'end'); on('jus', al === 'justify'); const t = bl.tagName; b('bloco').value = /^H[123]$/.test(t) ? t.toLowerCase() : t === 'BLOCKQUOTE' ? 'blockquote' : 'p'; }
      this._contexto();
    }
    _contexto() {
      const U = this.ui; const td = this._tdAtual(), vis = (k, v) => { const e = U.raiz.querySelector(`[data-ctx="${k}"]`); if (e) e.classList.toggle('vis', !!v); };
      vis('tabela', !!td || !!U.ed.querySelector('td.ofc-cel-sel')); vis('img', !!this._img); vis('forma', this.formaSel >= 0 && !!this.doc.formas[this.formaSel]);
      if (td) { const tb = td.closest('table'); const fr = JSON.parse(tb.getAttribute('data-larguras') || '[]'); const i = U.bar('tLarg'); if (i !== U.raiz.getRootNode().activeElement) i.value = fr.join(';'); }
      if (this._img) U.bar('iLarg').value = Math.round(mmDeImg(this._img));
      const f = this.doc.formas[this.formaSel];
      if (f) { const B2 = U.bar; B2('fPre').value = C.corHex(f.preench, '#2f6fd6') || '#2f6fd6'; B2('fCon').value = C.corHex(f.contorno, '#1d2330') || '#1d2330'; B2('fEsp').value = C.num(f.esp, 0.5); const at = U.raiz.getRootNode().activeElement; if (B2('fTx') !== at) B2('fTx').value = f.texto || ''; B2('fTxCor').value = C.corHex(f.textoCor, '#111111') || '#111111'; B2('fTxTam').value = C.num(f.textoTam, 14); B2('fTxN').classList.toggle('on', !!f.textoNegrito); B2('fRot').value = C.num(f.rot, 0); B2('fW').value = +C.num(f.w, 10).toFixed(2); B2('fH').value = +C.num(f.h, 10).toFixed(2); B2('fAnc').value = f.ancora || 'pagina'; B2('fQue').value = f.quebra || 'frente'; B2('fQue').disabled = f.ancora === 'texto'; }
    }
    _status() {
      const U = this.ui; if (!U) return; const t = U.ed.textContent.trim(), pal = t ? t.split(/\s+/).length : 0, p = this.doc.pagina;
      const pags = this.nPaginas || 1;   /* [254ª] a mesma conta da "Visualizar", da impressão e da textura */
      U.st.innerHTML = `<span>Página(s): <b>${pags}</b></span><span>${pal} palavra(s) · ${t.length} caractere(s)</span><span>${esc((C.FORMATOS[p.formato] || {}).rotulo || (p.largura + ' × ' + p.altura + ' mm'))}</span><span>${(this.doc.formas || []).length} forma(s)</span>`;
    }
    _aviso(t) { if (this.ui) this.ui.st.innerHTML = '<b style="color:#b45309">' + esc(t) + '</b>'; }
    _comSnap(fn) { this._snap(); despaginar(this.ui.ed); fn(); this._normalizarFont(); this._repaginar(); this._estadoAtual = this._estado(); this._mudou(); this._refletir(); }
    // ─────────── tabelas ───────────
    _selCels() { return Array.from(this.ui.ed.querySelectorAll('td.ofc-cel-sel,th.ofc-cel-sel')); }
    _limparSelCels() { this.ui.ed.querySelectorAll('.ofc-cel-sel').forEach((x) => x.classList.remove('ofc-cel-sel')); }
    _acaoTabela(id) {
      const td = this._tdAtual() || this._selCels()[0]; if (!td) { this._aviso('Coloque o cursor numa célula da tabela.'); return; }
      const tb = td.closest('table'), G = gradeDOM(tb), qd = G.cels.find((x) => x.td === td); if (!qd) return;
      const sel = this._selCels(); const alvo = sel.length ? sel : [td];
      this._comSnap(() => {
        if (id === 'tLinAcima') Tabela.inserirLinha(tb, qd.r); else if (id === 'tLinAbaixo') Tabela.inserirLinha(tb, qd.r + qd.rs);
        else if (id === 'tColEsq') Tabela.inserirColuna(tb, qd.c); else if (id === 'tColDir') Tabela.inserirColuna(tb, qd.c + qd.cs);
        else if (id === 'tExcLin') Tabela.excluirLinha(tb, qd.r); else if (id === 'tExcCol') Tabela.excluirColuna(tb, qd.c);
        else if (id === 'tMesclar') {
          const qs = G.cels.filter((x) => alvo.indexOf(x.td) >= 0); if (qs.length < 2) { this._aviso('Arraste sobre duas ou mais células para selecioná-las e então clique em Mesclar.'); return; }
          Tabela.mesclar(tb, { r0: Math.min(...qs.map((x) => x.r)), c0: Math.min(...qs.map((x) => x.c)), r1: Math.max(...qs.map((x) => x.r + x.rs - 1)), c1: Math.max(...qs.map((x) => x.c + x.cs - 1)) }); this._limparSelCels();
        } else if (id === 'tDesmesclar') { if (!Tabela.desmesclar(tb, td)) this._aviso('Esta célula não está mesclada.'); }
        else if (id === 'tSemFundo') alvo.forEach((x) => { x.style.backgroundColor = ''; });
        else if (id === 'tVTop' || id === 'tVMeio' || id === 'tVBaixo') alvo.forEach((x) => { x.style.verticalAlign = { tVTop: '', tVMeio: 'middle', tVBaixo: 'bottom' }[id]; });
        else if (id === 'tSemBorda') { tb.setAttribute('data-borda', 'nenhuma'); tb.querySelectorAll('td,th').forEach((x) => { x.style.borderColor = ''; }); }
        else if (id === 'tExcluir') tb.remove();
      });
    }
    // ─────────── formas ───────────
    // ─────────── [254ª] páginas reais ───────────
    /** Tira os espaçadores, ajusta âncoras e repagina; depois redesenha folhas e formas. Chamado a cada edição (input) e comando. */
    _repaginar() {
      const U = this.ui; if (!U || this._compondo) return;
      const ed = U.ed, guarda = this._guardaSel(); despaginar(ed); this._sincronizarSpans();
      const M = medidor(ed); aplicarAncoras(ed, this.doc, M);
      this.nPaginas = paginar(ed, this.doc, M); this._paginado = true;
      this._folhas(); this._desenharFormas(); this._status(); guarda();
    }
    /**
     * [254ª] O cursor segue o texto enquanto os espaçadores entram e saem (o Range clonado é "vivo": acompanha as mudanças do DOM). No Shadow DOM
     * do PC simulado o Chrome às vezes solta a seleção fora da folha depois dessas mudanças; aí ela volta para o Range guardado.
     */
    _guardaSel() {
      const ed = this.ui.ed, s = this._sel(); let rg = null;
      try { if (s && s.rangeCount) { const r0 = s.getRangeAt(0); if (ed.contains(r0.startContainer) && ed.contains(r0.endContainer)) rg = r0.cloneRange(); } } catch (e) { rg = null; }
      return () => {
        if (!rg || !this.ui) return; const s2 = this._sel(); if (!s2) return;
        let ok = false; try { if (s2.rangeCount) { const r2 = s2.getRangeAt(0); ok = ed.contains(r2.startContainer) && ed.contains(r2.endContainer); } } catch (e) { ok = false; }
        if (!ok && ed.contains(rg.startContainer)) { try { s2.removeAllRanges(); s2.addRange(rg); } catch (e) { /* ignora */ } }
      };
    }
    _despaginarUI() { if (!this.ui) return; const guarda = this._guardaSel(); despaginar(this.ui.ed); guarda(); this._paginado = false; cancelAnimationFrame(this._rafPg); this._rafPg = requestAnimationFrame(() => { if (this.ui && !this._paginado && !this._compondo) this._repaginar(); }); }
    /** Folhas brancas atrás do texto (uma por página, com vão entre elas) e o tamanho da área com zoom. */
    _folhas() {
      const U = this.ui, G = geometria(this.doc), P = G.H + G.VAO, n = this.nPaginas || 1, tot = n * P - G.VAO, z = this.zoom || 1, fundo = this.doc.pagina.fundo || '#ffffff';
      let h = ''; for (let k = 0; k < n; k++) h += `<div style="top:${k * P}px;height:${G.H}px;background:${esc(fundo)}"><i>Página ${k + 1} de ${n}</i></div>`;
      if (U.folhas._sig !== h) { U.folhas.innerHTML = h; U.folhas._sig = h; }
      U.ed.style.minHeight = tot + 'px';
      Object.assign(U.folha.style, { width: G.W + 'px', height: tot + 'px', transform: z === 1 ? '' : 'scale(' + z + ')' });
      Object.assign(U.escala.style, { width: (G.W * z) + 'px', height: (tot * z + 14) + 'px' });
    }
    /** Marcadores de âncora e formas na linha conferem com as formas do modelo (tamanho, quebra, desenho); órfãos saem. */
    _sincronizarSpans() {
      const ed = this.ui.ed, F = new Map(this.doc.formas.map((f) => [f.id, f])), sel = this.doc.formas[this.formaSel];
      ed.querySelectorAll('.ofc-ancora[data-fid],.ofc-fm-in[data-fid]').forEach((sp) => {
        const f = F.get(sp.dataset.fid); if (!f || f.ancora === 'pagina') { sp.remove(); return; }
        const inline = sp.classList.contains('ofc-fm-in'), querInline = f.ancora === 'texto';
        const sig = JSON.stringify([f.ancora, f.quebra, f.w, f.h, f.y, f.tipo, f.preench, f.contorno, f.esp, f.texto, f.textoCor, f.textoTam, f.textoNegrito, f.src, f.rot]);
        let el = sp;
        if (inline !== querInline || sp.dataset.sig !== sig) { el = criarDeHTML(querInline ? htmlInline(f) : htmlAncora(f)); el.dataset.sig = sig; sp.replaceWith(el); }
        if (querInline) el.classList.toggle('sel', f === sel);
      });
    }
    _desenharFormas() {
      const U = this.ui; if (!U) return; U.camFrente.innerHTML = ''; U.camAtras.innerHTML = '';
      const M = medidor(U.ed), pos = posicoesFormas(U.ed, this.doc, M), sel = this.doc.formas[this.formaSel];
      U.ed.querySelectorAll('.ofc-fm-in').forEach((sp) => sp.classList.toggle('sel', !!sel && sp.dataset.fid === sel.id));
      (this.doc.formas || []).forEach((f, i) => {
        if (f.ancora === 'texto') return; const p = pos.get(f.id); if (!p) return;
        const d = document.createElement('div'); d.className = 'ofc-fm' + (f === sel ? ' sel' : ''); d.dataset.i = i;
        const hd = Math.max(p.h, C.ehTraco(f.tipo) ? 2 * PX : 0.01);
        Object.assign(d.style, { left: p.left + 'px', top: (p.top - (hd - p.h) / 2) + 'px', width: p.w + 'px', height: hd + 'px', transform: 'rotate(' + C.num(f.rot, 0) + 'deg)' });
        d.innerHTML = svgForma(f) + '<i class="al" title="Redimensionar"></i><i class="gi" title="Girar"></i>';
        (f.quebra === 'atras' ? U.camAtras : U.camFrente).appendChild(d);
        if (f === sel && f.ancora === 'paragrafo') {   /* ⚓ no parágrafo da âncora, na margem esquerda */
          const sp = U.ed.querySelector('[data-fid="' + f.id + '"]'), b = sp && blocoDe(sp, U.ed);
          if (b) { const r = M.rel(b.getBoundingClientRect()), a = document.createElement('b'); a.className = 'ofc-anc'; a.textContent = '⚓'; a.title = 'Parágrafo da âncora'; Object.assign(a.style, { left: Math.max(0, r.left - 16) + 'px', top: r.top + 'px' }); U.camFrente.appendChild(a); }
        }
      });
      this._contexto();
    }
    /** Âncora no parágrafo que está na altura `top` (px CSS); x/y passam a ser relativos a ele. */
    _reancorar(f, left, top) {
      const ed = this.ui.ed;
      const blocos = Array.from(ed.querySelectorAll('p,h1,h2,h3,blockquote,li')).filter((b) => !b.closest('.ofc-pg') && !b.closest('td,th'));
      let M = medidor(ed), alvo = null, melhor = -Infinity;
      blocos.forEach((b) => { const r = M.rel(b.getBoundingClientRect()); if (r.top <= top + 0.5 && r.top > melhor) { melhor = r.top; alvo = b; } });
      if (!alvo) alvo = blocos[0]; if (!alvo) return false;
      let sp = ed.querySelector('[data-fid="' + f.id + '"]');
      if (!sp || blocoDe(sp, ed) !== alvo || sp.classList.contains('ofc-fm-in')) { if (sp) sp.remove(); sp = criarDeHTML(htmlAncora(f)); alvo.insertBefore(sp, alvo.firstChild); }
      M = medidor(ed); const r = M.rel(alvo.getBoundingClientRect()), cs = getComputedStyle(alvo);
      f.y = +((top - (r.top + parseFloat(cs.paddingTop) + parseFloat(cs.borderTopWidth))) / PX).toFixed(2); f.x = +(left / PX).toFixed(2);
      return true;
    }
    /** Troca a âncora mantendo a forma onde ela está. */
    _mudarAncora(f, nova) {
      const U = this.ui; if (!U || !f || f.ancora === nova) return;
      const ed = U.ed, G = geometria(this.doc), P = G.H + G.VAO; const p = posicoesFormas(ed, this.doc, medidor(ed)).get(f.id) || { left: C.num(f.x, 0) * PX, top: 0 };
      this._snap();
      const sp = ed.querySelector('[data-fid="' + f.id + '"]'), blk = sp ? blocoDe(sp, ed) : null;
      /* (a reancoragem mede os parágrafos na paginação atual — a mesma de `p`; os espaçadores só saem depois, no _repaginar) */
      if (nova === 'pagina') { if (sp) sp.remove(); const pg = Math.max(0, Math.floor((p.top + 0.5) / P)); f.ancora = 'pagina'; f.pg = pg; f.x = +(p.left / PX).toFixed(2); f.y = +((p.top - pg * P) / PX).toFixed(2); }
      else if (nova === 'texto') { if (sp) sp.remove(); f.ancora = 'texto'; const b = blk || this._blocoAtual() || ed.querySelector('p,h1,h2,h3,li') || ed; b.insertBefore(criarDeHTML(htmlInline(f)), b.firstChild); }
      else { if (sp && sp.classList.contains('ofc-fm-in')) sp.remove(); f.ancora = 'paragrafo'; this._reancorar(f, p.left, p.top); }
      this._repaginar(); this._estadoAtual = this._estado(); this._mudou();
    }
    _mmPorPx() { const r = this.ui.folha.getBoundingClientRect(); return this.doc.pagina.largura / Math.max(1, r.width); }
    _mudarForma(patch, semSnap) { const f = this.doc.formas[this.formaSel]; if (!f) return; if (!semSnap) this._snap(); Object.assign(f, patch); this._repaginar(); this._estadoAtual = this._estado(); this._mudou(); }
    // ─────────── imagem ───────────
    async _inserirImagem() {
      const f = await C.escolherArquivo('image/*'); if (!f) return;
      let url; try { url = await C.imagemParaDataURL(f, 1600); } catch (e) { this._aviso('Não foi possível ler a imagem.'); return; }
      const im = await C.carregarImagem(url); const p = this.doc.pagina; const larg = p.largura - p.margens.esq - p.margens.dir;
      let w = Math.min(larg, im ? (im.naturalWidth / C.PX_MM) : 80); if (im && im.naturalHeight / C.PX_MM * w / (im.naturalWidth / C.PX_MM) > p.altura * 0.8) w = (p.altura * 0.8) * im.naturalWidth / im.naturalHeight;
      this._snap(); this._restaurarSel(); despaginar(this.ui.ed);
      try { document.execCommand('insertHTML', false, `<p style="text-align:center"><img src="${url}" style="width:${Math.round(w)}mm"></p><p><br></p>`); } catch (e) { this.ui.ed.insertAdjacentHTML('beforeend', `<p style="text-align:center"><img src="${url}" style="width:${Math.round(w)}mm"></p>`); }
      this._repaginar(); this._estadoAtual = this._estado(); this._mudou();
    }
    _popTabela(bt) {
      const U = this.ui; const ja = U.raiz.querySelector('.ofc-pop'); if (ja) { ja.remove(); return; }
      const pop = document.createElement('div'); pop.className = 'ofc-pop'; const r0 = bt.getBoundingClientRect(), rr = U.raiz.getBoundingClientRect(), k = C.escalaDe(U.raiz);
      pop.style.left = ((r0.left - rr.left) / k) + 'px'; pop.style.top = ((r0.bottom - rr.top) / k + 2) + 'px';
      let cel = ''; for (let r = 0; r < 8; r++) for (let c = 0; c < 10; c++) cel += `<i data-r="${r}" data-c="${c}"></i>`;
      pop.innerHTML = `<div>Escolha linhas × colunas: <b class="dim">0 × 0</b></div><div class="gr">${cel}</div><label><input type="checkbox" class="cab" checked> 1ª linha como cabeçalho</label><div><button type="button" class="nao">Cancelar</button></div>`;
      U.raiz.appendChild(pop);
      const marcar = (R, Cc) => { pop.querySelectorAll('i').forEach((i) => i.classList.toggle('on', +i.dataset.r <= R && +i.dataset.c <= Cc)); pop.querySelector('.dim').textContent = (R + 1) + ' × ' + (Cc + 1); };
      pop.addEventListener('mouseover', (e) => { const i = e.target.closest('i[data-r]'); if (i) marcar(+i.dataset.r, +i.dataset.c); });
      pop.addEventListener('mousedown', (e) => e.preventDefault());
      pop.addEventListener('click', (e) => {
        if (e.target.closest('.nao')) { pop.remove(); return; }
        const i = e.target.closest('i[data-r]'); if (!i) return; const cab = pop.querySelector('.cab').checked; pop.remove();
        this._snap(); this._restaurarSel(); despaginar(U.ed);
        const h = Tabela.nova(+i.dataset.r + 1, +i.dataset.c + 1, { cabecalho: cab });
        try { document.execCommand('insertHTML', false, h); } catch (er) { U.ed.insertAdjacentHTML('beforeend', h); }
        this._repaginar(); this._estadoAtual = this._estado(); this._mudou();
      });
    }
    async visualizar() {
      const U = this.ui; if (!U || !window.OfficeTextureEngine) return; const doc = this.getDocumento();
      const ov = document.createElement('div'); ov.className = 'ofc-prev'; ov.innerHTML = '<div class="cab"><b>Visualização (como fica impresso e na textura)</b><button type="button" class="fe">✕ Fechar</button></div><div class="carr" style="color:#cbd5e1">Desenhando…</div>';
      U.raiz.appendChild(ov); ov.querySelector('.fe').onclick = () => ov.remove();
      const E = new window.OfficeTextureEngine(); const p1 = await E.paginaDocumento(doc, 1100, 0); ov.querySelector('.carr').remove();
      for (let n = 0; n < p1.paginas; n++) { const r = n ? await E.paginaDocumento(doc, 1100, n) : p1; const im = document.createElement('img'); im.src = r.canvas.toDataURL('image/png'); im.title = 'Página ' + (n + 1) + ' de ' + p1.paginas; ov.appendChild(im); }
    }
    // ─────────── eventos ───────────
    _ligarUI() {
      const U = this.ui, ed = U.ed, raiz = U.raiz; this._limpar = [];
      const parar = (e) => e.stopPropagation(); ['keydown', 'keyup', 'keypress'].forEach((ev) => raiz.addEventListener(ev, parar));
      const selCh = () => { if (!this.ui) return; const s = this._sel(); if (s && s.anchorNode && ed.contains(s.anchorNode)) { this._guardarSel(); this._refletir(); } };
      document.addEventListener('selectionchange', selCh); this._limpar.push(() => document.removeEventListener('selectionchange', selCh));
      /* [254ª] páginas reais: os espaçadores saem antes de cada edição (a tecla age no texto de verdade, inclusive Enter/Backspace na fronteira
         de página) e o paginador os recoloca logo depois, no mesmo quadro */
      ed.addEventListener('beforeinput', (e) => {
        /* cursor antes da edição, num Range "vivo" — no Shadow DOM do PC simulado o Chrome às vezes larga a seleção fora da folha depois de
           inserir texto; aí ela volta para o fim do texto inserido */
        try { const s = this._sel(); this._rgAntes = s && s.rangeCount && ed.contains(s.getRangeAt(0).startContainer) ? s.getRangeAt(0).cloneRange() : null; } catch (er) { this._rgAntes = null; }
        if (!e.isComposing && !this._compondo) this._despaginarUI();
      });
      ed.addEventListener('input', (e) => {
        const rg = this._rgAntes; this._rgAntes = null;
        if (rg) {
          const s = this._sel(); let fora = true; try { fora = !(s && s.rangeCount && ed.contains(s.getRangeAt(0).startContainer)); } catch (er) { fora = true; }
          if (fora && s && ed.contains(rg.startContainer)) {
            try {
              let c = rg.startContainer, o = rg.startOffset;
              if (c.nodeType === 1) { const n = c.childNodes[o]; if (n && n.nodeType === 3) { c = n; o = 0; } }   /* texto novo num parágrafo vazio */
              if (e.inputType === 'insertText' && e.data && c.nodeType === 3) o = Math.min(c.length, o + e.data.length);
              rg.setStart(c, o); rg.collapse(true); s.removeAllRanges(); s.addRange(rg);
            } catch (er) { /* ignora */ }
          }
        }
        this._normalizarFont(); this._repaginar(); clearTimeout(this._tReg); this._tReg = setTimeout(() => this._registrar(), 450); this._mudou(); });
      ed.addEventListener('compositionstart', () => { this._compondo = true; despaginar(ed); });
      ed.addEventListener('compositionend', () => { this._compondo = false; this._repaginar(); });
      ed.addEventListener('load', () => { if (this.ui) this._repaginar(); }, true);
      const copiar = (e, cortar) => {
        const s = this._sel(); if (!s || !s.rangeCount || !e.clipboardData) return; const r = s.getRangeAt(0); if (!ed.contains(r.commonAncestorContainer)) return;
        const div = document.createElement('div'); div.appendChild(r.cloneContents()); div.querySelectorAll('.ofc-pg').forEach((x) => x.remove());
        e.clipboardData.setData('text/html', div.innerHTML); e.clipboardData.setData('text/plain', div.textContent.replace(/​/g, '')); e.preventDefault();
        if (cortar) { this._snap(); despaginar(ed); try { document.execCommand('delete'); } catch (er) { /* ignora */ } this._repaginar(); this._estadoAtual = this._estado(); this._mudou(); }
      };
      ed.addEventListener('copy', (e) => copiar(e, false)); ed.addEventListener('cut', (e) => copiar(e, true));
      ed.addEventListener('keydown', (e) => {
        const ctrl = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
        if (ctrl && k === 'z' && !e.shiftKey) { e.preventDefault(); this.desfazer(); return; }
        if (ctrl && (k === 'y' || (k === 'z' && e.shiftKey))) { e.preventDefault(); this.refazer(); return; }
        if (ctrl && k === 's') { e.preventDefault(); const a = this.opc.acoes || {}; if (a.salvar) a.salvar(this); return; }
        if (ctrl && (k === 'b' || k === 'i' || k === 'u')) { e.preventDefault(); this._cmd({ b: 'bold', i: 'italic', u: 'underline' }[k], null, false); return; }
        if (e.key === 'Tab') { e.preventDefault(); const li = this._blocoAtual(); if (li && li.tagName === 'LI') this._cmd(e.shiftKey ? 'outdent' : 'indent', null, false); else this._cmd('insertText', '    '); return; }
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Backspace' || e.key === 'Delete') { clearTimeout(this._tReg); this._registrar(); }
        /* edição na fronteira de página: tira os espaçadores antes do navegador calcular o que apagar/onde quebrar */
        if (!ctrl && !e.altKey && (e.key === 'Enter' || e.key === 'Backspace' || e.key === 'Delete' || e.key.length === 1)) this._despaginarUI();
      });
      /* colar: só o que o modelo entende (sem scripts/CSS de fora) */
      ed.addEventListener('paste', (e) => {
        const dt = e.clipboardData; if (!dt) return; const htm = dt.getData('text/html'), txt = dt.getData('text/plain');
        const img = Array.from(dt.items || []).find((it) => it.kind === 'file' && /^image\//.test(it.type));
        e.preventDefault(); this._snap(); despaginar(ed);
        if (img && !htm) { const f = img.getAsFile(); C.imagemParaDataURL(f, 1600).then((url) => { despaginar(ed); document.execCommand('insertHTML', false, `<p style="text-align:center"><img src="${url}" style="width:100mm"></p>`); this._repaginar(); this._estadoAtual = this._estado(); this._mudou(); }).catch(() => {}); return; }
        let h; if (htm) { const d = deHTML(htm.replace(/<[^>]+class="[^"]*ofc-pg[^"]*"[^>]*>[^<]*<\/[a-z]+>/gi, ''), this.doc); d.formas = []; h = paraHTML(d); } else h = String(txt || '').split(/\r?\n/).map((l) => esc(l)).join('<br>');
        try { document.execCommand('insertHTML', false, h); } catch (er) { /* ignora */ }
        this._repaginar(); this._estadoAtual = this._estado(); this._mudou();
      });
      /* imagens e seleção de células */
      ed.addEventListener('mousedown', (e) => {
        if (this._img) { this._img.classList.remove('ofc-sel'); this._img = null; }
        const fin = e.target.closest && e.target.closest('.ofc-fm-in');
        if (fin) { const i = this.doc.formas.findIndex((f) => f.id === fin.dataset.fid); if (i >= 0) { e.preventDefault(); this.formaSel = i; this._desenharFormas(); return; } }
        if (e.altKey) {   /* forma atrás do texto: Alt+clique seleciona */
          const M = medidor(ed), pos = posicoesFormas(ed, this.doc, M), q = M.rel({ top: e.clientY, bottom: e.clientY, left: e.clientX, right: e.clientX, width: 0, height: 0 });
          const i = this.doc.formas.findIndex((f) => { const p = pos.get(f.id); return f.quebra === 'atras' && p && q.left >= p.left && q.left <= p.left + p.w && q.top >= p.top && q.top <= p.top + p.h; });
          if (i >= 0) { e.preventDefault(); this.formaSel = i; this._desenharFormas(); return; }
        }
        if (this.formaSel >= 0) { this.formaSel = -1; this._desenharFormas(); }
        const im = e.target.closest && e.target.closest('img'); if (im) { this._img = im; im.classList.add('ofc-sel'); this._contexto(); return; }
        const td0 = e.target.closest && e.target.closest('td,th'); this._limparSelCels();
        if (!td0) { this._contexto(); return; }
        const tb = td0.closest('table');
        const mv = (ev) => {
          const rn = raiz.getRootNode(), el = (rn && rn.elementFromPoint ? rn : document).elementFromPoint(ev.clientX, ev.clientY); const td1 = el && el.closest && el.closest('td,th');
          if (!td1 || td1 === td0 || td1.closest('table') !== tb) { if (td1 === td0) this._limparSelCels(); return; }
          const G = gradeDOM(tb), a = G.cels.find((x) => x.td === td0), b = G.cels.find((x) => x.td === td1); if (!a || !b) return;
          const r0 = Math.min(a.r, b.r), r1 = Math.max(a.r + a.rs - 1, b.r + b.rs - 1), c0 = Math.min(a.c, b.c), c1 = Math.max(a.c + a.cs - 1, b.c + b.cs - 1);
          this._limparSelCels(); G.cels.forEach((x) => { if (x.r <= r1 && x.r + x.rs - 1 >= r0 && x.c <= c1 && x.c + x.cs - 1 >= c0) x.td.classList.add('ofc-cel-sel'); });
          try { this._sel().removeAllRanges(); } catch (er) { /* ignora */ } ev.preventDefault(); this._contexto();
        };
        const up = () => { removeEventListener('mousemove', mv); removeEventListener('mouseup', up); this._contexto(); };
        addEventListener('mousemove', mv); addEventListener('mouseup', up);
      });
      /* formas: selecionar, mover, redimensionar, girar ([254ª] ao soltar, a forma ancorada passa a ser do parágrafo onde caiu; a fixa, da folha) */
      const camadaDown = (e) => {
        const d = e.target.closest('.ofc-fm'); if (!d) return; e.preventDefault(); e.stopPropagation();
        const i = +d.dataset.i, f = this.doc.formas[i]; if (!f) return;
        if (this.formaSel !== i) { this.formaSel = i; this._desenharFormas(); }
        const d2 = [U.camFrente, U.camAtras].map((c) => c.querySelector('.ofc-fm[data-i="' + i + '"]')).find(Boolean) || d;
        const modo = e.target.classList.contains('al') ? 'tam' : e.target.classList.contains('gi') ? 'giro' : 'mover';
        const k = this._mmPorPx(), s0 = medidor(ed).s, x0 = e.clientX, y0 = e.clientY, f0 = Object.assign({}, f); let snap = false;
        const l0 = parseFloat(d2.style.left), t0 = parseFloat(d2.style.top), hd = parseFloat(d2.style.height), h0 = C.num(f.h, 10) * PX;
        const r = d2.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
        const mv = (ev) => {
          if (!snap) { this._snap(); snap = true; }
          if (modo === 'mover') { d2.style.left = (l0 + (ev.clientX - x0) / s0) + 'px'; d2.style.top = (t0 + (ev.clientY - y0) / s0) + 'px'; }
          else if (modo === 'tam') { const dx = (ev.clientX - x0) * k, dy = (ev.clientY - y0) * k, a = -C.num(f0.rot, 0) * Math.PI / 180, lx = dx * Math.cos(a) - dy * Math.sin(a), ly = dx * Math.sin(a) + dy * Math.cos(a); f.w = +Math.max(2, f0.w + lx).toFixed(2); if (f.tipo !== 'linha') f.h = +Math.max(1, f0.h + (ev.shiftKey ? lx * f0.h / f0.w : ly)).toFixed(2); d2.style.width = (f.w * PX) + 'px'; if (f.tipo !== 'linha' && !C.ehTraco(f.tipo)) d2.style.height = (f.h * PX) + 'px'; }
          else { let ang = Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180 / Math.PI + 90; if (ev.shiftKey) ang = Math.round(ang / 15) * 15; f.rot = Math.round(ang); d2.style.transform = 'rotate(' + f.rot + 'deg)'; }
        };
        const up = () => {
          removeEventListener('mousemove', mv); removeEventListener('mouseup', up); if (!snap) return;
          if (modo === 'mover') {
            const left = parseFloat(d2.style.left), top = parseFloat(d2.style.top) + (hd - h0) / 2, G = geometria(this.doc), P = G.H + G.VAO;
            if (f.ancora === 'pagina') { const pg = Math.max(0, Math.floor((top + 0.5) / P)); f.pg = pg; f.x = +(left / PX).toFixed(2); f.y = +((top - pg * P) / PX).toFixed(2); }
            else if (f.ancora === 'paragrafo') this._reancorar(f, left, top);   /* medido na paginação atual (a mesma em que a forma foi solta) */
          }
          this._repaginar(); this._estadoAtual = this._estado(); this._mudou();
        };
        addEventListener('mousemove', mv); addEventListener('mouseup', up);
      };
      U.camFrente.addEventListener('mousedown', camadaDown); U.camAtras.addEventListener('mousedown', camadaDown);
      const dbl = (e) => { const d = e.target.closest('.ofc-fm'); if (!d) return; const i = U.bar('fTx'); if (i) { i.focus(); i.select(); } };
      U.camFrente.addEventListener('dblclick', dbl); U.camAtras.addEventListener('dblclick', dbl);
      raiz.addEventListener('keydown', (e) => {
        if (this.formaSel < 0 || !this.doc.formas[this.formaSel]) return; const at = raiz.getRootNode().activeElement; if (at && (at.tagName === 'INPUT' || at.tagName === 'SELECT' || at === ed)) return;
        if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); this._snap(); this.doc.formas.splice(this.formaSel, 1); this.formaSel = -1; this._repaginar(); this._estadoAtual = this._estado(); this._mudou(); }
        else if (/^Arrow/.test(e.key)) { e.preventDefault(); const p = e.shiftKey ? 5 : 1, f = this.doc.formas[this.formaSel]; if (f.ancora === 'texto') return; this._mudarForma({ x: f.x + (e.key === 'ArrowLeft' ? -p : e.key === 'ArrowRight' ? p : 0), y: f.y + (e.key === 'ArrowUp' ? -p : e.key === 'ArrowDown' ? p : 0) }); }
      });
      U.fundo.addEventListener('mousedown', (e) => { if ((e.target === U.fundo || e.target === U.escala) && this.formaSel >= 0) { this.formaSel = -1; this._desenharFormas(); } });
      U.fundo.setAttribute('tabindex', '-1');
      /* barra de ferramentas */
      const a = this.opc.acoes || {};
      raiz.querySelectorAll('.ofc-bar').forEach((bar) => { bar.addEventListener('mousedown', (e) => { if (e.target.closest('button')) e.preventDefault(); }); });
      raiz.addEventListener('click', (e) => {
        const b = e.target.closest('button[data-a]'); if (!b || !raiz.contains(b)) return; const id = b.dataset.a;
        if (id === 'novo') return a.novo && a.novo(this); if (id === 'abrir') return a.abrir && a.abrir(this); if (id === 'salvar') return a.salvar && a.salvar(this); if (id === 'imprimir') return a.imprimir && a.imprimir(this);
        if (/^extra\d+$/.test(id)) { const x = (a.extras || [])[+id.slice(5)]; if (x && x.fn) x.fn(this); return; }
        if (id === 'desfazer') return this.desfazer(); if (id === 'refazer') return this.refazer();
        if (id === 'b' || id === 'i' || id === 'u' || id === 's') return this._cmd({ b: 'bold', i: 'italic', u: 'underline', s: 'strikeThrough' }[id], null, false);
        if (id === 'esq' || id === 'cen' || id === 'dir' || id === 'jus') { const al = { esq: '', cen: 'center', dir: 'right', jus: 'justify' }[id]; const bls = this._blocosSel(); if (!bls.length) return this._cmd({ esq: 'justifyLeft', cen: 'justifyCenter', dir: 'justifyRight', jus: 'justifyFull' }[id]); this._comSnap(() => bls.forEach((x) => { x.style.textAlign = al; })); this._restaurarSel(); return; }
        if (id === 'ul' || id === 'ol') return this._cmd(id === 'ul' ? 'insertUnorderedList' : 'insertOrderedList', null, false);
        if (id === 'recuoMais' || id === 'recuoMenos') {
          const bls = this._blocosSel(); if (bls.some((x) => x.tagName === 'LI')) return this._cmd(id === 'recuoMais' ? 'indent' : 'outdent', null, false);
          this._comSnap(() => bls.forEach((x) => { if (x.tagName === 'TD' || x.tagName === 'TH') return; const n = C.clamp((+x.getAttribute('data-recuo') || 0) + (id === 'recuoMais' ? 1 : -1), 0, 8); if (n) { x.setAttribute('data-recuo', n); x.style.marginLeft = (n * RECUO_MM) + 'mm'; } else { x.removeAttribute('data-recuo'); x.style.marginLeft = ''; } })); return;
        }
        if (id === 'hr') return this._cmd('insertHorizontalRule', null, false);
        if (id === 'quebra') { this._snap(); this._restaurarSel(); despaginar(ed); try { document.execCommand('insertHTML', false, '<div class="ofc-dw-quebra" contenteditable="false">quebra de página</div><p><br></p>'); } catch (er) { /* ignora */ } this._repaginar(); this._estadoAtual = this._estado(); this._mudou(); return; }
        if (id === 'semmarca') return this._cmd('hiliteColor', 'transparent');
        if (id === 'img') return this._inserirImagem();
        if (id === 'tab') return this._popTabela(b);
        if (id === 'ver') return this.visualizar();
        if (/^t[A-Z]/.test(id)) return this._acaoTabela(id);
        if (id === 'iEsq' || id === 'iCen' || id === 'iDir') { if (!this._img) return; const p = this._img.closest('p,div,li,td') || this._img.parentNode; this._comSnap(() => { p.style.textAlign = { iEsq: '', iCen: 'center', iDir: 'right' }[id]; }); return; }
        if (id === 'iExcluir') { if (!this._img) return; const im = this._img; this._img = null; this._comSnap(() => { const p = im.parentNode; im.remove(); if (p && p.tagName === 'P' && !p.textContent.trim() && !p.querySelector('img')) p.innerHTML = '<br>'; }); return; }
        const f = this.doc.formas[this.formaSel];
        if (f) {
          if (id === 'fSemPre') this._mudarForma({ preench: '' }); else if (id === 'fSemCon') this._mudarForma({ contorno: '' }); else if (id === 'fTxN') this._mudarForma({ textoNegrito: !f.textoNegrito });
          else if (id === 'fFrente' || id === 'fTras') { this._snap(); const L = this.doc.formas; L.splice(this.formaSel, 1); if (id === 'fFrente') { L.push(f); this.formaSel = L.length - 1; } else { L.unshift(f); this.formaSel = 0; } this._repaginar(); this._estadoAtual = this._estado(); this._mudou(); }
          else if (id === 'fDup') {
            this._snap(); const g = Object.assign(C.copia(f), { id: C.uid(), x: f.x + 5, y: f.ancora === 'texto' ? f.y : f.y + 5 });
            const sp = ed.querySelector('[data-fid="' + f.id + '"]'); if (sp && g.ancora !== 'pagina') sp.after(criarDeHTML(g.ancora === 'texto' ? htmlInline(g) : htmlAncora(g)));
            this.doc.formas.push(g); this.formaSel = this.doc.formas.length - 1; this._repaginar(); this._estadoAtual = this._estado(); this._mudou();
          }
          else if (id === 'fExc') { this._snap(); this.doc.formas.splice(this.formaSel, 1); this.formaSel = -1; this._repaginar(); this._estadoAtual = this._estado(); this._mudou(); }
        }
      });
      const on = (id, ev, fn) => { const el = U.bar(id); if (el) el.addEventListener(ev, () => fn(el)); };
      on('bloco', 'change', (el) => { this._cmd('formatBlock', el.value === 'p' ? 'P' : el.value.toUpperCase(), false); });
      on('fonte', 'change', (el) => { this._ultFonte = el.value; this._cmd('fontName', MARCA_FONTE, false); });
      on('tam', 'change', (el) => { const v = C.num(el.value, 0); if (v >= 1) { this._ultTam = v; this._cmd('fontSize', '7', false); } });
      on('tam', 'keydown', () => {});
      on('cor', 'change', (el) => this._cmd('foreColor', el.value));
      on('marca', 'change', (el) => this._cmd('hiliteColor', el.value));
      on('forma', 'change', (el) => { if (!el.value) return; const tipo = el.value; el.value = '';
        /* [254ª] padrão: ancorada no parágrafo do cursor, logo abaixo do começo dele */
        const xm = this.doc.pagina.margens.esq + 10;
        if (tipo === 'imagem') { C.escolherArquivo('image/*').then((file) => file && C.imagemParaDataURL(file, 1600)).then((url) => { if (url) this.adicionarForma('imagem', { src: url, x: xm, y: 0, w: 60, h: 45 }); }).catch(() => {}); return; }
        this.adicionarForma(tipo, { x: xm, y: 0 }); });
      on('formato', 'change', (el) => { if (el.value === 'personalizado') { this.definirPagina({ formato: 'personalizado' }); return; } const f = C.FORMATOS[el.value], pais = this.doc.pagina.orientacao === 'paisagem'; this.definirPagina({ formato: el.value, largura: pais ? f.h : f.w, altura: pais ? f.w : f.h }); });
      on('orient', 'change', (el) => { const p = this.doc.pagina; const pais = el.value === 'paisagem'; const L = Math.min(p.largura, p.altura), A = Math.max(p.largura, p.altura); this.definirPagina({ orientacao: el.value, largura: pais ? A : L, altura: pais ? L : A }); });
      on('pl', 'change', (el) => this.definirPagina({ formato: 'personalizado', largura: C.clamp(C.num(el.value, 210), 20, 5000) }));
      on('pa', 'change', (el) => this.definirPagina({ formato: 'personalizado', altura: C.clamp(C.num(el.value, 297), 20, 5000) }));
      on('marg', 'change', (el) => { const v = C.clamp(C.num(el.value, 20), 0, 200); this.definirPagina({ margens: { sup: v, inf: v, esq: v, dir: v } }); });
      on('pfundo', 'change', (el) => this.definirPagina({ fundo: el.value }));
      on('zoom', 'change', (el) => { this.zoom = C.num(el.value, 1); this._folhas(); this._desenharFormas(); });
      on('fAnc', 'change', (el) => { const f = this.doc.formas[this.formaSel]; if (f) this._mudarAncora(f, el.value); });
      on('fQue', 'change', (el) => this._mudarForma({ quebra: el.value }));
      on('tFundo', 'change', (el) => { const alvo = this._selCels().length ? this._selCels() : [this._tdAtual()].filter(Boolean); if (alvo.length) this._comSnap(() => alvo.forEach((x) => { x.style.backgroundColor = el.value; })); });
      on('tBorda', 'change', (el) => { const td = this._tdAtual() || this._selCels()[0]; if (!td) return; const tb = td.closest('table'); this._comSnap(() => { tb.setAttribute('data-borda', el.value); tb.querySelectorAll('td,th').forEach((x) => { x.style.borderColor = el.value; }); }); });
      on('tLarg', 'change', (el) => { const td = this._tdAtual() || this._selCels()[0]; if (!td) return; const tb = td.closest('table'), G = gradeDOM(tb); const fr = String(el.value).split(/[;\s]+/).map((v) => Math.max(0.05, C.num(v, 1))).slice(0, G.nc); while (fr.length < G.nc) fr.push(1); this._comSnap(() => larguras(tb, fr)); });
      on('iLarg', 'change', (el) => { if (!this._img) return; const v = C.clamp(C.num(el.value, 80), 5, 2000); this._comSnap(() => { this._img.style.width = v + 'mm'; this._img.removeAttribute('width'); this._img.removeAttribute('height'); }); });
      on('fPre', 'change', (el) => this._mudarForma({ preench: el.value })); on('fCon', 'change', (el) => this._mudarForma({ contorno: el.value }));
      on('fEsp', 'change', (el) => this._mudarForma({ esp: Math.max(0, C.num(el.value, 0.5)) })); on('fTx', 'input', (el) => this._mudarForma({ texto: el.value }, true)); on('fTx', 'change', () => { this._estadoAtual = this._estado(); }); on('fTx', 'focus', () => this._snap());
      on('fTxCor', 'change', (el) => this._mudarForma({ textoCor: el.value })); on('fTxTam', 'change', (el) => this._mudarForma({ textoTam: Math.max(1, C.num(el.value, 14)) }));
      on('fRot', 'change', (el) => this._mudarForma({ rot: C.num(el.value, 0) })); on('fW', 'change', (el) => this._mudarForma({ w: Math.max(1, C.num(el.value, 10)) })); on('fH', 'change', (el) => this._mudarForma({ h: Math.max(0.01, C.num(el.value, 10)) }));
      ['bloco', 'fonte', 'tam', 'cor', 'marca'].forEach((k) => { const el = U.bar(k); if (el) el.addEventListener('mousedown', () => this._guardarSel()); });
    }
  }
  DocWriter.normalizar = normalizar;
  DocWriter.novo = docVazio;
  DocWriter.deHTML = deHTML;
  DocWriter.paraHTML = paraHTML;
  DocWriter.paraTexto = paraTexto;
  DocWriter.deTexto = deTexto;
  DocWriter.Tabela = Tabela;
  /* [254ª] paginação e desenho a partir do DOM (usados pelo OfficeTextureEngine: "Visualizar", impressão e textura têm a paginação do editor) */
  DocWriter.rasterizar = rasterizar;
  DocWriter.contarPaginas = contarPaginas;
  DocWriter.paginar = paginar;
  DocWriter.despaginar = despaginar;
  DocWriter.geometria = geometria;
  /** Lê o texto de um arquivo .doc/.documento (JSON novo, HTML antigo do PC ou texto). */
  DocWriter.deArquivo = function (texto) { return normalizar(texto); };
  window.DocWriter = DocWriter;
})();
