/* js/repoligonador-375.js — [375ª rodada, lote 13] REPOLIGONADOR DOS MODELOS E DOS OBJETOS (window.Repol375)
 *
 * Pedido (verbatim): "No catálogo de objetos, deve ter algum recurso para poder diminuir os polígonos de determinado tipo ou subtipo (por exemplo o
 * objeto Gabinete) de um objeto. Então, esse objeto fica com aquele nível de detalhe para aquele tipo ou subtipo. Deve ter um botão de restaurar.
 * […] Esse recurso, posibilitará controlar todos os níveis de porcentagem. Deve disponibilizar controles de quantidade de faces, arestas, vértices.
 * […] Deve servir para mexer no modelo, não no objeto independente no catálogo de objetos (na Galeria, onde esse recurso pode ser acessado). Na janela
 * de propriedades do objeto, deve ser possível acessar esse recurso para aquele objeto individualmente. Fica com todas as suas características, porém
 * com um nível de detalhe modificado. Na janela de propriedades de cada objeto, deve aparecer um texto informando sobre qual nível de detalhe ele
 * está sendo mostrado (o que está definido nas 'configurações 3D', na subseção '📉 Nível de detalhe dos objetos (LOD)' para ele, caso esteja na
 * lista). […] Esse controle deve ficar em algum lugar da janela 'Apresentação' (na Galeria)."
 *
 * ONDE FICA GUARDADO
 *  • modelo (Galeria › Apresentação): MapConfig.repol375 = { 'tipo': nível, 'tipo|modelo': nível } — vale para todos os objetos daquele tipo ou modelo;
 *  • objeto (Propriedades): obj.repol375 = { v: nível } — vale só para ele e ganha do modelo e da lista do LOD.
 * Nível = o mesmo de 0 a 100 % da lista do LOD (js/lod-objetos-351.js), com os mesmos nomes; a fração de triângulos que fica é 0,6^(10·nível).
 *
 * COMO É APLICADO: depois que o motor monta o objeto (_buildOneObjectMesh) ou a porta/janela, cada malha troca só a geometria pela reduzida
 * (js/repoligonador-nucleo-375.js). Material, textura, dobradiças, cliques e animações são os mesmos. Em 100 % (Caixa), o objeto inteiro vira
 * uma caixa de 6 faces com as vistas dele numa textura.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Repol375) return;
  const N = window.RepolNucleo375; if (!N) return;
  const LN = 0.6, L351 = () => window.LOD351, NIV = () => (L351() ? L351().NIVEIS : [{ v: 0, nome: 'Original' }, { v: 0.15, nome: 'Leve' }, { v: 0.35, nome: 'Médio' }, { v: 0.6, nome: 'Silhueta' }, { v: 0.8, nome: 'Blocos principais' }, { v: 1, nome: 'Caixa' }]);
  const D_NIV = { original: 'todas as faces do modelo', pecas: 'as menores curvas ficam com menos lados', leve: 'sem os arredondados miúdos', medio: 'sem parafusos, chanfros e frisos', silhueta: 'só o formato de cada peça', blocos: 'as peças viram caixas do tamanho delas', caixa: 'o objeto inteiro numa caixa de 6 faces com a imagem dele; as partes que se mexem ficam dentro' };
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), fmt = (n) => Math.round(n).toLocaleString('pt-BR'), esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fracao = (v) => (v <= 0.001 ? 1 : Math.pow(LN, v * 10)), nivelDaFracao = (f) => cl(Math.log(cl(f, 1e-4, 1)) / Math.log(LN) / 10, 0, 0.99), ehCaixa = (v) => v >= 0.995;
  /** maior erro aceito em cada nível (fração do tamanho do objeto): até “Silhueta” 3 %; daí até “Blocos principais” abre até a peça poder virar caixa */
  const limite = (v) => (v <= 0.6 ? 0.03 : v >= 0.8 ? 1 : 0.03 * Math.pow(1 / 0.03, (v - 0.6) / 0.2));
  const nome = (v) => { if (exato(v)) return ''; const L = NIV(), n = L.reduce((a, x) => (Math.abs(x.v - v) < Math.abs(a.v - v) ? x : a), L[0]); return Math.abs(n.v - v) < 0.006 ? n.nome.replace(' (funciona)', '') : ''; }, pct = (v) => (exato(v) ? (v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) : Math.round(v * 100)) + ' %';
  /* [377ª] com “Encaixar nos níveis” desmarcado vale a quantidade pedida, uma aresta por vez (js/repoligonador-fino-377.js). Só os níveis com nome
     param antes, quando a forma já ia mudar demais: por isso a posição solta nunca cai em cima de um deles (soltar) */
  const exato = (v) => v > 0.001 && !NIV().some((n) => Math.abs(n.v - v) < 5e-5), soltar = (v) => (v > 0.001 && v < 0.999 && !exato(v) ? v + 1e-4 : v), guardaV = (v) => Math.round(v * 1e6) / 1e6, F377 = () => window.RepolFino377;
  const buscar = (O, v) => { const n = Math.max(4, Math.round(O.tris * fracao(v))); return v < 0.795 && F377() ? F377().procurar(O, n, exato(v) ? 0 : limite(v)) : N.procurar(O, Math.max(12, n), limite(v)); }, pronta = (T, O, i, r) => (r.fino ? F377().pronta(T, i, r, O) : N.pronta(T, i, r.erro, r.k, O.S));
  const cfg = () => ((window.MapConfig && MapConfig._cache) || {}).repol375 || {};

  // ─────────────────────────── qual nível vale para cada objeto ───────────────────────────
  function modeloDe(o, kind) { if (kind) return o.tipo || 'padrao'; const OD = window.ObjDet; try { if (OD && OD.REG && OD.REG[o.tipo]) return OD.modeloDe(o) || ''; } catch (e) { /* segue */ } return o.modelo || (o.pc && (o.pc.gabinete || (o.pc.pecas && o.pc.pecas.gabinete))) || ''; }
  const chaveDe = (o, kind) => { const t = kind || o.tipo, m = modeloDe(o, kind); return { t, m, chM: m ? t + '|' + m : t }; };
  function nivelDe(o, kind) {
    if (!o) return { v: 0, de: null }; if (o.repol375 && o.repol375.v != null) return { v: cl(+o.repol375.v || 0, 0, 1), de: 'objeto' };
    if (!kind) { const L = L351(), v = L && L.nivelPecas378 ? L.nivelPecas378(o) : 0; if (v) return { v, de: 'lista' }; }   /* [378ª] a lista do LOD pediu este nível para um objeto com partes vivas: fica com as peças (e as animações), com menos polígonos */
    const c = cfg(), k = chaveDe(o, kind); if (k.m && c[k.chM] != null) return { v: cl(+c[k.chM] || 0, 0, 1), de: 'modelo' }; if (c[k.t] != null) return { v: cl(+c[k.t] || 0, 0, 1), de: 'tipo' }; return { v: 0, de: null };
  }
  /** guarda (ou tira, com null) o nível de um ou mais modelos: { chave: nível | null } */
  function definirModelos(P) { const c = Object.assign({}, cfg()); Object.keys(P).forEach((ch) => { if (P[ch] == null) delete c[ch]; else c[ch] = guardaV(P[ch]); }); return Promise.resolve((MapConfig.setSilencioso || MapConfig.set).call(MapConfig, { repol375: c })).then(() => { Object.keys(P).forEach(refazerNoMapa); }); }
  const definirModelo = (ch, v) => definirModelos({ [ch]: v });

  // ─────────────────────────── aplicar numa montagem ───────────────────────────
  const ORIG = new WeakMap(), INFO = new Map();
  const vazia = (T, g) => { const b = new T.BufferGeometry(); b.setAttribute('position', new T.Float32BufferAttribute([], 3)); b.setAttribute('normal', new T.Float32BufferAttribute([], 3)); if (!g.boundingBox) g.computeBoundingBox(); b.boundingBox = g.boundingBox.clone(); b.boundingSphere = b.boundingBox.getBoundingSphere(new T.Sphere()); b.userData = { repol375: true }; return b; };
  /** topos = grupos do objeto na cena; guardar = deixa a malha original à mão (Apresentação: a barra muda sem montar de novo) */
  function aplicar(eng, topos, v, op) {
    const T = eng.THREE, o = op || {}; if (!N.estaPronto() || !topos.length) return null; tirarCaixa(eng, topos); const O = N.levantar(T, topos, (m) => ORIG.get(m), o.kind ? 0.07 : 0), inf = { antes: O.tris + O.fixos, depois: 0, erro: 0, v, S: O.S };
    if (v <= 0.001 || !O.itens.length) { O.itens.forEach((i) => { const g = ORIG.get(i.m); if (g && i.m.geometry !== g) i.m.geometry = g; }); inf.depois = inf.antes; return inf; }
    const poe = (i, g) => { if (o.guardar && !ORIG.has(i.m)) ORIG.set(i.m, i.m.geometry); if (i.m.geometry !== g) i.m.geometry = g; if (i.m.isInstancedMesh && i.m.computeBoundingSphere) i.m.boundingSphere = null; };
    if (ehCaixa(v) && caixaUnica(eng, topos, O, o)) { O.itens.forEach((i) => { poe(i, vazia(T, i.p.g)); miraPelaOriginal(i.m, i.p.g); }); inf.depois = 12 + O.fixos; inf.erro = O.S / 2; return inf; }
    const r = buscar(O, v); inf.erro = r.erro; let s = 0;
    if (r.k >= 0) O.itens.forEach((i) => { const g = pronta(T, O, i, r); poe(i, g); s += (g.index ? g.index.count : g.attributes.position.count) / 3 * i.n; }); else s = O.tris; inf.depois = s + O.fixos; return inf;
  }

  /* 100 %: as seis vistas do objeto numa textura (a mesma caixa da lista do LOD), no lugar das malhas */
  const CAIXAS = new WeakMap(), CXS = new WeakMap();
  window.addEventListener('od:motor-fechado', (e) => CAIXAS.delete(e.detail.eng));   /* [379ª] */
  function tirarCaixa(eng, topos) { topos.forEach((t) => { const c = CXS.get(t); if (c) { if (c.parent) c.parent.remove(c); CXS.delete(t); } }); }
  function caixaUnica(eng, topos, O, op) {
    const L = L351(), T = eng.THREE; if (!L || !L.caixa || !L.triangulos || !L.blocos) return false; const o = op.obj || {}, ry = window.objAnguloToRotY ? objAnguloToRotY(o.angulo || 0) : -(o.angulo || 0), m = new T.Matrix4().makeRotationY(op.kind ? 0 : ry), b0 = new T.Box3(); topos.forEach((t) => b0.expandByObject(t)); if (b0.isEmpty()) return false; m.setPosition(op.kind ? (b0.min.x + b0.max.x) / 2 : (o.x || 0), b0.min.y, op.kind ? (b0.min.z + b0.max.z) / 2 : (o.y || 0));
    let mapa = CAIXAS.get(eng); if (!mapa) CAIXAS.set(eng, (mapa = new Map())); const ch = [o.tipo, modeloDe(o, op.kind), O.tris, O.itens.map((i) => N.impressao(i.p)).join('').length > 4000 ? O.itens.length : O.itens.map((i) => N.impressao(i.p)).join(''), (+o.largura || 0).toFixed(3), (+o.altura || 0).toFixed(3), op.kind ? o.id : ''].join('|'); let c = mapa.get(ch);
    if (!c) {
      const pais = topos.map((t) => t.parent), sup = new T.Group(), raiz = new T.Group(), W = new T.Group(), atual = O.itens.map((i) => i.m.geometry); sup.matrixAutoUpdate = false; sup.matrix.copy(m).invert(); sup.add(raiz); W.add(sup);
      try { O.itens.forEach((i) => { i.m.geometry = ORIG.get(i.m) || i.p.g; }); topos.forEach((t) => { raiz.children.push(t); t.parent = raiz; }); W.updateMatrixWorld(true); const tri = L.triangulos(T, W); c = tri.pos.length ? L.caixa(eng, W, L.blocos(T, tri, 3).principais) : null; }
      catch (e) { console.warn('[375ª] caixa do repoligonador', e); c = null; } finally { topos.forEach((t, i) => { t.parent = pais[i]; if (t.updateMatrixWorld) t.updateMatrixWorld(true); }); raiz.children.length = 0; O.itens.forEach((i, j) => { i.m.geometry = atual[j]; }); }
      if (!c) return false; mapa.set(ch, c);
    }
    const mesh = new T.Mesh(c.geo, c.mat); mesh.castShadow = mesh.receiveShadow = true; mesh.name = 'repol375-caixa'; mesh.userData.semRepol375 = true; let pk = null; topos.forEach((t) => t.traverse((n) => { if (!pk && n.userData && n.userData.pick) pk = n.userData.pick; })); if (pk) mesh.userData.pick = pk;
    const pai = topos[0]; /* na porta é a própria folha: a caixa gira com ela */ pai.updateWorldMatrix(true, false); mesh.matrixAutoUpdate = false; mesh.matrix.copy(pai.matrixWorld).invert().multiply(m); pai.add(mesh); mesh.updateMatrixWorld(true); CXS.set(topos[0], mesh); return true;
  }

  /** com a porta ou a gaveta aberta a caixa fechada mentiria: o objeto aparece em “Blocos principais” enquanto estiver aberto e volta à caixa ao fechar */
  function aberto(o, kind) { if (kind) return !!(o.aberta || +o.anguloAbertura > 1 || (Array.isArray(o.basculantes) && o.basculantes.some((x) => x))); const L = L351(); if (o.aberta || Object.values(o.abertos || {}).some((x) => !!x) || (o.pc && o.pc.tampaAberta)) return true; try { return !!(L && L.gabineteEmUso375 && L.gabineteEmUso375(o)); } catch (e) { return false; } }
  /* na caixa, as malhas de dentro ficam sem desenho, mas a mira continua achando a porta, a gaveta e o botão no lugar deles */
  function miraPelaOriginal(m, g) { if (m._rp375) { m._rp375 = g; return; } m._rp375 = g; m.raycast = function (rc, L) { const a = this.geometry, u = this._rp375; if (!u || a.attributes.position.count) return Object.getPrototypeOf(this).raycast.call(this, rc, L); this.geometry = u; try { Object.getPrototypeOf(this).raycast.call(this, rc, L); } finally { this.geometry = a; } }; }

  // ─────────────────────────── ganchos do motor ───────────────────────────
  const principal = (e) => !!(window.View3D && View3D._engine === e); let espera = null;
  function posMontagem(eng, el, kind, antes) {
    if (eng._semRepol375 || eng.mode === 'wireframe' || !eng._group) return; const q = nivelDe(el, kind); const novos = eng._group.children.slice(antes); if (!novos.length) return;
    if (q.v <= 0.001) { INFO.delete(el.id); if (window.LimiteObjeto378) LimiteObjeto378.montou(eng, el, kind, novos); return; }   /* [378ª] sem nível escolhido: vale o limite de triângulos por objeto, se ligado */
    if (novos.some((n) => n.userData && (n.userData.lod351 || n.userData.assadorRaiz))) { INFO.delete(el.id); return; }   /* a lista do LOD já trocou o objeto pela malha leve dela */
    if (!N.estaPronto()) { if (principal(eng) && !espera) espera = N.pronto().then((ok) => { espera = null; if (ok) refazerNoMapa(null); }); return; }
    const vv = ehCaixa(q.v) && aberto(el, kind) ? 0.8 : q.v, inf = aplicar(eng, novos, vv, { obj: el, kind, guardar: !principal(eng) }); if (inf) { inf.de = q.de; inf.caixa = ehCaixa(q.v); inf.kind = kind || null; if (principal(eng)) INFO.set(el.id, inf); }
  }
  (function ligar(n) {
    const E = window.Engine3D && Engine3D.prototype; if (!E || !E._buildOneObjectMesh || !E._buildDoorOrWindowMesh) { if (n < 200) setTimeout(() => ligar(n + 1), 150); return; } if (E._repol375) return; E._repol375 = true;
    const b0 = E._buildOneObjectMesh; E._buildOneObjectMesh = function (obj) { const a = this._group ? this._group.children.length : 0, r = b0.apply(this, arguments); try { posMontagem(this, obj, null, a); } catch (e) { console.warn('[375ª] repoligonador', obj && obj.tipo, e); } return r; };
    const porCima = () => { const d0 = E._buildDoorOrWindowMesh; if (d0._repol375) return; const f = function (el, kind) { const a = this._group ? this._group.children.length : 0, r = d0.apply(this, arguments); try { if (el) posMontagem(this, el, kind, a); } catch (e) { console.warn('[375ª] repoligonador', kind, e); } return r; }; f._repol375 = true; f._lod375 = d0._lod375; E._buildDoorOrWindowMesh = f; };
    let k = 0; const iv = setInterval(() => { if (E._buildDoorOrWindowMesh._lod375 || ++k > 20) { porCima(); if (k > 20 || E._buildDoorOrWindowMesh._repol375) clearInterval(iv); } }, 500);
  })(0);
  /* abrir e fechar com E só gira a peça, sem montar o objeto de novo: a caixa ficava fechada na frente da porta aberta. Quem está em caixa é olhado aqui */
  setInterval(() => {
    const V = window.View3D, eng = V && V._engine; if (!INFO.size || !eng || !eng._ready || !V._container || !V._container.isConnected || !V._map) return; const agora = performance.now();
    INFO.forEach((i, id) => {
      if (!i.caixa) return; const o = (V._map[i.kind ? i.kind + 's' : 'objects'] || []).find((x) => x.id === id); if (!o) { INFO.delete(id); return; } const a = aberto(o, i.kind), cx = ehCaixa(i.v); if (i.kind && cx) return;
      if (a === !cx) { i.desde = 0; return; } if (!a) { if (!i.desde) { i.desde = agora; return; } if (agora - i.desde < 1200) return; } i.desde = 0;   /* fechando: espera a peça chegar */
      try { if (i.kind) eng.rebuildAberturaIncremental(i.kind, o, [o.parentWallId]); else eng.rebuildObjectIncremental(o); } catch (e) { i.caixa = false; }
    });
  }, 220);
  /** refaz, aos poucos, os objetos do mapa que usam a chave (tipo ou tipo|modelo); null = todos os que têm nível */
  function refazerNoMapa(ch) {
    const V = window.View3D, eng = V && V._engine, M = eng && eng._ready && V._map; if (!M || !V._container || !V._container.isConnected) return; const bate = (o, kind) => { const k = chaveDe(o, kind); return ch == null ? nivelDe(o, kind).v > 0.001 : k.t === ch || k.chM === ch; };
    const F = (M.objects || []).filter((o) => bate(o)).map((o) => () => eng.rebuildObjectIncremental(o)); ['porta', 'janela'].forEach((kind) => (M[kind + 's'] || []).filter((d) => bate(d, kind)).forEach((d) => F.push(() => eng.rebuildAberturaIncremental && eng.rebuildAberturaIncremental(kind, d, [d.parentWallId]))));
    let i = 0; const lote = () => { const t = performance.now(); while (i < F.length && performance.now() - t < 14) { try { F[i](); } catch (e) { /* segue */ } i++; } if (i < F.length) setTimeout(lote, 16); }; lote();
  }

  // ─────────────────────────── contagens e busca por quantidade ───────────────────────────
  const MC = () => window.MalhaContagem350, CAMPOS = [['faces', 'Faces'], ['arestas', 'Arestas'], ['vertices', 'Vértices'], ['triangulos', 'Triângulos']];
  function conta(topos) { const s = { faces: 0, arestas: 0, vertices: 0, triangulos: 0 }; if (MC()) topos.forEach((t) => { const c = MC().contar(t); Object.keys(s).forEach((k) => { s[k] += +c[k] || 0; }); }); return s; }
  /** contagem num nível, sem mexer no que está na tela */
  function contaEm(T, O, v) {
    const s = { faces: 0, arestas: 0, vertices: 0, triangulos: 0 }, soma = (g, n) => { const r = MC().daGeometria(g); s.faces += r.f * n; s.arestas += r.a * n; s.vertices += r.v * n; s.triangulos += r.t * n; };
    if (v <= 0.001) { O.itens.forEach((i) => soma(i.p.g, i.n)); return s; } if (ehCaixa(v)) return { faces: 6, arestas: 12, vertices: 8, triangulos: 12 };
    const r = buscar(O, v); s.erro = r.erro; O.itens.forEach((i) => {
      if (!r.fino) { soma(r.k >= 0 ? pronta(T, O, i, r) : i.p.g, i.n); return; }   /* as contagens de cada passo ficam guardadas; a malha, não (a busca passa por muitas) */
      const F = F377(), ch = F.chave(i, r, O), M = i.p._ct377 || (i.p._ct377 = new Map()); let c = M.get(ch); if (!c) { const d = MC().daGeometria(F.pronta(T, i, r, O, true)); c = [d.f, d.a, d.v, d.t]; M.set(ch, c); } s.faces += c[0] * i.n; s.arestas += c[1] * i.n; s.vertices += c[2] * i.n; s.triangulos += c[3] * i.n;
    }); return s;
  }
  /** nível que deixa o objeto com a quantidade pedida (a mais próxima sem passar; com `cima`, a primeira que não fica abaixo) */
  function nivelPara(T, O, campo, n, cima) {
    const t0 = contaEm(T, O, 0)[campo]; if (!t0 || n >= t0) return 0; const X = F377(), nivelDe3 = (t) => cl(soltar(Math.log(cl(t, 1, O.tris) / O.tris) / Math.log(LN) / 10), 0, 0.7949);
    if (X) {   /* [377ª] busca pela quantidade de triângulos, de um em um: cada um deles é um estado diferente da malha */
      const m0 = Math.max(4, Math.ceil(O.tris * fracao(0.7949)), X.minimo(O)), em = (t) => contaEm(T, O, nivelDe3(t))[campo]; let a = m0 - 1, b = Math.round(O.tris); if (em(m0) > n) { const bl = contaEm(T, O, 0.8)[campo]; return bl <= n ? 0.8 : nivelDe3(m0); }
      let g = cl(Math.round(O.tris * n / t0), m0, b - 1); while (b - a > 1) { const m = g > a && g < b ? g : (a + b) >> 1, c = em(m); g = 0; if (cima ? c < n : c <= n) a = m; else b = m; } return cima ? (b >= O.tris ? 0 : nivelDe3(b)) : nivelDe3(Math.max(m0, a));
    }
    let a = 0, b = 0.99, v = nivelDaFracao(n / t0), me = null;
    for (let i = 0; i < 12; i++) { const c = contaEm(T, O, v)[campo]; if (c <= n && (!me || c > me.c)) me = { v, c }; if (Math.abs(c - n) <= Math.max(1, n * 0.01)) { me = { v, c }; break; } if (c > n) a = v; else b = v; if (b - a < 0.002) break; const v2 = v + (Math.log(cl(n / Math.max(1, c), 0.01, 100)) / Math.log(LN)) / 10; v = i % 2 === 0 && v2 > a + 0.001 && v2 < b - 0.001 ? v2 : (a + b) / 2; } return me ? me.v : b;
  }

  // ─────────────────────────── os controles (iguais na Apresentação e nas Propriedades) ───────────────────────────
  const snap = () => { try { return localStorage.getItem('repolEncaixar375') !== '0'; } catch (e) { return true; } }, encaixa = (v) => NIV().reduce((a, n) => (Math.abs(n.v - v) < Math.abs(a.v - v) ? n : a), NIV()[0]).v;
  function estilo() {
    if (document.getElementById('repol375-css')) return; const s = document.createElement('style'); s.id = 'repol375-css';
    s.textContent = '.repol375{border:1px solid var(--border,#2a303a);border-radius:8px;padding:6px 9px;margin:8px 0;font-size:12.5px}.repol375>summary{cursor:pointer;font-weight:600}.repol375 .rp-lin{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:6px}.repol375 input[type=range]{flex:1;min-width:120px;width:auto}.repol375 .rp-niv{display:flex;gap:4px;flex-wrap:wrap;margin-top:6px}.repol375 .rp-niv button{width:auto;padding:2px 8px;border-radius:999px;border:1px solid var(--border,#2a303a);background:var(--bg-elev-2,#1d232d);color:inherit;font-size:11.5px;cursor:pointer}.repol375 .rp-niv button.ativo{border-color:var(--accent,#7aa2f7);background:rgba(122,162,247,.2)}.repol375 .rp-qt{display:grid;grid-template-columns:repeat(auto-fit,minmax(104px,1fr));gap:6px;margin-top:6px}.repol375 .rp-qt label{display:flex;flex-direction:column;gap:2px;font-size:11.5px;opacity:.95}.repol375 .rp-qt input{width:100%;min-width:0;box-sizing:border-box}.repol375 .rp-qt small{opacity:.65}.repol375 .rp-est{margin-top:6px;opacity:.85;line-height:1.4}.repol375 .rp-off{opacity:.45;pointer-events:none}.repol375 .rp-pct{min-width:44px;text-align:right;font-weight:600}'; document.head.appendChild(s);
  }
  function htmlControles(v) {
    return '<div class="rp-lin"><input type="range" data-rp="v" min="0" max="100" step="' + (snap() ? 1 : 0.1) + '" value="' + (v * 100).toFixed(1) + '" aria-label="Redução de polígonos" title="0 % = modelo original; 100 % = caixa de 6 faces"><span class="rp-pct" data-rp="pct"></span></div><div class="rp-niv">' + NIV().map((n) => '<button type="button" data-rpn="' + n.v + '" title="' + esc(pct(n.v) + ': ' + (D_NIV[n.id] || n.d || '')) + '">' + esc(n.nome.replace(' (funciona)', '')) + '</button>').join('') + '</div>'
      + '<label class="rp-lin" style="gap:5px" title="Marcado: a barra para só nos níveis acima. Desmarcado: a barra anda de 0,1 em 0,1 % e as quantidades abaixo são seguidas à risca, uma aresta por vez"><input type="checkbox" data-rp="snap"' + (snap() ? ' checked' : '') + '> Encaixar nos níveis</label><div class="rp-qt" title="Escreva a quantidade que quer, ou use as setas do campo: a malha chega nela sem passar">' + CAMPOS.map(([k, r]) => '<label>' + r + '<input type="number" min="4" step="1" data-rpq="' + k + '"><small data-rpo="' + k + '"></small></label>').join('') + '</div><div class="rp-est" data-rp="est"></div><div class="rp-est" data-rp="min" style="font-size:11.5px;opacity:.75"></div>';
  }
  /** liga os controles: f = { ler() → nível, previa(v), dados() → { T, O } | null, texto(v) } */
  function ligarControles(box, f) {
    const q = (s) => box.querySelector(s), ra = q('[data-rp="v"]'); let v = f.ler(), t = 0; const o0 = {};
    const pinta = (completo) => {
      if (document.activeElement !== ra || Math.abs(+ra.value - v * 100) > 1) ra.value = (v * 100).toFixed(1); q('[data-rp="pct"]').textContent = pct(v); box.querySelectorAll('[data-rpn]').forEach((b) => b.classList.toggle('ativo', Math.abs(+b.dataset.rpn - v) < 0.006)); q('[data-rp="est"]').innerHTML = f.texto(v);
      const d = completo ? f.dados() : null; const qt = q('.rp-qt'); if (completo) { qt.classList.toggle('rp-off', !d); if (d && MC()) { const a = contaEm(d.T, d.O, v), z = (d.O._zero = d.O._zero || contaEm(d.T, d.O, 0)); CAMPOS.forEach(([k]) => { const i = q('[data-rpq="' + k + '"]'); if (document.activeElement !== i) i.value = Math.round(a[k]); i._feito377 = Math.round(a[k]); i.max = Math.round(z[k]); q('[data-rpo="' + k + '"]').textContent = 'de ' + fmt(z[k]); o0[k] = z[k]; }); minimos(d, a); } else CAMPOS.forEach(([k]) => { q('[data-rpq="' + k + '"]').value = ''; q('[data-rpo="' + k + '"]').textContent = 'abra o Ver em 3D'; }); }
    };
    /** até onde dá para ir, e quanto a superfície saiu do lugar */
    const minimos = (d, a) => { const X = F377(), e = q('[data-rp="min"]'); if (!X || v >= 0.795) { e.textContent = ''; return; } const m = Math.max(X.minimo(d.O), Math.ceil(d.O.tris * fracao(0.7949))); e.textContent = (a.erro > 0 && v > 0.001 ? 'Maior desvio da superfície: ' + (a.erro < d.O.S ? (a.erro < 0.001 ? (a.erro * 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 }) + ' mm' : a.erro < 0.1 ? (a.erro * 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' mm' : (a.erro * 100).toLocaleString('pt-BR', { maximumFractionDigits: 0 }) + ' cm') : 'no limite') + '. ' : '') + 'Mínimo sem perder a forma: ' + fmt(m) + ' triângulos (abaixo disso, “Blocos principais” ou “Caixa”).'; };
    const muda = (n, ja) => { v = cl(n, 0, 1); pinta(false); clearTimeout(t); t = setTimeout(() => { f.previa(v); pinta(true); }, ja ? 0 : 140); };
    ra.addEventListener('input', () => { const n = +ra.value / 100; muda(snap() ? encaixa(n) : soltar(n)); }); box.querySelectorAll('[data-rpn]').forEach((b) => b.addEventListener('click', () => muda(+b.dataset.rpn, true)));
    q('[data-rp="snap"]').addEventListener('change', (e) => { try { localStorage.setItem('repolEncaixar375', e.target.checked ? '1' : '0'); } catch (er) { /* ignora */ } ra.step = e.target.checked ? 1 : 0.1; if (!e.target.checked && !exato(v) && v > 0.001 && v < 0.79) muda(soltar(v), true); if (e.target.checked && Math.abs(encaixa(v) - v) > 0.004) muda(encaixa(v), true); });
    box.querySelectorAll('[data-rpq]').forEach((i) => i.addEventListener('change', () => { const d = f.dados(), n = Math.round(+i.value); if (!d || !(n > 0)) { pinta(true); return; } q('[data-rp="est"]').textContent = 'Calculando…'; setTimeout(() => { const f = i._feito377, nv = nivelPara(d.T, d.O, i.dataset.rpq, n, f != null && n > f && n - f <= 2 /* seta para cima: vai à próxima quantidade que existe */); if (snap() && Math.abs(encaixa(nv) - nv) > 0.004) { const s = q('[data-rp="snap"]'); s.checked = false; ra.step = 0.1; try { localStorage.setItem('repolEncaixar375', '0'); } catch (e) { /* ignora */ } } i.blur(); muda(nv, true); }, 20); }));
    ['pointerdown', 'mousedown', 'keydown', 'wheel'].forEach((e) => box.addEventListener(e, (x) => x.stopPropagation(), { passive: true })); pinta(true); return { por: (n) => { v = n; pinta(true); }, atual: () => v, pinta };
  }

  // ─────────────────────────── Galeria › Apresentação: o modelo ───────────────────────────
  const AP = { el: null, topos: null, O: null, ch: null, c: null };
  function toposDoEstudio(E) { return (E._group ? E._group.children : []).filter((n) => { let ok = !!(n.userData && n.userData.odObjId); if (!ok) n.traverse((x) => { if (!ok && x.userData && x.userData.pick && /^(object|porta|janela)$/.test(x.userData.pick.type)) ok = true; }); return ok; }); }
  function objDoEstudio(E) { const M = E.mapData || {}; if ((M.portas || []).length) return { o: M.portas[0], kind: 'porta' }; if ((M.janelas || []).length) return { o: M.janelas[0], kind: 'janela' }; return { o: (M.objects || [])[0], kind: null }; }
  function apresentacao(A) {
    const el = A._el, est = A._est; if (!el || !est || !est.engine || !est.engine._group) return; const E = est.engine, T = E.THREE, { o, kind } = objDoEstudio(E); if (!o) return; estilo();
    const topos = toposDoEstudio(E), k = chaveDe(o, kind); if (!topos.length) return; let box = el.querySelector('.repol375'); const aberto = box ? box.open : (() => { try { return localStorage.getItem('repolAberto375') === '1'; } catch (e) { return false; } })(); if (box) box.remove();
    const O = N.levantar(T, topos, (m) => ORIG.get(m), kind ? 0.07 : 0); if (!O.itens.length) return; const c = cfg(), temM = k.m && c[k.chM] != null, temT = c[k.t] != null, salvo = temM ? c[k.chM] : temT ? c[k.t] : 0;
    const alvo = 'm'; let previa = null;   /* [377ª] "Remova o campo 'Vale para'": o nível guardado vale sempre para o modelo mostrado */
    box = document.createElement('details'); box.className = 'repol375'; box.open = aberto;
    box.innerHTML = '<summary title="Diminui os polígonos deste modelo. Vale para todos os objetos dele no mapa, na galeria e no Ver em 3D. O objeto continua funcionando.">🔻 Repoligonador <span data-rp="tit" style="font-weight:400;opacity:.8"></span></summary>' + htmlControles(salvo)
      + '<div class="rp-lin"><button type="button" class="btn sm" data-rp="usar" title="Guarda este nível: o modelo passa a aparecer assim em todo o app">💾 Usar este nível</button><button type="button" class="btn secondary sm" data-rp="rest" title="Volta ao modelo original, com todas as faces">↺ Restaurar</button><button type="button" class="btn secondary sm" data-rp="comp" title="Segure para ver o modelo original">👁 Original</button></div>';
    const ref = el.querySelector('.apres-malha350') || el.querySelector('.apres-med'); ref.parentNode.insertBefore(box, ref.nextSibling);
    const nosso = () => { const x = cfg(), m = k.m && x[k.chM] != null, t = x[k.t] != null; return { v: m ? x[k.chM] : t ? x[k.t] : 0, de: m ? 'm' : t ? 't' : null }; };
    const linha = () => { const m = el.querySelector('.apres-malha350'); if (m && MC()) { const s = conta(toposDoEstudio(E)); m.innerHTML = m.innerHTML.replace(/[\d.]+ faces · [\d.]+ arestas · [\d.]+ vértices · [\d.]+ triângulos/, fmt(s.faces) + ' faces · ' + fmt(s.arestas) + ' arestas · ' + fmt(s.vertices) + ' vértices · ' + fmt(s.triangulos) + ' triângulos'); } };
    const botoes = () => { const n = nosso(), v = previa == null ? n.v : previa, u = box.querySelector('[data-rp="usar"]'), r = box.querySelector('[data-rp="rest"]'); u.disabled = Math.abs(v - n.v) < 0.0005 && (n.de === alvo || (!n.de && v < 0.001)); r.disabled = !n.de && v < 0.001; box.querySelector('[data-rp="comp"]').disabled = v < 0.001; box.querySelector('[data-rp="tit"]').textContent = n.de ? '· ' + (nome(n.v) || pct(n.v)) + (n.de === 't' ? ' (tipo inteiro)' : '') : '· original'; };
    const mostra = (v) => { aplicar(E, topos, v, { obj: o, kind, guardar: true }); A._quadros329 = 0; linha(); };
    const cc = ligarControles(box, { ler: () => salvo, dados: () => ({ T, O }), previa: (v) => { previa = v; mostra(v); botoes(); }, texto: (v) => { const n = nosso(), nm = nome(v), id = (NIV().find((x) => Math.abs(x.v - v) < 0.006) || {}).id; return (nm ? '<b>' + esc(nm) + '</b>: ' + esc(D_NIV[id] || '') + '. ' : 'Fica com cerca de ' + (fracao(v) * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' % dos triângulos. ') + (Math.abs(v - n.v) > 0.0005 ? '<span style="color:#f0b429">Prévia: ainda não guardada.</span>' : n.de ? 'Guardado.' : ''); } });
    box.addEventListener('toggle', () => { try { localStorage.setItem('repolAberto375', box.open ? '1' : '0'); } catch (e) { /* ignora */ } });
    box.querySelector('[data-rp="usar"]').addEventListener('click', () => { const v = cc.atual() /* o que a barra mostra, mesmo que a prévia ainda não tenha saído */, ch = alvo === 't' || !k.m ? k.t : k.chM; const P = { [ch]: v < 0.001 && !(alvo === 'm' && cfg()[k.t] != null) ? null : v }; if (alvo === 't' && k.m) P[k.chM] = null; definirModelos(P).then(() => { previa = null; mostra(nosso().v); cc.por(nosso().v); botoes(); if (window.Utils && Utils.toast) Utils.toast('🔻 ' + (alvo === 't' ? 'Todos os modelos deste tipo ficam' : 'Este modelo fica') + ' em ' + (nome(nosso().v) || pct(nosso().v)) + '.', 'success'); }); });
    box.querySelector('[data-rp="rest"]').addEventListener('click', () => { const n = nosso(), P = {}; if (n.de === 'm') P[k.chM] = null; else if (n.de === 't') P[k.t] = null; definirModelos(P).then(() => { previa = null; mostra(nosso().v); cc.por(nosso().v); botoes(); }); });
    { const b = box.querySelector('[data-rp="comp"]'), ve = (s) => (e) => { e.preventDefault(); mostra(s ? 0 : (previa == null ? nosso().v : previa)); }; b.addEventListener('pointerdown', ve(true)); ['pointerup', 'pointerleave', 'pointercancel'].forEach((x) => b.addEventListener(x, (e) => { if (x === 'pointerleave' && !(e.buttons & 1)) return; ve(false)(e); })); }
    botoes(); Object.assign(AP, { el, topos, O, ch: k.chM, c: cc });
  }
  (function ligarA(n) {
    const A = window.ApresentacaoModelos; if (!A || !A.trocar) { if (n < 300) setTimeout(() => ligarA(n + 1), 300); return; } if (A._repol375) return; A._repol375 = true; const t0 = A.trocar;
    A.trocar = function () { const r = t0.apply(this, arguments), gen = (this._repolG = (this._repolG || 0) + 1), g0 = this._est && this._est.engine && this._est.engine._group, m0 = this._est && this._est.engine && this._est.engine.mapData; const box = this._el && this._el.querySelector('.repol375'); if (box) { box.style.opacity = '.4'; box.inert = true; } let k = 0;
      const olha = () => { if (gen !== this._repolG || !this._el) return; const E = this._est && this._est.engine, c = this._el.querySelector('.apres-carregando'); if (E && E._group && E._group.children.length && (!c || c.style.display === 'none') && (E.mapData !== m0 || E._group !== g0 || k > 12)) { N.pronto().then(() => { try { if (gen === this._repolG) apresentacao(this); } catch (e) { console.warn('[375ª] repoligonador na Apresentação', e); } }); return; } if (++k < 160) setTimeout(olha, 100); }; setTimeout(olha, 60); return r; };
  })(0);

  // ─────────────────────────── Propriedades: o objeto e o texto do nível mostrado ───────────────────────────
  /** o que está sendo mostrado agora e por quê (lista do LOD, modelo, objeto) */
  function textoNivel(o, kind) {
    const L = L351(), q = nivelDe(o, kind), v = L ? (kind ? (L.nivelDe({ tipo: o.tipo && o.tipo !== kind ? String(o.tipo) : kind }) || L.nivelDe({ tipo: kind })) : L.nivelDe(o)) : 0, proprio = q.de === 'objeto', c = window.GraphicsOptimizationConfig ? GraphicsOptimizationConfig.get() : {}, P = [], lista = '“📉 Nível de detalhe dos objetos (LOD)” das Configurações 3D';
    if (proprio) P.push('Mostrado em <b>' + (nome(q.v) ? esc(nome(q.v)) + '</b> (' + pct(q.v) + ')' : pct(q.v) + '</b>') + ', definido só neste objeto.');
    else if (v > 0.001) { const leve = !kind && L.LEVES.has(o.id), det = !kind && L.DET.has(o.id); P.push(det || (!kind && !leve && v >= 0.12 && window.View3D && View3D._engine && View3D._engine._ready) ? 'Mostrado <b>detalhado</b> agora (em uso, aberto ou em edição). Fora disso: <b>' + esc(L.nomeNivel(v)) + '</b> (' + pct(v) + '), pela lista ' + lista + '.' : 'Mostrado em <b>' + esc(L.nomeNivel(v)) + '</b> (' + pct(v) + '), pela lista ' + lista + '.'); }
    else P.push((c.ativo ? 'Este tipo não está na lista ' + lista + ' (ou está em Original)' : 'A lista ' + lista + ' está desligada') + (q.de ? '.' : ': mostrado em <b>Original</b>, com todos os detalhes.'));
    if (q.de === 'modelo' || q.de === 'tipo') P.push('O ' + (q.de === 'tipo' ? 'tipo' : 'modelo') + ' está em <b>' + (nome(q.v) ? esc(nome(q.v)) + '</b> (' + pct(q.v) + ')' : pct(q.v) + '</b>') + ' no Repoligonador da Galeria.'); const l378 = window.LimiteObjeto378 ? LimiteObjeto378.texto(o) : ''; if (l378) P.push(l378); const i = INFO.get(o.id); if (i && i.antes) P.push((ehCaixa(q.v) && !ehCaixa(i.v) ? 'Aberto agora: em Blocos principais até fechar. ' : '') + fmt(i.depois) + ' de ' + fmt(i.antes) + ' triângulos.'); return P.join(' ');
  }
  /** o objeto montado fora da cena, com a malha original (para as quantidades e a busca) */
  let FORA = null;
  function originais(o, kind) {
    const V = window.View3D, eng = V && V._engine; if (!eng || !eng._ready || !eng.THREE || !N.estaPronto() || !V._container || !V._container.isConnected) return null; const c = JSON.parse(JSON.stringify(o)); delete c.repol375; delete c.assado; const s = kind + JSON.stringify(c); if (FORA && FORA.s === s && FORA.eng === eng) return FORA.r;
    const T = eng.THREE, raiz = new T.Group(), F = Object.create(eng); Object.assign(F, { _group: raiz, pickables: [], _pickMeshes: [], _pcRuntime: new Map(), _pcCabosMeshes: [], _dynamicLights: [], _odMoveis: new Set(), _odGiro: new Set(), _glassMeshesAtivos: [], _doorRuntime: new Map(), _lod351Falso: true, _semRepol375: true }); F._maxLuzesReais = () => 0;
    try { if (kind) F._buildDoorOrWindowMesh(c, kind, eng.mapData); else F._buildOneObjectMesh(c, false, 0x78c8ff); } catch (e) { return null; } const r = { T, raiz, O: N.levantar(T, raiz.children.slice(), null, kind ? 0.07 : 0) }; if (!r.O.itens.length) return null; FORA = { s, eng, r }; return r;
  }
  const TIPO_PN = { object: 'objects', porta: 'portas', janela: 'janelas' };
  function propriedades() {
    document.querySelectorAll('.map2d-props-panel[data-entity-id]').forEach((pn) => {
      const k = pn.dataset.panelType, col = TIPO_PN[k]; if (!col || !pn.isConnected || pn.style.display === 'none' || !window.Guias375) return; const o = Guias375.achar(k, pn.dataset.entityId); if (!o) return; const kind = k === 'object' ? null : k; let box = pn.querySelector(':scope .repol375');
      if (box && box._id === o.id) { const q = nivelDe(o, kind), sg = q.v + '|' + q.de + '|' + textoNivel(o, kind); if (box._sg !== sg && !box.contains(document.activeElement)) { box._sg = sg; box._c.por(q.v); box._atual(); } return; } if (box) box.remove(); estilo();
      box = document.createElement('details'); box.className = 'repol375 map-panel-section'; box._id = o.id; box.innerHTML = '<summary title="Quantos polígonos este objeto mostra">🔻 Nível de detalhe (polígonos)</summary><div class="rp-est" data-rp="lod"></div>' + htmlControles(nivelDe(o, kind).v) + '<div class="rp-lin"><button type="button" class="btn secondary sm" data-rp="rest" title="Tira o nível próprio: o objeto volta a seguir o modelo e a lista do LOD">↺ Restaurar</button></div>';
      const lugar = pn.querySelector('.assadorUi-pp') || pn.querySelector('.map-panel-section'), pai = lugar ? lugar.parentNode : pn; pai.insertBefore(box, lugar ? lugar.nextSibling : null); const lod = box.querySelector('[data-rp="lod"]'), rest = box.querySelector('[data-rp="rest"]');
      const vivo = () => Guias375.achar(k, box._id) || o; box._atual = () => { const x = vivo(); lod.innerHTML = textoNivel(x, kind); rest.disabled = !(x.repol375 && x.repol375.v != null); };
      box._c = ligarControles(box, { ler: () => nivelDe(vivo(), kind).v, dados: () => (box.open ? originais(vivo(), kind) : null), previa: (v) => { Guias375.gravar(k, box._id, { repol375: { v: guardaV(v) } }, '🔻 Nível de detalhe do objeto'); if (kind) refazAbertura(kind, box._id); setTimeout(box._atual, 260); }, texto: (v) => { const nm = nome(v), id = (NIV().find((x) => Math.abs(x.v - v) < 0.006) || {}).id; return nm ? '<b>' + esc(nm) + '</b>: ' + esc(D_NIV[id] || '') + '.' : 'Fica com cerca de ' + (fracao(v) * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' % dos triângulos.'; } });
      box.addEventListener('toggle', () => { if (box.open) { box._c.pinta(true); box._atual(); } }); rest.addEventListener('click', () => { Guias375.gravar(k, box._id, { repol375: null }, '↺ Nível de detalhe do objeto'); if (kind) refazAbertura(kind, box._id); setTimeout(() => { box._c.por(nivelDe(vivo(), kind).v); box._atual(); }, 120); }); box._atual(); box._sg = null;
    });
  }
  function refazAbertura(kind, id) { setTimeout(() => { try { const E = window.View3D && View3D._engine, d = E && E.mapData && (E.mapData[kind + 's'] || []).find((x) => x.id === id); if (d && E.rebuildAberturaIncremental && View3D._container && View3D._container.isConnected) E.rebuildAberturaIncremental(kind, d, [d.parentWallId]); } catch (e) { /* ignora */ } }, 60); }
  setInterval(() => { try { propriedades(); } catch (e) { /* a janela de propriedades nunca depende disto */ } }, 700); (function reg(n) { if (window.AoPainel332) AoPainel332(() => { try { propriedades(); } catch (e) { /* ignora */ } }); else if (n < 80) setTimeout(() => reg(n + 1), 250); })(0);

  // ─────────────────────────── Configurações 3D › LOD: os modelos com nível guardado ───────────────────────────
  function lista() {
    const c = cfg(), ks = Object.keys(c), sig = JSON.stringify(c); document.querySelectorAll('#mc-lod351').forEach((d) => {
      let b = d.querySelector('.rp-lista'); if (b && b.dataset.sig === sig) return; if (!b) { b = document.createElement('div'); b.className = 'rp-lista'; b.style.cssText = 'margin-top:8px;padding-top:6px;border-top:1px dashed rgba(148,163,184,.35);font-size:12.5px'; d.appendChild(b); b.addEventListener('click', (e) => { const x = e.target.closest('[data-rpx]'); if (!x) return; if (x.dataset.rpx === '*') { const P = {}; Object.keys(cfg()).forEach((k) => { P[k] = null; }); definirModelos(P).then(lista); } else definirModelo(x.dataset.rpx, null).then(lista); }); } b.dataset.sig = sig;
      const rot = (ch) => { const [t, m] = ch.split('|'), R = window.ObjDet && ObjDet.REG && ObjDet.REG[t], mm = R && R.modelos && m && R.modelos[m], K = t === 'porta' ? window.DOOR_TYPES : t === 'janela' ? window.WINDOW_TYPES : null; return ((R && R.rotulo) || (L351() && L351().rotuloTipo ? L351().rotuloTipo(t) : t)) + (m ? ' › ' + ((mm && mm.rotulo) || (K && K[m] && K[m].label) || m) : ' (tipo inteiro)'); };
      b.innerHTML = '<b title="Definidos em Acessar modelos › Galeria › Apresentação › 🔻 Repoligonador">🔻 Modelos repoligonados (' + ks.length + ')</b>' + (ks.length ? ks.map((ch) => '<div style="display:flex;gap:6px;align-items:center;margin-top:3px"><span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis">' + esc(rot(ch)) + '</span><span style="opacity:.8">' + esc(nome(c[ch]) || '') + ' ' + pct(c[ch]) + '</span><button type="button" class="btn secondary sm" data-rpx="' + esc(ch) + '" title="Volta ao modelo original">↺</button></div>').join('') + (ks.length > 1 ? '<button type="button" class="btn secondary sm" data-rpx="*" style="margin-top:5px">↺ Restaurar todos</button>' : '') : '<div style="opacity:.7;margin-top:3px">Nenhum. A redução por modelo fica em Acessar modelos › Galeria › Apresentação.</div>');
    });
  }
  setInterval(() => { try { lista(); } catch (e) { /* ignora */ } }, 1100);

  window.Repol375 = { nivelDe, definirModelo, definirModelos, aplicar, fracao, nivelDaFracao, nome, textoNivel, contaEm, nivelPara, originais, refazerNoMapa, toposDoEstudio, INFO, ORIG, AP };
})();
