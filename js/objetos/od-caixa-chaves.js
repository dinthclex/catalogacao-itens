/* =====================================================================================================================
 * js/objetos/od-caixa-chaves.js — [274ª rodada, 22/10/2026] CAIXA DE CHAVES de parede (claviculário de aço) — tipo 'caixa-chaves'.
 *
 * Pedido (resumo das medidas do usuário, fotos em "caixa de chaves"):
 *   MAIOR — tampa por fora 24 × 30 cm, profundidade 2,7 cm, por dentro 24,2 × 30,3 cm; fechadura circular Ø 2,2 cm a 13,9 cm de cima e
 *   1,5 cm da lateral; 3 chapas de 19 × 4,5 cm (1 mm) a 4,5 cm uma da outra, a 1ª logo depois do arredondamento da tampa; 8 chaves por
 *   chapa; o gancho é um recorte da chapa entortado para fora (ponta arredondada, base mais larga; depois de entortado 1,3 cm na vertical
 *   e 3 mm para fora); saliências logo acima para o adesivo com a identificação; "deve ser possível editar isto, colocar e tirar".
 *   Caixa 23,9 × 29,9 cm, profundidade 5,6 cm com a saliência de encaixe da tampa, chapa de 2 mm; chapas da caixa iguais às da tampa.
 *   Dobradiça: bloco de 25 cm, aba de 1,9 cm com o pino; 5 partes soldadas na caixa e 4 na tampa (9 partes no mesmo pino).
 *   MENOR — tampa por fora 16 × 19,9 cm, 2,9 cm de profundidade, por dentro 16,1 × 20 cm, 1 mm, bordas e dobras arredondadas; fechadura
 *   Ø 2,2 cm a 8,8 cm de cima e 1,5 cm da lateral; chapas de 12 × 4,5 cm a 5,8 cm uma da outra, 5 chaves cada; na caixa, a chapa onde a
 *   trava encaixa (à esquerda, no meio) de 1,2 × 2,5 cm; profundidade de 5 cm com, dentro dela, a saliência de 5 mm paralela às laterais
 *   e a transição de 2 mm (a boca da caixa fica mais estreita e a tampa encaixa por fora dela). "As duas caixas são do mesmo modelo."
 *
 * Pelas fotos: aço pintado bege (pintura eletrostática texturizada), cantos arredondados; dobradiça à DIREITA (a tampa abre para a direita),
 * fechadura tipo cam (lingueta) à esquerda; números em adesivos brancos nas saliências (1–24 na caixa e 25–48 na tampa, na maior; 1–10 e
 * 11–20, na menor); chaves com argola e etiqueta plástica (bege translúcida com papel, ou azul) ou sem etiqueta.
 *
 * Interação: E/duplo clique na tampa abre e fecha (trancada, não abre); E na fechadura tranca/destranca; E numa chave a tira do gancho e
 * E num gancho vazio pendura a chave de volta. [278ª] Trancada, a tampa NÃO abre (js/interacao.js, movel.trava); a chave tirada vai para a
 * mão e vira objeto do catálogo ('chave', js/objetos/mao-itens.js). Painel: tampa aberta, trancada, e cada gancho (chave sim/não, etiqueta e cor da etiqueta).
 * Dados: obj.chaves = { 'c1_3': { e: 'Sala 101', c: 'bege' | 'azul' | 'nenhuma' }, … } (c = caixa, t = tampa; chapa_gancho; ausente = gancho
 * vazio); sem obj.chaves = conjunto de exemplo. obj.trancada; obj.abertos.tampa.
 * Convenções do ObjDet: frente = +z, base em y = 0 (y0 = altura de instalação). JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TIPO = 'caixa-chaves';

  /* medidas (m) */
  const M = {
    maior: { lidW: 0.240, lidH: 0.300, lidD: 0.027, boxW: 0.239, boxH: 0.299, boxP: 0.056, chapaW: 0.19, chapas: 3, gap: 0.045, ganchos: 8, lockTop: 0.139, dobr: 0.25, num0: 1 },
    menor: { lidW: 0.160, lidH: 0.199, lidD: 0.029, boxW: 0.159, boxH: 0.198, boxP: 0.050, chapaW: 0.12, chapas: 2, gap: 0.058, ganchos: 5, lockTop: 0.088, dobr: 0.15, num0: 1 },
  };
  const CH = 0.045, ESP = 0.002, RIM = 0.005, TRANS = 0.002, R0 = 0.012, LOCK_R = 0.011, LOCK_LAT = 0.015;
  const dimsDe = (k) => { const m = M[k] || M.maior; return { w: m.lidW + 0.012, h: m.lidH, d: m.boxP + m.lidD - (RIM + TRANS) }; };

  /* ─────────────── ganchos e chaves ─────────────── */
  /** Lista dos ganchos: { id, lado ('c' caixa | 't' tampa), chapa, i, n (número do adesivo) }. */
  function ganchos(k) {
    const m = M[k] || M.maior, out = []; let n = m.num0;
    ['c', 't'].forEach((lado) => { for (let ch = 0; ch < m.chapas; ch++) for (let i = 0; i < m.ganchos; i++) out.push({ id: lado + (ch + 1) + '_' + (i + 1), lado, chapa: ch, i, n: n++ }); });
    return out;
  }
  const ROT_EX = ['Sala 101', 'Sala 102', 'Lab. 1', 'Lab. 2', 'Almox.', 'Copa', 'Auditório', 'Reuniões', 'Arquivo', 'Secretaria', 'Portão', 'Garagem', 'Depósito', 'Quadro luz', 'Telhado', 'Biblioteca'];
  function rnd(seed) { let s = seed >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  /** Conjunto de exemplo (como nas fotos): ~70 % dos ganchos com chave; etiquetas bege (com papel), azuis ou sem etiqueta. */
  function exemplo(k) {
    const r = rnd(k === 'menor' ? 2742 : 2741), out = {};
    ganchos(k).forEach((g) => { if (r() < 0.7) { const v = r(); out[g.id] = { e: v < 0.75 ? ROT_EX[Math.floor(r() * ROT_EX.length)] + '' : '', c: v < 0.5 ? 'bege' : v < 0.8 ? 'azul' : 'nenhuma', t: r() < 0.65 ? 'yale' : 'tetra' }; } });
    return out;
  }
  const chavesDe = (obj, k) => (obj && obj.chaves && typeof obj.chaves === 'object' ? obj.chaves : exemplo(k));
  const modeloDe = (obj) => (obj && OD.modeloDe ? OD.modeloDe(obj) : 'maior') === 'menor' ? 'menor' : 'maior';

  /* ─────────────── texturas (canvas, em cache) ─────────────── */
  const _tx = {};
  function tex(T, chave, w, h, fn) { if (_tx[chave]) return _tx[chave]; const cv = document.createElement('canvas'); cv.width = w; cv.height = h; fn(cv.getContext('2d'), w, h); const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.userData = { odCompartilhado: true }; _tx[chave] = t; if (Object.keys(_tx).length > 80) { const k0 = Object.keys(_tx)[0]; try { _tx[k0].dispose(); } catch (e) { /* ignora */ } delete _tx[k0]; } return t; }
  /** pintura eletrostática bege texturizada ("casca de laranja") */
  function matPintura(K) { return K.plastico(0xe4dcc0, 0.62); }   /* pintura eletrostática bege (fosca) */
  /** fita de adesivos numerados de uma chapa (n0 … n0+q−1) */
  function texNumeros(T, n0, q) {
    return tex(T, 'cxch_num_' + n0 + '_' + q, 64 * q, 48, (g, w, h) => {
      g.clearRect(0, 0, w, h);
      for (let i = 0; i < q; i++) { const x = i * 64; g.fillStyle = '#f7f5ee'; g.fillRect(x + 8, 6, 48, 36); g.strokeStyle = 'rgba(0,0,0,.18)'; g.strokeRect(x + 8.5, 6.5, 47, 35); g.fillStyle = '#151515'; g.font = 'bold 26px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(n0 + i), x + 32, 25); }
    });
  }
  const _numMat = {}; function numMat(T, n0, q) { const k = n0 + '_' + q; return _numMat[k] || (_numMat[k] = new T.MeshStandardMaterial({ map: texNumeros(T, n0, q), transparent: true, roughness: 0.7 })); }
  /** atlas das etiquetas (papel com o texto) — uma célula por gancho */
  function texEtiquetas(T, lista) {
    const cols = 8, rows = Math.max(1, Math.ceil(lista.length / cols)), cw = 64, chh = 128, chave = 'cxch_et_' + lista.map((x) => x.n + ':' + x.e).join('|');
    return tex(T, chave, cols * cw, rows * chh, (g) => {
      lista.forEach((x, i) => {
        const c = i % cols, r = Math.floor(i / cols), x0 = c * cw, y0 = r * chh; g.fillStyle = '#f4ead2'; g.fillRect(x0, y0, cw, chh);
        g.strokeStyle = 'rgba(70,90,160,.35)'; for (let y = y0 + 22; y < y0 + chh; y += 14) { g.beginPath(); g.moveTo(x0 + 4, y); g.lineTo(x0 + cw - 4, y); g.stroke(); }
        g.save(); g.translate(x0 + cw / 2, y0 + chh / 2); g.rotate(-Math.PI / 2); g.fillStyle = '#1e2a4a'; g.font = 'bold 15px "Segoe Print", "Comic Sans MS", cursive'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(x.e || '').slice(0, 13), 0, 0); g.restore();
        g.fillStyle = '#333'; g.font = 'bold 12px monospace'; g.textAlign = 'center'; g.fillText(String(x.n), x0 + cw / 2, y0 + chh - 8);
      });
    });
  }

  /* ─────────────── geometria utilitária ─────────────── */
  function retArred(T, w, h, r, cx, cy) { const s = new T.Shape(), x0 = (cx || 0) - w / 2, y0 = (cy || 0) - h / 2; r = Math.min(r, w / 2, h / 2); s.moveTo(x0 + r, y0); s.lineTo(x0 + w - r, y0); s.quadraticCurveTo(x0 + w, y0, x0 + w, y0 + r); s.lineTo(x0 + w, y0 + h - r); s.quadraticCurveTo(x0 + w, y0 + h, x0 + w - r, y0 + h); s.lineTo(x0 + r, y0 + h); s.quadraticCurveTo(x0, y0 + h, x0, y0 + h - r); s.lineTo(x0, y0 + r); s.quadraticCurveTo(x0, y0, x0 + r, y0); return s; }
  function pathArred(T, w, h, r) { const p = new T.Path(), x0 = -w / 2, y0 = -h / 2; r = Math.min(r, w / 2, h / 2); p.moveTo(x0 + r, y0); p.quadraticCurveTo(x0, y0, x0, y0 + r); p.lineTo(x0, y0 + h - r); p.quadraticCurveTo(x0, y0 + h, x0 + r, y0 + h); p.lineTo(x0 + w - r, y0 + h); p.quadraticCurveTo(x0 + w, y0 + h, x0 + w, y0 + h - r); p.lineTo(x0 + w, y0 + r); p.quadraticCurveTo(x0 + w, y0, x0 + w - r, y0); p.closePath(); return p; }
  /** anel de chapa (moldura de cantos arredondados) extrudado em z (de 0 a prof) */
  function anel(T, w, h, e, r, prof) { const s = retArred(T, w, h, r); s.holes.push(pathArred(T, w - 2 * e, h - 2 * e, Math.max(0.001, r - e))); return new T.ExtrudeGeometry(s, { depth: prof, bevelEnabled: false, curveSegments: 6 }); }
  function placaArred(T, w, h, r, prof, bisel) { return new T.ExtrudeGeometry(retArred(T, w, h, r), { depth: prof, bevelEnabled: !!bisel, bevelThickness: bisel || 0, bevelSize: bisel || 0, bevelSegments: 3, curveSegments: 8 }); }

  /* ─────────────── chapa com ganchos + chaves (dentro da caixa ou da tampa) ─────────────── */
  /** Q = Pecas; (cx, cyTop) = centro x e topo y da chapa no plano z0; dir = +1 (ganchos para +z) ou −1; lista = ganchos desta chapa */
  function chapa(Q, c, m, cx, cyTop, z0, dir, lista, chs, pint, aco, yFundo) {
    const { T, K } = c, W = m.chapaW, passo = W / m.ganchos, yc = cyTop - CH / 2;
    Q.caixa(W, CH, 0.001, cx, yc, z0 + dir * 0.0005, pint, { semArred: true });
    /* saliências para os adesivos (logo acima de cada gancho) + fita de números */
    const yS = cyTop - 0.009, n0 = lista.length ? lista[0].n : 1;
    lista.forEach((g, i) => Q.caixa(passo * 0.78, 0.011, 0.0012, cx - W / 2 + passo * (i + 0.5), yS, z0 + dir * 0.0016, pint, { r: 0.0015 }));
    Q.add(new T.PlaneGeometry(W, 0.0105), numMat(T, n0, lista.length), cx, yS, z0 + dir * 0.0023, dir < 0 ? { ry: Math.PI } : {});
    /* gancho: recorte da chapa entortado para fora — base larga, ponta arredondada; 1,3 cm na vertical e 3 mm para fora */
    const forma = (() => { const s = new T.Shape(); s.moveTo(-0.003, 0); s.lineTo(0.003, 0); s.lineTo(0.002, 0.0125); s.absarc(0, 0.0125, 0.002, 0, Math.PI, false); s.lineTo(-0.003, 0); return s; })();
    const ang = Math.asin(0.003 / 0.0133), yG0 = cyTop - 0.032;
    lista.forEach((g, i) => {
      const x = cx - W / 2 + passo * (i + 0.5), tem = chs[g.id];
      Q.sub(x, yG0, z0 + dir * 0.001, { parte: 'gancho:' + g.id }, (S) => {
        const geo = new T.ExtrudeGeometry(forma, { depth: 0.001, bevelEnabled: false, curveSegments: 6 }); geo.rotateX(dir * ang); S.add(geo, aco, 0, 0, dir < 0 ? -0.001 : 0);
        S.add(new T.ShapeGeometry(forma), K.plastico(0x2b2a26, 0.9), 0, 0.0002, dir * 0.0001, dir < 0 ? { ry: Math.PI } : {});   /* o vão do recorte */
      });
      if (tem) chave(Q, c, x, yG0 + 0.0125, z0 + dir * 0.0035, dir, g, tem, yFundo, cx);
    });
  }
  /** chave pendurada no gancho (argola + chave + etiqueta opcional), grupo com parte 'chave:id' */
  function chave(Q, c, x, yTopo, z, dir, g, ch, yFundo, cx) {
    const { T, K } = c, met = K.metal(0xc9ccd1, 0.3), lat = K.metal(0xc9a85a, 0.35), r = rnd(g.n * 31 + 7);
    /* chave comprida demais para o espaço até o fundo: encosta no fundo e inclina para fora (como nas fotos da caixa menor) */
    const precisa = 0.017 + (ch.c === 'bege' || ch.c === 'azul' ? 0.062 : 0.05), cabe = yFundo != null ? yTopo - yFundo - 0.002 : 1, inc = cabe < precisa ? Math.min(Math.asin(0.042 / precisa), Math.acos(Math.max(0.2, cabe / precisa))) : 0;
    /* [378ª] inclinada só para fora, a etiqueta das chaves de baixo da tampa atravessava o fundo da caixa menor: agora inclina até 4,2 cm e o resto deita de lado, para o meio da chapa */
    const vert = precisa * Math.cos(inc), deita = cabe < vert - 1e-6 ? Math.acos(Math.max(0.2, cabe / vert)) * (x < (cx || 0) ? 1 : -1) : 0;
    Q.sub(x, yTopo, z, { parte: 'chave:' + g.id, rx: -dir * inc, rz: deita }, (S) => {
      /* argola (no plano perpendicular à chapa, pendurada na ponta do gancho) */
      const ra = 0.0085; S.add(new T.TorusGeometry(ra, 0.0006, 6, 24), met, 0, -ra + 0.001, 0, c._deitada ? {} : { ry: 0.33 });   /* [378ª] "partes incoerentes": de topo para a chapa, a argola (17 mm) furava o fundo da caixa; no gancho de 3 mm ela encosta quase de face */   /* [278ª] chave avulsa deitada: a argola deita junto */
      const yA = -2 * ra + 0.001, rot = (r() - 0.5) * 0.35;
      /* etiqueta (porta-chaves plástico): bege translúcida com o papel, azul, ou nenhuma */
      if (ch.c === 'bege' || ch.c === 'azul') {
        S.sub(0, yA, dir * 0.002, { rz: rot }, (E) => {
          const sh = retArred(T, 0.024, 0.06, 0.011, 0, -0.03); sh.holes.push((() => { const p = new T.Path(); p.absarc(0, -0.006, 0.003, 0, Math.PI * 2, true); return p; })());
          const geo = new T.ExtrudeGeometry(sh, { depth: 0.003, bevelEnabled: false, curveSegments: 8 });
          E.add(geo, ch.c === 'azul' ? K.vidro(0x1e6fd9, 0.75) : K.vidro(0xe8c48a, 0.72), 0, 0, -0.0015);
          if (ch.c === 'bege' && c._etq) { const gm = new T.PlaneGeometry(0.018, 0.038), u = c._etq.uv(g); const at = gm.attributes.uv; for (let i = 0; i < at.count; i++) at.setXY(i, u[0] + at.getX(i) * u[2], u[1] + at.getY(i) * u[3]); E.add(gm, c._etq.mat, 0, -0.036, dir * 0.0017, dir < 0 ? { ry: Math.PI } : {}); }
          if (ch.c === 'azul' && ch.e) E.add(new T.PlaneGeometry(0.016, 0.03), K.papel(0xeaf2ff), 0, -0.036, dir * 0.0017, dir < 0 ? { ry: Math.PI } : {});
        });
      }
      /* a chave: cabeça + haste com segredo (yale) ou haste cruzada (tetra) */
      S.sub(0.002, yA, -dir * 0.0005, { rz: -rot * 0.6 }, (Kc) => {
        const tetra = ch.t === 'tetra', mat = tetra ? met : (r() < 0.5 ? lat : met);
        const cab = retArred(T, 0.024, 0.021, 0.008, 0, -0.011); cab.holes.push((() => { const p = new T.Path(); p.absarc(0, -0.0045, 0.0028, 0, Math.PI * 2, true); return p; })());
        Kc.add(new T.ExtrudeGeometry(cab, { depth: 0.0022, bevelEnabled: false, curveSegments: 8 }), mat, 0, 0, -0.0011);
        if (tetra) { Kc.caixa(0.004, 0.034, 0.004, 0, -0.038, 0, mat); Kc.caixa(0.0075, 0.03, 0.0015, 0, -0.04, 0, mat); Kc.caixa(0.0015, 0.03, 0.0075, 0, -0.04, 0, mat); }
        else { Kc.caixa(0.0065, 0.032, 0.002, 0.0006, -0.037, 0, mat); for (let i = 0; i < 5; i++) Kc.caixa(0.0028, 0.0035, 0.002, -0.0035, -0.026 - i * 0.0055, 0, mat, { rz: 0.7 }); }
        if (!tetra && r() < 0.3) Kc.caixa(0.021, 0.016, 0.0028, 0, -0.012, 0, K.plastico(0x141414, 0.6), { r: 0.005 });   /* cabeça plástica preta */
      });
    });
  }

  /* ─────────────── construção ─────────────── */
  function construir(P, c) {
    const { T, K, obj, W, H, D } = c, k = modeloDe(obj), m = M[k], d0 = dimsDe(k), chs = chavesDe(obj, k), gs = ganchos(k);
    const pint = matPintura(K), aco = K.metal(0xd7d4c6, 0.45), cro = K.metal(0xd6dadf, 0.22);
    /* atlas das etiquetas de papel (só as bege com texto) */
    const comPapel = gs.filter((g) => chs[g.id] && chs[g.id].c === 'bege');
    if (comPapel.length) { const lst = comPapel.map((g) => ({ n: g.n, e: chs[g.id].e || '', id: g.id })), t = texEtiquetas(T, lst), cols = 8, rows = Math.max(1, Math.ceil(lst.length / cols));
      c._etq = { mat: new T.MeshStandardMaterial({ map: t, roughness: 0.85 }), uv: (g) => { const i = lst.findIndex((x) => x.id === g.id), cc = i % cols, rr = Math.floor(i / cols); return [cc / cols, 1 - (rr + 1) / rows, 1 / cols, 1 / rows]; } }; }
    if (c.g) c.g.userData.objRef = obj;   /* [278ª] a mão (js/objetos/mao-itens.js) acha os ganchos vazios desta caixa */
    const raiz = P.sub(0, 0, 0, {}, (Q) => {
      const zB = -d0.d / 2, prof = m.boxP - RIM - TRANS, yC = m.lidH / 2, xc = -0.006;   /* caixa um pouco à esquerda: a dobradiça fica do lado direito */
      /* CAIXA: fundo, paredes (2 mm), transição de 2 mm e a saliência de 5 mm (boca mais estreita, a tampa encaixa por fora) */
      Q.add(placaArred(T, m.boxW, m.boxH, R0, ESP), pint, xc, yC, zB);
      Q.add(anel(T, m.boxW, m.boxH, ESP, R0, prof), pint, xc, yC, zB);
      Q.add(anel(T, m.boxW, m.boxH, ESP + TRANS, R0, TRANS), pint, xc, yC, zB + prof);
      Q.add(anel(T, m.boxW - 2 * TRANS, m.boxH - 2 * TRANS, ESP, R0 - TRANS, RIM), pint, xc, yC, zB + prof + TRANS);
      /* chapa onde a lingueta encaixa (à esquerda, no meio): 1,2 × 2,5 cm */
      Q.caixa(0.012, 0.025, 0.0015, xc - m.boxW / 2 + ESP + 0.0075 + 0.006, yC, zB + m.boxP - 0.01, aco, { ry: Math.PI / 2 });
      Q.caixa(0.0015, 0.025, 0.012, xc - m.boxW / 2 + ESP + 0.0008, yC, zB + m.boxP - 0.012, aco);
      /* chapas de chaves da caixa */
      const yTop0 = yC + m.boxH / 2 - 0.018, zFundo = zB + ESP;
      for (let ch = 0; ch < m.chapas; ch++) chapa(Q, c, m, xc, yTop0 - ch * (CH + m.gap), zFundo, 1, gs.filter((g) => g.lado === 'c' && g.chapa === ch), chs, pint, aco, yC - m.boxH / 2 + ESP);
      /* DOBRADIÇA (piano) do lado direito: aba da caixa com 5 partes; o pino passa pelas 9 */
      const xP = xc + m.boxW / 2 + 0.0035, zP = zB + prof + TRANS, L = m.dobr, nP = 9, lp = L / nP, rN = 0.0033;
      Q.caixa(0.0012, L, 0.019 - 2 * rN, xc + m.boxW / 2 + 0.0006, yC, zP - (0.019 - 2 * rN) / 2, aco);
      for (let i = 0; i < nP; i += 2) Q.cil(rN, rN, lp - 0.0006, xP, yC - L / 2 + lp * (i + 0.5), zP, aco, { seg: 12 });
      Q.cil(0.0012, 0.0012, L + 0.002, xP, yC, zP, cro, { seg: 8 });
      /* TAMPA: gira na dobradiça (abre para a direita) */
      Q.sub(xP, 0, zP, { movel: { chave: 'tampa', tipo: 'porta', eixo: 'y', angulo: 1.92, trava: 'trancada', rotulos: ['abrir a tampa', 'fechar a tampa'] } }, (Tq) => {
        const lx = -(xP - (xc + 0.0012)), zF = m.lidD;   /* centro da tampa em x (relativo ao pino) e frente */
        /* frente (chapa de 1 mm com as bordas arredondadas) + saia */
        Tq.add(placaArred(T, m.lidW - 0.012, m.lidH - 0.012, R0, 0.001, 0.006), pint, lx, yC, zF - 0.0072);
        Tq.add(anel(T, m.lidW + 0.002, m.lidH + 0.003, 0.001, R0 + 0.002, zF - 0.006), pint, lx, yC, 0);
        for (let i = 1; i < nP; i += 2) Tq.cil(rN, rN, lp - 0.0006, 0, yC - L / 2 + lp * (i + 0.5), 0, aco, { seg: 12 });
        Tq.caixa(0.0012, L, 0.019 - 2 * rN, lx + m.lidW / 2 + 0.0016, yC, (0.019 - 2 * rN) / 2 + rN, aco);
        /* FECHADURA (cilindro Ø 2,2 cm a lockTop de cima e 1,5 cm da lateral esquerda) */
        const xL = lx - m.lidW / 2 + LOCK_LAT + LOCK_R, yL = yC + m.lidH / 2 - m.lockTop - LOCK_R;
        Tq.sub(xL, yL, zF, { parte: 'fechadura' }, (F) => {
          F.cil(LOCK_R, LOCK_R, 0.003, 0, 0, 0.0005, cro, { rx: Math.PI / 2, seg: 24 });
          F.cil(LOCK_R * 0.72, LOCK_R * 0.72, 0.002, 0, 0, 0.0025, K.metal(0xb9bec4, 0.25), { rx: Math.PI / 2, seg: 20 });
          F.caixa(0.0016, 0.009, 0.001, 0, 0, 0.0036, K.plastico(0x0b0b0b, 0.8), { rz: obj && obj.trancada ? 0 : Math.PI / 2 });   /* entrada da chave (gira ao trancar) */
          F.cil(0.0085, 0.0085, 0.006, 0, 0, -0.004, cro, { rx: Math.PI / 2, seg: 6 });   /* porca sextavada por dentro */
          F.cil(0.006, 0.006, 0.016, 0, 0, -0.012, K.metal(0xa9adb3, 0.3), { rx: Math.PI / 2, seg: 16 });
          F.sub(0, 0, -0.019, { rz: obj && obj.trancada ? Math.PI / 2 : 0 }, (Cm) => Cm.caixa(0.012, 0.03, 0.002, 0, 0.012, 0, cro, { r: 0.002 }));   /* lingueta (cam): trancada aponta para a chapa da caixa */
        });
        /* chapas de chaves da tampa (por dentro: ganchos para −z) */
        const yT0 = yC + m.lidH / 2 - 0.02, zIn = zF - 0.0135;
        for (let ch = 0; ch < m.chapas; ch++) chapa(Tq, c, m, lx + 0.004, yT0 - ch * (CH + m.gap), zIn, -1, gs.filter((g) => g.lado === 't' && g.chapa === ch), chs, pint, aco, yC - m.lidH / 2 + 0.004);
      });
    });
    raiz.scale.set(W / d0.w, H / d0.h, D / d0.d);
  }

  /* ─────────────── interação no 3D (E) ─────────────── */
  function gravar(o, patch) {
    const ids = new Set(), V = window.View3D, MV = window.MapView;
    [V && V._map, MV && MV._map].forEach((map) => { if (!map || ids.has(map)) return; ids.add(map); (map.objects || []).forEach((x) => { if (x.id === o.id) Object.keys(patch).forEach((k) => { if (patch[k] === undefined) delete x[k]; else x[k] = JSON.parse(JSON.stringify(patch[k])); }); }); });
    Object.keys(patch).forEach((k) => { if (patch[k] === undefined) delete o[k]; else o[k] = JSON.parse(JSON.stringify(patch[k])); });
    try { const eng = V && V._engine; const oo = V && V._map && (V._map.objects || []).find((x) => x.id === o.id); if (eng && oo) eng.rebuildObjectIncremental(oo); } catch (e) { console.warn('[caixa de chaves]', e); }
    try { if (V && V._map && window.DB) DB.saveMap(V._map); } catch (e) { /* ignora */ }
  }
  const toast = (t) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: 1800 }); } catch (e) { /* ignora */ } };
  function ganchoInteracao() {
    const I = window.Interacao; if (!I || !I.registrar || I._cxch274) return !!(I && I._cxch274); I._cxch274 = true;
    I.registrar({ id: 'caixa-chaves', prioridade: 26, alvo(mi, view) {
      const o = mi.obj; if (!o || o.tipo !== TIPO || !mi.parte) return null; const k = modeloDe(o), gs = ganchos(k);
      if (mi.parte === 'fechadura') return { rotulo: o.trancada ? 'destrancar a caixa' : 'trancar a caixa', executar: () => { gravar(o, { trancada: !o.trancada }); toast(o.trancada ? '🔒 Caixa trancada' : '🔓 Caixa destrancada'); } };
      const [tp, id] = mi.parte.split(':'), g = gs.find((x) => x.id === id); if (!g || (tp !== 'chave' && tp !== 'gancho')) return null;
      const chs = Object.assign({}, chavesDe(o, k)), tem = chs[id];
      /* [278ª] "as chaves devem ser objetos do catálogo": E numa chave a tira do gancho e ela fica NA MÃO (js/objetos/mao-itens.js) — com ela
         na mão, E perto de um gancho vazio a pendura; longe, E a deixa no cenário como objeto 'chave' (Esc devolve ao gancho de origem) */
      if (tem && window.MaoItens) return { rotulo: 'pegar a chave ' + g.n + (tem.e ? ' (' + tem.e + ')' : ''), executar: () => {
        delete chs[id]; gravar(o, { chaves: chs });
        MaoItens.segurar(view || window.View3D, 'chave', { modelo: tem.t === 'tetra' ? 'tetra' : 'yale', chave: { e: tem.e || '', c: tem.c || 'bege', n: g.n, cod: tem.cod } }   /* [281ª] segredo da porta */, { desfazer: () => { const c2 = Object.assign({}, chavesDe(o, k)); c2[id] = tem; gravar(o, { chaves: c2 }); } });
      } };
      if (!tem && window.MaoItens && !(o.chavesFora || {})[id]) return { rotulo: 'gancho ' + g.n + ' vazio', executar: () => toast('Pegue uma chave (E nela) e, com ela na mão, aperte E perto do gancho para pendurá-la.') };
      if (tem) return { rotulo: 'tirar a chave ' + g.n + (tem.e ? ' (' + tem.e + ')' : ''), executar: () => { const fora = Object.assign({}, o.chavesFora || {}); fora[id] = tem; delete chs[id]; gravar(o, { chaves: chs, chavesFora: fora }); toast('🔑 Chave ' + g.n + ' retirada' + (tem.e ? ': ' + tem.e : '')); } };
      const volta = (o.chavesFora || {})[id] || { e: '', c: 'bege', t: 'yale' };
      return { rotulo: 'pendurar a chave ' + g.n, executar: () => { const fora = Object.assign({}, o.chavesFora || {}); delete fora[id]; chs[id] = volta; gravar(o, { chaves: chs, chavesFora: fora }); toast('🔑 Chave ' + g.n + ' pendurada'); } };
    } });
    return true;
  }
  if (!ganchoInteracao()) { document.addEventListener('DOMContentLoaded', ganchoInteracao); setTimeout(ganchoInteracao, 1500); }

  /* ─────────────── painel ─────────────── */
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
  function painel(obj) {
    const k = modeloDe(obj), m = M[k], chs = chavesDe(obj, k), gs = ganchos(k), aberta = !!(obj.abertos && obj.abertos.tampa);
    const linha = (g) => { const c = chs[g.id]; return '<div style="display:flex;gap:4px;align-items:center;margin:1px 0" title="Gancho ' + g.n + '"><label style="flex:0 0 46px;display:flex;gap:3px;align-items:center;font-size:12px"><input type="checkbox" data-cx="tem" data-id="' + g.id + '"' + (c ? ' checked' : '') + ' style="width:auto"><b>' + g.n + '</b></label>'
      + '<input type="text" data-cx="e" data-id="' + g.id + '" value="' + esc(c ? c.e : '') + '" placeholder="etiqueta" maxlength="24" style="flex:1;min-width:0"' + (c ? '' : ' disabled') + '>'
      + '<select data-cx="c" data-id="' + g.id + '" style="flex:0 0 74px"' + (c ? '' : ' disabled') + '>' + [['bege', 'bege'], ['azul', 'azul'], ['nenhuma', 'sem']].map(([v, t]) => '<option value="' + v + '"' + (c && c.c === v ? ' selected' : '') + '>' + t + '</option>').join('') + '</select>'
      + '<select data-cx="t" data-id="' + g.id + '" style="flex:0 0 64px"' + (c ? '' : ' disabled') + '><option value="yale"' + (c && c.t !== 'tetra' ? ' selected' : '') + '>yale</option><option value="tetra"' + (c && c.t === 'tetra' ? ' selected' : '') + '>tetra</option></select></div>'; };
    const bloco = (lado, tit) => '<details' + (lado === 'c' ? ' open' : '') + ' style="margin:4px 0"><summary style="cursor:pointer;font-size:12.5px"><b>' + tit + '</b> (' + gs.filter((g) => g.lado === lado && chs[g.id]).length + '/' + (m.chapas * m.ganchos) + ' chaves)</summary>' + gs.filter((g) => g.lado === lado).map(linha).join('') + '</details>';
    return '<div class="map-panel-section"><div class="map-panel-section-title">🔑 Caixa de chaves</div>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="cx-aberta" style="width:auto"' + (aberta ? ' checked' : '') + '><span>Tampa aberta</span></label>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="Trancada, a tampa não abre (no 3D: E na fechadura)"><input type="checkbox" id="cx-tranc" style="width:auto"' + (obj.trancada ? ' checked' : '') + '><span>Trancada</span></label>'
      + '<div style="display:flex;gap:4px;flex-wrap:wrap;margin:4px 0"><button type="button" class="btn sm" data-cxb="todas">Pendurar todas</button><button type="button" class="btn sm" data-cxb="nenhuma">Tirar todas</button><button type="button" class="btn sm" data-cxb="exemplo">Exemplo</button></div>'
      + '<div style="font-size:11px;opacity:.75">Cada gancho: chave pendurada, texto da etiqueta, cor da etiqueta (bege com papel, azul ou sem) e o tipo de chave. No 3D: E numa chave tira; E num gancho vazio pendura.</div>'
      + bloco('c', 'Caixa (' + gs.filter((g) => g.lado === 'c')[0].n + '–' + gs.filter((g) => g.lado === 'c').slice(-1)[0].n + ')') + bloco('t', 'Tampa (' + gs.filter((g) => g.lado === 't')[0].n + '–' + gs.filter((g) => g.lado === 't').slice(-1)[0].n + ')') + '</div>';
  }
  function wire(panel, obj, ctx, salvar) {
    const k = modeloDe(obj), q = (s) => panel.querySelector(s);
    const atual = () => JSON.parse(JSON.stringify(chavesDe(obj, k)));
    q('#cx-aberta') && q('#cx-aberta').addEventListener('change', (e) => { if (e.target.checked && obj.trancada) { e.target.checked = false; toast('🔒 Trancada — desmarque “Trancada” para abrir.'); return; } salvar({ abertos: Object.assign({}, obj.abertos || {}, { tampa: e.target.checked }) }); });   /* [278ª] trancada não abre */
    q('#cx-tranc') && q('#cx-tranc').addEventListener('change', (e) => salvar({ trancada: e.target.checked }));
    panel.querySelectorAll('[data-cxb]').forEach((b) => b.addEventListener('click', () => {
      const a = b.dataset.cxb; let n = {};
      if (a === 'todas') { const ch = atual(), fora = obj.chavesFora || {}; ganchos(k).forEach((g) => { n[g.id] = ch[g.id] || fora[g.id] || { e: '', c: 'bege', t: 'yale' }; }); }
      else if (a === 'exemplo') n = exemplo(k);
      salvar({ chaves: n });
    }));
    panel.querySelectorAll('[data-cx]').forEach((el) => el.addEventListener('change', () => {
      const id = el.dataset.id, f = el.dataset.cx, ch = atual();
      if (f === 'tem') { if (el.checked) ch[id] = (obj.chavesFora || {})[id] || { e: '', c: 'bege', t: 'yale' }; else delete ch[id]; }
      else if (ch[id]) ch[id] = Object.assign({}, ch[id], { [f]: el.value });
      salvar({ chaves: ch });
    }));
  }

  OD.registrar(TIPO, {
    rotulo: 'Caixa de chaves (claviculário de parede, aço bege)', padrao: 'maior', icone: '🔑', semEmpilhar: true,
    painelExtra: painel, wireExtra: wire,
    modelos: {
      maior: { rotulo: 'Caixa de chaves 48 chaves — 24 × 30 cm (6 chapas de 8 ganchos)', info: 'Tampa 24 × 30 × 2,7 cm; caixa 23,9 × 29,9 × 5,6 cm; dobradiça de 25 cm à direita; fechadura Ø 2,2 cm', ...dimsDe('maior'), y0: 1.4, build: construir },
      menor: { rotulo: 'Caixa de chaves 20 chaves — 16 × 19,9 cm (4 chapas de 5 ganchos)', info: 'Tampa 16 × 19,9 × 2,9 cm; caixa de 5 cm de profundidade; mesmo modelo da maior', ...dimsDe('menor'), y0: 1.4, build: construir },
    },
  });
  window.CaixaChaves = { M, ganchos, exemplo, dimsDe, chave, texEtiquetas, chavesDe, modeloDe, gravar };   /* [278ª] + chave/texEtiquetas/gravar (chave avulsa, js/objetos/mao-itens.js) */
})();
