/* js/hidraulica-pecas-376.js — [376ª] PEÇAS QUE FALTAVAM PARA MONTAR TODA A REDE HIDRÁULICA (window.HidPecas376)
 *
 * Pedido: "Certifique-se de que no catálogo há peças que encaixam e é possível construir toda a rede hidráulica."
 *
 * CAUSA: com o que havia não dava para fechar uma instalação: (1) quase toda conexão só existia DEITADA (não dava para pôr um tê, uma luva ou um
 * registro numa prumada, nem descer do teto com um joelho); (2) faltava a peça do ponto de uso — o joelho LR com bucha de latão, onde a rosca do
 * chuveiro entra —, e também registro de gaveta, registro de pressão, união, cruzeta, curva longa, válvula de retenção, hidrômetro, flange da
 * caixa d'água, junção 45° e a caixa sifonada; (3) a boca com rosca dos joelhos e tês tinha um sextavado aberto (faces invisíveis).
 *
 * O QUE FAZ: 11 peças novas no tipo "hidraulica364" (medidas da linha soldável), a POSIÇÃO de qualquer conexão (deitada, em pé, ramal para
 * baixo/cima, em js/hidraulica-364f.js) e a boca torneada, com a rosca em hélice, em todos os joelhos e tês.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const HP = () => window.HidPecas375, KIT = () => window.PiaKit363, Q45 = Math.SQRT1_2;

  /* ═════════════ forma (portas e caminho da água), deitada ═════════════ */
  const FORMA = {
    joelho_lr(r, c) { const A = c.A, q = A / 2 - c.rb(c.a); r.portas = [c.P('a', [-A / 2, c.yA, -q], [-1, 0, 0], c.a), c.P('b', [q, c.yA, A / 2], [0, 0, 1], c.b, 'b')]; r.canto = [q, c.yA, -q]; r.cam = [[[-A / 2, c.yA, -q], [q, c.yA, -q], [q, c.yA, A / 2]]]; r.W = r.D = A; },
    curva90(r, c) { const A = c.A * 1.8, q = A / 2 - c.rb(c.a); r.portas = [c.P('a', [-A / 2, c.yA, -q], [-1, 0, 0], c.a), c.P('b', [q, c.yA, A / 2], [0, 0, 1], c.a)]; r.canto = [q, c.yA, -q]; r.cam = [[[-A / 2, c.yA, -q], [q * 0.4, c.yA, -q], [q * 0.85, c.yA, -q * 0.85], [q, c.yA, -q * 0.4], [q, c.yA, A / 2]]]; r.W = r.D = A; },
    te_lr(r, c) { const A = c.A, z = -A / 4; r.portas = [c.P('a', [-A / 2, c.yA, z], [-1, 0, 0], c.a), c.P('b', [A / 2, c.yA, z], [1, 0, 0], c.a), c.P('c', [0, c.yA, z + A / 2], [0, 0, 1], c.b, 'b')]; r.centro = [0, c.yA, z]; r.cam = [[[-A / 2, c.yA, z], [A / 2, c.yA, z]], [[0, c.yA, z], [0, c.yA, z + A / 2]]]; r.W = A; r.D = A * 0.75 + c.rb(c.a); },
    cruzeta(r, c) { const A = c.A, y = c.yA; r.portas = [c.P('a', [-A / 2, y, 0], [-1, 0, 0], c.a), c.P('b', [A / 2, y, 0], [1, 0, 0], c.a), c.P('c', [0, y, A / 2], [0, 0, 1], c.a), c.P('d', [0, y, -A / 2], [0, 0, -1], c.a)]; r.centro = [0, y, 0]; r.cam = [[[-A / 2, y, 0], [A / 2, y, 0]], [[0, y, -A / 2], [0, y, A / 2]]]; r.W = r.D = A; },
    juncao45(r, c) { const y = c.yA, da = c.de(c.a), db = c.de(c.b), L = 2 * c.lb(c.a) + db * 1.5 + 0.03, s = da * 0.72 + db * 0.5 + c.lb(c.b); r.portas = [c.P('a', [-L / 2, y, 0], [-1, 0, 0], c.a), c.P('b', [L / 2, y, 0], [1, 0, 0], c.a), c.P('c', [-s * Q45 + db * 0.4, y, s * Q45], [-Q45, 0, Q45], c.b)]; r.centro = [db * 0.4, y, 0]; r.cam = [[[-L / 2, y, 0], [L / 2, y, 0]], [[-s * Q45 + db * 0.4, y, s * Q45], [db * 0.4, y, 0]]]; r.W = L; r.D = 2 * s * Q45 + c.rb(c.b) * 2; },
    uniao(r, c) { reta(r, c, 0.024, 0); }, registro_gaveta(r, c) { reta(r, c, 0.03, 0.07); }, registro_pressao(r, c) { reta(r, c, 0.034, 0); r.D = 2 * r.portas[0].p[1] + 0.14; }, retencao(r, c) { reta(r, c, 0.036, 0.004); },
    flange_caixa(r, c) { reta(r, c, 0.02, 0.02); },
    hidrometro(r, c) { const L = 0.19, y = 0.045; r.portas = [c.P('a', [-L / 2, y, 0], [-1, 0, 0], c.a), c.P('b', [L / 2, y, 0], [1, 0, 0], c.a)]; r.cam = [[[-L / 2, y, 0], [L / 2, y, 0]]]; r.W = L; r.H = 0.115; r.D = 0.095; },
    ralo(r, c) { const y = -0.07; r.portas = [c.P('a', [-0.09, y, 0], [-1, 0, 0], c.a)]; r.cam = [[[0, -0.004, 0], [0, y, 0], [-0.09, y, 0]]]; r.W = 0.15; r.D = 0.15; r.H = 0.008; },
  };
  function reta(r, c, meio, mais) { const L = c.lb(c.a) + c.lb(c.b) + meio, y = Math.max(c.rb(c.a), c.rb(c.b)) + (meio > 0.024 ? 0.004 : 0.008); r.portas = [c.P('a', [-L / 2, y, 0], [-1, 0, 0], c.a, 'a'), c.P('b', [L / 2, y, 0], [1, 0, 0], c.b, 'b')]; r.cam = [[[-L / 2, y, 0], [L / 2, y, 0]]]; r.W = L; r.H = 2 * y + mais; r.D = 2 * y; }

  /* ═════════════ 3D ═════════════ */
  const util = (M) => { M.lbDe = M.lbDe || ((pt) => M.lb(pt.dn) * (pt.curta || 1)); return M; };
  /** Boca torneada (bolsa soldável, rosca fêmea sextavada ou rosca macho em hélice) no ponto da porta, entrando para dentro da peça. */
  function ponta(P, T, K, pt, mat, M, latao) {
    util(M); const b = HP().boca(M, pt), e = M.esp(pt.dn), rI = M.de(pt.dn) / 2 - e, fim = b.macho ? [[b.L, rI]] : [[b.L, b.r], [b.L, rI]];
    const pf = b.fora.concat(fim, b.dentro.slice().reverse()), g = HP().torneado(T, pf, { passo: b.p, zona: b.zona, seg: 24 }), n = new T.Vector3(-pt.n[0], -pt.n[1], -pt.n[2]);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), n)); P.add(g, mat, pt.p[0], pt.p[1], pt.p[2], { tinta: true });
    if (pt.ponta === 'junta') { const j = HP().torneado(T, [[0.005, rI + e + 0.0014], [0.012, rI + e + 0.0014], [0.012, rI + e - 0.0004], [0.005, rI + e - 0.0004]], { seg: 24 }); j.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), n)); P.add(j, K.borracha(0x1a1a1a), pt.p[0], pt.p[1], pt.p[2]); }
    if (latao) { const r0 = M.de(pt.dn) / 2, l = HP().torneado(T, [[-0.0006, r0 - 0.0003], [-0.0006, r0 + 0.0022], [0.0004, r0 + 0.0022], [0.0004, r0 - 0.0003]], { seg: 24 }); l.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), n)); P.add(l, K.pintado(0xc9a24a), pt.p[0], pt.p[1], pt.p[2]); }   /* face da bucha de latão */
    return [pt.p[0] + n.x * b.L, pt.p[1] + n.y * b.L, pt.p[2] + n.z * b.L];
  }
  /** Peça reta de um só perfil: boca A + meio + boca B. */
  function corpoReto(P, T, M, f, meio, mat) {
    util(M); const A = f.portas[0], B = f.portas[1], L = B.p[0] - A.p[0], a = HP().boca(M, A), b = HP().boca(M, B), v = HP().vira, rI = Math.min(M.de(A.dn) / 2 - M.esp(A.dn) * (a.macho ? 2.1 : 1), M.de(B.dn) / 2 - M.esp(B.dn) * (b.macho ? 2.1 : 1));
    const pf = a.fora.concat(meio(a, b, L), v(b.fora, L), v(b.dentro, L).reverse(), [[L - b.L * (b.macho ? 0.8 : 1), rI], [a.L * (a.macho ? 0.95 : 1), rI]], a.dentro.slice().reverse());
    P.add(HP().torneado2(T, pf, a.p || b.p || 0, a.zona, b.zona && [L - b.zona[1], L - b.zona[0]], L / 2), mat, A.p[0], A.p[1], A.p[2], { tinta: true }); return { a, b, L, rI };
  }
  const MV = (o) => Object.assign({ chave: 'registro364', tipo: 'porta', legado: true, rotulos: ['abrir o registro', 'fechar o registro'] }, o);
  /** Volante de gaveta: aro + 5 raios + porca. */
  function volante(Q, K, R, mat) { Q.toro(R, 0.0036, 0, 0, 0, mat, { rx: Math.PI / 2, seg: 28, segT: 8 }); for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; Q.caixa(R - 0.004, 0.004, 0.006, Math.cos(a) * R * 0.5, 0, -Math.sin(a) * R * 0.5, mat, { ry: a, semArred: true }); } Q.cil(0.009, 0.009, 0.007, 0, 0, 0, mat, { seg: 16 }); Q.cil(0.0045, 0.0045, 0.005, 0, 0.006, 0, K.pintado(0xc9ced3), { seg: 6 }); }
  /** Manopla de registro de pressão (cruzeta de 4 braços), eixo +Z. */
  function manopla(Q, K, mat, cor) { Q.cil(0.013, 0.0155, 0.02, 0, 0, 0.01, mat, { rx: Math.PI / 2, seg: 20 }); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; Q.caixa(0.022, 0.009, 0.011, Math.cos(a) * 0.019, Math.sin(a) * 0.019, 0.011, mat, { rz: a, r: 0.004 }); } Q.cil(0.0085, 0.0085, 0.0012, 0, 0, 0.0206, K.plastico(cor || 0x1d4ed8, 0.4), { rx: Math.PI / 2, seg: 18 }); }

  let _dial = null;
  function mostrador(T, o) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'); const t = new T.CanvasTexture(cv); if ('colorSpace' in t && T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace;
    const m = new T.MeshBasicMaterial({ map: t }); m.userData.odCompartilhado = true; m.userData.manterTextura = true; const D = { cv, g, t, m, id: o.id, v: null }; pinta(D, +o.litros376 || 0); (_dial = _dial || new Map()).set(o.id, D); return m;
  }
  function pinta(D, litros) {
    const r = Math.floor(litros * 10); if (D.v === r) return; D.v = r; const g = D.g; g.fillStyle = '#f8fafc'; g.beginPath(); g.arc(128, 128, 128, 0, 7); g.fill(); g.fillStyle = '#111'; g.textAlign = 'center'; g.font = '600 17px system-ui'; g.fillText('m³', 214, 105);
    const s = String(Math.floor(litros)).padStart(7, '0').slice(-7); for (let i = 0; i < 7; i++) { g.fillStyle = i < 4 ? '#111' : '#b91c1c'; g.fillRect(24 + i * 27, 74, 24, 38); g.fillStyle = '#fff'; g.font = '600 27px ui-monospace,monospace'; g.fillText(s[i], 36 + i * 27, 103); }
    g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.arc(128, 175, 42, 0, 7); g.stroke(); g.font = '13px system-ui'; g.fillStyle = '#111'; for (let i = 0; i < 10; i++) { const a = i / 10 * 6.2832 - 1.5708; g.fillText(i, 128 + Math.cos(a) * 32, 180 + Math.sin(a) * 32); } const a = (litros % 1) * 6.2832 - 1.5708; g.strokeStyle = '#dc2626'; g.lineWidth = 4; g.beginPath(); g.moveTo(128 - Math.cos(a) * 8, 175 - Math.sin(a) * 8); g.lineTo(128 + Math.cos(a) * 30, 175 + Math.sin(a) * 30); g.stroke(); D.t.needsUpdate = true;
  }
  /* o hidrômetro conta enquanto a água passa (vazão somada dos aparelhos abertos: chuveiro 6 L/min, torneira 8, ponta livre 15) */
  /* [378ª] com a simulação de água ligada, marca os litros que passaram por ele (antes somava uma vazão fixa por aparelho aberto na casa toda) */
  (function liga(n) { const A = window.Agua378; if (!A || !A.ouvir) { if (n < 200) setTimeout(() => liga(n + 1), 300); return; } A.ouvir((R) => { if (!R || !R.canos || !_dial || !_dial.size) return; _dial.forEach((D, id) => { const c = R.canos.get(id); if (c && c.vaz > 1e-5) pinta(D, +c.pc.o.litros376 || 0); }); }); })(0);
  setInterval(() => { if (window.Agua378 && Agua378.cfg().ativo !== false) return; const H = window.Hidraulica364, fl = H && H.est.fluxo; if (!fl || !fl.medidos || !fl.medidos.size) return; const q = fl.derrames.length * 15 + fl.jatos.length * 8 + [...fl.consumo.keys()].reduce((s, id) => s + (window.Chuveiros376 ? Chuveiros376.vazaoDe(id) : 6), 0); if (!q) return; fl.medidos.forEach((pc) => { pc.o.litros376 = (+pc.o.litros376 || 0) + q / 60 * 0.5; const D = _dial && _dial.get(pc.o.id); if (D) pinta(D, pc.o.litros376); }); }, 500);

  function montar(P, c, k, f, M) {
    if (!FORMA[k] || !HP() || !KIT()) return false; const { K, T, obj } = c, kit = KIT(), lin = M.linha(obj), A = f.portas[0], B = f.portas[1], a = A.dn, m = lin === 'esgoto' ? K.plastico(M.LINHAS.esgoto.cor, 0.4) : K.plastico(M.LINHAS[lin].cor, 0.5);
    const lat = K.pintado(0xb8923f), cr = K.pintado(0xccd2d8), cz = K.pintado(0xc9ced3), rC = M.de(a) / 2 + 0.0015, rI = M.de(a) / 2 - M.esp(a), V = (p) => new T.Vector3(p[0], p[1], p[2]);
    if (f.canto) {
      const iA = ponta(P, T, K, A, m, M), iB = ponta(P, T, K, B, m, M, k === 'joelho_lr'), C = V(f.canto), nA = V(A.n), nB = V(B.n), R = Math.min(C.distanceTo(V(iA)), C.distanceTo(V(iB))) * (k === 'curva90' ? 0.98 : 0.7), pa = C.clone().addScaledVector(nA, R), pb = C.clone().addScaledVector(nB, R), cv = new T.CurvePath();
      if (pa.distanceTo(V(iA)) > 1e-4) cv.add(new T.LineCurve3(V(iA), pa)); const h = R * 0.5523; cv.add(new T.CubicBezierCurve3(pa, pa.clone().addScaledVector(nA, -h), pb.clone().addScaledVector(nB, -h), pb)); if (pb.distanceTo(V(iB)) > 1e-4) cv.add(new T.LineCurve3(pb, V(iB)));
      const rB = Math.min(rI, M.de(B.dn) / 2 - M.esp(B.dn)); P.add(kit.tuboOco(T, cv, rC, rB, { seg: 28, radial: 22 }), m, 0, 0, 0, { tinta: true }); return true;
    }
    if (f.centro) {
      const p = f.portas.map((pt, i) => ponta(P, T, K, pt, m, M, k === 'te_lr' && i === 2)); P.add(kit.tuboOco(T, [p[0], p[1]], rC, rI, { seg: 2, radial: 24 }), m, 0, 0, 0, { tinta: true });
      for (let i = 2; i < p.length; i++) { const n = f.portas[i].n, r2 = M.de(f.portas[i].dn) / 2, d0 = k === 'juncao45' ? rC * 0.7 : rC * 0.86, ini = f.centro.map((v, j) => v + n[j] * d0); P.add(kit.tuboOco(T, [ini, p[i]], r2 + 0.0015, r2 - M.esp(f.portas[i].dn), { seg: 2, radial: 24 }), m, 0, 0, 0, { tinta: true }); }
      return true;
    }
    const y = A.p[1];
    if (k === 'uniao') { corpoReto(P, T, M, f, (q, w, L) => { const h = q.r + 0.0065, x0 = q.L + 0.001, x1 = L - w.L - 0.001; return [[x0, q.r], [x0, h, 2], [x1, h, 2], [x1, w.r]]; }, m); return true; }
    if (k === 'registro_gaveta') {
      const d = corpoReto(P, T, M, f, (q, w, L) => { const R = q.r + 0.004; return [[q.L + 0.0005, R, 2], [q.L + 0.006, R, 2], [q.L + 0.008, R - 0.0015], [L / 2 - 0.007, R + 0.002], [L / 2 + 0.007, R + 0.002], [L - w.L - 0.008, R - 0.0015], [L - w.L - 0.006, R, 2], [L - w.L - 0.0005, R, 2]]; }, lat), R = d.a.r + 0.005;
      P.torno([[0, 0], [R * 0.75, 0], [R * 0.72, 0.012], [R * 0.5, 0.02], [0.0085, 0.03], [0.0085, 0.036], [0, 0.036]], 0, y + R * 0.6, 0, lat, { seg: 20 }); P.cil(0.0112, 0.0112, 0.007, 0, y + R * 0.6 + 0.0345, 0, lat, { seg: 6 });
      P.sub(0, y + R * 0.6 + 0.036, 0, { movel: MV({ eixo: 'y', angulo: Math.PI * 1.5 }) }, (Q) => { Q.cil(0.0042, 0.0042, 0.03, 0, 0.012, 0, cz, { seg: 10 }); Q.sub(0, 0.026, 0, {}, (S) => volante(S, K, 0.029, K.pintado(0xb91c1c))); });
      return true;
    }
    if (k === 'registro_pressao') {
      const d = corpoReto(P, T, M, f, (q, w, L) => { const R = q.r + 0.003; return [[q.L + 0.001, q.r], [q.L + 0.005, R], [L / 2 - 0.01, R + 0.003], [L / 2 + 0.01, R + 0.003], [L - w.L - 0.005, R], [L - w.L - 0.001, w.r]]; }, lat), z0 = d.a.r + 0.001;
      P.add(HP().torneado(T, [[0, 0], [0, 0.0135], [0.012, 0.0135], [0.012, 0.0115], [0.045, 0.0115], [0.045, 0]], { seg: 20 }), lat, 0, y, z0 - 0.004, { ry: -Math.PI / 2 });
      P.add(HP().torneado(T, [[0, 0.0122], [0, 0.031], [0.0015, 0.0325], [0.006, 0.027], [0.02, 0.0165], [0.022, 0.0122]], { seg: 32 }), cr, 0, y, z0 + 0.02, { ry: -Math.PI / 2 });   /* canopla cônica: encosta no azulejo */
      P.sub(0, y, z0 + 0.0425, { movel: MV({ eixo: 'z', angulo: Math.PI * 0.75 }) }, (Q) => manopla(Q, K, cr, lin === 'quente' ? 0xdc2626 : 0x1d4ed8)); return true;
    }
    if (k === 'retencao') {
      const d = corpoReto(P, T, M, f, (q, w, L) => { const R = q.r + 0.0045; return [[q.L + 0.0005, R, 2], [q.L + 0.007, R, 2], [q.L + 0.009, R - 0.001], [L / 2, R + 0.003], [L - w.L - 0.009, R - 0.001], [L - w.L - 0.007, R, 2], [L - w.L - 0.0005, R, 2]]; }, lat);
      const s = new T.Shape(); [[-0.011, -0.002], [0.002, -0.002], [0.002, -0.0055], [0.011, 0], [0.002, 0.0055], [0.002, 0.002], [-0.011, 0.002]].forEach((q, i) => (i ? s.lineTo(q[0], q[1]) : s.moveTo(q[0], q[1]))); P.extrudar(s, 0.004, 0, y + d.a.r + 0.0072, 0, K.pintado(0x111827), { rx: -Math.PI / 2 }); return true;
    }
    if (k === 'flange_caixa') {
      corpoReto(P, T, M, f, (q, w, L) => { const x = q.L + 0.002, R = Math.max(q.r, w.r) + 0.011; return [[x, q.r], [x, R], [x + 0.0045, R], [x + 0.0045, w.r + 0.0005], [L - w.L, w.r]]; }, m); const L = B.p[0] - A.p[0], b = HP().boca(M, B), R = Math.max(M.rb(a), b.r), x = A.p[0] + L - b.L * 0.55;
      P.add(HP().torneado(T, [[0, b.r + 0.0002], [0, R + 0.011, 2], [0.009, R + 0.011, 2], [0.009, b.r + 0.0002]], { seg: 24 }), m, x, y, 0, { tinta: true }); P.add(HP().torneado(T, [[0, b.r + 0.0002], [0, R + 0.009], [0.0025, R + 0.009], [0.0025, b.r + 0.0002]], { seg: 24 }), K.borracha(0x171717), A.p[0] + HP().boca(M, A).L + 0.0066, y, 0); return true;
    }
    if (k === 'hidrometro') {
      corpoReto(P, T, M, f, (q, w, L) => [[q.L + 0.001, q.r + 0.004, 2], [q.L + 0.009, q.r + 0.004, 2], [q.L + 0.011, q.r], [L - w.L - 0.011, w.r], [L - w.L - 0.009, w.r + 0.004, 2], [L - w.L - 0.001, w.r + 0.004, 2]], lat);
      P.torno([[0, -0.03], [0.034, -0.03], [0.043, -0.02], [0.044, 0.028], [0.0465, 0.03], [0.0465, 0.05], [0.041, 0.052], [0.041, 0.0465], [0, 0.0465]], 0, y, 0, K.pintado(0x1d4e89), { seg: 32, tinta: true }); const g = new T.CircleGeometry(0.0405, 32); g.rotateX(-Math.PI / 2); P.add(g, mostrador(T, obj), 0, y + 0.0469, 0, { solta: true });
      P.sub(0, y + 0.052, -0.0455, { movel: { chave: 'tampa376', tipo: 'porta', eixo: 'x', angulo: -1.9, rotulos: ['abrir a tampa do hidrômetro', 'fechar a tampa do hidrômetro'] } }, (Q) => Q.cil(0.045, 0.045, 0.004, 0, 0.003, 0.0455, K.pintado(0x1d4e89), { seg: 32 })); return true;
    }
    if (k === 'ralo') {
      const br = K.plastico(0xf4f4f0, 0.4), yP = A.p[1], g = new T.Shape(); g.moveTo(-0.05, -0.05); g.lineTo(0.05, -0.05); g.lineTo(0.05, 0.05); g.lineTo(-0.05, 0.05); g.closePath();
      for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const h = new T.Path(), x = -0.036 + i * 0.009, z = -0.027 + j * 0.027; h.moveTo(x - 0.0022, z - 0.011); h.lineTo(x - 0.0022, z + 0.011); h.lineTo(x + 0.0022, z + 0.011); h.lineTo(x + 0.0022, z - 0.011); h.closePath(); g.holes.push(h); }
      P.extrudar(g, 0.003, 0, 0.0035, 0, cr, { rx: -Math.PI / 2 }); [[0.108, 0.004, 0, 0.052], [0.108, 0.004, 0, -0.052], [0.004, 0.1, 0.052, 0], [0.004, 0.1, -0.052, 0]].forEach((q) => P.caixa(q[0], 0.006, q[1], q[2], 0.003, q[3], br, { semArred: true }));
      P.add(HP().torneado(T, [[0, 0.049], [0, 0.052], [0.125, 0.052], [0.125, 0], [0.122, 0], [0.122, 0.049]], { seg: 28 }), br, 0, 0, 0, { rz: -Math.PI / 2, tinta: true }); const w = new T.CircleGeometry(0.0485, 24); w.rotateX(-Math.PI / 2); P.add(w, K.plastico(0x33515e, 0.1), 0, yP - 0.012, 0);   /* fecho hídrico */
      const i = ponta(P, T, K, A, br, M); P.add(kit.tuboOco(T, [i, [-0.05, yP, 0]], rC, rI, { seg: 1, radial: 20 }), br, 0, 0, 0); return true;
    }
    return false;
  }
  window.HidPecas376 = { FORMA, ponta, corpoReto, volante, manopla, montar };
})();
