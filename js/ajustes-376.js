/* js/ajustes-376.js — [376ª rodada, lote 1] BOTÕES DO CABEÇALHO DO MAPA 2D, LUZ DE VELA DAS MINIATURAS E O QUE SE SABE DE UMA QUEBRA DA PÁGINA
 * (window.Quebra376, window.Ajustes376).
 *
 * Pedidos (verbatim):
 *  • "Verifique se cada um dos botões mais à direita (do botão 'Scripts' até o botão 'Cores') estão sendo destacados de acordo com o seu estado."
 *    CAUSA: cada botão era pintado por um caminho. Scripts procurava o botão dentro do mapa, mas ele mora no cabeçalho (fechava e continuava azul);
 *    Histórico e HUD só eram conferidos quando o rodapé era redesenhado (ligava e ficava apagado até mexer o mouse); Buscar nunca acendia.
 *    Agora um só lugar olha se a janela está à vista e acerta os botões. "Novo cubo" é uma ação, não tem estado.
 *  • "Sobre o STATUS_BREAKPOINT, deve haver algum jeito de capturar alguma informação do navegador quanto a isso. Havendo essa possibilidade,
 *    adicione ao arquivo de passos." — a página não lê o código do erro: quando ele aparece, o processo dela já terminou, e o relatório de quebra do
 *    Chrome (Reporting API) só é enviado a um servidor, nunca à própria página nem em file:///. O que dá para guardar, e agora é guardado:
 *    o estado a cada 0,5 s até a quebra (memória, últimos erros, alocações recusadas, avisos de intervenção do navegador, contexto 3D), se o navegador
 *    descartou a aba, a versão exata, a placa e o armazenamento; e, ao reabrir, um cartão pergunta qual código apareceu na tela. Tudo vai no campo
 *    "quebras" do arquivo de passos, mesmo que a gravação estivesse desligada na hora.
 *  • Luz de vela nas miniaturas da Galeria: a seção das Configurações 2D está em js/galeria-destaque-378.js.
 * JavaScript global puro; funciona em file:///. */
(function () {
  'use strict';
  if (window.Ajustes376) return;
  const visivel = (e) => !!(e && e.isConnected && e.style.display !== 'none' && e.getClientRects().length);

  /* ───────── estado dos botões ───────── */
  const ESTADO = {
    'map-scripts': (M) => visivel(M._scriptsPanelEl), 'tbm-search2d': () => !!document.getElementById('m2s-input'),
    'bbm-minimap3d-btn': (M) => !!M._minimapEngine, 'bbm-debug-btn': (M) => visivel(M._debugWindowEl), 'bbm-hud-btn': () => typeof Perf !== 'undefined' && !!Perf.enabled,
    'map-layers': (M) => visivel(M._layersPanelEl), 'tbm-toolsidebar': (M) => M._toolsidebarVisible !== false,
    'tbm-history': () => typeof History !== 'undefined' && visivel(History._panelEl), 'map-cores': (M) => visivel(M._coresPanelEl),
  };
  function acertar() {
    const M = window.MapView; if (!M || !document.getElementById('map-scripts')) return;
    for (const id in ESTADO) { const b = document.getElementById(id); if (!b) continue; let on = false; try { on = !!ESTADO[id](M); } catch (e) { continue; } if (b.classList.contains('active') !== on) b.classList.toggle('active', on); const a = on ? 'true' : 'false'; if (b.getAttribute('aria-pressed') !== a) b.setAttribute('aria-pressed', a); }
  }
  ['click', 'keyup'].forEach((t) => document.addEventListener(t, () => { requestAnimationFrame(() => setTimeout(acertar, 0)); setTimeout(acertar, 350); }, true));
  setInterval(acertar, 1000);

  /* ───────── o que se sabe de uma quebra ───────── */
  const LS = 'quebras376', erros = [], avisos = []; let recusas = 0;
  const ler = () => { try { return JSON.parse(localStorage.getItem(LS) || '[]'); } catch (e) { return []; } }, gravar = (l) => { try { localStorage.setItem(LS, JSON.stringify(l.slice(-10))); } catch (e) { /* cheio */ } };
  const hora = () => new Date().toISOString().slice(11, 19), curto = (s) => String(s || '').replace(/\s+/g, ' ').slice(0, 160), pôr = (l, x) => { l.push(x); if (l.length > 8) l.shift(); };
  window.addEventListener('error', (e) => { if (!e.message) return; if (/allocation failed|out of memory|Invalid array (buffer )?length/i.test(e.message)) recusas++; pôr(erros, hora() + ' ' + curto(e.message) + ' @' + String(e.filename || '').split('/').pop() + ':' + (e.lineno || 0)); });
  window.addEventListener('unhandledrejection', (e) => { const m = curto((e.reason && e.reason.message) || e.reason); if (/allocation failed|out of memory/i.test(m)) recusas++; pôr(erros, hora() + ' promessa: ' + m); });
  try { new ReportingObserver((rs) => rs.forEach((r) => pôr(avisos, hora() + ' ' + r.type + ': ' + curto(r.body && (r.body.message || r.body.id)))), { types: ['intervention', 'deprecation'], buffered: true }).observe(); } catch (e) { /* navegador sem ReportingObserver */ }
  (function noBatimento(n) { const A = window.App374; if (!A || !A.batimento) { if (n < 200) setTimeout(() => noBatimento(n + 1), 200); return; } const b0 = A.batimento; A.batimento = function () { const r = b0.apply(this, arguments); try { const m = window.Navegador375 && Navegador375.ram(); r.ramMB = m ? m.mb : null; r.ramLimiteMB = m ? m.limite : null; r.erros = erros.slice(-4); r.avisosDoNavegador = avisos.slice(-3); r.alocacoesRecusadas = recusas; r.abertaHaS = Math.round(performance.now() / 1000); } catch (e) { /* ignora */ } return r; }; })(0);
  let ambP = null;
  function ambiente() {
    if (ambP) return ambP; return ambP = (async () => {
      const r = { abaDescartada: !!document.wasDiscarded, memoriaDoAparelhoGB: navigator.deviceMemory || null, nucleos: navigator.hardwareConcurrency || null }; const n = performance.getEntriesByType('navigation')[0]; if (n) r.aberturaPor = n.type;
      try { const h = await navigator.userAgentData.getHighEntropyValues(['fullVersionList', 'platformVersion', 'architecture', 'bitness']); r.versoes = (h.fullVersionList || []).map((x) => x.brand + ' ' + x.version); r.sistema = h.platform + ' ' + h.platformVersion + ' ' + h.architecture + h.bitness; } catch (e) { /* sem userAgentData */ }
      try { const e = await navigator.storage.estimate(); r.armazenamentoMB = Math.round(e.usage / 1048576) + ' de ' + Math.round(e.quota / 1048576); } catch (e) { /* ignora */ }
      try { const a = navigator.gpu && await Promise.race([navigator.gpu.requestAdapter(), new Promise((x) => setTimeout(x, 1500))]); if (a && a.info) r.placa = [a.info.vendor, a.info.architecture, a.info.description].filter(Boolean).join(' ') + (a.info.isFallbackAdapter || a.isFallbackAdapter ? ' (por software)' : ''); } catch (e) { /* ignora */ }
      return r; })();
  }
  const CODIGOS = ['STATUS_BREAKPOINT', 'STATUS_ACCESS_VIOLATION', 'Out of Memory', 'RESULT_CODE_HUNG', 'STATUS_STACK_OVERFLOW', 'Outro código', 'Nenhum: eu fechei ou recarreguei'];
  function perguntar(q) {
    const c = document.createElement('div'); c.id = 'quebra376'; c.setAttribute('role', 'status'); c.style.cssText = 'position:fixed;right:16px;bottom:70px;z-index:10070;width:min(360px,calc(100vw - 24px));background:var(--panel-bg,#171b21);color:var(--text,#e8ecf2);border:1px solid var(--border,#3a4250);border-radius:10px;box-shadow:0 10px 30px rgba(0,0,0,.45);padding:10px 12px;font-size:13px;line-height:1.4';
    c.innerHTML = '<b>A página parou de repente da última vez</b><div style="margin:4px 0 6px">Apareceu algum código de erro na tela do navegador? A resposta vai no arquivo de passos.</div><select data-c style="width:100%"><option value="">Escolha…</option>' + CODIGOS.map((x) => '<option>' + x + '</option>').join('') + '</select><div style="display:flex;gap:6px;margin-top:8px"><button type="button" class="btn sm" data-ok disabled>Guardar</button><button type="button" class="btn sm secondary" data-x>Agora não</button></div>';
    const s = c.querySelector('[data-c]'); s.onchange = () => { c.querySelector('[data-ok]').disabled = !s.value; }; c.querySelector('[data-x]').onclick = () => c.remove();
    c.querySelector('[data-ok]').onclick = () => { const l = ler(), i = l.findIndex((x) => x.id === q.id); if (i >= 0) { l[i].codigoInformado = s.value; gravar(l); } try { StepRecorder.diag('quebra-informada', { codigo: s.value, quando: q.quando }); } catch (e) { /* ignora */ } c.remove(); };
    document.body.appendChild(c);
  }
  (function conferir(n) {
    const V = window.Vigia362; if (!V || !document.body) { if (n < 60) setTimeout(() => conferir(n + 1), 250); return; } if (!V.anterior) { if (n < 12) setTimeout(() => conferir(n + 1), 250); return; }
    const a = V.anterior, q = { id: a.ultimoBatimento, quando: a.ultimoBatimento, estado: a, codigoInformado: null }, l = ler(); if (l.some((x) => x.id === q.id)) return; l.push(q); gravar(l);
    ambiente().then((amb) => { q.ambienteAoReabrir = amb; const k = ler(), i = k.findIndex((x) => x.id === q.id); if (i >= 0) { k[i].ambienteAoReabrir = amb; gravar(k); } });
    if (a.batimentoParouHaS < 1800) setTimeout(() => perguntar(q), 2500);   /* reaberta em até meia hora: a pessoa ainda lembra o que viu */
  })(0);
  window.Quebra376 = { lista: ler, ambiente, perguntar, paraArquivo: async () => ({ explicacao: 'O navegador não entrega o código do erro à página. Aqui estão o estado gravado a cada 0,5 s até cada parada e o código informado por quem usa. O identificador da quebra fica em chrome://crashes.', ambienteAgora: await ambiente(), ultimosErros: erros.slice(), avisosDoNavegador: avisos.slice(), alocacoesRecusadas: recusas, paradas: ler() }) };
  window.Ajustes376 = { acertarBotoes: acertar };
})();
