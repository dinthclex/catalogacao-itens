/* =====================================================================================================================
 * js/os-simulators/app-office-core/OfficeCore.js — [253ª] NÚCLEO DA SUÍTE DE ESCRITÓRIO (window.OfficeCore).
 *
 * Utilidades comuns ao processador de texto (DocWriter), à planilha (SheetCalc), ao motor de textura (OfficeTextureEngine) e ao editor de
 * conteúdo dos murais/placas (EditorConteudo). JavaScript puro, sem three.js e sem nada do resto do app: pode rodar numa página HTML sozinha.
 *   - unidades: 1 pt = 25,4/72 mm; 1 px de tela (CSS) = 25,4/96 mm;
 *   - formatos de folha (A4, A3, A5, Carta, Ofício) e fontes (pilhas CSS seguras);
 *   - cores (qualquer cor CSS → #rrggbb), escape de HTML, injeção de CSS no documento ou no Shadow DOM do PC simulado;
 *   - FORMAS vetoriais (retângulo, arredondado, elipse, triângulo, seta de bloco, seta de traço "de placa", seta dupla, linha, estrela,
 *     caixa de texto, imagem): o MESMO caminho serve para o SVG do editor e para o canvas da textura (o que se vê é o que se grava);
 *   - imagens: escolher arquivo do dispositivo → dataURL (reduzida a no máx. 2048 px), cache de <img> já carregadas.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const PT_MM = 25.4 / 72;            /* 1 pt em mm */
  const PX_MM = 96 / 25.4;            /* px CSS por mm (3,78) */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const num = (v, d) => { const n = typeof v === 'number' ? v : parseFloat(String(v == null ? '' : v).replace(',', '.')); return Number.isFinite(n) ? n : d; };
  const uid = () => Math.random().toString(36).slice(2, 9);
  const copia = (o) => (o == null ? o : JSON.parse(JSON.stringify(o)));

  const FORMATOS = {
    A4: { rotulo: 'A4 (210 × 297 mm)', w: 210, h: 297 },
    A3: { rotulo: 'A3 (297 × 420 mm)', w: 297, h: 420 },
    A5: { rotulo: 'A5 (148 × 210 mm)', w: 148, h: 210 },
    Carta: { rotulo: 'Carta (216 × 279 mm)', w: 215.9, h: 279.4 },
    Oficio: { rotulo: 'Ofício (216 × 356 mm)', w: 215.9, h: 355.6 },
  };
  const FONTES = {
    'Arial': 'Arial, Helvetica, "Liberation Sans", sans-serif',
    'Verdana': 'Verdana, "DejaVu Sans", Geneva, sans-serif',
    'Trebuchet MS': '"Trebuchet MS", "DejaVu Sans", sans-serif',
    'Segoe UI': '"Segoe UI", Roboto, "Noto Sans", Arial, sans-serif',
    'Georgia': 'Georgia, "DejaVu Serif", serif',
    'Times New Roman': '"Times New Roman", Times, "Liberation Serif", serif',
    'Courier New': '"Courier New", Courier, "Liberation Mono", monospace',
    'Impact': 'Impact, "Arial Black", "DejaVu Sans", sans-serif',
  };
  const TAMANHOS = [8, 9, 10, 11, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 60, 72, 96, 120, 160, 200, 280, 400];
  function pilhaFonte(nome) {
    if (!nome) return FONTES.Arial;
    if (FONTES[nome]) return FONTES[nome];
    const limpo = String(nome).replace(/["';<>{}]/g, '').split(',')[0].trim();
    return FONTES[limpo] || ('"' + limpo + '", Arial, sans-serif');
  }
  /** Nome curto da fonte a partir de uma pilha CSS ("'Times New Roman', serif" → "Times New Roman"). */
  function nomeFonte(pilha) {
    const p = String(pilha || '').split(',')[0].replace(/["']/g, '').trim();
    const k = Object.keys(FONTES).find((x) => x.toLowerCase() === p.toLowerCase());
    return k || p || '';
  }

  // ─────────────────────────── cores ───────────────────────────
  let ctxCor = null;
  /** Qualquer cor CSS → '#rrggbb'; transparente (alfa 0) → ''; inválida → padrao. */
  function corHex(c, padrao) {
    if (c == null || c === '') return padrao == null ? '' : padrao;
    const s = String(c).trim();
    if (/^#[0-9a-f]{6}$/i.test(s)) return s.toLowerCase();
    if (/^#[0-9a-f]{3}$/i.test(s)) return ('#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]).toLowerCase();
    if (s === 'transparent') return '';
    let m = /^rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:[ ,/]+([\d.]+%?))?\s*\)$/i.exec(s);
    if (!m) {
      try { if (!ctxCor) ctxCor = document.createElement('canvas').getContext('2d'); ctxCor.fillStyle = '#010203'; ctxCor.fillStyle = s; const r = ctxCor.fillStyle; if (r === '#010203' && s.toLowerCase() !== '#010203') return padrao == null ? '' : padrao; if (/^#/.test(r)) return r; m = /^rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)(?:[ ,/]+([\d.]+%?))?\s*\)$/i.exec(r); } catch (e) { m = null; }
      if (!m) return padrao == null ? '' : padrao;
    }
    if (m[4] != null && parseFloat(m[4]) === 0) return '';
    const h = (v) => clamp(Math.round(+v), 0, 255).toString(16).padStart(2, '0');
    return '#' + h(m[1]) + h(m[2]) + h(m[3]);
  }
  /** Luminância relativa (0 escuro … 1 claro) — para escolher texto claro/escuro. */
  function luminancia(hex) { const c = corHex(hex, '#000000'); const r = parseInt(c.slice(1, 3), 16) / 255, g = parseInt(c.slice(3, 5), 16) / 255, b = parseInt(c.slice(5, 7), 16) / 255; return 0.2126 * r + 0.7152 * g + 0.0722 * b; }

  // ─────────────────────────── CSS ───────────────────────────
  /** Injeta CSS uma vez por raiz: no Shadow DOM do PC simulado (a foto da tela para o monitor 3D lê os <style> da raiz) ou no <head>. */
  function injetarCSS(no, id, css) {
    let raiz = document;
    try { raiz = no && no.getRootNode ? no.getRootNode() : document; } catch (e) { raiz = document; }
    const sombra = typeof ShadowRoot !== 'undefined' && raiz instanceof ShadowRoot;
    const alvo = sombra ? raiz : document.head || document.documentElement;
    if (alvo.querySelector('style[data-ofc="' + id + '"]')) return;
    const st = document.createElement('style'); st.setAttribute('data-ofc', id); st.textContent = css; alvo.appendChild(st);
  }
  /** Seleção do documento ou do Shadow DOM onde `no` está (o Chrome tem shadowRoot.getSelection()). */
  function selecaoDe(no) {
    try { const r = no.getRootNode(); if (r && r !== document && typeof r.getSelection === 'function') return r.getSelection(); } catch (e) { /* ignora */ }
    return document.getSelection();
  }
  /** Fator de escala real de um elemento na tela (transformações de zoom/PC simulado): px de tela por px CSS. */
  function escalaDe(el) { try { const r = el.getBoundingClientRect(); return (r.width / (el.offsetWidth || 1)) || 1; } catch (e) { return 1; } }

  // ─────────────────────────── formas ───────────────────────────
  const FORMAS = {
    retangulo: { rotulo: 'Retângulo', icone: '▭' },
    arredondado: { rotulo: 'Retângulo arredondado', icone: '▢' },
    elipse: { rotulo: 'Círculo / elipse', icone: '◯' },
    triangulo: { rotulo: 'Triângulo', icone: '△' },
    seta: { rotulo: 'Seta (bloco)', icone: '➡' },
    setaLinha: { rotulo: 'Seta de placa (traço)', icone: '←', traco: true },
    setaDupla: { rotulo: 'Seta dupla', icone: '⬌' },
    linha: { rotulo: 'Linha', icone: '╱', traco: true },
    estrela: { rotulo: 'Estrela', icone: '☆' },
    texto: { rotulo: 'Caixa de texto', icone: '𝐓' },
    imagem: { rotulo: 'Imagem', icone: '🖼' },
  };
  const K_ELIPSE = 0.5522847498;
  /** Caminho da forma em coordenadas locais (0..w, 0..h): lista de comandos ['M',x,y] ['L',x,y] ['Q',cx,cy,x,y] ['C',…] ['Z']. */
  function caminhoForma(tipo, w, h, f) {
    f = f || {};
    switch (tipo) {
      case 'arredondado': { const r = Math.min(w, h) * clamp(num(f.raio, 0.18), 0, 0.5); return [['M', r, 0], ['L', w - r, 0], ['Q', w, 0, w, r], ['L', w, h - r], ['Q', w, h, w - r, h], ['L', r, h], ['Q', 0, h, 0, h - r], ['L', 0, r], ['Q', 0, 0, r, 0], ['Z']]; }
      case 'elipse': { const rx = w / 2, ry = h / 2, ox = rx * K_ELIPSE, oy = ry * K_ELIPSE; return [['M', 0, ry], ['C', 0, ry - oy, rx - ox, 0, rx, 0], ['C', rx + ox, 0, w, ry - oy, w, ry], ['C', w, ry + oy, rx + ox, h, rx, h], ['C', rx - ox, h, 0, ry + oy, 0, ry], ['Z']]; }
      case 'triangulo': return [['M', w / 2, 0], ['L', w, h], ['L', 0, h], ['Z']];
      case 'seta': { const hl = Math.min(w * 0.45, h * 0.9), t = h * 0.25; return [['M', 0, t], ['L', w - hl, t], ['L', w - hl, 0], ['L', w, h / 2], ['L', w - hl, h], ['L', w - hl, h - t], ['L', 0, h - t], ['Z']]; }
      case 'setaDupla': { const hl = Math.min(w * 0.3, h * 0.9), t = h * 0.25; return [['M', 0, h / 2], ['L', hl, 0], ['L', hl, t], ['L', w - hl, t], ['L', w - hl, 0], ['L', w, h / 2], ['L', w - hl, h], ['L', w - hl, h - t], ['L', hl, h - t], ['L', hl, h], ['Z']]; }
      case 'setaLinha': { const hh = Math.min(h * 0.45, w * 0.42); return [['M', 0, h / 2], ['L', w, h / 2], ['M', w - hh, h / 2 - hh], ['L', w, h / 2], ['L', w - hh, h / 2 + hh]]; }
      case 'linha': return [['M', 0, f.inverter ? h : 0], ['L', w, f.inverter ? 0 : h]];
      case 'estrela': { const out = [], cx = w / 2, cy = h / 2; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 0.4 : 1; out.push([i ? 'L' : 'M', cx + Math.cos(a) * r * w / 2, cy + Math.sin(a) * r * h / 2 * 1.05 + h * 0.03]); } out.push(['Z']); return out; }
      default: return [['M', 0, 0], ['L', w, 0], ['L', w, h], ['L', 0, h], ['Z']];
    }
  }
  function svgPath(cmds) { return cmds.map((c) => c[0] + (c.length > 1 ? c.slice(1).map((v) => +v.toFixed(3)).join(' ') : '')).join(' '); }
  function tracarCanvas(g, cmds, k, ox, oy) {
    g.beginPath();
    cmds.forEach((c) => {
      const p = (i) => c[i] * k + (i % 2 ? ox : oy);
      if (c[0] === 'M') g.moveTo(p(1), p(2)); else if (c[0] === 'L') g.lineTo(p(1), p(2));
      else if (c[0] === 'Q') g.quadraticCurveTo(p(1), p(2), p(3), p(4)); else if (c[0] === 'C') g.bezierCurveTo(p(1), p(2), p(3), p(4), p(5), p(6));
      else if (c[0] === 'Z') g.closePath();
    });
  }
  const ehTraco = (tipo) => !!(FORMAS[tipo] && FORMAS[tipo].traco);
  /** Forma padrão nova (medidas em mm). */
  function novaForma(tipo, x, y, opc) {
    const tr = ehTraco(tipo);
    return Object.assign({ id: uid(), tipo, x: x || 20, y: y || 20, w: tipo === 'linha' ? 60 : tipo === 'texto' ? 70 : 50, h: tipo === 'linha' ? 0.01 : tipo === 'seta' || tipo === 'setaDupla' || tipo === 'setaLinha' ? 25 : tipo === 'texto' ? 20 : 40, rot: 0,
      preench: tr || tipo === 'texto' || tipo === 'imagem' ? '' : '#2f6fd6', contorno: tr ? '#1d2330' : tipo === 'texto' || tipo === 'imagem' ? '' : '#1d2330', esp: tipo === 'setaLinha' ? 3 : tr ? 1 : 0.5,
      texto: tipo === 'texto' ? 'Texto' : '', textoCor: '#111111', textoTam: 14, textoNegrito: false, src: '' }, opc || {});
  }

  // ─────────────────────────── texto simples (quebra de linhas) ───────────────────────────
  /** Quebra um texto (com \n) em linhas que cabem em `larg` px com a fonte atual de `g`. */
  function quebrarTexto(g, texto, larg) {
    const out = [];
    String(texto == null ? '' : texto).split('\n').forEach((par) => {
      const pal = par.split(/(\s+)/); let lin = '';
      pal.forEach((p) => {
        if (!p) return; const tent = lin + p;
        if (g.measureText(tent).width <= larg || !lin.trim()) {
          if (g.measureText(tent).width > larg && !/\s/.test(p) && !lin.trim()) {   /* palavra maior que a linha: quebra por letra */
            let pedaco = ''; for (const ch of p) { if (g.measureText(pedaco + ch).width > larg && pedaco) { out.push(pedaco); pedaco = ch; } else pedaco += ch; } lin = pedaco;
          } else lin = tent;
        } else {
          out.push(lin.replace(/\s+$/, '')); lin = /\s/.test(p) ? '' : p;
          /* [254ª] palavra que começa a linha nova e é maior que ela: também quebra por letra */
          if (lin && g.measureText(lin).width > larg) { let pedaco = ''; for (const ch of lin) { if (g.measureText(pedaco + ch).width > larg && pedaco) { out.push(pedaco); pedaco = ch; } else pedaco += ch; } lin = pedaco; }
        }
      });
      out.push(lin.replace(/\s+$/, ''));
    });
    return out;
  }

  // ─────────────────────────── imagens ───────────────────────────
  const IMGS = new Map();   /* src → Promise<HTMLImageElement|null> (no máx. 80; a mais antiga sai) */
  function carregarImagem(src) {
    if (!src) return Promise.resolve(null);
    const ja = IMGS.get(src); if (ja) return ja;
    const p = new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
    IMGS.set(src, p); while (IMGS.size > 80) IMGS.delete(IMGS.keys().next().value);
    return p;
  }
  async function carregarImagens(srcs) { const m = new Map(); await Promise.all([...new Set(srcs.filter(Boolean))].map(async (s) => { m.set(s, await carregarImagem(s)); })); return m; }
  /** Abre o seletor de arquivos do dispositivo. Devolve Promise<File|null>. */
  function escolherArquivo(accept) {
    return new Promise((res) => {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = accept || '*/*'; inp.style.cssText = 'position:fixed;left:-1000px;top:0;opacity:0';
      let feito = false; const fim = (f) => { if (feito) return; feito = true; try { inp.remove(); } catch (e) { /* ignora */ } res(f || null); };
      inp.addEventListener('change', () => fim(inp.files && inp.files[0]));
      window.addEventListener('focus', () => setTimeout(() => { if (!inp.files || !inp.files.length) fim(null); }, 800), { once: true });
      document.body.appendChild(inp); inp.click();
    });
  }
  function lerComoDataURL(file) { return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => rej(fr.error); fr.readAsDataURL(file); }); }
  function lerComoTexto(file) { return new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = () => rej(fr.error); fr.readAsText(file); }); }
  /** Arquivo de imagem → dataURL reduzida (lado maior ≤ maxLado). PNG/GIF/SVG/WebP ficam PNG (podem ter transparência); fotos viram JPEG 0,9. */
  async function imagemParaDataURL(file, maxLado) {
    maxLado = maxLado || 2048;
    const bruto = await lerComoDataURL(file); const im = await carregarImagem(bruto); if (!im) throw new Error('Imagem inválida.');
    const W = im.naturalWidth || im.width, H = im.naturalHeight || im.height, k = Math.min(1, maxLado / Math.max(W, H));
    const alfa = /png|gif|svg|webp/i.test(file.type || '') || /^data:image\/(png|gif|svg|webp)/.test(bruto);
    if (k >= 1 && !/svg/i.test(file.type || '')) return bruto;
    const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(W * k)); cv.height = Math.max(1, Math.round(H * k));
    const g = cv.getContext('2d'); if (!alfa) { g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); } g.drawImage(im, 0, 0, cv.width, cv.height);
    return alfa ? cv.toDataURL('image/png') : cv.toDataURL('image/jpeg', 0.9);
  }
  /** Baixa um arquivo (Blob/texto/dataURL) no navegador. */
  function baixar(nome, conteudo, tipo) {
    try {
      const url = typeof conteudo === 'string' && /^data:/.test(conteudo) ? conteudo : URL.createObjectURL(conteudo instanceof Blob ? conteudo : new Blob([conteudo], { type: tipo || 'application/octet-stream' }));
      const a = document.createElement('a'); a.href = url; a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { a.remove(); if (!/^data:/.test(url)) URL.revokeObjectURL(url); }, 500);
      return true;
    } catch (e) { return false; }
  }
  /** Tamanho aproximado (bytes) de um dataURL base64. */
  const bytesDataURL = (u) => { const i = String(u || '').indexOf(','); return i < 0 ? 0 : Math.round((u.length - i - 1) * 3 / 4); };
  const kb = (b) => (b < 1024 * 1024 ? Math.max(1, Math.round(b / 1024)) + ' KB' : (b / 1048576).toFixed(1).replace('.', ',') + ' MB');

  window.OfficeCore = {
    PT_MM, PX_MM, FORMATOS, FONTES, TAMANHOS, FORMAS, esc, clamp, num, uid, copia,
    pilhaFonte, nomeFonte, corHex, luminancia, injetarCSS, selecaoDe, escalaDe,
    caminhoForma, svgPath, tracarCanvas, ehTraco, novaForma, quebrarTexto,
    carregarImagem, carregarImagens, escolherArquivo, lerComoDataURL, lerComoTexto, imagemParaDataURL, baixar, bytesDataURL, kb,
  };
})();
