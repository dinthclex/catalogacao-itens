/* js/telhas-362.js — [362ª, lote D] TELHAS COM ESPESSURA E FORMATO REAL, ONDULADAS QUE SE ENCAIXAM, TELHADO DE FIBROCIMENTO COMO NA FOTO
 * E A CHAPA GALVANIZADA ENVELHECIDA (window.Telhas362).
 *
 * Pedidos (verbatim):
 *  • "Sobre os objetos telha, devem poder ser vistas pelos dois lados. Atualmente, acabam ficando invisíveis por conta de não terem a face do
 *    outro lado. Nas telhas onduladas, um lado da ondulação termina para cima e no outro lado termina para baixo. Deste modo é possível
 *    encaixá-las. As telhas devem ter espessura. [...] As telhas romana, portuguesa, francesa e americana estão com uma barra reta no seu
 *    modelo, além da parte ondulada. Pesquise sobre essas telhas e faça os seus modelos mais próximos do real." + "Pesquise sobre o formato da
 *    telha romana, torne o modelo mais próximo do formato real."
 *  • "Sobre os objetos telhado e telha, deve ter como fazer um telhado como o da foto, deve ter uma telha assim também. Foto: 'telhado ondulado
 *    de fibrocimento.jpg'." — telhado de 4 águas de fibrocimento ondulado, com as chapas em fiadas (degrau da sobreposição), espigões com
 *    cumeeira, aeradores redondos e platibanda em volta.
 *
 * O que muda (pesquisa: assets/pesquisas/telhas-telhado-fibrocimento-362.md):
 *  • Toda telha é um SÓLIDO FECHADO (seção com espessura extrudada no comprimento): aparece pelos dois lados e tem espessura de verdade
 *    (cerâmica ≈ 1,4 cm, fibrocimento 6 mm, metálica 0,5 mm). A "barra reta" foi tirada.
 *  • Onduladas (fibrocimento, metálica, translúcida): número de ondas + MEIA onda — uma borda começa num VALE e a outra termina numa CRISTA, e
 *    a sobreposição lateral encaixa (passo 177 mm / altura 51 mm no fibrocimento de 6 mm; 76 / 17 mm na metálica). Trapezoidal com o mesmo
 *    cuidado (aba de cima numa ponta, de baixo na outra).
 *  • Cerâmicas pela seção real: colonial e plan (canal côncavo, mais estreito numa ponta), PORTUGUESA (canal côncavo + capa redonda: perfil em
 *    S), ROMANA (canal PLANO com a borda de encaixe levantada + capa arredondada de um lado), FRANCESA/Marselha (plana com dois sulcos e as
 *    nervuras de encaixe nos lados) e AMERICANA (canal largo e raso + capa baixa: S achatado).
 *  • Telhado (objeto "Telhado configurável"): as águas viram superfícies de verdade do material escolhido — fibrocimento, metálica e translúcida
 *    onduladas, cerâmica em ondas de capa e canal, shingle em fiadas —, com o degrau das fiadas, os dois lados visíveis, espigões e cumeeira
 *    com a peça de cumeeira, e as opções novas "Aeradores (quantos)" e "Platibanda (altura)". Modelo novo "Telhado de fibrocimento 4 águas com
 *    platibanda (como na foto)".
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const num = (v, d) => (Number.isFinite(+v) && v !== '' && v != null ? +v : d);
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ─────────── seções (x de −L/2 a L/2, y para cima) ─────────── */
  function perfilOnda(L, n, A, trap) {   /* n ondas + meia: começa no vale, termina na crista */
    const p = L / (n + 0.5), pts = [], seg = trap ? 4 : 12, N = Math.round((n + 0.5) * seg);
    for (let i = 0; i <= N; i++) { const x = -L / 2 + L * i / N, u = ((x + L / 2) / p) % 1; let y;
      if (trap) { const f = u < 0.15 ? 0 : u < 0.35 ? (u - 0.15) / 0.2 : u < 0.65 ? 1 : u < 0.85 ? 1 - (u - 0.65) / 0.2 : 0; y = A * f; } else y = A / 2 * (1 - Math.cos(2 * Math.PI * (x + L / 2) / p));
      pts.push([x, y]); }
    if (trap) { /* trapezoidal com pontos nas quinas */ const q = []; for (let k = 0; k <= n; k++) { const x0 = -L / 2 + k * p; [0, 0.15, 0.35, 0.65, 0.85].forEach((f, j) => { const x = x0 + f * p; if (x <= L / 2 + 1e-9) q.push([x, [0, 0, A, A, 0][j]]); }); } q.push([L / 2, A]); return q.filter((pt, i, a) => i === 0 || Math.abs(pt[0] - a[i - 1][0]) > 1e-6); }
    return pts;
  }
  const arco = (cx, cy, r, a0, a1, n) => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; };
  const PERFIS = {
    colonial: (L) => { const r = L / 2; return arco(0, r, r, Math.PI, 2 * Math.PI, 20).map(([x, y]) => [x, y * 0.85]); },
    plan: (L) => { const r = L / 2; return [[-L / 2, 0.05], [-L / 2 + 0.02, 0.004]].concat([[L / 2 - 0.02, 0.004], [L / 2, 0.05]]).map(([x, y]) => [x, y + 0 * r]); },
    portuguesa: (L) => { const c = L * 0.58, rc = c / 2, rk = (L - c) / 2; return arco(-L / 2 + rc, rc * 0.7, rc, Math.PI, 2 * Math.PI, 14).map(([x, y]) => [x, y * 0.55]).concat(arco(L / 2 - rk, 0.0, rk, Math.PI - 0.0001, 0, 12).slice(1).map(([x, y]) => [x, y * 0.95 + 0.004])); },
    romana: (L) => { const rk = L * 0.17, xk = L / 2 - rk; return [[-L / 2, 0.022], [-L / 2 + 0.012, 0.022], [-L / 2 + 0.016, 0.003], [xk - 0.004, 0.003]].concat(arco(xk + rk / 2, 0.003, rk / 2 + 0.004, Math.PI, 0, 14).slice(1).map(([x, y]) => [x, 0.003 + (y - 0.003) * 1.0 + 0])).concat([[L / 2, 0.003]]); },
    francesa: (L) => { const s = (x0, w, d) => [[x0, 0.016], [x0 + w * 0.3, 0.016 - d], [x0 + w * 0.7, 0.016 - d], [x0 + w, 0.016]]; return [[-L / 2, 0.03], [-L / 2 + 0.012, 0.03], [-L / 2 + 0.016, 0.016]].concat(s(-L * 0.22, 0.05, 0.008), s(L * 0.08, 0.05, 0.008)).concat([[L / 2 - 0.02, 0.016], [L / 2 - 0.016, 0.03], [L / 2, 0.03]]); },
    americana: (L) => { const c = L * 0.66, rk = (L - c) / 2; return arco(-L / 2 + c / 2, c * 0.9, c * 0.9, Math.PI + 0.58, 2 * Math.PI - 0.58, 16).map(([x, y]) => [x, y]).map(([x, y], i, a) => [ -L / 2 + (x - a[0][0]) / (a[a.length - 1][0] - a[0][0]) * c, y - a[0][1] + 0.025 ]).concat(arco(L / 2 - rk, 0.012, rk, Math.PI, 0, 10).slice(1).map(([x, y]) => [x, y * 0.7 + 0.012])); },
  };
  /** sólido de uma seção (pontos da face de cima) com espessura e, extrudado no comprimento (eixo z) — fechado, aparece dos dois lados */
  function solido(T, pts, e, comp, afina) {
    const n = pts.length, inf = [];
    for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; inf.push([pts[i][0] + dy / l * e, pts[i][1] - dx / l * e]); }
    const sh = new T.Shape(); sh.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < n; i++) sh.lineTo(pts[i][0], pts[i][1]); for (let i = n - 1; i >= 0; i--) sh.lineTo(inf[i][0], inf[i][1]); sh.closePath();
    const g = new T.ExtrudeGeometry(sh, { depth: comp, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, -comp / 2);
    if (afina) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const z = P.getZ(i), k = 1 - afina * (z / comp + 0.5); P.setX(i, P.getX(i) * k); } P.needsUpdate = true; }
    g.computeVertexNormals(); return g;
  }
  const ESP = { colonial: 0.013, plan: 0.013, portuguesa: 0.014, romana: 0.014, francesa: 0.014, americana: 0.014, fibrocimento: 0.006, translucida: 0.0015, onduladaMetal: 0.0005, trapezoidal: 0.0005, shingle: 0.004 };
  function telha362(P, c) {
    const { T, K, obj } = c, OD = window.ObjDet, tp = OD.modeloDe(obj) || 'colonial', d = OD.REG.telha361, m = d.modelos[tp] || d.modelos.colonial, larg = m.w, comp = m.d;
    const s = Object.assign({ qtd: 1 }, (obj && obj.telha361) || {}), n = cl(Math.round(num(s.qtd, 1)), 1, 40);
    const COR = { colonial: 0xb4552f, portuguesa: 0xb85b34, romana: 0xa94c2c, francesa: 0xb3542f, americana: 0x9e4a2b, plan: 0xb05a35, fibrocimento: 0xb3b4ad, trapezoidal: 0xc9ced4, onduladaMetal: 0xc5cbd2, translucida: 0xdfe9e6, shingle: 0x4b4f55 };
    const mat = tp === 'translucida' ? new T.MeshStandardMaterial({ color: COR[tp], transparent: true, opacity: 0.6, roughness: 0.4, side: T.DoubleSide }) : /trap|onduladaMetal/.test(tp) ? (K.metal ? K.metal(COR[tp], 0.35) : K.pintado(COR[tp])) : K.pintado(COR[tp]);
    const e = ESP[tp] || 0.01;
    let pts, passo = larg * 0.92, afina = 0;
    if (tp === 'fibrocimento') { pts = perfilOnda(larg, 6, 0.051, false); passo = larg - 0.177 / 4 * 1; }
    else if (tp === 'translucida') { pts = perfilOnda(larg, 2, 0.051, false); passo = larg - 0.04; }
    else if (tp === 'onduladaMetal') { pts = perfilOnda(larg, 12, 0.017, false); passo = larg - 0.076 / 2; }
    else if (tp === 'trapezoidal') { pts = perfilOnda(larg, 4, 0.04, true); passo = larg - 0.05; }
    else if (tp === 'shingle') pts = [[-larg / 2, 0], [larg / 2, 0]];
    else { pts = (PERFIS[tp] || PERFIS.colonial)(larg); afina = (tp === 'colonial' || tp === 'plan') ? 0.18 : 0; passo = tp === 'colonial' || tp === 'plan' ? larg * 0.82 : larg * 0.86; }
    const g = solido(T, pts, e, comp, afina);
    for (let i = 0; i < n; i++) {
      const x = (i - (n - 1) / 2) * passo;
      /* [363ª D] "Telha colonial (capa e canal), ajuste elas de modo que se encaixem e não entrem uma na outra." — a borda da capa agora apoia na
       * superfície de dentro dos canais vizinhos (2 mm de folga) e o arco da capa passa por cima da borda dos canais; antes a capa ficava 2 cm
       * abaixo, atravessando os canais. A capa vira de ponta (a parte larga para o outro lado), como no telhado de verdade. */
      if (tp === 'colonial' && i % 2 === 1) {
        const r = larg / 2, arcoY = (xx, k) => { const u = Math.min(r, Math.abs(xx) / k); return 0.85 * (r - Math.sqrt(Math.max(0, r * r - u * u))); };
        let yc = 0;
        [[1, 1 - afina], [1 - afina, 1]].forEach(([kc, kp]) => {   /* [estreitamento do canal, da capa] em cada ponta (a capa vai virada) */
          const xb = Math.abs(passo - r * kp);                                   /* borda da capa, medida do centro do canal */
          yc = Math.max(yc, e + 0.001 + arcoY(xb, kc) + 0.002 + 0.85 * r);       /* a borda apoia na superfície do canal */
          const xa = Math.abs(passo - r * kc);                                   /* aba do canal, medida do centro da capa */
          yc = Math.max(yc, e + 0.001 + 0.85 * r + 0.002 + arcoY(xa, kp));       /* o arco da capa passa por cima da aba */
        });
        const cap = solido(T, pts.map(([px, py]) => [px, -py]).reverse(), e, comp, afina); cap.rotateY(Math.PI); P.add(cap, mat, x, yc, 0, { tinta: true }); continue;
      }
      P.add(g.clone(), mat, x, e + 0.001, 0, { tinta: true });
      if (tp === 'shingle') for (let k = 0; k < 3; k++) P.caixa(0.004, 0.0045, comp * 0.45, x - larg / 2 + (k + 1) * larg / 4, 0.006, comp * 0.27, K.pintado(0x2b2e33));
    }
  }

  /* ─────────── chapa galvanizada envelhecida (rufo, calhas, qualquer objeto pela Biblioteca de materiais) ─────────── */
  (function bib(k) {
    const B = window.BibliotecaMateriais; if (!B || !B.adicionar) { if (k < 100) setTimeout(() => bib(k + 1), 200); return; } if (B.MAT.galv_gasto362) return;
    B.adicionar([['galv_gasto362', 'Chapa galvanizada envelhecida (manchada)', 'metal', '#a7aba9', 0.62, 0.55, 'gasto362', 0.9]], {
      gasto362(g, N, r) { g.fillStyle = '#d2d4d2'; g.fillRect(0, 0, N, N);
        for (let i = 0; i < 70; i++) { const x = r() * N, y = r() * N, rr = 6 + r() * 34, v = 150 + r() * 80 | 0; const gr = g.createRadialGradient(x, y, 0, x, y, rr); gr.addColorStop(0, 'rgba(' + v + ',' + v + ',' + (v - 4) + ',0.55)'); gr.addColorStop(1, 'rgba(' + v + ',' + v + ',' + v + ',0)'); g.fillStyle = gr; g.fillRect(x - rr, y - rr, 2 * rr, 2 * rr); }
        for (let i = 0; i < 4000; i++) { const v = 170 + r() * 70 | 0; g.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',0.25)'; g.fillRect(r() * N, r() * N, 1 + r() * 3, 1); }
        for (let i = 0; i < 14; i++) { g.strokeStyle = 'rgba(110,110,105,' + (0.08 + r() * 0.15) + ')'; g.lineWidth = 1 + r() * 3; const x = r() * N; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + (r() - 0.5) * 30, N); g.stroke(); } },
    });
  })(0);

  /* ─────────── telhado: superfícies onduladas de verdade ─────────── */
  /** superfície ondulada (dupla face) sobre um polígono 3D plano: v0→v1 é o beiral; as ondas correm de baixo para cima (na direção da água) */
  function agua(T, verts, onda, fiada, esp) {
    const V = (a) => new T.Vector3(a[0], a[1], a[2]), p0 = V(verts[0]), e = V(verts[1]).sub(p0).normalize();
    const cen = verts.reduce((a, q) => a.add(V(q)), new T.Vector3()).multiplyScalar(1 / verts.length);
    let n = new T.Vector3().crossVectors(V(verts[1]).sub(p0), V(verts[2]).sub(p0)).normalize(); if (n.y < 0) n.negate();
    let s = new T.Vector3().crossVectors(n, e).normalize(); if (s.dot(cen.clone().sub(p0)) < 0) s.negate();
    const uv = verts.map((q) => { const d = V(q).sub(p0); return [d.dot(e), d.dot(s)]; });
    const dentro = (u, v) => { let c = false; for (let i = 0, j = uv.length - 1; i < uv.length; j = i++) { const [xi, yi] = uv[i], [xj, yj] = uv[j]; if ((yi > v) !== (yj > v) && u < (xj - xi) * (v - yi) / (yj - yi) + xi) c = !c; } return c; };
    const us = uv.map((q) => q[0]), vs = uv.map((q) => q[1]), u0 = Math.min(...us), u1 = Math.max(...us), v0 = Math.min(...vs), v1 = Math.max(...vs);
    const du = onda.p / (onda.trap ? 6 : 8), dv = Math.min(0.5, fiada.L / 2), pos = [];
    const alt = (u, v) => { const f = ((u - u0) / onda.p) % 1, w = onda.trap ? (f < 0.15 ? 0 : f < 0.35 ? (f - 0.15) / 0.2 : f < 0.65 ? 1 : f < 0.85 ? 1 - (f - 0.65) / 0.2 : 0) : (1 - Math.cos(2 * Math.PI * f)) / 2; const k = Math.floor((v - v0) / fiada.L); return w * onda.A + Math.max(0, (Math.ceil((v1 - v0) / fiada.L) - 1 - k)) * fiada.esp; };
    const ex = Math.max(0, +esp || 0);
    const P = (u, v, b) => p0.clone().addScaledVector(e, u).addScaledVector(s, v).addScaledVector(n, alt(u, v) - (b ? ex : 0));
    const quad = (A, B, C, D) => pos.push(A.x, A.y, A.z, B.x, B.y, B.z, C.x, C.y, C.z, A.x, A.y, A.z, C.x, C.y, C.z, D.x, D.y, D.z);
    /* [363ª D] "O telhado deve ter espessura": grade de células; com esp > 0 há a face de baixo (paralela, esp abaixo) e as bordas fechadas
     * em toda célula da fronteira (sem frestas, mesmo nas águas triangulares). */
    const nu = Math.max(1, Math.ceil((u1 - u0) / du - 1e-6)), nv = Math.max(1, Math.ceil((v1 - v0) / dv - 1e-6));
    const U = (i) => Math.min(u1, u0 + i * du), Vv = (j) => Math.min(v1, v0 + j * dv);
    const tem = (i, j) => i >= 0 && j >= 0 && i < nu && j < nv && dentro((U(i) + U(i + 1)) / 2, (Vv(j) + Vv(j + 1)) / 2);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      if (!tem(i, j)) continue;
      const ua = U(i), ub = U(i + 1), va = Vv(j), vb = Vv(j + 1);
      quad(P(ua, va), P(ub, va), P(ub, vb), P(ua, vb));
      if (!ex) continue;
      quad(P(ua, va, 1), P(ua, vb, 1), P(ub, vb, 1), P(ub, va, 1));   /* face de baixo (ordem invertida) */
      if (!tem(i, j - 1)) quad(P(ua, va, 1), P(ub, va, 1), P(ub, va), P(ua, va));
      if (!tem(i, j + 1)) quad(P(ub, vb, 1), P(ua, vb, 1), P(ua, vb), P(ub, vb));
      if (!tem(i - 1, j)) quad(P(ua, vb, 1), P(ua, va, 1), P(ua, va), P(ua, vb));
      if (!tem(i + 1, j)) quad(P(ub, va, 1), P(ub, vb, 1), P(ub, vb), P(ub, va));
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g;
  }
  const ONDAS = { fibrocimento: { p: 0.177, A: 0.051 }, metalica: { p: 0.076, A: 0.017 }, translucida: { p: 0.177, A: 0.051 }, ceramica: { p: 0.22, A: 0.04 }, shingle: { p: 1, A: 0 }, trapezoidal: { p: 0.245, A: 0.04, trap: true } };
  const FIADAS = { fibrocimento: { L: 2.3, esp: 0.006 }, metalica: { L: 5.8, esp: 0.0005 }, translucida: { L: 2.3, esp: 0.002 }, ceramica: { L: 0.33, esp: 0.012 }, shingle: { L: 0.143, esp: 0.004 }, trapezoidal: { L: 5.8, esp: 0.0005 } };
  const PRESET_FOTO = { aguas: 4, incl: 10, beiral: 0, material: 'fibrocimento', cumeeira: true, aeradores: 6, platibanda: 0.6, oitao: false };
  const presetDe = (o) => (o && o.modelo === 'fibro4362' ? PRESET_FOTO : {});
  function telhado362(P, c) {
    const { T, K, W, D, obj } = c, s = Object.assign({ aguas: 2, incl: 30, beiral: 0.5, material: 'ceramica', oitao: true, calha: false, cumeeira: true, aeradores: 0, platibanda: 0 }, presetDe(obj), (obj && obj.telhado361) || {});
    const a = cl(num(s.incl, 30), 0, 60) * Math.PI / 180, b = cl(num(s.beiral, 0.5), 0, 1.5), ta = Math.tan(a);
    const cores = { ceramica: 0xa4533e, fibrocimento: 0xa9aaa3, metalica: 0xc9ced4, translucida: 0xdfe9e6, shingle: 0x4b4f55, trapezoidal: 0xc9ced4 };
    const matTipo = s.material === 'metalica' && s.trapezoidal362 ? 'trapezoidal' : s.material;
    const mat = s.material === 'translucida' ? new T.MeshStandardMaterial({ color: cores.translucida, transparent: true, opacity: 0.55, side: T.DoubleSide }) : (s.material === 'metalica' && K.metal ? K.metal(cores.metalica, 0.35) : K.pintado(cores[s.material] || cores.ceramica));
    try { mat.side = T.DoubleSide; } catch (e) { /* ignora */ }
    const parede = K.pintado(0xe7e1d6), capa = K.pintado(s.material === 'ceramica' ? 0x7a3524 : s.material === 'fibrocimento' ? 0x9c9d96 : 0xb7bcc2);
    const onda = ONDAS[matTipo] || ONDAS.ceramica, fiada = FIADAS[matTipo] || FIADAS.ceramica;
    /* [363ª D] espessura real da cobertura (cm no painel; padrão pelo material) */
    const ESP = { ceramica: 0.015, fibrocimento: 0.006, metalica: 0.003, translucida: 0.003, shingle: 0.012, trapezoidal: 0.003 };
    const esp = cl(num(s.espessura363, NaN) / 100, 0.002, 0.2) || ESP[matTipo] || 0.01;
    const add = (verts) => { const g = agua(T, verts, onda, fiada, esp); P.add(g, mat, 0, 0, 0); };
    /* [363ª D] cumeeira/espigão: peça em ∩ (com espessura) com a boca para BAIXO, montada sobre a aresta — antes era meia casca de cilindro com o
     * giro ao acaso (às vezes de lado) e sem a face de baixo. */
    const linha = (A, B, r) => {
      const d = new T.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]), L = d.length(); if (L < 1e-3) return; d.normalize();
      let u = new T.Vector3(0, 1, 0).addScaledVector(d, -d.y); if (u.lengthSq() < 1e-6) u = new T.Vector3(1, 0, 0); u.normalize();
      const w = new T.Vector3().crossVectors(u, d).normalize(), e2 = Math.max(0.008, esp), ri = Math.max(0.02, r - e2), sh = new T.Shape();
      sh.absarc(0, 0, r, 0, Math.PI, false); sh.lineTo(-ri, 0); sh.absarc(0, 0, ri, Math.PI, 0, true); sh.lineTo(r, 0);
      const g = new T.ExtrudeGeometry(sh, { depth: L + 0.04, bevelEnabled: false, curveSegments: 10 }); g.translate(0, -r * 0.35, -(L + 0.04) / 2);
      g.applyMatrix4(new T.Matrix4().makeBasis(w, u, d)); P.add(g, capa, (A[0] + B[0]) / 2, (A[1] + B[1]) / 2 + esp * 0.5, (A[2] + B[2]) / 2);
    };
    const X0 = -W / 2 - b, X1 = W / 2 + b, Z0 = -D / 2 - b, Z1 = D / 2 + b, yb = -ta * b;
    let H = 0, topo = [];
    if (+s.aguas === 1) { H = ta * D; add([[X0, yb, Z1], [X1, yb, Z1], [X1, H, -D / 2], [X0, H, -D / 2]]); topo = [[X0, H, -D / 2], [X1, H, -D / 2]];
      if (s.oitao) [-1, 1].forEach((k) => { const sh = new T.Shape([new T.Vector2(-D / 2, 0), new T.Vector2(D / 2, 0), new T.Vector2(-D / 2, H)]); P.extrudar(sh, 0.12, k * (W / 2 - 0.06), 0, 0, parede, { ry: Math.PI / 2 }); }); }
    else if (+s.aguas === 4) { const r = Math.min(W, D) / 2; H = ta * r; const eixoX = W >= D, l = eixoX ? W / 2 - r : D / 2 - r, R1 = eixoX ? [-l, H, 0] : [0, H, -l], R2 = eixoX ? [l, H, 0] : [0, H, l];
      const C = [[X0, yb, Z0], [X1, yb, Z0], [X1, yb, Z1], [X0, yb, Z1]];
      if (eixoX) { add([C[0], C[1], R2, R1]); add([C[2], C[3], R1, R2]); add([C[1], C[2], R2]); add([C[3], C[0], R1]); } else { add([C[1], C[2], R2, R1]); add([C[3], C[0], R1, R2]); add([C[2], C[3], R2]); add([C[0], C[1], R1]); }
      if (s.cumeeira) { linha(R1, R2, 0.12); [[C[0], R1], [C[3], R1], [C[1], R2], [C[2], R2]].forEach(([A, B]) => linha(A, eixoX ? B : B, 0.11)); } }
    else { H = ta * D / 2; add([[X0, yb, Z1], [X1, yb, Z1], [X1, H, 0], [X0, H, 0]]); add([[X1, yb, Z0], [X0, yb, Z0], [X0, H, 0], [X1, H, 0]]); topo = [[X0, H, 0], [X1, H, 0]];
      if (s.oitao) [-1, 1].forEach((k) => { const sh = new T.Shape([new T.Vector2(-D / 2, 0), new T.Vector2(D / 2, 0), new T.Vector2(0, H)]); P.extrudar(sh, 0.12, k * (W / 2 - 0.06), 0, 0, parede, { ry: Math.PI / 2 }); }); }
    if (s.cumeeira && topo.length) linha(topo[0], topo[1], 0.12);
    /* [363ª D] calhas em U presas sob o beiral (a borda de dentro entra 3 cm por baixo da telha; suportes a cada 0,9 m) — antes eram caixas
     * soltas no ar ao lado do telhado. 1 água: só no lado baixo; 2 águas: nos dois beirais; 4 águas: nos quatro. */
    if (s.calha) {
      const mc = K.metal ? K.metal(0xa7adb4, 0.4) : K.pintado(0x9ca3af), lg = 0.15, hg = 0.12, ec = 0.004, ytop = yb - esp - 0.005;
      const calha = (comp, eixoX, pos, sinal) => {   /* sinal = para que lado fica a parte de fora */
        const cx = (a, y, h, larg) => eixoX ? P.caixa(comp, h, larg, 0, y, pos + sinal * a, mc) : P.caixa(larg, h, comp, pos + sinal * a, y, 0, mc);
        cx(lg / 2 - 0.03, ytop - hg + ec / 2, ec, lg);                 /* fundo */
        cx(-0.03 + ec / 2, ytop - hg / 2, hg, ec);                     /* borda de dentro (sob a telha) */
        cx(lg - 0.03 - ec / 2, ytop - hg / 2 + 0.01, hg + 0.02, ec);   /* borda de fora, um pouco mais alta */
        for (let t = -comp / 2 + 0.3; t <= comp / 2 - 0.29; t += 0.9) { if (eixoX) P.caixa(0.025, 0.004, lg + 0.03, t, ytop + 0.002, pos + sinal * (lg / 2 - 0.045), mc); else P.caixa(lg + 0.03, 0.004, 0.025, pos + sinal * (lg / 2 - 0.045), ytop + 0.002, t, mc); }
        [-1, 1].forEach((q) => { if (eixoX) P.caixa(ec, hg, lg, q * (comp / 2 - ec / 2), ytop - hg / 2, pos + sinal * (lg / 2 - 0.03), mc); else P.caixa(lg, hg, ec, pos + sinal * (lg / 2 - 0.03), ytop - hg / 2, q * (comp / 2 - ec / 2), mc); });   /* cabeceiras */
      };
      if (+s.aguas === 1) calha(X1 - X0, true, Z1, 1);
      else if (+s.aguas === 4) { calha(X1 - X0, true, Z1, 1); calha(X1 - X0, true, Z0, -1); calha(Z1 - Z0 - 0.3, false, X1, 1); calha(Z1 - Z0 - 0.3, false, X0, -1); }
      else { calha(X1 - X0, true, Z1, 1); calha(X1 - X0, true, Z0, -1); }
    }
    /* [363ª D] "Deve ter a opção de ter a estrutura de madeira para cobertura embaixo com todas as configurações." — a mesma estrutura do objeto
     * "Estrutura de madeira para cobertura" (tesouras, terças, caibros, ripas), sob as águas, com a inclinação do telhado. */
    if (s.estrutura363) {
      const OD0 = window.ObjDet, ER = OD0 && OD0.REG && OD0.REG['estrutura-cobertura361'], bld = ER && ER.modelos && ER.modelos.tesouras && ER.modelos.tesouras.build;
      if (bld) {
        const est = Object.assign({ esp: 1.5, tercas: 3, caibros: true, ripas: false }, s.est363 || {}), eixoX = +s.aguas !== 4 || W >= D, ag = +s.aguas === 1 ? 1 : 2;
        const vao = +s.aguas === 4 ? Math.min(W, D) : D, comp = +s.aguas === 4 ? Math.max(W, D) : W;
        const topo0 = (est.ripas ? 0.12 + 0.21 + 0.0075 : est.caibros ? 0.12 + 0.15 + 0.03 : 0.12 + 0.12 + 0.06) / Math.cos(a), dy = -topo0 - esp - 0.004;
        const Pf = Object.create(P);
        Pf.caixa = (w, h, d, x, y, z, m, o) => { if (eixoX) return P.caixa(w, h, d, x, y + dy, z + (ag === 1 ? 0 : 0), m, o); const o2 = Object.assign({}, o || {}); if (o2.rx) { o2.rz = -o2.rx; delete o2.rx; } return P.caixa(d, h, w, z, y + dy, -x, m, o2); };
        try { bld(Pf, Object.assign({}, c, { W: comp, D: vao, obj: Object.assign({}, obj, { est361: { aguas: ag, incl: cl(num(s.incl, 30), 3, 45), esp: est.esp, tercas: est.tercas, caibros: est.caibros, ripas: est.ripas } }) })); } catch (e) { console.warn('[363] estrutura sob o telhado', e); }
      }
    }
    /* aeradores redondos (os "chapéus" da foto) */
    const nA = cl(Math.round(num(s.aeradores, 0)), 0, 12);
    for (let i = 0; i < nA; i++) { const f = (i + 1) / (nA + 1), x = -W / 2 + W * f, z = (i % 2 ? 1 : -1) * Math.min(D / 4, 1.5), y = +s.aguas === 1 ? ta * (D / 2 - z) : ta * (D / 2 - Math.abs(z)); P.cil(0.12, 0.14, 0.42, x, Math.max(0, y) - 0.05, z, capa); P.cil(0.2, 0.18, 0.04, x, Math.max(0, y) + 0.2, z, capa); }
    /* platibanda em volta (muretas que escondem o telhado) */
    const hp = cl(num(s.platibanda, 0), 0, 3);
    if (hp > 0.01) { const e = 0.15, mur = K.pintado(0xd9d4cb), y0 = yb - 0.3, h = hp + 0.3; P.caixa(X1 - X0 + 2 * e, h, e, 0, y0 + h / 2, Z0 - e / 2, mur); P.caixa(X1 - X0 + 2 * e, h, e, 0, y0 + h / 2, Z1 + e / 2, mur); P.caixa(e, h, Z1 - Z0, X0 - e / 2, y0 + h / 2, 0, mur); P.caixa(e, h, Z1 - Z0, X1 + e / 2, y0 + h / 2, 0, mur); }
  }
  /* ─────────── instala: troca os construtores, acrescenta opções e o modelo da foto ─────────── */
  (function instalar(k) {
    const OD = window.ObjDet; if (!OD || !OD.REG || !OD.REG.telha361 || !OD.REG.telhado361) { if (k < 200) setTimeout(() => instalar(k + 1), 250); return; }
    if (OD.REG.telha361._t362) return; OD.REG.telha361._t362 = true;
    Object.keys(OD.REG.telha361.modelos).forEach((m) => { OD.REG.telha361.modelos[m].build = telha362; });
    const R = OD.REG.telhado361; Object.keys(R.modelos).forEach((m) => { R.modelos[m].build = telhado362; });
    R.modelos.fibro4362 = { rotulo: 'Telhado de fibrocimento 4 águas com platibanda 14 × 10 m', info: 'Chapas onduladas de 6 mm em fiadas, espigões e cumeeira com peça de cumeeira, aeradores e platibanda em volta', w: 14, d: 10, h: 1.2, cfg: {}, build: telhado362 };
    const pe = R.painelExtra, we = R.wireExtra;
    R.painelExtra = (obj) => { const s = Object.assign({ aeradores: 0, platibanda: 0 }, presetDe(obj), obj.telhado361 || {}); return pe(Object.assign({}, obj, { telhado361: s })).replace(/<\/div>$/, '') + '<label class="map-panel-field" title="Aeradores/ventiladores redondos sobre as águas"><span>Aeradores (quantos)</span><input type="number" id="th362-aer" min="0" max="12" step="1" value="' + (s.aeradores || 0) + '"></label>'
      + '<label class="map-panel-field" title="Muretas em volta do telhado (0 = sem): o telhado fica escondido atrás, como na foto"><span>Platibanda (m acima do beiral)</span><input type="number" id="th362-plat" min="0" max="3" step="0.05" value="' + (s.platibanda || 0) + '"></label>'
      + '<label class="map-panel-field" title="Espessura da cobertura (0 = a do material: cerâmica 1,5 cm, fibrocimento 6 mm, metálica 3 mm)"><span>Espessura da cobertura (cm, 0 = do material)</span><input type="number" id="th363-esp" min="0" max="20" step="0.1" value="' + (+s.espessura363 || 0) + '"></label>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Tesouras, terças, caibros e ripas de madeira embaixo das águas"><input type="checkbox" id="th363-est" style="width:auto"' + (s.estrutura363 ? ' checked' : '') + '><span>🏗️ Estrutura de madeira embaixo</span></label>'
      + (function () { const e = Object.assign({ esp: 1.5, tercas: 3, caibros: true, ripas: false }, s.est363 || {}); return '<div class="th363-estc' + (s.estrutura363 ? '' : ' pvi363-off') + '" style="display:flex;gap:6px;flex-wrap:wrap"><label class="map-panel-field" style="flex:1 1 40%"><span>Tesouras a cada (m)</span><input type="number" id="th363-eesp" min="0.6" max="4" step="0.1" value="' + e.esp + '"></label><label class="map-panel-field" style="flex:1 1 40%"><span>Terças por água</span><input type="number" id="th363-eterc" min="2" max="10" step="1" value="' + e.tercas + '"></label><label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="th363-ecaib" style="width:auto"' + (e.caibros ? ' checked' : '') + '><span>Caibros (50 cm)</span></label><label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="th363-eripa" style="width:auto"' + (e.ripas ? ' checked' : '') + '><span>Ripas (35 cm)</span></label></div>'; })() + '</div>'; };
    R.wireExtra = (panel, obj, ctx, salvar) => { const o2 = Object.assign({}, obj, { telhado361: Object.assign({}, presetDe(obj), obj.telhado361 || {}) }); we(panel, o2, ctx, salvar); const up = (p) => salvar({ telhado361: Object.assign({}, presetDe(obj), obj.telhado361 || {}, p) }); panel.querySelector('#th362-aer')?.addEventListener('change', (e) => up({ aeradores: cl(Math.round(+e.target.value || 0), 0, 12) })); panel.querySelector('#th362-plat')?.addEventListener('change', (e) => up({ platibanda: cl(num(String(e.target.value).replace(',', '.'), 0), 0, 3) })); /* [363ª D] */ const n363 = (v, d) => num(String(v).replace(',', '.'), d), est = () => Object.assign({ esp: 1.5, tercas: 3, caibros: true, ripas: false }, (obj.telhado361 || {}).est363 || {});
      panel.querySelector('#th363-esp')?.addEventListener('change', (e) => up({ espessura363: cl(n363(e.target.value, 0), 0, 20) || undefined }));
      panel.querySelector('#th363-est')?.addEventListener('change', (e) => { up({ estrutura363: e.target.checked }); const cx = panel.querySelector('.th363-estc'); if (cx) cx.classList.toggle('pvi363-off', !e.target.checked); });
      [['#th363-eesp', 'esp', 0.6, 4], ['#th363-eterc', 'tercas', 2, 10]].forEach(([id, k, a0, a1]) => panel.querySelector(id)?.addEventListener('change', (e) => up({ est363: Object.assign(est(), { [k]: cl(n363(e.target.value, a0), a0, a1) }) })));
      [['#th363-ecaib', 'caibros'], ['#th363-eripa', 'ripas']].forEach(([id, k]) => panel.querySelector(id)?.addEventListener('change', (e) => up({ est363: Object.assign(est(), { [k]: e.target.checked }) }))); };
  })(0);
  window.Telhas362 = { perfilOnda, PERFIS, solido, agua, telha362, telhado362 };
})();
