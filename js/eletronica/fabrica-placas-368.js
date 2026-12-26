/* =====================================================================================================================
 * js/eletronica/fabrica-placas-368.js — [368ª rodada, lote 6] FÁBRICA DE PLACAS (window.Fabrica368): o app completo para as placas da Bancada de
 * eletrônica — ✏️ desenhar/rotear as trilhas → ⚙️ fabricar (fresadora CNC ou corrosão química) → 🔥 soldar → 🧪 testar — e as MÁQUINAS do processo
 * como objetos do catálogo (js/objetos: estação de solda de bancada, estação de ar quente, cuba de corrosão, insoladora UV, laminadora de
 * transferência térmica, furadeira de PCB, guilhotina, máquina de solda por onda, forno de refusão).
 *
 * Pedido (resumido): "verifique se já existe um app que comande a fresadora [...] cortar placas, raspar o cobre, encaixar relés/LEDs/terminais e
 * soldar. Se não houver máquina de solda, adicione. Faça um app completo: desenhar trilhas → fresar → soldar → testar. Pesquise as máquinas
 * (funcionamento, medidas, painéis, corrosão química) e coloque-as no catálogo."
 * Já existia (281ª): Fresadora CNC 3018 + Estação automatizada de solda/teste/reparo (js/eletronica/fabricacao.js), que fabricavam a PCB das
 * PROTOBOARDS. Agora o painel delas também lista as placas da Bancada de eletrônica (as trilhas roteadas aqui vão para a fresa e para os braços).
 *
 * Estado da placa (placa.fab, gravado no objeto): { trilhas:[{ no, pts:[[x,y]…] (mm da placa) }], metodo:'cnc'|'quimica', cortada, limpa, isolada,
 * furada, soldas:{ 'comp|pino': true }, teste:{ ok, falhas:[…] } }. No 3D da bancada, uma placa com fab mostra o cobre inteiro até ser isolada,
 * as trilhas roteadas depois disso e a solda só nos pinos soldados.
 * JavaScript global puro; file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, ty) => { try { Utils.toast(t, { type: ty || 'info', duration: 2600 }); } catch (e) { /* ignora */ } };
  const B = () => window.Bancada368;
  const PASSO = 0.635, LARG = 0.8, FOLGA = 0.4, GRADE_MAO = 1.27;

  /* ─────────────────────────── pads e redes de uma placa ─────────────────────────── */
  /** pads da placa (mm locais) com o nó elétrico que as TRILHAS desta placa devem formar */
  function padsDe(circ, placa) {
    const pads = [], idx = new Map();
    circ.comps.filter((c) => c.pl === placa.id).forEach((c) => B().pinosGlobais(circ, c).forEach((p, i) => { idx.set(c.id + '|' + p.n, pads.length); pads.push({ x: p.x - placa.x, y: p.y - placa.y, k: c.id, p: p.n, i, no: -1 }); }));
    const pai = pads.map((_, i) => i), f = (i) => { while (pai[i] !== i) { pai[i] = pai[pai[i]]; i = pai[i]; } return i; };
    circ.fios.forEach((fi) => { if (fi.tipo !== 'trilha') return; const a = idx.get(fi.a.c + '|' + fi.a.p), b = idx.get(fi.b.c + '|' + fi.b.p); if (a != null && b != null) pai[f(a)] = f(b); });
    const nos = new Map(); pads.forEach((p, i) => { const r = f(i); if (!nos.has(r)) nos.set(r, nos.size); p.no = nos.get(r); });
    const contagem = new Map(); pads.forEach((p) => contagem.set(p.no, (contagem.get(p.no) || 0) + 1)); pads.forEach((p) => { if (contagem.get(p.no) < 2) p.so = true; });
    return pads;
  }
  /* ─────────────────────────── roteador (Lee/BFS numa grade de 1,27 mm) ─────────────────────────── */
  function rotear(circ, placa) {
    /* duas ordens (redes grandes primeiro — alimentação — e pequenas primeiro); fica a que deixa menos ligações sem caminho */
    const a = rotear1(circ, placa, true), b = rotear1(circ, placa, false); const r = a.falhas.length <= b.falhas.length ? a : b;
    r.jumpers = r.falhas.map((f) => ({ a: { c: f.a.k, p: f.a.p }, b: { c: f.b.k, p: f.b.p } })); return r;
  }
  function rotear1(circ, placa, grandes) {
    const pads = padsDe(circ, placa), W = Math.ceil(placa.w / PASSO) + 1, H = Math.ceil(placa.h / PASSO) + 1, occ = new Int32Array(W * H).fill(-1);
    const cel = (x, y) => [Math.round(x / PASSO), Math.round(y / PASSO)], dentro = (i, j) => i >= 1 && j >= 1 && i < W - 1 && j < H - 1;
    const marcar = (i, j, no, r) => { for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < W && y < H && occ[y * W + x] === -1) occ[y * W + x] = no; } };
    const livre = (i, j, no) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const x = i + a, y = j + b; if (x < 0 || y < 0 || x >= W || y >= H) return false; const o = occ[y * W + x]; if (o !== -1 && o !== no) return false; } return true; };
    pads.forEach((p) => { const [i, j] = cel(p.x, p.y); marcar(i, j, p.no, 2); });
    const trilhas = [], falhas = [], porNo = new Map(); pads.forEach((p) => { if (!p.so) (porNo.get(p.no) || porNo.set(p.no, []).get(p.no)).push(p); });
    /* redes menores primeiro (curtas atrapalham menos) */
    [...porNo.entries()].sort((a, b) => (grandes ? b[1].length - a[1].length : a[1].length - b[1].length)).forEach(([no, ps]) => {
      const arvore = new Set(); const [i0, j0] = cel(ps[0].x, ps[0].y); arvore.add(j0 * W + i0);
      for (let k = 1; k < ps.length; k++) {
        const [ti, tj] = cel(ps[k].x, ps[k].y), dist = new Int32Array(W * H).fill(-1), fila = new Int32Array(W * H); let ini = 0, fim = 0;
        arvore.forEach((c) => { dist[c] = 0; fila[fim++] = c; }); let achou = -1;
        while (ini < fim) { const c = fila[ini++], i = c % W, j = (c / W) | 0; if (i === ti && j === tj) { achou = c; break; } for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + di, y = j + dj, n = y * W + x; if (!dentro(x, y) || dist[n] !== -1) continue; if (!(x === ti && y === tj) && !livre(x, y, no)) continue; dist[n] = dist[c] + 1; fila[fim++] = n; } }
        if (achou < 0) { falhas.push({ no, a: ps[0], b: ps[k] }); continue; }
        const cam = []; let c = achou; while (dist[c] > 0) { cam.push(c); const i = c % W, j = (c / W) | 0; let prox = -1; for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = (j + dj) * W + (i + di); if (dist[n] === dist[c] - 1) { prox = n; break; } } if (prox < 0) break; c = prox; } cam.push(c);
        cam.forEach((q) => { arvore.add(q); marcar(q % W, (q / W) | 0, no, 0); });
        /* polilinha só com as quinas */
        const pts = []; cam.forEach((q, n) => { const x = (q % W) * PASSO, y = ((q / W) | 0) * PASSO; if (n > 0 && n < cam.length - 1) { const a = cam[n - 1], b = cam[n + 1]; if ((a % W === q % W && b % W === q % W) || (((a / W) | 0) === ((q / W) | 0) && ((b / W) | 0) === ((q / W) | 0))) return; } pts.push([+x.toFixed(3), +y.toFixed(3)]); });
        pts[0] = [ps[k].x, ps[k].y].map((v) => +v.toFixed(3));   /* começa exatamente no centro do pad */
        trilhas.push({ no, pts });
      }
    });
    return { trilhas, falhas, pads };
  }
  const dSeg0 = (px, py, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, u = L ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / L)) : 0; return Math.hypot(px - a[0] - u * dx, py - a[1] - u * dy); };
  /** cobre contínuo: union-find de pads + trilhas (trilha toca pad; trilha encosta noutra trilha) + jumpers → find(i) dos pads */
  function conexoes(pads, trilhas, jumpers) {
    const n = pads.length, pai = []; for (let i = 0; i < n + trilhas.length; i++) pai.push(i); const f = (i) => { while (pai[i] !== i) { pai[i] = pai[pai[i]]; i = pai[i]; } return i; }, u = (a, b) => { pai[f(a)] = f(b); };
    const toca = (x, y, t, tol) => { for (let k = 1; k < t.pts.length; k++) if (dSeg0(x, y, t.pts[k - 1], t.pts[k]) < tol) return true; return t.pts.length === 1 && Math.hypot(x - t.pts[0][0], y - t.pts[0][1]) < tol; };
    trilhas.forEach((t, ti) => { pads.forEach((p, i) => { if (toca(p.x, p.y, t, LARG / 2 + 0.85)) u(i, n + ti); }); });
    for (let a = 0; a < trilhas.length; a++) for (let b = a + 1; b < trilhas.length; b++) { const A = trilhas[a], B2 = trilhas[b]; if (A.pts.some(([x, y]) => toca(x, y, B2, LARG * 0.9)) || B2.pts.some(([x, y]) => toca(x, y, A, LARG * 0.9))) u(n + a, n + b); }
    (jumpers || []).forEach((j) => { const a = pads.findIndex((p) => p.k === j.a.c && p.p === j.a.p), b = pads.findIndex((p) => p.k === j.b.c && p.p === j.b.p); if (a >= 0 && b >= 0) u(a, b); });
    return f;
  }
  /* ─────────────────────────── teste: continuidade e isolação ─────────────────────────── */
  function testar(circ, placa) {
    const pads = padsDe(circ, placa), fab = placa.fab || {}, falhas = [], tr = fab.trilhas || [];
    if (!fab.isolada) falhas.push('✘ A placa ainda não foi fresada nem corroída (o cobre está inteiro: tudo em curto).');
    const f = conexoes(pads, tr, fab.jumpers);
    const porNo = new Map(); pads.forEach((p, i) => { if (!p.so) (porNo.get(p.no) || porNo.set(p.no, []).get(p.no)).push(i); });
    porNo.forEach((ids) => { for (let i = 1; i < ids.length; i++) if (f(ids[0]) !== f(ids[i])) falhas.push('✘ Aberto: ' + pads[ids[0]].k + '.' + pads[ids[0]].p + ' ↔ ' + pads[ids[i]].k + '.' + pads[ids[i]].p + ' (falta trilha)'); });
    const grupos = new Map(); pads.forEach((p, i) => { const r = f(i); if (!grupos.has(r)) grupos.set(r, new Set()); grupos.get(r).add(p.no); }); grupos.forEach((s, r) => { if (s.size > 1) { const ex = pads.filter((p, i) => f(i) === r).slice(0, 3).map((p) => p.k + '.' + p.p).join(', '); falhas.push('✘ Curto entre redes diferentes (' + ex + '…)'); } });
    const solda = fab.soldas || {}; const sem = pads.filter((p) => !solda[p.k + '|' + p.p]); if (sem.length) falhas.push('✘ ' + sem.length + ' junta(s) sem solda (ex.: ' + sem.slice(0, 4).map((p) => p.k + '.' + p.p).join(', ') + ')');
    if (!fab.furada) falhas.push('✘ A placa não foi furada (os componentes PTH não entram).');
    return { ok: !falhas.length, falhas, juntas: pads.length };
  }

  /* ─────────────────────────── etapas do processo ─────────────────────────── */
  const ETAPAS = {
    cnc: [['cortada', '✂️ Cortar a placa no tamanho (guilhotina / fresa de contorno)', 4], ['limpa', '🧽 Limpar o cobre (palha de aço fina + álcool isopropílico)', 3], ['isolada', '🛠️ Fresar a isolação (fresa V 30°, 0,1 mm de profundidade, avanço ~100 mm/min)', 10], ['raspada', '🪚 Raspar o cobre que sobra (opcional: fresa de topo 1 mm)', 6], ['furada', '🔩 Furar (broca 0,8 mm componentes; 1,0–1,2 mm bornes e relés)', 6]],
    quimica: [['cortada', '✂️ Cortar a placa no tamanho', 4], ['limpa', '🧽 Limpar e desengordurar o cobre', 3], ['transferida', '🖨️ Imprimir no papel couchê (laser) e transferir com a laminadora/ferro (~180 °C)', 6], ['isolada', '🧪 Corroer no percloreto de ferro (40–50 °C, 10–30 min, agitando)', 12], ['semToner', '🧴 Tirar o toner com acetona e lavar', 3], ['furada', '🔩 Furar na furadeira de bancada', 6]],
  };
  let aberta = null;
  function abrir(opc) {
    const circ = opc.circ, aoMudar = opc.aoMudar || (() => {}); let placa = circ.placas.find((p) => p.id === opc.placa) || circ.placas[0]; if (!placa) { toast('A bancada não tem placa.', 'warn'); return null; }
    if (aberta) aberta.fechar();
    let aba = 'trilhas', vel = 4, anim = null, desenhoManual = null, zoom = 1;
    const J = document.createElement('div'); J.className = 'fp368';
    J.innerHTML = '<style>.fp368{position:fixed;inset:0;z-index:2147482950;background:#0b1220;color:#e2e8f0;display:flex;flex-direction:column;font:13px system-ui,sans-serif}.fp368 .cab{display:flex;gap:6px;align-items:center;padding:6px 10px;border-bottom:1px solid #334155;flex-wrap:wrap}.fp368 .corpo{flex:1;display:flex;min-height:0}.fp368 .meio{flex:1;position:relative;display:flex;align-items:center;justify-content:center;background:#1a2333;overflow:hidden}.fp368 .dir{width:340px;overflow:auto;border-left:1px solid #334155;padding:8px}.fp368 button,.fp368 select{background:#1e293b;color:inherit;border:1px solid #475569;border-radius:6px;padding:3px 8px;cursor:pointer;font:inherit;width:auto}.fp368 button.on{background:#1d4ed8;border-color:#60a5fa}.fp368 button:disabled{opacity:.45;cursor:default}.fp368 .et{display:flex;gap:6px;align-items:center;margin:4px 0}.fp368 .ok{color:#86efac}.fp368 .av{color:#fca5a5;font-size:12px}.fp368 .dica{font-size:11px;opacity:.75;margin:4px 0}.fp368 canvas{box-shadow:0 8px 30px rgba(0,0,0,.5)}</style>'
      + '<div class="cab"><b style="font-size:15px">🛠️ Fábrica de placas</b><select data-a="placa">' + circ.placas.map((p) => '<option value="' + p.id + '">' + esc(p.nome || p.id) + ' (' + p.w + ' × ' + p.h + ' mm)</option>').join('') + '</select>'
      + ['trilhas:✏️ 1. Trilhas', 'processo:⚙️ 2. Fabricar', 'soldar:🔥 3. Soldar', 'testar:🧪 4. Testar'].map((s) => { const [k, r] = s.split(':'); return '<button data-aba="' + k + '">' + r + '</button>'; }).join('')
      + '<span style="flex:1"></span><label class="dica" style="margin:0">Velocidade <select data-a="vel">' + [1, 2, 4, 10, 20].map((v) => '<option value="' + v + '"' + (v === 4 ? ' selected' : '') + '>' + v + '×</option>').join('') + '</select></label><button data-a="fechar">✕ Fechar</button></div>'
      + '<div class="corpo"><div class="meio"><canvas></canvas></div><div class="dir"></div></div>';
    document.body.appendChild(J); J.querySelector('[data-a="placa"]').value = placa.id;
    const cv = J.querySelector('canvas'), g = cv.getContext('2d'), dir = J.querySelector('.dir'), meio = J.querySelector('.meio');
    const fab = () => (placa.fab = placa.fab || { metodo: 'cnc', trilhas: [], soldas: {} });
    const salvar = () => { aoMudar(circ); };
    let pads = padsDe(circ, placa);
    const escala = () => { const r = meio.getBoundingClientRect(); return Math.min((r.width - 40) / placa.w, (r.height - 40) / placa.h) * zoom; };
    /* camada de cobre (offscreen) — o processo "come" o cobre de verdade nela */
    let cobre = null;
    function mascara(k, cor) { const m = document.createElement('canvas'); m.width = Math.ceil(placa.w * k); m.height = Math.ceil(placa.h * k); const c = m.getContext('2d'); c.strokeStyle = c.fillStyle = cor; c.lineCap = c.lineJoin = 'round'; c.lineWidth = LARG * k; (fab().trilhas || []).forEach((t) => { c.beginPath(); t.pts.forEach(([x, y], i) => (i ? c.lineTo(x * k, y * k) : c.moveTo(x * k, y * k))); c.stroke(); }); pads.forEach((p) => { c.beginPath(); c.arc(p.x * k, p.y * k, 1.0 * k, 0, 6.283); c.fill(); }); return m; }
    function refazerCobre() { const k = 10, F = fab(); cobre = document.createElement('canvas'); cobre.width = Math.ceil(placa.w * k); cobre.height = Math.ceil(placa.h * k); const c = cobre.getContext('2d'); c.fillStyle = '#c87533'; c.fillRect(0, 0, cobre.width, cobre.height); if (F.isolada) { c.globalCompositeOperation = 'destination-in'; c.drawImage(mascara(k, '#000'), 0, 0); c.globalCompositeOperation = 'source-over'; if (F.metodo === 'cnc' && !F.raspada) { /* CNC sem raspar: o cobre fica, só os contornos somem */ cobre = contornoCNC(k); } } if (F.transferida && !F.semToner) { c.globalAlpha = 0.85; c.drawImage(mascara(k, '#111'), 0, 0); c.globalAlpha = 1; } }
    function contornoCNC(k) { const cv2 = document.createElement('canvas'); cv2.width = Math.ceil(placa.w * k); cv2.height = Math.ceil(placa.h * k); const c = cv2.getContext('2d'); c.fillStyle = '#c87533'; c.fillRect(0, 0, cv2.width, cv2.height); c.globalCompositeOperation = 'destination-out'; const iso = (lw) => { c.lineWidth = lw * k; c.lineCap = c.lineJoin = 'round'; (fab().trilhas || []).forEach((t) => { c.beginPath(); t.pts.forEach(([x, y], i) => (i ? c.lineTo(x * k, y * k) : c.moveTo(x * k, y * k))); c.stroke(); }); pads.forEach((p) => { c.beginPath(); c.arc(p.x * k, p.y * k, (lw / 2 + 0.5) * k, 0, 6.283); c.fill(); }); }; iso(LARG + 0.8); c.globalCompositeOperation = 'source-over'; const m = mascara(k, '#c87533'); c.drawImage(m, 0, 0); return cv2; }
    function desenhar() {
      const s = escala(), F = fab(); cv.width = Math.ceil(placa.w * s); cv.height = Math.ceil(placa.h * s);
      g.fillStyle = placa.mat === 'fibra' ? '#3f7d4f' : '#b88a4e'; g.fillRect(0, 0, cv.width, cv.height);
      if (aba === 'trilhas') { g.fillStyle = 'rgba(200,117,51,.18)'; g.fillRect(0, 0, cv.width, cv.height); }
      else { if (!cobre) refazerCobre(); g.drawImage(cobre, 0, 0, cv.width, cv.height); }
      /* trilhas (no desenho) */
      if (aba === 'trilhas') { g.strokeStyle = '#e8a060'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = LARG * s; (F.trilhas || []).forEach((t) => { g.beginPath(); t.pts.forEach(([x, y], i) => (i ? g.lineTo(x * s, y * s) : g.moveTo(x * s, y * s))); g.stroke(); });
        /* ratsnest: ligações ainda sem trilha */
        const r = testarSoTrilhas(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1; g.setLineDash([4, 3]); r.forEach(([a, b]) => { g.beginPath(); g.moveTo(a.x * s, a.y * s); g.lineTo(b.x * s, b.y * s); g.stroke(); }); g.setLineDash([]);
        g.strokeStyle = '#60a5fa'; g.lineWidth = 2; (F.jumpers || []).forEach((j) => { const a = pads.find((p) => p.k === j.a.c && p.p === j.a.p), b = pads.find((p) => p.k === j.b.c && p.p === j.b.p); if (!a || !b) return; g.beginPath(); g.moveTo(a.x * s, a.y * s); g.quadraticCurveTo((a.x + b.x) / 2 * s, Math.min(a.y, b.y) * s - 12, b.x * s, b.y * s); g.stroke(); });
        if (desenhoManual && desenhoManual.pts.length) { g.strokeStyle = '#fde047'; g.lineWidth = LARG * s; g.beginPath(); desenhoManual.pts.forEach(([x, y], i) => (i ? g.lineTo(x * s, y * s) : g.moveTo(x * s, y * s))); if (desenhoManual.m) g.lineTo(desenhoManual.m[0] * s, desenhoManual.m[1] * s); g.stroke(); } }
      /* contornos dos componentes (serigrafia) e pads */
      circ.comps.filter((c) => c.pl === placa.id).forEach((c) => { const b = B().corpoGlobal(circ, c); g.strokeStyle = aba === 'trilhas' || aba === 'soldar' || aba === 'testar' ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.25)'; g.lineWidth = 1; g.strokeRect((b[0] - placa.x) * s, (b[1] - placa.y) * s, (b[2] - b[0]) * s, (b[3] - b[1]) * s); if (s > 4) { g.fillStyle = 'rgba(255,255,255,.8)'; g.font = Math.min(12, s * 1.5).toFixed(0) + 'px system-ui'; g.fillText(c.nome || c.id, (b[0] - placa.x) * s + 2, (b[1] - placa.y) * s - 2); } });
      pads.forEach((p) => { const sold = F.soldas && F.soldas[p.k + '|' + p.p]; if (aba === 'trilhas') { g.fillStyle = '#e8a060'; g.beginPath(); g.arc(p.x * s, p.y * s, 1.0 * s, 0, 6.283); g.fill(); } if (F.furada || aba === 'trilhas') { g.fillStyle = '#1a1a1a'; g.beginPath(); g.arc(p.x * s, p.y * s, 0.4 * s, 0, 6.283); g.fill(); } if (sold) { const gr = g.createRadialGradient(p.x * s - 0.3 * s, p.y * s - 0.3 * s, 0.1 * s, p.x * s, p.y * s, 1.1 * s); gr.addColorStop(0, '#f8fafc'); gr.addColorStop(1, '#8a9099'); g.fillStyle = gr; g.beginPath(); g.arc(p.x * s, p.y * s, 1.05 * s, 0, 6.283); g.fill(); } });
      if (anim && anim.desenhar) anim.desenhar(g, s);
    }
    /** ligações ainda não feitas pelas trilhas (para o ratsnest) */
    function testarSoTrilhas() {
      const F = fab(), f0 = conexoes(pads, F.trilhas || [], F.jumpers), pai = pads.map((_, i) => f0(i)), f = (i) => pai[i];   /* rótulo do pedaço de cobre de cada pad */
      const out = [], vistos = new Map(); pads.forEach((p, i) => { if (p.so) return; const k = p.no; if (!vistos.has(k)) { vistos.set(k, i); return; } const j = vistos.get(k); if (f(i) !== f(j)) { out.push([pads[j], p]); const ri = f(i); pai.forEach((v, q) => { if (v === ri) pai[q] = f(j); }); } }); return out;
    }
    function painel() {
      const F = fab(); let h = '';
      if (aba === 'trilhas') {
        h += '<div><b>✏️ Trilhas da placa</b></div><div class="dica">As ligações do tipo "trilha" da bancada viram redes desta placa. Pontilhado = ligação que ainda não tem trilha (ratsnest).</div>'
          + '<div class="et"><button data-a="rotear">🧭 Rotear automaticamente</button><button data-a="limpar">🧽 Apagar trilhas</button></div>'
          + '<div class="et"><button data-a="manual"' + (desenhoManual ? ' class="on"' : '') + '>✍️ Desenhar trilha à mão</button></div><div class="dica">À mão: clique num pad, nos cantos (encaixa na grade de 1,27 mm) e termine noutro pad (ou duplo clique). Botão direito apaga a trilha sob o cursor.</div>'
          + '<div class="dica">Trilha ' + LARG + ' mm, folga ≥ ' + FOLGA + ' mm, grade do roteador ' + PASSO + ' mm, face simples (o que não couber vira jumper).</div>' + (F.falhasRota && F.falhasRota.length ? '<div class="av">' + F.falhasRota.length + ' ligação(ões) sem caminho em face simples: viraram jumpers (fios azuis por cima da placa). Mudar os componentes de lugar diminui os jumpers.</div>' : '') + '<div class="dica">' + (F.trilhas || []).length + ' trilhas · ' + testarSoTrilhas().length + ' ligações faltando</div>';
      } else if (aba === 'processo') {
        h += '<div><b>⚙️ Fabricar</b></div><label class="dica">Método <select data-a="metodo"><option value="cnc">Fresadora CNC (isolação)</option><option value="quimica"' + (F.metodo === 'quimica' ? ' selected' : '') + '>Corrosão química (percloreto de ferro)</option></select></label>';
        (ETAPAS[F.metodo] || ETAPAS.cnc).forEach(([k, r], i, arr) => { const feita = !!F[k], pode = !feita && arr.slice(0, i).every(([kk]) => F[kk] || kk === 'raspada'); h += '<div class="et"><span class="' + (feita ? 'ok' : '') + '" style="flex:1">' + (feita ? '✔ ' : '') + esc(r) + '</span><button data-et="' + k + '"' + (pode && !anim ? '' : ' disabled') + '>▶</button></div>'; });
        h += '<div class="et"><button data-a="tudo"' + (anim ? ' disabled' : '') + '>⏩ Fazer as etapas que faltam</button><button data-a="refazer">↺ Placa nova</button></div>';
        h += '<div class="dica">Na fresadora CNC 3D (E nela) esta placa também aparece na lista de circuitos: a fresa segue as mesmas trilhas e a estação automatizada solda e testa.</div>';
      } else if (aba === 'soldar') {
        const n = pads.length, ns = pads.filter((p) => F.soldas && F.soldas[p.k + '|' + p.p]).length;
        h += '<div><b>🔥 Soldar</b></div><div class="dica">' + ns + ' de ' + n + ' juntas soldadas. Clique num pad para soldar com o ferro (estação de solda ~350 °C, estanho 60/40 ou sem chumbo ~370 °C).</div>' + (F.furada ? '' : '<div class="av">A placa ainda não foi furada: os componentes de furo passante não entram.</div>')
          + '<div class="et"><button data-a="soldarTudo"' + (anim || !F.furada ? ' disabled' : '') + '>🌊 Soldar tudo (solda por onda / estação automatizada)</button></div><div class="et"><button data-a="tirarSolda">🧹 Tirar toda a solda (sugador)</button></div>';
      } else if (aba === 'testar') {
        const t = F.teste; h += '<div><b>🧪 Testar</b></div><div class="dica">Multímetro em continuidade: cada rede precisa estar ligada e isolada das outras; toda junta precisa de solda.</div><div class="et"><button data-a="testar">🧪 Testar a placa</button></div>';
        if (t) h += t.ok ? '<div class="ok">✔ Placa OK: ' + t.juntas + ' juntas, continuidade e isolação corretas. Pode simular na bancada.</div>' : t.falhas.map((x) => '<div class="av">' + esc(x) + '</div>').join('');
      }
      dir.innerHTML = h;
    }
    function trocarAba(a) { aba = a; desenhoManual = null; J.querySelectorAll('[data-aba]').forEach((b) => b.classList.toggle('on', b.dataset.aba === a)); cobre = null; painel(); desenhar(); }
    /* animações das etapas (2D) */
    function rodarEtapa(k, fim) {
      const F = fab(), dur = ((ETAPAS[F.metodo] || ETAPAS.cnc).find((e) => e[0] === k) || [0, 0, 4])[2] * 1000 / vel; const t0 = performance.now();
      let caminho = null; if (k === 'isolada' && F.metodo === 'cnc') { caminho = []; (F.trilhas || []).forEach((t) => t.pts.forEach((p) => caminho.push(p))); pads.forEach((p) => caminho.push([p.x, p.y])); }
      if (k === 'furada') caminho = pads.map((p) => [p.x, p.y]);
      anim = { desenhar: (gg, s) => { const u = Math.min(1, (performance.now() - t0) / dur);
        gg.fillStyle = 'rgba(0,0,0,.35)'; gg.fillRect(0, cv.height - 18, cv.width, 18); gg.fillStyle = '#22c55e'; gg.fillRect(0, cv.height - 18, cv.width * u, 18);
        if (caminho && caminho.length) { const i = Math.min(caminho.length - 1, Math.floor(u * caminho.length)), [x, y] = caminho[i]; gg.strokeStyle = '#e5e7eb'; gg.lineWidth = 2; gg.beginPath(); gg.arc(x * s, y * s, 3 * s, 0, 6.283); gg.stroke(); gg.beginPath(); gg.moveTo(x * s - 6 * s, y * s); gg.lineTo(x * s + 6 * s, y * s); gg.moveTo(x * s, y * s - 6 * s); gg.lineTo(x * s, y * s + 6 * s); gg.stroke(); if (k === 'furada') { gg.fillStyle = '#111'; for (let j = 0; j <= i; j++) { gg.beginPath(); gg.arc(caminho[j][0] * s, caminho[j][1] * s, 0.4 * s, 0, 6.283); gg.fill(); } } }
        if (k === 'isolada' && F.metodo === 'quimica') { gg.fillStyle = 'rgba(120,70,20,' + (0.35 * Math.sin(u * Math.PI)) + ')'; gg.fillRect(0, 0, cv.width, cv.height - 18); }
        if (k === 'limpa' || k === 'cortada' || k === 'semToner' || k === 'transferida' || k === 'raspada') { gg.fillStyle = 'rgba(255,255,255,' + (0.18 * Math.sin(u * Math.PI)) + ')'; gg.fillRect(0, 0, cv.width * u, cv.height - 18); }
        gg.fillStyle = '#fff'; gg.font = '13px system-ui'; gg.fillText(Math.round(u * 100) + '%', 6, cv.height - 5); } };
      const passo = () => { if (!J.isConnected) return; desenhar(); if (performance.now() - t0 < dur) requestAnimationFrame(passo); else { anim = null; F[k] = true; if (k === 'isolada') F.teste = null; cobre = null; salvar(); painel(); desenhar(); if (fim) fim(); } };
      painel(); requestAnimationFrame(passo);
    }
    function soldarTudo() { const F = fab(); F.soldas = F.soldas || {}; const fila = pads.slice(); const t = Math.max(8, 600 / vel / Math.max(1, fila.length / 10)); const um = () => { if (!J.isConnected) return; const p = fila.shift(); if (!p) { anim = null; salvar(); painel(); return; } F.soldas[p.k + '|' + p.p] = true; desenhar(); setTimeout(um, t); }; anim = {}; painel(); um(); }
    function padEm(x, y) { let b = null, bd = 1.6; pads.forEach((p) => { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; b = p; } }); return b; }
    const snapM = (v) => Math.round(v / GRADE_MAO) * GRADE_MAO;
    const posMM = (e) => { const r = cv.getBoundingClientRect(), s = escala(); return [(e.clientX - r.left) / s, (e.clientY - r.top) / s]; };
    cv.addEventListener('click', (e) => {
      const [x, y] = posMM(e), F = fab();
      if (aba === 'trilhas' && desenhoManual) { const p = padEm(x, y); const pt = p ? [p.x, p.y] : [snapM(x), snapM(y)]; desenhoManual.pts.push(pt); if (p && desenhoManual.pts.length > 1) { F.trilhas.push({ no: p.no, pts: desenhoManual.pts }); desenhoManual.pts = []; cobre = null; F.isolada = false; salvar(); painel(); } desenhar(); }
      if (aba === 'soldar') { if (!F.furada) { toast('Fure a placa antes de soldar.', 'warn'); return; } const p = padEm(x, y); if (p) { F.soldas = F.soldas || {}; const k = p.k + '|' + p.p; F.soldas[k] = !F.soldas[k]; salvar(); painel(); desenhar(); } }
    });
    cv.addEventListener('dblclick', () => { if (desenhoManual && desenhoManual.pts.length > 1) { const F = fab(); F.trilhas.push({ no: -1, pts: desenhoManual.pts }); desenhoManual.pts = []; salvar(); painel(); desenhar(); } });
    cv.addEventListener('mousemove', (e) => { if (desenhoManual) { const [x, y] = posMM(e); desenhoManual.m = [snapM(x), snapM(y)]; desenhar(); } });
    cv.addEventListener('contextmenu', (e) => { e.preventDefault(); if (aba !== 'trilhas') return; const [x, y] = posMM(e), F = fab(); const i = (F.trilhas || []).findIndex((t) => t.pts.some((p, k) => k && distSeg(x, y, t.pts[k - 1], p) < 1)); if (i >= 0) { F.trilhas.splice(i, 1); F.isolada = false; salvar(); painel(); desenhar(); } });
    const distSeg = (px, py, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy, u = L ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / L)) : 0; return Math.hypot(px - a[0] - u * dx, py - a[1] - u * dy); };
    meio.addEventListener('wheel', (e) => { e.preventDefault(); zoom = Math.max(0.5, Math.min(8, zoom * (e.deltaY < 0 ? 1.15 : 1 / 1.15))); desenhar(); }, { passive: false });
    dir.addEventListener('click', (e) => {
      const a = e.target.dataset.a, et = e.target.dataset.et, F = fab();
      if (et) rodarEtapa(et);
      if (a === 'rotear') { const r = rotear(circ, placa); F.trilhas = r.trilhas; F.falhasRota = r.falhas; F.jumpers = r.jumpers; F.isolada = false; F.raspada = false; cobre = null; salvar(); toast('🧭 ' + r.trilhas.length + ' trilhas roteadas' + (r.falhas.length ? ', ' + r.falhas.length + ' sem caminho' : '') + '.', r.falhas.length ? 'warn' : 'ok'); painel(); desenhar(); }
      if (a === 'limpar') { F.trilhas = []; F.jumpers = []; F.isolada = false; salvar(); painel(); desenhar(); }
      if (a === 'manual') { desenhoManual = desenhoManual ? null : { pts: [] }; painel(); }
      if (a === 'tudo') { const fila = (ETAPAS[F.metodo] || ETAPAS.cnc).map((x) => x[0]).filter((k) => !F[k] && k !== 'raspada'); const prox = () => { const k = fila.shift(); if (k) rodarEtapa(k, prox); }; prox(); }
      if (a === 'refazer') { const t = F.trilhas, m = F.metodo; placa.fab = { metodo: m, trilhas: t, soldas: {} }; cobre = null; salvar(); painel(); desenhar(); }
      if (a === 'soldarTudo') soldarTudo();
      if (a === 'tirarSolda') { F.soldas = {}; salvar(); painel(); desenhar(); }
      if (a === 'testar') { F.teste = testar(circ, placa); salvar(); painel(); desenhar(); }
    });
    dir.addEventListener('change', (e) => { if (e.target.dataset.a === 'metodo') { const F = fab(); const t = F.trilhas; placa.fab = { metodo: e.target.value, trilhas: t, soldas: F.soldas || {} }; cobre = null; salvar(); painel(); desenhar(); } });
    J.querySelector('.cab').addEventListener('click', (e) => { if (e.target.dataset.aba) trocarAba(e.target.dataset.aba); if (e.target.dataset.a === 'fechar') fechar(); });
    J.querySelector('.cab').addEventListener('change', (e) => { if (e.target.dataset.a === 'vel') vel = +e.target.value; if (e.target.dataset.a === 'placa') { placa = circ.placas.find((p) => p.id === e.target.value) || placa; pads = padsDe(circ, placa); cobre = null; painel(); desenhar(); } });
    const tecla = (e) => { if (e.key === 'Escape') { if (desenhoManual) { desenhoManual = null; painel(); desenhar(); } else fechar(); e.stopPropagation(); } };
    document.addEventListener('keydown', tecla, true);
    function fechar() { document.removeEventListener('keydown', tecla, true); J.remove(); aberta = null; }
    aberta = { fechar, J, rotear: () => dir.querySelector('[data-a="rotear"]') && dir.querySelector('[data-a="rotear"]').click(), placa: () => placa, trocarAba, desenhar };
    trocarAba('trilhas');
    return aberta;
  }

  /* ─────────────────────────── ponte com a fresadora/estação 3D (fabricacao.js) ─────────────────────────── */
  /** a placa da bancada no formato que a linha de produção 3D usa ({ c:{pcb, comps}, pads }) */
  function pcbPara(circ, placa) {
    const pads = padsDe(circ, placa), F = placa.fab || {}, pos = {}, comps = [];
    circ.comps.filter((c) => c.pl === placa.id).forEach((c) => { const b = B().corpoGlobal(circ, c); pos[c.id] = { x: (b[0] + b[2]) / 2 - placa.x, y: (b[1] + b[3]) / 2 - placa.y }; comps.push({ id: c.id, tipo: c.t === 'res' ? 'resistor' : c.t === 'led' ? 'led' : c.t, cor: c.cor }); });
    const tr = (F.trilhas && F.trilhas.length ? F.trilhas : rotear(circ, placa).trilhas).map((t) => ({ pts: t.pts, no: t.no, camada: 'top' }));
    return { c: { comps, pcb: { w: placa.w, h: placa.h, trilhas: tr, pos, material: placa.mat === 'fibra' ? 'fibra' : 'fenolite' } }, pads: pads.map((p) => ({ x: p.x, y: p.y, no: p.no, k: p.k, i: p.i })), net: null };
  }
  /** "protoboards" virtuais para o painel da fresadora: uma por placa de cada bancada do mapa */
  function placasDoMapa(m) {
    const out = []; (m && m.objects || []).forEach((o) => { if (o.tipo !== 'bancada-eletronica368' || !B()) return; const circ = B().circDe(o); circ.placas.forEach((p) => { const n = circ.comps.filter((c) => c.pl === p.id).length; if (!n) return; out.push({ id: o.id + '#' + p.id, nome: (o.nome || 'Bancada') + ' › ' + (p.nome || p.id), circuito: { comps: new Array(n).fill(0), pcb: { trilhas: (p.fab && p.fab.trilhas) || [] }, pcb368: pcbPara(circ, p) } }); }); });
    return out;
  }
  window.Fabrica368 = { abrir, rotear, testar, padsDe, pcbPara, placasDoMapa, ETAPAS };
})();
