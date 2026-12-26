/* js/transformacao-368.js — [368ª, lote 8] EDITAR NO "VER EM 3D": PEÇA DESASSADA, TRANSFORMAÇÃO NOS EIXOS DO MUNDO E MIRA COM AS ROTAÇÕES
 *
 * Pedidos (17/12/2026):
 *  1) "no 'Modo Edição', enquanto a janela de propriedades de um objeto estiver aberta, o objeto que está tendo suas propriedades editadas
 *     deve ficar 'desassado'. Ao fechar a janela de propriedades desse objeto, ele volta a ser assado no cenário." + o teste da Telha
 *     (Giro de inclinação 15°, seta segurada no "Giro em Y": o fps caía e a telha não girava). CAUSA: cada mudança numa peça assada marcava o
 *     GRUPO assado inteiro para ser refeito (todas as células do grupo, com orçamento de 12 ms por quadro) e a peça continuava fora do
 *     desenho até a célula dela ser refeita — a cada repetição da tecla, tudo de novo. AGORA: com a janela aberta, a peça sai da fusão (só a
 *     célula dela é refeita, uma vez) e é desenhada sozinha; mexer nela refaz só ela. Ao fechar, volta para a fusão (Assador.definirEditando).
 *  2) "Transformação" (Posição, Rotação nos eixos do mundo, Escala, Dimensões, como no Blender), espelho da janela de propriedades; os
 *     valores de "Giro em Y" e "Giro de inclinação" aparecem em X, Y e Z da Rotação. Ver Transformacao368.mundo/patchDoMundo (usados por
 *     js/modeler/modeler-ui.js). A seção acompanha o objeto cuja janela de propriedades está aberta.
 *  3) "quando forem aplicadas rotações, o raycaster deve bater no objeto com as rotações atuais. Atualmente [...] está batendo e destacando
 *     como se objeto estivesse sem as rotações (Giro em Y e Giro de inclinação)." — a caixa de clique (obb) só tinha o giro em Y (e a da
 *     Telha nem isso: era a caixa alinhada aos eixos). Agora, objeto com inclinação/giro lateral (ou Telha girada) ganha a caixa no
 *     referencial dele (obb.q368) e o teste do raio, o "estou dentro da caixa" e o destaque da mira usam essa orientação.
 *
 * Orientação de um objeto (sem malha própria do Modelador):  Q = Ry·Rx(−inclinação)·Rz(giro lateral)·Ry⁻¹ · Qextra(rotX, rotZ) · Ry
 * com Ry = giro em Y (rotY = −angulo). Na Transformação, X tem o sentido do "Giro de inclinação" (+ = frente para cima, com giro em Y
 * zero) e Y o do "Giro em Y" — os mesmos números da janela de propriedades; Z = giro em torno do eixo Z do mundo (regra da mão direita). JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Transformacao368) return;
  const D = Math.PI / 180;
  const THREE_ = () => (window.View3D && View3D._engine && View3D._engine.THREE) || window.THREE || null;
  const arred = (v) => Math.round(v * 1000) / 1000;

  const T = {
    /** o objeto tem orientação além do giro em Y? */
    temExtra(o) {
      if (!o) return false; const xf = o.customMeshXform;
      return !!(+o.inclinacao367 || +o.rolagem368 || (!o.customMesh && xf && (+xf.rotX || +xf.rotZ)));
    },
    /** quatérnio da orientação do objeto (ver cabeçalho) */
    quat(o, TH) {
      TH = TH || THREE_(); const Y = new TH.Vector3(0, 1, 0), xf = (!o.customMesh && o.customMeshXform) || {};
      const qY = new TH.Quaternion().setFromAxisAngle(Y, -(+o.angulo || 0));
      const qT = qY.clone().multiply(new TH.Quaternion().setFromEuler(new TH.Euler(-(+o.inclinacao367 || 0) * D, 0, (+o.rolagem368 || 0) * D, 'XYZ'))).multiply(qY.clone().invert());
      const qE = new TH.Quaternion().setFromEuler(new TH.Euler(+xf.rotX || 0, 0, +xf.rotZ || 0, 'XYZ'));
      return qT.multiply(qE).multiply(qY);
    },
    /** rotação nos eixos do mundo, em graus: {x, y, z} (aplicadas em X, depois Y, depois Z, como o modo XYZ do Blender) */
    mundo(o) {
      const TH = THREE_(); if (!TH) return { x: 0, y: arred((+o.angulo || 0) / D), z: 0 };
      const e = new TH.Euler().setFromQuaternion(T.quat(o, TH), 'ZYX');
      return { x: arred(-e.x / D), y: arred(-e.y / D), z: arred(e.z / D) };
    },
    /** patch do objeto para ficar com a rotação {x, y, z} (graus, eixos do mundo): giro em Y + inclinação + giro lateral (rotX/rotZ zerados) */
    patchDoMundo(o, r) {
      const TH = THREE_(); if (!TH) return { angulo: (+r.y || 0) * D };
      const q = new TH.Quaternion().setFromEuler(new TH.Euler(-(+r.x || 0) * D, -(+r.y || 0) * D, (+r.z || 0) * D, 'ZYX'));
      const e = new TH.Euler().setFromQuaternion(q, 'YXZ');   /* q = Ry·Rx·Rz → giro em Y, inclinação, giro lateral */
      const patch = { angulo: -e.y, inclinacao367: arred(-e.x / D), rolagem368: arred(e.z / D) };
      if (Math.abs(patch.rolagem368) < 1e-3) patch.rolagem368 = 0;
      if (o.customMeshXform && (o.customMeshXform.rotX || o.customMeshXform.rotZ)) patch.customMeshXform = Object.assign({}, o.customMeshXform, { rotX: 0, rotZ: 0 });
      return patch;
    },
  };

  // ─────────────────────────── 3) caixa de clique e mira com a orientação ───────────────────────────
  function caixaNoReferencial(TH, nos, q) {
    const inv = new TH.Matrix4().makeRotationFromQuaternion(q.clone().invert()), mm = new TH.Matrix4(), box = new TH.Box3(), tmp = new TH.Box3(); let achou = false;
    nos.forEach((n) => n.traverse((m) => {
      if (!m.isMesh || !m.geometry || (m.userData && (m.userData.semPick || m.userData.hitbox || m.userData.fantasma365))) return;
      if (!m.geometry.boundingBox) m.geometry.computeBoundingBox(); const bb = m.geometry.boundingBox; if (!bb || bb.isEmpty()) return;
      m.updateMatrixWorld(true); tmp.copy(bb).applyMatrix4(mm.multiplyMatrices(inv, m.matrixWorld));
      if (achou) box.union(tmp); else { box.copy(tmp); achou = true; }
    }));
    if (!achou) return null;
    const c = box.getCenter(new TH.Vector3()).applyQuaternion(q), h = box.getSize(new TH.Vector3()).multiplyScalar(0.5);
    return { c, h };
  }
  function ajustarPicks(eng, obj, nos) {
    const TH = eng.THREE; if (!TH || !nos.length) return;
    const extra = T.temExtra(obj), telha = obj.tipo === 'telha' && !!+obj.angulo; if (!extra && !telha) return;
    const q = extra ? T.quat(obj, TH) : new TH.Quaternion().setFromAxisAngle(new TH.Vector3(0, 1, 0), -(+obj.angulo || 0));
    const cx = caixaNoReferencial(TH, nos, q); if (!cx) return;
    const picks = new Set(); nos.forEach((n) => n.traverse((m) => { const p = m.userData && m.userData.pick; if (p && p.ref === obj && p.obb) picks.add(p); }));
    (eng.pickables || []).forEach((p) => { if (p && p.ref === obj && p.obb && p.type === 'object') picks.add(p); });
    picks.forEach((p) => {
      p.obb.half = { x: cx.h.x, y: cx.h.y, z: cx.h.z }; p.obb.rotY = -(+obj.angulo || 0); p.obb.q368 = extra ? { x: q.x, y: q.y, z: q.z, w: q.w } : null;
      const c = { x: cx.c.x, y: cx.c.y, z: cx.c.z };
      if (p.center && p.center !== p.pos) Object.assign(p.center, c); if (p.pos) Object.assign(p.pos, c); else p.pos = c;
      p.radius = Math.max(+p.radius || 0, Math.hypot(cx.h.x, cx.h.y, cx.h.z));
    });
  }
  /* ponto/direção levados para o referencial da caixa (em torno do centro) */
  const paraCaixa = (q, c, o, d) => {
    const qi = { x: -q.x, y: -q.y, z: -q.z, w: q.w };
    const rot = (v) => {   /* v' = qi·v·qi⁻¹ */
      const ix = qi.w * v.x + qi.y * v.z - qi.z * v.y, iy = qi.w * v.y + qi.z * v.x - qi.x * v.z, iz = qi.w * v.z + qi.x * v.y - qi.y * v.x, iw = -qi.x * v.x - qi.y * v.y - qi.z * v.z;
      return { x: ix * qi.w + iw * -qi.x + iy * -qi.z - iz * -qi.y, y: iy * qi.w + iw * -qi.y + iz * -qi.x - ix * -qi.z, z: iz * qi.w + iw * -qi.z + ix * -qi.y - iy * -qi.x };
    };
    const ro = rot({ x: o.x - c.x, y: o.y - c.y, z: o.z - c.z });
    return { o: { x: c.x + ro.x, y: c.y + ro.y, z: c.z + ro.z }, d: d ? rot(d) : null };
  };
  T._paraCaixa = paraCaixa;

  function instalarMotor() {
    const E = window.Engine3D; if (!E || !E.prototype) return false; const P = E.prototype;
    if (P._t368) return true;
    if (!P._inc367) return false;   /* o giro de inclinação (rodada-367-1.js) precisa estar embrulhado antes: este roda depois dele */
    P._t368 = true;
    const ap0 = P._applyObjectExtraTransform;
    P._applyObjectExtraTransform = function (obj, baseY, childrenBefore) {
      const r = ap0.apply(this, arguments);
      try { if (obj && this._group && (T.temExtra(obj) || obj.tipo === 'telha')) ajustarPicks(this, obj, this._group.children.slice(childrenBefore)); } catch (e) { console.warn('[368 transformação] caixa de clique', e); }
      return r;
    };
    const rp0 = P._rayPickableT;
    P._rayPickableT = function (p, origin, dir) {
      const q = p && p.obb && p.obb.q368; if (!q || p.pickPorMalha) return rp0.apply(this, arguments);
      const c = p.pos, t = paraCaixa(q, c, origin, dir);
      if (!this._permitirDentro365 && this._dentroObb365(origin, c, p.obb)) return null;
      return this._rayBoxT(t.o, t.d, c, 0, p.obb.half);
    };
    const de0 = P._dentroObb365;
    P._dentroObb365 = function (o, center, obb) {
      const q = obb && obb.q368; if (!q || !center) return de0.apply(this, arguments);
      return de0.call(this, paraCaixa(q, center, o).o, center, { half: obb.half, rotY: 0 });
    };
    const cr0 = P._caixaReal;
    P._caixaReal = function (hit) {
      const ref = hit && hit.ref; if (!ref || hit.type !== 'object' || !T.temExtra(ref) || !this.THREE) return cr0.apply(this, arguments);
      const TH = this.THREE, xf = ref.customMeshXform || {};
      const chave = [ref.id, ref.x, ref.y, ref.angulo, ref.inclinacao367, ref.rolagem368, xf.rotX, xf.rotZ, ref.largura, ref.profundidade, ref.altura, ref.elevacao, ref.modelo].join('|');
      const C = this._caixaReal368 || (this._caixaReal368 = new Map()); if (C.has(chave)) return C.get(chave);
      const nos = new Set(); (this._pickMeshes || []).forEach((m) => { const pk = m.userData && m.userData.pick; if (pk && pk.ref === ref) nos.add(m); });
      const q = T.quat(ref, TH), cx = caixaNoReferencial(TH, [...nos].map((m) => ({ traverse: (f) => f(m) })), q);
      const out = cx ? { center: { x: cx.c.x, y: cx.c.y, z: cx.c.z }, half: { x: cx.h.x, y: cx.h.y, z: cx.h.z }, rotY: -(+ref.angulo || 0), q368: { x: q.x, y: q.y, z: q.z, w: q.w } } : null;
      if (C.size > 2000) C.clear(); C.set(chave, out); this._ultReal368 = out; return out;
    };
    const hp0 = P.hoverPick;
    P.hoverPick = function () { const h = hp0.apply(this, arguments); this._ultHover368 = h; return h; };
    const uh0 = P._updateHoverHighlight;
    P._updateHoverHighlight = function () {
      this._ultReal368 = null;
      const r = uh0.apply(this, arguments);
      try {
        const h = this._ultHover368, ref = h && h.ref; if (!ref || h.type !== 'object') return r;
        const q = (this._ultReal368 && this._ultReal368.q368) || (h.obb && h.obb.q368) || (T.temExtra(ref) && this._caixaReal368 ? (this._caixaReal(h) || {}).q368 : null);
        if (!q) return r;
        [this._hoverPick, this._hoverWall].forEach((m) => { if (m && m.visible) m.quaternion.set(q.x, q.y, q.z, q.w); });
      } catch (e) { /* ignora */ }
      return r;
    };
    const ss0 = P.setScene; if (typeof ss0 === 'function') P.setScene = function () { this._caixaReal368 = null; return ss0.apply(this, arguments); };
    return true;
  }

  // ─────────────────────────── 1) e 2) janela de propriedades aberta no Ver em 3D ───────────────────────────
  const visivel = (el) => !!(el && el.isConnected && el.getClientRects().length);   /* offsetParent é null em position:fixed */
  function painelAberto() {
    const V = window.View3D; if (!V || !V._engine || !visivel(V._container)) return null;
    const p = document.querySelector('.map2d-props-panel[data-panel-type="object"]'); if (!visivel(p)) return null;
    return p.dataset.entityId || null;
  }
  function vigiar() {
    try {
      const id = painelAberto();
      if (window.Assador && Assador.definirEditando) Assador.definirEditando(id ? [id] : []);
      const V = window.View3D, U = V && V._objTransformUI;
      if (id && U && U.id !== id && V._map) {
        const body = V._container && V._container.querySelector('#v3d-proppanel-transformacao-body');
        const sec = V._container && V._container.querySelector('#v3d-proppanel-transformacao');
        const obj = (V._map.objects || []).find((o) => String(o.id) === String(id));
        if (obj && visivel(body) && !(sec && sec.classList.contains('collapsed')) && !body.contains(document.activeElement)) V._renderTransformacaoObjetoSimples(obj);   /* a seção segue o objeto da janela aberta */
      }
    } catch (e) { /* ignora */ }
  }
  setInterval(vigiar, 250);

  window.Transformacao368 = T;
  if (!instalarMotor()) { const t = setInterval(() => { if (instalarMotor()) clearInterval(t); }, 300); setTimeout(() => clearInterval(t), 30000); }
})();
