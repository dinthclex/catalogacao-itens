/* =====================================================================================================================
 * js/eletronica/protoboard-modo.js — [280ª rodada, 23/10/2026; refeito na 281ª] MODO PROTOBOARD (window.ProtoboardModo) — software de
 * circuito em 4 modos sobre o mesmo núcleo (CircuitoCore): 🧪 PROTOBOARD · 📐 ESQUEMÁTICO · 🟩 PCB · 🧊 PCB 3D.
 *
 * [281ª] Pedidos atendidos nesta versão:
 *  • "deve ser possível colocar várias protoboards no simulador" — ➕ Protoboard (830/400/170) na área de trabalho; arraste a placa pela borda
 *    (🖐 Selecionar) para posicionar; cada placa tem as próprias tiras/trilhos e os fios podem ligar furos de placas diferentes (a matriz de
 *    contatos segue a ligação interna de cada placa). "No cenário 2D/3D, deve ser possível interconectá-las também": 🔗 Ligar a outra
 *    protoboard do cenário (escolhe a placa e o furo de destino; o fio aparece no 3D e no 2D, e o circuito das duas é simulado junto).
 *  • "os tamanhos dos componentes devem ser conhecidos ao se colocar na matriz" — o fantasma tem o tamanho real (corpo, pernas) e mostra as
 *    medidas e, ao lado de cada pino, o FURO em que ele vai entrar (ex.: "1 → a10"); "Deve ser possível mover qualquer componente, clicando e
 *    arrastando" — arraste com o botão esquerdo (com qualquer ferramenta que não seja colocar/fio/multímetro), com o fantasma verde/vermelho.
 *  • Esquemático: a simulação roda ao vivo (LEDs e níveis mudam sem precisar mexer na roda); editar componentes (valor, cor, girar, retirar
 *    — painel à direita), mover os símbolos (arrastar) e editar LIGAÇÕES: arraste de um pino a outro pino = cria o fio na protoboard (em
 *    furos livres dos dois nós); clique numa ligação e Del = retira os fios daquele nó.
 *  • PCB 3D: arrastar gira no sentido certo (antes cima-baixo e lado-lado estavam invertidos); partes condutoras renderizadas (pernas
 *    estanhadas, terminais, solda nas ilhas, faixas do resistor, tampa do eletrolítico, aba do 7805); LED com o formato real (cúpula,
 *    aba com o chanfro do catodo, perna do anodo mais longa).
 *  • Nas 4 abas: roda = zoom (no ponto do mouse) e botão do MEIO arrastando = mover a vista inteira.
 * Grava em obj.circuito (placas, comps, fios, fonte, pcb, sch). Esc fecha. JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const CK = () => window.CircuitoCore;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const PALETA = [
    ['resistor', 'Resistor 330 Ω', { valor: 330, vao: 4 }], ['resistor', 'Resistor 1 kΩ', { valor: 1000, vao: 4 }], ['resistor', 'Resistor 10 kΩ (pull-up/pull-down)', { valor: 10000, vao: 4 }],
    ['led', 'LED vermelho', { cor: 'vermelho' }], ['led', 'LED verde', { cor: 'verde' }], ['led', 'LED amarelo', { cor: 'amarelo' }], ['led', 'LED azul', { cor: 'azul' }], ['led', 'LED branco', { cor: 'branco' }],
    ['cap_ceramico', 'Cerâmico 100 nF', { valor: 100e-9 }], ['cap_poliester', 'Poliéster 470 nF', { valor: 470e-9 }], ['cap_eletrolitico', 'Eletrolítico 10 µF', { valor: 10e-6 }], ['cap_eletrolitico', 'Eletrolítico 100 µF', { valor: 100e-6 }],
    ['diodo', 'Diodo 1N4007 (silício)', {}], ['diodo_ge', 'Diodo 1N60 (germânio)', {}], ['indutor', 'Indutor 100 µH', {}],
    ['npn', 'NPN BC548 (silício)', {}], ['pnp', 'PNP BC558 (silício)', {}], ['npn_ge', 'NPN AC127 (germânio)', {}], ['pnp_ge', 'PNP AC128 (germânio)', {}],
    ['ci555', 'CI 555', {}], ['ci7400', 'CI 74HC00', {}], ['reg7805', 'Regulador 7805', {}],
    ['botao', 'Botão tátil', {}], ['chave_hh', 'Chave HH', {}], ['pot', 'Potenciômetro 10 kΩ', { valor: 10000, pos: 0.5 }], ['rele', 'Relé 5 V', {}], ['motor', 'Motor CC', {}], ['buzzer', 'Buzzer', {}], ['servo', 'Servo SG90', {}], ['bateria9v', 'Bateria 9 V', { valor: 9 }],
  ];
  /* medidas reais dos corpos (mm) — mostradas no fantasma ao colocar */
  const CORPO = { resistor: [6.3, 2.3, 'corpo ¼ W'], led: [5.8, 5.8, 'cúpula Ø 5 mm, aba Ø 5,8 mm'], cap_ceramico: [4.5, 2, 'disco'], cap_poliester: [7.2, 3.5, 'caixa'], cap_eletrolitico: [6.3, 6.3, 'Ø 6,3 × 11 mm'], diodo: [5.2, 2.7, 'DO-41'], diodo_ge: [4, 1.9, 'DO-35 (vidro)'], indutor: [7, 3, 'axial'],
    npn: [4.8, 3.9, 'TO-92'], pnp: [4.8, 3.9, 'TO-92'], npn_ge: [7, 7, 'TO-1 (metálico)'], pnp_ge: [7, 7, 'TO-1 (metálico)'], ci555: [9.8, 6.4, 'DIP-8'], ci7400: [19.3, 6.4, 'DIP-14'], reg7805: [10, 4.6, 'TO-220'], botao: [6, 6, '6 × 6 mm'], chave_hh: [8.6, 3.5, 'HH'], pot: [9.5, 10, 'Ø 9 mm'], rele: [19, 15.5, 'SRD-05VDC'], motor: [20, 15, 'motor 130'], buzzer: [12, 12, 'Ø 12 mm'], servo: [23, 12, 'SG90'], bateria9v: [26, 17, '9 V'] };
  const CORES_FIO = ['#d32f2f', '#111111', '#1565c0', '#2e7d32', '#f2b705', '#f57c00', '#7b1fa2', '#f4f4f4'];
  const M = { o: null, circ: null, opc: null, el: null, aba: 'pb', ferr: 'sel', escolha: null, fioA: null, fioFlex: false, fioCor: '#1565c0', sel: null, hover: null, simulando: true, est: {}, res: null,
    v: { pb: null, sch: { z: 1, x: 0, y: 0 }, pcb: { z: 1, x: 0, y: 0 } }, anim: [], medA: null, medB: null, arr: null, pcb: { ferr: 'mover', rota: null, camada: 'top' }, raf: 0, t0: 0, pan: null };

  // ═════════════════════════════════════ abrir / fechar / gravar ═════════════════════════════════════
  function abrir(obj, opc) {
    if (!CK()) return; if (M.el) fechar(); M.o = obj; M.opc = opc || {};
    M.circ = clone(obj && obj.circuito && obj.circuito.comps ? obj.circuito : { placa: (obj && CK().PLACAS[obj.modelo]) ? obj.modelo : 'p830', fonte: { v: 5, ilim: 0.5, ligada: true }, comps: [], fios: [] });
    if (!Array.isArray(M.circ.placas) || !M.circ.placas.length) M.circ.placas = [{ id: 'P1', placa: M.circ.placa || 'p830', x: 0, y: 0 }];   /* [281ª] */
    M.circ.fonte = Object.assign({ v: 5, ilim: 0.5, ligada: true }, M.circ.fonte || {}); M.est = {}; M.res = null; M.sel = null; M.escolha = null; M.ferr = 'sel'; M.aba = 'pb'; M.anim = []; M.v.pb = null;
    const el = document.createElement('div'); el.id = 'pb280'; el.innerHTML = htmlBase(); document.body.appendChild(el); M.el = el; estilo();
    ligar(); ajustarZoom(); laco(); render();
  }
  function fechar() { gravar(); cancelAnimationFrame(M.raf); if (M.el) M.el.remove(); M.el = null; window.removeEventListener('keydown', teclas, true); if (M._3d) { try { M._3d.r.dispose(); } catch (e) { /* ignora */ } M._3d = null; } }
  let tGravar = 0; function gravarLogo() { clearTimeout(tGravar); tGravar = setTimeout(gravar, 600); }
  function gravar() { if (!M.o || !M.circ) return; M.circ.placa = M.circ.placas[0].placa; try { if (M.opc && M.opc.gravar) M.opc.gravar(clone(M.circ)); else M.o.circuito = clone(M.circ); } catch (e) { console.warn('[280ª] protoboard gravar', e); } }
  function estilo() { if (document.getElementById('pb280-css')) return; const s = document.createElement('style'); s.id = 'pb280-css'; s.textContent = `
#pb280{position:fixed;inset:0;z-index:2147483000;background:#0f172a;color:#e5e7eb;font:13px system-ui,sans-serif;display:flex;flex-direction:column}
#pb280 header{display:flex;gap:6px;align-items:center;padding:6px 10px;background:#111827;border-bottom:1px solid #334155;flex-wrap:wrap}
#pb280 header b{margin-right:8px}#pb280 select{width:auto;max-width:260px}#pb280 input[type=number],#pb280 input[type=text]{width:auto}#pb280 button,#pb280 select,#pb280 input{background:#1f2937;color:#e5e7eb;border:1px solid #475569;border-radius:6px;padding:4px 8px;font:inherit}
#pb280 button.on{background:#2563eb;border-color:#60a5fa}#pb280 .corpo{flex:1;display:flex;min-height:0}
#pb280 .pal{width:200px;overflow:auto;border-right:1px solid #334155;padding:6px;display:flex;flex-direction:column;gap:3px}
#pb280 .pal button{text-align:left;font-size:12px}#pb280 .dir{width:260px;overflow:auto;border-left:1px solid #334155;padding:8px;display:flex;flex-direction:column;gap:6px}
#pb280 canvas{flex:1;min-width:0;display:block;cursor:crosshair}#pb280 .av{color:#fca5a5;font-size:12px}#pb280 .ok{color:#86efac}
#pb280 .lin{display:flex;gap:6px;align-items:center;flex-wrap:wrap}#pb280 .dica{font-size:11px;opacity:.75;line-height:1.35}
#pb280 .sw{width:18px;height:18px;border-radius:4px;border:2px solid #0000;display:inline-block;cursor:pointer}#pb280 .sw.on{border-color:#fff}
#pb280 fieldset{border:1px solid #334155;border-radius:6px;padding:6px;display:flex;flex-direction:column;gap:4px}#pb280 legend{font-size:11px;opacity:.8}`; document.head.appendChild(s); }
  function htmlBase() {
    return '<header><b>🔌 Modo protoboard — ' + esc((M.o && M.o.nome) || 'Matriz de contatos') + '</b>'
      + ['pb:🧪 Protoboard', 'sch:📐 Esquemático', 'pcb:🟩 PCB', 'p3d:🧊 PCB 3D'].map((t) => { const [k, r] = t.split(':'); return '<button data-aba="' + k + '">' + r + '</button>'; }).join('')
      + '<span style="flex:1"></span><select data-ex><option value="">Exemplos…</option>' + Object.keys(CK().EXEMPLOS).map((k) => '<option value="' + k + '">' + esc(CK().EXEMPLOS[k].rot) + '</option>').join('') + '</select>'
      + '<button data-centrar title="Enquadra tudo (vista inicial)">⛶ Enquadrar</button><button data-sim>⏸ Pausar simulação</button><button data-limpar>🧹 Limpar</button><button data-fechar>✖ Fechar (Esc)</button></header>'
      + '<div class="corpo"><div class="pal"></div><canvas></canvas><div class="dir"></div></div>';
  }
  function ligar() {
    const el = M.el; el.querySelectorAll('[data-aba]').forEach((b) => b.addEventListener('click', () => { M.aba = b.dataset.aba; M.sel = null; M.selNo = null; if (M.aba === 'pcb') garantirPcb(); render(); }));
    el.querySelector('[data-fechar]').addEventListener('click', fechar);
    el.querySelector('[data-centrar]').addEventListener('click', () => { M.v.pb = null; M.v.sch = { z: 1, x: 0, y: 0 }; M.v.pcb = { z: 1, x: 0, y: 0 }; if (M._3d) { M._3d.alvo = [0, 0, 0]; M._3d.dist = M._3d.dist0; } ajustarZoom(); render(); });
    el.querySelector('[data-sim]').addEventListener('click', () => { M.simulando = !M.simulando; M.est = {}; render(); });
    el.querySelector('[data-limpar]').addEventListener('click', () => { if (!confirmar('Retirar todos os componentes e fios?')) return; M.circ.comps = []; M.circ.fios = []; M.circ.pcb = null; M.circ.sch = null; M.est = {}; gravarLogo(); render(); });
    el.querySelector('[data-ex]').addEventListener('change', (e) => { const k = e.target.value; if (!k) return; const ex = clone(CK().EXEMPLOS[k]); delete ex.rot; Object.assign(M.circ, ex, { pcb: null, sch: null, placas: [{ id: 'P1', placa: ex.placa || 'p830', x: 0, y: 0 }] }); M.est = {}; e.target.value = ''; M.v.pb = null; ajustarZoom(); gravarLogo(); render(); });
    ligarCanvas(el.querySelector('canvas'));
    window.addEventListener('keydown', teclas, true);
  }
  function ligarCanvas(cv) {
    M.cv = cv;
    cv.addEventListener('mousemove', mover); cv.addEventListener('mousedown', baixo); cv.addEventListener('mouseup', cima); cv.addEventListener('wheel', roda, { passive: false });
    cv.addEventListener('auxclick', (e) => { if (e.button === 1) e.preventDefault(); });
    cv.addEventListener('contextmenu', (e) => { e.preventDefault(); M.escolha = null; M.fioA = null; M.extA = null; M.pcb.rota = null; M.schFio = null; render(); });
    new ResizeObserver(() => { ajustarZoom(); render(); }).observe(cv);
  }
  const confirmar = (t) => { try { return window.confirm(t); } catch (e) { return true; } };

  // ═════════════════════════════════════ placas da área de trabalho (mm) ═════════════════════════════════════
  const placas = () => M.circ.placas;
  const PLd = (pb) => { const p = placas().find((q) => q.id === pb) || placas()[0]; return { p, L: CK().PLACAS[p.placa] || CK().PLACAS.p830 }; };
  /** posição do furo na área de trabalho (mm) */
  function posW(pb, c, r) { const { p } = PLd(pb), q = CK().posFuro(p.placa, c, r); return [(+p.x || 0) + q.x, (+p.y || 0) + q.y]; }
  const TERM = { 'F+': [-14, 18], 'F-': [-14, 34] };   /* bornes da fonte (mm, à esquerda da 1ª placa) */
  const termPos = (t) => { const p0 = placas()[0]; return [(+p0.x || 0) + TERM[t][0], (+p0.y || 0) + TERM[t][1]]; };
  const posP = (p) => (p.term ? termPos(p.term) : p.ext ? posW(p._pbLocal || placas()[0].id, p.c, p.r) : posW(p.pb || placas()[0].id, p.c, p.r));
  function caixaTudo() { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; placas().forEach((p) => { const L = CK().PLACAS[p.placa] || CK().PLACAS.p830; x0 = Math.min(x0, +p.x || 0); y0 = Math.min(y0, +p.y || 0); x1 = Math.max(x1, (+p.x || 0) + L.w); y1 = Math.max(y1, (+p.y || 0) + L.h); }); return { x0: x0 - 20, y0: y0 - 4, x1: x1 + 4, y1: y1 + 4 }; }
  function novaPlaca(modelo) {
    const L = CK().PLACAS[modelo] || CK().PLACAS.p830, bb = caixaTudo(), ids = new Set(placas().map((p) => p.id)); let i = 2; while (ids.has('P' + i)) i++;
    placas().push({ id: 'P' + i, placa: modelo, x: Math.round(bb.x0 + 20), y: Math.round(bb.y1 + 6) }); void L; M.v.pb = null; ajustarZoom(); gravarLogo(); render();
  }

  // ═════════════════════════════════════ geometria da tela (protoboard) — zoom/pan ═════════════════════════════════════
  function ajustarZoom() {
    const cv = M.cv; if (!cv) return; const r = cv.getBoundingClientRect(); cv.width = Math.max(200, r.width * devicePixelRatio); cv.height = Math.max(200, r.height * devicePixelRatio);
    if (!M.v.pb) { const bb = caixaTudo(), w = bb.x1 - bb.x0, h = bb.y1 - bb.y0, z = Math.min((cv.width - 60 * devicePixelRatio) / w, (cv.height - 60 * devicePixelRatio) / h); M.v.pb = { z, x: (cv.width - w * z) / 2 - bb.x0 * z, y: (cv.height - h * z) / 2 - bb.y0 * z }; }
  }
  const zPB = () => M.v.pb.z;
  const tela = (x, y) => [M.v.pb.x + x * M.v.pb.z, M.v.pb.y + y * M.v.pb.z];
  const deTela = (sx, sy) => [(sx - M.v.pb.x) / M.v.pb.z, (sy - M.v.pb.y) / M.v.pb.z];
  const doMouse = (e) => { const r = M.cv.getBoundingClientRect(); return [(e.clientX - r.left) * devicePixelRatio, (e.clientY - r.top) * devicePixelRatio]; };
  function furoMaisPerto(mx, my, raioMM) {
    const [x, y] = deTela(mx, my); let best = null, bd = (raioMM || 1.5) ** 2;
    placas().forEach((p) => { const L = CK().PLACAS[p.placa] || CK().PLACAS.p830, lx = x - (+p.x || 0), ly = y - (+p.y || 0); if (lx < -3 || ly < -3 || lx > L.w + 3 || ly > L.h + 3) return;
      CK().furos(p.placa).forEach(([c, r]) => { const q = CK().posFuro(p.placa, c, r), d = (q.x - lx) ** 2 + (q.y - ly) ** 2; if (d < bd) { bd = d; best = { pb: p.id, c, r }; } }); });
    Object.keys(TERM).forEach((t) => { const [tx, ty] = termPos(t), d = (tx - x) ** 2 + (ty - y) ** 2; if (d < 16 && d < bd + 10) { bd = d; best = { term: t }; } });
    return best;
  }
  /** placa sob o mouse (para arrastar a placa pela borda/área sem furos) */
  function placaSob(mx, my) { const [x, y] = deTela(mx, my); return placas().slice().reverse().find((p) => { const L = CK().PLACAS[p.placa] || CK().PLACAS.p830; return x >= (+p.x || 0) && y >= (+p.y || 0) && x <= (+p.x || 0) + L.w && y <= (+p.y || 0) + L.h; }) || null; }
  /** âncora (pb, c, r) do componente a partir do furo sob o mouse — o 1º pino fica no furo */
  function ghostEm(h) { if (!h || h.term || !M.escolha) return null; const [tipo, , ex] = M.escolha; return Object.assign({ id: '_g', tipo, pb: h.pb, c: h.c, r: h.r, rot: M.giro || 0 }, clone(ex), M.vaoG ? { vao: M.vaoG } : {}); }
  const rot = (p) => (p.term ? 'borne ' + p.term : p.ext ? 'outra protoboard' : (placas().length > 1 ? (p.pb || placas()[0].id) + ' ' : '') + CK().linhaRotulo(p.r) + p.c);

  // ═════════════════════════════════════ simulação (sozinha ou junto com as protoboards ligadas no cenário) ═════════════════════════════════════
  function mapaAtual() { const V = window.View3D, MV = window.MapView; return (V && V._map) || (MV && MV._map) || null; }
  function grupoSim() {
    const mp = mapaAtual(); if (!mp || !M.o) return null; const pbs = (mp.objects || []).filter((o) => o.tipo === 'protoboard' && o.circuito && o.id !== M.o.id).map((o) => ({ id: o.id, x: o.x, y: o.y, circuito: o.circuito }));
    const eu = { id: M.o.id, x: M.o.x, y: M.o.y, circuito: M.circ }, G = CK().gruposLigados([eu].concat(pbs)).find((g) => g.some((o) => o.id === eu.id));
    if (!G || G.length < 2) return null; G.sort((a, b) => (a.id === eu.id ? -1 : b.id === eu.id ? 1 : 0)); return G;
  }
  let simCache = null;
  function circSim() {
    const G = grupoSim(); if (!G) { simCache = null; return { circ: M.circ, pref: '', pbPref: '' }; }
    const sig = G.map((o) => o.id).join(',') + '|' + CK().assinatura(M.circ); if (!simCache || simCache.sig !== sig) { simCache = { sig, m: CK().mesclar(G) }; M.est = {}; }
    else { const m2 = CK().mesclar(G); simCache.m.circ.comps.forEach((k, i) => { const n = m2.circ.comps[i]; if (n) Object.assign(k, { fechado: n.fechado, pos: n.pos, valor: n.valor, cor: n.cor, queimado: n.queimado }); }); simCache.m.circ.fontes = m2.circ.fontes; }
    return { circ: simCache.m.circ, pref: M.o.id + '/', pbPref: M.o.id + '|' };
  }
  const resComp = (id) => (M.res ? M.res.comp[(M.simPref || '') + id] : null);
  function vDoFuro(p) { try { const n = M.res.net.no(p.term ? p.term : CK().noDe((M.pbPref || '') + (p.pb || placas()[0].id), p.c, p.r)); return n > 0 && n < M.res.v.length ? M.res.v[n] : 0; } catch (e) { return 0; } }

  // ═════════════════════════════════════ mouse / teclado ═════════════════════════════════════
  function mover(e) {
    const [mx, my] = doMouse(e); M.mouse = [mx, my];
    if (M.pan) { const dx = mx - M.pan.x, dy = my - M.pan.y; M.pan.x = mx; M.pan.y = my; panPor(dx, dy); return; }
    if (M.aba === 'pcb') { pcbMover(mx, my); return; }
    if (M.aba === 'p3d') { if (M._3d && M._3d.arr) { /* [281ª] sentido corrigido: arrastar para a direita gira a placa para a direita; para cima, mostra a placa por cima */ M._3d.ry -= (e.movementX || 0) * 0.01; M._3d.rx = Math.max(-1.45, Math.min(-0.05, M._3d.rx - (e.movementY || 0) * 0.01)); } return; }
    if (M.aba === 'sch') { schMover(mx, my); return; }
    if (M.aba !== 'pb') return;
    M.hover = furoMaisPerto(mx, my);
    if (M.apertoPend && Math.hypot(mx - M.apertoPend.x, my - M.apertoPend.y) > 6 * devicePixelRatio) { const k = M.apertoPend.comp; k.fechado = false; M._apertado = null; M.apertoPend = null; M.est.x = null; }
    if (M.arr && M.arr.comp) { const h = M.hover; if (h && !h.term && !h.ext) { M.arr.comp.pb = h.pb; M.arr.comp.c = h.c - M.arr.dc; M.arr.comp.r = h.r - M.arr.dr; M.arr.movido = true; } }
    if (M.arrPlaca) { const [x, y] = deTela(mx, my), p = M.arrPlaca.p; p.x = Math.round(x - M.arrPlaca.dx); p.y = Math.round(y - M.arrPlaca.dy); M.arrPlaca.movido = true; }
    render();
  }
  function panPor(dx, dy) {
    if (M.aba === 'pb') { M.v.pb.x += dx; M.v.pb.y += dy; }
    else if (M.aba === 'sch') { M.v.sch.x += dx; M.v.sch.y += dy; }
    else if (M.aba === 'pcb') { M.v.pcb.x += dx; M.v.pcb.y += dy; }
    else if (M.aba === 'p3d' && M._3d) { const D = M._3d, k = D.dist * 0.0016, cy = Math.cos(D.ry), sy = Math.sin(D.ry); D.alvo[0] -= (dx * cy) * k; D.alvo[2] -= (-dx * sy) * k; D.alvo[1] += dy * k; }
    render();
  }
  function baixo(e) {
    const [mx, my] = doMouse(e);
    if (e.button === 1) { e.preventDefault(); M.pan = { x: mx, y: my }; M.cv.style.cursor = 'grabbing'; return; }   /* [281ª] botão do meio: mover a vista (as 4 abas) */
    if (e.button !== 0) return;
    if (M.aba === 'pcb') { pcbClique(mx, my, e); return; } if (M.aba === 'p3d') { if (M._3d) M._3d.arr = true; return; } if (M.aba === 'sch') { schBaixo(mx, my, e); return; } if (M.aba !== 'pb') return;
    const h = furoMaisPerto(mx, my);
    if (M.ferr === 'colocar' && M.escolha) { const g = ghostEm(h); if (!g) return; const v = CK().validar(M.circ, g); if (!v.ok) { aviso('✋ ' + v.motivo); return; } g.id = novoId(g.tipo); M.circ.comps.push(g); M.anim.push({ id: g.id, t: performance.now(), tipo: 'in' }); if (v.aviso) aviso('⚠ ' + v.aviso); M.est = {}; gravarLogo(); render(); return; }
    if (M.ferr === 'fio') { if (!h) return; if (!M.fioA) { M.fioA = h; render(); return; } if (h.term && M.fioA.term && h.term === M.fioA.term) return; const oc = CK().ocupados(M.circ); if (!h.term && oc[h.pb + ':' + h.c + ',' + h.r]) { aviso('✋ Furo ocupado'); return; } const f = { id: novoId('w'), a: M.fioA, b: h, cor: M.fioCor, flex: M.fioFlex || !!(h.term || M.fioA.term) || (M.fioA.pb && h.pb && M.fioA.pb !== h.pb) }; M.circ.fios.push(f); M.fioA = null; M.est = {}; gravarLogo(); render(); return; }
    if (M.ferr === 'ext') { if (!h || h.term) return; const oc = CK().ocupados(M.circ); if (oc[h.pb + ':' + h.c + ',' + h.r]) { aviso('✋ Furo ocupado'); return; } const d = M.extDest; if (!d) { aviso('Escolha antes a protoboard e o furo de destino (painel à direita).'); return; } M.circ.fios.push({ id: novoId('w'), a: { pb: h.pb, c: h.c, r: h.r }, b: { ext: d.obj, pb: d.pb, c: d.c, r: d.r }, cor: M.fioCor, flex: true }); M.est = {}; simCache = null; gravarLogo(); aviso('🔗 Fio ligado a ' + d.nome + ' (' + CK().linhaRotulo(d.r) + d.c + ').'); render(); return; }
    if (M.ferr === 'medir') { if (!h) return; if (!M.medA || M.medB) { M.medA = h; M.medB = null; } else M.medB = h; render(); return; }
    /* selecionar / interagir / arrastar */
    const alvo = pegar(mx, my);
    if (alvo && alvo.comp && M.simulando && alvo.comp.tipo === 'botao') { alvo.comp.fechado = true; M._apertado = alvo.comp; M.apertoPend = { comp: alvo.comp, x: mx, y: my }; M.est.x = null; }
    if (alvo && alvo.comp && M.simulando && alvo.comp.tipo === 'chave_hh' && M.sel && M.sel.comp === alvo.comp) { alvo.comp.pos = alvo.comp.pos ? 0 : 1; gravarLogo(); render(); return; }
    M.sel = alvo;
    if (alvo && alvo.comp) { const k = alvo.comp, ref = h && !h.term ? h : { pb: k.pb, c: k.c, r: k.r }; M.arr = { comp: k, dc: (ref.c - k.c), dr: (ref.r - k.r), c0: k.c, r0: k.r, pb0: k.pb }; }
    else if (!alvo && !h) { const p = placaSob(mx, my); if (p) { const [x, y] = deTela(mx, my); M.arrPlaca = { p, dx: x - (+p.x || 0), dy: y - (+p.y || 0), x0: p.x, y0: p.y }; M.sel = { placa: p }; } }
    else if (!alvo && h && !h.term) { const p = placaSob(mx, my); if (p && e.altKey) { const [x, y] = deTela(mx, my); M.arrPlaca = { p, dx: x - (+p.x || 0), dy: y - (+p.y || 0), x0: p.x, y0: p.y }; M.sel = { placa: p }; } }
    render();
  }
  function cima(e) {
    if (M.pan && (!e || e.button === 1 || e.type === 'mouseup')) { M.pan = null; if (M.cv) M.cv.style.cursor = ''; if (e && e.button === 1) return; }
    if (M._apertado) { M._apertado.fechado = false; M._apertado = null; M.apertoPend = null; render(); }
    if (M.aba === 'p3d' && M._3d) M._3d.arr = false;
    if (M.aba === 'sch') { schCima(); return; }
    if (M.arrPlaca) { const a = M.arrPlaca; M.arrPlaca = null; if (a.movido) { gravarLogo(); } render(); }
    if (M.arr) { const a = M.arr; M.arr = null; if (a.movido) { const v = CK().validar(M.circ, a.comp, a.comp.id); if (!v.ok) { a.comp.c = a.c0; a.comp.r = a.r0; a.comp.pb = a.pb0; aviso('✋ Não cabe: ' + v.motivo); } else { M.est = {}; gravarLogo(); } } render(); }
  }
  function roda(e) {
    e.preventDefault(); const [mx, my] = doMouse(e), f = e.deltaY > 0 ? 0.9 : 1.1;
    if (M.aba === 'p3d' && M._3d) { M._3d.dist = Math.max(0.02, Math.min(0.8, M._3d.dist * (e.deltaY > 0 ? 1.1 : 0.9))); return; }
    if (M.aba === 'pb' && M.ferr === 'colocar' && M.escolha && e.shiftKey) { const L = CK().LIB[M.escolha[0]]; if (L && L.vao) { M.vaoG = Math.max(L.vao[0], Math.min(L.vao[1], (M.vaoG || (M.escolha[2].vao || 4)) + (e.deltaY > 0 ? -1 : 1))); render(); } return; }
    if (M.aba === 'pb' && M.sel && M.sel.comp && M.sel.comp.tipo === 'pot' && !e.ctrlKey) { M.sel.comp.pos = Math.max(0, Math.min(1, (M.sel.comp.pos == null ? 0.5 : M.sel.comp.pos) + (e.deltaY > 0 ? -0.05 : 0.05))); gravarLogo(); render(); return; }
    const V = M.aba === 'pb' ? M.v.pb : M.aba === 'sch' ? M.v.sch : M.v.pcb;   /* [281ª] zoom no ponto do mouse nas 4 abas */
    if (M.aba === 'pcb') { const { s, ox, oy } = pcbT(); const wx = (mx - ox) / s, wy = (my - oy) / s; V.z *= f; const n = pcbT(); V.x += mx - (n.ox + wx * n.s); V.y += my - (n.oy + wy * n.s); render(); return; }
    V.x = mx - (mx - V.x) * f; V.y = my - (my - V.y) * f; V.z *= f; render();
  }
  function teclas(e) {
    if (!M.el) return; if (e.target && /input|select|textarea/i.test(e.target.tagName)) return;
    if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); if (M.escolha || M.fioA || M.pcb.rota || M.schFio || M.ferr === 'ext') { M.escolha = null; M.fioA = null; M.pcb.rota = null; M.schFio = null; M.ferr = M.ferr === 'colocar' || M.ferr === 'ext' ? 'sel' : M.ferr; render(); } else fechar(); return; }
    e.stopImmediatePropagation();
    if (e.code === 'KeyR') { if (M.escolha) M.giro = ((M.giro || 0) + 1) & 3; else if (M.sel && M.sel.comp) girarSel(); render(); }
    if ((e.code === 'BracketLeft' || e.code === 'BracketRight') && M.escolha) { const L = CK().LIB[M.escolha[0]]; if (L && L.vao) { M.vaoG = Math.max(L.vao[0], Math.min(L.vao[1], (M.vaoG || M.escolha[2].vao || 4) + (e.code === 'BracketLeft' ? -1 : 1))); render(); } }
    if (e.code === 'Delete' || e.code === 'Backspace') { if (M.aba === 'sch' && M.selNo != null) { retirarNo(M.selNo); return; } if (M.sel && (M.sel.comp || M.sel.fio)) retirar(M.sel); else if (M.sel && M.sel.placa) retirarPlaca(M.sel.placa); }
  }
  function girarSel() { const k = M.sel.comp, r0 = k.rot || 0; k.rot = (r0 + 1) & 3; const v = CK().validar(M.circ, k, k.id); if (!v.ok) { k.rot = r0; aviso('✋ Girado não cabe: ' + v.motivo); } else { M.est = {}; gravarLogo(); } }
  function retirar(s) { const id = s.comp ? s.comp.id : s.fio ? s.fio.id : null; if (!id) return; M.anim.push({ id, t: performance.now(), tipo: 'out', copia: clone(s.comp || s.fio), fio: !!s.fio }); if (s.comp) M.circ.comps = M.circ.comps.filter((k) => k.id !== id); else M.circ.fios = M.circ.fios.filter((f) => f.id !== id); M.sel = null; M.est = {}; simCache = null; gravarLogo(); render(); }
  function retirarPlaca(p) {
    if (placas().length < 2) { aviso('A área de trabalho precisa de pelo menos uma protoboard.'); return; }
    const usa = M.circ.comps.some((k) => (k.pb || placas()[0].id) === p.id) || M.circ.fios.some((f) => [f.a, f.b].some((q) => !q.term && !q.ext && (q.pb || placas()[0].id) === p.id));
    if (usa && !confirmar('Retirar a protoboard ' + p.id + ' com os componentes e fios dela?')) return;
    M.circ.comps = M.circ.comps.filter((k) => (k.pb || placas()[0].id) !== p.id); M.circ.fios = M.circ.fios.filter((f) => ![f.a, f.b].some((q) => !q.term && !q.ext && (q.pb || placas()[0].id) === p.id));
    M.circ.placas = placas().filter((q) => q !== p); M.sel = null; M.est = {}; gravarLogo(); render();
  }
  const novoId = (t) => { const pre = ({ resistor: 'R', led: 'D', diodo: 'D', diodo_ge: 'D', cap_ceramico: 'C', cap_poliester: 'C', cap_eletrolitico: 'C', indutor: 'L', npn: 'Q', pnp: 'Q', npn_ge: 'Q', pnp_ge: 'Q', ci555: 'U', ci7400: 'U', reg7805: 'U', botao: 'S', chave_hh: 'S', pot: 'RV', rele: 'K', motor: 'M', buzzer: 'BZ', servo: 'M', bateria9v: 'BT', w: 'w' })[t] || 'X'; let i = 1; const ids = new Set([...(M.circ.comps || []).map((k) => k.id), ...(M.circ.fios || []).map((f) => f.id)]); while (ids.has(pre + i)) i++; return pre + i; };
  let tAv = 0; function aviso(t) { M.msg = t; clearTimeout(tAv); tAv = setTimeout(() => { M.msg = null; render(); }, 2800); render(); }
  /** componente/fio sob o mouse (distância aos pinos/segmentos e ao corpo) */
  function pegar(mx, my) {
    const [x, y] = deTela(mx, my); let best = null, bd = 2.4;
    (M.circ.comps || []).forEach((k) => { const ps = CK().pinosDe(k).map(([c, r]) => posW(k.pb, c, r)); const cx = ps.reduce((s, p) => s + p[0], 0) / ps.length, cy = ps.reduce((s, p) => s + p[1], 0) / ps.length, cp = CORPO[k.tipo]; const raio = cp ? Math.max(cp[0], cp[1]) / 2 : 2; ps.concat([[cx, cy]]).forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - y) - (i === ps.length ? raio * 0.6 : 0); if (d < bd) { bd = d; best = { comp: k }; } }); });
    (M.circ.fios || []).forEach((f) => { const a = posP(f.a), b = f.b.ext ? [a[0] + 4, a[1] - 6] : posP(f.b); for (let t = 0; t <= 1; t += 0.05) { const d = Math.hypot(a[0] + (b[0] - a[0]) * t - x, a[1] + (b[1] - a[1]) * t - y); if (d < bd * 0.6) { bd = d / 0.6; best = { fio: f }; } } });
    return best;
  }

  // ═════════════════════════════════════ laço (simulação + animações) ═════════════════════════════════════
  function laco() { const t = performance.now(), dt = Math.min(0.05, (t - (M.t0 || t)) / 1000); M.t0 = t; if (!M.el) return;
    if (M.simulando && (M.circ.comps || []).length) { try { const cs = circSim(); M.simPref = cs.pref; M.pbPref = cs.pbPref; M.res = CK().avancar(cs.circ, M.est, dt || 0.016, 1e-3); (M.circ.comps || []).forEach((k) => { const r = resComp(k.id); if (r && r.queima && !k.queimado) { k.queimado = true; gravarLogo(); } }); } catch (e) { M.res = null; } } else if (!M.simulando) M.res = null;
    if (M.aba === 'pb') desenharPB(); else if (M.aba === 'p3d') quadro3D(); else if (M.aba === 'sch' && (!M._tSch || t - M._tSch > 33)) { M._tSch = t; desenharSCH(); }   /* [281ª] esquemático AO VIVO */
    if (!M._pd || t - M._pd > 250) { M._pd = t; painelDir(); }
    M.raf = requestAnimationFrame(laco); }
  function render() { if (!M.el) return; M.el.querySelectorAll('[data-aba]').forEach((b) => b.classList.toggle('on', b.dataset.aba === M.aba)); const bs = M.el.querySelector('[data-sim]'); if (bs) bs.textContent = M.simulando ? '⏸ Pausar simulação' : '▶ Simular'; paleta(); painelDir(); if (M.aba === 'pb') desenharPB(); else if (M.aba === 'sch') desenharSCH(); else if (M.aba === 'pcb') desenharPCB(); else iniciar3D(); }

  // ═════════════════════════════════════ paleta e painel lateral ═════════════════════════════════════
  function paleta() {
    const p = M.el.querySelector('.pal');
    if (M.aba === 'pcb') { p.innerHTML = '<div class="dica"><b>PCB</b><br>🖐 Mover: arraste o componente (grade 2,54 mm; colisão recusada).<br>✏️ Trilha: clique uma ilha, os vértices (45°/90°) e outra ilha do mesmo nó. Botão direito cancela.<br>Del retira a trilha selecionada.<br>Roda = zoom · botão do meio = mover a vista.</div><button data-pf="mover">🖐 Mover</button><button data-pf="trilha">✏️ Rotear trilha</button><button data-pf="camada">Camada: ' + (M.pcb.camada === 'top' ? 'de cima' : 'de baixo') + '</button><button data-pf="auto">↺ Reposicionar como na protoboard</button><label class="dica">Placa <select data-pplaca><option value="fenolite">Fenolite (face simples)</option><option value="fibra">Fibra de vidro FR-4 (dupla face)</option></select></label>';
      p.querySelectorAll('[data-pf]').forEach((b) => { b.classList.toggle('on', b.dataset.pf === M.pcb.ferr); b.addEventListener('click', () => { const f = b.dataset.pf; if (f === 'camada') { M.pcb.camada = M.pcb.camada === 'top' ? 'bot' : 'top'; } else if (f === 'auto') { M.circ.pcb = null; garantirPcb(); gravarLogo(); } else M.pcb.ferr = f; M.pcb.rota = null; render(); }); });
      const sp = p.querySelector('[data-pplaca]'); if (sp) { sp.value = (M.circ.pcb && M.circ.pcb.material) || 'fenolite'; sp.addEventListener('change', () => { garantirPcb(); M.circ.pcb.material = sp.value; gravarLogo(); render(); }); }
      return; }
    if (M.aba === 'sch') { p.innerHTML = '<div class="dica"><b>Esquemático (ao vivo)</b><br>• Clique num símbolo: seleciona (valor, cor, girar e retirar no painel à direita).<br>• Arraste o símbolo para reposicioná-lo.<br>• Arraste de um PINO até outro pino: cria a ligação (um fio na protoboard, em furos livres dos dois nós).<br>• Clique numa ligação e Del: retira os fios daquele nó.<br>• Roda = zoom · botão do meio = mover a vista.</div><button data-schauto>↺ Reorganizar os símbolos</button>';
      const b = p.querySelector('[data-schauto]'); if (b) b.addEventListener('click', () => { M.circ.sch = null; gravarLogo(); render(); }); return; }
    if (M.aba === 'p3d') { p.innerHTML = '<div class="dica"><b>PCB 3D</b><br>Arraste (botão esquerdo) para girar · roda = aproximar · botão do meio = mover a vista.<br>Mostra as partes condutoras: cobre das trilhas, ilhas com solda, pernas estanhadas, terminais e abas metálicas.</div>'; return; }
    p.innerHTML = '<div class="lin"><button data-f="sel" title="Selecionar e ARRASTAR componentes (e as placas, pela borda)">🖐 Selecionar</button><button data-f="fio">🔗 Fio</button><button data-f="medir">🧮 Multímetro</button></div>'
      + '<div class="lin"><button data-addpb="p830" title="Mais uma protoboard de 830 pontos na área de trabalho">➕ 830</button><button data-addpb="p400">➕ 400</button><button data-addpb="p170">➕ 170</button><button data-f="ext" title="Fio até outra protoboard do cenário">🌐 Ligar a outra</button></div>'
      + (M.ferr === 'fio' || M.ferr === 'ext' ? '<div class="lin">' + CORES_FIO.map((c) => '<span class="sw' + (c === M.fioCor ? ' on' : '') + '" data-cor="' + c + '" style="background:' + c + '"></span>').join('') + '</div>' + (M.ferr === 'fio' ? '<label class="lin dica"><input type="checkbox" data-flex' + (M.fioFlex ? ' checked' : '') + '> fio flexível (jumper) — senão rígido a 90°</label>' : '') : '')
      + '<div class="dica" style="margin-top:4px">Componentes (clique, depois clique na placa; R gira; [ ] vão; o fantasma mostra o tamanho real e os furos de cada pino):</div>'
      + PALETA.map(([t, r], i) => '<button data-p="' + i + '"' + (M.escolha && M.escolha === PALETA[i] ? ' class="on"' : '') + '>' + esc(r) + '</button>').join('');
    p.querySelectorAll('[data-f]').forEach((b) => { b.classList.toggle('on', b.dataset.f === M.ferr); b.addEventListener('click', () => { M.ferr = b.dataset.f; M.escolha = null; M.fioA = null; render(); }); });
    p.querySelectorAll('[data-addpb]').forEach((b) => b.addEventListener('click', () => novaPlaca(b.dataset.addpb)));
    p.querySelectorAll('[data-p]').forEach((b) => b.addEventListener('click', () => { M.escolha = PALETA[+b.dataset.p]; M.ferr = 'colocar'; M.vaoG = null; M.giro = 0; render(); }));
    p.querySelectorAll('[data-cor]').forEach((b) => b.addEventListener('click', () => { M.fioCor = b.dataset.cor; render(); }));
    const fx = p.querySelector('[data-flex]'); if (fx) fx.addEventListener('change', () => { M.fioFlex = fx.checked; });
  }
  function outrasProtoboards() { const mp = mapaAtual(); return ((mp && mp.objects) || []).filter((o) => o.tipo === 'protoboard' && M.o && o.id !== M.o.id); }
  function painelDir() {
    const d = M.el && M.el.querySelector('.dir'); if (!d) return; if (d.contains(document.activeElement) && /input|select/i.test(document.activeElement.tagName)) return;
    const F = M.circ.fonte, r = M.res, fmt = CK().fmt;
    let h = '<div><b>🔋 Fonte de bancada</b></div><div class="lin"><label>V <input type="number" data-fv step="0.1" min="0" max="30" value="' + F.v + '" style="width:70px"></label><label>Ilim (A) <input type="number" data-fi step="0.05" min="0.01" max="5" value="' + F.ilim + '" style="width:60px"></label></div><label class="lin"><input type="checkbox" data-fl' + (F.ligada !== false ? ' checked' : '') + '> ligada</label>'
      + '<div class="dica">Display: <b class="ok">' + fmt(+F.v, 'V') + '</b> · <b class="ok">' + (r && r.fontesI ? fmt(Math.abs(r.fontesI[M.simPref ? 'F' : 'F'] || r.fonteI || 0), 'A') : '—') + '</b>' + (M.simPref ? ' · <span class="ok">simulando junto com as protoboards ligadas no cenário</span>' : '') + '</div>';
    if (M.ferr === 'ext') {
      const outras = outrasProtoboards(), d0 = M.extDest || {};
      h += '<fieldset><legend>🌐 Fio até outra protoboard do cenário</legend>' + (outras.length ? '<label class="lin">Protoboard <select data-exo>' + outras.map((o) => '<option value="' + o.id + '"' + (o.id === d0.obj ? ' selected' : '') + '>' + esc(o.nome || o.id) + ' (' + Math.round(Math.hypot((o.x || 0) - (M.o.x || 0), (o.y || 0) - (M.o.y || 0)) * 100) + ' cm)</option>').join('') + '</select></label><label class="lin">Furo de destino <input type="text" data-exf placeholder="ex.: a12, j30, +5 (trilho)" value="' + esc(d0.txt || '') + '" style="width:120px"></label><div class="dica">Depois clique o furo de saída nesta protoboard. Linhas: a–j; trilhos: +5 / -5 (de cima), +b5 / -b5 (de baixo).</div>' : '<div class="dica">Não há outra protoboard no cenário. Coloque mais uma (catálogo › Eletrônica) e volte aqui.</div>') + '</fieldset>';
    }
    if (M.medA) { let v = null; if (M.medB && r) try { v = vDoFuro(M.medA) - vDoFuro(M.medB); } catch (e) { v = null; } h += '<div><b>🧮 Multímetro (V⎓)</b></div><div style="font:bold 22px monospace;background:#b7c4a8;color:#111;padding:4px 8px;border-radius:4px;text-align:right">' + (v == null ? '- - -' : v.toFixed(3) + ' V') + '</div><div class="dica">Ponta vermelha: ' + rot(M.medA) + (M.medB ? ' · preta: ' + rot(M.medB) : ' · clique o 2º ponto') + '</div>'; }
    if (M.sel && M.sel.comp) { const k = M.sel.comp, L = CK().LIB[k.tipo], rr = resComp(k.id);
      h += '<div><b>' + esc(k.id) + ' — ' + esc(L.rot) + '</b></div>';
      if (L.valor != null && L.sim !== 'V' || k.tipo === 'bateria9v') h += '<label class="lin">Valor (' + L.un + (k.tipo === 'bateria9v' ? 'V' : '') + ') <input data-val type="text" value="' + (k.valor != null ? k.valor : L.valor) + '" style="width:110px"></label><div class="dica">' + (k.tipo === 'resistor' ? 'Código de cores: ' + CK().codigoCores(+k.valor || L.valor).map((c) => '<span class="sw" style="background:' + c + ';width:12px;height:12px"></span>').join('') : '') + ' Aceita 4k7, 10k, 100n, 47u…</div>';
      if (k.tipo === 'led') h += '<label class="lin">Cor <select data-ledc>' + Object.keys(CK().LEDS).map((c) => '<option' + (c === (k.cor || 'vermelho') ? ' selected' : '') + '>' + c + '</option>').join('') + '</select></label>' + (k.queimado ? '<div class="av">🔥 Queimado — <button data-novo>trocar por um novo</button></div>' : '');
      if (k.tipo === 'pot') h += '<label class="lin">Cursor <input type="range" data-pos min="0" max="1" step="0.01" value="' + (k.pos == null ? 0.5 : k.pos) + '"></label>';
      if (k.tipo === 'chave_hh') h += '<button data-hh>Alternar a chave (posição ' + (k.pos ? 2 : 1) + ')</button>';
      if (k.tipo === 'botao') h += '<button data-bt>' + (k.fechado ? 'Soltar' : 'Manter apertado') + '</button>';
      if (rr) { const parts = []; if (rr.queda != null) parts.push('queda de tensão = ' + fmt(rr.queda, 'V')); if (rr.i != null) parts.push('i = ' + fmt(rr.i, 'A')); if (rr.p != null) parts.push('P = ' + fmt(rr.p, 'W')); if (rr.vbe != null) parts.push('Vbe = ' + fmt(rr.vbe, 'V')); if (rr.vce != null) parts.push('Vce = ' + fmt(rr.vce, 'V')); if (rr.brilho != null) parts.push('brilho ' + Math.round(rr.brilho * 100) + '%'); if (rr.entradas) parts.push('entradas: ' + Object.keys(rr.entradas).map((q) => q + '=' + rr.entradas[q]).join(' ')); h += '<div class="dica">' + parts.join(' · ') + '</div>'; }
      h += '<div class="dica">Pinos: ' + CK().pinosDe(k).map(([c, rw], i) => (L.pinos[i] || i + 1) + '→' + (placas().length > 1 ? (k.pb || placas()[0].id) + ' ' : '') + CK().linhaRotulo(rw) + c).join(', ') + '</div><div class="lin"><button data-giro>⟳ Girar (R)</button><button data-del>🗑 Retirar (Del)</button></div>';
    } else if (M.sel && M.sel.fio) h += '<div><b>Fio ' + esc(M.sel.fio.id) + '</b> (' + (M.sel.fio.flex ? 'flexível' : 'rígido') + (M.sel.fio.b.ext ? ', até outra protoboard' : '') + ')</div><div class="lin"><button data-flx>Trocar para ' + (M.sel.fio.flex ? 'rígido' : 'flexível') + '</button><button data-del>🗑 Retirar</button></div>';
    else if (M.sel && M.sel.placa) h += '<div><b>Protoboard ' + esc(M.sel.placa.id) + '</b> — ' + esc((CK().PLACAS[M.sel.placa.placa] || {}).rot || '') + '</div><div class="dica">Arraste pela borda (ou com Alt) para mover. Del retira a placa.</div><button data-delpb>🗑 Retirar esta protoboard</button>';
    const av = r ? r.avisos : []; h += '<div><b>Avisos</b></div>' + (av.length ? av.map((a) => '<div class="av">' + esc(a) + '</div>').join('') : '<div class="dica ok">' + (M.simulando ? 'Nenhum problema.' : 'Simulação pausada.') + '</div>');
    if (M.msg) h += '<div class="av">' + esc(M.msg) + '</div>';
    h += '<div class="dica">' + (M.circ.comps || []).length + ' componentes · ' + (M.circ.fios || []).length + ' fios · ' + placas().length + ' protoboard(s)</div><div class="dica">Botão: segure o clique (ou arraste para mover). Chave HH: clique 2× (selecionada). Potenciômetro: roda com ele selecionado. Arraste qualquer componente para mover (só solta se couber). Roda = zoom · botão do meio = mover a vista.</div>';
    d.innerHTML = h;
    const q = (s) => d.querySelector(s);
    const up = () => { F.v = Math.max(0, +q('[data-fv]').value || 0); F.ilim = Math.max(0.01, +q('[data-fi]').value || 0.5); F.ligada = q('[data-fl]').checked; M.est = {}; gravarLogo(); };
    ['[data-fv]', '[data-fi]', '[data-fl]'].forEach((s) => { const e = q(s); if (e) e.addEventListener('change', up); });
    const exo = q('[data-exo]'), exf = q('[data-exf]');
    const atualizaExt = () => { if (!exo || !exf) return; const o = outrasProtoboards().find((x) => x.id === exo.value); const f = lerFuro(exf.value); if (!o || !f) { M.extDest = null; return; } const c2 = o.circuito || {}, pb = CK().placasDe(c2)[0]; if (!CK().existeFuro(pb.placa, f.c, f.r)) { aviso('Esse furo não existe na protoboard de destino.'); M.extDest = null; return; } M.extDest = { obj: o.id, pb: pb.id, c: f.c, r: f.r, txt: exf.value, nome: o.nome || o.id }; };
    if (exo) exo.addEventListener('change', atualizaExt); if (exf) exf.addEventListener('change', atualizaExt);
    const k = M.sel && M.sel.comp;
    if (k) { const vv = q('[data-val]'); if (vv) vv.addEventListener('change', () => { const n = valorDe(vv.value); if (n != null && n > 0) { k.valor = n; M.est = {}; gravarLogo(); render(); } });
      const lc = q('[data-ledc]'); if (lc) lc.addEventListener('change', () => { k.cor = lc.value; gravarLogo(); render(); }); const nv = q('[data-novo]'); if (nv) nv.addEventListener('click', () => { k.queimado = false; gravarLogo(); render(); });
      const ps = q('[data-pos]'); if (ps) ps.addEventListener('input', () => { k.pos = +ps.value; gravarLogo(); }); const hh = q('[data-hh]'); if (hh) hh.addEventListener('click', () => { k.pos = k.pos ? 0 : 1; gravarLogo(); render(); });
      const bt = q('[data-bt]'); if (bt) bt.addEventListener('click', () => { k.fechado = !k.fechado; M.est.x = null; render(); });
      const gi = q('[data-giro]'); if (gi) gi.addEventListener('click', () => { girarSel(); render(); }); }
    const dl = q('[data-del]'); if (dl) dl.addEventListener('click', () => retirar(M.sel)); const fl = q('[data-flx]'); if (fl) fl.addEventListener('click', () => { M.sel.fio.flex = !M.sel.fio.flex; gravarLogo(); render(); });
    const dp = q('[data-delpb]'); if (dp) dp.addEventListener('click', () => retirarPlaca(M.sel.placa));
  }
  /** "a12" → { c: 12, r: 0 }; "+5" / "-5" = trilhos de cima; "+b5" / "-b5" = de baixo */
  function lerFuro(t) { t = String(t || '').trim().toLowerCase(); let m = t.match(/^([a-j])\s*(\d+)$/); if (m) { const i = 'abcdefghij'.indexOf(m[1]); return { r: i <= 4 ? i : i + 2, c: +m[2] }; } m = t.match(/^([+-])(b?)\s*(\d+)$/); if (m) return { c: +m[3], r: m[2] ? (m[1] === '+' ? 13 : 14) : (m[1] === '+' ? -2 : -3) }; return null; }
  function valorDe(s) { s = String(s).trim().replace(',', '.'); const m = s.match(/^([\d.]+)\s*([pnuµmkKMG]?)(\d*)/); if (!m) return null; const mul = { p: 1e-12, n: 1e-9, u: 1e-6, 'µ': 1e-6, m: 1e-3, k: 1e3, K: 1e3, M: 1e6, G: 1e9, '': 1 }[m[2]]; let v = parseFloat(m[1]); if (m[3]) v = parseFloat(m[1] + '.' + m[3]); return v * mul; }

  // ═════════════════════════════════════ desenho: PROTOBOARD ═════════════════════════════════════
  function desenharPlaca(g, p) {
    const pl = p.placa, PL = CK().PLACAS[pl] || CK().PLACAS.p830, z = zPB(), ox = +p.x || 0, oy = +p.y || 0, [x0, y0] = tela(ox, oy), sel = M.sel && M.sel.placa === p;
    g.fillStyle = '#f4f4f0'; rr(g, x0, y0, PL.w * z, PL.h * z, 2 * z); g.fill(); if (sel) { g.strokeStyle = '#fde047'; g.lineWidth = 3; g.stroke(); }
    const pe = CK().posFuro(pl, 1, 4), pf = CK().posFuro(pl, 1, 7); g.fillStyle = '#dcdcd5'; g.fillRect(x0, y0 + (pe.y + 1.4) * z, PL.w * z, (pf.y - pe.y - 2.8) * z);
    if (PL.trilhos) [[-3, '#1565c0', -1.6], [-2, '#d32f2f', 1.6], [13, '#d32f2f', -1.6], [14, '#1565c0', 1.6]].forEach(([r, cor, dy]) => { const q = CK().posFuro(pl, 1, r); g.fillStyle = cor; g.fillRect(x0 + 3 * z, y0 + (q.y + dy) * z - 1, (PL.w - 6) * z, 2); });
    const nodoH = M.hover && !M.hover.term ? CK().noDe(M.hover.pb, M.hover.c, M.hover.r) : null;
    CK().furos(pl).forEach(([c, r]) => { const q = CK().posFuro(pl, c, r), [sx, sy] = tela(ox + q.x, oy + q.y); const hl = nodoH && CK().noDe(p.id, c, r) === nodoH; g.fillStyle = hl ? '#22c55e' : '#3f3f3f'; g.fillRect(sx - 0.55 * z, sy - 0.55 * z, 1.1 * z, 1.1 * z); });
    g.fillStyle = '#64748b'; g.font = Math.max(9, 1.6 * z) + 'px system-ui'; g.textAlign = 'center'; for (let c = 1; c <= PL.cols; c += (c === 1 ? 4 : 5)) { const q = CK().posFuro(pl, c, 0), [sx, sy] = tela(ox + q.x, oy + q.y - 2.2); g.fillText(String(c), sx, sy); }
    for (let r = 0; r <= 11; r++) { if (r === 5 || r === 6) continue; const q = CK().posFuro(pl, 1, r), [sx, sy] = tela(ox + q.x - 2.6, oy + q.y + 0.6); g.fillText(CK().linhaRotulo(r), sx, sy); }
    if (placas().length > 1) { g.fillStyle = '#0f172a'; g.font = 'bold ' + Math.max(10, 2.4 * z) + 'px system-ui'; g.textAlign = 'right'; const [sx, sy] = tela(ox + PL.w - 2, oy + 3.2); g.fillText(p.id, sx, sy); }
  }
  function desenharPB() {
    const cv = M.cv, g = cv.getContext('2d'), C = M.circ, z = zPB(), agora = performance.now(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0f172a'; g.fillRect(0, 0, cv.width, cv.height);
    placas().forEach((p) => desenharPlaca(g, p));
    /* bornes da fonte */
    g.font = Math.max(9, 1.6 * z) + 'px system-ui'; g.textAlign = 'center';
    Object.keys(TERM).forEach((t) => { const [tx, ty] = termPos(t), [sx, sy] = tela(tx, ty); g.fillStyle = t === 'F+' ? '#d32f2f' : '#111'; g.beginPath(); g.arc(sx, sy, 2.4 * z, 0, 7); g.fill(); g.strokeStyle = '#cbd5e1'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#e5e7eb'; g.fillText(t === 'F+' ? '+' + CK().fmt(C.fonte.v, 'V') : 'GND', sx, sy - 3.4 * z); });
    (C.fios || []).forEach((f) => desenharFio(g, f, M.sel && M.sel.fio === f));
    const ghost = M.ferr === 'colocar' && M.escolha ? ghostEm(M.hover) : null;
    (C.comps || []).forEach((k) => { const an = M.anim.find((a) => a.id === k.id && a.tipo === 'in'); let lift = 0; if (an) { const t = (agora - an.t) / 220; if (t >= 1) M.anim.splice(M.anim.indexOf(an), 1); else lift = (1 - t) * (1 - t) * 6; } const arrastando = M.arr && M.arr.comp === k && M.arr.movido; if (arrastando) { const v = CK().validar(C, k, k.id); desenharComp(g, k, { lift: 1.5, ghost: v.ok ? '#22c55e' : '#ef4444' }); rotulosPinos(g, k, v); } else desenharComp(g, k, { lift, sel: M.sel && M.sel.comp === k }); });
    M.anim.filter((a) => a.tipo === 'out').forEach((a) => { const t = (agora - a.t) / 300; if (t >= 1) { M.anim.splice(M.anim.indexOf(a), 1); return; } g.globalAlpha = 1 - t; if (a.fio) desenharFio(g, a.copia, false, -t * 8); else desenharComp(g, a.copia, { lift: t * 10 }); g.globalAlpha = 1; });
    if (ghost) { const v = CK().validar(C, ghost); g.globalAlpha = 0.8; desenharComp(g, ghost, { lift: 1.5, ghost: v.ok ? '#22c55e' : '#ef4444' }); g.globalAlpha = 1; rotulosPinos(g, ghost, v); }
    if ((M.ferr === 'fio') && M.fioA && M.mouse) { const a = posP(M.fioA), [ax, ay] = tela(a[0], a[1]); g.strokeStyle = M.fioCor; g.lineWidth = 0.8 * z; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(ax, ay); g.lineTo(M.mouse[0], M.mouse[1]); g.stroke(); g.setLineDash([]); }
    if (M.medA) { [[M.medA, '#d32f2f'], [M.medB, '#111']].forEach(([p, cor]) => { if (!p) return; const q = posP(p), [sx, sy] = tela(q[0], q[1]); g.fillStyle = cor; g.beginPath(); g.moveTo(sx, sy); g.lineTo(sx - 2 * z, sy - 8 * z); g.lineTo(sx + 2 * z, sy - 8 * z); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 1; g.stroke(); }); }
    if (M.hover && M.mouse && !ghost) { const t = M.hover.term ? 'borne ' + M.hover.term : rot(M.hover) + ' · nó ' + CK().noDe(M.hover.pb, M.hover.c, M.hover.r) + (M.res ? ' · ' + vDoFuro(M.hover).toFixed(2) + ' V' : ''); etiqueta(g, t, M.mouse[0] + 12, M.mouse[1] + 12); }
    g.fillStyle = '#64748b'; g.font = '11px system-ui'; g.textAlign = 'left'; g.fillText('Roda = zoom · botão do meio = mover a vista · ⛶ Enquadrar volta ao início', 10, cv.height - 8);
  }
  function etiqueta(g, t, x, y, cor) { g.font = '12px system-ui'; const w = g.measureText(t).width + 12; g.fillStyle = 'rgba(15,23,42,.88)'; g.fillRect(x, y, w, 20); g.fillStyle = cor || '#e5e7eb'; g.textAlign = 'left'; g.fillText(t, x + 6, y + 14); }
  /** [281ª] fantasma: o furo de CADA pino ("1 → a10") + o tamanho real do componente */
  function rotulosPinos(g, k, v) {
    const L = CK().LIB[k.tipo], z = zPB(), ps = v.pinos || CK().pinosDe(k), pl = PLd(k.pb).p.placa;
    ps.forEach(([c, r], i) => { const [x, y] = posW(k.pb, c, r), [sx, sy] = tela(x, y), existe = CK().existeFuro(pl, c, r); g.strokeStyle = existe ? (v.ok ? '#22c55e' : '#ef4444') : '#ef4444'; g.lineWidth = 2; g.strokeRect(sx - 0.9 * z, sy - 0.9 * z, 1.8 * z, 1.8 * z);
      const txt = (L.pinos[i] || i + 1) + ' → ' + (existe ? CK().linhaRotulo(r) + c : 'fora'); g.font = 'bold ' + Math.max(10, 1.5 * z) + 'px system-ui'; const w = g.measureText(txt).width + 6, ex = sx + 1.2 * z, ey = sy - (i % 2 ? -2.6 : 2.0) * z; g.fillStyle = 'rgba(15,23,42,.85)'; g.fillRect(ex, ey - Math.max(10, 1.5 * z), w, Math.max(12, 1.9 * z)); g.fillStyle = existe ? '#bbf7d0' : '#fecaca'; g.textAlign = 'left'; g.fillText(txt, ex + 3, ey); });
    const cp = CORPO[k.tipo], vao = L.vao ? (k.vao || 4) : null, info = L.rot + (cp ? ' — ' + cp[2] + ' (' + cp[0].toString().replace('.', ',') + ' × ' + cp[1].toString().replace('.', ',') + ' mm)' : '') + (vao ? ' · vão ' + vao + ' furos = ' + (vao * 2.54).toFixed(2).replace('.', ',') + ' mm' : '') + ' · ' + ps.length + ' pinos';
    const [mx, my] = M.mouse || [0, 0]; etiqueta(g, info, mx + 14, my - 56, '#fde68a'); if (!v.ok) etiqueta(g, '✋ ' + v.motivo, mx + 14, my - 34, '#fca5a5');   /* [281ª] acima dos rótulos dos pinos (o 1º ficava por baixo) */
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function desenharFio(g, f, sel, dy) {
    const z = zPB(), a = posP(f.a); let b;
    if (f.b.ext) { const [ax, ay] = tela(a[0], a[1]); g.strokeStyle = sel ? '#fde047' : f.cor || '#f57c00'; g.lineWidth = 0.75 * z; g.beginPath(); g.moveTo(ax, ay); g.quadraticCurveTo(ax + 2 * z, ay - 6 * z, ax + 6 * z, ay - 9 * z); g.stroke(); const o = outrasProtoboards().find((x) => x.id === f.b.ext); etiqueta(g, '🌐 → ' + ((o && (o.nome || o.id)) || f.b.ext) + ' ' + CK().linhaRotulo(f.b.r) + f.b.c, ax + 6 * z, ay - 9 * z - 10, '#fdba74'); return; }
    b = posP(f.b); const [ax, ay] = tela(a[0], a[1] + (dy || 0)), [bx, by] = tela(b[0], b[1] + (dy || 0));
    g.lineCap = 'round'; g.lineJoin = 'round'; g.strokeStyle = sel ? '#fde047' : f.cor || '#1565c0'; g.lineWidth = (sel ? 1.1 : 0.75) * z; g.beginPath(); g.moveTo(ax, ay);
    if (f.flex) { const mx = (ax + bx) / 2, my = (ay + by) / 2 - Math.hypot(bx - ax, by - ay) * 0.25; g.quadraticCurveTo(mx, my, bx, by); } else { g.lineTo(bx, ay); g.lineTo(bx, by); }
    g.stroke(); g.fillStyle = '#9ca3af'; [[ax, ay], [bx, by]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, 0.45 * z, 0, 7); g.fill(); });
  }
  /** componente visto de cima (mm → tela), no tamanho real */
  function desenharComp(g, k, o) {
    const L = CK().LIB[k.tipo]; if (!L) return; const z = zPB(), pins = CK().pinosDe(k).map(([c, r]) => { const p = posW(k.pb, c, r); return tela(p[0], p[1] - (o.lift || 0)); });
    const r = resComp(k.id), cx = pins.reduce((s, p) => s + p[0], 0) / pins.length, cy = pins.reduce((s, p) => s + p[1], 0) / pins.length, ang = Math.atan2(pins[pins.length - 1][1] - pins[0][1], pins[pins.length - 1][0] - pins[0][0]);
    g.save(); if (o.lift) { g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = o.lift * 2; g.shadowOffsetY = o.lift * 1.5; }
    g.strokeStyle = '#b0b6bc'; g.lineWidth = 0.35 * z;
    const pernas = () => pins.forEach((p) => { g.beginPath(); g.moveTo(cx, cy); g.lineTo(p[0], p[1]); g.stroke(); });
    const corpo = (w, h, cor, rd) => { g.translate(cx, cy); g.rotate(ang); g.fillStyle = o.ghost || cor; rr(g, -w / 2 * z, -h / 2 * z, w * z, h * z, (rd || 0.5) * z); g.fill(); };
    if (k.tipo === 'resistor') { pernas(); corpo(6.3, 2.3, '#d9c7a0', 1.1); if (!o.ghost) CK().codigoCores(+k.valor || L.valor).concat(['#c9a24a']).forEach((c, i) => { g.fillStyle = c; g.fillRect((-2.2 + i * 1.2 + (i === 3 ? 0.6 : 0)) * z, -1.15 * z, 0.55 * z, 2.3 * z); }); }
    else if (k.tipo === 'led') { const cor = (CK().LEDS[k.cor || 'vermelho'] || {}).cor || '#f00', b = r ? Math.min(1.2, r.brilho || 0) : 0; pernas(); g.translate(cx, cy); if (b > 0.02 && !k.queimado) { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 9 * z * Math.sqrt(b)); gr.addColorStop(0, cor); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.globalAlpha = Math.min(1, 0.4 + b); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 9 * z * Math.sqrt(b), 0, 7); g.fill(); g.globalAlpha = 1; } g.fillStyle = o.ghost || (k.queimado ? '#3f3f3f' : cor); g.globalAlpha = o.ghost ? 0.8 : b > 0.02 ? 1 : 0.65; g.beginPath(); g.arc(0, 0, 2.9 * z, 0, 7); g.fill(); g.globalAlpha = 1; g.strokeStyle = '#ffffff88'; g.lineWidth = 1; g.beginPath(); g.arc(-0.6 * z, -0.6 * z, 1.2 * z, 3.4, 5); g.stroke(); g.fillStyle = '#ffffffcc'; g.fillRect(2.4 * z, -2.4 * z, 0.5 * z, 4.8 * z); }
    else if (k.tipo === 'cap_eletrolitico') { pernas(); g.translate(cx, cy); g.fillStyle = o.ghost || '#1e3a8a'; g.beginPath(); g.arc(0, 0, 3.15 * z, 0, 7); g.fill(); g.fillStyle = '#cbd5e1'; g.beginPath(); g.arc(0, 0, 3.15 * z, ang - 0.6, ang + 0.6); g.lineTo(0, 0); g.fill(); g.fillStyle = '#fff'; g.font = 'bold ' + 2 * z + 'px system-ui'; g.textAlign = 'center'; g.fillText('+', Math.cos(ang + Math.PI) * 1.6 * z, Math.sin(ang + Math.PI) * 1.6 * z + 0.7 * z); }
    else if (k.tipo === 'cap_ceramico') { pernas(); corpo(4.5, 2, '#e07a1a', 1); }
    else if (k.tipo === 'cap_poliester') { pernas(); corpo(7.2, 3.5, '#c62828', 0.6); }
    else if (k.tipo === 'diodo' || k.tipo === 'indutor' || k.tipo === 'diodo_ge') { pernas(); corpo(k.tipo === 'diodo_ge' ? 4 : 5.2, k.tipo === 'diodo_ge' ? 1.9 : 2.4, k.tipo === 'diodo' ? '#1b1b1b' : k.tipo === 'diodo_ge' ? '#c2410c' : '#2e7d32', 1.1); if (k.tipo !== 'indutor') { g.fillStyle = '#d0d4d8'; g.fillRect(1.3 * z, -1.2 * z, 0.7 * z, 2.4 * z); } }
    else if (L.dip) { const xs = pins.map((p) => p[0]), ys = pins.map((p) => p[1]); g.fillStyle = o.ghost || '#1b1b1b'; const w = Math.max(...xs) - Math.min(...xs) + 2.2 * z, h = Math.max(...ys) - Math.min(...ys) - 1.5 * z; rr(g, Math.min(...xs) - 1.1 * z, Math.min(...ys) + 0.75 * z, w, h, 0.5 * z); g.fill(); pins.forEach((p) => { g.fillStyle = '#c0c4c8'; g.fillRect(p[0] - 0.4 * z, p[1] - 0.8 * z, 0.8 * z, 1.6 * z); }); g.fillStyle = '#e5e7eb'; g.font = 'bold ' + 1.8 * z + 'px system-ui'; g.textAlign = 'center'; g.fillText(k.tipo === 'ci555' ? 'NE555' : '74HC00', (Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2 + 0.6 * z); g.fillStyle = '#4b5563'; g.beginPath(); g.arc(pins[0][0] + 0.6 * z, pins[0][1] - 2.2 * z, 0.6 * z, 0, 7); g.fill(); if (r && r.saida != null) { g.fillStyle = r.saida ? '#22c55e' : '#64748b'; g.beginPath(); g.arc(pins[2][0], pins[2][1] - 2.2 * z, 0.5 * z, 0, 7); g.fill(); } }
    else if (k.tipo === 'npn' || k.tipo === 'pnp' || k.tipo === 'reg7805') { pernas(); g.translate(cx, cy); g.rotate(ang); g.fillStyle = o.ghost || '#1b1b1b'; if (k.tipo === 'reg7805') { g.fillRect(-5 * z, -2.3 * z, 10 * z, 4.6 * z); g.fillStyle = '#c0c4c8'; g.fillRect(-5 * z, -2.3 * z, 10 * z, 1.2 * z); } else { g.beginPath(); g.arc(0, 0, 2.4 * z, Math.PI, 0); g.lineTo(2.4 * z, 0.9 * z); g.lineTo(-2.4 * z, 0.9 * z); g.fill(); } g.fillStyle = '#e5e7eb'; g.font = 1.2 * z + 'px system-ui'; g.textAlign = 'center'; g.fillText(k.tipo === 'npn' ? 'BC548' : k.tipo === 'pnp' ? 'BC558' : '7805', 0, 0.3 * z); }
    else if (k.tipo === 'npn_ge' || k.tipo === 'pnp_ge') { pernas(); g.translate(cx, cy); g.fillStyle = o.ghost || '#9ca3af'; g.beginPath(); g.arc(0, 0, 3.5 * z, 0, 7); g.fill(); g.strokeStyle = '#4b5563'; g.lineWidth = 1; g.stroke(); g.fillStyle = '#111'; g.font = 'bold ' + 1.3 * z + 'px system-ui'; g.textAlign = 'center'; g.fillText(k.tipo === 'npn_ge' ? 'AC127' : 'AC128', 0, 0.4 * z); g.fillStyle = '#d32f2f'; g.beginPath(); g.arc(pins[0][0] - cx, pins[0][1] - cy - 3 * z, 0.5 * z, 0, 7); g.fill(); }
    else if (k.tipo === 'botao') { pernas(); corpo(6, 6, '#1b1b1b', 0.6); g.fillStyle = k.fechado ? '#22c55e' : '#334155'; g.beginPath(); g.arc(0, 0, 1.8 * z, 0, 7); g.fill(); }
    else if (k.tipo === 'chave_hh') { pernas(); corpo(8.6, 3.5, '#b8bec4', 0.4); g.fillStyle = '#111'; g.fillRect((k.pos ? 0.4 : -2.4) * z, -1 * z, 2 * z, 2 * z); }
    else if (k.tipo === 'pot') { pernas(); g.translate(cx, cy - 4 * z); g.fillStyle = o.ghost || '#1565c0'; g.beginPath(); g.arc(0, 0, 4.75 * z, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; const a = -2.4 + (k.pos == null ? 0.5 : k.pos) * 4.8; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - Math.PI / 2) * 3 * z, Math.sin(a - Math.PI / 2) * 3 * z); g.stroke(); }
    else if (k.tipo === 'rele') { const xs = pins.map((p) => p[0]), ys = pins.map((p) => p[1]); g.fillStyle = o.ghost || '#1565c0'; g.fillRect(Math.min(...xs) - 2 * z, Math.min(...ys) - 2 * z, Math.max(...xs) - Math.min(...xs) + 4 * z, Math.max(...ys) - Math.min(...ys) + 4 * z); g.fillStyle = '#fff'; g.font = 1.4 * z + 'px system-ui'; g.textAlign = 'center'; g.fillText('SRD-05VDC' + (r && r.ligado ? ' ●' : ''), cx, cy); }
    else if (k.tipo === 'bateria9v') { pernas(); g.translate(cx - 14 * z, cy + 8 * z); g.fillStyle = '#1b1b1b'; g.fillRect(-13 * z, -8 * z, 26 * z, 16 * z); g.fillStyle = '#f2b705'; g.font = 'bold ' + 4 * z + 'px system-ui'; g.textAlign = 'center'; g.fillText('9V', 0, 1.5 * z); }
    else { pernas(); g.translate(cx, cy); g.fillStyle = o.ghost || (k.tipo === 'motor' ? '#9ca3af' : k.tipo === 'servo' ? '#1565c0' : '#111'); g.beginPath(); g.arc(0, 0, (k.tipo === 'buzzer' ? 6 : 4) * z, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = 1.6 * z + 'px system-ui'; g.textAlign = 'center'; if (k.tipo === 'motor' && r && r.giro) g.rotate(performance.now() / 1000 * 20 * r.giro); g.fillText(k.tipo === 'motor' ? 'M' : k.tipo === 'servo' ? 'SG90' : 'BZ', 0, 0.6 * z); }
    g.restore();
    if (o.sel) { g.strokeStyle = '#fde047'; g.lineWidth = 2; g.setLineDash([4, 3]); const xs = pins.map((p) => p[0]), ys = pins.map((p) => p[1]); g.strokeRect(Math.min(...xs) - 3 * z, Math.min(...ys) - 3 * z, Math.max(...xs) - Math.min(...xs) + 6 * z, Math.max(...ys) - Math.min(...ys) + 6 * z); g.setLineDash([]); }
    if (!o.ghost && z > 5) { g.fillStyle = '#334155'; g.font = '11px system-ui'; g.textAlign = 'center'; g.fillText(k.id + (L.un && (k.valor != null || L.valor != null) && L.sim !== 'V' ? ' ' + CK().fmt(+k.valor || L.valor, L.un) : '') + (r && r.queda != null && M.simulando ? ' (ΔV ' + CK().fmt(r.queda, 'V') + ')' : ''), cx, Math.max(...pins.map((p) => p[1])) + 3.6 * z); }
  }

  // ═════════════════════════════════════ ESQUEMÁTICO (ao vivo + edição) ═════════════════════════════════════
  const ST = () => M.v.sch;
  const schT = (x, y) => [ST().x + x * ST().z, ST().y + y * ST().z];
  const schDe = (sx, sy) => [(sx - ST().x) / ST().z, (sy - ST().y) / ST().z];
  /** posições (lógicas) dos símbolos: guardadas em circ.sch; os que faltam vêm da placa + repulsão */
  function layoutSch() {
    const C = M.circ, net = CK().netlist(C), cv = M.cv, guard = C.sch || (C.sch = {}), mm = {}, centros = {};
    net.comps.forEach(({ k }) => { const ps = CK().pinosDe(k).map(([c, r]) => posW(k.pb, c, r)); mm[k.id] = [ps.reduce((s, p) => s + p[0], 0) / ps.length, ps.reduce((s, p) => s + p[1], 0) / ps.length]; });
    const faltam = Object.keys(mm).filter((id) => !guard[id]);
    if (faltam.length) {
      const vs = Object.values(mm), x0 = Math.min(...vs.map((v) => v[0]), 0), x1 = Math.max(...vs.map((v) => v[0]), 1), y0 = Math.min(...vs.map((v) => v[1]), 0), y1 = Math.max(...vs.map((v) => v[1]), 1);
      const W = (cv.width / devicePixelRatio) || 900, H = (cv.height / devicePixelRatio) || 600, sxx = (W - 360) / Math.max(1, x1 - x0), syy = (H - 240) / Math.max(1, y1 - y0), sc = Math.min(sxx, syy * 3), scy = Math.min(syy, sc * 3);
      Object.keys(mm).forEach((id) => { centros[id] = guard[id] ? guard[id].slice() : [180 + (mm[id][0] - x0) * sc, 120 + (mm[id][1] - y0) * scy]; });
      const ids = Object.keys(centros); for (let it = 0; it < 120; it++) { let mexeu = false; for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) { const a = centros[ids[i]], b = centros[ids[j]], dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy) || 1; if (d < 130) { const f = (130 - d) / 2, ux = d > 1 ? dx / d : 1, uy = d > 1 ? dy / d : 0; if (!guard[ids[i]]) { a[0] -= ux * f; a[1] -= uy * f; } if (!guard[ids[j]]) { b[0] += ux * f; b[1] += uy * f; } mexeu = true; } } if (!mexeu) break; }
      faltam.forEach((id) => { guard[id] = [Math.round(centros[id][0]), Math.round(centros[id][1])]; });
    }
    Object.keys(guard).forEach((id) => { if (!mm[id]) delete guard[id]; });
    return { net, pos: guard };
  }
  function pinosSch(net, pos) {
    const pinPos = {}, lista = [];
    net.comps.forEach(({ k, L, nos }) => { const [X, Y] = pos[k.id] || [100, 100]; const n = nos.length;
      nos.forEach((no, i) => { let dx, dy; if (n === 2) { dx = (i ? 1 : -1) * 36; dy = 0; } else if (L.dip) { const meio = n / 2; dx = i < meio ? -50 : 50; dy = ((i < meio ? i : n - 1 - i) - (meio - 1) / 2) * 18; } else { dx = (i - (n - 1) / 2) * 26; dy = 34; } const p = [X + dx, Y + dy, k.id, i, no]; (pinPos[no] = pinPos[no] || []).push(p); lista.push(p); }); });
    return { pinPos, lista };
  }
  function desenharSCH() {
    const cv = M.cv, g = cv.getContext('2d'), C = M.circ; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, cv.width, cv.height);
    const { net, pos } = layoutSch(), { pinPos, lista } = pinosSch(net, pos); M._schPins = lista; M._schNet = net; M._schPinPos = pinPos;
    const s = ST().z * devicePixelRatio; g.setTransform(s, 0, 0, s, ST().x, ST().y);
    /* grade */
    const [gx0, gy0] = schDe(0, 0), [gx1, gy1] = schDe(cv.width, cv.height), dpr = devicePixelRatio; g.strokeStyle = '#e7e2d0'; g.lineWidth = 1 / s;
    for (let x = Math.floor(gx0 / dpr / 20) * 20; x < gx1 / dpr; x += 20) { g.beginPath(); g.moveTo(x, gy0 / dpr); g.lineTo(x, gy1 / dpr); g.stroke(); } for (let y = Math.floor(gy0 / dpr / 20) * 20; y < gy1 / dpr; y += 20) { g.beginPath(); g.moveTo(gx0 / dpr, y); g.lineTo(gx1 / dpr, y); g.stroke(); }
    /* ligações por nó (com a tensão do nó ao vivo e realce do nó selecionado) */
    const vNo = (no) => (M.res && M.res.net && M.simPref === '' && no < M.res.v.length ? M.res.v[no] : null);
    Object.keys(pinPos).forEach((noS) => { const no = +noS, ps = pinPos[noS], sel = M.selNo === no, v = vNo(no);
      g.strokeStyle = sel ? '#f59e0b' : v != null && v > 0.5 ? '#15803d' : '#0f5132'; g.lineWidth = sel ? 3.5 : 2;
      if (no === 0) { ps.forEach(([x, y]) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 16); g.stroke(); [14, 9, 4].forEach((w, i) => { g.beginPath(); g.moveTo(x - w, y + 16 + i * 4); g.lineTo(x + w, y + 16 + i * 4); g.stroke(); }); }); return; }
      if (no === net.fPos) ps.forEach(([x, y]) => { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 16); g.stroke(); g.beginPath(); g.moveTo(x - 10, y - 16); g.lineTo(x + 10, y - 16); g.stroke(); g.fillStyle = '#0f5132'; g.font = 'bold 12px system-ui'; g.textAlign = 'center'; g.fillText('+' + CK().fmt(C.fonte.v, 'V'), x, y - 22); });
      for (let i = 1; i < ps.length; i++) { const [x0, y0] = ps[0], [x1, y1] = ps[i]; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y0); g.lineTo(x1, y1); g.stroke(); }
      if (ps.length > 2) ps.forEach(([x, y]) => { g.fillStyle = g.strokeStyle; g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill(); });
      if (v != null && ps.length > 1 && no !== net.fPos) { g.fillStyle = '#0369a1'; g.font = '10px system-ui'; g.textAlign = 'left'; g.fillText(v.toFixed(2) + ' V', ps[0][0] + 4, ps[0][1] - 4); }
    });
    /* pinos (pontos de onde se arrasta uma nova ligação) */
    lista.forEach(([x, y]) => { g.fillStyle = '#7f1d1d'; g.beginPath(); g.arc(x, y, 2.6, 0, 7); g.fill(); });
    net.comps.forEach(({ k, L }) => simbolo(g, k, L, pos[k.id] || [100, 100], resComp(k.id), M.sel && M.sel.comp === k));
    if (M.schFio && M.mouse) { const [x, y] = M.schFio, [mx, my] = schDe(M.mouse[0], M.mouse[1]); g.strokeStyle = '#2563eb'; g.lineWidth = 2; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(x, y); g.lineTo(mx / dpr, my / dpr); g.stroke(); g.setLineDash([]); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#334155'; g.font = (12 * dpr) + 'px system-ui'; g.textAlign = 'left';
    g.fillText('Esquemático ao vivo (' + net.comps.length + ' componentes, ' + (net.n - 1) + ' nós). Terra = negativo da fonte. Arraste símbolos; arraste de pino a pino para ligar; clique numa ligação + Del para retirar.', 16 * dpr, cv.height - 14 * dpr);
    if (M.msg) { g.fillStyle = '#b91c1c'; g.fillText(M.msg, 16 * dpr, 22 * dpr); }
  }
  function simbolo(g, k, L, [X, Y], r, sel) {
    g.save(); g.translate(X, Y); if (sel) { g.fillStyle = 'rgba(253,224,71,.35)'; g.fillRect(-44, -30, 88, 66); }
    g.strokeStyle = '#7f1d1d'; g.fillStyle = '#7f1d1d'; g.lineWidth = 2; const s = L.sym, ln = (a, b, c, d) => { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); };
    if (s === 'R' || s === 'L' || s === 'M' || s === 'BZ') { ln(-36, 0, -18, 0); ln(18, 0, 36, 0); if (s === 'R') { g.beginPath(); g.moveTo(-18, 0); for (let i = 0; i < 6; i++) g.lineTo(-15 + i * 6, i % 2 ? 6 : -6); g.lineTo(18, 0); g.stroke(); } else if (s === 'L') { for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(-13.5 + i * 9, 0, 4.5, Math.PI, 0); g.stroke(); } } else { g.beginPath(); g.arc(0, 0, 14, 0, 7); g.stroke(); g.font = 'bold 13px system-ui'; g.textAlign = 'center'; g.fillText(s, 0, 5); } }
    else if (s === 'C' || s === 'CE') { ln(-36, 0, -4, 0); ln(4, 0, 36, 0); ln(-4, -12, -4, 12); if (s === 'CE') { g.beginPath(); g.arc(14, 0, 14, Math.PI * 0.78, Math.PI * 1.22); g.stroke(); g.font = '11px system-ui'; g.fillText('+', -14, -6); } else ln(4, -12, 4, 12); }
    else if (s === 'D' || s === 'LED') { ln(-36, 0, -8, 0); ln(8, 0, 36, 0); g.beginPath(); g.moveTo(-8, -9); g.lineTo(8, 0); g.lineTo(-8, 9); g.closePath(); if (s === 'LED' && r && r.brilho > 0.05) { g.fillStyle = (CK().LEDS[k.cor] || {}).cor || '#f00'; g.shadowColor = g.fillStyle; g.shadowBlur = 14 * Math.min(1, r.brilho); } g.fill(); g.shadowBlur = 0; g.fillStyle = '#7f1d1d'; ln(8, -9, 8, 9); if (s === 'LED') { ln(2, -12, 8, -20); ln(8, -12, 14, -20); } }
    else if (s === 'NPN' || s === 'PNP') { ln(-26, 34, -26, 18); ln(-26, 18, -10, 0); ln(0, 34, 0, 18); ln(0, 18, -10, 8); ln(26, 34, 26, 18); g.beginPath(); g.arc(0, 4, 18, 0, 7); g.stroke(); ln(-10, -10, -10, 14); ln(-10, 6, 26, 18); ln(-10, -2, -26, 18); g.font = '10px system-ui'; g.fillText('C B E' + (L.ge ? ' (Ge)' : ''), -12, 46); }
    else if (s === 'IC' || s === 'REG' || s === 'RELE' || s === 'SERVO') { const n = L.pinos.length, h = Math.max(40, (L.dip ? n / 2 : 2) * 18 + 10); g.strokeRect(-36, -h / 2, 72, h); g.font = 'bold 11px system-ui'; g.textAlign = 'center'; g.fillText(k.tipo === 'ci555' ? 'NE555' : k.tipo === 'ci7400' ? '74HC00' : k.tipo === 'reg7805' ? '7805' : k.tipo === 'rele' ? 'RELÉ' : 'SERVO', 0, 4); if (L.dip) { g.font = '8px system-ui'; L.pinos.forEach((p, i) => { const meio = n / 2, esq = i < meio, yy = ((esq ? i : n - 1 - i) - (meio - 1) / 2) * 18; ln(esq ? -50 : 36, yy, esq ? -36 : 50, yy); g.textAlign = esq ? 'left' : 'right'; const e = r && r.entradas && r.entradas[p]; g.fillStyle = e === 'flutuante' || e === 'indefinido' ? '#dc2626' : e === 1 ? '#15803d' : '#7f1d1d'; g.fillText(p + (e === 1 ? '=1' : e === 0 ? '=0' : e ? '?' : ''), esq ? -33 : 33, yy + 3); g.fillStyle = '#7f1d1d'; }); } }
    else if (s === 'SW' || s === 'SPDT' || s === 'POT') { ln(-36, 0, -12, 0); ln(12, 0, 36, 0); if (s === 'POT') { g.strokeRect(-12, -6, 24, 12); ln(0, 34, 0, 12); g.beginPath(); g.moveTo(0, 8); g.lineTo(-4, 14); g.lineTo(4, 14); g.fill(); } else { ln(-12, 0, 10, k.fechado ? 0 : -10); g.beginPath(); g.arc(-12, 0, 3, 0, 7); g.arc(12, 0, 3, 0, 7); g.stroke(); } }
    else if (s === 'BAT') { ln(-36, 0, -4, 0); ln(4, 0, 36, 0); ln(-4, -14, -4, 14); ln(4, -7, 4, 7); }
    g.font = '11px system-ui'; g.textAlign = 'center'; g.fillStyle = '#1e293b'; g.fillText(k.id + (L.un && L.sim !== 'V' ? ' ' + CK().fmt(+k.valor || L.valor, L.un) : ''), 0, -18);
    if (r && r.queda != null && M.simulando) { g.fillStyle = '#0369a1'; g.font = '10px system-ui'; g.fillText('ΔV ' + CK().fmt(r.queda, 'V') + ' · ' + CK().fmt(Math.abs(r.i || 0), 'A'), 0, 20); }
    g.restore();
  }
  function schLocal(mx, my) { const [x, y] = schDe(mx, my); return [x / devicePixelRatio, y / devicePixelRatio]; }
  function schPinoSob(x, y) { return (M._schPins || []).find((p) => Math.hypot(p[0] - x, p[1] - y) < 6) || null; }
  function schCompSob(x, y) { const pos = (M.circ.sch || {}); return (M.circ.comps || []).find((k) => { const p = pos[k.id]; return p && Math.abs(p[0] - x) < 34 && Math.abs(p[1] - y) < 26; }) || null; }
  function schNoSob(x, y) {
    const PP = M._schPinPos || {}; let melhor = null, bd = 5;
    Object.keys(PP).forEach((no) => { const ps = PP[no]; for (let i = 1; i < ps.length; i++) { const [x0, y0] = ps[0], [x1, y1] = ps[i]; [[x0, y0, x1, y0], [x1, y0, x1, y1]].forEach(([a, b, c, d]) => { const dd = distSeg(x, y, a, b, c, d); if (dd < bd) { bd = dd; melhor = +no; } }); } });
    return melhor;
  }
  function schBaixo(mx, my) {
    const [x, y] = schLocal(mx, my), pino = schPinoSob(x, y);
    if (pino) { M.schFio = [pino[0], pino[1], pino[2], pino[3], pino[4]]; return; }
    const k = schCompSob(x, y); if (k) { M.sel = { comp: k }; M.selNo = null; M.schArr = { k, dx: x - M.circ.sch[k.id][0], dy: y - M.circ.sch[k.id][1] }; painelDir(); return; }
    const no = schNoSob(x, y); M.selNo = no; M.sel = null; painelDir(); desenharSCH();
  }
  function schMover(mx, my) { if (M.schArr) { const [x, y] = schLocal(mx, my), k = M.schArr.k; M.circ.sch[k.id] = [Math.round((x - M.schArr.dx) / 10) * 10, Math.round((y - M.schArr.dy) / 10) * 10]; M.schArr.mov = true; } if (M.schArr || M.schFio) desenharSCH(); }
  function schCima() {
    if (M.schArr) { if (M.schArr.mov) gravarLogo(); M.schArr = null; desenharSCH(); return; }
    if (M.schFio && M.mouse) { const [x, y] = schLocal(M.mouse[0], M.mouse[1]), alvo = schPinoSob(x, y), a = M.schFio; M.schFio = null; if (alvo && (alvo[2] !== a[2] || alvo[3] !== a[3])) ligarPinos(a, alvo); desenharSCH(); }
  }
  /** [281ª] cria a ligação entre dois pinos do esquemático = um fio na protoboard em furos livres dos dois nós (tiras/trilhos) */
  function ligarPinos(pa, pb) {
    if (pa[4] === pb[4]) { aviso('Esses pinos já estão no mesmo nó.'); return; }
    const furoLivre = (compId, idx) => {
      const k = M.circ.comps.find((q) => q.id === compId); if (!k) return null; const [c, r] = CK().pinosDe(k)[idx], pb0 = k.pb || placas()[0].id, pl = PLd(pb0).p.placa, oc = CK().ocupados(M.circ), no = CK().noDe(pb0, c, r);
      return CK().furos(pl).map(([cc, rr2]) => ({ pb: pb0, c: cc, r: rr2 })).filter((h) => CK().noDe(h.pb, h.c, h.r) === no && !oc[h.pb + ':' + h.c + ',' + h.r]).sort((h1, h2) => Math.abs(h1.c - c) + Math.abs(h1.r - r) - Math.abs(h2.c - c) - Math.abs(h2.r - r))[0] || null;
    };
    const A = furoLivre(pa[2], pa[3]), B = furoLivre(pb[2], pb[3]); if (!A || !B) { aviso('✋ Sem furo livre na tira de um dos pinos — libere um furo na protoboard.'); return; }
    M.circ.fios.push({ id: novoId('w'), a: A, b: B, cor: M.fioCor, flex: true }); M.est = {}; gravarLogo(); aviso('🔗 Ligação criada: ' + pa[2] + ' ↔ ' + pb[2] + ' (fio ' + rot(A) + ' → ' + rot(B) + ')');
  }
  /** [281ª] retira os FIOS que formam o nó selecionado no esquemático (as tiras da protoboard não dá para "retirar") */
  function retirarNo(no) {
    const net = CK().netlist(M.circ), antes = M.circ.fios.length;
    M.circ.fios = M.circ.fios.filter((f) => { const p = !f.a.term && !f.a.ext ? f.a : !f.b.term && !f.b.ext ? f.b : null; if (!p) return true; try { return net.no(CK().noDe(p.pb || placas()[0].id, p.c, p.r)) !== no; } catch (e) { return true; } });
    const n = antes - M.circ.fios.length; M.selNo = null; M.est = {}; gravarLogo(); aviso(n ? '🗑 ' + n + ' fio(s) retirado(s) daquele nó.' : 'Esse nó é feito pela própria tira da protoboard (sem fios) — mova o componente na aba Protoboard.'); render();
  }

  // ═════════════════════════════════════ PCB (layout + roteamento manual) ═════════════════════════════════════
  const GR = 2.54, FOLGA = 0.3, LARG = 0.6;
  function garantirPcb() {
    if (M.circ.pcb && M.circ.pcb.pos) return; const ks = M.circ.comps || [], pos = {};
    const P0 = (k) => { const [c, r] = CK().pinosDe(k)[0], w = posW(k.pb, c, r); return [w[0] / GR, w[1] / GR]; };
    const c0 = Math.min(...ks.map((k) => P0(k)[0]), 99), r0 = Math.min(...ks.map((k) => Math.min(...CK().pinosDe(k).map(([c, r]) => posW(k.pb, c, r)[1] / GR))), 99);
    ks.forEach((k) => { const p = P0(k); pos[k.id] = { x: Math.round((p[0] - c0) * 1.8) * GR + 8, y: Math.round((p[1] - r0) * 1.8) * GR + 8 }; });
    const xs = Object.values(pos).map((p) => p.x), ys = Object.values(pos).map((p) => p.y);
    M.circ.pcb = { pos, trilhas: [], material: 'fenolite', w: Math.max(40, Math.max(0, ...xs) + 30), h: Math.max(30, Math.max(0, ...ys) + 20) };
  }
  function pads(k) { const p = (M.circ.pcb.pos || {})[k.id] || { x: 10, y: 10 }, ps = CK().pinosDe(Object.assign({}, k, { c: 0, r: 0 })); return ps.map(([dc, dr]) => [p.x + dc * GR, p.y + dr * GR]); }
  function pcbT() { const cv = M.cv, B = M.circ.pcb, s0 = Math.min((cv.width - 80) / B.w, (cv.height - 80) / B.h), s = s0 * M.v.pcb.z; return { s, ox: (cv.width - B.w * s) / 2 + M.v.pcb.x, oy: (cv.height - B.h * s) / 2 + M.v.pcb.y }; }
  function netsPcb() { const net = CK().netlist(M.circ), out = []; net.comps.forEach(({ k, nos }) => pads(k).forEach((p, i) => out.push({ x: p[0], y: p[1], no: nos[i], k: k.id, i }))); return { pads: out, net }; }
  function desenharPCB() {
    garantirPcb(); const cv = M.cv, g = cv.getContext('2d'), B = M.circ.pcb, { s, ox, oy } = pcbT(), T = (x, y) => [ox + x * s, oy + y * s]; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#0b1020'; g.fillRect(0, 0, cv.width, cv.height);
    g.fillStyle = B.material === 'fibra' ? '#1f5f33' : '#9a6a32'; const [bx, by] = T(0, 0); g.fillRect(bx, by, B.w * s, B.h * s);
    g.fillStyle = '#ffffff10'; for (let x = 0; x <= B.w; x += GR) for (let y = 0; y <= B.h; y += GR) { const [px, py] = T(x, y); g.fillRect(px - 1, py - 1, 2, 2); }
    const { pads: P } = netsPcb(); M._pcbPads = P;
    (B.trilhas || []).forEach((t) => { g.strokeStyle = t.camada === 'bot' ? '#4f8cff' : '#e3934a'; g.globalAlpha = t.camada === 'bot' ? 0.75 : 1; g.lineWidth = LARG * s; g.lineCap = 'round'; g.lineJoin = 'round'; g.beginPath(); t.pts.forEach(([x, y], i) => { const [px, py] = T(x, y); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke(); g.globalAlpha = 1; if (M.selT === t) { g.strokeStyle = '#fde047'; g.lineWidth = 2; g.stroke(); } });
    const ligados = conexoesTrilhas(P); g.strokeStyle = '#ffffff70'; g.lineWidth = 1; g.setLineDash([3, 3]);
    const porNo = {}; P.forEach((p, i) => { (porNo[p.no] = porNo[p.no] || []).push(i); });
    Object.values(porNo).forEach((ids) => { for (let i = 1; i < ids.length; i++) { if (ligados.mesmo(ids[0], ids[i])) continue; const a = P[ids[0]], b = P[ids[i]], [ax, ay] = T(a.x, a.y), [bx2, by2] = T(b.x, b.y); g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx2, by2); g.stroke(); } }); g.setLineDash([]);
    (M.circ.comps || []).forEach((k) => { const ps = pads(k), xs = ps.map((p) => p[0]), ys = ps.map((p) => p[1]), col = colisao(k); const [x0, y0] = T(Math.min(...xs) - 1.6, Math.min(...ys) - 1.6), [x1, y1] = T(Math.max(...xs) + 1.6, Math.max(...ys) + 1.6); g.strokeStyle = col ? '#ef4444' : '#f8fafc'; g.lineWidth = 1.5; g.strokeRect(x0, y0, x1 - x0, y1 - y0); g.fillStyle = '#f8fafc'; g.font = Math.max(9, 1.6 * s) + 'px system-ui'; g.textAlign = 'left'; g.fillText(k.id, x0, y0 - 3);
      ps.forEach(([x, y], i) => { const [px, py] = T(x, y); g.fillStyle = '#d4a017'; i === 0 ? g.fillRect(px - 0.9 * s, py - 0.9 * s, 1.8 * s, 1.8 * s) : (g.beginPath(), g.arc(px, py, 0.9 * s, 0, 7), g.fill()); g.fillStyle = '#0b1020'; g.beginPath(); g.arc(px, py, 0.4 * s, 0, 7); g.fill(); }); });
    if (M.pcb.rota && M.mouse) { const R = M.pcb.rota, ult = R.pts[R.pts.length - 1], q = snap45(ult, aMM(M.mouse)), ok = trilhaOk(R.pts.concat([q]), R.no, R.camada); g.strokeStyle = ok ? '#22c55e' : '#ef4444'; g.lineWidth = LARG * s; g.beginPath(); R.pts.concat([q]).forEach(([x, y], i) => { const [px, py] = T(x, y); i ? g.lineTo(px, py) : g.moveTo(px, py); }); g.stroke(); }
    const falta = Object.values(porNo).reduce((s2, ids) => s2 + ids.slice(1).filter((id) => !ligados.mesmo(ids[0], id)).length, 0);
    g.fillStyle = '#e5e7eb'; g.font = '12px system-ui'; g.textAlign = 'left'; g.fillText('PCB ' + B.w.toFixed(0) + ' × ' + B.h.toFixed(0) + ' mm · ' + (B.material === 'fibra' ? 'FR-4 dupla face' : 'fenolite face simples') + ' · camada ativa: ' + (M.pcb.camada === 'top' ? 'de cima (cobre laranja)' : 'de baixo (azul)') + ' · ligações a rotear: ' + falta + ' · roda = zoom · botão do meio = mover', 12, cv.height - 12);
    if (M.msg) { g.fillStyle = '#fca5a5'; g.fillText(M.msg, 12, 20); }
  }
  const aMM = ([mx, my]) => { const { s, ox, oy } = pcbT(); return [Math.round((mx - ox) / s / (GR / 2)) * (GR / 2), Math.round((my - oy) / s / (GR / 2)) * (GR / 2)]; };
  function snap45(a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], ad = Math.abs(dx), bd = Math.abs(dy); if (ad > bd * 2.4) return [b[0], a[1]]; if (bd > ad * 2.4) return [a[0], b[1]]; const d = Math.max(ad, bd); return [a[0] + Math.sign(dx) * d, a[1] + Math.sign(dy) * d]; }
  function distSeg(px, py, ax, ay, bx, by) { const dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / L)) : 0; return Math.hypot(px - (ax + t * dx), py - (ay + t * dy)); }
  function segSeg(a, b, c, d) { return Math.min(distSeg(a[0], a[1], c[0], c[1], d[0], d[1]), distSeg(b[0], b[1], c[0], c[1], d[0], d[1]), distSeg(c[0], c[1], a[0], a[1], b[0], b[1]), distSeg(d[0], d[1], a[0], a[1], b[0], b[1])) - (intersecta(a, b, c, d) ? 99 : 0); }
  function intersecta(a, b, c, d) { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) !== o(a, b, d) && o(c, d, a) !== o(c, d, b); }
  function trilhaOk(pts, no, camada) {
    const P = M._pcbPads || [], lim = LARG / 2 + 0.9 + FOLGA;
    for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i];
      for (const p of P) if (p.no !== no && distSeg(p.x, p.y, a[0], a[1], b[0], b[1]) < lim) return false;
      for (const t of (M.circ.pcb.trilhas || [])) { if (t.no === no || (t.camada || 'top') !== camada) continue; for (let j = 1; j < t.pts.length; j++) if (segSeg(a, b, t.pts[j - 1], t.pts[j]) < LARG + FOLGA) return false; } }
    return true;
  }
  function conexoesTrilhas(P) {
    const pai = P.map((_, i) => i), ach = (i) => { while (pai[i] !== i) { pai[i] = pai[pai[i]]; i = pai[i]; } return i; };
    (M.circ.pcb.trilhas || []).forEach((t) => { const ends = [t.pts[0], t.pts[t.pts.length - 1]].map(([x, y]) => P.findIndex((p) => Math.hypot(p.x - x, p.y - y) < 0.5)); if (ends[0] >= 0 && ends[1] >= 0) pai[ach(ends[0])] = ach(ends[1]); });
    return { mesmo: (a, b) => ach(a) === ach(b) };
  }
  function colisao(k) { const ps = pads(k), bb = (q) => { const xs = q.map((p) => p[0]), ys = q.map((p) => p[1]); return [Math.min(...xs) - 1.5, Math.min(...ys) - 1.5, Math.max(...xs) + 1.5, Math.max(...ys) + 1.5]; }, A = bb(ps); return (M.circ.comps || []).some((o) => { if (o.id === k.id) return false; const B2 = bb(pads(o)); return A[0] < B2[2] && A[2] > B2[0] && A[1] < B2[3] && A[3] > B2[1]; }); }
  function padSob(mm) { return (M._pcbPads || []).find((p) => Math.hypot(p.x - mm[0], p.y - mm[1]) < 1.3); }
  function pcbClique(mx, my) {
    garantirPcb(); const mm = aMM([mx, my]), B = M.circ.pcb;
    if (M.pcb.ferr === 'trilha') {
      const R = M.pcb.rota, p = padSob(mm);
      if (!R) { if (!p) { aviso('Comece a trilha numa ilha.'); return; } M.pcb.rota = { no: p.no, pts: [[p.x, p.y]], camada: B.material === 'fibra' ? M.pcb.camada : 'bot' }; render(); return; }
      const ult = R.pts[R.pts.length - 1], q = p ? [p.x, p.y] : snap45(ult, mm);
      if (!trilhaOk(R.pts.concat([q]), R.no, R.camada)) { aviso('✋ Trilha muito perto de ilha/trilha de outro nó (folga ' + FOLGA + ' mm).'); return; }
      if (p && p.no !== R.no) { aviso('✋ Essa ilha é de outro nó.'); return; }
      R.pts.push(q); if (p && R.pts.length > 1) { B.trilhas.push({ no: R.no, pts: R.pts, camada: R.camada }); M.pcb.rota = null; gravarLogo(); }
      render(); return;
    }
    const p = padSob(mm); if (p) { const k = M.circ.comps.find((q) => q.id === p.k); const pos = B.pos[k.id]; M.pcbArr = { k, dx: mm[0] - pos.x, dy: mm[1] - pos.y, x0: pos.x, y0: pos.y }; return; }
    M.selT = (B.trilhas || []).find((t) => t.pts.some((q, i) => i && distSeg(mm[0], mm[1], t.pts[i - 1][0], t.pts[i - 1][1], q[0], q[1]) < 1)) || null; render();
  }
  function pcbMover(mx, my) { M.mouse = [mx, my]; const A = M.pcbArr; if (A) { const mm = aMM([mx, my]), pos = M.circ.pcb.pos[A.k.id]; pos.x = Math.round((mm[0] - A.dx) / GR) * GR; pos.y = Math.round((mm[1] - A.dy) / GR) * GR; } desenharPCB(); }
  document.addEventListener('mouseup', (e) => { if (M.pan && e.button === 1) { M.pan = null; if (M.cv) M.cv.style.cursor = ''; } const A = M.pcbArr; if (!A) return; M.pcbArr = null; if (colisao(A.k)) { const pos = M.circ.pcb.pos[A.k.id]; pos.x = A.x0; pos.y = A.y0; aviso('✋ Colide com outro componente — voltou.'); } else { M.circ.pcb.trilhas = (M.circ.pcb.trilhas || []).filter((t) => { const P2 = M._pcbPads || []; return [t.pts[0], t.pts[t.pts.length - 1]].every(([x, y]) => P2.some((p) => Math.hypot(p.x - x, p.y - y) < 0.5)); }); gravarLogo(); } if (M.aba === 'pcb') desenharPCB(); }, true);
  window.addEventListener('keydown', (e) => { if (M.el && M.aba === 'pcb' && M.selT && (e.code === 'Delete' || e.code === 'Backspace')) { M.circ.pcb.trilhas = M.circ.pcb.trilhas.filter((t) => t !== M.selT); M.selT = null; gravarLogo(); desenharPCB(); } }, true);

  // ═════════════════════════════════════ PCB 3D ═════════════════════════════════════
  function carregarThree(fn) { if (window.THREE) { fn(); return; } if (window.Engine3D && Engine3D._loadThree) { Engine3D._loadThree().then(() => fn()).catch(() => aviso('three.js indisponível')); return; } aviso('three.js indisponível'); }
  /** [281ª] peças 3D da placa: corpo + PARTES CONDUTORAS (pernas estanhadas, solda, terminais, abas) com o formato real */
  function pecas3D(T, g, k, ps, mm) {
    const L = CK().LIB[k.tipo], estanho = new T.MeshStandardMaterial({ color: 0xd9dde2, metalness: 0.9, roughness: 0.28 }), solda = new T.MeshStandardMaterial({ color: 0xc8ccd0, metalness: 0.95, roughness: 0.18 });
    const add = (geo, mat, x, y, z, rx, ry, rz) => { const m = new T.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx || 0, ry || 0, rz || 0); g.add(m); return m; };
    const perna = (x, z, y0, y1, r) => add(new T.CylinderGeometry((r || 0.3) * mm, (r || 0.3) * mm, Math.abs(y1 - y0), 8), estanho, x, (y0 + y1) / 2, z);
    const pernaPara = (a, b, r) => { const d = new T.Vector3().subVectors(b, a), L2 = d.length(), m = add(new T.CylinderGeometry((r || 0.3) * mm, (r || 0.3) * mm, L2, 8), estanho, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return m; };
    ps.forEach(([x, z]) => { add(new T.ConeGeometry(0.85 * mm, 0.9 * mm, 14), solda, x, 0.8 * mm + 0.45 * mm, z); perna(x, z, -1.9 * mm, 0.8 * mm, 0.32); });   /* solda (menisco) na ilha + ponta da perna atravessando por baixo */
    const xs = ps.map((p) => p[0]), zs = ps.map((p) => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2, ang = -Math.atan2(zs[zs.length - 1] - zs[0], xs[xs.length - 1] - xs[0]), Ld = Math.hypot(xs[xs.length - 1] - xs[0], zs[zs.length - 1] - zs[0]);
    const V = (x, y, z) => new T.Vector3(x, y, z);
    if (k.tipo === 'resistor' || k.tipo === 'diodo' || k.tipo === 'diodo_ge' || k.tipo === 'indutor') {
      const comp = Math.min(k.tipo === 'diodo_ge' ? 4 : 6.3, Ld / mm * 0.75) * mm, R = (k.tipo === 'diodo_ge' ? 0.95 : 1.15) * mm, y = 2.6 * mm, dirx = Math.cos(-ang), dirz = Math.sin(-ang);
      const corpo = add(T.CapsuleGeometry ? new T.CapsuleGeometry(R, Math.max(0.0001, comp - 2 * R), 6, 14) : new T.CylinderGeometry(R, R, comp, 14), new T.MeshStandardMaterial({ color: k.tipo === 'resistor' ? 0xd9c7a0 : k.tipo === 'diodo' ? 0x1b1b1b : k.tipo === 'diodo_ge' ? 0xe0a080 : 0x2e7d32, roughness: 0.55, transparent: k.tipo === 'diodo_ge', opacity: 0.85 }), cx, y, cz, 0, ang, Math.PI / 2);
      void corpo;
      if (k.tipo === 'resistor') CK().codigoCores(+k.valor || L.valor).concat(['#c9a24a']).forEach((cor, i) => { const t = -0.32 + i * (i === 3 ? 0.21 : 0.16); add(new T.CylinderGeometry(R * 1.04, R * 1.04, 0.55 * mm, 14), new T.MeshStandardMaterial({ color: cor, roughness: 0.5, metalness: i === 3 ? 0.6 : 0 }), cx + dirx * comp * t, y, cz + dirz * comp * t, 0, ang, Math.PI / 2); });
      else if (k.tipo !== 'indutor') add(new T.CylinderGeometry(R * 1.04, R * 1.04, 0.7 * mm, 14), new T.MeshStandardMaterial({ color: 0xd0d4d8, roughness: 0.4 }), cx + dirx * comp * 0.32, y, cz + dirz * comp * 0.32, 0, ang, Math.PI / 2);
      [[ps[0], -1], [ps[ps.length - 1], 1]].forEach(([[px, pz], s]) => { const ponta = V(cx + dirx * s * comp / 2, y, cz + dirz * s * comp / 2), canto = V(px, y, pz); pernaPara(ponta, canto, 0.3); pernaPara(canto, V(px, 0.8 * mm, pz), 0.3); });
    } else if (k.tipo === 'led') {
      const cor = (CK().LEDS[k.cor || 'vermelho'] || {}).cor, mat = new T.MeshStandardMaterial({ color: cor, emissive: cor, emissiveIntensity: 0.15, roughness: 0.15, transparent: true, opacity: 0.82 }), y0 = 2.2 * mm;
      /* aba (5,8 mm) com o chanfro do catodo, corpo Ø 5 mm × 5,4 mm, cúpula hemisférica, bigorna/poste internos e as duas pernas (anodo mais longo) */
      { const th = Math.acos(2.4 / 2.9), sh = new T.Shape(); sh.absarc(0, 0, 2.9 * mm, th, Math.PI * 2 - th, false); sh.closePath(); const ge = new T.ExtrudeGeometry(sh, { depth: 1 * mm, bevelEnabled: false, curveSegments: 24 }); ge.rotateX(-Math.PI / 2); add(ge, mat, cx, y0, cz, 0, ang, 0); }   /* aba com o lado chato (catodo) */
      add(new T.CylinderGeometry(2.5 * mm, 2.5 * mm, 5.4 * mm, 28, 1, true), mat, cx, y0 + 1 * mm + 2.7 * mm, cz);
      add(new T.SphereGeometry(2.5 * mm, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat, cx, y0 + 6.4 * mm, cz);
      add(new T.BoxGeometry(1.4 * mm, 2.2 * mm, 0.4 * mm), estanho, cx - 0.6 * mm, y0 + 2.5 * mm, cz); add(new T.BoxGeometry(0.5 * mm, 3 * mm, 0.4 * mm), estanho, cx + 0.7 * mm, y0 + 2.9 * mm, cz);   /* bigorna (catodo) e poste (anodo) */
      ps.forEach(([px, pz], i) => { pernaPara(V(cx + (i ? 0.7 : -0.6) * mm, y0 + 1.5 * mm, cz), V(px, y0, pz), 0.25); perna(px, pz, 0.8 * mm, y0, 0.25); });
    } else if (L.dip) {
      const w = Math.max(...xs) - Math.min(...xs) + 2 * mm, d = Math.max(...zs) - Math.min(...zs) - 1.2 * mm, y = 2.6 * mm;
      add(new T.BoxGeometry(w, 3.3 * mm, d), new T.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.6 }), cx, y + 1.65 * mm, cz);
      ps.forEach(([px, pz]) => { const s = pz < cz ? -1 : 1; pernaPara(V(px, y + 1.2 * mm, cz + s * d / 2), V(px, y + 1.2 * mm, pz), 0.28); perna(px, pz, 0.8 * mm, y + 1.2 * mm, 0.25); });
      add(new T.CylinderGeometry(0.5 * mm, 0.5 * mm, 0.1 * mm, 12), new T.MeshStandardMaterial({ color: 0x3f3f3f }), ps[0][0] + 1 * mm, y + 3.31 * mm, cz + (ps[0][1] < cz ? -1 : 1) * (d / 2 - 1 * mm));
    } else if (k.tipo === 'cap_eletrolitico') {
      const y = 1.2 * mm; add(new T.CylinderGeometry(3.15 * mm, 3.15 * mm, 11 * mm, 24), new T.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.4 }), cx, y + 5.5 * mm, cz);
      add(new T.CylinderGeometry(3 * mm, 3 * mm, 0.2 * mm, 24), new T.MeshStandardMaterial({ color: 0xc9ced3, metalness: 0.9, roughness: 0.3 }), cx, y + 11.05 * mm, cz);   /* tampa de alumínio com a cruz de segurança */
      [0, Math.PI / 2].forEach((a) => add(new T.BoxGeometry(5 * mm, 0.08 * mm, 0.3 * mm), new T.MeshStandardMaterial({ color: 0x6b7280 }), cx, y + 11.16 * mm, cz, 0, a, 0));
      ps.forEach(([px, pz]) => perna(px, pz, 0.8 * mm, y, 0.25));
    } else if (k.tipo === 'npn' || k.tipo === 'pnp' || k.tipo === 'npn_ge' || k.tipo === 'pnp_ge') {
      const y = 3 * mm, ge = k.tipo.indexOf('_ge') > 0;
      if (ge) add(new T.CylinderGeometry(3.5 * mm, 3.5 * mm, 5 * mm, 24), new T.MeshStandardMaterial({ color: 0xb8bec4, metalness: 0.8, roughness: 0.3 }), cx, y + 2.5 * mm, cz);
      else { const sh = new T.Shape(); sh.absarc(0, 0, 2.4 * mm, 0, Math.PI, false); sh.lineTo(-2.4 * mm, -0.9 * mm); sh.lineTo(2.4 * mm, -0.9 * mm); sh.closePath(); const geo = new T.ExtrudeGeometry(sh, { depth: 5 * mm, bevelEnabled: false }); geo.rotateX(-Math.PI / 2); add(geo, new T.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.5 }), cx, y, cz, 0, ang, 0); }
      ps.forEach(([px, pz]) => { pernaPara(V(cx + (px - cx) * 0.35, y, cz + (pz - cz) * 0.35), V(px, 1.5 * mm, pz), 0.22); perna(px, pz, 0.8 * mm, 1.5 * mm, 0.22); });
    } else if (k.tipo === 'reg7805') {
      const y = 3 * mm; add(new T.BoxGeometry(10 * mm, 9 * mm, 4.5 * mm), new T.MeshStandardMaterial({ color: 0x1b1b1b, roughness: 0.5 }), cx, y + 4.5 * mm, cz, 0, ang, 0);
      add(new T.BoxGeometry(10 * mm, 6.5 * mm, 1.3 * mm), new T.MeshStandardMaterial({ color: 0xc9ced3, metalness: 0.9, roughness: 0.25 }), cx, y + 12 * mm, cz - 1.6 * mm, 0, ang, 0);   /* aba metálica com furo */
      ps.forEach(([px, pz]) => perna(px, pz, 0.8 * mm, y, 0.4));
    } else if (k.tipo === 'cap_ceramico') { add(new T.CylinderGeometry(2.4 * mm, 2.4 * mm, 1.6 * mm, 20), new T.MeshStandardMaterial({ color: 0xe07a1a, roughness: 0.6 }), cx, 6 * mm, cz, Math.PI / 2, ang, 0); ps.forEach(([px, pz]) => pernaPara(V(px, 0.8 * mm, pz), V(cx + (px - cx) * 0.4, 4 * mm, cz + (pz - cz) * 0.4), 0.22)); }
    else { const w = Math.max(3 * mm, Math.max(...xs) - Math.min(...xs) + 2 * mm), dd = Math.max(3 * mm, Math.max(...zs) - Math.min(...zs) + 2 * mm); add(new T.BoxGeometry(w, 4 * mm, dd), new T.MeshStandardMaterial({ color: k.tipo === 'rele' || k.tipo === 'pot' ? 0x1565c0 : k.tipo === 'cap_poliester' ? 0xc62828 : 0x2a2a2a }), cx, 3.8 * mm, cz); ps.forEach(([px, pz]) => perna(px, pz, 0.8 * mm, 1.8 * mm, 0.3)); }
  }
  function iniciar3D() {
    garantirPcb(); carregarThree(() => {
      const T = window.THREE, cv = M.cv; if (M._3d) { try { M._3d.r.dispose(); } catch (e) { /* ignora */ } } const r = new T.WebGLRenderer({ canvas: cv, antialias: true }); r.setSize(cv.clientWidth, cv.clientHeight, false); r.setPixelRatio(devicePixelRatio);
      const cena = new T.Scene(); cena.background = new T.Color(0x0b1020); const cam = new T.PerspectiveCamera(40, cv.clientWidth / cv.clientHeight, 0.0005, 10); cena.add(new T.HemisphereLight(0xffffff, 0x334155, 1.1)); const dl = new T.DirectionalLight(0xffffff, 1.6); dl.position.set(0.1, 0.3, 0.2); cena.add(dl); const dl2 = new T.DirectionalLight(0xbfdbfe, 0.6); dl2.position.set(-0.2, 0.15, -0.1); cena.add(dl2);
      const B = M.circ.pcb, mm = 0.001, g = new T.Group(); cena.add(g); const cx = B.w / 2, cy = B.h / 2, P3 = (x, y) => [(x - cx) * mm, (y - cy) * mm];
      g.add(new T.Mesh(new T.BoxGeometry(B.w * mm, 1.6 * mm, B.h * mm), new T.MeshStandardMaterial({ color: B.material === 'fibra' ? 0x1f5f33 : 0x9a6a32, roughness: B.material === 'fibra' ? 0.35 : 0.75, transparent: B.material === 'fibra', opacity: 0.94 })));
      const cobre = new T.MeshStandardMaterial({ color: 0xd88a4a, metalness: 1.0, roughness: 0.2 }), estanho = new T.MeshStandardMaterial({ color: 0xd8dce0, metalness: 0.9, roughness: 0.25 });
      (B.trilhas || []).forEach((t) => { const y = (t.camada === 'bot' ? -0.8 : 0.8) * mm + (t.camada === 'bot' ? -0.025 : 0.025) * mm; for (let i = 1; i < t.pts.length; i++) { const [ax, az] = P3(...t.pts[i - 1]), [bx, bz] = P3(...t.pts[i]), L = Math.hypot(bx - ax, bz - az), m = new T.Mesh(new T.BoxGeometry(L + LARG * mm, 0.05 * mm, LARG * mm), cobre); m.position.set((ax + bx) / 2, y, (az + bz) / 2); m.rotation.y = -Math.atan2(bz - az, bx - ax); g.add(m); } });
      const { pads: P } = netsPcb(); P.forEach((p) => { const [x, z] = P3(p.x, p.y); [0.82, -0.82].forEach((yy) => { const m = new T.Mesh(new T.CylinderGeometry(0.9 * mm, 0.9 * mm, 0.06 * mm, 18), estanho); m.position.set(x, yy * mm, z); g.add(m); }); });
      (M.circ.comps || []).forEach((k) => { try { pecas3D(T, g, k, pads(k).map(([x, y]) => P3(x, y)), mm); } catch (e) { /* ignora */ } });
      const dist0 = Math.max(B.w, B.h) * mm * 1.6;
      M._3d = { r, cena, cam, g, rx: -0.75, ry: 0.5, dist: dist0, dist0, alvo: [0, 0, 0], arr: false };
    });
  }
  function quadro3D() { const D = M._3d; if (!D) return; const cv = M.cv; if (D.r.domElement !== cv) return; D.r.setSize(cv.clientWidth, cv.clientHeight, false); D.cam.aspect = cv.clientWidth / Math.max(1, cv.clientHeight); D.cam.updateProjectionMatrix(); const [ax, ay, az] = D.alvo; D.cam.position.set(ax + Math.sin(D.ry) * Math.cos(D.rx) * D.dist, ay - Math.sin(D.rx) * D.dist, az + Math.cos(D.ry) * Math.cos(D.rx) * D.dist); D.cam.lookAt(ax, ay, az); D.r.render(D.cena, D.cam); }
  /* trocar de aba sai do 3D: o canvas 2D precisa ser recriado (contexto WebGL ≠ 2D) */
  const renderOrig = render;
  function trocarCanvas() { const velho = M.cv, novo = document.createElement('canvas'); velho.replaceWith(novo); ligarCanvas(novo); ajustarZoom(); }
  render = function () { if (!M.el) return; const precisa3D = M.aba === 'p3d', eh3D = !!M._3d; if (precisa3D !== eh3D || (precisa3D && M._3d && M._3d.r.domElement !== M.cv)) { if (M._3d) { try { M._3d.r.dispose(); } catch (e) { /* ignora */ } M._3d = null; } trocarCanvas(); } renderOrig(); };   // eslint-disable-line no-func-assign

  window.ProtoboardModo = { abrir, fechar, estado: M, valorDe, lerFuro };
})();
