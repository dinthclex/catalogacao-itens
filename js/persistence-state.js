/* =====================================================================================================================
 * [217ª] PersistenceStateManager — estado em RAM + gravação adiada, em lote e só dos BLOCOS (chunks) que mudaram.
 *
 * Pedido (resumo): "o salvamento imediato de qualquer alteração no IndexedDB está gerando gargalos severos de até dezenas de
 * segundos na renderização 2D/3D [...] para evitar coisas como '[DB] tx(maps, readwrite) [saveMap(exemplo-arranha-ceu-213)]
 * concluída em 6152ms'". Requisitos: (1) estado em memória (`activeState`) lido/escrito de forma síncrona; (2) debounce de
 * 3 a 5 s, reiniciado a cada alteração, e uma ÚNICA transação em lote quando a pessoa para; (3) mapa dividido em blocos
 * regionais com `isDirty`, gravando só os sujos; (4) `beforeunload`/`pagehide` + botão "Salvar Projeto" forçando a gravação;
 * (5) o ASCIIMapParser/TextDataBridge lendo e alimentando o estado em RAM.
 *
 * POR QUE ERA LENTO (medido no exemplo do arranha-céu, ~8,4 MB de JSON: 7724 objetos, 1351 paredes, 525 portas):
 *   - cada gravação fazia `store.put(mapaInteiro)`: o navegador precisa fazer o "structured clone" dos ~8 MB NA THREAD PRINCIPAL
 *     (é síncrono dentro do `put`) e depois escrever tudo no disco, mesmo que só uma porta tenha mudado;
 *   - antes do `put`, a "assinatura" da 184ª (`JSON.stringify` do mapa inteiro, também síncrono) — mais ~8 MB por gravação;
 *   - transações readwrite na mesma store entram em FILA: a 2ª gravação espera a 1ª, e o tempo de "concluída em 6152ms" é
 *     fila + clone + disco. Enquanto isso o quadro 2D/3D fica preso atrás do clone/stringify.
 *
 * COMO FICA:
 *   1. ESTADO EM RAM. `activeState` (Map id → objeto do mapa) é a fonte da verdade durante a sessão. O 2D, o 3D, os grafos
 *      (elétrico, hidráulico, rede) e os scripts já mexem direto nesses objetos; `DB.getMap`/`getAllMaps` leem daqui (nada de
 *      disco). Ler/escrever é uma atribuição de propriedade — nanossegundos.
 *   2. DEBOUNCE DE VERDADE. Cada `DB.saveMap` só marca "este mapa tem mudança" e (re)arma um timer (padrão 3 s, configurável em
 *      Configurações › ⏱️ Velocidade de salvamento). Nova alteração antes de vencer → o timer recomeça. Para não ficar sem
 *      gravar numa edição contínua (arrastar por um minuto), há um teto (`maxEsperaMs`, 20 s) desde a 1ª mudança pendente.
 *   3. BLOCOS (CHUNKS) COM isDirty. Toda lista grande do mapa (objects, walls, portas, cabos, pcCabos…: arrays de objetos com
 *      ≥ 16 elementos) é repartida em blocos: coleção × andar × célula de 16 m × faixa de altura de 12 m (o prédio de 80 andares
 *      vira várias fatias empilhadas), no máximo 256 elementos por bloco. Cada bloco vira UM registro na store `mapChunks`; o
 *      resto do mapa (nome, camadas, elétrica, bounds…) fica num registro "meta" pequeno na store `maps`.
 *      Na hora de gravar, o gerenciador remonta os blocos e compara a impressão digital (hash duplo de 64 bits do JSON) de cada
 *      um com a do disco — em fatias de até ~8 ms em `requestIdleCallback`, para nunca segurar um quadro. Só os blocos com
 *      impressão diferente ficam `isDirty = true` e entram na transação; os demais são ignorados. Após o `oncomplete`, a flag
 *      volta a `false` e a impressão nova vira a referência. Mover uma porta = regravar 1 bloco de alguns KB (+ o meta).
 *   4. UMA TRANSAÇÃO. Todos os blocos sujos + meta + exclusões de blocos que ficaram vazios vão numa só transação
 *      (`maps` + `mapChunks`, durabilidade "relaxed" onde existe). Menos transações é o que mais pesa no IndexedDB
 *      (ver pesquisa, seção 30).
 *   5. SEGURANÇA. `pagehide`, `visibilitychange` → hidden e `beforeunload` forçam a gravação imediata (sem debounce, sem fatiar);
 *      o botão "💾 Salvar Projeto" nos cabeçalhos e Ctrl+S fazem o mesmo. O `beforeunload` só pede confirmação ao navegador se
 *      ainda houver gravação pendente.
 *
 * ORDEM DOS ELEMENTOS. A ordem das listas importa (ordem de desenho, z-order). Cada elemento ganha um número de ordem estável
 * (WeakMap, não vai para o objeto), gravado junto no bloco; ao carregar, os blocos são juntados e ordenados por ele. Excluir um
 * elemento não renumera os outros (os blocos vizinhos continuam limpos); inserir no meio usa o ponto médio entre os vizinhos.
 *
 * COMPATIBILIDADE. Mapas no formato antigo (registro único) são lidos normalmente e convertidos para blocos na 1ª gravação
 * (essa 1ª gravação ainda é grande, uma vez só). Exportar/importar backup não muda: usa o mapa remontado da RAM.
 * JavaScript global, sem dependências, funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';

  /* ---------- impressão digital barata: dois hashes de 32 bits (FNV-1a e djb2) + tamanho ---------- */
  function hashTexto(s) {
    let h1 = 0x811c9dc5, h2 = 5381;
    for (let i = 0, n = s.length; i < n; i++) {
      const c = s.charCodeAt(i);
      h1 ^= c; h1 = Math.imul(h1, 16777619);
      h2 = (Math.imul(h2, 33) + c) | 0;
    }
    return (h1 >>> 0).toString(36) + '.' + (h2 >>> 0).toString(36) + '.' + s.length.toString(36);
  }
  function impressao(v) {
    let s;
    try { s = JSON.stringify(v); } catch (e) { return null; }   /* ciclo/erro: sem impressão = sempre sujo */
    return s == null ? 'u' : hashTexto(s);
  }
  const agora = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());
  /** espera um momento ocioso (ou ~1 quadro) — usado para fatiar a comparação dos blocos */
  function ocioso() {
    return new Promise((res) => {
      if (typeof requestIdleCallback === 'function') requestIdleCallback((d) => res(d), { timeout: 120 });
      else setTimeout(() => res(null), 16);
    });
  }

  /** Um bloco regional lógico de UMA coleção de UM mapa (o registro dele na store `mapChunks`). */
  class MapChunk {
    constructor(key, mapId, col) {
      this.key = key; this.mapId = mapId; this.col = col;
      this.hash = null;        /* impressão do que está no disco (null = desconhecida → grava) */
      this.isDirty = false;    /* marcado na comparação (ou por marcarSujo); limpo após a transação concluir */
      this.n = 0;              /* elementos no bloco (só estatística) */
    }
  }

  class PersistenceStateManager {
    /** @param {object} io  funções do db.js: { tx, reqToPromise, STORES, onErro } */
    constructor(io) {
      this.io = io || {};
      this.activeState = new Map();      /* id do mapa → objeto do mapa (a fonte da verdade em RAM) */
      this.chunks = new Map();           /* id do mapa → Map(chave → MapChunk) */
      this.metaHash = new Map();         /* id do mapa → impressão do registro meta no disco */
      this.formatoAntigo = new Set();    /* mapas lidos do formato de registro único (convertem na 1ª gravação) */
      this._ordem = new WeakMap();       /* elemento → número de ordem estável */
      this._pend = new Map();            /* id → { timer, primeiraEm, silencioso, esperando:[{resolve,reject}] } */
      this._rodando = new Map();         /* id → Promise do ciclo em andamento */
      this._falhas = new Map();          /* [235ª] falhas seguidas de gravação por mapa (espera crescente da nova tentativa) */
      this._repetir = new Set();         /* mudou durante o ciclo → roda de novo ao terminar */
      this.debounceMs = 3000;            /* (2) atraso de inatividade antes de gravar */
      this.maxEsperaMs = 20000;          /* teto: grava mesmo com edição contínua */
      this.CELULA_M = 16;                /* (3) lado da célula regional (m) */
      this.FAIXA_ALTURA_M = 12;          /* (3) fatia vertical (≈ 4 andares) — prédio alto vira blocos empilhados */
      this.MAX_ITENS = 256;              /* (3) elementos por bloco */
      this.MIN_COLECAO = 16;             /* listas menores ficam no registro meta */
      this.FATIA_MS = 8;                 /* tempo máximo de comparação por fatia ociosa */
      this.ultimoCiclo = null;           /* estatística do último salvamento (monitor/console/testes) */
      this.ouvintes = new Set();         /* fn(evento, dados) — 'pendente' | 'gravado' | 'erro' */
    }

    /* ======================================== (1) ESTADO EM MEMÓRIA ======================================== */
    /** mapa em RAM (mesmo objeto que o 2D/3D usam) — leitura síncrona */
    mapa(id) { return this.activeState.get(id) || null; }
    /** registra/atualiza o mapa em RAM (síncrono). Devolve o objeto guardado. */
    definirMapa(rec) { if (rec && rec.id) this.activeState.set(rec.id, rec); return rec; }
    temPendencias() { return this._pend.size > 0 || this._rodando.size > 0; }
    on(fn) { this.ouvintes.add(fn); return () => this.ouvintes.delete(fn); }
    _emitir(ev, dados) { this.ouvintes.forEach((fn) => { try { fn(ev, dados); } catch (e) { /* ouvinte nunca derruba a gravação */ } }); }

    /** Dica explícita (opcional): este elemento mudou. Marca o bloco dele como sujo na hora (a comparação acharia de qualquer jeito). */
    marcarSujo(mapId, col, el) {
      const map = this.activeState.get(mapId), mc = this.chunks.get(mapId); if (!map || !mc || !el) return;
      const base = mapId + '|' + col + '|' + this._regiao(el);
      mc.forEach((ch, k) => { if (k === base || k.startsWith(base + '#')) ch.isDirty = true; });
    }

    /* ======================================== (3) BLOCOS REGIONAIS ======================================== */
    _regiao(e) {
      const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
      const p0 = (a) => (Array.isArray(a) && a.length && a[0] && typeof a[0] === 'object' ? a[0] : null);
      let x = num(e.x), y = num(e.y);
      if (x == null) { x = num(e.x1); y = num(e.y1); }
      if (x == null) { const p = p0(e.pontos) || p0(e.points) || p0(e.pts) || p0(e.caminho); if (p) { x = num(p.x); y = num(p.y != null ? p.y : p.z); } }
      if (x == null || y == null) return '_';
      const piso = Number.isFinite(e.piso) ? e.piso : 0;
      const alt = num(e.elevacao) != null ? e.elevacao : (num(e.elevacaoBase) != null ? e.elevacaoBase : (num(e.y3d) || 0));
      return piso + '|' + Math.floor(x / this.CELULA_M) + ',' + Math.floor(y / this.CELULA_M) + '|' + Math.floor(alt / this.FAIXA_ALTURA_M);
    }
    _ehColecao(v) {
      if (!Array.isArray(v) || v.length < this.MIN_COLECAO) return false;
      for (let i = 0; i < v.length; i++) { const e = v[i]; if (!e || typeof e !== 'object' || Array.isArray(e)) return false; }
      return true;
    }
    /** número de ordem estável para cada elemento da lista (ver cabeçalho, "ORDEM DOS ELEMENTOS") */
    _ordens(lista) {
      const n = lista.length, ords = new Array(n);
      for (let i = 0; i < n; i++) { const o = this._ordem.get(lista[i]); ords[i] = typeof o === 'number' ? o : null; }
      const prox = new Int32Array(n + 1); prox[n] = -1;
      for (let i = n - 1; i >= 0; i--) prox[i] = ords[i] != null ? i : prox[i + 1];
      let ultimo = -Infinity, renumerar = false;
      for (let i = 0; i < n && !renumerar; i++) {
        let o = ords[i];
        if (o == null || !(o > ultimo)) {
          let j = prox[i + 1], passos = 0, nx = null;
          while (j !== -1 && passos++ < 64) { if (ords[j] > ultimo) { nx = ords[j]; break; } j = prox[j + 1]; }
          if (nx != null) {
            if (ultimo === -Infinity) o = nx - 1;
            else if (nx - ultimo < 1e-6) renumerar = true;   /* sem espaço entre os vizinhos: renumera a lista (1 vez) */
            else o = ultimo + (nx - ultimo) / 2;             /* inserido no meio: ponto médio, vizinhos intactos */
          } else o = ultimo === -Infinity ? 1 : Math.floor(ultimo) + 1;
          if (!renumerar) { ords[i] = o; this._ordem.set(lista[i], o); }
        }
        ultimo = o;
      }
      if (renumerar) for (let i = 0; i < n; i++) { ords[i] = i + 1; this._ordem.set(lista[i], i + 1); }
      return ords;
    }
    /** Separa o mapa em { meta, cols, blocos: Map(chave → {col, itens:[[ordem, elemento], ...]}) }. Só percorre — barato. */
    _montarBlocos(map) {
      const meta = {}, cols = [], blocos = new Map();
      Object.keys(map).forEach((k) => {
        const v = map[k];
        if (k === 'id' || !this._ehColecao(v)) { meta[k] = v; return; }
        cols.push(k);
        const ords = this._ordens(v), contagem = new Map();
        for (let i = 0; i < v.length; i++) {
          const base = map.id + '|' + k + '|' + this._regiao(v[i]);
          const c = contagem.get(base) || 0; contagem.set(base, c + 1);
          const chave = base + '#' + Math.floor(c / this.MAX_ITENS);
          let b = blocos.get(chave); if (!b) { b = { col: k, itens: [] }; blocos.set(chave, b); }
          b.itens.push([ords[i], v[i]]);
        }
      });
      meta.id = map.id;
      return { meta, cols, blocos };
    }

    /* ======================================== carga (uma vez, ao abrir o app) ======================================== */
    /** Lê `maps` + `mapChunks` numa transação de leitura e remonta tudo em RAM. Devolve Map(id → mapa). */
    async carregarTudo() {
      const { tx, reqToPromise, STORES, openDB } = this.io;
      const db = await openDB();
      const comBlocos = db.objectStoreNames.contains(STORES.mapChunks);
      /* [279ª] "quando há muitos mapas para serem carregados, fica a mensagem 'Abrindo banco de dados (0s/8s)' e ela não varia — deve haver
         alguma barra indicando que algo está sendo carregado": os blocos dos mapas eram lidos num único getAll() (o navegador ficava parado
         remontando tudo de uma vez, sem a barra andar). Agora vêm em LOTES de 250 blocos, cada lote numa transação, com uma pausa entre eles
         para a tela respirar, e a barra de inicialização mostra "Carregando os mapas… N de M" (window.BootProgresso). */
      const prog = (f, txt) => { try { if (window.BootProgresso) window.BootProgresso.etapa(txt, f); } catch (e) { /* ignora */ } };
      const [metas, total] = await tx(comBlocos ? [STORES.maps, STORES.mapChunks] : [STORES.maps], 'readonly', (t) => Promise.all([
        reqToPromise(t.objectStore(STORES.maps).getAll()),
        comBlocos ? reqToPromise(t.objectStore(STORES.mapChunks).count()) : Promise.resolve(0),
      ]), 'carga inicial de maps');
      const regs = [];
      if (comBlocos && total > 0) {
        const LOTE = 250; let ultimo = null;
        prog(0, 'Carregando os mapas… (' + (metas || []).length + ' mapa(s), ' + total + ' bloco(s))');
        for (;;) {
          const faixa = ultimo == null ? null : IDBKeyRange.lowerBound(ultimo, true);
          const lote = await tx([STORES.mapChunks], 'readonly', (t) => reqToPromise(t.objectStore(STORES.mapChunks).getAll(faixa, LOTE)), 'carga inicial de blocos');
          if (!lote || !lote.length) break;
          for (const r of lote) regs.push(r);
          ultimo = lote[lote.length - 1].k;
          prog(Math.min(1, regs.length / total), 'Carregando os mapas… ' + regs.length + ' de ' + total + ' blocos');
          if (lote.length < LOTE) break;
          await new Promise((r) => setTimeout(r, 0));
        }
      }
      /* [235ª] blocos gravados comprimidos (cota crítica) → descomprime antes de remontar */
      if (regs && regs.some((r) => r && r.z && !r.itens) && window.ResilientIndexedDBWatchdog) {
        for (const r of regs) { if (r && r.z && !r.itens) { try { r.itens = JSON.parse(await window.ResilientIndexedDBWatchdog.descomprimir(r.z)); } catch (e) { console.error('[Persistência] bloco comprimido ilegível: ' + r.k, e); r.itens = []; } } }
      }
      const porMapa = new Map();
      (regs || []).forEach((r) => { let l = porMapa.get(r.mapId); if (!l) porMapa.set(r.mapId, (l = [])); l.push(r); });
      const saida = new Map();
      (metas || []).forEach((rec) => {
        const mapa = this._remontar(rec, porMapa.get(rec.id) || []);
        this.activeState.set(mapa.id, mapa); saida.set(mapa.id, mapa);
      });
      try { if (window.BootProgresso) window.BootProgresso.fim('Mapas carregados (' + (metas || []).length + ').'); } catch (e) { /* ignora */ }
      return saida;
    }
    _remontar(rec, regs) {
      const man = rec.__chunks;
      if (!man) { this.formatoAntigo.add(rec.id); return rec; }
      const { __chunks, ...mapa } = rec;
      const mc = new Map(), porCol = new Map();
      regs.forEach((r) => {
        const ch = new MapChunk(r.k, rec.id, r.col); ch.hash = r.h || null; ch.n = (r.itens || []).length; mc.set(r.k, ch);
        let l = porCol.get(r.col); if (!l) porCol.set(r.col, (l = [])); (r.itens || []).forEach((par) => l.push(par));
      });
      (man.cols || []).forEach((col) => {
        const pares = (porCol.get(col) || []).sort((a, b) => a[0] - b[0]);
        mapa[col] = pares.map((p) => { if (p[1] && typeof p[1] === 'object') this._ordem.set(p[1], p[0]); return p[1]; });
      });
      this.chunks.set(rec.id, mc);
      this.metaHash.set(rec.id, man.h || null);
      return mapa;
    }

    /* ======================================== (2) DEBOUNCE ======================================== */
    /** Chamado por DB.saveMap: o mapa (já em RAM) mudou. Reinicia o timer de inatividade. Devolve Promise da gravação. */
    agendar(id, opc) {
      opc = opc || {};
      let p = this._pend.get(id);
      const t = Date.now();
      if (!p) { p = { timer: null, primeiraEm: t, silencioso: !!opc.silencioso, esperando: [] }; this._pend.set(id, p); this._emitir('pendente', { id }); }
      else p.silencioso = p.silencioso && !!opc.silencioso;
      clearTimeout(p.timer);
      const espera = Math.max(0, Math.min(this.debounceMs, p.primeiraEm + this.maxEsperaMs - t));
      p.timer = setTimeout(() => this._vencer(id), espera);
      return new Promise((resolve, reject) => p.esperando.push({ resolve, reject }));
    }
    _vencer(id, sincrono) {
      const p = this._pend.get(id); if (!p) return Promise.resolve(null);
      if (this._rodando.has(id)) { this._repetir.add(id); return this._rodando.get(id); }
      this._pend.delete(id); clearTimeout(p.timer);
      const prom = this._ciclo(id, { sincrono: !!sincrono, silencioso: p.silencioso })
        .then((r) => { this._falhas.delete(id); p.esperando.forEach((w) => w.resolve(r)); return r; },
              (e) => {
                p.esperando.forEach((w) => w.reject(e)); this._emitir('erro', { id, erro: e });
                /* [235ª] cão de guarda: a gravação falhou (prazo estourado, conexão fechando, disco) → os blocos continuam sujos (a impressão
                 * gravada não mudou) e o mapa volta para a fila com espera crescente (2 s, 5 s, 15 s, 30 s…) — nada se perde. */
                const n = (this._falhas.get(id) || 0) + 1; this._falhas.set(id, n);
                if (this.activeState.has(id) && n <= 20) setTimeout(() => { if (!this._pend.has(id) && !this._rodando.has(id)) this.agendar(id, { silencioso: p.silencioso }).catch(() => {}); }, [2000, 5000, 15000][n - 1] || 30000);
                throw e;
              })
        .finally(() => {
          this._rodando.delete(id);
          if (this._repetir.delete(id) && !this._pend.has(id)) this.agendar(id, { silencioso: p.silencioso }).catch(() => {});
        });
      this._rodando.set(id, prom);
      prom.catch(() => {});
      return prom;
    }

    /* ======================================== (4) GATILHOS DE SEGURANÇA ======================================== */
    /** Grava AGORA tudo que estiver pendente (ignora o debounce, compara sem fatiar). `motivo` só vai para o log. */
    salvarAgora(motivo) {
      const ids = new Set([...this._pend.keys()]);
      const espera = [...this._rodando.values()];
      this._pend.forEach((p, id) => { clearTimeout(p.timer); });
      const ps = [...ids].map((id) => {
        if (this._rodando.has(id)) { this._repetir.add(id); return this._rodando.get(id).catch(() => null).then(() => this._vencer(id, true)); }
        return this._vencer(id, true);
      });
      if (ps.length) console.log('[Persistência] gravação forçada (' + (motivo || 'manual') + '): ' + ps.length + ' mapa(s)');
      return Promise.all(ps.concat(espera)).then((r) => r);
    }
    /** Gravação imediata de UM mapa (importação/backup): ignora o debounce e espera a transação. */
    salvarImediato(rec, opc) {
      this.definirMapa(rec);
      const p = this._pend.get(rec.id);
      if (!p) this._pend.set(rec.id, { timer: null, primeiraEm: Date.now(), silencioso: !!(opc && opc.silencioso), esperando: [] });
      if (this._rodando.has(rec.id)) { this._repetir.add(rec.id); return this._rodando.get(rec.id).catch(() => null).then(() => this._vencer(rec.id, true)); }
      return this._vencer(rec.id, true);
    }
    /** liga pagehide / visibilitychange / beforeunload / Ctrl+S */
    instalarGatilhos() {
      if (this._gatilhos || typeof window === 'undefined') return; this._gatilhos = true;
      window.addEventListener('pagehide', () => { this.salvarAgora('pagehide'); });
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') this.salvarAgora('aba oculta'); });
      window.addEventListener('beforeunload', (e) => {
        if (!this.temPendencias()) return;
        this.salvarAgora('beforeunload');
        e.preventDefault(); e.returnValue = '';   /* o navegador pergunta "sair?" só se ainda havia algo para gravar */
      });
      document.addEventListener('keydown', (e) => {
        if (document.querySelector('.pt376')) return;   /* [376ª] no programa de pintura, Ctrl+S salva o desenho */
        if ((e.ctrlKey || e.metaKey) && !e.altKey && (e.key === 's' || e.key === 'S')) { e.preventDefault(); this.salvarProjeto(); }
      }, true);
    }
    /** botão "💾 Salvar Projeto" (e Ctrl+S): força a gravação e avisa o resultado */
    salvarProjeto() {
      const T = window.Utils && Utils.toast ? Utils.toast.bind(Utils) : () => {};
      const tinha = this.temPendencias();
      return this.salvarAgora('Salvar Projeto').then((rs) => {
        const blocos = (rs || []).reduce((s, r) => s + ((r && r.blocosGravados) || 0), 0);
        T(tinha ? '💾 Projeto salvo — ' + blocos + ' bloco(s) alterado(s) gravado(s).' : '💾 Nada pendente — o projeto já estava salvo.', { type: 'ok', duration: 2200 });
        return rs;
      }, (e) => { T('⚠️ Falha ao salvar o projeto: ' + (e && e.message || e), { type: 'danger', duration: 5000 }); throw e; });
    }

    /* ======================================== ciclo de gravação ======================================== */
    /** Compara os blocos (fatiado em momentos ociosos, a não ser `sincrono`) e grava só os sujos numa ÚNICA transação. */
    async _ciclo(id, opc) {
      const t0 = agora();
      const map = this.activeState.get(id);
      if (!map) return { id, blocosGravados: 0 };
      let mc = this.chunks.get(id); if (!mc) { mc = new Map(); this.chunks.set(id, mc); }
      const { meta, cols, blocos } = this._montarBlocos(map);
      /* 1ª passada (fatiada): quem mudou? */
      const candidatos = [];
      let fatia = agora();
      for (const [k, b] of blocos) {
        const ch = mc.get(k);
        if (!ch || ch.hash == null || ch.isDirty || ch.col !== b.col) { candidatos.push(k); }
        else if (impressao(b.itens) !== ch.hash) candidatos.push(k);
        if (!opc.sincrono && agora() - fatia > this.FATIA_MS) { await ocioso(); fatia = agora(); }
      }
      const remover = [...mc.keys()].filter((k) => !blocos.has(k));
      const { atualizadoEm, ...metaSemCarimbo } = meta;
      metaSemCarimbo.__cols = cols;
      const hMeta = impressao(metaSemCarimbo);
      const metaMudou = this.formatoAntigo.has(id) || hMeta == null || hMeta !== this.metaHash.get(id);
      if (!candidatos.length && !remover.length && !metaMudou) {
        this.ultimoCiclo = { id, ms: Math.round(agora() - t0), blocos: blocos.size, blocosGravados: 0, removidos: 0, meta: false };
        return this.ultimoCiclo;
      }
      /* 2ª passada (síncrona, DENTRO da transação): reimprime cada candidato e grava na mesma hora — o que é gravado é
       * exatamente o que foi impresso (nenhuma mudança cabe entre um e outro). */
      const { tx, reqToPromise, STORES } = this.io;
      const novos = new Map(); let bytes = 0;
      /* [235ª] cão de guarda da cota: com o uso ≥ 90 % os blocos são comprimidos (gzip) ANTES da transação (a compressão é assíncrona e a
       * transação não pode esperar); dentro dela só se usa o comprimido se a impressão ainda for a mesma. */
      const W = window.ResilientIndexedDBWatchdog, wd = window.DBWatchdog, zip = new Map();
      if (wd && wd.cotaCritica && W && typeof CompressionStream !== 'undefined') {
        for (const k of candidatos) { const b = blocos.get(k); let s0 = null; try { s0 = JSON.stringify(b.itens); } catch (e) { s0 = null; } if (s0 && s0.length > 2048) { try { zip.set(k, { h: hashTexto(s0), z: await W.comprimir(s0) }); } catch (e) { /* grava sem comprimir */ } } }
      }
      const rotulo = 'salvarMapa(' + id + '): ' + candidatos.length + '/' + blocos.size + ' bloco(s)' + (remover.length ? ', −' + remover.length : '');
      /* [243ª] o mapa foi excluído enquanto este ciclo esperava um momento ocioso: não grava (antes ele voltava a aparecer na lista) */
      if (this.activeState.get(id) !== map || (window.DB && DB.mapaExcluido && DB.mapaExcluido(id))) return { id, blocosGravados: 0, excluido: true };
      await tx([STORES.maps, STORES.mapChunks], 'readwrite', (t) => {
        const sm = t.objectStore(STORES.maps), sc = t.objectStore(STORES.mapChunks), ps = [];
        candidatos.forEach((k) => {
          const b = blocos.get(k); let s = null; try { s = JSON.stringify(b.itens); } catch (e) { s = null; }
          const h = s == null ? null : hashTexto(s); bytes += s ? s.length : 0;
          const antigo = mc.get(k), marcado = !!(antigo && antigo.isDirty);
          if (h != null && antigo && antigo.hash === h && !marcado && antigo.col === b.col) return;   /* voltou a ficar igual ao disco */
          const ch = antigo || new MapChunk(k, id, b.col); ch.col = b.col; ch.isDirty = true; ch.n = b.itens.length;
          novos.set(k, { ch, h });
          const zz = zip.get(k);
          ps.push(reqToPromise(sc.put(zz && zz.z && zz.h === h ? { k, mapId: id, col: b.col, h, z: zz.z, n: b.itens.length } : { k, mapId: id, col: b.col, h, itens: b.itens })));
        });
        remover.forEach((k) => ps.push(reqToPromise(sc.delete(k))));
        const recMeta = Object.assign({}, meta, { __chunks: { v: 1, cols, h: hMeta, blocos: blocos.size } });
        ps.push(reqToPromise(sm.put(recMeta)));
        return Promise.all(ps);
      }, rotulo, { silencioso: !!opc.silencioso, durabilidade: 'relaxed', lote: true });
      /* sucesso: limpa as flags e guarda as impressões novas */
      novos.forEach(({ ch, h }, k) => { ch.hash = h; ch.isDirty = false; mc.set(k, ch); });
      remover.forEach((k) => mc.delete(k));
      this.metaHash.set(id, hMeta); this.formatoAntigo.delete(id);
      this.ultimoCiclo = { id, ms: Math.round(agora() - t0), blocos: blocos.size, blocosGravados: novos.size, removidos: remover.length, meta: true, bytes };
      this._emitir('gravado', this.ultimoCiclo);
      return this.ultimoCiclo;
    }

    /** remove o mapa da RAM e devolve as chaves de blocos (para o deleteMap apagar do disco na mesma transação) */
    esquecer(id) {
      const p = this._pend.get(id); if (p) { clearTimeout(p.timer); this._pend.delete(id); p.esperando.forEach((w) => w.resolve(null)); }
      const ks = [...((this.chunks.get(id) || new Map()).keys())];
      this.activeState.delete(id); this.chunks.delete(id); this.metaHash.delete(id); this.formatoAntigo.delete(id);
      return ks;
    }

    /* (5) atalhos para o ASCIIMapParser/TextDataBridge e outros leitores: tudo síncrono, em RAM */
    mapaAtivo() {
      try { if (window.MapView && MapView._map && this.activeState.get(MapView._map.id)) return this.activeState.get(MapView._map.id); } catch (e) { /* ignora */ }
      try { if (window.MapView && MapView._map) return MapView._map; } catch (e) { /* ignora */ }
      return null;
    }
  }

  PersistenceStateManager.MapChunk = MapChunk;
  PersistenceStateManager.hashTexto = hashTexto;
  window.PersistenceStateManager = PersistenceStateManager;
})();
