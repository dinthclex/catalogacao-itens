/* js/objetos/robos-grafo-363i.js — [363ª, lote I] PROGRAMA DOS ROBÔS COMO GRAFO DESENHADO (window.RobosGrafo363)
 *
 * Pedido (verbatim): "Sobre os robôs, sobre os programas dos robôs, torne mais simples. Montar um grafo com pontos e traços, alguns pontos
 * seram só para deslocamento até eles e outros serão ações. No mesmo ponto deve ser possível ligar uma ou mais ações ali naquele lugar. Isso,
 * além da sistemática de botões já implementada. Torne mais robusto essa sistemática, a posição do robô deve aparecer no desenho
 * representativo do grafo. Deve ser possível dar zoom in e zoom out. A movimentação do robô não está fluida, acaba por ficar saltando. Deve ser
 * possível construir toda a sistemática no desenho interativo fazendo ligações entre os pontos e colocando ações pré-definidas de um ponto até
 * outro, pontos de decisão etc."
 *
 * O QUE FAZ — janela "🧭 Programa em grafo" (botão no app 🤖 Robôs, no PC, no celular e no E perto do robô):
 *  • Desenho da planta do andar (cômodos, paredes e objetos) com o GRAFO do programa por cima:
 *      ○ ponto de PASSAGEM (só vai até ele), ● ponto de AÇÃO (uma ou mais ações ali: esperar, animação, falar, ligar/desligar/abrir/fechar
 *      um objeto perto, fazer uma tarefa num raio — limpar, arrumar, cadeiras, PCs —, girar, anotar no registro), ◆ ponto de DECISÃO
 *      (bateria, hora, estado de um objeto, alguém/algo por perto, número de voltas, sorteio) com saídas SIM e NÃO.
 *    Ligações com setas; cada uma pode levar uma AÇÃO NO CAMINHO (limpando, vigiando, devagar, falando ao sair).
 *  • Ferramentas: selecionar/arrastar, ➕ passagem, ⚡ ação, ◆ decisão, 🔗 ligar, 🗑 apagar; roda do mouse/pinça = zoom no cursor, botões
 *    − + ⤢; arrastar o fundo = mover a vista; Delete apaga o selecionado. ▶ Começar aqui define o ponto inicial.
 *  • A POSIÇÃO DO ROBÔ aparece ao vivo (com a direção, o rastro e a rota que ele vai seguir), o ponto atual pisca e "📍 Seguir" mantém o robô
 *    no centro. ▶ Rodar / ⏹ Parar / 🔁 Repetir sempre. Grava no programa do robô (exporta/importa junto com o JSON do app).
 *  • Execução: o robô anda de ponto em ponto pelo caminho (A* ou o grafo de rotas do andar), faz as ações do ponto, escolhe a próxima
 *    ligação (decisão → SIM/NÃO; várias saídas comuns → uma por vez, em rodízio) e termina num ponto sem saída.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)), num = (v, d) => (Number.isFinite(+v) ? +v : d);
  const RP = () => window.RobosProgramas, R361 = () => window.Robos361, V3 = () => window.View3D, MV = () => window.MapView;
  const mapa = () => (V3() && V3()._engine && V3()._map) || (MV() && MV()._map) || null;
  const andarDe = (o) => (window.Mapping && Mapping.andarEfetivo ? Mapping.andarEfetivo(o) : (o && o.piso) || 0);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, ms) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: ms || 2600 }); } catch (e) { /* ignora */ } };
  const novoId = (p) => (p || 'n') + Math.random().toString(36).slice(2, 8);

  const TIPO_NO = { passo: '○ Passagem', acao: '● Ação', decisao: '◆ Decisão' };
  const ACOES = { esperar: '⏳ Esperar', anim: '🤖 Animação', falar: '💬 Falar', interagir: '🔧 Ligar/abrir um objeto', tarefa: '🧹 Tarefa num raio', girar: '↻ Girar', anotar: '📝 Anotar no registro' };
  const CAMINHO = { '': 'só andar', limpar: '🧹 limpando o caminho', vigiar: '👁 vigiando (devagar)', devagar: '🐢 devagar', falar: '💬 falar ao sair' };
  const CONDS = { bateria: '🔋 Bateria abaixo de (%)', hora: '🕐 Hora entre', objeto: '🔧 Objeto está ligado/aberto', perto: '👥 Há algo por perto (raio)', voltas: '🔁 Voltas feitas menor que', aleatorio: '🎲 Sorteio (% de sim)' };
  const VEL_CAMINHO = { limpar: 0.45, vigiar: 0.55, devagar: 0.4 };

  /* ═════════════ dados ═════════════ */
  function grafoDe(o) { const p = RP().programaDe(o); const G = p.grafo363 || { nos: [], arestas: [], inicio: null, repetir: false }; G.nos = G.nos || []; G.arestas = G.arestas || []; return G; }
  let tGrava = null;
  function gravar(o, G) { clearTimeout(tGrava); tGrava = setTimeout(() => { try { RP().gravarPrograma(o, { grafo363: JSON.parse(JSON.stringify(G)) }); } catch (e) { console.warn('[RobosGrafo363] gravar', e); } }, 250); }
  function exemplo(o) {
    const x = o.x, z = o.y, an = andarDe(o), a = novoId(), b = novoId(), c = novoId(), d = novoId(), e = novoId();
    return { inicio: a, repetir: true, nos: [
      { id: a, x, z, andar: an, tipo: 'passo', nome: 'Início' },
      { id: b, x: x + 2.5, z, andar: an, tipo: 'acao', nome: 'Posto 1', acoes: [{ tipo: 'falar', texto: 'Cheguei ao posto 1.' }, { tipo: 'esperar', s: 2 }, { tipo: 'girar', graus: 360 }] },
      { id: c, x: x + 2.5, z: z + 2.5, andar: an, tipo: 'decisao', nome: 'Bateria baixa?', cond: { tipo: 'bateria', v: 30 } },
      { id: d, x: x, z: z + 2.5, andar: an, tipo: 'acao', nome: 'Posto 2', acoes: [{ tipo: 'anim', nome: 'acenar', s: 2 }, { tipo: 'anotar', texto: 'Ronda feita' }] },
      { id: e, x: x + 4.5, z: z + 2.5, andar: an, tipo: 'acao', nome: 'Recarga', acoes: [{ tipo: 'falar', texto: 'Indo recarregar.' }, { tipo: 'esperar', s: 3 }] } ],
      arestas: [{ id: novoId('a'), de: a, para: b, noCaminho: '' }, { id: novoId('a'), de: b, para: c, noCaminho: 'limpar' }, { id: novoId('a'), de: c, para: d, ramo: 'nao', noCaminho: 'vigiar' }, { id: novoId('a'), de: c, para: e, ramo: 'sim' }, { id: novoId('a'), de: d, para: a, noCaminho: 'devagar' }] };
  }

  /* ═════════════ execução ═════════════ */
  function regObj(q, patch) { Object.assign(q, patch); try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(q.id, patch); } catch (e) { /* ignora */ } try { const E = V3() && V3()._engine; if (E && E.rebuildObjectIncremental) E.rebuildObjectIncremental(q); } catch (e) { /* ignora */ } }
  function avaliar(m, r, no) {
    const c = no.cond || { tipo: 'bateria', v: 30 }, o = r.o, st = r.g363;
    if (c.tipo === 'bateria') return (r.bateria != null ? r.bateria : 100) < num(c.v, 30);
    if (c.tipo === 'hora') { const h = window.TimeManager && TimeManager.hora ? TimeManager.hora() : new Date().getHours() + new Date().getMinutes() / 60, a = num(c.de, 8), b = num(c.ate, 18); return a <= b ? h >= a && h < b : h >= a || h < b; }
    if (c.tipo === 'objeto') { const q = (m.objects || []).find((x) => x.id === c.alvo); if (!q) return false; return !!(q.ligado || q.ligado361 || q.ligada363 || (q.abertos && Object.values(q.abertos).some(Boolean))); }
    if (c.tipo === 'perto') { let re; try { re = new RegExp(c.re || 'mascote|pessoa|humano|robo', 'i'); } catch (e) { re = /mascote|pessoa/i; } const R = num(c.raio, 3); return (m.objects || []).some((q) => q !== o && andarDe(q) === andarDe(o) && re.test((q.tipo || '') + ' ' + (q.nome || '')) && Math.hypot(q.x - o.x, q.y - o.y) <= R); }
    if (c.tipo === 'voltas') return st.voltas < num(c.v, 3);
    if (c.tipo === 'aleatorio') return Math.random() * 100 < num(c.p, 50);
    return false;
  }
  function acoesDoNo(m, r, G, no, vinda) {
    const A = [], H = RP(), nome = no.nome || TIPO_NO[no.tipo] || 'ponto';
    if (vinda && vinda.noCaminho === 'falar' && vinda.texto) A.push({ fazer: () => falar(r, vinda.texto) });
    let ir = []; try { ir = R361() ? R361().irAte(m, r, { x: no.x, y: no.z, andar: no.andar }, 0.1, 'indo a ' + nome) : [{ ir: { x: no.x, z: no.z }, perto: 0.1, rot: 'indo a ' + nome }]; } catch (e) { ir = [{ ir: { x: no.x, z: no.z }, perto: 0.1, rot: 'indo a ' + nome }]; }
    if (vinda && VEL_CAMINHO[vinda.noCaminho]) ir.forEach((a) => { if (a.ir) { a.vel = VEL_CAMINHO[vinda.noCaminho]; a.rot = CAMINHO[vinda.noCaminho] + ' → ' + nome; if (vinda.noCaminho === 'limpar') a.anim = 'passar-pano'; } });
    A.push(...ir);
    A.push({ fazer: () => { r.g363.atual = no.id; r.g363.visitas[no.id] = (r.g363.visitas[no.id] || 0) + 1; if (no.tipo !== 'passo') H.registrar(r, '📍 ' + nome); } });
    if (no.tipo === 'acao') (no.acoes || []).forEach((ac) => A.push(...acao(m, r, no, ac)));
    A.push({ fazer: () => proximo(m, r, G, no), rot: 'decidindo' });
    return A;
  }
  function falar(r, txt) { toast('🤖 ' + (r.o.nome || 'Robô') + ': ' + txt, 3200); RP().registrar(r, '💬 "' + txt + '"'); r.g363.fala = { txt, ate: performance.now() + 3500 }; }
  function acao(m, r, no, ac) {
    const H = RP();
    if (ac.tipo === 'esperar') return [{ esperar: num(ac.s, 2), rot: '⏳ esperando ' + num(ac.s, 2) + ' s' }];
    if (ac.tipo === 'anim') return [{ anim: ac.nome || 'acenar', dur: num(ac.s, 3), rot: '🤖 ' + ((R361() && R361().ANIMS[ac.nome]) || ac.nome), cada: () => {} }];
    if (ac.tipo === 'falar') return [{ fazer: () => falar(r, ac.texto || 'Olá!') }, { esperar: 1.2, rot: '💬 falando' }];
    if (ac.tipo === 'anotar') return [{ fazer: () => H.registrar(r, '📝 ' + (ac.texto || 'anotação') + ' (' + (no.nome || 'ponto') + ')') }];
    if (ac.tipo === 'girar') { const rad = num(ac.graus, 90) * Math.PI / 180; return [{ dur: Math.max(0.6, Math.abs(rad) / 2.2), rot: '↻ girando', cada: (u, a, dt, rr) => { if (a.ini == null) a.ini = rr.o.angulo || 0; rr.o.angulo = a.ini + rad * u; rr.dirty = true; } }]; }
    if (ac.tipo === 'interagir') return [{ fazer: () => { const q = (m.objects || []).find((x) => x.id === ac.alvo); if (!q) { H.registrar(r, '⚠️ objeto da ação não existe mais'); return; } const k = ac.acao || 'ligar'; if (k === 'ligar' || k === 'desligar') regObj(q, { ligado: k === 'ligar', ligado361: k === 'ligar' }); else { const ab = {}; Object.keys(q.abertos || { 'porta:0': 0 }).forEach((kk) => { ab[kk] = k === 'abrir'; }); regObj(q, { abertos: ab }); } H.registrar(r, '🔧 ' + k + ' ' + (q.nome || q.tipo)); } }];
    if (ac.tipo === 'tarefa') return [{ rot: '🧹 planejando', fazer: () => { let A2 = []; try { A2 = H.planejar(m, r, { tipo: ac.t || 'limpar', escopo: { tipo: 'raio', raio: num(ac.raio, 3) }, repetir: 'uma' }) || []; } catch (e) { console.warn('[RobosGrafo363] tarefa', e); } r.acoes.splice(1, 0, ...A2); r.total = (r.total || 0) + A2.length; } }];
    return [];
  }
  function proximo(m, r, G, no) {
    const H = RP(), sai = G.arestas.filter((a) => a.de === no.id && G.nos.some((n) => n.id === a.para)); let ar = null;
    if (no.tipo === 'decisao') { const sim = avaliar(m, r, no); ar = sai.find((a) => a.ramo === (sim ? 'sim' : 'nao')) || null; H.registrar(r, '◆ ' + (no.nome || 'decisão') + ': ' + (sim ? 'SIM' : 'NÃO')); }
    else if (sai.length) { const k = r.g363.rodizio[no.id] || 0; ar = sai[k % sai.length]; r.g363.rodizio[no.id] = k + 1; }
    let destino = ar && G.nos.find((n) => n.id === ar.para);
    if (!destino) { if (G.repetir && G.inicio && no.id !== G.inicio) { destino = G.nos.find((n) => n.id === G.inicio); r.g363.voltas++; H.registrar(r, '🔁 volta ' + r.g363.voltas + ' completa'); } }
    else if (destino.id === G.inicio) { r.g363.voltas++; }
    if (!destino) { H.registrar(r, '🏁 Programa em grafo terminado'); r.g363.atual = null; return; }
    if (r.g363.passos++ > 20000) { H.registrar(r, '⚠️ programa parado: passos demais'); return; }
    r.g363.aresta = ar ? ar.id : null;
    const A = acoesDoNo(m, r, G, destino, ar); r.acoes.splice(1, 0, ...A); r.total = (r.total || 0) + A.length;
  }
  function planejarGrafo(m, r, t) {
    const G = t.grafo || grafoDe(r.o); if (!G.nos.length) { RP().registrar(r, '⚠️ O programa em grafo está vazio.'); return []; }
    const ini = G.nos.find((n) => n.id === G.inicio) || G.nos[0];
    r.g363 = { atual: null, voltas: 0, visitas: {}, rodizio: {}, passos: 0, rastro: (r.g363 && r.g363.rastro) || [] };
    return acoesDoNo(m, r, G, ini, null);
  }
  function rodar(o) { const H = RP(); H.parar(o.id); H.executar(o.id, { tipo: 'grafo363', escopo: { tipo: 'sala' }, repetir: 'uma' }); toast('▶ Programa em grafo iniciado.'); }

  /* ═════════════ editor ═════════════ */
  let J = null; const ED = { id: null, ferr: 'sel', sel: null, liga: null, andar: 0, cx: 0, cz: 0, sc: 40, seguir: false, arr: null, hover: null };
  function abrir(id) {
    const m = mapa(), o = m && (m.objects || []).find((q) => q.id === id); if (!o) { toast('Robô não encontrado.'); return; }
    if (J) J.remove(); ED.id = id; ED.sel = null; ED.liga = null; ED.andar = andarDe(o);
    const G = grafoDe(o); enquadrar(o, G, 760, 470);
    J = document.createElement('div'); J.className = 'rg363';
    J.style.cssText = 'position:fixed;left:50%;top:60px;transform:translateX(-50%);z-index:10046;width:min(1100px,97vw);height:min(680px,88vh);background:var(--panel-bg,#1f2430);color:var(--text,#e5e7eb);border:1px solid var(--border,#3a4250);border-radius:10px;box-shadow:0 12px 40px rgba(0,0,0,.5);display:flex;flex-direction:column;font:12.5px system-ui,sans-serif';
    J.innerHTML = '<style>.rg363 .bar{display:flex;flex-wrap:wrap;gap:4px;align-items:center;padding:6px 8px;border-bottom:1px solid rgba(127,127,127,.3)}.rg363 .bar button,.rg363 .pr button{padding:3px 8px;border-radius:6px;border:1px solid rgba(148,163,184,.4);background:rgba(148,163,184,.12);color:inherit;cursor:pointer}.rg363 .bar select{width:auto;max-width:140px;background:rgba(0,0,0,.25);color:inherit;border:1px solid rgba(148,163,184,.4);border-radius:5px;padding:2px 4px}.rg363 .bar button.on{background:#2563eb;border-color:#2563eb;color:#fff}.rg363 .pr{width:300px;flex:none;overflow:auto;padding:8px;border-left:1px solid rgba(127,127,127,.3)}.rg363 .pr label{display:flex;flex-direction:column;gap:2px;margin:5px 0}.rg363 .pr input,.rg363 .pr select,.rg363 .pr textarea{background:rgba(0,0,0,.25);color:inherit;border:1px solid rgba(148,163,184,.4);border-radius:5px;padding:3px 5px}.rg363 .ac{border:1px solid rgba(148,163,184,.3);border-radius:6px;padding:4px 6px;margin:4px 0}.rg363 canvas{flex:1;min-width:0;cursor:crosshair;touch-action:none}.rg363 .st{padding:4px 8px;font-size:11.5px;opacity:.85;border-top:1px solid rgba(127,127,127,.3)}</style>'
      + '<div class="bar" data-cab style="cursor:move"><b>🧭 Programa em grafo — ' + esc(o.nome || o.tipo) + '</b><span style="flex:1"></span><button data-x="run">▶ Rodar</button><button data-x="stop">⏹ Parar</button><label style="display:flex;gap:3px;align-items:center"><input type="checkbox" data-rep' + (G.repetir ? ' checked' : '') + '>🔁 Repetir sempre</label><button data-x="fechar">✕</button></div>'
      + '<div class="bar"><span>Ferramenta:</span>' + [['sel', '✋ Selecionar/mover'], ['passo', '○ Passagem'], ['acao', '● Ação'], ['decisao', '◆ Decisão'], ['liga', '🔗 Ligar'], ['apaga', '🗑 Apagar']].map(([k, t]) => '<button data-f="' + k + '">' + t + '</button>').join('')
      + '<span style="width:10px"></span><button data-x="zm">−</button><button data-x="zp">+</button><button data-x="fit">⤢ Enquadrar</button><label style="display:flex;gap:3px;align-items:center"><input type="checkbox" data-seg>📍 Seguir o robô</label> Andar <select data-and></select><span style="flex:1"></span><button data-x="ex">✨ Exemplo</button><button data-x="limpa">🗑 Apagar tudo</button></div>'
      + '<div style="flex:1;display:flex;min-height:0"><canvas data-cv></canvas><div class="pr" data-pr></div></div><div class="st" data-st></div>';
    document.body.appendChild(J);
    ['pointerdown', 'mousedown', 'wheel', 'keydown', 'keyup', 'keypress'].forEach((ev) => J.addEventListener(ev, (e) => e.stopPropagation()));
    const q = (s) => J.querySelector(s), cv = q('[data-cv]');
    const ands = [...new Set([0, ...(m.objects || []).map(andarDe), ...G.nos.map((n) => n.andar)])].sort((a, b) => a - b); q('[data-and]').innerHTML = ands.map((a) => '<option value="' + a + '"' + (a === ED.andar ? ' selected' : '') + '>' + (a ? a + 'º andar' : 'térreo') + '</option>').join('');
    q('[data-and]').onchange = (e) => { ED.andar = +e.target.value; };
    q('[data-seg]').onchange = (e) => { ED.seguir = e.target.checked; };
    q('[data-rep]').onchange = (e) => { const G2 = grafoDe(obj()); G2.repetir = e.target.checked; gravar(obj(), G2); };
    const marcaF = () => J.querySelectorAll('[data-f]').forEach((b) => b.classList.toggle('on', b.dataset.f === ED.ferr)); marcaF();
    J.addEventListener('click', (e) => { const f = e.target.closest('[data-f]'); if (f) { ED.ferr = f.dataset.f; ED.liga = null; marcaF(); return; } const b = e.target.closest('[data-x]'); if (!b) return; const x = b.dataset.x, o2 = obj(); if (!o2) return; const G2 = grafoDe(o2);
      if (x === 'fechar') { J.remove(); J = null; }
      else if (x === 'run') { if (!G2.nos.length) { toast('Desenhe os pontos primeiro (ou ✨ Exemplo).'); return; } gravarJa(o2, G2); rodar(o2); }
      else if (x === 'stop') RP().parar(o2.id);
      else if (x === 'zp' || x === 'zm') ED.sc = cl(ED.sc * (x === 'zp' ? 1.25 : 0.8), 4, 400);
      else if (x === 'fit') enquadrar(o2, G2, cv.width, cv.height);
      else if (x === 'ex') { if (G2.nos.length && !confirm('Trocar o programa desenhado pelo exemplo?')) return; const Gx = exemplo(o2); gravarJa(o2, Gx); ED.sel = null; enquadrar(o2, Gx, cv.width, cv.height); props(); }
      else if (x === 'limpa') { if (!confirm('Apagar todos os pontos e ligações?')) return; gravarJa(o2, { nos: [], arestas: [], inicio: null, repetir: G2.repetir }); ED.sel = null; props(); }
    });
    /* arrastar a janela pelo cabeçalho */
    const cab = q('[data-cab]'); let arrJ = null; cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button,input,label')) return; const rc = J.getBoundingClientRect(); arrJ = { dx: e.clientX - rc.left, dy: e.clientY - rc.top }; J.style.transform = 'none'; cab.setPointerCapture(e.pointerId); });
    cab.addEventListener('pointermove', (e) => { if (!arrJ) return; J.style.left = Math.max(0, e.clientX - arrJ.dx) + 'px'; J.style.top = Math.max(0, e.clientY - arrJ.dy) + 'px'; }); cab.addEventListener('pointerup', () => { arrJ = null; });
    ligarCanvas(cv); props();
    J.addEventListener('keydown', (e) => { if ((e.key === 'Delete' || e.key === 'Backspace') && ED.sel && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) { apagarSel(); e.preventDefault(); } });
    J.tabIndex = -1;
    const loop = () => { if (!J || !J.isConnected) return; desenhar(cv); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
    return J;
  }
  const obj = () => { const m = mapa(); return m && (m.objects || []).find((q) => q.id === ED.id); };
  function gravarJa(o, G) { const p = RP().programaDe(o); p.grafo363 = G; RP().gravarPrograma(o, { grafo363: JSON.parse(JSON.stringify(G)) }); }
  function enquadrar(o, G, W, H) {
    const ns = G.nos.filter((n) => n.andar === ED.andar), pts = ns.map((n) => [n.x, n.z]); pts.push([o.x, o.y]);
    if (pts.length < 2) { pts.push([o.x - 4, o.y - 3], [o.x + 4, o.y + 3]); }
    const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[1]), x0 = Math.min(...xs) - 1.5, x1 = Math.max(...xs) + 1.5, z0 = Math.min(...zs) - 1.5, z1 = Math.max(...zs) + 1.5;
    ED.cx = (x0 + x1) / 2; ED.cz = (z0 + z1) / 2; ED.sc = cl(Math.min((W || 760) / (x1 - x0), (H || 470) / (z1 - z0)), 4, 200);
  }
  const W2S = (cv, x, z) => [(x - ED.cx) * ED.sc + cv.width / 2, (z - ED.cz) * ED.sc + cv.height / 2];
  const S2W = (cv, sx, sy) => [(sx - cv.width / 2) / ED.sc + ED.cx, (sy - cv.height / 2) / ED.sc + ED.cz];
  function pick(cv, sx, sy) {
    const o = obj(); if (!o) return null; const G = grafoDe(o);
    const n = G.nos.filter((k) => k.andar === ED.andar).find((k) => { const p = W2S(cv, k.x, k.z); return Math.hypot(p[0] - sx, p[1] - sy) < 11; }); if (n) return { tipo: 'no', id: n.id };
    const id = new Map(G.nos.map((k) => [k.id, k]));
    for (const a of G.arestas) { const A = id.get(a.de), B = id.get(a.para); if (!A || !B || A.andar !== ED.andar) continue; const p = W2S(cv, A.x, A.z), q = W2S(cv, B.x, B.z), vx = q[0] - p[0], vy = q[1] - p[1], L2 = vx * vx + vy * vy || 1, t = cl(((sx - p[0]) * vx + (sy - p[1]) * vy) / L2, 0, 1); if (Math.hypot(p[0] + vx * t - sx, p[1] + vy * t - sy) < 6) return { tipo: 'ar', id: a.id }; }
    return null;
  }
  function apagarSel() { const o = obj(); if (!o || !ED.sel) return; const G = grafoDe(o); if (ED.sel.tipo === 'no') { G.nos = G.nos.filter((n) => n.id !== ED.sel.id); G.arestas = G.arestas.filter((a) => a.de !== ED.sel.id && a.para !== ED.sel.id); if (G.inicio === ED.sel.id) G.inicio = G.nos[0] ? G.nos[0].id : null; } else G.arestas = G.arestas.filter((a) => a.id !== ED.sel.id); ED.sel = null; gravarJa(o, G); props(); }
  function ligarCanvas(cv) {
    const ajusta = () => { const rc = cv.getBoundingClientRect(); const w = Math.max(100, Math.round(rc.width)), h = Math.max(100, Math.round(rc.height)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } };
    ajusta(); new ResizeObserver(ajusta).observe(cv);
    const pos = (e) => { const rc = cv.getBoundingClientRect(); return [(e.clientX - rc.left) * cv.width / rc.width, (e.clientY - rc.top) * cv.height / rc.height]; };
    const toques = new Map(); let pinca = null;
    cv.addEventListener('wheel', (e) => { e.preventDefault(); const [sx, sy] = pos(e), [wx, wz] = S2W(cv, sx, sy); ED.sc = cl(ED.sc * Math.exp(-e.deltaY * 0.0015), 4, 400); const [wx2, wz2] = S2W(cv, sx, sy); ED.cx += wx - wx2; ED.cz += wz - wz2; }, { passive: false });
    cv.addEventListener('pointerdown', (e) => {
      cv.setPointerCapture(e.pointerId); toques.set(e.pointerId, pos(e));
      if (toques.size === 2) { const [a, b] = [...toques.values()]; pinca = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), sc: ED.sc }; ED.arr = null; return; }
      const [sx, sy] = pos(e), [wx, wz] = S2W(cv, sx, sy), o = obj(); if (!o) return; const G = grafoDe(o), h = pick(cv, sx, sy);
      if (e.button === 1 || e.button === 2) { ED.arr = { pan: true, sx, sy, cx: ED.cx, cz: ED.cz }; return; }
      if (ED.ferr === 'apaga') { if (h) { ED.sel = h; apagarSel(); } return; }
      if (ED.ferr === 'liga') { if (h && h.tipo === 'no') { if (!ED.liga) ED.liga = h.id; else if (ED.liga !== h.id) { const de = G.nos.find((n) => n.id === ED.liga), ramos = de && de.tipo === 'decisao' ? ['sim', 'nao'].filter((r) => !G.arestas.some((a) => a.de === de.id && a.ramo === r)) : []; const a = { id: novoId('a'), de: ED.liga, para: h.id, noCaminho: '', ramo: ramos[0] || '' }; G.arestas.push(a); ED.sel = { tipo: 'ar', id: a.id }; ED.liga = de && de.tipo === 'decisao' && ramos.length > 1 ? ED.liga : null; gravarJa(o, G); props(); } } else ED.liga = null; return; }
      if (ED.ferr === 'passo' || ED.ferr === 'acao' || ED.ferr === 'decisao') {
        if (h) { ED.sel = h; props(); ED.arr = h.tipo === 'no' ? { no: h.id } : null; return; }
        const n = { id: novoId(), x: Math.round(wx * 10) / 10, z: Math.round(wz * 10) / 10, andar: ED.andar, tipo: ED.ferr, nome: (ED.ferr === 'passo' ? 'P' : ED.ferr === 'acao' ? 'Ação ' : 'Decisão ') + (G.nos.length + 1), acoes: ED.ferr === 'acao' ? [{ tipo: 'esperar', s: 2 }] : undefined, cond: ED.ferr === 'decisao' ? { tipo: 'bateria', v: 30 } : undefined };
        /* ligação automática a partir do selecionado: desenhar a sequência clicando um ponto depois do outro */
        const ant = ED.sel && ED.sel.tipo === 'no' && G.nos.find((k) => k.id === ED.sel.id); G.nos.push(n); if (!G.inicio) G.inicio = n.id;
        if (ant && ant.andar === n.andar) { const ramos = ant.tipo === 'decisao' ? ['sim', 'nao'].filter((r) => !G.arestas.some((a) => a.de === ant.id && a.ramo === r)) : ['']; if (ramos.length) G.arestas.push({ id: novoId('a'), de: ant.id, para: n.id, noCaminho: '', ramo: ramos[0] }); }
        ED.sel = { tipo: 'no', id: n.id }; gravarJa(o, G); props(); return;
      }
      ED.sel = h; props(); ED.arr = h && h.tipo === 'no' ? { no: h.id } : { pan: true, sx, sy, cx: ED.cx, cz: ED.cz };
    });
    cv.addEventListener('pointermove', (e) => {
      if (toques.has(e.pointerId)) toques.set(e.pointerId, pos(e));
      if (pinca && toques.size === 2) { const [a, b] = [...toques.values()]; ED.sc = cl(pinca.sc * Math.hypot(a[0] - b[0], a[1] - b[1]) / (pinca.d || 1), 4, 400); return; }
      const [sx, sy] = pos(e); ED.hover = S2W(cv, sx, sy); if (!ED.arr) return;
      if (ED.arr.pan) { ED.cx = ED.arr.cx - (sx - ED.arr.sx) / ED.sc; ED.cz = ED.arr.cz - (sy - ED.arr.sy) / ED.sc; ED.seguir = false; const sg = J && J.querySelector('[data-seg]'); if (sg) sg.checked = false; return; }
      if (ED.arr.no) { const o = obj(), G = grafoDe(o), n = G.nos.find((k) => k.id === ED.arr.no); if (n) { const [wx, wz] = S2W(cv, sx, sy); n.x = Math.round(wx * 20) / 20; n.z = Math.round(wz * 20) / 20; ED.arr.mudou = true; } }
    });
    const fim = (e) => { toques.delete(e.pointerId); if (toques.size < 2) pinca = null; if (ED.arr && ED.arr.mudou) { const o = obj(); gravarJa(o, grafoDe(o)); props(); } ED.arr = null; };
    cv.addEventListener('pointerup', fim); cv.addEventListener('pointercancel', fim); cv.addEventListener('contextmenu', (e) => e.preventDefault());
  }
  function desenhar(cv) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, m = mapa(), o = obj(); if (!m || !o) return; const G = grafoDe(o), r = RP().S.rt.get(o.id), st = r && r.g363;
    if (ED.seguir && andarDe(o) === ED.andar) { ED.cx += (o.x - ED.cx) * 0.15; ED.cz += (o.y - ED.cz) * 0.15; }
    g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
    /* grade de 1 m (ou 5 m de longe) */
    const passo = ED.sc > 14 ? 1 : 5, [ax, az] = S2W(cv, 0, 0), [bx, bz] = S2W(cv, W, H); g.strokeStyle = 'rgba(148,163,184,.08)'; g.lineWidth = 1; g.beginPath();
    for (let x = Math.floor(ax / passo) * passo; x <= bx; x += passo) { const p = W2S(cv, x, 0)[0]; g.moveTo(p, 0); g.lineTo(p, H); } for (let z = Math.floor(az / passo) * passo; z <= bz; z += passo) { const p = W2S(cv, 0, z)[1]; g.moveTo(0, p); g.lineTo(W, p); } g.stroke();
    /* cômodos, paredes, objetos do andar */
    let cs = []; try { cs = (window.HVACSystem && HVACSystem.comodos ? HVACSystem.comodos(m) : []) || []; } catch (e) { cs = []; }
    cs.filter((c) => (c.piso || 0) === ED.andar && c.pontos && c.pontos.length > 2).forEach((c) => { g.fillStyle = 'rgba(56,189,248,.05)'; g.beginPath(); c.pontos.forEach((p, i) => { const px = p.x != null ? p.x : p[0], pz = p.y != null ? p.y : p[1], s = W2S(cv, px, pz); if (i) g.lineTo(s[0], s[1]); else g.moveTo(s[0], s[1]); }); g.closePath(); g.fill(); const cx = c.pontos.reduce((a, p) => a + (p.x != null ? p.x : p[0]), 0) / c.pontos.length, cz = c.pontos.reduce((a, p) => a + (p.y != null ? p.y : p[1]), 0) / c.pontos.length, s = W2S(cv, cx, cz); g.fillStyle = 'rgba(148,163,184,.45)'; g.font = '11px system-ui'; g.textAlign = 'center'; g.fillText(window.RoboAnotador363 && RoboAnotador363.nomeSala ? RoboAnotador363.nomeSala(m, c) : (c.rotulo || c.nome || ''), s[0], s[1]); g.textAlign = 'left'; });
    g.strokeStyle = '#64748b'; g.lineWidth = Math.max(2, 0.15 * ED.sc); g.lineCap = 'round'; (m.walls || []).filter((w) => (w.piso || 0) === ED.andar).forEach((w) => { const a = W2S(cv, w.x1, w.y1), b = W2S(cv, w.x2, w.y2); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); });
    (m.objects || []).filter((q) => q !== o && andarDe(q) === ED.andar).forEach((q) => { const L = num(q.largura, 0.5), P = num(q.profundidade, 0.5), s = W2S(cv, q.x, q.y); g.save(); g.translate(s[0], s[1]); g.rotate(q.angulo || 0); g.fillStyle = RP().TIPOS.has(q.tipo) ? 'rgba(34,197,94,.35)' : 'rgba(71,85,105,.55)'; g.fillRect(-L * ED.sc / 2, -P * ED.sc / 2, L * ED.sc, P * ED.sc); g.restore(); if (ED.sc > 35 && L * P > 0.25) { g.fillStyle = 'rgba(203,213,225,.55)'; g.font = '10px system-ui'; g.textAlign = 'center'; g.fillText((q.nome || q.tipo).slice(0, 18), s[0], s[1] + 3); g.textAlign = 'left'; } });
    /* ligações */
    const id = new Map(G.nos.map((n) => [n.id, n]));
    G.arestas.forEach((a) => { const A = id.get(a.de), B = id.get(a.para); if (!A || !B || A.andar !== ED.andar) return; const p = W2S(cv, A.x, A.z), q = W2S(cv, B.x, B.z), sel = ED.sel && ED.sel.id === a.id, ativo = st && st.aresta === a.id && r.tarefa;
      g.strokeStyle = sel ? '#fde047' : ativo ? '#22d3ee' : a.ramo === 'sim' ? '#4ade80' : a.ramo === 'nao' ? '#f87171' : '#cbd5e1'; g.lineWidth = sel || ativo ? 3 : 2; g.setLineDash(a.noCaminho ? [7, 5] : []); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); g.setLineDash([]);
      const ang = Math.atan2(q[1] - p[1], q[0] - p[0]), ex = q[0] - Math.cos(ang) * 13, ey = q[1] - Math.sin(ang) * 13; g.fillStyle = g.strokeStyle; g.beginPath(); g.moveTo(ex, ey); g.lineTo(ex - Math.cos(ang - 0.45) * 10, ey - Math.sin(ang - 0.45) * 10); g.lineTo(ex - Math.cos(ang + 0.45) * 10, ey - Math.sin(ang + 0.45) * 10); g.fill();
      const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, rot = (a.ramo ? (a.ramo === 'sim' ? 'SIM' : 'NÃO') : '') + (a.noCaminho ? ' ' + CAMINHO[a.noCaminho].split(' ')[0] : ''); if (rot.trim()) { g.font = 'bold 11px system-ui'; const w = g.measureText(rot).width + 8; g.fillStyle = 'rgba(15,23,42,.85)'; g.fillRect(mx - w / 2, my - 9, w, 17); g.fillStyle = '#e2e8f0'; g.textAlign = 'center'; g.fillText(rot.trim(), mx, my + 4); g.textAlign = 'left'; } });
    if (ED.liga && ED.hover) { const A = id.get(ED.liga); if (A) { const p = W2S(cv, A.x, A.z), q = W2S(cv, ED.hover[0], ED.hover[1]); g.strokeStyle = 'rgba(253,224,71,.7)'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(q[0], q[1]); g.stroke(); g.setLineDash([]); } }
    /* rota prevista e rastro do robô */
    if (r && st) { st.rastro.push([o.x, o.y]); if (st.rastro.length > 600) st.rastro.shift(); }
    if (st && st.rastro.length > 1 && andarDe(o) === ED.andar) { g.strokeStyle = 'rgba(34,197,94,.35)'; g.lineWidth = 2; g.beginPath(); st.rastro.forEach((p, i) => { const s = W2S(cv, p[0], p[1]); if (i) g.lineTo(s[0], s[1]); else g.moveTo(s[0], s[1]); }); g.stroke(); }
    if (r && r.caminho && r.tarefa && andarDe(o) === ED.andar) { g.strokeStyle = 'rgba(34,211,238,.8)'; g.lineWidth = 1.5; g.setLineDash([3, 3]); g.beginPath(); let s = W2S(cv, o.x, o.y); g.moveTo(s[0], s[1]); r.caminho.slice(r.ci || 1).forEach((p) => { s = W2S(cv, p.x, p.z); g.lineTo(s[0], s[1]); }); g.stroke(); g.setLineDash([]); }
    /* pontos */
    const t = performance.now() / 1000;
    G.nos.filter((n) => n.andar === ED.andar).forEach((n) => { const s = W2S(cv, n.x, n.z), sel = ED.sel && ED.sel.id === n.id, atual = st && st.atual === n.id && r.tarefa, R = n.tipo === 'passo' ? 7 : 10;
      if (atual) { g.fillStyle = 'rgba(253,224,71,' + (0.25 + 0.2 * Math.sin(t * 6)) + ')'; g.beginPath(); g.arc(s[0], s[1], R + 9, 0, TAU); g.fill(); }
      g.lineWidth = sel ? 3 : 2; g.strokeStyle = sel ? '#fde047' : '#0f172a';
      if (n.tipo === 'decisao') { g.fillStyle = '#a78bfa'; g.beginPath(); g.moveTo(s[0], s[1] - R - 3); g.lineTo(s[0] + R + 3, s[1]); g.lineTo(s[0], s[1] + R + 3); g.lineTo(s[0] - R - 3, s[1]); g.closePath(); g.fill(); g.stroke(); }
      else { g.fillStyle = n.tipo === 'acao' ? '#f59e0b' : '#e2e8f0'; g.beginPath(); g.arc(s[0], s[1], R, 0, TAU); g.fill(); g.stroke(); if (n.tipo === 'acao') { g.fillStyle = '#0f172a'; g.font = 'bold 10px system-ui'; g.textAlign = 'center'; g.fillText(String((n.acoes || []).length), s[0], s[1] + 3.5); g.textAlign = 'left'; } }
      if (G.inicio === n.id) { g.strokeStyle = '#22c55e'; g.lineWidth = 2.5; g.beginPath(); g.arc(s[0], s[1], R + 5, 0, TAU); g.stroke(); }
      if (ED.liga === n.id) { g.strokeStyle = '#fde047'; g.setLineDash([3, 3]); g.beginPath(); g.arc(s[0], s[1], R + 8, 0, TAU); g.stroke(); g.setLineDash([]); }
      g.fillStyle = '#f1f5f9'; g.font = '11px system-ui'; g.fillText((G.inicio === n.id ? '▶ ' : '') + (n.nome || ''), s[0] + R + 5, s[1] - R); });
    /* o robô: posição e direção ao vivo */
    if (andarDe(o) === ED.andar) { const s = W2S(cv, o.x, o.y), a = o.angulo || 0, fx = -Math.sin(a), fz = Math.cos(a), R = Math.max(9, 0.3 * ED.sc);
      g.fillStyle = '#22c55e'; g.strokeStyle = '#052e16'; g.lineWidth = 2; g.beginPath(); g.arc(s[0], s[1], R, 0, TAU); g.fill(); g.stroke();
      g.fillStyle = '#052e16'; g.beginPath(); g.moveTo(s[0] + fx * R * 1.6, s[1] + fz * R * 1.6); g.lineTo(s[0] - fz * R * 0.6, s[1] + fx * R * 0.6); g.lineTo(s[0] + fz * R * 0.6, s[1] - fx * R * 0.6); g.fill();
      g.fillStyle = '#bbf7d0'; g.font = 'bold 11px system-ui'; g.fillText('🤖 ' + (o.nome || 'robô'), s[0] + R + 4, s[1] + R + 10);
      if (st && st.fala && st.fala.ate > performance.now()) { g.font = '12px system-ui'; const w = g.measureText(st.fala.txt).width + 14; g.fillStyle = '#f8fafc'; g.fillRect(s[0] - w / 2, s[1] - R - 34, w, 22); g.fillStyle = '#0f172a'; g.textAlign = 'center'; g.fillText(st.fala.txt, s[0], s[1] - R - 19); g.textAlign = 'left'; } }
    else { g.fillStyle = '#94a3b8'; g.font = '12px system-ui'; g.fillText('🤖 o robô está no ' + (andarDe(o) ? andarDe(o) + 'º andar' : 'térreo'), 10, H - 10); }
    g.fillStyle = 'rgba(148,163,184,.8)'; g.font = '11px system-ui'; g.fillText('escala: ' + (passo === 1 ? '1 m' : '5 m') + ' por quadrado · ' + Math.round(ED.sc) + ' px/m', 10, 16);
    const sl = J && J.querySelector('[data-st]'); if (sl && (!sl._t || t - sl._t > 0.3)) { sl._t = t; const atual = st && st.atual && G.nos.find((n) => n.id === st.atual); sl.textContent = r ? ('Estado: ' + (r.status || '—') + ' · bateria ' + Math.round(r.bateria != null ? r.bateria : 100) + ' %' + (atual ? ' · ponto atual: ' + (atual.nome || '') : '') + (st ? ' · voltas: ' + st.voltas : '') + (r.tarefa ? '' : ' · parado')) : 'Robô parado. Desenhe os pontos e ▶ Rodar.'; }
  }
  /* ═════════════ painel de propriedades ═════════════ */
  function props() {
    const pr = J && J.querySelector('[data-pr]'); if (!pr) return; const o = obj(); if (!o) return; const G = grafoDe(o), m = mapa();
    const ajuda = '<div style="font-size:11.5px;opacity:.85;line-height:1.45"><b>Como montar</b><br>1. Escolha ○ Passagem, ● Ação ou ◆ Decisão e clique na planta: cada clique cria um ponto <b>ligado ao anterior</b> (o selecionado).<br>2. 🔗 Ligar: clique num ponto e depois em outro (da decisão saem SIM e NÃO).<br>3. Clique num ponto para pôr ações; numa ligação para escolher a ação no caminho.<br>4. ▶ Rodar. O robô (círculo verde) aparece ao vivo.<br>Roda do mouse / pinça = zoom; arrastar o fundo = mover a vista; botão do meio/direito também move.</div>';
    if (!ED.sel) { pr.innerHTML = '<b>Programa</b><div style="margin:4px 0">' + G.nos.length + ' pontos · ' + G.arestas.length + ' ligações</div>' + ajuda; return; }
    if (ED.sel.tipo === 'ar') { const a = G.arestas.find((k) => k.id === ED.sel.id); if (!a) { ED.sel = null; props(); return; } const de = G.nos.find((n) => n.id === a.de), pa = G.nos.find((n) => n.id === a.para);
      pr.innerHTML = '<b>Ligação</b><div style="margin:4px 0">' + esc((de && de.nome) || '?') + ' → ' + esc((pa && pa.nome) || '?') + '</div>'
        + (de && de.tipo === 'decisao' ? '<label>Saída da decisão<select data-k="ramo"><option value="sim"' + (a.ramo === 'sim' ? ' selected' : '') + '>SIM</option><option value="nao"' + (a.ramo === 'nao' ? ' selected' : '') + '>NÃO</option></select></label>' : '')
        + '<label>Ação no caminho<select data-k="noCaminho">' + Object.keys(CAMINHO).map((k) => '<option value="' + k + '"' + ((a.noCaminho || '') === k ? ' selected' : '') + '>' + CAMINHO[k] + '</option>').join('') + '</select></label>'
        + (a.noCaminho === 'falar' ? '<label>Texto<input data-k="texto" value="' + esc(a.texto || '') + '"></label>' : '')
        + '<button data-p="inv">⇄ Inverter o sentido</button> <button data-p="del">🗑 Apagar</button>';
      pr.onchange = (e) => { const k = e.target.dataset.k; if (!k) return; a[k] = e.target.value; gravarJa(o, G); props(); };
      pr.onclick = (e) => { const b = e.target.closest('[data-p]'); if (!b) return; if (b.dataset.p === 'del') apagarSel(); else { const t = a.de; a.de = a.para; a.para = t; gravarJa(o, G); props(); } }; return; }
    const n = G.nos.find((k) => k.id === ED.sel.id); if (!n) { ED.sel = null; props(); return; }
    const perto = (m.objects || []).filter((q) => q !== o && andarDe(q) === n.andar && Math.hypot(q.x - n.x, q.y - n.z) < 4).sort((a, b) => Math.hypot(a.x - n.x, a.y - n.z) - Math.hypot(b.x - n.x, b.y - n.z)).slice(0, 40);
    const optObj = (sel) => '<option value="">— objeto perto (4 m) —</option>' + perto.map((q) => '<option value="' + esc(q.id) + '"' + (q.id === sel ? ' selected' : '') + '>' + esc((q.nome || q.tipo) + ' · ' + Math.hypot(q.x - n.x, q.y - n.z).toFixed(1) + ' m') + '</option>').join('');
    const anims = R361() ? R361().ANIMS : { acenar: 'Acenar' }, tarefas = RP().TAREFAS;
    const acaoHtml = (ac, i) => { let c = '';
      if (ac.tipo === 'esperar') c = '<input type="number" data-a="s" data-i="' + i + '" value="' + num(ac.s, 2) + '" min="0.5" step="0.5" style="width:60px"> s';
      else if (ac.tipo === 'anim') c = '<select data-a="nome" data-i="' + i + '">' + Object.keys(anims).map((k) => '<option value="' + k + '"' + (ac.nome === k ? ' selected' : '') + '>' + anims[k] + '</option>').join('') + '</select> <input type="number" data-a="s" data-i="' + i + '" value="' + num(ac.s, 3) + '" style="width:50px"> s';
      else if (ac.tipo === 'falar' || ac.tipo === 'anotar') c = '<input data-a="texto" data-i="' + i + '" value="' + esc(ac.texto || '') + '" style="width:100%">';
      else if (ac.tipo === 'interagir') c = '<select data-a="acao" data-i="' + i + '">' + ['ligar', 'desligar', 'abrir', 'fechar'].map((k) => '<option' + (ac.acao === k ? ' selected' : '') + '>' + k + '</option>').join('') + '</select><select data-a="alvo" data-i="' + i + '" style="width:100%">' + optObj(ac.alvo) + '</select>';
      else if (ac.tipo === 'tarefa') c = '<select data-a="t" data-i="' + i + '">' + Object.keys(tarefas).filter((k) => !/grafo363|sequencia|ir|base/.test(k)).map((k) => '<option value="' + k + '"' + ((ac.t || 'limpar') === k ? ' selected' : '') + '>' + tarefas[k] + '</option>').join('') + '</select> raio <input type="number" data-a="raio" data-i="' + i + '" value="' + num(ac.raio, 3) + '" style="width:46px"> m';
      else if (ac.tipo === 'girar') c = '<input type="number" data-a="graus" data-i="' + i + '" value="' + num(ac.graus, 90) + '" step="15" style="width:60px"> graus';
      return '<div class="ac"><div style="display:flex;justify-content:space-between"><b>' + (i + 1) + '. ' + ACOES[ac.tipo] + '</b><span><button data-p="up" data-i="' + i + '">↑</button><button data-p="dn" data-i="' + i + '">↓</button><button data-p="dela" data-i="' + i + '">✕</button></span></div>' + c + '</div>'; };
    const c = n.cond || {};
    pr.innerHTML = '<b>Ponto</b>' + (G.inicio === n.id ? ' <span style="color:#4ade80">▶ início</span>' : ' <button data-p="ini">▶ Começar aqui</button>')
      + '<label>Nome<input data-k="nome" value="' + esc(n.nome || '') + '"></label><label>Tipo<select data-k="tipo">' + Object.keys(TIPO_NO).map((k) => '<option value="' + k + '"' + (n.tipo === k ? ' selected' : '') + '>' + TIPO_NO[k] + '</option>').join('') + '</select></label>'
      + '<div style="font-size:11px;opacity:.7">x ' + n.x.toFixed(2) + ' · y ' + n.z.toFixed(2) + ' m · ' + (n.andar ? n.andar + 'º andar' : 'térreo') + '</div>'
      + (n.tipo === 'acao' ? '<div style="margin-top:6px"><b>Ações neste ponto</b> (na ordem)</div>' + (n.acoes || []).map(acaoHtml).join('') + '<div style="display:flex;gap:4px;margin-top:4px"><select data-nova>' + Object.keys(ACOES).map((k) => '<option value="' + k + '">' + ACOES[k] + '</option>').join('') + '</select><button data-p="adda">➕ Ação</button></div>' : '')
      + (n.tipo === 'decisao' ? '<div style="margin-top:6px"><b>Pergunta</b></div><label>Condição<select data-c="tipo">' + Object.keys(CONDS).map((k) => '<option value="' + k + '"' + ((c.tipo || 'bateria') === k ? ' selected' : '') + '>' + CONDS[k] + '</option>').join('') + '</select></label>'
        + ({ bateria: '<label>%<input type="number" data-c="v" value="' + num(c.v, 30) + '"></label>', hora: '<label>das (h)<input type="number" data-c="de" value="' + num(c.de, 8) + '"></label><label>até (h)<input type="number" data-c="ate" value="' + num(c.ate, 18) + '"></label>', objeto: '<label>Objeto<select data-c="alvo">' + optObj(c.alvo) + '</select></label>', perto: '<label>O quê (nome ou tipo)<input data-c="re" value="' + esc(c.re || 'mascote|pessoa') + '"></label><label>Raio (m)<input type="number" data-c="raio" value="' + num(c.raio, 3) + '"></label>', voltas: '<label>Voltas<input type="number" data-c="v" value="' + num(c.v, 3) + '"></label>', aleatorio: '<label>% de SIM<input type="number" data-c="p" value="' + num(c.p, 50) + '"></label>' }[c.tipo || 'bateria'] || '')
        + '<div style="font-size:11px;opacity:.75">Ligue uma saída SIM (verde) e uma NÃO (vermelha) com 🔗.</div>' : '')
      + '<div style="margin-top:8px"><button data-p="del">🗑 Apagar o ponto</button> <button data-p="ir">📍 Ir até aqui agora</button></div>';
    pr.onchange = (e) => { const t = e.target; if (t.dataset.k) { n[t.dataset.k] = t.value; if (t.dataset.k === 'tipo') { if (t.value === 'acao' && !n.acoes) n.acoes = [{ tipo: 'esperar', s: 2 }]; if (t.value === 'decisao' && !n.cond) n.cond = { tipo: 'bateria', v: 30 }; } gravarJa(o, G); props(); return; }
      if (t.dataset.a) { const ac = n.acoes[+t.dataset.i]; ac[t.dataset.a] = t.type === 'number' ? +t.value : t.value; gravarJa(o, G); return; }
      if (t.dataset.c) { n.cond = n.cond || {}; n.cond[t.dataset.c] = t.type === 'number' ? +t.value : t.value; gravarJa(o, G); if (t.dataset.c === 'tipo') props(); } };
    pr.onclick = (e) => { const b = e.target.closest('[data-p]'); if (!b) return; const p = b.dataset.p, i = +b.dataset.i;
      if (p === 'ini') G.inicio = n.id; else if (p === 'del') { apagarSel(); return; } else if (p === 'ir') { RP().executar(o.id, { tipo: 'ir', ponto: { x: n.x, y: n.z, andar: n.andar }, escopo: { tipo: 'sala' }, repetir: 'uma' }); return; }
      else if (p === 'adda') { const tp = pr.querySelector('[data-nova]').value; n.acoes = n.acoes || []; n.acoes.push({ tipo: tp, s: tp === 'anim' ? 3 : 2, nome: 'acenar', texto: tp === 'falar' ? 'Olá!' : tp === 'anotar' ? 'anotação' : '', acao: 'ligar', t: 'limpar', raio: 3, graus: 90 }); }
      else if (p === 'dela') n.acoes.splice(i, 1); else if (p === 'up' && i > 0) n.acoes.splice(i - 1, 0, n.acoes.splice(i, 1)[0]); else if (p === 'dn' && i < n.acoes.length - 1) n.acoes.splice(i + 1, 0, n.acoes.splice(i, 1)[0]);
      gravarJa(o, G); props(); };
  }

  /* ═════════════ seção no app 🤖 Robôs ═════════════ */
  function secaoApp(el, D, o) {
    if (!D || !o || D.querySelector('.rg363s')) return; const G = grafoDe(o); const box = document.createElement('div'); box.className = 'rg363s';
    box.innerHTML = '<details open style="margin-top:6px;border:1px solid rgba(127,127,127,.35);border-radius:8px;padding:4px 8px"><summary style="cursor:pointer;font-weight:600">🧭 Programa em grafo (desenho)</summary><div style="display:flex;flex-wrap:wrap;gap:4px;align-items:center;margin:4px 0"><button data-g="abrir">✏️ Abrir o desenho</button><button data-g="rodar">▶ Rodar o grafo</button><span style="font-size:11.5px;opacity:.8">' + G.nos.length + ' pontos, ' + G.arestas.length + ' ligações. Pontos de passagem, de ação e de decisão; zoom; posição do robô ao vivo.</span></div></details>';
    D.insertBefore(box, D.firstChild ? D.firstChild.nextSibling : null);
    box.addEventListener('click', (e) => { const b = e.target.closest('[data-g]'); if (!b) return; e.stopPropagation(); if (b.dataset.g === 'abrir') abrir(o.id); else { if (!grafoDe(o).nos.length) { abrir(o.id); toast('Desenhe os pontos (ou ✨ Exemplo) e ▶ Rodar.'); return; } rodar(o); } });
  }
  (function registrar(n) {
    const P = RP(); if (!P || !P.ext || !P.planejar) { if (n < 200) setTimeout(() => registrar(n + 1), 300); return; }
    if (P.ext.planejar.grafo363) return; P.ext.planejar.grafo363 = planejarGrafo; P.TAREFAS.grafo363 = '🧭 Programa em grafo (desenho)'; P.ext.app.push(secaoApp);
  })(0);
  window.RobosGrafo363 = { abrir, rodar, grafoDe, exemplo, planejarGrafo, avaliar, ED };
})();
