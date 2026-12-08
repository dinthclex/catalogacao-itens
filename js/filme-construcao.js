/* =====================================================================================================================
 * js/filme-construcao.js — [246ª rodada] FILME DA CONSTRUÇÃO (window.FilmeConstrucao).
 *
 * Pedido: "Faça uma apresentação passo a passo de montar um prédio de 2 andares colocando objetos e, depois, setores. Depois de pronto, o
 * personagem anda pelo prédio nos dois andares em todas as partes dos 2 andares. Tudo como num filme com diversos takes. Todo o processo é
 * visto como capítulos de uma história. Deve dar para avançar ou retroceder, parar, recomeçar e sair. Deve ser possível alternar entre uma
 * câmera fixa posicionada de modo que dê para ver toda a cena ou na perspectiva do personagem." + "Este processo de construção deve ser
 * possível quando se descreve no parser a construção de um prédio ou cidade ou outra estrutura. Deve ser opcional ver todo o processo [...]
 * A construção deve ser real no mapa."
 *
 * COMO FUNCIONA
 *   • ROTEIRO = capítulos → takes. Cada take de construção tem `aplicar(map)` que cria entidades DE VERDADE no mapa (Mapping.addWall/
 *     addDoor/addWindow/addObject); o player guarda o que cada take criou. Avançar = aplica o take (na 2ª vez, devolve as MESMAS entidades,
 *     com os mesmos ids — portas continuam presas às paredes); retroceder = tira do mapa o que os takes desfeitos criaram. A cena 3D é
 *     refeita (View3D._rebuildScene) a cada mudança. Sair no meio completa a construção (o mapa fica inteiro) e grava.
 *   • TAKES DE CÂMERA: cada take tem o seu plano — órbita aérea, plano baixo, aproximação no que acabou de ser construído — e um marcador
 *     pulsante (anel) mostra onde as peças novas entraram. O capítulo abre com cartão de título; legenda embaixo; tarjas de cinema.
 *   • PERSONAGEM: boneco 3D (cápsulas) fora do mapa (só na cena). Câmera FIXA (🎥): plano geral que mostra a cena inteira; no passeio, a
 *     câmera fica alta e os andares de cima do personagem somem do desenho (corte "casa de bonecas", sem mexer no mapa) para ver o boneco
 *     andando. Câmera do PERSONAGEM (👁️): primeira pessoa — na construção, o personagem fica de pé olhando a obra; no passeio, anda pelos
 *     cômodos, passa pelas portas e sobe a escada.
 *   • CONTROLES: ⏮ capítulo anterior · ◀ take anterior · ⏯ parar/continuar · ▶ próximo take · ⏭ próximo capítulo · ⟲ recomeçar ·
 *     🎥/👁️ câmera · ✕ sair. Teclado: Espaço, ←/→, PageUp/PageDown, C, Home (recomeçar), Esc (sair). Barra de progresso por capítulo.
 *   • DEMO: botão 🎬 no cabeçalho do "Ver em 3D" → cria um mapa novo "Filme — prédio de 2 andares" e conta a história: paredes do térreo,
 *     portas e janelas, escada e laje, andar de cima, mobília, setores (um por andar, com "setores vizinhos") e o passeio.
 *   • PARSER: FilmeConstrucao.deEntidades(map, entidades, opções) monta o roteiro sozinho (estrutura → paredes → portas/janelas → prédios →
 *     objetos por tipo → setores). O "📝 Montar por descrição" (totem) tem a caixinha "🎬 Ver a construção como filme".
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const F = { ativo: false, roteiro: null, takes: [], idx: -1, t: 0, pausado: false, cam: 'fixa', _pose: null, _cap: -1 };
  const V = () => window.View3D;
  const E = () => window.View3D && View3D._engine;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (t) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: 2600 }); } catch (e) { /* ignora */ } };
  const LISTAS = ['walls', 'portas', 'janelas', 'objects'];
  const ease = (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);

  /* ─────────────────────────── câmera ─────────────────────────── */
  /** pose {x,y,z,yaw,pitch} olhando de `p` para `alvo` (convenção do motor: frente = rotY(rotX((0,0,1), pitch), yaw)) */
  function olhar(p, alvo) {
    const dx = alvo.x - p.x, dy = alvo.y - p.y, dz = alvo.z - p.z, L = Math.hypot(dx, dy, dz) || 1;
    return { x: p.x, y: p.y, z: p.z, yaw: Math.atan2(-dx, dz), pitch: Math.asin(Math.max(-1, Math.min(1, -dy / L))) };
  }
  function orbita(c, R, H, ang, alvo) { return olhar({ x: c.x + Math.cos(ang) * R, y: H, z: c.z + Math.sin(ang) * R }, alvo || c); }

  /* ─────────────────────────── personagem (boneco na cena, fora do mapa) ─────────────────────────── */
  function boneco(T) {
    const g = new T.Group(); g.name = 'personagemFilme';
    const pele = new T.MeshStandardMaterial({ color: 0xe0b48a, roughness: 0.7 }), camisa = new T.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.8 }), calca = new T.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.9 });
    const cap = (r, h, m) => new T.Mesh(new T.CapsuleGeometry(r, h, 4, 10), m);
    const tronco = cap(0.19, 0.42, camisa); tronco.position.y = 1.18; g.add(tronco);
    const cab = new T.Mesh(new T.SphereGeometry(0.13, 16, 12), pele); cab.position.y = 1.62; g.add(cab);
    const perna = (sx) => { const p = new T.Group(); p.position.set(sx * 0.1, 0.86, 0); const m = cap(0.075, 0.62, calca); m.position.y = -0.41; p.add(m); g.add(p); return p; };
    const braco = (sx) => { const p = new T.Group(); p.position.set(sx * 0.26, 1.42, 0); const m = cap(0.055, 0.5, camisa); m.position.y = -0.3; p.add(m); g.add(p); return p; };
    g.userData.membros = { pe: perna(-1), pd: perna(1), be: braco(-1), bd: braco(1) };
    g.traverse((n) => { if (n.isMesh) { n.castShadow = true; n.userData.semPick = true; } });
    return g;
  }
  function posicionarBoneco(p, dir, fase) {
    const eng = E(); if (!eng || !eng.scene) return; if (!F.boneco) { F.boneco = boneco(eng.THREE); }
    if (F.boneco.parent !== eng.scene) eng.scene.add(F.boneco);
    F.boneco.visible = F.cam === 'fixa'; F.boneco.position.set(p.x, p.y, p.z);
    if (dir) F.boneco.rotation.y = Math.atan2(dir.x, dir.z);
    const M = F.boneco.userData.membros, s = Math.sin(fase || 0) * (fase == null ? 0 : 0.55);
    M.pe.rotation.x = s; M.pd.rotation.x = -s; M.be.rotation.x = -s * 0.8; M.bd.rotation.x = s * 0.8;
  }

  /* ─────────────────────────── marcador das peças novas ─────────────────────────── */
  function marcar(pontos) {
    const eng = E(); if (!eng || !eng.scene || !pontos.length) return; const T = eng.THREE;
    pontos.slice(0, 24).forEach((p) => {
      const m = new T.Mesh(new T.RingGeometry(0.35, 0.5, 32), new T.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.9, side: T.DoubleSide, depthTest: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(p.x, p.y + 0.05, p.z); m.renderOrder = 999; eng.scene.add(m);
      const t0 = performance.now(); const anim = () => { const k = (performance.now() - t0) / 1400; if (k >= 1 || !F.ativo) { eng.scene.remove(m); m.geometry.dispose(); m.material.dispose(); return; } m.scale.setScalar(1 + k * 2.2); m.material.opacity = 0.9 * (1 - k); requestAnimationFrame(anim); };
      requestAnimationFrame(anim);
    });
  }
  function pisoY(map, piso) { const H = +map.alturaPiso || 3; return (piso || 0) * H; }
  function pontoDe(map, lista, e) {
    if (lista === 'walls') return { x: (e.x1 + e.x2) / 2, y: pisoY(map, e.piso), z: (e.y1 + e.y2) / 2 };
    if (lista === 'portas' || lista === 'janelas') { const w = (map.walls || []).find((x) => x.id === e.parentWallId); if (w) { const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1) || 1, t = (+e.posAoLongoDaParede || 0) / L; return { x: w.x1 + (w.x2 - w.x1) * t, y: pisoY(map, w.piso), z: w.y1 + (w.y2 - w.y1) * t }; } return { x: +e.x || 0, y: 0, z: +e.y || 0 }; }
    return { x: +e.x || 0, y: pisoY(map, e.piso) + (+e.elevacao || 0), z: +e.y || 0 };
  }

  /* ─────────────────────────── mapa: aplicar / desfazer takes ─────────────────────────── */
  function aplicarTake(tk) {
    const map = V()._map; if (!map || !tk.aplicar && !tk.entidades) return [];
    if (tk.criados) { tk.criados.forEach(({ lista, e }) => { const L = map[lista] = map[lista] || []; if (!L.some((x) => x.id === e.id)) L.push(e); }); return tk.criados; }
    let criados = [];
    if (tk.entidades) criados = tk.entidades.map((x) => { const L = map[x.lista] = map[x.lista] || []; if (!L.some((y) => y.id === x.e.id)) L.push(x.e); return x; });
    else {
      const antes = {}; LISTAS.forEach((l) => { antes[l] = new Set((map[l] || []).map((e) => e.id)); });
      try { tk.aplicar(map); } catch (e) { console.warn('[FilmeObra] take', e); }
      LISTAS.forEach((l) => (map[l] || []).forEach((e) => { if (!antes[l].has(e.id)) criados.push({ lista: l, e }); }));
    }
    tk.criados = criados; return criados;
  }
  function desfazerTake(tk) {
    const map = V()._map; if (!map || !tk.criados) return;
    const ids = new Set(tk.criados.map((c) => c.e.id)); LISTAS.forEach((l) => { if (map[l]) map[l] = map[l].filter((e) => !ids.has(e.id)); });
  }
  let _refazendo = null;
  async function refazerCena() {
    const v = V(); if (!v) return; if (_refazendo) { F._refazerDeNovo = true; return _refazendo; }
    _refazendo = (async () => { try { if (v._rebuildScene) await v._rebuildScene(); else if (E()) E().setScene(v._map); } catch (e) { console.warn('[FilmeObra] cena', e); } })();
    await _refazendo; _refazendo = null; if (F._refazerDeNovo) { F._refazerDeNovo = false; return refazerCena(); }
  }
  /** leva o mapa ao estado "takes 0..alvo aplicados" */
  /* [310ª] modo "revelar" (js/construcao-mapa-pronto.js — construção de um mapa PRONTO): o mapa não muda; as peças ficam escondidas só no
     desenho (Engine3D._olOcultos, o "olho" do Outliner) e cada take mostra as suas. take.mostrarTudo = o projeto pronto (abertura). */
  function revelarAte(alvo) {
    const eg = E(), R = F.roteiro; if (!eg || !R || !R.todos) return [];
    const vis = new Set(); for (let i = 0; i <= alvo; i++) { const tk = F.takes[i]; if (tk && tk.revelar) tk.revelar.forEach((c) => vis.add(c.e.id)); }
    const tk = F.takes[alvo], tudo = !!(tk && tk.mostrarTudo), oc = new Set(F._ocultos0 || []);
    if (!tudo) R.todos.forEach((id) => { if (!vis.has(id)) oc.add(id); });
    eg._olOcultos = oc; eg._indiceFilhos = null; F._corteIds = null; if (tk) tk.criados = tk.revelar || [];   /* [311ª] o corte "casa de bonecas" do passeio é refeito sobre o conjunto novo */
    return alvo === F.idx + 1 && tk && tk.revelar ? tk.revelar : [];
  }
  async function irPara(alvo, opc) {
    alvo = Math.max(-1, Math.min(F.takes.length - 1, alvo)); let mudou = false;
    if (F.roteiro && F.roteiro.modo === 'revelar') { const novos = revelarAte(alvo); F.idx = alvo; F.t = 0; const map = V()._map; if (novos.length && map) marcar(novos.map((c) => pontoDe(map, c.lista, c.e))); atualizarUI(opc && opc.cartao !== false); return; }
    for (let i = F.idx; i > alvo; i--) { if (F.takes[i] && F.takes[i].criados && F.takes[i].criados.length) { desfazerTake(F.takes[i]); mudou = true; } }
    let novos = [];
    for (let i = Math.max(0, F.idx + 1); i <= alvo; i++) { const c = aplicarTake(F.takes[i]); if (c.length) { mudou = true; if (i === alvo) novos = c; } }
    F.idx = alvo; F.t = 0;
    if (mudou) await refazerCena();
    const map = V()._map; if (novos.length && map) marcar(novos.map((c) => pontoDe(map, c.lista, c.e)));
    atualizarUI(opc && opc.cartao !== false);
  }

  /* ─────────────────────────── planos de câmera por take ─────────────────────────── */
  function centroDe(map, lista) {
    const pts = (lista || []).map((c) => pontoDe(map, c.lista, c.e)); if (!pts.length) return null;
    const s = pts.reduce((a, p) => ({ x: a.x + p.x, y: a.y + p.y, z: a.z + p.z }), { x: 0, y: 0, z: 0 }); return { x: s.x / pts.length, y: s.y / pts.length + 1, z: s.z / pts.length };
  }
  function poseDoTake(tk, k) {
    const R = F.roteiro, c = tk.centro || R.centro, raio = tk.raio || R.raio;   /* [310ª] cada take pode ter o seu centro (a construção da vez) */
    if (tk.passeio) return posePasseio(tk, k);
    const alvo = (tk.criados && centroDe(V()._map, tk.criados)) || c, plano = tk.plano || 'orbita';
    if (F.cam === 'personagem') {   /* o personagem fica de pé a 3,5 m da obra, olhando para ela */
      const a = (tk.n || 0) * 0.9, pe = { x: alvo.x + Math.cos(a) * 3.5, y: Math.max(0, alvo.y - 1), z: alvo.z + Math.sin(a) * 3.5 };
      posicionarBoneco(pe, { x: alvo.x - pe.x, z: alvo.z - pe.z }, null);
      return olhar({ x: pe.x, y: pe.y + 1.65, z: pe.z }, alvo);
    }
    const a0 = tk.a0 != null ? tk.a0 : (tk.n || 0) * 0.7, a = a0 + (tk.da != null ? tk.da : 0.5) * ease(k);
    const peB = { x: c.x + Math.cos(a0 + 2.6) * (raio + 1.5), y: 0, z: c.z + Math.sin(a0 + 2.6) * (raio + 1.5) };
    posicionarBoneco(peB, { x: c.x - peB.x, z: c.z - peB.z }, null);
    if (plano === 'aereo') return orbita(c, raio * 1.6, raio * 1.5 + 6, a, c);
    if (plano === 'baixo') return orbita(c, raio * 1.3, 1.2, a, { x: c.x, y: 3, z: c.z });
    if (plano === 'perto') return orbita(alvo, 5.5 - 1.5 * ease(k), alvo.y + 2.2, a, alvo);
    return orbita(c, raio * 1.4, raio * 0.9 + 3, a, { x: alvo.x * 0.4 + c.x * 0.6, y: alvo.y * 0.5, z: alvo.z * 0.4 + c.z * 0.6 });
  }
  function posePasseio(tk, k) {
    const pts = tk.passeio, segs = []; let tot = 0;
    for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], L = Math.hypot(b.x - a.x, b.z - a.z, (b.y - a.y) * 0.6); segs.push({ a, b, L }); tot += L; }
    let d = k * tot, s = segs[segs.length - 1], u = 1;
    for (const sg of segs) { if (d <= sg.L) { s = sg; u = sg.L ? d / sg.L : 1; break; } d -= sg.L; }
    const p = { x: s.a.x + (s.b.x - s.a.x) * u, y: s.a.y + (s.b.y - s.a.y) * u, z: s.a.z + (s.b.z - s.a.z) * u }, dir = { x: s.b.x - s.a.x, z: s.b.z - s.a.z };
    posicionarBoneco(p, dir, k * tot * 3.2);
    F._pisoBoneco = p.y > 1.5 ? 1 : 0;
    if (F.cam === 'personagem') { const Lh = Math.hypot(dir.x, dir.z) || 1; return olhar({ x: p.x, y: p.y + 1.65, z: p.z }, { x: p.x + dir.x / Lh * 3, y: p.y + 1.45, z: p.z + dir.z / Lh * 3 }); }
    const c = tk.centro || F.roteiro.centro, raioP = tk.raio || F.roteiro.raio; return olhar({ x: c.x, y: p.y + 14, z: c.z + raioP * 0.9 },   /* [311ª] centro da construção do passeio */ { x: p.x * 0.6 + c.x * 0.4, y: p.y + 0.5, z: p.z * 0.6 + c.z * 0.4 });   /* plano geral alto: o prédio inteiro e o personagem (andares de cima cortados) */
  }
  /** corte "casa de bonecas" (só no desenho): no passeio com a câmera fixa, o que está acima do andar do personagem some */
  function corte() {
    const eng = E(), map = V() && V()._map; if (!eng || !map) return;
    const tk = F.takes[F.idx], liga = F.ativo && F.cam === 'fixa' && tk && tk.passeio && F._pisoBoneco === 0;
    if (!liga) { if (F._corteIds) { const S = eng._olOcultos; if (S) F._corteIds.forEach((id) => S.delete(id)); F._corteIds = null; } return; }
    if (F._corteIds) return;
    const ids = []; LISTAS.forEach((l) => (map[l] || []).forEach((e) => { if ((e.piso || 0) >= 1 || (e.tipo === 'piso' && e.lajeDoAndar >= 1)) ids.push(e.id); }));
    (map.portas || []).concat(map.janelas || []).forEach((e) => { const w = (map.walls || []).find((x) => x.id === e.parentWallId); if (w && (w.piso || 0) >= 1) ids.push(e.id); });
    if (!eng._olOcultos) eng._olOcultos = new Set(); ids.forEach((id) => eng._olOcultos.add(id)); F._corteIds = ids;
  }

  /* ─────────────────────────── laço ─────────────────────────── */
  function quadro() {
    if (!F.ativo) return; requestAnimationFrame(quadro);
    { const eg = E(); if (eg && !eg._suppressHoverHighlight) { eg._suppressHoverHighlight = true; try { eg.clearHoverHighlight && eg.clearHoverHighlight(); } catch (e) { /* ignora */ } } }   /* [310ª] o 3D religava o destaque da mira no meio do filme (contorno tracejado de peças ainda escondidas) */
    const agora = performance.now(), dt = Math.min(0.1, (agora - (F._tq || agora)) / 1000); F._tq = agora;
    const tk = F.takes[F.idx]; if (!tk) return;
    if (!F.pausado && !_refazendo) {
      F.t += dt; const dur = tk.dur || 3;
      if (F.t >= dur) { if (F.idx < F.takes.length - 1) { irPara(F.idx + 1); return; } F.t = dur; F.pausado = true; atualizarUI(); }
    }
    const k = Math.min(1, F.t / (tk.dur || 3));
    F._pose = poseDoTake(tk, k); const v = V(); if (v && v._camera && F._pose) Object.assign(v._camera, F._pose);
    corte();
    if (F.ui) { const tot = F.takes.reduce((a, x) => a + (x.dur || 3), 0), feito = F.takes.slice(0, Math.max(0, F.idx)).reduce((a, x) => a + (x.dur || 3), 0) + F.t; const b = F.ui.querySelector('.filmeObra-prog i'); if (b) b.style.width = (100 * feito / tot).toFixed(1) + '%'; }
  }
  function instalarGancho() {
    const v = V(); if (!v || v._filmeObraPatch) return; v._filmeObraPatch = true;
    const u0 = v._update; if (typeof u0 === 'function') v._update = function () { if (F.ativo) { if (this._keys) Object.keys(this._keys).forEach((k) => { this._keys[k] = false; }); } const r = u0.apply(this, arguments); if (F.ativo && F._pose && this._camera) Object.assign(this._camera, F._pose); return r; };
  }

  /* ─────────────────────────── interface ─────────────────────────── */
  function montarUI() {
    const cont = (document.querySelector('#v3d-canvas') || {}).parentElement || document.body; let el = F.ui; if (el) el.remove();
    el = F.ui = document.createElement('div'); el.className = 'filmeObra';
    el.innerHTML = '<div class="filmeObra-tarja filmeObra-cima"></div><div class="filmeObra-tarja filmeObra-baixo"></div><div class="filmeObra-cartao"></div><div class="filmeObra-legenda"></div>'
      + '<div class="filmeObra-ctl"><div class="filmeObra-prog" title="Progresso — clique num capítulo para ir até ele"><i></i></div><div class="filmeObra-caps"></div>'
      + '<div class="filmeObra-bts"><button data-f="capAnt" title="Capítulo anterior (PageUp)">⏮</button><button data-f="ant" title="Take anterior (←)">◀</button><button data-f="pausa" title="Parar / continuar (Espaço)">⏸</button><button data-f="prox" title="Próximo take (→)">▶</button><button data-f="capProx" title="Próximo capítulo (PageDown)">⏭</button><button data-f="recomecar" title="Recomeçar do início (Home)">⟲</button><button data-f="cam" title="Alternar a câmera: fixa (plano geral) ↔ perspectiva do personagem (C)">🎥 Fixa</button><button data-f="sair" title="Sair do filme (Esc) — a construção fica completa no mapa">✕</button><span class="filmeObra-info"></span></div></div>';
    cont.appendChild(el);
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-f]'); if (b) { e.stopPropagation(); comando(b.dataset.f); } const c = e.target.closest('[data-cap]'); if (c) { e.stopPropagation(); irCapitulo(+c.dataset.cap); } });
    ['pointerdown', 'wheel', 'dblclick'].forEach((ev) => el.addEventListener(ev, (e) => { if (e.target.closest('.filmeObra-ctl')) e.stopPropagation(); }));
    const caps = el.querySelector('.filmeObra-caps'); caps.innerHTML = F.roteiro.capitulos.map((c, i) => '<span data-cap="' + i + '" title="' + esc(c.titulo) + '">' + (i + 1) + '</span>').join('');
    if (!document.getElementById('filmeObra-css')) { const st = document.createElement('style'); st.id = 'filmeObra-css'; st.textContent = CSS; document.head.appendChild(st); }
  }
  /* [310ª] legenda mais alta (bottom 7% + 100px): a barra de controles tem duas linhas e cobria o texto */
  const CSS = '.filmeObra{position:absolute;inset:0;pointer-events:none;z-index:60;font-family:system-ui,sans-serif}'
    + '.filmeObra-tarja{position:absolute;left:0;right:0;height:7%;background:#000}.filmeObra-cima{top:0}.filmeObra-baixo{bottom:0}'
    + '.filmeObra-cartao{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#fff;text-align:center;opacity:0;transition:opacity .6s;background:radial-gradient(ellipse at center,rgba(0,0,0,.65),rgba(0,0,0,.2) 70%,transparent)}'
    + '.filmeObra-cartao small{font-size:14px;letter-spacing:.3em;text-transform:uppercase;opacity:.8}.filmeObra-cartao b{font-size:34px;margin-top:6px;text-shadow:0 2px 12px #000}'
    + '.filmeObra-legenda{position:absolute;left:10%;right:10%;bottom:calc(7% + 100px);text-align:center;color:#fff;font-size:17px;text-shadow:0 1px 4px #000,0 0 2px #000}'
    + '.filmeObra-ctl{position:absolute;left:50%;bottom:calc(7% + 6px);transform:translateX(-50%);pointer-events:auto;background:rgba(15,23,42,.82);border:1px solid rgba(255,255,255,.15);border-radius:12px;padding:6px 8px;min-width:420px;max-width:96%}'
    + '.filmeObra-prog{height:4px;background:rgba(255,255,255,.18);border-radius:2px;overflow:hidden}.filmeObra-prog i{display:block;height:100%;width:0;background:#facc15}'
    + '.filmeObra-caps{display:flex;gap:3px;margin:5px 0}.filmeObra-caps span{flex:1;text-align:center;font-size:11px;color:#cbd5e1;background:rgba(255,255,255,.08);border-radius:4px;cursor:pointer;padding:1px 0}.filmeObra-caps span.at{background:#facc15;color:#111}'
    + '.filmeObra-bts{display:flex;gap:4px;align-items:center}.filmeObra-bts button{background:rgba(255,255,255,.1);color:#fff;border:1px solid rgba(255,255,255,.2);border-radius:7px;padding:4px 9px;cursor:pointer;font-size:14px}.filmeObra-bts button:hover{background:rgba(255,255,255,.22)}.filmeObra-info{margin-left:6px;color:#e2e8f0;font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}';
  function atualizarUI(cartao) {
    const el = F.ui; if (!el) return; const tk = F.takes[F.idx]; if (!tk) return; const cap = F.roteiro.capitulos[tk.cap];
    el.querySelector('.filmeObra-legenda').textContent = tk.texto || '';
    el.querySelectorAll('.filmeObra-caps span').forEach((s, i) => s.classList.toggle('at', i === tk.cap));
    el.querySelector('[data-f="pausa"]').textContent = F.pausado ? '▶︎' : '⏸';
    el.querySelector('[data-f="cam"]').textContent = F.cam === 'fixa' ? '🎥 Fixa' : '👁️ Personagem';
    el.querySelector('.filmeObra-info').textContent = 'Cap. ' + (tk.cap + 1) + '/' + F.roteiro.capitulos.length + ' · take ' + (tk.nCap + 1) + '/' + cap.takes.length + ' — ' + cap.titulo;
    if (cartao && tk.nCap === 0 && F._cap !== tk.cap) {
      F._cap = tk.cap; const c = el.querySelector('.filmeObra-cartao'); c.innerHTML = '<small>Capítulo ' + (tk.cap + 1) + '</small><b>' + esc(cap.titulo) + '</b>'; c.style.opacity = '1';
      clearTimeout(F._tc); F._tc = setTimeout(() => { c.style.opacity = '0'; }, 1900);
    }
  }
  function primeiroDoCap(c) { return F.takes.findIndex((t) => t.cap === c); }
  function irCapitulo(c) { c = Math.max(0, Math.min(F.roteiro.capitulos.length - 1, c)); F._cap = -1; irPara(primeiroDoCap(c)); }
  function comando(f) {
    const tk = F.takes[F.idx];
    if (f === 'pausa') { F.pausado = !F.pausado; if (!F.pausado && F.idx === F.takes.length - 1 && F.t >= (tk.dur || 3)) F.t = 0; atualizarUI(); }
    else if (f === 'prox') irPara(F.idx + 1);
    else if (f === 'ant') irPara(F.t > 1 || F.idx === 0 ? F.idx : F.idx - 1);
    else if (f === 'capProx') irCapitulo((tk ? tk.cap : -1) + 1);
    else if (f === 'capAnt') irCapitulo(tk && tk.nCap === 0 && F.t < 1 ? tk.cap - 1 : (tk ? tk.cap : 0));
    else if (f === 'recomecar') { F._cap = -1; F.pausado = false; irPara(-1, { cartao: false }).then(() => irPara(0)); }
    else if (f === 'cam') { F.cam = F.cam === 'fixa' ? 'personagem' : 'fixa'; if (F.boneco) F.boneco.visible = F.cam === 'fixa'; atualizarUI(); }
    else if (f === 'sair') sair();
  }
  function teclas(e) {
    if (!F.ativo) return; const k = e.key, mapa = { ' ': 'pausa', ArrowRight: 'prox', ArrowLeft: 'ant', PageDown: 'capProx', PageUp: 'capAnt', Home: 'recomecar', c: 'cam', C: 'cam', Escape: 'sair' };
    if (mapa[k] && !/^(INPUT|TEXTAREA|SELECT)$/.test((e.target && e.target.tagName) || '')) { e.preventDefault(); e.stopPropagation(); comando(mapa[k]); }
  }
  window.addEventListener('keydown', teclas, true);

  /* ─────────────────────────── tocar / sair ─────────────────────────── */
  function prepararRoteiro(R) {
    const takes = []; R.capitulos.forEach((c, ci) => c.takes.forEach((t, ti) => { t.cap = ci; t.nCap = ti; t.n = takes.length; takes.push(t); }));
    F.takes = takes; F.roteiro = R; R.centro = R.centro || { x: 0, y: 0, z: 0 }; R.raio = R.raio || 10;
  }
  async function tocar(R, opc) {
    const v = V(); if (!v || !v._map || !E()) { toast('Abra o "Ver em 3D" para ver o filme.'); return false; }
    if (F.ativo) sair(true);
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) { /* ignora */ }
    try { const TM = window.TimeManager; if (TM) { F._hora0 = TM.gameTime; F._fonte0 = TM.fonte; const h = TM.hora ? TM.hora() : TM.gameTime; if (!(h >= 8 && h <= 16)) { const mp = v._map, amb = mp.ambiente = mp.ambiente || {}; F._amb0 = amb.tempo ? JSON.parse(JSON.stringify(amb.tempo)) : null; F._ambMapa = mp; amb.tempo = Object.assign({}, amb.tempo || {}, { fonte: 'cenario', gameTime: 10.5 }); if (TM.setHora) TM.setHora(10.5); else TM.gameTime = 10.5; } else F._fonte0 = null;   /* a hora do mapa também (a cena relê o ambiente a cada take) */ } } catch (e) { /* ignora */ }   /* filmado de dia (a hora volta ao sair) */
    try { const eg = E(); F._supHover0 = eg._suppressHoverHighlight; eg._suppressHoverHighlight = true; if (eg.clearHoverHighlight) eg.clearHoverHighlight(); } catch (e) { /* ignora */ }   /* sem o destaque da mira durante o filme */
    if (R.modo === 'revelar') { const eg = E(); F._ocultos0 = new Set((eg && eg._olOcultos) || []); }   /* [310ª] o que o Outliner já escondia continua escondido no fim */
    try { if (window.Reproducao3D) Reproducao3D.iniciar(R.modo === 'revelar' ? 'obra' : 'demo', R.modo === 'revelar' ? '🏗️ Filme da construção' : '🎬 Filme de demonstração', () => sair(true), R.modo === 'revelar' ? 'obra' : 'demo'); } catch (e) { /* ignora */ }   /* [311ª] um reprodutor por vez */
    instalarGancho(); prepararRoteiro(R); F.ativo = true; F.pausado = false; F.idx = -1; F.t = 0; F._cap = -1; F.cam = (opc && opc.cam) || 'fixa'; F._opc = opc || {};
    montarUI(); F._tq = performance.now(); requestAnimationFrame(quadro);
    await irPara(0); return true;
  }
  async function sair(silencioso) {
    if (!F.ativo) return; const revelar = F.roteiro && F.roteiro.modo === 'revelar';
    try { if (window.Reproducao3D) { Reproducao3D.terminar('obra'); Reproducao3D.terminar('demo'); } } catch (e) { /* ignora */ }
    if (revelar) { const eg = E(); if (eg) { eg._olOcultos = new Set(F._ocultos0 || []); eg._indiceFilhos = null; } }   /* [310ª] mapa pronto: tudo volta a aparecer; nada a gravar */
    const faltam = revelar ? 0 : F.takes.length - 1 - F.idx;
    if (faltam > 0) await irPara(F.takes.length - 1, { cartao: false });   /* a construção fica completa no mapa */
    F.ativo = false; corte(); clearTimeout(F._tc); try { const eg = E(); if (eg) eg._suppressHoverHighlight = !!F._supHover0; } catch (e) { /* ignora */ } try { const TM = window.TimeManager; if (TM && F._fonte0) { if (F._ambMapa && F._ambMapa.ambiente) { if (F._amb0) F._ambMapa.ambiente.tempo = F._amb0; else delete F._ambMapa.ambiente.tempo; } F._ambMapa = null; TM.gameTime = F._hora0; if (TM.setFonte && TM.fonte !== F._fonte0) TM.setFonte(F._fonte0); } } catch (e) { /* ignora */ }
    if (F.ui) { F.ui.remove(); F.ui = null; }
    if (F.boneco && F.boneco.parent) F.boneco.parent.remove(F.boneco);
    const v = V(); if (!revelar) try { if (window.DB && DB.saveMap && v && v._map) await DB.saveMap(v._map); } catch (e) { /* ignora */ }
    if (!revelar) try { if (window.MapView && MapView._map && v && v._map && MapView._map.id === v._map.id) { LISTAS.forEach((l) => { MapView._map[l] = v._map[l]; }); MapView._redrawDirty = true; } } catch (e) { /* ignora */ }
    if (!silencioso) toast(revelar ? '🏗️ Fim do filme da construção — o mapa continua como estava.' : '🎬 Fim do filme — ' + (faltam > 0 ? 'a construção foi completada no mapa.' : 'o mapa ficou com tudo o que foi construído.'));
    if (F._opc && typeof F._opc.aoSair === 'function') try { F._opc.aoSair(); } catch (e) { /* ignora */ }
  }

  /* ─────────────────────────── roteiro automático (parser / qualquer lista de entidades) ─────────────────────────── */
  const ESTRUTURA = /^(piso|escada|pilar|coluna|viga|laje|telha|teto|predio-|edificio|torre|abobada|viga-calha|cupula)/;
  function deEntidades(map, entidades, opc) {
    opc = opc || {}; const caps = [], push = (titulo, lista, texto, plano) => { if (!lista.length) return; const takes = []; const N = Math.max(1, Math.ceil(lista.length / (opc.porTake || 8))); for (let i = 0; i < N; i++) { const parte = lista.slice(i * Math.ceil(lista.length / N), (i + 1) * Math.ceil(lista.length / N)); if (parte.length) takes.push({ texto: texto(parte, i, N), entidades: parte, plano: plano || (i % 3 === 0 ? 'aereo' : i % 3 === 1 ? 'orbita' : 'perto'), dur: opc.dur || 2.8 }); } caps.push({ titulo, takes }); };
    const L = (l, f) => entidades.filter((x) => x.lista === l && (!f || f(x.e)));
    const nome = (x) => (x.e.nome || x.e.tipo || x.lista);
    push('A estrutura', L('objects', (e) => ESTRUTURA.test(e.tipo || '') && !/^predio-|^edificio|^torre/.test(e.tipo || '')), (p) => 'Estrutura: ' + p.map(nome).slice(0, 4).join(', ') + (p.length > 4 ? '…' : ''), 'baixo');
    push('As paredes', L('walls'), (p, i, N) => 'Paredes' + (N > 1 ? ' (' + (i + 1) + '/' + N + ')' : '') + ': ' + p.length + ' trechos', 'orbita');
    push('Portas e janelas', L('portas').concat(L('janelas')), (p) => p.length + ' portas e janelas: ' + p.map(nome).slice(0, 3).join(', '), 'perto');
    push('Os prédios', L('objects', (e) => /^predio-|^edificio|^torre|^arranha|^megatorre/.test(e.tipo || '')), (p) => p.map(nome).join(', '), 'aereo');
    const objs = L('objects', (e) => !ESTRUTURA.test(e.tipo || '') && !/^predio-|^edificio|^torre|^arranha|^megatorre/.test(e.tipo || '') && e.tipo !== 'setor-render');
    const porTipo = new Map(); objs.forEach((x) => { const k = x.e.tipo || '?'; if (!porTipo.has(k)) porTipo.set(k, []); porTipo.get(k).push(x); });
    const ordem = [...porTipo.entries()].sort((a, b) => b[1].length - a[1].length); const objsOrd = []; ordem.forEach(([, l]) => l.forEach((x) => objsOrd.push(x)));
    push('Os objetos', objsOrd, (p) => p.length + ' × ' + [...new Set(p.map((x) => x.e.tipo))].slice(0, 3).join(', '), null);
    push('Os setores de renderização', L('objects', (e) => e.tipo === 'setor-render'), (p) => 'Setores: ' + p.map(nome).join(', '), 'aereo');
    const pts = entidades.map((x) => pontoDe(map, x.lista, x.e)); let c = { x: 0, y: 0, z: 0 }, raio = 10;
    if (pts.length) { const xs = pts.map((p) => p.x), zs = pts.map((p) => p.z); const x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs); c = { x: (x0 + x1) / 2, y: 0, z: (z0 + z1) / 2 }; raio = Math.max(8, Math.hypot(x1 - x0, z1 - z0) / 2); }
    return { titulo: opc.titulo || 'Construção', capitulos: caps, centro: c, raio };
  }
  /** Tira do mapa as entidades (já criadas, ex.: pelo parser) e toca o filme que as devolve take a take. */
  async function filmarEntidades(entidades, opc) {
    const v = V(); if (!v || !v._map) return false; const ids = new Set(entidades.map((x) => x.e.id));
    LISTAS.forEach((l) => { if (v._map[l]) v._map[l] = v._map[l].filter((e) => !ids.has(e.id)); });
    await refazerCena(); return tocar(deEntidades(v._map, entidades, opc), opc);
  }

  /* ─────────────────────────── DEMO: prédio de 2 andares ─────────────────────────── */
  function roteiroDemo() {
    const M = window.Mapping, W = {}, H = 3, PH = 2.88;   /* parede 3 m; laje do andar de cima: topo a 3,0 m */
    const parede = (k, x1, y1, x2, y2, piso, ex) => () => (map) => { W[k] = M.addWall(map, x1, y1, x2, y2, Object.assign({ height: H, espessura: /i/.test(k) ? 0.12 : 0.2, piso, nome: ex || ('Parede ' + k) }, {})); };
    const run = (...fs) => (map) => fs.forEach((f) => f()(map));
    const wid = (k, map) => (W[k] && W[k].id) || ((map.walls || []).find((w) => w.nome === 'Parede ' + k) || {}).id;
    const porta = (k, pos, ex) => () => (map) => M.addDoor(map, 0, 0, Object.assign({ parentWallId: wid(k, map), posAoLongoDaParede: pos, largura: 0.9, altura: 2.1, tipo: 'azul_visor_oval', abertura: 'direita', aberta: true }, ex || {}));
    const janela = (k, pos, ex) => () => (map) => M.addWindow(map, 0, 0, Object.assign({ parentWallId: wid(k, map), posAoLongoDaParede: pos, largura: 1.5, altura: 1.15, alturaPeitoril: 1.0, tipo: 'aluminio_correr3' }, ex || {}));
    const obj = (tipo, x, y, piso, ex) => () => (map) => M.addObject(map, x, y, tipo, Object.assign({ piso, elevacao: 0, forma: 'retangulo', semY0: true }, ex || {}));
    const T = (texto, f, plano, dur, ex) => Object.assign({ texto, aplicar: f, plano, dur: dur || 3 }, ex || {});
    /* passeio: x, z do mapa (2D y) e altura dos pés */
    const p = (x, z, y) => ({ x, z, y: y || 0 }), E2 = 3.0;
    const caps = [
      { titulo: 'O terreno e as paredes do térreo', takes: [
        T('Era uma vez um terreno vazio de 12 × 8 m. A primeira parede nasce na frente.', run(parede('T1', 0, 0, 12, 0, 0)), 'aereo', 3.2, { a0: -1.2, da: 0.4 }),
        T('Depois o lado leste…', run(parede('T2', 12, 0, 12, 8, 0)), 'orbita', 2.6),
        T('…os fundos…', run(parede('T3', 12, 8, 0, 8, 0)), 'orbita', 2.6),
        T('…e o lado oeste fecha o térreo.', run(parede('T4', 0, 8, 0, 0, 0)), 'baixo', 2.8),
        T('Uma parede interna divide a sala do escritório.', run(parede('Ti1', 7, 0, 7, 8, 0)), 'perto', 3)] },
      { titulo: 'Portas e janelas', takes: [
        T('A porta de entrada, na frente.', run(porta('T1', 3.5, { largura: 1.2, tipo: 'metal_amarela_2f', nome: 'Entrada' })), 'perto', 3),
        T('Uma porta liga a sala ao escritório.', run(porta('Ti1', 4, { nome: 'Porta sala–escritório' })), 'perto', 2.8),
        T('As janelas deixam a luz entrar.', run(janela('T1', 9.5), janela('T3', 3), janela('T3', 9), janela('T4', 4)), 'orbita', 3.2)] },
      { titulo: 'A escada e a laje', takes: [
        T('A escada encosta na parede leste do escritório: 17 degraus até 3 m.', run(obj('escada', 11.2, 4, 0, { angulo: -Math.PI, largura: 1.2, profundidade: 4.76, altura: 3, alturaEscada: 3, escadaDegraus: 17, escadaModelo: 'padrao', ligaAndares: { de: 0, para: 1 }, nome: 'Escada' })), 'perto', 3.4),
        T('A laje do andar de cima, com o vão da escada.', run(obj('piso', 6, 4, 0, { nome: 'Laje do andar 1', lajeDoAndar: 1, elevacao: PH, largura: 12, profundidade: 8, altura: 0.12, cor: '#b0b0b0', pisoPoligono: { contorno: [[-6, -4], [6, -4], [6, 4], [-6, 4]], furos: [[[5.8, -2.38], [4.6, -2.38], [4.6, 2.38], [5.8, 2.38]]] } })), 'aereo', 3.4)] },
      { titulo: 'O andar de cima', takes: [
        T('As paredes do 1º andar sobem sobre a laje.', run(parede('S1', 0, 0, 12, 0, 1), parede('S2', 12, 0, 12, 8, 1), parede('S3', 12, 8, 0, 8, 1), parede('S4', 0, 8, 0, 0, 1)), 'aereo', 3.4),
        T('Uma parede separa o quarto do hall da escada.', run(parede('Si1', 5, 0, 5, 8, 1)), 'perto', 2.8),
        T('Porta do quarto e janelas do andar de cima.', run(porta('Si1', 4, { nome: 'Porta do quarto' }), janela('S1', 2.5), janela('S1', 8.5), janela('S3', 3), janela('S4', 4)), 'orbita', 3.2)] },
      { titulo: 'A mobília', takes: [
        T('Na sala: mesa de jantar com cadeiras.', run(obj('mesa', 3.5, 5, 0, { nome: 'Mesa de jantar' }), obj('cadeira', 3.5, 4.3, 0), obj('cadeira', 3.5, 5.7, 0, { angulo: Math.PI })), 'perto', 3),
        T('Poltronas, estante e uma planta.', run(obj('poltrona', 1.2, 2, 0, { angulo: Math.PI / 2 }), obj('poltrona', 1.2, 3.2, 0, { angulo: Math.PI / 2 }), obj('estante', 0.35, 6.8, 0, { angulo: Math.PI / 2 }), obj('planta', 6.4, 0.6, 0)), 'perto', 3),
        T('No escritório: mesa, cadeira, armário.', run(obj('mesa', 8.6, 2, 0, { nome: 'Mesa do escritório' }), obj('cadeira', 8.6, 2.8, 0, { angulo: Math.PI }), obj('armario', 8.2, 7.6, 0, { angulo: Math.PI })), 'perto', 3),
        T('No andar de cima: o quarto…', run(obj('armario', 0.4, 2, 1, { angulo: Math.PI / 2 }), obj('mesa', 2.5, 7.4, 1, { nome: 'Escrivaninha' }), obj('cadeira', 2.5, 6.7, 1), obj('poltrona', 4.2, 1.2, 1)), 'perto', 3),
        T('…e o hall da escada.', run(obj('estante', 7, 7.6, 1, { angulo: Math.PI }), obj('planta', 9.2, 7.4, 1), obj('poltrona', 6.2, 1.2, 1)), 'perto', 3)] },
      { titulo: 'Os setores de renderização', takes: [
        T('Uma caixa volumétrica para o térreo: o setor "Térreo".', run(obj('setor-render', 6, 4, 0, { modelo: 'caixa', nome: 'Térreo', largura: 12.4, profundidade: 8.4, altura: PH, elevacao: 0 })), 'aereo', 3.2),
        T('Outra para o andar de cima: "Andar 1". Fora do setor da câmera, os objetos nem são montados; com "setores vizinhos", o andar de cima e o de baixo ficam prontos.', run(obj('setor-render', 6, 4, 0, { modelo: 'caixa', nome: 'Andar 1', largura: 12.4, profundidade: 8.4, altura: 3.2, elevacao: PH })), 'aereo', 5)] },
      { titulo: 'O passeio', takes: [
        T('O personagem chega pela frente e entra pela porta.', null, null, 7, { passeio: [p(3.5, -4), p(3.5, -0.6), p(3.5, 1.2), p(3.5, 3.0)] }),
        T('Dá a volta na sala: a mesa, as poltronas, a estante.', null, null, 10, { passeio: [p(3.5, 3.0), p(2.2, 3.0), p(2.2, 6.5), p(5.6, 6.5), p(5.6, 4), p(6.2, 4)] }),
        T('Passa pela porta e entra no escritório.', null, null, 8, { passeio: [p(6.2, 4), p(7.8, 4), p(9.6, 3.6), p(9.6, 6.8), p(10.4, 7.3)] }),
        T('Sobe a escada: 17 degraus.', null, null, 7, { passeio: [p(10.4, 7.3), p(11.2, 7.1), p(11.2, 6.38), p(11.2, 1.62, E2), p(11.2, 1.0, E2)] }),
        T('No andar de cima, o hall da escada.', null, null, 8, { passeio: [p(11.2, 1.0, E2), p(9.6, 1.0, E2), p(8.2, 2.4, E2), p(8.2, 6.6, E2), p(5.8, 4, E2)] }),
        T('Entra no quarto e olha pela janela.', null, null, 9, { passeio: [p(5.8, 4, E2), p(4.2, 4, E2), p(2.6, 4, E2), p(2.6, 6.0, E2), p(1.2, 4.2, E2), p(2.4, 1.0, E2)] }),
        T('Fim. O prédio de dois andares está pronto, mobiliado e setorizado — de verdade, no mapa.', null, null, 6, { passeio: [p(2.4, 1.0, E2), p(4.2, 4, E2), p(5.8, 4, E2)] })] },
    ];
    return { titulo: 'Prédio de 2 andares', capitulos: caps, centro: { x: 6, y: 0, z: 4 }, raio: 9 };
  }
  async function demo(opc) {
    if (!window.DB || !DB.addMap || !window.App) return false;
    const m = await DB.addMap({ nome: 'Filme — prédio de 2 andares (' + new Date().toLocaleString('pt-BR') + ')' });
    if (opc && opc.temporaria) m.demoTemporaria = true;   /* [312ª] sai da lista de mapas ao voltar ao mapa de antes (js/demonstracoes.js) */
    m.alturaPiso = 3; m.setores3D = Object.assign({}, m.setores3D || {}, { vizinhos: true });
    await DB.saveMap(m, { immediate: true }); try { await DB.setCurrentMap(m.id); } catch (e) { /* ignora */ }
    await App.openView3D(m.id);
    for (let i = 0; i < 100 && !(E() && E()._ready && V()._map && V()._map.id === m.id); i++) await new Promise((r) => setTimeout(r, 100));
    return tocar(roteiroDemo(), { cam: 'fixa' });
  }

  /* botão 🎬 no cabeçalho do 3D */
  function instalar() {
    const v = V(); if (!v || v._fcBtn) return !!v; v._fcBtn = true;
    if (Array.isArray(v._FERRAMENTAS_CABECALHO) && !v._FERRAMENTAS_CABECALHO.includes('v3d-filme')) v._FERRAMENTAS_CABECALHO = v._FERRAMENTAS_CABECALHO.concat('v3d-filme');
    const mount = v.mount;
    v.mount = async function () {
      const r = await mount.apply(this, arguments);
      try { const ref = document.getElementById('v3d-outliner') || document.getElementById('v3d-hud'); if (ref && !document.getElementById('v3d-filme')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn sm v3d-btn-ferr'; b.id = 'v3d-filme'; b.title = 'Demonstrações: escolha numa lista — o prédio de 2 andares passo a passo, mapas de demonstração, exemplos do app, seus mapas ou um .json — e como mostrar (construção em cenas, despejo ou tour). Ao terminar, volta ao mapa em que estava (ou fica, se preferir).'; b.textContent = '🎬'; ref.insertAdjacentElement('afterend', b); } } catch (e) { /* ignora */ }
      return r;
    };
    const unmount = v.unmount; v.unmount = function () { if (F.ativo) { F.ativo = false; if (F.ui) { F.ui.remove(); F.ui = null; } if (F.roteiro && F.roteiro.modo === 'revelar') { const eg = E(); if (eg) eg._olOcultos = new Set(F._ocultos0 || []); } } return unmount.apply(this, arguments); };   /* [310ª] devolve o "olho" do Outliner */
    document.addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('#v3d-filme'); if (!b) return; e.stopPropagation(); if (F.ativo) return; if (window.Demonstracoes && Demonstracoes.abrirPainel) Demonstracoes.abrirPainel(); else demo(); }, true);   /* [312ª] lista de demonstrações */
    return true;
  }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 400); }

  Object.assign(F, { tocar, sair, demo, deEntidades, filmarEntidades, roteiroDemo, irPara, comando, olhar });
  window.FilmeConstrucao = F;
})();
