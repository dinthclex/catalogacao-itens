/* js/hidraulica-pecas-375.js — [375ª, lote F] PEÇAS HIDRÁULICAS TORNEADAS, com passagem interna de verdade, e SIFÃO QUE SE LIGA COM A MÃO
 * (window.HidPecas375)
 *
 * Pedido: "Sobre o objeto 'Luva de redução roscável' […] está com faces invisíveis ou invertidas"; "'Luva soldável e com rosca' […] faces
 * invisíveis ou invertidas e com z-fighting"; "'Bucha de redução roscável' […] faces invisíveis ou invertidas"; "'Registro de esfera' […] deve
 * funcionar de verdade (por interação com o 'E') e abrir e fechar a passagem internamente"; o mesmo para o "Ponto de água" e a "Torneira de
 * parede"; "'Ponto de esgoto' […] deve ter passagem internamente. Também, está com z-fighting"; "'Sifão sanfonado' […] por meio de interação
 * com 'E', pegar cada uma de suas extremidades e ligar em outras conexões com a animação de rosqueamento. Faça uma versão de modelo mais
 * simplista lowpoly […] selecionada no objeto, por padrão."
 *
 * CAUSA dos defeitos: cada conexão era montada com pedaços soltos encostados (bolsa + arruela + corpo + sextavado). O sextavado da rosca era
 * um cilindro de 6 lados SEM tampas e com os lados mais baixos que o corpo redondo: só as 6 quinas atravessavam a peça e apareciam como abas
 * finas, abertas (as "faces invisíveis"). As arruelas ficavam no mesmo plano das tampas do corpo (z-fighting). O registro tinha uma esfera
 * por fora e um tubo reto por dentro: a alavanca girava e a passagem continuava sempre aberta.
 *
 * O QUE FAZ: cada peça é UM perfil fechado girado em volta do eixo (como num torno): parede de fora, boca, bolsa, batente, passagem — sem
 * pedaço encostado em outro. A rosca é uma hélice no próprio perfil (passo BSP: 1,814 mm em ½" e ¾"; 2,309 mm de 1" para cima). As
 * válvulas têm a ESFERA FURADA dentro da câmara: a mesma parte móvel da alavanca gira a esfera 90° e o furo fecha a passagem.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, KIT = () => window.PiaKit363, H = () => window.Hidraulica364;

  /** Superfície de revolução de um perfil FECHADO [[s, r, marca]] em volta do eixo +X (s = ao longo do eixo). marca: 1 = rosca (sobe com o
   *  giro, em hélice), 2 = lado sextavado (r = apótema). opc: { seg, passo, zona:[s0,s1] (limites da rosca) }. As faces saem sempre viradas para
   *  fora do material (o sentido do perfil é medido pela área com sinal). */
  function torneado(T, perfil, opc) {
    opc = opc || {}; const seg = opc.seg || 24, passo = opc.passo || 0, N = perfil.length; let area = 0;
    for (let i = 0; i < N; i++) { const a = perfil[i], b = perfil[(i + 1) % N]; area += a[0] * b[1] - b[0] * a[1]; }
    const P = area > 0 ? perfil.slice().reverse() : perfil, pos = [], nor = [], uv = [];
    const raio = (p, t) => { if (p[2] !== 2) return p[1]; const m = ((t % (Math.PI / 3)) + Math.PI / 3) % (Math.PI / 3); return p[1] / Math.cos(m - Math.PI / 6); };
    const ponto = (p, j) => { const t = (j / seg) * TAU, r = raio(p, t); let s = p[0]; if (p[2] === 1 && opc.zona) s = Math.max(opc.zona[0], Math.min(opc.zona[1], s + passo * (j / seg))); return [s, r * Math.cos(t), r * Math.sin(t)]; };
    for (let i = 0; i < P.length; i++) {
      const a = P[i], b = P[(i + 1) % P.length]; if (a[1] < 1e-7 && b[1] < 1e-7) continue;
      const ds = b[0] - a[0], dr = b[1] - a[1], L = Math.hypot(ds, dr); if (L < 1e-8) continue;
      const ns = -dr / L, nr = ds / L, plano = a[2] === 2 || b[2] === 2;   /* perfil no sentido horário: a normal de fora fica à esquerda */
      for (let j = 0; j < seg; j++) {
        const A = ponto(a, j), B = ponto(b, j), C = ponto(b, j + 1), D = ponto(a, j + 1);
        const tri = (p, q, r, jp, jq, jr) => {
          const ux = q[0] - p[0], uy = q[1] - p[1], uz = q[2] - p[2], vx = r[0] - p[0], vy = r[1] - p[1], vz = r[2] - p[2];
          const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, m = Math.hypot(nx, ny, nz); if (m < 1e-14) return;
          [[p, jp], [q, jq], [r, jr]].forEach(([w, jj]) => { pos.push(w[0], w[1], w[2]); if (plano) nor.push(nx / m, ny / m, nz / m); else { const t = (jj / seg) * TAU; nor.push(ns, nr * Math.cos(t), nr * Math.sin(t)); } uv.push(jj / seg, i / P.length); });
        };
        tri(A, D, B, j, j + 1, j); tri(D, C, B, j + 1, j + 1, j);
      }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    return g;
  }
  const passoDe = (k) => (k === 'r12' || k === 'r34' ? 0.001814 : 0.002309);
  /** Filetes: pontos do perfil de s0 a s1 (s1 > s0), crista em r e fundo em r + dr. */
  function filetes(s0, s1, r, dr, p) { const o = [[s0, r + dr, 1]]; for (let s = s0; s + p <= s1 + 1e-9; s += p) { o.push([s + p * 0.35, r, 1], [s + p * 0.5, r, 1], [s + p * 0.9, r + dr, 1]); } o.push([s1, r + dr, 1]); return o; }

  /** Metade da conexão vista da boca (s = 0) para dentro: { fora, dentro, prof, passo }. */
  function boca(M, pt, bucha) {
    const k = pt.dn, L = M.lbDe(pt), r0 = M.de(k) / 2, e = M.esp(k), R = M.rb(k), p = passoDe(k), ch = 0.0008;
    if (pt.ponta === 'rosca') return { L, r: r0, fora: [[0, r0 - ch * 1.6]].concat(filetes(ch, L * 0.86, r0, -p * 0.5, p), [[L, r0]]), dentro: [[0, r0 - 2.1 * e], [L * 0.7, r0 - 2.1 * e]], macho: true, p, zona: [ch, L * 0.86] };
    if (bucha) return { L, r: r0, fora: [[0, r0 - ch], [ch, r0], [L, r0]], dentro: [[0, r0 - 1.6 * e], [L * 0.7, r0 - 1.6 * e]], macho: true };
    if (pt.ponta === 'roscaF') { const rh = R + 0.0012; return { L, r: R, fora: [[0, R - ch], [ch, R], [L * 0.2, R], [L * 0.2, rh, 2], [L * 0.8, rh, 2], [L * 0.8, R], [L, R]], dentro: [[0, r0 + 0.0012]].concat(filetes(ch, L * 0.9, r0 + 0.0001, p * 0.5, p), [[L, r0 + p * 0.5]]), p, zona: [ch, L * 0.9] }; }
    return { L, r: R, fora: [[0, R - ch], [ch, R], [L, R]], dentro: [[0, r0 + 0.0006], [ch * 2, r0], [L, r0]] };
  }
  const vira = (pts, L) => pts.map((q) => [L - q[0], q[1], q[2] || 0]).reverse();

  /** Peças retas (luvas, reduções, buchas, niple, tampão, plugue): um só perfil. Devolve true se montou. */
  function reta(P, T, M, f, k, m) {
    const A = f.portas[0], B = f.portas[1], bucha = !!(M.MOD[k] && M.MOD[k].bucha), x0 = A.p[0], y = A.p[1], z = A.p[2];
    if (k === 'tampao' || k === 'plug') {
      const L = f.W, a = boca(M, k === 'plug' ? Object.assign({}, A, { ponta: 'rosca', curta: 0.8 }) : A), fora = a.fora, dentro = a.dentro;
      const pf = k === 'plug' ? fora.concat([[a.L + 0.0004, a.r + 0.002, 2], [L, a.r + 0.002, 2], [L, 0]], [[a.L * 0.7, 0]], dentro.slice().reverse())
        : fora.concat([[L - 0.0025, a.r], [L, a.r - 0.0025], [L, 0], [Math.min(L - 0.0025, a.L + 0.001), 0], [Math.min(L - 0.0025, a.L + 0.001), M.de(A.dn) / 2 - M.esp(A.dn)], [a.L, M.de(A.dn) / 2 - M.esp(A.dn)]], dentro.slice().reverse());
      P.add(torneado(T, pf, { passo: a.p, zona: a.zona }), m, x0, y, z, { tinta: true }); return true;
    }
    const L = B.p[0] - A.p[0], a = boca(M, A, bucha), b = boca(M, B), rI = Math.min(M.de(A.dn) / 2 - M.esp(A.dn) * (a.macho ? 2.1 : 1), M.de(B.dn) / 2 - M.esp(B.dn) * (b.macho ? 2.1 : 1));
    const la = a.L, lb = L - b.L, meio = [];
    if (a.macho && b.macho) { const h = Math.max(a.r, b.r) + 0.0025; meio.push([la + 0.0004, h, 2], [lb - 0.0004, h, 2]); }   /* niple: sextavado no meio */
    else if (a.macho && M.MOD[k].pa === 'rosca') { const h = Math.max(a.r + 0.0015, b.r + 0.0014); meio.push([la + 0.0004, h, 2], [L - 0.0006, h, 2]); }   /* bucha roscável: a cabeça sextavada vai até a boca menor */
    else if (a.macho) { const h = Math.max(a.r + 0.0025, b.r); meio.push([la, h], [Math.min(la + 0.006, lb), h]); if (h > b.r + 1e-5) meio.push([lb + b.L * 0.3, b.r]); }
    else meio.push([la + 0.001, a.r], [lb - 0.001, b.r]);
    const cabecaTotal = a.macho && !b.macho && M.MOD[k].pa === 'rosca';
    const foraB = cabecaTotal ? [[L, b.r]] : vira(b.fora, L).filter((q) => !(a.macho && !b.macho) || q[0] > lb + b.L * 0.3);
    const pf = a.fora.concat(meio, foraB, vira(b.dentro, L).reverse(), b.macho ? [[lb + b.L * 0.2, rI]] : [[lb, rI]], a.macho ? [[la * 0.95, rI]] : [[la, rI]], a.dentro.slice().reverse());
    /* a rosca de cada lado tem a sua zona: monta a hélice por lado, com os limites da própria boca */
    const zA = a.zona, zB = b.zona ? [L - b.zona[1], L - b.zona[0]] : null, p = a.p || b.p || 0;
    const g = torneado2(T, pf, p, zA, zB, L / 2); P.add(g, m, x0, y, z, { tinta: true }); return true;
  }
  /* rosca nas duas pontas: cada ponto marcado usa os limites do lado em que está */
  function torneado2(T, pf, p, zA, zB, meio) {
    if (zA && zB) { const z = [zA, zB]; return torneadoZ(T, pf, p, (s) => (s < meio ? z[0] : z[1])); }
    return torneado(T, pf, { passo: p, zona: zA || zB });
  }
  function torneadoZ(T, pf, p, zonaDe) {   /* corta cada filete no limite do seu lado antes de girar: usa a hélice só onde cabe a volta inteira */
    const q = pf.map((x) => (x[2] === 1 && x[0] + p > zonaDe(x[0])[1] ? [x[0], x[1], 0] : x)); return torneado(T, q, { passo: p, zona: [-1, 9] });
  }

  /** Esfera furada (o obturador das válvulas de esfera), com o furo no eixo +X. */
  function esferaFurada(T, R, rI) { const h = Math.sqrt(R * R - rI * rI), a0 = Math.asin(rI / R), pf = [], n = 14; for (let i = 0; i <= n; i++) { const a = Math.PI - a0 - (i / n) * (Math.PI - 2 * a0); pf.push([R * Math.cos(a), R * Math.sin(a)]); } pf[0] = [-h, rI]; pf[n] = [h, rI]; return torneado(T, pf, { seg: 24 }); }
  /** Corpo de válvula: de s0 a s1 no eixo, com a câmara da esfera em sc; frente/tras = pontas do perfil (listas de pontos fora/dentro). */
  function perfilValvula(sc, Rb, rS, rI, s0, r0, s1, r1) {
    const c = Math.min(rS, rS * 0.98), out = []; const arc = (de0, ate, R) => { const n = 8; for (let i = 0; i <= n; i++) { const a = de0 + (ate - de0) * i / n; out.push([sc - R * Math.cos(a), R * Math.sin(a)]); } };
    const a0 = Math.asin(Math.min(0.98, r0 / Rb)), a1 = Math.PI - Math.asin(Math.min(0.98, r1 / Rb));
    out.push([s0, r0]); arc(a0, a1, Rb); out.push([s1, r1]);
    const dentro = [[s1, rI], [sc + c, rI], [sc + c, rS + 0.0004], [sc - c, rS + 0.0004], [sc - c, rI], [s0, rI]];
    return { fora: out, dentro };
  }

  /** Monta a peça k. M: utilitários da hidráulica (de, esp, rb, lb, MOD…). Devolve true se cuidou da peça. */
  /** [380ª V8] tampão ou plugue tirado do cano: fica preso pela cordinha a uma abraçadeira na ponta. Com o cano alto, pende com a boca para baixo; rente ao
   *  chão, deita ao lado; em cano de pé, encosta na lateral. Nada fica solto no ar. */
  function tampaoSolto(P, c, k, f, M, m) {
    const { K, T, obj } = c, A = f.portas[0], L = f.W, r0 = M.de(A.dn) / 2, R = M.rb(A.dn) + (k === 'plug' ? 0.003 : 0.001), x0 = A.p[0], y = A.p[1], z = A.p[2], corda = K.plastico(0x2b2f36, 0.7), solo = -(+obj.elevacao || 0), xc = x0 - 0.022;
    P.add(new T.TorusGeometry(r0 + 0.0009, 0.0017, 6, 22), corda, xc, y, z, { ry: Math.PI / 2 }); let fim, meio; const pend = y - r0 - 0.04 - L;
    if (!c.emPe380 && pend > solo + 0.004) { P.sub(xc + y, pend + L / 2, z, { rz: Math.PI / 2 }, (Q) => reta(Q, T, M, f, k, m)); fim = [xc, pend + L - 0.0004, z]; meio = [xc + 0.004, (y - r0 + fim[1]) / 2, z + 0.003]; }
    else { const yc = c.emPe380 ? y : Math.max(solo + R + 0.0008, y - r0 - R), dx = xc - 0.012 - L / 2; P.sub(dx, yc - y, r0 + R + 0.014, {}, (Q) => reta(Q, T, M, f, k, m)); fim = [dx + L / 2 - 0.0004, yc, z + r0 + R + 0.014]; meio = [xc + 0.012, Math.max(solo + 0.0016, yc - 0.004), z + r0 + 0.012]; }
    const ini = c.emPe380 || pend <= solo + 0.004 ? [xc, y - 0.0005, z + r0 + 0.0009] : [xc, y - r0 - 0.0009, z], g = new T.TubeGeometry(new T.CatmullRomCurve3([ini, meio, fim].map((p) => new T.Vector3(p[0], p[1], p[2]))), 12, 0.0012, 6, false); P.add(g, corda, 0, 0, 0);
  }
  function montar(P, c, k, f, M) {
    const { K, T, obj } = c, kit = KIT(), A = f.portas[0], B = f.portas[1], lin = M.linha(obj);
    const cor = (kk) => (M.DN[kk] && M.DN[kk].rosca && lin !== 'quente') ? K.plastico(0xf2f2ee, 0.45) : K.plastico(M.LINHAS[lin].cor, lin === 'esgoto' ? 0.4 : 0.5);
    M.lbDe = (pt) => M.lb(pt.dn) * (pt.curta || 1);
    if (/^(luva|bucha|niple|tampao|plug)/.test(k)) {
      if (/^(tampao|plug)$/.test(k) && obj.abertos && obj.abertos.tampao380) { tampaoSolto(P, c, k, f, M, cor(A.dn)); return true; }   /* [380ª V8] tirado com o E */
      /* a luva LR (soldável × rosca) é uma peça só de PVC: uma cor só */
      return reta(P, T, M, f, k, cor(A.dn));
    }
    const vermelho = K.pintado(0xb91c1c), cinza = K.pintado(0xc9ced3), dn = A.dn, r0 = M.de(dn) / 2, e = M.esp(dn), rI = r0 - e, m = cor(dn);
    const alavanca = (Q, comp, mat) => { Q.cil(0.0042, 0.0042, 0.016, 0, -0.002, 0, cinza, { seg: 12 }); Q.cil(0.009, 0.009, 0.006, 0, 0.009, 0, mat, { seg: 16 }); Q.caixa(0.014, 0.006, comp, 0, 0.0096, comp / 2, mat, { r: 0.0025 }); };
    if (k === 'registro') {
      const L = B.p[0] - A.p[0], a = boca(M, A), b = boca(M, B), rS = Math.max(rI * 1.45, 0.009), Rb = Math.max(rS + 0.004, a.r + 0.0025), v = perfilValvula(L / 2, Rb, rS, rI, a.L, a.r, L - b.L, b.r);
      P.add(torneado2(T, a.fora.concat(v.fora.slice(1, -1), vira(b.fora, L), vira(b.dentro, L).reverse(), v.dentro, a.dentro.slice().reverse()), a.p || 0, a.zona, b.zona && [L - b.zona[1], L - b.zona[0]], L / 2), m, A.p[0], A.p[1], 0, { tinta: true });
      const mv = { chave: 'registro364', tipo: 'porta', eixo: 'y', angulo: Math.PI / 2, legado: true, rotulos: ['abrir o registro', 'fechar o registro'] }; if (c.mv) Object.assign(mv, c.mv);
      P.sub(0, A.p[1], 0, { movel: Object.assign({}, mv) }, (Q) => Q.add(esferaFurada(T, rS, rI), cinza, 0, 0, 0, { ry: Math.PI / 2 }));   /* fechada: o furo fica atravessado */
      P.cil(0.0085, 0.01, 0.008, 0, A.p[1] + Rb + 0.0025, 0, m, { seg: 16, tinta: true });
      P.sub(0, A.p[1] + Rb + 0.0075, 0, { movel: Object.assign({}, mv) }, (Q) => alavanca(Q, 0.07, vermelho));   /* alavanca atravessada = fechado; no sentido do cano = aberto (como no registro de verdade) */
      return true;
    }
    const emZ = -Math.PI / 2;   /* +X do torno → +Z (para fora da parede) */
    const fundoEscuro = (z, r) => { const g = new T.CircleGeometry(r, 24); P.add(g, K.plastico(0x0b0f14, 0.9), 0, f.yP, z); };
    if (k === 'ponto_agua') {
      const y = f.yP, D = f.D, a = boca(M, A), sc = 0.036, rS = Math.min(0.02, Math.max(rI * 1.4, 0.009)), rP = Math.min(rI, rS * 0.72), Rb = Math.max(rS + 0.004, r0 + 0.003), bronze = K.pintado(0xb08d57);
      const v = perfilValvula(sc, Rb, rS, rP, 0.0005, r0, D - a.L, a.r);
      P.add(torneado(T, v.fora.concat(vira(a.fora, D).slice(1), vira(a.dentro, D).reverse(), v.dentro), { passo: a.p, zona: a.zona && [D - a.zona[1], D - a.zona[0]] }), a.zona || true ? bronze : m, 0, y, -D / 2, { ry: emZ });
      P.add(torneado(T, [[0, r0 + 0.0003], [0, 0.036], [0.002, 0.036], [0.007, r0 + 0.005], [0.007, r0 + 0.0003]], { seg: 28 }), cinza, 0, y, -D / 2 + 0.0002, { ry: emZ });   /* canopla em volta do cano */
      fundoEscuro(-D / 2 + 0.001, rP);
      const mv = { chave: 'registro364', tipo: 'porta', eixo: 'y', angulo: -Math.PI / 2, rotulos: ['abrir o registro (liga a água)', 'fechar o registro'] };
      P.sub(0, y, -D / 2 + sc, { movel: Object.assign({}, mv) }, (Q) => Q.add(esferaFurada(T, rS, rP), cinza, 0, 0, 0));   /* fechada: furo atravessado (eixo X); aberta: no sentido da água (Z) */
      P.cil(0.007, 0.009, 0.007, 0, y + Rb + 0.002, -D / 2 + sc, bronze, { seg: 16 });
      P.sub(0, y + Rb + 0.0065, -D / 2 + sc, { movel: Object.assign({}, mv) }, (Q) => { const S = Q.sub(0, 0, 0, { ry: Math.PI / 2 }, (R) => alavanca(R, 0.062, vermelho)); void S; });
      return true;
    }
    if (k === 'saida_esgoto') {
      const y = f.yP, D = f.D, a = boca(M, A), branco = K.plastico(0xdedcd4, 0.6), R1 = Math.max(a.r + 0.01, 0.05);
      P.add(torneado(T, [[0.0005, rI], [0.0005, r0], [D - a.L - 0.004, r0]].concat(vira(a.fora, D).slice(0), vira(a.dentro, D).reverse(), [[D - a.L, rI]]), { passo: a.p, zona: a.zona && [D - a.zona[1], D - a.zona[0]] }), m, 0, y, -D / 2, { ry: emZ, tinta: true });
      P.add(torneado(T, [[0, r0 + 0.0003], [0, R1], [0.0025, R1], [0.008, r0 + 0.006], [0.008, r0 + 0.0003]], { seg: 28 }), branco, 0, y, -D / 2 + 0.0002, { ry: emZ });   /* espelho em volta do cano, com o furo do tamanho dele */
      fundoEscuro(-D / 2 + 0.001, rI);   /* o cano segue para dentro da parede */
      return true;
    }
    return false;
  }

  /* ═════════════ torneira de esfera (parede): usada pela "Torneira de parede" e pelos tanques ═════════════ */
  /** o: { x, y, z (plano da parede), dirZ, alcance, chave, rot:[abrir, fechar] }. Devolve a boca. A bica sai do CENTRO do corpo. */
  function torneiraParede(P, K, o) {
    const T = P.T, dz = o.dirZ || 1, x = o.x, y = o.y, z0 = o.z, alc = o.alcance || 0.13, ry = dz > 0 ? -Math.PI / 2 : Math.PI / 2;
    const cr = K.pintado(0xccd2d8), lat = K.pintado(0xb8a46a), rI = 0.0062, rS = 0.0105, Rb = 0.0165, sc = 0.05, p = 0.001814;
    /* canopla + niple de latão com a rosca à vista (entra 3 cm na parede, no joelho do ramal) */
    P.add(torneado(T, [[0, 0.0108], [0, 0.03], [0.002, 0.03], [0.008, 0.016], [0.008, 0.0108]], { seg: 24 }), cr, x, y, z0 + 0.0002 * dz, { ry });
    P.add(torneado(T, [[-0.03, rI], [-0.03, 0.0095]].concat([[0.0085, 0.0095]], filetes(0.009, 0.027, 0.0104, -p * 0.5, p), [[0.03, 0.0095], [0.03, rI]]), { seg: 20, passo: p, zona: [0.009, 0.027] }), lat, x, y, z0, { ry });
    /* corpo: porca sextavada, câmara da esfera e o gargalo de onde sai a bica, tudo no mesmo eixo */
    const v = perfilValvula(sc, Rb, rS, rI, 0.0265, 0.0145, 0.072, 0.0118);
    P.add(torneado(T, [[0.0262, 0.0108], [0.0262, 0.0172, 2], [0.0365, 0.0172, 2], [0.0365, 0.0145]].concat(v.fora.slice(2), [[0.074, 0.0108], [0.074, rI]], v.dentro.slice(1, -1), [[0.0302, rI], [0.0302, 0.0108]]), { seg: 24 }), cr, x, y, z0, { ry });
    /* bica: tubo OCO que nasce no centro do gargalo, segue reto e curva para baixo */
    const zB = z0 + alc * dz, yB = y - 0.082, z1 = z0 + 0.0725 * dz, R = Math.min(0.045, Math.abs(zB - z1) - 0.004), cv = new T.CurvePath(), V = (a, b) => new T.Vector3(x, a, b), pts = [];
    pts.push(V(y, z1)); const n = 12; for (let i = 0; i <= n; i++) { const a = (i / n) * Math.PI / 2; pts.push(V(y - R + R * Math.cos(a), zB - R * dz + R * dz * Math.sin(a))); } pts.push(V(yB, zB));
    for (let i = 0; i < pts.length - 1; i++) if (pts[i].distanceTo(pts[i + 1]) > 1e-5) cv.add(new T.LineCurve3(pts[i], pts[i + 1]));
    P.add(KIT().tuboOco(T, cv, 0.0088, rI, { seg: 26, radial: 16 }), cr, 0, 0, 0);
    P.add(torneado(T, [[0, rI], [0, 0.0104], [0.011, 0.0104], [0.012, 0.0096], [0.012, rI]], { seg: 20 }), cr, x, y - 0.094, zB, { rz: Math.PI / 2 });   /* bocal */
    const mv = { chave: o.chave || 'torneira', tipo: 'porta', eixo: 'y', angulo: -Math.PI / 2 * dz, rotulos: o.rot || ['abrir a torneira', 'fechar a torneira'] };
    P.sub(x, y, z0 + sc * dz, { movel: Object.assign({}, mv) }, (Q) => Q.add(esferaFurada(T, rS, rI), K.pintado(0xe5e8ea), 0, 0, 0));
    P.cil(0.0065, 0.0085, 0.006, x, y + Rb + 0.0018, z0 + sc * dz, cr, { seg: 16 });
    P.sub(x, y + Rb + 0.0055, z0 + sc * dz, { movel: Object.assign({}, mv) }, (Q) => {   /* alavanca ¼ de volta: atravessada = fechada; apontando para a bica = aberta */
      Q.cil(0.004, 0.004, 0.016, 0, -0.001, 0, cr, { seg: 12 }); Q.cil(0.0095, 0.0095, 0.006, 0, 0.009, 0, cr, { seg: 16 }); Q.caixa(0.062, 0.0065, 0.013, 0.031, 0.0092, 0, cr, { r: 0.0028 }); Q.esfera(0.0072, 0.063, 0.0092, 0, cr, { seg: 12, segV: 8 });
    });
    return { x, y: y - 0.094, z: zB };
  }

  /* ═════════════ sifão: modelo leve (padrão) e detalhado, com as porcas em partes próprias ═════════════ */
  /** Sanfona leve: anéis alternados (crista/vale) de 8 lados. */
  function sanfonaLeve(T, pts, r) {
    const cv = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2])), false, 'centripetal'), L = cv.getLength(), n = Math.max(10, Math.min(64, Math.round(L / 0.0095))), g = new T.TubeGeometry(cv, n, r, 8, false), p = g.attributes.position;
    for (let i = 0; i <= n; i++) { const c = cv.getPointAt(i / n), f = i < 2 || i > n - 2 ? 1 : i % 2 ? 1.2 : 0.88; for (let j = 0; j <= 8; j++) { const k = i * 9 + j; p.setXYZ(k, c.x + (p.getX(k) - c.x) * f, c.y + (p.getY(k) - c.y) * f, c.z + (p.getZ(k) - c.z) * f); } }
    const h = g.toNonIndexed(); g.dispose(); h.computeVertexNormals(); return h;   /* faces planas: os anéis aparecem mesmo com 8 lados */
  }
  function porca(Q, T, K, leve, veda) {   /* eixo +X para fora; a boca em x = 0 */
    const r0 = 0.019, mat = K.plastico(0xe5e5e0, 0.45), pf = [[-0.028, r0 + 0.0004], [-0.028, r0 + 0.004], [-0.0255, r0 + 0.0065]];
    if (!leve) for (let s = -0.0235; s < -0.004; s += 0.004) pf.push([s, r0 + 0.0065], [s + 0.001, r0 + 0.0078], [s + 0.002, r0 + 0.0078], [s + 0.003, r0 + 0.0065]);
    pf.push([-0.001, r0 + 0.0065], [0, r0 + 0.0055], [0, r0 + 0.0008], [-0.02, r0 + 0.0008]);
    Q.add(torneado(T, pf, { seg: leve ? 12 : 24 }), mat, 0, 0, 0);
    if (leve) for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; Q.caixa(0.018, 0.003, 0.004, -0.013, Math.cos(a) * (r0 + 0.0062), Math.sin(a) * (r0 + 0.0062), mat, { rx: a, semArred: true }); }   /* 6 nervuras de aperto */
    if (veda) Q.add(torneado(T, [[-0.0022, r0 - 0.004], [-0.0022, r0 + 0.0006], [-0.0004, r0 + 0.0006], [-0.0004, r0 - 0.004]], { seg: leve ? 12 : 24 }), K.borracha(0x141414), 0, 0, 0);
  }
  function sifao(P, c, f) {
    const { K, T, obj } = c, leve = obj.detalhe375 !== 'detalhado', pts = f.cam[0];
    P.add(leve ? sanfonaLeve(T, pts, 0.019) : KIT().sanfonado(T, pts, 0.019, 0.011), KIT().matSanfona(T, 0xeeeeea), 0, 0, 0);
    f.portas.forEach((pt) => {
      const e = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), new T.Vector3(pt.n[0], pt.n[1], pt.n[2]).normalize()));
      P.sub(pt.p[0], pt.p[1], pt.p[2], { parte: 'porca375:' + pt.id, rx: e.x, ry: e.y, rz: e.z }, (Q) => porca(Q, T, K, leve, obj.vedacao364 !== false));
    });
  }

  /* ═════════════ E: pegar uma ponta do sifão, esticar e rosquear em outra peça ═════════════ */
  const MAO = { on: false }, V3 = () => window.View3D, LIM = 0.7;
  const toast = (m, t) => { try { Utils.toast(m, { type: t || 'info', duration: 2800 }); } catch (e) { /* ignora */ } };
  const loc = (ps, w) => { const cs = Math.cos(-ps.ry), sn = Math.sin(-ps.ry), dx = w[0] - ps.x, dz = w[2] - ps.z; return [dx * cs + dz * sn, w[1] - ps.y, -dx * sn + dz * cs]; };
  const mun = (ps, p) => { const cs = Math.cos(ps.ry), sn = Math.sin(ps.ry); return [ps.x + p[0] * cs + p[2] * sn, ps.y + p[1], ps.z - p[0] * sn + p[2] * cs]; };
  const gir = (ry, n) => { const cs = Math.cos(ry), sn = Math.sin(ry); return [n[0] * cs + n[2] * sn, n[1], -n[0] * sn + n[2] * cs]; };
  const pecaDe = (id) => { const h = H(); if (!h) return null; h.recalcular(); return h.est.pecas.find((p) => p.id === id) || null; };
  /** Gira a porca (3 voltas) avançando/recuando 12 mm. sentido +1 aperta, −1 solta. */
  function rosquear(id, lado, sentido, fim) {
    const h = H(), pc = pecaDe(id), g = pc && pc.ps.g, T = V3()._engine && V3()._engine.THREE; let n = null; g && g.traverse((x) => { if (x.userData && x.userData.parte === 'porca375:' + lado) n = x; });
    if (!n || !T) { fim && fim(); return; } void h;
    const q0 = n.quaternion.clone(), p0 = n.position.clone(), eixo = new T.Vector3(1, 0, 0).applyQuaternion(q0), t0 = performance.now(), D = 1100, q = new T.Quaternion(), X = new T.Vector3(1, 0, 0); n.userData.semAssar = true;
    const passo = () => {
      const u = Math.min(1, (performance.now() - t0) / D), s = sentido > 0 ? 1 - u : u;   /* s = quanto falta para encostar */
      n.position.copy(p0).addScaledVector(eixo, -0.012 * s); n.quaternion.copy(q0).multiply(q.setFromAxisAngle(X, s * TAU * 3));
      if (u < 1 && n.parent) requestAnimationFrame(passo); else { n.position.copy(p0); n.quaternion.copy(q0); fim && fim(); }
    };
    passo(); try { if (window.Sons && Sons.tocar) Sons.tocar('rosca'); } catch (e) { /* ignora */ }
  }
  function pegar(view, o, lado) {
    if (MAO.on) return; const pc = pecaDe(o.id); if (!pc) return; const p = pc.portas.find((x) => x.pt.id === lado); if (!p) return;
    const vai = () => {
      const eng = view._engine, T = eng.THREE, c = pecaDe(o.id); if (!c) return;
      const outra = c.portas.find((x) => x.pt.id !== lado), eu = c.portas.find((x) => x.pt.id === lado);
      Object.assign(MAO, { on: true, view, o, lado, ps: c.ps, outra: { p: outra.pt.p.slice(), n: outra.pt.n.slice() }, w: eu.w.slice(), n: eu.n.slice(), alvo: null, g: new T.Group(), t: 0 });
      MAO.g.userData.semAssar = true; eng.scene.add(MAO.g); view._maoPonta375 = true; if (c.ps.g) { c.ps.g.visible = false; MAO.escondido = c.ps.g; }
      dica(view); requestAnimationFrame(quadro);
    };
    if (p.lig) rosquear(o.id, lado, -1, vai); else vai();
  }
  function candidato(aim) {
    let b = null, ruim = null; H().est.portas.forEach((q) => {
      if (q.peca.id === MAO.o.id || q.lig) return; const d = Math.hypot(aim[0] - q.w[0], aim[1] - q.w[1], aim[2] - q.w[2]); if (d > 0.22) return;
      const w0 = mun(MAO.ps, MAO.outra.p); if (Math.hypot(w0[0] - q.w[0], w0[1] - q.w[1], w0[2] - q.w[2]) > LIM) { ruim = 'longe'; return; }
      if (!H().compat({ dn: 'flex', ponta: 'flex' }, q.pt)) { ruim = 'bitola'; return; }
      if (!b || d < b.d) b = { q, d };
    }); MAO.ruim = ruim; return b && b.q;
  }
  function quadro() {
    if (!MAO.on) return; const v = MAO.view, eng = v._engine, T = eng && eng.THREE; if (!T || !v._container || !v._container.isConnected || !MAO.g.parent) { largar(true); return; }
    const c = v._camera, f = [-Math.sin(c.yaw) * Math.cos(c.pitch), -Math.sin(c.pitch), Math.cos(c.yaw) * Math.cos(c.pitch)], w0 = mun(MAO.ps, MAO.outra.p);
    let aim = [c.x + f[0] * 0.62, c.y + f[1] * 0.62, c.z + f[2] * 0.62]; const q = candidato(aim); MAO.alvo = q;
    let n = [f[0], Math.max(-0.5, Math.min(0.5, f[1])), f[2]];
    if (q) { aim = q.w.slice(); n = q.n.map((x) => -x); }
    else { const d = Math.hypot(aim[0] - w0[0], aim[1] - w0[1], aim[2] - w0[2]); if (d > LIM) { const k = LIM / d; aim = aim.map((x, i) => w0[i] + (x - w0[i]) * k); } }
    const s = 0.35, m = Math.hypot(...n) || 1; MAO.w = MAO.w.map((x, i) => x + (aim[i] - x) * s); MAO.n = MAO.n.map((x, i) => x + (n[i] / m - x) * s); const nn = Math.hypot(...MAO.n) || 1; MAO.n = MAO.n.map((x) => x / nn);
    const dDist = Math.hypot(c.x - w0[0], c.z - w0[2]); if (dDist > 3) { largar(false); return; }
    desenhar(T); const agora = performance.now(); if (agora - MAO.t > 200) { MAO.t = agora; H().recalcular(); dica(v); }
    requestAnimationFrame(quadro);
  }
  function estado() { const l = loc(MAO.ps, MAO.w), n = gir(-MAO.ps.ry, MAO.n), r4 = (v) => v.map((x) => +x.toFixed(4)), s = {}; s[MAO.lado] = r4(l); s['n' + MAO.lado] = r4(n); const o = MAO.lado === 'a' ? 'b' : 'a'; s[o] = r4(MAO.outra.p); s['n' + o] = r4(MAO.outra.n); return s; }
  function desenhar(T) {
    const g = MAO.g; while (g.children.length) { const x = g.children[0]; g.remove(x); x.traverse((y) => { if (y.geometry) y.geometry.dispose(); }); }
    const o2 = Object.assign({}, MAO.o, { sifao364: estado(), detalhe375: '' }), f = H().forma(o2), K = ObjDet.kit(MAO.view._engine), P = new ObjDet.Pecas(T, K); sifao(P, { K, T, obj: o2 }, f); P.finalizar(g);
    g.position.set(MAO.ps.x, MAO.ps.y, MAO.ps.z); g.rotation.y = MAO.ps.ry; g.traverse((x) => { x.raycast = () => {}; });
    if (MAO.alvo) { const a = new T.Mesh(new T.TorusGeometry(0.036, 0.0025, 8, 28), MAO.mAnel || (MAO.mAnel = new T.MeshBasicMaterial({ color: 0x22c55e, depthTest: false, transparent: true }))); const w = loc(MAO.ps, MAO.alvo.w), n = gir(-MAO.ps.ry, MAO.alvo.n); a.position.set(w[0], w[1], w[2]); a.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), new T.Vector3(n[0], n[1], n[2])); a.renderOrder = 30; g.add(a); }
  }
  function dica(v) {
    const c = v._container; if (!c) return; let d = c.querySelector('.v3d-interacao-dica'); if (!d) { d = document.createElement('div'); d.className = 'v3d-interacao-dica'; (c.querySelector('.view3d-wrap') || c).appendChild(d); }
    if (!MAO.on) { d.style.display = 'none'; return; }
    d.innerHTML = '<kbd>E</kbd> ' + (MAO.alvo ? 'rosquear em: ' + Utils.escapeHtml(String(MAO.alvo.peca.nome).slice(0, 60)) : 'deixar a ponta aqui') + ' · <kbd>Esc</kbd> devolver' + (!MAO.alvo && MAO.ruim ? ' <small>(' + (MAO.ruim === 'bitola' ? 'a peça mirada não é de 32 a 50 mm' : 'o sifão estica até 70 cm') + ')</small>' : ''); d.style.display = '';
  }
  function largar(cancelar) {
    if (!MAO.on) return; MAO.on = false; const v = MAO.view, o = MAO.o, h = H(), alvo = cancelar ? null : MAO.alvo, lado = MAO.lado; v._maoPonta375 = false; dica(v);
    if (alvo) { MAO.w = alvo.w.slice(); MAO.n = alvo.n.map((x) => -x); }
    const s = estado(), antes = o.sifao364 ? JSON.parse(JSON.stringify(o.sifao364)) : null;
    if (MAO.g.parent) MAO.g.parent.remove(MAO.g); MAO.g.traverse((y) => { if (y.geometry) y.geometry.dispose(); }); if (MAO.escondido) { MAO.escondido.visible = true; MAO.escondido = null; }
    if (cancelar) { if (alvo === null) { const pc = pecaDe(o.id), p = pc && pc.portas.find((x) => x.pt.id === lado); if (p && p.lig) rosquear(o.id, lado, 1); } return; }
    const por = (val) => { const a = h.espelhos(o); a.forEach((x) => { if (val) x.sifao364 = JSON.parse(JSON.stringify(val)); else delete x.sifao364; const f = h.forma(x); x.largura = +f.W.toFixed(4); x.altura = +f.H.toFixed(4); x.profundidade = +f.D.toFixed(4); }); h.marcarPose(o); return h.gravar(alvo ? '🔩 Sifão ligado' : '🔧 Ponta do sifão movida', a); };
    try { if (window.History && History.push) History.push({ label: alvo ? '🔩 Ligar o sifão' : '🔧 Mover a ponta do sifão', undo: () => por(antes), redo: () => por(s) }); } catch (e) { /* ignora */ }
    por(s);
    if (alvo) setTimeout(() => rosquear(o.id, lado, 1, () => toast('🔩 Sifão ligado em: ' + String(alvo.peca.nome).slice(0, 60))), 30);
  }
  window.addEventListener('keydown', (e) => {
    if (!MAO.on || e.repeat) return; if (e.code !== 'KeyE' && e.code !== 'Escape') return;
    e.preventDefault(); e.stopImmediatePropagation(); largar(e.code === 'Escape');
  }, true);
  (function tentar(n) {
    if (!window.Interacao || !Interacao.registrar) { if (n < 200) setTimeout(() => tentar(n + 1), 300); return; }
    Interacao.registrar({ id: 'sifao-ponta375', prioridade: 22, alvo(m, view) {
      const o = m && m.obj; if (!o || o.tipo !== 'hidraulica364' || o.modelo !== 'sifao' || MAO.on || m.dist > 2.6) return null;
      const h = H(); let pc = h.est.pecas.find((p) => p.id === o.id); if (!pc) pc = pecaDe(o.id); if (!pc) return null;
      const d = pc.portas.map((p) => Math.hypot(m.ponto.x - p.w[0], m.ponto.y - p.w[1], m.ponto.z - p.w[2])), i = d[0] <= d[1] ? 0 : 1, p = pc.portas[i];   /* a ponta mais perto da mira */
      return { rotulo: (p.lig ? 'desrosquear e pegar' : 'pegar') + ' a ponta ' + (p.pt.id === 'a' ? 'de cima (A)' : 'de saída (B)') + ' do sifão', executar: () => pegar(view, o, p.pt.id) };
    } });
    /* a alavanca tem 6 mm de altura: exigir a mira nela fazia o E "não funcionar". Vale a peça inteira (corpo, bica ou alavanca). */
    Interacao.registrar({ id: 'valvula375', prioridade: 19, alvo(m) {
      const o = m && m.obj; if (!o || o.tipo !== 'hidraulica364' || !/^(registro|ponto_agua|torneira)$/.test(o.modelo) || m.movel) return null;
      let n = null; m.raiz && m.raiz.traverse((x) => { const mv = x.userData && x.userData.odMovel; if (mv && mv.obj && mv.obj.id === o.id) n = x; }); if (!n) return null;
      const mv = n.userData.odMovel, ab = (mv.k || 0) > 0.5; return { rotulo: mv.rotulos[ab ? 1 : 0], executar: () => Interacao.alternarMovel(n) };
    } });
  })(0);

  window.HidPecas375 = { boca, filetes, vira, passoDe, torneado2, torneado, esferaFurada, montar, torneiraParede, sifao, pegar, largar, mao: MAO };
})();
