/* js/steprecorder.js
 * [01/10/2026] NOVO (63ª rodada) — "Step events": gravador de passos do usuário. Registra, NA ORDEM, cada botão apertado/tela acessada (cliques, duplo clique, botão direito,
 * mudanças de campos, atalhos de teclado, arrastes/rolagem em canvas, erros do console) e guarda tudo num JSON para ser enviado (💾 Baixar JSON).
 *
 * Como usar: a pílula flutuante no canto inferior esquerdo (⏺ gravando / ⏸ pausado). Atalho: Ctrl+Alt+R liga/desliga. A gravação sobrevive a recarregar a página
 * (fica no localStorage, até 4000 passos; os mais antigos saem primeiro). 🗑 limpa. API: window.StepRecorder.{start,stop,toggle,clear,exportar,eventos}.
 *
 * Privacidade: valores de <input type=password> nunca são gravados; textos digitados em campos são gravados só no "change" (ao sair do campo) e cortados em 200 caracteres.
 * Nada sai do navegador: o arquivo só é gerado quando você clica em Baixar. */
(function () {
  'use strict';
  if (window.StepRecorder) return;
  const KEY = 'stepRecorder.v1', MAX = 4000;
  const S = { on: false, ev: [], t0: 0, n: 0, inicio: null, pill: null, saveTimer: 0, wheel: null, ptr: null };

  const lsGet = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; } };
  /* [380ª] "Esse arquivo de passos estava em torno de 400, cliquei para sair da página e acabou ficando com menos (113/114 passos)." — CAUSA: cada passo novo cancelava e
     recomeçava a espera de 400 ms. Com a página pesada os passos chegavam a cada 186 ms (mediana daquele arquivo) e nada foi salvo nos três minutos antes de a página ser
     fechada. Agora cada passo vai na hora para a caixa-preta (segunda linha de execução, js/caixa-preta-380.js), e o localStorage guarda só os últimos 300, no máximo de
     2 em 2 s e sem recomeçar a espera (os 4.000 passos inteiros não cabiam nele: passavam do limite e a gravação falhava calada). */
  const CP = () => window.CaixaPreta380 && CaixaPreta380.ligada();
  const paraDisco = () => JSON.stringify({ on: S.on, inicio: S.inicio, n: S.n, ev: CP() ? S.ev.slice(-300) : S.ev });
  const salvar = () => {
    if (S.saveTimer) return;
    S.saveTimer = setTimeout(() => { S.saveTimer = 0; try { localStorage.setItem(KEY, paraDisco()); } catch (e) { /* cheio/bloqueado: segue em memória */ } }, CP() ? 2000 : 400);
  };
  const mapaOn = () => { try { return localStorage.getItem(KEY + '.mapa') === '1'; } catch (_) { return false; } };
  /** [312ª] o mapa em uso: o do 3D aberto, senão o do 2D, senão o mapa atual salvo */
  async function mapaEmUso() {
    const V = window.View3D; if (V && V._engine && V._map) return V._map;
    const M = window.MapView; if (M && M._map) return M._map;
    if (window.DB && DB.getOrCreateSingleMap) return await DB.getOrCreateSingleMap();
    return null;
  }
  const cut = (s, n) => { s = String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); return s.length > n ? s.slice(0, n) + '…' : s; };

  // ---- descrição de um elemento alvo -------------------------------------------------------------------------------------------------
  const INTERATIVO = 'button,a,input,select,textarea,summary,label,canvas,[role=button],[role=tab],[role=menuitem],[onclick],.btn,[data-action],[data-view],[data-tool]';
  const seg = (el) => el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (el.classList && el.classList.length ? '.' + Array.from(el.classList).slice(0, 2).join('.') : '');
  function descrever(t) {
    if (!t || !t.closest) return { tag: String(t && t.nodeName || '?') };
    const el = t.closest(INTERATIVO) || t;
    const d = { tag: el.tagName.toLowerCase() };
    if (el.id) d.id = el.id;
    if (el.name) d.name = el.name;
    if (el.type && (el.tagName === 'INPUT' || el.tagName === 'BUTTON')) d.type = el.type;
    if (el.classList && el.classList.length) d.classe = Array.from(el.classList).slice(0, 4).join(' ');
    const txt = cut(el.tagName === 'INPUT' || el.tagName === 'SELECT' || el.tagName === 'TEXTAREA' ? '' : (el.innerText || el.textContent), 60);
    if (txt) d.texto = txt;
    const tit = el.getAttribute && (el.getAttribute('aria-label') || el.getAttribute('title'));
    if (tit) d.titulo = cut(tit, 80);
    if (el.tagName === 'INPUT' && el.placeholder) d.placeholder = cut(el.placeholder, 40);
    if (el.tagName === 'LABEL' || el.closest('label')) { const lb = el.closest('label'); if (lb) d.rotulo = cut(lb.innerText, 50); }
    if (el.dataset) { const k = Object.keys(el.dataset).slice(0, 5); if (k.length) { d.data = {}; k.forEach((q) => { d.data[q] = cut(el.dataset[q], 40); }); } }
    // caminho curto (até 4 ancestrais) e contexto (tela do Workspace / janela)
    const cam = []; let p = el.parentElement;
    for (let i = 0; p && i < 4 && p !== document.body; i++, p = p.parentElement) cam.push(seg(p));
    if (cam.length) d.caminho = cam;
    const leaf = el.closest('.bsp-leaf');
    if (leaf) {
      const sel = leaf.querySelector('select');
      d.tela = cut(sel && sel.selectedOptions && sel.selectedOptions[0] ? sel.selectedOptions[0].text : '', 40) || undefined;
    }
    const jan = el.closest('.map-panel, .map2d-props-panel, .modal, [role=dialog], .flashcard3d-overlay, .settings-modal, [class*=panel]');
    if (jan) { const h = jan.querySelector('h1,h2,h3,.map-panel-title,.modal-title,[class*=title]'); const ti = cut(h && h.innerText, 50); d.janela = ti ? ti : seg(jan); }
    return d;
  }
  function valorDe(el) {
    if (!el) return undefined;
    if (el.type === 'password') return '(oculto)';
    if (el.type === 'checkbox' || el.type === 'radio') return !!el.checked;
    if (el.tagName === 'SELECT') return cut(el.selectedOptions && el.selectedOptions[0] ? el.selectedOptions[0].text : el.value, 80) + ' [' + cut(el.value, 60) + ']';
    if (el.type === 'file') return cut(Array.from(el.files || []).map((f) => f.name).join(', '), 120);
    return cut(el.value != null ? el.value : el.textContent, 200);
  }

  // ---- registro ---------------------------------------------------------------------------------------------------------------------
  function reg(tipo, dados) {
    if (!S.on) return;
    const agora = Date.now();
    const e = Object.assign({ n: ++S.n, t: new Date(agora).toISOString(), ms: agora - S.t0, tipo }, dados || {});
    S.ev.push(e);
    if (S.ev.length > MAX) S.ev.splice(0, S.ev.length - MAX);
    if (CP()) { try { CaixaPreta380.passo(S.inicio, e); } catch (er) { try { CaixaPreta380.passo(S.inicio, JSON.parse(JSON.stringify(e))); } catch (e2) { /* passo com algo que não dá para copiar */ } } }
    atualizarPilula(); salvar();
    return e;
  }
  const naPilula = (t) => !!(S.pill && t && t.nodeType === 1 && S.pill.contains(t));
  const mods = (e) => { const m = []; if (e.ctrlKey) m.push('Ctrl'); if (e.altKey) m.push('Alt'); if (e.shiftKey) m.push('Shift'); if (e.metaKey) m.push('Meta'); return m.length ? m.join('+') : undefined; };
  const campoTexto = (t) => t && t.nodeType === 1 && (t.tagName === 'TEXTAREA' || t.isContentEditable || (t.tagName === 'INPUT' && !/^(checkbox|radio|button|range|color|file|submit)$/.test(t.type)));

  function flushWheel() {
    if (!S.wheel) return; const w = S.wheel; S.wheel = null;
    reg('rolagem', { alvo: w.alvo, deltaY: Math.round(w.dy), deltaX: Math.round(w.dx), eventos: w.n, mods: w.mods });
  }
  function ligar() {
    const opt = { capture: true, passive: true };
    const clique = (nome) => (e) => {
      if (!S.on || naPilula(e.target)) return;
      const r = reg(nome, { botao: e.button, alvo: descrever(e.target), x: Math.round(e.clientX), y: Math.round(e.clientY), mods: mods(e), estado: estado354(e) });
      medirResposta354(r);
    };
    window.addEventListener('click', clique('clique'), opt);
    window.addEventListener('dblclick', clique('duplo-clique'), opt);
    window.addEventListener('contextmenu', clique('botao-direito'), opt);
    window.addEventListener('auxclick', (e) => { if (e.button === 1) clique('botao-meio')(e); }, opt);
    window.addEventListener('change', (e) => {
      if (!S.on || naPilula(e.target)) return;
      reg('campo', { alvo: descrever(e.target), valor: valorDe(e.target) });
    }, opt);
    window.addEventListener('keydown', (e) => {
      if (!S.on || e.repeat || naPilula(e.target)) return;
      const especial = e.ctrlKey || e.altKey || e.metaKey || e.key.length > 1;   // Enter, Escape, Setas, F-keys, Delete...
      if (campoTexto(e.target) && !especial) return;      // digitação normal em campo: só o "change" interessa
      if (e.key === 'Shift' || e.key === 'Control' || e.key === 'Alt' || e.key === 'Meta') return;
      const r = reg('tecla', { tecla: e.key, codigo: e.code, mods: mods(e), em: campoTexto(e.target) ? descrever(e.target) : (e.target && e.target.tagName ? e.target.tagName.toLowerCase() : undefined), estado: campoTexto(e.target) ? undefined : estado354(e) });
      medirResposta354(r);
    }, opt);
    window.addEventListener('wheel', (e) => {
      if (!S.on || naPilula(e.target)) return;
      if (!S.wheel) S.wheel = { alvo: descrever(e.target), dx: 0, dy: 0, n: 0, mods: mods(e), timer: 0 };
      S.wheel.dx += e.deltaX; S.wheel.dy += e.deltaY; S.wheel.n++;
      clearTimeout(S.wheel.timer); S.wheel.timer = setTimeout(flushWheel, 450);
    }, opt);
    // arraste/ação em canvas (2D/3D): 1 passo por gesto, com deslocamento e duração (não grava cada movimento)
    window.addEventListener('pointerdown', (e) => {
      if (!S.on || naPilula(e.target) || !(e.target && e.target.tagName === 'CANVAS')) return;
      S.ptr = { x: e.clientX, y: e.clientY, t: Date.now(), alvo: descrever(e.target), botao: e.button, mods: mods(e) };
    }, opt);
    window.addEventListener('pointerup', (e) => {
      const p = S.ptr; S.ptr = null; if (!S.on || !p) return;
      const dx = Math.round(e.clientX - p.x), dy = Math.round(e.clientY - p.y);
      if (Math.abs(dx) > 5 || Math.abs(dy) > 5) reg('arraste-canvas', { alvo: p.alvo, botao: p.botao, de: [Math.round(p.x), Math.round(p.y)], dx, dy, duracaoMs: Date.now() - p.t, mods: p.mods });
    }, opt);
    window.addEventListener('hashchange', () => reg('navegacao', { url: location.href }));
    window.addEventListener('popstate', () => reg('navegacao', { url: location.href }));
    document.addEventListener('visibilitychange', () => reg('visibilidade', { estado: document.visibilityState }));
    window.addEventListener('bsp-foco-mudou', () => reg('foco-painel', {}));
    window.addEventListener('error', (e) => reg('erro-js', { mensagem: cut(e.message, 300), arquivo: cut(e.filename, 120), linha: e.lineno }));
    window.addEventListener('unhandledrejection', (e) => reg('erro-promessa', { mensagem: cut(e.reason && (e.reason.stack || e.reason.message || e.reason), 300) }));
    ['error', 'warn'].forEach((nivel) => {
      const orig = console[nivel];
      console[nivel] = function () { try { if (S.on) reg('console-' + nivel, { mensagem: cut(Array.from(arguments).map((a) => (a && a.message) || (typeof a === 'string' ? a : (function () { try { return JSON.stringify(a); } catch (_) { return String(a); } })())).join(' '), 300) }); } catch (_) { /* ignora */ } return orig.apply(this, arguments); };
    });
    window.addEventListener('keydown', (e) => { if (e.ctrlKey && e.altKey && (e.key === 'r' || e.key === 'R')) { e.preventDefault(); API.toggle(); } });
    window.addEventListener('beforeunload', () => { if (S.on) { reg('descarregar-pagina', {}); try { localStorage.setItem(KEY, paraDisco()); } catch (e) { /* ignora */ } } });
  }

  // ---- [354ª] detalhes que faltavam nos arquivos ------------------------------------------------------------------------------------
  /* Pedido (verbatim): "Sobre os arquivos de passos [...], identifique detalhes que não apareceram nos arquivos conforme os relatos feitos e
     que seriam úteis se estivessem ali." Nos 6 arquivos enviados havia só o que foi clicado/teclado. Faltava, e agora vai junto:
       • estado — em cada clique e tecla: tela (2D/3D), modo (Desenho/Navegação, Edição), ferramenta, o que está selecionado, modo especial
         ligado que segura os cliques do 2D, ponteiro travado, ferramenta do rodapé do 3D, o que está NA MIRA (tipo, id, distância) e as ações
         do E para ele, viagem do gancho em curso; (relatos: "E não funciona", "a porta de cima pega o clique", "parou de selecionar", gancho)
       • respostaMs — quanto o app levou para desenhar o quadro seguinte ao clique/tecla (relato: "demora uns 12 s para responder");
       • travada — cada tarefa da página que segurou a tela por ≥ 200 ms, com o passo em que aconteceu;
       • quadro-lento — no 3D, quadros de ≥ 700 ms (relato: ciclos de 5 fps e 1 fps);
       • memoria — a cada 60 s: memória do JS, nós da página e ouvintes nos painéis abertos (relato: "fica muito lento depois de algum tempo");
       • diagnostico-db — leituras pesadas do banco (todos os mapas, um mapa inteiro) com o tempo gasto;
       • diagnostico-gancho / diagnostico-tecla-e / diagnostico-duplo-clique-3d — por que o gancho não saiu, o que o E e o duplo clique fizeram. */
  const cutId = (x) => (x == null ? undefined : String(x).slice(0, 40));
  function estado354(ev) {
    const o = {};
    try {
      const V = window.View3D, M = window.MapView, no3D = !!(V && V._running && V._container && V._container.isConnected);
      o.tela = no3D ? '3D' : (M && M._renderer && M._renderer.canvas && M._renderer.canvas.isConnected ? '2D' : (document.body.className.match(/view-[a-z0-9-]+/g) || []).join(' '));
      if (no3D) {
        o.modo3D = V._modelarObjetosHabilitado ? 'Edição' : 'Navegação'; o.ponteiroTravado = !!document.pointerLockElement;
        if (V._buildTool) o.ferramenta3D = cutId(V._buildTool.tipo || V._buildTool.id || V._buildTool);
        if (window.Interacao && Interacao.mira) { const m = Interacao.mira(V, 60), pk = m && m.malha && m.malha.userData && m.malha.userData.pick; if (m) o.mira = { tipo: pk ? pk.type : (m.obj ? 'object' : '?'), id: cutId(pk && pk.ref ? pk.ref.id : (m.obj && m.obj.id)), dist: +(+m.dist || 0).toFixed(2), parte: cutId(m.parte), movel: !!m.movel }; }
        if (window.Interacao && Interacao.resolverTodos && ev && ev.code === 'KeyE') o.acoesE = Interacao.resolverTodos(V).map((r) => r.id + ': ' + r.rotulo).slice(0, 5);
        const G = window.GrapplingHookEngine; if (G && (G.viagem || G.ultimoMotivo354)) o.gancho = { emViagem: !!G.viagem, ultimoMotivo: G.ultimoMotivo354 || undefined };
        const R = V._engine && V._engine.renderer; if (R && R.info) o.render = { chamadas: R.info.render.calls, triangulos: R.info.render.triangles, programas: (R.info.programs || []).length, geometrias: R.info.memory.geometries, texturas: R.info.memory.textures };
        /* [366ª] "o FPS varia muito andando numa estrada extensa com curvas — adicione mais informações no gravador de passos, se precisar":
           posição da câmera, FPS suavizado, tempo dos quadros (média / pior / quantos passaram de 33 ms nos últimos ~2 s) e, perto de uma
           estrada, qual é, em que metro dela a câmera está e quantos pontos o traçado tem. */
        try {
          const cam = V._camera; if (cam) o.camera = { x: +(+cam.x || 0).toFixed(1), y: +(+cam.y || 0).toFixed(1), z: +(+cam.z || 0).toFixed(1) };
          if (V._fpsSmoothed) o.fps = Math.round(V._fpsSmoothed);
          quadros366(); const q = _q366.t.slice(-120); if (q.length > 4) { let sm = 0, pior = 0, lentos = 0; q.forEach((d) => { sm += d; if (d > pior) pior = d; if (d > 33) lentos++; }); o.quadrosMs = { media: +(sm / q.length).toFixed(1), pior: Math.round(pior), acima33ms: lentos, n: q.length }; }
          const mp = V._map, TR = window.Tracado; if (cam && mp && TR && TR.maisProximoMundo) { let mel = null; (mp.objects || []).forEach((ob) => { if (ob.tipo !== 'estrada') return; try { const r = TR.maisProximoMundo(ob, cam.x, cam.z); if (r && (!mel || r.d < mel.d)) mel = { d: r.d, s: r.s, nome: ob.nome || ob.id, pts: (TR.amostrar(ob, 2).pts || []).length }; } catch (e) { /* ignora */ } }); if (mel && mel.d < 60) o.estrada = { nome: cutId(mel.nome), metro: Math.round(mel.s || 0), dist: +(+mel.d || 0).toFixed(1), pontos: mel.pts }; }
        } catch (e) { /* ignora */ }
      } else if (M && M._renderer) {
        const R = M._renderer; o.modo2D = M._navMode ? 'Navegação' : 'Desenho'; o.ferramenta = M._ptool || undefined; o.zoom = R.view && R.view.zoom ? +(+R.view.zoom).toFixed(3) : undefined;
        const sel = { objeto: cutId(R.selectedObjectId || M._selectedObjectId), parede: cutId(R.selectedWallId), porta: cutId(R.selectedDoorId), janela: cutId(R.selectedWindowId), texto: cutId(R.selectedTextId), varios: (M._toolSelection && M._toolSelection.size) || undefined };
        Object.keys(sel).forEach((k) => { if (sel[k] == null) delete sel[k]; }); if (Object.keys(sel).length) o.selecao = sel;
        if (window.Correcoes354a) { const lig = Correcoes354a.modosLigados(M).map((x) => x[0]); if (lig.length) o.modosQueSeguramOClique = lig; }
        if (M._hoverId || R.hoverObjectId) o.destaque = cutId(M._hoverId || R.hoverObjectId);
      }
      const pj = document.querySelectorAll('.map2d-props-panel:not([style*="display: none"])').length; if (pj) o.paineisAbertos = pj;
    } catch (e) { o.erro = String((e && e.message) || e).slice(0, 120); }
    return o;
  }
  /* [366ª] amostrador de tempo dos quadros (só enquanto o 3D está aberto; para sozinho fora dele) */
  const _q366 = { t: [], on: false, ult: 0 };
  function quadros366() {
    if (_q366.on) return; _q366.on = true; _q366.ult = performance.now();
    const passo = (agora) => { const V = window.View3D; if (!(V && V._running)) { _q366.on = false; _q366.t.length = 0; return; } _q366.t.push(agora - _q366.ult); _q366.ult = agora; if (_q366.t.length > 240) _q366.t.splice(0, 120); requestAnimationFrame(passo); };
    requestAnimationFrame(passo);
  }
  function medirResposta354(r) {
    if (!r) return; const t0 = performance.now();
    requestAnimationFrame(() => setTimeout(() => { r.respostaMs = Math.round(performance.now() - t0); if (r.respostaMs > 300) salvar(); }, 0));
  }
  try {
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (!S.on || e.duration < 200) return; reg('travada', { duracaoMs: Math.round(e.duration), duranteOPasso: S.n - 1, tela: (estado354(null) || {}).tela }); })).observe({ type: 'longtask' });
  } catch (e) { /* navegador sem longtask */ }
  (function quadros() {
    let ult = performance.now(), avisos = 0, tA = 0;
    const f = (t) => { const dt = t - ult; ult = t; const V = window.View3D; if (S.on && dt >= 700 && V && V._running && !document.hidden) { const ag = performance.now(); if (ag - tA > 3000) avisos = 0; if (avisos < 5) { avisos++; tA = ag; const E = V._engine, ss = E && E._ss; reg('quadro-lento', { ms: Math.round(dt), filaMontagem: ss && ss.fila ? ss.fila.length : undefined, chamadas: E && E.renderer && E.renderer.info ? E.renderer.info.render.calls : undefined }); } } if (!window.Repouso378) requestAnimationFrame(f); };
    /* [378ª] só com o gravador ligado e o Ver em 3D na tela: antes este laço (e os quadros da página inteira que ele obriga) nunca parava */
    if (window.Repouso378) Repouso378.laco('gravador: quadro lento', (t) => { if (t - ult > 5000) ult = t; f(t); }, () => S.on && window.View3D && View3D._running); else requestAnimationFrame(f);
  })();
  setInterval(() => {
    if (!S.on) return; const o = {};
    try { const pm = performance.memory; if (pm) o.heapMB = Math.round(pm.usedJSHeapSize / 1048576); } catch (e) { /* ignora */ }
    o.nosDaPagina = document.getElementsByTagName('*').length;
    const ult = S._mem354; if (ult && Math.abs((o.heapMB || 0) - (ult.heapMB || 0)) < 8 && Math.abs(o.nosDaPagina - ult.nosDaPagina) < 300 && Date.now() - ult.t < 300000) return;
    S._mem354 = Object.assign({ t: Date.now() }, o); reg('memoria', o);
  }, 60000);
  function vigiarDB() {
    const DB = window.DB; if (!DB || DB._grav354) return !!(DB && DB._grav354); DB._grav354 = true;
    ['getAllMaps', 'getMap'].forEach((fn) => { const f0 = DB[fn]; if (typeof f0 !== 'function') return; DB[fn] = async function () { const t0 = performance.now(); try { return await f0.apply(this, arguments); } finally { const ms = performance.now() - t0; if (S.on && ms > 300) { let pilha = ''; try { pilha = String(new Error().stack || '').split('\n').slice(2, 6).map((l) => l.trim().replace(/^at /, '').replace(/\(?(https?|file):\/\/[^)]*\/(js\/[^):]+)(:\d+):\d+\)?/, '$2$3')).join(' ← '); } catch (e) { /* ignora */ } reg('diagnostico-db', { funcao: 'DB.' + fn, ms: Math.round(ms), chamadoPor: pilha.slice(0, 240) }); } } }; });
    return true;
  }
  if (!vigiarDB()) { const iv = setInterval(() => { if (vigiarDB()) clearInterval(iv); }, 1000); setTimeout(() => clearInterval(iv), 60000); }

  // ---- pílula de controle -----------------------------------------------------------------------------------------------------------
  function criarPilula() {
    const css = document.createElement('style');
    css.textContent = '#step-rec{position:fixed;left:8px;bottom:8px;z-index:2147483000;font:12px system-ui,sans-serif;color:#e5e7eb;background:rgba(17,24,39,.92);border:1px solid #374151;border-radius:999px;padding:3px 4px 3px 8px;display:flex;align-items:center;gap:4px;box-shadow:0 2px 10px rgba(0,0,0,.4);user-select:none}' +
      '#step-rec button{all:unset;cursor:pointer;padding:2px 7px;border-radius:999px;font-size:12px}#step-rec button:hover{background:#374151}' +
      '#step-rec .dot{width:9px;height:9px;border-radius:50%;background:#6b7280}#step-rec.on .dot{background:#ef4444;animation:srp 1.2s infinite}@keyframes srp{50%{opacity:.35}}' +
      '#step-rec .acoes{display:flex;gap:2px}#step-rec.min .acoes{display:none}';
    document.head.appendChild(css);
    const p = document.createElement('div'); p.id = 'step-rec'; p.setAttribute('data-step-recorder', '1');
    p.innerHTML = '<span class="dot"></span><span class="cnt" title="Passos gravados">0</span><span class="acoes">' +
      '<button data-a="toggle" title="Gravar / pausar (Ctrl+Alt+R)">⏺ Gravar</button><button data-a="baixar" title="Baixar os passos em JSON">💾 JSON</button><button data-a="limpar" title="Apagar os passos gravados">🗑</button></span><button data-a="min" title="Recolher / expandir">⇔</button>';
    p.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      const a = b.dataset.a;
      if (a === 'toggle') API.toggle(); else if (a === 'baixar') API.exportar(); else if (a === 'limpar') { if (confirm('Apagar os ' + S.ev.length + ' passos gravados?')) API.clear(); } else if (a === 'min') { p.classList.toggle('min'); try { localStorage.setItem(KEY + '.min', p.classList.contains('min') ? '1' : '0'); } catch (_) { /* ignora */ } }
    });
    try { if (localStorage.getItem(KEY + '.min') === '1') p.classList.add('min'); } catch (_) { /* ignora */ }
    document.body.appendChild(p); S.pill = p; aplicarPilula(); atualizarPilula();
  }
  /** [65ª] A pílula só aparece se o checkbox das configurações estiver marcado (padrão: DESLIGADA; o gravador também começa desligado). */
  const pilulaOn = () => { try { return localStorage.getItem(KEY + '.pill') === '1'; } catch (_) { return false; } };
  function aplicarPilula() { if (S.pill) S.pill.style.display = pilulaOn() ? '' : 'none'; }
  function atualizarPilula() {
    const p = S.pill; if (!p) return;
    p.classList.toggle('on', S.on);
    p.querySelector('.cnt').textContent = String(S.ev.length);
    const tg = p.querySelector('[data-a=toggle]'); if (tg) tg.textContent = S.on ? '⏸ Pausar' : '⏺ Gravar';
  }

  // ---- API --------------------------------------------------------------------------------------------------------------------------
  function contexto() {
    let versao = ''; try { const m = document.querySelector('script[src*="app.js"]'); versao = m ? m.getAttribute('src') : ''; } catch (_) { /* ignora */ }
    return { url: location.href, navegador: navigator.userAgent, janela: [innerWidth, innerHeight], tela: [screen.width, screen.height], pixelRatio: devicePixelRatio, idioma: navigator.language, classesBody: cut(document.body.className, 160), script: versao };
  }
  const API = {
    start() { if (S.on) return; S.on = true; if (!S.t0 || !S.ev.length) { S.t0 = Date.now(); S.inicio = new Date().toISOString(); } reg('inicio-gravacao', contexto()); try { const pv = window.RenderBudget373 && RenderBudget373.placa(); if (pv) reg('diagnostico-placa-de-video', pv); } catch (e) { /* ignora */ } atualizarPilula(); salvar(); },   /* [373ª] placa de vídeo usada pelo navegador (software = SwiftShader/WARP) */
    stop() { if (!S.on) return; flushWheel(); reg('fim-gravacao', {}); S.on = false; atualizarPilula(); salvar(); },
    toggle() { S.on ? API.stop() : API.start(); },
    clear() { if (CP()) CaixaPreta380.limparPassos(); S.ev = []; S.n = 0; S.t0 = Date.now(); S.inicio = new Date().toISOString(); atualizarPilula(); salvar(); },
    eventos() { return S.ev.slice(); },
    /** [64ª] passo de diagnóstico enviado pelo próprio app (ex.: resultado de uma reconstrução 3D) -- só grava se a gravação estiver ligada. */
    diag(tipo, dados) { try { reg('diagnostico-' + tipo, dados); } catch (e) { /* ignora */ } },
    ativo() { return S.on; },
    pilulaVisivel() { return pilulaOn(); },
    pilula(v) { try { localStorage.setItem(KEY + '.pill', v ? '1' : '0'); } catch (_) { /* ignora */ } aplicarPilula(); },
    /** [312ª] pedido verbatim: "na seção '⏺ Gravador de passos', deve ter a opção para poder incluir o mapa utilizado junto (embutido) no JSON para a análise." */
    incluirMapa(v) { if (v === undefined) return mapaOn(); try { localStorage.setItem(KEY + '.mapa', v ? '1' : '0'); } catch (_) { /* ignora */ } document.querySelectorAll('input[id$="-mapa"]').forEach((c) => { if (/steps(2d|3d)?-mapa$/.test(c.id)) c.checked = !!v; }); },
    /** HTML da seção "⏺ Gravador de passos" (mesmo bloco em Configurações do app, 2D e 3D); `idp` = prefixo dos ids. Ligar com `wireControls(raiz, idp)`. */
    controlsHtml(idp) {
      return '<p style="font-size:12.5px; color:var(--text-dim)">Grava, na ordem, cada botão, campo, tecla e tela que você usa (com hora), para baixar um arquivo JSON e enviar para análise de problemas. Desligado por padrão. Nada sai do aparelho; senhas nunca são gravadas e textos longos são cortados. Atalho: Ctrl+Alt+R. Para problemas no painel de propriedades do 3D, ligue ANTES de abri-lo. <b>Abertura do app:</b> recarregue a página com a gravação ligada — o passo "abertura-do-app" guarda os tempos da abertura (scripts, tarefas longas, leituras do banco, memória) para análise de lentidão.</p>' +
        '<label class="radio-opt"><input type="checkbox" id="' + idp + '-pilula"' + (pilulaOn() ? ' checked' : '') + '><span><span class="t">Mostrar a pílula do gravador (canto inferior esquerdo)</span><br><span class="d">Desmarcado (padrão): a pílula fica escondida; a gravação continua podendo ser ligada pelos botões abaixo ou por Ctrl+Alt+R.</span></span></label>' +
        '<label class="radio-opt"><input type="checkbox" id="' + idp + '-mapa"' + (mapaOn() ? ' checked' : '') + '><span><span class="t">Incluir o mapa em uso, embutido no JSON</span><br><span class="d">Junta ao arquivo o mapa aberto (o do 3D, senão o do 2D, senão o mapa atual), no mesmo formato de “Exportar mapa” — dá para reproduzir o problema com o mesmo mapa. Fotos de ambiente não vão (o arquivo ficaria enorme).</span></span></label>' +
        '<div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap; margin-top:8px"><button type="button" class="btn secondary sm" id="' + idp + '-toggle">⏺ Gravar</button><button type="button" class="btn secondary sm" id="' + idp + '-baixar">💾 Baixar JSON</button><button type="button" class="btn secondary sm" id="' + idp + '-limpar">🗑 Limpar</button><span id="' + idp + '-info" style="font-size:11.5px; color:var(--text-dim)"></span></div>';
    },
    wireControls(raiz, idp) {
      if (!raiz) return;
      const q = (x) => raiz.querySelector('#' + idp + '-' + x);
      /* [336ª] "O texto 'Gravando — x passos' [...] deve ficar com a bolinha vermelha intermitente também indicando que está gravando." — e o
         número acompanha ao vivo enquanto a seção está aberta */
      if (!document.getElementById('sr336-css')) { const st = document.createElement('style'); st.id = 'sr336-css'; st.textContent = '.sr336-dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:#6b7280;margin-right:6px;vertical-align:middle}.sr336-dot.on{background:#ef4444;animation:sr336 1.2s infinite}@keyframes sr336{50%{opacity:.25}}'; document.head.appendChild(st); }
      const att = () => { const bt = q('toggle'), inf = q('info'); if (bt) bt.textContent = S.on ? '⏸ Pausar' : '⏺ Gravar'; if (inf) { const h = '<span class="sr336-dot' + (S.on ? ' on' : '') + '"></span>' + (S.on ? 'Gravando — ' : 'Parado — ') + S.ev.length + ' passos'; if (inf._h336 !== h) { inf.innerHTML = h; inf._h336 = h; } } };
      { const iv = setInterval(() => { const inf = q('info'); if (!inf || !inf.isConnected) { clearInterval(iv); return; } att(); }, 500); }
      const pc = q('pilula'); if (pc) pc.onchange = () => API.pilula(pc.checked);
      const mc = q('mapa'); if (mc) mc.onchange = () => API.incluirMapa(mc.checked);   /* [312ª] */
      const bt = q('toggle'); if (bt) bt.onclick = () => { API.toggle(); att(); };
      const bx = q('baixar'); if (bx) bx.onclick = () => API.exportar();
      const lm = q('limpar'); if (lm) lm.onclick = () => { if (confirm('Apagar os ' + S.ev.length + ' passos gravados?')) { API.clear(); att(); } };
      att();
    },
    async exportar(opc) {
      flushWheel();
      const fim = new Date();
      const dados = { app: 'catalogacao-itens', formato: 'step-events/1', gravacao: Object.assign({ inicio: S.inicio, exportadoEm: fim.toISOString(), totalPassos: S.ev.length }, contexto()), passos: S.ev };
      try { if (CP()) { const L = await CaixaPreta380.historico(10); if (L.length) dados.paradasDaPagina = L; } } catch (e) { /* ignora */ }   /* [380ª] as últimas vezes em que a página parou de responder: quando, quanto durou, o que a pessoa fez e a função em que ficou */
      try { if (window.Quebra376) dados.quebras = await Quebra376.paraArquivo(); } catch (e) { /* ignora */ }   /* [376ª] o que se sabe das vezes em que a página quebrou */
      /* [312ª] mapa embutido (opcional): { versao, exportadoEm, maps: [mapa] } — o mesmo formato que o app importa */
      const comMapa = opc && opc.mapa != null ? !!opc.mapa : mapaOn();
      if (comMapa) {
        try {
          const m = await mapaEmUso();
          if (m) { const copia = JSON.parse(JSON.stringify(m)); dados.mapaEmbutido = { versao: 1, exportadoEm: fim.toISOString(), origem: m === (window.View3D && View3D._map) ? 'Ver em 3D' : (m === (window.MapView && MapView._map) ? 'Mapa 2D' : 'mapa atual'), maps: [copia] }; dados.gravacao.mapa = { id: copia.id, nome: copia.nome, objetos: (copia.objects || []).length, paredes: (copia.walls || []).length }; }
          else dados.gravacao.mapa = { erro: 'nenhum mapa aberto ou salvo' };
        } catch (e) { dados.gravacao.mapa = { erro: String((e && e.message) || e) }; }
      }
      const p2 = (n) => String(n).padStart(2, '0');
      const nome = 'passos-' + fim.getFullYear() + p2(fim.getMonth() + 1) + p2(fim.getDate()) + '-' + p2(fim.getHours()) + p2(fim.getMinutes()) + p2(fim.getSeconds()) + '.json';
      if (window.Utils && Utils.downloadJSON) Utils.downloadJSON(dados, nome);
      else { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' })); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
      return dados;
    },
  };
  window.StepRecorder = API;
  /** [380ª] junta os passos que só a caixa-preta tem: os mais velhos que os 300 do localStorage e os que vieram depois da última gravação (página fechada à força) */
  function recuperar380() {
    if (!CP() || !S.inicio) return; const ini = S.inicio, ate = S.n;
    CaixaPreta380.ler('passos', ini).then((L) => {
      if (!L.length || S.inicio !== ini) return; const da = new Map(L.map((x) => [x.e.n + '|' + x.e.t, x.e]));
      const novos = S.ev.filter((e) => e.n > ate), velhos = S.ev.filter((e) => e.n <= ate); velhos.forEach((e) => da.set(e.n + '|' + e.t, e)); novos.forEach((e) => da.delete(e.n + '|' + e.t));
      const base = [...da.values()].sort((a, b) => (a.n - b.n) || (a.ms - b.ms)), perdidos = base.filter((e) => e.n > ate).length;
      if (perdidos) novos.forEach((e) => { e.n += perdidos; }); S.n += perdidos; S.ev = base.concat(novos).slice(-MAX); if (perdidos) reg('diagnostico-passos-recuperados', { quantos: perdidos }); atualizarPilula();
    }).catch(() => {});
    CaixaPreta380.enxugar(ini);
  }

  function iniciar() {
    const salvo = lsGet();
    if (salvo && Array.isArray(salvo.ev)) { S.ev = salvo.ev.slice(-MAX); S.n = salvo.n || S.ev.length; S.inicio = salvo.inicio || null; S.t0 = S.inicio ? Date.parse(S.inicio) : Date.now(); recuperar380(); }
    ligar(); criarPilula();
    /* [336ª] a gravação continua depois de recarregar mesmo com a pílula escondida (antes só continuava com a pílula à mostra) */
    if (salvo && salvo.on) { S.on = true; reg('pagina-carregada', contexto()); atualizarPilula(); perfilAbertura(); }
  }
  /* [336ª] "Verifique se grava também o boot do app para eu poder passar para você para análise." — antes só ficava o passo
     "pagina-carregada" (sem tempos). Agora, gravando, cada abertura da página gera o passo "abertura-do-app" com: tempos da navegação
     (HTML recebido, DOM interativo, DOMContentLoaded, load), quando a página ficou ociosa, as tarefas longas (> 50 ms) da thread principal,
     os scripts (quantos, KB e os mais lentos para chegar), as leituras/gravações do IndexedDB na abertura (por função: vezes, ms e KB),
     memória do JS e quantos mapas estão carregados por inteiro × só a lista. Tudo medido no próprio navegador; nada sai do aparelho. */
  const _lt336 = [];
  try { new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (_lt336.length < 400) _lt336.push([Math.round(e.startTime), Math.round(e.duration)]); })).observe({ type: 'longtask', buffered: true }); } catch (e) { /* navegador sem longtask */ }
  function perfilAbertura() {
    const t0 = performance.now(); let ultimoLongo = 0;
    const pronto = () => {
      const fimLt = _lt336.length ? _lt336[_lt336.length - 1][0] + _lt336[_lt336.length - 1][1] : 0;
      if (performance.now() - t0 < 20000 && (document.readyState !== 'complete' || performance.now() - Math.max(fimLt, ultimoLongo) < 2500)) { ultimoLongo = Math.max(ultimoLongo, fimLt); return setTimeout(pronto, 700); }
      try { reg('abertura-do-app', medirAbertura()); } catch (e) { reg('abertura-do-app', { erro: String((e && e.message) || e) }); }
    };
    setTimeout(pronto, 1500);
  }
  function medirAbertura() {
    const r = (x) => Math.round(x), nav = (performance.getEntriesByType('navigation') || [])[0] || {};
    const scripts = (performance.getEntriesByType('resource') || []).filter((e) => e.initiatorType === 'script' || /\.js(\?|$)/.test(e.name));
    const kb = (b) => Math.round((b || 0) / 1024);
    const lt = _lt336.slice().sort((a, b) => b[1] - a[1]);
    const out = {
      navegacao: { htmlRecebidoMs: r(nav.responseEnd || 0), domInterativoMs: r(nav.domInteractive || 0), domContentLoadedMs: r(nav.domContentLoadedEventEnd || 0), loadMs: r(nav.loadEventEnd || 0), tipo: nav.type || '' },
      ociosoEmMs: r(Math.max(nav.loadEventEnd || 0, _lt336.reduce((m, x) => Math.max(m, x[0] + x[1]), 0))),   /* fim do load ou da última tarefa longa */
      tarefasLongas: { quantidade: _lt336.length, totalMs: _lt336.reduce((s, x) => s + x[1], 0), maiores: lt.slice(0, 15).map((x) => ({ inicioMs: x[0], duracaoMs: x[1] })) },
      scripts: { quantidade: scripts.length, kbTransferidos: kb(scripts.reduce((s, e) => s + (e.transferSize || e.encodedBodySize || 0), 0)), terminouUltimoMs: r(scripts.reduce((m, e) => Math.max(m, e.responseEnd || 0), 0)),
        maisLentos: scripts.slice().sort((a, b) => b.duration - a.duration).slice(0, 10).map((e) => ({ arquivo: e.name.split('/').slice(-2).join('/'), ms: r(e.duration), kb: kb(e.encodedBodySize) })) },
      marcas: (performance.getEntriesByType('mark') || []).slice(0, 40).map((m) => m.name + ' @' + r(m.startTime)),
    };
    try {
      const D = window.DBMonitor, ev = D && D._teste && D._teste.eventos ? D._teste.eventos : null;
      if (ev) {
        const fn = {}; ev.forEach((e) => { const k = (e.modo === 'escrita' ? '✎ ' : '') + String(e.rotulo || e.stores || '?').replace(/\(.*$/, '').trim(); const f = fn[k] || (fn[k] = { vezes: 0, ms: 0, kb: 0 }); f.vezes++; f.ms += e.fim - e.ini; f.kb += (e.bytes || 0) / 1024; });
        out.indexedDB = { transacoes: ev.length, totais: D.totais(), porFuncao: Object.keys(fn).map((k) => ({ funcao: k, vezes: fn[k].vezes, ms: r(fn[k].ms), kb: r(fn[k].kb) })).sort((a, b) => b.ms - a.ms).slice(0, 15) };
      }
    } catch (e) { /* ignora */ }
    try { const pm = performance.memory; if (pm) out.memoriaJsMB = { usada: r(pm.usedJSHeapSize / 1048576), total: r(pm.totalJSHeapSize / 1048576) }; } catch (e) { /* ignora */ }
    try { const psm = window.PSM; if (psm && psm.activeState) { let cheios = 0, resumos = 0; psm.activeState.forEach((m) => { if (m && m.__parcial335) resumos++; else cheios++; }); out.mapas = { carregadosPorInteiro: cheios, soNaLista: resumos }; } } catch (e) { /* ignora */ }
    return out;
  }
  if (document.body) iniciar(); else document.addEventListener('DOMContentLoaded', iniciar);
})();
