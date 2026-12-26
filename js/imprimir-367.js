/* =====================================================================================================================
 * js/imprimir-367.js — [367ª rodada] 🖨️ IMPRIMIR / EXPORTAR O MAPA 2D (window.Imprimir367)
 *
 * Pedido: "No cabeçalho do mapa, deve haver um botão de impressão, deve ser possível exportar para um arquivo de imagem ou PDF, deixando o
 * fundo habilitado ou não, imprimir só a região selecionada ou tudo."
 *
 * Botão 🖨️ no cabeçalho da Planta baixa (ao lado de "Exportar o mapa em 3D"). A janela tem:
 *   • Área: tudo (todas as paredes, objetos, pontos, textos, itens e fotos do mapa) · só a seleção (o retângulo do que está selecionado) ·
 *     o que está na tela agora;
 *   • Fundo: com o fundo (escuro do app, com a grade e a origem) ou sem fundo (PNG transparente; no PDF fica o papel);
 *   • Qualidade: como na tela, 2× ou 4× (o lado maior é limitado a 8.192 px);
 *   • Formato: imagem PNG, imagem JPG ou PDF (A4/A3, retrato/paisagem automático pela forma da área, com título e data);
 *   • ⬇️ Baixar, 🖨️ Imprimir (abre o diálogo de impressão do navegador só com o desenho) e a prévia.
 * COMO DESENHA: o próprio Map2DRenderer do mapa desenha num canvas fora da tela, com a vista ajustada à área (norte para cima) e sem os
 * desenhos de edição (seleção, fantasmas, alças, cursor) — exatamente o que o mapa mostra, na resolução pedida. Nada do mapa é alterado.
 * PDF: jsPDF já incluído no app (lib/jspdf.umd.min.js, via PDF352.carregar()).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.Imprimir367) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (m, t) => { try { if (window.Utils && Utils.toast) Utils.toast(m, { type: t || 'ok', duration: 3200 }); } catch (e) { /* ignora */ } };
  const LS = 'imprimir367';
  const pref = () => { try { return Object.assign({ area: 'tudo', fundo: true, qual: 2, formato: 'png', papel: 'a4' }, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) { return { area: 'tudo', fundo: true, qual: 2, formato: 'png', papel: 'a4' }; } };
  const guardar = (p) => { try { localStorage.setItem(LS, JSON.stringify(p)); } catch (e) { /* ignora */ } };
  const MV = () => window.MapView;

  /** retângulo (metros) da área pedida, ou null */
  function limites(area) {
    const mv = MV(), R = mv && mv._renderer; if (!R || !mv._map) return null; let b = null;
    if (area === 'selecao') { try { b = mv._computeSelectionWorldBoundsForRuler && mv._computeSelectionWorldBoundsForRuler(); } catch (e) { b = null; } }
    else if (area === 'tela') { try { b = R._rectVisivel2D(); const m = ((window.MapConfig && MapConfig._cache && MapConfig._cache.desempenho2DMargemCull != null) ? +MapConfig._cache.desempenho2DMargemCull : 40) / R.view.zoom; b = { minX: b.minX + m, maxX: b.maxX - m, minY: b.minY + m, maxY: b.maxY - m }; return b; } catch (e) { b = null; } }
    else { try { b = mv._allElementsBounds && mv._allElementsBounds(); } catch (e) { b = null; }
      /* objetos contam pelo tamanho (raio de desenho), não só pelo centro: um museu de 80 m não sai cortado */
      try { (mv._map.objects || []).forEach((o) => { const r = R._raio2D ? R._raio2D(o) : 0, x = +o.x || 0, y = +o.y || 0; if (!b) b = { minX: x, maxX: x, minY: y, maxY: y }; b.minX = Math.min(b.minX, x - r); b.maxX = Math.max(b.maxX, x + r); b.minY = Math.min(b.minY, y - r); b.maxY = Math.max(b.maxY, y + r); }); } catch (e) { /* ignora */ } }
    if (!b) return null;
    const w = b.maxX - b.minX, h = b.maxY - b.minY, pad = Math.max(1, Math.max(w, h) * 0.03);   /* folga nas bordas */
    return { minX: b.minX - pad, maxX: b.maxX + pad, minY: b.minY - pad, maxY: b.maxY + pad };
  }
  /** desenha a área num canvas novo; devolve { cv, b, zoom } */
  function desenhar(opc) {
    const mv = MV(), R = mv && mv._renderer; if (!R || !R.mapData) throw new Error('Abra a Planta baixa de um mapa.');
    const b = opc.caixa || limites(opc.area); if (!b)   /* [375ª D] caixa: retângulo em metros (documentação do elemento) */ throw new Error(opc.area === 'selecao' ? 'Nada selecionado no mapa.' : 'O mapa está vazio.');
    const W = Math.max(0.5, b.maxX - b.minX), H = Math.max(0.5, b.maxY - b.minY), MAX = 8192;
    let zoom = (R.view.zoom || 32) * (+opc.qual || 1); zoom = Math.min(zoom, MAX / W, MAX / H); zoom = Math.max(zoom, Math.min(600 / W, 600 / H, MAX / W, MAX / H)); if (opc.largMax) zoom = opc.largMax / W;
    const cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(W * zoom)); cv.height = Math.max(1, Math.round(H * zoom));
    const ctx = cv.getContext('2d');
    const guard = { canvas: R.canvas, ctx: R.ctx, view: R.view, resize: R.resize, buf: R.bufferSecundario, grid: R.showGrid, origem: R.showOrigemMundo, reguas: R.showRulers, lote: R._lote2D, loteMapa: R._loteMapa, raio: R._raioCache };
    if (!opc.fundo) {   /* o 1º fillRect do quadro (o fundo #0a0d11 do canvas inteiro) vira transparente */
      /* propriedade com get/set: o recorte de geometria gigante (mapa2d-geometria-gigante.js) instala o seu fillRect no contexto — ele vira o "de dentro" */
      let dentro = CanvasRenderingContext2D.prototype.fillRect, primeiro = true;
      const meu = function (x, y, w, h) { if (primeiro && x === 0 && y === 0 && w === cv.width && h === cv.height) { primeiro = false; this.clearRect(0, 0, w, h); return; } return dentro.call(this, x, y, w, h); };
      Object.defineProperty(ctx, 'fillRect', { configurable: true, get: () => meu, set: (v) => { dentro = v; } });
    }
    try {
      R.canvas = cv; R.ctx = ctx; R.view = { cx: (b.minX + b.maxX) / 2, cy: (b.minY + b.maxY) / 2, zoom, rot: 0 }; R.resize = function () { /* tamanho fixo */ };
      R.bufferSecundario = false; R.showRulers = false; R._lote2D = null; R._loteMapa = R.mapData; R._raioCache = null;
      if (!opc.fundo) { R.showGrid = false; R.showOrigemMundo = false; }
      R.render({});
    } finally {
      R.canvas = guard.canvas; R.ctx = guard.ctx; R.view = guard.view; R.resize = guard.resize; R.bufferSecundario = guard.buf; R.showGrid = guard.grid; R.showOrigemMundo = guard.origem; R.showRulers = guard.reguas;
      R._lote2D = guard.lote; R._loteMapa = guard.loteMapa; R._raioCache = guard.raio; mv._redrawDirty = true;
    }
    return { cv, b, zoom };
  }
  const nomeMapa = () => { const m = MV() && MV()._map; return String((m && m.nome) || 'mapa').replace(/[\\/:*?"<>|]+/g, '-').trim() || 'mapa'; };
  const carimbo = () => { const d = new Date(), p = (n) => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + '_' + p(d.getHours()) + p(d.getMinutes()); };
  const blobDe = (cv, tipo, q) => new Promise((ok) => cv.toBlob((b) => ok(b), tipo, q));
  function baixarBlob(blob, nome) { if (window.PDF352 && PDF352.baixar) PDF352.baixar(blob, nome); else { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); } }
  /** canvas com fundo branco (JPG/PDF sem fundo: não há transparência) */
  function achatar(cv, cor) { const c2 = document.createElement('canvas'); c2.width = cv.width; c2.height = cv.height; const g = c2.getContext('2d'); g.fillStyle = cor; g.fillRect(0, 0, c2.width, c2.height); g.drawImage(cv, 0, 0); return c2; }
  async function pdfDe(r, opc) {
    const JS = await window.PDF352.carregar(), pais = r.cv.width >= r.cv.height, fmt = opc.papel === 'a3' ? 'a3' : 'a4';
    const d = new JS({ unit: 'mm', format: fmt, orientation: pais ? 'landscape' : 'portrait' }), PW = d.internal.pageSize.getWidth(), PH = d.internal.pageSize.getHeight(), M = 10;
    const tit = (window.PDF352.limpar ? PDF352.limpar : (s) => s)('Mapa: ' + nomeMapa()), sub = (window.PDF352.limpar ? PDF352.limpar : (s) => s)(new Date().toLocaleString('pt-BR') + ' · área ' + (r.b.maxX - r.b.minX).toFixed(1) + ' × ' + (r.b.maxY - r.b.minY).toFixed(1) + ' m');
    d.setFont('helvetica', 'bold'); d.setFontSize(12); d.text(tit, M, M + 2); d.setFont('helvetica', 'normal'); d.setFontSize(8.5); d.text(sub, M, M + 7);
    const top = M + 10, aw = PW - 2 * M, ah = PH - top - M, k = Math.min(aw / r.cv.width, ah / r.cv.height), w = r.cv.width * k, h = r.cv.height * k;
    const img = opc.fundo ? r.cv : achatar(r.cv, '#ffffff');
    d.addImage(img.toDataURL('image/jpeg', 0.92), 'JPEG', M + (aw - w) / 2, top + (ah - h) / 2, w, h);
    const esc1 = 1 / (r.zoom * k / 1);   /* m por mm no papel → escala 1:x */
    d.setFontSize(7.5); d.text('Escala aprox. 1:' + Math.round(esc1 * 1000) + ' · catalogacao-itens', M, PH - 4);
    return d.output('blob');
  }
  async function baixar(opc) {
    const r = desenhar(opc), base = nomeMapa() + '_' + carimbo();
    if (opc.formato === 'pdf') { baixarBlob(await pdfDe(r, opc), base + '.pdf'); }
    else if (opc.formato === 'jpg') { baixarBlob(await blobDe(achatar(r.cv, opc.fundo ? '#0a0d11' : '#ffffff'), 'image/jpeg', 0.92), base + '.jpg'); }
    else baixarBlob(await blobDe(r.cv, 'image/png'), base + '.png');
    return { w: r.cv.width, h: r.cv.height };
  }
  function imprimir(opc) {
    const r = desenhar(opc), url = (opc.fundo ? r.cv : achatar(r.cv, '#ffffff')).toDataURL('image/png');
    const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0'; document.body.appendChild(f);
    const dd = f.contentWindow.document; dd.open();
    dd.write('<!DOCTYPE html><html><head><title>' + esc(nomeMapa()) + '</title><style>@page{margin:10mm}html,body{margin:0}img{display:block;max-width:100%;max-height:96vh;margin:auto}' + (opc.fundo ? 'body{-webkit-print-color-adjust:exact;print-color-adjust:exact}' : '') + '</style></head><body><img src="' + url + '"></body></html>');
    dd.close();
    const ir = () => { try { f.contentWindow.focus(); f.contentWindow.print(); } catch (e) { toast('Não foi possível abrir a impressão: ' + e.message, 'erro'); } setTimeout(() => f.remove(), 60000); };
    const im = dd.querySelector('img'); if (im && !im.complete) im.onload = ir; else setTimeout(ir, 50);
    return { w: r.cv.width, h: r.cv.height };
  }

  /* ─────────── janela ─────────── */
  let J = null;
  function abrir() {
    if (J) { J.remove(); J = null; }
    const p = pref(), mv = MV(), temSel = !!(mv && mv._toolSelection && mv._toolSelection.size); if (p.area === 'selecao' && !temSel) p.area = 'tudo';
    const d = document.createElement('div'); d.className = 'imp367'; J = d;
    const op = (nome, v, t, on, dis) => '<label class="imp367-op' + (dis ? ' dis' : '') + '"><input type="radio" name="' + nome + '" value="' + v + '"' + (on ? ' checked' : '') + (dis ? ' disabled' : '') + '> ' + t + '</label>';
    d.innerHTML = '<div class="imp367-cab"><b>🖨️ Imprimir / exportar o mapa</b><button data-a="x" title="Fechar">✕</button></div>'
      + '<div class="imp367-grupo"><span>Área</span>' + op('area', 'tudo', 'Tudo', p.area === 'tudo') + op('area', 'selecao', 'Só a seleção' + (temSel ? ' (' + mv._toolSelection.size + ')' : ' (nada selecionado)'), p.area === 'selecao', !temSel) + op('area', 'tela', 'O que está na tela', p.area === 'tela') + '</div>'
      + '<div class="imp367-grupo"><span>Fundo</span>' + op('fundo', '1', 'Com fundo (e grade)', p.fundo) + op('fundo', '0', 'Sem fundo', !p.fundo) + '</div>'
      + '<div class="imp367-grupo"><span>Qualidade</span>' + op('qual', '1', 'Como na tela', +p.qual === 1) + op('qual', '2', '2×', +p.qual === 2) + op('qual', '4', '4×', +p.qual === 4) + '</div>'
      + '<div class="imp367-grupo"><span>Formato</span>' + op('formato', 'png', 'Imagem PNG', p.formato === 'png') + op('formato', 'jpg', 'Imagem JPG', p.formato === 'jpg') + op('formato', 'pdf', 'PDF', p.formato === 'pdf')
      + ' <select data-a="papel" title="Papel do PDF"><option value="a4"' + (p.papel !== 'a3' ? ' selected' : '') + '>A4</option><option value="a3"' + (p.papel === 'a3' ? ' selected' : '') + '>A3</option></select></div>'
      + '<div class="imp367-prev"><canvas data-a="prev"></canvas><div data-a="info"></div></div>'
      + '<div class="imp367-acoes"><button data-a="baixar">⬇️ Baixar</button><button data-a="imprimir">🖨️ Imprimir</button></div>';
    document.body.appendChild(d);
    const ler = () => { const v = (n) => (d.querySelector('input[name="' + n + '"]:checked') || {}).value; const o = { area: v('area'), fundo: v('fundo') === '1', qual: +v('qual') || 1, formato: v('formato'), papel: d.querySelector('[data-a="papel"]').value }; guardar(o); return o; };
    const prev = () => {
      const o = ler(), c = d.querySelector('[data-a="prev"]'), info = d.querySelector('[data-a="info"]');
      try { const r = desenhar(Object.assign({}, o, { qual: 0.0001 })), k = Math.min(300 / r.cv.width, 170 / r.cv.height, 1); c.width = Math.max(1, Math.round(r.cv.width * k)); c.height = Math.max(1, Math.round(r.cv.height * k)); const g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.drawImage(r.cv, 0, 0, c.width, c.height);
        const W = r.b.maxX - r.b.minX, H = r.b.maxY - r.b.minY, mv2 = MV(), z = Math.min(((mv2._renderer.view.zoom || 32) * o.qual), 8192 / W, 8192 / H);
        info.textContent = 'Área ' + W.toFixed(1) + ' × ' + H.toFixed(1) + ' m → ' + Math.round(W * z) + ' × ' + Math.round(H * z) + ' px' + (o.formato === 'pdf' ? ' · PDF ' + o.papel.toUpperCase() : ''); }
      catch (e) { c.width = 1; c.height = 1; info.textContent = e.message; }
    };
    d.addEventListener('change', prev);
    d.addEventListener('click', async (ev) => {
      const b = ev.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
      if (a === 'x') { d.remove(); J = null; return; }
      if (a === 'baixar' || a === 'imprimir') { b.disabled = true; try { const r = a === 'baixar' ? await baixar(ler()) : imprimir(ler()); toast((a === 'baixar' ? '⬇️ Mapa exportado' : '🖨️ Impressão aberta') + ' (' + r.w + ' × ' + r.h + ' px).'); } catch (e) { toast('🖨️ ' + e.message, 'erro'); } finally { b.disabled = false; } }
    });
    prev();
  }
  const css = document.createElement('style');
  css.textContent = '.imp367{position:fixed;z-index:100050;top:70px;right:20px;width:340px;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.5);font:13px system-ui;padding:10px}'
    + '.imp367-cab{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}.imp367-cab button{background:none;border:0;color:#e2e8f0;font-size:15px;cursor:pointer}'
    + '.imp367-grupo{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:center;margin:5px 0}.imp367-grupo>span{width:100%;font-size:11px;opacity:.7;text-transform:uppercase;letter-spacing:.04em}.imp367-op.dis{opacity:.45}'
    + '.imp367-grupo select{width:auto;background:#1e293b;color:#e2e8f0;border:1px solid #334155;border-radius:5px}'
    + '.imp367-prev{margin:8px 0;text-align:center;background:repeating-conic-gradient(#1e293b 0 25%,#273449 0 50%) 0 0/16px 16px;border-radius:6px;padding:6px}.imp367-prev canvas{max-width:100%;display:block;margin:auto}.imp367-prev div{font-size:11px;opacity:.8;margin-top:4px}'
    + '.imp367-acoes{display:flex;gap:8px;justify-content:flex-end}.imp367-acoes button{padding:6px 12px;border-radius:6px;border:1px solid #475569;background:#1e40af;color:#fff;cursor:pointer}';
  (document.head || document.documentElement).appendChild(css);

  /* botão no cabeçalho (ao lado de "Exportar o mapa em 3D"), recolocado se o cabeçalho for remontado */
  function botao() {
    if (document.getElementById('tbm-imprimir367')) return;
    const ref = document.getElementById('tbm-exportar347') || document.getElementById('tbm-dup-opcoes'); if (!ref || !ref.parentNode) return;
    const b = document.createElement('button'); b.id = 'tbm-imprimir367'; b.className = ref.className; b.type = 'button'; b.textContent = '🖨️';
    b.title = 'Imprimir / exportar o mapa: imagem (PNG/JPG) ou PDF, com ou sem fundo, tudo, só a seleção ou o que está na tela';
    b.addEventListener('click', (ev) => { ev.stopPropagation(); abrir(); });
    ref.parentNode.insertBefore(b, ref.nextSibling);
  }
  setInterval(botao, 1500); document.addEventListener('DOMContentLoaded', botao);
  window.Imprimir367 = { abrir, desenhar, baixar, imprimir, limites };
})();
