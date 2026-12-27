/* =====================================================================================================================
 * [196ª] VIAS E MOBILIÁRIO URBANO (categoria "🏙️ Objetos da cidade") — para montar as cidades de demonstração.
 *   • 'via-urbana': rua de mão dupla (2 × 3,5 m + calçadas de 3 m), avenida (2 × 2 faixas de 3,5 m + canteiro de 2 m com grama + calçadas
 *     de 3,5 m) e cruzamento (asfalto, calçadas nas 4 esquinas, faixas de pedestres zebradas de 3 m com listras de 40 cm, na boca de cada rua). Comprimento = largura do objeto (eixo x), o perfil
 *     transversal vem do modelo; meio-fio de 15 cm; linhas: dupla amarela contínua no eixo, tracejado branco entre faixas (3 m de traço /
 *     6 m de espaço), bordo branco contínuo. Carros andam por cima (não é apoio: o que se põe em cima fica no chão).
 *   • 'semaforo': veicular de braço projetado (5,2 m, braço de 4,5 m) com grupo focal de 3 luzes + semáforo de pedestre e botoeira;
 *     de coluna (3,2 m); e só de pedestre. O ciclo roda sozinho no 3D (verde 25 s, amarelo 4 s, vermelho 29 s; pedestre verde enquanto os
 *     carros estão no vermelho, piscando nos últimos 5 s). Defasagem pelo campo obj.semaforo.fase (s).
 *   • 'ponto-onibus' (abrigo de 3,8 m com vidro, banco e placa), 'hidrante' (coluna vermelha de 2 saídas), 'arvore-urbana' (sibipiruna,
 *     ipê-amarelo, palmeira imperial) com grelha de proteção.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, { registrar, canvasTex } = OD, TAU = Math.PI * 2;

  /** Material com textura repetida (asfalto, calçada) — cache no motor. */
  function rep(c, chave, w, h, des, rx, ry, ex) {
    const { K, engine, T } = c; if (K.wf) return K.plastico(); const C = engine._odMats = engine._odMats || new Map(); rx = Math.max(1, Math.round(rx)); ry = Math.max(1, Math.round(ry));
    const k = 'via_' + chave + '_' + rx + '_' + ry; if (C.has(k)) return C.get(k);
    const t = canvasTex(T, 'via_' + chave, w, h, des).clone(); t.needsUpdate = true; t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rx, ry);
    let m = new T.MeshStandardMaterial(Object.assign({ map: t, roughness: 0.9, metalness: 0 }, ex || {})); m.userData.odCompartilhado = true;
    if (chave === 'asfalto' && window.AsfaltoHiFi && AsfaltoHiFi.aplicar) { try { m = AsfaltoHiFi.aplicar(m, c, { chave: k }); } catch (e) { /* ignora */ } }   /* [247ª] asfalto realista */
    C.set(k, m); return m;
  }
  const DES = {
    asfalto: (g, w, h) => { g.fillStyle = '#3b3e42'; g.fillRect(0, 0, w, h); for (let i = 0; i < 3500; i++) { const v = 40 + Math.random() * 45 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v + 3) + ',0.6)'; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); } },
    calcada: (g, w, h) => { g.fillStyle = '#b9b4ab'; g.fillRect(0, 0, w, h); g.strokeStyle = '#8f8a82'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * w / 4, 0); g.lineTo(i * w / 4, h); g.stroke(); g.beginPath(); g.moveTo(0, i * h / 4); g.lineTo(w, i * h / 4); g.stroke(); } for (let i = 0; i < 600; i++) { g.fillStyle = 'rgba(90,85,80,0.12)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } },
    grama: (g, w, h) => { g.fillStyle = '#4c7a34'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(110,160,70,0.6)' : 'rgba(40,80,30,0.6)'; g.fillRect(Math.random() * w, Math.random() * h, 1, 3); } },
  };
  const SW = { rua: 3, avenida: 3.5, cruzamento: 3 };

  // ─────────────────────────── vias ───────────────────────────
  function via(P, c, tipo) {
    const { K, W, D } = c, sw = Math.min(SW[tipo], D * 0.3), branco = K.pintado(0xf4f4f0), amarelo = K.pintado(0xf2c230), meioFio = K.pintado(0xa8a29e);
    const asf = rep(c, 'asfalto', 128, 128, DES.asfalto, W / 4, D / 4), calc = rep(c, 'calcada', 128, 128, DES.calcada, W / 2, sw / 2);
    if (tipo === 'cruzamento') {
      P.caixa(W, 0.03, D, 0, 0.015, 0, asf);
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { P.caixa(sw, 0.15, sw, a * (W / 2 - sw / 2), 0.075, b * (D / 2 - sw / 2), rep(c, 'calcada', 128, 128, DES.calcada, sw / 2, sw / 2)); P.caixa(sw + 0.12, 0.16, 0.12, a * (W / 2 - sw / 2) - a * 0.06, 0.08, b * (D / 2 - sw), meioFio); P.caixa(0.12, 0.16, sw, a * (W / 2 - sw), 0.08, b * (D / 2 - sw / 2), meioFio); });
      /* faixas de pedestres (zebradas) nas 4 entradas: listras de 40 cm a cada 80 cm, 3 m de largura de travessia (o mínimo do manual de sinalização).
         [379ª] Ficam na boca de cada rua, entre as calçadas das esquinas. CAUSA: iam 4 m para dentro do cruzamento; no de ruas a pista tem 7 m, e as quatro faixas
         se cruzavam no meio, formando um quadriculado branco. */
      const zebra = (eixoX, pos, larg) => { for (let s = -larg / 2 + 0.4; s <= larg / 2 - 0.4; s += 0.8) { if (eixoX) P.caixa(sw - 0.2, 0.006, 0.4, pos, 0.034, s, branco); else P.caixa(0.4, 0.006, sw - 0.2, s, 0.034, pos, branco); } };
      [-1, 1].forEach((k) => { zebra(true, k * (W / 2 - sw / 2), D - 2 * sw); zebra(false, k * (D / 2 - sw / 2), W - 2 * sw); });
      return;
    }
    const pista = D - 2 * sw;
    P.caixa(W, 0.03, pista, 0, 0.015, 0, asf);
    /* [268ª] calçada com os buracos das escadas do metrô (window.ViasFuros, js/objetos/od-empresa-metro.js) */
    const furos = window.ViasFuros && window.MetroRede ? (window.ViasFuros(c.obj, W, D) || []) : [];
    [-1, 1].forEach((s) => { const z0 = s > 0 ? D / 2 - sw : -D / 2, z1 = z0 + sw; if (furos.length) MetroRede.retMenos({ a0: -W / 2, a1: W / 2, u0: z0, u1: z1 }, furos).forEach((r) => P.caixa(r.a1 - r.a0, 0.15, r.u1 - r.u0, (r.a0 + r.a1) / 2, 0.075, (r.u0 + r.u1) / 2, calc)); else P.caixa(W, 0.15, sw, 0, 0.075, s * (D / 2 - sw / 2), calc); P.caixa(W, 0.16, 0.12, 0, 0.08, s * (D / 2 - sw), meioFio); P.caixa(W, 0.006, 0.1, 0, 0.034, s * (pista / 2 - 0.3), branco); });
    const tracejado = (z) => { for (let x = -W / 2 + 1; x + 3 <= W / 2; x += 9) P.caixa(3, 0.006, 0.12, x + 1.5, 0.034, z, branco); };
    if (tipo === 'avenida') {
      P.caixa(W, 0.15, 2, 0, 0.075, 0, rep(c, 'grama', 64, 64, DES.grama, W / 2, 1)); [-1, 1].forEach((s) => P.caixa(W, 0.16, 0.12, 0, 0.08, s * 1.0, meioFio));
      [-1, 1].forEach((s) => tracejado(s * (1 + 3.5)));
    } else { [-0.1, 0.1].forEach((dz) => P.caixa(W, 0.006, 0.1, 0, 0.034, dz, amarelo)); }
  }

  // ─────────────────────────── semáforo (ciclo animado) ───────────────────────────
  const _semaforos = new Set();
  function lente(P, x, y, z, cor, nome, ry) { return P.sub(x, y, z, { parte: 'lente_' + nome, ry: ry || 0 }, (Q) => { Q.cil(0.1, 0.1, 0.03, 0, 0, 0, Q.K.emissor(cor, 0.15), { rx: Math.PI / 2, seg: 16 }); Q.caixa(0.26, 0.02, 0.16, 0, 0.12, 0.08, Q.K.plastico(0x111111)); }); }
  function grupoFocal(P, c, x, y, z, ry) {
    const f = (lx, ly, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), y + ly, z - lx * Math.sin(ry) + lz * Math.cos(ry)];
    P.caixa(0.34, 1.0, 0.24, ...f(0, 0, 0), c.K.plastico(0x1a1a1a), { ry }); P.caixa(0.5, 1.15, 0.02, ...f(0, 0, -0.13), c.K.plastico(0x111111), { ry });   /* anteparo (back plate) */
    [['vermelho', 0xff2a2a, 0.32], ['amarelo', 0xffb000, 0], ['verde', 0x22e36a, -0.32]].forEach(([n, cor, dy]) => lente(P, ...f(0, dy, 0.13), cor, n, ry));
  }
  function semaforo(P, c, tipo) {
    const { K } = c, poste = K.pintado(0x3a3f45);
    if (tipo === 'pedestre') { P.cil(0.06, 0.06, 2.9, 0, 1.45, 0, poste, { seg: 10 }); pedestre(P, c, 0, 2.55, 0.12); return; }
    if (tipo === 'coluna') { P.cil(0.08, 0.08, 3.2, 0, 1.6, 0, poste, { seg: 12 }); grupoFocal(P, c, 0, 3.0, 0.15, 0); pedestre(P, c, 0, 2.0, -0.14, Math.PI); return; }
    P.cil(0.11, 0.13, 5.4, 0, 2.7, 0, poste, { seg: 14 }); P.cil(0.06, 0.07, 4.6, 2.3, 5.2, 0, poste, { rz: Math.PI / 2, seg: 10 }); P.tubo([[0, 4.4, 0], [1.2, 5.15, 0]], 0.03, poste, { seg: 6 });
    P.caixa(0.08, 0.26, 0.08, 4.2, 5.12, 0, poste); P.cil(0.05, 0.05, 0.16, 0, 3.1, 0.14, poste, { rx: Math.PI / 2, seg: 8 });   /* [378ª] suportes dos dois focos (o do braço pendia no ar) */
    grupoFocal(P, c, 4.2, 4.55, 0, 0); grupoFocal(P, c, 0, 3.1, 0.2, 0);   /* um no braço (sobre a pista) e um repetidor na coluna */
    pedestre(P, c, 0.16, 2.6, 0, Math.PI / 2); P.caixa(0.12, 0.2, 0.1, 0.12, 1.15, 0.05, K.pintado(0xf2c230)); P.cil(0.03, 0.03, 0.02, 0.12, 1.18, 0.11, K.emissor(0xf8fafc, 0.6), { rx: Math.PI / 2, seg: 10 });   /* botoeira */
  }
  function pedestre(P, c, x, y, z, ry) {
    ry = ry || 0; const f = (lx, ly, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), y + ly, z - lx * Math.sin(ry) + lz * Math.cos(ry)];
    P.caixa(0.3, 0.62, 0.2, ...f(0, 0, 0), c.K.plastico(0x1a1a1a), { ry });
    [['pvermelho', 0xff2a2a, 0.15], ['pverde', 0x22e36a, -0.15]].forEach(([n, cor, dy]) => P.sub(...f(0, dy, 0.105), { parte: 'lente_' + n, ry }, (Q) => { Q.caixa(0.22, 0.22, 0.01, 0, 0, 0, Q.K.emissor(cor, 0.15)); }));
  }
  /* [379ª] Cada luz são duas peças no mesmo lugar, a apagada e a acesa, e o que muda é qual das duas aparece. Trocar o brilho do material tirava a peça da malha única a cada
     fase (e a célula de 12 m era refeita quando ela voltava); aparecer e sumir não custa nada na malha das partes. São dois materiais por cor, para todos os semáforos. */
  const LUZ = new WeakMap();
  window.addEventListener('od:motor-fechado', (e) => LUZ.delete(e.detail.eng));   /* [379ª] */
  function parDeLuz(eng, m) { let L = LUZ.get(eng); if (!L) { L = new Map(); LUZ.set(eng, L); } const k = m.emissive.getHex(); let q = L.get(k); if (!q) { const f = (i) => { const n = m.clone(); n.userData = {}; n.emissiveIntensity = i; return n; }; q = { on: f(2.6), off: f(0.08) }; L.set(k, q); } return q; }
  function depoisSemaforo(g, c) {
    if (c.wf) return; const L = {}, ms = [], T = c.T;
    g.traverse((x) => { const pt = x.userData && x.userData.parte; if (!pt || pt.indexOf('lente_') !== 0) return; x.traverse((m) => { if (m.isMesh && m.material && m.material.emissive && m.material.emissive.getHex()) ms.push([pt.slice(6), m]); }); });
    ms.forEach(([n, m]) => {
      const q = parDeLuz(c.engine, m.material), pai = m.parent, ac = new T.Mesh(m.geometry, q.on), gA = new T.Group(), gB = new T.Group(); m.material = q.off; ac.position.copy(m.position); ac.quaternion.copy(m.quaternion); ac.scale.copy(m.scale); ac.castShadow = m.castShadow; ac.receiveShadow = m.receiveShadow;
      ac.userData = Object.assign({}, m.userData, { semAssar: true }); m.userData.semAssar = true; gB.visible = false; gA.add(m); gB.add(ac); pai.add(gA); pai.add(gB); (L[n] = L[n] || []).push([gB, gA]);
    });
    let fase = c.obj.semaforo && isFinite(+c.obj.semaforo.fase) ? +c.obj.semaforo.fase : 0; if (!fase) { const s = String(c.obj.id || ''); for (let i = 0; i < s.length; i++) fase = (fase * 31 + s.charCodeAt(i)) % 58; }
    _semaforos.forEach((S) => { if (S.obj.id === c.obj.id) _semaforos.delete(S); });
    _semaforos.add({ g, obj: c.obj, L, fase, eng: c.engine });
  }
  const CICLO = 58, VERDE = 25, AMARELO = 4;
  function estadoSemaforo(t) { const s = ((t % CICLO) + CICLO) % CICLO; return s < VERDE ? 'verde' : s < VERDE + AMARELO ? 'amarelo' : 'vermelho'; }
  function quadroSemaforos(dt, view, eng) {
    if (!_semaforos.size) return; const agora = performance.now() / 1000;
    _semaforos.forEach((S) => {
      let p = S.g; while (p && p.parent) p = p.parent; if (!S.g.parent || (S.eng && p !== S.eng.scene)) { _semaforos.delete(S); return; }
      const t = agora + S.fase, e = estadoSemaforo(t), s = ((t % CICLO) + CICLO) % CICLO, pedVerde = e === 'vermelho' && !(s > CICLO - 5 && Math.floor(agora * 2) % 2);
      const set = (n, on) => (S.L[n] || []).forEach((q) => { if (q[0].visible !== on) { q[0].visible = on; q[1].visible = !on; } });
      set('vermelho', e === 'vermelho'); set('amarelo', e === 'amarelo'); set('verde', e === 'verde'); set('pverde', pedVerde); set('pvermelho', e !== 'vermelho');
      S.estado = e;
    });
  }

  // ─────────────────────────── mobiliário ───────────────────────────
  function pontoOnibus(P, c) {
    const { K } = c, al = K.metal(0x9aa0a6, 0.35);
    [[-1.8, -0.7], [1.8, -0.7], [-1.8, 0.7], [1.8, 0.7]].forEach(([x, z]) => P.caixa(0.08, 2.5, 0.08, x, 1.25, z, al));
    P.caixa(3.9, 0.1, 1.8, 0, 2.55, 0, K.pintado(0x1f6f3f)); P.caixa(3.6, 1.8, 0.02, 0, 1.3, -0.7, K.vidro(0xcfe3ee, 0.3)); P.caixa(0.02, 1.8, 1.3, -1.8, 1.3, -0.05, K.vidro(0xcfe3ee, 0.3));
    P.caixa(2.6, 0.05, 0.42, 0.2, 0.46, -0.45, K.madeira(0x8a5a33)); [-0.9, 1.3].forEach((x) => P.caixa(0.05, 0.44, 0.38, x, 0.22, -0.45, al));
    P.cil(0.04, 0.04, 3.0, 2.4, 1.5, 0.6, al, { seg: 8 });
    if (!K.wf && window.ODCidade && ODCidade.placa) P.caixa(0.6, 0.6, 0.03, 2.4, 2.75, 0.6, ODCidade.placa(c, 'onibus', 'ÔNIBUS', '#1d4ed8', '#ffffff', 256, 256));
  }
  function hidrante(P, c) {
    const { K } = c, v = K.pintado(0xc81e1e);
    P.cil(0.16, 0.18, 0.08, 0, 0.04, 0, v, { seg: 16 }); P.cil(0.12, 0.13, 0.62, 0, 0.39, 0, v, { seg: 16 }); P.cil(0.15, 0.15, 0.05, 0, 0.72, 0, v, { seg: 16 });
    P.esfera(0.12, 0, 0.744, 0, v, { seg: 14, segV: 8, thetaL: Math.PI / 2 }); P.sub(0, 0.888, 0, { parte: 'f378:volante' }, (Q) => Q.cil(0.03, 0.03, 0.06, 0, 0, 0, K.pintado(0x9ca3af), { seg: 6 }));
    [-1, 1].forEach((s) => { P.cilDeitado(0.05, 0.12, 'x', s * 0.17, 0.5, 0, v, { seg: 12 }); P.sub(s * 0.24, 0.5, 0, { parte: 'f378:tampa' + (s > 0 ? 'D' : 'E') }, (Q) => Q.cilDeitado(0.06, 0.03, 'x', 0, 0, 0, K.pintado(0x9ca3af), { seg: 12 })); P.sub(s * 0.235, 0.5, 0, { parte: 'f378:bico', ry: s * Math.PI / 2 }, () => {}); });   /* [378ª] as tampas saem e a água jorra (E) */
  }
  function arvore(P, c, tipo) {
    const { K } = c, tronco = K.madeira(0x5b3a21);
    P.caixa(1.2, 0.03, 1.2, 0, 0.015, 0, K.metal(0x3f3f46, 0.6));   /* grelha de proteção */
    if (tipo === 'palmeira') {
      P.cil(0.16, 0.22, 8, 0, 4, 0, K.pintado(0x9c958a), { seg: 12 }); P.cil(0.2, 0.17, 1.2, 0, 8.4, 0, K.planta(0x3f6d2b), { seg: 10 });
      for (let a = 0; a < 10; a++) { const an = a / 10 * TAU; P.caixa(2.6, 0.03, 0.45, Math.cos(an) * 1.2, 8.7, -Math.sin(an) * 1.2, K.planta(0x356b2a), { ry: an, rz: -0.5 }); }
      return;
    }
    const copa = tipo === 'ipe' ? K.planta(0xf2c230) : K.planta(0x3e7a2e);
    P.cil(0.13, 0.2, 3.0, 0, 1.5, 0, tronco, { seg: 10 });
    /* [363ª G] "transição entre o tronco e os ramos [...] mais natural": os 2 galhos eram tubos retos saindo do eixo do tronco (corte reto na casca).
       Agora nascem dentro do tronco, encostados na casca, engrossam na base com o "colar" e afinam ao se abrir. */
    [[0.7, 3.4, 0.2, 2.4], [-0.6, 3.5, -0.3, 2.6]].forEach(([x, y, z, y0]) => { const a = Math.atan2(z, x), ca = Math.cos(a), sa = Math.sin(a), rt = 0.2 + (0.13 - 0.2) * y0 / 3;
      P.tubo([[ca * 0.02, y0 - 0.35, sa * 0.02], [ca * rt * 0.8, y0 - 0.05, sa * rt * 0.8], [ca * (rt + 0.2), y0 + 0.3, sa * (rt + 0.2)]], 0.1, tronco, { curvo: true, seg: 7 });
      P.tubo([[ca * rt * 0.8, y0 - 0.05, sa * rt * 0.8], [ca * (rt + 0.2), y0 + 0.3, sa * (rt + 0.2)], [x, y, z]], 0.065, tronco, { curvo: true, seg: 6 });
      P.esfera(1, ca * rt * 0.9, y0 - 0.05, sa * rt * 0.9, tronco, { seg: 8, segV: 6, sx: 0.12, sy: 0.22, sz: 0.12 }); });
    [[0, 4.1, 0, 1.7], [0.9, 3.7, 0.4, 1.2], [-0.9, 3.8, -0.4, 1.25], [0.2, 3.6, -1.0, 1.1], [-0.3, 3.6, 1.0, 1.1]].forEach(([x, y, z, r]) => P.esfera(r, x, y, z, copa, { seg: 12, segV: 8 }));
  }

  // ─────────────────────────── registro ───────────────────────────
  const ICONES = {
    'via-urbana': '<path d="M4 3l-2 18M20 3l2 18"/><path d="M12 4v3M12 10v3M12 16v3"/>',
    semaforo: '<rect x="8" y="2" width="8" height="15" rx="2"/><circle cx="12" cy="6" r="1.5"/><circle cx="12" cy="10" r="1.5"/><circle cx="12" cy="14" r="1"/><path d="M12 17v5"/>',
    'ponto-onibus': '<path d="M3 6h18M5 6v14M19 6v14"/><path d="M7 15h10"/>',
    hidrante: '<path d="M8 21h8M9 21V9h6v12M8 9h8M10 9a2 2 0 0 1 4 0M6 13h3M15 13h3"/>',
    'arvore-urbana': '<circle cx="12" cy="9" r="6"/><path d="M12 15v7M8 22h8"/>',
  };
  function garantirCategoria() { const C = window.ObjCategorias; if (!C || !C.CATEGORIAS || C.CATEGORIAS.some((x) => x.id === 'cidade')) return; const i = C.CATEGORIAS.findIndex((x) => x.id === 'outros'); C.CATEGORIAS.splice(i < 0 ? C.CATEGORIAS.length : i, 0, { id: 'cidade', label: 'Objetos da cidade', cor: '#f97316', icone: '🏙️' }); }
  function reg(tipo, rotulo, cor, def) {
    garantirCategoria(); const m0 = def.modelos[def.padrao];
    if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar(tipo, { rotulo, categoria: 'cidade', especial: true, perfil: { w: m0.w, d: m0.d, h: m0.h, y0: 0, color: cor }, icone: ICONES[tipo], build: () => true });
    if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(tipo, 'cidade');
    registrar(tipo, Object.assign({ rotulo }, def));
  }
  reg('via-urbana', 'Rua / avenida / cruzamento', 0x3b3e42, { padrao: 'rua', naoApoio: true, semEmpilhar: true, modelos: {
    rua: { rotulo: 'Rua de mão dupla — 2 faixas de 3,5 m + calçadas de 3 m (13 m), trecho de 30 m', info: 'Comprimento = largura do objeto (eixo x); dupla amarela contínua no eixo', w: 30, d: 13, h: 0.16, build: (P, c) => via(P, c, 'rua') },
    avenida: { rotulo: 'Avenida — 2 × 2 faixas de 3,5 m + canteiro de 2 m + calçadas de 3,5 m (23 m), trecho de 40 m', w: 40, d: 23, h: 0.16, build: (P, c) => via(P, c, 'avenida') },
    cruzamento: { rotulo: 'Cruzamento com faixas de pedestres (13 × 13 m; ajuste para 23 m na avenida)', w: 13, d: 13, h: 0.16, build: (P, c) => via(P, c, 'cruzamento') },
  } });
  reg('semaforo', 'Semáforo', 0x3a3f45, { padrao: 'veicular', semEmpilhar: true, naoApoio: true, modelos: {
    veicular: { rotulo: 'Semáforo veicular de braço projetado (5,4 m, braço de 4,5 m) + pedestre + botoeira', info: 'Ciclo: verde 25 s, amarelo 4 s, vermelho 29 s', w: 4.8, d: 0.5, h: 5.4, build: (P, c) => semaforo(P, c, 'veicular'), depois: depoisSemaforo },
    coluna: { rotulo: 'Semáforo de coluna (3,2 m) com repetidor de pedestre', w: 0.5, d: 0.5, h: 3.6, build: (P, c) => semaforo(P, c, 'coluna'), depois: depoisSemaforo },
    pedestre: { rotulo: 'Semáforo de pedestre (2,9 m)', w: 0.4, d: 0.4, h: 2.9, build: (P, c) => semaforo(P, c, 'pedestre'), depois: depoisSemaforo },
  } });
  reg('ponto-onibus', 'Ponto de ônibus (abrigo)', 0x1f6f3f, { padrao: 'abrigo', naoApoio: true, modelos: { abrigo: { rotulo: 'Abrigo de ônibus 3,9 × 1,8 m com vidro, banco e placa', w: 4.9, d: 1.8, h: 3.1, build: pontoOnibus } } });
  reg('hidrante', 'Hidrante de coluna', 0xc81e1e, { padrao: 'coluna', naoApoio: true, modelos: { coluna: { rotulo: 'Hidrante de coluna com 2 saídas (0,9 m)', w: 0.55, d: 0.35, h: 0.92, build: hidrante } } });
  reg('arvore-urbana', 'Árvore urbana', 0x3e7a2e, { padrao: 'sibipiruna', naoApoio: true, modelos: {
    sibipiruna: { rotulo: 'Sibipiruna (copa verde, 5,8 m)', w: 3.6, d: 3.6, h: 5.8, build: (P, c) => arvore(P, c, 'copa') },
    ipe: { rotulo: 'Ipê-amarelo florido (5,8 m)', w: 3.6, d: 3.6, h: 5.8, build: (P, c) => arvore(P, c, 'ipe') },
    palmeira: { rotulo: 'Palmeira imperial (9 m)', w: 4.5, d: 4.5, h: 9.2, build: (P, c) => arvore(P, c, 'palmeira') },
  } });
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadroSemaforos);
  /** [378ª] botoeira do pedestre: adianta o amarelo (nunca menos de 3 s de verde para os carros). Os semáforos do mesmo cruzamento (até 45 m) andam
   *  juntos, senão as duas vias poderiam abrir ao mesmo tempo. "Para objetos que deveriam ter algum funcionamento mecânico ou outro tipo, porém não
   *  tem […] Implemente uma funcionalidade": o poste tinha a botoeira desenhada, sem função. */
  function pedirTravessia(o) {
    const S = [..._semaforos].find((q) => q.obj.id === o.id); if (!S) return null; const t = performance.now() / 1000 + S.fase, s = ((t % CICLO) + CICLO) % CICLO;
    if (s >= VERDE + AMARELO) return 0; const falta = VERDE - s, pula = falta > 3 ? falta - 3 : 0;
    if (pula) _semaforos.forEach((q) => { if (Math.hypot(q.obj.x - o.x, q.obj.y - o.y) < 45 && (q.obj.piso || 0) === (o.piso || 0)) q.fase += pula; }); return Math.max(0, VERDE - s - pula) + AMARELO;
  }
  (function botoeira() { const I = window.Interacao; if (!I || !I.registrar) { setTimeout(botoeira, 400); return; }
    I.registrar({ id: 'botoeira378', prioridade: 13, alvo(m) { const o = m.obj; if (!o || o.tipo !== 'semaforo' || m.dist > 4) return null; return { rotulo: 'apertar a botoeira (travessia de pedestre)', executar: () => { const r = pedirTravessia(o); try { UnifiedAudioManager.clique(o.id, 0.6, false); } catch (e) { /* sem áudio */ } if (window.Utils && Utils.toast) Utils.toast(r == null ? '🚦 Este semáforo ainda não entrou no ciclo.' : r > 0 ? '🚶 Pedido registrado: verde para o pedestre em ' + Math.ceil(r) + ' s.' : '🚶 O sinal já está verde para o pedestre: atravesse.', { duration: 2600 }); } }; } });
  })();
  window.ODVias = { estadoSemaforo, semaforos: _semaforos, CICLO, pedirTravessia };
})();
