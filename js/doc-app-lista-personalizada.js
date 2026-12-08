/* =====================================================================================================================
 * js/doc-app-lista-personalizada.js — [338ª] 📌 LISTA PERSONALIZADA DA DOCUMENTAÇÃO (window.DocAppLista338).
 *
 * Pedido (verbatim): "Deve ser possível criar uma lista personalizada com a explicação de alguns botões e partes do app selecionadas. Deve
 * dar para selecionar (acrescentando na lista com isso) assim como no 'Exportar versão do app', no modo 'Detalhada'."
 *
 * COMO FUNCIONA
 *   • Janela "📌 Lista personalizada" (Configurações 2D › 📖 Documentação do app › "📌 Lista personalizada", ou "📌 Minha lista" no topo da
 *     documentação). Várias listas com nome (＋ nova, renomear, apagar), guardadas neste aparelho.
 *   • 🎯 Escolher na tela — como o "🎯 Escolher botões" do Exportar versão do app (aba 🔬 Detalhada): o app continua na tela, o que está sob o
 *     mouse ganha um contorno e o clique PÕE NA LISTA (não aciona o botão). Esc ou "✓ Concluir" termina. Vale em qualquer tela: cabeçalhos,
 *     ferramentas, Configurações 2D/3D, janelas de propriedades, Ver em 3D…
 *   • ➕ Minha lista em cada cartão da documentação põe aquele item.
 *   • Cada item mostra o desenho do botão, onde ele fica e a explicação da documentação (texto, opções, dicas). O que não está na
 *     documentação entra com o que a própria tela diz dele (rótulo e título).
 *   • Organizar: ↑ ↓ e ✕; 📍 mostra o botão de verdade na tela (quando ele está montado).
 *   • Usar: ▶ Apresentar (a mesma apresentação passo a passo da documentação, só com estes itens), 📋 Copiar como texto e ⬇️ Baixar como página
 *     (HTML com os desenhos, abre em qualquer navegador e imprime).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const D = () => window.DocApp;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const limpa = (s) => String(s || '').replace(/\s+/g, ' ').trim();
  const toast = (t, ty) => { try { Utils.toast(t, { type: ty || 'ok', duration: 2600 }); } catch (e) { /* ignora */ } };
  const CH = 'docApp.listas338';
  function ler() { try { const o = JSON.parse(localStorage.getItem(CH) || 'null'); if (o && o.listas) return o; } catch (e) { /* ignora */ } return { atual: 'l1', listas: { l1: { nome: 'Minha lista', itens: [] } } }; }
  function gravar(o) { try { localStorage.setItem(CH, JSON.stringify(o)); } catch (e) { toast('Não consegui guardar a lista neste aparelho (espaço cheio?).', 'warn'); } }
  const listaAtual = (o) => { o = o || ler(); if (!o.listas[o.atual]) o.atual = Object.keys(o.listas)[0]; return o.listas[o.atual]; };

  /* ═════════ itens: da documentação (k) ou montados a partir do elemento da tela ═════════ */
  function itemDoc(k) { try { return D().itens().find((x) => x.k === k) || null; } catch (e) { return null; } }
  function seletorDe(el) {
    if (el.id) return '#' + (window.CSS && CSS.escape ? CSS.escape(el.id) : el.id);
    const partes = []; let n = el;
    for (let i = 0; n && n.nodeType === 1 && i < 6 && n !== document.body; i++) {
      if (n.id) { partes.unshift('#' + (window.CSS && CSS.escape ? CSS.escape(n.id) : n.id)); break; }
      let p = n.tagName.toLowerCase(); const pai = n.parentElement; if (pai) { const irmaos = Array.from(pai.children).filter((c) => c.tagName === n.tagName); if (irmaos.length > 1) p += ':nth-of-type(' + (irmaos.indexOf(n) + 1) + ')'; }
      partes.unshift(p); n = pai;
    }
    return partes.join(' > ');
  }
  function tituloDe(el) { return el.getAttribute('title') || el.getAttribute('data-titulo-orig') || el.getAttribute('aria-label') || ''; }
  function itemDoElemento(el) {
    const label = el.closest('label'), base = label || el;
    const rot = limpa(el.getAttribute('aria-label') || (base.querySelector('.t') || {}).textContent || base.textContent || el.value || '').slice(0, 90) || el.tagName.toLowerCase();
    const desc = limpa(tituloDe(el) || (label && tituloDe(label)) || (base.querySelector('.d') || {}).textContent || '');
    return { custom: { rotulo: rot, desc, render: D().renderDe(base, 20000) || '', sel: seletorDe(el), tela: telaDe(el) } };
  }
  function telaDe(el) {
    if (el.closest('.mapconfig-sheet--2d')) return 'Configurações 2D'; if (el.closest('.mapconfig-sheet')) return 'Configurações 3D';
    if (el.closest('.map2d-props-panel')) return 'Janela de propriedades'; if (el.closest('#v3d-canvas, .camera-topbar, [id^="v3d-"]')) return 'Ver em 3D';
    if (el.closest('#map-toolsidebar, [id^="ptool-"]')) return 'Mapa 2D — ferramentas'; if (el.closest('#tbm-row0, .topbar-mapa, #map-toolctx')) return 'Mapa 2D — cabeçalho';
    if (el.closest('.topbar, #topbar-default')) return 'Cabeçalho do app'; return 'Tela do app';
  }
  /** acha o item da documentação que corresponde ao elemento (o próprio, um ancestral ou um descendente) */
  function acharNaDoc(el, varrer) {
    let lista = []; try { lista = D().itens(!!varrer); } catch (e) { return null; }
    let melhor = null;
    for (const it of lista) { const e = D().elDe(it); if (!e) continue; if (e === el) return it; if (!melhor && (e.contains(el) || el.contains(e))) melhor = it; }
    return melhor;
  }
  function adicionar(entrada) {
    const o = ler(), L = listaAtual(o), chave = entrada.k || (entrada.custom && entrada.custom.sel);
    if (L.itens.some((x) => (x.k || (x.custom && x.custom.sel)) === chave)) { toast('Já está na lista "' + L.nome + '".', 'warn'); return false; }
    L.itens.push(entrada); gravar(o); desenhar(); return true;
  }
  function adicionarK(k) { const ok = adicionar({ k }); if (ok) { const it = itemDoc(k); toast('📌 "' + ((it && it.rotulo) || k) + '" na lista "' + listaAtual().nome + '".'); } }
  /** item pronto para mostrar/apresentar (o da documentação ou um equivalente) */
  function resolver(x) {
    if (x.k) { const it = itemDoc(x.k); if (it) return it; return { k: x.k, rotulo: x.k, desc: '(este item não está mais na documentação)', area: 'app' }; }
    const c = x.custom; return { k: 'lista338:' + c.sel, rotulo: c.rotulo, desc: c.desc, area: 'app', render: c.render, sel: c.sel, _tela: c.tela };
  }
  function ondeDe(it) { const A = D().areaInfo(it.area); return it._tela ? it._tela : A.icone + ' ' + A.titulo + (it.grupo ? ' › ' + it.grupo : '') + (it.sub ? ' › ' + it.sub : ''); }
  function cartao(it, i, n, paraArquivo) {
    const DIC = (window.DOC_APP_DADOS && DOC_APP_DADOS.DICAS) || [], dicas = (it.dicas || []).map((id) => DIC.find((d) => d.id === id)).filter(Boolean);
    let h = '<div class="dal-item"' + (paraArquivo ? '' : ' data-i="' + i + '"') + '><div class="dal-num">' + (i + 1) + '</div><div class="dal-render">' + (it.render || '<button disabled>' + esc(it.rotulo) + '</button>') + '</div><div class="dal-tx"><b>' + esc(it.rotulo) + '</b><span class="dal-onde">' + esc(ondeDe(it)) + '</span>';
    if (it.desc) h += '<p>' + esc(it.desc) + '</p>'; else if (!paraArquivo) h += '<p class="dal-sem">Sem explicação na documentação — o texto é o que a tela mostra.</p>';
    if (it.opcoes && it.opcoes.length) h += '<div class="dal-op">' + (it.tipo === 'objeto' ? 'Modelos: ' : 'Opções: ') + it.opcoes.map((o) => '<span>' + esc(o) + '</span>').join('') + '</div>';
    dicas.forEach((d) => { h += '<div class="dal-dica"><b>💡 ' + esc(d.titulo) + '</b> ' + esc(d.texto) + '</div>'; });
    h += '</div>';
    if (!paraArquivo) h += '<div class="dal-ac"><button type="button" data-a="sobe" title="Subir"' + (i ? '' : ' disabled') + '>↑</button><button type="button" data-a="desce" title="Descer"' + (i < n - 1 ? '' : ' disabled') + '>↓</button><button type="button" data-a="mostrar" title="Mostrar o botão de verdade na tela (se ele estiver montado)">📍</button><button type="button" data-a="tirar" title="Tirar da lista">✕</button></div>';
    return h + '</div>';
  }

  /* ═════════ janela ═════════ */
  let jan = null;
  function abrir() {
    if (jan && jan.isConnected) { jan.remove(); jan = null; return; }
    css();
    jan = document.createElement('div'); jan.className = 'dal338'; jan.setAttribute('role', 'dialog');
    jan.innerHTML = '<div class="dal-cab"><b>📌 Lista personalizada</b><span style="flex:1"></span><button type="button" class="dal-x" data-a="fechar" title="Fechar">✕</button></div>'
      + '<div class="dal-barra"><select data-lista title="Qual lista"></select><button type="button" data-a="nova" title="Nova lista">＋</button><button type="button" data-a="renomear" title="Renomear esta lista">✎</button><button type="button" data-a="apagar" title="Apagar esta lista">🗑</button></div>'
      + '<div class="dal-barra"><button type="button" class="dal-prim" data-a="escolher" title="Aponte e clique nos botões e partes do app para pôr na lista (como o 🎯 Escolher botões do Exportar versão do app)">🎯 Escolher na tela</button><button type="button" data-a="doc" title="Abrir a documentação e usar o ➕ Minha lista de cada cartão">📖 Da documentação</button></div>'
      + '<div class="dal-lista" data-l></div>'
      + '<div class="dal-barra dal-rod"><button type="button" data-a="apresentar" title="Apresentação passo a passo só com estes itens">▶ Apresentar</button><button type="button" data-a="copiar" title="Copiar a lista como texto">📋 Copiar</button><button type="button" data-a="baixar" title="Baixar como página (HTML com os desenhos dos botões; abre em qualquer navegador e imprime)">⬇️ Baixar</button><button type="button" data-a="limpar" title="Esvaziar esta lista">Esvaziar</button></div>';
    document.body.appendChild(jan);
    ['pointerdown', 'mousedown', 'click', 'wheel', 'keydown'].forEach((t) => jan.addEventListener(t, (e) => e.stopPropagation()));
    try { if (window.JanelaArrastavel) JanelaArrastavel.ligar(jan, jan.querySelector('.dal-cab'), {}); } catch (e) { /* ignora */ }
    jan.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a]'); if (!b) return; const a = b.dataset.a, o = ler(), L = listaAtual(o);
      if (a === 'fechar') { parar(); jan.remove(); jan = null; return; }
      if (a === 'nova') { const nome = prompt('Nome da nova lista:', 'Lista ' + (Object.keys(o.listas).length + 1)); if (!nome) return; const id = 'l' + Date.now().toString(36); o.listas[id] = { nome: limpa(nome), itens: [] }; o.atual = id; gravar(o); desenhar(); return; }
      if (a === 'renomear') { const nome = prompt('Novo nome da lista:', L.nome); if (!nome) return; L.nome = limpa(nome); gravar(o); desenhar(); return; }
      if (a === 'apagar') { if (Object.keys(o.listas).length < 2) { toast('Esta é a única lista — use "Esvaziar".', 'warn'); return; } if (!confirm('Apagar a lista "' + L.nome + '"?')) return; delete o.listas[o.atual]; o.atual = Object.keys(o.listas)[0]; gravar(o); desenhar(); return; }
      if (a === 'limpar') { if (L.itens.length && confirm('Tirar os ' + L.itens.length + ' itens da lista "' + L.nome + '"?')) { L.itens = []; gravar(o); desenhar(); } return; }
      if (a === 'escolher') { escolhendo ? parar() : escolher(); return; }
      if (a === 'doc') { D().abrir(); return; }
      if (a === 'apresentar') { const its = L.itens.map(resolver); if (!its.length) { toast('A lista está vazia.', 'warn'); return; } D().apresentar(its, { voz: (function () { try { return JSON.parse(localStorage.getItem('docApp.voz') || 'true'); } catch (er) { return true; } })(), tempo: 5 }); return; }
      if (a === 'copiar') { copiar(L); return; }
      if (a === 'baixar') { baixar(L); return; }
      const card = b.closest('[data-i]'); if (!card) return; const i = +card.dataset.i;
      if (a === 'tirar') { L.itens.splice(i, 1); gravar(o); desenhar(); }
      else if (a === 'sobe' && i > 0) { [L.itens[i - 1], L.itens[i]] = [L.itens[i], L.itens[i - 1]]; gravar(o); desenhar(); }
      else if (a === 'desce' && i < L.itens.length - 1) { [L.itens[i + 1], L.itens[i]] = [L.itens[i], L.itens[i + 1]]; gravar(o); desenhar(); }
      else if (a === 'mostrar') { const it = resolver(L.itens[i]), el = D().elementoVivo(it) || (it.sel ? document.querySelector(it.sel) : null); if (!el || !el.getClientRects().length) { toast('Este botão não está na tela agora — abra a tela dele (' + ondeDe(it) + ') e tente de novo.', 'warn'); return; } el.scrollIntoView({ block: 'center', inline: 'center' }); piscar(el); }
    });
    jan.querySelector('[data-lista]').addEventListener('change', (e) => { const o = ler(); o.atual = e.target.value; gravar(o); desenhar(); });
    desenhar();
  }
  function desenhar() {
    if (!jan) return; const o = ler(), L = listaAtual(o);
    jan.querySelector('[data-lista]').innerHTML = Object.keys(o.listas).map((id) => '<option value="' + esc(id) + '"' + (id === o.atual ? ' selected' : '') + '>' + esc(o.listas[id].nome) + ' (' + o.listas[id].itens.length + ')</option>').join('');
    const its = L.itens.map(resolver);
    jan.querySelector('[data-l]').innerHTML = its.length ? its.map((it, i) => cartao(it, i, its.length)).join('') : '<div class="dal-vazio">A lista está vazia. Use <b>🎯 Escolher na tela</b> e clique nos botões e partes do app que quer explicar, ou o <b>➕ Minha lista</b> nos cartões da documentação.</div>';
  }
  function piscar(el) { const r = el.getBoundingClientRect(), s = document.createElement('div'); s.className = 'dal-pisca'; Object.assign(s.style, { left: (r.left - 5) + 'px', top: (r.top - 5) + 'px', width: (r.width + 10) + 'px', height: (r.height + 10) + 'px' }); document.body.appendChild(s); setTimeout(() => s.remove(), 2200); }

  /* ═════════ 🎯 escolher na tela ═════════ */
  let escolhendo = false, faixa = null, contorno = null, alvo = null, varreu = false;
  const CAND = 'button, [role=button], select, input, textarea, label, a[href], .map-panel-field, .mapconfig-section > h4, h4, .map2d-toolctx-label, [title], [data-titulo-orig]';
  const fora = (el) => !el || el.closest('.dal338, .dal-faixa, .dal-contorno, .titulo-script-balao, .docapp-pres, .docapp-spot');
  function candidato(t) { if (!t || !t.closest || fora(t)) return null; const c = t.closest(CAND); return c && c !== document.body && !fora(c) ? c : null; }
  function escolher() {
    escolhendo = true; varreu = false; css();
    faixa = document.createElement('div'); faixa.className = 'dal-faixa'; faixa.innerHTML = '🎯 Clique nos botões e partes do app para pôr na lista <b>"' + esc(listaAtual().nome) + '"</b> — o clique não aciona o botão. <button type="button" data-fim>✓ Concluir (Esc)</button>';
    document.body.appendChild(faixa); faixa.querySelector('[data-fim]').onclick = (e) => { e.stopPropagation(); parar(); };
    contorno = document.createElement('div'); contorno.className = 'dal-contorno'; document.body.appendChild(contorno);
    window.addEventListener('mousemove', mover, true); ['pointerdown', 'mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu'].forEach((t) => window.addEventListener(t, engolir, true)); window.addEventListener('keydown', tecla, true);
    const b = jan && jan.querySelector('[data-a="escolher"]'); if (b) { b.textContent = '✓ Concluir escolha'; b.classList.add('ativo'); }
  }
  function parar() {
    if (!escolhendo) return; escolhendo = false;
    window.removeEventListener('mousemove', mover, true); ['pointerdown', 'mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu'].forEach((t) => window.removeEventListener(t, engolir, true)); window.removeEventListener('keydown', tecla, true);
    if (faixa) faixa.remove(); if (contorno) contorno.remove(); faixa = contorno = alvo = null;
    const b = jan && jan.querySelector('[data-a="escolher"]'); if (b) { b.textContent = '🎯 Escolher na tela'; b.classList.remove('ativo'); }
  }
  function mover(e) {
    const c = candidato(e.target); alvo = c;
    if (!c) { contorno.style.display = 'none'; return; }
    const r = c.getBoundingClientRect(); Object.assign(contorno.style, { display: 'block', left: (r.left - 3) + 'px', top: (r.top - 3) + 'px', width: (r.width + 6) + 'px', height: (r.height + 6) + 'px' });
    contorno.dataset.rot = limpa(c.getAttribute('aria-label') || c.textContent || tituloDe(c)).slice(0, 50);
  }
  function engolir(e) {
    if (fora(e.target)) return;
    e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation();
    if (e.type !== 'click') return;
    const c = candidato(e.target); if (!c) return;
    let it = acharNaDoc(c, false); if (!it && !varreu) { varreu = true; it = acharNaDoc(c, true); }
    const ok = adicionar(it ? { k: it.k } : itemDoElemento(c));
    if (ok) { piscar(c); toast('📌 ' + (it ? '"' + it.rotulo + '" (da documentação)' : '"' + itemDoElemento(c).custom.rotulo + '" (texto da tela)') + ' na lista.'); }
  }
  function tecla(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); parar(); } }

  /* ═════════ copiar / baixar ═════════ */
  function copiar(L) {
    const its = L.itens.map(resolver); if (!its.length) { toast('A lista está vazia.', 'warn'); return; }
    const txt = L.nome + '\n\n' + its.map((it, i) => (i + 1) + '. ' + it.rotulo + ' — ' + ondeDe(it) + (it.desc ? '\n   ' + it.desc : '') + (it.opcoes && it.opcoes.length ? '\n   Opções: ' + it.opcoes.join('; ') : '')).join('\n\n');
    const fim = () => toast('📋 Lista "' + L.nome + '" copiada (' + its.length + ' itens).');
    try { navigator.clipboard.writeText(txt).then(fim, () => { prompt('Copie o texto:', txt); }); } catch (e) { prompt('Copie o texto:', txt); }
  }
  function baixar(L) {
    const its = L.itens.map(resolver); if (!its.length) { toast('A lista está vazia.', 'warn'); return; }
    const html = '<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>' + esc(L.nome) + '</title><style>' + cssLista(true) + '</style></head><body><h1>📌 ' + esc(L.nome) + '</h1><p class="dal-onde">Catalogação de Itens — ' + its.length + ' itens · ' + new Date().toLocaleDateString('pt-BR') + '</p><div class="dal-lista">' + its.map((it, i) => cartao(it, i, its.length, true)).join('') + '</div></body></html>';
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([html], { type: 'text/html' })); a.download = (L.nome || 'lista').replace(/[\\/:*?"<>|]+/g, '-') + '.html'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    toast('⬇️ "' + a.download + '" baixado.');
  }
  function cssLista(arquivo) {
    return (arquivo ? 'body{font:14px/1.45 system-ui,sans-serif;max-width:900px;margin:24px auto;padding:0 16px;color:#1f2937}h1{font-size:22px;margin:0}.dal-item{border:1px solid #d1d5db}' : '')
      + '.dal-item{display:grid;grid-template-columns:26px 150px 1fr auto;gap:8px;align-items:start;padding:8px;border-radius:9px;margin:6px 0;background:rgba(127,127,127,.06)}.dal-num{font-weight:700;opacity:.55;text-align:right}'
      + '.dal-render{max-width:150px;overflow:hidden;pointer-events:none;font-size:12px}.dal-render *{max-width:100%}.dal-tx b{display:block}.dal-onde{display:block;font-size:11.5px;opacity:.65;margin:1px 0 3px}.dal-tx p{margin:2px 0;font-size:12.5px}.dal-sem{opacity:.6;font-style:italic}'
      + '.dal-op{font-size:12px;margin-top:3px}.dal-op span{display:inline-block;border:1px solid rgba(127,127,127,.35);border-radius:5px;padding:0 5px;margin:1px 3px 1px 0}.dal-dica{font-size:12px;margin-top:4px;padding:4px 6px;border-left:3px solid #f59e0b;background:rgba(245,158,11,.1);border-radius:4px}';
  }
  function css() {
    if (document.getElementById('dal338-css')) return; const s = document.createElement('style'); s.id = 'dal338-css';
    s.textContent = '.dal338{position:fixed;z-index:2147483200;right:18px;top:70px;width:min(560px,calc(100vw - 24px));max-height:calc(100vh - 90px);display:flex;flex-direction:column;background:var(--bg-elev,#1b1f27);color:var(--text,#e8eaed);border:1px solid var(--border,#3a4250);border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.5);font:13px/1.35 system-ui,sans-serif}'
      + '.dal338 .dal-cab{display:flex;align-items:center;gap:8px;padding:9px 12px;border-bottom:1px solid var(--border,#3a4250);cursor:move}.dal338 button{border:1px solid var(--border,#3a4250);background:transparent;color:inherit;border-radius:6px;padding:3px 9px;cursor:pointer}.dal338 button:hover:not([disabled]){border-color:var(--accent,#4f8cff)}.dal338 button[disabled]{opacity:.35}'
      + '.dal338 .dal-barra{display:flex;gap:6px;align-items:center;padding:6px 12px;flex-wrap:wrap}.dal338 .dal-barra select{flex:1;min-width:0}.dal338 .dal-prim{background:var(--accent,#4f8cff);color:#fff;border-color:transparent}.dal338 .dal-prim.ativo{background:#facc15;color:#1c1917}'
      + '.dal338 .dal-lista{flex:1;overflow:auto;padding:2px 12px}.dal338 .dal-rod{border-top:1px solid var(--border,#3a4250)}.dal338 .dal-vazio{opacity:.7;padding:14px 4px;font-size:12.5px}.dal338 .dal-ac{display:flex;flex-direction:column;gap:3px}.dal338 .dal-ac button{padding:1px 6px}'
      + '.dal-faixa{position:fixed;z-index:2147483300;left:50%;top:8px;transform:translateX(-50%);background:#facc15;color:#1c1917;font:600 13px system-ui,sans-serif;padding:7px 12px;border-radius:9px;box-shadow:0 6px 20px rgba(0,0,0,.4)}.dal-faixa button{margin-left:8px;border:0;border-radius:6px;padding:3px 10px;background:#1c1917;color:#fde68a;cursor:pointer;font-weight:700}'
      + '.dal-contorno{position:fixed;z-index:2147483250;pointer-events:none;border:2px dashed #facc15;border-radius:6px;background:rgba(250,204,21,.12);display:none}.dal-contorno::after{content:attr(data-rot);position:absolute;left:0;top:100%;margin-top:3px;background:#1c1917;color:#fde68a;font:11px system-ui,sans-serif;padding:1px 6px;border-radius:4px;white-space:nowrap}'
      + '.dal-pisca{position:fixed;z-index:2147483260;pointer-events:none;border-radius:8px;box-shadow:0 0 0 3px #22c55e,0 0 18px #22c55e;animation:dal338p .55s ease-in-out 4}@keyframes dal338p{50%{box-shadow:0 0 0 3px transparent}}'
      + cssLista(false);
    document.head.appendChild(s);
  }

  window.DocAppLista338 = { abrir, adicionarK, adicionar, escolher, parar, ler };
})();
