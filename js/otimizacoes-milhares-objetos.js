/* =====================================================================================================================
 * js/otimizacoes-milhares-objetos.js — [340ª rodada, 11/11/2026] AJUSTES PARA MAPAS COM MILHARES DE OBJETOS — window.OtimMilhares340
 *
 * Pedido: "Implemente novas otimização no 2D e no 3D para maior fluidez e desempenho. Para que mesmo tendo milhares de objetos,
 * configurações de ajuste puderem tornar mais fluido e melhorar o desempenho no 2D e no 3D." e "Busque por gargalos no app ('planta
 * baixa' e 'Ver em 3D'), enviei-te um mapa para testar."
 *
 * Este arquivo só traz a seção "⚡ Mapas com milhares de objetos" das Configurações (2D e 3D na mesma caixa) e o resumo dos ajustes. O
 * trabalho em si fica onde cada coisa acontece:
 *   • 3D — ritmo da lógica secundária (js/painel-quadro.js › Q.ritmo340): os ganchos por quadro que não mexem na câmera rodam 1 vez a
 *     cada N quadros, escalonados e com o tempo acumulado. 'auto' decide pelo custo medido (só em mapas com 1500 objetos ou mais).
 *   • 3D — intervalo da mira (js/engine3d.js › _updateHoverHighlight): 'auto' = 33 ms em cenas com 1500 malhas clicáveis ou mais.
 *   • 2D — tamanho mínimo do desenho completo (js/mapview.js): abaixo de N px na tela o objeto vira um ponto da sua cor, a partir de
 *     M objetos no mapa (antes fixos em 6 px e 2000 objetos).
 *   • Mapa — "🔥 Assar o que falta" (js/assador.js › assarTudo): junta paredes, portas, janelas e objetos parados ainda soltos.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const setCfg = (patch) => { try { return window.MapConfig && MapConfig.set ? MapConfig.set(patch) : null; } catch (e) { return null; } };
  const toast = (t, tipo, ms) => { try { if (window.UI && UI.toast) UI.toast(t, tipo || 'ok', ms || 3500); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const RITMOS = [['auto', 'Automático (pelo custo do quadro)'], ['1', 'Todo quadro (sem escalonar)'], ['2', 'A cada 2 quadros'], ['3', 'A cada 3 quadros'], ['4', 'A cada 4 quadros']];
  const MIRAS = [['auto', 'Automático (33 ms em cenas grandes)'], ['0', 'Todo quadro'], ['33', '33 ms (30 por segundo)'], ['66', '66 ms (15 por segundo)'], ['100', '100 ms (10 por segundo)']];
  const sel = (id, lista, atual) => '<select id="' + id + '" style="min-width:210px">' + lista.map(([v, r]) => '<option value="' + v + '"' + (String(atual) === v ? ' selected' : '') + '>' + esc(r) + '</option>').join('') + '</select>';

  /** estado atual dos ajustes (para testes e para o resumo) */
  function estado() {
    const c = cfg(), Q = window.PainelQuadro || null;
    return {
      ritmo: c.ritmoLogica340 == null || c.ritmoLogica340 === '' ? 'auto' : String(c.ritmoLogica340), ritmoAgora: (Q && Q.ritmoN340) || 1,
      mira: c.miraIntervaloMs340 == null || c.miraIntervaloMs340 === '' ? 'auto' : String(c.miraIntervaloMs340),
      lodPx: Math.max(1, Math.min(60, +c.lod2DPx340 || 6)), lodMin: Number.isFinite(+c.lod2DMinObjetos340) && c.lod2DMinObjetos340 != null && c.lod2DMinObjetos340 !== '' ? Math.max(0, +c.lod2DMinObjetos340) : 2000, temQ: !!Q,
    };
  }
  function mapaAberto() { const V = window.View3D, M = window.MapView; return (V && V._running && V._map) || (M && M._map) || (V && V._map) || null; }
  /** peças paradas ainda fora do 🔥 Assar no mapa aberto */
  function foraDoAssar(m) {
    const A = window.Assador; if (!m) return { paredes: 0, portas: 0, janelas: 0, objetos: 0, total: 0 };
    const fora = (lista, kind) => (lista || []).filter((e) => e && !e.assado && (!A || !A.assavel || A.assavel(e, kind))).length;
    const r = { paredes: fora(m.walls, 'wall'), portas: fora(m.portas, 'porta'), janelas: fora(m.janelas, 'janela'), objetos: fora(m.objects, 'object') }; r.total = r.paredes + r.portas + r.janelas + r.objetos; return r;
  }
  function assarOQueFalta() {
    const m = mapaAberto(), A = window.Assador; if (!m || !A || !A.assarTudo) { toast('Abra um mapa para assar.', 'aviso'); return null; }
    const r = A.assarTudo(m);
    toast('🔥 Assado: ' + r.n + ' peça(s) em ' + r.grupos + ' grupo(s)' + (r.ignorados ? ' · ' + r.ignorados + ' ficaram de fora (mexem, acendem ou têm script)' : '') + '. Para desfazer: painel 🔥 Assar › desassar.', 'ok', 6000);
    return r;
  }

  function secaoConfig() {
    const ref = document.getElementById('mc-sec-modovis337'); if (!ref || document.getElementById('mc-sec-milhares340')) return;
    const e = estado(), m = mapaAberto(), f = foraDoAssar(m), box = document.createElement('div'); box.className = 'mapconfig-section'; box.id = 'mc-sec-milhares340';
    box.innerHTML = '<h4>⚡ Mapas com milhares de objetos</h4>'
      + '<div style="font-size:12px;opacity:.85;line-height:1.45;margin-bottom:6px">Ajustes que trocam um pouco de detalhe ou de frequência por fluidez. Os padrões já se adaptam ao tamanho do mapa; mude só se quiser forçar.</div>'
      + '<h5 class="mc-subtitulo">🧊 Ver em 3D</h5>'
      /* [341ª] "O 'assar' deve ser automático, uma opção nas configurações deve haver para isso (tornar automático ou não). Todas as opções desse tipo (assar, fundir) devem estar marcadas por padrão." */
      + '<label class="radio-opt" title="Paredes, batentes das portas, janelas sem script e objetos parados são juntados por material (um grupo por camada). A folha das portas, o que anda, acende ou tem script fica de fora. Uma peça desassada à mão não é assada de novo sozinha. [350ª] Diferença para o 🧩 Fundir (2D, vários objetos selecionados): Fundir junta só os objetos escolhidos num objeto único (clicar seleciona a fusão); Assar junta por material muitas peças de uma vez e cada uma continua clicável e editável."><input type="checkbox" id="mc-assarauto341"' + (cfg().assarAuto341 !== false ? ' checked' : '') + '><span><span class="t">🔥 Assar automaticamente</span><br><span class="d">Padrão: ligado. O Ver em 3D assa sozinho o que pode ser assado (e as peças novas, a cada 2 s).</span></span></label>'
      + '<label class="radio-opt" title="[350ª] Cada setor de renderização vira malhas assadas próprias (e a grade de 40 m dentro dele): o corte por campo de visão fica do tamanho do setor e mexer numa peça só refaz o assado do setor dela. Sem setores no mapa, fica a grade de 40 m. Diferença para o 🧩 Fundir: Fundir junta só os objetos que você escolheu, num objeto único; Assar junta por material muitas peças de uma vez e cada uma continua clicável."><input type="checkbox" id="mc-assarsetor350"' + ((window.MapConfig && MapConfig._cache && MapConfig._cache.assarPorSetor350 === false) ? '' : ' checked') + '><span><span class="t">🧊 Assar por setor</span><br><span class="d">Uma malha assada por setor de renderização (padrão: ligado).</span></span></label>'
      + '<label class="radio-opt" title="Com a distância de renderização grande, portas, janelas e objetos grandes a mais de &quot;Raio dos chunks ativos&quot; (32 m) são desenhados por uma malha fundida por célula (HLOD) em vez de peça por peça — continuam aparecendo, só que juntos. Os objetos pequenos continuam até a distância de renderização."><input type="checkbox" id="mc-hloddist341"' + (cfg().hlodDentroDistancia341 !== false ? ' checked' : '') + '><span><span class="t">🧩 Fundir o que está longe (HLOD) também dentro da distância</span><br><span class="d">Padrão: ligado. Nada some: o que está além do raio dos chunks ativos é desenhado fundido.</span></span></label>'
      + '<label class="field" title="Sons, portas, relógios, veículos, luzes e mais de cem pequenos sistemas rodam por quadro. Escalonados, cada um roda 1 vez a cada N quadros (num quadro diferente do vizinho) e recebe o tempo acumulado, então as animações continuam no tempo certo. O que mexe na câmera roda sempre; dirigindo um veículo, tudo roda a cada quadro."><span class="lbl">Ritmo da lógica secundária</span>' + sel('mc-ritmo340', RITMOS, e.ritmo) + '</label>'
      + '<label class="field" title="De quanto em quanto tempo o app procura o que está sob a mira com a câmera em movimento. Com a câmera parada já era a cada 250 ms."><span class="lbl">Mira (objeto sob a cruz)</span>' + sel('mc-mira340', MIRAS, e.mira) + '</label>'
      + '<h5 class="mc-subtitulo" style="margin-top:10px">🗺️ Planta baixa (2D)</h5>'
      + '<label class="field" title="Objeto menor do que isto na tela é desenhado como um ponto da sua cor (todos os pontos de uma cor de uma vez). Selecionado, sob o mouse e em destaque continuam com o desenho completo. Padrão: 6 px."><span class="lbl">Desenho completo só acima de (px na tela)</span><input type="number" id="mc-lodpx340" min="1" max="60" step="1" style="width:70px" value="' + e.lodPx + '"></label>'
      + '<label class="field" title="A simplificação acima só vale em mapas com mais objetos do que isto. Padrão: 2000. Use 0 para valer sempre."><span class="lbl">…em mapas com mais de (objetos)</span><input type="number" id="mc-lodmin340" min="0" max="1000000" step="100" style="width:90px" value="' + e.lodMin + '"></label>'
      + '<h5 class="mc-subtitulo" style="margin-top:10px">🔥 Este mapa</h5>'
      + '<div id="mc-assar340-txt" style="font-size:12px;line-height:1.45">' + textoAssar(f, m) + '</div>'
      + '<div style="margin-top:6px"><button type="button" class="btn secondary sm" id="mc-assar340"' + (f.total ? '' : ' disabled') + '>🔥 Assar o que falta</button></div>';
    ref.parentNode.insertBefore(box, ref.nextSibling);
    box.querySelector('#mc-assarsetor350').addEventListener('change', (ev) => { setCfg({ assarPorSetor350: !!ev.target.checked }); try { if (window.Assador && Assador.refazerTudo) Assador.refazerTudo(); } catch (e2) { /* ignora */ } });
    box.querySelector('#mc-assarauto341').addEventListener('change', (ev) => { const on = !!ev.target.checked; setCfg({ assarAuto341: on }); try { if (on && window.AssarAuto341) AssarAuto341._reiniciar(); } catch (e2) { /* ignora */ } });
    box.querySelector('#mc-hloddist341').addEventListener('change', (ev) => { const on = !!ev.target.checked; const r = setCfg({ hlodDentroDistancia341: on }); const ap = () => { try { const V = window.View3D; if (V && V._engine && V._engine._config) { V._engine._config.hlodDentroDistancia341 = on; V._engine._corteBlocos = null; } } catch (e2) { /* ignora */ } }; ap(); if (r && r.then) r.then(ap); });
    box.querySelector('#mc-ritmo340').addEventListener('change', (ev) => setCfg({ ritmoLogica340: ev.target.value === 'auto' ? 'auto' : +ev.target.value }));
    box.querySelector('#mc-mira340').addEventListener('change', (ev) => { const v = ev.target.value === 'auto' ? 'auto' : +ev.target.value; const r = setCfg({ miraIntervaloMs340: v }); const ap = () => { try { const V = window.View3D; if (V && V._engine && V._engine._config) V._engine._config.miraIntervaloMs340 = v; } catch (e2) { /* ignora */ } }; ap(); if (r && r.then) r.then(ap); });
    box.querySelector('#mc-lodpx340').addEventListener('change', (ev) => { const n = Math.round(+ev.target.value); if (n >= 1) { const r = setCfg({ lod2DPx340: Math.min(60, n) }); redesenhar2D(r); } });
    box.querySelector('#mc-lodmin340').addEventListener('change', (ev) => { const n = Math.round(+ev.target.value); if (n >= 0) { const r = setCfg({ lod2DMinObjetos340: n }); redesenhar2D(r); } });
    box.querySelector('#mc-assar340').addEventListener('click', () => { assarOQueFalta(); setTimeout(() => { const t = document.getElementById('mc-assar340-txt'), mm = mapaAberto(), ff = foraDoAssar(mm); if (t) t.innerHTML = textoAssar(ff, mm); const b = document.getElementById('mc-assar340'); if (b) b.disabled = !ff.total; }, 300); });
  }
  function textoAssar(f, m) {
    if (!m) return 'Abra um mapa para ver quantas peças paradas estão soltas.';
    if (!f.total) return 'Tudo o que é parado neste mapa já está no 🔥 Assar.';
    return 'Fora do 🔥 Assar: <b>' + f.paredes + '</b> parede(s), <b>' + f.portas + '</b> porta(s), <b>' + f.janelas + '</b> janela(s) e <b>' + f.objetos + '</b> objeto(s) parado(s). Cada peça solta é pelo menos uma chamada de desenho por quadro no 3D; assadas, viram poucas malhas por material e por célula de 40 m. Continuam editáveis e dá para desassar no painel 🔥 Assar.';
  }
  function redesenhar2D(r) { const f = () => { try { const M = window.MapView; if (M) M._redrawDirty = true; } catch (e) { /* ignora */ } }; f(); if (r && r.then) r.then(f); }

  setInterval(() => { try { secaoConfig(); } catch (e) { /* ignora */ } }, 700);
  window.OtimMilhares340 = { estado, foraDoAssar, assarOQueFalta, secaoConfig, RITMOS, MIRAS };
})();
