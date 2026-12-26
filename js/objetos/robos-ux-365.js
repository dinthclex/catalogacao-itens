/* js/objetos/robos-ux-365.js — [365ª, lote 10] PROGRAMAR OS ROBÔS FICA SIMPLES (window.RobosUX365)
 *
 * Pedido (verbatim): "Sobre a sistemática de configurar o programa dos robôs, todos os desenhos top-down devem ser como no que é mostrado na
 * janela 'Programa em grafo' (ao clicar no botão 'Abrir o desenho'). Mostrando uma janela à parte e podendo dar zoom e clicar e interagir. Na
 * janela do 'ver e programar' de cada robô, cada bloco deve estar em uma seção com dropdown. De modo que possa ser recolhido todos os dropdowns
 * e ficar só os títulos deles. Quase tudo já está assim, exceto, uma parte logo abaixo do dropdown ''Programa em grafo (desenho). As coisas devem
 * se correlacionar. Fazer o programa do robô deve ser simples. Em uma janela dessas janelas de definição da programa deve ter um botão que,
 * quando ativado, clicar no desenho representativo faz o robô se direcionar para lá. Faça alguns programa já construídos de exemplo, com vários
 * passos e sistemáticas. Coloque mais opções de construção do programa. Como é possível desenhar trajetos, deve ser possível montar vários deles
 * para que possam ser inseridos como passos do programa. Deste modo deve ser possível fazer uma lista com vários trajetos e nomeá-los. Deve ter
 * um botão para ver o que o robô está vendo."
 *
 * O QUE FAZ:
 *  • "ver e programar" (janela do E, app Robôs no PC e no celular): TUDO fica em seções recolhíveis (🗺 Mapa ao vivo, 🧭 Programa em grafo,
 *    💬 Diga o que fazer, ➕ Montar tarefa, 🧵 Trajetos nomeados, 📋 Programa, ✨ Programas de exemplo, 📜 Registro e as seções do 361).
 *    Barra no topo: ⊟ Recolher tudo / ⊞ Abrir tudo, 🎯 Clicar = ir, ⤢ Abrir o desenho, 👁 O que o robô vê. O estado de cada seção é lembrado.
 *  • ⤢ DESENHO EM JANELA (igual ao do "Programa em grafo"): planta do andar com zoom no cursor (roda/pinça, − + ⤢), arrastar = mover a vista,
 *    📍 seguir o robô, andar; camadas: trajetos nomeados, grafo de rotas (361), trajeto de limpeza. Ferramentas: ✋ ver/mover, 🎯 ir até
 *    (clique = o robô vai para lá), ✏️ desenhar o trajeto escolhido (clique acrescenta pontos; arrastar move um ponto; Delete apaga),
 *    ➕ nó de rota e 🔗 ligar nós (grafo de troca de andar do 361). Os mapinhas embutidos abrem esta janela com um duplo clique.
 *  • 🎯 CLICAR = IR também na janela "🧭 Programa em grafo" (botão na barra): com ele ligado, o clique no desenho manda o robô para lá.
 *  • 🧵 TRAJETOS NOMEADOS (programa.trajetos365 = [{ id, nome, cor, pontos:[{x,y,andar}] }]): criar, renomear, duplicar, inverter, apagar,
 *    desenhar, ▶ percorrer agora e ➕ no programa (tarefa "🧵 Percorrer um trajeto nomeado", com voltas). Também é passo da 🧩 sequência.
 *  • ✨ PROGRAMAS DE EXEMPLO (vários passos): ronda com limpeza e recarga, limpeza completa da sala, arrumar o andar, patrulha em dois
 *    trajetos, recepção com fala e giro, ronda em grafo com decisão de bateria.
 *  • 👁 O QUE O ROBÔ VÊ: janela com a câmera na altura dos olhos do robô, olhando para a frente dele (render pequeno, ~8 quadros/s, num
 *    alvo de render — não mexe na câmera do Ver em 3D). No 2D, explica que precisa do Ver em 3D.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v, d) => (Number.isFinite(+v) ? +v : d);
  const RP = () => window.RobosProgramas, R361 = () => window.Robos361, RG = () => window.RobosGrafo363, V3 = () => window.View3D, MV = () => window.MapView;
  const mapa = () => (V3() && V3()._engine && V3()._map) || (MV() && MV()._map) || null;
  const andarDe = (o) => (window.Mapping && Mapping.andarEfetivo ? Mapping.andarEfetivo(o) : (o && o.piso) || 0);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, ms, tipo) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: ms || 2600, type: tipo }); } catch (e) { /* ignora */ } };
  const novoId = (p) => (p || 't') + Math.random().toString(36).slice(2, 8);
  const objPorId = (id) => { const m = mapa(); return m && (m.objects || []).find((q) => q.id === id); };
  const CORES = ['#f59e0b', '#38bdf8', '#a78bfa', '#f472b6', '#4ade80', '#fb923c', '#e879f9', '#facc15'];
  const LS = 'robosUX365';
  const UX = (() => { let s = {}; try { s = JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { s = {}; } return Object.assign({ irClique: false, secoes: {} }, s); })();
  const salvarUX = () => { try { localStorage.setItem(LS, JSON.stringify({ irClique: UX.irClique, secoes: UX.secoes })); } catch (e) { /* ignora */ } };

  /* ═════════════ trajetos nomeados ═════════════ */
  function trajetosDe(o) { if (!o) return []; const p = RP().programaDe(o); return (p.trajetos365 || []).map((t) => Object.assign({ pontos: [] }, t)); }
  function gravarTrajetos(o, L) { RP().gravarPrograma(o, { trajetos365: JSON.parse(JSON.stringify(L)) }); }
  function irPonto(m, r, p, rot) {
    const an = p.andar != null ? p.andar : andarDe(r.o);
    try { if (R361() && R361().irAte) return R361().irAte(m, r, { x: p.x, y: p.y, andar: an }, 0.15, rot); } catch (e) { /* cai no simples */ }
    return [{ ir: { x: p.x, z: p.y }, perto: 0.15, rot }];
  }
  function planejarTrajeto(m, r, t) {
    const H = RP(), L = trajetosDe(r.o), T = L.find((k) => k.id === t.trajetoId) || L.find((k) => k.nome === t.trajetoNome);
    if (!T || !T.pontos.length) { H.registrar(r, '⚠️ Trajeto nomeado não encontrado (ou sem pontos).'); return []; }
    const A = [], voltas = Math.max(1, Math.min(50, Math.round(num(t.voltas, 1)))), pts = t.inverso ? T.pontos.slice().reverse() : T.pontos;
    A.push({ fazer: () => H.registrar(r, '🧵 Percorrendo "' + T.nome + '"' + (voltas > 1 ? ' (' + voltas + ' voltas)' : '')) });
    for (let v = 0; v < voltas; v++) pts.forEach((p, i) => A.push(...irPonto(m, r, p, '🧵 ' + T.nome + ' · ponto ' + (i + 1) + '/' + pts.length + (voltas > 1 ? ' · volta ' + (v + 1) : ''))));
    A.push({ fazer: () => H.registrar(r, '🏁 Trajeto "' + T.nome + '" percorrido') });
    return A;
  }
  function percorrer(o, T, extra) { RP().parar(o.id); RP().executar(o.id, Object.assign({ tipo: 'trajeto365', trajetoId: T.id, escopo: { tipo: 'mapa' }, repetir: 'uma' }, extra || {})); toast('🧵 ' + (o.nome || 'Robô') + ' vai percorrer "' + T.nome + '".'); }
  function irAte(o, x, z, an) { const H = RP(); H.parar(o.id); H.executar(o.id, { tipo: 'ir', ponto: { x: +x.toFixed(2), y: +z.toFixed(2), andar: an != null ? an : andarDe(o) }, escopo: { tipo: 'sala' }, repetir: 'uma' }); toast('🎯 ' + (o.nome || 'Robô') + ' indo até (' + x.toFixed(1) + ', ' + z.toFixed(1) + ').', 1800); }

  /* ═════════════ exemplos prontos ═════════════ */
  function quadrado(o, lado, dx, dz) { const an = andarDe(o), x = o.x + (dx || 0), z = o.y + (dz || 0), h = lado / 2; return [{ x: x - h, y: z - h, andar: an }, { x: x + h, y: z - h, andar: an }, { x: x + h, y: z + h, andar: an }, { x: x - h, y: z + h, andar: an }, { x: x - h, y: z - h, andar: an }]; }
  const EXEMPLOS = [
    { id: 'ronda', nome: '🛡 Ronda com limpeza e recarga', desc: 'Fala, percorre o trajeto "Ronda" 2 vezes, limpa num raio de 2 m, gira, volta à base. Repete sempre.',
      montar: (o) => { const T = { id: novoId(), nome: 'Ronda', cor: CORES[0], pontos: quadrado(o, 4) }; return { trajetos: [T], tarefas: [{ tipo: 'sequencia', repetir: 'sempre', escopo: { tipo: 'sala' }, passos: [{ tipo: 'falar', texto: 'Começando a ronda.' }, { tipo: 'trajeto', traj: T.id }, { tipo: 'repetir', texto: '2' }, { tipo: 'tarefa', tarefa: 'limpar', texto: '2' }, { tipo: 'girar', texto: '360' }, { tipo: 'esperar', s: 3 }, { tipo: 'base' }, { tipo: 'falar', texto: 'Ronda feita.' }] }] }; } },
    { id: 'sala', nome: '🧹 Limpeza completa da sala', desc: 'Limpa a sala em espiral, passa pano, limpa os vidros e volta à base.',
      montar: () => ({ modoLimpeza: 'espiral', tarefas: [{ tipo: 'limpar', escopo: { tipo: 'sala' }, repetir: 'uma' }, { tipo: 'passar-pano', escopo: { tipo: 'sala' }, repetir: 'uma' }, { tipo: 'limpar-vidros', escopo: { tipo: 'sala' }, repetir: 'uma' }, { tipo: 'base', escopo: { tipo: 'sala' }, repetir: 'uma' }] }) },
    { id: 'andar', nome: '🧺 Arrumar o andar (a cada 30 min)', desc: 'Levanta as cadeiras caídas, arruma portas e gavetas, faz os PCs funcionarem e volta à base; repete a cada 30 min.',
      montar: () => ({ tarefas: [{ tipo: 'cadeiras', escopo: { tipo: 'andar' }, repetir: 'intervalo', intervaloMin: 30 }, { tipo: 'arrumar', escopo: { tipo: 'andar' }, repetir: 'intervalo', intervaloMin: 30 }, { tipo: 'pcs', escopo: { tipo: 'andar' }, repetir: 'intervalo', intervaloMin: 30 }, { tipo: 'base', escopo: { tipo: 'sala' }, repetir: 'uma' }] }) },
    { id: 'patrulha', nome: '🧵 Patrulha em dois trajetos', desc: 'Cria os trajetos "Corredor" e "Volta da sala"; percorre um, espera, percorre o outro ao contrário; repete sempre.',
      montar: (o) => { const an = andarDe(o), A = { id: novoId(), nome: 'Corredor', cor: CORES[1], pontos: [{ x: o.x, y: o.y, andar: an }, { x: o.x + 4, y: o.y, andar: an }, { x: o.x + 4, y: o.y + 1.5, andar: an }] }, B = { id: novoId(), nome: 'Volta da sala', cor: CORES[2], pontos: quadrado(o, 3, 1.5, 2.5) };
        return { trajetos: [A, B], tarefas: [{ tipo: 'trajeto365', trajetoId: A.id, escopo: { tipo: 'mapa' }, repetir: 'sempre' }, { tipo: 'sequencia', repetir: 'sempre', escopo: { tipo: 'sala' }, passos: [{ tipo: 'esperar', s: 2 }, { tipo: 'trajeto', traj: B.id }, { tipo: 'anim', nome: 'acenar', s: 2 }] }] }; } },
    { id: 'recepcao', nome: '🛎️ Recepção: cumprimentar e girar', desc: 'Fala as boas-vindas, gira para olhar a sala, anda até um ponto à frente, acena e volta.',
      montar: (o) => { const an = andarDe(o), fx = -Math.sin(o.angulo || 0), fz = Math.cos(o.angulo || 0); return { tarefas: [{ tipo: 'sequencia', repetir: 'intervalo', intervaloMin: 5, escopo: { tipo: 'sala' }, passos: [{ tipo: 'falar', texto: 'Bem-vindo! Posso ajudar?' }, { tipo: 'girar', texto: '180' }, { tipo: 'esperar', s: 2 }, { tipo: 'girar', texto: '180' }, { tipo: 'ir', x: +(o.x + fx * 1.5).toFixed(2), z: +(o.y + fz * 1.5).toFixed(2), andar: an }, { tipo: 'anim', nome: 'acenar', s: 2 }, { tipo: 'base' }] }] }; } },
    { id: 'grafo', nome: '🧭 Ronda em grafo com decisão de bateria', desc: 'Monta o programa em grafo de exemplo (postos, ação, decisão SIM/NÃO) e põe "Rodar o grafo" no programa.',
      montar: (o) => { const G = RG() ? RG().exemplo(o) : null; return { grafo363: G, tarefas: [{ tipo: 'grafo363', escopo: { tipo: 'sala' }, repetir: 'uma' }] }; } },
  ];
  function carregarExemplo(o, id, juntar) {
    const E = EXEMPLOS.find((k) => k.id === id); if (!E || !o) return; const x = E.montar(o), p = RP().programaDe(o), patch = {};
    patch.tarefas = (juntar ? p.tarefas : []).concat(x.tarefas || []);
    if (x.trajetos) { const L = trajetosDe(o).filter((t) => !x.trajetos.some((n) => n.nome === t.nome)); patch.trajetos365 = L.concat(x.trajetos); }
    if (x.modoLimpeza) patch.modoLimpeza = x.modoLimpeza; if (x.grafo363) patch.grafo363 = x.grafo363; if (!p.base) patch.base = { x: o.x, y: o.y, andar: andarDe(o) };
    RP().gravarPrograma(o, patch); toast('✨ Exemplo "' + E.nome + '" carregado (' + patch.tarefas.length + ' tarefas). ▶ Rodar programa para começar.', 3200);
  }

  /* ═════════════ app "ver e programar": tudo em seções recolhíveis ═════════════ */
  const CSS = '.rbx365bar{display:flex;flex-wrap:wrap;gap:4px;align-items:center}.rbx365bar button.on,.rbApp button.on365{background:#f59e0b!important;border-color:#f59e0b!important;color:#111!important}'
    + 'details.rbx365{border:1px solid rgba(127,127,127,.35);border-radius:8px;padding:4px 8px}details.rbx365>summary{cursor:pointer;font-weight:600;padding:2px 0}details.rbx365>summary .n{font-weight:400;opacity:.75;font-size:11.5px;margin-left:6px}'
    + 'details.rbx365>div[data-c365]{display:flex;flex-direction:column;gap:5px;margin-top:4px}.rbx365 .tj{display:flex;gap:4px;align-items:center;padding:3px 0;border-bottom:1px dashed rgba(127,127,127,.25)}.rbx365 .tj input[type=text]{flex:1;min-width:80px}'
    + '.rbx365 .tj i{display:inline-block;width:12px;height:12px;border-radius:3px;flex:none}.rbx365 .tj.sel{background:rgba(245,158,11,.12)}.rbx365 .ex{display:flex;gap:6px;align-items:flex-start;padding:4px 0;border-bottom:1px dashed rgba(127,127,127,.25)}.rbx365 .ex div{flex:1}.rbx365 .ex small{opacity:.8}'
    + '.rbApp details:not(.rbx365):not([data-sec365]){}';
  function css() { if (document.getElementById('rbx365Css')) return; const s = document.createElement('style'); s.id = 'rbx365Css'; s.textContent = CSS; document.head.appendChild(s); }
  function secao(chave, titulo, abertoPadrao, filhos) {
    const d = document.createElement('details'); d.className = 'rbx365'; d.dataset.sec365 = chave; d.open = UX.secoes[chave] != null ? !!UX.secoes[chave] : abertoPadrao;
    d.innerHTML = '<summary>' + titulo + '</summary><div data-c365></div>'; const c = d.lastChild; filhos.filter(Boolean).forEach((f) => c.appendChild(f));
    d.addEventListener('toggle', () => { UX.secoes[chave] = d.open; salvarUX(); if (d.open) { const el = d.closest('.rbApp'); try { if (el) RP().atualizarApp(el); } catch (e) { /* ignora */ } } });
    return d;
  }
  /* marca as <details> que já existiam (grafo 363, seções do 361) para "recolher tudo" e para lembrar o estado */
  function marcar(d, chave) { if (!d || d.dataset.sec365) return; d.dataset.sec365 = chave; if (UX.secoes[chave] != null) d.open = !!UX.secoes[chave]; d.addEventListener('toggle', () => { UX.secoes[chave] = d.open; salvarUX(); }); }
  function reestruturar(el, D, o) {
    if (!D || !o || D.querySelector('.rbx365bar')) return; css();
    const q = (s) => D.querySelector(s), linha = (s) => { const e = q(s); return e ? e.closest('.rbRow') : null; };
    const cab = D.firstElementChild, barra = q('.rbBar'), cv = q('[data-cv]'), lCmd = linha('[data-cmd]'), lTipo = linha('[data-tipo]'), lModo = linha('[data-modo]'), prog = q('[data-prog-lista]'), lRun = linha('[data-a="rodar"]'), log = q('[data-log]');
    if (!cv || !lTipo) return;
    const bar = document.createElement('div'); bar.className = 'rbx365bar';
    bar.innerHTML = '<button data-u="recolher" title="Fecha todas as seções (ficam só os títulos)">⊟ Recolher tudo</button><button data-u="abrirTudo">⊞ Abrir tudo</button><span style="width:8px"></span>'
      + '<button data-u="ir" class="' + (UX.irClique ? 'on' : '') + '" title="Ligado: clicar em qualquer desenho (mapa ao vivo, desenho em janela, programa em grafo) manda o robô para lá">🎯 Clicar = ir</button>'
      + '<button data-u="planta" title="Abre o desenho numa janela à parte, com zoom e ferramentas">⤢ Abrir o desenho</button><button data-u="ver" title="Câmera na altura dos olhos do robô">👁 O que o robô vê</button>';
    (barra || cab).after(bar);
    /* mapa ao vivo */
    const dicaMapa = document.createElement('div'); dicaMapa.style.cssText = 'font-size:11px;opacity:.75'; dicaMapa.textContent = 'Duplo clique abre o desenho em janela (zoom, ferramentas). Com 🎯 ligado, um clique manda o robô para o ponto.';
    const sMapa = secao('mapa', '🗺 Mapa ao vivo (desenho)', true, [cv, dicaMapa]);
    cv.addEventListener('click', (e) => { if (!UX.irClique || !cv._w2s) return; const rc = cv.getBoundingClientRect(), w = cv._w2s, sx = (e.clientX - rc.left) * cv.width / rc.width, sy = (e.clientY - rc.top) * cv.height / rc.height; const oo = objPorId(RP().S.sel); if (oo) irAte(oo, w.x0 + sx / w.k, w.z0 + sy / w.k); });
    cv.addEventListener('dblclick', () => { const oo = objPorId(RP().S.sel); if (oo) abrirPlanta(oo.id); });
    bar.after(sMapa);
    const g363 = q('.rg363s'); if (g363) { sMapa.after(g363); const d = g363.querySelector('details'); if (d) { d.classList.add('rbx365'); marcar(d, 'grafo363'); } }
    const ultimo = g363 || sMapa;
    const sCmd = secao('cmd', '💬 Diga o que fazer', false, [lCmd]);
    const sTar = secao('tarefa', '➕ Montar tarefa (tipo, onde, quando)', true, [lTipo, lModo]);
    const sTraj = secao('traj', '🧵 Trajetos nomeados <span class="n" data-ntraj></span>', false, [document.createElement('div')]); sTraj.querySelector('div > div').dataset.tj365 = '1';
    const sProg = secao('prog', '📋 Programa <span class="n" data-nprog></span>', true, [prog, lRun]);
    const exBox = document.createElement('div'); exBox.innerHTML = EXEMPLOS.map((E) => '<div class="ex"><div><b>' + esc(E.nome) + '</b><br><small>' + esc(E.desc) + '</small></div><button data-u="ex" data-ex="' + E.id + '" title="Troca o programa por este exemplo">Usar</button><button data-u="exJ" data-ex="' + E.id + '" title="Acrescenta ao programa atual">＋</button></div>').join('');
    const sEx = secao('exemplos', '✨ Programas de exemplo', false, [exBox]);
    const sLog = secao('log', '📜 Registro', false, [log]);
    ultimo.after(sCmd); sCmd.after(sTar); sTar.after(sTraj); sTraj.after(sProg); sProg.after(sEx); sEx.after(sLog);
    /* seções do 361 */
    D.querySelectorAll('.rb361 > details').forEach((d) => { d.classList.add('rbx365'); const t = (d.querySelector('summary') || {}).textContent || ''; marcar(d, '361:' + t.replace(/[^\wÀ-ú]+/g, '').slice(0, 24)); const cv2 = d.querySelector('[data-gcv]');
      if (cv2 && !cv2._ux365) { cv2._ux365 = true; cv2.title = 'Duplo clique abre o desenho em janela (zoom, ferramentas)'; cv2.addEventListener('dblclick', () => abrirPlanta(o.id, { camada: 'grafo361' })); const bt = document.createElement('button'); bt.textContent = '⤢ Abrir o desenho'; bt.dataset.u = 'planta361'; const ln = d.querySelector('.ln'); if (ln) ln.appendChild(bt); } });
    /* tarefa "percorrer trajeto": escolhe qual */
    const selT = document.createElement('select'); selT.dataset.traj365 = '1'; selT.title = 'Trajeto nomeado'; selT.style.display = 'none'; const voltas = document.createElement('input'); voltas.type = 'number'; voltas.min = 1; voltas.max = 50; voltas.value = 1; voltas.dataset.voltas365 = '1'; voltas.title = 'voltas'; voltas.style.cssText = 'width:52px;display:none';
    const sTipo = lTipo.querySelector('[data-tipo]'); sTipo.after(selT, voltas);
    const mostraTraj = () => { const on = sTipo.value === 'trajeto365'; selT.style.display = voltas.style.display = on ? '' : 'none'; const se = lTipo.querySelector('[data-esc]'), ra = lTipo.querySelector('[data-raio]'); if (se) se.style.display = on ? 'none' : ''; if (ra) ra.style.display = on ? 'none' : ''; if (on) encherSel(selT, o); };
    sTipo.addEventListener('change', mostraTraj); mostraTraj();
    /* "+ No programa" / "▶ Agora" com trajeto: tratados aqui antes do app */
    D.addEventListener('click', (e) => { const b = e.target.closest('[data-a="add"],[data-a="ja"]'); if (!b || sTipo.value !== 'trajeto365') return; e.stopPropagation(); e.preventDefault();
      const oo = objPorId(RP().S.sel); if (!oo) return; if (!selT.value) { toast('Crie um trajeto em 🧵 Trajetos nomeados.', 2600, 'error'); sTraj.open = true; return; }
      const rep = (lTipo.querySelector('[data-rep]') || {}).value || 'uma', t = { tipo: 'trajeto365', trajetoId: selT.value, voltas: +voltas.value || 1, escopo: { tipo: 'mapa' }, repetir: rep, intervaloMin: +((lTipo.querySelector('[data-int]') || {}).value) || 30 };
      if (b.dataset.a === 'ja') { RP().executar(oo.id, t); return; } const p = RP().programaDe(oo); RP().gravarPrograma(oo, { tarefas: p.tarefas.concat(t), base: p.base || { x: oo.x, y: oo.y, andar: andarDe(oo) } }); RP().renderApp(el, el._rb && el._rb.opc); }, true);
    D.addEventListener('click', (e) => onUX(el, D, e));
    D.addEventListener('change', (e) => onMudaTraj(el, D, e));
    D.addEventListener('input', (e) => { const t = e.target; if (t.dataset.tjnome == null) return; const oo = objPorId(RP().S.sel), L = trajetosDe(oo), T = L.find((k) => k.id === t.dataset.tjnome); if (T) { T.nome = t.value || 'Trajeto'; gravarTrajetos(oo, L); } });
    listaTraj(D, o); rotularProg(D, o);
    const pl = q('[data-prog-lista]'); if (pl && window.MutationObserver) new MutationObserver(() => rotularProg(D, objPorId(RP().S.sel))).observe(pl, { childList: true });
  }
  function encherSel(sel, o) { const L = trajetosDe(o), v = sel.value; sel.innerHTML = L.length ? L.map((k) => '<option value="' + esc(k.id) + '">' + esc(k.nome) + ' (' + k.pontos.length + ')</option>').join('') : '<option value="">— nenhum trajeto —</option>'; if (L.some((k) => k.id === v)) sel.value = v; }
  function rotularProg(D, o) {
    if (!o) return; const p = RP().programaDe(o), L = trajetosDe(o), n = D.querySelector('[data-nprog]'); if (n) n.textContent = '(' + p.tarefas.length + ' tarefa' + (p.tarefas.length === 1 ? '' : 's') + ')';
    D.querySelectorAll('[data-prog-lista] .rbTar').forEach((row, i) => { const t = p.tarefas[i]; if (!t || row.dataset.rot365) return; row.dataset.rot365 = '1';
      let extra = ''; if (t.tipo === 'trajeto365') { const T = L.find((k) => k.id === t.trajetoId); extra = '"' + (T ? T.nome : '?') + '"' + (t.voltas > 1 ? ' × ' + t.voltas : ''); }
      else if (t.tipo === 'sequencia' && R361() && R361().descPasso365) extra = (t.passos || []).slice(0, 4).map((ps) => (ps.tipo === 'ir' ? '📍 ir' : ps.tipo === 'anim' ? '🤖 ' + (ps.nome || '') : ps.tipo === 'esperar' ? '⏳ ' + ps.s + ' s' : ps.tipo === 'interagir' ? '🔧 ' + ps.acao : R361().descPasso365(o, ps))).join(' → ') + ((t.passos || []).length > 4 ? ' → …' : '');
      if (!extra) return; const s = document.createElement('i'); s.style.cssText = 'opacity:.8;font-size:11.5px;margin-left:4px'; s.textContent = extra; const fl = row.querySelector('span[style*="flex:1"]'); row.insertBefore(s, fl || null); });
  }
  function listaTraj(D, o) {
    const box = D.querySelector('[data-tj365]'); if (!box || !o) return; const L = trajetosDe(o), n = D.querySelector('[data-ntraj]'); if (n) n.textContent = '(' + L.length + ')';
    box.innerHTML = '<div class="rbRow"><button data-u="tjNovo">＋ Novo trajeto</button><button data-u="tjLegado" title="Copia o trajeto de limpeza (✏️ Desenhar trajeto) como um trajeto nomeado">⇢ Do trajeto de limpeza</button><span style="font-size:11px;opacity:.75">Desenhe na janela ⤢ (✏️). Cada trajeto vira passo do programa.</span></div>'
      + (L.length ? L.map((T, i) => '<div class="tj' + (PL.traj === T.id ? ' sel' : '') + '"><i style="background:' + esc(T.cor || CORES[i % CORES.length]) + '"></i><input type="text" data-tjnome="' + esc(T.id) + '" value="' + esc(T.nome) + '"><span style="font-size:11px;opacity:.75">' + T.pontos.length + ' pts</span>'
        + '<button data-u="tjDes" data-tj="' + esc(T.id) + '" title="Desenhar / editar na janela">✏️</button><button data-u="tjIr" data-tj="' + esc(T.id) + '" title="Percorrer agora">▶</button><button data-u="tjProg" data-tj="' + esc(T.id) + '" title="Pôr no programa">➕</button><button data-u="tjInv" data-tj="' + esc(T.id) + '" title="Inverter o sentido">⇄</button><button data-u="tjDup" data-tj="' + esc(T.id) + '" title="Duplicar">⧉</button><button data-u="tjDel" data-tj="' + esc(T.id) + '" title="Apagar">🗑</button></div>').join('')
        : '<div style="opacity:.7">Nenhum trajeto. ＋ Novo trajeto e desenhe com cliques na janela do desenho.</div>');
  }
  function onMudaTraj() { /* reservado */ }
  function onUX(el, D, e) {
    const b = e.target.closest('[data-u]'); if (!b) return; e.stopPropagation(); const u = b.dataset.u, o = objPorId(RP().S.sel); if (!o) return;
    if (u === 'recolher' || u === 'abrirTudo') { D.querySelectorAll('details').forEach((d) => { d.open = u === 'abrirTudo'; }); return; }
    if (u === 'ir') { UX.irClique = !UX.irClique; salvarUX(); document.querySelectorAll('[data-u="ir"],[data-x365="ir"]').forEach((x) => x.classList.toggle('on', UX.irClique)); if (PL.J) PL.ferr = UX.irClique ? 'ir' : (PL.ferr === 'ir' ? 'ver' : PL.ferr), marcaFerr(); toast(UX.irClique ? '🎯 Ligado: clique num desenho para mandar o robô.' : '🎯 Desligado.', 1800); return; }
    if (u === 'planta') { abrirPlanta(o.id); return; }
    if (u === 'planta361') { abrirPlanta(o.id, { camada: 'grafo361' }); return; }
    if (u === 'ver') { abrirVisao(o.id); return; }
    if (u === 'ex' || u === 'exJ') { if (u === 'ex' && RP().programaDe(o).tarefas.length && !confirm('Trocar o programa atual pelo exemplo?')) return; carregarExemplo(o, b.dataset.ex, u === 'exJ'); RP().renderApp(el, el._rb && el._rb.opc); return; }
    const L = trajetosDe(o), T = L.find((k) => k.id === b.dataset.tj);
    if (u === 'tjNovo') { const N = { id: novoId(), nome: 'Trajeto ' + (L.length + 1), cor: CORES[L.length % CORES.length], pontos: [] }; L.push(N); gravarTrajetos(o, L); PL.traj = N.id; listaTraj(D, o); abrirPlanta(o.id, { ferr: 'desenhar', traj: N.id }); return; }
    if (u === 'tjLegado') { const p = RP().programaDe(o); if (!(p.trajeto || []).length) { toast('O trajeto de limpeza está vazio.', 2200, 'error'); return; } L.push({ id: novoId(), nome: 'Trajeto de limpeza', cor: CORES[L.length % CORES.length], pontos: p.trajeto.map((k) => ({ x: k.x, y: k.y, andar: andarDe(o) })) }); gravarTrajetos(o, L); listaTraj(D, o); return; }
    if (!T) return;
    if (u === 'tjDes') { PL.traj = T.id; listaTraj(D, o); abrirPlanta(o.id, { ferr: 'desenhar', traj: T.id }); }
    else if (u === 'tjIr') { if (!T.pontos.length) { toast('Desenhe pontos no trajeto primeiro (✏️).', 2400, 'error'); return; } percorrer(o, T); }
    else if (u === 'tjProg') { const p = RP().programaDe(o); RP().gravarPrograma(o, { tarefas: p.tarefas.concat({ tipo: 'trajeto365', trajetoId: T.id, voltas: 1, escopo: { tipo: 'mapa' }, repetir: 'uma' }), base: p.base || { x: o.x, y: o.y, andar: andarDe(o) } }); RP().renderApp(el, el._rb && el._rb.opc); toast('➕ "' + T.nome + '" no programa.'); }
    else if (u === 'tjInv') { T.pontos.reverse(); gravarTrajetos(o, L); listaTraj(D, o); }
    else if (u === 'tjDup') { L.splice(L.indexOf(T) + 1, 0, Object.assign(JSON.parse(JSON.stringify(T)), { id: novoId(), nome: T.nome + ' (cópia)', cor: CORES[L.length % CORES.length] })); gravarTrajetos(o, L); listaTraj(D, o); }
    else if (u === 'tjDel') { if (!confirm('Apagar o trajeto "' + T.nome + '"?')) return; gravarTrajetos(o, L.filter((k) => k !== T)); if (PL.traj === T.id) PL.traj = null; listaTraj(D, o); }
  }

  /* ═════════════ ⤢ desenho em janela (zoom, ferramentas) ═════════════ */
  const PL = { J: null, id: null, ferr: 'ver', traj: null, andar: 0, cx: 0, cz: 0, sc: 40, seguir: false, arr: null, hover: null, camadas: { trajetos: true, grafo361: true, limpeza: true }, ligaNo: null, selPt: null };
  const W2S = (cv, x, z) => [(x - PL.cx) * PL.sc + cv.width / 2, (z - PL.cz) * PL.sc + cv.height / 2];
  const S2W = (cv, sx, sy) => [(sx - cv.width / 2) / PL.sc + PL.cx, (sy - cv.height / 2) / PL.sc + PL.cz];
  const grafo361 = (m) => { m.grafoRobos361 = m.grafoRobos361 || { nos: [], arestas: [] }; return m.grafoRobos361; };
  function salvarMapa() { try { const M = mapa(); if (window.DB && DB.saveMap && M) DB.saveMap(M); } catch (e) { /* ignora */ } }
  function marcaFerr() { if (!PL.J) return; PL.J.querySelectorAll('[data-pf]').forEach((b) => b.classList.toggle('on', b.dataset.pf === PL.ferr)); const st = PL.J.querySelector('[data-pdica]'); if (st) st.textContent = DICAS[PL.ferr] || ''; }
  const DICAS = { ver: 'Arraste para mover a vista; roda do mouse/pinça = zoom no cursor.', ir: '🎯 Clique: o robô vai até o ponto (troca de andar pelo grafo, se houver).', desenhar: '✏️ Clique acrescenta um ponto ao trajeto escolhido; arraste um ponto para movê-lo; Delete apaga o ponto selecionado.', no: '➕ Clique cria um nó do grafo de rotas (troca de andar do 361). Shift+clique apaga.', liga: '🔗 Clique em dois nós para ligá-los (tipo escolhido ao lado).' };
  function enquadrar(o, W, H) {
    const m = mapa(), pts = [[o.x, o.y]]; trajetosDe(o).forEach((T) => T.pontos.filter((p) => (p.andar || 0) === PL.andar).forEach((p) => pts.push([p.x, p.y])));
    (m.walls || []).filter((w) => (w.piso || 0) === PL.andar).forEach((w) => { if (Math.hypot(w.x1 - o.x, w.y1 - o.y) < 25) pts.push([w.x1, w.y1], [w.x2, w.y2]); });
    if (pts.length < 3) pts.push([o.x - 5, o.y - 4], [o.x + 5, o.y + 4]);
    const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]), x0 = Math.min(...xs) - 1.5, x1 = Math.max(...xs) + 1.5, z0 = Math.min(...zs) - 1.5, z1 = Math.max(...zs) + 1.5;
    PL.cx = (x0 + x1) / 2; PL.cz = (z0 + z1) / 2; PL.sc = cl(Math.min((W || 760) / (x1 - x0), (H || 470) / (z1 - z0)), 4, 200);
  }
  function abrirPlanta(id, opc) {
    opc = opc || {}; const m = mapa(), o = objPorId(id); if (!o || !m) { toast('Robô não encontrado.'); return null; }
    if (PL.J) PL.J.remove(); PL.id = id; PL.andar = andarDe(o); PL.selPt = null; PL.ligaNo = null; if (opc.traj) PL.traj = opc.traj; if (!PL.traj || !trajetosDe(o).some((t) => t.id === PL.traj)) PL.traj = (trajetosDe(o)[0] || {}).id || null;
    PL.ferr = opc.ferr || (UX.irClique ? 'ir' : 'ver'); if (opc.camada === 'grafo361') { PL.camadas.grafo361 = true; if (!opc.ferr) PL.ferr = 'no'; }
    const J = PL.J = document.createElement('div'); J.className = 'rg363 rpl365';
    J.style.cssText = 'position:fixed;left:50%;top:60px;transform:translateX(-50%);z-index:10047;width:min(1100px,97vw);height:min(680px,88vh);background:var(--panel-bg,#1f2430);color:var(--text,#e5e7eb);border:1px solid var(--border,#3a4250);border-radius:10px;box-shadow:0 12px 40px rgba(0,0,0,.5);display:flex;flex-direction:column;font:12.5px system-ui,sans-serif';
    const btn = (k, t, tt) => '<button data-pf="' + k + '" title="' + esc(tt || '') + '">' + t + '</button>';
    J.innerHTML = '<style>.rpl365 .bar{display:flex;flex-wrap:wrap;gap:4px;align-items:center;padding:6px 8px;border-bottom:1px solid rgba(127,127,127,.3)}.rpl365 button{padding:3px 8px;border-radius:6px;border:1px solid rgba(148,163,184,.4);background:rgba(148,163,184,.12);color:inherit;cursor:pointer}.rpl365 button.on{background:#2563eb;border-color:#2563eb;color:#fff}.rpl365 select{width:auto!important;max-width:150px;margin:0;background:rgba(0,0,0,.25);color:inherit;border:1px solid rgba(148,163,184,.4);border-radius:5px;padding:2px 4px}.rpl365 canvas{flex:1;min-width:0;cursor:crosshair;touch-action:none}.rpl365 .pr{width:250px;flex:none;overflow:auto;padding:8px;border-left:1px solid rgba(127,127,127,.3)}.rpl365 .st{padding:4px 8px;font-size:11.5px;opacity:.85;border-top:1px solid rgba(127,127,127,.3)}.rpl365 .tjl{display:flex;gap:4px;align-items:center;padding:3px 4px;border-radius:5px;cursor:pointer}.rpl365 .tjl.sel{background:rgba(245,158,11,.18)}.rpl365 .tjl i{width:12px;height:12px;border-radius:3px;flex:none}</style>'
      + '<div class="bar" data-cab style="cursor:move"><b>🗺 Desenho — ' + esc(o.nome || o.tipo) + '</b><span style="flex:1"></span><button data-px="ver3d" title="Câmera na altura dos olhos do robô">👁 O que o robô vê</button><button data-px="parar">⏹ Parar o robô</button><button data-px="fechar">✕</button></div>'
      + '<div class="bar">' + btn('ver', '✋ Ver/mover') + btn('ir', '🎯 Clicar = ir', 'O robô vai até onde você clicar') + btn('desenhar', '✏️ Desenhar trajeto') + btn('no', '➕ Nó de rota', 'Grafo de rotas e troca de andar (361)') + btn('liga', '🔗 Ligar nós') + '<select data-ptipo title="tipo da ligação"><option>andar</option><option>escada</option><option>marinheiro</option><option>elevador</option><option>salto</option></select>'
      + '<span style="width:8px"></span><button data-px="zm">−</button><button data-px="zp">+</button><button data-px="fit">⤢ Enquadrar</button><label style="display:flex;gap:3px;align-items:center"><input type="checkbox" data-pseg>📍 Seguir</label> Andar <select data-pand></select></div>'
      + '<div style="flex:1;display:flex;min-height:0"><canvas data-pcv></canvas><div class="pr" data-ppr></div></div><div class="st"><span data-pdica></span> <span data-pst style="float:right"></span></div>';
    document.body.appendChild(J);
    ['pointerdown', 'mousedown', 'wheel', 'keydown', 'keyup', 'keypress'].forEach((ev) => J.addEventListener(ev, (e) => e.stopPropagation()));
    const q = (s) => J.querySelector(s), cv = q('[data-pcv]');
    const ands = [...new Set([0, ...(m.objects || []).map(andarDe), ...grafo361(m).nos.map((n) => n.andar)])].sort((a, b) => a - b); q('[data-pand]').innerHTML = ands.map((a) => '<option value="' + a + '"' + (a === PL.andar ? ' selected' : '') + '>' + (a ? a + 'º andar' : 'térreo') + '</option>').join('');
    q('[data-pand]').onchange = (e) => { PL.andar = +e.target.value; }; q('[data-pseg]').onchange = (e) => { PL.seguir = e.target.checked; };
    J.addEventListener('click', (e) => { const f = e.target.closest('[data-pf]'); if (f) { PL.ferr = f.dataset.pf; PL.ligaNo = null; if ((PL.ferr === 'ir') !== UX.irClique) { UX.irClique = PL.ferr === 'ir'; salvarUX(); document.querySelectorAll('[data-u="ir"],[data-x365="ir"]').forEach((x) => x.classList.toggle('on', UX.irClique)); } marcaFerr(); return; }
      const b = e.target.closest('[data-px]'); if (!b) return; const x = b.dataset.px, oo = objPorId(PL.id); if (!oo) return;
      if (x === 'fechar') { J.remove(); PL.J = null; } else if (x === 'parar') RP().parar(oo.id); else if (x === 'ver3d') abrirVisao(oo.id);
      else if (x === 'zp' || x === 'zm') PL.sc = cl(PL.sc * (x === 'zp' ? 1.25 : 0.8), 4, 400); else if (x === 'fit') enquadrar(oo, cv.width, cv.height);
      else if (x === 'tjNovo') { const L = trajetosDe(oo), N = { id: novoId(), nome: 'Trajeto ' + (L.length + 1), cor: CORES[L.length % CORES.length], pontos: [] }; L.push(N); gravarTrajetos(oo, L); PL.traj = N.id; PL.ferr = 'desenhar'; marcaFerr(); painel(); atualizarApps(); }
      else if (x === 'tjSel') { PL.traj = b.dataset.tj; PL.ferr = 'desenhar'; marcaFerr(); painel(); }
      else if (x === 'tjIr') { const T = trajetosDe(oo).find((k) => k.id === b.dataset.tj); if (T && T.pontos.length) percorrer(oo, T); }
      else if (x === 'tjLimpa') { const L = trajetosDe(oo), T = L.find((k) => k.id === b.dataset.tj); if (T && confirm('Apagar os pontos de "' + T.nome + '"?')) { T.pontos = []; gravarTrajetos(oo, L); painel(); } }
      else if (x === 'cam') { PL.camadas[b.dataset.c] = !PL.camadas[b.dataset.c]; painel(); } });
    const cab = q('[data-cab]'); let arrJ = null; cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button,input,label,select')) return; const rc = J.getBoundingClientRect(); arrJ = { dx: e.clientX - rc.left, dy: e.clientY - rc.top }; J.style.transform = 'none'; cab.setPointerCapture(e.pointerId); });
    cab.addEventListener('pointermove', (e) => { if (!arrJ) return; J.style.left = Math.max(0, e.clientX - arrJ.dx) + 'px'; J.style.top = Math.max(0, e.clientY - arrJ.dy) + 'px'; }); cab.addEventListener('pointerup', () => { arrJ = null; });
    J.tabIndex = -1; J.addEventListener('keydown', (e) => { if ((e.key === 'Delete' || e.key === 'Backspace') && PL.selPt && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { const oo = objPorId(PL.id), L = trajetosDe(oo), T = L.find((k) => k.id === PL.selPt.tj); if (T) { T.pontos.splice(PL.selPt.i, 1); gravarTrajetos(oo, L); PL.selPt = null; painel(); } e.preventDefault(); } });
    ligarCanvas(cv); marcaFerr(); painel();
    requestAnimationFrame(() => { enquadrar(o, cv.width, cv.height); });
    const loop = () => { if (!PL.J || !PL.J.isConnected || PL.J !== J) return; desenharPlanta(cv); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    return J;
  }
  function atualizarApps() { document.querySelectorAll('.rbApp').forEach((el) => { const D = el.querySelector('[data-dir]'), o = objPorId(RP().S.sel); if (D && o) listaTraj(D, o); }); }
  function painel() {
    const pr = PL.J && PL.J.querySelector('[data-ppr]'), o = objPorId(PL.id); if (!pr || !o) return; const L = trajetosDe(o);
    pr.innerHTML = '<b>🧵 Trajetos nomeados</b><div style="margin:4px 0"><button data-px="tjNovo">＋ Novo trajeto</button></div>'
      + (L.length ? L.map((T, i) => '<div class="tjl' + (PL.traj === T.id ? ' sel' : '') + '" data-px="tjSel" data-tj="' + esc(T.id) + '"><i style="background:' + esc(T.cor || CORES[i % CORES.length]) + '"></i><span style="flex:1">' + esc(T.nome) + ' <small style="opacity:.7">(' + T.pontos.length + ')</small></span><button data-px="tjIr" data-tj="' + esc(T.id) + '" title="Percorrer agora">▶</button><button data-px="tjLimpa" data-tj="' + esc(T.id) + '" title="Apagar os pontos">🧽</button></div>').join('') : '<div style="opacity:.7;font-size:11.5px">Nenhum. Crie e desenhe com ✏️.</div>')
      + '<div style="font-size:11px;opacity:.75;margin:4px 0 10px">O trajeto escolhido (realçado) recebe os pontos do ✏️. Renomeie, inverta, duplique e ponha no programa na seção 🧵 do app.</div>'
      + '<b>Camadas</b>' + [['trajetos', '🧵 Trajetos nomeados'], ['grafo361', '🕸 Grafo de rotas (andares)'], ['limpeza', '🧹 Trajeto e área de limpeza']].map(([k, t]) => '<div><label style="display:flex;gap:4px;align-items:center;cursor:pointer"><input type="checkbox" data-px="cam" data-c="' + k + '"' + (PL.camadas[k] ? ' checked' : '') + '>' + t + '</label></div>').join('')
      + '<div style="font-size:11px;opacity:.75;margin-top:10px;line-height:1.45"><b>Legenda</b><br>● verde = robô (seta = frente) · linha ciana = rota atual · tracejado laranja = trajeto de limpeza · nós brancos = grafo de rotas (amarelo escada, azul elevador, rosa salto).</div>';
    atualizarApps();
  }
  function pickPt(cv, sx, sy) {
    const o = objPorId(PL.id); if (!o) return null; for (const T of trajetosDe(o)) { if (!PL.camadas.trajetos) break; for (let i = 0; i < T.pontos.length; i++) { const p = T.pontos[i]; if ((p.andar || 0) !== PL.andar) continue; const s = W2S(cv, p.x, p.y); if (Math.hypot(s[0] - sx, s[1] - sy) < 9) return { tj: T.id, i }; } } return null;
  }
  function pickNo(cv, sx, sy) { const m = mapa(); return grafo361(m).nos.filter((n) => n.andar === PL.andar).find((n) => { const s = W2S(cv, n.x, n.z); return Math.hypot(s[0] - sx, s[1] - sy) < 9; }) || null; }
  function ligarCanvas(cv) {
    const ajusta = () => { const rc = cv.getBoundingClientRect(); const w = Math.max(100, Math.round(rc.width)), h = Math.max(100, Math.round(rc.height)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } };
    ajusta(); new ResizeObserver(ajusta).observe(cv);
    const pos = (e) => { const rc = cv.getBoundingClientRect(); return [(e.clientX - rc.left) * cv.width / rc.width, (e.clientY - rc.top) * cv.height / rc.height]; };
    const toques = new Map(); let pinca = null;
    cv.addEventListener('wheel', (e) => { e.preventDefault(); const [sx, sy] = pos(e), [wx, wz] = S2W(cv, sx, sy); PL.sc = cl(PL.sc * Math.exp(-e.deltaY * 0.0015), 4, 400); const [wx2, wz2] = S2W(cv, sx, sy); PL.cx += wx - wx2; PL.cz += wz - wz2; }, { passive: false });
    cv.addEventListener('pointerdown', (e) => {
      cv.setPointerCapture(e.pointerId); toques.set(e.pointerId, pos(e)); PL.J.focus();
      if (toques.size === 2) { const [a, b] = [...toques.values()]; pinca = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), sc: PL.sc }; PL.arr = null; return; }
      const [sx, sy] = pos(e), [wx, wz] = S2W(cv, sx, sy), o = objPorId(PL.id), m = mapa(); if (!o || !m) return;
      if (e.button === 1 || e.button === 2) { PL.arr = { pan: true, sx, sy, cx: PL.cx, cz: PL.cz }; return; }
      if (PL.ferr === 'ir') { irAte(o, wx, wz, PL.andar); PL.marca = { x: wx, z: wz, t: performance.now() }; return; }
      if (PL.ferr === 'desenhar') { const h = pickPt(cv, sx, sy); if (h) { PL.selPt = h; PL.traj = h.tj; PL.arr = { pt: h }; painel(); return; }
        let L = trajetosDe(o), T = L.find((k) => k.id === PL.traj); if (!T) { T = { id: novoId(), nome: 'Trajeto ' + (L.length + 1), cor: CORES[L.length % CORES.length], pontos: [] }; L.push(T); PL.traj = T.id; }
        T.pontos.push({ x: +wx.toFixed(2), y: +wz.toFixed(2), andar: PL.andar }); PL.selPt = { tj: T.id, i: T.pontos.length - 1 }; gravarTrajetos(o, L); painel(); return; }
      if (PL.ferr === 'no') { const G = grafo361(m), h = pickNo(cv, sx, sy); if (e.shiftKey && h) { G.nos = G.nos.filter((n) => n !== h); G.arestas = G.arestas.filter(([a, b]) => a !== h.id && b !== h.id); salvarMapa(); return; } if (h) { PL.arr = { no: h }; return; } G.nos.push({ id: novoId('n'), x: +wx.toFixed(2), z: +wz.toFixed(2), andar: PL.andar }); salvarMapa(); return; }
      if (PL.ferr === 'liga') { const G = grafo361(m), h = pickNo(cv, sx, sy); if (!h) { PL.ligaNo = null; return; } if (PL.ligaNo && PL.ligaNo !== h.id) { G.arestas.push([PL.ligaNo, h.id, (PL.J.querySelector('[data-ptipo]') || {}).value || 'andar']); PL.ligaNo = null; salvarMapa(); } else PL.ligaNo = h.id; return; }
      PL.arr = { pan: true, sx, sy, cx: PL.cx, cz: PL.cz };
    });
    cv.addEventListener('pointermove', (e) => {
      if (toques.has(e.pointerId)) toques.set(e.pointerId, pos(e));
      if (pinca && toques.size === 2) { const [a, b] = [...toques.values()]; PL.sc = cl(pinca.sc * Math.hypot(a[0] - b[0], a[1] - b[1]) / (pinca.d || 1), 4, 400); return; }
      const [sx, sy] = pos(e); PL.hover = S2W(cv, sx, sy); if (!PL.arr) return;
      if (PL.arr.pan) { PL.cx = PL.arr.cx - (sx - PL.arr.sx) / PL.sc; PL.cz = PL.arr.cz - (sy - PL.arr.sy) / PL.sc; if (PL.seguir) { PL.seguir = false; const sg = PL.J.querySelector('[data-pseg]'); if (sg) sg.checked = false; } return; }
      if (PL.arr.pt) { const o = objPorId(PL.id), L = trajetosDe(o), T = L.find((k) => k.id === PL.arr.pt.tj), p = T && T.pontos[PL.arr.pt.i]; if (p) { const [wx, wz] = S2W(cv, sx, sy); p.x = +wx.toFixed(2); p.y = +wz.toFixed(2); PL.arr.L = L; PL.arr.mudou = true; PL.arrPrev = L; } return; }
      if (PL.arr.no) { const [wx, wz] = S2W(cv, sx, sy); PL.arr.no.x = +wx.toFixed(2); PL.arr.no.z = +wz.toFixed(2); PL.arr.mudouNo = true; }
    });
    const fim = (e) => { toques.delete(e.pointerId); if (toques.size < 2) pinca = null; if (PL.arr && PL.arr.mudou) { gravarTrajetos(objPorId(PL.id), PL.arr.L); painel(); } if (PL.arr && PL.arr.mudouNo) salvarMapa(); PL.arr = null; PL.arrPrev = null; };
    cv.addEventListener('pointerup', fim); cv.addEventListener('pointercancel', fim); cv.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  function comodosDe(m) { try { return (window.HVACSystem && HVACSystem.comodos ? HVACSystem.comodos(m) : []) || []; } catch (e) { return []; } }
  function desenharPlanta(cv) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, m = mapa(), o = objPorId(PL.id); if (!m || !o) return; const r = RP().S.rt.get(o.id), an = PL.andar;
    if (PL.seguir && andarDe(o) === an) { PL.cx += (o.x - PL.cx) * 0.15; PL.cz += (o.y - PL.cz) * 0.15; }
    g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
    const passo = PL.sc > 14 ? 1 : 5, [ax, az] = S2W(cv, 0, 0), [bx, bz] = S2W(cv, W, H); g.strokeStyle = 'rgba(148,163,184,.08)'; g.lineWidth = 1; g.beginPath();
    for (let x = Math.floor(ax / passo) * passo; x <= bx; x += passo) { const p = W2S(cv, x, 0)[0]; g.moveTo(p, 0); g.lineTo(p, H); } for (let z = Math.floor(az / passo) * passo; z <= bz; z += passo) { const p = W2S(cv, 0, z)[1]; g.moveTo(0, p); g.lineTo(W, p); } g.stroke();
    comodosDe(m).filter((c) => (c.piso || 0) === an && c.pontos && c.pontos.length > 2).forEach((c) => { g.fillStyle = 'rgba(56,189,248,.05)'; g.beginPath(); c.pontos.forEach((p, i) => { const s = W2S(cv, p.x != null ? p.x : p[0], p.y != null ? p.y : p[1]); if (i) g.lineTo(s[0], s[1]); else g.moveTo(s[0], s[1]); }); g.closePath(); g.fill();
      const cx = c.pontos.reduce((a, p) => a + (p.x != null ? p.x : p[0]), 0) / c.pontos.length, cz = c.pontos.reduce((a, p) => a + (p.y != null ? p.y : p[1]), 0) / c.pontos.length, s = W2S(cv, cx, cz); g.fillStyle = 'rgba(148,163,184,.45)'; g.font = '11px system-ui'; g.textAlign = 'center'; g.fillText(c.rotulo || c.nome || '', s[0], s[1]); g.textAlign = 'left'; });
    g.strokeStyle = '#64748b'; g.lineWidth = Math.max(2, 0.15 * PL.sc); g.lineCap = 'round'; (m.walls || []).filter((w) => (w.piso || 0) === an).forEach((w) => { const a = W2S(cv, w.x1, w.y1), b = W2S(cv, w.x2, w.y2); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); });
    (m.objects || []).filter((q) => q !== o && andarDe(q) === an && !/piso|tapete|forro|laje|telha|parede/.test(q.tipo || '')).forEach((q) => { const L = num(q.largura, 0.5), P = num(q.profundidade, 0.5), s = W2S(cv, q.x, q.y); if (s[0] < -200 || s[1] < -200 || s[0] > W + 200 || s[1] > H + 200) return; g.save(); g.translate(s[0], s[1]); g.rotate(q.angulo || 0); g.fillStyle = RP().TIPOS.has(q.tipo) ? 'rgba(34,197,94,.35)' : 'rgba(71,85,105,.55)'; g.fillRect(-L * PL.sc / 2, -P * PL.sc / 2, L * PL.sc, P * PL.sc); g.restore(); if (PL.sc > 35 && L * P > 0.25) { g.fillStyle = 'rgba(203,213,225,.55)'; g.font = '10px system-ui'; g.textAlign = 'center'; g.fillText((q.nome || q.tipo).slice(0, 18), s[0], s[1] + 3); g.textAlign = 'left'; } });
    /* grafo de rotas (361) */
    if (PL.camadas.grafo361) { const G = grafo361(m), id = new Map(G.nos.map((n) => [n.id, n])), cor = { andar: '#94a3b8', escada: '#facc15', marinheiro: '#fb923c', elevador: '#38bdf8', salto: '#f472b6' };
      G.arestas.forEach(([a, b, t]) => { const A = id.get(a), B = id.get(b); if (!A || !B || (A.andar !== an && B.andar !== an)) return; const pa = W2S(cv, A.x, A.z), pb = W2S(cv, B.x, B.z); g.strokeStyle = cor[t] || '#94a3b8'; g.lineWidth = t === 'andar' ? 1.5 : 3; g.setLineDash(A.andar !== B.andar ? [5, 4] : []); g.beginPath(); g.moveTo(pa[0], pa[1]); g.lineTo(pb[0], pb[1]); g.stroke(); g.setLineDash([]); });
      G.nos.filter((n) => n.andar === an).forEach((n) => { const s = W2S(cv, n.x, n.z); g.fillStyle = PL.ligaNo === n.id ? '#fde047' : '#e2e8f0'; g.beginPath(); g.arc(s[0], s[1], 5, 0, TAU); g.fill(); }); }
    /* trajeto de limpeza e células */
    const p = RP().programaDe(o);
    if (PL.camadas.limpeza) { if (r && r.celulas && r.celulas.length) r.celulas.forEach((c, i) => { if (c.andar !== an) return; const s = W2S(cv, c.x - 0.175, c.z - 0.175); g.fillStyle = r.cobertos.has(i) ? 'rgba(34,197,94,.45)' : 'rgba(148,163,184,.10)'; g.fillRect(s[0], s[1], 0.35 * PL.sc - 1, 0.35 * PL.sc - 1); });
      if ((p.trajeto || []).length) { g.strokeStyle = 'rgba(245,158,11,.8)'; g.lineWidth = 2; g.setLineDash([5, 4]); g.beginPath(); p.trajeto.forEach((k, i) => { const s = W2S(cv, k.x, k.y); if (i) g.lineTo(s[0], s[1]); else g.moveTo(s[0], s[1]); }); g.stroke(); g.setLineDash([]); } }
    /* trajetos nomeados */
    if (PL.camadas.trajetos) trajetosDe(o).forEach((T, ti) => { const cor = T.cor || CORES[ti % CORES.length], sel = T.id === PL.traj, pts = T.pontos.filter((k) => (k.andar || 0) === an); if (!pts.length) return;
      g.strokeStyle = cor; g.globalAlpha = sel ? 1 : 0.55; g.lineWidth = sel ? 3 : 2; g.beginPath(); pts.forEach((k, i) => { const s = W2S(cv, k.x, k.y); if (i) g.lineTo(s[0], s[1]); else g.moveTo(s[0], s[1]); }); g.stroke();
      for (let i = 1; i < pts.length; i++) { const a = W2S(cv, pts[i - 1].x, pts[i - 1].y), b = W2S(cv, pts[i].x, pts[i].y), ang = Math.atan2(b[1] - a[1], b[0] - a[0]), mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2; g.fillStyle = cor; g.beginPath(); g.moveTo(mx + Math.cos(ang) * 7, my + Math.sin(ang) * 7); g.lineTo(mx + Math.cos(ang + 2.5) * 7, my + Math.sin(ang + 2.5) * 7); g.lineTo(mx + Math.cos(ang - 2.5) * 7, my + Math.sin(ang - 2.5) * 7); g.fill(); }
      T.pontos.forEach((k, i) => { if ((k.andar || 0) !== an) return; const s = W2S(cv, k.x, k.y), ps = PL.selPt && PL.selPt.tj === T.id && PL.selPt.i === i; g.fillStyle = ps ? '#fde047' : cor; g.beginPath(); g.arc(s[0], s[1], ps ? 8 : 6, 0, TAU); g.fill(); g.fillStyle = '#111'; g.font = 'bold 9px system-ui'; g.textAlign = 'center'; g.fillText(i + 1, s[0], s[1] + 3); g.textAlign = 'left'; });
      const s0 = W2S(cv, pts[0].x, pts[0].y); g.fillStyle = cor; g.font = 'bold 11px system-ui'; g.fillText(T.nome, s0[0] + 9, s0[1] - 8); g.globalAlpha = 1; });
    /* rota atual */
    if (r && r.caminho && r.tarefa && andarDe(o) === an) { g.strokeStyle = 'rgba(34,211,238,.85)'; g.lineWidth = 2; g.setLineDash([3, 3]); g.beginPath(); let s = W2S(cv, o.x, o.y); g.moveTo(s[0], s[1]); r.caminho.slice(r.ci || 1).forEach((k) => { s = W2S(cv, k.x, k.z); g.lineTo(s[0], s[1]); }); g.stroke(); g.setLineDash([]); }
    if (PL.marca && performance.now() - PL.marca.t < 1500) { const s = W2S(cv, PL.marca.x, PL.marca.z), u = (performance.now() - PL.marca.t) / 1500; g.strokeStyle = 'rgba(250,204,21,' + (1 - u) + ')'; g.lineWidth = 3; g.beginPath(); g.arc(s[0], s[1], 6 + 20 * u, 0, TAU); g.stroke(); }
    if (PL.ferr === 'desenhar' && PL.hover) { const T = trajetosDe(o).find((k) => k.id === PL.traj), ul = T && T.pontos.filter((k) => (k.andar || 0) === an).slice(-1)[0]; if (ul) { const a = W2S(cv, ul.x, ul.y), b = W2S(cv, PL.hover[0], PL.hover[1]); g.strokeStyle = 'rgba(253,224,71,.6)'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); g.setLineDash([]); } }
    /* robô */
    if (andarDe(o) === an) { const s = W2S(cv, o.x, o.y), a = o.angulo || 0, fx = -Math.sin(a), fz = Math.cos(a), R = Math.max(9, 0.3 * PL.sc);
      if (VIS.J) { g.fillStyle = 'rgba(250,250,210,.10)'; g.beginPath(); g.moveTo(s[0], s[1]); const ab = Math.atan2(fz, fx); g.arc(s[0], s[1], R * 9, ab - 0.6, ab + 0.6); g.closePath(); g.fill(); }
      g.fillStyle = '#22c55e'; g.strokeStyle = '#052e16'; g.lineWidth = 2; g.beginPath(); g.arc(s[0], s[1], R, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = '#052e16'; g.beginPath(); g.moveTo(s[0] + fx * R * 1.6, s[1] + fz * R * 1.6); g.lineTo(s[0] - fz * R * 0.6, s[1] + fx * R * 0.6); g.lineTo(s[0] + fz * R * 0.6, s[1] - fx * R * 0.6); g.fill();
      g.fillStyle = '#bbf7d0'; g.font = 'bold 11px system-ui'; g.fillText('🤖 ' + (o.nome || 'robô'), s[0] + R + 4, s[1] + R + 10); }
    else { g.fillStyle = '#94a3b8'; g.font = '12px system-ui'; g.fillText('🤖 o robô está no ' + (andarDe(o) ? andarDe(o) + 'º andar' : 'térreo'), 10, H - 10); }
    g.fillStyle = 'rgba(148,163,184,.8)'; g.font = '11px system-ui'; g.fillText('escala: ' + (passo === 1 ? '1 m' : '5 m') + ' por quadrado · ' + Math.round(PL.sc) + ' px/m', 10, 16);
    const st = PL.J && PL.J.querySelector('[data-pst]'), t = performance.now(); if (st && (!st._t || t - st._t > 300)) { st._t = t; st.textContent = r ? (r.status || '—') + ' · 🔋 ' + Math.round(r.bateria != null ? r.bateria : 100) + ' %' : 'Parado'; }
  }

  /* ═════════════ 🎯 e 👁 também na janela "Programa em grafo" ═════════════ */
  function enfeitarGrafo(J) {
    if (!J || J._ux365) return; J._ux365 = true; const bar = J.querySelector('.bar'), cv = J.querySelector('[data-cv]'); if (!bar || !cv) return;
    const b1 = document.createElement('button'); b1.dataset.x365 = 'ir'; b1.textContent = '🎯 Clicar = ir'; b1.title = 'Ligado: o clique no desenho manda o robô para lá (as ferramentas do grafo ficam em pausa)'; b1.classList.toggle('on', UX.irClique);
    const b2 = document.createElement('button'); b2.dataset.x365 = 'ver'; b2.textContent = '👁 O que o robô vê';
    const b3 = document.createElement('button'); b3.dataset.x365 = 'planta'; b3.textContent = '🗺 Trajetos'; b3.title = 'Desenho com os trajetos nomeados e o grafo de rotas';
    const fe = bar.querySelector('[data-x="fechar"]'); bar.insertBefore(b1, fe); bar.insertBefore(b2, fe); bar.insertBefore(b3, fe);
    const idR = () => RG() && RG().ED ? RG().ED.id : null;
    [b1, b2, b3].forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); const id = idR(); if (b === b1) { UX.irClique = !UX.irClique; salvarUX(); document.querySelectorAll('[data-u="ir"],[data-x365="ir"]').forEach((x) => x.classList.toggle('on', UX.irClique)); } else if (b === b2) { if (id) abrirVisao(id); } else if (id) abrirPlanta(id); }));
    cv.addEventListener('pointerdown', (e) => { if (!UX.irClique || e.button !== 0) return; const ED = RG().ED, o = objPorId(ED.id); if (!o) return; e.stopImmediatePropagation(); e.preventDefault();
      const rc = cv.getBoundingClientRect(), sx = (e.clientX - rc.left) * cv.width / rc.width, sy = (e.clientY - rc.top) * cv.height / rc.height; irAte(o, (sx - cv.width / 2) / ED.sc + ED.cx, (sy - cv.height / 2) / ED.sc + ED.cz, ED.andar); }, true);
  }
  if (window.MutationObserver) new MutationObserver((ms) => ms.forEach((mu) => mu.addedNodes.forEach((n) => { if (n.nodeType === 1 && n.classList.contains('rg363') && !n.classList.contains('rpl365')) enfeitarGrafo(n); }))).observe(document.body || document.documentElement, { childList: true });

  /* ═════════════ 👁 o que o robô vê ═════════════ */
  const VIS = { J: null, id: null, cam: null, rt: null, buf: null, lut: null, t: null, caixa: null };
  function abrirVisao(id) {
    const o = objPorId(id); if (!o) return; if (VIS.J) VIS.J.remove(); VIS.id = id; VIS.caixa = null;
    const J = VIS.J = document.createElement('div'); J.className = 'rvis365';
    J.style.cssText = 'position:fixed;right:20px;bottom:90px;z-index:10048;width:420px;background:var(--panel-bg,#1f2430);color:var(--text,#e5e7eb);border:1px solid var(--border,#3a4250);border-radius:10px;box-shadow:0 12px 40px rgba(0,0,0,.5);font:12.5px system-ui,sans-serif;overflow:hidden';
    J.innerHTML = '<div data-cab style="display:flex;gap:6px;align-items:center;padding:6px 8px;cursor:move;border-bottom:1px solid rgba(127,127,127,.3)"><b>👁 O que ' + esc(o.nome || 'o robô') + ' vê</b><span style="flex:1"></span><select data-vfov title="campo de visão" style="width:auto;margin:0"><option value="60">60°</option><option value="80" selected>80°</option><option value="110">110°</option></select><button data-vx style="padding:2px 8px;border-radius:6px;border:1px solid rgba(148,163,184,.4);background:rgba(148,163,184,.12);color:inherit;cursor:pointer">✕</button></div>'
      + '<canvas data-vcv width="400" height="250" style="display:block;width:100%;background:#000"></canvas><div data-vst style="padding:4px 8px;font-size:11.5px;opacity:.85"></div>';
    document.body.appendChild(J);
    ['pointerdown', 'mousedown', 'wheel', 'keydown', 'keyup'].forEach((ev) => J.addEventListener(ev, (e) => e.stopPropagation()));
    J.querySelector('[data-vx]').onclick = () => fecharVisao();
    const cab = J.querySelector('[data-cab]'); let arr = null; cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button,select')) return; const rc = J.getBoundingClientRect(); arr = { dx: e.clientX - rc.left, dy: e.clientY - rc.top }; J.style.right = 'auto'; J.style.bottom = 'auto'; cab.setPointerCapture(e.pointerId); });
    cab.addEventListener('pointermove', (e) => { if (!arr) return; J.style.left = Math.max(0, e.clientX - arr.dx) + 'px'; J.style.top = Math.max(0, e.clientY - arr.dy) + 'px'; }); cab.addEventListener('pointerup', () => { arr = null; });
    clearInterval(VIS.t); VIS.t = setInterval(quadroVisao, 125); quadroVisao();
  }
  function fecharVisao() { clearInterval(VIS.t); VIS.t = null; if (VIS.J) VIS.J.remove(); VIS.J = null; try { if (VIS.rt) VIS.rt.dispose(); } catch (e) { /* ignora */ } VIS.rt = null; }
  function gruposDoRobo(E, o) {
    const r = RP().S.rt.get(o.id), pv = r && r.pv && r.pv.get(o.id); if (pv && pv.parent) return [pv];
    const out = new Set(); if (E._group) E._group.traverse((x) => { if (x.userData && x.userData.pick && x.userData.pick.ref === o) { let a = x; while (a.parent && a.parent !== E._group) a = a.parent; out.add(a); } }); return [...out];
  }
  function quadroVisao() {
    if (!VIS.J || !VIS.J.isConnected) { fecharVisao(); return; }
    const o = objPorId(VIS.id), cv = VIS.J.querySelector('[data-vcv]'), st = VIS.J.querySelector('[data-vst]'), g = cv.getContext('2d'), V = V3(), E = V && V._engine;
    if (!o) { st.textContent = 'Robô não encontrado.'; return; }
    if (!E || !E.renderer || !E.scene || !V._container || !V._container.isConnected) { g.fillStyle = '#0b1220'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#e2e8f0'; g.font = '14px system-ui'; g.textAlign = 'center'; g.fillText('A câmera do robô precisa do 🧊 Ver em 3D aberto.', cv.width / 2, cv.height / 2 - 6); g.font = '12px system-ui'; g.fillText('Abra o Ver em 3D: esta janela começa a mostrar sozinha.', cv.width / 2, cv.height / 2 + 14); g.textAlign = 'left'; st.textContent = 'Aguardando o Ver em 3D…'; return; }
    const T = E.THREE || window.THREE, R = E.renderer, w = 400, h = 250;
    if (!VIS.rt) { VIS.rt = new T.WebGLRenderTarget(w, h, { depthBuffer: true }); VIS.buf = new Uint8Array(w * h * 4); VIS.img = g.createImageData(w, h); VIS.lut = new Uint8ClampedArray(256); for (let i = 0; i < 256; i++) { const c = i / 255; VIS.lut[i] = Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055)); } }
    if (!VIS.cam) VIS.cam = new T.PerspectiveCamera(80, w / h, 0.12, 400);
    const fov = +VIS.J.querySelector('[data-vfov]').value || 80; if (VIS.cam.fov !== fov) { VIS.cam.fov = fov; VIS.cam.updateProjectionMatrix(); }
    const grupos = gruposDoRobo(E, o);
    if (!VIS.caixa || performance.now() - VIS.caixa.t > 3000) { const b = new T.Box3(); grupos.forEach((x) => b.expandByObject(x)); VIS.caixa = { t: performance.now(), y0: isFinite(b.min.y) ? b.min.y : num(o.elevacao, 0), alt: isFinite(b.max.y) ? b.max.y - b.min.y : num(o.altura, 1.2), raio: isFinite(b.max.x) ? Math.max(b.max.x - b.min.x, b.max.z - b.min.z) / 2 : 0.3 }; }
    const a = o.angulo || 0, fx = -Math.sin(a), fz = Math.cos(a), olhoY = VIS.caixa.y0 + Math.max(0.25, VIS.caixa.alt * 0.86), x = o.x + fx * (VIS.caixa.raio * 0.6), z = o.y + fz * (VIS.caixa.raio * 0.6);
    VIS.cam.position.set(x, olhoY, z); VIS.cam.lookAt(x + fx, olhoY - 0.08, z + fz); VIS.cam.updateMatrixWorld();
    const vis = grupos.map((gg) => gg.visible); grupos.forEach((gg) => { gg.visible = false; });
    const ant = R.getRenderTarget(), ac = R.autoClear;
    try { R.setRenderTarget(VIS.rt); R.autoClear = true; R.clear(); R.render(E.scene, VIS.cam); R.readRenderTargetPixels(VIS.rt, 0, 0, w, h, VIS.buf); }
    catch (e) { st.textContent = '⚠️ ' + (e.message || e); } finally { R.setRenderTarget(ant); R.autoClear = ac; grupos.forEach((gg, i) => { gg.visible = vis[i]; }); }
    const d = VIS.img.data, B = VIS.buf, L = VIS.lut; for (let yy = 0; yy < h; yy++) { const si = (h - 1 - yy) * w * 4, di = yy * w * 4; for (let k = 0; k < w * 4; k += 4) { d[di + k] = L[B[si + k]]; d[di + k + 1] = L[B[si + k + 1]]; d[di + k + 2] = L[B[si + k + 2]]; d[di + k + 3] = 255; } }
    g.putImageData(VIS.img, 0, 0); g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(w / 2 - 8, h / 2); g.lineTo(w / 2 + 8, h / 2); g.moveTo(w / 2, h / 2 - 8); g.lineTo(w / 2, h / 2 + 8); g.stroke();
    const r = RP().S.rt.get(o.id); st.textContent = '📍 (' + o.x.toFixed(1) + ', ' + o.y.toFixed(1) + ') · olhos a ' + (olhoY - VIS.caixa.y0).toFixed(2) + ' m · ' + (r ? r.status : 'Parado');
  }

  /* ═════════════ registro ═════════════ */
  (function registrar(n) {
    const P = RP(); if (!P || !P.ext || !window.Robos361) { if (n < 200) setTimeout(() => registrar(n + 1), 300); return; } if (P.ext.planejar.trajeto365) return;
    P.ext.planejar.trajeto365 = planejarTrajeto; P.TAREFAS.trajeto365 = '🧵 Percorrer um trajeto nomeado';
    P.ext.app.push((el, D, o) => { Promise.resolve().then(() => { try { reestruturar(el, D, o); } catch (e) { console.warn('[RobosUX365]', e); } }); });
  })();
  window.RobosUX365 = { trajetosDe, gravarTrajetos, planejarTrajeto, percorrer, irAte, EXEMPLOS, carregarExemplo, abrirPlanta, abrirVisao, fecharVisao, quadroVisao, UX, PL, VIS };
})();
