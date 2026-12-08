/* js/railing-postes.js — postes do Corrimão / Guarda-corpo um a um (window.RailingPostes).
 *
 * [306ª] NOVO — pedidos verbatim:
 *  - "Sobre o objeto 'Corrimão', deve ser possível definir a altura em relação ao chão de cada um dos postes na lista de postes do objeto
 *    ('manual'). Poder definir se é 'automático' ou 'manual'."
 *  - "Ao clicar encima dos postes, no mapa 2D, deve ser possível excluí-los. Também adicionar novos postes no corrimão no modo de desenho livre."
 *  - "Algum jeito deve ser implementado para não ocasionar o problema de, ao mover um poste do corrimão e ter vários pisos, apenas um dos poste
 *    acabar ficando num piso mais elevado, enquanto os outros estão nos degraus de uma escada" (continuidade: js/objecttypes/railing-models.js
 *    resolverContinuidade + Mapping.alturasDoPiso; aqui a lista mostra a superfície escolhida de cada poste).
 *  - "No 'Ver em 3D', o objeto corrimão deve ter os destaques como o objeto Pilar/Viga. Deve ser possível controlar a altura em relação ao chão de
 *    cada poste do corrimão e algum botão para ir dando snap em superfícies (uma a uma até o chão, ou além dele caso foi cavado) na linha vertical
 *    perpendicular ao chão de cada poste específico."
 *
 * MODELO: guardaCorpo.postesModo = 'auto' (padrão de sempre: cada poste assenta na superfície sob ele) | 'manual' (cada poste na altura gravada
 * em pontos[i][2], relativa à base do objeto — a "altura em relação ao chão" mostrada = elevação do objeto + pontos[i][2]). Passar para manual,
 * excluir ou adicionar um poste transforma o trajeto em "livre" com TODOS os postes como vértices (postesAuto = false) — assim a lista é exatamente
 * a dos postes e nenhum poste muda de lugar. Excluir: poste intermediário (num trecho reto) sai do trajeto; ponta ou canto fica sem poste
 * (semPostes), mantendo o trajeto.
 * SNAP (⤓): desce o poste para a próxima superfície abaixo dele na vertical (no 3D, por raio — inclusive terreno escavado abaixo do chão; no 2D,
 * pelos topos dos objetos do mapa e o chão); depois da mais baixa, volta para a mais alta.
 * DESTAQUES 3D (com a janela do objeto aberta e o Ver em 3D aberto): cada poste com a sua linha vertical, base e rótulo; o poste em edição em
 * laranja, com as superfícies do snap marcadas na vertical dele.
 * Módulo: motor (vai com o Mapa/3D). Funciona em file:/// (só <script> comum).
 */
(function () {
  'use strict';
  const r4 = (v) => Math.round(v * 10000) / 10000;
  const CR = () => window.CustomRailing;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'ok' }); } catch (e) { /* ignora */ } };
  const clone = (o) => JSON.parse(JSON.stringify(o || {}));

  const RP = {
    modo2D: null,   // { tipo: 'excluir' | 'adicionar', id }
    foco: null,     // { id, k } poste em destaque (campo focado na lista)

    manual(obj) { return !!(obj && obj.guardaCorpo && obj.guardaCorpo.postesModo === 'manual'); },
    /** os postes recebem a altura da superfície sob eles? (mesma regra do 3D: tubular só no traçado livre; os outros tipos sempre) */
    _ajusta(obj) { const c = CR().cfgDe(obj); return c.modelo !== 'tubular' || c.formato === 'livre'; },

    /** trajeto pronto (reto/L/U/perímetro) → livre, com os mesmos pontos (alturas incluídas) */
    paraLivre(obj) {
      const g = obj.guardaCorpo = obj.guardaCorpo || {}, c = CR().cfgDe(obj); if (c.formato === 'livre' && Array.isArray(g.pontos) && g.pontos.length >= 2) return;
      const eraFechado = c.formato === 'perimetro';   /* [307ª] o perímetro continua fechado no desenho livre */
      g.pontos = CR().caminho(obj).map((p) => [r4(p[0]), r4(p[1]), r4(p[2] || 0)]); g.ref = { l: obj.largura || 1, d: obj.profundidade || 1 };
      g.formato = 'livre'; g.desnivel = 0; g.semPostes = []; if (eraFechado) g.fechado = true;
    },
    /** todos os postes viram vértices do trajeto (postesAuto = false): o índice de cada poste na lista vira o índice do vértice */
    paraExplicito(obj) {
      this.paraLivre(obj);
      const g = obj.guardaCorpo, c = CR().cfgDe(obj); if (g.postesAuto === false) return;
      const pts = CR().caminho(obj), ref = g.ref || {}, sx = (obj.largura || 1) / Math.max(0.01, +ref.l || obj.largura || 1), sz = (obj.profundidade || 1) / Math.max(0.01, +ref.d || obj.profundidade || 1);
      const P = CR().postes(pts, CR().espEf(c)), omit = new Set(g.semPostes || []), novosSem = [];
      g.pontos = P.map((q, i) => { const v = pts.findIndex((p) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6); if (v >= 0 && omit.has(v)) novosSem.push(i); return [r4(q[0] / sx), r4(q[1] / sz), r4(q[2] || 0)]; });
      if (CR().fechadoDe(c) && g.pontos.length) g.pontos.push(g.pontos[0].slice());   /* [307ª] fechado: o ponto de volta (mesmo lugar do 1º, sem poste próprio) */
      g.semPostes = novosSem; g.postesAuto = false;
    },
    /** [307ª] nº de postes distintos do trajeto livre (fechado: sem o ponto de volta) */
    _nUnicos(obj) { const g = obj.guardaCorpo || {}, P = g.pontos || []; return CR().fechadoDe(CR().cfgDe(obj)) && P.length > 1 ? P.length - 1 : P.length; },

    /** alturas (relativas à base do objeto) que o modo automático daria a cada poste da lista — mesma conta do 3D (continuidade incluída) */
    alturasAuto(obj, map) {
      const pts = CR().caminho(obj), c = CR().cfgDe(obj), P = CR().postes(pts, CR().espEf(c)).map((q) => ({ pos: { x: q[0], y: q[2] || 0, z: q[1] }, vert: -1 }));
      if (!this._ajusta(obj) || !window.RailingModels || !RailingModels.ajustarAlturas || !map) return P.map((p) => p.pos.y);
      const o2 = Object.assign({}, obj, { guardaCorpo: Object.assign({}, obj.guardaCorpo || {}, { postesModo: 'auto' }) });
      try { RailingModels.ajustarAlturas(null, P, { mapData: map }, o2, CR().fechadoDe(c), c.modelo !== 'tubular'); } catch (e) { /* sem mapa */ }
      return P.map((p) => p.pos.y);
    },

    /** lista dos postes: [{ k, vert (índice do vértice ou −1), lx, lz, wx, wz, h (rel. à base), semPoste }] */
    lista(obj, map) {
      const pts = CR().caminho(obj), c = CR().cfgDe(obj), a = obj.angulo || 0, co = Math.cos(a), si = Math.sin(a), omit = new Set(c.semPostes || []);
      const P = CR().postes(pts, CR().espEf(c)), alt = this.manual(obj) ? P.map((q) => q[2] || 0) : this.alturasAuto(obj, map);
      return P.map((q, k) => { const v = pts.findIndex((p) => Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-6); return { k, vert: v, lx: q[0], lz: q[1], wx: (obj.x || 0) + q[0] * co - q[1] * si, wz: (obj.y || 0) + q[0] * si + q[1] * co, h: alt[k], semPoste: v >= 0 && omit.has(v) }; });
    },

    /** modo manual: congela as alturas atuais (as do automático) em cada poste */
    definirManual(obj, map) {
      const alt = this.alturasAuto(obj, map); this.paraExplicito(obj);
      const g = obj.guardaCorpo, n = this._nUnicos(obj); g.pontos.forEach((p, i) => { const a = alt[i < n ? i : 0]; if (a != null && Number.isFinite(a)) p[2] = r4(a); }); g.postesModo = 'manual';   /* [307ª] o ponto de volta do fechado = o 1º */
    },
    definirAuto(obj) { (obj.guardaCorpo = obj.guardaCorpo || {}).postesModo = 'auto'; },
    /** altura do pé do poste k em relação ao chão (m) — passa para manual */
    alterarAltura(obj, k, hChao, map) {
      if (!this.manual(obj)) this.definirManual(obj, map); const g = obj.guardaCorpo; if (!g.pontos[k]) return false;
      g.pontos[k][2] = r4(hChao - (obj.elevacao || 0));
      if (k === 0 && CR().fechadoDe(CR().cfgDe(obj)) && g.pontos.length > 1) g.pontos[g.pontos.length - 1][2] = g.pontos[0][2];   /* [307ª] */
      return true;
    },
    /** exclui o poste k: intermediário num trecho reto sai do trajeto; ponta/canto fica sem poste (o trajeto continua) */
    excluir(obj, k) {
      this.paraExplicito(obj); const g = obj.guardaCorpo, P = g.pontos; if (!P[k]) return false;
      if (CR().fechadoDe(CR().cfgDe(obj))) {   /* [307ª] fechado: não há pontas; os vizinhos dão a volta no anel */
        const n = this._nUnicos(obj), U = P.slice(0, n); if (k >= n) return false;
        const A = U[(k - 1 + n) % n], B = U[k], C = U[(k + 1) % n], cr = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]), L = Math.hypot(C[0] - A[0], C[1] - A[1]) || 1;
        if (Math.abs(cr) / L < 0.01 && n > 3) { U.splice(k, 1); g.pontos = U.concat([U[0].slice()]); g.semPostes = (g.semPostes || []).filter((i) => i !== k && i < n).map((i) => (i > k ? i - 1 : i)); return 'removido'; }
        g.semPostes = Array.from(new Set((g.semPostes || []).concat([k]))); return 'semPoste';
      }
      const fim = k === 0 || k === P.length - 1;
      const reto = !fim && (() => { const A = P[k - 1], B = P[k], C = P[k + 1], cr = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]), L = Math.hypot(C[0] - A[0], C[1] - A[1]) || 1; return Math.abs(cr) / L < 0.01; })();
      if (reto && P.length > 2) { P.splice(k, 1); g.semPostes = (g.semPostes || []).filter((i) => i !== k).map((i) => (i > k ? i - 1 : i)); return 'removido'; }
      g.semPostes = Array.from(new Set((g.semPostes || []).concat([k]))); return 'semPoste';
    },
    /** recoloca o poste de uma ponta/canto que estava sem poste */
    restaurar(obj, k) { const g = obj.guardaCorpo || {}; g.semPostes = (g.semPostes || []).filter((i) => i !== k); },
    /** adiciona um poste no ponto do trajeto mais perto de (wx, wz) (mundo) */
    adicionar(obj, wx, wz) { this.paraExplicito(obj); return CR().inserirVertice(obj, wx, wz); },

    // ─────────────── superfícies na vertical do poste (snap) ───────────────
    _motor(ctx, map) { const e = (ctx && ctx._engine) || (window.View3D && View3D._engine); return e && e._group && e.mapData && map && e.mapData.id === map.id ? e : null; },
    /** chão do piso do objeto, em Y do mundo do 3D (pela própria malha do corrimão) */
    _chaoY(engine, obj) { let y = null; engine._group.children.forEach((m) => { const p = m.userData && m.userData.pick; if (y == null && p && p.ref && p.ref.id === obj.id && !m.isMesh) y = m.position.y - (obj.elevacao || 0); }); return y; },
    /** superfícies (alturas em relação ao chão, m) na vertical de (wx, wz): no 3D por raio (vê terreno escavado abaixo do chão); sem 3D, os topos do mapa + o chão */
    superficies(obj, wx, wz, map, ctx) {
      const out = [];
      const eng = this._motor(ctx, map), chao = eng ? this._chaoY(eng, obj) : null;
      if (eng && chao != null) {
        try {
          const T = eng.THREE, rc = new T.Raycaster(new T.Vector3(wx, chao + 200, wz), new T.Vector3(0, -1, 0), 0, 400), alvos = [];
          eng._group.traverse((m) => { if (!m.isMesh || !m.visible) return; let o = m, ign = false; while (o) { const u = o.userData || {}; if (u.escGuia297 || u.gcGuia306 || u.semPick || (u.pick && u.pick.ref && u.pick.ref.id === obj.id)) { ign = true; break; } o = o.parent; } if (!ign) alvos.push(m); });
          if (eng.scene) eng.scene.children.forEach((m) => { if (m.isMesh && m.visible && m !== eng._group && /chao|ground|terreno|piso/i.test(m.name || '')) alvos.push(m); });
          rc.intersectObjects(alvos, false).forEach((h) => { const n = h.face && h.face.normal ? h.face.normal.clone().transformDirection(h.object.matrixWorld) : null; if (n && n.y < 0.2) return; const y = h.point.y - chao; if (!out.some((v) => Math.abs(v - y) < 0.004)) out.push(y); });
        } catch (e) { /* segue pelo mapa */ }
      }
      if (!out.length && window.Mapping && Mapping.alturasDoPiso) Mapping.alturasDoPiso(map, wx, wz, { piso: obj.piso || 0, ignorarTipos: ['guarda-corpo'] }).forEach((y) => { if (!out.some((v) => Math.abs(v - y) < 0.004)) out.push(y); });
      if (!out.some((v) => Math.abs(v) < 0.004)) out.push(0);   /* o chão sempre conta */
      return out.sort((a, b) => b - a);
    },
    /** ⤓: próxima superfície abaixo do poste k (depois da mais baixa, volta para a mais alta). Devolve a nova altura (rel. ao chão) ou null. */
    snap(obj, k, map, ctx) {
      const L = this.lista(obj, map), p = L[k]; if (!p) return null;
      const atual = (obj.elevacao || 0) + p.h, S = this.superficies(obj, p.wx, p.wz, map, ctx);
      const abaixo = S.filter((v) => v < atual - 0.003), novo = abaixo.length ? abaixo[0] : S[0];
      if (novo == null) return null;
      this.alterarAltura(obj, k, novo, map); return novo;
    },

    // ─────────────── janela do objeto ───────────────
    painelHtml(obj, ctx) {
      if (!CR() || !obj || obj.tipo !== 'guarda-corpo') return '';
      const c = CR().cfgDe(obj); if (c.modelo === 'parede') return '';
      const map = ctx && ctx._map, man = this.manual(obj), L = this.lista(obj, map), el = obj.elevacao || 0;
      const linhas = L.map((p) => `<div class="gc306-poste" data-k="${p.k}" style="display:flex;gap:4px;align-items:center;margin:2px 0;font-size:12px${p.semPoste ? ';opacity:.55' : ''}">
          <span style="min-width:62px" title="${p.vert >= 0 ? 'Vértice do trajeto' : 'Poste intermediário automático (passa a vértice ao editar)'}">Poste ${p.k + 1}${p.vert < 0 ? ' <small>auto</small>' : ''}</span>
          <input type="number" step="0.5" class="gc306-alt" data-k="${p.k}" value="${+(((el + p.h) * 100)).toFixed(1)}" style="width:76px" title="Altura do pé do poste em relação ao chão (cm). ${man ? '' : 'No modo automático é a superfície sob o poste — editar passa para o modo manual.'}"${p.semPoste ? ' disabled' : ''}>
          <span style="opacity:.7">cm</span>
          <button type="button" class="btn secondary sm gc306-snap" data-k="${p.k}" title="Descer o pé deste poste para a próxima superfície abaixo dele, na vertical (degrau, laje, chão… e abaixo do chão se o terreno estiver escavado). Depois da mais baixa, volta para a mais alta."${p.semPoste ? ' disabled' : ''}>⤓</button>
          ${p.semPoste ? `<button type="button" class="btn secondary sm gc306-rest" data-k="${p.k}" title="Recolocar o poste nesta ponta/canto">↺</button>` : `<button type="button" class="btn secondary sm gc306-del" data-k="${p.k}" title="Excluir este poste (no meio de um trecho reto ele sai do trajeto; na ponta ou num canto o trajeto fica, sem o poste)">✕</button>`}
        </div>`).join('');
      const m2 = this.modo2D && this.modo2D.id === obj.id ? this.modo2D.tipo : '';
      return `<div class="map-panel-section gc306"><div class="map-panel-section-title">🧱 Postes (${L.length})</div>
        <label class="map-panel-field" title="Automático: cada poste assenta na superfície sob ele (degrau, laje, chão), seguindo a linha dos vizinhos quando há mais de uma (escada sob um mezanino). Manual: cada poste fica na altura que você define abaixo."><span>Altura dos postes</span><select id="gc306-modo"><option value="auto"${man ? '' : ' selected'}>Automático (superfície sob cada poste)</option><option value="manual"${man ? ' selected' : ''}>Manual (altura de cada poste)</option></select></label>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin:4px 0">
          <button type="button" class="btn secondary sm gc306-m2${m2 === 'excluir' ? ' active' : ''}" data-m2="excluir" title="No mapa 2D: clique num poste deste corrimão para excluí-lo (Esc sai)">✂️ Excluir postes no 2D</button>
          <button type="button" class="btn secondary sm gc306-m2${m2 === 'adicionar' ? ' active' : ''}" data-m2="adicionar" title="No mapa 2D: clique sobre o trajeto deste corrimão para pôr um poste ali (Esc sai). O trajeto passa a ser livre.">➕ Adicionar postes no 2D</button>
        </div>
        <div class="gc306-lista" style="max-height:240px;overflow:auto">${linhas}</div>
        <div style="font-size:11px;opacity:.7;margin-top:3px">Altura em relação ao chão do piso do objeto (a elevação do objeto conta). ⤓ desce o pé para a próxima superfície na vertical do poste.</div></div>`;
    },
    ligar(panel, obj, ctx, salvar) {
      const sec = panel && panel.querySelector('.gc306'); if (!sec) return;
      const vivo = () => ((ctx && ctx._map && ctx._map.objects) || []).find((o) => o.id === obj.id) || obj;
      const map = ctx && ctx._map;
      /* opera numa cópia e grava o guardaCorpo inteiro (o 2D/3D se refazem pelo salvarCampo) */
      const mudar = (fn, reabrir) => { const o = Object.assign({}, vivo()); o.guardaCorpo = clone(o.guardaCorpo); const r = fn(o); if (r === false || r == null) return r; salvar({ guardaCorpo: o.guardaCorpo }); if (reabrir) this._reabrir(ctx, obj.id, panel); return r; };
      sec.querySelector('#gc306-modo')?.addEventListener('change', (e) => { mudar((o) => { if (e.target.value === 'manual') this.definirManual(o, map); else this.definirAuto(o); return true; }, true); });
      sec.querySelectorAll('.gc306-alt').forEach((inp) => {
        const k = +inp.dataset.k;
        inp.addEventListener('focus', () => { this.foco = { id: obj.id, k }; this._guias(panel, obj, ctx, 'poste:' + k); this._pedirRender(ctx); });
        inp.addEventListener('change', () => { const v = parseFloat(String(inp.value).replace(',', '.')); if (!Number.isFinite(v)) return; const eraAuto = !this.manual(vivo()); mudar((o) => this.alterarAltura(o, k, v / 100, map), eraAuto); });
      });
      sec.querySelectorAll('.gc306-snap').forEach((b) => b.addEventListener('click', () => {
        const k = +b.dataset.k; this.foco = { id: obj.id, k };
        const novo = mudar((o) => this.snap(o, k, map, ctx), false);
        if (novo == null) { toast('Nenhuma superfície abaixo deste poste.', 'warn'); return; }
        const inp = sec.querySelector('.gc306-alt[data-k="' + k + '"]'); if (inp) inp.value = (novo * 100).toFixed(1);
        const sel = sec.querySelector('#gc306-modo'); if (sel) sel.value = 'manual';
        this._guias(panel, obj, ctx, 'poste:' + k);
      }));
      sec.querySelectorAll('.gc306-del').forEach((b) => b.addEventListener('click', () => { const k = +b.dataset.k, r = mudar((o) => this.excluir(o, k), true); if (r) toast(r === 'removido' ? 'Poste excluído.' : 'Poste excluído (o trajeto continua nesta ponta/canto).'); }));
      sec.querySelectorAll('.gc306-rest').forEach((b) => b.addEventListener('click', () => { const k = +b.dataset.k; mudar((o) => { this.restaurar(o, k); return true; }, true); }));
      sec.querySelectorAll('.gc306-m2').forEach((b) => b.addEventListener('click', () => {
        const t = b.dataset.m2, ja = this.modo2D && this.modo2D.id === obj.id && this.modo2D.tipo === t;
        this.modo2D = ja ? null : { tipo: t, id: obj.id };
        sec.querySelectorAll('.gc306-m2').forEach((x) => x.classList.toggle('active', !ja && x.dataset.m2 === t));
        if (!ja) toast(t === 'excluir' ? '✂️ Clique num poste do corrimão no mapa 2D para excluí-lo (Esc sai).' : '➕ Clique sobre o trajeto do corrimão no mapa 2D para pôr um poste (Esc sai).');
        this._pedirRender(ctx);
      }));
      this._guias(panel, obj, ctx, this.foco && this.foco.id === obj.id ? 'poste:' + this.foco.k : 'geral');
    },
    _reabrir(ctx, id, panel) {
      setTimeout(() => {
        if (!ctx || typeof ctx._openObjectPanel !== 'function') return; const o = ((ctx._map && ctx._map.objects) || []).find((x) => x.id === id); if (!o) return;
        const st = panel ? panel.scrollTop : 0; Promise.resolve(ctx._openObjectPanel(o, ctx._engine ? { modoVer3D: true } : undefined)).then((p) => { if (p && st) p.scrollTop = st; }).catch(() => {});
      }, 0);
    },
    _pedirRender(ctx) { try { const mv = window.MapView; if (mv && mv._renderer) mv._renderer.render(); } catch (e) { /* ignora */ } void ctx; },

    // ─────────────── 2D: clique para excluir/adicionar e o desenho dos postes ───────────────
    /** desenhado por Map2DRenderer._renderFrame (por cima dos objetos) */
    /** [308ª] "mesmo desabilitando a visualização da camada o teste dos postes ainda fica ativo. Não deveria ser assim." — os destaques dos
     *  postes (círculos/números no 2D, linhas/discos/rótulos no Ver em 3D) e o clique de excluir/adicionar só valem com o corrimão VISÍVEL:
     *  camada (ou a aba/pasta dela) visível, objeto não oculto e no piso/andar mostrado no 2D. */
    visivel(obj, map) {
      if (!obj || obj.oculto || obj.visibility === false) return false;
      const m = map || (window.MapView && MapView._map); if (!m) return true;
      const L = obj.layerId && (m.layers || []).find((x) => x.id === obj.layerId);
      if (L && L.visivel === false) return false;
      try { const T = window.LayerTree; if (L && T && T.ancestrais && L.grupoPai && T.ancestrais(m, L.grupoPai).some((n) => n && n.visivel === false)) return false; } catch (e) { /* ignora */ }
      return true;
    },
    desenhar2D(renderer, ctx) {
      const m = this.modo2D, f = this.foco, mv = window.MapView; if ((!m && !f) || !mv || mv._renderer !== renderer || !mv._map) return;
      const id = m ? m.id : f.id, obj = (mv._map.objects || []).find((o) => o.id === id); if (!obj) return;
      if (!this.visivel(obj, mv._map) || (renderer._pisoVisible && !renderer._pisoVisible(obj))) return;   /* [308ª] camada oculta / outro andar: sem destaques */
      const L = this.lista(obj, mv._map); ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (m && m.tipo === 'adicionar') {   /* trajeto em destaque */
        const a = obj.angulo || 0, co = Math.cos(a), si = Math.sin(a); ctx.beginPath();
        CR().caminho(obj).forEach((q, i) => { const s = renderer.worldToScreen(obj.x + q[0] * co - q[1] * si, obj.y + q[0] * si + q[1] * co); if (i) ctx.lineTo(s.x, s.y); else ctx.moveTo(s.x, s.y); });
        ctx.setLineDash([6, 4]); ctx.strokeStyle = '#2ee66b'; ctx.lineWidth = 3; ctx.stroke(); ctx.setLineDash([]);
      }
      L.forEach((p) => {
        const s = renderer.worldToScreen(p.wx, p.wz), foco = f && f.id === id && f.k === p.k;
        ctx.beginPath(); ctx.arc(s.x, s.y, foco ? 11 : 8, 0, Math.PI * 2);
        ctx.strokeStyle = foco ? '#f97316' : (m && m.tipo === 'excluir') ? '#ef4444' : 'rgba(46,230,107,.9)'; ctx.lineWidth = foco ? 3 : 2; if (p.semPoste) ctx.setLineDash([3, 3]); ctx.stroke(); ctx.setLineDash([]);
        if (foco || (m && L.length <= 40)) { ctx.font = 'bold 11px sans-serif'; ctx.fillStyle = foco ? '#f97316' : '#e5e7eb'; ctx.fillText(String(p.k + 1), s.x + 9, s.y - 9); }
      });
      ctx.restore();
    },
    _clique2D(e) {
      const m = this.modo2D, mv = window.MapView; if (!m || !mv || !mv._renderer || e.target !== mv._renderer.canvas || e.button !== 0) return;
      const obj = ((mv._map && mv._map.objects) || []).find((o) => o.id === m.id); if (!obj) { this.modo2D = null; return; }
      if (!this.visivel(obj, mv._map) || (mv._renderer._pisoVisible && !mv._renderer._pisoVisible(obj))) return;   /* [308ª] corrimão escondido: o clique segue normal */
      if (mv._moverJuntoAtivo && (mv._moverJuntoAtivo() || (mv._moverJuntoTravado && mv._moverJuntoTravado(obj.layerId)))) return;   /* [308ª] "✥ Mover tudo junto": o arraste é só para mover tudo */
      const canvas = mv._renderer.canvas, rect = canvas.getBoundingClientRect(), sx = (e.clientX - rect.left) * (canvas.width / rect.width), sy = (e.clientY - rect.top) * (canvas.height / rect.height);
      e.preventDefault(); e.stopImmediatePropagation();
      if (m.tipo === 'excluir') {
        const L = this.lista(obj, mv._map); let melhor = null, md = 14 * (canvas.width / rect.width);
        L.forEach((p) => { const s = mv._renderer.worldToScreen(p.wx, p.wz), d = Math.hypot(s.x - sx, s.y - sy); if (d < md) { md = d; melhor = p; } });
        if (!melhor) { toast('Clique em cima de um poste (círculo vermelho) para excluí-lo.', 'warn'); return; }
        if (melhor.semPoste) { this.restaurar(obj, melhor.k); toast('Poste recolocado.'); }
        else { const r = this.excluir(obj, melhor.k); toast(r === 'removido' ? 'Poste excluído.' : 'Poste excluído (o trajeto continua nesta ponta/canto).'); }
      } else {
        const w = mv._renderer.screenToWorld(sx, sy), a = obj.angulo || 0, co = Math.cos(a), si = Math.sin(a), cam = CR().caminho(obj);
        let dmin = Infinity; for (let i = 0; i < cam.length - 1; i++) { const A = [obj.x + cam[i][0] * co - cam[i][1] * si, obj.y + cam[i][0] * si + cam[i][1] * co], B = [obj.x + cam[i + 1][0] * co - cam[i + 1][1] * si, obj.y + cam[i + 1][0] * si + cam[i + 1][1] * co], vx = B[0] - A[0], vz = B[1] - A[1], t = Math.max(0, Math.min(1, ((w.x - A[0]) * vx + (w.y - A[1]) * vz) / (vx * vx + vz * vz || 1e-9))); dmin = Math.min(dmin, Math.hypot(A[0] + vx * t - w.x, A[1] + vz * t - w.y)); }
        const zoom = mv._renderer.view.zoom || 32; if (dmin * zoom > 18 * (canvas.width / rect.width)) { toast('Clique sobre o trajeto do corrimão (linha verde tracejada).', 'warn'); return; }
        this.adicionar(obj, w.x, w.y); toast('Poste adicionado.');
      }
      try { mv._saveMap(); } catch (er) { /* ignora */ }
      try { mv._sync3DLive && mv._sync3DLive([obj]); } catch (er) { /* ignora */ }
      try { mv._renderer.render(); } catch (er) { /* ignora */ }
      const pn = document.querySelector('.map2d-props-panel'); if (pn && pn.isConnected && pn.querySelector('.gc306') && mv._openObjectPanel) { const st = pn.scrollTop; Promise.resolve(mv._openObjectPanel(obj)).then((p) => { if (p) p.scrollTop = st; }).catch(() => {}); }
    },

    // ─────────────── destaques no Ver em 3D (como os do Pilar/Viga) ───────────────
    G: { alvo: null, t: 0 },
    _guias(panel, obj, ctx, campo) {
      if (!ctx || !ctx._engine || !panel) return;
      this.G.alvo = { panel, id: obj.id, ctx, campo: campo || 'geral' };
      if (!this.G.t) this.G.t = setInterval(() => this._passo(), 300);
      this._passo();
    },
    _limpar(eng) { const T = eng && eng._group; if (!T) return; const fora = []; T.children.forEach((o) => { if (o.userData && o.userData.gcGuia306) fora.push(o); }); fora.forEach((o) => { T.remove(o); o.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) { if (x.material.map) x.material.map.dispose(); x.material.dispose(); } }); }); },
    _passo() {
      const a = this.G.alvo, eng = a && a.ctx && a.ctx._engine;
      const aberto = a && a.panel.isConnected && a.panel.style.display !== 'none' && a.panel.getClientRects().length > 0 && (!a.panel.dataset.entityId || a.panel.dataset.entityId === String(a.id));
      if (!aberto || !eng || !eng._group) { if (eng) this._limpar(eng); if (!aberto) { clearInterval(this.G.t); this.G.t = 0; this.G.alvo = null; if (this.foco && a && this.foco.id === a.id) this.foco = null; } return; }
      const obj = ((a.ctx._map && a.ctx._map.objects) || []).find((o) => o.id === a.id); if (!obj || obj.tipo !== 'guarda-corpo' || !this.visivel(obj, a.ctx._map)) { this._limpar(eng); return; }   /* [308ª] camada oculta: os destaques do 3D somem */
      const chao = this._chaoY(eng, obj); if (chao == null) return;
      const chave = JSON.stringify([a.campo, obj.x, obj.y, obj.angulo, obj.altura, obj.elevacao, obj.guardaCorpo, chao]);
      const ja = eng._group.children.find((o) => o.userData && o.userData.gcGuia306);
      if (ja && ja.userData.chave === chave) return; this._limpar(eng);
      try { this._desenhar(eng, obj, a, chao, chave); } catch (e) { console.warn('[306ª] destaques do corrimão', e); }
    },
    _rotulo(T, txt, cor) {
      const cv = document.createElement('canvas'), g = cv.getContext('2d'), fs = 40; g.font = 'bold ' + fs + 'px sans-serif'; const w = Math.ceil(g.measureText(txt).width) + 24; cv.width = w; cv.height = fs + 20;
      g.font = 'bold ' + fs + 'px sans-serif'; g.fillStyle = 'rgba(17,24,39,.82)'; g.fillRect(0, 0, w, cv.height); g.fillStyle = cor || '#fde047'; g.textBaseline = 'middle'; g.fillText(txt, 12, cv.height / 2 + 2);
      const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace;
      const s = new T.Sprite(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true })); const h = 0.09; s.scale.set(h * w / cv.height, h, 1); s.renderOrder = 1001; return s;
    },
    _desenhar(eng, obj, a, chao, chave) {
      const T = eng.THREE, raiz = new T.Group(); raiz.userData = { gcGuia306: true, chave, semPick: true };
      const L = this.lista(obj, a.ctx._map), H = Math.max(0.3, obj.altura || 1.1), el = obj.elevacao || 0, AM = 0xfacc15, LA = 0xf97316;
      const foco = /^poste:/.test(a.campo) ? +a.campo.slice(6) : -1;
      const fmt = (m) => (Math.round(m * 1000) / 10).toString().replace('.', ',') + ' cm';
      const linha = (pts, c, op) => { const g = new T.BufferGeometry().setFromPoints(pts.map((p) => new T.Vector3(p[0], p[1], p[2]))); const l = new T.LineSegments(g, new T.LineBasicMaterial({ color: c, depthTest: false, transparent: true, opacity: op || 0.95 })); l.renderOrder = 1000; raiz.add(l); };
      const disco = (x, y, z, r, c, op) => { const m = new T.Mesh(new T.RingGeometry(r * 0.55, r, 28), new T.MeshBasicMaterial({ color: c, transparent: true, opacity: op || 0.75, side: T.DoubleSide, depthTest: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.004, z); m.renderOrder = 1000; raiz.add(m); };
      L.forEach((p) => {
        const y0 = chao + el + p.h, f = p.k === foco, c = f ? LA : AM;
        linha([[p.wx, y0, p.wz], [p.wx, y0 + H, p.wz]], c, p.semPoste ? 0.35 : 0.9);
        disco(p.wx, y0, p.wz, f ? 0.09 : 0.06, c, f ? 0.9 : 0.6);
        if (f || L.length <= 16) { const s = this._rotulo(T, 'P' + (p.k + 1) + ' · ' + fmt(el + p.h), f ? '#fdba74' : '#fde047'); s.position.set(p.wx, y0 + H + 0.12, p.wz); raiz.add(s); }
        if (f) {   /* a vertical do snap: as superfícies abaixo/acima, marcadas */
          const S = this.superficies(obj, p.wx, p.wz, a.ctx._map, a.ctx), lo = Math.min(...S, el + p.h), hi = Math.max(...S, el + p.h);
          linha([[p.wx, chao + lo - 0.05, p.wz], [p.wx, chao + hi + 0.05, p.wz]], LA, 0.5);
          S.forEach((y) => { disco(p.wx, chao + y, p.wz, 0.14, Math.abs(y - (el + p.h)) < 0.004 ? LA : 0x38bdf8, 0.55); });
          const s2 = this._rotulo(T, S.length + ' superfície(s) na vertical · ⤓ desce', '#7dd3fc'); s2.position.set(p.wx + 0.25, chao + lo + 0.1, p.wz); raiz.add(s2);
        }
      });
      raiz.traverse((o) => { o.raycast = () => {}; o.frustumCulled = false; });
      eng._group.add(raiz);
    },
  };

  window.addEventListener('pointerdown', (e) => { if (RP.modo2D) RP._clique2D(e); }, true);
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && RP.modo2D) { RP.modo2D = null; document.querySelectorAll('.gc306-m2.active').forEach((b) => b.classList.remove('active')); RP._pedirRender(); } }, true);
  window.RailingPostes = RP;
})();
