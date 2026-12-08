/* =====================================================================================================================
 * js/medida-extras.js — [288ª rodada, 25/10/2026] MEDIDA (Trena): IMAGENS NO HOVER E DESCRIÇÃO VISÍVEL NO MAPA 2D.
 *
 * Pedido: "Nas propriedades, deve ser possível associar imagens. Uma imagem ou uma após a outra caso tenham mais de uma deve ser possível
 * ativar para que, quando o cursor do mouse estiver em cima (hover), a imagem ou imagens apareçam. Se não tiver imagem, fica esmaecido e
 * desabilitado. Sobre as imagens, deve ser possível carregar imagens externas embutindo nos dados daquela medida ou usar imagens do próprio
 * mapa (em 'Mapa'->'Fotos'), deste modo serão links (vínculos). Deve ser possível ter um campo para colocar alguma descrição daquela medida.
 * Deve ser possível fazer a descrição ficar visível ao entorno da medida. A posição do texto e caixa deve ser possível configurar."
 *   Campos novos da medida (map.medidas2d[i]):
 *     imagens288: [{ tipo: 'embutida', src: dataURL, nome } | { tipo: 'foto', id, nome }]  (foto = vínculo com Mapa → Fotos, sem copiar)
 *     hoverImagens288 (bool) · hoverSeg288 (s por imagem, quando há mais de uma)
 *     descricao288 (texto) · descVisivel288 (bool) · descPos288 ('acima' | 'abaixo' | 'inicio' | 'fim' | 'meio') · descDesloc288 (cm)
 *     descCaixa288 ('caixa' | 'fundo' | 'texto') · descFonte288 (px)
 *   Seção "🖼️ Imagens e descrição" na janela de propriedades da medida; a descrição é desenhada junto da medida (tamanho fixo na tela); as
 *   imagens aparecem numa janelinha perto do cursor enquanto ele estiver em cima da medida (uma após a outra, se forem várias).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MV = window.MapView; if (!MV) return;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'ok' }); } catch (e) { /* ignora */ } };
  const POS = { acima: 'Acima da linha', abaixo: 'Abaixo da linha', inicio: 'Na ponta inicial', fim: 'Na ponta final', meio: 'No meio, sobre a linha' };
  const CAIXA = { caixa: 'Caixa com fundo e borda', fundo: 'Só fundo', texto: 'Só o texto' };
  const fotoCache = new Map();   /* id → dataURL (miniatura) */
  async function srcDe(img) {
    if (!img) return null; if (img.tipo !== 'foto') return img.src || null;
    if (fotoCache.has(img.id)) return fotoCache.get(img.id);
    try { const r = await DB.getAmbientePhoto(img.id); const s = r ? (r.dataUrl || r.thumbDataUrl) : null; fotoCache.set(img.id, s); return s; } catch (e) { return null; }
  }
  /** reduz a imagem carregada (lado maior 1280 px, JPEG 0,85) para não pesar o mapa */
  function lerArquivo(f) {
    return new Promise((ok, erro) => { const fr = new FileReader(); fr.onerror = erro; fr.onload = () => { const im = new Image(); im.onload = () => { const k = Math.min(1, 1280 / Math.max(im.width, im.height)); if (k >= 1 && f.size < 400000) { ok(fr.result); return; } const cv = document.createElement('canvas'); cv.width = Math.round(im.width * k); cv.height = Math.round(im.height * k); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); ok(cv.toDataURL('image/jpeg', 0.85)); }; im.onerror = () => ok(fr.result); im.src = fr.result; }; fr.readAsDataURL(f); });
  }

  /* ─────────────── janela de propriedades ─────────────── */
  function secaoHtml(M, m) {
    const imgs = m.imagens288 || [], tem = imgs.length > 0, dis = tem ? '' : ' disabled', esm = tem ? '' : 'opacity:.45;';
    return M._secaoHtml('🖼️ Imagens e descrição')
      + '<div id="md288-imgs" style="display:flex;flex-wrap:wrap;gap:6px;margin:4px 0">' + (tem ? imgs.map((im, i) => '<div style="position:relative;width:64px" title="' + esc(im.nome || '') + (im.tipo === 'foto' ? ' (vínculo com Mapa → Fotos)' : ' (embutida na medida)') + '"><img data-md288-img="' + i + '" style="width:64px;height:48px;object-fit:cover;border-radius:6px;border:1px solid var(--border,#3a4250);background:#222"><span style="position:absolute;left:2px;bottom:2px;font-size:10px;background:rgba(0,0,0,.6);color:#fff;border-radius:4px;padding:0 3px">' + (im.tipo === 'foto' ? '🔗' : '📎') + (i + 1) + '</span>'
        + '<div style="display:flex;gap:2px;margin-top:2px"><button type="button" class="icon-btn sm" data-md288-sobe="' + i + '" title="Antes" style="padding:0 4px">◀</button><button type="button" class="icon-btn sm" data-md288-desce="' + i + '" title="Depois" style="padding:0 4px">▶</button><button type="button" class="icon-btn sm" data-md288-rm="' + i + '" title="Tirar esta imagem" style="padding:0 4px">✕</button></div></div>').join('') : '<span style="font-size:11.5px;opacity:.7">Nenhuma imagem ainda.</span>') + '</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:4px"><button type="button" class="btn secondary sm" id="md288-carregar" title="Escolhe imagens do computador/celular; elas ficam embutidas nos dados desta medida (vão junto na exportação do mapa)">＋ Carregar imagem (embutir)</button>'
      + '<button type="button" class="btn secondary sm" id="md288-fotos" title="Usa fotos que já estão em Mapa → Fotos: guarda só o vínculo (a foto não é copiada)">＋ De Mapa → Fotos (vínculo)</button><input type="file" id="md288-arq" accept="image/*" multiple hidden></div>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center;' + esm + '" title="' + (tem ? 'Com o cursor em cima da medida, as imagens aparecem numa janelinha (uma após a outra, se houver mais de uma)' : 'Esmaecido: associe uma imagem primeiro') + '"><input type="checkbox" id="md288-hover" style="width:auto"' + (m.hoverImagens288 && tem ? ' checked' : '') + dis + '><span>Mostrar as imagens ao passar o mouse</span></label>'
      + '<label class="map-panel-field" style="' + (tem && imgs.length > 1 ? '' : 'opacity:.45;') + '" title="Tempo de cada imagem quando há mais de uma"><span>Tempo por imagem (s)</span><input type="number" id="md288-seg" min="0.5" max="20" step="0.5" value="' + (+m.hoverSeg288 || 2) + '"' + (tem && imgs.length > 1 ? '' : ' disabled') + '></label>'
      + '<label class="map-panel-field"><span>Descrição</span><textarea id="md288-desc" rows="3" placeholder="Ex.: medida do vão da janela, tirada com trena a laser" style="resize:vertical">' + esc(m.descricao288 || '') + '</textarea></label>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Desenha a descrição junto da medida, no mapa 2D"><input type="checkbox" id="md288-descvis" style="width:auto"' + (m.descVisivel288 ? ' checked' : '') + '><span>Mostrar a descrição junto da medida</span></label>'
      + '<div id="md288-descopc" style="' + (m.descVisivel288 ? '' : 'opacity:.45;pointer-events:none;') + '">'
      + '<label class="map-panel-field"><span>Posição do texto</span><select id="md288-pos">' + Object.keys(POS).map((k) => '<option value="' + k + '"' + ((m.descPos288 || 'acima') === k ? ' selected' : '') + '>' + POS[k] + '</option>').join('') + '</select></label>'
      + '<label class="map-panel-field" title="[298ª] Medido na TELA (1 cm ≈ 38 px), igual em qualquer zoom. 0 = encostada no texto da medida (acima dele, na posição &quot;Acima&quot;); segue os eixos do mapa: negativo sobe, positivo desce."><span>Afastamento (cm)</span><input type="number" id="md288-desloc" step="0.1" value="' + (m.descDesloc288 != null ? m.descDesloc288 : 0) + '"></label>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="[298ª] O texto e o contorno da descrição ficam na cor da bandeira da medida (em loco: amarela; estimada: vermelha; referência: lilás; manual: ciano) em vez do branco"><input type="checkbox" id="md298-estilo" style="width:auto"' + (m.descEstiloBandeira298 ? ' checked' : '') + '><span>Descrição no estilo da bandeira (cor do texto e do contorno)</span></label>'
      + '<label class="map-panel-field"><span>Caixa</span><select id="md288-caixa">' + Object.keys(CAIXA).map((k) => '<option value="' + k + '"' + ((m.descCaixa288 || 'caixa') === k ? ' selected' : '') + '>' + CAIXA[k] + '</option>').join('') + '</select></label>'
      + '<label class="map-panel-field"><span>Tamanho da letra (px)</span><input type="number" id="md288-fonte" min="8" max="40" step="1" value="' + (+m.descFonte288 || 12) + '"></label></div>';
  }
  function ligarSecao(M, panel, m) {
    const host = panel.querySelector('#md288-sec'); if (!host) return;
    const salvar = (txt) => { M._redrawDirty = true; M._saveMap(txt || 'medida (imagens/descrição)'); };
    const refazer = () => { host.innerHTML = secaoHtml(M, m); ligarSecao(M, panel, m); };
    host.querySelectorAll('img[data-md288-img]').forEach((el) => { srcDe((m.imagens288 || [])[+el.dataset.md288Img]).then((s) => { if (s) el.src = s; else el.alt = '(foto não encontrada)'; }); });
    const mover = (i, d) => { const L = m.imagens288 || [], j = i + d; if (j < 0 || j >= L.length) return; const t = L[i]; L[i] = L[j]; L[j] = t; salvar(); refazer(); };
    host.querySelectorAll('[data-md288-sobe]').forEach((b) => b.onclick = () => mover(+b.dataset.md288Sobe, -1));
    host.querySelectorAll('[data-md288-desce]').forEach((b) => b.onclick = () => mover(+b.dataset.md288Desce, 1));
    host.querySelectorAll('[data-md288-rm]').forEach((b) => b.onclick = () => { m.imagens288.splice(+b.dataset.md288Rm, 1); if (!m.imagens288.length) { delete m.imagens288; delete m.hoverImagens288; } salvar(); refazer(); });
    const arq = host.querySelector('#md288-arq');
    host.querySelector('#md288-carregar').onclick = () => arq.click();
    arq.onchange = async () => { const fs = Array.from(arq.files || []); if (!fs.length) return; m.imagens288 = m.imagens288 || []; for (const f of fs) { try { m.imagens288.push({ tipo: 'embutida', src: await lerArquivo(f), nome: f.name }); } catch (e) { toast('Não foi possível ler "' + f.name + '".', 'danger'); } } if (m.hoverImagens288 == null) m.hoverImagens288 = true; salvar('medida: imagem'); refazer(); };
    host.querySelector('#md288-fotos').onclick = () => escolherFotos(M, (escolhidas) => { if (!escolhidas.length) return; m.imagens288 = (m.imagens288 || []).concat(escolhidas.map((f) => ({ tipo: 'foto', id: f.id, nome: f.nome || 'Foto' }))); if (m.hoverImagens288 == null) m.hoverImagens288 = true; salvar('medida: vínculo de foto'); refazer(); });
    const q = (id) => host.querySelector(id);
    q('#md288-hover').onchange = (e) => { m.hoverImagens288 = e.target.checked; salvar(); };
    q('#md288-seg').onchange = (e) => { const v = parseFloat(e.target.value); if (v > 0) { m.hoverSeg288 = v; salvar(); } };
    q('#md288-desc').oninput = (e) => { m.descricao288 = e.target.value; if (!m.descricao288) delete m.descricao288; salvar(); };
    q('#md288-descvis').onchange = (e) => { m.descVisivel288 = e.target.checked; const o = q('#md288-descopc'); if (o) { o.style.opacity = m.descVisivel288 ? '' : '.45'; o.style.pointerEvents = m.descVisivel288 ? '' : 'none'; } salvar(); };
    q('#md288-pos').onchange = (e) => { m.descPos288 = e.target.value; salvar(); };
    q('#md288-desloc').oninput = (e) => { const v = parseFloat(String(e.target.value).replace(',', '.')); if (Number.isFinite(v)) { m.descDesloc288 = v; salvar(); } };
    q('#md288-caixa').onchange = (e) => { m.descCaixa288 = e.target.value; salvar(); };
    q('#md298-estilo').onchange = (e) => { if (e.target.checked) m.descEstiloBandeira298 = true; else delete m.descEstiloBandeira298; salvar(); };   /* [298ª] */
    q('#md288-fonte').oninput = (e) => { const v = parseFloat(e.target.value); if (v >= 6) { m.descFonte288 = v; salvar(); } };
  }
  async function escolherFotos(M, pronto) {
    let fotos = []; try { fotos = await DB.getPhotosByAmbiente(M._map.id); } catch (e) { fotos = []; }
    const md = document.createElement('div'); md.className = 'modal-backdrop'; md.style.zIndex = '10005';
    md.innerHTML = '<div class="modal-sheet" style="max-width:560px"><h3 style="margin-top:0">🔗 Fotos do mapa (Mapa → Fotos)</h3><div style="font-size:12px;opacity:.75;margin-bottom:6px">Marque as fotos; a medida guarda só o vínculo (a foto continua em Mapa → Fotos).</div>'
      + (fotos.length ? '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:8px;max-height:56vh;overflow:auto">' + fotos.map((f, i) => '<label style="display:flex;flex-direction:column;gap:2px;cursor:pointer;font-size:11px"><img src="' + esc(f.thumbDataUrl || f.dataUrl || '') + '" style="width:100%;height:80px;object-fit:cover;border-radius:6px"><span><input type="checkbox" data-i="' + i + '" style="width:auto"> ' + esc(f.nome || 'Foto ' + (i + 1)) + '</span></label>').join('') + '</div>' : '<div style="opacity:.7">Este mapa ainda não tem fotos em Mapa → Fotos.</div>')
      + '<div style="display:flex;gap:6px;justify-content:flex-end;margin-top:10px"><button type="button" class="btn secondary" data-a="x">Cancelar</button><button type="button" class="btn" data-a="ok"' + (fotos.length ? '' : ' disabled') + '>Vincular</button></div></div>';
    document.body.appendChild(md);
    md.querySelector('[data-a="x"]').onclick = () => md.remove();
    md.querySelector('[data-a="ok"]').onclick = () => { const sel = Array.from(md.querySelectorAll('input[data-i]:checked')).map((c) => fotos[+c.dataset.i]); md.remove(); pronto(sel); };
  }
  const p0 = MV._openMedidaPanel;
  MV._openMedidaPanel = function (m) {
    const panel = p0.apply(this, arguments);
    try {
      const pn = panel || document.querySelector('.map2d-props-panel[data-panel-type="medida2d"]'); if (!pn || pn.querySelector('#md288-sec')) return panel;
      const sec = document.createElement('div'); sec.id = 'md288-sec'; sec.innerHTML = secaoHtml(this, m);
      const acoes = pn.querySelector('.map-panel-actions'); if (acoes) acoes.parentNode.insertBefore(sec, acoes); else pn.appendChild(sec);
      ligarSecao(this, pn, m);
    } catch (e) { console.warn('[Medida 288]', e); }
    return panel;
  };

  /* ─────────────── desenho da descrição no mapa 2D ─────────────── */
  function desenharDescricoes(M) {
    const map = M._map, R = M._renderer; if (!map || !R) return; const ctx = R.ctx, z = (R.view && R.view.zoom) || 1;
    (map.medidas2d || []).forEach((m) => {
      if (!m.descVisivel288 || !m.descricao288 || m.visibility === false) return;
      try { if (!Mapping.isLayerVisible(map, m.layerId)) return; } catch (e) { /* ignora */ }
      const a = R.worldToScreen(m.x1, m.y1), b = R.worldToScreen(m.x2, m.y2), dx = b.x - a.x, dy = b.y - a.y, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
      /* [289ª] "A sistemática de desaparecer dependendo de quão longe está por causa do zoom deve funcionar também para a descrição": a mesma
         regra do rótulo da medida — com menos de 28 px na tela (zoom afastado) a descrição some, a não ser com a medida selecionada ou em hover */
      if (L < 28 && !(M._toolSelection && M._toolSelection.has('medida2d:' + m.id)) && !(M._hoverEl && M._hoverEl.kind === 'medida2d' && M._hoverEl.id === m.id)) return;
      const cw0 = ctx.canvas.width, ch0 = ctx.canvas.height; if (Math.max(a.x, b.x) < -300 || Math.min(a.x, b.x) > cw0 + 300 || Math.max(a.y, b.y) < -300 || Math.min(a.y, b.y) > ch0 + 300) return;
      /* [298ª] Pedido (verbatim): "No campo 'Afastamento (cm)', a distância relativa deve se manter independente de nível de zoom. [...] O '0'
         deve ser encima do texto e deve seguir a mesma orientação dos eixos do mapa, ou seja, valores negativos fazem subir e valores positivos
         fazem descer." — o afastamento agora é medido na TELA (1 cm = 96/2,54 px, o mesmo espaço do texto, que não muda com o zoom); o 0 deixa a
         descrição encostada na caixa do valor da medida e o deslocamento segue o eixo Y do mapa (que acompanha a rotação da vista): negativo para
         cima, positivo para baixo. "Na ponta inicial/final" continuam fora das pontas, com o mesmo deslocamento no eixo Y.
         "deve haver uma opção nas propriedades para a descrição acompanhar o estilo da bandeira, em vez de sempre em branco" — descEstiloBandeira298:
         texto e contorno (borda da caixa e o tracejado de ligação) na cor da bandeira. */
      const fs = Math.max(6, +m.descFonte288 || 12), linhas = String(m.descricao288).split('\n').slice(0, 12), pos = m.descPos288 || 'acima';
      const PX_CM = 96 / 2.54, desl = (+m.descDesloc288 || 0) * PX_CM;
      const ay0 = R.worldToScreen(m.x1, m.y1), ay1 = R.worldToScreen(m.x1, m.y1 + 1); let ex = ay1.x - ay0.x, ey = ay1.y - ay0.y; const el = Math.hypot(ex, ey) || 1; ex /= el; ey /= el;   /* +Y do mapa na tela */
      ctx.save(); ctx.font = fs + 'px sans-serif'; ctx.textBaseline = 'middle'; ctx.textAlign = 'left';   /* [298ª] o alinhamento herdado do rótulo da medida (centro) deslocava o texto para fora da caixa */
      const lw = Math.max(...linhas.map((t) => ctx.measureText(t).width)), lh = fs * 1.25, bw = lw + 12, bh = linhas.length * lh + 8;
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, V = (M._caixaValor298 && M._caixaValor298.get(m.id)) || { x: mx - 30, y: my - 9.5, w: 60, h: 19 };
      const vcx = V.x + V.w / 2, vcy = V.y + V.h / 2, ext = (w, h) => Math.abs(ex) * w / 2 + Math.abs(ey) * h / 2, gap = 3;
      let cx = vcx, cy = vcy;
      if (pos === 'acima') { const d = ext(V.w, V.h) + ext(bw, bh) + gap; cx = vcx - ex * d; cy = vcy - ey * d; }
      else if (pos === 'abaixo') { const d = ext(V.w, V.h) + ext(bw, bh) + gap; cx = vcx + ex * d; cy = vcy + ey * d; }
      else if (pos === 'inicio') { cx = a.x - ux * (18 + bw / 2); cy = a.y - uy * (18 + bh / 2); }
      else if (pos === 'fim') { cx = b.x + ux * (18 + bw / 2); cy = b.y + uy * (18 + bh / 2); }
      cx += ex * desl; cy += ey * desl;
      const corB = m.descEstiloBandeira298 ? (V.cor || (M._bandeiraMedida && M._bandeiraMedida(m) === 'estimada' ? '#ff4d4d' : M._bandeiraMedida && M._bandeiraMedida(m) === 'referencia' ? '#c084fc' : m.modo === 'manual' ? '#00e5ff' : '#ffcc4d')) : null;
      const x0 = cx - bw / 2, y0 = cy - bh / 2, cx_ = m.descCaixa288 || 'caixa';
      if (cx_ !== 'texto') { ctx.fillStyle = 'rgba(20,24,32,0.82)'; if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x0, y0, bw, bh, 5); ctx.fill(); } else ctx.fillRect(x0, y0, bw, bh); }
      if (cx_ === 'caixa') { ctx.strokeStyle = corB || 'rgba(255,214,102,0.9)'; ctx.lineWidth = corB ? 1.5 : 1; ctx.setLineDash([]); if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x0 + 0.5, y0 + 0.5, bw - 1, bh - 1, 5); ctx.stroke(); } else ctx.strokeRect(x0, y0, bw, bh); }
      const longe = Math.hypot(cx - vcx, cy - vcy) > ext(V.w, V.h) + ext(bw, bh) + gap + 2;
      if (pos !== 'meio' && cx_ !== 'texto' && (longe || pos === 'inicio' || pos === 'fim')) { ctx.strokeStyle = corB || 'rgba(255,214,102,0.55)'; ctx.globalAlpha = corB ? 0.7 : 1; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(pos === 'inicio' ? a.x : pos === 'fim' ? b.x : vcx, pos === 'inicio' ? a.y : pos === 'fim' ? b.y : vcy); ctx.lineTo(cx, cy); ctx.stroke(); ctx.globalAlpha = 1; }
      ctx.setLineDash([]);
      if (corB) { ctx.fillStyle = corB; if (cx_ === 'texto') { ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,12,16,.85)'; ctx.lineJoin = 'round'; linhas.forEach((t, i) => ctx.strokeText(t, x0 + 6, y0 + 4 + lh * (i + 0.5))); } }
      else { ctx.fillStyle = cx_ === 'texto' ? '#ffd666' : '#f3f4f6'; if (cx_ === 'texto') { ctx.shadowColor = 'rgba(0,0,0,.8)'; ctx.shadowBlur = 3; } }
      linhas.forEach((t, i) => ctx.fillText(t, x0 + 6, y0 + 4 + lh * (i + 0.5)));
      ctx.restore();
    });
  }
  /* ─────────────── janelinha de imagens no hover ─────────────── */
  let pop = null, popId = null, popIdx = 0, popT = 0, mouse = { x: 0, y: 0 };
  document.addEventListener('mousemove', (e) => { mouse.x = e.clientX; mouse.y = e.clientY; if (pop && pop.style.display !== 'none') posicionar(); }, { passive: true });
  function posicionar() { const w = pop.offsetWidth || 240, h = pop.offsetHeight || 180; let x = mouse.x + 18, y = mouse.y + 18; if (x + w > innerWidth - 8) x = mouse.x - w - 18; if (y + h > innerHeight - 8) y = mouse.y - h - 18; pop.style.left = Math.max(4, x) + 'px'; pop.style.top = Math.max(4, y) + 'px'; }
  function esconder() { if (pop) pop.style.display = 'none'; popId = null; }
  async function mostrarImg(m) {
    const L = m.imagens288 || [], im = L[popIdx % L.length]; const s = await srcDe(im); if (popId !== m.id || !pop) return;
    pop.querySelector('img').src = s || ''; pop.querySelector('.md288-leg').textContent = (m.nome || 'Medida') + (L.length > 1 ? ' — ' + (popIdx % L.length + 1) + '/' + L.length : '') + (im && im.tipo === 'foto' ? ' · 🔗 ' : ' · ') + ((im && im.nome) || '');
    posicionar();
  }
  function hover(M) {
    const h = M._hoverEl, m = h && h.kind === 'medida2d' ? (M._map && (M._map.medidas2d || []).find((x) => x.id === h.id)) : null;
    if (!m || !m.hoverImagens288 || !(m.imagens288 && m.imagens288.length) || !M._container || !M._container.isConnected) { esconder(); return; }
    if (!pop) { pop = document.createElement('div'); pop.id = 'medida288-hover'; pop.style.cssText = 'position:fixed;z-index:10003;pointer-events:none;background:#11151c;border:1px solid #ffd666;border-radius:10px;padding:5px;box-shadow:0 8px 24px rgba(0,0,0,.5);max-width:min(320px,70vw)'; pop.innerHTML = '<img style="display:block;max-width:100%;max-height:240px;border-radius:6px"><div class="md288-leg" style="font-size:11px;color:#e5e7eb;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis"></div>'; document.body.appendChild(pop); }
    const agora = performance.now(), seg = Math.max(0.5, +m.hoverSeg288 || 2) * 1000;
    if (popId !== m.id) { popId = m.id; popIdx = 0; popT = agora; pop.style.display = ''; mostrarImg(m); }
    else if (m.imagens288.length > 1 && agora - popT > seg) { popIdx++; popT = agora; mostrarImg(m); }
  }
  const d0 = MV._drawMedidasTracos2D;
  MV._drawMedidasTracos2D = function () { if (this._caixaValor298) this._caixaValor298.clear();   /* [298ª] caixas do valor deste quadro */ const r = d0.apply(this, arguments); try { desenharDescricoes(this); } catch (e) { /* ignora */ } return r; };
  setInterval(() => { try { hover(MV); } catch (e) { /* ignora */ } }, 150);
  /* ─────────────── [289ª] atalho da BANDEIRA no cabeçalho (ferramenta Trena) ───────────────
     Pedido: "No cabeçalho da grade do mapa 2D, deve ter um botão de atalho de acesso rápido para a bandeira da medida. Deve ser guardada a
     decisão até um próximo recarregamento de página." — três botões (em loco · estimada · referência): a escolha vale para as medidas NOVAS
     (fica na memória da página; recarregar volta ao padrão "em loco") e, se houver medidas selecionadas, também é aplicada a elas. */
  const BAND = [['loco', '#ffcc4d', 'Em loco (amarela): medida tirada no mundo real'], ['estimada', '#ff4d4d', 'Estimada (vermelha, ≈): não conferida'], ['referencia', '#c084fc', 'Referência (lilás, ⌖): base para posicionar outras medidas']];
  MV._bandeiraNova289 = 'loco';
  const marcar = (md, v) => { if (v === 'estimada') md.estimada = true; else delete md.estimada; if (v && v !== 'loco') md.bandeira = v; else delete md.bandeira; };
  const ph0 = MV._pushMedidaHistory;
  if (typeof ph0 === 'function') MV._pushMedidaHistory = function (md) { try { if (md && this._bandeiraNova289 && this._bandeiraNova289 !== 'loco' && !md.bandeira && !md.estimada) { marcar(md, this._bandeiraNova289); this._saveMap('bandeira da medida nova'); } } catch (e) { /* ignora */ } return ph0.apply(this, arguments); };
  const tc0 = MV._updateToolCtx;
  if (typeof tc0 === 'function') MV._updateToolCtx = function () {
    const r = tc0.apply(this, arguments);
    try {
      const el = document.getElementById('map-toolctx'); if (!el || this._navMode || this._ptool !== 'medida' || el.querySelector('.band289')) return r;
      el.insertAdjacentHTML('beforeend', '<span class="band289" style="display:inline-flex;gap:2px;align-items:center;margin-left:6px;padding-left:6px;border-left:1px solid var(--border,#3a4250)" title="Bandeira das medidas novas (vale até recarregar a página)">🚩 ' + BAND.map(([k, c, t]) => '<button type="button" class="icon-btn sm" data-band289="' + k + '" title="' + t + (this._bandeiraNova289 === k ? ' — escolhida' : '') + '" style="padding:2px 5px;' + (this._bandeiraNova289 === k ? 'outline:2px solid var(--accent,#4f8cff);outline-offset:-2px;border-radius:5px;' : 'opacity:.6;') + '"><svg viewBox="0 0 24 24" width="16" height="16"><path d="M5 21V4" stroke="currentColor" stroke-width="2"/><path d="M6 4h11l-2.5 4L17 12H6z" fill="' + c + '" stroke="currentColor" stroke-width="1"/></svg></button>').join('') + '</span>');
      el.querySelectorAll('[data-band289]').forEach((b) => b.addEventListener('click', () => {
        const v = b.dataset.band289; this._bandeiraNova289 = v;
        const sel = []; (this._toolSelection || new Set()).forEach((k) => { if (String(k).indexOf('medida2d:') === 0) { const md = (this._map.medidas2d || []).find((x) => x.id === String(k).slice(9)); if (md) sel.push(md); } });
        if (sel.length) { sel.forEach((md) => marcar(md, v)); this._saveMap('bandeira das medidas'); toast('🚩 Bandeira aplicada a ' + sel.length + ' medida(s) selecionada(s) e às próximas.'); } else toast('🚩 Próximas medidas: ' + BAND.find((q) => q[0] === v)[2].split(':')[0] + '.');
        this._redrawDirty = true; const box = el.querySelector('.band289'); if (box) box.remove(); this._updateToolCtx();
      }));
    } catch (e) { console.warn('[Medida 289] bandeira', e); }
    return r;
  };
  window.MedidaExtras288 = { secaoHtml, desenharDescricoes, srcDe, POS, CAIXA };
})();
