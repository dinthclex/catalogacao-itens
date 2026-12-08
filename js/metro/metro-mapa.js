/* =====================================================================================================================
 * js/metro/metro-mapa.js — [268ª rodada, 21/10/2026] SIMULADOR DE METRÔ — mapa da malha e editor da empresa (window.MetroMapa).
 *
 * Janela (abre pela empresa 'empresa-metro', pelo botão 🚇 do 3D ou MetroMapa.abrir()) com abas:
 *   • 🗺️ MAPA — a malha inteira: "Geográfico" (traçado real, km) ou "Esquemático" (estilo diagrama de 1972/1933: estações comprimidas numa
 *     grade, trechos só em 0°/45°/90°, linhas paralelas lado a lado); trens ao vivo; estação de baldeação = círculo branco, local = traço;
 *     clique numa estação: linhas, quem espera, próximos trens, entradas e receita; "Ir para a estação" no 3D.
 *   • ✏️ EDITOR (a empresa edita a malha): mover estação (arrastar), nova estação (insere na linha selecionada no melhor lugar), incluir /
 *     tirar da linha, ponto de trajeto (curva do túnel; arraste, Alt+clique apaga), nova linha (clique nas estações, Enter conclui), apagar
 *     estação. Painel de propriedades: NOME, TIPO (lateral, ilha, espanhola, expressa, elevada, superfície), NÍVEL (rasa, média,
 *     profunda), profundidade, plataforma, método de obra, demanda e o tipo por linha; da linha: sigla, nome, cor, estilo do trem, trens,
 *     carros, velocidade, sinalização, circular, expresso de…, método por trecho e a ordem das estações. Com "Obras ao editar", o que é
 *     novo entra na fila de obras e só opera quando a obra termina.
 *   • 🚦 OPERAÇÃO — empresa ativa, velocidade da simulação (1×–60×), sinalização, demanda, por linha: trens, trens/h, lotação, embarques.
 *   • 🏗️ OBRAS — a SISTEMÁTICA DE CONSTRUÇÃO da empresa: cada método com as fases e dias; fila com progresso; frentes simultâneas; dias por
 *     segundo; "Construir a malha do zero" e "Concluir tudo".
 *   • 💳 TARIFAS — modelo (única, zonas, distância), valores, teto semanal, meio de pagamento; receita; cartão do jogador.
 *   • 📜 HISTÓRIA — linha do tempo, comparação dos sistemas (NY, Paris, SP, Rio, Londres, Moscou, Tóquio) e referências.
 * Também desenha a malha na planta 2D (MetroMapa.desenhar2D, chamado pelo Map2DRenderer).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const D = window.MetroDados, R = window.MetroRede, S = window.MetroSim; if (!D || !R || !S) return;
  const TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t, ms) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: ms || 2600 }); } catch (e) { /* ignora */ } };
  const J = { el: null, aba: 'mapa', modo: 'esq', vista: null, sel: null, ferr: 'mover', novaLinha: null, arr: null, iv: 0, ultT: 0, hover: null };
  const mapa = () => R.mapaAtual(), M = () => { const m = mapa(); return m && R.dados(m, true); };
  const bola = (L, t) => '<span class="mt-bola" style="background:' + esc(L.cor) + ';color:' + D.textoSobre(L.cor) + '">' + esc(L.sigla) + '</span>' + (t ? ' ' + esc(t) : '');
  const moeda = (v) => { const m = M(); return ((m && m.empresa.moeda) || 'R$') + ' ' + (+v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); };

  // ─────────────────────────── estilo da janela ───────────────────────────
  function css() {
    if (document.getElementById('metro-css')) return; const st = document.createElement('style'); st.id = 'metro-css';
    st.textContent = '.metro-janela{position:fixed;left:60px;top:60px;width:min(1180px,calc(100vw - 80px));height:min(760px,calc(100vh - 90px));background:#0b1220;color:#e2e8f0;border:1px solid #334155;border-radius:10px;z-index:9002;box-shadow:0 14px 40px rgba(0,0,0,.55);font:12px system-ui,Arial,sans-serif;display:flex;flex-direction:column;resize:both;overflow:hidden;min-width:520px;min-height:360px}'
      + '.metro-cab{display:flex;align-items:center;gap:8px;padding:6px 10px;background:#0f3d6e;cursor:move;border-radius:10px 10px 0 0}.metro-cab b{flex:1;font-size:13px}.metro-cab button{background:#1e293b;color:#e2e8f0;border:1px solid #475569;border-radius:6px;padding:2px 8px;cursor:pointer}'
      + '.metro-abas{display:flex;gap:2px;padding:4px 6px 0;background:#0f172a;border-bottom:1px solid #334155;flex-wrap:wrap}.metro-abas button{background:transparent;color:#94a3b8;border:none;border-bottom:2px solid transparent;padding:6px 10px;cursor:pointer;font:600 12px system-ui}.metro-abas button.on{color:#f8fafc;border-bottom-color:#38bdf8}'
      + '.metro-corpo{flex:1;display:flex;min-height:0}.metro-tela{flex:1;position:relative;min-width:0}.metro-tela canvas{position:absolute;inset:0;width:100%;height:100%;display:block;background:#f7f5ef}.metro-lado{width:320px;border-left:1px solid #334155;overflow:auto;padding:8px 10px;background:#0b1220}'
      + '.metro-barra{position:absolute;left:8px;top:8px;display:flex;gap:4px;flex-wrap:wrap;z-index:2}.metro-barra button,.metro-lado button{background:#1e293b;color:#e2e8f0;border:1px solid #475569;border-radius:6px;padding:3px 8px;cursor:pointer;font:12px system-ui}.metro-barra button.on{background:#0ea5e9;border-color:#38bdf8;color:#04121f}'
      + '.metro-lado h3{margin:6px 0 4px;font-size:13px;color:#f8fafc}.metro-lado label{display:flex;justify-content:space-between;gap:6px;align-items:center;margin:3px 0}.metro-lado input,.metro-lado select{background:#0f172a;color:#e2e8f0;border:1px solid #475569;border-radius:4px;padding:2px 4px;max-width:170px}.metro-lado input[type=checkbox]{max-width:none}'
      + '.mt-bola{display:inline-block;min-width:18px;height:18px;line-height:18px;border-radius:9px;text-align:center;font-weight:700;padding:0 3px;margin-right:2px}.metro-tab{width:100%;border-collapse:collapse}.metro-tab td,.metro-tab th{border-top:1px solid #1e293b;padding:3px 4px;text-align:left;vertical-align:top}.metro-tab th{color:#94a3b8;font-weight:600}'
      + '.metro-pagina button{background:#1e293b;color:#e2e8f0;border:1px solid #475569;border-radius:6px;padding:3px 8px;cursor:pointer;font:12px system-ui;margin:2px}.metro-pagina input,.metro-pagina select{background:#0f172a;color:#e2e8f0;border:1px solid #475569;border-radius:4px;padding:2px 4px}.metro-pagina label{margin-right:10px}'
      + '.metro-pagina{flex:1;overflow:auto;padding:10px 14px}.metro-pagina h2{font-size:15px;margin:8px 0 6px}.metro-barra-prog{height:8px;background:#1e293b;border-radius:4px;overflow:hidden}.metro-barra-prog i{display:block;height:100%;background:linear-gradient(90deg,#f59e0b,#22c55e)}.metro-dica{font-size:11px;color:#94a3b8;margin:4px 0}'
      + '.metro-btn3d{position:fixed;right:12px;top:72px;z-index:8998;background:#0f3d6e;color:#fff;border:1px solid #38bdf8;border-radius:8px;padding:5px 9px;font:600 12px system-ui;cursor:pointer;display:none}';
    document.head.appendChild(st);
  }

  // ─────────────────────────── janela ───────────────────────────
  function abrir(aba) {
    css(); const m0 = M(); if (!m0) { toast('Abra um mapa primeiro.'); return null; }
    if (J.el && J.el.isConnected) { if (aba) trocar(aba); return J.el; }
    const el = J.el = document.createElement('div'); el.className = 'metro-janela';
    el.innerHTML = '<div class="metro-cab"><b>🚇 ' + esc(m0.empresa.nome) + ' — malha metroviária</b><span class="mt-relogio" style="opacity:.85"></span><button data-a="x" title="Fechar">✕</button></div>'
      + '<div class="metro-abas">' + [['mapa', '🗺️ Mapa'], ['editor', '✏️ Editor da malha'], ['operacao', '🚦 Operação'], ['obras', '🏗️ Obras (sistemática)'], ['tarifas', '💳 Tarifas'], ['historia', '📜 História e sistemas']].map(([k, t]) => '<button data-aba="' + k + '">' + t + '</button>').join('') + '</div>'
      + '<div class="metro-corpo"></div>';
    document.body.appendChild(el);
    const cab = el.querySelector('.metro-cab'); let arr = null;
    cab.addEventListener('pointerdown', (e) => { if (e.target.tagName === 'BUTTON') return; const r = el.getBoundingClientRect(); arr = { dx: e.clientX - r.left, dy: e.clientY - r.top }; cab.setPointerCapture(e.pointerId); });
    cab.addEventListener('pointermove', (e) => { if (!arr) return; el.style.left = (e.clientX - arr.dx) + 'px'; el.style.top = Math.max(0, e.clientY - arr.dy) + 'px'; });
    cab.addEventListener('pointerup', () => { arr = null; });
    el.querySelector('[data-a=x]').addEventListener('click', fechar);
    el.querySelector('.metro-abas').addEventListener('click', (e) => { const b = e.target.closest('button[data-aba]'); if (b) trocar(b.dataset.aba); });
    J.ultT = performance.now(); clearInterval(J.iv);
    J.iv = setInterval(() => { if (!el.isConnected) { clearInterval(J.iv); return; } const t = performance.now(), dt = (t - J.ultT) / 1000; J.ultT = t; S.passo(Math.min(0.5, dt), 'mapa'); tique(); }, 200);
    trocar(aba || 'mapa'); return el;
  }
  function fechar() { clearInterval(J.iv); if (J.el) J.el.remove(); J.el = null; window.removeEventListener('keydown', teclas, true); }
  function trocar(aba) {
    J.aba = aba; const el = J.el; el.querySelectorAll('.metro-abas button').forEach((b) => b.classList.toggle('on', b.dataset.aba === aba));
    const corpo = el.querySelector('.metro-corpo');
    if (aba === 'mapa' || aba === 'editor') {
      corpo.innerHTML = '<div class="metro-tela"><canvas></canvas><div class="metro-barra"></div></div><div class="metro-lado"></div>';
      barra(); ligarCanvas(); if (!J.vista) enquadrar(); lado();
      window.addEventListener('keydown', teclas, true);
    } else { corpo.innerHTML = '<div class="metro-pagina"></div>'; pagina(); }
  }
  function barra() {
    const b = J.el.querySelector('.metro-barra'), ed = J.aba === 'editor';
    const fs = ed ? [['mover', '🖐️ Selecionar / mover'], ['nova', '➕ Nova estação'], ['incluir', '🔗 Incluir na linha'], ['tirar', '✂️ Tirar da linha'], ['ponto', '📍 Ponto de trajeto'], ['linha', '🆕 Nova linha'], ['apagar', '🗑️ Apagar estação']] : [];
    if (ed) J.modo = 'geo';
    b.innerHTML = (ed ? '' : '<button data-m="esq" class="' + (J.modo === 'esq' ? 'on' : '') + '">Esquemático</button><button data-m="geo" class="' + (J.modo === 'geo' ? 'on' : '') + '">Geográfico</button>')
      + '<button data-a="fit">⤢ Enquadrar</button>' + fs.map(([k, t]) => '<button data-f="' + k + '" class="' + (J.ferr === k ? 'on' : '') + '">' + t + '</button>').join('');
    b.onclick = (e) => { const t = e.target.closest('button'); if (!t) return; if (t.dataset.m) { J.modo = t.dataset.m; J.vista = null; enquadrar(); } if (t.dataset.a === 'fit') { J.vista = null; enquadrar(); } if (t.dataset.f) { J.ferr = t.dataset.f; J.novaLinha = null; if (J.ferr === 'linha') iniciarNovaLinha(); } barra(); desenhar(); };
  }
  function tique() {
    const el = J.el; if (!el) return; const rel = el.querySelector('.mt-relogio'); const h = S.hora(), Mm = M(); if (rel && Mm) rel.textContent = String(Math.floor(h)).padStart(2, '0') + ':' + String(Math.floor((h % 1) * 60)).padStart(2, '0') + ' · ' + S.S.trens.length + ' trens · ' + (Mm.empresa.velocidade || 1) + '×';
    if (J.aba === 'mapa' || J.aba === 'editor') { desenhar(); J.tLado = (J.tLado || 0) + 1; if (J.tLado % 5 === 0 && J.aba === 'mapa') lado(); }
    else if (J.aba === 'operacao' || J.aba === 'obras') { J.tPag = (J.tPag || 0) + 1; if (J.tPag % 5 === 0) atualizarPagina(); }
  }

  // ─────────────────────────── geometria do desenho ───────────────────────────
  /** Posições esquemáticas: as coordenadas distintas viram índices de uma grade (compressão) — depois os trechos são octilineares. */
  function esquema(Mm) {
    const xs = [...new Set(Mm.estacoes.map((e) => Math.round(e.x / 20) * 20))].sort((a, b) => a - b), zs = [...new Set(Mm.estacoes.map((e) => Math.round(e.z / 20) * 20))].sort((a, b) => a - b);
    const ix = new Map(xs.map((x, i) => [x, i])), iz = new Map(zs.map((z, i) => [z, i])), P = 140;
    const mapa1 = (v, arr) => { if (v <= arr[0]) return (v - arr[0]) / 465; for (let i = 0; i < arr.length - 1; i++) if (v <= arr[i + 1]) return i + (v - arr[i]) / Math.max(1, arr[i + 1] - arr[i]); return arr.length - 1 + (v - arr[arr.length - 1]) / 465; };
    const pos = new Map(); Mm.estacoes.forEach((e) => pos.set(e.id, [ix.get(Math.round(e.x / 20) * 20) * P, iz.get(Math.round(e.z / 20) * 20) * P]));
    return { pos, conv: (x, z) => [mapa1(x, xs) * P, mapa1(z, zs) * P] };
  }
  /** Caminho de cada linha para o desenho: lista de pontos (no espaço do modo) e índice das paradas. */
  function caminhos(Mm, modo) {
    const G = R.compilar(Mm), out = []; const E = modo === 'esq' ? esquema(Mm) : null;
    Mm.linhas.forEach((L) => {
      const ids = (L.estacoes || []).filter((id) => R.est(Mm, id)); if (ids.length < 2) { out.push({ L, pts: ids.map((id) => { const e = R.est(Mm, id); return E ? E.pos.get(id) : [e.x, e.z]; }), paradas: ids }); return; }
      if (modo === 'geo') { const LG = G.linhas.get(L.id), C = R.corredorDe(Mm, L), ax = G.corredores.get(C.id); if (ax) { const pts = []; const s0 = LG ? LG.para[0].s - (LG.fechada ? 0 : 0) : 0, s1 = LG ? LG.para[LG.para.length - 1].s : ax.L; const ini = LG && !LG.fechada ? s0 : 0, fim = LG && !LG.fechada ? s1 : ax.L; for (let s = ini; s <= fim; s += 15) { const q = R.noEixo(ax, s), u = L.expressoDe ? q.meiaX * 0.0 + 6 : 0; pts.push([q.x + q.nx * u, q.z + q.nz * u]); } out.push({ L, pts, paradas: ids, ax, LG }); return; } }
      const pts = []; const seq = L.circular ? ids.concat([ids[0]]) : ids;
      for (let i = 0; i < seq.length; i++) { const p = E ? E.pos.get(seq[i]) : (() => { const e = R.est(Mm, seq[i]); return [e.x, e.z]; })(); if (i > 0) { const a = pts[pts.length - 1], wps = ((L.pontos || {})[seq[i - 1] + '>' + seq[i]] || []).map((w) => (E ? E.conv(w[0], w[1]) : w)); let prev = a; wps.concat([p]).forEach((q) => { octi(prev, q).forEach((r) => pts.push(r)); prev = q; }); } else pts.push(p); }
      out.push({ L, pts, paradas: ids });
    });
    return { linhas: out, E };
  }
  /** Ligação octilinear (diagonal + reta) de a até b. */
  function octi(a, b) { const dx = b[0] - a[0], dz = b[1] - a[1], ax = Math.abs(dx), az = Math.abs(dz); if (ax < 1 || az < 1 || Math.abs(ax - az) < 1) return [b]; const d = Math.min(ax, az); return [[a[0] + Math.sign(dx) * d, a[1] + Math.sign(dz) * d], b]; }
  const posEst = (Mm, id, E) => { if (E) return E.pos.get(id); const e = R.est(Mm, id); return e ? [e.x, e.z] : null; };
  function enquadrar() {
    const Mm = M(), cv = J.el && J.el.querySelector('canvas'); if (!Mm || !cv) return; const { E } = J.modo === 'esq' ? { E: esquema(Mm) } : { E: null };
    const ps = Mm.estacoes.map((e) => posEst(Mm, e.id, E)).filter(Boolean); if (!ps.length) { J.vista = { cx: 0, cz: 0, k: 0.2 }; return; }
    const xs = ps.map((p) => p[0]), zs = ps.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), W = cv.clientWidth || 800, H = cv.clientHeight || 500;
    J.vista = { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, k: Math.min((W - 80) / Math.max(50, x1 - x0), (H - 80) / Math.max(50, z1 - z0)) };
  }
  const tela = (p) => { const cv = J.el.querySelector('canvas'), V = J.vista; return [cv.clientWidth / 2 + (p[0] - V.cx) * V.k, cv.clientHeight / 2 + (p[1] - V.cz) * V.k]; };
  const mundo = (x, y) => { const cv = J.el.querySelector('canvas'), V = J.vista; return [V.cx + (x - cv.clientWidth / 2) / V.k, V.cz + (y - cv.clientHeight / 2) / V.k]; };

  // ─────────────────────────── desenho ───────────────────────────
  function desenhar() {
    const el = J.el; if (!el) return; const cv = el.querySelector('.metro-tela canvas'); if (!cv) return; const Mm = M(); if (!Mm) return; if (!J.vista) enquadrar(); if (!J.vista) return;
    const dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight; if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = J.modo === 'geo' ? '#eef0ea' : '#f7f5ef'; g.fillRect(0, 0, W, H);
    if (!Mm.linhas.length && !Mm.estacoes.length) { g.fillStyle = '#334155'; g.font = '14px system-ui'; g.fillText('Malha vazia — use o Editor ou "🏙️ Gerar cidade metropolitana" na empresa.', 20, H / 2); return; }
    const { linhas, E } = caminhos(Mm, J.modo), k = J.vista.k;
    /* grade da cidade (modo geográfico) */
    if (J.modo === 'geo' && k > 0.04) { const P = 465, [a0, b0] = mundo(0, 0), [a1, b1] = mundo(W, H); g.strokeStyle = 'rgba(100,116,139,.18)'; g.lineWidth = 1; for (let x = Math.floor(a0 / P) * P; x <= a1; x += P) { const [sx] = tela([x, 0]); g.beginPath(); g.moveTo(sx, 0); g.lineTo(sx, H); g.stroke(); } for (let z = Math.floor(b0 / P) * P; z <= b1; z += P) { const [, sz] = tela([0, z]); g.beginPath(); g.moveTo(0, sz); g.lineTo(W, sz); g.stroke(); } }
    /* linhas: trechos compartilhados ficam lado a lado (deslocamento perpendicular) */
    const lw = cl(k * (J.modo === 'esq' ? 0.05 : 14), 2.5, 8), uso = new Map();
    linhas.forEach((ln) => { for (let i = 1; i < ln.pts.length; i++) { const a = ln.pts[i - 1], b = ln.pts[i], key = [a, b].map((p) => Math.round(p[0]) + ',' + Math.round(p[1])).sort().join('|'); if (!uso.has(key)) uso.set(key, []); if (uso.get(key).indexOf(ln.L.id) < 0) uso.get(key).push(ln.L.id); } });
    linhas.forEach((ln) => {
      const emObra = !S.linhaPronta(Mm, ln.L); g.strokeStyle = ln.L.cor; g.lineWidth = lw; g.lineCap = 'round'; g.lineJoin = 'round'; g.setLineDash(emObra ? [lw * 1.5, lw] : []);
      for (let i = 1; i < ln.pts.length; i++) { const a = ln.pts[i - 1], b = ln.pts[i], key = [a, b].map((p) => Math.round(p[0]) + ',' + Math.round(p[1])).sort().join('|'), lst = uso.get(key) || [ln.L.id], idx = lst.indexOf(ln.L.id), off = (idx - (lst.length - 1) / 2) * lw * 1.15;
        const off2 = off + (ln.L.expressoDe ? lw * 1.25 : 0), [ax, ay] = tela(a), [bx, by] = tela(b), dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1, ox = -dy / l * off2, oy = dx / l * off2; g.beginPath(); g.moveTo(ax + ox, ay + oy); g.lineTo(bx + ox, by + oy); g.stroke(); }
      g.setLineDash([]);
      if (J.sel && J.sel.tipo === 'linha' && J.sel.id === ln.L.id) { g.strokeStyle = 'rgba(14,165,233,.35)'; g.lineWidth = lw + 8; g.beginPath(); ln.pts.forEach((p, i) => { const [x, y] = tela(p); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke(); }
      /* bolinha da linha nas pontas */
      if (ln.pts.length > 1) [ln.pts[0], ln.pts[ln.pts.length - 1]].forEach((p, j) => { if (ln.L.circular && j) return; const [x, y] = tela(p); const r = cl(lw * 1.6, 8, 13); const dx2 = j ? 1 : -1; g.fillStyle = ln.L.cor; g.beginPath(); g.arc(x + dx2 * r * 2.2, y - r * 1.2, r, 0, TAU); g.fill(); g.fillStyle = D.textoSobre(ln.L.cor); g.font = 'bold ' + Math.round(r * 1.2) + 'px Helvetica'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(ln.L.sigla, x + dx2 * r * 2.2, y - r * 1.2 + 1); g.textAlign = 'left'; });
    });
    /* pontos de trajeto (editor) */
    if (J.aba === 'editor') Mm.linhas.forEach((L) => Object.keys(L.pontos || {}).forEach((key) => (L.pontos[key] || []).forEach((w) => { const [x, y] = tela(w); g.fillStyle = '#fff'; g.strokeStyle = L.cor; g.lineWidth = 2; g.beginPath(); g.rect(x - 4, y - 4, 8, 8); g.fill(); g.stroke(); })));
    /* estações */
    const nLin = (id) => Mm.linhas.filter((L) => (L.estacoes || []).indexOf(id) >= 0);
    const rotulos = [], ocupado = (r) => rotulos.some((q) => r[0] < q[2] && r[2] > q[0] && r[1] < q[3] && r[3] > q[1]);
    const lista = Mm.estacoes.map((e) => { const ls = nLin(e.id); return { e, ls, bald: ls.filter((L) => !L.expressoDe).length > 1 || ls.some((L) => L.expressoDe) }; }).sort((a, b) => (b.bald ? 1 : 0) - (a.bald ? 1 : 0));
    lista.forEach(({ e, bald }) => {
      const p = posEst(Mm, e.id, E); if (!p) return; const [x, y] = tela(p), obra = S.emObra(Mm, 'estacao', e.id);
      const r = bald ? cl(lw * 1.1, 4, 8) : cl(lw * 0.75, 3, 6);
      g.fillStyle = obra ? '#fde68a' : '#ffffff'; g.strokeStyle = '#111'; g.lineWidth = bald ? 2 : 1.5; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.stroke();
      if (e.tipo === 'elevada' || (e.tipos && Object.values(e.tipos).indexOf('elevada') >= 0)) { g.strokeStyle = '#7c3aed'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y, r + 3, 0, TAU); g.stroke(); }
      const sel = J.sel && J.sel.tipo === 'est' && J.sel.id === e.id; if (sel) { g.strokeStyle = '#0ea5e9'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, r + 5, 0, TAU); g.stroke(); }
      g.font = (bald ? 'bold ' : '') + '11px Helvetica, Arial'; const txt = e.nome + (obra ? ' 🏗️' : ''), tw = g.measureText(txt).width, rr = [x + r + 3, y + 2, x + r + 5 + tw, y + 15];
      if (sel || !ocupado(rr)) { rotulos.push(rr); g.fillStyle = 'rgba(247,245,239,.75)'; g.fillRect(rr[0], rr[1], tw + 2, 13); g.fillStyle = '#111827'; g.textBaseline = 'middle'; g.fillText(txt, x + r + 4, y + 9); }
    });
    /* trens ao vivo */
    const G = R.compilar(Mm);
    S.S.trens.forEach((tr) => {
      let p; if (J.modo === 'geo') { const { q, u } = S.offsetEm(tr, tr.s); p = [q.x + q.nx * u * 3, q.z + q.nz * u * 3]; }
      else { const LG = tr.LG, para = LG.para; let iA = -1; for (let i = 0; i < para.length; i++) { if (S.adiante(LG, para[i].s, tr.s, 1) <= S.adiante(LG, para[iA < 0 ? 0 : iA].s, tr.s, 1) || iA < 0) iA = i; } let a = para[iA], b = para[(iA + 1) % para.length]; if (!b || b === a) b = para[Math.max(0, iA - 1)]; const pa = posEst(Mm, a.id, E), pb = posEst(Mm, b.id, E); const f = cl(S.adiante(LG, a.s, tr.s, 1) / Math.max(1, S.adiante(LG, a.s, b.s, 1)), 0, 1); p = [pa[0] + (pb[0] - pa[0]) * f, pa[1] + (pb[1] - pa[1]) * f]; void G; }
      const [x, y] = tela(p), L = tr.LG.L; g.fillStyle = L.cor; g.strokeStyle = '#111'; g.lineWidth = 1; const w = 14, h = 10; g.beginPath(); if (g.roundRect) g.roundRect(x - w / 2, y - h / 2, w, h, 3); else g.rect(x - w / 2, y - h / 2, w, h); g.fill(); g.stroke();
      g.fillStyle = D.textoSobre(L.cor); g.font = 'bold 8px Helvetica'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(L.sigla, x, y + 0.5); g.textAlign = 'left';
      g.fillStyle = tr.fase === 'rodando' ? '#16a34a' : '#f59e0b'; g.beginPath(); g.arc(x + w / 2 + 2, y - h / 2, 2.5, 0, TAU); g.fill();
    });
    /* nova linha em andamento */
    if (J.novaLinha && J.novaLinha.ids.length) { g.strokeStyle = J.novaLinha.cor; g.lineWidth = 4; g.setLineDash([6, 4]); g.beginPath(); J.novaLinha.ids.forEach((id, i) => { const [x, y] = tela(posEst(Mm, id, null)); if (i) g.lineTo(x, y); else g.moveTo(x, y); }); if (J.hover) g.lineTo(J.hover[0], J.hover[1]); g.stroke(); g.setLineDash([]); }
    /* legenda */
    g.font = '11px Helvetica'; const lx0 = W - 262; let ly = 46; g.fillStyle = 'rgba(255,255,255,.88)'; g.fillRect(lx0, ly - 10, 256, Mm.linhas.length * 16 + 12);
    Mm.linhas.forEach((L) => { g.fillStyle = L.cor; g.beginPath(); g.arc(lx0 + 10, ly + 2, 6, 0, TAU); g.fill(); g.fillStyle = D.textoSobre(L.cor); g.font = 'bold 8px Helvetica'; g.textAlign = 'center'; g.fillText(L.sigla, lx0 + 10, ly + 3); g.textAlign = 'left'; g.fillStyle = '#111827'; g.font = '11px Helvetica'; g.fillText(L.nome.slice(0, 36) + (S.linhaPronta(Mm, L) ? '' : ' (em obra)'), lx0 + 22, ly + 3); ly += 16; });
    /* escala */
    if (J.modo === 'geo') { const m1 = Math.pow(10, Math.floor(Math.log10(120 / k))), px = m1 * k; g.fillStyle = '#111'; g.fillRect(W - 20 - px, H - 18, px, 3); g.font = '11px Helvetica'; g.fillText((m1 >= 1000 ? m1 / 1000 + ' km' : m1 + ' m'), W - 20 - px, H - 24); }
  }

  // ─────────────────────────── interação no canvas ───────────────────────────
  function achar(x, y) {
    const Mm = M(), E = J.modo === 'esq' ? esquema(Mm) : null; let best = null;
    Mm.estacoes.forEach((e) => { const p = posEst(Mm, e.id, E); if (!p) return; const [sx, sy] = tela(p), d = Math.hypot(sx - x, sy - y); if (d < 10 && (!best || d < best.d)) best = { tipo: 'est', id: e.id, d }; });
    if (best) return best;
    if (J.aba === 'editor') Mm.linhas.forEach((L) => Object.keys(L.pontos || {}).forEach((key) => (L.pontos[key] || []).forEach((w, i) => { const [sx, sy] = tela(w), d = Math.hypot(sx - x, sy - y); if (d < 7 && (!best || d < best.d)) best = { tipo: 'ponto', id: L.id, key, i, d }; })));
    if (best) return best;
    const { linhas } = caminhos(Mm, J.modo); linhas.forEach((ln) => { for (let i = 1; i < ln.pts.length; i++) { const [ax, ay] = tela(ln.pts[i - 1]), [bx, by] = tela(ln.pts[i]), dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy || 1, t = cl(((x - ax) * dx + (y - ay) * dy) / l2, 0, 1), d = Math.hypot(ax + dx * t - x, ay + dy * t - y); if (d < 6 && (!best || d < best.d)) best = { tipo: 'linha', id: ln.L.id, d }; } });
    return best;
  }
  function ligarCanvas() {
    const cv = J.el.querySelector('.metro-tela canvas');
    cv.addEventListener('wheel', (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, [wx, wz] = mundo(x, y), f = e.deltaY < 0 ? 1.18 : 1 / 1.18; J.vista.k = cl(J.vista.k * f, 0.005, 20); const [nx, nz] = mundo(x, y); J.vista.cx += wx - nx; J.vista.cz += wz - nz; desenhar(); }, { passive: false });
    cv.addEventListener('pointerdown', (e) => {
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, h = achar(x, y), Mm = M(), [wx, wz] = mundo(x, y);
      if (J.aba === 'editor') { if (acaoEditor(e, h, wx, wz)) { cv.setPointerCapture(e.pointerId); return; } }
      else if (h && h.tipo !== 'ponto') { J.sel = h; lado(); desenhar(); }
      J.arr = { pan: true, x: e.clientX, y: e.clientY, cx: J.vista.cx, cz: J.vista.cz }; cv.setPointerCapture(e.pointerId); void Mm;
    });
    cv.addEventListener('pointermove', (e) => {
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; J.hover = [x, y];
      if (!J.arr) { if (J.novaLinha) desenhar(); return; }
      if (J.arr.pan) { J.vista.cx = J.arr.cx - (e.clientX - J.arr.x) / J.vista.k; J.vista.cz = J.arr.cz - (e.clientY - J.arr.y) / J.vista.k; desenhar(); return; }
      const [wx, wz] = mundo(x, y), Mm = M(), snap = (v) => (e.shiftKey ? v : Math.round(v / 5) * 5);
      if (J.arr.est) { const ee = R.est(Mm, J.arr.est); ee.x = snap(wx); ee.z = snap(wz); J.arr.mexeu = true; R.invalidar(); desenhar(); }
      if (J.arr.ponto) { const L = R.lin(Mm, J.arr.ponto.id); L.pontos[J.arr.ponto.key][J.arr.ponto.i] = [snap(wx), snap(wz)]; J.arr.mexeu = true; R.invalidar(); desenhar(); }
    });
    cv.addEventListener('pointerup', () => { if (J.arr && J.arr.mexeu) { R.alterou(mapa()); lado(); } J.arr = null; });
    cv.addEventListener('dblclick', () => { if (J.novaLinha) concluirNovaLinha(); });
  }
  function teclas(e) { if (!J.el || !J.el.isConnected) return; if (e.target && /input|textarea|select/i.test(e.target.tagName)) return; if (J.novaLinha && e.key === 'Enter') { e.preventDefault(); concluirNovaLinha(); } if (J.novaLinha && e.key === 'Escape') { J.novaLinha = null; desenhar(); } }

  // ─────────────────────────── editor ───────────────────────────
  function metodoAuto(e, L) { const t = R.tipoEm(e, L); if (t === 'elevada') return 'elevado'; if (t === 'superficie') return 'superficie'; if (e.nivel === 'profunda') return 'natm'; return 'vala'; }
  function obraEstacao(Mm, e, motivo) { if (!Mm.empresa.obras.aoEditar) return; const L = Mm.linhas.find((x) => (x.estacoes || []).indexOf(e.id) >= 0); S.criarObra(Mm, 'estacao', e.id, e.metodo || metodoAuto(e, L), 0, (motivo || 'Estação') + ' ' + e.nome); }
  function obraTrecho(Mm, L, a, b) {
    if (!Mm.empresa.obras.aoEditar) return; const C = R.corredorDe(Mm, L); if (C !== L) return; const ea = R.est(Mm, a), eb = R.est(Mm, b); if (!ea || !eb) return;
    const key = a + '>' + b, comp = Math.hypot(ea.x - eb.x, ea.z - eb.z), ya = R.yTrilho(Mm, ea, L), yb = R.yTrilho(Mm, eb, L), met = (L.metodos || {})[key] || (Math.min(ya, yb) > 4 ? 'elevado' : Math.max(ya, yb) > -1 ? 'superficie' : Math.min(ya, yb) > -16 ? 'vala' : 'shield');
    S.criarObra(Mm, 'trecho', L.id + ':' + key, met, comp, 'Trecho ' + L.sigla + ' ' + ea.nome + ' → ' + eb.nome);
  }
  /** Melhor posição para inserir a estação na linha (menor acréscimo de comprimento). */
  function inserir(Mm, L, id) {
    const e = R.est(Mm, id), ids = L.estacoes; if (ids.indexOf(id) >= 0) return; const P = (k) => { const x = R.est(Mm, ids[k]); return [x.x, x.z]; }, dd = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), p = [e.x, e.z];
    let best = ids.length, bc = Infinity; if (ids.length) { const c0 = dd(p, P(0)); if (c0 < bc && !L.circular) { bc = c0; best = 0; } const cN = dd(p, P(ids.length - 1)); if (cN < bc && !L.circular) { bc = cN; best = ids.length; } }
    for (let i = 0; i < ids.length - 1 + (L.circular ? 1 : 0); i++) { const a = P(i), b = P((i + 1) % ids.length), c = dd(a, p) + dd(p, b) - dd(a, b); if (c < bc) { bc = c; best = i + 1; } }
    ids.splice(best, 0, id);
    const ant = ids[best - 1], prox = ids[best + 1]; if (ant) obraTrecho(Mm, L, ant, id); if (prox) obraTrecho(Mm, L, id, prox);
  }
  function acaoEditor(ev, h, wx, wz) {
    const Mm = M(), m = mapa(), f = J.ferr, snap = (v) => Math.round(v / 5) * 5;
    if (f === 'mover') { if (h && h.tipo === 'est') { J.sel = h; J.arr = { est: h.id }; lado(); return true; } if (h && h.tipo === 'ponto') { if (ev.altKey) { const L = R.lin(Mm, h.id); L.pontos[h.key].splice(h.i, 1); if (!L.pontos[h.key].length) delete L.pontos[h.key]; R.alterou(m); desenhar(); return true; } J.arr = { ponto: h }; return true; } if (h && h.tipo === 'linha') { J.sel = h; lado(); desenhar(); } return false; }
    if (f === 'nova') { const id = R.novoId('E', Mm.estacoes), e = { id, nome: 'Nova estação ' + id.slice(1), x: snap(wx), z: snap(wz), tipo: 'lateral', nivel: 'media' }; Mm.estacoes.push(e); obraEstacao(Mm, e, 'Nova estação');
      const L = J.sel && J.sel.tipo === 'linha' ? R.lin(Mm, J.sel.id) : null; if (L) inserir(Mm, L, id); J.sel = { tipo: 'est', id }; R.alterou(m); lado(); desenhar(); toast(L ? 'Estação criada e incluída na ' + L.nome + (Mm.empresa.obras.aoEditar ? ' — entra na fila de obras.' : '.') : 'Estação criada. Selecione uma linha e use "🔗 Incluir na linha".'); return true; }
    if (f === 'incluir' && h && h.tipo === 'est') { const L = J.selLinha ? R.lin(Mm, J.selLinha) : (J.sel && J.sel.tipo === 'linha' ? R.lin(Mm, J.sel.id) : null); if (!L) { toast('Selecione antes a linha (clique nela com 🖐️) ou escolha no painel.'); return true; } inserir(Mm, L, h.id); R.alterou(m); desenhar(); lado(); return true; }
    if (f === 'tirar' && h && h.tipo === 'est') { const L = J.selLinha ? R.lin(Mm, J.selLinha) : (J.sel && J.sel.tipo === 'linha' ? R.lin(Mm, J.sel.id) : null); if (!L) { toast('Selecione antes a linha.'); return true; } const i = L.estacoes.indexOf(h.id); if (i >= 0) { L.estacoes.splice(i, 1); Object.keys(L.pontos || {}).forEach((k) => { if (k.split('>').indexOf(h.id) >= 0) delete L.pontos[k]; }); if (L.estacoes[i - 1] && L.estacoes[i]) obraTrecho(Mm, L, L.estacoes[i - 1], L.estacoes[i]); R.alterou(m); } desenhar(); lado(); return true; }
    if (f === 'ponto' && h && h.tipo === 'linha') {
      const L = R.lin(Mm, h.id), ids = L.estacoes; let best = null; for (let i = 0; i < ids.length - 1 + (L.circular ? 1 : 0); i++) { const a = R.est(Mm, ids[i]), b = R.est(Mm, ids[(i + 1) % ids.length]), dx = b.x - a.x, dz = b.z - a.z, l2 = dx * dx + dz * dz || 1, t = cl(((wx - a.x) * dx + (wz - a.z) * dz) / l2, 0, 1), d = Math.hypot(a.x + dx * t - wx, a.z + dz * t - wz); if (!best || d < best.d) best = { d, key: ids[i] + '>' + ids[(i + 1) % ids.length], t, a, b }; }
      if (best) { L.pontos = L.pontos || {}; const lst = L.pontos[best.key] = L.pontos[best.key] || []; const proj = (w) => ((w[0] - best.a.x) * (best.b.x - best.a.x) + (w[1] - best.a.z) * (best.b.z - best.a.z)); lst.push([snap(wx), snap(wz)]); lst.sort((p, q) => proj(p) - proj(q)); const [a, b] = best.key.split('>'); obraTrecho(Mm, L, a, b); R.alterou(m); desenhar(); }
      return true;
    }
    if (f === 'linha') { if (h && h.tipo === 'est' && J.novaLinha) { if (J.novaLinha.ids[J.novaLinha.ids.length - 1] !== h.id) J.novaLinha.ids.push(h.id); desenhar(); } return true; }
    if (f === 'apagar' && h && h.tipo === 'est') { const e = R.est(Mm, h.id); if (!confirm('Apagar a estação "' + e.nome + '" de todas as linhas?')) return true; Mm.linhas.forEach((L) => { const i = L.estacoes.indexOf(h.id); if (i >= 0) L.estacoes.splice(i, 1); Object.keys(L.pontos || {}).forEach((k) => { if (k.split('>').indexOf(h.id) >= 0) delete L.pontos[k]; }); }); Mm.estacoes.splice(Mm.estacoes.indexOf(e), 1); Mm.obras = Mm.obras.filter((o) => o.ref !== h.id); J.sel = null; R.alterou(m); desenhar(); lado(); return true; }
    return false;
  }
  function iniciarNovaLinha() {
    const Mm = M(), usadas = Mm.linhas.map((L) => L.cor), cor = (D.CORES.find((c) => usadas.indexOf(c.cor) < 0) || D.CORES[Mm.linhas.length % D.CORES.length]).cor;
    const sig = (() => { const ls = 'ABCDEFGHJKMNQRTWZ'; for (const c of ls) if (!Mm.linhas.some((L) => L.sigla === c)) return c; return String(Mm.linhas.length + 1); })();
    J.novaLinha = { ids: [], cor, sigla: sig }; toast('Nova linha ' + sig + ': clique nas estações em ordem (crie antes com ➕ se precisar). Enter ou duplo clique conclui; Esc cancela.', 5000);
  }
  function concluirNovaLinha() {
    const Mm = M(), nl = J.novaLinha; if (!nl) return; J.novaLinha = null; if (nl.ids.length < 2) { toast('Uma linha precisa de pelo menos 2 estações.'); desenhar(); return; }
    const L = { id: nl.sigla, sigla: nl.sigla, nome: 'Linha ' + nl.sigla, cor: nl.cor, estilo: Mm.empresa.estilo, estacoes: nl.ids.slice(), pontos: {}, trens: 6 }; if (Mm.linhas.some((x) => x.id === L.id)) L.id = R.novoId('L', Mm.linhas);
    Mm.linhas.push(L); for (let i = 0; i < L.estacoes.length - 1; i++) obraTrecho(Mm, L, L.estacoes[i], L.estacoes[i + 1]);
    J.sel = { tipo: 'linha', id: L.id }; J.ferr = 'mover'; R.alterou(mapa()); barra(); lado(); desenhar(); toast('Linha ' + L.sigla + ' criada' + (Mm.empresa.obras.aoEditar ? ' — os trechos entraram na fila de obras.' : '.'));
  }

  // ─────────────────────────── painel lateral (detalhes / propriedades) ───────────────────────────
  const opc = (obj, sel) => Object.keys(obj).map((k) => '<option value="' + k + '"' + (k === sel ? ' selected' : '') + '>' + esc(obj[k].rotulo) + '</option>').join('');
  function lado() {
    const el = J.el && J.el.querySelector('.metro-lado'); if (!el) return; const Mm = M(); if (!Mm) return; const ed = J.aba === 'editor', sel = J.sel;
    let h = '';
    if (ed) h += '<h3>Linha ativa do editor</h3><select data-k="selLinha"><option value="">— (clique numa linha)</option>' + Mm.linhas.map((L) => '<option value="' + L.id + '"' + (J.selLinha === L.id ? ' selected' : '') + '>' + esc(L.sigla + ' — ' + L.nome) + '</option>').join('') + '</select>'
      + '<div class="metro-dica">➕ cria a estação e já a põe nessa linha; 🔗/✂️ incluem ou tiram estações dela. Arraste estações e pontos de trajeto (Shift = sem grade de 5 m).</div><label><span>Obras ao editar</span><input type="checkbox" data-k="aoEditar"' + (Mm.empresa.obras.aoEditar ? ' checked' : '') + '></label>';
    if (sel && sel.tipo === 'est') {
      const e = R.est(Mm, sel.id); if (!e) { el.innerHTML = h; return; } const ls = Mm.linhas.filter((L) => (L.estacoes || []).indexOf(e.id) >= 0), st = S.S.stats.porEst[e.id] || {}, prox = S.proximos(e.id, 6), ob = Mm.obras.find((o) => o.ref === e.id && !o.concluida);
      h += '<h3>🚉 ' + esc(e.nome) + '</h3>' + ls.map((L) => bola(L)).join('') + (ob ? '<div class="metro-dica">🏗️ Em obra — ' + esc((S.obraAtual(ob).fase || {}).rotulo || '') + '</div>' : '');
      if (ed) {
        h += '<label><span>Nome</span><input data-e="nome" value="' + esc(e.nome) + '"></label><label><span>Tipo</span><select data-e="tipo">' + opc(D.TIPOS_ESTACAO, e.tipo || 'lateral') + '</select></label><label><span>Nível</span><select data-e="nivel">' + opc(D.NIVEIS, e.nivel || 'media') + '</select></label>'
          + '<label><span>Topo do trilho (m)</span><input data-e="prof" type="number" step="0.5" placeholder="auto" value="' + (e.prof != null && e.prof !== '' ? e.prof : '') + '"></label><label><span>Plataforma (m)</span><input data-e="comp" type="number" step="5" placeholder="auto" value="' + (e.comp || '') + '"></label>'
          + '<label><span>Largura da plataforma (m)</span><input data-e="largPlat" type="number" step="0.5" placeholder="auto" value="' + (e.largPlat || '') + '"></label><label><span>Método de obra</span><select data-e="metodo"><option value="">automático</option>' + opc(D.METODOS, e.metodo || '') + '</select></label>'
          + '<label><span>Demanda (×)</span><input data-e="demanda" type="number" step="0.1" value="' + (e.demanda || 1) + '"></label><label><span>X / Z (m)</span><span><input data-e="x" type="number" style="width:70px" value="' + (+e.x).toFixed(1) + '"> <input data-e="z" type="number" style="width:70px" value="' + (+e.z).toFixed(1) + '"></span></label>'
          + (ls.length > 1 ? '<div class="metro-dica">Tipo por linha (cada corredor tem o seu nível):</div>' + ls.filter((L) => !L.expressoDe).map((L) => '<label><span>' + bola(L) + '</span><select data-tl="' + L.id + '"><option value="">(da estação)</option>' + opc(D.TIPOS_ESTACAO, (e.tipos || {})[L.id] || '') + '</select></label>').join('') : '')
          + '<button data-a="obraEst">🏗️ Reconstruir (pôr em obra)</button>';
      }
      h += '<table class="metro-tab"><tr><th>Entradas hoje</th><td>' + (st.entradas || 0) + '</td></tr><tr><th>Saídas</th><td>' + (st.saidas || 0) + '</td></tr><tr><th>Esperando</th><td>' + S.esperando(e.id) + '</td></tr><tr><th>Receita</th><td>' + moeda(st.receita || 0) + '</td></tr></table>';
      h += '<h3>Próximos trens</h3>' + (prox.length ? prox.map((x) => bola(x.tr.LG.L, (x.naPlat ? 'na plataforma' : Math.max(1, Math.round(x.t / 60)) + ' min') + ' · ' + (x.tr.LG.fechada ? (x.dir > 0 ? '⟳' : '⟲') : '→ ' + ((R.est(Mm, (x.dir > 0 ? x.tr.LG.para[x.tr.LG.para.length - 1] : x.tr.LG.para[0]).id) || {}).nome || ''))) + '<br>').join('') : '<div class="metro-dica">—</div>');
      const G = R.compilar(Mm), niv = G.porEst.get(e.id) || []; h += '<h3>Níveis</h3>' + niv.map((EL) => '<div class="metro-dica">' + bola(EL.C) + D.TIPOS_ESTACAO[EL.tipo].curto + ' · ' + EL.nivel + ' · trilho ' + EL.yT.toFixed(1) + ' m · plataforma ' + EL.Lp.toFixed(0) + ' m · ' + EL.entradas.length + ' entradas · ' + EL.catracas.reduce((a, c) => a + c.lanes.filter((l) => l.tipo === 'catraca').length, 0) + ' catracas</div>').join('');
      if (window.Metro3D && window.View3D && View3D._engine) h += '<button data-a="ir">🎥 Ir para a estação (3D)</button>';
    } else if (sel && sel.tipo === 'linha') {
      const L = R.lin(Mm, sel.id); if (!L) { el.innerHTML = h; return; } const st = S.S.stats.porLinha[L.id] || {}, LG = R.compilar(Mm).linhas.get(L.id);
      h += '<h3>' + bola(L) + esc(L.nome) + '</h3>' + (S.linhaPronta(Mm, L) ? '' : '<div class="metro-dica">🏗️ Em obra — opera quando estações e trechos ficarem prontos.</div>');
      if (ed) {
        h += '<label><span>Sigla</span><input data-l="sigla" maxlength="3" value="' + esc(L.sigla) + '"></label><label><span>Nome</span><input data-l="nome" value="' + esc(L.nome) + '"></label>'
          + '<label><span>Cor</span><span><input data-l="cor" type="color" value="' + esc(L.cor) + '"> <select data-l="corPaleta"><option value="">paleta…</option>' + D.CORES.map((c) => '<option value="' + c.cor + '">' + esc(c.nome) + '</option>').join('') + '</select></span></label>'
          + '<label><span>Composição</span><select data-l="estilo">' + opc(D.ESTILOS, L.estilo || Mm.empresa.estilo) + '</select></label><label><span>Trens</span><input data-l="trens" type="number" min="1" max="40" value="' + (L.trens || 6) + '"></label><label><span>Carros por trem</span><input data-l="vagoes" type="number" min="1" max="12" placeholder="padrão" value="' + (L.vagoes || '') + '"></label>'
          + '<label><span>Vel. máx. (km/h)</span><input data-l="vmax" type="number" min="20" max="140" placeholder="padrão" value="' + (L.vmax || '') + '"></label><label><span>Sinalização</span><select data-l="sinal"><option value="">da empresa</option>' + opc(D.SINALIZACAO, L.sinal || '') + '</select></label>'
          + '<label><span>Circular</span><input data-l="circular" type="checkbox"' + (L.circular ? ' checked' : '') + '></label><label><span>Expresso de</span><select data-l="expressoDe"><option value="">— (linha própria)</option>' + Mm.linhas.filter((x) => x !== L && !x.expressoDe).map((x) => '<option value="' + x.id + '"' + (L.expressoDe === x.id ? ' selected' : '') + '>' + esc(x.sigla + ' ' + x.nome) + '</option>').join('') + '</select></label>'
          + '<h3>Estações (ordem)</h3>' + L.estacoes.map((id, i) => '<div style="display:flex;gap:4px;align-items:center">' + (i + 1) + '. <span style="flex:1">' + esc((R.est(Mm, id) || {}).nome || id) + '</span><button data-up="' + i + '">↑</button><button data-dn="' + i + '">↓</button><button data-rm="' + i + '">✕</button></div>').join('')
          + (!L.expressoDe ? '<h3>Método por trecho</h3>' + L.estacoes.slice(0, -1).map((id, i) => { const k = id + '>' + L.estacoes[i + 1]; return '<label><span style="font-size:11px">' + esc(((R.est(Mm, id) || {}).nome || '').slice(0, 14)) + ' → ' + esc(((R.est(Mm, L.estacoes[i + 1]) || {}).nome || '').slice(0, 14)) + '</span><select data-mt="' + k + '"><option value="">auto</option>' + opc(D.METODOS, (L.metodos || {})[k] || '') + '</select></label>'; }).join('') : '')
          + '<button data-a="apagaLinha" style="margin-top:6px">🗑️ Apagar linha</button>';
      }
      h += '<table class="metro-tab"><tr><th>Comprimento</th><td>' + (LG ? ((LG.fechada ? LG.ax.L : LG.para[LG.para.length - 1].s - LG.para[0].s) / 1000).toFixed(2) + ' km' : '—') + '</td></tr><tr><th>Paradas</th><td>' + (LG ? LG.para.length : 0) + '</td></tr><tr><th>Trens em serviço</th><td>' + S.S.trens.filter((t) => t.lid === L.id).length + '</td></tr><tr><th>Trens/h (medido)</th><td>' + S.tph(L.id).toFixed(1) + '</td></tr><tr><th>Lotação</th><td>' + Math.round(st.carga || 0) + ' / ' + Math.round(st.cap || 0) + '</td></tr><tr><th>Embarques</th><td>' + (st.embarques || 0) + '</td></tr><tr><th>Receita</th><td>' + moeda(st.receita || 0) + '</td></tr><tr><th>Composição</th><td>' + esc(R.estiloDe(Mm, L).rotulo) + '</td></tr></table>';
    } else h += '<h3>Malha</h3><div class="metro-dica">' + Mm.linhas.length + ' linhas · ' + Mm.estacoes.length + ' estações · ' + S.S.trens.length + ' trens em serviço · ' + S.S.stats.emViagem + ' passageiros viajando · receita ' + moeda(S.S.stats.receita) + '</div><div class="metro-dica">Clique numa estação ou numa linha para ver os detalhes' + (ed ? ' e editar' : '') + '.</div>';
    el.innerHTML = h; ligarLado(el);
  }
  function ligarLado(el) {
    const Mm = M(), m = mapa(), sel = J.sel;
    el.querySelectorAll('[data-k]').forEach((i) => i.addEventListener('change', () => { if (i.dataset.k === 'selLinha') { J.selLinha = i.value || null; if (i.value) J.sel = { tipo: 'linha', id: i.value }; lado(); desenhar(); } if (i.dataset.k === 'aoEditar') { Mm.empresa.obras.aoEditar = i.checked; R.alterou(m, false); } }));
    el.querySelectorAll('[data-e]').forEach((i) => i.addEventListener('change', () => { const e = R.est(Mm, sel.id), k = i.dataset.e; let v = i.value; if (['prof', 'comp', 'largPlat', 'demanda', 'x', 'z'].indexOf(k) >= 0) v = v === '' ? null : +v; if (v === null || v === '') delete e[k]; else e[k] = v; if (k === 'tipo' || k === 'nivel' || k === 'prof') obraEstacao(Mm, e, 'Reforma'); R.alterou(m, k !== 'nome' && k !== 'demanda' ? undefined : (k === 'nome' ? undefined : false)); desenhar(); lado(); }));
    el.querySelectorAll('[data-tl]').forEach((i) => i.addEventListener('change', () => { const e = R.est(Mm, sel.id); e.tipos = e.tipos || {}; if (i.value) e.tipos[i.dataset.tl] = i.value; else delete e.tipos[i.dataset.tl]; obraEstacao(Mm, e, 'Reforma'); R.alterou(m); lado(); }));
    el.querySelectorAll('[data-l]').forEach((i) => i.addEventListener('change', () => { const L = R.lin(Mm, sel.id), k = i.dataset.l; let v = i.type === 'checkbox' ? i.checked : i.value; if (k === 'corPaleta') { if (!v) return; L.cor = v; } else { if (['trens', 'vagoes', 'vmax'].indexOf(k) >= 0) v = v === '' ? null : +v; if (v === null || v === '') delete L[k]; else L[k] = v; } if (k === 'expressoDe' && L.expressoDe) { const C = R.lin(Mm, L.expressoDe); L.estacoes = L.estacoes.filter((id) => C.estacoes.indexOf(id) >= 0); } R.alterou(m); desenhar(); lado(); }));
    el.querySelectorAll('[data-mt]').forEach((i) => i.addEventListener('change', () => { const L = R.lin(Mm, sel.id); L.metodos = L.metodos || {}; if (i.value) L.metodos[i.dataset.mt] = i.value; else delete L.metodos[i.dataset.mt]; const [a, b] = i.dataset.mt.split('>'); obraTrecho(Mm, L, a, b); R.alterou(m); lado(); }));
    const mv = (i, d) => { const L = R.lin(Mm, sel.id), j = i + d; if (j < 0 || j >= L.estacoes.length) return; const t = L.estacoes[i]; L.estacoes[i] = L.estacoes[j]; L.estacoes[j] = t; R.alterou(m); lado(); desenhar(); };
    el.querySelectorAll('[data-up]').forEach((b) => b.addEventListener('click', () => mv(+b.dataset.up, -1))); el.querySelectorAll('[data-dn]').forEach((b) => b.addEventListener('click', () => mv(+b.dataset.dn, 1)));
    el.querySelectorAll('[data-rm]').forEach((b) => b.addEventListener('click', () => { const L = R.lin(Mm, sel.id); L.estacoes.splice(+b.dataset.rm, 1); R.alterou(m); lado(); desenhar(); }));
    el.querySelectorAll('[data-a]').forEach((b) => b.addEventListener('click', () => {
      const a = b.dataset.a;
      if (a === 'ir' && sel && window.Metro3D) { if (Metro3D.irPara(sel.id)) toast('Na plataforma de ' + (R.est(Mm, sel.id) || {}).nome + '.'); }
      if (a === 'obraEst') { const e = R.est(Mm, sel.id); const ao = Mm.empresa.obras.aoEditar; Mm.empresa.obras.aoEditar = true; obraEstacao(Mm, e, 'Reconstrução'); Mm.empresa.obras.aoEditar = ao; R.alterou(m); lado(); }
      if (a === 'apagaLinha') { const L = R.lin(Mm, sel.id); if (!confirm('Apagar a ' + L.nome + '?')) return; Mm.linhas = Mm.linhas.filter((x) => x !== L && x.expressoDe !== L.id); J.sel = null; R.alterou(m); lado(); desenhar(); }
    }));
  }

  // ─────────────────────────── páginas (operação, obras, tarifas, história) ───────────────────────────
  function pagina() { const pg = J.el.querySelector('.metro-pagina'); if (!pg) return; const Mm = M(); pg.innerHTML = ({ operacao: pgOperacao, obras: pgObras, tarifas: pgTarifas, historia: pgHistoria }[J.aba] || (() => ''))(Mm); ligarPagina(pg); }
  function atualizarPagina() { const pg = J.el && J.el.querySelector('.metro-pagina'); if (!pg) return; if (pg.contains(document.activeElement) && /input|select/i.test(document.activeElement.tagName)) return; pagina(); }
  function pgOperacao(Mm) {
    const E = Mm.empresa, st = S.S.stats;
    return '<h2>🚦 Operação</h2><label style="display:inline-flex;gap:6px;margin-right:14px"><input type="checkbox" data-op="ativa"' + (E.ativa !== false ? ' checked' : '') + '> Operação ativa (desligada: os trens ficam nas estações)</label>'
      + '<label>Velocidade da simulação <select data-op="velocidade">' + [0, 1, 2, 5, 10, 20, 60].map((v) => '<option value="' + v + '"' + ((+E.velocidade || 1) === v ? ' selected' : '') + '>' + (v ? v + '×' : 'pausa') + '</option>').join('') + '</select></label> '
      + '<label>Sinalização padrão <select data-op="sinal">' + opc(D.SINALIZACAO, E.sinal || 'bloco') + '</select></label> <label>Demanda (×) <input data-op="demanda" type="number" step="0.1" style="width:60px" value="' + (E.demanda || 1) + '"></label> <label>Composição padrão <select data-op="estilo">' + opc(D.ESTILOS, E.estilo) + '</select></label>'
      + '<label style="display:inline-flex;gap:6px;margin-left:12px"><input type="checkbox" data-op="raioX"' + (E.raioX ? ' checked' : '') + '> Raio X (ver a malha através do chão no 3D)</label>'
      + '<div class="metro-dica">' + esc(D.SINALIZACAO[E.sinal || 'bloco'].nota) + '</div>'
      + '<p>Hora ' + S.hora().toFixed(2) + ' · demanda ' + Math.round(S.perfil(S.hora()) * 100) + '% · viajando ' + st.emViagem + ' · viagens concluídas ' + st.concluidas + ' (média ' + (st.concluidas ? (st.tViagem / st.concluidas / 60).toFixed(1) : '—') + ' min) · receita ' + moeda(st.receita) + '</p>'
      + '<table class="metro-tab"><tr><th>Linha</th><th>Trens</th><th>Em serviço</th><th>Trens/h</th><th>Lotação</th><th>Embarques</th><th>Receita</th><th>Sinal</th><th>Situação</th></tr>' + Mm.linhas.map((L) => { const s = st.porLinha[L.id] || {}, n = S.S.trens.filter((t) => t.lid === L.id); return '<tr><td>' + bola(L, L.nome) + '</td><td><input data-tr="' + L.id + '" type="number" min="1" max="40" style="width:52px" value="' + (L.trens || 6) + '"></td><td>' + n.length + ' (' + n.filter((t) => t.fase !== 'rodando').length + ' parados)</td><td>' + S.tph(L.id).toFixed(1) + '</td><td>' + (s.cap ? Math.round(100 * s.carga / s.cap) + '%' : '—') + '</td><td>' + (s.embarques || 0) + '</td><td>' + moeda(s.receita || 0) + '</td><td>' + (S.sinalDe(Mm, { L }) === 'cbtc' ? 'CBTC' : 'bloco') + '</td><td>' + (S.linhaPronta(Mm, L) ? '✅ operando' : '🏗️ obra') + '</td></tr>'; }).join('') + '</table>'
      + '<h2>Trens</h2><table class="metro-tab"><tr><th>Trem</th><th>Fase</th><th>km/h</th><th>Aspecto</th><th>Passageiros</th><th>Próxima</th></tr>' + S.S.trens.slice(0, 120).map((t) => '<tr><td>' + bola(t.LG.L, t.num) + '</td><td>' + t.fase + '</td><td>' + Math.round(t.v * 3.6) + '</td><td>' + (t.aspecto || '') + '</td><td>' + Math.round(t.carga) + '</td><td>' + esc(((t.LG.para[t.prox] && R.est(Mm, t.LG.para[t.prox].id)) || {}).nome || '') + '</td></tr>').join('') + '</table>';
  }
  function pgObras(Mm) {
    const O = Mm.empresa.obras, ativas = Mm.obras.filter((o) => !o.concluida), feitas = Mm.obras.filter((o) => o.concluida);
    let h = '<h2>🏗️ Sistemática de construção — ' + esc(Mm.empresa.nome) + '</h2><div class="metro-dica">A empresa segue o método de cada obra, fase a fase. Estações e trechos novos ou reformados pelo editor entram na fila (com "Obras ao editar"); a linha só opera quando tudo dela está pronto. No 3D aparecem o tapume, o decking sobre a vala, o guindaste, a estrutura sem acabamento e a tuneladora avançando no túnel.</div>'
      + '<label style="display:inline-flex;gap:6px;margin-right:12px"><input type="checkbox" data-ob="aoEditar"' + (O.aoEditar ? ' checked' : '') + '> Obras ao editar</label><label style="display:inline-flex;gap:6px;margin-right:12px"><input type="checkbox" data-ob="pausado"' + (O.pausado ? ' checked' : '') + '> Pausar obras</label>'
      + '<label>Segundos por dia de obra <input data-ob="diaSeg" type="number" step="0.05" min="0.01" style="width:70px" value="' + (O.diaSeg || 0.5) + '"></label> <label>Frentes simultâneas <input data-ob="frentes" type="number" min="1" max="20" style="width:50px" value="' + (O.frentes || 4) + '"></label> '
      + '<button data-ob="doZero">🏗️ Construir a malha inteira do zero</button> <button data-ob="concluir">✅ Concluir todas as obras</button> <button data-ob="limpar">🧹 Limpar concluídas</button>';
    h += '<h2>Fila (' + ativas.length + ')</h2>' + (ativas.length ? '<table class="metro-tab"><tr><th>Obra</th><th>Método</th><th>Fase</th><th style="width:30%">Progresso</th></tr>' + ativas.slice(0, 150).map((o, i) => { const a = S.obraAtual(o); return '<tr><td>' + (i < (O.frentes || 4) ? '🔨 ' : '⏳ ') + esc(o.rotulo) + '</td><td>' + esc((D.METODOS[o.metodo] || {}).rotulo || o.metodo) + '</td><td>' + esc(a.fase ? a.fase.rotulo : 'concluída') + '</td><td><div class="metro-barra-prog"><i style="width:' + Math.round(a.frac * 100) + '%"></i></div>' + Math.round(a.frac * 100) + '% · ' + Math.round(a.F.reduce((s, f) => s + f.dias, 0)) + ' dias</td></tr>'; }).join('') + '</table>' : '<div class="metro-dica">Nenhuma obra em andamento.</div>') + '<div class="metro-dica">' + feitas.length + ' obras concluídas.</div>';
    h += '<h2>Métodos e fases</h2>' + Object.keys(D.METODOS).map((k) => { const Mt = D.METODOS[k]; return '<details><summary><b>' + esc(Mt.rotulo) + '</b> — ' + esc(Mt.uso) + '</summary><div class="metro-dica">' + esc(Mt.ref) + '</div><ol>' + Mt.fases.map((f) => '<li>' + esc(f.rotulo) + ' — ' + (f.dias ? f.dias + ' dias' : '') + (f.porMetro ? (f.dias ? ' + ' : '') + (1 / f.porMetro).toFixed(0) + ' m/dia' : '') + '</li>').join('') + '</ol></details>'; }).join('');
    return h;
  }
  function pgTarifas(Mm) {
    const T = Mm.empresa.tarifa, Jg = Mm.jogador;
    return '<h2>💳 Sistema de passagens</h2><label>Modelo <select data-tf="modelo">' + opc(D.TARIFAS, T.modelo) + '</select></label> <label>Moeda <input data-em="moeda" style="width:50px" value="' + esc(Mm.empresa.moeda) + '"></label> <label>Tarifa base <input data-tf="base" type="number" step="0.05" style="width:70px" value="' + T.base + '"></label> '
      + '<label>Por zona <input data-tf="porZona" type="number" step="0.05" style="width:60px" value="' + T.porZona + '"></label> <label>Por km (após 3 km) <input data-tf="porKm" type="number" step="0.05" style="width:60px" value="' + T.porKm + '"></label> <label>Teto semanal <input data-tf="teto" type="number" step="1" style="width:60px" value="' + T.teto + '"></label> '
      + '<label>Meio <select data-tf="meio">' + D.MEIOS.map((m) => '<option value="' + m.id + '"' + (T.meio === m.id ? ' selected' : '') + '>' + esc(m.rotulo) + '</option>').join('') + '</select></label>'
      + '<div class="metro-dica">' + esc(D.TARIFAS[T.modelo].nota) + '</div><div class="metro-dica">Integração: baldeação entre linhas dentro da área paga é gratuita (o passageiro só passa a catraca uma vez). No 3D: E na catraca cobra a tarifa base do seu cartão; E na máquina "RECARGA" põe ' + moeda(20) + '.</div>'
      + '<h2>Seu cartão</h2><p>Saldo ' + moeda(Jg.saldo) + ' · gasto ' + moeda(Jg.gasto) + ' · ' + (Jg.viagens || 0) + ' viagens <button data-cj="recarga">+ ' + moeda(20) + '</button> <button data-cj="zerar">Zerar gasto semanal</button></p>'
      + '<h2>Receita por estação (top 15)</h2><table class="metro-tab"><tr><th>Estação</th><th>Entradas</th><th>Receita</th></tr>' + Object.entries(S.S.stats.porEst).sort((a, b) => b[1].receita - a[1].receita).slice(0, 15).map(([id, s]) => '<tr><td>' + esc((R.est(Mm, id) || {}).nome || id) + '</td><td>' + s.entradas + '</td><td>' + moeda(s.receita) + '</td></tr>').join('') + '</table>';
  }
  function pgHistoria() {
    return '<h2>📜 História do metrô</h2><table class="metro-tab">' + D.HISTORIA.map((h) => '<tr><th style="width:60px">' + h.ano + '</th><td>' + esc(h.txt) + '</td></tr>').join('') + '</table>'
      + '<h2>Sistemas: estilo, funcionamento e interligação</h2><table class="metro-tab"><tr><th>Sistema</th><th>Carro (C × L × A)</th><th>Portas/lado</th><th>Carros</th><th>Bitola</th><th>Energia</th><th>Estação</th><th>Notas</th></tr>' + Object.keys(D.ESTILOS).map((k) => { const E = D.ESTILOS[k]; return '<tr><td><b>' + esc(E.rotulo) + '</b></td><td>' + E.Lc.toFixed(2) + ' × ' + E.W.toFixed(2) + ' × ' + E.H.toFixed(2) + ' m</td><td>' + E.portas + '</td><td>' + E.vagoes + '</td><td>' + (E.bitola * 1000).toFixed(0) + ' mm</td><td>' + esc(E.energia) + '</td><td>' + esc(E.estacao.teto + ', ' + E.estacao.colunas + ', ' + E.estacao.entrada + (E.estacao.psd !== 'nenhuma' ? ', portas de plataforma ' + E.estacao.psd : '')) + '</td><td>' + esc(E.nota) + '</td></tr>'; }).join('') + '</table>'
      + '<h2>Referências</h2><ul>' + D.REFERENCIAS.map((r) => '<li><a href="' + esc(r.u) + '" target="_blank" rel="noopener" style="color:#7dd3fc">' + esc(r.t) + '</a></li>').join('') + '</ul>';
  }
  function ligarPagina(pg) {
    const Mm = M(), m = mapa();
    pg.querySelectorAll('[data-op]').forEach((i) => i.addEventListener('change', () => { const k = i.dataset.op, v = i.type === 'checkbox' ? i.checked : (['velocidade', 'demanda'].indexOf(k) >= 0 ? +i.value : i.value); Mm.empresa[k] = v; if (k === 'ativa' || k === 'estilo' || k === 'sinal') S.S._remontar = true; R.alterou(m, k === 'estilo' || k === 'raioX' ? undefined : false); pagina(); }));
    pg.querySelectorAll('[data-tr]').forEach((i) => i.addEventListener('change', () => { const L = R.lin(Mm, i.dataset.tr); L.trens = cl(+i.value || 1, 1, 40); S.S._remontar = true; R.alterou(m, false); }));
    pg.querySelectorAll('[data-ob]').forEach((i) => { const ev = i.tagName === 'BUTTON' ? 'click' : 'change'; i.addEventListener(ev, () => {
      const k = i.dataset.ob, O = Mm.empresa.obras;
      if (k === 'aoEditar' || k === 'pausado') O[k] = i.checked; else if (k === 'diaSeg' || k === 'frentes') O[k] = +i.value;
      else if (k === 'doZero') { if (!confirm('Pôr TODAS as estações e trechos em obra? Os trens param até cada linha ficar pronta.')) return; Mm.obras = []; const ao = O.aoEditar; O.aoEditar = true; Mm.estacoes.forEach((e) => obraEstacao(Mm, e, 'Estação')); Mm.linhas.forEach((L) => { if (L.expressoDe) return; for (let j = 0; j < L.estacoes.length - 1 + (L.circular ? 1 : 0); j++) obraTrecho(Mm, L, L.estacoes[j], L.estacoes[(j + 1) % L.estacoes.length]); }); O.aoEditar = ao; S.S._remontar = true; }
      else if (k === 'concluir') { Mm.obras.forEach((o) => { o.concluida = true; o.i = 99; }); S.S._remontar = true; }
      else if (k === 'limpar') Mm.obras = Mm.obras.filter((o) => !o.concluida);
      R.alterou(m, k === 'doZero' || k === 'concluir' ? undefined : false); pagina(); }); });
    pg.querySelectorAll('[data-tf]').forEach((i) => i.addEventListener('change', () => { const k = i.dataset.tf; Mm.empresa.tarifa[k] = i.tagName === 'SELECT' && k !== 'base' ? i.value : (k === 'modelo' || k === 'meio' ? i.value : +i.value); R.alterou(m, false); pagina(); }));
    pg.querySelectorAll('[data-em]').forEach((i) => i.addEventListener('change', () => { Mm.empresa[i.dataset.em] = i.value; R.alterou(m, false); pagina(); }));
    pg.querySelectorAll('[data-cj]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.cj === 'recarga') Mm.jogador.saldo = +(Mm.jogador.saldo || 0) + 20; else Mm.jogador.gasto = 0; R.alterou(m, false); pagina(); }));
  }

  // ─────────────────────────── planta 2D ───────────────────────────
  /** Malha por cima da planta: eixos das linhas (tracejado no túnel, cheio no elevado), estações e entradas. */
  function desenhar2D(rd, ctx) {
    const map = rd.mapData, Mm = map && map.metro; if (!Mm || !Mm.linhas || !Mm.linhas.length) return; let G; try { G = R.compilar(R.dados(map)); } catch (e) { return; }
    const z = (rd.view && rd.view.zoom) || 1; ctx.save(); ctx.lineCap = 'round';
    G.linhas.forEach((LG) => { if (LG.expresso) return; const ax = LG.ax, L = LG.L, passo = Math.max(5, Math.round(8 / Math.max(0.05, z))); ctx.strokeStyle = L.cor; ctx.globalAlpha = 0.85; ctx.lineWidth = Math.max(2, Math.min(6, z * 3));
      let ant = null; for (let s = 0; s <= ax.L; s += passo) { const q = R.noEixo(ax, s), p = rd.worldToScreen(q.x, q.z), est = ax.EST[Math.min(ax.N - 1, Math.round(s))]; ctx.setLineDash(est === 5 ? [] : [8, 5]); if (ant) { ctx.beginPath(); ctx.moveTo(ant.x, ant.y); ctx.lineTo(p.x, p.y); ctx.stroke(); } ant = p; } });
    ctx.setLineDash([]); ctx.globalAlpha = 1;
    G.niveis.forEach((EL) => { const cs = [[EL.caixa.a0, EL.caixa.u0], [EL.caixa.a1, EL.caixa.u0], [EL.caixa.a1, EL.caixa.u1], [EL.caixa.a0, EL.caixa.u1]].map(([a, u]) => { const [x, y] = R.paraMundo(EL.frame, a, u); return rd.worldToScreen(x, y); });
      ctx.fillStyle = 'rgba(15,61,110,.18)'; ctx.strokeStyle = EL.C.cor; ctx.lineWidth = 1.2; ctx.beginPath(); cs.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (z > 1.2) EL.entradas.forEach((en) => { const ps = [[en.a0, en.u0], [en.a1, en.u0], [en.a1, en.u1], [en.a0, en.u1]].map(([a, u]) => { const [x, y] = R.paraMundo(EL.frame, a, u); return rd.worldToScreen(x, y); }); ctx.fillStyle = '#16a34a'; ctx.beginPath(); ps.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.closePath(); ctx.fill(); }); });
    Mm.estacoes.forEach((e) => { const p = rd.worldToScreen(e.x, e.z); ctx.fillStyle = '#fff'; ctx.strokeStyle = '#111'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p.x, p.y, 5, 0, TAU); ctx.fill(); ctx.stroke(); if (z > 0.35) { ctx.fillStyle = '#0f172a'; ctx.font = 'bold 11px Helvetica'; ctx.fillText('🚇 ' + e.nome, p.x + 8, p.y - 6); } });
    ctx.restore();
  }

  // ─────────────────────────── botão 🚇 no 3D ───────────────────────────
  setInterval(() => { const V = window.View3D, m = V && V._map, tem = !!(m && m.metro && m.metro.linhas && m.metro.linhas.length && V._engine && V._container && V._container.isConnected); let b = document.querySelector('.metro-btn3d'); if (!b && tem) { css(); b = document.createElement('button'); b.className = 'metro-btn3d'; b.textContent = '🚇 Mapa do metrô'; b.title = 'Mapa da malha, editor, obras e tarifas da empresa do metrô'; b.addEventListener('click', () => abrir()); document.body.appendChild(b); } if (b) b.style.display = tem ? 'block' : 'none'; }, 1000);

  window.MetroMapa = { J, abrir, fechar, trocar, desenhar, desenhar2D, esquema, caminhos, inserir, obraEstacao, obraTrecho, metodoAuto };
})();
