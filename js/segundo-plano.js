/* ============================================================================================================================================
 * js/segundo-plano.js — [349ª rodada] SISTEMAS EM SEGUNDO PLANO: LISTA E DESLIGAR (window.SegundoPlano349)
 *
 * Pedido literal: "Certifique-se de que no app é possível desligar completamente, nas configurações, os sistemas em segundo plano como, por
 * exemplo, o elétrico e os demais. Liste os sistemas que funcionam em segundo plano para que saibamos quais são até agora. Deste modo, é
 * possível deixar 'rodando' apenas a impressão de desenho dos objetos do cenário, tanto no 2D quanto no 3D."
 *
 * Causa: cada sistema liga o próprio temporizador (setInterval) ou o próprio laço de quadros (requestAnimationFrame), ou é chamado pelo laço
 * do 3D a cada quadro (elétrica, PCs, relógio, scripts). Não havia um lugar que dissesse quais são nem um jeito de pará-los: medido nesta
 * rodada, 150 arquivos ligam 198 temporizadores e 6 laços de quadro, mesmo com o mapa parado.
 *
 * O que faz (carregado ANTES de todos os outros scripts):
 *   • Embrulha setInterval e requestAnimationFrame do navegador. Cada temporizador/laço fica anotado com o ARQUIVO que o ligou (pela pilha de
 *     chamadas) e o arquivo cai num SISTEMA (lista SISTEMAS abaixo). Com o sistema desligado, o temporizador dele não chama mais a função e o
 *     laço de quadros dele fica guardado (custo zero) até religar — nada é apagado nem perdido.
 *   • Sistemas chamados pelo laço do 3D/2D a cada quadro (Eletrica.talvezAtualizar, EletricaDisp.tick, PCSim3D.tick,
 *     EnvironmentTimeSystem.tick, Components.tickEntity) ganham uma "porta": desligados, a chamada volta na hora.
 *   • O DESENHO nunca é parado: js/view3d.js, js/engine3d.js, js/mapview.js, o desenhista do 2D e a montagem do cenário ficam de fora.
 *   • Configurações (2D e 3D) › "⏸️ Sistemas em segundo plano": uma caixa por sistema, "Só desenhar o cenário" (desliga todos menos os
 *     vigias de dados) e "📋 Lista detalhada" (cada arquivo, quantos temporizadores, quantas vezes dispararam e quantas foram poupadas).
 *     Com algo desligado aparece o aviso fixo "⏸️ segundo plano desligado" (clicar religa tudo).
 *   Guardado em segundoPlano349 = { off: { idDoSistema: true } }.
 * Limite: tarefas de um disparo só (setTimeout) e respostas a cliques/teclas não são paradas — são consequência de uma ação do usuário.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.SegundoPlano349) return;
  const SI = window.setInterval, CI = window.clearInterval, RAF = window.requestAnimationFrame, CAF = window.cancelAnimationFrame;
  if (!SI || !RAF) return;
  /* ── os sistemas (a ordem conta: o 1º que casar com o arquivo fica com ele) ── */
  const SISTEMAS = [
    { id: 'eletrica', nome: '⚡ Elétrica', desc: 'circuitos, quadros, disjuntores, teclas, tomadas e luminárias: recálculo ao mudar o mapa e animação no 3D', arq: /^js\/eletrica\/|od-transformador-poste|PowerContinuity/, portas: [['Eletrica', 'talvezAtualizar'], ['EletricaDisp', 'tick']] },
    { id: 'pcs', nome: '🖥️ PCs, impressoras e rede simulada', desc: 'computadores ligados, sistemas operacionais simulados, filas de impressão, serviços e diagnóstico de rede', arq: /^js\/pc\/|^js\/os-simulators\/|PrinterEngine|PrintServerManager|TroubleshootingEngine|kit-rede-real|NetworkManager|NetServices|TelecomManager|InfraRede|RelayComputerEngine|TerminalEngine|ibm-pc-dos/, portas: [['PCSim3D', 'tick']] },
    { id: 'ambiente', nome: '🕐 Relógio do mundo, clima e som ambiente', desc: 'hora do dia, expediente, sol e céu, chuva, temperatura, ar-condicionado e música/sons de fundo', arq: /relogio-mundo|TimeManager|EnvironmentTimeSystem|WeatherEnvironmentSystem|chuva-|AmbienteMusical|AudioManager|CommercialClockSystem|HVACSystem/, portas: [['EnvironmentTimeSystem', 'tick']] },
    { id: 'scripts', nome: '🎬 Scripts, automações e robôs', desc: 'scripts dos objetos (a cada quadro), console de scripts, robôs programados, tour, filme da construção e perseguição', arq: /AppRuntimeAPI|console-scripts|titulo-script|od-robos-programas|ScriptSandboxEngine|js\/interacao\.js|od-perseguicao|cinema-tour|filme-construcao/, portas: [['Components', 'tickEntity']] },
    { id: 'vivos', nome: '🌿 Natureza, bichos e personagens', desc: 'jardim vivo, blocos da natureza, mascote, acompanhante, insetos, guia, fogo, mundo procedural e terreno', arq: /blocos-natureza|jardim-vivo|mascote|FriendlyCompanionNPC|InsectSwarmSystem|MuseumGuideAI|fogo-fosforo|personagem-recarga|od-mundo-procedural|od-terreno/ },
    { id: 'objetos', nome: '📺 Objetos com funcionamento próprio', desc: 'TVs, cinematógrafo, eletrodomésticos, farol, brinquedos mecânicos, campainha, portas de mola, janelas que se movem, metrô, eletrônica, banheiro e esgoto, portões e alarmes', arq: /^js\/objetos\/|^js\/objecttypes\/|^js\/metro\/|^js\/eletronica\/|janelas-folhas-moveis|BathroomSanitarySystem|UndergroundSewageSystem|GateManager|SecurityManager/ },
    { id: 'medidores', nome: '📈 Medidores e ajustes automáticos de desempenho', desc: 'HUD de métricas, contador de FPS, otimizador, campos adaptativos, selo de resolução, painéis e barras de depuração', arq: /hud-metricas|js\/perf\.js|otimizador-fps|adaptativo-prioridades|js\/desempenho|selo-resolucao|painel-depuracao|debug-|setores-debug|DebugSetores|SpyGlassesDebug|otimizacoes-milhares|LargeMapSystem|ocultos-processamento|js\/lowpoly\.js/ },
    { id: 'dados', nome: '💾 Vigias de dados', desc: 'sincronização, conversa com o servidor, vigia do banco do navegador, pontos de restauração e indicador de salvamento (gravar ao editar continua funcionando)', arq: /js\/sync\.js|saveindicator|ResilientIndexedDBWatchdog|PontosRestauracao|servidor-app|mapas-servidor|mapas-carga-sob-demanda|js\/history\.js/ },
    { id: 'interface', nome: '🧩 Montadores da interface', desc: 'verificações periódicas que põem no lugar botões, seções das configurações e janelas (desligados, o que ainda não foi montado só aparece ao religar)', arq: /./ },
  ];
  /* nunca parados: o desenho (2D e 3D), a base do app e este arquivo */
  const NUNCA = /segundo-plano\.js|js\/(view3d[a-z0-9-]*|engine3d[a-z0-9-]*|mapview|map2d[a-z0-9-]*|renderer2d|scene-streamer|app|utils|db|mapconfig|windowmanager|abertura-rapida|planta-3d|planta-janela-3d|marcas-3d|segurar-arrastar|bandejas-3d|janelas-ferramentas-3d|tela-espera|transicao-cena)\.js|^lib\//;
  const porArq = new Map();   /* arquivo → { sis, iv, disparos, poupados, raf, estacionados } */
  function sistemaDe(a) { if (!a || a === '?' || NUNCA.test(a)) return null; for (const s of SISTEMAS) if (s.arq.test(a)) return s.id; return 'interface'; }
  function fichaDe(a) { let f = porArq.get(a); if (!f) { f = { arq: a, sis: sistemaDe(a), iv: 0, disparos: 0, poupados: 0, raf: 0 }; porArq.set(a, f); } return f; }
  function arquivoDaPilha() {
    let lim; try { lim = Error.stackTraceLimit; Error.stackTraceLimit = 6; } catch (e) { /* ignora */ }   /* pilha curta: barato o bastante para rodar a cada quadro */
    const pilha = new Error().stack || ''; try { if (lim !== undefined) Error.stackTraceLimit = lim; } catch (e) { /* ignora */ }
    const linhas = pilha.split('\n');
    for (let i = 2; i < linhas.length; i++) { const m = /\/((?:js|lib|extensoes)\/[^:?)\s]+)/.exec(linhas[i]); if (m && m[1].indexOf('segundo-plano.js') < 0) return m[1]; }
    return '?';
  }
  /* ── o estado ── */
  const cfg = () => (window.MapConfig && window.MapConfig._cache) || null;
  let offLocal = null;   /* antes de as configurações carregarem (e para valer na hora) */
  function offs() { if (offLocal) return offLocal; const c = cfg(), s = c && c.segundoPlano349; return (s && s.off) || {}; }
  const desligado = (sis) => !!sis && !!offs()[sis];
  /* ── setInterval: com o sistema desligado, a função não é chamada ── */
  window.setInterval = function (fn, ms) {
    if (typeof fn !== 'function') return SI.apply(window, arguments);
    const f = fichaDe(arquivoDaPilha()); f.iv++;
    const args = Array.prototype.slice.call(arguments, 2);
    return SI.call(window, function () { if (f.sis && desligado(f.sis)) { f.poupados++; return; } f.disparos++; return fn.apply(this, args); }, ms);
  };
  /* ── requestAnimationFrame: com o sistema desligado, o laço fica estacionado até religar ── */
  const arqDaFn = new WeakMap(), estacionados = new Map(); let idFalso = -1;
  window.requestAnimationFrame = function (fn) {
    if (typeof fn !== 'function') return RAF.call(window, fn);
    let a = arqDaFn.get(fn); if (!a) { a = arquivoDaPilha(); try { arqDaFn.set(fn, a); } catch (e) { /* ignora */ } }
    const f = fichaDe(a); f.raf++;
    if (f.sis && desligado(f.sis)) { const id = idFalso--; estacionados.set(id, { fn, f }); f.poupados++; return id; }
    return RAF.call(window, fn);
  };
  window.cancelAnimationFrame = function (id) { if (id < 0) { estacionados.delete(id); return; } return CAF.call(window, id); };
  function soltarEstacionados() { estacionados.forEach((e, id) => { if (!desligado(e.f.sis)) { estacionados.delete(id); RAF.call(window, e.fn); } }); }
  /* ── portas: funções chamadas pelo laço do 3D/2D a cada quadro ── */
  const portasPostas = new Set();
  function porPortas() {
    SISTEMAS.forEach((s) => (s.portas || []).forEach(([obj, met]) => {
      const k = obj + '.' + met, o = window[obj]; if (portasPostas.has(k) || !o || typeof o[met] !== 'function') return; portasPostas.add(k);
      const orig = o[met], f = fichaDe('(porta) ' + k); f.sis = s.id;
      o[met] = function () { if (desligado(s.id)) { f.poupados++; return undefined; } f.disparos++; return orig.apply(this, arguments); };
    }));
  }
  SI.call(window, porPortas, 1500);
  /* ── ligar/desligar ── */
  function gravar(off) {
    offLocal = off; soltarEstacionados(); aviso();
    try { if (window.MapConfig && MapConfig.set) Promise.resolve(MapConfig.set({ segundoPlano349: { off } })).then(() => { offLocal = null; }, () => {}); } catch (e) { /* ignora */ }
  }
  function definir(sis, ligado) { const o = Object.assign({}, offs()); if (ligado) delete o[sis]; else o[sis] = true; gravar(o); }
  function soDesenhar(liga) { const o = {}; if (liga) SISTEMAS.forEach((s) => { if (s.id !== 'dados') o[s.id] = true; }); gravar(o); }
  const algumOff = () => Object.keys(offs()).some((k) => offs()[k]);
  /* ── aviso fixo enquanto houver algo desligado ── */
  let chip = null;
  function aviso() {
    const on = algumOff();
    if (!on) { if (chip) { chip.remove(); chip = null; } return; }
    if (!document.body) return;
    if (!chip) {
      chip = document.createElement('button'); chip.type = 'button'; chip.id = 'sp349-aviso';
      chip.style.cssText = 'position:fixed;left:50%;bottom:6px;transform:translateX(-50%);z-index:2147483000;font:12px system-ui,sans-serif;padding:4px 12px;border-radius:999px;border:1px solid #f59e0b;background:rgba(40,28,6,.94);color:#fde68a;cursor:pointer;box-shadow:0 2px 10px rgba(0,0,0,.5)';
      chip.addEventListener('click', (e) => { e.stopPropagation(); soDesenhar(false); desenharSecao(); });
      document.body.appendChild(chip);
    }
    const n = SISTEMAS.filter((s) => offs()[s.id]).length;
    chip.textContent = '⏸️ segundo plano: ' + n + ' sistema(s) desligado(s) — clique para religar';
    chip.title = 'Desligados: ' + SISTEMAS.filter((s) => offs()[s.id]).map((s) => s.nome).join(', ') + '. Configurações › ⏸️ Sistemas em segundo plano.';
  }
  /* ── números por sistema ── */
  function resumo() {
    const R = {}; SISTEMAS.forEach((s) => { R[s.id] = { arquivos: 0, iv: 0, disparos: 0, poupados: 0, raf: 0 }; });
    porArq.forEach((f) => { if (!f.sis || !R[f.sis]) return; const r = R[f.sis]; r.arquivos++; r.iv += f.iv; r.disparos += f.disparos; r.poupados += f.poupados; r.raf += f.raf; });
    return R;
  }
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /* ── Configurações › ⏸️ Sistemas em segundo plano ── */
  function desenharSecao() {
    const s = document.getElementById('mc-sp349'); if (!s) return; const R = resumo(), o = offs(), todos = SISTEMAS.filter((x) => x.id !== 'dados').every((x) => o[x.id]);
    s.querySelector('.sp349-corpo').innerHTML =
      '<label class="radio-opt" style="margin:4px 0 8px"><input type="checkbox" data-sp="tudo"' + (todos ? ' checked' : '') + '><span><span class="t">⏸️ Só desenhar o cenário (desligar todos)</span><br><span class="d">Fica rodando só o desenho do 2D e do 3D. Os vigias de dados continuam, a não ser que a caixa deles seja desmarcada abaixo.</span></span></label>'
      + SISTEMAS.map((x) => { const r = R[x.id]; return '<label class="radio-opt" style="margin-top:4px"><input type="checkbox" data-sp="' + x.id + '"' + (o[x.id] ? '' : ' checked') + '><span><span class="t">' + esc(x.nome) + '</span> <span class="d">— ' + r.arquivos + ' arquivo(s), ' + r.iv + ' temporizador(es)' + (r.raf ? ', laço de quadros' : '') + (r.poupados ? ' · ' + r.poupados.toLocaleString('pt-BR') + ' chamadas poupadas' : '') + '</span><br><span class="d">' + esc(x.desc) + '</span></span></label>'; }).join('')
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button type="button" class="btn secondary sm" data-sp-a="lista">📋 Lista detalhada (por arquivo)</button><button type="button" class="btn secondary sm" data-sp-a="ligar">Ligar todos</button></div><div class="sp349-lista" style="display:none;margin-top:8px;max-height:260px;overflow:auto;font-size:12px"></div>';
  }
  function listaDetalhada() {
    const linhas = [...porArq.values()].filter((f) => f.iv || f.raf || f.disparos || f.poupados).sort((a, b) => (a.sis || 'zz').localeCompare(b.sis || 'zz') || a.arq.localeCompare(b.arq));
    const nome = (id) => { const s = SISTEMAS.find((x) => x.id === id); return s ? s.nome : '🖌️ desenho e base (nunca param)'; };
    return '<table style="width:100%;border-collapse:collapse"><tr><th style="text-align:left">Sistema</th><th style="text-align:left">Arquivo</th><th>Temporiz.</th><th>Disparos</th><th>Poupados</th><th>Quadros</th></tr>'
      + linhas.map((f) => '<tr><td>' + esc(nome(f.sis)) + '</td><td>' + esc(f.arq) + '</td><td style="text-align:right">' + f.iv + '</td><td style="text-align:right">' + f.disparos + '</td><td style="text-align:right">' + f.poupados + '</td><td style="text-align:right">' + f.raf + '</td></tr>').join('') + '</table>';
  }
  function montarSecao() {
    const sheet = document.querySelector('.mapconfig-sheet'); if (!sheet || document.getElementById('mc-sp349')) return;
    const ref = sheet.querySelector(':scope > .mapconfig-section'); if (!ref) return;
    const s = document.createElement('div'); s.className = 'mapconfig-section'; s.id = 'mc-sp349';
    s.innerHTML = '<h4>⏸️ Sistemas em segundo plano</h4><span class="d" style="display:block;margin-bottom:4px">O que roda sozinho enquanto o app está aberto, mesmo com o mapa parado. Desmarque para desligar por completo (vale na hora e fica guardado); o desenho do cenário, no 2D e no 3D, nunca é desligado.</span><div class="sp349-corpo"></div>';
    ref.parentNode.insertBefore(s, ref);
    s.addEventListener('change', (e) => { const i = e.target, k = i.dataset && i.dataset.sp; if (!k) return; if (k === 'tudo') soDesenhar(i.checked); else definir(k, i.checked); desenharSecao(); });
    s.addEventListener('click', (e) => { const b = e.target.closest('[data-sp-a]'); if (!b) return; if (b.dataset.spA === 'ligar') { soDesenhar(false); desenharSecao(); } else { const l = s.querySelector('.sp349-lista'); const abre = l.style.display === 'none'; l.style.display = abre ? '' : 'none'; if (abre) l.innerHTML = listaDetalhada(); } });
    desenharSecao();
  }
  SI.call(window, () => { try { montarSecao(); aviso(); soltarEstacionados(); } catch (e) { /* ignora */ } }, 800);
  window.SegundoPlano349 = { SISTEMAS, definir, soDesenhar, desligado, resumo, lista: () => [...porArq.values()].map((f) => Object.assign({}, f)), ligado: (sis) => !desligado(sis), _porArq: porArq };
})();
