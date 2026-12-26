/* js/info-f8-368.js — [368ª rodada, lote 8] Informações do "Ver em 3D" (F8): botão ℹ️, aparência e texto editável (window.InfoF8368).
 *
 * Pedidos (verbatim, resumidos):
 *  • "Na versão de celular, no 'Ver em 3D', o botão 'i' (de informação) deve ser o equivalente a pressionar o F8 no PC, não apenas dar uma
 *    notificação sobre o F8. Esse botão 'i' deve ter como opção na versão de PC também. [...] Por padrão, fica sem aparecer o botão 'i'."
 *    → No celular o ℹ️ (js/celular-348.js) agora mostra/esconde as informações de verdade (antes o js/hud-3d.js as escondia sempre no
 *      celular, e o ℹ️ só dava o aviso). No PC: Configurações 3D › ℹ️ Informações (F8) › "Mostrar o botão ℹ️" (desligado por padrão).
 *      Tocar = F8; segurar = escolher quais informações aparecem.
 *  • "deve ser possível configurar o fundo e mais alguns estilos de texto e outras configurações, nas 'configurações 3D' [...] habilitar/
 *    desabilitar cada informação" → fundo (cor e opacidade), cor do texto, tamanho, fonte, negrito, contorno, lado da tela, cantos, e uma
 *    caixa por informação (as mesmas do botão 📊 Info).
 *  • "um botão que dá acesso a uma tela em que é possível editar textualmente tudo que aparece nessas informações, use o CodeMirror [...]
 *    scroll vertical [...] rolar horizontalmente, habilitar/desabilitar a quebra automática de linha, não ficar toda hora atualizando e
 *    perdendo a rolagem [...] confirmar [...] fechar [...] restaurar [...] cancelar. [...] botão de controle para aparecer o script completo ou
 *    só o suficiente (só o texto) [...] O parser deve identificar erros assim como nos 'Scripts' do app [...] deve ocupar toda a tela."
 *    → editor de tela cheia (CodeMirror do app, tema catalogo-dark). "Só o texto" = uma expressão JavaScript (ex.: '🎯 ' + mira.name + '<br>'
 *      + 'Peças desenhadas agora: ' + info.desenhados). "Script completo" = o mesmo texto dentro do código que imprime: let text; text = …;
 *      app.info.content = text; (comentários à vontade). Erros de sintaxe aparecem na hora (com a linha marcada); erros de execução aparecem
 *      na prévia ao vivo, sem travar o 3D. O editor nunca é redesenhado sozinho (a rolagem e o cursor ficam onde estão).
 * Semântica: a mesma da API de scripts do app (js/core/AppRuntimeAPI.js, estilo bpy): app.data.objects, app.context.active_object,
 *   objeto.name / .tipo / .location / .dimensions … Variáveis prontas: info (números do quadro), mira/object (objeto na mira), selecionado,
 *   objects (= app.data.objects), esc(texto) (escapa < > &).
 * Custo: o texto só é calculado com as informações à mostra, no máximo 4× por segundo, e só reescreve o DOM se o resultado mudou.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.InfoF8368) return;
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const setCfg = async (p) => { try { if (window.MapConfig && MapConfig.set) await MapConfig.set(p); } catch (e) { /* ignora */ } };
  const V3 = () => window.View3D;
  const em3D = () => { const V = V3(); return !!(V && V._engine && V._container && V._container.isConnected); };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'ok', duration: 2600 }); } catch (e) { /* ignora */ } };
  const toque = () => (window.matchMedia && matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window && navigator.maxTouchPoints > 0);
  const celular = () => toque() && window.innerWidth <= 820;

  /* ───────────── texto padrão (equivale ao rodapé de sempre) ───────────── */
  const EXPR_PADRAO = [
    "(info.clima ? '🕐 ' + info.clima + '<br>' : '') +",
    "'Yaw ' + info.yaw + '° · Pitch ' + info.pitch + '°<br>' +",
    "'x ' + info.x.toFixed(1) + ' · y ' + info.y.toFixed(1) + ' · z ' + info.z.toFixed(1) + '<br>' +",
    "(mira ? '🎯 ' + esc(mira.name || mira.tipo) + ' (' + esc(mira.tipo || mira.kind) + ')<br>' : (info.mira ? '🎯 ' + esc(info.mira) + '<br>' : '')) +",
    "'Objetos: ' + info.carregados + ' carregados na cena de ' + objects.length + ' no mapa<br>' +",
    "'Peças desenhadas agora: ' + info.desenhados + '<br>' +",
    "'Draw calls: ' + info.drawCalls + '<br>' +",
    "'Triângulos: ' + info.triangulos.toLocaleString('pt-BR') + '<br>' +",
    "'Faces: ' + info.faces.toLocaleString('pt-BR') + ' · Arestas: ' + info.arestas.toLocaleString('pt-BR') + '<br>' +",
    "'Chão: ' + esc(info.apoio || '—') + '<br>' +",
    "'Gravidade: ' + (info.gravidade ? 'ligada' : 'desligada') + '<br>' +",
    "info.fps + ' fps'"
  ].join('\n');
  const INI = '// ▼ texto', FIM = '// ▲ texto';
  const CAB = [
    '// Script completo das informações do Ver em 3D (F8). Roda no máximo 4 vezes por segundo, só com as informações à mostra.',
    '// Variáveis prontas (mesma API dos Scripts do app — js/core/AppRuntimeAPI.js):',
    '//   info        → números deste quadro: fps, x, y, z, yaw, pitch, carregados, total, desenhados, drawCalls, triangulos,',
    '//                 faces, vertices, arestas, mira (texto), clima (texto), chunk (texto), apoio (o que segura o personagem),',
    '//                 gravidade (true/false)',
    '//   mira/object → o objeto que a mira está tocando (ou null): .name, .tipo, .kind, .location, .dimensions, .ref …',
    '//   selecionado → o objeto selecionado (app.context.active_object) ou null',
    '//   objects     → app.data.objects (todos os objetos do mapa: .length, .filter(...), .get("nome") …)',
    '//   esc(t)      → escapa < > & de um texto vindo do mapa',
    '// O texto aceita HTML (<br>, <b>, <span style="color:#fbbf24">…</span>).',
    'let text;'
  ].join('\n');
  const montar = (expr) => CAB + '\n' + INI + '\ntext = ' + expr.replace(/\s*;\s*$/, '') + ';\n' + FIM + '\napp.info.content = text;   // imprime nas informações (F8)\n';
  const CODIGO_PADRAO = montar(EXPR_PADRAO);
  /** devolve a expressão entre os marcadores (ou null, se o script completo foi mudado fora do trecho) */
  function extrair(cod) {
    const a = cod.indexOf(INI), b = cod.indexOf(FIM); if (a < 0 || b < a) return null;
    let t = cod.slice(a + INI.length, b).replace(/^\s*text\s*=\s*/, '').replace(/;\s*$/, '').replace(/^\n+|\s+$/g, '');
    return t;
  }
  /** índice (0…) da linha "text = …" no script completo — onde começa o trecho do modo "Só o texto" */
  const linhaTexto = (cod) => Math.max(0, cod.split('\n').findIndex((l) => /^\s*text\s*=/.test(l)));
  const codigo = () => (typeof cfg().info368Codigo === 'string' && cfg().info368Codigo.trim() ? cfg().info368Codigo : CODIGO_PADRAO);

  /* ───────────── variáveis do quadro ───────────── */
  const FPS = { n: 0, t: performance.now(), v: 0, ultimo: 0 };
  function contarQuadro() { FPS.n++; }
  function lerInfo() {
    const V = V3(), E = V._engine, c = ((V._flyToActive || V._flythroughActive || V._fotoCamMode || V._camTransition) && V._v3dRenderPose) || V._camera || { x: 0, y: 0, z: 0 };
    const agora = performance.now(); if (agora - FPS.t >= 1000) { FPS.v = Math.round(FPS.n * 1000 / (agora - FPS.t)); FPS.n = 0; FPS.t = agora; }
    let ri = null; try { ri = E.getRenderInfo ? E.getRenderInfo() : null; } catch (e) { /* ignora */ }
    const g = (ri && ri.geometria) || {}, rf = V._rodape || {}, tx = (id) => { const el = V._container.querySelector('#' + id); return el ? (el.textContent || '').trim() : ''; };
    let miraTx = ''; try { miraTx = (V._textoMira && V._textoMira(E._miraAtual)) || ''; } catch (e) { /* ignora */ }
    const fpsHud = parseInt(tx('v3d-fps'), 10);
    const info = {
      fps: Number.isFinite(fpsHud) ? fpsHud : FPS.v, x: +c.x || 0, y: +c.y || 0, z: +c.z || 0,
      yaw: Math.round((c.yaw || 0) * 180 / Math.PI), pitch: Math.round((c.pitch || 0) * 180 / Math.PI),
      carregados: rf.carregados || 0, total: rf.total || ((V._map && V._map.objects) || []).length,
      desenhados: ri && ri.desenhados != null ? ri.desenhados : 0, drawCalls: ri ? (ri.drawCalls || 0) : 0, triangulos: ri ? (ri.triangles || 0) : 0, gravidade: V._gravityEnabled !== false,   /* [375ª A] */
      faces: g.f || 0, vertices: g.v || 0, arestas: g.a || 0, mira: miraTx, clima: tx('v3d-clima'), chunk: (V._txtChunk ? String(V._txtChunk() || '').trim() : '')
    };
    /* [368ª lote 9] info.apoio: o que está segurando o personagem (só é calculado se o texto usar) */
    Object.defineProperty(info, 'apoio', { enumerable: true, get() { try { return window.Ver3D3689 && Ver3D3689.apoio ? Ver3D3689.apoio() : ''; } catch (e) { return ''; } } });
    return info;
  }
  function lerMira() {
    try { const V = V3(), m = V._engine && V._engine._miraAtual, r = m && m.ref; if (!r || r.id == null || !window.app || !app.data) return null; return app.data.objects.get(r.id); } catch (e) { return null; }
  }
  function lerSel() { try { return window.app && app.context ? app.context.active_object : null; } catch (e) { return null; } }

  /* ───────────── execução do script ───────────── */
  const saida = { content: '' };
  function garantirAppInfo() {
    try { if (window.app && typeof app === 'object' && !app.info) Object.defineProperty(app, 'info', { configurable: true, get() { return saida; } }); } catch (e) { /* ignora */ }
  }
  const PARAMS = ['app', 'info', 'mira', 'object', 'selecionado', 'objects', 'esc'];
  const compilados = new Map();
  function compilar(cod) {
    let f = compilados.get(cod); if (f !== undefined) return f;
    try { f = new Function(...PARAMS, cod); } catch (e) { f = e; }   // eslint-disable-line no-new-func
    if (compilados.size > 20) compilados.clear(); compilados.set(cod, f); return f;
  }
  /** roda o script; devolve { html } ou { erro, linha } */
  function rodar(cod) {
    const f = compilar(cod); if (f instanceof Error) return { erro: 'Erro de sintaxe: ' + f.message, linha: linhaDoErro(f) };
    garantirAppInfo(); saida.content = '';
    try {
      const mira = lerMira(), objs = window.app && app.data ? app.data.objects : { length: 0 };
      f(window.app, lerInfo(), mira, mira, lerSel(), objs, esc);
      return { html: saida.content == null ? '' : String(saida.content) };
    } catch (e) { return { erro: (e && e.name ? e.name + ': ' : '') + (e && e.message ? e.message : String(e)), linha: linhaDoErro(e) }; }
  }
  /* quantas linhas o navegador põe antes do código em new Function (Chrome: 2; medido uma vez) */
  const DESLOC = (() => { try { new Function(...PARAMS, '\nthrow new Error("x")')(); } catch (e) { const m = e && e.stack && /<anonymous>:(\d+):\d+/.exec(e.stack); if (m) return +m[1] - 2; } return 2; })();   // eslint-disable-line no-new-func
  function linhaDoErro(e) {
    const m = e && e.stack && /<anonymous>:(\d+):\d+/.exec(e.stack); if (!m) return null;
    const n = +m[1] - DESLOC; return n >= 1 ? n : null;   // new Function põe linhas antes do código (medido abaixo)
  }

  /* ───────────── aparência e exibição no 3D ───────────── */
  const PADRAO = { info368Fundo: '#0a0c10', info368FundoOpac: 0.22, info368Cor: '#ffffff', info368Tam: 11, info368Fonte: 'padrao', info368Negrito: false, info368Contorno: true, info368Lado: 'direita', info368Cantos: 8 };
  const v = (k) => (cfg()[k] === undefined ? PADRAO[k] : cfg()[k]);
  const FONTES = { padrao: '', sistema: 'system-ui,-apple-system,"Segoe UI",sans-serif', mono: 'ui-monospace,Consolas,"Courier New",monospace', serifa: 'Georgia,"Times New Roman",serif' };
  function rgba(hex, a) { const h = String(hex || '#000').replace('#', ''), n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h.slice(0, 6), 16) || 0; return 'rgba(' + ((n >> 16) & 255) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + Math.max(0, Math.min(1, +a)) + ')'; }
  let estiloAssin = '';
  function aplicarEstilo() {
    const op = +v('info368FundoOpac'), fonte = FONTES[v('info368Fonte')] || '', esq = v('info368Lado') === 'esquerda';
    const css = '.hud3d.hud3d-lista{background:' + rgba(v('info368Fundo'), op) + '!important;color:' + v('info368Cor') + '!important;font-size:' + Math.max(8, Math.min(28, +v('info368Tam') || 11)) + 'px!important;border-radius:' + Math.max(0, Math.min(20, +v('info368Cantos'))) + 'px!important;'
      + (fonte ? 'font-family:' + fonte + '!important;' : '') + (v('info368Negrito') ? 'font-weight:700!important;' : '') + (v('info368Contorno') ? '' : 'text-shadow:none!important;')
      + (esq ? 'right:auto!important;left:14px!important;align-items:flex-start!important;text-align:left!important}.hud3d.hud3d-lista>span{text-align:left!important' : '') + '}'
      + '.hud3d.hud3d-lista.info368-pers>span:not(#v3d-info368){display:none!important}#v3d-info368{display:block;white-space:normal;overflow-wrap:anywhere}#v3d-info368 .info368-erro{color:#fca5a5}'
      + '.info368-bt{position:absolute;left:10px;top:64px;z-index:61;width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.25);background:rgba(20,24,32,.82);color:#fff;font-size:19px;display:flex;align-items:center;justify-content:center;box-shadow:0 4px 12px rgba(0,0,0,.4);cursor:pointer;touch-action:manipulation;transition:background .15s}'
      + '.info368-bt:hover{background:rgba(37,99,235,.85)}.info368-bt.on{background:var(--accent,#4f8cff)}';
    if (css === estiloAssin) return; estiloAssin = css;
    let st = document.getElementById('info368-estilo'); if (!st) { st = document.createElement('style'); st.id = 'info368-estilo'; (document.head || document.documentElement).appendChild(st); }
    st.textContent = css;
  }
  const oculto = () => !!(window.Hud3D && Hud3D.st && Hud3D.st.tudoOculto);
  let ultimoHtml = null, ultimaExec = 0;
  function tick() {
    if (!em3D()) { ultimoHtml = null; return; }
    aplicarEstilo(); botaoPC();
    const V = V3(), lista = V._container.querySelector('.hud3d.hud3d-lista'); if (!lista) return;
    const pers = !!cfg().info368Personalizado;
    lista.classList.toggle('info368-pers', pers);
    let el = lista.querySelector('#v3d-info368');
    if (!pers) { if (el) { el.remove(); ultimoHtml = null; } return; }
    if (oculto() || document.hidden) return;
    const agora = performance.now(); if (agora - ultimaExec < 240) return; ultimaExec = agora;
    if (!el) { el = document.createElement('span'); el.id = 'v3d-info368'; lista.insertBefore(el, lista.firstChild); }
    const r = rodar(codigo()), html = r.erro ? '<span class="info368-erro">⚠️ Informações (F8): ' + esc(r.erro) + (r.linha ? ' (linha ' + r.linha + ')' : '') + '</span>' : r.html;
    if (html !== ultimoHtml) { el.innerHTML = html; ultimoHtml = html; }
  }
  /* [378ª] só conta quadros com o Ver em 3D na tela e o texto personalizado do F8 em uso */
  if (window.Repouso378) Repouso378.laco('F8: quadros', contarQuadro, () => em3D() && !!cfg().info368Personalizado); else (function laco() { contarQuadro(); requestAnimationFrame(laco); })();
  setInterval(() => { try { tick(); } catch (e) { /* ignora */ } }, 250);

  /* ───────────── botão ℹ️ no PC (opcional) ───────────── */
  function botaoPC() {
    const V = V3(), wrap = V._container.querySelector('.view3d-wrap') || V._container, quer = !!cfg().info368Botao && !celular();
    let b = wrap.querySelector('.info368-bt');
    if (!quer) { if (b) b.remove(); return; }
    if (!b) {
      b = document.createElement('button'); b.type = 'button'; b.className = 'info368-bt'; b.textContent = 'ℹ️';
      b.title = 'Informações (o mesmo que a tecla F8): clique para mostrar/esconder. Segure para escolher quais informações aparecem.';
      wrap.appendChild(b); ligarBotao(b);
    }
    b.classList.toggle('on', !oculto());
  }
  /** tocar/clicar = F8; segurar = janela de escolha (o mesmo para o ℹ️ do celular) */
  function ligarBotao(b) {
    let seg = null, longo = false;
    b.addEventListener('pointerdown', (e) => { e.stopPropagation(); longo = false; seg = setTimeout(() => { longo = true; try { window.Hud3D && Hud3D.abrirPainel(); } catch (er) { /* ignora */ } }, 650); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((t) => b.addEventListener(t, () => clearTimeout(seg)));
    b.addEventListener('mousedown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => { e.stopPropagation(); e.preventDefault(); if (longo) return; alternar(); });
  }
  function alternar() { try { if (window.Hud3D) Hud3D.alternarTudo('botao'); } catch (e) { /* ignora */ } ultimoHtml = null; ultimaExec = 0; try { tick(); } catch (e) { /* ignora */ } }

  /* ───────────── seção nas Configurações 3D ───────────── */
  function secao() {
    const sh = [...document.querySelectorAll('.mapconfig-sheet')].filter((s) => s.isConnected && !s.classList.contains('mapconfig-sheet--2d')).pop(); if (!sh) return;
    if (sh.querySelector('#mc-info368')) { sincSecao(sh.querySelector('#mc-info368')); return; }
    const ref = sh.querySelector('#mc-ui363') || sh.querySelector('#mc-lod351') || sh.querySelector('#mc-campos-adaptativos'); if (!ref || !ref.parentNode) return;
    const d = document.createElement('details'); d.id = 'mc-info368'; d.style.cssText = 'margin-top:10px;padding:6px 8px;border:1px solid rgba(148,163,184,.35);border-radius:8px';
    const itens = (window.Hud3D && Hud3D.ITENS) || [];
    const linha = 'display:flex;align-items:center;gap:8px;flex-wrap:wrap';
    d.innerHTML = '<summary><b>ℹ️ Informações (F8)</b></summary><div style="display:flex;flex-direction:column;gap:7px;margin-top:6px;font-size:13px">'
      + '<label class="radio-opt"><input type="checkbox" data-i368="info368Botao"><span><span class="t">Mostrar o botão ℹ️ (mesma função do F8)</span><br><span class="d">No PC fica escondido por padrão. Clique = F8 (mostra/esconde); segure = escolher as informações. No celular o ℹ️ sempre aparece.</span></span></label>'
      + '<div style="' + linha + '"><b style="font-size:12px">Fundo</b><input type="color" data-i368="info368Fundo" title="Cor do fundo"><input type="range" min="0" max="1" step="0.02" data-i368="info368FundoOpac" title="Opacidade do fundo (0 = transparente)" style="width:110px"><span class="info368-op" style="font-size:11px;opacity:.8"></span></div>'
      + '<div style="' + linha + '"><b style="font-size:12px">Texto</b><input type="color" data-i368="info368Cor" title="Cor do texto"><label title="Tamanho da letra (px)">Tam. <input type="number" min="8" max="28" step="1" data-i368="info368Tam" style="width:56px"></label>'
      + '<select data-i368="info368Fonte" title="Fonte"><option value="padrao">Fonte do app</option><option value="sistema">Sistema</option><option value="mono">Monoespaçada</option><option value="serifa">Com serifa</option></select></div>'
      + '<div style="' + linha + '"><label><input type="checkbox" data-i368="info368Negrito"> Negrito</label><label title="Contorno escuro em volta das letras (legível em cena clara ou escura)"><input type="checkbox" data-i368="info368Contorno"> Contorno</label>'
      + '<select data-i368="info368Lado" title="Lado da tela"><option value="direita">À direita</option><option value="esquerda">À esquerda</option></select><label title="Arredondamento dos cantos do fundo (px)">Cantos <input type="number" min="0" max="20" step="1" data-i368="info368Cantos" style="width:52px"></label></div>'
      + '<div style="font-size:12px;opacity:.85">Quais informações aparecem (o mesmo do botão 📊 Info):</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:2px 10px">'
      + itens.map(([id, rot]) => '<label style="font-size:12.5px"><input type="checkbox" data-hud368="' + id + '"> ' + esc(rot) + '</label>').join('') + '</div>'
      + '<label class="radio-opt"><input type="checkbox" data-i368="info368Personalizado"><span><span class="t">Usar o texto editado (no lugar das informações acima)</span><br><span class="d">O texto é JavaScript simples, com as variáveis do app (info, mira, objects…). Ligado ao confirmar no editor.</span></span></label>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn sm" data-i368-acao="editar">✏️ Editar o texto das informações…</button><button type="button" class="btn sm secondary" data-i368-acao="padrao" title="Volta fundo, texto e posição aos de fábrica (o texto editado continua guardado)">↺ Aparência de fábrica</button></div>'
      + '</div>';
    ref.parentNode.insertBefore(d, ref.nextSibling); sincSecao(d);
  }
  function sincSecao(d) {
    if (d.contains(document.activeElement) && document.activeElement.matches('input[type=number],input[type=range],input[type=color]')) return;
    d.querySelectorAll('[data-i368]').forEach((x) => { const k = x.dataset.i368, val = cfg()[k] === undefined ? (PADRAO[k] !== undefined ? PADRAO[k] : false) : cfg()[k]; if (x.type === 'checkbox') { if (x.checked !== !!val) x.checked = !!val; } else if (String(x.value) !== String(val)) x.value = val; });
    const op = d.querySelector('.info368-op'); if (op) { const t = Math.round(+v('info368FundoOpac') * 100) + ' %'; if (op.textContent !== t) op.textContent = t; }
    const it = (window.Hud3D && Hud3D.st && Hud3D.st.itens) || {}; d.querySelectorAll('[data-hud368]').forEach((x) => { const on = it[x.dataset.hud368] !== false; if (x.checked !== on) x.checked = on; });
  }
  document.addEventListener('input', (e) => { const x = e.target; if (!x || !x.dataset || !x.dataset.i368 || x.type === 'checkbox' || x.tagName === 'SELECT') return; const k = x.dataset.i368; if (MapConfig._cache) MapConfig._cache[k] = x.type === 'number' || x.type === 'range' ? +x.value : x.value; aplicarEstilo(); const op = x.closest('#mc-info368') && x.closest('#mc-info368').querySelector('.info368-op'); if (op && k === 'info368FundoOpac') op.textContent = Math.round(+x.value * 100) + ' %'; }, true);
  document.addEventListener('change', (e) => {
    const x = e.target; if (!x || !x.dataset) return;
    if (x.dataset.hud368) { try { Hud3D.definirItem(x.dataset.hud368, x.checked); } catch (er) { /* ignora */ } return; }
    const k = x.dataset.i368; if (!k) return;
    const val = x.type === 'checkbox' ? x.checked : (x.type === 'number' || x.type === 'range' ? +x.value : x.value);
    setCfg({ [k]: val }).then(() => { aplicarEstilo(); ultimoHtml = null; ultimaExec = 0; });
  }, true);
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest && e.target.closest('[data-i368-acao]'); if (!b) return; e.preventDefault(); e.stopPropagation();
    if (b.dataset.i368Acao === 'editar') abrirEditor();
    if (b.dataset.i368Acao === 'padrao') { const p = {}; Object.keys(PADRAO).forEach((k) => { p[k] = PADRAO[k]; }); setCfg(p).then(() => { aplicarEstilo(); const d = document.getElementById('mc-info368'); if (d) sincSecao(d); toast('↺ Aparência das informações de volta à de fábrica.', 'info'); }); }
  }, true);
  setInterval(() => { try { secao(); } catch (e) { /* ignora */ } }, 600);

  /* ───────────── editor de tela cheia (CodeMirror) ───────────── */
  const LS_MODO = 'info368.modo', LS_QUEBRA = 'info368.quebra';
  const lsGet = (k, d) => { try { const x = localStorage.getItem(k); return x == null ? d : x; } catch (e) { return d; } };
  const lsSet = (k, x) => { try { localStorage.setItem(k, x); } catch (e) { /* ignora */ } };
  let ED = null;
  function cssEditor() {
    if (document.getElementById('info368-ed-css')) return;
    const st = document.createElement('style'); st.id = 'info368-ed-css';
    st.textContent = '.info368-ed{position:fixed;inset:0;z-index:2147483200;display:flex;flex-direction:column;background:#0b1220;color:#e2e8f0;font:13px system-ui,sans-serif}'
      + '.info368-ed .cab{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 10px;border-bottom:1px solid #1e293b;background:#0f172a}'
      + '.info368-ed .cab b{font-size:14px;margin-right:auto}.info368-ed .cab label{display:flex;align-items:center;gap:4px;font-size:12.5px;cursor:pointer}'
      + '.info368-ed .seg{display:inline-flex;border:1px solid #334155;border-radius:8px;overflow:hidden}.info368-ed .seg button{border:0;background:#1e293b;color:inherit;padding:5px 10px;cursor:pointer;font:12.5px system-ui}.info368-ed .seg button.on{background:#2563eb;color:#fff}.info368-ed .seg button:disabled{opacity:.45;cursor:not-allowed}'
      + '.info368-ed .corpo{flex:1;min-height:0;display:flex;flex-direction:column}.info368-ed .area{flex:1;min-height:0;position:relative}'
      + '.info368-ed .area .CodeMirror,.info368-ed .area textarea{position:absolute;inset:0;height:100%!important;width:100%;font:13px/1.5 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}'
      + '.info368-ed .area textarea{background:#0b1220;color:#e2e8f0;border:0;padding:8px;resize:none;box-sizing:border-box}'
      + '.info368-ed .erro{min-height:20px;padding:4px 10px;font-size:12.5px;color:#fca5a5;background:rgba(127,29,29,.25);border-top:1px solid #7f1d1d}.info368-ed .erro:empty{display:none}'
      + '.info368-ed .previa{max-height:30vh;overflow:auto;padding:6px 10px;border-top:1px solid #1e293b;background:#111827;font-size:12px}.info368-ed .previa .t{opacity:.7;font-size:11.5px;margin-bottom:3px}'
      + '.info368-ed .previa .r{display:inline-block;background:rgba(10,12,16,.6);padding:5px 9px;border-radius:8px;color:#fff;text-shadow:0 0 3px #000}'
      + '.info368-ed .rod{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;padding:8px 10px;border-top:1px solid #1e293b;background:#0f172a}'
      + '.info368-ed .rod .dica{margin-right:auto;font-size:12px;opacity:.75;align-self:center}.info368-ed .linha-erro{background:rgba(220,38,38,.25)}';
    (document.head || document.documentElement).appendChild(st);
  }
  function abrirEditor() {
    if (ED && ED.el.isConnected) { ED.el.style.display = ''; return; }
    cssEditor();
    const salvo = codigo();
    const st = { confirmado: salvo, completo: salvo, modo: lsGet(LS_MODO, 'texto'), quebra: lsGet(LS_QUEBRA, '0') === '1', cm: null, linhaErro: null, tPrev: 0 };
    if (st.modo === 'texto' && extrair(salvo) == null) st.modo = 'completo';
    const el = document.createElement('div'); el.className = 'info368-ed'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Editar o texto das informações (F8)');
    el.innerHTML = '<div class="cab"><b>✏️ Texto das informações do Ver em 3D (F8)</b>'
      + '<span class="seg" title="Script completo: mostra também o código que imprime o texto. Só o texto: só a expressão do texto."><button type="button" data-modo="texto">Só o texto</button><button type="button" data-modo="completo">Script completo</button></span>'
      + '<label title="Quebra automática das linhas compridas (desligada: rola na horizontal)"><input type="checkbox" class="quebra"> Quebra de linha</label></div>'
      + '<div class="corpo"><div class="area"><textarea spellcheck="false"></textarea></div><div class="erro"></div><div class="previa"><div class="t">Prévia (calculada com os valores de agora):</div><div class="r"></div></div></div>'
      + '<div class="rod"><span class="dica">Ctrl+S confirma · Esc fecha</span><button type="button" class="btn sm secondary" data-a="restaurar" title="Põe de volta no editor o texto de fábrica (só vale depois de Confirmar)">↺ Restaurar</button>'
      + '<button type="button" class="btn sm secondary" data-a="cancelar" title="Descarta o que não foi confirmado e fecha">Cancelar</button><button type="button" class="btn sm secondary" data-a="fechar" title="Fecha o editor (pergunta se houver algo não confirmado)">Fechar</button>'
      + '<button type="button" class="btn sm" data-a="confirmar" title="Grava o texto e passa a usá-lo nas informações (F8)">✅ Confirmar</button></div>';
    document.body.appendChild(el);
    ['keydown', 'keyup', 'keypress', 'pointerdown', 'mousedown', 'wheel', 'touchstart'].forEach((t) => el.addEventListener(t, (e) => e.stopPropagation()));
    const ta = el.querySelector('textarea'), area = el.querySelector('.area'), erroEl = el.querySelector('.erro'), prev = el.querySelector('.previa .r');
    const textoDoModo = () => (st.modo === 'texto' ? (extrair(st.completo) || '') : st.completo);
    ta.value = textoDoModo();
    if (window.CodeMirror && CodeMirror.fromTextArea) {
      st.cm = CodeMirror.fromTextArea(ta, { mode: 'javascript', lineNumbers: true, theme: 'catalogo-dark', indentUnit: 2, tabSize: 2, smartIndent: true, matchBrackets: true, lineWrapping: st.quebra, viewportMargin: 10, dragDrop: false, cursorScrollMargin: 8 });
      st.cm.setSize('100%', '100%');
      st.cm.on('change', () => mudou());
      requestAnimationFrame(() => { try { st.cm.refresh(); st.cm.focus(); } catch (e) { /* ignora */ } });
    } else { ta.addEventListener('input', () => mudou()); }
    const valor = () => (st.cm ? st.cm.getValue() : ta.value);
    const pôr = (t) => { if (st.cm) st.cm.setValue(t); else ta.value = t; };
    function lerParaCompleto() { const t = valor(); st.completo = st.modo === 'texto' ? montar(t) : t; }
    function marcarLinha(n) {
      if (!st.cm) return; if (st.linhaErro != null) { try { st.cm.removeLineClass(st.linhaErro, 'background', 'linha-erro'); } catch (e) { /* ignora */ } st.linhaErro = null; }
      if (n == null) return; const off = st.modo === 'texto' ? linhaTexto(st.completo) : 0, l = n - 1 - off;
      if (l >= 0 && l < st.cm.lineCount()) { st.linhaErro = l; st.cm.addLineClass(l, 'background', 'linha-erro'); }
    }
    function verificar() {
      lerParaCompleto();
      const s = window.Utils && Utils.checkJsSyntax ? Utils.checkJsSyntax(st.completo, PARAMS) : null;
      if (s) { const f = compilar(st.completo); erroEl.textContent = '⚠️ Erro de sintaxe: ' + s; marcarLinha(f instanceof Error ? linhaDoErro(f) : null); prev.textContent = '—'; return false; }
      if (!em3D()) { erroEl.textContent = ''; marcarLinha(null); prev.textContent = '(abra o Ver em 3D para ver a prévia com os valores de agora)'; return true; }
      const r = rodar(st.completo);
      if (r.erro) { erroEl.textContent = '⚠️ Erro ao executar: ' + r.erro + (r.linha ? ' (linha ' + (st.modo === 'texto' ? Math.max(1, r.linha - linhaTexto(st.completo)) : r.linha) + ')' : ''); marcarLinha(r.linha); prev.textContent = '—'; return false; }
      erroEl.textContent = ''; marcarLinha(null); prev.innerHTML = r.html || '<i style="opacity:.6">(vazio)</i>'; return true;
    }
    let tm = null;
    function mudou() { clearTimeout(tm); tm = setTimeout(verificar, 250); }
    const naoConfirmado = () => { lerParaCompleto(); return st.completo !== st.confirmado; };
    function modoBotoes() {
      el.querySelectorAll('[data-modo]').forEach((b) => b.classList.toggle('on', b.dataset.modo === st.modo));
      const bt = el.querySelector('[data-modo="texto"]'); const ok = extrair(st.completo) != null; bt.disabled = !ok && st.modo !== 'texto';
      bt.title = ok ? 'Mostra só a expressão do texto' : 'O script completo foi mudado fora do trecho entre "▼ texto" e "▲ texto": só dá para editar como script completo';
    }
    el.querySelectorAll('[data-modo]').forEach((b) => b.addEventListener('click', () => {
      const m = b.dataset.modo; if (m === st.modo) return; lerParaCompleto();
      if (m === 'texto' && extrair(st.completo) == null) return;
      st.modo = m; lsSet(LS_MODO, m); pôr(textoDoModo()); modoBotoes(); verificar();
    }));
    const qb = el.querySelector('.quebra'); qb.checked = st.quebra;
    qb.addEventListener('change', () => { st.quebra = qb.checked; lsSet(LS_QUEBRA, st.quebra ? '1' : '0'); if (st.cm) { st.cm.setOption('lineWrapping', st.quebra); st.cm.refresh(); } else ta.style.whiteSpace = st.quebra ? 'pre-wrap' : 'pre'; });
    if (!st.cm) { ta.style.whiteSpace = st.quebra ? 'pre-wrap' : 'pre'; ta.style.overflow = 'auto'; }
    async function confirmar() {
      if (!verificar() && window.Utils && Utils.checkJsSyntax(st.completo, PARAMS)) { toast('Corrija o erro de sintaxe antes de confirmar.', 'error'); return false; }
      st.confirmado = st.completo; await setCfg({ info368Codigo: st.completo === CODIGO_PADRAO ? '' : st.completo, info368Personalizado: true });
      ultimoHtml = null; ultimaExec = 0; const d = document.getElementById('mc-info368'); if (d) sincSecao(d);
      toast('✅ Texto das informações (F8) confirmado e em uso.'); return true;
    }
    function fechar() { clearTimeout(tm); try { if (st.cm) st.cm.toTextArea(); } catch (e) { /* ignora */ } el.remove(); ED = null; document.removeEventListener('keydown', teclas, true); }
    el.querySelector('.rod').addEventListener('click', async (e) => {
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
      if (a === 'confirmar') await confirmar();
      if (a === 'restaurar') { st.completo = CODIGO_PADRAO; pôr(textoDoModo()); modoBotoes(); verificar(); toast('↺ Texto de fábrica no editor — clique em Confirmar para usá-lo.', 'info'); }
      if (a === 'cancelar') fechar();
      if (a === 'fechar') { if (naoConfirmado() && !window.confirm('Há mudanças não confirmadas. Fechar e descartá-las?')) return; fechar(); }
    });
    function teclas(e) {
      if (!el.isConnected) return;
      if ((e.ctrlKey || e.metaKey) && (e.key === 's' || e.key === 'S')) { e.preventDefault(); e.stopPropagation(); confirmar(); }
      else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (naoConfirmado() && !window.confirm('Há mudanças não confirmadas. Fechar e descartá-las?')) return; fechar(); }
    }
    document.addEventListener('keydown', teclas, true);
    ED = { el, st, verificar, confirmar, fechar, valor, pôr }; modoBotoes(); verificar();
    return ED;
  }

  /* [375ª B] já está de fábrica? → o botão ↺ fica esmaecido (js/fabrica-375.js) */
  (window.FABRICA375 = window.FABRICA375 || []).push(['[data-i368-acao="padrao"]', () => { const c = (window.MapConfig && MapConfig._cache) || {}; return Object.keys(PADRAO).every((k) => c[k] == null || String(c[k]) === String(PADRAO[k])); }]);
  window.InfoF8368 = { EXPR_PADRAO, CODIGO_PADRAO, montar, extrair, rodar, lerInfo, abrirEditor, alternar, ligarBotao, tick, aplicarEstilo, get editor() { return ED; } };
})();
