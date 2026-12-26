/* js/duplo-clique-375.js — [375ª rodada, lote 4] DOIS CLIQUES NUM OBJETO DO 3D: JANELA DE INFORMAÇÕES OU FICHA DO OBJETO (window.DuploClique375).
 *
 * Pedido (verbatim): "Ao se dar dois cliques em qualquer objeto, aparece um botão circular com um 'i' no centro. Antes, abria-se uma janela com
 * informações sobre ele que ficavam flutuando. E era possível deixar várias desas janelas flutuando com as informações de outros objetos (uma
 * janela por objeto flutuando acima dele). Nas configurações 3D, deve ter uma seção que trata disso. Deve ser possível ter como opção essa janela
 * flutuante ou a janela individual que está atualmente com a 'Ficha do objeto'. Deve ser possível deixar um ativo para os dois cliques e o outro
 * abrir quando se está segurando uma tecla de controle (CTRL, por exemplo, podendo trocar) e der dois cliques."
 *
 * CAUSA: o botão ℹ️ sempre existiu entre os dois cliques e a janela, mas desde a 350ª (js/janelas-objeto.js) ele abre a "Ficha do objeto" no
 * lugar do cartão flutuante; o cartão só voltava desligando uma opção de outra seção.
 * O que faz: os dois cliques abrem direto a janela escolhida; com a tecla segurada, a outra. Padrão: cartão flutuante; Ctrl = Ficha do objeto.
 * O cartão não solta o mouse, então dá para abrir vários em seguida; dois cliques de novo no mesmo objeto fecham o dele. O botão ℹ️ continua como
 * uma das opções. Gravado em MapConfig.duploClique375. Seção: Configurações 3D › 🔔 Destaque de alteração / Ficha do objeto.
 * JavaScript global puro; funciona em file:///. */
(function () {
  'use strict';
  if (window.DuploClique375) return;
  const ACOES = [['info', 'Janela de informações flutuando sobre o objeto (uma por objeto)'], ['ficha', '🗂️ Ficha do objeto (janela de edição)'], ['botao', 'Botão ℹ️ sobre o objeto (clicar nele abre)'], ['nada', 'Nada']];
  const TECLAS = [['ctrl', 'Ctrl'], ['shift', 'Shift'], ['alt', 'Alt']];
  const C = () => (window.MapConfig && MapConfig._cache) || {};
  function cfg() { const c = C(); return Object.assign({ acao: c.fichaObjeto3DAtiva === false ? 'nada' : 'info', tecla: 'ctrl', acaoTecla: 'ficha' }, c.duploClique375 || {}); }
  function cartao(V, ent) {
    const m = V._v3dFichasFlutuantes; if (m && m.has(ent.id)) { V._v3dFecharFichaFlutuante(ent.id); return; }   /* segundo duplo clique no mesmo objeto: fecha */
    const f = V._abrirFichaObjeto3D; (f._cartao || f).call(V, ent);
  }
  /** chamado por View3D._dispatchMouseHit3D no duplo clique; devolve true quando já tratou */
  function agir(V, hit) {
    const c = cfg(), t = (V && V._dblMods375) || {}, ent = hit && hit.ref; if (!ent) return false;
    const acao = t[c.tecla] ? c.acaoTecla : c.acao;
    if (acao === 'botao') return false; if (acao === 'nada') return true;
    if (acao === 'ficha') { const o = ((V._map && V._map.objects) || []).find((x) => x.id === ent.id); if (o && window.JanelasObjeto346) { try { if (document.exitPointerLock) document.exitPointerLock(); } catch (e) { /* ignora */ } JanelasObjeto346.abrirFicha(V._map, o, true); return true; } }
    cartao(V, ent); return true;   /* paredes, portas e janelas não têm Ficha do objeto: abre o cartão */
  }
  function secao() {
    const anc = document.getElementById('mc-ficha-objeto-3d'); if (!anc || document.getElementById('mc-duplo375')) return;
    const lb = anc.closest('label'), tit = lb.previousElementSibling, c = cfg(), op = (L, v) => L.map(([a, t]) => '<option value="' + a + '"' + (a === v ? ' selected' : '') + '>' + t + '</option>').join('');
    const d = document.createElement('div'); d.id = 'mc-duplo375';
    d.innerHTML = '<div style="font-size:12px;font-weight:700;color:var(--text-dim);margin:12px 0 4px;padding-top:8px;border-top:1px solid var(--border)">🖱️ Dois cliques num objeto (Modo Navegação)</div>'
      + '<label class="field"><span class="lbl">Dois cliques abrem</span><select data-d375="acao">' + op(ACOES, c.acao) + '</select></label>'
      + '<label class="field" style="margin-top:6px"><span class="lbl">Dois cliques segurando a tecla</span><select data-d375="tecla">' + op(TECLAS, c.tecla) + '</select></label>'
      + '<label class="field" style="margin-top:6px"><span class="lbl">…abrem</span><select data-d375="acaoTecla">' + op(ACOES, c.acaoTecla) + '</select></label>'
      + '<div class="d" style="font-size:12px;opacity:.8;margin-top:4px">Várias janelas de informações podem ficar abertas ao mesmo tempo, cada uma com a sua cor e número. Dois cliques de novo no mesmo objeto fecham a dele. Tamanho e lugar da janela: opções logo abaixo.</div>';
    (tit && tit.tagName === 'DIV' ? tit : lb).before(d);
    const bot = [lb].concat([...document.querySelectorAll('input[name="mc-ficha-botao-modo"]')].map((i) => i.closest('label')));
    const dim = () => { const k = cfg(), on = k.acao === 'botao' || k.acaoTecla === 'botao'; bot.forEach((l) => { l.classList.toggle('mc-desabilitado', !on); l.querySelectorAll('input').forEach((i) => { i.disabled = !on; }); }); };
    d.addEventListener('change', async (e) => { const k = e.target.dataset.d375; if (!k) return; const n = Object.assign(cfg(), { [k]: e.target.value }); await MapConfig.set({ duploClique375: n, fichaObjeto3DAtiva: true }); anc.checked = true; dim(); });
    dim();
  }
  setInterval(() => { try { secao(); } catch (e) { /* ignora */ } }, 500);
  window.DuploClique375 = { cfg, agir, cartao, ACOES };
})();
