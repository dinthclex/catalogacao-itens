/* =====================================================================================================================
 * [214ª] ScriptSandboxEngine + ScriptableEntity SDK (prompt 13, fila do contexto: "ScriptableEntity SDK / ScriptSandboxEngine").
 *
 * PROBLEMA: as folhas de código dos componentes Script (js/components.js) rodavam com `new Function` e acesso TOTAL a window/document/
 * DB/fetch/localStorage; um laço infinito travava o app; e cada script mexia nos campos crus do mapa sem uma API estável.
 *
 * SANDBOX (opt-in por folha — diretiva na 1ª linha: "use sandbox";  · botão "🧩 Sandbox (SDK)" no editor da folha):
 *   • ESCOPO: o código roda dentro de `with (proxy) { (function(){ "use strict"; … })() }`. O proxy responde a TODO identificador livre:
 *     só entram os globais seguros (Math, JSON, Date, Number, String, Array, Object, Map, Set, Promise, parseInt, parseFloat, isNaN,
 *     isFinite…) + o SDK (entidade, cena, tempo, console, aguardar, depois, aCada); window, document, globalThis, self, top, parent,
 *     fetch, XMLHttpRequest, localStorage, indexedDB, eval, Function, DB, Mapping… ficam INDEFINIDOS (ReferenceError com aviso em pt-BR).
 *     É isolamento de ESCOPO, não fronteira de segurança (um truque como (()=>{}).constructor ainda alcança o global) — serve para
 *     scripts do próprio usuário não quebrarem o app sem querer.
 *   • ORÇAMENTO: cada laço (for/while/do) recebe um guarda injetado; uma chamada que passar de 2 milhões de voltas ou de 50 ms é
 *     interrompida com erro ("orçamento de tempo esgotado") — o app não trava. Cada chamada também tem o tempo medido (estatística).
 *   • ERROS: caem na flag de erro da folha (Components.getScriptError), como os scripts comuns.
 *   • TIMERS do SDK (aguardar/depois/aCada) e ouvintes de eventos são LIBERADOS quando a folha é editada ou o 3D fecha.
 *
 * SDK — `entidade` (ScriptableEntity, também `this` nas funções da folha) e `cena`:
 *   entidade.id/tipo/nome/cor/visivel/angulo(graus)/posicao{x,y,z} · get(campo)/set(campo, valor) (lista de campos permitidos)
 *   entidade.mover(dx, dz, seg) · moverPara(x, z, seg) · girar(graus, seg) · destacar(lig) · falar(texto) · som(freq, seg) · efeito(nome) [222ª]
 *   entidade.emitir(evento, dados) · ouvir(evento, fn) · distanciaAte(alvo|'jogador') · perto(raio)
 *   cena.encontrar(nomeOuTipo) → [ScriptableEntity] · cena.jogador() → {x,y,z} · cena.hora() · cena.emitir/ouvir
 *   tempo.agora (s desde o início) · aguardar(ms) → Promise · depois(ms, fn) · aCada(ms, fn) · console.log/warn/error (prefixados)
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MAX_VOLTAS = 2e6, MAX_MS = 50;
  const SEGUROS = ['Math', 'JSON', 'Date', 'Number', 'String', 'Boolean', 'Array', 'Object', 'Map', 'Set', 'WeakMap', 'WeakSet', 'Promise', 'parseInt', 'parseFloat', 'isNaN', 'isFinite', 'Infinity', 'NaN', 'undefined', 'Symbol', 'Error', 'TypeError', 'RangeError', 'RegExp', 'encodeURIComponent', 'decodeURIComponent'];
  const BLOQUEADOS = new Set(['window', 'document', 'globalThis', 'self', 'top', 'parent', 'frames', 'opener', 'fetch', 'XMLHttpRequest', 'WebSocket', 'localStorage', 'sessionStorage', 'indexedDB', 'eval', 'Function', 'importScripts', 'navigator', 'location', 'history', 'DB', 'Mapping', 'App']);
  const DIRETIVA = /^\s*(?:\/\/[^\n]*\n\s*|\/\*[\s\S]*?\*\/\s*)*(['"])use sandbox\1\s*;?/;

  /** Campos que o SDK deixa ler/gravar (o resto do objeto não é exposto). */
  const CAMPOS = new Set(['nome', 'cor', 'corContorno', 'angulo', 'largura', 'profundidade', 'altura', 'elevacao', 'x', 'y', 'piso', 'visibility', 'opacidade', 'destacado', 'modelo', 'propriedades', 'aberta', 'anguloAbertura']);
  const _salvarDepois = { t: null };
  function salvarMapa(map) { if (_salvarDepois.t) return; _salvarDepois.t = setTimeout(() => { _salvarDepois.t = null; try { if (window.DB && map) DB.saveMap(map); } catch (e) { /* ignora */ } }, 1500); }
  function refazer(o) { const V = window.View3D, eng = V && V._engine; if (!eng || !eng._ready || !V._map) return; if (!o._sdkRefazer) { o._sdkRefazer = true; requestAnimationFrame(() => { delete o._sdkRefazer; try { eng.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } }); } }

  class ScriptableEntity {
    constructor(ref, ctx) { Object.defineProperty(this, '_ref', { value: ref }); Object.defineProperty(this, '_ctx', { value: ctx || {} }); }
    get id() { return this._ref.id; }
    get tipo() { return this._ref.tipo || null; }
    get nome() { return this._ref.nome || ''; } set nome(v) { this.set('nome', String(v)); }
    get cor() { return this._ref.cor || null; } set cor(v) { this.set('cor', v); }
    get visivel() { return this._ref.visibility !== false; } set visivel(v) { this.set('visibility', v ? undefined : false); }
    get angulo() { return (this._ref.angulo || 0) * 180 / Math.PI; } set angulo(g) { this.set('angulo', (+g || 0) * Math.PI / 180); }
    get posicao() { const m = this._mapa(), H = (m && +m.alturaPiso) || 2.8; return { x: +this._ref.x || 0, y: (this._ref.piso || 0) * H + (+this._ref.elevacao || 0), z: +this._ref.y || 0 }; }
    _mapa() { return this._ctx.map || (window.View3D && View3D._map) || null; }
    get(campo) { if (!CAMPOS.has(campo)) throw new Error('SDK: o campo "' + campo + '" não é acessível.'); const v = this._ref[campo]; return v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v; }
    set(campo, valor) {
      if (!CAMPOS.has(campo)) throw new Error('SDK: o campo "' + campo + '" não pode ser alterado.');
      if (valor === undefined) delete this._ref[campo]; else this._ref[campo] = valor && typeof valor === 'object' ? JSON.parse(JSON.stringify(valor)) : valor;
      refazer(this._ref); salvarMapa(this._mapa()); if (window.MapView) MapView._redrawDirty = true; return this;
    }
    definirPosicao(x, z, y) { this._ref.x = +x; this._ref.y = +z; if (y != null) { const m = this._mapa(), H = (m && +m.alturaPiso) || 2.8; this._ref.elevacao = +y - (this._ref.piso || 0) * H; } refazer(this._ref); salvarMapa(this._mapa()); return this; }
    /** Move (dx, dz) em `seg` segundos (0 = na hora). Devolve uma Promise que resolve ao chegar. */
    mover(dx, dz, seg) { return this.moverPara((+this._ref.x || 0) + (+dx || 0), (+this._ref.y || 0) + (+dz || 0), seg); }
    moverPara(x, z, seg) {
      const o = this._ref, x0 = +o.x || 0, z0 = +o.y || 0; if (!(seg > 0)) { this.definirPosicao(x, z); return Promise.resolve(this); }
      return new Promise((ok) => { const t0 = performance.now(), passo = () => { const f = Math.min(1, (performance.now() - t0) / (seg * 1000)), e = f * f * (3 - 2 * f); o.x = x0 + (x - x0) * e; o.y = z0 + (z - z0) * e; refazer(o); if (f < 1) requestAnimationFrame(passo); else { salvarMapa(this._mapa()); ok(this); } }; requestAnimationFrame(passo); });
    }
    girar(graus, seg) {
      const o = this._ref, a0 = +o.angulo || 0, a1 = a0 + (+graus || 0) * Math.PI / 180; if (!(seg > 0)) { this.set('angulo', a1); return Promise.resolve(this); }
      return new Promise((ok) => { const t0 = performance.now(), passo = () => { const f = Math.min(1, (performance.now() - t0) / (seg * 1000)); o.angulo = a0 + (a1 - a0) * f; refazer(o); if (f < 1) requestAnimationFrame(passo); else { salvarMapa(this._mapa()); ok(this); } }; requestAnimationFrame(passo); });
    }
    destacar(lig) { return this.set('destacado', lig === false ? undefined : true); }
    falar(texto) {
      texto = String(texto == null ? '' : texto).slice(0, 300);
      try { if (window.speechSynthesis && window.SpeechSynthesisUtterance) { const u = new SpeechSynthesisUtterance(texto); u.lang = 'pt-BR'; speechSynthesis.speak(u); } } catch (e) { /* sem voz */ }
      const V = window.View3D; if (window.PredioRuntime && V && V._engine && V._engine.scene) { try { const o = this._ref; window.PredioRuntime.balaoTexto ? window.PredioRuntime.balaoTexto(V._engine, o, texto) : null; } catch (e) { /* ignora */ } }
      else if (window.Utils && Utils.toast) Utils.toast('💬 ' + (this.nome || 'Objeto') + ': ' + texto, { duration: 3000 });
      return this;
    }
    som(freq, seg) { const AM = window.UnifiedAudioManager, SY = window.AudioSynthesizer; if (AM && SY && AM.tocarEm) AM.tocarEm(this._ref.id, (ctx, d) => SY.bip(ctx, d, { freq: +freq || 880, dur: Math.min(3, +seg || 0.2), vol: 0.2 }), { cat: 'efeitos', vol: 1.2 }); return this; }
    /** [222ª] efeito('moeda' | 'rdo1:{…}' | 'banco:Nome' | {parâmetros}) — efeito do Ruidário (estilo sfxr) saindo da posição do objeto (som 3D). */
    efeito(qual, vol) {
      const AM = window.UnifiedAudioManager, S = window.Sfxr; if (!AM || !S || !AM.tocarEm) return this;
      let p = null;
      if (qual && typeof qual === 'object') p = S.limitar(qual);
      else if (/^rdo1:/.test(String(qual))) p = S.deCodigo(qual);
      else if (/^banco:/.test(String(qual))) { try { const nome = String(qual).slice(6).trim().toLowerCase(), b = JSON.parse(localStorage.getItem('ruidario.banco') || '[]').find((x) => String(x.nome).toLowerCase() === nome); if (b) p = S.limitar(b.p); } catch (e) { /* ignora */ } }
      else if (S.PRESETS.some((x) => x.id === qual)) p = S.presetDe(qual, 1);
      if (!p) return this;
      AM.tocarEm(this._ref.id, (ctx, d) => { const s = ctx.createBufferSource(); s.buffer = S.buffer(ctx, p); s.connect(d); s.start(); s.onended = () => { try { s.disconnect(); } catch (e) { /* ignora */ } }; return s.buffer.duration; }, { cat: 'sintetizador', vol: vol == null ? 1.5 : +vol });
      return this;
    }
    emitir(evento, dados) { const B = window.SceneEventBus; if (B && B.emitGlobal) B.emitGlobal(String(evento), Object.assign({ origem: this.id }, dados || {})); return this; }
    ouvir(evento, fn) { const s = this._ctx.sandbox; if (s) s.ouvir(String(evento), fn); return this; }
    distanciaAte(alvo) { const a = this.posicao; let b; if (alvo === 'jogador' || alvo == null) b = cenaJogador(); else if (alvo instanceof ScriptableEntity) b = alvo.posicao; else b = { x: +alvo.x || 0, y: +alvo.y || 0, z: +alvo.z || 0 }; return b ? Math.hypot(a.x - b.x, a.z - b.z) : Infinity; }
    perto(raio) { return this.distanciaAte('jogador') <= (+raio || 2); }
    toString() { return '[ScriptableEntity ' + (this.nome || this.id) + ']'; }
  }
  function cenaJogador() { const c = window.View3D && View3D._camera; if (!c) return null; return { x: c.x, y: c.y - (View3D.EYE_HEIGHT || 1.65), z: c.z }; }

  /** Instrumenta laços com o guarda de orçamento (__g()). Regex simples (não é um parser): cobre for(...){, while(...){ e do{. */
  function injetarGuardas(code) {
    return String(code)
      .replace(/\b(for|while)\s*(\((?:[^()]|\([^()]*\))*\))\s*\{/g, (m, k, cond) => k + ' ' + cond + ' { __g();')
      .replace(/\bdo\s*\{/g, 'do { __g();');
  }
  const extrairNomes = (code) => (window.Components && Components.extractFunctionNames ? Components.extractFunctionNames(code) : (String(code).match(/^\s*(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/gm) || []).map((s) => s.replace(/^\s*(?:async\s+)?function\s+/, '')));

  const ScriptSandboxEngine = {
    ehSandbox(code) { return DIRETIVA.test(String(code || '')); },
    _ativos: new Map(),   // compData → { timers:Set, ouvintes:[], stats }
    /** Compila a folha no sandbox e devolve o "módulo" {NomeDaFuncao: fn} — mesmo formato do executor comum (components.js). */
    criarModulo(code, owner, ctx, chave) {
      this.liberar(chave);
      const reg = { timers: new Set(), ouvintes: [], stats: { chamadas: 0, msTotal: 0, msMax: 0 } }; this._ativos.set(chave || owner, reg);
      const ent = new ScriptableEntity(owner, Object.assign({}, ctx || {}, { sandbox: { ouvir: (ev, fn) => this._ouvir(reg, ev, fn) } }));
      const guarda = { n: 0, t0: 0 };
      const __g = () => { if (++guarda.n > MAX_VOLTAS || ((guarda.n & 1023) === 0 && performance.now() - guarda.t0 > MAX_MS)) throw new Error('Sandbox: orçamento de tempo esgotado (laço longo demais — mais de ' + MAX_MS + ' ms ou ' + MAX_VOLTAS + ' voltas numa chamada).'); };
      const embrulhar = (fn) => (typeof fn !== 'function' ? fn : function (...a) { guarda.n = 0; guarda.t0 = performance.now(); try { return fn.apply(ent, a); } finally { const d = performance.now() - guarda.t0; reg.stats.chamadas++; reg.stats.msTotal += d; if (d > reg.stats.msMax) reg.stats.msMax = d; } });
      const timer = (tipo) => (ms, fn) => { if (typeof fn !== 'function') throw new Error('SDK: ' + tipo + '(ms, função)'); const f = embrulhar(fn); const id = tipo === 'aCada' ? setInterval(() => { try { f(); } catch (e) { this._erro(chave, e); } }, Math.max(16, +ms || 0)) : setTimeout(() => { reg.timers.delete(id); try { f(); } catch (e) { this._erro(chave, e); } }, Math.max(0, +ms || 0)); reg.timers.add(id); return id; };
      const t0 = performance.now();
      const pref = '[script ' + (owner && (owner.nome || owner.id)) + ']';
      const escopo = {
        entidade: ent, cena: { encontrar: (q) => ((ent._mapa() || {}).objects || []).filter((o) => o.nome === q || o.tipo === q || o.id === q).map((o) => new ScriptableEntity(o, ctx)), jogador: cenaJogador, hora: () => (window.TimeManager && TimeManager.hora ? TimeManager.hora() : new Date().getHours()), emitir: (ev, d) => ent.emitir(ev, d), ouvir: (ev, fn) => this._ouvir(reg, ev, fn) },
        tempo: { get agora() { return (performance.now() - t0) / 1000; } },
        aguardar: (ms) => new Promise((ok) => { const id = setTimeout(() => { reg.timers.delete(id); ok(); }, Math.max(0, +ms || 0)); reg.timers.add(id); }),
        depois: timer('depois'), aCada: timer('aCada'), cancelar: (id) => { clearTimeout(id); clearInterval(id); reg.timers.delete(id); },
        console: { log: (...a) => console.log(pref, ...a), warn: (...a) => console.warn(pref, ...a), error: (...a) => console.error(pref, ...a) },
        obj: ent, __g,
      };
      const proxy = new Proxy(escopo, {
        has: () => true,
        get: (t, k) => {
          if (k === Symbol.unscopables) return undefined;
          if (Object.prototype.hasOwnProperty.call(t, k)) return t[k];
          if (typeof k === 'string' && SEGUROS.indexOf(k) >= 0) return window[k];
          if (typeof k === 'string' && BLOQUEADOS.has(k)) throw new ReferenceError('Sandbox: "' + k + '" não está disponível dentro de um script em sandbox (use o SDK: entidade, cena, tempo…).');
          if (typeof k === 'string') throw new ReferenceError('Sandbox: "' + k + '" não existe (variável não declarada ou global fora do SDK).');
          return undefined;
        },
        set: (t, k, v) => { if (typeof k === 'string' && BLOQUEADOS.has(k)) throw new ReferenceError('Sandbox: não é permitido mexer em "' + k + '".'); t[k] = v; return true; },
      });
      const codigo = String(code || '').replace(DIRETIVA, '');
      const nomes = extrairNomes(codigo);
      const ret = '{' + nomes.map((n) => JSON.stringify(n) + ': (typeof ' + n + " === 'function' ? " + n + ' : undefined)').join(',') + '}';
      /* eslint-disable-next-line no-new-func */
      const fabrica = new Function('__sb', 'with (__sb) { return (function () { "use strict";\n' + injetarGuardas(codigo) + '\n;return ' + ret + '; }).call(entidade); }');
      guarda.n = 0; guarda.t0 = performance.now();
      const mod = fabrica(proxy) || {};
      const out = {}; Object.keys(mod).forEach((k) => { out[k] = embrulhar(mod[k]); });
      return out;
    },
    _ouvir(reg, ev, fn) {
      const B = window.SceneEventBus; if (!B || !B.onGlobalEvent || typeof fn !== 'function') return;
      const h = (dados) => { try { fn(dados); } catch (e) { console.error('[sandbox] ouvinte de ' + ev + ':', e); } };
      const off = B.onGlobalEvent(ev, h); reg.ouvintes.push(typeof off === 'function' ? off : () => { if (B.offGlobalEvent) B.offGlobalEvent(ev, h); });
    },
    _erro(chave, e) { console.error('[sandbox]', e); if (window.Components && Components._registrarErro) Components._registrarErro(chave, e); },
    /** Libera timers e ouvintes de uma folha (editada, removida ou 3D fechado). */
    liberar(chave) { const r = this._ativos.get(chave); if (!r) return; r.timers.forEach((id) => { clearTimeout(id); clearInterval(id); }); r.ouvintes.forEach((off) => { try { off(); } catch (e) { /* ignora */ } }); this._ativos.delete(chave); },
    liberarTudo() { [...this._ativos.keys()].forEach((k) => this.liberar(k)); },
    estatisticas(chave) { const r = this._ativos.get(chave); return r ? Object.assign({}, r.stats) : null; },
    /** Executa uma folha avulsa no sandbox (testes / console): devolve o módulo. */
    executar(code, ref, ctx) { const k = {}; return this.criarModulo(code, ref || { id: 'avulso', nome: 'avulso' }, ctx || {}, k); },
    DIRETIVA_TEXTO: '"use sandbox";',
    injetarGuardas,   /* [253ª] reaproveitado pelo executor dos scripts do app (js/core/ScriptSandboxEngine.js) */
  };
  window.ScriptSandboxEngine = ScriptSandboxEngine;
  /* fechar o 3D libera timers/ouvintes das folhas em sandbox */
  const gancho = () => { const V = window.View3D; if (!V || V._sbGancho || typeof V.unmount !== 'function') return; V._sbGancho = true; const u = V.unmount; V.unmount = function () { try { ScriptSandboxEngine.liberarTudo(); } catch (e) { /* ignora */ } return u.apply(this, arguments); }; };
  gancho(); if (document.readyState !== 'complete') window.addEventListener('load', gancho);
  window.ScriptableEntity = ScriptableEntity;
})();
