/* pagina/pagina.js: liga as partes da página */
(async function () {
  'use strict';
  const { h, num, tam, ligado, api, trabalho, manterVivo, formulario, andamento, resultado, copiar } = window.TELA, C = window.COMPOR, T = window.TEXTOS, $ = (id) => document.getElementById(id), calmo = matchMedia('(prefers-reduced-motion:reduce)');
  let P = window.COMPOR_EXEMPLO, base = C.juntar({}), aqui = '', rodando = false;

  /* tema */
  const raiz = document.documentElement, escuro = () => (raiz.dataset.tema ? raiz.dataset.tema === 'escuro' : matchMedia('(prefers-color-scheme:dark)').matches), rotTema = () => { $('tema').textContent = escuro() ? 'Tema claro' : 'Tema escuro'; cena.tema(); };
  $('tema').onclick = () => { raiz.dataset.tema = escuro() ? 'claro' : 'escuro'; rotTema(); }; matchMedia('(prefers-color-scheme:dark)').addEventListener('change', rotTema);

  /* animação do início */
  const fator = P.depois.bytes / P.antes.bytes, cena = window.criarCena($('cena'), (c, n) => { $('cenaTexto').textContent = `${P.nome}: ${num(n)} scripts em ${num(c)} ${c === 1 ? 'pacote' : 'pacotes'} deste tamanho. Na composição real saem alguns a mais, por causa dos que ficam de fora. Arraste para girar.`; });
  const deMB = (v) => Math.sqrt((v - 0.25) / 15.75) * 100, paraMB = (x) => Math.round((0.25 + (x / 100) ** 2 * 15.75) * 4) / 4; let mb = 2;
  const montarCena = (v, toca) => { mb = v; $('cenaMB').textContent = num(v, v % 1 ? 2 : 0) + ' MB'; cena.montar(P.tamanhosKB, v * 1024, fator); toca ? cena.tocar() : cena.pronto(); };
  $('cenaTam').value = deMB(mb); $('cenaTam').oninput = () => { montarCena(paraMB(+$('cenaTam').value)); }; $('cenaTam').onchange = () => { const v = paraMB(+$('cenaTam').value); if (F.cfg.empacotar === 'pacotes') F.usar({ ...F.cfg, tamanhoPacote: v }); }; $('tocar').onclick = () => cena.tocar();

  /* opções */
  const F = formulario((cfg, id) => { comando(); marcas(); if ((id === 'tamanhoPacote' || id === null) && cfg.tamanhoPacote >= 0.25 && cfg.tamanhoPacote <= 16 && cfg.tamanhoPacote !== mb) { $('cenaTam').value = deMB(cfg.tamanhoPacote); montarCena(cfg.tamanhoPacote); } $('compor').disabled = !ligado || (F.invalidos.size > 0 && !rodando); }), conta = {};
  C.GRUPOS.forEach((g, i) => { const d = h('div', { class: 'dentro' }); F.grupo(g.id, d); conta[g.id] = h('i'); $('grupos').append(h('details', { class: 'grupo', open: i === 0 || g.id === 'js' }, h('summary', {}, h('b', {}, g.rotulo), conta[g.id], h('span', {}, g.texto)), d)); });
  function marcas() { C.GRUPOS.forEach((g) => { const n = C.OPCOES.filter((o) => o.grupo === g.id && JSON.stringify(F.cfg[o.id]) !== JSON.stringify(base[o.id])).length, e = [...F.invalidos].some((x) => C.POR_ID[x].grupo === g.id); conta[g.id].textContent = e ? 'corrigir' : n ? n + (n === 1 ? ' mudada' : ' mudadas') : ''; }); }
  function comando() {
    const s = $('sistema').value, a = C.argumentos(F.cfg, base); let t;
    if (s === 'vite') { const o = {}; C.OPCOES.forEach((x) => { if (JSON.stringify(F.cfg[x.id]) !== JSON.stringify(base[x.id])) o[x.id] = F.cfg[x.id]; }); t = (Object.keys(o).length ? "COMPOR_OPCOES='" + JSON.stringify(o).replace(/'/g, "'\\''") + "' " : '') + 'npx vite build --config vite.config.js'; } else t = (s === 'win' ? 'compilar-producao.bat' : 'sh compilar-producao.sh') + (a.length ? ' ' + a.join(' ') : '');
    $('comando').textContent = t;
  }
  $('sistema').value = /Win/i.test(navigator.platform) ? 'win' : 'nix'; $('sistema').onchange = comando; $('copiar').onclick = (e) => copiar($('comando').textContent, e.currentTarget);
  $('baixar').onclick = () => { const pad = C.padroes(), o = { nome: F.cfg.projeto === base.projeto ? P.nome : F.cfg.projeto.split(/[\\/]/).filter(Boolean).pop() || 'Meu projeto', descricao: '' }; C.OPCOES.forEach((x) => { if (JSON.stringify(F.cfg[x.id]) !== JSON.stringify(pad[x.id])) o[x.id] = F.cfg[x.id]; }); ['listas', 'ajustes'].forEach((k) => { if (F.cfg[k].length) o[k] = F.cfg[k]; }); const u = URL.createObjectURL(new Blob([JSON.stringify(o, null, 2) + '\n'], { type: 'application/json' })), a = h('a', { href: u, download: 'meu-projeto.json' }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 5000); };

  async function rodar(nome, fim) {
    if (rodando) { await api('cancelar'); return; } rodando = true; const b = $('compor'); b.textContent = 'Cancelar'; b.disabled = false; $('analisar').disabled = true; $('res').replaceChildren(); const A = andamento($('anda'));
    try { fim(await trabalho(nome, F.cfg, A.ouvir)); A.fim(); if (nome === 'analisar') $('anda').replaceChildren(); } catch (e) { $('anda').replaceChildren(); $('res').replaceChildren(h('div', { class: 'caixa-erro', role: 'alert' }, e.message)); } finally { rodando = false; b.textContent = 'Compor agora'; b.disabled = F.invalidos.size > 0; $('analisar').disabled = false; }
  }
  $('compor').onclick = () => rodar('compor', (r) => resultado(r, $('res')));
  $('analisar').onclick = () => rodar('analisar', (a) => { if (a.scripts > 1) { P = { ...P, nome: a.raiz.split(/[\\/]/).pop(), scripts: a.scripts, tamanhosKB: a.tamanhos.map((x) => Math.max(1, Math.round(x / 1024))) }; montarCena(mb); }
    $('res').replaceChildren(h('p', {}, `${num(a.arquivos)} arquivos (${tam(a.bytes)}). ${a.pagina} pede ${num(a.scripts)} scripts (${tam(a.bytesScripts)}), ${num(a.estilos)} folhas de estilo e ${num(a.modulos)} módulos ES.`), ...a.sugestoes.map((s) => h('div', { class: 'bloco' }, h('p', {}, s.texto), h('button', { class: 'bt', type: 'button', onclick: (e) => { F.usar({ ...F.cfg, ...s.opcoes }); e.target.disabled = true; e.target.textContent = 'Aplicado'; } }, 'Aplicar'))), a.soltos.length ? h('details', { class: 'mais' }, h('summary', {}, num(a.soltos.length) + ' ficam fora dos pacotes'), h('ul', {}, a.soltos.map((s) => h('li', {}, h('code', {}, s.arquivo), ': ' + s.motivo)))) : ''); });

  /* corrida: simula a fila de pedidos do navegador */
  const REDES = [['Rede local (5 ms, 100 Mb/s)', 5, 100], ['Fibra (20 ms, 200 Mb/s)', 20, 200], ['4G bom (60 ms, 30 Mb/s)', 60, 30], ['4G fraco (120 ms, 6 Mb/s)', 120, 6], ['3G (300 ms, 1,5 Mb/s)', 300, 1.5]]; REDES.forEach((r, i) => $('rede').append(h('option', { value: String(i), selected: i === 2 }, r[0])));
  function simular(n, bytes, espera, mbps, vez) {
    /* `vez` pedidos ao mesmo tempo dividem a velocidade; cada pedido espera uma ida e volta antes de receber */
    const cada = bytes / n, vel = mbps * 125000 / 1000, fila = Array(Math.min(vez, n)).fill(0), barras = []; let fio = 0;
    for (let i = 0; i < n; i++) { let k = 0; for (let j = 1; j < fila.length; j++) if (fila[j] < fila[k]) k = j; const a = fila[k], chega = a + espera, usa = cada / vel; fio = Math.max(fio, chega) + usa; const f = fio; barras.push([k, a, chega, f]); fila[k] = f; } return { barras, fim: Math.max(...fila), linhas: fila.length };
  }
  const PISTAS = [['Arquivos soltos', () => P.antes.pedidos, () => P.antes.gzip], ['Em pacotes', () => P.depois.pedidos, () => P.depois.gzip], ['Um arquivo só', () => 2, () => P.depois.gzip]].map(([t, n, b]) => { const c = h('canvas', { 'aria-hidden': 'true' }), o = h('output'), s = h('small'); $('corrida').append(h('div', { class: 'pista' }, h('div', {}, h('b', {}, t), s), c, o)); return { n, b, c, o, s }; }); let pc = 0;
  const seg = (ms) => num(ms / 1000, 1) + ' s';
  function correr(toca) {
    const [, e, v] = REDES[+$('rede').value], vez = +$('proto').value; PISTAS.forEach((p) => { p.r = simular(p.n(), p.b(), e, v, vez); p.s.textContent = num(p.n()) + ' pedidos, ' + tam(p.b()); }); const max = Math.max(...PISTAS.map((p) => p.r.fim)), t0 = performance.now(), dur = 4500, est = getComputedStyle(raiz), cM = est.getPropertyValue('--marca').trim(), cC = est.getPropertyValue('--caixa').trim(); cancelAnimationFrame(pc);
    (function q() { const k = toca && !calmo.matches ? Math.min(1, (performance.now() - t0) / dur) : 1, ag = max * k; PISTAS.forEach((p) => { const W = p.c.clientWidth, H = p.c.clientHeight, d = Math.min(2, devicePixelRatio || 1); p.c.width = W * d; p.c.height = H * d; const g = p.c.getContext('2d'); g.scale(d, d); const lh = H / p.r.linhas, larg = Math.max(0.5, lh - (lh > 4 ? 1.5 : 0)); for (const [l, a, c, f] of p.r.barras) { if (a > ag) continue; g.globalAlpha = 0.55; g.fillStyle = cC; g.fillRect(a / max * W, l * lh, Math.max(0.4, (Math.min(c, ag) - a) / max * W), larg); if (c < ag) { g.globalAlpha = 1; g.fillStyle = cM; g.fillRect(c / max * W, l * lh, Math.max(0.6, (Math.min(f, ag) - c) / max * W), larg); } } p.o.textContent = seg(Math.min(ag, p.r.fim)); }); if (k < 1) pc = requestAnimationFrame(q); })();
  }
  $('corrida').after(h('p', { class: 'nota', style: 'margin-bottom:8px' }, h('span', { style: 'display:inline-block;width:12px;height:12px;border-radius:2px;background:var(--caixa);opacity:.7;margin-right:6px' }), 'esperando a resposta', h('span', { style: 'display:inline-block;width:12px;height:12px;border-radius:2px;background:var(--marca);margin:0 6px 0 18px' }), 'recebendo'));
  $('correr').onclick = () => correr(true); $('rede').onchange = $('proto').onchange = () => correr(false); let larg = 0; new ResizeObserver((e) => { const w = Math.round(e[0].contentRect.width); if (w !== larg) { larg = w; correr(false); } }).observe($('corrida'));

  /* código */
  const A = window.COMPOR_AMOSTRA; C.POR_ID.compactar.escolhas.forEach((e) => $('nivel').append(h('option', { value: e[0], selected: e[0] === 'seguro' }, e[1]))); A.antes.forEach(([n, t]) => $('antes').append(h('h3', {}, n), h('pre', {}, t)));
  const verCod = () => { const k = $('nivel').value, t = A.depois[k + ($('isola').checked ? '+' : '-')], b0 = A.antes.reduce((n, x) => n + new Blob([x[1]]).size, 0); $('depois').textContent = t; $('tamCod').textContent = num(b0) + ' bytes antes, ' + num(new Blob([t]).size) + ' depois'; $('explica').textContent = T.niveis[k] + ($('isola').checked ? ' O try em volta de cada arquivo faz com que um erro num deles não impeça os seguintes, como acontecia com os arquivos soltos.' : ''); }; $('nivel').onchange = $('isola').onchange = verCod; verCod();

  /* modos e lugares */
  const lista = (L) => h('ol', {}, L.map((x) => h('li', {}, x))); T.modos.forEach((m) => $('modo').append(h('option', { value: m.id }, m.rotulo))); let digita = 0;
  function terminal(m) {
    const d = P.depois, a = P.antes, el = h('div', { class: 'term', role: 'img', 'aria-label': 'Exemplo do que aparece no terminal' }), L = [['cmd', (m.id === 'win' ? 'C:\\projeto\\tools\\build> ' : '$ ') + m.cmd[0]], ['', 'Compondo ' + (m.id === 'win' ? 'C:\\projeto' : '/projeto')], ['', `  index.html: ${num(P.scripts)} scripts, ${P.estilos} folhas de estilo, 0 módulos`], ['', '  código junto'], ['', '  copiando arquivos'], ['', '  conferindo os arquivos'], ['', ''], ['ok', `  pedidos ao abrir:   ${num(a.pedidos)} → ${num(d.pedidos)}`], ['ok', `  código e estilos:   ${tam(a.bytes)} → ${tam(d.bytes)}`], ['ok', 'Pronto']];
    let i = 0, k = 0; clearInterval(digita); const linha = () => { const e = h('div', { class: L[i][0] }); el.append(e); return e; }; if (calmo.matches) { L.forEach((x) => el.append(h('div', { class: x[0] }, x[1] || '\u00a0'))); return el; } let e = linha();
    digita = setInterval(() => { if (!el.isConnected && k > 2) { clearInterval(digita); return; } if (i === 0 && k < L[0][1].length) { k += 1; e.textContent = L[0][1].slice(0, k); return; } if (i > 0) { e.textContent = L[i][1] || '\u00a0'; if (++k % 9) return; } i++; if (i >= L.length) { clearInterval(digita); return; } k = i > 1 ? k : 0; e = linha(); }, 32); return el;
  }
  const verModo = () => { const m = T.modos.find((x) => x.id === $('modo').value), cods = (m.cmd || []).map((c) => h('div', { class: 'junto', style: 'margin-top:10px' }, h('pre', { style: 'padding:9px 12px' }, c), h('button', { class: 'bt', type: 'button', onclick: (e) => copiar(c, e.currentTarget) }, 'Copiar')));
    $('modoCorpo').replaceChildren(h('div', {}, h('h3', {}, m.titulo), lista(m.passos), m.nota ? h('p', { class: 'nota', style: 'margin-top:12px' }, m.nota) : '', cods), h('div', {}, m.codigo ? [h('pre', {}, m.codigo), h('div', { class: 'linha' }, h('button', { class: 'bt', type: 'button', onclick: (e) => copiar(m.codigo + '\n', e.currentTarget) }, 'Copiar arquivo'))] : m.foto ? h('img', { class: 'foto', src: m.foto, alt: 'A janela do programa com o projeto de exemplo já composto', width: '1120', height: '740', loading: 'lazy' }) : terminal(m))); };
  $('modo').value = $('sistema').value === 'win' ? 'win' : 'nix'; $('modo').onchange = verModo; verModo();
  T.lugares.forEach((l, i) => $('lugar').append(h('option', { value: String(i) }, l.rotulo))); const verLugar = () => { const l = T.lugares[+$('lugar').value]; $('lugarCorpo').replaceChildren(h('div', {}, h('h3', {}, l.rotulo), lista(l.passos)), h('p', { class: 'nota' }, l.nota)); }; $('lugar').onchange = verLugar; verLugar();
  T.duvidas.forEach(([q, r]) => $('duvidas').append(h('details', {}, h('summary', {}, q), h('p', {}, r))));

  /* começo: ligada à ferramenta, usa o perfil de verdade; aberta do arquivo, o mesmo perfil vem escrito em perfil.js */
  rotTema(); montarCena(2, true);
  if (ligado) { manterVivo(); $('sem').hidden = true; try { const e = await api('estado'); aqui = e.aqui; base = C.juntar(await api('perfil', { id: 'catalogacao-itens' })); $('estado').textContent = 'Ligada à ferramenta neste computador.'; } catch (e) { $('estado').textContent = e.message; } } else { $('acoes').hidden = true; base = C.juntar(window.COMPOR_PERFIL); $('estado').textContent = 'Aberta do arquivo: tudo funciona, menos o botão de compor.'; }
  F.usar(base);
})();
