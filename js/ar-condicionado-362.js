/* js/ar-condicionado-362.js — [362ª, lote E] AR-CONDICIONADO POR DENTRO, SPLIT FUNCIONAL, ALETAS FINAS E MAIS TIPOS (window.ArCond362)
 *
 * Pedidos (verbatim):
 *  • "Sobre o objeto ar condicionado, deve haver detalhes da parte interna: compressor, capacitor, serpentina, placas finas de alumínio, canos."
 *  • "Sobre o Ar-condicionado split, deve ter as aletas móveis e funcionais, controle, bips, e visor com a temperatura e estado de
 *    funcionamento. Deve ter as partes internas também, poder ser desmontado e remontado, semelhante ao objeto televisão de tubo."
 *  • "Sobre os objetos ar condicionado, pesquise sobre mais tipos, formatos, modelos. Faça as chapas finas de alumínio, partes internas,
 *    hélices. Quanto as chapas finas de alumínio, deve ter a opção de apenas textura, para não encher de superfícies, por padrão ativada. A
 *    textura deve ter dois tipos: a textura opaca (sem as partes invisíveis, dando para ver o que se tem atrás) e a textura com as partes
 *    invisíveis. Fotos de alguns modelos na pasta: 'ares'. Verifique, nos modelos, se as hélices estão com as pás posicionadas corretamente e
 *    não estão entrando em superfícies."
 *
 * O QUE HAVIA DE ERRADO NAS HÉLICES: as pás da condensadora eram caixas giradas em torno do eixo X DO MUNDO (rx = 90° + 20°) depois de
 * giradas em Z — as pás de cima e de baixo ficavam "em pé" no sentido frente-trás, com ~6 cm para cada lado, e atravessavam a grade da frente
 * (o cubo estava a 5 cm da face). Agora cada pá é uma chapa com contorno de pá (raiz estreita, ponta larga, varrida para trás), girada no
 * PRÓPRIO eixo radial pelo ângulo de passo e só depois distribuída em volta do cubo; a profundidade que a pá ocupa (corda × seno do passo) é
 * medida e o cubo é posto entre a serpentina/motor e a grade com folga dos dois lados (conferido pelo teste: ArCond362.HELICES).
 *
 * ALETAS FINAS (placas de alumínio da serpentina): por padrão são TEXTURA (2 faces por serpentina, leve). "Textura opaca" = fundo cinza
 * escuro entre as aletas (não se vê o que há atrás); "textura vazada" = os vãos entre as aletas são transparentes (vê-se a tubulação de cobre,
 * o compressor, a hélice). Desligando "só textura", cada aleta vira uma chapa de verdade (uma a cada 4 mm — a real é a cada 1,5–2 mm; 4 mm
 * mantém o aspecto com menos da metade das superfícies).
 * SPLIT: aleta horizontal motorizada (abre ao ligar, fecha ao desligar, posição fixa ou oscilando), aletas verticais, visor com a temperatura e
 * o modo (❄ frio, 💧 seco, ventilar, ☀ quente, A automático) e as barrinhas da ventilação, bipes ao receber cada comando, controle remoto
 * (janela flutuante, também pelo E) e DESMONTAGEM peça por peça (E ou botões no painel; as peças tiradas ficam no chão, à frente do aparelho):
 * tampa frontal → filtros → aletas → carcaça → placa eletrônica → bandeja de condensado → turbina e motor → serpentina.
 * Condensadoras (horizontal, de parede com mãos-francesas, vertical de descarga para cima, compacta redonda, VRF de 2 hélices): tampa de cima,
 * painel da frente com a grade, tampa das conexões; por dentro, serpentina em L com as curvas de cobre, divisória, compressor rotativo/scroll com
 * acumulador, capacitor, caixa elétrica, válvulas de serviço, suporte do motor, motor e hélice. Janela: gabinete, frente, serpentinas das duas
 * faces, divisória, motor de eixo duplo com a turbina (dentro) e a hélice (fora), compressor e capacitor.
 * Marcas: fictícias (Brisa, Polar, Ártico).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const TAU = Math.PI * 2, num = (v, d) => (v !== '' && v != null && Number.isFinite(+v) ? +v : d), cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const OD = () => window.ObjDet;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const PAD = { temp: 23, modo: 'frio', vent: 'auto', swing: true, aleta: 45, aletasTex: true, aletaTipo: 'opaca', desm: 0, suporte: null };
  const MODOS = [['frio', '❄', 'Frio'], ['seco', '💧', 'Desumidificar'], ['ventilar', '🌀', 'Ventilar'], ['quente', '☀', 'Quente'], ['auto', 'A', 'Automático']];
  const VENTS = [['auto', 'Auto'], ['baixa', 'Baixa'], ['media', 'Média'], ['alta', 'Alta']];
  const VEL = { auto: 1, baixa: 0.6, media: 0.85, alta: 1.25 };
  function st(o) { const s = Object.assign({}, PAD, (o && o.ac362) || {}); s.ligado = !(o && o.ligado === false); s.temp = cl(Math.round(num(s.temp, 23)), 16, 31); s.desm = Math.max(0, Math.round(num(s.desm, 0))); return s; }
  /* [380ª] tipos com comandos (temperatura, modo, vento, aletas) e os que têm aletas que varrem */
  const COMANDO = /^(split|janela|dutado|cassete|pisoteto|portatil)$/, VARRE = /^(split|janela|cassete|pisoteto|portatil)$/, N380 = () => window.ArCond380;
  const HELICES = {};   /* modelo → { dz da pá, z do cubo, limites, ok } (conferência das folgas) */

  /* ═════════════════════════ materiais e peças comuns ═════════════════════════ */
  function texAletas(K, T, tipo) {
    if (tipo === 'vazada') return K.textura('aletas362v', (g, w, h) => { g.clearRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = '#d5dade'; g.fillRect(x, 0, 3, h); g.fillStyle = '#9aa1a8'; g.fillRect(x + 3, 0, 1, h); } }, 64, 64, { alphaTest: 0.45, side: T.DoubleSide, metalness: 0.55, roughness: 0.42 });
    return K.textura('aletas362o', (g, w, h) => { g.fillStyle = '#4a5056'; g.fillRect(0, 0, w, h); for (let x = 0; x < w; x += 8) { g.fillStyle = '#cfd4d8'; g.fillRect(x, 0, 3, h); g.fillStyle = '#8f969c'; g.fillRect(x + 3, 0, 1, h); } }, 64, 64, { side: T.DoubleSide, metalness: 0.35, roughness: 0.5 });
  }
  function texLosango(K, T, cor) {
    return K.textura('losango362' + cor, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = cor; g.lineWidth = 5; g.beginPath(); g.moveTo(0, h / 2); g.lineTo(w / 2, 0); g.lineTo(w, h / 2); g.lineTo(w / 2, h); g.closePath(); g.stroke(); }, 64, 64, { alphaTest: 0.4, side: T.DoubleSide, roughness: 0.6, metalness: 0.3 });
  }
  function texMalhaFiltro(K, T) {
    return K.textura('filtro362', (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = 'rgba(70,110,140,1)'; for (let i = 0; i < w; i += 4) { g.fillRect(i, 0, 1, h); g.fillRect(0, i, w, 1); } }, 64, 64, { alphaTest: 0.3, side: T.DoubleSide, roughness: 0.8 });
  }
  function marca(K, nome, fundo, cor) {
    return K.textura('marca362' + nome + fundo, (g, w, h) => { g.fillStyle = fundo; g.fillRect(0, 0, w, h); g.fillStyle = cor; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nome, w / 2, h / 2 + 2); }, 160, 48);
  }
  /** plano com UV repetida (u a cada su m, v a cada sv m) */
  function planoUV(T, w, h, su, sv) { const g = new T.PlaneGeometry(w, h), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / su, uv.getY(i) * h / sv); return g; }
  function rotPos(T, lx, ly, lz, rx, ry) { const v = new T.Vector3(lx, ly, lz); v.applyEuler(new T.Euler(rx || 0, ry || 0, 0)); return v; }
  /** SERPENTINA: placa de w (x local) × h × t (espessura, z local) com centro em (x,y,z), girada ry (e rx). Aletas como textura (2 faces) ou
   *  chapas reais; tubos de cobre passando por dentro e as curvas em U numa das pontas (ladoU = +1/-1); chapas das pontas galvanizadas. */
  function serpentina(P, c, s, w, h, t, x, y, z, o) {
    o = o || {}; const { K, T } = c, ry = o.ry || 0, rx = o.rx || 0, cobre = K.metal(0xb87333, 0.35), galv = K.metal(0xb9bec4, 0.45);
    const at = (lx, ly, lz) => { const v = rotPos(T, lx, ly, lz, rx, ry); return [x + v.x, y + v.y, z + v.z]; };
    if (s.aletasTex !== false) {
      const m = texAletas(K, T, s.aletaTipo);
      [-1, 1].forEach((sz) => { const p = at(0, 0, sz * t / 2); P.add(planoUV(T, w, h, 0.016, 0.064), m, p[0], p[1], p[2], { rx, ry }); });
    } else {
      const m = K.metal(0xcfd4d8, 0.45), n = Math.min(320, Math.floor(w / 0.004)), passo = w / n;
      const mm = m.side === T.DoubleSide ? m : (m.userData.ds362 || (m.userData.ds362 = (() => { const d = m.clone(); d.side = T.DoubleSide; return d; })()));
      for (let i = 0; i <= n; i++) { const p = at(-w / 2 + i * passo, 0, 0); P.add(new T.PlaneGeometry(t, h), mm, p[0], p[1], p[2], { rx, ry: ry + Math.PI / 2 }); }
    }
    const rows = Math.max(2, Math.round(h / (o.passoTubo || 0.025))), dy = h / rows, cols = t > 0.016 ? 2 : 1;
    for (let k = 0; k < cols; k++) {
      const lz = cols === 2 ? (k ? 1 : -1) * t / 4 : 0;
      for (let j = 0; j < rows; j++) { const ly = -h / 2 + dy * (j + 0.5), p = at(0, ly, lz); P.cil(0.0042, 0.0042, w + 0.012, p[0], p[1], p[2], cobre, { rz: Math.PI / 2, ry, seg: 6 }); }
      const lu = o.ladoU || 1;
      for (let j = 0; j + 1 < rows; j += 2) { const ly = -h / 2 + dy * (j + 1), p = at(lu * (w / 2 + 0.006), ly, lz); P.toro(dy / 2, 0.0042, p[0], p[1], p[2], cobre, { arco: Math.PI, rz: lu > 0 ? -Math.PI / 2 : Math.PI / 2, ry, seg: 8, segT: 6 }); }
    }
    [-1, 1].forEach((sx) => { const p = at(sx * (w / 2 + 0.002), 0, 0); P.caixa(0.003, h + 0.01, t + 0.004, p[0], p[1], p[2], galv, { rx, ry, semArred: true }); });
  }
  /** grade de arame (fios de 2 mm) num plano w × h, centro (x,y,z), girado ry */
  function gradeArame(P, c, w, h, x, y, z, ry, passo, mat) {
    const { T } = c, at = (lx, ly) => { const v = rotPos(T, lx, ly, 0, 0, ry); return [x + v.x, y + v.y, z + v.z]; };
    const nx = Math.max(1, Math.round(w / passo)), ny = Math.max(1, Math.round(h / (passo * 2.2)));
    for (let i = 0; i <= nx; i++) { const p = at(-w / 2 + i * w / nx, 0); P.cil(0.0012, 0.0012, h, p[0], p[1], p[2], mat, { seg: 4 }); }
    for (let j = 0; j <= ny; j++) { const p = at(0, -h / 2 + j * h / ny); P.cil(0.0012, 0.0012, w, p[0], p[1], p[2], mat, { rz: Math.PI / 2, ry, seg: 4 }); }
  }
  /** grade circular de hélice: anéis + raios */
  function gradeRedonda(P, c, R, x, y, z, eixo, mat) {
    const rr = eixo === 'y' ? { rx: Math.PI / 2 } : {};
    for (let i = 1; i <= Math.max(4, Math.round(R / 0.022)); i++) P.toro(i * R / Math.max(4, Math.round(R / 0.022)), 0.0016, x, y, z, mat, Object.assign({ seg: 36, segT: 4 }, rr));
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 6; if (eixo === 'y') P.caixa(R * 2, 0.003, 0.004, x, y, z, mat, { ry: a, semArred: true }); else P.caixa(R * 2, 0.004, 0.003, x, y, z, mat, { rz: a, semArred: true }); }
  }
  /** pá de hélice (raio r0..R, corda máx, passo em rad, varredura) — geometria girada no próprio eixo radial; devolve { geo, dz } */
  function geoPa(T, r0, R, corda, passo, varre) {
    const n = 8, ida = [], volta = [];
    for (let i = 0; i <= n; i++) { const t = i / n, r = r0 + (R - r0) * t, ch = corda * (0.45 + 0.55 * Math.sin(Math.min(1, t * 1.15) * Math.PI / 2)), sw = varre * t * t; ida.push([r, ch * 0.55 + sw]); volta.push([r, -ch * 0.45 + sw * 0.7]); }
    const sh = new T.Shape(); sh.moveTo(ida[0][0], ida[0][1]); ida.slice(1).forEach((p) => sh.lineTo(p[0], p[1])); volta.reverse().forEach((p) => sh.lineTo(p[0], p[1])); sh.closePath();
    const g = new T.ExtrudeGeometry(sh, { depth: 0.0024, bevelEnabled: false, curveSegments: 2 }); g.translate(0, 0, -0.0012); g.rotateX(passo); g.computeBoundingBox();
    return { geo: g, dz: Math.max(Math.abs(g.boundingBox.min.z), Math.abs(g.boundingBox.max.z)) };
  }
  /** HÉLICE axial (eixo 'z' ou 'y'), no sub-grupo Q (que gira). Devolve a meia-profundidade ocupada (m). */
  function helice(Q, c, R, nPas, eixo, mat, o) {
    o = o || {}; const { T, K } = c, r0 = R * 0.2, pa = geoPa(T, r0 * 0.9, R, R * (o.corda || 0.62), o.passo || 0.42, R * 0.18);
    for (let i = 0; i < nPas; i++) { const g = pa.geo.clone(); g.rotateZ(i * TAU / nPas); if (eixo === 'y') g.rotateX(-Math.PI / 2); Q.add(g, mat, 0, 0, 0); }
    const hz = Math.max(pa.dz, 0.02), cubo = K.plastico(o.corCubo || 0x26282b);
    if (eixo === 'y') { Q.cil(r0, r0, hz * 2, 0, 0, 0, cubo, { seg: 18 }); } else Q.cilDeitado(r0, hz * 2, 'z', 0, 0, 0, cubo, { seg: 18 });
    return hz;
  }
  /** motor elétrico (carcaça, aletas de refrigeração, eixo) — eixo z ou y, centro (x,y,z), comprimento L */
  function motor(P, c, r, L, x, y, z, eixo) {
    const { K } = c, m = K.pintado(0x3a3e42), e = eixo === 'y' ? {} : eixo === 'x' ? { rz: Math.PI / 2 } : { rx: Math.PI / 2 };
    P.cil(r, r, L, x, y, z, m, Object.assign({ seg: 18 }, e)); P.cil(r * 0.25, r * 0.25, L + 0.03, x, y, z, K.metal(0xc0c4c8, 0.3), Object.assign({ seg: 8 }, e));
    if (eixo !== 'x') for (let i = 0; i < 8; i++) { const a = i * TAU / 8; const dx = Math.cos(a) * r, dd = Math.sin(a) * r; if (eixo === 'y') P.caixa(0.004, L * 0.8, 0.006, x + dx, y, z + dd, m, { ry: -a, semArred: true }); else P.caixa(0.004, 0.006, L * 0.8, x + dx, y + dd, z, m, { rz: a, semArred: true }); }
  }
  /** compressor hermético (rotativo: corpo + domo + acumulador; scroll: mais alto) com pés de borracha, tampa dos terminais e os canos */
  function compressor(P, c, r, h, x, y, z, o) {
    o = o || {}; const { K } = c, preto = K.pintado(0x1d1f22), cobre = K.metal(0xb87333, 0.35), bor = K.borracha();
    for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.5; P.cil(0.012, 0.014, 0.02, x + Math.cos(a) * r * 0.8, y + 0.01, z + Math.sin(a) * r * 0.8, bor, { seg: 8 }); }
    P.caixa(r * 2.3, 0.006, r * 2.3, x, y + 0.023, z, K.pintado(0x2b2e31), { semArred: true });
    P.cil(r, r, h, x, y + 0.026 + h / 2, z, preto, { seg: 24 }); P.esfera(r, x, y + 0.026 + h, z, preto, { seg: 24, segV: 8, thetaL: Math.PI / 2 });
    P.cil(r * 0.42, r * 0.42, 0.03, x + r * 0.55, y + 0.026 + h * 0.62, z + r * 0.84, K.plastico(0x2a2c2f), { rx: Math.PI / 2 - 0.5, seg: 12 });   /* tampa dos terminais */
    const ra = r * 0.42, xa = x - r - ra - 0.008, ha = h * 0.7; P.cil(ra, ra, ha, xa, y + 0.05 + ha / 2, z, preto, { seg: 16 }); P.esfera(ra, xa, y + 0.05 + ha, z, preto, { seg: 16, segV: 6, thetaL: Math.PI / 2 });   /* acumulador de sucção */
    P.tubo([[xa, y + 0.05 + ha + ra, z], [xa, y + 0.05 + ha + ra + 0.03, z], [x - r * 0.6, y + 0.05 + h * 0.5, z]], 0.0055, cobre, { curvo: true });
    const top = [x, y + 0.026 + h + r, z]; P.tubo([top, [x, top[1] + 0.04, z], o.descarga || [x + 0.05, top[1] + 0.06, z - 0.05]], 0.005, cobre, { curvo: true });   /* descarga */
    if (o.succao) P.tubo([[xa, y + 0.05 + ha + ra + 0.03, z], o.succao], 0.0065, cobre, { curvo: true });
  }
  function capacitor(P, c, x, y, z, o) {
    const { K } = c; P.cil(0.022, 0.022, 0.075, x, y, z, K.metal(0xc7ccd1, 0.3), Object.assign({ seg: 14 }, o || {})); const yt = y + 0.04;
    [-0.008, 0, 0.008].forEach((d) => P.caixa(0.005, 0.01, 0.002, x + d, yt, z, K.metal(0xd4a843, 0.3), { semArred: true }));
  }
  function caixaEletrica(P, c, w, h, d, x, y, z) {
    const { K } = c; P.caixa(w, h, d, x, y, z, K.pintado(0x8c9196), { semArred: true }); P.caixa(w * 0.8, h * 0.6, 0.002, x, y, z + d / 2 + 0.001, K.plastico(0x1f6b3a, 0.6), { semArred: true });
    for (let i = 0; i < 4; i++) P.caixa(0.012, 0.008, 0.008, x - w * 0.3 + i * w * 0.2, y + h * 0.15, z + d / 2 + 0.005, K.plastico(i % 2 ? 0x111111 : 0xd0d0d0), { semArred: true });
  }
  function valvulas(P, c, x, y, z, sx) {
    const { K } = c, lat = K.metal(0xc8a246, 0.32);
    [0, 0.05].forEach((dy, i) => { P.cil(i ? 0.009 : 0.012, i ? 0.009 : 0.012, 0.05, x + sx * 0.025, y + dy, z, lat, { rz: Math.PI / 2, seg: 10 }); P.cil(0.011, 0.011, 0.012, x + sx * 0.052, y + dy, z, K.metal(0x8a6d2e, 0.4), { rz: Math.PI / 2, seg: 6 }); });
  }

  /* ═════════════════════════ desmontagem (peças) ═════════════════════════ */
  function Montador(P, c, ordem, s) {
    const elev = typeof c.obj.elevacao === 'number' ? c.obj.elevacao : (c.m.y0 || 0), T = c.T; let cursor = 0;
    return function peca(nome, fn) {
      const i = ordem.indexOf(nome), fora = i >= 0 && i < s.desm;
      if (!s.desm) { fn(P, false); return null; }
      const g = P.sub(0, 0, 0, { parte: 'p362:' + nome }, (Q) => fn(Q, fora));
      if (fora) {
        g.updateMatrixWorld(true); const b = new T.Box3().setFromObject(g); if (b.isEmpty()) return g;
        const sz = b.getSize(new T.Vector3()), cx = (b.min.x + b.max.x) / 2, cz = (b.min.z + b.max.z) / 2;
        const xa = -c.W / 2 + cursor + sz.x / 2; cursor += sz.x + 0.08;
        g.position.set(xa - cx, -elev - b.min.y + 0.002, c.D / 2 + 0.3 + sz.z / 2 - cz); g.userData.fora362 = true;
      }
      return g;
    };
  }

  /* ═════════════════════════ SPLIT HI-WALL (evaporadora) ═════════════════════════ */
  const ORD_SPLIT = ['tampa', 'filtros', 'aletas', 'painel', 'placa', 'bandeja', 'turbina', 'serpentina'];
  const NOMES = { tampa: 'tampa frontal', filtros: 'filtros de ar', aletas: 'aletas (defletor)', painel: 'carcaça', placa: 'placa eletrônica', bandeja: 'bandeja de condensado', turbina: 'turbina e motor', serpentina: 'serpentina (evaporador)', grelha: 'grelha de entrada', traseira: 'painel de trás', frente: 'painel da frente (grade)', lateral: 'tampa das conexões', gabinete: 'gabinete' };
  function split(P, c) {
    const { K, T, W, H, D } = c, s = st(c.obj), branco = K.plastico(c.cor || 0xf3f4f3, 0.35), cinza = K.plastico(0xdfe2e4, 0.4), escuro = K.plastico(0x2a2d31, 0.7), peca = Montador(P, c, ORD_SPLIT, s);
    /* placa de fixação na parede e a traseira (não saem) */
    P.caixa(W * 0.86, H * 0.78, 0.002, 0, H * 0.5, -D / 2 + 0.001, K.metal(0xb9bec4, 0.5), { semArred: true });
    P.caixa(W - 0.02, H - 0.02, 0.016, 0, H / 2, -D / 2 + 0.01, K.plastico(0xe8eaea, 0.5), { semArred: true });
    P.caixa(W - 0.08, 0.02, D * 0.5, 0, 0.03, D * 0.05, escuro, { semArred: true });                                       /* canal da saída de ar */
    /* canos de cobre (isolados) e a mangueira de dreno saindo por trás, à direita */
    const iso = K.plastico(0x2b2b2b, 0.9); [0, 0.03].forEach((d) => P.tubo([[W / 2 - 0.12 - d, H * 0.4, -D / 2 + 0.03], [W / 2 - 0.12 - d, H * 0.3, -D / 2 - 0.02], [W / 2 + 0.06, 0.05 - d, -D / 2 - 0.03]], d ? 0.008 : 0.011, iso, { curvo: true }));
    P.tubo([[-W / 2 + 0.08, 0.12, -D / 2 + 0.03], [-W / 2 + 0.05, 0.05, -D / 2 - 0.02], [-W / 2 + 0.03, -0.3, -D / 2 - 0.03]], 0.008, K.plastico(0x9aa0a6, 0.6), { curvo: true });
    peca('serpentina', (Q) => {
      serpentina(Q, c, s, W - 0.14, H * 0.42, 0.018, 0, H * 0.5, D / 2 - 0.05, { ladoU: -1 });
      serpentina(Q, c, s, W - 0.14, D * 0.5, 0.018, 0, H * 0.82, D * 0.05, { rx: -Math.PI / 2 + 0.35, ladoU: -1 });
      Q.tubo([[W / 2 - 0.07, H * 0.6, D / 2 - 0.05], [W / 2 - 0.05, H * 0.55, 0], [W / 2 - 0.12, H * 0.4, -D / 2 + 0.03]], 0.0055, K.metal(0xb87333, 0.35), { curvo: true });   /* saída para as linhas */
    });
    peca('turbina', (Q, fora) => {
      const L = W - 0.16, r = Math.min(0.045, H * 0.16), yc = H * 0.3, zc = -0.01;
      Q.sub(-0.02, yc, zc, fora ? {} : { gira: { eixo: 'x', vel: 22 }, parte: 'turbina' }, (R) => {
        for (let i = 0; i < 28; i++) { const a = i * TAU / 28; R.caixa(L, 0.0015, r * 0.42, 0, Math.cos(a) * r * 0.78, Math.sin(a) * r * 0.78, K.plastico(0x5b6168), { rx: a + 0.6, semArred: true }); }
        for (let k = 0; k <= 6; k++) R.cil(r, r, 0.002, -L / 2 + k * L / 6, 0, 0, K.plastico(0x5b6168), { rz: Math.PI / 2, seg: 20 });
      });
      motor(Q, c, 0.03, 0.06, W / 2 - 0.05, yc, zc, 'x');   /* motor da turbina na ponta direita (eixo no comprimento) */
    });
    peca('bandeja', (Q) => { Q.caixa(W - 0.1, 0.014, 0.05, 0, H * 0.24, D / 2 - 0.035, K.plastico(0x7a8088, 0.7), { semArred: true }); Q.caixa(0.03, 0.03, 0.03, -W / 2 + 0.08, H * 0.22, D / 2 - 0.035, K.plastico(0x7a8088, 0.7), { semArred: true }); });
    peca('placa', (Q) => { caixaEletrica(Q, c, 0.05, 0.08, 0.06, W / 2 - 0.04, H * 0.72, -0.04); capacitor(Q, c, W / 2 - 0.04, H * 0.72 - 0.065, -0.04, { rz: Math.PI / 2 }); });
    peca('painel', (Q) => {
      Q.caixa(W, 0.012, D * 0.86, 0, H - 0.006, D * 0.05, branco, { r: 0.004, tinta: true });                               /* topo */
      Q.add(planoUV(T, W - 0.06, D * 0.6, 0.008, 0.2), K.textura('grelhaTopo362', (g, w, h) => { g.fillStyle = '#e9ebec'; g.fillRect(0, 0, w, h); g.fillStyle = '#8f959b'; g.fillRect(0, 0, w * 0.45, h); }, 32, 8), 0, H + 0.0005, D * 0.05, { rx: -Math.PI / 2 });
      if (N380()) N380().lateralSplit(Q, c, branco); else [-1, 1].forEach((sx) => Q.caixa(0.014, H, D, sx * (W / 2 - 0.007), H / 2, 0, branco, { r: 0.006, tinta: true }));       /* laterais ([380ª] com o recorte da boca) */
      Q.caixa(W - 0.02, 0.018, D * 0.35, 0, 0.009, -D * 0.2, branco, { semArred: true, tinta: true });                     /* fundo de trás */
      Q.caixa(0.012, 0.03, 0.025, W / 2 - 0.05, 0.05, D * 0.3, K.plastico(0x55595e), { semArred: true });                    /* motor de passo das aletas */
    });
    peca('aletas', (Q, fora) => {
      /* [380ª] a aleta fechada ficava deitada, 4 cm para fora; agora fecha rente, no recorte inclinado da boca, e as verticais varrem para os lados (js/ar-condicionado-380.js) */
      const b = N380().bocaSplit(H, D); N380().laminas(Q, 0, 0.05, D * 0.16, W - 0.14, 0.05, 0.04, 14, cinza, fora); N380().aleta(Q, s, 0, b.yb, b.zb, W - 0.04, b.corda, branco, b, fora);
    });
    peca('filtros', (Q) => { const m = texMalhaFiltro(K, T); [-1, 1].forEach((sx) => { Q.add(planoUV(T, W / 2 - 0.05, H * 0.5, 0.05, 0.05), m, sx * (W / 4 - 0.005), H * 0.58, D / 2 - 0.028, {}); Q.caixa(W / 2 - 0.04, 0.008, 0.006, sx * (W / 4 - 0.005), H * 0.33, D / 2 - 0.028, K.plastico(0x2c6a8a), { semArred: true }); }); });
    peca('tampa', (Q, fora) => {
      Q.caixa(W - 0.03, H * 0.73 - 0.003, 0.012, 0, H * 0.635 - 0.0015, D / 2 - 0.0065, branco, { r: 0.005, tinta: true });
      Q.caixa(W - 0.06, 0.004, 0.002, 0, H * 0.9, D / 2 - 0.0001, cinza, { semArred: true });
      Q.add(planoUV(T, 0.06, 0.018, 0.06, 0.018), marca(K, 'Brisa', '#f3f4f3', '#7a8188'), -W / 2 + 0.07, H * 0.42, D / 2 + 0.0008, {});
      const vi = Q.sub(W / 2 - 0.12, H * 0.45, D / 2 + 0.0008, {}, (R) => R.add(new T.PlaneGeometry(0.075, 0.028), K.tela(0x0b0f14), 0, 0, 0)); if (!fora) vi.userData.ac362 = 'visor';
    });
  }

  /* ═════════════════════════ CONDENSADORA HORIZONTAL (1 ou 2 hélices) ═════════════════════════ */
  const ORD_COND = ['tampa', 'frente', 'lateral'];
  function condensadora(P, c, o) {
    o = o || {}; const { K, T, W, H, D } = c, s = st(c.obj), corpo = K.plastico(c.cor || 0xeceeee, 0.45), galv = K.metal(0xb4b9bf, 0.45), arame = K.metal(0x8f969c, 0.4), peca = Montador(P, c, ORD_COND, s);
    const nH = o.helices || 1, hb = 0.045, xDiv = W / 2 - Math.max(0.18, W * 0.3), Wf = xDiv + W / 2, hInt = H - hb - 0.012;
    /* base, pés */
    P.caixa(W, 0.012, D, 0, hb - 0.006, 0, galv, { semArred: true });
    [-1, 1].forEach((sx) => P.caixa(0.06, hb - 0.012, D + 0.04, sx * (W / 2 - 0.09), (hb - 0.012) / 2, 0, K.pintado(0x5c6167), { semArred: true }));
    /* serpentina em L (atrás + lateral esquerda) com a grade de arame */
    const tC = Math.min(0.026, D * 0.1), hC = hInt - 0.02;
    serpentina(P, c, s, Wf - 0.03, hC, tC, -W / 2 + (Wf - 0.03) / 2 + 0.012, hb + hC / 2 + 0.01, -D / 2 + tC / 2 + 0.008, { ladoU: 1 });
    serpentina(P, c, s, D - tC - 0.075, hC, tC, -W / 2 + tC / 2 + 0.008, hb + hC / 2 + 0.01, tC / 2 - 0.013, { ry: Math.PI / 2, ladoU: -1 });   /* [380ª] as curvas de cobre atravessavam a chapa da frente em 1 mm */
    gradeArame(P, c, Wf - 0.03, hC, -W / 2 + (Wf - 0.03) / 2 + 0.012, hb + hC / 2 + 0.01, -D / 2 - 0.002, 0, 0.045, arame);
    gradeArame(P, c, D - 0.03, hC, -W / 2 - 0.002, hb + hC / 2 + 0.01, 0, Math.PI / 2, 0.045, arame);
    [-W / 2 + 0.004, xDiv].forEach((x) => P.caixa(0.008, hInt, 0.008, x, hb + hInt / 2, -D / 2 + 0.004, galv, { semArred: true }));   /* colunas */
    /* divisória, compressor, capacitor, caixa elétrica, válvulas */
    P.caixa(0.004, hInt, D - 0.02, xDiv, hb + hInt / 2, 0, galv, { semArred: true });
    const xc = (xDiv + W / 2) / 2, rC = Math.min(0.07, (W / 2 - xDiv) * 0.26, D * 0.24), hCp = Math.min(0.26, hInt * 0.5);
    compressor(P, c, rC, hCp, xc + rC * 0.4, hb, -D * 0.05, { descarga: [xDiv + 0.02, hb + hInt * 0.8, -D / 2 + 0.03], succao: [W / 2 - 0.02, hb + 0.08, D / 2 - 0.05] });
    caixaEletrica(P, c, Math.min(0.12, W / 2 - xDiv - 0.03), 0.09, 0.07, xc, H - 0.08, -D * 0.1); capacitor(P, c, xDiv + 0.03, H - 0.17, D / 2 - 0.04);
    valvulas(P, c, W / 2 - 0.06, hb + 0.06, D / 2 - 0.05, 1);
    /* hélice(s) + suporte + motor — folga: pá entre a grade (frente) e o motor/serpentina (atrás) */
    const zFrenteInt = D / 2 - 0.014, zSerp = -D / 2 + tC + 0.012, alturaH = hInt / nH;
    for (let k = 0; k < nH; k++) {
      const yc = hb + alturaH * (k + 0.5), xg = -W / 2 + Wf / 2 + 0.01, R = Math.min(alturaH, Wf) * 0.39;
      const prov = geoPa(T, R * 0.18, R, R * 0.62, 0.42, R * 0.18), hz = Math.max(prov.dz, 0.02), zFan = zFrenteInt - 0.012 - hz, Lm = Math.min(0.08, Math.max(0.03, zFan - hz - 0.006 - zSerp - 0.01));
      const zMot = zFan - hz - 0.004 - Lm / 2; motor(P, c, Math.min(0.05, R * 0.32), Lm, xg, yc, zMot, 'z');
      P.caixa(0.012, alturaH * 0.9, 0.012, xg, yc, zMot - Lm / 2 - 0.005, galv, { semArred: true }); P.caixa(Wf * 0.7, 0.012, 0.012, xg, yc, zMot - Lm / 2 - 0.005, galv, { semArred: true });   /* suporte em cruz */
      P.cilDeitado(0.006, hz + 0.008, 'z', xg, yc, zFan - hz / 2 - 0.002, galv, { seg: 8 });   /* [378ª] eixo do motor até o cubo da hélice */
      P.sub(xg, yc, zFan, { gira: { eixo: 'z', vel: 13 }, parte: 'helice' }, (Q) => helice(Q, c, R, 3, 'z', K.plastico(0x2b2d31, 0.5)));
      HELICES[c.obj.modelo || 'condensadora12'] = { dz: +hz.toFixed(4), zFan: +zFan.toFixed(4), frente: +zFrenteInt.toFixed(4), traseira: +(zMot - Lm / 2).toFixed(4), serp: +zSerp.toFixed(4), R: +R.toFixed(3), ok: zFan + hz < zFrenteInt - 0.004 && zFan - hz > zMot + Lm / 2 && zMot - Lm / 2 > zSerp };
    }
    peca('frente', (Q) => {
      const sh = new T.Shape(); sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(W / 2, hInt); sh.lineTo(-W / 2, hInt); sh.closePath();
      for (let k = 0; k < nH; k++) { const R = Math.min(alturaH, Wf) * 0.39, ho = new T.Path(); ho.absarc(-W / 2 + Wf / 2 + 0.01, alturaH * (k + 0.5), R + 0.014, 0, TAU, true); sh.holes.push(ho); }
      Q.extrudar(sh, 0.008, 0, hb, D / 2 - 0.004, corpo, { curva: 28, tinta: true });
      for (let k = 0; k < nH; k++) { const R = Math.min(alturaH, Wf) * 0.39, xg = -W / 2 + Wf / 2 + 0.01, yc = hb + alturaH * (k + 0.5); Q.cil(R + 0.014, R + 0.02, 0.02, xg, yc, D / 2 - 0.016, K.plastico(0x2a2c30, 0.6), { rx: Math.PI / 2, aberto: true, seg: 32 }); gradeRedonda(Q, c, R + 0.012, xg, yc, D / 2 + 0.004, 'z', K.plastico(0x2a2c30, 0.5)); }
      Q.add(planoUV(T, 0.1, 0.03, 0.1, 0.03), marca(K, o.marca || 'Polar', '#eceeee', '#5b6168'), W / 2 - 0.12, hb + hInt - 0.06, D / 2 + 0.001, {});
    });
    peca('tampa', (Q) => Q.caixa(W + 0.006, 0.012, D + 0.006, 0, H - 0.006, 0, corpo, { r: 0.004, tinta: true }));
    peca('lateral', (Q) => {
      Q.caixa(0.008, hInt, D, W / 2 - 0.004, hb + hInt / 2, 0, corpo, { semArred: true, tinta: true });
      Q.caixa(W / 2 - xDiv, hInt, 0.006, (W / 2 + xDiv) / 2, hb + hInt / 2, -D / 2 + 0.003, corpo, { semArred: true, tinta: true });
      Q.caixa(0.016, 0.14, 0.11, W / 2 + 0.006, hb + 0.09, D / 2 - 0.07, corpo, { r: 0.004, tinta: true });            /* tampa das válvulas */
      Q.caixa(0.01, 0.03, 0.08, W / 2 + 0.003, H * 0.7, 0, K.plastico(0x9aa0a6), { semArred: true });                        /* pega */
    });
    if (o.suporte || s.suporte) maosFrancesas(P, c, W, D);
  }
  function maosFrancesas(P, c, W, D) {
    const { K } = c, m = K.pintado(0x6b6f74), zW = -D / 2 - 0.05, L = D + 0.07, hm = 0.4, t = 0.03;
    [-1, 1].forEach((sx) => { const x = sx * (W / 2 - 0.1);
      P.caixa(t, t, L, x, -t / 2, zW + L / 2, m, { semArred: true }); P.caixa(t, hm, t, x, -hm / 2, zW + t / 2, m, { semArred: true });
      const dl = Math.hypot(hm - t, L - 0.08), a = Math.atan2(hm - t, L - 0.08); P.caixa(t * 0.8, t * 0.8, dl, x, -hm / 2, zW + (L - 0.08) / 2, m, { rx: -a, semArred: true });
      [0.05, hm - 0.05].forEach((d) => P.cil(0.008, 0.008, 0.012, x, -d, zW - 0.002, K.metal(0xa0a4a8, 0.4), { rx: Math.PI / 2, seg: 6 }));
      P.cil(0.02, 0.02, 0.01, x, 0.005, 0, K.borracha(), { seg: 10 }); });   /* coxim */
    /* chumbadores ficam na parede (a 5 cm atrás do aparelho) */
  }

  /* ═════════════════════════ CONDENSADORA VERTICAL (descarga para cima) ═════════════════════════ */
  function condVertical(P, c) {
    const { K, T, W, H, D } = c, s = st(c.obj), galv = K.metal(0xb4b9bf, 0.45), corpo = K.pintado(0xd8d6cf), peca = Montador(P, c, ['tampa', 'painel', 'lateral'], s);
    const hb = 0.06, hT = 0.1, hC = H - hb - hT - 0.02, tC = 0.03;
    P.caixa(W, 0.02, D, 0, hb - 0.01, 0, galv, { semArred: true }); [-1, 1].forEach((sx) => P.caixa(0.06, hb - 0.02, D, sx * (W / 2 - 0.05), (hb - 0.02) / 2, 0, K.pintado(0x6b4f3a), { semArred: true }));
    [[0, D / 2 - tC / 2 - 0.02, 0], [0, -D / 2 + tC / 2 + 0.02, Math.PI], [-W / 2 + tC / 2 + 0.02, 0, Math.PI / 2], [W / 2 - tC / 2 - 0.02, 0, -Math.PI / 2]].forEach(([x, z, ry], i) => serpentina(P, c, s, (i < 2 ? W : D) - 0.1, hC, tC, x, hb + hC / 2 + 0.01, z, { ry, ladoU: 1, passoTubo: 0.03 }));
    const los = texLosango(K, T, '#1b1d20');
    [[0, D / 2 + 0.001, 0], [0, -D / 2 - 0.001, Math.PI], [-W / 2 - 0.001, 0, Math.PI / 2], [W / 2 + 0.001, 0, -Math.PI / 2]].forEach(([x, z, ry], i) => P.add(planoUV(T, (i < 2 ? W : D) - 0.04, hC, 0.035, 0.035), los, x, hb + hC / 2 + 0.01, z, { ry }));
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([sx, sz]) => P.caixa(0.035, H - hb, 0.035, sx * (W / 2 - 0.0175), hb + (H - hb) / 2, sz * (D / 2 - 0.0175), corpo, { semArred: true }));
    compressor(P, c, 0.1, 0.36, 0.05, hb, 0.02, { descarga: [W / 2 - 0.1, hb + hC * 0.8, D / 2 - 0.08] });
    peca('painel', (Q) => { caixaEletrica(Q, c, 0.16, 0.2, 0.08, -W / 2 + 0.14, hb + 0.35, -D / 2 + 0.12); capacitor(Q, c, -W / 2 + 0.25, hb + 0.3, -D / 2 + 0.14); });
    peca('lateral', (Q) => { Q.caixa(0.2, H - hb - 0.02, 0.012, W / 2 - 0.12, hb + (H - hb) / 2, D / 2 + 0.008, corpo, { semArred: true, tinta: true }); Q.add(planoUV(T, 0.12, 0.035, 0.12, 0.035), marca(K, 'Ártico', '#d8d6cf', '#8a2b20'), W / 2 - 0.12, H - 0.12, D / 2 + 0.016, {}); valvulas(Q, c, W / 2 + 0.002, hb + 0.08, D / 2 - 0.06, 1); });
    /* topo com a grade, motor pendurado e a hélice abaixo */
    const R = Math.min(W, D) * 0.42, yT = H - 0.012;
    peca('tampa', (Q, fora) => {
      const sh = new T.Shape(); sh.moveTo(-W / 2, -D / 2); sh.lineTo(W / 2, -D / 2); sh.lineTo(W / 2, D / 2); sh.lineTo(-W / 2, D / 2); sh.closePath(); const ho = new T.Path(); ho.absarc(0, 0, R + 0.02, 0, TAU, true); sh.holes.push(ho);
      Q.extrudar(sh, 0.012, 0, yT, 0, corpo, { rx: Math.PI / 2, curva: 32, tinta: true });
      Q.cil(R + 0.02, R + 0.03, hT, 0, H - hT / 2 - 0.012, 0, corpo, { aberto: true, seg: 36 });   /* bocal */
      gradeRedonda(Q, c, R + 0.03, 0, H + 0.004, 0, 'y', K.metal(0x2a2c2e, 0.5));
      motor(Q, c, 0.07, 0.11, 0, H - 0.07, 0, 'y');
      const hz = Math.max(geoPa(T, R * 0.18, R, R * 0.7, 0.36, R * 0.18).dz, 0.02), yH = H - 0.07 - 0.055 - hz - 0.006; Q.sub(0, yH, 0, fora ? {} : { gira: { eixo: 'y', vel: 11 }, parte: 'helice' }, (R2) => helice(R2, c, R, 3, 'y', K.metal(0x8f969c, 0.4), { corda: 0.7, passo: 0.36, corCubo: 0x3a3e42 }));
      const rSerp = Math.min(W, D) / 2 - 0.02 - 0.03; HELICES[c.obj.modelo || 'vertical'] = { R: +R.toFixed(3), dz: +hz.toFixed(4), yH: +yH.toFixed(3), motorBase: +(H - 0.125).toFixed(3), rSerp: +rSerp.toFixed(3), ok: yH + hz < H - 0.125 - 0.002 && R < rSerp };
    });
  }

  /* ═════════════════════════ CONDENSADORA COMPACTA REDONDA (foto 8) ═════════════════════════ */
  function condRedonda(P, c) {
    const { K, T, W, H, D } = c, s = st(c.obj), r = Math.min(W - 0.12, D) / 2, xc = -0.06, branco = K.plastico(c.cor || 0xeeeeec, 0.45), peca = Montador(P, c, ['tampa', 'lateral'], s);
    P.cil(r + 0.01, r + 0.01, 0.05, xc, 0.025, 0, branco, { seg: 36 });
    const hC = H - 0.14; P.add(new T.CylinderGeometry(r - 0.025, r - 0.025, hC, 40, 1, true), texAletas(K, T, s.aletaTipo), xc, 0.05 + hC / 2, 0, {});
    const geoL = new T.CylinderGeometry(r, r, hC, 40, 1, true), uv = geoL.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * TAU * r / 0.03, uv.getY(i) * hC / 0.03);
    P.add(geoL, texLosango(K, T, '#22262a'), xc, 0.05 + hC / 2, 0, {});
    compressor(P, c, 0.06, 0.2, xc, 0.05, 0, { descarga: [xc + r - 0.05, 0.3, 0] });
    for (let i = 0; i < 4; i++) P.caixa(0.012, hC, 0.012, xc + Math.cos(i * TAU / 4 + 0.78) * (r - 0.005), 0.05 + hC / 2, Math.sin(i * TAU / 4 + 0.78) * (r - 0.005), branco, { semArred: true });
    peca('lateral', (Q) => { Q.caixa(0.13, H - 0.1, 0.18, W / 2 - 0.065, (H - 0.1) / 2 + 0.05, 0, branco, { r: 0.012, tinta: true }); valvulas(Q, c, W / 2, 0.12, 0.04, 1); caixaEletrica(Q, c, 0.08, 0.1, 0.06, W / 2 - 0.07, H - 0.2, 0); capacitor(Q, c, W / 2 - 0.07, H - 0.33, 0.04); });
    peca('tampa', (Q, fora) => {
      Q.cil(r + 0.012, r + 0.012, 0.07, xc, H - 0.035 - 0.02, 0, branco, { aberto: true, seg: 40 }); Q.toro(r + 0.006, 0.012, xc, H - 0.02, 0, branco, { rx: Math.PI / 2, seg: 40 }); Q.add(new T.RingGeometry(r - 0.012, r + 0.012, 40), branco, xc, H - 0.0899, 0, { rx: Math.PI / 2 });   /* [378ª] assento do aro na tela (o aro flutuava 1 cm em volta) */
      for (let i = 0; i < 18; i++) Q.caixa(r, 0.008, 0.008, xc + Math.cos(i * TAU / 18) * r / 2, H - 0.02, Math.sin(i * TAU / 18) * r / 2, branco, { ry: -i * TAU / 18, semArred: true });
      Q.cil(0.05, 0.05, 0.02, xc, H - 0.02, 0, branco, { seg: 20 }); motor(Q, c, 0.045, 0.07, xc, H - 0.07, 0, 'y');
      const Rr = r - 0.04, hz = Math.max(geoPa(T, Rr * 0.18, Rr, Rr * 0.62, 0.42, Rr * 0.18).dz, 0.02), yH = H - 0.105 - hz - 0.006;
      Q.sub(xc, yH, 0, fora ? {} : { gira: { eixo: 'y', vel: 12 }, parte: 'helice' }, (R) => helice(R, c, Rr, 3, 'y', K.plastico(0x2b2d31)));
      HELICES[c.obj.modelo || 'redonda'] = { R: +Rr.toFixed(3), dz: +hz.toFixed(4), yH: +yH.toFixed(3), motorBase: +(H - 0.105).toFixed(3), rSerp: +(r - 0.025 - 0.005).toFixed(3), ok: yH + hz < H - 0.105 - 0.002 && Rr < r - 0.03 };
    });
    maosFrancesas(P, c, W * 0.8, D);
  }

  /* ═════════════════════════ AR DE JANELA (com as partes internas) ═════════════════════════ */
  function janela(P, c, o) {
    o = o || {}; const { K, T, W, H, D } = c, s = st(c.obj), gab = K.pintado(0xd7dbde), corpo = K.plastico(c.cor || 0xf1f0ea, 0.4), peca = Montador(P, c, ['frente', 'gabinete'], s);
    P.caixa(W - 0.01, 0.012, D - 0.01, 0, 0.006, 0, K.metal(0xa9aeb4, 0.5), { semArred: true });                                     /* chassi */
    P.caixa(W - 0.02, H - 0.03, 0.012, 0, H / 2, D * 0.08, K.plastico(0x2f3337, 0.8), { semArred: true });                           /* divisória isolada */
    serpentina(P, c, s, W - 0.08, H * 0.58, 0.03, 0, H * 0.35, D / 2 - 0.06, { ladoU: 1 });                                            /* evaporador (dentro) */
    serpentina(P, c, s, W - 0.075, H - 0.06, 0.03, 0.005, H / 2, -D / 2 + 0.03, { ladoU: -1 });                                          /* condensador (fora) */
    motor(P, c, 0.05, 0.1, -W * 0.12, H * 0.5, -D * 0.08, 'z');
    P.sub(-W * 0.12, H * 0.5, D * 0.2, { gira: { eixo: 'z', vel: 18 }, parte: 'turbina' }, (Q) => { for (let i = 0; i < 24; i++) { const a = i * TAU / 24; Q.caixa(0.02, 0.0015, 0.07, Math.cos(a) * 0.07, Math.sin(a) * 0.07, 0, K.plastico(0x5b6168), { rz: a + 1.2, semArred: true }); } Q.cil(0.08, 0.08, 0.003, 0, 0, -0.035, K.plastico(0x5b6168), { rx: Math.PI / 2, seg: 24 }); });
    const Rh = Math.min(H * 0.4, W * 0.3), zF = -D / 2 + 0.03 + 0.015 + 0.045;
    P.cil(Rh + 0.012, Rh + 0.012, 0.06, -W * 0.12, H * 0.5, zF, K.plastico(0x3a3d41), { rx: Math.PI / 2, aberto: true, seg: 30 });     /* anel da hélice */
    P.sub(-W * 0.12, H * 0.5, zF, { gira: { eixo: 'z', vel: 15 }, parte: 'helice' }, (Q) => helice(Q, c, Rh, 4, 'z', K.metal(0x9aa0a6, 0.4), { corda: 0.55, passo: 0.38 }));
    compressor(P, c, 0.05, 0.17, W * 0.28, 0.012, -D * 0.22, { descarga: [W * 0.3, H * 0.75, -D / 2 + 0.05] }); capacitor(P, c, W * 0.3, H * 0.7, D * 0.2);
    caixaEletrica(P, c, 0.1, 0.08, 0.05, W * 0.3, H * 0.75, D * 0.3);
    peca('gabinete', (Q) => {
      Q.caixa(W, 0.008, D, 0, H - 0.004, 0, gab, { semArred: true, tinta: true });
      [-1, 1].forEach((sx) => { Q.caixa(0.008, H, D, sx * (W / 2 - 0.004), H / 2, 0, gab, { semArred: true, tinta: true }); for (let i = 0; i < 6; i++) Q.caixa(0.004, 0.012, D * 0.35, sx * (W / 2 + 0.001), H * 0.25 + i * 0.045, -D * 0.22, K.plastico(0x2b2d2e), { semArred: true }); });
      gradeArame(Q, c, W - 0.04, H - 0.06, 0, H / 2, -D / 2 - 0.003, 0, 0.04, K.metal(0x8a8f96, 0.4));
    });
    peca('frente', (Q) => {
      N380().frenteJanela(Q, c, false);   /* [380ª] a frente era uma placa inteira: agora tem a entrada e a saída do ar abertas, com lâminas que varrem */
    });
    if (o.tabua) { P.caixa(W + 0.1, 0.025, 0.32, 0, -0.0125, -D / 2 + 0.12, K.madeira(0x6b4a2e)); }
  }

  /* ═════════════════════════ dutado (embutido no forro) e exaustor de parede ═════════════════════════ */
  function dutado(P, c) {
    const { K, T, W, H, D } = c, s = st(c.obj), galv = K.pintado(0xc3c8cd);
    P.caixa(W, H, D, 0, H / 2, 0, galv, { semArred: true });
    P.caixa(W * 0.8, H * 0.6, 0.06, 0, H * 0.5, D / 2 + 0.03, galv, { semArred: true });                                             /* colarinho de insuflamento */
    P.add(planoUV(T, W * 0.8, H * 0.7, 0.05, 0.05), texMalhaFiltro(K, T), 0, H * 0.5, -D / 2 - 0.002, { ry: Math.PI });              /* filtro do retorno */
    serpentina(P, c, s, W * 0.85, H * 0.8, 0.04, 0, H / 2, D * 0.1, {});
    [-1, 1].forEach((sx) => P.sub(sx * W * 0.22, H * 0.48, -D * 0.2, { gira: { eixo: 'x', vel: 20 }, parte: 'turbina' }, (Q) => { for (let i = 0; i < 20; i++) { const a = i * TAU / 20; Q.caixa(W * 0.25, 0.0015, 0.03, 0, Math.cos(a) * 0.065, Math.sin(a) * 0.065, K.plastico(0x5b6168), { rx: a + 0.6, semArred: true }); } }));
    motor(P, c, 0.05, 0.12, 0, H * 0.48, -D * 0.2, 'z');
    caixaEletrica(P, c, 0.12, 0.1, 0.05, W / 2 - 0.1, H * 0.5, -D / 2 + 0.06);
    P.caixa(0.04, 0.03, 0.03, -W / 2 - 0.02, H * 0.3, D * 0.1, K.plastico(0x9aa0a6), { semArred: true });                            /* saída do dreno */
  }
  function exaustor(P, c) {
    const { K, W, H, D } = c, R = Math.min(W, H) / 2 - 0.02, preto = K.plastico(0x1f2124, 0.6), yc = H / 2;
    P.cil(R + 0.012, R + 0.012, D * 0.8, 0, yc, 0, K.metal(0x8a8f96, 0.5), { rx: Math.PI / 2, aberto: true, seg: 36 });
    P.toro(R + 0.012, 0.01, 0, yc, D * 0.4, K.metal(0x8a8f96, 0.5), { seg: 36 });
    gradeRedonda(P, c, R + 0.01, 0, yc, D / 2, 'z', K.metal(0x6b6f74, 0.5));
    motor(P, c, 0.05, 0.05, 0, yc, -0.05, 'z'); [0, 1, 2].forEach((i) => P.caixa(R * 2, 0.008, 0.008, 0, yc, -0.045, K.metal(0x6b6f74, 0.5), { rz: i * Math.PI / 3, semArred: true }));
    P.sub(0, yc, 0.015, { gira: { eixo: 'z', vel: 16 }, parte: 'helice' }, (Q) => helice(Q, c, R - 0.008, 5, 'z', preto, { corda: 0.6, passo: 0.45 }));
  }

  /* ═════════════════════════ registro ═════════════════════════ */
  const NOVOS = {
    split9: { rotulo: 'Split hi-wall 9.000 BTU/h — evaporadora 80 × 28,5 × 20 cm (por dentro, desmontável)', w: 0.8, d: 0.2, h: 0.285, y0: 2.2, build: split, tipo362: 'split' },
    split18: { rotulo: 'Split hi-wall 18.000 BTU/h — evaporadora 96 × 30 × 22 cm (por dentro, desmontável)', w: 0.96, d: 0.22, h: 0.3, y0: 2.2, build: split, tipo362: 'split' },
    split24: { rotulo: 'Split hi-wall 24.000 BTU/h — evaporadora 108 × 33 × 24 cm (por dentro, desmontável)', w: 1.08, d: 0.24, h: 0.33, y0: 2.2, build: split, tipo362: 'split' },
    condensadora_suporte: { rotulo: 'Condensadora 18.000 BTU/h em mãos-francesas na parede — 80 × 30 × 55 cm', w: 0.8, d: 0.3, h: 0.55, y0: 0.6, build: (P, c) => condensadora(P, c, { suporte: true }), tipo362: 'cond' },
    condensadora_vertical: { rotulo: 'Condensadora vertical 60.000 BTU/h — descarga para cima, 76 × 76 × 92 cm', w: 0.76, d: 0.76, h: 0.92, build: condVertical, tipo362: 'cond' },
    condensadora_redonda: { rotulo: 'Condensadora compacta redonda 12.000 BTU/h — descarga para cima, 62 × 50 × 64 cm', w: 0.62, d: 0.5, h: 0.64, y0: 0.8, build: condRedonda, tipo362: 'cond' },
    vrf2: { rotulo: 'Condensadora VRF/multi-split — 2 hélices, 94 × 37 × 134 cm', w: 0.94, d: 0.37, h: 1.34, build: (P, c) => condensadora(P, c, { helices: 2, marca: 'Polar VRF' }), tipo362: 'cond' },
    janela_caixa: { rotulo: 'Ar de janela 10.000 BTU/h na caixa da parede, apoiado em tábua — 56 × 38 × 58 cm', w: 0.56, d: 0.58, h: 0.38, y0: 1.5, build: (P, c) => janela(P, c, { tabua: true }), tipo362: 'janela' },
    dutado: { rotulo: 'Split dutado (embutido no forro) 36.000 BTU/h — 100 × 60 × 25 cm, com colarinho e filtro de retorno', w: 1.0, d: 0.6, h: 0.25, y0: 2.6, build: dutado, tipo362: 'dutado' },
  };
  const SUBST = { split12: { build: split, tipo362: 'split' }, condensadora12: { build: (P, c) => condensadora(P, c, {}), tipo362: 'cond' }, janela10: { build: (P, c) => janela(P, c, {}), tipo362: 'janela' } };
  function tipoDe(o) { const R = OD() && OD().REG['ar-condicionado']; if (!R) return ''; const k = R.modelos[o.modelo] ? o.modelo : R.padrao, m = R.modelos[k]; return (m && m.tipo362) || ''; }
  function ordemDe(o) { const t = tipoDe(o), m = o.modelo; if (N380() && N380().ORDENS[m]) return N380().ORDENS[m]; if (t === 'split') return ORD_SPLIT; if (t === 'janela') return ['frente', 'gabinete']; if (m === 'condensadora_vertical') return ['tampa', 'painel', 'lateral']; if (m === 'condensadora_redonda') return ['tampa', 'lateral']; if (t === 'cond') return ORD_COND; return []; }

  /* visor e aleta: registrados no "depois" de cada aparelho montado; animados a cada quadro */
  const VIVOS = new Set();
  function depois(g, ctx) {
    const o = ctx.obj, T = ctx.T; if (ctx.wf) return;
    g.traverse((x) => {
      const k = x.userData && x.userData.ac362; if (!k) return;
      if (k === 'visor') { const malha = x.children.find((m) => m.isMesh); if (!malha) return; const cv = document.createElement('canvas'); cv.width = 160; cv.height = 60; const tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; malha.material = new T.MeshBasicMaterial({ map: tx }); VIVOS.add({ tipo: 'visor', x, o, cv, tx, sig: '' }); }
      if (k === 'flap' || k === 'laminas') VIVOS.add({ tipo: 'flap', x, o, t: Math.random() * 6 });
    });
  }
  function desenharVisor(e, s) {
    const g = e.cv.getContext('2d'), w = e.cv.width, h = e.cv.height; g.fillStyle = '#05080b'; g.fillRect(0, 0, w, h);
    if (!s.ligado) { g.fillStyle = '#7f1d1d'; g.beginPath(); g.arc(w - 12, h - 12, 4, 0, TAU); g.fill(); e.tx.needsUpdate = true; return; }
    const md = MODOS.find((m) => m[0] === s.modo) || MODOS[0]; g.fillStyle = '#7dd3fc'; g.font = 'bold 40px monospace'; g.textBaseline = 'middle'; g.fillText(String(s.temp), 8, h / 2 + 2); g.font = '16px monospace'; g.fillText('°C', 58, 16);
    g.font = '20px sans-serif'; g.fillText(md[1], 92, 20); const nb = { auto: 0, baixa: 1, media: 2, alta: 3 }[s.vent] || 0; for (let i = 0; i < 3; i++) { g.fillStyle = i < nb || (!nb && i === 0) ? '#7dd3fc' : '#1e3a4a'; g.fillRect(92 + i * 9, 50 - i * 6 - 6, 6, 6 + i * 6); }
    if (!nb) { g.fillStyle = '#7dd3fc'; g.font = '11px sans-serif'; g.fillText('AUTO', 122, 44); } if (s.swing) { g.fillStyle = '#7dd3fc'; g.font = '14px sans-serif'; g.fillText('⇕', 136, 20); }
    e.tx.needsUpdate = true;
  }
  function noCenario(x, eng) { let p = x; while (p && p.parent) { if (p === eng._group) return true; p = p.parent; } return p === eng._group; }
  function porQuadro(dt, view, eng) {
    if (!eng || !VIVOS.size) return;
    VIVOS.forEach((e) => {
      if (!noCenario(e.x, eng)) { VIVOS.delete(e); return; }
      const s = st(e.o);
      if (e.tipo === 'visor') { const sig = JSON.stringify([s.ligado, s.temp, s.modo, s.vent, s.swing]); if (sig !== e.sig) { e.sig = sig; desenharVisor(e, s); } return; }
      if (window.View3D && View3D._camera && Math.hypot(View3D._camera.x - e.o.x, View3D._camera.z - e.o.y) > 20) return;   /* [380ª] longe, a aleta espera parada */
      if (N380()) N380().animar(e, s, Math.min(dt || 0.016, 0.1));
    });
  }

  /* ═════════════════════════ bipes, gravação, controle remoto ═════════════════════════ */
  let AC = null;
  function bip(n) { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume(); for (let i = 0; i < (n || 1); i++) { const t = AC.currentTime + i * 0.13, os = AC.createOscillator(), ga = AC.createGain(); os.type = 'square'; os.frequency.value = 2700; ga.gain.setValueAtTime(0.0001, t); ga.gain.exponentialRampToValueAtTime(0.05, t + 0.005); ga.gain.exponentialRampToValueAtTime(0.0001, t + 0.08); os.connect(ga); ga.connect(AC.destination); os.start(t); os.stop(t + 0.09); } } catch (e) { /* sem áudio */ } }
  function copias(id) { const out = new Set(); [window.View3D && View3D._map, window.View3D && View3D._engine && View3D._engine.mapData, window.MapView && MapView._map].forEach((m) => ((m && m.objects) || []).forEach((o) => { if (o.id === id) out.add(o); })); return [...out]; }
  function gravar(id, patch, refazer) {
    if (window.Interacao && Interacao.gravarObj && !refazer) { Interacao.gravarObj(id, patch); return; }
    const fn = (x) => Object.assign(x, JSON.parse(JSON.stringify(patch)));
    if (window.InfraTipos && InfraTipos.paraTodos) InfraTipos.paraTodos(id, fn); else copias(id).forEach(fn);
    if (refazer) { let feito = false; try { if (window.InfraTipos && InfraTipos.refazer) { InfraTipos.refazer(id); feito = true; } } catch (e) { /* ignora */ }
      if (!feito) { try { const E = window.View3D && View3D._engine, oe = E && (E.mapData.objects || []).find((x) => x.id === id); if (oe && E.rebuildObjectIncremental) E.rebuildObjectIncremental(oe); } catch (e) { /* ignora */ } } }
    try { if (window.InfraTipos && InfraTipos.salvar) InfraTipos.salvar(); else if (window.View3D && View3D._map && window.DB) DB.saveMap(View3D._map); } catch (e) { /* ignora */ }
  }
  function acao(o, k) {
    const s = st(o), ac = Object.assign({}, o.ac362 || {}); let lig = s.ligado;
    if (k === 'power') { lig = !lig; bip(lig ? 2 : 1); }
    else { bip(1);
      if (k === 'mais') ac.temp = cl(s.temp + 1, 16, 31); if (k === 'menos') ac.temp = cl(s.temp - 1, 16, 31);
      if (k === 'modo') { const i = MODOS.findIndex((m) => m[0] === s.modo); ac.modo = MODOS[(i + 1) % MODOS.length][0]; }
      if (k === 'vent') { const i = VENTS.findIndex((m) => m[0] === s.vent); ac.vent = VENTS[(i + 1) % VENTS.length][0]; }
      if (k === 'swing') ac.swing = !s.swing;
      if (k === 'aleta') { ac.swing = false; const pos = [20, 35, 50, 65, 80], i = pos.findIndex((p) => p >= s.aleta + 1); ac.aleta = pos[i < 0 ? 0 : i]; } }
    const v = ac.vent || s.vent; gravar(o.id, { ac362: ac, ligado: lig, velocidade: VEL[v] || 1 });
    atualizarControle(o.id);
  }
  function objPorId(id) { const E = window.View3D && View3D._engine; return ((E && E.mapData && E.mapData.objects) || []).find((x) => x.id === id) || copias(id)[0] || null; }
  let CTRL = null;
  function abrirControle(id) {
    const o = objPorId(id); if (!o) return; fecharControle(); const T7 = window.Teclas377;
    if (T7) {   /* [377ª] "ter os símbolos nas teclas e na carcaça do controle": o mesmo controle do objeto 3D (controle-ar377), com visor */
      const d = document.createElement('div'); d.className = 'ac362-controle tc377-j'; d.dataset.id = id; d.innerHTML = T7.corpoHtml(T7.plantaDe({ tipo: 'controle-ar377' })) + '<div class="lado" style="width:170px"><b>❄️ ' + esc(o.nome || 'Ar-condicionado') + '</b><div style="font-size:11px;opacity:.75;margin:6px 0">Cada comando dá um bipe no aparelho.</div><button type="button" class="btn sm" data-fechar style="background:#dc2626;color:#fff;width:100%">✕ Fechar</button></div>'; document.body.appendChild(d); CTRL = d;
      ['pointerdown', 'mousedown', 'keydown', 'wheel'].forEach((t) => d.addEventListener(t, (e) => e.stopPropagation())); d.addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; if (b.hasAttribute('data-fechar')) { fecharControle(); return; } const ob = objPorId(id); if (b.dataset.k && ob) { T7.pisca(d); acao(ob, b.dataset.k); } });
      if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) { /* ignora */ } atualizarControle(id); return;
    }
    const d = document.createElement('div'); d.className = 'ac362-controle'; d.dataset.id = id;
    d.style.cssText = 'position:fixed;right:24px;top:90px;z-index:9000;width:170px;background:linear-gradient(#f4f5f6,#dfe2e5);border:1px solid #9aa0a6;border-radius:26px 26px 34px 34px;box-shadow:0 10px 30px rgba(0,0,0,.4);padding:10px 12px 16px;font:12px system-ui;color:#222;user-select:none';
    const bt = (k, t, extra) => '<button type="button" data-k="' + k + '" style="border:1px solid #b5bac0;border-radius:10px;background:#fff;padding:7px 0;cursor:pointer;font:600 12px system-ui;transition:background .12s,transform .08s' + (extra || '') + '">' + t + '</button>';
    d.innerHTML = '<div data-arr style="display:flex;justify-content:space-between;align-items:center;cursor:move;margin-bottom:6px"><b style="font-size:11px;color:#555">Brisa · controle</b><button type="button" data-fechar style="border:0;background:transparent;font-size:15px;cursor:pointer" title="Fechar">✕</button></div>'
      + '<div data-lcd style="background:#a9c2a0;border:2px solid #5b6b56;border-radius:6px;height:58px;padding:4px 6px;font:bold 12px monospace;color:#1c2a19;margin-bottom:8px"></div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">' + bt('power', '⏻', ';grid-column:span 2;background:#e11d48;color:#fff;border-color:#9f1239') + bt('mais', 'TEMP ▲') + bt('menos', 'TEMP ▼') + bt('modo', 'MODO') + bt('vent', 'VENT.') + bt('swing', 'OSCILAR') + bt('aleta', 'ALETA') + '</div>'
      + '<div style="font-size:10.5px;color:#666;margin-top:8px;text-align:center">Cada comando dá um bipe no aparelho.</div>';
    document.body.appendChild(d); CTRL = d;
    d.querySelector('[data-fechar]').onclick = fecharControle;
    d.addEventListener('pointerdown', (e) => e.stopPropagation());
    d.querySelectorAll('button[data-k]').forEach((b) => { b.onmouseenter = () => { if (!/e11d48/.test(b.style.background)) b.style.background = '#eef2f7'; }; b.onmouseleave = () => { if (!/e11d48/.test(b.style.background)) b.style.background = '#fff'; }; b.onmousedown = () => { b.style.transform = 'scale(.94)'; }; b.onmouseup = () => { b.style.transform = ''; };
      b.onclick = () => { const ob = objPorId(id); if (ob) acao(ob, b.dataset.k); }; });
    const arr = d.querySelector('[data-arr]'); arr.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = d.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top; const mv = (ev) => { d.style.left = (ev.clientX - dx) + 'px'; d.style.top = (ev.clientY - dy) + 'px'; d.style.right = 'auto'; }; const up = () => { document.removeEventListener('pointermove', mv); document.removeEventListener('pointerup', up); }; document.addEventListener('pointermove', mv); document.addEventListener('pointerup', up); });
    if (document.pointerLockElement) try { document.exitPointerLock(); } catch (e) { /* ignora */ }
    atualizarControle(id);
  }
  function atualizarControle(id) {
    if (!CTRL || CTRL.dataset.id !== id) return; const o = objPorId(id); if (!o) return; const v377 = CTRL.querySelector('[data-lcd377]'); if (v377) { v377.replaceChildren(Teclas377.visor(o)); return; } const s = st(o), md = MODOS.find((m) => m[0] === s.modo) || MODOS[0], vn = VENTS.find((v) => v[0] === s.vent) || VENTS[0];
    CTRL.querySelector('[data-lcd]').innerHTML = s.ligado ? '<div style="display:flex;justify-content:space-between"><span style="font-size:26px">' + s.temp + '°</span><span>' + md[1] + ' ' + esc(md[2]) + '</span></div><div>Vent.: ' + esc(vn[1]) + (s.swing ? ' · oscilando' : ' · aleta ' + s.aleta + '°') + '</div>' : '<div style="opacity:.55;padding-top:14px">desligado</div>';
  }
  function fecharControle() { if (CTRL) CTRL.remove(); CTRL = null; }
  function desmontar(o, passo) {
    const ord = ordemDe(o); if (!ord.length) return false; const s = st(o), n = cl(passo === 'tudo' ? ord.length : passo === 'nada' ? 0 : s.desm + passo, 0, ord.length);
    if (n === s.desm) return false; gravar(o.id, { ac362: Object.assign({}, o.ac362 || {}, { desm: n }) }, true); return true;
  }

  /* ═════════════════════════ painel de propriedades ═════════════════════════ */
  function painelExtra(o) {
    const s = st(o), t = tipoDe(o), ord = ordemDe(o), op = (arr, v) => arr.map((a) => '<option value="' + a[0] + '"' + (a[0] === v ? ' selected' : '') + '>' + esc(a[a.length - 1]) + '</option>').join('');
    const lin = (r, h) => '<label class="map-panel-field" style="display:flex;justify-content:space-between;gap:6px;align-items:center"><span>' + r + '</span>' + h + '</label>';
    let h = '<div class="map-panel-section ac362"><div class="map-panel-section-title">❄️ Ar-condicionado</div>';
    if (COMANDO.test(t)) h += lin('Temperatura (°C)', '<input type="number" data-ac="temp" min="16" max="31" step="1" value="' + s.temp + '" style="width:64px">') + lin('Modo', '<select data-ac="modo">' + op(MODOS, s.modo) + '</select>') + lin('Ventilação', '<select data-ac="vent">' + op(VENTS, s.vent) + '</select>');
    if (VARRE.test(t)) h += (t === 'janela' ? '' : lin('Aleta (°)', '<input type="number" data-ac="aleta" min="10" max="85" step="5" value="' + s.aleta + '" style="width:64px"' + (s.swing ? ' disabled' : '') + '>') ) + '<label style="display:flex;gap:6px;font-size:12px"><input type="checkbox" data-ac="swing"' + (s.swing ? ' checked' : '') + '> Aletas varrendo o ambiente</label>'
      + '<label style="display:flex;gap:6px;font-size:12px' + (s.swing ? '' : ';opacity:.5') + '"><input type="checkbox" data-ac="swingH"' + (s.swingH !== false ? ' checked' : '') + (s.swing ? '' : ' disabled') + '> Também para os lados (lâminas verticais)</label>';
    if (t) h += '<label style="display:flex;gap:6px;font-size:12px" title="Desenha o ar saindo pela boca, no ângulo em que a aleta está. Só perto do aparelho."><input type="checkbox" data-ac="fluxo"' + (s.fluxo ? ' checked' : '') + '> Mostrar o fluxo de ar no 3D</label>';
    if (t) h += '<div style="font-size:11.5px;margin:6px 0 2px;opacity:.85">Aletas finas de alumínio (serpentinas)</div><label style="display:flex;gap:6px;font-size:12px"><input type="checkbox" data-ac="aletasTex"' + (s.aletasTex !== false ? ' checked' : '') + '> Só textura (leve — padrão)</label>'
      + lin('Textura', '<select data-ac="aletaTipo"' + (s.aletasTex === false ? ' disabled style="opacity:.5"' : '') + '>' + op([['opaca', 'Opaca (fundo escuro entre as aletas)'], ['vazada', 'Vazada (vãos transparentes)']], s.aletaTipo) + '</select>');
    if (t === 'cond' && o.modelo !== 'condensadora_suporte' && o.modelo !== 'condensadora_redonda' && o.modelo !== 'condensadora_vertical') h += '<label style="display:flex;gap:6px;font-size:12px"><input type="checkbox" data-ac="suporte"' + (s.suporte ? ' checked' : '') + '> Em mãos-francesas na parede</label>';
    if (ord.length) h += '<div style="font-size:11.5px;margin:6px 0 2px">Montagem: <b>' + (s.desm ? s.desm + ' de ' + ord.length + ' peças tiradas' : 'montado') + '</b>' + (s.desm < ord.length ? ' — próxima: ' + esc(NOMES[ord[s.desm]] || ord[s.desm]) : '') + '</div>'
      + '<div style="display:flex;gap:4px;flex-wrap:wrap"><button type="button" class="btn sm" data-acd="-1"' + (s.desm ? '' : ' disabled') + '>◀ Remontar</button><button type="button" class="btn sm" data-acd="1"' + (s.desm < ord.length ? '' : ' disabled') + '>Desmontar ▶</button><button type="button" class="btn sm" data-acd="tudo">Tudo</button><button type="button" class="btn sm" data-acd="nada">Montar tudo</button></div>';
    if (COMANDO.test(t)) h += '<button type="button" class="btn sm" data-acctrl style="margin-top:6px">🎮 Controle remoto</button>';
    h += '<div style="font-size:10.5px;opacity:.7;margin-top:4px">No 3D, E no aparelho: ligar/desligar, controle remoto, desmontar e remontar. As peças tiradas ficam no chão, à frente.</div></div>';
    return h;
  }
  function wireExtra(panel, o, ctx, salvar) {
    const box = panel.querySelector('.ac362'); if (!box) return;
    box.addEventListener('change', (e) => {
      const k = e.target.dataset.ac; if (!k) return; const ac = Object.assign({}, o.ac362 || {});
      if (e.target.type === 'checkbox') ac[k] = e.target.checked; else if (k === 'modo' || k === 'vent' || k === 'aletaTipo') ac[k] = e.target.value; else { const v = parseFloat(String(e.target.value).replace(',', '.')); if (!Number.isFinite(v)) return; ac[k] = v; }
      const patch = { ac362: ac }; if (k === 'vent') patch.velocidade = VEL[ac.vent] || 1; salvar(patch);
    });
    box.querySelectorAll('[data-acd]').forEach((b) => b.addEventListener('click', () => { const v = b.dataset.acd, s = st(o), n = ordemDe(o).length; const nd = v === 'tudo' ? n : v === 'nada' ? 0 : cl(s.desm + (+v), 0, n); salvar({ ac362: Object.assign({}, o.ac362 || {}, { desm: nd }) }); }));
    const bc = box.querySelector('[data-acctrl]'); if (bc) bc.addEventListener('click', () => abrirControle(o.id));
  }

  /* ═════════════════════════ E (interação) ═════════════════════════ */
  function regInteracao() {
    const I = window.Interacao; if (!I || !I.registrar) return false; if (I._ac362) return true; I._ac362 = true;
    const eh = (m) => m && m.obj && m.obj.tipo === 'ar-condicionado' && m.dist < 3.6;
    I.registrar({ id: 'ac362-liga', prioridade: 27, alvo(m) { if (!eh(m)) return null; const s = st(m.obj); return { rotulo: s.ligado ? 'desligar o ar-condicionado' : 'ligar o ar-condicionado', executar: () => acao(m.obj, 'power') }; } });
    I.registrar({ id: 'ac362-ctrl', prioridade: 26, alvo(m) { if (!eh(m)) return null; const t = tipoDe(m.obj); if (!COMANDO.test(t)) return null; return { rotulo: 'abrir o controle remoto', executar: () => abrirControle(m.obj.id) }; } });
    I.registrar({ id: 'ac380-fluxo', prioridade: 25.5, alvo(m) { if (!eh(m)) return null; const s = st(m.obj); return { rotulo: s.fluxo ? 'esconder o fluxo de ar' : 'mostrar o fluxo de ar', executar: () => gravar(m.obj.id, { ac362: Object.assign({}, m.obj.ac362 || {}, { fluxo: !s.fluxo }) }) }; } });
    I.registrar({ id: 'ac362-desm', prioridade: 25, alvo(m) { if (!eh(m)) return null; const ord = ordemDe(m.obj), s = st(m.obj); if (!ord.length || s.desm >= ord.length) return null; return { rotulo: 'desmontar: tirar ' + (NOMES[ord[s.desm]] || ord[s.desm]), executar: () => desmontar(m.obj, 1) }; } });
    I.registrar({ id: 'ac362-rem', prioridade: 24, alvo(m) { if (!eh(m)) return null; const ord = ordemDe(m.obj), s = st(m.obj); if (!s.desm) return null; return { rotulo: 'remontar: recolocar ' + (NOMES[ord[s.desm - 1]] || ord[s.desm - 1]), executar: () => desmontar(m.obj, -1) }; } });
    return true;
  }

  function instalar() {
    const O = OD(); if (!O || !O.REG || !O.REG['ar-condicionado']) return false;
    const R = O.REG['ar-condicionado']; if (R._ac362) return true; R._ac362 = true;
    Object.keys(SUBST).forEach((k) => { if (R.modelos[k]) Object.assign(R.modelos[k], SUBST[k], { depois }); });
    if (N380()) Object.keys(N380().DETALHADOS).forEach((k) => { if (R.modelos[k]) Object.assign(R.modelos[k], N380().DETALHADOS[k], { depois }); else if (NOVOS[k]) Object.assign(NOVOS[k], N380().DETALHADOS[k]); });
    Object.keys(NOVOS).forEach((k) => { if (!R.modelos[k]) R.modelos[k] = Object.assign({}, NOVOS[k], { depois }); });
    if (R.modelos.split12) R.modelos.split12.rotulo = R.modelos.split12.rotulo.replace(/(30,7 cm)/, '$1 (por dentro, desmontável)');
    if (!R.ligaDesliga) R.ligaDesliga = 'Ligado';
    const pe = R.painelExtra, we = R.wireExtra;
    R.painelExtra = (o) => (pe ? pe(o) || '' : '') + painelExtra(o);
    R.wireExtra = (panel, o, ctx, salvar) => { if (we) try { we(panel, o, ctx, salvar); } catch (e) { /* ignora */ } wireExtra(panel, o, ctx, salvar); };
    const V = O.REG.ventilador; if (V && !V.modelos.exaustor_parede30) V.modelos.exaustor_parede30 = { rotulo: 'Exaustor axial de parede Ø 30 cm — anel de chapa, grade e 5 pás', w: 0.36, d: 0.15, h: 0.36, y0: 1.6, build: exaustor };
    return true;
  }
  (function tentar(n) { if (!instalar() && n < 160) setTimeout(() => tentar(n + 1), 250); })(0);
  (function tq(n) { const E = window.EnvironmentTimeSystem; if (E && E.porQuadro) { if (!E._ac362) { E._ac362 = true; E.porQuadro.push(porQuadro); } } else if (n < 160) setTimeout(() => tq(n + 1), 250); })(0);
  (function ti(n) { if (!regInteracao() && n < 160) setTimeout(() => ti(n + 1), 250); })(0);
  window.ArCond362 = { _kit: { planoUV, texMalhaFiltro, texAletas, serpentina, motor, helice, compressor, capacitor, caixaEletrica, valvulas, Montador, geoPa }, porQuadro, depois, st, acao, abrirControle, fecharControle, desmontar, ordemDe, tipoDe, HELICES, VIVOS, bip, geoPa, NOMES };
})();
