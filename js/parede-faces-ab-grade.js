/* js/parede-faces-ab-grade.js — [330ª] "Mostrar face A e face B na grade" (objeto Parede, mapa 2D).
 *
 * Pedido (verbatim): "Sobre o objeto Parede, assim como existe a opção 'Mostrar largura e profundidade na grade' na janela de
 * propriedades dos objetos, deve ter algum jeito semelhante para destacar o que é 'face A' e o que é 'face B' do objeto Parede.
 * Inclusive enquanto se desenha a parede (o ghost da parede)."
 *
 *   • Caixa "Mostrar face A e face B na grade" na janela de propriedades da Parede (logo abaixo do "📋 Copiar") e o botão "A|B" na barra
 *     da ferramenta Parede — os dois gravam a mesma opção (⚙️ Configurações, chave facesAB2D330; desligada por padrão).
 *   • Ligada: a parede selecionada (e as marcadas com a seleção) ganham, em cada lado, uma faixa colorida colada na face com a letra:
 *     A em azul-ciano, B em laranja — e uma seta da ponta 1 para a ponta 2 (o sentido que define os lados). O mesmo no GHOST enquanto
 *     se desenha (do 1º ponto até o cursor), para saber de que lado vai ficar cada face antes de clicar.
 *   • Face A = à esquerda de quem anda da ponta 1 para a ponta 2 (vista de cima), a mesma regra das texturas da face A/B, das "Outras
 *     faces" e dos rodapés — normal da face A = (uy, −ux) no plano do mapa.
 * Desenho por cima do quadro (depois de tudo), em px de tela fixos: custo desprezível. JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const COR_A = '#22d3ee', COR_B = '#fb923c';
  const ligado = () => { try { return !!(window.MapConfig && MapConfig._cache && MapConfig._cache.facesAB2D330); } catch (e) { return false; } };
  async function definir(v) {
    try { if (window.MapConfig && MapConfig.set) await MapConfig.set({ facesAB2D330: !!v }); } catch (e) { /* ignora */ }
    if (window.MapView) MapView._redrawDirty = true;
    document.querySelectorAll('.fab330-caixa input').forEach((i) => { i.checked = !!v; });
    document.querySelectorAll('.fab330-btn').forEach((b) => b.classList.toggle('active', !!v));
  }
  /* uma parede (x1,y1)→(x2,y2) de espessura esp (m): faixas de cada lado + letras + seta do sentido */
  function desenharFaces(R, ctx, x1, y1, x2, y2, esp, ghost) {
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy); if (L < 1e-6) return;
    const ux = dx / L, uy = dy / L, nAx = uy, nAy = -ux, e = Math.max(0.005, +esp || 0.12) / 2;
    const P = (x, y) => R.worldToScreen(x, y);
    const a1 = P(x1, y1), a2 = P(x2, y2), ls = Math.hypot(a2.x - a1.x, a2.y - a1.y); if (ls < 2) return;
    /* normal da face A em px de tela (o giro da grade já está no worldToScreen) */
    const q = P(x1 + nAx, y1 + nAy), nx = (q.x - a1.x), ny = (q.y - a1.y), nl = Math.hypot(nx, ny) || 1, sx = nx / nl, sy = ny / nl, epx = e * R.view.zoom;
    const tx = (a2.x - a1.x) / ls, ty = (a2.y - a1.y) / ls, faixa = 5;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.setLineDash([]);
    [[1, COR_A], [-1, COR_B]].forEach(([s, cor]) => {
      const o0 = s * epx, o1 = s * (epx + faixa);
      ctx.beginPath(); ctx.moveTo(a1.x + sx * o0, a1.y + sy * o0); ctx.lineTo(a2.x + sx * o0, a2.y + sy * o0); ctx.lineTo(a2.x + sx * o1, a2.y + sy * o1); ctx.lineTo(a1.x + sx * o1, a1.y + sy * o1); ctx.closePath();
      ctx.fillStyle = cor; ctx.globalAlpha = ghost ? 0.55 : 0.8; ctx.fill(); ctx.globalAlpha = 1;
    });
    /* letras: no meio do trecho visível da parede (se a parede passa da tela, o meio dela pode estar fora) */
    const W = ctx.canvas.width, H = ctx.canvas.height; let t0 = 0, t1 = ls;
    [[a1.x, tx, W], [a1.y, ty, H]].forEach(([p0, d, lim]) => { if (Math.abs(d) < 1e-9) return; let ta = (0 - p0) / d, tb = (lim - p0) / d; if (ta > tb) { const k = ta; ta = tb; tb = k; } t0 = Math.max(t0, ta); t1 = Math.min(t1, tb); });
    if (t1 < t0) { t0 = 0; t1 = ls; }
    const tm = (t0 + t1) / 2, mx = a1.x + tx * tm, my = a1.y + ty * tm;
    ctx.font = 'bold 13px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(10,13,17,.9)';
    [[1, 'A', COR_A], [-1, 'B', COR_B]].forEach(([s, t, cor]) => {
      const d = s * (epx + faixa + 11), x = mx + sx * d, y = my + sy * d;
      ctx.beginPath(); ctx.arc(x, y, 9, 0, Math.PI * 2); ctx.fillStyle = 'rgba(10,13,17,.85)'; ctx.fill(); ctx.strokeStyle = cor; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = cor; ctx.fillText(t, x, y + 0.5);
    });
    /* seta do sentido (ponta 1 → ponta 2), no eixo da parede, perto das letras */
    const ah = 7, bx = mx + tx * 22, by = my + ty * 22, cx0 = mx - tx * 22, cy0 = my - ty * 22;
    ctx.strokeStyle = '#f8fafc'; ctx.fillStyle = '#f8fafc'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx0, cy0); ctx.lineTo(bx, by); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(bx + tx * 2, by + ty * 2); ctx.lineTo(bx - tx * ah + ty * ah * 0.6, by - ty * ah - tx * ah * 0.6); ctx.lineTo(bx - tx * ah - ty * ah * 0.6, by - ty * ah + tx * ah * 0.6); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  function desenharNaGrade(R, opts) {
    if (!ligado() || !R || !R.mapData || !R.ctx) return; const ctx = R.ctx, M = window.MapView;
    const ids = new Set(); if (R.selectedWallId) ids.add(R.selectedWallId);
    const ts = opts && opts.toolSelection; if (ts && ts.forEach) ts.forEach((k) => { if (typeof k === 'string' && k.indexOf('wall:') === 0) ids.add(k.slice(5)); });
    if (ids.size && ids.size <= 400) (R.mapData.walls || []).forEach((w) => { if (ids.has(w.id)) desenharFaces(R, ctx, w.x1, w.y1, w.x2, w.y2, w.espessura, false); });
    const g = opts && opts.paredeGhost; if (g && g.from && g.to) desenharFaces(R, ctx, g.from.x, g.from.y, g.to.x, g.to.y, g.espessura != null ? g.espessura : (M && M._paredeEspessura), true);
  }
  function instalar() {
    const R = window.Map2DRenderer; if (!R || !R.prototype) return false; if (R.prototype._facesAB330) return true; R.prototype._facesAB330 = true;
    const r0 = R.prototype._renderFrame; R.prototype._renderFrame = function (opts) { const r = r0.apply(this, arguments); try { desenharNaGrade(this, opts || {}); } catch (e) { /* ignora */ } return r; };
    return true;
  }
  (function tentar(n) { if (!instalar() && n < 40) setTimeout(() => tentar(n + 1), 400); })(0);
  /* caixa na janela da Parede e botão na barra da ferramenta Parede */
  { const rodar332 = () => {
    const M = window.MapView; if (!M) return;
    document.querySelectorAll('.map2d-props-panel').forEach((pn) => {
      if (!pn.isConnected || pn.dataset.panelType !== 'wall' || pn.querySelector(':scope > .fab330-caixa')) return;
      if (pn._ctxHist && pn._ctxHist !== M) return;
      const lb = document.createElement('label'); lb.className = 'fab330-caixa';
      lb.style.cssText = 'display:flex;align-items:center;gap:6px;margin:6px 8px 0;font-size:12.5px;cursor:pointer';
      lb.title = 'Destaca na grade do mapa 2D qual lado é a face A (azul-ciano) e qual é a face B (laranja) da parede selecionada — e também no ghost enquanto se desenha uma parede. Face A = à esquerda de quem anda da ponta 1 para a ponta 2.';
      lb.innerHTML = '<input type="checkbox"' + (ligado() ? ' checked' : '') + '><span>Mostrar <b style="color:' + COR_A + '">face A</b> e <b style="color:' + COR_B + '">face B</b> na grade</span>';
      lb.addEventListener('pointerdown', (e) => e.stopPropagation());
      lb.querySelector('input').addEventListener('change', (e) => definir(e.target.checked));
      const ref = pn.querySelector(':scope > .nv330-caixa') || pn.querySelector(':scope > .pp329-copiar'), cab = pn.firstElementChild;
      if (ref && ref.nextSibling) pn.insertBefore(lb, ref.nextSibling); else if (cab && cab.nextSibling) pn.insertBefore(lb, cab.nextSibling); else pn.appendChild(lb);
    });
    if (M._ptool === 'parede') {
      const snap = document.querySelector('#toolctx-parede-snap'); const bar = snap && snap.parentElement;
      if (bar && !bar.querySelector('.fab330-btn')) {
        const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn sm fab330-btn' + (ligado() ? ' active' : ''); b.textContent = 'A|B';
        b.title = 'Mostrar face A e face B na grade (também no ghost enquanto desenha): A azul-ciano à esquerda de quem vai do 1º ao 2º ponto, B laranja do outro lado';
        b.style.cssText = 'font-weight:700;font-size:11px;min-width:34px';
        b.addEventListener('click', (e) => { e.stopPropagation(); definir(!ligado()); });
        bar.appendChild(b);
      }
    }
  }; setInterval(rodar332, 450); if (window.AoPainel332) AoPainel332(rodar332); }   /* [332ª] também na hora em que a janela aparece */
  window.ParedeFacesAB330 = { desenharFaces, ligado, definir };
})();
