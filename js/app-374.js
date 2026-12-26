/* ============================================================================================================================================
 * js/app-374.js — [374ª rodada, lote A] VIGIA LEVE DO <body> (window.App374)
 *
 * Pedido (verbatim): "Sobre as janelas e telas do app, verifique se ao abri-las coisas desnecessárias ficam rodando de modo a travar a rolagem
 * e o mover (no caso de janelas). Aplique as otimizações a respeito do que encontrar."
 *
 * Causa medida (trace do Chrome, mapa vazio, 3D aberto + Configurações 3D abertas): ~47 % do tempo da página ia em RECALCULAR ESTILOS. Três
 * regras CSS usavam :has() ancorado no <body> (body:has(.modal-backdrop) …, body:has(.view3d-wrap) …, body:has(#gm-fechar) …) e uma usava
 * .camera-topbar:has(> #v3d-close). Com elas, quase qualquer mudança na página (um texto do HUD, um botão habilitado) obrigava o navegador a
 * reconferir o estilo de TODOS os ~5.700 elementos — ~40 vezes a cada 3 s. Além disso três textos eram reescritos iguais a cada quadro
 * (ofuscamento dos faróis, título da contagem de objetos, relógio do mundo), acordando os ~10 vigias de mudanças da página.
 *
 * O que faz: mantém no <body> as classes que as regras usam agora no lugar do :has() — vigiando SÓ os filhos diretos do <body> (onde as janelas
 * entram e saem), sem varrer a página:
 *   modal374    → há uma janela (.modal-backdrop) aberta;
 *   galeria374  → a Galeria de modelos está aberta (#gm-fechar);
 *   apres374    → a Apresentação está aberta (.apres-rod).
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.App374) return;
  const App374 = window.App374 = { versao: 'v1274' };
  function classes() {
    const b = document.body; if (!b) return;
    const tem = (sel) => { for (const c of b.children) { if (c.matches && c.matches(sel)) return true; } return false; };
    const modal = tem('.modal-backdrop'), gal = !!document.getElementById('gm-fechar'), apres = !!document.querySelector('.apres-rod');
    if (b.classList.contains('modal374') !== modal) b.classList.toggle('modal374', modal);
    if (b.classList.contains('galeria374') !== gal) b.classList.toggle('galeria374', gal);
    if (b.classList.contains('apres374') !== apres) b.classList.toggle('apres374', apres);
  }
  App374.classes = classes;
  function ligar() {
    if (!document.body) { setTimeout(ligar, 50); return; }
    let pend = 0;
    new MutationObserver(() => { if (pend) return; pend = 1; Promise.resolve().then(() => { pend = 0; classes(); }); }).observe(document.body, { childList: true });
    classes();
    setInterval(classes, 1000);   /* janelas que montam o conteúdo depois de entrar na página (Galeria, Apresentação) */
  }
  ligar();
})();

/* ============================================================================================================================================
 * [374ª A] 3D DESENHADO POR SOFTWARE (sem a placa de vídeo) — diagnóstico certo e perfil leve.
 * Pedido: "IF-mapa.json [...] Fica apenas 2 a 3 fps, mesmo com 200m e 500x300 de resolução. Meu PC não tem placa de vídeo. Acredito ser
 * renderização por software." / "Placa de vídeo usada pelo navegador: ANGLE (Microsoft, Microsoft Basic Render Driver ...)" / "No navegador
 * Google Chrome (que estou usando para os testes), já está marcada a opção 'Usar aceleração gráfica quando disponível'."
 * O que é: "Microsoft Basic Render Driver" é o WARP, o desenhista por software do próprio Windows. Desde o Chrome 139 é o que o Chrome usa no
 * Windows quando não há uma placa de vídeo utilizável (no lugar do antigo SwiftShader) — então a opção de aceleração ligada não muda nada: o
 * Windows está sem o driver da placa de vídeo (aparece "Adaptador de Vídeo Básico da Microsoft" no Gerenciador de Dispositivos), ou a placa
 * está na lista de bloqueio do Chrome, ou o Chrome desligou a aceleração depois de travamentos da placa. Medido: com o desenho por software o
 * gargalo é a QUANTIDADE DE TRIÂNGULOS (no IF-mapa, desenhar de frente para trás e diminuir a resolução quase não mudaram o fps; cortar
 * triângulos e a sombra sim) — o perfil abaixo liga os limites (triângulos, chamadas e objetos) e desliga o mapa de sombra.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  const A = window.App374; if (!A || A.perfilSoftware) return;
  const SOFT = /swiftshader|llvmpipe|softpipe|software|basic render|warp/i;
  const C = () => (window.MapConfig && MapConfig._cache) || {};
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } };
  function placa() { try { return (window.RenderBudget373 && RenderBudget373.placa()) || null; } catch (e) { return null; } }
  A.placa = placa;
  A.software = () => { const p = placa(); return !!(p && (p.software || SOFT.test(p.placa || ''))); };
  const CHAVES = ['sombras3D', 'distanciaManda299', 'limiteChamadasAtivo', 'limiteChamadas', 'objetoLimitePorFrameAtivo', 'objetoLimitePorFrame', 'orcamento373'];
  function perfil() {
    const c = C(), k = c.calib373 || null, o = Object.assign({}, c.orcamento373 || {});
    const tri = k && k.software && k.sugTriangulos ? Math.min(250000, k.sugTriangulos) : 150000, dc = k && k.software && k.sugChamadas ? Math.min(400, Math.max(150, k.sugChamadas)) : 300;
    return { sombras3D: 'desligadas', distanciaManda299: false, limiteChamadasAtivo: true, limiteChamadas: dc, objetoLimitePorFrameAtivo: true, objetoLimitePorFrame: 800, orcamento373: Object.assign(o, { ativo: true, triAtivo: true, triMax: tri }) };
  }
  /* [378ª] com a célula única, o perfil é o das opções medidas (js/render-soft-378.js); os limites de triângulos, chamadas e objetos deste perfil só valem
     para quem desligou a célula única: com ela as chamadas já ficam em dezenas, e um limite de objetos só esconderia coisa */
  const RS = () => { const c = window.CelulaUnica378; return window.RenderSoft378 && c && c.cfg().modo !== 'desligada' ? RenderSoft378 : null; };
  const temAntes = () => !!ls('perfilSoftware374Antes') || !!(RS() && (C().soft378 || {}).antes);
  const refazer378 = () => { try { const E = window.View3D && View3D._engine; if (E && E.setConfig) E.setConfig(Object.assign({}, MapConfig._cache)); } catch (e) { /* ignora */ } };
  async function aplicar() {
    if (RS()) { const t = await RS().aplicar(true); refazer378(); try { Utils.toast(t.length ? '⚡ Perfil para desenho por software aplicado: ' + t.join(', ') + '.' : '⚡ As opções já eram as do perfil para desenho por software.', { duration: 5000 }); } catch (e) { /* ignora */ } return C(); }
    const c = C(); if (!ls('perfilSoftware374Antes')) { const antes = {}; CHAVES.forEach((k) => { antes[k] = c[k] === undefined ? null : c[k]; }); ls('perfilSoftware374Antes', JSON.stringify(antes)); }
    const p = perfil(); await MapConfig.set(p);
    try { const E = window.View3D && View3D._engine; if (E && E.setConfig) E.setConfig(Object.assign({}, MapConfig._cache)); } catch (e) { /* ignora */ }
    try { Utils.toast('⚡ Perfil para desenho por software aplicado: até ' + Math.round(p.orcamento373.triMax / 1000) + ' mil triângulos e ' + p.limiteChamadas + ' chamadas por quadro, sem mapa de sombra.', { duration: 5000 }); } catch (e) { /* ignora */ }
    return p;
  }
  async function desfazer() {
    let antes = null; try { antes = JSON.parse(ls('perfilSoftware374Antes') || 'null'); } catch (e) { antes = null; }
    if (RS() && (C().soft378 || {}).antes) { await RS().voltar(); refazer378(); if (!antes) { try { Utils.toast('↩️ Perfil para desenho por software desfeito.', { duration: 3000 }); } catch (e) { /* ignora */ } return true; } }
    if (!antes) return false;
    const patch = {}; CHAVES.forEach((k) => { patch[k] = antes[k] === null ? undefined : antes[k]; }); await MapConfig.set(patch); ls('perfilSoftware374Antes', null);
    try { const E = window.View3D && View3D._engine; if (E && E.setConfig) E.setConfig(Object.assign({}, MapConfig._cache)); } catch (e) { /* ignora */ }
    try { Utils.toast('↩️ Perfil para desenho por software desfeito.', { duration: 3000 }); } catch (e) { /* ignora */ } return true;
  }
  const esc = (t) => String(t == null ? '' : t).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  function htmlExplicacao(p) {
    return '<div style="font-size:13px;line-height:1.5">'
      + '<p><b>Placa usada pelo navegador:</b> <code>' + esc(p && p.placa || '?') + '</code></p>'
      + '<p><b>O que significa:</b> "Microsoft Basic Render Driver" é o <b>WARP</b>, o desenhista por software do próprio Windows. Desde o Chrome 139, quando o Windows não oferece uma placa de vídeo utilizável, o Chrome desenha o 3D com o WARP — o processador faz o trabalho da placa de vídeo. Por isso a opção "Usar aceleração gráfica quando disponível" ligada não muda nada.</p>'
      + '<p><b>Quase todo computador tem vídeo</b> (o processador costuma ter um "vídeo integrado", Intel HD/UHD/Iris ou AMD Radeon). O WARP aparece quando:</p><ul style="margin:4px 0 8px 18px;padding:0">'
      + '<li>o Windows está <b>sem o driver do vídeo</b>: no Gerenciador de Dispositivos (tecla Windows + X) › Adaptadores de vídeo aparece "<b>Adaptador de Vídeo Básico da Microsoft</b>" — instale o driver do fabricante (Intel, AMD ou do fabricante do computador) e reinicie;</li>'
      + '<li>o Chrome <b>desligou a aceleração depois de travamentos da placa</b> (por exemplo, depois de um "STATUS_BREAKPOINT"): feche TODAS as janelas do Chrome e abra de novo;</li>'
      + '<li>a placa está na <b>lista de bloqueio</b> do Chrome (driver muito antigo): atualizar o driver resolve; desligar a lista de bloqueio não é recomendado;</li>'
      + '<li>o computador está numa <b>máquina virtual ou área de trabalho remota</b> sem placa repassada.</li></ul>'
      + '<p><b>Como conferir:</b> abra <code>chrome://gpu</code> numa aba nova e veja "WebGL" / "WebGL2" (deve dizer "Hardware accelerated", e não "Software only") e a linha GL_RENDERER.</p>'
      /* [375ª] CAUSA da troca do texto: ele dizia que os triângulos pesam mais (medido só no navegador de teste). Nos arquivos de passos de um PC com WARP, em 360 amostras, o número de triângulos não tem relação com o tempo do quadro, e 77 % do desenho é a espera pela imagem pronta. */
      + '<p><b>Enquanto isso, no app:</b> com o desenho por software, o que pesa é <b>pintar os pixels</b> e trocar de material. A <b>🧱 Célula única</b> (Configurações 3D › 🚀 Renderização do cenário) liga sozinha neste caso e junta tudo o que está parado em poucas malhas, com as texturas. O <b>⚡ perfil para desenho por software</b> aplica as opções medidas para ela: imagem de 500 × 300, sem sombra em tempo real, contorno simples na mira e distância de 80 m. Se ainda ficar lento, baixe a resolução em <b>⚡ Desempenho</b>, um degrau de cada vez: é o que mais pesa.</p>'
      + '</div>';
  }
  async function explicar() {
    const p = placa(); const tem = temAntes();
    const choices = [{ label: '⚡ Aplicar o perfil para desenho por software', value: 'aplicar' }];
    if (tem) choices.push({ label: '↩️ Desfazer o perfil (voltar ao que estava)', value: 'desfazer', secondary: true });
    choices.push({ label: 'Fechar', value: null, secondary: true });
    const v = await Utils.showChoiceModal({ title: A.software() ? '⚠️ O 3D está sendo desenhado sem a placa de vídeo' : '🖥️ Placa de vídeo do navegador', message: '', choices, detalhesHtml: htmlExplicacao(p) });
    if (v === 'aplicar') await aplicar(); else if (v === 'desfazer') await desfazer();
  }
  A.perfilSoftware = { perfil, aplicar, desfazer, explicar, aplicado: temAntes, html: htmlExplicacao };
  /* aviso uma vez por placa (ao abrir o 3D): notificação com o caminho para a explicação */
  let visto = false;
  setInterval(() => {
    if (visto) return; const V = window.View3D, E = V && V._engine; if (!E || !E.renderer || !E._ready) return;
    visto = true; const p = placa(); if (!p || !(p.software || SOFT.test(p.placa || ''))) return;
    if (ls('software374aviso') === p.placa) return; ls('software374aviso', p.placa);
    if (window.RenderSoft378 && RenderSoft378.avisou) return;   /* [378ª] um aviso por vez: nesta abertura já saiu o das opções aplicadas, que fala da mesma coisa */
    try { Utils.toast('⚠️ O 3D está sendo desenhado por software (' + (p.placa || '').slice(0, 60) + '…) — o processador faz o papel da placa de vídeo. Configurações 3D › 📏 Métrica deste dispositivo: explica como resolver e tem o ⚡ perfil para desenho por software.', { duration: 12000, type: 'warn' }); } catch (e) { /* ignora */ }
  }, 2000);
})();

/* ============================================================================================================================================
 * [374ª A] UM SÓ FPS PARA O 3D. Pedido: "Verifique se o fps que aparece na janela mostrada pela opção 'Sugerir otimização quando o FPS ficar
 * baixo' (nas 'configurações 3D') está coerente com o fps de info (F8) e o HUD". Não estava: o F8 mostrava o intervalo entre os DOIS ÚLTIMOS
 * quadros desenhados (salta a cada quadro), o HUD contava quadros em janelas de 0,5 s e o cartão do otimizador contava as voltas do
 * requestAnimationFrame (que continuam a 60 por segundo mesmo quando o 3D pula o desenho — limite de fps, janela por cima) e ainda mostrava
 * como "agora" a média de 8 s. Agora os três leem App374.fps3D(): quadros REALMENTE desenhados pelo 3D principal no último 1 s (com poucos
 * quadros, a média dos intervalos dos últimos 3 s).
 * ========================================================================================================================================== */
(function () {
  'use strict';
  const A = window.App374; if (!A || A.fps3D) return;
  const N = 256, T = new Float64Array(N); let i = 0, n = 0;
  function marcar() { T[i] = performance.now(); i = (i + 1) % N; if (n < N) n++; }
  function ultimos(ms) { const agora = performance.now(), out = []; for (let k = 1; k <= n; k++) { const t = T[(i - k + N) % N]; if (agora - t > ms) break; out.push(t); } return out; }
  A.fps3DAtivo = () => n > 0 && performance.now() - T[(i - 1 + N) % N] < 1500;
  A.fps3D = function () {
    if (!n) return 0; let a = ultimos(1000);
    if (a.length >= 3) return Math.round((a.length - 1) * 1000 / Math.max(1, a[0] - a[a.length - 1]));
    a = ultimos(3000); if (a.length >= 2) return +(((a.length - 1) * 1000) / Math.max(1, a[0] - a[a.length - 1])).toFixed(1);
    return 0;
  };
  (function gancho(k) {
    const E3 = window.Engine3D; if (!E3 || !E3.prototype || !E3.prototype._presentFrame) { if (k < 200) setTimeout(() => gancho(k + 1), 100); return; }
    if (E3.prototype._presentFrame.__fps374) return;
    const orig = E3.prototype._presentFrame;
    const f = function () { const pula = this._pularDesenho && this._pularDesenho(); const r = orig.apply(this, arguments); if (!pula && window.View3D && View3D._engine === this) marcar(); return r; };
    f.__fps374 = true; E3.prototype._presentFrame = f;
  })(0);
})();

/* ============================================================================================================================================
 * [374ª A] MAIS INFORMAÇÃO NO ARQUIVO DE PASSOS (travamentos, "STATUS_BREAKPOINT", resolução variando).
 * Pedidos: "Uma vez que isso aconteceu, arquivo de passos sobre isso: 'Código de erro STATUS_BREAKPOINT-passos-20261219-183827.json' [...]
 * Se precisar, adicione mais informações, no arquivo de passos, para solucionar situações futuras como a que foi narrada." e o mesmo para
 * "campos adaptativos variando" e "IF-mapa, 200m". No arquivo do STATUS_BREAKPOINT a memória do JavaScript ficou parada em 33 MB (19 geometrias,
 * 2 texturas, mapa vazio) — não foi vazamento do app —, mas faltava saber: quantas vezes o 3D mudou de tamanho (a resolução adaptativa troca o
 * tamanho do desenho; cada troca realoca a imagem na placa), se o navegador descartou o contexto WebGL, quanto a cena ocupa na placa e o que foi
 * clicado por último FORA da janela de propriedades. Agora:
 *   • "diagnostico-3d-redimensionado": cada troca de tamanho do desenho do 3D (largura × altura, quantas no último minuto) — no máximo 1 por s;
 *   • "diagnostico-contexto-webgl": contexto perdido/devolvido (qualquer canvas WebGL);
 *   • "diagnostico-memoria-gpu": a cada 30 s com o 3D aberto, a estimativa do que a cena ocupa na placa (geometrias e texturas, MB);
 *   • o batimento do vigia de travamento leva junto { memória, fps do 3D, trocas de tamanho no último minuto, contexto perdido, os 5 últimos
 *     cliques (rótulo), a janela aberta por cima } — se a página quebrar, o próximo arquivo de passos traz isso em "diagnostico-travamento-anterior".
 * ========================================================================================================================================== */
(function () {
  'use strict';
  const A = window.App374; if (!A || A.batimento) return;
  const SR = () => window.StepRecorder; const gravando = () => { try { const s = SR(); return !!(s && s.ativo && s.ativo()); } catch (e) { return false; } };
  const diag = (t, d) => { try { const s = SR(); if (s && s.diag && gravando()) s.diag(t, d); } catch (e) { /* ignora */ } };
  /* trocas de tamanho do desenho */
  const redims = []; let ultDiagR = 0, ultTam = '';
  /* o WebGLRenderer do three.js r160 cria os métodos no construtor (não no protótipo): embrulha a INSTÂNCIA do 3D quando ela aparece */
  setInterval(() => {
    const V = window.View3D, E = V && V._engine, R = E && E.renderer; if (!R || !R.setSize || R.setSize.__374) return;
    const o = R.setSize;
    const f = function (w, h) { const r = o.apply(this, arguments); try { const EE = window.View3D && View3D._engine; if (EE && EE.renderer === R) { const tam = Math.round(w) + '×' + Math.round(h); if (tam !== ultTam) { ultTam = tam; const t = Date.now(); redims.push(t); while (redims.length && t - redims[0] > 60000) redims.shift(); if (t - ultDiagR > 1000) { ultDiagR = t; diag('3d-redimensionado', { tamanho: tam, pixelRatio: R.getPixelRatio ? R.getPixelRatio() : null, trocasNoUltimoMinuto: redims.length }); } } } } catch (e) { /* ignora */ } return r; };
    f.__374 = true; R.setSize = f;
  }, 1000);
  /* contexto WebGL perdido/devolvido em qualquer canvas */
  let perdidos = 0;
  try {
    const gc = HTMLCanvasElement.prototype.getContext;
    if (!gc.__374) {
      const f = function (tipo) { const ctx = gc.apply(this, arguments); try { if (ctx && /webgl/i.test(String(tipo)) && !this.__ctx374) { this.__ctx374 = true; const cv = this; cv.addEventListener('webglcontextlost', () => { perdidos++; diag('contexto-webgl', { evento: 'perdido', tamanho: cv.width + '×' + cv.height, noDocumento: cv.isConnected, total: perdidos }); }); cv.addEventListener('webglcontextrestored', () => diag('contexto-webgl', { evento: 'devolvido', tamanho: cv.width + '×' + cv.height })); } } catch (e) { /* ignora */ } return ctx; };
      f.__374 = true; HTMLCanvasElement.prototype.getContext = f;
    }
  } catch (e) { /* ignora */ }
  /* estimativa da memória da cena na placa (geometrias + texturas únicas) */
  let memCache = null, memT = 0;
  function memGPU() {
    const agora = Date.now(); if (memCache && agora - memT < 15000) return memCache; memT = agora;
    const V = window.View3D, E = V && V._engine; if (!E || !E.scene) return memCache = null;
    const geos = new Set(), texs = new Set(); let gB = 0, tB = 0;
    try {
      E.scene.traverse((o) => {
        const g = o.geometry; if (g && !geos.has(g)) { geos.add(g); const at = g.attributes || {}; for (const k in at) { const a = at[k]; if (a && a.array) gB += a.array.byteLength; } if (g.index && g.index.array) gB += g.index.array.byteLength; }
        if (o.isInstancedMesh && o.instanceMatrix && o.instanceMatrix.array) gB += o.instanceMatrix.array.byteLength;
        const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
        ms.forEach((m) => { if (!m) return; for (const k of ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'bumpMap', 'alphaMap', 'lightMap', 'envMap']) { const t = m[k]; if (t && !texs.has(t)) { texs.add(t); const im = t.image; const w = (im && (im.videoWidth || im.width)) || 0, h = (im && (im.videoHeight || im.height)) || 0; tB += w * h * 4 * (t.generateMipmaps !== false ? 1.33 : 1); } } });
      });
    } catch (e) { /* ignora */ }
    const sm = E._dirLight && E._dirLight.shadow && E._dirLight.shadow.map ? E._dirLight.shadow.mapSize.x * E._dirLight.shadow.mapSize.y * 4 : 0;
    return memCache = { geometriasMB: +(gB / 1048576).toFixed(1), texturasMB: +(tB / 1048576).toFixed(1), sombraMB: +(sm / 1048576).toFixed(1), geometrias: geos.size, texturas: texs.size };
  }
  A.memGPU = memGPU;
  setInterval(() => { if (!gravando()) return; const V = window.View3D; if (!V || !V._engine || !document.body.classList.contains('view3d-aberto')) return; memCache = null; const m = memGPU(); if (m) diag('memoria-gpu', m); }, 30000);
  /* últimos cliques (qualquer lugar) e janela por cima */
  const cliques = [];
  document.addEventListener('click', (e) => { try { const el = e.target && e.target.closest ? (e.target.closest('button,label,a,input,select,[title]') || e.target) : null; if (!el) return; const r = String(el.textContent || el.title || el.id || el.tagName).replace(/\s+/g, ' ').trim().slice(0, 50); cliques.push(new Date().toISOString().slice(11, 19) + ' ' + r); if (cliques.length > 5) cliques.shift(); } catch (er) { /* ignora */ } }, true);
  function janelaPorCima() { try { const bs = document.querySelectorAll('body > .modal-backdrop'); const b = bs[bs.length - 1]; if (!b) return null; const h = b.querySelector('h2,h3,h4,.modal-title,b'); return String((h && h.textContent) || b.className).replace(/\s+/g, ' ').trim().slice(0, 50); } catch (e) { return null; } }
  A.batimento = function () {
    const pm = performance.memory; const t = Date.now(); while (redims.length && t - redims[0] > 60000) redims.shift();
    return { memJSMB: pm ? Math.round(pm.usedJSHeapSize / 1048576) : null, fps3D: A.fps3DAtivo && A.fps3DAtivo() ? A.fps3D() : null, trocasDeTamanho1min: redims.length, tamanho3D: ultTam || null, contextoPerdido: perdidos, memGPU: memCache, ultimosCliques: cliques.slice(), janela: janelaPorCima() };
  };
})();

/* [375ª A] o cartão "🧊 Preparando o 3D…" (374ª A) passou para js/preparo-375.js: aparece no clique, não fica preso e é configurável. */
