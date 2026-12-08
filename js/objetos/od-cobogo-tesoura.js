/* =====================================================================================================================
 * js/objetos/od-cobogo-tesoura.js — [253ª] COBOGÓ (bloco vazado) e TESOURA DE TELHADO (treliça de madeira).
 *
 * 1) COBOGÓ — pedido: "É um bloco vazado para entrada de luz, implemente algum jeito de poder colocá-lo no cenário como bloco único ou fazer
 *    uma parede com vários deles, no objeto parede." Fotos: escada com faixas de cobogó de concreto claro, quadriculado 3 × 3 (9 furos
 *    quadrados), juntas largas pintadas de cinza-escuro.
 *    (a) objeto 'cobogo': um bloco (ou um painel de colunas × linhas de blocos, com junta), vários desenhos, furos DE VERDADE (extrusão de
 *        THREE.Shape com holes — a luz e a vista passam pelos furos).
 *    (b) parede: Material › "Cobogó (blocos vazados)" (painel da parede; ou por Script: parede.material = 'cobogo'). A caixa da parede
 *        continua existindo para o motor (seleção, colisão, vãos de portas e janelas), mas fica invisível; cada trecho sólido vira blocos
 *        de cobogó — UMA InstancedMesh por trecho (1 chamada de desenho para todos os blocos) + UMA malha mesclada das juntas. O número de
 *        blocos é o inteiro mais próximo de (trecho ÷ módulo) e o bloco se ajusta (poucos %) para fechar o trecho sem sobra.
 *        Configurável: desenho, junta (cm), cor do bloco e cor da junta (parede.cobogo = { desenho, junta, corBloco, corJunta }).
 *    Medidas comerciais (pesquisa — fichas de insumo de orçamento, elemento vazado de concreto "quadriculado"): 1 furo 20 × 20 × 6,5 cm;
 *    16 furos 40 × 40 × 7 cm; 16 furos 33 × 33 × 10 cm; 16 furos 29 × 29 × 6 cm; 25 furos 50 × 50 × 5 cm; também 20 × 10 × 7 e 10 × 10 × 10.
 *    Desenhos clássicos de concreto/cerâmica: quadriculado, círculos ("bolinha"), losango/diamante, retangular de furos verticais.
 *    ESTIMADO pelas fotos: o bloco das fotos (3 × 3 furos) com 30 × 30 × 8 cm, borda de 1,8 cm e septos de 1,5 cm, junta de 1,5 cm cinza-
 *    escura (#3a3e41) e bloco cinza-claro (#e4dfd4); desenhos "círculos" e "losango" em 25 × 25 × 7 cm; retangular em 39 × 19 × 9 cm.
 *
 * 2) TESOURA DE TELHADO — pedido: "Implemente algum jeito de poder colocar no cenário a tesoura de telhado (ou treliça de madeira) para
 *    sustentar telhados." Foto: treliça de madeira de banzos paralelos (banzos de tábuas duplas, montantes e diagonais entre elas) sob telhas
 *    onduladas de fibrocimento. Objeto 'tesoura-telhado' com os tipos:
 *      simples  — tesoura simples: linha (banzo inferior), 2 pernas (banzo superior), pendural, 2 escoras, estribo de aço no pendural.
 *      howe     — tipo Howe: montantes verticais (tracionados) e diagonais inclinadas PARA a cumeeira (comprimidas) — a mais usada no Brasil.
 *      pratt    — tipo Pratt: montantes e diagonais inclinadas para FORA da cumeeira (tracionadas).
 *      fink     — tipo Fink ("W"): sem montantes, almas em W (pernas apoiadas no 1/4 e linha dividida em terços).
 *      paralela — treliça de banzos paralelos (como na foto): banzos de tábuas duplas, montantes e diagonais alternadas.
 *    Configurável: vão (Largura; com beiral, vão = largura − 2 × beiral), altura (Altura) ou INCLINAÇÃO (graus / %), número de painéis,
 *    seção das peças (Profundidade = espessura b da madeira; alturas h dos banzos e das almas), beiral, cobre-juntas (chapas de tábua nos
 *    nós), banzo duplo. Compatível com o objeto Telhado ('telha': obj.telha.inclinacao em graus, base = elevação): o botão "Copiar
 *    inclinação e altura do telhado mais próximo" iguala a inclinação e põe o topo das pernas, nos apoios, na base desse telhado.
 *    Pesquisa: seções usuais 6 × 12 cm (SINAPI: tesoura inteira para vão de 3 m — peças de 6 × 12, cobre-juntas de tábua 2,5 × 20 cm e
 *    estribo de chapa em "U"), 6 × 16 nas maiores; inclinações mínimas: telha cerâmica colonial/canal 25 %, francesa 30 %; fibrocimento
 *    ondulada ≥ 5° (9 %), recomendado 9–27 %; Howe = montantes tracionados e diagonais comprimidas, Pratt = o contrário.
 *    ESTIMADO pela foto: treliça paralela de 40 cm de altura, painéis de ~45 cm, banzos de 2 tábuas de 2,5 × 10 cm, almas de 5 × 7 cm.
 *
 * Convenções do ObjDet: frente = +z, base em y = 0, x = largura. Peças que se encostam nunca têm faces coplanares sobrepostas (espessuras
 * escalonadas de ≥ 1 mm por face; juntas recuadas). JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d);
  const lim = (v, a, b) => Math.max(a, Math.min(b, v));

  // ═══════════════════════════════════════ COBOGÓ ═══════════════════════════════════════
  /** Contorno retangular (anti-horário) centrado em (cx, cy). */
  function retPath(T, w, h, cx, cy, Classe) { const p = new (Classe || T.Path)(); p.moveTo(cx - w / 2, cy - h / 2); p.lineTo(cx + w / 2, cy - h / 2); p.lineTo(cx + w / 2, cy + h / 2); p.lineTo(cx - w / 2, cy + h / 2); p.lineTo(cx - w / 2, cy - h / 2); return p; }
  function poli(T, pts) { const p = new T.Path(); pts.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.lineTo(pts[0][0], pts[0][1]); return p; }
  /** Furos em grade nx × ny (borda e septo em metros, escalados com o bloco). */
  const grade = (nx, ny, borda, septo) => (T, a, b, k) => {
    const bo = borda * k, se = septo * k, fw = (a - 2 * bo - (nx - 1) * se) / nx, fh = (b - 2 * bo - (ny - 1) * se) / ny, out = [];
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) out.push(retPath(T, fw, fh, -a / 2 + bo + fw / 2 + i * (fw + se), -b / 2 + bo + fh / 2 + j * (fh + se)));
    return out;
  };
  const DESENHOS = {
    quadriculado9: { rotulo: 'Quadriculado 3 × 3 (9 furos) — o das fotos, 30 × 30 × 8 cm', w: 0.30, h: 0.30, d: 0.08, furos: grade(3, 3, 0.018, 0.015) },
    quadriculado16: { rotulo: 'Quadriculado 4 × 4 (16 furos) — 40 × 40 × 7 cm', w: 0.40, h: 0.40, d: 0.07, furos: grade(4, 4, 0.018, 0.012) },
    um_furo: { rotulo: 'Quadriculado 1 furo — 20 × 20 × 6,5 cm', w: 0.20, h: 0.20, d: 0.065, furos: grade(1, 1, 0.025, 0) },
    circulos: { rotulo: 'Círculos 2 × 2 ("bolinha") — 25 × 25 × 7 cm', w: 0.25, h: 0.25, d: 0.07,
      furos: (T, a, b) => { const r = Math.min(a, b) / 4 - Math.min(a, b) * 0.055, out = []; [-1, 1].forEach((sx) => [-1, 1].forEach((sy) => { const p = new T.Path(); p.absarc(sx * a / 4, sy * b / 4, r, 0, Math.PI * 2, false); out.push(p); })); return out; } },
    losango: { rotulo: 'Losango (diamante) com 4 triângulos — 25 × 25 × 7 cm', w: 0.25, h: 0.25, d: 0.07,
      furos: (T, a, b) => {
        const m = Math.min(a, b), ex = a / m, ey = b / m, R = m / 2 - m * 0.14, c = m / 2 - m * 0.08, L = 2 * c - (R + m * 0.08 * Math.SQRT2), out = [];
        out.push(poli(T, [[R * ex, 0], [0, R * ey], [-R * ex, 0], [0, -R * ey]]));
        if (L > m * 0.04) [[1, 1], [-1, 1], [-1, -1], [1, -1]].forEach(([sx, sy]) => out.push(poli(T, [[sx * c * ex, sy * c * ey], [sx * (c - L) * ex, sy * c * ey], [sx * c * ex, sy * (c - L) * ey]])));
        return out;
      } },
    retangular: { rotulo: 'Retangular de 3 furos verticais — 39 × 19 × 9 cm', w: 0.39, h: 0.19, d: 0.09, furos: grade(3, 1, 0.025, 0.025) },
    /* [359ª] "deve ser possível fazer uma parede de cobogó (com os vários tipos que tem)" — mais desenhos comuns (concreto e cerâmica): */
    veneziana: { rotulo: 'Veneziana (4 rasgos horizontais) — 30 × 30 × 7 cm', w: 0.30, h: 0.30, d: 0.07, furos: grade(1, 4, 0.022, 0.018) },
    colmeia: { rotulo: 'Colmeia (furo sextavado) — 23 × 20 × 7 cm', w: 0.23, h: 0.20, d: 0.07,
      furos: (T, a, b) => { const r = Math.min(a / 2 - a * 0.1, b / 1.732 - b * 0.06), pts = []; for (let i = 0; i < 6; i++) { const q = i * Math.PI / 3; pts.push([Math.cos(q) * r, Math.sin(q) * r * 0.866 / 0.866]); } return [poli(T, pts)]; } },
    cruz: { rotulo: 'Cruz (furo em "+") — 25 × 25 × 7 cm', w: 0.25, h: 0.25, d: 0.07,
      furos: (T, a, b) => { const m = Math.min(a, b), e = m * 0.12, L = m / 2 - m * 0.09; return [poli(T, [[-e, -L], [e, -L], [e, -e], [L, -e], [L, e], [e, e], [e, L], [-e, L], [-e, e], [-L, e], [-L, -e], [-e, -e]])]; } },
    ampulheta: { rotulo: 'Ampulheta / "X" (4 triângulos) — 25 × 25 × 7 cm', w: 0.25, h: 0.25, d: 0.07,
      furos: (T, a, b) => { const m = Math.min(a, b), c = m / 2 - m * 0.09, g = m * 0.07; return [[[0, g], [-c + g, c], [c - g, c]], [[0, -g], [c - g, -c], [-c + g, -c]], [[g, 0], [c, c - g], [c, -c + g]], [[-g, 0], [-c, -c + g], [-c, c - g]]].map((p) => poli(T, p)); } },
    folhas: { rotulo: 'Folhas / flor (4 pétalas) — 25 × 25 × 7 cm', w: 0.25, h: 0.25, d: 0.07,
      furos: (T, a, b) => { const m = Math.min(a, b), out = []; [0, 1, 2, 3].forEach((i) => { const q = Math.PI / 4 + i * Math.PI / 2, cx = Math.cos(q) * m * 0.2, cy = Math.sin(q) * m * 0.2, p = new T.Path(); p.absellipse(cx, cy, m * 0.15, m * 0.075, 0, Math.PI * 2, false, q); out.push(p); }); return out; } },
    /* [359ª] "Deve haver uma nova parede, com o tijolo de 6 furos [...] podendo dispor tanto lateralmente quanto com os furos voltados para fora"
       — tijolo cerâmico de 6 furos de 9 × 14 × 19 cm (o mais comum): com os FUROS PARA FORA a face é a de 14 × 9 com os 6 furos (2 × 3)
       atravessando a parede de 19 cm — ventilação, como nas fotos; DEITADO (lateralmente) a face é a de 19 × 9, lisa, e a parede tem 14 cm. */
    tijolo6_furos: { rotulo: 'Tijolo de 6 furos — com os furos para fora (14 × 9, parede de 19 cm)', w: 0.14, h: 0.09, d: 0.19, tijolo: true, furos: grade(3, 2, 0.008, 0.007) },
    tijolo6_deitado: { rotulo: 'Tijolo de 6 furos — deitado (face de 19 × 9, parede de 14 cm)', w: 0.19, h: 0.09, d: 0.14, tijolo: true, furos: () => [] },
  };
  const DESENHO_PADRAO = 'quadriculado9';
  const COR_BLOCO = '#e4dfd4', COR_JUNTA = '#3a3e41';
  const hexN = (s, d) => { const v = parseInt(String(s || '').replace('#', ''), 16); return Number.isFinite(v) ? v : d; };

  /** Forma do bloco (contorno + furos) com a largura a e a altura b (o desenho escala com o bloco). */
  function formaBloco(T, des, a, b) {
    const sh = retPath(T, a, b, 0, 0, T.Shape), k = Math.min(a / des.w, b / des.h);
    des.furos(T, a, b, k).forEach((f) => sh.holes.push(f));
    return sh;
  }
  /** Textura de concreto (granulado e poros), compartilhada. */
  let _texConcreto = null;
  function texConcreto(T) {
    if (_texConcreto) return _texConcreto;
    const N = 128, cv = document.createElement('canvas'); cv.width = cv.height = N; const g = cv.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 1600; i++) { const v = 200 + Math.floor(Math.random() * 55); g.fillStyle = 'rgba(' + v + ',' + v + ',' + (v - 6) + ',0.5)'; g.fillRect(Math.random() * N, Math.random() * N, 1.5, 1.5); }
    for (let i = 0; i < 60; i++) { g.fillStyle = 'rgba(90,90,90,0.25)'; g.beginPath(); g.arc(Math.random() * N, Math.random() * N, 0.6 + Math.random(), 0, 7); g.fill(); }
    _texConcreto = new T.CanvasTexture(cv); _texConcreto.wrapS = _texConcreto.wrapT = T.RepeatWrapping; return _texConcreto;
  }
  const cobCfg = (o) => Object.assign({ colunas: 1, linhas: 1, junta: 0.015, corJunta: COR_JUNTA }, (o && o.cobogo) || {});

  function construirCobogo(P, c, desId) {
    const { K, T, W, H, D, obj, cor } = c, s = cobCfg(obj), des = DESENHOS[desId] || DESENHOS[DESENHO_PADRAO];
    const nx = Math.max(1, Math.round(num(s.colunas, 1))), ny = Math.max(1, Math.round(num(s.linhas, 1))), j = (nx > 1 || ny > 1) ? lim(num(s.junta, 0.015), 0, 0.06) : 0;
    const bw = Math.max(0.02, (W - (nx - 1) * j) / nx), bh = Math.max(0.02, (H - (ny - 1) * j) / ny);
    const corB = cor != null ? cor : hexN(COR_BLOCO, 0xe4dfd4);
    const mat = K.textura('cobogoConcreto_' + K.hex(corB, 0xe4dfd4).toString(16), (g, w, h) => {
      const cB = K.hex(corB, 0xe4dfd4); g.fillStyle = '#' + cB.toString(16).padStart(6, '0'); g.fillRect(0, 0, w, h);
      for (let i = 0; i < 900; i++) { g.fillStyle = Math.random() < 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.08)'; g.fillRect(Math.random() * w, Math.random() * h, 1.5, 1.5); }
    }, 64, 64, { roughness: 0.92, metalness: 0 });
    const sh = formaBloco(T, des, bw, bh);
    for (let i = 0; i < nx; i++) for (let k = 0; k < ny; k++) P.extrudar(sh, D, -W / 2 + bw / 2 + i * (bw + j), bh / 2 + k * (bh + j), 0, mat, { curva: 12 });
    if (j > 0) {
      /* juntas recuadas 5 mm (horizontais) e 7 mm (verticais) das faces: nunca coplanares com o bloco nem entre si; entram 1 mm nos blocos */
      const mj = K.pintado(hexN(s.corJunta, 0x3a3e41));
      for (let k = 1; k < ny; k++) P.caixa(W, j + 0.002, Math.max(0.005, D - 0.01), 0, k * (bh + j) - j / 2, 0, mj, { semArred: true });
      for (let i = 1; i < nx; i++) for (let k = 0; k < ny; k++) P.caixa(j + 0.002, bh, Math.max(0.004, D - 0.014), -W / 2 + i * (bw + j) - j / 2, bh / 2 + k * (bh + j), 0, mj, { semArred: true });
    }
  }

  // ─────────────────────────── parede de cobogó ───────────────────────────
  function specParede(w) {
    if (!w || (w.material !== 'cobogo' && w.material !== 'tijolo6') || w.divisoria) return null;
    const c = w.cobogo || {}, t6 = w.material === 'tijolo6';   /* [359ª] tijolo de 6 furos aparente: os mesmos blocos (instâncias), cor de barro e argamassa clara */
    const id = t6 ? (c.desenho === 'tijolo6_furos' ? 'tijolo6_furos' : 'tijolo6_deitado') : (DESENHOS[c.desenho] && !DESENHOS[c.desenho].tijolo ? c.desenho : DESENHO_PADRAO);
    return { id, des: DESENHOS[id], junta: lim(num(c.junta, t6 ? 0.01 : 0.015), 0, 0.06), corBloco: w.colorRGB ? (w.colorRGB[0] << 16) | (w.colorRGB[1] << 8) | w.colorRGB[2] : hexN(c.corBloco, t6 ? 0xb9603a : 0xe4dfd4), corJunta: hexN(c.corJunta, t6 ? 0xb8b0a4 : 0x3a3e41) };
  }
  /** Blocos × linhas que cabem num trecho de comprimento L e altura Hs. */
  function grade2(s, L, Hs) { const nx = Math.max(1, Math.round(L / (s.des.w + s.junta))), ny = Math.max(1, Math.round(Hs / (s.des.h + s.junta))); return { nx, ny, cw: L / nx, ch: Hs / ny }; }
  const _geoCache = new Map();
  function geoBlocoParede(T, s, bw, bh, esp) {
    const ch = [s.id, bw.toFixed(4), bh.toFixed(4), esp.toFixed(4)].join('|');
    let g = _geoCache.get(ch); if (g) return g;
    g = new T.ExtrudeGeometry(formaBloco(T, s.des, bw, bh), { depth: esp, bevelEnabled: false, curveSegments: 10 });
    g.translate(0, 0, -esp / 2); g.rotateY(Math.PI / 2);   /* extrusão → x local da caixa (espessura); forma → (z ao longo da parede, y) */
    g.userData = { cobogoCache: true }; _geoCache.set(ch, g); if (_geoCache.size > 200) _geoCache.delete(_geoCache.keys().next().value);
    return g;
  }
  function mesclarCaixas(T, cx) {
    const pos = [], nor = [], idx = []; let base = 0;
    cx.forEach((c) => {
      if (!(c.w > 0 && c.h > 0 && c.d > 0)) return; const g = new T.BoxGeometry(c.w, c.h, c.d); g.translate(c.x, c.y, c.z);
      const Pp = g.attributes.position.array, N = g.attributes.normal.array, I = g.index.array;
      for (let i = 0; i < Pp.length; i++) { pos.push(Pp[i]); nor.push(N[i]); }
      for (let i = 0; i < I.length; i++) idx.push(I[i] + base);
      base += Pp.length / 3; g.dispose();
    });
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); geo.setIndex(idx); geo.computeBoundingSphere(); return geo;
  }
  /** Um trecho sólido de parede (caixa do motor: x = espessura, y = altura, z = comprimento) → blocos instanciados + juntas mescladas. */
  function montarTrecho(engine, w, mesh, s) {
    const T = engine.THREE, pk = mesh.userData.pick, half = pk.half, L = half.z * 2, Hs = half.y * 2, esp = half.x * 2;
    if (L < 0.02 || Hs < 0.02) return null;
    const wf = engine.mode === 'wireframe', cw = 0x78c8ff, j = s.junta, G = grade2(s, L, Hs), bw = Math.max(0.01, G.cw - j), bh = Math.max(0.01, G.ch - j);
    const matB = wf ? new T.MeshBasicMaterial({ color: cw, wireframe: true }) : new T.MeshStandardMaterial({ color: s.corBloco, map: texConcreto(T), roughness: 0.93, metalness: 0 });
    const inst = new T.InstancedMesh(geoBlocoParede(T, s, bw, bh, esp), matB, G.nx * G.ny), m4 = new T.Matrix4();
    let n = 0; for (let k = 0; k < G.ny; k++) for (let i = 0; i < G.nx; i++) inst.setMatrixAt(n++, m4.makeTranslation(0, -Hs / 2 + G.ch / 2 + k * G.ch, -L / 2 + G.cw / 2 + i * G.cw));
    inst.instanceMatrix.needsUpdate = true; if (inst.computeBoundingSphere) { inst.computeBoundingBox(); inst.computeBoundingSphere(); } else inst.frustumCulled = false;   /* esfera de todos os blocos (senão o recorte de câmera usaria a de 1 bloco) */
    const grupo = new T.Group(); grupo.position.copy(mesh.position); grupo.rotation.copy(mesh.rotation); grupo.userData.cobogoParede = true;
    const ajeita = (m) => { m.userData.pick = pk; m.userData.cobogoParede = true; m.castShadow = true; m.receiveShadow = true; grupo.add(m); if (engine._pickMeshes) engine._pickMeshes.push(m); };
    ajeita(inst);
    if (j > 0.0005) {
      /* juntas: faixas horizontais no comprimento todo (recuadas 5 mm) e verticais entre elas (recuadas 7 mm: as faces nunca coincidem) */
      const cx = [], dH = Math.max(0.004, esp - 0.01), dV = Math.max(0.003, esp - 0.014);
      for (let k = 0; k <= G.ny; k++) { const y = -Hs / 2 + k * G.ch, y0 = k === 0 ? -Hs / 2 : y - j / 2 - 0.001, y1 = k === G.ny ? Hs / 2 : y + j / 2 + 0.001; cx.push({ w: dH, h: y1 - y0, d: L, x: 0, y: (y0 + y1) / 2, z: 0 }); }
      for (let i = 0; i <= G.nx; i++) {
        const z = -L / 2 + i * G.cw, z0 = i === 0 ? -L / 2 : z - j / 2 - 0.001, z1 = i === G.nx ? L / 2 : z + j / 2 + 0.001;
        for (let k = 0; k < G.ny; k++) cx.push({ w: dV, h: bh, d: z1 - z0, x: 0, y: -Hs / 2 + G.ch / 2 + k * G.ch, z: (z0 + z1) / 2 });
      }
      ajeita(new T.Mesh(mesclarCaixas(T, cx), wf ? matB : new T.MeshLambertMaterial({ color: s.corJunta })));
    }
    engine._group.add(grupo);
    return grupo;
  }
  /** Percorre as caixas de parede: as de material 'cobogo' ficam invisíveis e ganham os blocos. */
  function aplicarParedes(engine) {
    if (!engine || !engine._group || !engine.THREE) return 0;
    let n = 0;
    const caixas = (engine._pickMeshes || []).filter((m) => m.isMesh && !m.isInstancedMesh && m.userData && !m.userData.cobogoParede && !m.userData._cobOk && !m.userData.divisoria && m.userData.pick && m.userData.pick.type === 'wall' && m.userData.pick.ref && (m.userData.pick.ref.material === 'cobogo' || m.userData.pick.ref.material === 'tijolo6') && m.userData.pick.half);
    caixas.forEach((m) => {
      const w = m.userData.pick.ref, s = specParede(w); if (!s) return;
      m.userData._cobOk = true;
      if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => { x.visible = false; });
      m.castShadow = false;
      try { if (montarTrecho(engine, w, m, s)) n++; } catch (e) { console.warn('[Cobogó]', e); }
    });
    if (n && engine._setupWallOcclusionMeshes) try { engine._setupWallOcclusionMeshes(); } catch (e) { /* ignora */ }
    return n;
  }

  /* painel da parede (Material e cor › Cobogó) */
  function painelParede(w) {
    if (!w || (w.material !== 'cobogo' && w.material !== 'tijolo6')) return '<div id="cob-sec"></div>';
    const s = specParede(w) || { id: DESENHO_PADRAO, des: DESENHOS[DESENHO_PADRAO], junta: 0.015 }, c = w.cobogo || {}, t6 = w.material === 'tijolo6';
    const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1), Hs = +w.height || 2.6, G = grade2(s, L, Hs);
    const ops = Object.keys(DESENHOS).filter((k) => !!DESENHOS[k].tijolo === t6).map((k) => '<option value="' + k + '"' + (k === s.id ? ' selected' : '') + '>' + DESENHOS[k].rotulo + '</option>').join('');
    return '<div id="cob-sec" style="display:flex;flex-direction:column;gap:2px">'
      + '<label class="map-panel-field" title="' + (t6 ? 'Como o tijolo de 6 furos é assentado: deitado (face lisa de 19 × 9 cm) ou com os furos para fora (face de 14 × 9 com os 6 furos — passa ar e luz)' : 'Desenho do bloco vazado (os furos atravessam o bloco: passam luz e vista)') + '"><span>' + (t6 ? 'Disposição do tijolo' : 'Desenho do cobogó') + '</span><select id="cob-des">' + ops + '</select></label>'
      + '<label class="map-panel-field" title="Espessura da junta de argamassa entre os blocos (0 = blocos encostados)"><span>Junta (cm)</span><input type="number" id="cob-junta" min="0" max="6" step="0.1" value="' + +(s.junta * 100).toFixed(2) + '"></label>'
      + '<label class="map-panel-field" style="flex-direction:row;align-items:center;gap:6px" title="Cor da junta (nas fotos, cinza-escuro)"><span style="flex:1">Cor da junta</span><input type="color" id="cob-cor-junta" value="' + (c.corJunta || (t6 ? '#b8b0a4' : COR_JUNTA)) + '"></label>'
      + '<div style="font-size:11px;opacity:.75">Bloco de ' + Math.round(s.des.w * 1000) / 10 + ' × ' + Math.round(s.des.h * 1000) / 10 + ' × ' + Math.round(s.des.d * 1000) / 10 + ' cm · esta parede: ≈ ' + G.nx + ' × ' + G.ny + ' blocos (o bloco se ajusta para fechar o trecho sem sobra; portas e janelas cortam o vão normalmente). A "Cor" abaixo tinge os blocos.</div>'
      + '</div>';
  }
  function wireParede(panel, w, salvar) {
    const refazer = () => { const sec = panel.querySelector('#cob-sec'); if (sec) { sec.outerHTML = painelParede(w); wireParede(panel, w, salvar); } };
    const ms = panel.querySelector('#wall-mat');
    if (ms && !ms._cobLigado) {
      ms._cobLigado = true;
      ms.addEventListener('change', () => {   /* roda depois do onchange do mapview (que já gravou w.material) */
        if (w.material === 'tijolo6' && (!w.cobogo || !(DESENHOS[w.cobogo.desenho] || {}).tijolo)) w.cobogo = { desenho: 'tijolo6_deitado', junta: 0.01, corJunta: '#b8b0a4' };   /* [359ª] tijolo de 6 furos */
        if (w.material === 'cobogo' && w.cobogo && (DESENHOS[w.cobogo.desenho] || {}).tijolo) w.cobogo = null;
        if (w.material === 'cobogo' || w.material === 'tijolo6') {
          if (!w.cobogo) w.cobogo = { desenho: DESENHO_PADRAO, junta: 0.015, corJunta: COR_JUNTA };
          if (w._espAntesCobogo == null) w._espAntesCobogo = w.espessura || 0.12;
          w.espessura = (DESENHOS[w.cobogo.desenho] || DESENHOS[DESENHO_PADRAO]).d;
        } else if (w._espAntesCobogo != null) { w.espessura = w._espAntesCobogo; delete w._espAntesCobogo; }
        const fe = panel.querySelector('#wall-esp'); if (fe) fe.value = (+w.espessura || 0.12).toFixed(3).replace(/0+$/, '').replace(/\.$/, '');
        salvar(); refazer();
      });
    }
    const up = (p) => { w.cobogo = Object.assign({}, w.cobogo || {}, p); salvar(); };
    panel.querySelector('#cob-des')?.addEventListener('change', (e) => { up({ desenho: e.target.value }); w.espessura = DESENHOS[e.target.value].d; const fe = panel.querySelector('#wall-esp'); if (fe) fe.value = w.espessura; salvar(); refazer(); });
    panel.querySelector('#cob-junta')?.addEventListener('change', (e) => { const v = parseFloat(String(e.target.value).replace(',', '.')); if (Number.isFinite(v)) { up({ junta: lim(v, 0, 6) / 100 }); refazer(); } });
    panel.querySelector('#cob-cor-junta')?.addEventListener('input', (e) => up({ corJunta: e.target.value }));
  }

  // ═══════════════════════════════════════ TESOURA DE TELHADO ═══════════════════════════════════════
  const TIPOS_TES = { simples: 'Tesoura simples (pendural e escoras)', howe: 'Howe', pratt: 'Pratt', fink: 'Fink ("W")', paralela: 'Banzos paralelos (como na foto)' };
  const PAD_TES = { paineis: 0, hBanzo: 0.16, hLinha: 0, hAlma: 0.12, beiral: 0, cobreJuntas: true, banzoDuplo: false, tabua: 0.025 };
  const PAD_TES_MOD = { simples: { hBanzo: 0.12, hAlma: 0.12 }, paralela: { hBanzo: 0.10, hAlma: 0.07, banzoDuplo: true, cobreJuntas: false } };
  const tesCfg = (o) => { const m = (o && o.modelo) || 'paralela'; return Object.assign({}, PAD_TES, PAD_TES_MOD[m] || {}, (o && o.tesoura) || {}); };
  /** Geometria do triângulo: centro das pernas no apoio (x = ±V/2, y = hL/2) até a cumeeira; topo da perna na cumeeira = H. */
  function triGeo(V, H, hL, hP) {
    let yA = H - hP / 2, a = 0;
    for (let i = 0; i < 6; i++) { a = Math.atan2(Math.max(0.01, yA - hL / 2), V / 2); yA = H - hP / (2 * Math.cos(a)); }
    return { yA, a };
  }
  const alturaPara = (V, incGraus, hL, hP) => { const a = lim(incGraus, 1, 75) * Math.PI / 180; return hL / 2 + (V / 2) * Math.tan(a) + hP / (2 * Math.cos(a)); };
  const nPaineis = (s, V, tipo) => { let n = Math.round(num(s.paineis, 0)); if (!(n >= 2)) n = tipo === 'paralela' ? Math.max(2, Math.round(V / 0.45)) : Math.max(4, 2 * Math.round(V / 2.4)); if (tipo !== 'paralela' && n % 2) n++; return Math.min(60, n); };

  /** Barra retangular entre dois pontos do plano (x, y): seção h (no plano) × t (espessura em z). */
  function barra(P, a, b, h, t, z, mat) { const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); if (L < 1e-3) return; P.caixa(L, h, t, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z, mat, { rz: Math.atan2(dy, dx), semArred: true }); }
  /** Recorta um polígono no semiplano y ≥ y0 (Sutherland–Hodgman). */
  function cortaY(pts, y0) {
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      const A = pts[i], B = pts[(i + 1) % pts.length], ia = A[1] >= y0, ib = B[1] >= y0;
      if (ia) out.push(A);
      if (ia !== ib) { const t = (y0 - A[1]) / (B[1] - A[1]); out.push([A[0] + (B[0] - A[0]) * t, y0]); }
    }
    return out;
  }
  function prisma(P, T, pts, t, z, mat) { if (pts.length < 3) return; const sh = new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y))); P.extrudar(sh, t, 0, 0, z, mat, {}); }

  function construirTesoura(P, c, tipo) {
    const { K, T, W, H, D, obj, cor } = c, s = tesCfg(Object.assign({}, obj, { modelo: tipo }));
    const mad = K.madeira(cor != null ? cor : (tipo === 'paralela' ? 0xd2bfa0 : 0xc49a6c)), aco = K.pintado(0x5d6166), t = Math.max(0.02, D);
    const hP = lim(num(s.hBanzo, 0.16), 0.03, 0.5), hL = lim(num(s.hLinha, 0) || hP, 0.03, 0.5), hA = lim(num(s.hAlma, 0.12), 0.02, 0.5);
    if (tipo === 'paralela') {
      /* banzos paralelos (horizontais); com banzo duplo, cada banzo = 2 tábuas e as almas passam entre elas (como na foto) */
      const n = nPaineis(s, W, tipo), duplo = s.banzoDuplo !== false, tb = lim(num(s.tabua, 0.025), 0.012, t / 2.5), hB = Math.min(hP, H / 3);
      const tA = duplo ? Math.max(0.012, t - 2 * tb - 0.002) : t - 0.006, yb = hB / 2, yt = H - hB / 2;
      if (duplo) [-1, 1].forEach((k) => { const z = k * (tA / 2 + 0.001 + tb / 2); P.caixa(W, hB, tb, 0, yb, z, mad, { semArred: true }); P.caixa(W, hB, tb, 0, yt, z, mad, { semArred: true }); });
      else { P.caixa(W, hB, t, 0, yb, 0, mad, { semArred: true }); P.caixa(W, hB, t, 0, yt, 0, mad, { semArred: true }); }
      const x = (i) => -W / 2 + hA / 2 + i * (W - hA) / n, y0 = duplo ? 0.002 : yb, y1 = duplo ? H - 0.002 : yt;
      for (let i = 0; i <= n; i++) barra(P, [x(i), y0], [x(i), y1], hA, tA, 0, mad);                                   /* montantes */
      for (let i = 0; i < n; i++) barra(P, [x(i), i % 2 ? yt : yb], [x(i + 1), i % 2 ? yb : yt], hA * 0.9, tA - 0.004, 0, mad);   /* diagonais alternadas */
      return;
    }
    /* ── tesouras triangulares ── */
    const b = lim(num(s.beiral, 0), 0, W / 3), V = Math.max(0.5, W - 2 * b), { yA, a } = triGeo(V, H, hL, hP), tg = Math.tan(a), tP = t - 0.002;
    const yPerna = (x) => hL / 2 + (V / 2 - Math.abs(x)) * tg;   /* centro da perna em x (|x| ≤ V/2) */
    P.caixa(V, hL, t, 0, hL / 2, 0, mad, { semArred: true });                                                            /* linha (banzo inferior) */
    [-1, 1].forEach((k) => {                                                                                              /* pernas, cortadas a prumo na cumeeira e assentadas na linha */
      const x0 = -(V / 2 + b), off = hP / (2 * Math.cos(a)), y0c = hL / 2 - b * tg;
      let pts = [[x0, y0c - off], [0, yA - off], [0, yA + off], [x0, y0c + off]];
      if (b < 0.005) pts = cortaY(pts, 0);
      prisma(P, T, pts.map(([x, y]) => [k * x, y]), tP, 0, mad);
    });
    const tV = t - 0.006, tD = t - 0.010, n = nPaineis(s, V, tipo), xs = (i) => -V / 2 + i * V / n, base = (x) => [x, hL / 2], topo = (x) => [x, yPerna(x)];
    let pendural = false;
    if (tipo === 'simples') {
      barra(P, base(0), [0, yA], hA, tV, 0, mad); pendural = true;
      [-1, 1].forEach((k) => barra(P, [0, hL / 2 + hA * 0.4], topo(k * V / 4), hA, tD, 0, mad));                          /* escoras */
    } else if (tipo === 'fink') {
      [-1, 1].forEach((k) => { barra(P, topo(k * V / 4), base(k * V / 6), hA, tV, 0, mad); barra(P, base(k * V / 6), [0, yA], hA, tD, 0, mad); });
    } else {
      for (let i = 1; i < n; i++) barra(P, base(xs(i)), i === n / 2 ? [0, yA] : topo(xs(i)), hA, tV, 0, mad);            /* montantes (o do meio = pendural) */
      pendural = true;
      for (let i = 1; i < n / 2; i++) [-1, 1].forEach((k) => {
        const xo = k * Math.abs(xs(i)), xi = k * Math.abs(xs(i + 1));                                                    /* nó externo / interno (mais perto da cumeeira) */
        if (tipo === 'howe') barra(P, base(xo), Math.abs(xi) < 1e-6 ? [0, yA] : topo(xi), hA, tD, 0, mad);                 /* sobe para a cumeeira */
        else barra(P, base(xi), topo(xo), hA, tD, 0, mad);                                                                /* Pratt: sobe para fora */
      });
    }
    if (s.cobreJuntas !== false) {
      /* cobre-juntas de tábua (2,5 cm) nas duas faces, 1 mm afastados das peças: nos apoios e na cumeeira */
      const e = 0.025, zf = t / 2 + 0.001 + e / 2;
      [-1, 1].forEach((f) => {
        [-1, 1].forEach((k) => P.caixa(Math.min(0.4, V / 6), hL + 0.06, e, k * (V / 2 - Math.min(0.4, V / 6) / 2), (hL + 0.06) / 2, f * zf, mad, { semArred: true }));
        prisma(P, T, [[-0.14, yA - 0.26], [0.14, yA - 0.26], [0.14, yA - 0.06 - 0.14 * tg], [0, yA - 0.06], [-0.14, yA - 0.06 - 0.14 * tg]], e, f * zf, mad);
      });
    }
    if (pendural) {
      /* estribo de chapa em "U" abraçando a linha no pé do pendural (chapa de 5 cm, 3/16") */
      const ch = 0.005, yb0 = -0.001 - ch, yb1 = hL + 0.09;   /* chapas laterais 1 mm afastadas das faces; a de baixo só entre elas (sem faces coplanares) */
      [-1, 1].forEach((f) => P.caixa(0.05, yb1 - yb0, ch, 0, (yb0 + yb1) / 2, f * (t / 2 + 0.001 + ch / 2), aco, { semArred: true }));
      P.caixa(0.05, ch, t + 0.002, 0, -0.001 - ch / 2, 0, aco, { semArred: true });
    }
  }

  // ─────────────────────────── registros ObjDet ───────────────────────────
  if (!window.ObjDet) { window.CobogoParede = { DESENHOS, specParede, aplicar: aplicarParedes, painelHtml: painelParede, wirePainel: wireParede }; return; }
  const { registrar } = window.ObjDet;

  /* Cobogó */
  const modelosCob = {};
  Object.keys(DESENHOS).forEach((k) => {
    const d = DESENHOS[k];
    modelosCob[k] = { rotulo: d.rotulo, info: 'Bloco vazado (os furos atravessam); em Colunas × Linhas vira um painel com junta', w: d.w, d: d.d, h: d.h, y0: 0,
      medidasPara: (o) => { const s = cobCfg(o), nx = Math.max(1, Math.round(num(s.colunas, 1))), ny = Math.max(1, Math.round(num(s.linhas, 1))), j = (nx > 1 || ny > 1) ? lim(num(s.junta, 0.015), 0, 0.06) : 0; return { w: nx * d.w + (nx - 1) * j, h: ny * d.h + (ny - 1) * j }; },
      build: (P, c) => construirCobogo(P, c, k) };
  });
  registrar('cobogo', {
    rotulo: 'Cobogó (bloco vazado)', padrao: DESENHO_PADRAO, modelos: modelosCob,
    painelExtra: (obj) => {
      const s = cobCfg(obj), campo = (rot, id, val, ex, tit) => '<label class="map-panel-field" title="' + (tit || '') + '"><span>' + rot + '</span><input type="number" step="any" id="' + id + '" value="' + val + '"' + (ex || '') + '></label>';
      return '<div class="map-panel-section"><div class="map-panel-section-title">▦ Cobogó</div>'
        + campo('Colunas', 'cob-nx', Math.round(num(s.colunas, 1)), ' min="1" max="60" step="1"', 'Quantos blocos na horizontal (1 = bloco único)')
        + campo('Linhas', 'cob-ny', Math.round(num(s.linhas, 1)), ' min="1" max="60" step="1"', 'Quantos blocos na vertical')
        + campo('Junta (cm)', 'cob-j', +(num(s.junta, 0.015) * 100).toFixed(2), ' min="0" max="6" step="0.1"', 'Argamassa entre os blocos (só no painel)')
        + '<label class="map-panel-field" style="flex-direction:row;align-items:center;gap:6px"><span style="flex:1">Cor da junta</span><input type="color" id="cob-cj" value="' + (s.corJunta || COR_JUNTA) + '"></label>'
        + '<div style="font-size:11px;opacity:.75">Para uma parede inteira de cobogó: selecione a parede › Material › "Cobogó (blocos vazados)".</div></div>';
    },
    wireExtra: (panel, obj, ctx, salvar) => {
      const up = (p, medidas) => {
        const nv = Object.assign({}, cobCfg(obj), p), patch = { cobogo: nv };
        if (medidas) { const d = DESENHOS[obj.modelo] || DESENHOS[DESENHO_PADRAO], nx = Math.max(1, Math.round(nv.colunas)), ny = Math.max(1, Math.round(nv.linhas)), j = (nx > 1 || ny > 1) ? nv.junta : 0; patch.largura = +(nx * d.w + (nx - 1) * j).toFixed(4); patch.altura = +(ny * d.h + (ny - 1) * j).toFixed(4); }
        salvar(patch);
      };
      const n = (id, fn) => panel.querySelector('#' + id)?.addEventListener('change', (e) => { const v = parseFloat(String(e.target.value).replace(',', '.')); if (Number.isFinite(v)) fn(v); });
      n('cob-nx', (v) => up({ colunas: lim(Math.round(v), 1, 60) }, true)); n('cob-ny', (v) => up({ linhas: lim(Math.round(v), 1, 60) }, true)); n('cob-j', (v) => up({ junta: lim(v, 0, 6) / 100 }, true));
      panel.querySelector('#cob-cj')?.addEventListener('input', (e) => up({ corJunta: e.target.value }));
    },
  });

  /* Tesoura de telhado */
  const md = (tipo, rot, info, V, inc, hP, hL, t, y0, extraH) => ({ rotulo: rot, info, w: V, d: t, h: extraH || +alturaPara(V, inc, hL, hP).toFixed(4), y0, build: (P, c) => construirTesoura(P, c, tipo) });
  registrar('tesoura-telhado', {
    /* [253ª] padrão = banzos paralelos, o tipo da foto de referência */
    rotulo: 'Tesoura de telhado (treliça de madeira)', padrao: 'paralela', semEmpilhar: true,
    modelos: {
      simples: md('simples', 'Tesoura simples — linha, pernas, pendural e 2 escoras (vão 4 m, 30 %, peças 6 × 12 cm)', 'Telha cerâmica: inclinação ≥ 25–30 %', 4.0, Math.atan(0.30) * 180 / Math.PI, 0.12, 0.12, 0.06, 2.6),
      howe: md('howe', 'Tesoura Howe — montantes e diagonais para a cumeeira (vão 6 m, 30 %, banzos 6 × 16, almas 6 × 12 cm)', 'A mais usada no Brasil em telhados de madeira', 6.0, Math.atan(0.30) * 180 / Math.PI, 0.16, 0.16, 0.06, 2.6),
      pratt: md('pratt', 'Tesoura Pratt — montantes e diagonais para fora (vão 6 m, 30 %, banzos 6 × 16, almas 6 × 12 cm)', 'Diagonais tracionadas, montantes comprimidos', 6.0, Math.atan(0.30) * 180 / Math.PI, 0.16, 0.16, 0.06, 2.6),
      fink: md('fink', 'Tesoura Fink ("W") — almas em W, sem montantes (vão 8 m, 30 %, banzos 6 × 16, almas 6 × 12 cm)', 'Pernas apoiadas no 1/4, linha dividida em terços', 8.0, Math.atan(0.30) * 180 / Math.PI, 0.16, 0.16, 0.06, 2.6),
      paralela: md('paralela', 'Treliça de banzos paralelos — tábuas duplas, montantes e diagonais (como na foto: vão 4 m, 40 cm de altura)', 'Para telhas de fibrocimento com pouca inclinação (≥ 5°)', 4.0, 0, 0.10, 0.10, 0.102, 2.6, 0.40),
    },
    painelExtra: (obj) => {
      const s = tesCfg(obj), tipo = obj.modelo || 'paralela', m = (window.ObjDet.REG['tesoura-telhado'].modelos[tipo]) || {};
      const W = obj.largura || m.w, H = obj.altura || m.h, campo = (rot, id, val, ex, tit) => '<label class="map-panel-field" title="' + (tit || '') + '"><span>' + rot + '</span><input type="number" step="any" id="' + id + '" value="' + val + '"' + (ex || '') + '></label>';
      let h = '<div class="map-panel-section"><div class="map-panel-section-title">⏶ Tesoura de telhado</div>';
      if (tipo !== 'paralela') {
        const hP = num(s.hBanzo, 0.16), hL = num(s.hLinha, 0) || hP, b = num(s.beiral, 0), V = Math.max(0.5, W - 2 * b), g = triGeo(V, H, hL, hP), inc = g.a * 180 / Math.PI;
        h += campo('Vão livre — apoio a apoio (m)', 'tes-vao', +V.toFixed(3), ' min="0.5" max="40"', 'Distância entre os apoios (= Largura − 2 × beiral)')
          + campo('Inclinação do telhado (graus)', 'tes-inc', +inc.toFixed(2), ' min="1" max="75" step="0.5"', 'Inclinação das pernas (a água do telhado). Muda a Altura da tesoura.')
          + '<div style="font-size:11px;opacity:.75;margin:-2px 0 4px">= ' + (Math.tan(g.a) * 100).toFixed(1) + ' % · telha cerâmica colonial/canal ≥ 25 %, francesa ≥ 30 %; fibrocimento ondulada ≥ 9 % (5°), recomendado 9–27 %</div>'
          + campo('Beiral — perna além do apoio (cm)', 'tes-beiral', +(b * 100).toFixed(1), ' min="0" max="200"', 'Quanto as pernas passam do apoio (aumenta a Largura)');
      }
      h += campo('Número de painéis (0 = automático)', 'tes-n', Math.round(num(s.paineis, 0)), ' min="0" max="60" step="1"', tipo === 'paralela' ? 'Quantos painéis (entre montantes)' : 'Divisões da linha (par); o do meio leva o pendural')
        + campo('Altura (h) dos banzos (cm)', 'tes-hb', +(num(s.hBanzo, 0.16) * 100).toFixed(1), ' min="3" max="50"', 'Seção b × h das pernas e da linha: b = Profundidade do objeto, h = este valor (6 × 12, 6 × 16 cm…)')
        + campo('Altura (h) das almas — montantes e diagonais (cm)', 'tes-ha', +(num(s.hAlma, 0.12) * 100).toFixed(1), ' min="2" max="50"')
        + (tipo === 'paralela' ? '<label class="map-panel-field" title="Cada banzo com 2 tábuas e as almas entre elas (como na foto)"><input type="checkbox" id="tes-duplo"' + (s.banzoDuplo !== false ? ' checked' : '') + '> Banzos de tábuas duplas</label>'
          : '<label class="map-panel-field" title="Chapas de tábua (2,5 cm) nas duas faces, nos apoios e na cumeeira"><input type="checkbox" id="tes-cj"' + (s.cobreJuntas !== false ? ' checked' : '') + '> Cobre-juntas nos nós</label>'
            + '<button type="button" class="btn secondary sm" id="tes-telhado" title="Usa a inclinação do objeto Telhado mais próximo e põe o topo das pernas, nos apoios, na base dele">⤓ Copiar inclinação e altura do telhado mais próximo</button>')
        + '<div style="font-size:11px;opacity:.75">Profundidade = espessura b da madeira. Espaçamento usual entre tesouras: 2,5–3 m (com terças) ou ~1 m (sem terças).</div></div>';
      return h;
    },
    wireExtra: (panel, obj, ctx, salvar) => {
      const tipo = obj.modelo || 'paralela', m = window.ObjDet.REG['tesoura-telhado'].modelos[tipo] || {};
      const atual = () => tesCfg(obj), up = (p, extra) => salvar(Object.assign({ tesoura: Object.assign({}, obj.tesoura || {}, p) }, extra || {}));
      const geo = () => { const s = atual(), W = obj.largura || m.w, H = obj.altura || m.h, hP = num(s.hBanzo, 0.16), hL = num(s.hLinha, 0) || hP, b = num(s.beiral, 0), V = Math.max(0.5, W - 2 * b); return { s, W, H, hP, hL, b, V, a: triGeo(V, H, hL, hP).a }; };
      const n = (id, fn) => panel.querySelector('#' + id)?.addEventListener('change', (e) => { const v = parseFloat(String(e.target.value).replace(',', '.')); if (Number.isFinite(v)) fn(v); });
      n('tes-vao', (v) => { const g = geo(), V = lim(v, 0.5, 40); salvar({ largura: +(V + 2 * g.b).toFixed(4), altura: +alturaPara(V, g.a * 180 / Math.PI, g.hL, g.hP).toFixed(4) }); });
      n('tes-inc', (v) => { const g = geo(); salvar({ altura: +alturaPara(g.V, lim(v, 1, 75), g.hL, g.hP).toFixed(4) }); });
      n('tes-beiral', (v) => { const g = geo(), b = lim(v, 0, 200) / 100; up({ beiral: b }, { largura: +(g.V + 2 * b).toFixed(4) }); });
      n('tes-n', (v) => up({ paineis: lim(Math.round(v), 0, 60) }));
      n('tes-hb', (v) => { const g = geo(), h = lim(v, 3, 50) / 100; up({ hBanzo: h }, tipo === 'paralela' ? null : { altura: +alturaPara(g.V, g.a * 180 / Math.PI, num(g.s.hLinha, 0) || h, h).toFixed(4) }); });
      n('tes-ha', (v) => up({ hAlma: lim(v, 2, 50) / 100 }));
      panel.querySelector('#tes-duplo')?.addEventListener('change', (e) => up({ banzoDuplo: e.target.checked }));
      panel.querySelector('#tes-cj')?.addEventListener('change', (e) => up({ cobreJuntas: e.target.checked }));
      panel.querySelector('#tes-telhado')?.addEventListener('click', () => {
        const mapa = (ctx && ctx._map) || (window.MapView && MapView._map) || {}, telhados = (mapa.objects || []).filter((o) => o && o.tipo === 'telha' && o.id !== obj.id);
        const toast = (t, ok) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { type: ok ? 'ok' : 'warn' }); } catch (e) { /* ignora */ } };
        if (!telhados.length) { toast('Nenhum objeto Telhado neste mapa.', false); return; }
        const tl = telhados.slice().sort((p, q) => Math.hypot(p.x - obj.x, p.y - obj.y) - Math.hypot(q.x - obj.x, q.y - obj.y))[0];
        const inc = num(tl.telha && tl.telha.inclinacao, 30), g = geo(), a = lim(inc, 1, 75) * Math.PI / 180;
        const H = alturaPara(g.V, inc, g.hL, g.hP), topoApoio = g.hL / 2 + g.hP / (2 * Math.cos(a));
        salvar({ altura: +H.toFixed(4), elevacao: +(num(tl.elevacao, 0) - topoApoio).toFixed(4), semY0: true });
        toast('Tesoura ajustada ao telhado "' + (tl.nome || 'Telhado') + '": ' + inc + '° e topo das pernas na base dele.', true);
      });
    },
  });

  /* ícones e categoria dos tipos novos */
  [['cobogo', '<rect x="3" y="3" width="18" height="18"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>', 0xe4dfd4], ['tesoura-telhado', '<path d="M2 18h20L12 6z"/><path d="M12 6v12M7 12l5 6M17 12l-5 6"/>', 0xa47c52]].forEach(([tipo, icone, corP]) => {
    const def = window.ObjDet.REG[tipo], m0 = def.modelos[def.padrao];
    if (window.InfraTipos && InfraTipos.registrar && !(InfraTipos.tipos && InfraTipos.tipos[tipo])) InfraTipos.registrar(tipo, { rotulo: def.rotulo, categoria: 'estrutura', especial: false, perfil: { w: m0.w, d: m0.d, h: m0.h, y0: m0.y0 || 0, color: corP }, icone, build: () => true });
    if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(tipo, 'estrutura');
    registrar(tipo, def);
  });

  // ─────────────────────────── gancho no motor (parede de cobogó) ───────────────────────────
  const E = window.Engine3D;
  if (E && E.prototype && !E.prototype._cobogoHook) {
    E.prototype._cobogoHook = true;
    const s0 = E.prototype.setScene;
    E.prototype.setScene = function () { const r = s0.apply(this, arguments); try { aplicarParedes(this); } catch (e) { console.warn('[Cobogó]', e); } return r; };
    const a0 = E.prototype.rebuildAberturaIncremental;
    if (a0) E.prototype.rebuildAberturaIncremental = function () { const r = a0.apply(this, arguments); try { aplicarParedes(this); } catch (e) { /* ignora */ } return r; };
  }

  window.CobogoParede = { DESENHOS, specParede, aplicar: aplicarParedes, montarTrecho, painelHtml: painelParede, wirePainel: wireParede };
  window.ODTesoura = { TIPOS_TES, tesCfg, triGeo, alturaPara };
})();
