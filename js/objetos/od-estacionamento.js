/* =====================================================================================================================
 * js/objetos/od-estacionamento.js — [247ª rodada, 15/10/2026] PRÉDIO DE ESTACIONAMENTO (tipo 'estacionamento-predio') e o KIT 247
 * (window.Kit), usado também pelo prédio residencial (od-residencial.js) e pela lavanderia (od-lavanderia.js).
 *
 * Pedido (verbatim): "Prédio de estacionamento com andares, vagas, pilares, rampas entre um andar e outro, banheiros, sistemas de esgoto,
 * luminárias, escadas, sinalização, terraço, parapeito do terraço, tudo que há em estacionamentos grandes de cidades."
 *
 * OBJETO ÚNICO (como o arranha-céu compacto da 238ª):
 *   • EXTERIOR fundido por material (poucas chamadas de desenho): lajes com os furos das rampas/escadas/poço, malha de pilares de concreto
 *     (vãos de 8 m = 3 vagas de 2,5 m), vigas de borda, parapeitos de concreto com 2 tubos metálicos em cada andar, brises verticais de
 *     alumínio na fachada, RAMPAS retas (THREE.ExtrudeGeometry em cunha, 15 %, alternando em duas faixas com parede divisória) ou uma
 *     RAMPA HELICOIDAL (BufferGeometry própria, 1 volta por andar, ~7 %), núcleo com escada, elevador e sanitários, TERRAÇO com vagas
 *     pintadas, postes de luz e PARAPEITO METÁLICO (montantes, 3 tubos e tela), casa de máquinas, entrada com marquise, cancelas
 *     articuladas, totem de ticket, guarita de cobrança, painel "VAGAS LIVRES" em 7 segmentos (CanvasTexture) e a tubulação de esgoto.
 *   • INTERIOR por ANDAR (setor), só perto/dentro: andar da câmera completo; vizinhos (±1) só a "base"; um andar montado por quadro;
 *     andares a mais de 2 da câmera descartados (dispose). Cada andar: demarcação das vagas (faixas brancas fundidas), vagas PNE com o
 *     símbolo, setas de fluxo, batentes de roda, carros estacionados (2 InstancedMesh, cor por instância), luminárias LED industriais
 *     (InstancedMesh), sprinklers, câmeras (domos), pilares com a faixa zebrada e a cor/número do andar, extintores, placas suspensas
 *     (SAÍDA / SUBIDA / ESCADA-ELEVADOR), painel de vagas do andar (7 segmentos), escada em U andável com corrimãos, portas de pavimento
 *     do elevador (animadas), sanitários masculino/feminino (vasos com caixa acoplada, mictórios, bancada com cubas, ralos sifonados,
 *     tubo de queda), sala técnica com quadro elétrico, hidrante; no térreo, caixa de pagamento automático e bicicletário.
 *   • OCUPAÇÃO: cada vaga tem um carro "de cenário" (determinístico pela taxa de ocupação do painel) e os carros de verdade do mapa (tipo
 *     'carro') que pararem dentro do prédio também contam — o painel de 7 segmentos da entrada e o de cada andar se atualizam (1×/s).
 *   • CIRCULAÇÃO: rampas, helicoide, escadas e lajes registrados em window.Estruturas (andáveis; colisão lateral com parapeitos, núcleo e
 *     pilares); o carro que você dirige sobe/desce as rampas (gancho em ODPredio.pisoCarro). Elevador: E no hall (painel com os andares).
 *   • ESGOTO: ralos e aparelhos → tubo de queda DN100 na fachada → caixa de inspeção → ramal DN150 até o poço de visita da rua (visual) e
 *     dados (UHC pela NBR 8160) em window.Estacionamento.esgoto(obj).
 * KIT 247 (window.Kit): runtime de setores por andar com elevador genérico, displays de 7 segmentos, montagem local girada,
 *   instâncias, mobília (vaso, pia, sofá, cama…), câmera PTZ, registro no catálogo/documentação e ação da tecla E.
 * [248ª] KIT 248 (instalações prediais, mais abaixo): energia da cidade, quadros de disjuntores por andar, rede estruturada (rack + poço de calha);
 *   no estacionamento: sala dos disjuntores e sala de telecom no núcleo (z 10,2–15,4), ventiladores de jato, ligação de água/esgoto declarada.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ═══════════════════════════════════════════ KIT 247 ═══════════════════════════════════════════ */
  const KIT = {};
  KIT.cl = cl;
  KIT.mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  KIT.esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  KIT.toast = (t, tipo) => { try { if (window.InfraUI && InfraUI.toast) InfraUI.toast(t, tipo || 'ok'); else if (window.Utils && Utils.toast) Utils.toast(t, { duration: 2600 }); } catch (e) { /* ignora */ } };
  KIT.interiorPermitido = () => { const F = window.PerformanceConfigManager && PerformanceConfigManager.flags; return !(F && F.interiorLODLevel === 0); };
  /** hash determinístico 0..1 (carros de cenário, variações) */
  KIT.hash = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + (c || 0) * 2147483647) | 0; h = (h ^ (h >>> 13)) * 1274126177; h = h ^ (h >>> 16); return ((h >>> 0) % 10000) / 10000; };
  /** textura de canvas compartilhada (cache por chave) */
  KIT.tex = (T, chave, w, h, desenhar) => OD.tex(T, 'kitPredio_' + chave, w, h, desenhar);
  KIT.uvEscala = (g, su, sv) => { const uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); uv.needsUpdate = true; return g; };
  /** material próprio do kit (compartilhado por motor) */
  KIT.mat = (eng, chave, criar) => { const C = eng._kitPredioMats || (eng._kitPredioMats = new Map()); if (!C.has(chave)) { const m = criar(eng.THREE); m.userData.odCompartilhado = true; C.set(chave, m); } return C.get(chave); };
  /** pintura de piso (faixas, setas): polygonOffset — sem z-fighting com a laje */
  KIT.tinta = (eng, cor, mapa) => KIT.mat(eng, 'tinta' + cor + (mapa ? mapa.uuid : ''), (T) => new T.MeshStandardMaterial({ color: cor, map: mapa || null, roughness: 0.75, metalness: 0, transparent: !!mapa, alphaTest: mapa ? 0.4 : 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: !mapa }));
  /** Retângulo menos furos (alinhados aos eixos) → [{x0,x1,z0,z1}] */
  KIT.retMenos = function (r, furos) {
    const xs = [r.x0, r.x1]; furos.forEach((f) => { if (f.x0 > r.x0 && f.x0 < r.x1) xs.push(f.x0); if (f.x1 > r.x0 && f.x1 < r.x1) xs.push(f.x1); });
    xs.sort((a, b) => a - b); const out = [];
    for (let i = 0; i < xs.length - 1; i++) {
      const a = xs[i], b = xs[i + 1]; if (b - a < 1e-3) continue; const m = (a + b) / 2;
      const zs = furos.filter((f) => f.x0 < m && f.x1 > m).map((f) => [Math.max(r.z0, f.z0), Math.min(r.z1, f.z1)]).filter((q) => q[1] > q[0]).sort((p, q) => p[0] - q[0]);
      let z = r.z0; zs.forEach(([z0, z1]) => { if (z0 > z + 1e-3) out.push({ x0: a, x1: b, z0: z, z1: z0 }); z = Math.max(z, z1); }); if (r.z1 > z + 1e-3) out.push({ x0: a, x1: b, z0: z, z1: r.z1 });
    }
    return out;
  };
  /** Trechos de um segmento [a, b] descontando vãos [{c, w}] → [[a0, b0]…] */
  KIT.trechos = function (a, b, vaos) {
    const v = (vaos || []).map((q) => [q.c - q.w / 2, q.c + q.w / 2]).filter((q) => q[1] > a && q[0] < b).sort((p, q) => p[0] - q[0]); const out = []; let x = a;
    v.forEach(([v0, v1]) => { if (v0 > x + 0.02) out.push([x, v0]); x = Math.max(x, v1); }); if (b > x + 0.02) out.push([x, b]); return out;
  };
  /** Parede (caixa) entre dois pontos alinhados a um eixo, com vãos de porta (verga acima de hP). seg: [x1,z1,x2,z2]; vaos: [{c, w}] na coordenada do eixo */
  KIT.parede = function (P, s, y0, h, esp, mat, vaos, hP) {
    const porX = Math.abs(s[3] - s[1]) < 1e-6, a = porX ? Math.min(s[0], s[2]) : Math.min(s[1], s[3]), b = porX ? Math.max(s[0], s[2]) : Math.max(s[1], s[3]), fixo = porX ? s[1] : s[0];
    KIT.trechos(a, b, vaos).forEach(([u0, u1]) => { if (porX) P.caixa(u1 - u0, h, esp, (u0 + u1) / 2, y0 + h / 2, fixo, mat); else P.caixa(esp, h, u1 - u0, fixo, y0 + h / 2, (u0 + u1) / 2, mat); });
    if (hP && hP < h) (vaos || []).forEach((v) => { if (v.c - v.w / 2 < a - 0.01 || v.c + v.w / 2 > b + 0.01) return; const hh = h - hP; if (porX) P.caixa(v.w, hh, esp, v.c, y0 + hP + hh / 2, fixo, mat); else P.caixa(esp, hh, v.w, fixo, y0 + hP + hh / 2, v.c, mat); });
  };
  /** Montagem LOCAL girada: peças descritas na frente +z de um móvel/aparelho, colocadas em (x0, y0, z0) com giro yaw. */
  KIT.local = function (P, T, x0, y0, z0, yaw) {
    const c = Math.cos(yaw), s = Math.sin(yaw), qy = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), yaw), e = new T.Euler(), q = new T.Quaternion();
    const opcR = (o) => { o = Object.assign({}, o || {}); e.set(o.rx || 0, o.ry || 0, o.rz || 0); q.setFromEuler(e); q.premultiply(qy); e.setFromQuaternion(q, 'XYZ'); o.rx = e.x; o.ry = e.y; o.rz = e.z; return o; };
    const pos = (lx, lz) => [x0 + lx * c + lz * s, z0 - lx * s + lz * c];
    return {
      pos, yaw,
      caixa(w, h, d, lx, ly, lz, mat, o) { const p = pos(lx, lz); return P.caixa(w, h, d, p[0], y0 + ly, p[1], mat, opcR(o)); },
      cil(rt, rb, h, lx, ly, lz, mat, o) { const p = pos(lx, lz); return P.cil(rt, rb, h, p[0], y0 + ly, p[1], mat, Object.assign(opcR(o), { seg: (o && o.seg) || 14, aberto: o && o.aberto })); },
      esfera(r, lx, ly, lz, mat, o) { const p = pos(lx, lz); return P.esfera(r, p[0], y0 + ly, p[1], mat, Object.assign(opcR(o), { seg: (o && o.seg) || 12, segV: (o && o.segV) || 8, theta0: o && o.theta0, thetaL: o && o.thetaL })); },
      toro(r, t, lx, ly, lz, mat, o) { const p = pos(lx, lz); return P.toro(r, t, p[0], y0 + ly, p[1], mat, Object.assign(opcR(o), { seg: (o && o.seg) || 20, segT: (o && o.segT) || 6, arco: o && o.arco })); },
      add(geo, mat, lx, ly, lz, o) { const p = pos(lx, lz); return P.add(geo, mat, p[0], y0 + ly, p[1], opcR(o)); },
      tubo(pts, r, mat, o) { return P.tubo(pts.map(([a, b, cc]) => { const p = pos(a, cc); return [p[0], y0 + b, p[1]]; }), r, mat, o); },
    };
  };
  /** Geometria única (para InstancedMesh) montada com a API do Pecas: fn(P, m) — m é um material fictício. */
  KIT.geo = function (T, fn) {
    const P = new OD.Pecas(T, null), m = { uuid: 'kitPredioGeo' }; fn(P, m); const itens = []; P.porMat.forEach((v) => itens.push(...v.itens));
    const g = OD.juntar(T, itens); if (g) g.userData.kitPredioComp = true; return g;
  };
  /** InstancedMesh: pos [[x, y, z, ry]…], cores opcionais (hex por instância) */
  KIT.instanciar = function (T, geo, mat, pos, nome, cores) {
    if (!pos.length || !geo) return null; const im = new T.InstancedMesh(geo, mat, pos.length), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s = new T.Vector3(1, 1, 1);
    pos.forEach(([x, y, z, a], i) => { e.set(0, a || 0, 0); q.setFromEuler(e); v.set(x, y, z); m4.compose(v, q, s); im.setMatrixAt(i, m4); if (cores) im.setColorAt(i, new T.Color(cores[i])); });
    im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; if (im.computeBoundingSphere) im.computeBoundingSphere(); im.name = nome; im.castShadow = false; im.receiveShadow = true; return im;
  };
  /** Descarta um grupo (geometrias/materiais não compartilhados; robôs devem ter sido soltos antes). */
  KIT.liberar = function (g) {
    if (!g) return; if (g.parent) g.parent.remove(g);
    g.traverse((x) => { if (x.userData && x.userData.roboHumanoide) return; if (x.geometry && !(x.geometry.userData && x.geometry.userData.kitPredioComp)) x.geometry.dispose(); const ms = Array.isArray(x.material) ? x.material : [x.material]; ms.forEach((m) => { if (m && !(m.userData && (m.userData.odCompartilhado || m.userData.compartilhado))) { if (m.userData && m.userData.kitPredioTex && m.map) m.map.dispose(); m.dispose(); } }); });
  };

  /* ─────────── 7 SEGMENTOS (dígitos e algumas letras) em canvas ─────────── */
  const SEG7 = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', A: 'abcefg', b: 'cdefg', B: 'cdefg', C: 'adef', c: 'deg', d: 'bcdeg', D: 'bcdeg', E: 'adefg', F: 'aefg', G: 'acdef', H: 'bcefg', h: 'cefg', I: 'bc', J: 'bcde', L: 'def', n: 'ceg', N: 'abcef', o: 'cdeg', O: 'abcdef', P: 'abefg', r: 'eg', R: 'eg', S: 'acdfg', t: 'defg', T: 'defg', U: 'bcdef', u: 'cde', Y: 'bcdfg', '-': 'g', '_': 'd', ' ': '' };
  KIT.SEG7 = SEG7;
  function digito7(g, x, y, w, h, ch, on, off) {
    const t = Math.max(2, w * 0.18), lit = SEG7[ch] != null ? SEG7[ch] : SEG7[String(ch).toUpperCase()] || '', meio = y + h / 2, inc = w * 0.06, gap = t * 0.2;
    const seg = (id, x0, y0, x1, y1) => {
      const hor = Math.abs(y1 - y0) < 1e-6, k = (yy) => (meio - yy) / h * inc; g.fillStyle = lit.indexOf(id) >= 0 ? on : off; g.beginPath();
      if (hor) { g.moveTo(x0 + k(y0), y0); g.lineTo(x0 + t / 2 + k(y0), y0 - t / 2); g.lineTo(x1 - t / 2 + k(y0), y0 - t / 2); g.lineTo(x1 + k(y0), y0); g.lineTo(x1 - t / 2 + k(y0), y0 + t / 2); g.lineTo(x0 + t / 2 + k(y0), y0 + t / 2); }
      else { g.moveTo(x0 + k(y0), y0); g.lineTo(x0 + t / 2 + k(y0 + t / 2), y0 + t / 2); g.lineTo(x0 + t / 2 + k(y1 - t / 2), y1 - t / 2); g.lineTo(x0 + k(y1), y1); g.lineTo(x0 - t / 2 + k(y1 - t / 2), y1 - t / 2); g.lineTo(x0 - t / 2 + k(y0 + t / 2), y0 + t / 2); }
      g.closePath(); g.fill();
    };
    seg('a', x + gap, y, x + w - gap, y); seg('g', x + gap, meio, x + w - gap, meio); seg('d', x + gap, y + h, x + w - gap, y + h);
    seg('f', x, y + gap, x, meio - gap); seg('b', x + w, y + gap, x + w, meio - gap); seg('e', x, meio + gap, x, y + h - gap); seg('c', x + w, meio + gap, x + w, y + h - gap);
  }
  /** Escreve texto em 7 segmentos numa área do canvas (':' vira dois pontos). */
  KIT.seg7 = function (g, texto, x, y, W, H, cor) {
    const off = 'rgba(255,255,255,0.06)', s = String(texto), nd = s.replace(/:/g, '').length, nc = (s.match(/:/g) || []).length;
    let dh = H, dw = dh * 0.52, sep = dw * 0.36, col = dw * 0.45, tot = nd * dw + Math.max(0, nd - 1) * sep + nc * col;
    const k = Math.min(1, W / tot); dh *= k; dw *= k; sep *= k; col *= k; tot *= k; let cx = x + (W - tot) / 2; const cy = y + (H - dh) / 2;
    g.shadowColor = cor; g.shadowBlur = dh * 0.08;
    for (const ch of s) { if (ch === ':') { g.fillStyle = cor; [0.3, 0.7].forEach((f) => { g.beginPath(); g.arc(cx + col / 2 - sep / 2, cy + dh * f, dw * 0.09, 0, TAU); g.fill(); }); cx += col; continue; } digito7(g, cx, cy, dw, dh, ch, cor, off); cx += dw + sep; }
    g.shadowBlur = 0;
  };
  /** Display próprio (canvas por instância): { mat, tex, escrever(linhas) } — linhas: [{ t, cor, seg: true|false, h }] */
  KIT.display = function (T, w, h, fundo) {
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g2 = cv.getContext('2d'), tex = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 4;
    const mat = new T.MeshBasicMaterial({ map: tex, toneMapped: false }); mat.userData.kitPredioTex = true;
    const D = { cv, g2, tex, mat, ult: null,
      escrever(linhas, chave) {
        const k = chave != null ? chave : JSON.stringify(linhas); if (k === D.ult) return; D.ult = k;
        g2.fillStyle = fundo || '#05070a'; g2.fillRect(0, 0, w, h); let y = h * 0.04;
        linhas.forEach((L) => { const lh = (L.h || 0.3) * h; if (L.seg) KIT.seg7(g2, L.t, w * 0.05, y + lh * 0.08, w * 0.9, lh * 0.84, L.cor || '#ff3b30'); else { g2.fillStyle = L.cor || '#e5e7eb'; g2.font = 'bold ' + Math.round(lh * 0.72) + 'px system-ui,Arial'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText(L.t, w / 2, y + lh / 2); } y += lh; });
        tex.needsUpdate = true;
      },
      dispose() { tex.dispose(); mat.dispose(); } };
    return D;
  };

  /* ─────────── MOBÍLIA E APARELHOS (montagem local; frente +z) ─────────── */
  KIT.M = function (eng) {
    const K = OD.kit(eng, false);
    return { K, loucas: K.brilho(0xf8fafc), inox: K.metal(0xc0c6cc, 0.25), cromo: K.cromo(), preto: K.pintado(0x1f2937), branco: K.pintado(0xf3f4f6), madeira: K.madeira(0x8a5a33), madeiraClara: K.madeira(0xc8a27a, 'mdf'), vidro: K.vidro(0xcfe3ef, 0.25), espelho: K.metal(0xe5e7eb, 0.05), tecido: (c) => K.tecido(c), pint: (c) => K.pintado(c), emissor: (c, i) => K.emissor(c, i), tela: K.tela(0x0b0f14), granito: K.pintado(0x1c1917), borracha: K.borracha(0x111111) };
  }
  KIT.vaso = function (L, M) {   /* vaso com caixa acoplada (frente +z; encosta na parede em z = 0) */
    L.cil(0.16, 0.13, 0.36, 0, 0.18, 0.36, M.loucas, { seg: 16 }); L.cil(0.2, 0.17, 0.08, 0, 0.4, 0.4, M.loucas, { seg: 18 }); L.toro(0.17, 0.025, 0, 0.45, 0.4, M.loucas, { rx: Math.PI / 2, seg: 18 });
    L.caixa(0.4, 0.38, 0.17, 0, 0.62, 0.1, M.loucas); L.caixa(0.42, 0.04, 0.19, 0, 0.83, 0.1, M.loucas); L.cil(0.025, 0.025, 0.02, 0, 0.86, 0.1, M.cromo, { seg: 10 });
  };
  KIT.mictorio = function (L, M) { L.caixa(0.36, 0.62, 0.3, 0, 0.85, 0.15, M.loucas, { r: 0.08 }); L.caixa(0.26, 0.4, 0.06, 0, 0.82, 0.29, M.pint(0xcbd5e1)); L.cil(0.02, 0.02, 0.35, 0, 1.33, 0.05, M.cromo, { seg: 8 }); };
  KIT.pia = function (L, M, w, cubas, alt) {   /* bancada com cubas, torneiras, espelho e sifão */
    alt = alt || 0.86; L.caixa(w, 0.05, 0.55, 0, alt, 0.275, M.granito); L.caixa(w, 0.12, 0.03, 0, alt - 0.08, 0.53, M.granito);
    for (let i = 0; i < cubas; i++) { const x = -w / 2 + w * (i + 0.5) / cubas; L.cil(0.19, 0.15, 0.13, x, alt - 0.03, 0.3, M.loucas, { seg: 16 }); L.cil(0.015, 0.015, 0.22, x, alt + 0.11, 0.08, M.cromo, { seg: 8 }); L.cil(0.012, 0.012, 0.12, x, alt + 0.21, 0.13, M.cromo, { seg: 8, rx: Math.PI / 2 }); L.cil(0.02, 0.02, 0.4, x, alt - 0.3, 0.12, M.pint(0xd1d5db), { seg: 8 }); }
    L.caixa(w, 0.8, 0.02, 0, alt + 0.75, 0.012, M.espelho);
  };
  KIT.sofa = function (L, M, w, cor) { const t = M.tecido(cor); L.caixa(w, 0.42, 0.85, 0, 0.21, 0, t); L.caixa(w, 0.45, 0.2, 0, 0.62, -0.33, t); [-1, 1].forEach((s) => L.caixa(0.18, 0.6, 0.85, s * (w / 2 - 0.09), 0.3, 0, t)); for (let i = 0; i < Math.round(w / 0.75); i++) L.caixa(w / Math.round(w / 0.75) - 0.04, 0.12, 0.6, -w / 2 + 0.2 + (w - 0.4) * (i + 0.5) / Math.round(w / 0.75), 0.48, 0.05, t); };
  KIT.mesa = function (L, M, w, d, alt, tampo, pe) { L.caixa(w, 0.04, d, 0, alt, 0, tampo); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => L.caixa(0.05, alt - 0.02, 0.05, a * (w / 2 - 0.06), (alt - 0.02) / 2, b * (d / 2 - 0.06), pe || tampo)); };
  KIT.cama = function (L, M, w, cor) { L.caixa(w, 0.3, 2.0, 0, 0.15, 0, M.madeira); L.caixa(w - 0.06, 0.22, 1.94, 0, 0.41, 0, M.branco); L.caixa(w - 0.04, 0.05, 1.3, 0, 0.53, 0.33, M.tecido(cor)); [-1, 1].forEach((s) => { if (w > 1.2 || s < 0) L.caixa(w > 1.2 ? w / 2 - 0.12 : 0.6, 0.12, 0.36, w > 1.2 ? s * w / 4 : 0, 0.58, -0.75, M.branco, { r: 0.04 }); }); L.caixa(w + 0.06, 0.9, 0.06, 0, 0.6, -1.0, M.madeira); };
  KIT.armario = function (L, M, w, h, rot) { L.caixa(w, h, 0.6, 0, h / 2, 0, M.madeiraClara); const n = Math.max(2, Math.round(w / 0.55)); for (let i = 1; i < n; i++) L.caixa(0.01, h - 0.1, 0.01, -w / 2 + w * i / n, h / 2, 0.301, M.pint(0x6b5a48)); for (let i = 0; i < n; i++) L.caixa(0.02, 0.3, 0.03, -w / 2 + w * (i + 0.5) / n + (i % 2 ? -0.08 : 0.08), h / 2, 0.315, M.inox); if (rot) L.caixa(0.32, 0.08, 0.005, -w / 2 + w / n / 2, h - 0.25, 0.302, rot); };
  KIT.geladeira = function (L, M) { L.caixa(0.7, 1.85, 0.7, 0, 0.925, 0, M.inox); L.caixa(0.7, 0.01, 0.01, 0, 1.25, 0.351, M.preto); [0.6, 1.5].forEach((y) => L.caixa(0.03, 0.4, 0.04, 0.3, y, 0.37, M.cromo)); };
  KIT.fogao = function (L, M) { L.caixa(0.6, 0.85, 0.6, 0, 0.425, 0, M.inox); L.caixa(0.6, 0.02, 0.6, 0, 0.86, 0, M.preto); [[-0.14, -0.13], [0.14, -0.13], [-0.14, 0.13], [0.14, 0.13]].forEach(([x, z]) => L.cil(0.07, 0.07, 0.02, x, 0.88, z, M.preto, { seg: 12 })); L.caixa(0.5, 0.35, 0.01, 0, 0.45, 0.301, M.vidro); L.caixa(0.5, 0.03, 0.03, 0, 0.7, 0.32, M.cromo); };
  KIT.tv = function (L, M, w, telaMat, T, alt) { const h = w * 0.5625, y = alt || 1.2; L.caixa(w + 0.03, h + 0.03, 0.04, 0, y, 0, M.preto); L.add(new T.PlaneGeometry(w, h), telaMat, 0, y, 0.022, {}); };
  KIT.planta = function (L, M, h) { L.cil(0.2, 0.16, 0.4, 0, 0.2, 0, M.pint(0x57534e), { seg: 12 }); L.esfera(h * 0.35, 0, 0.4 + h * 0.3, 0, M.K.planta(0x2f7d32), { seg: 10, segV: 8 }); };

  /** Câmera PTZ (grupo próprio, gira): pendurada no teto (y local = teto) */
  KIT.ptz = function (T, K) {
    const g = new T.Group(), Q = new OD.Pecas(T, K), b = K.pintado(0xf3f4f6), p = K.pintado(0x1f2937);
    Q.cil(0.04, 0.04, 0.22, 0, -0.11, 0, b, { seg: 8 }); Q.esfera(0.13, 0, -0.27, 0, b, { seg: 14, segV: 8, theta0: 0, thetaL: Math.PI / 2 }); Q.esfera(0.12, 0, -0.27, 0, K.vidro(0x111827, 0.75), { seg: 14, segV: 8, theta0: Math.PI / 2, thetaL: Math.PI / 2 });
    Q.caixa(0.06, 0.04, 0.03, 0, -0.33, 0.1, p); Q.caixa(0.02, 0.02, 0.01, 0.05, -0.27, 0.12, K.emissor(0xef4444, 1.6)); Q.finalizar(g); g.userData.kitPredioPtz = true; return g;
  };
  KIT.domo = function (P, K, x, y, z) { P.cil(0.1, 0.1, 0.03, x, y - 0.015, z, K.pintado(0xf3f4f6), { seg: 12 }); P.esfera(0.08, x, y - 0.03, z, K.vidro(0x111827, 0.7), { seg: 12, segV: 6, theta0: Math.PI / 2, thetaL: Math.PI / 2 }); };

  /* ─────────── ELEVADOR: porta de pavimento e cabine ─────────── */
  /** e: { n, x, z, w, d, porta: { x, z, nx, nz } } — porta no plano da parede, normal (nx, nz) para o hall. Devolve as 2 folhas (malhas próprias). */
  KIT.portaPouso = function (P, T, K, pai, e, y, rotulo) {
    const ry = Math.atan2(e.porta.nx, e.porta.nz), c = Math.cos(ry), s = Math.sin(ry), pt = (lx, lz) => [e.porta.x + lx * c + lz * s, e.porta.z - lx * s + lz * c];
    const inox = K.metal(0xc0c6cc, 0.25), preto = K.pintado(0x1f2937), G = KIT._geoFolha || (KIT._geoFolha = new T.BoxGeometry(0.55, 2.12, 0.04)); G.userData.kitPredioComp = true;
    [[0, 2.17, 1.3, 0.1], [-0.64, 1.09, 0.08, 2.18], [0.64, 1.09, 0.08, 2.18]].forEach(([lx, ly, w, h]) => { const p = pt(lx, 0.06); P.caixa(w, h, 0.06, p[0], y + ly, p[1], preto, { ry }); });
    { const p = pt(0, 0.09); P.caixa(0.36, 0.13, 0.02, p[0], y + 2.38, p[1], rotulo || K.emissor(0xf59e0b, 1.1), { ry }); }
    { const p = pt(0.92, 0.085); P.caixa(0.09, 0.2, 0.02, p[0], y + 1.15, p[1], inox, { ry }); const q = pt(0.92, 0.1); P.caixa(0.035, 0.035, 0.01, q[0], y + 1.19, q[1], K.emissor(0x22d3ee, 1.2), { ry }); P.caixa(0.035, 0.035, 0.01, q[0], y + 1.11, q[1], K.emissor(0x22d3ee, 1.2), { ry }); }
    return [-1, 1].map((lado) => { const m = new T.Mesh(G, inox), p = pt(lado * 0.276, 0.0); m.position.set(p[0], y + 1.075, p[1]); m.rotation.y = ry; m.userData.base = [p[0], p[1]]; m.userData.dir = [c * lado, -s * lado]; m.name = 'kitPredio:folha'; pai.add(m); return m; });
  };
  KIT.cabine = function (T, K, e) {
    const ry = Math.atan2(e.porta.nx, e.porta.nz), lat = Math.abs(e.porta.nx) > 0.5, w = (lat ? e.d : e.w) - 0.4, d = (lat ? e.w : e.d) - 0.35, Q = new OD.Pecas(T, K), met = K.metal(0xa8a29e, 0.3);
    Q.caixa(w, 0.08, d, 0, 0, 0, K.pintado(0x44403c)); Q.caixa(w, 0.06, d, 0, 2.62, 0, K.pintado(0xd6d3d1)); Q.caixa(w * 0.6, 0.03, d * 0.5, 0, 2.58, 0, K.emissor(0xfffbeb, 1.4));
    Q.caixa(w, 2.55, 0.05, 0, 1.3, -d / 2, met); Q.caixa(0.05, 2.55, d, w / 2, 1.3, 0, met); Q.caixa(0.05, 2.55, d, -w / 2, 1.3, 0, met);
    Q.caixa(w - 0.2, 1.2, 0.01, 0, 1.4, -d / 2 + 0.03, K.metal(0xe5e7eb, 0.05)); Q.caixa(0.2, 0.36, 0.02, w / 2 - 0.04, 1.2, d / 2 - 0.25, K.emissor(0xf59e0b, 0.8)); Q.caixa(w - 0.1, 0.04, 0.04, 0, 0.95, -d / 2 + 0.06, K.cromo());
    const g = new T.Group(); Q.finalizar(g); g.rotation.y = ry; g.position.set(e.x, 0, e.z); g.traverse((x) => { if (x.isMesh) { x.castShadow = false; x.receiveShadow = false; } }); g.name = 'kitPredio:cabine:' + e.n; return g;
  };

  /* ─────────── RUNTIME DE SETORES (andares) com elevador ─────────── */
  KIT.acoes = [];
  KIT.criarRuntime = function (sp) {
    const RT = new Map(); let _t = 0; KIT._rts.push(RT);   /* [248ª] registro global (instalações, API por id) */
    const kMax = (R) => (sp.kMax ? sp.kMax(R) : R.cf.N - 1);
    const yAndar = (R, k) => (sp.yAndar ? sp.yAndar(R, k) : k * R.cf.PE);
    const pocos = (R) => (sp.elevadores ? sp.elevadores(R) : []);
    const paradas = (R) => (sp.paradas ? sp.paradas(R) : Array.from({ length: R.cf.N }, (_, i) => i));
    function depois(g0, c) {
      const o = c.obj, ant = RT.get(o.id); if (ant) descartarTudo(ant); if (c.wf) return;
      const R = { id: o.id, obj: o, g: g0, T: c.T, eng: c.engine, cf: sp.cfg(o), andares: new Map(), tFora: 0, viagem: null, abrir: null, hud: null, t: 0, sp };
      RT.set(o.id, R); if (sp.iniciar) { try { sp.iniciar(R, g0, c); } catch (e) { console.warn('[' + sp.nome + '] iniciar', e); } }
    }
    function descartarAndar(R, k) { const A = R.andares.get(k); if (!A) return; (A.robos || []).forEach((r) => { try { r.dispose(); } catch (e) { /* ignora */ } }); (A.disp || []).forEach((d) => { try { d.dispose(); } catch (e) { /* ignora */ } }); if (A.liberar) { try { A.liberar(); } catch (e) { /* ignora */ } } KIT.liberar(A.g); R.andares.delete(k); if (A.cull && A.cull.zonas) A.cull.zonas.length = 0; if (sp.aoDescartar) sp.aoDescartar(R, k); }
    function soltarCabines(R) { if (R.cabines) { Object.values(R.cabines).forEach((g) => KIT.liberar(g)); R.cabines = null; } }
    function descartarTudo(R) { [...R.andares.keys()].forEach((k) => descartarAndar(R, k)); soltarCabines(R); hud(R, null); if (sp.descartar) { try { sp.descartar(R); } catch (e) { /* ignora */ } } RT.delete(R.id); }
    function garantirCabines(R) { if (R.cabines) return; R.cabines = {}; const K = OD.kit(R.eng, false), ps = paradas(R); pocos(R).forEach((e, i) => { const g = KIT.cabine(R.T, K, e); const k = ps[(i * 3 + 1) % ps.length]; g.position.y = yAndar(R, k) + 0.04; g.userData.k = k; R.g.add(g); R.cabines[e.n] = g; }); }
    function relativo(R, view) {
      const T = R.T; R.g.updateWorldMatrix(true, false); const inv = R._inv || (R._inv = new T.Matrix4()); inv.copy(R.g.matrixWorld).invert();
      const c = view._camera, p = (R._v || (R._v = new T.Vector3())).set(c.x, c.y, c.z).applyMatrix4(inv), cf = R.cf, pes = p.y - (view.EYE_HEIGHT || 1.65);
      const k = cl(Math.floor((pes + 0.4) / cf.PE), 0, kMax(R)), m = sp.margem != null ? sp.margem : 0.3;
      const dentro = Math.abs(p.x) <= cf.W / 2 + m && Math.abs(p.z) <= cf.D / 2 + m && pes > -1.5 && pes < cf.H + 3;
      const dx = Math.max(0, Math.abs(p.x) - cf.W / 2), dz = Math.max(0, Math.abs(p.z) - cf.D / 2);
      return { p: { x: p.x, y: p.y, z: p.z }, pes, k, dentro, dist: Math.hypot(dx, dz) };
    }
    function desejados(R, rel) {
      const d = new Map(); if (!KIT.interiorPermitido() || R.viagem) return d;
      if (rel.dentro) { const k = rel.k; d.set(k, 'cheio'); if (k - 1 >= 0) d.set(k - 1, 'leve'); if (k + 1 <= kMax(R)) d.set(k + 1, 'leve'); }
      else if (rel.dist < (sp.alcance || 24) && rel.pes < R.cf.PE * 1.5) d.set(0, 'cheio');
      if (sp.desejados) sp.desejados(R, rel, d);
      return d;
    }
    function montar(R, k) {
      const A = sp.andar(R, k); A.k = k; R.g.add(A.g);
      A.cull = window.InteriorCulling ? InteriorCulling.criar(A.zonas || [{ nome: sp.nome + ':' + k, g: A.g }]) : null;
      A.g.traverse((x) => { if (x.isMesh && !x.userData.kitPredioSombra) { x.castShadow = false; x.receiveShadow = true; } });
      R.andares.set(k, A); if (pocos(R).length) garantirCabines(R); return A;
    }
    function pertoElevador(R, rel) { for (const e of pocos(R)) { const hx = e.porta.x + e.porta.nx * 0.9, hz = e.porta.z + e.porta.nz * 0.9; if (Math.hypot(rel.p.x - hx, rel.p.z - hz) < 1.6 && paradas(R).indexOf(rel.k) >= 0) return e; } return null; }
    function rotuloAndar(R, k) { return sp.rotuloAndar ? sp.rotuloAndar(R, k) : (k === 0 ? 'T' : String(k)); }
    function hud(R, rel, e) {
      if (!rel) { if (R.hud) { R.hud.remove(); R.hud = null; } return; } if (R.hud) return;
      const cont = (window.View3D && View3D._container && (View3D._container.querySelector('.view3d-wrap') || View3D._container)) || document.body, h = R.hud = document.createElement('div'), ps = paradas(R);
      h.className = 'arranhaCompacto-elevador kitPredio-elevador'; R.hudPoco = e;
      h.innerHTML = '<div class="arranhaCompacto-el-cab">🛗 Elevador — ' + KIT.esc(sp.rotulo || '') + ' · você está no <b>' + KIT.esc(sp.nomeAndar ? sp.nomeAndar(R, rel.k) : (rel.k === 0 ? 'térreo' : rel.k + 'º andar')) + '</b> <button type="button" class="arranhaCompacto-x" title="Fechar">✕</button></div><div class="arranhaCompacto-el-bt">' + ps.map((k) => '<button type="button" data-k="' + k + '"' + (k === rel.k ? ' disabled' : '') + '>' + rotuloAndar(R, k) + '</button>').join('') + '</div><div class="arranhaCompacto-el-dica">Clique no andar (ou digite o número e Enter).</div>';
      cont.appendChild(h); ['pointerdown', 'mousedown', 'wheel'].forEach((ev) => h.addEventListener(ev, (x) => x.stopPropagation()));
      let dig = ''; h.tabIndex = -1; h.addEventListener('keydown', (x) => { x.stopPropagation(); if (/^\d$/.test(x.key)) dig += x.key; else if (x.key === 'Enter' && dig) { chamar(R, +dig, e); dig = ''; } else if (x.key === 'Escape') hud(R, null); });
      h.addEventListener('click', (x) => { x.stopPropagation(); if (x.target.closest('.arranhaCompacto-x')) { hud(R, null); return; } const b = x.target.closest('button[data-k]'); if (b) chamar(R, +b.dataset.k, e); });
      try { h.focus({ preventScroll: true }); } catch (x) { /* ignora */ }
    }
    function chamar(R, alvo, e) {
      const V = window.View3D; if (!V || !V._camera || !Number.isFinite(alvo)) return false; const ps = paradas(R); if (ps.indexOf(alvo) < 0) return false;
      const rel = relativo(R, V), de = ps.indexOf(rel.k) >= 0 ? rel.k : ps[0]; if (alvo === de) return false; e = e || pertoElevador(R, rel) || pocos(R)[0]; if (!e) return false;
      const y0 = yAndar(R, de), y1 = yAndar(R, alvo), dur = cl(Math.abs(y1 - y0) / 2.5, 2.5, 14);
      R.viagem = { de: y0, para: y1, t: 0, t0: performance.now(), dur, alvo, e }; [...R.andares.keys()].forEach((k) => descartarAndar(R, k)); garantirCabines(R); R.viagem.cab = R.cabines && R.cabines[e.n]; R.abrir = null;
      hud(R, null); if (V._vel) V._vel.y = 0; KIT.toast('🛗 ' + (sp.rotulo || 'Elevador') + ': indo para o ' + (sp.nomeAndar ? sp.nomeAndar(R, alvo) : (alvo === 0 ? 'térreo' : alvo + 'º andar')) + ' (' + dur.toFixed(0) + ' s)');
      return true;
    }
    function viajar(R, view, dt) {
      const v = R.viagem; v.t = Math.min(v.dur, Math.max(v.t + (dt || 0), (performance.now() - v.t0) / 1000)); const u = v.t / v.dur, f = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2, y = v.de + (v.para - v.de) * f, e = v.e;
      if (v.cab) { v.cab.position.y = y + 0.04; }
      R.g.updateWorldMatrix(true, false); const w = (R._w || (R._w = new R.T.Vector3())).set(e.x, y, e.z).applyMatrix4(R.g.matrixWorld), c = view._camera;
      c.x = w.x; c.z = w.z; c.y = w.y + 0.1 + (view.EYE_HEIGHT || 1.65); if (view._vel) view._vel.y = 0; view._grounded = true;
      if (v.t >= v.dur) {
        R.viagem = null; R.abrir = { k: v.alvo, n: e.n, t: 0 }; if (v.cab) v.cab.userData.k = v.alvo;
        const s = R._w.set(e.porta.x + e.porta.nx * 0.9, v.para, e.porta.z + e.porta.nz * 0.9).applyMatrix4(R.g.matrixWorld); c.x = s.x; c.z = s.z; c.y = s.y + 0.03 + (view.EYE_HEIGHT || 1.65);
        gongo(); KIT.toast('🛗 ' + (sp.nomeAndar ? sp.nomeAndar(R, v.alvo) : (v.alvo === 0 ? 'Térreo' : v.alvo + 'º andar')));
      }
    }
    function quadro(dt, view, eng) {
      if (!RT.size || !view || !view._camera) return;
      const agora = performance.now(), dtReal = Math.min(5, Math.max(0, (agora - (_t || agora)) / 1000)), dtR = Math.min(0.25, dtReal); _t = agora; let montou = false;   /* dtReal: lógica e histerese em tempo real (FPS baixo não atrasa) */
      RT.forEach((R, id) => {
        let p = R.g; while (p && p.parent) p = p.parent; if (!R.g.parent || p !== eng.scene) { descartarTudo(R); RT.delete(id); return; }
        R.t += dtR;
        if (R.viagem) { viajar(R, view, dtR); if (sp.passo) { try { sp.passo(R, dtR, R.rel || null, view, true, dtReal); } catch (e) { /* ignora */ } } return; }
        const rel = relativo(R, view); R.rel = rel; const quero = desejados(R, rel);
        if (!quero.size) { if (R.andares.size || R.cabines) { R.tFora += dtReal; if (R.tFora > 1) { [...R.andares.keys()].forEach((k) => descartarAndar(R, k)); soltarCabines(R); } } }
        else { R.tFora = 0; R.andares.forEach((A, k) => { if (!quero.has(k) && (!rel.dentro || Math.abs(k - rel.k) > 2)) descartarAndar(R, k); }); }
        if (!montou) { const falta = [...quero.keys()].filter((k) => !R.andares.has(k)).sort((a, b) => (quero.get(a) === 'cheio' ? -1 : 0) - (quero.get(b) === 'cheio' ? -1 : 0) || Math.abs(a - rel.k) - Math.abs(b - rel.k)); if (falta.length) { montou = true; try { montar(R, falta[0]); } catch (e) { console.warn('[' + sp.nome + '] andar ' + falta[0], e); R.andares.set(falta[0], { g: new R.T.Group(), k: falta[0], falhou: true }); } } }
        R.andares.forEach((A, k) => { const modo = quero.get(k); A.g.visible = !!modo; if (A.detalhe) A.detalhe.visible = modo === 'cheio'; if (modo && A.cull) A.cull.passo(view); A.modo = modo || null; });
        if (R.abrir) { const A = R.andares.get(R.abrir.k), F = A && A.portasElev && A.portasElev[R.abrir.n]; if (A) R.abrir.t += dtR; const t = R.abrir.t, f = t < 0.8 ? t / 0.8 : t < 3.8 ? 1 : t < 4.6 ? 1 - (t - 3.8) / 0.8 : 0; if (F) F.forEach((m) => { m.position.x = m.userData.base[0] + m.userData.dir[0] * 0.52 * f; m.position.z = m.userData.base[1] + m.userData.dir[1] * 0.52 * f; }); if (t >= 4.6 || (!A && t > 6)) R.abrir = null; }
        if (R.hud && !(rel.dentro && pertoElevador(R, rel))) hud(R, null);
        if (sp.passo) { try { sp.passo(R, dtR, rel, view, false, dtReal); } catch (e) { if (!R._errPasso) { R._errPasso = true; console.warn('[' + sp.nome + '] passo', e); } } }
        if (KIT.INST[R.obj.tipo] && KIT._instPasso) { try { KIT._instPasso(R, dtR, rel, dtReal); } catch (e) { if (!R._errInst) { R._errInst = true; console.warn('[' + sp.nome + '] instalações', e); } } }   /* [248ª] */
      });
    }
    KIT.acoes.push((view) => {
      for (const R of RT.values()) {
        const rel = R.rel; if (!rel || R.viagem) continue;
        if (rel.dentro) { const e = pertoElevador(R, rel); if (e) return { id: sp.nome + '-elevador', m: null, rotulo: 'chamar o elevador', executar: () => hud(R, relativo(R, view), e) }; }
        if (sp.acao) { const a = sp.acao(R, rel, view); if (a) return a; }
      }
      return null;
    });
    if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro);
    return { RT, depois, quadro, relativo, chamar: (id, k) => { const R = RT.get(id); return R ? chamar(R, k) : false; }, descartarTudo, montar, pertoElevador };
  };
  function gongo() {
    try { const A = window.__kitPredioCtx || (window.__kitPredioCtx = new (window.AudioContext || window.webkitAudioContext)()); const t = A.currentTime; [880, 659].forEach((f, i) => { const o = A.createOscillator(), g = A.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t + i * 0.35); g.gain.exponentialRampToValueAtTime(0.2, t + i * 0.35 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.35 + 1.2); o.connect(g).connect(A.destination); o.start(t + i * 0.35); o.stop(t + i * 0.35 + 1.3); }); } catch (e) { /* ignora */ }
  }
  KIT.beep = function (f, d) { try { const A = window.__kitPredioCtx || (window.__kitPredioCtx = new (window.AudioContext || window.webkitAudioContext)()); const t = A.currentTime, o = A.createOscillator(), g = A.createGain(); o.type = 'square'; o.frequency.value = f || 1200; g.gain.setValueAtTime(0.06, t); g.gain.exponentialRampToValueAtTime(0.0001, t + (d || 0.15)); o.connect(g).connect(A.destination); o.start(t); o.stop(t + (d || 0.15) + 0.02); } catch (e) { /* ignora */ } };

  /** Tecla E (Interacao.resolver encadeado; js/interacao.js carrega depois deste arquivo) */
  function registrarE() {
    const I = window.Interacao; if (!I || !I.resolver || I._kitInteracao) return; I._kitInteracao = true; const r0 = I.resolver;
    I.resolver = function (view) { const r = r0.call(this, view); if (r) return r; for (const f of KIT.acoes) { try { const a = f(view); if (a) return a; } catch (e) { /* ignora */ } } return null; };
  }
  registrarE(); document.addEventListener('DOMContentLoaded', registrarE); setTimeout(registrarE, 1700); setTimeout(registrarE, 5000);
  /** executa fn quando a dependência existir (Estruturas, ODCivico… carregam depois deste arquivo) */
  KIT.quando = function (teste, fn) { let n = 0; const tentar = () => { if (teste()) { try { fn(); } catch (e) { console.warn('[Kit]', e); } return; } if (n++ < 40) setTimeout(tentar, 250); }; if (teste()) tentar(); else { document.addEventListener('DOMContentLoaded', tentar, { once: true }); setTimeout(tentar, 400); } };
  KIT.estruturas = (tipo, fn) => KIT.quando(() => window.Estruturas, () => { if (!Estruturas.fnDe({ tipo })) Estruturas.registrar(tipo, fn); });
  KIT.docs = (tipo, d) => KIT.quando(() => window.ODCivico && ODCivico.docs, () => ODCivico.docs(tipo, d));
  /** catálogo: InfraTipos (grade "Objetos" + categoria) ANTES do ObjDet (malha) — mesma ordem do arranha-céu compacto */
  KIT.registrarTipo = function (tipo, def) {
    if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar(tipo, { rotulo: def.rotulo, categoria: def.categoria || 'cidade', especial: def.especial !== false, perfil: def.perfil, icone: def.icone, build: () => true });
    if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(tipo, def.categoria || 'cidade');
    OD.registrar(tipo, def.od);
  };

  /* ═══════════════════════════════ [248ª] INSTALAÇÕES PREDIAIS (Kit 248, dentro do Kit 247) ═══════════════════════════════
   * Pedido (verbatim): "O esgoto dos prédios deve estar ligado à rede de esgoto da cidade, assim como todas as tubulações de água, sistemas
   * elétricos e de rede. Sala dos disjuntores com possibilidade de abrir/fechar os painéis com disjuntores para o sistema de iluminação, ar
   * condicionado e escritórios (demais regiões), tudo por andar com um geral para cada subsistema. Uma sala com um rack de rede por andar com
   * poço de calha para os cabeamentos estruturados."
   *   • ENERGIA DA CIDADE: KIT.energia(obj) = GlobalPowerGridEngine.servido(x, z) (sem usina/subestação no mapa = energia "infinita", como
   *     sempre). Cada tipo se registra como consumidor (GPE.registrarConsumidor → balanço de carga, ramal do poste, apagão).
   *   • DISJUNTORES (estado em obj.instalacoesEstado, só os desligados): chave "M|*" (geral do prédio), "M|<sub>" (geral do subsistema no QGBT do térreo),
   *     "<andar>|<sub>|*" (geral do subsistema no andar) e "<andar>|<sub>|<circuito>". Subsistemas: ilum (Iluminação), ac (Ar-condicionado),
   *     esc (Escritórios / tomadas — demais regiões). Uma carga do andar k está energizada ⇔ cidade · geral do prédio · geral do subsistema ·
   *     geral do subsistema no andar · disjuntor do circuito.
   *   • CARGAS por andar (A.cargas): luminárias (troca do material por uma cópia apagada), splits (aleta e LED), ventiladores (rotor), TVs e
   *     câmeras (A.rede: "SEM REDE" quando o rack/switch/internet cai). Reaplicadas só quando muda a versão do estado ou a energia/internet.
   *   • PAINÉIS (KIT.quadroEl): caixa de sobrepor, trilho DIN, disjuntor geral (alavanca azul, 2 polos) + circuitos, indicadores (verde =
   *     energizado, âmbar = ligado sem energia a montante, apagado = desligado), etiquetas em canvas e PORTA articulada (E ou clique abre/fecha;
   *     com a porta aberta, E abre a lista dos disjuntores e o clique na alavanca liga/desliga).
   *   • REDE ESTRUTURADA: rack por andar (patch panel, switch com LEDs de link piscando, nobreak), poço de calha (leito vertical com os cabos)
   *     e eletrocalha até o rack. Internet: central telefônica/armário de rua (OLT) energizado a até 1,5 km (sem nenhum no mapa = operadora
   *     presumida). Rack do térreo desligado → o prédio todo fica sem rede; switch do andar desligado → só o andar.
   * API: Kit.disjuntor(id, andar|'M', subsistema, circuito|null, ligado?), .rack(id, andar, ligado?), .painelPorta(id, andar, indice, aberto?),
   *      .instalacoesDe(id), .energia(obj), .internet(obj).
   * ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════════ */
  const SUBS = [{ id: 'ilum', rot: 'Iluminação', curto: 'ILUMINAÇÃO', cor: '#f59e0b' }, { id: 'ac', rot: 'Ar-condicionado', curto: 'AR-CONDICIONADO', cor: '#0ea5e9' }, { id: 'esc', rot: 'Escritórios / tomadas', curto: 'ESCRITÓRIOS/TOMADAS', cor: '#22c55e' }];
  KIT.SUBS = SUBS; const SUBM = {}; SUBS.forEach((s) => { SUBM[s.id] = s; });
  KIT.subDe = (s) => { s = String(s == null ? '' : s).toLowerCase(); if (SUBM[s]) return s; return /^(il|luz|lum)/.test(s) ? 'ilum' : /^(ar|ac|clim|hvac)/.test(s) ? 'ac' : /^(esc|tom|dem|of|out)/.test(s) ? 'esc' : null; };
  KIT.INST = {}; KIT.instalacoes = (tipo, def) => { KIT.INST[tipo] = def; };
  KIT._rts = []; KIT._ver = 1;
  KIT.rtDe = (id) => { for (const RT of KIT._rts) { const R = RT.get(id); if (R) return R; } return null; };
  KIT.objPorId = (id) => { if (id && typeof id === 'object') return id; const m = KIT.mapa(); return (m && (m.objects || []).find((o) => o.id === id)) || (KIT.rtDe(id) || {}).obj || null; };
  const EST = new Map();
  function estI(o) { let S = EST.get(o.id); if (S) return S; const g = o.instalacoesEstado || {}; S = { disj: Object.assign({}, g.disj || {}), rack: Object.assign({}, g.rack || {}) }; EST.set(o.id, S); return S; }
  function salvarI(o) {
    const S = estI(o); clearTimeout(S._t); S._t = setTimeout(() => { const d = { disj: {}, rack: {} }; Object.keys(S.disj).forEach((k) => { if (S.disj[k] === false) d.disj[k] = false; }); Object.keys(S.rack).forEach((k) => { if (S.rack[k] === false) d.rack[k] = false; });
      try { if (window.InfraTipos && InfraTipos.paraTodos) { InfraTipos.paraTodos(o.id, (x) => { x.instalacoesEstado = d; }); InfraTipos.salvar(null, { simulacao: true }); } else o.instalacoesEstado = d; } catch (e) { o.instalacoesEstado = d; } }, 1200);
  }
  const chD = (k, sub, circ) => (k === 'M' ? 'M|' + (sub || '*') : k + '|' + sub + '|' + (circ == null ? '*' : circ));
  KIT.chaveDisj = chD;
  KIT._getKey = (o, key) => { const def = KIT.INST[o.tipo]; if (def && def.especial) { const v = def.especial(o, key); if (v != null) return !!v; } return estI(o).disj[key] !== false; };
  KIT._setKey = (o, key, v) => { const def = KIT.INST[o.tipo]; if (!(def && def.especialSet && def.especialSet(o, key, v))) { if (v) delete estI(o).disj[key]; else estI(o).disj[key] = false; } KIT._ver++; salvarI(o); return v; };
  KIT.disjLigado = (o, k, sub, circ) => KIT._getKey(o, chD(k, sub, circ));
  /** energia da cidade no lote (cache de 0,5 s) */
  const _cE = new Map();
  KIT.energia = function (o) {
    if (!o || o.ligado === false) return false; const t = performance.now(), c = _cE.get(o.id); if (c && t - c.t < 500) return c.v;
    let v = true; try { const G = window.GlobalPowerGridEngine; if (G && G.servido) v = !!G.servido(o.x, o.y); } catch (e) { /* ignora */ }
    _cE.set(o.id, { t, v }); return v;
  };
  /** carga do andar k energizada? (circ = null → só até o geral do subsistema no andar) */
  KIT.energ = (o, k, sub, circ) => KIT.energia(o) && KIT._getKey(o, 'M|*') && KIT._getKey(o, 'M|' + sub) && KIT._getKey(o, chD(k, sub)) && (circ == null || KIT._getKey(o, chD(k, sub, circ)));
  /** internet do prédio: central telefônica / armário de rua (OLT) ligado e energizado a até 1,5 km (cache de 1 s) */
  const _cI = new Map(), TEL = ['central-telefonica', 'armario-telecom'];
  KIT.internet = function (o) {
    const t = performance.now(), c = _cI.get(o.id); if (c && t - c.t < 1000) return c.v; const m = KIT.mapa();
    let v = { ok: true, via: 'operadora (rede presumida — sem central ou armário de telecom no mapa)' };
    if (m) {
      const D = window.Desempenho, lst = TEL.flatMap((tp) => (D && D.porTipo ? D.porTipo(m, tp) : (m.objects || []).filter((q) => q.tipo === tp)));
      if (lst.length) {
        let best = null; const G = window.GlobalPowerGridEngine;
        lst.forEach((q) => { const d = Math.hypot(q.x - o.x, q.y - o.y); if (d > 1500) return; const ok = q.ligado !== false && !(G && G.semEnergia && G.semEnergia(q)); if (!best || (ok && !best.ok) || (ok === best.ok && d < best.d)) best = { q, d, ok }; });
        v = !best ? { ok: false, via: 'nenhuma central ou armário de telecom a menos de 1,5 km' } : best.ok ? { ok: true, via: (best.q.tipo === 'armario-telecom' ? 'armário de rua (OLT) ' : 'central telefônica ') + (best.q.nome || best.q.id) + ' a ' + Math.round(best.d) + ' m (fibra óptica pelos postes/dutos)', dist: Math.round(best.d), no: best.q.id } : { ok: false, via: (best.q.nome || best.q.tipo) + ' desligado ou sem energia', no: best.q.id };
      }
    }
    _cI.set(o.id, { t, v }); return v;
  };
  /** estado da rede no andar: 'ok' | motivo */
  KIT.redeAndar = function (o, k) {
    const def = KIT.INST[o.tipo] || {}, rc = def.rack || 'Rack de telecom', S = estI(o);
    if (!KIT.internet(o).ok) return 'sem internet (operadora)'; if (S.rack[0] === false || !KIT.energ(o, 0, 'esc', rc)) return 'rack principal (térreo) desligado';
    if (k > 0 && (S.rack[k] === false || !KIT.energ(o, k, 'esc', rc))) return 'switch do andar desligado'; return 'ok';
  };
  function acharCirc(o, k, sub, circ) {
    const def = KIT.INST[o.tipo]; if (!def) return undefined; if (circ == null || circ === '' || circ === '*' || /^geral$/i.test(String(circ))) return null;
    const L = (def.circuitos(def.cfg(o), k) || {})[sub] || []; if (typeof circ === 'number' || /^\d+$/.test(String(circ))) return L[+circ - 1];
    const s = String(circ).toLowerCase(); return L.find((n) => n.toLowerCase() === s) || L.find((n) => n.toLowerCase().startsWith(s)) || L.find((n) => n.toLowerCase().includes(s));
  }
  /** API: liga/desliga um disjuntor. andar: número | 'M' (QGBT do térreo); sub: 'ilum'|'ac'|'esc' ('*' com 'M' = geral do prédio); circuito: nome, índice (1…) ou null = geral do subsistema no andar */
  KIT.disjuntor = function (id, andar, sub, circ, ligado) {
    const o = KIT.objPorId(id); if (!o || !KIT.INST[o.tipo]) return null; const M = andar == null || andar === 'M' || andar === 'geral' || andar === -1 || andar === 'qgbt';
    const sb = sub == null || sub === '*' || sub === 'geral' ? '*' : KIT.subDe(sub); if (!sb) return null; let key;
    if (M) key = chD('M', sb); else { if (sb === '*') return null; const k = +andar, def = KIT.INST[o.tipo]; if (!Number.isFinite(k) || (def.andares(def.cfg(o)).indexOf(k) < 0)) return null; const c = acharCirc(o, k, sb, circ); if (c === undefined) return null; key = chD(k, sb, c); }
    return KIT._setKey(o, key, ligado == null ? !KIT._getKey(o, key) : !!ligado);
  };
  KIT.rack = function (id, andar, ligado) { const o = KIT.objPorId(id); if (!o || !KIT.INST[o.tipo]) return null; const S = estI(o), k = +andar || 0, v = ligado == null ? S.rack[k] === false : !!ligado; if (v) delete S.rack[k]; else S.rack[k] = false; KIT._ver++; salvarI(o); return v; };
  KIT.painelPorta = function (id, andar, i, aberto) { const R = KIT.rtDe(id), A = R && R.andares.get(+andar || 0), p = A && A.paineis && A.paineis[i || 0]; if (!p) return null; p.aberto = aberto == null ? !p.aberto : !!aberto; return p.aberto; };
  KIT.instalacoesDe = function (id) {
    const o = KIT.objPorId(id), def = o && KIT.INST[o.tipo]; if (!def) return null; const cf = def.cfg(o), S = estI(o);
    const andares = def.andares(cf).map((k) => { const C = def.circuitos(cf, k) || {}, subs = {}; SUBS.forEach((s) => { subs[s.id] = { geral: KIT.disjLigado(o, k, s.id), energizado: KIT.energ(o, k, s.id), circuitos: (C[s.id] || []).map((n) => ({ nome: n, ligado: KIT.disjLigado(o, k, s.id, n), energizado: KIT.energ(o, k, s.id, n) })) }; }); return { k, rede: KIT.redeAndar(o, k), rack: S.rack[k] !== false, subs }; });
    const E = window.ODEsgotoUrbano, Ag = window.AguaUrbana;
    return { energia: KIT.energia(o), tensao: def.tensao || '220/127 V trifásico', internet: KIT.internet(o), geral: KIT._getKey(o, 'M|*'), mains: SUBS.reduce((a, s) => { a[s.id] = KIT._getKey(o, 'M|' + s.id); return a; }, {}), andares,
      esgoto: E && E.ligacao ? E.ligacao(o.id) : null, agua: Ag && Ag.abastecimento ? Ag.abastecimento(o) : null };
  };
  /** consumidor da rede elétrica da cidade (balanço de carga, ramal do poste) */
  KIT.consumidor = (tipo, fnW) => KIT.quando(() => window.GlobalPowerGridEngine && GlobalPowerGridEngine.registrarConsumidor, () => GlobalPowerGridEngine.registrarConsumidor(tipo, fnW));
  KIT.perfilResid = (h) => 0.35 + 0.65 * Math.exp(-Math.pow((h - 20.25) / 3.25, 2)) + 0.25 * Math.exp(-Math.pow((h - 7) / 1.5, 2));

  /* ─────────── materiais "apagados" e telas ─────────── */
  KIT.apagado = function (eng, m) {
    if (!m || (m.userData && m.userData.kitRedeOff)) return m; const C = eng._kitRedeOff || (eng._kitRedeOff = new Map()); if (C.has(m.uuid)) return C.get(m.uuid);
    const c = m.clone(); if (c.emissive) { c.emissive.setHex(0x000000); c.emissiveIntensity = 0; } if (c.isMeshBasicMaterial) { c.color.setHex(0x0b0d10); c.map = null; } else if (c.color && !c.map) c.color.multiplyScalar(0.6);
    c.userData = Object.assign({}, m.userData, { odCompartilhado: true, kitRedeOff: true }); C.set(m.uuid, c); return c;
  };
  /** carga que troca o material das malhas (luminárias, telas): fn(on) */
  KIT.cargaMat = (eng, alvos, filtro) => (on) => alvos.forEach((a) => { if (!a) return; const f = (x) => { if (!(x.isMesh || x.isInstancedMesh) || (filtro && !filtro(x))) return; const m0 = x.userData.kitRedeOn || (x.userData.kitRedeOn = x.material); x.material = on ? m0 : KIT.apagado(eng, m0); }; if (a.traverse) a.traverse(f); else f(a); });
  KIT.carga = (A, sub, circ, fn, passo) => { const c = { sub, circ, fn, passo, v: null }; (A.cargas || (A.cargas = [])).push(c); return c; };
  KIT.redeDisp = (A, sub, circ, fn, passo) => { const d = { sub, circ, fn, passo, v: null }; (A.rede || (A.rede = [])).push(d); return d; };
  KIT.malhasCom = (g, mats) => { const out = []; g.traverse((x) => { if (x.isMesh && mats.indexOf(x.material) >= 0) out.push(x); }); return out; };
  /** grupos de luminárias por circuito: P(circ) → Pecas própria; finalizar(pai, A) cria os grupos e registra as cargas */
  KIT.grupoLuz = function (R) { const mp = new Map(), K = OD.kit(R.eng, false); return { P(circ) { if (!mp.has(circ)) mp.set(circ, new OD.Pecas(R.T, K)); return mp.get(circ); }, finalizar(pai, A, sub) { mp.forEach((P, circ) => { const g = new R.T.Group(); g.name = 'kitRede:luz:' + circ; P.finalizar(g); g.traverse((x) => { if (x.isMesh) x.castShadow = false; }); pai.add(g); KIT.carga(A, sub || 'ilum', circ, KIT.cargaMat(R.eng, [g])); }); } }; };
  KIT.telaSemRede = (eng) => { if (eng._kitRedeSr) return eng._kitRedeSr; const D = KIT.display(eng.THREE, 256, 144, '#0b1220'); D.mat.userData.odCompartilhado = true; D.escrever([{ t: '⚠ SEM REDE', h: 0.42, cor: '#fbbf24' }, { t: 'verifique o rack / switch', h: 0.22, cor: '#cbd5e1' }, { t: 'do andar', h: 0.22, cor: '#cbd5e1' }]); eng._kitRedeSr = D; return D; };
  KIT.telaDesligada = (eng) => KIT.mat(eng, 'kitRede_telaOff', (T) => new T.MeshBasicMaterial({ color: 0x050607 }));
  const matInd = (eng, k) => KIT.mat(eng, 'kitRede_ind_' + k, (T) => new T.MeshBasicMaterial({ color: { on: 0x22e05a, amb: 0x9a6a00, off: 0x2a2d31 }[k] }));

  /* ─────────── PAINEL DE DISJUNTORES ─────────── */
  const PITCH = 0.042, RH = 0.27;
  /** opc: { x, y (centro), z, yaw, k (andar ou 'M'), titulo, sub (cor do cabeçalho), linhas: [{ rot, itens: [{ key, rot, geral }] }] } — frente em +z local */
  KIT.quadroEl = function (R, A, opc) {
    const T = R.T, eng = R.eng, K = OD.kit(eng, false), linhas = opc.linhas, cor = (SUBM[opc.sub] || {}).cor || '#64748b';
    const nMax = Math.max(1, ...linhas.map((l) => l.itens.reduce((a, it) => a + (it.geral ? 2 : 1), 0)));
    const W = Math.max(0.46, nMax * PITCH + 0.16), H = 0.17 + linhas.length * RH, D = 0.11;
    const g = new T.Group(); g.position.set(opc.x, opc.y, opc.z); g.rotation.y = opc.yaw || 0; g.name = 'kitRede:quadro:' + opc.titulo;
    const Q = new OD.Pecas(T, K), cx = K.pintado(0xd9dde2), branco = K.pintado(0xf4f4f1), din = K.metal(0xb0b5bb, 0.35);
    Q.caixa(W, H, 0.01, 0, 0, 0.005, cx); [-1, 1].forEach((s) => { Q.caixa(0.012, H, D, s * (W / 2 - 0.006), 0, D / 2, cx); Q.caixa(W, 0.012, D, 0, s * (H / 2 - 0.006), D / 2, cx); });
    /* espelho com as etiquetas (canvas próprio do painel) */
    const cw = 512, ch = Math.round(512 * H / W), dp = KIT.display(T, cw, ch, '#e5e7eb'); (A.disp || (A.disp = [])).push(dp);
    const u = (x) => (x + W / 2) / W * cw, v = (y) => (H / 2 - y) / H * ch, g2 = dp.g2; g2.fillStyle = '#e5e7eb'; g2.fillRect(0, 0, cw, ch);
    g2.fillStyle = cor; g2.fillRect(0, 0, cw, v(H / 2 - 0.11)); g2.fillStyle = '#fff'; g2.font = 'bold ' + Math.round(v(H / 2 - 0.11) * 0.42) + 'px system-ui,Arial'; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText(String(opc.titulo).slice(0, 34), cw / 2, v(H / 2 - 0.055));
    const P = { g, aberto: false, f: 0, alav: [], titulo: opc.titulo, k: opc.k, linhas, y: opc.y, frente: { x: opc.x + Math.sin(opc.yaw || 0) * 0.65, z: opc.z + Math.cos(opc.yaw || 0) * 0.65 }, sub: opc.sub };
    const gAl = R._kitRedeGAl || (R._kitRedeGAl = new T.BoxGeometry(1, 1, 1)); gAl.userData.kitPredioComp = true;
    const mAzul = KIT.mat(eng, 'kitRede_alavG', (T3) => new T3.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.5 })), mPreta = KIT.mat(eng, 'kitRede_alavC', (T3) => new T3.MeshStandardMaterial({ color: 0x23262b, roughness: 0.5 }));
    linhas.forEach((L, r) => {
      const yR = H / 2 - 0.17 - r * RH - RH * 0.36; Q.caixa(W - 0.06, 0.035, 0.008, 0, yR, 0.03, din);
      g2.fillStyle = '#334155'; g2.font = 'bold ' + Math.round(cw * 0.026) + 'px system-ui,Arial'; g2.textAlign = 'left'; g2.fillText(L.rot || '', u(-W / 2 + 0.03), v(yR + 0.085));
      let x = -W / 2 + 0.07;
      L.itens.forEach((it) => {
        const pol = it.geral ? 2 : 1, w = pol * PITCH, xc = x + w / 2; Q.caixa(w - 0.003, 0.09, 0.06, xc, yR, 0.06, branco);
        const piv = new T.Group(); piv.position.set(xc, yR, 0.092); g.add(piv); const al = new T.Mesh(gAl, it.geral ? mAzul : mPreta); al.scale.set(w * 0.55, 0.02, 0.024); al.position.z = 0.01; piv.add(al);
        const ind = new T.Mesh(gAl, matInd(eng, 'off')); ind.scale.set(0.01, 0.008, 0.003); ind.position.set(xc, yR - 0.034, 0.0915); g.add(ind);
        const a = { key: it.key, rot: it.rot, geral: !!it.geral, piv, ind, al }; al.userData.kitRede = { p: P, a }; P.alav.push(a);
        g2.fillStyle = it.geral ? '#1d4ed8' : '#111827'; const fs = Math.max(9, Math.round(cw * 0.019)); g2.font = (it.geral ? 'bold ' : '') + fs + 'px system-ui,Arial'; g2.textAlign = 'center';
        String(it.rot).split('\n').slice(0, 2).forEach((t, i) => g2.fillText(t.slice(0, 10), u(xc), v(yR - 0.062) + i * fs * 1.05));
        x += w;
      });
    });
    dp.tex.needsUpdate = true; const esp = new T.Mesh(new T.PlaneGeometry(W - 0.024, H - 0.024), dp.mat); esp.position.z = 0.028; g.add(esp);
    /* porta articulada à esquerda, com etiqueta de perigo e o nome do subsistema */
    const dob = new T.Group(); dob.position.set(-W / 2, 0, D + 0.004); g.add(dob); const porta = new T.Mesh(new T.BoxGeometry(W - 0.004, H - 0.004, 0.01), K.pintado(0xe3e6ea)); porta.position.set(W / 2, 0, 0); dob.add(porta);
    const et = new T.Mesh(new T.PlaneGeometry(Math.min(0.3, W * 0.6), 0.12), K.textura('kitRedePorta_' + (opc.sub || 'qgbt'), (gg, w, h) => { gg.fillStyle = '#facc15'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#111'; gg.font = 'bold 34px system-ui'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText('⚡ ' + ((SUBM[opc.sub] || {}).curto || 'QGBT — GERAIS'), w / 2, h * 0.36); gg.font = '24px system-ui'; gg.fillText('PERIGO — ELETRICIDADE', w / 2, h * 0.75); }, 512, 112));
    et.position.set(W / 2, H / 2 - 0.12, 0.0055); dob.add(et); const mac = new T.Mesh(gAl, K.metal(0x9aa0a6)); mac.scale.set(0.012, 0.05, 0.014); mac.position.set(W - 0.03, 0, 0.01); dob.add(mac);
    porta.userData.kitRede = { p: P, porta: true }; et.userData.kitRede = { p: P, porta: true }; P.porta = dob;
    Q.finalizar(g); g.traverse((m) => { if (m.isMesh) m.castShadow = false; }); (opc.pai || A._pai).add(g);
    (A.clic || (A.clic = [])).push(porta, et, ...P.alav.map((a) => a.al)); (A.paineis || (A.paineis = [])).push(P); return P;
  };
  /** itens de uma linha de painel de andar: geral (2 polos) + circuitos */
  KIT.itensAndar = (k, sub, circs) => [{ key: chD(k, sub), rot: 'GERAL', geral: true }].concat(circs.map((n) => ({ key: chD(k, sub, n), rot: n.replace(/ — /, '\n').replace(/^(Apto|Tomadas|Split) /, '$1\n') })));
  /** os 3 painéis do andar (iluminação, ar-condicionado, escritórios/tomadas) lado a lado: base (x, y, z), passo (dx, dz) e yaw */
  KIT.paineisAndar = function (R, A, k, circs, x, y, z, dx, dz, yaw, rotK) {
    SUBS.forEach((s, i) => KIT.quadroEl(R, A, { x: x + dx * i, y, z: z + dz * i, yaw, k, sub: s.id, titulo: 'QD ' + s.curto + ' — ' + rotK, linhas: [{ rot: s.rot + ' · ' + rotK, itens: KIT.itensAndar(k, s.id, circs[s.id] || []) }] }));
  };
  /** QGBT do térreo: geral do prédio + geral de cada subsistema */
  KIT.qgbt = function (R, A, x, y, z, yaw) { return KIT.quadroEl(R, A, { x, y, z, yaw, k: 'M', sub: null, titulo: 'QGBT — GERAIS DO PRÉDIO', linhas: [{ rot: 'Geral do prédio e gerais dos subsistemas', itens: [{ key: 'M|*', rot: 'GERAL\nPRÉDIO', geral: true }].concat(SUBS.map((s) => ({ key: 'M|' + s.id, rot: s.rot.split(' ')[0].slice(0, 9) + '\ngeral', geral: true }))) }] }); };
  function atualizarPainel(o, p) {
    const eng = (KIT.rtDe(o.id) || {}).eng; if (!eng) return; const cidade = KIT.energia(o);
    p.alav.forEach((a) => {
      const lig = KIT._getKey(o, a.key), pt = a.key.split('|'); let en;
      if (pt[0] === 'M') en = pt[1] === '*' ? cidade && lig : cidade && KIT._getKey(o, 'M|*') && lig; else en = KIT.energ(o, +pt[0], pt[1], pt[2] === '*' ? null : pt[2]);
      a.lig = lig; a.ind.material = matInd(eng, en ? 'on' : lig ? 'amb' : 'off');
    });
  }

  /* ─────────── RACK, POÇO DE CALHA, ELETROCALHA, SPLIT, VENTILADOR ─────────── */
  /** rack de piso 24U (frente +z local): patch panel, organizador, switch 24 portas com LEDs de link (material próprio, piscam), nobreak */
  KIT.rackEl = function (R, A, opc) {
    const T = R.T, K = OD.kit(R.eng, false), g = new T.Group(); g.position.set(opc.x, opc.y, opc.z); g.rotation.y = opc.yaw || 0; g.name = 'kitRede:rack:' + opc.k;
    const Q = new OD.Pecas(T, K), preto = K.pintado(0x1f2328), cinza = K.pintado(0x3a3f46), h = 1.25;
    [[-0.29, -0.28], [0.29, -0.28], [-0.29, 0.28], [0.29, 0.28]].forEach(([x, z]) => Q.caixa(0.03, h, 0.03, x, h / 2, z, preto)); [0.02, h - 0.02].forEach((y) => Q.caixa(0.6, 0.04, 0.6, 0, y, 0, preto)); Q.caixa(0.01, h - 0.08, 0.56, -0.3, h / 2, 0, cinza); Q.caixa(0.01, h - 0.08, 0.56, 0.3, h / 2, 0, cinza); Q.caixa(0.6, h - 0.08, 0.01, 0, h / 2, -0.3, cinza);
    const patch = K.textura('kitRede_patch', (gg, w, hh) => { gg.fillStyle = '#16181c'; gg.fillRect(0, 0, w, hh); for (let i = 0; i < 24; i++) { const x = 14 + i * 20 + Math.floor(i / 6) * 8; gg.fillStyle = '#0b0b0b'; gg.fillRect(x, 10, 14, 16); gg.fillStyle = '#e5e7eb'; gg.font = '9px monospace'; gg.fillText(String(i + 1), x + 1, 40); } }, 512, 48);
    const swt = K.textura('kitRede_switch', (gg, w, hh) => { gg.fillStyle = '#2b3036'; gg.fillRect(0, 0, w, hh); for (let i = 0; i < 24; i++) { const x = 60 + (i >> 1) * 30, y = i % 2 ? 26 : 6; gg.fillStyle = '#0b0b0b'; gg.fillRect(x, y, 22, 16); } gg.fillStyle = '#93c5fd'; gg.font = 'bold 12px system-ui'; gg.fillText('SW-' + 24, 8, 28); }, 512, 48);
    const yP = 0.95, yS = 0.78; Q.caixa(0.48, 0.044, 0.04, 0, yP, 0.27, preto); Q.add(new T.PlaneGeometry(0.48, 0.044), patch, 0, yP, 0.291, {}); Q.caixa(0.48, 0.044, 0.08, 0, yP - 0.085, 0.25, preto); for (let i = 0; i < 5; i++) Q.caixa(0.02, 0.04, 0.03, -0.2 + i * 0.1, yP - 0.085, 0.3, cinza);
    Q.caixa(0.48, 0.044, 0.3, 0, yS, 0.14, cinza); Q.add(new T.PlaneGeometry(0.48, 0.044), swt, 0, yS, 0.291, {});
    Q.caixa(0.48, 0.13, 0.4, 0, 0.12, 0.08, preto); Q.caixa(0.08, 0.04, 0.005, 0.12, 0.14, 0.282, K.emissor(0x22d3ee, 0.9));   /* nobreak */
    const cores = [0x2563eb, 0x2563eb, 0xf59e0b, 0x2563eb, 0xdc2626, 0x2563eb, 0x16a34a, 0x2563eb]; cores.forEach((c, i) => { const x = -0.2 + i * 0.055; Q.tubo([[x, yP - 0.012, 0.3], [x, yP - 0.06, 0.33], [x + 0.01, yS + 0.03, 0.33], [x + 0.01, yS + 0.01, 0.3]], 0.0045, K.pintado(c), { seg: 5 }); });
    Q.tubo([[0, yP + 0.03, 0.2], [0, h + 0.04, 0.1], [0, (opc.hTeto || 2.6) - 0.2, 0.1]], 0.035, K.pintado(0x2563eb), { seg: 8 });   /* feixe até a eletrocalha */
    const ledM = new T.MeshBasicMaterial({ color: 0x22e05a }), upM = new T.MeshBasicMaterial({ color: 0x22e05a }), leds = new T.Group(), QL = new OD.Pecas(T, K);   /* LEDs de link: 2 malhas (2 materiais que piscam) */
    for (let i = 0; i < 24; i++) QL.caixa(0.006, 0.005, 0.002, -0.24 + (60 + (i >> 1) * 30 + 11) / 512 * 0.48, yS + (i % 2 ? -0.016 : 0.016), 0.293, i % 3 === 2 ? ledM : upM); QL.finalizar(leds); g.add(leds);
    const up = new T.Mesh(new T.BoxGeometry(0.015, 0.012, 0.002), new T.MeshBasicMaterial({ color: 0x22e05a })); up.position.set(0.215, yS, 0.293); g.add(up);
    Q.finalizar(g); g.traverse((m) => { if (m.isMesh) m.castShadow = false; }); (opc.pai || A._pai).add(g);
    const rk = { g, k: opc.k, frente: { x: opc.x + Math.sin(opc.yaw || 0) * 0.8, z: opc.z + Math.cos(opc.yaw || 0) * 0.8 }, estado: 'ok', on: true, t: 0 };
    KIT.redeDisp(A, 'esc', opc.circ, (est, pow) => { rk.on = pow; rk.estado = est; leds.visible = pow; up.material.color.setHex(!pow ? 0x111111 : est === 'ok' ? 0x22e05a : 0xf59e0b); }, (dt) => { if (!rk.on) return; rk.t += dt; if (rk.t > 0.09) { rk.t = 0; ledM.color.setHex(Math.random() < 0.5 ? 0x22e05a : 0x0b3d1a); upM.color.setHex(Math.random() < 0.85 ? 0x22e05a : 0x0f4a22); } });
    (A.racks || (A.racks = [])).push(rk); return rk;
  };
  /** poço de calha (shaft de telecom): paredes em 3 lados, leito vertical com os cabos, selagem corta-fogo nas lajes. aberto: 'x+'|'x-'|'z+'|'z-' */
  KIT.shaft = function (P, K, x0, x1, z0, z1, y, h, aberto) {
    const gesso = K.pintado(0xe7e5e4), aco = K.metal(0x9ca3af, 0.4), e = 0.06, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    if (aberto !== 'x-') P.caixa(e, h, z1 - z0, x0, y + h / 2, cz, gesso); if (aberto !== 'x+') P.caixa(e, h, z1 - z0, x1, y + h / 2, cz, gesso); if (aberto !== 'z-') P.caixa(x1 - x0, h, e, cx, y + h / 2, z0, gesso); if (aberto !== 'z+') P.caixa(x1 - x0, h, e, cx, y + h / 2, z1, gesso);
    /* fundo = lado oposto à abertura: leito vertical (2 longarinas + travessas) e feixes de cabos */
    const fundoX = aberto === 'x+' ? x0 + 0.1 : aberto === 'x-' ? x1 - 0.1 : null, fundoZ = aberto === 'z+' ? z0 + 0.1 : aberto === 'z-' ? z1 - 0.1 : null, lw = 0.36;
    const pt = (s) => (fundoX != null ? [fundoX, cz + s] : [cx + s, fundoZ]);
    [-lw / 2, lw / 2].forEach((s) => { const p = pt(s); P.caixa(fundoX != null ? 0.06 : 0.025, h + 0.3, fundoX != null ? 0.025 : 0.06, p[0], y + h / 2, p[1], aco); });
    for (let yy = 0.15; yy < h + 0.2; yy += 0.3) { const p = pt(0); P.caixa(fundoX != null ? 0.03 : lw, 0.02, fundoX != null ? lw : 0.03, p[0], y + yy, p[1], aco); }
    [[-0.1, 0x2563eb, 0.045], [0, 0x2563eb, 0.05], [0.1, 0xfacc15, 0.03], [0.05, 0x9ca3af, 0.035]].forEach(([s, c, r]) => { const p = pt(s); P.cil(r, r, h + 0.3, p[0] + (fundoX != null ? (aberto === 'x+' ? 0.06 : -0.06) : 0), y + h / 2, p[1] + (fundoZ != null ? (aberto === 'z+' ? 0.06 : -0.06) : 0), K.pintado(c), { seg: 8 }); });
    P.caixa(x1 - x0 - 0.1, 0.012, z1 - z0 - 0.1, cx, y + 0.02, cz, K.pintado(0x52525b)); P.caixa(x1 - x0 - 0.1, 0.012, z1 - z0 - 0.1, cx, y + h - 0.02, cz, K.pintado(0xb91c1c));   /* selagem corta-fogo (piso e teto) */
  };
  /** eletrocalha perfurada no forro entre pontos [[x, z]…] (trechos alinhados aos eixos), com os cabos */
  KIT.leito = function (P, K, pts, y, teto) { const aco = K.metal(0xb8bec5, 0.4); for (let i = 1; i < pts.length; i++) { const [ax, az] = pts[i - 1], [bx, bz] = pts[i], porX = Math.abs(bz - az) < 1e-3, L = Math.hypot(bx - ax, bz - az), cx = (ax + bx) / 2, cz = (az + bz) / 2; if (L < 0.05) continue; P.caixa(porX ? L : 0.3, 0.012, porX ? 0.3 : L, cx, y, cz, aco); [-0.15, 0.15].forEach((s) => P.caixa(porX ? L : 0.012, 0.08, porX ? 0.012 : L, cx + (porX ? 0 : s), y + 0.04, cz + (porX ? s : 0), aco)); P.cil(0.04, 0.04, L, cx, y + 0.04, cz, K.pintado(0x2563eb), { seg: 8, rz: porX ? Math.PI / 2 : 0, rx: porX ? 0 : Math.PI / 2 });
    /* [378ª] a eletrocalha pairava: tirantes até o teto a cada 1,5 m */ if (teto > y + 0.05) { const n = Math.max(1, Math.round(L / 1.5)); for (let q = 0; q < n; q++) { const u = (q + 0.5) / n - 0.5; [-0.15, 0.15].forEach((s) => P.caixa(0.012, teto - y, 0.012, cx + (porX ? u * L : s), (y + teto) / 2, cz + (porX ? s : u * L), aco)); } } } };
  /** split hi-wall (frente +z local): aleta que abre ligado e LED; registra a carga */
  KIT.splitEl = function (R, A, pai, x, y, z, yaw, circ) {
    const T = R.T, K = OD.kit(R.eng, false), g = new T.Group(); g.position.set(x, y, z); g.rotation.y = yaw; const Q = new OD.Pecas(T, K), b = K.pintado(0xf8fafc);
    Q.caixa(0.82, 0.28, 0.2, 0, 0, 0.1, b, { r: 0.03 }); Q.caixa(0.7, 0.02, 0.01, 0, 0.08, 0.205, K.pintado(0xe5e7eb)); Q.finalizar(g);
    const flap = new T.Mesh(new T.BoxGeometry(0.72, 0.05, 0.012), b); const fp = new T.Group(); fp.position.set(0, -0.12, 0.2); fp.add(flap); flap.position.y = -0.025; g.add(fp);
    const led = new T.Mesh(new T.BoxGeometry(0.02, 0.012, 0.004), matInd(R.eng, 'off')); led.position.set(0.3, -0.05, 0.202); g.add(led); g.traverse((m) => { if (m.isMesh) m.castShadow = false; }); pai.add(g);
    const c = KIT.carga(A, 'ac', circ, (on) => { c.on = on; led.material = matInd(R.eng, on ? 'on' : 'off'); }, (dt) => { fp.rotation.x += ((c.on ? 0.9 + 0.15 * Math.sin(R.t * 0.6) : 0) - fp.rotation.x) * Math.min(1, dt * 2); }); return c;
  };
  /** ventilador de jato (exaustão de garagem), eixo +z local; rotor gira ligado */
  KIT.ventEl = function (R, A, pai, x, y, z, yaw, circ) {
    const T = R.T, K = OD.kit(R.eng, false), g = new T.Group(); g.position.set(x, y, z); g.rotation.y = yaw; const Q = new OD.Pecas(T, K), cz = K.metal(0x9ca3af, 0.4);
    Q.cil(0.3, 0.3, 1.4, 0, 0, 0, cz, { seg: 16, aberto: true, rx: Math.PI / 2 }); Q.caixa(0.08, 0.25, 0.08, 0, 0.42, -0.4, cz); Q.caixa(0.08, 0.25, 0.08, 0, 0.42, 0.4, cz); Q.cil(0.08, 0.08, 0.3, 0, 0, 0, K.pintado(0x334155), { rx: Math.PI / 2 }); Q.finalizar(g);
    const rot = new T.Group(); const Qr = new OD.Pecas(T, K); for (let i = 0; i < 5; i++) { const a = i * TAU / 5; Qr.caixa(0.06, 0.2, 0.012, Math.sin(a) * 0.15, Math.cos(a) * 0.15, 0, K.pintado(0x475569), { rz: -a, ry: 0.4 }); } Qr.finalizar(rot); rot.position.z = 0.25; g.add(rot);
    g.traverse((m) => { if (m.isMesh) m.castShadow = false; }); pai.add(g);
    const c = KIT.carga(A, 'ac', circ, (on) => { c.on = on; }, (dt) => { c.w = (c.w || 0) + ((c.on ? 18 : 0) - (c.w || 0)) * Math.min(1, dt * 1.6); rot.rotation.z += c.w * dt; }); c.rotor = rot; return c;
  };
  /** placa de porta (sala dos disjuntores / telecom) */
  KIT.placaSala = (K, txt, cor) => K.textura('kitRedeSala_' + txt.replace(/\W/g, '_'), (gg, w, h) => { gg.fillStyle = cor || '#1f2937'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#fff'; gg.font = 'bold 30px system-ui'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText(txt, w / 2, h / 2); }, 512, 64);

  /* ─────────── passo por runtime: aplica cargas/indicadores quando muda o estado; anima portas, alavancas, LEDs, splits ─────────── */
  function aplicarAndar(R, A, k) {
    const o = R.obj, rede = KIT.redeAndar(o, k);
    (A.cargas || []).forEach((c) => { const on = KIT.energ(o, k, c.sub, c.circ); if (c.v !== on) { c.v = on; try { c.fn(on); } catch (e) { /* ignora */ } } });
    (A.rede || []).forEach((d) => { const pow = KIT.energ(o, k, d.sub, d.circ), est = !pow ? 'off' : rede === 'ok' ? 'ok' : 'semrede', ch = est + pow; if (d.v !== ch) { d.v = ch; try { d.fn(est, pow, rede); } catch (e) { /* ignora */ } } });
    (A.paineis || []).forEach((p) => atualizarPainel(o, p)); A.redeEstado = rede;
  }
  function instPasso(R, dt, rel, dtReal) {
    const o = R.obj, I = R.inst || (R.inst = { t: 9, eSig: '' }); I.t += dtReal || dt;   /* relógio real: com FPS baixo o corte de energia aparece no mesmo tempo */
    if (I.t > 0.5) { I.t = 0; I.eSig = (KIT.energia(o) ? 1 : 0) + ':' + (KIT.internet(o).ok ? 1 : 0); }
    const sig = KIT._ver + '|' + I.eSig;
    R.andares.forEach((A, k) => {
      if (A.instSig !== sig) { A.instSig = sig; aplicarAndar(R, A, k); }
      if (A.modo !== 'cheio') return;
      (A.paineis || []).forEach((p) => { p.f += ((p.aberto ? 1 : 0) - p.f) * Math.min(1, dt * 6); p.porta.rotation.y = -1.95 * p.f; p.alav.forEach((a) => { a.piv.rotation.x += ((a.lig === false ? 0.5 : -0.5) - a.piv.rotation.x) * Math.min(1, dt * 12); }); });
      (A.cargas || []).forEach((c) => { if (c.passo) c.passo(dt); }); (A.rede || []).forEach((d) => { if (d.passo) d.passo(dt); });
    });
    if (R.instExt && R.instExtSig !== sig) { R.instExtSig = sig; try { R.instExt(KIT.energ(o, 0, 'ilum')); } catch (e) { /* ignora */ } }
    if (KIT._hud && KIT._hud.R === R && (!rel || !rel.dentro || Math.hypot(rel.p.x - KIT._hud.p.frente.x, rel.p.z - KIT._hud.p.frente.z) > 3)) fecharHud();
    instalarClique(R.eng);
  }
  KIT._instPasso = instPasso;
  /** luzes externas (letreiros, postes do terraço): clona o material das malhas emissivas do exterior fundido (só deste objeto) → fn(on) */
  KIT.luzesExt = function (R, g0, filtro) {
    const ms = []; g0.traverse((x) => { if (!x.isMesh || !x.material || Array.isArray(x.material)) return; const m = x.material; if (!m.emissive || !(m.emissiveIntensity >= 0.9) || m.emissive.getHex() === 0 || (filtro && !filtro(m))) return; const c = m.clone(); c.userData = { kitRedeExt: true }; x.material = c; ms.push({ m: c, i: c.emissiveIntensity }); });
    return (on) => ms.forEach((q) => { q.m.emissiveIntensity = on ? q.i : 0; });
  };

  /* ─────────── HUD do painel, tecla E e clique ─────────── */
  function fecharHud() { if (KIT._hud) { KIT._hud.el.remove(); KIT._hud = null; } }
  function hudPainel(R, A, p) {
    fecharHud(); const cont = (window.View3D && View3D._container && (View3D._container.querySelector('.view3d-wrap') || View3D._container)) || document.body, h = document.createElement('div');
    h.className = 'arranhaCompacto-elevador kitRede-hud'; h.style.maxWidth = 'min(94%, 640px)'; cont.appendChild(h); KIT._hud = { el: h, R, A, p }; ['pointerdown', 'mousedown', 'wheel', 'keydown'].forEach((ev) => h.addEventListener(ev, (x) => x.stopPropagation()));
    const o = R.obj, render = () => {
      if (!h.isConnected) return; atualizarPainel(o, p); const cidade = KIT.energia(o);
      h.innerHTML = '<div class="arranhaCompacto-el-cab">⚡ ' + KIT.esc(p.titulo) + ' <button type="button" class="arranhaCompacto-x" title="Fechar">✕</button></div>'
        + '<div style="font-size:11px;margin-bottom:6px">Energia da cidade: <b style="color:' + (cidade ? '#22c55e' : '#ef4444') + '">' + (cidade ? 'presente' : 'AUSENTE (apagão/sem rede)') + '</b> · rede do andar: ' + KIT.esc(A.redeEstado || '—') + '</div>'
        + p.linhas.map((L) => '<div style="font-size:11px;opacity:.8;margin:4px 0 2px">' + KIT.esc(L.rot) + '</div><div style="display:flex;flex-wrap:wrap;gap:4px">' + L.itens.map((it) => { const a = p.alav.find((q) => q.key === it.key), lig = KIT._getKey(o, it.key), en = a && a.ind.material === matInd(R.eng, 'on'); return '<button type="button" data-k="' + KIT.esc(it.key) + '" style="min-width:86px;padding:3px 6px;border-radius:6px;border:1px solid ' + (it.geral ? '#3b82f6' : '#475569') + ';background:' + (lig ? '#0f2a1a' : '#2a0f0f') + ';color:#e5e7eb;font-size:11px">' + (en ? '🟢' : lig ? '🟡' : '⚫') + ' ' + KIT.esc(String(it.rot).replace('\n', ' ')) + '<br><b>' + (lig ? 'LIGADO' : 'DESLIGADO') + '</b></button>'; }).join('') + '</div>').join('')
        + '<div style="display:flex;gap:6px;margin-top:6px"><button type="button" data-fechar-porta>🚪 Fechar a porta do painel</button></div><div class="arranhaCompacto-el-dica">🟢 energizado · 🟡 ligado sem energia a montante · ⚫ desligado. Clique para ligar/desligar (ou clique na alavanca no 3D).</div>';
    };
    h.addEventListener('click', (x) => { const t = x.target.closest('button'); if (!t) return; if (t.classList.contains('arranhaCompacto-x')) { fecharHud(); return; } if (t.hasAttribute('data-fechar-porta')) { p.aberto = false; fecharHud(); return; } if (t.dataset.k) { const v = KIT._setKey(o, t.dataset.k, !KIT._getKey(o, t.dataset.k)); KIT.beep(v ? 520 : 300, 0.06); setTimeout(render, 30); } });
    render(); KIT._hud.render = render;
  }
  KIT.acoes.push((view) => {
    for (const RT of KIT._rts) for (const R of RT.values()) {
      const rel = R.rel; if (!rel || !rel.dentro || R.viagem) continue; const A = R.andares.get(rel.k); if (!A || A.modo !== 'cheio') continue;
      let best = null, bd = 1.5; (A.paineis || []).forEach((p) => { const d = Math.hypot(rel.p.x - p.frente.x, rel.p.z - p.frente.z); if (d < bd) { bd = d; best = { p }; } }); (A.racks || []).forEach((r) => { const d = Math.hypot(rel.p.x - r.frente.x, rel.p.z - r.frente.z); if (d < bd) { bd = d; best = { r }; } });
      if (!best) continue;
      if (best.r) { const r = best.r, S = estI(R.obj), on = S.rack[r.k] !== false; return { id: 'kitRede-rack', m: null, rotulo: (on ? 'desligar' : 'ligar') + ' o switch do rack (' + (r.k === 0 ? 'térreo — principal' : r.k + 'º andar') + ')', executar: () => { KIT.rack(R.obj.id, r.k, !on); KIT.beep(on ? 300 : 700, 0.08); KIT.toast(on ? '🔌 Switch desligado — ' + (r.k === 0 ? 'o prédio todo' : 'o andar') + ' fica sem rede.' : '🔌 Switch ligado — links sobem.'); } }; }
      const p = best.p; if (!p.aberto) return { id: 'kitRede-porta', m: null, rotulo: 'abrir o painel ' + p.titulo, executar: () => { p.aberto = true; KIT.beep(900, 0.04); } };
      return { id: 'kitRede-disj', m: null, rotulo: 'operar os disjuntores — ' + p.titulo, executar: () => hudPainel(R, A, p) };
    }
    return null;
  });
  function instalarClique(eng) {
    if (!eng || !eng.renderer || eng._kitRedeClique) return; eng._kitRedeClique = true; const T = eng.THREE, rc = new T.Raycaster(), v2 = new T.Vector2();
    eng.renderer.domElement.addEventListener('click', (ev) => {
      const alvos = []; for (const RT of KIT._rts) for (const R of RT.values()) { if (R.eng !== eng || !R.rel || !R.rel.dentro) continue; const A = R.andares.get(R.rel.k); if (A && A.clic && A.modo === 'cheio') A.clic.forEach((m) => alvos.push(m)); }
      if (!alvos.length || !eng.camera3) return; const el = eng.renderer.domElement, r = el.getBoundingClientRect();
      if (document.pointerLockElement) v2.set(0, 0); else v2.set(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1);
      rc.setFromCamera(v2, eng.camera3); rc.far = 3.5; const hit = rc.intersectObjects(alvos, false)[0]; if (!hit) return; const u = hit.object.userData.kitRede; if (!u) return;
      const R = KIT.rtDe((KIT._rts.flatMap((RT) => [...RT.values()]).find((q) => q.andares && [...q.andares.values()].some((A) => A.paineis && A.paineis.indexOf(u.p) >= 0)) || {}).id); if (!R) return;
      if (u.porta) { u.p.aberto = !u.p.aberto; KIT.beep(900, 0.04); } else if (u.a && u.p.aberto) { const v = KIT._setKey(R.obj, u.a.key, !KIT._getKey(R.obj, u.a.key)); KIT.beep(v ? 520 : 300, 0.06); if (KIT._hud && KIT._hud.render) setTimeout(KIT._hud.render, 30); }
    });
  }
  /** seção de infraestrutura para o painel de propriedades dos prédios */
  KIT.htmlInfra = function (obj) {
    const d = KIT.instalacoesDe(obj.id) || KIT.instalacoesDe(obj); if (!d) return ''; const n = (v, c) => (+v).toLocaleString('pt-BR', { maximumFractionDigits: c == null ? 2 : c });
    const ag = d.agua, es = d.esgoto, deslig = d.andares.reduce((a, A) => a + SUBS.reduce((b, s) => b + (A.subs[s.id].geral ? 0 : 1) + A.subs[s.id].circuitos.filter((c) => !c.ligado).length, 0), 0);
    return '<div style="font-size:11px;opacity:.9;margin-top:6px;line-height:1.5;border-top:1px solid rgba(148,163,184,.25);padding-top:4px"><b>Ligações com a cidade</b><br>⚡ Energia: ' + (d.energia ? '🟢 rede da cidade (' + KIT.esc(d.tensao) + ')' : '🔴 sem energia (apagão/fora do raio da subestação)') + (deslig ? ' · ' + deslig + ' disjuntor(es) desligado(s)' : '') + '<br>'
      + '🚰 Água: ' + (ag ? (ag.ok ? '🟢 ' : '🔴 ') + KIT.esc(ag.via) + (ag.pressao != null ? ' · ' + n(ag.pressao, 1) + ' mca' : '') + (ag.consumo ? ' · consumo médio ' + n(ag.consumo.media) + ' L/s (máx. ' + n(ag.consumo.maxHora) + ' L/s)' : '') : '—') + '<br>'
      + '🚽 Esgoto: ' + (es ? '🟢 ramal DN ' + es.dn + (es.retencao ? ' com caixa de retenção' : '') + ' → PV ' + es.pvJusante + ' → ETE (' + n(es.distETE, 0) + ' m) · ' + n(es.q) + ' L/s' : 'sem ETE/rede no mapa (ou longe da rua)') + '<br>'
      + '🌐 Internet: ' + (d.internet.ok ? '🟢 ' : '🔴 ') + KIT.esc(d.internet.via) + '</div>';
  };
  window.Kit = KIT;

  /* ═══════════════════════════════════════════ PRÉDIO DE ESTACIONAMENTO ═══════════════════════════════════════════ */
  const TIPO = 'estacionamento-predio', PE = 3.0, LAJE = 0.25, RZ = 10;
  const CORES_ANDAR = [['#64748b', 'Térreo'], ['#2563eb', 'Azul'], ['#16a34a', 'Verde'], ['#f59e0b', 'Amarelo'], ['#dc2626', 'Vermelho'], ['#7c3aed', 'Roxo'], ['#0891b2', 'Ciano'], ['#db2777', 'Rosa'], ['#65a30d', 'Lima'], ['#ea580c', 'Laranja'], ['#0f766e', 'Turquesa']];
  const CORES_CARRO = [0xe5e7eb, 0x111827, 0x9ca3af, 0x7f1d1d, 0x1e3a8a, 0xd1d5db, 0x14532d, 0xb45309, 0xf8fafc, 0x334155, 0xdc2626, 0x0e7490];
  function cfgDe(o) {
    const m0 = { p4: { andares: 4 }, p6: { andares: 6 }, p3h: { andares: 3, rampa: 'helicoidal' }, p8: { andares: 8 } }[o && o.modelo] || {};
    const c = Object.assign({ andares: 4, rampa: 'reta', nome: 'ESTACIONAMENTO', ocupacao: 0.55, preco: 12 }, m0, (o && o.estac) || {});
    c.andares = Math.round(cl(+c.andares || 4, 2, 10)); c.N = c.andares; c.PE = PE; c.H = c.N * PE;
    c.W = cl(+(o && o.largura) || 56, 40, 90); c.D = cl(+(o && o.profundidade) || 38, 34, 50);
    if (c.rampa !== 'helicoidal') c.rampa = 'reta'; c.ocupacao = Number.isFinite(+c.ocupacao) ? cl(+c.ocupacao, 0, 1) : 0.55;
    return c;
  }
  const lvl = (k) => (k === 0 ? 0.02 : k * PE);
  const _pl = new Map();
  function plano(c) {
    const chave = [c.W, c.D, c.N, c.rampa].join('|'); if (_pl.has(chave)) return _pl.get(chave);
    const W = c.W, D = c.D, N = c.N, xa = -W / 2, xb = W / 2, zA = -D / 2 + 0.5, zB = D / 2 - 0.5, xc0 = xb - 6.4;
    const P = { W, D, N, xa, xb, zA, zB, xc0, faixas: null, helice: null, rampas: [], furos: {}, vagas: [], pilares: [] };
    if (c.rampa === 'reta') { P.faixas = [{ x0: xa + 0.4, x1: xa + 3.9 }, { x0: xa + 3.9, x1: xa + 7.4 }]; P.xP0 = xa + 7.4; for (let k = 0; k < N; k++) { const f = P.faixas[k % 2]; P.rampas.push({ k, x0: f.x0, x1: f.x1, z0: -RZ, z1: RZ, y0: lvl(k), y1: lvl(k + 1), sobe: k % 2 === 0 ? -1 : 1 }); } P.pistas = [xa + 2.15, xa + 5.65]; }
    else { const Ro = 8.6, Ri = 4.2; P.helice = { cx: xa + Ro + 0.4, cz: 0, Ro, Ri }; P.xP0 = xa + 2 * Ro + 0.8; P.pistas = [P.xP0 + 2.2, P.xP0 + 5.8]; }
    P.xP1 = xc0;
    /* núcleo (escada em U, elevador, sanitários, sala técnica) */
    P.esc = { land: [xc0 + 0.6, xc0 + 1.9], voo: [xc0 + 1.9, xc0 + 4.7], meio: [xc0 + 4.7, xc0 + 6.05], z0: -9.05, z1: -6.15, b1: [-9.05, -7.65], b2: [-7.55, -6.15] };
    P.elev = { n: 'E1', x: xc0 + 4.775, z: -4.775, w: 2.45, d: 2.45, porta: { x: xc0 + 3.5, z: -4.775, nx: -1, nz: 0 } };
    P.wc = [{ id: 'wcm', nome: 'Sanitário masculino', z0: -2.3, z1: 2.6, porta: -1.5 }, { id: 'wcf', nome: 'Sanitário feminino', z0: 2.6, z1: 7.5, porta: 3.4 }, { id: 'tec', nome: 'Sala técnica', z0: 7.5, z1: 10.2, porta: 8.3 }];
    const xW = xc0 + 0.55, xE = xb - 0.3;
    P.paredesNucleo = [
      { s: [xW, -9.05, xW, -6.15] }, { s: [xW, -2.3, xW, 15.4], vaos: P.wc.map((w) => ({ c: w.porta, w: 0.9 })).concat([{ c: 11.4, w: 0.9 }, { c: 13.1, w: 0.9 }]) },
      { s: [xW, -9.05, xE, -9.05] }, { s: [xW, -6.15, xE, -6.15], vaos: [{ c: xc0 + 1.25, w: 1.0 }] },
      { s: [xc0 + 3.5, -6.15, xc0 + 3.5, -3.5], vaos: [{ c: -4.775, w: 1.1 }] }, { s: [xc0 + 3.5, -3.5, xE, -3.5] },
      { s: [xW, -2.3, xE, -2.3] }, { s: [xW, 2.6, xE, 2.6] }, { s: [xW, 7.5, xE, 7.5] }, { s: [xW, 10.2, xE, 10.2] }, { s: [xW, 12.6, xE, 12.6] }, { s: [xW, 15.4, xE, 15.4] }, { s: [xE, -9.05, xE, 15.4] },
    ];
    /* [248ª] sala dos disjuntores (z 10,2–12,6) e sala de telecom com o poço de calha (z 12,6–15,4), portas para o corredor */
    P.salas = { xW, xE, disj: { z0: 10.2, z1: 12.6, porta: 11.4 }, tel: { z0: 12.6, z1: 15.4, porta: 13.1 } };
    P.furoEsc = { x0: P.esc.voo[0], x1: P.esc.meio[1], z0: P.esc.z0, z1: P.esc.z1 }; P.furoElev = { x0: xc0 + 3.6, x1: xc0 + 5.95, z0: -5.95, z1: -3.6 };
    for (let L = 1; L <= N; L++) { const f = [P.furoEsc]; if (L < N || true) f.push(P.furoElev); if (P.faixas) { const q = P.faixas[(L - 1) % 2]; f.push({ x0: q.x0, x1: q.x1, z0: -RZ, z1: RZ }); } P.furos[L] = f; }
    P.laje = P.helice ? { x0: P.xP0 - 0.4, x1: xb - 0.05, z0: -D / 2 + 0.05, z1: D / 2 - 0.05 } : { x0: xa + 0.05, x1: xb - 0.05, z0: -D / 2 + 0.05, z1: D / 2 - 0.05 };
    /* malha de pilares e vagas: vãos de 8 m (3 vagas de 2,5 m) entre xP0 e o núcleo */
    const util = P.xP1 - P.xP0 - 0.6, nS = Math.max(1, Math.floor(util / 8)), off = (util - nS * 8) / 2, pxs = []; for (let i = 0; i <= nS; i++) pxs.push(P.xP0 + 0.3 + off + i * 8);
    P.pxs = pxs; P.corr = zB - 10;   /* largura de cada corredor */
    P.filas = [{ z0: zB - 5, z1: zB, rot: 0 }, { z0: 0, z1: 5, rot: Math.PI }, { z0: -5, z1: 0, rot: 0 }, { z0: zA, z1: zA + 5, rot: Math.PI }];
    const zPil = [zA + 0.3, zA + 4.75, -4.75, 4.75, zB - 4.75, zB - 0.3];
    pxs.forEach((x) => zPil.forEach((z) => P.pilares.push([x, z])));
    if (P.faixas) [xa + 0.3].forEach((x) => [zA + 0.3, zA + 4.75, zB - 4.75, zB - 0.3, -RZ - 0.3, RZ + 0.3].forEach((z) => P.pilares.push([x, z])));
    [zA + 0.3, zB - 0.3].forEach((z) => P.pilares.push([xb - 0.3, z]));
    let n = 0; P.filas.forEach((f, fi) => { for (let i = 0; i < pxs.length - 1; i++) for (let j = 0; j < 3; j++) { const x = pxs[i] + 0.25 + 1.25 + j * 2.5; P.vagas.push({ x, z: (f.z0 + f.z1) / 2, rot: f.rot, fila: fi, pne: fi === 2 && i === pxs.length - 2 && j > 0, n: n++ }); } });
    P.colunasZ = zPil;
    _pl.set(chave, P); return P;
  }
  /** vagas do andar k (no térreo, as pistas de entrada da versão helicoidal tiram vagas da fila da frente) */
  function vagasAndar(cf, k) { const P = plano(cf); if (k === 0 && P.helice) return P.vagas.filter((v) => !(v.fila === 0 && v.x < P.xP0 + 8.2)); return P.vagas; }
  const ocupadaCenario = (cf, k, v, seed) => KIT.hash(k + 1, v.n + 7, seed) < cf.ocupacao * (v.pne ? 0.5 : 1);

  /* ─────────── geometrias especiais ─────────── */
  /** cunha da rampa reta: ExtrudeGeometry de um perfil (comprimento × altura) extrudado na largura da faixa */
  function geoRampa(T, r) {
    const L = r.z1 - r.z0, dy = r.y1 - r.y0, sh = new T.Shape();
    /* perfil no plano (a = z local, b = y): topo de (z0, y0 ou y1) a (z1, …), espessura LAJE por baixo */
    const yA = r.sobe < 0 ? r.y1 : r.y0, yB = r.sobe < 0 ? r.y0 : r.y1;   /* altura em z0 e em z1 */
    sh.moveTo(r.z0, yA); sh.lineTo(r.z1, yB); sh.lineTo(r.z1, yB - LAJE); sh.lineTo(r.z0, yA - LAJE); sh.closePath();
    const g = new T.ExtrudeGeometry(sh, { depth: r.x1 - r.x0 - 0.02, bevelEnabled: false }); g.translate(0, 0, -(r.x1 - r.x0 - 0.02) / 2); g.rotateY(-Math.PI / 2); void L; void dy;
    return g;   /* (a, b, Z) → (−Z, b, a): a vira z local; Z vira x (centrado) */
  }
  /** helicoide: faixa anelar que sobe PE por volta (topo, fundo e bordas), voltas = N */
  function geoHelice(T, h, voltas, y0, seg) {
    const n = Math.round(seg * voltas), pos = [], q = (a, b, c, d) => { pos.push(...a, ...b, ...c, ...a, ...c, ...d); };
    const P = (r, th, y) => [h.cx + r * Math.cos(th), y, h.cz + r * Math.sin(th)];
    for (let i = 0; i < n; i++) {
      const ta = i / seg * TAU, tb = (i + 1) / seg * TAU, ya = y0 + i / seg * PE, yb = y0 + (i + 1) / seg * PE;
      const ia = P(h.Ri, ta, ya), oa = P(h.Ro, ta, ya), ib = P(h.Ri, tb, yb), ob = P(h.Ro, tb, yb);
      const iA = P(h.Ri, ta, ya - LAJE), oA = P(h.Ro, ta, ya - LAJE), iB = P(h.Ri, tb, yb - LAJE), oB = P(h.Ro, tb, yb - LAJE);
      q(ia, ib, ob, oa); q(iA, oA, oB, iB); q(oa, ob, oB, oA); q(ia, iA, iB, ib);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const uv = new Float32Array(pos.length / 3 * 2); for (let i = 0; i < pos.length / 3; i++) { uv[i * 2] = pos[i * 3] * 0.25; uv[i * 2 + 1] = pos[i * 3 + 2] * 0.25; } g.setAttribute('uv', new T.BufferAttribute(uv, 2));
    return g;
  }
  /** parapeito da helicoide (fita vertical seguindo a subida), com aberturas nas ligações com as lajes */
  function geoFitaHelice(T, h, r, voltas, y0, seg, alt, aberturas) {
    const n = Math.round(seg * voltas), pos = []; const P = (th, y) => [h.cx + r * Math.cos(th), y, h.cz + r * Math.sin(th)];
    for (let i = 0; i < n; i++) {
      const ta = i / seg * TAU, tb = (i + 1) / seg * TAU, tm = ((ta + tb) / 2) % TAU; if (aberturas && (tm < aberturas || tm > TAU - aberturas)) continue;
      const ya = y0 + i / seg * PE, yb = y0 + (i + 1) / seg * PE, a0 = P(ta, ya), b0 = P(tb, yb), a1 = P(ta, ya + alt), b1 = P(tb, yb + alt);
      pos.push(...a0, ...b0, ...b1, ...a0, ...b1, ...a1);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(pos.length / 3 * 2), 2)); return g;
  }
  /* texturas */
  const texSeta = (T) => KIT.tex(T, 'seta', 128, 256, (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#fff'; g.beginPath(); g.moveTo(w / 2, 8); g.lineTo(w - 10, h * 0.38); g.lineTo(w * 0.66, h * 0.38); g.lineTo(w * 0.66, h - 8); g.lineTo(w * 0.34, h - 8); g.lineTo(w * 0.34, h * 0.38); g.lineTo(10, h * 0.38); g.closePath(); g.fill(); });
  const texPNE = (T) => KIT.tex(T, 'pne', 128, 256, (g, w, h) => { g.fillStyle = '#1d4ed8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#fff'; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#fff'; g.beginPath(); g.arc(w * 0.52, h * 0.33, 9, 0, TAU); g.fill(); g.lineWidth = 8; g.beginPath(); g.moveTo(w * 0.5, h * 0.38); g.lineTo(w * 0.48, h * 0.52); g.lineTo(w * 0.66, h * 0.52); g.lineTo(w * 0.72, h * 0.64); g.stroke(); g.beginPath(); g.arc(w * 0.45, h * 0.6, 20, 0.2, TAU - 0.9); g.stroke(); });
  const texZebra = (T) => KIT.tex(T, 'zebra', 128, 128, (g, w, h) => { g.fillStyle = '#facc15'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; for (let i = -4; i < 8; i++) { g.beginPath(); g.moveTo(i * 32, h); g.lineTo(i * 32 + 16, h); g.lineTo(i * 32 + 16 + h, 0); g.lineTo(i * 32 + h, 0); g.closePath(); g.fill(); } });
  const texConcreto = (T) => KIT.tex(T, 'concreto', 256, 256, (g, w, h) => { g.fillStyle = '#9b9a95'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { const k = Math.random() * 30 - 15; g.fillStyle = 'rgba(' + (150 + k | 0) + ',' + (149 + k | 0) + ',' + (144 + k | 0) + ',0.5)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); } g.strokeStyle = 'rgba(60,60,60,0.35)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h); });
  const texRalo = (T) => KIT.tex(T, 'ralo', 64, 64, (g, w, h) => { g.fillStyle = '#9ca3af'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; for (let i = 0; i < 6; i++) g.fillRect(8, 8 + i * 8.5, w - 16, 4); });
  const texAzulejo = (T) => KIT.tex(T, 'azulejo', 128, 128, (g, w, h) => { g.fillStyle = '#e5e7eb'; g.fillRect(0, 0, w, h); g.strokeStyle = '#9ca3af'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, h); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(w, i * 32); g.stroke(); } });
  function placa(K, chave, linhas, fundo, cor, w, h) {
    return K.textura('estacionamentoPredio_pl_' + chave, (g, W, H) => { g.fillStyle = fundo; g.fillRect(0, 0, W, H); g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 4; g.strokeRect(5, 5, W - 10, H - 10); g.fillStyle = cor; g.textAlign = 'center'; g.textBaseline = 'middle'; linhas.forEach((t, i) => { g.font = 'bold ' + Math.round(H / (linhas.length + 0.6) * 0.72) + 'px system-ui,Arial'; g.fillText(t, W / 2, H * (i + 0.8) / (linhas.length + 0.6)); }); }, w || 512, h || 128, { emissive: 0x222222 });
  }

  /* ─────────── EXTERIOR ─────────── */
  function construir(P, c) {
    const { T, K, obj, engine } = c, cf = cfgDe(obj), PL = plano(cf), W = cf.W, D = cf.D, N = cf.N, H = cf.H;
    const conc = engine ? KIT.mat(engine, 'estacionamentoPredio_conc', (T3) => new T3.MeshStandardMaterial({ map: texConcreto(T3), roughness: 0.9, metalness: 0 })) : K.pintado(0x9b9a95);
    const concEsc = K.pintado(0x8a8983), metal = K.metal(0x9aa3ad, 0.35), galv = K.metal(0xb8bec5, 0.4), amarelo = K.pintado(0xfacc15), brise = K.metal(0x5b6470, 0.4);
    /* laje do térreo e calçada */
    P.caixa(W, 0.12, D, 0, -0.04, 0, conc); P.caixa(W + 2, 0.1, 7, 0, -0.03, D / 2 + 3.5, K.pintado(0x8f8e88));
    /* lajes (furos das rampas, escada e poço) e vigas de borda */
    for (let L = 1; L <= N; L++) {
      const y = L * PE; KIT.retMenos(PL.laje, PL.furos[L]).forEach((r) => P.caixa(r.x1 - r.x0, LAJE, r.z1 - r.z0, (r.x0 + r.x1) / 2, y - LAJE / 2, (r.z0 + r.z1) / 2, conc));
      const q = PL.laje, wq = q.x1 - q.x0, cx = (q.x0 + q.x1) / 2;
      [[wq, 0.45, 0.2, cx, q.z1 - 0.1], [wq, 0.45, 0.2, cx, q.z0 + 0.1]].forEach(([w, h, d, x, z]) => P.caixa(w, h, d, x, y - LAJE - h / 2, z, concEsc));   /* [378ª] encostam embaixo da laje: subiam 2 cm e as faces de fora ficavam no mesmo plano (z-fighting) */
      [q.x0 + 0.1, q.x1 - 0.1].forEach((x) => P.caixa(0.2, 0.45, D - 0.1, x, y - LAJE - 0.225, 0, concEsc));
    }
    /* pilares (contínuos do chão à cobertura) */
    PL.pilares.forEach(([x, z]) => P.caixa(0.5, H, 0.5, x, H / 2, z, conc));
    /* parapeitos dos andares (concreto 0,8 m + 2 tubos) — terraço: parapeito metálico (montantes, 3 tubos, tela) */
    const q = PL.laje, borda = [[q.x0, q.z1, q.x1, q.z1], [q.x0, q.z0, q.x1, q.z0], [q.x1, q.z0, q.x1, q.z1], [q.x0, q.z0, q.x0, q.z1]];
    const vaoHel = PL.helice ? [{ c: 0, w: 5.2 }] : [];
    for (let L = 1; L <= N; L++) {
      const y = L * PE, terraco = L === N;
      borda.forEach((s, i) => {
        const porX = i < 2, vaos = !porX && i === 3 ? vaoHel : [], a = porX ? s[0] : s[1], b = porX ? s[2] : s[3], fixo = porX ? s[1] : s[0], dentro = porX ? (s[1] > 0 ? -0.08 : 0.08) : (s[0] > 0 ? -0.08 : 0.08);
        KIT.trechos(a, b, vaos).forEach(([u0, u1]) => {
          const m = (u0 + u1) / 2, l = u1 - u0, X = porX ? m : fixo + dentro, Z = porX ? fixo + dentro : m, w = porX ? l : 0.16, d = porX ? 0.16 : l;
          if (!terraco) { P.caixa(w, 0.8, d, X, y + 0.4, Z, conc); [0.95, 1.1].forEach((hh) => P.cil(0.03, 0.03, l, X, y + hh, Z, metal, { seg: 8, rz: porX ? Math.PI / 2 : 0, rx: porX ? 0 : Math.PI / 2 })); for (let t = u0; t <= u1 + 0.01; t += 2) P.caixa(0.05, 0.35, 0.05, porX ? t : X, y + 0.95, porX ? Z : t, metal); }
          else { P.caixa(w, 0.25, d, X, y + 0.125, Z, conc); [0.55, 0.85, 1.12].forEach((hh) => P.cil(0.03, 0.03, l, X, y + hh, Z, galv, { seg: 8, rz: porX ? Math.PI / 2 : 0, rx: porX ? 0 : Math.PI / 2 })); for (let t = u0; t <= u1 + 0.01; t += 1.5) P.caixa(0.06, 0.9, 0.06, porX ? t : X, y + 0.7, porX ? Z : t, galv); P.caixa(porX ? l : 0.004, 0.8, porX ? 0.004 : l, X, y + 0.68, Z, K.metal(0x9ca3af, 0.5), { semArred: true }); }   /* [378ª] "faces invisíveis": a chapa do parapeito era um plano de um lado só (sumia em dois dos quatro lados do prédio) */
        });
      });
    }
    /* brises verticais de alumínio nas fachadas da frente e dos fundos (do 1º andar ao terraço) */
    for (let x = q.x0 + 1; x < q.x1 - 0.5; x += 1.2) [q.z1 + 0.25, q.z0 - 0.25].forEach((z) => P.caixa(0.08, H - PE + 0.4, 0.42, x, PE + (H - PE) / 2 - 0.6, z, brise));
    /* rampas */
    if (PL.faixas) {
      PL.rampas.forEach((r) => {
        P.add(geoRampa(T, r), conc, (r.x0 + r.x1) / 2, 0, 0, {});
        const yA = r.sobe < 0 ? r.y1 : r.y0, yB = r.sobe < 0 ? r.y0 : r.y1, inc = Math.atan2(yB - yA, r.z1 - r.z0);
        [r.x0 + 0.1, r.x1 - 0.1].forEach((x) => { P.caixa(0.15, 0.15, Math.hypot(r.z1 - r.z0, yB - yA), x, (yA + yB) / 2 + 0.075, 0, amarelo, { rx: -inc }); });
        if (r.x0 < PL.xa + 1) P.tubo([[r.x0 + 0.08, yA + 1.0, r.z0], [r.x0 + 0.08, yB + 1.0, r.z1]], 0.035, metal, { seg: 8 });
      });
      [PL.faixas[0].x1, PL.faixas[1].x1].forEach((x) => P.caixa(0.2, H + 1.1, 2 * RZ, x, (H + 1.1) / 2, 0, conc));   /* paredes divisórias das faixas de rampa */
    } else {
      const h = PL.helice; P.add(geoHelice(T, h, N, 0.02, 48), conc, 0, 0, 0, {}); P.cil(h.Ri - 0.05, h.Ri - 0.05, H + 1.2, h.cx, (H + 1.2) / 2, h.cz, conc, { seg: 28 });
      P.add(geoFitaHelice(T, h, h.Ro, N, 0.02, 48, 1.05, 0.33), engine ? KIT.mat(engine, 'estacionamentoPredio_fita', (T3) => new T3.MeshStandardMaterial({ color: 0xa3a29c, roughness: 0.85, side: T3.DoubleSide })) : K.pintado(0xa3a29c), 0, 0, 0, {});
      for (let a = 0; a < 16; a++) { const th = a / 16 * TAU; if (th < 0.33 || th > TAU - 0.33) continue; P.caixa(0.45, H + 1.0, 0.45, h.cx + (h.Ro + 0.3) * Math.cos(th), (H + 1.0) / 2, h.cz + (h.Ro + 0.3) * Math.sin(th), conc); }
    }
    /* núcleo: paredes por andar (com os vãos das portas) + casa de máquinas/escada no terraço */
    for (let k = 0; k < N; k++) { const y = lvl(k), h = (k + 1) * PE - LAJE - y; PL.paredesNucleo.forEach((p) => KIT.parede(P, p.s, y, h, 0.15, K.pintado(0xd6d3cd), p.vaos, 2.15)); }
    { const x0 = PL.xc0 + 0.55, x1 = PL.xb - 0.3, z0 = -9.05, z1 = -3.5; [[x0, z0, x1, z0], [x0, z0, x0, z1], [x1, z0, x1, z1]].forEach((s) => KIT.parede(P, s, H, 3.0, 0.15, K.pintado(0xd6d3cd))); KIT.parede(P, [x0, z1, x1, z1], H, 3.0, 0.15, K.pintado(0xd6d3cd), [{ c: PL.xc0 + 1.25, w: 1.0 }], 2.15); P.caixa(x1 - x0 + 0.4, 0.2, z1 - z0 + 0.4, (x0 + x1) / 2, H + 3.1, (z0 + z1) / 2, concEsc); P.caixa(1.0, 2.1, 0.04, PL.xc0 + 0.75 + 0.5, H + 1.05, z1 + 0.5, K.pintado(0x7f1d1d), { ry: Math.PI / 2.3 }); P.caixa(0.6, 0.18, 0.02, PL.xc0 + 1.25, H + 2.35, z1 + 0.09, K.emissor(0x16a34a, 1.2)); }
    /* terraço: vagas pintadas, setas e postes de luz */
    { const y = H + 0.012, br = KIT.tinta(engine || { THREE: T }, 0xf8fafc), am = KIT.tinta(engine || { THREE: T }, 0xfacc15);
      marcasPiso(P, T, K, engine, cf, PL, N, y, br, am, true);
      PL.pxs.forEach((x, i) => { if (i % 2) return; [PL.colunasZ[1] + 0.3, PL.colunasZ[4] - 0.3].forEach((z) => { P.cil(0.07, 0.1, 8, x, H + 4, z, galv, { seg: 10 }); P.caixa(0.9, 0.12, 0.35, x, H + 8, z, galv); P.caixa(0.8, 0.03, 0.28, x, H + 7.93, z, K.emissor(0xfff7e0, 1.5)); }); }); }
    /* ENTRADA: marquise, cancelas, totem, guarita, painel de vagas e limite de altura */
    const pE = PL.pistas[0], pS = PL.pistas[1], xm = (pE + pS) / 2, zG = D / 2 + 2.6;
    P.caixa(10.5, 0.3, 6, xm, 4.2, D / 2 + 2.6, K.pintado(0x1f2937)); [-1, 1].forEach((s) => P.cil(0.12, 0.12, 4.2, xm + s * 5, 2.1, D / 2 + 5.2, metal, { seg: 10 }));
    P.caixa(9.5, 0.7, 0.08, xm, 4.75, D / 2 + 5.6, placa(K, 'nome_' + String(cf.nome).replace(/\W/g, '_'), [String(cf.nome).slice(0, 26) + '  •  P'], '#1e3a8a', '#fff', 1024, 80));
    P.caixa(3.4, 0.35, 0.08, pE, 3.45, D / 2 + 5.55, placa(K, 'altura', ['ALTURA MÁX. 2,10 m'], '#facc15', '#111', 512, 64));
    P.caixa(3.4, 0.4, 0.08, pE, 3.85, D / 2 + 5.55, placa(K, 'entrada', ['➜ ENTRADA'], '#15803d', '#fff', 512, 64)); P.caixa(3.4, 0.4, 0.08, pS, 3.85, D / 2 + 5.55, placa(K, 'saida', ['SAÍDA ➜'], '#b91c1c', '#fff', 512, 64));
    P.caixa(1.3, 0.15, 7, xm, 0.075, zG, amarelo);   /* ilha */
    P.caixa(1.0, 2.3, 1.6, xm, 1.3, zG + 1.2, K.pintado(0xe5e7eb)); P.caixa(1.05, 1.0, 1.65, xm, 1.75, zG + 1.2, K.vidro(0xbfd8e6, 0.35)); P.caixa(1.3, 0.12, 1.9, xm, 2.5, zG + 1.2, K.pintado(0x1f2937));   /* guarita */
    P.caixa(0.36, 1.25, 0.32, xm - 0.45, 0.78, zG - 1.6, K.pintado(0x1e3a8a)); P.caixa(0.22, 0.16, 0.02, xm - 0.62, 1.1, zG - 1.6, K.tela(0x0f172a), { ry: -Math.PI / 2 }); P.caixa(0.06, 0.06, 0.03, xm - 0.62, 0.9, zG - 1.6, K.emissor(0x22c55e, 1.4), { ry: -Math.PI / 2 });   /* totem de ticket */
    P.caixa(0.36, 1.25, 0.32, xm + 0.45, 0.78, zG + 3.0, K.pintado(0x1e3a8a)); P.caixa(0.06, 0.06, 0.03, xm + 0.62, 0.9, zG + 3.0, K.emissor(0xf59e0b, 1.4), { ry: Math.PI / 2 });   /* validador de saída */
    [[pE, -1, 'cancelaE', zG - 1.6], [pS, 1, 'cancelaS', zG + 3.0]].forEach(([xp, s, parte, z]) => {
      const xPost = xm + s * 0.0 - s * 0.1; P.caixa(0.32, 1.05, 0.32, xm - s * 0.0 + (s < 0 ? -0.95 : 0.95), 0.55, z, K.pintado(0xf59e0b));
      P.sub(xm + (s < 0 ? -0.95 : 0.95), 1.0, z, { parte }, (Q) => { const L = Math.abs(xp - xm) + 1.4; for (let i = 0; i < 6; i++) Q.caixa(L / 6, 0.07, 0.05, s * (0.1 + L / 12 + i * L / 6) * 1, 0, 0, i % 2 ? K.pintado(0xdc2626) : K.pintado(0xf8fafc)); Q.caixa(0.06, 0.06, 0.06, s * (L + 0.1), 0, 0, K.emissor(0xef4444, 1.5)); });
      void xPost;
    });
    /* totem "P" na esquina */
    P.caixa(1.4, 6.5, 0.4, W / 2 - 1, 3.25, D / 2 + 5.8, placa(K, 'P', ['P', 'VAGAS'], '#1d4ed8', '#fff', 128, 512));
    /* ESGOTO: tubo de queda na fachada leste, caixa de inspeção e ramal até o PV da rua */
    { const xs = PL.xb + 0.16, zs = 0.2, cinza = K.pintado(0xa1a1aa); P.cil(0.055, 0.055, H - 0.4, xs, (H - 0.4) / 2 + 0.2, zs, cinza, { seg: 10 }); for (let k = 1; k < N; k++) P.cil(0.075, 0.075, 0.06, xs, k * PE - 0.3, zs, cinza, { seg: 10 });
      P.caixa(0.7, 0.06, 0.7, xs + 0.6, 0.03, zs, K.pintado(0x52525b)); P.caixa(0.6, 0.02, 0.6, xs + 0.6, 0.065, zs, K.metal(0x3f3f46, 0.6)); P.cil(0.06, 0.06, 0.6, xs + 0.3, 0.04, zs, cinza, { seg: 8, rz: Math.PI / 2 });
      P.cil(0.5, 0.5, 0.05, xs + 0.6, 0.0, D / 2 + 5.5, K.metal(0x27272a, 0.6), { seg: 20 }); P.caixa(0.1, 0.01, 0.6, xs + 0.6, 0.03, D / 2 + 5.5, K.metal(0x52525b, 0.5)); }
    /* [248ª] entrada de energia (medição da concessionária) e caixa do hidrômetro na calçada */
    { const xm2 = W / 2 - 3.5; P.caixa(0.9, 1.3, 0.3, xm2 - 1.4, 0.75, D / 2 + 0.25, K.pintado(0x9ca3af)); P.caixa(0.7, 0.2, 0.02, xm2 - 1.4, 1.2, D / 2 + 0.41, placa(K, 'medicao', ['MEDIÇÃO', '380/220 V'], '#facc15', '#111', 256, 96)); P.caixa(0.5, 0.06, 0.35, xm2, 0.03, D / 2 + 1.2, K.pintado(0x1d4ed8)); }
    /* nome na fachada (alto) */
    P.caixa(14, 1.6, 0.1, (q.x0 + q.x1) / 2, H - 1.2, q.z1 + 0.5, placa(K, 'fach_' + String(cf.nome).replace(/\W/g, '_'), [String(cf.nome).slice(0, 26)], '#0f172a', '#facc15', 1024, 120));
  }
  /** demarcação das vagas (faixas brancas), PNE, batentes e setas — terraço (exterior) ou andar (interior) */
  function marcasPiso(P, T, K, eng, cf, PL, k, y, br, am, terraco) {
    const vs = vagasAndar(cf, k), seta = eng ? KIT.tinta(eng, 0xf8fafc, texSeta(T)) : br, pne = eng ? KIT.tinta(eng, 0xffffff, texPNE(T)) : br;
    PL.filas.forEach((f, fi) => { const zc = (f.z0 + f.z1) / 2; for (let i = 0; i < PL.pxs.length - 1; i++) for (let j = 0; j <= 3; j++) { const x = PL.pxs[i] + 0.25 + j * 2.5; if (k === 0 && PL.helice && fi === 0 && x < PL.xP0 + 8.2) continue; P.add(new T.PlaneGeometry(0.12, 4.9), br, x, y, zc, { rx: -Math.PI / 2 }); } });
    vs.forEach((v) => { if (v.pne) P.add(new T.PlaneGeometry(2.3, 4.8), pne, v.x, y + 0.002, v.z, { rx: -Math.PI / 2, rz: v.rot }); const zb = v.z + (v.rot ? 1 : -1) * 1.85; if (!terraco) P.caixa(1.5, 0.12, 0.16, v.x, y + 0.06, zb, am); });
    /* setas de sentido nos corredores (mão única em anel: frente → +x, fundos → −x) */
    const zc1 = 5 + PL.corr / 2, zc2 = -5 - PL.corr / 2;
    for (let x = PL.xP0 + 4; x < PL.xP1 - 3; x += 9) { P.add(new T.PlaneGeometry(1.1, 2.6), seta, x, y + 0.003, zc1, { rx: -Math.PI / 2, rz: -Math.PI / 2 }); P.add(new T.PlaneGeometry(1.1, 2.6), seta, x + 4.5, y + 0.003, zc2, { rx: -Math.PI / 2, rz: Math.PI / 2 }); }
    [zc1, zc2].forEach((z) => P.add(new T.PlaneGeometry(PL.xP1 - PL.xP0 - 1, 0.1), am, (PL.xP0 + PL.xP1) / 2, y, z + (z > 0 ? 1 : -1) * (PL.corr / 2 - 0.4), { rx: -Math.PI / 2 }));
  }

  /* ─────────── INTERIOR: um andar ─────────── */
  const _geos = new WeakMap();
  function geos(T) {
    let r = _geos.get(T); if (r) return r;
    const corpo = KIT.geo(T, (P, m) => { P.caixa(1.78, 0.62, 4.25, 0, 0.55, 0, m); P.caixa(1.7, 0.18, 1.0, 0, 0.92, 1.55, m); P.caixa(1.62, 0.12, 0.7, 0, 1.42, -0.55, m); P.caixa(0.06, 0.45, 0.06, 0.78, 1.1, 0.6, m); P.caixa(0.06, 0.45, 0.06, -0.78, 1.1, 0.6, m); P.caixa(0.06, 0.45, 0.06, 0.78, 1.1, -1.7, m); P.caixa(0.06, 0.45, 0.06, -0.78, 1.1, -1.7, m); });
    const escuro = KIT.geo(T, (P, m) => { P.caixa(1.6, 0.44, 2.4, 0, 1.12, -0.5, m); [[0.8, 1.35], [-0.8, 1.35], [0.8, -1.35], [-0.8, -1.35]].forEach(([x, z]) => P.cil(0.33, 0.33, 0.24, x, 0.33, z, m, { seg: 14, rz: Math.PI / 2 })); P.caixa(1.5, 0.12, 0.05, 0, 0.6, 2.13, m); });
    const farol = KIT.geo(T, (P, m) => { [-0.6, 0.6].forEach((x) => P.caixa(0.36, 0.1, 0.03, x, 0.78, 2.12, m)); });
    const lum = KIT.geo(T, (P, m) => { P.caixa(1.3, 0.06, 0.16, 0, 0, 0, m); P.caixa(0.02, 0.35, 0.02, -0.5, 0.2, 0, m); P.caixa(0.02, 0.35, 0.02, 0.5, 0.2, 0, m); });
    r = { corpo, escuro, farol, lum }; _geos.set(T, r); return r;
  }
  function andar(R, k) {
    const T = R.T, eng = R.eng, K = OD.kit(eng, false), M = KIT.M(eng), cf = R.cf, PL = plano(cf), N = cf.N, y = lvl(k), terraco = k === N, yT = (k + 1) * PE - LAJE;
    const g = new T.Group(); g.name = 'estacionamentoPredio:andar:' + k; const baseG = new T.Group(), detW = new T.Group(), detG = new T.Group(); g.add(baseG); g.add(detW); detW.add(detG);
    const Pb = new OD.Pecas(T, K), Pd = new OD.Pecas(T, K), br = KIT.tinta(eng, 0xf8fafc), am = KIT.tinta(eng, 0xfacc15), G = geos(T);
    const corA = CORES_ANDAR[Math.min(k, CORES_ANDAR.length - 1)], disp = [], portasElev = {}, inst = { cargas: [], vent: [] }, LZ = KIT.grupoLuz(R), A = { disp };
    if (!terraco) marcasPiso(Pb, T, K, eng, cf, PL, k, y + 0.012, br, am, false);
    /* carros de cenário (InstancedMesh com cor por instância) */
    const vs = vagasAndar(cf, k), ocup = vs.filter((v) => ocupadaCenario(cf, k, v, R.seed)), posC = ocup.map((v) => [v.x, y + 0.01, v.z + (v.rot ? -0.15 : 0.15), v.rot]), cores = ocup.map((v) => CORES_CARRO[Math.floor(KIT.hash(v.n, k, 3) * CORES_CARRO.length)]);
    const imC = KIT.instanciar(T, G.corpo, KIT.mat(eng, 'estacionamentoPredio_carro', (T3) => new T3.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0.55 })), posC, 'estacionamentoPredio:carros', cores);
    const imE = KIT.instanciar(T, G.escuro, KIT.mat(eng, 'estacionamentoPredio_carroEsc', (T3) => new T3.MeshStandardMaterial({ color: 0x14181d, roughness: 0.25, metalness: 0.3 })), posC, 'estacionamentoPredio:carrosVidros');
    [imC, imE].forEach((im) => im && baseG.add(im));
    if (!terraco) {
      /* forro: face inferior da laje clara (a laje de cima faz sombra no interior) */
      KIT.retMenos(PL.laje, PL.furos[k + 1] || []).forEach((r) => Pb.add(new T.PlaneGeometry(r.x1 - r.x0, r.z1 - r.z0), KIT.mat(eng, 'estacionamentoPredio_teto', (T3) => new T3.MeshStandardMaterial({ color: 0xc9c7c0, emissive: 0x3a3936, roughness: 0.95 })), (r.x0 + r.x1) / 2, yT - 0.005, (r.z0 + r.z1) / 2, { rx: Math.PI / 2 }));
      /* luminárias LED industriais (InstancedMesh) sobre corredores e filas */
      /* [248ª] luminárias por circuito: corredores × vagas (cada InstancedMesh é uma carga do quadro de iluminação do andar) */
      [['Corredores', [5 + PL.corr / 2, -5 - PL.corr / 2]], ['Vagas', [PL.zB - 2.5, PL.zA + 2.5, 0]]].forEach(([circ, zs]) => { const lp = []; zs.forEach((z) => { for (let x = PL.xa + 2; x < PL.xP1 - 0.5; x += 4) lp.push([x, yT - 0.42, z, 0]); }); const imL = KIT.instanciar(T, G.lum, K.emissor(0xf1f5f9, 1.35), lp, 'estacionamentoPredio:luminarias:' + circ); if (imL) { baseG.add(imL); inst.cargas.push([circ, imL]); } });
      /* ventiladores de jato (exaustão mecânica — circuito do quadro de ar-condicionado/ventilação) */
      [[PL.xP0 + 8, 5 + PL.corr / 2 + 1.3], [(PL.xP0 + PL.xP1) / 2 + 4, 5 + PL.corr / 2 + 1.3], [PL.xP0 + 12, -5 - PL.corr / 2 - 1.3], [(PL.xP0 + PL.xP1) / 2 + 8, -5 - PL.corr / 2 - 1.3]].forEach(([x, z], i) => inst.vent.push([x, yT - 0.5, z, i < 2 ? Math.PI / 2 : -Math.PI / 2]));
      /* sprinklers (tubo vermelho) e domos de CFTV */
      [5 + PL.corr / 2 - 1.2, -5 - PL.corr / 2 + 1.2].forEach((z) => { Pd.caixa(PL.xP1 - PL.xa - 1, 0.07, 0.07, (PL.xa + PL.xP1) / 2, yT - 0.2, z, K.pintado(0xb91c1c)); for (let x = PL.xa + 3; x < PL.xP1 - 1; x += 3) Pd.cil(0.02, 0.03, 0.08, x, yT - 0.27, z, K.metal(0xd4af37, 0.3), { seg: 6 }); });
      [[PL.xP0 + 3, 5 + PL.corr / 2], [PL.xP1 - 3, -5 - PL.corr / 2], [(PL.xP0 + PL.xP1) / 2, 0]].forEach(([x, z]) => KIT.domo(Pd, K, x, yT, z));
      /* pilares: faixa zebrada (0–1 m) e faixa com a cor e o número do andar */
      const zeb = K.textura('estacionamentoPredio_zebra', (gg, w, h) => { gg.drawImage(texZebra(T).image, 0, 0, w, h); }, 128, 128), faixa = K.textura('estacionamentoPredio_andar_' + k, (gg, w, h) => { gg.fillStyle = corA[0]; gg.fillRect(0, 0, w, h); gg.fillStyle = '#fff'; gg.font = 'bold ' + Math.round(h * 0.55) + 'px system-ui,Arial'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText(k === 0 ? 'T' : String(k), w / 2, h * 0.42); gg.font = 'bold ' + Math.round(h * 0.16) + 'px system-ui,Arial'; gg.fillText(corA[1].toUpperCase(), w / 2, h * 0.84); }, 128, 160, { emissive: 0x111111 });
      PL.pilares.forEach(([x, z]) => { Pd.caixa(0.53, 1.0, 0.53, x, y + 0.5, z, zeb); Pd.caixa(0.52, 0.6, 0.52, x, y + 1.9, z, faixa); });
      /* extintores em pilares alternados */
      PL.pilares.forEach(([x, z], i) => { if (i % 4 !== 1) return; const zz = z + (z > 0 ? -0.33 : 0.33); Pd.cil(0.085, 0.085, 0.55, x, y + 1.15, zz, K.pintado(0xdc2626), { seg: 10 }); Pd.caixa(0.3, 0.3, 0.02, x, y + 1.75, z + (z > 0 ? -0.27 : 0.27), placa(K, 'ext', ['EXTINTOR'], '#dc2626', '#fff', 128, 128)); });
      /* placas suspensas */
      const pl = (txt, x, z, ry, cor) => { Pd.caixa(1.8, 0.45, 0.04, x, yT - 0.55, z, placa(K, txt.join('_').replace(/\W/g, '_'), txt, cor || '#15803d', '#fff', 512, 128), { ry }); Pd.caixa(0.02, 0.3, 0.02, x - 0.7, yT - 0.18, z, M.inox); Pd.caixa(0.02, 0.3, 0.02, x + 0.7, yT - 0.18, z, M.inox); };
      pl(['🚶 ESCADA • ELEVADOR ➜'], PL.xP1 - 6, -5 - PL.corr / 2, 0, '#1d4ed8'); pl(['SAÍDA ➜'], PL.xP0 + 6, 5 + PL.corr / 2, 0); pl(['WC ➜'], PL.xP1 - 3, 5 + PL.corr / 2, Math.PI / 2, '#334155');
      pl(k < N - 1 ? ['⬆ SUBIDA • ⬇ DESCIDA'] : ['⬆ TERRAÇO • ⬇ DESCIDA'], PL.faixas ? PL.xP0 + 2 : PL.xP0 + 1.5, PL.faixas ? -RZ - 1.5 : 3.2, Math.PI / 2, '#b45309');
      /* luz de emergência e acionador de alarme nos pilares do núcleo */
      [[PL.xP1 - 0.2, -2.0], [PL.xP1 - 0.2, 6.0]].forEach(([x, z]) => { Pd.caixa(0.3, 0.1, 0.06, x, yT - 0.2, z, K.emissor(0xffffff, 1.6)); Pd.caixa(0.12, 0.12, 0.04, x, y + 1.4, z + 0.5, K.pintado(0xdc2626)); });
    }
    /* painel de vagas do andar (7 segmentos) */
    { const dp = KIT.display(T, 256, 128); disp.push(dp); const zP = PL.faixas ? (PL.rampas[k] ? (PL.rampas[k].sobe < 0 ? RZ + 1.5 : -RZ - 1.5) : RZ + 1.5) : -3.5, xP = PL.faixas ? PL.xP0 + 2.5 : PL.xP0 + 1.4;
      const pm = new T.Mesh(new T.PlaneGeometry(1.6, 0.8), dp.mat); pm.position.set(xP, (terraco ? y + 2.6 : yT - 0.75), zP); pm.rotation.y = Math.PI / 2; detG.add(pm); const pt = new T.Mesh(new T.PlaneGeometry(1.6, 0.8), dp.mat); pt.position.set(xP - 0.02, pm.position.y, zP); pt.rotation.y = -Math.PI / 2; detG.add(pt);
      Pd.caixa(0.04, 0.86, 1.68, xP - 0.01, pm.position.y, zP, M.preto); if (terraco) Pd.cil(0.05, 0.05, 2.2, xP, y + 1.1, zP, M.inox, { seg: 8 }); else Pd.caixa(0.03, yT - pm.position.y - 0.4, 0.03, xP, (yT + pm.position.y + 0.4) / 2, zP, M.inox);
      R.dispAndar = R.dispAndar || {}; R.dispAndar[k] = dp; dp._k = k; }
    /* escada (lances andáveis) */
    if (k < N) { const e = PL.esc, nD = 10, eD = PE / 2 / nD, comp = e.voo[1] - e.voo[0], pD = comp / nD, matE = K.pintado(0x9ca3af), y0 = k * PE;
      for (let i = 0; i < nD; i++) { const h1 = eD * (i + 1), x1 = e.voo[0] + pD * (i + 0.5); Pb.caixa(pD + 0.01, h1, e.b1[1] - e.b1[0], x1, y0 + h1 / 2, (e.b1[0] + e.b1[1]) / 2, matE); const x2 = e.voo[1] - pD * (i + 0.5), h2 = PE / 2 + eD * (i + 1); Pb.caixa(pD + 0.01, eD + 0.15, e.b2[1] - e.b2[0], x2, y0 + h2 - (eD + 0.15) / 2, (e.b2[0] + e.b2[1]) / 2, matE); }
      Pb.caixa(e.meio[1] - e.meio[0], 0.2, e.z1 - e.z0, (e.meio[0] + e.meio[1]) / 2, y0 + PE / 2 - 0.1, (e.z0 + e.z1) / 2, matE); Pb.caixa(comp, PE, 0.1, (e.voo[0] + e.voo[1]) / 2, y0 + PE / 2, -7.6, K.pintado(0xd6d3cd));
      Pb.tubo([[e.voo[0], y0 + 0.95, e.b1[1] - 0.06], [e.voo[1], y0 + PE / 2 + 0.95, e.b1[1] - 0.06]], 0.025, M.inox, { seg: 6 }); Pb.tubo([[e.voo[1], y0 + PE / 2 + 0.95, e.b2[0] + 0.06], [e.voo[0], y0 + PE + 0.95, e.b2[0] + 0.06]], 0.025, M.inox, { seg: 6 });
      Pb.caixa(0.05, 2.1, 0.98, PL.xc0 + 0.78, y + 1.05, -6.15 + 0.5, K.pintado(0x991b1b)); Pb.caixa(0.6, 0.18, 0.02, PL.xc0 + 1.25, y + 2.3, -6.15 + 0.09, K.emissor(0x16a34a, 1.3)); }
    /* porta de pavimento do elevador */
    portasElev[PL.elev.n] = KIT.portaPouso(Pb, T, K, baseG, PL.elev, y, K.textura('estacionamentoPredio_ind_' + k, (gg, w, h) => { gg.fillStyle = '#0b0f14'; gg.fillRect(0, 0, w, h); KIT.seg7(gg, k === 0 ? 'T' : String(k), w * 0.3, h * 0.12, w * 0.4, h * 0.76, '#f59e0b'); }, 64, 32, { emissive: 0xffffff, emissiveIntensity: 0.6 }));
    if (!terraco) {
      /* SANITÁRIOS, sala técnica e hidrante */
      const xW = PL.xc0 + 0.55, xE = PL.xb - 0.3, piso = KIT.mat(eng, 'estacionamentoPredio_azul', (T3) => new T3.MeshStandardMaterial({ map: texAzulejo(T3), emissive: 0x2a2a2a, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })), ralo = KIT.mat(eng, 'estacionamentoPredio_ralo', (T3) => new T3.MeshStandardMaterial({ map: texRalo(T3), roughness: 0.5, metalness: 0.5, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
      PL.wc.forEach((w) => {
        const zc = (w.z0 + w.z1) / 2, dz = w.z1 - w.z0;
        if (w.id === 'tec') { Pd.caixa(0.3, 1.8, 0.9, xE - 0.25, y + 1.1, zc, K.pintado(0x9ca3af)); Pd.caixa(0.02, 0.35, 0.5, xE - 0.41, y + 1.6, zc, placa(K, 'bombas', ['BOMBAS', 'RTI'], '#dc2626', '#fff', 128, 128)); [0, 1, 2].forEach((i) => Pd.caixa(0.02, 0.05, 0.05, xE - 0.41, y + 1.2, zc - 0.2 + i * 0.2, K.emissor([0xef4444, 0x22c55e, 0x3b82f6][i], 1.5))); return; }
        Pb.add(KIT.uvEscala(new T.PlaneGeometry(xE - xW - 0.15, dz - 0.15), (xE - xW) / 1.2, dz / 1.2), piso, (xW + xE) / 2, y + 0.015, zc, { rx: -Math.PI / 2 });
        Pb.add(new T.PlaneGeometry(0.25, 0.25), ralo, (xW + xE) / 2 - 0.4, y + 0.02, zc, { rx: -Math.PI / 2 });
        /* cabines com vaso no fundo (parede leste) */
        const nV = 3, larg = (dz - 1.2) / nV; for (let i = 0; i < nV; i++) { const zv = w.z0 + 0.1 + larg * (i + 0.5); KIT.vaso(KIT.local(Pd, T, xE - 0.08, y, zv, -Math.PI / 2), M); if (i > 0) Pd.caixa(1.45, 1.9, 0.04, xE - 0.8, y + 1.1, zv - larg / 2, K.pintado(0x64748b)); Pd.caixa(0.04, 1.9, larg - 0.55, xE - 1.5, y + 1.1, zv - 0.25, K.pintado(0x475569)); }
        if (w.id === 'wcm') for (let i = 0; i < 3; i++) KIT.mictorio(KIT.local(Pd, T, xW + 0.6 + i * 0.75, y, w.z1 - 0.1, Math.PI), M);
        KIT.pia(KIT.local(Pd, T, xW + 1.6, y, w.id === 'wcm' ? w.z0 + 0.1 : w.z1 - 0.1, w.id === 'wcm' ? 0 : Math.PI), M, 1.8, 2);
        Pd.caixa(0.25, 0.3, 0.12, xW + 0.15, y + 1.3, zc + 1.0, M.branco);   /* secador de mãos */
        [0.3, 0.7].forEach((f) => LZ.P('Núcleo e sanitários').caixa(1.2, 0.05, 0.3, xW + (xE - xW) * f, yT - 0.03, zc, K.emissor(0xf8fafc, 1.4)));   /* luminárias do sanitário */
        Pd.cil(0.055, 0.055, PE, xE - 0.12, y + PE / 2, w.z0 + 0.2, K.pintado(0xd4d4d8), { seg: 10 });   /* tubo de queda DN100 */
        Pd.cil(0.03, 0.03, xE - xW - 0.5, (xW + xE) / 2, y + 0.06, w.z0 + 0.2, K.pintado(0xd4d4d8), { seg: 8, rz: Math.PI / 2 });   /* ramal do ralo */
        Pd.caixa(0.3, 0.35, 0.02, xW - 0.09, y + 1.75, w.porta + 0.75, placa(K, w.id, [w.id === 'wcm' ? '🚹' : '🚺', w.id === 'wcm' ? 'MASC.' : 'FEM.'], '#334155', '#fff', 128, 160), { ry: -Math.PI / 2 });
      });
      Pd.caixa(0.25, 1.1, 0.8, PL.xb - 0.5, y + 1.0, -2.9, K.pintado(0xdc2626)); Pd.caixa(0.02, 0.4, 0.6, PL.xb - 0.64, y + 1.2, -2.9, placa(K, 'hid', ['HIDRANTE'], '#dc2626', '#fff', 256, 128), { ry: -Math.PI / 2 });
      /* térreo: caixa de pagamento automático e bicicletário */
      if (k === 0) { const xp = PL.xc0 - 0.3, zp = -4.2; Pd.caixa(0.7, 1.7, 0.5, xp, y + 0.85, zp, K.pintado(0x1e3a8a), { ry: -Math.PI / 2 }); Pd.caixa(0.02, 0.4, 0.5, xp - 0.26, y + 1.3, zp, K.tela(0x0f172a)); Pd.caixa(0.02, 0.32, 0.42, xp - 0.27, y + 1.3, zp, placa(K, 'caixa', ['PAGUE AQUI', 'R$ ' + cf.preco + ',00/h'], '#0f172a', '#22d3ee', 256, 196), { ry: -Math.PI / 2 }); Pd.caixa(0.03, 0.4, 0.7, xp - 0.27, y + 2.0, zp, placa(K, 'caixa2', ['CAIXA'], '#1d4ed8', '#fff', 256, 128), { ry: -Math.PI / 2 });
        for (let i = 0; i < 6; i++) Pd.toro(0.35, 0.025, PL.xc0 - 1.2, y + 0.4, 12.5 + i * 0.6, M.inox, { arco: Math.PI, seg: 12, ry: Math.PI / 2 }); }
      salasTecnicas(R, A, k, y, yT, Pb, Pd, baseG, detG, LZ, K, M);
    }
    Pb.finalizar(baseG); Pd.finalizar(detG);
    /* [248ª] cargas do andar */
    inst.cargas.forEach(([circ, im]) => KIT.carga(A, 'ilum', circ, KIT.cargaMat(eng, [im])));
    if (!terraco) { const tetoM = KIT.mat(eng, 'estacionamentoPredio_teto', (T3) => new T3.MeshStandardMaterial({ color: 0xc9c7c0, emissive: 0x3a3936, roughness: 0.95 })); KIT.carga(A, 'ilum', 'Corredores', KIT.cargaMat(eng, KIT.malhasCom(baseG, [tetoM]))); }
    LZ.finalizar(detG, A); inst.vent.forEach(([x, yy, z, ry]) => KIT.ventEl(R, A, detG, x, yy, z, ry, 'Ventiladores de jato'));
    { const dp = R.dispAndar && R.dispAndar[k]; if (dp) { const ms = []; detG.traverse((x) => { if (x.isMesh && x.material === dp.mat) ms.push(x); }); KIT.carga(A, 'esc', 'Painel de vagas', (on) => ms.forEach((x) => { x.material = on ? dp.mat : KIT.telaDesligada(eng); })); } }
    return Object.assign(A, { g, detalhe: detW, zonas: [{ nome: 'estacionamentoPredio:base:' + k, g: baseG }, { nome: 'estacionamentoPredio:det:' + k, g: detG }], portasElev, disp, nCarros: ocup.length });
  }

  /* ─────────── [248ª] SALA DOS DISJUNTORES e SALA DE TELECOM (com o poço de calha) — um par por andar ─────────── */
  const CIRC_EST = { ilum: ['Corredores', 'Vagas', 'Núcleo e sanitários'], ac: ['Ventiladores de jato', 'Split salas técnicas'], esc: ['Tomadas de uso geral', 'Painel de vagas', 'CFTV e monitor', 'Rack de telecom'] };
  function salasTecnicas(R, A, k, y, yT, Pb, Pd, baseG, detG, LZ, K, M) {
    A._pai = detG; const T = R.T, PL = plano(R.cf), S = PL.salas, xW = S.xW, xE = S.xE, xi = xE - 0.08, rotK = k === 0 ? 'TÉRREO' : 'PISO ' + k;
    /* placas nas portas (lado do corredor) */
    Pd.caixa(0.02, 0.22, 1.5, xW - 0.09, y + 2.3, S.disj.porta, KIT.placaSala(K, '⚡ SALA DOS DISJUNTORES', '#b45309'), { ry: 0 }); Pd.caixa(0.02, 0.22, 1.5, xW - 0.09, y + 2.3, S.tel.porta + 0.25, KIT.placaSala(K, '🌐 SALA DE TELECOM', '#1d4ed8'));
    /* piso vinílico das salas e luminárias (circuito do núcleo) */
    [S.disj, S.tel].forEach((q) => { Pb.caixa(xE - xW - 0.15, 0.01, q.z1 - q.z0 - 0.15, (xW + xE) / 2, y + 0.017, (q.z0 + q.z1) / 2, K.pintado(q === S.disj ? 0x9ca3af : 0x64748b)); LZ.P('Núcleo e sanitários').caixa(1.2, 0.05, 0.3, (xW + xE) / 2, yT - 0.03, (q.z0 + q.z1) / 2, K.emissor(0xf8fafc, 1.4)); });
    /* painéis do andar (parede leste) — iluminação, ar-condicionado/ventilação, escritórios/tomadas */
    KIT.paineisAndar(R, A, k, CIRC_EST, xi, y + 1.45, 10.78, 0, 0.62, -Math.PI / 2, rotK);
    if (k === 0) KIT.qgbt(R, A, xW + 1.55, y + 1.45, 10.2 + 0.08, 0);
    Pd.cil(0.025, 0.025, yT - y - 1.9, xi - 0.06, y + 1.9 + (yT - y - 1.9) / 2, 11.4, K.pintado(0x52525b), { seg: 6 });   /* eletroduto de subida */
    KIT.splitEl(R, A, detG, xW + 1.4, y + 2.3, S.disj.z1 - 0.08, Math.PI, 'Split salas técnicas'); KIT.splitEl(R, A, detG, xW + 2.6, y + 2.3, S.tel.z0 + 0.08, 0, 'Split salas técnicas');
    /* sala de telecom: rack, poço de calha (shaft) no canto e eletrocalha até o rack */
    const xr = (xW + xE) / 2 - 0.6, zr = 14.2; KIT.rackEl(R, A, { x: xr, y, z: zr, yaw: -Math.PI / 2, k, circ: 'Rack de telecom', hTeto: yT - y });
    KIT.shaft(Pb, K, xE - 0.9, xE - 0.08, S.tel.z1 - 0.9, S.tel.z1 - 0.08, y, PE, 'x-'); KIT.leito(Pd, K, [[xE - 0.55, S.tel.z1 - 0.5], [xr, S.tel.z1 - 0.5], [xr, zr]], yT - 0.25, yT);
    Pd.caixa(0.02, 0.18, 0.7, xE - 0.94, y + 2.2, S.tel.z1 - 0.5, KIT.placaSala(K, 'POÇO DE CALHA', '#334155'), { ry: 0 });
    /* monitor do CFTV (mostra "SEM REDE" sem o rack/switch/internet) */
    const dm = KIT.display(T, 256, 144, '#020617'); A.disp.push(dm); const mon = new T.Mesh(new T.PlaneGeometry(0.62, 0.36), dm.mat); mon.position.set(xW + 1.1, y + 1.6, S.tel.z0 + 0.1); detG.add(mon); Pd.caixa(0.66, 0.4, 0.04, xW + 1.1, y + 1.6, S.tel.z0 + 0.07, M.preto);
    KIT.redeDisp(A, 'esc', 'CFTV e monitor', (est) => { if (est === 'off') { mon.material = KIT.telaDesligada(R.eng); return; } mon.material = dm.mat; dm.escrever(est === 'ok' ? [{ t: 'CFTV · ' + rotK, h: 0.24, cor: '#93c5fd' }, { t: '3 câmeras online', h: 0.3, cor: '#22c55e' }, { t: 'gravando ●', h: 0.24, cor: '#ef4444' }] : [{ t: '⚠ SEM REDE', h: 0.42, cor: '#fbbf24' }, { t: 'câmeras offline', h: 0.26, cor: '#cbd5e1' }]); });
  }

  /* ─────────── runtime (ocupação, cancelas, painéis) ─────────── */
  function carrosReais(R) {
    const m = KIT.mapa(); if (!m) return []; const n = (m.objects || []).length; if (!m._car || m._car.n !== n) m._car = { n, l: (m.objects || []).filter((o) => o.tipo === 'carro') }; const L = m._car.l;   /* lista refeita quando o nº de objetos muda */
    const o = R.obj, a = o.angulo || 0, c = Math.cos(a), s = Math.sin(a), out = [];
    L.forEach((q) => { const dx = q.x - o.x, dz = q.y - o.y, lx = dx * c + dz * s, lz = -dx * s + dz * c; if (Math.abs(lx) < R.cf.W / 2 && Math.abs(lz) < R.cf.D / 2) out.push({ o: q, lx, lz, k: Math.round(((q.piso || 0) * 2.8 + (+q.elevacao || 0)) / PE) }); });
    return out;
  }
  function ocupacao(R) {
    const cf = R.cf, porAndar = [], reais = carrosReais(R); let total = 0, livres = 0;
    for (let k = 0; k <= cf.N; k++) {
      const vs = vagasAndar(cf, k); let oc = 0; vs.forEach((v) => { if (ocupadaCenario(cf, k, v, R.seed)) oc++; else if (reais.some((r) => r.k === k && Math.abs(r.lx - v.x) < 1.25 && Math.abs(r.lz - v.z) < 2.5)) oc++; });
      porAndar.push({ k, total: vs.length, livres: vs.length - oc }); total += vs.length; livres += vs.length - oc;
    }
    return { total, livres, porAndar, reais: reais.length };
  }
  function iniciar(R, g0) {
    R.seed = (String(R.id).split('').reduce((a, ch) => a + ch.charCodeAt(0), 0) % 97) + 1;
    R.cancelas = ['cancelaE', 'cancelaS'].map((n) => g0.children.find((x) => x.userData && x.userData.parte === n)).filter(Boolean); R.cancK = [0, 0]; R.tAbre = [0, 0];
    const PL = plano(R.cf), xm = (PL.pistas[0] + PL.pistas[1]) / 2, T = R.T;
    R.dispEnt = KIT.display(T, 512, 160, '#020617'); const pm = new T.Mesh(new T.PlaneGeometry(3.2, 1.0), R.dispEnt.mat); pm.position.set(xm, 3.3, R.cf.D / 2 + 5.62); g0.add(pm); R.dispMesh = pm;
    R.tOc = 99;
    const ext = KIT.luzesExt(R, g0, (m) => m.emissive.getHex() !== 0x16a34a); R.instExt = (on) => { ext(on); if (R.dispMesh) R.dispMesh.material = on ? R.dispEnt.mat : KIT.telaDesligada(R.eng); };   /* [248ª] postes do terraço e letreiros apagam sem energia */
  }
  function passo(R, dt, rel, view, viajando) {
    const cf = R.cf, PL = plano(cf);
    R.tOc += (arguments[5] || dt); if (R.tOc > 1) { R.tOc = 0; R.oc = ocupacao(R); const o = R.oc; R.dispEnt.escrever([{ t: 'VAGAS LIVRES', h: 0.32, cor: '#e2e8f0' }, { t: String(o.livres).padStart(3, ' '), seg: true, h: 0.62, cor: o.livres ? '#22c55e' : '#ef4444' }]);
      if (R.dispAndar) Object.keys(R.dispAndar).forEach((k) => { const d = R.dispAndar[k], pa = o.porAndar[+k]; if (!d || !pa || !R.andares.has(+k)) { if (!R.andares.has(+k)) delete R.dispAndar[k]; return; } d.escrever([{ t: (+k === cf.N ? 'TERRAÇO' : +k === 0 ? 'TÉRREO' : 'PISO ' + k) + ' • LIVRES', h: 0.32, cor: CORES_ANDAR[Math.min(+k, CORES_ANDAR.length - 1)][0] === '#64748b' ? '#e2e8f0' : CORES_ANDAR[Math.min(+k, CORES_ANDAR.length - 1)][0] }, { t: String(pa.livres).padStart(3, ' '), seg: true, h: 0.62, cor: pa.livres ? '#22c55e' : '#ef4444' }]); }); }
    if (viajando || !rel) return;
    /* cancelas: abrem com a câmera ou um carro perto (ou ticket) */
    const zG = cf.D / 2 + 2.6, xm = (PL.pistas[0] + PL.pistas[1]) / 2, pts = [[PL.pistas[0], zG - 1.6], [PL.pistas[1], zG + 3.0]], carros = R._carT > 0 ? R._carros : (R._carros = carrosReais(R).concat(carrosPerto(R)));
    R._carT = (R._carT || 0) - dt; if (R._carT <= 0) R._carT = 0.5;
    pts.forEach(([x, z], i) => { const perto = (rel.pes < 2.5 && Math.hypot(rel.p.x - x, rel.p.z - z) < 4.5) || carros.some((c) => Math.hypot(c.lx - x, c.lz - z) < 6); if (perto || R.tAbre[i] > 0) R.tAbre[i] = Math.max(R.tAbre[i] - dt, perto ? 1.5 : 0); const alvo = R.tAbre[i] > 0 ? 1 : 0; R.cancK[i] += (alvo - R.cancK[i]) * Math.min(1, dt * 2.2); const cg = R.cancelas[i]; if (cg) cg.rotation.z = (i === 0 ? -1 : 1) * R.cancK[i] * Math.PI * 0.47; });
    void xm;
  }
  /** carros fora do mapa de objetos (o que você dirige já está em map.objects) — visitantes da garagem não entram aqui */
  function carrosPerto() { return []; }
  function acao(R, rel) {
    const cf = R.cf, PL = plano(cf), zG = cf.D / 2 + 2.6, xm = (PL.pistas[0] + PL.pistas[1]) / 2;
    if (rel.pes < 2.5 && Math.hypot(rel.p.x - (xm - 0.62), rel.p.z - (zG - 1.6)) < 1.8) return { id: 'estacionamentoPredio-ticket', m: null, rotulo: 'retirar o ticket', executar: () => { R.tAbre[0] = 6; R.ticket = { t0: Date.now(), n: 1000 + Math.floor(Math.random() * 9000) }; KIT.beep(1500, 0.12); KIT.toast('🎫 Ticket nº ' + R.ticket.n + ' — entrada liberada. Pague no caixa antes de sair (R$ ' + cf.preco + ',00/h).'); } };
    if (rel.k === 0 && rel.dentro && Math.hypot(rel.p.x - (PL.xc0 - 0.6), rel.p.z + 4.2) < 1.6) return { id: 'estacionamentoPredio-caixa', m: null, rotulo: 'pagar o ticket', executar: () => { const t = R.ticket; if (!t) { KIT.toast('💳 Caixa: nenhum ticket para pagar. Retire o ticket no totem da entrada.', 'aviso'); return; } const h = Math.max(1, Math.ceil((Date.now() - t.t0) / 3.6e6)); R.ticket = null; R.pago = true; KIT.beep(1800, 0.2); KIT.toast('💳 Ticket ' + t.n + ' pago: ' + h + ' h × R$ ' + cf.preco + ',00 = R$ ' + (h * cf.preco) + ',00. Saída liberada.'); } };
    if (rel.pes < 2.5 && Math.hypot(rel.p.x - (xm + 0.62), rel.p.z - (zG + 3.0)) < 1.8) return { id: 'estacionamentoPredio-saida', m: null, rotulo: 'validar a saída', executar: () => { if (R.ticket && !R.pago) { KIT.toast('⛔ Ticket não pago — vá ao caixa no térreo.', 'aviso'); return; } R.tAbre[1] = 6; R.pago = false; KIT.beep(1500, 0.12); KIT.toast('✅ Saída liberada. Volte sempre!'); } };
    return null;
  }
  const RUN = KIT.criarRuntime({
    nome: 'estacionamentoPredio', rotulo: 'Estacionamento', cfg: cfgDe, andar, iniciar, passo, acao, alcance: 30,
    kMax: (R) => R.cf.N, yAndar: (R, k) => lvl(k), elevadores: (R) => [plano(R.cf).elev], paradas: (R) => Array.from({ length: R.cf.N + 1 }, (_, i) => i),
    rotuloAndar: (R, k) => (k === 0 ? 'T' : k === R.cf.N ? '☀' : String(k)), nomeAndar: (R, k) => (k === 0 ? 'térreo' : k === R.cf.N ? 'terraço' : 'piso ' + k + ' (' + CORES_ANDAR[Math.min(k, 10)][1] + ')'),
    descartar: (R) => { if (R.dispEnt) R.dispEnt.dispose(); if (R.dispMesh && R.dispMesh.geometry) R.dispMesh.geometry.dispose(); },
    aoDescartar: (R, k) => { if (R.dispAndar) delete R.dispAndar[k]; },
  });

  /* ─────────── ESTRUTURAS (andável: lajes, rampas, helicoide, escadas; colisão: núcleo, parapeitos, pilares) ─────────── */
  function estruturas(o) {
    const cf = cfgDe(o), PL = plano(cf), N = cf.N, H = cf.H, out = { paredes: [], blocos: [], lajes: [], rampas: [], poligonos: [], raio: Math.hypot(cf.W, cf.D) / 2 + 12 };
    out.lajes.push({ x: 0, z: 0, w: cf.W, d: cf.D, y: 0.02 });
    for (let L = 1; L <= N; L++) KIT.retMenos(PL.laje, PL.furos[L]).forEach((r) => out.lajes.push({ x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2, w: r.x1 - r.x0, d: r.z1 - r.z0, y: L * PE }));
    PL.paredesNucleo.forEach((p) => { const s = p.s, porX = Math.abs(s[3] - s[1]) < 1e-6, a = porX ? Math.min(s[0], s[2]) : Math.min(s[1], s[3]), b = porX ? Math.max(s[0], s[2]) : Math.max(s[1], s[3]); KIT.trechos(a, b, p.vaos).forEach(([u0, u1]) => out.paredes.push(porX ? [u0, s[1], u1, s[1], 0, H, 0.15] : [s[0], u0, s[0], u1, 0, H, 0.15])); });
    { const x0 = PL.xc0 + 0.55, x1 = PL.xb - 0.3; out.paredes.push([x0, -9.05, x1, -9.05, H, H + 3, 0.15], [x0, -9.05, x0, -3.5, H, H + 3, 0.15], [x1, -9.05, x1, -3.5, H, H + 3, 0.15], [x0, -3.5, PL.xc0 + 0.75, -3.5, H, H + 3, 0.15], [PL.xc0 + 1.75, -3.5, x1, -3.5, H, H + 3, 0.15]); out.lajes.push({ x: (x0 + x1) / 2, z: -6.27, w: x1 - x0 + 0.4, d: 5.95, y: H + 3.2 }); }
    PL.pilares.forEach(([x, z]) => out.paredes.push([x, z, x, z, 0, H, 0.5]));
    const q = PL.laje; for (let L = 1; L <= N; L++) { const y = L * PE; out.paredes.push([q.x0, q.z1, q.x1, q.z1, y, y + 1.15, 0.16], [q.x0, q.z0, q.x1, q.z0, y, y + 1.15, 0.16], [q.x1, q.z0, q.x1, q.z1, y, y + 1.15, 0.16]); if (PL.helice) { out.paredes.push([q.x0, q.z0, q.x0, -2.6, y, y + 1.15, 0.16], [q.x0, 2.6, q.x0, q.z1, y, y + 1.15, 0.16]); } else out.paredes.push([q.x0, q.z0, q.x0, q.z1, y, y + 1.15, 0.16]); }
    const e = PL.esc;
    for (let k = 0; k < N; k++) { const y = k * PE, cx = (e.voo[0] + e.voo[1]) / 2, comp = e.voo[1] - e.voo[0]; out.rampas.push({ x: cx, z: (e.b1[0] + e.b1[1]) / 2, w: comp, d: e.b1[1] - e.b1[0], y0: y, y1: y + PE / 2, eixo: 'x', sobe: 1 }); out.lajes.push({ x: (e.meio[0] + e.meio[1]) / 2, z: (e.z0 + e.z1) / 2, w: e.meio[1] - e.meio[0], d: e.z1 - e.z0, y: y + PE / 2 }); out.rampas.push({ x: cx, z: (e.b2[0] + e.b2[1]) / 2, w: comp, d: e.b2[1] - e.b2[0], y0: y + PE / 2, y1: y + PE, eixo: 'x', sobe: -1 }); out.paredes.push([e.voo[0], -7.6, e.voo[1], -7.6, y, y + PE, 0.1]); }
    if (PL.faixas) {
      PL.rampas.forEach((r) => { out.rampas.push({ x: (r.x0 + r.x1) / 2, z: 0, w: r.x1 - r.x0, d: r.z1 - r.z0, y0: r.y0, y1: r.y1, eixo: 'z', sobe: r.sobe }); if (r.k + 1 <= N) { const zb = r.sobe < 0 ? r.z1 : r.z0; out.paredes.push([r.x0, zb, r.x1, zb, r.y1, r.y1 + 1.1, 0.12]); } });
      [PL.faixas[0].x1, PL.faixas[1].x1].forEach((x) => out.paredes.push([x, -RZ, x, RZ, 0, H + 1.1, 0.2])); out.paredes.push([PL.xa + 0.4, -RZ, PL.xa + 0.4, RZ, 0, H + 1.1, 0.12]);
    } else {
      const h = PL.helice, seg = 48, n = seg * N;
      for (let i = 0; i < n; i++) { const ta = i / seg * TAU, tb = (i + 1) / seg * TAU, ym = 0.02 + (i + 0.5) / seg * PE, Pp = (r, t) => [h.cx + r * Math.cos(t), h.cz + r * Math.sin(t)]; out.poligonos.push({ pts: [Pp(h.Ri, ta), Pp(h.Ro, ta), Pp(h.Ro, tb), Pp(h.Ri, tb)], y: ym, hel: 1 }); const tm = ((ta + tb) / 2) % TAU; if (tm > 0.33 && tm < TAU - 0.33) { const a = Pp(h.Ro, ta), b = Pp(h.Ro, tb); out.paredes.push([a[0], a[1], b[0], b[1], ym - 0.1, ym + 1.05, 0.15]); } const a2 = Pp(h.Ri - 0.05, ta), b2 = Pp(h.Ri - 0.05, tb); out.paredes.push([a2[0], a2[1], b2[0], b2[1], 0, H + 1.2, 0.2]); }
    }
    return out;
  }
  KIT.estruturas(TIPO, estruturas);
  /** o carro que você dirige sobe/desce rampas e helicoide (gancho no ODPredio.pisoCarro, como o traçado de estradas) */
  function ganchoCarro() {
    const PR = window.ODPredio; if (!PR || !PR.pisoCarro || PR._estacPatch) return !!(PR && PR._estacPatch); PR._estacPatch = true; const o0 = PR.pisoCarro;
    PR.pisoCarro = function (x, z, elev, ang, L) {
      const r = o0.apply(this, arguments); if (r) return r; const m = KIT.mapa(); if (!m || !window.Estruturas) return r;
      const lst = window.Desempenho && Desempenho.porTipo ? Desempenho.porTipo(m, TIPO) : (m.objects || []).filter((o) => o.tipo === TIPO); if (!lst.length) return r;
      let best = null;
      lst.forEach((o) => {
        const cf = cfgDe(o); if (Math.hypot(x - o.x, z - o.y) > Math.hypot(cf.W, cf.D) / 2 + 2) return; const d = Estruturas.dados(o, m); if (!d) return;
        const p = Estruturas.local(o, x, z); if (Math.abs(p.x) > cf.W / 2 + 0.5 || Math.abs(p.z) > cf.D / 2 + 0.5) return;
        const lim = (elev || 0) + 0.9, a = o.angulo || 0, hx = Math.cos((ang || 0) - a), hz = Math.sin((ang || 0) - a), y0 = +o.elevacao || 0, cand = (y, pitch) => { if (y > lim) return; if (!best || y > best.y) best = { y: y + y0, pitch }; };
        const dentro = (q) => Math.abs(p.x - q.x) <= q.w / 2 && Math.abs(p.z - q.z) <= q.d / 2;
        d.lajes.forEach((q) => { if (dentro(q)) cand(q.y, 0); });
        d.rampas.forEach((q) => { if (!dentro(q) || q.eixo !== 'z' || q.w < 2) return; const u = (p.z - q.z) / q.d + 0.5, f = q.sobe < 0 ? 1 - u : u, s = (q.y1 - q.y0) / q.d; cand(q.y0 + (q.y1 - q.y0) * cl(f, 0, 1), Math.atan(s * (q.sobe < 0 ? -hz : hz))); });
        if (PL_hel(cf)) { const h = plano(cf).helice, dx = p.x - h.cx, dz = p.z - h.cz, rr = Math.hypot(dx, dz); if (rr >= h.Ri && rr <= h.Ro) { let th = Math.atan2(dz, dx); if (th < 0) th += TAU; const s = PE / (TAU * rr), tx = -Math.sin(th), tz = Math.cos(th); for (let v = 0; v < cf.N; v++) cand(0.02 + (v + th / TAU) * PE, Math.atan(s * (hx * tx + hz * tz))); } }
      });
      return best || r;
    };
    return true;
  }
  const PL_hel = (cf) => cf.rampa === 'helicoidal';
  ganchoCarro() || KIT.quando(() => window.ODPredio && ODPredio.pisoCarro, ganchoCarro);

  /* ─────────── dados de esgoto (NBR 8160: UHC) ─────────── */
  function esgoto(o) {
    const cf = cfgDe(o), nA = cf.N, ap = { vaso: 6 * nA, mictorio: 3 * nA, lavatorio: 4 * nA, ralo: 2 * nA }, uhc = ap.vaso * 6 + ap.mictorio * 2 + ap.lavatorio * 1 + ap.ralo * 1;
    /* [248ª] dados para a rede urbana: consumo de 15 L/vaga·dia (sanitários dos usuários, limpeza) + 8 funcionários × 50 L/dia; retorno C = 0,8; K1·K2 = 1,8 */
    const PL = plano(cf), vagas = PL.vagas.length * (nA + 1), litros = vagas * 15 + 8 * 50, aguaLs = litros / 86400;
    return { aparelhos: ap, uhc, tuboQueda: 'DN 100 (até 500 UHC)', ramalPredial: uhc > 180 ? 'DN 150' : 'DN 100', vazaoLs: +(0.3 * Math.sqrt(uhc)).toFixed(2), caixaInspecao: '60 × 60 cm, junto à fachada leste', destino: 'Poço de visita (PV) da rede pública na rua em frente → ETE',
      vagas, populacao: Math.round(litros / 50), consumoLpd: 50, litrosDia: litros, retorno: 0.8, aguaLs: +aguaLs.toFixed(4), aguaMaxHoraLs: +(aguaLs * 1.8).toFixed(4), vazaoRedeLs: +(aguaLs * 0.8 * 1.8).toFixed(4), dnRamal: uhc > 180 ? 150 : 100,
      saida: { lx: PL.xb + 0.76, lz: 0.2 }, hidrometro: { lx: cf.W / 2 - 3.5, lz: cf.D / 2 + 1.2 } };
  }

  /* ─────────── painel e registro ─────────── */
  function painel(obj) {
    const c = cfgDe(obj), R = RUN.RT.get(obj.id), o = R && R.oc, es = esgoto(obj);
    return '<div class="map-panel-section estacionamentoPredio"><div class="map-panel-section-title">🅿️ Prédio de estacionamento (' + c.N + ' pisos + terraço, ' + c.H.toFixed(0) + ' m)</div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px"><label class="map-panel-field"><span>Nome</span><input data-e="nome" value="' + KIT.esc(c.nome) + '" maxlength="26"></label><label class="map-panel-field"><span>Pisos cobertos (2–10)</span><input data-e="andares" type="number" min="2" max="10" value="' + c.N + '"></label>'
      + '<label class="map-panel-field"><span>Rampas</span><select data-e="rampa"><option value="reta"' + (c.rampa === 'reta' ? ' selected' : '') + '>Retas (15 %, alternadas)</option><option value="helicoidal"' + (c.rampa === 'helicoidal' ? ' selected' : '') + '>Helicoidal (~7 %)</option></select></label>'
      + '<label class="map-panel-field"><span>Ocupação de cenário (%)</span><input data-e="ocupacao" type="number" min="0" max="100" value="' + Math.round(c.ocupacao * 100) + '"></label><label class="map-panel-field"><span>Preço/hora (R$)</span><input data-e="preco" type="number" min="0" max="99" value="' + c.preco + '"></label></div>'
      + '<button type="button" class="btn sm primary" data-e-ok style="width:100%;margin-top:4px">Aplicar</button>'
      + '<div style="font-size:11px;opacity:.85;margin-top:6px;line-height:1.45">' + (o ? '🟢 Vagas livres agora: <b>' + o.livres + '</b> de ' + o.total + (o.reais ? ' (' + o.reais + ' carro(s) do mapa dentro)' : '') + '<br>' : '') + 'Exterior fundido por material; interior montado por andar (setor) só perto/dentro. Elevador: E no hall. Ticket: E no totem da entrada; pagar: E no caixa do térreo.<br>🚽 Esgoto: ' + es.uhc + ' UHC → tubo de queda ' + es.tuboQueda + ' → caixa de inspeção → ramal ' + es.ramalPredial + ' → PV da rua.<br>⚡ Por andar: sala dos disjuntores (3 painéis com porta — iluminação, ventilação/ar, tomadas — geral de cada subsistema; QGBT no térreo) e sala de telecom (rack + poço de calha). E/clique: abrir o painel e operar os disjuntores; E no rack: switch.</div>' + KIT.htmlInfra(obj) + '</div>';
  }
  function wire(panel, obj, ctx, salvar) {
    const q = (s) => panel.querySelector('.estacionamentoPredio ' + s); if (!q('[data-e-ok]')) return;
    q('[data-e-ok]').addEventListener('click', () => { const v = (k) => q('[data-e="' + k + '"]').value, n = Math.round(cl(+v('andares') || 4, 2, 10)); salvar({ estac: Object.assign({}, obj.estac || {}, { nome: v('nome').trim() || 'ESTACIONAMENTO', andares: n, rampa: v('rampa'), ocupacao: cl((+v('ocupacao') || 0) / 100, 0, 1), preco: Math.round(cl(+v('preco') || 0, 0, 99)) }), altura: +(n * PE + 3.4).toFixed(1) }); });
  }
  const colisores = (W, D, H, r) => { const cf = cfgDe(r || { largura: W, profundidade: D }), PL = plano(cf); const out = PL.pilares.map(([x, z]) => [x, z, 0.5, 0.5, H]); out.push([(PL.xc0 + 0.55 + PL.xb - 0.3) / 2, 3.175, PL.xb - 0.3 - PL.xc0 - 0.55, 24.45, H]); if (PL.helice) out.push([PL.helice.cx, PL.helice.cz, PL.helice.Ri * 1.6, PL.helice.Ri * 1.6, H]); return out; };
  const md = (n, rot, ex) => Object.assign({ rotulo: rot, info: 'Objeto único: exterior fundido; interior por andar (setor) só perto/dentro', w: 56, d: 38, h: n * PE + 3.4, build: construir, depois: RUN.depois, colisores }, ex || {});
  KIT.registrarTipo(TIPO, { rotulo: 'Prédio de estacionamento', categoria: 'cidade', perfil: { w: 56, d: 38, h: 15.4, y0: 0, color: 0x9b9a95 }, icone: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 17V7h4a3 3 0 0 1 0 6H9"/>',
    od: { rotulo: 'Prédio de estacionamento', padrao: 'p4', naoApoio: true, semEmpilhar: true, painelExtra: painel, wireExtra: wire, modelos: { p4: md(4, 'Estacionamento — 4 pisos + terraço (rampas retas)'), p6: md(6, 'Estacionamento — 6 pisos + terraço'), p3h: md(3, 'Estacionamento — 3 pisos + terraço (rampa helicoidal)', { w: 60 }), p8: md(8, 'Edifício-garagem — 8 pisos + terraço', { w: 64, d: 42 }) } } });
  /* o modelo escolhido define andares/rampa quando o objeto ainda não tem configuração própria */
  KIT.docs(TIPO, { r: 'Prédio de estacionamento (edifício-garagem) de várias lajes abertas, como um objeto único: pilares de concreto em malha de 8 m, vagas de 2,5 × 5 m pintadas (com vagas PNE), corredores de 7–8 m com setas de mão única, rampas retas de 15 % alternadas em duas faixas (ou rampa helicoidal), escada em U e elevador, sanitários masculino/feminino com ralos e tubo de queda ligado ao PV da rua, luminárias LED industriais, sprinklers, câmeras, extintores, placas, painéis de vagas livres em 7 segmentos, terraço com vagas, postes e parapeito metálico; entrada com marquise, cancelas articuladas, totem de ticket e guarita.', u: 'Catálogo › Cidade › Prédio de estacionamento. No painel: nome, nº de pisos (2–10), rampas retas ou helicoidal, ocupação de cenário (%) e preço/hora. No 3D: as cancelas abrem quando você (ou um carro) chega perto; E no totem retira o ticket, E no caixa do térreo paga, E no validador libera a saída; E no hall do núcleo chama o elevador (térreo, pisos e terraço). Rampas, helicoide e escada são andáveis; o carro que você dirige sobe e desce as rampas. Os painéis "VAGAS LIVRES" contam os carros de cenário e os carros do mapa estacionados dentro do prédio. API: Estacionamento.vagas(id), .chamar(id, andar), .esgoto(obj).', m: 'Pé-direito 3,0 m (laje 25 cm, livre ≈ 2,5 m sob as vigas); vaga 2,5 × 5,0 m; corredor de manobra ≥ 6,4 m; rampa reta 20 m para 3 m de desnível (15 %); helicoide com raio externo 8,6 m e faixa de 4,4 m (≈ 7 % no eixo); escada em U com 20 espelhos de 15 cm e pisos de 28 cm (Blondel 2e + p = 58 cm); parapeito 1,10 m; tubo de queda DN 100, ramal DN 100/150 (NBR 8160).', f: 'Arquivo js/objetos/od-estacionamento.js (com o Kit 247 compartilhado com o residencial e a lavanderia). Exterior: tudo o que é fixo (lajes com furos, pilares, rampas — THREE.ExtrudeGeometry de uma cunha —, helicoide em BufferGeometry, parapeitos, brises, terraço com as vagas, entrada) é juntado por material pelo ObjDet: poucas chamadas de desenho para o prédio inteiro. Interior: por andar (setor), montado só com a câmera perto do térreo ou dentro (andar atual completo, vizinhos ±1 só a base, um andar por quadro, os que ficam a mais de 2 andares são descartados) e ainda cortado pelo InteriorCulling/ChunkCulling; carros e luminárias são InstancedMesh (cor por instância). Os painéis de 7 segmentos são CanvasTexture redesenhadas 1×/s só quando o número muda. Rampas, helicoide, escada, lajes, parapeitos, pilares e núcleo vão para window.Estruturas (piso e colisão do personagem) e o ODPredio.pisoCarro ganha o piso das rampas para o carro dirigível.' });
  /* [248ª] instalações: circuitos por andar, consumidor da rede elétrica */
  KIT.instalacoes(TIPO, { cfg: cfgDe, andares: (cf) => Array.from({ length: cf.N }, (_, i) => i), circuitos: () => CIRC_EST, tensao: '380/220 V trifásico', rack: 'Rack de telecom' });
  KIT.consumidor(TIPO, (o) => { const cf = cfgDe(o); let W = cf.W * cf.D * cf.N * 5 + cf.N * 2 * 1500 + 6000; if (!KIT._getKey(o, 'M|*')) return 0; if (!KIT._getKey(o, 'M|ilum')) W -= cf.W * cf.D * cf.N * 5; if (!KIT._getKey(o, 'M|ac')) W -= cf.N * 2 * 1500; return Math.max(0, W); });
  window.Estacionamento = { cfgDe, plano, estruturas, esgoto, RT: RUN.RT, chamar: RUN.chamar, vagas: (id) => { const R = RUN.RT.get(id); return R ? (R.oc || ocupacao(R)) : null; }, abrirCancela: (id, i) => { const R = RUN.RT.get(id); if (R) R.tAbre[i || 0] = 6; return !!R; }, PE };
})();
