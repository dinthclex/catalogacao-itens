/* ============================================================================================================================================
 * js/navegador-375.js — [375ª rodada, lote B] O MESMO EM QUALQUER NAVEGADOR: MEMÓRIA, HUD SEMPRE VIVO E PISOS COM TEXTURA (window.Navegador375)
 *
 * Pedido (verbatim): "Quando o HUD [...] estiver ativado, ele sempre deve ser atualizado, independente de qualquer tela do app que esteja aberta.
 * Deixei ativado o HUD [...] e entrei no 'Ver em 3D'. O HUD acabou parando de atualizar. Ao abrir o app, no navegador Mozilla Firefox, na parte de
 * RAM (da janelinha do HUD), ficou 'indisponível'. Torne esse tipo de obtenção de dado independente de navegador para todas as partes do app em
 * que isso é feita. No Firefox, os pisos não apareciam (estando as texturas habilitadas). Investigue o motivo [...] e implemente a solução. Ao
 * desativar as texturas, os pisos apareciam."
 *
 * Causas:
 *  • HUD: o laço dele só pedia o quadro seguinte DEPOIS de desenhar — um erro no desenho (por exemplo, uma medida lida enquanto o 3D ainda
 *    abria) acabava com o laço; e o vigia que o religava é um temporizador de "manutenção" (js/segundo-plano.js), que espera quando a página está
 *    ocupada e pode ser desligado em ⏸️ Sistemas em segundo plano. Agora o quadro seguinte é pedido antes (js/perf.js) e há aqui um relógio que não
 *    passa por aquele orçamento.
 *  • RAM: performance.memory só existe no Chrome/Edge/Opera. Nos outros, este arquivo o cria com uma ESTIMATIVA feita do que o app sabe que
 *    guarda (nós da página, telas de desenho, imagens, geometrias e texturas do 3D, mapa aberto). Sempre que a memória é estimada ela leva "≈" e
 *    a marca estimado = true.
 *  • Pisos: o material do piso junta vários enfeites de textura (padrão, forma, volume, textura de perto…), e cada um usa uma ou mais das 16
 *    unidades de textura que a placa garante. O Chrome no Windows traduz o programa para Direct3D e costuma aceitar; o Firefox passa por
 *    outro tradutor, com outros limites — quando recusa, o programa não liga e a malha não é desenhada, sem erro na tela (a checagem de erro
 *    do three.js fica desligada no app, para não travar). Agora cada programa novo é conferido depois de pronto: se a placa recusou, o
 *    material é trocado por um simples (a mesma imagem e cor, sem os enfeites). Sem Firefox na bancada, o efeito foi provado provocando a recusa.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.Navegador375) return;
  const MB = 1048576;
  /* ───────── memória ───────── */
  let est = null, estT = 0, nos = 0, nosT = 0;
  function estimar() {
    const t = Date.now(); if (est && t - estT < 2000) return est; estT = t; let b = 45 * MB;   /* o programa carregado (js) */
    try { if (t - nosT > 10000 || !nos) { nosT = t; nos = document.getElementsByTagName('*').length; } b += nos * 1100; } catch (e) { /* ignora */ }
    try { for (const c of document.getElementsByTagName('canvas')) b += c.width * c.height * 4; } catch (e) { /* ignora */ }
    try { for (const i of document.images) if (i.complete) b += (i.naturalWidth || 0) * (i.naturalHeight || 0) * 4; } catch (e) { /* ignora */ }
    try {
      const E = window.View3D && View3D._engine, R = E && E.renderer, i = R && R.info; if (i) {
        const vistas = new Set(); let g = 0; if (E._geoBytes375 && t - E._geoBytes375.t < 15000) g = E._geoBytes375.v; else if (E.scene) { E.scene.traverse((n) => { const q = n.geometry; if (!q || vistas.has(q)) return; vistas.add(q); for (const k in q.attributes) { const a = q.attributes[k]; if (a && a.array) g += a.array.byteLength; } if (q.index && q.index.array) g += q.index.array.byteLength; }); E._geoBytes375 = { t, v: g }; }
        b += g + (i.memory.textures || 0) * 350000;
      }
    } catch (e) { /* ignora */ }
    try { const m = (window.MapView && MapView._map) || (window.View3D && View3D._map); if (m) b += ((m.objects || []).length + (m.walls || []).length) * 2600; } catch (e) { /* ignora */ }
    const lim = Math.min(4096, Math.max(1024, ((navigator.deviceMemory || 8) * 1024) / 2)) * MB;
    est = { usedJSHeapSize: Math.round(b), totalJSHeapSize: Math.round(b * 1.15), jsHeapSizeLimit: lim, estimado: true }; return est;
  }
  const nativa = !!(window.performance && performance.memory && performance.memory.usedJSHeapSize);
  if (!nativa) { try { Object.defineProperty(performance, 'memory', { configurable: true, get: estimar }); } catch (e) { /* ignora */ } }

  /* [376ª] "certifique-se de que os valores que aparecem ali são atualizados corretamente. Pois a parte da RAM parece não variar o número."
     CAUSA (medida): numa página comum o Chrome entrega performance.memory arredondado e só o refaz de tempos em tempos (~20 min), para um site não
     medir o outro: criando 3,2 milhões de objetos em 10 s o número ficou parado em 9 MB. Só com o Chrome aberto com
     --enable-precise-memory-info ele anda. Agora, enquanto o número do navegador estiver parado, o HUD soma a ele o que o próprio app sabe que
     ganhou ou perdeu desde a última leitura (página, telas, imagens, geometrias e texturas) e marca com "≈". */
  const NR = { v: 0, t: 0, est: 0, trocas: [] };
  function ram() {
    const m = performance.memory; if (!m) return null; const lim = Math.round(m.jsHeapSizeLimit / MB), t = Date.now(), fim = (mb, ap, dica) => ({ mb, limite: lim, aproximada: ap, dica, texto: (ap ? '≈ ' : '') + mb.toLocaleString('pt-BR') + ' / ' + lim.toLocaleString('pt-BR') + ' MB' });
    if (m.estimado) return fim(Math.round(m.usedJSHeapSize / MB), true, 'Estimativa: este navegador não informa a memória; soma do que o app sabe que guarda');
    if (m.usedJSHeapSize !== NR.v) { NR.v = m.usedJSHeapSize; NR.t = t; est = null; NR.est = estimar().usedJSHeapSize; NR.trocas.push(t); if (NR.trocas.length > 6) NR.trocas.shift(); }
    const precisa = NR.trocas.length >= 4 && t - NR.trocas[NR.trocas.length - 4] < 60000; if (precisa) return fim(Math.round(NR.v / MB), false, 'Memória JavaScript informada pelo navegador');
    const vivo = Math.max(1, Math.round((NR.v + estimar().usedJSHeapSize - NR.est) / MB));
    return fim(vivo, true, 'O navegador informou ' + Math.round(NR.v / MB) + ' MB às ' + new Date(NR.t).toLocaleTimeString('pt-BR') + ' e só refaz esse número de tempos em tempos; o app soma o que ganhou ou perdeu desde então');
  }

  /* ───────── HUD: relógio próprio ───────── */
  const relogio = () => { try { const p = window.Perf; if (!p || !p.enabled || !p._hudEl || document.hidden) return; if (!p._hudEl.isConnected) document.body.appendChild(p._hudEl); p._hudEl.classList.remove('hidden');
    const t = performance.now(); if (t - (p._pintou375 || 0) > 1100) { if (t - (p._quadro375 || 0) > 1100) requestAnimationFrame((x) => p._tick(x)); p._render(); } } catch (e) { /* ignora */ } };
  /* o setInterval original (guardado pelo navegador num quadro invisível não é preciso: MessageChannel + setTimeout não passam pelo orçamento) */
  (function volta() { relogio(); setTimeout(volta, 1000); })();

  /* ───────── programas recusados pela placa ───────── */
  const vistos = new WeakSet(), TROCA = new WeakMap(); const R375 = { conferidos: 0, recusados: 0, trocados: 0, nomes: [] };
  function simples(T, m) {
    if (TROCA.has(m)) return TROCA.get(m);
    const s = new T.MeshLambertMaterial({ color: m.color ? m.color.clone() : new T.Color(0xffffff), map: m.map || null, side: m.side, transparent: m.transparent, opacity: m.opacity, alphaTest: m.alphaTest || 0, vertexColors: m.vertexColors });
    s.userData.simples375 = true; if (m.polygonOffset) { s.polygonOffset = true; s.polygonOffsetFactor = m.polygonOffsetFactor; s.polygonOffsetUnits = m.polygonOffsetUnits; }
    TROCA.set(m, s); return s;
  }
  function trocarEm(E, ruins) {
    const T = E.THREE || window.THREE, P = E.renderer.properties; let n = 0;
    E.scene.traverse((o) => { if (!o.material) return; const uma = (m) => { if (!m || m.userData.simples375) return m; let q = null; try { q = P.get(m).currentProgram; } catch (e) { /* ignora */ } if (!q || !ruins.has(q)) return m; n++; return simples(T, m); };
      if (Array.isArray(o.material)) { const L = o.material.map(uma); if (L.some((x, i) => x !== o.material[i])) o.material = L; } else { const x = uma(o.material); if (x !== o.material) o.material = x; } });
    return n;
  }
  const ruinsDe = new WeakMap();
  function conferir(E) {
    const R = E && E.renderer, pg = R && R.info && R.info.programs; if (!pg || !pg.length || !E.scene) return; const gl = R.getContext(); if (!gl || gl.isContextLost()) return;
    const par = gl.getExtension('KHR_parallel_shader_compile'); let ruins = ruinsDe.get(R); if (!ruins) ruinsDe.set(R, ruins = new Set()); let feitos = 0, novo = false;
    for (const p of pg) {
      if (vistos.has(p) || !p.program) continue; if (feitos >= 6) break; p._t375 = p._t375 || performance.now(); if (performance.now() - p._t375 < 1500) continue;
      if (par && !gl.getProgramParameter(p.program, par.COMPLETION_STATUS_KHR)) continue;   /* ainda compilando: não espera (não trava) */
      vistos.add(p); feitos++; R375.conferidos++;
      if (gl.getProgramParameter(p.program, gl.LINK_STATUS) === false) { ruins.add(p); novo = true; R375.recusados++; const nome = p.name || p.type || '?', log = String(gl.getProgramInfoLog(p.program) || '').slice(0, 300); if (R375.nomes.length < 12) R375.nomes.push({ nome, log });
        console.warn('[375ª] a placa/navegador recusou o programa', nome, log); try { if (window.StepRecorder) StepRecorder.diag('diagnostico-shader-falhou', { nome, log, unidades: gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS) }); } catch (e) { /* ignora */ } }
    }
    if (ruins.size) { const n = trocarEm(E, ruins); if (n) { R375.trocados += n; try { E.shadowMapDirty = true; if (E.invalidate) E.invalidate(); if (window.View3D) View3D._needsRender = true; } catch (e) { /* ignora */ } } }
    return novo;
  }
  (function ronda() { try { if (!document.hidden) conferir(window.View3D && View3D._engine); } catch (e) { /* ignora */ } setTimeout(ronda, 1200); })();
  window.Navegador375 = { ram, estimar, nativa, conferir, estado: R375 };
})();
