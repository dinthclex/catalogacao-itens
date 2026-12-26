/* ============================================================================================================================================
 * js/desempenho-auto-352.js — [352ª rodada] PADRÃO "PRIORIZAR O FPS" + TESTE DE HARDWARE NA 1ª EXECUÇÃO (window.DesempenhoAuto352)
 *
 * Pedido literal: "O Padrão do app deve ser de priorizar o fps e alguma sistemática para identificar hardwares mais potentes de modo que
 * possam rodar mais detalhes. Depois dos testes iniciais, em uma primeira execução do app, deve ficar guardado do IndexedDB. Só volta a fazer
 * os testes ao voltar para as configurações de fábrica. Isso tudo deve ter opções nas 'configurações 3D'."
 *
 * Como funciona:
 *  • Na 1ª vez que o Ver em 3D abre (sem o perfil guardado), mede o aparelho em ~5 s, sem parar o uso: núcleos (hardwareConcurrency),
 *    memória (deviceMemory), a placa de vídeo (WEBGL_debug_renderer_info: integrada/móvel/software × dedicada), se é celular/tablet, a
 *    densidade da tela e o FPS REAL da cena aberta (média e o pior 10 %). Disso sai a faixa: 🐢 básica, ⚖️ média ou 🚀 potente.
 *  • Aplica UMA vez as opções da faixa, priorizando o fps (o padrão): básica → pixel ratio 0,75, sem sombras, sem texturas, LOD em caixa;
 *    média → pixel ratio 1, sem sombras, LOD em blocos/caixa; potente → pixel ratio automático, LOD mais leve (silhueta) e as peças
 *    simples (funcionando) a até 6 m. "Equilíbrio"/"Qualidade" sobem um degrau.
 *  • Guarda o perfil no IndexedDB (DB.setSetting 'perfilHardware352'). Não testa de novo — só depois das "Configurações de fábrica" (o banco
 *    é limpo, o perfil some) ou pelo botão "🧪 Refazer o teste agora" nas Configurações 3D › 🧪 Teste de hardware e prioridade.
 *  • Desligável ("Ajustar sozinho na 1ª execução"); o que a pessoa mudar depois continua dela (o teste não roda mais por cima).
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.DesempenhoAuto352) return;
  const CHAVE = 'perfilHardware352';
  const MC = () => window.MapConfig, DB = () => window.DB;
  const cfgA = () => Object.assign({ ativo: true, prioridade: 'fps' }, (MC() && MC()._cache && MC()._cache.desempenhoAuto352) || {});
  const FAIXAS = { basica: '🐢 básica', media: '⚖️ média', potente: '🚀 potente' };

  function infoGPU(eng) {
    try { const gl = eng && eng.renderer && eng.renderer.getContext(); const ext = gl && gl.getExtension('WEBGL_debug_renderer_info'); return String(ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : (gl ? gl.getParameter(gl.RENDERER) : '')) || ''; } catch (e) { return ''; }
  }
  /** mede o fps por ~dur ms (média e o pior 10 %) */
  function medirFps(dur) {
    return new Promise((ok) => { const T = []; let t0 = performance.now(), ult = t0; const f = (t) => { T.push(t - ult); ult = t; if (t - t0 < dur) requestAnimationFrame(f); else { T.shift(); const n = T.length || 1, med = T.reduce((a, b) => a + b, 0) / n, ord = T.slice().sort((a, b) => b - a), p10 = ord.slice(0, Math.max(1, Math.round(n * 0.1))).reduce((a, b) => a + b, 0) / Math.max(1, Math.round(n * 0.1)); ok({ fps: 1000 / Math.max(1, med), fpsPior: 1000 / Math.max(1, p10), quadros: n }); } }; requestAnimationFrame(f); });
  }
  function classificar(p) {
    const g = p.gpu.toLowerCase(), movel = p.movel;
    const fraca = /swiftshader|llvmpipe|software|mali|adreno [1-5]\d\d\b|powervr|intel\(r\) (hd|uhd) graphics [1-6]\d\d\b|hd graphics\b|gma/.test(g);
    const forte = /rtx|gtx 1[06-9]\d|gtx [2-9]\d{3}|radeon (rx|pro) ?[5-9]\d{2,3}|rx [5-9]\d{3}|apple m[1-9]|arc a[3-9]/.test(g);
    let pts = 0;
    pts += p.fps >= 55 ? 2 : p.fps >= 35 ? 1 : p.fps >= 22 ? 0 : -2;
    pts += p.nucleos >= 8 ? 1 : p.nucleos <= 2 ? -1 : 0;
    pts += p.memoria >= 8 ? 1 : p.memoria && p.memoria <= 2 ? -1 : 0;
    pts += forte ? 2 : fraca ? -2 : 0; if (movel) pts -= 1; if (p.dpr >= 2.5) pts -= 1;
    return pts >= 3 ? 'potente' : pts <= -1 ? 'basica' : 'media';
  }
  /** opções de cada faixa (priorizando o fps; "equilibrio" e "qualidade" sobem um degrau) */
  function valoresDa(faixa, prioridade) {
    const ordem = ['basica', 'media', 'potente']; let i = ordem.indexOf(faixa); if (prioridade === 'equilibrio') i = Math.min(2, i + 1); else if (prioridade === 'qualidade') i = 2; const f = ordem[Math.max(0, i)];
    const base = Object.assign({}, (MC() && MC().PRESET_DESEMPENHO) || {});
    const oh = Object.assign({}, (MC() && MC()._cache && MC()._cache.otimHibrida350) || {});
    /* [378ª] "Deixe como padrão para a otimização": sem placa de vídeo, com a célula única, a faixa "básica" (0,75 de pixel ratio, sem texturas, 800 × 500)
       ficava pior e mais lenta do que as opções medidas para esse caso (js/render-soft-378.js) */
    const RS = window.RenderSoft378, e378 = window.View3D && View3D._engine; if (f === 'basica' && RS && e378 && RS.soft(e378)) { const v = {}; RS.ideal().forEach(([k, x]) => { v[k] = x; }); return { v: Object.assign(v, { semTexturas3D: false, resolucaoAdaptativa3D: false }), oh: Object.assign(oh, { ativo: true }) }; }
    if (f === 'basica') return { v: Object.assign(base, { pixelRatio350: 0.75, sombras3D: 'desligadas', semTexturas3D: true, resolucaoAdaptativa3D: true }), oh: Object.assign(oh, { ativo: true, niveis351: Object.assign({}, oh.niveis351 || {}, { gabinete: 1, monitor: 1, teclado: 1, mouse: 1, impressora: 1 }), promoverSimplesM352: 2.5, promoverM351: 1.2 }) };
    if (f === 'media') return { v: Object.assign(base, { pixelRatio350: 1, sombras3D: 'desligadas', semTexturas3D: false }), oh: Object.assign(oh, { ativo: true, niveis351: Object.assign({}, oh.niveis351 || {}, { gabinete: 1, monitor: 0.8, teclado: 1, mouse: 0.6, impressora: 0.8 }), promoverSimplesM352: 4, promoverM351: 1.5 }) };
    return { v: Object.assign(base, { pixelRatio350: null, semTexturas3D: false }), oh: Object.assign(oh, { ativo: true, niveis351: Object.assign({}, oh.niveis351 || {}, { gabinete: 0.6, monitor: 0.6, teclado: 0.8, mouse: 0.6, impressora: 0.6 }), promoverSimplesM352: 6, promoverM351: 2.5 }) };
  }
  /* [352ª — lote E] "Execute testes para descobrir a configuração com ao menos 20 fps neste cenário [...] A distância de renderização deve
   *  permitir ver toda a sala." — perfil testado no cenário do IF (21 mil objetos, 9 mil cadeiras): as cadeiras, mesas, ventiladores,
   *  estantes, quadros, armários, telas e projetores entram no LOD (caixa/blocos fora do anel de 1,2–2,5 m), distância de renderização de
   *  25 m (do meio do maior salão, 17 × 45 m, vê-se a sala inteira) e o resto da faixa básica. Medido no navegador de teste (sem placa de
   *  vídeo, render por software): de 0,9–3 fps (3,5 milhões de triângulos, 1 646 chamadas de desenho numa sala) para 8,6 fps (≈ 7 mil
   *  triângulos, 393–650 chamadas) — a mesma faixa de fps que esse navegador dá num mapa de 13 objetos. */
  const TIPOS_CENARIO = ['cadeira', 'ventilador', 'estante', 'mesa', 'quadro', 'armario', 'tela-projecao', 'projetor'];
  function valoresCenarioGrande() {
    const { v, oh } = valoresDa('basica', 'fps');
    v.renderDistance = 25; v.cameraZFar = 30;
    oh.tiposExtras352 = Array.from(new Set((oh.tiposExtras352 || []).concat(TIPOS_CENARIO)));
    oh.simplifiedObjectTypes = Array.from(new Set((oh.simplifiedObjectTypes || ['gabinete', 'monitor', 'teclado', 'mouse', 'impressora']).concat(TIPOS_CENARIO)));
    oh.niveis351 = Object.assign({}, oh.niveis351 || {}, { cadeira: 1, ventilador: 1, estante: 1, mesa: 0.8, quadro: 1, armario: 1, 'tela-projecao': 0.6, projetor: 1 });
    oh.promoverM351 = 1.2; oh.promoverSimplesM352 = 2.5;
    return { v, oh };
  }
  async function cenarioGrande() { const { v, oh } = valoresCenarioGrande(); await MC().set(Object.assign({}, v, { otimHibrida350: oh })); return { v, oh }; }
  let rodando = false;
  /** faz o teste (precisa do Ver em 3D aberto); aplicar=true aplica as opções da faixa */
  async function testar(aplicar) {
    if (rodando) return null; const V = window.View3D, eng = V && V._engine; if (!eng || !eng._ready) return null; rodando = true;
    try {
      await new Promise((r) => setTimeout(r, 1500)); const m = await medirFps(3500);
      const p = { versao: 1, data: new Date().toISOString(), gpu: infoGPU(eng), nucleos: navigator.hardwareConcurrency || 0, memoria: navigator.deviceMemory || 0, movel: /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent || '') || (navigator.maxTouchPoints > 1 && innerWidth < 900), dpr: window.devicePixelRatio || 1, fps: Math.round(m.fps), fpsPior: Math.round(m.fpsPior), quadros: m.quadros };
      p.faixa = classificar(p); const pr = cfgA().prioridade; p.prioridade = pr;
      if (aplicar !== false) { const { v, oh } = valoresDa(p.faixa, pr); try { await MC().set(Object.assign({}, v, { otimHibrida350: oh }));
          /* [353ª] com o Modo leve ligado, as opções da faixa viram o "o que era" dele e o Modo leve continua valendo */
          const L3 = window.Leve353, c3 = L3 && L3.cfg(); if (c3 && c3.ativo) { const bk = Object.assign({}, c3.backup || {}); L3.CHAVES.forEach((k) => { if (k in v) bk[k] = v[k]; }); bk.otimHibrida350 = oh; await MC().set({ leve353: Object.assign({}, c3, { backup: bk }) }); await L3.aplicar(); }
        } catch (e) { /* ignora */ } p.aplicado = true; }
      try { await DB().setSetting(CHAVE, p); } catch (e) { /* ignora */ }
      try { const vv = aplicar !== false ? valoresDa(p.faixa, pr).v : null; const mud = vv ? [vv.semTexturas3D ? 'texturas desligadas' : 'texturas ligadas', vv.sombras3D === 'desligadas' ? 'sem sombras' : null, vv.pixelRatio350 ? 'pixel ratio ' + String(vv.pixelRatio350).replace('.', ',') : 'pixel ratio automático'].filter(Boolean).join(', ') : '';
        if (window.Utils && Utils.toast) Utils.toast('🧪 Teste do aparelho: faixa ' + FAIXAS[p.faixa] + ' (' + p.fps + ' fps) — opções do 3D ajustadas priorizando o fps' + (mud ? ' (' + mud + ')' : '') + '. Ver em Configurações 3D › 🧪 Teste de hardware.', { duration: 6500 }); } catch (e) { /* ignora */ }
      /* [369ª lote 1] os campos da janela de Configurações 3D aberta passam a mostrar o que o teste aplicou */
      try { const m = MC(), modal = document.querySelector('.mapconfig-sheet'); if (m && modal && m._presetSincronizarUI) m._presetSincronizarUI(modal, m._cache); } catch (e) { /* ignora */ }
      return p;
    } finally { rodando = false; }
  }
  /* 1ª execução: com o 3D aberto e sem o perfil guardado */
  let verificado = false, espera353 = 0;
  setInterval(async () => {
    if (window.ConfigProjeto378 && ConfigProjeto378.ativo) return;   /* [378ª] o mapa abriu com as configurações 3D dele: o teste mediria com elas e gravaria a faixa por cima; fica para o próximo mapa comum */
    if (verificado || rodando) return; const V = window.View3D, eng = V && V._engine; if (!eng || !eng._ready || !V._container || !V._container.isConnected || !DB() || !MC() || !MC()._cache) return;
    /* [353ª] na gravação de passos do usuário o teste mediu durante a montagem do cenário de 20 mil objetos (página travada: a gravação no
       banco ficou presa 60 s) — agora só mede com a montagem em segundo plano terminada (ou depois de 60 s com a fila parada) */
    const ss = window.SceneStreamer && SceneStreamer.info ? SceneStreamer.info(eng) : null;
    if (ss && ss.usar && ss.fila > 0) { espera353 = (espera353 || performance.now()); if (performance.now() - espera353 < 60000) return; }
    verificado = true; let p = null; try { p = await DB().getSetting(CHAVE, null); } catch (e) { p = null; }
    if (p || !cfgA().ativo || window.__semTesteHardware352) return; if (window.RenderSoft378 && RenderSoft378.soft(eng) && (MC()._cache.soft378 || {}).feito) return;   /* [378ª] as opções já foram escolhidas ao abrir; o teste (~5 s) trocava tudo de novo logo depois. O botão "Testar agora" continua valendo */ testar(true);
  }, 1500);

  /* Configurações 3D: seção própria */
  function injetar() {
    const ref = document.getElementById('mc-lod351') || document.getElementById('mc-precarga290'); if (!ref || document.getElementById('mc-hw352')) return;
    const d = document.createElement('details'); d.id = 'mc-hw352'; d.open = true; d.style.cssText = 'margin-top:10px;padding:6px 8px;border:1px solid rgba(148,163,184,.35);border-radius:8px';
    const c = cfgA();
    d.innerHTML = '<summary title="O app prioriza o fps por padrão e, na 1ª execução, testa o aparelho para liberar mais detalhes em quem aguenta. O resultado fica guardado; só testa de novo depois das Configurações de fábrica (ou pelo botão abaixo)."><b>🧪 Teste de hardware e prioridade</b></summary>'
      + '<div style="display:flex;flex-direction:column;gap:6px;margin-top:6px;font-size:13px">'
      + '<label title="Na 1ª vez que o Ver em 3D abre, mede o aparelho (~5 s) e ajusta as opções do 3D UMA vez. Depois o que você mudar fica como está."><input type="checkbox" data-hw="ativo"' + (c.ativo ? ' checked' : '') + '> Ajustar sozinho na 1ª execução</label>'
      + '<label title="FPS: o mais leve para a faixa do aparelho (padrão). Equilíbrio: um degrau acima. Qualidade: as opções da faixa potente.">Prioridade <select data-hw="prioridade"><option value="fps"' + (c.prioridade === 'fps' ? ' selected' : '') + '>⚡ FPS (padrão)</option><option value="equilibrio"' + (c.prioridade === 'equilibrio' ? ' selected' : '') + '>⚖️ Equilíbrio</option><option value="qualidade"' + (c.prioridade === 'qualidade' ? ' selected' : '') + '>✨ Qualidade</option></select></label>'
      + '<div data-hw-res style="font-size:12px;opacity:.9;line-height:1.4">…</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn sm" data-hw-ac="grande" title="Perfil testado no cenário do IF com 21 mil objetos: cadeiras, mesas, ventiladores, estantes, quadros, armários, telas e projetores no LOD; distância de 25 m (vê-se a sala inteira); faixa básica">🏫 Cenário grande (muitos móveis)</button><button type="button" class="btn sm" data-hw-ac="testar" title="Mede de novo (com o Ver em 3D aberto) e aplica as opções da faixa encontrada">🧪 Refazer o teste agora</button><button type="button" class="btn secondary sm" data-hw-ac="aplicar" title="Aplica de novo as opções da faixa guardada (com a prioridade escolhida), sem medir">↺ Aplicar a faixa guardada</button></div></div>';
    ref.parentNode.insertBefore(d, ref.nextSibling);
    const res = d.querySelector('[data-hw-res]');
    const mostrar = async () => { let p = null; try { p = await DB().getSetting(CHAVE, null); } catch (e) { p = null; } res.textContent = p ? ('Faixa ' + FAIXAS[p.faixa] + ' — ' + p.fps + ' fps (pior 10 %: ' + p.fpsPior + ') · ' + (p.nucleos || '?') + ' núcleos · ' + (p.memoria ? p.memoria + ' GB · ' : '') + (p.movel ? 'celular/tablet · ' : '') + 'GPU: ' + (p.gpu || 'desconhecida') + ' · testado em ' + new Date(p.data).toLocaleString('pt-BR')) : 'Ainda não testado (testa na 1ª vez que o Ver em 3D abrir).'; };
    mostrar();
    d.addEventListener('change', async (e) => { const k = e.target.dataset.hw; if (!k) return; const n = Object.assign({}, cfgA(), { [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }); await MC().set({ desempenhoAuto352: n }); });
    d.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-hw-ac]'); if (!b) return; e.preventDefault();
      if (b.dataset.hwAc === 'grande') { await cenarioGrande(); res.textContent = 'Perfil "cenário grande" aplicado (LOD nos móveis, 25 m de distância).'; return; }
      if (b.dataset.hwAc === 'testar') { if (!(window.View3D && View3D._engine && View3D._engine._ready)) { res.textContent = 'Abra o Ver em 3D para medir.'; return; } res.textContent = 'Medindo (~5 s)…'; await testar(true); mostrar(); }
      else { let p = null; try { p = await DB().getSetting(CHAVE, null); } catch (er) { p = null; } if (!p) { res.textContent = 'Sem teste guardado ainda.'; return; } const { v, oh } = valoresDa(p.faixa, cfgA().prioridade); await MC().set(Object.assign({}, v, { otimHibrida350: oh })); res.textContent = 'Opções da faixa ' + FAIXAS[p.faixa] + ' aplicadas.'; setTimeout(mostrar, 2500); }
    });
    ['pointerdown', 'keydown'].forEach((t) => d.addEventListener(t, (e) => e.stopPropagation()));
  }
  setInterval(() => { try { injetar(); } catch (e) { /* ignora */ } }, 800);
  window.DesempenhoAuto352 = { testar, classificar, valoresDa, medirFps, CHAVE, cenarioGrande, valoresCenarioGrande, TIPOS_CENARIO };
})();
