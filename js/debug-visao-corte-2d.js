/* =====================================================================================================================
 * js/debug-visao-corte-2d.js — [252ª] VISÃO DO CORTE VISTA DE FORA NO MAPA 2D (window.VisaoCorte2D).
 *
 * Pedido: "Deve haver a visão de debug, do mesmo jeito que é apresentado quando se habilita a opção 'Ver o corte de fora (frustrum, blocos e
 * setores)', porém na versão 2D, para o mapa 2D."
 *
 * Com o debug ligado e "Ver o corte de fora no mapa 2D" marcado (Configurações 3D › Debug › Corte de renderização; ou o botão 🔭 que aparece no
 * canto do mapa 2D com o debug ligado), uma janela flutuante sobre a Planta baixa mostra o mapa inteiro visto "de cima e de longe":
 *   • o RETÂNGULO DA TELA (laranja) — é o "frustum" do 2D: só o que cai dentro dele (com a margem) é desenhado;
 *   • os objetos como pontos: verde = desenhado agora, cinza = cortado (fora da tela), vermelho escuro = ainda na fila do carregamento em lotes;
 *   • a PIRÂMIDE DA CÂMERA 3D do personagem (amarelo: o leque até o Fim/far da câmera) e os BLOCOS do corte por chunk que o 3D usaria a partir
 *     dali (verde = ativo, azul = no frustum e longe, cinza = fora) — o mesmo que a janela do 3D mostra, achatado na planta;
 *   • as caixas dos SETORES (desenhados em lilás, automáticos em cinza tracejado, ativos em verde-limão) e as paredes (cinza).
 *   • arrastar move a vista, a roda aproxima/afasta (até 200×), duplo clique enquadra o mapa todo; ⛶ tela cheia sobre o 2D; ✕ fecha.
 * Custo: só com o debug ligado e a janela aberta, ~4 quadros por segundo num canvas 2D pequeno.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const VC = { el: null, cv: null, W: 420, H: 300, cx: 0, cy: 0, esc: 0, cheia: false, _t: 0, aberto: false, _ultMapa: null };
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const ligado = () => cfg().debugModoAtivo === true && cfg().debugVisaoCorte2D === true;
  const MV = () => window.MapView;
  const no2D = () => { const M = MV(), cv = M && M._container && M._container.querySelector('#map-canvas'); return !!(cv && cv.isConnected && cv.offsetParent !== null && !(window.View3D && View3D._engine && document.querySelector('#v3d-canvas'))); };
  const LEG = [['#ff9f1a', 'tela (o "frustum" do 2D)'], ['#4ade80', 'objeto desenhado'], ['#64748b', 'objeto cortado (fora da tela)'], ['#7f1d1d', 'na fila do carregamento'], ['#facc15', 'câmera 3D do personagem (até o Fim)'], ['#22c55e', 'bloco 3D ativo'], ['#38bdf8', 'bloco 3D no frustum, longe'], ['#c084fc', 'setor desenhado'], ['#a3e635', 'setor ativo']];

  function montar() {
    const M = MV(), cont = M && M._container && (M._container.querySelector('#map-canvas') || {}).parentElement; if (!cont) return;
    const el = VC.el = document.createElement('div'); el.className = 'visaoCorte2d';
    el.innerHTML = '<div class="vc2d-tit" title="Arraste para mover">🔭 Corte 2D visto de fora <span class="vc2d-info"></span><button data-a="enq" title="Enquadrar o mapa todo">⌂</button><button data-a="cheia" title="Tela cheia sobre o mapa 2D">⛶</button><button data-a="fechar" title="Fechar (desliga a opção)">✕</button></div><canvas></canvas>';
    el.style.cssText = 'position:absolute;right:12px;top:12px;z-index:58;background:rgba(15,23,42,.94);border:1px solid rgba(255,255,255,.2);border-radius:10px;overflow:hidden;box-shadow:0 6px 24px rgba(0,0,0,.45);font:12px system-ui;color:#e2e8f0';
    if (!document.getElementById('vc2d-css')) { const st = document.createElement('style'); st.id = 'vc2d-css'; st.textContent = '.vc2d-tit{display:flex;align-items:center;gap:6px;padding:4px 8px;cursor:move;user-select:none;background:rgba(255,255,255,.06)}.vc2d-info{flex:1;opacity:.75;font-size:11px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.vc2d-tit button{background:rgba(255,255,255,.1);color:#fff;border:1px solid rgba(255,255,255,.2);border-radius:6px;padding:0 6px;cursor:pointer}.visaoCorte2d canvas{display:block;cursor:grab}.visaoCorte2d.cheia{left:0!important;top:0!important;right:0!important;bottom:0!important;border-radius:0}'; document.head.appendChild(st); }
    if (getComputedStyle(cont).position === 'static') cont.style.position = 'relative';
    cont.appendChild(el); VC.cv = el.querySelector('canvas'); dimensionar(); enquadrar();
    ['pointerdown', 'wheel', 'dblclick', 'click', 'keydown', 'mousedown', 'contextmenu'].forEach((ev) => el.addEventListener(ev, (e) => e.stopPropagation()));
    el.querySelector('[data-a="fechar"]').onclick = () => { try { MapConfig.set({ debugVisaoCorte2D: false }); } catch (e) { /* ignora */ } if (MapConfig._cache) MapConfig._cache.debugVisaoCorte2D = false; fechar(); };
    el.querySelector('[data-a="enq"]').onclick = () => { enquadrar(); VC._t = 0; };
    el.querySelector('[data-a="cheia"]').onclick = () => { VC.cheia = !VC.cheia; el.classList.toggle('cheia', VC.cheia); if (VC.cheia) { VC._antes = { W: VC.W, H: VC.H }; VC.W = cont.clientWidth; VC.H = cont.clientHeight - 26; } else if (VC._antes) { VC.W = VC._antes.W; VC.H = VC._antes.H; } dimensionar(); VC._t = 0; };
    const tit = el.querySelector('.vc2d-tit'); tit.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = el.getBoundingClientRect(), pr = el.parentElement.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top; const mv = (ev) => { el.style.left = Math.max(0, ev.clientX - pr.left - dx) + 'px'; el.style.top = Math.max(0, ev.clientY - pr.top - dy) + 'px'; el.style.right = 'auto'; }; const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); }; window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); });
    VC.cv.addEventListener('pointerdown', (e) => { const x0 = e.clientX, y0 = e.clientY, c0 = [VC.cx, VC.cy]; const mv = (ev) => { VC.cx = c0[0] - (ev.clientX - x0) / VC.esc; VC.cy = c0[1] - (ev.clientY - y0) / VC.esc; VC._t = 0; }; const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); }; window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); });
    VC.cv.addEventListener('wheel', (e) => { e.preventDefault(); const r = VC.cv.getBoundingClientRect(), mx = e.clientX - r.left, my = e.clientY - r.top, wx = VC.cx + (mx - VC.W / 2) / VC.esc, wy = VC.cy + (my - VC.H / 2) / VC.esc; VC.esc = Math.max(VC._escMin / 4, Math.min(VC._escMin * 200, VC.esc * (e.deltaY > 0 ? 0.85 : 1.18))); VC.cx = wx - (mx - VC.W / 2) / VC.esc; VC.cy = wy - (my - VC.H / 2) / VC.esc; VC._t = 0; }, { passive: false });
    VC.cv.addEventListener('dblclick', () => { enquadrar(); VC._t = 0; });
  }
  function dimensionar() { if (!VC.cv) return; if (VC.el) VC.el.style.width = VC.cheia ? '' : VC.W + 'px'; VC.cv.width = VC.W; VC.cv.height = VC.H; VC.cv.style.width = VC.W + 'px'; VC.cv.style.height = VC.H + 'px'; }
  function fechar() { if (VC.el) VC.el.remove(); VC.el = null; VC.cv = null; VC.aberto = false; VC.cheia = false; if (VC._antes) { VC.W = VC._antes.W; VC.H = VC._antes.H; VC._antes = null; } }
  /** limites do mapa (objetos e paredes) */
  function limites(m) {
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; const inc = (x, y) => { if (!Number.isFinite(x) || !Number.isFinite(y)) return; if (x < a) a = x; if (y < b) b = y; if (x > c) c = x; if (y > d) d = y; };
    (m.objects || []).forEach((o) => inc(+o.x, +o.y)); (m.walls || []).forEach((w) => { inc(+w.x1, +w.y1); inc(+w.x2, +w.y2); });
    const P = MV() && MV()._personagem2D; if (P) inc(P.x, P.y);
    if (!Number.isFinite(a)) { a = -10; b = -10; c = 10; d = 10; } return { a, b, c, d };
  }
  function enquadrar() { const m = MV() && MV()._map; if (!m) return; const L = limites(m), w = Math.max(4, L.c - L.a), h = Math.max(4, L.d - L.b); VC.cx = (L.a + L.c) / 2; VC.cy = (L.b + L.d) / 2; VC.esc = VC._escMin = Math.min(VC.W / (w * 1.12), VC.H / (h * 1.12)); }

  function desenhar() {
    const M = MV(), m = M && M._map, R = M && M._renderer; if (!m || !R || !VC.cv) return;
    if (VC._ultMapa !== m.id) { VC._ultMapa = m.id; enquadrar(); }
    const g = VC.cv.getContext('2d'), W = VC.W, H = VC.H, k = VC.esc, X = (x) => (x - VC.cx) * k + W / 2, Y = (y) => (y - VC.cy) * k + H / 2;
    g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
    /* paredes */
    g.strokeStyle = 'rgba(148,163,184,.55)'; g.lineWidth = 1; g.beginPath(); (m.walls || []).forEach((w) => { g.moveTo(X(+w.x1), Y(+w.y1)); g.lineTo(X(+w.x2), Y(+w.y2)); }); g.stroke();
    /* setores */
    const S = window.SpatialOcclusionVolumeEngine; let setAt = 0;
    if (S && S.zonasDe) { try { S.zonasDe(m).forEach((z) => z.caixas.forEach((b) => {
      const c = Math.cos(b.a || 0), s = Math.sin(b.a || 0), P = (lx, lz) => [X(b.x + lx * c - lz * s), Y(b.z + lx * s + lz * c)], q = [P(-b.W / 2, -b.D / 2), P(b.W / 2, -b.D / 2), P(b.W / 2, b.D / 2), P(-b.W / 2, b.D / 2)];
      g.setLineDash(z.auto ? [4, 4] : []); g.strokeStyle = z.ativo ? '#a3e635' : (z.auto ? 'rgba(203,213,225,.35)' : '#c084fc'); g.lineWidth = z.auto ? 1 : 1.5; g.beginPath(); q.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.stroke(); if (z.ativo && !z.auto) setAt++;
    })); } catch (e) { /* ignora */ } g.setLineDash([]); }
    /* câmera 3D do personagem: leque até o Fim e os blocos do corte por chunk vistos dali */
    const P = M._personagem2D, rd = Math.max(8, +cfg().renderDistance || 42), far = Math.min(rd, +cfg().cameraZFar > 0 ? +cfg().cameraZFar : rd * 2.4), tam = Math.max(2, +cfg().objetoChunkTamanho || 16), raio = cfg().chunksAtivos === false ? Infinity : Math.max(4, +cfg().raioChunksAtivos || 32), fov = 72 * Math.PI / 180, asp = 16 / 9;
    const cont = { des: 0, cor: 0, fila: 0, at: 0, fr: 0, fo: 0 };
    if (P) {
      const ang = +P.angulo || 0, hf = Math.atan(Math.tan(fov / 2) * asp), dentroLeque = (x, y) => { const dx = x - P.x, dy = y - P.y, d = Math.hypot(dx, dy); if (d > far) return false; let da = Math.atan2(dy, dx) - ang; da = Math.atan2(Math.sin(da), Math.cos(da)); return Math.abs(da) <= hf + Math.atan2(tam * 0.7, Math.max(1, d)); };
      const blocos = new Map(); (m.objects || []).forEach((o) => { const kx = Math.floor((+o.x || 0) / tam), ky = Math.floor((+o.y || 0) / tam), kk = kx + ',' + ky; if (!blocos.has(kk)) blocos.set(kk, [kx, ky]); });
      blocos.forEach(([kx, ky]) => {
        const x0 = kx * tam, y0 = ky * tam, cxb = x0 + tam / 2, cyb = y0 + tam / 2, dB = Math.max(0, Math.hypot(cxb - P.x, cyb - P.y) - tam * 0.7), noLeque = dentroLeque(cxb, cyb);
        const est = noLeque && dB <= raio ? 2 : noLeque ? 1 : 0; cont[est === 2 ? 'at' : est === 1 ? 'fr' : 'fo']++;
        g.strokeStyle = est === 2 ? 'rgba(34,197,94,.9)' : est === 1 ? 'rgba(56,189,248,.8)' : 'rgba(100,116,139,.35)'; g.lineWidth = 1; g.strokeRect(X(x0), Y(y0), tam * k, tam * k);
      });
      g.fillStyle = 'rgba(250,204,21,.16)'; g.strokeStyle = '#facc15'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X(P.x), Y(P.y));
      for (let i = 0; i <= 20; i++) { const a = ang - hf + (2 * hf) * i / 20; g.lineTo(X(P.x + Math.cos(a) * far), Y(P.y + Math.sin(a) * far)); }
      g.closePath(); g.fill(); g.stroke(); g.fillStyle = '#facc15'; g.beginPath(); g.arc(X(P.x), Y(P.y), 4, 0, Math.PI * 2); g.fill();
    }
    /* objetos: desenhados / cortados / na fila */
    const Rv = R._rectVisivel2D ? R._rectVisivel2D() : null, objs = m.objects || [], passo = objs.length > 30000 ? Math.ceil(objs.length / 30000) : 1, r = Math.max(1, Math.min(3, k * 0.25));
    for (let i = 0; i < objs.length; i += passo) {
      const o = objs[i], fila = R._lotePermite2D ? !R._lotePermite2D(o) : false, tela = R._naTela2D ? R._naTela2D(o, Rv) : true;
      const c = fila ? '#7f1d1d' : tela ? '#4ade80' : '#64748b'; cont[fila ? 'fila' : tela ? 'des' : 'cor'] += passo; g.fillStyle = c; g.fillRect(X(+o.x || 0) - r, Y(+o.y || 0) - r, r * 2, r * 2);
    }
    /* retângulo da tela (com a rotação da vista, os 4 cantos) */
    if (R.view && R.canvas) {
      const v = R.view, w = R.canvas.width, h = R.canvas.height, rot = v.rot || 0, c = Math.cos(-rot), sn = Math.sin(-rot), cantos = [[0, 0], [w, 0], [w, h], [0, h]].map(([sx, sy]) => { const dx = (sx - w / 2) / v.zoom, dy = (sy - h / 2) / v.zoom; return [X(v.cx + dx * c - dy * sn), Y(v.cy + dx * sn + dy * c)]; });
      g.strokeStyle = '#ff9f1a'; g.lineWidth = 2; g.beginPath(); cantos.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.stroke();
    }
    /* legenda */
    const big = W > 600, fs = big ? 12 : 9, lh = big ? 16 : 12, lw = big ? 270 : 190, y0 = H - 8 - LEG.length * lh; g.font = '600 ' + fs + 'px system-ui';
    g.fillStyle = 'rgba(15,23,42,.7)'; g.fillRect(6, y0 - 4, lw, 6 + LEG.length * lh);
    LEG.forEach(([cc, t], i) => { g.fillStyle = cc; g.fillRect(12, y0 + i * lh, fs, fs); g.fillStyle = '#e2e8f0'; g.fillText(t, 12 + fs + 5, y0 + i * lh + fs - 1); });
    const info = VC.el && VC.el.querySelector('.vc2d-info'); if (info) info.textContent = 'objetos: ' + cont.des + ' desenhados · ' + cont.cor + ' cortados' + (cont.fila ? ' · ' + cont.fila + ' na fila' : '') + (P ? ' · blocos 3D: ' + cont.at + ' ativos, ' + cont.fr + ' no frustum, ' + cont.fo + ' fora' : '') + ' · setores ativos: ' + setAt;
    VC.ultimo = cont;
  }
  /* botão 🔭 no canto do mapa 2D enquanto o debug está ligado */
  function botao() {
    const M = MV(), cont = M && M._container && (M._container.querySelector('#map-canvas') || {}).parentElement, quer = !!(cont && no2D() && cfg().debugModoAtivo === true);
    let b = VC._btn;
    if (quer && (!b || !b.isConnected || b.parentElement !== cont)) {
      if (b) b.remove(); b = VC._btn = document.createElement('button'); b.type = 'button'; b.className = 'vc2d-btn'; b.textContent = '🔭'; b.title = 'Debug: corte 2D visto de fora (abre/fecha)';
      b.style.cssText = 'position:absolute;left:10px;top:50%;z-index:57;width:34px;height:30px;border-radius:8px;border:1px solid rgba(250,204,21,.5);background:rgba(15,23,42,.85);font-size:16px;cursor:pointer';
      b.addEventListener('pointerdown', (e) => e.stopPropagation()); b.addEventListener('click', (e) => { e.stopPropagation(); const on = !(cfg().debugVisaoCorte2D === true); try { MapConfig.set({ debugVisaoCorte2D: on }); } catch (er) { /* ignora */ } if (MapConfig._cache) MapConfig._cache.debugVisaoCorte2D = on; });
      if (getComputedStyle(cont).position === 'static') cont.style.position = 'relative'; cont.appendChild(b);
    } else if (!quer && b) { b.remove(); VC._btn = null; }
    if (VC._btn) VC._btn.style.background = cfg().debugVisaoCorte2D === true ? 'rgba(250,204,21,.3)' : 'rgba(15,23,42,.85)';
  }
  function tick() {
    try { botao(); } catch (e) { /* ignora */ }
    const on = ligado() && no2D();
    if (!on) { if (VC.aberto) fechar(); return; }
    if (!VC.aberto || !VC.el || !VC.el.isConnected) { fechar(); montar(); VC.aberto = !!VC.el; VC._t = 0; }
    try { desenhar(); } catch (e) { console.warn('[VisaoCorte2D]', e); }
  }
  setInterval(tick, 250);
  Object.assign(VC, { desenhar, fechar, enquadrar, tick });
  window.VisaoCorte2D = VC;
})();
