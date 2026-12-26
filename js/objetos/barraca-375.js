/* js/objetos/barraca-375.js — [375ª K] BARRACA DE CAMPING QUE SE MONTA E DESMONTA (window.Barraca375)
 *
 * Pedido (verbatim): "Sobre um novo objeto, barraca. Deve ser possível 'montar a barraca' e 'desmontar a barraca', com as varetas sendo colocadas
 * (ao montar) e retiradas (ao desmontar). Deve ser possível entrar na barra e sair da barraca. Deve ter uma lâmpada que é possível ligar e
 * desligar, fechar o zíper ou abrir o zíper da barraca."
 *
 * Barraca iglu de 2,10 × 2,10 × 1,35 m, duas varetas de fibra cruzadas (nota de pesquisa 269). Etapas, para a frente ao montar e de trás para a
 * frente ao desmontar: 0 na bolsa · 1 lona estendida · 2 varetas enfiadas (uma, depois a outra) · 3 erguida · 4 sobreteto, cordas e espeques.
 * obj.barraca375 = { etapa, ziper, luz, corpo, teto }. E: montar/desmontar, zíper, lâmpada, entrar. Dentro, o E mostra as ações (sair, zíper,
 * lâmpada, deitar/sentar). As malhas só são refeitas enquanto a animação corre.
 * A lâmpada não usa uma luz a mais do motor (cada luz nova recompila todos os materiais da cena): o tecido e o piso brilham com a cor dela.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const W = 2.1, H = 1.35, V3 = () => window.View3D, HP = Math.PI / 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)), suave = (k) => k * k * (3 - 2 * k), MATS = new Map();
  const DA = 0.42, R0 = 0.45, R1 = 0.985;   /* porta: faixa do pano da frente, em (a, r) */
  const cfg = (o) => Object.assign({ etapa: 0, ziper: false, luz: false, corpo: '#cfd6cf', teto: '#d9702b' }, (o && o.barraca375) || {});
  const VAO = {}, VIVO = new Map();   /* id → { t, z } em animação */
  function mat(T, cor, luz, op) { const k = cor + '|' + (luz ? 1 : 0) + '|' + (op || 1); if (MATS.has(k)) return MATS.get(k); const m = new T.MeshStandardMaterial({ color: cor, roughness: 0.75, side: T.DoubleSide, emissive: luz ? new T.Color(cor).lerp(new T.Color('#ffcf87'), 0.55) : new T.Color(0), emissiveIntensity: luz ? 0.55 : 0, transparent: !!op, opacity: op || 1 }); m.userData.odCompartilhado = true; MATS.set(k, m); return m; }
  /** ponto do domo: a = posição ao longo do lado (−1…1), r = 0 no alto … 1 no chão, lado 0 frente(+z) 1 direita 2 trás 3 esquerda; k = quanto está erguida */
  function ponto(a, r, lado, k, fora) {
    const s = Math.sin(r * HP), c = Math.cos(r * HP), f = fora || 0, cede = 1 - 0.05 * (1 - a * a) * Math.sin(r * Math.PI) * k, x = a * s * (W / 2 + f), z = s * (W / 2 + f) * cede, y = 0.012 + (H + f) * c * k + (1 - k) * 0.02 * (1 + Math.sin(a * 9 + r * 14 + lado)) * (1 - r * 0.7);
    return lado === 0 ? [x, y, z] : lado === 1 ? [z, y, -x] : lado === 2 ? [-x, y, -z] : [-z, y, x];
  }
  function pano(T, lados, r0, r1, k, m, op) {
    const pos = [], ix = [], na = op.na || 10, nr = op.nr || 12; lados.forEach((ld) => { const cols = ld === 0 && op.porta ? [-1, -0.8, -0.6, -DA, -0.21, 0, 0.21, DA, 0.6, 0.8, 1] : Array.from({ length: na + 1 }, (x, i) => -1 + 2 * i / na), rows = ld === 0 && op.porta ? [0.001, 0.15, 0.3, R0, 0.55, 0.65, 0.75, 0.85, 0.93, R1, 1] : Array.from({ length: nr + 1 }, (x, i) => Math.max(0.001, r0 + (r1 - r0) * i / nr)), b = pos.length / 3;
      rows.forEach((r) => cols.forEach((a) => { const p = ponto(a, r, ld, k, op.fora); pos.push(p[0], p[1] + (op.dy || 0), p[2]); })); const n = cols.length;
      for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < n - 1; j++) { if (ld === 0 && op.porta && cols[j] >= -DA - 1e-6 && cols[j + 1] <= DA + 1e-6 && rows[i] >= R0 - 1e-6 && rows[i + 1] <= R1 + 1e-6) continue; const q = b + i * n + j; ix.push(q, q + n, q + 1, q + 1, q + n, q + n + 1); } });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); const me = new T.Mesh(g, m); me.castShadow = me.receiveShadow = true; return me;
  }
  function malhaDe(T, pos, ix, m) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(ix); g.computeVertexNormals(); const me = new T.Mesh(g, m); me.castShadow = me.receiveShadow = true; return me; }
  const tubo = (T, pts, r, m, seg) => { const c = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2]))), me = new T.Mesh(new T.TubeGeometry(c, Math.max(4, pts.length * 3), r, seg || 6, false), m); me.castShadow = true; return me; };
  /** contorno do zíper: sobe pela direita, passa pelo alto e desce pela esquerda; u = 0…1 */
  const contorno = (u) => { const L = [[DA, R1], [DA, R0], [-DA, R0], [-DA, R1]], C = [0.4, 0.2, 0.4]; let i = 0, v = u; while (i < 2 && v > C[i]) { v -= C[i]; i++; } const k = cl(v / C[i], 0, 1); return [L[i][0] + (L[i + 1][0] - L[i][0]) * k, L[i][1] + (L[i + 1][1] - L[i][1]) * k]; };

  /** monta as malhas da pose (t = etapa contínua 0…4, z = zíper 0 fechado … 1 aberto) */
  function montar(T, K, t, z, o) {
    const c = cfg(o), G = new T.Group(), luz = c.luz && t >= 3, corpo = mat(T, c.corpo, luz), teto = mat(T, c.teto, luz), chao = mat(T, '#3f4a55', luz), vara = K.plastico(0x23272d, 0.35), met = K.metal(0xc4c9cf, 0.35), add = (m) => { G.add(m); return m; }, cx = (w, h, d, x, y, zz, m, rz, rx) => { const b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y, zz); if (rz) b.rotation.z = rz; if (rx) b.rotation.x = rx; b.castShadow = true; return add(b); };
    const e1 = suave(cl(t, 0, 1)), e2 = cl(t - 1, 0, 1), k = suave(cl(t - 2, 0, 1)), e4 = suave(cl(t - 3, 0, 1)), M = W / 2;
    /* bolsa: cheia antes, murcha depois de montar */
    const bx = M + 0.35 * (e1 > 0 ? 1 : 0) - (e1 > 0 ? 0 : M), bz = e1 > 0 ? M * 0.3 : 0, rb = 0.085 * (1 - 0.75 * e1) + 0.006, bolsa = new T.Mesh(new T.CylinderGeometry(0.085, 0.085, 0.62, 20), mat(T, c.teto, false)); bolsa.rotation.set(0, 0, HP); bolsa.scale.set(rb / 0.085, 1, 1); bolsa.position.set(bx, rb, bz); if (e1 > 0) { bolsa.rotation.set(HP, 0, HP, 'XYZ'); bolsa.rotation.set(0, HP, HP); } bolsa.castShadow = true; add(bolsa);
    if (e1 < 0.02) { [-0.14, 0.14].forEach((x) => { const a = new T.Mesh(new T.TorusGeometry(0.0855, 0.006, 6, 24), K.tecido(0x1f2937)); a.position.set(x, rb, 0); a.rotation.y = HP; add(a); }); return G; }
    if (e1 < 1) { /* lona desenrolando */ const d = W * e1; cx(W, 0.012, d, 0, 0.008, -M + d / 2, corpo); const r = 0.02 + 0.07 * (1 - e1), rl = new T.Mesh(new T.CylinderGeometry(r, r, W, 18), corpo); rl.rotation.z = HP; rl.position.set(0, r, -M + d); rl.castShadow = true; add(rl); return G; }
    /* piso em bacia + corpo */
    cx(W * 0.995, 0.006, W * 0.995, 0, 0.004, 0, chao);
    const pc = pano(T, [0, 1, 2, 3], 0, 1, k, corpo, { porta: k > 0.02 }); add(pc);
    if (k > 0.02) porta(z);
    /* varetas: cada uma entra deitada por uma quina e, ao erguer, vira o arco da diagonal */
    [0, 1].forEach((i) => { const p = cl(e2 * 2 - i, 0, 1); if (p <= 0) { const v = tubo(T, [[M + 0.25 + i * 0.05, 0.006, -0.8], [M + 0.25 + i * 0.05, 0.006, 0.6]], 0.0045, vara); add(v); return; }
      const sx = i ? -1 : 1, N = 26, pt = (u) => { const r = Math.abs(u) * HP, s = Math.sin(r) * (M + 0.012) * Math.sign(u); return [s * sx, 0.026 + (H + 0.012) * Math.cos(r) * k, s]; }, pts = []; const atras = (1 - p) * 2.9; for (let j = 0; j <= N; j++) { const u = -1 + 2 * j / N, q = pt(u); if (p < 1) pts.push([q[0] - sx * atras * 0.7071, 0.026, q[2] - atras * 0.7071]); else pts.push(q); } add(tubo(T, pts, 0.0045, vara, 7));
      if (p >= 1) [-1, 1].forEach((u) => { const q = pt(u); cx(0.03, 0.02, 0.03, q[0], 0.012, q[2], met); }); if (p < 1) for (let j = 1; j < 6; j++) { const q = pts[Math.round(j * N / 6)]; const a = new T.Mesh(new T.CylinderGeometry(0.006, 0.006, 0.05, 8), met); a.position.set(q[0], q[1], q[2]); a.rotation.set(HP, 0, -Math.PI / 4 * sx); add(a); } });
    if (k > 0.5) for (let i = 0; i < 4; i++) for (let j = 1; j < 5; j++) { const q = ponto(1, j * 0.19, i, k, 0.006); cx(0.012, 0.03, 0.012, q[0], q[1], q[2], K.plastico(0x111827, 0.5)); }   /* presilhas do pano nas varetas */
    /* janela de tela atrás */
    if (k > 0.9) { const p = []; [-0.4, 0.4].forEach((a) => [0.35, 0.62].forEach((r) => p.push(...ponto(a, r, 2, k, 0.004)))); add(malhaDe(T, p, [0, 1, 2, 2, 1, 3], mat(T, '#1f2a33', luz, 0.55))); }
    /* sobreteto, cordas e espeques */
    if (t > 3) { const dy = (1 - e4) * 0.7; add(pano(T, [0, 1, 2, 3], 0, 0.43, 1, teto, { fora: 0.045, dy, nr: 6 })); [0, 1, 2, 3].forEach((ld) => { const q = ponto(0, 0.43, ld, 1, 0.045), n = ponto(0, 1, ld, 1, 0.75 * e4); q[1] += dy; if (e4 > 0.75 && ld) { /* na frente não há corda: ela cruzaria a porta */ add(tubo(T, [q, [(q[0] + n[0]) / 2, (q[1] + 0.02) / 2, (q[2] + n[2]) / 2], [n[0], 0.03, n[2]]], 0.0018, K.plastico(0xf5d742, 0.6), 5)); esp(n[0], n[2], ld * -HP, (e4 - 0.75) * 4); } });
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => esp(a * (M + 0.05), b * (M + 0.05), Math.atan2(a, b), cl(e4 * 1.6, 0, 1))); }
    /* lâmpada pendurada no alto */
    if (k > 0.95) { const y = H - 0.02, lv = luz ? K.emissor(0xffe2ae, 2.2) : K.vidro(0xf3f4f6, 0.75), s = (r1, r2, h, yy, m) => { const q = new T.Mesh(new T.CylinderGeometry(r1, r2, h, 16), m); q.position.set(0, yy, 0); q.userData.parte = 'lampada375'; add(q); }; s(0.0015, 0.0015, 0.1, y - 0.05, vara); s(0.02, 0.032, 0.022, y - 0.11, K.plastico(0x27313d, 0.45)); s(0.028, 0.03, 0.06, y - 0.151, lv); s(0.032, 0.026, 0.014, y - 0.188, K.plastico(0x27313d, 0.45)); }
    function esp(x, zz, ang, p) { const a = new T.Mesh(new T.CylinderGeometry(0.004, 0.003, 0.18, 8), met); a.position.set(x, 0.075 - 0.075 * p + 0.02, zz); a.rotation.set(Math.cos(ang) * 0.5, 0, -Math.sin(ang) * 0.5); a.castShadow = true; add(a); }
    function porta(zz) {   /* o cursor corre pelo contorno; depois a folha se junta e fica presa do lado esquerdo */
      const cur = cl(zz / 0.65, 0, 1), jt = suave(cl((zz - 0.65) / 0.35, 0, 1)), na = 14, nr = 10, pos = [], ix = []; for (let i = 0; i <= nr; i++) for (let j = 0; j <= na; j++) { const a0 = -DA + 2 * DA * j / na, r = R0 + (R1 - R0) * i / nr, a = -DA + (a0 + DA) * (1 - 0.9 * jt), p = ponto(a, r, 0, k, 0.002); p[2] += jt * (0.02 + 0.03 * Math.sin(j * 2.4)); if (zz > 0 && jt === 0) p[2] += 0.02 * Math.sin((a0 + DA) * 6 + i) * cur * cl((a0 + DA) / DA, 0, 1); pos.push(...p); }
      for (let i = 0; i < nr; i++) for (let j = 0; j < na; j++) { const q = i * (na + 1) + j; ix.push(q, q + na + 1, q + 1, q + 1, q + na + 1, q + na + 2); } const f = malhaDe(T, pos, ix, mat(T, c.teto, luz)); f.userData.parte = 'porta375'; add(f);
      const pt = (u) => ponto(...contorno(u), 0, k, 0.007), pts = []; for (let i = 0; i <= 40; i++) pts.push(pt(i / 40)); const zi = tubo(T, pts, 0.0055, K.plastico(0x111827, 0.5), 5); zi.userData.parte = 'ziper375'; add(zi); const q = pt(cur), sl = cx(0.02, 0.028, 0.014, q[0], q[1], q[2] + 0.004, met); sl.userData.parte = 'ziper375'; const fi = cx(0.008, 0.05, 0.003, q[0], q[1] - 0.034, q[2] + 0.013, K.tecido(0xf5d742)); fi.userData.parte = 'ziper375';
      if (jt > 0.9) { const v = []; [-DA + 0.1, DA].forEach((a) => [R0, R1].forEach((r) => v.push(...ponto(a, r, 0, k, 0)))); const e = malhaDe(T, v, [0, 1, 2, 2, 1, 3], VAO.m || (VAO.m = new T.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false, side: T.DoubleSide }))); e.castShadow = e.receiveShadow = false; e.userData.parte = 'entrada375'; add(e);   /* o vão da porta aberta responde à mira: sem isso o raio atravessava a barraca e o E não oferecia "entrar" */ const p = ponto(-DA + 0.05, 0.72, 0, k, 0.05); cx(0.02, 0.012, 0.09, p[0], p[1], p[2] - 0.01, K.tecido(0x111827)); }
    }
    return G;
  }
  function construir(P, c) { const o = c.obj, C = cfg(o), v = VIVO.get(o.id), g = montar(c.T, c.K, v ? v.t : C.etapa, v ? v.z : C.ziper ? 1 : 0, o); g.userData.barraca375 = true; g.userData.semAssar = true; if (c.W && c.H && c.D) g.scale.set(c.W / W, c.H / H, c.D / W); P.soltas.push(g); }

  /* ─────────── animação ─────────── */
  const grupo = (id) => { const E = V3() && V3()._engine; return E && E._group ? E._group.children.find((x) => x.userData.odObjId === id) : null; };
  const vivo = (id) => { const V = V3(); return ((V && V._map && V._map.objects) || []).find((x) => x.id === id) || null; };
  function gravar(o, p, refazer) { const n = Object.assign(cfg(o), p); if (window.Interacao) Interacao.gravarObj(o.id, { barraca375: n }); const x = vivo(o.id) || o; x.barraca375 = n; if (refazer) try { V3()._engine.rebuildObjectIncremental(x); } catch (e) { /* ignora */ } return n; }
  function ir(o, etapa, ziper) { const C = cfg(o), v = VIVO.get(o.id) || { t: C.etapa, z: C.ziper ? 1 : 0 }; v.alvo = etapa == null ? (v.alvo == null ? C.etapa : v.alvo) : etapa; v.za = ziper == null ? (v.za == null ? (C.ziper ? 1 : 0) : v.za) : ziper ? 1 : 0; if (v.alvo < 3) v.za = 0; VIVO.set(o.id, v); gravar(o, { etapa: v.alvo, ziper: !!v.za, luz: v.alvo >= 3 && C.luz }); const g = grupo(o.id), E = V3() && V3()._engine; if (!g) { VIVO.delete(o.id); return; } try { if (window.Assador && Assador.soltarNo354) Assador.soltarNo354(E, g, o); } catch (e) { /* ignora */ } }
  const DUR = [1.8, 3.2, 1.6, 2.4];
  function quadro(dt) {
    if (!VIVO.size) return; const E = V3() && V3()._engine; if (!E) return VIVO.clear();
    VIVO.forEach((v, id) => { const g = grupo(id), o = vivo(id); if (!g || !o) return VIVO.delete(id); if (v.alvo < 3 && v.z > 0) v.z = Math.max(0, v.z - dt / 0.9); else if (v.t !== v.alvo) { const s = Math.sign(v.alvo - v.t), i = cl(Math.floor(s > 0 ? v.t : v.t - 1e-6), 0, 3); v.t = s > 0 ? Math.min(v.alvo, v.t + dt / DUR[i]) : Math.max(v.alvo, v.t - dt / DUR[i]); } else if (v.z !== v.za) v.z = v.za > v.z ? Math.min(v.za, v.z + dt / 1.4) : Math.max(v.za, v.z - dt / 1.4); else { VIVO.delete(id); try { E.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } return; }
      const h = g.children.find((x) => x.userData.barraca375); if (!h) return; const n = montar(E.THREE, ObjDet.kit(E), v.t, v.z, o); n.userData.barraca375 = true; n.userData.semAssar = true; n.scale.copy(h.scale); g.remove(h); h.traverse((x) => { if (x.geometry) x.geometry.dispose(); }); g.add(n); });
  }
  /* ─────────── entrar e sair ─────────── */
  function entrar(view, o) {
    const alt = (view._map && view._map.alturaPiso) || 2.8, piso = (o.piso || 0) * alt + (+o.elevacao || 0), a = window.objAnguloToRotY ? objAnguloToRotY(o.angulo) : -(o.angulo || 0), fx = Math.sin(a), fz = Math.cos(a); let deitado = false;
    view._sentado = { o, x: o.x - fx * 0.35, z: o.y - fz * 0.35, y: piso + 0.8, chao: piso, fx, fz, saida: 2.0, acoes: () => { const C = cfg(vivo(o.id) || o); return [
      { rotulo: 'sair da barraca', executar: () => { const s = view._sentado, sai = () => { if (view._sentado === s) Interacao.levantar(view); }; if (cfg(vivo(o.id) || o).ziper) sai(); else { ir(vivo(o.id) || o, null, true); setTimeout(sai, 1500); } } },
      { rotulo: C.ziper ? 'fechar o zíper' : 'abrir o zíper', executar: () => ir(vivo(o.id) || o, null, !C.ziper) }, { rotulo: C.luz ? 'desligar a lâmpada' : 'ligar a lâmpada', executar: () => gravar(vivo(o.id) || o, { luz: !C.luz }, true) },
      { rotulo: deitado ? 'sentar' : 'deitar', executar: () => { deitado = !deitado; view._sentado.y = piso + (deitado ? 0.25 : 0.8); if (deitado) view._camera.pitch = -0.9;   /* [378ª] o sinal estava trocado: deitado na barraca, olhava-se para o chão em vez do teto */ } }]; } };
    Object.assign(view._camera, { x: view._sentado.x, z: view._sentado.z, y: view._sentado.y, yaw: Math.atan2(-fx, fz) }); try { Utils.toast('⛺ Dentro da barraca. E mostra as ações (sair, zíper, lâmpada).', { duration: 3000 }); } catch (e) { /* ignora */ }
  }
  (function liga(n) {
    const I = window.Interacao, E = window.EnvironmentTimeSystem, CC = window.CatalogoCasa; if (!I || !I.registrar || !E || !E.porQuadro || !CC || !window.ObjDet) { if (n < 300) setTimeout(() => liga(n + 1), 200); return; } if (I._bar375) return; I._bar375 = true;
    const md = (r) => ({ rotulo: r, w: W, d: W, h: H, build: construir, semProto353: true });
    CC.reg('barraca375', { rotulo: 'Barraca de camping (monta, desmonta, zíper, lâmpada, dá para entrar)', icone: '⛺', cat: 'externa', padrao: 'iglu', semEmpilhar: true, modelos: { iglu: md('Barraca iglu para 3 pessoas — 2,10 × 2,10 × 1,35 m') },
      painelExtra: (o) => { const C = cfg(o); return '<div class="map-panel-section"><div class="map-panel-section-title">⛺ Barraca</div><div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:5px"><button type="button" class="btn sm" data-b375="' + (C.etapa >= 4 ? 'des' : 'mon') + '">' + (C.etapa >= 4 ? '📦 Desmontar a barraca' : '⛺ Montar a barraca') + '</button></div><label class="map-panel-field"><span>Etapa</span><select data-b375e>' + ['Na bolsa', 'Lona estendida', 'Varetas enfiadas', 'Erguida', 'Pronta (sobreteto e espeques)'].map((t, i) => '<option value="' + i + '"' + (i === C.etapa ? ' selected' : '') + '>' + i + ' — ' + t + '</option>').join('') + '</select></label>'
        + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center' + (C.etapa < 3 ? ';opacity:.5' : '') + '"><input type="checkbox" style="width:auto" data-b375c="ziper"' + (C.ziper ? ' checked' : '') + (C.etapa < 3 ? ' disabled' : '') + '><span>Zíper aberto</span></label><label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center' + (C.etapa < 3 ? ';opacity:.5' : '') + '"><input type="checkbox" style="width:auto" data-b375c="luz"' + (C.luz ? ' checked' : '') + (C.etapa < 3 ? ' disabled' : '') + '><span>Lâmpada ligada</span></label>'
        + '<label class="map-panel-field"><span>Cor do corpo</span><input type="color" data-b375k="corpo" value="' + C.corpo + '"></label><label class="map-panel-field"><span>Cor do sobreteto e da porta</span><input type="color" data-b375k="teto" value="' + C.teto + '"></label></div>'; },
      wireExtra: (p, o, ctx, salvar) => { const V = V3(), em3 = () => V && V._running && grupo(o.id), vai = (e, z) => { if (em3()) ir(vivo(o.id) || o, e, z); else salvar({ barraca375: Object.assign(cfg(o), { etapa: e == null ? cfg(o).etapa : e }, z == null ? {} : { ziper: z }, e != null && e < 3 ? { ziper: false, luz: false } : {}) }); };
        p.querySelectorAll('[data-b375]').forEach((b) => b.addEventListener('click', () => { vai(b.dataset.b375 === 'mon' ? 4 : 0); b.disabled = true; })); const s = p.querySelector('[data-b375e]'); if (s) s.addEventListener('change', () => vai(+s.value)); p.querySelectorAll('[data-b375c]').forEach((c) => c.addEventListener('change', () => (c.dataset.b375c === 'ziper' ? vai(null, c.checked) : salvar({ barraca375: Object.assign(cfg(o), { luz: c.checked }) })))); p.querySelectorAll('[data-b375k]').forEach((c) => c.addEventListener('change', () => salvar({ barraca375: Object.assign(cfg(o), { [c.dataset.b375k]: c.value }) }))); } });
    (window.SEM_CAIXA375 = window.SEM_CAIXA375 || {}).barraca375 = () => 80;
    const eh = (m) => (m && m.obj && m.obj.tipo === 'barraca375' && m.dist < 3 && !VIVO.has(m.obj.id) ? cfg(m.obj) : null), reg = (id, pr, f) => I.registrar({ id: 'barraca375-' + id, prioridade: pr, alvo(m, view) { const C = eh(m); return C ? f(C, m, view) : null; } });
    reg('entrar', 27, (C, m, view) => (C.etapa >= 3 && C.ziper ? { rotulo: 'entrar na barraca', executar: () => entrar(view, m.obj) } : null));
    reg('ziper', 26, (C, m) => (C.etapa >= 3 ? { rotulo: C.ziper ? 'fechar o zíper da barraca' : 'abrir o zíper da barraca', executar: () => ir(m.obj, null, !C.ziper) } : null));
    reg('luz', 25, (C, m) => (C.etapa >= 3 ? { rotulo: C.luz ? 'desligar a lâmpada da barraca' : 'ligar a lâmpada da barraca', executar: () => gravar(m.obj, { luz: !C.luz }, true) } : null));
    reg('montar', 24, (C, m) => (C.etapa < 4 ? { rotulo: 'montar a barraca', executar: () => ir(m.obj, 4) } : { rotulo: 'desmontar a barraca', executar: () => ir(m.obj, 0) }));
    E.porQuadro.push(() => { const n = performance.now(), dt = (n - (VAO.t || n)) / 1000; VAO.t = n; try { quadro(Math.min(0.5, dt));   /* tempo real: a montagem dura o mesmo com 5 ou 60 fps (o dt do laço vem limitado) */ } catch (e) { console.warn('[375ª] barraca', e); VIVO.clear(); } });
  })(0);
  window.Barraca375 = { ir, entrar, montar, cfg, VIVO };
})();
