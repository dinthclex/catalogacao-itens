/* =====================================================================================================================
 * js/objecttypes/porta-opcionais.js — [223ª] POSTIGO E BANDEIRA OPCIONAIS NAS PORTAS COMUNS (window.PortaOpcionais).
 *
 * Pedido: "A postigo (partes de vidro que está embutida dentro da folha da porta) deve ser opcional, por padrão habilitado. A bandeira deve
 * ser opcional, por padrão habilitada. As demais portas devem ter esta opção e vir com bandeira e postigo desabilitadas. O aspecto visual
 * das portas atuais deve ser mantido, apenas ganham novas opções."
 *   • Porta de metal amarela: js/objecttypes/porta-metal.js (el.postigo / el.bandeira, padrão LIGADOS).
 *   • Demais portas (padrão, madeira, vidro, portas reais…): el.postigo === true / el.bandeira === true (padrão DESLIGADOS — nada muda no
 *     visual de quem não marcar).
 *       – Postigo: visor de vidro na folha (moldura metálica + vidro escuro nas DUAS faces, levemente salientes — nunca coplanares com a
 *         folha, sem z-fighting), preso à folha (abre junto). Tamanho: 22 % da largura (mín. 16 cm) × 38 % da altura, centro a 1,45 m.
 *       – Bandeira: caixilho fixo com vidro em cima do vão (el.alturaBandeira, padrão 40 cm); a parede ganha o vão dela (engine3d.js
 *         construirParede soma a altura da bandeira ao vão da porta).
 * ===================================================================================================================== */
(function () {
  'use strict';
  const ehMetal = (el) => !!(window.MetalDoors && MetalDoors.ehMetal && MetalDoors.ehMetal(el));

  /** Caixa local (no espaço do próprio nó) de uma folha qualquer (Mesh ou Group). */
  function caixaLocal(T, no) {
    no.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(no.matrixWorld).invert(), box = new T.Box3(), tmp = new T.Box3(), m = new T.Matrix4();
    let achou = false;
    no.traverse((n) => {
      if (!n.isMesh || !n.geometry) return;
      if (!n.geometry.boundingBox) n.geometry.computeBoundingBox();
      tmp.copy(n.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(inv, n.matrixWorld));
      if (achou) box.union(tmp); else { box.copy(tmp); achou = true; }
    });
    return achou ? box : null;
  }

  function matVidro(T) { return new T.MeshStandardMaterial({ color: 0x23323c, roughness: 0.08, metalness: 0.35, transparent: true, opacity: 0.88 }); }

  function postigo(engine, el, rt) {
    const T = engine.THREE, folha = rt && rt.leafMesh; if (!folha) return;
    const box = caixaLocal(T, folha); if (!box) return;
    const W = box.max.x - box.min.x, H = box.max.y - box.min.y, E = box.max.z - box.min.z, cx = (box.max.x + box.min.x) / 2, cz = (box.max.z + box.min.z) / 2;
    if (W < 0.25 || H < 0.8) return;
    const sxFolha = folha.scale ? Math.abs(folha.scale.x) || 1 : 1, syFolha = folha.scale ? Math.abs(folha.scale.y) || 1 : 1;
    const vw = Math.max(0.16 / sxFolha, W * 0.22), vh = H * 0.38;
    const yBase = box.min.y, yc = Math.min(box.max.y - vh / 2 - 0.12 / syFolha, yBase + 1.45 / syFolha);
    const g = new T.Group(); g.userData.postigoPorta = true;
    const metal = new T.MeshStandardMaterial({ color: 0x9aa1aa, roughness: 0.35, metalness: 0.7 }), vidro = matVidro(T);
    const aro = 0.02 / sxFolha, saliencia = 0.004;
    [-1, 1].forEach((s) => {
      const z = cz + s * (E / 2 + saliencia);
      const pv = new T.Mesh(new T.PlaneGeometry(vw, vh), vidro); pv.position.set(cx, yc, z); if (s < 0) pv.rotation.y = Math.PI; g.add(pv);
      const zA = cz + s * (E / 2 + saliencia * 2.5);
      [[vw + 2 * aro, aro, cx, yc + vh / 2 + aro / 2], [vw + 2 * aro, aro, cx, yc - vh / 2 - aro / 2], [aro, vh, cx - vw / 2 - aro / 2, yc], [aro, vh, cx + vw / 2 + aro / 2, yc]].forEach(([w, h, x, y]) => {
        const b = new T.Mesh(new T.BoxGeometry(w, h, saliencia * 3), metal); b.position.set(x, y, zA); g.add(b);
      });
    });
    g.traverse((o) => { if (o.isMesh && folha.userData && folha.userData.pick) o.userData.pick = folha.userData.pick; });
    folha.add(g);
  }

  function bandeira(engine, el, mapData) {
    const T = engine.THREE;
    const pos = window.Mapping ? Mapping.resolveDoorWindowPos(mapData, el) : { x: el.x, y: el.y, angulo: el.angulo || 0 };
    const parede = el.parentWallId ? (mapData.walls || []).find((w) => w.id === el.parentWallId) : null;
    const pisoY = ((parede ? parede.piso : el.piso) || 0) * (mapData.alturaPiso || 2.8), baseY = pisoY + (el.elevacaoBase || 0) + (el.alturaPeitoril || 0);
    const W = el.largura || 0.8, Hb = +el.alturaBandeira || 0.4, y0 = baseY + (el.altura || 2.1), prof = Math.max(0.06, Math.min(0.25, (parede && parede.espessura) || 0.12));
    const ang = pos.angulo || 0, rotY = window.objAnguloToRotY ? objAnguloToRotY(ang) : -ang;
    const g = new T.Group(); g.userData.bandeiraPorta = true;
    const cor = el.colorRGB ? (el.colorRGB[0] << 16) | (el.colorRGB[1] << 8) | el.colorRGB[2] : 0x8a5a34;
    const madeira = new T.MeshLambertMaterial({ color: cor }), vidro = matVidro(T), a = 0.045, d = prof * 0.6;
    [[W, a, 0, Hb - a / 2], [W, a, 0, a / 2], [a, Hb, -W / 2 + a / 2, Hb / 2], [a, Hb, W / 2 - a / 2, Hb / 2]].forEach(([w, h, x, y]) => {
      const b = new T.Mesh(new T.BoxGeometry(w, h, d), madeira); b.position.set(x, y, 0); g.add(b);
    });
    const vg = engine._buildGlassPane ? engine._buildGlassPane(W - 2 * a, Hb - 2 * a) : new T.Mesh(new T.PlaneGeometry(W - 2 * a, Hb - 2 * a), vidro);
    vg.position.set(0, Hb / 2, 0); g.add(vg);
    g.position.set(pos.x, y0, pos.y); g.rotation.y = rotY;
    const pPos = { x: pos.x, y: y0 + Hb / 2, z: pos.y }, pick = { id: el.id, type: 'porta', ref: el, pos: pPos, center: pPos, radius: Math.max(W, Hb) / 2, obb: { half: { x: W / 2, y: Hb / 2, z: d / 2 }, rotY } };
    g.traverse((o) => { if (o.isMesh) { o.userData.pick = pick; engine._pickMeshes && engine._pickMeshes.push(o); } });
    engine.pickables && engine.pickables.push(pick);
    engine._group.add(g);
  }

  const E = window.Engine3D;
  if (E && E.prototype && !E.prototype._portaOpcionais) {
    E.prototype._portaOpcionais = true;
    const b0 = E.prototype._buildDoorOrWindowMesh;
    E.prototype._buildDoorOrWindowMesh = function (el, kind, mapData) {
      const r = b0.apply(this, arguments);
      if (kind === 'porta' && el && mapData && !ehMetal(el) && (el.postigo === true || el.bandeira === true) && this.mode !== 'wireframe') {
        /* [325ª] "Ao habilitar o 'Postigo (vidro na folha)', o vidro não está cruzando o metal da porta." — na Porta 5 (metal amarela X) o postigo é montado DENTRO da folha (od-esquadrias-aluminio.js); aqui fica só para as demais */
        try { if (el.postigo === true && el.tipo !== 'metal_amarela_x') postigo(this, el, this._doorRuntime && this._doorRuntime.get(el.id)); } catch (e) { console.warn('[Porta] postigo', e); }
        const portaReal = !!(window.PortasReais && PortasReais.eh(el) && !PortasReais.MODELOS[el.tipo].divisoria);   /* [229ª] porta real: bandeira integrada (portas-reais.js) */
        try { if (el.bandeira === true && !portaReal) bandeira(this, el, mapData); } catch (e) { console.warn('[Porta] bandeira', e); }
      }
      return r;
    };
  }
  window.PortaOpcionais = { ehMetal, caixaLocal };
})();
