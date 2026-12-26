/* =====================================================================================================================
 * js/cotas-3d-369.js — [369ª rodada, lote 7] LARGURA E PROFUNDIDADE TAMBÉM NO 3D (window.Cotas3D369)
 *
 * Pedido (verbatim): "Assim como tem o desenho de destaque no mapa 2D, quando se habilita 'Mostrar largura e profundidade na grade' (na
 * janela Propriedades) deve ter um desenho 3D equivalente de destaque para isso."
 *
 * Com a mesma caixa ligada (⚙️ cotasLP2D, js/cotas-2d.js), o Ver em 3D desenha sobre o objeto selecionado (o da janela de Propriedades):
 * o contorno da base (pegada largura × profundidade, girada com o objeto), a cota da LARGURA (azul, eixo x do objeto) e a da PROFUNDIDADE
 * (laranja, eixo z) com setas nas pontas e os textos "largura 1,20 m" / "profundidade 0,60 m" — sempre por cima (sem teste de
 * profundidade), na altura da base do objeto. Só é refeito quando o objeto, as medidas ou o giro mudam (custo zero nos outros quadros).
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.Cotas3D369) return;
  const COR_L = 0x38bdf8, COR_P = 0xfb923c;
  const fmt = (v) => (Math.round(v * 100) / 100).toString().replace('.', ',');
  const ligado = () => { try { return !!(window.Cotas2D && Cotas2D.ligado && Cotas2D.ligado()); } catch (e) { return false; } };
  const ST = { grupo: null, chave: '' };

  function rotulo(T, txt, cor) {
    const cv = document.createElement('canvas'), g = cv.getContext('2d'), f = 44; g.font = 'bold ' + f + 'px system-ui,sans-serif'; const w = Math.ceil(g.measureText(txt).width) + 24;
    cv.width = w; cv.height = f + 20; g.font = 'bold ' + f + 'px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(10,13,17,.78)'; g.beginPath(); if (g.roundRect) g.roundRect(0, 0, w, cv.height, 12); else g.rect(0, 0, w, cv.height); g.fill();
    g.fillStyle = '#' + cor.toString(16).padStart(6, '0'); g.fillText(txt, w / 2, cv.height / 2 + 2);
    const tx = new T.CanvasTexture(cv); const sp = new T.Sprite(new T.SpriteMaterial({ map: tx, depthTest: false, depthWrite: false, transparent: true }));
    const h = 0.11; sp.scale.set(h * w / cv.height, h, 1); sp.renderOrder = 10001; return sp;
  }
  function seta(T, grupo, a, b, cor) {
    const mL = new T.LineBasicMaterial({ color: cor, depthTest: false, transparent: true }); const ln = new T.Line(new T.BufferGeometry().setFromPoints([a, b]), mL); ln.renderOrder = 10000; grupo.add(ln);
    const dir = b.clone().sub(a), L = dir.length(); if (L < 1e-4) return; dir.normalize(); const cab = Math.min(0.08, L * 0.25);
    [[b, dir], [a, dir.clone().negate()]].forEach(([p, d]) => { const c = new T.Mesh(new T.ConeGeometry(cab * 0.35, cab, 10), new T.MeshBasicMaterial({ color: cor, depthTest: false, transparent: true })); c.position.copy(p).addScaledVector(d, -cab / 2); c.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d); c.renderOrder = 10000; grupo.add(c); });
  }
  function limpar(eng) { if (!ST.grupo) return; try { ST.grupo.parent && ST.grupo.parent.remove(ST.grupo); ST.grupo.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) { if (x.material.map) x.material.map.dispose(); x.material.dispose(); } }); } catch (e) { /* ignora */ } ST.grupo = null; ST.chave = ''; void eng; }
  function baseY(eng, o) {
    let y = null; try { const T = eng.THREE || window.THREE; eng._group.children.forEach((g) => { if (y == null && g.userData && g.userData.odObjId === o.id) { const b = new T.Box3().setFromObject(g); if (Number.isFinite(b.min.y)) y = b.min.y; } }); } catch (e) { /* ignora */ }
    if (y == null) y = (+o.elevacao || 0); return y;
  }
  function quadro(eng) {
    if (!eng || !eng.scene) return;
    const MV = window.MapView, V = window.View3D, id = (V && V._selectedObjectId) || (MV && MV._selectedObjectId), map = eng.mapData || (window.View3D && View3D._map);
    const o = ligado() && id && map && (map.objects || []).find((q) => q.id === id);
    if (!o || o.largura == null || (window.Guias375 && Guias375.mostrando(o.id))) {   /* [375ª] as linhas guia da peça já mostram largura e profundidade: não repetir */ if (ST.grupo) limpar(eng); return; }
    const W = +o.largura || 0.5, D = +(o.profundidade ?? o.largura) || 0.5, chave = [o.id, o.x, o.y, o.angulo, W, D, o.elevacao, o.piso].join('|');
    if (chave === ST.chave && ST.grupo && ST.grupo.parent === eng.scene) return;
    limpar(eng);
    const T = eng.THREE || window.THREE, gr = new T.Group(); gr.name = 'cotas3d369';
    const y = baseY(eng, o) + 0.012, off = Math.max(0.08, Math.min(0.3, Math.max(W, D) * 0.12));
    gr.position.set(o.x, y, o.y); gr.rotation.y = window.objAnguloToRotY ? objAnguloToRotY(o.angulo) : -(o.angulo || 0);
    /* pegada (contorno da base) */
    const v = (x, z) => new T.Vector3(x, 0, z), cont = new T.LineLoop(new T.BufferGeometry().setFromPoints([v(-W / 2, -D / 2), v(W / 2, -D / 2), v(W / 2, D / 2), v(-W / 2, D / 2)]), new T.LineDashedMaterial({ color: 0x94a3b8, dashSize: 0.05, gapSize: 0.035, depthTest: false, transparent: true }));
    cont.computeLineDistances(); cont.renderOrder = 9999; gr.add(cont);
    /* linhas de chamada + cotas (largura atrás: −z, como no 2D; profundidade à direita: +x) */
    const ch = new T.LineBasicMaterial({ color: 0x94a3b8, depthTest: false, transparent: true, opacity: 0.8 });
    [[v(-W / 2, -D / 2), v(-W / 2, -D / 2 - off)], [v(W / 2, -D / 2), v(W / 2, -D / 2 - off)], [v(W / 2, -D / 2), v(W / 2 + off, -D / 2)], [v(W / 2, D / 2), v(W / 2 + off, D / 2)]].forEach((p) => { const l = new T.Line(new T.BufferGeometry().setFromPoints(p), ch); l.renderOrder = 9999; gr.add(l); });
    seta(T, gr, v(-W / 2, -D / 2 - off * 0.75), v(W / 2, -D / 2 - off * 0.75), COR_L);
    seta(T, gr, v(W / 2 + off * 0.75, -D / 2), v(W / 2 + off * 0.75, D / 2), COR_P);
    const rl = rotulo(T, 'largura ' + fmt(W) + ' m', COR_L); rl.position.set(0, 0.07, -D / 2 - off * 0.75 - 0.06); gr.add(rl);
    const rp = rotulo(T, 'profundidade ' + fmt(D) + ' m', COR_P); rp.position.set(W / 2 + off * 0.75 + 0.06, 0.07, 0); gr.add(rp);
    eng.scene.add(gr); ST.grupo = gr; ST.chave = chave;
  }
  function instalar() {
    const E = window.Engine3D; if (!E || !E.prototype || typeof E.prototype.render !== 'function') return false; if (E.prototype._cotas369) return true; E.prototype._cotas369 = true;
    const r0 = E.prototype.render;
    E.prototype.render = function () { try { quadro(this); } catch (e) { if (!instalar._err) { instalar._err = true; console.warn('[369] cotas 3D', e); } } return r0.apply(this, arguments); };
    return true;
  }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 500); setTimeout(() => clearInterval(t), 30000); }
  window.Cotas3D369 = { quadro, limpar, ST };
})();
