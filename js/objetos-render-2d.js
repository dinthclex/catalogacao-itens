/* =====================================================================================================================
 * js/objetos-render-2d.js — [252ª] RENDER 3D DOS OBJETOS NA JANELA "OBJETOS" DO MAPA 2D (window.RenderObjetos2D).
 *
 * Pedido: "No mapa 2D, em Objetos (janela 'Ferramentas'->'Objetos'), deve haver uma opção para ver o render do objeto, assim como é em 'Acessar
 * modelos' no modo 'Galeria', em vez do desenho 2D. Como são caixas pequenas, o render deve ser mais rápido e pode ficar armazenado até um
 * próximo carregamento de página, em uma folha com todos os renders (atualizando apenas se houver alteração da forma do objeto).
 * Independente do modo selecionado, se clicar na caixa do objeto a fim de selecioná-lo, na janela 'Objetos', ao passar o cursor por cima da
 * caixa do objeto selecionado, deve aparecer próximo o render daquele objeto no mesmo tamanho que aparece em 'Acessar modelos' no modo
 * 'Galeria' (este é feito na hora, sem precisar ficar guardando todos, ficando guardado apenas o último render feito [...])."
 *
 *   • Seletor "Ícones" no topo da janela Objetos: "Desenho 2D" (como sempre) ou "Render 3D". A escolha fica gravada.
 *   • Render 3D: cada tipo é fotografado no estúdio 3D (o mesmo do "Acessar modelos", vista 3/4, modelo padrão do tipo) numa imagem PEQUENA
 *     (128 × 128) e copiado para uma FOLHA única (canvas de 12 colunas, células de 96 px). A folha fica guardada no navegador (IndexedDB
 *     próprio 'catalogo-folha-objetos'): no próximo carregamento da página os ícones aparecem na hora. Cada célula guarda a ASSINATURA da forma
 *     do tipo (código do construtor + medidas do modelo padrão + versão): só o tipo cuja forma mudou é fotografado de novo.
 *   • Ordem: só os ícones VISÍVEIS na janela (os outros esperam a rolagem), um por vez, com o navegador respirando entre um e outro.
 *   • Prévia ao passar o cursor no objeto SELECIONADO (em qualquer modo): render de 360 × 240 (o tamanho da Galeria), feito na hora, com o
 *     modelo escolhido na barra "Modelo"; guarda só o ÚLTIMO (passar o cursor de novo no mesmo objeto não refaz).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const VER = 'f252', CEL = 96, COLS = 12, RENDER = 128;
  const RO = { modo: 'desenho', folha: null, ctx: null, celulas: {}, fila: new Set(), ocupado: false, estudio: null, estudioP: null, _ult: null, _salvarT: null, _pronta: null,
    visiveis: new Set(), lentos: new Set(), rolandoAte: 0 };
  /* [314ª] pedido verbatim: "No mapa 2D, na janela 'Ferramentas', em 'Objetos', o campo 'Ícones', ao selecionar 'Render 3D (como a Galeria)',
     começa a renderizar os ícones, porém para de renderizar, em algum momento, mesmo faltando ícones para serem renderizados. [...] Acredito que é
     por causa dos que demoram mais para renderizar, estes devem ser pulados, para não bloquear as renderizações dos demais, sendo feitos por
     último. Para todos, sempre em segundo plano para não travar o app, nem a rolagem dessa janela de 'Objetos'."
     • A fila agora escolhe primeiro os ícones VISÍVEIS e rápidos; um tipo que levou mais de LIMITE_LENTO ms vira "lento" (lembrado no navegador,
       localStorage 'ro2dLentos') e passa a ser feito só depois de todos os outros — inclusive nas próximas visitas.
     • A compilação dos shaders de um ícone espera no máximo 1,2 s (antes 4 s); o que falta é desenhado assim mesmo.
     • Enquanto a grade está rolando (e 300 ms depois), nenhum ícone começa; entre um ícone e outro o navegador respira (requestIdleCallback).
     • Ícones que saíram da tela não seguram a fila: voltam a ser pedidos quando reaparecem. */
  const LIMITE_LENTO = 700;
  try { (JSON.parse(localStorage.getItem('ro2dLentos') || '[]') || []).forEach((t) => RO.lentos.add(t)); } catch (e) { /* ignora */ }
  const gravarLentos = () => { try { localStorage.setItem('ro2dLentos', JSON.stringify([...RO.lentos].slice(-400))); } catch (e) { /* ignora */ } };
  /** próximo da fila: visível e rápido → rápido → lento (visível antes) */
  function proximo() {
    let alvo = null, nivel = 9;
    for (const t of RO.fila) { const n = (RO.lentos.has(t) ? 2 : 0) + (RO.visiveis.has(t) ? 0 : 1); if (n < nivel) { nivel = n; alvo = t; if (n === 0) break; } }
    return alvo;
  }
  const esperarRolagem = async () => { for (let i = 0; i < 200 && performance.now() < RO.rolandoAte; i++) await new Promise((r) => setTimeout(r, 60)); };
  const SEM = { porta: 1, janela: 1, parede: 1, piso: 1, texto: 1, cubo: 1 };   /* ferramentas do 2D (não são objetos fotografáveis) */
  const lerModo = async () => { try { return (window.DB && DB.getSetting) ? await DB.getSetting('mapa2dObjPickerIcones', 'desenho') : 'desenho'; } catch (e) { return 'desenho'; } };
  const gravarModo = (v) => { try { window.DB && DB.setSetting && DB.setSetting('mapa2dObjPickerIcones', v); } catch (e) { /* ignora */ } };

  // ─────────────────────────── assinatura da forma do tipo ───────────────────────────
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
  const _sig = new Map();
  function assinatura(tipo) {
    if (_sig.has(tipo)) return _sig.get(tipo);
    let txt = VER + '|' + tipo;
    try {
      const D = window.ObjDet && ObjDet.REG && ObjDet.REG[tipo];
      if (D) { const m = D.modelos[D.padrao] || {}; txt += '|od|' + D.padrao + '|' + [m.w, m.d, m.h, m.y0].join(',') + '|' + String(m.build || '') + '|' + String(m.depois || ''); }
      else {
        const T = window.ObjectTypes && ObjectTypes.get && ObjectTypes.get(tipo); if (T) txt += '|ot|' + String(T.buildMesh3D || '');
        const P = window.OBJECT3D_PROFILES && OBJECT3D_PROFILES[tipo]; if (P) txt += '|p|' + JSON.stringify(P);
      }
    } catch (e) { /* ignora */ }
    const s = hash(txt); _sig.set(tipo, s); return s;
  }
  const fotografavel = (tipo) => !!tipo && !SEM[tipo] && !!((window.ObjDet && ObjDet.REG && ObjDet.REG[tipo]) || (window.ObjectTypes && ObjectTypes.get && ObjectTypes.get(tipo)) || (window.OBJECT3D_PROFILES && OBJECT3D_PROFILES[tipo]));

  // ─────────────────────────── folha (canvas) + IndexedDB ───────────────────────────
  let dbP = null;
  function idb() {
    if (dbP) return dbP;
    dbP = new Promise((res) => { try { const r = indexedDB.open('catalogo-folha-objetos', 1); r.onupgradeneeded = () => { try { r.result.createObjectStore('folha'); } catch (e) { /* ignora */ } }; r.onsuccess = () => res(r.result); r.onerror = () => res(null); r.onblocked = () => res(null); } catch (e) { res(null); } });
    return dbP;
  }
  function novaFolha(linhas) { const c = document.createElement('canvas'); c.width = COLS * CEL; c.height = Math.max(1, linhas) * CEL; return c; }
  function garantirLinhas(n) {
    const precisa = Math.ceil((n + 1) / COLS); if (RO.folha && RO.folha.height >= precisa * CEL) return;
    const nova = novaFolha(Math.max(precisa, 4)); if (RO.folha) nova.getContext('2d').drawImage(RO.folha, 0, 0); RO.folha = nova; RO.ctx = nova.getContext('2d');
  }
  /** carrega a folha guardada (uma vez por página) */
  function carregar() {
    if (RO._pronta) return RO._pronta;
    RO._pronta = (async () => {
      const db = await idb(); if (!db) { garantirLinhas(0); return; }
      const reg = await new Promise((res) => { try { const q = db.transaction('folha', 'readonly').objectStore('folha').get('folha'); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); } catch (e) { res(null); } });
      if (reg && reg.ver === VER && reg.png && reg.celulas) {
        const img = await new Promise((res) => { const u = URL.createObjectURL(reg.png), i = new Image(); i.onload = () => { URL.revokeObjectURL(u); res(i); }; i.onerror = () => { URL.revokeObjectURL(u); res(null); }; i.src = u; });
        if (img) { RO.folha = novaFolha(Math.ceil(img.height / CEL)); RO.ctx = RO.folha.getContext('2d'); RO.ctx.drawImage(img, 0, 0); RO.celulas = reg.celulas; }
      }
      garantirLinhas(Object.keys(RO.celulas).length);
    })();
    return RO._pronta;
  }
  function salvarDepois() {
    clearTimeout(RO._salvarT);
    RO._salvarT = setTimeout(async () => {
      const db = await idb(); if (!db || !RO.folha) return;
      RO.folha.toBlob((png) => { if (!png) return; try { db.transaction('folha', 'readwrite').objectStore('folha').put({ ver: VER, png, celulas: RO.celulas, t: Date.now() }, 'folha'); } catch (e) { /* cota cheia: fica só nesta página */ } }, 'image/png');
    }, 1500);
  }
  /** célula válida (existe e a forma não mudou) */
  const celulaOk = (tipo) => { const c = RO.celulas[tipo]; return !!(c && c.sig === assinatura(tipo)); };
  function indiceLivre(tipo) { const c = RO.celulas[tipo]; if (c) return c.i; const usados = new Set(Object.values(RO.celulas).map((x) => x.i)); let i = 0; while (usados.has(i)) i++; return i; }

  // ─────────────────────────── estúdio e fila ───────────────────────────
  async function estudio() {
    if (RO.estudio) return RO.estudio;
    if (!RO.estudioP) RO.estudioP = window.ObjDocs._criarEstudio(RENDER, RENDER, { chaoDoMapa: true }).then((e) => { RO.estudio = e; RO.estudioP = null; return e; }, (err) => { RO.estudioP = null; throw err; });
    return RO.estudioP;
  }
  const respirar = () => new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(() => r(), { timeout: 80 }) : setTimeout(r, 0)));
  async function processar() {
    if (RO.ocupado) return; RO.ocupado = true;
    try {
      await carregar();
      while (RO.fila.size && RO.modo === 'render') {
        await esperarRolagem();
        const tipo = proximo(); if (!tipo) break; RO.fila.delete(tipo);
        if (celulaOk(tipo)) { pintarTodos(tipo); continue; }
        if (!window.ObjDocs || !ObjDocs._criarEstudio) break;
        const t0 = performance.now();
        try {
          const est = await estudio(); await ObjDocs._foto(est, tipo, { vista: 'tres_quartos', limiteCompilarMs: 1200 });
          if (performance.now() - t0 > LIMITE_LENTO && !RO.lentos.has(tipo)) { RO.lentos.add(tipo); gravarLentos(); }
          const i = indiceLivre(tipo); garantirLinhas(i); const x = (i % COLS) * CEL, y = Math.floor(i / COLS) * CEL;
          RO.ctx.clearRect(x, y, CEL, CEL); RO.ctx.drawImage(est.canvas, 0, 0, est.canvas.width, est.canvas.height, x, y, CEL, CEL);
          RO.celulas[tipo] = { i, sig: assinatura(tipo) }; salvarDepois();
        } catch (e) { RO.celulas[tipo] = { i: indiceLivre(tipo), sig: assinatura(tipo), falhou: true }; }
        pintarTodos(tipo);
        await respirar();
      }
    } finally { RO.ocupado = false; }
    if (!RO.fila.size && RO.estudio) { const e = RO.estudio; setTimeout(() => { if (!RO.ocupado && !RO.fila.size && RO.estudio === e) { try { e.dispose(); } catch (er) { /* ignora */ } RO.estudio = null; } }, 8000); }   /* estúdio liberado depois de um tempo parado */
  }
  /** desenha a célula do tipo nos ícones da janela */
  function pintarItem(btn) {
    const tipo = btn.dataset.key, ic = btn.querySelector('.ic'); if (!ic) return;
    if (RO.modo !== 'render' || !fotografavel(tipo)) { const cv = ic.querySelector('canvas.ro-thumb'); if (cv) { cv.remove(); const s = ic.querySelector('svg'); if (s) s.style.display = ''; } return; }
    const c = RO.celulas[tipo]; if (!c || c.falhou || c.sig !== assinatura(tipo) || !RO.folha) { ic.classList.add('ro-esperando'); return; }
    let cv = ic.querySelector('canvas.ro-thumb'); if (!cv) { cv = document.createElement('canvas'); cv.className = 'ro-thumb'; cv.width = CEL; cv.height = CEL; ic.appendChild(cv); }
    const s = ic.querySelector('svg'); if (s) s.style.display = 'none'; ic.classList.remove('ro-esperando');
    const g = cv.getContext('2d'); g.clearRect(0, 0, CEL, CEL); g.drawImage(RO.folha, (c.i % COLS) * CEL, Math.floor(c.i / COLS) * CEL, CEL, CEL, 0, 0, CEL, CEL);
  }
  function pintarTodos(tipo) { document.querySelectorAll('#map-obj-picker-grid .map-obj-pick-item[data-key="' + (window.CSS && CSS.escape ? CSS.escape(tipo) : tipo) + '"]').forEach(pintarItem); }

  // ─────────────────────────── janela Objetos: seletor, observadores, prévia ───────────────────────────
  function css() {
    if (document.getElementById('ro2d-css')) return; const st = document.createElement('style'); st.id = 'ro2d-css';
    st.textContent = '.map-obj-pick-item .ic canvas.ro-thumb{width:100%;height:100%;max-width:56px;max-height:56px;border-radius:6px;display:block;margin:0 auto;object-fit:cover}.map-obj-pick-item .ic.ro-esperando{opacity:.55}.map-obj-pick-item .ic:has(canvas.ro-thumb){width:46px;height:46px;display:block}'
      + '.ro2d-barra{display:flex;align-items:center;gap:6px;padding:2px 8px 4px;font-size:12px}.ro2d-barra select{flex:1;min-width:0}'
      + '.ro2d-previa{position:fixed;z-index:100000;width:360px;border-radius:10px;overflow:hidden;background:#0f172a;border:1px solid rgba(255,255,255,.25);box-shadow:0 10px 30px rgba(0,0,0,.55);pointer-events:none;color:#e2e8f0;font:12px system-ui}'
      + '.ro2d-previa .img{width:360px;height:240px;display:flex;align-items:center;justify-content:center;background:linear-gradient(#7ea7dd,#1c2c4a 55%,#16223a);color:#cfe0ff}.ro2d-previa .img img{width:100%;height:100%;object-fit:cover;display:block}.ro2d-previa .leg{padding:5px 8px}';
    document.head.appendChild(st);
  }
  function decorar(panel) {
    if (!panel || panel._ro2d) return; panel._ro2d = true; css();
    const grid = panel.querySelector('#map-obj-picker-grid'); if (!grid) return;
    /* seletor "Ícones" logo acima da grade */
    const barra = document.createElement('div'); barra.className = 'ro2d-barra';
    barra.innerHTML = '<span title="Como mostrar cada objeto nas caixas">Ícones:</span><select id="map-obj-picker-icones"><option value="desenho">Desenho 2D</option><option value="render">Render 3D (como a Galeria)</option></select>';
    grid.insertAdjacentElement('beforebegin', barra);
    const sel = barra.querySelector('select'); sel.value = RO.modo;
    ['click', 'mousedown', 'pointerdown', 'keydown'].forEach((ev) => sel.addEventListener(ev, (e) => e.stopPropagation()));
    sel.addEventListener('change', () => { RO.modo = sel.value === 'render' ? 'render' : 'desenho'; gravarModo(RO.modo); aplicar(grid); });
    /* a grade é refeita (busca, organizar): reaplica */
    const mo = new MutationObserver(() => aplicar(grid)); mo.observe(grid, { childList: true });
    /* só os visíveis entram na fila */
    panel._roObs = (typeof IntersectionObserver !== 'undefined') ? new IntersectionObserver((ents) => { ents.forEach((en) => { const t = en.target.dataset.key; if (en.isIntersecting) RO.visiveis.add(t); else RO.visiveis.delete(t); if (en.isIntersecting && RO.modo === 'render' && fotografavel(t) && !celulaOk(t)) RO.fila.add(t); }); processar(); }, { root: grid, rootMargin: '60px' }) : null;
    /* prévia ao passar o cursor no objeto selecionado */
    grid.addEventListener('pointerover', (e) => { const b = e.target.closest && e.target.closest('.map-obj-pick-item.active[data-key]'); if (b) previa(b); });
    grid.addEventListener('pointerout', (e) => { const b = e.target.closest && e.target.closest('.map-obj-pick-item.active[data-key]'); if (b && !(e.relatedTarget && b.contains(e.relatedTarget))) esconderPrevia(); });
    grid.addEventListener('scroll', () => { esconderPrevia(); RO.rolandoAte = performance.now() + 300; }, { passive: true });   /* [314ª] não começa ícone durante a rolagem */
    aplicar(grid);
  }
  function aplicar(grid) {
    const panel = grid.closest('.map-obj-picker-panel'), obs = panel && panel._roObs;
    grid.querySelectorAll('.map-obj-pick-item[data-key]').forEach((b) => { pintarItem(b); if (obs) { obs.unobserve(b); if (RO.modo === 'render') obs.observe(b); } });
    if (RO.modo === 'render') { carregar().then(() => grid.querySelectorAll('.map-obj-pick-item[data-key]').forEach(pintarItem)); if (!obs) { grid.querySelectorAll('.map-obj-pick-item[data-key]').forEach((b) => { if (fotografavel(b.dataset.key) && !celulaOk(b.dataset.key)) RO.fila.add(b.dataset.key); }); processar(); } }
  }
  /* [280ª] cache das prévias grandes: memória (sessão) + IndexedDB (entre sessões) */
  const PREV = { mem: new Map(), dbP: null,
    db() { if (this.dbP) return this.dbP; this.dbP = new Promise((res) => { try { const r = indexedDB.open('catalogo-previas-objetos', 1); r.onupgradeneeded = () => { try { r.result.createObjectStore('p'); } catch (e) { /* ignora */ } }; r.onsuccess = () => res(r.result); r.onerror = () => res(null); r.onblocked = () => res(null); } catch (e) { res(null); } }); return this.dbP; },
    async ler(k) { const d = await this.db(); if (!d) return null; return new Promise((res) => { try { const q = d.transaction('p', 'readonly').objectStore('p').get(k); q.onsuccess = () => { const v = q.result || null; if (v) this.mem.set(k, v); res(v); }; q.onerror = () => res(null); } catch (e) { res(null); } }); },
    async gravar(k, v) { const d = await this.db(); if (!d) return; try { d.transaction('p', 'readwrite').objectStore('p').put(v, k); } catch (e) { /* ignora */ } },
  };
  let estPrev = null, estPrevP = null, tSoltar = 0, filaFoto = Promise.resolve();
  /** uma foto por vez no estúdio compartilhado (prévia e pré-carga não se atropelam) */
  function fotoSerial(est, tipo, op) { const p = filaFoto.then(() => ObjDocs._foto(est, tipo, op)); filaFoto = p.catch(() => null); return p; }
  function estudioPrevia() { clearTimeout(tSoltar); if (estPrev) return Promise.resolve(estPrev); if (!estPrevP) estPrevP = ObjDocs._criarEstudio(360, 240, { chaoDoMapa: true }).then((e) => { estPrev = e; estPrevP = null; return e; }); return estPrevP; }
  function soltarEstudioDepois() { clearTimeout(tSoltar); tSoltar = setTimeout(() => { if (estPrev) { try { estPrev.dispose(); } catch (e) { /* ignora */ } estPrev = null; } }, 20000); }
  function placeholder(btn) { const cv = btn.querySelector('canvas.ro-thumb'); if (cv) { try { return '<img alt="" style="width:auto;height:70%;object-fit:contain;image-rendering:auto;filter:saturate(1.05)" src="' + cv.toDataURL() + '">'; } catch (e) { /* ignora */ } } const sv = btn.querySelector('.ic svg'); return sv ? '<div style="width:120px;height:120px;opacity:.85">' + sv.outerHTML.replace(/width="\d+"/, 'width="120"').replace(/height="\d+"/, 'height="120"') + '</div>' : 'renderizando…'; }
  /** quando o computador está livre, já prepara as prévias dos 2 itens seguintes da grade */
  function prefetchVizinhos(btn) {
    const ric = window.requestIdleCallback || ((f) => setTimeout(f, 400)); ric(async () => {
      let b = btn; for (let i = 0; i < 2; i++) { b = b && b.nextElementSibling; if (!b || !b.dataset || !b.dataset.key || !fotografavel(b.dataset.key)) continue; const t = b.dataset.key, MV = window.MapView, md = (MV && MV._objectStampModelo && MV._objectStampModelo[t]) || null, k = t + '|' + (md || '') + '|' + assinatura(t);
        if (PREV.mem.has(k) || await PREV.ler(k)) continue; try { const est = await estudioPrevia(); const u = await fotoSerial(est, t, { modelo: md || undefined, vista: 'tres_quartos' }); soltarEstudioDepois(); if (u) { PREV.mem.set(k, u); PREV.gravar(k, u); } } catch (e) { /* ignora */ } }
    });
  }
  /* prévia grande (360 × 240), feita na hora; guarda só a última */
  let elPrev = null, pedido = 0;
  function esconderPrevia() { pedido++; if (elPrev) { elPrev.remove(); elPrev = null; } }
  async function previa(btn) {
    const tipo = btn.dataset.key; if (!fotografavel(tipo) || !window.ObjDocs || !ObjDocs._criarEstudio) return;
    const MV = window.MapView, modelo = (MV && MV._objectStampModelo && MV._objectStampModelo[tipo]) || null, chave = tipo + '|' + (modelo || '') + '|' + assinatura(tipo);
    const pan = btn.closest('.map-obj-picker-panel'), rb = btn.getBoundingClientRect(), rp = pan ? pan.getBoundingClientRect() : rb, r = { left: rp.left, right: rp.right, top: rb.top, height: rb.height }, W = 360   /* ao lado da janela (sem cobrir a grade) */, H = 240 + 26, x = r.right + 10 + W > window.innerWidth ? Math.max(6, r.left - W - 10) : r.right + 10, y = Math.max(6, Math.min(window.innerHeight - H - 6, r.top + r.height / 2 - H / 2));
    css(); if (!elPrev) { elPrev = document.createElement('div'); elPrev.className = 'ro2d-previa'; document.body.appendChild(elPrev); }
    elPrev.style.left = x + 'px'; elPrev.style.top = y + 'px';
    const rot = (btn.querySelector('.t') || {}).textContent || tipo, D = window.ObjDet && ObjDet.REG && ObjDet.REG[tipo], sub = D ? ((D.modelos[modelo || D.padrao] || {}).rotulo || '') : '';
    const legenda = '<div class="leg"><b>' + rot + '</b>' + (sub ? ' — ' + sub : '') + '</div>';
    /* [280ª] "toda vez que se coloca o cursor, fica por algum tempo uma região preta e só depois é preenchido [...] Não está persistente":
       as prévias ficam num CACHE persistente (memória + IndexedDB 'catalogo-previas-objetos'), o estúdio 3D é reaproveitado entre os
       passes do cursor (não é criado/destruído a cada item) e, enquanto a prévia nova é feita, aparece NA HORA a miniatura do item (ou o ícone) */
    const mem = PREV.mem.get(chave) || (RO._ult && RO._ult.chave === chave ? RO._ult.url : null);
    if (mem) { elPrev.innerHTML = '<div class="img"><img alt="" src="' + mem + '"></div>' + legenda; prefetchVizinhos(btn); return; }
    const meu = ++pedido;
    elPrev.innerHTML = '<div class="img">' + placeholder(btn) + '</div>' + legenda;
    let url = await PREV.ler(chave);
    if (!url) { try { const est = await estudioPrevia(); url = await fotoSerial(est, tipo, { modelo: modelo || undefined, vista: 'tres_quartos' }); soltarEstudioDepois(); } catch (e) { url = null; } if (url) PREV.gravar(chave, url); }
    if (url) { RO._ult = { chave, url }; PREV.mem.set(chave, url); if (PREV.mem.size > 240) PREV.mem.delete(PREV.mem.keys().next().value); }
    prefetchVizinhos(btn);
    if (meu !== pedido || !elPrev) return;
    const box = elPrev.querySelector('.img'); if (box) box.innerHTML = url ? '<img alt="" src="' + url + '">' : 'sem imagem 3D';
  }

  // ─────────────────────────── gancho na janela Objetos ───────────────────────────
  async function instalar() {
    const MV = window.MapView; if (!MV || !MV._openObjectPickerPanel || MV._ro2d) return !!MV;
    MV._ro2d = true; RO.modo = await lerModo();
    const o0 = MV._openObjectPickerPanel;
    MV._openObjectPickerPanel = async function () { const r = await o0.apply(this, arguments); try { decorar(this._objectPickerEl); } catch (e) { console.warn('[RenderObjetos2D]', e); } return r; };
    const c0 = MV._closeObjectPickerPanel; if (c0) MV._closeObjectPickerPanel = function () { esconderPrevia(); return c0.apply(this, arguments); };
    return true;
  }
  instalar().then((ok) => { if (!ok) { const t = setInterval(async () => { if (await instalar()) clearInterval(t); }, 300); setTimeout(() => clearInterval(t), 20000); } });
  Object.assign(RO, { assinatura, carregar, processar, decorar, previa, esconderPrevia, celulaOk, CEL, COLS });
  window.RenderObjetos2D = RO;
})();
