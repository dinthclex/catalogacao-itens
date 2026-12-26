/* js/repouso-378.js — [378ª rodada] O APP PARADO FICA PARADO (window.Repouso378)
 *
 * Pedido (verbatim): "Faça múltiplos testes no app, abra janelas, clique nos botões, meça gargalos, rolagem de página, dificuldade na rolagem de
 * página, por conta de outras coisas sendo processadas desnecessariamente."
 *
 * O QUE A MEDIÇÃO MOSTROU (app aberto na tela Caixa, sem mexer em nada, 5 s):
 *   • 7 laços de quadro (requestAnimationFrame) que nunca paravam: gravador de passos, HUD desligado, F8, robôs programados (sem nenhum robô),
 *     otimizador de FPS, faixa de informações e o deslizar dos textos do cabeçalho. Cada volta obriga o navegador a preparar um quadro da
 *     página inteira, 60 vezes por segundo, mesmo sem nada mudar.
 *   • 3.500 disparos de temporizador (~700 por segundo, 350 origens). Cada um é barato, mas acorda o processador; e, numa tela com muitos
 *     elementos ("Acessar modelos", 80 mil nós), cada um procura na página inteira: 2,7 s de trabalho em 5 s. O limite da 374ª era POR
 *     temporizador (0,5 % cada um), então a soma de 200 deles passava de 50 %.
 *   • Segurar uma tecla (andar no Ver em 3D) contava como "a pessoa acabou de agir" a cada repetição da tecla, e isso desligava o limite de todos
 *     os temporizadores justamente enquanto se andava.
 *
 * O QUE ESTE ARQUIVO FAZ (carregado antes de js/segundo-plano.js, que lhe entrega os temporizadores)
 *   • UM RELÓGIO SÓ: os temporizadores de 100 ms ou mais passam a vencer juntos, numa grade de 50 ms, em vez de cada um acordar a página sozinho.
 *     Rodam em fatias de no máximo 8 ms e cedem a vez a um clique, tecla ou rolagem que esteja esperando.
 *   • UM LIMITE PARA A SOMA: os montadores da interface, juntos, gastam no máximo ~6 % do tempo (3 % em repouso). Logo depois de um clique, tecla ou
 *     mudança de campo eles ganham prioridade por 1,2 s, para a tela responder na hora.
 *   • REPOUSO: 4 s sem nenhum gesto e sem janela nova na página, os montadores da interface passam a conferir a cada 1,5 s. O primeiro gesto
 *     devolve o ritmo normal na hora. Objetos, clima, PCs, scripts, tours, gravação e o desenho não entram no repouso.
 *   • 3D LENTO NA TELA: com o quadro acima de ~45 ms, os montadores da interface dividem 45 ms por segundo com a câmera parada e 15 ms enquanto ela se
 *     move (os valores de js/segundo-plano.js, OrcamentoTotal378): a manutenção não cai no meio do quadro de quem está andando.
 *   • LAÇO COM CONDIÇÃO: Repouso378.laco(nome, fn, quando) roda fn a cada quadro só enquanto quando() disser que há o que fazer.
 * Desligar: Configurações › ⏸️ Sistemas em segundo plano › "Relógio único e repouso" (localStorage repouso378 = '0').
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Repouso378) return;
  const SI = window.setInterval, CI = window.clearInterval, ST = window.setTimeout, CT = window.clearTimeout, RAF = window.requestAnimationFrame;
  if (!SI || !RAF) return;
  const agora = () => performance.now();
  const P = { grade: 50, gradeRepouso: 500, fatia: 8, parcela: 0.06, parcelaRepouso: 0.03, parcelaAcao: 0.6, espera: 4000, lento: 1500, cadaUm: 0.005, teto: 4000, divida: 60 };
  let lig = true; try { lig = localStorage.getItem('repouso378') !== '0'; } catch (e) { /* ignora */ }
  const BASE = 1.5e9; let prox = BASE;
  const T = new Map();                                   /* id → { fn, ms, prox, ult, ema, desc, f } */
  const est = { voltas: 0, rodados: 0, adiados: 0, fatiasCheias: 0, msGastos: 0, desde: 0 };
  let ultGesto = 0, ultAcao = 0, ultRolagem = 0, prontoEm = 0, tId = 0, tQuando = 0, credito = 40, ultVolta = 0, dormia = false;

  /* ───────── gestos ───────── */
  const ANDAR = /^(KeyW|KeyA|KeyS|KeyD|KeyQ|KeyE|Arrow(Up|Down|Left|Right)|Shift(Left|Right)|Space|ControlLeft)$/;
  const digitando = () => { const a = document.activeElement; return !!(a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)); };
  const esperam = [];
  function gesto(acao) { const t = agora(); ultGesto = t; if (acao) ultAcao = t; if (esperam.length) esperam.splice(0).forEach((f) => { try { f(); } catch (e) { /* ignora */ } }); if (dormia || acao) acordar(acao); }
  /** um laço de desenho que não tem o que desenhar: confere de novo no próximo gesto ou em ms, em vez de 60× por segundo. Até 1,5 s depois do
   *  último gesto continua quadro a quadro. sempre = nem esse 1,5 s (a tela está coberta: não há o que mostrar) */
  function quadroPreguicoso(passo, ms, sempre) {
    if (!lig || (!sempre && agora() - ultGesto < 1500)) { window.requestAnimationFrame(passo); return; }
    let foi = false, t = 0; const ir = () => { if (foi) return; foi = true; CT.call(window, t); const i = esperam.indexOf(ir); if (i >= 0) esperam.splice(i, 1); window.requestAnimationFrame(passo); };
    if (!sempre) esperam.push(ir); t = ST.call(window, ir, ms || 120);
  }
  /** andar no 3D (tecla repetida, ou W A S D com o 3D na tela) é gesto, mas não é "ação" que pede a interface toda conferida de novo */
  window.addEventListener('keydown', (e) => { const V = window.View3D, anda = e.repeat || (V && V._running && ANDAR.test(e.code) && !digitando()); gesto(!anda); }, { capture: true, passive: true });
  ['pointerdown', 'change', 'input', 'drop', 'paste'].forEach((ev) => window.addEventListener(ev, () => gesto(true), { capture: true, passive: true }));
  ['pointerup', 'keyup', 'focusin', 'resize', 'popstate', 'hashchange'].forEach((ev) => window.addEventListener(ev, () => gesto(false), { capture: true, passive: true }));
  ['wheel', 'touchmove', 'scroll'].forEach((ev) => window.addEventListener(ev, () => { ultRolagem = agora(); gesto(false); }, { capture: true, passive: true }));
  let ultMexe = 0; window.addEventListener('pointermove', () => { const t = agora(); if (t - ultMexe < 200 && !esperam.length) return; ultMexe = t; gesto(false); }, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) gesto(true); });
  /* janela ou tela nova na página também desperta (algo que abriu sozinho: aviso, carga que terminou) */
  const mo = window.MutationObserver ? new MutationObserver((L) => { for (const m of L) for (const n of m.addedNodes) if (n.nodeType === 1 && !/^(SCRIPT|STYLE|LINK)$/.test(n.tagName) && !/toast/i.test(String(n.id) + String(n.className))) { gesto(true); return; } }) : null;
  const observar = () => { if (!mo || !document.body) return; mo.observe(document.body, { childList: true }); const v = document.getElementById('view'); if (v) mo.observe(v, { childList: true }); };
  if (document.body) observar(); else document.addEventListener('DOMContentLoaded', observar);
  const repouso = (t) => lig && prontoEm > 0 && (t || agora()) - Math.max(ultGesto, prontoEm) > P.espera;
  /* na abertura os módulos se encaixam uns nos outros por temporizadores curtos: o repouso e o limite da soma só valem depois dela */
  window.addEventListener('load', () => { prontoEm = agora() + 12000; });

  /* ───────── o relógio ───────── */
  const grade = (t, g) => Math.ceil(t / g) * g;
  function periodo(x, t) { const orc = window.OrcamentoFundo374, c = orc && orc.lig === false ? 0 : Math.min(P.teto, (x.ema || 0) / P.cadaUm); return Math.max(x.ms, x.livre ? 0 : c, x.desc && repouso(t) ? P.lento : 0); }
  function marcar(quando) {
    const t = agora(), q = Math.max(quando, t); if (tId && tQuando <= q + 1) return;
    if (tId) CT.call(window, tId); tQuando = q; tId = ST.call(window, volta, Math.max(0, q - t));
  }
  function proximo() { let m = Infinity; T.forEach((x) => { if (x.prox < m) m = x.prox; }); if (m < Infinity) marcar(m); }
  /** parcela do tempo com o Ver em 3D na tela e o quadro lento (0 = não se aplica) */
  function parcela3D(t) { const V = window.View3D, E = V && V._engine, O = window.OrcamentoTotal378; if (!O || !O.lig || !E || !V._running || !E._mv378 || !(E._ms378 > 45)) return 0; return (t - E._mv378.t < 400 ? O.movendo : O.parado) / 1000; }
  function volta() {
    tId = 0; const t0 = agora(), emAcao = t0 - ultAcao < 1200 || t0 < prontoEm || !prontoEm, rep = repouso(t0), rolando = t0 - ultRolagem < 300;
    let parc = emAcao ? P.parcelaAcao : rep ? P.parcelaRepouso : P.parcela; if (!emAcao) { const p3 = parcela3D(t0); if (p3) parc = Math.min(parc, p3); }
    credito = Math.min(emAcao ? 400 : 40, credito + (t0 - (ultVolta || t0)) * parc); ultVolta = t0; dormia = rep; est.voltas++;
    const venc = []; T.forEach((x) => { if (x.prox <= t0 + 1) venc.push(x); });
    /* quem não é da interface (objetos, clima, PCs…) vem primeiro e não espera pelo limite; entre iguais, quem está mais atrasado */
    venc.sort((a, b) => (a.desc === b.desc ? a.prox - b.prox : a.desc ? 1 : -1));
    let gasto = 0, cheio = false; const ip = navigator.scheduling && navigator.scheduling.isInputPending;
    for (let i = 0; i < venc.length; i++) {
      const x = venc[i]; if (!T.has(x.id)) continue;
      if (!x.livre && rolando && t0 - x.ult < 1500) { x.prox = grade(t0 + 120, P.grade); est.adiados++; if (window.RolagemLivre370) RolagemLivre370.adiados++; continue; }
      if (x.desc && credito - gasto <= 0) { cheio = true; est.adiados++; break; }
      const a = agora(); x.ult = a;
      try { x.fn.apply(window, x.args); } catch (e) { if (window.reportError) reportError(e); else ST.call(window, () => { throw e; }, 0); }
      const d = agora() - a; gasto += d; x.ema = x.ema ? x.ema * 0.7 + d * 0.3 : d; est.rodados++;
      const per = periodo(x, a); if (x.f) { x.f.msMedio = x.ema; x.f.periodo = Math.round(per); }
      x.prox = grade(a + per - 4, x.desc && rep ? P.gradeRepouso : P.grade);
      if (gasto > P.fatia || (ip && navigator.scheduling.isInputPending())) { cheio = i < venc.length - 1; if (cheio) est.fatiasCheias++; break; }
    }
    /* a dívida tem limite (1 s de espera no ritmo normal): numa carga pesada um só temporizador passava de 500 ms e os outros ficavam 8 s sem vez */
    credito = Math.max(-P.divida, credito - gasto); est.msGastos += gasto;
    if (cheio) marcar(agora() + (credito > 0 ? 1 : Math.min(1000, -credito / parc + 4))); else proximo();
  }
  /** desperta: quem dormia volta ao ritmo próprio; depois de uma ação, todos conferem logo */
  function acordar(acao) { dormia = false; const t = agora(); T.forEach((x) => { if (!x.desc && !acao) return; const p = x.ult + x.ms; if (p < x.prox) x.prox = Math.max(t, p); }); proximo(); }

  /**
   * agenda um temporizador repetido no relógio único. o = { desc: descansa no repouso (montador da interface), livre: nunca adiado, f: ficha, args }
   * devolve um número aceito por clearInterval/clearTimeout
   */
  function agendar(fn, ms, o) { const id = prox++, t = agora(), x = Object.assign({ id, fn, ms: +ms || 0, ult: t, ema: 0, desc: false, livre: false, args: [] }, o || {}); x.prox = grade(t + x.ms, P.grade); T.set(id, x); marcar(x.prox); return id; }
  const soltar = (id) => { if (typeof id === 'number' && id >= BASE) { T.delete(id); return true; } return false; };
  window.clearInterval = function (id) { if (!soltar(id)) CI.call(window, id); };
  window.clearTimeout = function (id) { if (!soltar(id)) CT.call(window, id); };

  /* ───────── laços de quadro com condição ───────── */
  const L = new Map();
  /** roda fn(t) a cada quadro só enquanto quando() for verdade (conferido a cada 300 ms e a cada gesto) */
  function laco(nome, fn, quando) {
    const s = { nome, vivo: false, quer: false, quadros: 0 }; L.set(nome, s);
    const q = (t) => { if (!s.quer) { s.vivo = false; return; } window.requestAnimationFrame(q); s.quadros++; try { fn(t); } catch (e) { if (window.reportError) reportError(e); } };
    s.conferir = () => { let v = false; try { v = !!quando(); } catch (e) { v = false; } s.quer = v && !document.hidden; if (s.quer && !s.vivo) { s.vivo = true; window.requestAnimationFrame(q); } return v; };
    agendar(s.conferir, 300, { livre: true }); s.conferir(); return s;
  }
  function ligar(v) { lig = !!v; try { localStorage.setItem('repouso378', v ? '1' : '0'); } catch (e) { /* ignora */ } acordar(true); }
  window.Repouso378 = { agendar, laco, quadroPreguicoso, soltar, ligar, ligado: () => lig, emRepouso: () => repouso(), ultimoGesto: () => ultGesto, ultimaAcao: () => ultAcao, acordar: () => gesto(true), est, P, lacos: L, _T: T, quantos: () => T.size };
})();
