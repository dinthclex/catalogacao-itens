/* comum/tela.js: o que a página e o programa têm em comum: elementos, campos das opções, conversa com o servidor local e o resultado. */
(function () {
  'use strict';
  const C = window.COMPOR;
  /** cria um elemento; texto entra sempre como texto, nunca como HTML */
  function h(tag, at, ...filhos) {
    const e = document.createElement(tag); for (const k in at || {}) { const v = at[k]; if (v == null || v === false) continue; if (k.startsWith('on')) e.addEventListener(k.slice(2), v); else if (k in e && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v); }
    filhos.flat().forEach((f) => { if (f != null && f !== false) e.append(f); }); return e;
  }
  const num = (n, c = 0) => n.toLocaleString('pt-BR', { maximumFractionDigits: c, minimumFractionDigits: c });
  const tam = (b) => (b < 1024 ? num(b) + ' B' : b < 1048576 ? num(b / 1024) + ' KB' : num(b / 1048576, b < 104857600 ? 1 : 0) + ' MB');

  /* ---------- servidor local ---------- */
  const ligado = /^http:$/.test(location.protocol) && location.hostname === '127.0.0.1';
  async function pede(nome, corpo) {
    let r; try { r = await fetch('/api/' + nome, { method: 'POST', headers: { 'x-compor': '1', 'content-type': 'application/json' }, body: JSON.stringify(corpo || {}) }); } catch (e) { throw new Error('A ferramenta foi fechada. Abra de novo pelo arquivo .bat ou .sh.'); }
    if (!r.ok) { let t = await r.text(); try { t = JSON.parse(t).erro; } catch (e) { /* já é texto */ } throw new Error(t); } return r;
  }
  const api = async (nome, corpo) => (await pede(nome, corpo)).json();
  /** compor ou analisar: chama ouvir({ t, v }) a cada passo e devolve o resultado */
  async function trabalho(nome, cfg, ouvir) {
    const l = (await pede(nome, { cfg })).body.pipeThrough(new TextDecoderStream()).getReader(); let resto = '';
    for (;;) { const { value, done } = await l.read(); if (done) throw new Error('A composição parou sem responder.'); resto += value; const L = resto.split('\n'); resto = L.pop();
      for (const x of L) { if (!x) continue; const m = JSON.parse(x); if (m.t === 'fim') return m.v; if (m.t === 'erro') throw new Error(m.v); if (ouvir) ouvir(m); } }
  }
  function manterVivo() { if (ligado) fetch('/api/vivo', { headers: { 'x-compor': '1' } }).then((r) => r.body.pipeTo(new WritableStream())).catch(() => {}); }

  /* ---------- escolher pasta ---------- */
  function escolherPasta(inicio) {
    return new Promise((ok) => {
      let atual = null; const L = h('ul', { class: 'lista-pastas' }), onde = h('code', {}), dica = h('p', { class: 'nota' }), usar = h('button', { class: 'bt forte', type: 'button', onclick: () => fechar(atual) }, 'Usar esta pasta');
      const d = h('dialog', { 'aria-label': 'Escolher a pasta do projeto' }, h('h3', {}, 'Pasta do projeto'), h('p', { style: 'margin-top:8px;overflow-wrap:anywhere' }, onde), L, dica, h('div', { class: 'linha fim', style: 'margin-top:12px' }, h('button', { class: 'bt', type: 'button', onclick: () => fechar(null) }, 'Cancelar'), usar));
      const fechar = (v) => { d.close(); d.remove(); ok(v); }; d.addEventListener('cancel', (e) => { e.preventDefault(); fechar(null); });
      const ir = async (p) => { try { const r = await api('pastas', { pasta: p }); atual = r.pasta; onde.textContent = r.pasta || 'Unidades deste computador'; usar.disabled = !r.pasta; dica.textContent = r.temPagina ? 'Tem um index.html aqui.' : 'Não tem index.html aqui.'; L.replaceChildren(...(r.acima != null ? [h('li', {}, h('button', { type: 'button', onclick: () => ir(r.acima) }, '↑ Pasta acima'))] : []), ...r.itens.map((x) => h('li', {}, h('button', { type: 'button', onclick: () => ir(x.caminho) }, x.nome)))); L.scrollTop = 0; } catch (e) { dica.textContent = 'Não deu para abrir: ' + e.message; if (atual === null) ir(''); } };
      document.body.append(d); d.showModal(); ir(inicio);
    });
  }

  /* ---------- campos ---------- */
  function campo(o, F) {
    const id = 'op-' + o.id, falha = h('div', { class: 'falha', role: 'alert' }), dica = h('div', { class: 'dica' }); let ctl, por;
    const muda = (v) => { try { const x = C.converter(o.id, v); if (o.id === 'projeto' && !x) throw new Error('Diga a pasta do projeto'); falha.textContent = ''; ctl.querySelector('input,textarea,select').removeAttribute('aria-invalid'); F.invalidos.delete(o.id); F.cfg[o.id] = x; F.avisar(o.id); } catch (e) { falha.textContent = e.message; F.invalidos.add(o.id); ctl.querySelector('input,textarea,select').setAttribute('aria-invalid', 'true'); F.avisar(o.id); } };
    if (o.tipo === 'sim') { const i = h('input', { type: 'checkbox', role: 'switch', id, onchange: () => { muda(i.checked); s.textContent = i.checked ? 'Ligado' : 'Desligado'; } }), s = h('span'); ctl = h('label', { class: 'chave' }, i, s); por = (v) => { i.checked = v; s.textContent = v ? 'Ligado' : 'Desligado'; }; } else if (o.tipo === 'escolha') { const s = h('select', { id, onchange: () => { muda(s.value); expl(); } }, o.escolhas.map((e) => h('option', { value: e[0] }, e[1]))), expl = () => { dica.textContent = (o.escolhas.find((e) => e[0] === s.value) || [])[2] || ''; }; ctl = h('div', {}, s, dica); por = (v) => { s.value = v; expl(); }; } else if (o.tipo === 'numero') {
      /* o controle deslizante anda em escala que dá precisão nos valores pequenos */
      const k = (v) => Math.sqrt((v - o.min) / (o.max - o.min)) * 100, dk = (x) => { const v = o.min + (x / 100) ** 2 * (o.max - o.min); return Math.max(o.min, Math.min(o.max, v < 1 ? Math.round(v * 20) / 20 : v < 10 ? Math.round(v * 4) / 4 : Math.round(v))); };
      const n = h('input', { type: 'text', inputmode: 'decimal', id, oninput: () => { muda(n.value); if (!F.invalidos.has(o.id)) r.value = k(F.cfg[o.id]); } }), r = h('input', { type: 'range', min: '0', max: '100', step: '0.5', 'aria-label': o.rotulo, oninput: () => { const v = dk(+r.value); n.value = String(v).replace('.', ','); muda(v); } }); ctl = h('div', { class: 'numero' }, r, n, h('span', { class: 'un' }, o.unidade)); por = (v) => { n.value = String(v).replace('.', ','); r.value = k(v); };
    } else if (o.tipo === 'lista') { const t = h('textarea', { id, spellcheck: 'false', oninput: () => muda(t.value.split('\n')) }); ctl = h('div', {}, t); por = (v) => { t.value = v.join('\n'); t.rows = Math.min(9, Math.max(2, v.length + 1)); }; } else { const t = h('input', { type: 'text', id, spellcheck: 'false', autocomplete: 'off', oninput: () => muda(t.value) }); ctl = o.pasta && ligado ? h('div', { class: 'junto' }, t, h('button', { class: 'bt', type: 'button', onclick: async () => { const p = await escolherPasta(t.value); if (p) { t.value = p; muda(p); if (F.aoTrocarProjeto) F.aoTrocarProjeto(p); } } }, 'Procurar')) : h('div', {}, t); por = (v) => { t.value = v; }; }
    const el = h('div', { class: 'campo' + (o.pasta || o.tipo === 'lista' ? ' larga' : ''), 'data-op': o.id }, h('label', { class: 'nome', for: id }, o.rotulo), h('div', { class: 'ajuda' }, o.texto), h('div', { class: 'ctl' }, ctl, falha));
    return { o, el, por: (v) => { falha.textContent = ''; F.invalidos.delete(o.id); por(v); } };
  }
  /** monta os campos de um grupo; F guarda a configuração, comum a todos os grupos */
  function formulario(aoMudar) {
    const F = { cfg: C.juntar({}), campos: [], invalidos: new Set(), avisar(id) { F.ver(); aoMudar(F.cfg, id); },
      grupo(g, alvo) { const L = C.OPCOES.filter((o) => o.grupo === g).map((o) => campo(o, F)); F.campos.push(...L); alvo.append(h('div', {}, L.filter((c) => !c.o.avancada).map((c) => c.el))); const av = L.filter((c) => c.o.avancada); if (av.length) alvo.append(h('details', { class: 'mais' }, h('summary', {}, 'Mais opções'), av.map((c) => c.el))); },
      ver() { F.campos.forEach((c) => { const d = c.o.depende; c.el.hidden = !!d && F.cfg[d[0]] !== d[1]; }); },
      usar(cfg) { F.cfg = C.juntar(cfg); F.campos.forEach((c) => c.por(F.cfg[c.o.id])); F.ver(); aoMudar(F.cfg, null); } };
    return F;
  }

  /* ---------- andamento e resultado ---------- */
  function andamento(alvo) {
    const b = h('i'), L = h('ul', { class: 'registro', 'aria-live': 'polite' }); alvo.replaceChildren(h('div', { class: 'andamento' }, b), L); let n = 0;
    const poe = (t, cl) => { L.querySelectorAll('.agora').forEach((x) => x.classList.remove('agora')); L.append(h('li', { class: cl }, t)); L.scrollTop = 1e6; };
    return { ouvir(m) { if (m.t === 'passo') { n++; b.style.width = Math.min(92, n * 13) + '%'; poe(m.v[0].toUpperCase() + m.v.slice(1), 'agora'); } else if (m.t === 'aviso') poe(m.v, 'aviso'); }, erro(t) { b.style.width = '0'; poe(t, 'erro'); }, fim() { b.style.width = '100%'; L.querySelectorAll('.agora').forEach((x) => x.classList.remove('agora')); } };
  }
  function resultado(r, alvo) {
    const T = (t, a, d, bom) => h('tr', {}, h('th', { scope: 'row' }, t), h('td', {}, a), h('td', { class: bom ? 'bom' : '' }, d)), L = [];
    Object.keys(r.paginas).forEach((p) => { const x = r.paginas[p]; if (Object.keys(r.paginas).length > 1) L.push(h('tr', {}, h('th', { colspan: '3' }, p))); L.push(T('Pedidos ao abrir', num(x.antes.pedidos), num(x.depois.pedidos), x.depois.pedidos < x.antes.pedidos), T('Código e estilos', tam(x.antes.bytes), tam(x.depois.bytes), x.depois.bytes < x.antes.bytes), T('Os mesmos, com gzip', tam(x.antes.gzip), tam(x.depois.gzip), x.depois.gzip < x.antes.gzip)); });
    L.push(T('Arquivos na pasta', num(r.arquivos.antes), num(r.arquivos.depois)), T('Tamanho da pasta', tam(r.arquivos.bytesAntes), tam(r.arquivos.bytesDepois)));
    if (r.navegador) L.push(T('Tempo até montar a página', num(r.navegador.original.ms) + ' ms', num(r.navegador.composto.ms) + ' ms', r.navegador.composto.ms < r.navegador.original.ms), T('Erros na abertura', num(r.navegador.original.erros), num(r.navegador.composto.erros)));
    const msg = h('p', { class: 'nota', role: 'status' }), abre = (oque, rot, forte) => h('button', { class: 'bt' + (forte ? ' forte' : ''), type: 'button', onclick: async () => { try { const x = await api('abrir', { oque }); if (x.url) { window.open(x.url, '_blank', 'noopener'); msg.textContent = 'No ar em ' + x.url + ' enquanto esta ferramenta estiver aberta.'; } else if (!x.abriu) msg.textContent = 'Abra você mesmo: ' + x.caminho; } catch (e) { msg.textContent = e.message; } } }, rot);
    alvo.replaceChildren(h('h3', {}, r.falhas.length ? 'Terminou, mas a conferência achou problemas' : 'Pronto em ' + num(r.segundosTotal, 1) + ' s'), r.falhas.length ? h('div', { class: 'caixa-erro' }, r.falhas.join('\n')) : '', h('table', { class: 'medidas' }, h('thead', {}, h('tr', {}, h('th', {}, ''), h('th', {}, 'Antes'), h('th', {}, 'Depois'))), h('tbody', {}, L)),
      h('p', { class: 'nota', style: 'overflow-wrap:anywhere' }, 'Resultado em ', h('code', {}, r.saida)), h('div', { class: 'linha' }, abre('pasta', 'Abrir a pasta', true), r.fileUrl ? abre('arquivo', 'Abrir em file:///') : '', abre('previa', 'Ver por servidor')), msg, r.avisos.length ? h('details', { class: 'mais' }, h('summary', {}, num(r.avisos.length) + (r.avisos.length === 1 ? ' aviso' : ' avisos')), h('ul', {}, r.avisos.map((a) => h('li', {}, a)))) : '');
  }
  async function copiar(texto, bt) { let ok = true; try { await navigator.clipboard.writeText(texto); } catch (e) { const t = h('textarea', { style: 'position:fixed;opacity:0' }); t.value = texto; document.body.append(t); t.select(); ok = document.execCommand('copy'); t.remove(); } if (!bt._rot) bt._rot = bt.textContent; bt.textContent = ok ? 'Copiado' : 'Não deu para copiar'; clearTimeout(bt._t); bt._t = setTimeout(() => { bt.textContent = bt._rot; }, 1600); }
  window.TELA = { h, num, tam, ligado, api, trabalho, manterVivo, formulario, andamento, resultado, copiar, escolherPasta };
})();
