/* =====================================================================================================================
 * js/cinema-diretor-timeline.js — [309ª rodada, 30/10/2026] DIRETOR DO "TOUR PELO MAPA": LINHA DO TEMPO COM TRILHAS, CENAS E MINIATURAS
 *
 * Pedido verbatim: "No 'Tour pelo mapa', no modo 'Diretor', o clicar e arrastar às vezes não funciona para mover o traço do frame atual, pois
 * o scroll horizontal acaba sendo movido junto. Deve ter alguma maneira de fazer ou uma coisa ou outra. Reposicionar os takes, cenas colocar
 * diversas trilhas. Pesquise sobre o Blender e outros programas que tenham esta edição de vídeo e implemente no nosso projeto. Deve se ter uma
 * visão dos frames na trilha do Diretor, assim como no Blender."
 *
 * Como ficou (pesquisa em assets/pesquisas/diretor-trilhas-miniaturas-renderizacao-video.md):
 *  • A linha do tempo é desenhada num <canvas> com a rolagem PRÓPRIA (nada de rolagem nativa do navegador "andando junto"). Cada gesto tem um
 *    lugar só, como no sequenciador do Blender e no Kdenlive:
 *      – RÉGUA (faixa de cima, a "área de arrastar o tempo" do Blender): clicar/arrastar move SÓ o cursor (o traço do quadro atual);
 *        Ctrl encaixa nas bordas das tomadas;
 *      – TOMADA: arrastar move a tomada (no tempo e entre trilhas); as bordas (alças) aparam o começo/fim; Shift+clique soma à seleção;
 *      – VAZIO das trilhas: arrastar faz um retângulo de seleção; clique solto tira a seleção;
 *      – BARRA de rolagem (embaixo/à direita), roda do mouse (rola), Shift+roda (rola as trilhas), Ctrl+roda (zoom no ponteiro), botão do
 *        meio (arrasta a vista), ⤢ / Home (ajusta o filme na largura).
 *  • TRILHAS (como os canais do Blender): V1, V2… de câmera — a de cima vence onde houver duas tomadas no mesmo instante; trilhas de texto
 *    (T1…) para as faixas de letreiro; cada trilha pode ser silenciada (👁) e travada (🔒) e renomeada (duplo clique no nome).
 *  • CENAS: faixa logo abaixo da régua com blocos nomeados (como as meta-faixas do Blender): arrastar a cena leva junto as tomadas que começam
 *    dentro dela; as bordas aparam o intervalo; "▶ Tocar a cena" e "🎞️ Renderizar a cena".
 *  • ENCAIXE (🧲): bordas das outras tomadas, cursor, cenas, início do filme e a grade de quadros; tomada que cai em cima de outra na mesma
 *    trilha sobe para a próxima trilha livre (cria uma, se precisar) — como o "shuffle" do Blender.
 *  • MINIATURAS dos quadros dentro das tomadas de câmera (como as miniaturas das faixas de vídeo do Blender 3.0+): renderizadas aos poucos com
 *    uma câmera à parte no renderizador do 3D (a vista principal não se mexe), guardadas na memória enquanto a tomada não muda.
 *  • Desfazer/Refazer (Ctrl+Z / Ctrl+Y do app) em cada edição; teclas com a linha do tempo em foco: Espaço tocar/pausar, ←/→ um quadro
 *    (Shift = 1 s), Home ajustar, K dividir no cursor, Delete apagar, Ctrl+D duplicar, M silenciar a tomada.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const CTr = () => window.CinemaTour;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const toast = (t, ms) => { try { if (window.Utils && Utils.toast) Utils.toast(t, ms || 2400); } catch (e) { /* ignora */ } };
  const L = { HEAD: 132, REGUA: 26, CENAS: 22, VID: 54, TXT: 28, ANIM: 30, BARRA: 11 };
  const altTr = (tr) => (tr.tipo === 'texto' ? L.TXT : tr.tipo === 'anim' ? L.ANIM : L.VID);   /* [311ª] trilha de animação */
  const icoTr = (tr) => (tr.tipo === 'texto' ? '🔤 ' : tr.tipo === 'anim' ? '🎞️ ' : '🎥 ');
  /** a tomada pode ficar nesta trilha? animação só em trilha de animação; letreiro em vídeo/texto; câmera só em vídeo */
  const cabeNa = (tk, tr) => (tk.tipo === 'anim' ? tr.tipo === 'anim' : tk.tipo === 'letreiro' ? tr.tipo !== 'anim' : tr.tipo === 'video');
  const D = { jan: null, cv: null, pxs: 40, x0: 0, y0: 0, sel: new Set(), selCena: null, snap: true, mini: true, arr: null, pedidos: [], cache: new Map(), altura: 330, linhaSnap: null, caixa: null, hover: null, _raf: 0 };
  const F = () => (CTr() ? CTr().filmeAtual() : null);
  const durDe = (tk) => Math.max(0.2, +tk.dur || 1);
  const fps = () => { const f = F(); return (f && +f.fps) || 30; };
  const tCursor = () => { const C = CTr() && CTr().CT; return C && C.ativo && C.modo === 'filme' ? C.t : ((C && C._tCursor) || 0); };
  const fmtT = (s) => { s = Math.max(0, s); return Math.floor(s / 60) + ':' + (s % 60).toFixed(1).padStart(4, '0'); };

  /* ═════════ edição com desfazer ═════════ */
  function aplicarJSON(js) { const Fn = JSON.parse(js); CTr().salvarFilme(Fn); render(); renderInspetor(); }
  function mudar(rotulo, fn, antesJS) {
    const f = F(); if (!f) return; const antes = antesJS || JSON.stringify(f); const r = fn(f); if (r === false) return;
    CTr().salvarFilme(f); const depois = JSON.stringify(F());
    if (antes !== depois) { try { if (window.History && History.push) History.push({ label: '🎬 ' + rotulo, undo: () => aplicarJSON(antes), redo: () => aplicarJSON(depois) }); } catch (e) { /* ignora */ } }
    render(); renderInspetor();
  }

  /* ═════════ geometria ═════════ */
  /* [311ª] "Ao não precisar mais do scroll horizontal, na janela do Diretor, ele deve desaparecer." — as barras só ocupam lugar quando o
     conteúdo não cabe (D._temH / D._temV, decididas no começo de cada desenho) */
  const areaW = () => (D.cv ? D.cv.clientWidth : 600) - (D._temV ? L.BARRA : 0);
  const areaH = () => (D.cv ? D.cv.clientHeight : 300) - (D._temH ? L.BARRA : 0);
  function decidirBarras(f) { if (!D.cv) return; const W = D.cv.clientWidth, H = D.cv.clientHeight, totY = alturaConteudo(f), T = fimFilme(f); D._temV = totY > H - L.REGUA - L.CENAS - 1; D._temH = T * 1.01 > (W - (D._temV ? L.BARRA : 0) - L.HEAD) / D.pxs; if (D._temH && !D._temV) D._temV = totY > H - L.BARRA - L.REGUA - L.CENAS - 1; }
  const xDe = (t) => L.HEAD + (t - D.x0) * D.pxs;
  const tDe = (x) => D.x0 + (x - L.HEAD) / D.pxs;
  /** linhas das trilhas, de cima para baixo (a última trilha da lista fica em cima, como os canais do Blender) */
  function linhas(f) {
    const out = []; let y = L.REGUA + L.CENAS - D.y0;
    for (let i = f.trilhas.length - 1; i >= 0; i--) { const tr = f.trilhas[i], h = altTr(tr); out.push({ tr, i, y, h }); y += h; }
    return out;
  }
  const alturaConteudo = (f) => f.trilhas.reduce((s, tr) => s + altTr(tr), 0);
  const fimFilme = (f) => CTr().duracao(f);
  function limitarRolagem(f) {
    decidirBarras(f); if (!D._temH) D.x0 = 0;
    const vis = (areaW() - L.HEAD) / D.pxs, fim = Math.max(fimFilme(f) + vis * 0.5, vis);
    D.x0 = cl(D.x0, 0, Math.max(0, fim - vis));
    const visY = areaH() - L.REGUA - L.CENAS; D.y0 = cl(D.y0, 0, Math.max(0, alturaConteudo(f) - visY));
  }
  function ajustar() { const f = F(); if (!f) return; const T = Math.max(5, fimFilme(f) * 1.04); D.pxs = cl((areaW() - L.HEAD - 12) / T, 2, 600); D.x0 = 0; render(); }

  /* ═════════ janela ═════════ */
  function abrir() {
    const C = CTr(); if (!C || !C.mapa()) { toast('Abra um mapa.'); return null; } C.cssCinema(); cssDiretor(); if (D.jan) D.jan.remove();
    const tipos = C.TIPOS_TOMADA, j = D.jan = document.createElement('div'); j.className = 'cinJan cinTl cinDir'; j.style.height = D.altura + 'px';
    j.innerHTML = '<div class="dirAlca" data-alca title="Arraste para mudar a altura"></div><div class="bar" data-cab style="cursor:move"><b>🎬 Diretor</b>'
      + '<button data-d="ini" title="Início (Home)">⏮</button><button data-d="play" title="Tocar/pausar a prévia (Espaço)">▶</button><button data-d="stop" title="Parar">⏹</button><span data-tempo class="dirTempo">0:00.0</span>'
      + '<select data-d2="add" title="Acrescenta no cursor, na trilha da tomada selecionada"><option value="">+ Tomada…</option>' + Object.keys(tipos).map((k) => '<option value="' + k + '">' + tipos[k] + '</option>').join('') + '</select>'
      + '<button data-d="kf" title="Marca a pose atual da câmera como keyframe da tomada selecionada (no cursor)">📍</button><button data-d="pose" title="Usa a pose atual da câmera na tomada (fixa: pose; dolly: início/fim; órbita/grua: centro)">🎥</button>'
      + '<button data-d="dividir" title="Divide as tomadas selecionadas no cursor (K)">✂</button><button data-d="dup" title="Duplicar (Ctrl+D)">⧉</button><button data-d="del" title="Apagar (Delete)">🗑</button>'
      + '<button data-d="cena" title="Nova cena: abrange as tomadas selecionadas (ou 10 s a partir do cursor)">🎬＋ Cena</button><button data-d="trV" title="Nova trilha de câmera (fica por cima das outras)">＋ V</button><button data-d="trT" title="Nova trilha de texto (letreiros)">＋ T</button><button data-d="trA" title="Nova trilha de animação (objetos e câmeras do cenário se movendo: keyframes, trilho ou carrossel)">＋ A</button><button data-d="camNova" title="Põe uma câmera do cenário na pose atual da vista 3D e cria uma tomada filmando por ela">📹＋</button>'
      + '<button data-d="auto" title="Filme do trajeto: monta as tomadas a partir do trajeto atual do tour (cortes onde muda o trecho)">✨</button>'
      + '<button data-d="trajetos" title="Trajetos do tour: gerar novos (aleatórios), retomar os guardados, ligar/desligar os trilhos">🛸 Trajetos</button><button data-d="trilho" title="Trilho do tour (o trajeto atual) no 3D e no 2D: liga/desliga">🛤️</button><button data-d="trilhoFilme" title="Trilho da câmera do filme (por onde a câmera passa em todas as tomadas, na cor de cada uma): liga/desliga">〰️</button>'
      + '<button data-d="snap" title="Encaixe nas bordas, no cursor e nos quadros (Ctrl inverte enquanto arrasta)">🧲</button><button data-d="mini" title="Miniaturas dos quadros nas tomadas">🖼️</button><button data-d="fit" title="Ajustar o filme na largura (Home)">⤢</button>'
      + '<button class="rec" data-d="render" title="Renderiza o filme quadro a quadro, com resolução, quadros por segundo, superamostragem e desfoque de movimento escolhidos">🎞️ Renderizar…</button>'
      + '<button data-d="rec" title="Grava em tempo real (rápido, qualidade da tela)">⏺</button><button data-d="exp" title="Exportar o filme (.json)">💾</button><button data-d="imp" title="Importar um filme (.json)">📂</button><span style="flex:1"></span><button data-d="x">✕</button></div>'
      + '<div class="corpo"><div class="dirArea"><canvas tabindex="0" data-tl></canvas></div><div class="insp" data-insp></div></div>';
    document.body.appendChild(j); C.arrastavel(j, j.querySelector('[data-cab]')); try { window.Reproducao3D && Reproducao3D.registrarJanela('diretor', j); } catch (e) { /* ignora */ }   /* [311ª] contorno quando o filme toca */
    D.cv = j.querySelector('[data-tl]');
    j.addEventListener('click', onBotao); j.addEventListener('change', onMuda);
    ligarCanvas(D.cv); ligarAlca(j.querySelector('[data-alca]'));
    try { new ResizeObserver(() => render()).observe(j.querySelector('.dirArea')); } catch (e) { /* ignora */ }
    if (!D._timer) D._timer = setInterval(passoMiniaturas, 70);
    try { C.restaurarTrilhos && C.restaurarTrilhos(); } catch (e) { /* ignora */ }   /* [310ª] trilhos como ficaram gravados no mapa */
    requestAnimationFrame(() => { ajustarSeVazio(); render(); renderInspetor(); });
    return j;
  }
  function ajustarSeVazio() { if (!D._ajustado) { D._ajustado = true; ajustar(); } }
  function fechar() { const C = CTr(); if (C && C.CT.ativo) C.pararControle(); try { window.AnimFilme && AnimFilme.limpar(); } catch (e) { /* ignora */ }   /* [311ª] objetos voltam ao lugar */ if (D.jan) D.jan.remove(); D.jan = null; D.cv = null; try { C && C.sobreposicao(null); } catch (e) { /* ignora */ } }
  const aberto = () => !!(D.jan && D.jan.isConnected);
  function cssDiretor() {
    if (document.getElementById('cinDirCss')) return; const s = document.createElement('style'); s.id = 'cinDirCss';
    s.textContent = '.cinDir{display:flex;flex-direction:column;min-height:180px}.cinDir .dirAlca{height:6px;cursor:ns-resize;margin:-1px 0 0;border-radius:10px 10px 0 0}.cinDir .dirAlca:hover{background:rgba(56,189,248,.35)}'
      + '.cinDir .dirTempo{font:12px ui-monospace,monospace;min-width:150px;padding:0 4px}.cinDir .corpo{flex:1;display:flex;min-height:0}.cinDir .dirArea{flex:1;position:relative;min-width:0}'
      + '.cinDir canvas[data-tl]{position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;user-select:none;outline:none}'
      + '.cinDir .insp{width:300px;overflow:auto;border-left:1px solid rgba(127,127,127,.3);padding:8px;font-size:12px}.cinDir .insp label{display:flex;justify-content:space-between;gap:6px;align-items:center;margin:3px 0}.cinDir .insp input,.cinDir .insp select{max-width:150px}'
      + '.cinDir .trItem{border:1px solid rgba(127,127,127,.3);border-radius:8px;padding:5px 6px;margin:5px 0}.cinDir .trItem.at{border-color:#facc15;background:rgba(250,204,21,.08)}.cinDir .trInfo{font-size:11px;opacity:.75;margin:3px 0}.cinDir .trBts{display:flex;gap:3px;flex-wrap:wrap}.cinDir .trChk{display:flex;gap:6px;align-items:center;margin:3px 0}.cinDir .kfTab{width:100%;border-collapse:collapse;margin:4px 0}.cinDir .kfTab th{font-size:10.5px;opacity:.7;font-weight:500}.cinDir .kfTab input{width:100%;max-width:none;box-sizing:border-box;padding:1px 2px}.cinDir .kfTab td{padding:1px}.cinDir .trChk label{display:inline;margin:0}.cinDir .trChk input{width:auto;flex:none;margin:0}.cinDir .trItem input[data-trnome]{background:transparent;color:inherit;border:1px solid rgba(127,127,127,.35);border-radius:4px;font-weight:600}.cinDir .trBts button{padding:2px 6px}'
      + '.cinDir button.on{background:#0e7490;border-color:#22d3ee;color:#fff}.cinDir .renomear{position:absolute;z-index:3;font:12px system-ui;padding:1px 4px}';
    document.head.appendChild(s);
  }
  function ligarAlca(a) {
    a.addEventListener('pointerdown', (e) => {
      e.preventDefault(); const j = D.jan, r = j.getBoundingClientRect(), y0 = e.clientY, h0 = r.height, top0 = r.top; a.setPointerCapture(e.pointerId);
      const mv = (ev) => { const h = cl(h0 - (ev.clientY - y0), 180, window.innerHeight - 40); D.altura = h; j.style.height = h + 'px'; if (j.style.top && j.style.top !== 'auto') j.style.top = (top0 + h0 - h) + 'px'; render(); };
      const up = () => { a.removeEventListener('pointermove', mv); a.removeEventListener('pointerup', up); };
      a.addEventListener('pointermove', mv); a.addEventListener('pointerup', up);
    });
  }

  /* ═════════ desenho ═════════ */
  function pedirRender() { if (D._raf) return; D._raf = requestAnimationFrame(() => { D._raf = 0; render(); }); }
  function render() {
    if (!aberto() || !D.cv) return; const f = F(); if (!f) return; const cv = D.cv, dpr = window.devicePixelRatio || 1, W = cv.clientWidth, H = cv.clientHeight; if (W < 10 || H < 10) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    limitarRolagem(f); const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const css = getComputedStyle(D.jan), fundo = '#151a22', txt = css.color || '#e5e7eb'; D.pedidos = [];
    g.fillStyle = fundo; g.fillRect(0, 0, W, H);
    const aw = areaW(), ah = areaH(), T = fimFilme(f), C = CTr(), sel = D.sel;
    /* trilhas */
    const LS = linhas(f);
    g.save(); g.beginPath(); g.rect(0, L.REGUA + L.CENAS, aw, ah - L.REGUA - L.CENAS); g.clip();
    LS.forEach((ln, k) => {
      g.fillStyle = k % 2 ? '#1a2029' : '#1d242e'; g.fillRect(L.HEAD, ln.y, aw - L.HEAD, ln.h);
      if (ln.tr.mudo) { g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(L.HEAD, ln.y, aw - L.HEAD, ln.h); }
      g.strokeStyle = 'rgba(255,255,255,.06)'; g.beginPath(); g.moveTo(0, ln.y + ln.h - 0.5); g.lineTo(aw, ln.y + ln.h - 0.5); g.stroke();
    });
    /* fim do filme */
    const xf = xDe(T); if (xf > L.HEAD && xf < aw) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(xf, L.REGUA + L.CENAS, aw - xf, ah); }
    /* tomadas */
    f.tomadas.forEach((tk) => {
      const ln = LS.find((x) => x.tr.id === tk.trilha); if (!ln) return; const x0 = xDe(tk.inicio), x1 = xDe(tk.inicio + durDe(tk)); if (x1 < L.HEAD || x0 > aw) return;
      desenharTomada(g, tk, ln, x0, x1, sel.has(tk.id), C, aw);
    });
    g.restore();
    /* cabeçalhos das trilhas */
    g.save(); g.beginPath(); g.rect(0, L.REGUA + L.CENAS, L.HEAD, ah - L.REGUA - L.CENAS); g.clip();
    LS.forEach((ln) => {
      g.fillStyle = '#232a35'; g.fillRect(0, ln.y, L.HEAD, ln.h); g.fillStyle = ln.tr.tipo === 'texto' ? '#db2777' : ln.tr.tipo === 'anim' ? '#b45309' : '#2563eb'; g.fillRect(0, ln.y, 4, ln.h);
      g.fillStyle = ln.tr.mudo ? 'rgba(229,231,235,.4)' : txt; g.font = '600 12px system-ui,sans-serif'; g.textBaseline = 'middle'; g.save(); g.beginPath(); g.rect(6, ln.y, (ln.tr.tipo !== 'video' ? L.HEAD - 54 : L.HEAD - 10), ln.h); g.clip(); g.fillText(icoTr(ln.tr) + (ln.tr.nome || ln.tr.id), 9, ln.y + Math.min(15, ln.h / 2)); g.restore();
      const yb = ln.tr.tipo !== 'video' ? ln.y + ln.h / 2 : ln.y + ln.h - 14; g.font = '13px system-ui'; g.globalAlpha = ln.tr.mudo ? 0.45 : 1; g.fillText(ln.tr.mudo ? '🚫' : '👁', L.HEAD - 44, yb); g.globalAlpha = ln.tr.travada ? 1 : 0.45; g.fillText(ln.tr.travada ? '🔒' : '🔓', L.HEAD - 22, yb); g.globalAlpha = 1;
      g.strokeStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.moveTo(0, ln.y + ln.h - 0.5); g.lineTo(L.HEAD, ln.y + ln.h - 0.5); g.stroke();
    });
    g.restore();
    /* régua */
    g.fillStyle = '#0f1319'; g.fillRect(0, 0, aw, L.REGUA); g.fillStyle = '#9ca3af'; g.font = '11px ui-monospace,monospace'; g.textBaseline = 'top';
    g.fillText(Math.round(fps()) + ' qps', 8, 7);
    const passos = [1 / fps(), 2 / fps(), 5 / fps(), 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300, 600], maior = passos.find((p) => p * D.pxs >= 70) || 600, menor = passos.find((p) => p * D.pxs >= 9) || maior;
    g.save(); g.beginPath(); g.rect(L.HEAD, 0, aw - L.HEAD, L.REGUA); g.clip(); g.strokeStyle = '#4b5563';
    for (let t = Math.floor(D.x0 / menor) * menor; t <= tDe(aw) + menor; t += menor) { const x = Math.round(xDe(t)) + 0.5, ehM = Math.abs(t / maior - Math.round(t / maior)) < 1e-6; g.beginPath(); g.moveTo(x, ehM ? 12 : 19); g.lineTo(x, L.REGUA); g.stroke(); if (ehM) g.fillText(maior < 1 ? fmtT(t) + ' ·' + Math.round(t * fps()) : Math.floor(t / 60) + ':' + String(Math.round(t % 60)).padStart(2, '0'), x + 3, 2); }
    g.restore();
    /* faixa das cenas */
    g.fillStyle = '#121720'; g.fillRect(0, L.REGUA, aw, L.CENAS); g.fillStyle = '#9ca3af'; g.font = '11px system-ui'; g.textBaseline = 'middle'; g.fillText('🎬 Cenas', 9, L.REGUA + L.CENAS / 2);
    g.save(); g.beginPath(); g.rect(L.HEAD, L.REGUA, aw - L.HEAD, L.CENAS); g.clip();
    (f.cenas || []).forEach((c) => { const x0 = xDe(c.inicio), x1 = xDe(c.inicio + Math.max(0.2, +c.dur || 1)); g.fillStyle = c.cor || '#7c3aed'; g.globalAlpha = 0.85; g.fillRect(x0, L.REGUA + 2, x1 - x0, L.CENAS - 4); g.globalAlpha = 1; if (D.selCena === c.id) { g.strokeStyle = '#fde047'; g.lineWidth = 2; g.strokeRect(x0 + 1, L.REGUA + 3, x1 - x0 - 2, L.CENAS - 6); g.lineWidth = 1; } g.fillStyle = '#fff'; g.font = '600 11px system-ui'; g.fillText(c.nome || 'Cena', Math.max(x0, L.HEAD) + 5, L.REGUA + L.CENAS / 2); });
    g.restore();
    g.strokeStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.moveTo(L.HEAD - 0.5, 0); g.lineTo(L.HEAD - 0.5, ah); g.stroke();
    /* linha de encaixe */
    if (D.linhaSnap != null) { const x = xDe(D.linhaSnap); g.strokeStyle = '#facc15'; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(x, L.REGUA); g.lineTo(x, ah); g.stroke(); g.setLineDash([]); }
    /* retângulo de seleção */
    if (D.caixa) { const b = D.caixa; g.fillStyle = 'rgba(56,189,248,.12)'; g.strokeStyle = '#38bdf8'; g.fillRect(Math.min(b.x0, b.x1), Math.min(b.y0, b.y1), Math.abs(b.x1 - b.x0), Math.abs(b.y1 - b.y0)); g.strokeRect(Math.min(b.x0, b.x1) + 0.5, Math.min(b.y0, b.y1) + 0.5, Math.abs(b.x1 - b.x0), Math.abs(b.y1 - b.y0)); }
    /* cursor (traço do quadro atual) */
    const tc = tCursor(), xc = xDe(tc);
    if (xc >= L.HEAD && xc <= aw) { g.strokeStyle = '#f97316'; g.lineWidth = 2; g.beginPath(); g.moveTo(xc, L.REGUA - 6); g.lineTo(xc, ah); g.stroke(); g.lineWidth = 1; g.fillStyle = '#f97316'; g.beginPath(); g.moveTo(xc - 7, 0); g.lineTo(xc + 7, 0); g.lineTo(xc + 7, 10); g.lineTo(xc, 17); g.lineTo(xc - 7, 10); g.closePath(); g.fill(); }
    /* barras de rolagem */
    const vis = (aw - L.HEAD) / D.pxs, tot = Math.max(T + vis * 0.5, vis), bw = aw - L.HEAD, tw = Math.max(24, bw * vis / tot), tx = L.HEAD + (bw - tw) * (tot > vis ? D.x0 / (tot - vis) : 0);
    if (D._temH) { g.fillStyle = '#0f1319'; g.fillRect(0, ah, W, L.BARRA); g.fillStyle = D.arr && D.arr.tipo === 'barraH' ? '#94a3b8' : '#475569'; g.fillRect(tx, ah + 2, tw, L.BARRA - 4); D._barraH = { x: tx, w: tw, bw, tot, vis }; } else D._barraH = null;
    const visY = ah - L.REGUA - L.CENAS, totY = alturaConteudo(f); if (D._temV) { g.fillStyle = '#0f1319'; g.fillRect(aw, 0, L.BARRA, H); }
    if (D._temV && totY > visY) { const th = Math.max(20, visY * visY / totY), ty = L.REGUA + L.CENAS + (visY - th) * D.y0 / (totY - visY); g.fillStyle = '#475569'; g.fillRect(aw + 2, ty, L.BARRA - 4, th); D._barraV = { y: ty, h: th, visY, totY }; } else D._barraV = null;
    atualizarTempo();
  }
  function desenharTomada(g, tk, ln, x0, x1, ehSel, C, aw) {
    const cor = (C.CORES_T && C.CORES_T[tk.tipo]) || '#555', y = ln.y + 2, h = ln.h - 4, w = Math.max(3, x1 - x0 - 1);
    g.save(); g.beginPath(); g.rect(x0, y, w, h); g.clip();
    g.fillStyle = cor; g.globalAlpha = tk.mudo || ln.tr.mudo ? 0.35 : 0.9; g.fillRect(x0, y, w, h); g.globalAlpha = 1;
    if (C.ehCamera(tk) && ln.tr.tipo !== 'texto') {
      /* miniaturas dos quadros (como as faixas de vídeo do Blender) */
      const ht = h - 14, wt = Math.round(ht * 16 / 9);
      if (D.mini && ht > 16) {
        const passoT = wt / D.pxs, q = Math.pow(2, Math.round(Math.log2(Math.max(1 / 16, passoT)))), d = durDe(tk);
        const xi = Math.max(x0, L.HEAD - wt), xfim = Math.min(x1, aw + wt);
        for (let xs = x0 + Math.floor((xi - x0) / wt) * wt; xs < xfim; xs += wt) {
          const tl = cl((xs - x0 + wt / 2) / D.pxs, 0, d - 1e-3), tq = cl(Math.floor(tl / q) * q + q / 2, 0, d - 1e-3), ch = chaveMini(tk, tq), img = D.cache.get(ch);
          if (img) { g.drawImage(img, xs, y + 13, wt, ht); } else { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(xs + 1, y + 13, wt - 2, ht); if (D.pedidos.length < 400) D.pedidos.push({ ch, tk, tl: tq }); }
          g.strokeStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.moveTo(xs + wt - 0.5, y + 13); g.lineTo(xs + wt - 0.5, y + h); g.stroke();
        }
      }
    }
    if (tk.trans && tk.trans !== 'corte') { const tw = Math.min(w, Math.max(6, (+tk.transDur || 0.8) * D.pxs)); g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(x0, y + h); g.lineTo(x0 + tw, y); g.lineTo(x0, y); g.closePath(); g.fill(); }
    if (tk.saida && tk.saida !== 'corte') { const tw = Math.min(w, Math.max(6, (+tk.saidaDur || 0.8) * D.pxs)), x1 = x0 + w; g.fillStyle = tk.saida === 'fadeBranco' ? 'rgba(255,255,255,.34)' : 'rgba(0,0,0,.42)'; g.beginPath(); g.moveTo(x1, y + h); g.lineTo(x1 - tw, y); g.lineTo(x1, y); g.closePath(); g.fill(); }   /* [312ª] saída */
    g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(x0, y, w, 13); g.fillStyle = '#fff'; g.font = '600 10.5px system-ui'; g.textBaseline = 'middle';
    const m0 = C.mapa(), tit = (tk.tipo === 'letreiro' ? '🔤 ' + (tk.texto || '') : tk.tipo === 'anim' && window.AnimFilme ? '🎞️ ' + AnimFilme.rotuloAlvo(m0, tk.alvo) + ' · ' + ({ keyframes: 'keyframes', trilho: 'trilho', orbita: 'carrossel' }[tk.modo] || '') : tk.tipo === 'camera' && window.AnimFilme ? '📹 ' + ((AnimFilme.camera(m0, tk.camId) || {}).nome || 'câmera?') : (tk.nome || tk.tipo)) + (tk.texto && tk.tipo !== 'letreiro' ? ' · “' + tk.texto + '”' : '') + ' · ' + durDe(tk).toFixed(1) + ' s';
    g.fillText(tit, Math.max(x0, L.HEAD) + 4, y + 7);
    if (tk.mudo) { g.fillText('🚫', x0 + w - 16, y + 7); }
    g.restore();
    if (ehSel) { g.strokeStyle = '#fde047'; g.lineWidth = 2; g.strokeRect(x0 + 1, y + 1, w - 2, h - 2); g.lineWidth = 1; }
    else { g.strokeStyle = 'rgba(0,0,0,.5)'; g.strokeRect(x0 + 0.5, y + 0.5, w - 1, h - 1); }
    if (ehSel || (D.hover && D.hover.tk === tk)) { g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(x0, y, 5, h); g.fillRect(x0 + w - 5, y, 5, h); }
    if (ln.tr.travada) { g.fillStyle = 'rgba(0,0,0,.25)'; for (let xx = x0 - h; xx < x0 + w; xx += 8) { g.beginPath(); g.moveTo(xx, y + h); g.lineTo(xx + h, y); g.lineTo(xx + h + 3, y); g.lineTo(xx + 3, y + h); g.closePath(); g.fill(); } }
  }
  function atualizarTempo() {
    if (!D.jan) return; const el = D.jan.querySelector('[data-tempo]'), f = F(); if (!el || !f) return; const t = tCursor(), T = fimFilme(f), q = fps();
    el.textContent = fmtT(t) + ' / ' + fmtT(T) + '  ·  q ' + Math.round(t * q) + '/' + Math.round(T * q);
    const C = CTr() && CTr().CT, b = D.jan.querySelector('[data-d="play"]'); if (b) b.textContent = C && C.ativo && C.modo === 'filme' && !C.pausado ? '⏸' : '▶';
    const sn = D.jan.querySelector('[data-d="snap"]'); if (sn) sn.classList.toggle('on', D.snap);
    const Cx = CTr() && CTr().CT, tl = D.jan.querySelector('[data-d="trilho"]'), tf = D.jan.querySelector('[data-d="trilhoFilme"]'), tj = D.jan.querySelector('[data-d="trajetos"]'); if (tl) tl.classList.toggle('on', !!(Cx && Cx.previa)); if (tf) tf.classList.toggle('on', !!(Cx && Cx.trilhoFilme)); if (tj) tj.classList.toggle('on', D.painel === 'trajetos');   /* [310ª] */ const mi = D.jan.querySelector('[data-d="mini"]'); if (mi) mi.classList.toggle('on', D.mini);
  }
  /** chamado a cada pose do filme (js/cinema-tour.js): cursor andando e a vista acompanhando */
  function aoPose() {
    if (!aberto()) return; const C = CTr().CT; if (C.ativo && C.modo === 'filme') { const t = C.t, vis = (areaW() - L.HEAD) / D.pxs; if (t > D.x0 + vis * 0.92 || t < D.x0) D.x0 = Math.max(0, t - vis * 0.1); }
    pedirRender();
  }

  /* ═════════ miniaturas ═════════ */
  function hashStr(s) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
  function chaveMini(tk, tl) { if (!tk._hm) { const c = Object.assign({}, tk); ['inicio', 'trilha', 'nome', 'texto', 'sub', 'textoPos', 'trans', 'transDur', 'saida', 'saidaDur', 'mudo', '_hm'].forEach((k) => delete c[k]); Object.defineProperty(tk, '_hm', { value: hashStr(JSON.stringify(c)), enumerable: false, configurable: true }); } return tk.id + '|' + tk._hm + '|' + tl.toFixed(3); }
  /** renderiza a pose numa miniatura com uma câmera à parte no renderizador do 3D (a vista principal continua onde está) */
  function renderMini(p, w, h) {
    const E = CTr().eng(); if (!E || !E.renderer || !E.scene || !E.camera3 || !E.THREE || !E._ready) return null;
    const T = E.THREE, R = E.renderer, cv = R.domElement;
    const cam = D._cam || (D._cam = new T.PerspectiveCamera(60, w / h, 0.1, 1000));
    cam.fov = p.fov || 60; cam.aspect = w / h; cam.near = E.camera3.near; cam.far = E.camera3.far; cam.updateProjectionMatrix();
    /* mesma convenção do motor (engine3d.js cameraForward: rotX(pitch) e depois rotY(yaw) de {0,0,1}) */
    let v = { x: 0, y: 0, z: 1 }; { const c = Math.cos(p.pitch), s = Math.sin(p.pitch); v = { x: v.x, y: v.y * c - v.z * s, z: v.y * s + v.z * c }; } { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); v = { x: v.x * c - v.z * s, y: v.y, z: v.x * s + v.z * c }; }
    cam.position.set(p.x, p.y, p.z); cam.up.set(0, 1, 0); cam.lookAt(p.x + v.x, p.y + v.y, p.z + v.z); if (p.roll) cam.rotateZ(-p.roll); cam.updateMatrixWorld(true);
    const CT = CTr().CT, linha = CT.linha3D, linhaVis = linha ? linha.visible : false; if (linha) linha.visible = false;
    try {
      if (cv.width < w || cv.height < h) { cv.width = Math.max(cv.width, w); cv.height = Math.max(cv.height, h); }
      const csAnt = R.outputColorSpace, csQuero = E.renderTarget && E.renderTarget.texture.colorSpace === T.SRGBColorSpace ? T.SRGBColorSpace : (T.LinearSRGBColorSpace || csAnt);
      R.setRenderTarget(null); if (csAnt !== csQuero) R.outputColorSpace = csQuero; R.setViewport(0, 0, w, h); R.render(E.scene, cam); if (R.outputColorSpace !== csAnt) R.outputColorSpace = csAnt;
      const out = document.createElement('canvas'); out.width = w; out.height = h; out.getContext('2d').drawImage(cv, 0, cv.height - h, w, h, 0, 0, w, h);
      return out;
    } catch (e) { console.warn('[309ª] miniatura', e); return null; }
    finally { if (linha) linha.visible = linhaVis; }
  }
  function passoMiniaturas() {
    if (!aberto() || !D.mini || !D.pedidos.length) return; const C = CTr(); if (!C) return; const CT = C.CT;
    if ((CT.ativo && CT.modo === 'filme' && !CT.pausado) || CT.offline || (window.CinemaRender && CinemaRender.ocupado && CinemaRender.ocupado())) return;
    let feitos = 0; const t0 = performance.now();
    while (D.pedidos.length && feitos < 4 && performance.now() - t0 < 30) {
      const pd = D.pedidos.shift(); if (D.cache.has(pd.ch)) continue;
      let p = null; try { p = C.poseTomada(pd.tk, cl(pd.tl / durDe(pd.tk), 0, 1), pd.tl, (+pd.tk.inicio || 0) + pd.tl); } catch (e) { p = null; }
      const img = p ? renderMini(p, 160, 90) : null; if (!img) { D.pedidos = []; return; }
      D.cache.set(pd.ch, img); feitos++; if (D.cache.size > 900) { const k = D.cache.keys().next().value; D.cache.delete(k); }
    }
    if (feitos) pedirRender();
  }

  /* ═════════ acerto (hit-test) ═════════ */
  function acerto(x, y) {
    const f = F(), aw = areaW(), ah = areaH();
    if (D._temH && y >= ah && x >= L.HEAD && x < aw) return { area: 'barraH' };
    if (D._temV && x >= aw && y >= L.REGUA + L.CENAS && y < ah) return { area: 'barraV' };
    if (y < L.REGUA) return x >= L.HEAD ? { area: 'regua' } : { area: 'nada' };
    if (y < L.REGUA + L.CENAS) {
      if (x < L.HEAD) return { area: 'nada' };
      const cs = (f.cenas || []).slice().reverse().find((c) => x >= xDe(c.inicio) - 3 && x <= xDe(c.inicio + Math.max(0.2, +c.dur || 1)) + 3);
      if (!cs) return { area: 'cenasVazio' }; const x0 = xDe(cs.inicio), x1 = xDe(cs.inicio + Math.max(0.2, +cs.dur || 1));
      return { area: 'cena', cena: cs, borda: x - x0 < 6 && x1 - x0 > 16 ? 'e' : x1 - x < 6 && x1 - x0 > 16 ? 'd' : null };
    }
    const ln = linhas(f).find((l) => y >= l.y && y < l.y + l.h); if (!ln) return { area: 'nada' };
    if (x < L.HEAD) { const yb = ln.tr.tipo !== 'video' ? ln.y + ln.h / 2 : ln.y + ln.h - 14; if (Math.abs(y - yb) < 10 && x >= L.HEAD - 50 && x < L.HEAD - 28) return { area: 'cab', ln, botao: 'mudo' }; if (Math.abs(y - yb) < 10 && x >= L.HEAD - 28) return { area: 'cab', ln, botao: 'trava' }; return { area: 'cab', ln }; }
    const t = tDe(x), tks = f.tomadas.filter((tk) => tk.trilha === ln.tr.id), tk = tks.slice().reverse().find((q) => t >= q.inicio - 4 / D.pxs && t <= q.inicio + durDe(q) + 4 / D.pxs);
    if (!tk) return { area: 'vazio', ln, t };
    const x0 = xDe(tk.inicio), x1 = xDe(tk.inicio + durDe(tk)), larg = x1 - x0, alca = Math.min(7, larg / 4);
    return { area: 'tomada', tk, ln, borda: x - x0 < alca ? 'e' : x1 - x < alca ? 'd' : null };
  }

  /* ═════════ encaixe ═════════ */
  function pontosEncaixe(f, excluir) {
    const pts = [0, tCursor()]; f.tomadas.forEach((tk) => { if (excluir.has(tk.id)) return; pts.push(tk.inicio, tk.inicio + durDe(tk)); }); (f.cenas || []).forEach((c) => pts.push(c.inicio, c.inicio + (+c.dur || 0))); return pts;
  }
  function encaixar(cands, pts, inverte) {
    const lig = D.snap !== !!inverte; if (!lig) return { d: 0, em: null }; const lim = 9 / D.pxs; let best = null;
    cands.forEach((c) => pts.forEach((p) => { const d = p - c; if (Math.abs(d) <= lim && (!best || Math.abs(d) < Math.abs(best.d))) best = { d, em: p }; }));
    if (best) return best;
    const q = 1 / fps(); if (cands.length) { const d = Math.round(cands[0] / q) * q - cands[0]; return { d, em: null }; }   /* grade de quadros */
    return { d: 0, em: null };
  }

  /* ═════════ ponteiro ═════════ */
  function posDe(e) { const r = D.cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function irCursor(t, comPrevia) { const C = CTr(); t = cl(t, 0, Math.max(0, fimFilme(F()))); C.CT._tCursor = t; if (C.CT.ativo && C.CT.modo === 'filme') C.CT.t = t; else if (comPrevia !== false) C.previaCursor(); pedirRender(); }
  function ligarCanvas(cv) {
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
    cv.addEventListener('pointerdown', (e) => {
      e.preventDefault(); try { cv.focus({ preventScroll: true }); } catch (er) { cv.focus(); } const f = F(); if (!f) return; const { x, y } = posDe(e); cv.setPointerCapture(e.pointerId);
      if (e.button === 1 || (e.button === 0 && e.altKey && e.shiftKey)) { D.arr = { tipo: 'pan', x, y, x0: D.x0, y0: D.y0 }; return; }
      if (e.button !== 0) return; const h = acerto(x, y);
      if (h.area === 'regua') { D.arr = { tipo: 'cursor' }; moverCursorPara(x, e); return; }
      if (h.area === 'barraH') { const b = D._barraH; if (x >= b.x && x <= b.x + b.w) D.arr = { tipo: 'barraH', x, x0: D.x0 }; else { D.x0 += (x < b.x ? -1 : 1) * b.vis * 0.9; render(); } return; }
      if (h.area === 'barraV') { D.arr = { tipo: 'barraV', y, y0: D.y0 }; return; }
      if (h.area === 'cab') { if (h.botao) { mudar(h.botao === 'mudo' ? 'Silenciar trilha' : 'Travar trilha', (ff) => { const tr = ff.trilhas.find((q) => q.id === h.ln.tr.id); if (h.botao === 'mudo') tr.mudo = !tr.mudo; else tr.travada = !tr.travada; }); } return; }
      if (h.area === 'cena') {
        D.painel = null; D.selCena = h.cena.id; D.sel.clear(); renderInspetor();
        const dentro = f.tomadas.filter((tk) => tk.inicio >= h.cena.inicio - 1e-6 && tk.inicio < h.cena.inicio + (+h.cena.dur || 0) - 1e-6 && !(f.trilhas.find((q) => q.id === tk.trilha) || {}).travada);
        D.arr = { tipo: h.borda ? 'cenaBorda' : 'cena', borda: h.borda, id: h.cena.id, t0: tDe(x), orig: { inicio: h.cena.inicio, dur: +h.cena.dur || 1 }, tks: dentro.map((tk) => ({ id: tk.id, inicio: tk.inicio })), antes: JSON.stringify(f), moveu: false };
        render(); return;
      }
      if (h.area === 'cenasVazio') { D.selCena = null; renderInspetor(); render(); return; }
      if (h.area === 'tomada') {
        D.painel = null; D.selCena = null; const id = h.tk.id;
        if (e.shiftKey || e.ctrlKey || e.metaKey) { if (D.sel.has(id)) D.sel.delete(id); else D.sel.add(id); } else if (!D.sel.has(id)) { D.sel.clear(); D.sel.add(id); }
        renderInspetor(); if (!D.sel.has(id)) { render(); return; }
        if (h.ln.tr.travada) { toast('🔒 Trilha travada — destrave (🔓) para mover.'); render(); return; }
        const ids = h.borda ? [id] : [...D.sel], ordemV = linhas(f).map((l) => l.tr.id);
        D.arr = { tipo: h.borda ? 'aparar' : 'mover', borda: h.borda, idClicado: id, t0: tDe(x), linha0: ordemV.indexOf(h.ln.tr.id), antes: JSON.stringify(f), moveu: false,
          orig: ids.map((k) => { const tk = f.tomadas.find((q) => q.id === k); return tk && { id: k, inicio: tk.inicio, dur: durDe(tk), trilha: tk.trilha, s0: tk.s0, s1: tk.s1 }; }).filter(Boolean).filter((o) => !(f.trilhas.find((q) => q.id === o.trilha) || {}).travada) };
        render(); return;
      }
      if (h.area === 'vazio') { if (!(e.shiftKey || e.ctrlKey)) D.sel.clear(); D.selCena = null; D.arr = { tipo: 'caixa', x, y, base: new Set(D.sel) }; D.caixa = null; renderInspetor(); render(); }
    });
    cv.addEventListener('pointermove', (e) => {
      const { x, y } = posDe(e); D._ultPos = { x, y, ctrl: e.ctrlKey || e.metaKey, ev: e };
      if (!D.arr) { const h = acerto(x, y); const hv = h.area === 'tomada' ? h : null; if ((D.hover && D.hover.tk) !== (hv && hv.tk)) { D.hover = hv; pedirRender(); }
        cv.style.cursor = h.area === 'regua' ? 'ew-resize' : h.area === 'tomada' ? (h.borda ? 'col-resize' : 'grab') : h.area === 'cena' ? (h.borda ? 'col-resize' : 'grab') : h.area === 'cab' && h.botao ? 'pointer' : h.area === 'vazio' ? 'crosshair' : 'default'; return; }
      arrastar(x, y, e.ctrlKey || e.metaKey); rolarNaBorda();
    });
    const soltar = () => { const a = D.arr; D.arr = null; D.linhaSnap = null; cancelAnimationFrame(D._rafBorda); D._rafBorda = 0; if (!a) return; finalizar(a); render(); };
    cv.addEventListener('pointerup', soltar); cv.addEventListener('pointercancel', soltar);
    cv.addEventListener('wheel', (e) => {
      e.preventDefault(); const { x } = posDe(e);
      if (e.ctrlKey || e.metaKey) { const t = tDe(x), k = Math.exp(-e.deltaY * 0.0015); D.pxs = cl(D.pxs * k, 2, 600); D.x0 = t - (x - L.HEAD) / D.pxs; }
      else if (e.shiftKey) D.y0 += e.deltaY; else D.x0 += ((Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY)) / D.pxs;
      render();
    }, { passive: false });
    cv.addEventListener('dblclick', (e) => {
      const { x, y } = posDe(e), h = acerto(x, y), f = F();
      if (h.area === 'cab') renomear(h.ln.y, h.ln.tr.nome || h.ln.tr.id, (v) => mudar('Renomear trilha', (ff) => { ff.trilhas.find((q) => q.id === h.ln.tr.id).nome = v; }));
      else if (h.area === 'cena') renomear(L.REGUA, h.cena.nome || 'Cena', (v) => mudar('Renomear cena', (ff) => { ff.cenas.find((q) => q.id === h.cena.id).nome = v; }), xDe(h.cena.inicio));
      else if (h.area === 'vazio' && h.ln.tr.tipo === 'texto') { D.sel.clear(); addTomada('letreiro', h.ln.tr.id, tDe(x)); }
      void f;
    });
    cv.addEventListener('keydown', teclado);
  }
  /* [312ª] pedido verbatim: "A tecla DEL deve funcionar para elimitar as tomadas, quando elas estiverem selecionadas." — antes só valia com
     o FOCO no canvas da linha do tempo: depois de clicar no inspetor, na barra, ou no 3D, o Delete ia para outro lugar (e no 3D podia
     até apagar o objeto mirado). Agora: se o último clique foi dentro da janela do Diretor e há tomadas selecionadas, Delete/Backspace
     apaga as tomadas — em qualquer foco, menos quando se digita num campo. */
  let _ultimoToqueDiretor = false;
  window.addEventListener('pointerdown', (e) => { _ultimoToqueDiretor = !!(D.jan && D.jan.isConnected && D.jan.contains(e.target)); }, true);
  window.addEventListener('keydown', (e) => {
    if (e.key !== 'Delete' && e.key !== 'Backspace') return;
    if (!D.jan || !D.jan.isConnected || !D.sel || !D.sel.size || !_ultimoToqueDiretor) return;
    const t = e.target; if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
    if (window.TrilhoEditor && TrilhoEditor.ativo && TrilhoEditor.ativo()) return;   /* editando um trilho: o Delete é dele */
    e.preventDefault(); e.stopImmediatePropagation(); botao('del');
  }, true);
  function renomear(y, valor, aoFim, x) {
    const inp = document.createElement('input'); inp.className = 'renomear'; inp.value = valor; inp.style.left = ((x || 8) + 4) + 'px'; inp.style.top = (y + 2) + 'px'; inp.style.width = '110px';
    D.jan.querySelector('.dirArea').appendChild(inp); inp.focus(); inp.select();
    const ok = (salvar) => { if (!inp.isConnected) return; const v = inp.value.trim(); inp.remove(); if (salvar && v) aoFim(v); };
    inp.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Enter') ok(true); if (e.key === 'Escape') ok(false); }); inp.addEventListener('blur', () => ok(true));
  }
  function moverCursorPara(x, e) {
    let t = tDe(x); const f = F();
    if (e && (e.ctrlKey || e.metaKey)) { const r = encaixar([t], pontosEncaixe(f, new Set()).slice(2), false); if (r.em != null) { t = r.em; D.linhaSnap = t; } else D.linhaSnap = null; } else { const q = 1 / fps(); t = Math.round(t / q) * q; D.linhaSnap = null; }
    irCursor(t);
  }
  function arrastar(x, y, ctrl) {
    const a = D.arr, f = F(); if (!a || !f) return;
    if (a.tipo === 'pan') { D.x0 = a.x0 - (x - a.x) / D.pxs; D.y0 = a.y0 - (y - a.y); render(); return; }
    if (a.tipo === 'cursor') { moverCursorPara(x, { ctrlKey: ctrl }); return; }
    if (a.tipo === 'barraH') { const b = D._barraH; D.x0 = a.x0 + (x - a.x) * (b.tot - b.vis) / Math.max(1, b.bw - b.w); render(); return; }
    if (a.tipo === 'barraV') { const b = D._barraV; if (b) { D.y0 = a.y0 + (y - a.y) * (b.totY - b.visY) / Math.max(1, b.visY - b.h); render(); } return; }
    if (a.tipo === 'caixa') {
      D.caixa = { x0: a.x, y0: a.y, x1: x, y1: y }; const t0 = tDe(Math.min(a.x, x)), t1 = tDe(Math.max(a.x, x)), ya = Math.min(a.y, y), yb = Math.max(a.y, y), LS = linhas(f);
      D.sel = new Set(a.base); f.tomadas.forEach((tk) => { const ln = LS.find((l) => l.tr.id === tk.trilha); if (!ln || ln.y + ln.h < ya || ln.y > yb) return; if (tk.inicio + durDe(tk) < t0 || tk.inicio > t1) return; D.sel.add(tk.id); });
      render(); return;
    }
    const dt = tDe(x) - a.t0; if (Math.abs(dt * D.pxs) > 2) a.moveu = true; if (!a.moveu) return;
    if (a.tipo === 'mover') {
      const ids = new Set(a.orig.map((o) => o.id)), pts = pontosEncaixe(f, ids), minIni = Math.min(...a.orig.map((o) => o.inicio));
      let d = Math.max(-minIni, dt); const cands = []; a.orig.forEach((o) => { cands.push(o.inicio + d, o.inicio + o.dur + d); });
      const r = encaixar(cands, pts, ctrl); d = Math.max(-minIni, d + r.d); D.linhaSnap = r.em;
      const LS = linhas(f), ordem = LS.map((l) => l.tr.id), lnAg = LS.find((l) => y >= l.y && y < l.y + l.h), dl = lnAg ? ordem.indexOf(lnAg.tr.id) - a.linha0 : 0;
      a.orig.forEach((o) => {
        const tk = f.tomadas.find((q) => q.id === o.id); if (!tk) return; tk.inicio = +(o.inicio + d).toFixed(4);
        let alvo = o.trilha; if (dl) { const i0 = ordem.indexOf(o.trilha), id2 = ordem[cl(i0 + dl, 0, ordem.length - 1)], tr2 = f.trilhas.find((q) => q.id === id2); if (tr2 && !tr2.travada && cabeNa(tk, tr2)) alvo = id2; }
        tk.trilha = alvo;
      });
      render(); return;
    }
    if (a.tipo === 'aparar') {
      const o = a.orig[0], tk = o && f.tomadas.find((q) => q.id === o.id); if (!tk) return; const pts = pontosEncaixe(f, new Set([o.id]));
      if (a.borda === 'e') { let ini = cl(o.inicio + dt, 0, o.inicio + o.dur - 0.2); const r = encaixar([ini], pts, ctrl); ini = cl(ini + r.d, 0, o.inicio + o.dur - 0.2); D.linhaSnap = r.em; const corte = ini - o.inicio; tk.inicio = +ini.toFixed(4); tk.dur = +(o.dur - corte).toFixed(4); if (tk.tipo === 'trajeto' && o.s0 != null && o.s1 != null) tk.s0 = +cl(o.s0 + (o.s1 - o.s0) * corte / o.dur, 0, (o.s1 || 1) - 0.001).toFixed(5); }
      else { let fim = Math.max(o.inicio + 0.2, o.inicio + o.dur + dt); const r = encaixar([fim], pts, ctrl); fim = Math.max(o.inicio + 0.2, fim + r.d); D.linhaSnap = r.em; let nd = fim - o.inicio; if (tk.tipo === 'trajeto' && o.s0 != null && o.s1 != null) { const s1 = o.s0 + (o.s1 - o.s0) * nd / o.dur; if (s1 > 1) { nd = o.dur * (1 - o.s0) / Math.max(1e-6, o.s1 - o.s0); tk.s1 = 1; } else tk.s1 = +s1.toFixed(5); } tk.dur = +nd.toFixed(4); }
      delete tk._hm; render(); return;
    }
    if (a.tipo === 'cena' || a.tipo === 'cenaBorda') {
      const c = f.cenas.find((q) => q.id === a.id); if (!c) return;
      if (a.tipo === 'cena') { const minIni = Math.min(a.orig.inicio, ...a.tks.map((o) => o.inicio)); let d = Math.max(-minIni, dt); const r = encaixar([a.orig.inicio + d, a.orig.inicio + a.orig.dur + d], pontosEncaixe(f, new Set(a.tks.map((o) => o.id))), ctrl); d = Math.max(-minIni, d + r.d); D.linhaSnap = r.em; c.inicio = +(a.orig.inicio + d).toFixed(4); a.tks.forEach((o) => { const tk = f.tomadas.find((q) => q.id === o.id); if (tk) tk.inicio = +(o.inicio + d).toFixed(4); }); }
      else if (a.borda === 'e') { let ini = cl(a.orig.inicio + dt, 0, a.orig.inicio + a.orig.dur - 0.2); const r = encaixar([ini], pontosEncaixe(f, new Set()), ctrl); ini = cl(ini + r.d, 0, a.orig.inicio + a.orig.dur - 0.2); D.linhaSnap = r.em; c.inicio = +ini.toFixed(4); c.dur = +(a.orig.inicio + a.orig.dur - ini).toFixed(4); }
      else { let fim = Math.max(a.orig.inicio + 0.2, a.orig.inicio + a.orig.dur + dt); const r = encaixar([fim], pontosEncaixe(f, new Set()), ctrl); fim = Math.max(a.orig.inicio + 0.2, fim + r.d); D.linhaSnap = r.em; c.dur = +(fim - a.orig.inicio).toFixed(4); }
      render();
    }
  }
  /** arrastando perto das bordas: a vista anda (só enquanto se arrasta algo) */
  function rolarNaBorda() {
    const a = D.arr; if (!a || !['mover', 'aparar', 'cursor', 'cena', 'cenaBorda', 'caixa'].includes(a.tipo) || D._rafBorda) return;
    const passo = () => { D._rafBorda = 0; const p = D._ultPos; if (!D.arr || !p) return; const aw = areaW(); let v = 0; if (p.x < L.HEAD + 16) v = -(L.HEAD + 16 - p.x); else if (p.x > aw - 16) v = p.x - (aw - 16); if (!v) return; const x0 = D.x0; D.x0 = Math.max(0, D.x0 + v * 0.6 / D.pxs); if (D.x0 !== x0) { if (D.arr.tipo === 'caixa') { D.arr.x -= (D.x0 - x0) * D.pxs; } arrastar(p.x, p.y, p.ctrl); } D._rafBorda = requestAnimationFrame(passo); };
    D._rafBorda = requestAnimationFrame(passo);
  }
  function finalizar(a) {
    const f = F(); if (!f) return;
    if (a.tipo === 'caixa') { D.caixa = null; renderInspetor(); return; }
    if ((a.tipo === 'mover' || a.tipo === 'aparar' || a.tipo === 'cena' || a.tipo === 'cenaBorda') && a.moveu) {
      let subiu = 0; if (a.tipo === 'mover') subiu = resolverSobreposicao(f, a.orig.map((o) => o.id));
      if (a.tipo === 'aparar') resolverSobreposicao(f, [a.orig[0] && a.orig[0].id].filter(Boolean));
      if (a.tipo === 'cena') resolverSobreposicao(f, a.tks.map((o) => o.id));
      mudar(a.tipo === 'mover' ? 'Mover tomada(s)' : a.tipo === 'aparar' ? 'Aparar tomada' : 'Mover/aparar cena', () => {}, a.antes);
      if (subiu) toast('↥ ' + subiu + ' tomada(s) caíram em cima de outra e subiram para a próxima trilha livre.', 2600);
      CTr().previaCursor();
    }
  }
  /** tomada em cima de outra na mesma trilha → próxima trilha livre acima (do mesmo tipo); cria uma se precisar (como o "shuffle" do Blender) */
  function resolverSobreposicao(f, ids) {
    let n = 0; const sobrepoe = (tk, trId) => f.tomadas.some((q) => q !== tk && q.trilha === trId && q.inicio < tk.inicio + durDe(tk) - 1e-4 && q.inicio + durDe(q) > tk.inicio + 1e-4);
    ids.map((id) => f.tomadas.find((q) => q.id === id)).filter(Boolean).sort((a, b) => a.inicio - b.inicio).forEach((tk) => {
      if (!sobrepoe(tk, tk.trilha)) return; const tipo = (f.trilhas.find((q) => q.id === tk.trilha) || {}).tipo || 'video';
      const i0 = f.trilhas.findIndex((q) => q.id === tk.trilha); let alvo = f.trilhas.slice(i0 + 1).find((q) => q.tipo === tipo && !q.travada && !sobrepoe(tk, q.id));
      if (!alvo) { alvo = novaTrilha(f, tipo); } tk.trilha = alvo.id; n++;
    });
    return n;
  }
  function novaTrilha(f, tipo) {
    const n = f.trilhas.filter((q) => q.tipo === tipo).length + 1, pre = tipo === 'texto' ? 'T' : tipo === 'anim' ? 'A' : 'V', tr = { id: CTr().novoId(pre), nome: pre + n, tipo };
    let i = -1; f.trilhas.forEach((q, k) => { if (q.tipo === tipo) i = k; }); f.trilhas.splice(i + 1 || f.trilhas.length, 0, tr); return tr;
  }

  /* ═════════ teclado ═════════ */
  function teclado(e) {
    const C = CTr(); if (!C) return; const k = e.key, f = F(); let ok = true;
    if (k === ' ' || e.code === 'Space') botao('play');
    else if (k === 'Home') ajustar();
    else if (k === 'ArrowLeft' || k === 'ArrowRight') { const d = (k === 'ArrowLeft' ? -1 : 1) * (e.shiftKey ? 1 : 1 / fps()); irCursor(Math.round((tCursor() + d) * fps()) / fps()); }
    else if (k === 'Delete' || k === 'Backspace') botao('del');
    else if ((k === 'k' || k === 'K') && !e.ctrlKey) botao('dividir');
    else if ((k === 'd' || k === 'D') && (e.ctrlKey || e.metaKey)) botao('dup');
    else if ((k === 'm' || k === 'M') && !e.ctrlKey && D.sel.size) mudar('Silenciar tomada', (ff) => { ff.tomadas.forEach((tk) => { if (D.sel.has(tk.id)) tk.mudo = !tk.mudo; }); });
    else if ((k === 'a' || k === 'A') && (e.ctrlKey || e.metaKey)) { D.sel = new Set(f.tomadas.map((tk) => tk.id)); render(); renderInspetor(); }
    else ok = false;
    if (ok) { e.preventDefault(); e.stopPropagation(); }
  }

  /* ═════════ inspetor ═════════ */
  function campo(rot, k, v, tipo, extra) { return '<label>' + rot + ' <input data-k="' + k + '" type="' + (tipo || 'text') + '" value="' + esc(v == null ? '' : v) + '"' + (extra || '') + '></label>'; }
  const selHtml = (k, v, ops) => '<select data-k="' + k + '">' + Object.keys(ops).map((o) => '<option value="' + esc(o) + '"' + (String(v) === o ? ' selected' : '') + '>' + esc(ops[o]) + '</option>').join('') + '</select>';
  function renderInspetor() {
    if (!aberto()) return; const box = D.jan.querySelector('[data-insp]'), f = F(), C = CTr(); if (!f || !box) return; const m = C.mapa();
    const sel = f.tomadas.filter((tk) => D.sel.has(tk.id));
    if (D.painel === 'trajetos') { box.innerHTML = htmlTrajetos(C, m, f); return; }   /* [310ª] */
    if (D.selCena) { const c = (f.cenas || []).find((q) => q.id === D.selCena); if (c) { box.innerHTML = '<b>🎬 Cena</b>' + campo('Nome', 'c.nome', c.nome) + campo('Início (s)', 'c.inicio', c.inicio, 'number', ' step="0.1" min="0"') + campo('Duração (s)', 'c.dur', c.dur, 'number', ' step="0.1" min="0.2"') + '<label>Cor <input data-k="c.cor" type="color" value="' + esc(c.cor || '#7c3aed') + '"></label><div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px"><button data-d="cenaTocar">▶ Tocar a cena</button><button data-d="cenaRender">🎞️ Renderizar a cena</button><button data-d="cenaSel">☑ Selecionar as tomadas</button><button data-d="cenaDel">🗑 Apagar a cena</button></div><div style="opacity:.7;margin-top:6px">Arrastar a cena leva junto as tomadas que começam dentro dela (trilhas travadas ficam). As bordas aparam o intervalo.</div>'; return; } D.selCena = null; }
    if (!sel.length) {
      box.innerHTML = '<b>🎞️ Filme</b>' + campo('Nome', 'f.nome', f.nome) + '<label>Quadros por segundo ' + selHtml('f.fps', String(f.fps || 30), { 24: '24', 25: '25', 30: '30', 50: '50', 60: '60' }) + '</label><label>Aspecto ' + selHtml('f.aspecto', f.aspecto || '16:9', { '16:9': '16:9', 1.85: '1,85:1', 2.39: '2,39:1 (cinema)', '4:3': '4:3' }) + '</label><label>Fade no fim <input data-k="f.fadeFinal" type="checkbox"' + (f.fadeFinal !== false ? ' checked' : '') + '></label>'
        + '<div style="opacity:.75;margin-top:8px;line-height:1.45">• <b>Régua</b> (faixa de cima): clique/arraste move só o cursor (Ctrl encaixa nas bordas).<br>• <b>Tomada</b>: arraste para mover (também para outra trilha); bordas aparam; Shift soma à seleção.<br>• <b>Vazio</b>: arraste = retângulo de seleção.<br>• Roda: rola · Shift+roda: trilhas · Ctrl+roda: zoom · botão do meio: arrasta a vista.<br>• A trilha de vídeo de cima vence; buraco = tela preta. 👁 silencia, 🔒 trava; duplo clique no nome renomeia; duplo clique numa trilha de texto cria um letreiro.<br>• Teclas: Espaço, ←/→ (quadro; Shift = 1 s), K divide, Delete, Ctrl+D, M silencia, Home ajusta.</div>';
      return;
    }
    if (sel.length > 1) { box.innerHTML = '<b>' + sel.length + ' tomadas</b><div style="opacity:.75;margin:6px 0">Arraste qualquer uma para mover todas juntas.</div>' + '<label>Transição de entrada ' + selHtml('m.trans', '', Object.assign({ '': '—' }, C.TRANS)) + '</label><label>Transição de saída ' + selHtml('m.saida', '', Object.assign({ '': '—' }, C.TRANS_SAIDA || {})) + '</label><div style="display:flex;gap:4px;flex-wrap:wrap"><button data-d="cena">🎬＋ Cena com elas</button><button data-d="dup">⧉ Duplicar</button><button data-d="del">🗑 Apagar</button></div>'; return; }
    const tk = sel[0], trilhas = Object.fromEntries(f.trilhas.filter((q) => cabeNa(tk, q)).map((q) => [q.id, icoTr(q) + (q.nome || q.id)]));
    let h = '<b>' + (C.TIPOS_TOMADA[tk.tipo] || tk.tipo) + '</b>' + campo('Nome', 'nome', tk.nome) + campo('Início (s)', 'inicio', tk.inicio, 'number', ' step="0.1" min="0"') + campo('Duração (s)', 'dur', tk.dur, 'number', ' step="0.1" min="0.2"') + '<label>Trilha ' + selHtml('trilha', tk.trilha, trilhas) + '</label>';
    if (tk.tipo === 'anim') { box.innerHTML = h + htmlAnim(C, m, tk); return; }   /* [311ª] */
    if (tk.tipo === 'camera') { h += htmlCamera(C, m, tk); }
    if (tk.tipo === 'letreiro') {
      h += campo('Texto', 'texto', tk.texto) + campo('Subtítulo', 'sub', tk.sub) + '<label>Posição ' + selHtml('textoPos', tk.textoPos || 'baixo', { baixo: 'Embaixo', centro: 'Centro', topo: 'Em cima' }) + '</label>' + campo('Tamanho (×)', 'escala', tk.escala || 1, 'number', ' step="0.1" min="0.3" max="4"') + '<label>Cor <input data-k="cor" type="color" value="' + esc(tk.cor || '#ffffff') + '"></label>' + campo('Aparecer (s)', 'fadeIn', tk.fadeIn == null ? 0.5 : tk.fadeIn, 'number', ' step="0.1" min="0"') + campo('Sumir (s)', 'fadeOut', tk.fadeOut == null ? 0.5 : tk.fadeOut, 'number', ' step="0.1" min="0"');
      box.innerHTML = h; return;
    }
    h += '<label>Entrada ' + selHtml('trans', tk.trans || 'corte', C.TRANS) + '</label>' + campo('Duração da entrada (s)', 'transDur', tk.transDur, 'number', ' step="0.1" min="0.05"') + '<label>Saída ' + selHtml('saida', tk.saida || 'corte', C.TRANS_SAIDA || { corte: 'Corte seco', fade: 'Fade para o preto', fadeBranco: 'Fade para o branco' }) + '</label>' + campo('Duração da saída (s)', 'saidaDur', tk.saidaDur == null ? 0.8 : tk.saidaDur, 'number', ' step="0.1" min="0.05"') + campo('FOV (°)', 'fov', tk.fov, 'number', ' min="15" max="110"') + campo('Tremor de mão (0–3)', 'tremor', tk.tremor || 0, 'number', ' step="0.1" min="0" max="3"') + '<label>Movimento ' + selHtml('easing', tk.easing || 'suave', { suave: 'Suave (acelera e freia)', linear: 'Constante' }) + '</label>';
    if (tk.tipo === 'trajeto') h += '<label>Trajeto ' + selHtml('trajetoId', tk.trajetoId, Object.fromEntries(C.cfgDe(m).trajetos.map((t) => [t.id, 'semente ' + t.seed]))) + '</label>' + campo('Início no trajeto (0–1)', 's0', tk.s0, 'number', ' step="0.01" min="0" max="1"') + campo('Fim no trajeto (0–1)', 's1', tk.s1, 'number', ' step="0.01" min="0" max="1"');
    if (tk.tipo === 'orbita') h += campo('Raio (m)', 'raio', tk.raio, 'number') + campo('Altura (m)', 'altura', tk.altura, 'number') + campo('Ângulo inicial (°)', 'a0g', Math.round((tk.a0 || 0) * 180 / Math.PI), 'number') + campo('Giro (°)', 'girog', Math.round((tk.giro || 0) * 180 / Math.PI), 'number');
    if (tk.tipo === 'grua') h += campo('Raio (m)', 'raio', tk.raio, 'number') + campo('Altura inicial (m)', 'y0', tk.y0, 'number') + campo('Altura final (m)', 'y1', tk.y1, 'number') + campo('Giro (°)', 'dag', Math.round((tk.da || 0) * 180 / Math.PI), 'number');
    if (tk.tipo === 'keyframes') h += '<div>' + (tk.kfs || []).length + ' keyframe(s): posicione a câmera no 3D, ponha o cursor no instante e clique em 📍.</div>';
    if (tk.tipo === 'dolly') h += '<div>🎥 com o cursor na 1ª metade da tomada = início; na 2ª metade = fim.</div>';
    if (tk.tipo === 'fixa') h += '<div>🎥 fixa o enquadramento na pose atual da câmera.</div>';
    if (tk.tipo === 'seguir') h += '<label>Objeto ' + selHtml('objId', tk.objId, Object.fromEntries(((m && m.objects) || []).filter((o) => /carro|onibus|robo|trem|pedestre|drone/.test(o.tipo)).slice(0, 80).map((o) => [o.id, (o.nome || o.tipo).slice(0, 30)]))) + '</label>' + campo('Distância (m)', 'dist', tk.dist, 'number') + campo('Altura (m)', 'altura', tk.altura, 'number') + campo('Lado (−1 a 1)', 'lado', tk.lado, 'number', ' step="0.1" min="-1" max="1"');
    h += '<hr style="opacity:.2">' + campo('Letreiro', 'texto', tk.texto) + campo('Legenda', 'sub', tk.sub) + '<label>Posição ' + selHtml('textoPos', tk.textoPos || 'baixo', { baixo: 'Embaixo', centro: 'Centro', topo: 'Em cima' }) + '</label>';
    box.innerHTML = h;
  }
  /* [310ª] pedido verbatim: "No Tour, modo Diretor, deve ser possível gerar novos trajetos (aleatórios), guardados em lista para caso se queira
     retomá-los. Poder habilitar/desabilitar o trajeto/trilho que a câmera faz." */
  function htmlTrajetos(C, m, f) {
    const c = C.cfgDe(m), CT = C.CT, usos = {}; f.tomadas.forEach((tk) => { if (tk.tipo === 'trajeto' && tk.trajetoId) usos[tk.trajetoId] = (usos[tk.trajetoId] || 0) + 1; });
    const lista = c.trajetos.slice().reverse().map((t) => {
      const st = t.stats || {}, at = t.id === c.atual, dt = t.criado ? new Date(t.criado).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '', mudou = t.sig && C.assinaturaCena && t.sig !== C.assinaturaCena(m);
      return '<div class="trItem' + (at ? ' at' : '') + '" data-trid="' + esc(t.id) + '"><div style="display:flex;gap:4px;align-items:center">' + (at ? '▶' : '') + (t.fixo ? '⭐' : '') + '<input data-trnome="' + esc(t.id) + '" value="' + esc(t.nome || ('Tour semente ' + t.seed)) + '" style="flex:1;min-width:0"></div>'
        + '<div class="trInfo">semente <b>' + t.seed + '</b> · ' + (st.duracao || '?') + ' s · ' + (st.comprimento || '?') + ' m · ' + (st.vaos || 0) + ' vão(s) · ' + (st.comodos || 0) + ' sala(s) · ' + (st.escadas || 0) + ' escada(s)' + (dt ? ' · ' + dt : '') + (usos[t.id] ? ' · usado em ' + usos[t.id] + ' tomada(s)' : '') + (mudou ? ' · ⚠️ cenário mudou' : '') + '</div>'
        + '<div class="trBts"><button data-d="trUsar" title="Usar este trajeto (o trilho do tour e as novas tomadas de trajeto passam a ser dele)">✓ Usar</button><button data-d="trTomada" title="Acrescenta uma tomada com este trajeto inteiro no cursor">＋ Tomada</button><button data-d="trFilme" title="Monta o filme inteiro a partir deste trajeto (substitui as tomadas; Ctrl+Z desfaz)">✨ Filme</button><button data-d="trVoar" title="Voa por este trajeto">🛸</button><button data-d="trEd2d" title="Editar os pontos no Mapa 2D">✏️2D</button><button data-d="trEd3d" title="Editar os pontos no 3D">✏️3D</button><button data-d="trFixar" title="Fixar: não sai da lista quando ela passar de ' + C.MAX_TRAJETOS + '">' + (t.fixo ? '⭐' : '☆') + '</button><button data-d="trExcluir" title="Apagar da lista">🗑</button></div></div>';
    }).join('');
    return '<div style="display:flex;align-items:center;gap:6px"><b>🛸 Trajetos do tour</b><span style="flex:1"></span><button data-d="trajetos" title="Fechar a lista">✕</button></div>'
      + '<div style="display:flex;gap:4px;flex-wrap:wrap;margin:6px 0"><button class="pri" data-d="trNovo" title="Gera um trajeto novo com uma semente sorteada e guarda na lista">🎲 Novo trajeto aleatório</button><button data-d="trDesenhar" title="Desenha um trajeto novo no Mapa 2D, clicando os pontos">🖊️ Desenhar no 2D</button><span style="display:flex;gap:3px;align-items:center">semente <input data-trseed type="number" value="' + c.seed + '" style="width:80px"><button data-d="trSemente" title="Gera com esta semente (a mesma semente no mesmo cenário dá o mesmo trajeto)">⚙️</button></span></div>'
      + '<div class="trChk"><input type="checkbox" id="trChkTour" data-trilho="tour"' + (CT.previa ? ' checked' : '') + '><label for="trChkTour">🛤️ Trilho do tour (trajeto atual)</label></div><div class="trChk"><input type="checkbox" id="trChkFilme" data-trilho="filme"' + (CT.trilhoFilme ? ' checked' : '') + '><label for="trChkFilme">〰️ Trilho da câmera do filme</label></div>'
      + (C.legendaTrajeto && C.trajetoAtual(m) ? '<div style="margin:4px 0"><b style="font-size:12px">Cores do trilho (tipo do trecho):</b>' + C.legendaTrajeto(C.trajetoAtual(m), false) + '</div>' : '')
      + '<div style="opacity:.75;margin:4px 0">' + c.trajetos.length + ' guardado(s) — até ' + C.MAX_TRAJETOS + '; os ⭐ fixados nunca saem. As opções do tour (por fora, interiores, escadas…) ficam no painel 🛸 Tour.</div>' + (lista || '<div style="opacity:.7">Nenhum trajeto ainda.</div>');
  }
  function onMuda(e) {
    const t = e.target, C = CTr();
    if (t.dataset.trnome) { const v = t.value.trim(); if (v) C.mudarTrajeto(t.dataset.trnome, { nome: v }); return; }   /* [310ª] */
    if (t.dataset.trilho) { if (t.dataset.trilho === 'tour') C.definirTrilho(t.checked); else C.definirTrilhoFilme(t.checked); atualizarTempo(); return; }
    if (t.dataset.trseed != null) return;
    if (t.dataset.ak != null || t.dataset.kf != null || t.dataset.tp != null) { onMudaAnim(t); return; }   /* [311ª] */
    if (t.dataset.d2 === 'add' && t.value) { const tipo = t.value; t.value = ''; addTomada(tipo); return; }
    const k = t.dataset.k; if (!k) return; let v = t.type === 'checkbox' ? t.checked : t.value; if (t.type === 'number') v = +v;
    if (k.startsWith('f.')) { mudar('Filme', (f) => { f[k.slice(2)] = k === 'f.fps' ? +v : v; }); C.previaCursor(); return; }
    if (k.startsWith('c.')) { mudar('Cena', (f) => { const c = f.cenas.find((q) => q.id === D.selCena); if (!c) return false; const kk = k.slice(2); c[kk] = kk === 'inicio' ? Math.max(0, v) : kk === 'dur' ? Math.max(0.2, v) : v; }); return; }
    if (k === 'm.trans') { if (!v) return; mudar('Transição', (f) => { f.tomadas.forEach((tk) => { if (D.sel.has(tk.id) && tk.tipo !== 'letreiro') tk.trans = v; }); }); return; }
    if (k === 'm.saida') { if (!v) return; mudar('Transição de saída', (f) => { f.tomadas.forEach((tk) => { if (D.sel.has(tk.id) && tk.tipo !== 'letreiro' && tk.tipo !== 'anim') tk.saida = v; }); }); return; }   /* [312ª] */
    mudar('Editar tomada', (f) => {
      const tk = f.tomadas.find((q) => D.sel.has(q.id)); if (!tk) return false;
      if (k === 'a0g') tk.a0 = v * Math.PI / 180; else if (k === 'girog') tk.giro = v * Math.PI / 180; else if (k === 'dag') tk.da = v * Math.PI / 180; else tk[k] = v;
      if (k === 'dur') tk.dur = Math.max(0.2, v); if (k === 'inicio') tk.inicio = Math.max(0, v); if (k === 'inicio' || k === 'trilha') resolverSobreposicao(f, [tk.id]);
    });
    C.previaCursor();
  }
  function addTomada(tipo, trilhaId, em, extra) {
    const C = CTr(); mudar('+ ' + (C.TIPOS_TOMADA[tipo] || tipo), (f) => {
      const tk = Object.assign(C.novaTomada(tipo), extra || {}), ref = f.tomadas.find((q) => D.sel.has(q.id)); tk.inicio = +(em != null ? em : tCursor()).toFixed(3);
      let tr = trilhaId ? f.trilhas.find((q) => q.id === trilhaId) : ref ? f.trilhas.find((q) => q.id === ref.trilha) : null;
      if (tipo === 'letreiro') { if (!tr || tr.tipo !== 'texto') tr = f.trilhas.find((q) => q.tipo === 'texto') || novaTrilha(f, 'texto'); } else if (tipo === 'anim') { if (!tr || tr.tipo !== 'anim') tr = f.trilhas.find((q) => q.tipo === 'anim') || novaTrilha(f, 'anim'); } else if (!tr || tr.tipo !== 'video') tr = f.trilhas.find((q) => q.tipo === 'video');
      tk.trilha = tr.id; f.tomadas.push(tk); resolverSobreposicao(f, [tk.id]); D.sel = new Set([tk.id]); D.selCena = null;
    });
  }
  /* ═════════ [311ª] câmeras do cenário e animação de objetos (js/animacao-filme.js) ═════════ */
  function htmlCamera(C, m, tk) {
    const cs = window.AnimFilme ? AnimFilme.cameras(m) : [], ops = Object.fromEntries(cs.map((c) => [c.id, '📹 ' + (c.nome || c.id)]));
    return '<label>Câmera ' + (cs.length ? selHtml('camId', tk.camId || '', ops) : '<i>nenhuma no mapa</i>') + '</label>'
      + '<div style="display:flex;gap:4px;flex-wrap:wrap;margin:4px 0"><button data-d="camNova" title="Põe uma câmera nova no mapa na pose atual da vista 3D e usa nesta tomada">📹＋ Câmera aqui</button><button data-d="camMover" title="Leva a câmera escolhida para a pose atual da vista 3D (grava no mapa)">🎥 Câmera ← vista</button><button data-d="camCarrossel" title="Cria uma faixa de animação em carrossel (órbita) para esta câmera, do tamanho desta tomada">🎠 Carrossel nela</button></div>'
      + '<div style="opacity:.7">As câmeras ficam no mapa (como as da ferramenta Câmera do 2D). Para mover/girar a câmera durante a tomada, use uma faixa 🎞️ de animação com ela como alvo.</div>';
  }
  function htmlAnim(C, m, tk) {
    const A = window.AnimFilme; if (!A) return '<div>Animação indisponível.</div>';
    const objs = (m.objects || []).filter((o) => !/^(setor-render|terreno|via-|calcada)/.test(o.tipo || '')).slice().sort((a, b) => String(a.nome || a.tipo).localeCompare(String(b.nome || b.tipo))).slice(0, 400);
    const opAlvo = '<option value="">— escolha —</option>' + A.cameras(m).map((c) => '<option value="cameras:' + esc(c.id) + '"' + (tk.alvo && tk.alvo.lista === 'cameras' && tk.alvo.id === c.id ? ' selected' : '') + '>📹 ' + esc(c.nome || c.id) + '</option>').join('') + objs.map((o) => '<option value="objects:' + esc(o.id) + '"' + (tk.alvo && tk.alvo.lista !== 'cameras' && tk.alvo.id === o.id ? ' selected' : '') + '>' + esc((o.nome || o.tipo).slice(0, 40)) + '</option>').join('');
    const modo = tk.modo || 'keyframes', ehCam = tk.alvo && tk.alvo.lista === 'cameras';
    let h = '<label>Alvo <select data-ak="alvo">' + opAlvo + '</select></label><label>Movimento ' + '<select data-ak="modo">' + [['keyframes', '📍 Keyframes'], ['trilho', '🛤️ Trilho (caminho de pontos)'], ['orbita', '🎠 Carrossel (órbita)']].map(([v, r]) => '<option value="' + v + '"' + (modo === v ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>'
      + '<label>Repetir <select data-ak="repetir">' + [['uma', 'Uma vez'], ['ciclo', 'Em ciclo'], ['vaivem', 'Vai e vem']].map(([v, r]) => '<option value="' + v + '"' + ((tk.repetir || 'uma') === v ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>' + (tk.repetir && tk.repetir !== 'uma' ? '<label>Vezes <input data-ak="vezes" type="number" min="1" max="50" value="' + (tk.vezes || 1) + '"></label>' : '')
      + '<label>Ritmo <select data-ak="easing"><option value="suave"' + (tk.easing !== 'linear' ? ' selected' : '') + '>Suave (acelera e freia)</option><option value="linear"' + (tk.easing === 'linear' ? ' selected' : '') + '>Constante</option></select></label><label>Fica onde terminou <input data-ak="manter" type="checkbox"' + (tk.manter !== false ? ' checked' : '') + '></label><hr style="opacity:.2">';
    if (modo === 'keyframes') {
      const K = (tk.kfs || []).slice().sort((a, b) => a.u - b.u);
      h += '<div style="font-size:11.5px;opacity:.8">Deslocamento em metros a partir do lugar do alvo e giro em graus, em cada ponto da faixa (0–100 %).</div><table class="kfTab"><tr><th>%</th><th>Δx</th><th>Δy</th><th>Δz</th><th>giro°</th><th></th></tr>'
        + K.map((k) => { const i = (tk.kfs || []).indexOf(k); return '<tr>' + ['u', 'dx', 'dy', 'dz', 'giro'].map((c) => '<td><input data-kf="' + i + '.' + c + '" type="number" step="' + (c === 'u' ? 1 : c === 'giro' ? 5 : 0.1) + '" value="' + (c === 'u' ? Math.round((k.u || 0) * 100) : (+k[c] || 0)) + '"></td>').join('') + '<td><button data-d="anKfDel" data-i="' + i + '" title="Apagar">✕</button></td></tr>'; }).join('') + '</table>'
        + '<button data-d="anKfAdd" title="Acrescenta um keyframe no instante do cursor, com os valores que a animação tem ali">＋ Keyframe no cursor</button>';
    } else if (modo === 'trilho') {
      const n = ((tk.trilho && tk.trilho.pts) || []).length;
      h += '<div style="font-size:11.5px;opacity:.8">' + n + ' ponto(s) no mundo (x, altura, z) — ' + (ehCam ? 'a câmera anda por eles.' : 'o objeto anda por eles (altura = acima do lugar dele).') + '</div>'
        + '<div style="display:flex;gap:4px;flex-wrap:wrap;margin:4px 0"><button data-d="anEd2d">✏️ Editar no 2D</button><button data-d="anEd3d">✏️ Editar no 3D</button><button data-d="anCirculo" title="Troca os pontos por um círculo em volta do alvo (raio abaixo)">⭕ Círculo</button><button data-d="anCamPonto" title="Acrescenta um ponto na posição atual da vista 3D">＋ ponto na vista</button></div>'
        + '<label>Raio do círculo (m) <input data-tp="raioCirc" type="number" step="0.5" min="0.5" value="' + (tk._raioCirc || 6) + '"></label><label>' + (ehCam ? 'Olhar para onde vai' : 'Virar para onde vai') + ' <input data-ak="trilho.orientar" type="checkbox"' + (!tk.trilho || tk.trilho.orientar !== false ? ' checked' : '') + '></label>';
    } else {
      const o = tk.orbita || {};
      h += '<div style="font-size:11.5px;opacity:.8">Gira em volta de um centro (vazio = o lugar do alvo' + (ehCam ? '; a câmera olha para o centro' : '') + ').</div>' + ['cx:Centro x (m)', 'cz:Centro z (m)', 'raio:Raio (m)', 'voltas:Voltas (− = sentido contrário)', 'altura:' + (ehCam ? 'Altura da câmera (m)' : 'Subir (m)'), 'a0g:Ângulo inicial (°)'].map((x) => { const [c, r] = x.split(':'); return '<label>' + r + ' <input data-ak="orbita.' + c + '" type="number" step="0.5" value="' + (o[c] != null ? o[c] : '') + '"></label>'; }).join('')
        + (ehCam ? '<label>Olhar para o centro <input data-ak="orbita.olharCentro" type="checkbox"' + (o.olharCentro !== false ? ' checked' : '') + '></label>' : '<label>Virar junto <input data-ak="orbita.orientar" type="checkbox"' + (o.orientar !== false ? ' checked' : '') + '></label>') + '<button data-d="anCentroVista" title="Usa o ponto para onde a vista 3D olha (a 15 m) como centro">🎯 Centro ← vista</button>';
    }
    return h;
  }
  function onMudaAnim(t) {
    const ak = t.dataset.ak, kf = t.dataset.kf, tp = t.dataset.tp; let v = t.type === 'checkbox' ? t.checked : t.value; if (t.type === 'number' && v !== '') v = +v;
    if (tp === 'raioCirc') { const f = F(), tk = f.tomadas.find((q) => D.sel.has(q.id)); if (tk) tk._raioCirc = +v || 6; return; }
    mudar('Animação', (f) => {
      const tk = f.tomadas.find((q) => D.sel.has(q.id) && q.tipo === 'anim'); if (!tk) return false;
      if (kf) { const [i, c] = kf.split('.'), k = (tk.kfs || [])[+i]; if (!k) return false; k[c] = c === 'u' ? Math.max(0, Math.min(1, (+v || 0) / 100)) : (+v || 0); return; }
      if (ak === 'alvo') { if (!v) { tk.alvo = null; return; } const i = v.indexOf(':'); tk.alvo = { lista: v.slice(0, i), id: v.slice(i + 1) }; return; }
      if (ak.indexOf('.') > 0) { const [o, c] = ak.split('.'); tk[o] = Object.assign({}, tk[o] || {}); if (v === '' && t.type === 'number') delete tk[o][c]; else tk[o][c] = v; return; }
      tk[ak] = ak === 'vezes' ? Math.max(1, Math.round(+v || 1)) : v;
    });
    CTr().previaCursor();
  }
  async function criarCameraAqui() {
    const V = window.View3D, m = V && V._map, c = V && V._camera; if (!m || !c || !window.CameraPin) { toast('Abra o "Ver em 3D" para pôr uma câmera.'); return null; }
    const H = +m.alturaPiso || 2.8, piso = Math.max(0, Math.floor((c.y - 0.2) / H)), n = (window.AnimFilme ? AnimFilme.cameras(m).length : 0) + 1;
    const cam = await CameraPin.create(m, { x: +c.x.toFixed(2), y: +c.z.toFixed(2), piso, nome: 'Câmera do filme ' + n, altura: +(c.y - piso * H).toFixed(2) });
    await CameraPin.save(m, cam.id, { mapaDirAngulo: Math.PI - c.yaw, mapaRotPerp: c.pitch, mapaRoll: c.roll || 0 });
    try { if (V._buildFotosNoMapa) await V._buildFotosNoMapa(); } catch (e) { /* ignora */ } try { if (V._rebuildScene) V._rebuildScene(); } catch (e) { /* ignora */ }
    toast('📹 ' + cam.nome + ' posta no mapa (na pose da vista).'); return cam.id;
  }
  async function animAcao(a, el) {
    const C = CTr(), f = F(), m = C.mapa(); if (!f || !m) return; const tk = f.tomadas.find((q) => D.sel.has(q.id)), tc = tCursor();
    if (a === 'camNova') {
      const id = await criarCameraAqui(); if (!id) return;
      if (tk && tk.tipo === 'camera') mudar('Câmera da tomada', (ff) => { ff.tomadas.find((q) => q.id === tk.id).camId = id; });
      else addTomada('camera', null, tc, { camId: id, nome: 'Câmera do filme' });
      return;
    }
    if (a === 'camMover') { const V = window.View3D, c = V && V._camera; if (!tk || tk.tipo !== 'camera' || !tk.camId || !c) return; const H = +m.alturaPiso || 2.8, piso = Math.max(0, Math.floor((c.y - 0.2) / H)); await CameraPin.save(m, tk.camId, { mapaX: +c.x.toFixed(2), mapaY: +c.z.toFixed(2), mapaPiso: piso, mapaAltura: +(c.y - piso * H).toFixed(2), mapaDirAngulo: Math.PI - c.yaw, mapaRotPerp: c.pitch, mapaRoll: c.roll || 0 }); try { if (V._buildFotosNoMapa) await V._buildFotosNoMapa(); if (V._rebuildScene) V._rebuildScene(); } catch (e) { /* ignora */ } D.cache.clear(); render(); toast('🎥 Câmera levada para a vista atual.'); return; }
    if (a === 'camCarrossel') { if (!tk || tk.tipo !== 'camera' || !tk.camId) return; const c = AnimFilme.camera(m, tk.camId), b = AnimFilme.poseBaseCamera(m, c), d = 15, cx = b.x - Math.sin(b.yaw) * Math.cos(b.pitch) * d, cz = b.z + Math.cos(b.yaw) * Math.cos(b.pitch) * d; addTomada('anim', null, tk.inicio, { nome: 'Carrossel ' + (c.nome || ''), alvo: { lista: 'cameras', id: tk.camId }, modo: 'orbita', dur: durDe(tk), orbita: { cx: +cx.toFixed(2), cz: +cz.toFixed(2), raio: +Math.hypot(b.x - cx, b.z - cz).toFixed(2), voltas: 0.5, altura: +b.y.toFixed(2), olharCentro: true } }); toast('🎠 Carrossel criado numa trilha de animação (½ volta em volta do ponto para onde a câmera olha).'); return; }
    if (!tk || tk.tipo !== 'anim') return;
    if (a === 'anKfAdd') { const u = Math.max(0, Math.min(1, (tc - tk.inicio) / durDe(tk))); mudar('Keyframe', (ff) => { const q = ff.tomadas.find((x) => x.id === tk.id); q.kfs = (q.kfs || []).filter((k) => Math.abs(k.u - u) > 0.005).concat(AnimFilme.kfEm(q, u)); }); return; }
    if (a === 'anKfDel') { const i = +el.dataset.i; mudar('Apagar keyframe', (ff) => { const q = ff.tomadas.find((x) => x.id === tk.id); q.kfs.splice(i, 1); }); return; }
    const alvo = AnimFilme.alvoDe(m, tk.alvo); if (!alvo && a !== 'anCamPonto') { toast('Escolha o alvo da animação primeiro.'); return; }
    if (a === 'anCirculo') { const b = alvo.base, r = tk._raioCirc || 6; mudar('Trilho em círculo', (ff) => { const q = ff.tomadas.find((x) => x.id === tk.id); q.trilho = Object.assign({ orientar: true }, q.trilho || {}, { pts: AnimFilme.circulo(b.x - r, b.z, r, 16, alvo.tipo === 'camera' ? b.y : 0) }); }); return; }
    if (a === 'anCamPonto') { const c = window.View3D && View3D._camera; if (!c) return; const by = alvo && alvo.tipo === 'objeto' ? alvo.base.y : 0; mudar('Ponto do trilho', (ff) => { const q = ff.tomadas.find((x) => x.id === tk.id); q.trilho = Object.assign({ orientar: true }, q.trilho || {}); q.trilho.pts = (q.trilho.pts || []).concat({ x: +c.x.toFixed(2), y: +Math.max(0, c.y - by - (alvo && alvo.tipo === 'objeto' ? 1.6 : 0)).toFixed(2), z: +c.z.toFixed(2) }); }); return; }
    if (a === 'anCentroVista') { const c = window.View3D && View3D._camera; if (!c) return; const d = 15; mudar('Centro do carrossel', (ff) => { const q = ff.tomadas.find((x) => x.id === tk.id); q.orbita = Object.assign({}, q.orbita || {}, { cx: +(c.x - Math.sin(c.yaw) * Math.cos(c.pitch) * d).toFixed(2), cz: +(c.z + Math.cos(c.yaw) * Math.cos(c.pitch) * d).toFixed(2) }); }); return; }
    if (a === 'anEd2d' || a === 'anEd3d') {
      if (!window.TrilhoEditor) return; const id = tk.id, antes = JSON.stringify(f), base = alvo.base, pts0 = (tk.trilho && tk.trilho.pts && tk.trilho.pts.length) ? tk.trilho.pts : [{ x: base.x, y: alvo.tipo === 'camera' ? base.y : 0, z: base.z }];
      const vivo = (pts, me) => { const ff = F(), q = ff && ff.tomadas.find((x) => x.id === id); if (!q) return; q.trilho = Object.assign({ orientar: true }, q.trilho || {}, { pts }, me ? { suave: me.suave, raio: me.raio } : {}); CTr().previaCursor(); };
      TrilhoEditor.editar({ onde: a === 'anEd2d' ? '2d' : '3d', titulo: 'Trilho de ' + AnimFilme.rotuloAlvo(m, tk.alvo), pts: pts0, cor: '#f59e0b', yPadrao: alvo.tipo === 'camera' ? base.y : 0, suave: (tk.trilho && tk.trilho.suave) || 'suave', raio: (tk.trilho && tk.trilho.raio) || 3, aoMudar: vivo,
        aoConcluir: (pts, me) => { if (!pts) { aplicarJSON(antes); return; } mudar('Trilho da animação', (ff) => { const q = ff.tomadas.find((x) => x.id === id); if (!q) return false; q.trilho = Object.assign({ orientar: true }, q.trilho || {}, { pts }, me ? { suave: me.suave, raio: me.raio } : {}); }, antes); } });
    }
  }
  function onBotao(e) { const b = e.target.closest('[data-d]'); if (!b) return; botao(b.dataset.d, b); }
  function botao(a, el) {
    const C = CTr(); if (!C) return; const CT = C.CT, f = F(); if (!f) return;
    if (/^(trajetos|trilho|trilhoFilme)$|^tr(Novo|Semente|Usar|Tomada|Filme|Voar|Fixar|Excluir|Ed2d|Ed3d|Desenhar)$/.test(a)) { trajetosAcao(a, el); return; }   /* [311ª] lista fechada: os botões + V / + T (trV/trT) caíam aqui */
    if (/^(an|cam)[A-Z]/.test(a)) { animAcao(a, el); return; }   /* [311ª] animação e câmeras do cenário */   /* [310ª] */ const tc = tCursor(), sel = f.tomadas.filter((tk) => D.sel.has(tk.id));
    if (a === 'x') { fechar(); return; }
    if (a === 'play') { if (CT.ativo && CT.modo === 'filme') CT.pausado = !CT.pausado; else C.tocarFilme(false); atualizarTempo(); return; }
    if (a === 'stop') { if (CT.ativo) { CT._tCursor = CT.t; C.pararControle(); } render(); return; }
    if (a === 'ini') { irCursor(0); D.x0 = 0; render(); return; }
    if (a === 'fit') { ajustar(); return; }
    if (a === 'snap') { D.snap = !D.snap; atualizarTempo(); return; }
    if (a === 'mini') { D.mini = !D.mini; render(); return; }
    if (a === 'trV' || a === 'trT' || a === 'trA') { mudar('Nova trilha', (ff) => { novaTrilha(ff, a === 'trT' ? 'texto' : a === 'trA' ? 'anim' : 'video'); }); return; }
    if (a === 'render') { if (window.CinemaRender) CinemaRender.abrir({}); else toast('A renderização não carregou (js/cinema-render-video.js).'); return; }
    if (a === 'rec') { if (CT.ativo) C.pararControle(); C.tocarFilme(true); toast('⏺ Gravando em tempo real (qualidade da tela) — o vídeo baixa sozinho no fim (Esc cancela). Para alta qualidade use 🎞️ Renderizar…', 3600); return; }
    if (a === 'auto') { const m = C.mapa(); const F2 = C.filmeDoTrajeto(m); if (F2) { D.sel.clear(); C.CT._tCursor = 0; toast('✨ ' + F2.tomadas.length + ' tomadas montadas a partir do trajeto (semente ' + (C.trajetoAtual(m) || {}).seed + ').', 2600); D.cache.clear(); ajustar(); renderInspetor(); } return; }
    if (a === 'exp') { const bl = new Blob([JSON.stringify({ versao: 2, filme: f, trajetos: C.cfgDe(C.mapa()).trajetos }, null, 1)], { type: 'application/json' }), x = document.createElement('a'); x.href = URL.createObjectURL(bl); x.download = (f.nome || 'filme').replace(/[^\w\-]+/g, '_') + '.filme.json'; x.click(); setTimeout(() => URL.revokeObjectURL(x.href), 3000); return; }
    if (a === 'imp') { const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json'; inp.onchange = () => { const fl = inp.files[0]; if (!fl) return; fl.text().then((tx) => { try { const d = JSON.parse(tx), m = C.mapa(), c = C.cfgDe(m); const trs = c.trajetos.concat((d.trajetos || []).filter((t) => !c.trajetos.some((x) => x.id === t.id))); const antes = JSON.stringify(f); C.gravarCfg(m, { trajetos: trs }); mudar('Importar filme', (ff) => { Object.keys(ff).forEach((k) => delete ff[k]); Object.assign(ff, C.normalizarFilme(d.filme)); }, antes); D.sel.clear(); ajustar(); toast('📂 Filme importado.'); } catch (er) { toast('JSON inválido.'); } }); }; inp.click(); return; }
    if (a === 'cena') {
      mudar('Nova cena', (ff) => { let ini = tc, fim = tc + 10; if (sel.length) { ini = Math.min(...sel.map((tk) => tk.inicio)); fim = Math.max(...sel.map((tk) => tk.inicio + durDe(tk))); } const cores = ['#7c3aed', '#0d9488', '#b45309', '#be123c', '#4d7c0f', '#1d4ed8']; const c = { id: C.novoId('cn'), nome: 'Cena ' + ((ff.cenas || []).length + 1), inicio: +ini.toFixed(3), dur: +Math.max(0.2, fim - ini).toFixed(3), cor: cores[(ff.cenas || []).length % cores.length] }; ff.cenas.push(c); D.selCena = c.id; });
      D.sel.clear(); renderInspetor(); return;
    }
    if (a === 'cenaTocar' || a === 'cenaRender' || a === 'cenaSel' || a === 'cenaDel') {
      const c = (f.cenas || []).find((q) => q.id === D.selCena); if (!c) return;
      if (a === 'cenaTocar') { if (CT.ativo) C.pararControle(); C.tocarFilme(false, { de: c.inicio, ate: c.inicio + c.dur }); return; }
      if (a === 'cenaRender') { if (window.CinemaRender) CinemaRender.abrir({ de: c.inicio, ate: c.inicio + c.dur, nome: (f.nome || 'filme') + ' - ' + (c.nome || 'cena') }); return; }
      if (a === 'cenaSel') { D.sel = new Set(f.tomadas.filter((tk) => tk.inicio >= c.inicio - 1e-6 && tk.inicio < c.inicio + c.dur).map((tk) => tk.id)); D.selCena = null; render(); renderInspetor(); return; }
      mudar('Apagar cena', (ff) => { ff.cenas = ff.cenas.filter((q) => q.id !== c.id); }); D.selCena = null; renderInspetor(); return;
    }
    if (!sel.length) { if (['kf', 'pose', 'dividir', 'dup', 'del'].includes(a)) toast('Selecione uma tomada (clique nela na linha do tempo).'); return; }
    const tk = sel[0], t0 = tk.inicio, t1 = tk.inicio + durDe(tk);
    if (a === 'kf') { if (tk.tipo !== 'keyframes') { toast('Selecione uma tomada de keyframes (ou crie uma com "+ Tomada…").'); return; } mudar('Keyframe', (ff) => { const q = ff.tomadas.find((x) => x.id === tk.id), u = cl((tc - t0) / (t1 - t0), 0, 1); q.kfs = (q.kfs || []).filter((k_) => Math.abs(k_.u - u) > 0.01).concat(Object.assign({ u: +u.toFixed(3), fov: q.fov }, C.poseCam())); }); toast('📍 Keyframe em ' + Math.round(cl((tc - t0) / (t1 - t0), 0, 1) * 100) + ' % da tomada.'); return; }
    if (a === 'pose') { mudar('Pose da câmera', (ff) => { const q = ff.tomadas.find((x) => x.id === tk.id), p = C.poseCam(); if (q.tipo === 'fixa') q.pose = p; else if (q.tipo === 'dolly') { if (tc < (t0 + t1) / 2) q.de = p; else q.para = p; } else if (q.tipo === 'orbita' || q.tipo === 'grua') { const d = 15; q.alvo = { x: p.x - Math.sin(p.yaw) * Math.cos(p.pitch) * d, y: Math.max(0, p.y - Math.sin(p.pitch) * d), z: p.z + Math.cos(p.yaw) * Math.cos(p.pitch) * d }; } else return false; }); return; }
    if (a === 'dividir') {
      const alvos = sel.filter((q) => tc > q.inicio + 0.2 && tc < q.inicio + durDe(q) - 0.2); if (!alvos.length) { toast('Ponha o cursor dentro da tomada selecionada.'); return; }
      mudar('Dividir tomada', (ff) => { alvos.forEach((a0) => { const q = ff.tomadas.find((x) => x.id === a0.id), d0 = durDe(q), u = (tc - q.inicio) / d0, b2 = JSON.parse(JSON.stringify(q)); b2.id = C.novoId('tk'); b2.trans = 'corte'; b2.texto = ''; q.dur = +(tc - q.inicio).toFixed(4); b2.inicio = +tc.toFixed(4); b2.dur = +(d0 - q.dur).toFixed(4); if (q.tipo === 'trajeto') { const s0 = q.s0 || 0, s1 = q.s1 == null ? 1 : q.s1, sm = s0 + (s1 - s0) * u; q.s1 = +sm.toFixed(5); b2.s0 = +sm.toFixed(5); } if (q.tipo === 'orbita') { const g0 = q.giro || 0; q.giro = g0 * u; b2.a0 = (q.a0 || 0) + g0 * u; b2.giro = g0 * (1 - u); } if (q.tipo === 'grua') { const ym = q.y0 + (q.y1 - q.y0) * u, dm = (q.da || 0) * u; b2.y0 = ym; q.y1 = ym; b2.a0 = (q.a0 || 0) + dm; b2.da = (q.da || 0) - dm; q.da = dm; } if (q.tipo === 'letreiro') { q.fadeOut = 0; b2.fadeIn = 0; b2.texto = q.texto; } ff.tomadas.push(b2); }); });
      return;
    }
    if (a === 'dup') { mudar('Duplicar', (ff) => { const novos = []; sel.forEach((s0) => { const q = ff.tomadas.find((x) => x.id === s0.id), b2 = JSON.parse(JSON.stringify(q)); b2.id = C.novoId('tk'); b2.inicio = +(q.inicio + durDe(q)).toFixed(4); ff.tomadas.push(b2); novos.push(b2.id); }); resolverSobreposicao(ff, novos); D.sel = new Set(novos); }); return; }
    if (a === 'del') { mudar('Apagar tomada(s)', (ff) => { ff.tomadas = ff.tomadas.filter((q) => !D.sel.has(q.id)); }); D.sel.clear(); renderInspetor(); C.previaCursor(); }
  }

  function trajetosAcao(a, el) {
    const C = CTr(), m = C.mapa(), f = F(), CT = C.CT; if (!m || !f) return;
    if (a === 'trajetos') { D.painel = D.painel === 'trajetos' ? null : 'trajetos'; renderInspetor(); atualizarTempo(); return; }
    if (a === 'trilho') { C.definirTrilho(!CT.previa); renderInspetor(); atualizarTempo(); return; }
    if (a === 'trilhoFilme') { C.definirTrilhoFilme(!CT.trilhoFilme); renderInspetor(); atualizarTempo(); return; }
    if (a === 'trNovo' || a === 'trSemente') {
      const t0 = performance.now(); let tr;
      if (a === 'trNovo') tr = C.novoTrajetoAleatorio(m); else { const inp = D.jan.querySelector('[data-trseed]'), seed = (+(inp && inp.value) || 1) >>> 0; C.gravarCfg(m, { seed }); tr = C.gerarEGuardar(m, { seed }); }
      toast('🎲 ' + (tr.nome || 'Trajeto') + ' — semente ' + tr.seed + ', ' + ((tr.stats || {}).duracao || '?') + ' s (' + Math.round(performance.now() - t0) + ' ms). Guardado na lista.', 3000); D.painel = 'trajetos'; renderInspetor(); return;
    }
    if (a === 'trDesenhar') { C.novoTrajetoDesenhado(); return; }   /* [311ª] */
    const id = el && el.closest('[data-trid]') && el.closest('[data-trid]').dataset.trid, tr = id && C.cfgDe(m).trajetos.find((t) => t.id === id); if (!tr) return;
    if (a === 'trEd2d' || a === 'trEd3d') { C.editarTrajeto(id, a === 'trEd2d' ? '2d' : '3d'); return; }   /* [311ª] */
    if (a === 'trUsar') { C.usarTrajeto(id); toast('✓ Usando ' + (tr.nome || tr.seed) + '.'); }
    else if (a === 'trFixar') C.mudarTrajeto(id, { fixo: !tr.fixo });
    else if (a === 'trVoar') { if (CT.ativo) C.pararControle(); C.voar(id); }
    else if (a === 'trExcluir') { const r = C.excluirTrajeto(id); if (!r.ok) toast('🗑 Não apagado: ' + (r.usam ? r.usam.length + ' tomada(s) do filme usam este trajeto — apague ou troque o trajeto delas antes.' : 'trajeto não encontrado.'), 3600); }
    else if (a === 'trTomada') { C.usarTrajeto(id); const S = C.amostrar(tr, C.cfgDe(m).velocidade); addTomada('trajeto', null, tCursor(), { trajetoId: id, s0: 0, s1: 1, dur: +Math.max(2, (S && S.T) || 20).toFixed(2), easing: 'linear', nome: tr.nome || ('Tour semente ' + tr.seed) }); D.painel = 'trajetos'; }
    else if (a === 'trFilme') { const antes = JSON.stringify(f); C.usarTrajeto(id); const F2 = C.filmeDoTrajeto(m, tr); if (F2) { const depois = JSON.stringify(F()); try { if (window.History && History.push) History.push({ label: '🎬 Filme do trajeto', undo: () => aplicarJSON(antes), redo: () => aplicarJSON(depois) }); } catch (e) { /* ignora */ } D.sel.clear(); D.cache.clear(); toast('✨ ' + F2.tomadas.length + ' tomadas a partir de ' + (tr.nome || 'semente ' + tr.seed) + ' (Ctrl+Z desfaz).', 3000); ajustar(); } }
    renderInspetor(); render();
  }

  window.CinemaDiretor = { abrir, fechar, aberto, render: () => { render(); renderInspetor(); }, aoPose, ajustar, D, acerto, linhas, xDe, tDe, renderMini, resolverSobreposicao };
})();
