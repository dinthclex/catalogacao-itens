/* =====================================================================================================================
 * js/origem-objetos.js — [259ª rodada, 20/10/2026] ORIGEM DE POSIÇÃO DOS OBJETOS (window.OrigemObj).
 *
 * Pedido: "Deve poder mudar a origem de posição do objeto nas 'configurações 2D', numa seção que trate de todo o mapa.
 *   Vertical (Y): topo, centro e base. Horizontal X: direita, centro e esquerda. Horizontal Z: fundo, centro e frente.
 *   Já deve ter algo implementado no botão lateral esquerdo no 'Ver em 3D'. Na 'configurações 2D', deve ter uma grade ou grades de snap
 *   (todas as possibilidades) intuitivas para definir isto. Cada objeto terá, nas propriedades, uma opção para mudar isto, por meio de um
 *   botão. Ao clicar neste botão, abre-se uma janela para definir a origem daquele objeto específico."
 *
 * O QUE É A ORIGEM AQUI (como a "origem" do Blender): o ponto do objeto que vale como a POSIÇÃO dele. Por dentro o objeto continua guardado
 * pelo centro da pegada (x, y) e pela base (elevacao) — nada muda nos desenhos 2D/3D nem nos mapas salvos —; a origem é um ponto da caixa
 * do objeto (3 × 3 × 3 = 27 possibilidades) que passa a valer para:
 *   • os campos Posição X, Z e Y da janela de propriedades (mostram e editam a posição da ORIGEM);
 *   • o SNAP ao arrastar no 2D (é a origem que encaixa na grade);
 *   • o GIRO (o objeto gira em volta da origem: campo Rotação e alça de giro do 2D) e a mudança de medidas (largura/profundidade/altura
 *     crescem a partir da origem, que fica parada);
 *   • o marcador laranja (como o ponto de origem do Blender) sobre o objeto selecionado no 2D.
 * Padrão do mapa: Configurações 2D › 📍 Origem de posição dos objetos (MapConfig.origemObjetos). Padrão de fábrica = X centro, Y base,
 * Z centro — exatamente o comportamento de antes (posição = centro da pegada, altura = base). Cada objeto pode ter a própria origem
 * (obj.origem = { x, y, z }), definida pelo botão "⌖ Origem" na seção Posição da janela de propriedades.
 * O "⌖ Definir origem" do Modelador (botão + na lateral esquerda do Ver em 3D) continua sendo outra coisa: ele MOVE a malha em volta do pivô
 * (muda a geometria); esta origem não mexe na geometria — escolhe qual ponto da caixa é a posição. O menu do Modelador ganhou o atalho
 * "📍 Origem de posição (como no mapa)…" que abre a mesma janela para o objeto em edição.
 *
 * Eixos locais do objeto (antes do giro): X → direita (+x), Z → frente (+z, para baixo no 2D com giro 0), Y → para cima.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const PADRAO = { x: 'centro', y: 'base', z: 'centro' };
  const OPC = {
    x: [['esquerda', -1, 'Esquerda'], ['centro', 0, 'Centro'], ['direita', 1, 'Direita']],
    y: [['topo', 1, 'Topo'], ['centro', 0.5, 'Centro'], ['base', 0, 'Base']],
    z: [['fundo', -1, 'Fundo'], ['centro', 0, 'Centro'], ['frente', 1, 'Frente']],
  };
  const fator = (eixo, v) => { const o = OPC[eixo].find((q) => q[0] === v); return o ? o[1] : (eixo === 'y' ? 0 : 0); };
  const valido = (eixo, v) => OPC[eixo].some((q) => q[0] === v);
  const norm = (o) => ({ x: o && valido('x', o.x) ? o.x : PADRAO.x, y: o && valido('y', o.y) ? o.y : PADRAO.y, z: o && valido('z', o.z) ? o.z : PADRAO.z });
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t) => { try { window.Utils && Utils.toast && Utils.toast(t, { duration: 2200 }); } catch (e) { /* ignora */ } };

  /** Origem padrão do mapa (Configurações 2D). */
  function padraoMapa() { const c = (window.MapConfig && MapConfig._cache) || {}; return norm(c.origemObjetos || PADRAO); }
  /** Origem efetiva do objeto (a dele, se tiver; senão a do mapa). */
  function de(obj) { return obj && obj.origem ? norm(obj.origem) : padraoMapa(); }
  const ehPadrao = (o) => o.x === 'centro' && o.y === 'base' && o.z === 'centro';
  /** Medidas da caixa do objeto (largura em x, profundidade em z, altura em y). */
  function dims(obj) {
    const w = obj.raio ? obj.raio * 2 : (+obj.largura || 0.5), d = obj.raio ? obj.raio * 2 : (+obj.profundidade || +obj.largura || 0.5);
    const h = +(obj.tipo === 'escada' ? (obj.altura || obj.alturaEscada) : obj.altura) || 0; return { w, d, h };
  }
  /** Deslocamento da origem em relação ao (centro da pegada, base), no espaço LOCAL e girado para o mapa. */
  function deslocamento(obj, origem, dimsAlt, anguloAlt) {
    const o = origem || de(obj), dm = dimsAlt || dims(obj), a = anguloAlt != null ? anguloAlt : (+obj.angulo || 0);
    const lx = fator('x', o.x) * dm.w / 2, lz = fator('z', o.z) * dm.d / 2, ly = fator('y', o.y) * dm.h;
    const c = Math.cos(a), s = Math.sin(a);
    return { lx, lz, ly, dx: c * lx - s * lz, dy: s * lx + c * lz };
  }
  /** Ponto da origem no mapa: { x, y (mapa), alt (altura local acima do chão do andar, = elevacao + ly) }. */
  function ponto(obj, origem) { const d = deslocamento(obj, origem); return { x: (+obj.x || 0) + d.dx, y: (+obj.y || 0) + d.dy, alt: (+obj.elevacao || 0) + d.ly, d }; }
  /** Pivô de giro (null quando a origem é o centro da pegada: o giro de sempre). */
  function pivo(obj) { const o = de(obj); if (o.x === 'centro' && o.z === 'centro') return null; const p = ponto(obj, o); return { x: p.x, y: p.y }; }
  /** Patch da janela de propriedades: giro e medidas mudam com a ORIGEM parada (x/y/elevacao compensados). */
  function ajustarPatch(obj, patch) {
    if (!obj || !patch || typeof patch !== 'object') return patch; const o = de(obj); if (ehPadrao(o)) return patch;
    const muda = ['angulo', 'largura', 'profundidade', 'altura', 'raio', 'alturaEscada'].some((k) => k in patch); if (!muda || 'x' in patch || 'y' in patch) return patch;
    const antes = ponto(obj, o), tmp = Object.assign({}, obj, patch), dn = deslocamento(tmp, o), out = Object.assign({}, patch);
    out.x = +(antes.x - dn.dx).toFixed(6); out.y = +(antes.y - dn.dy).toFixed(6);
    if (dn.ly !== antes.d.ly && !('elevacao' in patch)) out.elevacao = +((+obj.elevacao || 0) + antes.d.ly - dn.ly).toFixed(6);
    return out;
  }

  // ─────────────────────────── seletor (cubo com os 27 pontos + grades de snap) ───────────────────────────
  /* Cubo em perspectiva isométrica: x → direita-baixo, z → esquerda-baixo, y → cima. Pontos: −1/0/1 em x e z, 0/0,5/1 em y. */
  function svgCubo(val) {
    const W = 170, H = 150, cx = 85, cy = 92, ux = [34, 17], uz = [-34, 17], uy = [0, -62];
    const P = (fx, fy, fz) => [cx + fx * ux[0] + fz * uz[0] + (fy - 0.5) * uy[0] * 1, cy + fx * ux[1] + fz * uz[1] + (fy - 0.5) * uy[1]];
    const ar = (a, b) => '<line x1="' + a[0].toFixed(1) + '" y1="' + a[1].toFixed(1) + '" x2="' + b[0].toFixed(1) + '" y2="' + b[1].toFixed(1) + '"/>';
    let h = '<svg class="origemUi-cubo" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Escolha da origem no cubo">';
    h += '<g stroke="currentColor" stroke-opacity=".35" stroke-width="1">';
    [0, 1].forEach((fy) => { h += ar(P(-1, fy, -1), P(1, fy, -1)) + ar(P(1, fy, -1), P(1, fy, 1)) + ar(P(1, fy, 1), P(-1, fy, 1)) + ar(P(-1, fy, 1), P(-1, fy, -1)); });
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([fx, fz]) => { h += ar(P(fx, 0, fz), P(fx, 1, fz)); });
    h += '</g>';
    const pts = []; OPC.y.forEach(([vy, fy]) => OPC.z.forEach(([vz, fz]) => OPC.x.forEach(([vx, fx]) => pts.push({ vx, vy, vz, p: P(fx, fy, fz), prof: fx + fz }))));
    pts.sort((a, b) => a.prof - b.prof);
    pts.forEach((q) => { const on = q.vx === val.x && q.vy === val.y && q.vz === val.z; h += '<circle class="origemUi-pt' + (on ? ' on' : '') + '" data-o="' + q.vx + ',' + q.vy + ',' + q.vz + '" cx="' + q.p[0].toFixed(1) + '" cy="' + q.p[1].toFixed(1) + '" r="' + (on ? 7 : 4.5) + '"><title>X ' + q.vx + ' · Y ' + q.vy + ' · Z ' + q.vz + '</title></circle>'; });
    h += '<text x="150" y="132" font-size="10" fill="currentColor" opacity=".7">X→</text><text x="6" y="132" font-size="10" fill="currentColor" opacity=".7">←Z frente</text><text x="80" y="12" font-size="10" fill="currentColor" opacity=".7">Y↑</text></svg>';
    return h;
  }
  /** Grade de cima (X × Z, 3 × 3) e coluna de altura (Y, 3). */
  function grades(val) {
    let g = '<div class="origemUi-grade" title="Vista de cima do objeto (giro 0): esquerda/centro/direita × fundo/centro/frente">';
    OPC.z.forEach(([vz, , rz]) => OPC.x.forEach(([vx, , rx]) => { const on = vx === val.x && vz === val.z; g += '<button type="button" class="origemUi-c' + (on ? ' on' : '') + '" data-xz="' + vx + ',' + vz + '" title="X ' + rx + ' · Z ' + rz + '"><i></i></button>'; }));
    g += '</div>';
    let y = '<div class="origemUi-alt" title="Altura da origem: topo, centro ou base do objeto">';
    OPC.y.forEach(([vy, , ry]) => { y += '<button type="button" class="origemUi-y' + (vy === val.y ? ' on' : '') + '" data-y="' + vy + '">' + ry + '</button>'; });
    y += '</div>';
    return '<div class="origemUi-grades"><div><div class="origemUi-rot">Vista de cima (X × Z)</div>' + g + '<div class="origemUi-leg"><span>← esq.</span><span>fundo ↑ · frente ↓</span><span>dir. →</span></div></div><div><div class="origemUi-rot">Altura (Y)</div>' + y + '</div></div>';
  }
  function linhas(val) {
    const seg = (eixo, rot) => '<div class="origemUi-seg"><span>' + rot + '</span>' + OPC[eixo].map(([v, , r]) => '<button type="button" data-e="' + eixo + '" data-v="' + v + '" class="' + (val[eixo] === v ? 'on' : '') + '">' + r + '</button>').join('') + '</div>';
    return seg('x', 'Horizontal X') + seg('y', 'Vertical Y') + seg('z', 'Horizontal Z');
  }
  const texto = (v) => 'X ' + OPC.x.find((q) => q[0] === v.x)[2].toLowerCase() + ' · Y ' + OPC.y.find((q) => q[0] === v.y)[2].toLowerCase() + ' · Z ' + OPC.z.find((q) => q[0] === v.z)[2].toLowerCase();
  function htmlSeletor(val) {
    val = norm(val);
    return '<div class="origemUi"><div class="origemUi-top">' + svgCubo(val) + grades(val) + '</div>' + linhas(val) + '<div class="origemUi-res">Origem: <b>' + esc(texto(val)) + '</b>' + (ehPadrao(val) ? ' <small>(padrão de fábrica: centro da pegada, na base)</small>' : '') + '</div></div>';
  }
  /** Liga os cliques do seletor dentro de `box`; onMudar(novoValor) a cada escolha. */
  function wireSeletor(box, val, onMudar) {
    let v = norm(val);
    const redesenhar = () => { const el = box.querySelector('.origemUi'); if (el) el.outerHTML = htmlSeletor(v); };
    box.addEventListener('click', (e) => {
      const t = e.target.closest('[data-o],[data-xz],[data-y],[data-e]'); if (!t || !box.contains(t)) return; e.preventDefault(); e.stopPropagation();
      if (t.dataset.o) { const [x, y, z] = t.dataset.o.split(','); v = { x, y, z }; }
      else if (t.dataset.xz) { const [x, z] = t.dataset.xz.split(','); v = Object.assign({}, v, { x, z }); }
      else if (t.dataset.y) v = Object.assign({}, v, { y: t.dataset.y });
      else if (t.dataset.e) v = Object.assign({}, v, { [t.dataset.e]: t.dataset.v });
      redesenhar(); onMudar && onMudar(v);
    });
    return { valor: () => v, definir: (n) => { v = norm(n); redesenhar(); } };
  }
  const CSS = '.origemUi{display:flex;flex-direction:column;gap:6px;color:var(--text,#e5e7eb);font-size:12px}.origemUi-top{display:flex;gap:10px;align-items:center;flex-wrap:wrap}'
    + '.origemUi-cubo{flex:none}.origemUi-pt{fill:#64748b;stroke:#0f172a;stroke-width:1;cursor:pointer}.origemUi-pt:hover{fill:#fbbf24}.origemUi-pt.on{fill:#f97316;stroke:#fff;stroke-width:2}'
    + '.origemUi-grades{display:flex;gap:10px;align-items:flex-start}.origemUi-rot{font-size:11px;opacity:.75;margin-bottom:3px}'
    + '.origemUi-grade{display:grid;grid-template-columns:repeat(3,26px);grid-template-rows:repeat(3,26px);gap:3px;padding:4px;border:1px dashed rgba(148,163,184,.6);border-radius:4px;background:rgba(148,163,184,.08)}'
    + '.origemUi-c{border:1px solid rgba(148,163,184,.5);background:transparent;border-radius:3px;cursor:pointer;display:flex;align-items:center;justify-content:center;padding:0}.origemUi-c i{width:7px;height:7px;border-radius:50%;background:#64748b}.origemUi-c.on{border-color:#f97316}.origemUi-c.on i{background:#f97316;box-shadow:0 0 0 2px #fff}'
    + '.origemUi-alt{display:flex;flex-direction:column;gap:3px}.origemUi-y{min-width:62px;padding:3px 6px;border:1px solid rgba(148,163,184,.5);border-radius:4px;background:transparent;color:inherit;cursor:pointer}.origemUi-y.on{background:#f97316;border-color:#f97316;color:#111}'
    + '.origemUi-leg{display:flex;justify-content:space-between;gap:4px;font-size:10px;opacity:.65;margin-top:2px;max-width:92px}'
    + '.origemUi-seg{display:flex;align-items:center;gap:3px}.origemUi-seg span{width:92px;opacity:.8}.origemUi-seg button{flex:1;padding:3px 4px;border:1px solid rgba(148,163,184,.5);border-radius:4px;background:transparent;color:inherit;cursor:pointer;font-size:11px}.origemUi-seg button.on{background:#f97316;border-color:#f97316;color:#111}'
    + '.origemUi-res{font-size:11px;opacity:.9}.origemUi-jan{position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:10050;min-width:330px;max-width:94vw;background:var(--panel-bg,#1f2430);color:var(--text,#e5e7eb);border:1px solid var(--border,#3a4250);border-radius:10px;box-shadow:0 12px 40px rgba(0,0,0,.45);padding:10px 12px;font:13px system-ui,sans-serif}'
    + '.origemUi-jan h4{margin:0 0 6px;display:flex;align-items:center;gap:6px;cursor:move}.origemUi-jan h4 button{margin-left:auto}.origemUi-acoes{display:flex;gap:6px;justify-content:flex-end;margin-top:8px}.origemUi-btn{display:flex;align-items:center;gap:6px;width:100%;justify-content:space-between}';
  function css() { if (document.getElementById('origemUi-css')) return; const s = document.createElement('style'); s.id = 'origemUi-css'; s.textContent = CSS; document.head.appendChild(s); }

  // ─────────────────────────── Configurações 2D (todo o mapa) ───────────────────────────
  function htmlConfig(cfg) {
    css(); const v = norm((cfg && cfg.origemObjetos) || PADRAO);
    return '<div class="mapconfig-section" id="mc-origem-objetos-sec"><h4>📍 Origem de posição dos objetos (todo o mapa)</h4>'
      + '<div class="d" style="font-size:12px;opacity:.85;margin-bottom:6px">O ponto de cada objeto que vale como a POSIÇÃO dele (como a origem do Blender): é ele que aparece em Posição X/Z/Y nas propriedades, que encaixa na grade ao arrastar (snap) e em volta do qual o objeto gira; mudar largura/profundidade/altura mantém esse ponto parado. Clique num dos 27 pontos do cubo ou use a grade de cima e a coluna de altura. Cada objeto pode ter a sua própria origem pelo botão <b>⌖ Origem</b> na seção Posição das propriedades. Padrão de fábrica: X centro · Y base · Z centro (o comportamento de antes).</div>'
      + '<div id="mc-origem-objetos">' + htmlSeletor(v) + '</div>'
      + '<label class="radio-opt" style="margin-top:6px"><input type="checkbox" id="mc-origem-marcador" ' + ((cfg && cfg.origemMarcador2D) === false ? '' : 'checked') + '><span><span class="t">Mostrar o ponto de origem do objeto selecionado no 2D (padrão: ativado)</span><br><span class="d">Um ponto laranja com borda branca, como o ponto de origem do Blender.</span></span></label>'
      + '<div style="display:flex;gap:6px;margin-top:4px"><button type="button" class="btn btn-sm" id="mc-origem-reset">Voltar ao padrão (centro · base · centro)</button><button type="button" class="btn btn-sm" id="mc-origem-limpar" title="Apaga a origem própria de todos os objetos do mapa aberto: todos passam a usar a origem acima">Todos os objetos usam esta</button></div></div>';
  }
  function wireConfig(modal, set) {
    const box = modal && modal.querySelector('#mc-origem-objetos'); if (!box) return;
    const sel = wireSeletor(box, padraoMapa(), (v) => { set({ origemObjetos: v }); redesenhar2D(); });
    const mk = modal.querySelector('#mc-origem-marcador'); if (mk) mk.addEventListener('change', () => { set({ origemMarcador2D: mk.checked }); redesenhar2D(); });
    const rs = modal.querySelector('#mc-origem-reset'); if (rs) rs.addEventListener('click', () => { sel.definir(PADRAO); set({ origemObjetos: Object.assign({}, PADRAO) }); redesenhar2D(); });
    const lp = modal.querySelector('#mc-origem-limpar'); if (lp) lp.addEventListener('click', () => {
      const M = window.MapView, m = M && M._map; if (!m) return; let n = 0;
      (m.objects || []).forEach((o) => { if (o.origem) { if (window.InfraTipos && InfraTipos.paraTodos) InfraTipos.paraTodos(o.id, (x) => { delete x.origem; }); else delete o.origem; n++; } });
      try { M._saveMap && M._saveMap('origem dos objetos'); } catch (e) { /* ignora */ } redesenhar2D(); toast(n ? '📍 ' + n + ' objeto(s) voltaram a usar a origem do mapa.' : 'Nenhum objeto tinha origem própria.');
    });
  }
  function redesenhar2D() { try { if (window.MapView) MapView._redrawDirty = true; } catch (e) { /* ignora */ } }

  // ─────────────────────────── janela do objeto ───────────────────────────
  let _jan = null;
  /** Abre a janela "Origem de posição" de um objeto. aoAplicar(obj) — para o painel se atualizar. */
  /* [354ª] Pedido: "mesmo ao desmarcar a opção 'Usar a origem do mapa', definir outra origem clicando nos botões da janela e clicar em 'Aplicar', não
     está guardando esta decisão [...] Verifique se não está mantendo a nova origem, por causa de o gizmo do piso estar ativo." — a janela gravava
     no objeto que o painel tinha na mão; com o gizmo do piso ativo, o piso é refeito (cópia nova) e a cópia antiga, sem a origem, voltava a valer.
     Agora: a janela trabalha sempre com o objeto VIVO do mapa (pelo id), confere 0,6 s depois se a origem continua lá (e regrava se algo a
     apagou) e, como pedido, "Aplicar" não fecha a janela: esmaece e fica desativado até haver outra mudança. */
  function vivoDe(obj) {
    const id = obj && obj.id; if (id == null) return obj;
    const ms = [window.MapView && MapView._map, window.View3D && View3D._map].filter(Boolean);
    for (const m of ms) { const o = (m.objects || []).find((x) => x && x.id === id); if (o) return o; }
    return obj;
  }
  function abrirJanela(obj0, aoAplicar) {
    const obj = vivoDe(obj0);
    if (!obj) return; css(); if (_jan) { _jan.remove(); _jan = null; }
    const proprio = !!obj.origem, j = _jan = document.createElement('div'); j.className = 'origemUi-jan'; j.setAttribute('role', 'dialog');
    j.innerHTML = '<h4>⌖ Origem de posição — ' + esc(obj.nome || obj.tipo || 'objeto') + '<span style="flex:1"></span><button type="button" class="btn btn-sm" data-doc287 title="Documentação: o que é a origem de posição, como escolher e o que muda">📘 Documentação</button><button type="button" class="btn btn-sm" data-x title="Fechar">✕</button></h4>'
      + '<label style="display:flex;gap:6px;align-items:center;font-size:12px;margin-bottom:6px"><input type="checkbox" id="origemUi-mapa"' + (proprio ? '' : ' checked') + '> Usar a origem do mapa (Configurações 2D › 📍 Origem): <b>' + esc(texto(padraoMapa())) + '</b></label>'
      + '<div id="origemUi-sel" style="' + (proprio ? '' : 'opacity:.45;pointer-events:none') + '">' + htmlSeletor(de(obj)) + '</div>'
      + '<div style="font-size:11px;opacity:.75;margin-top:4px">O objeto não sai do lugar: só muda o ponto que vale como a posição dele (campos X/Z/Y, snap, giro).</div>'
      + '<div class="origemUi-acoes"><button type="button" class="btn btn-sm" data-x>Cancelar</button><button type="button" class="btn btn-primary btn-sm" data-ok>Aplicar</button></div>';
    document.body.appendChild(j);
    const btOk = j.querySelector('[data-ok]'), ativarOk = (sim) => { btOk.disabled = !sim; btOk.style.opacity = sim ? '' : '.45'; btOk.title = sim ? 'Aplicar a origem escolhida' : 'Aplicado — mude algo para aplicar de novo'; };
    const box = j.querySelector('#origemUi-sel'), chk = j.querySelector('#origemUi-mapa'), sel = wireSeletor(box, de(obj), () => ativarOk(true));
    chk.addEventListener('change', () => { box.style.opacity = chk.checked ? '.45' : ''; box.style.pointerEvents = chk.checked ? 'none' : ''; ativarOk(true); });
    box.addEventListener('click', () => setTimeout(() => ativarOk(true), 0));
    ['pointerdown', 'mousedown', 'wheel', 'keydown'].forEach((ev) => j.addEventListener(ev, (e) => e.stopPropagation()));
    const cab = j.querySelector('h4'); let arr = null;
    cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = j.getBoundingClientRect(); arr = { dx: e.clientX - r.left, dy: e.clientY - r.top }; j.style.transform = 'none'; j.style.left = r.left + 'px'; j.style.top = r.top + 'px'; cab.setPointerCapture(e.pointerId); });
    cab.addEventListener('pointermove', (e) => { if (!arr) return; j.style.left = Math.max(0, e.clientX - arr.dx) + 'px'; j.style.top = Math.max(0, e.clientY - arr.dy) + 'px'; });
    cab.addEventListener('pointerup', () => { arr = null; });
    j.addEventListener('keydown', (e) => { if (e.key === 'Escape') { j.remove(); _jan = null; } });
    j.addEventListener('click', (e) => {
      if (e.target.closest('[data-doc287]')) { abrirDoc(); return; }   /* [287ª] */
      if (e.target.closest('[data-x]')) { j.remove(); _jan = null; return; }
      if (!e.target.closest('[data-ok]') || btOk.disabled) return;
      const v = chk.checked ? null : sel.valor();
      const aplicar = (x) => { if (v) x.origem = Object.assign({}, v); else delete x.origem; };
      const gravar = () => {
        const vivo = vivoDe(obj);
        if (window.InfraTipos && InfraTipos.paraTodos) InfraTipos.paraTodos(obj.id, aplicar); aplicar(obj); if (vivo !== obj) aplicar(vivo);
        try { if (window.PisoCustomEdit && PisoCustomEdit.e2 && PisoCustomEdit.e2.sessao && PisoCustomEdit.e2.sessao.obj && PisoCustomEdit.e2.sessao.obj.id === obj.id) aplicar(PisoCustomEdit.e2.sessao.obj); } catch (er) { /* ignora */ }
        try { if (window.InfraTipos && InfraTipos.salvar) InfraTipos.salvar(); else if (window.MapView && MapView._saveMap) MapView._saveMap('origem do objeto'); } catch (er) { /* ignora */ }
      };
      gravar(); redesenhar2D(); ativarOk(false);
      /* confere depois: algo (gizmo, refação do painel) pode ter regravado a cópia antiga */
      setTimeout(() => { const vv = vivoDe(obj), tem = !!vv.origem; if ((v && (!tem || JSON.stringify(vv.origem) !== JSON.stringify(v))) || (!v && tem)) { gravar(); redesenhar2D(); } }, 600);
      toast('⌖ Origem de «' + (obj.nome || obj.tipo) + '»: ' + texto(de(vivoDe(obj))) + (v ? '' : ' (a do mapa)'));
      if (aoAplicar) try { aoAplicar(vivoDe(obj)); } catch (er) { /* ignora */ }
    });
    return j;
  }
  /** [287ª] "Na janela que aparece [ao clicar no botão 'origem da posição'], deve ter um botão para acessar a documentação dele." */
  function abrirDoc() {
    const old = document.getElementById('origem287-doc'); if (old) old.remove();
    const pts = [], P = (x, y, z) => { const ix = { esquerda: 0, centro: 1, direita: 2 }, iy = { base: 0, centro: 1, topo: 2 }, iz = { fundo: 0, centro: 1, frente: 2 }; return [ix[x], iy[y], iz[z]]; };
    /* cubo em perspectiva cavaleira com os 27 pontos (laranja = o padrão de fábrica: centro, base, centro) */
    const proj = (i, j, k) => [60 + i * 70 + k * 30, 210 - j * 70 - k * 22];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let k = 0; k < 3; k++) { const [x, y] = proj(i, j, k), pad = i === 1 && j === 0 && k === 1; pts.push('<circle cx="' + x + '" cy="' + y + '" r="' + (pad ? 6 : 3.2) + '" fill="' + (pad ? '#f97316' : '#94a3b8') + '"/>'); }
    const L = (a, b) => { const [x1, y1] = proj(...a), [x2, y2] = proj(...b); return '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="#64748b" stroke-width="1.2"/>'; };
    const arestas = [[[0, 0, 0], [2, 0, 0]], [[0, 2, 0], [2, 2, 0]], [[0, 0, 2], [2, 0, 2]], [[0, 2, 2], [2, 2, 2]], [[0, 0, 0], [0, 2, 0]], [[2, 0, 0], [2, 2, 0]], [[0, 0, 2], [0, 2, 2]], [[2, 0, 2], [2, 2, 2]], [[0, 0, 0], [0, 0, 2]], [[2, 0, 0], [2, 0, 2]], [[0, 2, 0], [0, 2, 2]], [[2, 2, 0], [2, 2, 2]]].map(([a, b]) => L(a, b)).join('');
    void P;
    const d = document.createElement('div'); d.id = 'origem287-doc'; d.className = 'modal-backdrop'; d.style.zIndex = '2147483100';
    d.innerHTML = '<div class="modal-sheet" style="max-width:760px;width:94vw;max-height:90vh;overflow:auto;padding:16px">'
      + '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px"><b style="font-size:16px;flex:1">📘 Origem de posição — documentação</b><button type="button" class="btn sm secondary" data-fechar>✕ Fechar</button></div>'
      + '<p>A <b>origem de posição</b> é o ponto do objeto que vale como a <b>posição</b> dele — como a origem de um objeto no Blender. O objeto <b>não sai do lugar</b> ao trocar a origem: muda só qual ponto da caixa dele é usado.</p>'
      + '<div style="display:flex;gap:14px;flex-wrap:wrap;align-items:center"><svg viewBox="0 0 290 240" width="290" height="240" style="background:rgba(127,127,127,.08);border-radius:10px">' + arestas + pts.join('') + '<text x="8" y="232" font-size="11" fill="currentColor" opacity=".7">X → direita · Y ↑ cima · Z ↗ frente</text></svg>'
      + '<div style="flex:1;min-width:240px;font-size:13.5px;line-height:1.5"><b>27 pontos possíveis</b> (3 × 3 × 3):<br>• <b>X</b> (largura): esquerda, centro, direita<br>• <b>Y</b> (altura): base, centro, topo<br>• <b>Z</b> (profundidade): fundo, centro, frente<br><span style="color:#f97316">●</span> padrão de fábrica: X centro, Y base, Z centro (o comportamento de sempre: posição = centro da pegada, altura = base).</div></div>'
      + '<h4 style="margin:14px 0 4px">O que a origem muda</h4><ul style="margin:0 0 8px 18px;font-size:13.5px;line-height:1.5">'
      + '<li><b>Campos Posição X, Z e Y</b> da janela de propriedades: mostram e editam a posição da origem.</li>'
      + '<li><b>Snap ao arrastar no 2D</b>: é a origem que encaixa na grade (ex.: origem na esquerda-fundo → o canto do móvel encaixa no ponto da grade).</li>'
      + '<li><b>Giro</b>: o objeto gira em volta da origem (campo Rotação e alça de giro do 2D).</li>'
      + '<li><b>Medidas</b>: largura, profundidade e altura crescem a partir da origem, que fica parada (origem no topo → o objeto cresce para baixo).</li>'
      + '<li><b>Marcador laranja</b> sobre o objeto selecionado no 2D (pode ser desligado nas Configurações 2D).</li></ul>'
      + '<h4 style="margin:12px 0 4px">Mapa × objeto</h4><p style="font-size:13.5px">A origem padrão de <b>todos</b> os objetos fica em <b>Configurações 2D › 📍 Origem de posição dos objetos</b>. Nesta janela você escolhe uma origem <b>só para este objeto</b>; marcando "Usar a origem do mapa" ele volta a seguir a do mapa.</p>'
      + '<h4 style="margin:12px 0 4px">Exemplos</h4><ul style="margin:0 0 8px 18px;font-size:13.5px;line-height:1.5"><li>Armário encostado na parede: origem <b>fundo</b> (Z) — digitar a posição Z da parede encosta o fundo dele nela.</li><li>Luminária pendurada: origem <b>topo</b> (Y) — a altura digitada é a do teto.</li><li>Bancada em L medida de um canto: origem <b>esquerda-fundo</b> — as medidas crescem a partir do canto.</li></ul>'
      + '<p style="font-size:12.5px;opacity:.75">Não confundir com o "⌖ Definir origem" do Modelador (Ver em 3D): aquele move a malha em volta do pivô (muda a geometria); esta origem não mexe na geometria.</p></div>';
    document.body.appendChild(d);
    d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('[data-fechar]')) d.remove(); });
    d.addEventListener('keydown', (e) => { if (e.key === 'Escape') d.remove(); });
    return d;
  }
  /** Botão da seção Posição das propriedades. */
  function htmlBotao(obj) { css(); const o = de(obj); return '<label class="map-panel-field" title="Ponto do objeto que vale como a posição dele: campos X/Z/Y abaixo, snap ao arrastar e centro de giro. Clique para escolher (27 pontos da caixa) — só deste objeto, ou a origem do mapa."><span>Origem de posição' + (obj.origem ? '' : ' <small style="opacity:.7">(do mapa)</small>') + '</span><button type="button" class="btn btn-sm origemUi-btn" id="obj-origem-btn"><span>⌖ ' + esc(texto(o)) + '</span><span>▸</span></button></label>'; }

  // ─────────────────────────── 2D: ponto de origem no objeto selecionado ───────────────────────────
  function desenhar2D(R) {
    const c = (window.MapView && MapView._map) && ((window.MapConfig && MapConfig._cache) || {}); if (!c || c.origemMarcador2D === false) return;
    const M = window.MapView; if (!M || !R || !R.ctx || !R.worldToScreen) return; const m = M._map; if (!m) return;
    const ids = new Set(); if (M._toolSelection) M._toolSelection.forEach((k) => { if (k.indexOf('object:') === 0) ids.add(k.slice(7)); }); if (M.selectedObjectId) ids.add(M.selectedObjectId);
    if (!ids.size || ids.size > 60) return; const ctx = R.ctx;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    (m.objects || []).forEach((o) => {
      if (!ids.has(o.id) || o.x == null) return; const p = ponto(o), s = R.worldToScreen(p.x, p.y);
      ctx.beginPath(); ctx.arc(s.x, s.y, 4.5, 0, Math.PI * 2); ctx.fillStyle = '#f97316'; ctx.fill(); ctx.lineWidth = 1.6; ctx.strokeStyle = '#ffffff'; ctx.stroke();
    });
    ctx.restore();
  }

  function instalar() {
    const R2 = window.Map2DRenderer; if (!R2 || !R2.prototype || !R2.prototype._renderFrame) return false;
    if (!R2.prototype._origemPatch) { R2.prototype._origemPatch = true; const r0 = R2.prototype._renderFrame; R2.prototype._renderFrame = function () { const r = r0.apply(this, arguments); try { desenhar2D(this); } catch (e) { /* ignora */ } return r; }; }
    return true;
  }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 300); setTimeout(() => clearInterval(t), 20000); }
  document.addEventListener('DOMContentLoaded', instalar);
  /* atalho no Modelador (botão + da lateral esquerda do Ver em 3D): abre a mesma janela para o objeto em edição */
  /** [325ª] Portas e janelas presas à parede: deslocamento da origem ao longo da parede (X: esquerda/centro/direita da peça) — é o que o
     campo "Posição na parede" mostra e edita quando a peça tem origem própria. */
  function deslocPJ(el) { if (!el || !el.origem) return { along: 0 }; const o = norm(el.origem); return { along: fator('x', o.x) * (+el.largura || 0.8) / 2 }; }
  window.OrigemObj = { deslocPJ, abrirDoc, PADRAO, OPC, norm, padraoMapa, de, ehPadrao, dims, deslocamento, ponto, pivo, ajustarPatch, htmlSeletor, wireSeletor, htmlConfig, wireConfig, abrirJanela, htmlBotao, texto, css, desenhar2D };
})();
