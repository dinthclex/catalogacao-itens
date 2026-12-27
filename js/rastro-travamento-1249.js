/* js/rastro-travamento-1249.js — [v1249] RASTRO DO QUE RODAVA QUANDO A PÁGINA CONGELOU + DISJUNTOR DE LAÇOS (window.Rastro1249)
 *
 * Pedido (17/12/2026): "Ao acessar 'Mapa'->'Planta baixa', o navegador trava, tendo que reiniciar a página. Arquivo de passos sobre isso:
 * 'mapa travado-passos-20261217-054154.json'. Se precisar, adicione mais informações, ao arquivo de passos, para solucionar situações futuras
 * semelhantes a narrada."
 *
 * O que o arquivo de passos NÃO dizia: o vigia (js/vigia-travamento-362.js) viu que a página parou ~1 s depois do clique em "Planta baixa" no
 * mapa "Ambiente" (vazio), mas "rodandoNaHora" veio vazio: o js/perfil-tarefas-363.js só marca temporizadores e quadros (setTimeout,
 * setInterval, requestAnimationFrame). Ficavam de fora justamente os outros jeitos de rodar código: continuação de "await" (a montagem da
 * Planta é assíncrona), MutationObserver, requestIdleCallback e as chamadas síncronas ao WebGL (compilar shaders), que travam a página
 * inteira quando a placa de vídeo demora a responder.
 *
 * O que este arquivo faz (carregado logo no começo da página):
 *  • RASTRO: por 20 s depois de abrir a página, de entrar no 🗺️ Mapa ou de clicar em "Planta baixa", anota NA HORA (localStorage
 *    'rastro1249', síncrono, sobrevive ao congelamento) as últimas 40 coisas que rodaram: métodos do MapView e do desenhista do 2D, chamadas
 *    de MutationObserver e requestIdleCallback (com o arquivo:linha de quem as criou), criação de contexto WebGL e cada compilação/ligação de
 *    shader. Ao abrir de novo depois de um travamento, o vigia põe esse rastro no passo "diagnostico-travamento-anterior" (campo "rastro"),
 *    junto com as dimensões da tela e o tamanho do armazenamento local.
 *  • DISJUNTOR: um MutationObserver que dispara mais de 3.000 vezes sem o navegador respirar (um observador que muda o que ele mesmo observa,
 *    ou dois que brigam pela ordem dos botões) é desligado, com aviso no console e um passo "diagnostico-laco-interrompido" no gravador — em
 *    vez de congelar a página para sempre.
 * Fora da janela de 20 s, os embrulhos custam uma comparação. JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Rastro1249) return;
  const LS = 'rastro1249', JANELA_MS = 20000, LIMITE_MO = 3000;
  const R = { ate: 0, motivo: '', lista: [], ultEscrita: 0, ultNome: '', embrulhados: false };
  const agora = () => (window.performance ? performance.now() : Date.now());
  /* [368ª] "ligado" é um booleano desligado por um temporizador — antes cada método embrulhado chamava performance.now() em toda chamada,
   *  também fora da janela (no 2D com 6.000 objetos: centenas de milhares de chamadas por quadro, ~70 % do tempo do quadro). */
  let tDesliga = 0;
  const ligar = () => { R.ligado = true; clearTimeout(tDesliga); tDesliga = setTimeout(() => { R.ligado = false; }, Math.max(0, R.ate - agora())); };
  const ativo = () => R.ligado === true;
  const origem = () => {
    try { const L = String(new Error().stack || '').split('\n'); for (let k = 2; k < L.length; k++) { const l = L[k]; if (/rastro-travamento-1249\.js|perfil-tarefas-363\.js|segundo-plano\.js/.test(l)) continue; const m = /([\w.\-]+\.js):(\d+)/.exec(l); if (m) return m[1] + ':' + m[2]; } } catch (e) { /* ignora */ }
    return '?';
  };
  function escrever(forcar) {
    const t = agora(); if (!forcar && t - R.ultEscrita < 50) return;   /* no máximo 20 gravações por segundo (num laço sem fim o tempo corre, então a última fica sempre a ~50 ms do congelamento) */ R.ultEscrita = t;
    try { localStorage.setItem(LS, JSON.stringify({ t: Date.now(), motivo: R.motivo, ultimos: R.lista })); } catch (e) { /* ignora */ }
  }
  /** anota "nome" (repetições seguidas viram um contador) */
  function marca(nome) {
    if (R.ligado !== true) return;
    const u = R.lista[R.lista.length - 1];
    if (u && u.n === nome) { u.x++; if (u.x % 200 === 0) escrever(false); return; }
    R.lista.push({ n: nome, x: 1, ms: Math.round(agora()) }); if (R.lista.length > 40) R.lista.shift();
    if (window.CaixaPreta380) CaixaPreta380.marca(nome);   /* [380ª] vai na hora para a segunda linha de execução: a gravação de 50 em 50 ms perdia justo a função que travou */
    escrever(false); R.ultNome = nome;
  }
  function iniciar(motivo) { R.ate = agora() + JANELA_MS; ligar(); R.motivo = motivo; R.lista = []; embrulharMapa(); marca('início: ' + motivo); escrever(true); }

  /* ── MutationObserver: rastro + disjuntor ── */
  const MO = window.MutationObserver;
  if (MO) {
    let rodada = 0; const canal = window.MessageChannel ? new MessageChannel() : null; let pedido = false;
    const respirou = () => { pedido = false; rodada++; };
    if (canal) canal.port1.onmessage = respirou;
    const pedirRespiro = () => { if (pedido) return; pedido = true; if (canal) canal.port2.postMessage(0); else setTimeout(respirou, 0); };
    const M2 = function (cb) {
      const de = origem(); let r0 = -1, n = 0, obs = null;
      const f = function (muts, o) {
        if (r0 !== rodada) { r0 = rodada; n = 0; }
        if (++n > LIMITE_MO) {
          try { o.disconnect(); } catch (e) { /* ignora */ }
          const info = { origem: de, vezes: n, motivo: 'MutationObserver disparou ' + n + ' vezes seguidas sem o navegador respirar (laço): desligado' };
          console.warn('[Rastro1249] laço interrompido:', info);
          try { localStorage.setItem('laco1249', JSON.stringify(Object.assign({ t: Date.now() }, info))); } catch (e) { /* ignora */ }
          try { const S = window.StepRecorder; if (S && S.diag) S.diag('laco-interrompido', info); } catch (e) { /* ignora */ }
          return undefined;
        }
        pedirRespiro();
        if (ativo()) marca('MutationObserver ' + de);
        return cb.call(this, muts, o);
      };
      obs = new MO(f); return obs;
    };
    M2.prototype = MO.prototype;
    try { window.MutationObserver = M2; } catch (e) { /* ignora */ }
  }

  /* ── requestIdleCallback ── */
  const rIC = window.requestIdleCallback;
  if (rIC) window.requestIdleCallback = function (fn, op) {
    if (typeof fn !== 'function' || !ativo()) return rIC.call(window, fn, op);
    const de = origem(); return rIC.call(window, function () { marca('ocioso ' + de); return fn.apply(this, arguments); }, op);
  };

  /* ── WebGL: criação de contexto e shaders (chamadas que esperam a placa de vídeo) ── */
  try {
    const gc = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (tipo) {
      if (ativo() && /webgl/i.test(String(tipo))) marca('WebGL ' + tipo + ' (' + this.width + '×' + this.height + ') por ' + origem());
      return gc.apply(this, arguments);
    };
    [window.WebGLRenderingContext, window.WebGL2RenderingContext].forEach((C) => {
      if (!C) return; const P = C.prototype;
      ['linkProgram', 'compileShader'].forEach((k) => { const o = P[k]; if (typeof o !== 'function') return; P[k] = function () { if (ativo()) { marca('WebGL ' + k); escrever(true); } return o.apply(this, arguments); }; });
    });
  } catch (e) { /* ignora */ }

  /* ── MapView e desenhista do 2D: cada método anota o nome quando chamado dentro da janela ── */
  const QUENTES = /^(worldToScreen|screenToWorld|_layerVisible|_layerOpacity|_pisoVisible|_isHovered|_raio2D|_naTela2D|_topo2D|_lotePermite2D|_moverJuntoAtivo|_moverJuntoNo|_camadaDesativadaPelaAba|_camadasOpcaoDesativar|_elLayerLocked|_layerInteractable|_tetoOculto2D)$/;
  function embrulharObj(alvo, rot) {
    if (!alvo || alvo.__rastro1249) return; try { Object.defineProperty(alvo, '__rastro1249', { value: true }); } catch (e) { return; }
    Object.getOwnPropertyNames(alvo).forEach((k) => {
      if (k === 'constructor') return; const d = Object.getOwnPropertyDescriptor(alvo, k); if (!d || typeof d.value !== 'function' || !d.writable) return;
      if (QUENTES.test(k)) return;   /* [368ª] ajudantes chamados milhares de vezes por quadro: não entram no rastro */
      const fn = d.value; if (/^class\b/.test(Function.prototype.toString.call(fn).slice(0, 6))) return;
      const nome = rot + '.' + k;
      /* [380ª] a saída também é marcada quando a função demorou: sem isso, a última marca podia ser de uma função que já tinha terminado */
      const w = function () { if (R.ligado !== true) return fn.apply(this, arguments); marca(nome); const t0 = agora(); try { return fn.apply(this, arguments); } finally { const d = agora() - t0; if (d > 120 && window.CaixaPreta380) CaixaPreta380.marca('saiu de ' + nome + ' (' + Math.round(d) + ' ms)'); } };
      try { Object.keys(fn).forEach((p) => { w[p] = fn[p]; }); } catch (e) { /* ignora */ }
      try { alvo[k] = w; } catch (e) { /* ignora */ }
    });
  }
  function embrulharMapa() {
    try { if (window.MapView) embrulharObj(window.MapView, 'MapView'); } catch (e) { /* ignora */ }
    try { if (typeof Map2DRenderer !== 'undefined') embrulharObj(Map2DRenderer.prototype, 'Desenho2D'); } catch (e) { /* ignora */ }   // eslint-disable-line no-undef
  }

  /* quando ligar a janela */
  document.addEventListener('click', (e) => {
    const t = e.target && e.target.closest ? e.target.closest('#mapa-entry-planta, #mapa-entry-foto, [data-view="mapa"], #tbm-view3d-btn, #mapa-entry-switch, .map-switch-pick') : null;
    if (t) iniciar('clique em ' + (t.id || t.dataset.view || t.className || t.tagName) + ' "' + String(t.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40) + '"');
  }, true);
  R.ate = agora() + JANELA_MS; ligar(); R.motivo = 'abertura da página';
  window.addEventListener('load', () => { if (ativo()) embrulharMapa(); });
  /* página fechada normalmente: o rastro não é de travamento */
  ['pagehide', 'beforeunload'].forEach((ev) => window.addEventListener(ev, () => { try { localStorage.removeItem(LS); } catch (e) { /* ignora */ } }));

  /** lido pelo vigia na abertura seguinte a um travamento */
  function lerAnterior() {
    const o = {};
    try { const r = JSON.parse(localStorage.getItem(LS) || 'null'); if (r) o.rastro = r; } catch (e) { /* ignora */ }
    try { const l = JSON.parse(localStorage.getItem('laco1249') || 'null'); if (l) o.lacoInterrompido = l; } catch (e) { /* ignora */ }
    try { o.tela = { janela: [innerWidth, innerHeight], dpr: devicePixelRatio, telaToda: [screen.width, screen.height] }; } catch (e) { /* ignora */ }
    try { let tot = 0; const grandes = []; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i), v = localStorage.getItem(k) || ''; tot += k.length + v.length; if (v.length > 20000) grandes.push([k, v.length]); } o.armazenamentoLocal = { chaves: localStorage.length, caracteres: tot, maiores: grandes.sort((a, b) => b[1] - a[1]).slice(0, 8) }; } catch (e) { /* ignora */ }
    return o;
  }
  /* o rastro da vez anterior é guardado antes de esta página começar a escrever o dela */
  const ANTERIOR = lerAnterior();
  try { localStorage.removeItem('laco1249'); } catch (e) { /* ignora */ }
  window.Rastro1249 = { iniciar, marca, ativo, anterior: () => ANTERIOR, estado: () => ({ ate: R.ate, motivo: R.motivo, ultimos: R.lista.slice() }) };
})();
