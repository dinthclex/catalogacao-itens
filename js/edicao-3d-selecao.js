/* =====================================================================================================================
 * js/edicao-3d-selecao.js — [329ª rodada] SELECIONAR NO "VER EM 3D" COM A MIRA + COPIAR / COLAR / RECORTAR / EXCLUIR, e o botão
 * "📋 Copiar" no topo de TODA janela de propriedades (2D e 3D). window.Edicao3DSelecao329.
 *
 * Pedidos (verbatim):
 *   • "Sobre a janela de propriedades dos objetos (todos eles), deve ter um botão bem no topo para copiar o elemento. É como usar CTRL+C ou o
 *     botão de copiar do cabeçalho da grade do mapa 2D, mas diretamente na janela de propriedades do objeto. Assim é possível copiá-lo tanto
 *     no 2D quanto no 3D, por meio deste botão na janela de propriedades daquele objeto selecionado."
 *   • "No 'Ver em 3D', no 'Modo Edição', deve ter algum submodo para que seja possível usar os apontamentos com o raycaster para poder
 *     selecionar os objetos. CTRL+C e CTRL+V e CTRL+X (DEL também) devem funcionar. Botões copiar, colar, recortar botões desse tipo devem
 *     estar disponíveis em uma barra flutuandte logo abaixo à direita do cabeçalho do 'Ver em 3D'."
 *
 * Como funciona:
 *   • A ÁREA DE TRANSFERÊNCIA é a mesma do mapa 2D (MapView._clipboard, no mesmo formato): copiar no 3D e colar no 2D (ou o contrário) funciona.
 *   • Barra flutuante (só no Modo Edição), logo abaixo do cabeçalho do 3D, encostada à direita dele: 🎯 Selecionar (o submodo), 📋 Copiar,
 *     📥 Colar, ✂️ Recortar, 🗑️ Excluir, ✖ Limpar e o contador. Com 🎯 ligado, o clique do Modo Edição deixa de abrir o menu do objeto: o
 *     que a MIRA (raycaster no centro da tela) acerta entra na seleção — clicar de novo nele tira; Shift/Ctrl + clique soma (sem eles, troca).
 *     Selecionados ganham uma caixa ciano.
 *   • Ctrl+C / Ctrl+V / Ctrl+X / Delete no 3D (fora de campos de texto) agem na seleção do 3D.
 *   • Colar no 3D põe o que foi copiado ONDE A MIRA APONTA (chão ou superfície), mantendo as distâncias entre as peças; sem nada na mira,
 *     1,5 m à frente. Ids novos, grupos novos; portas/janelas vão junto com a parede delas (sozinhas, ficam de fora — elas moram numa parede).
 *     Tudo com desfazer (Ctrl+Z / histórico).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'ok', duration: 2200 }); } catch (e) { /* ignora */ } };
  const ARR = { wall: 'walls', object: 'objects', text: 'textos', porta: 'portas', janela: 'janelas', medida2d: 'medidas2d', traco2d: 'tracos2d' };
  const KIND_DO_PAINEL = { wall: 'wall', object: 'object', txt: 'text', porta: 'porta', janela: 'janela', medida2d: 'medida2d' };
  const KIND_DO_PICK = { object: 'object', wall: 'wall', porta: 'porta', janela: 'janela' };
  const clone = (o) => (typeof structuredClone === 'function' ? structuredClone(o) : JSON.parse(JSON.stringify(o)));
  const uid = (p) => (window.Utils && Utils.uid ? Utils.uid(p) : p + '_' + Math.random().toString(36).slice(2, 9));
  const V = () => window.View3D, MV = () => window.MapView;
  const em3D = () => { const v = V(); return !!(v && v._engine && v._container && v._container.isConnected && v._map); };

  // ─────────────────────────── área de transferência (formato do MapView) ───────────────────────────
  function copiar(map, refs, modo) {
    const M = MV(); if (!M || !map) return 0;
    const ents = []; refs.forEach(({ kind, id }) => { const a = map[ARR[kind]] || []; const r = a.find((x) => String(x.id) === String(id)); if (r) ents.push({ kind, id: r.id, fromCut: modo === 'cut', ordem: kind === 'object' ? (map.objects || []).indexOf(r) : null, data: clone(r) }); });
    if (!ents.length) return 0;
    /* [361ª] as portas/janelas presas às paredes copiadas vão junto como anexo361 (o "colar com portas e janelas" — Ctrl+Shift+V — as usa) */
    { const pw = new Set(ents.filter((e) => e.kind === 'wall').map((e) => String(e.id))), ja = new Set(ents.map((e) => e.kind + ':' + e.id));
      if (pw.size) [['portas', 'porta'], ['janelas', 'janela']].forEach(([k, kind]) => (map[k] || []).forEach((d) => { if (d && d.parentWallId != null && pw.has(String(d.parentWallId)) && !ja.has(kind + ':' + d.id)) ents.push({ kind, id: d.id, fromCut: modo === 'cut', anexo361: true, ordem: null, data: clone(d) }); })); }
    M._clipboard = ents; M._clipboardVista = null; M._clipboardCamadaAtiva = undefined;
    try { if (window.ClipboardAbas288 && ClipboardAbas288.publicar) ClipboardAbas288.publicar(M); else M._clipboardT288 = Date.now(); } catch (e) { /* ignora */ }   /* [359ª] o recortado/copiado no 3D é o mais novo para o Ctrl+V do 2D */
    try { if (M._updateTopbarMapaState) M._updateTopbarMapaState(); } catch (e) { /* ignora */ }
    return ents.length;
  }

  // ─────────────────────────── seleção do 3D ───────────────────────────
  const SEL = { ativo: false, itens: new Map() };   /* chave 'kind:id' → { kind, id } */
  const chave = (k, id) => k + ':' + id;
  function limpar() { SEL.itens.clear(); desenharCaixas(); barra(); }
  function alternar(kind, id, somar) {
    const k = chave(kind, id);
    if (!somar) { const so = SEL.itens.has(k) && SEL.itens.size === 1; SEL.itens.clear(); if (!so) SEL.itens.set(k, { kind, id }); }
    else if (SEL.itens.has(k)) SEL.itens.delete(k); else SEL.itens.set(k, { kind, id });
    desenharCaixas(); barra();
  }
  /* caixas ciano em volta do que está selecionado (refeitas a cada 0,5 s: a cena é reconstruída depois de cada mudança no mapa) */
  let grupoCaixas = null;
  function desenharCaixas() {
    const v = V(), eng = v && v._engine; if (!eng || !eng.scene) return; const T = eng.THREE;
    if (grupoCaixas && grupoCaixas.parent !== eng.scene) { try { grupoCaixas.parent && grupoCaixas.parent.remove(grupoCaixas); } catch (e) { /* ignora */ } grupoCaixas = null; }
    if (!grupoCaixas) { grupoCaixas = new T.Group(); grupoCaixas.name = 'selecao3D329'; grupoCaixas.userData.semPick = true; eng.scene.add(grupoCaixas); }
    while (grupoCaixas.children.length) { const c = grupoCaixas.children.pop(); try { c.geometry && c.geometry.dispose(); c.material && c.material.dispose(); } catch (e) { /* ignora */ } }
    if (!SEL.itens.size) return;
    const ids = new Set([...SEL.itens.values()].map((s) => String(s.id))), caixas = new Map();
    (eng._pickMeshes || []).forEach((m) => { const pk = m.userData && m.userData.pick, r = pk && pk.ref; if (!r || !ids.has(String(r.id)) || !m.parent) return; let b = caixas.get(String(r.id)); if (!b) caixas.set(String(r.id), (b = new T.Box3())); try { m.updateWorldMatrix(true, false); b.expandByObject(m); } catch (e) { /* ignora */ } });
    caixas.forEach((b) => { if (b.isEmpty()) return; b.expandByScalar(0.02); const h = new T.Box3Helper(b, 0x22d3ee); h.material.depthTest = false; h.material.transparent = true; h.renderOrder = 999; h.raycast = () => {}; grupoCaixas.add(h); });
    try { eng.requestRender && eng.requestRender(); } catch (e) { /* ignora */ }
  }
  setInterval(() => { if (SEL.itens.size && em3D()) desenharCaixas(); }, 600);

  function refsSelecionadas() {
    const v = V(), map = v && v._map; if (!map) return [];
    const out = []; SEL.itens.forEach((s) => { const a = map[ARR[s.kind]] || []; if (a.some((x) => String(x.id) === String(s.id))) out.push(s); });
    return out;
  }
  function historico(rotulo, antes, depois) {
    const v = V(); const aplicar = async (snap) => { const m = v._map; if (!m) return; Object.keys(snap).forEach((k) => { m[k] = clone(snap[k]); }); try { await v._afterMapMutated(); } catch (e) { /* ignora */ } };
    try { if (window.History && History.push) History.push({ label: rotulo, undo: () => aplicar(antes), redo: () => aplicar(depois) }); } catch (e) { /* ignora */ }
  }
  const foto = (map) => { const s = {}; Object.values(ARR).forEach((k) => { if (Array.isArray(map[k])) s[k] = clone(map[k]); }); return s; };

  function remover(refs, rotulo) {
    try { if (window.PainelHistorico && PainelHistorico.concluirPendentes) PainelHistorico.concluirPendentes(); } catch (e) { /* ignora */ }   /* [361ª] ordem do histórico */
    const v = V(), map = v._map, antes = foto(map), ids = new Set(refs.map((r) => String(r.id)));
    const paredes = new Set(refs.filter((r) => r.kind === 'wall').map((r) => String(r.id)));
    refs.forEach(({ kind, id }) => { const a = map[ARR[kind]]; if (!a) return; const i = a.findIndex((x) => String(x.id) === String(id)); if (i >= 0) a.splice(i, 1); });
    ['portas', 'janelas'].forEach((k) => { if (map[k]) map[k] = map[k].filter((d) => !(d.parentWallId && paredes.has(String(d.parentWallId)))); });   /* a porta/janela some com a parede dela */
    historico(rotulo, antes, foto(map)); limpar(); v._afterMapMutated(); return ids.size;
  }
  function copiar3D() { const refs = refsSelecionadas(); if (!refs.length) { toast('📋 Nada selecionado no 3D (ligue 🎯 Selecionar e clique no que a mira aponta).', 'warn'); return; } const n = copiar(V()._map, refs, 'copy'); toast('📋 ' + n + ' elemento' + (n === 1 ? '' : 's') + ' copiado' + (n === 1 ? '' : 's') + '.'); barra(); }
  function recortar3D() { const refs = refsSelecionadas(); if (!refs.length) { toast('✂️ Nada selecionado no 3D.', 'warn'); return; } copiar(V()._map, refs, 'cut'); const n = remover(refs, 'Recortar (3D)'); toast('✂️ ' + n + ' elemento' + (n === 1 ? '' : 's') + ' recortado' + (n === 1 ? '' : 's') + '.'); }
  function excluir3D() { const refs = refsSelecionadas(); if (!refs.length) return; const n = remover(refs, 'Excluir (3D)'); toast('🗑️ ' + n + ' elemento' + (n === 1 ? '' : 's') + ' excluído' + (n === 1 ? '' : 's') + '.'); }

  /** ponto onde a mira aponta (x, z do mapa e o andar), ou 1,5 m à frente */
  function pontoDaMira() {
    const v = V(), eng = v._engine, cam = v._camera, ray = eng.centerRay(cam), aP = (v._map && v._map.alturaPiso) || 2.8;
    let t = null;
    try { const h = eng.pickEdicao ? eng.pickEdicao(ray.origin, ray.dir) : eng.pickFromRay(ray.origin, ray.dir); if (h) { t = h.t != null ? h.t : (eng._rayPickableT ? eng._rayPickableT(h, ray.origin, ray.dir) : null); } } catch (e) { /* ignora */ }
    const andar = Math.max(0, Math.floor(((+cam.y || 1.6) - 0.2) / aP)), yChao = andar * aP;
    if ((t == null || t > 40) && ray.dir.y < -0.02) { const tc = (yChao - ray.origin.y) / ray.dir.y; if (tc > 0 && tc < 40) t = tc; }
    if (t == null || t > 40) { const d = Math.hypot(ray.dir.x, ray.dir.z) || 1; return { x: cam.x + ray.dir.x / d * 1.5, y: cam.z + ray.dir.z / d * 1.5, andar }; }
    return { x: ray.origin.x + ray.dir.x * t, y: ray.origin.z + ray.dir.z * t, andar };
  }
  /** [362ª] algum ponto do que foi copiado cai dentro do quadro da câmera do 3D (na frente dela)? */
  function algoVisivel362(ents, map) {
    try {
      const T = window.THREE, eng = V()._engine, cam = eng && (eng.camera3 || eng.camera); if (!T || !cam) return false;
      cam.updateMatrixWorld && cam.updateMatrixWorld(); const aP = (map && map.alturaPiso) || 2.8, v = new T.Vector3();
      const ve = (x, y, h) => { if (!Number.isFinite(+x) || !Number.isFinite(+y)) return false; v.set(+x, h, +y).project(cam); return v.z > -1 && v.z < 1 && Math.abs(v.x) <= 1 && Math.abs(v.y) <= 1; };
      return ents.some((e) => { const d = e.data || {}, y0 = (+d.piso || 0) * aP + (+d.elevacao || 0), alt = +d.altura || +d.h || 1;
        const hs = [y0 + 0.05, y0 + Math.min(alt, 3) / 2, y0 + Math.min(alt, 3)];
        if (e.kind === 'wall') { const pts = []; for (let i = 0; i <= 4; i++) pts.push([+d.x1 + (d.x2 - d.x1) * i / 4, +d.y1 + (d.y2 - d.y1) * i / 4]); return pts.some(([x, y]) => hs.some((h) => ve(x, y, h))); }
        if (e.kind === 'porta' || e.kind === 'janela') return false;
        const L = (+d.largura || 0.5) / 2, Pf = (+d.profundidade || 0.5) / 2;
        return [[0, 0], [L, Pf], [-L, Pf], [L, -Pf], [-L, -Pf]].some(([ox, oy]) => hs.some((h) => ve(+d.x + ox, +d.y + oy, h))); });
    } catch (er) { return false; }
  }
  function colar3D(opts361) {
    const v = V(), M = MV(), map = v && v._map, cb = M && M._clipboard; if (!map || !cb || !cb.length) { toast('📥 A área de transferência está vazia — copie algo antes (aqui ou no mapa 2D).', 'warn'); return; }
    /* [361ª] anexos (portas/janelas presas às paredes copiadas) só no "colar com portas e janelas" ou no colar de um recorte */
    const comAb361 = !!(opts361 && opts361.comAberturas) || cb.some((e) => e.anexo361 && e.fromCut);
    const ents = cb.filter((e) => e.data && ARR[e.kind] && e.kind !== 'medida2d' && e.kind !== 'traco2d' && (!e.anexo361 || comAb361));
    const paredesCopiadas = new Set(ents.filter((e) => e.kind === 'wall').map((e) => String(e.data.id)));
    const usar = ents.filter((e) => !((e.kind === 'porta' || e.kind === 'janela') && !paredesCopiadas.has(String(e.data.parentWallId))));
    const fora = ents.length - usar.length;
    if (!usar.length) { toast('📥 Portas e janelas só são coladas junto com a parede delas.', 'warn'); return; }
    /* centro do que foi copiado → ponto da mira */
    let sx = 0, sy = 0, n = 0; const soma = (x, y) => { if (Number.isFinite(+x) && Number.isFinite(+y)) { sx += +x; sy += +y; n++; } };
    usar.forEach((e) => { const d = e.data; if (e.kind === 'wall') { soma(d.x1, d.y1); soma(d.x2, d.y2); } else if (e.kind !== 'porta' && e.kind !== 'janela') soma(d.x, d.y); });
    const P = pontoDaMira(), cx = n ? sx / n : P.x, cy = n ? sy / n : P.y;
    /* [362ª] pedido verbatim: "O padrão deve colar no mesmo lugar (quando está, alguma parte do objeto ou grupo de objetos, visível na tela) e
       aonde a vista da câmera está (quando nenhuma parte [...] está visível na tela)." — a mesma regra do 2D (Configurações 2D › 📋 Onde
       colar: 'inteligente', padrão): se algum ponto do que foi copiado aparece no quadro da câmera, cola nas mesmas coordenadas; senão, onde a
       mira aponta. 'mesma' = sempre no mesmo lugar; 'camera' = sempre na mira (como era no 3D). */
    const c362 = ((window.MapConfig && MapConfig._cache) || {}), modo362 = c362.colarModo354 || (c362.colarMesmaPosicao === false ? 'camera' : 'inteligente');
    const noLugar = modo362 === 'mesma' || (modo362 === 'inteligente' && algoVisivel362(usar, map));
    const DX = noLugar ? 0 : P.x - cx, DY = noLugar ? 0 : P.y - cy;
    const antes = foto(map), novos = [], idParede = new Map(), idGrupo = new Map();
    const camadas = new Set((map.layers || []).map((l) => l.id)), camada = (l) => (l && camadas.has(l) ? l : ((map.layers && map.layers[0] && map.layers[0].id) || l));
    const grupo = (g) => { if (!g) return g; if (!idGrupo.has(g)) idGrupo.set(g, uid('grp')); return idGrupo.get(g); };
    usar.filter((e) => e.kind === 'wall').forEach((e) => idParede.set(String(e.data.id), uid('wall')));
    usar.forEach((e) => {
      const d = clone(e.data), arr = map[ARR[e.kind]] || (map[ARR[e.kind]] = []);
      if (e.kind === 'wall') { d.id = idParede.get(String(e.data.id)); d.x1 = +(+d.x1 + DX).toFixed(6); d.y1 = +(+d.y1 + DY).toFixed(6); d.x2 = +(+d.x2 + DX).toFixed(6); d.y2 = +(+d.y2 + DY).toFixed(6); ['ligaAresta288', 'uniao326', 'desligada288'].forEach((k) => delete d[k]); }
      else if (e.kind === 'porta' || e.kind === 'janela') { d.id = uid(e.kind === 'porta' ? 'door' : 'win'); d.parentWallId = idParede.get(String(e.data.parentWallId)) || null; if (!d.parentWallId && e.data.parentWallId && window.Mapping) { try { const ps = Mapping.resolveDoorWindowPos(map, e.data); if (ps && ps.wall) { d.x = ps.x; d.y = ps.y; d.angulo = ps.angulo; } } catch (er) { /* ignora */ } }   /* [336ª] sem a parede junto: solta com a pose da parede (não gira) */ if (Number.isFinite(+d.x)) d.x = +(+d.x + DX).toFixed(6); if (Number.isFinite(+d.y)) d.y = +(+d.y + DY).toFixed(6); }
      else { d.id = uid(e.kind === 'object' ? 'obj' : e.kind); d.x = +((+d.x || 0) + DX).toFixed(6); d.y = +((+d.y || 0) + DY).toFixed(6); }
      if (d.grupoId) d.grupoId = grupo(d.grupoId); if (d.fusaoId) d.fusaoId = grupo(d.fusaoId);
      d.layerId = camada(d.layerId); d.criadoEm = new Date().toISOString(); delete d.patrimonio;
      arr.push(d); novos.push({ kind: e.kind, id: d.id });
    });
    /* recortar + colar = mover: a 2ª colagem do mesmo recorte vira uma cópia comum */
    cb.forEach((e) => { e.fromCut = false; });
    historico(comAb361 && cb.some((e) => e.anexo361) ? 'Colar com portas e janelas (3D)' : 'Colar (3D)', antes, foto(map));
    SEL.itens.clear(); novos.forEach((r) => SEL.itens.set(chave(r.kind, r.id), r));
    v._afterMapMutated().then(() => { desenharCaixas(); barra(); });
    toast('📥 ' + novos.length + ' elemento' + (novos.length === 1 ? '' : 's') + ' colado' + (novos.length === 1 ? '' : 's') + (noLugar ? ' no mesmo lugar (estava à vista).' : ' onde a mira aponta.') + (fora ? ' (' + fora + ' porta/janela sem a parede ficou de fora)' : ''));
  }

  // ─────────────────────────── barra flutuante ───────────────────────────
  function barra() {
    const v = V(); if (!v || !v._container) return;
    let b = v._container.querySelector('#v3d-sel329');
    const edicao = !!v._modelarObjetosHabilitado;
    if (!edicao) { if (b) b.style.display = 'none'; if (SEL.ativo) { SEL.ativo = false; } return; }
    if (!b) {
      b = document.createElement('div'); b.id = 'v3d-sel329';
      b.style.cssText = 'position:absolute;z-index:60;display:flex;gap:4px;align-items:center;padding:4px 6px;border-radius:10px;background:rgba(15,20,28,.88);border:1px solid #334155;box-shadow:0 4px 14px rgba(0,0,0,.35);font-size:12px;color:#e2e8f0;pointer-events:auto';
      b.innerHTML = '<button type="button" class="icon-btn sm" data-a="sel" title="Submodo de seleção: o clique do Modo Edição seleciona o que a mira (raycaster no centro da tela) acerta. Clicar de novo tira; Shift/Ctrl + clique soma.">🎯 Selecionar</button>'
        + '<button type="button" class="icon-btn sm" data-a="copiar" title="Copiar a seleção (Ctrl+C)">📋 Copiar</button>'
        + '<button type="button" class="icon-btn sm" data-a="colar" title="Colar (Ctrl+V): no mesmo lugar se algo do que foi copiado está à vista; senão, onde a mira aponta — também o que foi copiado no mapa 2D">📥 Colar</button>'
        + '<button type="button" class="icon-btn sm" data-a="colar361" title="Colar com as portas e janelas presas às paredes copiadas (Ctrl+Shift+V)">📥🚪</button>'
        + '<button type="button" class="icon-btn sm" data-a="recortar" title="Recortar a seleção (Ctrl+X)">✂️ Recortar</button>'
        + '<button type="button" class="icon-btn sm" data-a="excluir" title="Excluir a seleção (Delete)">🗑️ Excluir</button>'
        + '<button type="button" class="icon-btn sm" data-a="limpar" title="Limpar a seleção">✖</button><span data-a="n" style="min-width:56px;opacity:.85;padding:0 2px"></span>';
      b.addEventListener('pointerdown', (e) => e.stopPropagation());
      b.addEventListener('click', (e) => {
        e.stopPropagation(); const a = e.target.closest('[data-a]') && e.target.closest('[data-a]').dataset.a;
        if (a === 'sel') { SEL.ativo = !SEL.ativo; toast(SEL.ativo ? '🎯 Seleção pela mira: clique para selecionar o que ela aponta (Shift/Ctrl soma).' : '🎯 Seleção pela mira desligada.'); }
        else if (a === 'copiar') copiar3D(); else if (a === 'colar') colar3D(); else if (a === 'colar361') colar3D({ comAberturas: true }); else if (a === 'recortar') recortar3D(); else if (a === 'excluir') excluir3D(); else if (a === 'limpar') limpar();
        barra();
      });
      v._container.appendChild(b);
    }
    b.style.display = 'flex';
    const tb = v._container.querySelector('#v3d-modelar-toggle'), linha = tb && (tb.closest('.v3d-toolbar, .v3d-topbar, .view3d-toolbar') || tb.parentElement);
    const rc = v._container.getBoundingClientRect(); let rl = { right: rc.left + 600, bottom: rc.top + 48 };
    if (linha) { let dir = -Infinity, baixo = -Infinity; [...linha.children].forEach((c) => { const r = c.getBoundingClientRect(); if (!r.width || !r.height) return; dir = Math.max(dir, r.right); baixo = Math.max(baixo, r.bottom); }); if (Number.isFinite(dir)) rl = { right: dir, bottom: baixo }; }
    /* logo abaixo do cabeçalho, alinhada ao fim (à direita) dos botões dele */
    const larg = b.offsetWidth || 460, esq = Math.max(6, Math.min(rc.width - larg - 6, rl.right - rc.left - larg));
    b.style.left = esq + 'px'; b.style.top = (rl.bottom - rc.top + 6) + 'px';
    const bs = b.querySelector('[data-a="sel"]'); if (bs) { bs.classList.toggle('active', SEL.ativo); bs.style.outline = SEL.ativo ? '2px solid #22d3ee' : ''; }
    const cb = MV() && MV()._clipboard, nc = b.querySelector('[data-a="colar"]'); if (nc) nc.disabled = !(cb && cb.length);
    const nc361 = b.querySelector('[data-a="colar361"]'); if (nc361) nc361.disabled = !(cb && cb.some((e) => e.anexo361));   /* [361ª] */
    const sel = SEL.itens.size; ['copiar', 'recortar', 'excluir', 'limpar'].forEach((k) => { const x = b.querySelector('[data-a="' + k + '"]'); if (x) x.disabled = !sel; });
    const t = b.querySelector('[data-a="n"]'); if (t) t.textContent = sel ? sel + ' selecionado' + (sel === 1 ? '' : 's') : 'nada selecionado';
  }
  setInterval(() => { try { if (em3D()) barra(); else if (SEL.itens.size && !(V() && V()._container && V()._container.isConnected)) SEL.itens.clear(); } catch (e) { /* ignora */ } }, 500);

  // ─────────────────────────── clique do Modo Edição + teclado ───────────────────────────
  let shiftOuCtrl = false;
  window.addEventListener('keydown', (e) => { shiftOuCtrl = e.shiftKey || e.ctrlKey || e.metaKey; }, true);
  window.addEventListener('keyup', (e) => { shiftOuCtrl = e.shiftKey || e.ctrlKey || e.metaKey; }, true);
  window.addEventListener('pointerdown', (e) => { shiftOuCtrl = e.shiftKey || e.ctrlKey || e.metaKey; }, true);
  (function gancho() {
    const v = V(); if (!v || typeof v._cliqueEdicao3D !== 'function') { setTimeout(gancho, 500); return; } if (v._sel329) return; v._sel329 = true;
    const c0 = v._cliqueEdicao3D;
    v._cliqueEdicao3D = function () {
      if (!SEL.ativo) return c0.apply(this, arguments);
      const eng = this._engine, ray = eng.centerRay(this._camera), h = eng.pickEdicao ? eng.pickEdicao(ray.origin, ray.dir) : eng.pickFromRay(ray.origin, ray.dir);
      const kind = h && KIND_DO_PICK[h.type], id = h && (h.ref ? h.ref.id : h.id);
      if (!kind || id == null) { if (!shiftOuCtrl) limpar(); return; }
      alternar(kind, id, shiftOuCtrl);
    };
  })();
  document.addEventListener('keydown', (e) => {
    if (!em3D() || !V()._modelarObjetosHabilitado) return;
    const el = document.activeElement; if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
    const k = (e.key || '').toLowerCase(), ctrl = e.ctrlKey || e.metaKey;
    /* [375ª B] "Se selecionei o texto, então, deveria vir o texto." — CAUSA: com um objeto selecionado, o Ctrl+C do 3D copiava o objeto sem olhar se
       havia um texto selecionado numa janela (o mapa 2D já olhava, desde a 362ª). Prioridade, em todas as telas: 1º campo de texto com o cursor,
       2º texto selecionado na página, 3º os elementos selecionados do mapa. */
    if (ctrl && (k === 'c' || k === 'x')) { try { const s = window.getSelection && window.getSelection(); if (s && !s.isCollapsed && String(s).trim()) return; } catch (er) { /* ignora */ } }
    if (ctrl && k === 'c' && SEL.itens.size) { e.preventDefault(); e.stopImmediatePropagation(); copiar3D(); }
    else if (ctrl && k === 'x' && SEL.itens.size) { e.preventDefault(); e.stopImmediatePropagation(); recortar3D(); }
    else if (ctrl && k === 'v' && MV() && MV()._clipboard && MV()._clipboard.length) { e.preventDefault(); e.stopImmediatePropagation(); colar3D(e.shiftKey ? { comAberturas: true } : undefined); }   /* [361ª] Ctrl+Shift+V */
    else if (!ctrl && (e.key === 'Delete') && SEL.itens.size) { e.preventDefault(); e.stopImmediatePropagation(); excluir3D(); }
    else if (!ctrl && e.key === 'Escape' && SEL.itens.size) { limpar(); }
  }, true);

  // ─────────────────────────── botão "📋 Copiar" no topo de toda janela de propriedades ───────────────────────────
  async function copiarDoPainel(pn) {
    const kind = KIND_DO_PAINEL[pn.dataset.panelType], id = pn.dataset.entityId, dono = pn._ctxHist; if (!kind || !id) return;
    const M = MV();
    if (dono && dono === M && typeof M._clipboardCutOrCopy === 'function' && M._toolSelection) {   /* 2D: o mesmo caminho do Ctrl+C */
      const antes = new Set(M._toolSelection); M._toolSelection = new Set([chave(kind, id)]);
      try { await M._clipboardCutOrCopy('copy'); } finally { M._toolSelection = antes; try { M._updateToolCtx && M._updateToolCtx(); } catch (e) { /* ignora */ } }
      return;
    }
    const map = (dono && dono._map) || (V() && V()._map) || (M && M._map);
    const n = copiar(map, [{ kind, id }], 'copy');
    toast(n ? '📋 Copiado — cole com Ctrl+V (no 3D, onde a mira aponta; no 2D, no mesmo lugar).' : '📋 Não achei este elemento no mapa.', n ? 'ok' : 'warn');
  }
  { const rodar332 = () => {
    document.querySelectorAll('.map2d-props-panel').forEach((pn) => {
      if (!pn.isConnected || !pn.getClientRects().length || !KIND_DO_PAINEL[pn.dataset.panelType] || !pn.dataset.entityId) return;
      if (pn.querySelector(':scope > .pp329-copiar')) return;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'btn secondary sm pp329-copiar';
      b.style.cssText = 'display:block;width:calc(100% - 16px);margin:6px 8px 0;';
      b.title = 'Copia este elemento (o mesmo que Ctrl+C / o botão Copiar do cabeçalho do mapa 2D). Cole com Ctrl+V no 2D ou no Ver em 3D.';
      b.textContent = '📋 Copiar este elemento';
      b.addEventListener('click', (e) => { e.stopPropagation(); copiarDoPainel(pn); });
      const cab = pn.firstElementChild; if (cab && cab.nextSibling) pn.insertBefore(b, cab.nextSibling); else pn.insertBefore(b, pn.firstChild);
    });
  }; setInterval(rodar332, 400); if (window.AoPainel332) AoPainel332(rodar332); }   /* [332ª] também na hora em que a janela aparece */

  window.Edicao3DSelecao329 = { SEL, copiar, colar3D, copiar3D, recortar3D, excluir3D, limpar, alternar, desenharCaixas, pontoDaMira };
})();
