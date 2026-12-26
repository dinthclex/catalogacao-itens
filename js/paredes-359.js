/* js/paredes-359.js — [359ª, lote C] PAREDE: TOPO INCLINADO, ABERTURAS (como no Pilar) E FACE A/B NO 3D (window.Paredes359).
 *
 * Pedidos (verbatim):
 *  • "Ao desenhar uma parede, deve ser possível fazer com que (olhando ela de lado) a superfície de cima, por exemplo, fique inclinada. Deste
 *    modo, considerando os vértices, um lado pode ficar mais alto do que o outro. Isso será útil para fazer paredes na parte que vai até o
 *    telhado com casas que tem telhado 2 águas ou uma água apenas. A mesma parede fica como um retângulo embaixo e um triângulo retângulo em
 *    cima (se fosse dividida geometricamente). Ou, também, apenas uma triângulo retângulo, reduzindo um dos lados da parede a 0 para isso."
 *  • "Assim como no objeto Pilar, deve ser possível colocar aberturas na parede (para passar vigas eletrodutos, calhas etc). Paredes que não
 *    tem aberturas, ou seja, continuarem retangulares e previsíveis, são mais leve de processar."
 *  • "Assim como, no mapa 2D, há a opção 'Mostrar face A e face B na grade', deve estar disponível e ter um correspondente visual intuitivo no
 *    cenário 3D."
 *
 * O QUE FAZ
 *  • TOPO INCLINADO (w.alturaFim359): "Altura" continua sendo a do início (ponta 1); "Altura no fim" é a da ponta 2. Vazio = topo reto (o de
 *    sempre). 0 = triângulo retângulo. No 3D, os vértices do topo de cada trecho da parede (inclusive os trechos acima de portas/janelas)
 *    descem/sobem pela reta entre as duas alturas — nada é refeito além disso; parede sem a opção não passa por aqui.
 *  • ABERTURAS (w.aberturas359 = [{ t, y, l, h }] em metros: centro ao longo da parede a partir da ponta 1, altura da base da abertura, largura
 *    e altura): viram vãos de verdade, recortados pelo mesmo caminho dos vãos de portas/janelas (a parede é dividida em trechos só onde há
 *    abertura — sem abertura, continua uma caixa só). A colisão continua (a parede segue sólida para andar); o clique passa pelo buraco.
 *  • FACE A/B NO 3D (⚙️3D › "🅰️🅱️ Face A e face B das paredes", MapConfig.facesAB3D359): nas paredes até 25 m da câmera, uma faixa colorida
 *    no pé de cada face e a letra grande no meio — A azul-ciano, B laranja, as mesmas cores e a mesma regra do 2D (A = à esquerda de quem vai
 *    da ponta 1 para a ponta 2). Atualiza a cada 1 s (só desenho: não entra no clique nem na colisão).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const COR_A = 0x22d3ee, COR_B = 0xfb923c;
  const num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d);
  /* [360ª] "um de suas extremidades verticais desce, aproximando-se da forma de um losango [...] controlar os 4 pontos que definem a parede (2 vértices
     de cima e 2 vértices de baixo)" — w.baseIni360 / w.baseFim360 (m, relativo à base da parede; negativo desce): os vértices de BAIXO vão para a reta
     entre as duas; os de cima continuam com Altura (ponta 1) e Altura no fim (ponta 2) */
  const baseDe = (w, k) => { const v = w && w[k === 0 ? 'baseIni360' : 'baseFim360']; return v != null && v !== '' && Number.isFinite(+v) ? +v : 0; };
  /* [375ª] MAIS VÉRTICES NA PAREDE — "deve ser possível, colocar mais vértices, transformando em um octógono, um trapézio ou outras formas geométricas":
     w.perfil375 = { topo: [[t, h], …], base: [[t, h], …] } (m; t a partir da ponta 1, h a partir da base da parede) são vértices a mais entre as duas
     pontas. O contorno de cima e o de baixo viram linhas quebradas; o resto (portas, aberturas, faces) segue igual. */
  const extras375 = (w, k) => { const p = w && w.perfil375 && w.perfil375[k]; return Array.isArray(p) ? p.filter((q) => q && Number.isFinite(+q[0]) && Number.isFinite(+q[1])).map((q) => [+q[0], +q[1]]).sort((a, b) => a[0] - b[0]) : []; };
  const temExtras375 = (w) => !!(w && w.perfil375 && (extras375(w, 'topo').length || extras375(w, 'base').length));
  const inclinada = (w) => w && (temExtras375(w) || (w.alturaFim359 != null && w.alturaFim359 !== '' && Number.isFinite(+w.alturaFim359) && Math.abs(+w.alturaFim359 - (+w.height || 2.6)) > 1e-4) || Math.abs(baseDe(w, 0)) > 1e-4 || Math.abs(baseDe(w, 1)) > 1e-4);

  /* ═════════════ 1. TOPO INCLINADO ═════════════ */
  /* paredes que sobem da ponta 1 para a ponta 2: montadas com a maior altura (também o triângulo invertido, cuja ponta 1 tem 1 mm — montada
     com 1 mm, o topo e a base coincidiam e a parede virava uma folha no alto) */
  const precisaAlto = (w) => { if (!inclinada(w)) return false; const h0 = +w.height || 2.6; return alturaMax(w) > h0 + 1e-4; };
  const compP = (w) => Math.hypot(w.x2 - w.x1, w.y2 - w.y1);
  /** pontos da linha de cima ('topo') ou de baixo ('base'), da ponta 1 à ponta 2: [[t, h], …] */
  function linha375(w, k) {
    const L = compP(w), h0 = +w.height || 2.6, fim = w.alturaFim359 != null && w.alturaFim359 !== '' && Number.isFinite(+w.alturaFim359), a = k === 'topo' ? h0 : baseDe(w, 0), b = k === 'topo' ? (fim ? Math.max(0, +w.alturaFim359) : h0) : baseDe(w, 1);
    return [[0, a]].concat(extras375(w, k).filter((q) => q[0] > 1e-3 && q[0] < L - 1e-3), [[L, b]]);
  }
  function em375(P, t) { for (let i = 1; i < P.length; i++) if (t <= P[i][0] || i === P.length - 1) { const a = P[i - 1], b = P[i], d = b[0] - a[0]; return d < 1e-9 ? b[1] : a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (t - a[0]) / d)); } return P[0][1]; }
  /** corta os triângulos nos planos verticais t = ts (mundo), para o topo quebrar exatamente nos vértices */
  function fatiar375(T, g0, mw, w, len, ts) {
    const g = g0.index ? g0.toNonIndexed() : g0, at = Object.keys(g.attributes).map((k) => [k, g.attributes[k]]), P = g.attributes.position, v = new T.Vector3(), ux = (w.x2 - w.x1) / len, uz = (w.y2 - w.y1) / len;
    const tam = at.map(([, a]) => a.itemSize), le = (i) => { const o = []; at.forEach(([, a]) => { for (let c = 0; c < a.itemSize; c++) o.push(a.array[i * a.itemSize + c]); }); v.fromBufferAttribute(P, i).applyMatrix4(mw); o.t = (v.x - w.x1) * ux + (v.z - w.y1) * uz; return o; };
    const mix = (a, b, f) => { const o = a.map((x, i) => x + (b[i] - x) * f); o.t = a.t + (b.t - a.t) * f; return o; };
    const lado = (pol, tk, s) => { const r = []; for (let i = 0; i < pol.length; i++) { const a = pol[i], b = pol[(i + 1) % pol.length], da = (a.t - tk) * s, db = (b.t - tk) * s; if (da >= -1e-6) r.push(a); if ((da > 1e-6 && db < -1e-6) || (da < -1e-6 && db > 1e-6)) r.push(mix(a, b, da / (da - db))); } return r; };
    const out = [], grs = [], gs = g.groups && g.groups.length ? g.groups : [{ start: 0, count: P.count, materialIndex: 0 }];
    gs.forEach((gr) => { const ini = out.length; for (let i = gr.start; i < Math.min(P.count, gr.start + gr.count); i += 3) { let pol = [[le(i), le(i + 1), le(i + 2)]]; ts.forEach((tk) => { const n = []; pol.forEach((p) => { [1, -1].forEach((s) => { const q = lado(p, tk, s); if (q.length > 2) n.push(q); }); }); pol = n; }); pol.forEach((p) => { for (let k = 1; k < p.length - 1; k++) out.push(p[0], p[k], p[k + 1]); }); } grs.push([ini, out.length - ini, gr.materialIndex]); });
    const n = new T.BufferGeometry(); let c0 = 0; at.forEach(([k, a], j) => { const arr = new Float32Array(out.length * tam[j]); out.forEach((o, i) => { for (let c = 0; c < tam[j]; c++) arr[i * tam[j] + c] = o[c0 + c]; }); c0 += tam[j]; n.setAttribute(k, new T.BufferAttribute(arr, tam[j])); });
    if (g.groups && g.groups.length) grs.forEach((q) => n.addGroup(q[0], q[1], q[2])); n.userData = Object.assign({}, g0.userData); return n;
  }
  const alturaMax = (w) => { const extra375 = Math.max(0, ...extras375(w, 'topo').map((q) => q[1])); return Math.max(extra375, alturaMax0(w)); };
  const alturaMax0 = (w) => { const h0 = +w.height || 2.6, temFim = w.alturaFim359 != null && w.alturaFim359 !== '' && Number.isFinite(+w.alturaFim359); return Math.max(h0, temFim ? Math.max(0, +w.alturaFim359) : h0); };
  function inclinar(engine, w) {
    if (!engine || !engine._group || !inclinada(w)) return 0;
    const T = engine.THREE, md = engine.mapData || {}, aP = md.alturaPiso || 2.8, base = (w.piso || 0) * aP + (+w.elevacaoBase || 0);
    const h0 = +w.height || 2.6, temFim = w.alturaFim359 != null && w.alturaFim359 !== '' && Number.isFinite(+w.alturaFim359), h1 = temFim ? Math.max(0, +w.alturaFim359) : h0, b0 = baseDe(w, 0), b1 = baseDe(w, 1), dx = w.x2 - w.x1, dz = w.y2 - w.y1, len = Math.hypot(dx, dz); if (len < 1e-4) return 0;
    const topo375 = linha375(w, 'topo'), base375 = linha375(w, 'base'), ts375 = [...new Set(topo375.concat(base375).map((q) => q[0]).filter((t) => t > 1e-3 && t < len - 1e-3))], temBase = base375.some((q) => Math.abs(q[1]) > 1e-6);
    const chave360 = w.alturaFim359 + '|' + h0 + '|' + b0 + '|' + b1 + (ts375.length ? '|' + JSON.stringify(w.perfil375) : '');
    const ux = dx / len, uz = dz / len, v = new T.Vector3(); let n = 0;
    engine._group.children.forEach((top) => {
      let eh = false; top.traverse((x) => { if (!eh && x.userData && x.userData.pick && x.userData.pick.type === 'wall' && x.userData.pick.ref && x.userData.pick.ref.id === w.id) eh = true; }); if (!eh) return;
      top.updateWorldMatrix(true, true);
      top.traverse((m) => {
        if (!m.isMesh || m.isInstancedMesh || !m.geometry || !m.geometry.attributes || !m.geometry.attributes.position || (m.userData && m.userData.incl359 === chave360)) return;
        if (!(m.userData && m.userData.pick && m.userData.pick.type === 'wall')) return;
        const g0 = m.geometry, g = ts375.length ? fatiar375(T, g0, m.matrixWorld, w, len, ts375) : g0.clone(); const P = g.attributes.position, mw = m.matrixWorld;
        let ymin = Infinity, ymax = -Infinity; for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(mw); ymin = Math.min(ymin, v.y - base); ymax = Math.max(ymax, v.y - base); }
        /* [367ª] topo de referência: a caixa montada com a maior altura (aberturas acima da ponta 1) ou, como antes, com a Altura da ponta 1 */
        const hMax = alturaMax(w), topo = Math.abs(ymax - hMax) <= 0.003 ? hMax : Math.abs(ymax - h0) <= 0.003 ? h0 : NaN;   /* NaN: peça sem vértice no topo (peitoril) */
        let mexeu = false;
        for (let i = 0; i < P.count; i++) {
          v.fromBufferAttribute(P, i).applyMatrix4(mw); const yr = v.y - base, t = Math.max(0, Math.min(len, (v.x - w.x1) * ux + (v.z - w.y1) * uz)), bn = em375(base375, t);
          if (Math.abs(yr - topo) <= 0.003 && yr > ymin + 0.002) { const hn = Math.max(bn + 0.0005, em375(topo375, t)); P.setY(i, P.getY(i) + (hn - yr)); mexeu = true; }
          else if (Math.abs(yr) <= 0.003 && Math.abs(ymin) <= 0.003 && temBase) { P.setY(i, P.getY(i) + (bn - yr)); mexeu = true; }   /* [360ª] vértices de baixo */
        }
        if (!mexeu) { g.dispose(); return; }
        P.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingBox(); g.computeBoundingSphere();
        m.geometry = g; m.userData.incl359 = chave360; n++;
      });
    });
    return n;
  }
  function inclinarTodas(engine) { let n = 0; ((engine && engine.mapData && engine.mapData.walls) || []).forEach((w) => { if (inclinada(w)) { try { n += inclinar(engine, w); } catch (e) { console.warn('[Parede 359] topo inclinado', e); } } }); return n; }
  function embrulharConstruir(engine) {
    const c0 = engine._construirParede; if (typeof c0 !== 'function' || c0._p359) return;
    /* [367ª] "ao colocar uma abertura, em vez de ficar só as dimensões da abertura feita (um quadrado), acabou ficando a abertura até em cima" —
       a parede era montada com a Altura da ponta 1 (1,93 m no mapa de teste) e só depois o topo era inclinado até a Altura no fim (2,6 m): uma
       abertura acima de 1,93 m saía pelo topo da caixa e, ao inclinar, o vão subia junto até o alto. Agora a caixa é montada com a MAIOR das
       duas alturas e o topo desce até a reta inclinada; o que está abaixo dela (as aberturas) fica onde foi posto. */
    const f = function (w) {
      const incl = inclinada(w), h0 = +w.height || 2.6, hMax = incl ? alturaMax(w) : h0, trocar = precisaAlto(w);
      if (trocar) w.height = hMax;
      let r; try { r = c0.apply(this, arguments); } finally { if (trocar) w.height = h0; }
      try { if (incl) inclinar(engine, w); } catch (e) { /* ignora */ } return r; };
    f._p359 = true; engine._construirParede = f;
  }

  /* ═════════════ 2. ABERTURAS ═════════════ */
  const aberturas = (w) => (Array.isArray(w && w.aberturas359) ? w.aberturas359 : []).filter((a) => a && +a.l > 0.005 && +a.h > 0.005);
  function instalarVaos() {
    const V = window.VaosSobrepostos341; if (!V || !V.extras) return false; if (V._ab359) return true; V._ab359 = true;
    const x0 = V.extras;
    V.extras = function (m, w) {
      const r = x0.apply(this, arguments), ab = aberturas(w); if (!ab.length) return r;
      const out = (r || []).slice();
      ab.forEach((a, i) => { const l = +a.l, y0 = Math.max(0, num(a.y, 1)), y1 = y0 + +a.h, tc = num(a.t, 0.5);
        out.push({ kind: 'porta', tc, y0, y1, largura: l, ab359: true, el: { id: w.id + '__ab359_' + i, ab359: true, aberta: false, parentWallId: w.id, posAoLongoDaParede: tc, largura: l, alturaPeitoril: y0 + (+w.elevacaoBase || 0), elevacaoBase: 0, altura: +a.h } }); });
      return out;
    };
    return true;
  }

  /* ═════════════ 3. FACE A/B NO 3D ═════════════ */
  const ligadoAB = () => { try { return !!(window.MapConfig && MapConfig._cache && MapConfig._cache.facesAB3D359); } catch (e) { return false; } };
  const texLetra = {};
  function tex(T, letra, cor) {
    const k = letra; if (texLetra[k]) return texLetra[k];
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'); g.clearRect(0, 0, 128, 128);
    g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(64, 64, 58, 0, Math.PI * 2); g.fill();
    g.lineWidth = 8; g.strokeStyle = '#' + cor.toString(16).padStart(6, '0'); g.beginPath(); g.arc(64, 64, 54, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#' + cor.toString(16).padStart(6, '0'); g.font = 'bold 84px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(letra, 64, 70);
    const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; texLetra[k] = t; return t;
  }
  let grupoAB = null, tAB = 0;
  function limparAB() { if (grupoAB) { if (grupoAB.parent) grupoAB.parent.remove(grupoAB); grupoAB.traverse((o) => { if (o.isMesh && o.geometry && !o.geometry.userData.ab359Compart) o.geometry.dispose(); }); grupoAB = null; } }
  let geoPlaca = null, geoFaixa = null;
  function desenharAB(view) {
    const E = view && view._engine; if (!E || !E.scene || !E.THREE) return;
    if (!ligadoAB()) { limparAB(); return; }
    const ag = performance.now(); if (grupoAB && ag - tAB < 1000) return; tAB = ag;
    const T = E.THREE, cam = view._camera, md = E.mapData || {}, aP = md.alturaPiso || 2.8; limparAB();
    grupoAB = new T.Group(); grupoAB.name = 'facesAB359'; grupoAB.userData.semPick = true; grupoAB.userData.semAssar = true;
    if (!geoPlaca) { geoPlaca = new T.PlaneGeometry(0.42, 0.42); geoPlaca.userData.ab359Compart = true; geoFaixa = new T.PlaneGeometry(1, 0.06); geoFaixa.userData.ab359Compart = true; }
    const mats = { A: { p: new T.MeshBasicMaterial({ map: tex(T, 'A', COR_A), transparent: true, depthWrite: false }), f: new T.MeshBasicMaterial({ color: COR_A }) }, B: { p: new T.MeshBasicMaterial({ map: tex(T, 'B', COR_B), transparent: true, depthWrite: false }), f: new T.MeshBasicMaterial({ color: COR_B }) } };
    let n = 0;
    (md.walls || []).forEach((w) => {
      if (n > 400 || !w || w.visibility === false || w.divisoria) return; const dx = w.x2 - w.x1, dz = w.y2 - w.y1, L = Math.hypot(dx, dz); if (L < 0.05) return;
      const cx = (w.x1 + w.x2) / 2, cz = (w.y1 + w.y2) / 2; if (cam && Math.hypot(cx - cam.x, cz - cam.z) > 25 + L / 2) return;
      const ux = dx / L, uz = dz / L, nAx = uz, nAz = -ux, e = Math.max(0.005, +w.espessura || 0.12) / 2 + 0.004;
      const base = (w.piso || 0) * aP + (+w.elevacaoBase || 0), h = +w.height || 2.6, hFim = inclinada(w) ? Math.max(0, +w.alturaFim359) : h, hMeio = Math.min(h, hFim) / 2;
      const rot = Math.atan2(nAx, nAz);
      [['A', 1], ['B', -1]].forEach(([k, s]) => {
        const px = cx + s * nAx * e, pz = cz + s * nAz * e, ry = s > 0 ? rot : rot + Math.PI;
        if (hMeio > 0.3) { const p = new T.Mesh(geoPlaca, mats[k].p); p.position.set(px, base + Math.min(1.6, Math.max(0.3, hMeio)), pz); p.rotation.y = ry; p.renderOrder = 5; grupoAB.add(p); }
        const f = new T.Mesh(geoFaixa, mats[k].f); f.scale.x = Math.max(0.05, L - 0.04); f.position.set(px, base + 0.04, pz); f.rotation.y = ry; grupoAB.add(f);
      });
      n++;
    });
    E.scene.add(grupoAB);
  }
  /* opção nas Configurações 3D */
  function opcaoAB() {
    document.querySelectorAll('.mapconfig-sheet:not(.mapconfig-sheet--2d)').forEach((sh) => {
      if (sh.closest('.docapp-root') || sh.querySelector('#mc-ab359')) return;
      const d = document.createElement('div'); d.className = 'mapconfig-section'; d.id = 'mc-ab359';
      d.innerHTML = '<h4>🅰️🅱️ Face A e face B das paredes</h4><label class="check-opt" style="display:flex;gap:8px;align-items:flex-start"><input type="checkbox" id="mc-ab359-on"' + (ligadoAB() ? ' checked' : '') + '><span><span class="t">Mostrar a face A e a face B no 3D</span><span class="d" style="display:block;opacity:.75;font-size:11.5px">Como "Mostrar face A e face B na grade" do 2D: em cada parede perto da câmera, uma faixa no pé da face e a letra no meio — A azul-ciano (à esquerda de quem vai da ponta 1 para a ponta 2), B laranja. Só desenho (não entra no clique nem na colisão).</span></span></label>';
      const secs = sh.querySelectorAll('.mapconfig-section'); const ref = secs[3] || secs[secs.length - 1]; if (ref) ref.parentNode.insertBefore(d, ref.nextSibling); else sh.appendChild(d);
      d.querySelector('input').addEventListener('change', (e) => { try { MapConfig.set({ facesAB3D359: !!e.target.checked }); } catch (er) { /* ignora */ } tAB = 0; });
    });
  }

  /* ═════════════ 4. JANELA DA PAREDE: altura no fim + aberturas ═════════════ */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  /* [361ª] "Os campos devem ser com vírgula (','), não com o ponto ('.')." */
  const fmt = (v) => String(window.Utils && Utils.fmtExato ? Utils.fmtExato(v) : String(+(+v).toFixed(6))).replace('.', ',');
  /** [360ª] os 4 pontos da parede (vista de lado) */
  function svgPontos360(w) {
    const h = +w.height || 2.6, temFim = w.alturaFim359 != null && w.alturaFim359 !== '' && Number.isFinite(+w.alturaFim359), h1 = temFim ? +w.alturaFim359 : h, b0 = baseDe(w, 0), b1 = baseDe(w, 1);
    const ys = [b0, b1, h, h1], mn = Math.min(0, ...ys), mx = Math.max(...ys), k = 70 / Math.max(0.5, mx - mn), Y = (v) => 82 - (v - mn) * k;
    const P = [[20, Y(b0)], [180, Y(b1)], [180, Y(h1)], [20, Y(h)]];
    return '<svg viewBox="0 0 200 92" width="200" height="92" style="display:block;margin:2px auto 6px;background:rgba(127,127,127,.08);border-radius:6px"><line x1="10" x2="190" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="currentColor" stroke-opacity=".35" stroke-dasharray="3 3"/>'
      + '<polygon points="' + P.map((p) => p.join(',')).join(' ') + '" fill="rgba(148,163,184,.35)" stroke="currentColor" stroke-opacity=".8"/>'
      + P.map((p, i) => '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="3.5" fill="' + ['#22c55e', '#22c55e', '#f59e0b', '#f59e0b'][i] + '"/>').join('')
      + '<text x="22" y="90" font-size="8" fill="currentColor">ponta 1</text><text x="150" y="90" font-size="8" fill="currentColor">ponta 2</text></svg>';
  }
  function painel() {
    [window.MapView, window.View3D].forEach((M) => {
      const pn = M && M._wallPanelEl; if (!pn || !pn.isConnected || !M._map) return;
      const w = (M._map.walls || []).find((x) => String(x.id) === pn.dataset.entityId); if (!w || w.divisoria) return;
      const ab = Array.isArray(w.aberturas359) ? w.aberturas359 : [], assin = [w.id, w.alturaFim359 == null ? '' : w.alturaFim359, JSON.stringify(ab), baseDe(w, 0), baseDe(w, 1), w.height].join('|');
      /* [361ª] CORRIGIDO — pedido: "ao apontar para uma parede e adicionar uma abertura, na janela de propriedades, a abertura apareceu na parede,
         porém só apareceu os campos da abertura depois de fechar e abrir a janela [...]. Ao excluir a abertura [...] tive de fechar e abrir a janela
         de propriedades da parede para que os campos sumissem." CAUSA: esta seção não se refaz enquanto o foco estiver DENTRO dela (para não
         atrapalhar quem digita) — mas o botão clicado (➕ Abertura / ✕) fica com o foco, então ela nunca se refazia até a janela ser reaberta.
         Agora só um CAMPO em edição segura a seção; depois de refeita, o foco volta ao botão equivalente. */
      let box = pn.querySelector('.par359'); if (box && box.dataset.assin === assin) return;
      { const ed361 = box && box.querySelector('.pp361'); if (ed361 && ed361._drag) return; }   /* [361ª] arrastando um vértice/abertura no editor do perfil */
      const ae361 = document.activeElement, emCampo361 = !!(box && ae361 && box.contains(ae361) && /^(INPUT|TEXTAREA|SELECT)$/.test(ae361.tagName));
      if (emCampo361) { try { if (window.StepRecorder && StepRecorder.ativo && StepRecorder.ativo() && box.dataset.esp361 !== assin) { box.dataset.esp361 = assin; StepRecorder.diag('painel-parede', { parede: String(w.id).slice(0, 40), secao: 'par359', motivo: 'campo em edição — a seção se refaz ao sair do campo', campo: ae361.className || ae361.dataset.k || ae361.tagName }); } } catch (e) { /* ignora */ } return; }
      const focoBtn361 = box && ae361 && box.contains(ae361) ? (ae361.classList.contains('par359-add') ? '.par359-add' : ae361.hasAttribute('data-rm') ? '.par359-add' : null) : null;
      const nAntes361 = box ? box.querySelectorAll('.par359-ab').length : -1;
      if (box) box.remove();
      const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1), h = +w.height || 2.6;
      box = document.createElement('div'); box.className = 'map-panel-section par359'; box.dataset.assin = assin; box.style.cssText = 'margin:6px 0 0';
      box.innerHTML = '<div class="map-panel-section-title">📐 Topo inclinado e base das pontas (os 4 pontos)</div>'
        + '<label class="map-panel-field" title="A Altura (acima) vale na ponta 1; esta, na ponta 2. Vazio = topo reto. 0 = triângulo retângulo (útil para a parede da empena, até o telhado)."><span>Altura no fim, ponta 2 (m) <small style="opacity:.7">(vazio = reto)</small></span><input type="text" inputmode="decimal" class="par359-fim" value="' + (w.alturaFim359 == null || w.alturaFim359 === '' ? '' : fmt(+w.alturaFim359)) + '" placeholder="' + fmt(h) + '"></label>'
        + '<div style="display:flex;gap:4px;flex-wrap:wrap;margin:2px 0 4px"><button type="button" class="btn secondary sm" data-fim="reto" title="Topo reto (as duas pontas com a Altura)">▭ Reto</button><button type="button" class="btn secondary sm" data-fim="tri" title="Ponta 2 com 0 m: a parede vira um triângulo retângulo">◺ Triângulo (fim = 0)</button><button type="button" class="btn secondary sm" data-fim="inv" title="Troca as duas alturas (o lado alto passa para a outra ponta)">⇄ Inverter</button></div>'
        + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin:2px 0" title="Base de cada ponta, a partir da base da parede (negativo = desce). Com a base da ponta 2 descendo e a altura no fim acompanhando, a parede vira um paralelogramo (descendo uma ladeira)."><label class="map-panel-field" style="margin:0"><span>Base na ponta 1 (m)</span><input type="text" inputmode="decimal" class="par360-b0" value="' + esc(fmt(baseDe(w, 0))) + '"></label><label class="map-panel-field" style="margin:0"><span>Base na ponta 2 (m)</span><input type="text" inputmode="decimal" class="par360-b1" value="' + esc(fmt(baseDe(w, 1))) + '"></label></div>'
        + '<div style="display:flex;gap:4px;flex-wrap:wrap;margin:0 0 4px"><button type="button" class="btn secondary sm" data-lad360 title="Ladeira: a altura no fim acompanha a base da ponta 2 (a parede mantém a mesma altura nas duas pontas, como um paralelogramo)">⬊ Ladeira (paralelogramo)</button><button type="button" class="btn secondary sm" data-bz360 title="Bases das duas pontas de volta a 0">▭ Base reta</button></div>'
        + (window.ParedePerfil361 ? ParedePerfil361.html(w, false) : svgPontos360(w))   /* [361ª] editor do perfil (vértices e aberturas arrastáveis) */
        + '<div class="map-panel-section-title">🕳️ Aberturas (vigas, eletrodutos, calhas)</div>'
        + (ab.length ? ab.map((a, i) => '<div class="par359-ab" data-i="' + i + '" style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr auto;gap:3px;align-items:end;margin:2px 0">'
          + ['t', 'y', 'l', 'h'].map((k) => '<label style="display:flex;flex-direction:column;font-size:11px"><span>' + { t: 'Centro (m)', y: 'Base (m)', l: 'Largura', h: 'Altura' }[k] + '</span><input type="text" inputmode="decimal" data-k="' + k + '" value="' + esc(fmt(+a[k] || 0)) + '"></label>').join('')
          + '<button type="button" class="btn secondary sm" data-rm title="Tirar esta abertura">✕</button></div>').join('') : '<div style="font-size:11.5px;opacity:.75">Sem aberturas (a parede continua uma caixa só — o mais leve).</div>')
        + '<button type="button" class="btn secondary sm par359-add" style="margin-top:3px" title="Uma abertura de 20 × 20 cm no meio da parede, a 2,2 m (ajuste nos campos: centro ao longo da parede a partir da ponta 1, base, largura e altura)">➕ Abertura</button>';
      const ref = pn.querySelector('#wall-sec-mat') || pn.querySelector('.map-panel-actions');
      if (ref && ref.parentNode) ref.parentNode.insertBefore(box, ref); else pn.appendChild(box);
      try { const ed = box.querySelector('.pp361'); if (ed && window.ParedePerfil361) ParedePerfil361.ligar(ed); } catch (e) { /* ignora */ }
      if (focoBtn361) { const fb = box.querySelector(focoBtn361); if (fb) try { fb.focus({ preventScroll: true }); } catch (e) { /* ignora */ } }
      try { if (nAntes361 >= 0 && window.StepRecorder && StepRecorder.ativo && StepRecorder.ativo()) StepRecorder.diag('painel-parede', { parede: String(w.id).slice(0, 40), secao: 'par359', refeita: true, aberturasAntes: nAntes361, aberturasAgora: ab.length, tela: M === window.View3D ? '3D' : '2D' }); } catch (e) { /* ignora */ }
      box.addEventListener('pointerdown', (e) => e.stopPropagation());
      const salvar = (patch, label) => {
        const ids = w.id; [window.MapView && MapView._map, window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData].forEach((m) => { const x = m && (m.walls || []).find((q) => q.id === ids); if (x) Object.keys(patch).forEach((k) => { if (patch[k] == null) delete x[k]; else x[k] = JSON.parse(JSON.stringify(patch[k])); }); });
        try { M._saveMap && M._saveMap(label); } catch (e) { /* ignora */ } if (M === window.MapView) M._redrawDirty = true;
        try { const V = window.View3D; if (V && V._engine && V._container && V._container.isConnected && V._rebuildScene && M !== V) V._rebuildScene(); } catch (e) { /* ignora */ }
        queueMicrotask(painel);
      };
      box.querySelector('.par359-fim').addEventListener('change', (e) => { const s = String(e.target.value).replace(',', '.').trim(); if (s === '') { salvar({ alturaFim359: null }, '📐 Topo reto'); return; } const v = parseFloat(s); if (Number.isFinite(v)) salvar({ alturaFim359: Math.max(0, +v.toFixed(6)) }, '📐 Topo inclinado'); });
      box.querySelectorAll('[data-fim]').forEach((b) => b.addEventListener('click', () => { const k = b.dataset.fim; if (k === 'reto') salvar({ alturaFim359: null }, '📐 Topo reto'); else if (k === 'tri') salvar({ alturaFim359: 0 }, '📐 Parede triangular'); else { const fim = inclinada(w) ? +w.alturaFim359 : h; salvar({ height: fim > 0 ? fim : h, alturaFim359: fim > 0 ? h : 0 }, '📐 Inverter o topo'); } }));
      [['par360-b0', 'baseIni360'], ['par360-b1', 'baseFim360']].forEach(([c, k]) => box.querySelector('.' + c)?.addEventListener('change', (e) => { const s0 = String(e.target.value).replace(',', '.').trim(); const v = s0 === '' ? 0 : parseFloat(s0); if (!Number.isFinite(v)) return; salvar({ [k]: Math.abs(v) < 1e-7 ? null : +v.toFixed(6) }, '📐 Base da ponta'); }));
      box.querySelector('[data-lad360]')?.addEventListener('click', () => { const b1 = baseDe(w, 1), b0 = baseDe(w, 0); salvar({ alturaFim359: +(h + b1 - b0).toFixed(6) }, '⬊ Parede em ladeira'); });
      box.querySelector('[data-bz360]')?.addEventListener('click', () => salvar({ baseIni360: null, baseFim360: null }, '▭ Base reta'));
      /* [361ª] CORRIGIDO — "Ao mexer em um campo, por algum motivo, os outros ficam voltando aos valores padrão." CAUSA: a lista era a da hora em que
         a seção foi montada; como a seção não se refaz enquanto se digita, o 2º campo alterado gravava a lista ANTIGA (desfazendo o 1º). Agora lê a
         lista atual da parede. */
      const lista = () => (Array.isArray(w.aberturas359) ? w.aberturas359 : []).map((a) => Object.assign({}, a));
      box.querySelectorAll('.par359-ab').forEach((row) => { const i = +row.dataset.i;
        row.querySelectorAll('input[data-k]').forEach((inp) => inp.addEventListener('change', () => { const v = parseFloat(String(inp.value).replace(',', '.')); if (!Number.isFinite(v)) return; const L2 = lista(); L2[i][inp.dataset.k] = Math.max(inp.dataset.k === 't' || inp.dataset.k === 'y' ? 0 : 0.01, +v.toFixed(6)); salvar({ aberturas359: L2 }, '🕳️ Abertura da parede'); }));
        row.querySelector('[data-rm]').addEventListener('click', () => { const L2 = lista(); L2.splice(i, 1); salvar({ aberturas359: L2.length ? L2 : null }, '🕳️ Tirar abertura'); }); });
      box.querySelector('.par359-add').addEventListener('click', () => { const L2 = lista(); L2.push({ t: +(L / 2).toFixed(3), y: Math.min(2.2, Math.max(0.1, h - 0.4)), l: 0.2, h: 0.2 }); try { if (window.ParedePerfil361) { ParedePerfil361.EST.sel = L2.length - 1; } } catch (e) { /* ignora */ } salvar({ aberturas359: L2 }, '🕳️ Nova abertura na parede'); });
    });
  }

  /* ═════════════ instalação ═════════════ */
  function instalarMotor() {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype.setScene) return false; if (E.prototype._par359) return true; E.prototype._par359 = true;
    const s0 = E.prototype.setScene;
    E.prototype.setScene = function (md) {
      /* [367ª] montagem inicial (o construtor local do setScene não passa por _construirParede): mesma troca de altura do embrulho acima */
      const trocadas = []; try { ((md && md.walls) || []).forEach((w) => { if (precisaAlto(w)) { trocadas.push([w, w.height]); w.height = alturaMax(w); } }); } catch (e) { /* ignora */ }
      let r; try { r = s0.apply(this, arguments); } finally { trocadas.forEach(([w, h]) => { w.height = h; }); }
      try { embrulharConstruir(this); inclinarTodas(this); } catch (e) { console.warn('[Parede 359]', e); } return r; };
    return true;
  }
  function iniciar(n) { const a = instalarMotor(), b = instalarVaos(); if (!(a && b) && n < 120) setTimeout(() => iniciar(n + 1), 250); }
  iniciar(0);
  setInterval(() => { try { painel(); opcaoAB(); const V = window.View3D; if (V && V._engine && V._container && V._container.isConnected) { embrulharConstruir(V._engine); desenharAB(V); } else limparAB(); } catch (e) { /* ignora */ } }, 400);
  (function reg(n) { if (window.AoPainel332) AoPainel332(painel); else if (n < 80) setTimeout(() => reg(n + 1), 250); })(0);
  window.Paredes359 = { linha375, em375, extras375, temExtras375, inclinar, inclinarTodas, inclinada, aberturas, desenharAB };
})();
