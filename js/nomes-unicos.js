/* js/nomes-unicos.js — [346ª rodada] NOMES ÚNICOS COMO NO BLENDER: sufixo .001 a partir do nome-base e conserto dos nomes repetidos de mapas
 * antigos (window.NomesUnicos346).
 *
 * Pedido (verbatim): "a 'Porta.001' (do térreo) é representada (está com o mesmo nome, pois o mapa foi feito antes de ser implementada a
 * verificação de nomes. Inclusive, pesquise como o Blender resolve isso e implemente no nosso projeto)."
 *
 * Como o Blender faz (pesquisa — assets/pesquisas/…-346): o nome é único por tipo de dado; ao criar, colar, duplicar, renomear ou trazer
 * (Append/Link) algo com um nome que já existe, o Blender tira o sufixo numérico do fim (".001") e procura o menor número livre a partir do
 * nome-base: "Porta.001" repetido vira "Porta.002" (não "Porta.001.001"). O que já existe nunca é renomeado — só o que chega.
 *
 * Causa: o app já garantia nome único ao criar e ao renomear (Mapping._nextObjectName / ensureUniqueName), mas (1) o renomear acrescentava
 * ".001" ao nome inteiro ("Porta.001" → "Porta.001.001") e (2) mapas feitos antes da verificação (como o IF-mapa: 34 portas "Porta.001")
 * continuavam com nomes repetidos — Objeto("Porta.001") nos scripts pega só a primeira.
 *
 * O que faz:
 *   • Mapping.ensureUniqueName passa a usar o nome-base (sem o ".NNN" do fim) e o menor número livre, como o Blender;
 *   • ao abrir um mapa com nomes repetidos, aparece um aviso (com ✕) com o botão "Renomear como no Blender": a 1ª peça de cada nome fica
 *     como está (a mais antiga); as outras recebem o próximo número livre do nome-base. A lista do que mudou fica no console (F12).
 *   • NomesUnicos346.repetidos(map) / .resolver(map) para scripts e para o painel de depuração.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const COLS = ['objects', 'walls', 'portas', 'janelas', 'textos', 'medidas2d', 'tracos2d'];
  const base = (n) => String(n || '').replace(/\.\d{3,}$/, '');
  function usados(map, exceto) { const s = new Set(); COLS.forEach((c) => (map[c] || []).forEach((e) => { if (e && e.nome && e !== exceto) s.add(e.nome); })); return s; }
  function livre(nomeBase, set) { let n = 1, nome; do { nome = nomeBase + '.' + String(n).padStart(3, '0'); n++; } while (set.has(nome)); return nome; }
  function repetidos(map) {
    const vistos = new Map(), rep = [];
    COLS.forEach((c) => (map && map[c] || []).forEach((e) => { if (!e || !e.nome) return; if (vistos.has(e.nome)) rep.push({ col: c, e }); else vistos.set(e.nome, e); }));
    return rep;
  }
  function resolver(map) {
    const rep = repetidos(map); if (!rep.length) return [];
    const set = usados(map), mud = [];
    rep.forEach(({ col, e }) => { const antes = e.nome, novo = livre(base(antes), set); set.add(novo); e.nome = novo; mud.push({ col, id: e.id, antes, depois: novo }); });
    return mud;
  }
  function instalarMapping() {
    const M = window.Mapping; if (!M || !M.ensureUniqueName || M._nu346) return !!(M && M._nu346); M._nu346 = true;
    M.ensureUniqueName = function (map, nomeDesejado, entityAtual) {
      const desejado = (nomeDesejado || '').trim(); if (!desejado) return desejado;
      if (entityAtual && entityAtual.nome === desejado) return desejado;
      const set = usados(map, entityAtual); if (!set.has(desejado)) return desejado;
      return livre(base(desejado), set);
    };
    return true;
  }
  /* [346ª — 2ª entrega] Pedido (verbatim): "Abri o mapa 'IF-mapa.json' com os nomes repetidos ('Porta.001'), porém continuou com os nomes
   * repetidos. Ao colocar um nome, deve aparecer um pequeno visto ou outro aviso ao lado do rótulo Nome em cima do campo para o nome (sem
   * modificar a estrutura dos elementos da janela ao aparecer esta mensagem)."
   * Causa: a 1ª entrega só PERGUNTAVA (aviso com botão, 30 s) — sem o clique, nada mudava. O Blender não pergunta: ao trazer algo com nome
   * repetido, ele renomeia na hora. Agora: ao abrir um mapa (2D ou Ver em 3D) com nomes repetidos, renomeia sozinho (opção
   * nomesAutoBlender346, padrão ligada) e mostra um aviso com "↶ Desfazer" e "Sempre perguntar". Desligada, volta o aviso com botão. */
  const avisados = new Set();
  const autoLigado = () => { const c = (window.MapConfig && MapConfig._cache) || {}; return c.nomesAutoBlender346 !== false; };
  async function salvarMapa(map) {
    const MV = window.MapView, V3 = window.View3D;
    try { if (MV && MV._map === map && MV._saveMap) { await MV._saveMap('🏷️ Nomes repetidos renomeados'); return; } } catch (e) { /* ignora */ }
    try { if (V3 && V3._map === map && V3._saveMap) { await V3._saveMap('🏷️ Nomes repetidos renomeados'); return; } } catch (e) { /* ignora */ }
    try { if (window.DB && DB.saveMap) await DB.saveMap(map); } catch (e) { /* ignora */ }
  }
  function toast(html, montar, ms) {
    document.querySelectorAll('.nu346').forEach((x) => x.remove());
    const host = document.getElementById('toast-host') || document.body;
    const el = document.createElement('div'); el.className = 'toast toast--warn toast--show nu346'; el.style.pointerEvents = 'auto';
    el.innerHTML = html + '<button type="button" class="toast-fechar" style="pointer-events:auto;margin-left:10px;padding:0 4px;border:0;background:transparent;color:inherit;font:inherit;cursor:pointer;opacity:.65" title="Fechar">✕</button>';
    el.querySelector('.toast-fechar').addEventListener('click', () => el.remove());
    montar(el); host.appendChild(el); setTimeout(() => { if (el.isConnected) el.remove(); }, ms || 30000); return el;
  }
  const exemplos = (mud) => mud.slice(0, 2).map((m) => m.antes + ' → ' + m.depois).join(', ');
  async function renomearAgora(map) {
    const mud = resolver(map); if (!mud.length) return mud;
    try { console.info('[346ª] nomes repetidos renomeados (sufixo .001, .002…):'); console.table(mud); } catch (e) { /* ignora */ }
    await salvarMapa(map);
    try { const V3 = window.View3D; if (V3 && V3._map === map && V3._rebuildScene) V3._rebuildScene(); } catch (e) { /* ignora */ }
    return mud;
  }
  function desfazer(map, mud) {
    const idx = {}; COLS.forEach((c) => (map[c] || []).forEach((e) => { if (e && e.id != null) idx[c + '|' + e.id] = e; }));
    mud.forEach((m) => { const e = idx[m.col + '|' + m.id]; if (e && e.nome === m.depois) e.nome = m.antes; });
    return salvarMapa(map);
  }
  function aviso(map, n) {
    const ex = repetidos(map).slice(0, 3).map((r) => r.e.nome).filter((v, i, a) => a.indexOf(v) === i).join(', ');
    toast('<span class="toast-txt"></span> <button type="button" class="btn sm" data-a="ok" style="margin-left:8px">Renomear os repetidos</button>', (el) => {
      el.querySelector('.toast-txt').textContent = '🏷️ Este mapa tem ' + n + ' peça(s) com nome repetido (ex.: ' + ex + '). Nos scripts, Objeto("nome") pega só a primeira.';
      el.querySelector('[data-a="ok"]').addEventListener('click', async () => {
        const mud = await renomearAgora(map); el.remove();
        try { Utils.toast('🏷️ ' + mud.length + ' nome(s) repetido(s) renomeado(s) (ex.: ' + exemplos(mud) + ').', { type: 'ok', duration: 6000 }); } catch (e) { /* ignora */ }
      });
    });
  }
  async function auto(map) {
    const mud = await renomearAgora(map); if (!mud.length) return;
    toast('<span class="toast-txt"></span> <button type="button" class="btn sm" data-a="desf" style="margin-left:8px" title="Volta os nomes repetidos como estavam">↶ Desfazer</button><button type="button" class="btn sm secondary" data-a="perg" style="margin-left:6px" title="Nos próximos mapas, só avisa e pergunta antes de renomear">Sempre perguntar</button>', (el) => {
      el.querySelector('.toast-txt').textContent = '🏷️ ' + mud.length + ' peça(s) tinham nome repetido e foram renomeadas (ex.: ' + exemplos(mud) + '). A lista está no console (F12).';
      el.querySelector('[data-a="desf"]').addEventListener('click', async () => { await desfazer(map, mud); el.remove(); try { Utils.toast('↶ Nomes repetidos restaurados.', { type: 'ok' }); } catch (e) { /* ignora */ } });
      el.querySelector('[data-a="perg"]').addEventListener('click', async () => { try { await MapConfig.set({ nomesAutoBlender346: false }); } catch (e) { /* ignora */ } el.querySelector('[data-a="perg"]').disabled = true; el.querySelector('[data-a="perg"]').textContent = '✓ Vai perguntar'; });
    }, 20000);
  }
  setInterval(() => {
    [window.MapView, window.View3D].forEach((M) => {
      const map = M && M._map; if (!map || !map.id || avisados.has(map.id)) return;
      if (M === window.MapView && !M._renderer) return;   /* mapa ainda abrindo */
      avisados.add(map.id);
      try { const n = repetidos(map).length; if (!n) return; if (autoLigado()) auto(map); else aviso(map, n); } catch (e) { /* ignora */ }
    });
  }, 1500);

  /* INDICADOR ✓ / ⚠ AO LADO DO RÓTULO "Nome": em toda janela de propriedades (2D e Ver em 3D) com um campo "Nome", enquanto digita:
   *   ✓ (verde)  — o nome está livre;   ⚠ (âmbar) — já existe: ao confirmar, fica «Porta.002»;   ✓ salvo — logo depois de confirmar.
   * O indicador é position:absolute na posição natural logo depois da palavra "Nome" — não ocupa espaço nem empurra nada na janela. */
  const COL_POR_TIPO = { porta: 'portas', janela: 'janelas', parede: 'walls', texto: 'textos', objeto: 'objects', object: 'objects' };
  function entidadeDo(campo) {
    const pn = campo.closest('[data-entity-id]'); if (!pn) return null;
    const id = pn.dataset.entityId, V3 = window.View3D, em3D = !!(V3 && V3._map && V3._container && V3._container.contains(pn)), map = (em3D && V3._map) || (window.MapView && MapView._map) || (V3 && V3._map);
    if (!map) return null;
    const pref = COL_POR_TIPO[pn.dataset.panelType]; const cols = pref ? [pref].concat(COLS.filter((c) => c !== pref)) : COLS;
    for (const c of cols) { const e = (map[c] || []).find((x) => x && String(x.id) === id); if (e) return { map, e }; }
    return null;
  }
  function marcar(campo, estado, texto, titulo) {
    const lab = campo.closest('.map-panel-field'); const sp = lab && lab.querySelector('span'); if (!sp) return;
    let ic = sp.querySelector('.nome-ind346');
    if (!ic) { ic = document.createElement('i'); ic.className = 'nome-ind346'; ic.setAttribute('aria-live', 'polite'); sp.appendChild(ic); }
    ic.dataset.estado = estado || ''; ic.textContent = texto || ''; ic.title = titulo || '';
  }
  function avaliar(campo, confirmou) {
    const r = entidadeDo(campo); if (!r) return;
    const v = campo.value.trim();
    if (!v) { marcar(campo, '', '', ''); return; }
    const outros = usados(r.map, r.e);
    if (confirmou) { marcar(campo, 'ok', '✓ salvo', 'Nome salvo'); clearTimeout(campo._nu346t); campo._nu346t = setTimeout(() => marcar(campo, '', '', ''), 2200); return; }
    if (!outros.has(v)) marcar(campo, 'ok', '✓', 'Nome livre — nenhuma outra peça do mapa se chama assim');
    else marcar(campo, 'aviso', '⚠ ficará ' + livre(base(v), outros), 'Já existe uma peça "' + v + '": ao confirmar, este nome vira "' + livre(base(v), outros) + '" (o nome-base com o menor número livre)');
  }
  const ehCampoNome = (t) => t && t.tagName === 'INPUT' && t.type === 'text' && (() => { const lab = t.closest('.map-panel-field'); const sp = lab && lab.querySelector('span'); return !!(sp && /^Nome\b/.test((sp.firstChild && sp.firstChild.nodeValue || sp.textContent).trim()) && !/aparelho/i.test(sp.textContent)); })();
  document.addEventListener('input', (e) => { if (ehCampoNome(e.target)) try { avaliar(e.target, false); } catch (er) { /* ignora */ } }, true);
  document.addEventListener('change', (e) => { if (ehCampoNome(e.target)) setTimeout(() => { try { avaliar(e.target, true); } catch (er) { /* ignora */ } }, 30); }, true);
  (function css() {
    if (document.getElementById('nu346-css')) return; const st = document.createElement('style'); st.id = 'nu346-css';
    st.textContent = '.map-panel-field>span:first-child{position:relative}.nome-ind346{position:absolute;margin-left:6px;font-style:normal;font-size:11px;font-weight:600;white-space:nowrap;pointer-events:auto;line-height:inherit}.nome-ind346[data-estado="ok"]{color:#3ecf6e}.nome-ind346[data-estado="aviso"]{color:#f0b429}';
    (document.head || document.documentElement).appendChild(st);
  })();
  window.NomesUnicos346 = { repetidos, resolver, base, livre, renomearAgora, desfazer, avaliar };
  let k = 0; const iv = setInterval(() => { if (instalarMapping() || ++k > 100) clearInterval(iv); }, 200);
})();
