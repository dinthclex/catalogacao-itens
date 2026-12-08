/* js/armario-metalico-opcoes.js — [335ª] seção "🔩 Estrutura do armário metálico" na janela do objeto Armário (modelos de estante de aço)
 * (window.ArmarioMetalicoOpcoes335).
 *
 * Pedidos (verbatim, 334ª): "Sobre os armários metálicos, deveria ter uma opção para habilitar os furos que tem nas hastes verticais para
 * colocação de parafusos/rebites. Assim como os próprios parafusos/rebites." · "Sobre o 'Armário metálico 2', deve ter alguma sistemática
 * interativa para a colocação de suas hastes diagonais. [...] coloque como opção para cada estante, por padrão habilitada."
 *
 *   • Furos nas hastes (cantoneiras) e parafusos nos encontros estante × haste (ligar/desligar).
 *   • Hastes diagonais: um seletor por VÃO entre estantes (de baixo para cima): nenhuma, subindo da frente para trás, descendo da frente para
 *     trás ou em X — nos dois lados; "também no fundo" opcional. Um desenho do lado do armário mostra o resultado na hora (clicar num vão
 *     do desenho troca o tipo daquele vão, em ciclo).
 *   • Reforços sob cada estante (3 tubos retangulares ocos): uma caixa por estante.
 *   Muda no 2D e no 3D na hora (o objeto é refeito). JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const MODELOS = { real_metal1: 1, real_metal2: 1, real_metal3: 1 };
  const TIPOS = [['nenhuma', 'Nenhuma'], ['sobe', '╱ Subindo da frente para trás'], ['desce', '╲ Descendo da frente para trás'], ['x', '✕ Em X']];
  const PADRAO = { real_metal2: ['sobe', 'x', 'desce'] };
  function contexto(pn) { return pn.closest('.v3d-abertura-props, [class*="v3d"]') && window.View3D && View3D._map ? View3D : window.MapView; }
  function copias(id) { const out = new Set(); [window.MapView && MapView._map, window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData].forEach((m) => { const o = m && (m.objects || []).find((x) => x && x.id === id); if (o) out.add(o); }); return [...out]; }
  function refazer(o) {
    try { const V = window.View3D; if (V && V._engine && V._container && V._container.isConnected) { const e = (V._engine.mapData && (V._engine.mapData.objects || []).find((x) => x.id === o.id)) || o; V._engine.rebuildObjectIncremental(e); } } catch (e) { /* ignora */ }
    try { if (window.MapView) MapView._redrawDirty = true; } catch (e) { /* ignora */ }
  }
  function prateleirasDe(o) { const D = window.ObjDet && ObjDet.REG && ObjDet.REG.armario, m = D && D.modelos[o.modelo]; return (m && m.estantes) || []; }
  /* [339ª] furação: tudo é posto em FUROS das hastes verticais (um a cada 5 cm, contados de baixo, a partir de 1 na tela) — a altura das
   *  hastes (quantidade de furos), o furo de cada estante (a de cima também pode descer) e o furo de cada ponta das diagonais. Ver layoutAco
   *  em js/objetos/od-mobiliario-real.js. */
  const L339 = (o) => { const E = window.EstanteAco339, sp = E && E.spec(o.modelo); return sp ? E.layoutAco(sp, o) : null; };
  function desenho(cv, vaos, n, L) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height; g.clearRect(0, 0, W, H);
    const top = 8, bot = H - 14, Y = (yM) => bot - (yM / L.h) * (bot - top), xF = W - 18, xT = 18;
    g.fillStyle = '#9aa3ad'; g.fillRect(xT - 2, top, 4, bot - top); g.fillRect(xF - 2, top, 4, bot - top);   /* hastes verticais (fundo à esquerda, frente à direita) */
    g.fillStyle = '#111827'; for (let k = 0; k < L.N; k++) { const y = Y(L.furoY(k)); g.fillRect(xT - 1, y - 1, 2, 2); g.fillRect(xF - 1, y - 1, 2, 2); }   /* furos */
    const ys = L.prateleiras.map((y) => Y(y));
    g.strokeStyle = '#cbd5e1'; g.lineWidth = 3; ys.forEach((y) => { g.beginPath(); g.moveTo(xT, y); g.lineTo(xF, y); g.stroke(); });
    g.lineWidth = 2; g.strokeStyle = '#f2c94c';
    for (let i = 0; i < n - 1; i++) { const tp = vaos[i] || 'nenhuma', d = L.diag[i];
      if (tp === 'sobe' || tp === 'x') { g.beginPath(); g.moveTo(xF, Y(L.furoY(d.fb))); g.lineTo(xT, Y(L.furoY(d.tt))); g.stroke(); }
      if (tp === 'desce' || tp === 'x') { g.beginPath(); g.moveTo(xF, Y(L.furoY(d.ft))); g.lineTo(xT, Y(L.furoY(d.tb))); g.stroke(); } }
    g.fillStyle = '#cbd5e1'; g.font = '10px system-ui'; g.fillText('fundo', 4, H - 2); g.fillText('frente', W - 34, H - 2);
    return ys;
  }
  /* [339ª] "Os furos das hastes verticais do armário deve ser oval, circular, quadrado ou retangular. Por padrão, deve ser circular. Se houver
   *  parafusos e rebites especiais, devem ter como opção também. Todo essa sistemática do 'Armário 6' deve funcionar nos demais armários
   *  metálicos." — forma do furo e fixador (listas em EstanteAco339) nos 3 armários-estante e nos armários de aço fechados */
  const E = () => window.EstanteAco339;
  const selForma = (o) => '<label class="map-panel-field" title="Forma dos furos (padrão: circular). Quadrado é o do parafuso francês, de pescoço quadrado"><span>Forma do furo</span><select class="amo-forma">' + Object.keys(E().FORMAS_FURO).map((k) => '<option value="' + k + '"' + (E().formaFuro(o) === k ? ' selected' : '') + '>' + E().FORMAS_FURO[k].rot + '</option>').join('') + '</select></label>';
  const selFix = (o, padrao) => '<label class="map-panel-field" title="Tipo de parafuso ou rebite colocado em cada furo usado"><span>Parafuso / rebite</span><select class="amo-fix">' + Object.keys(E().FIXADORES).map((k) => '<option value="' + k + '"' + (E().fixacaoDe(o, padrao) === k ? ' selected' : '') + '>' + E().FIXADORES[k] + '</option>').join('') + '</select></label>';
  function ligarFormaFix(box, salvar) {
    const f = box.querySelector('.amo-forma'), x = box.querySelector('.amo-fix');
    if (f) f.addEventListener('change', () => salvar({ furoForma339: f.value === 'circular' ? null : f.value }, '🔩 Forma do furo: ' + f.value));
    if (x) x.addEventListener('change', () => salvar({ fixacao339: x.value }, '🔩 Fixador: ' + E().FIXADORES[x.value]));
  }
  const ligarEstudo = (box, o) => { const b = box.querySelector('.amo-estudo'); if (b) b.addEventListener('click', () => { if (window.EstudoArmarios339) EstudoArmarios339.abrir({ aba: 'metal3d', modelo: o.modelo }); }); };
  /** armário de aço FECHADO (portas): cremalheiras, quantidade e furo das prateleiras, forma do furo e fixador */
  function painelFechado(pn, ctx, o, atual) {
    const sp = E().FECHADOS[o.modelo], D = window.ObjDet && ObjDet.REG && ObjDet.REG.armario, md = D && D.modelos[o.modelo]; if (!sp || !md) return;
    const H = +o.altura || md.h, Lf = E().layoutFechado(Object.assign({}, sp, { hc: H - sp.rodape }), o), chave = o.modelo + '|' + Lf.qtd + '|' + Lf.furos.join(',') + '|' + Lf.N;
    if (atual && atual.dataset.m === chave) return; if (atual) atual.remove();
    const num = (cls, v, max, tit, extra) => '<input type="number" class="' + cls + '" min="1" max="' + max + '" step="1" value="' + (v + 1) + '" title="' + tit + '" style="width:58px"' + (extra || '') + '>';
    const h = '<div class="map-panel-section-title">🔩 Prateleiras e cremalheiras (armário de aço)</div>' + '<div style="margin:6px 0 2px"><button type="button" class="btn secondary sm amo-estudo" title="História dos armários, métodos de construção, furação e fixadores em 2D e os armários de metal em 3D">🔬 Modo estudo (armários de metal)</button></div>'
      + '<div style="font-size:11.5px;opacity:.8;margin-bottom:4px">As prateleiras apoiam em pinos (ou parafusos/rebites) nos furos de 4 cremalheiras por vão, um furo a cada 5 cm: ' + Lf.N + ' furos em cada' + (sp.linhas > 1 ? ' linha de portas' : '') + '.</div>'
      + '<label class="map-panel-field" title="Furos vazados nas cremalheiras (desmarcado: cremalheira lisa)"><span>Furos nas cremalheiras</span><input type="checkbox" class="amo-furos"' + (o.furos335 !== false ? ' checked' : '') + '></label>' + selForma(o)
      + '<label class="map-panel-field" title="Pinos/parafusos/rebites nos furos onde ficam as prateleiras"><span>Pinos / parafusos / rebites</span><input type="checkbox" class="amo-paraf"' + (o.parafusos335 !== false ? ' checked' : '') + '></label>' + selFix(o, 'pino')
      + '<label class="map-panel-field" title="Prateleiras em cada ' + (sp.linhas > 1 ? 'compartimento (linha de portas)' : 'armário') + '"><span>Prateleiras' + (sp.linhas > 1 ? ' por compartimento' : '') + '</span><input type="number" class="amo-qtd" min="0" max="' + (Lf.N - 1) + '" step="1" value="' + Lf.qtd + '" style="width:58px"></label>'
      + (Lf.qtd ? '<div style="font-size:12px;opacity:.85;margin:4px 0 2px">Furo de cada prateleira (contando de baixo):</div><div style="display:flex;flex-wrap:wrap;gap:4px 10px">' + Lf.furos.map((f, i) => '<label style="display:flex;gap:4px;align-items:center;font-size:12px">' + (i + 1) + 'ª ' + num('amo-fest', f, Lf.N, 'Furo da cremalheira em que a ' + (i + 1) + 'ª prateleira apoia', ' data-i="' + i + '"') + '</label>').join('') + '</div>' : '');
    const box = document.createElement('div'); box.className = 'map-panel-section amo335'; box.dataset.m = chave; box.style.cssText = 'margin:6px 0 0'; box.innerHTML = h;
    const alvo = pn.querySelector('#obj-od-modelo'), lab = alvo && alvo.closest('.od-sec, .map-panel-section, label');
    if (lab && lab.parentNode) lab.parentNode.insertBefore(box, lab.nextSibling); else pn.appendChild(box);
    box.addEventListener('pointerdown', (e) => e.stopPropagation()); box.addEventListener('keydown', (e) => e.stopPropagation());
    const salvar = (patch, label, painel) => { copias(o.id).concat([o]).forEach((x) => Object.assign(x, patch)); try { ctx._saveMap && ctx._saveMap(label); } catch (e) { /* ignora */ } refazer(o); if (painel) { box.dataset.m = ''; rodar(); } };
    box.querySelector('.amo-furos').addEventListener('change', (e) => salvar({ furos335: e.target.checked ? null : false }, '🔩 Furos nas cremalheiras'));
    box.querySelector('.amo-paraf').addEventListener('change', (e) => salvar({ parafusos335: e.target.checked ? null : false }, '🔩 Pinos das prateleiras'));
    ligarFormaFix(box, salvar); ligarEstudo(box, o);
    box.querySelector('.amo-qtd').addEventListener('change', (e) => { const q = Math.max(0, Math.min(Lf.N - 1, Math.round(+e.target.value || 0))); salvar({ prateleirasQtd339: q, estantesFuro339: null }, '🔩 ' + q + ' prateleira(s)', true); });
    box.querySelectorAll('.amo-fest').forEach((el) => el.addEventListener('change', () => { const fe = Lf.furos.slice(); fe[+el.dataset.i] = Math.max(1, Math.min(Lf.N, Math.round(+el.value || 1))) - 1; salvar({ estantesFuro339: fe }, '🔩 Furo da ' + (+el.dataset.i + 1) + 'ª prateleira', true); }));
  }
  function rodar() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="object"]').forEach((pn) => {
      if (!pn.isConnected) return; const ctx = contexto(pn); if (!ctx || !ctx._map) return;
      const o = (ctx._map.objects || []).find((x) => x && String(x.id) === pn.dataset.entityId);
      const atual = pn.querySelector('.amo335');
      const fechado = !!(o && o.tipo === 'armario' && E() && E().FECHADOS && E().FECHADOS[o.modelo]);
      if (!o || o.tipo !== 'armario' || (!MODELOS[o.modelo] && !fechado)) { if (atual) atual.remove(); return; }
      if (!pn._amo335Obs) { pn._amo335Obs = new MutationObserver(() => queueMicrotask(rodar)); pn._amo335Obs.observe(pn, { childList: true }); }
      if (fechado) { painelFechado(pn, ctx, o, atual); return; }
      if (atual && atual.dataset.m === o.modelo) return; if (atual) atual.remove();
      const est = prateleirasDe(o), n = est.length, vaos = Array.isArray(o.diagonais335) ? o.diagonais335.slice() : (PADRAO[o.modelo] || []).slice();
      const ref = Array.isArray(o.reforcos335) ? o.reforcos335 : est.map(() => o.modelo === 'real_metal2');
      const L = L339(o); if (!L) return;
      const num = (cls, v, max, tit, extra) => '<input type="number" class="' + cls + '" min="1" max="' + max + '" step="1" value="' + (v + 1) + '" title="' + tit + '" style="width:58px"' + (extra || '') + '>';
      let h = '<div class="map-panel-section-title">🔩 Estrutura do armário metálico</div>' + '<div style="margin:6px 0 2px"><button type="button" class="btn secondary sm amo-estudo" title="História dos armários, métodos de construção, furação e fixadores em 2D e os armários de metal em 3D">🔬 Modo estudo (armários de metal)</button></div>'
        + '<label class="map-panel-field" title="Furos vazados nas cantoneiras, um a cada 5 cm, no meio de cada aba (dá para ver através deles)"><span>Furos nas hastes verticais</span><input type="checkbox" class="amo-furos"' + (o.furos335 ? ' checked' : '') + '></label>'
        + selForma(o)
        + '<label class="map-panel-field" title="Um fixador em cada furo usado: o de cada estante (nas duas abas de cada canto) e o de cada ponta de diagonal — estante e diagonal no mesmo furo dividem o mesmo parafuso/rebite"><span>Parafusos / rebites</span><input type="checkbox" class="amo-paraf"' + (o.parafusos335 ? ' checked' : '') + '></label>'
        + selFix(o, 'sextavado')
        + '<label class="map-panel-field" title="A altura das hastes verticais é a quantidade de furos × 5 cm (o 1º furo a 2,5 cm do chão)"><span>Furos por haste vertical (altura ' + String(Math.round(L.h * 1000) / 10).replace('.', ',') + ' cm)</span>' + num('amo-nfuros', L.N - 1, 200, 'Quantidade de furos em cada haste vertical', ' min="4"') + '</label>'
        + '<div style="font-size:12px;opacity:.85;margin:4px 0 2px">Furo de cada estante (contando de baixo; a de cima pode descer):</div><div style="display:flex;flex-wrap:wrap;gap:4px 10px">'
        + est.map((e, i) => '<label style="display:flex;gap:4px;align-items:center;font-size:12px">' + (i + 1) + 'ª ' + num('amo-fest', L.furos[i], L.N, 'Furo das hastes verticais em que a ' + (i + 1) + 'ª estante é parafusada (topo da estante a ' + String(Math.round(L.prateleiras[i] * 1000) / 10).replace('.', ',') + ' cm)', ' data-i="' + i + '"') + '</label>').join('') + '</div>'
        + '<div style="display:flex;gap:8px;align-items:flex-start;margin:6px 0"><canvas class="amo-cv" width="120" height="200" title="Lado do armário (frente à direita), com os furos: clique num vão para trocar a diagonal" style="background:#111827;border-radius:6px;cursor:pointer;flex:none"></canvas><div style="flex:1;min-width:0">';
      for (let i = n - 2; i >= 0; i--) {
        const tp = vaos[i] || 'nenhuma', d = L.diag[i];
        h += '<div class="map-panel-field" style="flex-direction:column;align-items:stretch;gap:2px;margin-bottom:4px"><span>Entre a ' + (i + 1) + 'ª e a ' + (i + 2) + 'ª estante</span><select class="amo-vao" data-i="' + i + '">' + TIPOS.map(([v, t]) => '<option value="' + v + '"' + (tp === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>';
        if (tp === 'sobe' || tp === 'x') h += '<span style="font-size:11.5px;display:flex;gap:4px;align-items:center;flex-wrap:wrap">╱ furo na frente ' + num('amo-df', d.fb, L.N, 'Furo da haste da FRENTE onde a diagonal começa (embaixo)', ' data-i="' + i + '" data-k="fb"') + ' → no fundo ' + num('amo-df', d.tt, L.N, 'Furo da haste do FUNDO onde a diagonal termina (em cima)', ' data-i="' + i + '" data-k="tt"') + '</span>';
        if (tp === 'desce' || tp === 'x') h += '<span style="font-size:11.5px;display:flex;gap:4px;align-items:center;flex-wrap:wrap">╲ furo na frente ' + num('amo-df', d.ft, L.N, 'Furo da haste da FRENTE onde a diagonal começa (em cima)', ' data-i="' + i + '" data-k="ft"') + ' → no fundo ' + num('amo-df', d.tb, L.N, 'Furo da haste do FUNDO onde a diagonal termina (embaixo)', ' data-i="' + i + '" data-k="tb"') + '</span>';
        h += '</div>';
      }
      h += '<label class="map-panel-field"><span>Também no fundo</span><input type="checkbox" class="amo-fundo"' + (o.diagonaisFundo335 ? ' checked' : '') + '></label></div></div>'
        + '<div style="font-size:12px;opacity:.8;margin:2px 0">Reforços sob a estante (3 tubos retangulares ocos):</div><div style="display:flex;flex-wrap:wrap;gap:6px">'
        + est.map((e, i) => '<label style="display:flex;gap:4px;align-items:center;font-size:12px"><input type="checkbox" class="amo-ref" data-i="' + i + '"' + (ref[i] !== false ? ' checked' : '') + '>' + (i + 1) + 'ª</label>').join('') + '</div>';
      const box = document.createElement('div'); box.className = 'map-panel-section amo335'; box.dataset.m = o.modelo; box.style.cssText = 'margin:6px 0 0'; box.innerHTML = h;
      const alvo = pn.querySelector('#obj-od-modelo'), lab = alvo && alvo.closest('.od-sec, .map-panel-section, label');
      if (lab && lab.parentNode) lab.parentNode.insertBefore(box, lab.nextSibling); else pn.appendChild(box);
      box.addEventListener('pointerdown', (e) => e.stopPropagation()); box.addEventListener('keydown', (e) => e.stopPropagation());
      const cv = box.querySelector('.amo-cv'); let ys = desenho(cv, vaos, n, L);
      const refazerPainel = () => { box.dataset.m = ''; rodar(); };   /* redesenha a seção com os valores novos (furos, diagonais) */
      const salvar = (patch, label, painel) => { copias(o.id).concat([o]).forEach((x) => Object.assign(x, patch)); try { ctx._saveMap && ctx._saveMap(label); } catch (e) { /* ignora */ } refazer(o); if (painel) refazerPainel(); };
      const setVao = (i, v) => { vaos[i] = v; salvar({ diagonais335: vaos.slice(0, n - 1).map((x) => x || 'nenhuma') }, '✖ Hastes diagonais', true); };
      box.querySelectorAll('.amo-vao').forEach((sel) => sel.addEventListener('change', () => setVao(+sel.dataset.i, sel.value)));
      cv.addEventListener('click', (e) => { const r = cv.getBoundingClientRect(), y = (e.clientY - r.top) * cv.height / r.height; for (let i = 0; i < n - 1; i++) { const a = Math.max(ys[i], ys[i + 1]), b = Math.min(ys[i], ys[i + 1]); if (y <= a && y >= b) { const ord = TIPOS.map((t) => t[0]), k = (ord.indexOf(vaos[i] || 'nenhuma') + 1) % ord.length; setVao(i, ord[k]); break; } } });
      box.querySelector('.amo-furos').addEventListener('change', (e) => salvar({ furos335: e.target.checked || null }, '🔩 Furos nas hastes'));
      box.querySelector('.amo-paraf').addEventListener('change', (e) => salvar({ parafusos335: e.target.checked || null }, '🔩 Parafusos'));
      ligarFormaFix(box, salvar);
      box.querySelector('.amo-fundo').addEventListener('change', (e) => salvar({ diagonaisFundo335: e.target.checked || null }, '✖ Diagonais no fundo'));
      box.querySelectorAll('.amo-ref').forEach((c) => c.addEventListener('change', () => { const arr = est.map((_, i) => { const k = box.querySelector('.amo-ref[data-i="' + i + '"]'); return !!(k && k.checked); }); salvar({ reforcos335: arr }, '🔩 Reforços das estantes'); }));
      const lerN = (el, max) => Math.max(1, Math.min(max, Math.round(+el.value || 1))) - 1;
      box.querySelector('.amo-nfuros').addEventListener('change', (e) => {
        const N = Math.max(4, Math.min(200, Math.round(+e.target.value || L.N))), passo = window.EstanteAco339.PASSO_FURO;
        /* estantes e diagonais que ficariam acima da última furação descem junto */
        const fe = L.furos.map((f) => Math.min(N - 1, f)), df = L.diag.map((d) => ({ fb: Math.min(N - 1, d.fb), ft: Math.min(N - 1, d.ft), tb: Math.min(N - 1, d.tb), tt: Math.min(N - 1, d.tt) }));
        salvar({ furosQtd339: N, altura: +(N * passo).toFixed(4), estantesFuro339: fe, diagFuros339: df }, '🔩 Altura das hastes (' + N + ' furos)', true);
      });
      box.querySelectorAll('.amo-fest').forEach((el) => el.addEventListener('change', () => { const fe = L.furos.slice(); fe[+el.dataset.i] = lerN(el, L.N); salvar({ estantesFuro339: fe, diagFuros339: null }, '🔩 Furo da ' + (+el.dataset.i + 1) + 'ª estante', true); }));
      box.querySelectorAll('.amo-df').forEach((el) => el.addEventListener('change', () => { const df = L.diag.map((d) => Object.assign({}, d)); df[+el.dataset.i][el.dataset.k] = lerN(el, L.N); salvar({ diagFuros339: df }, '✖ Furo da ponta da diagonal', true); }));
    });
  }
  setInterval(() => { try { rodar(); } catch (e) { /* ignora */ } }, 600);
  (function reg(n) { if (window.AoPainel332) AoPainel332(rodar); else if (n < 80) setTimeout(() => reg(n + 1), 250); })(0);
  window.ArmarioMetalicoOpcoes335 = { rodar };
})();
