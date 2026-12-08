/* js/ghost-abertura-3d-359.js — [359ª, lote F] VER EM 3D › MODO EDIÇÃO: GHOST DA PORTA/JANELA DE VERDADE NA PAREDE APONTADA (window.GhostAbertura359).
 *
 * Pedido (verbatim): "No 'Modo Edição', ao apontar para uma parede com a ferramenta 'Porta' ou 'Janela' selecionada (nos botões de rodapé do
 * 'Ver em 3D'), deve aparecer o ghost da porta ou da janela na parede apontada, de acordo com a altura da parede. Deve aparecer com se a porta
 * ou janela já estivesse colocada na parede."
 *
 * Antes: o ghost era uma caixa do tamanho padrão (0,8 × 2,1 ou 1,2 × 1,2 m), sempre no chão do nível 0 + a base da parede.
 * Agora, mirando uma parede (até 6 m, como o clique): a peça que o clique vai inserir é criada num mapa de rascunho com os MESMOS dados do
 * clique (Mapping.addDoor/addWindow com a parede, a posição ao longo dela, o giro manual e a camada) e montada pelo MESMO construtor do motor
 * (Engine3D._buildDoorOrWindowMesh) num grupo à parte, translúcido e sem clique — então aparece o tipo escolhido, na espessura e na altura
 * da parede (andar, base da parede, peitoril), como se já estivesse colocada. Fora da parede, continua a caixa de sempre.
 * Leve: a peça só é montada de novo quando muda a parede, o tipo, o giro ou as medidas; andando ao longo da mesma parede, o grupo só é
 * deslocado. O que a montagem registra no motor (clique, animação, folhas) é desfeito na hora (o ghost não vira porta de verdade).
 * Mira na parede assada: ver paredeNaMira (o clique da Porta/Janela/Parede no Ver em 3D também passa a achar a parede assada).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const G = { grupo: null, chave: '', pos0: null, eng: null };
  function limparRegistros(E, id, pk, pm, raiz) {
    try { if (Array.isArray(E.pickables)) E.pickables.length = pk; if (Array.isArray(E._pickMeshes)) E._pickMeshes.length = pm; } catch (e) { /* ignora */ }
    Object.keys(E).forEach((k) => { const v = E[k];
      if (v instanceof Map) { if (v.has(id)) v.delete(id); }
      else if (v instanceof Set) { v.forEach((x) => { let p = x && x.isObject3D ? x : null; while (p) { if (p === raiz) { v.delete(x); break; } p = p.parent; } }); } });
  }
  function translucido(T, raiz) {
    raiz.traverse((o) => { o.raycast = () => {}; o.castShadow = false; o.receiveShadow = false; if (!o.material) return;
      const tr = (m) => { const c = m.clone(); c.transparent = true; c.opacity = Math.min(0.6, (m.opacity != null ? m.opacity : 1) * 0.6); c.depthWrite = false; c.depthTest = false;   /* a peça fica entre as faces da parede (sem o vão aberto): sem o teste de profundidade ela aparece por cima da parede, como ghost */ if (c.emissive) c.emissive = new T.Color(0x1e3a5f); return c; };
      o.material = Array.isArray(o.material) ? o.material.map(tr) : tr(o.material); o.renderOrder = 5; });
  }
  function esconder() { if (G.grupo) G.grupo.visible = false; }
  function descartar() { if (!G.grupo) return; try { G.grupo.parent && G.grupo.parent.remove(G.grupo); G.grupo.traverse((o) => { if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => m.dispose && m.dispose()); }); } catch (e) { /* ignora */ } G.grupo = null; G.chave = ''; }
  /** dados do clique (os mesmos de View3D._placeWithBuildTool, ramo parede) */
  function extraDoClique(V, w, ponto) {
    const dx = w.x2 - w.x1, dy = w.y2 - w.y1, len2 = (dx * dx + dy * dy) || 1, t = Math.max(0, Math.min(1, ((ponto.x - w.x1) * dx + (ponto.z - w.y1) * dy) / len2));
    const ex = { parentWallId: w.id, posAoLongoDaParede: t * Math.sqrt(len2), anguloExtra: V._buildManualRot || 0, layerId: V._layerIdParaNovosItens ? V._layerIdParaNovosItens() : undefined };
    if (+w.elevacaoBase) ex.elevacaoBase = +w.elevacaoBase; return ex;
  }
  function atualizar(V) {
    const E = V._engine, tool = V._buildTool; if (!E || !E._ready || (tool !== 'porta' && tool !== 'janela') || V._buildFreeRotate || !E._buildDoorOrWindowMesh || !window.Mapping) { esconder(); return; }
    if (G.eng && G.eng !== E) descartar(); G.eng = E;
    const ray = E.centerRay(V._camera), mira = V._miraConstrucao ? V._miraConstrucao(ray) : null;
    if (!mira || !mira.wall || !(mira.t < 6)) { esconder(); return; }
    const w = mira.wall, isDoor = tool === 'porta', md = E.mapData || V._map; if (!md) { esconder(); return; }
    const tmp = { id: md.id, walls: md.walls || [], portas: [], janelas: [], layers: md.layers || [], alturaPiso: md.alturaPiso, objects: [] };
    const ex = extraDoClique(V, w, mira.wallPoint);
    let el; try { el = isDoor ? Mapping.addDoor(tmp, mira.wallPoint.x, mira.wallPoint.z, ex) : Mapping.addWindow(tmp, mira.wallPoint.x, mira.wallPoint.z, ex); } catch (e) { esconder(); return; }
    if (!el) { esconder(); return; }
    const pos = Mapping.resolveDoorWindowPos(tmp, el); if (!pos) { esconder(); return; }
    const sem = Object.assign({}, el); delete sem.id; delete sem.posAoLongoDaParede; delete sem.x; delete sem.y; delete sem.criadoEm; delete sem.nome;
    const chave = JSON.stringify([isDoor, w.id, w.x1, w.y1, w.x2, w.y2, w.height, w.espessura, w.piso, w.elevacaoBase, sem, E.mode]);
    if (chave !== G.chave || !G.grupo) {
      descartar(); const T = E.THREE, raiz = new T.Group(), g0 = E._group, pk = (E.pickables || []).length, pm = (E._pickMeshes || []).length;
      E._group = raiz;
      try { E._buildDoorOrWindowMesh(el, isDoor ? 'porta' : 'janela', tmp); } catch (e) { console.warn('[Ghost 359]', e); }
      finally { E._group = g0; limparRegistros(E, el.id, pk, pm, raiz); }
      translucido(T, raiz); raiz.userData.ghost359 = true; raiz.name = 'ghostAbertura359';
      E.scene.add(raiz); G.grupo = raiz; G.chave = chave; G.pos0 = { x: pos.x, y: pos.y };
    }
    G.grupo.position.set(pos.x - G.pos0.x, 0, pos.y - G.pos0.y); G.grupo.visible = true;
    if (E._ghostDoorWindow) E._ghostDoorWindow.visible = false;   /* a caixa genérica sai: a peça de verdade está no lugar */
  }
  /* Parede pela CONTA (sem malha): com as paredes assadas (Assador), a malha de clique delas fica invisível e o raio da mira passava direto —
     o Porta/Janela no Ver em 3D não achava a parede (a peça nascia solta, no chão de trás). A mira passa a considerar também as paredes do
     mapa pela geometria (faces de cada lado, da base ao topo), a mais perto que o que o raio já achou. */
  function paredeNaMira(E, md, o, d, tMax) {
    const hp = +md.alturaPiso || 2.8; let best = null;
    const dh = Math.hypot(d.x, d.z); if (dh < 1e-6) return null;
    (md.walls || []).forEach((w) => {
      if (!w || w.visibility === false) return; const ax = +w.x1, az = +w.y1, bx = +w.x2, bz = +w.y2, L = Math.hypot(bx - ax, bz - az); if (!(L > 1e-4)) return;
      const ux = (bx - ax) / L, uz = (bz - az) / L, nx = -uz, nz = ux, e = Math.max(0.01, +w.espessura || 0.15) / 2;
      const base = (+w.piso || 0) * hp + (+w.elevacaoBase || 0), topo = base + Math.max(+w.height || 0, +w.altura || 0, w.alturaFim359 != null ? +w.alturaFim359 : 0, 0.1);
      const dn = d.x * nx + d.z * nz; if (Math.abs(dn) < 1e-6) return;
      [-1, 1].forEach((sg) => {
        const t = ((ax + sg * e * nx - o.x) * nx + (az + sg * e * nz - o.z) * nz) / dn; if (!(t > 0.05) || t >= (best ? best.t : tMax)) return;
        const px = o.x + d.x * t, py = o.y + d.y * t, pz = o.z + d.z * t, s = (px - ax) * ux + (pz - az) * uz; if (s < 0 || s > L || py < base || py > topo) return;
        best = { t, x: px, y: py, z: pz, w, n: { x: nx * sg, y: 0, z: nz * sg } };
      });
    });
    return best;
  }
  function instalarMira() {
    const V = window.View3D; if (!V || typeof V._miraConstrucao !== 'function') return false; if (V._mira359) return true; V._mira359 = true;
    const m0 = V._miraConstrucao;
    V._miraConstrucao = function (ray) {
      const r = m0.apply(this, arguments); if (r && r.wall) return r;
      const E = this._engine, md = E && (E.mapData || this._map); if (!md || !ray) return r;
      const tMax = r && r.t != null ? r.t : 30, h = paredeNaMira(E, md, ray.origin, ray.dir, tMax); if (!h) return r;
      return { x: h.x, z: h.z, baseY: +h.w.elevacaoBase || 0, wall: h.w, wallPoint: { x: h.x, z: h.z }, t: h.t, hit: { x: h.x, y: h.y, z: h.z, t: h.t, normal: h.n, type: 'wall', ref: h.w, wall: h.w }, conta359: true };
    };
    return true;
  }
  function instalar() {
    instalarMira();
    const V = window.View3D; if (!V || typeof V._updateBuildGhost !== 'function') return false; if (V._ghA359) return true; V._ghA359 = true;
    const u0 = V._updateBuildGhost;
    V._updateBuildGhost = function () { const r = u0.apply(this, arguments); try { atualizar(this); } catch (e) { esconder(); } return r; };
    return true;
  }
  (function tentar(n) { if (!(instalar() && instalarMira()) && n < 160) setTimeout(() => tentar(n + 1), 250); })(0);
  window.GhostAbertura359 = { estado: G, atualizar, descartar, paredeNaMira };
})();
