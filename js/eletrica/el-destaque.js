/* =====================================================================================================================
 * [214ª] highlightCircuit — DESTACAR O CAMINHO DE UM CIRCUITO (prompt 13, fila do contexto: "highlightCircuit com BFS (destacar o
 * caminho do circuito)").
 *
 * Grafo do circuito (montado a partir do estado do simulador elétrico, Eletrica.estado):
 *   quadro ──► circuito (disjuntor) ──► dispositivos com circuitoId (interruptores, tomadas, aparelhos, lâmpadas sem interruptor)
 *                                         interruptor ──► lâmpadas que ele comanda (ligações)
 *                                         tomada ──► aparelhos ligados nela por cabo de força ('ac' do simulador de PC)
 * Uma BUSCA EM LARGURA (BFS) a partir do quadro dá a PROFUNDIDADE de cada nó e a aresta-pai; o destaque "acende" camada por camada
 * (0,35 s por nível), como a corrente chegando: 2D — traços neon pulsantes (pelas rotas físicas quando o circuito passa por eletrocalhas/
 * eletrodutos, senão em linha reta) e anéis nos dispositivos; 3D — linhas na altura dos dispositivos + brilho (emissive) nas malhas das
 * peças e nas rotas por onde o circuito passa. Clique de novo (ou Esc no painel) apaga.
 *
 * API: Eletrica.highlightCircuit(circuitoId, {mapa}) / Eletrica.highlightCircuit(null) · CircuitHighlighter.bfs(map, circuitoId) (testes).
 * UI: botão "🔦" em cada circuito do painel do quadro (el-ui.js).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const E = () => window.Eletrica;
  const NIVEL_S = 0.35, COR = '#39ff14', COR3 = 0x39ff14;

  const CircuitHighlighter = {
    ativo: null,   // { circuitoId, mapaId, t0, nos: Map(id → nível), arestas: [{de, para, nivel, pts}], rotas: Set }
    /** BFS do circuito. Devolve { nos: Map(id → nível), pai: Map(id → id), arestas: [{de, para, nivel}], rotas: Set(ids de rota) }. */
    bfs(map, circuitoId) {
      const El = E(); if (!El || !map) return null;
      let st = El.estado; if (!st || st.mapaId !== map.id) st = El.atualizar(map, { salvar: false, avisar: false });
      if (!st || !st.M) return null;
      const d = El.dados(map), c = (d.circuitos || []).find((x) => x.id === circuitoId); if (!c) return null;
      const M = st.M, adj = new Map(), liga = (a, b) => { if (!adj.has(a)) adj.set(a, []); adj.get(a).push(b); };
      const q = c.quadroId, cn = 'circ:' + c.id; liga(q, cn);
      const comInterruptor = new Set(M.ligacoes.map((l) => l.para));
      M.dispositivos.forEach((dv) => { if (dv.circuitoId === c.id && !(dv.classe === 'lampada' && comInterruptor.has(dv.id) && !dv.circuitoId)) liga(cn, dv.id); });
      M.ligacoes.forEach((l) => liga(l.de, l.para));
      /* tomada → aparelho pelo cabo de força do simulador de PC */
      const PC = window.PCSim; if (PC && PC.cabos) PC.cabos(map).forEach((k) => { if (k.tipo !== 'ac') return; const a = M.dispositivos.find((x) => x.id === k.a.obj), b = M.dispositivos.find((x) => x.id === k.b.obj); if (a && a.classe === 'tomada') liga(k.a.obj, k.b.obj); else if (b && b.classe === 'tomada') liga(k.b.obj, k.a.obj); else liga(k.a.obj, k.b.obj); });
      const nos = new Map([[q, 0]]), pai = new Map(), arestas = [], fila = [q];
      while (fila.length) {
        const u = fila.shift(), nu = nos.get(u);
        (adj.get(u) || []).forEach((v) => { if (nos.has(v)) return; nos.set(v, nu + 1); pai.set(v, u); arestas.push({ de: u, para: v, nivel: nu + 1 }); fila.push(v); });
      }
      const rotas = new Set(st.rotasDe && st.rotasDe[c.id] ? [...st.rotasDe[c.id]] : []);
      return { nos, pai, arestas, rotas, circuito: c, estado: st };
    },
    /** Liga (circuitoId) ou apaga (null) o destaque. Devolve o resultado da BFS. */
    highlightCircuit(circuitoId, opc) {
      opc = opc || {};
      const map = opc.mapa || (E() && E().mapaAtivo && E().mapaAtivo());
      this.limpar3D();
      if (!circuitoId || !map || (this.ativo && this.ativo.circuitoId === circuitoId && !opc.forcar)) { this.ativo = null; this._redesenhar(); return null; }
      const r = this.bfs(map, circuitoId); if (!r) { this.ativo = null; return null; }
      const objs = new Map((map.objects || []).map((o) => [o.id, o]));
      /* pontos de cada aresta: pela rota física (caminho do simulador) quando houver, senão reta entre os dois objetos */
      const st = r.estado, rotasPorId = new Map(((st.rede && st.rede.rotas) || []).map((x) => [x.id, x]));
      r.arestas.forEach((a) => {
        const A = objs.get(a.de) || (a.de.indexOf('circ:') === 0 ? objs.get(r.circuito.quadroId) : null), B = objs.get(a.para) || (a.para.indexOf('circ:') === 0 ? objs.get(r.circuito.quadroId) : null);
        if (!A || !B || A === B) { a.pts = null; return; }
        const cam = st.caminhos && st.caminhos[a.para];
        const pts = [[A.x, A.y]];
        if (cam && cam.rotas && cam.rotas.length && r.pai.get(r.pai.get(a.para)) === r.circuito.quadroId) cam.rotas.forEach((id) => { const ro = rotasPorId.get(id); if (ro && ro.pontos) ro.pontos.forEach((p) => pts.push([p[0], p[2] != null ? p[2] : p[1]])); });
        pts.push([B.x, B.y]); a.pts = pts; a.yA = this._y(A, map); a.yB = this._y(B, map);
      });
      this.ativo = Object.assign(r, { circuitoId, mapaId: map.id, t0: performance.now(), maxNivel: Math.max(0, ...[...r.nos.values()]) });
      this._redesenhar(); this._garantirLaco();
      if (window.Utils && Utils.toast) Utils.toast('🔦 Circuito "' + (r.circuito.nome || r.circuito.id) + '": ' + (r.nos.size - 2) + ' dispositivo(s) em ' + (this.ativo.maxNivel - 1) + ' nível(is) (BFS a partir do quadro).', { duration: 2600 });
      return r;
    },
    _y(o, map) { const H = (map && +map.alturaPiso) || 2.8; return (o.piso || 0) * H + (+o.elevacao || 0) + 0.1; },
    _redesenhar() { if (window.MapView) MapView._redrawDirty = true; },
    /** Fração acesa (0..1) da aresta de nível n no instante atual. */
    _acesa(n) { const t = (performance.now() - this.ativo.t0) / 1000; return Math.max(0, Math.min(1, (t - (n - 1) * NIVEL_S) / NIVEL_S)); },
    _garantirLaco() {
      if (this._raf) return; const passo = () => { this._raf = null; if (!this.ativo) return; this._redesenhar(); this._quadro3D(); this._raf = requestAnimationFrame(passo); };
      this._raf = requestAnimationFrame(passo);
    },
    /** 2D (chamado depois do desenho da elétrica). */
    desenhar2D(ctx, R) {
      const A = this.ativo, map = R && R.mapData; if (!A || !map || A.mapaId !== map.id) return;
      const W = (x, z) => R.worldToScreen(x, z), pulso = 0.55 + 0.45 * Math.sin(performance.now() / 180);
      ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      A.arestas.forEach((a) => {
        if (!a.pts) return; const f = this._acesa(a.nivel); if (f <= 0) return;
        const sp = a.pts.map((p) => W(p[0], p[1])); let tot = 0; for (let i = 1; i < sp.length; i++) tot += Math.hypot(sp[i].x - sp[i - 1].x, sp[i].y - sp[i - 1].y);
        let resto = tot * f; ctx.beginPath(); ctx.moveTo(sp[0].x, sp[0].y);
        for (let i = 1; i < sp.length && resto > 0; i++) { const L = Math.hypot(sp[i].x - sp[i - 1].x, sp[i].y - sp[i - 1].y), k = Math.min(1, resto / (L || 1)); ctx.lineTo(sp[i - 1].x + (sp[i].x - sp[i - 1].x) * k, sp[i - 1].y + (sp[i].y - sp[i - 1].y) * k); resto -= L; }
        ctx.strokeStyle = 'rgba(57,255,20,' + (0.25 * pulso).toFixed(3) + ')'; ctx.lineWidth = 9; ctx.stroke();
        ctx.strokeStyle = COR; ctx.lineWidth = 2.4; ctx.setLineDash([10, 6]); ctx.lineDashOffset = -performance.now() / 30; ctx.stroke(); ctx.setLineDash([]);
      });
      const objs = new Map((map.objects || []).map((o) => [o.id, o]));
      A.nos.forEach((n, id) => { const o = objs.get(id); if (!o) return; const f = this._acesa(Math.max(1, n)); if (f < 1 && n > 0) return; const p = W(o.x, o.y), r = 10 + 4 * pulso;
        ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.strokeStyle = COR; ctx.lineWidth = 2; ctx.stroke();
        ctx.font = '600 10px sans-serif'; ctx.fillStyle = COR; ctx.textAlign = 'left'; ctx.fillText(String(n), p.x + r + 2, p.y - r); });
      ctx.restore();
    },
    /** 3D: linhas por nível + brilho nas malhas das peças e rotas do circuito. */
    _quadro3D() {
      const A = this.ativo, V = window.View3D, eng = V && V._engine; if (!A || !eng || !eng.scene || !V._map || V._map.id !== A.mapaId) return;
      const T = eng.THREE;
      if (!this._g3 || this._g3.parent !== eng.scene) {
        this.limpar3D(); const g = this._g3 = new T.Group(); g.name = 'eletrica:destaque'; eng.scene.add(g); this._linhas = [];
        A.arestas.forEach((a) => { if (!a.pts) return; const n = a.pts.length, pts = a.pts.map((p, i) => new T.Vector3(p[0], a.yA + (a.yB - a.yA) * (i / Math.max(1, n - 1)) + (i > 0 && i < n - 1 ? 0.3 : 0), p[1]));
          const geo = new T.BufferGeometry().setFromPoints(pts), mat = new T.LineBasicMaterial({ color: COR3, transparent: true, opacity: 0.9, depthTest: false }), ln = new T.Line(geo, mat); ln.renderOrder = 998; ln.visible = false; ln.raycast = () => {}; g.add(ln); this._linhas.push({ ln, a }); });
        /* brilho nas malhas */
        this._brilho = []; const alvo = new Set([...A.nos.keys()].concat([...A.rotas]));
        (eng._group ? eng._group.children : []).forEach((no) => { let ref = null; no.traverse((x) => { if (!ref && x.userData && x.userData.pick && x.userData.pick.ref) ref = x.userData.pick.ref; }); if (!ref || !alvo.has(ref.id)) return;
          no.traverse((m) => { if (!m.isMesh || !m.material || Array.isArray(m.material) || !m.material.emissive) return; if (!m.userData._hlMat) { m.userData._hlMat = m.material; m.material = m.material.clone(); } this._brilho.push({ m, nivel: A.nos.get(ref.id) || 1 }); }); });
      }
      const pulso = 0.5 + 0.5 * Math.sin(performance.now() / 180);
      this._linhas.forEach(({ ln, a }) => { const f = this._acesa(a.nivel); ln.visible = f > 0; ln.material.opacity = 0.35 + 0.6 * pulso * f; });
      this._brilho.forEach(({ m, nivel }) => { const f = this._acesa(Math.max(1, nivel)); if (m.material && m.material.emissive) { m.material.emissive.setHex(COR3); m.material.emissiveIntensity = 0.25 + 0.5 * pulso * f; } });
    },
    limpar3D() {
      (this._brilho || []).forEach(({ m }) => { if (m.userData._hlMat) { try { m.material.dispose(); } catch (e) { /* ignora */ } m.material = m.userData._hlMat; delete m.userData._hlMat; } });
      this._brilho = [];
      if (this._g3) { if (this._g3.parent) this._g3.parent.remove(this._g3); this._g3.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); this._g3 = null; }
      this._linhas = [];
    },
  };
  window.CircuitHighlighter = CircuitHighlighter;

  function instalar() {
    const El = E(); if (!El || El._hlInstalado) return; El._hlInstalado = true;
    El.highlightCircuit = (id, opc) => CircuitHighlighter.highlightCircuit(id, opc);
    const UI = El.UI; if (UI && UI.desenhar2D) { const d0 = UI.desenhar2D.bind(UI); UI.desenhar2D = function (ctx, R, opts) { d0(ctx, R, opts); try { CircuitHighlighter.desenhar2D(ctx, R); } catch (e) { console.warn('[Elétrica] destaque 2D:', e); } }; }
    /* botão 🔦 em cada circuito do painel do quadro */
    if (UI && UI._html && !UI._hlHtml) {
      UI._hlHtml = true; const h0 = UI._html.bind(UI);
      UI._html = function () { const A = CircuitHighlighter.ativo; return h0().replace(/(<button type="button" class="btn [a-z]+ sm" data-acao="det" [^>]*data-c="([^"]+)"[^>]*>[^<]*<\/button>)/g, (m, b, cid) => '<button type="button" class="btn ' + (A && A.circuitoId === cid ? 'primary' : 'secondary') + ' sm" data-acao="hl" data-c="' + cid + '" title="Destacar o caminho deste circuito (BFS: quadro → disjuntor → dispositivos → lâmpadas/aparelhos), no 2D e no 3D. Clique de novo para apagar.">🔦</button>' + b); };
      const a0 = UI._acao.bind(UI); UI._acao = function (e) { const b = e.target.closest('[data-acao]'); if (b && b.dataset.acao === 'hl') { CircuitHighlighter.highlightCircuit(b.dataset.c); if (UI.atualizarPainel) UI.atualizarPainel(true); return; } return a0(e); };
    }
    /* Select(...).destacarCircuito() nos scripts de automação: destaca o 1º circuito do quadro selecionado */
    const A = window.Automation || window.AutomationScripts; void A;
  }
  instalar(); if (document.readyState !== 'complete') window.addEventListener('load', instalar);
})();
