/* =====================================================================================================================
 * fauna-377-vida.js — [377ª] vida própria da fauna refeita: o laço comum e os quadrúpedes
 *
 * PEDIDO: "Sobre a fauna, exceto os gatos e os cachorros, refaça todos os modelos."
 *
 * Aves e morcego ficam em fauna-377-voo.js; cobra, escorpião, aranhas, jamanta e insetos em fauna-377-miudos.js; o cadastro (tipos, painel e a
 * troca dos objetos já gravados) em fauna-377-registro.js. Cada objeto guarda o estado em ST.est[id] (o mapa gravado não muda enquanto o bicho anda).
 * ===================================================================================================================== */
(function () {
  'use strict';
  const F = window.Fauna377; if (!F || !F.posarQuad) return;
  const PI = Math.PI, TAU = PI * 2, cl = F.cl, mix = F.mix, num = (v, d) => (v == null || v === '' || isNaN(+v) ? d : +v), rnd = (a, b) => a + Math.random() * (b - a), dang = (a) => { while (a > PI) a -= TAU; while (a < -PI) a += TAU; return a; }, hip = Math.hypot;
  const V3 = () => window.View3D, mapa = () => { const V = V3(); return (V && V._map) || (window.MapView && MapView._map) || null; };
  const hora = () => { try { return window.TimeManager && TimeManager.hora ? TimeManager.hora() : 12; } catch (e) { return 12; } }, noite = () => { const h = hora(); return h < 6 || h >= 18.5; };
  const TIPOS = { animal361: 'animal', ave361: 'ave', inseto361: 'inseto', aranha361: 'aranha' };
  const ST = { ent: [], t: 0, ult: -9, est: {}, jog: { x: 1e6, y: 0, z: 1e6, v: 0, px: null }, noite: false, erros: 0 };
  const VIVER = {};   /* por espécie de corpo: quad, ave, morcego, cobra… (e, s, dt, dc, eng) */

  /* ═════════════ quem está na cena ═════════════ */
  function scan(eng) {
    const m = mapa(); if (!m || !eng || !eng._group) { ST.ent = []; return; } const antes = new Map(ST.ent.map((e) => [e.root, e])), porId = new Map(), out = []; (m.objects || []).forEach((o) => { if (TIPOS[o.tipo]) porId.set(o.id, o); }); if (!porId.size) { ST.ent = []; return; }
    eng._group.children.forEach((r) => { const o = r.userData && porId.get(r.userData.odObjId); if (!o) return; let e = antes.get(r); if (e) { e.obj = o; out.push(e); return; } let G = null; r.traverse((x) => { if (x.userData && x.userData.fauna377) G = x; }); if (!G) return; const D = G.userData.fauna377; if (!r.userData.base361) r.userData.base361 = { x: r.position.x, y: r.position.y, z: r.position.z, ry: r.rotation.y };
      e = { root: r, obj: o, k: TIPOS[o.tipo], id: D.id, fil: D.fil, bn: D.bn, grupo: D.grupo, kk: D.kk, bnx: D.cx || 0, G, viver: D.viver, b: r.userData.base361, lod: 0 }; out.push(e); });
    ST.ent = out;
  }
  function estado(e) {
    const id = e.obj.id; let s = ST.est[id]; if (s && s.root !== e.root) {   /* objeto refeito (medida ou modelo trocado): continua de onde estava se não mudou de lugar */
      const b = s.base; if (b && b.x === e.b.x && b.z === e.b.z && s.id === e.id && s.fil === e.fil) s.root = e.root; else s = null; }
    if (!s) s = ST.est[id] = { root: e.root, base: e.b, id: e.id, fil: e.fil, ox: 0, oz: 0, oy: 0, h: e.b.ry, v: 0, modo: 'pe', t: rnd(0.3, 2.5), mt: 0, alvo: null, fase: Math.random(), amp: 0, olhaT: 0, olha: 0, pisca: rnd(1, 4), sem: Math.random() * 100 }; return s;
  }

  /* ═════════════ caminho livre ═════════════ */
  const raioDe = (e) => { const q = e.bn && e.bn.E; return Math.max(0.02, (e.obj.profundidade || 0.3) * 0.5) * (q && q.tipo === 'ave' ? 0.6 : 1); };
  function livre(e, x0, z0, x1, z1) {
    const E = window.Esqueleto362, m = mapa(); if (m && E && E.bloqueado && !(E.CFG && E.CFG.colisao === false)) { if (E.bloqueado(m, e.obj.piso || 0, { x: x0, y: z0 }, { x: x1, y: z1 }, Math.min(0.7, raioDe(e)), false, e.ign || (e.ign = new Set([e.obj.id])))) return false; }
    const r = Math.max(raioDe(e), (e.obj.largura || 0.3) * 0.25); for (const o of ST.ent) { if (o === e || o.k === 'inseto' || o.root.position.y - e.root.position.y > 0.6) continue; const p = o.root.position, R = r + Math.max(raioDe(o), (o.obj.largura || 0.3) * 0.25), d1 = hip(p.x - x1, p.z - z1); if (d1 < R && d1 < hip(p.x - x0, p.z - z0)) return false; } return true;
  }
  function novoAlvo(e, s, R, min) { for (let i = 0; i < 9; i++) { const a = Math.random() * TAU, d = R * Math.sqrt(Math.random()), x = Math.cos(a) * d, z = Math.sin(a) * d; if (hip(x - s.ox, z - s.oz) > (min || 0) && livre(e, e.b.x + s.ox, e.b.z + s.oz, e.b.x + x, e.b.z + z)) return [x, z]; } return [rnd(-0.3, 0.3) * R, rnd(-0.3, 0.3) * R]; }
  /** anda em direção ao alvo (deslocamentos em relação ao lugar do objeto); devolve a velocidade que tinha de ter */
  function andar(e, s, dt, alvo, va, giroMax, folga) {
    if (alvo && va > 0) { const hd = Math.atan2(-(alvo[1] - s.oz), alvo[0] - s.ox), dh = dang(hd - s.h); s.h += cl(dh * 3, -giroMax, giroMax) * dt; s.giro = mix(s.giro || 0, cl(dh, -0.8, 0.8), Math.min(1, dt * 4)); va *= 1 - Math.min(0.8, Math.abs(dh) * 0.55); } else s.giro = (s.giro || 0) * (1 - Math.min(1, dt * 3));
    s.v += (va - s.v) * Math.min(1, dt * (va > s.v ? 2.2 : 3.5)); if (s.v < 0.002 * folga) s.v = 0; if (!s.v) return;
    const c = Math.cos(s.h), z = -Math.sin(s.h), nx = s.ox + c * s.v * dt, nz = s.oz + z * s.v * dt, x0 = e.b.x + s.ox, z0 = e.b.z + s.oz; if (livre(e, x0, z0, e.b.x + nx + c * folga, e.b.z + nz + z * folga)) { s.ox = nx; s.oz = nz; s.preso = 0; } else { s.preso = (s.preso || 0) + dt; s.v *= 1 - Math.min(1, dt * 6); s.h += dt * giroMax * 0.8 * (s.sem > 50 ? 1 : -1); if (s.preso > 1.6) { s.preso = 0; s.t = 0; s.alvo = null; s.sem = Math.random() * 100; } }
  }
  function piscar(s, dt, base) { s.pisca -= dt; if (s.pisca < 0) { s.pisca = rnd(1.6, 6); s.pt = 0.24; } if (s.pt > 0) { s.pt -= dt; return Math.max(base || 0, Math.sin(cl(1 - s.pt / 0.24, 0, 1) * PI)); } return base || 0; }

  /* borboleta de brincadeira: a mesma borboleta do grupo de insetos, uma só, em volta do bicho */
  function borboleta(e, s, dt, eng, H) {
    let b = s.borb; if (!b || !b.G.g.parent) { if (!F.insetos) return null; const T = eng.THREE, G = F.insetos(T, 'borboleta', false, 1, 1); G.g.traverse((x) => { x.userData.semPick = true; x.raycast = () => {}; }); eng.scene.add(G.g); b = s.borb = { G, t: Math.random() * 20 }; } b.t += dt; const R = Math.max(0.35, H * 1.6), t = b.t, x = s.ox + Math.cos(t * 0.8) * R + Math.sin(t * 2.1) * R * 0.25, z = s.oz + Math.sin(t * 0.63 + 1) * R, y = e.b.y + H * (1.05 + 0.4 * Math.sin(t * 1.5)) + 0.12 + 0.03 * Math.sin(t * 13); const dx = x - (b.x == null ? x : b.x), dz = z - (b.z == null ? z : b.z); if (hip(dx, dz) > 1e-4) b.h = Math.atan2(-dz, dx); b.x = x; b.z = z; b.usou = ST.t;
    F.porInseto(eng.THREE, b.G, 0, { p: [e.b.x + x, y, e.b.z + z], h: b.h || 0, a: 0.25, asa: 0.35 + 1.0 * Math.sin(t * 24), pa: 0 }); F.fimInsetos(b.G); return [x, z, y - e.b.y];
  }
  function soltarBorboleta(s) { const b = s.borb; if (!b) return; if (b.G.g.parent) b.G.g.parent.remove(b.G.g); s.borb = null; }

  /* ═════════════ quadrúpedes: o que cada tipo faz da vida ═════════════ [modo, peso, de, até (s)] */
  const ROTINA = {
    equino: [['pastar', 5, 9, 22], ['pe', 2, 3, 7], ['andar', 3, 5, 12], ['trotar', 0.8, 4, 7], ['correr', 0.5, 3, 5], ['cochilar', 0.8, 8, 20], ['deitar', 0.5, 18, 35], ['dormir', 0.25, 18, 35], ['lado', 0.15, 14, 25], ['sacudir', 0.5, 1.4, 1.4], ['empinar', 0.16, 1.7, 1.7], ['coice', 0.16, 0.9, 0.9], ['alerta', 0.5, 2, 4]],
    bovino: [['pastar', 5, 10, 24], ['ruminar', 2.2, 7, 16], ['andar', 2.2, 5, 12], ['trotar', 0.2, 3, 5], ['deitar', 1.2, 20, 45], ['dormir', 0.4, 18, 35], ['sacudir', 0.4, 1.4, 1.4], ['alerta', 0.4, 2, 4]],
    girafa: [['folhas', 3, 8, 18], ['andar', 3, 6, 14], ['pe', 2, 4, 9], ['pastar', 0.8, 8, 15], ['ruminar', 1.2, 7, 14], ['correr', 0.3, 4, 6], ['deitar', 0.35, 18, 35]],
    camelo: [['pastar', 3.5, 8, 18], ['ruminar', 2, 6, 14], ['andar', 2.4, 5, 10], ['trotar', 0.4, 3, 5], ['deitar', 1.4, 18, 40], ['alerta', 0.8, 2, 5], ['sacudir', 0.4, 1.4, 1.4]],
    caprino: [['pastar', 4, 7, 16], ['andar', 2.4, 4, 9], ['trotar', 0.9, 3, 5], ['ruminar', 1.2, 5, 12], ['deitar', 0.8, 15, 32], ['cabecada', 0.4, 1.6, 1.6], ['alerta', 0.7, 2, 4], ['sacudir', 0.4, 1.2, 1.2]],
    hipo: [['pastar', 2.2, 8, 18], ['pe', 2, 4, 9], ['andar', 1.8, 5, 11], ['bocejar', 1, 3.2, 3.8], ['deitar', 1, 15, 35], ['dormir', 1, 18, 40]],
    elefante: [['comer', 4.5, 10, 24], ['andar', 2.6, 6, 14], ['pe', 2, 4, 9], ['poeira', 0.8, 5, 8], ['trombeta', 0.35, 2.6, 2.6], ['cochilar', 0.5, 10, 20], ['alerta', 0.4, 2, 4]],
    felino: [['andar', 3, 5, 12], ['deitar', 2.2, 10, 28], ['sentar', 1.8, 6, 16], ['dormir', 1.4, 18, 40], ['cochilar', 1, 12, 25], ['pe', 1, 2, 5], ['lamber', 1, 5, 9], ['bocejar', 0.5, 2.6, 2.6], ['rugir', 0.45, 2.4, 2.4], ['espreguicar', 0.4, 2.8, 2.8], ['correr', 0.35, 3, 4.5]],
    roedor: [['farejar', 3, 1, 3], ['correr', 3, 1.2, 3], ['andar', 2, 1.5, 4], ['empe', 1, 2, 4], ['lavar', 1.4, 3, 7], ['comer', 1.3, 4, 8], ['dormir', 0.4, 10, 25]],
    coelho: [['pastar', 3, 5, 12], ['andar', 3, 2, 5], ['pe', 2, 3, 7], ['empe', 0.9, 2, 5], ['lavar', 1, 3, 6], ['deitar', 0.9, 10, 25], ['correr', 0.5, 1.5, 3], ['binky', 0.35, 0.6, 0.6]] };
  const PARADOS = { deitar: 1, dormir: 1, lado: 1, cochilar: 1, bocejar: 0, sentar: 1 };
  const HERB = /equino|bovino|girafa|camelo|caprino|coelho|roedor/, SONO = { deitar: 2.5, dormir: 6, lado: 3, cochilar: 4, pastar: 0.5, comer: 0.5, andar: 0.4, correr: 0.1, trotar: 0.15 };
  const mae = (e) => { let m = null, d = 16; ST.ent.forEach((x) => { if (x !== e && x.k === e.k && !x.fil && x.id === e.id) { const q = hip(x.root.position.x - e.root.position.x, x.root.position.z - e.root.position.z); if (q < d) { d = q; m = x; } } }); return m; };
  const irmao = (e) => ST.ent.filter((x) => x !== e && x.k === e.k && x.id === e.id && x.fil === e.fil && hip(x.root.position.x - e.root.position.x, x.root.position.z - e.root.position.z) < 12);
  function decidir(e, s, R, tp) {
    const comp = e.obj.comport361 || 'livre'; s.alvo = null; s.mt = 0; s.par = null; const ir = (m, t) => { s.modo = m; s.t = t; }; if (comp === 'parado') return ir('pe', 4); if (comp === 'deitado') return ir(tp === 'elefante' ? 'cochilar' : 'deitar', 9); if (comp === 'dormindo') return ir(tp === 'elefante' ? 'cochilar' : 'dormir', 9); if (comp === 'borboletas') return ir('borboleta', rnd(9, 18));
    if (comp === 'andar') { if (Math.random() < 0.25) return ir('pe', rnd(1.5, 4)); s.alvo = novoAlvo(e, s, R, R * 0.3); return ir('andar', 14); }
    if (e.fil) { const m = mae(e), dm = m ? hip(m.root.position.x - e.root.position.x, m.root.position.z - e.root.position.z) : 0, q = Math.random(), I = irmao(e); if (m && dm > (m.obj.largura || 1) * 1.6 && q < 0.7) { s.par = m.obj.id; return ir('seguir', 8); } if (m && q < 0.2 && /equino|bovino|camelo|caprino|girafa/.test(tp)) { s.par = m.obj.id; return ir('mamar', rnd(9, 15)); } if (I.length && q < 0.42) { s.par = I[(Math.random() * I.length) | 0].obj.id; s.pega = Math.random() < 0.5; return ir('brincar', rnd(5, 10)); } if (q < 0.55) return ir('borboleta', rnd(6, 12)); if (q < 0.66) { if (tp === 'felino') return ir('rolar', rnd(3, 5)); s.alvo = novoAlvo(e, s, R, R * 0.3); return ir('correr', 4); } if (q < 0.7 && /equino|bovino|caprino/.test(tp)) return ir('coice', 0.9); }
    let L = ROTINA[tp] || ROTINA.bovino; const nt = ST.noite !== (tp === 'roedor' || tp === 'felino'), w = L.map(([m, p]) => p * (nt && ST.noite ? SONO[m] || 1 : 1) * (e.fil && (m === 'rugir' || m === 'lado') ? 0 : 1)); if (tp === 'felino' && e.id === 'leao' && !e.fil) w[8] *= 1.6; let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0; while (i < w.length - 1 && (r -= w[i]) > 0) i++; const [m, , a, b] = L[i]; if (m === 'empinar' && tp === 'caprino' && e.id !== 'cabrito') return ir('pe', 2); if (m === 'andar' || m === 'trotar' || m === 'correr') s.alvo = novoAlvo(e, s, R, R * 0.25); ir(m, rnd(a, b));
  }
  function viverQuad(e, s, dt, dc, eng) {
    const bn = e.bn, tp = bn.E.tipo, q = F.prepQuad(bn), U = bn.esc * e.kk, hq = q.J.quadrE.y * U, H = q.H * U, R = num(e.obj.raio361, Math.max(1.2, hq * 6, (e.obj.largura || 1) * 2)); s.t -= dt; s.mt += dt; const comp = e.obj.comport361 || 'livre';
    const Fr = tp === 'coelho' ? [0.45, 2.2, 4.5] : tp === 'roedor' ? [0.32, 1.4, 4] : /elefante|hipo/.test(tp) ? [0.12, 0.42, 0.5] : [0.17, 0.95, 3.1], vel = (f) => Math.sqrt(f * 9.81 * hq), vA = vel(Fr[0]), vT = vel(Fr[1]), vC = vel(Fr[2]);
    if (s.t <= 0) decidir(e, s, R, tp); s.calma = Math.max(0, (s.calma || 0) - dt);
    /* perigo: gente correndo perto, ou felino adulto rondando quem é presa */
    if (!(s.calma > 0) && comp !== 'parado' && comp !== 'dormindo' && comp !== 'deitado') { const jx = ST.jog.x - e.root.position.x, jz = ST.jog.z - e.root.position.z, dj = hip(jx, jz); if (dj < 1 + H * 1.6 && ST.jog.v > 2.2 && !/elefante|hipo|felino/.test(tp)) { s.modo = 'fugir'; s.t = 3; s.mt = 0; s.calma = 7; s.de = [-jx, -jz]; } else if (HERB.test(tp)) { const c = ST.ent.find((x) => x.bn && x.bn.E.tipo === 'felino' && !x.fil && hip(x.root.position.x - e.root.position.x, x.root.position.z - e.root.position.z) < 4 + H * 3); if (c) { const cs = ST.est[c.obj.id] || {}, dx = c.root.position.x - e.root.position.x, dz = c.root.position.z - e.root.position.z; if (cs.v > 1.2 && hip(dx, dz) < 3 + H * 2) { s.modo = 'fugir'; s.t = 3.5; s.mt = 0; s.calma = 9; s.de = [-dx, -dz]; } else { s.modo = 'alerta'; s.t = 2.6; s.mt = 0; s.calma = 25; s.ve = [dx, dz]; } } } }
    if (s.modo !== 'borboleta' && s.modo !== 'bote' && s.borb) soltarBorboleta(s);
    let nome = 'pe', va = 0, alvo = s.alvo, masca = 0, olhar = null, onda = 0, ondaF = 2, cr = 0, x = {}; const M = s.modo, t = ST.t, cauda = /crina|tufo/.test(bn.E.rabo);
    if (M === 'andar' || M === 'trotar' || M === 'correr') { va = M === 'andar' ? vA : M === 'trotar' ? vT : vC; if (R < hq * 5 && va > vT) va = vT; if (!alvo || hip(alvo[0] - s.ox, alvo[1] - s.oz) < 0.1 * hq + s.v * 0.25 + 0.3 * hq) { s.t = Math.min(s.t, 0.05); va = 0; } if (tp === 'roedor' || tp === 'coelho') nome = 'pe'; }
    else if (M === 'fugir') { nome = 'alerta'; if (!s.alvo) { const a = Math.atan2(s.de[1], s.de[0]) + rnd(-0.4, 0.4), d = Math.max(R * 0.7, hq * 5); let X = s.ox + Math.cos(a) * d, Z = s.oz + Math.sin(a) * d; const k = hip(X, Z); if (k > R * 1.4) { X *= R * 1.4 / k; Z *= R * 1.4 / k; } s.alvo = [X, Z]; } alvo = s.alvo; va = vC; if (hip(alvo[0] - s.ox, alvo[1] - s.oz) < hq) { va = 0; s.t = Math.min(s.t, 0.6); } }
    else if (M === 'seguir' || M === 'mamar') { const m = ST.ent.find((k) => k.obj.id === s.par), ms = m && ST.est[m.obj.id]; if (!m || !ms) s.t = 0; else { const mh = ms.h, mp = m.root.position, lm = (m.obj.largura || 1), fx = mp.x - e.b.x, fz = mp.z - e.b.z; if (M === 'seguir') { alvo = [fx - Math.cos(mh) * lm * 0.35 + Math.sin(mh) * lm * 0.42 * (s.sem > 50 ? 1 : -1), fz + Math.sin(mh) * lm * 0.35 + Math.cos(mh) * lm * 0.42 * (s.sem > 50 ? 1 : -1)]; const d = hip(alvo[0] - s.ox, alvo[1] - s.oz); va = d > hq * 3 ? vT : d > hq * 0.6 ? vA * 1.2 : 0; if (!va) { s.t = Math.min(s.t, 0.5); if (Math.random() < 0.3 * dt) s.t = 0; } }
      else { const mq = F.prepQuad(m.bn), mU = m.bn.esc * m.kk, sd = s.sem > 50 ? 1 : -1, ux = mq.J.quadrE.x * mU * 0.72 - m.bnx, uz = mq.meia * mU * 0.62 * sd, hc = mh + PI + sd * 0.42, nm = F.alcancarQuad(bn, mq.barriga * mU / U * 0.9, 0.25), bx = F.ondeBoca(q, q.J.corpo.x, q.J.corpo.y, 0, 0, nm, 0.25)[0] * U - e.bnx, wx = fx + Math.cos(mh) * ux + Math.sin(mh) * uz, wz = fz - Math.sin(mh) * ux + Math.cos(mh) * uz; alvo = [wx - Math.cos(hc) * bx, wz + Math.sin(hc) * bx]; const d = hip(alvo[0] - s.ox, alvo[1] - s.oz); if (ms.modo !== 'pe' && !PARADOS[ms.modo] && ms.v < vA) { ms.modo = 'ruminar'; ms.t = Math.max(ms.t, 6); } if (PARADOS[ms.modo] || ms.v > 0.3) s.t = Math.min(s.t, 0.4); if (d > hq * 0.25) va = d > hq * 2 ? vT : vA * cl(d / hq, 0.35, 1); else { alvo = null; s.h += dang(hc - s.h) * Math.min(1, dt * 2.5); if (Math.abs(dang(hc - s.h)) < 0.25) { x.n = nm; x.c = 0.25; x.mand = 0.05 + 0.05 * Math.sin(t * 7); onda = 0.3; ondaF = 11; } } x.semLivre = 1; } } }
    else if (M === 'brincar') { const m = ST.ent.find((k) => k.obj.id === s.par); if (!m) s.t = 0; else { const px = m.root.position.x - e.b.x, pz = m.root.position.z - e.b.z, dx = s.ox - px, dz = s.oz - pz, d = hip(dx, dz) || 1; alvo = s.pega ? [px, pz] : [s.ox + dx / d * 2 * hq * 3, s.oz + dz / d * 2 * hq * 3]; if (hip(alvo[0], alvo[1]) > R) alvo = [alvo[0] * 0.4, alvo[1] * 0.4]; va = vC * 0.7; nome = 'alerta'; if (d < (e.obj.largura || 0.4) * 1.05 && !(s.tr > 0)) { s.pega = !s.pega; s.tr = 1.2; if (s.pega) s.salto = 0.5; } s.tr = Math.max(0, (s.tr || 0) - dt); } }
    else if (M === 'borboleta' || M === 'bote') { const b = borboleta(e, s, dt, eng, H); if (b) { const d = hip(b[0] - s.ox, b[1] - s.oz); alvo = [b[0], b[1]]; olhar = b; nome = 'alerta'; if (M === 'bote') { nome = tp === 'felino' ? 'salto' : 'pe'; va = vT; } else if (d > hq * 2.4) va = vT; else { if (tp === 'felino' && s.mt < 2.2) { nome = 'agachar'; va = vA * 0.45; onda = 0.25; ondaF = 5; } else va = vA * 1.6; s.pcd = (s.pcd || 0) - dt; if (d < hq * 1.3 && s.pcd <= 0 && !/elefante|hipo|girafa/.test(tp)) { s.salto = 0.55; s.modo = 'bote'; s.pcd = rnd(1.6, 3.4); } } if (M === 'bote' && !(s.salto > 0)) { s.modo = 'borboleta'; s.mt = 0; } } }
    else if (M === 'vir') { alvo = [ST.jog.x - e.b.x, ST.jog.z - e.b.z]; const d = hip(alvo[0] - s.ox, alvo[1] - s.oz); nome = 'alerta'; olhar = [alvo[0], alvo[1], 1.5]; if (d > 1 + (e.obj.largura || 1) * 0.55) va = d > 5 ? vT : vA * 1.2; else s.t = Math.min(s.t, 3); }
    else if (M === 'pastar') { nome = 'pastar'; masca = 1; s.pp = (s.pp == null ? rnd(2, 5) : s.pp) - dt; if (s.pp < -1.4) s.pp = rnd(2.5, 6); if (s.pp < 0 && s.P && Math.abs(s.P.n) > 0.2) { alvo = [s.ox + Math.cos(s.h + Math.sin(s.sem) * 0.4) * 2, s.oz - Math.sin(s.h + Math.sin(s.sem) * 0.4) * 2]; if (hip(alvo[0], alvo[1]) > R) alvo = [0, 0]; va = tp === 'girafa' ? 0 : vA * 0.3; } x.cy = 0.16 * Math.sin(t * 0.8 + s.sem); }
    else if (M === 'ruminar') { nome = s.sem > 70 && s.P && s.P.y < -0.3 ? 'deitar' : 'pe'; masca = 1; }
    else if (M === 'folhas') { nome = 'folhas'; masca = 1; const u = (s.mt * 0.5) % 1; x.ling = u < 0.3 ? Math.sin(u / 0.3 * PI) : 0; x.cy = 0.35 * Math.sin(s.mt * 0.4 + s.sem); }
    else if (M === 'comer' && tp === 'elefante') { const u = (s.mt / 6.5) % 1; nome = u < 0.42 ? 'pega' : u < 0.8 ? 'boca' : 'pe'; masca = u > 0.8 || u < 0.2 ? 1 : 0; x.ts = u < 0.42 ? 0.16 * Math.sin(s.mt * 1.3) : 0; }
    else if (M === 'poeira') { const u = (s.mt / 4) % 1; nome = u < 0.45 ? 'pega' : u < 0.85 ? 'poeira' : 'pe'; }
    else if (M === 'comer' || M === 'lavar') { nome = M; if (M === 'lavar') { x.my = 0.12 * Math.sin(t * 9); x.c = (POSE(bn, 'lavar').c) + 0.14 * Math.sin(t * 9 + 1); } else { masca = 2; } }
    else if (M === 'farejar') { nome = 'farejar'; x.cy = 0.5 * Math.sin(t * 2.1 + s.sem); x.c = POSE(bn, 'farejar').c + 0.06 * Math.sin(t * 17); }
    else if (M === 'sacudir') { nome = 'pe'; cr = Math.sin(s.mt * 26) * 0.34 * Math.sin(cl(s.mt / 1.4, 0, 1) * PI); x.n = -0.15; x.ozE = x.ozD = 0.2 * Math.sin(s.mt * 26); }
    else if (M === 'empinar') { nome = s.mt < 1.15 ? 'empinar' : 'pe'; x.fy = POSE(bn, 'empinar').fy + 0.09 * Math.sin(s.mt * 13); }
    else if (M === 'coice') nome = s.mt < 0.4 ? 'coice' : 'pe'; else if (M === 'binky') { nome = s.mt < 0.34 ? 'binky' : 'pe'; if (!s.bk) { s.bk = 1; s.salto = 0.42; } }
    else if (M === 'lamber') { nome = 'lamber'; const u = Math.sin(t * 6.4); x.ling = 0.35 + 0.65 * Math.max(0, u); x.c = POSE(bn, 'lamber').c - u * 0.09; }
    else if (M === 'rolar') { nome = s.mt < s.mt + s.t - 0.9 ? 'rolar' : 'deitar'; x.roll = nome === 'rolar' ? PI + 0.45 * Math.sin(t * 2.6) : 0; if (nome === 'rolar') { x.dEy = 0.1 * Math.sin(t * 5); x.tDy = 0.1 * Math.sin(t * 4 + 1); } }
    else if (M === 'alerta') { nome = 'alerta'; if (s.ve && s.mt < 2.6) olhar = [s.ox + s.ve[0], s.oz + s.ve[1], H]; }
    else nome = M; if (M !== 'binky') s.bk = 0; if (M !== 'alerta') s.ve = null;
    /* quem está deitado primeiro se levanta */
    const P = s.P || (s.P = Object.assign({}, POSE(bn, M === 'deitar' || M === 'dormir' || M === 'lado' ? M : 'pe'))), chaoP = P.df > 0.12 || P.dt > 0.12 || Math.abs(P.roll) > 0.25 || P.sf > 0.4 || (P.y < -0.2 && nome !== 'agachar') || (nome === 'agachar' && P.y < -0.5); if (chaoP) { va = 0; if (alvo && !PARADOS[M]) s.t = Math.max(s.t, 0.8); }
    const gm = cl(2.1 / Math.sqrt(hq), 1.1, 9) * (va > vT * 0.9 ? 0.9 : 1); x.semLivre ? andarSolto(s, dt, alvo, va, gm) : andar(e, s, dt, alvo, va, gm, (e.obj.largura || hq) * 0.45);
    if (s.salto > 0) { s.salto -= dt; const D = 0.5, u = cl(1 - s.salto / D, 0, 1); s.oy = Math.sin(u * PI) * hq * (tp === 'coelho' ? 0.9 : 0.42); } else s.oy = 0;
    e.root.position.set(e.b.x + s.ox, e.b.y + s.oy, e.b.z + s.oz); e.root.rotation.y = s.h; if (dc > 90) return; const passo = dc > 45 ? 3 : dc > 24 ? 2 : 1; s.qd = ((s.qd || 0) + 1) % passo; s.adt = (s.adt || 0) + dt; if (s.qd) return; dt = Math.min(0.12, s.adt); s.adt = 0;
    /* pose do momento */
    const Q = POSE(bn, nome), gr = Math.max(0.4, Math.min(3, 1 / Math.sqrt(Math.max(0.05, hq)))), rap = nome === 'coice' || nome === 'binky' || nome === 'salto' ? 11 : nome === 'empinar' ? 4.2 : PARADOS[nome] || chaoP ? 1.25 * gr : nome === 'pastar' || nome === 'pega' || nome === 'boca' || nome === 'poeira' ? 1.9 : 3.2 * gr, k0 = 1 - Math.exp(-dt * rap), kA = 1 - Math.exp(-dt * rap * 2.1), kr = 1 - Math.exp(-dt * 24), des = Q.y < P.y - 0.05, C = F.CANAIS_QUAD; for (let i = 0; i < C.length; i++) { const c = C[i], v = c in x ? x[c] : Q[c], kq = (c === 'mand' || c === 'ling') && c in x ? kr : c === 'df' ? (des ? kA : k0) : c === 'dt' ? (des ? k0 : kA) : k0; P[c] += (v - P[c]) * kq; }
    s.olhaT -= dt; if (s.olhaT < 0) { s.olhaT = rnd(1.2, 5); s.olha = Math.random() < 0.4 ? 0 : rnd(-0.8, 0.8); s.orT = rnd(0, 1); s.orA = rnd(-0.5, 0.6); s.orB = rnd(-0.5, 0.6); s.rb = Math.random() < 0.6 ? rnd(0.6, 1.6) : 0; }
    let cy = nome === 'pastar' || nome === 'dormir' || nome === 'lado' || nome === 'lavar' || nome === 'cochilar' ? 0 : s.olha * (s.v > 0.1 ? 0.35 : 1), cz = 0; if (olhar) { const dx = olhar[0] - s.ox, dz = olhar[1] - s.oz; cy = cl(dang(Math.atan2(-dz, dx) - s.h), -1.15, 1.15); if (olhar[2] != null) cz = cl(Math.atan2(olhar[2] - H * 1.2, hip(dx, dz)), -0.6, 0.6); } s.cy = mix(s.cy || 0, cy, Math.min(1, dt * 3)); s.cz = mix(s.cz || 0, cz, Math.min(1, dt * 4)); const orv = nome === 'dormir' || nome === 'cochilar' ? 0.2 : 1; s.oE = mix(s.oE || 0, (s.orA || 0) * orv, Math.min(1, dt * 9)); s.oD = mix(s.oD || 0, (s.orB || 0) * orv, Math.min(1, dt * 9)); s.rb = Math.max(0, (s.rb || 0) - dt * 0.7); if (!onda && cauda) { onda = 0.05 + 0.5 * Math.min(1, s.rb); ondaF = 5.2; } else if (!onda) { onda = tp === 'felino' ? (nome === 'dormir' ? 0.03 : 0.16) : 0.05; ondaF = tp === 'felino' ? 1.7 : 2.4; } s.on = mix(s.on || 0, onda, Math.min(1, dt * 4)); s.of = (s.of || 0) + dt * ondaF;
    const w = TMP; for (let i = 0; i < C.length; i++) w[C[i]] = P[C[i]]; w.cy += s.cy; w.cr += cr; w.c += s.cz; w.n += s.cz * 0.4; w.my = x.my || 0; w.mx = 0; w.t = s.of; w.ondaF = 1; w.onda = s.on; w.olho = piscar(s, dt, P.olho); w.yaw += -(s.giro || 0) * (tp === 'elefante' || tp === 'hipo' ? 0.12 : 0.26); const orelhao = tp === 'elefante'; w.oyE = orelhao ? -0.28 * (0.5 + 0.5 * Math.sin(t * 1.5 + s.sem)) : s.oE * 0.8; w.oyD = orelhao ? w.oyE : s.oD * 0.8; w.ozE = (x.ozE || 0) + (orelhao ? 0 : s.oE * 0.12); w.ozD = (x.ozD || 0) + (orelhao ? 0 : s.oD * 0.12);
    if (masca && nome !== 'boca') { const f = masca === 2 ? 26 : cl(5.2 * Math.sqrt(gr), 4, 22), u = Math.sin(t * f + s.sem); w.mand += (masca === 2 ? 0.05 : 0.055) * Math.max(0, u) * (nome === 'pe' && Math.sin(t * 0.6 + s.sem) < -0.4 ? 0 : 1); } if (nome === 'rugir') w.mand *= 0.85 + 0.15 * Math.sin(t * 22);
    const resp = PARADOS[nome] ? 1.2 : s.v > vT * 0.8 ? 6 : 1.9; s.rf = (s.rf || 0) + dt * resp * Math.min(2.6, gr); w.resp = Math.sin(s.rf) * (s.v > vT * 0.8 ? 0.03 : 0.018);
    const ad = F.andadura(tp, Math.max(0.001, s.v), hq); s.fase = (s.fase + s.v / ad.la * dt) % 1; s.amp = mix(s.amp, s.v > vA * 0.04 && !(s.salto > 0) ? cl(s.v / vA * 2, 0.25, 1) : 0, Math.min(1, dt * 7)); F.posarQuad(bn, w, s.amp > 0.02 ? { amp: s.amp, fase: s.fase, g: ad.g, S: ad.S / e.kk } : null);
  }
  const TMP = {}, POSE = (b, n) => F.poseQuad(b, n);
  function andarSolto(s, dt, alvo, va, gm) { if (alvo && va > 0) { const dh = dang(Math.atan2(-(alvo[1] - s.oz), alvo[0] - s.ox) - s.h); s.h += cl(dh * 3, -gm, gm) * dt; va *= 1 - Math.min(0.8, Math.abs(dh) * 0.55); } s.v += (va - s.v) * Math.min(1, dt * 3); if (s.v < 0.003) s.v = 0; s.ox += Math.cos(s.h) * s.v * dt; s.oz -= Math.sin(s.h) * s.v * dt; }
  VIVER.quad = viverQuad;

  /* ═════════════ malha simples para quem está longe (mesmos ossos) ═════════════ */
  const LONGE = new Map(); let filaL = 0;
  function lod(e, dc, T) {
    const bn = e.bn; if (!bn || !bn.malhas || !bn.malhas.length) return; const alto = Math.max(e.obj.altura || 1, (e.obj.largura || 1) * 0.6), lim = cl(alto * 16, 6, 40), quer = e.lod ? dc > lim * 0.85 : dc > lim; if (quer === !!e.lod) return; if (!bn._perto) bn._perto = bn.malhas.map((m) => m.geometry);
    if (quer) { const f = bn.E.tipo === 'ave' ? F.aveLonge : F.ESP[e.id] ? F.quadLonge : null; if (!f) { e.lod = 1; return; } const ch = e.id + (e.fil ? ':f' : ''); let L = LONGE.get(ch); if (!L) { if (filaL > 0) return; filaL = 1; try { L = f(T, e.id, e.fil).filter(Boolean); } catch (er) { L = []; } LONGE.set(ch, L); } if (L.length === bn.malhas.length) bn.malhas.forEach((m, i) => { m.geometry = L[i]; }); e.lod = 1; } else { bn.malhas.forEach((m, i) => { m.geometry = bn._perto[i]; }); e.lod = 0; }
  }

  /* ═════════════ laço ═════════════ */
  /** [365ª] a caixa de seleção acompanha o bicho (pos, centro e caixa girada da entrada de pickables) */
  function sincPick(eng, e) {
    const r = e.root, b = e.b, dx = r.position.x - b.x + (e.px || 0), dy = r.position.y - b.y, dz = r.position.z - b.z + (e.pz || 0); let pk = e._pk; if (pk === undefined || (pk && (ST.q & 63) === 0 && !eng.pickables.includes(pk))) pk = e._pk = (eng.pickables || []).find((k) => k && k.ref === e.obj && k.pos) || null; if (!pk) return;
    const p0 = pk._p0_365 || (pk._p0_365 = { x: pk.pos.x, y: pk.pos.y, z: pk.pos.z, c: pk.center && pk.center !== pk.pos ? { x: pk.center.x, y: pk.center.y, z: pk.center.z } : null, rot: pk.obb ? pk.obb.rotY : 0 }); pk.pos.x = p0.x + dx; pk.pos.y = p0.y + dy; pk.pos.z = p0.z + dz; if (p0.c) { pk.center.x = p0.c.x + dx; pk.center.y = p0.c.y + dy; pk.center.z = p0.c.z + dz; } if (pk.obb) pk.obb.rotY = p0.rot + r.rotation.y - b.ry;
  }
  function quadro(dt, view, eng) {
    if (!eng || !eng._group) return; dt = Math.min(dt || 0.016, 0.1); ST.t += dt; ST.q = (ST.q || 0) + 1; if (ST.t - ST.ult > 0.6) { ST.ult = ST.t; scan(eng); ST.noite = noite(); filaL = 0; for (const id in ST.est) { const s = ST.est[id]; if (s.borb && (!s.borb.usou || ST.t - s.borb.usou > 1.5)) soltarBorboleta(s); } }
    if (!ST.ent.length) return; const cam = eng.camera3 || eng.camera, cp = cam && cam.position, J = ST.jog; if (cp) { if (J.px != null && dt > 0) { const v = hip(cp.x - J.px, cp.z - J.pz) / dt; J.v = mix(J.v, v > 30 ? 0 : v, Math.min(1, dt * 6)); } J.px = J.x = cp.x; J.pz = J.z = cp.z; J.y = cp.y; }
    for (const e of ST.ent) { if (!e.root.parent) continue; const f = VIVER[e.viver]; if (!f) continue; const s = estado(e), p = e.root.position, dc = cp ? hip(cp.x - p.x, cp.z - p.z) : 0; if (dc > 160 && e.k !== 'ave') continue; try { f(e, s, dt, dc, eng); lod(e, dc, eng.THREE); sincPick(eng, e); } catch (er) { if (ST.erros++ < 3) console.warn('[Fauna377]', e.id, er); } }
  }
  (function gancho(k) { const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { if (k < 200) setTimeout(() => gancho(k + 1), 300); return; } if (E._fa377) return; E._fa377 = true; E.porQuadro.push((dt, view, eng) => { try { quadro(dt, view, eng); } catch (e) { /* ignora */ } }); })(0);

  Object.assign(F, { ST, VIVER, vida: { scan, estado, livre, novoAlvo, andar, piscar, mae, irmao, raioDe, num, rnd, dang, mapa, noite: () => ST.noite, quadro, ROTINA } });
})();
