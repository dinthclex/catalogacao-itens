/* =====================================================================================================================
 * js/ambientephotos-extras.js — [284ª rodada, 24/10/2026] "Mapa" → "Fotos": nome do mapa, TEXTO e DESENHO nas fotos, destaque verde da miniatura.
 *
 * Pedidos:
 *   • "Mostrar o nome do mapa atual sem ocupar mais o cabeçalho" → etiqueta pequena e translúcida no canto de cima da foto (logo abaixo do
 *     cabeçalho e das fileiras de miniaturas), sem receber cliques.
 *   • "Adicionar 'Texto' e 'Desenho' (lápis + formas: quadrado, retângulo, elipse, seta…) nas fotos, simples, com opções nas 'configurações
 *     2D' de Mapa→Fotos (botões ativos na lateral direita)" → dois botões novos na gaveta da direita (🔤 Texto e 🖌️ Desenho; cada um pode ser
 *     escondido em ⚙️ Configurações 2D › "Mapa" → "Fotos"), cada um abre a sua fileira embaixo:
 *       🔤  ➕ Texto (toque na foto e digite) · 🗑️ Apagar · cor · tamanho
 *       🖌️  ✏️ Lápis · ▭ Retângulo · ⬜ Quadrado · ◯ Elipse · ➜ Seta · 🗑️ Apagar · cor · espessura
 *     As anotações ficam na foto (photo.anotacoes284, coordenadas normalizadas 0…1 da imagem; espessura/tamanho em pixels da imagem, então
 *     acompanham o zoom), gravadas no banco do navegador junto com a foto e no exportar/importar (a foto vai inteira).
 *   • "Duplo clique na miniatura do carrossel faz toggle de destaque verde persistente no banco do navegador e no exportar/importar" →
 *     photo.destaque284 = true/false (contorno verde na miniatura).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const AP = window.AmbientePhotos; if (!AP) return;
  const FERR_DES = [['lapis', '✏️', 'Lápis (traço livre)'], ['ret', '▭', 'Retângulo (arraste de um canto ao outro)'], ['quad', '⬜', 'Quadrado'], ['elipse', '◯', 'Elipse / círculo'], ['seta', '➜', 'Seta (arraste da base até a ponta)']];
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const uid = () => (window.DB && DB.uuid ? DB.uuid() : 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6));

  /* ─────────────── CSS ─────────────── */
  if (!document.getElementById('amb284-css')) {
    const st = document.createElement('style'); st.id = 'amb284-css';
    st.textContent = '.amb284-mapnome{position:absolute;left:50%;transform:translateX(-50%);z-index:4;pointer-events:none;font-size:11px;line-height:1.2;color:rgba(255,255,255,.88);background:rgba(10,12,16,.45);border:1px solid rgba(255,255,255,.14);border-radius:999px;padding:2px 9px;max-width:60vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.ambphoto-thumb.amb284-destaque{outline:3px solid #22c55e;outline-offset:-3px;box-shadow:0 0 10px rgba(34,197,94,.75)}'
      + '.ambphoto-thumb.amb284-destaque::after{content:"★";position:absolute;left:4px;top:2px;color:#22c55e;font-size:13px;text-shadow:0 0 3px #000}'
      + '.amb284-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.amb284-row .icon-btn.active{outline:2px solid #60a5fa}'
      + '.amb284-row input[type=color]{width:38px;height:32px;padding:0;border:none;background:none}.amb284-row input[type=number]{width:58px}'
      + '.amb284-txtin{position:absolute;z-index:20;min-width:160px;font-size:15px;padding:4px 6px;border-radius:6px;border:2px solid #60a5fa;background:rgba(10,12,16,.9);color:#fff}';
    document.head.appendChild(st);
  }

  /* ─────────────── instalação na abertura ─────────────── */
  const open0 = AP.open;
  AP.open = async function () {
    const r = await open0.apply(this, arguments);
    try { instalar(this); } catch (e) { console.warn('[284ª] Fotos: anotações', e); }
    return r;
  };
  const sync0 = AP._syncStripOffset;
  AP._syncStripOffset = function () {
    const r = sync0.apply(this, arguments);
    try {
      const ov = this._overlayEl, el = ov && ov.querySelector('.amb284-mapnome'), tb = ov && ov.querySelector('.camera-topbar'); if (!el || !tb) return r;
      /* centralizada logo abaixo do cabeçalho; se a fileira de miniaturas estiver deitada (horizontal) embaixo dele, vai para baixo dela */
      let y = tb.offsetHeight + 2; ['#ambphotos-strip', '#ambphotos-strip-patrimonio'].forEach((s) => { const x = ov.querySelector(s); if (x && !x.classList.contains('hidden') && x.offsetHeight && x.offsetWidth > x.offsetHeight * 1.5 && x.offsetWidth > ov.clientWidth * 0.4) y = Math.max(y, x.offsetTop + x.offsetHeight + 6); });
      el.style.top = y + 'px';
    } catch (e) { /* ignora */ }
    return r;
  };
  function instalar(ap) {
    const ov = ap._overlayEl; if (!ov || ov.dataset.amb284) return; ov.dataset.amb284 = '1';
    ap._anot284 = { ferr: null, draft: null, mostraTexto: false, mostraDesenho: false };
    /* nome do mapa */
    const nm = document.createElement('div'); nm.className = 'amb284-mapnome'; nm.textContent = '🗺️ ' + ((ap._map && (ap._map.nome || ap._map.name)) || 'Mapa'); nm.title = 'Mapa atual'; ov.appendChild(nm); ap._syncStripOffset();
    /* botões da gaveta */
    const side = ov.querySelector('#ambphotos-sidemenu');
    const bT = document.createElement('button'); bT.type = 'button'; bT.className = 'icon-btn ambphotos-sidemenu-btn'; bT.id = 'ambphotos-texto284-toggle'; bT.textContent = '🔤'; bT.title = 'Texto: escrever na foto (toque onde o texto começa)';
    const bD = document.createElement('button'); bD.type = 'button'; bD.className = 'icon-btn ambphotos-sidemenu-btn'; bD.id = 'ambphotos-desenho284-toggle'; bD.textContent = '🖌️'; bD.title = 'Desenho: lápis e formas (quadrado, retângulo, elipse, seta) na foto';
    if (side) { side.appendChild(bT); side.appendChild(bD); }
    /* fileiras */
    const wrap = ov.querySelector('#ambphotos-controls-wrap');
    const c = cfg(), cor0 = c.fotoAnotCor284 || '#ff3b30', esp0 = +c.fotoAnotEsp284 || 4, tam0 = +c.fotoAnotTam284 || 28;
    const rowT = document.createElement('div'); rowT.className = 'camera-controls amb284-row hidden'; rowT.id = 'ambphotos-texto284-controls';
    rowT.innerHTML = '<button class="icon-btn" data-ferr="texto" title="Toque na foto onde o texto começa e digite (Enter = nova linha; ✔ no canto da caixa ou clicar fora confirma; Esc cancela)">➕ Texto</button>'
      + '<button class="icon-btn" data-ferr="moverT" title="[285ª] Mover texto: com este botão ligado, o cursor vira a cruz de mover em cima de um texto — clique e arraste para reposicioná-lo">✥ Mover texto</button>'
      + '<button class="icon-btn" data-ferr="apagarT" title="Toque num texto da foto para apagá-lo (o texto sob o cursor fica destacado)">🗑️ Apagar texto</button>'
      + '<label title="Cor do texto" style="display:flex;align-items:center;gap:4px;font-size:12px">🎨<input type="color" id="amb284-cort" value="' + cor0 + '"></label>'
      + '<label title="Tamanho da letra em px de tela, no zoom atual (a letra acompanha o zoom da foto depois)" style="display:flex;align-items:center;gap:4px;font-size:12px">Aa<input type="number" id="amb284-tam" min="6" max="400" value="' + tam0 + '"></label>';
    const rowD = document.createElement('div'); rowD.className = 'camera-controls amb284-row hidden'; rowD.id = 'ambphotos-desenho284-controls';
    rowD.innerHTML = FERR_DES.map(([k, ic, t]) => '<button class="icon-btn" data-ferr="' + k + '" title="' + t + '">' + ic + '</button>').join('')
      + '<button class="icon-btn" data-ferr="apagarD" title="Toque num desenho da foto para apagá-lo">🗑️</button>'
      + '<label title="Cor do traço" style="display:flex;align-items:center;gap:4px;font-size:12px">🎨<input type="color" id="amb284-cord" value="' + cor0 + '"></label>'
      + '<label title="Espessura do traço em px de tela, no zoom atual (acompanha o zoom da foto depois)" style="display:flex;align-items:center;gap:4px;font-size:12px">━<input type="number" id="amb284-esp" min="1" max="80" value="' + esp0 + '"></label>';
    if (wrap) { wrap.insertBefore(rowD, wrap.firstChild); wrap.insertBefore(rowT, wrap.firstChild); }
    /* [285ª] "Para todos os botões que há ali, ao desativar o recurso (ex.: 'Medidas') não deve fazer com que as medidas sejam ocultadas de sobre a
       foto. Um botão de 'olho' deve controlar isto: em 'Medidas', 'Adicionar medida', 'Apagar medida', 'Reposicionar pontas' e 'Exibir' (o texto
       vira 'Ocultar' quando já está sendo exibido — a mesma sistemática de exibir/ocultar da janela Camadas). Os demais botões devem ter o seu
       botão de olho também." → o botão da gaveta liga/desliga só a FERRAMENTA (a fileira de botões); o que aparece sobre a foto é decidido pelo
       👁 de cada fileira (ap._vis285: medidas, tracos, orbs, texto, desenho — padrão: tudo exibido). */
    ap._vis285 = ap._vis285 || { medidas: true, tracos: true, orbs: true, texto: true, desenho: true };
    const olho = (chave, rot) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn amb285-olho'; b.dataset.olho = chave; b.dataset.rot = rot; return b; };
    const pintarOlho = (b) => { const on = ap._vis285[b.dataset.olho] !== false; b.textContent = on ? '👁️ Ocultar' : '🙈 Exibir'; b.title = (on ? 'Ocultar' : 'Exibir') + ' ' + b.dataset.rot + ' sobre a foto (o botão da gaveta só liga/desliga a ferramenta)'; b.classList.toggle('active', !on); };
    const pontos = [['#ambphotos-medida-controls', 'medidas', 'as medidas'], ['#ambphotos-traco-controls', 'tracos', 'os traços guia'], ['#ambphotos-controls', 'orbs', 'as marcações de patrimônio (orbs)'], ['#ambphotos-texto284-controls', 'texto', 'os textos'], ['#ambphotos-desenho284-controls', 'desenho', 'os desenhos']];
    pontos.forEach(([sel, k, rot]) => {
      const row = ov.querySelector(sel); if (!row || row.querySelector('[data-olho]')) return;
      const b = olho(k, rot); pintarOlho(b); b.addEventListener('click', (e) => { e.stopPropagation(); ap._vis285[k] = ap._vis285[k] === false; pintarOlho(b); ap.render(); });
      row.appendChild(b);
      if (k === 'orbs') b.classList.toggle('hidden', !ap._marcacoesPatrimonioVisiveis);
      if (row.style.gridTemplateColumns) { const n = row.children.length; row.style.gridTemplateColumns = 'repeat(' + n + ',1fr)'; }
    });
    const atualizar = () => {
      const k = cfg(), temFoto = !!(ap._photos && ap._photos.length);
      bT.style.display = k.fotoTextoBtn284 === false ? 'none' : ''; bD.style.display = k.fotoDesenhoBtn284 === false ? 'none' : '';
      bT.classList.toggle('active', ap._anot284.mostraTexto); bD.classList.toggle('active', ap._anot284.mostraDesenho);
      rowT.classList.toggle('hidden', !(ap._anot284.mostraTexto && temFoto && k.fotoTextoBtn284 !== false));
      rowD.classList.toggle('hidden', !(ap._anot284.mostraDesenho && temFoto && k.fotoDesenhoBtn284 !== false));
      [rowT, rowD].forEach((r) => r.querySelectorAll('[data-ferr]').forEach((b) => b.classList.toggle('active', b.dataset.ferr === ap._anot284.ferr)));
      ap._canvas.style.cursor = ap._anot284.ferr ? (ap._anot284.ferr === 'texto' ? 'text' : ap._anot284.ferr === 'moverT' ? (ap._anot284.hover ? 'move' : 'default') : /^apagar/.test(ap._anot284.ferr) ? (ap._anot284.hover ? 'pointer' : 'not-allowed') : 'crosshair') : '';
    };
    ap._anot284.atualizar = atualizar;
    const desligarOutras = () => { try { if (ap._placingMedida || ap._deletingMedida) ap._toggleMedidaMode(ap._placingMedida ? 'add' : 'del'); if (ap._placingTraco || ap._deletingTraco) ap._toggleTracoMode(ap._placingTraco ? 'add' : 'del'); if (ap._placingOrb) ap._toggleMode('orb'); if (ap._deletingOrb) ap._toggleMode('del'); } catch (e) { /* ignora */ } };
    bT.onclick = () => { ap._anot284.mostraTexto = !ap._anot284.mostraTexto; if (!ap._anot284.mostraTexto && /^(texto|apagarT|moverT)$/.test(ap._anot284.ferr || '')) ap._anot284.ferr = null; atualizar(); };
    bD.onclick = () => { ap._anot284.mostraDesenho = !ap._anot284.mostraDesenho; if (!ap._anot284.mostraDesenho && ap._anot284.ferr && !/^(texto|apagarT|moverT)$/.test(ap._anot284.ferr)) ap._anot284.ferr = null; atualizar(); };
    [rowT, rowD].forEach((r) => r.addEventListener('click', (e) => { const b = e.target.closest('[data-ferr]'); if (!b) return; ap._anot284.ferr = ap._anot284.ferr === b.dataset.ferr ? null : b.dataset.ferr; if (ap._anot284.ferr) desligarOutras(); atualizar(); }));
    try { if (window.MapConfig && MapConfig.onChange) MapConfig.onChange(() => { if (ap._overlayEl === ov) atualizar(); }); } catch (e) { /* ignora */ }
    atualizar();
    ligarCanvas(ap, ov, rowT, rowD);
    /* duplo clique na miniatura: destaque verde */
    ['#ambphotos-strip', '#ambphotos-strip-patrimonio'].forEach((sel) => { const s = ov.querySelector(sel); if (s) s.addEventListener('dblclick', (e) => { const t = e.target.closest('.ambphoto-thumb'); if (!t || e.target.closest('.ambphoto-thumb-del')) return; e.preventDefault(); alternarDestaque(ap, t.dataset.id); }); });
    marcarDestaques(ap);
  }

  /* ─────────────── destaque verde das miniaturas ─────────────── */
  function marcarDestaques(ap) {
    const ov = ap._overlayEl; if (!ov) return; const todas = (ap._photos || []).concat(ap._photosPatrimonio || []);
    ov.querySelectorAll('.ambphoto-thumb[data-id]').forEach((t) => { const p = todas.find((x) => String(x.id) === t.dataset.id); t.classList.toggle('amb284-destaque', !!(p && p.destaque284)); if (p && p.destaque284) t.title = t.title.replace(/ · ★ destacada$/, '') + ' · ★ destacada'; });
  }
  ['_renderStrip', '_renderPatrimonioStrip'].forEach((k) => { const f0 = AP[k]; if (typeof f0 !== 'function') return; AP[k] = function () { const r = f0.apply(this, arguments); try { marcarDestaques(this); if (this._anot284 && this._anot284.atualizar) this._anot284.atualizar(); } catch (e) { /* ignora */ } return r; }; });
  async function alternarDestaque(ap, id) {
    const todas = (ap._photos || []).concat(ap._photosPatrimonio || []), p = todas.find((x) => String(x.id) === String(id)); if (!p) return;
    const v = !p.destaque284; p.destaque284 = v;
    try {
      if (ap._current && String(ap._current.id) === String(id)) { ap._current.destaque284 = v; await ap._persistCurrent(); }
      else { const f = (await DB.getAmbientePhoto(p.id)) || p; f.destaque284 = v; const limpo = Object.assign({}, f, { orbs: (f.orbs || []).map(({ _labelText, _itemExists, ...resto }) => resto) }); await DB.saveAmbientePhoto(limpo); }
      Utils.toast(v ? '★ Foto destacada (contorno verde).' : 'Destaque removido.', { duration: 1600 });
    } catch (e) { console.warn('[284ª] destaque', e); }
    marcarDestaques(ap);
  }
  /* [285ª] o 👁 das marcações de patrimônio aparece junto com os botões "📍 Adicionar orb"/"🗑️ Apagar orb" (mesmo liga/desliga da gaveta) */
  const marc0 = AP._updateMarcacoesPatrimonioVisibility;
  if (typeof marc0 === 'function') AP._updateMarcacoesPatrimonioVisibility = function () { const r = marc0.apply(this, arguments); try { const b = this._overlayEl && this._overlayEl.querySelector('#ambphotos-controls [data-olho="orbs"]'); if (b) b.classList.toggle('hidden', !this._marcacoesPatrimonioVisiveis); } catch (e) { /* ignora */ } return r; };
  /* a foto aberta guarda o destaque/anotações junto ao salvar (o objeto da faixa e o da foto aberta podem ser diferentes) */
  const pers0 = AP._persistCurrent;
  AP._persistCurrent = function () {
    try { const c = this._current; if (c) { const p = (this._photos || []).concat(this._photosPatrimonio || []).find((x) => x.id === c.id); if (p && p !== c && p.destaque284 != null && c.destaque284 == null) c.destaque284 = p.destaque284; } } catch (e) { /* ignora */ }
    return pers0.apply(this, arguments);
  };

  /* ─────────────── desenho das anotações (depois do render original) ─────────────── */
  const render0 = AP.render;
  AP.render = function () {
    /* [285ª] o que aparece sobre a foto vem do 👁 de cada fileira (ap._vis285), não mais do botão da ferramenta na gaveta: durante o desenho
       os indicadores da ferramenta são trocados pelos do olho e voltam logo depois (cliques e arrastes continuam usando os da ferramenta) */
    const V = this._vis285; let r;
    if (V && this._current) {
      const m0 = this._medidasVisiveis, t0 = this._tracosVisiveis, orbs0 = this._current.orbs;
      this._medidasVisiveis = V.medidas !== false; this._tracosVisiveis = V.tracos !== false; if (V.orbs === false) this._current.orbs = [];
      try { r = render0.apply(this, arguments); } finally { this._medidasVisiveis = m0; this._tracosVisiveis = t0; if (V.orbs === false) this._current.orbs = orbs0; }
    } else r = render0.apply(this, arguments);
    try { desenhar(this); } catch (e) { /* ignora */ }
    return r;
  };
  const N2S = (ap, p) => ap.worldToScreen(p[0] * ap._imgW, p[1] * ap._imgH);
  function desenharUma(ap, a, ctx) {
    const z = ap._view.zoom, cor = a.cor || '#ff3b30', lw = Math.max(1, (a.esp || 4) * z);
    ctx.save(); ctx.strokeStyle = cor; ctx.fillStyle = cor; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash([]);
    if (a.tipo === 'texto') {
      const s = N2S(ap, a.pts[0]), fs = Math.max(6, (a.tam || 28) * z); ctx.font = '600 ' + fs + 'px system-ui, sans-serif'; ctx.textBaseline = 'top'; ctx.textAlign = 'left';   /* [285ª] alinhado à esquerda do ponto (o estado herdado podia vir centralizado) */
      ctx.lineWidth = Math.max(2, fs * 0.14); ctx.strokeStyle = 'rgba(0,0,0,.65)'; String(a.texto || '').split('\n').forEach((ln, i) => { ctx.strokeText(ln, s.x, s.y + i * fs * 1.15); ctx.fillText(ln, s.x, s.y + i * fs * 1.15); });
    } else if (a.tipo === 'lapis') {
      ctx.beginPath(); a.pts.forEach((p, i) => { const s = N2S(ap, p); if (i) ctx.lineTo(s.x, s.y); else ctx.moveTo(s.x, s.y); }); ctx.stroke();
    } else {
      const A = N2S(ap, a.pts[0]), B = N2S(ap, a.pts[1] || a.pts[0]); let dx = B.x - A.x, dy = B.y - A.y;
      if (a.tipo === 'quad') { const l = Math.max(Math.abs(dx), Math.abs(dy)); dx = Math.sign(dx || 1) * l; dy = Math.sign(dy || 1) * l; }
      if (a.tipo === 'ret' || a.tipo === 'quad') ctx.strokeRect(A.x, A.y, dx, dy);
      else if (a.tipo === 'elipse') { ctx.beginPath(); ctx.ellipse(A.x + dx / 2, A.y + dy / 2, Math.abs(dx / 2), Math.abs(dy / 2), 0, 0, Math.PI * 2); ctx.stroke(); }
      else if (a.tipo === 'seta') { const L = Math.hypot(dx, dy); if (L > 1) { const ux = dx / L, uy = dy / L, h = Math.min(L * 0.45, Math.max(10, lw * 4.5)), w = h * 0.55; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x - ux * h * 0.6, B.y - uy * h * 0.6); ctx.stroke(); ctx.beginPath(); ctx.moveTo(B.x, B.y); ctx.lineTo(B.x - ux * h - uy * w, B.y - uy * h + ux * w); ctx.lineTo(B.x - ux * h + uy * w, B.y - uy * h - ux * w); ctx.closePath(); ctx.fill(); } }
    }
    ctx.restore();
  }
  /** [285ª] retângulo (px do canvas) ocupado por uma anotação — texto: medido com a mesma fonte do desenho */
  function caixaAnot(ap, a, ctx) {
    const z = ap._view.zoom;
    if (a.tipo === 'texto') { const s = N2S(ap, a.pts[0]), fs = Math.max(6, (a.tam || 28) * z), linhas = String(a.texto || '').split('\n'); ctx.save(); ctx.font = '600 ' + fs + 'px system-ui, sans-serif'; const w = Math.max(...linhas.map((l) => ctx.measureText(l).width), 4); ctx.restore(); return { x: s.x, y: s.y, w, h: linhas.length * fs * 1.15 }; }
    const P = a.pts.map((p) => N2S(ap, p)); let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; P.forEach((p) => { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); });
    if (a.tipo === 'quad' && P[1]) { const l = Math.max(Math.abs(P[1].x - P[0].x), Math.abs(P[1].y - P[0].y)); x0 = Math.min(P[0].x, P[0].x + Math.sign(P[1].x - P[0].x || 1) * l); x1 = Math.max(P[0].x, P[0].x + Math.sign(P[1].x - P[0].x || 1) * l); y0 = Math.min(P[0].y, P[0].y + Math.sign(P[1].y - P[0].y || 1) * l); y1 = Math.max(P[0].y, P[0].y + Math.sign(P[1].y - P[0].y || 1) * l); }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  }
  function desenhar(ap) {
    if (!ap._img || !ap._current || !ap._ctx) return;
    const ctx = ap._ctx; ctx.setTransform(1, 0, 0, 1, 0, 0);
    const V = ap._vis285 || {}, A = ap._anot284 || {};
    (ap._current.anotacoes284 || []).forEach((a) => { if ((a.tipo === 'texto' ? V.texto : V.desenho) === false) return; if (A.editando === a.id) return; desenharUma(ap, a, ctx); });
    const d = A.draft; if (d) desenharUma(ap, d, ctx);
    /* [285ª] hover: no "Apagar texto/desenho" e no "Mover texto", a anotação sob o cursor ganha um contorno */
    const h = A.hover && (ap._current.anotacoes284 || []).find((a) => a.id === A.hover);
    if (h) { const bb = caixaAnot(ap, h, ctx); if (bb) { ctx.save(); ctx.setLineDash([5, 4]); ctx.lineWidth = 2; ctx.strokeStyle = /^apagar/.test(A.ferr || '') ? '#ff5252' : '#60a5fa'; ctx.fillStyle = /^apagar/.test(A.ferr || '') ? 'rgba(255,82,82,.12)' : 'rgba(96,165,250,.12)'; ctx.fillRect(bb.x - 5, bb.y - 5, bb.w + 10, bb.h + 10); ctx.strokeRect(bb.x - 5, bb.y - 5, bb.w + 10, bb.h + 10); ctx.restore(); } }
  }

  /* ─────────────── entrada no canvas (antes do pan/zoom e do clique da foto) ─────────────── */
  function ligarCanvas(ap, ov) {
    const cv = ap._canvas;
    const pt = (e) => { const r = cv.getBoundingClientRect(), sx = (e.clientX - r.left) * (cv.width / r.width), sy = (e.clientY - r.top) * (cv.height / r.height), w = ap.screenToWorld(sx, sy); return { sx, sy, n: [w.x / ap._imgW, w.y / ap._imgH] }; };
    const dentro = (n) => n[0] > -0.03 && n[0] < 1.03 && n[1] > -0.03 && n[1] < 1.03;
    const salvar = async (rot) => { try { await ap._persistCurrent(); } catch (e) { console.warn('[284ª] anotação', e); } ap.render(); if (rot) Utils.toast(rot, { duration: 1300 }); };
    const textoSob = (p) => { const lst = (ap._current && ap._current.anotacoes284) || []; for (let i = lst.length - 1; i >= 0; i--) { const a = lst[i]; if (a.tipo === 'texto' && (ap._vis285 || {}).texto !== false && distancia(ap, a, p.sx, p.sy) < 1) return a; } return null; };
    /* [285ª] hover: "ao passar por cima de um texto já colocado, o cursor muda para a cruz de mover" (com ✥ Mover texto ligado) e "com 'Apagar
       texto' ativo, ao passar o cursor por cima do bloco de texto deve ter um hover" (vale também no apagar desenho) */
    cv.addEventListener('pointermove', (e) => {
      const A = ap._anot284; if (!A || A.arrasto || !ap._current) return;
      let alvo = null;
      if (A.ferr === 'moverT' || A.ferr === 'apagarT') { const t = textoSob(pt(e)); alvo = t ? t.id : null; }
      else if (A.ferr === 'apagarD') { const p = pt(e), k = cv.width / (cv.getBoundingClientRect().width || 1); let bd = 16 * k; ((ap._current.anotacoes284) || []).forEach((a) => { if (a.tipo === 'texto' || (ap._vis285 || {}).desenho === false) return; const d = distancia(ap, a, p.sx, p.sy); if (d < bd) { bd = d; alvo = a.id; } }); }
      if (alvo !== (A.hover || null)) { A.hover = alvo; if (A.atualizar) A.atualizar(); ap.render(); }
    });
    cv.addEventListener('pointerleave', () => { const A = ap._anot284; if (A && A.hover && !A.arrasto) { A.hover = null; if (A.atualizar) A.atualizar(); ap.render(); } });
    cv.addEventListener('pointerdown', (e) => {
      const A = ap._anot284; if (!A || !A.ferr || !ap._current || !ap._img || (e.button != null && e.button !== 0)) return;
      /* [285ª] ✥ Mover texto: clicar e arrastar um bloco de texto o reposiciona (fora de um texto, o arraste continua movendo a foto) */
      if (A.ferr === 'moverT') {
        const p0 = pt(e), t = textoSob(p0); if (!t) return;
        e.stopImmediatePropagation(); e.preventDefault(); ap._suppressNextClick = true;
        const ini = t.pts[0].slice(); A.arrasto = t.id; A.hover = t.id; cv.style.cursor = 'move';
        const mover = (ev) => { const q = pt(ev); t.pts[0] = [+(ini[0] + q.n[0] - p0.n[0]).toFixed(5), +(ini[1] + q.n[1] - p0.n[1]).toFixed(5)]; ap.render(); };
        const soltar = () => {
          window.removeEventListener('pointermove', mover, true); window.removeEventListener('pointerup', soltar, true); window.removeEventListener('pointercancel', soltar, true);
          A.arrasto = null; const fim = t.pts[0].slice(); if (fim[0] === ini[0] && fim[1] === ini[1]) return; salvar();
          try { if (window.History && History.push) History.push({ label: 'Mover texto da foto', undo: () => { t.pts[0] = ini.slice(); salvar(); }, redo: () => { t.pts[0] = fim.slice(); salvar(); } }); } catch (er) { /* ignora */ }
        };
        window.addEventListener('pointermove', mover, true); window.addEventListener('pointerup', soltar, true); window.addEventListener('pointercancel', soltar, true);
        return;
      }
      e.stopImmediatePropagation(); e.preventDefault(); ap._suppressNextClick = true;
      const p = pt(e);
      if (A.ferr === 'texto') { if (dentro(p.n)) pedirTexto(ap, ov, e, p.n); return; }
      if (/^apagar/.test(A.ferr)) {
        const lst = ap._current.anotacoes284 || [], so = A.ferr === 'apagarT' ? (a) => a.tipo === 'texto' : (a) => a.tipo !== 'texto';
        let melhor = null, bd = 16 * (cv.width / cv.getBoundingClientRect().width);
        lst.forEach((a) => { if (!so(a)) return; const d = distancia(ap, a, p.sx, p.sy); if (d < bd) { bd = d; melhor = a; } });
        if (melhor) { const i = lst.indexOf(melhor); lst.splice(i, 1); salvar('Anotação apagada.'); try { if (window.History && History.push) History.push({ label: 'Apagar anotação da foto', undo: () => { lst.splice(i, 0, melhor); salvar(); }, redo: () => { const j = lst.indexOf(melhor); if (j >= 0) lst.splice(j, 1); salvar(); } }); } catch (er) { /* ignora */ } }
        else Utils.toast('Nenhuma anotação ali — toque em cima do traço ou do texto.', { type: 'warn', duration: 1800 });
        return;
      }
      if (!dentro(p.n)) return;
      const c = ov.querySelector('#amb284-cord'), es = ov.querySelector('#amb284-esp');
      A.draft = { id: uid(), tipo: A.ferr, pts: [p.n, p.n], cor: (c && c.value) || '#ff3b30', esp: Math.max(0.5, (+((es && es.value) || 4)) * (cv.width / cv.getBoundingClientRect().width) / Math.max(0.05, ap._view.zoom)) };   /* px de tela → px da imagem */
      if (A.ferr === 'lapis') A.draft.pts = [p.n];
      const mover = (ev) => { const q = pt(ev); if (A.ferr === 'lapis') { const u = A.draft.pts[A.draft.pts.length - 1]; if (Math.hypot((q.n[0] - u[0]) * ap._imgW, (q.n[1] - u[1]) * ap._imgH) * ap._view.zoom > 2) A.draft.pts.push(q.n); } else A.draft.pts[1] = q.n; ap.render(); };
      const soltar = () => {
        window.removeEventListener('pointermove', mover, true); window.removeEventListener('pointerup', soltar, true); window.removeEventListener('pointercancel', soltar, true);
        const d = A.draft; A.draft = null; if (!d) return;
        const tam = d.tipo === 'lapis' ? d.pts.length > 1 : Math.hypot((d.pts[1][0] - d.pts[0][0]) * ap._imgW, (d.pts[1][1] - d.pts[0][1]) * ap._imgH) * ap._view.zoom > 4;
        if (!tam) { ap.render(); return; }
        d.pts = d.pts.map((q) => [+q[0].toFixed(5), +q[1].toFixed(5)]); d.criadoEm = window.DB && DB.nowISO ? DB.nowISO() : new Date().toISOString();
        const lst = (ap._current.anotacoes284 = ap._current.anotacoes284 || []); lst.push(d); salvar();
        try { if (window.History && History.push) History.push({ label: 'Desenho na foto', undo: () => { const j = lst.indexOf(d); if (j >= 0) lst.splice(j, 1); salvar(); }, redo: () => { lst.push(d); salvar(); } }); } catch (er) { /* ignora */ }
      };
      window.addEventListener('pointermove', mover, true); window.addEventListener('pointerup', soltar, true); window.addEventListener('pointercancel', soltar, true);
    }, true);
  }
  function distancia(ap, a, sx, sy) {
    const S = (p) => N2S(ap, p), seg = (A, B) => { const dx = B.x - A.x, dy = B.y - A.y, l2 = dx * dx + dy * dy || 1e-9, t = Math.max(0, Math.min(1, ((sx - A.x) * dx + (sy - A.y) * dy) / l2)); return Math.hypot(A.x + dx * t - sx, A.y + dy * t - sy); };
    if (a.tipo === 'texto') { const bb = caixaAnot(ap, a, ap._ctx); return sx >= bb.x - 4 && sx <= bb.x + bb.w + 4 && sy >= bb.y - 4 && sy <= bb.y + bb.h + 4 ? 0 : 1e9; }
    if (a.tipo === 'lapis') { let m = 1e9; for (let i = 1; i < a.pts.length; i++) m = Math.min(m, seg(S(a.pts[i - 1]), S(a.pts[i]))); return m; }
    const A = S(a.pts[0]), B = S(a.pts[1] || a.pts[0]); let dx = B.x - A.x, dy = B.y - A.y;
    if (a.tipo === 'quad') { const l = Math.max(Math.abs(dx), Math.abs(dy)); dx = Math.sign(dx || 1) * l; dy = Math.sign(dy || 1) * l; }
    if (a.tipo === 'seta') return seg(A, B);
    if (a.tipo === 'elipse') { const cx = A.x + dx / 2, cy = A.y + dy / 2, rx = Math.abs(dx / 2) || 1, ry = Math.abs(dy / 2) || 1, k = Math.hypot((sx - cx) / rx, (sy - cy) / ry); return Math.abs(k - 1) * Math.min(rx, ry); }
    const P = [{ x: A.x, y: A.y }, { x: A.x + dx, y: A.y }, { x: A.x + dx, y: A.y + dy }, { x: A.x, y: A.y + dy }]; let m = 1e9; for (let i = 0; i < 4; i++) m = Math.min(m, seg(P[i], P[(i + 1) % 4])); return m;
  }
  /* [285ª] "A caixa que aparece deve ser do tamanho de um texto padrão (por exemplo, 'Texto') e ir expandindo conforme se coloca o texto. Deve ser
     possível colocar quebra de linha, um botão de confirmação no topo à direita da caixa deve confirmar o texto inserido ou clicar em uma
     região fora também o confirma." → caixa com a fonte, o tamanho e a cor que o texto terá na foto, do tamanho da palavra "Texto", que cresce
     na largura e na altura a cada tecla; Enter quebra a linha; ✔ (canto de cima à direita) ou clicar fora confirma; Esc cancela. */
  function pedirTexto(ap, ov, e, n) {
    ov.querySelectorAll('.amb285-txtbox').forEach((x) => x.remove());
    const cv = ap._canvas, k = (cv.width / cv.getBoundingClientRect().width), c = ov.querySelector('#amb284-cort'), tm = ov.querySelector('#amb284-tam');
    const cor = (c && c.value) || '#ff3b30', fsCss = Math.max(8, +((tm && tm.value) || 28));
    const r = ov.getBoundingClientRect(), box = document.createElement('div'); box.className = 'amb285-txtbox';
    box.style.cssText = 'position:absolute;z-index:20;left:' + (e.clientX - r.left - 3) + 'px;top:' + (e.clientY - r.top - 3) + 'px;border:2px dashed #60a5fa;border-radius:4px;background:rgba(10,12,16,.35);padding:1px 2px';
    const inp = document.createElement('textarea'); inp.placeholder = 'Texto'; inp.rows = 1; inp.wrap = 'off'; inp.spellcheck = false;
    inp.style.cssText = 'display:block;resize:none;overflow:hidden;border:none;outline:none;background:transparent;color:' + cor + ';font:600 ' + fsCss + 'px system-ui, sans-serif;line-height:1.15;padding:0;margin:0;white-space:pre;text-shadow:0 0 3px rgba(0,0,0,.8);caret-color:' + cor;
    const ok = document.createElement('button'); ok.type = 'button'; ok.textContent = '✔'; ok.title = 'Confirmar o texto (ou clique fora da caixa)';
    ok.style.cssText = 'position:absolute;top:-14px;right:-14px;width:26px;height:26px;border-radius:50%;border:none;background:#22c55e;color:#fff;font-weight:700;cursor:pointer;box-shadow:0 1px 4px rgba(0,0,0,.5)';
    box.appendChild(inp); box.appendChild(ok); ov.appendChild(box);
    const med = document.createElement('canvas').getContext('2d'); med.font = '600 ' + fsCss + 'px system-ui, sans-serif';
    const ajustar = () => { const linhas = (inp.value || 'Texto').split('\n'); const w = Math.max(...linhas.map((l) => med.measureText(l || ' ').width), med.measureText('Texto').width); inp.style.width = Math.ceil(w + fsCss * 0.4) + 'px'; inp.style.height = Math.ceil(linhas.length * fsCss * 1.15 + 2) + 'px'; };
    ajustar(); setTimeout(() => inp.focus(), 0);
    let feito = false;
    const fim = (confirmar) => {
      if (feito) return; feito = true; document.removeEventListener('pointerdown', fora, true); const txt = inp.value.replace(/\s+$/, ''); box.remove(); if (!confirmar || !txt.trim()) return;
      const a = { id: uid(), tipo: 'texto', pts: [[+n[0].toFixed(5), +n[1].toFixed(5)]], texto: txt, cor, tam: Math.max(2, fsCss * k / Math.max(0.05, ap._view.zoom)), criadoEm: window.DB && DB.nowISO ? DB.nowISO() : '' };
      const lst = (ap._current.anotacoes284 = ap._current.anotacoes284 || []); lst.push(a); ap._persistCurrent().then(() => ap.render());
      try { if (window.History && History.push) History.push({ label: 'Texto na foto', undo: () => { const j = lst.indexOf(a); if (j >= 0) lst.splice(j, 1); ap._persistCurrent().then(() => ap.render()); }, redo: () => { lst.push(a); ap._persistCurrent().then(() => ap.render()); } }); } catch (er) { /* ignora */ }
    };
    const fora = (ev) => { if (!box.contains(ev.target)) { ev.stopPropagation(); ev.preventDefault(); fim(true); } };   /* clicar fora confirma (e não dispara outra coisa) */
    setTimeout(() => document.addEventListener('pointerdown', fora, true), 0);
    ok.addEventListener('pointerdown', (ev) => ev.preventDefault()); ok.addEventListener('click', (ev) => { ev.stopPropagation(); fim(true); });
    inp.addEventListener('keydown', (ev) => { ev.stopPropagation(); if (ev.key === 'Escape') { ev.preventDefault(); fim(false); } else if (ev.key === 'Enter' && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); fim(true); } });
    inp.addEventListener('input', ajustar);
  }
  window.AmbientePhotos284 = { desenharUma, distancia, alternarDestaque };
})();
