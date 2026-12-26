/* js/macanetas-361.js — [361ª, lote D] MAÇANETAS: MAIS TIPOS (INCLUSIVE A ALAVANCA EM ARCO), POR LADO E POR FOLHA, ROSETAS E ESPELHOS, O OBJETO
 * "MAÇANETA" COM TODAS AS PEÇAS, E MARCOS DAS PORTAS SEM Z-FIGHTING (window.Macanetas361).
 *
 * Pedidos (verbatim):
 *  • "Sobre o objeto Porta, deve ter mais tipos de maçanetas. Faça uma pesquisa extensa sobre tipos, formatos, modelos, materiais combinados,
 *    sistemáticas de funcionamento, maçanetas simples e mais elaboradas, sistemática dos trincos, colocação na porta com a abertura e recorte que
 *    deve ser feito para colocá-la. Deve haver diversos tipos, mesmo os mais antigos. Um dos tipos novos deve ser uma alavanca curvada em arco
 *    para dentro da porta (um arco formato, olhando em uma vista de cima para baixo). Todas as peças devem estar presentes."
 *  • "Deve ser possível colocar a maçaneta em apenas um lado ou outro ou nos dois lados de cada folha de cada porta. Deve ser possível colocar
 *    tipos diferentes de maçanetas nos dois lados em cada folha em cada porta. [...] colocar uma maçaneta do tipo alavanca de um lado da folha
 *    de uma porta e, do outro lado da folha, colocar um puxador (ou deixar sem nada para uma sistemática de sistema de tranca digital, por
 *    exemplo). Tipos de espelho (ou roseta) devem ser possíveis selecionar."
 *  • "Sobre um novo objeto, maçaneta. Já tem nas portas, deve ter como objeto individual. Todas as peças devem estar presentes e ser encaixáveis e
 *    manipuláveis."
 *  • "Sobre o objeto porta 25, o marco está causando z-fighting. Ajuste os marcos de todas as portas para que não cause z-fighting."
 *
 * TIPOS NOVOS (todos a 1 m do chão, eixo a 55 mm da borda — a "máquina" de 55 mm; quadra de 8 mm; ver a nota de pesquisa 206):
 *   alavanca-arco (a pedida: o braço sai do pescoço e faz um ARCO voltando para a folha — vista de cima, a ponta fica a ~2,5 cm da face, não
 *   engancha roupa), alavanca-reta-quadrada (moderna, barra 12 × 12 mm), alavanca-retorno (ponta dobrada em L até a folha — segurança/
 *   hospitalar), alavanca-colonial (braço afinado com ponta em bola, roseta trabalhada), bola-cristal (puxador de vidro lapidado, década de 30),
 *   porcelana (bola branca com pescoço de latão, antiga), banheiro (alavanca + do lado de dentro o tranqueta/"livre-ocupado" girando e do de
 *   fora o indicador vermelho/verde), digital (fechadura eletrônica: espelho largo com teclado numérico, leitor e alavanca; do lado de dentro, a
 *   caixa das pilhas com o botão de trava), antipanico (barra horizontal de empurrar, 70% da folha — só faz sentido do lado de dentro),
 *   puxador-longo (barra tubular vertical de 1 m, portas de vidro/entrada), nenhuma (o lado fica vazio — "sem nada", como no lado de dentro de
 *   um sistema digital).
 * ROSETAS/ESPELHOS: redonda (Ø 52 × 8 mm, a de sempre), quadrada (52 × 52 mm), oval, espelho longo (50 × 210 mm, com o furo da chave), espelho
 *   estreito (30 × 180 mm, portas de perfil de alumínio), sem roseta (roseta embutida/oculta).
 * POR FOLHA E POR LADO: el.macanetas361 = [ { frente, tras, roseta }, { … folha 2 } ] — vazio = o tipo geral ("Maçaneta" de sempre).
 * MARCOS SEM Z-FIGHTING: as faces do marco que coincidiam com as da parede (Porta 25: a bandeira de veneziana e o trecho da parede por cima; e
 *   outras peças coincidentes nas Portas 19, 21, Divisórias 13 e 14) brigavam no depth buffer. Cada peça das portas (não a folha que se mexe)
 *   ganha um pequeno deslocamento de profundidade (polygonOffset), diferente para peças vizinhas — o marco sempre ganha da parede e as peças
 *   coincidentes entre si deixam de piscar. Nada muda de lugar.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TIPOS = [['modelo', 'Do modelo'], ['nenhuma', 'Nenhuma (lado vazio)'], ['alavanca', 'Alavanca reta com roseta'], ['alavanca-arco', 'Alavanca em arco (curva para a folha)'], ['alavanca-arco-suave', 'Alavanca em arco suave (menos curvada)'], ['alavanca-reta-quadrada', 'Alavanca quadrada moderna'], ['alavanca-retorno', 'Alavanca com retorno (ponta dobrada)'], ['alavanca-colonial', 'Alavanca colonial (ponta em bola)'],
    ['espelho', 'Alavanca com espelho e chave'], ['bola', 'Bola (knob) metálica'], ['bola-cristal', 'Bola de cristal (antiga)'], ['porcelana', 'Bola de porcelana (antiga)'], ['cilindrica', 'Cilíndrica (tubular de botão)'], ['banheiro', 'Banheiro (livre/ocupado)'], ['digital', 'Fechadura digital (teclado)'],
    ['puxador', 'Puxador barra 30 cm'], ['puxador-longo', 'Puxador tubular 1 m'], ['alca', 'Puxador alça'], ['concha', 'Puxador concha (embutir)'], ['antipanico', 'Barra antipânico (empurrar)']];
  const ROSETAS = [['redonda', 'Redonda Ø 52 mm'], ['quadrada', 'Quadrada 52 × 52 mm'], ['oval', 'Oval'], ['espelho-longo', 'Espelho longo 50 × 210 mm (com chave)'], ['espelho-estreito', 'Espelho estreito 30 × 180 mm'], ['sem', 'Sem roseta (oculta)']];
  const NOVOS = new Set(['alavanca-arco', 'alavanca-arco-suave', 'alavanca-reta-quadrada', 'alavanca-retorno', 'alavanca-colonial', 'bola-cristal', 'porcelana', 'banheiro', 'digital', 'antipanico', 'puxador-longo']);

  /* ═════════════ peças ═════════════ */
  function roseta(T, add, kind, c) {
    const { xH, yH, Z, mat, escuro } = c;
    if (kind === 'sem') return;
    if (kind === 'quadrada') { add(new T.BoxGeometry(0.052, 0.052, 0.008), mat, xH, yH, Z(0.004)); return; }
    if (kind === 'oval') { const k = add(new T.CylinderGeometry(0.024, 0.024, 0.008, 24), mat, xH, yH, Z(0.004), Math.PI / 2); k.scale.set(1, 1, 1.6); return; }
    if (kind === 'espelho-longo' || kind === 'espelho-estreito') { const w = kind === 'espelho-longo' ? 0.05 : 0.03, h = kind === 'espelho-longo' ? 0.21 : 0.18; add(new T.BoxGeometry(w, h, 0.006), mat, xH, yH - 0.06, Z(0.003)); add(new T.BoxGeometry(0.008, 0.02, 0.002), escuro, xH, yH - 0.13, Z(0.0065)); add(new T.CylinderGeometry(0.006, 0.006, 0.003, 10), escuro, xH, yH - 0.117, Z(0.0065), Math.PI / 2); return; }
    add(new T.CylinderGeometry(0.026, 0.026, 0.008, 20), mat, xH, yH, Z(0.004), Math.PI / 2);
  }
  const pescoco = (T, add, c, r, L) => add(new T.CylinderGeometry(r || 0.009, r || 0.009, L || 0.05, 12), c.mat, c.xH, c.yH, c.Z((L || 0.05) / 2 + 0.005), Math.PI / 2);
  function tubo(T, add, pts, r, mat) { const curva = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2]))); return add(new T.TubeGeometry(curva, 28, r, 10, false), mat, 0, 0, 0); }
  /** monta os tipos novos; devolve true se montou */
  function montar(T, add, tipo, c) {
    if (!NOVOS.has(tipo)) return false;
    const { xH, yH, Z, sz, hinge, mat, escuro } = c, ros = c.roseta || 'redonda';
    if (tipo === 'antipanico') { if (sz > 0) return true; const L = 0.62; add(new T.BoxGeometry(L, 0.06, 0.035), mat, xH + hinge * (L / 2 - 0.05), yH - 0.02, Z(0.07)); [-1, 1].forEach((k) => add(new T.BoxGeometry(0.05, 0.08, 0.06), escuro, xH + hinge * (L / 2 - 0.05) + k * (L / 2 - 0.025), yH - 0.02, Z(0.03))); return true; }
    if (tipo === 'puxador-longo') { add(new T.CylinderGeometry(0.016, 0.016, 1.0, 16), mat, xH + hinge * 0.02, yH + 0.05, Z(0.065)); [0.42, -0.32].forEach((dy) => add(new T.CylinderGeometry(0.009, 0.009, 0.065, 10), mat, xH + hinge * 0.02, yH + 0.05 + dy, Z(0.0325), Math.PI / 2)); return true; }
    if (tipo === 'digital') {
      if (sz > 0) { add(new T.BoxGeometry(0.07, 0.30, 0.024), escuro, xH, yH + 0.05, Z(0.012)); add(new T.BoxGeometry(0.05, 0.1, 0.002), new T.MeshStandardMaterial({ color: 0x0b1220, emissive: 0x1d4ed8, emissiveIntensity: 0.35, roughness: 0.3 }), xH, yH + 0.12, Z(0.0245)); for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) add(new T.BoxGeometry(0.011, 0.011, 0.002), new T.MeshBasicMaterial({ color: 0x93c5fd }), xH + (k - 1) * 0.015, yH + 0.155 - r * 0.018, Z(0.026)); add(new T.CylinderGeometry(0.012, 0.012, 0.002, 18), new T.MeshBasicMaterial({ color: 0x334155 }), xH, yH - 0.06, Z(0.025), Math.PI / 2); }
      else { add(new T.BoxGeometry(0.075, 0.28, 0.035), escuro, xH, yH + 0.04, Z(0.0175)); add(new T.BoxGeometry(0.024, 0.008, 0.012), mat, xH, yH + 0.12, Z(0.04)); }
      pescoco(T, add, c, 0.009, 0.05); add(new T.BoxGeometry(0.12, 0.018, 0.016), mat, xH + hinge * 0.055, yH, Z(0.058)); return true;
    }
    if (tipo === 'bola-cristal') { roseta(T, add, ros === 'redonda' ? 'redonda' : ros, c); pescoco(T, add, c, 0.008, 0.035); const k = add(new T.OctahedronGeometry(0.03, 1), new T.MeshStandardMaterial({ color: 0xe6f6ff, transparent: true, opacity: 0.7, roughness: 0.05, metalness: 0.1, flatShading: true }), xH, yH, Z(0.07)); k.scale.set(1, 1, 0.8); return true; }
    if (tipo === 'porcelana') { const lat = new T.MeshStandardMaterial({ color: 0xb08d3c, roughness: 0.35, metalness: 0.8 }); add(new T.CylinderGeometry(0.03, 0.03, 0.008, 24), lat, xH, yH, Z(0.004), Math.PI / 2); add(new T.CylinderGeometry(0.009, 0.012, 0.035, 12), lat, xH, yH, Z(0.025), Math.PI / 2); add(new T.SphereGeometry(0.028, 20, 14), new T.MeshStandardMaterial({ color: 0xf8f6f0, roughness: 0.15, metalness: 0 }), xH, yH, Z(0.066)); return true; }
    roseta(T, add, tipo === 'alavanca-colonial' && ros === 'redonda' ? 'oval' : ros, c);
    if (tipo === 'banheiro') {
      pescoco(T, add, c); add(new T.BoxGeometry(0.12, 0.018, 0.014), mat, xH + hinge * 0.055, yH, Z(0.058));
      if (sz < 0) { add(new T.CylinderGeometry(0.014, 0.014, 0.006, 16), mat, xH, yH - 0.08, Z(0.007), Math.PI / 2); add(new T.BoxGeometry(0.026, 0.006, 0.012), mat, xH, yH - 0.08, Z(0.014)); }   /* tranqueta (dentro) */
      else { add(new T.CylinderGeometry(0.014, 0.014, 0.004, 16), mat, xH, yH - 0.08, Z(0.006), Math.PI / 2); add(new T.BoxGeometry(0.014, 0.006, 0.001), new T.MeshBasicMaterial({ color: (c.el && c.el.trancada361) ? 0xdc2626 : 0x16a34a }), xH, yH - 0.08, Z(0.0085)); }   /* indicador (fora) */
      return true;
    }
    pescoco(T, add, c);
    const z0 = 0.058;
    if (tipo === 'alavanca-arco' || tipo === 'alavanca-arco-suave') {
      /* o braço sai do pescoço e faz um arco que volta para a folha (vista de cima): ponta a ~2,5 cm da face (a suave: ~4,2 cm).
       * [363ª D] "a maçaneta curva deve ter um melhor acabamento na parte de contato da parte curva com o eixo de giro. Faça uma versão menos
       * curvada, além da atual refeita." — agora há um cubo (bucha) no fim do pescoço, o braço nasce DE DENTRO dele, num ombro que engrossa
       * (8,5 → 10,5 mm) e afina até a ponta; o começo e a ponta do tubo são fechados por esferas (antes o tubo era aberto e encostava de lado no
       * pescoço). */
      const sv = tipo === 'alavanca-arco-suave';
      const P5 = sv ? [[0, 0, z0 - 0.004], [hinge * 0.045, 0, z0 + 0.004], [hinge * 0.09, 0, z0 + 0.002], [hinge * 0.122, 0, z0 - 0.008], [hinge * 0.135, 0, z0 - 0.016]]
        : [[0, 0, z0 - 0.004], [hinge * 0.04, 0, z0 + 0.008], [hinge * 0.085, 0, z0 + 0.004], [hinge * 0.115, 0, z0 - 0.016], [hinge * 0.128, 0, z0 - 0.032]];
      const pts = P5.map(([x, y, z]) => [xH + x, yH + y, Z(z)]);
      add(new T.CylinderGeometry(0.0125, 0.011, 0.016, 18), mat, xH, yH, Z(z0 - 0.004), Math.PI / 2);   /* bucha no fim do pescoço */
      add(new T.SphereGeometry(0.0125, 16, 10), mat, xH, yH, Z(z0 + 0.003));                            /* ombro arredondado: o arco nasce daqui */
      const curva = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2]))), N = 32, RAD = 10, tb = new T.TubeGeometry(curva, N, 0.0085, RAD, false);
      const pa = tb.attributes.position; for (let i = 0; i <= N; i++) { const t = i / N, k = t < 0.25 ? 1.22 - 0.88 * t : 1 - 0.12 * (t - 0.25) / 0.75; const cen = curva.getPointAt(t); for (let j = 0; j <= RAD; j++) { const vi = i * (RAD + 1) + j; pa.setXYZ(vi, cen.x + (pa.getX(vi) - cen.x) * k, cen.y + (pa.getY(vi) - cen.y) * k, cen.z + (pa.getZ(vi) - cen.z) * k); } }
      pa.needsUpdate = true; tb.computeVertexNormals(); add(tb, mat, 0, 0, 0);
      add(new T.SphereGeometry(0.0085 * 0.88, 12, 8), mat, pts[4][0], pts[4][1], pts[4][2]); return true;
    }
    if (tipo === 'alavanca-reta-quadrada') { add(new T.BoxGeometry(0.014, 0.014, 0.05), mat, xH, yH, Z(0.03)); add(new T.BoxGeometry(0.13, 0.014, 0.014), mat, xH + hinge * 0.058, yH, Z(0.058)); return true; }
    if (tipo === 'alavanca-retorno') { add(new T.BoxGeometry(0.12, 0.018, 0.014), mat, xH + hinge * 0.055, yH, Z(z0)); add(new T.BoxGeometry(0.016, 0.018, 0.04), mat, xH + hinge * 0.112, yH, Z(z0 - 0.02)); return true; }
    if (tipo === 'alavanca-colonial') {
      const pts = [[0, 0, z0], [hinge * 0.05, -0.004, z0 + 0.002], [hinge * 0.1, -0.012, z0], [hinge * 0.125, -0.016, z0 - 0.004]].map(([x, y, z]) => [xH + x, yH + y, Z(z)]);
      tubo(T, add, pts, 0.0075, mat); add(new T.SphereGeometry(0.012, 14, 10), mat, pts[3][0], pts[3][1], pts[3][2]); add(new T.TorusGeometry(0.02, 0.003, 8, 20), mat, xH, yH, Z(0.009)); return true;
    }
    return false;
  }

  /* ═════════════ marcos sem z-fighting (polygonOffset nas peças fixas das portas) ═════════════ */
  const CACHE = new Map();
  function comOffset(mt, nivel) { if (!mt || mt.polygonOffset) return mt; const k = mt.uuid + ':' + nivel; let m = CACHE.get(k); if (!m) { m = mt.clone(); m.polygonOffset = true; m.polygonOffsetFactor = -nivel; m.polygonOffsetUnits = -2 * nivel; if (mt.userData) m.userData = Object.assign({}, mt.userData); CACHE.set(k, m); if (CACHE.size > 4000) CACHE.clear(); } return m; }
  function semZFighting(engine, el, novos) {
    if (engine.mode === 'wireframe') return; const rt = engine._doorRuntime && engine._doorRuntime.get(el.id), folhas = new Set();
    [rt && rt.leafMesh, rt && rt.folha2 && (rt.folha2.mesh || rt.folha2), rt && rt.folha2_265 && rt.folha2_265.mesh].forEach((f) => { if (f && f.traverse) f.traverse((x) => folhas.add(x)); });
    let i = 0;
    novos.forEach((n) => n.traverse((m) => { if (!m.isMesh || folhas.has(m) || m.userData.mac334) return; const mt = m.material; if (!mt || Array.isArray(mt) || (mt.transparent && mt.opacity < 0.95)) return; m.material = comOffset(mt, 1 + (i++ % 3)); }));
  }
  (function gancho(n) {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype._buildDoorOrWindowMesh) { if (n < 200) setTimeout(() => gancho(n + 1), 250); return; } if (E.prototype._mac361) return; E.prototype._mac361 = true;
    const b0 = E.prototype._buildDoorOrWindowMesh;
    E.prototype._buildDoorOrWindowMesh = function (el, kind) {
      if (kind !== 'porta' || !el || !this._group) return b0.apply(this, arguments);
      const antes = this._group.children.length, r = b0.apply(this, arguments);
      try { semZFighting(this, el, this._group.children.slice(antes)); } catch (e) { /* ignora */ }
      return r;
    };
  })(0);

  /* ═════════════ painel: por folha e por lado ═════════════ */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function nFolhas(d) { try { const E = window.View3D && View3D._engine, rt = E && E._doorRuntime && E._doorRuntime.get(d.id); if (rt && (rt.folha2 || rt.folha2_265)) return 2; } catch (e) { /* ignora */ } return /2f|_2f|dupla|duas|2 folhas/i.test(d.tipo + ' ' + (((window.DOOR_TYPES || {})[d.tipo] || {}).label || '')) ? 2 : 1; }
  function copias(id) { const out = new Set(); [window.MapView && MapView._map, window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData].forEach((m) => { const d = m && (m.portas || []).find((x) => x && x.id === id); if (d) out.add(d); }); return [...out]; }
  function painel() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="porta"]').forEach((pn) => {
      if (!pn.isConnected) return; const ctx = pn._ctxHist || (pn.classList.contains('v3d-abertura-props') && window.View3D) || window.MapView; if (!ctx || !ctx._map) return;
      const d = (ctx._map.portas || []).find((x) => x && String(x.id) === pn.dataset.entityId); if (!d || d.tipo === 'grade_dupla') return;
      const nf = nFolhas(d), assin = JSON.stringify([d.id, d.fechaduras375 || 0, d.macanetas361 || [], d.roseta361 || '', nf, d.trancada361 || 0]); let box = pn.querySelector('.mac361');
      if (box && box.dataset.assin === assin) return; if (box && box.contains(document.activeElement) && document.activeElement.tagName === 'SELECT') return;
      const ref = pn.querySelector('.mg334'); if (!ref) return;
      if (box) box.remove(); box = document.createElement('div'); box.className = 'map-panel-section mac361'; box.dataset.assin = assin; box.style.margin = '4px 0 0';
      const op = (lst, v) => lst.map(([k, t]) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + esc(t) + '</option>').join('');
      const L = Array.isArray(d.macanetas361) ? d.macanetas361 : [];
      let h = '<details' + (L.some((x) => x && (x.frente || x.tras || x.roseta)) || (d.fechaduras375 || []).some(Boolean) || d.roseta361 ? ' open' : '') + '><summary style="cursor:pointer;font-size:12.5px;font-weight:600">🔩 Fechadura e maçaneta por folha</summary><div style="font-size:11px;opacity:.75;margin:2px 0">Vazio = a "Maçaneta" acima. "Nenhuma" deixa o lado vazio (ex.: lado de dentro de uma fechadura digital).</div>';
      for (let i = 0; i < nf; i++) { const c = L[i] || {}; h += '<div style="border-top:1px dashed rgba(148,163,184,.3);padding:3px 0">' + (nf > 1 ? '<b style="font-size:12px">Folha ' + (i + 1) + '</b>' : '')
        + (window.FechaduraFolha375 ? '<label class="map-panel-field" title="Cada folha tem a sua fechadura: com maçaneta, só o trinco, só o espelho, só a abertura que sobra quando a fechadura é retirada, ou nada"><span>Fechadura desta folha</span><select data-f375="' + i + '">' + op(FechaduraFolha375.MODOS, FechaduraFolha375.modo(d, i)) + '</select></label>' : '')   /* [375ª F] */
        + '<label class="map-panel-field"><span>Lado da frente</span><select data-m361="' + i + ':frente"><option value="">(a geral)</option>' + op(TIPOS.filter(([k]) => k !== 'modelo'), c.frente || '') + '</select></label>'
        + '<label class="map-panel-field"><span>Lado de trás</span><select data-m361="' + i + ':tras"><option value="">(a geral)</option>' + op(TIPOS.filter(([k]) => k !== 'modelo'), c.tras || '') + '</select></label>'
        + '<label class="map-panel-field"><span>Roseta / espelho</span><select data-m361="' + i + ':roseta"><option value="">(redonda)</option>' + op(ROSETAS, c.roseta || '') + '</select></label></div>'; }
      if ((L.some((x) => x && (x.frente === 'banheiro' || x.tras === 'banheiro'))) || d.macaneta334 === 'banheiro') h += '<label class="map-panel-field"><span>Banheiro: ocupado (vermelho)</span><input type="checkbox" data-m361t' + (d.trancada361 ? ' checked' : '') + '></label>';
      box.innerHTML = h + '</details>';
      ref.insertAdjacentElement('afterend', box);
      ['pointerdown', 'mousedown'].forEach((t) => box.addEventListener(t, (e) => e.stopPropagation()));
      const salvar = (patch, rot) => { copias(d.id).concat([d]).forEach((x) => Object.keys(patch).forEach((k) => { if (patch[k] == null) delete x[k]; else x[k] = JSON.parse(JSON.stringify(patch[k])); })); try { ctx._saveMap && ctx._saveMap(rot); } catch (e) { /* ignora */ } try { const E = window.View3D && View3D._engine; const de = E && ((E.mapData && E.mapData.portas) || []).find((x) => x.id === d.id); if (de && E.rebuildAberturaIncremental) E.rebuildAberturaIncremental('porta', de, [de.parentWallId]); } catch (e) { /* ignora */ } if (window.MapView) MapView._redrawDirty = true; };
      box.addEventListener('change', (e) => {
        const t = e.target;
        if (t.hasAttribute('data-m361t')) { salvar({ trancada361: t.checked || null }, '🚻 Livre/ocupado'); return; }
        if (t.dataset.f375) { const l = [0, 1].map((i) => (d.fechaduras375 || [])[i] || ''); l[+t.dataset.f375] = t.value; salvar({ fechaduras375: l.some(Boolean) ? l : null }, '🔩 Fechadura da folha'); return; }
        const k = t.dataset.m361; if (!k) return; const [i, campo] = k.split(':'), lst = (Array.isArray(d.macanetas361) ? d.macanetas361 : []).map((x) => Object.assign({}, x || {}));
        while (lst.length <= +i) lst.push({}); if (t.value) lst[+i][campo] = t.value; else delete lst[+i][campo];
        const vazio = lst.every((x) => !Object.keys(x).length); salvar({ macanetas361: vazio ? null : lst }, '🔩 Maçaneta por lado');
      });
    });
  }
  setInterval(() => { try { painel(); } catch (e) { /* ignora */ } }, 500); (function reg(n) { if (window.AoPainel332) AoPainel332(painel); else if (n < 80) setTimeout(() => reg(n + 1), 250); })(0);
  /* a lista geral "Maçaneta" ganha os tipos novos */
  setInterval(() => { document.querySelectorAll('select.mg334-mac').forEach((sl) => { if (sl.dataset.n361) return; sl.dataset.n361 = '1'; const tem = new Set([...sl.options].map((o) => o.value)); TIPOS.forEach(([k, t]) => { if (!tem.has(k)) { const o = document.createElement('option'); o.value = k; o.textContent = t; sl.appendChild(o); } }); const d = (() => { const pn = sl.closest('[data-entity-id]'); const C = pn && (pn._ctxHist || window.MapView); return C && C._map && (C._map.portas || []).find((x) => String(x.id) === pn.dataset.entityId); })(); if (d && d.macaneta334) sl.value = d.macaneta334; }); }, 600);

  /* ═════════════ objeto do catálogo: Maçaneta (kit completo, montada ou explodida) ═════════════ */
  (function registrarObjeto(n) {
    const OD = window.ObjDet; if (!OD || !OD.registrar) { if (n < 200) setTimeout(() => registrarObjeto(n + 1), 300); return; } if (OD.REG && OD.REG.macaneta361) return;
    function build(P, c) {
      const { T, K, obj } = c, cfg = Object.assign({ tipo: 'alavanca-arco', roseta: 'redonda', explode: 0, girar: 0, cor: '#c9cdd2' }, (obj && obj.mac361) || {}), ex = Math.max(0, Math.min(1, +cfg.explode || 0)) * 0.12;
      const cor = parseInt(String(cfg.cor).replace('#', ''), 16) || 0xc9cdd2, mat = K.metal ? K.metal(cor, 0.28) : new T.MeshStandardMaterial({ color: cor, roughness: 0.28, metalness: 0.85 }), escuro = new T.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.6, metalness: 0.4 }), lat = new T.MeshStandardMaterial({ color: 0xb59a52, roughness: 0.35, metalness: 0.8 });
      /* referencial: eixo da maçaneta em x = 0, y = 0,12 (no meio do objeto), a folha (porta de 3,5 cm de espessura, só sugerida) entre z = −0,0175 e +0,0175 */
      const y0 = 0.12, e = 0.0175, P0 = (geo, m, x, y, z, rx, ry, rz) => { const k = P.add(geo, m, x, y, z, { rx: rx || 0, ry: ry || 0, rz: rz || 0 }); return (k && k.scale) ? k : { scale: { set() {} }, rotation: {}, position: { set() {} } }; };
      /* máquina (caixa da fechadura de embutir, 55 mm) + testa + lingueta + contra-testa */
      P0(new T.BoxGeometry(0.075, 0.17, 0.016), escuro, -0.02 - ex * 0.2, y0 - 0.02, 0);
      P0(new T.BoxGeometry(0.004, 0.235, 0.022), lat, -0.0595 - ex * 1.4, y0 - 0.02, 0); P0(new T.BoxGeometry(0.012, 0.016, 0.012), lat, -0.066 - ex * 1.4, y0, 0);
      P0(new T.BoxGeometry(0.003, 0.2, 0.024), lat, -0.0736 - ex * 2.4, y0 - 0.02, 0);   /* contra-testa (vai no batente) */
      /* quadra (eixo quadrado de 8 mm) atravessando */
      P0(new T.BoxGeometry(0.008, 0.008, 0.09 + ex * 2), mat, 0, y0, 0);
      /* os dois lados: roseta + maçaneta (cada lado se afasta na vista explodida) */
      const add = (geo, m, x, y, z, rx, ry, rz) => P0(geo, m, x, y, z, rx, ry, rz);
      [1, -1].forEach((sz) => { const Z = (d) => sz * (e + d + ex), cc = { xH: 0, yH: y0, Z, sz, hinge: 1, sTr: -1, mat, escuro, roseta: cfg.roseta, el: {} };
        const tipo = sz > 0 ? cfg.tipo : (cfg.tipoTras || cfg.tipo); if (!montar(T, add, tipo, cc)) { roseta(T, add, cfg.roseta, cc); pescoco(T, add, cc); add(new T.BoxGeometry(0.125, 0.018, 0.014), mat, 0.06, y0, Z(0.058)); }
        /* parafusos passantes da roseta */
        [-0.017, 0.017].forEach((dy) => add(new T.CylinderGeometry(0.0018, 0.0018, 0.012, 8), lat, 0, y0 + dy, Z(-0.004 + (cfg.explode ? 0.02 : 0)), Math.PI / 2)); });
      /* cilindro (miolo) da chave, embaixo */
      P0(new T.CylinderGeometry(0.0085, 0.0085, 0.05 + ex, 14), lat, -0.002, y0 - 0.085, 0, Math.PI / 2);
    }
    const tipoOpts = (v) => TIPOS.filter(([k]) => k !== 'modelo' && k !== 'nenhuma').map(([k, t]) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + esc(t) + '</option>').join('');
    OD.registrar('macaneta361', {
      rotulo: 'Maçaneta — kit completo (máquina 55 mm, testa, contra-testa, quadra, rosetas, maçanetas e cilindro)', padrao: 'kit', icone: '🔩', mao: true, nomeMao: 'a maçaneta',
      painelExtra: (obj) => { const c = Object.assign({ tipo: 'alavanca-arco', roseta: 'redonda', explode: 0, cor: '#c9cdd2' }, obj.mac361 || {}); return '<div class="map-panel-section"><div class="map-panel-section-title">🔩 Maçaneta</div>'
        + '<label class="map-panel-field"><span>Lado da frente</span><select id="m361-t">' + tipoOpts(c.tipo) + '</select></label>'
        + '<label class="map-panel-field"><span>Lado de trás</span><select id="m361-t2"><option value="">(igual)</option>' + tipoOpts(c.tipoTras || '') + '</select></label>'
        + '<label class="map-panel-field"><span>Roseta / espelho</span><select id="m361-r">' + ROSETAS.map(([k, t]) => '<option value="' + k + '"' + (k === c.roseta ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select></label>'
        + '<label class="map-panel-field" title="0 = montada; 100 = vista explodida (cada peça afastada no eixo de montagem)"><span>Desmontar (%)</span><input type="range" id="m361-x" min="0" max="100" step="5" value="' + Math.round((+c.explode || 0) * 100) + '" style="flex:1"></label>'
        + '<label class="map-panel-field"><span>Cor</span><input type="color" id="m361-c" value="' + esc(c.cor) + '"></label>'
        + '<div style="font-size:11px;opacity:.75">As peças se encaixam no eixo: máquina (caixa) dentro da folha, testa na borda, contra-testa no batente, a quadra atravessa as duas maçanetas, rosetas presas pelos parafusos passantes. No 3D: E pega o kit.</div></div>'; },
      wireExtra: (panel, obj, ctx, salvar) => { const up = (p) => salvar({ mac361: Object.assign({}, obj.mac361 || {}, p) }); const q = (s) => panel.querySelector(s);
        q('#m361-t')?.addEventListener('change', (e) => up({ tipo: e.target.value })); q('#m361-t2')?.addEventListener('change', (e) => up({ tipoTras: e.target.value || null })); q('#m361-r')?.addEventListener('change', (e) => up({ roseta: e.target.value }));
        q('#m361-x')?.addEventListener('change', (e) => up({ explode: (+e.target.value || 0) / 100 })); q('#m361-c')?.addEventListener('change', (e) => up({ cor: e.target.value })); },
      modelos: { kit: { rotulo: 'Maçaneta — kit completo (montada; desmonte pela janela)', info: 'Fechadura de embutir de 55 mm com as duas maçanetas, rosetas, quadra, testa, contra-testa e cilindro', w: 0.2, d: 0.22, h: 0.3, build } },
    });
  })(0);

  window.Macanetas361 = { TIPOS, ROSETAS, NOVOS, montar, roseta, semZFighting };
})();
