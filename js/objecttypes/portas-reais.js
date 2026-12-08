/* =====================================================================================================================
 * js/objecttypes/portas-reais.js — [220ª rodada, 09/10/2026] PORTAS MEDIDAS PELO USUÁRIO + PORTAS DE DIVISÓRIA (window.PortasReais).
 *
 * TIPOS DE PORTA (Porta › Tipo, no 2D e no 3D) — continuam portas de verdade: presas na parede (cortam o vão), abrem/fecham pelo script
 * padrão (E / duplo clique), colidem fechadas, entram no Grafo de navegação como as outras:
 *   azul_visor_ret  — "Porta 1": 213 × 95,5 cm; visor de vidro 71 × 97 cm (com a borracha de 2,7 cm), centrado, borracha a 101,5 cm do chão;
 *                     moldura 4,3 × 1,2 cm; marco de 1 cm; folha azul com contorno de 1,5 cm cor de madeira nas 2 faces e na espessura.
 *   azul_visor_oval — "Porta 2": folha 96 × 213,5 × 3,5 cm; visor oval (lados retos e pontas em meio-círculo) 17 × 96,5 cm (borracha de 2,8 cm),
 *                     a 14 cm da lateral e 15 cm do topo; detalhe de madeira de 2,5 cm nas faces; moldura de 4,5 cm.
 *   div_giro        — painel-porta de DIVISÓRIA de giro (folha de 35 mm do mesmo painel da divisória, batente de perfil de aço/alumínio).
 *   div_correr      — painel-porta de divisória de CORRER (folha sobreposta correndo num trilho superior, ao longo da parede).
 *   div_vao         — módulo de passagem: vão livre com requadro de perfil, sem folha (sempre "aberta").
 * A folha da porta de divisória acompanha o tipo da divisória da parede-mãe (eucatex/naval, compensado, PVC → painel opaco; vidro → folha de
 * vidro temperado com perfil) — ver js/divisorias.js.
 * ESTIMADO pelas fotos: raio dos cantos do visor da Porta 1 (9 cm), lado do visor da Porta 2 (do lado da maçaneta), cores, maçanetas.
 * Ganchos: Engine3D.prototype._buildDoorOrWindowMesh (construção), _updateDoorAnimations (folha de correr), MetalDoors.presetDe (medidas
 * ao escolher o tipo) e MetalDoors.desenho2D (símbolo 2D da porta de correr e do vão). JavaScript global, sem dependências.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const MODELOS = {
    azul_visor_ret: { label: 'Azul com visor de vidro retangular (cantos arredondados), contorno de madeira — 95,5 × 213 cm', preset: { largura: 0.955, altura: 2.13 }, cor: 0x2e8ccc, corMadeira: 0x8a4f26, marco: 0.01, esp: 0.035, borda: 0.015, moldura: { w: 0.043, e: 0.012, cor: 0x6b3a1e },
      visor: { forma: 'ret', w: 0.71, h: 0.97, r: 0.09, bor: 0.027, y0: 1.015, x: 'centro' }, macaneta: 'bola' },
    azul_visor_oval: { label: 'Azul com visor oval estreito (17 × 96,5 cm), detalhe de madeira — folha 96 × 213,5 × 3,5 cm', preset: { largura: 0.98, altura: 2.145 }, cor: 0x2b8aa8, corMadeira: 0x4a2a17, marco: 0.01, esp: 0.035, borda: 0.025, moldura: { w: 0.045, e: 0.012, cor: 0x3f2414 },
      visor: { forma: 'oval', w: 0.17, h: 0.965, bor: 0.028, lateral: 0.14, topo: 0.15 }, macaneta: 'alavanca' },
    /* [228ª] "porta 1 (variação)": a mesma porta azul com visor oval estreito + uma folha menor de madeira maciça com ferrolho (folha secundária) */
    azul_visor_oval_dupla: { label: 'Azul com visor oval estreito + 2ª folha estreita maciça com ferrolho — 148 × 214,5 cm', preset: { largura: 1.48, altura: 2.145 }, cor: 0x2b8aa8, corMadeira: 0x4a2a17, marco: 0.01, esp: 0.035, borda: 0.025, moldura: { w: 0.045, e: 0.012, cor: 0x3f2414 },
      visor: { forma: 'oval', w: 0.17, h: 0.965, bor: 0.028, lateral: 0.14, topo: 0.15 }, macaneta: 'alavanca', dupla: { principal: 0.96, secundaria: 0.50 } },
    /* [331ª] "Deve ter uma nova porta, como na foto. Ela assemelha-se a 'Porta 9', só que sem a abertura de vidro." — a mesma folha azul de
       96 × 213,5 × 3,5 cm com o detalhe de madeira de 2,5 cm nas faces, maçaneta de alavanca, sem o visor */
    azul_lisa: { label: 'Azul lisa (sem visor), detalhe de madeira — folha 96 × 213,5 × 3,5 cm', preset: { largura: 0.98, altura: 2.145 }, cor: 0x2b8aa8, corMadeira: 0x4a2a17, marco: 0.01, esp: 0.035, borda: 0.025, moldura: { w: 0.045, e: 0.012, cor: 0x3f2414 }, macaneta: 'alavanca', semVisor: true },
    /* [228ª] "porta 2": porta de aço preta com lambri horizontal (2 painéis) e travessa no meio, maçaneta de alavanca */
    preta_lambri: { label: 'Aço preto com lambri horizontal (2 painéis e travessa no meio), maçaneta de alavanca — 90 × 210 cm', preset: { largura: 0.90, altura: 2.10 }, cor: 0x17191c, corMadeira: 0x17191c, marco: 0.035, esp: 0.04, borda: 0.0, moldura: { w: 0.03, e: 0.01, cor: 0x121315 },
      macaneta: 'alavanca', lambri: true },
    div_giro: { label: 'Divisória — painel-porta de giro (folha de 35 mm, batente de perfil)', preset: { largura: 0.88, altura: 2.14 }, divisoria: 'giro' },
    div_correr: { label: 'Divisória — painel-porta de correr (folha sobreposta, trilho superior)', preset: { largura: 0.90, altura: 2.14 }, divisoria: 'correr' },
    div_vao: { label: 'Divisória — módulo de passagem (vão livre com requadro, sem folha)', preset: { largura: 0.90, altura: 2.14, aberta: true }, divisoria: 'vao' },
  };
  const eh = (el) => !!(el && MODELOS[el.tipo]);

  /* ── formas 2D (contornos) ── */
  function retArred(T, w, h, r, cx, cy) {
    const s = new T.Path(), x = cx - w / 2, y = cy - h / 2; r = Math.max(0.001, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4));
    s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s;
  }
  function oval(T, w, h, cx, cy) {   /* lados retos + pontas em meio-círculo de diâmetro w */
    const s = new T.Path(), r = w / 2, yb = cy - h / 2 + r, yt = cy + h / 2 - r;
    s.moveTo(cx + r, yb); s.lineTo(cx + r, yt); s.absarc(cx, yt, r, 0, Math.PI, false); s.lineTo(cx - r, yb); s.absarc(cx, yb, r, Math.PI, 2 * Math.PI, false); return s;
  }
  const formaVisor = (T, v, w, h, cx, cy) => v.forma === 'oval' ? oval(T, w, h, cx, cy) : retArred(T, w, h, v.r, cx, cy);
  function shapeDe(T, path) { const sh = new T.Shape(); sh.curves = path.curves.slice(); sh.currentPoint = path.currentPoint; return sh; }
  function anelForma(T, ext, int) { const sh = shapeDe(T, ext); sh.holes.push(int); return sh; }
  const extr = (T, sh, d, z0) => { const g = new T.ExtrudeGeometry(sh, { depth: d, bevelEnabled: false, curveSegments: 18 }); g.translate(0, 0, z0); return g; };

  /** Folha (grupo com origem no centro): núcleo colorido com o visor vazado, contorno de madeira, borracha, vidro, maçaneta. */
  function folhaVisor(engine, m, Wf, Hf, lado, baseY, wf, cw) {
    const T = engine.THREE, g = new T.Group(), e = m.esp, v = m.visor;
    const mat = (cor) => wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : new T.MeshLambertMaterial({ color: cor });
    const azul = mat(m.cor), mad = mat(m.corMadeira), preto = mat(0x111214), cromo = wf ? mat(0) : new T.MeshStandardMaterial({ color: 0xc9ced6, roughness: 0.3, metalness: 0.85 });
    /* posição do visor (centro, coordenadas da folha) */
    let vx = 0, vy;
    if (v.forma === 'oval') { vx = -lado * (Wf / 2 - v.lateral - v.w / 2); vy = Hf / 2 - v.topo - v.h / 2; }   /* do lado da maçaneta (oposto à dobradiça) */
    else vy = (v.y0 - baseY0(m)) + v.h / 2 - Hf / 2;
    const ext = new T.Path(); ext.moveTo(-Wf / 2, -Hf / 2); ext.lineTo(Wf / 2, -Hf / 2); ext.lineTo(Wf / 2, Hf / 2); ext.lineTo(-Wf / 2, Hf / 2); ext.lineTo(-Wf / 2, -Hf / 2);
    const furo = formaVisor(T, v, v.w, v.h, vx, vy);
    g.add(new T.Mesh(extr(T, anelForma(T, ext, furo), e - 0.002, -(e - 0.002) / 2), azul));
    /* contorno de madeira nas 2 faces (borda m.borda) e na espessura */
    const b = m.borda, intB = new T.Path(); intB.moveTo(-Wf / 2 + b, -Hf / 2 + b); intB.lineTo(Wf / 2 - b, -Hf / 2 + b); intB.lineTo(Wf / 2 - b, Hf / 2 - b); intB.lineTo(-Wf / 2 + b, Hf / 2 - b); intB.lineTo(-Wf / 2 + b, -Hf / 2 + b);
    [-1, 1].forEach((s) => g.add(new T.Mesh(extr(T, anelForma(T, ext, intB), 0.0015, s > 0 ? e / 2 - 0.001 : -e / 2 - 0.0005), mad)));
    [[Wf, 0.003, 0, Hf / 2], [Wf, 0.003, 0, -Hf / 2], [0.003, Hf, Wf / 2, 0], [0.003, Hf, -Wf / 2, 0]].forEach(([w, h, x, y]) => { const c = new T.Mesh(new T.BoxGeometry(w, h, e), mad); c.position.set(x, y, 0); g.add(c); });
    /* borracha preta (anel de m.visor.bor) um pouco mais grossa que a folha, e o vidro no meio */
    const iw = v.w - 2 * v.bor, ih = v.h - 2 * v.bor, inner = formaVisor(T, Object.assign({}, v, { r: Math.max(0.005, (v.r || 0) - v.bor) }), iw, ih, vx, vy);
    g.add(new T.Mesh(extr(T, anelForma(T, formaVisor(T, v, v.w, v.h, vx, vy), inner), e + 0.006, -(e + 0.006) / 2), preto));
    const vid = engine._buildGlassPane ? engine._buildGlassPane(iw, ih) : new T.Mesh(new T.PlaneGeometry(iw, ih), new T.MeshBasicMaterial({ color: 0xbfe2ec, transparent: true, opacity: 0.3 }));
    { const sg = new T.ShapeGeometry(shapeDe(T, inner), 18), uv = sg.attributes.uv, p = sg.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (p.getX(i) - vx + iw / 2) / iw, (p.getY(i) - vy + ih / 2) / ih); vid.geometry.dispose(); vid.geometry = sg; }
    g.add(vid);
    /* maçaneta do lado livre, a ~1,0 m do chão */
    const xl = -lado * (Wf / 2 - 0.065), yM = -Hf / 2 + 1.0;
    [-1, 1].forEach((s) => {
      const esp = new T.Mesh(new T.CylinderGeometry(0.028, 0.028, 0.006, 18), cromo); esp.rotation.x = Math.PI / 2; esp.position.set(xl, yM, s * (e / 2 + 0.003)); g.add(esp);
      if (m.macaneta === 'bola') { const h = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.04, 8), cromo); h.rotation.x = Math.PI / 2; h.position.set(xl, yM, s * (e / 2 + 0.02)); g.add(h); const bo = new T.Mesh(new T.SphereGeometry(0.026, 16, 12), cromo); bo.position.set(xl, yM, s * (e / 2 + 0.05)); g.add(bo); }
      else { const ax = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.05, 8), preto); ax.rotation.x = Math.PI / 2; ax.position.set(xl, yM, s * (e / 2 + 0.025)); g.add(ax); const br = new T.Mesh(new T.BoxGeometry(0.12, 0.018, 0.016), preto); br.position.set(xl + lado * 0.055, yM, s * (e / 2 + 0.05)); g.add(br); const ci = new T.Mesh(new T.CylinderGeometry(0.012, 0.012, 0.004, 14), cromo); ci.rotation.x = Math.PI / 2; ci.position.set(xl, yM - 0.07, s * (e / 2 + 0.002)); g.add(ci); }
    });
    [-Hf / 2 + 0.2, 0, Hf / 2 - 0.2].forEach((yy) => { const d = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.09, 8), cromo); d.position.set(lado * (Wf / 2 + 0.004), yy, 0); g.add(d); });   /* dobradiças */
    return g;
  }
  const baseY0 = () => 0;   /* o visor da Porta 1 é medido do chão: y0 relativo à base da folha (folga de 5 mm desprezada) */

  /** Folha de divisória (35 mm): painel opaco com perfil, ou vidro com perfil, conforme a divisória da parede-mãe. */
  function folhaDivisoria(engine, Wf, Hf, lado, estilo, wf, cw) {
    const T = engine.THREE, g = new T.Group(), e = 0.035, mat = (cor, o) => wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : new T.MeshLambertMaterial(Object.assign({ color: cor }, o || {}));
    const perfil = mat(estilo.corPerfil), p = 0.035;
    [[Wf, p, 0, Hf / 2 - p / 2], [Wf, p, 0, -Hf / 2 + p / 2], [p, Hf - 2 * p, Wf / 2 - p / 2, 0], [p, Hf - 2 * p, -Wf / 2 + p / 2, 0]].forEach(([w, h, x, y]) => { const c = new T.Mesh(new T.BoxGeometry(w, h, e), perfil); c.position.set(x, y, 0); g.add(c); });
    if (estilo.vidro) { const v = engine._buildGlassPane ? engine._buildGlassPane(Wf - 2 * p, Hf - 2 * p) : new T.Mesh(new T.PlaneGeometry(Wf - 2 * p, Hf - 2 * p)); g.add(v); }
    else { const c = new T.Mesh(new T.BoxGeometry(Wf - 2 * p, Hf - 2 * p, e - 0.006), estilo.matPainel ? estilo.matPainel(T, wf, cw) : mat(estilo.corPainel)); g.add(c); }
    const cromo = wf ? mat(0) : new T.MeshStandardMaterial({ color: 0xc9ced6, roughness: 0.3, metalness: 0.85 }), xl = -lado * (Wf / 2 - 0.06), yM = -Hf / 2 + 1.02;
    [-1, 1].forEach((s) => { const br = new T.Mesh(new T.BoxGeometry(0.12, 0.018, 0.016), cromo); br.position.set(xl + lado * 0.05, yM, s * (e / 2 + 0.04)); g.add(br); const ax = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.04, 8), cromo); ax.rotation.x = Math.PI / 2; ax.position.set(xl, yM, s * (e / 2 + 0.02)); g.add(ax); });
    return g;
  }

  /** [228ª] Folha maciça sem visor (folha secundária da porta dupla), com ferrolhos em cima e embaixo na borda livre.
   *  [331ª] comMacaneta = true: a folha da porta azul lisa (sem visor) — maçaneta de alavanca no lugar dos ferrolhos. */
  function folhaLisa(engine, m, Wf, Hf, lado, wf, cw, comMacaneta) {
    const T = engine.THREE, g = new T.Group(), e = m.esp;
    const mat = (cor) => wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : new T.MeshLambertMaterial({ color: cor });
    const azul = mat(m.cor), mad = mat(m.corMadeira), cromo = wf ? mat(0) : new T.MeshStandardMaterial({ color: 0xc9ced6, roughness: 0.3, metalness: 0.85 });
    g.add(new T.Mesh(new T.BoxGeometry(Wf - 0.006, Hf - 0.006, e - 0.002), azul));
    const b = m.borda;
    [-1, 1].forEach((s) => { [[Wf, b, 0, Hf / 2 - b / 2], [Wf, b, 0, -Hf / 2 + b / 2], [b, Hf - 2 * b, Wf / 2 - b / 2, 0], [b, Hf - 2 * b, -Wf / 2 + b / 2, 0]].forEach(([w, h, x, y]) => { const c = new T.Mesh(new T.BoxGeometry(w, h, 0.0015), mad); c.position.set(x, y, s * (e / 2 - 0.0002)); g.add(c); }); });
    /* ferrolhos (trinco de embutir) na face de dentro, junto à borda livre: um em cima (corre para o batente) e um embaixo (corre para o piso) */
    if (comMacaneta) {   /* [331ª] maçaneta de alavanca + espelho (as 2 faces), como na Porta 9 */
      const preto = mat(0x111214), xm = -lado * (Wf / 2 - 0.065), yM = -Hf / 2 + 1.0;
      [-1, 1].forEach((s) => {
        const esp = new T.Mesh(new T.CylinderGeometry(0.028, 0.028, 0.006, 18), cromo); esp.rotation.x = Math.PI / 2; esp.position.set(xm, yM, s * (e / 2 + 0.003)); g.add(esp);
        const ax = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.05, 8), preto); ax.rotation.x = Math.PI / 2; ax.position.set(xm, yM, s * (e / 2 + 0.025)); g.add(ax);
        const br = new T.Mesh(new T.BoxGeometry(0.12, 0.018, 0.016), preto); br.position.set(xm + lado * 0.055, yM, s * (e / 2 + 0.05)); g.add(br);
      });
      [-Hf / 2 + 0.2, 0, Hf / 2 - 0.2].forEach((yy) => { const d = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.09, 8), cromo); d.position.set(lado * (Wf / 2 + 0.004), yy, 0); g.add(d); });
      return g;
    }
    const xl = -lado * (Wf / 2 - 0.035);
    [[Hf / 2 - 0.12, 1], [-Hf / 2 + 0.12, -1]].forEach(([y, sent]) => {
      const base = new T.Mesh(new T.BoxGeometry(0.03, 0.16, 0.006), cromo); base.position.set(xl, y, -(e / 2 + 0.003)); g.add(base);
      const ferro = new T.Mesh(new T.CylinderGeometry(0.006, 0.006, 0.17, 10), cromo); ferro.position.set(xl, y + sent * 0.04, -(e / 2 + 0.01)); g.add(ferro);
      const pino = new T.Mesh(new T.BoxGeometry(0.03, 0.008, 0.012), cromo); pino.position.set(xl, y - sent * 0.02, -(e / 2 + 0.014)); g.add(pino);
    });
    [-Hf / 2 + 0.2, 0, Hf / 2 - 0.2].forEach((yy) => { const d = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.09, 8), cromo); d.position.set(lado * (Wf / 2 + 0.004), yy, 0); g.add(d); });
    return g;
  }
  /** [228ª] Folha de aço com lambri horizontal: quadro de 6 cm, 2 painéis de réguas e travessa larga no meio (onde fica a maçaneta). */
  function folhaLambri(engine, m, Wf, Hf, lado, wf, cw) {
    const T = engine.THREE, g = new T.Group(), e = m.esp;
    const mat = (cor, o) => wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : new T.MeshStandardMaterial(Object.assign({ color: cor, roughness: 0.55, metalness: 0.45 }, o || {}));
    const aco = mat(m.cor), acoE = mat(0x0d0e10), cromo = wf ? mat(0) : new T.MeshStandardMaterial({ color: 0xc9ced6, roughness: 0.3, metalness: 0.85 });
    const q = 0.06, yM0 = -Hf / 2 + 0.93, yM1 = -Hf / 2 + 1.08;
    const add = (w, h, d, x, y, z, mt) => { const c = new T.Mesh(new T.BoxGeometry(w, h, d), mt); c.position.set(x, y, z); g.add(c); return c; };
    add(q, Hf, e, -Wf / 2 + q / 2, 0, 0, aco); add(q, Hf, e, Wf / 2 - q / 2, 0, 0, aco);           /* montantes */
    add(Wf - 2 * q, q, e, 0, Hf / 2 - q / 2, 0, aco); add(Wf - 2 * q, 0.1, e, 0, -Hf / 2 + 0.05, 0, aco);   /* travessas de cima e de baixo */
    add(Wf - 2 * q, yM1 - yM0, e, 0, (yM0 + yM1) / 2, 0, aco);                                      /* travessa do meio */
    /* réguas do lambri (perfil "Z" simplificado: régua inclinada com sombra entre elas) */
    [[-Hf / 2 + 0.1, yM0], [yM1, Hf / 2 - q]].forEach(([y0, y1]) => {
      add(Wf - 2 * q, y1 - y0, 0.004, 0, (y0 + y1) / 2, 0, acoE);                                       /* fundo escuro (vão entre as réguas) */
      const passo = 0.045, n = Math.floor((y1 - y0) / passo);
      for (let i = 0; i < n; i++) { const y = y0 + (i + 0.5) * (y1 - y0) / n; [-1, 1].forEach((s) => { const r = add(Wf - 2 * q, 0.034, 0.006, 0, y, s * (e / 2 - 0.006), aco); r.rotation.x = s * 0.35; }); }
    });
    /* maçaneta de alavanca + espelho (os dois lados) e fechadura */
    const xl = -lado * (Wf / 2 - 0.065), yM = -Hf / 2 + 1.0;
    [-1, 1].forEach((s) => {
      add(0.035, 0.2, 0.008, xl, yM - 0.03, s * (e / 2 + 0.004), cromo);
      const br = add(0.12, 0.018, 0.016, xl + lado * 0.05, yM, s * (e / 2 + 0.04), cromo); void br;
      const ax = new T.Mesh(new T.CylinderGeometry(0.008, 0.008, 0.04, 8), cromo); ax.rotation.x = Math.PI / 2; ax.position.set(xl, yM, s * (e / 2 + 0.02)); g.add(ax);
    });
    [-Hf / 2 + 0.2, 0, Hf / 2 - 0.2].forEach((yy) => { const d = new T.Mesh(new T.CylinderGeometry(0.009, 0.009, 0.1, 8), mat(0x222326)); d.position.set(lado * (Wf / 2 + 0.004), yy, 0); g.add(d); });
    return g;
  }

  /** Monta a porta no motor (chamado pelo gancho de _buildDoorOrWindowMesh). */
  function construir(engine, el, mapData) {
    const T = engine.THREE, wf = engine.mode === 'wireframe', cw = 0x78c8ff;
    /* [331ª] "Deve ser possivel controlar a cor das portas por meio do campo Cor. Atualmente, apesar de no 2D, trocar de cor, não troca de
       cor no 3D." — el.colorRGB pinta a folha (o azul) destas portas; o marco segue o tom escolhido (Marco331) */
    let m = MODELOS[el.tipo]; if (Array.isArray(el.colorRGB) && el.colorRGB.length === 3 && !m.divisoria) m = Object.assign({}, m, { cor: (el.colorRGB[0] << 16) | (el.colorRGB[1] << 8) | el.colorRGB[2] });
    const MC = window.Marco331 ? Marco331.cfg(el, null) : null;
    if (MC && !m.divisoria) m = Object.assign({}, m, { marco: MC.larguraDefinida ? MC.largura : m.marco, moldura: Object.assign({}, m.moldura, { cor: Marco331.tom(m.moldura.cor, MC.tom) }) });
    const pos = window.Mapping ? Mapping.resolveDoorWindowPos(mapData, el) : { x: el.x, y: el.y, angulo: el.angulo || 0 };
    const parede = el.parentWallId ? (mapData.walls || []).find((w) => w.id === el.parentWallId) : null;
    const pisoY = ((parede ? parede.piso : el.piso) || 0) * (mapData.alturaPiso || 2.8), baseY = pisoY + (el.elevacaoBase || 0) + (el.alturaPeitoril || 0);
    const W = el.largura || m.preset.largura, H = el.altura || m.preset.altura, prof = Math.max(0.035, Math.min(0.3, (parede && parede.espessura) || 0.12));
    const ang = pos.angulo || 0, rotY = window.objAnguloToRotY ? objAnguloToRotY(ang) : -ang, ax = Math.cos(ang), az = Math.sin(ang);
    const hingeSign = el.abertura === 'esquerda' ? -1 : 1;
    const mat = (cor, o) => wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : new T.MeshLambertMaterial(Object.assign({ color: cor }, o || {}));
    let estilo = (m.divisoria && window.Divisorias && Divisorias.estiloPorta) ? Divisorias.estiloPorta(parede) : { corPerfil: 0xbfc3c7, corPainel: 0xd9cfb8, vidro: false };
    /* [341ª] "A cor da 'Porta 12' não pode ser mudada" — o campo Cor pinta o painel da folha da divisória (antes a folha seguia sempre o painel da parede) */
    if (m.divisoria && Array.isArray(el.colorRGB) && el.colorRGB.length === 3 && !estilo.vidro) estilo = Object.assign({}, estilo, { corPainel: (el.colorRGB[0] << 16) | (el.colorRGB[1] << 8) | el.colorRGB[2], matPainel: null });
    /* ── quadro fixo: marco (forro do vão) + moldura nas 2 faces (portas de madeira) ou batente/requadro de perfil (divisória) ── */
    const quadro = new T.Group(), add = (w, h, d, x, y, z, mt) => { const c = new T.Mesh(new T.BoxGeometry(Math.max(0.001, w), Math.max(0.001, h), Math.max(0.001, d)), mt); c.position.set(x, y, z); quadro.add(c); return c; };
    let Wf, Hf;
    const temB = el.bandeira === true && !m.divisoria, Hb = temB ? Math.max(0.15, +el.alturaBandeira || 0.4) : 0, Ht = H + Hb;   /* [229ª] bandeira integrada (marco e moldura sobem até o topo) */
    if (!m.divisoria) {
      const mc = m.marco, matMarco = mat(m.moldura.cor), mo = m.moldura;
      add(mc, Ht, prof, -W / 2 + mc / 2, Ht / 2, 0, matMarco); add(mc, Ht, prof, W / 2 - mc / 2, Ht / 2, 0, matMarco); add(W, mc, prof, 0, Ht - mc / 2, 0, matMarco);
      [-1, 1].forEach((s) => { const z = s * (prof / 2 + mo.e / 2); add(mo.w, Ht + mo.w, mo.e, -W / 2 - mo.w / 2, (Ht + mo.w) / 2, z, matMarco); add(mo.w, Ht + mo.w, mo.e, W / 2 + mo.w / 2, (Ht + mo.w) / 2, z, matMarco); add(W + 2 * mo.w, mo.w, mo.e, 0, Ht + mo.w / 2, z, matMarco); });
      if (temB) {   /* travessa de madeira em cima da folha (com faixa de moldura nas 2 faces) + vidro (ou vão aberto) da bandeira — como na foto da porta 1 */
        const tb = 0.045, yT = H - mc + tb / 2;
        add(W - 2 * mc, tb, prof, 0, yT, 0, matMarco);
        [-1, 1].forEach((s) => add(W, mo.w, mo.e, 0, yT, s * (prof / 2 + mo.e / 2), matMarco));
        const hv = Ht - mc - (H - mc + tb), wv = W - 2 * mc;
        if (hv > 0.03 && el.bandeiraVazada !== true) {
          const vg = engine._buildGlassPane ? engine._buildGlassPane(wv, hv) : new T.Mesh(new T.PlaneGeometry(wv, hv), new T.MeshBasicMaterial({ color: 0xbfe2ec, transparent: true, opacity: 0.3 }));
          vg.position.set(0, H - mc + tb + hv / 2, 0); quadro.add(vg);
          [-1, 1].forEach((s) => { [[wv, 0.012, 0, H - mc + tb + 0.006], [wv, 0.012, 0, Ht - mc - 0.006], [0.012, hv, -wv / 2 + 0.006, H - mc + tb + hv / 2], [0.012, hv, wv / 2 - 0.006, H - mc + tb + hv / 2]].forEach(([w, h, x, y]) => add(w, h, 0.012, x, y, s * 0.012, matMarco)); });   /* baguetes do vidro */
        }
      }
      add(0.012, 0.03, 0.012, -hingeSign * (W / 2 - mc - 0.006), 1.0, 0, mat(0x9aa0a6));   /* lingueta/batedor */
      Wf = W - 2 * mc - 0.004; Hf = H - mc - 0.006;
      if (el.tipo === 'azul_visor_oval') { Wf = Math.min(Wf, 0.96 * W / m.preset.largura); Hf = Math.min(Hf, 2.135 * H / m.preset.altura); }
    } else {
      const p = 0.04, perf = mat(estilo.corPerfil);
      add(p, H, prof + 0.006, -W / 2 + p / 2, H / 2, 0, perf); add(p, H, prof + 0.006, W / 2 - p / 2, H / 2, 0, perf); add(W, p, prof + 0.006, 0, H - p / 2, 0, perf);
      Wf = W - 2 * p - 0.004; Hf = H - p - 0.008;
      if (m.divisoria === 'correr') { add(W * 2 + 0.1, 0.045, 0.05, -hingeSign * W / 2, H + 0.0225, prof / 2 + 0.03, perf); Wf = W + 0.04; }   /* trilho superior ao longo da parede, do lado onde a folha estaciona */
    }
    quadro.position.set(pos.x, baseY, pos.y); quadro.rotation.y = rotY; engine._group.add(quadro);
    const half = { x: W / 2, y: Ht / 2, z: prof / 2 }, pPos = { x: pos.x, y: baseY + Ht / 2, z: pos.y };
    const pickQ = { id: el.id, type: 'porta', ref: el, pos: pPos, center: pPos, radius: Math.max(W, Ht) / 2, obb: { half, rotY } };
    engine.pickables.push(pickQ); quadro.traverse((o) => { if (o.isMesh) { o.userData.pick = pickQ; engine._pickMeshes.push(o); } });
    if (m.divisoria === 'vao') { if (el.aberta !== true) el.aberta = true; return; }   /* passagem: sem folha */
    /* ── folha ── */
    /* [228ª] porta dupla: a folha principal (com visor) fica do lado da dobradiça escolhida; a secundária (maciça, com ferrolho) do outro */
    let posF = pos, secInfo = null;
    const offF = MC && !m.divisoria ? (+MC.posFolha || 0) : 0, ofX = -Math.sin(ang) * offF, ofZ = Math.cos(ang) * offF;   /* [331ª] folha mais para dentro/fora do marco */
    if (m.dupla) {
      const livre = Wf; let wP = livre * m.dupla.principal / (m.dupla.principal + m.dupla.secundaria), wS = livre - wP - 0.004;
      if (+el.larguraFolha2 > 0) { wS = Math.max(0.15, Math.min(livre - 0.35, +el.larguraFolha2)); wP = livre - wS - 0.004; }   /* [331ª] "A 'porta 10' deve ser possível controlar a largura da segunda folha." */
      const cP = hingeSign * (livre / 2 - wP / 2), cS = -hingeSign * (livre / 2 - wS / 2);
      posF = { x: pos.x + ax * cP + ofX, y: pos.y + az * cP + ofZ, angulo: ang }; secInfo = { w: wS, c: cS }; Wf = wP;
    }
    if (!secInfo && offF) posF = { x: pos.x + ofX, y: pos.y + ofZ, angulo: ang };
    const folha = m.divisoria ? folhaDivisoria(engine, Wf, Hf, hingeSign, estilo, wf, cw) : m.lambri ? folhaLambri(engine, m, Wf, Hf, hingeSign, wf, cw) : m.semVisor ? folhaLisa(engine, m, Wf, Hf, hingeSign, wf, cw, true) : folhaVisor(engine, m, Wf, Hf, hingeSign, baseY, wf, cw);
    if (secInfo) {   /* folha secundária: presa pelo ferrolho (fechada), ou aberta se el.folhaSecundariaAberta */
      const fs = folhaLisa(engine, m, secInfo.w, Hf, -hingeSign, wf, cw), yS = baseY + 0.003 + Hf / 2, sw2 = el.sentidoAbertura === 'tras' ? -1 : 1;
      const phiS = el.folhaSecundariaAberta ? Math.PI / 2 : 0, hxS = pos.x + ofX + ax * (secInfo.c - hingeSign * secInfo.w / 2), hzS = pos.y + ofZ + az * (secInfo.c - hingeSign * secInfo.w / 2);
      const u0x = hingeSign * ax * (secInfo.w / 2), u0z = hingeSign * az * (secInfo.w / 2), u1x = -Math.sin(ang) * sw2 * (secInfo.w / 2), u1z = Math.cos(ang) * sw2 * (secInfo.w / 2);
      fs.position.set(hxS + Math.cos(phiS) * u0x + Math.sin(phiS) * u1x, yS, hzS + Math.cos(phiS) * u0z + Math.sin(phiS) * u1z); fs.rotation.y = rotY - hingeSign * phiS * sw2;
      const pkS = { id: el.id, type: 'porta', ref: el, pos: { x: fs.position.x, y: yS, z: fs.position.z }, center: null, radius: Math.max(secInfo.w, Hf) / 2, obb: { half: { x: secInfo.w / 2, y: Hf / 2, z: 0.02 }, rotY: fs.rotation.y } };
      pkS.center = pkS.pos; engine.pickables.push(pkS); fs.traverse((o) => { if (o.isMesh) { o.userData.pick = pkS; o.userData.folhaSec330 = el.id; engine._pickMeshes.push(o); } });   /* [330ª] marca: o duplo clique nela abre/fecha só ela (js/portas-duas-folhas.js) */ engine._group.add(fs);
      /* mata-junta entre as folhas */
      const mj = new T.Mesh(new T.BoxGeometry(0.03, Hf, 0.006), mat(m.moldura.cor)); const xm = secInfo.c + hingeSign * secInfo.w / 2;
      mj.position.set(pos.x + ax * xm - Math.sin(ang) * (m.esp / 2 + 0.003), yS, pos.y + az * xm + Math.cos(ang) * (m.esp / 2 + 0.003)); mj.rotation.y = rotY; engine._group.add(mj);
    }
    const yF = baseY + (m.divisoria ? 0.004 : 0.003) + Hf / 2;
    const pk = { id: el.id, type: 'porta', ref: el, pos: { x: posF.x, y: yF, z: posF.y }, center: null, radius: Math.max(Wf, Hf) / 2, obb: { half: { x: Wf / 2, y: Hf / 2, z: 0.02 }, rotY } };
    pk.center = pk.pos; engine.pickables.push(pk); folha.traverse((o) => { if (o.isMesh) { o.userData.pick = pk; engine._pickMeshes.push(o); } }); folha.userData.pick = pk;
    engine._group.add(folha);
    if (!engine._doorRuntime) engine._doorRuntime = new Map();
    const alvo = (el.anguloAbertura != null) ? Math.max(0, Math.min(135, +el.anguloAbertura)) : (el.aberta ? 90 : 0);
    if (m.divisoria === 'correr') {
      /* folha sobreposta: corre ao longo da parede (do lado oposto à "dobradiça"), na face +z, 3 cm para fora */
      const zOff = prof / 2 + 0.03, base = { x: pos.x - Math.sin(ang) * zOff, z: pos.y + Math.cos(ang) * zOff };
      const curso = W, rt = { slide: { mesh: folha, base, ux: -hingeSign * ax, uz: -hingeSign * az, curso, y: yF, f: Math.min(90, alvo) / 90 }, porSlide: true };
      const f = rt.slide.f; folha.position.set(base.x + rt.slide.ux * curso * f, yF, base.z + rt.slide.uz * curso * f); folha.rotation.y = rotY;
      engine._doorRuntime.set(el.id, rt);
      return;
    }
    /* giro: usa a animação padrão do motor (dobradiça na borda da folha) */
    const phi = alvo * Math.PI / 180, hx = posF.x + ax * hingeSign * (Wf / 2), hz = posF.y + az * hingeSign * (Wf / 2);
    const sw = el.sentidoAbertura === 'tras' ? -1 : 1;   /* [223ª] lado para o qual a folha abre */
    const v0x = -hingeSign * ax * (Wf / 2), v0z = -hingeSign * az * (Wf / 2), v1x = -Math.sin(ang) * sw * (Wf / 2), v1z = Math.cos(ang) * sw * (Wf / 2);
    folha.position.set(hx + Math.cos(phi) * v0x + Math.sin(phi) * v1x, yF, hz + Math.cos(phi) * v0z + Math.sin(phi) * v1z); folha.rotation.y = rotY + hingeSign * phi * sw;
    engine._doorRuntime.set(el.id, { leafMesh: folha, pivotInfo: { pos: { x: posF.x, y: posF.y, angulo: ang }, largura: Wf, altura: Hf, baseY: yF - Hf / 2, rotY }, manetaMesh: null, anguloAtualAnim: alvo });
  }

  /** Por quadro: folha de correr (posição = base + direção ao longo da parede × curso × fração aberta). */
  function animar(engine, dt) {
    const portas = engine.mapData && engine.mapData.portas; if (!portas || !engine._doorRuntime) return;
    for (const el of portas) {
      const rt = engine._doorRuntime.get(el.id); if (!rt || !rt.slide) continue;
      const S = rt.slide, alvo = ((el.anguloAbertura != null) ? Math.max(0, Math.min(90, +el.anguloAbertura)) : (el.aberta ? 90 : 0)) / 90;
      const d = alvo - S.f; if (Math.abs(d) < 1e-3) { if (S.f === alvo) continue; S.f = alvo; } else S.f += Math.sign(d) * Math.min(Math.abs(d), 1.6 * Math.max(0, dt || 0));
      rt.anguloAtualAnim = S.f * 90;
      const x = S.base.x + S.ux * S.curso * S.f, z = S.base.z + S.uz * S.curso * S.f; S.mesh.position.set(x, S.y, z);
      const pk = S.mesh.userData.pick; if (pk) { pk.pos = { x, y: S.y, z }; pk.center = pk.pos; }
    }
  }

  /** [229ª] Folhas de giro em coordenadas da porta (m; x ao longo do vão, centro = 0) — MESMA conta de construir():
   *  [{ hx (dobradiça), w, hs (lado da dobradiça: +1 direita, −1 esquerda), ang (graus), e, principal }]. */
  function folhasGeo(door) {
    const m = MODELOS[door.tipo]; if (!m || (m.divisoria && m.divisoria !== 'giro')) return [];
    const W = door.largura || m.preset.largura, H = door.altura || m.preset.altura, hs = door.abertura === 'esquerda' ? -1 : 1;
    const ang = (door.anguloAbertura != null && door.anguloAbertura !== '') ? Math.max(0, Math.min(90, +door.anguloAbertura)) : (door.aberta ? 90 : 0);
    let Wf = m.divisoria ? W - 2 * 0.04 - 0.004 : W - 2 * m.marco - 0.004; void H;
    if (door.tipo === 'azul_visor_oval') Wf = Math.min(Wf, 0.96 * W / m.preset.largura);
    const e = m.divisoria ? 0.035 : m.esp;
    if (m.dupla) {
      const livre = Wf; let wP = livre * m.dupla.principal / (m.dupla.principal + m.dupla.secundaria), wS = livre - wP - 0.004;
      if (+door.larguraFolha2 > 0) { wS = Math.max(0.15, Math.min(livre - 0.35, +door.larguraFolha2)); wP = livre - wS - 0.004; }   /* [331ª] */
      return [{ hx: hs * livre / 2, w: wP, hs, ang, e, principal: true }, { hx: -hs * livre / 2, w: wS, hs: -hs, ang: door.folhaSecundariaAberta ? 90 : 0, e, principal: false }];
    }
    return [{ hx: hs * Wf / 2, w: Wf, hs, ang, e, principal: true }];
  }
  /** [229ª] "O desenho das portas no 2D deve corresponder ao 3D": cada folha de giro com a largura e a dobradiça reais (marco descontado),
   *  a espessura da folha na escala e o arco de cada uma; a folha estreita da porta dupla aparece fechada (ferrolho) ou aberta. */
  function desenhoGiro2D(ctx, door, larguraPx, cor) {
    const m = MODELOS[door.tipo], W = door.largura || m.preset.largura, k = larguraPx / W, sw = door.sentidoAbertura === 'tras' ? -1 : 1;
    if (sw < 0) ctx.scale(1, -1);
    const marco = m.divisoria ? 0.04 : m.marco;
    ctx.fillStyle = m.moldura ? '#' + m.moldura.cor.toString(16).padStart(6, '0') : cor;   /* ombreiras (marco) */
    [-1, 1].forEach((s) => ctx.fillRect(s * (W / 2 - marco / 2) * k - Math.max(1, marco * k) / 2, -3, Math.max(1, marco * k), 6));
    folhasGeo(door).forEach((f) => {
      const hx = f.hx * k, w = f.w * k, fechado = f.hs > 0 ? Math.PI : 0, aberto = Math.PI / 2, a = fechado + (aberto - fechado) * f.ang / 90, t = Math.max(1.5, f.e * k);
      ctx.strokeStyle = cor; ctx.lineWidth = f.principal ? 1.5 : 1; ctx.setLineDash(f.principal ? [4, 3] : [2, 3]);
      ctx.beginPath(); ctx.arc(hx, 0, w, Math.min(fechado, aberto), Math.max(fechado, aberto), false); ctx.stroke(); ctx.setLineDash([]);
      const ux = Math.cos(a), uy = Math.sin(a), nx = -uy * t / 2, ny = ux * t / 2;   /* folha = retângulo com a espessura real */
      ctx.beginPath(); ctx.moveTo(hx + nx, ny); ctx.lineTo(hx + ux * w + nx, uy * w + ny); ctx.lineTo(hx + ux * w - nx, uy * w - ny); ctx.lineTo(hx - nx, -ny); ctx.closePath();
      ctx.fillStyle = cor; ctx.fill(); ctx.lineWidth = 1; ctx.stroke();
    });
    if (sw < 0) ctx.scale(1, -1);
    return true;
  }

  /** Símbolo 2D: correr = folha tracejada deslocada + seta; vão = só as ombreiras; giro = folhas reais (desenhoGiro2D). */
  function desenho2D(ctx, door, larguraPx, cor) {
    const m = MODELOS[door.tipo]; if (!m) return false;
    if (!m.divisoria || m.divisoria === 'giro') return desenhoGiro2D(ctx, door, larguraPx, cor);
    const L = larguraPx, hs = door.abertura === 'esquerda' ? -1 : 1;
    ctx.strokeStyle = cor; ctx.lineWidth = 1.5;
    if (m.divisoria === 'vao') { ctx.beginPath(); ctx.moveTo(-L / 2, -4); ctx.lineTo(-L / 2, 4); ctx.moveTo(L / 2, -4); ctx.lineTo(L / 2, 4); ctx.stroke(); ctx.setLineDash([2, 3]); ctx.beginPath(); ctx.moveTo(-L / 2, 0); ctx.lineTo(L / 2, 0); ctx.stroke(); ctx.setLineDash([]); return true; }
    const f = ((door.anguloAbertura != null) ? +door.anguloAbertura : (door.aberta ? 90 : 0)) / 90, x0 = -L / 2 - hs * L * f;
    ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(x0, 5); ctx.lineTo(x0 + L, 5); ctx.stroke(); ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(0, 9); ctx.lineTo(-hs * L * 0.35, 9); ctx.lineTo(-hs * L * 0.28, 6); ctx.moveTo(-hs * L * 0.35, 9); ctx.lineTo(-hs * L * 0.28, 12); ctx.stroke();
    return true;
  }

  function registrar() {
    const D = window.DOOR_TYPES; if (!D) return false;
    Object.keys(MODELOS).forEach((k) => { if (!D[k]) D[k] = { label: MODELOS[k].label, color: MODELOS[k].cor ? '#' + MODELOS[k].cor.toString(16).padStart(6, '0') : '#bfc3c7', material: MODELOS[k].divisoria ? 'metal' : 'madeira', preset: MODELOS[k].preset }; });
    const MD = window.MetalDoors;
    if (MD && !MD._portasReaisHook) {
      MD._portasReaisHook = true;
      const p0 = MD.presetDe; MD.presetDe = function (tipo) { if (MODELOS[tipo]) return Object.assign({ colorRGB: null }, MODELOS[tipo].preset); return p0.call(this, tipo); };
      const d0 = MD.desenho2D; MD.desenho2D = function (ctx, door, larguraPx, cor) { if (MODELOS[door.tipo]) return desenho2D(ctx, door, larguraPx, cor); return d0.call(this, ctx, door, larguraPx, cor); };
    }
    return true;
  }
  if (!registrar()) document.addEventListener('DOMContentLoaded', registrar);

  const E = window.Engine3D;
  if (E && E.prototype && !E.prototype._portasReaisHook) {
    E.prototype._portasReaisHook = true;
    const b0 = E.prototype._buildDoorOrWindowMesh;
    E.prototype._buildDoorOrWindowMesh = function (el, kind, mapData) {
      if (kind === 'porta' && eh(el) && mapData && !this._moldeGeoAjustada('porta', 1, 1, 1)) {
        const antes = this._group ? this._group.children.length : 0;
        try { construir(this, el, mapData); } catch (e) { console.warn('[Portas reais]', e); return b0.call(this, el, kind, mapData); }
        try { this._applyGrupoOpacidadeDestaque(el, antes, this.mode === 'wireframe'); } catch (e) { /* ignora */ }
        return;
      }
      return b0.call(this, el, kind, mapData);
    };
    const a0 = E.prototype._updateDoorAnimations;
    E.prototype._updateDoorAnimations = function (dt) { const r = a0.call(this, dt); try { animar(this, dt); } catch (e) { /* ignora */ } return r; };
  }

  window.PortasReais = { MODELOS, eh, construir, animar, desenho2D, folhasGeo };
})();
