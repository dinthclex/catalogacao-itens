/* =====================================================================================================================
 * js/selo-resolucao-3d.js — [341ª rodada, 11/11/2026] SELO DA RESOLUÇÃO ATUAL DO 3D (window.SeloResolucao341)
 *
 * Pedido (verbatim): "Quando a resolução mudar, mostre um selo, como um monitor, com a resolução atual."
 *
 * A cada 0,4 s confere quantos pixels o Ver em 3D está desenhando de verdade (o tamanho do buffer de desenho do renderer — o que a placa de
 * vídeo pinta por quadro). Quando muda (trocou "Resolução de renderização", a Resolução adaptativa baixou/subiu, a janela mudou de tamanho),
 * aparece por ~2,5 s, no alto do 3D, um selo com um monitorzinho desenhado e "1366 × 768 px · 100 % da tela", e o motivo quando dá para saber
 * (adaptativa / personalizada / automática). Configurações 3D › Desempenho 3D: "Selo ao mudar a resolução" (padrão ligado).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  let ult = '', el = null, tEsconder = 0;
  /* [346ª] "Sobre o carimbo que aparece ao trocar a resolução, ele deve ficar acima de tudo. Pois, atualmente, acaba ficando atrás da janela de
   * 'configurações 3D' [...]. O carimbo não deve aparecer, enquanto as configurações 'adaptativas' estão ativadas, senão ficaria aparecendo
   * toda hora [...]. Deve haver uma opção para isso" — o selo era filho do contêiner do 3D (z-index 40, abaixo das janelas); agora fica no
   * <body>, por cima de tudo (z-index máximo), na mesma posição sobre o 3D; e "Não mostrar o selo enquanto a adaptação está ligada" (padrão
   * ligado) o cala quando a Resolução adaptativa (ou qualquer campo adaptativo) está ativa. */
  const cfg346 = () => (window.MapConfig && MapConfig._cache) || {};
  const adaptativoLigado = () => { const c = cfg346(); return c.resolucaoAdaptativa3D === true || c.adaptacao346 === true; };
  const ligado = () => { const c = cfg346(); if (c.seloResolucao341 === false) return false; if (c.seloSemAdaptativa346 !== false && adaptativoLigado()) return false; return true; };
  function selo(host) {
    const rc = host.getBoundingClientRect();
    if (!el || el.parentNode !== document.body) { if (el) el.remove(); el = null; }
    if (el) { el.style.left = (rc.left + rc.width / 2) + 'px'; el.style.top = (rc.top + 58) + 'px'; return el; }
    el = document.createElement('div'); el.className = 'selo-res341';
    el.style.cssText = 'position:fixed;left:' + (rc.left + rc.width / 2) + 'px;top:' + (rc.top + 58) + 'px;transform:translateX(-50%);z-index:2147483646;pointer-events:none;display:flex;align-items:center;gap:10px;padding:8px 12px 8px 10px;border-radius:10px;background:rgba(15,23,42,.88);border:1px solid rgba(148,163,184,.45);color:#e2e8f0;font:600 13px system-ui,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.45);opacity:0;transition:opacity .25s';
    el.innerHTML = '<svg width="34" height="28" viewBox="0 0 34 28" aria-hidden="true"><rect x="1.5" y="1.5" width="31" height="19" rx="2.5" fill="#1e293b" stroke="#94a3b8" stroke-width="2"/><rect x="5" y="5" width="24" height="12" fill="#38bdf8" opacity=".75"/><path d="M13 21h8l1.5 4h-11z" fill="#94a3b8"/><rect x="9" y="25" width="16" height="2" rx="1" fill="#94a3b8"/></svg><div><div class="selo-res341-a"></div><div class="selo-res341-b" style="font-weight:400;font-size:11px;opacity:.8"></div></div>';
    document.body.appendChild(el); return el;
  }
  function medir() {
    const V = window.View3D, E = V && V._engine, R = E && E.renderer; if (!R || !E._ready) return null;
    const cv = (E.canvas && E.canvas.getBoundingClientRect && E.canvas.getBoundingClientRect().width > 0) ? E.canvas : R.domElement; if (!cv || !cv.isConnected) return null;
    const rc = cv.getBoundingClientRect(); if (!(rc.width > 0 && rc.height > 0)) return null;
    let w = 0, h = 0;
    if (E._eye && E.renderTarget && E.renderTarget.width) { w = E.renderTarget.width; h = E.renderTarget.height; }
    else { try { const v = new E.THREE.Vector2(); R.getDrawingBufferSize(v); w = v.x; h = v.y; } catch (e) { return null; } }
    const tela = rc.width * (window.devicePixelRatio || 1), c = E._config || {};
    const motivo = c.resolucaoAdaptativa3D && (E._escalaAdaptativa || 1) < 0.999 ? 'Resolução adaptativa: ' + Math.round((E._escalaAdaptativa || 1) * 100) + ' %' : (E._customRes ? 'Personalizada' : ({ alta: 'Automática (nítido)', media: 'Automática (média)', baixa: 'Automática (mais FPS)' }[c.resolucao3D || 'alta'] || ''));
    return { w: Math.round(w), h: Math.round(h), pct: Math.round(100 * w / Math.max(1, tela)), host: cv.parentElement, motivo };
  }
  function tique() {
    const m = medir(); if (!m || !m.w) { return; }
    const k = m.w + 'x' + m.h; if (k === ult) { if (el && tEsconder && performance.now() > tEsconder) { el.style.opacity = '0'; tEsconder = 0; } return; }
    const primeira = !ult; ult = k; if (primeira || !ligado() || !m.host) return;   /* ao abrir o 3D não mostra; só quando MUDA */
    const s = selo(m.host); s.querySelector('.selo-res341-a').textContent = m.w + ' × ' + m.h + ' px · ' + m.pct + ' % da tela'; s.querySelector('.selo-res341-b').textContent = m.motivo;
    s.style.opacity = '1'; tEsconder = performance.now() + 2500;
  }
  setInterval(() => { try { if (window.View3D && View3D._engine) tique(); else ult = ''; } catch (e) { /* ignora */ } }, 400);
  window.SeloResolucao341 = { medir, _reiniciar() { ult = ''; } };
})();
/* [341ª] caixa "Selo ao mudar a resolução" das Configurações 3D (o painel é refeito a cada abertura: escuta delegada) */
document.addEventListener('change', (e) => { const t = e.target; if (t && t.id === 'mc-selo-res341' && window.MapConfig && MapConfig.set) MapConfig.set({ seloResolucao341: !!t.checked }); }, true);
document.addEventListener('change', (e) => { const t = e.target; if (t && t.id === 'mc-selo-sem-adapt346' && window.MapConfig && MapConfig.set) MapConfig.set({ seloSemAdaptativa346: !!t.checked }); }, true);   /* [346ª] */
