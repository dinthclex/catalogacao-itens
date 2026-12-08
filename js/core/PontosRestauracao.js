/* =====================================================================================================================
 * js/core/PontosRestauracao.js — [236ª rodada] PONTOS DE RESTAURAÇÃO DOS MAPAS + TRAVA CONTRA GRAVAÇÃO DESTRUTIVA (window.PontosRestauracao).
 *
 * Pedido: "Ao ficar com várias coisas abertas no PC e carregar um modelo mais pesado como o teatro, acabou danificando um mapa que estava
 * ativo no navegador, ou os controles já não funcionavam mais. Tive de recarregar por um arquivo .json de um backup que eu havia feito.
 * Pesquise sobre este tipo de situação e faça com que este tipo de coisa não aconteça."
 *
 * O que a pesquisa aponta (MDN "Storage quotas and eviction criteria", web.dev "Persistent storage", Chromium "OOM / Aw, Snap",
 * WebGL "Handling context lost" do Khronos):
 *   • sob pressão de memória o navegador pode matar a aba (OOM) ou descartar o contexto WebGL (a GPU fica sem memória) — a tela 3D congela
 *     e os controles "morrem", mas o JavaScript continua; código que estava no meio de uma alteração pode deixar o estado da RAM incoerente;
 *   • o IndexedDB é atômico por transação (o app grava cada mapa numa transação só), então o disco não fica "pela metade"; o perigo é
 *     GRAVAR um estado da RAM que já estava estragado — por isso: pontos de restauração FORA da base principal e uma trava que segura a
 *     gravação automática quando o mapa encolhe de repente.
 * Como funciona:
 *   1. Banco separado ('catalogo-restauracao'): até 8 pontos por mapa (JSON comprimido com gzip quando o navegador oferece
 *      CompressionStream). Pontos tirados: ao abrir o mapa na sessão, ao entrar no "Ver em 3D" (carregar modelos pesados), e depois de
 *      gravações bem-sucedidas no máximo a cada 10 min. Só entra ponto de mapa que passa na verificação (listas existem, JSON válido).
 *   2. Trava: se uma gravação automática for levar o mapa a perder mais de 40 % dos objetos/paredes (e ≥ 30 peças) de uma vez, sem uma
 *      exclusão recente feita pela pessoa (Histórico), a gravação desse mapa é PAUSADA e aparece um aviso com "Gravar mesmo assim" e
 *      "Restaurar o último ponto". Nada some do disco sem confirmação.
 *   3. Memória: com `performance.memory` (Chrome/Edge), acima de 85 % do limite do heap a gravação pendente é feita na hora (antes de
 *      um possível OOM) e aparece um aviso; o 3D pode baixar a qualidade (resolução) para aliviar.
 *   4. Configurações › Backup (e o Monitor do IndexedDB) listam os pontos com "Restaurar" — restaurar também cria um ponto do estado atual.
 * JavaScript global; sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const NOME_DB = 'catalogo-restauracao', STORE = 'pontos', MAX_POR_MAPA = 8, INTERVALO_MS = 10 * 60 * 1000;
  let _db = null;
  const ultimo = new Map();   /* mapId → { t, n } do último ponto tirado */
  const pausados = new Map(); /* mapId → { motivo, antes, depois } */
  function abrir() {
    if (_db) return Promise.resolve(_db);
    return new Promise((ok, erro) => {
      let r; try { r = indexedDB.open(NOME_DB, 1); } catch (e) { erro(e); return; }
      r.onupgradeneeded = () => { const db = r.result; if (!db.objectStoreNames.contains(STORE)) { const s = db.createObjectStore(STORE, { keyPath: 'id' }); s.createIndex('mapId', 'mapId'); } };
      r.onsuccess = () => { _db = r.result; _db.onversionchange = () => { try { _db.close(); } catch (e) { /* ignora */ } _db = null; }; _db.onclose = () => { _db = null; }; ok(_db); };
      r.onerror = () => erro(r.error);
    });
  }
  const req = (q) => new Promise((ok, erro) => { q.onsuccess = () => ok(q.result); q.onerror = () => erro(q.error); });
  async function comprimir(txt) {
    if (typeof CompressionStream === 'undefined') return { json: txt };
    try { const s = new Blob([txt]).stream().pipeThrough(new CompressionStream('gzip')); return { gz: await new Response(s).arrayBuffer() }; } catch (e) { return { json: txt }; }
  }
  async function descomprimir(rec) {
    if (rec.json != null) return rec.json;
    const s = new Blob([rec.gz]).stream().pipeThrough(new DecompressionStream('gzip')); return await new Response(s).text();
  }
  const contar = (m) => ((m && m.objects) || []).length + ((m && m.walls) || []).length;
  function valido(m) {
    if (!m || typeof m !== 'object' || !m.id) return false;
    for (const k of ['objects', 'walls']) if (m[k] != null && !Array.isArray(m[k])) return false;
    return true;
  }
  /** Tira um ponto do mapa (objeto em RAM). motivo: texto curto. Devolve o registro (sem os dados) ou null. */
  async function tirar(mapa, motivo, opc) {
    opc = opc || {};
    if (!valido(mapa)) return null;
    const u = ultimo.get(mapa.id), n = contar(mapa);
    if (!opc.forcar && u && Date.now() - u.t < 20000 && u.n === n) return null;   /* acabou de tirar um igual */
    if (!opc.forcar && u && n > 8000 && Date.now() - u.t < 120000) return null;   /* [353ª] mapa grande (o JSON de 13 MB do cenário do IF custava ~0,5 s): no máximo um ponto automático a cada 2 min */
    if (!opc.forcar && !opc.agora) await new Promise((ok) => (window.requestIdleCallback || ((f) => setTimeout(f, 200)))(ok, { timeout: 5000 }));   /* [336ª] o JSON de um mapa grande espera a página ficar ociosa */
    let txt; try { txt = JSON.stringify(mapa); } catch (e) { return null; }
    const dados = await comprimir(txt), t = Date.now();
    const rec = Object.assign({ id: mapa.id + ':' + t, mapId: mapa.id, t, nome: mapa.nome || mapa.id, motivo: motivo || 'automático', n, bytes: txt.length }, dados);
    try {
      const db = await abrir(), tx = db.transaction(STORE, 'readwrite'), st = tx.objectStore(STORE);
      st.put(rec);
      /* [336ª] gargalo com mapas grandes: lia os 8 pontos INTEIROS (cada um um mapa comprimido) só para apagar os mais velhos — agora lê só
         as chaves ("<mapa>:<hora>") e apaga pelas chaves */
      const chaves = await req(st.index('mapId').getAllKeys(IDBKeyRange.only(mapa.id)));
      chaves.map((k) => ({ k, t: +String(k).split(':').pop() || 0 })).sort((a, b) => b.t - a.t).slice(MAX_POR_MAPA).forEach((r) => st.delete(r.k));
      await new Promise((ok, erro) => { tx.oncomplete = ok; tx.onerror = () => erro(tx.error); tx.onabort = () => erro(tx.error); });
      ultimo.set(mapa.id, { t, n });
      return { id: rec.id, mapId: rec.mapId, t, motivo: rec.motivo, n };
    } catch (e) { console.warn('[PontosRestauracao] não consegui tirar o ponto:', e); return null; }
  }
  async function listar(mapId) {
    try { const db = await abrir(), st = db.transaction(STORE, 'readonly').objectStore(STORE); const l = await req(mapId ? st.index('mapId').getAll(IDBKeyRange.only(mapId)) : st.getAll()); return l.map((r) => ({ id: r.id, mapId: r.mapId, t: r.t, nome: r.nome, motivo: r.motivo, n: r.n, bytes: r.bytes })).sort((a, b) => b.t - a.t); }
    catch (e) { return []; }
  }
  async function ler(id) { const db = await abrir(), r = await req(db.transaction(STORE, 'readonly').objectStore(STORE).get(id)); if (!r) return null; return JSON.parse(await descomprimir(r)); }
  /** Restaura um ponto: tira um ponto do estado atual, grava o mapa do ponto e recarrega as telas abertas. */
  async function restaurar(id) {
    const m = await ler(id); if (!m || !valido(m)) throw new Error('ponto de restauração ilegível');
    try { const atual = window.DB && (await DB.getMap(m.id)); if (atual) await tirar(atual, 'antes de restaurar', { forcar: true }); } catch (e) { /* ignora */ }
    pausados.delete(m.id); fecharAviso(m.id);
    await DB.saveMap(m, { immediate: true });
    try { if (window.MapView && MapView._reloadMapIfShowing) await MapView._reloadMapIfShowing(m.id); } catch (e) { /* ignora */ }
    try { if (window.View3D && View3D._map && View3D._map.id === m.id && View3D._container) { View3D._map = await DB.getMap(m.id); View3D._rebuildScene && View3D._rebuildScene(); } } catch (e) { /* ignora */ }
    return m;
  }

  /* ── trava contra gravação destrutiva (envolve o ciclo de gravação do PersistenceStateManager) ── */
  function exclusaoRecente() {
    const H = window.History; if (!H || !H._undo || !H._undo.length) return false;
    const u = H._undo[H._undo.length - 1]; return !!(u && /exclu|apagar|remov|delet|recortar|limpar|dissolver|desfazer/i.test(u.label || '')) && (Date.now() - (u._tempoHist || Date.now()) < 120000);
  }
  function instalarTrava() {
    const PSM = window.PSM; if (!PSM || PSM._travaPsm) return !!PSM; PSM._travaPsm = true;
    if (window.History && typeof History.push === 'function' && !History._tempoHist) {   /* [304ª] window.History pode ser o History do navegador antes do js/history.js (TypeError visto nos testes) */ const p0 = History.push.bind(History); History.push = (cmd) => { if (cmd) cmd._tempoHist = Date.now(); return p0(cmd); }; History._tempoHist = true; }
    const c0 = PSM._ciclo.bind(PSM), base = new Map(), livres = new Set();   /* mapId → contagem da última gravação aceita */
    /* gravação imediata (importar backup, restaurar, texto do mapa) é decisão explícita da pessoa: passa sem a trava */
    const si0 = PSM.salvarImediato.bind(PSM); PSM.salvarImediato = function (rec, opc) { if (rec && rec.id) { livres.add(rec.id); pausados.delete(rec.id); fecharAviso(rec.id); } return si0(rec, opc); };
    PSM._ciclo = async function (id, opc) {
      const m = this.activeState.get(id);
      if (m && livres.delete(id)) { const r = await c0(id, opc); base.set(id, contar(m)); return r; }
      if (m) {
        const n = contar(m), b = base.get(id);
        if (pausados.has(id) && !pausados.get(id).liberado) throw new Error('gravação pausada pela trava de segurança (mapa encolheu de repente)');
        if (b != null && b >= 30 && n < b * 0.6 && !exclusaoRecente() && !(pausados.get(id) || {}).liberado) {
          pausados.set(id, { antes: b, depois: n, t: Date.now() }); mostrarAviso(id, m.nome || id, b, n);
          throw new Error('gravação pausada pela trava de segurança');
        }
        if (!valido(m)) throw new Error('mapa com estrutura inválida — gravação recusada');
      }
      const r = await c0(id, opc);
      if (m) { base.set(id, contar(m)); const lib = pausados.get(id); if (lib && lib.liberado) pausados.delete(id); const u = ultimo.get(id); if (!u || Date.now() - u.t > INTERVALO_MS) tirar(m, 'gravação periódica').catch(() => {}); }
      return r;
    };
    /* base inicial = mapa como foi lido do disco */
    try { (PSM.activeState || new Map()).forEach((m, id) => base.set(id, contar(m))); } catch (e) { /* ignora */ }
    PSM.on && PSM.on((ev, d) => { if (ev === 'alterado' && d && d.id && !base.has(d.id)) { const m = PSM.activeState.get(d.id); if (m) base.set(d.id, contar(m)); } });
    return true;
  }
  function fecharAviso(id) { const el = document.getElementById('restauroPonto-aviso-' + id); if (el) el.remove(); }
  function mostrarAviso(id, nome, antes, depois) {
    if (document.getElementById('restauroPonto-aviso-' + id)) return;
    const d = document.createElement('div'); d.id = 'restauroPonto-aviso-' + id; d.className = 'restauroPonto-aviso';
    const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    d.innerHTML = '<b>🛡️ Gravação pausada para proteger o mapa "' + esc(nome) + '"</b><div>O mapa passaria de ' + antes + ' para ' + depois + ' peças de uma vez, sem uma exclusão sua. Isso costuma acontecer quando o navegador fica sem memória no meio de uma operação. O que está no disco continua intacto.</div>'
      + '<div class="restauroPonto-acoes"><button type="button" data-a="restaurar">↩ Restaurar o último ponto</button><button type="button" data-a="gravar">💾 Gravar mesmo assim</button><button type="button" data-a="fechar">Decidir depois</button></div>';
    document.body.appendChild(d);
    d.addEventListener('click', async (e) => {
      const a = e.target.closest('[data-a]'); if (!a) return;
      if (a.dataset.a === 'fechar') { d.remove(); return; }
      if (a.dataset.a === 'gravar') { const p = pausados.get(id); if (p) p.liberado = true; d.remove(); try { await window.PSM.salvarAgora('liberado pela pessoa'); window.Utils && Utils.toast('💾 Mapa gravado.', { type: 'ok' }); } catch (er) { /* ignora */ } return; }
      if (a.dataset.a === 'restaurar') { const l = await listar(id); if (!l.length) { window.Utils && Utils.toast('Nenhum ponto de restauração deste mapa.', { type: 'warn' }); return; } try { await restaurar(l[0].id); window.Utils && Utils.toast('↩ Mapa restaurado do ponto de ' + new Date(l[0].t).toLocaleString('pt-BR') + '.', { type: 'ok', duration: 4000 }); } catch (er) { window.Utils && Utils.toast('Falha ao restaurar: ' + er.message, { type: 'danger' }); } }
    });
  }

  /* ── memória: grava o pendente antes de um possível OOM ── */
  function vigiarMemoria() {
    const pm = performance && performance.memory; if (!pm || vigiarMemoria._t) return; let avisado = 0;
    vigiarMemoria._t = setInterval(() => {
      const u = pm.usedJSHeapSize / pm.jsHeapSizeLimit; PR.memoria = u;
      if (u > 0.85 && Date.now() - avisado > 60000) {
        avisado = Date.now();
        try { window.PSM && PSM.salvarAgora('memória alta'); } catch (e) { /* ignora */ }
        try { window.Utils && Utils.toast('⚠️ Memória do navegador quase cheia (' + Math.round(u * 100) + ' %). O mapa foi gravado agora; feche abas ou reduza a qualidade do 3D.', { type: 'warn', duration: 6000 }); } catch (e) { /* ignora */ }
      }
    }, 5000);
  }
  /* ── contexto WebGL perdido (GPU sem memória): avisa, grava o mapa e remonta a cena quando o navegador devolve o contexto ── */
  function ligarContexto(V) {
    const cv = V && V._engine && V._engine.renderer && V._engine.renderer.domElement; if (!cv || cv._pr) return; cv._pr = true;
    cv.addEventListener('webglcontextlost', (e) => {
      e.preventDefault(); PR.contextoPerdido = true;
      try { window.PSM && PSM.salvarAgora('contexto WebGL perdido'); } catch (er) { /* ignora */ }
      try { window.Utils && Utils.toast('⚠️ A placa de vídeo descartou o 3D (memória da GPU cheia). O mapa foi gravado; o 3D volta sozinho quando o navegador liberar.', { type: 'warn', duration: 7000 }); } catch (er) { /* ignora */ }
    }, false);
    cv.addEventListener('webglcontextrestored', () => { PR.contextoPerdido = false; try { const W = window.View3D; if (W && W._container && W._rebuildScene) W._rebuildScene(); window.Utils && Utils.toast('✅ 3D restaurado.', { type: 'ok' }); } catch (er) { /* ignora */ } }, false);
  }
  /* ── ganchos: ponto ao abrir o mapa e ao entrar no 3D ── */
  function instalarGanchos() {
    const V = window.View3D;
    if (V && !V._pr) { V._pr = true; const m0 = V.mount; V.mount = async function () { const r = await m0.apply(this, arguments); try { if (this._map) tirar(this._map, 'ao abrir o Ver em 3D').catch(() => {}); } catch (e) { /* ignora */ } try { ligarContexto(this); } catch (e) { /* ignora */ } return r; }; }
    const M = window.MapView;
    if (M && !M._pr && typeof M._reloadMapIfShowing === 'function') {
      M._pr = true; const chk = () => { try { const m = M._map; if (m && !ultimo.has(m.id)) tirar(m, 'ao abrir o mapa').catch(() => {}); } catch (e) { /* ignora */ } };
      setInterval(chk, 15000); setTimeout(chk, 4000);
    }
    return !!(V && M);
  }
  const PR = { tirar, listar, ler, restaurar, valido, pausados, instalarTrava, memoria: null, MAX_POR_MAPA, INTERVALO_MS };
  window.PontosRestauracao = PR;
  function iniciar() { instalarTrava(); instalarGanchos(); vigiarMemoria(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar); else iniciar();
  setTimeout(iniciar, 3000);
})();
