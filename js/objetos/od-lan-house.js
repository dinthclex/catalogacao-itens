/* =====================================================================================================================
 * js/objetos/od-lan-house.js — [261ª rodada, 20/10/2026] LAN HOUSE (tipo 'lan-house'), sobre o kit de edifícios (window.Kit).
 *
 * Pedido (verbatim): "Deve haver um prédio de lan house, com computadores, recepção."
 *
 *   • LOJA (objeto único, 12 × 10 m, pé-direito 3,6 m): fachada de vidro com porta automática, letreiro "LAN HOUSE" em neon, adesivos
 *     "WI-FI · GAMES · IMPRESSÃO" e condensadoras na laje. Dentro (montado só com a câmera perto, descartado longe):
 *       – 16 COMPUTADORES em baias: 6 encostados na parede esquerda e uma ilha central de 2 × 5 (costas com costas), cada um com monitor
 *         de 24", gabinete com ventoinhas RGB, teclado, mouse, headset e cadeira gamer; telas ANIMADAS (4 jogos — tiro em 1ª pessoa, arena
 *         MOBA, corrida, blocos), tela de bloqueio "LIVRE" e "TEMPO ESGOTADO", e a janelinha do tempo restante no canto (como os programas
 *         de controle de lan house mostram para o cliente);
 *       – RECEPÇÃO: balcão com o PC do atendente (servidor do controle de tempo), impressora multifuncional, quadro de preços, geladeira
 *         de bebidas e prateleira de salgadinhos;
 *       – canto dos CONSOLES (TV + 2 pufes), fitas de LED RGB no teto, splits, quadro elétrico e rack de rede (kit de edifícios).
 *   • SISTEMÁTICA (gravada em obj.lanHouse): cada PC tem sessão (livre → em uso com tempo comprado → tempo esgotado → livre) ou manutenção;
 *     a recepção (E no balcão) abre o "sistema de controle de tempo" — no estilo dos programas cliente/servidor de lan house: grade com os
 *     16 PCs, tempo restante, cliente, +30 min / +1 h / encerrar / manutenção, venda de impressões, caixa do dia e tabela de preços. Com o
 *     "movimento automático" ligado, chegam clientes (semente fixa) que compram 30 min a 2 h e vão embora quando o tempo acaba. O relógio
 *     da loja anda 60× (1 s real = 1 min) por padrão — ajustável. Sem energia (disjuntor/circuito) as telas apagam; sem internet (rack
 *     desligado ou sem operadora), os PCs mostram "SEM REDE".
 *   • E diante de um PC: usar o PC (1 h) / ver o tempo / liberar. E no balcão: sistema da recepção.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.Kit) return;
  const OD = window.ObjDet, KIT = window.Kit, TAU = Math.PI * 2, cl = KIT.cl || ((v, a, b) => Math.max(a, Math.min(b, v)));
  const TIPO = 'lan-house', H = 3.6;
  const CIRC = { ilum: ['Salão e RGB', 'Letreiro e fachada'], ac: ['Split 1', 'Split 2'], esc: ['PCs da parede (01–06)', 'PCs da ilha (07–16)', 'Recepção, rack e consoles'] };
  const JOGOS = ['Tiro em 1ª pessoa', 'Arena MOBA', 'Corrida', 'Blocos'];
  const LAN = { vel: 60 };   /* minutos simulados por segundo real ÷ 60 (60 = 1 s real vale 1 min) */
  function cfgDe(o) {
    const c = Object.assign({ nome: 'GAME OVER', tarifaH: 4, tarifa30: 2.5, impPB: 0.5, impCor: 1.5, auto: true, seed: 261 }, (o && o.lanCfg) || {});
    c.W = cl(+(o && o.largura) || 12, 12, 18); c.D = cl(+(o && o.profundidade) || 10, 10, 14); c.N = 1; c.PE = H; c.H = H; c.xP = -c.W / 2 + 3; return c;
  }
  /** posições locais dos PCs: { id, x, z, yaw } — frente (+z local) = lado do usuário */
  function pcsPlano(cf) {
    const L = []; let n = 1; const id = () => 'PC' + String(n++).padStart(2, '0');
    for (let i = 0; i < 6; i++) L.push({ id: id(), x: -cf.W / 2 + 0.5, z: -cf.D / 2 + 1.0 + i * 1.1, yaw: Math.PI / 2, fil: 0 });
    for (let i = 0; i < 5; i++) L.push({ id: id(), x: -1.4 + i * 1.1, z: -1.3, yaw: Math.PI, fil: 1 });
    for (let i = 0; i < 5; i++) L.push({ id: id(), x: -1.4 + i * 1.1, z: -0.7, yaw: 0, fil: 1 });
    return L;
  }
  const BALCAO = (cf) => ({ x: cf.W / 2 - 3.0, z: cf.D / 2 - 2.4, w: 3.0 });

  /* ─────────── estado e lógica (independe do 3D) ─────────── */
  const ESTADO = new Map();
  function estadoDe(o) {
    let S = ESTADO.get(o.id); if (S) return S; const g = o.lanHouse || {}, cf = cfgDe(o);
    S = { caixa: +g.caixa || 0, imp: +g.imp || 0, clientes: +g.clientes || 0, hist: (g.hist || []).slice(0, 10), disjuntor: g.disjuntor !== false, sujo: false, tAuto: 8, rnd: rngDe(cf.seed + (g.clientes || 0)),
      pcs: pcsPlano(cf).map((p, i) => { const s = (g.pcs || []).find((x) => x.id === p.id) || {}; return { id: p.id, estado: s.estado || 'livre', resta: +s.resta || 0, cliente: s.cliente || '', jogo: s.jogo != null ? +s.jogo : i % 4, auto: !!s.auto, tEsg: 0 }; }) };
    ESTADO.set(o.id, S); return S;
  }
  function rngDe(seed) { let a = (seed >>> 0) || 1; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function gravar(o, S) {
    S.sujo = false; const d = { caixa: +S.caixa.toFixed(2), imp: S.imp, clientes: S.clientes, hist: S.hist.slice(0, 10), disjuntor: S.disjuntor, pcs: S.pcs.map((p) => ({ id: p.id, estado: p.estado, resta: +p.resta.toFixed(2), cliente: p.cliente, jogo: p.jogo, auto: p.auto })) };
    if (window.InfraTipos && InfraTipos.paraTodos) { InfraTipos.paraTodos(o.id, (x) => { x.lanHouse = d; }); InfraTipos.salvar(null, { simulacao: true }); } else o.lanHouse = d;
  }
  const energia = (o, S) => S.disjuntor && o.ligado !== false && KIT.energia(o);
  const circPc = (p) => (+p.id.slice(2) <= 6 ? CIRC.esc[0] : CIRC.esc[1]);
  const energiaPc = (o, S, p) => energia(o, S) && KIT.energ(o, 0, 'esc', circPc(p));
  const internet = (o) => { try { const r = KIT.internet ? KIT.internet(o) : null; return !r || r.ok !== false; } catch (e) { return true; } };
  const preco = (cf, min) => +(Math.floor(min / 60) * cf.tarifaH + (min % 60 ? (min % 60 <= 30 ? cf.tarifa30 : cf.tarifaH) : 0)).toFixed(2);
  const fmt = (min) => { const m = Math.max(0, Math.ceil(min)); return Math.floor(m / 60) + 'h' + String(m % 60).padStart(2, '0'); };
  const brl = (v) => 'R$ ' + (+v).toFixed(2).replace('.', ',');
  function registrar(S, txt) { S.hist.unshift(new Date().toLocaleTimeString('pt-BR').slice(0, 5) + ' · ' + txt); S.hist.length = Math.min(S.hist.length, 10); S.sujo = true; }
  function pcDe(S, q) { if (typeof q === 'number') return S.pcs[q - 1] || null; const s = String(q).toUpperCase().replace(/^PC?/, ''); return S.pcs.find((p) => p.id === 'PC' + s.padStart(2, '0')) || null; }
  /** vende tempo: soma ao que já tem (ou abre a sessão) e cobra pela tabela */
  function vender(o, q, min, cliente, auto) {
    const S = estadoDe(o), cf = cfgDe(o), p = q == null ? S.pcs.find((x) => x.estado === 'livre') : pcDe(S, q); if (!p) return { ok: false, erro: q == null ? 'nenhum PC livre' : 'PC inexistente' };
    if (p.estado === 'manut') return { ok: false, erro: p.id + ' em manutenção' }; min = Math.max(5, Math.round(+min || 60)); const v = preco(cf, min);
    if (p.estado === 'uso') p.resta += min; else { Object.assign(p, { estado: 'uso', resta: min, cliente: cliente || 'Cliente ' + (S.clientes + 1), jogo: Math.floor((S.rnd ? S.rnd() : Math.random()) * 4), auto: !!auto }); S.clientes++; }
    S.caixa += v; registrar(S, p.id + ' +' + fmt(min) + ' (' + p.cliente + ') ' + brl(v)); KIT.beep(1300, 0.08); return { ok: true, id: p.id, min, valor: v };
  }
  function encerrar(o, q) { const S = estadoDe(o), p = pcDe(S, q); if (!p) return false; if (p.estado === 'uso') registrar(S, p.id + ' encerrado (' + fmt(p.resta) + ' sobrando)'); Object.assign(p, { estado: 'livre', resta: 0, cliente: '', auto: false }); S.sujo = true; return true; }
  function manutencao(o, q, on) { const S = estadoDe(o), p = pcDe(S, q); if (!p) return false; if (on === false || (on == null && p.estado === 'manut')) p.estado = 'livre'; else Object.assign(p, { estado: 'manut', resta: 0, cliente: '' }); S.sujo = true; return true; }
  function imprimir(o, pag, cor) { const S = estadoDe(o), cf = cfgDe(o), v = +((cor ? cf.impCor : cf.impPB) * pag).toFixed(2); S.imp += pag; S.caixa += v; registrar(S, '🖨️ ' + pag + ' pág. ' + (cor ? 'coloridas' : 'P&B') + ' ' + brl(v)); KIT.beep(900, 0.2); return v; }
  function logica(o, S, dt) {
    const dmin = dt * LAN.vel / 60;
    S.pcs.forEach((p) => {
      if (p.estado === 'uso') { if (!energiaPc(o, S, p)) return; p.resta -= dmin; if (p.resta <= 0) { p.resta = 0; p.estado = 'esgotado'; p.tEsg = 0; registrar(S, p.id + ': tempo esgotado (' + p.cliente + ')'); KIT.beep(500, 0.3); } }
      else if (p.estado === 'esgotado') { p.tEsg += dmin; if (p.auto && p.tEsg > 4) { Object.assign(p, { estado: 'livre', cliente: '', auto: false }); S.sujo = true; } }
    });
    if (cfgDe(o).auto && energia(o, S)) {
      S.tAuto -= dt; if (S.tAuto <= 0) { const r = S.rnd || (S.rnd = rngDe(cfgDe(o).seed)); S.tAuto = (12 + r() * 30) * 60 / Math.max(1, LAN.vel); const livres = S.pcs.filter((p) => p.estado === 'livre'); if (livres.length) vender(o, livres[Math.floor(r() * livres.length)].id, [30, 60, 60, 90, 120][Math.floor(r() * 5)], null, true); else if (r() < 0.3) imprimir(o, 1 + Math.floor(r() * 6), r() < 0.3); }
    }
  }

  /* ─────────── TELAS (canvas compartilhados por motor) ─────────── */
  function telas(eng) {
    if (eng._lanTelas) return eng._lanTelas; const T = eng.THREE, mk = (w, h) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const tex = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace; const mat = new T.MeshBasicMaterial({ map: tex, toneMapped: false }); mat.userData.odCompartilhado = true; return { cv, g: cv.getContext('2d'), tex, mat }; };
    const L = eng._lanTelas = { jogos: [0, 1, 2, 3].map(() => mk(256, 144)), livre: mk(256, 144), esgot: mk(256, 144), manut: mk(256, 144), semRede: mk(256, 144), servidor: mk(320, 200), t: 0, nome: null };
    const tela = (D, fundo, l1, c1, l2, c2) => { const g = D.g; g.fillStyle = fundo; g.fillRect(0, 0, 256, 144); g.textAlign = 'center'; g.fillStyle = c1; g.font = 'bold 26px system-ui'; g.fillText(l1, 128, 66); g.fillStyle = c2; g.font = '14px system-ui'; g.fillText(l2, 128, 96); D.tex.needsUpdate = true; };
    tela(L.esgot, '#450a0a', '⏰ TEMPO ESGOTADO', '#fecaca', 'Passe na recepção para mais tempo', '#fca5a5'); tela(L.manut, '#1c1917', '🔧 EM MANUTENÇÃO', '#fde68a', 'Desculpe o transtorno', '#d6d3d1'); tela(L.semRede, '#0b1220', '⚠ SEM REDE', '#fbbf24', 'servidor da recepção inacessível', '#cbd5e1');
    return L;
  }
  function telaLivre(L, nome) { if (L.nome === nome) return; L.nome = nome; const g = L.livre.g; const gr = g.createLinearGradient(0, 0, 256, 144); gr.addColorStop(0, '#1e1b4b'); gr.addColorStop(1, '#0f766e'); g.fillStyle = gr; g.fillRect(0, 0, 256, 144); g.textAlign = 'center'; g.fillStyle = '#e0e7ff'; g.font = 'bold 13px system-ui'; g.fillText('LAN HOUSE ' + String(nome).slice(0, 18), 128, 34); g.font = 'bold 30px system-ui'; g.fillStyle = '#a7f3d0'; g.fillText('LIVRE', 128, 78); g.font = '12px system-ui'; g.fillStyle = '#c7d2fe'; g.fillText('Compre seu tempo na recepção', 128, 104); g.fillText('🔒 sessão bloqueada', 128, 124); L.livre.tex.needsUpdate = true; }
  /** desenha os 4 jogos (≈ 8 fps) */
  function animarJogos(L, t) {
    const [a, b, c, d] = L.jogos;
    { const g = a.g; g.fillStyle = '#3f3f46'; g.fillRect(0, 0, 256, 144); g.fillStyle = '#78716c'; g.fillRect(0, 80, 256, 64); const ox = Math.sin(t * 0.7) * 30; g.fillStyle = '#57534e'; g.beginPath(); g.moveTo(0, 0); g.lineTo(90 + ox, 50); g.lineTo(90 + ox, 95); g.lineTo(0, 144); g.fill(); g.beginPath(); g.moveTo(256, 0); g.lineTo(166 + ox, 50); g.lineTo(166 + ox, 95); g.lineTo(256, 144); g.fill(); g.fillStyle = '#1c1917'; g.fillRect(90 + ox, 50, 76, 45); const ex = 128 + ox + Math.sin(t * 2.3) * 25; g.fillStyle = '#b91c1c'; g.fillRect(ex - 5, 60, 10, 26); g.beginPath(); g.arc(ex, 56, 5, 0, TAU); g.fill(); if (Math.sin(t * 9) > 0.7) { g.fillStyle = '#fde047'; g.beginPath(); g.arc(200, 112, 9, 0, TAU); g.fill(); } g.fillStyle = '#292524'; g.fillRect(170, 105, 86, 39); g.strokeStyle = '#4ade80'; g.lineWidth = 2; g.beginPath(); g.moveTo(120, 72); g.lineTo(136, 72); g.moveTo(128, 64); g.lineTo(128, 80); g.stroke(); g.fillStyle = '#4ade80'; g.font = 'bold 12px monospace'; g.textAlign = 'left'; g.fillText('♥ ' + (60 + Math.round(Math.sin(t) * 30)) + '  ▮ 24/90', 8, 136); a.tex.needsUpdate = true; }
    { const g = b.g; g.fillStyle = '#14532d'; g.fillRect(0, 0, 256, 144); g.fillStyle = '#a16207'; g.beginPath(); g.moveTo(0, 144); g.lineTo(256, 0); g.lineTo(256, 20); g.lineTo(20, 144); g.fill(); g.fillStyle = '#1e3a8a'; g.fillRect(4, 104, 36, 36); g.fillStyle = '#7f1d1d'; g.fillRect(216, 4, 36, 36); for (let i = 0; i < 6; i++) { const u = (t * 0.08 + i * 0.17) % 1; g.fillStyle = i % 2 ? '#3b82f6' : '#ef4444'; g.beginPath(); g.arc(30 + u * 196 + Math.sin(t + i) * 6, 114 - u * 84 + Math.cos(t * 1.3 + i) * 6, 5, 0, TAU); g.fill(); } g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(196, 96, 58, 46); g.fillStyle = '#e5e7eb'; g.font = '10px monospace'; g.textAlign = 'left'; g.fillText('K/D/A', 202, 110); g.fillText((3 + Math.floor(t / 20) % 5) + '/2/7', 202, 126); b.tex.needsUpdate = true; }
    { const g = c.g; g.fillStyle = '#38bdf8'; g.fillRect(0, 0, 256, 60); g.fillStyle = '#65a30d'; g.fillRect(0, 60, 256, 84); const cx = 128 + Math.sin(t * 0.6) * 40; g.fillStyle = '#374151'; g.beginPath(); g.moveTo(cx - 6, 60); g.lineTo(cx + 6, 60); g.lineTo(236, 144); g.lineTo(20, 144); g.fill(); g.strokeStyle = '#fafafa'; g.lineWidth = 3; g.setLineDash([10, 12]); g.lineDashOffset = -t * 60; g.beginPath(); g.moveTo(cx, 60); g.lineTo(128, 144); g.stroke(); g.setLineDash([]); g.fillStyle = '#dc2626'; g.fillRect(104, 112, 48, 22); g.fillStyle = '#111'; g.fillRect(106, 128, 12, 8); g.fillRect(138, 128, 12, 8); g.fillStyle = '#fef08a'; g.font = 'bold 14px monospace'; g.textAlign = 'left'; g.fillText(Math.round(180 + Math.sin(t) * 40) + ' km/h', 6, 18); g.fillText('P' + (1 + Math.floor(t / 15) % 4) + '/8', 210, 18); c.tex.needsUpdate = true; }
    { const g = d.g; g.fillStyle = '#7dd3fc'; g.fillRect(0, 0, 256, 144); const off = (t * 10) % 16; for (let x = -16; x < 272; x += 16) { const hh = 70 + Math.round(Math.sin((x + Math.floor(t * 10 / 16) * 16) * 0.05) * 3) * 16; for (let y = hh; y < 144; y += 16) { g.fillStyle = y === hh ? '#16a34a' : y < hh + 32 ? '#92400e' : '#6b7280'; g.fillRect(x - off, y, 15, 15); } } g.fillStyle = '#fef3c7'; g.fillRect(122, 48, 12, 22); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(64, 124, 128, 18); for (let i = 0; i < 8; i++) { g.fillStyle = i === Math.floor(t) % 8 ? '#fde047' : '#9ca3af'; g.fillRect(66 + i * 16, 126, 14, 14); } d.tex.needsUpdate = true; }
  }
  function telaServidor(L, o, S) {
    const g = L.servidor.g, W = 320, Hh = 200; g.fillStyle = '#0f172a'; g.fillRect(0, 0, W, Hh); g.fillStyle = '#1d4ed8'; g.fillRect(0, 0, W, 20); g.fillStyle = '#fff'; g.font = 'bold 12px system-ui'; g.textAlign = 'left'; g.fillText('Controle de Tempo — Servidor', 6, 14);
    S.pcs.forEach((p, i) => { const x = 6 + (i % 4) * 78, y = 26 + Math.floor(i / 4) * 34; g.fillStyle = p.estado === 'uso' ? '#166534' : p.estado === 'esgotado' ? '#991b1b' : p.estado === 'manut' ? '#854d0e' : '#334155'; g.fillRect(x, y, 74, 30); g.fillStyle = '#fff'; g.font = 'bold 11px monospace'; g.fillText(p.id, x + 4, y + 12); g.font = '10px monospace'; g.fillText(p.estado === 'uso' ? fmt(p.resta) : p.estado === 'esgotado' ? 'ESGOTOU' : p.estado === 'manut' ? 'MANUT.' : 'livre', x + 4, y + 25); });
    g.fillStyle = '#a7f3d0'; g.font = 'bold 12px monospace'; g.fillText('Caixa: ' + brl(S.caixa), 6, 194); L.servidor.tex.needsUpdate = true; void o;
  }

  /* ─────────── EXTERIOR ─────────── */
  function placa(K, nome) { return K.textura('lan_nome_' + String(nome).replace(/\W/g, '_'), (g, w, h) => { g.fillStyle = '#0b0b1a'; g.fillRect(0, 0, w, h); g.shadowColor = '#22d3ee'; g.shadowBlur = 18; g.fillStyle = '#67e8f9'; g.font = 'bold ' + Math.round(h * 0.5) + 'px system-ui,Arial'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText('LAN HOUSE', h * 0.35, h / 2 + 2); const x = h * 0.35 + g.measureText('LAN HOUSE ').width; g.shadowColor = '#f0abfc'; g.fillStyle = '#f0abfc'; g.fillText(String(nome).slice(0, 16), x, h / 2 + 2); g.shadowBlur = 0; }, 1024, 112, { emissive: 0xffffff, emissiveIntensity: 0.6 }); }
  function construir(P, c) {
    const { T, K, obj } = c, cf = cfgDe(obj), W = cf.W, D = cf.D, xP = cf.xP, parede = K.pintado(0x1e1b4b), conc = K.pintado(0xb8b4ab), metal = K.metal(0x6b7280, 0.35), vidro = K.vidro(0x93c5fd, 0.3);
    P.caixa(W, 0.12, D, 0, -0.055, 0, conc);   /* [378ª] a laje ficava 8 mm acima do piso da loja */ P.caixa(W + 2, 0.1, 4, 0, -0.03, D / 2 + 2, K.pintado(0x8f8e88));
    P.caixa(W, H, 0.2, 0, H / 2, -D / 2 + 0.1, parede); [-1, 1].forEach((s) => P.caixa(0.2, H, D, s * (W / 2 - 0.1), H / 2, 0, parede));
    P.caixa(W, H - 2.8, 0.2, 0, 2.8 + (H - 2.8) / 2, D / 2 - 0.1, parede); P.caixa(W, 0.3, D, 0, H + 0.15, 0, conc);
    /* vitrine com película escura (jogos lá dentro) e porta automática */
    [[-W / 2 + 0.2, xP - 1.0], [xP + 1.0, W / 2 - 0.2]].forEach(([a, b]) => { P.add(new T.PlaneGeometry(b - a, 2.7), K.vidro(0x1e293b, 0.55), (a + b) / 2, 1.4, D / 2 - 0.05, {}); for (let x = a; x <= b + 0.01; x += (b - a) / Math.max(1, Math.round((b - a) / 1.6))) P.caixa(0.06, 2.75, 0.1, x, 1.4, D / 2 - 0.05, metal); });
    P.caixa(W - 0.4, 0.08, 0.12, 0, 0.04, D / 2 - 0.05, metal); P.caixa(2.1, 0.12, 0.12, xP, 2.45, D / 2 - 0.05, metal); P.add(new T.PlaneGeometry(2.0, 0.28), vidro, xP, 2.65, D / 2 - 0.05, {});
    [-1, 1].forEach((s) => P.sub(xP + s * 0.5, 0, D / 2 + 0.02, { parte: 'porta' + (s < 0 ? 'E' : 'D') }, (Q) => { Q.caixa(1.0, 2.4, 0.03, 0, 1.2, 0, vidro); Q.caixa(1.0, 0.06, 0.06, 0, 2.4, 0, metal); Q.caixa(0.05, 2.4, 0.06, -s * 0.48, 1.2, 0, metal); }));
    /* letreiro em neon, adesivos, horário e condensadoras na laje */
    P.caixa(W * 0.86, 0.62, 0.1, 0, 3.2, D / 2 + 0.06, placa(K, cf.nome));
    P.caixa(W / 2 - 2.0, 0.42, 0.02, (xP + 1.0 + W / 2 - 0.2) / 2, 1.9, D / 2 - 0.02, K.textura('lan_adesivo', (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(15,23,42,.85)'; g.fillRect(0, 0, w, h); g.fillStyle = '#fde047'; g.font = 'bold 34px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🎮 GAMES · 📶 WI-FI · 🖨️ IMPRESSÃO · XEROX', w / 2, h / 2); }, 1024, 80, { emissive: 0xffffff, emissiveIntensity: 0.35 }));
    P.caixa(0.8, 0.3, 0.02, xP + 1.6, 1.3, D / 2 - 0.02, K.textura('lan_horario', (g, w, h) => { g.fillStyle = '#111827'; g.fillRect(0, 0, w, h); g.fillStyle = '#22c55e'; g.font = 'bold 22px system-ui'; g.textAlign = 'center'; g.fillText('ABERTO', w / 2, 30); g.fillStyle = '#e5e7eb'; g.font = '15px system-ui'; g.fillText('seg–dom 9h às 23h', w / 2, 56); }, 256, 72, { emissive: 0xffffff, emissiveIntensity: 0.4 }));
    [[-3, -2.5], [0, -2.5], [3, -2.5]].forEach(([x, z]) => { P.caixa(0.9, 0.65, 0.35, x, H + 0.62, z, K.pintado(0xe5e7eb)); P.cil(0.22, 0.22, 0.03, x, H + 0.62, z + 0.19, K.pintado(0x374151), { rx: Math.PI / 2, seg: 16 }); });
  }

  /* ─────────── INTERIOR ─────────── */
  function pcModulo(L, M, K, rgb, ilha) {
    KIT.mesa(L, M, 1.0, 0.62, 0.75, K.pintado(0x18181b), M.preto); if (ilha) L.caixa(1.0, 0.42, 0.02, 0, 0.98, -0.31, K.pintado(0x312e81));
    L.caixa(0.09, 0.02, 0.18, 0, 0.78, -0.17, M.preto); L.caixa(0.04, 0.2, 0.03, 0, 0.88, -0.2, M.preto); L.caixa(0.58, 0.35, 0.03, 0, 1.08, -0.18, M.preto);
    L.caixa(0.44, 0.02, 0.14, -0.02, 0.775, 0.08, M.preto); L.caixa(0.43, 0.004, 0.13, -0.02, 0.787, 0.08, rgb); L.caixa(0.06, 0.025, 0.1, 0.3, 0.78, 0.1, M.preto);
    L.toro(0.08, 0.012, -0.36, 0.83, -0.05, M.preto, { seg: 10, arco: Math.PI }); [-1, 1].forEach((s) => L.caixa(0.03, 0.07, 0.07, -0.36 + s * 0.08, 0.8, -0.05, M.preto));
    L.caixa(0.21, 0.46, 0.44, 0.36, 0.23, -0.06, K.pintado(0x0a0a0a)); L.caixa(0.005, 0.38, 0.36, 0.255, 0.24, -0.06, K.vidro(0x111827, 0.35)); [0.12, 0.3].forEach((y) => L.toro(0.055, 0.008, 0.252, y, -0.06, rgb, { ry: Math.PI / 2, seg: 14 }));
  }
  function cadeiraGamer(L, M, K, cor) {
    const c = K.pintado(cor), p = M.preto; L.cil(0.03, 0.03, 0.4, 0, 0.25, 0, M.cromo, { seg: 8 }); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; L.caixa(0.04, 0.03, 0.3, Math.sin(a) * 0.14, 0.06, Math.cos(a) * 0.14, p, { ry: a }); L.esfera(0.025, Math.sin(a) * 0.28, 0.03, Math.cos(a) * 0.28, p, { seg: 6, segV: 4 }); }
    L.caixa(0.52, 0.09, 0.5, 0, 0.48, 0, p); L.caixa(0.3, 0.095, 0.46, 0, 0.485, 0, c); L.caixa(0.52, 0.8, 0.09, 0, 0.92, 0.25, p); L.caixa(0.22, 0.78, 0.095, 0, 0.92, 0.25, c); L.caixa(0.3, 0.12, 0.1, 0, 1.24, 0.21, p);
    [-1, 1].forEach((s) => { L.caixa(0.05, 0.22, 0.05, s * 0.29, 0.6, 0.02, p); L.caixa(0.08, 0.03, 0.26, s * 0.29, 0.72, 0.0, p); });
  }
  function jogador(T, K, cor) {
    const g = new T.Group(), Q = new OD.Pecas(T, K), pele = K.pintado([0xe0ac69, 0x8d5524, 0xc68642, 0xf1c27d][Math.floor(Math.random() * 4)]), cam = K.tecido(cor), calca = K.tecido(0x1e3a8a);
    Q.caixa(0.36, 0.5, 0.22, 0, 0.82, 0.18, cam, { rx: -0.12 }); Q.esfera(0.105, 0, 1.2, 0.12, pele, { seg: 10, segV: 8 }); Q.caixa(0.2, 0.06, 0.2, 0, 1.25, 0.14, K.pintado(0x111827)); [-1, 1].forEach((s) => { Q.caixa(0.08, 0.08, 0.34, s * 0.22, 0.86, -0.06, cam, { rx: 0.5 }); Q.caixa(0.13, 0.13, 0.42, s * 0.1, 0.55, -0.12, calca); Q.caixa(0.11, 0.45, 0.12, s * 0.1, 0.25, -0.33, calca); });
    Q.toro(0.11, 0.015, 0, 1.24, 0.12, K.pintado(0x111827), { seg: 10, arco: Math.PI }); Q.finalizar(g); g.traverse((x) => { if (x.isMesh) x.castShadow = false; }); return g;
  }
  function interior(R, k) {
    const T = R.T, eng = R.eng, K = OD.kit(eng, false), M = KIT.M(eng), cf = R.cf, W = cf.W, D = cf.D, S = R.S, Lt = telas(eng); telaLivre(Lt, cf.nome);
    const g = new T.Group(); g.name = 'lan:interior'; const baseG = new T.Group(), detG = new T.Group(); g.add(baseG); g.add(detG);
    const Pb = new OD.Pecas(T, K), Pd = new OD.Pecas(T, K), disp = [], A = { disp, _pai: detG }, LZ = KIT.grupoLuz(R);
    const rgb = KIT.mat(eng, 'lan_rgb', (T3) => new T3.MeshBasicMaterial({ color: 0xff00ff, toneMapped: false }));
    const piso = KIT.mat(eng, 'lan_piso', (T3) => new T3.MeshStandardMaterial({ map: KIT.tex(T3, 'lan_piso', 128, 128, (gg, w, h) => { gg.fillStyle = '#27272a'; gg.fillRect(0, 0, w, h); gg.strokeStyle = '#3f3f46'; gg.lineWidth = 3; for (let i = 0; i <= 2; i++) { gg.beginPath(); gg.moveTo(i * 64, 0); gg.lineTo(i * 64, h); gg.moveTo(0, i * 64); gg.lineTo(w, i * 64); gg.stroke(); } }), roughness: 0.35, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    Pb.add(KIT.uvEscala(new T.PlaneGeometry(W - 0.4, D - 0.3), (W - 0.4) / 1.2, (D - 0.3) / 1.2), piso, 0, 0.012, 0, { rx: -Math.PI / 2 });
    const teto = KIT.mat(eng, 'lan_teto', (T3) => new T3.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 })); Pb.add(new T.PlaneGeometry(W - 0.4, D - 0.3), teto, 0, H - 0.5, 0, { rx: Math.PI / 2 });
    /* paredes internas com pintura escura e fita de LED RGB no alto (anima em passo) */
    [[0, -D / 2 + 0.21, W - 0.5, 0], [-W / 2 + 0.21, 0, D - 0.5, Math.PI / 2], [W / 2 - 0.21, 0, D - 0.5, Math.PI / 2]].forEach(([x, z, L_, ry]) => LZ.P(CIRC.ilum[0]).caixa(L_, 0.03, 0.02, x, H - 0.62, z, rgb, { ry }));
    for (let x = -W / 2 + 1.5; x < W / 2 - 1; x += 3) for (let z = -D / 2 + 1.5; z < D / 2 - 1; z += 3) LZ.P(CIRC.ilum[0]).caixa(0.6, 0.04, 0.6, x, H - 0.53, z, K.emissor(0xe0e7ff, 0.9));
    /* PCs */
    const pcs = {}, cores = [0xdc2626, 0x2563eb, 0x16a34a, 0x9333ea, 0xea580c];
    pcsPlano(cf).forEach((pp, i) => {
      const L = KIT.local(Pd, T, pp.x, 0, pp.z, pp.yaw); pcModulo(L, M, K, rgb, pp.fil === 1); const Lc = KIT.local(Pd, T, ...[L.pos(0, 0.62)].map((q) => [q[0], 0, q[1]])[0], pp.yaw); cadeiraGamer(Lc, M, K, cores[i % cores.length]);
      const sc = new T.Mesh(new T.PlaneGeometry(0.54, 0.31), Lt.livre.mat), ps = L.pos(0, -0.163); sc.position.set(ps[0], 1.08, ps[1]); sc.rotation.y = pp.yaw; detG.add(sc);
      const dp = KIT.display(T, 128, 40, '#0b1220'), pm = new T.Mesh(new T.PlaneGeometry(0.15, 0.047), dp.mat), pd = L.pos(0.17, -0.16); pm.position.set(pd[0], 1.2, pd[1]); pm.rotation.y = pp.yaw; detG.add(pm); disp.push(dp);
      const jg = jogador(T, K, cores[(i + 2) % cores.length]), pj = L.pos(0, 0.62); jg.position.set(pj[0], 0, pj[1]); jg.rotation.y = pp.yaw; jg.visible = false; detG.add(jg);
      pcs[pp.id] = { tela: sc, disp: dp, jog: jg };
    });
    /* recepção: balcão em L, PC do atendente (servidor), monitor do cliente com a tabela, impressora, cadeira, quadro de preços */
    const B = BALCAO(cf); { const L = KIT.local(Pd, T, B.x, 0, B.z, 0); L.caixa(B.w, 1.05, 0.6, 0, 0.525, 0, K.pintado(0x312e81)); L.caixa(B.w + 0.1, 0.04, 0.7, 0, 1.07, 0.03, K.pintado(0x0f172a)); L.caixa(B.w, 0.06, 0.02, 0, 0.9, 0.31, rgb); L.caixa(0.6, 1.05, 1.4, B.w / 2 - 0.3, 0.525, -0.9, K.pintado(0x312e81)); L.caixa(0.7, 0.04, 1.5, B.w / 2 - 0.3, 1.07, -0.9, K.pintado(0x0f172a));
      L.caixa(0.12, 0.02, 0.2, -0.4, 1.1, -0.12, M.preto); L.caixa(0.05, 0.22, 0.04, -0.4, 1.2, -0.12, M.preto); L.caixa(0.62, 0.4, 0.03, -0.4, 1.42, -0.12, M.preto, { ry: Math.PI });
      const sv = new T.Mesh(new T.PlaneGeometry(0.58, 0.36), Lt.servidor.mat), p1 = L.pos(-0.4, -0.14); sv.position.set(p1[0], 1.42, p1[1]); sv.rotation.y = Math.PI; detG.add(sv);
      L.caixa(0.44, 0.02, 0.14, -0.4, 1.1, -0.3, M.preto); L.caixa(0.21, 0.46, 0.44, -1.1, 0.3, -0.4, K.pintado(0x0a0a0a));
      L.caixa(0.5, 0.42, 0.45, 0.6, 1.3, -0.15, K.pintado(0xe5e7eb)); L.caixa(0.46, 0.04, 0.3, 0.6, 1.53, -0.15, K.pintado(0x9ca3af)); L.caixa(0.2, 0.06, 0.02, 0.6, 1.35, 0.08, M.preto); L.caixa(0.3, 0.005, 0.2, 0.6, 1.16, 0.18, K.pintado(0xffffff));
      const Lc = KIT.local(Pd, T, B.x - 0.4, 0, B.z - 0.75, Math.PI); cadeiraGamer(Lc, M, K, 0x0ea5e9);
      L.caixa(0.08, 0.12, 0.08, -1.25, 1.15, 0.1, K.pintado(0x16a34a)); L.caixa(0.3, 0.2, 0.02, 0.1, 1.2, 0.3, K.textura('lan_pix', (gg, w, h) => { gg.fillStyle = '#fff'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#0f766e'; gg.font = 'bold 22px system-ui'; gg.textAlign = 'center'; gg.fillText('PIX · cartão', w / 2, 30); gg.fillStyle = '#111'; for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) if ((i * 7 + j * 3) % 4 < 2) gg.fillRect(70 + i * 12, 40 + j * 6, 10, 5); }, 256, 72)); }
    /* [378ª] a tabela estava de lado (as medidas já eram as da parede e ela ainda era girada 90°): saía 80 cm para fora, atravessando a parede */
    Pd.caixa(1.6, 1.0, 0.02, W / 2 - 0.215, 2.1, D / 2 - 2.6, K.textura('lan_precos_' + cf.tarifaH + '_' + cf.tarifa30, (gg, w, h) => { gg.fillStyle = '#0b0b1a'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#67e8f9'; gg.font = 'bold 34px system-ui'; gg.fillText('TABELA DE PREÇOS', 20, 44); gg.font = '24px system-ui'; [['30 minutos', brl(cf.tarifa30)], ['1 hora', brl(cf.tarifaH)], ['3 horas', brl(cf.tarifaH * 3 - 1)], ['Impressão P&B', brl(cf.impPB)], ['Impressão colorida', brl(cf.impCor)], ['Xerox', brl(0.3)], ['Refrigerante lata', brl(5)], ['Salgadinho', brl(4)]].forEach(([a, b], i) => { gg.fillStyle = '#e5e7eb'; gg.fillText(a, 24, 92 + i * 38); gg.fillStyle = '#fde047'; gg.textAlign = 'right'; gg.fillText(b, w - 24, 92 + i * 38); gg.textAlign = 'left'; }); }, 512, 400, { emissive: 0xffffff, emissiveIntensity: 0.35 }), { ry: -Math.PI / 2 });
    /* geladeira de bebidas (porta de vidro, latas) e prateleira de salgadinhos */
    { const L = KIT.local(Pd, T, W / 2 - 0.45, 0, D / 2 - 4.6, -Math.PI / 2); L.caixa(0.65, 1.9, 0.62, 0, 0.95, 0, K.pintado(0xb91c1c)); L.caixa(0.55, 1.5, 0.01, 0, 1.05, 0.315, K.vidro(0xe0f2fe, 0.25)); for (let r = 0; r < 4; r++) { L.caixa(0.55, 0.01, 0.5, 0, 0.45 + r * 0.38, 0, M.inox); for (let i = 0; i < 6; i++) L.cil(0.03, 0.03, 0.12, -0.23 + i * 0.09, 0.52 + r * 0.38, 0.15, K.pintado([0xdc2626, 0x16a34a, 0xf59e0b, 0x1d4ed8][(i + r) % 4]), { seg: 8 }); } L.caixa(0.6, 0.18, 0.02, 0, 1.75, 0.32, K.emissor(0xfef2f2, 1.0)); }
    { const L = KIT.local(Pd, T, W / 2 - 0.3, 0, D / 2 - 5.6, -Math.PI / 2); const md = K.madeira(0x92400e);
      /* [378ª] a prateleira de salgadinhos era um bloco maciço e os pacotes ficavam dentro da madeira, sem aparecer: agora tem fundo, lados e prateleiras */ L.caixa(0.9, 1.4, 0.02, 0, 0.7, -0.215, md); [-0.44, 0.44].forEach((q) => L.caixa(0.02, 1.4, 0.33, q, 0.7, -0.04, md)); [0.29, 0.71, 1.13, 1.39].forEach((q) => L.caixa(0.86, 0.02, 0.33, 0, q, -0.04, md)); L.caixa(0.86, 0.28, 0.33, 0, 0.14, -0.04, md); for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) L.caixa(0.13, 0.2, 0.08, -0.34 + i * 0.17, 0.4 + r * 0.42, 0.06, K.pintado([0xf59e0b, 0xdc2626, 0x16a34a, 0x7c3aed, 0x0ea5e9][(i + r * 2) % 5])); }
    /* canto dos consoles: TV na parede do fundo, rack, 2 pufes */
    { const L = KIT.local(Pd, T, W / 2 - 1.8, 0, -D / 2 + 0.22, 0), w = 1.3, h = w * 0.5625; L.caixa(w + 0.03, h + 0.03, 0.04, 0, 1.45, 0, M.preto); const tv = new T.Mesh(new T.PlaneGeometry(w, h), Lt.jogos[2].mat), pt = L.pos(0, 0.022); tv.position.set(pt[0], 1.45, pt[1]); detG.add(tv); R.tvConsole = tv;
      L.caixa(1.4, 0.45, 0.4, 0, 0.225, 0.2, K.pintado(0x1f2937)); L.caixa(0.3, 0.07, 0.25, -0.3, 0.485, 0.2, K.pintado(0xf8fafc)); L.caixa(0.27, 0.06, 0.2, 0.3, 0.48, 0.2, M.preto);
      [-0.45, 0.45].forEach((x, i) => { L.esfera(0.38, x, 0.25, 1.9, K.tecido(i ? 0x7c3aed : 0xf97316), { seg: 14, segV: 8 }); L.caixa(0.14, 0.04, 0.09, x, 0.62, 1.75, M.preto); }); }
    /* bebedouro e lixeira perto da entrada */
    { const L = KIT.local(Pd, T, -W / 2 + 0.35, 0, D / 2 - 0.9, Math.PI / 2); L.caixa(0.32, 1.05, 0.32, 0, 0.525, 0, K.pintado(0xe5e7eb)); L.cil(0.13, 0.13, 0.36, 0, 1.25, 0, K.vidro(0x7dd3fc, 0.4), { seg: 12 }); L.cil(0.15, 0.13, 0.4, 0.55, 0.2, 0, K.pintado(0x16a34a), { seg: 12 }); }
    /* quadro elétrico, rack, splits */
    KIT.quadroEl(R, A, { x: W / 2 - 0.21, y: 1.45, z: D / 2 - 3.9, yaw: -Math.PI / 2, k: 0, sub: 'esc', titulo: 'QDC — LAN HOUSE', linhas: [{ rot: 'Geral', itens: [{ key: 'M|*', rot: 'GERAL', geral: true }] }].concat(KIT.SUBS.map((sb) => ({ rot: sb.rot, itens: KIT.itensAndar(0, sb.id, CIRC[sb.id]) }))) });
    if (window.KitRedeReal) Pd.tubo([[-3.0, 1.62, -D / 2 + 0.45], [-3.0, H - 0.5, -D / 2 + 0.45]], 0.03, K.pintado(0x2563eb), { seg: 8 });   /* [262ª] rack real (KitRedeReal): feixe até o forro */
    else KIT.rackEl(R, A, { x: -W / 2 + 0.45, y: 0, z: -D / 2 + 0.3 + 0.05, yaw: 0, k: 0, circ: CIRC.esc[2], hTeto: H - 0.5 });
    [-2.5, 1.5].forEach((x, i) => KIT.splitEl(R, A, detG, x, 2.75, -D / 2 + 0.2, 0, CIRC.ac[i]));
    KIT.redeDisp(A, 'esc', CIRC.esc[2], (est) => { R.redeEst = est; });
    /* 2 luzes reais (sem sombra) no circuito do salão — o salão é escuro de propósito (telas e RGB), mas precisa enxergar à noite */
    [[-2.2, -1.0], [2.6, 1.6]].forEach(([x, z]) => { const l = new T.PointLight(0xe0e7ff, 1.1, 10, 1.6); l.position.set(x, H - 0.8, z); l.castShadow = false; detG.add(l); KIT.carga(A, 'ilum', CIRC.ilum[0], (on) => { l.visible = !!on; }); });
    Pb.finalizar(baseG); Pd.finalizar(detG); LZ.finalizar(detG, A);
    KIT.carga(A, 'ilum', CIRC.ilum[0], KIT.cargaMat(eng, KIT.malhasCom(baseG, [teto])));
    R.pcs = pcs; R.servidor = true;
    return Object.assign(A, { g, zonas: [{ nome: 'lan:base', g: baseG }, { nome: 'lan:det', g: detG }], disp, liberar: () => { R.pcs = null; R.tvConsole = null; R.quadro = null; } });
  }
  /** atualiza telas, jogadores, displays de tempo e o RGB */
  function aplicar3D(R, S, dt) {
    const Lt = telas(R.eng), o = R.obj, luz = energia(o, S), rede = R.redeEst == null || R.redeEst === 'ok';
    const off = KIT.telaDesligada(R.eng); Lt.t += dt;
    if (R.pcs) {
      if ((R.tJ = (R.tJ || 0) + dt) > 0.12 && R.eng._lanTelasQuadro !== R.eng._frameCount) { R.tJ = 0; R.eng._lanTelasQuadro = R.eng._frameCount; animarJogos(Lt, Lt.t); }
      S.pcs.forEach((p) => { const V = R.pcs[p.id]; if (!V) return; const ok = energiaPc(o, S, p);
        V.tela.material = !ok ? off : p.estado === 'manut' ? Lt.manut.mat : !rede ? Lt.semRede.mat : p.estado === 'uso' ? Lt.jogos[p.jogo % 4].mat : p.estado === 'esgotado' ? Lt.esgot.mat : Lt.livre.mat;
        V.jog.visible = p.estado === 'uso' || p.estado === 'esgotado';
        V.disp.escrever(!ok ? [{ t: '', h: 1 }] : p.estado === 'uso' ? [{ t: p.id + ' ⏱ ' + fmt(p.resta), h: 1, cor: p.resta < 5 ? '#f87171' : '#a7f3d0' }] : [{ t: p.id + ' · ' + (p.estado === 'esgotado' ? 'FIM' : p.estado === 'manut' ? 'MANUT' : 'LIVRE'), h: 1, cor: '#c7d2fe' }]); });
      if (R.tvConsole) R.tvConsole.material = luz && KIT.energ(o, 0, 'esc', CIRC.esc[2]) ? Lt.jogos[2].mat : off;
      if ((R.tS = (R.tS || 0) + dt) > 1) { R.tS = 0; telaServidor(Lt, o, S); }
    }
    const rgb = R.eng._kitPredioMats && R.eng._kitPredioMats.get('lan_rgb'); if (rgb) rgb.color.setHSL((Lt.t * 0.08) % 1, 0.9, 0.55);
  }

  /* ─────────── sistema da recepção (HUD) ─────────── */
  function hudLan(R) {
    if (R.hud2) { R.hud2.remove(); R.hud2 = null; return; }
    const cont = (window.View3D && View3D._container && (View3D._container.querySelector('.view3d-wrap') || View3D._container)) || document.body, h = document.createElement('div'); R.hud2 = h;
    if (!document.getElementById('lanHudCss')) { const st = document.createElement('style'); st.id = 'lanHudCss'; st.textContent = '.lan-hud button{background:#1e293b;color:#e5e7eb;border:1px solid #475569;border-radius:4px;padding:1px 6px;font-size:11px;cursor:pointer;margin:2px 2px 0 0}.lan-hud button:hover{background:#334155}.lan-hud select,.lan-hud input[type=number]{width:auto!important;background:#0f172a;color:#e5e7eb;border:1px solid #475569;border-radius:4px;font-size:11px;padding:1px 4px}'; document.head.appendChild(st); }
    h.className = 'arranhaCompacto-elevador lan-hud'; h.style.maxWidth = 'min(96%, 760px)'; cont.appendChild(h); ['pointerdown', 'mousedown', 'wheel', 'keydown'].forEach((ev) => h.addEventListener(ev, (x) => x.stopPropagation()));
    const render = () => {
      if (!h.isConnected) return; const S = R.S, o = R.obj, cf = cfgDe(o), uso = S.pcs.filter((p) => p.estado === 'uso').length;
      h.innerHTML = '<div class="arranhaCompacto-el-cab">🖥️ Controle de tempo — LAN HOUSE ' + KIT.esc(cf.nome) + ' <button type="button" class="arranhaCompacto-x" title="Fechar">✕</button></div>'
        + '<div style="font-size:12px;margin-bottom:6px">💰 Caixa: <b>' + brl(S.caixa) + '</b> · 🖥️ ' + uso + '/16 em uso · 👥 ' + S.clientes + ' clientes · 🖨️ ' + S.imp + ' págs · ⚡ ' + (energia(o, S) ? 'energia ok' : '<b style="color:#ef4444">sem energia</b>') + ' · relógio ' + LAN.vel + '× <select data-vel>' + [1, 10, 60, 300].map((v) => '<option value="' + v + '"' + (v === LAN.vel ? ' selected' : '') + '>' + v + '×</option>').join('') + '</select> <label><input type="checkbox" data-auto' + (cf.auto ? ' checked' : '') + '> movimento automático</label></div>'
        + '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4px">' + S.pcs.map((p) => '<div style="background:' + (p.estado === 'uso' ? '#052e16' : p.estado === 'esgotado' ? '#450a0a' : p.estado === 'manut' ? '#422006' : '#0b1220') + ';border:1px solid #334155;border-radius:6px;padding:4px 6px;font-size:11px"><b>' + p.id + '</b> ' + (p.estado === 'uso' ? '⏱ <b>' + fmt(p.resta) + '</b><br>' + KIT.esc(p.cliente.slice(0, 16)) + ' · ' + JOGOS[p.jogo % 4] : p.estado === 'esgotado' ? '<b style="color:#fca5a5">tempo esgotado</b><br>' + KIT.esc(p.cliente.slice(0, 16)) : p.estado === 'manut' ? '🔧 manutenção<br>&nbsp;' : 'livre<br>&nbsp;') + '<br><button data-v="' + p.id + '|30">+30m</button><button data-v="' + p.id + '|60">+1h</button>' + (p.estado === 'uso' || p.estado === 'esgotado' ? '<button data-e="' + p.id + '">⏹</button>' : '') + '<button data-m="' + p.id + '" title="Manutenção">🔧</button></div>').join('') + '</div>'
        + '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:6px;font-size:12px">🖨️ Impressão: <input data-pg type="number" min="1" max="200" value="1" style="width:56px"> pág. <button data-imp="0">P&B (' + brl(cf.impPB) + ')</button><button data-imp="1">Colorida (' + brl(cf.impCor) + ')</button> · Tabela: 30 min ' + brl(cf.tarifa30) + ' · 1 h ' + brl(cf.tarifaH) + '</div>'
        + '<div class="arranhaCompacto-el-dica" style="max-height:80px;overflow:auto">' + (S.hist.length ? S.hist.map(KIT.esc).join('<br>') : 'Sem movimento ainda.') + '</div>';
    };
    h.addEventListener('change', (x) => { const t = x.target; if (t.dataset.vel != null) LAN.vel = +t.value; if (t.dataset.auto != null) { const o = R.obj; salvarCfg(o, { auto: t.checked }); } render(); });
    h.addEventListener('click', (x) => {
      const t = x.target, o = R.obj; if (t.closest('.arranhaCompacto-x')) { h.remove(); R.hud2 = null; return; }
      if (t.dataset.v) { const [id, m] = t.dataset.v.split('|'); const r = vender(o, id, +m); if (!r.ok) KIT.toast('⛔ ' + r.erro, 'aviso'); }
      if (t.dataset.e) encerrar(o, t.dataset.e); if (t.dataset.m) manutencao(o, t.dataset.m);
      if (t.dataset.imp != null) { const pg = cl(Math.round(+h.querySelector('[data-pg]').value || 1), 1, 200); const v = imprimir(o, pg, t.dataset.imp === '1'); KIT.toast('🖨️ ' + pg + ' página(s) — ' + brl(v)); }
      render();
    });
    render(); R.hudRender = render;
  }
  function salvarCfg(o, patch) { const c = Object.assign({}, o.lanCfg || {}, patch); if (window.InfraTipos && InfraTipos.paraTodos) { InfraTipos.paraTodos(o.id, (x) => { x.lanCfg = c; }); InfraTipos.salvar(null, { simulacao: true }); } else o.lanCfg = c; }

  /* ─────────── runtime ─────────── */
  function iniciarR(R, g0) {
    const ext = KIT.luzesExt(R, g0); R.instExt = () => ext(KIT.energ(R.obj, 0, 'ilum', CIRC.ilum[1]) && energia(R.obj, estadoDe(R.obj)));
    R.S = estadoDe(R.obj); R.tGrava = 0; R.portaK = 0; R.portas = ['portaE', 'portaD'].map((n) => g0.children.find((x) => x.userData && x.userData.parte === n)).filter(Boolean); R.portas.forEach((p) => { p.userData.x0 = p.position.x; });
  }
  function passo(R, dt, rel, view, viajando, dtReal) {
    const S = R.S = estadoDe(R.obj); logica(R.obj, S, dtReal || dt); aplicar3D(R, S, dt);
    R.tGrava += dtReal || dt; if (S.sujo && R.tGrava > 3) { R.tGrava = 0; gravar(R.obj, S); }
    if (R._disjAnt !== S.disjuntor) { R._disjAnt = S.disjuntor; KIT._ver++; }
    if (R.hud2 && (R.tH = (R.tH || 0) + dt) > 0.5) { R.tH = 0; if (!rel || rel.dist > 3 || !R.hud2.isConnected) { if (R.hud2) R.hud2.remove(); R.hud2 = null; } else R.hudRender && R.hudRender(); }
    if (rel) { const xP = R.cf.xP, d = Math.hypot(rel.p.x - xP, rel.p.z - R.cf.D / 2), alvo = d < 3 && rel.pes < 2 && energia(R.obj, S) ? 1 : 0; R.portaK += (alvo - R.portaK) * Math.min(1, dt * 4); R.portas.forEach((p) => { p.position.x = p.userData.x0 + Math.sign(p.userData.x0 - xP) * 0.95 * R.portaK; }); }
  }
  function acao(R, rel) {
    if (!rel.dentro) return null; const cf = R.cf, o = R.obj, S = R.S, B = BALCAO(cf);
    if (Math.abs(rel.p.x - B.x) < B.w / 2 + 0.6 && Math.abs(rel.p.z - B.z) < 1.4) return { id: 'lan-recepcao', m: null, rotulo: 'abrir o sistema da recepção (controle de tempo)', executar: () => hudLan(R) };
    let best = null, bd = 0.85; pcsPlano(cf).forEach((pp) => { const fx = pp.x + Math.sin(pp.yaw) * 0.6, fz = pp.z + Math.cos(pp.yaw) * 0.6, d = Math.hypot(rel.p.x - fx, rel.p.z - fz); if (d < bd) { bd = d; best = pp; } });
    if (!best) return null; const p = pcDe(S, best.id);
    if (p.estado === 'uso') return { id: 'lan-pc', m: null, rotulo: 'ver o tempo do ' + p.id, executar: () => KIT.toast('🖥️ ' + p.id + ': ' + fmt(p.resta) + ' restante(s) — ' + p.cliente + ' jogando ' + JOGOS[p.jogo % 4]) };
    if (p.estado === 'esgotado') return { id: 'lan-pc', m: null, rotulo: 'liberar o ' + p.id + ' (tempo esgotado)', executar: () => { encerrar(o, p.id); } };
    if (p.estado === 'manut') return { id: 'lan-pc', m: null, rotulo: 'tirar o ' + p.id + ' da manutenção', executar: () => { manutencao(o, p.id, false); } };
    return { id: 'lan-pc', m: null, rotulo: 'usar o ' + p.id + ' — 1 h por ' + brl(cf.tarifaH), executar: () => { const r = vender(o, p.id, 60, 'Você'); KIT.toast(r.ok ? '🎮 ' + p.id + ': 1 h liberada (' + brl(r.valor) + ')' : '⛔ ' + r.erro, r.ok ? 'ok' : 'aviso'); } };
  }
  const RUN = KIT.criarRuntime({ nome: 'lan', rotulo: 'Lan house', cfg: cfgDe, andar: interior, iniciar: iniciarR, passo, acao, alcance: 30, kMax: () => 0, margem: 0.5, descartar: (R) => { if (R.hud2) { R.hud2.remove(); R.hud2 = null; } } });

  /* ─────────── estruturas (colisão andando), painel, registro ─────────── */
  KIT.estruturas(TIPO, (o) => {
    const cf = cfgDe(o), w = cf.W / 2, d = cf.D / 2, xP = cf.xP, B = BALCAO(cf);
    const out = { paredes: [[-w, -d, w, -d, 0, H, 0.2], [-w, -d, -w, d, 0, H, 0.2], [w, -d, w, d, 0, H, 0.2], [-w, d, xP - 1, d, 0, H, 0.15], [xP + 1, d, w, d, 0, H, 0.15], [xP - 1, d, xP + 1, d, 2.5, H, 0.15]], lajes: [{ x: 0, z: 0, w: cf.W, d: cf.D, y: 0.02 }, { x: 0, z: 0, w: cf.W, d: cf.D, y: H + 0.3 }], blocos: [], raio: Math.hypot(cf.W, cf.D) / 2 + 4 };
    pcsPlano(cf).forEach((p) => { const lat = Math.abs(Math.sin(p.yaw)) > 0.5; out.blocos.push({ x: p.x, z: p.z, w: lat ? 0.62 : 1.0, d: lat ? 1.0 : 0.62, y0: 0, y1: 0.78 }); });
    out.blocos.push({ x: B.x, z: B.z, w: B.w, d: 0.6, y0: 0, y1: 1.08 }, { x: B.x + B.w / 2 - 0.3, z: B.z - 0.9, w: 0.6, d: 1.4, y0: 0, y1: 1.08 }, { x: w - 0.45, z: d - 4.6, w: 0.62, d: 0.65, y0: 0, y1: 1.9 }, { x: w - 0.3, z: d - 5.6, w: 0.35, d: 0.9, y0: 0, y1: 1.4 });
    return out;
  });
  function painel(obj) {
    const S = estadoDe(obj), c = cfgDe(obj), uso = S.pcs.filter((p) => p.estado === 'uso').length;
    return '<div class="map-panel-section lanh"><div class="map-panel-section-title">🎮 Lan house</div>'
      + '<label class="map-panel-field"><span>Nome</span><input data-l="nome" value="' + KIT.esc(c.nome) + '" maxlength="16"></label>'
      + '<label class="map-panel-field"><span>1 hora (R$)</span><input data-l="tarifaH" type="number" step="0.5" min="0" value="' + c.tarifaH + '"></label><label class="map-panel-field"><span>30 min (R$)</span><input data-l="tarifa30" type="number" step="0.5" min="0" value="' + c.tarifa30 + '"></label>'
      + '<label class="map-panel-field"><span>Movimento automático</span><input data-l="auto" type="checkbox"' + (c.auto ? ' checked' : '') + '></label>'
      + '<div style="font-size:11px;line-height:1.5">🖥️ ' + uso + '/16 PCs em uso · 💰 caixa ' + brl(S.caixa) + ' · 👥 ' + S.clientes + ' clientes · 🖨️ ' + S.imp + ' págs · ⚡ ' + (energia(obj, S) ? 'energia ok' : '<b style="color:#ef4444">sem energia</b>') + '</div>' + KIT.htmlInfra(obj)
      + '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px"><button class="btn sm primary" data-l-ok>Aplicar</button><button class="btn sm" data-l-v>▶ Vender 1 h (próximo livre)</button><button class="btn sm" data-l-z>Zerar caixa</button></div></div>';
  }
  function wire(panel, obj, ctx, salvar) {
    const q = (s) => panel.querySelector('.lanh ' + s); if (!q('[data-l-ok]')) return;
    q('[data-l-ok]').addEventListener('click', () => salvar({ lanCfg: Object.assign({}, obj.lanCfg || {}, { nome: q('[data-l="nome"]').value.trim() || 'GAME OVER', tarifaH: Math.max(0, +q('[data-l="tarifaH"]').value || 4), tarifa30: Math.max(0, +q('[data-l="tarifa30"]').value || 2.5), auto: q('[data-l="auto"]').checked }) }));
    q('[data-l-v]').addEventListener('click', () => { const r = vender(obj, null, 60); KIT.toast(r.ok ? '🎮 ' + r.id + ': 1 h (' + brl(r.valor) + ')' : '⛔ ' + r.erro, r.ok ? 'ok' : 'aviso'); });
    q('[data-l-z]').addEventListener('click', () => { const S = estadoDe(obj); S.caixa = 0; S.hist = []; S.sujo = true; KIT.toast('💰 Caixa zerado.'); });
  }
  const colisores = (W, D) => { const xP = -W / 2 + 3; return [[0, -D / 2 + 0.1, W, 0.2, H], [-W / 2 + 0.1, 0, 0.2, D, H], [W / 2 - 0.1, 0, 0.2, D, H], [(-W / 2 + xP - 1) / 2, D / 2 - 0.1, xP - 1 + W / 2, 0.2, H], [(xP + 1 + W / 2) / 2, D / 2 - 0.1, W / 2 - xP - 1, 0.2, H]]; };
  /* [262ª] rack 12U de parede (fundo) com patch panel, switch 24p PoE e nobreak — objetos de rede do app (KitRedeReal) */
  if (window.KitRedeReal) KitRedeReal.registrar(TIPO, (o) => { const cf = cfgDe(o); return { nome: 'Lan house ' + cf.nome, rack: { lx: -3.0, lz: -cf.D / 2 + 0.2 + 0.245, yaw: 0, elev: 1.0, us: 12, prof: 450 }, sw: { nome: 'Switch 24p PoE', hostname: 'SW-LAN', poe: true }, cordoes: 16 }; });
  KIT.registrarTipo(TIPO, { rotulo: 'Lan house', categoria: 'cidade', perfil: { w: 12, d: 10, h: 4, y0: 0, color: 0x312e81 }, icone: '<rect x="3" y="4" width="18" height="12" rx="1"/><path d="M8 20h8M12 16v4"/><path d="M7 10l2-2 2 2M15 9h3"/>',
    od: { rotulo: 'Lan house', padrao: 'loja', naoApoio: true, semEmpilhar: true, painelExtra: painel, wireExtra: wire, modelos: { loja: { rotulo: 'Lan house — 16 PCs gamer, recepção e consoles', info: 'Objeto único: interior montado só perto', w: 12, d: 10, h: 4, build: construir, depois: RUN.depois, colisores } } } });
  KIT.docs(TIPO, {
    r: 'Lan house de bairro montada como um objeto só: fachada de vidro escurecido com porta automática, letreiro "LAN HOUSE" em neon e adesivos (games, Wi-Fi, impressão, xerox). Dentro: 16 computadores gamer em baias (6 na parede e uma ilha de 2 × 5), cada um com monitor de 24", gabinete com ventoinhas RGB, teclado, mouse, headset e cadeira gamer; recepção com balcão, PC do atendente (servidor do controle de tempo), impressora multifuncional, quadro de preços, geladeira de bebidas e prateleira de salgadinhos; canto dos consoles com TV e pufes; fita de LED RGB, splits, quadro elétrico e rack de rede.',
    u: 'Catálogo › Cidade › Lan house. No "Ver em 3D", entre pela porta automática. No balcão, E abre o sistema da recepção (controle de tempo): vender +30 min ou +1 h para cada PC, encerrar a sessão, pôr em manutenção, vender impressões, ver o caixa e o histórico, mudar a velocidade do relógio e ligar o movimento automático. Diante de um PC, E usa o PC por 1 h (ou mostra o tempo restante, ou libera quando o tempo acabou). O painel de propriedades muda o nome, a tabela de preços e o movimento automático.',
    faz: ['Cada PC passa por livre → em uso (tempo comprado contando para baixo, jogador sentado, jogo na tela e o tempo restante na janelinha do canto) → tempo esgotado (tela vermelha, bipe) → livre.', 'Movimento automático: clientes chegam em intervalos sorteados (semente fixa), compram 30 min a 2 h e vão embora quando o tempo acaba; às vezes alguém só imprime.', 'O relógio da loja anda 60× por padrão (1 s real = 1 min); dá para usar 1×, 10× ou 300×.', 'Sem energia (disjuntor geral, circuito dos PCs no quadro ou falta na cidade) as telas apagam e o tempo para de contar; sem internet (rack desligado ou sem operadora), as telas mostram "SEM REDE".', 'O estado (caixa, clientes, impressões, histórico e cada PC) fica gravado em obj.lanHouse e continua valendo com o interior descartado.'],
    pode: ['Vender tempo, encerrar e pôr PCs em manutenção.', 'Vender impressões P&B e coloridas.', 'Por script: LanHouse.vender(id, pc, minutos, cliente), LanHouse.encerrar(id, pc), LanHouse.manutencao(id, pc, ligado), LanHouse.imprimir(id, paginas, colorida), LanHouse.estado(id) e LanHouse.velocidade(x). O PC é o número (1 a 16) ou o nome ("PC07").'],
    teclas: ['E no balcão: sistema da recepção', 'E diante de um PC: usar / ver tempo / liberar'],
    m: 'Loja de 12 × 10 m, pé-direito de 3,6 m (forro a 3,1 m). Baia: mesa de 100 × 62 cm a 75 cm do chão, monitor de 24" (53 × 30 cm de tela), corredores de 1,5 a 2,5 m. Lan houses típicas têm 25–60 m² e 10–25 máquinas; cobram por hora, com controle de tempo por um programa cliente/servidor (o servidor fica na recepção).',
    f: 'Arquivo js/objetos/od-lan-house.js, sobre o kit de edifícios (window.Kit, em js/objetos/od-estacionamento.js), como a lavanderia. O interior só é montado com a câmera a menos de 30 m. As telas dos 4 jogos são 4 canvas compartilhados redesenhados a ~8 fps (não um por PC); a tela de bloqueio, a de tempo esgotado e a do servidor também são compartilhadas; só a janelinha do tempo é um display por PC, redesenhado quando o texto muda.',
  });
  KIT.instalacoes(TIPO, { cfg: cfgDe, andares: () => [0], circuitos: () => CIRC, tensao: '220/127 V', rack: CIRC.esc[2],
    especial: (o, key) => (key === 'M|*' ? estadoDe(o).disjuntor : null), especialSet: (o, key, v) => { if (key !== 'M|*') return false; const S = estadoDe(o); S.disjuntor = !!v; S.sujo = true; return true; } });
  KIT.consumidor(TIPO, (o) => { const S = estadoDe(o); if (!S.disjuntor || o.ligado === false) return 0; return S.pcs.reduce((a, p) => a + (p.estado === 'uso' ? 350 : p.estado === 'manut' ? 0 : 60), 0) + (KIT.energ(o, 0, 'ilum') ? 900 : 0) + (KIT.energ(o, 0, 'ac') ? 5400 : 0) + 800; });
  const objDe = (id) => { if (id && typeof id === 'object') return id; const m = KIT.mapa(); return (m && (m.objects || []).find((o) => o.id === id)) || (RUN.RT.get(id) || {}).obj || null; };
  window.LanHouse = {
    vender: (id, pc, min, cliente) => { const o = objDe(id); return o ? vender(o, pc, min, cliente) : { ok: false, erro: 'objeto não encontrado' }; },
    encerrar: (id, pc) => { const o = objDe(id); return o ? encerrar(o, pc) : false; },
    manutencao: (id, pc, on) => { const o = objDe(id); return o ? manutencao(o, pc, on) : false; },
    imprimir: (id, pag, cor) => { const o = objDe(id); return o ? imprimir(o, Math.max(1, +pag || 1), !!cor) : 0; },
    estado: (id) => { const o = objDe(id); if (!o) return null; const S = estadoDe(o); return { caixa: S.caixa, clientes: S.clientes, impressoes: S.imp, energia: energia(o, S), historico: S.hist.slice(), pcs: S.pcs.map((p) => ({ id: p.id, estado: p.estado, restanteMin: +p.resta.toFixed(1), cliente: p.cliente, jogo: JOGOS[p.jogo % 4] })) }; },
    velocidade: (x) => { if (x != null) LAN.vel = cl(+x || 60, 1, 3600); return LAN.vel; },
    abrirRecepcao: (id) => { const R = RUN.RT.get(id); if (R) hudLan(R); return !!R; },
    RT: RUN.RT, estadoDe, logica, pcsPlano, cfgDe, LAN, JOGOS,
  };
})();
