/* =====================================================================================================================
 * js/objetos/paroquia-365.js — [365ª rodada, lote 5] TOCAR O SINO DA PARÓQUIA (window.SinoParoquia365)
 *
 * Pedido: "Deve ser possível tocar o sino, a corda do sino deve passar pela abertura e não passar por dentro do chão da parte de cima da torre."
 * A malha (js/objetos/objetos-362h.js) tem o sino num sub 'sino365' (eixo nos mancais, alavanca para a corda) e a corda num sub 'corda365'
 * que desce pelo furo da laje do campanário até 1 m do piso da torre. Aqui:
 *  • E apontando para a corda (de baixo, no térreo da torre) ou para o sino (no campanário) → "tocar o sino";
 *  • o sino balança no eixo (pêndulo amortecido, ~1,9 s de período), a corda sobe e desce junto com a ponta da alavanca;
 *  • cada vez que o sino passa pelo fundo do balanço o badalo bate: som sintetizado (parciais de sino: hum, fundamental, terça menor,
 *    quinta, oitava…) com decaimento longo, no Web Audio (sem arquivo de áudio, funciona em file:///);
 *  • E de novo durante o toque dá mais um impulso (como puxar a corda de novo).
 * JavaScript global puro.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.SinoParoquia365) return;
  const ATIVOS = new Map();   /* raiz (grupo do objeto) → estado do toque */
  let AC = null;
  function audio() { try { if (!AC) AC = new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); return AC; } catch (e) { return null; } }
  /** uma batida do badalo: soma de parciais com decaimento (o "hum" dura mais) */
  function badalada(vol) {
    const ac = audio(); if (!ac) return; const t = ac.currentTime, f0 = 262, out = ac.createGain(); out.gain.value = Math.max(0.05, Math.min(1, vol)) * 0.32; out.connect(ac.destination);
    [[0.5, 1.0, 6], [1, 0.8, 4.5], [1.19, 0.55, 3.2], [1.5, 0.4, 2.6], [2, 0.45, 2.2], [2.52, 0.22, 1.5], [3.0, 0.18, 1.1], [4.07, 0.1, 0.7]].forEach(([r, a, d]) => {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f0 * r * (1 + (Math.random() - 0.5) * 0.002);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(a, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + d + 0.05);
    });
  }
  function partes(raiz) { let sino = null, corda = null; raiz.traverse((n) => { const p = n.userData && n.userData.parte; if (p === 'sino365') sino = n; else if (p === 'corda365') corda = n; }); return { sino, corda }; }
  function soltar(eng, g, obj) { if (!g || g.userData._solta365s) return; g.userData._solta365s = true; try { if (window.Assador && Assador.soltarNo354) Assador.soltarNo354(eng, g, obj); } catch (e) { /* ignora */ } }
  function tocar(view, raiz, obj) {
    const eng = view && view._engine; if (!raiz) return false; const { sino, corda } = partes(raiz); if (!sino) return false;
    soltar(eng, sino, obj); if (corda) soltar(eng, corda, obj);
    let st = ATIVOS.get(raiz);
    if (!st) { st = { sino, corda, rx0: sino.rotation.x, y0: corda ? corda.position.y : 0, th: 0, w: 0, ult: performance.now(), lado: 0 }; ATIVOS.set(raiz, st); }
    st.w += st.th >= 0 ? 1.6 : -1.6;   /* puxão: soma velocidade angular no sentido do balanço */
    if (!tocar._loop) { tocar._loop = true; requestAnimationFrame(passo); }
    return true;
  }
  const W0 = 2 * Math.PI / 1.9, AMORT = 0.32, LEV = 0.5;
  function passo(t) {
    ATIVOS.forEach((st, raiz) => {
      const dt = Math.min(0.05, (t - st.ult) / 1000); st.ult = t; if (dt <= 0) return;
      st.w += (-W0 * W0 * Math.sin(st.th) - AMORT * st.w) * dt; st.th += st.w * dt; st.th = Math.max(-1.2, Math.min(1.2, st.th));
      st.sino.rotation.x = st.rx0 + st.th;
      if (st.corda) st.corda.position.y = st.y0 - LEV * Math.sin(st.th);   /* a corda acompanha a ponta da alavanca (sobe/desce) */
      const lado = Math.sign(st.th); if (lado && st.lado && lado !== st.lado && Math.abs(st.w) > 0.45) { if (window.Acess376) Acess376.som(st.sino, { rotulo: 'sino da igreja', cat: 'instrumentos', alcance: 80 }); badalada(Math.abs(st.w) / 3); }   /* passou pelo fundo: o badalo bate */
      if (lado) st.lado = lado;
      if (Math.abs(st.th) < 0.004 && Math.abs(st.w) < 0.01) { st.sino.rotation.x = st.rx0; if (st.corda) st.corda.position.y = st.y0; ATIVOS.delete(raiz); }
      if (!raiz.parent) ATIVOS.delete(raiz);
    });
    if (ATIVOS.size) requestAnimationFrame(passo); else tocar._loop = false;
  }
  (function registrar() {
    const I = window.Interacao; if (!I || !I.registrar) { setTimeout(registrar, 700); return; } if (I._sino365) return; I._sino365 = true;
    I.registrar({ id: 'sino365', prioridade: 26, alvo(m, view) {
      if (!m || !(m.parte === 'sino365' || m.parte === 'corda365') || !m.raiz) return null;
      return { rotulo: m.parte === 'corda365' ? 'puxar a corda (tocar o sino)' : 'tocar o sino', executar: () => tocar(view || window.View3D, m.raiz, m.obj) };
    } });
  })();
  window.SinoParoquia365 = { tocar, badalada, partes, ATIVOS };
})();
