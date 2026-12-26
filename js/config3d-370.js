/* js/config3d-370.js — [370ª rodada] JANELA "CONFIGURAÇÕES 3D": rolagem fluida, sem rolagem horizontal, cenário atrás, histórico de cartões
 *
 * Pedidos (verbatim, 19/12/2026):
 *  1. "Elimine a rolagem horizontal, deve haver apenas a rolagem vertical. Não deve ser simplesmente 'hidden' (para a rolagem da janela),
 *     mas sim elementos não devem ir para além da largura da janela de 'configurações 3D'."
 *  2. "Na seção '🌐 Geral — vale para tudo', coloque uma subseção para habilitar ou desabilitar a renderização do cenário, quando a janela
 *     'configurações 3D' está aberta. Ao mudar uma opção ou algum campo, deve atualizar tudo atrás, refazer todo o quadro até que a opção
 *     seja percebida, quando está opção estiver desabilitada. Uma outra opção que controle isso deve ser de aplicar ao quadro quando mudar
 *     alguma configuração. O padrão deve ser renderizar o cenário atrás."
 *  3. "Nas 'configurações 3D', na seção '🧪 Teste de hardware e prioridade', deve ter um botão para voltar como estava antes."
 *  4. "Em algum lugar deve ter um histórico de 'cards' de desempenho aplicados."
 *  5. "ao abrir a janela de 'configurações 3D', otimize a rolagem e quando há a troca de opção (...) A rolagem fica muito travada e não fluida."
 *
 * O QUE ACONTECIA NA ROLAGEM (medido no navegador de teste com o perfil de quadros longos):
 *  • A janela tem ~4.200 elementos (65 seções). Qualquer mudança pequena na página (o fps do HUD, o relógio do mundo, o contador de objetos,
 *    os avisos das dependências) fazia o navegador recalcular estilo e layout da janela INTEIRA, inclusive das seções fora da tela.
 *    Rolando por 4 s: 65 quadros longos, 1,75 s só de estilo/layout.
 *  • js/titulos-opcoes-seletores.js reescrevia o título de TODAS as opções de TODOS os seletores a cada mudança na janela (milhares de
 *    mudanças por segundo) — o que alimentava o recálculo acima e fechava a lista aberta de um seletor (o "dropdown não abre").
 * O QUE MUDOU:
 *  • Cada seção usa content-visibility:auto: o navegador só calcula e desenha as seções que estão na tela (as outras guardam o tamanho que
 *    tinham, então a barra de rolagem não pula). Rolando por 4 s: 0 quadros longos, 0 ms de estilo/layout fora do necessário.
 *  • Os títulos dos seletores só são escritos quando mudam (titulos-opcoes-seletores.js).
 *  • Linhas de botões da janela quebram linha em vez de passar da largura (item 1).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Config3D370) return;
  const MC = () => window.MapConfig, DB = () => window.DB;
  const ls = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ───────────── 1 e 5. CSS: só o que está na tela é calculado; nada passa da largura ───────────── */
  function css() {
    if (document.getElementById('cfg370-css')) return;
    const s = document.createElement('style'); s.id = 'cfg370-css';
    s.textContent = [
      /* rolagem: as seções fora da tela não são calculadas nem desenhadas (o tamanho medido fica guardado pelo "auto") */
      '.mapconfig-sheet .mapconfig-section{content-visibility:auto;contain-intrinsic-size:auto 420px}',
      /* [375ª A] "os dropdowns pararam de funcionar": a regra :focus-within (auto → visible) foi retirada — trocava o estilo da seção no próprio clique do seletor; com "auto", a seção que tem o foco já é sempre calculada */
      /* largura: nada passa da janela (a janela continua com overflow normal; o que mudou foram os elementos) */
      '.mapconfig-sheet{overflow-wrap:anywhere}',
      '.mapconfig-sheet .mapconfig-toc>*{max-width:100%;min-width:0}',
      '.mapconfig-sheet .mapconfig-toc button{white-space:normal!important;text-align:left}',
      '.mapconfig-sheet .mc365-cab{flex-wrap:wrap;min-width:0;max-width:calc(100% + 32px)}',   /* [374ª B] "a parte de cima [...] deve cobrir toda a largura (do mesmo jeito que é na janela de 'configurações 2D')" — o cabeçalho usa margem negativa de 16 px dos dois lados; o max-width:100% o deixava 32 px mais estreito que a janela */
      '.mapconfig-sheet .mc365-cab>div{flex:1 1 auto!important;flex-wrap:wrap;min-width:0;justify-content:flex-end}',
      '.mapconfig-sheet :is(img,canvas,svg,video,iframe,table,pre,textarea,select,input:not([type=checkbox]):not([type=radio])){max-width:100%}',
      '.mapconfig-sheet :is(pre,code){white-space:pre-wrap;word-break:break-word}',
      '.mapconfig-sheet .mapconfig-section :is(div,label,span,p,details,summary){min-width:0}',
      '.mapconfig-sheet .mapconfig-section div[style*="nowrap"]{flex-wrap:wrap!important}',
      /* opções desta rodada */
      '.cfg370-sub{margin:8px 0 4px;padding:6px 8px;border:1px solid rgba(148,163,184,.3);border-radius:8px}',
      '.cfg370-sub .radio-opt{margin:4px 0}',
      '#cfg370-hist{position:fixed;right:24px;top:80px;width:min(560px,94vw);height:min(560px,82vh);z-index:2147482900;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:12px;display:flex;flex-direction:column;box-shadow:0 14px 36px rgba(0,0,0,.55);font:13px system-ui,sans-serif;resize:both;overflow:hidden}',
      '#cfg370-hist [data-lista]{flex:1;overflow:auto;padding:8px 10px;display:flex;flex-direction:column;gap:8px;contain:content}',
      '#cfg370-hist .it{border:1px solid #1e293b;border-radius:8px;padding:6px 8px;background:#111827}',
      '#cfg370-hist .it b{color:#93c5fd}',
      '#cfg370-hist .it .k{font:11px ui-monospace,monospace;opacity:.85;margin-top:4px;overflow-wrap:anywhere}',
    ].join('\n');
    document.head.appendChild(s);
  }
  css();

  /* ───────────── 2. cenário atrás da janela ───────────── */
  const C = {
    /* [374ª D] "verifique se ao abri-las coisas desnecessárias ficam rodando de modo a travar a rolagem e o mover" — medido: com o 3D desenhado
       por software, cada quadro do cenário atrás da janela trava ~200 ms (arrastar a janela das Configurações 3D: 880 ms de quadros longos em
       1,6 s). Padrão agora: com placa de vídeo, o cenário continua sendo desenhado; SEM placa (desenho por software), fica parado atrás das
       janelas e é refeito só ao mudar uma opção. A escolha feita na seção "🖼️ Cenário atrás desta janela" continua valendo por cima. */
    renderizar: () => { const v = ls('cenarioAtras370', null); if (v === '0') return false; if (v === '1') return true; try { return !(window.App374 && App374.software && App374.software()); } catch (e) { return true; } },
    atualizarAoMudar: () => ls('cenarioAtualizar370', '1') !== '0', /* quando não renderiza: refaz o quadro ao mudar uma opção */
    ate: 0, pulados: 0,
  };
  /* [375ª A] "ao fechar a janela de 'configurações 3D', fica sem atualização e o cenário fica estático, impossibilitando de navegar pelo cenário"
     CAUSA (reproduzida): desde a 374ª D, qualquer janela com fundo (.modal-backdrop) presa na página — até a tela de abertura ou uma janela já
     escondida — e a lista do sininho também contavam como "janela aberta"; no desenho por software o 3D parava de vez (3 quadros e mais nada).
     Agora só a própria janela "Configurações 3D", VISÍVEL, deixa o cenário parado. Para as outras janelas por cima do 3D, o cenário só espera
     enquanto uma delas está sendo rolada ou arrastada (e volta sozinho 220 ms depois). */
  const visivel = (e) => !!(e && e.isConnected && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden');
  const aberta3D = () => visivel(document.querySelector('.mapconfig-sheet:not(.mapconfig-sheet--2d)'));
  const SOBRE = '.modal-backdrop, .modal-sheet, #settings-fullscreen-overlay, #notif361, .ce374, .cr374, #doc-otim, .e320, .eL357, .radE, .pcbE, .dirE, .cineE, .crtE, .dosE';
  let mexendo = 0;
  const marcaMexer = (e) => { if (e.type === 'pointermove' && !e.buttons) return; const t = e.target; if (t && t.closest && t.closest(SOBRE)) mexendo = performance.now() + 220; };
  ['wheel', 'pointermove', 'scroll'].forEach((ev) => document.addEventListener(ev, marcaMexer, { capture: true, passive: true }));
  const emEspera = () => { const agora = performance.now(); if (C.renderizar() || agora <= C.ate) return false; return agora < mexendo || aberta3D(); };
  /** "refazer todo o quadro até que a opção seja percebida": várias opções só valem depois de remontar (texturas, sombras, LOD) — 2,5 s de quadros */
  function acordar(ms) { C.ate = Math.max(C.ate, performance.now() + (ms || 2500)); }
  function instalarLoop() {
    const V = window.View3D; if (!V || typeof V._loop !== 'function') return false; if (V.__loop370) return true;
    V.__loop370 = true; const o = V._loop;
    V._loop = function (t) {
      if (this._running && emEspera()) {
        C.pulados++; this._lastT = t; this._loopHandle = requestAnimationFrame((tt) => this._loop(tt)); return;
      }
      return o.apply(this, arguments);
    };
    return true;
  }
  if (!instalarLoop()) { let n = 0; const iv = setInterval(() => { if (instalarLoop() || ++n > 240) clearInterval(iv); }, 250); }
  /* qualquer campo mexido na janela (ou mudança vinda de fora: teste de hardware, cartão) refaz o quadro */
  ['input', 'change'].forEach((ev) => document.addEventListener(ev, (e) => { const sh = e.target && e.target.closest && e.target.closest('.mapconfig-sheet'); if (sh && C.atualizarAoMudar() && !e.target.closest('.cfg370-sub')) acordar(); }, true));
  (function ouvir() { const M = MC(); if (!M || !M.onChange) { setTimeout(ouvir, 500); return; } M.onChange(() => { if (C.atualizarAoMudar()) acordar(); }); })();

  function injetarGeral(sh) {
    const sec = sh.querySelector('#mc-sec-geral'); if (!sec || sec.querySelector('.cfg370-sub')) return;
    const d = document.createElement('div'); d.className = 'cfg370-sub';
    d.innerHTML = '<h5 class="mc-subtitulo" style="margin:0 0 4px">🖼️ Cenário atrás desta janela</h5>'
      + '<label class="radio-opt" title="Ligado (padrão): o Ver em 3D continua sendo desenhado atrás da janela de Configurações 3D, então dá para ver cada mudança na hora. Desligado: o 3D fica parado enquanto a janela está aberta (a placa de vídeo e o processador descansam e a rolagem fica mais leve)."><input type="checkbox" data-c370="atras"' + (C.renderizar() ? ' checked' : '') + '><span><span class="t">Renderizar o cenário atrás com esta janela aberta</span></span></label>'
      + '<label class="radio-opt" title="Vale quando a opção de cima está desligada. Ligado (padrão): ao mudar uma opção ou campo, o 3D volta a ser desenhado por alguns instantes (refaz o quadro inteiro até a mudança aparecer) e depois para de novo. Desligado: o cenário só é atualizado quando a janela fecha."><input type="checkbox" data-c370="aplicar"' + (C.atualizarAoMudar() ? ' checked' : '') + '><span><span class="t">Aplicar ao quadro quando mudar uma configuração</span></span></label>'
      + '<div data-c370-st style="font-size:11px;opacity:.75;margin-top:2px"></div>';
    const h4 = sec.querySelector('h4'); if (h4) h4.insertAdjacentElement('afterend', d); else sec.prepend(d);
    const st = d.querySelector('[data-c370-st]');
    const estado = () => { const a = d.querySelector('[data-c370="aplicar"]'); if (a) { a.disabled = C.renderizar(); a.closest('label').style.opacity = C.renderizar() ? '.55' : ''; } st.textContent = C.renderizar() ? 'O cenário está sendo desenhado atrás da janela.' : 'O cenário fica parado enquanto esta janela está aberta' + (C.atualizarAoMudar() ? ' (volta a ser desenhado por 2,5 s a cada mudança).' : '.'); };
    d.addEventListener('change', (e) => { const k = e.target.dataset.c370; if (!k) return; e.stopPropagation(); if (k === 'atras') lsSet('cenarioAtras370', e.target.checked ? '1' : '0'); else lsSet('cenarioAtualizar370', e.target.checked ? '1' : '0'); acordar(800); estado(); });
    estado();
  }

  /* ───────────── 4. histórico de cartões de desempenho aplicados ───────────── */
  const CH = 'historicoCartoes370', MAXH = 80;
  let hist = null, gravando = false;
  async function carregar() { if (hist) return hist; try { hist = (DB() && await DB().getSetting(CH, null)) || []; } catch (e) { hist = []; } if (!Array.isArray(hist)) hist = []; return hist; }
  async function salvar() { if (gravando) return; gravando = true; try { await DB().setSetting(CH, hist.slice(-MAXH)); } catch (e) { /* ignora */ } finally { gravando = false; } }
  const copia = (v) => (v === undefined ? null : JSON.parse(JSON.stringify(v)));
  /** quem aplicou: lido da pilha de chamadas (o teste, o otimizador de fps, o Modo leve e os cartões chamam MapConfig.set por caminhos próprios) */
  function origemDaPilha() {
    const p = String(new Error().stack || '');
    if (p.indexOf('desempenho-auto-352.js') >= 0) return /cenarioGrande/.test(p) ? 'Cenário grande (muitos móveis)' : (/testar/.test(p) ? '🧪 Teste de hardware' : '🧪 Opções da faixa do aparelho');
    if (p.indexOf('otimizador-fps.js') >= 0) return '⚡ FPS baixo › Aplicar otimização';
    if (p.indexOf('leve-353.js') >= 0) return '🪶 Modo leve';
    if (p.indexOf('desempenho-rapido-354.js') >= 0) return '⚡ Desempenho rápido';
    if (p.indexOf('otimizacao-hibrida-350.js') >= 0) return '🧩 Otimização híbrida';
    return null;
  }
  let dentroCartao = null, desfazendo = false;
  function registrar(origem, antes, depois) {
    const ks = Object.keys(depois).filter((k) => JSON.stringify(antes[k]) !== JSON.stringify(depois[k])); if (!ks.length) return null;
    const a = {}, d = {}; ks.forEach((k) => { a[k] = antes[k]; d[k] = depois[k]; });
    const e = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), data: new Date().toISOString(), origem, antes: a, depois: d };
    carregar().then(() => { hist.push(e); if (hist.length > MAXH) hist.splice(0, hist.length - MAXH); salvar(); atualizarJanela(); });
    return e;
  }
  function instalarHist() {
    const M = MC(); if (!M || typeof M.set !== 'function' || typeof M.aplicarPreset3D !== 'function') return false; if (M.__hist370) return true;
    M.__hist370 = true; const oSet = M.set, oPre = M.aplicarPreset3D;
    M.set = async function (patch) {
      const origem = desfazendo ? null : (dentroCartao || origemDaPilha());
      if (!origem || !patch || typeof patch !== 'object' || dentroCartao) return oSet.apply(this, arguments);
      let cur = this._cache; if (!cur) { try { cur = await this.get(); } catch (e) { cur = {}; } }
      const antes = {}; Object.keys(patch).forEach((k) => { antes[k] = copia(cur[k]); });
      const r = await oSet.apply(this, arguments);
      const depois = {}; Object.keys(patch).forEach((k) => { depois[k] = copia(patch[k]); });
      registrar(origem, antes, depois); return r;
    };
    M.aplicarPreset3D = async function (valores) {
      if (desfazendo) return oPre.apply(this, arguments);
      let nome = null; try { const c = await this.get(); const todos = [].concat(c.presets3D || [], this.presetsFabrica ? this.presetsFabrica() : []); const x = todos.find((y) => y.valores === valores) || todos.find((y) => JSON.stringify(y.valores) === JSON.stringify(valores)); nome = x && x.nome; } catch (e) { /* ignora */ }
      const quem = origemDaPilha(); const origem = '🃏 Cartão' + (nome ? ': ' + nome : '') + (quem ? ' (' + quem + ')' : '');
      let cur = this._cache || {}; const antes = {}; const chaves = this.PRESET_CHAVES || Object.keys(valores || {}); chaves.forEach((k) => { if (valores && Object.prototype.hasOwnProperty.call(valores, k)) antes[k] = copia(cur[k]); });
      dentroCartao = origem; let r; try { r = await oPre.apply(this, arguments); } finally { dentroCartao = null; }
      const depois = {}; Object.keys(antes).forEach((k) => { depois[k] = copia(this._cache ? this._cache[k] : valores[k]); });
      registrar(origem, antes, depois); return r;
    };
    return true;
  }
  if (!instalarHist()) { let n = 0; const iv = setInterval(() => { if (instalarHist() || ++n > 240) clearInterval(iv); }, 250); }

  /** volta as opções ao que eram antes de um registro (e, se o Modo leve estiver guardando cópia, ele também) */
  async function desfazer(e) {
    if (!e) return false; const M = MC(); if (!M) return false;
    const patch = {}; Object.keys(e.antes).forEach((k) => { patch[k] = e.antes[k] === null ? (M.DEFAULTS && k in M.DEFAULTS ? copia(M.DEFAULTS[k]) : null) : copia(e.antes[k]); });
    desfazendo = true; let cur = {}; try { cur = Object.assign({}, M._cache || await M.get()); await M.set(patch); } finally { desfazendo = false; }
    const depois = {}; Object.keys(patch).forEach((k) => { depois[k] = copia(cur[k]); });
    registrar('↩️ Voltou ao que era antes de: ' + e.origem, depois, patch);
    try { const modal = document.querySelector('.mapconfig-sheet'); if (modal && M._presetSincronizarUI) M._presetSincronizarUI(modal, M._cache); } catch (er) { /* ignora */ }
    return true;
  }
  async function ultimoDoTeste() { await carregar(); for (let i = hist.length - 1; i >= 0; i--) { if (/Teste de hardware|Opções da faixa|Cenário grande/.test(hist[i].origem) && hist[i].origem.indexOf('↩️') !== 0) return hist[i]; } return null; }

  const resumo = (o) => Object.keys(o).map((k) => k + ' = ' + (o[k] && typeof o[k] === 'object' ? JSON.stringify(o[k]) : String(o[k]))).join(' · ');
  let J = null;
  function abrirJanela() {
    if (J && J.isConnected) { J.remove(); J = null; return; }
    J = document.createElement('div'); J.id = 'cfg370-hist';
    J.innerHTML = '<div data-cab style="display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid #1e293b;cursor:move"><b style="flex:1">📜 Cartões de desempenho aplicados</b><span data-n style="opacity:.7"></span><button type="button" class="icon-btn sm" data-a="limpar" title="Apagar o histórico">🗑</button><button type="button" class="icon-btn sm" data-a="x" title="Fechar">✕</button></div>'
      + '<div style="padding:6px 10px;font-size:12px;opacity:.8;border-bottom:1px solid #1e293b">Cada vez que o teste de hardware, um cartão, o Modo leve ou a otimização de fps muda as opções do 3D, fica registrado aqui o que mudou e o que era antes. "↩️ Voltar" devolve as opções ao que eram antes daquele registro. Fica guardado no banco do app (até ' + MAXH + ' registros).</div>'
      + '<div data-lista></div>';
    document.body.appendChild(J);
    ['pointerdown', 'keydown', 'wheel'].forEach((t) => J.addEventListener(t, (e) => e.stopPropagation()));
    J.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a;
      if (a === 'x') { J.remove(); J = null; return; }
      if (a === 'limpar') { if (!confirm('Apagar o histórico de cartões aplicados?')) return; hist = []; await salvar(); atualizarJanela(); return; }
      if (a === 'voltar') { await carregar(); const x = hist.find((y) => y.id === b.dataset.id); if (x && await desfazer(x) && window.Utils) Utils.toast('↩️ Opções do 3D de volta ao que eram antes de: ' + x.origem, { type: 'ok', duration: 4000 }); }
    });
    const cab = J.querySelector('[data-cab]'); cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = J.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY; const mv = (ev) => { J.style.left = Math.max(0, r.left + ev.clientX - x0) + 'px'; J.style.top = Math.max(0, r.top + ev.clientY - y0) + 'px'; J.style.right = 'auto'; }; const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); });
    atualizarJanela();
  }
  async function atualizarJanela() {
    if (!J || !J.isConnected) return; await carregar(); const L = J.querySelector('[data-lista]');
    J.querySelector('[data-n]').textContent = hist.length + ' registro(s)';
    if (!hist.length) { L.innerHTML = '<div style="opacity:.6;padding:20px;text-align:center">Nenhum cartão aplicado ainda.</div>'; return; }
    L.innerHTML = hist.slice().reverse().map((x) => '<div class="it"><div style="display:flex;gap:6px;align-items:center"><span style="flex:1"><b>' + esc(x.origem) + '</b><br><span style="opacity:.7;font-size:11px">' + esc(new Date(x.data).toLocaleString('pt-BR')) + ' · ' + Object.keys(x.depois).length + ' opção(ões)</span></span>'
      + (x.origem.indexOf('↩️') === 0 ? '' : '<button type="button" class="btn sm secondary" data-a="voltar" data-id="' + esc(x.id) + '" title="Devolve estas opções ao valor que tinham antes deste registro">↩️ Voltar</button>') + '</div>'
      + '<div class="k">➡️ ' + esc(resumo(x.depois)) + '</div><div class="k" style="opacity:.6">antes: ' + esc(resumo(x.antes)) + '</div></div>').join('');
  }

  /* ───────────── 3. "voltar como estava antes" na seção do teste ───────────── */
  function injetarTeste() {
    const d = document.getElementById('mc-hw352'); if (!d || d.querySelector('[data-c370-voltar]')) return;
    const linha = d.querySelector('[data-hw-ac="testar"]') && d.querySelector('[data-hw-ac="testar"]').parentElement; if (!linha) return;
    const b1 = document.createElement('button'); b1.type = 'button'; b1.className = 'btn sm secondary'; b1.dataset.c370Voltar = '1'; b1.textContent = '↩️ Voltar como estava antes';
    b1.title = 'Devolve as opções do 3D ao que eram antes do último teste de hardware (ou do "Cenário grande" / "Aplicar as opções da faixa"). O que foi devolvido fica no histórico.';
    const b2 = document.createElement('button'); b2.type = 'button'; b2.className = 'btn sm secondary'; b2.dataset.c370Hist = '1'; b2.textContent = '📜 Histórico de cartões';
    b2.title = 'Lista os cartões de desempenho aplicados (teste de hardware, cartões, Modo leve, otimização de fps), com o que mudou e o que era antes.';
    linha.appendChild(b1); linha.appendChild(b2);
    const res = d.querySelector('[data-hw-res]');
    b1.addEventListener('click', async (e) => { e.preventDefault(); e.stopPropagation(); const x = await ultimoDoTeste(); if (!x) { if (res) res.textContent = 'Nenhum teste de hardware aplicado ainda nesta instalação (veja o 📜 Histórico).'; return; } await desfazer(x); if (res) res.textContent = '↩️ Opções de volta ao que eram antes de "' + x.origem + '" (' + new Date(x.data).toLocaleString('pt-BR') + ').'; });
    b2.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); abrirJanela(); });
  }

  /* a janela das Configurações 3D é montada a cada abertura: confere a cada 0,7 s (só faz algo com ela aberta) */
  setInterval(() => {
    const sh = document.querySelector('.mapconfig-sheet:not(.mapconfig-sheet--2d)'); if (!sh) return;
    try { injetarGeral(sh); } catch (e) { /* ignora */ }
    try { injetarTeste(); } catch (e) { /* ignora */ }
  }, 700);

  window.Config3D370 = { C, acordar, historico: async () => (await carregar()).slice(), desfazer, ultimoDoTeste, abrirJanela, registrar };
})();
