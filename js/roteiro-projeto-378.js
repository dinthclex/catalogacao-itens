/* ============================================================================================================================================
 * js/roteiro-projeto-378.js — [378ª rodada, lote 8] JANELA "🧭 ITENS DO PROJETO" (window.Roteiro378)
 *
 * Pedido (verbatim): "Em cada andar, coloque alguma coisa diferente. O objetivo é usar todos os itens do catálogo de objetos para testá-los e
 * verificar se estão funcionando."
 *
 * CAUSA de precisar de uma janela: o projeto do catálogo tem mais de 11 mil peças em oito abas. Sem uma lista não dá para saber o que já foi visto,
 * onde está cada modelo, nem descobrir qual deixou de montar, de se mexer, de receber água ou energia depois de uma mudança no app.
 *
 * O QUE TEM
 *  • Todas as peças do mapa aberto por andar e sala (ou por categoria e tipo), com quantas cópias há de cada modelo, e a troca de aba do projeto.
 *  • 📍 vai até a peça (cada clique, a próxima cópia); ▶ usa a peça sem precisar mirar nela (as mesmas ações da tecla E); 🧪 testa; ✏️ anota defeito.
 *  • Teste de cada peça, sozinho e em fatias (o app não trava): monta no 3D num motor à parte, desenho no 2D, partes que mexem, água (enche e
 *    esvazia), energia, rede e, nos computadores, se ligam. "Testar todas as abas" abre e testa uma por uma.
 *  • 🚶 Percorrer: leva de peça em peça, com os botões na barra dos modos especiais e a saída sempre à vista (regra da 378ª).
 *  • Modelos da Galeria que ainda não estão no projeto, com o botão que os põe numa aba nova.
 *  • 📋 Relatório em texto, com as falhas e as anotações.
 * Funciona em qualquer mapa. No do projeto, os nomes de andares e salas vêm de map.roteiro378 = { v, projeto, nome, andares, areas:[{ n, k, r }] }.
 *
 * DESEMPENHO: com a janela fechada nada roda. As linhas de uma sala só são criadas quando ela é aberta; o teste usa fatias de 14 ms por quadro.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.Roteiro378) return;
  const W = (n) => window[n], cl = (v, a, b) => Math.max(a, Math.min(b, v)), nf = (v) => (+v || 0).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const V3 = () => W('View3D'), em3D = () => { const v = V3(); return !!(v && v._engine && v._container && v._container.isConnected); };
  const toast = (t, tipo, ms) => { try { Utils.toast(t, { type: tipo || 'info', duration: ms || 3200 }); } catch (e) { /* ignora */ } };
  const mapa = () => { if (em3D()) return V3()._map || V3()._engine.mapData || null; const M = W('MapView'); return (M && M._map) || null; };
  const plural = (n, a, b) => nf(n) + ' ' + (n === 1 ? a : b);

  /* ═════════════ que peça é, como se chama e onde está ═════════════ */
  const modelo = (o) => { const D = W('ObjDet') && ObjDet.REG && ObjDet.REG[o.tipo]; try { return D && D.modelos ? ObjDet.modeloDe(o) || '' : ''; } catch (e) { return o.modelo || ''; } };
  /** a mesma chave dos cartões da Galeria: 'tipo|modelo', 'porta|ferr:vidro'… */
  const chaveDe = (o, kind) => (kind === 'object' ? o.tipo + '|' + modelo(o) : kind + '|ferr:' + (o.tipo || 'padrao'));
  const ROT = new Map(), curto = (s) => { const r = String(s || '').replace(/\s*[(:—].*$/, '').trim() || String(s || ''); return r.length > 60 ? r.slice(0, 58) + '…' : r; };
  function rotulo(ch) {
    let r = ROT.get(ch); if (r) return r; const i = ch.indexOf('|'), t = ch.slice(0, i), k = ch.slice(i + 1), D = W('ObjDet') && ObjDet.REG && ObjDet.REG[t], I = W('Icons') || {}, ex = (I.MAP_OBJECT_EXTRAS || {})[t] || (I.MAP_OBJECTS || {})[t];
    if (k.indexOf('ferr:') === 0) { const TT = t === 'porta' ? W('DOOR_TYPES') : W('WINDOW_TYPES'), d = (TT || {})[k.slice(5)]; r = { t: t === 'porta' ? 'Porta' : 'Janela', m: (d && d.label) || k.slice(5) }; }
    else { const ks = D && D.modelos ? Object.keys(D.modelos) : [], m = k && D && D.modelos && D.modelos[k]; r = { t: curto((D && D.rotulo) || (ex && ex.label) || (I.labelForAnyKey && I.labelForAnyKey(t) !== t && I.labelForAnyKey(t)) || (t === 'texto3d' ? 'Texto 3D' : t)), m: ks.length > 1 && m ? m.rotulo || k : '' }; }
    ROT.set(ch, r); return r;
  }
  const nomeDe = (ch) => { const r = rotulo(ch); return r.m && r.m.toLowerCase().indexOf(r.t.toLowerCase()) !== 0 ? r.t + ': ' + r.m : r.m || r.t; };
  const nomeAndar = (R, k) => { const a = R && R.andares && R.andares[k], b = k === 0 ? 'Térreo' : k < 0 ? (k < -1 ? -k + 'º subsolo' : 'Subsolo') : k + 'º andar'; return a ? (k > 0 || k < 0 ? b + ' · ' : '') + a : b; };
  function andarDe(o, R) { const e = o.edificio && o.edificio.andar; if (e != null && Number.isFinite(+e)) return +e; if (R && !R.andares) return 0; try { if (W('Mapping') && Mapping.andarEfetivo) return Mapping.andarEfetivo(o) || 0; } catch (er) { /* fica com o piso */ } return +o.piso || 0; }
  /** todas as peças do mapa, com o andar, a sala e a chave de cada uma */
  function indice(m) {
    const R = m.roteiro378 || null, AR = new Map(), L = [], porId = new Map(), linhas = new Map(); ((R && R.areas) || []).forEach((a, i) => { const k = a.k == null ? '*' : +a.k; if (!AR.has(k)) AR.set(k, []); AR.get(k).push([i, a.r]); });
    const sala = (o, k) => { for (const q of [AR.get(k), AR.get('*')]) { if (q) for (const [i, r] of q) if (o.x >= r[0] - 0.02 && o.x <= r[2] + 0.02 && o.y >= r[1] - 0.02 && o.y <= r[3] + 0.02) return i; } return -1; };
    const pos = (o, kind) => { const k = andarDe(o, R), a = sala(o, k), ch = chaveDe(o, kind), it = { id: o.id, o, kind, k, a, ch }; L.push(it); porId.set(o.id, it); const q = k + '/' + a + '/' + ch; let l = linhas.get(q); if (!l) linhas.set(q, l = { q, k, a, ch, its: [] }); l.its.push(it); it.l = l; };
    (m.objects || []).forEach((o) => { if (o && o.tipo && o.visibility !== false && o.tipo !== 'setor-render') pos(o, 'object'); }); (m.portas || []).forEach((o) => pos(o, 'porta')); (m.janelas || []).forEach((o) => pos(o, 'janela'));
    return { m, R, L, porId, linhas, modelos: new Set(L.map((x) => x.ch)).size };
  }
  const nomeSala = (X, a) => { const r = X.R && X.R.areas && X.R.areas[a]; return r ? r.n : X.R && X.R.areas ? (X.R.fora || 'Corredores e áreas comuns') : 'Peças do andar'; };
  const onde = (X, it) => (X.R && X.R.andares || it.k ? nomeAndar(X.R, it.k) + ' · ' : '') + nomeSala(X, it.a);

  /* ═════════════ ir até a peça e usar ═════════════ */
  function ir(it) {
    const BG = W('BuscaGeral340'), m = mapa(), o = it.o; if (!BG || !m) return; let d = { W: +o.largura || 0.6, D: +o.profundidade || 0.6, H: +o.altura || 1 };
    if (it.kind === 'object') try { const D = ObjDet.REG[o.tipo], md = D && D.modelos && D.modelos[modelo(o)], z = md && ObjDet.medidas(o, null, md); if (z && z.W) d = z; } catch (e) { /* fica com as do objeto */ }
    let y = 0; try { y = it.kind === 'object' ? Mapping.yGlobalObjeto(m, o) : (+o.piso || 0) * (+m.alturaPiso || 2.8) + (it.kind === 'janela' ? +o.alturaPeitoril || 0 : 0); } catch (e) { y = +o.elevacao || 0; }
    const e = { kind: it.kind, id: o.id, mundo: true, x: +o.x || 0, z: +o.y || 0, y, piso: o.piso || 0, raio: cl(Math.max(d.W, d.D) / 2, 0.2, 400), W: d.W, D: d.D, alt: d.H || 1, rotulo: nomeDe(it.ch) };
    const tr = it.kind === 'object' && BG.doTracado ? BG.doTracado(m, o) : null; if (tr) Object.assign(e, tr);   /* cano, calha e tubo de esgoto: vai ao meio do trecho mais comprido */
    try { if (em3D()) BG.irPara3D(V3(), e); else if (W('MapView')) BG.irPara2D(MapView, e); } catch (er) { console.warn('[Roteiro378] ir até a peça', er); }
  }
  const nosDe = (o) => { const v = V3(), eng = v && v._engine; if (!eng || !eng._group) return []; try { if (W('Desempenho') && Desempenho.nos) { const l = Desempenho.nos(eng, o); if (l && l.length) return l; } } catch (e) { /* procura na cena */ } return eng._group.children.filter((n) => { let ok = false; n.traverse((x) => { if (!ok && x.userData && x.userData.pick && x.userData.pick.ref && x.userData.pick.ref.id === o.id) ok = true; }); return ok; }); };
  /** as ações da tecla E de uma peça, sem mirar nela: cada parte da malha é oferecida às interações registradas, como a mira faria */
  function acoes(nos, o, erros) {
    const v = V3(), I = W('Interacao'), T = v && v._engine && v._engine.THREE, S = new Map(), vis = new Set(); if (!I || !T || !nos.length) return []; let n = 0; const bx = new T.Box3();
    nos.forEach((raizN) => raizN.traverse((x) => {
      if (!x.isMesh || n > 70 || !x.geometry) return; let movel = null, parte = null, raiz = null, p = x; while (p) { const u = p.userData || {}; if (!movel && u.odMovel) movel = p; if (!parte && u.parte) parte = u.parte; if (u.odTipo) { raiz = p; break; } p = p.parent; }
      const q = (parte || '') + '|' + (movel ? movel.userData.odMovel.chave : '') + (parte || movel ? '' : '|' + (vis.size < 6 ? x.id : '')); if (vis.has(q)) return; vis.add(q); n++;
      let c = null; try { bx.setFromObject(x); c = bx.getCenter(new T.Vector3()); } catch (e) { c = new T.Vector3(); } const m = { malha: x, face: { normal: new T.Vector3(0, 0, 1) }, ponto: c, dist: 1, obj: o, movel, parte, raiz };
      I.handlers.forEach((h) => { let r = null; try { r = h.alvo(m, v); } catch (e) { if (erros) erros.push(h.id + ': ' + e.message); return; } [].concat(r || []).forEach((a) => { if (!a || !a.rotulo || typeof a.executar !== 'function') return; const ch = h.id + '|' + String(a.rotulo).replace(/\d+([.,]\d+)?/g, '#'); if (S.size < 40 && !S.has(ch)) S.set(ch, { rotulo: String(a.rotulo), executar: a.executar }); }); });
    })); return [...S.values()];
  }
  /** abre a lista de ações da peça (3D) ou usa por 8 segundos (peça de água, no 2D) */
  function usar(it, alvo) {
    const A = W('Agua378'), J = W('Agua378Janela'), R = A && A.rede && A.rede(), a = R && R.ap.get(it.id);
    if (!em3D()) { if (a && J && J.usar(a, true)) { setTimeout(() => J.usar(a, false), 8000); toast(nomeDe(it.ch) + ': em uso por 8 segundos.'); } else toast('No mapa 2D dá para usar só as peças de água. Abra o Ver em 3D para as outras.', 'warn'); return; }
    const mostra = () => { const L = acoes(nosDe(it.o), it.o); if (!L.length) { toast(nomeDe(it.ch) + ' não tem ação própria.'); return; } if (L.length === 1 || !alvo) { try { L[0].executar(); } catch (e) { toast('Falhou ao usar: ' + e.message, 'danger'); } return; }
      alvo.innerHTML = L.map((x, i) => '<button type="button" class="btn sm secondary" data-ac="' + i + '">' + esc(x.rotulo) + '</button>').join(''); alvo._L = L; alvo.hidden = false; };
    if (nosDe(it.o).length) { mostra(); return; } toast('Indo até a peça para usar…'); ir(it); const t0 = performance.now(), iv = setInterval(() => { if (nosDe(it.o).length) { clearInterval(iv); setTimeout(mostra, 300); } else if (performance.now() - t0 > 20000) clearInterval(iv); }, 400);
  }

  /* ═════════════ testes ═════════════ */
  const T = { rodando: null, parar: false, fase: '', feito: 0, total: 0, abas: null }, RES = new Map();   /* id do mapa → Map(id da peça → resultado) */
  const resDe = (m) => { if (!RES.has(m.id)) RES.set(m.id, new Map()); return RES.get(m.id); };
  const respira = () => new Promise((r) => setTimeout(r, 0));
  /** desvia console.error durante f(): vários construtores e o registro de tipos engolem o erro e só avisam no console */
  function ouvindo(f) { const er = [], ce = console.error; console.error = function () { er.push([...arguments].map((x) => (x && x.message) || String(x)).join(' ').slice(0, 220)); return ce.apply(console, arguments); }; try { f(); } catch (e) { er.push(e.message || String(e)); } finally { console.error = ce; } return er; }
  let EST = null, CHAO2 = null;
  async function motor() { if (!EST) { EST = W('ObjDocs') && ObjDocs._criarEstudio ? ObjDocs._criarEstudio(64, 48, { chaoDoMapa: true, galeria: true }) : Promise.reject(new Error('o motor 3D não está disponível')); EST.catch(() => { EST = null; }); } return (await EST).engine; }
  function soltaMotor() { const e = EST; EST = null; if (e) e.then((x) => x.dispose()).catch(() => {}); }
  const assina = (it) => { const o = it.o, c = {}; Object.keys(o).forEach((k) => { if (!/^(id|x|y|angulo|nome|criadoEm|edificioId|edificio|elevacao|piso|semY0|layerId|itemIds|parentWallId|posAoLongoDaParede|_.*|eletrica|rede|infra)$/.test(k)) c[k] = o[k]; }); return it.ch + JSON.stringify(c); };
  const estadoNo = (g) => { let s = ''; g.traverse((x) => { s += x.position.toArray().map((v) => v.toFixed(4)) + ';' + x.quaternion.toArray().map((v) => v.toFixed(4)) + ';' + x.scale.toArray().map((v) => v.toFixed(3)) + (x.visible ? 1 : 0); if (x.isInstancedMesh && x.instanceMatrix) s += x.instanceMatrix.version; }); return s; };
  /** monta a peça fora da cena e confere: malha, medidas, partes que mexem */
  function provar3D(eng, it, m) {
    const Th = eng.THREE, raiz = new Th.Group(), F = Object.create(eng), r = { falhas: [], mexe: [], malhas: 0, tri: 0 }, c = JSON.parse(JSON.stringify(it.o)); delete c.repol375; delete c.assado;
    const mini = Object.assign({}, m, { objects: it.kind === 'object' ? [c] : [], portas: it.kind === 'porta' ? [c] : [], janelas: it.kind === 'janela' ? [c] : [], walls: it.kind === 'object' ? [] : (m.walls || []).filter((w) => w.id === c.parentWallId) });
    Object.assign(F, { _group: raiz, mapData: mini, pickables: [], _pickMeshes: [], _pcRuntime: new Map(), _pcCabosMeshes: [], _dynamicLights: [], _odMoveis: new Set(), _odGiro: new Set(), _glassMeshesAtivos: [], _doorRuntime: new Map(), _lod351Falso: true, _semRepol375: true }); F._maxLuzesReais = () => 0;
    const er = ouvindo(() => { if (it.kind === 'object') F._buildOneObjectMesh(c, false, 0x78c8ff); else F._buildDoorOrWindowMesh(c, it.kind, mini); }); if (er.length) r.falhas.push('ao montar: ' + er[0]);
    raiz.updateMatrixWorld(true); let ruim = false; raiz.traverse((x) => { if (!x.visible || !(x.isMesh || x.isLine || x.isPoints || x.isSprite)) return; r.malhas++; const g = x.geometry, n = g ? (g.index ? g.index.count : g.attributes && g.attributes.position ? g.attributes.position.count : 0) : 0; if (x.isMesh) r.tri += n / 3 * (x.isInstancedMesh ? x.count : 1); if (g && g.attributes && g.attributes.position) { if (!g.boundingSphere) try { g.computeBoundingSphere(); } catch (e) { ruim = true; } if (g.boundingSphere && !Number.isFinite(g.boundingSphere.radius)) ruim = true; } });
    if (!r.malhas) r.falhas.push('não aparece no 3D'); if (ruim) r.falhas.push('malha com medida inválida');
    const OD = W('ObjDet'); F._odMoveis.forEach((g) => { const mv = g.userData.odMovel; if (!mv) return; const nm = String((Array.isArray(mv.rotulos) && mv.rotulos[0]) || mv.rotulo || mv.tipo || 'parte').replace(/^(abrir|fechar|levantar|baixar|puxar|girar|virar|ligar) (a |o |as |os )?/i, ''), k0 = mv.k || 0, a = estadoNo(g), e2 = ouvindo(() => OD.aplicarPose(g, k0 > 0.5 ? 0 : 1)), b = estadoNo(g); ouvindo(() => OD.aplicarPose(g, k0)); if (e2.length) r.falhas.push(nm + ' com erro ao mexer: ' + e2[0]); else if (/NaN|Infinity/.test(b)) r.falhas.push(nm + ' vai para uma posição inválida'); else if (a === b && !mv.semPose) r.falhas.push(nm + ' não se mexe'); r.mexe.push(nm); });
    r.raiz = raiz; r.c = c; return r;
  }
  /** desenha a peça no 2D num quadro à parte e confere se algo foi pintado */
  function provar2D(it, m) {
    if (it.kind !== 'object' || !W('Map2DRenderer') || !W('Mapping')) return null; const o = it.o; if (o.calha && o.calha.pontos || o.esgoto && o.esgoto.pontos) return null;   /* rotas de tubo e cabo: desenhadas pela ferramenta delas */
    if (!CHAO2) { const cv = document.createElement('canvas'); cv.width = cv.height = 72; const x = cv.getContext('2d', { willReadFrequently: true }); CHAO2 = { cv, x, R: new Map2DRenderer(cv) }; CHAO2.R.ctx = x; }
    const { x, R } = CHAO2, q = Object.assign({}, o, { angulo: 0 }); if (!(+q.largura > 0) && W('R367c') && R367c.garantirReceita) R367c.garantirReceita(q); let L = 0.5; try { const f = Mapping.objectFootprintFor(q); L = Math.max(+f.largura || 0, +f.profundidade || 0, (+f.raio || 0) * 2, 0.03); } catch (e) { /* 0,5 m */ }
    R.mapData = m; R.view = { cx: o.x, cy: o.y, zoom: 56 / L, rot: 0 }; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 72, 72); const er = ouvindo(() => { x.save(); R._drawFormaShape(x, q, 36, 36, false); x.restore(); }); if (er.length) return er[0];
    const d = x.getImageData(0, 0, 72, 72).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 8) n++; return n > 6 ? '' : 'não aparece no 2D';
  }
  const FONTE = { poe: 'pelo cabo de rede', tomada: 'pela tomada', bateria: 'pela bateria', ups: 'pelo nobreak', ideal: 'sem simulação elétrica' };
  function provarRede(it, m) {
    const o = it.o, r = {}; if (it.kind !== 'object') return r; const I = W('InfraRede'), E = W('Eletrica'), P = W('PCSim'), st = E && E.estado && E.estado.mapaId === m.id && E.estado.res ? E.estado : null;
    try { const d = I && I.def(o), sp = W('RedeEquip') && RedeEquip.ehEquipRede && RedeEquip.ehEquipRede(o.tipo) ? RedeEquip.especificar(o.tipo) : null, eq = !!sp && (/^(switch|ap)$/.test(sp.familia) || (/^(storage|nobreak)$/.test(sp.familia) && !!(o.rede && o.rede.ligado)));   /* patch panel, guia, bandeja, espelho: peças sem energia */ if (d || eq) { const s = I.status(m, o); r.energia = { ok: s.energia.ok, t: s.energia.ok ? 'energia ' + (FONTE[s.energia.fonte] || 'ok') : 'sem energia: ' + s.energia.motivo }; if (d && I.portas(o).some((p) => p.tipo === 'rj45')) r.rede = { ok: !!(s.rede && s.rede.link), t: s.rede && s.rede.link ? 'na rede' + (s.ip ? ', ' + s.ip : '') : 'sem ligação de rede' }; } } catch (e) { r.energia = { ok: false, t: 'erro na energia: ' + e.message }; }
    if (!r.energia && st && E.classeDe) { const c = E.classeDe(o.tipo); if (/^(lampada|tomada|aparelho)$/.test(c)) { const on = st.res.alimentados.has(o.id); r.energia = { ok: on || o.ligado === false, t: on ? 'com energia' : o.ligado === false ? 'apagada' : 'sem energia no circuito' }; } }
    try { const c = P && P.classeDe && P.classeDe(o.tipo); if (/^(gabinete|notebook|desktop)$/.test(c)) { const s = P.checkSystemFunctionality(m, o); r.pc = { ok: !!(s && s.hasPower && s.podeBootar !== false), t: s && s.hasPower && s.podeBootar !== false ? 'liga' : 'não liga: ' + ((s && s.motivos && s.motivos[0]) || 'sem energia') }; } } catch (e) { r.pc = { ok: false, t: 'erro ao ligar: ' + e.message }; }
    return r;
  }
  const temAgua = (id) => { const A = W('Agua378'), R = A && A.rede && A.rede(); return !!(R && (R.ap.has(id) || R.canos.has(id) || R.tubos.has(id))); };
  function fecha(r) { r.ok = !r.falhas.length && !(r.agua && !r.agua.ok) && !(r.pc && !r.pc.ok); r.aviso = [r.energia, r.rede].filter((x) => x && !x.ok).map((x) => x.t); r.quando = Date.now(); return r; }
  /** testa as peças pedidas (todas as do mapa, se não vier lista). Devolve { total, ok, falhas } */
  function testar(lista) {
    if (T.rodando) return T.rodando; const m = mapa(); if (!m) return Promise.resolve(null); const X = indice(m), L = lista || X.L, res = resDe(m), tudo = !lista || lista.length > 60, cache = new Map(), c2 = new Map(); T.parar = false; T.feito = 0; T.total = L.length; T.m = m; T.fase = 'Preparando';
    const mudou = () => { if (S.j) andamento(); };
    T.rodando = (async () => {
      const eng = await motor(); if (eng._ready === false && eng._loadPromise) await eng._loadPromise; const P = W('Preparo376') || {}, tipos = [...new Set(L.map((x) => x.o.tipo))].filter((t) => P[t]); if (tipos.length) { T.fase = 'Abrindo imagens e textos'; mudou(); await Promise.race([Promise.all(tipos.map((t) => { try { return Promise.resolve(P[t](modelo(L.find((x) => x.o.tipo === t).o))).catch(() => {}); } catch (e) { return null; } })), new Promise((r) => setTimeout(r, 12000))]); }
      T.fase = 'Montando e mexendo'; mudou(); let fim = performance.now() + 14;
      for (const it of L) {
        if (T.parar) return null; const s = assina(it); let r = cache.get(s);
        if (!r) { r = provar3D(eng, it, m); r.usa = em3D() ? acoes(r.raiz.children, r.c).map((a) => a.rotulo) : null; delete r.raiz; delete r.c; let d = c2.get(it.ch); if (d === undefined) c2.set(it.ch, d = provar2D(it, m)); r.d2 = d; if (d) r.falhas.push(d === 'não aparece no 2D' ? d : 'no 2D: ' + d); cache.set(s, r); }
        res.set(it.id, Object.assign({}, r, { falhas: r.falhas.slice() })); T.feito++; if (performance.now() > fim) { mudou(); await respira(); fim = performance.now() + 14; }
      }
      const ag = L.filter((x) => x.kind === 'object' && temAgua(x.id)), J = W('Agua378Janela');
      if (ag.length && J && !T.parar) { T.fase = 'Enchendo e esvaziando a água'; mudou(); const q = await J.testar(tudo ? {} : { ids: ag.map((x) => x.id) }); if (q) { q.pecas.concat(q.canos || []).forEach((p) => { const r = res.get(p.id); if (r) r.agua = { ok: p.ok, t: p.ok ? (p.comps ? plural(p.comps.length, 'compartimento encheu e esvaziou', 'compartimentos encheram e esvaziaram') : 'com água') : p.motivo || 'sem água' }; }); } }
      T.fase = 'Conferindo energia e rede'; mudou(); fim = performance.now() + 14; for (const it of L) { if (T.parar) return null; const r = res.get(it.id); Object.assign(r, provarRede(it, m)); fecha(r); if (performance.now() > fim) { await respira(); fim = performance.now() + 14; } }
      const ruins = L.filter((x) => !res.get(x.id).ok).length; return { total: L.length, ok: L.length - ruins, falhas: ruins };
    })().catch((e) => { console.warn('[Roteiro378] teste', e); toast('O teste parou: ' + e.message, 'danger'); return null; }).finally(() => { T.rodando = null; T.fase = ''; L.forEach((x) => { const r = res.get(x.id); if (r && !r.quando) res.delete(x.id); }); if (!T.abas) soltaMotor(); if (S.j) desenhar(); });
    if (S.j) andamento(); return T.rodando;
  }
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  async function abrirAba(id) { const m = mapa(); if (m && m.id === id) return true; if (em3D()) { await DB.setCurrentMap(id); await App.openView3D(id); } else await App369.abrirMapa(id); const t0 = performance.now(); while (performance.now() - t0 < 60000) { const q = mapa(); if (q && q.id === id && (!em3D() || V3()._engine._ready)) { await espera(em3D() ? 1500 : 500); return true; } await espera(200); } return false; }
  /** abre e testa uma por uma as abas do projeto */
  async function testarAbas() { if (T.rodando || T.abas) return null; const L = await abas(), volta = mapa() && mapa().id; T.abas = { L, i: 0, r: [] }; try { for (let i = 0; i < L.length; i++) { T.abas.i = i; if (S.j) andamento(); if (!(await abrirAba(L[i].id))) { T.abas.r.push({ nome: L[i].nome, erro: 'não abriu' }); continue; } if (S.j) desenhar(); const r = await testar(); if (!r) break; T.abas.r.push(Object.assign({ nome: L[i].nome }, r)); } } finally { S.abas = T.abas.r; T.abas = null; soltaMotor(); if (volta) await abrirAba(volta); if (S.j) desenhar(); } return S.abas; }

  /* ═════════════ abas do projeto e modelos que faltam ═════════════ */
  const nomeMapa = (m) => { try { return Mapping.displayName ? Mapping.displayName(m) : m.nome || m.id; } catch (e) { return m.nome || m.id; } };
  async function todos() { const m = mapa(), p = m && m.roteiro378 && m.roteiro378.projeto; if (!m) return []; if (!p) return [m]; try { return (await DB.getAllMaps()).filter((x) => x.roteiro378 && x.roteiro378.projeto === p); } catch (e) { return [m]; } }
  async function abas() { return (await todos()).map((m) => ({ id: m.id, nome: (m.roteiro378 && m.roteiro378.nome) || nomeMapa(m), ordem: m.roteiro378 && m.roteiro378.ordem || 0 })).sort((a, b) => a.ordem - b.ordem); }
  /** cartões da Galeria sem nenhuma peça nas abas do projeto */
  async function faltam() {
    const tem = new Set(); (await todos()).forEach((m) => { (m.objects || []).forEach((o) => { tem.add(chaveDe(o, 'object')); const g = o.modular && o.modular.origem; if (g && g.tipo) tem.add(chaveDe(g, 'object')); (o.pecas378 || []).forEach((k) => tem.add(k)); }); (m.portas || []).forEach((o) => { tem.add(chaveDe(o, 'porta')); tem.add('porta|'); }); (m.janelas || []).forEach((o) => { tem.add(chaveDe(o, 'janela')); tem.add('janela|'); }); if ((m.walls || []).length) tem.add('parede|'); });
    const ex = W('Icons') && Icons._objetosExcluidos, ts = Object.keys(W('OBJECT3D_PROFILES') || {}).filter((t) => !(ex && ex.has(t))), C = GaleriaModelos.cartoes(ts, (t) => rotulo(t + '|').t); return { total: C.length, falta: C.map((c) => c.tipo + '|' + (c.modelo || '')).filter((k) => !tem.has(k)) };
  }
  /** põe os que faltam numa aba nova, em fileiras, com as mesmas configurações 3D do projeto */
  async function porNovidades(L) {
    const m0 = mapa(), n = await DB.addMap({ nome: ((m0.roteiro378 && m0.roteiro378.nome) || nomeMapa(m0)).split(' — ')[0] + ' — Novidades' }); if (m0.config3d378) n.config3d378 = JSON.parse(JSON.stringify(m0.config3d378)); n.roteiro378 = { v: 1, projeto: (m0.roteiro378 && m0.roteiro378.projeto) || 'mapa-' + m0.id, nome: 'Novidades', ordem: 99 }; if (!m0.roteiro378) { m0.roteiro378 = { v: 1, projeto: n.roteiro378.projeto, nome: nomeMapa(m0) }; await DB.saveMap(m0, { immediate: true }); }
    let x = 0, z = 0, fila = 0; const erros = []; L.forEach((ch) => { const i = ch.indexOf('|'), t = ch.slice(0, i), k = ch.slice(i + 1); try { if (k.indexOf('ferr:') === 0) { const TT = t === 'porta' ? DOOR_TYPES : WINDOW_TYPES, d = TT[k.slice(5)] || {}, l = +d.largura || 1.2, w = Mapping.addWall(n, x, z, x + l + 1, z, { height: 2.8 }); Mapping[t === 'porta' ? 'addDoor' : 'addWindow'](n, x + l / 2 + 0.5, z, { parentWallId: w.id, posAoLongoDaParede: l / 2 + 0.5, tipo: k.slice(5), largura: l, altura: d.altura }); x += l + 2; fila = Math.max(fila, 1.5); } else { const D = ObjDet.REG[t], md = D && D.modelos && D.modelos[k], w = (md && md.w) || 1, d = (md && md.d) || 1; Mapping.addObject(n, x + w / 2, z + d / 2, t, k ? { modelo: k } : {}); x += w + 1; fila = Math.max(fila, d); } } catch (e) { erros.push(ch + ': ' + e.message); } if (x > 30) { x = 0; z += fila + 1.5; fila = 0; } });
    await DB.saveMap(n, { immediate: true }); if (erros.length) console.warn('[Roteiro378] novidades', erros); return n;
  }

  /* ═════════════ 🚶 percorrer (modo especial) ═════════════ */
  const P = { L: null, i: 0 };
  function percorrer(L, i) { if (!L.length) { toast('Nada para percorrer com esse filtro.', 'warn'); return; } P.L = L; P.i = i || 0; if (S.j) S.j.fechar(); ir(P.L[P.i].its[0]); }
  function passo(d) { if (!P.L) return; P.i = (P.i + d + P.L.length) % P.L.length; ir(P.L[P.i].its[0]); }
  async function testarUm(it) { const m = mapa(); await testar([it]); const r = resDe(m).get(it.id); if (r) toast((r.ok ? '✔ ' : '✖ ') + nomeDe(it.ch) + ': ' + detalhe(r), r.ok ? 'info' : 'danger', 7000); }
  function anotar(it) { const m = mapa(); if (!m) return; const R = m.roteiro378 = m.roteiro378 || { v: 1 }, N = R.notas = R.notas || {}, t = window.prompt('O que está errado com "' + nomeDe(it.ch) + '"? (vazio apaga a anotação)', N[it.id] || ''); if (t == null) return; if (t.trim()) N[it.id] = t.trim().slice(0, 400); else delete N[it.id]; try { DB.saveMap(m); } catch (e) { /* ignora */ } if (S.j) desenhar(); else toast(t.trim() ? '✏️ Anotado. Aparece na janela Itens do projeto e no relatório.' : 'Anotação apagada.'); }

  /* ═════════════ janela ═════════════ */
  const S = { j: null, ver: 'lugar', filtro: '', chip: 'todos', abertos: new Set(), X: null, vez: new Map(), mapas: [], falta: null };
  const CHIPS = [['todos', 'Todos'], ['novo', 'Não testados'], ['ruim', 'Com defeito'], ['aviso', 'Sem energia ou rede'], ['nota', 'Com anotação'], ['mexe', 'Que se mexem'], ['agua', 'Com água']];
  function estilo() {
    if (document.getElementById('rt378-css')) return; const s = document.createElement('style'); s.id = 'rt378-css';
    s.textContent = '.rt378 .jCorpo{min-height:280px}.rt378 details{border:1px solid var(--border,#3a4250);border-radius:8px;margin:5px 0;padding:3px 8px}.rt378 details details{border-width:0 0 0 2px;border-radius:0;margin:3px 0 3px 4px}.rt378 summary{cursor:pointer;font-weight:600;padding:3px 0}.rt378 summary small{font-weight:400;color:var(--text-dim,#9aa4b2);margin-left:6px}'
      + '.rt378 .rt-l{display:grid;grid-template-columns:18px minmax(0,1fr) auto;gap:3px 8px;align-items:center;border-top:1px solid var(--border,#3a4250);padding:4px 0;content-visibility:auto;contain-intrinsic-size:auto 40px}.rt378 .rt-l small{color:var(--text-dim,#9aa4b2)}.rt378 .rt-l .rt-m{grid-column:2/-1;display:flex;gap:4px;flex-wrap:wrap}.rt378 .rt-l .rt-m[hidden]{display:none}'
      + '.rt378 .rt-b{display:flex;gap:4px}.rt378 .rt-b .btn,.rt378 .rt-m .btn,.rt378 .rt-ch .btn{padding:2px 7px;font-size:12px;min-height:0}.rt378 .rt-ch{display:flex;gap:4px;flex-wrap:wrap;margin:6px 0}.rt378 .rt-ch [aria-pressed=true]{outline:2px solid var(--primary,#4f8cff);font-weight:600}.rt378 .ok{color:#22a55b}.rt378 .no{color:#e0533d}.rt378 .av{color:#c98a1b}'
      + '.rt378 .rt-p{height:8px;border-radius:4px;background:rgba(127,140,160,.25);overflow:hidden;flex:1;min-width:90px}.rt378 .rt-p i{display:block;height:100%;background:var(--primary,#4f8cff);transform-origin:left;transform:scaleX(0)}.rt378 label{display:inline-flex;gap:6px;align-items:center}.rt378 .rt-nota{color:#c98a1b;font-size:12px;overflow-wrap:anywhere}'
      + '.rt378.rt-lado{width:min(430px,94vw)!important}@media (max-width:640px){.rt378 .rt-l{grid-template-columns:18px minmax(0,1fr)}.rt378 .rt-b{grid-column:2}}';
    document.head.appendChild(s);
  }
  const btn = (a, rot, tit, ex) => '<button type="button" class="btn sm secondary" data-a="' + a + '"' + (tit ? ' title="' + esc(tit) + '"' : '') + (ex || '') + '>' + rot + '</button>';
  const detalhe = (r) => { const p = []; if (r.falhas.length) p.push(r.falhas.slice(0, 3).join('; ')); if (r.agua && !r.agua.ok) p.push('água: ' + r.agua.t); if (r.pc) p.push(r.pc.t); if (r.agua && r.agua.ok) p.push(r.agua.t); if (r.energia) p.push(r.energia.t); if (r.rede) p.push(r.rede.t); if (r.mexe.length) p.push('mexe: ' + [...new Set(r.mexe)].slice(0, 5).join(', ') + (r.mexe.length > 5 ? '…' : '')); if (r.usa && r.usa.length) p.push('E: ' + r.usa.slice(0, 3).join(', ') + (r.usa.length > 3 ? ' e mais ' + (r.usa.length - 3) : '')); p.push(nf(Math.round(r.tri)) + ' triângulos'); return p.join(' · '); };
  /** estado de uma linha: o pior das cópias dela */
  function estadoL(l, res) { let feito = 0, ruim = null, av = null, um = null; l.its.forEach((it) => { const r = res.get(it.id); if (!r || !r.quando) return; feito++; um = um || r; if (!r.ok) ruim = ruim || r; else if (r.aviso.length) av = av || r; }); return { feito, ruim, av, r: ruim || av || um }; }
  function passa(l, X, res, N) {
    if (S.filtro) { const f = S.filtro; if (!l.txt) l.txt = (nomeDe(l.ch) + ' ' + l.ch + ' ' + nomeSala(X, l.a) + ' ' + nomeAndar(X.R, l.k)).toLowerCase(); if (!f.split(/\s+/).every((p) => l.txt.includes(p) || l.its.some((it) => String(it.o.nome || '').toLowerCase().includes(p)))) return false; }
    if (S.chip === 'todos') return true; if (S.chip === 'nota') return l.its.some((it) => N[it.id]); if (S.chip === 'agua') return l.its.some((it) => temAgua(it.id)); const e = estadoL(l, res);
    return S.chip === 'novo' ? e.feito < l.its.length : S.chip === 'ruim' ? !!e.ruim : S.chip === 'aviso' ? !!e.av || !!(e.ruim && e.ruim.aviso.length) : S.chip === 'mexe' ? !!(e.r && e.r.mexe.length) : true;
  }
  function linhaHtml(l, res, N) { const e = estadoL(l, res), r = rotulo(l.ch), nt = l.its.filter((it) => N[it.id]).map((it) => N[it.id]), n = l.its.length; return '<div class="rt-l" data-q="' + esc(l.q) + '"><span class="' + (e.ruim ? 'no' : e.av ? 'av' : e.feito ? 'ok' : '') + '" title="' + (e.ruim ? 'Com defeito' : e.av ? 'Funciona, mas está sem energia ou sem rede' : e.feito ? 'Passou no teste' : 'Não testado') + '">' + (e.ruim ? '✖' : e.av ? '▲' : e.feito ? '✔' : '○') + '</span><div><b>' + esc(r.t) + '</b>' + (r.m ? ' <small>' + esc(r.m) + '</small>' : '') + (n > 1 ? ' <small>× ' + n + '</small>' : '') + (e.r ? '<br><small>' + esc(detalhe(e.r)) + '</small>' : '') + (nt.length ? '<div class="rt-nota">✏️ ' + esc(nt.join(' | ')) + '</div>' : '') + '</div><div class="rt-b">' + btn('ir', '📍', n > 1 ? 'Ir até a peça; clicar de novo vai à próxima das ' + n : 'Ir até a peça') + btn('usar', '▶', 'Usar a peça: as mesmas ações da tecla E') + btn('testar1', '🧪', 'Testar esta peça') + btn('nota', '✏️', 'Anotar um defeito') + '</div><div class="rt-m" hidden></div></div>'; }
  /** grupos (andar › sala ou categoria › tipo), já filtrados */
  function grupos(X) {
    const m = X.m, res = resDe(m), N = (X.R && X.R.notas) || {}, G = new Map(); X.linhas.forEach((l) => { if (!passa(l, X, res, N)) return; let a, b, na, nb, oa, ob; if (S.ver === 'lugar') { a = 'k' + l.k; b = a + '/' + l.a; na = nomeAndar(X.R, l.k); nb = nomeSala(X, l.a); oa = l.k; ob = l.a < 0 ? 1e6 : l.a; } else { const t = l.ch.slice(0, l.ch.indexOf('|')), C = W('ObjCategorias') && ObjCategorias.deChave(t); a = 'c' + (C ? C.id : ''); b = a + '/' + t; na = C ? (C.icone ? C.icone + ' ' : '') + C.label : 'Outros'; nb = rotulo(t + '|').t; oa = na; ob = nb; }
      let g = G.get(a); if (!g) G.set(a, g = { id: a, n: na, o: oa, F: new Map() }); let f = g.F.get(b); if (!f) g.F.set(b, f = { id: b, n: nb, o: ob, L: [] }); f.L.push(l); }); const cmp = (x, y) => (typeof x.o === 'number' && typeof y.o === 'number' ? x.o - y.o : String(x.o).localeCompare(String(y.o), 'pt-BR')); return [...G.values()].sort(cmp).map((g) => ({ id: g.id, n: g.n, F: [...g.F.values()].sort(cmp) }));
  }
  const conta = (L, res) => { let pecas = 0, ok = 0, no = 0; L.forEach((l) => { pecas += l.its.length; const e = estadoL(l, res); if (e.ruim) no++; else if (e.feito === l.its.length) ok++; }); return plural(L.length, 'modelo', 'modelos') + ', ' + plural(pecas, 'peça', 'peças') + (ok ? ' · <span class="ok">✔ ' + ok + '</span>' : '') + (no ? ' · <span class="no">✖ ' + no + '</span>' : ''); };
  function desenhar() {
    if (!S.j || !S.j.el.isConnected) return; const c = S.j.corpo, m = mapa(), foco = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.f === 'filtro', sel = foco ? document.activeElement.selectionStart : 0, rola = c.scrollTop;
    if (!m) { c.innerHTML = '<div class="jDica">Abra um mapa (2D ou 3D) para ver as peças dele.</div>'; S.j.rod.innerHTML = ''; return; }
    const X = S.X = indice(m), res = resDe(m); S.j.el.querySelector('.jSub').textContent = plural(X.L.length, 'peça', 'peças') + ', ' + plural(X.modelos, 'modelo', 'modelos') + ' neste mapa';
    c.innerHTML = '<div class="jLinha">' + (S.mapas.length > 1 ? '<label>Aba <select data-f="aba">' + S.mapas.map((x) => '<option value="' + esc(x.id) + '"' + (x.id === m.id ? ' selected' : '') + '>' + esc(x.nome) + '</option>').join('') + '</select></label>' : '') + '<label>Por <select data-f="ver"><option value="lugar"' + (S.ver === 'lugar' ? ' selected' : '') + '>andar e sala</option><option value="tipo"' + (S.ver === 'tipo' ? ' selected' : '') + '>categoria e tipo</option></select></label><input type="text" data-f="filtro" placeholder="Filtrar por nome, tipo, sala ou andar" style="flex:1;min-width:170px" value="' + esc(S.filtro) + '"></div>'
      + '<div class="rt-ch" role="group" aria-label="Mostrar">' + CHIPS.map((x) => '<button type="button" class="btn sm secondary" data-chip="' + x[0] + '" aria-pressed="' + (S.chip === x[0]) + '">' + x[1] + '</button>').join('') + '</div><div data-r="lista"></div>'; lista(); if (foco) { const i = c.querySelector('[data-f="filtro"]'); i.focus(); try { i.setSelectionRange(sel, sel); } catch (e) { /* ignora */ } } c.scrollTop = rola; rodape(res, X);
  }
  function lista() {
    const X = S.X, q = S.j.corpo.querySelector('[data-r="lista"]'), res = resDe(X.m), N = (X.R && X.R.notas) || {}, G = grupos(X), n = G.reduce((s, g) => s + g.F.reduce((a, f) => a + f.L.length, 0), 0), abre = (S.filtro || S.chip !== 'todos') && n <= 300; S.L = [].concat(...G.map((g) => [].concat(...g.F.map((f) => f.L))));
    q.innerHTML = (S.abas ? '<div class="jLinha"><b>Todas as abas:</b> ' + S.abas.map((a) => esc(a.nome) + ' <span class="' + (a.erro || a.falhas ? 'no' : 'ok') + '">' + (a.erro || nf(a.ok) + ' de ' + nf(a.total)) + '</span>').join(' · ') + '</div>' : '') + (S.falta ? faltaHtml() : '') + (G.map((g) => { const so = g.F.length === 1; return '<details data-g="' + esc(g.id) + '"' + (abre || G.length === 1 || S.abertos.has(g.id) ? ' open' : '') + '><summary>' + esc(g.n) + ' <small>' + conta([].concat(...g.F.map((f) => f.L)), res) + '</small></summary>' + g.F.map((f) => '<details data-g="' + esc(f.id) + '"' + (abre || so || S.abertos.has(f.id) ? ' open' : '') + '><summary>' + esc(f.n) + ' <small>' + conta(f.L, res) + '</small></summary><div></div></details>').join('') + '</details>'; }).join('') || '<div class="jDica">' + (S.chip === 'mexe' || S.chip === 'ruim' || S.chip === 'aviso' ? 'Nada aqui. Este filtro usa o resultado do teste: rode 🧪 Testar tudo.' : 'Nada com esse filtro.') + '</div>');
    const F = new Map(); G.forEach((g) => g.F.forEach((f) => F.set(f.id, f))); q.querySelectorAll('details[data-g]').forEach((d) => { const f = F.get(d.dataset.g), enche = () => { if (!f || !d.open) return; const cx = d.lastElementChild; if (cx.firstChild) return; cx.innerHTML = f.L.slice(0, 500).map((l) => linhaHtml(l, res, N)).join('') + (f.L.length > 500 ? '<div class="jDica">Mostrando 500 de ' + f.L.length + ': use o filtro.</div>' : ''); }; d.addEventListener('toggle', () => { if (d.open) S.abertos.add(d.dataset.g); else S.abertos.delete(d.dataset.g); enche(); }); enche(); });
  }
  const faltaHtml = () => { const f = S.falta; return '<div class="jLinha"><b>' + nf(f.total - f.falta.length) + ' de ' + nf(f.total) + '</b> modelos da Galeria estão no projeto.' + (f.falta.length ? ' ' + btn('porNovos', '➕ Pôr os ' + f.falta.length + ' que faltam numa aba nova', 'Cria a aba "Novidades" com os modelos que ainda não estão em nenhuma aba, com as mesmas configurações 3D') : '') + '</div>' + (f.falta.length ? '<details><summary>Os que faltam <small>' + f.falta.length + '</small></summary><div class="jDica">' + f.falta.slice(0, 300).map((k) => esc(nomeDe(k))).join(' · ') + (f.falta.length > 300 ? '…' : '') + '</div></details>' : ''); };
  function rodape(res, X) {
    const r = S.j.rod, rod = T.rodando || T.abas; r.innerHTML = '<span class="jDica" data-r="fase"></span><div class="rt-p" data-r="barra" hidden><i></i></div><span style="flex:1"></span>' + (rod ? btn('parar', '⏹ Parar') : btn('testar', '🧪 Testar ' + (S.filtro || S.chip !== 'todos' ? 'os da lista' : 'tudo'), 'Monta cada peça num motor à parte, mexe as partes, desenha no 2D, enche e esvazia a água e confere energia e rede. Nada muda no mapa.') + (S.mapas.length > 1 ? btn('abas', '🧪 Todas as abas', 'Abre cada aba do projeto e testa tudo nela') : '') + btn('percorrer', '🚶 Percorrer', 'Vai de peça em peça, com os botões na barra embaixo') + btn('copiar', '📋 Relatório', 'Copia as falhas, os avisos e as anotações em texto') + btn('faltam', '🗂️ Faltam no projeto', 'Modelos da Galeria que ainda não estão em nenhuma aba do projeto'));
    andamento(X);
  }
  function andamento() {
    if (!S.j || !S.j.el.isConnected) return; const f = S.j.rod.querySelector('[data-r="fase"]'), b = S.j.rod.querySelector('[data-r="barra"]'), pr = T.abas ? 'Aba ' + (T.abas.i + 1) + ' de ' + T.abas.L.length + ' · ' : ''; if (!f) return;
    if ((T.rodando || T.abas) && !S.j.rod.querySelector('[data-a="parar"]')) { rodape(); return; } let t = ''; if (T.rodando) t = pr + T.fase + (T.feito < T.total ? ': ' + nf(T.feito) + ' de ' + nf(T.total) : ''); else if (T.abas) t = pr + 'abrindo'; else { const res = S.X && resDe(S.X.m); let n = 0, no = 0; if (res) res.forEach((r) => { if (!r.quando) return; n++; if (!r.ok) no++; }); t = n ? plural(n, 'peça testada', 'peças testadas') + ', ' + (no ? no + ' com defeito' : 'nenhuma com defeito') : 'Nenhuma peça testada ainda'; }
    if (f._t !== t) { f._t = t; f.textContent = t; } const on = !!T.rodando; if (b.hidden === on) b.hidden = !on; if (on) { const v = 'scaleX(' + (T.total ? T.feito / T.total : 0).toFixed(3) + ')'; if (b._v !== v) { b._v = v; b.firstChild.style.transform = v; } }
  }
  function relatorio() {
    const X = S.X || indice(mapa()), res = resDe(X.m), N = (X.R && X.R.notas) || {}, L = [], p = (l, r) => L.push('- ' + nomeDe(l.ch) + ' (' + l.ch + (l.its.length > 1 ? ', × ' + l.its.length : '') + ') — ' + onde(X, l.its[0]) + ': ' + r); let n = 0, no = 0; res.forEach((r) => { if (r.quando) { n++; if (!r.ok) no++; } });
    L.push('# Itens do projeto: ' + nomeMapa(X.m), '', X.L.length + ' peças, ' + X.modelos + ' modelos; ' + n + ' testadas, ' + no + ' com defeito.'); const E = [...X.linhas.values()].map((l) => [l, estadoL(l, res)]), a = E.filter((x) => x[1].ruim), v = E.filter((x) => !x[1].ruim && x[1].av), t = E.filter((x) => x[0].its.some((it) => N[it.id]));
    if (a.length) { L.push('', '## Com defeito'); a.forEach(([l, e]) => p(l, detalhe(e.ruim))); } if (v.length) { L.push('', '## Sem energia ou sem rede'); v.forEach(([l, e]) => p(l, e.av.aviso.join('; '))); } if (t.length) { L.push('', '## Anotações'); t.forEach(([l]) => p(l, l.its.map((it) => N[it.id]).filter(Boolean).join(' | '))); } if (S.abas) { L.push('', '## Todas as abas'); S.abas.forEach((x) => L.push('- ' + x.nome + ': ' + (x.erro || x.ok + ' de ' + x.total + ' peças passaram'))); } return L.join('\n');
  }
  const linhaDe = (e) => { const d = e.closest('[data-q]'); return d && S.X ? { d, l: S.X.linhas.get(d.dataset.q) } : null; };
  /** encosta a janela no canto para a peça visitada ficar à vista */
  function encostar() { const el = S.j && S.j.el; if (!el || el.classList.contains('rt-lado')) return; el.classList.add('rt-lado'); const w = Math.min(430, innerWidth * 0.94); el.style.transform = 'none'; el.style.left = Math.max(4, innerWidth - w - 10) + 'px'; el.style.top = '70px'; el.style.maxHeight = 'calc(100vh - 150px)'; }
  async function clique(e) {
    const ch = e.target.closest('[data-chip]'); if (ch) { S.chip = ch.dataset.chip; desenhar(); return; } const ac = e.target.closest('[data-ac]'); if (ac) { const L = ac.parentNode._L; try { L[+ac.dataset.ac].executar(); } catch (er) { toast('Falhou ao usar: ' + er.message, 'danger'); } return; }
    const b = e.target.closest('[data-a]'); if (!b || b.dataset.a === 'fechar') return; const q = b.dataset.a, x = linhaDe(b), l = x && x.l;
    if (l) { const i = (S.vez.get(l.q) || 0) % l.its.length, it = l.its[i]; if (q === 'ir') { S.vez.set(l.q, i + 1); encostar(); ir(it); if (l.its.length > 1) toast(nomeDe(l.ch) + ': ' + (i + 1) + ' de ' + l.its.length, 'info', 1600); } else if (q === 'usar') { encostar(); usar(l.its[Math.max(0, (S.vez.get(l.q) || 1) - 1) % l.its.length], x.d.querySelector('.rt-m')); } else if (q === 'testar1') testar(l.its.slice(0, 40)); else if (q === 'nota') anotar(it); return; }
    if (q === 'testar') testar(S.filtro || S.chip !== 'todos' ? [].concat(...S.L.map((y) => y.its)) : null); else if (q === 'abas') testarAbas(); else if (q === 'parar') { T.parar = true; if (T.abas) T.abas.L.length = T.abas.i + 1; } else if (q === 'percorrer') percorrer(S.L.slice()); else if (q === 'copiar') toast((await Utils.copyToClipboard(relatorio())) ? '📋 Relatório copiado.' : 'Não deu para copiar.');
    else if (q === 'faltam') { if (S.falta) S.falta = null; else { b.disabled = true; try { S.falta = await faltam(); } catch (er) { toast('Não deu para conferir: ' + er.message, 'danger'); } } desenhar(); } else if (q === 'porNovos') { b.disabled = true; const n = await porNovidades(S.falta.falta); S.falta = null; S.mapas = await abas(); toast('Aba "Novidades" criada.'); await abrirAba(n.id); desenhar(); }
  }
  let tf = 0;
  function abrir() {
    if (!W('Ferr344')) return null; estilo(); if (S.j && S.j.el.isConnected) { desenhar(); return S.j; } try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ }
    S.j = Ferr344.janela({ classe: 'rt378', titulo: '🧭 Itens do projeto', sub: '', largura: 820, aoFechar: () => { S.j = null; } }); const el = S.j.el; el.addEventListener('click', clique);
    el.addEventListener('change', async (e) => { const f = e.target.dataset && e.target.dataset.f; if (f === 'ver') { S.ver = e.target.value; desenhar(); } else if (f === 'aba') { const id = e.target.value; e.target.disabled = true; await abrirAba(id); S.abertos.clear(); desenhar(); } });
    el.addEventListener('input', (e) => { if (!e.target.dataset || e.target.dataset.f !== 'filtro') return; S.filtro = e.target.value.trim().toLowerCase(); clearTimeout(tf); tf = setTimeout(() => { if (S.j) { lista(); rodape(); } }, 180); });
    abas().then((L) => { S.mapas = L; if (S.j) desenhar(); }); const m = mapa(); if (m && !S.abertos.size && em3D()) { try { const c = V3()._camera, X = indice(m), H = +m.alturaPiso || 2.8, k = X.R && X.R.andares ? Math.floor((c.y - 0.6) / H) : 0; S.abertos.add('k' + k); const i = ((X.R && X.R.areas) || []).findIndex((a) => (a.k == null || +a.k === k) && c.x >= a.r[0] && c.x <= a.r[2] && c.z >= a.r[1] && c.z <= a.r[3]); if (i >= 0) S.abertos.add('k' + k + '/' + i); } catch (e) { /* abre tudo fechado */ } }
    desenhar(); return S.j;
  }

  /* ═════════════ onde abrir e barra do modo ═════════════ */
  (function botao(n) { const F = W('Ferr344'); if (!F) { if (n < 100) setTimeout(() => botao(n + 1), 300); return; } F.botao({ id: 'roteiro378', html: '🧭 Itens do projeto', titulo: 'Todas as peças do mapa por andar e sala: ir até cada uma, usar, testar e anotar defeito', aoClicar: () => abrir() }); })(0);
  (function modos(n) {
    const M = W('Modos378'); if (!M) { if (n < 100) setTimeout(() => modos(n + 1), 300); return; } const at = () => P.L && P.L[P.i], it = () => at().its[0];
    M.registrar({ id: 'roteiro378', onde: '*', rot: '🚶 Percorrer os itens', fixo: true, nome: () => '🚶 ' + (at() ? nomeDe(at().ch) : ''), conta: () => { const n = String(P.L.length); return String(P.i + 1).padStart(n.length, '\u2007') + ' de ' + n; }, ativo: () => { if (P.L && !mapa()) P.L = null; return P.L ? { i: P.i, d: em3D(), n: P.L.length } : null; },
      itens: (c) => [{ t: '⏮', f: 'peça anterior', a: () => passo(-1), foco: true, antes: true }, { t: '⏭', f: 'próxima peça', a: () => passo(1), foco: true }].concat(c.d ? [{ t: 'E', f: 'usar a peça da mira', k: 'KeyE' }] : []).concat([{ t: '🧪', f: 'testar esta', a: () => testarUm(it()) }, { t: '✏️', f: 'anotar defeito', a: () => anotar(it()) }, { t: '🧭', f: 'lista de itens', a: () => abrir() }]), sair: () => ({ t: '✕', f: 'parar de percorrer', a: () => { P.L = null; } }), texto: () => 'Vai de peça em peça do mapa. Abre em 🧭 Itens do projeto › Percorrer.' });
  })(0);
  window.Roteiro378 = { abrir, fechar: () => { if (S.j) S.j.fechar(); }, indice, testar, testarAbas, faltam, porNovidades, percorrer, parar: () => { P.L = null; }, passo, relatorio, ir, usar, acoes, nosDe, resultado: (m) => resDe(m || mapa()), chaveDe, nomeDe, abas, abrirAba, estado: S, andamento: T, modo: P };
})();
