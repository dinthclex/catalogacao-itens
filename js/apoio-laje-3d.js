/* =====================================================================================================================
 * js/apoio-laje-3d.js — [314ª rodada, 31/10/2026] ALINHAMENTO AUTOMÁTICO AO PISO NO 3D (window.ApoioLaje3D).
 *
 * Pedido verbatim (314ª): "Sobre o 'apoio na laje', essa puxada que dá quando objetos ficam dentro da laje/piso deve ser configurável. Se
 * desligada, fica exatamente com os valores configurados no Y global e Y local. Ligada, então, a puxada ocorre, mas também os valores nos
 * campos do objetos devem ficar de acordo (conforme a puxada). Um prompt que tem esta ideia: 'prompt-IA objetos dentro do piso.txt'."
 * Do arquivo 'prompt-IA objetos dentro do piso.txt' (enviado depois): "quando um objeto for movido e intersectar o chão/piso, o sistema deve
 * puxá-lo automaticamente para cima, garantindo que sua base fique perfeitamente apoiada sobre a superfície do piso. [...] switch/checkbox
 * principal [...] dropdown [...] 'Aplicar a Todos os Objetos' / 'Aplicar Apenas a Objetos Selecionados' [...] Não atrele o script ao objeto
 * do piso. Centralize a lógica no gerenciador global do mapa. Use o cálculo de Bounding Box do Three.js (THREE.Box3().setFromObject(objeto))
 * para descobrir a altura real da base do objeto [...] Utilize o Tween.js para fazer uma transição suave (animação de 'puxada')".
 *
 * COMO FUNCIONA (só com Configurações 2D › 🗺️ Mapa 2D › "Apoio na laje (alinhamento automático ao piso)" LIGADO — padrão desligado):
 *  • Gerenciador global (não fica no objeto piso): um laço leve (a cada 200 ms, só com o 3D aberto) compara a "assinatura" de cada objeto
 *    (x, y, elevação, andar, altura). O objeto que mudou e ficou parado 350 ms = "soltou" (arraste 3D, painel, 2D, script) → verificar(obj).
 *    Ao montar a cena, uma passada completa (verificarTudo) nos objetos que estão sobre alguma laje/piso.
 *  • verificar(obj): mede a base REAL da malha (new THREE.Box3().setFromObject(nó do objeto)).min.y; para cada laje/piso (tipo 'piso' ou
 *    'laje', espessura ≥ 3 cm) sob o objeto, se a base caiu dentro da espessura (ou até 15 cm abaixo) e o objeto passa do topo (o que fica
 *    pendurado embaixo, como luminária, não sobe), sobe até o topo: Δ = topo da laje − base.
 *  • Modo (MapConfig.apoioLajeModo): 'todos' ou 'lista' (IDs, tipos ou #tags — Mapping.elegivelApoioLaje).
 *  • A elevação gravada passa a ser a puxada (campos Y local/Y global mostram o novo valor), no mapa do 3D e no do 2D, e o que está apoiado
 *    automaticamente em cima (_elevAuto) sobe junto (até 3 níveis). Com "Puxada suave" (apoioLajeAnimar, padrão sim) o nó sobe com TWEEN
 *    (js/lib/tweenengine.js, mesma sintaxe da Tween.js; Easing.Quadratic.Out, 450 ms) e, no fim, o objeto é refeito na posição gravada.
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const NAO = /^(piso|laje|escada|parede|forro|teto|telhado|telha|cobertura|rampa|terreno|via-|calcada|gramado|agua|lago)/;
  const PARADO_MS = 350, DUR = 450;
  const st = { map: null, sig: new Map(), pend: new Map(), tw: new Map(), salvar: 0, inicial: 0, n: 0 };
  const cfg = () => { try { return (window.MapConfig && MapConfig._cache) || {}; } catch (e) { return {}; } };
  const ligado = () => !!(window.Mapping && Mapping.apoioLajeLigado && Mapping.apoioLajeLigado());
  const engine = () => { const V = window.View3D, e = V && V._engine; return e && e.mapData && e._group && e.THREE ? e : null; };
  function ativo3D() { return ligado() && !!engine(); }
  const elegivel = (o) => !!o && !NAO.test(String(o.tipo || '')) && o.forma !== 'imagem' && (!window.Mapping || !Mapping.elegivelApoioLaje || Mapping.elegivelApoioLaje(o));
  const assinatura = (o) => (+o.x || 0).toFixed(3) + '|' + (+o.y || 0).toFixed(3) + '|' + (+o.elevacao || 0).toFixed(4) + '|' + (+o.piso || 0) + '|' + (+o.altura || 0).toFixed(3) + '|' + (o.rotacao || 0);
  function lajes(map) {
    const H = +map.alturaPiso || 2.8, out = [];
    (map.objects || []).forEach((s) => { if (!s || (s.tipo !== 'piso' && s.tipo !== 'laje') || s.forma === 'imagem') return; const alt = +s.altura || 0; if (alt < 0.03) return; const y0 = (+s.piso || 0) * H + (+s.elevacao || 0); out.push({ s, y0, y1: y0 + alt }); });
    return out;
  }
  /** o nó de topo do objeto na cena (o mesmo que o refazer incremental troca) */
  function noDe(e, o) {
    const gr = e._group, ch = gr.children;
    /* sobe enquanto o pai só tem peças DESTE objeto (um lote agrupado com vários objetos não é puxado inteiro) */
    const soDele = (n) => { let ok = true; n.traverse((x) => { const pk = ok && x.userData && x.userData.pick; if (pk && pk.ref && pk.ref !== o) ok = false; }); return ok; };
    const sobe = (n) => { while (n && n.parent && n.parent !== gr && (n.parent.children.length < 2 || soDele(n.parent))) n = n.parent; return n; };
    for (let i = 0; i < ch.length; i++) { const u = ch[i].userData || {}, pk = u.pick; if ((pk && (pk.ref === o || (pk.type === 'object' && pk.id === o.id))) || u.objRef === o) return ch[i]; }
    const pm = e._pickMeshes || [];   /* a malha com o pick do objeto → sobe até o nó de topo */
    for (let i = 0; i < pm.length; i++) { const pk = pm[i].userData && pm[i].userData.pick; if (pk && (pk.ref === o || (pk.type === 'object' && pk.id === o.id && pk.ref == null))) { const n = sobe(pm[i]); if (n) return n; } }
    return null;
  }
  const dentro = (s, x, y) => { try { return Mapping.pointInObjectFootprint(s, x, y); } catch (e) { return false; } };
  /** quanto subir (m) — 0 se não está dentro de nenhuma laje */
  function medir(e, o, L) {
    const sob = L.filter((l) => dentro(l.s, o.x, o.y)); if (!sob.length) return { d: 0 };
    const no = noDe(e, o); if (!no) return { d: 0 };
    if (st.tw.has(o.id)) return { d: 0 };   /* subindo agora */
    let box; try { box = new e.THREE.Box3().setFromObject(no); } catch (er) { return { d: 0 }; }
    if (!isFinite(box.min.y) || !isFinite(box.max.y)) return { d: 0 };
    let d = 0;
    sob.forEach((l) => {
      if (box.min.y >= l.y1 - 0.005 || box.min.y < l.y0 - 0.15) return;   /* fora da espessura */
      if (box.max.y <= l.y1 + 0.02) return;   /* pendurado embaixo da laje */
      d = Math.max(d, l.y1 - box.min.y);
    });
    return { d: d >= 0.003 ? d : 0, no, box };
  }
  /** quem está apoiado automaticamente em cima de o (para subir junto) */
  function apoiados(map, o, topo) {
    return (map.objects || []).filter((p) => p && p !== o && p._elevAuto === true && (+p.piso || 0) === (+o.piso || 0) && Math.abs((+p.elevacao || 0) - topo) < 0.03 && dentro(o, p.x, p.y) && !NAO.test(String(p.tipo || '')));
  }
  function espelho2D(map, id) { const MV = window.MapView; return MV && MV._map && MV._map.id === map.id && MV._map !== map ? (MV._map.objects || []).find((x) => x && x.id === id) : null; }
  function subir(e, o, d, no) {
    const map = e.mapData, lista = [o];
    try { let fila = [o]; for (let n = 0; n < 3 && fila.length; n++) { const prox = []; fila.forEach((s) => apoiados(map, s, Mapping.objectTopHeight(s)).forEach((p) => { if (!lista.includes(p)) { lista.push(p); prox.push(p); } })); fila = prox; } } catch (er) { /* ignora */ }
    const animar = cfg().apoioLajeAnimar !== false && window.TWEEN && TWEEN.Tween;
    lista.forEach((p) => {
      p.elevacao = +((+p.elevacao || 0) + d).toFixed(6);
      const o2 = espelho2D(map, p.id); if (o2) o2.elevacao = p.elevacao;
      st.sig.set(p.id, assinatura(p)); st.pend.delete(p.id);
      const nd = p === o ? no : noDe(e, p);
      const refazer = () => { st.tw.delete(p.id); try { window.Mapping && Mapping.invalidarApoioLaje && Mapping.invalidarApoioLaje(); e.rebuildObjectIncremental(p); } catch (er) { /* ignora */ } };
      if (animar && nd) {
        const y0 = nd.position.y, alvo = { y: y0 };
        st.tw.set(p.id, true);
        new TWEEN.Tween(alvo).to({ y: y0 + d }, DUR).easing(TWEEN.Easing && TWEEN.Easing.Quadratic ? TWEEN.Easing.Quadratic.Out : (k) => k)
          .onUpdate(() => { nd.position.y = alvo.y; nd.updateMatrixWorld && nd.updateMatrixWorld(true); }).onComplete(refazer).onStop(refazer).start();
      } else refazer();
    });
    st.n += lista.length;
    try { window.MapView && (MapView._redrawDirty = true); } catch (er) { /* ignora */ }
    agendarGravar(map);
    return lista.length;
  }
  function agendarGravar(map) {
    clearTimeout(st.salvar);
    st.salvar = setTimeout(async () => {
      try {
        const MV = window.MapView;
        if (MV && MV._map && MV._map.id === map.id && MV._saveMap) await MV._saveMap('apoio na laje (alinhamento ao piso)');
        else if (window.DB && DB.saveMap) await DB.saveMap(map);
      } catch (er) { console.warn('[ApoioLaje3D] gravar:', er); }
    }, DUR + 250);
  }
  /** verifica um objeto (chamado quando ele "solta"); devolve quantos objetos subiram */
  function verificar(o, L) {
    const e = engine(); if (!e || !ligado() || !elegivel(o)) return 0;
    const m = medir(e, o, L || lajes(e.mapData)); if (!m.d) return 0;
    return subir(e, o, m.d, m.no);
  }
  /** passada completa (ao montar a cena e ao mudar o modo/lista) */
  function verificarTudo() {
    const e = engine(); if (!e || !ligado()) return 0;
    const L = lajes(e.mapData); if (!L.length) return 0;
    const H = +e.mapData.alturaPiso || 2.8; let n = 0;
    (e.mapData.objects || []).forEach((o) => {
      if (!elegivel(o)) return;
      const base = (+o.piso || 0) * H + (+o.elevacao || 0);
      if (!L.some((l) => base > l.y0 - 0.6 && base < l.y1 + 0.6)) return;   /* pré-filtro barato pelos dados */
      n += verificar(o, L);
    });
    return n;
  }
  function tick() {
    const e = engine();
    if (!e || !ligado()) { if (st.map) { st.map = null; st.sig.clear(); st.pend.clear(); } return; }
    const map = e.mapData, agora = performance.now();
    if (map !== st.map) { st.map = map; st.sig.clear(); st.pend.clear(); (map.objects || []).forEach((o) => { if (o && o.id != null) st.sig.set(o.id, assinatura(o)); }); clearTimeout(st.inicial); st.inicial = setTimeout(verificarTudo, 700); return; }
    const os = map.objects || [];
    for (let i = 0; i < os.length; i++) {
      const o = os[i]; if (!o || o.id == null) continue;
      const sg = assinatura(o), ant = st.sig.get(o.id);
      if (ant !== sg) { st.sig.set(o.id, sg); if (ant != null && elegivel(o)) st.pend.set(o.id, agora); }
    }
    if (!st.pend.size) return;
    let L = null;
    st.pend.forEach((t, id) => {
      if (agora - t < PARADO_MS) return;
      st.pend.delete(id);
      const o = os.find((x) => x && x.id === id); if (!o) return;
      if (!L) L = lajes(map);
      verificar(o, L);
    });
  }
  setInterval(() => { try { tick(); } catch (er) { /* ignora */ } }, 200);
  window.ApoioLaje3D = { ativo3D, verificar, verificarTudo, medir: (o) => { const e = engine(); return e ? medir(e, o, lajes(e.mapData)) : { d: 0 }; }, elegivel, _estado: st };
})();
