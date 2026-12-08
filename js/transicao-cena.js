/* ============================================================================================================================================
 * js/transicao-cena.js — [347ª rodada] REMONTAR A CENA 3D SEM TRANCO VISÍVEL (window.TransicaoCena347)
 *
 * Pedido literal: "Ao alterar alguma configuração que remonte a cena, pesquise métodos de fazer essa transição, sem travadas ou gargalos,
 * mesmo que momentâneos."
 *
 * Causa: mudar uma configuração que só vale remontando a cena (tipo de chão, sombras, luminárias, texturas…) chama View3D._rebuildScene →
 *   Engine3D.setScene, que refaz paredes/objetos de uma vez na thread principal; no 1º quadro seguinte o three.js ainda COMPILA na hora os
 *   shaders dos materiais novos (o pior tranco, de dezenas a centenas de ms). Mudar várias opções seguidas remontava a cena várias vezes.
 *
 * O que faz (técnicas pesquisadas — ver assets/pesquisas, nota da 347ª):
 *   1. JUNTAR: pedidos de remontagem que chegam enquanto outra está em andamento viram UMA remontagem só, logo depois (as opções se somam).
 *   2. QUADRO CONGELADO + ESMAECER: na remontagem causada por uma configuração, o último quadro desenhado é copiado para uma camada por cima
 *      do 3D; a cena nova é montada por baixo e a camada se desfaz com transição de opacidade CSS — animada pelo compositor do navegador,
 *      fluida mesmo enquanto o JavaScript está ocupado (o tranco não aparece como imagem engasgada).
 *   3. SHADERS EM SEGUNDO PLANO: enquanto a camada está por cima, o motor não desenha; os shaders da cena nova são compilados com
 *      renderer.compileAsync (KHR_parallel_shader_compile: a compilação corre em paralelo, no driver), então o 1º quadro já não compila
 *      nada. Limite de 2,5 s (se o navegador não tiver compilação paralela, segue normal).
 *   Configurações 3D › "Transição suave ao remontar a cena" (transicaoSuave347, padrão ligado) desliga 2 e 3.
 *
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.TransicaoCena347) return;
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const ligada = () => cfg().transicaoSuave347 !== false;
  let ultimaCfg = 0, cfgDaJanela = false, stats = { juntadas: 0, transicoes: 0, ultimaMs: 0, compilou: false };
  const quadro = () => new Promise((ok) => requestAnimationFrame(() => ok()));

  /* [347ª] compileAsync do three r160 chama program.isReady() sem conferir se o material ganhou programa (alguns não ganham: invisíveis,
   * substituídos) e o erro estoura num setTimeout interno. Versão segura: compile() pede os programas (com KHR_parallel_shader_compile o
   * driver compila em paralelo) e aqui só se espera, com checagem, até ficarem prontos (ou o limite). */
  function compilarSeguro(R, obj, cam, cena, limite) {
    return new Promise((ok) => {
      let mats = null; try { mats = R.compile(obj, cam, cena || null); } catch (e) { ok(false); return; }
      const lista = []; if (mats && mats.forEach) mats.forEach((m) => lista.push(m));
      const t0 = performance.now(), fim = limite || 2500;
      const olha = () => {
        let pronto = true;
        for (let i = 0; i < lista.length && pronto; i++) { let pr = null; try { pr = R.properties.get(lista[i]).currentProgram; } catch (e) { pr = null; } if (pr && typeof pr.isReady === 'function') { try { if (!pr.isReady()) pronto = false; } catch (e) { /* ignora */ } } }
        if (pronto || performance.now() - t0 > fim) ok(pronto); else setTimeout(olha, 16);
      };
      olha();
    });
  }
  /* renderer: pausa (não desenha a cena enquanto a camada cobre) e cópia do último quadro, logo depois de desenhar */
  function prepararRenderer(E) {
    const R = E && E.renderer; if (!R || R._tc347) return R; R._tc347 = true;
    const r0 = R.render; R._r0347 = r0;
    R.render = function (s, c) {
      if (E._pausa347 && s === E.scene) return;
      r0.call(this, s, c);
      if (E._capt347 && s === E.scene) { const f = E._capt347; E._capt347 = null; try { f(); } catch (e) { /* ignora */ } }
    };
    return R;
  }
  function capturar(E) {
    return new Promise((ok) => {
      const R = prepararRenderer(E); if (!R) { ok(null); return; }
      const vis = visivel(E); if (E._displayCtx && vis && vis.width > 1) { const c = document.createElement('canvas'); c.width = vis.width; c.height = vis.height; try { c.getContext('2d').drawImage(vis, 0, 0); ok(c); } catch (e) { ok(null); } return; }   /* canvas 2D de exibição: guarda o último quadro */
      const cv = R.domElement, copiar = () => { try { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; c.getContext('2d').drawImage(cv, 0, 0); return c; } catch (e) { return null; } };
      /* o motor só desenha quando algo muda: sem quadro em ~2 quadros, desenha uma vez aqui e copia na mesma hora (antes de o navegador limpar) */
      const t = setTimeout(() => { E._capt347 = null; const cam = E.camera3 || E.camera; try { if (E.scene && cam) { R._r0347.call(R, E.scene, cam); ok(copiar()); return; } } catch (e) { /* ignora */ } ok(null); }, 40);
      E._capt347 = () => { clearTimeout(t); ok(copiar()); };
    });
  }
  /* o canvas que aparece na tela: o motor desenha num renderer fora da tela e copia o quadro para um canvas 2D (engine.canvas) */
  const visivel = (E) => (E.canvas && E.canvas.isConnected ? E.canvas : E.renderer && E.renderer.domElement);
  function cobrir(E, img) {
    const cv = visivel(E), pai = cv.parentElement; if (!pai || !img) return null;
    if (getComputedStyle(pai).position === 'static') pai.style.position = 'relative';
    img.className = 'tc347'; img.setAttribute('aria-hidden', 'true');
    img.style.cssText = 'position:absolute;left:' + cv.offsetLeft + 'px;top:' + cv.offsetTop + 'px;width:' + cv.clientWidth + 'px;height:' + cv.clientHeight + 'px;pointer-events:none;z-index:5;opacity:1;transition:opacity .28s ease;will-change:opacity';
    pai.appendChild(img); return img;
  }
  function descobrir(img) { if (!img) return; requestAnimationFrame(() => { img.style.opacity = '0'; setTimeout(() => img.remove(), 340); }); }

  function instalar() {
    const V = window.View3D, MC = window.MapConfig; if (!V || typeof V._rebuildScene !== 'function' || !MC || !MC.set) return false;
    if (V._rebuildScene._tc347) return true;
    if (!MC.set._tc347) { const s0 = MC.set; MC.set = function () { ultimaCfg = performance.now(); cfgDaJanela = (() => { const el = document.querySelector('.mapconfig-sheet'); return !!(el && el.getClientRects().length); })(); return s0.apply(this, arguments); }; MC.set._tc347 = true; }
    const r0 = V._rebuildScene;
    let emAndamento = null, fila = null, filaOpts = null;
    /* [348ª] "ao estar de frente para uma porta e abri-la [...] está acontecendo de a porta ficar com dois frames armazenados de modo que parece
     * ser duas portas. [...] isso está acontecendo ao mudar um objeto de posição também." CAUSA: a remontagem com quadro congelado valia para
     * QUALQUER _rebuildScene feito até 1,5 s depois de um MapConfig.set — abrir porta/mover objeto também gravam configurações (posição, estado)
     * e a atualização incremental (que nem remonta a cena) ganhava o quadro congelado por cima: a porta/objeto antigo ficava "preso" na imagem
     * enquanto o de verdade se mexia por baixo. Agora: (1) só conta mudança feita com a janela de Configurações aberta; (2) a camada só entra
     * se a cena for de fato remontada inteira (Engine3D.setScene); atualização incremental nunca congela; (3) espera dos shaders até 1,2 s. */
    const rodar = async function (opts) {
      const E = this._engine, porCfg = performance.now() - ultimaCfg < 1500 && cfgDaJanela, suave = ligada() && porCfg && E && E._ready && E.renderer && !document.hidden;
      if (!suave) return r0.call(this, opts);
      const t0 = performance.now(); let capa = null;
      const P = Object.getPrototypeOf(E), ss0 = E.setScene;
      /* a camada só entra quando a cena é remontada inteira (o canvas 2D de exibição ainda tem o último quadro) */
      E.setScene = function () { if (!capa) { try { const vis = visivel(E); if (E._displayCtx && vis && vis.width > 1) { const c = document.createElement('canvas'); c.width = vis.width; c.height = vis.height; c.getContext('2d').drawImage(vis, 0, 0); capa = cobrir(E, c); if (capa) E._pausa347 = true; } } catch (e) { capa = null; } } return (ss0 || P.setScene).apply(this, arguments); };
      try { return await r0.call(this, opts); }
      finally {
        if (ss0 && Object.prototype.hasOwnProperty.call(E, 'setScene')) { if (E.setScene !== ss0) delete E.setScene; } else delete E.setScene;
        try {
          const E2 = this._engine || E, R = prepararRenderer(E2), cam = E2 && (E2.camera3 || E2.camera);
          if (capa && R && R.compile && E2.scene && cam) { stats.compilou = await compilarSeguro(R, E2.scene, cam, null, 1200); }
        } catch (e) { /* ignora */ }
        if (E) E._pausa347 = false; const E2 = this._engine; if (E2 && E2 !== E) E2._pausa347 = false;
        if (capa) { await quadro(); await quadro(); descobrir(capa); }
        stats.transicoes += capa ? 1 : 0; stats.ultimaMs = Math.round(performance.now() - t0);
      }
    };
    V._rebuildScene = function (opts) {
      if (emAndamento) {   /* 1. juntar: só uma remontagem na fila, com as opções somadas */
        stats.juntadas++; filaOpts = Object.assign({}, filaOpts || {}, opts || {}); if (filaOpts.completo || (opts && opts.completo)) filaOpts.completo = true;
        if (!fila) fila = emAndamento.catch(() => {}).then(() => { const o = filaOpts; fila = null; filaOpts = null; return V._rebuildScene(o); });
        return fila;
      }
      const p = emAndamento = rodar.call(this, opts);
      p.catch(() => {}).then(() => { if (emAndamento === p) emAndamento = null; });
      return p;
    };
    Object.assign(V._rebuildScene, r0); V._rebuildScene._tc347 = true;   /* mantém as marcas dos outros envoltórios (_inc296…) */
    return true;
  }
  let n = 0; const iv = setInterval(() => { if (instalar() || ++n > 400) clearInterval(iv); }, 300);

  /* opção nas Configurações 3D (logo abaixo do botão Planta) */
  setInterval(() => {
    const ref = document.getElementById('mc-planta347') || document.getElementById('mc-ver-tudo346'); if (!ref || document.getElementById('mc-transicao347')) return;
    const l = document.createElement('label'); l.className = 'radio-opt'; l.style.marginTop = '6px';
    l.innerHTML = '<input type="checkbox" id="mc-transicao347"' + (ligada() ? ' checked' : '') + '><span><span class="t">Transição suave ao remontar a cena (padrão)</span><br><span class="d">Ao mudar uma configuração que remonta o 3D, o último quadro fica na tela e se desfaz suavemente enquanto a cena nova é montada e os shaders são compilados em segundo plano — sem engasgo visível.</span></span>';
    const lab = ref.closest('label'); lab.parentNode.insertBefore(l, lab.nextSibling);
    l.querySelector('input').addEventListener('change', (e) => { try { MapConfig.set({ transicaoSuave347: e.target.checked }); } catch (er) { /* ignora */ } });
  }, 900);
  window.TransicaoCena347 = { instalar, stats: () => Object.assign({}, stats) };
})();
