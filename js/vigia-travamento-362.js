/* js/vigia-travamento-362.js — [362ª, lote B] VIGIA DE TRAVAMENTO PARA O GRAVADOR DE PASSOS (window.Vigia362).
 *
 * Pedido (verbatim): "Ao deixar sem nada ou definir o valor 0 (pressionando ENTER) no campo 'Altura no fim, ponta 2 (m)', o app trava. Arquivo de
 * passos, quando houve o travamento: [...]. Se precisar adicionar mais informações no arquivo de passos para melhorar resoluções de problema
 * futuros conforme a narrada, adicione essas informações."
 *
 * O que faltava no arquivo de passos: quando a página CONGELA, o gravador não consegue escrever mais nada — a última tecla (o Enter, o 0) e o
 * estado do que estava sendo editado se perdiam; depois de recarregar, nada dizia que houve um travamento nem quanto tempo durou.
 * Agora:
 *  • "ÚLTIMA AÇÃO" gravada NA HORA (localStorage, síncrono) a cada tecla, mudança de campo e clique dentro de uma janela de propriedades:
 *    a tecla/valor do campo, o rótulo do campo, a janela (tipo e id) e, na parede, os campos da forma (altura, altura no fim, bases das pontas,
 *    aberturas, curvatura, comprimento).
 *  • BATIMENTO a cada 0,5 s. Ao abrir a página de novo, se o último batimento parou sem a página ter sido fechada normalmente, entra no
 *    gravador um passo "diagnostico-travamento-anterior" com: há quanto tempo o batimento parou, a última ação (acima) e a tela em que estava.
 *  • Tarefas longas (> 1 s) também registram a última ação junto ("diagnostico-tarefa-longa").
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Vigia362) return;
  const LS = 'vigia362', ID = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const SR = () => window.StepRecorder;
  const ler = () => { try { return JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) { return null; } };
  let ULT = null;
  const API = window.Vigia362 = { ultima: () => ULT, anterior: null, ler };
  const tela = () => { try { const V = window.View3D; if (V && V._container && V._container.isConnected && (window.IndiceCena372 ? IndiceCena372.visivel3D() : V._container.getClientRects().length)) return '3D';   /* [372ª] sem forçar layout a cada 0,5 s */ return (window.App && App.currentView) || '?'; } catch (e) { return '?'; } };
  const mapaInfo = () => { try { const V = window.View3D, M = (V && V._container && V._container.isConnected && V._map) || (window.MapView && MapView._map); return M ? { id: String(M.id).slice(0, 40), nome: String(M.nome || '').slice(0, 60), paredes: (M.walls || []).length, objetos: (M.objects || []).length } : null; } catch (e) { return null; } };   /* [363ª D] */
  function gravar(limpo) { try { localStorage.setItem(LS, JSON.stringify({ id: ID, t: Date.now(), limpo: !!limpo, tela: tela(), mapa: mapaInfo(), ult: ULT, extra374: (window.App374 && App374.batimento) ? App374.batimento() : null }));   /* [374ª A] + memória, fps, trocas de tamanho, contexto, últimos cliques, janela */ } catch (e) { /* ignora */ } }
  function estadoDoPainel(p) {
    if (!p) return null; const tipo = p.dataset.panelType, id = p.dataset.entityId, o = { painel: tipo, id: String(id || '').slice(0, 40) };
    try {
      if (tipo === 'wall') { const M = window.View3D && View3D._map && (View3D._map.walls || []).some((w) => String(w.id) === String(id)) ? View3D._map : (window.MapView && MapView._map); const w = M && (M.walls || []).find((x) => String(x.id) === String(id));
        if (w) Object.assign(o, { altura: w.height, alturaFim359: w.alturaFim359, baseIni360: w.baseIni360, baseFim360: w.baseFim360, aberturas: (w.aberturas359 || []).length, curva: w.curvatura || w.flecha || 0, comprimento: +Math.hypot(w.x2 - w.x1, w.y2 - w.y1).toFixed(3), espessura: w.espessura }); }
    } catch (e) { /* ignora */ }
    return o;
  }
  function rotulo(el) { const lb = el.closest && el.closest('label'); return lb ? String(lb.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 70) : (el.title || el.name || el.className || el.tagName); }
  function anotar(tipo, e) {
    const el = e.target; if (!el || !el.closest) return; const p = el.closest('.map2d-props-panel');
    if (!p && tipo !== 'tecla') return;
    if (!p && !(e.key === 'Enter' || e.key === 'Escape' || e.ctrlKey || e.metaKey)) return;
    ULT = { t: new Date().toISOString(), tipo, tecla: e.key || null, campo: rotulo(el), classe: String(el.className || '').slice(0, 50), valor: 'value' in el ? String(el.value).slice(0, 40) : null, estado: estadoDoPainel(p), tela: tela() };
    gravar(false);
  }
  document.addEventListener('keydown', (e) => anotar('tecla', e), true);
  document.addEventListener('change', (e) => anotar('mudou', e), true);
  document.addEventListener('click', (e) => anotar('clique', e), true);
  setInterval(() => gravar(false), 500);
  if (window.CaixaPreta380) CaixaPreta380.cabecalho = () => ({ tela: tela(), mapa: mapaInfo(), estado: (window.App374 && App374.batimento) ? App374.batimento() : null, versao: (window.Utils && Utils.APP_VERSION) || null });   /* [380ª] o que vai na ficha da caixa-preta */
  ['pagehide', 'beforeunload'].forEach((ev) => window.addEventListener(ev, () => gravar(true)));
  /* ao abrir: houve travamento na vez anterior? */
  (function conferir(n) {
    const ant = ler(); if (!ant || ant.id === ID) { gravar(false); return; }
    if (!ant.limpo && Date.now() - ant.t > 2000) {
      let rodando = null; try { const r = localStorage.getItem('rodando363'); if (r) { const [k, t] = r.split('|'); rodando = { quem: k, haS: Math.round((Date.now() - +t) / 1000) }; localStorage.removeItem('rodando363'); } } catch (e) { /* ignora */ }
      const info = { batimentoParouHaS: Math.round((Date.now() - ant.t) / 1000), ultimoBatimento: new Date(ant.t).toISOString(), tela: ant.tela, mapa: ant.mapa || null, rodandoNaHora: rodando, ultimaAcao: ant.ult || null, estadoNaHora374: ant.extra374 || null };   /* [363ª D] rodandoNaHora: só existe se o gravador de passos estava ligado */
      try { if (window.Rastro1249) Object.assign(info, Rastro1249.anterior()); } catch (e) { /* ignora */ }   /* [v1249] rastro do que rodava, laço interrompido, tela e armazenamento (js/rastro-travamento-1249.js) */
      API.anterior = info;
      console.warn('[Vigia362] a página anterior parou de responder (ou foi fechada à força):', info);
      const reg = () => { const s = SR(); if (s && s.diag) { s.diag('travamento-anterior', info); return true; } return false; };
      if (!reg() && n < 40) { setTimeout(() => { reg(); }, 1500); }
    }
    gravar(false);
  })(0);
  /* tarefas longas (> 1 s) com a última ação junto */
  try { new PerformanceObserver((l) => { l.getEntries().forEach((en) => { if (en.duration > 1000) { const s = SR(); if (s && s.diag && s.ativo && s.ativo()) s.diag('tarefa-longa', { ms: Math.round(en.duration), ultimaAcao: ULT }); } }); }).observe({ entryTypes: ['longtask'] }); } catch (e) { /* navegador sem longtask */ }
})();
