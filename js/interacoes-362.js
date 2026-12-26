/* js/interacoes-362.js — [362ª, lote E] PORTA DO RACK NO E E A FOLHA DE PAPEL QUE SE PEGA E SE PÕE EM OUTRO LUGAR (window.Interacoes362)
 *
 * Pedidos (verbatim):
 *  • "Sobre o objeto Rack, deve ser possível abrir e fechar a porta com o botão de interação. Verifique se não há conflito com as teclas usadas
 *    para a sistemática de colocar/retirar equipamentos nele e conectar/desconectar cabos nos equipamentos dele."
 *  • "Sobre o objeto 'Folha de papel', no 'Ver em 3D', deve ser possível pegar a folha e colocá-la em outro lugar. Por exemplo, pegar do chão e
 *    colocar em uma parede ou vice versa."
 *
 * RACK: o E passa a abrir/fechar a porta MIRADA (frente de vidro ou a de trás), com a mesma animação do duplo clique. Conflitos verificados:
 *  • E com um equipamento na mão (modo "carregar" da rede) continua SOLTANDO o equipamento — a interação geral não age nesse modo;
 *  • mirando um equipamento DENTRO do rack (porta aberta) o E continua PEGANDO o equipamento, como antes (a mira acerta o equipamento, não a
 *    porta);
 *  • mirando a porta FECHADA com um equipamento atrás do vidro, o E mostra as duas ações (1 = abrir a porta, 2 = pegar o equipamento);
 *  • L (ligar cabo), M (moldar cabo), Q, R e X da rede não mudaram; o botão direito (menu de montagem do rack) também não.
 * FOLHA: E numa folha (até 2,6 m) → "pegar a folha": aparece a silhueta onde ela vai ficar, presa ao que está na mira — numa PAREDE (ou outra
 * superfície em pé) fica de pé, encostada, com o texto para fora; no chão, numa mesa ou em qualquer superfície deitada fica deitada. E ou
 * clique põe; Esc desiste (ela fica onde estava). Gravado na folha: x, y, elevação, ângulo e naParede362 (de pé numa superfície que não é mural;
 * no mural continua valendo o encaixe da 274ª).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const V3 = () => window.View3D, I = () => window.Interacao;
  const toast = (m, t) => { try { if (window.Utils && Utils.toast) Utils.toast(m, { type: t || 'ok', duration: 2200 }); } catch (e) { /* ignora */ } };
  const FA = 0.297, FL = 0.21;

  /* ═════════════ rack ═════════════ */
  function portaMirada(m) {
    if (!m || !m.obj || m.obj.tipo !== 'rack' || m.dist > 3.2) return null;
    const pk = m.malha && m.malha.userData && m.malha.userData.pick, rp = m.malha && m.malha.userData && m.malha.userData.rackParte;
    if (pk && pk.rackPorta) return pk.rackPorta; if (rp && /^porta:/.test(rp)) return rp.slice(6);
    return null;
  }
  function alternarPorta(obj, lado) {
    const campo = lado === 'traseira' ? 'anguloAberturaTraseira' : 'anguloAbertura', aberta = (+obj[campo] || 0) > 45, patch = { [campo]: aberta ? 0 : 110, _velocidadeGrausPorSeg: 220 };
    if (I() && I().gravarObj) I().gravarObj(obj.id, patch); else Object.assign(obj, patch);
  }
  function regRack() {
    const In = I(); if (!In || !In.registrar) return false; if (In._rack362) return true; In._rack362 = true;
    In.registrar({ id: 'rack362-porta', prioridade: 23, alvo(m) { const lado = portaMirada(m); if (!lado) return null; const campo = lado === 'traseira' ? 'anguloAberturaTraseira' : 'anguloAbertura', ab = (+m.obj[campo] || 0) > 45;
      return { rotulo: (ab ? 'fechar a porta ' : 'abrir a porta ') + (lado === 'traseira' ? 'de trás do rack' : 'do rack'), executar: () => alternarPorta(m.obj, lado) }; } });
    In.registrar({ id: 'rack362-pegar', prioridade: 22, alvo(m, view) { if (!portaMirada(m) || !view || typeof view._redeAlvoMirado !== 'function') return null; const a = view._redeAlvoMirado(); if (!a) return null;
      return { rotulo: 'pegar ' + (a.nome || 'o equipamento') + ' (atrás da porta)', executar: () => view._redePegar(a) }; } });
    return true;
  }

  /* ═════════════ folha de papel ═════════════ */
  /* de pé numa parede: usa o caminho "no mural" do construtor da folha (de pé, texto para a frente), sem o encaixe no mural */
  function ganchoFolha() {
    if (typeof FolhaPapelMeshBuilder === 'undefined' || !FolhaPapelMeshBuilder.prototype._buildFolhaPapelMesh) return false;
    const P = FolhaPapelMeshBuilder.prototype; if (P._f362) return true; P._f362 = true; const b0 = P._buildFolhaPapelMesh;
    P._buildFolhaPapelMesh = function (obj) {
      if (!obj || !obj.naParede362 || (obj.noMural && obj.noMural.id)) return b0.apply(this, arguments);
      Object.defineProperty(obj, 'noMural', { value: { id: 'parede362' }, enumerable: false, configurable: true, writable: true });
      try { return b0.apply(this, arguments); } finally { delete obj.noMural; }
    };
    return true;
  }
  const S = { id: null, fantasma: null, alvo: null, base: 0, orig: null };
  function objDoMotor(id) { const E = V3() && V3()._engine; return ((E && E.mapData && E.mapData.objects) || []).find((o) => o.id === id) || null; }
  function pegar(view, obj, desfazer) {
    const E = view._engine, T = E && E.THREE; if (!T) return; soltar(false);
    let base = 0; (E._pickMeshes || []).forEach((m) => { const pk = m.userData && m.userData.pick; if (pk && pk.ref && pk.ref.id === obj.id && pk.pos) { const de = obj.noMural || obj.naParede362 ? FA / 2 : 0.001; base = pk.pos.y - de - (typeof obj.elevacao === 'number' ? obj.elevacao : 0); } });
    const g = new T.Mesh(new T.PlaneGeometry(FL, FA), new T.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.6, side: T.DoubleSide, depthWrite: false })); g.renderOrder = 999; g.userData.semPick = true; E.scene.add(g);
    Object.assign(S, { id: obj.id, fantasma: g, alvo: null, base, view, desfazer: desfazer || null, orig: { angulo: obj.angulo || 0 } });
    toast('📄 Folha na mão: mire uma parede, o chão ou uma mesa — E ou clique põe, Esc desiste.');
  }
  function soltar(confirmar) {
    if (!S.id) return; const g = S.fantasma, a = S.alvo, id = S.id; if (g && g.parent) g.parent.remove(g); if (g) { g.geometry.dispose(); g.material.dispose(); }
    S.id = null; S.fantasma = null; S.alvo = null; const volta = S.desfazer; S.desfazer = null; if (!confirmar || !a) { if (volta) volta(); return; }
    if (a.conter) { const f = objDoMotor(id); if (f && window.Conter375 && Conter375.guardar(a.conter.o, a.conter.comp, f) && window.MaoItens) MaoItens.tirarObjeto(V3(), f); return; }   /* [375ª K] dentro da pasta ou da gaveta aberta */
    const o = objDoMotor(id) || {}, patch = { x: +a.x.toFixed(4), y: +a.z.toFixed(4), elevacao: +a.elev.toFixed(4), angulo: +a.angulo.toFixed(5), semY0: true, _elevAuto: false, noMural: undefined, naParede362: a.parede ? { n: [+a.nx.toFixed(3), +a.nz.toFixed(3)] } : undefined };
    if (I() && I().gravarObj) I().gravarObj(id, patch); else Object.assign(o, patch);
    try { const E = V3()._engine, oe = objDoMotor(id); if (oe && E.rebuildObjectIncremental) E.rebuildObjectIncremental(oe); } catch (e) { console.warn('[362] folha', e); }
    toast(a.parede ? '📄 Folha presa na parede.' : '📄 Folha posta.');
  }
  function mirar(view) {
    const E = view._engine, T = E.THREE, ray = E.centerRay(view._camera), rc = mirar._rc || (mirar._rc = new T.Raycaster());
    rc.set(new T.Vector3(ray.origin.x, ray.origin.y, ray.origin.z), new T.Vector3(ray.dir.x, ray.dir.y, ray.dir.z).normalize()); rc.near = 0.05; rc.far = 4;
    const assada = (m) => !!(m.userData && (m.userData.assadorUiFora || m.userData.assadorUiFolha));   /* peça assada: o original fica escondido mas continua sendo o alvo (como em js/interacao.js) */
    const ms = (E._pickMeshes || []).filter((m) => m && m.isMesh && (m.visible !== false || assada(m)) && !(m.userData.pick && m.userData.pick.ref && m.userData.pick.ref.id === S.id));
    const h = rc.intersectObjects(ms, false).find((x) => x.face); if (!h) return null;
    const ct = window.Conter375 && Conter375.alvoDe(h.object, h.distance); if (ct && Conter375.podeGuardar(ct.o, ct.comp, { tipo: 'folha-papel' }) === true) return { conter: ct, parede: false, x: h.point.x, z: h.point.z, y: h.point.y + 0.004, rotY: -(S.orig.angulo || 0) };
    const n = h.face.normal.clone().transformDirection(h.object.matrixWorld); if (n.dot(rc.ray.direction) > 0) n.negate();
    if (Math.abs(n.y) < 0.55) { const L = Math.hypot(n.x, n.z) || 1, nx = n.x / L, nz = n.z / L, rotY = Math.atan2(nx, nz);
      return { parede: true, nx, nz, x: h.point.x + nx * 0.004, z: h.point.z + nz * 0.004, y: h.point.y, elev: h.point.y - FA / 2 - S.base, angulo: -rotY, rotY }; }
    if (n.y < 0) return null;
    const rotY = -(S.orig.angulo || 0); return { parede: false, x: h.point.x, z: h.point.z, y: h.point.y + 0.002, elev: h.point.y + 0.0005 - S.base, angulo: S.orig.angulo || 0, rotY };
  }
  function quadro(dt, view) {
    if (!S.id || !S.fantasma || !view || view !== S.view) return; const a = mirar(view); S.alvo = a; const g = S.fantasma; g.visible = !!a; if (!a) return;
    if (a.parede) { g.rotation.set(0, a.rotY, 0); g.position.set(a.x, a.y, a.z); } else { g.rotation.set(-Math.PI / 2, a.rotY, 0, 'YXZ'); g.position.set(a.x, a.y, a.z); }
  }
  function regFolha() {
    const In = I(); if (!In || !In.registrar) return false; if (In._folha362) return true; In._folha362 = true;
    In.registrar({ id: 'folha362-pegar', prioridade: 23, alvo(m, view) { if (S.id || !m || !m.obj || m.obj.tipo !== 'folha-papel' || m.dist > 2.6) return null; return { rotulo: 'pegar a folha (para pôr em outro lugar)', executar: () => pegar(view, m.obj) }; } });
    return true;
  }
  window.addEventListener('keydown', (e) => {
    if (!S.id) return; const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
    if (e.code === 'KeyE' && !e.repeat) { e.preventDefault(); e.stopImmediatePropagation(); if (S.alvo) soltar(true); else toast('Mire uma superfície para pôr a folha.', 'info'); }
    else if (e.code === 'Escape') { soltar(false); toast('Folha devolvida ao lugar.'); }
  }, true);
  window.addEventListener('mousedown', (e) => { if (!S.id || e.button !== 0 || !document.pointerLockElement || !S.alvo) return; e.preventDefault(); e.stopImmediatePropagation(); soltar(true); }, true);

  (function t1(n) { const a = regRack(), b = regFolha(), c = ganchoFolha(); if (!(a && b && c) && n < 160) setTimeout(() => t1(n + 1), 250); })(0);
  (function tq(n) { const E = window.EnvironmentTimeSystem; if (E && E.porQuadro) { if (!E._int362) { E._int362 = true; E.porQuadro.push((dt, view) => { try { quadro(dt, view); } catch (er) { /* ignora */ } }); } } else if (n < 160) setTimeout(() => tq(n + 1), 250); })(0);
  window.Interacoes362 = { alternarPorta, portaMirada, pegar, soltar, mirar, S };
})();
