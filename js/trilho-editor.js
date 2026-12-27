/* =====================================================================================================================
 * js/trilho-editor.js — [311ª rodada, 31/10/2026] EDITOR DE TRILHOS (trajeto da câmera do tour, trilhos de animação) NO 2D E NO 3D
 *
 * Pedido verbatim: "Sobre o trajeto gerado pela câmera, deve ser possível fazer/editar o trajeto no mapa 2D. Deve ser possível editá-lo no 3D
 * também."
 *
 * TrilhoEditor.editar({ onde: '2d' | '3d', titulo, pts: [{x, y, z, k?}], comK, kInfo, desenhar, yPadrao, aoMudar(pts), aoConcluir(pts | null) })
 *  • 2D (mapa): alças nos pontos — arrastar move; clique solto seleciona; duplo clique na linha insere um ponto; Alt+clique (ou Delete) apaga;
 *    Shift+roda sobre um ponto muda a altura (±25 cm); modo "✏️ Desenhar": cada clique na grade acrescenta um ponto no fim. Enter conclui,
 *    Esc cancela (volta ao que era). Se o 2D não está aberto, o app vai para o Mapa 2D e abre o editor lá.
 *  • 3D (Ver em 3D): esferas nos pontos (cor do tipo do trecho), a amarela é a selecionada (clique numa esfera para escolher, ◀ ▶ para andar);
 *    "🎥 Ponto ← câmera" leva o ponto para onde a câmera está; "＋ na câmera" insere um ponto novo na posição da câmera; "↗ Ir ao ponto" leva a
 *    câmera até ele; setas X/Y/Z empurram 0,5 m (Shift = 2 m).
 *  • Painel com o ponto selecionado: x, altura, z e (no trajeto do tour) o tipo do trecho, que decide a velocidade e a cor.
 *  • [312ª] 🧽 Borracha (2D: clique/arraste sobre os pontos; 3D: clique na esfera), curva final (CurvaTrilho: suave | cantos | aproximada |
 *    reta) desenhada cheia por cima do traçado reto pontilhado (fantasma), e o modo/raio vão junto em aoMudar(pts, {suave, raio}) e aoConcluir.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, ms) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: ms || 2600 }); } catch (e) { /* ignora */ } };
  const MV = () => window.MapView, V3 = () => window.View3D, E = () => window.View3D && View3D._engine;
  /* ═════════ [312ª] curva final do trilho — pedido verbatim: "a bézier final deve ser exibida junto com a traçado reto que é desenhado de
     forma pontilhada como ghost do desenho de trajeto final. Deve ser possível definir se a bézier será como o atual, se será apenas nas
     curvas (ficando reto em traçados longos), outras opções e sem bézier (ficando apenas o traçado reto mesmo)."
     Modos: 'suave' (o de sempre: Catmull-Rom centrípeta — passa por todos os pontos), 'cantos' (retas com os cantos arredondados por uma
     curva de Bézier quadrática de raio `raio`; trechos longos ficam retos), 'aproximada' (B-spline quadrática pelos pontos médios — a mais
     macia; passa perto dos pontos, não neles, menos no 1º e no último) e 'reta' (sem curva: o traçado reto). ═════════ */
  const MODOS_CURVA = { suave: 'Curva suave (passa pelos pontos)', cantos: 'Só nos cantos (retas longas)', aproximada: 'Bem macia (perto dos pontos)', reta: 'Sem curva (reto)' };
  const CurvaTrilho = {
    MODOS: MODOS_CURVA,
    /** pontos densos da curva: [{x, y, z, seg, t}] (seg = trecho i→i+1 de origem; t = 0..1 dentro dele) */
    densificar(P0, modo, opc) {
      opc = opc || {}; const passo = opc.passo || 0.5, raio = Math.max(0.2, +opc.raio || 3);
      const P = (P0 || []).map((p) => ({ x: +p.x, y: +p.y || 0, z: +p.z })); if (P.length < 2) return P.map((p) => Object.assign({ seg: 0, t: 0 }, p));
      const lerp = (a, b, t) => a + (b - a) * t, L3 = (a, b, t) => ({ x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), z: lerp(a.z, b.z, t) }), dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
      const out = []; const reta = (a, b, seg, t0, t1, incluiFim) => { const n = Math.max(1, Math.ceil(dist(a, b) / passo)); for (let j = 0; j < n + (incluiFim ? 1 : 0); j++) { const w = j / n; out.push(Object.assign(L3(a, b, w), { seg, t: lerp(t0, t1, w) })); } };
      const quad = (a, c, b, segA, segB) => { const n = Math.max(4, Math.ceil((dist(a, c) + dist(c, b)) / passo)); for (let j = 0; j < n; j++) { const w = j / n, q = L3(L3(a, c, w), L3(c, b, w), w); out.push(Object.assign(q, w < 0.5 ? { seg: segA, t: 1 - (0.5 - w) * 0.2 } : { seg: segB, t: (w - 0.5) * 0.2 })); } };
      if (modo === 'reta') { for (let i = 0; i < P.length - 1; i++) reta(P[i], P[i + 1], i, 0, 1, i === P.length - 2); return out; }
      if (modo === 'cantos') {
        const A = [], B = []; for (let i = 1; i < P.length - 1; i++) { const r = Math.min(raio, 0.45 * dist(P[i - 1], P[i]), 0.45 * dist(P[i], P[i + 1])); A[i] = L3(P[i], P[i - 1], r / Math.max(1e-6, dist(P[i], P[i - 1]))); B[i] = L3(P[i], P[i + 1], r / Math.max(1e-6, dist(P[i], P[i + 1]))); }
        for (let i = 0; i < P.length - 1; i++) { const ini = i === 0 ? P[0] : B[i], fim = i + 1 === P.length - 1 ? P[i + 1] : A[i + 1]; reta(ini, fim, i, 0.05, 0.95, false); if (i + 1 < P.length - 1) quad(A[i + 1], P[i + 1], B[i + 1], i, i + 1); }
        out.push(Object.assign({}, P[P.length - 1], { seg: P.length - 2, t: 1 })); return out;
      }
      if (modo === 'aproximada') {
        const M = []; for (let i = 0; i < P.length - 1; i++) M[i] = L3(P[i], P[i + 1], 0.5);
        reta(P[0], M[0], 0, 0, 0.5, false);
        for (let i = 1; i < P.length - 1; i++) quad(M[i - 1], P[i], M[i], i - 1, i);
        reta(M[P.length - 2], P[P.length - 1], P.length - 2, 0.5, 1, true); return out;
      }
      /* 'suave': Catmull-Rom centrípeta (α = 0,5) */
      const crc = (a, b, c, d, t) => { const dd = (p, q) => Math.max(1e-4, Math.sqrt(dist(p, q))), t1 = dd(a, b), t2 = t1 + dd(b, c), t3 = t2 + dd(c, d), u = lerp(t1, t2, t); const L = (p, q, ta, tb) => L3(p, q, (u - ta) / (tb - ta)); const A1 = L(a, b, 0, t1), A2 = L(b, c, t1, t2), A3 = L(c, d, t2, t3), B1 = L(A1, A2, 0, t2), B2 = L(A2, A3, t1, t3); return L(B1, B2, t1, t2); };
      const ext = (p, q) => ({ x: 2 * p.x - q.x, y: 2 * p.y - q.y, z: 2 * p.z - q.z });
      for (let i = 0; i < P.length - 1; i++) { const p0 = i ? P[i - 1] : ext(P[0], P[1]), p3 = i + 2 < P.length ? P[i + 2] : ext(P[i + 1], P[i]), n = Math.max(2, Math.ceil(dist(P[i], P[i + 1]) / passo)); for (let j = 0; j < n; j++) out.push(Object.assign(crc(p0, P[i], P[i + 1], p3, j / n), { seg: i, t: j / n })); }
      out.push(Object.assign({}, P[P.length - 1], { seg: P.length - 2, t: 1 })); return out;
    },
  };
  window.CurvaTrilho = CurvaTrilho;
  const ED = { ativo: null };   /* { onde, titulo, pts, orig, sel, comK, kInfo, desenhar, aoMudar, aoConcluir, painel, grupo3D } */
  const copia = (p) => p.map((q) => Object.assign({}, q));
  const corDe = (e, p) => (e.comK && e.kInfo && e.kInfo[p.k] && e.kInfo[p.k].cor) || e.cor || '#38bdf8';

  /* ═════════ início / fim ═════════ */
  async function editar(opc) {
    if (ED.ativo) concluir(false);
    const e = ED.ativo = Object.assign({ sel: opc.pts && opc.pts.length ? 0 : -1, yPadrao: 1.6, suave: 'suave', raio: 3, borracha: false }, opc, { pts: copia(opc.pts || []), orig: copia(opc.pts || []) });
    e.suave0 = e.suave; e.raio0 = e.raio;   /* [312ª] modo da curva (CurvaTrilho) — volta ao de antes no Cancelar */
    if (e.onde === '2d') { const ok = await garantir2D(); if (!ok || ED.ativo !== e) { if (ED.ativo === e) ED.ativo = null; toast('Não deu para abrir o Mapa 2D.'); return false; } }
    else if (!E()) { ED.ativo = null; toast('Abra o "Ver em 3D" para editar no 3D.'); return false; }
    if (e.onde === '2d') { e.escondidas = [...document.querySelectorAll('.cinJan, .obraPainel')].filter((j) => getComputedStyle(j).display !== 'none'); e.escondidas.forEach((j) => { j.dataset.trilhoEdDisplay = j.style.display || ''; j.style.display = 'none'; }); }   /* Tour/Diretor saem da frente do mapa 2D enquanto se edita */
    painel(); if (e.onde === '3d') desenhar3D(); redesenhar(); return true;
  }
  function concluir(ok) {
    const e = ED.ativo; if (!e) return; ED.ativo = null;
    if (e.painel) e.painel.remove(); limpar3D(e); redesenhar(); (e.escondidas || []).forEach((j) => { if (j.isConnected) { j.style.display = j.dataset.trilhoEdDisplay || ''; delete j.dataset.trilhoEdDisplay; } });
    try { if (ok) e.aoConcluir && e.aoConcluir(copia(e.pts), meta(e)); else { e.aoMudar && e.aoMudar(copia(e.orig), { suave: e.suave0, raio: e.raio0 }); e.aoConcluir && e.aoConcluir(null); } } catch (er) { console.warn('[TrilhoEditor]', er); }
  }
  async function garantir2D() {
    /* o 2D tem de mostrar o MESMO mapa do 3D (senão o trajeto iria para outro mapa): marca-o como o mapa atual e sai do 3D pelo caminho normal */
    const v3 = window.View3D, idQuer = (v3 && v3._engine && v3._map && v3._map.id) || (MV() && MV()._map && MV()._map.id) || null;
    const pronto = () => { const m = MV(); return !!(m && m._renderer && m._renderer.canvas && m._renderer.canvas.isConnected && m._map && (!idQuer || m._map.id === idQuer)); };
    if (pronto()) return true;
    try { if (idQuer && window.DB && DB.setSetting) await DB.setSetting('ambienteAtualId', idQuer); } catch (er) { /* ignora */ }
    try { if (MV() && MV()._map && idQuer && MV()._map.id !== idQuer) MV()._map = null; } catch (er) { /* ignora */ }
    try { if (v3 && v3._engine && window.App && App.closeView3D) await App.closeView3D(); else if (window.App && App.navigate) await App.navigate('mapa'); } catch (er) { /* ignora */ }
    for (let i = 0; i < 80 && !pronto(); i++) {
      await new Promise((r) => setTimeout(r, 100));
      try { if (i === 6 && window.App && App.currentView !== 'mapa' && App.navigate) await App.navigate('mapa'); if ((i === 10 || i === 40) && MV() && MV()._showScreen && !pronto()) await MV()._showScreen('planta'); } catch (er) { /* ignora */ }   /* o 3D pode ter sido aberto de outra tela */
    }
    return pronto();
  }
  const meta = (e) => ({ suave: e.suave || 'suave', raio: +e.raio || 3 });
  function mudou() { const e = ED.ativo; if (!e) return; try { e.aoMudar && e.aoMudar(copia(e.pts), meta(e)); } catch (er) { console.warn('[TrilhoEditor]', er); } if (e.onde === '3d') desenhar3D(); redesenhar(); atualizarPainel(); }
  function redesenhar() { try { if (MV()) MV()._redrawDirty = true; if (MV() && MV()._renderer) MV()._renderer.render(); } catch (er) { /* ignora */ } }

  /* ═════════ 2D: desenho e mouse ═════════ */
  (window.Desenho2DExtra = window.Desenho2DExtra || []).push((ctx, R) => {
    const e = ED.ativo; if (!e || e.onde !== '2d' || !MV() || MV()._renderer !== R) return;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); const P = e.pts.map((p) => R.worldToScreen(p.x, p.z));
    /* [312ª] traçado reto = fantasma pontilhado; curva final (modo escolhido) = linha cheia na cor do trecho */
    ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]); ctx.globalAlpha = 0.75; for (let i = 1; i < P.length; i++) { ctx.strokeStyle = corDe(e, e.pts[i]); ctx.beginPath(); ctx.moveTo(P[i - 1].x, P[i - 1].y); ctx.lineTo(P[i].x, P[i].y); ctx.stroke(); } ctx.setLineDash([]); ctx.globalAlpha = 1;
    if (e.pts.length > 1) { const C = CurvaTrilho.densificar(e.pts, e.suave, { raio: e.raio, passo: 0.3 }); ctx.lineWidth = 3; let ant = null; C.forEach((c) => { const q = R.worldToScreen(c.x, c.z); if (ant) { ctx.strokeStyle = corDe(e, e.pts[Math.min(e.pts.length - 1, c.seg + 1)]); ctx.beginPath(); ctx.moveTo(ant.x, ant.y); ctx.lineTo(q.x, q.y); ctx.stroke(); } ant = q; }); }
    if (e.borracha && e._mouse) { ctx.strokeStyle = '#f472b6'; ctx.lineWidth = 2; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.arc(e._mouse.x, e._mouse.y, RAIO_BORRACHA * dpr(), 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); }
    P.forEach((q, i) => { const s = i === e.sel; ctx.beginPath(); ctx.arc(q.x, q.y, s ? 8 : 6, 0, Math.PI * 2); ctx.fillStyle = s ? '#facc15' : '#0f172a'; ctx.fill(); ctx.lineWidth = 2.5; ctx.strokeStyle = corDe(e, e.pts[i]); ctx.stroke(); if (s || P.length <= 40) { ctx.font = 'bold 11px system-ui'; ctx.fillStyle = '#fff'; ctx.strokeStyle = 'rgba(0,0,0,.7)'; ctx.lineWidth = 3; const t = (i + 1) + ' · ' + (+e.pts[i].y || 0).toFixed(1) + ' m'; ctx.strokeText(t, q.x + 9, q.y - 8); ctx.fillText(t, q.x + 9, q.y - 8); } });
    if (e.desenhar && e._mouse && P.length) { const u = P[P.length - 1]; ctx.setLineDash([6, 4]); ctx.strokeStyle = '#facc15'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(u.x, u.y); ctx.lineTo(e._mouse.x, e._mouse.y); ctx.stroke(); ctx.setLineDash([]); }
    ctx.restore();
  });
  const canvas2D = () => { const m = MV(); return m && m._renderer && m._renderer.canvas; };
  function xy(e, cv) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) * (cv.width / r.width), y: (e.clientY - r.top) * (cv.height / r.height) }; }
  function pontoPerto(e, s, raio) { const R = MV()._renderer; let best = -1, bd = raio; e.pts.forEach((p, i) => { const q = R.worldToScreen(p.x, p.z), d = Math.hypot(q.x - s.x, q.y - s.y); if (d < bd) { bd = d; best = i; } }); return best; }
  function segmentoPerto(e, s, raio) { const R = MV()._renderer; let best = -1, bd = raio; for (let i = 0; i < e.pts.length - 1; i++) { const a = R.worldToScreen(e.pts[i].x, e.pts[i].z), b = R.worldToScreen(e.pts[i + 1].x, e.pts[i + 1].z), vx = b.x - a.x, vy = b.y - a.y, L2 = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((s.x - a.x) * vx + (s.y - a.y) * vy) / L2)), d = Math.hypot(a.x + vx * t - s.x, a.y + vy * t - s.y); if (d < bd) { bd = d; best = i; } } return best; }
  const dpr = () => window.devicePixelRatio || 1;
  const RAIO_BORRACHA = 16;
  /** [312ª] borracha: apaga os pontos que estão sob o círculo dela (no 2D, em px de tela) */
  function apagarPerto(e, s) {
    const R = MV()._renderer, r = RAIO_BORRACHA * dpr(); let n = 0;
    for (let i = e.pts.length - 1; i >= 0; i--) { const q = R.worldToScreen(e.pts[i].x, e.pts[i].z); if (Math.hypot(q.x - s.x, q.y - s.y) <= r) { e.pts.splice(i, 1); n++; } }
    if (n) { e.sel = Math.min(e.sel, e.pts.length - 1); mudou(); } else redesenhar();
  }
  window.addEventListener('pointerdown', (ev) => {
    const e = ED.ativo, cv = canvas2D(); if (!e || e.onde !== '2d' || !cv || ev.target !== cv || ev.button !== 0) return;
    const s = xy(ev, cv);
    if (e.borracha) { ev.preventDefault(); ev.stopImmediatePropagation(); e._apagando = { id: ev.pointerId }; try { cv.setPointerCapture(ev.pointerId); } catch (er) { /* ignora */ } apagarPerto(e, s); return; }   /* [312ª] borracha */
    const i = pontoPerto(e, s, 11 * dpr());
    if (i >= 0) { ev.preventDefault(); ev.stopImmediatePropagation(); e.sel = i; if (ev.altKey) { apagar(); return; } e._arr = { i, id: ev.pointerId, moveu: false }; try { cv.setPointerCapture(ev.pointerId); } catch (er) { /* ignora */ } atualizarPainel(); redesenhar(); return; }
    if (e.desenhar) { ev.preventDefault(); ev.stopImmediatePropagation(); const w = MV()._renderer.screenToWorld(s.x, s.y), u = e.pts[e.pts.length - 1]; e.pts.push({ x: +w.x.toFixed(2), y: u ? u.y : e.yPadrao, z: +w.y.toFixed(2), k: u ? u.k : (e.comK ? 'ext' : undefined) }); e.sel = e.pts.length - 1; mudou(); }
  }, true);
  window.addEventListener('pointermove', (ev) => {
    const e = ED.ativo, cv = canvas2D(); if (!e || e.onde !== '2d' || !cv) return; const s = xy(ev, cv);
    if (e._apagando && ev.pointerId === e._apagando.id) { ev.stopImmediatePropagation(); e._mouse = s; apagarPerto(e, s); return; }   /* [312ª] arrastar a borracha apaga por onde passa */
    if (e.borracha && ev.target === cv) { e._mouse = s; redesenhar(); }
    if (e._arr && ev.pointerId === e._arr.id) { ev.stopImmediatePropagation(); const w = MV()._renderer.screenToWorld(s.x, s.y), p = e.pts[e._arr.i]; p.x = +w.x.toFixed(2); p.z = +w.y.toFixed(2); e._arr.moveu = true; mudou(); return; }
    if (e.desenhar && ev.target === cv) { e._mouse = s; redesenhar(); }
  }, true);
  window.addEventListener('pointerup', (ev) => { const e = ED.ativo; if (e && e._apagando && ev.pointerId === e._apagando.id) { ev.stopImmediatePropagation(); e._apagando = null; return; } if (e && e._arr && ev.pointerId === e._arr.id) { ev.stopImmediatePropagation(); e._arr = null; } }, true);
  window.addEventListener('dblclick', (ev) => {
    const e = ED.ativo, cv = canvas2D(); if (!e || e.onde !== '2d' || !cv || ev.target !== cv || e.desenhar) return; const s = xy(ev, cv), sg = segmentoPerto(e, s, 8 * dpr()); if (sg < 0) return;
    ev.preventDefault(); ev.stopImmediatePropagation(); const w = MV()._renderer.screenToWorld(s.x, s.y), a = e.pts[sg], b = e.pts[sg + 1]; e.pts.splice(sg + 1, 0, { x: +w.x.toFixed(2), y: +(((+a.y || 0) + (+b.y || 0)) / 2).toFixed(2), z: +w.y.toFixed(2), k: a.k }); e.sel = sg + 1; mudou();
  }, true);
  window.addEventListener('wheel', (ev) => {
    const e = ED.ativo, cv = canvas2D(); if (!e || e.onde !== '2d' || !cv || ev.target !== cv || !ev.shiftKey) return; const i = pontoPerto(e, xy(ev, cv), 12 * dpr()); if (i < 0) return;
    ev.preventDefault(); ev.stopImmediatePropagation(); e.sel = i; const p = e.pts[i]; p.y = +Math.max(0, (+p.y || 0) + (ev.deltaY < 0 ? 0.25 : -0.25)).toFixed(2); mudou();
  }, { capture: true, passive: false });
  window.addEventListener('keydown', (ev) => {
    const e = ED.ativo; if (!e) return; const t = ev.target; if (t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) { if (ev.key === 'Enter' && e.painel && e.painel.contains(t)) t.blur(); return; }
    if (ev.key === 'Escape') { ev.preventDefault(); ev.stopImmediatePropagation(); concluir(false); toast('Edição do trilho cancelada.'); }
    else if (ev.key === 'Enter') { ev.preventDefault(); ev.stopImmediatePropagation(); concluir(true); }
    else if ((ev.key === 'Delete' || ev.key === 'Backspace') && e.sel >= 0) { ev.preventDefault(); ev.stopImmediatePropagation(); apagar(); }
  }, true);

  /* ═════════ 3D: esferas, linha e clique ═════════ */
  function limpar3D(e) { const g = e && e.grupo3D; if (g && g.parent) { g.parent.remove(g); g.traverse((n) => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); }); } if (e) e.grupo3D = null; }
  function desenhar3D() {
    const e = ED.ativo, eg = E(); if (!e || !eg || !eg.scene) return; limpar3D(e); const T = eg.THREE, g = new T.Group(); g.userData.semPick = true;
    const cor = new T.Color(); e.pts.forEach((p, i) => { const s = i === e.sel, m = new T.Mesh(new T.SphereGeometry(s ? 0.32 : 0.22, 16, 10), new T.MeshBasicMaterial({ color: s ? 0xfacc15 : corDe(e, p), depthTest: false, transparent: true, opacity: 0.95 })); m.position.set(p.x, +p.y || 0, p.z); m.renderOrder = 1001; m.userData.iPonto = i; g.add(m); });
    if (e.pts.length > 1) { const pos = [], cs = []; for (let i = 1; i < e.pts.length; i++) { const a = e.pts[i - 1], b = e.pts[i]; pos.push(a.x, +a.y || 0, a.z, b.x, +b.y || 0, b.z); cor.set(corDe(e, b)); cs.push(cor.r, cor.g, cor.b, cor.r, cor.g, cor.b); } const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(cs, 3)); const l = new T.LineSegments(geo, new T.LineDashedMaterial({ vertexColors: true, depthTest: false, transparent: true, opacity: 0.7, dashSize: 0.5, gapSize: 0.35 })); l.computeLineDistances(); l.renderOrder = 1000; l.userData.fantasma = true; g.add(l);
      /* [312ª] curva final, cheia, sobre o fantasma reto pontilhado */
      const C = CurvaTrilho.densificar(e.pts, e.suave, { raio: e.raio, passo: 0.3 }), pc = [], cc = []; for (let i = 1; i < C.length; i++) { const a = C[i - 1], b = C[i]; pc.push(a.x, a.y, a.z, b.x, b.y, b.z); cor.set(corDe(e, e.pts[Math.min(e.pts.length - 1, b.seg + 1)])); cc.push(cor.r, cor.g, cor.b, cor.r, cor.g, cor.b); }
      const gc = new T.BufferGeometry(); gc.setAttribute('position', new T.Float32BufferAttribute(pc, 3)); gc.setAttribute('color', new T.Float32BufferAttribute(cc, 3)); const lc = new T.LineSegments(gc, new T.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true })); lc.renderOrder = 1000; lc.userData.curva = true; g.add(lc); }
    g.traverse((n) => { n.raycast = n.userData.iPonto != null ? n.raycast : () => {}; n.frustumCulled = false; }); eg.scene.add(g); e.grupo3D = g;
  }
  let _clique3D = null;
  window.addEventListener('pointerdown', (ev) => { const e = ED.ativo; if (!e || e.onde !== '3d' || !ev.target || ev.target.id !== 'v3d-canvas' || document.pointerLockElement) return; _clique3D = { x: ev.clientX, y: ev.clientY }; }, true);
  window.addEventListener('pointerup', (ev) => {
    const e = ED.ativo, c0 = _clique3D; _clique3D = null; if (!e || e.onde !== '3d' || !c0 || !e.grupo3D || Math.hypot(ev.clientX - c0.x, ev.clientY - c0.y) > 5) return;
    const eg = E(), cv = document.querySelector('#v3d-canvas'); if (!eg || !cv) return; const r = ((window.View3D && View3D._caixaImagem3D329 && View3D._caixaImagem3D329(cv)) || cv.getBoundingClientRect()), T = eg.THREE, rc = new T.Raycaster();   /* [380ª] caixa real da imagem */
    rc.setFromCamera(new T.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1), eg.camera3);
    const hit = rc.intersectObjects(e.grupo3D.children, false).find((h) => h.object.userData.iPonto != null); if (hit) { e.sel = hit.object.userData.iPonto; if (e.borracha) { apagar(); return; } desenhar3D(); atualizarPainel(); }   /* [312ª] borracha: clique na esfera apaga */
  }, true);
  const poseCam = () => { const c = V3() && V3()._camera; return c ? { x: +c.x.toFixed(2), y: +c.y.toFixed(2), z: +c.z.toFixed(2), yaw: c.yaw, pitch: c.pitch } : null; };

  /* ═════════ ações ═════════ */
  function apagar() { const e = ED.ativo; if (!e || e.sel < 0) return; e.pts.splice(e.sel, 1); e.sel = Math.min(e.sel, e.pts.length - 1); mudou(); }
  function acao(a, shift) {
    const e = ED.ativo; if (!e) return; const p = e.pts[e.sel], passo = shift ? 2 : 0.5;
    if (a === 'ok') { concluir(true); return; } if (a === 'cancelar') { concluir(false); return; }
    if (a === 'ant') { if (e.pts.length) e.sel = (e.sel - 1 + e.pts.length) % e.pts.length; }
    else if (a === 'prox') { if (e.pts.length) e.sel = (e.sel + 1) % e.pts.length; }
    else if (a === 'desenhar') { e.desenhar = !e.desenhar; if (e.desenhar) e.borracha = false; }
    else if (a === 'borracha') { e.borracha = !e.borracha; if (e.borracha) e.desenhar = false; e._mouse = null; }   /* [312ª] */
    else if (a === 'apagar') { apagar(); return; }
    else if (a === 'inserir') { const q = p ? Object.assign({}, p) : { x: 0, y: e.yPadrao, z: 0, k: e.comK ? 'ext' : undefined }, n = e.pts[e.sel + 1]; if (p && n) { q.x = +((p.x + n.x) / 2).toFixed(2); q.z = +((p.z + n.z) / 2).toFixed(2); q.y = +(((+p.y || 0) + (+n.y || 0)) / 2).toFixed(2); } else if (p) { q.x = +(p.x + 2).toFixed(2); } e.pts.splice(e.sel + 1, 0, q); e.sel++; mudou(); return; }
    else if (a === 'camPonto' && p) { const c = poseCam(); if (c) { p.x = c.x; p.y = c.y; p.z = c.z; mudou(); return; } }
    else if (a === 'camNovo') { const c = poseCam(); if (c) { e.pts.splice(e.sel + 1, 0, { x: c.x, y: c.y, z: c.z, k: p ? p.k : (e.comK ? 'ext' : undefined) }); e.sel++; mudou(); return; } }
    else if (a === 'irPonto' && p) { const c = V3() && V3()._camera; if (c) { const n = e.pts[e.sel + 1] || e.pts[e.sel - 1]; c.x = p.x; c.y = +p.y || 1.6; c.z = p.z; if (n) { const dx = (n.x - p.x) * (e.pts[e.sel + 1] ? 1 : -1), dz = (n.z - p.z) * (e.pts[e.sel + 1] ? 1 : -1); c.yaw = Math.atan2(-dx, dz); c.pitch = 0; } if (V3()._vel) V3()._vel.y = 0; V3()._gravityEnabled = false; } }
    else if (a === 'perto') { const c = poseCam(); if (c && e.pts.length) { let bi = 0, bd = Infinity; e.pts.forEach((q, i) => { const d = Math.hypot(q.x - c.x, (+q.y || 0) - c.y, q.z - c.z); if (d < bd) { bd = d; bi = i; } }); e.sel = bi; } }
    else if (/^[xyz][+-]$/.test(a) && p) { const k = a[0], s = a[1] === '+' ? 1 : -1; p[k] = +((+p[k] || 0) + s * passo).toFixed(2); if (k === 'y') p.y = Math.max(0, p.y); mudou(); return; }
    if (e.onde === '3d') desenhar3D(); redesenhar(); atualizarPainel();
  }

  /* ═════════ painel ═════════ */
  function painel() {
    const e = ED.ativo; css(); const j = e.painel = document.createElement('div'); j.className = 'trilhoEdPainel';
    j.innerHTML = '<div data-cab class="cab"><b>✏️ ' + esc(e.titulo || 'Trilho') + ' — ' + (e.onde === '2d' ? 'no 2D' : 'no 3D') + '</b><span style="flex:1"></span><button data-a="cancelar" title="Cancelar (Esc): volta ao que era">✕</button></div><div data-corpo></div>';
    document.body.appendChild(j); if (window.JanelaArrastavel) JanelaArrastavel.ligar(j, j.querySelector('[data-cab]'));
    j.addEventListener('click', (ev) => { const b = ev.target.closest('[data-a]'); if (!b) return; ev.stopPropagation(); acao(b.dataset.a, ev.shiftKey); });
    j.addEventListener('change', (ev) => { const t = ev.target; if (t.dataset.m) { if (t.dataset.m === 'suave') e.suave = t.value; else e.raio = Math.max(0.2, +t.value || 3); mudou(); return; }   /* [312ª] modo da curva */
      const k = t.dataset.k; if (!k || e.sel < 0) return; const p = e.pts[e.sel]; if (k === 'k') p.k = t.value; else p[k] = +(+t.value || 0).toFixed(2); mudou(); });
    ['pointerdown', 'mousedown', 'wheel', 'keydown', 'dblclick'].forEach((n) => j.addEventListener(n, (ev) => ev.stopPropagation()));
    atualizarPainel();
  }
  function atualizarPainel() {
    const e = ED.ativo; if (!e || !e.painel) return; const p = e.pts[e.sel], box = e.painel.querySelector('[data-corpo]'), ks = e.kInfo || {};
    const num = (k, rot) => '<label>' + rot + ' <input data-k="' + k + '" type="number" step="0.1" value="' + (p ? (+p[k] || 0) : '') + '"' + (p ? '' : ' disabled') + '></label>';
    box.innerHTML = '<div class="info">' + e.pts.length + ' ponto(s)' + (p ? ' · selecionado: <b>' + (e.sel + 1) + '</b>' : '') + '</div>'
      + '<div class="lin"><button data-a="ant" title="Ponto anterior">◀</button><button data-a="prox" title="Próximo ponto">▶</button>' + (e.onde === '3d' ? '<button data-a="perto" title="Seleciona o ponto mais perto da câmera">🎯 Mais perto</button>' : '') + '<button data-a="inserir" title="Insere um ponto depois do selecionado (no meio do trecho)">＋ Ponto</button><button data-a="apagar" title="Apaga o ponto selecionado (Delete)"' + (p ? '' : ' disabled') + '>🗑</button>' + (e.onde === '2d' ? '<button data-a="desenhar" class="' + (e.desenhar ? 'on' : '') + '" title="Cada clique na grade acrescenta um ponto no fim">✏️ Desenhar</button>' : '') + '<button data-a="borracha" class="' + (e.borracha ? 'on' : '') + '" title="' + (e.onde === '2d' ? 'Borracha: clique ou arraste por cima dos pontos para apagá-los' : 'Borracha: clique numa esfera para apagar o ponto') + '">🧽 Borracha</button></div>'   /* [312ª] */
      + '<div class="lin curva"><label class="tipo" style="flex:1">Curva do trilho <select data-m="suave">' + Object.keys(MODOS_CURVA).map((k) => '<option value="' + k + '"' + ((e.suave || 'suave') === k ? ' selected' : '') + '>' + MODOS_CURVA[k] + '</option>').join('') + '</select></label>' + (e.suave === 'cantos' ? '<label class="tipo" style="width:84px">Raio (m) <input data-m="raio" type="number" step="0.5" min="0.2" value="' + (+e.raio || 3) + '"></label>' : '') + '</div>'
      + '<div class="grade">' + num('x', 'x (m)') + num('y', 'altura (m)') + num('z', 'z (m)') + '</div>'
      + (e.comK ? '<label class="tipo">Tipo do trecho <select data-k="k"' + (p ? '' : ' disabled') + '>' + Object.keys(ks).filter((k) => k !== 'sala').map((k) => '<option value="' + k + '"' + (p && p.k === k ? ' selected' : '') + '>' + esc(ks[k].nome) + (ks[k].vel ? ' — ' + String(ks[k].vel).replace('.', ',') + ' m/s' : '') + '</option>').join('') + '</select></label>' : '')
      + (e.onde === '3d' ? '<div class="lin"><button data-a="camPonto" title="Leva o ponto selecionado para onde a câmera está">🎥 Ponto ← câmera</button><button data-a="camNovo" title="Insere um ponto novo na posição da câmera (depois do selecionado)">＋ na câmera</button><button data-a="irPonto" title="Leva a câmera até o ponto, olhando para o próximo">↗ Ir ao ponto</button></div><div class="lin nud">' + ['x-', 'x+', 'y-', 'y+', 'z-', 'z+'].map((a) => '<button data-a="' + a + '" title="Empurra 0,5 m (Shift = 2 m)">' + a.toUpperCase().replace('-', '−') + '</button>').join('') + '</div>' : '')
      + '<div class="ajuda">' + (e.onde === '2d' ? 'Arraste os pontos · duplo clique na linha insere · Alt+clique apaga · Shift+roda sobre um ponto: altura · ✏️ Desenhar: clique acrescenta no fim · 🧽 Borracha: passe por cima dos pontos. Linha cheia = curva final; pontilhado = traçado reto.' : 'Clique numa esfera para escolher · ande com a câmera (WASD) e use 🎥 para trazer o ponto até ela. Linha cheia = curva final; pontilhado = traçado reto.') + ' Enter conclui · Esc cancela.</div>'
      + '<div class="lin fim"><button data-a="cancelar">Cancelar</button><button class="pri" data-a="ok">✓ Concluir</button></div>';
  }
  function css() {
    if (document.getElementById('trilhoEdCss')) return; const s = document.createElement('style'); s.id = 'trilhoEdCss';
    s.textContent = '.trilhoEdPainel{position:fixed;right:16px;top:110px;z-index:10500;width:330px;background:var(--panel-bg,#1f2430);color:var(--text,#e5e7eb);border:1px solid #facc15;border-radius:10px;box-shadow:0 12px 40px rgba(0,0,0,.45);font:13px system-ui,sans-serif;padding:8px 10px}'
      + '.trilhoEdPainel .cab{display:flex;align-items:center;gap:6px;cursor:move;margin-bottom:4px}.trilhoEdPainel button{font:inherit;padding:3px 8px;border-radius:6px;border:1px solid rgba(127,127,127,.45);background:rgba(127,127,127,.15);color:inherit;cursor:pointer}.trilhoEdPainel button.pri{background:#2563eb;border-color:#2563eb;color:#fff}.trilhoEdPainel button.on{background:#0e7490;border-color:#22d3ee;color:#fff}'
      + '.trilhoEdPainel .lin{display:flex;gap:4px;flex-wrap:wrap;margin:4px 0}.trilhoEdPainel .fim{justify-content:flex-end}.trilhoEdPainel .grade{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}.trilhoEdPainel .grade label{display:flex;flex-direction:column;font-size:11px;opacity:.85}.trilhoEdPainel .grade input{width:100%;box-sizing:border-box}'
      + '.trilhoEdPainel .tipo{display:flex;flex-direction:column;font-size:11px;margin:4px 0}.trilhoEdPainel .info{font-size:12px;opacity:.85}.trilhoEdPainel .ajuda{font-size:11px;opacity:.7;margin:4px 0;line-height:1.35}';
    document.head.appendChild(s);
  }

  window.TrilhoEditor = { editar, concluir, ativo: () => ED.ativo, ED };
})();
