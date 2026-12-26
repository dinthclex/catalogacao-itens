/* js/diag-quadro-364d.js — [364ª, lote D] MAIS INFORMAÇÕES NO ARQUIVO DE PASSOS PARA AS TRAVADAS NO 3D (window.DiagQuadro364).
 *
 * Pedido (verbatim, trecho): "Fui andando pelo cenário e travadas ficavam acontecendo. [...] Se precisar, adicione mais informações, no arquivo
 * de passos, para solucionar futuras situações semelhantes [...] Veja o que está causando esses travamentos, se são recursos em segundo plano
 * ou rotinas que estejam causando isso."
 * O arquivo 'travamentos ao andar no cenário-passos-20261213-150755.json' mostrou: 104 travadas de 200–1.500 ms, quase todo o tempo dentro do
 * quadro do 3D ("quadro view3d.js:13538" — o laço inteiro), cena pequena (≈180 mil triângulos, ≈120 chamadas) e a memória da página em
 * 3.586 MB (o normal deste mapa é 40–70 MB). Com o heap perto do teto, o navegador passa o tempo coletando lixo, e cada coleta cai dentro de
 * quem estava rodando (o quadro). O arquivo não dizia QUAL parte do quadro gastou, nem o que ocupava a memória. Agora, enquanto o ⏺ Gravador
 * de passos grava:
 *   • cada "diagnostico-fontes-da-travada" ganha "partesDoQuadro" (lógica _update, desenho render, apresentação na tela, nos 2 s anteriores),
 *     "memoria" (heap usado/total/teto, geometrias e texturas na GPU, miniaturas da galeria, fila de arestas) e "coletaDeLixoProvavel";
 *   • "diagnostico-quadro-longo" (Long Animation Frames do Chrome): os scripts do quadro lento com função, arquivo e tempo, o tempo de
 *     estilo/layout e o que sobrou sem script (desenho na GPU / coleta de lixo);
 *   • "diagnostico-memoria-detalhe" a cada 10 s quando a memória muda.
 * E sempre (gravando ou não): se o heap passar de 1,5 GB, um aviso único com o tamanho e o conselho de salvar e recarregar.
 * JavaScript global puro; funciona em file:///. */
(function () {
  'use strict';
  if (window.DiagQuadro364) return;
  const on = () => { try { return !!(window.StepRecorder && StepRecorder.ativo && StepRecorder.ativo()); } catch (e) { return false; } };
  const baldes = [new Map(), new Map(), new Map()]; let bi = 0;
  const somar = (k, ms) => { const b = baldes[bi]; b.set(k, (b.get(k) || 0) + ms); };
  setInterval(() => { bi = (bi + 1) % baldes.length; baldes[bi] = new Map(); }, 1000);
  function embrulhar(obj, nome, rot) {
    const f = obj && obj[nome]; if (typeof f !== 'function' || f.__dq364) return false;
    const w = function () { if (!on()) return f.apply(this, arguments); const t0 = performance.now(); try { return f.apply(this, arguments); } finally { somar(rot, performance.now() - t0); } };
    w.__dq364 = true; obj[nome] = w; return true;
  }
  function partes() { const tot = new Map(); baldes.forEach((b) => b.forEach((v, k) => tot.set(k, (tot.get(k) || 0) + v))); const o = {}; [...tot.entries()].sort((a, b) => b[1] - a[1]).forEach(([k, v]) => { o[k] = Math.round(v); }); return o; }
  const MB = (x) => Math.round(x / 1048576);
  function memoria() {
    const o = {};
    try { const pm = performance.memory; if (pm) { o.heapMB = MB(pm.usedJSHeapSize); o.heapTotalMB = MB(pm.totalJSHeapSize); o.heapTetoMB = MB(pm.jsHeapSizeLimit); } } catch (e) { /* ignora */ }
    try { const E = window.View3D && View3D._engine, ri = E && E.renderer && E.renderer.info; if (ri) { o.geometriasGPU = ri.memory.geometries; o.texturasGPU = ri.memory.textures; } } catch (e) { /* ignora */ }
    try { if (window.GaleriaModelos && GaleriaModelos.CACHE) { o.miniaturasGaleria = GaleriaModelos.CACHE.size; if (GaleriaModelos.CACHE.bytes) o.miniaturasGaleriaMB = MB(GaleriaModelos.CACHE.bytes()); } } catch (e) { /* ignora */ }
    try { o.nosDaPagina = document.getElementsByTagName('*').length; o.canvas = document.getElementsByTagName('canvas').length; } catch (e) { /* ignora */ }
    return o;
  }
  let ultHeap = 0;
  function extra() {
    const m = memoria(), o = { partesDoQuadro: partes(), memoria: m };
    if (m.heapMB && ultHeap && ultHeap - m.heapMB > 64) o.coletaDeLixoProvavel = (ultHeap - m.heapMB) + ' MB liberados desde a última amostra';
    if (m.heapMB) ultHeap = m.heapMB;
    return o;
  }
  function instalar() {
    const V = window.View3D, E3 = window.Engine3D; if (!V || !E3 || !E3.prototype) return false;
    embrulhar(V, '_update', 'lógica do quadro (View3D._update)');
    embrulhar(E3.prototype, 'render', 'desenho (Engine3D.render)');
    embrulhar(E3.prototype, '_presentFrame', '  └ apresentação na tela (_presentFrame, dentro do desenho)');
    if (window.Assador) { embrulhar(Assador, 'sincronizar', 'assador (refusão de células)'); }
    if (window.LOD351) embrulhar(LOD351, 'passo', 'LOD dos objetos');
    return true;
  }
  if (!instalar()) { let n = 0; const t = setInterval(() => { if (instalar() || ++n > 60) clearInterval(t); }, 1000); }
  /* Long Animation Frames (Chrome 123+): atribuição por script do quadro lento */
  let tLoaf = 0;
  try {
    new PerformanceObserver((l) => l.getEntries().forEach((e) => {
      if (!on() || e.duration < 200) return; const ag = performance.now(); if (ag - tLoaf < 1000) return; tLoaf = ag;
      const sc = (e.scripts || []).map((s) => ({ ms: Math.round(s.duration), funcao: s.sourceFunctionName || '', fonte: String(s.sourceURL || '').split('/').pop() + (s.sourceCharPosition >= 0 ? '@' + s.sourceCharPosition : ''), invocador: String(s.invoker || '').slice(0, 80), layoutForcadoMs: Math.round(s.forcedStyleAndLayoutDuration || 0) })).sort((a, b) => b.ms - a.ms);
      const emScript = sc.reduce((s, x) => s + x.ms, 0);
      try { StepRecorder.diag('quadro-longo', { duracaoMs: Math.round(e.duration), bloqueioMs: Math.round(e.blockingDuration || 0), scripts: sc.slice(0, 6), emScriptMs: emScript, estiloLayoutMs: e.styleAndLayoutStart ? Math.round(e.startTime + e.duration - e.styleAndLayoutStart) : 0, semScriptMs: Math.max(0, Math.round(e.duration - emScript)), memoria: memoria() }); } catch (er) { /* ignora */ }
    })).observe({ type: 'long-animation-frame', buffered: false });
  } catch (e) { /* navegador sem LoAF */ }
  let ultMem = null, avisou = false;
  setInterval(() => {
    const m = memoria();
    if (on() && (!ultMem || Math.abs((m.heapMB || 0) - (ultMem.heapMB || 0)) >= 16 || Math.abs((m.geometriasGPU || 0) - (ultMem.geometriasGPU || 0)) >= 50)) { ultMem = m; try { StepRecorder.diag('memoria-detalhe', m); } catch (e) { /* ignora */ } }
    if (!avisou && m.heapMB > 1536) {
      avisou = true;
      try { if (window.StepRecorder && StepRecorder.diag) StepRecorder.diag('memoria-alta', m); } catch (e) { /* ignora */ }
      const t = '⚠️ A memória da página está em ' + m.heapMB + ' MB (o normal é menos de 300 MB). Com ela assim alta o navegador trava para coletar lixo. Salve e recarregue (Ctrl+F5).';
      try { if (window.Utils && Utils.toast) Utils.toast(t, { type: 'warning', duration: 12000 }); } catch (e) { /* ignora */ }
    }
  }, 10000);
  window.DiagQuadro364 = { partes, memoria, extra, instalar };
})();
