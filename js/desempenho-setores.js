/* =====================================================================================================================
 * js/desempenho-setores.js — [241ª rodada, 14/10/2026] DESEMPENHO POR SETOR — window.Desempenho.
 *
 * Pedido (campus completo do IF-UFRGS, 23.424 objetos, travando mesmo com 100 peças desenhadas):
 *   "Em vez do corte por distância percorrer todos os objetos carregados, deve fazer o corte por setores que estão dentro da frustum […]
 *    Por conta de cada luz que existir na cena encarecer cada pixel e a sombra ser uma passada extra de desenho. Deve aparecer como uma
 *    informação próxima das draw calls. Lógica do mapa inteiro: scripts, robôs, elétrica e esgoto rodam sobre todos os objetos do mapa, e
 *    não só sobre o setor carregado. Deve ser sobre o setor, não todos os objetos do mapa."
 *
 * MEDIDO ANTES (Chromium por software, câmera fora do campus, perfil de CPU): 16 s por quadro, quase tudo em LÓGICA que varre o mapa inteiro:
 *   • física dos objetos soltos (od-fisica.js): 11,2 s — para cada uma das 4.090 cadeiras do mapa (mesmo as de prédios cujo setor não está
 *     carregado) procurava as malhas varrendo a cena inteira (traverse dos ~19 mil nós), todo quadro;
 *   • telecom (od-telecom.js): 3,8 s — para cada nó de topo com "odTipo" procurava o objeto no mapa com find (23 mil) — e nem usava;
 *   • scripts: 5.000 scripts (tomadas, espelhos, PCs, interruptores, vasos, portas) com Update() a cada quadro no mapa inteiro.
 *
 * O QUE ESTE MÓDULO FAZ
 *   1. ÍNDICE objeto → nós da cena (Desempenho.nos/montado): refeito só quando a cena muda (nº de filhos ou nó removido), em vez de cada
 *      sistema varrer a cena para cada objeto.
 *   2. LÓGICA SÓ NO SETOR CARREGADO (Desempenho.logicaAtiva): uma entidade (objeto, porta, janela, parede, texto) cujo ponto cai num setor de
 *      renderização onde a câmera NÃO está fica parada — scripts (Start/Update), física, PCs, robôs. Com setores definidos ou com a
 *      setorização automática ligada (Configurações › 🧊 Setorização automática). Sem setor nenhum, tudo roda como antes.
 *      A lista dos scripts a rodar é refeita só quando os setores ativos mudam, o mapa muda de tamanho ou um script é editado (e a cada 2 s).
 *   3. GRADE ESPACIAL DE CLIQUE (Engine3D._candidatosPick): a mira e o clique testam só os itens das células que o raio atravessa
 *      (DDA numa grade de 8 m), não os 23 mil itens. Vale também para as peças assadas (que saíram do desenho — ver js/assador.js).
 *   4. LUZES E SOMBRAS NO RODAPÉ (Engine3D.getRenderInfo → luzes): luzes acesas na cena (cada uma encarece cada pixel dos materiais com luz),
 *      quantas fazem sombra e quantas passadas extras de desenho a sombra custou neste quadro (direcional/holofote = 1, pontual = 6), com
 *      as chamadas de desenho delas.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const D = { estat: { scripts: 0, scriptsTotal: 0, logicaParada: 0 } };
  const S = () => window.SpatialOcclusionVolumeEngine;
  const altPiso = (m) => (m && +m.alturaPiso) || 2.8;

  // ─────────────────────────── 1. índice objeto → nós de topo ───────────────────────────
  function refDoNo(top) {
    const u = top.userData; let r = u && u.pick && u.pick.ref; if (r) return r;
    if (top.traverse) top.traverse((x) => { if (!r && x.userData && x.userData.pick && x.userData.pick.ref) r = x.userData.pick.ref; });
    return r || null;
  }
  function indice(eng) {
    const g = eng && eng._group; if (!g) return null; const sig = g.children.length; let I = eng._ix;
    if (I && I.g === g && I.sig === sig && !I.sujo) return I;
    const mapa = new Map(), porId = new Map(); const fs = g.children;
    for (let i = 0; i < fs.length; i++) { const top = fs[i], r = refDoNo(top); if (!r) continue; let L = mapa.get(r); if (!L) { L = []; mapa.set(r, L); } L.push(top); if (r.id != null) porId.set(r.id, L); }
    I = eng._ix = { g, sig, mapa, porId, sujo: false }; return I;
  }
  /** Nós de topo do objeto na cena (vazio = não montado: setor fora, camada oculta…). */
  function nos(eng, o) {
    const I = indice(eng); if (!I || !o) return []; let L = I.mapa.get(o) || (o.id != null && I.porId.get(o.id)) || [];
    if (L.length && L.some((n) => n.parent !== I.g)) { I.sujo = true; const J = indice(eng); L = J.mapa.get(o) || (o.id != null && J.porId.get(o.id)) || []; }   /* objeto refeito com o mesmo nº de filhos */
    return L;
  }
  D.nos = nos; D.indice = indice;
  D.montado = (eng, o) => nos(eng, o).length > 0;

  /** Objetos do mapa por tipo (índice refeito quando o nº de objetos muda ou a cada 1 s) — para os laços por quadro que faziam
   *  filter/some nos 23 mil objetos só para achar meia dúzia de estradas, carros ou ETEs. */
  const PT = new WeakMap(), VAZIA = [];
  function porTipo(m, tipo) {
    if (!m) return []; const objs = m.objects || VAZIA, ag = performance.now(); let I = PT.get(objs); D._pt = I;   /* [379ª] um índice por lista: o 2D e o 3D têm cópias diferentes do mesmo mapa, e perguntas alternadas refaziam o índice a cada vez */
    if (!I || I.objs !== objs || I.n !== objs.length || I.u !== objs[objs.length - 1] || ag - I.t > 5000) {   /* [378ª] u: apagar um e pôr outro deixa o mesmo tamanho; o último objeto denuncia a troca na hora */   /* [242ª] 5 s (era 1 s) */ const mp = new Map(); for (let i = 0; i < objs.length; i++) { const o = objs[i], t = o && o.tipo; if (!t) continue; let L = mp.get(t); if (!L) { L = []; mp.set(t, L); } L.push(o); } I = D._pt = { objs, n: objs.length, u: objs[objs.length - 1], t: ag, mp }; PT.set(objs, I); }
    return I.mp.get(tipo) || [];
  }
  D.porTipo = porTipo;
  /** [379ª] "Dedique-se as otimizações e correções do projeto": medido com um contador de voltas (t/varre.js), só para achar meia dúzia de alarmes,
   *  carros, guindastes ou cancelas o app passava por ~14 mil objetos a CADA quadro num mapa de 7.436. Listas prontas, do mesmo índice de porTipo
   *  (é a mesma lista para todos que perguntam: não alterar).
   *    doTipo(mapa, 'a', 'b'…)      objetos de um ou mais tipos
   *    daClasse(mapa, chave, teste) objetos cujo TIPO passa no teste (o teste roda uma vez por tipo, não por objeto)
   *    obj(mapa, id)                 o objeto com esse id */
  D.daClasse = function (m, chave, teste) {
    if (!m) return []; porTipo(m, ''); const I = D._pt, K = I.classes || (I.classes = new Map()); let L = K.get(chave); if (L) return L;
    L = []; I.mp.forEach((l, t) => { if (teste(t)) for (let i = 0; i < l.length; i++) L.push(l[i]); }); K.set(chave, L); return L;
  };
  /** objeto do mapa pelo id (o índice é montado na primeira pergunta e refeito junto com o dos tipos) */
  D.obj = function (m, id) {
    if (!m || id == null) return null; porTipo(m, ''); const I = D._pt; let K = I.ids;
    if (!K) { K = I.ids = new Map(); for (let i = 0; i < I.objs.length; i++) { const o = I.objs[i]; if (o && o.id != null) K.set(o.id, o); } }
    return K.get(id) || null;
  };
  D.doTipo = (m, ...tipos) => (tipos.length === 1 ? porTipo(m, tipos[0]) : D.daClasse(m, tipos.join('|'), (t) => tipos.includes(t)));
  /** [378ª] "sem tipo": nenhum objeto do mapa tem um tipo que casa com `re` (texto = tipo exato). 160 ganchos rodam a cada quadro e quase todos
   *  percorriam os 7 mil objetos (ou os nós da cena) só para descobrir que não há nada deles no mapa — 28 ms somados, medido. Só responde "sim"
   *  depois de 2 s sem o tipo, para o gancho ainda ter tempo de limpar o que deixou (som, malha solta). */
  const _st378 = new Map();
  D.semTipo = function (m, re) {
    if (!m) return false; porTipo(m, ''); const I = D._pt, ch = typeof re === 'string' ? re : re.source; let E = _st378.get(ch); if (!E) { E = { I: null, tem: true, desde: 0 }; _st378.set(ch, E); }
    if (E.I !== I) { E.I = I; let tem = false; if (typeof re === 'string') tem = I.mp.has(re); else for (const t of I.mp.keys()) if (re.test(t)) { tem = true; break; } if (tem !== E.tem || !E.desde) { E.tem = tem; E.desde = performance.now(); } }
    return !E.tem && performance.now() - E.desde > 2000;
  };
  /** [242ª] filtro guardado por mapa e chave (refeito quando o array de objetos muda de tamanho ou a cada 3 s) — para os laços por quadro
   *  que percorriam os 23 mil objetos só para achar meia dúzia de APs, impressoras etc. */
  const _filtros = new WeakMap();
  D.filtro = function (m, chave, fn) {
    if (!m) return []; const objs = m.objects || []; let M = _filtros.get(m); if (!M) { M = {}; _filtros.set(m, M); }
    const L = M[chave], t = performance.now(); if (L && L.objs === objs && L.n === objs.length && L.u === objs[objs.length - 1] && t - L.t < 3000) return L.v;
    const v = objs.filter(fn); M[chave] = { objs, n: objs.length, u: objs[objs.length - 1], t, v }; return v;
  };

  // ─────────────────────────── 2. lógica só no setor carregado ───────────────────────────
  /** Ponto de referência 3D da entidade (objeto/porta/janela/texto: x,y; parede: meio). */
  function pontoDe(e, m) {
    const H = altPiso(m); let x = +e.x, z = +e.y; if (e.x1 != null) { x = (+e.x1 + +e.x2) / 2; z = (+e.y1 + +e.y2) / 2; }
    if (!Number.isFinite(x) || !Number.isFinite(z)) return null;
    const base = (e.piso || 0) * H + (+(e.elevacao != null ? e.elevacao : e.elevacaoBase) || 0); return { x, y: base + Math.min(+e.altura || 0.8, 3) / 2, z };
  }
  const _cacheZ = new WeakMap();
  /** Setores (nomes) que contêm o ponto da entidade — cache por posição e versão das caixas. Diferente de setoresDoObjeto (montagem), aqui
   *  peça assada e paredes/portas TAMBÉM contam: a malha delas fica sempre montada (estrutura), mas a LÓGICA (scripts) para fora do setor. */
  function setoresDaEntidade(e, m, sv) {
    const k = sv.versao + ':' + e.x + ':' + e.y + ':' + e.x1 + ':' + (e.elevacao || e.elevacaoBase || 0) + ':' + (e.piso || 0), c = _cacheZ.get(e);
    if (c && c.k === k) return c.v;
    let v = null;
    if (e.tipo !== 'setor-render') {
      if (sv.setoresDoObjeto && e.x1 == null && !e.assado && e.parentWallId === undefined) v = sv.setoresDoObjeto(e);   /* objeto comum: a mesma pertinência da montagem */
      else { const p = pontoDe(e, m); if (p) { const Z = sv.zonasDe(m); Z.forEach((z) => { if (!z.auto && z.containsPoint(p.x, p.y, p.z)) (v = v || []).push(z.nome); }); /* [353ª] as automáticas saem direto da grade (abaixo) */ if (!v && sv.zonaAutoDoPonto) { const n = sv.zonaAutoDoPonto(p, m); if (n) v = [n]; } } }
    }
    _cacheZ.set(e, { k, v }); return v;
  }
  /** A lógica desta entidade deve rodar agora? (false = está num setor onde a câmera não está) */
  /** [242ª] sem setores no mapa: a lógica roda só nos CHUNKS ATIVOS — entidade a até "Raio da lógica" (Configurações 3D, padrão 40 m) da
   *  câmera. Pedido: "só os dos chunks ativos" — antes, sem setor nenhum, os 5.000 scripts e os 668 PCs do campus rodavam sempre. */
  const cfgL = () => { const c = (window.MapConfig && MapConfig._cache) || {}; return { on: c.logicaChunksAtivos !== false, r: Math.max(5, +c.raioLogica || 40) }; };
  D.cfgLogica = cfgL;
  /* época da câmera: muda quando ela troca de célula de 8 m (ou o raio muda) — a resposta de cada entidade é guardada por época, para os
     sistemas que perguntam "esta entidade está ativa?" para milhares de tomadas/PCs por quadro não refazerem a conta */
  let _ep = { t: -1, k: null, n: 0, c: null, L: null };
  function epoca() { const ag = performance.now(); if (ag - _ep.t < 30) return _ep; const V = window.View3D, c = V && V._camera, L = cfgL(); const k = c && L.on ? Math.floor(c.x / 8) + ',' + Math.floor(c.z / 8) + ',' + L.r : ''; if (k !== _ep.k) _ep = { t: ag, k, n: _ep.n + 1, cx: c ? c.x : 0, cz: c ? c.z : 0, L, temC: !!c }; else _ep.t = ag; return _ep; }
  const _perto = new WeakMap();
  function pertoDaCamera(e) {
    const ep = epoca(); if (!ep.temC || !ep.L.on) return true;
    const q = _perto.get(e); if (q && q.n === ep.n && q.x === e.x && q.y === e.y && q.x1 === e.x1) return q.v;
    let x = +e.x, z = +e.y; if (e.x1 != null) { x = (+e.x1 + +e.x2) / 2; z = (+e.y1 + +e.y2) / 2; }
    const v = (!Number.isFinite(x) || !Number.isFinite(z)) ? true : Math.hypot(x - ep.cx, z - ep.cz) <= ep.L.r;
    _perto.set(e, { n: ep.n, x: e.x, y: e.y, x1: e.x1, v }); return v;
  }
  let _lig = { t: -1, m: null, v: false };
  const ligadoSv = (sv, m) => { const ag = performance.now(); if (_lig.m === m && ag - _lig.t < 100) return _lig.v; _lig = { t: ag, m, v: !!(sv && sv.ligado(m)) }; return _lig.v; };
  function logicaAtiva(eng, e) {
    const sv = S(); if (!eng || !e) return true; const m = eng.mapData; if (!m) return true;
    if (!ligadoSv(sv, m)) return pertoDaCamera(e);
    const s = setoresDaEntidade(e, m, sv); if (!s) return true;
    for (let i = 0; i < s.length; i++) { const z = sv.zonas.get(s[i]); if (!z || z.ativo) return true; }
    return false;
  }
  D.logicaAtiva = logicaAtiva;
  /* [350ª] setores de uma entidade, para o Assar por setor (js/assador.js celulaDe); null sem setores ligados no mapa */
  D.setoresDaEntidade = (e) => { const sv = S(), V = window.View3D, m = (V && V._engine && V._engine.mapData) || (V && V._map); if (!sv || !m || !e || !ligadoSv(sv, m)) return null; return setoresDaEntidade(e, m, sv); };
  /** Atalho para os sistemas fora do motor: com o "Ver em 3D" aberto, a lógica da entidade roda? (sem 3D aberto: sempre true) */
  D.ativo = (e) => { const V = window.View3D, eng = V && V._engine; if (!eng || !eng.mapData || !V._container || !V._container.isConnected) return true; return logicaAtiva(eng, e); };
  /** Assinatura barata dos setores ativos agora (muda quando a câmera entra/sai de um setor). */
  function sigAtivos(sv) { if (!sv || !sv.zonas) return ''; let h = sv.versao * 7 + sv.zonas.size; let i = 0; sv.zonas.forEach((z) => { i++; if (z.ativo) h = (h * 31 + i) | 0; }); return String(h); }
  /** chunk da câmera (8 m) + raio da lógica: muda quando a câmera anda o bastante para entrar/sair entidade do raio */
  const chunkCam = () => { const V = window.View3D, c = V && V._camera, L = cfgL(); if (!c || !L.on) return ''; return Math.floor(c.x / 8) + ',' + Math.floor(c.z / 8) + ',' + L.r; };
  const temScript = (e) => { const c = e && e.components; if (!c || !c.length) return false; for (let i = 0; i < c.length; i++) if (c[i] && c[i].type === 'Script' && c[i].enabled !== false) return true; return false; };
  /** [353ª] modo dos scripts do cenário */
  function scriptsModo() { const c = (window.MapConfig && MapConfig._cache) || {}; const modo = ['setor', 'perto', 'desligados'].indexOf(c.scriptsModo353) >= 0 ? c.scriptsModo353 : 'setor'; return { modo, raio: Math.max(2, Math.min(200, +c.scriptsRaio353 || 10)) }; }
  D.scriptsModo = scriptsModo;
  /** Lista das entidades com script a rodar neste quadro (refeita só quando algo muda). */
  function listaScripts(view) {
    const m = view && view._map; if (!m) return [];
    const eng = view._engine, sv = S(), L = D._ls, agora = performance.now();
    const md0 = scriptsModo(), cam0 = window.View3D && View3D._camera;
    const sig = [md0.modo, md0.raio, md0.modo === 'perto' && cam0 ? Math.floor(cam0.x / 2) + ',' + Math.floor(cam0.z / 2) : '', m.id, (m.objects || []).length, (m.textos || []).length, (m.portas || []).length, (m.janelas || []).length, (m.walls || []).length, sigAtivos(sv), sv && eng && eng.mapData ? sv.ligado(eng.mapData) : 0, chunkCam()].join('|');
    if (L && L.m === m && L.sig === sig && !D._lsSujo && agora - L.t < 5000) return L.lista;   /* [242ª] 5 s (a assinatura já muda quando a câmera troca de chunk) */
    const lista = []; let total = 0, paradas = 0;
    /* [353ª] Pedido: "esses scripts estão sendo um gargalo, deve haver algum jeito de desativar todos, só o desenho 3D e a interação com o
       cenário ativos." — Configurações 3D › Scripts do cenário (MapConfig.scriptsModo353): 'setor' (como antes: os do setor carregado),
       'perto' (só os que estão a até scriptsRaio353 m da câmera — padrão 10 m) ou 'desligados' (nenhum Start/Update roda; o desenho, a
       mira, o clique, o E e as portas continuam). */
    const md = scriptsModo(), cam = window.View3D && View3D._camera, r2 = md.raio * md.raio;
    const perto353 = (e) => { if (!cam) return true; let x = +e.x, z = +e.y; if (e.x1 != null) { x = (+e.x1 + +e.x2) / 2; z = (+e.y1 + +e.y2) / 2; } if (!Number.isFinite(x) || !Number.isFinite(z)) return true; const dx = x - cam.x, dz = z - cam.z; return dx * dx + dz * dz <= r2; };
    ['objects', 'textos', 'portas', 'janelas', 'walls'].forEach((k) => { const arr = m[k] || []; for (let i = 0; i < arr.length; i++) { const e = arr[i]; if (!temScript(e)) continue; total++;
      if (md.modo === 'desligados') { paradas++; continue; }
      if (md.modo === 'perto' ? perto353(e) : logicaAtiva(eng, e)) lista.push(e); else paradas++; } });
    D._ls = { m, sig, t: agora, lista }; D._lsSujo = false; D.estat.scripts = lista.length; D.estat.scriptsTotal = total; D.estat.logicaParada = paradas;
    return lista;
  }
  D.listaScripts = listaScripts;
  /** Entidades com Gatilho de Evento (EventTrigger) e lógica ativa — para os gatilhos de proximidade/onStart (antes: o mapa inteiro, a
   *  cada quadro, com resolveDoorWindowPos em cada porta/janela). Mesma assinatura/refresco da lista de scripts. */
  const temGatilho = (e) => { const c = e && e.components; if (!c || !c.length) return false; for (let i = 0; i < c.length; i++) if (c[i] && c[i].type === 'EventTrigger' && c[i].enabled !== false) return true; return false; };
  function listaGatilhos(view) {
    const m = view && view._map; if (!m) return [];
    const eng = view._engine, sv = S(), L = D._lg, agora = performance.now();
    const md0 = scriptsModo(), cam0 = window.View3D && View3D._camera;
    const sig = [md0.modo, md0.raio, md0.modo === 'perto' && cam0 ? Math.floor(cam0.x / 2) + ',' + Math.floor(cam0.z / 2) : '', m.id, (m.objects || []).length, (m.textos || []).length, (m.portas || []).length, (m.janelas || []).length, sigAtivos(sv), sv && eng && eng.mapData ? sv.ligado(eng.mapData) : 0, chunkCam()].join('|');
    if (L && L.m === m && L.sig === sig && !D._lsSujo && agora - L.t < 5000) return L.lista;
    const lista = [];
    [['objects', 'o'], ['textos', 'o'], ['portas', 'a'], ['janelas', 'a']].forEach(([k, tipo]) => { (m[k] || []).forEach((e) => { if (temGatilho(e) && logicaAtiva(eng, e)) lista.push({ e, tipo }); }); });
    D._lg = { m, sig, t: agora, lista }; return lista;
  }
  D.listaGatilhos = listaGatilhos;
  D.marcarScripts = () => { D._lsSujo = true; };

  // ─────────────────────────── 3. grade espacial de clique ───────────────────────────
  const CEL = 8;
  function grade(eng) {
    const P = eng.pickables || []; let G = eng._pg;
    if (G && G.arr === P && G.n === P.length) return G;
    const cel = new Map(), soltos = [];
    for (let i = 0; i < P.length; i++) {
      const p = P[i]; const pos = p && p.pos;
      if (!pos || !Number.isFinite(pos.x) || !Number.isFinite(pos.z)) { soltos.push(p); continue; }
      let r = +p.radius || 0; if (p.obb && p.obb.half) r = Math.max(r, Math.hypot(p.obb.half.x || 0, p.obb.half.z || 0));
      if (p.pickPorMalha) r = Math.max(r, 1);
      if (r > 200) { soltos.push(p); continue; }
      const i0 = Math.floor((pos.x - r) / CEL), i1 = Math.floor((pos.x + r) / CEL), j0 = Math.floor((pos.z - r) / CEL), j1 = Math.floor((pos.z + r) / CEL);
      for (let a = i0; a <= i1; a++) for (let b = j0; b <= j1; b++) { const k = a * 100003 + b; let L = cel.get(k); if (!L) { L = []; cel.set(k, L); } L.push(p); }
    }
    G = eng._pg = { arr: P, n: P.length, cel, soltos, todos: new Set(P) }; return G;
  }
  /** Itens candidatos ao raio (em ordem de distância das células): DDA 2D pela grade até `maxD` metros. Os itens sem posição/enormes
   *  entram sempre. A primeira célula também leva as vizinhas (raio quase vertical olhando para o chão). */
  function candidatos(eng, origin, dir, maxD) {
    const G = grade(eng); const out = G.soltos.slice(); const vistos = new Set(out);
    const add = (a, b) => { const L = G.cel.get(a * 100003 + b); if (!L) return; for (let i = 0; i < L.length; i++) { const p = L[i]; if (!vistos.has(p)) { vistos.add(p); out.push(p); } } };
    let x = origin.x / CEL, z = origin.z / CEL; let i = Math.floor(x), j = Math.floor(z);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) add(i + a, j + b);
    const dx = dir.x, dz = dir.z, h = Math.hypot(dx, dz); if (h < 1e-6) return out;
    const passos = Math.ceil((maxD || 120) / CEL) * 2 + 2; const sx = dx > 0 ? 1 : -1, sz = dz > 0 ? 1 : -1;
    let tMaxX = dx !== 0 ? ((sx > 0 ? (i + 1 - x) : (x - i)) / Math.abs(dx)) : Infinity, tMaxZ = dz !== 0 ? ((sz > 0 ? (j + 1 - z) : (z - j)) / Math.abs(dz)) : Infinity;
    const tdx = dx !== 0 ? 1 / Math.abs(dx) : Infinity, tdz = dz !== 0 ? 1 / Math.abs(dz) : Infinity; const lim = (maxD || 120) / CEL;
    for (let n = 0; n < passos; n++) {
      if (tMaxX < tMaxZ) { if (tMaxX > lim) break; i += sx; tMaxX += tdx; } else { if (tMaxZ > lim) break; j += sz; tMaxZ += tdz; }
      add(i, j); add(i + (dz !== 0 ? 0 : 1), j + (dx !== 0 ? 0 : 1));   /* pega também a vizinha quando o raio corre rente a uma linha da grade */
    }
    return out;
  }
  D.candidatos = candidatos;
  /** [378ª] ÍNDICE id do elemento → malhas clicáveis dele. Vários vigias (faces da rampa, elétrica, fachadas) percorriam as ~20 mil malhas clicáveis
   *  inteiras a cada volta (44 ms por volta só as faces das rampas): agora perguntam aqui. Refeito quando a lista muda ou a cada 4 s. */
  function malhasPorId(eng) {
    const P = (eng && eng._pickMeshes) || [], ag = performance.now(); let I = eng && eng._pid378;
    if (I && I.P === P && P.length > I.n && ag - I.t <= 4000) { for (let i = I.n; i < P.length; i++) { const u = P[i].userData, r = u && u.pick && u.pick.ref; if (!r || r.id == null) continue; const k = String(r.id); let L = I.mp.get(k); if (!L) { L = []; I.mp.set(k, L); } L.push(P[i]); } I.n = P.length; return I.mp; }   /* só chegaram malhas novas: entram no fim */
    if (I && (I.P !== P || I.n !== P.length) && ag - I.t < 700 && eng._ms378 > 45) return I.mp;   /* andando, a lista troca a cada lote: refaz no máximo a cada 0,7 s */
    if (!I || I.P !== P || I.n !== P.length || ag - I.t > 4000) { const mp = new Map(); for (let i = 0; i < P.length; i++) { const u = P[i].userData, r = u && u.pick && u.pick.ref; if (!r || r.id == null) continue; const k = String(r.id); let L = mp.get(k); if (!L) { L = []; mp.set(k, L); } L.push(P[i]); } I = { P, n: P.length, t: ag, mp }; if (eng) eng._pid378 = I; }
    return I.mp;
  }
  D.malhasPorId = malhasPorId; D.malhasDoId = (eng, id) => malhasPorId(eng).get(String(id)) || [];
  /** Modo "pixel perfect": das malhas clicáveis, só as dos itens candidatos ao raio (mais as que não são itens: paredes, chão, portas). */
  function malhasDoRaio(eng, meshes, ray, maxD) {
    const G = grade(eng), C = candidatos(eng, ray.origin, ray.dir, maxD);
    /* [378ª] índice item → malhas (antes: as ~20 mil malhas clicáveis filtradas a cada mira, ~10 ms). As que não são de item (paredes, piso) ficam
       numa lista à parte, sem as que já saíram do desenho (assadas) — essas são miradas pela caixa/malha em _pickAssados e _pickParedesAssadas. */
    const ag = performance.now(); let I = eng._mr378;
    if (!I || ((I.P !== meshes || I.n !== meshes.length || I.G !== G) && !(eng._ms378 > 45 && ag - I.t < 500)) || ag - I.t > 5000) {
      const mp = new Map(), soltas = [];
      for (let i = 0; i < meshes.length; i++) { const m = meshes[i], pk = m.userData && m.userData.pick; if (!pk || !G.todos.has(pk)) { soltas.push(m); continue; } let L = mp.get(pk); if (!L) { L = []; mp.set(pk, L); } L.push(m); }
      I = eng._mr378 = { P: meshes, n: meshes.length, G, t: ag, mp, soltas, vivas: null, tv: 0 };
    }
    if (!I.vivas || ag - I.tv > 600) { I.tv = ag; I.vivas = eng._foraDoDesenho ? I.soltas.filter((m) => !eng._foraDoDesenho(m)) : I.soltas; }
    const out = I.vivas.slice(); for (let i = 0; i < C.length; i++) { const L = I.mp.get(C[i]); if (L) for (let j = 0; j < L.length; j++) out.push(L[j]); }
    return out;
  }
  D.malhasDoRaio = malhasDoRaio;

  // ─────────────────────────── 4. luzes e sombras (rodapé) ───────────────────────────
  function luzesDaCena(eng) {
    const sc = eng.scene; if (!sc) return null; const agora = performance.now(); let L = eng._luzesCache;
    if (!L || agora - L.t > 1000) {   /* lista das luzes refeita 1×/s (só os nós de luz; a contagem de "acesas" é por quadro) */
      const lista = []; sc.traverseVisible((x) => { if (x.isLight && !(x.userData && x.userData.poolLuz)) lista.push(x); }); L = eng._luzesCache = { t: agora, lista };   /* [242ª] só a parte visível da árvore (os blocos fora dos chunks ativos ficam de fora — luz escondida não acende) */
    }
    const vis = (n) => { for (let a = n; a; a = a.parent) if (a.visible === false) return false; return true; };
    let acesas = 0, sombra = 0, passadas = 0, ambiente = 0;
    for (let i = 0; i < L.lista.length; i++) {
      const l = L.lista[i]; if (!vis(l) || !(l.intensity > 0)) continue;
      if (l.isAmbientLight || l.isHemisphereLight) { ambiente++; continue; }
      acesas++; if (l.castShadow && eng.renderer && eng.renderer.shadowMap && eng.renderer.shadowMap.enabled) { sombra++; passadas += l.isPointLight ? 6 : 1; }
    }
    const ag = performance.now(), ts = (eng._sombraTs || []).filter((t) => ag - t < 2000); eng._sombraTs = ts;
    return { acesas, ambiente, sombra, passadas, callsSombra: eng._callsSombra || 0, callsUltimaSombra: eng._sombraUlt || 0, sombrasPorSeg: Math.round(ts.length / 2 * 10) / 10 };   /* sombra adaptativa (236ª): o mapa de sombra só é redesenhado quando algo mexe */
  }
  D.luzes = luzesDaCena;

  // ─────────────────────────── instalação ───────────────────────────
  function instalar() {
    const E = window.Engine3D, V = window.View3D; if (!E || !E.prototype) return false;
    if (!E.prototype._d) {
      E.prototype._d = true;
      E.prototype._candidatosPick = function (ray, maxD) { try { return candidatos(this, ray.origin, ray.dir, maxD || Math.max(60, Math.min(400, (this._renderDistance ? this._renderDistance() : 120) * 1.5))); } catch (e) { return this.pickables || []; } };
      const gi = E.prototype.getRenderInfo; if (typeof gi === 'function') E.prototype.getRenderInfo = function () { const r = gi.apply(this, arguments); try { r.luzes = luzesDaCena(this); } catch (e) { /* ignora */ } return r; };
      /* chamadas de desenho das sombras neste quadro: mede em volta do shadowMap.render (as passadas de sombra também contam em info.render.calls) */
      const r0 = E.prototype.render; if (typeof r0 === 'function') E.prototype.render = function () {
        const R = this.renderer, sm = R && R.shadowMap;
        if (sm && !sm._d && typeof sm.render === 'function') { sm._d = true; const f = sm.render, eng = this; sm.render = function () { const c0 = R.info.render.calls; const out = f.apply(this, arguments); const dc = R.info.render.calls - c0; eng._callsSombraAcc = (eng._callsSombraAcc || 0) + dc; if (dc > 0) { eng._sombraUlt = dc; (eng._sombraTs = eng._sombraTs || []).push(performance.now()); } return out; }; }
        this._callsSombraAcc = 0; const out = r0.apply(this, arguments); this._callsSombra = this._callsSombraAcc || 0; return out;
      };
    }
    if (V && !V._d && typeof V._updateScriptLifecycle === 'function') {
      V._d = true;
      /* [241ª] scripts só das entidades do setor carregado (antes: forEach no mapa inteiro — objetos, textos, portas, janelas e paredes) */
      V._updateScriptLifecycle = function (dt) {
        if (!this._map || !window.Components) return;
        const ctx = { map: this._map, view3d: this }; const lista = listaScripts(this);
        if (window.PainelQuadro && PainelQuadro.rodarScripts) PainelQuadro.rodarScripts(lista, ctx, dt, this);   /* [242ª] orçamento de lógica por quadro: os de perto sempre, o resto em rodízio */
        else for (let i = 0; i < lista.length; i++) window.Components.tickEntity(lista[i], ctx, dt);
        this._engine?._syncScriptedObjectTransforms?.(this._map);
        this._engine?._updateDoorAnimations?.(dt);
        this._engine?._updateRackDoorAnimations?.(dt);
        this._engine?._updateRedeLeds?.(dt);
        try { this._updateRedeInteracao?.(dt); } catch (err) { console.error('[View3D] _updateRedeInteracao falhou:', err); }
        this._engine?._updateRelogiosParede?.(dt);
      };
    }
    if (V && !V._dB && typeof V._updateScriptProximityTriggers === 'function') {
      V._dB = true;
      /* [241ª] gatilhos de proximidade/onStart só das entidades com Gatilho de Evento no setor carregado (mesmo comportamento do original) */
      V._updateScriptProximityTriggers = function () {
        if (!this._map || !window.SceneEventBus) return;
        const px = this._camera.x, pz = this._camera.z;
        if (!this._scriptProximityInside) this._scriptProximityInside = new Set();
        const dentroAgora = this._scriptProximityInside, ctx = { map: this._map, view3d: this };
        if (!this._startedComponentIds) this._startedComponentIds = new Set();
        const lista = listaGatilhos(this);
        for (let i = 0; i < lista.length; i++) {
          const it = lista[i], { e: entidade, tipo } = it; let x = entidade.x, y = entidade.y;
          if (tipo === 'a' && typeof Mapping !== 'undefined' && Mapping.resolveDoorWindowPos) { if (!it.p || it.px !== entidade.posAoLongoDaParede || it.pw !== entidade.parentWallId) { it.p = Mapping.resolveDoorWindowPos(this._map, entidade); it.px = entidade.posAoLongoDaParede; it.pw = entidade.parentWallId; } x = it.p.x; y = it.p.y; }   /* [242ª] posição da porta/janela guardada (era recalculada a cada quadro) */
          const comps = entidade.components || [];
          if (entidade.id && !this._startedComponentIds.has(entidade.id)) {
            this._startedComponentIds.add(entidade.id);
            const temOnStart = comps.some((c) => c.type === 'EventTrigger' && c.enabled !== false && (c.events || []).some((ev) => ev.event === 'onStart'));
            if (temOnStart) window.SceneEventBus.emit('onStart', entidade, {}, ctx);
          }
          let raioEnter = null;
          for (const c of comps) { if (c.type !== 'EventTrigger' || c.enabled === false) continue; for (const ev of (c.events || [])) { if (ev.event === 'onProximityEnter') raioEnter = ev.radius || 1.5; } }
          if (raioEnter == null) { dentroAgora.delete(entidade.id); continue; }
          const dist = Math.hypot((x || 0) - px, (y || 0) - pz), jaEstava = dentroAgora.has(entidade.id);
          if (dist <= raioEnter && !jaEstava) { dentroAgora.add(entidade.id); window.SceneEventBus.emit('onProximityEnter', entidade, { distance: dist }, ctx); }
          else if (dist > raioEnter && jaEstava) { dentroAgora.delete(entidade.id); window.SceneEventBus.emit('onProximityExit', entidade, { distance: dist }, ctx); }
        }
      };
    }
    const C = window.Components; if (C && !C._d) { C._d = true; ['invalidateInstance', 'addComponent', 'removeComponent', 'setComponents'].forEach((n) => { const f = C[n]; if (typeof f === 'function') C[n] = function () { D._lsSujo = true; return f.apply(this, arguments); }; }); }
    return !!(E.prototype._d && V && V._d && V._dB);
  }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 300); setTimeout(() => clearInterval(t), 20000); }
  document.addEventListener('DOMContentLoaded', instalar);
  D.instalar = instalar;
  window.Desempenho = D;
})();
