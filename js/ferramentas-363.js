/* js/ferramentas-363.js — [363ª, lote A] JANELA "FERRAMENTAS" CONFIGURÁVEL (window.Ferramentas363)
 *
 * Pedido (verbatim): "Sobre a janela 'Ferramentas', nas configurações 2D, deve ter como configurá-la. Verifique o que já tem. Deve ser possível
 * ativar/desativar o redimensionamento vertical e o horizontal, independentes. Deve ser possível diminuir/aumentar o tamanho dos botões e textos.
 * Deve ser possível ocultar/exibir o texto de cada botão, deve ser possível ocultar/exibir cada botão, reposicioná-los, também, fazer com que ocupem
 * duas células ou 4 células conforme o tamanho da grade de botões. Assim como os objetos 'Porta', 'Janela', 'Piso' e 'Parede' ficam na janela,
 * deve ser possível colocar outros objetos. Os botões do cabeçalho e do rodapé devem ser possível colocar ali também. [...] em qualquer um dos
 * três (reciprocamente entre eles) [...] Não simplesmente trocar de posição, mas também poder colocar botões espelho."
 * O que já havia: Configurações 2D › distribuição da janela Ferramentas (js/botoeslayout.js) — arrastar para reordenar, ocultar e acrescentar
 * (inclusive qualquer objeto do catálogo, como botão "obj:…"). O que esta rodada acrescenta (Configurações 2D › "🧰 Janela Ferramentas — tamanho e
 * células"): redimensionar na horizontal e/ou na vertical (alças nas bordas; cada direção liga/desliga), tamanho dos botões e do texto, e "Por
 * botão…" (texto sim/não e 1, 2 ou 4 células); número de colunas da grade (Configurações 2D; padrão 2). Os botões do cabeçalho, do rodapé e da janela vão de
 * um lugar a outro (e como espelho) pelo ✏️ Personalizar os botões (js/botoes-espelho-362.js, que agora conhece a janela Ferramentas).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Ferramentas363) return;
  const LS = 'ferrcfg363', PAD = { redimH: true, redimV: true, tamBtn: 100, tamTxt: 100, semTexto: [], celulas: {}, tam: null, colunas: 2 };
  const ler = () => { try { return Object.assign({}, PAD, JSON.parse(localStorage.getItem(LS) || '{}') || {}); } catch (e) { return Object.assign({}, PAD); } };
  const gravar = (c) => { try { localStorage.setItem(LS, JSON.stringify(c)); } catch (e) { /* ignora */ } aplicarCss(); };
  const sb = () => document.getElementById('map-toolsidebar'), grade = () => document.querySelector('#map-toolsidebar .map2d-toolsidebar-grid');
  const chave = (b) => (b.dataset.ptool ? '[data-ptool="' + b.dataset.ptool + '"]' : b.id ? '#' + b.id : b.dataset.act ? '[data-act="' + b.dataset.act + '"]' : null);
  const st = document.createElement('style'); st.id = 'f363-dyn'; (document.head || document.documentElement).appendChild(st);
  function aplicarCss() {
    const c = ler(), E = (+c.tamBtn || 100) / 100, T = (+c.tamTxt || 100) / 100;
    let s = '#map-toolsidebar .map2d-ptool-btn,#map-toolsidebar .map2d-toolsidebar-grid>button{width:auto;min-width:' + Math.round(58 * E) + 'px;font-size:' + (18 * E).toFixed(1) + 'px;padding:' + Math.round(7 * E) + 'px 4px ' + Math.round(6 * E) + 'px}'
      + '#map-toolsidebar .map2d-ptool-btn span,#map-toolsidebar .map2d-toolsidebar-grid>button span{font-size:' + (9 * T).toFixed(1) + 'px}'
      + '#map-toolsidebar .map2d-ptool-btn svg{width:' + Math.round(20 * E) + 'px;height:' + Math.round(20 * E) + 'px}';
    (c.semTexto || []).forEach((k) => { s += '#map-toolsidebar ' + k + ' span{display:none!important}'; });
    /* [375ª H] "Ao se selecionar '4 células', deveria ocupar 4 células, porém continua apenas com 2 células." — causa: o botão pegava 2 colunas × 2
       linhas, mas com a grade de 2 colunas não sobra vizinho nessas linhas; uma linha vazia mede só o que o próprio botão pede, e as duas juntas
       ficavam da altura de uma. A altura agora é a de 2 linhas (medida num botão de 1 célula, em ligar()) + o espaço entre elas. */
    const nCol = Math.max(1, Math.round(+c.colunas || 2)), larg = nCol > 1 ? 'grid-column:span 2;' : '';
    Object.keys(c.celulas || {}).forEach((k) => { const n = +c.celulas[k]; if (n === 2) s += '#map-toolsidebar ' + k + '{' + larg + '}'; if (n === 4) s += '#map-toolsidebar .map2d-toolsidebar-grid>button' + k + '{' + larg + 'grid-row:span 2;min-height:calc(2*var(--f363-cel,' + Math.round(50 * E) + 'px) + var(--f363-gap,3px));font-size:' + (26 * E).toFixed(1) + 'px}#map-toolsidebar .map2d-toolsidebar-grid>button' + k + ' .f364-ico{font-size:' + (30 * E).toFixed(1) + 'px}#map-toolsidebar .map2d-toolsidebar-grid>button' + k + ' svg{width:' + Math.round(34 * E) + 'px;height:' + Math.round(34 * E) + 'px}'; });
    if (!c.redimH) s += '#map-toolsidebar>.map-panel-resize-handle.dir-e,#map-toolsidebar>.map-panel-resize-handle.dir-w{display:none}';
    if (!c.redimV) s += '#map-toolsidebar>.map-panel-resize-handle.dir-n,#map-toolsidebar>.map-panel-resize-handle.dir-s{display:none}';
    if (!c.redimH || !c.redimV) s += '#map-toolsidebar>.map-panel-resize-handle.dir-ne,#map-toolsidebar>.map-panel-resize-handle.dir-nw,#map-toolsidebar>.map-panel-resize-handle.dir-se,#map-toolsidebar>.map-panel-resize-handle.dir-sw{display:none}';
    st.textContent = s;
  }
  aplicarCss();
  function ligar() {
    const p = sb(), M = window.MapView; if (!p || !M || !M._makePanelResizable) return;
    if (!p._f363) {
      p._f363 = true; const c = ler();
      try { M._makePanelResizable(p, { minWidth: 70, minHeight: 120, maxWidth: Math.max(600, innerWidth - 20), maxHeight: Math.max(300, innerHeight - 40), onResizeEnd: (w, h) => { const c2 = ler(); c2.tam = { w, h }; gravar(c2); } }); } catch (e) { /* ignora */ }
      if (c.tam && c.tam.w) { p.style.width = c.tam.w + 'px'; p.style.height = c.tam.h + 'px'; }
    }
    /* [363ª] número de colunas FIXO (Configurações 2D; padrão 2). Antes a quantidade era calculada pela largura da grade, mas a janela se ajusta
       ao conteúdo: cada coluna a mais alargava a grade, que no ciclo seguinte ganhava outra coluna — até sobrar uma linha só. */
    const g = grade(); if (!g) return; const c = ler(), max = maxColunas(), n = Math.max(1, Math.min(max, Math.round(+c.colunas || 2))), quer = 'repeat(' + n + ', minmax(0, 1fr))';
    if (g.style.gridTemplateColumns !== quer) g.style.gridTemplateColumns = quer;
    if (Object.keys(c.celulas || {}).some((k) => +c.celulas[k] === 4)) {   /* [375ª H] altura de uma célula = a altura mediana dos botões de 1 ou 2 células */
      const hs = [...g.children].filter((b) => +(c.celulas || {})[chave(b)] !== 4 && b.offsetHeight).map((b) => b.offsetHeight).sort((x, y) => x - y), h = hs[hs.length >> 1] || 0;
      const gap = parseFloat(getComputedStyle(g).rowGap) || 0; if (h && g.style.getPropertyValue('--f363-cel') !== h + 'px') g.style.setProperty('--f363-cel', h + 'px'); if (g.style.getPropertyValue('--f363-gap') !== gap + 'px') g.style.setProperty('--f363-gap', gap + 'px');
    }
    const inp = document.querySelector('#f363-sec [data-f="colunas"]'); if (inp && +inp.max !== max) { inp.max = max; const sp = document.querySelector('#f363-sec [data-v="colunasMax"]'); if (sp) sp.textContent = 'de 1 a ' + max; }
  }
  /** Máximo de colunas: todos os botões visíveis numa linha só. */
  function maxColunas() { const g = grade(); if (!g) return 12; const n = [...g.children].filter((b) => b.offsetParent !== null || getComputedStyle(b).display !== 'none').length; return Math.max(1, n || 12); }
  setInterval(() => { try { ligar(); secao(); } catch (e) { /* ignora */ } }, 700);

  /* ── Configurações 2D ── */
  function secao() {
    const ref = document.getElementById('c363-sec') || document.getElementById('be335-sec'); if (!ref || document.getElementById('f363-sec')) return;
    const c = ler(), d = document.createElement('div'); d.id = 'f363-sec';
    d.innerHTML = '<h5 class="mc-subtitulo" style="margin-top:12px">🧰 Janela Ferramentas — tamanho e células</h5>'
      + '<label style="display:flex;gap:6px;align-items:center;font-size:12.5px"><input type="checkbox" data-f="redimH"' + (c.redimH ? ' checked' : '') + '> Redimensionar na horizontal (bordas esquerda/direita)</label>'
      + '<label style="display:flex;gap:6px;align-items:center;font-size:12.5px"><input type="checkbox" data-f="redimV"' + (c.redimV ? ' checked' : '') + '> Redimensionar na vertical (bordas de cima/baixo)</label>'
      + '<label style="display:flex;gap:6px;align-items:center;font-size:12.5px" title="Quantas colunas de botões a janela Ferramentas tem (1 = uma coluna; o máximo deixa todos os botões numa linha só)">Colunas <input type="number" min="1" max="' + maxColunas() + '" step="1" data-f="colunas" value="' + (Math.round(+c.colunas) || 2) + '" style="width:64px"> <span data-v="colunasMax" style="opacity:.7">de 1 a ' + maxColunas() + '</span><button type="button" class="btn secondary sm" data-fa="col2" title="Volta para 2 colunas (padrão do app)">2 (padrão)</button></label>'
      + '<label style="display:flex;gap:6px;align-items:center;font-size:12.5px">Tamanho dos botões <input type="range" min="60" max="180" step="5" data-f="tamBtn" value="' + c.tamBtn + '" style="flex:1"> <span data-v="tamBtn">' + c.tamBtn + '%</span></label>'
      + '<label style="display:flex;gap:6px;align-items:center;font-size:12.5px">Tamanho do texto <input type="range" min="60" max="220" step="5" data-f="tamTxt" value="' + c.tamTxt + '" style="flex:1"> <span data-v="tamTxt">' + c.tamTxt + '%</span></label>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px"><button type="button" class="btn secondary sm" data-fa="por">Por botão… (texto, 1/2/4 células)</button><button type="button" class="btn secondary sm" data-fa375="por" data-fa="porpad" title="Todos os botões com texto e 1 célula">↺ Padrão</button><button type="button" class="btn secondary sm" data-fa="pers" title="Levar botões do cabeçalho e do rodapé para a janela Ferramentas e vice-versa (mover ou espelhar)">✏️ Trocar botões entre cabeçalho, rodapé e Ferramentas…</button><button type="button" class="btn secondary sm" data-fa="tam">↺ Tamanho da janela de fábrica</button></div>'
      + '<div style="font-size:11.5px;opacity:.75;margin-top:3px">Ordem, ocultar e acrescentar botões e objetos: a distribuição da janela Ferramentas nestas configurações (arraste; ＋ inclui qualquer objeto do catálogo).</div>';
    ref.parentNode.insertBefore(d, ref.nextSibling);
    d.addEventListener('input', (e) => { const k = e.target.dataset.f; if (!k || e.target.type !== 'range') return; const c2 = ler(); c2[k] = +e.target.value; d.querySelector('[data-v="' + k + '"]').textContent = c2[k] + '%'; gravar(c2); });
    d.addEventListener('change', (e) => { const k = e.target.dataset.f; if (!k) return; const c2 = ler();
      if (k === 'colunas') { const v = Math.max(1, Math.min(maxColunas(), Math.round(+e.target.value) || 2)); e.target.value = v; c2.colunas = v; gravar(c2); ligar(); return; }
      if (e.target.type !== 'checkbox') return; c2[k] = e.target.checked; gravar(c2); });
    d.addEventListener('click', (e) => { const a = e.target.closest('[data-fa]'); if (!a) return; e.preventDefault();
      if (a.dataset.fa === 'col2') { const c2 = ler(); c2.colunas = 2; gravar(c2); const i = d.querySelector('[data-f="colunas"]'); if (i) i.value = 2; ligar(); return; }
      if (a.dataset.fa === 'por') porBotao(); else if (a.dataset.fa === 'porpad') porPadrao(); else if (a.dataset.fa === 'pers') { if (window.BotoesEspelho362) BotoesEspelho362.modo(true); } else { const c2 = ler(); c2.tam = null; gravar(c2); const p = sb(); if (p) { p.style.width = ''; p.style.height = ''; } } });
  }
  let jan = null;
  function porBotao() {
    if (jan) jan.remove(); const g = grade(), c = ler(); if (!g) { try { Utils.toast('Abra a janela Ferramentas (🔨) primeiro.', { type: 'warn' }); } catch (e) { /* ignora */ } return; }
    const bs = [...g.querySelectorAll(':scope > button')].filter((b) => chave(b));
    jan = document.createElement('div'); jan.dataset.deConfig = '1'; jan.style.cssText = 'position:fixed;right:20px;top:70px;z-index:100010;width:min(400px,94vw);max-height:76vh;display:flex;flex-direction:column;background:var(--bg-elev-1,#1f242b);color:var(--text,#e6e9ee);border:1px solid var(--border,#3a4250);border-radius:10px;box-shadow:0 12px 36px rgba(0,0,0,.5);font:12.5px system-ui,sans-serif';
    /* [375ª H] "aparece apenas o checkbox e um dropdown, porém não aparecer o desenho do botão, para que se saiba que se trata dele" — cada linha
       mostra o próprio botão (cópia com o ícone, o texto e as cores de agora), no formato das células escolhidas; ↺ Padrão no rodapé */
    jan.id = 'f363-por'; const q = (k) => k.replace(/"/g, '&quot;');
    jan.innerHTML = '<div data-cab style="display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid var(--border,#3a4250);cursor:move"><b style="flex:1">🧰 Botões da janela Ferramentas</b><button type="button" class="icon-btn sm" data-x title="Fechar">✕</button></div><div data-lista style="overflow:auto;padding:6px 10px">'
      + bs.map((b) => { const k = chave(b), n = +((c.celulas || {})[k]) || 1, sem = (c.semTexto || []).indexOf(k) >= 0, nome = (window.Ferramentas363 && Ferramentas363.nomeBotao ? Ferramentas363.nomeBotao(b) : b.title || k);
        return '<div style="display:flex;gap:8px;align-items:center;padding:4px 0;border-bottom:1px solid rgba(255,255,255,.05)"><span data-des="' + q(k) + '" style="flex:0 0 104px;display:flex;justify-content:center"></span><span style="flex:1;min-width:0">' + nome.replace(/</g, '&lt;') + '</span><label title="Mostrar o texto do botão" style="flex:0 0 auto;display:inline-flex;gap:4px;align-items:center;white-space:nowrap;width:auto;margin:0"><input style="width:auto;margin:0"  type="checkbox" data-t="' + q(k) + '"' + (sem ? '' : ' checked') + '> texto</label><select data-c="' + q(k) + '" style="flex:0 0 132px;width:132px;padding:4px 6px;font-size:12px" title="Quantas células da grade o botão ocupa">'
          + [[1, '1 célula'], [2, '2 células (largo)'], [4, '4 células (2 × 2)']].map(([v, r]) => '<option value="' + v + '"' + (n === v ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></div>'; }).join('')
      + '</div><div style="display:flex;gap:8px;align-items:center;padding:8px 10px;border-top:1px solid var(--border,#3a4250)"><button type="button" class="btn secondary sm" data-fa375="por" title="Todos os botões com texto e 1 célula">↺ Padrão</button><span style="flex:1"></span><button type="button" class="btn sm" data-ok>✓ Pronto</button></div>';
    const desenhos = () => { const c2 = ler(); bs.forEach((b) => { const k = chave(b), h = [...jan.querySelectorAll('[data-des]')].find((x) => x.dataset.des === k); if (!h) return; const n = +((c2.celulas || {})[k]) || 1, cl = b.cloneNode(true), cs = getComputedStyle(b); cl.removeAttribute('id'); cl.querySelectorAll('[id]').forEach((x) => x.removeAttribute('id')); cl.tabIndex = -1; cl.disabled = false;
      cl.style.cssText = 'pointer-events:none;box-sizing:border-box;display:flex;flex-direction:' + cs.flexDirection + ';align-items:center;justify-content:center;gap:2px;width:' + (n === 1 ? 50 : 100) + 'px;min-width:0;height:' + (n === 4 ? 92 : 46) + 'px;padding:2px;background:' + cs.backgroundColor + ';color:' + cs.color + ';border:' + cs.borderTopWidth + ' solid ' + cs.borderTopColor + ';border-radius:' + cs.borderTopLeftRadius + ';font-size:' + (n === 4 ? 26 : 18) + 'px';
      cl.querySelectorAll('span').forEach((s) => { s.style.cssText = 'display:' + ((c2.semTexto || []).indexOf(k) >= 0 ? 'none' : 'block') + ';font-size:9px;line-height:1.1;overflow:hidden;max-height:20px;margin:0'; }); cl.querySelectorAll('svg').forEach((s) => { s.style.width = s.style.height = (n === 4 ? 30 : 20) + 'px'; }); h.replaceChildren(cl); }); };
    desenhos();
    document.body.appendChild(jan); jan.querySelector('[data-x]').onclick = jan.querySelector('[data-ok]').onclick = () => { jan.remove(); jan = null; };
    jan.querySelector('[data-fa375]').onclick = () => { porPadrao(); };
    try { if (window.JanelaArrastavel) JanelaArrastavel.ligar(jan, jan.querySelector('[data-cab]')); } catch (e) { /* ignora */ }
    jan.addEventListener('change', (e) => { const c2 = ler(); const t = e.target;
      if (t.dataset.t) { const L = (c2.semTexto || []).filter((x) => x !== t.dataset.t); if (!t.checked) L.push(t.dataset.t); c2.semTexto = L; }
      if (t.dataset.c) { c2.celulas = Object.assign({}, c2.celulas); if (+t.value === 1) delete c2.celulas[t.dataset.c]; else c2.celulas[t.dataset.c] = +t.value; }
      gravar(c2); desenhos(); });
  }
  /* [375ª H] "No botão 'Por botão… (texto, 1/2/4 células)', deve ter um '↺ Padrão', ao seu lado." */
  function porPadrao() { const c2 = ler(); c2.semTexto = []; c2.celulas = {}; gravar(c2); if (jan) porBotao(); }
  const nomeBotao = (b) => { const s = b.querySelector(':scope > span'); return String((s && s.textContent) || String(b.title || '').split(/[:.]/)[0] || b.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40); };
  (window.FABRICA375 = window.FABRICA375 || []).push(['[data-fa375="por"]', () => { const c = ler(); return !(c.semTexto || []).length && !Object.keys(c.celulas || {}).length; }]);
  window.Ferramentas363 = { ler, aplicarCss, porBotao, porPadrao, nomeBotao, ligar };
})();
