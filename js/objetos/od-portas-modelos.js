/* =====================================================================================================================
 * js/objetos/od-portas-modelos.js — [253ª] NOVOS MODELOS DO SISTEMA DE PORTAS (window.PortasModelos).
 *
 * São TIPOS DE PORTA (Porta › Tipo, no 2D e no 3D), como as portas de metal amarelas (porta-metal.js) e as portas medidas
 * (portas-reais.js): continuam portas de verdade — presas na parede (cortam o vão), abrem e fecham (E / duplo clique / scripts /
 * anguloAbertura), "Abertura" e "Abre para" valem, aceitam mola aérea e calço (porta-mola.js), postigo e bandeira opcionais
 * (porta-opcionais.js). Escolher o tipo preenche Largura e Altura com as medidas do usuário; o painel da porta ganha a seção
 * "Detalhes do modelo" com as medidas configuráveis de cada um (el.portaModelo = { ... }).
 *
 *   metal_veneziana_baixa   — "Porta 1": porta de altura reduzida, 141 cm de altura × 73 cm de largura (o conjunto, marco incluso),
 *                             metal grafite com veneziana (lâminas inclinadas) e porta-cadeado no lado livre.
 *   metal_amarela_cadeado   — "Porta 2": folha de metal de 112 × 218 × 3,3 cm, com TRÊS trancas — a de cima é porta-cadeado, as
 *                             outras duas são fechaduras de cilindro — e a PLACA METÁLICA em cima, que se estende até o topo do andar
 *                             (altura configurável; vazio = até o topo da parede; em uma ou nas duas faces).
 *   metal_fixadores_pegador — "Porta 3": 106 × 238 × 3 cm contando as molduras; 3 cm entre o chão e a folha; molduras laterais de
 *                             3,5 cm e de cima de 3 cm; fixada na parede por 3 + 3 fixadores em "L" de 3,8 cm de largura (uma aba
 *                             na parede, a outra fundida na moldura); pegador (em vez de maçaneta).
 *                             [254ª] "os 3,5 cm é a porta afastada da parede. Ela é presa pelos fixadores nas laterais" — a porta
 *                             inteira (molduras + folha) fica 3,5 cm à frente da face da parede; os fixadores em L vencem esse vão.
 *
 * ESTIMADO pelas fotos: Porta 1 — marco de 3 cm, folha de 3,5 cm, lâminas de 4,5 cm a cada 5 cm inclinadas a ~45°, quadro da folha
 *   de 4 cm (travessas de 5 e 8 cm), porta-cadeado a 75 cm do chão, cor grafite. Porta 2 — marco (batente) de metal de 2,5 cm (a
 *   medida do usuário é a da folha), alturas das trancas pela foto (porta-cadeado a 181 cm, cilindros a 130 e 59 cm), placa de
 *   chapa de 2 mm, 3 cm mais larga que o vão de cada lado. Porta 3 — fixadores a 14, 118 e 222 cm do chão, aba na parede de 5 cm e
 *   chapa de 4 mm; moldura saindo 1,5 cm da face da parede; pegador de 14 cm (Ø 16 mm) a 112 cm do chão; dois cilindros de chave a
 *   62 e 170 cm; friso de 4 cm na face da folha; cor vermelho-óxido; dobradiças do lado oposto ao pegador.
 * Ganchos: Engine3D.prototype._buildDoorOrWindowMesh (construção — este arquivo é carregado logo depois de portas-reais.js para que
 * porta-opcionais.js e porta-mola.js continuem embrulhando a construção e valham também para estes modelos), MetalDoors.presetDe
 * (medidas ao escolher o tipo) e MetalDoors.desenho2D (símbolo 2D com a folha real). JavaScript global, sem dependências.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const AMARELO = 0xf2c318;
  /* [253ª] cada modelo: preset (largura × altura do conjunto, o que corta o vão), cor padrão e a configuração padrão (el.portaModelo) */
  const MODELOS = {
    metal_veneziana_baixa: { label: 'Metal com veneziana, altura reduzida, porta-cadeado — 73 × 141 cm', preset: { largura: 0.73, altura: 1.41 }, cor: 0x2b2e32,
      marco: 0.03, esp: 0.035, cfg: { cadeado: true, alturaCadeado: 0.75 } },
    metal_amarela_cadeado: { label: 'Metal amarela, 3 trancas (a de cima para cadeado) e placa metálica em cima — folha 112 × 218 × 3,3 cm', preset: { largura: 1.174, altura: 2.211 }, cor: AMARELO,
      marco: 0.025, esp: 0.033, cfg: { placa: true, placaAltura: 0.70, placaFaces: 'frente', cadeado: true } },   /* [361ª] "No campo 'Altura da placa', já deve vir com o valor 70." */
    metal_fixadores_pegador: { label: 'Metal com molduras, 3 + 3 fixadores em L e pegador — 106 × 238 × 3 cm (com as molduras)', preset: { largura: 1.06, altura: 2.38 }, cor: 0x8a3524,
      esp: 0.03, cfg: { molduraLat: 0.035, molduraTopo: 0.03, folgaChao: 0.03, fixadores: 3, fixLargura: 0.038, fixAba: 0.05, afastParede: 0.035, pegadorAfast: 0.04 } },   /* [254ª] afastParede = vão entre a parede e a porta; o pegador passa a 4 cm da folha (medida comum) */
  };
  const eh = (el) => !!(el && MODELOS[el.tipo]);
  const num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d);
  const cfgDe = (el) => Object.assign({}, (MODELOS[el.tipo] || {}).cfg || {}, (el && el.portaModelo) || {});

  // ─────────────────────────── geometria: coletor que junta tudo por material ───────────────────────────
  /** Junta geometrias (já transformadas) numa só: posição, normal, uv. */
  function juntar(T, geos) {
    let n = 0; const prep = geos.map((g0) => { const g = g0.index ? g0.toNonIndexed() : g0; if (!g.attributes.normal) g.computeVertexNormals(); n += g.attributes.position.count; return g; });
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
    prep.forEach((g) => {
      const c = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3);
      if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2); o += c; g.dispose();
    });
    const out = new T.BufferGeometry(); out.setAttribute('position', new T.BufferAttribute(P, 3)); out.setAttribute('normal', new T.BufferAttribute(N, 3)); out.setAttribute('uv', new T.BufferAttribute(U, 2));
    out.computeBoundingSphere(); return out;
  }
  class Coletor {
    constructor(T) { this.T = T; this.porMat = new Map(); this._e = new T.Euler(); this._m = new T.Matrix4(); this._q = new T.Quaternion(); }
    geo(g, mat, x, y, z, rx, ry, rz) {
      const T = this.T; this._e.set(rx || 0, ry || 0, rz || 0); this._q.setFromEuler(this._e);
      g.applyMatrix4(this._m.compose(new T.Vector3(x || 0, y || 0, z || 0), this._q, new T.Vector3(1, 1, 1)));
      if (!this.porMat.has(mat)) this.porMat.set(mat, []); this.porMat.get(mat).push(g);
    }
    caixa(w, h, d, x, y, z, mat, rx, ry, rz) { if (w > 0 && h > 0 && d > 0) this.geo(new this.T.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz); }
    /** Cilindro: eixo 'y' (padrão), 'x' ou 'z'. */
    cil(r, h, x, y, z, mat, eixo, seg) { const g = new this.T.CylinderGeometry(r, r, h, seg || 14); this.geo(g, mat, x, y, z, eixo === 'z' ? Math.PI / 2 : 0, 0, eixo === 'x' ? Math.PI / 2 : 0); }
    toro(r, t, x, y, z, mat, rx, ry) { this.geo(new this.T.TorusGeometry(r, t, 6, 18), mat, x, y, z, rx, ry, 0); }
    fechar(grupo) { this.porMat.forEach((geos, mat) => { const m = new this.T.Mesh(juntar(this.T, geos), mat); m.castShadow = true; m.receiveShadow = true; grupo.add(m); }); return grupo; }
  }

  function materiais(T, wf, cw, cor) {
    if (wf) { const b = new T.MeshBasicMaterial({ color: cw, wireframe: true }); return { pint: b, escuro: b, cromo: b, latao: b, preto: b, aco: b }; }
    return {
      pint: new T.MeshStandardMaterial({ color: cor, roughness: 0.55, metalness: 0.35 }),
      escuro: new T.MeshStandardMaterial({ color: new T.Color(cor).multiplyScalar(0.72), roughness: 0.6, metalness: 0.35 }),
      cromo: new T.MeshStandardMaterial({ color: 0xc9ced6, roughness: 0.3, metalness: 0.85 }),
      latao: new T.MeshStandardMaterial({ color: 0xc8a24a, roughness: 0.35, metalness: 0.8 }),
      preto: new T.MeshStandardMaterial({ color: 0x141517, roughness: 0.6, metalness: 0.2 }),
      aco: new T.MeshStandardMaterial({ color: 0x8d9298, roughness: 0.45, metalness: 0.7 }),
    };
  }

  // ─────────────────────────── ferragens ───────────────────────────
  /** Fechadura de cilindro (roseta + miolo + rasgo da chave) nas duas faces da folha, centro (x, y); testa no canto livre. */
  function cilindro(C, M, x, y, e, xTesta) {
    [-1, 1].forEach((s) => {
      C.cil(0.02, 0.004, x, y, s * (e / 2 + 0.002), M.cromo, 'z', 18);
      C.cil(0.011, 0.006, x, y, s * (e / 2 + 0.007), M.latao, 'z', 14);
      C.caixa(0.0025, 0.011, 0.002, x, y, s * (e / 2 + 0.0105), M.preto);
    });
    if (xTesta != null) C.caixa(0.002, 0.18, Math.max(0.01, e - 0.008), xTesta, y, 0, M.cromo);   /* testa da fechadura na borda livre (sai 1 mm) */
  }
  /** Porta-cadeado: base e lingueta articulada na face da folha (atravessando a fresta até o batente). lado = lado da dobradiça. */
  function portaCadeadoFolha(C, M, Wf, y, e, lado, alcance) {
    const xb = -lado * (Wf / 2 - 0.045), z0 = e / 2;
    C.caixa(0.04, 0.09, 0.004, xb, y, z0 + 0.002, M.aco);                           /* base parafusada na folha */
    C.cil(0.006, 0.09, xb - lado * 0.018, y, z0 + 0.007, M.aco);                     /* pino da articulação */
    const comp = 0.045 + (alcance || 0.05);
    C.caixa(comp, 0.034, 0.004, xb - lado * (0.018 + comp / 2), y, z0 + 0.011, M.aco);   /* lingueta (com o rasgo onde passa a argola) */
  }
  /** Argola (no batente) e cadeado pendurado nela. (x, y, z) = centro da argola sobre a face do batente. */
  function argolaCadeado(C, M, x, y, z, comCadeado) {
    C.caixa(0.03, 0.05, 0.003, x, y, z + 0.0025, M.aco);   /* 1 mm afastada da face do batente */                    /* chapinha da argola */
    C.toro(0.011, 0.0028, x, y, z + 0.011, M.aco, 0, Math.PI / 2);                   /* argola saindo da face */
    if (!comCadeado) return;
    C.toro(0.012, 0.0032, x, y - 0.012, z + 0.017, M.cromo, 0, 0);                   /* haste do cadeado */
    C.caixa(0.04, 0.034, 0.016, x, y - 0.04, z + 0.017, M.latao);                    /* corpo do cadeado */
    C.cil(0.0045, 0.002, x, y - 0.045, z + 0.0262, M.preto, 'z', 10);                /* buraco da chave */
  }
  /** Dobradiças de 10 cm na borda da dobradiça, saindo pela face da frente (folha que abre para a frente). */
  function dobradicas(C, M, Wf, Hf, e, lado, ys, mat) { (ys || [-Hf / 2 + 0.22, 0, Hf / 2 - 0.22]).forEach((y) => C.cil(0.0095, 0.1, lado * (Wf / 2 + 0.003), y, e / 2 - 0.004, mat || M.aco, 'y', 10)); }

  // ─────────────────────────── folhas (grupo com origem no centro da folha; frente = +z) ───────────────────────────
  function folhaVeneziana(T, M, Wf, Hf, e, lado, s, yBase) {
    const C = new Coletor(T), q = 0.04, tT = 0.05, tB = 0.08;
    C.caixa(q, Hf, e, -Wf / 2 + q / 2, 0, 0, M.pint); C.caixa(q, Hf, e, Wf / 2 - q / 2, 0, 0, M.pint);          /* montantes */
    C.caixa(Wf - 2 * q, tT, e, 0, Hf / 2 - tT / 2, 0, M.pint); C.caixa(Wf - 2 * q, tB, e, 0, -Hf / 2 + tB / 2, 0, M.pint);   /* travessas */
    /* lâminas inclinadas (~45°): as pontas entram 2 mm nos montantes (sem faces coplanares); entre elas, frestas de verdade */
    const y0 = -Hf / 2 + tB, y1 = Hf / 2 - tT, passo = 0.05, n = Math.max(1, Math.floor((y1 - y0) / passo)), dy = (y1 - y0) / n;
    for (let i = 0; i < n; i++) C.caixa(Wf - 2 * q + 0.004, 0.045, 0.0025, 0, y0 + (i + 0.5) * dy, 0, M.pint, -0.8);
    if (s.cadeado !== false) portaCadeadoFolha(C, M, Wf, -Hf / 2 + (num(s.alturaCadeado, 0.75) - yBase), e, lado, 0.04);
    dobradicas(C, M, Wf, Hf, e, lado, [-Hf / 2 + 0.18, Hf / 2 - 0.18]);
    return C.fechar(new T.Group());
  }
  function folhaAmarela(T, M, Wf, Hf, e, lado, s, yBase) {
    const C = new Coletor(T), yl = (h) => -Hf / 2 + (h - yBase), xl = -lado * (Wf / 2 - 0.06);
    C.caixa(Wf, Hf, e, 0, 0, 0, M.pint);
    /* [359ª] "Aquelas duas trancas que tem nessa porta deve ser possível ativar desativar e devem ser funcionais." — cada tranca pode sair
       (s.trancaMeio / s.trancaBaixo = false) e, trancada (s.trancadoMeio / s.trancadoBaixo), mostra a lingueta (o ferrolho) entrando 1,8 cm no
       batente; a porta trancada não abre (js/portas-359.js) */
    if (s.trancaMeio !== false) { cilindro(C, M, xl, yl(1.30), e, -lado * (Wf / 2 + 0.001)); if (s.trancadoMeio) C.caixa(0.022, 0.02, Math.max(0.01, e - 0.012), -lado * (Wf / 2 + 0.011), yl(1.30), 0, M.cromo); }   /* tranca do meio */
    if (s.trancaBaixo !== false) { cilindro(C, M, xl, yl(0.59), e, -lado * (Wf / 2 + 0.001)); if (s.trancadoBaixo) C.caixa(0.022, 0.02, Math.max(0.01, e - 0.012), -lado * (Wf / 2 + 0.011), yl(0.59), 0, M.cromo); }   /* tranca de baixo */
    portaCadeadoFolha(C, M, Wf, yl(1.81), e, lado, 0.05);        /* tranca de cima: porta-cadeado */
    dobradicas(C, M, Wf, Hf, e, lado);
    return C.fechar(new T.Group());
  }
  function folhaPegador(T, M, Wf, Hf, e, lado, s, yBase) {
    const C = new Coletor(T), yl = (h) => -Hf / 2 + (h - yBase), xl = -lado * (Wf / 2 - 0.07), fr = 0.04, ef = 0.0015;
    C.caixa(Wf, Hf, e, 0, 0, 0, M.pint);
    /* friso (quadro de 4 cm) na face da frente, 1,5 mm saliente — como o retângulo das fotos */
    C.caixa(Wf - 0.004, fr, ef, 0, Hf / 2 - 0.002 - fr / 2, e / 2 + ef / 2 + 0.0005, M.escuro); C.caixa(Wf - 0.004, fr, ef, 0, -Hf / 2 + 0.002 + fr / 2, e / 2 + ef / 2 + 0.0005, M.escuro);
    C.caixa(fr, Hf - 0.004 - 2 * fr, ef, -Wf / 2 + 0.002 + fr / 2, 0, e / 2 + ef / 2 + 0.0005, M.escuro); C.caixa(fr, Hf - 0.004 - 2 * fr, ef, Wf / 2 - 0.002 - fr / 2, 0, e / 2 + ef / 2 + 0.0005, M.escuro);
    /* pegador vertical: a pega fica s.pegadorAfast (4 cm por padrão) afastada da folha, presa por 2 hastes */
    const af = Math.max(0.015, num(s.pegadorAfast, 0.04)), r = 0.008, zp = e / 2 + af + r, yp = yl(1.12), L = 0.14;
    C.cil(r, L, xl, yp, zp, M.cromo, 'y', 14);
    [-1, 1].forEach((k) => { C.cil(0.006, af + r, xl, yp + k * (L / 2 - 0.012), e / 2 + (af + r) / 2, M.cromo, 'z', 10); C.cil(0.013, 0.003, xl, yp + k * (L / 2 - 0.012), e / 2 + 0.0015, M.cromo, 'z', 14); });
    cilindro(C, M, xl, yl(1.70), e, null); cilindro(C, M, xl, yl(0.62), e, null);
    dobradicas(C, M, Wf, Hf, e, lado);
    return C.fechar(new T.Group());
  }

  /** Monta a porta no motor (chamado pelo gancho de _buildDoorOrWindowMesh). */
  function construir(engine, el, mapData) {
    const T = engine.THREE, m = MODELOS[el.tipo], s = cfgDe(el), wf = engine.mode === 'wireframe', cw = 0x78c8ff;
    const pos = window.Mapping ? Mapping.resolveDoorWindowPos(mapData, el) : { x: el.x, y: el.y, angulo: el.angulo || 0 };
    const parede = el.parentWallId ? (mapData.walls || []).find((w) => w.id === el.parentWallId) : null;
    const aP = mapData.alturaPiso || 2.8, pisoY = ((parede ? parede.piso : el.piso) || 0) * aP, baseY = pisoY + (el.elevacaoBase || 0) + (el.alturaPeitoril || 0);
    const W = el.largura || m.preset.largura, H = el.altura || m.preset.altura, prof = Math.max(0.035, Math.min(0.6, (parede && parede.espessura) || 0.12));
    const ang = pos.angulo || 0, rotY = window.objAnguloToRotY ? objAnguloToRotY(ang) : -ang, ax = Math.cos(ang), az = Math.sin(ang), px = -Math.sin(ang), pz = Math.cos(ang);
    const hs = el.abertura === 'esquerda' ? -1 : 1, sw = el.sentidoAbertura === 'tras' ? -1 : 1;
    const cor = el.colorRGB ? (el.colorRGB[0] << 16) | (el.colorRGB[1] << 8) | el.colorRGB[2] : m.cor, M = materiais(T, wf, cw, cor);
    const C = new Coletor(T);
    let Wf, Hf, e, zF, yF0, folha;
    if (el.tipo === 'metal_fixadores_pegador') {
      /* ── Porta 3: molduras de 3,5 cm (laterais, até o chão) e 3 cm (em cima), 3 cm de profundidade ──
       *  [254ª] a porta inteira fica `afastParede` (3,5 cm) à frente da face da parede, segura só pelos fixadores das laterais */
      const mL = Math.max(0.01, num(s.molduraLat, 0.035)), mT = Math.max(0.01, num(s.molduraTopo, 0.03)), folga = Math.max(0, num(s.folgaChao, 0.03)), pm = m.esp;
      const afP = Math.max(0, Math.min(0.30, num(s.afastParede, 0.035))), zc = prof / 2 + afP + pm / 2;
      C.caixa(mL, H, pm, -W / 2 + mL / 2, H / 2, zc, M.escuro); C.caixa(mL, H, pm, W / 2 - mL / 2, H / 2, zc, M.escuro); C.caixa(W - 2 * mL, mT, pm, 0, H - mT / 2, zc, M.escuro);
      /* fixadores em "L" (uma peça só, sem faces internas): aba de s.fixAba na face da parede + aba que atravessa o vão e se funde na lateral da moldura */
      const n = Math.max(0, Math.min(8, Math.round(num(s.fixadores, 3)))), fl = Math.max(0.01, num(s.fixLargura, 0.038)), a = Math.max(0.01, num(s.fixAba, 0.05)), t = 0.004;
      const z0 = prof / 2 + 0.001, z1 = zc + pm / 2 - 0.0005;
      for (let i = 0; i < n; i++) {
        const y = n === 1 ? H / 2 : 0.14 + i * (H - 0.30) / (n - 1);
        [-1, 1].forEach((k) => {
          const xe = W / 2 - 0.001, pts = [[xe, z0], [W / 2 + a, z0], [W / 2 + a, z0 + t], [W / 2 + t, z0 + t], [W / 2 + t, z1], [xe, z1]];
          const sh = new T.Shape(pts.map(([u, v]) => new T.Vector2(k * u, v)));   /* espelhado no lado esquerdo (o ExtrudeGeometry acerta o sentido do contorno) */
          const g = new T.ExtrudeGeometry(sh, { depth: fl, bevelEnabled: false }); g.translate(0, 0, -fl / 2); g.rotateX(Math.PI / 2);   /* (u, v) → (x, z); extrusão → y */
          C.geo(g, M.escuro, 0, y, 0);
        });
      }
      e = pm - 0.004; Wf = W - 2 * mL - 0.004; Hf = H - mT - folga - 0.003; yF0 = folga; zF = zc;
      folha = folhaPegador(T, M, Wf, Hf, e, hs, s, yF0);
    } else {
      /* ── Portas 1 e 2: marco de cantoneira no vão, 3 mm saliente das duas faces; folha rente à frente (abre para a frente) ── */
      const mc = m.marco, pm = prof + 0.006;
      C.caixa(mc, H, pm, -W / 2 + mc / 2, H / 2, 0, M.escuro); C.caixa(mc, H, pm, W / 2 - mc / 2, H / 2, 0, M.escuro); C.caixa(W - 2 * mc, mc, pm, 0, H - mc / 2, 0, M.escuro);
      e = m.esp; Wf = W - 2 * mc - 0.006; Hf = H - mc - 0.008; yF0 = 0.005; zF = prof / 2 + 0.003 - e / 2 - 0.002;
      const yCad = el.tipo === 'metal_veneziana_baixa' ? num(s.alturaCadeado, 0.75) : 1.81;
      if (el.tipo === 'metal_veneziana_baixa' ? s.cadeado !== false : true) argolaCadeado(C, M, -hs * (W / 2 - mc / 2), yCad, prof / 2 + 0.003, s.cadeado !== false);
      if (el.tipo === 'metal_amarela_cadeado' && (s.placa !== false || s.placaTras361)) {
        /* placa metálica em cima: chapa de 2 mm sobre a face da parede, do topo do vão até a altura pedida (vazio = até o topo da parede)
           [361ª] "a placa metálica de cima deve ter duas, podendo colocar uma na frente na parte de cima e outra atrás na parte de cima também" —
           cada face com a sua caixa e a sua altura (s.placa = frente, s.placaTras361 = trás; o antigo "Placa em" continua valendo) */
        const topoParede = parede ? (+parede.elevacaoBase || 0) + (+parede.height || 2.6) : aP, hAuto = Math.max(0, pisoY + topoParede - (baseY + H));
        const alt = (v) => (v != null && v !== '' ? Math.max(0, +v) : hAuto), wp = W + 0.06, ep = 0.002;
        const faces = []; const fr = s.placa !== false && s.placaFaces !== 'tras', tr = !!s.placaTras361 || (s.placa !== false && (s.placaFaces === 'tras' || s.placaFaces === 'ambas'));
        if (fr) faces.push([1, alt(s.placaAltura)]); if (tr) faces.push([-1, alt(s.placaAlturaTras361 != null ? s.placaAlturaTras361 : s.placaAltura)]);
        faces.forEach(([k, hp]) => { if (hp <= 0.005) return;
          const zp = k * (prof / 2 + 0.004 + ep / 2), y0 = H + 0.001;
          C.caixa(wp, hp - 0.001, ep, 0, y0 + (hp - 0.001) / 2, zp, M.pint);
          [[-1, 0.02], [1, 0.02], [-1, hp - 0.02], [1, hp - 0.02]].forEach(([sx, yy]) => { if (yy > 0.01 && yy < hp) C.cil(0.005, 0.002, sx * (wp / 2 - 0.02), y0 + yy, zp + k * (ep / 2 + 0.001), M.aco, 'z', 10); });   /* parafusos */
          /* cantoneira que vence o vão entre o batente (saliente 3 mm) e a placa */
          C.caixa(W, 0.012, 0.004, 0, H + 0.008, k * (prof / 2 + 0.0035), M.escuro);
        });
      }
      folha = el.tipo === 'metal_veneziana_baixa' ? folhaVeneziana(T, M, Wf, Hf, e, hs, s, yF0) : folhaAmarela(T, M, Wf, Hf, e, hs, s, yF0);
    }
    /* quadro fixo (marco, fixadores, placa, argola/cadeado) */
    const quadro = C.fechar(new T.Group());
    quadro.position.set(pos.x, baseY, pos.y); quadro.rotation.y = rotY; engine._group.add(quadro);
    const zMax = prof / 2 + 0.03 + (el.tipo === 'metal_fixadores_pegador' ? Math.max(0, num(s.afastParede, 0.035)) : 0), half = { x: W / 2, y: H / 2, z: zMax }, pPos = { x: pos.x, y: baseY + H / 2, z: pos.y };
    const pickQ = { id: el.id, type: 'porta', ref: el, pos: pPos, center: pPos, radius: Math.max(W, H) / 2, obb: { half, rotY } };
    engine.pickables.push(pickQ); quadro.traverse((o) => { if (o.isMesh) { o.userData.pick = pickQ; engine._pickMeshes.push(o); } });
    /* folha: gira pela animação padrão do motor (dobradiça na borda da folha, no plano da folha — deslocado zF da linha da parede) */
    const posF = { x: pos.x + px * zF, y: pos.y + pz * zF, angulo: ang }, yF = baseY + yF0 + Hf / 2;
    const pk = { id: el.id, type: 'porta', ref: el, pos: { x: posF.x, y: yF, z: posF.y }, center: null, radius: Math.max(Wf, Hf) / 2, obb: { half: { x: Wf / 2, y: Hf / 2, z: Math.max(0.02, e / 2) }, rotY } };
    pk.center = pk.pos; engine.pickables.push(pk); folha.traverse((o) => { if (o.isMesh) { o.userData.pick = pk; engine._pickMeshes.push(o); } }); folha.userData.pick = pk;
    engine._group.add(folha);
    if (!engine._doorRuntime) engine._doorRuntime = new Map();
    const alvo = (el.anguloAbertura != null) ? Math.max(0, Math.min(135, +el.anguloAbertura)) : (el.aberta ? 90 : 0), phi = alvo * Math.PI / 180;
    const hx = posF.x + ax * hs * (Wf / 2), hz = posF.y + az * hs * (Wf / 2);
    const v0x = -hs * ax * (Wf / 2), v0z = -hs * az * (Wf / 2), v1x = px * sw * (Wf / 2), v1z = pz * sw * (Wf / 2);
    folha.position.set(hx + Math.cos(phi) * v0x + Math.sin(phi) * v1x, yF, hz + Math.cos(phi) * v0z + Math.sin(phi) * v1z); folha.rotation.y = rotY + hs * phi * sw;
    engine._doorRuntime.set(el.id, { leafMesh: folha, pivotInfo: { pos: posF, largura: Wf, altura: Hf, baseY: yF - Hf / 2, rotY }, manetaMesh: null, anguloAtualAnim: alvo });
  }

  /** Folha real (largura sem o marco) — para o símbolo 2D. */
  function folhaW(door) {
    const m = MODELOS[door.tipo], s = cfgDe(door), W = door.largura || m.preset.largura;
    return door.tipo === 'metal_fixadores_pegador' ? { Wf: W - 2 * num(s.molduraLat, 0.035) - 0.004, marco: num(s.molduraLat, 0.035), e: m.esp } : { Wf: W - 2 * m.marco - 0.006, marco: m.marco, e: m.esp };
  }
  /** Símbolo 2D: ombreiras, folha com a espessura real e o arco, na abertura atual (mesmo desenho das portas medidas). */
  function desenho2D(ctx, door, larguraPx, cor) {
    const m = MODELOS[door.tipo]; if (!m) return false;
    const W = door.largura || m.preset.largura, k = larguraPx / W, sw = door.sentidoAbertura === 'tras' ? -1 : 1, hs = door.abertura === 'esquerda' ? -1 : 1, f = folhaW(door);
    if (sw < 0) ctx.scale(1, -1);
    ctx.fillStyle = cor; [-1, 1].forEach((s) => ctx.fillRect(s * (W / 2 - f.marco / 2) * k - Math.max(1, f.marco * k) / 2, -3, Math.max(1, f.marco * k), 6));
    const ang = (door.anguloAbertura != null && door.anguloAbertura !== '') ? Math.max(0, Math.min(90, +door.anguloAbertura)) : (door.aberta ? 90 : 0);
    const hx = hs * f.Wf / 2 * k, w = f.Wf * k, fechado = hs > 0 ? Math.PI : 0, aberto = Math.PI / 2, a = fechado + (aberto - fechado) * ang / 90, t = Math.max(1.5, f.e * k);
    ctx.strokeStyle = cor; ctx.lineWidth = 1.5; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.arc(hx, 0, w, Math.min(fechado, aberto), Math.max(fechado, aberto), false); ctx.stroke(); ctx.setLineDash([]);
    const ux = Math.cos(a), uy = Math.sin(a), nx = -uy * t / 2, ny = ux * t / 2;
    ctx.beginPath(); ctx.moveTo(hx + nx, ny); ctx.lineTo(hx + ux * w + nx, uy * w + ny); ctx.lineTo(hx + ux * w - nx, uy * w - ny); ctx.lineTo(hx - nx, -ny); ctx.closePath(); ctx.fillStyle = cor; ctx.fill(); ctx.lineWidth = 1; ctx.stroke();
    if (sw < 0) ctx.scale(1, -1);
    return true;
  }

  // ─────────────────────────── painel da porta (2D e Ver em 3D) ───────────────────────────
  function painelHtml(d) {
    if (!eh(d)) return '';
    const s = cfgDe(d), campo = (rot, id, val, ex, tit) => '<label class="map-panel-field" title="' + (tit || '') + '"><span>' + rot + '</span><input type="number" step="any" id="' + id + '" value="' + val + '"' + (ex || '') + '></label>';
    const chk = (id, on, rot, tit) => '<label title="' + (tit || '') + '"><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + '> ' + rot + '</label>';
    const cm = (v) => +(v * 100).toFixed(2);
    let h = '<div class="map-panel-field porta-modelo" style="display:flex; flex-direction:column; gap:2px; align-items:stretch"><span>Detalhes do modelo</span>';
    if (d.tipo === 'metal_veneziana_baixa') {
      h += chk('pm-cadeado', s.cadeado !== false, '🔒 Porta-cadeado com cadeado', 'Porta-cadeado no lado livre da folha, com a argola no batente e o cadeado');
      h += campo('Altura do porta-cadeado (cm)', 'pm-alt-cad', cm(num(s.alturaCadeado, 0.75)), ' min="10" max="300"', 'Do chão até o centro do porta-cadeado');
    } else if (d.tipo === 'metal_amarela_cadeado') {
      h += chk('pm-cadeado', s.cadeado !== false, '🔒 Cadeado na tranca de cima', 'A tranca de cima é porta-cadeado; marque para mostrar o cadeado pendurado na argola');
      /* [359ª] as duas trancas de cilindro: ter ou não ter, e trancada ou não (trancada, a porta não abre) */
      h += '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' + chk('pm-tr-meio', s.trancaMeio !== false, 'Tranca do meio (1,30 m)', 'Fechadura de cilindro a 1,30 m do chão') + (s.trancaMeio !== false ? chk('pm-tr-meio-on', !!s.trancadoMeio, '🔒 trancada', 'Trancada: a lingueta entra no batente e a porta não abre') : '') + '</div>';
      h += '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' + chk('pm-tr-baixo', s.trancaBaixo !== false, 'Tranca de baixo (0,59 m)', 'Fechadura de cilindro a 59 cm do chão') + (s.trancaBaixo !== false ? chk('pm-tr-baixo-on', !!s.trancadoBaixo, '🔒 trancada', 'Trancada: a lingueta entra no batente e a porta não abre') : '') + '</div>';
      /* [361ª] duas placas (frente e trás), cada uma com a sua altura; os campos ficam sempre montados (só aparecem/somem) — ligar/desligar
         não remonta a janela inteira (o scroll não pula) */
      const frOn = s.placa !== false && s.placaFaces !== 'tras', trOn = !!s.placaTras361 || (s.placa !== false && (s.placaFaces === 'tras' || s.placaFaces === 'ambas'));
      h += chk('pm-placa', frOn, '▭ Placa metálica em cima — face da frente', 'Chapa de metal sobre a parede, do topo da porta para cima, na face para onde a porta abre');
      h += '<div id="pm-placa-fr-box" style="' + (frOn ? '' : 'display:none') + '">' + campo('Altura da placa da frente (cm, vazio = até o topo)', 'pm-placa-alt', s.placaAltura != null && s.placaAltura !== '' ? cm(+s.placaAltura) : '', ' min="0" max="2000" placeholder="até o topo"', 'Padrão: 70 cm. Vazio = até o topo da parede (topo do andar).') + '</div>';
      h += chk('pm-placa-tras', trOn, '▭ Placa metálica em cima — face de trás', 'A mesma chapa na outra face da parede');
      h += '<div id="pm-placa-tr-box" style="' + (trOn ? '' : 'display:none') + '">' + campo('Altura da placa de trás (cm, vazio = até o topo)', 'pm-placa-alt-tr', (s.placaAlturaTras361 != null ? s.placaAlturaTras361 : s.placaAltura) != null && (s.placaAlturaTras361 != null ? s.placaAlturaTras361 : s.placaAltura) !== '' ? cm(+(s.placaAlturaTras361 != null ? s.placaAlturaTras361 : s.placaAltura)) : '', ' min="0" max="2000" placeholder="até o topo"', 'Padrão: 70 cm.') + '</div>';
      if (false) {
        h += '<label class="map-panel-field"><span>Placa em</span><select id="pm-placa-faces"><option value="frente"' + (s.placaFaces !== 'tras' && s.placaFaces !== 'ambas' ? ' selected' : '') + '>Face da frente (para onde a porta abre)</option><option value="tras"' + (s.placaFaces === 'tras' ? ' selected' : '') + '>Face de trás</option><option value="ambas"' + (s.placaFaces === 'ambas' ? ' selected' : '') + '>As duas faces</option></select></label>';
      }
    } else {
      h += campo('Moldura lateral (cm)', 'pm-mlat', cm(num(s.molduraLat, 0.035)), ' min="1" max="15"', 'Largura de cada moldura lateral (vai até o chão)');
      h += campo('Moldura de cima (cm)', 'pm-mtopo', cm(num(s.molduraTopo, 0.03)), ' min="1" max="15"');
      h += campo('Folga entre o chão e a folha (cm)', 'pm-folga', cm(num(s.folgaChao, 0.03)), ' min="0" max="30"');
      h += campo('Fixadores em L por lado', 'pm-nfix', Math.round(num(s.fixadores, 3)), ' min="0" max="8" step="1"', 'Quantos fixadores em cada lateral (uma aba na parede, a outra fundida na moldura)');
      h += campo('Largura do fixador (cm)', 'pm-lfix', cm(num(s.fixLargura, 0.038)), ' min="1" max="15"');
      h += campo('Aba do fixador na parede (cm)', 'pm-afix', cm(num(s.fixAba, 0.05)), ' min="1" max="20"');
      h += campo('Afastamento da parede (cm)', 'pm-afast', cm(num(s.afastParede, 0.035)), ' min="0" max="30"', 'Vão entre a face da parede e o fundo das molduras: a porta fica à frente da parede, presa só pelos fixadores em L das laterais');
      h += campo('Pegador: distância da folha (cm)', 'pm-peg', cm(num(s.pegadorAfast, 0.04)), ' min="1.5" max="10"', 'Vão entre a folha e a pega do pegador');
    }
    return h + '</div>';
  }
  function ligarPainel(panel, d, salvar, refazer) {
    if (!eh(d)) return;
    const atual = () => Object.assign({}, d.portaModelo || {});
    const up = (patch, recarregar) => { const v = Object.assign(atual(), patch); d.portaModelo = v; salvar({ portaModelo: v }); if (recarregar && refazer) refazer(); };
    const q = (id) => panel.querySelector('#' + id);
    const cmN = (id, chave, mn, mx, inteiro) => { const el = q(id); if (!el) return; el.addEventListener('change', () => { const raw = String(el.value).replace(',', '.').trim(); let v = parseFloat(raw); if (!Number.isFinite(v)) return; v = Math.max(mn, Math.min(mx, v)); up({ [chave]: inteiro ? Math.round(v) : +(v / 100).toFixed(4) }); }); };
    q('pm-cadeado')?.addEventListener('change', (e) => up({ cadeado: e.target.checked }));
    q('pm-tr-meio')?.addEventListener('change', (e) => up(e.target.checked ? { trancaMeio: true } : { trancaMeio: false, trancadoMeio: false }, true));   /* [359ª] */
    q('pm-tr-baixo')?.addEventListener('change', (e) => up(e.target.checked ? { trancaBaixo: true } : { trancaBaixo: false, trancadoBaixo: false }, true));
    q('pm-tr-meio-on')?.addEventListener('change', (e) => { up({ trancadoMeio: e.target.checked }, true); if (e.target.checked && window.Portas359) Portas359.fecharSeTrancada(d); });
    q('pm-tr-baixo-on')?.addEventListener('change', (e) => { up({ trancadoBaixo: e.target.checked }, true); if (e.target.checked && window.Portas359) Portas359.fecharSeTrancada(d); });
    q('pm-placa')?.addEventListener('change', (e) => { const b = q('pm-placa-fr-box'); if (b) b.style.display = e.target.checked ? '' : 'none'; const sTr = q('pm-placa-tras'); up({ placa: e.target.checked, placaFaces: 'frente', placaTras361: !!(sTr && sTr.checked) }); });   /* [361ª] sem remontar a janela */
    q('pm-placa-tras')?.addEventListener('change', (e) => { const b = q('pm-placa-tr-box'); if (b) b.style.display = e.target.checked ? '' : 'none'; const sFr = q('pm-placa'); up({ placaTras361: e.target.checked, placa: !!(sFr && sFr.checked), placaFaces: 'frente' }); });
    q('pm-placa-alt-tr')?.addEventListener('change', (e) => { const raw = String(e.target.value).replace(',', '.').trim(); if (raw === '') { up({ placaAlturaTras361: '' }); return; } const v = parseFloat(raw); if (Number.isFinite(v)) up({ placaAlturaTras361: +(Math.max(0, v) / 100).toFixed(4) }); });
    q('pm-placa-faces')?.addEventListener('change', (e) => up({ placaFaces: e.target.value }));
    q('pm-placa-alt')?.addEventListener('change', (e) => { const raw = String(e.target.value).replace(',', '.').trim(); if (raw === '') { up({ placaAltura: null }); return; } const v = parseFloat(raw); if (Number.isFinite(v)) up({ placaAltura: +(Math.max(0, v) / 100).toFixed(4) }); });
    cmN('pm-alt-cad', 'alturaCadeado', 10, 300); cmN('pm-mlat', 'molduraLat', 1, 15); cmN('pm-mtopo', 'molduraTopo', 1, 15); cmN('pm-folga', 'folgaChao', 0, 30);
    cmN('pm-nfix', 'fixadores', 0, 8, true); cmN('pm-lfix', 'fixLargura', 1, 15); cmN('pm-afix', 'fixAba', 1, 20); cmN('pm-afast', 'afastParede', 0, 30); cmN('pm-peg', 'pegadorAfast', 1.5, 10);
  }

  function registrar() {
    const D = window.DOOR_TYPES; if (!D) return false;
    Object.keys(MODELOS).forEach((k) => { if (!D[k]) D[k] = { label: MODELOS[k].label, color: '#' + MODELOS[k].cor.toString(16).padStart(6, '0'), material: 'metal', preset: MODELOS[k].preset }; });
    const MD = window.MetalDoors;
    if (MD && !MD._portasModelosHook) {
      MD._portasModelosHook = true;
      const p0 = MD.presetDe; MD.presetDe = function (tipo) { if (MODELOS[tipo]) return Object.assign({ colorRGB: null }, MODELOS[tipo].preset); return p0.call(this, tipo); };
      const d0 = MD.desenho2D; MD.desenho2D = function (ctx, door, larguraPx, cor) { if (MODELOS[door.tipo]) return desenho2D(ctx, door, larguraPx, cor); return d0.call(this, ctx, door, larguraPx, cor); };
    }
    return true;
  }
  if (!registrar()) document.addEventListener('DOMContentLoaded', registrar);

  const E = window.Engine3D;
  if (E && E.prototype && !E.prototype._portasModelosHook) {
    E.prototype._portasModelosHook = true;
    const b0 = E.prototype._buildDoorOrWindowMesh;
    E.prototype._buildDoorOrWindowMesh = function (el, kind, mapData) {
      if (kind === 'porta' && eh(el) && mapData && !(this._moldeGeoAjustada && this._moldeGeoAjustada('porta', 1, 1, 1))) {
        const antes = this._group ? this._group.children.length : 0;
        try { construir(this, el, mapData); } catch (e) { console.warn('[Portas — modelos]', e); return b0.call(this, el, kind, mapData); }
        try { if (this._applyGrupoOpacidadeDestaque) this._applyGrupoOpacidadeDestaque(el, antes, this.mode === 'wireframe'); } catch (e) { /* ignora */ }
        return;
      }
      return b0.call(this, el, kind, mapData);
    };
  }

  window.PortasModelos = { MODELOS, eh, cfgDe, construir, desenho2D, painelHtml, ligarPainel, trancada359: (el) => { if (!el || el.tipo !== 'metal_amarela_cadeado') return null; const s = cfgDe(el); return (s.trancaMeio !== false && s.trancadoMeio) ? 'meio' : (s.trancaBaixo !== false && s.trancadoBaixo) ? 'baixo' : null; } };
})();
