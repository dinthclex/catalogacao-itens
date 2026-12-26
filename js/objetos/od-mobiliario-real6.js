/* =====================================================================================================================
 * js/objetos/od-mobiliario-real6.js — [264ª rodada, 20/10/2026] MOBILIÁRIO REAL — 6º LOTE (medidas do usuário + fotos do laboratório).
 *
 *   Mesa 25 ("mesa 6")  mesa de laboratório de madeira: tampo 200 × 99 cm (espessura estimada pela foto: 3,5 cm), topo a 78 cm; pernas de
 *                       6,3 × 6,3 cm com 82,7 cm (lado curto) e 181,5 cm (lado comprido) de vão livre entre elas; aba de 13,2 cm × 2,5 cm
 *                       logo abaixo do tampo, recuada 0,5 cm em relação à face das pernas.
 *   Mesa 26 ("mesa 7")  tampo 120 × 80 × 3 cm, topo a 79 cm; pernas de 6,5 × 6,5 cm com 50,8 e 90,7 cm de vão livre; aba de 15 × 2,5 cm
 *                       (madeira clara, como na foto), recuada 0,5 cm.
 *       As duas: "É possível instalar tomadas elétricas nesta mesa, as fiações ficam por baixo." → caixas de tomada de sobrepor (2P+T,
 *       NBR 14136) presas na face de fora da aba, em quantas quiser em cada lado (painel: frente, trás, esquerda, direita); os fios
 *       (fase vermelha, neutro branco, terra verde-amarelo) correm grampeados por dentro da aba até uma caixa de passagem sob o tampo, de onde
 *       desce o cabo de força (PP preto) pela perna de trás com o plugue. No simulador de PC a mesa é uma RÉGUA (PCSim.registrarRegua): o cabo
 *       de força vai numa tomada de parede e as tomadas da mesa alimentam PCs, monitores etc. (botão do painel liga/desliga o circuito).
 *   Banco de madeira ("banco 1")  assento 30,7 × 29,8 × 2,3 cm com cantos de raio 2,5 cm e a quina de cima boleada nos 4 lados; aba de 7,7 cm
 *                       logo abaixo do assento; pernas de 3,3 × 3,3 cm que abrem ao descer (26,2 × 26,4 cm de fora a fora em cima, 34,5 × 36
 *                       embaixo); travessas de 4 × 2 cm — frente/trás com o topo a 14,4 cm e laterais com o topo a 19,3 cm. Altura do assento
 *                       estimada pela foto (58 cm; ajustável pela Altura).
 *   Cadeira longarina ("cadeira 4")  assento e encosto estofados em tecido azul com BLINDAGEM de polipropileno preto (embaixo do assento e
 *                       atrás do encosto), encosto em "escudo" sextavado (lados retos em cima, chanfrados embaixo), lâmina de aço do assento ao
 *                       encosto, viga retangular de aço 6 × 4 cm e pés em "T" com sapatas — 1 lugar (individual) ou vários lugares na mesma viga
 *                       (painel "Lugares juntos"). Medidas de referência (termo de referência de longarina de 3 lugares, Câmara de Porto Alegre):
 *                       assento 48 × 45,5 cm, encosto 45 × 45 cm, viga 60 × 40 mm, pés de tubo oblongo 29 × 58 mm, lâmina de aço de 6,35 mm.
 *   Pia de inox de canto  tampo de inox 96 × 55,3 cm (até as paredes: a pia fica num canto), cuba, frontão nas duas paredes e torneira de mesa;
 *                       apoiada numa PAREDE de alvenaria à esquerda (10,5 cm de espessura × 51,8 cm de profundidade) e na parede do canto
 *                       à direita (requadro de 4,5 cm); duas portas de madeira pintada que abrem (E ou duplo clique) e mostram o sifão
 *                       SANFONADO; elevação de concreto no chão (base de 6 cm). A altura do tampo veio repetida no pedido (51,8 cm, a mesma
 *                       medida da profundidade da parede) e nas fotos o tampo fica acima da Mesa 26 (79 cm): o padrão é 86 cm — ajuste pela
 *                       Altura se a medida for outra.
 * Convenções do ObjDet: frente = +z local (quem usa), base em y = 0, x = largura, z = profundidade; esticando, as peças acompanham.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, REG = OD.REG;
  /** escala (medidas do modelo → medidas do objeto) e caixa por limites */
  function mk(P, c, w0, h0, d0) {
    const sx = c.W / w0, sy = c.H / h0, sz = c.D / d0;
    const box = (x0, x1, y0, y1, z0, z1, mat, o) => { const w = Math.abs(x1 - x0) * sx, h = Math.abs(y1 - y0) * sy, d = Math.abs(z1 - z0) * sz; if (!(w > 1e-4 && h > 1e-4 && d > 1e-4)) return; P.caixa(w, h, d, (x0 + x1) / 2 * sx, (y0 + y1) / 2 * sy, (z0 + z1) / 2 * sz, mat, Object.assign({ semArred: true }, o || {})); };
    return { box, sx, sy, sz };
  }
  /** Retângulo de cantos arredondados (Shape no plano XY, centrado) */
  function retArredShape(T, w, h, r, cx, cy) {
    const s = new T.Shape(), x0 = (cx || 0) - w / 2, x1 = (cx || 0) + w / 2, y0 = (cy || 0) - h / 2, y1 = (cy || 0) + h / 2, R = Math.max(0.0005, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4));
    s.moveTo(x0 + R, y0); s.lineTo(x1 - R, y0); s.quadraticCurveTo(x1, y0, x1, y0 + R); s.lineTo(x1, y1 - R); s.quadraticCurveTo(x1, y1, x1 - R, y1); s.lineTo(x0 + R, y1); s.quadraticCurveTo(x0, y1, x0, y1 - R); s.lineTo(x0, y0 + R); s.quadraticCurveTo(x0, y0, x0 + R, y0);
    return s;
  }
  /** Polígono [[x,y]…] com cada canto arredondado (raios[i]) → Shape */
  function poligonoArred(T, pts, raios) {
    const s = new T.Shape(), n = pts.length;
    pts.forEach((p, i) => {
      const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], la = Math.hypot(p[0] - a[0], p[1] - a[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]), rr = Math.min(raios[i] || 0.001, la / 2.2, lb / 2.2);
      const A = [p[0] + (a[0] - p[0]) / la * rr, p[1] + (a[1] - p[1]) / la * rr], B = [p[0] + (b[0] - p[0]) / lb * rr, p[1] + (b[1] - p[1]) / lb * rr];
      if (i === 0) s.moveTo(A[0], A[1]); else s.lineTo(A[0], A[1]); s.quadraticCurveTo(p[0], p[1], B[0], B[1]);
    });
    s.closePath(); return s;
  }
  /** Prisma de 8 cantos (perna inclinada): base [[x,z]×4] em y0 e topo [[x,z]×4] em y1, mesma ordem (anti-horário vista de cima) */
  function prisma8(T, b, t, y0, y1) {
    const V = [], UV = [], idx = [], q = (a, bb, c, d) => { const i = V.length / 3; [a, bb, c, d].forEach((p) => V.push(p[0], p[1], p[2])); UV.push(0, 0, 0.15, 0, 0.15, 1, 0, 1); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
    const B = b.map((p) => [p[0], y0, p[1]]), Tp = t.map((p) => [p[0], y1, p[1]]);
    for (let k = 0; k < 4; k++) { const k1 = (k + 1) % 4; q(B[k], B[k1], Tp[k1], Tp[k]); }
    q(Tp[0], Tp[1], Tp[2], Tp[3]); q(B[3], B[2], B[1], B[0]);
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setIndex(idx); g.computeVertexNormals();
    /* confere o sentido (a normal da face de cima tem de apontar para cima) */
    const n = g.attributes.normal; if (n.getY(16) < 0) { for (let i = 0; i < idx.length; i += 3) { const x = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = x; } g.setIndex(idx); g.computeVertexNormals(); }
    return g;
  }
  /** Placa extrudada de cantos boleados só em cima: Shape (plano XZ, z = −y do Shape) com espessura e e boleado b na quina de cima */
  function placaBoleada(T, shape, e, b, curva) {
    const g = new T.ExtrudeGeometry(shape, { depth: Math.max(0.001, e - b), bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 4, curveSegments: curva || 10 });
    g.rotateX(-Math.PI / 2);   /* extrusão (z) vira altura (y): −b … e (o boleado de baixo fica abaixo de 0) */
    const p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) < 0) p.setY(i, 0);   /* corta o boleado de baixo: fundo reto */
    p.needsUpdate = true; g.computeVertexNormals(); return g;
  }
  const MAD_TAMPO = 0x7a3a1f, MAD_PERNA = 0x3d1f14, MAD_CLARA = 0xc8a06a, MAD_BANCO = 0x4a2318;

  // ═══════════════════════════════ TOMADAS NA ABA DA MESA ═══════════════════════════════
  const TOM_PAD = { real_mesa25: { frente: 3, tras: 0, esq: 0, dir: 1 }, real_mesa26: { frente: 2, tras: 0, esq: 0, dir: 1 } };
  const tomCfg = (o, mod) => Object.assign({ frente: 0, tras: 0, esq: 0, dir: 0, ligada: true, tipo: 'propria' }, TOM_PAD[mod] || {}, (o && o.tomadasMesa) || {});
  /* [265ª] "deve ser possível colocar as tomadas que já tem no app": tipo = 'propria' (caixas desenhadas pela mesa) ou um tipo de tomada do
     app (js/eletrica/el-dispositivos.js) — a mesa cria e mantém esses objetos na aba (kitDono/kitPapel 'tomadaMesa'), em instalação aparente
     (caixa de sobrepor), sem procurar parede (semParede); a energia deles vem do cabo de força da mesa (PCSim.tomadaEnergizada). */
  const TIPOS_APP = [['tomada', 'Tomada 2P+T 10 A (do app)'], ['tomada-20a', 'Tomada 2P+T 20 A (do app)'], ['tomada-dupla', 'Tomada dupla 10 A (do app, 4×2)'], ['tomada-tripla', 'Tomada tripla 10 A (do app, 4×2)'], ['tomada-4x4', 'Tomadas 4×4 (do app)']];
  const usaApp = (cfg) => !!(cfg && cfg.tipo && cfg.tipo !== 'propria');
  /** Posições das caixas de tomada (coordenadas do modelo): na face de fora da aba, igualmente espaçadas entre as pernas.
   *  g = { W2, D2, xA (face de fora da aba no lado comprido, |x|), zA (|z| da face da aba nos lados curtos), yA0, yA1 (aba), leg } */
  function caixasTomada(cfg, g) {
    const out = [], lado = (nome, n, comp, fixo, eixo, sinal) => {
      const L = comp - 0.16; for (let i = 0; i < n; i++) { const u = n === 1 ? 0 : -L / 2 + L * i / (n - 1); out.push({ lado: nome, eixo, sinal, x: eixo === 'z' ? u : sinal * fixo, z: eixo === 'z' ? sinal * fixo : u, y: (g.yA0 + g.yA1) / 2 }); }
    };
    lado('frente', Math.max(0, Math.min(8, cfg.frente | 0)), 2 * g.xA - 2 * g.leg, g.zA, 'z', 1);
    lado('tras', Math.max(0, Math.min(8, cfg.tras | 0)), 2 * g.xA - 2 * g.leg, g.zA, 'z', -1);
    lado('esq', Math.max(0, Math.min(4, cfg.esq | 0)), 2 * g.zA - 2 * g.leg, g.xA, 'x', -1);
    lado('dir', Math.max(0, Math.min(4, cfg.dir | 0)), 2 * g.zA - 2 * g.leg, g.xA, 'x', 1);
    return out;
  }
  function desenharTomadas(P, c, M, g, mod) {
    const { K, T, obj } = c, cfg = tomCfg(obj, mod), cx = caixasTomada(cfg, g); if (!cx.length) return;
    const caixa = K.plastico(0xd9dbd6, 0.6), face = K.plastico(0xeeeeea, 0.45), furo = K.plastico(0x1b1b1b, 0.8), fase = K.plastico(0xc0262d, 0.6), neutro = K.plastico(0xf1f1ee, 0.6), terra = K.plastico(0x2f8a3a, 0.6), pp = K.borracha(0x151515), grampo = K.plastico(0xf5f5f2, 0.5);
    const S = 0.078, E = 0.042, dentro = 0.025 + 0.002;   /* caixa de sobrepor 7,8 × 7,8 × 4,2 cm; fios a 2 mm da face de dentro da aba */
    const yF = g.yA1 - 0.03;   /* altura dos fios por dentro da aba */
    const pontos = [];
    cx.forEach((t) => {
      /* caixa encostada na face de fora da aba; n = normal para fora */
      const nx = t.eixo === 'x' ? t.sinal : 0, nz = t.eixo === 'z' ? t.sinal : 0, cxp = t.x + nx * E / 2, czp = t.z + nz * E / 2;
      pontos.push({ x: t.x - nx * (dentro + 0.0025), z: t.z - nz * (dentro + 0.0025), t });   /* furo na aba por onde os fios passam para dentro */
      if (usaApp(cfg)) return;   /* [265ª] a tomada é um objeto do app (desenhado por ele); aqui só a fiação */
      M.box(cxp - (nx ? E / 2 : S / 2), cxp + (nx ? E / 2 : S / 2), t.y - S / 2, t.y + S / 2, czp - (nz ? E / 2 : S / 2), czp + (nz ? E / 2 : S / 2), caixa, { r: 0.006, semArred: false });
      /* espelho redondo rebaixado (NBR 14136) com 3 furos */
      const fx = t.x + nx * (E + 0.0006), fz = t.z + nz * (E + 0.0006), rot = nx ? { rz: Math.PI / 2 } : { rx: Math.PI / 2 };
      P.cil(0.021 * M.sx, 0.021 * M.sx, 0.0024, fx * M.sx, t.y * M.sy, fz * M.sz, face, Object.assign({ seg: 24 }, rot));
      const furoEm = (du, dv) => { const px = t.x + nx * (E + 0.0019) + (nz ? du : 0), pz = t.z + nz * (E + 0.0019) + (nx ? du : 0); P.cil(0.0024, 0.0024, 0.0012, px * M.sx, (t.y + dv) * M.sy, pz * M.sz, furo, Object.assign({ seg: 10 }, rot)); };
      furoEm(-0.0095, 0.002); furoEm(0.0095, 0.002); furoEm(0, -0.009);
    });
    /* caixa de passagem sob o tampo, no canto de trás da direita (+x, −z) */
    const jx = g.xA - g.leg - 0.09, jz = -(g.zA - g.leg - 0.09), yJ = g.yT - g.e - 0.025;
    M.box(jx - 0.05, jx + 0.05, yJ - 0.025, yJ + 0.025, jz - 0.05, jz + 0.05, caixa, { r: 0.004, semArred: false });
    /* fios: de cada caixa, por dentro da aba (grampeados) até a esquina, depois sob o tampo até a caixa de passagem */
    const cabo = (pts, mat, r) => P.tubo(pts.map((p) => [p[0] * M.sx, p[1] * M.sy, p[2] * M.sz]), r || 0.0022, mat, { cabo: 1, curvo: false, seg: 6 });
    pontos.forEach((p, i) => {
      const t = p.t, dy = [0, 0.006, -0.006], cores = [fase, neutro, terra];
      cores.forEach((cor, k) => {
        const y = yF + dy[k], dk = k * 0.006 - 0.006;
        const pts = [[t.x, t.y + dy[k] * 0.5, t.z], [p.x, t.y + dy[k] * 0.5, p.z], [p.x, y, p.z]];
        /* corre pela aba até a esquina de trás do lado dela e então sob o tampo, em diagonal, até a caixa de passagem */
        if (t.eixo === 'z') { const zz = p.z + dk * -t.sinal; pts.push([p.x, y, zz], [jx, y, zz], [jx, yJ, jz + t.sinal * 0.05]); }
        else { const xx = p.x + dk * -t.sinal; pts.push([xx, y, p.z], [xx, y, jz], [jx + (xx > jx ? 0.05 : -0.05), yJ, jz]); }
        cabo(pts, cor);
      });
      /* grampos (fixa-fios) a cada ~25 cm ao longo do caminho por dentro da aba */
      const L = t.eixo === 'z' ? Math.abs(jx - p.x) : Math.abs(jz - p.z), n = Math.floor(L / 0.25);
      for (let k = 1; k <= n; k++) {
        const f = k / (n + 1); if (t.eixo === 'z') { const x = p.x + (jx - p.x) * f; M.box(x - 0.004, x + 0.004, yF - 0.011, yF + 0.011, p.z - t.sinal * 0.009 - 0.002, p.z - t.sinal * 0.009 + 0.002, grampo); }
        else { const z = p.z + (jz - p.z) * f; M.box(p.x - t.sinal * 0.009 - 0.002, p.x - t.sinal * 0.009 + 0.002, yF - 0.011, yF + 0.011, z - 0.004, z + 0.004, grampo); }
      }
      void i;
    });
    /* cabo de força (PP preto): da caixa de passagem até a perna de trás da direita e descendo por ela até o chão, com o plugue */
    const px = g.xA - g.leg / 2, pz = -(g.zA - g.leg) + 0.012;
    /* [369ª] plugue no padrão escolhido (antigo/NBR 14136/Schuko/IEC 60309), gancho na perna e cabo enrolado: js/objetos/placas-tomadas-369.js */
    if (window.Plugue369 && Plugue369.caboMesa) { try { Plugue369.caboMesa(P, c, M, g, jx, yJ, jz, cabo, pp); return; } catch (e) { console.warn('[369] plugue da mesa', e); } }
    cabo([[jx, yJ - 0.02, jz], [px - g.leg / 2 - 0.008, yJ - 0.02, pz], [px - g.leg / 2 - 0.008, 0.08, pz], [px - g.leg / 2 - 0.05, 0.012, pz - 0.06], [px - g.leg / 2 - 0.12, 0.012, pz - 0.12]], pp, 0.004);
    M.box(px - g.leg / 2 - 0.15, px - g.leg / 2 - 0.12, 0.002, 0.03, pz - 0.135, pz - 0.105, pp, { r: 0.004, semArred: false });
  }
  /** portas para o simulador de PC (régua): entrada = plugue no chão; saídas = tomadas das caixas */
  function portasMesa(o) {
    const mod = OD.modeloDe(o), m = REG.mesa && REG.mesa.modelos[mod]; if (!m || !m.geoTomadas) return [];
    const g = m.geoTomadas, sx = (+o.largura || m.w) / m.w, sy = (+o.altura || m.h) / m.h, sz = (+o.profundidade || m.d) / m.d, out = [];
    const px = g.xA - g.leg, pz = -(g.zA - g.leg) + 0.012;
    out.push({ id: 'ac', tipo: 'ac', rotulo: 'Cabo de força da mesa (plugue no chão)', local: [(px - 0.135) * sx, 0.016 * sy, (pz - 0.12) * sz], normal: [-1, 0, 0], ativa: true });
    if (usaApp(tomCfg(o, mod))) return out;   /* [265ª] as saídas são as tomadas do app presas na aba */
    caixasTomada(tomCfg(o, mod), g).forEach((t, i) => out.push({ id: 't' + i, tipo: 'ac', saida: true, rotulo: 'Tomada da mesa ' + (i + 1) + ' (' + ({ frente: 'frente', tras: 'trás', esq: 'esquerda', dir: 'direita' })[t.lado] + ')', local: [(t.x + (t.eixo === 'x' ? t.sinal * 0.044 : 0)) * sx, t.y * sy, (t.z + (t.eixo === 'z' ? t.sinal * 0.044 : 0)) * sz], normal: [t.eixo === 'x' ? t.sinal : 0, 0, t.eixo === 'z' ? t.sinal : 0], ativa: true }));
    return out;
  }
  const ehMesaTomadas = (o) => !!(o && o.tipo === 'mesa' && TOM_PAD[OD.modeloDe(o)]);
  function registrarRegua() {
    const PC = window.PCSim; if (!PC || !PC.registrarRegua) return false; if (registrarRegua.feito) return true; registrarRegua.feito = true;
    PC.registrarRegua({ eh: ehMesaTomadas, portas: portasMesa, ligada: (o) => tomCfg(o, OD.modeloDe(o)).ligada !== false });
    return true;
  }
  if (!registrarRegua()) { const t = setInterval(() => { if (registrarRegua()) clearInterval(t); }, 400); setTimeout(() => clearInterval(t), 20000); }

  // ─────────────────────────── [265ª] tomadas do app presas na aba (objetos companheiros) ───────────────────────────
  const r4 = (v) => Math.round(v * 10000) / 10000;
  /** poses (mundo) das tomadas do app de uma mesa: { x, y, angulo, altura } */
  function posesApp(o) {
    const mod = OD.modeloDe(o), m = REG.mesa && REG.mesa.modelos[mod]; if (!m || !m.geoTomadas) return [];
    const g = m.geoTomadas, sx = (+o.largura || m.w) / m.w, sy = (+o.altura || m.h) / m.h, sz = (+o.profundidade || m.d) / m.d;
    const r = window.objAnguloToRotY ? objAnguloToRotY(o.angulo || 0) : -(o.angulo || 0), c = Math.cos(r), sn = Math.sin(r);
    return caixasTomada(tomCfg(o, mod), g).map((t) => {
      const lx = t.x * sx, lz = t.z * sz, nx = t.eixo === 'x' ? t.sinal : 0, nz = t.eixo === 'z' ? t.sinal : 0;
      const wx = nx * c + nz * sn, wz = -nx * sn + nz * c, rt = Math.atan2(wx, wz);
      return { x: r4(o.x + lx * c + lz * sn), y: r4(o.y - lx * sn + lz * c), angulo: r4(-rt), altura: r4(t.y * sy + (+o.elevacao || 0)) };
    });
  }
  function removerMalha(E, q) { if (!E || !q) return; const b = E._buildOneObjectMesh; E._buildOneObjectMesh = function () { /* só remove */ }; try { E.rebuildObjectIncremental(q); } catch (e) { /* ignora */ } finally { if (Object.prototype.hasOwnProperty.call(E, '_buildOneObjectMesh')) delete E._buildOneObjectMesh; if (E._buildOneObjectMesh !== b) E._buildOneObjectMesh = b; } }
  /** varredura: cria/move/remove as tomadas do app de cada mesa 25/26 */
  function sincronizarTomadasApp() {
    if (!window.Mapping) return; const V = window.View3D, E = V && V._engine, em3D = !!(V && V._map && E && V._container && V._container.isConnected);
    const map = em3D ? V._map : window.MapView && MapView._map; if (!map || !Array.isArray(map.objects)) return;
    const novos = [], movidos = [], removidos = [], ids = new Set(map.objects.map((q) => q.id));
    map.objects.slice().forEach((o) => {
      if (!ehMesaTomadas(o)) return; const cfg = tomCfg(o, OD.modeloDe(o)), alvo = usaApp(cfg) ? posesApp(o) : [];
      const meus = map.objects.filter((q) => q.kitDono === o.id && q.kitPapel === 'tomadaMesa').sort((a, b) => (a.kitIdx || 0) - (b.kitIdx || 0));
      alvo.forEach((p, i) => {
        let q = meus[i]; const placa = Object.assign({}, (q && q.placa) || {}, { altura: p.altura, instalacao: 'aparente' });
        if (q && q.tipo !== cfg.tipo) { Mapping.removeObject(map, q.id); removidos.push(q); q = null; }
        if (!q) { q = Mapping.addObject(map, p.x, p.y, cfg.tipo, { angulo: p.angulo, piso: o.piso || 0, semParede: true, placa: Object.assign({ altura: p.altura, instalacao: 'aparente' }), kitDono: o.id, kitPapel: 'tomadaMesa', kitIdx: i, nome: 'Tomada da aba ' + (i + 1) + ' — ' + (o.nome || 'Mesa') }); novos.push(q); return; }
        if (Math.abs(q.x - p.x) > 0.001 || Math.abs(q.y - p.y) > 0.001 || Math.abs((q.angulo || 0) - p.angulo) > 0.001 || Math.abs((+((q.placa || {}).altura) || 0) - p.altura) > 0.001 || (q.piso || 0) !== (o.piso || 0) || q.kitIdx !== i) { Object.assign(q, { x: p.x, y: p.y, angulo: p.angulo, piso: o.piso || 0, placa, semParede: true, kitIdx: i }); movidos.push(q); }
      });
      meus.slice(alvo.length).forEach((q) => { Mapping.removeObject(map, q.id); removidos.push(q); });
    });
    map.objects.filter((q) => q.kitPapel === 'tomadaMesa' && !ids.has(q.kitDono)).forEach((q) => { Mapping.removeObject(map, q.id); removidos.push(q); });   /* mesa apagada */
    if (!novos.length && !movidos.length && !removidos.length) return;
    if (em3D) {
      novos.forEach((q) => { try { E.addObjectIncremental(q); } catch (e) { /* ignora */ } }); movidos.forEach((q) => { try { E.rebuildObjectIncremental(q); } catch (e) { /* ignora */ } }); removidos.forEach((q) => removerMalha(E, q));
      try { if (window.DB && DB.saveMap) DB.saveMap(map); } catch (e) { /* ignora */ }
    } else { try { if (MapView._saveMap) MapView._saveMap(); MapView._redrawDirty = true; if (MapView.render) MapView.render(); } catch (e) { /* ignora */ } }
  }
  setInterval(() => { try { sincronizarTomadasApp(); } catch (e) { if (!sincronizarTomadasApp._err) { sincronizarTomadasApp._err = true; console.warn('[Mesa — tomadas do app]', e); } } }, 1500);
  /* energia: a tomada do app presa na mesa só tem energia se o circuito da mesa estiver ligado e o cabo de força dela numa tomada com energia */
  function ganchoEnergia() {
    const PC = window.PCSim; if (!PC || !PC.tomadaEnergizada || PC._tomadaMesa265) return !!(PC && PC._tomadaMesa265); PC._tomadaMesa265 = true;
    const t0 = PC.tomadaEnergizada;
    PC.tomadaEnergizada = function (map, id) {
      const t = map && (window.InfraRede && InfraRede._idx ? InfraRede._idx(map).porId.get(id) : (map.objects || []).find((q) => q.id === id));   /* [378ª] índice (antes: percorria o mapa inteiro para cada tomada de cada switch) */
      if (t && t.kitPapel === 'tomadaMesa') { const mesa = (map.objects || []).find((q) => q.id === t.kitDono); if (!mesa) return false; if (tomCfg(mesa, OD.modeloDe(mesa)).ligada === false) return false; const e = this.fonteDeEnergia(map, mesa, 1); return !!(e && e.ok); }
      return t0.apply(this, arguments);
    };
    return true;
  }
  if (!ganchoEnergia()) { const t = setInterval(() => { if (ganchoEnergia()) clearInterval(t); }, 400); setTimeout(() => clearInterval(t), 20000); }

  // ═══════════════════════════════ MESAS 25 E 26 (madeira, pernas quadradas, aba) ═══════════════════════════════
  /* vão livre entre as pernas = medida do usuário; pernas de fora a fora = vão + 2 × seção */
  const M25 = { w: 2.0, d: 0.99, h: 0.78, e: 0.035, leg: 0.063, vaoCurto: 0.827, vaoLongo: 1.815, aba: 0.132, abaE: 0.025, recuo: 0.005 };
  const M26 = { w: 1.2, d: 0.80, h: 0.79, e: 0.03, leg: 0.065, vaoCurto: 0.508, vaoLongo: 0.907, aba: 0.15, abaE: 0.025, recuo: 0.005 };
  const geoMesa = (S) => { const xL = S.vaoLongo / 2 + S.leg, zL = S.vaoCurto / 2 + S.leg; return { W2: S.w / 2, D2: S.d / 2, xL, zL, xA: xL - S.recuo, zA: zL - S.recuo, yT: S.h, e: S.e, yA1: S.h - S.e, yA0: S.h - S.e - S.aba, leg: S.leg }; };
  function mesaMadeira(P, c, S, mod, corAba) {
    const { K, cor } = c, M = mk(P, c, S.w, S.h, S.d), g = geoMesa(S), tampo = K.madeira(cor || MAD_TAMPO), perna = K.madeira(MAD_PERNA), aba = K.madeira(corAba);
    M.box(-g.W2, g.W2, g.yT - S.e, g.yT, -g.D2, g.D2, tampo, { tinta: true, r: 0.003, semArred: false });              /* tampo */
    [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => M.box(sx * (g.xL - S.leg), sx * g.xL, 0, g.yT - S.e, sz * (g.zL - S.leg), sz * g.zL, perna)));   /* pernas */
    /* aba: entre as pernas, rente ao tampo; face de fora recuada 0,5 cm da face das pernas (as pontas encostam nas pernas) */
    [-1, 1].forEach((s) => {
      M.box(-(g.xL - S.leg), g.xL - S.leg, g.yA0, g.yA1, s * (g.zA - S.abaE), s * g.zA, aba);                    /* frente / trás */
      M.box(s * (g.xA - S.abaE), s * g.xA, g.yA0, g.yA1, -(g.zL - S.leg), g.zL - S.leg, aba);                    /* laterais */
    });
    /* tacos de canto (reforço sob o tampo, por dentro) */
    [-1, 1].forEach((sx) => [-1, 1].forEach((sz) => M.box(sx * (g.xL - S.leg - 0.07), sx * (g.xL - S.leg), g.yA1 - 0.04, g.yA1, sz * (g.zA - S.abaE - 0.04), sz * (g.zA - S.abaE), perna)));
    desenharTomadas(P, c, M, g, mod);
  }

  // ═══════════════════════════════ BANCO DE MADEIRA ("banco 1") ═══════════════════════════════
  const BM = { w: 0.345, d: 0.36, h: 0.58 };
  function bancoMadeira(P, c) {
    const { K, T, cor } = c, sx = c.W / BM.w, sy = c.H / BM.h, sz = c.D / BM.d, mad = K.madeira(cor || MAD_BANCO);
    const eA = 0.023, yS = BM.h - eA, aba = 0.077, L = 0.033;
    /* assento: 30,7 × 29,8 cm, cantos de raio 2,5 cm, quina de cima boleada (9 mm) nos 4 lados */
    const sh = retArredShape(T, 0.307 * sx, 0.298 * sz, 0.025 * Math.min(sx, sz));
    P.add(placaBoleada(T, sh, eA * sy, 0.009 * Math.min(sx, sy)), mad, 0, yS * sy, 0, { tinta: true });
    /* pernas: canto de fora em cima (13,1; 13,2) → embaixo (17,25; 18) */
    const cFora = (y) => { const f = y / yS; return [0.1725 + (0.131 - 0.1725) * f, 0.18 + (0.132 - 0.18) * f]; };
    const quad = (y, s1, s2) => { const [cx, cz] = cFora(y), X = s1 * cx, Z = s2 * cz, xi = X - s1 * L, zi = Z - s2 * L; return [[X * sx, Z * sz], [xi * sx, Z * sz], [xi * sx, zi * sz], [X * sx, zi * sz]]; };
    const ordem = (q, s1, s2) => (s1 * s2 > 0 ? q : [q[0], q[3], q[2], q[1]]);
    [-1, 1].forEach((s1) => [-1, 1].forEach((s2) => P.add(prisma8(T, ordem(quad(0, s1, s2), s1, s2), ordem(quad(yS, s1, s2), s1, s2), 0, yS * sy), mad, 0, 0, 0, { tinta: true })));
    /* centro da perna na altura y */
    const centro = (y, s1, s2) => { const [cx, cz] = cFora(y); return [s1 * (cx - L / 2), s2 * (cz - L / 2)]; };
    /* aba sob o assento (7,7 cm), rente às faces de fora das pernas, 2 cm de espessura, entre as pernas */
    const yA0 = yS - aba, yAm = yS - aba / 2, [axo, azo] = cFora(yAm), ea = 0.02;
    [-1, 1].forEach((s) => {
      P.caixa((2 * (axo - L)) * sx, aba * sy, ea * sz, 0, yAm * sy, s * (azo - 0.003 - ea / 2) * sz, mad, { tinta: true, semArred: true });   /* frente / trás */
      P.caixa(ea * sx, aba * sy, (2 * (azo - L)) * sz, s * (axo - 0.003 - ea / 2) * sx, yAm * sy, 0, mad, { tinta: true, semArred: true });   /* laterais */
    });
    void yA0;
    /* travessas 4 × 2 cm: frente/trás com o topo a 14,4 cm; laterais com o topo a 19,3 cm (entre as faces de dentro das pernas) */
    const yF = 0.144 - 0.02, yL = 0.193 - 0.02;
    [-1, 1].forEach((s) => {
      const [cx, cz] = centro(yF, 1, s), comp = 2 * (cx - L / 2) + 0.004;
      P.caixa(comp * sx, 0.04 * sy, 0.02 * sz, 0, yF * sy, cz * sz, mad, { tinta: true, semArred: true });
      const [cx2, cz2] = centro(yL, s, 1), comp2 = 2 * (cz2 - L / 2) + 0.004;
      P.caixa(0.02 * sx, 0.04 * sy, comp2 * sz, cx2 * sx, yL * sy, 0, mad, { tinta: true, semArred: true });
    });
  }

  // ═══════════════════════════════ CADEIRA LONGARINA ("cadeira 4") ═══════════════════════════════
  const LG = { passo: 0.535, assento: 0.48, d: 0.62, h: 0.875 };
  const lugaresLg = (obj) => Math.max(1, Math.min(12, Math.round(+((obj && obj.lugares) || 1)) || 1));
  const larguraLg = (n) => (n - 1) * LG.passo + LG.assento;
  function longarina(P, c) {
    const { K, T, obj, cor } = c, n = lugaresLg(obj), W0 = larguraLg(n), sx = c.W / W0, sy = c.H / LG.h, sz = c.D / LG.d;
    const aco = K.pintado(0x161719), pp = K.plastico(0x111214, 0.55), tec = K.tecido(cor || 0x1f5fd0), borr = K.borracha(0x0d0d0d);
    const B = (w, h, d, x, y, z, mat, o) => P.caixa(w * sx, h * sy, d * sz, x * sx, y * sy, z * sz, mat, Object.assign({ semArred: true }, o || {}));
    const yAs = 0.45, eAs = 0.06, zAs = 0.035, yViga = 0.32, zViga = -0.03;   /* viga com o topo a 35 cm; suporte de 2 cm até a blindagem do assento (37 cm) */
    /* viga 6 × 4 cm de ponta a ponta (sob os assentos das pontas) */
    const x0 = -W0 / 2 + LG.assento / 2, xs = (i) => x0 + i * LG.passo;
    /* [265ª] "quando for apenas uma cadeira deve ter dois pés, não apenas um": a individual tem a viga de ponta a ponta do assento e 2 pés em T */
    const vx0 = n === 1 ? -0.215 : xs(0) - 0.12, vx1 = n === 1 ? 0.215 : xs(n - 1) + 0.12;
    B(vx1 - vx0, 0.06, 0.04, (vx0 + vx1) / 2, yViga, zViga, aco);
    [vx0, vx1].forEach((x, k) => B(0.012, 0.064, 0.044, x + (k ? 0.006 : -0.006), yViga, zViga, pp, { r: 0.004, semArred: false }));   /* ponteiras da viga */
    /* pés em T: coluna de tubo oblongo 29 × 58 mm e pé de 4 × 5,5 cm × 56 cm com botas e sapatas */
    const pes = n === 1 ? [-0.17, 0.17] : (() => { const L = [xs(0), xs(n - 1)]; for (let i = 3; i < n - 1; i += 3) L.push(xs(i)); return L; })();
    pes.forEach((x) => {
      B(0.03, yViga - 0.03 - 0.04, 0.058, x, 0.04 + (yViga - 0.03 - 0.04) / 2, zViga, aco, { r: 0.008, semArred: false });
      B(0.045, 0.04, 0.5, x, 0.022, zViga, aco, { r: 0.004, semArred: false });
      [-1, 1].forEach((s) => { B(0.05, 0.046, 0.06, x, 0.025, zViga + s * 0.275, borr, { r: 0.01, semArred: false }); P.cil(0.016 * sx, 0.016 * sx, 0.006 * sy, x * sx, 0.003 * sy, (zViga + s * 0.275) * sz, borr, { seg: 14 }); });
    });
    /* desenho do encosto ("escudo"): largo e reto em cima, laterais retas até 45 % e chanfradas até a base mais estreita */
    const eW = 0.45, eH = 0.45, eWb = 0.28, yQ = 0.2;
    const contEnc = (o) => poligonoArred(T, [[-eWb / 2 + o, o], [eWb / 2 - o, o], [eW / 2 - o, yQ], [eW / 2 - o, eH - o], [-eW / 2 + o, eH - o], [-eW / 2 + o, yQ]].map((p) => [p[0] * sx, p[1] * sy]), [0.03, 0.03, 0.05, 0.07, 0.07, 0.05].map((r) => Math.max(0.004, r - o)));
    const tilt = -0.2, yE = yAs + 0.065, zE = -0.215;
    for (let i = 0; i < n; i++) {
      const x = xs(i);
      /* suporte do assento sobre a viga e lâmina de aço até o encosto */
      B(0.07, 0.02, 0.3, x, yViga + 0.04, zAs - 0.02, aco);
      /* assento estofado (almofada de bordas boleadas) sobre a blindagem preta */
      const gA = new T.ExtrudeGeometry(retArredShape(T, (LG.assento - 0.03) * sx, (0.455 - 0.03) * sz, 0.05 * Math.min(sx, sz)), { depth: (eAs - 0.03) * sy, bevelEnabled: true, bevelThickness: 0.015 * sy, bevelSize: 0.015 * Math.min(sx, sz), bevelSegments: 4, curveSegments: 8 });
      gA.rotateX(-Math.PI / 2);   /* plano XY → XZ (y do Shape vira −z) */
      P.add(gA, tec, x * sx, (yAs - eAs + 0.015) * sy, zAs * sz, { tinta: true });
      const gB = new T.ExtrudeGeometry(retArredShape(T, (LG.assento - 0.012) * sx, (0.455 - 0.012) * sz, 0.055 * Math.min(sx, sz)), { depth: 0.022 * sy, bevelEnabled: false, curveSegments: 8 });
      gB.rotateX(-Math.PI / 2); P.add(gB, pp, x * sx, (yAs - eAs - 0.02) * sy, zAs * sz);
      /* lâmina de aço (6,35 mm, 6 cm de largura) dentro de uma capa preta: sai de baixo do assento, curva atrás dele e sobe no encosto */
      const lam = [[0, yAs - eAs - 0.03, -0.06], [0, yAs - eAs - 0.03, -0.17], [0, yAs - eAs - 0.01, -0.215], [0, yAs + 0.05, -0.235], [0, yAs + 0.16, -0.255]];
      P.tubo(lam.map((p) => [(x + p[0]) * sx, p[1] * sy, p[2] * sz]), 0.018 * Math.min(sx, sz), pp, { curvo: true, seg: 10 });
      /* encosto: almofada em tecido (frente) e blindagem de polipropileno atrás, com o painel central em relevo */
      P.sub(x * sx, yE * sy, zE * sz, { rx: tilt }, (Q) => {
        const gE = new T.ExtrudeGeometry(contEnc(0.012), { depth: 0.035 * sz, bevelEnabled: true, bevelThickness: 0.012 * sz, bevelSize: 0.012 * sx, bevelSegments: 4, curveSegments: 8 });
        Q.add(gE, tec, 0, 0, 0.004 * sz, { tinta: true });
        const gC = new T.ExtrudeGeometry(contEnc(0.006), { depth: 0.022 * sz, bevelEnabled: false, curveSegments: 8 }); Q.add(gC, pp, 0, 0, -0.019 * sz);
        const gP = new T.ExtrudeGeometry(contEnc(0.045), { depth: 0.01 * sz, bevelEnabled: true, bevelThickness: 0.004 * sz, bevelSize: 0.008 * sx, bevelSegments: 2, curveSegments: 6 }); Q.add(gP, pp, 0, 0, -0.03 * sz);
      });
    }
  }

  // ═══════════════════════════════ PIA DE INOX DE CANTO (apoiada em paredes) ═══════════════════════════════
  const PI = { w: 0.96, d: 0.553, h: 0.86 };
  /** tubo sanfonado: TubeGeometry com o raio ondulado (anéis a cada passo) */
  function sanfonado(T, pts, r, passo) {
    const cv = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(p[0], p[1], p[2]))), L = cv.getLength(), nT = Math.max(24, Math.round(L / passo * 4)), nR = 10;
    const g = new T.TubeGeometry(cv, nT, r, nR, false), p = g.attributes.position;
    for (let i = 0; i <= nT; i++) {
      const c = cv.getPointAt(i / nT), f = 1 + 0.14 * Math.sin((i / nT) * L / passo * Math.PI * 2);
      for (let j = 0; j <= nR; j++) { const k = i * (nR + 1) + j; p.setXYZ(k, c.x + (p.getX(k) - c.x) * f, c.y + (p.getY(k) - c.y) * f, c.z + (p.getZ(k) - c.z) * f); }
    }
    p.needsUpdate = true; g.computeVertexNormals(); return g;
  }
  function piaCanto(P, c) {
    const { K, T, obj, cor } = c, sx = c.W / PI.w, sy = c.H / PI.h, sz = c.D / PI.d, W2 = PI.w / 2, D2 = PI.d / 2, H = PI.h;
    const inox = K.metal(0xc9ced3, 0.28), inoxE = K.metal(0xaeb3b8, 0.4), alv = K.plastico(cor || 0xefe9d8, 0.85), conc = K.plastico(0x8e8d87, 0.95), porta = K.plastico(0xf0ead6, 0.6), pux = K.pintado(0x141414), cano = K.plastico(0xe8e8e4, 0.5), cromo = K.cromo();
    const B = (x0, x1, y0, y1, z0, z1, mat, o) => { const w = (x1 - x0) * sx, h = (y1 - y0) * sy, d = (z1 - z0) * sz; if (w > 1e-4 && h > 1e-4 && d > 1e-4) P.caixa(w, h, d, (x0 + x1) / 2 * sx, (y0 + y1) / 2 * sy, (z0 + z1) / 2 * sz, mat, Object.assign({ semArred: true }, o || {})); };
    const eT = 0.03, yT0 = H - eT, hBase = 0.06, zFP = -D2 + 0.518;   /* face da frente das paredes de apoio (o tampo sai 3,5 cm) */
    const xPE = -W2 + 0.105, xPD = W2 - 0.045;                         /* faces de dentro da parede esquerda e do requadro da direita */
    /* elevação de concreto no chão (base), 6 cm, 1 cm à frente das portas */
    B(-W2, W2, 0, hBase, -D2, zFP + 0.01, conc, { tinta: false });
    /* paredes de apoio (alvenaria rebocada e pintada): esquerda 10,5 × 51,8 cm, requadro da direita 4,5 cm; fundo rebocado */
    B(-W2, xPE, hBase, yT0, -D2, zFP, alv, { tinta: true }); B(xPD, W2, hBase, yT0, -D2, zFP, alv, { tinta: true });
    B(xPE, xPD, hBase, yT0, -D2, -D2 + 0.012, alv, { tinta: true });
    B(xPE, xPD, yT0 - 0.05, yT0, zFP - 0.06, zFP, alv, { tinta: true });   /* verga de alvenaria sob o tampo (onde as portas encostam) */
    /* tampo de inox: chapa com o recorte da cuba, aba da frente dobrada (4 cm) e frontão (5 cm) nas duas paredes (fundo e direita) */
    const cW = 0.46, cD = 0.32, cX = -0.03, cZ = -0.005, cP = 0.14;
    const sh = new T.Shape(); sh.moveTo(-W2 * sx, -D2 * sz); sh.lineTo(W2 * sx, -D2 * sz); sh.lineTo(W2 * sx, D2 * sz); sh.lineTo(-W2 * sx, D2 * sz); sh.closePath();
    const furo = retArredShape(T, cW * sx, cD * sz, 0.05 * Math.min(sx, sz), cX * sx, cZ * sz); sh.holes.push(new T.Path(furo.getPoints(10)));
    const gT = new T.ExtrudeGeometry(sh, { depth: 0.012 * sy, bevelEnabled: false, curveSegments: 10 }); gT.rotateX(Math.PI / 2);   /* plano XY → XZ (y do Shape → +z); a espessura desce */
    P.add(gT, inox, 0, H * sy, 0);
    B(-W2, W2, H - 0.04, H, D2 - 0.008, D2, inox); B(-W2, -W2 + 0.008, H - 0.04, H, -D2, D2 - 0.008, inox);   /* abas dobradas: frente e lado esquerdo */
    B(-W2, W2, H, H + 0.05, -D2, -D2 + 0.012, inoxE); B(W2 - 0.012, W2, H, H + 0.05, -D2 + 0.012, D2 - 0.03, inoxE);   /* frontão */
    /* reforço por baixo, só no contorno (o tampo tem 3 cm no total; o miolo fica livre para a cuba) */
    B(-W2 + 0.008, W2, yT0, H - 0.012, D2 - 0.05, D2 - 0.008, inoxE); B(-W2 + 0.008, W2, yT0, H - 0.012, -D2 + 0.012, -D2 + 0.05, inoxE);
    B(-W2 + 0.008, -W2 + 0.05, yT0, H - 0.012, -D2 + 0.05, D2 - 0.05, inoxE); B(W2 - 0.05, W2, yT0, H - 0.012, -D2 + 0.05, D2 - 0.05, inoxE);
    /* cuba (paredes de 1 mm + fundo), ralo e válvula */
    const anel = retArredShape(T, (cW + 0.002) * sx, (cD + 0.002) * sz, 0.051 * Math.min(sx, sz), cX * sx, cZ * sz); anel.holes.push(new T.Path(retArredShape(T, cW * sx, cD * sz, 0.05 * Math.min(sx, sz), cX * sx, cZ * sz).getPoints(10).reverse()));
    const gW = new T.ExtrudeGeometry(anel, { depth: cP * sy, bevelEnabled: false, curveSegments: 10 }); gW.rotateX(Math.PI / 2); P.add(gW, inox, 0, H * sy, 0);
    /* [270ª] "deve haver uma passagem (ralo da pia) para água de verdade na pia, não apenas uma tampa": o fundo da cuba tem FURO de Ø 4,2 cm;
       válvula de escoamento com flange e grelha em cruz DENTRO do furo, corpo oco (escuro por dentro) descendo até o sifão */
    const rR = 0.021, shF = retArredShape(T, (cW + 0.002) * sx, (cD + 0.002) * sz, 0.051 * Math.min(sx, sz), cX * sx, cZ * sz);
    { const fh = new T.Path(); fh.absarc(cX * sx, cZ * sz, rR * Math.min(sx, sz), 0, Math.PI * 2, true); shF.holes.push(fh); }
    const gF = new T.ExtrudeGeometry(shF, { depth: 0.002 * sy, bevelEnabled: false, curveSegments: 16 }); gF.rotateX(Math.PI / 2); P.add(gF, inox, 0, (H - cP) * sy, 0);
    const yFundo = H - cP;
    P.torno([[rR - 0.0005, -0.002], [0.03, -0.002], [0.03, 0.0008], [0.027, 0.0022], [rR - 0.0005, 0.0022], [rR - 0.0005, -0.002]], cX * sx, yFundo * sy, cZ * sz, inoxE, { seg: 28 });   /* flange da válvula */
    [0, Math.PI / 2].forEach((a) => P.caixa(2 * rR * sx - 0.002, 0.003 * sy, 0.004 * sz, cX * sx, (yFundo - 0.004) * sy, cZ * sz, inoxE, { ry: a, semArred: true }));   /* grelha em cruz no furo */
    P.cil(0.006 * sx, 0.006 * sx, 0.004 * sy, cX * sx, (yFundo - 0.004) * sy, cZ * sz, inoxE, { seg: 12 });
    { const corpo = new T.CylinderGeometry((rR - 0.001) * sx, (rR - 0.001) * sx, 0.042 * sy, 20, 1, true), mEsc = new T.MeshStandardMaterial({ color: 0x15171a, roughness: 0.8, metalness: 0.2, side: T.DoubleSide }); P.add(corpo, mEsc, cX * sx, (yFundo - 0.023) * sy, cZ * sz); P.cil((rR - 0.001) * sx, (rR - 0.001) * sx, 0.002 * sy, cX * sx, (yFundo - 0.043) * sy, cZ * sz, mEsc, { seg: 20 }); }
    P.cil(0.024 * sx, 0.024 * sx, 0.03 * sy, cX * sx, (yFundo - 0.028) * sy, cZ * sz, cano, { seg: 16 });   /* porca/adaptador da válvula (por fora do corpo) */
    /* torneira de mesa (bica alta em "pescoço de cisne") e alavanca, atrás da cuba (o registro da foto fica na parede da sala, fora do objeto) */
    const tz = -D2 + 0.045, tx = cX;
    P.cil(0.022 * sx, 0.026 * sx, 0.03 * sy, tx * sx, (H + 0.015) * sy, tz * sz, cromo, { seg: 16 });
    P.tubo([[tx, H + 0.02, tz], [tx, H + 0.2, tz], [tx, H + 0.25, tz + 0.04], [tx, H + 0.22, tz + 0.12], [tx, H + 0.16, tz + 0.15]].map((p) => [p[0] * sx, p[1] * sy, p[2] * sz]), 0.011 * Math.min(sx, sz), cromo, { curvo: true, seg: 12 });
    /* [270ª] "Deve ser possível abrir e fechar a torneira com água de verdade": a ALAVANCA é parte móvel (E ou duplo clique nela) — levanta e
       abre; a água sai da bica, cai na cuba, espalha no fundo, gira no ralo e desce pela válvula (animação em ganchoAguaPia) */
    P.cil(0.0085 * Math.min(sx, sy), 0.0085 * Math.min(sx, sy), 0.03 * sx, (tx + 0.015) * sx, (H + 0.05) * sy, (tz - 0.003) * sz, cromo, { rz: Math.PI / 2, seg: 12 });   /* [363ª E] cartucho lateral: a alavanca sai da bica (antes ficava ~1,2 cm solta no ar) */
    P.sub((tx + 0.03) * sx, (H + 0.05) * sy, (tz - 0.005) * sz, { movel: { chave: 'torneira', tipo: 'porta', eixo: 'x', angulo: -0.55, rotulos: ['abrir a torneira', 'fechar a torneira'] } }, (Q) => {
      Q.cil(0.007 * sx, 0.007 * sx, 0.016 * sy, 0, 0.004 * sy, 0, cromo, { seg: 12 });
      Q.caixa(0.012 * sx, 0.012 * sy, 0.07 * sz, 0, 0.01 * sy, 0.032 * sz, cromo, { semArred: true, rx: -0.3 });
      Q.esfera(0.008 * Math.min(sx, sz), 0, 0.02 * sy, 0.066 * sz, cromo, { seg: 10, segV: 8 });
    });
    /* água (malhas soltas, invisíveis com a torneira fechada) */
    const zB = tz + 0.15, yB = H + 0.16 - 0.011, mAgua = () => new T.MeshStandardMaterial({ color: 0xdff2ff, emissive: 0x1e3a4f, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.01, depthWrite: false, map: texAguaPia(T) });   /* [363ª] > 0: o Assador não esconde a pia inteira (a água ficava invisível) */
    const jato = P.add(new T.CylinderGeometry(0.0045 * sx, 0.0055 * sx, (yB - yFundo) * sy, 12, 1, true), mAgua(), tx * sx, (yB + yFundo) / 2 * sy, zB * sz, { solta: true, parte: 'aguaPia:jato' });
    const lamG = new T.RingGeometry(rR * 1.05 * Math.min(sx, sz), Math.min(cW, cD) * 0.47 * Math.min(sx, sz), 40, 1); lamG.rotateX(-Math.PI / 2); lamG.scale(cW / cD, 1, 1);
    P.add(lamG, mAgua(), cX * sx, (yFundo + 0.0025) * sy, cZ * sz, { solta: true, parte: 'aguaPia:lamina' });
    const resp = new T.RingGeometry(0.004 * sx, 0.03 * sx, 24, 1); resp.rotateX(-Math.PI / 2); P.add(resp, mAgua(), tx * sx, (yFundo + 0.003) * sy, zB * sz, { solta: true, parte: 'aguaPia:respingo' });
    const red = new T.RingGeometry(0.004 * sx, (rR - 0.002) * sx, 24, 1, 0, Math.PI * 1.6); red.rotateX(-Math.PI / 2); P.add(red, mAgua(), cX * sx, (yFundo - 0.003) * sy, cZ * sz, { solta: true, parte: 'aguaPia:redemoinho' });
    P.add(new T.CylinderGeometry((rR - 0.006) * sx, 0.004 * sx, 0.04 * sy, 14, 1, true), mAgua(), cX * sx, (yFundo - 0.024) * sy, cZ * sz, { solta: true, parte: 'aguaPia:desce' });
    void jato;
    /* sifão sanfonado: da válvula até o ralo do esgoto na parede do fundo */
    const yV = H - cP - 0.042;
    P.add(sanfonado(T, [[cX, yV, cZ], [cX, yV - 0.12, cZ + 0.02], [cX + 0.03, yV - 0.26, cZ - 0.02], [cX + 0.06, yV - 0.3, -0.13], [cX + 0.08, yV - 0.3, -D2 + 0.06], [cX + 0.08, yV - 0.3, -D2 + 0.012]].map((p) => [p[0] * sx, p[1] * sy, p[2] * sz]), 0.02 * Math.min(sx, sz), 0.012), window.PiaKit363 ? PiaKit363.matSanfona(T) : cano, 0, 0, 0);   /* [363ª E] sanfona oca (dois lados) */
    if (window.PiaKit363) {   /* [363ª E] "Deve ter uma saída atrás da pia para o cano corrugado e a vazão de água": luva oca entrando no fundo, com o furo escuro */
      P.add(PiaKit363.tuboOco(T, [[(cX + 0.08) * sx, (yV - 0.3) * sy, (-D2 + 0.03) * sz], [(cX + 0.08) * sx, (yV - 0.3) * sy, (-D2 - 0.02) * sz]], 0.026 * sx, 0.0215 * sx), cano, 0, 0, 0);
      const fr = new T.CircleGeometry(0.03 * sx, 20); P.add(fr, PiaKit363.matEscuro(T), (cX + 0.08) * sx, (yV - 0.3) * sy, (-D2 + 0.0125) * sz);
    } else P.cil(0.032 * sx, 0.032 * sx, 0.01 * sz, (cX + 0.08) * sx, (yV - 0.3) * sy, (-D2 + 0.017) * sz, cano, { seg: 16, rx: Math.PI / 2 });
    /* duas portas de madeira pintada, dobradiças nas bordas de fora; abrem para fora (E ou duplo clique) */
    const gap = 0.003, py0 = hBase + 0.004, py1 = yT0 - 0.05 - 0.003, vao = xPD - xPE, pw = vao / 2 - gap * 1.5;
    [[xPE + gap, 1, 'porta:0'], [xPD - gap, -1, 'porta:1']].forEach(([xh, sg, chave]) => {
      P.sub(xh * sx, 0, zFP * sz, { movel: { chave, tipo: 'porta', eixo: 'y', angulo: -sg * 1.75 } }, (Q) => {
        const b = (x0, x1, y0, y1, z0, z1, mat, o) => Q.caixa(Math.abs(x1 - x0) * sx, (y1 - y0) * sy, Math.abs(z1 - z0) * sz, (x0 + x1) / 2 * sx, (y0 + y1) / 2 * sy, (z0 + z1) / 2 * sz, mat, Object.assign({ semArred: true }, o || {}));
        b(0, sg * pw, py0, py1, 0, 0.018, porta, { tinta: true });
        /* puxador em "C" vertical (alça preta) perto da borda do meio */
        const xp = sg * (pw - 0.045), ym = py1 - 0.2;
        b(xp - 0.005, xp + 0.005, ym - 0.05, ym + 0.05, 0.026, 0.032, pux); b(xp - 0.005, xp + 0.005, ym + 0.044, ym + 0.05, 0.018, 0.032, pux); b(xp - 0.005, xp + 0.005, ym - 0.05, ym - 0.044, 0.018, 0.032, pux);
      });
    });
    void obj;
  }

  /* [270ª] água da pia: textura de filetes (rola com o tempo) e animação por quadro ligada à pose da alavanca (0 = fechada … 1 = aberta) */
  function texAguaPia(T) {
    if (texAguaPia._t) return texAguaPia._t;
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; const g = cv.getContext('2d');
    g.fillStyle = 'rgba(205,232,252,0.55)'; g.fillRect(0, 0, 64, 128);
    for (let i = 0; i < 40; i++) { const x = Math.random() * 64, a = 0.3 + Math.random() * 0.6; g.fillStyle = 'rgba(255,255,255,' + a + ')'; g.fillRect(x, Math.random() * 128, 1 + Math.random() * 2, 8 + Math.random() * 40); }
    const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; texAguaPia._t = t; return t;
  }
  const PIAS = new Set();
  function depoisPia(g) {
    let alav = null; const agua = {};
    g.traverse((x) => { if (x.userData && x.userData.odMovel && x.userData.odMovel.chave === 'torneira') alav = x; const p = x.userData && x.userData.parte; if (x.isMesh && typeof p === 'string' && p.indexOf('aguaPia:') === 0) { agua[p.slice(8)] = x; x.visible = false; x.renderOrder = 3; if (x.material && x.material.map) { x.material.map = x.material.map.clone(); x.material.map.needsUpdate = true; } } });
    if (!alav) return; PIAS.add({ g, alav, agua, t: 0 }); ganchoAguaPia();
  }
  function ganchoAguaPia() {
    const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro || E._aguaPia270) return; E._aguaPia270 = true;
    E.porQuadro.push((dt, view, eng) => {
      if (!PIAS.size) return; dt = Math.min(dt || 0.016, 0.1);   /* [378ª] real até 10 quadros por segundo (o limite de 0,05 s deixava tudo em câmera lenta abaixo de 20) */
      PIAS.forEach((P) => {
        let p = P.g; while (p && p.parent) p = p.parent; if (!p || !p.isScene) { PIAS.delete(P); return; }
        const k = Math.max(0, Math.min(1, P.alav.userData.odMovel.k || 0)); P.t += dt;
        const a = P.agua, vis = k > 0.03;
        Object.keys(a).forEach((n) => { a[n].visible = vis; });
        if (!vis) { P.lam = 0; return; }
        P.lam = Math.min(1, (P.lam || 0) + dt / 0.8);   /* a lâmina no fundo espalha em ~0,8 s */
        const op = (m, v) => { if (m && m.material) m.material.opacity = v; };
        op(a.jato, 0.85 * k); op(a.respingo, 0.6 * k); op(a.lamina, 0.45 * k * P.lam); op(a.redemoinho, 0.7 * k * P.lam); op(a.desce, 0.8 * k * P.lam);
        if (a.jato && a.jato.material.map) a.jato.material.map.offset.y = P.t * 2.4;
        if (a.desce && a.desce.material.map) a.desce.material.map.offset.y = P.t * 3;
        if (a.redemoinho) a.redemoinho.rotation.y = -P.t * 9;
        if (a.respingo) { const s = 1 + 0.12 * Math.sin(P.t * 30); a.respingo.scale.set(s, 1, s); }
        if (a.lamina) a.lamina.scale.set(0.3 + 0.7 * P.lam, 1, 0.3 + 0.7 * P.lam);
        if (a.jato) a.jato.scale.set(0.4 + 0.6 * k, 1, 0.4 + 0.6 * k);
      });
    });
  }

  // ─────────────────────────── registro ───────────────────────────
  function addModelos(tipo, modelos) { const d = REG[tipo]; if (!d) return; Object.assign(d.modelos, modelos); }
  addModelos('mesa', {
    real_mesa25: { rotulo: 'Mesa 25 — de laboratório em madeira, 200 × 99 cm, pernas 6,3 × 6,3 cm, aba de 13,2 cm e tomadas na aba', info: 'Topo a 78 cm; vãos entre as pernas 181,5 × 82,7 cm; fiação por baixo do tampo; tomadas no painel', w: M25.w, d: M25.d, h: M25.h, build: (P, c) => mesaMadeira(P, c, M25, 'real_mesa25', MAD_TAMPO), geoTomadas: geoMesa(M25) },
    real_mesa26: { rotulo: 'Mesa 26 — de madeira 120 × 80 cm, pernas 6,5 × 6,5 cm, aba clara de 15 cm e tomadas na aba', info: 'Topo a 79 cm; tampo 3 cm; vãos entre as pernas 90,7 × 50,8 cm; fiação por baixo do tampo', w: M26.w, d: M26.d, h: M26.h, build: (P, c) => mesaMadeira(P, c, M26, 'real_mesa26', MAD_CLARA), geoTomadas: geoMesa(M26) },
  });
  addModelos('cadeira', {
    real_banco_madeira: { rotulo: 'Banco de madeira — assento 30,7 × 29,8 cm boleado, aba de 7,7 cm, pernas abertas 3,3 × 3,3 cm e travessas', info: 'De fora a fora: 26,2 × 26,4 cm em cima, 34,5 × 36 cm no chão; travessas com o topo a 14,4 cm (frente/trás) e 19,3 cm (laterais)', w: BM.w, d: BM.d, h: BM.h, build: bancoMadeira },
    real_longarina_escudo: { rotulo: 'Cadeira longarina — estofada azul, encosto em escudo sextavado com blindagem preta, viga e pés em T (1 ou mais lugares)', info: 'Assento 48 × 45,5 cm a 45 cm; encosto 45 × 45 cm; viga 6 × 4 cm; "Lugares juntos" no painel', w: larguraLg(1), d: LG.d, h: LG.h, build: longarina, medidasPara: (obj) => ({ w: larguraLg(lugaresLg(obj)) }) },
  });
  addModelos('pia', {
    canto_alvenaria: { rotulo: 'Pia de inox de canto — tampo 96 × 55,3 cm sobre parede de alvenaria, 2 portas, sifão sanfonado e base de concreto', info: 'Parede esquerda 10,5 × 51,8 cm; frontão nas duas paredes; as portas abrem (E ou duplo clique); a torneira abre e fecha (E ou duplo clique na alavanca) com água de verdade e ralo vazado', w: PI.w, d: PI.d, h: PI.h, build: piaCanto, depois: depoisPia },
  });

  /* ── painel: lugares da longarina; tomadas das mesas 25/26 ── */
  function encadear(tipo, html, wire) {
    const d = REG[tipo]; if (!d) return; const h0 = d.painelExtra, w0 = d.wireExtra;
    d.painelExtra = (obj) => (h0 ? (h0(obj) || '') : '') + (html(obj) || '');
    d.wireExtra = (panel, obj, ctx, salvar) => { if (w0) w0(panel, obj, ctx, salvar); wire(panel, obj, ctx, salvar); };
  }
  encadear('cadeira', (obj) => {
    if (OD.modeloDe(obj) !== 'real_longarina_escudo') return '';
    return '<div class="map-panel-section"><div class="map-panel-section-title">💺 Lugares juntos (longarina)</div><label class="map-panel-field" title="1 = cadeira individual; 2 ou mais = assentos lado a lado na mesma viga (53,5 cm por lugar)"><span>Quantidade</span><input type="number" id="od-lg-lugares" min="1" max="12" step="1" value="' + lugaresLg(obj) + '"></label></div>';
  }, (panel, obj, ctx, salvar) => {
    const inp = panel.querySelector('#od-lg-lugares'); if (!inp) return;
    inp.addEventListener('change', () => { const n = Math.max(1, Math.min(12, Math.round(+inp.value) || 1)); inp.value = n; const L = +larguraLg(n).toFixed(4); obj.lugares = n; obj.largura = L; const fl = panel.querySelector('#obj-largura'); if (fl) fl.value = L.toFixed(2); salvar({ lugares: n, largura: L }); });
  });
  encadear('mesa', (obj) => {
    const mod = OD.modeloDe(obj); if (!TOM_PAD[mod]) return '';
    const s = tomCfg(obj, mod), campo = (id, rot, v, max) => '<label class="map-panel-field"><span>' + rot + '</span><input type="number" id="' + id + '" min="0" max="' + max + '" step="1" value="' + v + '"></label>';
    return '<div class="map-panel-section"><div class="map-panel-section-title">🔌 Tomadas na aba (fiação por baixo)</div>'
      + '<label class="map-panel-field" title="Caixas próprias da mesa ou as tomadas do app (que a mesa cria e mantém presas na aba, com o simulador elétrico delas)"><span>Tomadas</span><select id="od-tm-tipo">' + [['propria', 'Caixas de sobrepor da mesa (2P+T)']].concat(TIPOS_APP).map(([v, r]) => '<option value="' + v + '"' + ((s.tipo || 'propria') === v ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>'
      + campo('od-tm-frente', 'Frente (quem senta)', s.frente, 8) + campo('od-tm-tras', 'Trás', s.tras, 8) + campo('od-tm-esq', 'Lado esquerdo', s.esq, 4) + campo('od-tm-dir', 'Lado direito', s.dir, 4)
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Liga/desliga o circuito das tomadas da mesa (no simulador de PC a mesa é uma régua: o cabo de força dela vai numa tomada de parede)"><input type="checkbox" id="od-tm-ligada"' + (s.ligada !== false ? ' checked' : '') + '> Circuito ligado</label>'
      + '<div style="font-size:11px;opacity:.75">Caixas de sobrepor 2P+T presas na aba; fase, neutro e terra correm grampeados por dentro da aba até a caixa de passagem sob o tampo; o cabo de força desce pela perna de trás. Ligue o plugue numa tomada de parede com a ferramenta de cabos do PC.</div></div>';
  }, (panel, obj, ctx, salvar) => {
    const mod = OD.modeloDe(obj); if (!TOM_PAD[mod]) return;
    const up = (p) => { const v = Object.assign({}, tomCfg(obj, mod), p); salvar({ tomadasMesa: v }); try { const V = window.View3D, m = V && V._map; if (window.PCSim && m) PCSim.atualizar(m, { forcar: true }); } catch (e) { /* ignora */ } };
    [['od-tm-frente', 'frente', 8], ['od-tm-tras', 'tras', 8], ['od-tm-esq', 'esq', 4], ['od-tm-dir', 'dir', 4]].forEach(([id, k, max]) => { const el = panel.querySelector('#' + id); if (el) el.addEventListener('change', () => { const n = Math.max(0, Math.min(max, Math.round(+el.value) || 0)); el.value = n; up({ [k]: n }); }); });
    panel.querySelector('#od-tm-ligada')?.addEventListener('change', (e) => up({ ligada: e.target.checked }));
    panel.querySelector('#od-tm-tipo')?.addEventListener('change', (e) => { up({ tipo: e.target.value }); setTimeout(() => { try { sincronizarTomadasApp(); } catch (er) { /* ignora */ } }, 50); });
  });
  window.ODMobiliarioReal6 = { M25, M26, BM, LG, PI, larguraLg, lugaresLg, portasMesa, caixasTomada, tomCfg, geoMesa, posesApp, sincronizarTomadasApp, TIPOS_APP };
})();
