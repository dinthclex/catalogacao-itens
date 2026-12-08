/**
 * eventlog.js — Log de eventos: registro textual, em sequência, de coisas
 * relevantes que aconteceram na aplicação (item cadastrado/editado/excluído,
 * conexões — servidor/P2P —, permissões concedidas/negadas, ícone baixado da
 * internet ou não, erros ao salvar, etc.). Acessível pelo botão "📜 Ver log de
 * eventos" nas Configurações — útil pra entender o que aconteceu sem precisar
 * reproduzir o problema de novo.
 *
 * [312ª rodada, 31/10/2026] pedido verbatim: "Na aba 'Catálogo', na seção 'LOG DE EVENTOS', torne mais robusto o log de
 * eventos, faça-o 'sem limites', guardado no IndexedDB (acredito que estava sendo salvado como localStorage ou Session
 * Storage ou Cookie)." — era mesmo localStorage, com no máximo 500 entradas (as mais antigas saíam). Agora:
 *  • banco IndexedDB PRÓPRIO ('catalogo-eventlog', store 'eventos', chave autoincremento) — separado do banco principal,
 *    então continua funcionando mesmo se o banco do catálogo tiver problema; SEM limite de quantidade;
 *  • gravação em lote (fila em memória, uma transação a cada ~250 ms) — log() continua síncrono e nunca trava o app;
 *    a fila é gravada também ao esconder/fechar a página;
 *  • as entradas antigas do localStorage são migradas uma vez para o IndexedDB;
 *  • cada entrada tem número sequencial (id), data/hora, tipo, mensagem e a sessão (cada abertura do app é uma sessão);
 *  • registra sozinho: abertura do app (versão/endereço), erros de JavaScript não tratados e promessas rejeitadas;
 *  • se o IndexedDB não existir (navegador antigo/modo restrito), cai para o localStorage como antes (aí sim com limite).
 * API: log(msg, {tipo}), count() (síncrono, do contador em memória), contar() / getAll() / pagina({antesDe, limite, filtro})
 * (assíncronas), clear() (assíncrona), pronto (Promise), exportar('txt'|'json').
 */
const EventLog = {
  KEY: 'catalogo_eventlog_v1',      // localStorage antigo (migrado) e reserva sem IndexedDB
  MAX_LS: 500,                      // só para a reserva em localStorage
  DB_NOME: 'catalogo-eventlog',
  STORE: 'eventos',
  _db: null, _fila: [], _timer: 0, _n: 0, _modo: 'iniciando', _sessao: null, _pronto: null,

  isSupported() { return true; },

  /** @param {string} mensagem @param {object} [opts] @param {'info'|'ok'|'aviso'|'erro'} [opts.tipo] */
  log(mensagem, { tipo = 'info' } = {}) {
    try {
      const ev = { ts: new Date().toISOString(), tipo, mensagem: String(mensagem), sessao: this._sessaoId() };
      this._n++;
      if (this._modo === 'ls') { this._lsPush(ev); return; }
      this._fila.push(ev); this._agendar();
    } catch (e) { /* o log nunca pode travar o app */ }
  },

  /** quantidade (síncrona; é exata depois que `pronto` resolve) */
  count() { return this._n; },
  async contar() { await this._abrir(); if (this._modo !== 'idb') return this._lsLer().length; await this._gravarFila(); return new Promise((ok) => { try { const r = this._db.transaction(this.STORE, 'readonly').objectStore(this.STORE).count(); r.onsuccess = () => { this._n = r.result; ok(r.result); }; r.onerror = () => ok(this._n); } catch (e) { ok(this._n); } }); },

  /** todas as entradas, da mais antiga para a mais nova */
  async getAll() {
    await this._abrir(); if (this._modo !== 'idb') return this._lsLer();
    await this._gravarFila();
    return new Promise((ok) => { try { const r = this._db.transaction(this.STORE, 'readonly').objectStore(this.STORE).getAll(); r.onsuccess = () => ok(r.result || []); r.onerror = () => ok([]); } catch (e) { ok([]); } });
  },

  /** página do mais novo para o mais antigo: { itens, proximo } — `antesDe` = id de onde continuar; `filtro(ev)` opcional */
  async pagina({ antesDe = null, limite = 300, filtro = null } = {}) {
    await this._abrir();
    if (this._modo !== 'idb') { let l = this._lsLer().map((e, i) => Object.assign({ id: i + 1 }, e)).reverse(); if (antesDe != null) l = l.filter((e) => e.id < antesDe); if (filtro) l = l.filter(filtro); return { itens: l.slice(0, limite), proximo: l.length > limite ? l[limite - 1].id : null }; }
    await this._gravarFila();
    return new Promise((ok) => {
      const itens = []; let ultimo = null;
      try {
        const faixa = antesDe != null ? IDBKeyRange.upperBound(antesDe, true) : null;
        const cur = this._db.transaction(this.STORE, 'readonly').objectStore(this.STORE).openCursor(faixa, 'prev');
        cur.onsuccess = () => { const c = cur.result; if (!c) { ok({ itens, proximo: null }); return; } ultimo = c.key; if (!filtro || filtro(c.value)) itens.push(c.value); if (itens.length >= limite) { ok({ itens, proximo: ultimo }); return; } c.continue(); };
        cur.onerror = () => ok({ itens, proximo: null });
      } catch (e) { ok({ itens, proximo: null }); }
    });
  },

  async clear() {
    this._fila = []; this._n = 0;
    try { localStorage.removeItem(this.KEY); } catch (e) { /* ignora */ }
    await this._abrir(); if (this._modo !== 'idb') return;
    await new Promise((ok) => { try { const t = this._db.transaction(this.STORE, 'readwrite'); t.objectStore(this.STORE).clear(); t.oncomplete = ok; t.onerror = ok; } catch (e) { ok(); } });
  },

  /** texto (.txt) ou objeto (.json) com tudo, do mais antigo para o mais novo */
  async exportar(formato = 'txt') {
    const l = await this.getAll();
    if (formato === 'json') return { app: 'catalogacao-itens', formato: 'event-log/2', exportadoEm: new Date().toISOString(), total: l.length, eventos: l };
    return l.map((ev) => `#${ev.id != null ? ev.id : ''} [${ev.ts}] (${ev.tipo})${ev.sessao ? ' {' + ev.sessao + '}' : ''} ${ev.mensagem}`).join('\r\n');
  },

  get modo() { return this._modo; },
  get pronto() { return this._abrir(); },

  /* ───────────── interno ───────────── */
  _sessaoId() { if (!this._sessao) this._sessao = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); return this._sessao; },
  _agendar() { if (this._timer) return; this._timer = setTimeout(() => { this._timer = 0; this._gravarFila(); }, 250); },
  _abrir() {
    if (this._pronto) return this._pronto;
    this._pronto = new Promise((ok) => {
      let idb = null; try { idb = window.indexedDB; } catch (e) { idb = null; }
      if (!idb) { this._paraLS(); ok(); return; }
      let req; try { req = idb.open(this.DB_NOME, 1); } catch (e) { this._paraLS(); ok(); return; }
      req.onupgradeneeded = () => { const db = req.result; if (!db.objectStoreNames.contains(this.STORE)) { const st = db.createObjectStore(this.STORE, { keyPath: 'id', autoIncrement: true }); st.createIndex('ts', 'ts'); st.createIndex('tipo', 'tipo'); } };
      req.onerror = () => { this._paraLS(); ok(); };
      req.onblocked = () => { /* outra aba com versão antiga: espera */ };
      req.onsuccess = async () => {
        this._db = req.result; this._modo = 'idb';
        this._db.onversionchange = () => { try { this._db.close(); } catch (e) { /* ignora */ } };
        /* migra o localStorage antigo (uma vez) */
        const antigos = this._lsLer();
        if (antigos.length) { this._fila = antigos.map((e) => ({ ts: e.ts, tipo: e.tipo || 'info', mensagem: String(e.mensagem), sessao: e.sessao || 'antes-312' })).concat(this._fila); }
        await this._gravarFila();
        if (antigos.length) { try { localStorage.removeItem(this.KEY); } catch (e) { /* ignora */ } }
        const n = await new Promise((r) => { try { const c = this._db.transaction(this.STORE, 'readonly').objectStore(this.STORE).count(); c.onsuccess = () => r(c.result); c.onerror = () => r(this._n); } catch (e) { r(this._n); } });
        this._n = n + this._fila.length; ok();
      };
    });
    return this._pronto;
  },
  _gravarFila() {
    if (this._modo !== 'idb' || !this._db || !this._fila.length) return Promise.resolve();
    const lote = this._fila; this._fila = [];
    return new Promise((ok) => {
      try {
        const t = this._db.transaction(this.STORE, 'readwrite'), st = t.objectStore(this.STORE);
        lote.forEach((ev) => st.add(ev));
        t.oncomplete = () => ok();
        t.onerror = t.onabort = () => { this._fila = lote.concat(this._fila); ok(); };   /* devolve para tentar de novo */
      } catch (e) { this._fila = lote.concat(this._fila); ok(); }
    });
  },
  _paraLS() { this._modo = 'ls'; const l = this._lsLer(); this._fila.forEach((e) => l.push(e)); this._fila = []; this._lsGravar(l); this._n = l.length; },
  _lsLer() { try { const raw = localStorage.getItem(this.KEY); const arr = raw ? JSON.parse(raw) : []; return Array.isArray(arr) ? arr : []; } catch (e) { return []; } },
  _lsGravar(l) { try { while (l.length > this.MAX_LS) l.shift(); localStorage.setItem(this.KEY, JSON.stringify(l)); } catch (e) { /* cheio */ } },
  _lsPush(ev) { const l = this._lsLer(); l.push(ev); this._lsGravar(l); },
  _readRaw() { return this._lsLer(); },   // compatibilidade
};

window.EventLog = EventLog;
(function () {
  try {
    EventLog._abrir();
    const versao = (window.Utils && Utils.APP_VERSION) || '';
    EventLog.log('App aberto' + (versao ? ' (' + versao + ')' : '') + ' — ' + location.pathname.split('/').pop() + (location.protocol === 'file:' ? ' via file:///' : ' via ' + location.host), { tipo: 'info' });
    const gravarJa = () => { try { EventLog._gravarFila(); } catch (e) { /* ignora */ } };
    window.addEventListener('pagehide', gravarJa); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') gravarJa(); });
    let nErros = 0;   /* no máximo 200 erros automáticos por sessão (um laço de erro não enche o disco) */
    window.addEventListener('error', (e) => { if (nErros++ > 200) return; const alvo = e && e.target && e.target !== window && (e.target.src || e.target.href); if (alvo) { if (!/\.glb\.js(\?|$)/.test(alvo)) EventLog.log('Falha ao carregar recurso: ' + alvo, { tipo: 'aviso' }); return; } EventLog.log('Erro de JavaScript: ' + ((e && e.message) || '?') + (e && e.filename ? ' — ' + String(e.filename).split('/').pop() + ':' + e.lineno : ''), { tipo: 'erro' }); }, true);
    window.addEventListener('unhandledrejection', (e) => { if (nErros++ > 200) return; const r = e && e.reason; EventLog.log('Promessa rejeitada sem tratamento: ' + ((r && r.message) || String(r)).slice(0, 300), { tipo: 'erro' }); });
  } catch (e) { /* ignora */ }
})();
