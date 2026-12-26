/* js/blindagem-378.js — [378ª rodada] BLINDAGENS DE ESTABILIDADE (window.Blindagem378)
 *
 * Pedido (verbatim): "Faça múltiplos testes no app, abra janelas, clique nos botões, meça gargalos [...]. Prompts para isso [...] '3.prompt-IA testes
 * no app.txt'." O prompt pede, antes dos testes, quatro proteções no núcleo. O que cada uma encontrou no app e o que faz:
 *   1. SALTO DE TEMPO E ABA OCULTA. O laço do 3D já limitava cada passo a 0,05 s. Faltava o som: com a aba minimizada o contexto de áudio continuava
 *      rodando. Agora ele é suspenso ao esconder a aba e volta ao mostrar (opção; quem quer ouvir o rádio com outra aba na frente pode desligar).
 *   2. TECLA PRESA. js/teclas-presas.js já soltava tudo ao trocar de janela. Faltavam dois casos: um campo de texto que ganha o foco e uma janela
 *      que abre com o W apertado; e a repetição automática do teclado voltava a "apertar" a tecla logo depois de solta. Agora a tecla solta por uma
 *      janela só volta a valer quando a pessoa a soltar de verdade e apertar de novo.
 *   3. NÚMERO INVÁLIDO. Os campos de propriedades gravam direto no objeto; um campo vazio podia virar NaN e a peça sumia da tela sem erro. Cada
 *      objeto e parede é conferido antes de ser guardado e antes de ser desenhado: valor que não é número volta para o último valor bom.
 *   4. ARMAZENAMENTO CHEIO. Uma gravação recusada por falta de espaço passava em silêncio (os módulos ignoram o erro). Agora aparece um aviso que
 *      sugere exportar em .json, no máximo um por minuto.
 * Guarda também os tempos da abertura e os erros dela para o painel 🩺 Diagnóstico & Testes (js/qa-378.js).
 * Precisa carregar entre os primeiros scripts. JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Blindagem378) return;
  const agora = () => performance.now();
  const cfg = (k) => { try { return localStorage.getItem('blind378:' + k) !== '0'; } catch (e) { return true; } };
  const est = { teclas: 0, numeros: [], cheio: 0, sons: 0, erros: [], falhasDeArquivo: [], splashMs: 0, prontoMs: 0 };

  /* ───────── registro da abertura (o painel de testes lê depois) ───────── */
  window.addEventListener('error', (e) => {
    const alvo = e.target && e.target !== window && (e.target.src || e.target.href);
    if (alvo) { if (est.falhasDeArquivo.length < 60) est.falhasDeArquivo.push({ t: Math.round(agora()), arq: String(alvo) }); return; }
    if (est.erros.length < 200) est.erros.push({ t: Math.round(agora()), msg: String(e.message || e.error || 'erro'), onde: String(e.filename || '').split('/').pop() + (e.lineno ? ':' + e.lineno : '') });
  }, true);
  window.addEventListener('unhandledrejection', (e) => { const r = e.reason; if (est.erros.length < 200) est.erros.push({ t: Math.round(agora()), msg: 'promessa recusada: ' + String((r && r.message) || r), onde: String((r && r.stack) || '').split('\n').slice(1, 2).join('').trim().slice(0, 140) }); if (ehCheio(r)) avisarCheio('banco de dados do navegador'); });
  const espiar = () => {
    if (!est.splashMs && document.querySelector('.classicmode-opmode-choice, #view .settings-section, .bottomnav button')) est.splashMs = Math.round(agora());
    if (est.splashMs || agora() > 60000) return; setTimeout(espiar, 50);
  }; setTimeout(espiar, 50);
  window.addEventListener('load', () => { est.prontoMs = Math.round(agora()); });

  /* ───────── 2. teclas ───────── */
  const seguras = new Set();                      /* teclas que uma janela soltou e que a pessoa ainda segura */
  const texto = (a) => !!(a && ((a.tagName === 'INPUT' && !/^(checkbox|radio|button|submit|range|color|file)$/i.test(a.type || 'text')) || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT' || a.isContentEditable));
  function soltarTeclas() {
    if (!cfg('teclas')) return; const V = window.View3D, K = V && V._keys; if (!K) return;
    const vivas = Object.keys(K).filter((k) => K[k]); if (!vivas.length) return;
    vivas.forEach((k) => seguras.add(k)); est.teclas++;
    if (window.TeclasPresas347) TeclasPresas347.limpar(); else V._keys = {};
  }
  window.addEventListener('keydown', (e) => { if (e.repeat && seguras.size && seguras.has(e.code) && !texto(e.target)) e.stopImmediatePropagation(); else if (!e.repeat) seguras.delete(e.code); }, true);
  window.addEventListener('keyup', (e) => seguras.delete(e.code), true);
  window.addEventListener('blur', () => seguras.clear());
  document.addEventListener('focusin', (e) => { if (texto(e.target)) soltarTeclas(); }, true);
  const JANELA = '.modal-backdrop, .modal-sheet, #settings-fullscreen-overlay, [role="dialog"], [data-janela374="temporaria"]';
  const olharJanelas = () => { if (!window.MutationObserver || !document.body) return; new MutationObserver((L) => { for (const m of L) for (const n of m.addedNodes) if (n.nodeType === 1 && (n.matches(JANELA) || (n.firstElementChild && n.querySelector(':scope > .modal-sheet')))) { soltarTeclas(); return; } }).observe(document.body, { childList: true }); };
  /* janela que o app guarda pronta e só volta a mostrar (Configurações 3D) não entra de novo na página: com uma tecla de andar apertada, um clique ou
     outra tecla faz conferir logo depois se há uma janela por cima */
  const andando = () => { const K = window.View3D && View3D._keys; if (!K) return false; for (const k in K) if (K[k]) return true; return false; };
  const conferirJanela = () => { if (!andando()) return; const c = window.JanelasEsc374 && JanelasEsc374.topo(); if (c && c.el && c.el.matches(JANELA)) soltarTeclas(); };
  ['click', 'keydown'].forEach((t) => window.addEventListener(t, (e) => { if (e.repeat || !andando()) return; setTimeout(conferirJanela, 60); setTimeout(conferirJanela, 450); }, true));
  if (document.body) olharJanelas(); else document.addEventListener('DOMContentLoaded', olharJanelas);

  /* ───────── 3. números ───────── */
  const POS = ['x', 'y', 'elevacao', 'angulo', 'rotX', 'rotZ', 'inclinacao'], DIM = ['largura', 'profundidade', 'altura', 'comprimento', 'escala', 'raio', 'diametro'];
  const PAREDE = ['x1', 'y1', 'x2', 'y2', 'height', 'espessura', 'elevacaoBase'];
  const ESSENCIAIS = new Set(['x', 'y', 'elevacao', 'angulo', 'largura', 'profundidade', 'altura', 'x1', 'y1', 'x2', 'y2', 'height', 'espessura']), OBRIGA = new Set(['x', 'y', 'x1', 'y1', 'x2', 'y2']);
  const bons = new WeakMap();                     /* objeto → últimos valores bons */
  const ehNum = (v) => typeof v === 'number';
  const NOMES = { x: 'posição X', y: 'posição Y', elevacao: 'elevação', angulo: 'ângulo', largura: 'largura', profundidade: 'profundidade', altura: 'altura', comprimento: 'comprimento', escala: 'escala', raio: 'raio', diametro: 'diâmetro', height: 'altura', espessura: 'espessura', x1: 'início X', y1: 'início Y', x2: 'fim X', y2: 'fim Y', elevacaoBase: 'elevação da base', rotX: 'giro em X', rotZ: 'giro em Z', inclinacao: 'inclinação' };
  function conferir(o, campos, padrao) {
    let g = bons.get(o), trocas = null;
    for (let i = 0; i < campos.length; i++) {
      const k = campos[i]; let v = o[k]; if (v === undefined) continue; const essencial = ESSENCIAIS.has(k);
      if (v === null) { if (!OBRIGA.has(k)) continue; v = NaN; }                                              /* arquivo com posição nula */
      if (!ehNum(v)) { if (typeof v !== 'string' || !essencial) continue; const n = v.trim() === '' ? NaN : Number(v.trim().replace(',', '.')); if (Number.isFinite(n)) { o[k] = n; continue; } v = NaN; }   /* número escrito como texto (arquivo antigo ou feito à mão) */
      const ruim = !Number.isFinite(v) || Math.abs(v) > 1e7 || (k === 'escala' && v === 0);
      if (!ruim) { if (g && g[k] !== undefined) g[k] = v; continue; }
      const antes = g && g[k]; const novo = Number.isFinite(antes) ? antes : padrao(k); if (novo === undefined) delete o[k]; else o[k] = novo;
      (trocas || (trocas = [])).push(k);
    }
    if (trocas) { est.numeros.push({ t: Math.round(agora()), id: o.id, campos: trocas }); if (est.numeros.length > 60) est.numeros.shift(); }
    return trocas;
  }
  const padraoObj = (o) => (k) => { if (k === 'x' || k === 'y' || k === 'elevacao' || k === 'angulo' || /^rot|inclin/.test(k)) return 0; if (k === 'escala') return 1; const p = window.OBJECT3D_PROFILES && OBJECT3D_PROFILES[o.tipo], d = p && (k === 'largura' ? p.w : k === 'profundidade' ? p.d : k === 'altura' ? p.h : undefined); return Number.isFinite(d) ? d : undefined; };
  const padraoPar = (k) => (k === 'height' ? 2.6 : k === 'espessura' ? 0.12 : 0);
  const CO = POS.concat(DIM);
  function lembrar(o, campos) { const g = {}; for (const k of campos) if (Number.isFinite(o[k])) g[k] = o[k]; bons.set(o, g); }
  function objeto(o) { if (!o || !cfg('numeros')) return null; const t = conferir(o, CO, padraoObj(o)); return t; }
  function parede(w) { if (!w || !cfg('numeros')) return null; return conferir(w, PAREDE, padraoPar); }
  let ultAviso = 0;
  function avisarNumero(o, trocas) { const t = agora(); if (t - ultAviso < 3000) return; ultAviso = t; try { Utils.toast('Valor inválido em ' + trocas.map((k) => NOMES[k] || k).join(', ') + (o && o.nome ? ' de "' + o.nome + '"' : '') + ': voltou para o último valor válido.', { type: 'warn', duration: 5000 }); } catch (e) { /* ignora */ } }
  /** confere um mapa inteiro (usado antes de guardar) */
  function mapa(m) {
    if (!m || !cfg('numeros')) return 0; let n = 0;
    (m.objects || []).forEach((o) => { const t = objeto(o); if (t) { n++; avisarNumero(o, t); } }); (m.walls || []).forEach((w) => { const t = parede(w); if (t) { n++; avisarNumero(w, t); } });
    /* limites do desenho calculados com um número inválido: o chão do 3D sai deles e a mira parava de funcionar no mapa inteiro */
    const b = m.bounds; if (b && ['minX', 'minY', 'maxX', 'maxY'].some((k) => !Number.isFinite(b[k])) && window.Mapping && Mapping.recalcBounds) { try { Mapping.recalcBounds(m); } catch (e) { /* ignora */ } if (['minX', 'minY', 'maxX', 'maxY'].some((k) => !Number.isFinite((m.bounds || {})[k]))) m.bounds = { minX: -6, minY: -6, maxX: 6, maxY: 6 }; n++; }
    return n;
  }
  /* campos numéricos da tela: zero ou negativo onde o mínimo do campo é maior que zero vira o mínimo, antes de o app ler. O campo vazio não é mexido
     (em muitos deles vazio quer dizer "automático"); se virar NaN, os portões abaixo devolvem o último valor bom. */
  window.addEventListener('change', (e) => {
    const i = e.target; if (!i || i.tagName !== 'INPUT' || i.type !== 'number' || i.value === '' || !cfg('numeros')) return;
    const v = parseFloat(i.value), min = parseFloat(i.min); if (min > 0 && Number.isFinite(v) && v <= 0) i.value = i.min;
  }, true);
  /* os portões: antes de guardar, antes de montar a cena e antes de desenhar cada objeto */
  function portoes() {
    let falta = 0;
    if (window.DB && DB.saveMap) { if (!DB.saveMap._b378) { const f = DB.saveMap; DB.saveMap = function (m, o) { try { mapa(m); } catch (e) { /* ignora */ } return f.call(this, m, o); }; DB.saveMap._b378 = true; } } else falta++;
    const P = window.Engine3D && Engine3D.prototype;
    if (P && P.setScene && !P.setScene._b378) { const f = P.setScene; P.setScene = function (m) { try { mapa(m); } catch (e) { /* ignora */ } return f.apply(this, arguments); }; P.setScene._b378 = true; }
    if (P && P._buildOneObjectMesh) { if (!P._buildOneObjectMesh._b378) { const f = P._buildOneObjectMesh; P._buildOneObjectMesh = function (o) { try { const t = objeto(o); if (t) avisarNumero(o, t); else if (o && typeof o === 'object') lembrar(o, CO); } catch (e) { /* ignora */ } return f.apply(this, arguments); }; P._buildOneObjectMesh._b378 = true; } } else if (!window.Engine3D || !P) falta++;
    const M = window.Mapping;
    if (M && M.updateObject) { if (!M.updateObject._b378) { const f = M.updateObject; M.updateObject = function (m, id, patch) { try { const o = (m.objects || []).find((x) => x.id === id); if (o && !bons.has(o)) lembrar(o, CO); const r = f.call(this, m, id, patch); const t = r && objeto(r); if (t) avisarNumero(r, t); return r; } catch (e) { return f.call(this, m, id, patch); } }; M.updateObject._b378 = true; } } else falta++;
    return falta;
  }

  /* ───────── 4. armazenamento ───────── */
  const ehCheio = (e) => !!(e && (e.name === 'QuotaExceededError' || e.name === 'NS_ERROR_DOM_QUOTA_REACHED' || e.code === 22 || /quota/i.test(String(e.message || ''))));
  let ultCheio = -1e9;
  function avisarCheio(onde) {
    est.cheio++; const t = agora(); if (!cfg('cheio') || t - ultCheio < 60000) return; ultCheio = t;
    const m = '⚠️ O ' + onde + ' está cheio e a última gravação não coube. Exporte o que está fazendo em .json (botão 💾 Salvar) e libere espaço em Configurações do app › 🗄️ Bancos do app.';
    try { Utils.toast(m, { type: 'warn', duration: 12000 }); } catch (e) { console.warn(m); }
  }
  function portaoArmazenamento() {
    const sp = window.Storage && Storage.prototype; if (!sp || sp.setItem._b378) return; const f = sp.setItem;
    sp.setItem = function (k, v) { try { return f.call(this, k, v); } catch (e) { if (ehCheio(e)) avisarCheio(this === window.sessionStorage ? 'armazenamento desta aba' : 'armazenamento local do navegador (localStorage)'); throw e; } }; sp.setItem._b378 = true;
  }

  /* ───────── 1. som com a aba oculta ───────── */
  let suspenso = false;
  document.addEventListener('visibilitychange', () => {
    const c = window.AudioCompartilhado354 && AudioCompartilhado354.contexto(); if (!c) return;
    if (document.hidden) { if (cfg('som') && c.state === 'running') { suspenso = true; est.sons++; c.suspend().catch(() => {}); } }
    else if (suspenso) { suspenso = false; c.resume().catch(() => {}); }
  });

  /** leva um elemento até a vista numa folha comprida (Configurações). As seções fora da tela têm altura estimada (content-visibility): um
   *  scrollIntoView suave parava longe, porque as alturas mudam no caminho. Aqui a posição é corrigida a cada quadro até assentar. */
  function rolarAte(el) {
    let v = 0, certos = 0, dono = el && el.parentElement; while (dono && !(dono.scrollHeight > dono.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(dono).overflowY))) dono = dono.parentElement;
    if (!el || !dono) { try { if (el) el.scrollIntoView({ block: 'center' }); } catch (e) { /* ignora */ } return; }
    const passo = () => {
      if (!el.isConnected) return; const a = el.getBoundingClientRect(), b = dono.getBoundingClientRect(), falta = a.top + Math.min(a.height, b.height * 0.6) / 2 - (b.top + b.height / 2), antes = dono.scrollTop;
      if (Math.abs(falta) > 3) { dono.scrollTop = antes + falta; certos = dono.scrollTop === antes ? certos + 1 : 0; } else certos++;
      if (certos < 5 && ++v < 40) requestAnimationFrame(passo);
    }; passo();
  }

  portaoArmazenamento();
  let voltas = 0; const encaixar = () => { portaoArmazenamento(); if (portoes() && ++voltas < 60) setTimeout(encaixar, 500); }; setTimeout(encaixar, 0); window.addEventListener('load', () => { voltas = 0; encaixar(); });
  const OPCOES = [
    ['teclas', '⌨️ Soltar as teclas quando uma janela ou um campo de texto abre', 'Evita que o personagem continue andando sozinho.'],
    ['numeros', '🔢 Recusar números inválidos', 'Campo vazio, divisão por zero ou escala 0 voltam para o último valor válido em vez de sumir com a peça.'],
    ['cheio', '💾 Avisar quando o armazenamento encher', 'Mostra um aviso e sugere exportar em .json, no máximo uma vez por minuto.'],
    ['som', '🔇 Pausar os sons com a aba oculta', 'Os sons do cenário param quando a aba do navegador é minimizada ou trocada e voltam junto com ela. Desmarque para ouvir o rádio com outra aba na frente.'],
  ];
  function definir(k, v) { try { localStorage.setItem('blind378:' + k, v ? '1' : '0'); } catch (e) { /* ignora */ } }
  window.Blindagem378 = { est, rolarAte, OPCOES, ligada: cfg, definir, objeto, parede, mapa, soltarTeclas, ehCheio, avisarCheio, _seguras: seguras };
})();
