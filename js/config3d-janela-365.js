/* js/config3d-janela-365.js — [365ª rodada, lote 9] CONFIGURAÇÕES 3D: JANELA SOLTA (📌) E ROLAGEM PRESERVADA (window.MC3DJanela365)
 *
 * Pedido literal (365ª): "Nas 'configurações 3D', deve ter um botão no cabeçalho que, quando habilitado, é possível mover a janela e ela ficar
 * ativa mesmo clicando fora dela. Ao desativá-lo, volta a sistemática normal, ou seja, centralizado na tela e, ao clicar fora da janela, ela é
 * ocultada. Além disso, a rolagem da janela 'Configurações 3D' deve ser preservada. Ela deve ser ocultada, não reconstruída a todo o tempo."
 *
 * • 📌 no cabeçalho da folha 3D (ao lado do 🔒 e do ✕). Ligado: o fundo escuro some e deixa passar os cliques (o Ver em 3D continua
 *   usável atrás), a folha fica onde for arrastada pelo cabeçalho (posição guardada) e clicar fora NÃO a oculta. Desligado: volta ao centro
 *   e clicar fora oculta, como sempre.
 * • Fechar a folha 3D só a oculta (js/mapconfig.js, começo de open() e close): abrir de novo mostra a mesma folha, na mesma rolagem e com
 *   as mesmas seções abertas, sem remontar (remonta só ao trocar de mapa ou de tela 3D).
 */
(function () {
  'use strict';
  if (window.MC3DJanela365) return;
  const LS = 'mc3dJanela365';
  const ler = () => { try { return Object.assign({ solto: false, x: null, y: null }, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) { return { solto: false, x: null, y: null }; } };
  const gravar = (o) => { try { localStorage.setItem(LS, JSON.stringify(o)); } catch (e) { /* ignora */ } };

  const css = document.createElement('style'); css.id = 'mc3dj365-css';
  css.textContent = '.modal-backdrop.mc365-solto{background:transparent!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;pointer-events:none}'
    + '.modal-backdrop.mc365-solto>.modal-sheet{pointer-events:auto;position:fixed!important;margin:0!important;transform:none!important;box-shadow:0 14px 40px rgba(0,0,0,.55),0 0 0 1px rgba(106,169,255,.45)!important}'
    + '.modal-backdrop.mc365-solto .mc365-cab{cursor:move}.modal-backdrop.mc365-solto .mc365-cab button,.modal-backdrop.mc365-solto .mc365-cab input{cursor:pointer}'
    + '#mc-solto365.on{background:rgba(106,169,255,.28)!important;outline:1px solid #6aa9ff}';
  (document.head || document.documentElement).appendChild(css);

  function posicionar(modal) {
    const o = ler(), sh = modal.querySelector('.modal-sheet'); if (!sh) return;
    if (!o.solto) { sh.style.left = sh.style.top = ''; return; }
    const r = sh.getBoundingClientRect(), w = r.width || 480, h = r.height || 400;
    let x = o.x, y = o.y; if (x == null || y == null) { x = Math.max(8, innerWidth - w - 24); y = 60; }
    x = Math.max(-w + 80, Math.min(innerWidth - 80, x)); y = Math.max(0, Math.min(innerHeight - 40, y));
    sh.style.left = x + 'px'; sh.style.top = y + 'px';
  }
  function aplicar(modal) {
    const o = ler(); modal.classList.toggle('mc365-solto', !!o.solto);
    const b = modal.querySelector('#mc-solto365'); if (b) { b.classList.toggle('on', !!o.solto); b.setAttribute('aria-pressed', o.solto ? 'true' : 'false'); b.title = o.solto ? '📌 Janela solta (ligado): arraste pelo cabeçalho; clicar fora não oculta. Clique para voltar ao centro.' : '📌 Soltar a janela: poder movê-la pelo cabeçalho e continuar aberta ao clicar fora (no Ver em 3D)'; }
    posicionar(modal);
  }
  function ligar(modal) {
    const sh = modal.querySelector('.modal-sheet'), fx = modal.querySelector('#mc-close-top'), cab = fx ? fx.parentElement : sh && sh.firstElementChild; if (!cab) return; const head = cab.parentElement && cab.parentElement !== sh ? cab.parentElement : cab; head.classList.add('mc365-cab');   /* o cabeçalho grudado (título ⚙️ + botões) */
    if (!modal.querySelector('#mc-solto365')) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn sm'; b.id = 'mc-solto365'; b.style.flex = 'none'; b.textContent = '📌';
      const ref = cab.querySelector('#mc-toggle-selecionavel') || cab.querySelector('#mc-close-top'); if (ref) ref.parentNode.insertBefore(b, ref); else cab.appendChild(b);
      b.addEventListener('click', (e) => { e.stopPropagation(); const o = ler(); o.solto = !o.solto; gravar(o); aplicar(modal); });
    }
    /* arrastar pelo cabeçalho (só com 📌 ligado) */
    head.addEventListener('pointerdown', (e) => {
      if (!modal.classList.contains('mc365-solto') || e.button !== 0 || e.target.closest('button, input, select, textarea, a, label')) return;
      const r = sh.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top; e.preventDefault();
      const mv = (ev) => { const o = ler(); o.x = Math.round(ev.clientX - dx); o.y = Math.round(ev.clientY - dy); sh.style.left = o.x + 'px'; sh.style.top = Math.max(0, o.y) + 'px'; o.y = Math.max(0, o.y); gravar(o); };
      const up = () => { window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', up, true); };
      window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', up, true);
    });
    aplicar(modal);
  }
  window.addEventListener('resize', () => { document.querySelectorAll('.modal-backdrop.mc365-solto').forEach(posicionar); });
  window.MC3DJanela365 = { ligar, aoMostrar: aplicar, ler };
})();
