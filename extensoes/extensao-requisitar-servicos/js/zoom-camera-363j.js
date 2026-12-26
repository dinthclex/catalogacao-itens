/* =====================================================================================================================
 * extensao-requisitar-servicos/js/zoom-camera-363j.js — [363ª rodada, lote J, 13/12/2026] ZOOM E CÂMERA NAS ETAPAS DO ASSISTENTE
 *
 * Pedido: "Durante as etapas, deve ser possível dar zoom in e zoom out (no pc com a roda do mouse e no celular com a pinça de dedos.
 * Forneça a opção de poder colocar dois botões: '+' (para ampliar) e '-' (para reduzir))." · "Deve ser possível mover o apontamento da
 * câmera quando se está no 'posto de trabalho' (com o clique e arraste tanto no celular quanto no PC)." · "os balões de nomes dos
 * dispositivos acabam preenchendo a tela e não é possível clicar nos círculos amarelos de seleção do dispositivo."
 *
 * Causa: o assistente cria o visualizador leve com { semControles: true } (cada passo tem um zoom fixo) e as caixas clicáveis (#regioes)
 * cobrem o mapa inteiro; não havia roda, pinça nem arraste em nenhum passo.
 *
 * O que faz (sem mexer nos passos):
 *   • roda do mouse e pinça de dois dedos: na planta (Prédio, Sala…) muda a altura da câmera; de pé (posto de trabalho) aproxima ou
 *     afasta do ponto mirado;
 *   • clique e arraste (um dedo no celular): na planta desloca o mapa; no posto de trabalho muda o apontamento da câmera (olhar em
 *     volta); com o botão direito, Shift ou dois dedos arrastando juntos, gira em volta da mesa;
 *   • botões ＋ e − no canto do mapa (opção "botoes.zoom" do 🧩 Construtor de extensões › 🔘 Botões; padrão: ligados), e ⟲ para voltar ao
 *     enquadramento do passo;
 *   • um clique depois de arrastar não escolhe a caixa que estava embaixo do dedo;
 *   • no posto de trabalho, os nomes que ficariam um em cima do outro somem (aparecem ao passar o mouse ou tocar no círculo), para que
 *     os círculos amarelos continuem clicáveis.
 * JavaScript global puro, sem script embutido no HTML (regra das extensões).
 * ===================================================================================================================== */
(function () {
  'use strict';
  var A = function () { return window.__assistente343 || null; };
  var V = function () { var a = A(); return a && a.v; };
  var palco = null, toques = {}, nToques = 0, arr = null, arrastou = false, pinca = null, botoes = null;

  function frente(cam) { var cp = Math.cos(cam.pitch); return [Math.sin(cam.yaw) * cp, Math.sin(cam.pitch), -Math.cos(cam.yaw) * cp]; }
  function alvo() {
    var a = A(), v = V(), st = a && a.st;
    if (st && st.alvoPosto && v && v.modo !== 'planta') return st.alvoPosto;
    var f = frente(v.cam); return { x: v.cam.x + f[0] * 2, y: v.cam.y + f[1] * 2, z: v.cam.z + f[2] * 2 };
  }
  /* fator > 1 afasta, < 1 aproxima */
  function zoom(fator) {
    var v = V(); if (!v) return; v._anim = null; var cam = v.cam;
    if (v.modo === 'planta') { v.alturaPlanta = Math.max(3, Math.min(600, (v.alturaPlanta || 40) * fator)); cam.y = v.andarY + v.alturaPlanta; }
    else {
      var t = alvo(), dx = cam.x - t.x, dy = cam.y - t.y, dz = cam.z - t.z, d = Math.hypot(dx, dy, dz) || 1, nd = Math.max(0.45, Math.min(40, d * fator));
      if (nd > d && v.alcanceLivre) { var L = v.alcanceLivre(t.x, t.y, t.z, dx / d, dy / d, dz / d, nd + 0.3); nd = Math.max(Math.min(d, nd), Math.min(nd, L - 0.2)); }
      cam.x = t.x + dx / d * nd; cam.y = t.y + dy / d * nd; cam.z = t.z + dz / d * nd;
    }
    v.pedirQuadro();
  }
  function arrastar(dx, dy, girar) {
    var v = V(); if (!v) return; v._anim = null; var cam = v.cam, c = v.canvas;
    if (v.modo === 'planta') {
      var k = (cam.y - v.andarY) * 0.0021 * (900 / Math.max(300, c.clientHeight));
      cam.x -= (dx * Math.cos(cam.yaw) - dy * Math.sin(cam.yaw)) * k; cam.z -= (dx * Math.sin(cam.yaw) + dy * Math.cos(cam.yaw)) * k;
    } else if (girar) {
      var t = alvo(), rx = cam.x - t.x, rz = cam.z - t.z, ry = cam.y - t.y, rh = Math.hypot(rx, rz) || 0.001, d = Math.hypot(rh, ry);
      var az = Math.atan2(rz, rx) - dx * 0.006, el = Math.max(-0.2, Math.min(1.35, Math.atan2(ry, rh) + dy * 0.005));
      cam.x = t.x + Math.cos(az) * Math.cos(el) * d; cam.z = t.z + Math.sin(az) * Math.cos(el) * d; cam.y = t.y + Math.sin(el) * d;
      var px = t.x - cam.x, pz = t.z - cam.z; cam.yaw = Math.atan2(px, -pz); cam.pitch = Math.atan2(t.y - cam.y, Math.hypot(px, pz) || 0.001);
    } else { cam.yaw += dx * 0.0045; cam.pitch = Math.max(-1.5, Math.min(1.5, cam.pitch - dy * 0.0045)); }
    v.pedirQuadro();
  }

  function ligar() {
    palco = document.getElementById('palco'); if (!palco || palco.dataset.zoom363j) return; palco.dataset.zoom363j = '1';
    palco.style.touchAction = 'none';
    palco.addEventListener('wheel', function (e) {
      if (!V() || !document.getElementById('campus').hidden) return; e.preventDefault();
      var f = Math.pow(1.0018, Math.max(-300, Math.min(300, e.deltaMode === 1 ? e.deltaY * 33 : e.deltaY)));
      zoom(f);
    }, { passive: false });
    palco.addEventListener('pointerdown', function (e) {
      if (!V() || e.target.closest('.zoom363j') || !document.getElementById('campus').hidden) return;
      toques[e.pointerId] = { x: e.clientX, y: e.clientY }; nToques = Object.keys(toques).length;
      if (nToques === 1) { arr = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, bt: e.button, id: e.pointerId }; arrastou = false; pinca = null; }
      else if (nToques === 2) { var p = Object.keys(toques).map(function (k) { return toques[k]; }); pinca = { d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), cx: (p[0].x + p[1].x) / 2, cy: (p[0].y + p[1].y) / 2 }; arrastou = true; }
    });
    window.addEventListener('pointermove', function (e) {
      if (!toques[e.pointerId]) return; toques[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (pinca && nToques >= 2) {
        var p = Object.keys(toques).map(function (k) { return toques[k]; }), d = Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y), cx = (p[0].x + p[1].x) / 2, cy = (p[0].y + p[1].y) / 2;
        if (d > 10 && pinca.d > 10) zoom(pinca.d / d);
        arrastar(cx - pinca.cx, cy - pinca.cy, true); pinca = { d: d, cx: cx, cy: cy }; return;
      }
      if (!arr || arr.id !== e.pointerId) return;
      var dx = e.clientX - arr.x, dy = e.clientY - arr.y;
      if (!arrastou && Math.hypot(e.clientX - arr.x0, e.clientY - arr.y0) < 7) return;
      arrastou = true; arr.x = e.clientX; arr.y = e.clientY;
      arrastar(dx, dy, arr.bt === 2 || arr.bt === 1 || e.shiftKey);
    });
    var solta = function (e) { if (!toques[e.pointerId]) return; delete toques[e.pointerId]; nToques = Object.keys(toques).length; if (nToques < 2) pinca = null; if (!nToques) { arr = null; setTimeout(function () { arrastou = false; }, 0); } };
    window.addEventListener('pointerup', solta); window.addEventListener('pointercancel', solta);
    /* clique depois de arrastar: não escolhe a caixa de baixo */
    palco.addEventListener('click', function (e) { if (arrastou) { e.stopPropagation(); e.preventDefault(); arrastou = false; } }, true);
    palco.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    /* botões ＋ − ⟲ */
    botoes = document.createElement('div'); botoes.className = 'zoom363j';
    botoes.innerHTML = '<button type="button" data-z="mais" title="Ampliar (aproximar). No PC também com a roda do mouse; no celular, abrindo dois dedos">＋</button><button type="button" data-z="menos" title="Reduzir (afastar). No PC também com a roda do mouse; no celular, fechando dois dedos">−</button><button type="button" data-z="volta" title="Voltar ao enquadramento deste passo">⟲</button>';
    botoes.addEventListener('click', function (e) {
      var b = e.target.closest('[data-z]'); if (!b) return; e.stopPropagation();
      if (b.dataset.z === 'mais') zoom(1 / 1.3); else if (b.dataset.z === 'menos') zoom(1.3); else { var a = A(); if (a && a.ir) a.ir(a.st.passo); }
    });
    palco.appendChild(botoes);
    /* os nomes que se sobrepõem somem no posto de trabalho (voltam no foco) */
    var v = V(), orig = v && v.aoQuadro;
    if (v && orig && !orig._363j) { var novo = function () { orig.apply(this, arguments); separarNomes(); botoesVisiveis(); }; novo._363j = true; v.aoQuadro = novo; }
  }
  function botoesVisiveis() {
    var a = A(), cfg = a && a.config ? a.config() : null, on = !(cfg && cfg.botoes && cfg.botoes.zoom === false), campus = document.getElementById('campus');
    if (botoes) botoes.style.display = on && (!campus || campus.hidden) ? '' : 'none';
  }
  function separarNomes() {
    var pts = [].slice.call(document.querySelectorAll('#regioes .reg.ponto')).filter(function (b) { return b.style.display !== 'none'; });
    if (pts.length < 2) { pts.forEach(function (b) { b.classList.remove('sem-nome363j'); }); return; }
    var usados = [];
    pts.forEach(function (b) {
      var s = b.querySelector('span'); if (!s) return; b.classList.remove('sem-nome363j');
      var r = s.getBoundingClientRect(), bate = usados.some(function (u) { return r.left < u.right + 2 && r.right > u.left - 2 && r.top < u.bottom + 1 && r.bottom > u.top - 1; });
      /* o nome também não pode cobrir o círculo de outro equipamento */
      if (!bate) bate = pts.some(function (o) { if (o === b) return false; var q = o.getBoundingClientRect(); return r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top; });
      if (bate) b.classList.add('sem-nome363j'); else usados.push(r);
    });
  }
  (function espera(n) { if (V()) { ligar(); return; } if (n < 300) setTimeout(function () { espera(n + 1); }, 100); })(0);
  window.Zoom363J = { zoom: zoom, arrastar: arrastar, separarNomes: separarNomes };
})();
