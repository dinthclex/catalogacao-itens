/* js/mapas-carga-sob-demanda.js — [335ª] mapas carregados SÓ quando abertos; descarregar o anterior; limite; segundo plano opcional
 * (window.MapasCarga335).
 *
 * Pedido (verbatim, 334ª): "Sobre o carregamento do app, quanto mais mapas e pesados, mais demora para carregar. Deve mostrar apenas os nomes
 * dos mapas e, apenas quando clicar no mapa específico (no nome na lista de mapas), é que ele deve ser carregado. Senão, ao ter mais mapas
 * ainda, demorará muito para carregar e abrindo o app em várias abas do navegador, ficará inviável. Deve haver uma opção para isso. Sobre
 * carregar os demais em segundo plano, por padrão desativado. Deste modo, estando desativado, apenas quando se clicar no mapa é que ele será
 * carregado. Deve ter uma opção para fazer o descarregamento (unload) do mapa ao selecionar outro. Poder definir um limite de mapas
 * carregados também. Por padrão, deve ser carregado um mapa por vez, ou seja, ao carregar outro (selecionando-o na lista de mapas), o que
 * estava carregado antes deve ser descarregado e o mapa selecionado deve ser carregado."
 *
 * COMO FUNCIONA
 *   • Ao abrir o app, só os REGISTROS dos mapas (nome, datas, camadas…) são lidos; os blocos com as peças (mapChunks) ficam no banco. Cada
 *     mapa vira um "resumo" em RAM (coleções vazias, marca __parcial335).
 *   • DB.getMap(id) carrega o mapa na hora (só os blocos dele, pelo índice mapId). A lista de mapas usa os resumos.
 *   • Quem precisa de TODOS os mapas de verdade (exportar, servidor, busca de item…) chama DB.getAllMaps() e recebe os mapas inteiros
 *     (carregados ali). Só a janela "🗺️ Mapas" e a escolha do mapa atual usam os resumos.
 *   • Proteção: um resumo nunca grava blocos — se alguém salvar um resumo (ex.: renomear pela lista), só o registro do mapa (nome etc.) é
 *     atualizado; as peças gravadas continuam intactas.
 *   • Ao trocar de mapa: com "Descarregar" ligado, os mapas além do limite (padrão 1 = um por vez) voltam a ser resumo — nunca o atual, nem o
 *     aberto no 2D/3D, nem um com gravação pendente.
 *   • "Carregar os demais em segundo plano" (padrão desligado): depois de abrir, carrega os outros aos poucos, sem travar (e não descarrega).
 *   Opções (Configurações do app › "🗺️ Carregamento dos mapas", guardadas no navegador): sob demanda (padrão ligado; vale ao recarregar),
 *   segundo plano (desligado), descarregar ao trocar (ligado), limite (1).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const LS = 'mapasCarga335', PADRAO = { sobDemanda: true, segundoPlano: false, descarregar: true, limite: 1 };
  function cfg() { try { return Object.assign({}, PADRAO, JSON.parse(localStorage.getItem(LS) || '{}')); } catch (e) { return Object.assign({}, PADRAO); } }
  function gravarCfg(p) { try { localStorage.setItem(LS, JSON.stringify(Object.assign(cfg(), p))); } catch (e) { /* ignora */ } }
  const PM = window.PersistenceStateManager; if (!PM || !PM.prototype) return;
  const P = PM.prototype, ordem = [];   /* ids carregados, do mais antigo ao mais recente */
  const tocar = (id) => { const i = ordem.indexOf(id); if (i >= 0) ordem.splice(i, 1); ordem.push(id); };
  function resumo(psm, m, cols) {
    const r = {}; Object.keys(m).forEach((k) => { if (k === '__chunks') return; r[k] = (cols ? cols.indexOf(k) >= 0 : psm._ehColecao(m[k])) ? [] : m[k]; });
    r.__parcial335 = true; return r;
  }

  /* ─────────── carga inicial: só os registros ─────────── */
  const c0 = P.carregarTudo;
  P.carregarTudo = async function () {
    if (!cfg().sobDemanda) { const s = await c0.apply(this, arguments); s.forEach((m, id) => tocar(id)); return s; }
    const { tx, reqToPromise, STORES } = this.io;
    const metas = await tx([STORES.maps], 'readonly', (t) => reqToPromise(t.objectStore(STORES.maps).getAll()), 'carga inicial (só os registros dos mapas)');
    const saida = new Map();
    (metas || []).forEach((rec) => {
      if (!rec.__chunks) { this.formatoAntigo.add(rec.id); this.activeState.set(rec.id, rec); saida.set(rec.id, rec); tocar(rec.id); return; }
      const r = resumo(this, rec, (rec.__chunks.cols || [])); this.metaHash.set(rec.id, rec.__chunks.h || null); this.activeState.set(rec.id, r); saida.set(rec.id, r);
    });
    try { if (window.BootProgresso) window.BootProgresso.fim('Lista de mapas pronta (' + (metas || []).length + ') — cada mapa carrega ao ser aberto.'); } catch (e) { /* ignora */ }
    if (cfg().segundoPlano) setTimeout(() => carregarDemais(this), 2500);
    return saida;
  };
  /** carrega um mapa (só os blocos dele) */
  P.carregarMapa335 = function (id) {
    const atual = this.activeState.get(id); if (!atual || !atual.__parcial335) return Promise.resolve(atual);
    this._carr335 = this._carr335 || new Map(); if (this._carr335.has(id)) return this._carr335.get(id);
    const { tx, reqToPromise, STORES } = this.io;
    const p = (async () => {
      const [rec, regs] = await tx([STORES.maps, STORES.mapChunks], 'readonly', (t) => Promise.all([reqToPromise(t.objectStore(STORES.maps).get(id)), reqToPromise(t.objectStore(STORES.mapChunks).index('mapId').getAll(id))]), 'carga de um mapa');
      if (regs && regs.some((r) => r && r.z && !r.itens) && window.ResilientIndexedDBWatchdog) { for (const r of regs) { if (r && r.z && !r.itens) { try { r.itens = JSON.parse(await window.ResilientIndexedDBWatchdog.descomprimir(r.z)); } catch (e) { console.error('[Mapas 335] bloco comprimido', e); } } } }
      const agora = this.activeState.get(id); if (!agora || !agora.__parcial335) return agora;   /* alguém já carregou */
      const mapa = rec ? this._remontar(rec, regs || []) : agora;
      if (mapa.__parcial335) delete mapa.__parcial335;
      this.activeState.set(id, mapa); tocar(id);
      return mapa;
    })();
    this._carr335.set(id, p); p.finally(() => this._carr335.delete(id)).catch(() => {});
    return p;
  };
  /** volta a ser resumo (só sem gravação pendente) */
  P.descarregar335 = function (id) {
    const m = this.activeState.get(id); if (!m || m.__parcial335 || this.formatoAntigo.has(id)) return false;
    if (this._pend.has(id) || this._rodando.has(id)) return false;
    this.activeState.set(id, resumo(this, m)); const i = ordem.indexOf(id); if (i >= 0) ordem.splice(i, 1);
    return true;
  };
  /* um resumo nunca grava blocos: só o registro do mapa (nome, datas…) */
  const ciclo0 = P._ciclo;
  P._ciclo = async function (id, opc) {
    const m = this.activeState.get(id);
    if (!m || !m.__parcial335) return ciclo0.apply(this, arguments);
    const { tx, reqToPromise, STORES } = this.io;
    await tx([STORES.maps], 'readwrite', (t) => reqToPromise(t.objectStore(STORES.maps).get(id)).then((rec) => {
      if (!rec || !rec.__chunks) return null; const cols = rec.__chunks.cols || [];
      Object.keys(m).forEach((k) => { if (k === '__parcial335' || k === 'id' || cols.indexOf(k) >= 0) return; rec[k] = m[k]; });
      return reqToPromise(t.objectStore(STORES.maps).put(rec));
    }), 'registro de um mapa (resumo)');
    return { id, blocosGravados: 0, soRegistro: true };
  };
  async function carregarDemais(psm) {
    for (const [id, m] of [...psm.activeState]) { if (!m || !m.__parcial335) continue; try { await psm.carregarMapa335(id); } catch (e) { /* ignora */ } await new Promise((r) => (window.requestIdleCallback ? requestIdleCallback(() => r(), { timeout: 400 }) : setTimeout(r, 120))); }
  }
  async function aplicarLimite(psm, atualId) {
    const c = cfg(); if (!c.sobDemanda || c.segundoPlano || !c.descarregar) return;
    const lim = Math.max(1, Math.floor(+c.limite || 1)), abertos = new Set([atualId, window.MapView && MapView._map && MapView._map.id, window.View3D && View3D._map && View3D._map.id].filter(Boolean));
    const carregados = () => ordem.filter((id) => { const m = psm.activeState.get(id); return m && !m.__parcial335; });
    for (const id of carregados()) { if (carregados().length <= lim) break; if (abertos.has(id)) continue; psm.descarregar335(id); }
  }

  /* ─────────── DB ─────────── */
  function instalarDB() {
    const DB = window.DB, psm = window.PSM; if (!DB || !psm || DB._c335) return !!(DB && DB._c335); DB._c335 = true; DB._resumo335 = 0;
    const g0 = DB.getMap, a0 = DB.getAllMaps, s0 = DB.setCurrentMap, o0 = DB.getOrCreateSingleMap;
    DB.getMap = async function (id) { let m = await g0.call(this, id); if (m && m.__parcial335) { await psm.carregarMapa335(id); m = await g0.call(this, id); } if (m) tocar(id); return m; };
    DB.getAllMaps = async function () {
      const l = await a0.call(this); if (DB._resumo335 > 0 || !l.some((m) => m && m.__parcial335)) return l;
      for (const m of l) if (m && m.__parcial335) { try { await psm.carregarMapa335(m.id); } catch (e) { /* ignora */ } }
      return a0.call(this);
    };
    DB.getResumoMapas335 = function () { DB._resumo335++; return a0.call(DB).finally(() => { DB._resumo335--; }); };
    if (o0) DB.getOrCreateSingleMap = async function () { DB._resumo335++; let r; try { r = await o0.apply(this, arguments); } finally { DB._resumo335--; } return r && r.__parcial335 ? DB.getMap(r.id) : r; };
    if (s0) DB.setCurrentMap = async function (id) { const r = await s0.apply(this, arguments); try { await DB.getMap(id); await aplicarLimite(psm, id); } catch (e) { /* ignora */ } return r; };
    return true;
  }
  /* janela "🗺️ Mapas": enquanto aberta, a lista usa os resumos (e marca os que ainda não foram carregados) */
  function instalarLista() {
    const ME = window.MapaEntrada; if (!ME || !ME.abrirTrocaDeMapa || ME._c335) return !!(ME && ME._c335); ME._c335 = true;
    const f0 = ME.abrirTrocaDeMapa;
    ME.abrirTrocaDeMapa = async function () {
      const DB = window.DB; DB._resumo335++; let solto = false; const soltar = () => { if (!solto) { solto = true; DB._resumo335--; } };
      try { await f0.apply(this, arguments); } catch (e) { soltar(); throw e; }
      const lista = document.getElementById('map-switch-list'), modal = lista && lista.closest('.modal-backdrop');
      if (!modal) { soltar(); return; }
      const marcar = () => { const psm = window.PSM; lista.querySelectorAll('.map-switch-pick[data-id]').forEach((b) => { const m = psm && psm.activeState.get(b.dataset.id); if (m && m.__parcial335 && !b.querySelector('.c335')) b.insertAdjacentHTML('beforeend', ' <span class="c335" title="Ainda não carregado — carrega ao ser aberto" style="font-size:11px;opacity:.6">💤 não carregado</span>'); }); };
      marcar(); new MutationObserver(marcar).observe(lista, { childList: true });
      const iv = setInterval(() => { if (!modal.isConnected) { clearInterval(iv); soltar(); } }, 300);
    };
    return true;
  }
  /* opções nas Configurações do app */
  /* [336ª] "Sobre o 'Carregamento dos mapas', deve ficar em 'Mapa, 3D e aparelho'." — vira uma seção (cartão) de Configurações do app ›
     🗺️ Mapa, 3D e aparelho, logo antes do "💾 Monitor do IndexedDB", no mesmo estilo das outras opções */
  function instalarOpcoes() {
    if (document.getElementById('c335-opcoes')) return;
    const dbm = document.getElementById('st-dbm-mini'), ref = dbm && dbm.closest('.settings-section'); if (!ref) return;
    const c = cfg(), box = document.createElement('div'); box.id = 'c335-opcoes'; box.className = 'settings-section'; box.dataset.cat = 'mapa';
    const op = (k, t, d) => '<label class="radio-opt"><input type="checkbox" data-k="' + k + '"' + (c[k] ? ' checked' : '') + '><span><span class="t">' + t + '</span><br><span class="d">' + d + '</span></span></label>';
    box.innerHTML = '<h3>🗺️ Carregamento dos mapas</h3><p style="font-size:12.5px; color:var(--text-dim)">Com muitos mapas (ou mapas grandes), o app abre mais rápido lendo só a lista; cada mapa carrega quando é aberto.</p>'
      + op('sobDemanda', 'Ao abrir o app, ler só a lista de mapas', 'Padrão: ligado. Cada mapa carrega ao ser aberto (na janela 🗺️ Mapas, os ainda não carregados aparecem com 💤). Vale ao recarregar a página.')
      + op('segundoPlano', 'Carregar os demais em segundo plano depois de abrir', 'Padrão: desligado. Depois que o app abre, os outros mapas são lidos aos poucos, sem travar a tela.')
      + op('descarregar', 'Descarregar o mapa anterior ao abrir outro', 'Padrão: ligado. Libera memória; o mapa descarregado volta a carregar quando for aberto de novo.')
      + '<label class="radio-opt" style="align-items:center"><span><span class="t">Limite de mapas carregados ao mesmo tempo</span><br><span class="d">Padrão: 1 (o aberto).</span></span><input type="number" data-k="limite" min="1" max="50" step="1" value="' + (+c.limite || 1) + '" style="width:70px;margin-left:auto"></label>';
    box.addEventListener('change', (e) => { const k = e.target.dataset.k; if (!k) return; gravarCfg({ [k]: e.target.type === 'checkbox' ? e.target.checked : Math.max(1, Math.round(+e.target.value || 1)) }); try { Utils.toast('🗺️ Carregamento dos mapas: opção salva' + (k === 'sobDemanda' ? ' (vale ao recarregar a página)' : '') + '.', { duration: 1800 }); } catch (er) { /* ignora */ } });
    ref.parentNode.insertBefore(box, ref);
  }
  (function tentar(n) { const ok = instalarDB() & instalarLista(); if (!ok && n < 120) setTimeout(() => tentar(n + 1), 100); })(0);
  setInterval(() => { try { instalarOpcoes(); } catch (e) { /* ignora */ } }, 800);
  window.MapasCarga335 = { cfg, gravarCfg, ordem, carregarDemais: () => carregarDemais(window.PSM) };
})();
