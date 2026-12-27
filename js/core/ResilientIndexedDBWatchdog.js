/* =====================================================================================================================
 * js/core/ResilientIndexedDBWatchdog.js — [235ª rodada, 12/10/2026] CÃES DE GUARDA DO INDEXEDDB (window.ResilientIndexedDBWatchdog).
 *
 * Pedido: "torne o IndexedDB mais à prova de falhas. Aconteceu um erro recentemente, isto bloqueou o funcionamento normal do banco de
 * dados. A mensagem de erro é 'Erro ao acessar o banco de dados: Failed to execute 'transaction' on 'IDBDatabase': The database connection
 * is closing'. Evitar problemas de versão do IndexedDB também." + prompt "IndexedDB à prova de falhas" (ResilientIndexedDBWatchdog).
 *
 * CAUSA DO ERRO RELATADO: o app guardava a conexão aberta numa Promise em cache (`_dbPromise`). Quando a conexão era fechada por fora —
 * outra aba abrindo uma versão nova do app (versionchange), o navegador fechando a conexão (falta de espaço, "Limpar dados do site",
 * DevTools, disco) — a Promise continuava apontando para a conexão MORTA e TODA transação seguinte falhava com InvalidStateError
 * ("The database connection is closing") até recarregar a página. Os cães de guarda abaixo eliminam isso.
 *
 * CÃES DE GUARDA (cada um com contador, último evento e estado — vistos na aba "IndexedDB" do Monitor do IndexedDB):
 *  1. CONEXÃO E VERSÃO — abre com tratamento de onupgradeneeded (criação DEFENSIVA: só cria store/índice que não existe), onblocked (avisa,
 *     pede às outras abas por BroadcastChannel que fechem as conexões e tenta de novo), onversionchange (fecha, avisa e REABRE sozinho) e
 *     onclose (fechamento pelo navegador → descarta e reabre na próxima operação). VersionError (o banco no disco é de versão MAIOR — app
 *     antigo em cache, por exemplo) → abre na versão que estiver no disco; se faltar alguma store, sobe a versão em +1 só para criá-la.
 *  2. TRANSAÇÕES (executeSafeTransaction) — toda transação tem prazo (5 s para as gravações em lote dos blocos do mapa; 60 s nas demais,
 *     configurável por chamada). Passou do prazo sem oncomplete/onerror → transaction.abort(), reconexão e rejeição com TimeoutError (o
 *     PersistenceStateManager recoloca os blocos sujos na fila e tenta de novo). "Connection is closing"/TransactionInactive → descarta a
 *     conexão, reabre e REPETE a transação (até 3 vezes, com espera crescente).
 *  3. CORRUPÇÃO — erros estruturais (UnknownError/DataError ao ler) contam como suspeita; 3 seguidos acionam a reconstrução: lê tudo o que
 *     ainda for legível, apaga o banco (deleteDatabase), recria a estrutura do zero e regrava o que foi lido (log de auditoria). Se nada puder
 *     ser lido, o banco NÃO é apagado sozinho (os dados poderiam ser recuperáveis em outro navegador/ferramenta): o app passa ao modo de
 *     contingência e a reconstrução fica num botão, com confirmação.
 *  4. COTA — navigator.storage.estimate() a cada 60 s e após gravações; ≥ 90 % → aviso, compressão (gzip) dos blocos do mapa gravados a
 *     partir daí e retenção em RAM das gravações não essenciais (as "silenciosas" da simulação). Pede armazenamento persistente
 *     (navigator.storage.persist) para o navegador não apagar o banco sob pressão de espaço.
 *  5. CONTINGÊNCIA (fallback) — se o banco não abrir, isDatabaseOperational = false: as gravações continuam (numa transação simulada em
 *     memória, com cópia compacta no localStorage quando couber) e o app segue a 60 FPS; a cada 15 s ele tenta reabrir e, conseguindo,
 *     regrava tudo o que ficou pendente. O backup .txt/.json/compactado continua exportando o estado em RAM.
 *  Integração com o PersistenceStateManager: as flags isDirty dos blocos só são limpas no oncomplete (já era assim); em falha o mapa volta
 *  para a fila com espera crescente (ver js/persistence-state.js).
 * JavaScript global puro (classe ES6); sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const agora = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const AMIGAVEL = {
    gravar: 'Ao tentar guardar no banco de dados do navegador, houve um erro no processo de gravação',
    ler: 'Ao tentar ler do banco de dados do navegador, houve um erro no processo de leitura',
    abrir: 'Ao tentar abrir o banco de dados do navegador, houve um erro na conexão',
    fechando: 'A conexão com o banco de dados do navegador estava sendo fechada (outra aba atualizou o app, o navegador liberou recursos ou os dados do site foram limpos)',
    cota: 'O espaço que o navegador reserva para este site está acabando ou acabou',
    timeout: 'Uma transação do banco de dados do navegador ficou travada além do prazo e foi abortada pelo cão de guarda',
    versao: 'O banco de dados do navegador está numa versão diferente da esperada pelo app',
    bloqueado: 'Outra aba/janela deste app está segurando o banco de dados do navegador e impediu a atualização da estrutura',
    corrupcao: 'O banco de dados do navegador devolveu erros de estrutura (possível corrupção)',
  };
  /** classifica um erro do IndexedDB → chave de AMIGAVEL */
  function classificar(err, modo) {
    const n = (err && err.name) || '', m = String((err && err.message) || err || '');
    if (n === 'QuotaExceededError' || /quota/i.test(m)) return 'cota';
    if (n === 'TimeoutError') return 'timeout';
    if (n === 'VersionError') return 'versao';
    if (n === 'InvalidStateError' || /closing|closed/i.test(m)) return 'fechando';
    if (n === 'UnknownError' || n === 'DataError' || n === 'DataCloneError') return modo === 'readwrite' ? 'gravar' : 'corrupcao';
    return modo === 'readwrite' ? 'gravar' : modo === 'abrir' ? 'abrir' : 'ler';
  }
  const repetivel = (err) => { const n = err && err.name, m = String((err && err.message) || ''); return err && (err.__repetir || n === 'InvalidStateError' || n === 'TransactionInactiveError' || /closing|closed/i.test(m)); };

  /* ─────────── transação SIMULADA (modo de contingência): mesma API mínima que o app usa ─────────── */
  class MemoriaFallback {
    constructor(keyPaths) { this.keyPaths = keyPaths || {}; this.dados = new Map(); this.fila = []; this.bytes = 0; }
    store(n) { let s = this.dados.get(n); if (!s) this.dados.set(n, (s = new Map())); return s; }
    chave(n, v, k) { if (k != null) return k; const kp = this.keyPaths[n]; return kp && v ? v[kp] : undefined; }
    transacao(nomes, modo) {
      const self = this, pend = { n: 0, fim: false }, tx = { mode: modo, error: null, oncomplete: null, onerror: null, onabort: null, objectStoreNames: [].concat(nomes), __simulada: true };
      const conclui = () => { if (pend.fim || pend.n > 0) return; pend.fim = true; setTimeout(() => { if (tx.oncomplete) tx.oncomplete(); }, 0); };
      const req = (fn) => { const r = { result: undefined, error: null, onsuccess: null, onerror: null, readyState: 'pending' }; pend.n++; setTimeout(() => { try { r.result = fn(); r.readyState = 'done'; if (r.onsuccess) r.onsuccess({ target: r }); } catch (e) { r.error = e; if (r.onerror) r.onerror({ target: r }); } pend.n--; conclui(); }, 0); return r; };
      const vista = (nome, filtro) => ({
        get: (k) => req(() => { const v = self.store(nome).get(k); return filtro ? (v && filtro(v) ? v : undefined) : v; }),
        getAll: (q) => req(() => [...self.store(nome).values()].filter((v) => !filtro || filtro(v)).filter((v) => q == null || !filtro)),
        getAllKeys: () => req(() => [...self.store(nome).entries()].filter(([, v]) => !filtro || filtro(v)).map(([k]) => k)),
        count: () => req(() => [...self.store(nome).values()].filter((v) => !filtro || filtro(v)).length),
        openCursor: () => { const vals = [...self.store(nome).entries()].filter(([, v]) => !filtro || filtro(v)); let i = 0; const r = { result: null, onsuccess: null, onerror: null }; pend.n++; const passo = () => setTimeout(() => { if (i < vals.length) { const [k, v] = vals[i]; r.result = { key: k, primaryKey: k, value: v, continue: () => { i++; passo(); }, delete: () => self.store(nome).delete(k), update: (nv) => self.store(nome).set(k, nv) }; if (r.onsuccess) r.onsuccess({ target: r }); } else { r.result = null; if (r.onsuccess) r.onsuccess({ target: r }); pend.n--; conclui(); } }, 0); passo(); return r; },
      });
      tx.objectStore = (nome) => Object.assign(vista(nome), {
        put: (v, k) => req(() => { const kk = self.chave(nome, v, k); self.store(nome).set(kk, v); self.fila.push({ store: nome, op: 'put', k: kk, v }); return kk; }),
        add: (v, k) => req(() => { const kk = self.chave(nome, v, k); self.store(nome).set(kk, v); self.fila.push({ store: nome, op: 'put', k: kk, v }); return kk; }),
        delete: (k) => req(() => { self.store(nome).delete(k); self.fila.push({ store: nome, op: 'delete', k }); }),
        clear: () => req(() => { self.store(nome).clear(); self.fila.push({ store: nome, op: 'clear' }); }),
        index: (campo) => vista(nome, null) && Object.assign(vista(nome), { getAll: (q) => req(() => [...self.store(nome).values()].filter((v) => q == null || v[campo] === q || (Array.isArray(v[campo]) && v[campo].includes(q)))), getAllKeys: (q) => req(() => [...self.store(nome).entries()].filter(([, v]) => q == null || v[campo] === q).map(([k]) => k)) }),
        indexNames: { contains: () => true },
      });
      tx.abort = () => { pend.fim = true; if (tx.onabort) setTimeout(() => tx.onabort(), 0); };
      setTimeout(conclui, 0);
      return tx;
    }
  }

  class ResilientIndexedDBWatchdog {
    /** opc: { nome, versao, upgrade(db, tx, ev), stores: [nomes], keyPaths: {store: keyPath}, notificar(err, contexto, amigavel, extra) } */
    constructor(opc) {
      this.nome = opc.nome; this.versao = opc.versao; this.versaoAberta = null; this.upgrade = opc.upgrade; this.stores = opc.stores || []; this.notificar = opc.notificar || (() => {});
      this.db = null; this._abrindo = null; this.isDatabaseOperational = true; this.fallback = new MemoriaFallback(opc.keyPaths); this.cotaCritica = false; this.cota = null;
      this.TIMEOUT_LOTE_MS = 5000; this.TIMEOUT_PADRAO_MS = 60000; this.LIMITE_COTA = 0.9;
      this.eventos = []; this.suspeitasCorrupcao = 0; this._gravacoes = 0; this._retidas = 0;
      this.caes = {
        conexao: { nome: 'Conexão e versão', desc: 'onupgradeneeded defensivo, onblocked, onversionchange, onclose, VersionError', n: 0, reaberturas: 0, bloqueios: 0, versao: 0, ultimo: null, estado: 'aguardando' },
        transacoes: { nome: 'Transações (prazo e repetição)', desc: 'prazo de 5 s nos lotes do mapa e 60 s nas demais; aborta, reconecta e repete as que falham por conexão fechando', n: 0, timeouts: 0, repeticoes: 0, falhas: 0, ultimo: null, estado: 'ok' },
        corrupcao: { nome: 'Corrupção', desc: '3 erros estruturais seguidos → lê o que der, apaga, recria e regrava (auditoria)', n: 0, reconstrucoes: 0, ultimo: null, estado: 'ok' },
        cota: { nome: 'Cota de armazenamento', desc: 'navigator.storage.estimate a cada 60 s; ≥ 90 % comprime os blocos e retém gravações não essenciais', n: 0, avisos: 0, ultimo: null, estado: 'ok' },
        contingencia: { nome: 'Contingência (fallback)', desc: 'banco fora do ar → grava em memória (+ localStorage), tenta reabrir a cada 15 s e regrava o pendente', n: 0, gravacoes: 0, regravadas: 0, ultimo: null, estado: 'inativo' },
      };
      this._canal = null; this._id = Math.random().toString(36).slice(2);
      try { if (typeof BroadcastChannel !== 'undefined') { this._canal = new BroadcastChannel('catalogo-idb-cao-de-guarda'); this._canal.onmessage = (e) => this._mensagemDeOutraAba(e.data); } } catch (e) { this._canal = null; }
      this._restaurarFallbackLocal();
      if (typeof setInterval !== 'undefined') { this._tCota = setInterval(() => { this.verificarCota().catch(() => {}); }, 60000); setTimeout(() => { this.verificarCota().catch(() => {}); this.pedirPersistencia(); }, 3000); }
    }
    /* ─── registro ─── */
    log(cao, texto, nivel) {
      const c = this.caes[cao]; const ev = { em: Date.now(), cao, texto, nivel: nivel || 'info' }; this.eventos.push(ev); if (this.eventos.length > 200) this.eventos.shift();
      if (c) { c.n++; c.ultimo = ev; }
      (nivel === 'erro' ? console.error : nivel === 'aviso' ? console.warn : console.log)('[Cão de guarda IndexedDB · ' + (c ? c.nome : cao) + '] ' + texto);
      try { window.dispatchEvent(new CustomEvent('catalogo:idb-cao-de-guarda', { detail: ev })); } catch (e) { /* ignora */ }
    }
    estado() { return { nome: this.nome, versaoApp: this.versao, versaoAberta: this.versaoAberta, conectado: !!this.db, operacional: this.isDatabaseOperational, cotaCritica: this.cotaCritica, cota: this.cota, pendentesContingencia: this.fallback.fila.length, retidas: this._retidas, caes: JSON.parse(JSON.stringify(this.caes)), eventos: this.eventos.slice(-60) }; }

    /* ═════════════ 1. CONEXÃO E VERSÃO ═════════════ */
    /** Promise da conexão VIVA (reabre se foi fechada). */
    conexao() {
      if (this.db) return Promise.resolve(this.db);
      if (this._abrindo) return this._abrindo;
      const p = this._abrir(0).then((db) => { this._abrindo = null; return db; }, (e) => { this._abrindo = null; throw e; });
      this._abrindo = p; return p;
    }
    _abrir(tentativa, versaoForcada) {
      return new Promise((resolve, reject) => {
        let req; const v = versaoForcada === undefined ? this.versao : versaoForcada;
        try { req = v == null ? indexedDB.open(this.nome) : indexedDB.open(this.nome, v); } catch (e) { reject(e); return; }
        let bloqueioT = null;
        req.onupgradeneeded = (ev) => { try { this.upgrade(req.result, req.transaction, ev); this.log('conexao', 'estrutura do banco atualizada (v' + ev.oldVersion + ' → v' + ev.newVersion + '), criação defensiva das stores'); } catch (e) { this.log('conexao', 'falha no upgrade: ' + e.message, 'erro'); try { req.transaction.abort(); } catch (e2) { /* ignora */ } } };
        req.onblocked = () => {
          const c = this.caes.conexao; c.bloqueios++; c.estado = 'bloqueado';
          this.log('conexao', 'abertura bloqueada por outra aba/janela com o banco aberto — pedindo para ela fechar a conexão', 'aviso');
          this._postar({ tipo: 'fechar-conexoes' });
          this.notificar(Object.assign(new Error('Abertura do banco bloqueada por outra aba'), { name: 'BlockedError' }), 'abrir banco local', AMIGAVEL.bloqueado, { recuperavel: true });
          bloqueioT = setTimeout(() => { if (window.Utils && Utils.toast) Utils.toast('⚠️ Outra aba deste app ainda segura o banco — feche-a ou recarregue esta página.', { type: 'warn', duration: 9000 }); }, 8000);
        };
        req.onsuccess = () => {
          clearTimeout(bloqueioT); const db = req.result; this.db = db; this.versaoAberta = db.version; this.isDatabaseOperational = true;
          const falta = this.stores.filter((s) => !db.objectStoreNames.contains(s));
          if (falta.length && versaoForcada !== undefined) {   /* aberto na versão do disco e faltam stores → sobe +1 só para criá-las */
            const nv = db.version + 1; db.close(); this.db = null; this.log('conexao', 'faltavam stores (' + falta.join(', ') + ') — subindo a versão para v' + nv, 'aviso');
            this._abrir(tentativa, nv).then(resolve, reject); return;
          }
          db.onversionchange = () => {
            this.caes.conexao.versao++; this.log('conexao', 'outra aba abriu uma versão nova do banco — fechando esta conexão e reabrindo em seguida', 'aviso');
            try { db.close(); } catch (e) { /* ignora */ } if (this.db === db) this.db = null;
            try { window.dispatchEvent(new CustomEvent('catalogo:db-desatualizado')); } catch (e) { /* ignora */ }
            setTimeout(() => { this.conexao().catch(() => {}); }, 1500);
          };
          db.onclose = () => { this.log('conexao', 'o navegador fechou a conexão (falta de espaço, limpeza de dados ou disco) — será reaberta na próxima operação', 'aviso'); if (this.db === db) this.db = null; };
          const c = this.caes.conexao; c.estado = 'conectado'; if (tentativa > 0 || this._jaAbriu) { c.reaberturas++; this.log('conexao', 'conexão reaberta (v' + db.version + ')'); } else this.log('conexao', 'conexão aberta (v' + db.version + ')');
          this._jaAbriu = true;
          if (this.fallback.fila.length) this._regravarContingencia();
          if (this.caes.contingencia.estado === 'ativo') { this.caes.contingencia.estado = 'inativo'; clearInterval(this._tRecup); this.log('contingencia', 'banco de volta — modo de contingência desligado'); }
          resolve(db);
        };
        req.onerror = (ev) => {
          clearTimeout(bloqueioT); const err = req.error; try { ev.preventDefault(); } catch (e) { /* ignora */ }
          if (err && err.name === 'VersionError' && versaoForcada === undefined) {
            this.caes.conexao.versao++; this.log('conexao', 'o banco no disco está numa versão MAIOR que a do app (' + (err.message || '') + ') — abrindo na versão existente, sem rebaixar', 'aviso');
            this._abrir(tentativa, null).then(resolve, reject); return;
          }
          if (tentativa < 2) { this.log('conexao', 'falha ao abrir (' + (err && err.name) + ': ' + (err && err.message) + ') — nova tentativa', 'aviso'); espera(300 * (tentativa + 1)).then(() => this._abrir(tentativa + 1, versaoForcada)).then(resolve, reject); return; }
          this._entrarContingencia(err); this.notificar(err, 'abrir banco local', AMIGAVEL.abrir); reject(err);
        };
      });
    }
    /** descarta a conexão atual (morta, travada ou fechando) — a próxima operação reabre */
    descartarConexao(motivo) { const db = this.db; this.db = null; if (db) { try { db.close(); } catch (e) { /* ignora */ } } this.log('conexao', 'conexão descartada (' + motivo + ')', 'aviso'); }
    _postar(m) { try { if (this._canal) this._canal.postMessage(Object.assign({ de: this._id }, m)); } catch (e) { /* ignora */ } }
    _mensagemDeOutraAba(m) {
      if (!m || m.de === this._id) return;
      if (m.tipo === 'fechar-conexoes' && this.db) { this.log('conexao', 'outra aba pediu para liberar o banco (atualização de estrutura) — conexão fechada; reabre na próxima operação', 'aviso'); this.descartarConexao('pedido de outra aba'); }
    }

    /* ═════════════ 2. TRANSAÇÕES COM PRAZO E REPETIÇÃO ═════════════ */
    /** [380ª] prazo contado só enquanto a página RESPONDE. "Transação passou de 60 s sem concluir e foi abortada pelo cão de guarda [...] informe-me o que houve":
     *  a página ficou 87 s parada por outro motivo (js/preservar-2d.js). Ao voltar, o temporizador de 60 s já estava vencido e rodava antes da resposta do banco, que
     *  esperava na fila: a gravação boa era abortada e o banco levava a culpa. Agora um relógio só, de 1 em 1 s, soma no máximo 1,5 s por batida (5 s com a aba escondida,
     *  em que o navegador espaça os temporizadores): tempo parado não conta. */
    _aguardar(ms, fn) {
      if (!this._prazos) { this._prazos = new Set(); this._vivo = 0; }
      const r = { ate: this._vivo + ms, fn }; this._prazos.add(r);
      if (!this._tVivo) {
        let ult = agora(), vazio = 0;
        this._tVivo = setInterval(() => {
          const n = agora(), d = n - ult; ult = n; this._vivo += Math.min(d, typeof document !== 'undefined' && document.hidden ? 5000 : 1500);
          if (d > 4000 && this._prazos.size && !(typeof document !== 'undefined' && document.hidden)) { this.caes.transacoes.paradas = (this.caes.transacoes.paradas || 0) + 1; this.log('transacoes', 'a página ficou ' + (d / 1000).toFixed(1) + ' s sem responder com ' + this._prazos.size + ' transação(ões) em curso — esse tempo não conta no prazo delas'); }
          if (!this._prazos.size) { if (++vazio > 15) { clearInterval(this._tVivo); this._tVivo = null; } return; } vazio = 0;
          this._prazos.forEach((x) => { if (this._vivo >= x.ate) { this._prazos.delete(x); try { x.fn(); } catch (e) { /* ignora */ } } });
        }, 1000);
      }
      return r;
    }
    _soltar(r) { if (r && this._prazos) this._prazos.delete(r); }
    /** Executa fn(transação) com prazo, repetição em "connection is closing" e contingência. Resolve com o retorno de fn no oncomplete.
     *  opc: { durabilidade, timeout (ms), lote (prazo de 5 s), silencioso, rotulo } */
    executeSafeTransaction(stores, modo, fn, opc) {
      opc = opc || {}; const prazo = opc.timeout || (opc.lote ? this.TIMEOUT_LOTE_MS : this.TIMEOUT_PADRAO_MS), self = this, ct = this.caes.transacoes;
      if (modo === 'readwrite' && opc.silencioso && this.cotaCritica) { this._retidas++; return Promise.resolve(undefined); }   /* cota crítica: gravação não essencial fica em RAM */
      const tentar = (n) => this.conexao().then((db) => new Promise((resolve, reject) => {
        let t, acabou = false, resultado;
        try { t = (opc.durabilidade && modo === 'readwrite') ? db.transaction(stores, modo, { durability: opc.durabilidade }) : db.transaction(stores, modo); }
        catch (e) {
          if (repetivel(e)) { self.descartarConexao('"' + (e.message || e.name) + '"'); e.__repetir = true; reject(e); return; }
          try { t = db.transaction(stores, modo); } catch (e2) { if (repetivel(e2)) { self.descartarConexao('"' + (e2.message || e2.name) + '"'); e2.__repetir = true; } reject(e2); return; }
        }
        /* [236ª] Uma gravação grande num PC carregado (muitas abas, o 3D pesado aberto) pode passar de 5 s sem estar travada — abortá-la
           perdia a gravação justamente sob pressão de memória. Agora o prazo curto dos lotes só AVISA ("lenta") e a transação continua;
           só é abortada se passar do prazo longo (60 s) sem concluir. */
        let timer = null;
        const abortar = () => {
          if (acabou) return; acabou = true; ct.timeouts++; ct.estado = 'timeout';
          self.log('transacoes', 'transação em ' + [].concat(stores).join('+') + ' (' + modo + (opc.rotulo ? ', ' + opc.rotulo : '') + ') passou de ' + (prazoFinal / 1000) + ' s — abortada e conexão reiniciada', 'aviso');
          try { t.abort(); } catch (e) { /* ignora */ } self.descartarConexao('transação travada');
          reject(Object.assign(new Error('Transação passou de ' + (prazoFinal / 1000) + ' s sem concluir e foi abortada pelo cão de guarda'), { name: 'TimeoutError' }));
        };
        const prazoFinal = (opc.lote && !opc.timeout) ? Math.max(prazo, self.TIMEOUT_PADRAO_MS) : prazo;
        timer = self._aguardar(prazo, () => {
          if (acabou) return;
          if (prazoFinal > prazo) { ct.lentas = (ct.lentas || 0) + 1; ct.estado = 'lenta'; self.log('transacoes', 'transação em ' + [].concat(stores).join('+') + ' (' + modo + (opc.rotulo ? ', ' + opc.rotulo : '') + ') passou de ' + (prazo / 1000) + ' s — continua esperando (máx. ' + (prazoFinal / 1000) + ' s)', 'aviso'); timer = self._aguardar(prazoFinal - prazo, abortar); return; }
          abortar();
        });
        if (opc.instrumentar) { try { opc.instrumentar(t); } catch (e) { /* só métrica */ } }
        try { Promise.resolve(fn(t)).then((r) => { resultado = r; }, (e) => { if (!acabou) { acabou = true; self._soltar(timer); try { t.abort(); } catch (e2) { /* ignora */ } reject(e); } }); }
        catch (e) { acabou = true; self._soltar(timer); try { t.abort(); } catch (e2) { /* ignora */ } if (repetivel(e)) { self.descartarConexao('"' + e.message + '"'); e.__repetir = true; } reject(e); return; }
        t.oncomplete = () => { if (acabou) return; acabou = true; self._soltar(timer); if (ct.estado !== 'ok') ct.estado = 'ok'; self.suspeitasCorrupcao = 0; resolve(resultado); };
        t.onerror = (ev) => { if (acabou) return; acabou = true; self._soltar(timer); const err = t.error || (ev && ev.target && ev.target.error); try { ev && ev.preventDefault && ev.preventDefault(); } catch (e) { /* ignora */ } reject(err || new Error('Erro na transação')); };
        t.onabort = () => { if (acabou) return; acabou = true; self._soltar(timer); reject(t.error || new Error('Transação abortada')); };
      })).catch((err) => {
        if (!this.isDatabaseOperational && !this.db) return this._executarContingencia(stores, modo, fn);
        if (repetivel(err) && n < 3) { ct.repeticoes++; this.log('transacoes', 'repetindo transação em ' + [].concat(stores).join('+') + ' após "' + (err.message || err.name) + '" (tentativa ' + (n + 2) + ')', 'aviso'); return espera([80, 300, 900][n]).then(() => tentar(n + 1)); }
        if (err && (err.name === 'UnknownError' || err.name === 'DataError') && modo !== 'readwrite') this._suspeita(err);
        if (err && err.name === 'QuotaExceededError') { this.cotaCritica = true; this.caes.cota.estado = 'crítica'; this.verificarCota().catch(() => {}); }
        ct.falhas++; throw err;
      });
      return tentar(0).then((r) => { if (modo === 'readwrite' && ++this._gravacoes % 40 === 0) this.verificarCota().catch(() => {}); return r; });
    }

    /* ═════════════ 3. CORRUPÇÃO ═════════════ */
    _suspeita(err) {
      this.suspeitasCorrupcao++; this.caes.corrupcao.estado = 'suspeita (' + this.suspeitasCorrupcao + '/3)';
      this.log('corrupcao', 'erro estrutural ao ler (' + err.name + ': ' + err.message + ') — suspeita ' + this.suspeitasCorrupcao + '/3', 'aviso');
      if (this.suspeitasCorrupcao >= 3 && !this._reconstruindo) { this.suspeitasCorrupcao = 0; this.reconstruir({ automatico: true }).catch(() => {}); }
    }
    /** lê tudo o que for legível, apaga o banco, recria a estrutura e regrava. opc.semDados: apaga mesmo sem conseguir ler (só com confirmação na UI). */
    async reconstruir(opc) {
      opc = opc || {}; if (this._reconstruindo) return this._reconstruindo; const cc = this.caes.corrupcao;
      this._reconstruindo = (async () => {
        cc.estado = 'reconstruindo'; this.log('corrupcao', 'AUDITORIA: início da reconstrução do banco ' + this.nome + (opc.automatico ? ' (automática)' : ' (pedida na tela)'), 'aviso');
        const salvo = {}; let lidos = 0, ilegiveis = [];
        try {
          const db = await this.conexao();
          for (const s of [...db.objectStoreNames]) {
            try { salvo[s] = await new Promise((ok, ko) => { const r = db.transaction(s, 'readonly').objectStore(s).getAll(); r.onsuccess = () => ok(r.result || []); r.onerror = () => ko(r.error); }); lidos += salvo[s].length; }
            catch (e) { ilegiveis.push(s); this.log('corrupcao', 'AUDITORIA: store "' + s + '" ilegível (' + e.name + ')', 'erro'); }
          }
        } catch (e) { ilegiveis.push('(conexão)'); }
        if (!lidos && !opc.semDados) { cc.estado = 'não reconstruído (nada legível)'; this.log('corrupcao', 'AUDITORIA: nada pôde ser lido — o banco NÃO foi apagado; use "Reconstruir banco" no Monitor se quiser recriá-lo vazio', 'erro'); throw new Error('nada legível'); }
        this.descartarConexao('reconstrução');
        await new Promise((ok) => { const r = indexedDB.deleteDatabase(this.nome); r.onsuccess = ok; r.onerror = ok; r.onblocked = () => { this._postar({ tipo: 'fechar-conexoes' }); }; });
        this.log('corrupcao', 'AUDITORIA: banco apagado; recriando a estrutura do zero', 'aviso');
        const db2 = await this.conexao(); let gravados = 0;
        for (const s of Object.keys(salvo)) {
          if (!db2.objectStoreNames.contains(s)) continue;
          await new Promise((ok) => { const t = db2.transaction(s, 'readwrite'), st = t.objectStore(s); salvo[s].forEach((v) => { try { if (st.keyPath) st.put(v); } catch (e) { /* registro inválido fica de fora */ } }); t.oncomplete = ok; t.onerror = ok; t.onabort = ok; });
          gravados += salvo[s].length;
        }
        cc.reconstrucoes++; cc.estado = 'ok';
        this.log('corrupcao', 'AUDITORIA: reconstrução concluída — ' + gravados + ' registro(s) regravado(s)' + (ilegiveis.length ? '; ilegíveis: ' + ilegiveis.join(', ') : ''), 'aviso');
        return { gravados, ilegiveis };
      })();
      try { return await this._reconstruindo; } finally { this._reconstruindo = null; }
    }

    /* ═════════════ 4. COTA ═════════════ */
    async verificarCota() {
      const nav = typeof navigator !== 'undefined' ? navigator : null; if (!nav || !nav.storage || !nav.storage.estimate) { this.caes.cota.estado = 'indisponível neste navegador'; return null; }
      const e = await nav.storage.estimate(), pct = e.quota ? e.usage / e.quota : 0;
      let persistido = null; try { persistido = nav.storage.persisted ? await nav.storage.persisted() : null; } catch (er) { /* ignora */ }
      this.cota = { usage: e.usage || 0, quota: e.quota || 0, pct, detalhes: e.usageDetails || null, persistido, em: Date.now() };
      const c = this.caes.cota, antes = this.cotaCritica; this.cotaCritica = pct >= this.LIMITE_COTA; c.estado = this.cotaCritica ? 'crítica (' + Math.round(pct * 100) + ' %)' : 'ok (' + (pct * 100).toFixed(1) + ' %)';
      if (this.cotaCritica && !antes) { c.avisos++; this.log('cota', 'uso em ' + Math.round(pct * 100) + ' % da cota — blocos do mapa passam a ser gravados comprimidos e gravações não essenciais ficam em RAM', 'aviso'); this.notificar(Object.assign(new Error('Uso do armazenamento em ' + Math.round(pct * 100) + '% da cota'), { name: 'QuotaWarning' }), 'cota de armazenamento', AMIGAVEL.cota, { recuperavel: true }); }
      if (!this.cotaCritica && antes) this.log('cota', 'uso voltou abaixo de 90 %');
      return this.cota;
    }
    async pedirPersistencia() { try { if (navigator.storage && navigator.storage.persist && !(await navigator.storage.persisted())) { const ok = await navigator.storage.persist(); this.log('cota', ok ? 'armazenamento persistente concedido (o navegador não apaga o banco sob pressão de espaço)' : 'o navegador não concedeu armazenamento persistente (normal fora de sites instalados/favoritados)'); } } catch (e) { /* ignora */ } }
    /** gzip de um texto → Uint8Array (CompressionStream); null se indisponível */
    static async comprimir(texto) { if (typeof CompressionStream === 'undefined') return null; const s = new Blob([texto]).stream().pipeThrough(new CompressionStream('gzip')); return new Uint8Array(await new Response(s).arrayBuffer()); }
    static async descomprimir(bytes) { const s = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip')); return await new Response(s).text(); }

    /* ═════════════ 5. CONTINGÊNCIA ═════════════ */
    _entrarContingencia(err) {
      this.isDatabaseOperational = false; const c = this.caes.contingencia; if (c.estado === 'ativo') return; c.estado = 'ativo';
      this.log('contingencia', 'banco indisponível (' + (err && err.name) + ': ' + (err && err.message) + ') — gravações seguem em memória; nova tentativa a cada 15 s', 'erro');
      clearInterval(this._tRecup); this._tRecup = setInterval(() => { if (!this.db && !this._abrindo) this.conexao().catch(() => {}); }, 15000);
    }
    _executarContingencia(stores, modo, fn) {
      const c = this.caes.contingencia; if (modo === 'readwrite') c.gravacoes++;
      return new Promise((resolve, reject) => { const t = this.fallback.transacao(stores, modo); let r; t.oncomplete = () => { if (modo === 'readwrite') this._salvarFallbackLocal(); resolve(r); }; t.onabort = () => reject(new Error('Transação simulada abortada')); Promise.resolve(fn(t)).then((x) => { r = x; }, reject); });
    }
    _salvarFallbackLocal() { try { const s = JSON.stringify(this.fallback.fila.slice(-2000)); if (s.length < 2.5e6) localStorage.setItem('catalogo_idb_contingencia', s); else localStorage.removeItem('catalogo_idb_contingencia'); } catch (e) { /* localStorage cheio: fica só em memória */ } }
    _restaurarFallbackLocal() { try { const s = localStorage.getItem('catalogo_idb_contingencia'); if (s) { const f = JSON.parse(s); if (Array.isArray(f) && f.length) { this.fallback.fila = f; f.forEach((o) => { if (o.op === 'put') this.fallback.store(o.store).set(o.k, o.v); }); this.log('contingencia', f.length + ' gravação(ões) da contingência anterior recuperada(s) do localStorage — serão regravadas'); } } } catch (e) { /* ignora */ } }
    async _regravarContingencia() {
      const fila = this.fallback.fila.splice(0); if (!fila.length || !this.db) return; const db = this.db, c = this.caes.contingencia;
      const nomes = [...new Set(fila.map((o) => o.store))].filter((s) => db.objectStoreNames.contains(s)); if (!nomes.length) return;
      try {
        await new Promise((ok, ko) => { const t = db.transaction(nomes, 'readwrite'); fila.forEach((o) => { if (!nomes.includes(o.store)) return; const st = t.objectStore(o.store); if (o.op === 'put') { if (st.keyPath) st.put(o.v); else st.put(o.v, o.k); } else if (o.op === 'delete') st.delete(o.k); else if (o.op === 'clear') st.clear(); }); t.oncomplete = ok; t.onerror = () => ko(t.error); t.onabort = () => ko(t.error); });
        c.regravadas += fila.length; this.log('contingencia', fila.length + ' gravação(ões) feitas durante a contingência regravadas no IndexedDB'); try { localStorage.removeItem('catalogo_idb_contingencia'); } catch (e) { /* ignora */ }
      } catch (e) { this.fallback.fila = fila.concat(this.fallback.fila); this.log('contingencia', 'falha ao regravar o pendente (' + (e && e.message) + ') — nova tentativa depois', 'erro'); }
    }
  }
  ResilientIndexedDBWatchdog.AMIGAVEL = AMIGAVEL;
  ResilientIndexedDBWatchdog.classificar = classificar;
  ResilientIndexedDBWatchdog.MemoriaFallback = MemoriaFallback;
  window.ResilientIndexedDBWatchdog = ResilientIndexedDBWatchdog;
})();
