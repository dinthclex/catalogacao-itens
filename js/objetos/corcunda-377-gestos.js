/* js/objetos/corcunda-377-gestos.js — [377ª C] COMO O CORCUNDA SE MOVE: andar, correr, gestos, respirar, piscar (window.CorcundaGestos377)
 *
 * Pedido (verbatim): "deve respirar, ter ossos para ter articulações realistas. Deve piscar os olhos. Deve ter vida própria e interagir com o
 * cenário." · "Se estiver mais longe, vem correndo uma parte e diminui o passo quando estiver mais perto. […] Para tornar mais realista, deve ter
 * um acelerar e um desacelerar."
 *
 * PASSO: cada pé é plantado num ponto do chão e fica lá enquanto apoia; o corpo passa por cima. O pé que sai já mira onde o corpo vai estar, por
 * isso a freada e a curva saem certas e a sola não escorrega. A frequência, a passada e o tempo de apoio mudam de forma contínua do andar ao
 * correr. A perna direita é mais curta (ele manca). O tronco inclina com a aceleração, a bacia e o peito giram em sentidos opostos.
 * Tudo em coordenadas do lugar do objeto (o grupo que contém o personagem).
 */
(function () {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, su = (a, b, x) => { const t = cl((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, giro = (d) => { d %= TAU; if (d > PI) d -= TAU; if (d < -PI) d += TAU; return d; };
  const LD = [['E', 1], ['D', -1]], sen = Math.sin, cos = Math.cos;

  class Ator {
    constructor(T, qual) {
      this.T = T; this.bn = window.Corcunda377.boneco(T, qual); this.ps = this.bn.pose; this.h = this.bn.g; this.V = () => new T.Vector3(); this.pos = new T.Vector3(); this.ry = 0; this.v = 0; this.a = 0; this.c = 0; this.f = 0; this.pe = {}; LD.forEach(([L]) => { this.pe[L] = { p: new T.Vector3(), y: 0, s: null, pit: 0, alvo: new T.Vector3() }; this.ps.ik['quadril' + L] = { b: 'joelho' + L, c: 'pe' + L, alvo: new T.Vector3(), polo: new T.Vector3(0.12, 0.1, 1), s: 1, peso: 1 }; this.ps.ik['ombro' + L] = { b: 'cotovelo' + L, c: 'mao' + L, alvo: new T.Vector3(), polo: new T.Vector3(), s: -1, peso: 0 }; this.ps.abs['pe' + L] = { q: new T.Quaternion(), peso: 1 }; this.ps.abs['mao' + L] = { q: new T.Quaternion(), peso: 0 }; });
      this.dy = 0; this.dz = 0; this.dx = 0; this.ar = 0; this.folego = 0; this.fr = 0; this.pisca = 2; this.pt = -1; this.olhar = null; this.oy = 0; this.op = 0; this.sac = 0; this.sx = 0; this.sy = 0; this.tt = Math.random() * 50; this.maos = { E: { peso: 0, alvo: 0 }, D: { peso: 0, alvo: 0 } }; this.boca = 0; this.pendura = 0; this.nov = true; this.chao = () => 0; this.nx = 0; this.balz = 0; this.vbalz = 0;
    }
    /** ponto de repouso do pé, no chão */
    neutro(L, s, abre) { const r = this.ry, x = s * (abre || 0.112), z = -0.004; return [this.pos.x + cos(r) * x + sen(r) * z, this.pos.z - sen(r) * x + cos(r) * z]; }
    plantar() { LD.forEach(([L, s]) => { const n = this.neutro(L, s), p = this.pe[L]; p.p.set(n[0], this.chao(n[0], n[1], this.pos.y), n[1]); p.y = this.ry; p.s = null; p.pit = 0; }); }
    /** um quadro. g = { est, t, … parâmetros do gesto } */
    quadro(dt, g) {
      if (this.nov) { this.nov = false; this.plantar(); } this.tt += dt; const T = this.T, c = this.c, v = this.v, fr = [sen(this.ry), cos(this.ry)], fc = mix(0.74 + 0.5 * v, 1.32 + 0.13 * v, c), du = mix(0.63, 0.36, c), anda = v > 0.06; if (anda) { if (!this.andava) { this.f = du + 0.001; this.pe.D.fase0 = 1; } this.f = (this.f + fc * dt) % 1; } this.andava = anda;
      /* pés */
      LD.forEach(([L, s]) => {
        const P = this.pe[L], abre = mix(g.abre || 0.112, 0.07, c), mancar = L === 'D' && !this.reto ? 0.05 : 0; let pit = 0; const u = (this.f + (s > 0 ? 0 : 0.5 + mancar)) % 1, d = du - mancar;
        if (anda && !g.solto) {
          if (u >= d) { if (!P.s || !P.s.anda) P.s = { de: P.p.clone(), y0: P.y, anda: true, t0: P.s ? P.s.t || 0 : 0 }; const t = cl((u - d) / (1 - d), 0, 1), rest = (1 - t) * (1 - d) / fc, fut = v * rest + v * d / fc * 0.5 * (L === 'D' && !this.reto ? 0.86 : 1), ry = this.ry + cl(this.giroV || 0, -3, 3) * rest * 0.5, x = this.pos.x + fr[0] * fut + cos(ry) * s * abre, z = this.pos.z + fr[1] * fut - sen(ry) * s * abre; if (!P.s.yk || t - P.s.yt > 0.25) { P.s.y1 = this.chao(x, z, this.pos.y); P.s.yt = t; P.s.yk = 1; } const e = su(0, 1, t), q = P.s; P.p.set(mix(q.de.x, x, e), mix(q.de.y, q.y1, su(0, 0.8, t)) + sen(PI * Math.pow(t, 0.8)) * mix(L === 'D' ? 0.05 : 0.075, 0.17, c), mix(q.de.z, z, e)); P.y = q.y0 + giro(ry - q.y0) * e; pit = mix(mix(0.55, 0.95, c), -0.28, su(0.05, 0.85, t)); q.t = t; }
          else { if (P.s) { P.p.y = P.s.y1 == null ? P.p.y : P.s.y1; P.s = null; } const t = u / d; pit = t < 0.14 ? mix(-0.28, 0, t / 0.14) : t > 0.6 ? su(0.6, 1, t) * mix(0.55, 0.95, c) * Math.min(1, v / 0.7) : 0; }
        } else if (!g.solto) {
          const n = this.neutro(L, s, g.abre), ex = n[0] - P.p.x, ez = n[1] - P.p.z, er = Math.hypot(ex, ez), ey = giro(this.ry - P.y); if (P.s && P.s.anda) P.s = { de: P.p.clone(), y0: P.y, t: 0, dur: 0.3 }; const outro = this.pe[L === 'E' ? 'D' : 'E'].s; if (!P.s && !outro && (er > 0.055 || Math.abs(ey) > 0.38)) P.s = { de: P.p.clone(), y0: P.y, t: 0, dur: 0.36 };
          if (P.s) { const q = P.s; q.t += dt / q.dur; const t = Math.min(1, q.t), e = su(0, 1, t); if (q.y1 == null) q.y1 = this.chao(n[0], n[1], this.pos.y); P.p.set(mix(q.de.x, n[0], e), mix(q.de.y, q.y1, e) + sen(PI * t) * 0.045, mix(q.de.z, n[1], e)); P.y = q.y0 + giro(this.ry - q.y0) * e; pit = sen(PI * t) * 0.25; if (t >= 1) { P.p.y = q.y1; P.s = null; } }
          pit += (g.ponta || 0);
        }
        P.pit += (pit - P.pit) * Math.min(1, dt * 22);
      });
      /* respiração e fôlego: correr ou puxar a corda deixa ofegante */
      this.folego += (cl((g.esforco || 0) + c * 0.9 + v * 0.12, 0, 1) - this.folego) * dt * (g.esforco || c > 0.3 ? 0.35 : 0.09); this.ar = (this.ar + dt * mix(0.24, 0.72, this.folego)) % 1; const ins = this.ar < 0.42 ? su(0, 0.42, this.ar) : 1 - su(0.42, 0.92, this.ar), am = mix(0.026, 0.07, this.folego), o = this.bn.o; o.caixa.scale.set(1 + am * 0.6 * ins, 1 + am * 0.35 * ins, 1 + am * 1.25 * ins); (o.barriga._desl || (o.barriga._desl = this.V())).set(0, 0, am * 0.16 * ins); LD.forEach(([L]) => { (o['clavicula' + L]._desl || (o['clavicula' + L]._desl = this.V())).set(0, am * 0.2 * ins, 0); });
      /* poses */
      const A = this.poses(dt, g, ins); this.ps.alvo(A); this.ps.seguir(dt, g.rapido || 9);
      /* bacia: não deixa a perna esticar além do que alcança */
      let dy = (A._dy || 0) + (g.solto ? 0 : 0); const dz = A._dz || 0, dx = A._dx || 0, kb = Math.min(1, dt * (g.kb || 11)); this.dx += (dx - this.dx) * kb; this.dz += (dz - this.dz) * kb; if (!g.solto) LD.forEach(([L, s]) => { const P = this.pe[L]; if (P.s) return; const lx = P.p.x - this.pos.x, lz = P.p.z - this.pos.z, ax = lx * cos(this.ry) - lz * sen(this.ry), az = lx * sen(this.ry) + lz * cos(this.ry), h = Math.hypot(ax - 0.098 * s - this.dx, az - this.dz + 0.11 * (1 - cos(P.pit))), al = 0.623 * 0.623 - h * h, top = (P.p.y - this.pos.y) + 0.075 + 0.11 * sen(Math.max(0, P.pit)) + (al > 0 ? Math.sqrt(al) : 0.1) - 0.7; if (top < dy) dy = top; });
      this.dy += (dy - this.dy) * kb; this.ps.raiz[0] = this.dx; this.ps.raiz[1] = this.dy + (g.sobe || 0); this.ps.raiz[2] = this.dz;
      /* sola */
      this.pendura += ((g.solto ? 1 : 0) - this.pendura) * Math.min(1, dt * 12); LD.forEach(([L, s]) => { const P = this.pe[L], k = this.ps.ik['quadril' + L], lx = P.p.x - this.pos.x, lz = P.p.z - this.pos.z, yw = giro(P.y - this.ry) + s * 0.1, p = P.pit, bz = 0.11 - 0.11 * cos(Math.max(0, p)) + 0.047 * sen(Math.max(0, p)), r = this.ry; k.alvo.set(lx * cos(r) - lz * sen(r) + sen(yw) * bz, P.p.y - this.pos.y + 0.075 + 0.11 * sen(Math.max(0, p)) + 0.02 * Math.max(0, -p), lx * sen(r) + lz * cos(r) + cos(yw) * bz - 0.02 * Math.max(0, -p)); k.peso = 1 - this.pendura; k.polo.set(s * (0.16 + (g.joelhos || 0)), 0.1, 1); const Q = this.ps.abs['pe' + L]; Q.peso = 1 - this.pendura; Q.q.setFromEuler(new T.Euler(p, yw, 0, 'YXZ')); });
      /* mãos que pegam um ponto */
      LD.forEach(([L, s]) => { const m = this.maos[L], k = this.ps.ik['ombro' + L], q = this.ps.abs['mao' + L], al = g.maos && g.maos[L]; m.peso += ((al ? (al.peso == null ? 1 : al.peso) : 0) - m.peso) * Math.min(1, dt * (al && al.k || 7)); if (al) { m.R = m.R || new T.Quaternion(); al.q ? m.R.copy(al.q) : m.R.setFromEuler(new T.Euler(al.r[0], al.r[1], al.r[2], 'YXZ')); m.P = m.P || this.V(); const w = this.V().set(-s * 0.02, -0.078, 0.004).applyQuaternion(m.R); m.P.set(al.p[0] - w.x, al.p[1] - w.y, al.p[2] - w.z); } if (m.P) { k.alvo.copy(m.P); q.q.copy(m.R); } k.peso = q.peso = m.peso < 0.004 ? 0 : m.peso; const po = (g.polo && g.polo[L]) || [s * 0.75, -0.55, -0.35]; k.polo.set(...po); });
      this.ps.resolver(); this.h.position.copy(this.pos); this.h.rotation.y = this.ry; this.rosto(dt, g);
    }
    /** pálpebras, olhos e boca */
    rosto(dt, g) {
      const o = this.bn.o; this.pisca -= dt; if (this.pisca <= 0) { this.pt = 0; this.pisca = Math.random() < 0.16 ? 0.24 : 1.8 + Math.random() * 4.2; } let f = 0; if (this.pt >= 0) { this.pt += dt; f = this.pt < 0.07 ? this.pt / 0.07 : this.pt < 0.1 ? 1 : Math.max(0, 1 - (this.pt - 0.1) / 0.1); if (this.pt > 0.2) this.pt = -1; } const pes = g.palpebra == null ? 0.16 + this.folego * 0.12 : g.palpebra; f = Math.max(f, pes); LD.forEach(([L]) => { o['palp' + L].rotation.set((L === 'E' && this.bn.sobr ? 0.12 : 0) + f * 1.2, 0, 0); });
      this.sac -= dt; if (this.sac <= 0) { this.sac = 0.5 + Math.random() * 2; this.sx = (Math.random() - 0.5) * 0.3; this.sy = (Math.random() - 0.5) * 0.14; } const ex = cl((this.ry0 || 0) + this.sx * (this.olhar ? 0.35 : 1), -0.5, 0.5), ey = cl((this.rp0 || 0) + this.sy * (this.olhar ? 0.35 : 1), -0.35, 0.35), k = Math.min(1, dt * 24); LD.forEach(([L]) => { const e = o['olho' + L].rotation; e.x += (ey - e.x) * k; e.y += (ex - e.y) * k; });
      this.boca += ((g.boca || 0) - this.boca) * Math.min(1, dt * 14); o.mandibula.rotation.x = this.boca * 0.22 + this.folego * 0.05;
    }
    dedos(A, L, s, f, pol) { for (let i = 0; i < 4; i++) { const k = f * (1 + 0.06 * i); A['d' + i + 'a' + L] = [0, 0, -s * k * 1.25]; A['d' + i + 'b' + L] = [0, 0, -s * k * 1.6]; } const p = pol == null ? f : pol; A['p0' + L] = [0, -s * p * 0.75, -s * p * 0.3]; A['p1' + L] = [0, 0, -s * p * 0.9]; }

    poses(dt, g, ins) {
      const t = g.t || 0, e = g.est, c = this.c, v = this.v, w = this.f * TAU, tt = this.tt, am = cl(v / 0.9, 0, 1), A = { pelve: [0, 0, 0], coluna: [0.05, 0, 0], peito: [0.04 - ins * 0.02, 0, 0], pescoco: [-0.02, 0, 0], cabeca: [0.02, 0, 0.05] }; let dy = -0.012, dx = 0, dz = 0; const par = (n, x, y, z) => LD.forEach(([L, s]) => { A[n + L] = [x, s * (y || 0), s * (z || 0)]; });
      par('ombro', 0.02, 0, 0.2); par('cotovelo', -0.38, 0, 0); par('mao', 0, 0, 0.06); this.dedos(A, 'E', 1, 0.24); this.dedos(A, 'D', -1, 0.28);
      if (v > 0.06) {   /* andar → correr */
        const a = sen(w - 0.35), b = -a, k2 = cos(2 * w - 0.6), r = c; dy = mix(-0.03, -0.075, r) + k2 * mix(0.012, 0.034, r) * am - (cos(w) > 0 || this.reto ? 0 : 0.014 * (1 - r)); dx = -cos(w - 0.5) * mix(0.022, 0.008, r) * am; A.pelve = [mix(0.02, 0.1, r), mix(0.13, 0.2, r) * a * am, mix(0.05, 0.02, r) * cos(w - 0.5) * am]; A.coluna = [mix(0.06, 0.16, r) + cl(this.a * 0.07, -0.22, 0.26), -mix(0.1, 0.17, r) * a * am, -mix(0.06, 0.03, r) * cos(w - 0.5) * am]; A.peito = [mix(0.05, 0.12, r) + cl(this.a * 0.04, -0.12, 0.14), -mix(0.1, 0.2, r) * a * am, -mix(0.05, 0.02, r) * cos(w - 0.5) * am]; A.pescoco = [-mix(0.05, 0.2, r), 0.08 * a * am, 0]; A.cabeca = [-mix(0.02, 0.1, r) - k2 * 0.02, 0, 0.04];
        LD.forEach(([L, s]) => { const q = s > 0 ? b : a, am2 = mix(0.42, 0.75, r) * am; A['ombro' + L] = [q * am2 - mix(0, 0.1, r), 0, s * mix(0.2, 0.26, r)]; A['cotovelo' + L] = [-mix(0.42, 1.45, r) - Math.max(0, -q) * mix(0.25, 0.3, r), 0, 0]; A['clavicula' + L] = [0, -s * q * 0.1 * am, 0]; }); if (r > 0.4) { this.dedos(A, 'E', 1, 0.6); this.dedos(A, 'D', -1, 0.6); }
      } else {   /* parado: troca o peso de perna devagar, balança com a respiração */
        const m = sen(tt * 0.42) + 0.4 * sen(tt * 0.17 + 1); dx = 0.028 * cl(m * 1.4, -1, 1); dy -= 0.006; A.pelve = [0, 0.05 * sen(tt * 0.3), -0.035 * cl(m * 1.4, -1, 1)]; A.coluna[2] = 0.03 * cl(m * 1.4, -1, 1); A.peito[1] = 0.04 * sen(tt * 0.23); par('ombro', 0.02 + 0.015 * sen(tt * 0.8), 0, 0.2 + ins * 0.02);
        if (e === 'alto') { const k = su(0, 0.7, t); A.coluna[0] = -0.1; A.peito[0] = -0.14; A.pescoco[0] = -0.2; A.cabeca = [-0.16, 0.35 * sen(t * 0.7), 0.05]; A.ombroD = [-2.05 * k, 0.35, -0.55 * k]; A.cotoveloD = [-1.55 * k, 0, 0]; A.maoD = [0, 0, -0.3]; this.dedos(A, 'D', -1, 0.12, 0.3); }
        else if (e === 'acenar') { const k = su(0, 0.35, t), q = sen(t * 8.5) * (t > 0.3 ? 1 : 0); A.ombroD = [-0.35, 0, -2.35 * k]; A.cotoveloD = [0, 0, -0.35 * k - 0.38 * q]; A.maoD = [0, 0, -0.22 * sen(t * 8.5 - 0.7)]; A.claviculaD = [0, 0, -0.2 * k]; A.peito[2] = 0.08; A.cabeca[2] = 0.14; this.dedos(A, 'D', -1, 0.04, 0.1); }
        else if (e === 'sinais') { const n = (f, a, b) => a + b * sen(t * f) * (0.6 + 0.4 * sen(t * f * 0.37)); A.ombroE = [n(3.1, -0.75, 0.22), -0.25, 0.16]; A.ombroD = [n(3.7, -0.85, 0.28), 0.25, -0.16]; A.cotoveloE = [n(4.3, -1.35, 0.35), 0, -0.35]; A.cotoveloD = [n(3.9, -1.3, 0.42), 0, 0.35]; A.maoE = [n(5.1, -0.2, 0.35), 0.4, n(3.3, 0, 0.3)]; A.maoD = [n(4.7, -0.2, 0.35), -0.4, n(3.8, 0, 0.3)]; const pa = Math.floor(t / 0.55), ru = (i) => { const x = sen(pa * 12.9 + i * 78.2) * 43758.5; return x - Math.floor(x); }; LD.forEach(([L, s], j) => { for (let i = 0; i < 4; i++) { const f = ru(i + j * 7) > 0.5 ? 0.95 : 0.06; A['d' + i + 'a' + L] = [0, 0, -s * f * 1.2]; A['d' + i + 'b' + L] = [0, 0, -s * f * 1.5]; } A['p0' + L] = [0, -s * ru(9 + j) * 0.7, 0]; }); A.peito[1] = 0.08 * sen(t * 1.9); }
        else if (e === 'cocoras') { const k = su(0, 0.9, t) * (1 - su(g.dur - 0.9, g.dur, t)); dy = -0.4 * k; dz = -0.07 * k; A.coluna[0] = 0.32 * k; A.peito[0] = 0.18 * k; A.pescoco[0] = -0.28 * k; A.ombroE = [-0.62 * k, 0, 0.2]; A.ombroD = [-0.62 * k, 0, -0.2]; A.cotoveloE = [-0.7 * k - 0.3, 0, -0.4 * k]; A.cotoveloD = [-0.7 * k - 0.3, 0, 0.4 * k]; }
        else if (e === 'cocar') { const k = su(0, 0.5, t) * (1 - su(g.dur - 0.5, g.dur, t)); A.ombroD = [-1.35 * k, 0.2, -0.95 * k]; A.cotoveloD = [-2.15 * k, 0, 0]; A.maoD = [0.1 * sen(t * 17), 0, -0.3]; this.dedos(A, 'D', -1, 0.5 + 0.12 * sen(t * 17)); A.cabeca = [0.1, -0.12, -0.14 * k]; }
        else if (e === 'maos') { const q = t * 7; A.ombroE = [-0.72, 0, 0.02]; A.ombroD = [-0.72, 0, -0.02]; A.cotoveloE = [-1.25 + 0.06 * sen(q), 0, -0.62]; A.cotoveloD = [-1.25 - 0.06 * sen(q), 0, 0.62]; A.coluna[0] = 0.12; A.cabeca[0] = 0.16; }
        else if (e === 'enxugar') { const k = su(0, 0.6, t) * (1 - su(g.dur - 0.6, g.dur, t)); A.ombroD = [-1.75 * k, 0.6 * k, -0.55 * k]; A.cotoveloD = [-1.95 * k, 0, 0.2 * sen(t * 3) * k]; A.coluna[0] = 0.16; A.peito[0] = 0.12; }
        else if (e === 'tocar') { const k = su(0, 0.6, t) * (1 - su(g.dur - 0.7, g.dur, t)); A.coluna[0] = 0.05 + 0.08 * k; A.peito[0] = 0.04 + 0.05 * k; A.peito[1] = 0.22 * k; dz = 0.03 * k; if (g.baixo) dy = -0.32 * g.baixo * k; this.dedos(A, 'D', -1, 0.1); }
        else if (e === 'acariciar') { const k = su(0, 0.9, t) * (1 - su(g.dur - 0.9, g.dur, t)); dy = -0.36 * k * (g.baixo == null ? 1 : g.baixo); dz = -0.05 * k; A.coluna[0] = 0.05 + 0.34 * k; A.peito[0] = 0.04 + 0.2 * k; A.pescoco[0] = -0.1 * k; A.cabeca = [0.12 * k, 0.1 * sen(t * 0.8), 0.14 * k]; A.ombroE = [-0.6 * k, 0, 0.22]; A.cotoveloE = [-0.9 * k - 0.3, 0, -0.3 * k]; this.dedos(A, 'D', -1, 0.18); }
        else if (e === 'sentar') { const k = su(0, 1, t) * (1 - su(g.dur - 1, g.dur, t)); dy = (g.assento + 0.115 - 0.74 - 0.0) * k; dz = -0.33 * k; A.pelve[0] = -0.12 * k; const inc = sen(PI * cl(t, 0, 1)) + sen(PI * cl(g.dur - t, 0, 1)); A.coluna[0] = 0.12 * k + 0.4 * inc; A.peito[0] = 0.1 * k + 0.15 * inc; A.pescoco[0] = -0.12 * k; A.ombroE = [-0.55 * k, 0, 0.16]; A.ombroD = [-0.55 * k, 0, -0.16]; A.cotoveloE = [-0.62 * k - 0.2, 0, -0.2 * k]; A.cotoveloD = [-0.62 * k - 0.2, 0, 0.2 * k]; }
        else if (e === 'talhar') { A.coluna[0] = 0.12; A.peito[0] = 0.09 + 0.04 * (g.golpe || 0); A.peito[1] = -0.14 + 0.2 * (g.golpe || 0); A.pescoco[0] = 0.04; A.cabeca = [0.1, 0, -0.08]; dy = -0.03 - 0.012 * (g.golpe || 0); this.dedos(A, 'E', 1, 0.95, 0.85); this.dedos(A, 'D', -1, 0.98, 0.9); }
        else if (e === 'sino') {   /* o corpo segue a altura da corda e a força nela; o quadril desce antes das mãos */
          const y = g.yh, T = cl(g.T / 700, 0, 1), b = su(1.52, 0.86, y), al = su(1.5, 1.8, y), n = g.pega, ve = g.vh || 0; dy = (-0.29 * b - 0.075 * T - 0.05 * su(-0.2, -1.4, ve)) * n + 0.012 * al; dz = (-0.17 * b - 0.05 * T + 0.06 * al) * n; A.pelve[0] = 0.08 * b * n; A.coluna = [(0.2 * b - 0.1 * al + 0.08 * T) * n, 0.03 * sen(tt * 2), 0]; A.peito = [(0.1 * b - 0.14 * al) * n, 0, 0]; A.pescoco = [-0.18 - 0.16 * al, 0.1 * b * n, 0]; A.cabeca = [-0.22 - 0.06 * al, 0.16 * b * n, 0.03 + 0.12 * b * n]; par('clavicula', 0, 0, 0.42 * al * n); LD.forEach(([L, s]) => this.dedos(A, L, s, g.maos && g.maos[L] ? mix(0.1, 0.92, g.fecha ? g.fecha[L] : 1) : 0.25));
          if (g.solto) { const q = sen(tt * 5.2) * 0.12; this.vbalz += (-(ve) * 0.5 - this.balz * 26 - this.vbalz * 3) * dt; this.balz += this.vbalz * dt; const z = cl(this.balz, -0.5, 0.5); A.quadrilE = [-0.28 + z + q, 0, 0.1]; A.quadrilD = [-0.12 + z - q, 0, -0.1]; A.joelhoE = [0.55 - z * 0.5, 0, 0]; A.joelhoD = [0.38 - z * 0.5, 0, 0]; A.peE = [0.5, 0, 0]; A.peD = [0.5, 0, 0]; } }
      }
      LD.forEach(([L]) => { const P = this.pe[L]; A['ponta' + L] = [-Math.max(0, P.pit) * (P.s ? 0.3 : 1), 0, 0]; });
      /* olhar: pescoço, cabeça e, no resto, os olhos */
      let oy = 0, op = 0; if (this.olhar) { const q = this.olhar, r = this.ry, lx = q[0] - this.pos.x, lz = q[2] - this.pos.z, x = lx * cos(r) - lz * sen(r), z = lx * sen(r) + lz * cos(r) - (this.zOlho == null ? 0.28 : this.zOlho), y = q[1] - (this.pos.y + (this.yOlho || 1.36) + this.dy); oy = Math.atan2(x, z); op = -Math.atan2(y, Math.hypot(x, z)); if (Math.abs(oy) > 2.2) { oy = 0; op = 0; } } const ly = cl(oy, -1.15, 1.15), lp = cl(op, -0.75, 0.6), kk = Math.min(1, dt * 5); this.oy += (ly - this.oy) * kk; this.op += (lp - this.op) * kk; this.ry0 = oy ? cl(oy - this.oy * 0.88, -0.5, 0.5) : 0; this.rp0 = op ? cl(op - this.op * 0.85, -0.35, 0.35) : 0; if (e !== 'sino' || g.olhaLivre) { A.pescoco[1] += this.oy * 0.32; A.cabeca[1] += this.oy * 0.5; A.peito[1] += this.oy * 0.06; A.pescoco[0] += this.op * 0.3; A.cabeca[0] += this.op * 0.55; }
      A._dy = dy; A._dx = dx; A._dz = dz; return A;
    }
  }

  /* ─────────── tocar o sino ─────────── */
  const PZ = 0.44, CE = () => window.CorcundaCena377;
  const LUGAR = () => ({ x: CE().XR, z: CE().RODA + PZ, ry: PI });
  /** um quadro da rotina do sino. st = { f, t, n } (n = batidas, contadas por quem chama); S = Sino377; o = { toques }. Devolve o gesto para Ator.quadro (null = acabou) */
  function tocarSino(A, S, st, dt, o) {
    const C = CE(); st.t += dt; const pr = (f) => { st.f = f; st.t = 0; }, amp = S.amplitude(), alvo = 1.3; S.puxa = 0; S.freio = 0; let k = 0, kD = 0, kE = 0;
    if (!st.f) pr('olhar');
    if (st.f === 'olhar') { A.olhar = [0, 2.5, 0]; if (st.t > 1.3) pr('pegar'); return { est: 'parado', t: st.t }; }
    if (st.f === 'pegar') { A.olhar = [C.XR, 1.7, C.RODA]; kD = su(0.1, 0.75, st.t); kE = su(0.65, 1.35, st.t); k = kE; if (st.t > 1.7) { S.preso = true; st.n = 0; S.bat.length = 0; pr('embalar'); } }
    else if (st.f === 'embalar') { kD = kE = k = 1; S.puxa = Math.min(1, st.t / 0.5) * (250 + S.kg * 0.5) * (S.th < 0.85 ? 1 : 0.2); if ((amp > alvo && st.t > 2) || st.t > 17) { pr('tocar'); st.n = 0; } }
    else if (st.f === 'tocar') { kD = kE = k = 1; S.puxa = cl((alvo + 0.05 - amp) * 1800, 0, 600); if (st.n >= (o.toques || 14)) pr('frear'); }
    else if (st.f === 'frear') { kD = kE = k = 1; S.freio = 330; if (amp < 0.3 || st.t > 14) { S.preso = false; pr('soltar'); } }
    else if (st.f === 'soltar') { k = 1 - su(0, 0.6, st.t); kD = 1 - su(0.05, 0.3, st.t); kE = 1 - su(0.25, 0.55, st.t); if (st.t > 1) { pr('fim'); return null; } }
    const yh = S.preso || st.f === 'soltar' ? S.mao() : C.PEGA, t = (A.tt * 1), cima = su(0.95, 1.8, yh), ti = mix(-0.3, 0.72, cima), solto = S.yb > 0.012; void t; const mk = (s, dyy, w) => ({ p: [0, yh + dyy, PZ], r: [-PI / 2 - ti, -s * 0.45, 0], peso: w, k: 16 }), m = {}; if (kD > 0.01) m.D = mk(-1, 0.055, kD); if (kE > 0.01) m.E = mk(1, -0.055, kE);
    if (S.preso) A.olhar = null; return { est: 'sino', t: st.t, yh, vh: -C.RODA * S.w, T: S.preso ? S.T : 0, pega: k, solto, sobe: S.yb, ponta: solto ? 0 : 0.6 * su(1.66, C.ALCANCE, yh) * k, maos: m, fecha: { D: su(0.7, 0.95, kD), E: su(0.7, 0.95, kE) }, polo: { E: [1, mix(-0.75, -0.2, cima), mix(0.1, 0.15, cima)], D: [-1, mix(-0.75, -0.2, cima), mix(0.1, 0.15, cima)] }, esforco: S.preso ? 0.45 + cl(S.T / 900, 0, 0.5) : 0.1, rapido: 13, kb: 15, abre: 0.135, joelhos: 0.12, boca: solto ? 0.7 : cl(S.T / 900, 0, 0.5), palpebra: S.T > 420 ? 0.45 : undefined, segura: S.preso ? [C.XR, yh, C.RODA] : null };
  }

  /* ─────────── talhar a pedra ─────────── */
  /** punho fechado num cabo: eixo = direção do cabo (lado do polegar), dedos = para onde os dedos apontam */
  function punho(T, eixo, dedos) { const z = eixo.clone().normalize(), y = dedos.clone().addScaledVector(z, -dedos.dot(z)).normalize().negate(), x = new T.Vector3().crossVectors(y, z); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, y, z)); }
  const PONTOS = [[0.07, 0.925, 0.15], [-0.075, 0.9, 0.15], [0.0, 0.905, 0.19], [0.135, 0.985, 0.05], [-0.12, 0.99, 0.05], [0.055, 0.86, 0.2]], LUGARB = { x: 0, z: 0.75, ry: PI };
  /** um quadro da rotina de talhar. b = banca; st = { f, t }; seg = segundos de trabalho; golpe() é chamado na batida */
  function talhar(A, b, st, dt, seg, golpe) {
    const T = A.T, u = b.userData, V = (x, y, z) => new T.Vector3(x, y, z); if (!st.f) { st.f = 'pegar'; st.t = 0; st.i = 0; st.u = 0; st.c = V(...PONTOS[0]); } st.t += dt; const loc = (p) => V(-(p.x - A.pos.x), p.y - A.pos.y, -(p.z - A.pos.z)), g = { est: 'talhar', t: st.t, maos: {}, esforco: 0.15, rapido: 11, polo: { E: [1, -0.6, -0.3], D: [-1, -0.5, -0.5] }, golpe: 0 };
    const cm = u.casa.maco, ct = u.casa.tal, qm = new T.Quaternion().setFromEuler(new T.Euler(...cm.r)), qt = new T.Quaternion().setFromEuler(new T.Euler(...ct.r)), meia = new T.Quaternion().setFromAxisAngle(V(0, 1, 0), PI);
    A.olhar = [st.c.x, st.c.y, st.c.z]; const d = V(st.c.x * 0.9 + 0.1, 0.5, 0.86).normalize(), alvo = V(...PONTOS[st.i % PONTOS.length]);
    if (st.f === 'bater') { st.u += dt / 0.66; st.c.lerp(alvo, Math.min(1, dt * 3)); if (st.u >= 0.74 && !st.bateu) { st.bateu = true; golpe(st.c); } if (st.u >= 1) { st.u -= 1; st.bateu = false; if (Math.random() < 0.22) st.i++; } if (st.t > seg) { st.f = 'devolver'; st.t = 0; } }
    const e = st.u, alto = st.f !== 'bater' ? 0.55 : e < 0.55 ? su(0, 0.55, e) : e < 0.62 ? 1 : e < 0.74 ? 1 - Math.pow((e - 0.62) / 0.12, 2) : 0; g.golpe = 1 - alto;
    /* posições de trabalho, no espaço da banca */
    const punT = st.c.clone().addScaledVector(d, 0.133 + 0.0), cab = st.c.clone().addScaledVector(d, 0.23), hyB = V(-0.96, 0.12, -0.12).normalize(), hyA = V(-0.45, 0.85, 0.3).normalize(), hy = hyB.clone().lerp(hyA, alto).normalize(), cent = cab.clone().addScaledVector(d, 0.05).add(V(0.17, 0.3, 0.02).multiplyScalar(alto)), punM = cent.clone().addScaledVector(hy, -0.17);
    const qMt = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), hy), qTt = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d); let kM = 1, kT = 1, w = 1; if (st.f === 'pegar') { w = su(0, 0.6, st.t); kM = su(0.7, 1.3, st.t); kT = su(0.7, 1.2, st.t); if (st.t > 1.35) { st.f = 'bater'; st.t = 0; } } if (st.f === 'devolver') { kM = 1 - su(0, 0.6, st.t); kT = 1 - su(0.05, 0.6, st.t); w = 1 - su(0.75, 1.3, st.t); if (st.t > 1.4) { u.maco.position.set(...cm.p); u.maco.quaternion.copy(qm); u.tal.position.set(...ct.p); u.tal.quaternion.copy(qt); return null; } }
    const cenT = st.c.clone().addScaledVector(d, 0.133); void cenT; const pm = V(...cm.p).lerp(cent.clone().addScaledVector(hy, -0.145), kM), pt = V(...ct.p).lerp(st.c.clone().addScaledVector(d, 0.133), kT), QM = qm.clone().slerp(qMt, kM), QT = qt.clone().slerp(qTt, kT); u.maco.position.copy(pm); u.maco.quaternion.copy(QM); u.tal.position.copy(pt); u.tal.quaternion.copy(QT);
    const ax = (q) => V(0, 1, 0).applyQuaternion(q), gm = pm.clone().addScaledVector(ax(QM), -0.03), gt = pt.clone().addScaledVector(ax(QT), 0.02), lv = (v) => v.clone().applyQuaternion(meia); void punM; void punT;
    const pD = loc(gm), pE = loc(gt); g.maos.D = { p: [pD.x, pD.y, pD.z], q: punho(T, lv(ax(QM)), V(0.15, -0.35, 1)), peso: w, k: 22 }; g.maos.E = { p: [pE.x, pE.y, pE.z], q: punho(T, lv(ax(QT)), V(-1, -0.1, 0.55)), peso: w, k: 22 }; return g;
  }
  window.CorcundaGestos377 = { tocarSino, talhar, punho, LUGAR, LUGARB, Ator, giro, su, mix, cl };
})();
