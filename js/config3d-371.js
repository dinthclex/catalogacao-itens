/* js/config3d-371.js — [371ª rodada] CONFIGURAÇÕES 3D › 🎯 CAMPOS ADAPTATIVOS: botão para ligar/desligar TODOS os campos e o
 * "⛔ Nada muda sozinho" acima do "FPS alvo" (window.Config3D371).
 *
 * Pedido (verbatim): "Nas 'configurações 3D', na seção '🎯 Campos adaptativos', coloque um botão de controle para ativar/desativar todos os
 * campos adaptativos. Reposicione a subseção '⛔ Nada muda sozinho (padrão do app: LIGADO)' para acima do campo 'FPS alvo'."
 *
 * O que faz:
 *  • Botão logo abaixo do título da seção: "✅ Ativar todos os campos adaptativos" quando falta algum ligado, "⏻ Desativar todos…" quando
 *    estão todos ligados (mostra quantos estão ligados). Ele marca/desmarca as caixas da lista de prioridade (js/adaptativo-prioridades.js),
 *    pelo mesmo caminho do clique na caixa — a lista, as chaves do MapConfig e as caixas antigas ficam sincronizadas.
 *    Ao ATIVAR todos com o "⛔ Nada muda sozinho" ligado, o ⛔ é desligado junto (senão os campos ficariam marcados sem agir) e um aviso diz isso.
 *  • O bloco "⛔ Nada muda sozinho" (criado por js/ver3d-363.js no fim da seção) passa para logo acima do "FPS alvo". CAUSA de ele ficar no fim:
 *    o 363 o inseria depois do primeiro ".d" encontrado DENTRO da seção — que, desde a lista da 346ª, é uma descrição lá no fundo da lista.
 *  • CSS do "Outro valor…" do Pixel ratio (js/mapconfig.js) — o campo numérico só aparece com essa opção.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'ok', duration: 3500 }); } catch (e) { /* ignora */ } };

  function css() {
    if (document.getElementById('cfg371-css')) return;
    const st = document.createElement('style'); st.id = 'cfg371-css';
    st.textContent = '#mc-pr371-outro.hidden{display:none!important}'
      + '.cfg371-todos{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:4px 0 8px}.cfg371-todos .cfg371-n{font-size:12px;opacity:.8}';
    (document.head || document.documentElement).appendChild(st);
  }
  const caixas = (box) => [...box.querySelectorAll('.ad346-lista li input[type="checkbox"]')];

  function atualizar(box) {
    const w = box.querySelector('.cfg371-todos'); if (!w) return; const cb = caixas(box); if (!cb.length) return;
    const on = cb.filter((x) => x.checked).length, todos = on === cb.length, b = w.querySelector('button'), n = w.querySelector('.cfg371-n');
    const t = todos ? '⏻ Desativar todos os campos adaptativos' : '✅ Ativar todos os campos adaptativos';
    if (b.textContent !== t) { b.textContent = t; b.title = todos ? 'Desmarca todos os campos da lista: nada é ajustado sozinho para segurar o FPS alvo.' : 'Marca todos os campos da lista (e desliga o ⛔ Nada muda sozinho, se estiver ligado), para o controlador poder usar todos.'; }
    const tn = on + ' de ' + cb.length + ' ligados'; if (n.textContent !== tn) n.textContent = tn;
  }

  async function alternar(box) {
    const cb = caixas(box); if (!cb.length) return; const novo = !cb.every((x) => x.checked);
    /* [375ª D] tudo numa gravação só: com o ⛔ ligado, um campo marcado antes de ele ser desligado seria desmarcado de novo (os dois não convivem mais) */
    let aviso = ''; const p = {}; ((window.AdaptativoPrioridades346 || {}).CAMPOS || []).forEach((f) => { p[f.k] = novo; });
    if (novo && cfg().adaptTudoDesligado363 !== false) { p.adaptTudoDesligado363 = false; aviso = ' O ⛔ Nada muda sozinho foi desligado para eles poderem agir.'; }
    p.adaptGuardados375 = []; await MapConfig.set(p); if (window.Config3D375) Config3D375.pintar();
    toast(novo ? '🎯 Todos os campos adaptativos ligados.' + aviso : '🎯 Todos os campos adaptativos desligados.', 'info');
    setTimeout(() => atualizar(box), 50);
  }

  function montar() {
    const box = document.getElementById('mc-campos-adaptativos'); if (!box || !box.isConnected) return;
    css();
    /* ⛔ acima do FPS alvo */
    const nada = box.querySelector('#mc-nada363'), fps = box.querySelector('#mc-res-adaptativa-fps-wrap');
    if (nada && fps && fps.parentNode === box && nada.nextElementSibling !== fps) box.insertBefore(nada, fps);
    /* botão de todos (depois do título) */
    if (!box.querySelector('.cfg371-todos') && caixas(box).length) {
      const w = document.createElement('div'); w.className = 'cfg371-todos';
      w.innerHTML = '<button type="button" class="btn secondary sm"></button><span class="cfg371-n"></span>';
      w.querySelector('button').addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); alternar(box); });
      const h = box.querySelector(':scope > .mc-subtitulo') || box.firstElementChild; box.insertBefore(w, h ? h.nextSibling : box.firstChild);
      box.addEventListener('change', () => setTimeout(() => atualizar(box), 0));
    }
    atualizar(box);
  }
  setInterval(() => { try { montar(); } catch (e) { /* ignora */ } }, 400);
  window.Config3D371 = { montar, alternar };
})();
