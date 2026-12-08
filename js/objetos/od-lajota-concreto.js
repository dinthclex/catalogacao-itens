/* =====================================================================================================================
 * js/objetos/od-lajota-concreto.js — [274ª rodada, 22/10/2026] LAJOTA DE CONCRETO avulsa (tipo 'lajota-concreto').
 *
 * Pedido: "Deve haver este objeto à parte (lajota de concreto) para ir colocando vários deles e depois assar para dar mais detalhes em pcs
 * que têm gpu. De todo modo, assar daria mais fluidez para o fps." Medidas: 51 × 51 cm com o arredondamento de 1,5 cm nas 4 bordas
 * (o usuário confirmou 51 × 51). Espessura de mercado das placas de concreto de calçada: 4 a 6 cm (aqui 5 cm, ajustável na Altura).
 *
 *   • MALHA: placa com as quinas de cima boleadas de verdade (raio de 1,5 cm, ExtrudeGeometry com bisel arredondado), concreto cinza com
 *     manchas, poros e a borda escurecida; cada lajota tem um "lote" de manchas próprio (variação 1–6), como as das fotos.
 *   • PAINEL "🧱 Lajotas":
 *     - "Repetir": cria colunas × linhas de lajotas a partir desta, com a junta (mm), no mesmo ângulo — todas ficam no mesmo LOTE (obj.lote);
 *     - "🔥 Assar o lote": junta as lajotas do lote num grupo do Assador (js/assador.js) — iguais e repetidas viram instâncias (InstancedMesh),
 *       ou seja, centenas de lajotas custam poucas chamadas de desenho; ♨️ desassar continua no painel 🔥 Assar.
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TIPO = 'lajota-concreto', L0 = 0.51, H0 = 0.05, R = 0.015;
  function rnd(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  /** concreto da lajota (6 variações de manchas, compartilhadas) */
  function matConcreto(K, v) {
    return K.textura('lajota_conc_' + v, (g, w, h) => {
      const r = rnd(101 + v * 17); g.fillStyle = '#a8a59d'; g.fillRect(0, 0, w, h);
      for (let i = 0; i < 30; i++) { const x = r() * w, y = r() * h, rr = w * (0.06 + r() * 0.3), gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, r() < 0.55 ? 'rgba(105,103,96,.18)' : 'rgba(218,214,205,.16)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr); }
      for (let i = 0; i < w * h * 0.05; i++) { g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.07)'; g.fillRect(r() * w, r() * h, 1 + r() * 1.5, 1 + r() * 1.5); }
      for (let i = 0; i < w * 1.2; i++) { g.fillStyle = 'rgba(70,68,63,.35)'; g.beginPath(); g.arc(r() * w, r() * h, 0.4 + r() * 0.9, 0, 7); g.fill(); }
      if (v % 3 === 0) for (let i = 0; i < 6; i++) { const x = r() * w, y = r() * h, rr = w * (0.04 + r() * 0.08), gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(72,86,52,.2)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr); }   /* limo */
    }, 512, 512, { roughness: 0.92, metalness: 0 });
  }
  const _geo = {};
  /** placa W × D × H com as quinas boleadas (raio r) — geometria em cache por medida */
  function geoLajota(T, W, D, H, r) {
    const k = [W, D, H, r].map((x) => x.toFixed(4)).join('_'); if (_geo[k]) return _geo[k];
    r = Math.max(0.001, Math.min(r, H / 2 - 0.001, W / 2 - 0.002, D / 2 - 0.002));
    const s = new T.Shape(), w = W / 2 - r, d = D / 2 - r, c = Math.min(0.004, w, d);
    s.moveTo(-w + c, -d); s.lineTo(w - c, -d); s.quadraticCurveTo(w, -d, w, -d + c); s.lineTo(w, d - c); s.quadraticCurveTo(w, d, w - c, d); s.lineTo(-w + c, d); s.quadraticCurveTo(-w, d, -w, d - c); s.lineTo(-w, -d + c); s.quadraticCurveTo(-w, -d, -w + c, -d);
    const g = new T.ExtrudeGeometry(s, { depth: Math.max(0.001, H - 2 * r), bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 4, curveSegments: 3 });
    g.rotateX(-Math.PI / 2); g.translate(0, r, 0);   /* base em y = 0 */
    /* UV de cima em metros (a textura cobre 1 m: cada lajota mostra a sua parte das manchas) */
    const p = g.attributes.position, uv = g.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) + 0.5, p.getZ(i) + 0.5); uv.needsUpdate = true;
    g.computeVertexNormals(); g.userData = { compartilhado: true }; _geo[k] = g; return g;
  }
  function construir(P, c) {
    const { T, K, W, H, D, obj } = c, v = Math.abs(Math.round(+((obj && obj.lotesVar) != null ? obj.lotesVar : hashId(obj && obj.id)))) % 6;
    P.add(geoLajota(T, W, D, H, (obj && obj.boleado != null ? +obj.boleado : R)), matConcreto(K, v), 0, 0, 0);
  }
  function hashId(s) { s = String(s || ''); let h = 7; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }

  /* ─────────────── painel: repetir e assar ─────────────── */
  const mapa = () => (window.View3D && View3D._engine && View3D._map) || (window.MapView && MapView._map) || null;
  const toast = (t) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: 2400 }); } catch (e) { /* ignora */ } };
  function painel(obj) {
    const lote = obj.lote ? ((mapa() && mapa().objects) || []).filter((o) => o.lote === obj.lote).length : 1;
    return '<div class="map-panel-section"><div class="map-panel-section-title">🧱 Lajotas</div>'
      + '<label class="map-panel-field" title="Raio do arredondamento das 4 bordas de cima (1,5 cm nas fotos)"><span>Boleado das bordas (cm)</span><input type="number" id="lj-bol" min="0" max="2.4" step="0.1" value="' + ((obj.boleado != null ? +obj.boleado : R) * 100).toFixed(1) + '"></label>'
      + '<div style="display:flex;gap:6px"><label class="map-panel-field" style="flex:1"><span>Colunas</span><input type="number" id="lj-col" min="1" max="60" step="1" value="4"></label><label class="map-panel-field" style="flex:1"><span>Linhas</span><input type="number" id="lj-lin" min="1" max="60" step="1" value="4"></label><label class="map-panel-field" style="flex:1" title="Espaço entre as lajotas"><span>Junta (mm)</span><input type="number" id="lj-junta" min="0" max="50" step="1" value="5"></label></div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn sm" id="lj-rep" title="Cria colunas × linhas de lajotas a partir desta (esta é a do canto), no mesmo ângulo e no mesmo lote">➕ Repetir lajotas</button>'
      + '<button type="button" class="btn sm" id="lj-assar" title="Junta as lajotas do lote num grupo assado (iguais repetidas viram instâncias): muitas lajotas com poucas chamadas de desenho">🔥 Assar o lote' + (lote > 1 ? ' (' + lote + ')' : '') + '</button></div>'
      + '<div style="font-size:11px;opacity:.75">Para muitas lajotas, assar deixa o 3D bem mais leve (e ainda dá para editar cada uma; ♨️ desassar no painel 🔥 Assar).</div></div>';
  }
  function wire(panel, obj, ctx, salvar) {
    const q = (s) => panel.querySelector(s), num = (s, d) => { const v = parseFloat(String((q(s) || {}).value || '').replace(',', '.')); return Number.isFinite(v) ? v : d; };
    q('#lj-bol') && q('#lj-bol').addEventListener('change', () => salvar({ boleado: Math.max(0, Math.min(0.024, num('#lj-bol', 1.5) / 100)) }));
    q('#lj-rep') && q('#lj-rep').addEventListener('click', () => {
      const m = (ctx && ctx._map) || mapa(); if (!m || !window.Mapping) return;
      const nc = Math.max(1, Math.min(60, Math.round(num('#lj-col', 4)))), nl = Math.max(1, Math.min(60, Math.round(num('#lj-lin', 4)))), j = Math.max(0, num('#lj-junta', 5)) / 1000;
      const W = +obj.largura || L0, D = +obj.profundidade || L0, a = obj.angulo || 0, cs = Math.cos(a), sn = Math.sin(a), lote = obj.lote || ('lote_' + Math.random().toString(36).slice(2, 8));
      if (!obj.lote) salvar({ lote }); let n = 0;
      for (let i = 0; i < nc; i++) for (let k = 0; k < nl; k++) {
        if (!i && !k) continue; const lx = i * (W + j), lz = k * (D + j), x = obj.x + lx * cs - lz * sn, y = obj.y + lx * sn + lz * cs;
        const o = Mapping.addObject(m, x, y, TIPO, { largura: W, profundidade: D, altura: +obj.altura || H0, angulo: a, piso: obj.piso || 0, elevacao: obj.elevacao || 0, semY0: true, lote, boleado: obj.boleado, layerId: obj.layerId }); if (o) n++;
      }
      try { if (window.MapView) { MapView._redrawDirty = true; if (MapView._saveMap) MapView._saveMap(); if (MapView._render) MapView._render(); } } catch (e) { /* ignora */ }
      try { const V = window.View3D; if (V && V._engine && V._engine.setScene && V._map === m) V._engine.setScene(m); } catch (e) { /* ignora */ }
      toast('🧱 ' + n + ' lajotas criadas (lote ' + lote + '). Use 🔥 Assar o lote para deixar o 3D leve.');
    });
    q('#lj-assar') && q('#lj-assar').addEventListener('click', () => {
      const m = (ctx && ctx._map) || mapa(); if (!m || !window.Assador || !Assador.assar) { toast('Assador indisponível.'); return; }
      const lista = (m.objects || []).filter((o) => o.tipo === TIPO && (obj.lote ? o.lote === obj.lote : o.id === obj.id));
      const r = Assador.assar(m, lista.map((e) => ({ e, kind: 'object' })), { nome: 'Lajotas ' + (obj.lote || obj.id) });
      try { const eng = window.View3D && View3D._engine; if (eng && Assador.sincronizar) Assador.sincronizar(eng, true); } catch (e) { /* ignora */ }
      toast('🔥 ' + r.n + ' lajota(s) assada(s)' + (r.grupo ? ' no grupo «' + r.grupo.nome + '»' : ''));
    });
  }
  OD.registrar(TIPO, {
    rotulo: 'Lajota de concreto 51 × 51 cm (bordas boleadas)', padrao: 'l51', icone: '🧱', painelExtra: painel, wireExtra: wire,
    modelos: {
      l51: { rotulo: 'Lajota de concreto 51 × 51 × 5 cm, bordas arredondadas de 1,5 cm', info: 'Repetir e assar no painel 🧱 Lajotas', w: L0, d: L0, h: H0, build: construir },
      l51_4: { rotulo: 'Lajota de concreto 51 × 51 × 4 cm', w: L0, d: L0, h: 0.04, build: construir },
    },
  });
})();
