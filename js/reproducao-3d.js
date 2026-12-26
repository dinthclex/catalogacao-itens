/* =====================================================================================================================
 * js/reproducao-3d.js — [311ª rodada, 31/10/2026] QUEM ESTÁ TOCANDO NO "VER EM 3D" + JANELAS ARRASTÁVEIS DO TOUR, DIRETOR E CONSTRUÇÃO
 *
 * Pedidos verbatim: "Melhore a sistemática de movimentação das janelas no 'Ver em 3D', do 'Tour/Diretor' e 'Construção'. Dando play nos dois
 * acaba sem saber qual está ativo." + "Às vezes, ao clicar e arrastar as janelas 'Diretor' e 'Tour pelo mapa', elas dão uma pulada para o lado e
 * voltam. Devem acompanhar, desde o início, o cursor do mouse no arraste."
 *
 *  • Reproducao3D: só UM reprodutor dirige a câmera por vez (voo do tour, filme do Diretor, renderização, filme da construção, despejo,
 *    demonstração). Começar outro para o anterior (com aviso) e um selo no alto do 3D diz o que está tocando, com ⏹ para parar. A janela de
 *    quem está tocando ganha contorno pulsante.
 *  • JanelaArrastavel: o arraste começa congelando a geometria atual da janela (left/top/largura/altura em px, sem transform, sem right/bottom)
 *    — antes, ao trocar right/bottom por "auto" no pointerdown sem fixar left/top/largura, a janela pulava (encolhia ou ia para o canto) até o
 *    primeiro movimento. Agora ela segue o cursor desde o primeiro pixel, fica sempre com o título alcançável dentro da tela, vem para a frente
 *    ao ser clicada e volta para dentro quando a janela do navegador muda de tamanho.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const toast = (t, ms) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: ms || 2600 }); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ═════════ quem está tocando ═════════ */
  const R = { atual: null, janelas: new Map(), selo: null };
  /** começa a tocar `id` (para o anterior, se for outro). parar() é chamado se outro reprodutor tomar a câmera ou se clicar no ⏹ do selo. */
  function iniciar(id, rotulo, parar, janelaId) {
    if (R.atual && R.atual.id !== id) { const ant = R.atual; R.atual = null; try { if (ant.parar) ant.parar(); } catch (e) { console.warn('[Reproducao3D] parar', e); } toast('⏹ ' + ant.rotulo + ' parou — agora toca: ' + rotulo + '.', 2800); }
    R.atual = { id, rotulo, parar, janelaId: janelaId || id, t0: performance.now() }; marcar();
  }
  function terminar(id) { if (R.atual && (!id || R.atual.id === id)) { R.atual = null; marcar(); } }
  function ativo() { return R.atual ? { id: R.atual.id, rotulo: R.atual.rotulo } : null; }
  function registrarJanela(id, el) { R.janelas.set(id, el); marcar(); }
  function marcar() {
    R.janelas.forEach((el, id) => { if (!el || !el.isConnected) { R.janelas.delete(id); return; } el.classList.toggle('reproduzindo3d', !!(R.atual && R.atual.janelaId === id)); });
    css(); const cv = document.querySelector('#v3d-canvas'), pai = cv && cv.parentElement;
    if (!R.atual || !pai) { if (R.selo) { R.selo.remove(); R.selo = null; } return; }
    if (!R.selo || R.selo.parentElement !== pai) { if (R.selo) R.selo.remove(); R.selo = document.createElement('div'); R.selo.className = 'selo3dTocando'; pai.appendChild(R.selo); R.selo.addEventListener('click', (e) => { e.stopPropagation(); const b = e.target.closest('[data-parar]'); if (b && R.atual) { const a = R.atual; try { a.parar && a.parar(); } catch (er) { /* ignora */ } terminar(a.id); } }); ['pointerdown', 'mousedown', 'dblclick'].forEach((ev) => R.selo.addEventListener(ev, (e) => e.stopPropagation())); }
    R.selo.innerHTML = '<span class="pt"></span> Tocando agora: <b>' + esc(R.atual.rotulo) + '</b> <button data-parar title="Parar (Esc)">⏹ Parar</button>';
  }
  function css() {
    if (document.getElementById('reproducao3dCss')) return; const s = document.createElement('style'); s.id = 'reproducao3dCss';
    s.textContent = '.selo3dTocando{position:absolute;left:50%;top:8px;transform:translateX(-50%);z-index:90;background:rgba(15,23,42,.88);color:#fff;border:1px solid #ef4444;border-radius:20px;padding:4px 6px 4px 12px;font:13px system-ui,sans-serif;display:flex;align-items:center;gap:6px;box-shadow:0 4px 18px rgba(0,0,0,.4);pointer-events:auto}'
      + '.selo3dTocando .pt{width:9px;height:9px;border-radius:50%;background:#ef4444;animation:selo3dPulso 1s infinite}.selo3dTocando button{font:inherit;padding:2px 8px;border-radius:12px;border:1px solid rgba(255,255,255,.3);background:rgba(255,255,255,.12);color:#fff;cursor:pointer}'
      + '@keyframes selo3dPulso{0%,100%{opacity:1}50%{opacity:.25}}.reproduzindo3d{box-shadow:0 0 0 2px #ef4444,0 12px 40px rgba(0,0,0,.45)!important;animation:janela3dPulso 1.6s infinite}@keyframes janela3dPulso{0%,100%{box-shadow:0 0 0 2px #ef4444,0 12px 40px rgba(0,0,0,.45)}50%{box-shadow:0 0 0 2px rgba(239,68,68,.35),0 12px 40px rgba(0,0,0,.45)}}'
      + '.janela3dArrastando{user-select:none;transition:none!important}';
    document.head.appendChild(s);
  }

  /* ═════════ janelas arrastáveis ═════════ */
  let zTopo = 10060; const ligadas = new Set();
  /** retângulo do bloco em que left/top valem (viewport para position:fixed; o pai posicionado para absolute) */
  function base(el) { const pos = getComputedStyle(el).position; if (pos === 'fixed') return { x: 0, y: 0, w: window.innerWidth, h: window.innerHeight }; const p = el.offsetParent || document.body, r = p.getBoundingClientRect(); return { x: r.left - (p.scrollLeft || 0) + (p.clientLeft || 0), y: r.top - (p.scrollTop || 0) + (p.clientTop || 0), w: p.clientWidth || r.width, h: p.clientHeight || r.height }; }
  /** fixa a geometria atual em left/top/width/height (px) — a janela não muda nem um pixel */
  function congelar(el) {
    const r = el.getBoundingClientRect(), b = base(el);
    el.style.transform = 'none'; el.style.margin = '0'; el.style.right = 'auto'; el.style.bottom = 'auto';
    el.style.width = r.width + 'px'; if (el.dataset.janelaAlturaLivre !== '1') el.style.height = r.height + 'px';
    el.style.left = (r.left - b.x) + 'px'; el.style.top = (r.top - b.y) + 'px';
    return { r, b };
  }
  /** mantém o título alcançável: pelo menos 80 px da janela na horizontal e o topo dentro do bloco */
  function prender(el) {
    if (!el.isConnected || !el.style.left) return; const r = el.getBoundingClientRect(), b = base(el); let l = r.left - b.x, t = r.top - b.y;
    const nl = Math.min(Math.max(l, 80 - r.width), b.w - 80), nt = Math.min(Math.max(t, 0), Math.max(0, b.h - 32));
    if (Math.abs(nl - l) > 0.5 || Math.abs(nt - t) > 0.5) { el.style.left = nl + 'px'; el.style.top = nt + 'px'; }
  }
  function ligar(el, cab, opc) {
    opc = opc || {}; if (!el || !cab || el._janelaArrastavel) return; el._janelaArrastavel = true; ligadas.add(el); css();
    /* vem para a frente — [365ª] "ao se clicar pela primeira vez na janela do modo estudo [aberta pela Documentação], a janela do modo estudo vai
       para trás da janela 'Documentação'": este contador começava em 10060 e o clique REBAIXAVA a janela que já estava mais alta (o modo estudo
       nasce em ~2 147 483 001 pela regra "nasce por cima" do ajustes-351). Agora o clique só sobe: acima da mais alta visível (Janelas351) */
    el.addEventListener('pointerdown', () => {
      if (getComputedStyle(el).position !== 'fixed') return;
      if (window.Janelas351 && Janelas351.porCima) { try { Janelas351.porCima(el); return; } catch (e) { /* ignora */ } }
      const z = parseInt(getComputedStyle(el).zIndex, 10) || 0; zTopo = Math.max(zTopo, z); el.style.zIndex = String(++zTopo);
    }, true);
    let arr = null;
    cab.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button,input,select,textarea,a,[data-sem-arrastar]')) return;
      e.preventDefault(); const { r, b } = congelar(el); arr = { dx: e.clientX - r.left, dy: e.clientY - r.top, b, id: e.pointerId };
      el.classList.add('janela3dArrastando'); try { cab.setPointerCapture(e.pointerId); } catch (er) { /* ignora */ }
    });
    cab.addEventListener('pointermove', (e) => {
      if (!arr || e.pointerId !== arr.id) return; const b = arr.b, w = el.offsetWidth;
      const l = Math.min(Math.max(e.clientX - arr.dx - b.x, 80 - w), b.w - 80), t = Math.min(Math.max(e.clientY - arr.dy - b.y, 0), Math.max(0, b.h - 32));
      el.style.left = l + 'px'; el.style.top = t + 'px'; if (opc.aoMover) opc.aoMover();
    });
    const fim = (e) => { if (!arr || (e && e.pointerId !== arr.id)) return; arr = null; el.classList.remove('janela3dArrastando'); if (opc.aoSoltar) opc.aoSoltar(); };
    cab.addEventListener('pointerup', fim); cab.addEventListener('pointercancel', fim); cab.addEventListener('lostpointercapture', fim);
  }
  window.addEventListener('resize', () => { ligadas.forEach((el) => { if (!el.isConnected) { ligadas.delete(el); return; } prender(el); }); });

  window.Reproducao3D = { iniciar, terminar, ativo, registrarJanela, marcar, R };
  window.JanelaArrastavel = { ligar, congelar, prender };
})();
