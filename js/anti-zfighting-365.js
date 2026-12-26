/* =====================================================================================================================
 * js/anti-zfighting-365.js — [365ª rodada, lote 7] Z-FIGHTING RESIDUAL DOS GABINETES E PCs DETALHADOS (window.AntiZ365)
 *
 * Pedido: "Verifique os z-fightings residuais dos modelos mais elaborados e aplique as correções." (gabinetes/PCs, 13 modelos)
 *
 * Medição (detector novo, testes/zf.js: triângulos de malhas diferentes no mesmo plano — mesma normal, distância < 0,6 mm — que se sobrepõem):
 * os 13 detalhados tinham de 150 a 7 000 triângulos em conflito — etiquetas, grades e serigrafias coladas a 0,2–0,5 mm da chapa, a placa-mãe
 * com o desenho das trilhas no mesmo plano da placa, tampas laterais encostadas na moldura (Δ = 0) etc. São milhares de peças em 13
 * construtores; corrigir peça a peça deixaria sobras. A correção é GERAL e automática, na hora de montar o modelo detalhado:
 *  1) acha os pares de triângulos coplanares sobrepostos (hash por normal + ordenação pela distância do plano: O(n log n));
 *  2) em cada par, a peça que está mais para FORA (maior distância ao longo da normal) — ou, se estão no mesmo plano exato, a de menor área
 *     (a etiqueta/decalque) — ganha;
 *  3) quem ganha recebe um material com DESLOCAMENTO DE PROFUNDIDADE (polygonOffset, o "depth bias" dos motores de jogo) de 1 a 4 níveis,
 *     acima de quem perde; o desenho não muda de lugar, só deixa de "piscar".
 * Também vale para a "fotografia" que gera o modelo simplificado (o atlas sai sem as listras do z-fighting).
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.AntiZ365) return;
  const TIPOS = ['pc_gabinete', 'pc_escritorio', 'pc_casa', 'pc_casa_preto', 'pc_antigo', 'pc_laboratorio', 'pc_laboratorio_atx', 'workstation', 'pc_mini', 'gabinete', 'gabinete2'];
  const CLONES = new Map();   /* material.uuid + nível → material com polygonOffset */
  const STATS = { pares: 0, malhas: 0, ms: 0 };

  function matNivel(mt, n) {
    if (!mt || mt.polygonOffset) return mt; const k = mt.uuid + '|' + n; let c = CLONES.get(k);
    if (!c) { c = mt.clone(); c.polygonOffset = true; c.polygonOffsetFactor = -n; c.polygonOffsetUnits = -2 * n; c.userData = Object.assign({}, mt.userData, { antiZ365: n }); CLONES.set(k, c); }
    return c;
  }
  /* [372ª] memória dos resultados: assinatura = (conteúdo da geometria + matriz relativa à raiz) de cada malha, na ordem */
  const MEMO = new Map();
  function guardar(sig, niveis, pares) { MEMO.set(sig, { niveis, pares }); if (MEMO.size > 600) MEMO.delete(MEMO.keys().next().value); }
  function geoSig(g) {
    if (g.userData && g.userData.az372) return g.userData.az372;
    const P = g.attributes.position.array, I = g.index ? g.index.array : null, n = P.length, passo = Math.max(1, Math.floor(n / 600)); let a = n | 0;
    for (let i = 0; i < n; i += passo) a = (a * 31 + Math.round(P[i] * 10000)) | 0;
    const r = n + ':' + (I ? I.length : 0) + ':' + a; g.userData = g.userData || {}; g.userData.az372 = r; return r;
  }
  function assinatura(malhas, raiz) {
    try {
      const T = window.THREE, inv = new T.Matrix4().copy(raiz.matrixWorld).invert(), rel = new T.Matrix4();
      return malhas.map((m) => { rel.multiplyMatrices(inv, m.matrixWorld); return geoSig(m.geometry) + '@' + rel.elements.map((v) => Math.round(v * 1e4)).join(','); }).join(';');
    } catch (e) { return null; }
  }
  /** corrige z-fighting dentro de `raiz` (grupo já montado). tol em metros. Devolve o número de pares resolvidos. */
  function corrigir(raiz, T, tol) {
    if (!raiz || !T) return 0; tol = tol || 0.0006; const t0 = performance.now();
    const raizes = Array.isArray(raiz) ? raiz : [raiz], malhas = [];   /* várias raízes: o construtor pode pôr chassi, tampas e peças como irmãos */
    raizes.forEach((r) => { r.updateMatrixWorld(true); r.traverse((m) => { if (m.isMesh && !m.isInstancedMesh && m.geometry && m.geometry.attributes.position && !Array.isArray(m.material)) malhas.push(m); }); });
    if (malhas.length < 2) return 0;
    /* [372ª] "verificar gargalos [...] na abertura": com 5 km de distância, a montagem de dezenas de PCs iguais refazia esta varredura de
       triângulos para cada um (435 ms de CPU em 8 s no perfil). O resultado só depende das geometrias e das posições relativas das peças:
       fica guardado por essa assinatura e o segundo PC igual recebe os mesmos níveis na hora. */
    const sig = assinatura(malhas, raizes[0]); const ja = sig && MEMO.get(sig);
    if (ja) { ja.niveis.forEach(([mi, v]) => { const m = malhas[mi]; if (m) m.material = matNivel(m.material, v); }); STATS.memo = (STATS.memo || 0) + 1; return ja.pares; }
    const B = new Map(), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), e1 = new T.Vector3(), e2 = new T.Vector3(), n = new T.Vector3();
    malhas.forEach((m, mi) => {
      const g = m.geometry, p = g.attributes.position, ix = g.index, nt = ix ? ix.count / 3 : p.count / 3; if (nt > 60000) return;
      for (let t = 0; t < nt; t++) {
        const i0 = ix ? ix.getX(t * 3) : t * 3, i1 = ix ? ix.getX(t * 3 + 1) : t * 3 + 1, i2 = ix ? ix.getX(t * 3 + 2) : t * 3 + 2;
        a.fromBufferAttribute(p, i0).applyMatrix4(m.matrixWorld); b.fromBufferAttribute(p, i1).applyMatrix4(m.matrixWorld); c.fromBufferAttribute(p, i2).applyMatrix4(m.matrixWorld);
        e1.subVectors(b, a); e2.subVectors(c, a); n.crossVectors(e1, e2); const L = n.length(); if (L < 2e-8) continue; n.divideScalar(L);
        const k = Math.round(n.x * 40) * 10000 + Math.round(n.y * 40) * 100 + Math.round(n.z * 40); let lst = B.get(k); if (!lst) B.set(k, lst = []);
        lst.push({ mi, d: n.dot(a), nx: n.x, ny: n.y, nz: n.z, ar: L / 2, P: [a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z], x0: Math.min(a.x, b.x, c.x), x1: Math.max(a.x, b.x, c.x), y0: Math.min(a.y, b.y, c.y), y1: Math.max(a.y, b.y, c.y), z0: Math.min(a.z, b.z, c.z), z1: Math.max(a.z, b.z, c.z) });
      }
    });
    const dentro = (qx, qy, qz, P) => {   /* ponto dentro do triângulo (baricêntricas, margem de 2 %) */
      const v0x = P[6] - P[0], v0y = P[7] - P[1], v0z = P[8] - P[2], v1x = P[3] - P[0], v1y = P[4] - P[1], v1z = P[5] - P[2], v2x = qx - P[0], v2y = qy - P[1], v2z = qz - P[2];
      const d00 = v0x * v0x + v0y * v0y + v0z * v0z, d01 = v0x * v1x + v0y * v1y + v0z * v1z, d02 = v0x * v2x + v0y * v2y + v0z * v2z, d11 = v1x * v1x + v1y * v1y + v1z * v1z, d12 = v1x * v2x + v1y * v2y + v1z * v2z, den = d00 * d11 - d01 * d01;
      if (Math.abs(den) < 1e-16) return false; const u = (d11 * d02 - d01 * d12) / den, w = (d00 * d12 - d01 * d02) / den; return u > 0.02 && w > 0.02 && u + w < 0.98;
    };
    const algum = (A, Bt) => { const P = A.P, cx = (P[0] + P[3] + P[6]) / 3, cy = (P[1] + P[4] + P[7]) / 3, cz = (P[2] + P[5] + P[8]) / 3; if (dentro(cx, cy, cz, Bt.P)) return true; for (let v = 0; v < 3; v++) if (dentro(P[v * 3] + (cx - P[v * 3]) * 0.4, P[v * 3 + 1] + (cy - P[v * 3 + 1]) * 0.4, P[v * 3 + 2] + (cz - P[v * 3 + 2]) * 0.4, Bt.P)) return true; return false; };
    const arestas = new Map(); let pares = 0;   /* "ganha|perde" */
    B.forEach((L) => {
      if (L.length < 2) return; L.sort((x, y) => x.d - y.d);
      for (let i = 0; i < L.length; i++) {
        const A = L[i]; let vistos = 0;
        for (let j = i + 1; j < L.length && L[j].d - A.d < tol && vistos < 20000; j++) {
          const Bt = L[j]; if (Bt.mi === A.mi) continue; vistos++;
          if (Bt.x0 > A.x1 + tol || Bt.x1 < A.x0 - tol || Bt.y0 > A.y1 + tol || Bt.y1 < A.y0 - tol || Bt.z0 > A.z1 + tol || Bt.z1 < A.z0 - tol) continue;   /* caixas que nem se tocam */
          if (A.nx * Bt.nx + A.ny * Bt.ny + A.nz * Bt.nz < 0.999) continue;
          if (!algum(A, Bt) && !algum(Bt, A)) continue;
          const dd = Bt.d - A.d, ganha = dd > 1e-6 ? Bt.mi : (A.ar <= Bt.ar ? A.mi : Bt.mi), perde = ganha === A.mi ? Bt.mi : A.mi;
          const k = ganha + '|' + perde; if (!arestas.has(k) && !arestas.has(perde + '|' + ganha)) arestas.set(k, [ganha, perde]); pares++;
        }
      }
    });
    if (!arestas.size) { if (sig) guardar(sig, [], 0); return 0; }
    const nivel = new Map(); for (let it = 0; it < 5; it++) { let mudou = false; arestas.forEach(([g, p]) => { const v = Math.min(4, (nivel.get(p) || 0) + 1); if ((nivel.get(g) || 0) < v) { nivel.set(g, v); mudou = true; } }); if (!mudou) break; }
    nivel.forEach((v, mi) => { const m = malhas[mi]; m.material = matNivel(m.material, v); });
    if (sig) guardar(sig, [...nivel.entries()], pares);
    STATS.pares += pares; STATS.malhas += nivel.size; STATS.ms += performance.now() - t0;
    return pares;
  }
  function instalar(n) {
    const OT = window.ObjectTypes; if (!OT || !OT.get || !window.GabineteSimples365 || !(window.ObjDet && ObjDet.REG && ObjDet.REG.gabinete)) { if (n < 200) setTimeout(() => instalar(n + 1), 400); return; }
    TIPOS.forEach((t) => {
      const d = OT.get(t); if (!d || !d.buildMesh3D || d.buildMesh3D._antiZ365) return; const b0 = d.buildMesh3D;
      const nb = function (engine, obj) {
        const g = engine && engine._group, n0 = g ? g.children.length : 0, r = b0.apply(this, arguments);
        try { if (g && engine.mode !== 'wireframe' && !window.__semAntiZ365) { const T = engine.THREE; corrigir(g.children.slice(n0), T); } } catch (e) { console.warn('[AntiZ365]', e); }
        return r;
      };
      nb._antiZ365 = true; d.buildMesh3D = nb;
    });
  }
  instalar(0);
  window.AntiZ365 = { corrigir, TIPOS, STATS, instalar };
})();
