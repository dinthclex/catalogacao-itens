/* js/conter-375.js — [375ª K] UM OBJETO DENTRO DO OUTRO (window.Conter375)
 *
 * Pedido (verbatim): "Deve ser possível guardar folhas (existe o objeto folha no cenário, são essas folhas) nelas. No objeto arquivo (que já
 * existe no cenário), deve ser possível guardar folhas e objetos dentre de suas gavetas. Incluisve as pastas de arquivos com folhas dentro (um
 * dentro do outro mesmo). Implemente uma sistemática de um objeto conter outros objetos. Uma sistemática para abrir e fechar a pasta e acessar
 * as sua(s) parte(s)."
 *
 * CAUSA de não dar antes: o "guardado" que existia (dentroDe, js/interacao.js) só amarra a posição de um objeto solto à gaveta por cima da qual ele
 * foi posto; nada guardava de verdade um objeto em outro, e a folha de papel nem passava por ele.
 *
 * O QUE FAZ
 *  • obj.conteudo375 = { compartimento: [ item, … ] }. Cada item é o próprio objeto guardado (tipo, modelo, texto, cor…), com o conteudo375 DELE:
 *    folha dentro da pasta, pasta dentro da gaveta, quantos níveis houver. O item sai do mapa ao entrar e volta igual ao sair. Vai junto ao
 *    exportar, copiar e desfazer, porque é um campo do objeto.
 *  • Quem contém: tipos registrados (registrar(tipo, def): pastas e o Arquivo de aço) e QUALQUER objeto com obj.conter375 = { on, cap } — caixa
 *    marcada na seção 🎛️ Interações da janela de propriedades.
 *  • Ver em 3D: com um objeto ou uma folha na mão, mire a pasta/gaveta ABERTA e aperte E: entra. De mãos livres, E → "ver o que tem dentro":
 *    janela com a lista (pegar, pôr ao lado, abrir o que está dentro, ler a folha).
 *  • 2D: a janela de propriedades tem "📦 Dentro dele", com o mesmo acesso e "guardar um objeto do mapa".
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Conter375) return;
  const V3 = () => window.View3D, MV = () => window.MapView, OD = () => window.ObjDet;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const toast = (t, ty) => { try { Utils.toast(t, { type: ty || 'ok', duration: 2600 }); } catch (e) { /* ignora */ } };
  const cop = (o) => JSON.parse(JSON.stringify(o)), DEFS = {}, FORA = ['id', 'x', 'y', 'piso', 'elevacao', 'angulo', 'semY0', 'layerId', 'criadoEm', 'atualizadoEm', '_naoEmpilhar', '_elevAuto', 'dentroDe', 'noMural', 'naParede362'];
  const mapas = () => { const L = []; [V3() && V3()._map, V3() && V3()._engine && V3()._engine.mapData, MV() && MV()._map].forEach((m) => { if (m && L.indexOf(m) < 0) L.push(m); }); return L; };
  const vivo = (id) => { for (const m of mapas()) { const o = (m.objects || []).find((x) => x.id === id); if (o) return o; } return null; };

  /** def: { nome, comps(o) → [{ id, rotulo, cap }], aberto(o, comp), abrir(o, comp), mirado(m) → comp | null, aceita(item, o, comp) → true | motivo } */
  function registrar(tipo, def) { DEFS[tipo] = def; }
  const LIVRE = { nome: 'objeto', comps: (o) => [{ id: 'dentro', rotulo: 'dentro', cap: Math.max(1, +((o.conter375 || {}).cap) || 20) }], aberto: () => true, abrir() {}, mirado: () => 'dentro', aceita: () => true };
  const defDe = (o) => (o ? DEFS[o.tipo] || ((o.conter375 || (window.Interacoes375 && Interacoes375.doModelo(o).conter) || {}).on ? LIVRE : null) : null);
  const lista = (o, comp) => (o && o.conteudo375 && o.conteudo375[comp]) || [];
  const total = (o) => Object.values((o && o.conteudo375) || {}).reduce((s, l) => s + l.length, 0);
  function nomeDe(it) {
    if (it.tipo === 'folha-papel') { const t = String(it.texto || '').trim().split('\n')[0]; return '📄 Folha' + (t ? ' — ' + t.slice(0, 40) : ''); }
    const R = OD() && OD().REG[it.tipo], m = R && R.modelos[it.modelo || R.padrao]; return (DEFS[it.tipo] ? '📁 ' : '📦 ') + (it.nome || (m && m.rotulo) || (R && R.rotulo) || it.tipo);
  }
  /* medidas do item: não entra o que é maior do que o lugar */
  function medida(it) { if (it.tipo === 'folha-papel') return [0.297, 0.21, 0.0002]; const R = OD() && OD().REG[it.tipo], m = (R && R.modelos[it.modelo || R.padrao]) || {}; return [+it.largura || m.w || 0.2, +it.profundidade || m.d || 0.2, +it.altura || m.h || 0.1].sort((a, b) => b - a); }
  function podeGuardar(o, comp, it) {
    const d = defDe(o); if (!d) return 'Este objeto não guarda outros.'; const c = d.comps(o).find((x) => x.id === comp); if (!c) return 'Lugar desconhecido.';
    if (it.id && it.id === o.id) return 'Um objeto não cabe dentro dele mesmo.'; if (lista(o, comp).length >= c.cap) return 'Está cheio (' + c.cap + ').';
    if (c.interno) { const a = medida(it), b = c.interno.slice().sort((x, y) => y - x); if (a.some((v, i) => v > b[i] + 0.004)) return 'Não cabe: ' + nomeDe(it).slice(3) + ' tem ' + a.map((v) => Math.round(v * 1000) / 10).join(' × ') + ' cm.'; }
    return d.aceita ? d.aceita(it, o, comp) : true;
  }
  function gravar(o, conteudo) {
    const v = Object.keys(conteudo).some((k) => conteudo[k].length) ? conteudo : undefined;
    if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, { conteudo375: v });
    mapas().forEach((m) => { const x = (m.objects || []).find((q) => q.id === o.id); if (x) { if (v) x.conteudo375 = cop(v); else delete x.conteudo375; } }); if (v) o.conteudo375 = cop(v); else delete o.conteudo375;
    try { if (MV() && MV()._map && MV()._saveMap) MV()._saveMap('📦 conteúdo'); } catch (e) { /* ignora */ }
    try { const E = V3() && V3()._engine, x = vivo(o.id); if (E && E._ready !== false && x && E.rebuildObjectIncremental) E.rebuildObjectIncremental(x); } catch (e) { /* ignora */ }
  }
  /** item limpo (sem posição) a partir de um objeto do mapa */
  function doObjeto(ob) { const it = {}; Object.keys(ob).forEach((k) => { if (FORA.indexOf(k) < 0) it[k] = ob[k]; }); return cop(it); }
  /* caminho = [[comp, i], …]: desce pelos itens que também contêm */
  function no(raiz, caminho) { let n = raiz; for (const [c, i] of caminho || []) { n = lista(n, c)[i]; if (!n) return null; } return n; }
  function mexer(o, caminho, fn) { const r = vivo(o.id) || o, raiz = { conteudo375: cop(r.conteudo375 || {}) }, n = no(raiz, caminho); if (!n) return null; n.conteudo375 = n.conteudo375 || {}; const s = fn(n); gravar(r, raiz.conteudo375); return s; }
  function guardar(o, comp, it, caminho) {
    const alvo = caminho && caminho.length ? no(vivo(o.id) || o, caminho) : (vivo(o.id) || o); if (!alvo) return false;
    const p = podeGuardar(alvo, comp, it); if (p !== true) { toast(p, 'error'); return false; }
    mexer(o, caminho, (n) => { (n.conteudo375[comp] = n.conteudo375[comp] || []).push(doObjeto(it)); });
    toast('📥 ' + nomeDe(it).slice(3) + ' guardado(a) em ' + (alvo.nome || (defDe(alvo) || {}).nome || 'objeto') + '.'); return true;
  }
  function tirar(o, comp, i, caminho) { return mexer(o, caminho, (n) => { const l = n.conteudo375[comp] || [], it = l.splice(i, 1)[0]; if (!l.length) delete n.conteudo375[comp]; return it || null; }); }

  /* ─────────── Ver em 3D: mira, mão e E ─────────── */
  function compMirado(m) {
    const o = m && m.obj, d = defDe(o); if (!d || m.dist > 3) return null; const c = d.mirado ? d.mirado(m) : d.comps(o)[0].id; return c ? { o, d, comp: c, info: d.comps(o).find((x) => x.id === c) } : null;
  }
  /** alvo para a folha de papel (js/interacoes-362.js) */
  function alvoDe(malha, dist) {
    let p = malha, parte = null, movel = null; const pk = malha && malha.userData && malha.userData.pick, obj = pk && pk.type === 'object' ? pk.ref : null; if (!obj) return null;
    while (p) { const u = p.userData || {}; if (!movel && u.odMovel) movel = p; if (!parte && u.parte) parte = u.parte; if (u.odTipo) break; p = p.parent; }
    const c = compMirado({ obj, dist: dist || 1, parte, movel, malha }); if (!c || !c.d.aberto(c.o, c.comp)) return null; return c;
  }
  let ultA = 0, ultR = [];
  function ganchos(n) {
    const M = window.MaoItens, I = window.Interacao; if (!M || !I || !I.registrar || !M.registrarAlvos) { if (n < 300) setTimeout(() => ganchos(n + 1), 250); return; } if (I._cont375) return; I._cont375 = true;
    M.registrarAlvos((view, tipo, mao) => {
      const ag = performance.now(); if (ag - ultA < 60) return ultR; ultA = ag; ultR = []; const m = I.mira(view, 3), c = compMirado(m); if (!c || !c.d.aberto(c.o, c.comp)) return ultR;
      const it = Object.assign({ tipo }, mao.dados), p = podeGuardar(c.o, c.comp, it), T = view._engine.THREE;
      if (p !== true) return ultR; ultR = [{ w: m.ponto.clone(), q: new T.Quaternion(), rotulo: c.info.rotulo, acao: 'Guardar ' + (c.info.rotulo ? 'em ' + c.info.rotulo : '') + ' (' + lista(c.o, c.comp).length + ' de ' + c.info.cap + ')', encaixar: (d) => { if (!guardar(c.o, c.comp, Object.assign({ tipo }, d))) M.segurar(view, tipo, d); } }]; return ultR;
    });
    I.registrar({ id: 'conter375-ver', prioridade: 19, alvo(m) {
      const c = compMirado(m); if (!c) return null; const q = lista(c.o, c.comp).length; if (!c.d.aberto(c.o, c.comp)) return null;
      return { rotulo: 'ver o que tem ' + (c.comp === 'dentro' ? 'dentro' : 'em ' + c.info.rotulo) + ' (' + q + ')', executar: () => janela(c.o, c.comp) };
    } });
  }
  function porNoMapa(o, it, naMao, volta) {
    const V = V3(), v3 = V && V._running && V._engine; const r = vivo(o.id) || o;
    if (v3 && naMao && it.tipo !== 'folha-papel' && window.MaoItens && window.ObjectTypes && ObjectTypes.get(it.tipo)) { const d = cop(it); delete d.tipo; fechar(); if (MaoItens.segurar(V, it.tipo, d, { desfazer: volta })) return; }
    const a = r.angulo || 0, dx = (+r.largura || 0.5) / 2 + 0.25, dados = Object.assign(cop(it), { x: r.x + Math.cos(a) * dx, y: r.y + Math.sin(a) * dx, piso: r.piso || 0, elevacao: +r.elevacao || 0, angulo: a });
    if (v3) { const ob = MaoItens.criarObjeto(V, dados); if (naMao && ob && window.Interacoes362) { fechar(); Interacoes362.pegar(V, ob, () => { MaoItens.tirarObjeto(V, vivo(ob.id) || ob); volta(); }); } return; }
    const M = MV(); if (M && M._map && window.Mapping) { const { tipo, x, y, ...ex } = dados, ob = Mapping.addObject(M._map, x, y, tipo, ex); Object.assign(ob, { elevacao: dados.elevacao, angulo: a }); if (M._saveMap) M._saveMap('📦 tirar'); M._redrawDirty = true; }
  }

  /* ─────────── janela ─────────── */
  let jan = null; const tecla = (e) => { if (e.key === 'Escape' && jan) { e.preventDefault(); e.stopImmediatePropagation(); if (jan._cam.length) { jan._cam.pop(); jan._des(); } else fechar(); } };
  function fechar() { if (!jan) return; jan.remove(); jan = null; window.removeEventListener('keydown', tecla, true); }
  function janela(o, comp) {
    fechar(); try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* ignora */ }
    const J = jan = document.createElement('div'); J.className = 'conter375'; J.setAttribute('role', 'dialog'); J._cam = [];
    J.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:12060;width:min(520px,94vw);max-height:80vh;display:flex;flex-direction:column;background:var(--bg2,#111827);color:var(--text,#e5e7eb);border:1px solid #475569;border-radius:12px;box-shadow:0 14px 44px rgba(0,0,0,.5);font:13px system-ui,sans-serif';
    let cAt = comp || null;
    const des = J._des = () => {
      const r = vivo(o.id) || o, n = no(r, J._cam); if (!n) { J._cam = []; return n === r ? null : des(); } const d = defDe(n) || LIVRE, cs = d.comps(n); if (!cs.some((c) => c.id === cAt)) cAt = cs[0].id; const c = cs.find((x) => x.id === cAt), L = lista(n, cAt);
      const trilha = [['', r.nome || d.nome]]; let q = r; J._cam.forEach(([k, i], j) => { q = lista(q, k)[i]; trilha.push([j + 1, nomeDe(q)]); });
      J.innerHTML = '<div style="display:flex;align-items:center;gap:8px;padding:10px 12px;border-bottom:1px solid #334155"><b style="flex:1">📦 ' + trilha.map(([k, t], i) => (i < trilha.length - 1 ? '<a href="#" data-vai="' + (k || 0) + '" style="color:#93c5fd">' + esc(t) + '</a>' : esc(t))).join(' › ') + '</b><button type="button" class="btn sm" data-x title="Fechar (Esc)">✕</button></div>'
        + (cs.length > 1 ? '<div style="display:flex;gap:6px;flex-wrap:wrap;padding:8px 12px 0">' + cs.map((x) => '<button type="button" class="btn sm' + (x.id === cAt ? '' : ' secondary') + '" data-comp="' + x.id + '">' + esc(x.rotulo) + ' (' + lista(n, x.id).length + ')</button>').join('') + '</div>' : '')
        + '<div style="overflow:auto;padding:10px 12px;flex:1">' + (L.length ? L.map((it, i) => '<div style="border:1px solid #334155;border-radius:8px;padding:7px 9px;margin-bottom:6px"><div style="display:flex;gap:6px;align-items:center"><span style="flex:1">' + esc(nomeDe(it)) + (defDe(it) ? ' <small style="opacity:.7">(' + total(it) + ' dentro)</small>' : '') + '</span>'
          + (defDe(it) ? '<button type="button" class="btn sm secondary" data-abre="' + i + '">📂 Abrir</button>' : '') + (it.tipo === 'folha-papel' ? '<button type="button" class="btn sm secondary" data-ler="' + i + '">👁 Ler</button>' : '')
          + '<button type="button" class="btn sm" data-pega="' + i + '" title="' + (V3() && V3()._running ? 'Fica na mão: E põe onde a mira estiver, Esc devolve' : 'Põe o objeto no mapa, ao lado') + '">✋ Tirar</button></div>' + (J._ler === i && it.tipo === 'folha-papel' ? '<pre style="white-space:pre-wrap;margin:6px 0 0;padding:8px;background:#fefce8;color:#1e293b;border-radius:6px;font:14px/1.4 \'Segoe Print\',cursive">' + esc(it.texto || '(folha em branco)') + '</pre>' : '') + '</div>').join('') : '<div style="opacity:.75;padding:14px 4px">Vazio. No Ver em 3D: pegue uma folha ou um objeto com E, mire aqui e aperte E.</div>') + '</div>'
        + '<div style="padding:8px 12px;border-top:1px solid #334155;display:flex;gap:6px;align-items:center;flex-wrap:wrap"><button type="button" class="btn sm secondary" data-nova>➕ Folha em branco</button><select data-map style="flex:1;min-width:160px"><option value="">Guardar um objeto do mapa…</option>' + candidatos(r, n, cAt).map((x) => '<option value="' + esc(x.id) + '">' + esc(nomeDe(x)) + '</option>').join('') + '</select><small style="opacity:.7">' + L.length + ' de ' + c.cap + '</small></div>';
    };
    J.addEventListener('click', (e) => {
      const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset, cam = J._cam.slice(); e.preventDefault();
      if ('x' in d) return fechar(); if (d.vai != null) { J._cam.length = +d.vai; cAt = null; J._ler = null; return des(); } if (d.comp) { cAt = d.comp; J._ler = null; return des(); }
      if (d.abre != null) { J._cam.push([cAt, +d.abre]); cAt = null; J._ler = null; return des(); } if (d.ler != null) { J._ler = J._ler === +d.ler ? null : +d.ler; return des(); }
      if ('nova' in d) { guardar(o, cAt, { tipo: 'folha-papel', texto: '', cor: '#ffffff', nome: 'Folha' }, cam); return des(); }
      if (d.pega != null) { const k = cAt, it = tirar(o, k, +d.pega, cam); J._ler = null; if (it) porNoMapa(o, it, true, () => guardar(o, k, it, cam)); if (jan === J) des(); }
    });
    J.addEventListener('change', (e) => { if (!e.target.matches('[data-map]') || !e.target.value) return; const x = vivo(e.target.value); if (x && guardar(o, cAt, x, J._cam.slice())) { const V = V3(); if (V && V._running) MaoItens.tirarObjeto(V, x); else mapas().forEach((m) => { const i = (m.objects || []).findIndex((q) => q.id === x.id); if (i >= 0) m.objects.splice(i, 1); }); try { MV()._saveMap && MV()._map && MV()._saveMap('📦 guardar'); MV()._redrawDirty = true; } catch (er) { /* ignora */ } } des(); });
    ['pointerdown', 'mousedown', 'wheel', 'keydown', 'keyup'].forEach((t) => J.addEventListener(t, (e) => e.stopPropagation())); window.addEventListener('keydown', tecla, true);
    document.body.appendChild(J); des(); return J;
  }
  /** objetos do mapa que cabem ali: folhas e itens de mão a até 6 m */
  function candidatos(r, n, comp) { const m = mapas()[0]; return ((m && m.objects) || []).filter((x) => x.id !== r.id && (window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(x, r) : (x.piso || 0) === (r.piso || 0)) && Math.hypot(x.x - r.x, x.y - r.y) < 6 && (x.tipo === 'folha-papel' || (OD().REG[x.tipo] && (OD().REG[x.tipo].mao || DEFS[x.tipo])) || x.pegar375 === true) && podeGuardar(n, comp, x) === true).slice(0, 60); }

  /* ─────────── janela de propriedades ─────────── */
  function painel(o) { return '<div class="map-panel-section"><div class="map-panel-section-title">📦 Dentro dele</div><div style="font-size:12px;opacity:.85;margin-bottom:4px">' + (total(o) ? total(o) + ' item(ns) guardado(s).' : 'Vazio.') + ' No Ver em 3D: abra (E), mire com o item na mão e aperte E.</div><button type="button" class="btn sm" data-cont375>📂 Ver e mexer no conteúdo…</button></div>'; }
  function ligar(panel, o) { const b = panel.querySelector('[data-cont375]'); if (b) b.addEventListener('click', () => janela(o)); }
  ganchos(0);
  window.Conter375 = { registrar, defDe, lista, total, nomeDe, podeGuardar, guardar, tirar, janela, fechar, alvoDe, compMirado, painel, ligar, doObjeto, no };
})();
