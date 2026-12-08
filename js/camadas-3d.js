/**
 * [222ª] Janela "🗂️ Camadas" dentro do "Ver em 3D".
 *
 * Pedido: "A janela camadas deve ser possível acessá-la no 'Ver em 3D'. Porém com uma variável de estado diferente, ou seja, há o
 * estado ativa/não ativa dele no mapa 2D e há o estado dela ativa/não ativa no 3D. O botão de acesso deve ficar junto com os botões
 * de cabeçalho que agora estão no botão vertical 'Ferramentas'."
 *
 * - Estado aberta/fechada PRÓPRIO do 3D (DB setting 'v3dCamadasAberta' + posição 'v3dCamadasPos'), independente do painel do 2D
 *   (MapView._layersPanelEl) — abrir/fechar aqui não mexe no 2D e vice-versa.
 * - Botão #v3d-camadas no cabeçalho do 3D (classe v3d-btn-ferr) → aparece também na aba "Ferramentas" do "+" lateral
 *   (View3D._FERRAMENTAS_CABECALHO).
 * - Cada linha: olho (visível), cadeado (bloqueada), nome; clicar na linha escolhe a camada que recebe o que for criado NO 3D
 *   (View3D._camadaAtiva3D — também separada da camada ativa do 2D). Visibilidade/bloqueio são dados do MAPA (os mesmos do 2D):
 *   ocultar uma camada aqui reconstrói a cena 3D (Mapping.filterByLayerVisibility) e o 2D também passa a ocultá-la.
 */
(function () {
  'use strict';
  const V3 = () => window.View3D;
  let painel = null, gen = 0;

  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const getS = async (k, d) => { try { return window.DB && DB.getSetting ? await DB.getSetting(k, d) : d; } catch (e) { return d; } };
  const setS = (k, v) => { try { if (window.DB && DB.setSetting) DB.setSetting(k, v); } catch (e) { /* ignora */ } };

  /** Mesmo mapa no 2D (se for outro objeto com o mesmo id) recebe a mudança também. */
  function espelhar2D(fn) {
    const V = V3(), m3 = V && V._map, m2 = window.MapView && MapView._map;
    if (m2 && m3 && m2 !== m3 && m2.id === m3.id) { try { fn(m2); if (window.LayerTree && LayerTree.aplicarVisibilidade && (m2.camadasNos || []).length) LayerTree.aplicarVisibilidade(m2); copiarVis(m3, m2); } catch (e) { /* ignora */ } }   /* [295ª] garante o mesmo estado (inclusive a visibilidade "própria") */
    try { if (window.MapView && MapView._renderer && m2) { MapView._renderer.setMapData && MapView._renderer.setMapData(m2); MapView._redrawDirty = true; } window.MapView && MapView._renderer && MapView._renderer.render && MapView._renderer.render(); } catch (e) { /* ignora */ }
    sigSinc = sigVis(m3);   /* [295ª] a mudança veio do 3D: o sincronizador não deve devolvê-la */
  }

  /* [235ª] Pedido: "opção na janela Camadas do 3D atada aos estados das camadas do 2D (padrão: atada)" e "opção de exibir grupos/pastas
     como no 2D". Atada: a camada selecionada, a aba mostrada e as pastas abertas/fechadas são as MESMAS do 2D (mexer de um lado reflete no
     outro). Solta: o 3D guarda os seus (como antes). Árvore: abas como guias, grupos/pastas recolhíveis com recuo e olho próprio. */
  const opc = { atada: true, arvore: true };
  const T = () => window.LayerTree;
  const atada = () => opc.atada && window.MapView && MapView._map && V3() && V3()._map && MapView._map.id === V3()._map.id;
  function abaAtiva(map) { const V = V3(); if (atada()) return map.camadasAbaAtiva || null; return V._abaAtiva3D && T() && T().no(map, V._abaAtiva3D) ? V._abaAtiva3D : null; }
  function expandido(map, n) { const V = V3(); if (atada()) return n.expandido !== false; V._expand3D = V._expand3D || {}; return V._expand3D[n.id] !== undefined ? V._expand3D[n.id] : n.expandido !== false; }
  function avisar2D() { try { if (window.MapView && MapView._renderLayersPanel && MapView._layersPanelEl) MapView._renderLayersPanel(); } catch (e) { /* ignora */ } }

  function camadaAtiva() {
    const V = V3(), map = V && V._map; if (!map) return null;
    const ids = (map.layers || []).map((l) => l.id);
    if (atada() && MapView._activeLayerId && ids.includes(MapView._activeLayerId)) return MapView._activeLayerId;   /* [235ª] */
    if (V._camadaAtiva3D && ids.includes(V._camadaAtiva3D)) return V._camadaAtiva3D;
    let id = null; try { id = V._layerIdParaNovosItens ? V._layerIdParaNovosItens() : null; } catch (e) { /* ignora */ }
    return id;
  }

  let reconstruirT = 0;
  function aplicar3D() {
    const V = V3(); if (!V || !V._map) return;
    clearTimeout(reconstruirT);
    reconstruirT = setTimeout(() => { try { V._afterMapMutated ? V._afterMapMutated() : V._rebuildScene && V._rebuildScene(); } catch (e) { console.warn('[Camadas3D]', e); } }, 60);
  }

  function render() {
    const V = V3(), map = V && V._map; if (!painel) return;
    const lista = painel.querySelector('.c3d-lista'); if (!lista) return;
    const layers = (map && map.layers) || [], ativa = camadaAtiva();
    const linha = (l, nivel) => `
      <div class="c3d-linha${l.id === ativa ? ' ativa' : ''}${l.visivel === false ? ' oculta' : ''}" data-id="${esc(l.id)}" style="padding-left:${4 + nivel * 14}px" title="Clique: ${atada() ? 'camada ativa (a mesma do 2D)' : 'novos itens criados no 3D vão para esta camada'}">
        <button type="button" class="c3d-olho" data-acao="vis" title="${l.visivel === false ? 'Mostrar' : 'Ocultar'} camada">${l.visivel === false ? '🚫' : '👁️'}</button>
        <button type="button" class="c3d-cad" data-acao="bloq" title="${l.bloqueada ? 'Desbloquear' : 'Bloquear'} camada">${l.bloqueada ? '🔒' : '🔓'}</button>
        <span class="c3d-nome">${esc(l.nome || l.id)}</span>
        <span class="c3d-qtd">${contar(map, l.id)}</span>
      </div>`;
    let html = '';
    const LT = T();
    if (opc.arvore && LT && (map.camadasNos || []).length) {
      /* [235ª] árvore como no 2D: guias das abas + grupos/pastas recolhíveis */
      const abas = (map.camadasNos || []).filter((n) => n.tipo === 'aba'), aa = abaAtiva(map);
      html += '<div class="c3d-abas">' + ['<button type="button" class="c3d-aba' + (!aa ? ' ativa' : '') + '" data-aba="">Todas</button>'].concat(abas.map((n) => '<button type="button" class="c3d-aba' + (aa === n.id ? ' ativa' : '') + (n.visivel === false ? ' oculta' : '') + '" data-aba="' + esc(n.id) + '">' + esc(n.nome || 'Aba') + '</button>')).join('') + '</div>';
      const no = (n, nivel) => {
        const ab = expandido(map, n), ic = n.tipo === 'aba' ? '🗂️' : (n.formato === 'pasta' ? (n.exibicao === 'arvore' ? '📂' : '📁') : (n.formato === 'compacto' ? '▦' : '📂'));   /* [319ª] pasta em árvore: 📂 */
        let h = `<div class="c3d-grupo${n.visivel === false ? ' oculta' : ''}" data-no="${esc(n.id)}" style="padding-left:${4 + nivel * 14}px" title="${n.tipo === 'aba' ? 'Aba' : 'Grupo'}: clique para ${ab ? 'recolher' : 'abrir'}">
          <button type="button" class="c3d-olho" data-acao="visno" title="${n.visivel === false ? 'Mostrar' : 'Ocultar'} ${n.tipo === 'aba' ? 'aba' : 'grupo'} (vale para o que está dentro)">${n.visivel === false ? '🚫' : '👁️'}</button>
          <span class="c3d-seta">${ab ? '▾' : '▸'}</span><span class="c3d-nome">${ic} ${esc(n.nome || '')}</span><span class="c3d-qtd">${LT.camadasDe(map, n.id).length}</span></div>`;
        if (ab) h += nivel_(n.id, nivel + 1);
        return h;
      };
      const nivel_ = (paiId, nivel) => LT.filhos(map, paiId).map((f) => (f.tipo === 'camada' ? linha(f.ref, nivel) : (f.ref && f.ref.tipo !== 'aba' || paiId == null ? no(f.ref, nivel) : ''))).join('');
      html += aa ? nivel_(aa, 0) : nivel_(null, 0);
    } else html = layers.map((l) => linha(l, 0)).join('');
    lista.innerHTML = layers.length ? html : '<div class="c3d-vazio">Nenhuma camada neste mapa.</div>';
    const ca = painel.querySelector('#c3d-atada'), cv = painel.querySelector('#c3d-arvore');
    if (ca) ca.checked = !!opc.atada; if (cv) cv.checked = !!opc.arvore;
    const dica = painel.querySelector('.c3d-dica'); if (dica) dica.textContent = opc.atada ? 'Atada ao 2D: camada ativa, aba e pastas abertas são as mesmas do 2D; visibilidade e bloqueio valem para os dois.' : 'Solta do 2D: a camada selecionada, a aba e as pastas abertas são só do 3D; visibilidade e bloqueio valem para os dois.';
    painel._sigPainel = assinatura();
    const b = document.getElementById('v3d-camadas'); if (b) b.classList.toggle('active', !!painel);
  }

  function contar(map, id) {
    let n = 0;
    try { if (window.Mapping && Mapping.countInLayer) return Mapping.countInLayer(map, id); } catch (e) { /* cai pro manual */ }
    Object.keys(map).forEach((k) => { const a = map[k]; if (Array.isArray(a) && k !== 'layers') a.forEach((el) => { if (el && el.layerId === id) n++; }); });
    return n;
  }

  /** Assinatura do que a janela mostra (para refletir mudanças feitas no 2D quando atada). */
  function assinatura() {
    const V = V3(), map = V && V._map; if (!map) return '';
    return [(map.layers || []).map((l) => l.id + (l.visivel === false ? 0 : 1) + (l.bloqueada ? 1 : 0) + (l.grupoPai || '') + (l.nome || '')).join(','), (map.camadasNos || []).map((n) => n.id + (n.visivel === false ? 0 : 1) + (n.expandido === false ? 0 : 1) + (n.nome || '')).join(','), map.camadasAbaAtiva || '', atada() ? MapView._activeLayerId : V._camadaAtiva3D, opc.atada, opc.arvore].join('|');
  }
  function acaoNo(noId, qual) {
    const V = V3(), map = V && V._map, LT = T(); if (!map || !LT) return;
    const n = LT.no(map, noId); if (!n) return;
    if (qual === 'visno') {
      LT.definirVisivelNo(map, noId, n.visivel === false); espelhar2D((m) => LT.definirVisivelNo(m, noId, n.visivel !== false));
      try { DB.saveMap(map); } catch (e) { /* ignora */ } aplicar3D(); avisar2D();
    } else if (qual === 'expandir') {
      if (atada()) { n.expandido = !(n.expandido !== false); try { DB.saveMap(map); } catch (e) { /* ignora */ } avisar2D(); }
      else { V._expand3D = V._expand3D || {}; V._expand3D[noId] = !expandido(map, n); }
    }
    render();
  }

  function acao(id, qual) {
    const V = V3(), map = V && V._map; if (!map) return;
    const l = (map.layers || []).find((x) => x.id === id); if (!l) return;
    if (qual === 'vis') {
      const novo = l.visivel === false;
      if (T() && T().definirVisivelCamada && (map.camadasNos || []).length) { T().definirVisivelCamada(map, id, novo); espelhar2D((m) => T().definirVisivelCamada(m, id, novo)); }   /* [235ª] herança da árvore */
      else { Mapping.setLayerVisible(map, id, novo); espelhar2D((m) => Mapping.setLayerVisible(m, id, novo)); }
      try { DB.saveMap(map); } catch (e) { /* ignora */ }
      aplicar3D(); avisar2D();
    } else if (qual === 'bloq') {
      const novo = !l.bloqueada;
      Mapping.setLayerLocked(map, id, novo); espelhar2D((m) => Mapping.setLayerLocked(m, id, novo));
      try { DB.saveMap(map); } catch (e) { /* ignora */ }
    } else if (qual === 'ativa') {
      if (l.bloqueada) { try { Utils.toast('🔒 Camada bloqueada — desbloqueie para criar itens nela.', { type: 'warn' }); } catch (e) { /* ignora */ } return; }
      V._camadaAtiva3D = id;
      if (atada()) { MapView._activeLayerId = id; try { MapView._saveMap && MapView._saveMap('camada ativa (3D)'); } catch (e) { /* ignora */ } avisar2D(); }   /* [235ª] mesma camada ativa do 2D */
    } else if (qual === 'todas' || qual === 'nenhuma') {
      const vis = qual === 'todas';
      (map.layers || []).forEach((x) => Mapping.setLayerVisible(map, x.id, vis)); espelhar2D((m) => (m.layers || []).forEach((x) => Mapping.setLayerVisible(m, x.id, vis)));
      aplicar3D();
    } else if (qual === 'so') {
      (map.layers || []).forEach((x) => Mapping.setLayerVisible(map, x.id, x.id === id)); espelhar2D((m) => (m.layers || []).forEach((x) => Mapping.setLayerVisible(m, x.id, x.id === id)));
      aplicar3D();
    }
    render();
  }

  async function abrir() {
    const V = V3(), c = V && V._container; if (!c || !V._map) return null;
    if (painel && c.contains(painel)) { render(); return painel; }
    const meu = ++gen;
    const pos = await getS('v3dCamadasPos', null);
    if (meu !== gen) return null;
    const wrap = c.querySelector('.view3d-wrap') || c;
    painel = document.createElement('div');
    painel.className = 'v3d-camadas-painel';
    painel.innerHTML = `
      <div class="c3d-cab"><span>🗂️ Camadas <small>(3D)</small></span><button type="button" class="c3d-x" title="Fechar">✕</button></div>
      <div class="c3d-opcoes">
        <label title="Atada: a camada ativa, a aba e as pastas abertas são as mesmas do 2D (padrão). Solta: o 3D guarda os seus."><input type="checkbox" id="c3d-atada"> 🔗 Atada ao 2D</label>
        <label title="Mostrar abas e pastas como no 2D (senão, lista simples de camadas)"><input type="checkbox" id="c3d-arvore"> 📂 Grupos/pastas</label>
      </div>
      <div class="c3d-lista"></div>
      <div class="c3d-rodape">
        <button type="button" data-acao="todas" title="Mostrar todas as camadas">👁️ Todas</button>
        <button type="button" data-acao="nenhuma" title="Ocultar todas as camadas">🚫 Nenhuma</button>
        <button type="button" data-acao="so" title="Mostrar só a camada selecionada">◎ Só esta</button>
      </div>
      <div class="c3d-dica">Visibilidade e bloqueio valem para o 2D e o 3D; a janela aberta/fechada e a camada selecionada são só do 3D.</div>`;
    if (pos && isFinite(pos.x) && isFinite(pos.y)) { painel.style.left = pos.x + 'px'; painel.style.top = pos.y + 'px'; painel.style.right = 'auto'; }
    wrap.appendChild(painel);
    painel.addEventListener('pointerdown', (e) => e.stopPropagation());
    painel.addEventListener('mousedown', (e) => e.stopPropagation());
    painel.addEventListener('keydown', (e) => e.stopPropagation());
    painel.addEventListener('click', (e) => {
      e.stopPropagation();
      if (e.target.closest('.c3d-x')) { fechar(); return; }
      const rod = e.target.closest('.c3d-rodape button');
      if (rod) { acao(camadaAtiva(), rod.dataset.acao); return; }
      const aba = e.target.closest('.c3d-aba');   /* [235ª] guias das abas */
      if (aba) { const V = V3(), id = aba.dataset.aba || null; if (atada()) { V._map.camadasAbaAtiva = id; espelhar2D((m) => { m.camadasAbaAtiva = id; }); try { DB.saveMap(V._map); } catch (er) { /* ignora */ } avisar2D(); } else V._abaAtiva3D = id; render(); return; }
      const grp = e.target.closest('.c3d-grupo');
      if (grp) { const bt = e.target.closest('button[data-acao]'); acaoNo(grp.dataset.no, bt ? bt.dataset.acao : 'expandir'); return; }
      const linha = e.target.closest('.c3d-linha'); if (!linha) return;
      const bt = e.target.closest('button[data-acao]');
      acao(linha.dataset.id, bt ? bt.dataset.acao : 'ativa');
    });
    arrastavel(painel, painel.querySelector('.c3d-cab'));
    setS('v3dCamadasAberta', true);
    opc.atada = await getS('v3dCamadasAtada', true); opc.arvore = await getS('v3dCamadasArvore', true);   /* [235ª] */
    painel.querySelector('#c3d-atada').addEventListener('change', (e) => { opc.atada = !!e.target.checked; setS('v3dCamadasAtada', opc.atada); render(); });
    painel.querySelector('#c3d-arvore').addEventListener('change', (e) => { opc.arvore = !!e.target.checked; setS('v3dCamadasArvore', opc.arvore); render(); });
    /* atada: mudanças feitas no 2D (outra divisão do Workspace) aparecem aqui — confere a assinatura 2× por segundo */
    const pn = painel; pn._tIntervalo = setInterval(() => { if (!pn.isConnected) { clearInterval(pn._tIntervalo); return; } if (pn._sigPainel !== assinatura()) render(); }, 500);
    render();
    return painel;
  }

  function fechar(persistir = true) {
    gen++;
    if (painel) { painel.remove(); painel = null; }
    if (persistir) setS('v3dCamadasAberta', false);
    const b = document.getElementById('v3d-camadas'); if (b) b.classList.remove('active');
  }

  function alternar() { if (painel) fechar(); else abrir(); }

  function arrastavel(el, alca) {
    alca.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      e.preventDefault();
      const pai = el.offsetParent || el.parentElement, rp = pai.getBoundingClientRect(), r = el.getBoundingClientRect();
      const dx = e.clientX - r.left, dy = e.clientY - r.top;
      const mover = (ev) => {
        const x = Math.max(0, Math.min(rp.width - 60, ev.clientX - rp.left - dx)), y = Math.max(0, Math.min(rp.height - 30, ev.clientY - rp.top - dy));
        el.style.left = x + 'px'; el.style.top = y + 'px'; el.style.right = 'auto';
      };
      const soltar = () => {
        document.removeEventListener('pointermove', mover); document.removeEventListener('pointerup', soltar);
        setS('v3dCamadasPos', { x: parseFloat(el.style.left) || 0, y: parseFloat(el.style.top) || 0 });
      };
      document.addEventListener('pointermove', mover); document.addEventListener('pointerup', soltar);
    });
  }

  /* [295ª rodada, 27/10/2026] Pedido (verbatim): "No 'Ver em 3D', certifique-se que o 'Camadas' (acessível pelo botão na lateral dreita da
     tela, '+', no botão vertical 'Ferramentas') tem ativação/desativação de exibição recíproca com a janela 'Camadas' do mapa 2D. Ou seja, mexem
     nos mesmos dados, só que em janelas diferentes".
     Conferido: o 3D carrega o mapa do banco num objeto SEPARADO do que o 2D está editando. Do 3D para o 2D já havia o espelho (espelhar2D), mas
     do 2D para o 3D não: ocultar uma camada/aba/grupo na janela do 2D refazia a cena 3D com o mapa do 3D, que continuava com a visibilidade
     antiga — e a janela do 3D também não mudava. Agora, enquanto o 3D está aberto para o mesmo mapa do 2D, a visibilidade (camadas, abas e
     grupos/pastas, inclusive a "própria" de quem está dentro de um grupo oculto) e o bloqueio são sincronizados nos dois sentidos: quem mudou por
     último vale (assinatura comparada ao fazer a mudança e, como rede de segurança, 2,5× por segundo — pega desfazer/refazer e caminhos antigos). */
  const sigVis = (m) => !m ? '' : (m.layers || []).map((l) => l.id + ':' + (l.visivel === false ? 0 : 1) + (l.visivelPropria === undefined ? '' : (l.visivelPropria ? 'p' : 'q')) + (l.bloqueada ? 'b' : '')).join(',')
    + '|' + (m.camadasNos || []).map((n) => n.id + ':' + (n.visivel === false ? 0 : 1)).join(',');
  function copiarVis(de, para) {
    const L = new Map((de.layers || []).map((l) => [l.id, l])), N = new Map((de.camadasNos || []).map((n) => [n.id, n]));
    (para.layers || []).forEach((l) => {
      const o = L.get(l.id); if (!o) return;
      if (o.visivel === false) l.visivel = false; else l.visivel = true;
      if (o.visivelPropria === undefined) delete l.visivelPropria; else l.visivelPropria = !!o.visivelPropria;
      if (o.bloqueada) l.bloqueada = true; else delete l.bloqueada;
    });
    (para.camadasNos || []).forEach((n) => { const o = N.get(n.id); if (o) { if (o.visivel === false) n.visivel = false; else delete n.visivel; } });
  }
  function redesenhar2D() {
    const MV = window.MapView; if (!MV) return;
    try { if (MV._renderer && MV._map) MV._renderer.setMapData(MV._map); MV._redrawDirty = true; if (MV._renderer && MV._renderer.render) MV._renderer.render(); } catch (e) { /* ignora */ }
    avisar2D();
  }
  let sigSinc = null;
  /** Compara 2D × 3D e copia do lado que mudou para o outro; devolve 'para3D' | 'para2D' | null. */
  function sincronizar() {
    const V = V3(), m3 = V && V._map, MV = window.MapView, m2 = MV && MV._map;
    if (!m3 || !m2 || m2.id !== m3.id || !V._engine) { sigSinc = null; return null; }
    const s2 = sigVis(m2), s3 = sigVis(m3);
    if (s2 === s3) { if (s2 !== sigSinc) { sigSinc = s2; if (painel) render(); } return null; }
    let r;
    if (sigSinc === null || s2 !== sigSinc) { copiarVis(m2, m3); refazer3D(); r = 'para3D'; }   /* abriu agora (vale o 2D, que é o que está na tela) ou o 2D mudou */
    else { copiarVis(m3, m2); redesenhar2D(); r = 'para2D'; }
    sigSinc = sigVis(m3); if (painel) render();
    return r;
  }
  /* só refaz a cena (sem gravar o mapa do 3D: quem gravou foi o 2D, e o mapa do 3D pode não ter as outras edições do 2D) */
  let refazerT = 0;
  function refazer3D() { const V = V3(); if (!V) return; clearTimeout(refazerT); refazerT = setTimeout(() => { try { V._rebuildScene && V._rebuildScene(); } catch (e) { console.warn('[Camadas3D]', e); } }, 60); }
  let sincT = 0;
  function ligarSinc() { clearInterval(sincT); sigSinc = null; sincT = setInterval(() => { const V = V3(); if (!V || !V._map) return; try { sincronizar(); } catch (e) { /* ignora */ } }, 400); }
  function desligarSinc() { clearInterval(sincT); sincT = 0; sigSinc = null; }
  function instalarSinc2D() {
    const MV = window.MapView; if (!MV || typeof MV._camadasAplicar !== 'function' || MV._camadasAplicar._sinc3D) return !!(MV && MV._camadasAplicar && MV._camadasAplicar._sinc3D);
    const f0 = MV._camadasAplicar;
    MV._camadasAplicar = function () {
      const r = f0.apply(this, arguments);
      try { if (r !== false && sincronizar() === 'para3D') clearTimeout(this._camadasT3); } catch (e) { /* ignora */ }   /* a cena é refeita uma vez só, já com o mapa do 3D em dia */
      return r;
    };
    MV._camadasAplicar._sinc3D = true; return true;
  }

  function instalar() {
    const V = V3(); if (!V || V._camadas3DInstalado) return !!V;
    V._camadas3DInstalado = true;
    if (!instalarSinc2D()) { const t2 = setInterval(() => { if (instalarSinc2D()) clearInterval(t2); }, 300); setTimeout(() => clearInterval(t2), 20000); }
    /* botão na aba Ferramentas (lista dos botões do cabeçalho) */
    if (Array.isArray(V._FERRAMENTAS_CABECALHO) && !V._FERRAMENTAS_CABECALHO.includes('v3d-camadas')) V._FERRAMENTAS_CABECALHO = V._FERRAMENTAS_CABECALHO.concat('v3d-camadas');
    /* camada selecionada no 3D recebe os itens novos criados no 3D */
    const orig = V._layerIdParaNovosItens;
    if (typeof orig === 'function') {
      V._layerIdParaNovosItens = function () {
        const id = this._camadaAtiva3D, map = this._map;
        if (id && map && (map.layers || []).some((l) => l.id === id && !l.bloqueada)) return id;
        return orig.apply(this, arguments);
      };
    }
    /* botão no cabeçalho + reabrir se estava aberta da última vez (estado só do 3D) */
    const mount = V.mount;
    V.mount = async function () {
      fechar(false); this._camadaAtiva3D = null;
      const r = await mount.apply(this, arguments);
      try {
        const c = this._container, bar = this._v3dTopbar || c, ref = (bar && bar.querySelector('#v3d-subsolo')) || document.getElementById('v3d-subsolo');
        if (ref && !document.getElementById('v3d-camadas')) {
          const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn sm v3d-btn-ferr'; b.id = 'v3d-camadas';
          b.title = 'Camadas: mostrar/ocultar e bloquear camadas direto no 3D (janela com estado próprio, separada da do 2D)'; b.textContent = '🗂️ Camadas';
          ref.insertAdjacentElement('afterend', b);
        }
        ligarSinc();   /* [295ª] visibilidade recíproca com o 2D */
        if (await getS('v3dCamadasAberta', false)) abrir();
      } catch (e) { console.warn('[Camadas3D]', e); }
      return r;
    };
    const unmount = V.unmount;
    V.unmount = function () { fechar(false); desligarSinc(); return unmount.apply(this, arguments); };
    document.addEventListener('click', (e) => {
      const b = e.target && e.target.closest && e.target.closest('#v3d-camadas'); if (!b) return;
      e.stopPropagation(); alternar();
    }, true);
    return true;
  }

  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 200); setTimeout(() => clearInterval(t), 20000); }

  /* [359ª] Pedido: "deve ter uma opção, nas 'configurações 3D', para que o que for exibido/ocultado no 'Camadas' (do 'Ver em 3D') corresponda
     ao 'Camadas' (do mapa 2D). É como ser botões espelho [...] Verifique se está opção já existe, nas 'configurações 3D'." — a visibilidade e o
     bloqueio sempre foram os MESMOS (são dados do mapa: ocultar de um lado oculta do outro); o "atada ao 2D" (camada ativa, aba, pastas abertas)
     existia só dentro da própria janela Camadas do 3D. Agora o mesmo interruptor fica também nas ⚙️ Configurações 3D (seção "🗂️ Camadas"). */
  function secaoConfig359() {
    document.querySelectorAll('.mapconfig-sheet:not(.mapconfig-sheet--2d)').forEach((sh) => {
      if (sh.closest('.docapp-root') || sh.querySelector('#mc-camadas359')) return;   /* (opc.atada já lido do banco ao carregar — logo abaixo) */
      const d = document.createElement('div'); d.className = 'mapconfig-section'; d.id = 'mc-camadas359';
      d.innerHTML = '<h4>🗂️ Camadas do Ver em 3D ⇄ mapa 2D</h4><label class="check-opt" style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" id="mc-camadas359-atada"' + (opc.atada ? ' checked' : '') + '><span><span class="t">Espelhar as Camadas do 3D com as do 2D (padrão: ligado)</span><span class="d" style="display:block;opacity:.75;font-size:11.5px">Ligado: os dois "Camadas" mexem no mesmo estado — mostrar/ocultar, travar, a camada ativa, a aba e as pastas abertas são os mesmos no 2D e no 3D. Desligado: o 3D guarda a sua camada ativa, aba e pastas; mostrar/ocultar e travar continuam valendo para os dois (são dados do mapa).</span></span></label>';
      const secs = sh.querySelectorAll('.mapconfig-section'); const ref = secs[2] || secs[secs.length - 1]; if (ref) ref.parentNode.insertBefore(d, ref.nextSibling); else sh.appendChild(d);
      d.querySelector('input').addEventListener('change', (e) => { opc.atada = !!e.target.checked; setS('v3dCamadasAtada', opc.atada); try { if (painel) { const ca = painel.querySelector('#c3d-atada'); if (ca) ca.checked = opc.atada; render(); } } catch (er) { /* ignora */ } });
    });
  }
  getS('v3dCamadasAtada', true).then((v) => { if (!painel) opc.atada = v !== false; });
  setInterval(() => { try { secaoConfig359(); } catch (e) { /* ignora */ } }, 400);
  window.Camadas3D = { abrir, fechar, alternar, render, sincronizar, get aberta() { return !!painel; } };
})();
