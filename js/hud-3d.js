/* js/hud-3d.js — [236ª rodada] Informações do rodapé do "Ver em 3D" controláveis (window.Hud3D).
 *
 * Pedido: "Aquelas informações que aparecem na parte de baixo da tela devem ser controláveis (X, Y, Z, fps, objetos, draw calls, etc). Coloque
 * um botão para isto no botão lateral direito ('+'), no botão vertical 'Ferramentas'. Também use uma tecla de função que o navegador não use
 * ou outra tecla de atalho intuitiva que não gere conflito com outros atalhos do navegador e do app."
 * • Botão "📊 Rodapé" no cabeçalho do 3D (classe v3d-btn-ferr → aparece também na aba Ferramentas do "+"): abre uma janelinha com uma caixa
 *   por informação (hora/clima, inclinação, posição X/Y/Z, mira, objetos e draw calls, fps) e "Mostrar tudo / Ocultar tudo".
 * • Tecla F8 (não usada pelo Chrome, Edge nem Firefox — o F9 do Firefox abre o modo leitura; F5/F6/F7/F10/F11/F12 já têm função): alterna
 *   entre mostrar o que está marcado e ocultar o rodapé inteiro. Escolhas gravadas (DB setting 'v3dHudItens').
 */
(function () {
  'use strict';
  const ITENS = [['v3d-clima', '🕐 Hora e clima'], ['v3d-angle', '🧭 Inclinação (yaw/pitch)'], ['v3d-pos', '📍 Posição X, Y, Z'], ['v3d-mira', '🎯 Mira (nome do objeto)'], ['v3d-objcount', '🧊 Objetos e draw calls'], ['v3d-geom', '🔺 Faces, vértices e arestas'], ['v3d-fps', '⏱️ FPS']]   /* [239ª] geometria */;
  const st = { itens: {}, tudoOculto: false, carregado: false };
  const getS = async (k, d) => { try { return window.DB && DB.getSetting ? await DB.getSetting(k, d) : d; } catch (e) { return d; } };
  const setS = (k, v) => { try { if (window.DB && DB.setSetting) DB.setSetting(k, v); } catch (e) { /* ignora */ } };
  /* [362ª] "Na versão de celular, tirar a tela de informações (F8)": no celular o rodapé de informações do 3D (Yaw, x/y/z, objetos, faces, fps)
     não aparece — ocupava a tela pequena e lá não há tecla F8 para escondê-lo. No PC continua como era (F8 oculta/mostra). */
  const celular362 = () => { try { return !!(window.Utils && Utils.isMobileDevice && Utils.isMobileDevice()); } catch (e) { return false; } };
  /* [368ª] "o botão 'i' (de informação) deve ser o equivalente a pressionar o F8 no PC, não apenas dar uma notificação sobre o F8": no celular
     as informações NÃO são mais escondidas à força — o ℹ️ (js/celular-348.js) mostra/esconde de verdade. Começam escondidas no celular
     (tela limpa), só na 1ª vez; depois vale a escolha. */
  const visivel = (id) => !st.tudoOculto && st.itens[id] !== false;
  function aplicar() {
    const V = window.View3D, c = V && V._container; if (!c) return;
    ITENS.forEach(([id]) => { const el = c.querySelector('#' + id); if (el) el.classList.toggle('hudV3d-off', !visivel(id)); });
    /* [253ª] "deve ter destaque amarelo quando a janela estiver ativa": o botão (no cabeçalho e na aba Ferramentas do "+") fica aceso só
       com a janela aberta (antes acendia sempre que alguma informação estava visível, com a janela fechada) */
    const aberto = !!document.getElementById('hudV3d-painel');
    document.querySelectorAll('#v3d-hud, .v3d-ferr-btn[data-alvo="v3d-hud"]').forEach((b) => { b.classList.toggle('active', aberto); b.setAttribute('aria-pressed', aberto ? 'true' : 'false'); });
    const p = document.getElementById('hudV3d-painel'); if (p) p.querySelectorAll('input[data-hud]').forEach((cb) => { cb.checked = st.itens[cb.dataset.hud] !== false; });
  }
  function salvar() { setS('v3dHudItens', { itens: st.itens, tudoOculto: st.tudoOculto, res350: !!st.res350 }); aplicar(); }
  /* [350ª] "Sobre o botão 'Info', neste botão, deve ter um checkbox para aparecer a resolução atual, no mesmo estilo do carimbo que aparece ao
   * mudar a resolução, mas em uma única linha." — selo fixo no alto do 3D: monitorzinho + "1366 × 768 px · 100 % · motivo" (some com F8) */
  let resEl = null;
  function resolucao() {
    const V = window.View3D, c = V && V._container, quer = !!st.res350 && !st.tudoOculto && c && c.isConnected && window.SeloResolucao341;
    if (!quer) { if (resEl) { resEl.remove(); resEl = null; } return; }
    const m = SeloResolucao341.medir(); if (!m || !m.w) return;
    const host = c.querySelector('.view3d-wrap') || c;
    if (!resEl || resEl.parentNode !== host) { if (resEl) resEl.remove(); resEl = document.createElement('div'); resEl.className = 'res350';
      resEl.style.cssText = 'position:absolute;left:50%;top:38px;transform:translateX(-50%);z-index:41;pointer-events:none;display:flex;align-items:center;gap:7px;padding:3px 10px 3px 7px;border-radius:999px;background:rgba(15,23,42,.88);border:1px solid rgba(148,163,184,.45);color:#e2e8f0;font:12px/1.2 system-ui,sans-serif;white-space:nowrap;box-shadow:0 2px 8px rgba(0,0,0,.4)';
      resEl.innerHTML = '<svg width="18" height="15" viewBox="0 0 34 28" aria-hidden="true"><rect x="1.5" y="1.5" width="31" height="19" rx="2.5" fill="#1e293b" stroke="#94a3b8" stroke-width="2"/><rect x="5" y="5" width="24" height="12" fill="#38bdf8" opacity=".75"/><path d="M13 21h8l1.5 4h-11z" fill="#94a3b8"/></svg><span></span>'; host.appendChild(resEl); }
    resEl.querySelector('span').textContent = m.w + ' × ' + m.h + ' px · ' + m.pct + ' % da tela' + (m.motivo ? ' · ' + m.motivo : '');
  }
  setInterval(() => { try { resolucao(); } catch (e) { /* ignora */ } }, 500);
  function alternarTudo(origem) {
    st.tudoOculto = !st.tudoOculto; salvar();
    const porBotao = origem === 'botao' || celular362();   /* [368ª] pelo ℹ️ (ou no celular, sem F8) o aviso fala do botão */
    const tq = celular362() ? 'toque' : 'clique';
    try { Utils.toast(st.tudoOculto ? (porBotao ? 'ℹ️ Informações ocultas (' + tq + ' no ℹ️ para mostrar).' : '📊 Rodapé do 3D oculto (F8 mostra de novo).') : (porBotao ? 'ℹ️ Informações visíveis (' + tq + ' no ℹ️ para esconder; segure para escolher quais).' : '📊 Rodapé do 3D visível (F8 oculta).'), { duration: 1800 }); } catch (e) { /* ignora */ }
  }
  /** [368ª] liga/desliga uma informação (usado também pelas Configurações 3D › ℹ️ Informações (F8)) */
  function definirItem(id, v) { st.itens[id] = !!v; if (v) st.tudoOculto = false; salvar(); }
  function fecharPainel() { const p = document.getElementById('hudV3d-painel'); if (p) p.remove(); aplicar(); }
  /** [253ª] "A janela que aparece deve poder ser movida (hoje fica fixa no canto inferior direito)": arrasta pelo cabeçalho; a posição fica
   *  guardada enquanto o app estiver aberto (reabrir volta ao mesmo lugar). Fica sempre dentro da área do 3D. */
  function arrastavel(p, cab) {
    cab.style.cursor = 'move'; cab.title = 'Arraste para mover a janela';
    cab.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || e.target.closest('button')) return; e.preventDefault();
      const pai = p.offsetParent || p.parentElement, rp = pai.getBoundingClientRect(), r = p.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
      const mv = (ev) => {
        const x = Math.max(0, Math.min(rp.width - r.width, ev.clientX - rp.left - dx)), y = Math.max(0, Math.min(rp.height - 30, ev.clientY - rp.top - dy));
        Object.assign(p.style, { left: x + 'px', top: y + 'px', right: 'auto', bottom: 'auto' }); st.pos = { x, y };
      };
      const up = () => { window.removeEventListener('pointermove', mv, true); window.removeEventListener('pointerup', up, true); };
      window.addEventListener('pointermove', mv, true); window.addEventListener('pointerup', up, true);
    });
  }
  function abrirPainel() {
    const V = window.View3D, c = V && V._container; if (!c) return; if (document.getElementById('hudV3d-painel')) { fecharPainel(); return; }
    const p = document.createElement('div'); p.id = 'hudV3d-painel'; p.className = 'hudV3d-painel';
    p.innerHTML = '<div class="hudV3d-cab"><span>ℹ️ Informações do rodapé</span><button type="button" class="hudV3d-x" title="Fechar">✕</button></div>'
      + ITENS.map(([id, rot]) => '<label class="hudV3d-item"><input type="checkbox" data-hud="' + id + '"' + (st.itens[id] !== false ? ' checked' : '') + '> ' + rot + '</label>').join('')
      + '<label class="hudV3d-item" title="Fica sempre à mostra no alto do 3D, no estilo do selo que aparece ao mudar a resolução, numa linha só"><input type="checkbox" data-res350' + (st.res350 ? ' checked' : '') + '> 📺 Resolução atual (selo de uma linha)</label>'
      + '<div class="hudV3d-acoes"><button type="button" data-todos="1">Mostrar tudo</button><button type="button" data-todos="0">Ocultar tudo</button></div>'
      + '<div class="hudV3d-dica">Atalho: <b>F8</b> mostra/oculta o rodapé inteiro.</div>';
    (c.querySelector('.view3d-wrap') || c).appendChild(p);
    if (st.pos) Object.assign(p.style, { left: st.pos.x + 'px', top: st.pos.y + 'px', right: 'auto', bottom: 'auto' });
    else {   /* [253ª] abria por baixo do menu lateral "+" (aberto ao clicar em Info pela aba Ferramentas): nasce à esquerda dele */
      const lado = (document.getElementById('v3d-objcat-tab-content-ferramentas') || {}).closest && document.getElementById('v3d-objcat-tab-content-ferramentas').closest('.open, [class*="panel"]');
      const rl = lado && lado.offsetParent !== null ? lado.getBoundingClientRect() : null, pai = p.offsetParent || p.parentElement, rp = pai.getBoundingClientRect(), r = p.getBoundingClientRect();
      if (rl && rl.width > 0 && r.right > rl.left) Object.assign(p.style, { left: Math.max(0, rl.left - rp.left - r.width - 10) + 'px', top: Math.max(0, r.top - rp.top) + 'px', right: 'auto', bottom: 'auto' });
    }
    p.style.zIndex = '95'; try { if (window.Utils && Utils.bringToFront) Utils.bringToFront(p); } catch (e) { /* ignora */ }
    p.addEventListener('pointerdown', () => { try { if (window.Utils && Utils.bringToFront) Utils.bringToFront(p); } catch (e) { /* ignora */ } }, true);
    arrastavel(p, p.querySelector('.hudV3d-cab')); aplicar();
    ['pointerdown', 'mousedown', 'keydown', 'wheel'].forEach((ev) => p.addEventListener(ev, (e) => e.stopPropagation()));
    p.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target.closest('.hudV3d-x')) { fecharPainel(); return; }
      const t = e.target.closest('[data-todos]'); if (t) { const v = t.dataset.todos === '1'; ITENS.forEach(([id]) => { st.itens[id] = v; }); st.tudoOculto = false; salvar(); }
    });
    p.addEventListener('change', (e) => { if (e.target.matches('input[data-res350]')) { st.res350 = e.target.checked; salvar(); resolucao(); return; } const cb = e.target.closest('input[data-hud]'); if (!cb) return; st.itens[cb.dataset.hud] = cb.checked; if (cb.checked) st.tudoOculto = false; salvar(); });
  }
  function instalar() {
    const V = window.View3D; if (!V || V._hudPatch) return !!V;
    V._hudPatch = true;
    if (Array.isArray(V._FERRAMENTAS_CABECALHO) && !V._FERRAMENTAS_CABECALHO.includes('v3d-hud')) V._FERRAMENTAS_CABECALHO = V._FERRAMENTAS_CABECALHO.concat('v3d-hud');
    const mount = V.mount;
    V.mount = async function () {
      const r = await mount.apply(this, arguments);
      try {
        if (!st.carregado) { const s = await getS('v3dHudItens', null); if (s && typeof s === 'object') { st.itens = s.itens || {}; st.tudoOculto = !!s.tudoOculto; st.res350 = !!s.res350; } st.carregado = true; }
        try { if (celular362() && !localStorage.getItem('info368cel')) { localStorage.setItem('info368cel', '1'); if (!st.tudoOculto) { st.tudoOculto = true; salvar(); } } } catch (e) { /* ignora */ }   /* [368ª] celular: começa com a tela limpa */
        const c = this._container, bar = this._v3dTopbar || c, ref = (bar && bar.querySelector('#v3d-subsolo')) || document.getElementById('v3d-subsolo');
        if (ref && !document.getElementById('v3d-hud')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn sm v3d-btn-ferr'; b.id = 'v3d-hud'; b.title = 'Info: abre (ou fecha) a janela que escolhe quais informações aparecem no rodapé, na parte de baixo da tela (hora, inclinação, X/Y/Z, mira, objetos e draw calls, fps). Fica amarelo com a janela aberta; a janela pode ser arrastada pelo título. Atalho F8 mostra/oculta o rodapé inteiro.'; b.textContent = 'ℹ️ Info'; ref.insertAdjacentElement('afterend', b); }
        aplicar();
      } catch (e) { console.warn('[Hud3D]', e); }
      return r;
    };
    const unmount = V.unmount; V.unmount = function () { fecharPainel(); return unmount.apply(this, arguments); };
    document.addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('#v3d-hud'); if (!b) return; e.stopPropagation(); abrirPainel(); }, true);
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'F8' || e.ctrlKey || e.altKey || e.metaKey) return; if (e.target && e.target.closest && e.target.closest('.info368-ed')) return; const Vv = window.View3D; if (!Vv || !Vv._container || !Vv._container.isConnected) return;
      e.preventDefault(); alternarTudo();
    }, true);
    return true;
  }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 200); setTimeout(() => clearInterval(t), 20000); }
  window.Hud3D = { ITENS, st, aplicar, abrirPainel, alternarTudo, visivel, definirItem };
})();
