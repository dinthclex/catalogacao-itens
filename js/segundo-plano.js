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
    { id: 'eletrica', nome: '⚡ Elétrica', sem: 'luzes, tomadas e aparelhos elétricos param de responder a mudanças no mapa; a animação elétrica no 3D para', desc: 'circuitos, quadros, disjuntores, teclas, tomadas e luminárias: recálculo ao mudar o mapa e animação no 3D', arq: /^js\/eletrica\/|od-transformador-poste|PowerContinuity/, portas: [['Eletrica', 'talvezAtualizar'], ['EletricaDisp', 'tick']] },
    { id: 'pcs', nome: '🖥️ PCs, impressoras e rede simulada', sem: 'PCs ligados e sistemas simulados congelam (telas param, filas de impressão e rede não andam)', desc: 'computadores ligados, sistemas operacionais simulados, filas de impressão, serviços e diagnóstico de rede', arq: /^js\/pc\/|^js\/os-simulators\/|PrinterEngine|PrintServerManager|TroubleshootingEngine|kit-rede-real|NetworkManager|NetServices|TelecomManager|InfraRede|RelayComputerEngine|TerminalEngine|ibm-pc-dos/, portas: [['PCSim3D', 'tick']] },
    { id: 'ambiente', nome: '🕐 Relógio do mundo, clima e som ambiente', sem: 'o relógio do mundo para (o céu, o sol e o expediente ficam como estão), chuva e sons de fundo param', desc: 'hora do dia, expediente, sol e céu, chuva, temperatura, ar-condicionado e música/sons de fundo', arq: /relogio-mundo|TimeManager|EnvironmentTimeSystem|WeatherEnvironmentSystem|chuva-|AmbienteMusical|AudioManager|CommercialClockSystem|HVACSystem/, portas: [['EnvironmentTimeSystem', 'tick']] },
    { id: 'scripts', nome: '🎬 Scripts, automações e robôs', sem: 'scripts dos objetos, robôs programados, tour e filmes param no ponto em que estão', desc: 'scripts dos objetos (a cada quadro), console de scripts, robôs programados, tour, filme da construção e perseguição', arq: /AppRuntimeAPI|console-scripts|titulo-script|od-robos-programas|ScriptSandboxEngine|js\/interacao\.js|od-perseguicao|cinema-tour|filme-construcao/, portas: [['Components', 'tickEntity']] },
    { id: 'vivos', nome: '🌿 Natureza, bichos e personagens', sem: 'mascote, bichos, plantas vivas, fogo e o mundo procedural ficam parados', desc: 'jardim vivo, blocos da natureza, mascote, acompanhante, insetos, guia, fogo, mundo procedural e terreno', arq: /blocos-natureza|jardim-vivo|mascote|FriendlyCompanionNPC|InsectSwarmSystem|MuseumGuideAI|fogo-fosforo|personagem-recarga|od-mundo-procedural|od-terreno/ },
    { id: 'objetos', nome: '📺 Objetos com funcionamento próprio', sem: 'TVs, eletrodomésticos, brinquedos, portas de mola, portões, metrô e outros objetos animados param (no 2D e no 3D)', desc: 'TVs, cinematógrafo, eletrodomésticos, farol, brinquedos mecânicos, campainha, portas de mola, janelas que se movem, metrô, eletrônica, banheiro e esgoto, portões e alarmes', arq: /^js\/objetos\/|^js\/objecttypes\/|^js\/metro\/|^js\/eletronica\/|janelas-folhas-moveis|BathroomSanitarySystem|UndergroundSewageSystem|GateManager|SecurityManager/ },
    { id: 'medidores', nome: '📈 Medidores e ajustes automáticos de desempenho', sem: 'o FPS, o HUD de métricas e os ajustes automáticos de desempenho deixam de atualizar', desc: 'HUD de métricas, contador de FPS, otimizador, campos adaptativos, selo de resolução, painéis e barras de depuração', arq: /hud-metricas|js\/perf\.js|otimizador-fps|adaptativo-prioridades|js\/desempenho|selo-resolucao|painel-depuracao|debug-|setores-debug|DebugSetores|SpyGlassesDebug|otimizacoes-milhares|LargeMapSystem|ocultos-processamento|js\/lowpoly\.js/ },
    { id: 'dados', nome: '💾 Vigias de dados', sem: 'sincronização, servidor e pontos de restauração automáticos param (gravar ao editar continua)', desc: 'sincronização, conversa com o servidor, vigia do banco do navegador, pontos de restauração e indicador de salvamento (gravar ao editar continua funcionando)', arq: /js\/sync\.js|saveindicator|ResilientIndexedDBWatchdog|PontosRestauracao|servidor-app|mapas-servidor|mapas-carga-sob-demanda|js\/history\.js/ },
    { id: 'interface', nome: '🧩 Montadores da interface', sem: 'botões, seções e janelas que ainda não foram montados só aparecem ao religar; vigias que arrumam a posição de janelas e botões param. Telas abertas por você (Galeria, Apresentação, Interagir, Documentação), o desenho do 2D e do 3D e a base do app nunca param', desc: 'verificações periódicas que põem no lugar botões, seções das configurações e janelas (desligados, o que ainda não foi montado só aparece ao religar)', arq: /./ },
  ];
  /* nunca parados: o desenho (2D e 3D), a base do app e este arquivo */
  /* [369ª lote 3] + as telas que a pessoa abriu de propósito (Galeria, Apresentação, Interagir, Documentação do objeto): antes caíam no
     "🧩 Montadores da interface" (o sistema "todo o resto") e desligá-lo parava a animação da Apresentação. */
  const NUNCA = /segundo-plano\.js|js\/(galeria-modelos|galeria-pecas-pausa|interagir[a-z0-9-]*|objdocs[a-z0-9-]*|fluidez-369|app-369|mapa2d-369|view3d[a-z0-9-]*|engine3d[a-z0-9-]*|mapview|map2d[a-z0-9-]*|renderer2d|scene-streamer|app|utils|db|mapconfig|windowmanager|abertura-rapida|planta-3d|planta-janela-3d|marcas-3d|segurar-arrastar|bandejas-3d|janelas-ferramentas-3d|tela-espera|transicao-cena|preparo-375)\.js|^lib\//;
  const porArq = new Map();   /* arquivo → { sis, iv, disparos, poupados, raf, estacionados } */
  function sistemaDe(a) { if (!a || a === '?' || NUNCA.test(a)) return null; for (const s of SISTEMAS) if (s.arq.test(a)) return s.id; return 'interface'; }
  function fichaDe(a) { let f = porArq.get(a); if (!f) { f = { arq: a, sis: sistemaDe(a), iv: 0, disparos: 0, poupados: 0, raf: 0 }; porArq.set(a, f); } return f; }
  /* [370ª] os arquivos que só embrulham setInterval/requestAnimationFrame (o gravador de quem gastou o tempo e o rastro de travamento) não são
     "quem ligou": antes TODO temporizador criado depois deles era anotado como sendo do perfil-tarefas-363.js */
  const EMBRULHOS370 = /segundo-plano\.js|perfil-tarefas-363\.js|rastro-travamento-1249\.js|dom-sem-churn-366\.js/;
  function arquivoDaPilha() {
    let lim; try { lim = Error.stackTraceLimit; Error.stackTraceLimit = 9; } catch (e) { /* ignora */ }   /* pilha curta: barato o bastante para rodar a cada quadro */
    const pilha = new Error().stack || ''; try { if (lim !== undefined) Error.stackTraceLimit = lim; } catch (e) { /* ignora */ }
    const linhas = pilha.split('\n');
    for (let i = 2; i < linhas.length; i++) { const m = /\/((?:js|lib|extensoes)\/[^:?)\s]+)/.exec(linhas[i]); if (m && !EMBRULHOS370.test(m[1])) return m[1]; }
    return '?';
  }
  /* ── o estado ── */
  const cfg = () => (window.MapConfig && window.MapConfig._cache) || null;
  let offLocal = null;   /* antes de as configurações carregarem (e para valer na hora) */
  function offs() { if (offLocal) return offLocal; const c = cfg(), s = c && c.segundoPlano349; return (s && s.off) || {}; }
  const desligado = (sis) => !!sis && !!offs()[sis];
  /* ── setInterval: com o sistema desligado, a função não é chamada ── */
  /* [370ª] DURANTE A ROLAGEM, A MANUTENÇÃO ESPERA. Medido na Galeria (2.700 cartões): ao arrastar a barra de rolagem, cada salto desenha
     cartões novos e deixa o layout "sujo"; ~100 temporizadores de manutenção da interface (2–3 ms cada, quase todos medindo posições na tela)
     caíam no meio da rolagem e cada um obrigava o navegador a refazer o layout da página inteira antes da hora — ~0,6 s de trabalho em 40
     quadros. Agora, enquanto a pessoa rola (até 0,3 s depois do último movimento), esses temporizadores pulam a vez — cada um ainda roda pelo
     menos a cada 1,5 s. Os do desenho (3D, 2D, gravador de passos) nunca esperam. Desligável: localStorage rolagemLivre370 = '0'. */
  let ultRol370 = 0; const R370 = { adiados: 0 };
  ['scroll', 'wheel', 'touchmove'].forEach((ev) => window.addEventListener(ev, () => { ultRol370 = performance.now(); }, { capture: true, passive: true }));
  let lig370 = true; try { lig370 = localStorage.getItem('rolagemLivre370') !== '0'; } catch (e) { /* ignora */ }
  /* [378ª, lote 8] preparo-375: a janelinha "Preparando o 3D" conta o andamento do que está sendo montado. Desde o relógio único ela esperava a vez
     junto com os montadores da interface e, ao abrir um mapa grande (a torre do projeto), ficava parada em "0 %" ou "10 %" por até 60 s, por
     cima do cenário já desenhado. */
  const NUNCA_ESPERA370 = /view3d|engine3d|mapview|steprecorder|perfil-tarefas|vigia-travamento|rastro-travamento|autosave|salvar|preparo-375/i;
  /* [374ª A] ORÇAMENTO DOS TEMPORIZADORES DE MANUTENÇÃO. Pedido: "Sobre as janelas e telas do app, verifique se ao abri-las coisas desnecessárias
     ficam rodando de modo a travar a rolagem e o mover (no caso de janelas). Aplique as otimizações a respeito do que encontrar."
     Medido (arquivos de passos do usuário + bancada com a CPU 4× mais lenta, mapa VAZIO, 3D aberto e Configurações 3D abertas): os ~60
     temporizadores de manutenção da interface (verificar se uma janela está à vista, reposicionar botões, enfeitar campos de cor, sincronizar
     rampas…) somavam ~570 ms a cada 2 s — 29 % do tempo da página — contra 270 ms do próprio desenho do 3D; no PC do usuário, até 100–270 ms
     cada um (selo-resolucao-3d, campos-cor-359, porta-mola, telas-cheias-368…). Quase todos perguntam ao navegador onde algo está na tela
     (getBoundingClientRect, offsetParent, getComputedStyle) e cada pergunta obriga a refazer o layout da janela aberta (5.600 nós).
     Agora cada temporizador de manutenção tem um orçamento: o tempo que ele gastou (média móvel) define o intervalo mínimo até a próxima
     vez — no máximo ~0,5 % do tempo para cada um (um que gasta 1 ms roda no máximo a cada 0,2 s; um de 10 ms, a cada 2 s; teto de 4 s).
     Logo depois de um clique, tecla ou mudança de campo, todos rodam na vez normal (a interface responde na hora). O desenho (2D e 3D), o
     gravador de passos e os vigias de travamento/gravação nunca esperam. Desligável: Configurações › ⏸️ Sistemas em segundo plano ›
     "⏱️ Orçamento" (localStorage orcamentoFundo374 = '0'). */
  const ORC374 = { lig: true, parcela: 0.005, teto: 4000, adiados: 0 };
  try { ORC374.lig = localStorage.getItem('orcamentoFundo374') !== '0'; } catch (e) { /* ignora */ }
  let ultAcao374 = 0;
  /* [378ª] a tecla segurada repete (andar com W) e contava como "ação" a cada repetição: todos os temporizadores de manutenção rodavam sem
     orçamento justamente enquanto a pessoa andava pelo cenário. Repetição e teclas de andar não contam mais. */
  const ANDAR378 = /^(w|a|s|d|q|e|z|c|shift|control|alt| |arrow(up|down|left|right))$/i;
  const andando378 = (e) => e.type === 'keydown' && (e.repeat || (ANDAR378.test(e.key || '') && !(e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName || '')) && noDesenho3d()));
  ['pointerdown', 'keydown', 'change', 'input'].forEach((ev) => window.addEventListener(ev, (e) => { if (andando378(e)) return; ultAcao374 = performance.now(); }, { capture: true, passive: true }));
  /* [378ª] ORÇAMENTO DE TODOS JUNTOS com o 3D aberto e o quadro lento. Pedido: "pesquise sobre as melhores técnicas para otimizar e tornar fluido (sem
     travadinhas) a experiência". Medido (mapa grande, desenho por software): cada temporizador respeitava a sua parcela de 0,5 %, mas são mais
     de 200 — juntos tomavam ~8 a 12 % do tempo, em rajadas de 20 a 60 ms no meio de um quadro. Agora, com o 3D na tela e o quadro acima de
     ~45 ms, a manutenção divide 45 ms por segundo (15 ms enquanto a câmera se move); quem não coube espera a vez (no máximo ~6 s). */
  const TOT378 = { lig: true, saldo: 45, t: 0, adiados: 0, parado: 45, movendo: 15, espera: 6000 };
  try { TOT378.lig = localStorage.getItem('orcamentoTotal378') !== '0'; } catch (e) { /* ignora */ }
  function noDesenho3d() { const V = window.View3D, E = V && V._engine; return !!(E && E._ms378 && E._mv378 && V._container && V._container.isConnected && V._running); }
  function semSaldo378(t, ult) {
    if (!TOT378.lig || !noDesenho3d()) return false; const E = window.View3D._engine; if (!(E._ms378 > 45) || t - ultAcao374 < 700) return false;
    const taxa = t - E._mv378.t < 400 ? TOT378.movendo : TOT378.parado; TOT378.saldo = Math.min(taxa, TOT378.saldo + (t - TOT378.t) / 1000 * taxa); TOT378.t = t;
    if (TOT378.saldo > 0 || t - ult > TOT378.espera) return false; TOT378.adiados++; return true;
  }
  window.OrcamentoTotal378 = TOT378;
  /* [378ª] js/repouso-378.js: um relógio só para todos, limite para a soma e repouso. Descansam só os montadores da interface e os medidores que
     não estão tocando nada: o que anda sozinho na tela (tour, roteiro, filme, avisos, personagem, teclas) fica no ritmo próprio. */
  const NAO_DESCANSA378 = /tour|roteiro|reproducao|animacao|filme|cinema|apresenta|como-renderiza|demonstra|notif|teclas|personagem|mascote|gravador|grava|hud|desempenho-auto|adaptativo|otimizador|selo-resolucao|perf\.js|minimapa|clima|chuva/;
  window.setInterval = function (fn, ms) {
    if (typeof fn !== 'function') return SI.apply(window, arguments);
    const arq = arquivoDaPilha(), f = fichaDe(arq); f.iv++;
    const args = Array.prototype.slice.call(arguments, 2);
    const podeEsperar = lig370 && !NUNCA_ESPERA370.test(String(arq || '')); let ult = 0, prox = 0, ema = 0;
    if (podeEsperar && ms >= 100 && window.Repouso378 && Repouso378.ligado()) {
      return Repouso378.agendar(function () { if (f.sis && desligado(f.sis)) { f.poupados++; return; } f.disparos++; fn.apply(window, args); }, ms, { f, desc: (f.sis === 'interface' || f.sis === 'medidores') && !NAO_DESCANSA378.test(String(arq || '')) });
    }
    return SI.call(window, function () {
      if (f.sis && desligado(f.sis)) { f.poupados++; return; }
      if (podeEsperar) {
        const t = performance.now(); if (t - ultRol370 < 300 && t - ult < 1500) { R370.adiados++; return; }
        if (ORC374.lig && t < prox && !(ultAcao374 > ult)) { ORC374.adiados++; f.orcAdiados = (f.orcAdiados || 0) + 1; return; }
        if (semSaldo378(t, ult)) return;
        ult = t;
        f.disparos++; const r = fn.apply(this, args);
        const d = performance.now() - t; TOT378.saldo = Math.max(-60, TOT378.saldo - d); ema = ema ? ema * 0.7 + d * 0.3 : d; f.msMedio = ema;
        if (ORC374.lig) { const per = Math.min(ORC374.teto, ema / ORC374.parcela); prox = t + (per > (ms || 0) ? per - 2 : 0); f.periodo = Math.max(ms || 0, Math.round(per)); }
        return r;
      }
      f.disparos++; return fn.apply(this, args);
    }, ms);
  };
  window.OrcamentoFundo374 = ORC374;
  window.RolagemLivre370 = R370; R370.ult = () => ultRol370; R370.lig = lig370;
  /* ── requestAnimationFrame: com o sistema desligado, o laço fica estacionado até religar ── */
  const arqDaFn = new WeakMap(), estacionados = new Map(); let idFalso = -1, amostraRaf = 0, offT = 0, offV = false;
  const algumOffCache = () => { const t = Date.now(); if (t - offT > 500) { offT = t; try { const o = offs(); offV = false; for (const k in o) if (o[k]) { offV = true; break; } } catch (e) { offV = false; } } return offV; };
  window.requestAnimationFrame = function (fn) {
    if (typeof fn !== 'function') return RAF.call(window, fn);
    /* [365ª, lote 10] travadas cíclicas: a maioria dos laços cria uma função nova a cada quadro ((t) => this._loop(t)), então o WeakMap nunca
       acertava e a pilha (new Error().stack) era montada em TODO quadro de TODO laço — texto e memória jogados fora a cada quadro. Com nenhum
       sistema desligado não há o que estacionar: só 1 em cada 64 pedidos é atribuído (a contagem por arquivo continua, por amostragem). */
    if (!algumOffCache()) { if ((++amostraRaf & 63) !== 0) return RAF.call(window, fn); }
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
    offLocal = off; offT = 0; soltarEstacionados(); aviso();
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
      + SISTEMAS.map((x) => { const r = R[x.id]; return '<label class="radio-opt" style="margin-top:4px"><input type="checkbox" data-sp="' + x.id + '"' + (o[x.id] ? '' : ' checked') + '><span><span class="t">' + esc(x.nome) + '</span> <span class="d">— ' + r.arquivos + ' arquivo(s), ' + r.iv + ' temporizador(es)' + (r.raf ? ', laço de quadros' : '') + (x.sem ? '<br><span class="d" style="color:#fbbf24">Desligado: ' + esc(x.sem) + '.</span>' : '') + (r.poupados ? ' · ' + r.poupados.toLocaleString('pt-BR') + ' chamadas poupadas' : '') + '</span><br><span class="d">' + esc(x.desc) + '</span></span></label>'; }).join('')
      + '<label class="radio-opt" style="margin-top:8px"><input type="checkbox" data-sp="orc374"' + (ORC374.lig ? ' checked' : '') + '><span><span class="t">⏱️ Orçamento dos temporizadores de manutenção</span><br><span class="d">Cada vigia da interface (posição de botões e janelas, campos, sincronias) espera mais quanto mais tempo gasta — no máximo ~0,5 % do tempo para cada um; logo depois de um clique ou tecla todos rodam na hora. ' + ORC374.adiados + ' vezes adiadas até agora.</span></span></label>'
      + (window.Repouso378 ? '<label class="radio-opt" style="margin-top:8px"><input type="checkbox" data-sp="rep378"' + (Repouso378.ligado() ? ' checked' : '') + '><span><span class="t">🌙 Relógio único e repouso</span><br><span class="d">' + Repouso378.quantos() + ' temporizadores vencem juntos, em fatias de até 8 ms, e os montadores da interface somados gastam no máximo 6 % do tempo. Depois de 4 s sem nenhum gesto eles só conferem a cada 1,5 s; o primeiro gesto devolve o ritmo normal na hora. Desligar vale para os temporizadores criados depois de recarregar a página.</span></span></label>' : '')
      + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px"><button type="button" class="btn secondary sm" data-sp-a="lista">📋 Lista detalhada (por arquivo)</button><button type="button" class="btn secondary sm" data-sp-a="ligar">Ligar todos</button></div><div class="sp349-lista" style="display:none;margin-top:8px;max-height:260px;overflow:auto;font-size:12px"></div>';
  }
  function listaDetalhada() {
    const linhas = [...porArq.values()].filter((f) => f.iv || f.raf || f.disparos || f.poupados).sort((a, b) => (a.sis || 'zz').localeCompare(b.sis || 'zz') || a.arq.localeCompare(b.arq));
    const nome = (id) => { const s = SISTEMAS.find((x) => x.id === id); return s ? s.nome : '🖌️ desenho e base (nunca param)'; };
    return '<table style="width:100%;border-collapse:collapse"><tr><th style="text-align:left">Sistema</th><th style="text-align:left">Arquivo</th><th>Temporiz.</th><th>Disparos</th><th>Poupados</th><th>Quadros</th><th title="tempo médio de cada disparo e intervalo efetivo com o orçamento">ms / período</th></tr>'
      + linhas.map((f) => '<tr><td>' + esc(nome(f.sis)) + '</td><td>' + esc(f.arq) + '</td><td style="text-align:right">' + f.iv + '</td><td style="text-align:right">' + f.disparos + '</td><td style="text-align:right">' + f.poupados + '</td><td style="text-align:right">' + f.raf + '</td><td style="text-align:right">' + (f.msMedio != null ? f.msMedio.toFixed(1) + ' ms / ' + (f.periodo || '—') + ' ms' : '') + '</td></tr>').join('') + '</table>';
  }
  function montarSecao() {
    const sheet = document.querySelector('.mapconfig-sheet'); if (!sheet || document.getElementById('mc-sp349')) return;
    const ref = sheet.querySelector(':scope > .mapconfig-section'); if (!ref) return;
    const s = document.createElement('div'); s.className = 'mapconfig-section'; s.id = 'mc-sp349';
    s.innerHTML = '<h4>⏸️ Sistemas em segundo plano</h4><span class="d" style="display:block;margin-bottom:4px">O que roda sozinho enquanto o app está aberto, mesmo com o mapa parado. Desmarque para desligar por completo (vale na hora e fica guardado); o desenho do cenário, no 2D e no 3D, nunca é desligado. Em amarelo, o que deixa de funcionar com cada um desligado. <b>"N arquivo(s), N temporizador(es)"</b> conta o que foi ligado <b>nesta sessão</b>, desde que a página abriu: "0" quer dizer que nada daquele sistema rodou até agora (ex.: nenhum PC ligado ainda) — não que ele nunca roda; os números sobem quando o recurso é usado.</span><div class="sp349-corpo"></div>';
    ref.parentNode.insertBefore(s, ref);
    s.addEventListener('change', (e) => { const i = e.target, k = i.dataset && i.dataset.sp; if (!k) return; if (k === 'orc374') { ORC374.lig = !!i.checked; try { localStorage.setItem('orcamentoFundo374', i.checked ? '1' : '0'); } catch (er) { /* ignora */ } desenharSecao(); return; } if (k === 'rep378') { Repouso378.ligar(i.checked); desenharSecao(); return; } if (k === 'tudo') soDesenhar(i.checked); else definir(k, i.checked); desenharSecao(); });
    s.addEventListener('click', (e) => { const b = e.target.closest('[data-sp-a]'); if (!b) return; if (b.dataset.spA === 'ligar') { soDesenhar(false); desenharSecao(); } else { const l = s.querySelector('.sp349-lista'); const abre = l.style.display === 'none'; l.style.display = abre ? '' : 'none'; if (abre) l.innerHTML = listaDetalhada(); } });
    desenharSecao();
  }
  SI.call(window, () => { try { montarSecao(); aviso(); soltarEstacionados(); } catch (e) { /* ignora */ } }, 800);
  window.SegundoPlano349 = { SISTEMAS, definir, soDesenhar, desligado, resumo, lista: () => [...porArq.values()].map((f) => Object.assign({}, f)), ligado: (sis) => !desligado(sis), _porArq: porArq };
})();
