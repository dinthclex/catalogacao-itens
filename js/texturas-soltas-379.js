/* =====================================================================================================================
 * js/texturas-soltas-379.js — [379ª] A IMAGEM DA TEXTURA NÃO FICA GUARDADA DUAS VEZES (window.TexturasSoltas379)
 *
 * Pedido (literal): "Após fazer essa integração, continue com os testes que faltavam e novos testes que possam surgir."
 *
 * CAUSA MEDIDA (torre do mapa de exemplo da 378ª, andando pelos 13 andares, navegador de teste): a página chegava a ~4 GB, e isso já acontecia na v1329.
 * Destes, 1,6 GB eram canvas: cada placa, quadro, painel e rótulo é desenhado uma vez num canvas, vira textura na placa de vídeo, e o canvas continua na
 * memória para sempre, porque o depósito de texturas dos objetos nunca é esvaziado. Num computador de 4 GB o Windows passa a usar o disco, e tudo trava.
 *
 * O QUE FAZ: quando a soma dos canvas de textura passa do limite, os que estão há mais tempo sem uso ADORMECEM: a imagem é compactada sem perda (formato
 * QOI, num trabalhador à parte) e o canvas fica com 1 ponto. O objeto do canvas é o mesmo, com a mesma largura e altura para quem perguntar: quem guarda
 * uma referência a ele (célula única, assado, depósito de texturas) não percebe. Qualquer uso da imagem o ACORDA na hora, já com o desenho no lugar:
 *   • mandar de novo para a placa de vídeo, desenhar com ele (drawImage, padrão, ImageBitmap), exportar;
 *   • desenhar NELE com o contexto guardado desde a criação (relógio, visor, tela): o contexto adormecido troca de protótipo, e o primeiro comando
 *     devolve a imagem e as configurações (cor, fonte, transformação) antes de valer. Quem é redesenhado fica 10 min sem adormecer.
 * Não adormecem: o que está na página, o que foi usado há menos de 20 s, o que compacta mal e os pequenos (menos de 64 KB).
 *
 * NA PLACA DE VÍDEO (sem placa, é a memória do computador): a textura enviada ficava lá até o 3D fechar, mesmo com o andar dela já desmontado (454 MB na
 * torre). Passando do limite, as que não são desenhadas há 45 s DE 3D SENDO DESENHADO (parado não conta) saem; voltam sozinhas quando a peça reaparece.
 *
 * Configurações 3D › 🧠 Memória das texturas. Chave: MapConfig.texturasSoltas379 { ativo, limiteMB } (0 = automático: 96 MB em computador de até 4 GB,
 * 256 MB nos outros). JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.TexturasSoltas379) return;
  const PC = window.CanvasRenderingContext2D && CanvasRenderingContext2D.prototype, PH = window.HTMLCanvasElement && HTMLCanvasElement.prototype; if (!PC || !PH || typeof WeakRef === 'undefined') return;
  const dW = Object.getOwnPropertyDescriptor(PH, 'width'), dH = Object.getOwnPropertyDescriptor(PH, 'height'); if (!dW || !dW.set || !dH || !dH.set) return;
  const PADRAO = { ativo: true, limiteMB: 0 }, MIN = 65536, PARADO = 20000, VIVO = 600000, agora = () => performance.now();
  const cfg = () => Object.assign({}, PADRAO, ((window.MapConfig && MapConfig._cache) || {}).texturasSoltas379 || {});
  const limite = () => { const m = +cfg().limiteMB; if (m >= 16) return m; return (navigator.deviceMemory || 4) <= 4 ? 96 : 256; };
  const est = { anotadas: 0, dormindo: 0, mbVivas: 0, mbGuardadas: 0, mbPoupadas: 0, adormeceu: 0, acordou: 0, msAcordar: 0, msMaior: 0, ruins: 0 };
  const REG = new Map(); let nId = 0;   /* id → registro { r (WeakRef do canvas), w, h, b, t, din, q, st, v } */

  /* ───────── compactação sem perda (QOI: repetição, tabela de 64 cores, diferença pequena) ───────── */
  function qoiFaz(d, n) {
    const P = new Uint32Array(d.buffer, d.byteOffset, n), T = new Uint32Array(64), m = n * 5 + 8; let s = qoiFaz.s; if (!s || s.length < m) { s = new Uint8Array(m); if (m < 25000000) qoiFaz.s = s; } let o = 0, rep = 0, ant = 0xff000000;   /* o rascunho é sempre o mesmo: um vetor de 5 MB por placa virava lixo mais depressa do que o navegador recolhe */
    for (let i = 0; i < n; i++) {
      const p = P[i]; if (p === ant) { if (++rep === 62) { s[o++] = 253; rep = 0; } continue; } if (rep) { s[o++] = 191 + rep; rep = 0; }
      const r = p & 255, g = (p >>> 8) & 255, b = (p >>> 16) & 255, a = p >>> 24, h = (r * 3 + g * 5 + b * 7 + a * 11) & 63;
      if (T[h] === p) s[o++] = h; else {
        T[h] = p;
        if (a === ant >>> 24) {
          const x = ((r - (ant & 255)) << 24) >> 24, y = ((g - ((ant >>> 8) & 255)) << 24) >> 24, z = ((b - ((ant >>> 16) & 255)) << 24) >> 24, u = x - y, w = z - y;
          if (x > -3 && x < 2 && y > -3 && y < 2 && z > -3 && z < 2) s[o++] = 64 | (x + 2) << 4 | (y + 2) << 2 | (z + 2);
          else if (y > -33 && y < 32 && u > -9 && u < 8 && w > -9 && w < 8) { s[o++] = 128 | (y + 32); s[o++] = (u + 8) << 4 | (w + 8); }
          else { s[o++] = 254; s[o++] = r; s[o++] = g; s[o++] = b; }
        } else { s[o++] = 255; s[o++] = r; s[o++] = g; s[o++] = b; s[o++] = a; }
      }
      ant = p;
    }
    if (rep) s[o++] = 191 + rep; return s.slice(0, o);
  }
  function qoiLe(q, n) {
    const P = new Uint32Array(n), T = new Uint32Array(64); let o = 0, p = 0xff000000, rep = 0;
    for (let i = 0; i < n; i++) {
      if (rep) { rep--; P[i] = p; continue; } const c = q[o++];
      if (c >= 192 && c < 254) { rep = c - 192; P[i] = p; continue; }
      if (c < 64) p = T[c]; else {
        let r = p & 255, g = (p >>> 8) & 255, b = (p >>> 16) & 255, a = p >>> 24;
        if (c === 254) { r = q[o++]; g = q[o++]; b = q[o++]; } else if (c === 255) { r = q[o++]; g = q[o++]; b = q[o++]; a = q[o++]; }
        else if (c < 128) { r = (r + ((c >> 4) & 3) - 2) & 255; g = (g + ((c >> 2) & 3) - 2) & 255; b = (b + (c & 3) - 2) & 255; }
        else { const y = (c & 63) - 32, k = q[o++]; r = (r + y + (k >> 4) - 8) & 255; g = (g + y) & 255; b = (b + y + (k & 15) - 8) & 255; }
        p = (a << 24 | b << 16 | g << 8 | r) >>> 0; T[(r * 3 + g * 5 + b * 7 + a * 11) & 63] = p;
      }
      P[i] = p;
    }
    return new Uint8ClampedArray(P.buffer);
  }
  let TB = null; const PED = new Map();
  function trabalhador() {
    if (TB !== null) return TB || null;
    try { const u = URL.createObjectURL(new Blob(["'use strict';" + qoiFaz.toString() + "\nonmessage=function(e){var d=e.data,q=qoiFaz(new Uint8Array(d.b),d.n);postMessage({id:d.id,q:q},[q.buffer])};"], { type: 'text/javascript' })); TB = new Worker(u); TB.onmessage = (e) => { const r = PED.get(e.data.id); PED.delete(e.data.id); if (r) deitar(r, e.data.q); }; TB.onerror = () => { try { TB.terminate(); } catch (er) { /* ignora */ } TB = false; PED.forEach((r) => { r.indo = false; const c = r.r.deref(); if (c && r.vig) liberar(r, c, gc0.call(c, '2d')); }); PED.clear(); }; } catch (e) { TB = false; }
    return TB || null;
  }

  /* ───────── o estado do contexto (volta junto com a imagem) ───────── */
  const CHAVES = ['fillStyle', 'strokeStyle', 'globalAlpha', 'lineWidth', 'lineCap', 'lineJoin', 'miterLimit', 'lineDashOffset', 'shadowBlur', 'shadowColor', 'shadowOffsetX', 'shadowOffsetY', 'globalCompositeOperation', 'font', 'textAlign', 'textBaseline', 'direction', 'imageSmoothingEnabled', 'imageSmoothingQuality', 'filter', 'letterSpacing', 'wordSpacing', 'fontKerning', 'fontStretch', 'fontVariantCaps', 'textRendering'];
  const gc0 = PH.getContext; let DEF = null;
  function lerEstado(g) {
    if (!DEF) { const c = document.createElement('canvas'); c.width = c.height = 1; const k = gc0.call(c, '2d'); DEF = {}; CHAVES.forEach((q) => { DEF[q] = k[q]; }); }
    let s = null; CHAVES.forEach((k) => { const v = g[k]; if (v !== undefined && v !== DEF[k]) (s = s || {})[k] = v; });
    const m = g.getTransform && g.getTransform(), l = g.getLineDash && g.getLineDash(); if (m && !m.isIdentity) (s = s || {}).m = [m.a, m.b, m.c, m.d, m.e, m.f]; if (l && l.length) (s = s || {}).l = l; return s;
  }
  function porEstado(g, s) { if (!s) return; if (s.m) g.setTransform(...s.m); if (s.l) g.setLineDash(s.l); for (const k in s) if (k !== 'm' && k !== 'l') { try { g[k] = s[k]; } catch (e) { /* ignora */ } } }

  /* ───────── adormecer e acordar ───────── */
  const PROPS = {
    width: { configurable: true, enumerable: true, get() { return this._ts379.w; }, set(v) { acordar(this._ts379, true, true); this.width = v; } },
    height: { configurable: true, enumerable: true, get() { return this._ts379.h; }, set(v) { acordar(this._ts379, true, true); this.height = v; } },
  };
  /* pegar o contexto é, quase sempre, para desenhar nele ou ler os pontos dele */
  ['getContext', 'toDataURL', 'toBlob', 'captureStream', 'transferControlToOffscreen', 'cloneNode'].forEach((k) => { if (typeof PH[k] === 'function' || k === 'cloneNode') PROPS[k] = { configurable: true, writable: true, value() { acordar(this._ts379, false, k === 'getContext'); return this[k].apply(this, arguments); } }; });
  const DORME = Object.create(PC);   /* o protótipo do contexto adormecido: o primeiro uso acorda e segue como se nada houvesse */
  Object.getOwnPropertyNames(PC).forEach((k) => {
    if (k === 'constructor' || k === 'canvas') return; const d = Object.getOwnPropertyDescriptor(PC, k); if (!d) return; const de = (g) => { const c = g.canvas, r = c && c._ts379; if (r && r.vig) acordar(r, false, true); else Object.setPrototypeOf(g, PC); };
    if (typeof d.value === 'function') Object.defineProperty(DORME, k, { configurable: true, writable: true, value: function () { de(this); return PC[k].apply(this, arguments); } });
    else if (d.get) Object.defineProperty(DORME, k, { configurable: true, get() { de(this); return this[k]; }, set(v) { de(this); this[k] = v; } });
  });
  /* a vigia entra ANTES de a imagem ir para o trabalhador: a gravura que terminava de chegar do disco era desenhada enquanto a versão antiga estava sendo compactada, e a
     antiga voltava por cima dela. Com a vigia, qualquer desenho nesse intervalo desiste de adormecer */
  function vigiar(r, cv, g) { r.vig = true; Object.defineProperties(cv, PROPS); Object.setPrototypeOf(g, DORME); }
  function liberar(r, cv, g) { r.vig = false; for (const k in PROPS) delete cv[k]; Object.setPrototypeOf(g, PC); }
  function deitar(r, q) {
    r.indo = false; const cv = r.r.deref(); if (!cv || r.q || !r.vig) return; const g = gc0.call(cv, '2d');
    if (r.v !== r.vPed) { liberar(r, cv, g); return; }   /* foi usado enquanto era compactado */
    if (q.length > r.b * 0.75) { liberar(r, cv, g); r.ruim = true; est.ruins++; return; }
    Object.setPrototypeOf(g, PC); r.st = lerEstado(g); r.q = q; dW.set.call(cv, 1); dH.set.call(cv, 1); Object.setPrototypeOf(g, DORME); est.adormeceu++;
  }
  function acordar(r, semImagem, desenho) {
    const cv = r.r.deref(), q = r.q; if (!cv || !r.vig) return; const t = agora(), g = gc0.call(cv, '2d'); liberar(r, cv, g); r.q = null; if (!q) { r.v++; r.t = t; if (desenho) r.din = t + VIVO; return; } dW.set.call(cv, r.w); dH.set.call(cv, r.h);
    if (!semImagem) g.putImageData(new ImageData(qoiLe(q, r.w * r.h), r.w, r.h), 0, 0); porEstado(g, r.st); r.st = null; r.v++; r.t = agora(); if (desenho) r.din = r.t + VIVO;
    const d = r.t - t; est.acordou++; est.msAcordar += d; if (d > est.msMaior) est.msMaior = d;
  }
  /** passa a cuidar deste canvas (chamado sozinho quando ele vai para a placa de vídeo; as fábricas de textura e a célula única chamam direto) */
  function anotar(cv) {
    if (!cv || cv.nodeName !== 'CANVAS' || cv._fica379) return null; let r = cv._ts379; if (r) { if (!r.vig) { r.t = agora(); r.v++; if (cv.width !== r.w || cv.height !== r.h) { r.w = cv.width; r.h = cv.height; r.b = r.w * r.h * 4; r.ruim = false; } } return r; }
    const w = cv.width, h = cv.height; if (w * h * 4 < MIN) return null; r = { id: ++nId, r: new WeakRef(cv), w, h, b: w * h * 4, t: agora(), din: 0, q: null, st: null, v: 0, vPed: -1, indo: false, ruim: false, vig: false };
    try { Object.defineProperty(cv, '_ts379', { value: r, configurable: true, enumerable: false }); } catch (e) { return null; } REG.set(r.id, r); return r;
  }

  /* ───────── quem usa a imagem acorda o canvas ───────── */
  const embrulha = (P, k, sobe) => { const f = P && P[k]; if (typeof f !== 'function' || f._ts379) return; const n = function () { const o = sobe ? arguments[arguments.length - 1] : arguments[0]; if (o) { if (sobe) { if (o.nodeName === 'CANVAS') { const r = anotar(o); if (r && r.q) acordar(r); } } else { const r = o._ts379; if (r) { if (r.q) acordar(r); else r.t = agora(); } } } return f.apply(this, arguments); }; n._ts379 = true; P[k] = n; };
  embrulha(PC, 'drawImage'); embrulha(PC, 'createPattern'); embrulha(window, 'createImageBitmap');
  if (window.OffscreenCanvasRenderingContext2D) { embrulha(OffscreenCanvasRenderingContext2D.prototype, 'drawImage'); embrulha(OffscreenCanvasRenderingContext2D.prototype, 'createPattern'); }
  [window.WebGL2RenderingContext, window.WebGLRenderingContext].forEach((C) => { if (C) { embrulha(C.prototype, 'texImage2D', true); embrulha(C.prototype, 'texSubImage2D', true); if (C.prototype.texSubImage3D) embrulha(C.prototype, 'texSubImage3D', true); } });

  /** toda textura feita de um canvas entra na conta ao nascer (as que ainda não foram desenhadas também ocupam memória) */
  function acompanhar(T) { const C = T && T.CanvasTexture; if (!C || C._ts379) return T; const N = class CanvasTexture extends C { constructor(cv, ...a) { super(cv, ...a); anotar(cv); } }; N._ts379 = true; try { T.CanvasTexture = N; } catch (e) { /* fica com o registro na ida para a placa */ } return T; }
  if (window.THREE) acompanhar(window.THREE); if (typeof Engine3D !== 'undefined' && Engine3D._loadThreeViaScriptTag) { const c0 = Engine3D._loadThreeViaScriptTag; Engine3D._loadThreeViaScriptTag = function () { return c0.apply(this, arguments).then(acompanhar); }; }

  /* ───────── passou do limite? os mais antigos adormecem, em fatias curtas; andando no 3D, fatias bem mais espaçadas ───────── */
  /* [379ª] SUBINDO A TORRE DEPRESSA, o 7º e o 8º andar criam 700 MB de desenhos em segundos, e a compactação, feita aos poucos para não atrapalhar, ficava para trás: a aba do navegador
     de teste chegou a 4 GB e fechou. Passando do dobro do limite há pressa: fatias maiores, em seguida, e basta 4 s sem uso. */
  let aperto = 1; const pressa = () => aperto > 2;
  let correndo = false; const mexendo = () => { const R = window.Repouso378; return !!R && agora() - R.ultimoGesto() < 1200; };
  const correr = () => { if (correndo) return; correndo = true; const passo = () => { let mais = false; try { mais = est.trabalhando = volta(); } catch (e) { if (!est.erro) { est.erro = String(e && e.message || e); console.warn('[Texturas 379]', e); } } if (mais) setTimeout(passo, pressa() ? 25 : mexendo() ? 260 : 45); else correndo = false; }; passo(); };
  /** devolve true enquanto houver o que adormecer */
  function volta() {
    let vivas = 0, guard = 0, poup = 0, dorm = 0; REG.forEach((r, id) => { const cv = r.r.deref(); if (!cv) { REG.delete(id); return; } if (r.q && cv.isConnected) acordar(r); /* foi posto na página (prévia, janela) */ if (r.q) { guard += r.q.length; poup += r.b - r.q.length; dorm++; } else vivas += r.b; });
    est.anotadas = REG.size; est.dormindo = dorm; est.mbVivas = Math.round(vivas / 1048576); est.mbGuardadas = +(guard / 1048576).toFixed(1); est.mbPoupadas = Math.round(poup / 1048576);
    const c = cfg(); if (c.ativo === false) { if (dorm) REG.forEach((r) => { if (r.q) acordar(r); }); return false; }
    aperto = vivas / (limite() * 1048576); let passa = vivas - limite() * 1048576; if (passa <= 0) return false; const corre = pressa(); if (PED.size > (corre ? 10 : 0)) return true; const t = agora(), quieto = corre ? 4000 : PARADO, L = []; REG.forEach((r) => { if (r.q || r.indo || r.ruim || t - r.t < quieto || t < r.din) return; L.push(r); }); if (!L.length) return false;
    L.sort((a, b) => a.t - b.t); const tb = trabalhador(), fim = t + (corre ? 14 : 6), max = corre ? 24 : 6; let n = 0;
    for (const r of L) {
      if (passa <= 0 || n >= max || agora() > fim) break; const cv = r.r.deref(); if (!cv || cv.isConnected) continue; const g = gc0.call(cv, '2d'); if (!g || cv.width !== r.w || cv.height !== r.h) { if (g) anotar(cv); else r.ruim = true; continue; }
      let I; try { I = g.getImageData(0, 0, r.w, r.h); } catch (e) { r.ruim = true; continue; }   /* imagem de outro endereço: o navegador não deixa ler */
      n++; passa -= r.b; r.vPed = r.v; r.indo = true; vigiar(r, cv, g);
      if (tb) { PED.set(r.id, r); tb.postMessage({ id: r.id, n: r.w * r.h, b: I.data.buffer }, [I.data.buffer]); } else { deitar(r, qoiFaz(new Uint8Array(I.data.buffer), r.w * r.h)); break; }
    }
    return n > 0;
  }
  setInterval(() => { if (REG.size) correr(); }, 1500);

  /* ───────── a cópia que está na placa ───────── */
  const TX = new Map(); let nT = 0, rel = 0, tQ = 0, Rp = null;   /* rel: relógio que só anda enquanto o 3D desenha */
  const limitePlaca = () => { const m = +cfg().limiteMB; return m >= 16 ? Math.round(m * 1.5) : (navigator.deviceMemory || 4) <= 4 ? 128 : 384; };
  const pesoTex = (t) => { const i = t.image; if (!i || i.data || !(i.nodeName === 'CANVAS' || i.nodeName === 'IMG' || (window.ImageBitmap && i instanceof ImageBitmap))) return 0; return (i.naturalWidth || i.width || 0) * (i.naturalHeight || i.height || 0) * 4 * (t.generateMipmaps === false ? 1 : 1.33); };
  function vigiarPlaca() {
    const V = window.View3D, E = V && V._engine, R = E && E.renderer, PR = R && R.properties; if (!PR) { if (Rp) { Rp = null; TX.clear(); est.mbPlaca = 0; } return; }
    if (Rp !== R) { Rp = R; TX.clear(); if (!PR._ts379) { const g0 = PR._ts379 = PR.get; PR.get = function (o) { if (o.isTexture === true) { if (o._u379 === undefined) { try { Object.defineProperty(o, '_u379', { value: rel, writable: true, configurable: true }); } catch (e) { /* congelada */ } if (!o.isRenderTargetTexture && !o.isDataTexture && !o.isDataArrayTexture && !o.isVideoTexture && !o.isCubeTexture) TX.set(++nT, new WeakRef(o)); } else o._u379 = rel; } return g0(o); }; const r0 = R.render; R.render = function (s) { if (s === E.scene) { const t = agora(); rel += Math.min(250, t - tQ); tQ = t; } return r0.apply(this, arguments); }; } }
    const L = []; let tot = 0; const g0 = PR._ts379; TX.forEach((w, id) => { const t = w.deref(); if (!t) { TX.delete(id); return; } const p = g0(t); if (!p.__webglTexture) return; const b = pesoTex(t); if (!b) return; tot += b; L.push([t, b]); });
    est.naPlaca = L.length; est.mbPlaca = Math.round(tot / 1048576); if (cfg().ativo === false) return;
    let passa = tot - limitePlaca() * 1048576; if (passa <= 0) return; L.sort((a, b) => a[0]._u379 - b[0]._u379); let n = 0; const muito = tot > limitePlaca() * 2097152, espera = muito ? 9000 : 45000, max = muito ? 90 : 24;   /* no dobro do limite, 9 s fora da tela já bastam */
    for (const [t, b] of L) { if (passa <= 0 || rel - t._u379 < espera || n >= max) break; t.dispose(); passa -= b; n++; est.saiuDaPlaca = (est.saiuDaPlaca || 0) + 1; }
  }
  setInterval(() => { try { vigiarPlaca(); } catch (e) { if (!est.erroP) { est.erroP = String(e && e.message || e); console.warn('[Texturas 379] placa', e); } } }, 1500);

  /* ───────── Configurações 3D ───────── */
  function secao() {
    const ref = document.getElementById('mc-lodmalhas372') || document.getElementById('mc-render375'); let d = document.getElementById('mc-tex379'); if (!ref || !ref.parentNode) return;
    if (!d) {
      const c = cfg(); d = document.createElement('details'); d.id = 'mc-tex379'; d.style.cssText = 'margin-top:10px;padding:6px 8px;border:1px solid rgba(45,212,191,.5);border-radius:8px';
      const op = [[0, 'Automático (' + ((navigator.deviceMemory || 4) <= 4 ? 96 : 256) + ' MB neste computador)'], [64, '64 MB'], [128, '128 MB'], [256, '256 MB'], [512, '512 MB'], [1024, '1 GB']];
      d.innerHTML = '<summary title="Cada placa, quadro, painel e rótulo é um desenho. Depois de ir para a placa de vídeo, a cópia que fica na memória do navegador só é usada se a cena for refeita."><b>🧠 Memória das texturas</b></summary><div style="display:flex;flex-direction:column;gap:6px;margin-top:6px;font-size:13px">'
        + '<label title="Os desenhos parados há mais tempo são compactados, sem perda, e voltam na hora em que forem usados. Desligado: todos ficam inteiros na memória."><input type="checkbox" data-t379="ativo"' + (c.ativo !== false ? ' checked' : '') + '> Compactar os desenhos sem uso</label>'
        + '<label data-t379-l style="display:flex;gap:6px;align-items:center;justify-content:space-between" title="Quanto pode ficar inteiro na memória antes de começar a compactar. Na placa de vídeo o limite é 1,5 vez este: acima dele saem as texturas que não aparecem há 45 s.">Manter inteiros até <select data-t379="limiteMB">' + op.map(([v, t]) => '<option value="' + v + '"' + ((+c.limiteMB || 0) === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label><div data-t379-v style="opacity:.8;font-size:12px"></div></div>';
      d.addEventListener('change', (e) => { const k = e.target.dataset.t379; if (!k) return; MapConfig.set({ texturasSoltas379: Object.assign({}, cfg(), { [k]: k === 'ativo' ? e.target.checked : +e.target.value }) }); setTimeout(secao, 60); });
      ref.parentNode.insertBefore(d, ref.nextSibling);
    }
    const lig = cfg().ativo !== false, l = d.querySelector('[data-t379-l]'); if (l._lig !== lig) { l._lig = lig; l.style.opacity = lig ? '' : '.45'; l.querySelector('select').disabled = !lig; }
    const v = d.querySelector('[data-t379-v]'); if (d.open && v) { const t = est.anotadas + ' desenhos' + (est.trabalhando ? ' (compactando…)' : '') + ' · inteiros: ' + (est.anotadas - est.dormindo) + ' (' + est.mbVivas + ' MB) · compactados: ' + est.dormindo + ' (' + String(est.mbGuardadas).replace('.', ',') + ' MB no lugar de ' + Math.round(est.mbPoupadas + est.mbGuardadas) + ')' + (est.naPlaca ? ' · na placa: ' + est.naPlaca + ' (' + est.mbPlaca + ' MB' + (est.saiuDaPlaca ? '; ' + est.saiuDaPlaca + ' já saíram' : '') + ')' : ''); if (v.textContent !== t) v.textContent = t; }
  }
  setInterval(() => { try { secao(); } catch (e) { /* ignora */ } }, 900);
  /** [379ª] foto que só serve para ser desenhada num canvas. Com <img>, o navegador guarda a foto aberta num depósito dele (453 MB na torre, com 100 gravuras e 34 pinturas) mesmo
      depois de desenhada. Aqui ela é aberta fora do depósito, e quem desenhou fecha (`foto.close()`). → promessa de ImageBitmap */
  function foto(b64, tipo) { const s = atob(b64), n = s.length, u = new Uint8Array(n); for (let i = 0; i < n; i++) u[i] = s.charCodeAt(i); return createImageBitmap(new Blob([u], { type: tipo || 'image/jpeg' })); }
  window.TexturasSoltas379 = { est, cfg, limite, foto, anotar, volta, acordar: (cv) => { const r = cv && cv._ts379; if (r && r.q) acordar(r); }, _qoi: [qoiFaz, qoiLe], _reg: REG, /** adormece já, para os testes */ _dormir(cv) { const r = anotar(cv); if (!r || r.vig) return false; const g = gc0.call(cv, '2d'), I = g.getImageData(0, 0, r.w, r.h); r.vPed = r.v; vigiar(r, cv, g); deitar(r, qoiFaz(new Uint8Array(I.data.buffer), r.w * r.h)); return !!r.q; } };
})();
