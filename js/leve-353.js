/* =====================================================================================================================
 * js/leve-353.js — [353ª rodada] MODO LEVE do Ver em 3D para mapas grandes (window.Leve353)
 *
 * Pedidos (literais):
 *   • "Sobre o mapa 'IF-mapa-cenario-352.json', trava muito. Deve haver algum jeito para reduzir a distância de renderização para uns 10m e
 *     ajustar outras configurações. [...] mesmo tendo os 20000 objetos desse mapa, só deve estar no loop de renderização os objetos
 *     necessários para aquele ponto de visão e setores carregados."
 *   • "Há dois grandes problemas: o de objetos muito detalhados e o de milhares de objetos no cenário."
 *   • "Acho que esses scripts estão sendo um gargalo, deve haver algum jeito de desativar todos, só o desenho 3D e a interação com o cenário
 *     ativos."
 *   • "A implementação deve ser tamanha que deve tornar como no 'Modo simples' por exemplo. Compare os dois. Apenas a interação com os
 *     objetos deve ser preservada. Tudo por meio de opções nas 'configurações 3D'." / "Deve ser aplicado o que tornar mais eficiente e fluido."
 *
 * Causas medidas (perfil de CPU do cenário de 20 mil objetos; ver assets/pesquisas, nota 171):
 *   1. o assar automático procurava cada peça no mapa inteiro (20 mil × 20 mil comparações, 10,6 s) — js/assador.js;
 *   2. cada uma das 7,8 mil cadeiras era montada do zero (extrusões, tubos, junção: ~11 s) — protótipos em js/objetos/ObjetosDetalhados.js;
 *   3. a entrada fazia, para cada objeto, um some() no mapa procurando lattices — js/objetos/od-elementos-cena.js;
 *   4. scripts (portas, janelas) rodando no setor inteiro (960 no screenshot) — Scripts do cenário (js/desempenho-setores.js);
 *   5. distância de 80 m: a fila de montagem tinha 10 mil objetos e o desenho, milhares de peças detalhadas.
 *
 * O que faz (Configurações 3D › "⚡ Modo leve (mapas grandes)"): como nos jogos (raio de carga da World Partition da Unreal, prefab +
 * GPU instancing da Unity, "significance"/tick por distância), uma opção liga TUDO de uma vez e guarda o que era para voltar:
 *   • distância de renderização e plano de corte (padrão 10 m e 12 m) e folga da montagem em segundo plano de 2 m (só o que está a ~12 m é
 *     montado; o que fica longe é desmontado);
 *   • corte por setores/chunks; sombras desligadas; sem texturas; pixel ratio 0,75 — como o Modo simples;
 *   • TODOS os móveis e objetos (não as estruturas) como caixas/blocos fora do anel de 6 m ([353ª] era 3 m: a sala em volta já aparece com os objetos de verdade) (o nível de detalhe do 351ª valendo para todos os
 *     tipos); dentro do anel o objeto de verdade, para a interação (E, clique, painel, gavetas, portas, PCs) continuar igual;
 *   • materiais simples (Lambert em vez do PBR: muito mais barato por pixel sem placa de vídeo); scripts do cenário só a até 10 m (ou desligados); geometria compartilhada entre objetos iguais (protótipos);
 *   • "Ligar sozinho em mapas com mais de N objetos" (padrão 6 000) — com aviso e "↩️ Voltar ao que era".
 *   • 🎥 Medir: gira a câmera 360° em 8 s e mostra fps (mediana e pior 10 %), chamadas de desenho e triângulos — para comparar no próprio PC.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.Leve353) return;
  const MC = () => window.MapConfig, DB = () => window.DB;
  const PADRAO = { auto: true, limiar: 6000, distancia: 10, folga: 2, scripts: 'perto', raioScripts: 10, caixas: true, anel: 6, sombras: false, texturas: false, materiais: true, pixel: 0.75, prototipos: true };
  const cfgL = () => { const c = Object.assign({}, PADRAO, ((MC() && MC()._cache) || {}).leve353 || {}); if (+c.anel === 3 && !c.anelEscolhido) c.anel = 6; return c; };   /* [353ª] o padrão antigo (3 m) gravado passa a 6 m; escolhido à mão, fica */
  const CHAVES = ['renderDistance', 'cameraZFar', 'objetoRenderModo', 'sombras3D', 'semTexturas3D', 'pixelRatio350', 'montagemFolga353', 'descarregarLonge', 'cargaPorDistancia', 'scriptsModo353', 'scriptsRaio353', 'prototipos353', 'logicaChunksAtivos', 'raioLogica', 'otimHibrida350', 'materiaisSimples353'];
  function valores(c) {
    c = Object.assign({}, PADRAO, c || {});
    const oh0 = Object.assign({}, ((MC() && MC()._cache) || {}).otimHibrida350 || {});
    const oh = Object.assign(oh0, { ativo: true, todosTipos353: !!c.caixas, nivelPadrao353: 1, promoverM351: Math.max(1, +c.anel || 3), promoverSimplesM352: Math.max(1.5, (+c.anel || 3) + 1.5), promoteOnInteract: true });
    return {
      renderDistance: c.distancia, cameraZFar: c.distancia + 2, objetoRenderModo: 'chunk', sombras3D: c.sombras ? 'ligadas' : 'desligadas', semTexturas3D: !c.texturas,
      pixelRatio350: c.pixel, montagemFolga353: c.folga, descarregarLonge: true, cargaPorDistancia: true, scriptsModo353: c.scripts, scriptsRaio353: c.raioScripts,
      prototipos353: c.prototipos !== false, materiaisSimples353: c.materiais !== false, logicaChunksAtivos: true, raioLogica: Math.max(5, c.distancia), otimHibrida350: oh,
    };
  }
  async function aplicar(opc) {
    const m = MC(); if (!m) return null; const cur = await m.get(); const c = cfgL();
    const backup = c.ativo && c.backup ? c.backup : {}; if (!(c.ativo && c.backup)) CHAVES.forEach((k) => { backup[k] = cur[k] === undefined ? null : JSON.parse(JSON.stringify(cur[k])); });
    const v = valores(c), idA = mapaId(), recA = (c.recusados || []).filter((x) => !(opc && opc.manual && x === idA));
    await m.set(Object.assign({}, v, { leve353: Object.assign({}, c, { recusados: recA, ativo: true, backup, aplicadoEm: new Date().toISOString(), porMapa: opc && opc.mapa ? opc.mapa : (c.porMapa || null) }) }));
    return v;
  }
  /* [353ª] "se ficar indo para o Modo leve e, depois, o usuário tira, voltaria novamente sozinho?" — não: desligar (aqui ou no aviso)
     guarda o mapa aberto na lista dos recusados, e o automático não liga de novo nele; ligar à mão tira o mapa da lista. O aviso também
     tem "Não ligar sozinho de novo" (desliga o automático em todos os mapas). */
  const mapaId = () => { const V = window.View3D, M = window.MapView; const mm = (V && V._map) || (M && M._map); return mm && mm.id; };
  async function desfazer(opc) {
    const m = MC(); if (!m) return; const c = cfgL(); const b = c.backup || {}; const patch = {};
    CHAVES.forEach((k) => { if (k in b) patch[k] = b[k] === null ? undefined : b[k]; });
    const id = (opc && opc.mapa) || mapaId(); const rec = (c.recusados || []).slice(); if (id && rec.indexOf(id) < 0 && !(opc && opc.semRecusar)) rec.push(id);
    await m.set(Object.assign(patch, { leve353: Object.assign({}, c, { ativo: false, backup: null, recusados: rec.slice(-50) }) }));
  }
  /** [354ª] "deve ter um botão para desligar [...] Ao clicar em Desligar, deixa com as alterações que já aplicou. O '↩️ Voltar ao que era' é que
   *  faz voltar ao que estava antes." — Desligar: o Modo leve sai (não reaplica nada ao mudar as opções e não religa sozinho neste mapa), mas as
   *  opções que ele pôs (distância, corte, sombras…) ficam como estão. A caixa "Ligar sozinho…" NÃO é desmarcada: ela vale para os outros
   *  mapas grandes; este mapa entra na lista dos recusados (como no "Voltar ao que era"). */
  async function desligar(opc) {
    const m = MC(); if (!m) return; const c = cfgL(); const id = (opc && opc.mapa) || mapaId(); const rec = (c.recusados || []).slice(); if (id && rec.indexOf(id) < 0) rec.push(id);
    await m.set({ leve353: Object.assign({}, c, { ativo: false, backup: null, recusados: rec.slice(-50) }) });
  }
  /* ── liga sozinho em mapas grandes (antes da cena ser montada: o View3D._rebuildScene espera) ── */
  /** [378ª] mapa que abre com as configurações 3D dele (js/config-projeto-378.js): o Modo leve não liga por cima. Ao abrir a torre do projeto (8.847
   *  objetos) ele ligava sozinho, punha 10 m de distância e gravava esses valores no lugar dos do projeto. */
  const doProjeto = (m) => { const P = window.ConfigProjeto378, c = P && P.de && m ? P.de(m) : null; return !!(c && c.ativo !== false); };
  async function talvezAuto(mapa) {
    const c = cfgL(); if (!mapa || !c.auto || c.ativo || doProjeto(mapa)) return false; const n = (mapa.objects || []).length; if (n < (+c.limiar || 6000)) return false;
    const rec = c.recusados || []; if (rec.indexOf(mapa.id) >= 0) return false;
    await aplicar({ mapa: mapa.id });
    setTimeout(() => aviso(mapa, n), 400); return true;
  }
  /* [375ª B] "Não é uma notificação, porém uma janela que aparece do 'Modo leve', transforme em notificação [...] (com dois botões [...]). O botão 'não
     ligar novamente', ao ser clicado, não deve fechar essa notificação, pois tem o outro botão que pode ser pressionado" — antes era uma janelinha
     própria no <body>, que o sininho não via. Agora é uma notificação comum (entra na lista, com os dois botões funcionando também de lá). */
  function aviso(mapa, n) {
    const A = window.App369, c = cfgL(); if (!A || !A.toastBotoes) { setTimeout(() => { if (window.App369 && App369.toastBotoes) aviso(mapa, n); }, 1500); return; }
    let desligou = false, voltou = false;
    A.toastBotoes('⚡ Modo leve ligado: mapa com ' + n.toLocaleString('pt-BR') + ' objetos (distância ' + c.distancia + ' m, móveis em caixas fora de ' + c.anel + ' m, scripts só perto). Configurações 3D › Modo leve.', [
      ['↩️ Voltar ao que era', async (b, en) => { if (voltou) return; voltou = true; const f = en && en.el && en.el.querySelector('.toast-fechar'); if (f) f.click(); await desfazer({ mapa: mapa.id }); refazer3D(); try { Utils.toast('↩️ As opções de antes voltaram.', { type: 'ok' }); } catch (e) { /* ignora */ } }, 'Volta às opções de antes e não liga mais sozinho neste mapa'],
      ['🚫 Não ligar sozinho de novo', async (b) => { if (desligou) return; desligou = true; if (b) { b.textContent = '✔ Não liga mais sozinho'; b.style.opacity = '.6'; b.title = 'Para religar: Configurações 3D › Modo leve › Ligar sozinho'; } await MC().set({ leve353: Object.assign({}, cfgL(), { auto: false }) }); }, 'Mantém agora, mas não liga mais sozinho em nenhum mapa (dá para religar em Configurações 3D › Modo leve)'],
    ], 15000);
  }
  function refazer3D() { try { const V = window.View3D; if (V && V._engine && V._map && typeof V._rebuildScene === 'function') V._rebuildScene(); } catch (e) { /* ignora */ } }
  function gancho() {
    const V = window.View3D; if (!V || V._leve353 || typeof V._rebuildScene !== 'function') return !!(V && V._leve353);
    V._leve353 = true; const r0 = V._rebuildScene;
    V._rebuildScene = function () {
      const self = this, args = arguments, m = this._map;
      if (doProjeto(m)) return r0.apply(this, args);
      const c = cfgL();
      /* [353ª] Modo leve já ligado com valores de uma versão anterior (anel de 3 m): reaplica antes de montar */
      const oh0 = ((MC() && MC()._cache) || {}).otimHibrida350 || {};
      if (c.ativo && Math.abs((+oh0.promoverM351 || 0) - Math.max(1, +c.anel || 6)) > 0.01) return aplicar().then(() => { try { if (self._engine && self._engine.setConfig && MC()) self._engine.setConfig(Object.assign({}, MC()._cache)); } catch (e) { /* ignora */ } return self._engine && self._map === m ? r0.apply(self, args) : undefined; });
      /* [378ª] com a célula única (desenho por software), o mapa grande inteiro — com texturas e a distância cheia — é mais rápido que o Modo leve: não liga sozinho */
      if (!c.ativo && window.CelulaUnica378 && this._engine && CelulaUnica378.prevista(this._engine)) return r0.apply(this, args);
      if (!m || !c.auto || c.ativo || (m.objects || []).length < (+c.limiar || 6000) || (c.recusados || []).indexOf(m.id) >= 0) return r0.apply(this, args);
      return talvezAuto(m).then(() => { if (!self._engine || self._map !== m) return undefined;   /* saiu do 3D (ou trocou de mapa) enquanto ligava */ try { if (self._engine.setConfig && MC()) self._engine.setConfig(Object.assign({}, MC()._cache)); } catch (e) { /* ignora */ } return r0.apply(self, args); });
    };
    return true;
  }
  let n0 = 0; const iv = setInterval(() => { if (gancho() || ++n0 > 200) clearInterval(iv); }, 250);

  /* ── 🎥 medição: giro de 360° em 8 s ── */
  async function medir(dur) {
    const V = window.View3D, E = V && V._engine, c = V && V._camera; if (!E || !E._ready || !c) return null;
    dur = dur || 8000; const yaw0 = c.yaw, T = []; let calls = 0, tri = 0, n = 0;
    await new Promise((ok) => { let ult = performance.now(); const t0 = ult; const f = (t) => { T.push(t - ult); ult = t; c.yaw = yaw0 + (t - t0) / dur * Math.PI * 2; try { const i = E.renderer.info.render; calls += i.calls; tri += i.triangles; n++; } catch (e) { /* ignora */ } if (t - t0 < dur) requestAnimationFrame(f); else ok(); }; requestAnimationFrame(f); });
    c.yaw = yaw0; T.shift(); T.sort((a, b) => a - b); const med = T[T.length >> 1] || 1000, p90 = T[Math.floor(T.length * 0.9)] || med;
    return { fps: Math.round(1000 / med * 10) / 10, fpsPior: Math.round(1000 / p90 * 10) / 10, quadros: T.length, chamadas: Math.round(calls / Math.max(1, n)), triangulos: Math.round(tri / Math.max(1, n)), objetosNaCena: E._group ? E._group.children.length : 0 };
  }

  /* ── Configurações 3D: seção própria ── */
  function injetar() {
    const ref = document.getElementById('mc-hw352') || document.getElementById('mc-lod351') || document.getElementById('mc-precarga290'); if (!ref || document.getElementById('mc-leve353')) return;
    const c = cfgL(), cc = (MC() && MC()._cache) || {};
    const d = document.createElement('details'); d.id = 'mc-leve353'; d.open = true; d.style.cssText = 'margin-top:10px;padding:6px 8px;border:1px solid rgba(245,158,11,.55);border-radius:8px';
    const sel = (k, v, ops) => '<select data-l353="' + k + '">' + ops.map(([a, t]) => '<option value="' + a + '"' + (String(v) === String(a) ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>';
    const num = (k, v, a, b, st, tit) => '<input type="number" data-l353="' + k + '" value="' + v + '" min="' + a + '" max="' + b + '" step="' + st + '" style="width:70px" title="' + (tit || '') + '">';
    const chk = (k, v, t, tit) => '<label title="' + (tit || '') + '"><input type="checkbox" data-l353="' + k + '"' + (v ? ' checked' : '') + '> ' + t + '</label>';
    d.innerHTML = '<summary title="Para mapas grandes: o 3D completo com a leveza do Modo simples — só o que está perto é montado e desenhado; móveis viram caixas fora do anel; a interação com os objetos continua."><b>⚡ Modo leve (mapas grandes)</b> <span data-l353-est style="font-size:12px;opacity:.85">' + (c.ativo ? '— ligado' : '— desligado') + '</span></summary>'
      + '<div style="display:flex;flex-direction:column;gap:6px;margin-top:6px;font-size:13px">'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn sm" data-l353a="ligar">⚡ Ligar o Modo leve</button><button type="button" class="btn sm secondary" data-l353a="parar"' + (c.ativo ? '' : ' disabled') + ' title="Desliga o Modo leve e mantém as opções como estão agora (distância, corte, sombras…)">⏹ Desligar</button><button type="button" class="btn sm secondary" data-l353a="desligar"' + (c.ativo ? '' : ' disabled') + ' title="Desliga e volta às opções de antes de ligar">↩️ Voltar ao que era</button><button type="button" class="btn sm secondary" data-l353a="medir" title="Gira a câmera 360° em 8 s (com o Ver em 3D aberto) e mostra o fps, as chamadas de desenho e os triângulos">🎥 Medir agora</button></div>'
      + chk('auto', c.auto, 'Ligar sozinho em mapas com mais de ' + num('limiar', c.limiar, 500, 200000, 500) + ' objetos', 'Ao entrar no Ver em 3D de um mapa grande, liga antes de montar a cena (com aviso e "Voltar ao que era")')
      + '<label title="Distância de renderização e plano de corte (+2 m): o que está além não é montado nem desenhado">Distância de renderização (m) ' + num('distancia', c.distancia, 4, 200, 1) + '</label>'
      + '<label title="Quanto além da distância a montagem em segundo plano já deixa pronto (menos = menos objetos na memória)">Folga da montagem (m) ' + num('folga', c.folga, 0, 30, 0.5) + '</label>'
      + chk('caixas', c.caixas, 'Móveis e objetos como caixas fora de ' + num('anel', c.anel, 1, 20, 0.5) + ' m (dentro: o objeto de verdade, para interagir)', 'O nível de detalhe vale para todos os tipos (estruturas — pisos, paredes, vigas, escadas — ficam como são)')
      + '<label title="Scripts das portas, janelas, PCs… (Start/Update). O desenho, o clique, a mira e o E continuam em qualquer opção.">Scripts do cenário ' + sel('scripts', c.scripts, [['perto', 'só perto da câmera'], ['setor', 'do setor carregado (como antes)'], ['desligados', 'desligados']]) + ' raio (m) ' + num('raioScripts', c.raioScripts, 2, 200, 1) + '</label>'
      + chk('prototipos', c.prototipos, 'Geometria compartilhada entre objetos iguais (protótipos)', 'Objetos com o mesmo modelo, medidas e cor montam a geometria uma vez')
      + chk('materiais', c.materiais, 'Materiais simples (Lambert em vez de PBR)', 'Bem mais barato por pixel em placa integrada ou sem placa de vídeo; cor, transparência e brilho próprio continuam') + chk('sombras', c.sombras, 'Sombras') + chk('texturas', c.texturas, 'Texturas dos objetos')
      + '<label title="Pixel ratio: quantos pixels o 3D desenha para cada pixel da tela. Menor que 1 (0,5 ou 0,75) desenha menos pixels e dá MAIS fps, com a imagem menos nítida (esticada). 1 = um pixel desenhado por pixel da tela (nítido). Automático segue a densidade da tela (até 2× em notebook com zoom ou celular) e a Resolução de renderização.">Pixel ratio ' + sel('pixel', c.pixel, [['1', '1 (nítido)'], ['0.75', '0,75'], ['0.5', '0,5'], ['0.25', '0,25'], ['0.1', '0,1 (mais fps)']]) + '</label>'
      + '<div data-l353-res style="font-size:12px;opacity:.9;line-height:1.4">' + (c.ultimaMedida ? fmt(c.ultimaMedida) : 'Medição: ainda não feita.') + '</div>'
      + '<div style="font-size:11px;opacity:.75">Scripts agora: ' + ({ perto: 'só perto', setor: 'do setor', desligados: 'desligados' }[cc.scriptsModo353 || 'setor']) + '. Com o Modo leve ligado, mudar uma opção aplica na hora.</div>'
      + '</div>';
    ref.parentNode.insertBefore(d, ref);
    const res = d.querySelector('[data-l353-res]');
    d.addEventListener('change', async (e) => {
      const k = e.target.dataset.l353; if (!k) return; const t = e.target; let v = t.type === 'checkbox' ? t.checked : t.value;
      if (t.type === 'number' || k === 'pixel') v = parseFloat(String(v).replace(',', '.'));
      const n = Object.assign({}, cfgL(), { [k]: v }, k === 'anel' ? { anelEscolhido: true } : {}); await MC().set({ leve353: n });
      /* [354ª] "Ao desmarcar esta opção ('Ligar sozinho…'), o 'Far' diminuiu no 'Ver em 3D', porém no campo Far permaneceu [...] '150m'. Os valores
         dos campos nas 'configurações 3D' devem sempre corresponder à realidade" — "Ligar sozinho" e o limiar não reaplicam o Modo leve; as outras
         opções reaplicam (com ele ligado) e, em todo caso, os campos das Configurações 3D são atualizados com o que ficou valendo. */
      if (n.ativo && k !== 'auto' && k !== 'limiar') { await aplicar(); refazer3D(); sincronizarCampos(d); }
      d._est366 = null; estado(d);
    });
    d.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-l353a]'); if (!b) return; e.preventDefault();
      if (b.dataset.l353a === 'ligar') { await aplicar({ manual: true }); refazer3D(); d.querySelector('[data-l353-est]').textContent = '— ligado'; d.querySelectorAll('[data-l353a="desligar"],[data-l353a="parar"]').forEach((x) => { x.disabled = false; }); res.textContent = 'Modo leve ligado.'; }
      else if (b.dataset.l353a === 'desligar') { await desfazer(); refazer3D(); d.querySelector('[data-l353-est]').textContent = '— desligado'; d.querySelectorAll('[data-l353a="desligar"],[data-l353a="parar"]').forEach((x) => { x.disabled = true; }); res.textContent = 'Voltou às opções de antes (e não liga mais sozinho neste mapa).'; }
      else if (b.dataset.l353a === 'parar') { await desligar(); d.querySelector('[data-l353-est]').textContent = '— desligado'; d.querySelectorAll('[data-l353a="desligar"],[data-l353a="parar"]').forEach((x) => { x.disabled = true; }); res.textContent = 'Modo leve desligado — as opções ficaram como estavam (use as Configurações 3D para mudar). Não liga mais sozinho neste mapa.'; }
      else { res.textContent = 'Medindo (8 s, a câmera gira 360°)…'; const r = await medir(8000); if (!r) { res.textContent = 'Abra o Ver em 3D para medir.'; return; } res.textContent = fmt(r); try { await MC().set({ leve353: Object.assign({}, cfgL(), { ultimaMedida: Object.assign({ em: new Date().toISOString(), leve: !!cfgL().ativo }, r) }) }); } catch (er) { /* ignora */ } }
    });
    ['pointerdown', 'keydown'].forEach((t) => d.addEventListener(t, (e) => e.stopPropagation()));
    d.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-l353a]')) setTimeout(() => { sincronizarCampos(d); d._est366 = null; estado(d); }, 350); });
  }
  /** [354ª] os campos das Configurações 3D (distância, corte far/near, sombras, texturas, resolução…) mostram o que está valendo */
  function sincronizarCampos(d) { try { const m = MC(), modal = d && (d.closest('.mapconfig-modal') || d.closest('.modal-backdrop') || d.closest('.modal-sheet') || document); if (m && m._presetSincronizarUI && m._cache) m._presetSincronizarUI(modal, m._cache); } catch (e) { /* ignora */ } }
  function fmt(r) { return '🎥 ' + r.fps + ' fps (pior 10 %: ' + r.fpsPior + ') · ' + r.chamadas + ' chamadas de desenho · ' + Number(r.triangulos).toLocaleString('pt-BR') + ' triângulos · ' + r.objetosNaCena + ' nós na cena' + (r.leve != null ? (r.leve ? ' · Modo leve' : ' · sem o Modo leve') : ''); }
  /* [366ª] "certifique-se que fica em um dos dois estados: desligado ou ligado. E os botões acompanham a indicação do estado. Fiz um teste,
     mesmo estando Desligado, ativei um campo (no teste, 'Texturas dos objetos') e outras configurações acabaram acontecendo
     involuntariamente." — CAUSA: a seção era montada uma vez e o "— ligado/— desligado" e os botões só mudavam pelos próprios cliques; como
     as Configurações 3D só se escondem ao fechar (365ª), quando o Modo leve ligava SOZINHO (mapa grande) a seção continuava dizendo
     "desligado" — e mexer num campo reaplicava o Modo leve inteiro (distância, corte, sombras, pixel ratio…). Agora o estado é relido o
     tempo todo: ligado = "⚡ Ligado" aceso e só "Desligar"/"Voltar ao que era" disponíveis; desligado = só "Ligar" disponível, e mudar um
     campo apenas guarda a escolha para a próxima vez que ligar (nada é aplicado). */
  function estado(d) {
    if (!d || !d.isConnected) return; const on = !!cfgL().ativo; if (d._est366 === on) return; d._est366 = on;
    const est = d.querySelector('[data-l353-est]'); if (est) { est.textContent = on ? '— ligado' : '— desligado'; est.style.color = on ? '#f59e0b' : ''; est.style.fontWeight = on ? '700' : ''; }
    const lg = d.querySelector('[data-l353a="ligar"]'); if (lg) { lg.disabled = on; lg.textContent = on ? '⚡ Ligado' : '⚡ Ligar o Modo leve'; lg.classList.toggle('active', on); lg.title = on ? 'O Modo leve está ligado (use Desligar ou Voltar ao que era)' : 'Liga o Modo leve com as opções abaixo'; }
    d.querySelectorAll('[data-l353a="desligar"],[data-l353a="parar"]').forEach((x) => { x.disabled = !on; });
    let nota = d.querySelector('[data-l366-nota]'); if (!nota) { nota = document.createElement('div'); nota.dataset.l366Nota = '1'; nota.style.cssText = 'font-size:11.5px;opacity:.85'; const res = d.querySelector('[data-l353-res]'); if (res) res.before(nota); }
    nota.textContent = on ? 'Ligado: mudar uma opção abaixo aplica na hora.' : 'Desligado: as opções abaixo só ficam guardadas para quando ligar (nada muda agora).';
  }
  setInterval(() => { try { injetar(); estado(document.getElementById('mc-leve353')); } catch (e) { /* ignora */ } }, 400);
  try { const m0 = window.MapConfig; if (m0 && m0.onChange) m0.onChange(() => { try { const d = document.getElementById('mc-leve353'); if (d) { d._est366 = null; estado(d); } } catch (e) { /* ignora */ } }); } catch (e) { /* ignora */ }
  window.Leve353 = { PADRAO, cfg: cfgL, valores, aplicar, desfazer, desligar, talvezAuto, medir, CHAVES, sincronizarCampos };
})();
