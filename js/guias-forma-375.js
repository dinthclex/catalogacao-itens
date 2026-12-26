/* js/guias-forma-375.js — [375ª, lote 7] LINHAS GUIA, GIRO DAS FACES E GIROS NA JANELA DE PROPRIEDADES (window.Guias375).
 *
 * Pedidos (verbatim):
 *  • "ao girar uma face, deve haver linhas guias, assim como há no objeto Pilar"; "as linhas guias devem ter uma cor diferente/visual diferente ao
 *    chegar em ângulos específicos (ângulos de snap)"; "Verifique também se não há linhas guias duplicadas. No objeto Rampa, por exemplo, a linha guia
 *    da altura, em amarelo, aparece 3 vezes"; "Ao clicar em um campo […] a linha guia correspondente deve ficar destacada, com a medida".
 *  • "Ao fechar a janela de propriedades, as linhas guias e os destaques não devem mais aparecer" e "deve ser possível desativar/ativar por objeto".
 *  • "Todos os objetos do catálogo devem ter os dois giros, inclusive, porta, janela, parede, piso, viga, pilar etc."
 *  • "Deve haver um modo de deixar os controles de giro das faces […] sem poluir a janela de propriedades."
 *
 * CAUSAS
 *  • "Aparece 3 vezes": para engrossar a linha em foco, o app desenhava 3 linhas paralelas a 6 mm uma da outra (o WebGL ignora a espessura da linha).
 *    Agora a linha em foco é UM tubo fino, com a medida escrita; as outras são uma linha só. As cotas gerais do 3D (📏) também desenhavam a mesma
 *    largura e profundidade: com as guias da peça ligadas, elas saem.
 *  • Guia que ficava depois de fechar: o laço olhava a PRIMEIRA janela de propriedades que achava na página, mesmo escondida (as janelas fechadas
 *    ficam guardadas). Agora vale só a que está visível; sem janela visível, tudo some no mesmo quadro.
 *
 * COMO FUNCIONA
 *  • guiasDe(o): um conjunto só por peça (largura, profundidade, altura; na parede: comprimento e altura; espessura quando houver campo dela),
 *    preso à peça inclinada. O campo em foco fica amarelo com a medida.
 *  • Giro das faces (📐 Faces, na janela de propriedades ou na barra flutuante): cada face tem uma alça; mire, segure e mova a mira. A guia mostra a
 *    vertical (tracejada), o arco e o ângulo; em múltiplos de 15° ela fica verde e, alinhada com a vertical do chão, fica verde com "⟂ vertical".
 *    Passo de 1°; Shift = 15°; perto da vertical, encaixa.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  if (window.Guias375) return;
  const RAD = Math.PI / 180, V3 = () => window.View3D, MV = () => window.MapView;
  const num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d), vg = (v, c) => String(+(+v).toFixed(c == null ? 2 : c)).replace('.', ',');
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TIPOS = /^(piso|teto-modular|teto-gesso|telha|patamar|rampa|forro-regua375)$/;
  const CI = 0x22d3ee, AM = 0xffd166, VD = 0x4ade80;
  const COL = { object: 'objects', wall: 'walls', porta: 'portas', janela: 'janelas' };

  /* ═════════ entidade e gravação (2D, 3D e motor) ═════════ */
  function copias(k, id) { const out = []; [V3() && V3()._map, MV() && MV()._map, V3() && V3()._engine && V3()._engine.mapData].forEach((m) => { const x = m && (m[COL[k]] || []).find((q) => String(q.id) === String(id)); if (x && out.indexOf(x) < 0) out.push(x); }); return out; }
  const achar = (k, id) => copias(k, id)[0] || null;
  const clo = (v) => (v === undefined || v === null ? null : JSON.parse(JSON.stringify(v)));
  function por(k, id, p) { copias(k, id).forEach((x) => Object.keys(p).forEach((c) => { if (p[c] == null || p[c] === 0) delete x[c]; else x[c] = clo(p[c]); })); }
  function refazer3D(k, id) {
    const V = V3(), eng = V && V._engine; if (!eng || !V._map || !V._container || !V._container.isConnected) return; const x = achar(k, id); if (!x) return;
    try { if (k === 'object') { if (!eng.rebuildObjectIncremental(x) && V._rebuildScene) V._rebuildScene(); } else if (k === 'wall') { if (V._rebuildScene) V._rebuildScene(); } else if (!(eng.rebuildAberturaIncremental && eng.rebuildAberturaIncremental(k, x)) && V._rebuildScene) V._rebuildScene(); } catch (e) { try { V._rebuildScene && V._rebuildScene(); } catch (e2) { /* ignora */ } }
  }
  function salvar(rot) { const M = MV(), V = V3(); try { if (M && M._map) { M._redrawDirty = true; if (M._saveMap) M._saveMap(rot); } if (V && V._map && !(M && M._map === V._map) && window.DB) DB.saveMap(V._map); } catch (e) { /* ignora */ } }
  /** grava campos com desfazer; atrasa a cena 3D (parede refaz tudo) enquanto se digita */
  let tR = 0;
  function gravar(k, id, patch, rot, antes) {
    const x = achar(k, id); if (!x) return; const a = antes || {}; if (!antes) Object.keys(patch).forEach((c) => { a[c] = clo(x[c]); }); const d = {}; Object.keys(patch).forEach((c) => { d[c] = clo(patch[c]); });
    if (JSON.stringify(a) === JSON.stringify(d) && !antes) return; const ap = (p) => { por(k, id, p); salvar(rot); refazer3D(k, id); sinc(); };
    por(k, id, d); salvar(rot); clearTimeout(tR); tR = setTimeout(() => refazer3D(k, id), k === 'wall' ? 120 : 40);
    try { if (window.History && History.push) History.push({ label: rot, undo: () => ap(a), redo: () => ap(d) }); } catch (e) { /* ignora */ }
    sinc();
  }

  /* ═════════ janela visível ═════════ */
  const visivel = (p) => !!(p && p.isConnected && p.style.display !== 'none' && p.getClientRects().length);
  function janela() { let r = null; document.querySelectorAll('.map2d-props-panel[data-entity-id]').forEach((p) => { if (COL[p.dataset.panelType] && visivel(p)) r = r && r.contains(document.activeElement) ? r : p; }); return r; }
  const no3D = () => { const V = V3(); return !!(V && V._engine && V._engine.scene && V._map && V._container && V._container.isConnected && (window.IndiceCena372 ? IndiceCena372.visivel3D() : V._container.getClientRects().length)); };
  const ligadas = (k, o) => (k === 'wall' ? o.guias361 !== false : o.guias362 !== false);

  /* ═════════ geometria no referencial da peça ═════════ */
  /** { P(x, y, z) → mundo, W, D, H, faces: [{ id, rot, c, n, up, L, h }] } — y = 0 na base da peça */
  function geo(k, o) {
    const V = V3(), aP = (V._map && V._map.alturaPiso) || 2.8;
    if (k === 'wall') {
      const G = ParedePerfil361.geoParede(V, o), e = G.e, h = Math.max(0.01, num(o.height, 2.6)), L = G.L, F = [['A', 'Face A', [L / 2, h / 2, e], [0, 0, 1], L], ['B', 'Face B', [L / 2, h / 2, -e], [0, 0, -1], L], ['c1', 'Ponta 1', [0, h / 2, 0], [-1, 0, 0], e * 2], ['c2', 'Ponta 2', [L, h / 2, 0], [1, 0, 0], e * 2]];
      return { P: (x, y, z) => { const q = G.P(x, y, z); return [q.x, q.y, q.z]; }, W: L, D: e * 2, H: h, parede: true, faces: F.map(([id, rot, c, n, l]) => ({ id, rot, c, n, L: l, h, g: num(o.faces375 && o.faces375[id], 0) })) };
    }
    const m = o.tipo === 'patamar' && window.Patamar282 ? Patamar282.medidas(o) : null, W = m ? m.W : num(o.largura, 1), D = m ? m.D : num(o.profundidade, 1), H = m ? m.H : Math.max(0.01, num(o.altura, o.tipo === 'rampa' ? 0.96 : 0.2));
    const a = +o.angulo || 0, ca = Math.cos(a), sa = Math.sin(a), el = +o.elevacao || 0, b = (+o.piso || 0) * aP, C = window.Chao375, L = C && C.inclinado(o) ? C.giros(o) : [];
    const P = (x, y, z) => { const X = o.x + x * ca - z * sa, Z = o.y + x * sa + z * ca; if (!L.length) return [X, b + el + y, Z]; const q = C.paraMundo(L, X, el + y, Z); return [q[0], q[1] + b, q[2]]; };
    const r = { P, W, D, H, faces: [] }, F5 = window.Faces375;
    if (F5 && F5.ehLaje(o)) {
      const esp = o.tipo === 'patamar' && window.Patamar282 ? Math.min(H, Math.max(0.03, num(Patamar282.cfg(o).espessura, 0.12))) : H, y0 = H - esp, f = o.faces375 || {}, cc = F5.centro(o);
      F5.arestas(F5.contornoDe(o), f.lados || {}).forEach((s, i) => r.faces.push({ id: 'l' + i, i, rot: 'Lado ' + (i + 1), c: [(s.a[0] + s.b[0]) / 2, y0 + esp / 2, (s.a[1] + s.b[1]) / 2], n: [s.n[0], 0, s.n[1]], L: s.L, h: esp, g: s.g, a: s.a, b: s.b }));
      [['topo', 'Topo', H], ['base', 'Base', y0]].forEach(([q, rot, y]) => { if (q === 'base' && o.tipo === 'patamar') return; [['x', D, [0, 0, 1]], ['z', W, [1, 0, 0]]].forEach(([e, ext, n]) => r.faces.push({ id: q + e, plano: q, eixo: e, rot: rot + (e === 'x' ? ' (na profundidade)' : ' (na largura)'), c: [cc[0], y, cc[1]], n, ext, L: ext, g: num(f[q] && f[q][e], 0) })); });
      r.contorno = F5.contornoDe(o); r.y0 = y0;
    }
    return r;
  }
  const verticalDe = (k, o, f) => { if (f.plano) return null; if (k === 'wall') { const i = +o.inclinacao367 || 0; return f.id === 'A' ? i : f.id === 'B' ? -i : 0; } return window.Faces375 ? Faces375.anguloVertical(o, f.i) : 0; };
  function girarFace(k, o, f, g, rot, antes) {
    g = Math.max(-60, Math.min(60, Math.round(g * 100) / 100)); const F = clo(o.faces375) || {}; if (k === 'wall') { if (g) F[f.id] = g; else delete F[f.id]; } else if (f.plano) { F[f.plano] = Object.assign({}, F[f.plano]); if (g) F[f.plano][f.eixo] = g; else delete F[f.plano][f.eixo]; if (!Object.keys(F[f.plano]).length) delete F[f.plano]; } else { F.lados = Object.assign({}, F.lados); if (g) F.lados[f.i] = g; else delete F.lados[f.i]; if (!Object.keys(F.lados).length) delete F.lados; }
    const novo = Object.keys(F).length ? F : null; if (antes === 'vivo') { por(k, o.id, { faces375: novo }); return novo; } gravar(k, o.id, { faces375: novo }, rot || '📐 Giro da face'); return novo;
  }

  /* ═════════ desenho no 3D ═════════ */
  const G = { grupo: null, chave: '', cena: null, foco: '', alcas: [], hover: null, drag: null, shift: false };
  function limpar() { if (!G.grupo) { G.chave = ''; return; } if (G.grupo.parent) G.grupo.parent.remove(G.grupo); G.grupo.traverse((x) => { if (x.geometry && !x.geometry._comum375) x.geometry.dispose(); if (x.material) { if (x.material.map) x.material.map.dispose(); x.material.dispose(); } }); G.grupo = null; G.chave = ''; G.alcas = []; G.hover = null; try { V3()._engine.requestRender && V3()._engine.requestRender(); } catch (e) { /* ignora */ } }
  const matB = (T, cor, op) => new T.MeshBasicMaterial({ color: cor, depthTest: false, depthWrite: false, transparent: true, opacity: op == null ? 1 : op });
  function linha(T, gr, a, b, cor, grossa, op) {
    const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), L = d.length(); if (L < 1e-5) return; let m;
    if (grossa) { m = new T.Mesh(new T.CylinderGeometry(grossa, grossa, L, 6, 1, true), matB(T, cor)); m.position.copy(A).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); } else m = new T.Line(new T.BufferGeometry().setFromPoints([A, B]), new T.LineBasicMaterial({ color: cor, depthTest: false, transparent: true, opacity: op || 0.85 }));
    m.renderOrder = grossa ? 1002 : 1000; m.raycast = () => {}; m.frustumCulled = false; gr.add(m);
  }
  function tracejada(T, gr, a, b, cor) { const l = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(...a), new T.Vector3(...b)]), new T.LineDashedMaterial({ color: cor, dashSize: 0.05, gapSize: 0.035, depthTest: false, transparent: true })); l.computeLineDistances(); l.renderOrder = 1001; l.raycast = () => {}; l.frustumCulled = false; gr.add(l); }
  function rotulo(T, gr, txt, p, cor, tam) {
    const cv = document.createElement('canvas'), g = cv.getContext('2d'), f = 40; g.font = 'bold ' + f + 'px system-ui,sans-serif'; const w = Math.ceil(g.measureText(txt).width) + 22; cv.width = w; cv.height = f + 18; g.font = 'bold ' + f + 'px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(10,13,17,.82)'; g.beginPath(); if (g.roundRect) g.roundRect(0, 0, w, cv.height, 12); else g.rect(0, 0, w, cv.height); g.fill(); g.fillStyle = '#' + cor.toString(16).padStart(6, '0'); g.fillText(txt, w / 2, cv.height / 2 + 2);
    const s = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(cv), depthTest: false, depthWrite: false, transparent: true })); s.position.set(...p); s.scale.set(tam * w / cv.height, tam, 1); s.renderOrder = 1005; s.raycast = () => {}; gr.add(s);
  }
  const soma = (a, b, k) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  /** qual medida o campo em foco comanda */
  function medidaDoCampo(k, id) { if (!id) return ''; if (k === 'wall') return /comp|larg/i.test(id) ? 'L' : /esp/i.test(id) ? 'P' : /alt|height|fim|b0|b1/i.test(id) ? 'H' : ''; if (/^pt-esp|^rp-t$|espess/i.test(id)) return 'E'; if (/prof|^rp-comp|^rp-lp|compri/i.test(id)) return 'P'; if (/larg|^rp-w/i.test(id)) return 'L'; if (/alt|^rp-h|desn/i.test(id)) return 'H'; return ''; }
  function cotas(T, gr, k, o, g, esc3) {
    const P = g.P, fo = medidaDoCampo(k, G.foco), of = Math.max(0.1, Math.min(0.25, Math.max(g.W, g.D) * 0.08)), tk = Math.min(0.05, of * 0.4), raio = Math.max(0.004, esc3 * 0.0035);
    const cota = (a, b, d, on, txt) => { const c = on ? AM : CI; linha(T, gr, P(...a), P(...b), c, on ? raio : 0); [a, b].forEach((q) => linha(T, gr, P(...soma(q, d, -tk)), P(...soma(q, d, tk)), c, on ? raio : 0)); if (on) rotulo(T, gr, txt, P(...soma(soma(a, [b[0] - a[0], b[1] - a[1], b[2] - a[2]], 0.5), d, 0.09 + esc3 * 0.02)), c, Math.max(0.06, esc3 * 0.035)); };
    if (g.parede) { const z = g.D / 2 + of * 0.6; cota([0, 0.01, z], [g.W, 0.01, z], [0, 0, 1], fo === 'L', 'comprimento ' + vg(g.W) + ' m'); cota([g.W + of, 0, 0], [g.W + of, num(o.alturaFim359, g.H), 0], [1, 0, 0], false, ''); cota([-of, 0, 0], [-of, g.H, 0], [-1, 0, 0], fo === 'H', 'altura ' + vg(g.H) + ' m'); if (fo === 'P') cota([-of * 0.5, 0.01, -g.D / 2], [-of * 0.5, 0.01, g.D / 2], [-1, 0, 0], true, 'espessura ' + vg(g.D * 100, 1) + ' cm'); return; }
    const w = g.W / 2, d = g.D / 2;
    cota([-w, 0.01, d + of], [w, 0.01, d + of], [0, 0, 1], fo === 'L', 'largura ' + vg(g.W) + ' m'); cota([w + of, 0.01, -d], [w + of, 0.01, d], [1, 0, 0], fo === 'P', (o.tipo === 'rampa' ? 'projeção no chão ' : 'profundidade ') + vg(g.D) + ' m');
    cota([w + of, 0, d + of], [w + of, g.H, d + of], [1, 0, 0], fo === 'H', (o.tipo === 'rampa' ? 'desnível ' : 'altura ') + vg(g.H * 100, 1) + ' cm');
    if (fo === 'E' && g.y0 != null) cota([w + of * 0.5, g.y0, d + of * 0.5], [w + of * 0.5, g.H, d + of * 0.5], [1, 0, 0], true, 'espessura ' + vg((g.H - g.y0) * 100, 1) + ' cm');
  }
  /** face em edição: contorno, vertical, arco e ângulo */
  function guiaFace(T, gr, k, o, g, f, esc3) {
    const P = g.P, vt = verticalDe(k, o, f), snapV = vt != null && Math.abs(f.g - vt) < 0.06, snap = snapV || Math.abs(f.g / 15 - Math.round(f.g / 15)) < 0.004, cor = snap ? VD : AM, raio = Math.max(0.004, esc3 * 0.0035), t = Math.tan(f.g * RAD), R = alavanca(f);
    if (f.plano) { const n = f.n, a = [f.c[0] - n[0] * f.ext / 2, f.c[1] - f.ext / 2 * t, f.c[2] - n[2] * f.ext / 2], b = [f.c[0] + n[0] * f.ext / 2, f.c[1] + f.ext / 2 * t, f.c[2] + n[2] * f.ext / 2]; linha(T, gr, P(...a), P(...b), cor, raio); tracejada(T, gr, P(...soma(f.c, n, -f.ext / 2)), P(...soma(f.c, n, f.ext / 2)), 0xe2e8f0); arco(T, gr, P, f.c, n, [0, 1, 0], f.ext * 0.3, f.g, cor); rotulo(T, gr, vg(f.g, 1) + '°' + (snap ? ' ●' : ''), P(...soma(b, [0, 1, 0], 0.1)), cor, Math.max(0.07, esc3 * 0.04)); return; }
    const u = [f.n[2], 0, -f.n[0]], h2 = f.h / 2, q = (s, y) => [f.c[0] + u[0] * s + f.n[0] * y * t, f.c[1] + y, f.c[2] + u[2] * s + f.n[2] * y * t], L2 = f.L / 2;
    [[-L2, -h2, L2, -h2], [L2, -h2, L2, h2], [L2, h2, -L2, h2], [-L2, h2, -L2, -h2]].forEach(([a, b, c, d]) => linha(T, gr, P(...q(a, b)), P(...q(c, d)), cor, raio));
    linha(T, gr, P(...q(-L2, 0)), P(...q(L2, 0)), 0x94a3b8, 0); const tip = [f.c[0] + f.n[0] * Math.sin(f.g * RAD) * R, f.c[1] + Math.cos(f.g * RAD) * R, f.c[2] + f.n[2] * Math.sin(f.g * RAD) * R];
    tracejada(T, gr, P(...f.c), P(...soma(f.c, [0, 1, 0], R)), 0xe2e8f0); linha(T, gr, P(...f.c), P(...tip), cor, raio); arco(T, gr, P, f.c, [0, 1, 0], f.n, R * 0.7, f.g, cor);
    rotulo(T, gr, (snapV && (o.inclinacao367 || o.rolagem368 || o.inclinacao362) ? '⟂ vertical · ' : '') + vg(f.g, 1) + '°' + (snap && !snapV ? ' ●' : ''), P(...soma(tip, [0, 1, 0], 0.12)), cor, Math.max(0.07, esc3 * 0.04));
  }
  function arco(T, gr, P, c, e0, e1, r, graus, cor) { const N = 14, pts = []; if (Math.abs(graus) < 0.05) return; for (let i = 0; i <= N; i++) { const a = graus * RAD * i / N; pts.push(new T.Vector3(...P(...soma(soma(c, e0, Math.cos(a) * r), e1, Math.sin(a) * r)))); } const l = new T.Line(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: cor, depthTest: false, transparent: true })); l.renderOrder = 1001; l.raycast = () => {}; l.frustumCulled = false; gr.add(l); }
  const alavanca = (f) => Math.max(0.3, Math.min(0.9, f.h * 0.5 || 0.4));
  const pontaAlca = (f) => { const R = f.plano ? f.ext / 2 : alavanca(f), g = f.g * RAD; return f.plano ? [f.c[0] + f.n[0] * R, f.c[1] + R * Math.tan(g), f.c[2] + f.n[2] * R] : [f.c[0] + f.n[0] * Math.sin(g) * R, f.c[1] + Math.cos(g) * R, f.c[2] + f.n[2] * Math.sin(g) * R]; };

  /** peça com alças de face ligadas: { k, id } em View3D._faces375 */
  function alvoFaces() { const V = V3(), a = V && V._faces375; if (!a || !V._modelarObjetosHabilitado) return null; const o = achar(a.k, a.id); return o ? { k: a.k, o } : null; }
  function quadro() {
    if (!no3D()) { if (G.grupo) limpar(); return; } const V = V3(), eng = V._engine, T = eng.THREE; if (!T) return;
    if (G.drag) seguir();
    const pn = janela(), af = alvoFaces(); let k = null, o = null;
    if (pn && (pn.dataset.panelType === 'wall' || pn.dataset.panelType === 'object')) { k = pn.dataset.panelType; o = achar(k, pn.dataset.entityId); if (o && k === 'object' && !TIPOS.test(o.tipo)) o = null; }
    if (af) { k = af.k; o = af.o; } if (!o || (!af && !ligadas(k, o)) || (k === 'wall' && !window.ParedePerfil361)) { if (G.grupo) limpar(); G.atual = null; return; }
    const cam = V._camera, esc3 = Math.max(0.6, Math.hypot(cam.x - (o.x != null ? o.x : (o.x1 + o.x2) / 2), cam.z - (o.y != null ? o.y : (o.y1 + o.y2) / 2))), ff = pn && !af ? (pn.contains(document.activeElement) && document.activeElement.dataset ? document.activeElement.dataset.face375 : '') : '';
    const quente = G.drag ? G.drag.f : G.hover, ch = JSON.stringify([k, o.id, o.x, o.y, o.x1, o.y1, o.x2, o.y2, o.angulo, o.largura, o.profundidade, o.altura, o.height, o.alturaFim359, o.espessura, o.elevacao, o.piso, o.inclinacao367, o.rolagem368, o.inclinacao362, o.inclinacaoDir362, o.faces375, o.pisoPoligono && o.pisoPoligono.contorno, o.patamar282 && o.patamar282.espessura, G.foco, !!af, ff, quente, Math.round(Math.log(esc3) * 5), ligadas(k, o)]);
    G.atual = o.id;
    if (ch !== G.chave || !G.grupo || G.cena !== eng.scene) {
      limpar(); G.chave = ch; G.cena = eng.scene; const gr = new T.Group(); gr.name = 'guias375'; gr.userData = { semPick: true, semAssar: true, g375: true }; const g = geo(k, o);
      if (ligadas(k, o)) cotas(T, gr, k, o, g, esc3);
      const fs = g.faces.find((f) => f.id === (quente || ff)); if (fs) guiaFace(T, gr, k, o, g, fs, esc3);
      if (af) g.faces.forEach((f) => { const p = g.P(...pontaAlca(f)), c = g.P(...f.c), q = f.id === quente; if (!q) linha(T, gr, c, p, 0xc4b5fd, 0, 0.7); const m = new T.Mesh(new T.OctahedronGeometry(1), matB(T, q ? AM : f.g ? 0xa78bfa : 0xffffff, 0.95)); m.position.set(...p); m.renderOrder = 1004; m.raycast = () => {}; m.userData = { f: f.id }; const r = Math.min(0.3, Math.max(0.035, Math.hypot(cam.x - p[0], cam.y - p[1], cam.z - p[2]) * 0.014)); m.userData.r = r; m.scale.setScalar(q ? r * 1.5 : r); gr.add(m); G.alcas.push(m); });
      eng.scene.add(gr); G.grupo = gr; try { eng.requestRender && eng.requestRender(); } catch (e) { /* ignora */ }
    }
    if (af && !G.drag) G.hover = document.pointerLockElement || G._teste ? pegar(eng.centerRay(cam)) : null;
  }
  function pegar(ray) { const D = ray.dir, L = Math.hypot(D.x, D.y, D.z) || 1; let b = null; G.alcas.forEach((m) => { const p = m.position, x = p.x - ray.origin.x, y = p.y - ray.origin.y, z = p.z - ray.origin.z, t = (x * D.x + y * D.y + z * D.z) / L; if (t <= 0) return; const d = Math.hypot(x - t * D.x / L, y - t * D.y / L, z - t * D.z / L); if (d < m.userData.r * 2.4 && (!b || d < b.d)) b = { d, f: m.userData.f }; }); return b && b.f; }
  /** ângulo pedido pela mira: raio × plano que contém a normal da face e a vertical dela */
  function anguloDaMira(k, o, id) {
    const V = V3(), g = geo(k, o), f = g.faces.find((x) => x.id === id); if (!f) return null; const r = V._engine.centerRay(V._camera), c = g.P(...f.c), e1 = g.P(...soma(f.c, f.n, 1)), e2 = g.P(...soma(f.c, [0, 1, 0], 1)), N = [e1[0] - c[0], e1[1] - c[1], e1[2] - c[2]], U = [e2[0] - c[0], e2[1] - c[1], e2[2] - c[2]];
    const n = [N[1] * U[2] - N[2] * U[1], N[2] * U[0] - N[0] * U[2], N[0] * U[1] - N[1] * U[0]], O = [r.origin.x - c[0], r.origin.y - c[1], r.origin.z - c[2]], D = [r.dir.x, r.dir.y, r.dir.z], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], den = dot(D, n); let a, b;
    if (Math.abs(den) > 0.12) { const t = -dot(O, n) / den; if (!(t > 0)) return null; const q = [O[0] + D[0] * t, O[1] + D[1] * t, O[2] + D[2] * t]; a = dot(q, N); b = dot(q, U); }
    else { /* olhando de frente para a face: a mira para cima/baixo faz o papel do lado */ const t = Math.hypot(...O), q = [O[0] + D[0] * t, O[1] + D[1] * t, O[2] + D[2] * t]; b = alavanca(f); a = (dot(q, U) - alavanca(f)) * (dot(D, N) < 0 ? -1 : 1); }
    return f.plano ? Math.atan2(b, Math.abs(a) < 0.05 ? 0.05 : a) / RAD : Math.atan2(a, Math.max(0.05, b)) / RAD;
  }
  function seguir() {
    const d = G.drag, o = achar(d.k, d.id); if (!o) { G.drag = null; return; } const g0 = geo(d.k, o), f = g0.faces.find((x) => x.id === d.f); if (!f) return; let a = anguloDaMira(d.k, o, d.f); if (a == null) return; a += d.off; d.off *= 0.85;
    const v = verticalDe(d.k, o, f); if (G.shift) a = Math.round(a / 15) * 15; else if (v != null && Math.abs(a - v) < 1.6) a = v; else a = Math.round(a); a = Math.max(-60, Math.min(60, a)); if (Math.abs(a - f.g) < 0.01) return;
    girarFace(d.k, o, f, a, '', 'vivo'); d.mudou = true; const ag = performance.now(); if (d.k === 'object' && ag - (d.t || 0) > 110) { d.t = ag; refazer3D(d.k, d.id); } sinc();
  }
  function baixo(V, e) { if (!alvoFaces() || V._buildTool) return false; const f = pegar(V._engine.centerRay(V._camera)); if (!f) return false; const a = alvoFaces(), g = geo(a.k, a.o).faces.find((x) => x.id === f), m = anguloDaMira(a.k, a.o, f); G.shift = !!(e && e.shiftKey); G.drag = { k: a.k, id: a.o.id, f, antes: { faces375: clo(a.o.faces375) }, off: m == null ? 0 : g.g - m }; return true; }
  function cima() { const d = G.drag; if (!d) return false; G.drag = null; const o = achar(d.k, d.id); if (o && d.mudou) gravar(d.k, d.id, { faces375: clo(o.faces375) }, '📐 Giro da face', d.antes); return true; }
  window.addEventListener('keydown', (e) => { if (e.key === 'Shift') G.shift = true; if (e.key === 'Escape' && V3() && V3()._faces375 && !G.drag) V3()._faces375 = null; }, true); window.addEventListener('keyup', (e) => { if (e.key === 'Shift') G.shift = false; }, true);
  document.addEventListener('focusin', (e) => { const el = e.target; G.foco = el && el.closest && el.closest('.map2d-props-panel') && /^(INPUT|SELECT)$/.test(el.tagName) ? (el.id || el.className || '') : ''; }, true);
  document.addEventListener('focusout', () => setTimeout(() => { const a = document.activeElement; if (!(a && a.closest && a.closest('.map2d-props-panel'))) G.foco = ''; }, 0), true);
  (function gancho(n) {
    const P = window.PisoCustomEdit; if (!P || !P.update3D) { if (n < 200) setTimeout(() => gancho(n + 1), 300); return; } const u0 = P.update3D, d0 = P.mouseDown3D, m0 = P.mouseUp3D;
    P.update3D = function (v) { const r = u0.apply(this, arguments); try { quadro(); } catch (e) { if (!G.erro) { G.erro = e; console.warn('[375 guias]', e); } } return r; };
    P.mouseDown3D = function (v, e) { try { if (baixo(v, e)) return true; } catch (er) { console.warn('[375 face]', er); } return d0.apply(this, arguments); };
    P.mouseUp3D = function () { let r = false; try { r = cima(); } catch (er) { console.warn('[375 face]', er); } return m0.apply(this, arguments) || r; };
  })(0);

  /* ═════════ janela de propriedades ═════════ */
  const campoG = (id, rot, v, tit) => '<label class="map-panel-field" title="' + tit + '"><span>' + rot + '</span><input type="text" inputmode="decimal" id="' + id + '" value="' + vg(v) + '"></label>';
  const T_INC = 'Inclinação: 0° fica como está, + a frente olha para cima, − para baixo.';
  function secFaces(k, o) {
    const F5 = window.Faces375; let L = []; if (k === 'wall') L = [['A', 'Face A'], ['B', 'Face B'], ['c1', 'Ponta 1'], ['c2', 'Ponta 2']].map(([id, r]) => ({ id, r, g: num(o.faces375 && o.faces375[id], 0) }));
    else { const f = o.faces375 || {}; F5.arestas(F5.contornoDe(o), f.lados || {}).forEach((s, i) => L.push({ id: 'l' + i, r: 'Lado ' + (i + 1) + ' <small style="opacity:.65">' + vg(s.L) + ' m</small>', g: s.g })); (o.tipo === 'patamar' ? ['topo'] : ['topo', 'base']).forEach((q) => ['x', 'z'].forEach((e) => L.push({ id: q + e, r: (q === 'topo' ? 'Topo' : 'Base') + ' <small style="opacity:.65">' + (e === 'x' ? 'profundidade' : 'largura') + '</small>', g: num(f[q] && f[q][e], 0), pl: true }))); }
    const n = L.filter((x) => x.g).length;
    return '<summary class="map-panel-section-title" style="cursor:pointer">📐 Giro das faces' + (n ? ' <small style="opacity:.7">(' + n + ')</small>' : '') + '</summary><div style="font-size:11px;opacity:.75;margin:2px 0 4px">Cada face gira no eixo central dela. + leva a parte de cima para fora.</div>'
      + '<div style="display:grid;grid-template-columns:1fr 64px 30px;gap:3px 5px;align-items:center;font-size:12px;max-height:230px;overflow:auto">' + L.map((x) => '<span>' + x.r + '</span><input type="text" inputmode="decimal" data-face375="' + x.id + '" value="' + vg(x.g) + '" style="width:100%" aria-label="Giro da face em graus">' + (x.pl ? '<span></span>' : '<button type="button" class="icon-btn sm" data-vert375="' + x.id + '" title="Alinhar esta face com a vertical">⟂</button>')).join('') + '</div>'
      + '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:5px"><button type="button" class="btn secondary sm" data-vert375="*" title="Todas as faces laterais paralelas à vertical do chão, mesmo com a peça inclinada">⟂ Todas na vertical</button><button type="button" class="btn secondary sm" data-vert375="0">Zerar</button></div>'
      + (k === 'object' && !/^(patamar)$/.test(o.tipo) ? '<label style="display:flex;gap:6px;align-items:center;margin-top:6px;font-size:12px"><input type="checkbox" data-guias375 style="width:auto"' + (ligadas(k, o) ? ' checked' : '') + '> 📏 Linhas guia no 3D nesta peça</label>' : '');
  }
  function painel(pn) {
    const k = pn.dataset.panelType, o = COL[k] && achar(k, pn.dataset.entityId); if (!o) return;
    /* giros que faltavam: Parede (os dois), Porta e Janela (inclinação) */
    if (k !== 'object' && !pn.querySelector('.giros375')) {
      const d = document.createElement('div'); d.className = 'giros375'; d.dataset.id = o.id;
      d.innerHTML = (k === 'wall' ? '<div class="map-panel-section-title">🔄 Rotação</div>' + campoG('g375-y', 'Giro em Y (°)', angW(o), 'Direção da parede no mapa 2D. Gira em torno do meio dela.') : '') + campoG('g375-inc', 'Giro de inclinação (°)', num(o.inclinacao367, 0), T_INC + (k === 'wall' ? ' A parede gira na linha da base; portas e janelas presas vão junto.' : ' Gira em torno do próprio centro.'));
      if (k === 'wall') { d.classList.add('map-panel-section'); const r = pn.querySelector('#wall-sec-mat'); if (r) r.parentNode.insertBefore(d, r); else pn.appendChild(d); }
      else { const r = pn.querySelector('#' + k + '-largura'), c = pn.querySelector('#' + k + '-angulo-extra, #' + k + '-angulo, [id^="' + k + '-ang"], [id^="' + k + '-rot"]'), l = c && c.closest('label'); if (l) l.after(d); else if (r) r.closest('label').before(d); else pn.appendChild(d); }
      d.addEventListener('change', (e) => { const x = achar(k, pn.dataset.entityId), v = parseFloat(String(e.target.value).replace(',', '.')); if (!x || !Number.isFinite(v)) return; if (e.target.id === 'g375-inc') gravar(k, x.id, { inclinacao367: Math.max(-90, Math.min(90, v)) }, '🔄 Giro de inclinação'); else girarParede(x, v); });
    }
    if ((k === 'wall' || (k === 'object' && window.Faces375 && Faces375.ehLaje(o)))) {
      let d = pn.querySelector('.faces375'); const ass = k + o.id + '|' + (k === 'object' ? Faces375.contornoDe(o).length : 4);
      if (!d || d.dataset.a !== ass) {
        const ab = d && d.open; if (d) d.remove(); d = document.createElement('details'); d.className = 'map-panel-section faces375'; d.dataset.a = ass; d.open = !!ab; d.innerHTML = secFaces(k, o);
        const ref = k === 'wall' ? pn.querySelector('#wall-sec-mat') : pn.querySelector('.map-panel-actions'); if (ref && ref.parentNode) ref.parentNode.insertBefore(d, ref); else pn.appendChild(d);
        d.addEventListener('pointerdown', (e) => e.stopPropagation());
        d.addEventListener('change', (e) => { const x = achar(k, pn.dataset.entityId); if (!x) return; if (e.target.matches('[data-guias375]')) { gravar(k, x.id, { guias362: e.target.checked ? null : false }, '📏 Linhas guia'); return; } const id = e.target.dataset.face375, v = parseFloat(String(e.target.value).replace(',', '.')); if (id && Number.isFinite(v)) girarFace(k, x, faceDe(k, x, id), v); });
        d.addEventListener('click', (e) => { const b = e.target.closest('[data-vert375]'); if (!b) return; e.preventDefault(); const x = achar(k, pn.dataset.entityId); if (x) alinhar(k, x, b.dataset.vert375); });
      }
    }
    sincPn(pn, k, o);
  }
  const faceDe = (k, o, id) => (k === 'wall' ? { id } : /^l/.test(id) ? { id, i: +id.slice(1) } : { id, plano: id.slice(0, 4), eixo: id.slice(4) });
  function alinhar(k, o, q) {
    if (q === '0') { gravar(k, o.id, { faces375: null }, 'Zerar o giro das faces'); return; }
    const ids = q !== '*' ? [q] : k === 'wall' ? ['A', 'B', 'c1', 'c2'] : Faces375.contornoDe(o).map((_, i) => 'l' + i), F = clo(o.faces375) || {}; if (k !== 'wall') F.lados = Object.assign({}, F.lados);
    ids.forEach((id) => { const f = faceDe(k, o, id), v = Math.max(-75, Math.min(75, Math.round(verticalDe(k, o, f) * 1000) / 1000)); if (k === 'wall') { if (v) F[id] = v; else delete F[id]; } else if (v) F.lados[f.i] = v; else delete F.lados[f.i]; }); if (F.lados && !Object.keys(F.lados).length) delete F.lados;
    gravar(k, o.id, { faces375: Object.keys(F).length ? F : null }, '⟂ Faces na vertical');
  }
  const angW = (w) => Math.round(Math.atan2(w.y2 - w.y1, w.x2 - w.x1) / RAD * 100) / 100;
  function girarParede(w, g) { const cx = (w.x1 + w.x2) / 2, cy = (w.y1 + w.y2) / 2, L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1) / 2, c = Math.cos(g * RAD) * L, s = Math.sin(g * RAD) * L, r = (v) => +v.toFixed(6); gravar('wall', w.id, { x1: r(cx - c), y1: r(cy - s), x2: r(cx + c), y2: r(cy + s) }, '🔄 Giro da parede em Y'); }
  /* ═════════ textos que dependem dos campos ═════════
     Pedido: "as descrições dos objetos devem atualizar com os valores atuais dos campos […] Verifique isso para cada objeto que tem uma descrição assim."
     CAUSA: o texto era montado uma vez, ao abrir a janela; só alguns tipos o refaziam, e só para alguns campos. Agora, quando o objeto muda (campo,
     arraste, desfazer, outra janela), a descrição do próprio tipo é montada de novo e só os textos que mudaram são trocados — os campos ficam como estão. */
  const LIVRE = /<(input|select|button|textarea|canvas|svg)|\sid=|data-/i;
  function trocarTextos(novo, vivo) {
    let j = 0; const fv = [...vivo.children]; [...novo.children].forEach((n) => {
      let i = j; while (i < fv.length && !(fv[i].tagName === n.tagName && fv[i].className === n.className)) i++; if (i >= fv.length) return; j = i + 1; const v = fv[i];
      if (n.tagName === 'TABLE' && n.className === 'pt-livres' && n.rows.length !== v.rows.length) { v.innerHTML = n.innerHTML; return; }   /* lados do Patamar: um vértice a mais é um lado a mais */
      if (/^(LABEL|SELECT|BUTTON|SUMMARY|OPTION|INPUT|TEXTAREA|TABLE)$/.test(n.tagName)) return;
      if (!LIVRE.test(n.outerHTML) && !LIVRE.test(v.innerHTML)) { if (n.innerHTML !== v.innerHTML && n.textContent !== v.textContent) v.innerHTML = n.innerHTML; } else trocarTextos(n, v);
    });
  }
  function descricoes(pn, o) {
    const j = JSON.stringify(o), D = window.ObjDet && ObjDet.REG && ObjDet.REG[o.tipo]; if (pn._j375 === o.id + j) return; const novo = !pn._j375 || pn._j375.indexOf(o.id) !== 0; pn._j375 = o.id + j; if (novo) return;
    if (pn._info375 && pn.querySelector('.pt360-info')) pn._info375(); if (!D || typeof D.painelExtra !== 'function') return;
    const h = D.painelExtra(o); if (typeof h !== 'string' || !h) return; const t = document.createElement('template'); t.innerHTML = h; const tit = (e) => { const q = e.querySelector('.map-panel-section-title'); return q ? q.textContent.trim() : ''; }, vivas = [...pn.querySelectorAll('.map-panel-section')];
    [...t.content.children].forEach((s) => { const a = tit(s), v = vivas.find((e) => e.tagName === s.tagName && tit(e) === a && s.className.split(' ').every((c) => e.classList.contains(c))); if (v) trocarTextos(s, v); });
  }
  function sincPn(pn, k, o) {
    if (k === 'object') try { descricoes(pn, o); } catch (e) { /* a descrição nunca atrapalha a janela */ }
    const set = (el, v) => { if (el && document.activeElement !== el && el.value !== v) el.value = v; };
    set(pn.querySelector('#g375-inc'), vg(num(o.inclinacao367, 0))); if (k === 'wall') set(pn.querySelector('#g375-y'), vg(angW(o)));
    pn.querySelectorAll('[data-face375]').forEach((el) => { const id = el.dataset.face375, f = o.faces375 || {}; set(el, vg(k === 'wall' ? num(f[id], 0) : /^l/.test(id) ? num(f.lados && f.lados[+id.slice(1)], 0) : num(f[id.slice(0, 4)] && f[id.slice(0, 4)][id.slice(4)], 0))); });
    const c = pn.querySelector('[data-guias375]'); if (c) c.checked = ligadas(k, o);
  }
  function sinc() { document.querySelectorAll('.map2d-props-panel[data-entity-id]').forEach((pn) => { if (visivel(pn)) { try { painel(pn); } catch (e) { /* ignora */ } } }); }
  setInterval(sinc, 600); (function reg(n) { if (window.AoPainel332) AoPainel332(sinc); else if (n < 80) setTimeout(() => reg(n + 1), 250); })(0);

  window.Guias375 = { G, geo, janela, quadro, limpar, gravar, achar, copias, girarFace, alinhar, girarParede, baixo, cima, pegar, sinc, mostrando: (id) => !!(G.grupo && G.atual != null && String(G.atual) === String(id)), alvoFaces, ligadas };
})();
