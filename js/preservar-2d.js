/* ============================================================================================================================================
 * js/preservar-2d.js — [350ª rodada] O QUE ESTAVA ABERTO NO MAPA 2D VOLTA INTACTO DEPOIS DO "VER EM 3D", E A CÂMERA DO 2D AO RECARREGAR
 * (window.Preservar2D350)
 *
 * Pedidos literais: "Ao deixar a galeria aberta no mapa 2D e ir para o 'Ver em 3D', ela deve permanecer e intacta, ao se voltar para o mapa 2D.
 * Atualmente, a janela da galeria acaba sendo fechada." · "Ao deixar o mapa 2D e ir para o 'Ver em 3D', ao voltar para o mapa 2D a janela
 * 'Camadas' deve ficar intacta, ou seja, com o mesmo nível de rolagem em que foi deixada." · "Ao recarregar a página, a posição da câmera no
 * mapa 2D deve ser preservada, de acordo com as configurações para isso nas 'configurações 2D'. Se não há opção para isso, deve ficar guardado
 * no IndexedDB."
 *
 * Causa: ir ao 3D desmonta a tela do mapa (MapView.unmount → _unmountCurrentScreen): o "Acessar modelos / Galeria" é um painel DENTRO do
 * contêiner do mapa e ia embora com ele; a janela Camadas é refeita do zero ao voltar (rolagem no começo). A vista do 2D (centro, zoom, giro)
 * só valia enquanto a página estava aberta.
 *
 * O que faz:
 *   • ao sair do mapa, o painel "Acessar modelos" (lista ou galeria, com a busca, o modo e as imagens já renderizadas) é TIRADO da tela sem ser
 *     destruído, com a rolagem de cada parte anotada; ao voltar à Planta baixa ele é recolocado igualzinho;
 *   • a rolagem da lista da janela Camadas é anotada ao sair e devolvida ao voltar (também quando a janela é refeita depois);
 *   • a vista do mapa 2D (posição e zoom) é gravada enquanto se usa o mapa, nas chaves da opção que já existia (Configurações 2D › 🔭 Voltar ao
 *     mapa 2D › Ao recarregar a página) — antes só era gravada ao sair da Planta, e um F5 com ela aberta perdia a vista.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.Preservar2D350) return;
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  let guardado = null, rolCamadas = null;
  /* [380ª] "Um travamento ao trocar de mapa aconteceu. Estava na Galeria de objetos e fui trocar de mapa." — CAUSA MEDIDA: aqui se perguntava a rolagem de TODOS os elementos do
     painel (34.497 com a Galeria aberta). Os cartões da Galeria usam content-visibility: auto, e ler scrollTop dentro de um deles obriga o navegador a montar o cartão naquela
     hora: 19,5 s no navegador de teste e 87 s no PC dele, com a página parada. Enquanto isso, o prazo de 60 s das gravações vencia e o cão de guarda acusava o banco de dados.
     Agora só é perguntado a quem rolou de verdade: o evento "scroll" (na captura, porque ele não sobe) anota os elementos; quem nunca rolou está em 0. */
  const rolados = new Set();
  document.addEventListener('scroll', (ev) => { const el = ev.target; if (el && el.nodeType === 1 && el !== document.documentElement && el !== document.body) rolados.add(el); }, { capture: true, passive: true });
  function rolagens(raiz) { const L = []; if (!raiz) return L; rolados.forEach((el) => { if (!el.isConnected) { rolados.delete(el); return; } if (el !== raiz && !raiz.contains(el)) return; const t = el.scrollTop, l = el.scrollLeft; if (t > 0 || l > 0) L.push([el, t, l]); }); return L; }
  function devolver(L) { (L || []).forEach(([el, t, l]) => { try { el.scrollTop = t; el.scrollLeft = l; } catch (e) { /* ignora */ } }); }
  function antesDeSair(MV) {
    try {
      const ov = MV._acessarModelosOverlay;
      if (ov && ov.isConnected && ov.style.display !== 'none') { guardado = { el: ov, rol: rolagens(ov), mapa: MV._map && MV._map.id }; ov.remove(); MV._acessarModelosOverlay = null; }
      const ls = document.querySelector('#map-layers-list'); if (ls && ls.isConnected) rolCamadas = { top: ls.scrollTop, mapa: MV._map && MV._map.id, t: Date.now() };
      gravarVista(MV);
    } catch (e) { console.warn('[350ª] preservar 2D', e); }
  }
  function instalar() {
    const MV = window.MapView; if (!MV || typeof MV.unmount !== 'function') return false; if (MV._p350) return true; MV._p350 = true;
    const u0 = MV.unmount; MV.unmount = function () { antesDeSair(this); return u0.apply(this, arguments); };
    if (typeof MV._unmountCurrentScreen === 'function') { const s0 = MV._unmountCurrentScreen; MV._unmountCurrentScreen = function () { if (this._screen === 'planta') antesDeSair(this); return s0.apply(this, arguments); }; }
    return true;
  }
  /* de volta à Planta baixa: recoloca o painel e a rolagem */
  setInterval(() => {
    const MV = window.MapView; if (!MV || !MV._container || !MV._container.isConnected || MV._screen !== 'planta' || !MV._renderer) return;
    if (guardado && guardado.el) {
      if (guardado.mapa && MV._map && MV._map.id !== guardado.mapa) { try { window.Modelos3DView && Modelos3DView.unmount && Modelos3DView.unmount(); } catch (e) { /* ignora */ } guardado = null; }
      else if (!MV._acessarModelosOverlay) { const g = guardado; guardado = null; MV._container.appendChild(g.el); MV._acessarModelosOverlay = g.el; requestAnimationFrame(() => devolver(g.rol)); setTimeout(() => devolver(g.rol), 250); }
    }
    if (rolCamadas) { const ls = document.querySelector('#map-layers-list'); if (ls && ls.isConnected && ls.scrollHeight > ls.clientHeight) { if (!rolCamadas.mapa || !MV._map || MV._map.id === rolCamadas.mapa) ls.scrollTop = rolCamadas.top; if (Date.now() - rolCamadas.t > 1500 || Math.abs(ls.scrollTop - rolCamadas.top) < 2) rolCamadas = null; } }
  }, 120);

  /* ── vista do 2D ao recarregar ──
   * Já existia a opção (Configurações 2D › 🔭 Voltar ao mapa 2D › "Ao recarregar a página": de onde estava / personagem / origem, com
   * posição e zoom), mas a vista só era GRAVADA ao sair da Planta baixa — recarregar (F5) com a Planta aberta não passa por aí, e a vista
   * guardada era a de uma saída antiga. Agora ela é gravada enquanto se usa o mapa (quando muda e fica parada 1,5 s), nas mesmas chaves das
   * configurações (que ficam no banco do navegador, IndexedDB), seguindo a escolha de lá. */
  let ultVista = '';
  function gravarVista(MV) {
    if (!MV || !MV._renderer || !MV._renderer.view || MV._screen !== 'planta' || !window.MapConfig || !MapConfig.set) return;
    const c = cfg(), modo = c.mapa2DVoltarRecargaModo || 'anterior', pers = modo === 'personagem', orig = modo === 'origem';
    const pos = orig ? false : (pers ? c.mapa2DVoltarRecargaPersonagemPos !== false : c.mapa2DVoltarRecargaAnteriorPos !== false);
    const zoom = orig ? c.mapa2DVoltarRecargaOrigemZoom === true : (pers ? c.mapa2DVoltarRecargaPersonagemZoom !== false : c.mapa2DVoltarRecargaAnteriorZoom !== false);
    const v = MV._renderer.view, patch = {};
    if (pos) { patch.mapa2DPosRecarregaCx = +v.cx || 0; patch.mapa2DPosRecarregaCy = +v.cy || 0; }
    if (zoom && v.zoom > 0) patch.mapa2DZoomRecarrega = +v.zoom;
    const k = JSON.stringify(patch); if (!Object.keys(patch).length || k === ultVista) return; ultVista = k;
    try { Promise.resolve(MapConfig.set(patch)).catch(() => {}); } catch (e) { /* ignora */ }
  }
  let ultViu = '', tViu = 0;
  setInterval(() => { const MV = window.MapView; if (!MV || MV._screen !== 'planta' || !MV._renderer || !MV._renderer.view) return; const v = MV._renderer.view, k = [v.cx, v.cy, v.zoom].join('|'); if (k !== ultViu) { ultViu = k; tViu = Date.now(); return; } if (Date.now() - tViu > 1500) gravarVista(MV); }, 700);
  window.addEventListener('pagehide', () => gravarVista(window.MapView));
  let n = 0; const iv = setInterval(() => { if (instalar() || ++n > 200) clearInterval(iv); }, 200);
  window.Preservar2D350 = { _estado: () => ({ galeria: !!guardado, camadas: rolCamadas }) };
})();
