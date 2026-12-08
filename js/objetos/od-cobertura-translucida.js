/* =====================================================================================================================
 * js/objetos/od-cobertura-translucida.js — [252ª] COBERTURA TRANSLÚCIDA (telha de fibra de vidro / poliéster, domus corrugado, policarbonato
 * alveolar) — objeto 'cobertura-translucida'.
 *
 * Pedido: "Faça um novo objeto: Telha de Fibra de Vidro/Poliéster, Domus corrugado, policarbonato alveolar — a cobertura translúcida (claraboia)
 * da lateral da passarela, que se encaixa como a cúpula de fechamento / abóbada de berço" (fotos 'Telha de Fibra de Vidro': na lateral da
 * passarela, um fechamento em "L" — pano vertical e teto levemente inclinado — de telha de fibra cor de âmbar, que acende alaranjada com o sol,
 * presa num quadro de perfis metálicos escuros a cada ~1,1 m).
 *   Modelos:
 *     • lateral   — fechamento lateral da passarela em "L" (pano vertical + teto inclinado), quadro metálico a cada vão.
 *     • plana     — um pano inclinado (telha translúcida sobre terças).
 *     • domus     — domus corrugado em arco (claraboia de policarbonato), na largura da abóbada de berço / cúpula de fechamento (261 cm de vão).
 *     • alveolar  — chapa de policarbonato alveolar em arco (duas peles com as células entre elas), perfis de alumínio nas emendas.
 *   Tudo configurável no painel: material (fibra de vidro / poliéster, policarbonato, policarbonato alveolar), perfil da telha (ondulada,
 *   trapezoidal, lisa), cor, opacidade, inclinação, vão entre os perfis da estrutura e a estrutura ligada/desligada.
 * Medidas de catálogo (pesquisa 65): telha ondulada de fibra de vidro/poliéster — passo de 177 mm e onda de 51 mm (mesma geometria da telha
 *   ondulada de fibrocimento), espessura de 0,8 a 1,5 mm; telha trapezoidal TP40 — passo de 250 mm e altura de 40 mm; policarbonato alveolar
 *   de 6, 8 ou 10 mm, células a cada ~11 mm; vão livre recomendado entre terças/perfis ≈ 1,0–1,2 m.
 * Convenções do ObjDet: frente = +z, base em y = 0, x = largura (o vão), z = comprimento ao longo da passarela.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const { registrar } = window.ObjDet;
  const num = (v, d) => (Number.isFinite(+v) && v !== '' && v != null ? +v : d);
  const CORES = {
    ambar: { rot: 'Âmbar (fibra envelhecida)', c: 0xeea04e }, natural: { rot: 'Natural (fibra nova)', c: 0xe9dcb4 }, cristal: { rot: 'Cristal (incolor)', c: 0xe4f1f6 },
    leitosa: { rot: 'Leitosa / branca', c: 0xf1f2ee }, fume: { rot: 'Fumê', c: 0x6c7277 }, bronze: { rot: 'Bronze', c: 0x8c6a45 }, verde: { rot: 'Verde', c: 0x6fae86 }, azul: { rot: 'Azul', c: 0x6f9fc8 },
  };
  const COR_CATALOGO = '#d27a2c';   /* cor do catálogo (InfraTipos) gravada em obj.cor ao criar — não é escolha da pessoa */
  /** [286ª] "No campo 'Cor', deve ter a opção 'Personalizado' para quando se definir a cor do campo 'Preenchimento'." */
  const corPersonalizada = (o) => !!(o && typeof o.cor === 'string' && /^#[0-9a-fA-F]{6}/.test(o.cor) && o.cor.toLowerCase().slice(0, 7) !== COR_CATALOGO);
  const MATERIAIS = { fibra: 'Fibra de vidro / poliéster (PRFV)', policarbonato: 'Policarbonato compacto', alveolar: 'Policarbonato alveolar' };
  const PERFIS = { ondulada: 'Ondulada (passo de 177 mm, onda de 51 mm)', trapezoidal: 'Trapezoidal (passo de 250 mm, altura de 40 mm)', lisa: 'Lisa' };
  const PAD = { material: 'fibra', perfil: 'ondulada', cor: 'ambar', opacidade: 0.55, inclinacao: 16, vao: 1.24, estrutura: true, espAlveolar: 0.01 };   /* [253ª] teto 2× mais inclinado (16°); nervuras a cada 124 cm (profundidade da abóbada de berço) */
  const PAD_MODELO = { domus: { material: 'policarbonato', perfil: 'ondulada', cor: 'cristal', opacidade: 0.4 }, alveolar: { material: 'alveolar', perfil: 'lisa', cor: 'leitosa', opacidade: 0.5 } };
  /* [286ª] "Certifique-se que, quando se troca de modelo do objeto, todos os seus campos respectivos aparecem de novo." — o material e o perfil
     escolhidos ficavam presos ao trocar de modelo (ex.: alveolar → fechamento lateral continuava "alveolar", sem o campo Perfil da telha).
     Agora a configuração lembra de qual modelo veio (`_modelo`): trocando de modelo, material, perfil e espessura voltam aos do modelo novo
     (cor, opacidade, nervuras e o resto continuam). */
  const ctCfg = (o) => {
    const m = (o && o.modelo) || 'lateral', sv = Object.assign({}, (o && o.cobertura) || {});
    if (sv._modelo && sv._modelo !== m) { delete sv.material; delete sv.perfil; delete sv.espessura; delete sv.espAlveolar; delete sv.curvatura; delete sv.bez; }   /* [289ª] bez */
    const s = Object.assign({}, PAD, PAD_MODELO[m] || {}, sv); if (s.material === 'alveolar') s.perfil = 'lisa';
    /* espessura da chapa (m): alveolar 10 mm (espAlveolar de antes), fibra 1,2 mm, policarbonato 3 mm */
    if (s.espessura == null) s.espessura = s.material === 'alveolar' ? (+s.espAlveolar || 0.01) : s.material === 'policarbonato' ? 0.003 : 0.0012;
    return s;
  };

  // ─────────────────────────── materiais ───────────────────────────
  function chapa(K, s, corUsuario) {
    const T = K.T, c = corUsuario != null ? K.hex(corUsuario, 0xd27a2c) : (CORES[s.cor] || CORES.ambar).c, op = Math.max(0.08, Math.min(1, +s.opacidade || 0.6));
    const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255, chave = 'cobTransl_' + s.material + '_' + c.toString(16) + '_' + op.toFixed(2);
    return K.textura(chave, (x, w, h) => {
      x.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')'; x.fillRect(0, 0, w, h);
      if (s.material === 'fibra') {   /* fios da manta de vidro (mais claros) e manchas de sujeira/intemperismo */
        for (let i = 0; i < 900; i++) { const a = Math.random() * Math.PI, L = 6 + Math.random() * 26, x0 = Math.random() * w, y0 = Math.random() * h; x.strokeStyle = 'rgba(255,240,200,' + (0.05 + Math.random() * 0.12) + ')'; x.lineWidth = 0.6; x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + Math.cos(a) * L, y0 + Math.sin(a) * L); x.stroke(); }
        for (let i = 0; i < 26; i++) { const gr = x.createRadialGradient(0, 0, 0, 0, 0, 1), cx = Math.random() * w, cy = Math.random() * h, R = 6 + Math.random() * 30; x.save(); x.translate(cx, cy); x.scale(R, R * (0.5 + Math.random())); gr.addColorStop(0, 'rgba(90,40,10,0.13)'); gr.addColorStop(1, 'rgba(90,40,10,0)'); x.fillStyle = gr; x.beginPath(); x.arc(0, 0, 1, 0, Math.PI * 2); x.fill(); x.restore(); }
      } else if (s.material === 'alveolar') {   /* paredes das células (linhas mais claras, ~11 mm) */
        for (let i = 0; i < w; i += 6) { x.fillStyle = 'rgba(255,255,255,0.32)'; x.fillRect(i, 0, 1.2, h); }
      } else { for (let i = 0; i < 220; i++) { x.fillStyle = 'rgba(255,255,255,0.05)'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }
    /* [285ª] "a opacidade a partir de 0,95 vai direto para o opaco total" e "por dentro de uma cobertura bem opaca, perto da superfície curva,
       outras coberturas aparecem de repente como se a opacidade fosse baixa": com depthWrite desligado, as ondas/curvas da MESMA chapa que se
       sobrepõem na vista somavam opacidade (2 camadas de 0,95 ≈ 0,998 — "opaco" antes do 1), e a ordem de desenho entre coberturas (pelo
       centro de cada objeto) fazia a de trás ser desenhada por cima da da frente. Com opacidade ≥ 0,5 a chapa grava profundidade: só a camada
       da frente aparece (a opacidade vista é a do campo, até 1, contínua) e o que está atrás dela não "fura" mais; abaixo de 0,5 continua como
       antes (bem translúcida, sem gravar profundidade). Em 1 a chapa vai para o passe opaco. */
    }, 256, 256, { transparent: op < 0.999, opacity: op, depthWrite: op >= 0.5, side: T.DoubleSide, roughness: s.material === 'fibra' ? 0.7 : 0.18, metalness: 0, emissive: c, emissiveIntensity: s.material === 'fibra' ? 0.18 : 0.06 });   /* um pouco de brilho próprio: a luz que atravessa a chapa */
  }
  const perfilMetal = (K) => K.pintado(0x3b2d24);   /* quadro escuro (aço pintado, como nas fotos) */
  const perfilAluminio = (K) => K.metal(0xc4c8cc, 0.35);

  // ─────────────────────────── geometria da chapa ───────────────────────────
  /* [253ª] Pedido: "A inclinação da parte de cima é duas vezes a atual (16°). A nervura vertical fica a cada distância da abóbada de berço (124 cm),
   * para poder colocar abóbadas no meio da passarela e coberturas translúcidas nas laterais, alinhadas. As nervuras verticais são de encaixe: a
   * esquerda de uma encaixa na direita de outra cobertura [...]. Na parte vertical há uma nervura horizontal bem no meio, menos grossa que as
   * verticais das extremidades. [...] Para todos os tipos de nervuras, elas seguem a curvatura do casco e vice-versa. Mesmo no Low poly as
   * nervuras devem ficar rentes ao casco; o arco principal fica low poly também, seguindo o casco."
   * Antes: perfis eram caixas retas (no arco, cordas a cada 2 pontos — entravam e saíam da chapa), as caixas se sobrepunham nos joelhos
   * (faces coplanares → z-fighting) e a onda da telha cruzava os perfis.
   * Agora a seção (polilinha) é UMA só para a chapa e para as nervuras: as nervuras são a seção do perfil varrida ao longo da MESMA polilinha
   * (cantos em meia-esquadria, sem sobreposição) e a chapa fica 2 mm acima delas; a onda de cada vão começa e termina num vale, apoiado nas
   * nervuras (o nº de ondas por vão é inteiro). No Low poly o arco tem 8 trechos e a onda menos divisões — chapa e nervuras juntas. */
  /** Seção (plano x, y): pontos, normais em MEIA-ESQUADRIA (deslocar `d` por elas mantém cada trecho paralelo) e comprimento acumulado. */
  function amostrar(pts) {
    const k = pts.length, segN = [], n = [], s = [0];
    for (let i = 0; i < k - 1; i++) { const tx = pts[i + 1][0] - pts[i][0], ty = pts[i + 1][1] - pts[i][1], L = Math.hypot(tx, ty) || 1; segN.push([ty / L, -tx / L]); s.push(s[i] + L); }
    for (let i = 0; i < k; i++) {
      const a = segN[Math.max(0, i - 1)], b = segN[Math.min(k - 2, i)]; let mx = a[0] + b[0], my = a[1] + b[1]; const L = Math.hypot(mx, my) || 1; mx /= L; my /= L;
      const c = Math.max(0.25, mx * b[0] + my * b[1]); n.push([mx / c, my / c]);
    }
    return { p: pts, n, s };
  }
  /** Onda da telha ao longo de z: em cada vão [za, zb] entre nervuras, nº inteiro de ondas com vale (−A) nas duas pontas. */
  function onda(perfil, vaos, lp) {
    const tipo = perfil === 'ondulada' ? { P: 0.177, A: 0.051 / 2, seg: lp ? 4 : 10 } : perfil === 'trapezoidal' ? { P: 0.25, A: 0.04 / 2, seg: lp ? 6 : 12 } : null;
    if (!tipo) return { A: 0, f: () => 0, amostras: () => vaos.flatMap(([a, b], i) => (i ? [b] : [a, b])) };
    const A = tipo.A, per = vaos.map(([a, b]) => (b - a) / Math.max(1, Math.round((b - a) / tipo.P)));
    const trap = (u) => { u = ((u % 1) + 1) % 1; const cr = 0.06 / tipo.P, bs = 0.03 / tipo.P, d = Math.abs(u - 0.5) * 2, k0 = 1 - cr - 2 * bs; if (d >= 1 - cr) return -A; if (d < k0) return A; return A - 2 * A * (d - k0) / Math.max(1e-6, 1 - k0 - cr); };   /* u = 0: vale (apoio) */
    const f = (z) => {
      let i = vaos.findIndex(([a, b]) => z >= a - 1e-9 && z <= b + 1e-9); if (i < 0) i = z < vaos[0][0] ? 0 : vaos.length - 1;
      const u = (z - vaos[i][0]) / per[i];
      return perfil === 'ondulada' ? -A * Math.cos(u * Math.PI * 2) : trap(u);
    };
    const amostras = () => { const out = []; vaos.forEach(([a, b], i) => { const n = Math.max(1, Math.round((b - a) / per[i] * tipo.seg)); for (let k = i ? 1 : 0; k <= n; k++) out.push(a + (b - a) * k / n); }); return out; };
    return { A, f, amostras };
  }
  /** Superfície da chapa: seção `sec` com a onda em z (zs = amostras), deslocada `afast` pela normal. UV em metros. */
  function superficie(T, sec, zs, ond, afast) {
    const np = sec.p.length, pos = [], uv = [], idx = [];
    zs.forEach((z) => { const d = ond.f(z) + (afast || 0); for (let i = 0; i < np; i++) { pos.push(sec.p[i][0] + sec.n[i][0] * d, sec.p[i][1] + sec.n[i][1] * d, z); uv.push(sec.s[i], z); } });
    for (let j = 0; j < zs.length - 1; j++) for (let i = 0; i < np - 1; i++) { const a = j * np + i, b = a + 1, c = a + np, e = c + 1; idx.push(a, c, b, b, c, e); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  /** [286ª] Chapa com ESPESSURA: pele de fora (afast + e) e de dentro (afast) e as BORDAS fechando as quatro beiradas (começo/fim da seção e
   *  as duas pontas em z). Pedido: "Ao variar 'Espessura da chapa' no 'Policarbonato alveolar em arco' não produz efeito visual. Verifique se as
   *  faces da espessura não estão invertidas, pois ficam invisíveis quando se olha por um lado e visíveis pelo outro." — antes eram só duas
   *  peles soltas, sem nenhuma face de borda: de lado não havia o que ver. As bordas são montadas com a normal para fora (conferida por
   *  triângulo) e o material é de dois lados. */
  function placa(T, sec, zs, ond, afast, e) {
    const np = sec.p.length, nz = zs.length, pos = [], idx = [], uv = [];
    const vert = (i, j, d) => { const z = zs[j], dd = ond.f(z) + afast + d; pos.push(sec.p[i][0] + sec.n[i][0] * dd, sec.p[i][1] + sec.n[i][1] * dd, z); uv.push(sec.s[i], z); return pos.length / 3 - 1; };
    const fora = [], dentro = [];
    for (let j = 0; j < nz; j++) for (let i = 0; i < np; i++) { fora.push(vert(i, j, e)); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < np; i++) { dentro.push(vert(i, j, 0)); }
    const F = (i, j) => fora[j * np + i], Dn = (i, j) => dentro[j * np + i];
    for (let j = 0; j < nz - 1; j++) for (let i = 0; i < np - 1; i++) { idx.push(F(i, j), F(i, j + 1), F(i + 1, j), F(i + 1, j), F(i, j + 1), F(i + 1, j + 1)); idx.push(Dn(i, j), Dn(i + 1, j), Dn(i, j + 1), Dn(i + 1, j), Dn(i + 1, j + 1), Dn(i, j + 1)); }
    /* bordas: começo e fim da seção (ao longo de z) e as duas pontas em z (ao longo da seção) */
    const quad = (a, b, c, d) => idx.push(a, b, c, a, c, d);
    for (let j = 0; j < nz - 1; j++) { quad(Dn(0, j), Dn(0, j + 1), F(0, j + 1), F(0, j)); quad(F(np - 1, j), F(np - 1, j + 1), Dn(np - 1, j + 1), Dn(np - 1, j)); }
    for (let i = 0; i < np - 1; i++) { quad(F(i, 0), F(i + 1, 0), Dn(i + 1, 0), Dn(i, 0)); quad(Dn(i, nz - 1), Dn(i + 1, nz - 1), F(i + 1, nz - 1), F(i, nz - 1)); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    const ng = g.toNonIndexed(); ng.computeVertexNormals(); g.dispose(); return ng;   /* normais por face: as bordas finas não "borram" com as peles */
  }
  /** [286ª] Paredes das células do policarbonato alveolar: lâminas finas entre as duas peles, ao longo da seção, a cada `passo` em z. */
  function celulas(T, sec, zs, ond, afast, e, passo) {
    const np = sec.p.length, z0 = zs[0], z1 = zs[zs.length - 1], pos = [];
    const pt = (i, z, d) => { const dd = ond.f(z) + afast + d; return [sec.p[i][0] + sec.n[i][0] * dd, sec.p[i][1] + sec.n[i][1] * dd, z]; };
    for (let z = z0 + passo; z < z1 - passo * 0.5; z += passo) for (let i = 0; i < np - 1; i++) { const a = pt(i, z, 0), b = pt(i + 1, z, 0), c = pt(i + 1, z, e), d = pt(i, z, e); pos.push(...a, ...b, ...c, ...a, ...c, ...d); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const uv = []; for (let i = 0; i < pos.length / 3; i++) uv.push(pos[i * 3], pos[i * 3 + 1]); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return g;
  }
  /** [286ª] Curvatura do arco (como a abóbada de berço): Bézier cúbica de pé a pé — 0 = arco cheio e "quadrado"; maior = mais fechado no topo. */
  function arcoBezier(T, W, H, a, N, bz) {
    const k = 4 / 3 * H, ax = Math.max(0, Math.min(0.95, a)) * W / 2;
    /* [289ª] curva livre da janela "✏️ Curva Bézier" (pontos normalizados: pés em (0,0) e (1,0); o ponto mais alto fica na altura H) */
    const bn = (() => { if (!bz || ![bz.x1, bz.y1, bz.x2, bz.y2].every((v) => Number.isFinite(+v))) return null; const c2 = (v, a0, b0) => Math.max(a0, Math.min(b0, +v)), q = { x1: c2(bz.x1, 0, 1), x2: c2(bz.x2, 0, 1), y1: c2(bz.y1, 0, 3), y2: c2(bz.y2, 0, 3) }; let pk = 0; for (let i = 0; i <= 64; i++) { const t = i / 64; pk = Math.max(pk, 3 * (1 - t) * (1 - t) * t * q.y1 + 3 * (1 - t) * t * t * q.y2); } return pk > 1e-3 ? { x1: q.x1, x2: q.x2, y1: q.y1 / pk, y2: q.y2 / pk } : null; })();
    const c = bn ? new T.CubicBezierCurve(new T.Vector2(-W / 2, 0), new T.Vector2(-W / 2 + bn.x1 * W, bn.y1 * H), new T.Vector2(-W / 2 + bn.x2 * W, bn.y2 * H), new T.Vector2(W / 2, 0))
      : new T.CubicBezierCurve(new T.Vector2(-W / 2, 0), new T.Vector2(-W / 2 + ax, k), new T.Vector2(W / 2 - ax, k), new T.Vector2(W / 2, 0));
    return c.getSpacedPoints(N).map((v) => [v.x, v.y]);
  }
  /** Varredura: perfil (w = deslocamento em z, h = deslocamento na normal da seção) ao longo do trecho [s0, s1] da seção, em meia-esquadria.
   *  Sólido fechado, faces planas (normais por face). */
  function varrer(T, sec, s0, s1, perfil, z) {
    /* recorta a polilinha da seção no trecho [s0, s1] (pontos novos interpolados, normal do trecho) */
    const P = [], N = [], S = sec.s, k = sec.p.length;
    const em = (s) => { let i = 0; while (i < k - 2 && S[i + 1] < s) i++; const f = Math.max(0, Math.min(1, (s - S[i]) / Math.max(1e-9, S[i + 1] - S[i]))); const a = sec.p[i], b = sec.p[i + 1], tx = b[0] - a[0], ty = b[1] - a[1], L = Math.hypot(tx, ty) || 1; const sg = (ty * sec.n[i][0] - tx * sec.n[i][1]) < 0 ? -1 : 1; return { p: [a[0] + tx * f, a[1] + ty * f], n: [sg * ty / L, -sg * tx / L] }; };   /* normal do trecho com o mesmo sentido (para fora) das da seção */
    const e0 = em(s0); P.push(e0.p); N.push(e0.n);
    for (let i = 0; i < k; i++) if (S[i] > s0 + 1e-6 && S[i] < s1 - 1e-6) { P.push(sec.p[i]); N.push(sec.n[i]); }
    const e1 = em(s1); P.push(e1.p); N.push(e1.n);
    let pf = perfil.slice(); let ar = 0; for (let i = 0; i < pf.length; i++) { const a = pf[i], b = pf[(i + 1) % pf.length]; ar += a[0] * b[1] - b[0] * a[1]; } if (ar < 0) pf = pf.reverse();
    const ponto = (i, q) => [P[i][0] + N[i][0] * q[1], P[i][1] + N[i][1] * q[1], z + q[0]];
    const pos = [], tri = (a, b, c) => pos.push(...a, ...b, ...c);
    const triF = (a, b, c, f) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; if (nx * f[0] + ny * f[1] + nz * f[2] >= 0) tri(a, b, c); else tri(a, c, b); };
    for (let i = 0; i < P.length - 1; i++) for (let j = 0; j < pf.length; j++) {
      const qa = pf[j], qb = pf[(j + 1) % pf.length], A = ponto(i, qa), B = ponto(i, qb), C = ponto(i + 1, qb), D = ponto(i + 1, qa);
      /* [285ª] "As nervuras estão com as faces invertidas (de um lado dá para ver através delas)": a ordem fixa (A, C, D) supunha um sentido
         da normal da seção que muda entre o fechamento lateral, a telha plana e o arco. Agora cada triângulo é conferido contra a direção
         "para fora" daquela face (normal da aresta do perfil levada para o 3D: w → z, h → normal da seção) e virado quando precisa. */
      const ow = qb[1] - qa[1], oh = -(qb[0] - qa[0]), Nm = [(N[i][0] + N[i + 1][0]) / 2, (N[i][1] + N[i + 1][1]) / 2], fora = [oh * Nm[0], oh * Nm[1], ow];
      triF(A, C, D, fora); triF(A, B, C, fora);
    }
    /* tampas nas duas pontas, cada triângulo virado para fora do trecho (−t no começo, +t no fim) */
    const tr = T.ShapeUtils.triangulateShape(pf.map((q) => new T.Vector2(q[0], q[1])), []);
    const tampa = (i, sx, sy) => tr.forEach(([a, b, c]) => {
      const A = ponto(i, pf[a]), B = ponto(i, pf[b]), C = ponto(i, pf[c]);
      const nx = (B[1] - A[1]) * (C[2] - A[2]) - (B[2] - A[2]) * (C[1] - A[1]), ny = (B[2] - A[2]) * (C[0] - A[0]) - (B[0] - A[0]) * (C[2] - A[2]);
      if (nx * sx + ny * sy >= 0) tri(A, B, C); else tri(A, C, B);
    });
    const t0 = [P[1][0] - P[0][0], P[1][1] - P[0][1]], n = P.length, t1 = [P[n - 1][0] - P[n - 2][0], P[n - 1][1] - P[n - 2][1]];
    tampa(0, -t0[0], -t0[1]); tampa(n - 1, t1[0], t1[1]);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    const uv = []; for (let i = 0; i < pos.length / 3; i++) uv.push(pos[i * 3 + 2], pos[i * 3 + 1]); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    return g;
  }
  /** Posições das nervuras ao longo do comprimento: a cada `vao` a partir da ponta de trás (−D/2) e na ponta da frente. */
  function posicoes(D, vao, n) {
    /* [285ª] "Deve ser possível controlar a quantidade de nervuras": n ≥ 2 = quantidade de nervuras verticais (contando as duas das pontas),
       igualmente espaçadas; 0/vazio = automático pela distância (vão) */
    const q = Math.round(+n || 0); if (q >= 2) { const out = []; for (let i = 0; i < q; i++) out.push(-D / 2 + D * i / (q - 1)); return out; }
    const v = Math.max(0.3, vao), out = []; for (let z = -D / 2; z < D / 2 - 0.05; z += v) out.push(z); out.push(D / 2); return out;
  }
  function arco(W, H, N) { const pts = []; for (let i = 0; i <= N; i++) { const t = Math.PI * i / N; pts.push([-Math.cos(t) * W / 2, Math.sin(t) * H]); } return pts; }   /* meia elipse de pé a pé */

  function construir(P, c, modelo) {
    const { K, T, W, H, D, obj, cor } = c, s = ctCfg(Object.assign({}, obj, { modelo })), mat = chapa(K, s, cor), est = s.estrutura !== false;
    const lp = !!(window.LowPoly && window.LowPoly.ativo);
    const fe = perfilMetal(K), al = perfilAluminio(K), LB = 0.04, AB = 0.03, FOLGA = 0.002;   /* nervuras de 40 × 30 mm; chapa 2 mm acima delas */
    const LH = 0.025, AH = 0.02;   /* nervura horizontal (e longarinas): 25 × 20 mm — mais fina que as verticais */
    const emZ = posicoes(D, s.vao, s.nNerv), vaos = []; for (let i = 0; i < emZ.length - 1; i++) vaos.push([emZ[i], emZ[i + 1]]);
    const ond = onda(s.perfil, vaos, lp);
    let sec, pano = null, apoios = false;
    if (modelo === 'lateral' || modelo === 'plana') {
      const inc = Math.max(0, Math.min(45, +s.inclinacao || 0)) * Math.PI / 180, queda = Math.min(H * 0.9, W * Math.tan(inc));
      /* [286ª] Curvatura do teto (0–0,95): o pano sobe em arco entre as duas beiradas (flecha = curvatura × 25 % do vão); 0/vazio = reto */
      const cv = Math.max(0, Math.min(0.95, +s.curvatura || 0)), nT = cv > 0 ? (lp ? 4 : 16) : 1;
      const teto = (x0, y0, x1, y1) => { const out = []; for (let i = 0; i <= nT; i++) { const t = i / nT; out.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + cv * 0.25 * Math.abs(x1 - x0) * 4 * t * (1 - t)]); } return out; };
      if (modelo === 'lateral') {
        /* pano vertical do lado de fora (+x) até o beiral; teto subindo para dentro (−x) — a água escorre para fora. A base fica 1 mm acima do
           chão (sem face coplanar com o piso). */
        const hb = Math.max(0.1, H - queda - AB / 2 - FOLGA - 2 * ond.A);
        sec = amostrar([[W / 2, 0.001], [W / 2, hb]].concat(teto(W / 2, hb, -W / 2, hb + queda).slice(1))); pano = [0.001, hb];
      } else sec = amostrar(teto(W / 2, AB / 2, -W / 2, AB / 2 + queda));
    } else {
      /* arco (domus / alveolar): 48 trechos (8 no Low poly) — a chapa e as nervuras usam os MESMOS pontos */
      const N = lp ? 8 : 48, Ha = Math.max(0.1, H - AB - FOLGA - 2 * ond.A - (+s.espessura || 0));
      const pts = s.bez ? arcoBezier(T, W, Ha, 0, N, s.bez) : s.curvatura != null && s.curvatura !== '' ? arcoBezier(T, W, Ha, +s.curvatura, N) : arco(W, Ha, N);   /* [289ª] s.bez: janela Bézier; [286ª] Curvatura (como a abóbada); vazia = meia elipse de sempre */
      sec = amostrar(pts.map(([x, y]) => [x, y + AB])); apoios = true;
      sec.n = sec.n.map(([nx, ny], i) => { const [x, y] = sec.p[i]; return nx * x + ny * (y - AB) >= 0 ? [nx, ny] : [-nx, -ny]; });
    }
    /* chapa(s): o vale da onda fica 2 mm acima das nervuras; no alveolar, duas peles (espessura da chapa) */
    const zs = ond.amostras().map((z) => Math.max(-D / 2 + 0.002, Math.min(D / 2 - 0.002, z))), base = AB / 2 + FOLGA + ond.A;
    /* [286ª] espessura da chapa (todas as chapas): placa fechada; no alveolar, + as paredes das células (a cada 11 mm; 33 mm no Low poly) */
    const esp = Math.max(0.0005, Math.min(0.05, +s.espessura || 0.0012));
    P.add(placa(T, sec, zs, ond, base, esp), mat, 0, 0, 0, { tinta: true });
    if (s.material === 'alveolar' && esp >= 0.003) P.add(celulas(T, sec, zs, ond, base, esp, lp ? 0.033 : 0.011), mat, 0, 0, 0, { tinta: true });
    /* [286ª] "Mesmo com a opção 'Estrutura (perfis)' desabilitada, deve ser possível colocar nervuras feitas no próprio material
       (policarbonato/fibra de vidro)." — sem estrutura e com "Nervuras no próprio material", as nervuras e longarinas saem na MESMA chapa
       translúcida (a cor e a opacidade dela). */
    const nervMat = !est && !!s.nervMaterial;
    if (!est && !nervMat) return;
    const mf = nervMat ? mat : (s.material === 'fibra' ? fe : al), Ltot = sec.s[sec.s.length - 1];
    /* nervuras verticais (transversais): nas pontas, metades de ENCAIXE — a ponta da frente (+z, a esquerda de quem olha de fora) tem a
       lingueta, que entra 1 cm na ranhura da ponta de trás (−z, a direita) da cobertura seguinte; juntas formam uma nervura inteira, com a
       emenda (1 mm) no meio. No meio do comprimento, nervuras inteiras. */
    const h2 = AB / 2, t = AB / 6, J = 0.0005, ocupa = [];
    emZ.forEach((z, k) => {
      let perfil, w0, w1;
      if (k === emZ.length - 1) {   /* macho */
        w0 = -LB / 2; w1 = -J; const wt = w1 + LB / 4;
        perfil = [[w0, -h2], [w1, -h2], [w1, -t], [wt, -t], [wt, t], [w1, t], [w1, h2], [w0, h2]];
      } else if (k === 0) {   /* fêmea (ranhura 1 mm maior que a lingueta) */
        w0 = J; w1 = LB / 2; const wg = J + LB / 4 + 0.001, tg = t + 0.001;
        perfil = [[w0, -h2], [w1, -h2], [w1, h2], [w0, h2], [w0, tg], [wg, tg], [wg, -tg], [w0, -tg]];
      } else { w0 = -LB / 2; w1 = LB / 2; perfil = [[w0, -h2], [w1, -h2], [w1, h2], [w0, h2]]; }
      ocupa.push([z + w0, z + w1]);
      P.add(varrer(T, sec, 0, Ltot, perfil, z), mf, 0, 0, 0);
    });
    /* longarinas (ao longo do comprimento), mais finas, rentes à chapa, em trechos de nervura a nervura (sem atravessar nenhuma — nenhuma face
       sobreposta): na base e na ponta de cima da seção e, no fechamento lateral, a NERVURA HORIZONTAL bem no meio do pano vertical */
    const faixas = [[0, LH], [Ltot - LH, Ltot]];
    if (pano) { const m = (pano[0] + pano[1]) / 2 - pano[0]; faixas.push([m - LH / 2, m + LH / 2]); }
    const perfLong = (za, zb) => [[za, h2 - AH], [zb, h2 - AH], [zb, h2], [za, h2]];
    for (let i = 0; i < ocupa.length - 1; i++) {
      const za = ocupa[i][1], zb = ocupa[i + 1][0]; if (zb - za < 0.01) continue;
      faixas.forEach(([s0, s1]) => P.add(varrer(T, sec, Math.max(0, s0), Math.min(Ltot, s1), perfLong(za, zb), 0), mf, 0, 0, 0));
    }
    /* calhas/apoios nos pés do arco (abaixo da seção: o topo encosta na base das nervuras, sem sobrepor) */
    if (apoios && !nervMat) [sec.p[0], sec.p[sec.p.length - 1]].forEach(([x, y]) => P.caixa(0.08, y - 0.002, D, x, y / 2, 0, mf, { semArred: true }));   /* de 1 mm acima da base a 1 mm abaixo das nervuras */
  }

  const W_ARCO = 2.61 + 2 * 0.012, H_ARCO = 0.85;
  registrar('cobertura-translucida', {
    rotulo: 'Cobertura translúcida (telha de fibra de vidro, domus, policarbonato)', padrao: 'lateral', semEmpilhar: true,
    modelos: {
      lateral: { rotulo: 'Fechamento lateral da passarela — telha de fibra de vidro em "L" (pano vertical + teto inclinado)', info: 'Quadro de perfis metálicos a cada vão; o teto sobe para dentro (a água escorre para fora)', w: 1.2, d: 3.72, h: 2.2, y0: 0, build: (P, c) => construir(P, c, 'lateral') },
      plana: { rotulo: 'Telha translúcida inclinada — um pano de fibra de vidro / poliéster sobre terças', w: 1.1, d: 3.72, h: 0.2, y0: 2.6, build: (P, c) => construir(P, c, 'plana') },
      domus: { rotulo: 'Domus corrugado em arco — claraboia de policarbonato, vão de 261 cm (encaixa como a abóbada de berço)', w: W_ARCO, d: 1.24, h: H_ARCO, y0: 2.6, build: (P, c) => construir(P, c, 'domus') },
      alveolar: { rotulo: 'Policarbonato alveolar em arco — vão de 261 cm, perfis de alumínio (encaixa como a cúpula de fechamento)', w: W_ARCO, d: 1.24, h: H_ARCO, y0: 2.6, build: (P, c) => construir(P, c, 'alveolar') },
    },
    painelExtra: (obj) => {
      const s = ctCfg(obj), m = obj.modelo || 'lateral', sel = (id, mapa, v, tit) => '<label class="map-panel-field" title="' + tit + '"><span>' + id[1] + '</span><select id="' + id[0] + '">' + Object.keys(mapa).map((k) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + (mapa[k].rot || mapa[k]) + '</option>').join('') + '</select></label>';
      const campo = (rot, id, val, ex, tit) => '<label class="map-panel-field" title="' + (tit || '') + '"><span>' + rot + '</span><input type="number" step="any" id="' + id + '" value="' + val + '"' + (ex || '') + '></label>';
      return '<div class="map-panel-section"><div class="map-panel-section-title">▤ Cobertura translúcida</div>'
        + sel(['ct-mat', 'Material'], MATERIAIS, s.material, 'Fibra de vidro / poliéster: telha translúcida reforçada (a das fotos, cor de âmbar). Policarbonato compacto: chapa incolor ou colorida. Alveolar: duas peles com células entre elas.')
        + (s.material === 'alveolar' ? '' : sel(['ct-perfil', 'Perfil da telha'], PERFIS, s.perfil, 'Forma da onda ao longo do comprimento'))
        /* [286ª] espessura da chapa em todos os materiais (a placa tem bordas: a espessura aparece de lado) */
        + campo('Espessura da chapa (mm)', 'ct-esp', +((+s.espessura || 0.0012) * 1000).toFixed(2), ' min="0.5" max="50" step="0.1"', s.material === 'alveolar' ? 'Policarbonato alveolar: 6, 8, 10 ou 16 mm (com as paredes das células entre as duas peles)' : s.material === 'policarbonato' ? 'Policarbonato compacto: 2 a 6 mm' : 'Telha de fibra de vidro / poliéster: 0,8 a 1,5 mm')
        + (m === 'domus' || m === 'alveolar'
          ? '<label class="map-panel-field" title="Como a abóbada de berço: 0 = arco cheio e &quot;quadrado&quot;; maior = arco mais fechado no topo. ↺ = meia elipse (a forma de sempre)"><span>Curvatura (0–0,95)</span><span style="display:flex;gap:6px;align-items:center;flex:1"><input type="range" min="0" max="0.95" step="0.01" id="ct-curv-r" value="' + (s.curvatura != null && s.curvatura !== '' ? s.curvatura : 0.55) + '" style="flex:1"' + (s.curvatura != null && s.curvatura !== '' ? '' : ' data-elipse="1"') + '><button type="button" class="btn sm secondary" id="ct-curv-0" title="Meia elipse (forma de sempre)">↺</button></span></label>'
            + (s.bez ? '<div style="font-size:11px;opacity:.7;margin:-4px 0 4px">Agora: a curva da janela Bézier (↺ ao lado do botão volta à barra).</div>' : s.curvatura != null && s.curvatura !== '' ? '' : '<div style="font-size:11px;opacity:.7;margin:-4px 0 4px">Agora: meia elipse — mexa na barra para usar a curva Bézier (como a abóbada).</div>')
            + '<div style="display:flex;gap:6px;margin:2px 0 6px"><button type="button" class="btn sm secondary" id="ct-bez" style="flex:1" title="[289ª] Janela com os pontos de controle da curva Bézier do arco: controle mais detalhado da curvatura">✏️ Curva Bézier do arco…</button>' + (s.bez ? '<button type="button" class="btn sm secondary" id="ct-bez-0" title="Volta à barra Curvatura">↺</button>' : '') + '</div>'
          : '<label class="map-panel-field" title="Curva do teto entre as duas beiradas: 0 = reto; maior = mais abaulado (flecha até 24 % do vão)"><span>Curvatura do teto (0–0,95)</span><input type="range" min="0" max="0.95" step="0.01" id="ct-curv-r" value="' + (+s.curvatura || 0) + '"></label>')
        + (() => { const pers = corPersonalizada(obj), v = pers ? 'personalizado' : s.cor, op = Object.assign({}, CORES, { personalizado: { rot: 'Personalizado' + (pers ? ' (' + obj.cor.slice(0, 7) + ')' : ' (a cor do Preenchimento)') } });
          return sel(['ct-cor', 'Cor'], op, v, 'Cor da chapa (a luz atravessa). "Personalizado" usa a cor do campo Preenchimento — escolher uma cor do Preenchimento muda para Personalizado sozinho'); })()
        + '<label class="map-panel-field" title="0 = transparente, 1 = opaca (contínuo até 1)"><span>Opacidade (0–1)</span><div style="display:flex;gap:6px;align-items:center"><input type="range" id="ct-op-r" min="0.08" max="1" step="0.01" value="' + s.opacidade + '" style="flex:1"><input type="number" step="0.01" id="ct-op" value="' + s.opacidade + '" min="0.08" max="1" style="width:70px"></div></label>'
        + ((m === 'lateral' || m === 'plana') ? campo('Inclinação do teto (graus)', 'ct-inc', s.inclinacao, ' min="0" max="45" step="1"', 'Caimento do teto; no fechamento lateral, ele sobe para dentro (a água escorre para fora)') : '')
        + campo('Quantidade de nervuras verticais (0 = automático)', 'ct-nn', Math.round(+s.nNerv || 0), ' min="0" max="200" step="1"', '0 = pela distância abaixo. 2 ou mais = essa quantidade, igualmente espaçadas, contando as duas das pontas (que são de encaixe)')
        + campo('Distância entre as nervuras verticais (cm)', 'ct-vao', +(s.vao * 100).toFixed(1), ' min="30" max="400" step="1"', 'Padrão: 124 cm, a profundidade da abóbada de berço — abóbadas no meio da passarela e coberturas nas laterais ficam alinhadas. As nervuras das pontas são de encaixe: a lingueta da ponta da frente (esquerda, vista de fora) entra na ranhura da ponta de trás (direita) da cobertura seguinte.')
        + '<label class="map-panel-field" title="Quadro de perfis (aço pintado na fibra; alumínio no policarbonato)"><input type="checkbox" id="ct-est"' + (s.estrutura !== false ? ' checked' : '') + '> Estrutura (perfis)</label>'
        + '<label class="map-panel-field" title="Sem a estrutura de perfis, as nervuras (verticais e longarinas) podem ser feitas no PRÓPRIO material da chapa (policarbonato / fibra de vidro, com a mesma cor e opacidade)"' + (s.estrutura !== false ? ' style="opacity:.45" data-esmaecido="1"' : '') + '><input type="checkbox" id="ct-nervmat"' + (s.nervMaterial ? ' checked' : '') + (s.estrutura !== false ? ' disabled' : '') + '> Nervuras no próprio material' + (s.estrutura !== false ? ' (desligue a Estrutura)' : '') + '</label>'
        + '<div style="font-size:11px;opacity:.75">Os arcos (domus e alveolar) têm o vão da abóbada de berço e da cúpula de fechamento: encaixe-os na mesma altura, um atrás do outro.</div></div>';
    },
    wireExtra: (panel, obj, ctx, salvar) => {
      /* [286ª] grava junto de qual modelo veio a configuração (ver ctCfg: trocando de modelo, material/perfil/espessura voltam aos do modelo) */
      const atual = () => { const c = ctCfg(obj), sv = Object.assign({}, (obj && obj.cobertura) || {}); if (sv._modelo && sv._modelo !== (obj.modelo || 'lateral')) { ['material', 'perfil', 'espessura', 'espAlveolar', 'curvatura', 'bez'].forEach((k) => delete sv[k]); } void c; return sv; };
      const up = (p, ex) => salvar(Object.assign({ cobertura: Object.assign(atual(), p, { _modelo: obj.modelo || 'lateral' }) }, ex || {}));
      const ligar = (id, fn, ev) => panel.querySelector('#' + id)?.addEventListener(ev || 'change', (e) => fn(e.target));
      ligar('ct-mat', (e) => { up(Object.assign({ material: e.value, espessura: null }, e.value === 'alveolar' ? { perfil: 'lisa' } : {})); reabrir(panel, obj, ctx); });   /* [286ª] espessura volta à do material novo */
      ligar('ct-perfil', (e) => up({ perfil: e.value }));
      ligar('ct-cor', (e) => {
        /* [286ª] cor da lista → o Preenchimento volta à cor do catálogo (deixa de ser personalizado); Personalizado → a cor atual vira a do Preenchimento */
        if (e.value === 'personalizado') { const c = CORES[ctCfg(obj).cor] || CORES.ambar; if (!corPersonalizada(obj)) { up({}, { cor: '#' + c.c.toString(16).padStart(6, '0') }); reabrir(panel, obj, ctx); } return; }
        up({ cor: e.value }, corPersonalizada(obj) ? { cor: COR_CATALOGO } : null); reabrir(panel, obj, ctx);
      });
      ligar('ct-nervmat', (e) => up({ nervMaterial: e.checked }));
      panel.querySelector('#ct-curv-0')?.addEventListener('click', () => { up({ curvatura: null, bez: null }); reabrir(panel, obj, ctx); });
      /* [289ª] janela Bézier do arco (domus / alveolar) */
      panel.querySelector('#ct-bez')?.addEventListener('click', () => { const BE = window.BezierEditor289; if (!BE) return; const c0 = ctCfg(obj), a = c0.curvatura != null && c0.curvatura !== '' ? +c0.curvatura : 0.55; BE.abrir({ titulo: 'Curva Bézier do arco (cobertura)', valor: c0.bez, padrao: { x1: a / 2, y1: 4 / 3, x2: 1 - a / 2, y2: 4 / 3 }, rotulos: { base: 'beiradas do arco', topo: 'altura do arco' }, aoMudar: (v) => up({ bez: v }), aoFechar: () => reabrir(panel, obj, ctx) }); });
      panel.querySelector('#ct-bez-0')?.addEventListener('click', () => { up({ bez: null }); reabrir(panel, obj, ctx); });
      ['input', 'change'].forEach((ev) => ligar('ct-curv-r', (e) => up({ curvatura: Math.max(0, Math.min(0.95, parseFloat(e.value) || 0)) }), ev));
      ligar('ct-est', (e) => { up({ estrutura: e.checked }); reabrir(panel, obj, ctx); });   /* [286ª] reabre: "Nervuras no próprio material" habilita */
      const n = (id, fn) => ['input', 'change'].forEach((ev) => ligar(id, (e) => { const v = parseFloat(e.value); if (Number.isFinite(v)) fn(v); }, ev));   /* segurar a setinha já atualiza o 3D */
      n('ct-op', (v) => { const r = panel.querySelector('#ct-op-r'); if (r) r.value = v; up({ opacidade: Math.max(0.08, Math.min(1, v)) }); });
      n('ct-op-r', (v) => { const c = panel.querySelector('#ct-op'); if (c) c.value = v; up({ opacidade: Math.max(0.08, Math.min(1, v)) }); });   /* [285ª] */
      n('ct-nn', (v) => up({ nNerv: Math.max(0, Math.min(200, Math.round(v))) }));
      n('ct-inc', (v) => up({ inclinacao: Math.max(0, Math.min(45, v)) }));
      n('ct-vao', (v) => up({ vao: Math.max(0.3, v / 100) }));
      n('ct-esp', (v) => up({ espessura: Math.max(0.0005, Math.min(0.05, v / 1000)) }));   /* [286ª] todas as chapas (antes só o alveolar, espAlveolar) */
    },
  });
  /** [286ª] reabre a janela (mesmo scroll) depois de uma escolha que muda os campos mostrados */
  const reabrir = (panel, obj, ctx) => setTimeout(() => {
    if (!panel.isConnected || !ctx || typeof ctx._openObjectPanel !== 'function') return; const st = panel.scrollTop;
    const vivo = ((ctx._map && ctx._map.objects) || []).find((o) => o.id === obj.id) || obj;
    Promise.resolve(ctx._openObjectPanel(vivo, ctx._engine ? { modoVer3D: true } : undefined)).then((p) => { if (p) p.scrollTop = st; }).catch(() => {});
  }, 0);
  const ICONE = '<path d="M20 20V8L4 5v3"/><path d="M20 8L4 5" stroke-dasharray="2 1.5"/><path d="M20 20v-12M14 19V7M8 18V6" opacity=".45"/>';
  const def = window.ObjDet.REG['cobertura-translucida'], m0 = def.modelos[def.padrao];
  if (window.InfraTipos && InfraTipos.registrar && !(InfraTipos.tipos && InfraTipos.tipos['cobertura-translucida'])) InfraTipos.registrar('cobertura-translucida', { rotulo: def.rotulo, categoria: 'estrutura', especial: false, perfil: { w: m0.w, d: m0.d, h: m0.h, y0: m0.y0 || 0, color: 0xd27a2c }, icone: ICONE, build: () => true });
  if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir('cobertura-translucida', 'estrutura');
  registrar('cobertura-translucida', def);
  window.ODCoberturaTranslucida = { ctCfg, CORES, MATERIAIS, PERFIS, chapa, placa, celulas, arcoBezier, corPersonalizada };
})();
