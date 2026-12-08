/* =====================================================================================================================
 * js/core/ScriptSandboxEngine.js — [253ª] EXECUTOR DOS SCRIPTS DO APP (API `app`, estilo bpy do Blender).
 *
 * Pedido (verbatim): "deve ser possível interagir com o app, por scripts. Não só nos botões do app, como também na cena. [...] Deve ser
 * possível criar todo o cenário, adicionando objetos à cena, modificando suas propriedades, adicionar/remover animações, tudo por script."
 *
 * O objeto `window.ScriptSandboxEngine` JÁ EXISTE (js/script-sandbox.js, [214ª]: folhas de código dos componentes Script em "use sandbox").
 * Este arquivo NÃO o substitui: acrescenta a ele o executor dos scripts "de cena" (Console de scripts, `app.run(...)`):
 *
 *   ScriptSandboxEngine.executarScriptApp(codigo, { escopo, nome, limiteMs, aoImprimir }) → Promise<{ ok, saida, erro, valor, ms }>
 *     • o código roda com os nomes de `escopo` disponíveis (o AppRuntimeAPI passa `app`, `bpy` (= app), `C` (= app.context), `D` (= app.data))
 *       + `print(...)`, `console.*` (capturados), `depois(ms, fn)`, `aCada(ms, fn)`, `setTimeout/setInterval/clear*` (rastreados);
 *     • ERROS NUNCA ESCAPAM: erro de sintaxe ou de execução vira `{ tipo, mensagem, linha, coluna }` (linha do SCRIPT, não do app) e uma linha
 *       vermelha na saída; o app continua funcionando;
 *     • TEMPO MÁXIMO: cada laço (for/while/do) recebe o mesmo guarda do sandbox dos componentes (`injetarGuardas`, reaproveitado); um trecho
 *       síncrono que passar de `limiteMs` (padrão 3000 ms) é interrompido ("Tempo máximo de execução esgotado") — o app não trava. Com `await`,
 *       o relógio recomeça a cada fatia (depois que o navegador respira), então esperar não conta como laço;
 *     • `await` direto no script (vira função assíncrona sozinho quando o texto tem `await`);
 *     • funções do usuário chamadas DEPOIS (eventos on(...), animate(..., {aoTerminar}), temporizadores) passam por `proteger(fn)`: mesmo
 *       guarda de tempo, mesmo relato de erro com linha, na mesma saída do console que rodou o script.
 *   ScriptSandboxEngine.proteger(fn, rotulo) → função embrulhada (usada pelo AppRuntimeAPI em on/animate).
 *   ScriptSandboxEngine.pararTemporizadoresApp() → cancela todos os temporizadores criados por scripts do app.
 *   ScriptSandboxEngine.formatarValor(v) → texto (o mesmo usado por print).
 *   Erros ASSÍNCRONOS também ficam no console de scripts (nunca viram erro de página): cada script compilado ganha um nome próprio
 *     (`//# sourceURL=script-app-N.js`), então uma exceção ou Promise rejeitada sem tratamento que venha dele (await esquecido, then sem
 *     catch, ouvinte de DOM criado pelo script) é reconhecida pelos ouvintes globais 'error'/'unhandledrejection' abaixo, relatada com a
 *     linha do script e cancelada (preventDefault). Rejeição sem pilha (Promise.reject('texto')) é atribuída ao script que rodou por último.
 * NÃO é fronteira de segurança (o script do próprio usuário pode chamar qualquer coisa do app, como no Blender): a proteção é contra travar
 * ou quebrar o app sem querer. JavaScript global puro, sem dependências, funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const SSE = window.ScriptSandboxEngine || (window.ScriptSandboxEngine = {});
  const LIMITE_MS = 3000, MAX_VOLTAS = 5e7;
  const AsyncFunction = Object.getPrototypeOf(async function () { /* sonda */ }).constructor;
  const NOME_PT = { SyntaxError: 'Erro de sintaxe', ReferenceError: 'Nome não definido', TypeError: 'Erro de tipo', RangeError: 'Erro de intervalo', TempoEsgotado: 'Tempo esgotado', Error: 'Erro' };

  /* [253ª] mesmo instrumentador de laços do sandbox dos componentes (js/script-sandbox.js); cópia mínima só se ele não estiver carregado */
  function guardas(code) {
    if (typeof SSE.injetarGuardas === 'function') return SSE.injetarGuardas(code);
    return String(code).replace(/\b(for|while)\s*(\((?:[^()]|\([^()]*\))*\))\s*\{/g, (m, k, c) => k + ' ' + c + ' { __g();').replace(/\bdo\s*\{/g, 'do { __g();');
  }

  class TempoEsgotado extends Error { constructor(ms) { super('Tempo máximo de execução esgotado (' + ms + ' ms) — o script foi interrompido para não travar o app (laço longo demais?).'); this.name = 'TempoEsgotado'; } }

  /* ------------------------------ formatação (print) ------------------------------ */
  function formatarValor(v, prof) {
    prof = prof || 0;
    if (v === undefined) return 'undefined';
    if (v === null) return 'null';
    const t = typeof v;
    if (t === 'string') return prof ? JSON.stringify(v.length > 300 ? v.slice(0, 300) + '…' : v) : v;
    if (t === 'number') return Number.isInteger(v) ? String(v) : String(+v.toFixed(6));
    if (t === 'boolean' || t === 'bigint' || t === 'symbol') return String(v);
    if (t === 'function') return 'ƒ ' + (v.name || 'anônima') + '()';
    try { if (typeof v.__repr === 'function') return v.__repr(); } catch (e) { /* segue */ }
    if (v instanceof Error) return (v.name || 'Erro') + ': ' + v.message;
    if (typeof Element !== 'undefined' && v instanceof Element) return '<' + v.tagName.toLowerCase() + (v.id ? '#' + v.id : '') + '>';
    if (prof > 3) return Array.isArray(v) ? '[…]' : '{…}';
    if (Array.isArray(v) || ArrayBuffer.isView(v)) { const a = Array.from(v); return '[' + a.slice(0, 50).map((x) => formatarValor(x, prof + 1)).join(', ') + (a.length > 50 ? ', … (' + a.length + ')' : '') + ']'; }
    if (v instanceof Map) return 'Map(' + v.size + ')';
    if (v instanceof Set) return 'Set(' + v.size + ')';
    try { const s = JSON.stringify(v, (k, x) => (k && k[0] === '_' ? undefined : x)); return s && s.length > 600 ? s.slice(0, 600) + '…' : String(s); } catch (e) { return String(v); }
  }

  /* ------------------------------ linha do erro ------------------------------ */
  let deslocamento = null;   /* linhas que o construtor de Function acrescenta antes do corpo + a linha do "use strict" */
  function linhaBase(nomes) {
    if (deslocamento != null) return deslocamento;
    try { new Function(...nomes, '"use strict";\nthrow new Error("sonda")\n//# sourceURL=script-app-sonda.js')(); } catch (e) { const m = /script-app-sonda\.js:(\d+):(\d+)/.exec(String(e.stack || '')) || /(?:<anonymous>|anonymous|Function):(\d+):(\d+)/.exec(String(e.stack || '')); deslocamento = m ? +m[1] - 1 : 2; }
    return deslocamento;
  }
  /* [253ª] o quadro da pilha que pertence ao SCRIPT (script-app-N.js), não ao app — um erro lançado lá dentro da API (ex.: material que não
   * existe) aponta a linha do script que chamou */
  const RE_QUADRO = /script-app-(\d+)\.js:(\d+):(\d+)/;
  function linhaDaPilha(e, nomes) {
    const s = String((e && e.stack) || '');
    const q = RE_QUADRO.exec(s); if (q) return { linha: Math.max(1, +q[2] - linhaBase(nomes)), coluna: +q[3] };
    const m = /(?:<anonymous>|anonymous|Function):(\d+):(\d+)/.exec(s);
    if (m) return { linha: Math.max(1, +m[1] - linhaBase(nomes)), coluna: +m[2] };
    if (e && Number.isFinite(e.lineNumber)) return { linha: Math.max(1, e.lineNumber - linhaBase(nomes)), coluna: e.columnNumber || 0 };   /* Firefox */
    return null;
  }
  /* erro de sintaxe: o V8 não informa a linha para `new Function` — acha a 1ª linha cujo trecho até ela já dá o MESMO erro */
  function linhaDaSintaxe(corpo, msg, nomes, Fn) {
    const linhas = corpo.split('\n'); if (linhas.length > 3000) return null;
    if (/end of input|unexpected end/i.test(msg)) return linhas.length;
    for (let k = 1; k <= linhas.length; k++) {
      try { Fn(...nomes, '"use strict";\n' + linhas.slice(0, k).join('\n')); } catch (e) { if (e instanceof SyntaxError && e.message === msg) return k; }
    }
    return null;
  }
  function descrever(e, nomes, corpo, Fn, compilando) {
    const tipo = (e && e.name) || 'Erro', mensagem = (e && e.message) || String(e);
    let pos = null;
    if (compilando && e instanceof SyntaxError) { const l = linhaDaSintaxe(corpo, mensagem, nomes, Fn); if (l) pos = { linha: l, coluna: 0 }; }
    else pos = linhaDaPilha(e, nomes);
    return { tipo, mensagem, linha: pos ? pos.linha : null, coluna: pos ? pos.coluna : null };
  }
  const textoErro = (er) => (NOME_PT[er.tipo] || er.tipo) + (er.linha ? ' (linha ' + er.linha + ')' : '') + ': ' + er.mensagem;

  /* ------------------------------ temporizadores dos scripts ------------------------------ */
  const timersApp = new Set();
  const contextos = new Map();   /* nº do script (script-app-N.js) -> contexto, para relatar erros assíncronos (últimos 60) */
  let seqScript = 0, ultimoCtx = null;
  SSE._ctxAtual = null;
  SSE._ouvintesSaida = [];   /* fn(linha, ctx) — o Console de scripts escuta tudo que os scripts imprimem (inclusive depois, em eventos) */

  function novoContexto(opc) {
    const ctx = { num: ++seqScript, tAtivo: Date.now(), nome: opc.nome || 'script', saida: [], aoImprimir: opc.aoImprimir || null, nomes: [], guarda: { t0: performance.now(), n: 0, limite: Math.max(50, +opc.limiteMs || LIMITE_MS), agendado: false, novaFatia: false } };
    ctx.emitir = (nivel, args) => {
      const l = { nivel, texto: args.map((a) => formatarValor(a)).join(' '), t: Date.now(), script: ctx.nome };
      ctx.saida.push(l); if (ctx.saida.length > 2000) ctx.saida.shift();
      try { if (ctx.aoImprimir) ctx.aoImprimir(l); } catch (e) { /* ignora */ }
      SSE._ouvintesSaida.forEach((fn) => { try { fn(l, ctx); } catch (e) { /* ignora */ } });
      return l;
    };
    ctx.relatar = (e, rotulo) => {
      const er = descrever(e, ctx.nomes, '', Function, false);
      ctx.emitir('erro', [(rotulo ? rotulo + ' — ' : '') + textoErro(er)]);
      try { console.warn('[script ' + ctx.nome + ']', e); } catch (x) { /* ignora */ }
      return er;
    };
    /* guarda dos laços: o relógio recomeça quando o navegador ganhou a vez (temporizador de 0 ms rodou = nova fatia de execução) */
    ctx.__g = () => {
      const g = ctx.guarda; ++g.n;
      if ((g.n & 1023) !== 0) return;
      const agora = performance.now();
      if (g.novaFatia) { g.novaFatia = false; g.t0 = agora; g.n = 1; }
      if (!g.agendado) { g.agendado = true; setTimeout(() => { g.agendado = false; g.novaFatia = true; }, 0); }
      if (g.n > MAX_VOLTAS || agora - g.t0 > g.limite) throw new TempoEsgotado(g.limite);
    };
    ctx.proteger = (fn, rotulo) => {
      if (typeof fn !== 'function') return fn;
      return function () {
        const g = ctx.guarda; g.t0 = performance.now(); g.n = 0; g.novaFatia = false; ctx.tAtivo = Date.now(); ultimoCtx = ctx;
        const ant = SSE._ctxAtual; SSE._ctxAtual = ctx;
        try {
          const r = fn.apply(this, arguments);
          if (r && typeof r.then === 'function') r.then(null, (e) => ctx.relatar(e, rotulo));
          return r;
        } catch (e) { ctx.relatar(e, rotulo); return undefined; } finally { SSE._ctxAtual = ant; }
      };
    };
    const timer = (intervalo) => (a, b) => {
      const fn = typeof a === 'function' ? a : b, ms = typeof a === 'function' ? b : a;
      if (typeof fn !== 'function') throw new TypeError((intervalo ? 'aCada' : 'depois') + '(ms, função): falta a função');
      const f = ctx.proteger(fn, intervalo ? 'aCada' : 'depois');
      let id;
      if (intervalo) id = setInterval(f, Math.max(16, +ms || 0));
      else id = setTimeout(function () { timersApp.delete(id); f.apply(this, arguments); }, Math.max(0, +ms || 0));
      timersApp.add(id); return id;
    };
    const cancelar = (id) => { clearTimeout(id); clearInterval(id); timersApp.delete(id); };
    const cap = (nivel) => (...a) => { ctx.emitir(nivel, a); };
    ctx.escopoBase = {
      print: (...a) => { ctx.emitir('log', a); },
      console: { log: cap('log'), info: cap('info'), debug: cap('log'), warn: cap('aviso'), error: cap('erro'), table: cap('log'), dir: cap('log'), clear: () => { ctx.saida.length = 0; } },
      depois: (ms, fn) => timer(false)(ms, fn), aCada: (ms, fn) => timer(true)(ms, fn), cancelar,
      setTimeout: (fn, ms) => timer(false)(fn, ms), setInterval: (fn, ms) => timer(true)(fn, ms), clearTimeout: cancelar, clearInterval: cancelar,
      esperar: (ms) => new Promise((ok) => { const id = setTimeout(() => { timersApp.delete(id); ok(); }, Math.max(0, +ms || 0)); timersApp.add(id); }),
      /* [253ª] quadro a quadro e microtarefas também protegidos (erro numa animação feita à mão não vira erro de página) */
      requestAnimationFrame: (fn) => requestAnimationFrame(ctx.proteger(fn, 'requestAnimationFrame')), cancelAnimationFrame: (id) => cancelAnimationFrame(id),
      queueMicrotask: (fn) => queueMicrotask(ctx.proteger(fn, 'queueMicrotask')),
      __g: ctx.__g,
    };
    return ctx;
  }

  /** Executa um script do app. Sempre devolve uma Promise (nunca rejeita): { ok, saida, erro, valor, ms, nome }. */
  SSE.executarScriptApp = function (codigo, opc) {
    opc = opc || {};
    const ctx = novoContexto(opc);
    const escopo = Object.assign({}, ctx.escopoBase, opc.escopo || {});
    const nomes = Object.keys(escopo).filter((k) => /^[A-Za-z_$][\w$]*$/.test(k));
    ctx.nomes = nomes;
    const valores = nomes.map((k) => escopo[k]);
    const fonte = String(codigo == null ? '' : codigo);
    contextos.set(ctx.num, ctx); if (contextos.size > 60) contextos.delete(contextos.keys().next().value);
    ultimoCtx = ctx;
    const corpoBase = guardas(fonte), corpo = corpoBase + '\n//# sourceURL=script-app-' + ctx.num + '.js';
    const ehAsync = /\bawait\b/.test(fonte);
    const Fn = ehAsync ? AsyncFunction : Function;
    const r = { ok: false, saida: ctx.saida, erro: null, valor: undefined, ms: 0, nome: ctx.nome, contexto: ctx };
    const t0 = performance.now();
    const fim = () => { r.ms = +(performance.now() - t0).toFixed(2); return r; };
    let fn;
    try { fn = Fn(...nomes, '"use strict";\n' + corpo); } catch (e) {
      r.erro = descrever(e, nomes, corpoBase, Fn, true); ctx.emitir('erro', [textoErro(r.erro)]);
      return Promise.resolve(fim());
    }
    const ant = SSE._ctxAtual; SSE._ctxAtual = ctx;
    ctx.guarda.t0 = performance.now(); ctx.guarda.n = 0;
    let ret;
    try { ret = fn.apply(undefined, valores); } catch (e) {
      SSE._ctxAtual = ant;
      r.erro = descrever(e, nomes, corpo, Fn, false); ctx.emitir('erro', [textoErro(r.erro)]);
      return Promise.resolve(fim());
    }
    SSE._ctxAtual = ant;
    if (ret && typeof ret.then === 'function') {
      return ret.then((v) => { r.ok = true; r.valor = v; return fim(); }, (e) => { r.erro = descrever(e, nomes, corpo, Fn, false); ctx.emitir('erro', [textoErro(r.erro)]); return fim(); });
    }
    r.ok = true; r.valor = ret;
    return Promise.resolve(fim());
  };

  /** Embrulha uma função do usuário chamada mais tarde (evento, fim de animação): guarda de tempo + erro relatado na saída do script. */
  SSE.proteger = function (fn, rotulo) {
    if (typeof fn !== 'function') return fn;
    const ctx = SSE._ctxAtual;
    if (ctx) return ctx.proteger(fn, rotulo);
    return function () { try { return fn.apply(this, arguments); } catch (e) { console.error('[script] ' + (rotulo || 'função') + ':', e); return undefined; } };
  };
  /* [253ª] erros assíncronos dos scripts: reconhecidos pela pilha (script-app-N.js), relatados no console de scripts e cancelados — o app
   * segue sem "Uncaught" nem erro de página. Fase de captura: roda antes dos outros ouvintes da janela (js/console-app.js ignora os cancelados). */
  function ctxDoErro(r) {
    const q = RE_QUADRO.exec(String((r && r.stack) || ''));
    if (q) return contextos.get(+q[1]) || null;
    return null;
  }
  window.addEventListener('unhandledrejection', (ev) => {
    const r = ev.reason; let ctx = ctxDoErro(r);
    if (!ctx && !(r instanceof Error) && ultimoCtx && Date.now() - ultimoCtx.tAtivo < 10000) ctx = ultimoCtx;   /* Promise.reject('texto'): sem pilha */
    if (!ctx) return;
    ev.preventDefault();
    ctx.relatar(r instanceof Error ? r : { name: 'Erro', message: String(r), stack: '' }, 'Promise rejeitada sem tratamento (faltou await/catch?)');
  }, true);
  window.addEventListener('error', (ev) => {
    const ctx = ctxDoErro(ev.error); if (!ctx) return;
    ev.preventDefault();
    ctx.relatar(ev.error, 'Erro fora do script principal');
  }, true);

  SSE.pararTemporizadoresApp = function () { const n = timersApp.size; timersApp.forEach((id) => { clearTimeout(id); clearInterval(id); }); timersApp.clear(); return n; };
  SSE.formatarValor = formatarValor;
  SSE.textoErro = textoErro;
  SSE.LIMITE_MS_APP = LIMITE_MS;
})();
