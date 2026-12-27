/* =====================================================================================================================
 * js/setores-debug.js — [245ª rodada] SETORES NO DEBUG DO "VER EM 3D" + EDITOR DE FACES (window.SetoresDebug).
 *
 * Pedidos: "No 'Ver em 3D', no modo debug, deve dar para ver os setores automáticos do mundo e os setores feitos manualmente." +
 * "Deve ser possível editar os setores, semelhante ao jeito que é feito no Modelador do 'Ver em 3D' [...] 6 faces da caixa, podendo clicar
 * numa face e puxar ou empurrar ela de modo a modificar as suas dimensões."
 *
 *   • VER: com Configurações 3D › Debug ligado e "Mostrar os setores" (debugSetores, padrão ligado), um grupo à parte na cena (fora do
 *     _group dos objetos: não entra no clique, no orçamento nem no corte) desenha as arestas de cada caixa:
 *       – setor desenhado à mão: cor do setor + nome (etiqueta), caixa levemente preenchida;
 *       – setor automático (grade): cinza tracejado (só os 400 mais perto da câmera);
 *       – setor ATIVO agora (montado): verde.
 *   • EDITAR ("Editar os setores puxando as faces", debugSetoresEditar; com o cursor solto, fora do Pointer Lock): passar o mouse sobre a
 *     caixa acende a FACE apontada; clicar e arrastar puxa/empurra só aquela face (o lado oposto fica parado) — largura (faces ±x locais),
 *     profundidade (±z) ou altura (topo/base). Ao soltar grava no objeto 'setor-render' (largura/profundidade/altura/x/y/elevação), com
 *     histórico de gravação do mapa. Arrastar uma caixa AUTOMÁTICA cria um setor desenhado com aquela caixa (e já com a face puxada).
 *   • [252ª] MODO DE EDIÇÃO DOS SETORES — pergunta: "Sobre a opção 'Editar os setores puxando as faces', como é possível fazer isto. Um modo
 *     especial para ativar/desativar no cenário 3D, neste modo, apenas os setores podem ser modificados em suas dimensões." Agora é um MODO:
 *     botão "📐" da barra de debug (lateral esquerda do Ver em 3D, com o debug ligado) ou a opção das Configurações 3D. Ligado: o cursor fica
 *     solto (sai do Pointer Lock), as caixas dos setores aparecem (mesmo com "Mostrar os setores" desmarcado), uma faixa no topo explica o que
 *     fazer e o clique no cenário só pega FACES DE SETOR — selecionar objetos, construir e travar o cursor ficam bloqueados até sair
 *     (botão "Sair" da faixa, Esc ou o mesmo botão da barra).
 *   • [253ª] Pedido: "deve-se poder clicar na tela e usar o mouse para apontar normalmente (hoje o apontamento trava na direção de início do
 *     modo). A edição não funciona (clica e arrasta e nada acontece). Ao apontar para a face de um setor, ela fica pintada com a cor da aresta
 *     com opacidade reduzida [...] Ao clicar na face e arrastar, ela se move [...] na sua dimensão (normal da face). Neste modo nenhum objeto
 *     do cenário pode ser alvo do apontamento, só faces de setores [...] as faces têm um detalhe (ponto) bem no meio que permite selecioná-las
 *     entre várias faces" (como no Modo Face do Modelador). Agora:
 *       – clicar no cenário (fora de uma face) trava o cursor e o mouse gira a câmera normalmente; a MIRA (centro da tela) aponta as faces.
 *         Com o cursor solto (Esc), o próprio cursor aponta. Esc com o cursor solto sai do modo;
 *       – cada face das caixas editáveis tem um PONTO no centro (quadradinho escuro com borda clara, sempre por cima): mirar perto do ponto
 *         escolhe aquela face mesmo atrás de outras; longe de qualquer ponto vale a face atravessada pelo raio;
 *       – a face apontada fica pintada com a cor das arestas daquele setor, translúcida;
 *       – clicar e arrastar move a face ao longo da normal (com o cursor travado, o movimento do mouse vai para a face e a câmera não gira);
 *         ao soltar grava no setor (e no histórico: Ctrl+Z desfaz, Ctrl+Y refaz);
 *       – o destaque/mira de objetos do motor fica desligado neste modo (só faces de setores são alvo).
 *     Causa do "nada acontece": o pointerdown exigia o cursor solto e saía do Pointer Lock; o clique seguinte era bloqueado e a câmera não
 *     girava mais (a mira ficava presa na direção de entrada), e a gravação ia só para View3D._map — se o motor usava outra cópia do mapa
 *     (E.mapData), a caixa voltava ao tamanho antigo no redesenho seguinte. Agora grava nas duas cópias.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const SD = { grupo: null, _sig: '', _t: 0, _hover: null, _drag: null, MAX_AUTO: 400 };
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const modo = () => cfg().debugModoAtivo === true && cfg().debugSetoresEditar === true;   /* [252ª] modo de edição dos setores */
  const ligado = () => cfg().debugModoAtivo === true && (cfg().debugSetores !== false || cfg().debugSetoresEditar === true);
  const editando = () => modo() && !!(window.View3D && View3D._engine);
  const S = () => window.SpatialOcclusionVolumeEngine;
  const eng = () => window.View3D && View3D._engine;

  function etiqueta(T, txt, cor) {
    const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 256; c.height = 48;
    g.fillStyle = 'rgba(15,23,42,0.78)'; g.fillRect(0, 0, 256, 48); g.strokeStyle = cor; g.lineWidth = 4; g.strokeRect(2, 2, 252, 44);
    g.fillStyle = '#fff'; g.font = 'bold 22px system-ui, sans-serif'; g.textBaseline = 'middle'; g.fillText(String(txt).slice(0, 18), 10, 25);
    const t = new T.CanvasTexture(c), sp = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
    sp.scale.set(2.6, 0.49, 1); sp.renderOrder = 999; return sp;
  }
  function limpar() {
    const g = SD.grupo; if (!g) return;
    g.traverse((n) => { if (n.geometry) n.geometry.dispose(); if (n.material) { if (n.material.map) n.material.map.dispose(); n.material.dispose(); } });
    if (g.parent) g.parent.remove(g); SD.grupo = null; SD._sig = '';
  }
  /** monta o grupo de depuração (só quando algo mudou: caixas, setores ativos, câmera andou muito para as automáticas) */
  function montar(E, m) {
    const T = E.THREE, Z = S().zonasDe(m), cam = View3D._camera || { x: 0, y: 0, z: 0 };
    let sig = S().versao + ':' + Z.size + ':' + (editando() ? 1 : 0) + ':' + Math.round(cam.x / 20) + ',' + Math.round(cam.z / 20);
    Z.forEach((z) => { if (z.ativo) sig += '|' + z.nome; });
    if (sig === SD._sig && SD.grupo && SD.grupo.parent === E.scene) return;
    limpar(); SD._sig = sig;
    const g = new T.Group(); g.name = 'setoresDebug'; g.userData.semPick = true;
    const autos = [];
    Z.forEach((z) => { if (z.auto) z.caixas.forEach((b) => autos.push({ z, b, d: Math.hypot(b.x - cam.x, b.z - cam.z) })); });
    autos.sort((a, b) => a.d - b.d);
    const lista = [];
    Z.forEach((z) => { if (!z.auto) z.caixas.forEach((b) => lista.push({ z, b })); });
    autos.slice(0, SD.MAX_AUTO).forEach((x) => lista.push(x));
    const vistos = new Set(), pontos = [];
    lista.forEach(({ z, b }) => {
      const H = Math.max(0.05, b.y1 - b.y0), cor = z.ativo ? '#22c55e' : (z.auto ? '#94a3b8' : (z.cor || '#38bdf8'));
      const box = new T.BoxGeometry(b.W, H, b.D), ed = new T.EdgesGeometry(box);
      const mat = z.auto ? new T.LineDashedMaterial({ color: cor, dashSize: 0.6, gapSize: 0.4, transparent: true, opacity: 0.7, depthTest: false }) : new T.LineBasicMaterial({ color: cor, transparent: true, opacity: 0.95, depthTest: false });
      const ls = new T.LineSegments(ed, mat); if (z.auto) ls.computeLineDistances();
      ls.position.set(b.x, (b.y0 + b.y1) / 2, b.z); ls.rotation.y = -(b.a || 0); ls.renderOrder = 998; g.add(ls);
      if (!z.auto || editando()) {   /* preenchimento leve: é também o alvo do clique do editor de faces */
        const f = new T.Mesh(box, new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: z.auto ? 0.02 : 0.06, depthWrite: false, side: T.DoubleSide }));
        f.position.copy(ls.position); f.rotation.copy(ls.rotation); f.userData = { setorFace: { zona: z, caixa: b, cor } }; f.renderOrder = 997; g.add(f);
        if (editando()) {   /* [253ª] ponto no centro de cada face (como o Modo Face do Modelador) */
          f.updateMatrixWorld(true);
          [['x', 1], ['x', -1], ['y', 1], ['y', -1], ['z', 1], ['z', -1]].forEach(([ax, sg]) => {
            const v = new T.Vector3(ax === 'x' ? sg * b.W / 2 : 0, ax === 'y' ? sg * H / 2 : 0, ax === 'z' ? sg * b.D / 2 : 0).applyMatrix4(f.matrixWorld);
            pontos.push({ mesh: f, ax, sg, p: v });
          });
        }
      } else box.dispose();
      if (!z.auto && !vistos.has(z.nome)) { vistos.add(z.nome); const sp = etiqueta(T, z.nome + (z.ativo ? ' ●' : ''), cor); sp.position.set(b.x, b.y1 + 0.4, b.z); g.add(sp); }
    });
    SD._pontos = pontos;
    if (pontos.length) {   /* dois Points por cima de tudo: borda clara 9 px + miolo escuro 5 px */
      const pos = new Float32Array(pontos.length * 3); pontos.forEach((q, i) => { pos[i * 3] = q.p.x; pos[i * 3 + 1] = q.p.y; pos[i * 3 + 2] = q.p.z; });
      [[9, 0xf8fafc], [5, 0x050505]].forEach(([tam, c], k) => {
        const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(k ? pos.slice() : pos, 3));
        const pts = new T.Points(geo, new T.PointsMaterial({ color: c, size: tam, sizeAttenuation: false, depthTest: false, depthWrite: false, transparent: true }));
        pts.renderOrder = 1002 + k; pts.frustumCulled = false; pts.userData.semPick = true; g.add(pts);
      });
    }
    E.scene.add(g); SD.grupo = g;
  }
  function quadro(dt, view, E) {
    E = E || eng(); if (!E || !E.scene || !E.THREE) return;
    if (!ligado() || !S() || !E.mapData) { if (SD.grupo) limpar(); return; }
    /* [253ª] cursor travado: a mira (centro da tela) aponta as faces, ~12×/s */
    if (editando() && travado() && !SD._drag && SD.grupo) { SD._tmira = (SD._tmira || 0) - (dt || 0.016); if (SD._tmira <= 0) { SD._tmira = 0.08; const c = centroTela(); destacar(c ? apontar(c.x, c.y) : null); } }
    SD._t -= dt || 0.016; if (SD._t > 0 && SD.grupo) return; SD._t = 0.25;
    if (SD._drag) return;   /* durante o arraste o grupo não é refeito (a caixa em prévia é mexida direto) */
    try { montar(E, E.mapData); } catch (e) { console.warn('[SetoresDebug]', e); }
  }

  /* ─────────────────────────── editor de faces ─────────────────────────── */
  const tela = () => { const E = eng(); return document.querySelector('#v3d-canvas') || (E && E.renderer && E.renderer.domElement); };
  const travado = () => { const el = tela(); return !!(el && document.pointerLockElement === el); };
  function centroTela() { const el = tela(); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }
  /** [253ª] face apontada no ponto de tela (cx, cy): 1º o PONTO de centro de face mais perto (até 14 px — escolhe entre faces sobrepostas,
   *  o mais próximo da câmera em caso de empate); senão a face atravessada pelo raio. Só faces de setores (nunca objetos). */
  function apontar(cx, cy) {
    const E = eng(); if (!E || !E.camera3 || !SD.grupo) return null; const T = E.THREE, el = tela(); if (!el) return null;   /* o 3D é apresentado no #v3d-canvas (o canvas do renderer fica fora da tela) */
    const r = ((window.View3D && View3D._caixaImagem3D329 && View3D._caixaImagem3D329(el)) || el.getBoundingClientRect());   /* [380ª] caixa real da imagem */ if (cx < r.left || cx > r.right || cy < r.top || cy > r.bottom) return null;
    const cam = E.camera3; cam.updateMatrixWorld(); let melhor = null, nota = Infinity; const v = new T.Vector3();
    (SD._pontos || []).forEach((q) => {
      v.copy(q.p).project(cam); if (v.z > 1 || v.z < -1) return;
      const px = r.left + (v.x + 1) / 2 * r.width, py = r.top + (1 - v.y) / 2 * r.height, d = Math.hypot(px - cx, py - cy); if (d > 14) return;
      const n = d + q.p.distanceTo(cam.position) * 0.05; if (n < nota) { nota = n; melhor = q; }
    });
    if (melhor) return { mesh: melhor.mesh, ax: melhor.ax, sg: melhor.sg, point: melhor.p.clone(), r, E, T, ponto: true };
    const rc = new T.Raycaster(), p = new T.Vector2(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    rc.setFromCamera(p, cam);
    const alvos = SD.grupo.children.filter((n) => n.isMesh && n.userData.setorFace);
    const hs = rc.intersectObjects(alvos, false).filter((h) => h.face); if (!hs.length) return null;
    const { ax, sg } = eixoDaFace(hs[0].face.normal);
    return { mesh: hs[0].object, ax, sg, point: hs[0].point.clone(), r, E, T, ponto: false };
  }
  function eixoDaFace(n) { const ax = Math.abs(n.x) > 0.5 ? 'x' : Math.abs(n.y) > 0.5 ? 'y' : 'z'; return { ax, sg: Math.sign(n[ax]) || 1 }; }
  /** [253ª] a face apontada fica pintada com a cor das arestas do setor, translúcida (e o ponto dela aceso) */
  function destacar(R) {
    const mesmo = R && SD._hoverChave === (R.mesh.uuid + R.ax + R.sg);
    if (mesmo && SD._hover && SD._hover.parent === R.mesh) return;
    if (SD._hover) { if (SD._hover.parent) SD._hover.parent.remove(SD._hover); SD._hover.traverse((n) => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); }); } SD._hover = null; SD._hoverChave = null; SD._alvo = null;
    if (!R) return; const T = R.T, mesh = R.mesh, { ax, sg } = R, b = mesh.userData.setorFace.caixa, H = b.y1 - b.y0, cor = mesh.userData.setorFace.cor || '#38bdf8';
    const dims = { x: [b.D, H], y: [b.W, b.D], z: [b.W, H] }[ax], pl = new T.Mesh(new T.PlaneGeometry(dims[0], dims[1]), new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: 0.38, depthTest: false, depthWrite: false, side: T.DoubleSide }));
    if (ax === 'x') { pl.rotation.y = Math.PI / 2; pl.position.x = sg * b.W / 2; } else if (ax === 'y') { pl.rotation.x = -Math.PI / 2; pl.position.y = sg * H / 2; } else pl.position.z = sg * b.D / 2;
    const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, 0.001]), 3));
    const pt = new T.Points(pg, new T.PointsMaterial({ color: 0xfacc15, size: 11, sizeAttenuation: false, depthTest: false, depthWrite: false, transparent: true })); pt.renderOrder = 1005; pl.add(pt);
    pl.renderOrder = 1000; mesh.add(pl); SD._hover = pl; SD._hoverChave = mesh.uuid + ax + sg; SD._alvo = R;
  }
  function aoMover(ev) {
    if (!editando()) { if (SD._hover) destacar(null); return; }
    if (SD._drag) { if (!SD._drag.travado) arrastar(ev); return; }
    if (travado()) return;   /* com o cursor travado quem aponta é a mira (ver quadro) */
    const agora = performance.now(); if (agora - (SD._tm || 0) < 50) return; SD._tm = agora;
    destacar(apontar(ev.clientX, ev.clientY));
  }
  /** [253ª] cursor travado + arrastando uma face: o movimento do mouse vai para a face (a câmera não gira) */
  function aoMoverTravado(ev) {
    const D = SD._drag; if (!D || !D.travado) return;
    ev.stopImmediatePropagation(); D.vx += ev.movementX || 0; D.vy += ev.movementY || 0; arrastar({ clientX: D.vx, clientY: D.vy });
  }
  /** o evento caiu no cenário 3D (não num botão/painel por cima dele)? */
  function noCenario(ev) { const el = tela(); if (!el || !ev.target) return false; if (ev.target === el) return true; const r = el.getBoundingClientRect(); return ev.target.closest && !ev.target.closest('button, input, select, textarea, label, a, [class*="panel"], [class*="card"], [class*="modal"], .visaoCorte, .barraDebug, .setoresModo') && ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom && (ev.target === el.parentElement || el.parentElement.contains(ev.target)); }
  /* [252ª] no modo de edição, o clique no cenário nunca chega à View3D (sem selecionar objeto, construir nem travar o cursor por ela) */
  function bloquear(ev) { if (!editando() || !(travado() || noCenario(ev))) return; ev.stopPropagation(); if (ev.cancelable) ev.preventDefault(); }
  function aoApertar(ev) {
    if (!editando()) return;
    const trav = travado(); if (!trav && !noCenario(ev)) return;
    ev.stopPropagation(); if (ev.cancelable) ev.preventDefault();
    if (ev.button !== 0) return;
    const c = trav ? centroTela() : { x: ev.clientX, y: ev.clientY }; let R = c ? apontar(c.x, c.y) : null;
    if (!trav && R && !R.ponto) R = null;   /* cursor solto: só o PONTO de uma face já agarra; o resto do cenário trava o cursor (dentro de um setor tudo é face) */
    if (!R) {   /* [253ª] clique fora das faces: trava o cursor para mirar com o mouse (como na navegação normal) */
      if (!trav) { const el = tela(); try { const pr = el && el.requestPointerLock && el.requestPointerLock(); if (pr && pr.catch) pr.catch(() => {}); } catch (e) { /* ignora */ } }
      return;
    }
    const T = R.T, mesh = R.mesh, { ax, sg } = R, info = mesh.userData.setorFace;
    const nL = new T.Vector3(ax === 'x' ? sg : 0, ax === 'y' ? sg : 0, ax === 'z' ? sg : 0), nW = nL.clone().applyQuaternion(mesh.quaternion);
    const P = R.point.clone(), s0 = P.clone().project(R.E.camera3), s1 = P.clone().add(nW).project(R.E.camera3);
    let dir = { x: (s1.x - s0.x) * R.r.width / 2, y: -(s1.y - s0.y) * R.r.height / 2 };
    if (dir.x * dir.x + dir.y * dir.y < 400 || s1.z > 1 || s0.z > 1) dir = { x: 0, y: -60 };   /* face de frente para a câmera (a normal quase não aparece na tela): arrastar para CIMA puxa a face para fora, 60 px por metro */
    SD._drag = { mesh, info, ax, sg, dir, x0: c.x, y0: c.y, vx: c.x, vy: c.y, travado: trav, d: 0, pos0: mesh.position.clone(), nW, b: Object.assign({}, info.caixa) };
    destacar(R);
  }
  function arrastar(ev) {
    const D = SD._drag, L2 = D.dir.x * D.dir.x + D.dir.y * D.dir.y; if (L2 < 1e-6) return;
    let d = ((ev.clientX - D.x0) * D.dir.x + (ev.clientY - D.y0) * D.dir.y) / L2;
    const b = D.b, base = D.ax === 'x' ? b.W : D.ax === 'z' ? b.D : b.y1 - b.y0; d = Math.max(0.3 - base, Math.round(d * 20) / 20);   /* passo de 5 cm, mínimo de 30 cm */
    D.d = d; const k = (base + d) / base, sc = { x: 1, y: 1, z: 1 }; sc[D.ax] = k;
    D.mesh.scale.set(sc.x, sc.y, sc.z); D.mesh.position.copy(D.pos0).addScaledVector(D.nW, d / 2);
    const ls = SD.grupo && SD.grupo.children.find((n) => n.isLineSegments && n.position.distanceTo(D.pos0) < 1e-6 && Math.abs(n.rotation.y - D.mesh.rotation.y) < 1e-6);
    if (ls) { ls.scale.copy(D.mesh.scale); ls.position.copy(D.mesh.position); D.ls = ls; }
    const txtMed = { x: 'Largura', z: 'Profundidade', y: 'Altura' }[D.ax] + ': ' + (base + d).toFixed(2).replace('.', ',') + ' m (' + (d >= 0 ? '+' : '') + d.toFixed(2).replace('.', ',') + ')';
    if (SD._dica) SD._dica.textContent = txtMed;
    if (SD._faixa) { const sp = SD._faixa.querySelector('span'); if (sp) sp.innerHTML = '📐 <b>Modo de edição dos setores</b> — ' + txtMed; }   /* [252ª] a medida ao vivo aparece na faixa do modo */
  }
  const TXT_FAIXA = '📐 <b>Modo de edição dos setores</b> — clique no cenário para mirar com o mouse; mire uma face (acende; o ponto do meio escolhe entre faces sobrepostas), segure o clique e arraste para mover. Com o cursor solto, dá para agarrar direto pelo ponto. Esc solta o cursor; Esc de novo sai.';
  function aoSoltar() {
    const D = SD._drag; if (!D) return; SD._drag = null;
    try { if (Math.abs(D.d) >= 0.01) gravar(D); } catch (e) { console.warn('[SetoresDebug] gravar', e); }
    destacar(null); SD._sig = ''; SD._t = 0;
    if (SD._faixa) { const sp = SD._faixa.querySelector('span'); if (sp) sp.innerHTML = TXT_FAIXA; }
  }
  const CAMPOS_SETOR = ['largura', 'profundidade', 'altura', 'x', 'y', 'elevacao'];
  /** [253ª] todas as cópias vivas do mapa (View3D._map, a do motor e a do 2D, quando são objetos diferentes do mesmo mapa) */
  function copiasDoMapa(m) { const out = [m]; [eng() && eng().mapData, window.MapView && MapView._map].forEach((mm) => { if (mm && out.indexOf(mm) < 0 && mm.id === m.id) out.push(mm); }); return out; }
  function aplicarNoSetor(m, id, valores, objNovo) {
    copiasDoMapa(m).forEach((mm) => { const lst = mm.objects = mm.objects || []; let c = lst.find((x) => x.id === id); if (!c && objNovo) { c = mm === m ? objNovo : JSON.parse(JSON.stringify(objNovo)); lst.push(c); } if (c && valores) Object.assign(c, valores); });
  }
  function removerSetor(m, id) { copiasDoMapa(m).forEach((mm) => { const i = (mm.objects || []).findIndex((x) => x.id === id); if (i >= 0) mm.objects.splice(i, 1); }); }
  function depoisDeMudar() {
    const m = window.View3D && View3D._map;
    try { if (window.View3D && View3D._saveMap) View3D._saveMap(); else if (m && window.DB && DB.saveMap) DB.saveMap(m); } catch (e) { /* ignora */ }
    const Sv = S(); if (Sv) { Sv._zt = 0; Sv._sig = ''; }
    SD._sig = ''; SD._t = 0; if (window.MapView) MapView._redrawDirty = true;
  }
  function gravar(D) {
    const m = window.View3D && View3D._map; if (!m) return; const b = D.b, a = b.a || 0, d = D.d;
    const ux = Math.cos(a), uy = Math.sin(a), vx = -Math.sin(a), vy = Math.cos(a);
    let o = b.o; const novo = !o;
    if (o) { const viva = (m.objects || []).find((x) => x.id === o.id); if (viva) o = viva; }
    if (!o) {   /* caixa automática: vira um setor desenhado */
      const n = (m.objects || []).filter((x) => x.tipo === 'setor-render').length + 1;
      o = { id: 'setorFace_' + Math.random().toString(36).slice(2, 9), tipo: 'setor-render', modelo: 'caixa', forma: 'retangulo', nome: 'Setor ' + n, x: b.x, y: b.z, angulo: a, largura: b.W, profundidade: b.D, altura: b.y1 - b.y0, elevacao: b.y0, piso: 0, semY0: true };
    }
    const antes = {}; CAMPOS_SETOR.forEach((k) => { antes[k] = o[k]; });
    const p = {};
    if (D.ax === 'x') { p.largura = +(+o.largura + d).toFixed(3); p.x = +(+o.x + ux * D.sg * d / 2).toFixed(3); p.y = +(+o.y + uy * D.sg * d / 2).toFixed(3); }
    else if (D.ax === 'z') { p.profundidade = +(+o.profundidade + d).toFixed(3); p.x = +(+o.x + vx * D.sg * d / 2).toFixed(3); p.y = +(+o.y + vy * D.sg * d / 2).toFixed(3); }
    else { p.altura = +(+o.altura + d).toFixed(3); if (D.sg < 0) p.elevacao = +((+o.elevacao || 0) - d).toFixed(3); }
    Object.assign(o, p);
    aplicarNoSetor(m, o.id, p, novo ? o : null);
    depoisDeMudar();
    /* [253ª] histórico (Ctrl+Z / Ctrl+Y): desfaz a medida (ou apaga o setor criado a partir de uma caixa automática) */
    try {
      if (window.History && History.push) {
        const id = o.id, molde = novo ? JSON.parse(JSON.stringify(o)) : null, rot = 'setor "' + (o.nome || 'Setor') + '" (' + ({ x: 'largura', z: 'profundidade', y: 'altura' }[D.ax]) + ')';
        History.push({ label: rot, undo: async () => { const mm = View3D._map; if (!mm) return; if (molde) removerSetor(mm, id); else aplicarNoSetor(mm, id, antes); depoisDeMudar(); },
          redo: async () => { const mm = View3D._map; if (!mm) return; if (molde) aplicarNoSetor(mm, id, null, JSON.parse(JSON.stringify(molde))); else aplicarNoSetor(mm, id, p); depoisDeMudar(); } });
      }
    } catch (e) { /* ignora */ }
    try { if (window.Utils && Utils.toast) Utils.toast('🧊 Setor "' + (o.nome || 'Setor') + '": ' + ({ x: 'largura ' + p.largura, z: 'profundidade ' + p.profundidade, y: 'altura ' + p.altura }[D.ax]) + ' m', { duration: 1800 }); } catch (e) { /* ignora */ }
  }
  /* [252ª] faixa do modo no topo do Ver em 3D, com "Sair"; Esc também sai */
  function faixaModo() {
    const on = editando(); let el = SD._faixa;
    if (on && !el) {
      const cont = (document.querySelector('#v3d-canvas') || {}).parentElement; if (!cont) return;
      el = SD._faixa = document.createElement('div'); el.className = 'setoresModo';
      el.style.cssText = 'position:absolute;left:50%;top:56px;transform:translateX(-50%);z-index:70;display:flex;gap:10px;align-items:center;padding:6px 12px;border-radius:10px;background:rgba(120,53,15,.92);border:1px solid #fbbf24;color:#fef3c7;font:12.5px system-ui;box-shadow:0 4px 16px rgba(0,0,0,.4);max-width:min(92%,760px);pointer-events:none';   /* [253ª] a faixa não tapa a mira/cursor: só o botão Sair recebe clique */
      el.innerHTML = '<span>' + TXT_FAIXA + '</span><button type="button" class="btn sm" style="padding:2px 10px;pointer-events:auto;flex:none" title="Sai do modo de edição dos setores">Sair (Esc)</button>';
      el.querySelector('button').onclick = () => sairModo();
      cont.appendChild(el);
    } else if (!on && el) { el.remove(); SD._faixa = null; }
  }
  function sairModo() { try { MapConfig.set({ debugSetoresEditar: false }); } catch (e) { /* ignora */ } if (MapConfig._cache) MapConfig._cache.debugSetoresEditar = false; faixaModo(); destacar(null); }
  function alternarModo() { const on = !(cfg().debugSetoresEditar === true); try { MapConfig.set({ debugSetoresEditar: on }); } catch (e) { /* ignora */ } if (MapConfig._cache) MapConfig._cache.debugSetoresEditar = on; SD._sig = ''; SD._t = 0; faixaModo(); return on; }
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && editando()) { e.stopPropagation(); if (travado()) { try { document.exitPointerLock(); } catch (er) { /* ignora */ } } else sairModo(); } }, true);
  ['click', 'dblclick', 'mousedown', 'mouseup', 'contextmenu'].forEach((t) => window.addEventListener(t, bloquear, true));
  /* dica fixa no canto enquanto o editor está ligado */
  function dica() {
    faixaModo();
    const on = false && editando() && !!SD.grupo; let el = SD._dica;   /* [252ª] a faixa do modo (topo) substitui esta dica */
    if (on && !el) { el = SD._dica = document.createElement('div'); el.style.cssText = 'position:fixed;left:12px;bottom:64px;z-index:9999;padding:6px 10px;border-radius:8px;background:rgba(15,23,42,.85);color:#fde68a;font:12px system-ui;pointer-events:none'; el.textContent = '🧊 Editar setores: aponte uma face (acende) e arraste para puxar/empurrar'; document.body.appendChild(el); }
    else if (!on && el) { el.remove(); SD._dica = null; }
  }
  window.addEventListener('pointerdown', aoApertar, true);
  window.addEventListener('pointermove', aoMover, true);
  window.addEventListener('pointerup', aoSoltar, true);
  window.addEventListener('mousemove', aoMoverTravado, true);
  /* [253ª] no modo, a mira/destaque de OBJETOS do motor fica desligada: só faces de setores são alvo */
  (function desligarMiraDeObjetos() {
    const P = window.Engine3D && Engine3D.prototype; if (!P || !P._updateHoverHighlight) { setTimeout(desligarMiraDeObjetos, 500); return; }
    if (P._updateHoverHighlight._setores) return;
    const orig = P._updateHoverHighlight;
    P._updateHoverHighlight = function (camera) {
      if (!editando()) return orig.call(this, camera);
      this._miraAtual = null; ['_hoverTile', '_hoverWall', '_hoverPick'].forEach((k) => { if (this[k]) this[k].visible = false; });
      if (this._outlineCtx && this._outlineCanvas) this._outlineCtx.clearRect(0, 0, this._outlineCanvas.width, this._outlineCanvas.height);
      return undefined;
    };
    P._updateHoverHighlight._setores = true;
  })();
  setInterval(dica, 500);
  function instalar() {
    if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro && !SD._pq) { SD._pq = true; EnvironmentTimeSystem.porQuadro.push(quadro); return; }
    if (!SD._pq) setTimeout(instalar, 500);
  }
  instalar();
  Object.assign(SD, { quadro, montar, limpar, gravar, eixoDaFace, alternarModo, sairModo, editando, apontar, centroTela });
  window.SetoresDebug = SD;
})();
