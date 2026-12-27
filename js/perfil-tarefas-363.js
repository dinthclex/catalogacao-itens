/* js/perfil-tarefas-363.js — [363ª, lote C] QUEM ESTAVA RODANDO NA HORA DA TRAVADA (window.PerfilTarefas363).
 *
 * Pedido (verbatim): "Verifique o porquê dos travamentos, o que acaba por não deixar fluida a movimentação. Arquivos de passos sobre isso:
 * 'travamentos-passos-20261211-200712.json'. Se for preciso, coloque mais informações para identificar o problema conforme o que foi narrado
 * para futuras observações." — o arquivo de passos dizia QUANTO durou cada travada, mas não QUEM a causou ("ultimaAcao": a última tecla).
 *
 * Como funciona: carregado antes de quase todos os outros scripts, envolve setInterval, setTimeout e requestAnimationFrame. Só enquanto o
 * ⏺ Gravador de passos está gravando, cada chamada é cronometrada e somada pela ORIGEM (arquivo:linha de quem agendou). A cada travada
 * (tarefa longa ≥ 200 ms) entra no arquivo de passos um "diagnostico-fontes-da-travada" com as 6 origens que mais gastaram nos 2 s
 * anteriores, os números do desenho (chamadas, triângulos, geometrias, malhas clicáveis) e a tela. Sem gravar, as funções passam direto
 * (custo de uma comparação). JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.PerfilTarefas363) return;
  const P = { on: false, baldes: [new Map(), new Map(), new Map()], i: 0 };
  const origem = () => {
    try { const L = String(new Error().stack || '').split('\n'); for (let k = 2; k < L.length; k++) { const l = L[k]; if (/perfil-tarefas-363\.js/.test(l)) continue; const m = /([\w.\-]+\.js):(\d+)/.exec(l); if (m) return m[1] + ':' + m[2]; } } catch (e) { /* ignora */ }
    return '?';
  };
  const somar = (k, ms) => { const b = P.baldes[P.i]; b.set(k, (b.get(k) || 0) + ms); };
  /* [363ª D] migalha síncrona: quem está rodando AGORA (se a página congelar, o vigia lê isto na próxima abertura) */
  /* [380ª] a migalha vai para a caixa-preta (js/caixa-preta-380.js): antes eram duas gravações no localStorage por temporizador e por quadro */
  const cx = () => window.CaixaPreta380 && CaixaPreta380.ligada();
  const migalha = (k) => { if (cx()) { CaixaPreta380.marca('▶ ' + k); return; } try { localStorage.setItem('rodando363', k + '|' + Date.now()); } catch (e) { /* ignora */ } };
  const tirar = () => { if (cx()) return; try { localStorage.removeItem('rodando363'); } catch (e) { /* ignora */ } };
  const embrulhar = (fn, k) => function () { const t0 = performance.now(); migalha(k); try { return fn.apply(this, arguments); } finally { tirar(); const d = performance.now() - t0; if (d > 0.5) somar(k, d); } };
  const sI = window.setInterval, sT = window.setTimeout, rA = window.requestAnimationFrame;
  window.setInterval = function (fn, ms) { if (typeof fn !== 'function') return sI.apply(window, arguments); const k = 'intervalo ' + origem(); const a = [].slice.call(arguments); a[0] = function () { if (!P.on) return fn.apply(this, arguments); return embrulhar(fn, k).apply(this, arguments); }; return sI.apply(window, a); };
  window.setTimeout = function (fn) { if (!P.on || typeof fn !== 'function') return sT.apply(window, arguments); const a = [].slice.call(arguments); a[0] = embrulhar(fn, 'timeout ' + origem()); return sT.apply(window, a); };
  window.requestAnimationFrame = function (fn) { if (!P.on || typeof fn !== 'function') return rA.call(window, fn); return rA.call(window, embrulhar(fn, 'quadro ' + origem())); };
  sI.call(window, () => {
    try { P.on = !!(window.StepRecorder && StepRecorder.ativo && StepRecorder.ativo()); } catch (e) { P.on = false; }
    P.i = (P.i + 1) % P.baldes.length; P.baldes[P.i] = new Map();
  }, 1000);
  function top(n) { const tot = new Map(); P.baldes.forEach((b) => b.forEach((v, k) => tot.set(k, (tot.get(k) || 0) + v))); return [...tot.entries()].sort((a, b) => b[1] - a[1]).slice(0, n || 6).map(([k, v]) => [k, Math.round(v)]); }
  function cena() {
    const o = {}; try { const V = window.View3D, E = V && V._engine; if (E && E.renderer) { const ri = E.renderer.info; o.chamadas = ri.render.calls; o.triangulos = ri.render.triangles; o.geometrias = ri.memory.geometries; o.texturas = ri.memory.textures; o.programas = (ri.programs || []).length; o.malhasClicaveis = (E._pickMeshes || []).length; o.objetosNoMapa = ((V._map && V._map.objects) || []).length; o.escalaAdaptativa = E._escalaAdaptativa || 1; } } catch (e) { /* ignora */ }
    try { if (window.LOD351 && LOD351.estado) { const e = LOD351.estado(); o.lodLeves = e.leves; o.lodDetalhados = e.detalhados; } } catch (e) { /* ignora */ }
    /* [373ª] "Se precisar adicionar mais informações no arquivo de passos": o orçamento do quadro (limites, gargalo, LOD) e a placa de vídeo que o
       navegador usa — no IF-mapa a 200 m o quadro levava ~1 s com 803 chamadas; sem saber se o desenho é pela placa ou por software (SwiftShader/WARP)
       não dá para separar "cenário pesado" de "aceleração de hardware desligada". */
    try { if (window.RenderBudget373) { o.orcamento = RenderBudget373.resumo(); if (!cena._placa) cena._placa = RenderBudget373.placa(); if (cena._placa) o.placaDeVideo = cena._placa; } } catch (e) { /* ignora */ }
    try { if (window.App374) { if (App374.memGPU) o.memoriaGPUestimada = App374.memGPU(); if (App374.batimento) { const b = App374.batimento(); o.trocasDeTamanho1min = b.trocasDeTamanho1min; o.tamanho3D = b.tamanho3D; o.fps3D = b.fps3D; } } } catch (e) { /* ignora */ }   /* [374ª A] */
    return o;
  }
  try {
    new PerformanceObserver((l) => l.getEntries().forEach((e) => {
      if (!P.on || e.duration < 200) return;
      try { StepRecorder.diag('fontes-da-travada', Object.assign({ duracaoMs: Math.round(e.duration), quemGastou2s: top(6), cena: cena(), tela: (window.Padroes363 && Padroes363.telaAtual()) || '' }, (window.DiagQuadro364 && DiagQuadro364.extra()) || {}));   /* [364ª D] + partes do quadro, memória */ } catch (er) { /* ignora */ }
    })).observe({ type: 'longtask' });
  } catch (e) { /* sem longtask */ }
  window.PerfilTarefas363 = { P, top, cena };
})();
