/* =====================================================================================================================
 * js/config-resolucao-desenho.js — [324ª rodada, 02/11/2026] DESENHO "RESOLUÇÃO DE RENDERIZAÇÃO" (window.ConfigResolucaoDesenho)
 *
 * Pedido verbatim: "Em 'Desempenho 3D' > 'Resolução de renderização', coloque um desenho intuitivo para entender que se trata da resolução
 * de tela."
 *
 * Um monitor desenhado num canvas: a mesma cena (céu, sol, casa, árvore) é pintada com a quantidade de pixels da opção escolhida e
 * esticada até o tamanho da tela — com menos pixels os "quadradinhos" aparecem (mais FPS, menos nitidez). Atualiza na hora ao trocar a
 * opção ou os campos da "Personalizada…". JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const FATOR = { alta: 1, media: 0.6, baixa: 0.35 };
  function cena(g, w, h) {
    const k = w / 240; g.fillStyle = '#7dd3fc'; g.fillRect(0, 0, w, h); g.fillStyle = '#86efac'; g.fillRect(0, h * 0.68, w, h); g.fillStyle = '#fde047'; g.beginPath(); g.arc(w * 0.82, h * 0.2, 13 * k, 0, 7); g.fill();
    g.fillStyle = '#f8fafc'; g.fillRect(w * 0.28, h * 0.42, w * 0.26, h * 0.32); g.fillStyle = '#dc2626'; g.beginPath(); g.moveTo(w * 0.25, h * 0.43); g.lineTo(w * 0.41, h * 0.2); g.lineTo(w * 0.57, h * 0.43); g.fill();
    g.fillStyle = '#7c2d12'; g.fillRect(w * 0.38, h * 0.56, w * 0.06, h * 0.18); g.fillStyle = '#38bdf8'; g.fillRect(w * 0.31, h * 0.48, w * 0.05, h * 0.07); g.fillRect(w * 0.47, h * 0.48, w * 0.05, h * 0.07);
    g.fillStyle = '#78350f'; g.fillRect(w * 0.7, h * 0.48, w * 0.03, h * 0.24); g.fillStyle = '#15803d'; g.beginPath(); g.arc(w * 0.715, h * 0.42, 16 * k, 0, 7); g.fill();
    g.strokeStyle = '#0f172a'; g.lineWidth = Math.max(1, 1.2 * k); g.beginPath(); g.moveTo(0, h * 0.9); g.bezierCurveTo(w * 0.3, h * 0.8, w * 0.6, h, w, h * 0.86); g.stroke();
  }
  function montar(modal) {
    const sel = modal && modal.querySelector('#mc-res-mode'); if (!sel || modal.querySelector('.res324')) return;
    const caixa = document.createElement('div'); caixa.className = 'res324'; caixa.title = 'A resolução de renderização é quantos PIXELS a placa de vídeo desenha a cada quadro, antes de esticar a imagem para a tela.';
    caixa.style.cssText = 'display:flex;gap:12px;align-items:center;flex-wrap:wrap;margin:8px 0 2px;font-size:12px;color:var(--text-dim)';
    caixa.innerHTML = '<div style="position:relative;width:240px;flex:none"><div style="background:#1f2937;border:6px solid #111827;border-radius:8px;padding:0;line-height:0;box-shadow:0 2px 8px rgba(0,0,0,.4)"><canvas width="240" height="135" style="width:228px;height:128px;display:block;image-rendering:pixelated"></canvas></div><div style="width:46px;height:10px;background:#111827;margin:0 auto"></div><div style="width:90px;height:5px;background:#111827;border-radius:3px;margin:0 auto"></div></div>'
      + '<div class="res324-txt" style="flex:1;min-width:180px;line-height:1.45"></div>';
    (sel.closest('label') || sel).after(caixa);
    const cv = caixa.querySelector('canvas'), g = cv.getContext('2d'), txt = caixa.querySelector('.res324-txt'), off = document.createElement('canvas');
    const desenhar = () => {
      let f = FATOR[sel.value], rot;
      const W = window.innerWidth * (window.devicePixelRatio || 1), H = window.innerHeight * (window.devicePixelRatio || 1);
      if (sel.value === 'custom') { const w = +(modal.querySelector('#mc-res-custom3d-w') || {}).value || 1280, h = +(modal.querySelector('#mc-res-custom3d-h') || {}).value || 720; f = Math.max(0.05, Math.min(1, w / Math.max(1, W))); rot = w + ' × ' + h + ' px fixos'; }
      else rot = '≈ ' + Math.round(W * f) + ' × ' + Math.round(H * f) + ' px';
      const pw = Math.max(8, Math.round(240 * f * (f < 1 ? 0.5 : 1))), ph = Math.max(5, Math.round(pw * 135 / 240));
      off.width = pw; off.height = ph; cena(off.getContext('2d'), pw, ph);
      g.imageSmoothingEnabled = false; g.clearRect(0, 0, 240, 135); g.drawImage(off, 0, 0, 240, 135);
      txt.innerHTML = '🖥️ <b>Resolução = quantos pixels são desenhados</b> a cada quadro, depois esticados até o tamanho da tela.<br>Agora: <b>' + rot + '</b> (' + Math.round(f * 100) + ' % da tela). ' + (f >= 0.99 ? 'Nítido, mais pesado para a GPU.' : 'Menos pixels: os "quadradinhos" aparecem, mas sobra FPS.');
    };
    sel.addEventListener('change', desenhar); ['#mc-res-custom3d-w', '#mc-res-custom3d-h'].forEach((s) => { const e = modal.querySelector(s); if (e) e.addEventListener('input', desenhar); });
    desenhar();
  }
  window.ConfigResolucaoDesenho = { montar };
})();
