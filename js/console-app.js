/**
 * [223ª] Tela "🖥️ Console" — pedido: "Nova tela, 'Console', para poder colocar comandos diretamente no app, chamar funções globais, assim
 * como no Blender e no navegador."
 *
 * - Disponível como divisão do Workspace (menu da divisão → "⌨️ Console") e como tela do app (App.views.console — também abre numa
 *   divisão 'Telas').
 * - Executa JavaScript no escopo GLOBAL da página (eval indireto), com `await` direto na linha (como o console do navegador).
 * - Enter executa, Shift+Enter quebra linha, ↑/↓ histórico (guardado no navegador), Tab completa nomes (window.X, X.y.z), Ctrl+L limpa.
 * - O resultado aparece formatado: objetos e listas viram árvore expansível (preguiçosa), funções mostram a assinatura, elementos DOM
 *   mostram a tag. `$_` é o último resultado; `$1`…`$5` os anteriores.
 * - Espelha console.log/info/warn/error do app (últimas 400 linhas desde o carregamento da página), com filtro por nível.
 * - Comandos próprios: help(), clear(), dir(obj), copy(valor), globais(filtro), tempo(fn).
 */
(function () {
  'use strict';
  const MAX_BUFFER = 400, HIST_KEY = 'console.historico';
  const buffer = [];           // { nivel, args, t }
  const telas = new Set();     // instâncias montadas
  const ultimos = [];          // $_ , $1…$5

  /* ---------- espelho do console do app ---------- */
  ['log', 'info', 'warn', 'error', 'debug'].forEach((nivel) => {
    const orig = console[nivel];
    if (!orig || orig.__console) return;
    const novo = function (...args) {
      try {
        buffer.push({ nivel, args, t: Date.now() }); if (buffer.length > MAX_BUFFER) buffer.shift();
        telas.forEach((inst) => inst.addLog(nivel, args));
      } catch (e) { /* nunca quebra o console original */ }
      return orig.apply(this, args);
    };
    novo.__console = true;
    console[nivel] = novo;
  });
  /* [253ª] erros de scripts do app já relatados (e cancelados) pelo executor (js/core/ScriptSandboxEngine.js) não se repetem aqui */
  window.addEventListener('error', (e) => { if (e.defaultPrevented) return; const a = [e.message + (e.filename ? ` (${String(e.filename).split('/').pop()}:${e.lineno})` : '')]; buffer.push({ nivel: 'error', args: a, t: Date.now() }); telas.forEach((i) => i.addLog('error', a)); });
  window.addEventListener('unhandledrejection', (e) => { if (e.defaultPrevented) return; const a = ['Promise rejeitada: ' + (e.reason && (e.reason.stack || e.reason.message) || e.reason)]; buffer.push({ nivel: 'error', args: a, t: Date.now() }); telas.forEach((i) => i.addLog('error', a)); });

  /* ---------- avaliação ---------- */
  const evalGlobal = (0, eval);
  async function avaliar(code) {
    const src = String(code);
    const temAwait = /\bawait\b/.test(src);
    if (!temAwait) {
      try { return evalGlobal(src); } catch (e) {
        if (!(e instanceof SyntaxError) || !/^\s*\{/.test(src)) throw e;
        return evalGlobal('(' + src + ')');   /* "{a:1}" vira objeto, como no console do navegador */
      }
    }
    /* com await: tenta como expressão; se não for, como bloco de instruções (a última expressão não é devolvida) */
    try { return await evalGlobal('(async () => (\n' + src + '\n))()'); } catch (e) {
      if (!(e instanceof SyntaxError)) throw e;
      return await evalGlobal('(async () => {\n' + src + '\n})()');
    }
  }

  /* ---------- formatação ---------- */
  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  function resumo(v, prof) {
    const t = typeof v;
    if (v === null) return '<span class="cs-nul">null</span>';
    if (v === undefined) return '<span class="cs-nul">undefined</span>';
    if (t === 'string') return prof ? `<span class="cs-str">"${esc(v.length > 200 ? v.slice(0, 200) + '…' : v)}"</span>` : `<span class="cs-str">${esc(v)}</span>`;
    if (t === 'number' || t === 'bigint') return `<span class="cs-num">${esc(String(v))}${t === 'bigint' ? 'n' : ''}</span>`;
    if (t === 'boolean') return `<span class="cs-bool">${v}</span>`;
    if (t === 'symbol') return `<span class="cs-sym">${esc(v.toString())}</span>`;
    if (t === 'function') { const m = Function.prototype.toString.call(v).match(/^[^{=]*?\(([^)]*)\)/); return `<span class="cs-fn">ƒ ${esc(v.name || '')}(${esc(m ? m[1].replace(/\s+/g, ' ').slice(0, 80) : '')})</span>`; }
    if (v instanceof Error) return `<span class="cs-err">${esc(v.name)}: ${esc(v.message)}</span>`;
    if (typeof Element !== 'undefined' && v instanceof Element) return `<span class="cs-dom">&lt;${esc(v.tagName.toLowerCase())}${v.id ? '#' + esc(v.id) : ''}${v.className && typeof v.className === 'string' ? '.' + esc(v.className.trim().split(/\s+/).slice(0, 3).join('.')) : ''}&gt;</span>`;
    if (v instanceof Date) return `<span class="cs-num">${esc(v.toISOString())}</span>`;
    if (v instanceof RegExp) return `<span class="cs-str">${esc(String(v))}</span>`;
    if (Array.isArray(v) || ArrayBuffer.isView(v)) return `<span class="cs-obj">${esc((v.constructor && v.constructor.name) || 'Array')}(${v.length})</span>`;
    if (v instanceof Map || v instanceof Set) return `<span class="cs-obj">${v instanceof Map ? 'Map' : 'Set'}(${v.size})</span>`;
    let nome = 'Object'; try { nome = (v.constructor && v.constructor.name) || 'Object'; } catch (e) { /* proxy */ }
    let n = 0; try { n = Object.keys(v).length; } catch (e) { /* ignora */ }
    return `<span class="cs-obj">${esc(nome)} {${n} ${n === 1 ? 'chave' : 'chaves'}}</span>`;
  }
  function expansivel(v) { return v !== null && (typeof v === 'object' || typeof v === 'function') && !(v instanceof Date) && !(v instanceof RegExp); }
  function entradas(v) {
    const out = [];
    try {
      if (v instanceof Map) { v.forEach((val, k) => out.push([typeof k === 'string' ? k : '[' + String(k) + ']', val])); return out; }
      if (v instanceof Set) { let i = 0; v.forEach((val) => out.push([String(i++), val])); return out; }
      const chaves = Object.getOwnPropertyNames(v);
      const lim = Array.isArray(v) || ArrayBuffer.isView(v) ? Math.min(chaves.length, 500) : Math.min(chaves.length, 300);
      for (let i = 0; i < lim; i++) { const k = chaves[i]; if (k === 'length' && (Array.isArray(v) || ArrayBuffer.isView(v))) continue; let val; try { val = v[k]; } catch (e) { val = e; } out.push([k, val]); }
      if (chaves.length > lim) out.push(['…', `(+${chaves.length - lim} chaves)`]);
      const proto = Object.getPrototypeOf(v);
      if (proto && proto !== Object.prototype && proto !== Array.prototype && proto !== Function.prototype) {
        Object.getOwnPropertyNames(proto).filter((k) => k !== 'constructor').slice(0, 120).forEach((k) => { if (out.some((e) => e[0] === k)) return; let val; try { val = v[k]; } catch (e) { val = e; } out.push([k, val, true]); });
      }
    } catch (e) { out.push(['erro', e]); }
    return out;
  }
  function noValor(v, prof = 0) {
    const el = document.createElement('div'); el.className = 'cs-val';
    if (!expansivel(v)) { el.innerHTML = resumo(v, prof); return el; }
    el.innerHTML = `<span class="cs-seta">▸</span> ${resumo(v, prof)}`;
    el.classList.add('cs-exp');
    let filhos = null;
    el.addEventListener('click', (ev) => {
      if (ev.target.closest('.cs-filhos')) return;
      ev.stopPropagation();
      if (filhos) { filhos.hidden = !filhos.hidden; el.querySelector('.cs-seta').textContent = filhos.hidden ? '▸' : '▾'; return; }
      filhos = document.createElement('div'); filhos.className = 'cs-filhos';
      entradas(v).forEach(([k, val, herdado]) => {
        const lin = document.createElement('div'); lin.className = 'cs-lin' + (herdado ? ' cs-herdado' : '');
        lin.innerHTML = `<span class="cs-chave">${esc(k)}</span>: `;
        lin.appendChild(prof < 12 ? noValor(val, prof + 1) : Object.assign(document.createElement('span'), { innerHTML: resumo(val, 1) }));
        filhos.appendChild(lin);
      });
      el.appendChild(filhos); el.querySelector('.cs-seta').textContent = '▾';
    });
    return el;
  }

  /* ---------- comandos próprios ---------- */
  const AJUDA = [
    'Console do app — JavaScript no escopo global da página.',
    '  Enter executa · Shift+Enter quebra linha · ↑/↓ histórico · Tab completa · Ctrl+L limpa',
    '  await funciona direto:   await DB.getAllItems()',
    '  $_ = último resultado; $1…$5 = os anteriores',
    '  help()            esta ajuda',
    '  clear()           limpa a saída',
    '  dir(obj)          lista as chaves (inclusive herdadas) de um objeto',
    '  copy(valor)       copia para a área de transferência (objetos viram JSON)',
    '  globais("filtro") módulos globais do app (window.*) que batem com o filtro',
    '  tempo(fn)         mede quanto uma função leva (ms)',
    'Exemplos: View3D._camera · MapView._map.objects.length · Mapping · ObjDet.TIPOS · App.navigate("mapa")',
    'API de scripts do app (estilo bpy do Blender): app.help() · app.data.objects · app.ops.mesh.primitive_cube_add({ size: 2 }) · app.ui.console() abre o Console de scripts',
  ].join('\n');
  function nomesGlobais(filtro) {
    const re = filtro ? new RegExp(String(filtro).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') : null;
    const padrao = new Set(Object.getOwnPropertyNames(Object.getPrototypeOf(window) || {}));
    return Object.getOwnPropertyNames(window).filter((k) => /^[A-Z_$]/.test(k) && !padrao.has(k) && !/^(on|webkit)/.test(k) && (!re || re.test(k))).sort();
  }
  function instalarComandos(inst) {
    window.help = () => { inst.addLog('info', [AJUDA]); return undefined; };
    window.clear = () => { inst.limpar(); return undefined; };
    window.dir = (o) => { inst.addLog('log', [o], true); return undefined; };
    window.copy = (v) => { const t = typeof v === 'string' ? v : (() => { try { return JSON.stringify(v, null, 2); } catch (e) { return String(v); } })(); try { navigator.clipboard.writeText(t); } catch (e) { /* ignora */ } return `copiado (${t.length} caracteres)`; };
    window.globais = (f) => nomesGlobais(f);
    window.tempo = async (fn) => { const t0 = performance.now(); const r = await fn(); return { ms: +(performance.now() - t0).toFixed(2), resultado: r }; };
  }

  /* ---------- completar (Tab) ---------- */
  function completar(texto, pos) {
    const antes = texto.slice(0, pos), m = antes.match(/([A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*)\.?([\w$]*)$/);
    if (!m) return null;
    const cheio = m[0], temPonto = cheio.includes('.');
    let base = window, prefixo = cheio;
    if (temPonto) {
      const partes = cheio.split('.'); prefixo = partes.pop();
      try { base = partes.reduce((o, k) => (o == null ? o : o[k]), window); } catch (e) { return null; }
      if (base == null) return null;
    }
    const nomes = new Set();
    let o = base, n = 0;
    while (o && n++ < 4) { try { Object.getOwnPropertyNames(o).forEach((k) => nomes.add(k)); } catch (e) { break; } o = Object.getPrototypeOf(o); if (o === Object.prototype && base !== window) { break; } }
    const lista = [...nomes].filter((k) => k.startsWith(prefixo) && /^[A-Za-z_$][\w$]*$/.test(k)).sort((a, b) => (a.startsWith('_') - b.startsWith('_')) || a.localeCompare(b));
    return { prefixo, lista };
  }

  /* ---------- montar ---------- */
  function lerHist() { try { return JSON.parse(localStorage.getItem(HIST_KEY) || '[]'); } catch (e) { return []; } }
  function gravarHist(h) { try { localStorage.setItem(HIST_KEY, JSON.stringify(h.slice(-200))); } catch (e) { /* ignora */ } }

  function montar(container) {
    container.innerHTML = '';
    const raiz = document.createElement('div'); raiz.className = 'cs-raiz';
    raiz.innerHTML = `
      <div class="cs-barra">
        <b>⌨️ Console</b>
        <label title="Mostrar as mensagens do console do app (console.log/warn/error)"><input type="checkbox" class="cs-f" data-n="log" checked> log</label>
        <label><input type="checkbox" class="cs-f" data-n="warn" checked> avisos</label>
        <label><input type="checkbox" class="cs-f" data-n="error" checked> erros</label>
        <span class="cs-esp"></span>
        <button type="button" class="cs-bt" data-a="ajuda" title="Comandos e atalhos">❔ Ajuda</button>
        <button type="button" class="cs-bt" data-a="limpar" title="Limpar a saída (Ctrl+L)">🧹 Limpar</button>
      </div>
      <div class="cs-saida" tabindex="0"></div>
      <div class="cs-sug" hidden></div>
      <div class="cs-entrada"><span class="cs-prompt">›</span><textarea rows="1" spellcheck="false" autocomplete="off" placeholder="Digite um comando (ex.: help(), View3D._camera, await DB.getAllItems())"></textarea></div>`;
    container.appendChild(raiz);
    const saida = raiz.querySelector('.cs-saida'), ta = raiz.querySelector('textarea'), sug = raiz.querySelector('.cs-sug');
    const filtros = { log: true, info: true, debug: true, warn: true, error: true };
    let hist = lerHist(), hi = hist.length, rascunho = '';

    const inst = {
      _raiz: raiz,
      addLog(nivel, args, expandir) {
        const lin = document.createElement('div'); lin.className = 'cs-msg cs-' + nivel; lin.dataset.n = nivel === 'info' || nivel === 'debug' ? 'log' : nivel;
        if (!filtros[lin.dataset.n]) lin.hidden = true;
        args.forEach((a, i) => { if (i) lin.appendChild(document.createTextNode(' ')); const v = noValor(a, 0); if (typeof a === 'string') v.classList.add('cs-texto'); lin.appendChild(v); if (expandir && v.classList.contains('cs-exp')) v.click(); });
        const perto = saida.scrollHeight - saida.scrollTop - saida.clientHeight < 40;
        saida.appendChild(lin);
        while (saida.childElementCount > 1500) saida.firstElementChild.remove();
        if (perto) saida.scrollTop = saida.scrollHeight;
      },
      eco(code) { const lin = document.createElement('div'); lin.className = 'cs-msg cs-eco'; lin.textContent = '› ' + code; saida.appendChild(lin); saida.scrollTop = saida.scrollHeight; },
      resultado(v) { const lin = document.createElement('div'); lin.className = 'cs-msg cs-res'; lin.appendChild(Object.assign(document.createElement('span'), { className: 'cs-seta-res', textContent: '← ' })); lin.appendChild(noValor(v, 1)); saida.appendChild(lin); saida.scrollTop = saida.scrollHeight; },
      erro(e) { const lin = document.createElement('div'); lin.className = 'cs-msg cs-error'; lin.textContent = '✖ ' + ((e && e.stack) ? String(e.stack).split('\n').slice(0, 4).join('\n') : String(e)); saida.appendChild(lin); saida.scrollTop = saida.scrollHeight; },
      limpar() { saida.innerHTML = ''; },
      async executar(code) {
        code = String(code || '').trim(); if (!code) return;
        if (hist[hist.length - 1] !== code) { hist.push(code); gravarHist(hist); }
        hi = hist.length; rascunho = '';
        inst.eco(code);
        instalarComandos(inst);
        try {
          const v = await avaliar(code);
          ultimos.unshift(v); ultimos.length = Math.min(ultimos.length, 6);
          window.$_ = v; for (let i = 1; i <= 5; i++) window['$' + i] = ultimos[i];
          if (!(v === undefined && /^\s*(help|clear|dir)\s*\(/.test(code))) inst.resultado(v);
          return v;
        } catch (e) { inst.erro(e); return e; }
      },
    };
    telas.add(inst);
    /* mostra o que já foi registrado desde o carregamento */
    buffer.slice(-200).forEach((b) => inst.addLog(b.nivel, b.args));
    if (!buffer.length) inst.addLog('info', ['Console pronto. Digite help() para ver os comandos.']);
    else inst.addLog('info', ['— fim do histórico do console · digite help() para ver os comandos —']);

    const ajustar = () => { ta.style.height = 'auto'; ta.style.height = Math.min(160, ta.scrollHeight) + 'px'; };
    const esconderSug = () => { sug.hidden = true; sug.innerHTML = ''; };
    ta.addEventListener('input', () => { ajustar(); esconderSug(); });
    ta.addEventListener('keydown', async (e) => {
      e.stopPropagation();   /* atalhos do app (E, Delete, Ctrl+Z…) não disparam enquanto se digita aqui */
      if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); esconderSug(); const c = ta.value; ta.value = ''; ajustar(); await inst.executar(c); return; }
      if (e.key === 'l' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); inst.limpar(); return; }
      if (e.key === 'Escape') { esconderSug(); return; }
      if (e.key === 'Tab') {
        e.preventDefault();
        const r = completar(ta.value, ta.selectionStart); if (!r || !r.lista.length) return;
        const aplicar = (nome) => { const p = ta.selectionStart; ta.value = ta.value.slice(0, p - r.prefixo.length) + nome + ta.value.slice(p); const np = p - r.prefixo.length + nome.length; ta.setSelectionRange(np, np); esconderSug(); ta.focus(); };
        if (r.lista.length === 1) { aplicar(r.lista[0]); return; }
        let comum = r.lista[0]; r.lista.forEach((k) => { while (!k.startsWith(comum)) comum = comum.slice(0, -1); });
        if (comum.length > r.prefixo.length) { aplicar(comum); return; }
        sug.hidden = false;
        sug.innerHTML = r.lista.slice(0, 80).map((k) => `<button type="button" class="cs-sug-it" data-k="${esc(k)}">${esc(k)}</button>`).join('') + (r.lista.length > 80 ? `<span class="cs-sug-mais">+${r.lista.length - 80}</span>` : '');
        sug.querySelectorAll('.cs-sug-it').forEach((b) => { b.onclick = () => aplicar(b.dataset.k); });
        return;
      }
      if (e.key === 'ArrowUp' && ta.selectionStart === 0 && ta.selectionEnd === 0 || (e.key === 'ArrowUp' && !ta.value.includes('\n'))) {
        if (!hist.length) return; e.preventDefault(); if (hi === hist.length) rascunho = ta.value; hi = Math.max(0, hi - 1); ta.value = hist[hi]; ajustar(); return;
      }
      if (e.key === 'ArrowDown' && (!ta.value.includes('\n') || ta.selectionStart === ta.value.length)) {
        if (hi >= hist.length) return; e.preventDefault(); hi++; ta.value = hi === hist.length ? rascunho : hist[hi]; ajustar();
      }
    });
    ['keyup', 'keypress'].forEach((t) => ta.addEventListener(t, (e) => e.stopPropagation()));
    raiz.querySelectorAll('.cs-f').forEach((cb) => cb.addEventListener('change', () => {
      filtros[cb.dataset.n] = cb.checked; if (cb.dataset.n === 'log') { filtros.info = cb.checked; filtros.debug = cb.checked; }
      saida.querySelectorAll('.cs-msg[data-n="' + cb.dataset.n + '"]').forEach((m) => { m.hidden = !cb.checked; });
    }));
    raiz.querySelector('[data-a="ajuda"]').onclick = () => inst.addLog('info', [AJUDA]);
    raiz.querySelector('[data-a="limpar"]').onclick = () => inst.limpar();
    saida.addEventListener('mouseup', () => { if (!String(window.getSelection && window.getSelection()).length) ta.focus(); });
    setTimeout(() => { try { ta.focus({ preventScroll: true }); } catch (e) { /* ignora */ } }, 50);
    inst.unmount = () => { telas.delete(inst); };
    return inst;
  }

  /* ---------- CSS ---------- */
  function css() {
    if (document.getElementById('console-css')) return;
    const st = document.createElement('style'); st.id = 'console-css';
    st.textContent = `
.cs-raiz { display:flex; flex-direction:column; height:100%; min-height:220px; background:#0d1117; color:#d1d5db; font: 12.5px/1.45 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
.cs-barra { display:flex; align-items:center; gap:10px; padding:5px 8px; border-bottom:1px solid #222a35; background:#111723; font-family: var(--font, sans-serif); font-size:12px; flex-wrap:wrap; }
.cs-barra label { display:flex; align-items:center; gap:3px; color:#9aa4b2; cursor:pointer; }
.cs-barra input { width:auto; margin:0; }
.cs-esp { flex:1; }
.cs-bt { background:#1b2433; border:1px solid #2a3547; color:#d1d5db; border-radius:6px; padding:2px 8px; cursor:pointer; font-size:12px; width:auto; }
.cs-bt:hover { background:#24324a; }
.cs-saida { flex:1 1 auto; overflow:auto; padding:6px 8px; outline:none; }
.cs-msg { padding:2px 0; border-bottom:1px solid #161d28; white-space:pre-wrap; word-break:break-word; display:flex; flex-wrap:wrap; gap:0 4px; align-items:flex-start; }
.cs-msg > .cs-val { display:inline-block; }
.cs-eco { color:#7aa2f7; }
.cs-res { color:#c0caf5; }
.cs-seta-res { color:#6b7280; }
.cs-warn { background:rgba(234,179,8,0.08); color:#facc15; }
.cs-error { background:rgba(239,68,68,0.1); color:#f87171; }
.cs-info .cs-texto, .cs-log .cs-texto { color:#d1d5db; }
.cs-str { color:#a5d6a7; } .cs-num { color:#90caf9; } .cs-bool { color:#ce93d8; } .cs-nul { color:#6b7280; } .cs-sym { color:#f48fb1; }
.cs-fn { color:#ffcc80; font-style:italic; } .cs-obj { color:#c0caf5; } .cs-dom { color:#80cbc4; } .cs-err { color:#f87171; }
.cs-exp { cursor:pointer; }
.cs-seta { color:#6b7280; display:inline-block; width:10px; }
.cs-filhos { padding-left:16px; border-left:1px dotted #2a3547; margin-left:4px; cursor:default; }
.cs-lin { white-space:nowrap; }
.cs-lin .cs-val { display:inline-block; white-space:normal; }
.cs-herdado .cs-chave { opacity:.6; }
.cs-chave { color:#e0af68; }
.cs-sug { display:flex; flex-wrap:wrap; gap:4px; padding:5px 8px; border-top:1px solid #222a35; max-height:96px; overflow:auto; background:#111723; }
.cs-sug-it { background:#1b2433; border:1px solid #2a3547; color:#c0caf5; border-radius:5px; padding:1px 6px; cursor:pointer; font:inherit; width:auto; }
.cs-sug-mais { color:#6b7280; }
.cs-entrada { display:flex; align-items:flex-start; gap:6px; padding:6px 8px; border-top:1px solid #222a35; background:#0b0f15; }
.cs-prompt { color:#7aa2f7; font-weight:700; line-height:20px; }
.cs-entrada textarea { flex:1; resize:none; background:transparent; border:none; outline:none; color:#e5e7eb; font:inherit; line-height:20px; padding:0; min-height:20px; box-shadow:none; }
`;
    document.head.appendChild(st);
  }

  /* ---------- registro ---------- */
  const view = {
    _inst: null,
    async mount(container) { css(); this._inst = montar(container); return this; },
    unmount() { try { this._inst && this._inst.unmount(); } catch (e) { /* ignora */ } this._inst = null; },
  };
  function registrar() {
    let ok = true;
    if (window.BSPLayout && BSPLayout.EDITOR_TYPES && !BSPLayout.EDITOR_TYPES.console) {
      BSPLayout.EDITOR_TYPES.console = {
        label: '⌨️ Console',
        async mount(container) { css(); return montar(container); },
        unmount(inst) { try { inst && inst.unmount && inst.unmount(); } catch (e) { /* ignora */ } },
      };
    } else if (!window.BSPLayout) ok = false;
    if (window.App && App.views) { if (!App.views.console) { App.views.console = view; if (App.titles) App.titles.console = '⌨️ Console'; } } else ok = false;
    return ok;
  }
  if (!registrar()) { const t = setInterval(() => { if (registrar()) clearInterval(t); }, 100); setTimeout(() => clearInterval(t), 15000); }

  window.ConsoleApp = { avaliar, montar, nomesGlobais, completar, get buffer() { return buffer.slice(); } };
})();
