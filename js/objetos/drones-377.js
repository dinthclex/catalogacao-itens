/* ============================================================================================================================================
 * js/objetos/drones-377.js — [377ª rodada] DRONES: modelos refeitos, voo pilotado, câmera de dois eixos e app "Drones" (window.Drones377)
 *
 * Pedido (literal): "Sobre os objetos 'Drone', estão com z-fightng. Não deixe partes voando. Devem ser funcionais, controláveis e a câmera deve
 * ter dois eixos para efetuar apontamentos. Deve ser possível ver o que a câmera vê por algum acesso no sistema simulado de PCs ou no celular do
 * app."
 *
 * CAUSAS: 1) os protetores das hélices eram anéis soltos em volta do rotor (nada os prendia ao braço) e as pernas e a barra de luzes ficavam a
 * alguns milímetros do casco; 2) braços, casco e tampa eram caixas com faces no mesmo plano (z-fighting) e o cone do holofote (40 m) atravessava o
 * chão; 3) a câmera só olhava para o alvo da rotina; não havia comando de voo nem imagem fora do "Ver pelo drone".
 *
 * O que faz:
 *   • MODELOS: quadricóptero (1,1 m), hexacóptero (1,6 m, câmera térmica ao lado da comum) e VTOL de asa fixa (2,4 m). Casco com a forma
 *     arredondada de verdade, braços tubulares encaixados no casco e no suporte do motor, hélices torcidas (só elas giram), protetor preso por três
 *     hastes, trem de pouso com dobradiça, bateria, antenas, alto-falante, holofote em junta, ailerons, profundor e hélice de empuxo no VTOL.
 *   • CÂMERA DE DOIS EIXOS: garfo que gira (azimute, sem limite) e corpo que inclina (de 90° para baixo a 30° para cima), com a base estabilizada
 *     (a imagem não balança quando o drone inclina). Livre, apontada para a frente, ou TRAVADA num ponto do cenário (toque na imagem).
 *   • VOO PILOTADO: decolar, pousar, voltar à base, pairar; frente/ré, lados, subir/descer e girar; não atravessa parede, prédio nem chão.
 *   • ONDE VER E COMANDAR: app "Drones" do celular e do PC simulado (todos os sistemas), janela solta (botão nas propriedades) e tela cheia no 3D
 *     (E no drone). A imagem é uma segunda visão do cenário, desenhada a partir da lente, na qualidade escolhida.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.Drones377) return;
  const PI = Math.PI, TAU = PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v)), G = PI / 180;
  const wrap = (a) => ((a + PI) % TAU + TAU) % TAU - PI;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = (v, d) => v.toFixed(d).replace('.', ',');
  const V3 = () => window.View3D, RP = () => window.RobosPatrulha, mapa = () => (V3() && V3()._map) || null;
  const toast = (t, d) => { try { Utils.toast(t, { duration: d || 3000 }); } catch (e) { /* ignora */ } };

  /* ═════════════════════════════ materiais próprios (um jogo por motor) ═════════════════════════════ */
  function mats(eng, M) {
    if (eng._dr377) return eng._dr377; const T = eng.THREE, S = (c, r, m, e) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m }, e || {}));
    const o = {
      carbono: S(0x23272e, 0.42, 0.25), casco: S(0xdfe4ea, 0.34, 0.12), escuro: S(0x2b3440, 0.4, 0.2), aluminio: S(0xb4bcc6, 0.36, 0.45), bateria: S(0x3b4450, 0.55, 0.1), laranja: S(0xf97316, 0.45, 0.05),
      verde: S(0x22c55e, 0.4, 0, { emissive: 0x16a34a, emissiveIntensity: 1.4 }), vermelho: S(0xef4444, 0.4, 0, { emissive: 0xdc2626, emissiveIntensity: 1.4 }), termica: S(0x7c2d12, 0.12, 0.6),
      disco: new T.MeshBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.16, depthWrite: false, side: T.DoubleSide }),
    };
    if (M.lente && M.lente.envMap) ['casco', 'aluminio', 'termica'].forEach((k) => { o[k].envMap = M.lente.envMap; o[k].envMapIntensity = 0.7; });
    Object.values(o).forEach((m) => { m.userData = { odCompartilhado: true }; }); eng._dr377 = o; return o;
  }

  /* ═════════════════════════════ geometrias ═════════════════════════════ */
  function deTri(T, tri) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(tri, 3)); g.computeVertexNormals(); return g; }
  /** liga anéis (mesma contagem de pontos) por faces, com tampas; `inv` troca o lado de fora */
  function aneis(T, L, inv, suave) {
    const P = [], n = L[0].length, idx = [], q = (a, b, c) => (inv ? idx.push(a, c, b) : idx.push(a, b, c)); L.forEach((r) => r.forEach((p) => P.push(p[0], p[1], p[2])));
    for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < n; j++) { const k = (j + 1) % n, a = i * n + j, b = i * n + k, c = a + n, d = b + n; q(a, b, c); q(b, d, c); }
    [0, L.length - 1].forEach((i, f) => { for (let j = 1; j < n - 1; j++) (f ? q(i * n, i * n + j, i * n + j + 1) : q(i * n, i * n + j + 1, i * n + j)); });
    let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(idx); if (!suave) g = g.toNonIndexed(); g.computeVertexNormals(); return g;
  }
  /** pá de hélice torcida: do cubo (r0) à ponta (R) ao longo de +x·s; ângulo maior na raiz, como numa hélice de verdade */
  function pa(T, R, corda, s, giro) {
    const L = [], N = 7; for (let i = 0; i <= N; i++) { const u = i / N, r = 0.012 + (R - 0.012) * u, c = corda * (u < 0.12 ? 0.55 + u * 3.6 : 1 - Math.pow(u, 2.4) * 0.62) / 2, th = (24 - 16 * u) * G * giro, e = 0.0032 - 0.0018 * u, C = Math.cos(th), S = Math.sin(th), V = (a, b) => [r * s, a * S + b * C, (a * C - b * S) * s]; L.push([V(c, 0), V(c * 0.3, e), V(-c * 0.5, e * 0.7), V(-c, 0), V(-c * 0.4, -e * 0.5), V(c * 0.4, -e * 0.5)]); }
    return aneis(T, L, false, true);
  }
  /** pedaço de asa com perfil: z de z0 a z1, bordo de ataque x(z), corda c(z), espessura e diedro; corte < 1 deixa o lugar do aileron */
  function asa(T, z0, z1, ata, corda, y, esp, corte) {
    const sec = (z) => { const c = corda(z), x0 = ata(z), Y = y(z), e = esp * c, k = corte || 1, f = (u) => e * 2.9 * (0.2969 * Math.sqrt(u) - 0.126 * u - 0.3516 * u * u + 0.2843 * u * u * u - 0.1036 * u * u * u * u) * 1.72, us = [0, 0.03, 0.12, 0.3, 0.55, 0.78, 1].map((u) => u * k), P = [];
      us.forEach((u) => P.push([x0 - c * u, Y + f(u) + 0.0012, z])); us.slice().reverse().forEach((u, i) => { if (i < us.length - 1) P.push([x0 - c * u, Y - f(u) * 0.55 - 0.0012, z]); }); return P; };
    const n = Math.max(1, Math.round(Math.abs(z1 - z0) / 0.25)), L = []; for (let i = 0; i <= n; i++) L.push(sec(z0 + (z1 - z0) * i / n)); return aneis(T, L, z1 > z0, false);
  }
  /** cunha (aileron, profundor, leme): dobradiça em x = 0, corda c para trás (−x), de z0 a z1 */
  function cunha(T, z0, z1, c, e, vert) { const R = (z) => { const L = [[0, e / 2], [-c, 0.0012], [-c, -0.0012], [0, -e / 2]].map(([x, h]) => (vert ? [x, z, h] : [x, h, z])); return L; }; return aneis(T, [R(z0), R(z1)], (z1 > z0) !== !!vert, false); }
  function revolucao(T, perfil, seg) { const g = new T.LatheGeometry(perfil.map(([x, r]) => new T.Vector2(Math.max(0.0001, r), x)), seg || 20); g.rotateZ(-PI / 2); return g; }   /* perfil [[x, raio]…] ao longo de +x */
  function esferoide(T, a, b, c, seg) { const g = new T.SphereGeometry(1, seg || 24, Math.round((seg || 24) * 0.6)); g.scale(a, b, c); g.computeVertexNormals(); const N = g.attributes.normal, P = g.attributes.position; for (let i = 0; i < P.count; i++) { let x = P.getX(i) / a / a, y = P.getY(i) / b / b, z = P.getZ(i) / c / c; const m = Math.hypot(x, y, z) || 1; N.setXYZ(i, x / m, y / m, z / m); } return g; }
  /** bloco de quinas chanfradas (44 triângulos) */
  function bloco(T, w, h, d, q) { const x = w / 2, y = h / 2, z = d / 2, r = Math.min(q == null ? 0.006 : q, x * 0.9, y * 0.9, z * 0.9), F = (xx, zz, Y) => [[xx - r, Y, zz], [-xx + r, Y, zz], [-xx, Y, zz - r], [-xx, Y, -zz + r], [-xx + r, Y, -zz], [xx - r, Y, -zz], [xx, Y, -zz + r], [xx, Y, zz - r]]; return aneis(T, [F(x - r, z - r, -y), F(x, z, -y + r), F(x, z, y - r), F(x - r, z - r, y)], true, false); }

  /* ═════════════════════════════ montagem (ossos: corpo, gimbalY, gimbalP, holofote, rotorN, pernaE/D, propulsor…) ═════════════════════════════ */
  function montar(T, M, Lz, D, eng) {
    const X = mats(eng, M), asaFixa = !!D.asa, hexa = D.rotores === 6, k = hexa ? 1.35 : 1, H0 = D.solo;
    const cilG = (a, b, h, s) => new T.CylinderGeometry(a, b, h, s || 14), toroG = (r, t, s, arco) => new T.TorusGeometry(r, t, 6, s || 24, arco || TAU);
    /** tubo reto entre dois pontos */
    const tubo = (osso, a, b, r, mat, seg) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), d = B.clone().sub(A), L = d.length(), e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize())), m = A.add(B).multiplyScalar(0.5); rig.peca(osso, cilG(r, r, L, seg || 8), mat, { x: m.x, y: m.y, z: m.z, rx: e.x, ry: e.y, rz: e.z }); };
    const gim = asaFixa ? [0.40, -0.098, 0] : [0.13 * k, -0.068 * k, 0], yMot = asaFixa ? 0.075 : 0.03 * k, pos = [], os = [{ nome: 'corpo', pos: [0, H0, 0] }, { nome: 'gimbalY', pai: 'corpo', pos: gim }, { nome: 'gimbalP', pai: 'gimbalY', pos: [0, hexa ? -0.074 : -0.062, 0] }];
    const hol = asaFixa ? [0.20, -0.112, 0] : [-0.02 * k, -0.074 * k, 0]; os.push({ nome: 'holofote', pai: 'corpo', pos: [hol[0], hol[1] - 0.03, 0] });
    for (let i = 0; i < D.rotores; i++) { let x, z; if (asaFixa) { x = i < 2 ? 0.42 : -0.42; z = (i % 2 ? -1 : 1) * 0.55; } else { const a = TAU * (i + 0.5) / D.rotores; x = Math.cos(a) * D.braco; z = Math.sin(a) * D.braco; } pos.push([x, z]); os.push({ nome: 'rotor' + i, pai: 'corpo', pos: [x, yMot + 0.058, z] }); }
    const pz = asaFixa ? 0.062 : 0.085 * k, py = asaFixa ? -0.085 : -0.048 * k; ['E', 'D'].forEach((L) => os.push({ nome: 'perna' + L, pai: 'corpo', pos: [asaFixa ? -0.02 : 0, py, (L === 'E' ? 1 : -1) * pz] }));
    if (asaFixa) os.push({ nome: 'propulsor', pai: 'corpo', pos: [-0.545, 0, 0] }, { nome: 'aileronE', pai: 'corpo', pos: [-0.118, 0.0885, 0] }, { nome: 'aileronD', pai: 'corpo', pos: [-0.118, 0.0885, 0] }, { nome: 'profundor', pai: 'corpo', pos: [-0.803, 0.062, 0] });
    const rig = RigOssos.criar(T, os), P = (o, g, m, c) => rig.peca(o, g, m, c);

    if (asaFixa) {
      P('corpo', revolucao(T, [[0.62, 0], [0.612, 0.022], [0.585, 0.045], [0.52, 0.074], [0.42, 0.096], [0.28, 0.11], [0.05, 0.114], [-0.18, 0.105], [-0.36, 0.08], [-0.47, 0.055], [-0.5, 0.05], [-0.5, 0]].reverse(), 26), X.casco);
      const ata = (z) => 0.17 - Math.abs(z) * 0.075, cor = (z) => 0.36 - Math.abs(z) * 0.13, yy = (z) => 0.082 + Math.max(0, Math.abs(z) - 0.6) * 0.05;
      [1, -1].forEach((s) => { P('corpo', asa(T, 0, s * 0.66, ata, cor, yy, 0.11), X.casco); P('corpo', asa(T, s * 0.66, s * 1.08, ata, cor, yy, 0.11, 0.76), X.casco); P('corpo', asa(T, s * 1.08, s * 1.2, ata, cor, yy, 0.11), X.laranja);
        const L = s > 0 ? 'E' : 'D', xh = (z) => ata(z) - cor(z) * 0.772, a = [xh(0.665), yy(0.665)], b = [xh(1.075), yy(1.075)], c = [cor(0.665) * 0.222, cor(1.075) * 0.222];   /* aileron: segue o bordo de fuga e a inclinação da asa */
        const F = (x, y, z, q) => [[x, y + 0.0062, z], [x - q, y - 0.0005, z], [x - q, y - 0.0025, z], [x, y - 0.0075, z]], b0 = [-0.118, 0.0885]; P('aileron' + L, aneis(T, [F(a[0] - b0[0], a[1] - b0[1], s * 0.663, c[0]), F(b[0] - b0[0], b[1] - b0[1], s * 1.077, c[1])], s > 0, false), X.escuro);
        /* viga do motor: da asa à cauda, com ponteiras */
        P('corpo', cilG(0.0175, 0.0175, 1.3, 14), X.carbono, { x: -0.16, y: 0.062, z: s * 0.55, rz: PI / 2 }); [[0.49, 1], [-0.81, -1]].forEach(([x, f]) => P('corpo', esferoide(T, 0.03, 0.0176, 0.0176, 12), X.escuro, { x, y: 0.062, z: s * 0.55 }) || f);
        /* deriva com leme fixo, enraizada na viga */
        P('corpo', aneis(T, [0.066, 0.27].map((h, i) => { const c0 = i ? 0.09 : 0.15, x0 = i ? -0.735 : -0.66; return [[x0, h, s * 0.55], [x0 - c0 * 0.35, h, s * 0.55 + 0.006], [x0 - c0, h, s * 0.55 + 0.001], [x0 - c0, h, s * 0.55 - 0.001], [x0 - c0 * 0.35, h, s * 0.55 - 0.006]]; }), false, false), X.casco);
        P('corpo', esferoide(T, 0.012, 0.007, 0.007, 10), s > 0 ? X.verde : X.vermelho, { x: ata(1.19) + 0.001, y: yy(1.19), z: s * 1.195 });   /* luz de navegação na ponta: vermelha à esquerda, verde à direita */
      });
      P('corpo', aneis(T, [-0.548, 0.548].map((z) => [[-0.69, 0.062, z], [-0.72, 0.0685, z], [-0.8, 0.0665, z], [-0.8, 0.0575, z], [-0.72, 0.0555, z]]), true, false), X.casco); P('profundor', cunha(T, -0.52, 0.52, 0.055, 0.009), X.escuro);
      P('corpo', cilG(0.03, 0.045, 0.03, 16), X.escuro, { x: -0.513, rz: PI / 2 }); P('propulsor', cilG(0.016, 0.022, 0.03, 14), X.aluminio, { x: 0, rz: PI / 2 });
      [1, -1].forEach((s) => { const g = pa(T, 0.16, 0.03, s, 1); g.rotateY(PI / 2); g.rotateX(PI / 2); P('propulsor', g, M.helice, { x: -0.004, sombra: false }); });
      P('corpo', bloco(T, 0.2, 0.012, 0.09, 0.004), X.escuro, { x: 0.33, y: 0.098, rz: -0.075 });   /* tampa da bateria */
      P('corpo', cilG(0.003, 0.004, 0.12, 6), M.junta, { x: -0.28, y: 0.14 }); P('corpo', cilG(0.01, 0.013, 0.02, 10), M.junta, { x: -0.28, y: 0.088 });
    } else {
      /* casco: barriga escura e tampa clara, duas formas arredondadas de tamanhos diferentes (as bordas se cruzam, nenhuma face coincide) */
      P('corpo', esferoide(T, 0.205 * k, 0.062 * k, 0.128 * k, 28), X.escuro, { y: 0 }); P('corpo', esferoide(T, 0.186 * k, 0.07 * k, 0.112 * k, 28), X.casco, { y: 0.022 * k, x: 0.004 });
      P('corpo', bloco(T, 0.13 * k, 0.062 * k, 0.092 * k, 0.008), X.bateria, { x: -0.155 * k, y: 0.008 * k }); P('corpo', bloco(T, 0.012, 0.03 * k, 0.05 * k, 0.004), X.laranja, { x: -0.223 * k, y: 0.008 * k });   /* bateria encaixada atrás, com a trava */
      for (let i = 0; i < 4; i++) P('corpo', bloco(T, 0.004, 0.006, 0.012, 0.0015), i < 3 ? M.led : M.junta, { x: -0.2155 * k - 0.0035, y: 0.03 * k, z: (i - 1.5) * 0.018 * k, sombra: false });
      for (let i = 0; i < D.rotores; i++) {
        const [x, z] = pos[i], L = Math.hypot(x, z), ux = x / L, uz = z / L; tubo('corpo', [ux * 0.07 * k, 0.012 * k, uz * 0.07 * k], [ux * (L - 0.02), yMot, uz * (L - 0.02)], 0.0135 * k, X.carbono, 12); tubo('corpo', [ux * 0.1 * k, 0.0135 * k, uz * 0.1 * k], [ux * 0.155 * k, 0.0165 * k, uz * 0.155 * k], 0.0185 * k, X.laranja, 12);
        const nav = Math.abs(z) < 0.05 ? null : z > 0 ? X.verde : X.vermelho; if (nav) P('corpo', esferoide(T, 0.012, 0.009, 0.012, 10), nav, { x, y: yMot - 0.024, z, sombra: false });
        if (!hexa) {   /* protetor: anel preso por três hastes que saem do suporte do motor */
          const R = D.helice + 0.016, yA = yMot + 0.062; P('corpo', toroG(R, 0.0065, 36), X.escuro, { x, y: yA, z, rx: PI / 2 }); for (let j = 0; j < 3; j++) { const a = Math.atan2(uz, ux) + PI + (j - 1) * TAU / 3 + PI / 3, c = Math.cos(a), s = Math.sin(a); tubo('corpo', [x + c * 0.02, yMot - 0.004, z + s * 0.02], [x + c * R, yA - 0.002, z + s * R], 0.0042, X.escuro, 6); }
        }
      }
      [[-0.06, 0.055], [-0.06, -0.055]].forEach(([x, z]) => { P('corpo', cilG(0.008 * k, 0.011 * k, 0.02 * k, 10), M.junta, { x: x * k, y: 0.08 * k, z: z * k }); tubo('corpo', [x * k, 0.085 * k, z * k], [x * k - 0.012, 0.085 * k + 0.1, z * k * 1.12], 0.003, M.junta, 6); });   /* antenas */
      P('corpo', cilG(0.03 * k, 0.034 * k, 0.014 * k, 18), X.escuro, { x: 0.012 * k, y: 0.092 * k });   /* módulo de posição, na tampa */
    }
    /* luzes de patrulha (vermelha e azul), sobre uma base que entra na tampa */
    const lx = asaFixa ? 0.1 : 0.075 * k, ly = asaFixa ? 0.128 : 0.09 * k; P('corpo', bloco(T, 0.034, asaFixa ? 0.03 : 0.022 * k, 0.086, 0.004), M.junta, { x: lx, y: ly - (asaFixa ? 0.008 : 0.006 * k) });
    P('corpo', bloco(T, 0.026, 0.016, 0.037, 0.005), Lz.verm, { x: lx, y: ly + 0.0105, z: 0.0205, sombra: false }); P('corpo', bloco(T, 0.026, 0.016, 0.037, 0.005), Lz.azul, { x: lx, y: ly + 0.0105, z: -0.0205, sombra: false });
    /* alto-falante na barriga, com a grade virada para baixo */
    const ax = asaFixa ? 0.02 : -0.1 * k, ay = asaFixa ? -0.112 : -0.052 * k; P('corpo', cilG(0.024 * k, 0.03 * k, 0.034, 18), X.escuro, { x: ax, y: ay }); P('corpo', cilG(0.024 * k, 0.024 * k, 0.004, 18), M.borracha, { x: ax, y: ay - 0.0185 }); [0.008, 0.016].forEach((r) => P('corpo', toroG(r * k, 0.0012, 16), X.aluminio, { x: ax, y: ay - 0.0205, rx: PI / 2 }));

    /* motores (parados) e hélices (giram) */
    const discos = [];
    for (let i = 0; i < D.rotores; i++) {
      const [x, z] = pos[i], s = i % 2 ? -1 : 1, r = asaFixa ? 0.021 : 0.022 * k; P('corpo', cilG(r * 1.15, r * 1.25, 0.03, 18), X.escuro, { x, y: yMot, z }); P('corpo', cilG(r, r, 0.03, 18), X.aluminio, { x, y: yMot + 0.029, z }); P('corpo', cilG(r * 0.55, r * 0.8, 0.007, 14), M.junta, { x, y: yMot + 0.0465, z });
      P('rotor' + i, cilG(0.009, 0.011, 0.018, 12), M.pistao); P('rotor' + i, esferoide(T, 0.009, 0.006, 0.009, 10), X.laranja, { y: 0.009 }); [1, -1].forEach((l) => P('rotor' + i, pa(T, D.helice, D.helice * 0.17, l, s), M.helice, { sombra: false }));
    }
    /* câmera em dois eixos: anel fixo no casco → garfo que gira (azimute) → corpo da câmera que inclina, entre os braços do garfo */
    const bz = hexa ? 0.062 : 0.046, gp = hexa ? -0.074 : -0.062;
    P('corpo', cilG(0.03 * k, 0.034 * k, 0.03, 20), X.escuro, { x: gim[0], y: gim[1] + 0.012, z: 0 });
    if (!asaFixa) tubo('corpo', [gim[0] - 0.012, gim[1] + 0.02, 0], [0.09 * k, -0.02 * k, 0], 0.02 * k, X.escuro, 12);
    P('gimbalY', cilG(0.026 * k, 0.026 * k, 0.014, 20), X.aluminio, { y: -0.009 }); P('gimbalY', bloco(T, 0.02, 0.01, bz * 2 + 0.012, 0.003), X.aluminio, { y: -0.018 });
    [1, -1].forEach((s) => { P('gimbalY', bloco(T, 0.02, -gp + 0.004, 0.008, 0.003), X.aluminio, { y: -0.016 + (gp + 0.004) / 2, z: s * (bz + 0.002) }); P('gimbalY', cilG(0.013, 0.013, 0.01, 16), X.escuro, { y: gp, z: s * (bz + 0.009), rx: PI / 2 }); P('gimbalP', cilG(0.006, 0.006, 0.012, 10), M.pistao, { z: s * (bz - 0.006), rx: PI / 2 }); });
    const corpoCam = (z, r) => { P('gimbalP', bloco(T, 0.056, 0.05, r * 2 + 0.008, 0.012), X.casco, { x: -0.004, z }); P('gimbalP', cilG(r, r * 0.94, 0.026, 22), M.junta, { x: 0.034, z, rz: -PI / 2 }); P('gimbalP', toroG(r - 0.0025, 0.003, 22), X.aluminio, { x: 0.047, z, ry: PI / 2 }); };
    if (hexa) { corpoCam(0.024, 0.021); corpoCam(-0.026, 0.017); P('gimbalP', esferoide(T, 0.007, 0.0165, 0.0165, 16), M.lente, { x: 0.0455, z: 0.024 }); P('gimbalP', esferoide(T, 0.006, 0.0125, 0.0125, 16), X.termica, { x: 0.0455, z: -0.026 }); }
    else { corpoCam(0, 0.023); P('gimbalP', esferoide(T, 0.008, 0.0185, 0.0185, 16), M.lente, { x: 0.0455 }); P('gimbalP', cilG(0.003, 0.003, 0.004, 8), Lz.verm, { x: 0.0255, y: 0.0175, z: 0.017, rz: PI / 2, sombra: false }); }
    /* holofote em junta esférica: o corpo aponta para onde a câmera aponta */
    P('corpo', cilG(0.012, 0.016, 0.034, 12), X.escuro, { x: hol[0], y: hol[1] - 0.008 }); P('holofote', esferoide(T, 0.0125, 0.0125, 0.0125, 12), X.aluminio); (hexa ? [0.024, -0.024] : [0]).forEach((z) => { P('holofote', cilG(0.017, 0.024, 0.034, 18), X.escuro, { y: -0.024, z }); P('holofote', cilG(0.0205, 0.0205, 0.004, 18), M.visor, { y: -0.0405, z, sombra: false }); });
    if (hexa) P('holofote', bloco(T, 0.012, 0.012, 0.06, 0.003), X.aluminio, { y: -0.012 });
    /* trem de pouso: dobradiça no casco; as duas hastes e o patim giram juntos para fora em voo */
    ['E', 'D'].forEach((L) => {
      const s = L === 'E' ? 1 : -1, alt = H0 + py - 0.0105, ab = asaFixa ? 0.07 : 0.055 * k, dx = asaFixa ? 0.13 : 0.075 * k, c = asaFixa ? 0.42 : 0.34 * k;
      [1, -1].forEach((f) => { P('corpo', bloco(T, 0.022, 0.024, 0.022, 0.004), X.escuro, { x: (asaFixa ? -0.02 : 0) + f * dx, y: py + (asaFixa ? 0.004 : 0.006), z: s * (pz - 0.004) }); tubo('perna' + L, [f * dx, 0, 0], [f * dx * 1.22, -alt, s * ab], 0.0062 * k, X.carbono, 8); P('perna' + L, esferoide(T, 0.0085 * k, 0.0085 * k, 0.0085 * k, 10), X.aluminio, { x: f * dx }); });
      P('perna' + L, cilG(0.0082 * k, 0.0082 * k, c, 10), X.carbono, { y: -alt, z: s * ab, rz: PI / 2 }); [1, -1].forEach((f) => P('perna' + L, cilG(0.0105, 0.0105, 0.03, 10), M.borracha, { x: f * c * 0.42, y: -alt, z: s * ab, rz: PI / 2 }));
    });
    rig._discosDe = (raiz) => { for (let i = 0; i < D.rotores + (asaFixa ? 1 : 0); i++) { const pr = i === D.rotores, m = new T.Mesh(new T.RingGeometry(0.014, pr ? 0.158 : D.helice * 0.985, 28), X.disco); if (pr) { m.rotation.y = PI / 2; m.position.x = -0.004; } else { m.rotation.x = -PI / 2; m.position.y = 0.0015; } m.visible = false; m.userData.semPick = true; m.userData.semAssar = true; m.renderOrder = 4; rig.osso(pr ? 'propulsor' : 'rotor' + i).add(m); discos.push(m); } void raiz; };
    rig.discos = discos; return { rig, pos };
  }

  /* ═════════════════════════════ estado de comando de cada drone ═════════════════════════════ */
  const est = (e) => e.dr || (e.dr = { az: e.ang || 0, tilt: -0.35, zoom: 1, modo: 'auto', alvo: null, st: {}, luz: null, giro: 0, atual: [0, -0.35] });
  const TIPO = 'drone-patrulha', lista = () => { const R = RP(), V = V3(), eng = V && V._engine; return R ? [...R.ENT.values()].filter((e) => e.tipo === 'drone' && e.eng === eng && e.g) : []; };
  /** drone recém-criado: na tela "Interagir" da Galeria ele espera no chão, já sob comando, em vez de sair voando pela rotina */
  function novo(e) { const m = mapa(), I = window.InteragirObjeto; if (I && m && String(m.id || '').indexOf(I.PREFIXO) === 0) { e.piloto = true; est(e).modo = 'frente'; } }
  function assumir(e, on) { const d = est(e); e.piloto = on !== false; e.missao = null; Object.keys(d.st).forEach((k) => { d.st[k] = 0; }); if (e.piloto) { e.script = null; if (d.modo === 'auto') { d.modo = 'livre'; d.az = e.ang; d.tilt = -0.35; } } else { d.modo = 'auto'; d.alvo = null; d.luz = null; e.estado = e.y - (e.chaoY || 0) > 0.3 ? 'sobrevoo' : 'decolando'; } }
  function missao(e, qual) { if (!e.piloto) assumir(e, true); e.missao = qual; }
  const noChao = (e) => e.y - (e.chaoY || 0) < 0.06;

  const chaoDe = (e, x, z) => { const M = window.Mapping, m = mapa(); if (!M || !m || !M.alturaDoPiso) return 0; try { const y = M.alturaDoPiso(m, x, z, { limite: e.y + 0.35, ignorarTipos: ['robo-policial', TIPO] }); return Number.isFinite(y) ? y : 0; } catch (er) { return 0; } };
  /** parede ou objeto no caminho, na altura do drone (caixas do mapa: barato e sem montar malha nenhuma) */
  function barra(e, x, z) {
    const m = mapa(), M = window.Mapping; if (!m) return false; const aP = +m.alturaPiso || 2.8, D = e.modelo(), r = Math.max(D.w, D.d) / 2 + 0.08, y0 = e.y + 0.05, y1 = e.y + D.h;
    for (const w of m.walls || []) {
      const b = (+w.piso || 0) * aP, t = b + (+w.altura || aP); if (y0 > t || y1 < b) continue; const dx = w.x2 - w.x1, dz = w.y2 - w.y1, L2 = dx * dx + dz * dz || 1e-6, P = (px, pz) => { const u = cl(((px - w.x1) * dx + (pz - w.y1) * dz) / L2, 0, 1); return [w.x1 + dx * u, w.y1 + dz * u]; };
      const q = P(x, z), d = Math.hypot(x - q[0], z - q[1]) - (+w.espessura || 0.12) / 2; if (d > r) continue; const a = P(e.x, e.z), da = Math.hypot(e.x - a[0], e.z - a[1]) - (+w.espessura || 0.12) / 2; if (d >= da) continue; if (y1 < b + 2.2 && D.w < 1.2 && (m.portas || []).some((p) => Math.hypot((+p.x || 0) - q[0], (+p.y || 0) - q[1]) < 0.35)) continue; return true;
    }
    const L = (M && M._candidatosPiso ? (() => { try { return M._candidatosPiso(m, x, z, 1.5); } catch (er) { return null; } })() : null) || m.objects || [];
    const dentro = (o, px, pz, f) => { const a = +o.angulo || 0, c = Math.cos(a), s = Math.sin(a), dx = px - o.x, dz = pz - o.y, lx = dx * c + dz * s, lz = -dx * s + dz * c, w = (+o.largura || (+o.raio || 0.3) * 2) / 2 + f, d = (+o.profundidade || (+o.raio || 0.3) * 2) / 2 + f; return Math.abs(lx) <= w && Math.abs(lz) <= d; };
    for (const o of L) { if (o === e.obj || o.id === e.obj.id || o.visibility === false || o.oculto || o.tipo === TIPO) continue; const h = +o.altura || 0; if (h < 0.12) continue; const b = (+o.piso || 0) * aP + (+o.elevacao || 0); if (y0 > b + h - 0.03 || y1 < b) continue; if (dentro(o, x, z, 0.3) && !dentro(o, e.x, e.z, 0.3)) return true; }
    return false;
  }

  /* ═════════════════════════════ voo pilotado ═════════════════════════════ */
  function voar(e, dt) {
    const d = est(e), s = d.st, M = e.modelo(), vmax = Math.min(M.vel, 22), S = (k) => +s[k] || 0; e.t += dt; let fr = S('fr'), la = S('la'), sb = S('sb'), gi = S('gi'); const mexeu = fr || la || sb || gi;
    if ((e.tCh = (e.tCh || 0) - dt) <= 0) { e.tCh = 0.12; e.chaoY = chaoDe(e, e.x, e.z); } const alt = e.y - e.chaoY, chao = alt < 0.02;
    if (e.missao && mexeu) e.missao = null;   /* mexer nos comandos cancela a manobra automática */
    let vf = fr * vmax, vl = la * vmax * 0.7, vy = sb > 0 ? sb * 4 : sb * 3;
    if (e.missao === 'decolar') { vy = cl((2.6 - alt) * 1.4, 0.4, 2.2); if (alt > 2.5) e.missao = null; }
    else if (e.missao === 'pousar') { vf = vl = 0; vy = -cl(alt * 0.8, 0.35, 2.4); if (chao) { e.missao = null; e.pousouEm = e.t; } }
    else if (e.missao === 'base') { const dx = e.base.x - e.x, dz = e.base.z - e.z, q = Math.hypot(dx, dz); if (q < 0.25 && Math.hypot(e.vx, e.vz) < 0.6) e.missao = 'pousar'; else { const seg = Math.max(8, alt), v = Math.min(vmax * 0.7, Math.sqrt(3 * q)), ca = Math.cos(e.ang), sa = Math.sin(e.ang); vy = q > 6 ? cl((seg - alt) * 0.9, -2, 3) : cl((3 - alt) * 0.6, -2, 1); const k = alt < 6 && q > 6 ? 0.15 : 1, wx = dx / (q || 1) * v * k, wz = dz / (q || 1) * v * k; vf = wx * ca + wz * sa; vl = -wx * sa + wz * ca; if (q > 3) gi = cl(wrap(Math.atan2(dz, dx) - e.ang) * 1.5, -1, 1); } }
    if (chao && vy <= 0) { vf = vl = 0; gi = 0; if (vy < 0 || !e.missao) vy = 0; }
    if (e.bateria <= 0 && !chao) { vy = -1.2; vf *= 0.3; vl *= 0.3; }
    d.giro += (gi * 1.7 - d.giro) * Math.min(1, dt * 5); e.ang = wrap(e.ang + d.giro * dt);
    const ca = Math.cos(e.ang), sa = Math.sin(e.ang), vxA = vf * ca - vl * sa, vzA = vf * sa + vl * ca, ax = cl((vxA - e.vx) * 2.2, -7, 7), az = cl((vzA - e.vz) * 2.2, -7, 7); e.vx += ax * dt; e.vz += az * dt; e.vy += cl((vy - e.vy) * 3.2, -8, 8) * dt;
    if (chao && vy <= 0) { e.vx *= Math.max(0, 1 - dt * 8); e.vz *= Math.max(0, 1 - dt * 8); }
    const nx = e.x + e.vx * dt, nz = e.z + e.vz * dt; d.obst = false;
    if (Math.abs(e.vx) + Math.abs(e.vz) > 0.02) { if (!barra(e, nx, nz)) { e.x = nx; e.z = nz; } else { d.obst = true; if (!barra(e, nx, e.z)) { e.x = nx; e.vz *= -0.15; } else if (!barra(e, e.x, nz)) { e.z = nz; e.vx *= -0.15; } else { e.vx *= -0.2; e.vz *= -0.2; } } }
    e.y += e.vy * dt; const y0 = chaoDe2(e); if (e.y <= y0) { e.y = y0; if (e.vy < 0) e.vy = 0; } if (e.y > e.chaoY + 150) { e.y = e.chaoY + 150; e.vy = Math.min(0, e.vy); }
    const fw = ax * ca + az * sa, lat = -ax * sa + az * ca, v = vmax ? Math.hypot(e.vx, e.vz) / vmax : 0, inc = e.modelo().asa ? 0.5 : 1;
    e.tilt.p += (cl(-fw * 0.05 - (e.vx * ca + e.vz * sa) / vmax * 0.16 * inc, -0.4, 0.4) - e.tilt.p) * Math.min(1, dt * 4); e.tilt.r += (cl(lat * 0.05 + (-e.vx * sa + e.vz * ca) / vmax * 0.16 * inc + (e.modelo().asa ? d.giro * v * 0.25 : 0), -0.4, 0.4) - e.tilt.r) * Math.min(1, dt * 4);
    if (noChao(e)) { e.tilt.p *= 1 - Math.min(1, dt * 6); e.tilt.r *= 1 - Math.min(1, dt * 6); }
    if (e.y - e.chaoY > 0.2) { e.bateria = Math.max(0, e.bateria - (100 / 1500) * dt); if (e.bateria < 12 && !d.avisou) { d.avisou = true; toast('🔋 ' + e.nome() + ': bateria em 12 %. Volte para a base.'); } } else if (Math.hypot(e.x - e.base.x, e.z - e.base.z) < 1.5) { e.bateria = Math.min(100, e.bateria + 4 * dt); if (e.bateria > 20) d.avisou = false; }
    e.estado = noChao(e) ? 'pousado' : e.missao === 'pousar' ? 'pousando' : e.missao === 'base' ? 'voltando' : e.missao === 'decolar' ? 'decolando' : 'pilotado';
    /* pousou sob comando: fica gravado onde está */
    if (noChao(e) && !mexeu && !e.missao) { if (!d.gravou && e.t > 1 && (Math.abs(+e.obj.x - e.x) + Math.abs(+e.obj.y - e.z) > 0.05)) { d.gravou = true; const I = window.InteragirObjeto; if (!(I && I.ativo && I.ativo()) && window.Interacao && Interacao.gravarObj) try { Interacao.gravarObj(e.obj.id, { x: +e.x.toFixed(3), y: +e.z.toFixed(3), angulo: +e.ang.toFixed(4) }); } catch (er) { /* ignora */ } } } else if (!noChao(e)) d.gravou = false;
    if (e.cfg().rotinas.vigilancia && e.y > 5) { e.tVig -= dt; if (e.tVig <= 0) { e.tVig = 1; e.vigiar(); } }
  }
  const chaoDe2 = (e) => e.chaoY || 0;

  /* ═════════════════════════════ quadro: hélices, câmera, trem de pouso, luzes ═════════════════════════════ */
  function desenhar(e, dt, anim) {
    const r = e.rig; if (!e.g) return; e.g.position.set(e.x, e.y, e.z); e.g.rotation.order = 'YXZ'; e.g.rotation.y = -e.ang; if (!r) return; const D = e.modelo(), d = est(e), alto = e.y - (e.chaoY || 0), noAr = alto > 0.05, liga = noAr || !!e.missao || (e.piloto && (+d.st.sb || 0) > 0) || (!e.piloto && e.cfg().ativo && e.estado !== 'pousado' && e.estado !== 'recarga'), T = e.eng.THREE;
    e.giroK = cl((e.giroK || 0) + (liga ? 1.4 : -0.5) * dt, 0, 1); const w = 74 * e.giroK * e.giroK * Math.min(dt, 0.05);
    if (e.giroK > 0) { for (let i = 0; i < D.rotores; i++) { const b = r.osso('rotor' + i); if (b) b.rotation.y += (i % 2 ? 1 : -1) * w; } if (D.asa) { const b = r.osso('propulsor'), v = cl(Math.hypot(e.vx, e.vz) / 8, 0, 1); d.emp = (d.emp || 0) + (v - (d.emp || 0)) * Math.min(1, dt * 2); if (b) b.rotation.x += 1.25 * w * d.emp; } }
    (r.discos || []).forEach((m, i) => { m.visible = i < D.rotores ? e.giroK > 0.55 : (d.emp || 0) > 0.4; });
    if (!anim) return;
    const corpo = r.osso('corpo'); if (corpo) { corpo.rotation.z = e.tilt.p; corpo.rotation.x = e.tilt.r; }
    /* para onde a câmera olha (azimute no mundo e inclinação) */
    let az = d.az, ti = d.tilt; const olhoY = e.y + D.solo - 0.13;
    if (d.modo === 'auto') { const al = e.alvo && !e.alvo.fechado ? e.alvo : (e.vistos && e.vistos[0] ? { x: +e.vistos[0].o.x, z: +e.vistos[0].o.y } : null); if (al) { const dx = al.x - e.x, dz = al.z - e.z; az = Math.atan2(dz, dx); ti = -Math.atan2(alto, Math.hypot(dx, dz)); } else { az = e.ang; ti = -0.6; } d.az = az; d.tilt = ti; }
    else if (d.modo === 'frente') { az = d.az = e.ang; }
    else if (d.modo === 'alvo' && d.alvo) { const A = pontoAlvo(d.alvo), dx = A[0] - e.x, dz = A[2] - e.z, dy = A[1] - olhoY; az = d.az = Math.atan2(dz, dx); ti = d.tilt = Math.atan2(dy, Math.hypot(dx, dz)); }
    ti = d.tilt = cl(ti, -PI / 2, 30 * G);
    /* base estabilizada: desconta a inclinação do casco; o motor de cada eixo tem velocidade máxima de 150°/s */
    const v = d._v || (d._v = new T.Vector3()), q = d._q || (d._q = new T.Quaternion()), a = -wrap(az - e.ang); v.set(Math.cos(ti) * Math.cos(a), Math.sin(ti), -Math.cos(ti) * Math.sin(a)); if (corpo) v.applyQuaternion(q.copy(corpo.quaternion).invert()); const L = Math.hypot(v.x, v.z), ya = L > 0.03 ? Math.atan2(-v.z, v.x) : d.atual[0], pi = Math.atan2(v.y, L), mx = 2.6 * dt;
    d.atual[0] = wrap(d.atual[0] + cl(wrap(ya - d.atual[0]), -mx, mx)); d.atual[1] += cl(pi - d.atual[1], -mx, mx); if (e.manual.gimbal) { d.atual[0] = e.manual.gimbal[1] || 0; d.atual[1] = e.manual.gimbal[2] || 0; }
    const gy = r.osso('gimbalY'), gp = r.osso('gimbalP'), ho = r.osso('holofote'); if (gy) gy.rotation.y = d.atual[0]; if (gp) gp.rotation.z = d.atual[1]; if (ho) { ho.rotation.order = 'YZX'; ho.rotation.y = d.atual[0]; ho.rotation.z = cl(PI / 2 + d.atual[1], 0, 1.25); }
    ['E', 'D'].forEach((k) => { const b = r.osso('perna' + k); if (b) b.rotation.x += ((alto > 1.2 ? (k === 'E' ? -1.25 : 1.25) : 0) - b.rotation.x) * Math.min(1, dt * 3); });
    if (D.asa) { const aE = r.osso('aileronE'), aD = r.osso('aileronD'), pf = r.osso('profundor'); if (aE) aE.rotation.z = cl(e.tilt.r * 1.4, -0.4, 0.4); if (aD) aD.rotation.z = cl(-e.tilt.r * 1.4, -0.4, 0.4); if (pf) pf.rotation.z = cl(-e.tilt.p * 1.3, -0.4, 0.4); }
    const f = Math.floor(performance.now() / 400) % 2; e.lz.verm.emissiveIntensity = liga ? (f ? 2.5 : 0.2) : 0.2; e.lz.azul.emissiveIntensity = liga ? (f ? 0.2 : 2.5) : 0.2;
    if (e.facho) { const on = d.luz == null ? !!(e.cfg().rotinas.holofote && noite() && alto > 3) : d.luz; d.aceso = on; e.facho.visible = on && !(TELA.e === e && TELA.vista === 'lente'); if (on && ho) { const c = Math.max(0.15, Math.cos(ho.rotation.z)), k = cl((alto + D.solo) / c, 0.4, 40) / 40; e.facho.scale.set(k, k, k); e.facho.position.y = -20 * k - 0.045; } mancha(e, on, alto, D); }
  }
  /** o clarão do holofote no chão: um disco claro somado à cor do piso, onde o facho encontra o chão (sem luz nova na cena, que faria o navegador
   *  recompilar todos os materiais) */
  function mancha(e, on, alto, D) {
    let m = e.mancha; const ho = e.rig.osso('holofote'), T = e.eng.THREE; if (!on || !ho) { if (m) m.visible = false; return; }
    if (!m || m.parent !== e.eng.scene) { if (!m) { const cv = document.createElement('canvas'); cv.width = cv.height = 128; const g = cv.getContext('2d'), q = g.createRadialGradient(64, 64, 4, 64, 64, 63); q.addColorStop(0, 'rgba(255,248,220,1)'); q.addColorStop(0.7, 'rgba(255,244,205,.75)'); q.addColorStop(1, 'rgba(255,240,190,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); m = e.mancha = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: new T.CanvasTexture(cv), transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false })); m.userData = { semPick: true, semAssar: true }; m.renderOrder = 3; } e.eng.scene.add(m); }
    const p = d3(e, T, 0), v = d3(e, T, 1); e.rig.posMundo('holofote', [0, -0.045, 0], p); e.rig.dirMundo('holofote', [0, -1, 0], v); const y0 = (e.chaoY || 0) + 0.03; if (v.y > -0.12) { m.visible = false; return; } const t = (p.y - y0) / -v.y; m.visible = t > 0.05 && t < 160; m.position.set(p.x + v.x * t, y0, p.z + v.z * t); const r = Math.max(0.12, t * 0.15); m.scale.set(r / Math.max(0.25, -v.y), 1, r); m.rotation.y = -Math.atan2(v.z, v.x); m.material.opacity = cl(9 / (t + 8), 0.14, 0.6); void alto; void D;
  }
  const d3 = (e, T, i) => { const d = est(e); return d['v' + i] || (d['v' + i] = new T.Vector3()); };
  const noite = () => { try { const t = window.TimeManager, h = t && t.horaDecimal ? t.horaDecimal() : new Date().getHours(); return h < 6 || h > 18.3; } catch (e) { return false; } };
  /** ponto travado: fixo no cenário ou acompanhando um objeto que anda */
  function pontoAlvo(A) { if (A.id) { const m = mapa(), o = m && (m.objects || []).find((x) => x.id === A.id); if (o) { if (A.vivo) { const R = RP().ENT.get(A.id); if (R) return [R.x, R.y + A.dy, R.z]; } return [(+o.x || 0) + A.dx, A.y, (+o.y || 0) + A.dz]; } } return [A.x, A.y, A.z]; }

  /* ═════════════════════════════ a imagem da lente ═════════════════════════════ */
  const QUAL = { leve: [256, 144, 3], normal: [400, 225, 5], alta: [640, 360, 10] }, VIS = { rt: null, eng: null };
  const qualidade = () => { let q = null; try { q = localStorage.getItem('drones377.qual'); } catch (e) { /* ignora */ } return QUAL[q] ? q : 'normal'; };
  function camera(e, asp) {
    const T = e.eng.THREE, d = est(e), C = VIS.cam && VIS.camT === T ? VIS.cam : (VIS.camT = T, VIS.cam = new T.PerspectiveCamera(62, 16 / 9, 0.05, 1200)), p = VIS.p || (VIS.p = new T.Vector3()), q = VIS.q || (VIS.q = new T.Vector3());
    e.rig.posMundo('gimbalP', [0.058, 0, 0], p); e.rig.dirMundo('gimbalP', [1, 0, 0], q); C.fov = 62 / d.zoom; C.aspect = asp || 16 / 9; C.updateProjectionMatrix(); C.position.copy(p); const baixo = q.y < -0.985; C.up.set(baixo ? Math.cos(d.az) : 0, baixo ? 0 : 1, baixo ? Math.sin(d.az) : 0); C.lookAt(p.x + q.x, p.y + q.y, p.z + q.z); C.updateMatrixWorld(); return C;
  }
  /** desenha a visão da lente no canvas; devolve false se o 3D não está aberto. O que o app esconde por estar fora da vista DE VOCÊ aparece aqui, se
   *  estiver na vista do drone (os blocos do cenário são ligados só durante este desenho e voltam ao que eram). */
  function imagem(e, cv) {
    const E = e && e.eng, V = V3(); if (!E || !E.renderer || !E.scene || !V || V._engine !== E || !e.g) return false; const T = E.THREE, R = E.renderer, w = cv.width, h = cv.height, g = cv.getContext('2d');
    if (VIS.eng !== E || !VIS.rt || VIS.rt.width !== w || VIS.rt.height !== h) { try { if (VIS.rt) VIS.rt.dispose(); } catch (er) { /* ignora */ } VIS.eng = E; VIS.rt = new T.WebGLRenderTarget(w, h, { depthBuffer: true }); VIS.buf = new Uint8Array(w * h * 4); VIS.img = g.createImageData(w, h); if (!VIS.lut) { VIS.lut = new Uint8ClampedArray(256); for (let i = 0; i < 256; i++) { const c = i / 255; VIS.lut[i] = Math.round(255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055)); } } }
    e.g.updateMatrixWorld(true); const C = camera(e, w / h), volta = [], mostra = (m) => { if (!m || m.visible) return; const u = m.userData || {}; if (u.assadorUiFora || u.assadorUiFolha || u.oh350Fora || (u.pick && u.pick.ref && u.pick.ref.visibility === false)) return; m.visible = true; try { E._syncInstanceVisibility(m); } catch (er) { /* ignora */ } volta.push(m); };
    const CB = E._corteBlocos, alc = Math.max(120, (E._renderDistance ? E._renderDistance() : 60) * 2);
    if (CB && CB.blocos) { const fr = VIS.fr || (VIS.fr = new T.Frustum()), mt = VIS.mt || (VIS.mt = new T.Matrix4()); fr.setFromProjectionMatrix(mt.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse)); CB.blocos.forEach((b) => { if (!b.box || !fr.intersectsBox(b.box) || b.box.distanceToPoint(C.position) > alc) return; (b.itens || []).forEach((c) => mostra(c.mesh)); }); (CB.moveis || []).forEach((c) => mostra(c.mesh)); }
    const esconde = [e.g].filter((x) => x.visible); esconde.forEach((x) => { x.visible = false; });
    /* você também aparece para o drone */
    const pf = E._playerFigure && E._playerFigure.root, pv = pf && [pf.visible, pf.position.clone(), pf.rotation.y], foco = window.Foco3D && Foco3D.ativo; if (pf && V._camera && !foco) { pf.visible = true; pf.position.set(V._camera.x, V._camera.y - (V.EYE_HEIGHT || 1.65), V._camera.z); pf.rotation.y = -V._camera.yaw; pf.updateMatrixWorld(true); }
    const ant = R.getRenderTarget(), ac = R.autoClear, sa = R.shadowMap.autoUpdate, fog = E.scene.fog, ff = fog && [fog.near, fog.far]; if (fog && fog.far != null && fog.far < alc * 1.5) { fog.near = alc * 0.7; fog.far = alc * 1.5; } let ok = true;
    try { R.shadowMap.autoUpdate = false; R.setRenderTarget(VIS.rt); R.autoClear = true; R.clear(); R.render(E.scene, C); R.readRenderTargetPixels(VIS.rt, 0, 0, w, h, VIS.buf); } catch (er) { ok = false; console.warn('[Drones377]', er); }
    finally { R.setRenderTarget(ant); R.autoClear = ac; R.shadowMap.autoUpdate = sa; if (ff) { fog.near = ff[0]; fog.far = ff[1]; } esconde.forEach((x) => { x.visible = true; }); volta.forEach((m) => { m.visible = false; try { E._syncInstanceVisibility(m); } catch (er) { /* ignora */ } }); if (pv) { pf.visible = pv[0]; pf.position.copy(pv[1]); pf.rotation.y = pv[2]; pf.updateMatrixWorld(true); } }
    if (!ok) return false; const dd = VIS.img.data, B = VIS.buf, L = VIS.lut; for (let y = 0; y < h; y++) { let si = (h - 1 - y) * w * 4, di = y * w * 4; for (let x = 0; x < w; x++, si += 4, di += 4) { dd[di] = L[B[si]]; dd[di + 1] = L[B[si + 1]]; dd[di + 2] = L[B[si + 2]]; dd[di + 3] = 255; } } g.putImageData(VIS.img, 0, 0); return true;
  }
  /** ponto do cenário sob (u, v) da imagem (−1…1): chão, ou a caixa do objeto mais perto naquela direção */
  function pontoEm(e, u, v, asp) {
    const T = e.eng.THREE, C = camera(e, asp), o = C.position, r = new T.Vector3(u, v, 0.5).unproject(C).sub(o).normalize(), m = mapa(), aP = (m && +m.alturaPiso) || 2.8; let t = r.y < -0.001 ? (0 - o.y) / r.y : 400, quem = null; if (t < 0) t = 400;
    ((m && m.objects) || []).forEach((q) => { if (q.id === e.obj.id || q.visibility === false) return; const R = RP().ENT.get(q.id), viv = R && R.eng === e.eng, cx = viv ? R.x : +q.x, cz = viv ? R.z : +q.y, w = (+q.largura || (+q.raio || 0.3) * 2) / 2, d = (+q.profundidade || (+q.raio || 0.3) * 2) / 2, h = +q.altura || 0, b = viv ? R.y : (+q.piso || 0) * aP + (+q.elevacao || 0); if (h < 0.15 || !Number.isFinite(cx)) return;
      const a = +q.angulo || 0, c = Math.cos(a), s = Math.sin(a), px = o.x - cx, pz = o.z - cz, O = [px * c + pz * s, o.y - b - h / 2, -px * s + pz * c], K = [r.x * c + r.z * s, r.y, -r.x * s + r.z * c], H = [w, h / 2, d]; let t0 = -Infinity, t1 = Infinity; for (let i = 0; i < 3; i++) { if (Math.abs(K[i]) < 1e-7) { if (Math.abs(O[i]) > H[i]) return; continue; } let x = (-H[i] - O[i]) / K[i], y = (H[i] - O[i]) / K[i]; if (x > y) { const z = x; x = y; y = z; } t0 = Math.max(t0, x); t1 = Math.min(t1, y); } if (t0 > t1 || t0 < 0.05 || t0 >= t) return; t = t0; quem = { o: q, viv, cx, cz, b }; });
    const P = [o.x + r.x * t, o.y + r.y * t, o.z + r.z * t]; return quem ? { x: P[0], y: P[1], z: P[2], id: quem.o.id, nome: quem.o.nome || quem.o.tipo, dx: P[0] - quem.cx, dz: P[2] - quem.cz, dy: P[1] - quem.b, vivo: quem.viv } : { x: P[0], y: P[1], z: P[2], nome: 'ponto no chão' };
  }
  function girarCamera(e, da, dt) { const d = est(e); if (d.modo !== 'livre') { d.modo = 'livre'; d.alvo = null; } d.az = wrap(d.az + da / Math.sqrt(d.zoom)); d.tilt = cl(d.tilt + dt / Math.sqrt(d.zoom), -PI / 2, 30 * G); }
  function zoom(e, k) { const d = est(e); d.zoom = cl(d.zoom * k, 1, 8); }
  function travar(e, A) { const d = est(e); d.modo = A ? 'alvo' : 'livre'; d.alvo = A || null; }

  /* ═════════════════════════════ painel de comando (celular, PC simulado, janela solta) ═════════════════════════════ */
  const ESTADO = { pilotado: 'no ar, sob seu comando', pousado: 'pousado', pousando: 'pousando', decolando: 'decolando', voltando: 'voltando à base', sobrevoo: 'rotina: sobrevoando', seguindo: 'rotina: acompanhando ocorrência', recarga: 'recarregando', pairando: 'pairando', script: 'comandado por script' };
  const RUMO = ['L', 'SE', 'S', 'SO', 'O', 'NO', 'N', 'NE'];   /* ang 0 = +x do mapa (leste) */
  const rumo = (a) => RUMO[Math.round((((a % TAU) + TAU) % TAU) / (TAU / 8)) % 8];
  /* o sistema simulado de PC é montado num Shadow DOM: a folha de estilo entra em cada raiz */
  function css(raiz) { const r = raiz && raiz !== document && raiz.querySelector ? raiz : document.head; if (r.querySelector('#drones377-css')) return; const s = document.createElement('style'); s.id = 'drones377-css'; s.textContent = CSS; r.appendChild(s); }
  const CSS = '.dr377{color:#e5e7eb;background:#0b1220;font:13px/1.4 system-ui,sans-serif;height:100%;box-sizing:border-box;padding:8px;overflow:auto;display:flex;flex-direction:column;gap:8px;user-select:none;-webkit-user-select:none}'
    + '.dr377 *{box-sizing:border-box}.dr377 .ln{display:flex;gap:6px;align-items:center;flex-wrap:wrap}.dr377 select{width:auto!important;margin:0;background:#1e293b;color:#f1f5f9;border:1px solid #475569;border-radius:8px;padding:6px 8px;font:inherit;max-width:100%}'
    + '.dr377 button,.dr377tela button{border:1px solid #475569;border-radius:8px;background:#1e293b;color:#f1f5f9;font:600 12px/1.15 system-ui,sans-serif;min-height:38px;padding:4px 6px;cursor:pointer;touch-action:none;width:auto;margin:0}.dr377 button:hover,.dr377tela button:hover{background:#334155}.dr377 button.on,.dr377tela button.on{background:#2563eb;border-color:#60a5fa}.dr377 button:focus-visible,.dr377tela button:focus-visible{outline:2px solid #93c5fd;outline-offset:1px}'
    + '.dr377 .vd{position:relative;background:#000;border-radius:10px;overflow:hidden;touch-action:none;cursor:crosshair}.dr377 .vd canvas{display:block;width:100%;height:auto;aspect-ratio:16/9}.dr377 .vd .ov{position:absolute;left:8px;top:6px;right:8px;display:flex;justify-content:space-between;gap:8px;font:600 11.5px/1.35 ui-monospace,Consolas,monospace;color:#fff;text-shadow:0 1px 2px #000,0 0 3px #000;pointer-events:none}'
    + '.dr377 .vd .pe{position:absolute;left:8px;right:8px;bottom:6px;font:600 11.5px/1.35 ui-monospace,Consolas,monospace;color:#fff;text-shadow:0 1px 2px #000,0 0 3px #000;pointer-events:none}.dr377 .gr{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px}.dr377 .cols{display:grid;grid-template-columns:repeat(auto-fit,minmax(230px,1fr));gap:10px}.dr377 h5{margin:0 0 4px;font:600 12px system-ui,sans-serif;color:#94a3b8}.dr377 .st{font-size:12px;color:#cbd5e1}'
    + '.dr377tela{position:absolute;left:58px;bottom:58px;z-index:30;width:292px;max-width:calc(100vw - 68px);max-height:calc(100% - 118px);overflow:auto;padding:8px 10px;border-radius:12px;background:rgba(10,14,20,.86);color:#e5e7eb;font:12.5px/1.45 system-ui,sans-serif;user-select:none;-webkit-user-select:none}.dr377tela .gr{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:4px;margin-top:4px}.dr377tela .g8{grid-template-columns:repeat(8,minmax(0,1fr));margin-top:2px}.dr377tela .g8 button{padding:2px 0;font-size:14px}'
    + '.dr377mira{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px 0 0 -27px;z-index:29;pointer-events:none;border:1.5px solid rgba(255,255,255,.75);border-radius:50%;box-shadow:0 0 3px #000}.dr377mira::after{content:"";position:absolute;left:50%;top:50%;width:5px;height:5px;margin:-2.5px 0 0 -2.5px;border-radius:50%;background:#fff;box-shadow:0 0 3px #000}'; css(document);
  const B = (k, r, t, seg) => '<button type="button" data-' + (seg ? 's' : 'a') + '="' + k + '" title="' + t + '" aria-label="' + t + '">' + r + '</button>';
  const VOO = B('fr+', '▲ frente', 'Voar para a frente', 1) + B('fr-', '▼ ré', 'Voar para trás', 1) + B('la-', '◀ lado', 'Voar para a esquerda', 1) + B('la+', 'lado ▶', 'Voar para a direita', 1) + B('sb+', '⬆ subir', 'Subir', 1) + B('sb-', '⬇ descer', 'Descer', 1) + B('gi-', '↶ girar', 'Girar para a esquerda', 1) + B('gi+', 'girar ↷', 'Girar para a direita', 1);
  const CAMB = B('az-', '◁', 'Câmera: girar para a esquerda', 1) + B('az+', '▷', 'Câmera: girar para a direita', 1) + B('ti+', '△', 'Câmera: inclinar para cima', 1) + B('ti-', '▽', 'Câmera: inclinar para baixo', 1) + B('zm-', '🔍−', 'Afastar', 1) + B('zm+', '🔍+', 'Aproximar', 1);
  /** liga os botões de segurar (voo e câmera) de um painel */
  function ligarBotoes(el, quem, acao) {
    el.querySelectorAll('[data-s]').forEach((b) => { const k = b.dataset.s, eixo = k.slice(0, 2), v = k[2] === '+' ? 1 : -1; let on = false; const solta = () => { if (!on) return; on = false; b.classList.remove('on'); const e = quem(); if (e) est(e).st[eixo] = 0; };
      const aperta = () => { const e = quem(); if (!e) return; on = true; b.classList.add('on'); if ('fr la sb gi'.indexOf(eixo) >= 0 && !e.piloto) assumir(e, true); est(e).st[eixo] = v; };
      b.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); aperta(); try { b.setPointerCapture(ev.pointerId); } catch (x) { /* ignora */ } }); ['pointerup', 'pointercancel', 'lostpointercapture', 'blur'].forEach((n) => b.addEventListener(n, solta)); b.addEventListener('contextmenu', (ev) => ev.preventDefault());
      b.addEventListener('keydown', (ev) => { if ((ev.key === ' ' || ev.key === 'Enter') && !ev.repeat) { ev.preventDefault(); aperta(); } }); b.addEventListener('keyup', solta); });
    el.addEventListener('click', (ev) => { const b = ev.target.closest('[data-a]'); if (!b) return; const e = quem(); ev.stopPropagation(); if (e) acao(b.dataset.a, e, b); });
  }
  /** câmera segurada pelos botões/teclas: 45°/s, mais devagar com zoom */
  function camSegurada(e, dt) { const s = est(e).st; if (s.az || s.ti) girarCamera(e, (s.az || 0) * 0.8 * dt, (s.ti || 0) * 0.7 * dt); if (s.zm) zoom(e, Math.pow(2.2, s.zm * dt)); }
  function acoes(k, e, el) {
    const d = est(e);
    if (k === 'solo') missao(e, noChao(e) ? 'decolar' : 'pousar'); else if (k === 'base') { missao(e, 'base'); } else if (k === 'rotina') { assumir(e, !e.piloto); toast(e.piloto ? '🎮 ' + e.nome() + ' está sob seu comando.' : '🛸 ' + e.nome() + ' voltou para a rotina automática.'); }
    else if (k === 'frente') { d.modo = 'frente'; d.alvo = null; d.tilt = -0.25; } else if (k === 'baixo') { d.modo = d.modo === 'auto' ? 'frente' : d.modo === 'alvo' ? 'livre' : d.modo; d.alvo = null; d.tilt = -PI / 2; } else if (k === 'soltar') travar(e, null); else if (k === 'luz') d.luz = !d.aceso; else if (k === 'foto') foto(e); else if (k === 'tela') { if (el && el._fechar) el._fechar(); pilotar(e); }
  }
  function foto(e) {
    const cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720; const rt = VIS.rt; VIS.rt = null; const ok = imagem(e, cv); try { if (VIS.rt) VIS.rt.dispose(); } catch (x) { /* ignora */ } VIS.rt = rt; VIS.buf = null; VIS.eng = null; if (!ok) return; const g = cv.getContext('2d'); g.font = '600 20px ui-monospace,Consolas,monospace'; g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 686, 1280, 34); g.fillStyle = '#fff'; g.fillText(e.nome() + '  ' + new Date().toLocaleString('pt-BR') + '  ' + leitura(e), 14, 710);
    try { const a = document.createElement('a'); a.download = 'foto-do-drone-' + Date.now() + '.png'; a.href = cv.toDataURL('image/png'); a.click(); toast('📷 Foto do drone salva nos downloads (1280 × 720).'); } catch (x) { toast('Não consegui salvar a foto: ' + (x.message || x)); }
  }
  const leitura = (e) => 'alt ' + num(Math.max(0, e.y - (e.chaoY || 0)), 1) + ' m · ' + num(Math.hypot(e.vx, e.vz) * 3.6, 0) + ' km/h · câmera ' + Math.round((((est(e).az + PI / 2) / G) % 360 + 360) % 360) + '° ' + rumo(est(e).az) + ', ' + Math.round(est(e).tilt / G) + '° · zoom ' + num(est(e).zoom, 1) + '×';
  function montarUI(el, opc) {
    opc = opc || {}; el.classList.add('dr377'); setTimeout(() => css(el.getRootNode()), 0); let sel = opc.id || null, vivo = true, tImg = 0, tTxt = 0, ant = performance.now(), cand = ''; const quem = () => { const L = lista(); return L.find((e) => e.obj.id === sel) || L[0] || null; };
    el.innerHTML = '<div class="ln"><select data-q title="Drone comandado" style="flex:1 1 130px;min-width:0"></select><select data-ql title="Qualidade da imagem (mais alta pesa mais)"><option value="leve">Imagem leve</option><option value="normal">Imagem normal</option><option value="alta">Imagem alta</option></select></div>'
      + '<div class="vd"><canvas width="400" height="225"></canvas><div class="ov"><span data-l></span><span data-r></span></div><div class="pe" data-p></div></div><div class="st" data-st></div>'
      + '<div class="cols"><div><h5>Câmera: arraste a imagem para apontar, toque num ponto para travar nele</h5><div class="gr" style="grid-template-columns:repeat(6,minmax(0,1fr))">' + CAMB + '</div><div class="gr" style="margin-top:5px">' + B('frente', '⤒ frente', 'Câmera acompanha a frente do drone') + B('baixo', '⤓ chão', 'Câmera reta para baixo') + B('luz', '🔦 luz', 'Acender ou apagar o holofote') + B('foto', '📷 foto', 'Salvar uma foto de 1280 × 720') + '</div></div>'
      + '<div><h5>Voo: segure os botões</h5><div class="gr">' + VOO + '</div><div class="gr" style="margin-top:5px">' + B('solo', '🛫 decolar', 'Decolar ou pousar') + B('base', '🏠 base', 'Voltar ao ponto de partida e pousar') + B('rotina', '🎮 assumir', 'Assumir o comando ou devolver à rotina automática') + B('tela', '⛶ tela cheia', 'Ver e pilotar em tela cheia no 3D') + '</div></div></div>';
    const cv = el.querySelector('canvas'), $ = (q) => el.querySelector(q), qs = $('[data-q]'), ql = $('[data-ql]'); const aplicaQ = () => { const q = QUAL[qualidade()]; if (cv.width !== q[0]) { cv.width = q[0]; cv.height = q[1]; } }; ql.value = qualidade(); aplicaQ(); ql.addEventListener('change', () => { try { localStorage.setItem('drones377.qual', ql.value); } catch (e) { /* ignora */ } aplicaQ(); tImg = 0; }); qs.addEventListener('change', () => { sel = qs.value; tImg = 0; });
    el._fechar = opc.fechar || null; ligarBotoes(el, quem, (k, e) => acoes(k, e, el));
    const vd = $('.vd'); let ar = null; vd.addEventListener('pointerdown', (ev) => { ev.preventDefault(); ev.stopPropagation(); ar = { x: ev.clientX, y: ev.clientY, x0: ev.clientX, y0: ev.clientY, m: false }; try { vd.setPointerCapture(ev.pointerId); } catch (x) { /* ignora */ } });
    vd.addEventListener('pointermove', (ev) => { if (!ar) return; const e = quem(); if (!e) return; if (Math.hypot(ev.clientX - ar.x0, ev.clientY - ar.y0) > 6) ar.m = true; if (ar.m) { const f = 62 / est(e).zoom * G / Math.max(60, vd.clientHeight) * Math.sqrt(est(e).zoom); girarCamera(e, -(ev.clientX - ar.x) * f, (ev.clientY - ar.y) * f); } ar.x = ev.clientX; ar.y = ev.clientY; });
    const fim = (ev) => { if (!ar) return; const a = ar; ar = null; if (a.m || ev.type !== 'pointerup') return; const e = quem(); if (!e) return; const r = cv.getBoundingClientRect(), u = (ev.clientX - r.left) / r.width * 2 - 1, v = 1 - (ev.clientY - r.top) / r.height * 2; travar(e, pontoEm(e, u, v, cv.width / cv.height)); tImg = 0; }; vd.addEventListener('pointerup', fim); vd.addEventListener('pointercancel', fim);
    vd.addEventListener('wheel', (ev) => { ev.preventDefault(); ev.stopPropagation(); const e = quem(); if (e) zoom(e, ev.deltaY < 0 ? 1.15 : 1 / 1.15); }, { passive: false });
    function tique() {
      if (!vivo) return; if (!el.isConnected) { vivo = false; return; } const ag = performance.now(), dt = Math.min(0.25, (ag - ant) / 1000); ant = ag; const L = lista(), e = quem();
      const sg = L.map((x) => x.obj.id + x.nome()).join('|'); if (sg !== cand) { cand = sg; qs.innerHTML = L.length ? L.map((x) => '<option value="' + esc(x.obj.id) + '">' + esc(x.nome()) + '</option>').join('') : '<option value="">nenhum drone à vista</option>'; if (e) qs.value = e.obj.id; }
      if (!e) { if (ag - tTxt > 500) { tTxt = ag; const g = cv.getContext('2d'); g.fillStyle = '#0f172a'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#e2e8f0'; g.textAlign = 'center'; g.font = '600 ' + Math.round(cv.height / 15) + 'px system-ui'; const ab = V3() && V3()._engine && V3()._container; g.fillText(ab ? 'Não há drone neste mapa.' : 'A imagem vem do Ver em 3D.', cv.width / 2, cv.height / 2 - 8); g.font = Math.round(cv.height / 19) + 'px system-ui'; g.fillText(ab ? 'Coloque um: Objetos › Automação e Robótica › Drone.' : 'Abra o Ver em 3D: a câmera entra no ar sozinha.', cv.width / 2, cv.height / 2 + cv.height / 12); $('[data-st]').textContent = ''; } return; }
      empurrar(ag); if (!TELA.e) camSegurada(e, dt); const q = QUAL[qualidade()]; if (ag - tImg > 1000 / q[2]) { const t0 = performance.now(); imagem(e, cv); const custo = performance.now() - t0; tImg = performance.now() + Math.max(0, custo * 1.5 - 1000 / q[2]); }   /* computador lento: a imagem ocupa no máximo ~40 % do tempo */
      if (ag - tTxt > 150) { tTxt = ag; const d = est(e), al = Math.max(0, e.y - (e.chaoY || 0)); $('[data-l]').innerHTML = '● AO VIVO<br>⬆ ' + num(al, 1) + ' m  ' + num(Math.hypot(e.vx, e.vz) * 3.6, 0) + ' km/h'; $('[data-r]').innerHTML = '🔋 ' + Math.round(e.bateria) + ' %<br>🔍 ' + num(d.zoom, 1) + '×'; $('[data-p]').textContent = '📷 ' + rumo(d.az) + ' ' + Math.round((((d.az + PI / 2) / G) % 360 + 360) % 360) + '°  inclinação ' + Math.round(d.tilt / G) + '°' + (d.modo === 'alvo' && d.alvo ? '  🎯 ' + d.alvo.nome : '');
        $('[data-st]').textContent = e.nome() + ': ' + (ESTADO[e.estado] || e.estado) + (d.obst ? '. Obstáculo à frente.' : ''); const bs = $('[data-a="solo"]'), br = $('[data-a="rotina"]'); const ts = noChao(e) ? '🛫 decolar' : '🛬 pousar', tr = e.piloto ? '🛸 rotina' : '🎮 assumir'; if (bs.textContent !== ts) bs.textContent = ts; if (br.textContent !== tr) br.textContent = tr; $('[data-a="luz"]').classList.toggle('on', !!est(e).aceso); $('[data-a="frente"]').classList.toggle('on', d.modo === 'frente'); }
    }
    const h = setInterval(() => { try { tique(); } catch (x) { console.warn('[Drones377]', x); } if (!vivo) clearInterval(h); }, 40); tique(); return { parar() { vivo = false; clearInterval(h); }, id: () => sel };
  }
  /** com o 3D parado atrás de uma janela em tela cheia (PC simulado), o drone continua voando: o próprio painel anda o tempo dele */
  let ultimo = 0; function empurrar(ag) { const V = V3(), R = RP(); if (!V || !V._engine || !R || !R.tique) return; if (!ultimo) ultimo = ag; if (ag - ultimo < 200) return; const dt = Math.min(0.2, (ag - ultimo) / 1000); R.tique(dt, V, V._engine); ultimo = ag; }

  let JAN = null;
  function abrirJanela(id) {
    if (JAN) JAN._fecha(); const j = JAN = document.createElement('div'); j.className = 'dr377jan'; j.style.cssText = 'position:fixed;right:16px;top:76px;z-index:10045;width:min(560px,96vw);max-height:88vh;background:#0b1220;color:#e5e7eb;border:1px solid #334155;border-radius:12px;box-shadow:0 12px 40px rgba(0,0,0,.45);display:flex;flex-direction:column;overflow:hidden';
    j.innerHTML = '<div data-cab style="display:flex;align-items:center;gap:6px;cursor:move;padding:8px 10px 0;touch-action:none"><b>🛸 Drones: câmera e comando</b><span style="flex:1"></span><button type="button" class="btn btn-sm" data-x title="Fechar" style="width:auto">✕</button></div><div data-app style="flex:1;min-height:0;overflow:auto"></div>'; document.body.appendChild(j);
    const ui = montarUI(j.querySelector('[data-app]'), { id, fechar: () => j._fecha() }); j._fecha = () => { ui.parar(); j.remove(); if (JAN === j) JAN = null; }; j.querySelector('[data-x]').addEventListener('click', () => j._fecha());
    const cab = j.querySelector('[data-cab]'); let a = null; cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = j.getBoundingClientRect(); a = { x: e.clientX - r.left, y: e.clientY - r.top }; j.style.right = 'auto'; j.style.left = r.left + 'px'; cab.setPointerCapture(e.pointerId); }); cab.addEventListener('pointermove', (e) => { if (!a) return; j.style.left = Math.max(0, Math.min(innerWidth - 80, e.clientX - a.x)) + 'px'; j.style.top = Math.max(0, Math.min(innerHeight - 40, e.clientY - a.y)) + 'px'; }); cab.addEventListener('pointerup', () => { a = null; });
    ['pointerdown', 'mousedown', 'wheel', 'keydown', 'keyup'].forEach((ev) => j.addEventListener(ev, (e) => e.stopPropagation())); return j;
  }

  /* ═════════════════════════════ tela cheia no 3D: a câmera do cenário passa a ser a do drone ═════════════════════════════ */
  const TELA = { e: null, vista: 'lente', orb: [0, 0.22], el: null, mira: null, ul: null, t: 0 }, TECLA = { KeyW: ['fr', 1], KeyS: ['fr', -1], KeyA: ['la', -1], KeyD: ['la', 1], Space: ['sb', 1], KeyR: ['sb', 1], ShiftLeft: ['sb', -1], ShiftRight: ['sb', -1], KeyF: ['sb', -1], KeyQ: ['gi', -1], KeyE: ['gi', 1], ArrowLeft: ['az', -1], ArrowRight: ['az', 1], ArrowUp: ['ti', 1], ArrowDown: ['ti', -1], KeyZ: ['zm', 1], KeyX: ['zm', -1] };
  function pose(e) {
    const T = e.eng.THREE, c = TELA; if (c.vista === 'lente') { const C = camera(e), d = new T.Vector3(); C.getWorldDirection(d); return { x: C.position.x, y: C.position.y, z: C.position.z, yaw: Math.atan2(-Math.cos(est(e).az), Math.sin(est(e).az)), pitch: -Math.asin(cl(d.y, -1, 1)) }; }
    const D = e.modelo(), R = Math.max(2.6, D.w * 2.4), a = e.ang + c.orb[0], cp = Math.cos(c.orb[1]), x = e.x - Math.cos(a) * R * cp, z = e.z - Math.sin(a) * R * cp, y = Math.max((e.chaoY || 0) + 0.35, e.y + D.solo + Math.sin(c.orb[1]) * R), dx = e.x - x, dz = e.z - z, dy = e.y + D.solo - y; return { x, y, z, yaw: Math.atan2(-dx, dz), pitch: -Math.atan2(dy, Math.hypot(dx, dz)) };
  }
  function pilotar(e) {
    const V = V3(); if (!e) { toast('Nenhum drone neste mapa.'); return false; } if (!V || !V._engine || !window.Foco3D || !V._container) { toast('🎮 Abra o "Ver em 3D" para pilotar o drone.'); return false; }
    if (RP().POV.e) RP().POV.sair(); if (!e.piloto) assumir(e, true); TELA.e = e; TELA.ul = null; if (TELA.vista !== 'lente' && TELA.vista !== 'fora') TELA.vista = 'lente'; if (TELA.vista === 'lente' && noChao(e)) TELA.vista = 'fora'; TELA.fov = V._engine.camera3 ? V._engine.camera3.fov : 72;
    Foco3D.entrar({ id: 'drone377', livre: true, dur: 0.6, pose: pose(e), aoQuadro: quadroTela, teclas, teclasUp, aoSair: limparTela }); hudTela(); toast('🎮 ' + e.nome() + ' sob seu comando. T decola e pousa, C troca a visão, Esc sai (o drone fica pairando).', 5200); return true;
  }
  function limparTela() { const e = TELA.e, V = V3(); TELA.e = null; if (TELA.el) TELA.el.remove(); if (TELA.mira) TELA.mira.remove(); TELA.el = TELA.mira = null; if (e) Object.keys(est(e).st).forEach((k) => { est(e).st[k] = 0; }); try { if (V && V._engine && V._engine.setFov) V._engine.setFov(TELA.fov || 72); } catch (x) { /* ignora */ } }
  function teclas(ev) {
    const e = TELA.e; if (!e) return false; const k = TECLA[ev.code]; if (k) { est(e).st[k[0]] = k[1]; if ('fr la sb gi'.indexOf(k[0]) >= 0 && !e.piloto) assumir(e, true); return true; } if (ev.repeat) return true;
    if (ev.code === 'KeyC') trocarVista(); else if (ev.code === 'KeyT') acoes('solo', e); else if (ev.code === 'KeyH') acoes('base', e); else if (ev.code === 'KeyL') acoes('luz', e); else if (ev.code === 'KeyP') acoes('foto', e); else if (ev.code === 'KeyG') travar(e, est(e).modo === 'alvo' ? null : pontoEm(e, 0, 0, 16 / 9)); else return /^(Digit|Tab|Enter|Key)/.test(ev.code); return true;
  }
  function teclasUp(ev) { const e = TELA.e, k = TECLA[ev.code]; if (e && k && est(e).st[k[0]] === k[1]) est(e).st[k[0]] = 0; }
  function trocarVista() { TELA.vista = TELA.vista === 'lente' ? 'fora' : 'lente'; TELA.ul = null; }
  function quadroTela(dt) {
    const e = TELA.e, V = V3(); if (!e || !V || !V._camera) return; if (!e.g || e.eng !== V._engine) { Foco3D.sair(true); return; } const c = V._camera, u = TELA.ul;
    /* arrastar/mouse/toque do app gira a câmera do cenário: a diferença vira apontamento da lente (ou volta em torno do drone) */
    if (u) { const dy = wrap(c.yaw - u.yaw), dp = c.pitch - u.pitch; if (Math.abs(dy) > 1e-5 || Math.abs(dp) > 1e-5) { if (TELA.vista === 'lente') girarCamera(e, dy, -dp); else { TELA.orb[0] = wrap(TELA.orb[0] + dy); TELA.orb[1] = cl(TELA.orb[1] + dp, -0.5, 1.4); } } }
    camSegurada(e, dt); const p = pose(e); Object.assign(c, p); TELA.ul = { yaw: c.yaw, pitch: c.pitch }; try { const f = TELA.vista === 'lente' ? 62 / est(e).zoom : 62; if (V._engine.camera3 && Math.abs(V._engine.camera3.fov - f) > 0.05) V._engine.setFov(f); } catch (x) { /* ignora */ }
    hudTela();
  }
  function hudTela() {
    const e = TELA.e, V = V3(); if (!e) return; const w = V._container || document.body; if (!TELA.el || !TELA.el.isConnected) {
      const h = TELA.el = document.createElement('div'); h.className = 'dr377tela'; h.innerHTML = '<b data-n></b><div data-i style="margin:2px 0 4px"></div><div class="gr">' + VOO + '</div><div style="font-size:11px;color:#94a3b8;margin-top:5px">📷 Câmera</div><div class="gr g8">' + B('az-', '◁', 'Câmera: esquerda (seta)', 1) + B('az+', '▷', 'Câmera: direita (seta)', 1) + B('ti+', '△', 'Câmera: para cima (seta)', 1) + B('ti-', '▽', 'Câmera: para baixo (seta)', 1) + B('zm-', '−', 'Afastar o zoom (X)', 1) + B('zm+', '+', 'Aproximar o zoom (Z)', 1) + B('mira', '🎯', 'Travar a câmera no ponto do centro, ou soltar (G)') + B('luz', '🔦', 'Holofote (L)') + '</div><div class="gr">' + B('solo', '🛫 decolar', 'Decolar ou pousar (T)') + B('base', '🏠 base', 'Voltar à base e pousar (H)') + B('vista', '👁 visão', 'Trocar entre a lente e a visão de fora (C)') + B('sair', '✕ sair', 'Sair (Esc)') + '</div><div class="dc" style="font-size:11px;color:#94a3b8;margin-top:5px">W A S D voa, Espaço e Shift sobem e descem, Q e E giram, setas ou arrastar apontam a câmera</div>';
      ligarBotoes(h, () => TELA.e, (k, x) => { if (k === 'vista') trocarVista(); else if (k === 'sair') Foco3D.sair(); else if (k === 'mira') travar(x, est(x).modo === 'alvo' ? null : pontoEm(x, 0, 0, 16 / 9)); else acoes(k, x); }); ['pointerdown', 'mousedown', 'touchstart', 'wheel'].forEach((n) => h.addEventListener(n, (ev) => ev.stopPropagation(), { passive: true })); w.appendChild(h); const m = TELA.mira = document.createElement('div'); m.className = 'dr377mira'; w.appendChild(m);
    }
    const ag = performance.now(); if (ag - TELA.t < 140) return; TELA.t = ag; const h = TELA.el, d = est(e), $ = (q) => h.querySelector(q); TELA.mira.style.display = TELA.vista === 'lente' ? '' : 'none'; $('[data-n]').textContent = '🛸 ' + e.nome(); $('[data-i]').innerHTML = (ESTADO[e.estado] || esc(e.estado)) + ' · 🔋 ' + Math.round(e.bateria) + ' %<br>Altura <b>' + num(Math.max(0, e.y - (e.chaoY || 0)), 1) + ' m</b> · <b>' + num(Math.hypot(e.vx, e.vz) * 3.6, 0) + ' km/h</b> · proa ' + rumo(e.ang) + '<br>Câmera ' + rumo(d.az) + ', ' + Math.round(d.tilt / G) + '° · zoom ' + num(d.zoom, 1) + '×' + (d.modo === 'alvo' && d.alvo ? '<br>🎯 ' + esc(d.alvo.nome) : '') + (d.obst ? '<br><span style="color:#fca5a5">Obstáculo à frente</span>' : '');
    $('[data-a="solo"]').textContent = noChao(e) ? '🛫 decolar' : '🛬 pousar'; $('[data-a="mira"]').classList.toggle('on', d.modo === 'alvo'); $('[data-a="luz"]').classList.toggle('on', !!est(e).aceso);
  }

  /* ═════════════════════════════ E no drone, apps e scripts ═════════════════════════════ */
  function instalar(n) {
    const I = window.Interacao, O = window.OSComum, F = window.PhoneOS; let ok = true;
    if (I && I.registrar) { if (!instalar.e) { instalar.e = 1; const alvo = (f) => (m) => { const o = m.obj; if (!o || o.tipo !== TIPO || TELA.e) return null; const e = RP() && RP().ENT.get(o.id); return e && e.g ? f(e) : null; }; I.registrar({ id: 'drone377', prioridade: 40, alvo: alvo((e) => ({ rotulo: '🎮 pilotar o drone', executar: () => pilotar(e) })) }); I.registrar({ id: 'drone377-app', prioridade: 39, alvo: alvo((e) => ({ rotulo: '📱 abrir a câmera e o comando numa janela', executar: () => abrirJanela(e.obj.id) })) }); } } else ok = false;
    if (O && O.registrarApp) { if (!instalar.o) { instalar.o = 1; O.registrarApp('drones377', { titulo: 'Drones', icone: '🛸', w: 760, h: 620, render(c) { c.style.height = '100%'; c.style.padding = '0'; c.style.overflow = 'hidden'; const d = document.createElement('div'); c.innerHTML = ''; c.appendChild(d); montarUI(d, { fechar: fecharPC }); } }); } } else ok = false;
    if (F && F.registrarApp) { if (!instalar.f) { instalar.f = 1; F.registrarApp('drones', { nome: 'Drones', ic: '🛸', cor: '#0369a1', padrao: true, mb: 7, desc: 'Câmera ao vivo dos drones, apontamento em dois eixos e voo pilotado.', tela: true }, (S, b) => { b.style.padding = '0'; const d = document.createElement('div'); b.innerHTML = ''; b.appendChild(d); const ui = montarUI(d, { fechar: () => { try { if (F.atual) F.fechar(true); } catch (e) { /* ignora */ } } }); S.timers.push(setInterval(() => { if (!d.isConnected) ui.parar(); }, 1000)); }); } } else ok = false;
    if (!ok && n < 200) setTimeout(() => instalar(n + 1), 300);
  }
  function fecharPC() { try { if (window.PCImersao && PCImersao.ativo && PCImersao.sair) PCImersao.sair(); } catch (e) { /* ignora */ } }
  instalar(0);
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(() => { ultimo = performance.now(); });

  window.Drones377 = { montar, mats, novo, est, voar, desenhar, assumir, missao, pilotar, abrirJanela, montarUI, imagem, camera, pontoEm, travar, girarCamera, zoom, lista, foto, barra, TELA, VIS };
})();
