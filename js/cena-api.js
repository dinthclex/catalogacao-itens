/* js/cena-api.js
 * [216ª] NOVO — "Todos os objetos no app devem ser scriptáveis, ou seja,
 * deve ser possível acessar/alterar as propriedades, adicionar/remover
 * eventos de mouse, tecla, animação, scripts, valores, todas as
 * propriedades, por meio de scripts." (pedido verbatim)
 *
 * Uma porta de entrada ÚNICA (`Cena`) para QUALQUER entidade do mapa —
 * objetos, paredes, portas, janelas, textos, medidas, traços, fotos, pins,
 * camadas e qualquer outra coleção com `id` — sem lista fixa de campos:
 *
 *   const p = Cena.objeto('Pilar 1');      // por nome OU id
 *   p.x += 0.5;                            // qualquer propriedade (Proxy)
 *   p.set('modular.andares', 12);          // caminho com pontos
 *   p.camada = 'Estrutura';                // nome ou id da camada
 *   const fim = p.on('click', (ev) => p.ocultar());   // mouse 2D e 3D
 *   p.on('tecla', (ev) => { if (ev.key === 'ArrowUp') p.y -= 0.1; });
 *   p.on('quadro', (dt) => { p.angulo += 30 * dt; });  // animação livre
 *   p.animar({ x: 5, altura: 3 }, 800, { vaiVolta: true, repetir: 2 });
 *   const s = p.adicionarScript('function Start(){ falar("oi") }');
 *   p.removerScript(s.id); fim();          // remove o evento
 *
 * Também: `UI.clicar('#id')`, `UI.valor('#id', v)`, `UI.marcar('#id', b)`
 * dão acesso por script a QUALQUER controle da interface — é a forma que o
 * título personalizado (js/titulo-script.js) mostra quando o controle não
 * corresponde a uma propriedade de objeto.
 *
 * Eventos são de execução (não vão pro mapa salvo); scripts e gatilhos
 * (`adicionarScript`/`adicionarGatilho`) usam o sistema de Componentes já
 * existente (js/components.js) e por isso SÃO salvos com o mapa.
 */
(function () {
  'use strict';

  /* [216ª] coleções com "kind" conhecido (o resto é descoberto sozinho) */
  const KINDS = { objects: 'objeto', walls: 'parede', portas: 'porta', janelas: 'janela', textos: 'texto', medidas2d: 'medida', tracos2d: 'traco', fotos: 'foto', layers: 'camada', pontos: 'ponto', points: 'ponto' };
  const ALIAS_EV = { clique: 'click', clicar: 'click', duploclique: 'dblclick', 'duplo-clique': 'dblclick', menu: 'contextmenu', hover: 'mouseenter', entrar: 'mouseenter', mouseover: 'mouseenter', sair: 'mouseleave', mouseout: 'mouseleave', keydown: 'tecla', teclado: 'tecla', keyup: 'teclasolta', update: 'quadro', frame: 'quadro', animacao: 'quadro', animation: 'quadro', proximidade: 'aproximar', proximityenter: 'aproximar', proximityexit: 'afastar', change: 'mudou', mudanca: 'mudou' };
  const ALIAS_PROP = { visivel: 'visibility', visible: 'visibility', nomeCamada: 'camada' };
  const normEv = (e) => { const k = String(e || '').toLowerCase(); return ALIAS_EV[k] || k; };

  /* registro de ouvintes por ID (não pela referência: o mapa pode ser
     recarregado/clonado e os objetos trocados — o evento continua valendo):
     id -> Map(evento -> Set(fn)); evento -> Set(id) */
  const porRef = new Map();
  const porEvento = new Map();
  const opcsOuvinte = new WeakMap();
  const dentro = new Set();
  const K = (ref) => (ref && ref.id != null ? String(ref.id) : null);
  const cacheRes = new Map();
  /* id -> referência ATUAL no mapa aberto (cache validado pela posição no array) */
  function resolver(id) {
    const map = mapaAtual(); if (!map) return null;
    const c = cacheRes.get(id);
    if (c && c.map === map && map[c.col] && map[c.col][c.i] === c.ref && String(c.ref.id) === id) return c.ref;
    for (const k of colecoes(map)) { const i = map[k].findIndex((x) => x && x.id != null && String(x.id) === id); if (i >= 0) { cacheRes.set(id, { map, col: k, i, ref: map[k][i] }); return map[k][i]; } }
    cacheRes.delete(id); return null;
  }

  const ehEntidade = (x) => x && typeof x === 'object' && !Array.isArray(x) && x.id != null;

  function mapaAtual() {
    const V = window.View3D, M = window.MapView;
    const v3dVivo = V && V._map && V._engine && V._container && V._container.isConnected;
    if (v3dVivo) return V._map;
    return (M && M._map) || (V && V._map) || null;
  }

  function colecoes(map) {
    if (!map) return [];
    const out = [];
    Object.keys(map).forEach((k) => { const arr = map[k]; if (Array.isArray(arr) && arr.length && arr.some(ehEntidade)) out.push(k); });
    return out;
  }

  function lerCaminho(o, caminho) {
    return String(caminho).split('.').reduce((a, k) => (a == null ? undefined : a[k]), o);
  }
  function escreverCaminho(o, caminho, v) {
    const ps = String(caminho).split('.'); let a = o;
    for (let i = 0; i < ps.length - 1; i++) { if (a[ps[i]] == null || typeof a[ps[i]] !== 'object') a[ps[i]] = {}; a = a[ps[i]]; }
    a[ps[ps.length - 1]] = v;
  }

  /* -------- persistência e redesenho (agrupados por quadro) -------- */
  const sujos = new Map();
  let tSalvar = 0;
  function mudou(ref, map, prop) {
    if (!ref || !map) return;
    sujos.set(ref, map);
    try { if (window.AutomationManager && AutomationManager._agendarRefresh3DLive) AutomationManager._agendarRefresh3DLive(map, ref); } catch (e) { /* ignora */ }
    disparar(ref, 'mudou', { prop });
    clearTimeout(tSalvar);
    tSalvar = setTimeout(() => {
      const mapas = new Set(sujos.values()); sujos.clear();
      mapas.forEach((m) => {
        try { if (window.Mapping && Mapping.recalcBounds) Mapping.recalcBounds(m); } catch (e) { /* ignora */ }
        try {
          if (window.MapView && MapView._map === m && MapView._saveMap) MapView._saveMap('script', { silencioso: true });
          else if (window.DB && DB.saveMap) DB.saveMap(m);
        } catch (e) { /* ignora */ }
      });
    }, 500);
  }

  /* ------------------------- eventos ------------------------- */
  function on(ref, evento, fn, opc) {
    if (!ref || typeof fn !== 'function') return () => {};
    const ev = normEv(evento), id = K(ref); if (id == null) return () => {};
    let m = porRef.get(id); if (!m) { m = new Map(); porRef.set(id, m); }
    if (!m.has(ev)) m.set(ev, new Set());
    m.get(ev).add(fn);
    if (opc) opcsOuvinte.set(fn, opc);
    if (!porEvento.has(ev)) porEvento.set(ev, new Set());
    porEvento.get(ev).add(id);
    if (ev === 'quadro' || ev === 'aproximar' || ev === 'afastar') garantirLaco();
    return () => off(ref, ev, fn);
  }
  function off(ref, evento, fn) {
    const id = K(ref); const m = porRef.get(id); if (!m) return false;
    const evs = evento ? [normEv(evento)] : [...m.keys()];
    let tirou = false;
    evs.forEach((ev) => {
      const s = m.get(ev); if (!s) return;
      if (fn) tirou = s.delete(fn) || tirou; else { tirou = tirou || s.size > 0; s.clear(); }
      if (!s.size) { m.delete(ev); const r = porEvento.get(ev); if (r) r.delete(id); }
    });
    return tirou;
  }
  function disparar(ref, evento, dados) {
    const m = porRef.get(K(ref)); if (!m) return false;
    const s = m.get(normEv(evento)); if (!s || !s.size) return false;
    let consumiu = false;
    Array.from(s).forEach((fn) => {
      try { if (fn.call(envolver(ref), dados || {}) === true) consumiu = true; } catch (err) { console.error('[Cena] erro no evento "' + evento + '":', err); }
    });
    return consumiu;
  }
  const temOuvintes = (ev) => { const r = porEvento.get(normEv(ev)); return !!(r && r.size); };

  function acharPorId(map, id) {
    if (!map || id == null) return null;
    for (const k of colecoes(map)) { const r = map[k].find((x) => x && x.id != null && String(x.id) === String(id)); if (r) return { ref: r, colecao: k }; }
    return null;
  }

  /* teclado: entrega pra TODO objeto com ouvinte (menos quando digitando) */
  const digitando = (t) => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
  document.addEventListener('keydown', (e) => {
    if (!temOuvintes('tecla') || digitando(e.target)) return;
    Array.from(porEvento.get('tecla')).map(resolver).filter(Boolean).forEach((ref) => disparar(ref, 'tecla', { key: e.key, code: e.code, shift: e.shiftKey, ctrl: e.ctrlKey, alt: e.altKey, evento: e }));
  });
  document.addEventListener('keyup', (e) => {
    if (!temOuvintes('teclasolta') || digitando(e.target)) return;
    Array.from(porEvento.get('teclasolta')).map(resolver).filter(Boolean).forEach((ref) => disparar(ref, 'teclasolta', { key: e.key, code: e.code, evento: e }));
  });

  /* laço único de animação: 'quadro', animar() e proximidade */
  const animacoes = new Set();
  let laco = false, tAnt = 0;
  function garantirLaco() {
    if (laco) return; laco = true; tAnt = performance.now();
    const passo = (t) => {
      const dt = Math.min(0.1, Math.max(0, (t - tAnt) / 1000)); tAnt = t;
      if (temOuvintes('quadro')) Array.from(porEvento.get('quadro')).map(resolver).filter(Boolean).forEach((ref) => disparar(ref, 'quadro', dt));
      animacoes.forEach((a) => a.passo(t));
      proximidade();
      if (temOuvintes('quadro') || animacoes.size || temOuvintes('aproximar') || temOuvintes('afastar')) requestAnimationFrame(passo);
      else laco = false;
    };
    requestAnimationFrame(passo);
  }
  function centro(ref) {
    if (Number.isFinite(ref.x) && Number.isFinite(ref.y)) return [ref.x, ref.y];
    if (Number.isFinite(ref.x1)) return [(ref.x1 + ref.x2) / 2, (ref.y1 + ref.y2) / 2];
    return null;
  }
  function proximidade() {
    if (!temOuvintes('aproximar') && !temOuvintes('afastar')) return;
    const V = window.View3D; const cam = V && V._camera; if (!cam || !V._engine) return;
    const ids = new Set([...(porEvento.get('aproximar') || []), ...(porEvento.get('afastar') || [])]);
    ids.forEach((id) => {
      const ref = resolver(id); if (!ref) return;
      const c = centro(ref); if (!c) return;
      let raio = 1.5; const m = porRef.get(id);
      ['aproximar', 'afastar'].forEach((ev) => { const s = m && m.get(ev); if (s) s.forEach((fn) => { const o = opcsOuvinte.get(fn); if (o && o.raio > 0) raio = o.raio; }); });
      const d = Math.hypot(c[0] - cam.x, c[1] - cam.z);
      if (d <= raio && !dentro.has(id)) { dentro.add(id); disparar(ref, 'aproximar', { distancia: d }); }
      else if (d > raio && dentro.has(id)) { dentro.delete(id); disparar(ref, 'afastar', { distancia: d }); }
    });
  }

  const EASING = {
    linear: (k) => k,
    suave: (k) => k * k * (3 - 2 * k),
    entrada: (k) => k * k,
    saida: (k) => 1 - (1 - k) * (1 - k),
  };
  function animar(ref, map, alvo, ms, opc) {
    opc = opc || {};
    const dur = Math.max(1, Number(ms) || 800);
    const ease = typeof opc.easing === 'function' ? opc.easing : (EASING[opc.easing] || EASING.suave);
    const ini = {}; Object.keys(alvo || {}).forEach((k) => { const v = lerCaminho(ref, ALIAS_PROP[k] || k); if (Number.isFinite(v) && Number.isFinite(alvo[k])) ini[k] = v; });
    let t0 = null, volta = 0; const rep = opc.repetir === true ? Infinity : (Number(opc.repetir) || 0);
    let resolver; const prom = new Promise((ok) => { resolver = ok; });
    const a = {
      passo(t) {
        if (t0 == null) t0 = t;
        let k = Math.min(1, (t - t0) / dur);
        const ida = !opc.vaiVolta || volta % 2 === 0;
        const e = ease(ida ? k : 1 - k);
        Object.keys(ini).forEach((p) => escreverCaminho(ref, ALIAS_PROP[p] || p, ini[p] + (alvo[p] - ini[p]) * e));
        mudou(ref, map, '*');
        if (k >= 1) {
          volta++;
          if (volta < (rep + 1) * (opc.vaiVolta ? 2 : 1)) { t0 = t; return; }
          animacoes.delete(a); resolver(true); if (typeof opc.fim === 'function') try { opc.fim(); } catch (_) { /* ignora */ }
        }
      },
      parar() { animacoes.delete(a); resolver(false); },
      then(f, r) { return prom.then(f, r); },
    };
    animacoes.add(a); garantirLaco();
    return a;
  }

  /* ------------------------- entidade ------------------------- */
  class EntidadeScript {
    constructor(ref, map, colecao) { this._rr = ref; this._mm = map; this._c = colecao; this._id = K(ref); }
    /* referência ATUAL (o mapa pode ter sido recarregado e o objeto trocado por uma cópia) */
    get _r() { const r = this._id != null ? resolver(this._id) : null; if (r) { this._rr = r; this._mm = mapaAtual(); } return this._rr; }
    get _m() { return this._r ? this._mm : this._mm; }
    get ref() { return this._r; }
    get mapa() { return this._m; }
    get colecao() { return this._c; }
    get kind() { return KINDS[this._c] || this._c; }
    get camada() {
      const L = (this._m.layers || []).find((l) => l.id === this._r.layerId);
      return L ? (L.nome || L.name || L.id) : null;
    }
    set camada(v) {
      const L = (this._m.layers || []).find((l) => l.id === v || l.nome === v || l.name === v);
      if (!L) { console.warn('[Cena] camada não encontrada:', v); return; }
      this._r.layerId = L.id; mudou(this._r, this._m, 'layerId');
    }
    get(caminho) { return lerCaminho(this._r, ALIAS_PROP[caminho] || caminho); }
    set(caminho, valor) {
      if (caminho && typeof caminho === 'object') { Object.keys(caminho).forEach((k) => this.set(k, caminho[k])); return this; }
      if (caminho === 'camada') { this.camada = valor; return this; }
      escreverCaminho(this._r, ALIAS_PROP[caminho] || caminho, valor); mudou(this._r, this._m, caminho); return this;
    }
    props() { return Object.keys(this._r); }
    toJSON() { return JSON.parse(JSON.stringify(this._r)); }
    /* eventos */
    on(ev, fn, opc) { return on(this._r, ev, fn, opc); }
    off(ev, fn) { return off(this._r, ev, fn); }
    once(ev, fn, opc) { const self = this; const w = function (d) { off(self._r, ev, w); return fn.call(this, d); }; return on(this._r, ev, w, opc); }
    emitir(ev, dados) { return disparar(this._r, ev, dados); }
    eventos() { const m = porRef.get(K(this._r)); const o = {}; if (m) m.forEach((s, k) => { o[k] = s.size; }); return o; }
    aoClicar(fn) { return this.on('click', fn); }
    aoTeclar(fn) { return this.on('tecla', fn); }
    aCadaQuadro(fn) { return this.on('quadro', fn); }
    /* animação e atalhos */
    animar(alvo, ms, opc) { return animar(this._r, this._m, alvo, ms, opc); }
    mover(dx = 0, dy = 0) { if (Number.isFinite(this._r.x)) { this._r.x += dx; this._r.y += dy; } else if (Number.isFinite(this._r.x1)) { this._r.x1 += dx; this._r.x2 += dx; this._r.y1 += dy; this._r.y2 += dy; } mudou(this._r, this._m, 'x'); return this; }
    posicionar(x, y) { const c = centro(this._r); if (c) this.mover(x - c[0], y - c[1]); return this; }
    girar(graus) { const k = 'rotacao' in this._r ? 'rotacao' : 'angulo'; this._r[k] = (Number(this._r[k]) || 0) + Number(graus || 0); mudou(this._r, this._m, k); return this; }
    mostrar() { return this.set('visibility', true); }
    ocultar() { return this.set('visibility', false); }
    /* scripts e gatilhos (Componentes, salvos com o mapa) */
    scripts() { return (window.Components ? Components.getScriptComponents(this._r) : []).map((c) => ({ id: c.id, ativo: c.enabled !== false, codigo: c.code })); }
    adicionarScript(codigo) { if (!window.Components) return null; const c = Components.addComponent(this._r, 'Script', { code: String(codigo || '') }); mudou(this._r, this._m, 'components'); return c; }
    removerScript(id) { if (!window.Components) return false; const ok = Components.removeComponent(this._r, id); if (ok) mudou(this._r, this._m, 'components'); return ok; }
    ativarScript(id, ativo = true) { const c = (this._r.components || []).find((x) => x.id === id); if (!c) return false; c.enabled = !!ativo; mudou(this._r, this._m, 'components'); return true; }
    adicionarGatilho(evento, scriptId, metodo, opc) {
      if (!window.Components) return null;
      let t = Components.getEventTriggerComponents(this._r)[0];
      if (!t) t = Components.addComponent(this._r, 'EventTrigger');
      const mapa = { click: 'onClick', dblclick: 'onDoubleClick', aproximar: 'onProximityEnter', afastar: 'onProximityExit', quadro: 'onUpdate', inicio: 'onStart' };
      const ev = { event: mapa[normEv(evento)] || evento, actions: [{ targetComponentId: scriptId, method: metodo || 'Start', args: [] }] };
      if (opc && opc.raio) ev.radius = opc.raio;
      t.events.push(ev); mudou(this._r, this._m, 'components'); return ev;
    }
    removerGatilho(evento) {
      const mapa = { click: 'onClick', dblclick: 'onDoubleClick', aproximar: 'onProximityEnter', afastar: 'onProximityExit', quadro: 'onUpdate', inicio: 'onStart' };
      const nome = mapa[normEv(evento)] || evento; let n = 0;
      (window.Components ? Components.getEventTriggerComponents(this._r) : []).forEach((t) => { const a = t.events.length; t.events = t.events.filter((e) => e.event !== nome); n += a - t.events.length; });
      if (n) mudou(this._r, this._m, 'components'); return n;
    }
    filhos() { return Cena.todos().filter((e) => e.ref.paiId === this._r.id); }
    pai() { return this._r.paiId ? Cena.objeto(this._r.paiId) : null; }
    remover() {
      off(this._r);
      const arr = this._m[this._c]; const i = arr ? arr.indexOf(this._r) : -1;
      if (i < 0) return false;
      arr.splice(i, 1); mudou(this._r, this._m, 'removido');
      try { if (window.View3D && View3D._map === this._m && View3D._afterMapMutated) View3D._afterMapMutated(); } catch (e) { /* ignora */ }
      return true;
    }
  }

  const cacheProxy = new WeakMap();
  function envolver(ref, map, colecao) {
    if (!ref) return null;
    const c = cacheProxy.get(ref); if (c) return c;
    if (!map || !colecao) { map = map || mapaAtual(); const a = acharPorId(map, ref.id); colecao = colecao || (a && a.colecao) || 'objects'; }
    const ent = new EntidadeScript(ref, map, colecao);
    const px = new Proxy(ent, {
      get(t, p) {
        if (typeof p === 'symbol' || p in t) { const v = t[p]; return typeof v === 'function' ? v.bind(px) : v; }
        return t._r[ALIAS_PROP[p] || p];
      },
      set(t, p, v) {
        if (p === 'camada') { t.camada = v; return true; }
        if (typeof p === 'string' && p[0] === '_') { t[p] = v; return true; }
        t._r[ALIAS_PROP[p] || p] = v; mudou(t._r, t._m, p); return true;
      },
      has(t, p) { return p in t || p in t._r; },
      ownKeys(t) { return Reflect.ownKeys(t._r); },
      getOwnPropertyDescriptor(t, p) { const d = Reflect.getOwnPropertyDescriptor(t._r, p); if (d) d.configurable = true; return d; },
    });
    cacheProxy.set(ref, px);
    return px;
  }

  /* ------------------------- fachada ------------------------- */
  const Cena = {
    get mapa() { return mapaAtual(); },
    colecoes() { return colecoes(mapaAtual()); },
    /** todas as entidades (opcionalmente só de um tipo/coleção ou filtradas por função) */
    todos(filtro) {
      const map = mapaAtual(); const out = [];
      colecoes(map).forEach((k) => {
        if (typeof filtro === 'string' && filtro !== k && filtro !== KINDS[k]) return;
        map[k].forEach((r) => { if (ehEntidade(r)) out.push(envolver(r, map, k)); });
      });
      return typeof filtro === 'function' ? out.filter(filtro) : out;
    },
    /** UMA entidade por nome, id ou referência (o próprio objeto do mapa) */
    objeto(chave) {
      const map = mapaAtual(); if (!map || chave == null) return null;
      if (typeof chave === 'object') { const a = acharPorId(map, chave.id); return a ? envolver(a.ref, map, a.colecao) : null; }
      for (const k of colecoes(map)) {
        const r = map[k].find((x) => x && ((x.id != null && String(x.id) === String(chave)) || x.nome === chave || x.name === chave));
        if (r) return envolver(r, map, k);
      }
      return null;
    },
    porTipo(tipo) { return this.todos((e) => e.ref.tipo === tipo); },
    /** cria um objeto de catálogo (mesmo caminho da paleta) */
    criar(tipo, x, y, props) {
      const map = mapaAtual(); if (!map || !window.Mapping) return null;
      const o = Mapping.addObject(map, x || 0, y || 0, tipo, props || {});
      if (!o) return null;
      mudou(o, map, 'criado');
      try { if (window.View3D && View3D._map === map && View3D._afterMapMutated) View3D._afterMapMutated(); } catch (e) { /* ignora */ }
      return envolver(o, map, 'objects');
    },
    on(chave, ev, fn, opc) { const e = this.objeto(chave); return e ? e.on(ev, fn, opc) : () => {}; },
    off(chave, ev, fn) { const e = this.objeto(chave); return e ? e.off(ev, fn) : false; },
    /* ganchos usados por mapview.js / view3d.js */
    _disparar(ref, ev, dados) { return disparar(ref, ev, dados); },
    _dispararPorId(map, id, ev, dados) { const a = acharPorId(map, id); return a ? disparar(a.ref, ev, dados) : false; },
    _temOuvintes: temOuvintes,
    _hover2D(map, antes, depois) {
      const ia = antes && antes.id, id = depois && depois.id;
      if (ia === id) return;
      if (ia != null && temOuvintes('mouseleave')) this._dispararPorId(map, ia, 'mouseleave', { origem: '2d' });
      if (id != null && temOuvintes('mouseenter')) this._dispararPorId(map, id, 'mouseenter', { origem: '2d' });
    },
    /** [221ª] pendência: "mouseenter/mouseleave no 3D" — o alvo é o que está sob a mira (centro da tela, o mesmo raio do clique no 3D).
     *  Chamado ~10×/s pelo gancho em View3D._update (só quando algum script ouve esses eventos). */
    _hover3D(map, idDepois, dados) {
      const ia = this._hover3DId; if (ia === idDepois) return;
      this._hover3DId = idDepois;
      if (ia != null && temOuvintes('mouseleave')) this._dispararPorId(map, ia, 'mouseleave', Object.assign({ origem: '3d' }, dados || {}));
      if (idDepois != null && temOuvintes('mouseenter')) this._dispararPorId(map, idDepois, 'mouseenter', Object.assign({ origem: '3d' }, dados || {}));
    },
    _envolver: envolver,
    EASING,
  };
  /* [221ª] gancho do hover 3D (sem mexer no laço do view3d.js) */
  (function ganchoHover3D() {
    const V = window.View3D; if (!V) { document.addEventListener('DOMContentLoaded', ganchoHover3D); return; }
    if (V._cenaHover3D) return; V._cenaHover3D = true;
    const u0 = V._update;
    V._update = function (delta) {
      const r = u0.apply(this, arguments);
      try {
        if (!temOuvintes('mouseenter') && !temOuvintes('mouseleave')) { Cena._hover3DId = null; return r; }
        const agora = performance.now(); if (agora - (this._cenaHoverT || 0) < 100) return r; this._cenaHoverT = agora;
        const eng = this._engine, map = this._map; if (!eng || !eng.hoverPick || !map) return r;
        const hit = eng.hoverPick(this._camera), ref = hit && hit.type !== 'floor' ? (hit.ref || null) : null;
        Cena._hover3D(map, ref && ref.id != null ? ref.id : null, hit && hit.point ? { ponto: { x: hit.point.x, y: hit.point.y, z: hit.point.z } } : null);
      } catch (e) { /* o hover nunca derruba o quadro */ }
      return r;
    };
  })();

  /* UI: qualquer controle da interface por script */
  const el = (s) => (typeof s === 'string' ? document.querySelector(s) : s);
  const UI = {
    el,
    clicar(s) { const e = el(s); if (!e) return false; e.click(); return true; },
    valor(s, v) {
      const e = el(s); if (!e) return undefined;
      if (arguments.length < 2) return e.type === 'checkbox' ? e.checked : e.value;
      if (e.type === 'checkbox') e.checked = !!v; else e.value = v;
      e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true }));
      return true;
    },
    marcar(s, b = true) { return UI.valor(s, !!b); },
  };

  window.Cena = Cena;
  window.Scene = Cena;
  window.UI = window.UI || UI;
})();
