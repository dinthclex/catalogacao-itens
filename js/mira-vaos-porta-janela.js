/* js/mira-vaos-porta-janela.js — [344ª rodada] MIRA (raycaster) em paredes com porta/janela: o vão não é parede, e a porta é testada pela
 * malha de verdade (window.MiraVaos344).
 *
 * Pedido (verbatim, 343ª): "No raycaster, em uma parede com porta/janela, a porta/janela deve ser acertada antes da parede. Com duplo clique
 * no objeto 'Porta', ele acerta a outra porta atrás (aba L, paredes de painel de fibra/naval). A parede só deve ser acertada quando mirar
 * na parte da parede."
 *
 * Causas achadas (medidas no recorte da aba L do mapa do usuário, 24 miras nas portas .032–.036 e nas janelas: 15 erradas antes; depois só 1, a que tem mesmo um armário na frente da porta):
 *   1. Paredes ASSADAS (js/assador.js — é o caso da aba L): a malha delas sai do desenho e a mira usa a caixa da parede INTEIRA
 *      (Engine3D._pickParedesAssadas), sem os vãos e com a espessura padrão. A caixa começa antes da folha da porta e do vidro da janela
 *      (que ficam no meio da espessura), então a parede sempre ganhava — toda janela da aba L respondia "Parede". A correção da 331ª
 *      (pickParedeDoRaio, Modo Edição) não valia para este caminho.
 *   2. Portas e janelas assadas eram testadas pela CAIXA do vão fechado (Engine3D._rayPickableT → obb). Com a folha aberta (90°), mirar na
 *      folha não acertava a caixa da própria porta, o raio seguia pelo vão e pegava a caixa da porta de trás — o "acerta a outra porta atrás".
 *
 * O que faz:
 *   • _pickParedesAssadas passa a usar a espessura, a base e a altura reais da parede e a ignorar a parede quando o ponto de entrada do raio
 *     cai dentro do vão de uma porta/janela presa a ela (ou de um vão de parede sobreposta, VaosSobrepostos341) — ali não há parede.
 *   • _rayPickableT, para 'porta' e 'janela', testa as malhas da própria peça (marco, folha onde ela estiver, vidro), mesmo quando a peça
 *     está assada e fora do desenho; só cai na caixa se a peça não tiver malha. A lista de malhas por peça fica em cache.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const ESP_PADRAO = 0.12;
  function aberturasDe(eng) {
    const md = eng.mapData, c = eng._mv344;
    const np = (md.portas || []).length, nj = (md.janelas || []).length, nw = (md.walls || []).length;
    if (c && c.md === md && c.np === np && c.nj === nj && c.nw === nw && performance.now() - c.t < 1500) return c.m;
    const m = new Map(), put = (id, el) => { let a = m.get(id); if (!a) m.set(id, (a = [])); a.push(el); };
    [md.portas || [], md.janelas || []].forEach((L) => L.forEach((el) => { if (el && el.parentWallId) put(el.parentWallId, el); }));
    if (window.VaosSobrepostos341) (md.walls || []).forEach((w) => { try { const ex = VaosSobrepostos341.extras(md, w); if (ex) ex.forEach((x) => put(w.id, x.el)); } catch (e) { /* ignora */ } });
    eng._mv344 = { md, np, nj, nw, t: performance.now(), m };
    return m;
  }
  /** o ponto (hx, hy, hz) em que o raio entra na caixa da parede cai no vão de uma porta/janela dela? */
  function noVao(eng, w, hx, hy, hz) {
    const md = eng.mapData, L = aberturasDe(eng).get(w.id); if (!L || !L.length || !window.Mapping) return false;
    const dx = w.x2 - w.x1, dz = w.y2 - w.y1, len = Math.hypot(dx, dz); if (len < 1e-4) return false;
    const aP = md.alturaPiso || 2.8, ux = dx / len, uz = dz / len, u = (hx - w.x1) * ux + (hz - w.y1) * uz;
    return L.some((el) => { const q = Mapping.resolveDoorWindowPos(md, el), uc = (q.x - w.x1) * ux + (q.y - w.y1) * uz, b0 = (w.piso || 0) * aP + (+el.elevacaoBase || 0) + (+el.alturaPeitoril || 0),
      alt = (+el.altura || 2.1) + (el.bandeira === true ? Math.max(0.15, +el.alturaBandeira || 0.4) : 0);
      return Math.abs(u - uc) <= (+el.largura || 0.8) / 2 && hy >= b0 - 0.01 && hy <= b0 + alt + 0.01; });
  }
  function pickParedesAssadas(ray, tMax) {
    if (!this._as || !this._as.celulas || !this._as.celulas.size || !this.mapData) return null;
    const md = this.mapData, aP = md.alturaPiso || 2.8, o = ray.origin, d = ray.dir; let best = null, bt = tMax;
    /* [378ª] antes da conta exata, descarta a parede cuja esfera o raio nem toca (dados de cada parede guardados por 1 s; antes: raiz, arco-tangente
       e caixa para as ~1.800 paredes a cada mira) */
    const W = md.walls || [], ag = performance.now(); let K = this._pw378; if (!K || K.W !== W || K.n !== W.length || ag - K.t > 1000) { const e = new Float32Array(W.length * 4); for (let i = 0; i < W.length; i++) { const w = W[i], h = +w.height || 2.6, L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1); e[i * 4] = (w.x1 + w.x2) / 2; e[i * 4 + 1] = (w.piso || 0) * aP + (+w.elevacaoBase || 0) + h / 2; e[i * 4 + 2] = (w.y1 + w.y2) / 2; e[i * 4 + 3] = Math.hypot(L, h) / 2 + (+w.espessura || 0.2) + 0.3; } K = this._pw378 = { W, n: W.length, t: ag, e }; }
    const E = K.e, dl = d.x * d.x + d.y * d.y + d.z * d.z || 1;
    W.forEach((w, iw) => {
      if (!w.assado || w.visibility === false) return;
      { const q = iw * 4, ax = E[q] - o.x, ay = E[q + 1] - o.y, az = E[q + 2] - o.z, r = E[q + 3], tm = (ax * d.x + ay * d.y + az * d.z) / dl; if (tm < -r || tm > bt + r) return; const qx = ax - d.x * tm, qy = ay - d.y * tm, qz = az - d.z * tm; if (qx * qx + qy * qy + qz * qz > r * r) return; }
      const dx = w.x2 - w.x1, dz = w.y2 - w.y1, len = Math.hypot(dx, dz); if (len < 1e-4) return;
      const h = +w.height || 2.6, y0 = (w.piso || 0) * aP + (+w.elevacaoBase || 0), esp = Math.max(0.005, +w.espessura || ESP_PADRAO);
      const center = { x: (w.x1 + w.x2) / 2, y: y0 + h / 2, z: (w.y1 + w.y2) / 2 }, rotY = Math.atan2(dx, dz), half = { x: esp / 2, y: h / 2, z: len / 2 };
      const t = this._rayBoxT(o, d, center, rotY, half); if (t === null || t >= bt) return;
      if (noVao(this, w, o.x + d.x * t, o.y + d.y * t, o.z + d.z * t)) return;   /* mirou no vão: ali não há parede */
      bt = t; best = { type: 'wall', ref: w, id: w.id, center, rotY, half, obb: { half, rotY }, t };
    });
    return best;
  }
  /* malhas de cada porta/janela (cache refeito quando a lista de malhas de clique muda) */
  function malhasDe(eng, p) {
    const PM = eng._pickMeshes || []; let c = eng._mvMalhas344;
    if (!c || c.pm !== PM || c.n !== PM.length) {
      c = eng._mvMalhas344 = { pm: PM, n: PM.length, m: new Map() };
      for (let i = 0; i < PM.length; i++) { const m = PM[i], pk = m.userData && m.userData.pick; if (!pk || (pk.type !== 'porta' && pk.type !== 'janela')) continue; if (m.userData.semPick) continue; let a = c.m.get(pk); if (!a) c.m.set(pk, (a = [])); a.push(m); }
    }
    return c.m.get(p) || null;
  }
  function rayMalhasT(eng, ms, origin, dir) {
    const T = eng.THREE, rc = eng._rcMv344 || (eng._rcMv344 = new T.Raycaster());
    rc.set(new T.Vector3(origin.x, origin.y, origin.z), new T.Vector3(dir.x, dir.y, dir.z).normalize()); rc.near = 0.05; rc.far = 1000;
    const vivos = ms.filter((m) => { if (!m.parent) return false; if (m.material && m.material.visible === false && !(m.material.userData && m.material.userData.asFantasma)) return false; return m.visible !== false || eng._foraDoDesenho(m); });
    const h = vivos.length ? rc.intersectObjects(vivos, false)[0] : null;
    return h ? h.distance : null;
  }
  function instalar() {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype._rayPickableT || !E.prototype._pickParedesAssadas) return false; if (E.prototype._mv344) return true; E.prototype._mv344 = true;
    E.prototype._pickParedesAssadas = pickParedesAssadas;
    const r0 = E.prototype._rayPickableT;
    E.prototype._rayPickableT = function (p, origin, dir) {
      if (p && (p.type === 'porta' || p.type === 'janela') && !p.pickPorMalha && this.THREE) { try { const ms = malhasDe(this, p); if (ms && ms.length) return rayMalhasT(this, ms, origin, dir); } catch (e) { /* cai na caixa */ } }
      return r0.apply(this, arguments);
    };
    return true;
  }
  window.MiraVaos344 = { noVao, instalar };
  if (!instalar()) { const iv = setInterval(() => { if (instalar()) clearInterval(iv); }, 300); setTimeout(() => clearInterval(iv), 60000); }
})();
