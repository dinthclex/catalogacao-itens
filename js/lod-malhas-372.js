/* =====================================================================================================================
 * js/lod-malhas-372.js — [372ª rodada] LOD AUTOMÁTICO DAS MALHAS PESADAS PELO TAMANHO NA TELA (window.LodMalhas372)
 *
 * Pedido (literal): "Use distancias de renderização e plano de corte variados [...] 5000m [...] Pesquise sobre como as engines implementam
 * a respeito de cenários do mesmo tipo, cenários extensos [...] técnicas de renderização e otimização. Depois, implemente no projeto."
 *
 * CAUSA MEDIDA (bancada da 372ª): com a distância de 5 km, o IF-mapa com todas as camadas desenhava 1,3 milhão de triângulos olhando em
 * volta; as células assadas (malhas fundidas de dezenas de peças), os textos 3D (21 mil triângulos cada) e as obras grandes eram desenhados
 * com TODO o detalhe mesmo ocupando poucos pixels. O assar junta as chamadas de desenho, mas não diminui os triângulos.
 *
 * COMO AS ENGINES FAZEM: a malha tem níveis de detalhe escolhidos pelo TAMANHO NA TELA (Unity: LOD Group por "screen relative height";
 * Unreal: "Screen Size" de cada LOD e, nas células HLOD, malhas simplificadas/aproximadas geradas automaticamente). Aqui:
 *   • candidatas: malhas visíveis com ≥ `minTri` triângulos (padrão 3.000), sem esqueleto nem morph — inclusive as fundidas do 🔥 Assar.
 *     As malhas com muitas cópias iguais (instâncias) escolhem o nível cópia por cópia, em js/instancias-379.js [379ª];
 *   • tamanho na tela = raio da esfera envolvente ÷ distância. Acima de `tela1` (padrão 0,06): malha original. Entre `tela1` e `tela2`
 *     (0,02): nível 1 (~35 % dos triângulos, meshoptimizer "simplify", erro pequeno). Abaixo: nível 2 (~10 %, "simplifySloppy" — colapsa
 *     peças soltas, como a "malha aproximada" das HLODs);
 *   • os níveis reaproveitam os MESMOS vértices (só um índice novo — quase não gasta memória) e são calculados em segundo plano, uma malha
 *     por vez, com orçamento de tempo; os grupos de material (multi-material) são simplificados um a um e mantidos;
 *   • chegando perto, volta a malha original na hora (é a mesma geometria guardada). Picking, sombras e assar continuam iguais.
 * Configurações 3D › "🔻 LOD automático das malhas pesadas (372ª)".
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.LodMalhas372) return;
  const PADRAO = { ativo: true, minTri: 3000, tela1: 0.06, tela2: 0.02, razao1: 0.35, razao2: 0.1, orcamentoMs: 6, seccionar: true, instancias: true };   /* [379ª] instancias: js/instancias-379.js */
  const cfg = () => { const c = Object.assign({}, PADRAO, ((window.MapConfig && MapConfig._cache) || {}).lodMalhas372 || {});
    /* [375ª C] "Elementos longe: desligado" = malha completa a qualquer distância; com as superfícies juntas num buffer os níveis por malha não se aplicam */
    if ((window.Longe375 && Longe375.malhaCompleta()) || (window.Superficie375 && Superficie375.cfg().modo !== 'padrao')) c.ativo = false; return c; };
  const est = { candidatas: 0, n0: 0, n1: 0, n2: 0, prontas: 0, fila: 0, msUlt: 0, triPoupados: 0, falhas: 0 };
  const API = window.LodMalhas372 = { est, cfg, PADRAO, raizesExtras: new Set() };   /* [373ª] raizesExtras: malhas fora de _group (o compilado) também trocam de nível */
  const NIV = new WeakMap();   /* geometria ORIGINAL → { orig, n1, n2, tri, pend } */
  const DONO = new WeakMap();  /* malha → geometria original */
  let M = null, msP = null;
  function meshopt() { const MS = window.MeshoptSimplifier; if (!MS) return Promise.resolve(null); if (!msP) msP = MS.ready.then(() => { M = MS; return MS; }).catch(() => null); return msP; }
  meshopt();

  /** [378ª] a geometria de verdade da malha (sem o nível de detalhe que está na tela agora). Quem funde ou compara geometria usa esta: a planta assada a 5 m saía
   *  do nível de longe (288 dos 2.880 triângulos das folhas) e continuava pobre de perto; e a troca de nível parecia "a peça mudou" e refazia a célula. */
  API.original = (m) => { const g = m.geometry; return (g && g.userData && g.userData.lod372 && g._orig372) || g; };
  const triDe = (g) => Math.floor((g.index ? g.index.count : (g.attributes.position ? g.attributes.position.count : 0)) / 3);
  function candidata(m, c) {
    if (!m.isMesh || m.isSkinnedMesh || m.isInstancedMesh || !m.geometry || !m.geometry.attributes || !m.geometry.attributes.position) return false;
    const g = DONO.get(m) || m.geometry; if (g.morphAttributes && Object.keys(g.morphAttributes).length) return false;
    if (m.userData && (m.userData.semLod372 || m.userData.tile372 || m.userData.mundo372 || m.userData.mundo372agua)) return false; if (SEC.has(m)) return false;
    if (g.drawRange && g.drawRange.count !== Infinity && g.drawRange.count < (g.index ? g.index.count : g.attributes.position.count)) return false;   /* faixa parcial (peças "soltas" do assado): não mexe */
    if (m.userData && m.userData.minTri372) return triDe(g) >= m.userData.minTri372;   /* [375ª N] figuras em muitas peças articuladas */
    return triDe(g) >= Math.max(500, c.minTri * Math.min(1, API.escala || 1));   /* [373ª] com o orçamento de triângulos apertado, malhas menores também ganham níveis */
  }
  /** índice soldado por posição (as faces de uma caixa não compartilham vértices) → simplifica → índice de volta nos vértices originais */
  function nivel(g, razao, sloppy) {
    const P = g.attributes.position.array, nv = g.attributes.position.count, I0 = g.index ? g.index.array : null;
    const rep = new Int32Array(nv), solda = new Int32Array(nv), pos = []; let nw = 0;
    /* [375ª N] tabela numérica no lugar de um texto por vértice como chave (era o que mais demorava ao preparar os níveis) */
    let cap = 16; while (cap < nv * 2) cap *= 2; const tab = new Int32Array(cap).fill(-1), Q = new Int32Array(nv * 3), im = Math.imul;
    for (let i = 0; i < nv; i++) {
      const a = Math.round(P[i * 3] * 2000) | 0, b = Math.round(P[i * 3 + 1] * 2000) | 0, d = Math.round(P[i * 3 + 2] * 2000) | 0; let h = im(a, 73856093) ^ im(b, 19349663) ^ im(d, 83492791); h = (h ^ (h >>> 15)) & (cap - 1); let w = -1;
      while ((w = tab[h]) >= 0) { const j = w * 3; if (Q[j] === a && Q[j + 1] === b && Q[j + 2] === d) break; h = (h + 1) & (cap - 1); }
      if (w < 0) { w = nw++; tab[h] = w; Q[w * 3] = a; Q[w * 3 + 1] = b; Q[w * 3 + 2] = d; pos.push(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); rep[w] = i; } solda[i] = w;
    }
    /* [379ª] DEFEITO visto numa sala com 216 mesas: no nível de longe cada tampo saía com um degradê, claro de um lado e escuro do outro. CAUSA: num canto há um vértice por
       face (tampo, frente, lateral), e o nível reduzido usava sempre o primeiro deles: o tampo pegava a luz da lateral. Agora cada canto usa o vértice da própria face. */
    const N = g.attributes.normal, NA = N && N.array && !N.isInterleavedBufferAttribute && N.itemSize === 3 ? N.array : null, prox = NA ? new Int32Array(nv).fill(-1) : null, fim = NA ? new Int32Array(nw).fill(-1) : null; if (NA) for (let i = nv - 1; i >= 0; i--) { const w = solda[i]; prox[i] = fim[w]; fim[w] = i; }
    const posW = new Float32Array(pos), faixas = (g.groups && g.groups.length) ? g.groups : [{ start: 0, count: I0 ? I0.length : nv, materialIndex: 0 }];
    const saida = [], grupos = []; let st = 0;
    for (const gr of faixas) {
      const n = gr.count - (gr.count % 3); if (n < 3) continue; const sub = new Uint32Array(n);
      for (let t = 0; t < n; t++) sub[t] = solda[I0 ? I0[gr.start + t] : gr.start + t];
      const alvo = Math.max(3, Math.floor(n / 3 * razao) * 3);
      /* [375ª N] DEFEITO: o nível 2 (o de mais longe) nunca simplificou nada. CAUSA: simplifySloppy era chamado com 5 argumentos e a meshoptimizer do app
         pede 6 (o 4º é a trava de vértices) — ela recusava ("Assertion failed"), o erro era engolido e a malha INTEIRA ia para a tela justamente quando
         ficava pequena: o nível 1 desenhava 35 % e o 2, 100 %. Agora: simplificação que preserva a forma e, se ela não chegar perto do alvo, a aproximada. */
      let r = null; try { r = M.simplify(sub, posW, 3, alvo, sloppy ? 0.08 : 0.02, ['Prune']); } catch (e) { r = null; }
      if (sloppy && (!r || r[0].length > alvo * 2)) { try { const q = M.simplifySloppy(sub, posW, 3, null, alvo, 0.1); if (q && q[0].length >= 3 && (!r || q[0].length < r[0].length)) r = q; } catch (e) { est.falhas++; } }
      let ix = r ? r[0] : sub; if (!ix || ix.length < 3) ix = sub.slice(0, 3);
      if (!NA) for (let t = 0; t < ix.length; t++) saida.push(rep[ix[t]]);
      else for (let t = 0; t + 2 < ix.length; t += 3) {
        const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, ux = posW[b] - posW[a], uy = posW[b + 1] - posW[a + 1], uz = posW[b + 2] - posW[a + 2], vx = posW[c] - posW[a], vy = posW[c + 1] - posW[a + 1], vz = posW[c + 2] - posW[a + 2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        for (let k = 0; k < 3; k++) { let m = rep[ix[t + k]], md = -Infinity; for (let i = fim[ix[t + k]]; i >= 0; i = prox[i]) { const d = nx * NA[i * 3] + ny * NA[i * 3 + 1] + nz * NA[i * 3 + 2]; if (d > md + 1e-9) { md = d; m = i; } } saida.push(m); }
      }
      grupos.push([st, ix.length, gr.materialIndex]); st += ix.length;
    }
    const T = window.THREE, ng = new T.BufferGeometry();
    for (const nome in g.attributes) ng.setAttribute(nome, g.attributes[nome]);   /* MESMOS vértices: só o índice é novo */
    ng.setIndex(nv > 65535 ? new T.Uint32BufferAttribute(saida, 1) : new T.Uint16BufferAttribute(saida, 1));
    if (g.groups && g.groups.length) grupos.forEach(([s, c, mi]) => ng.addGroup(s, c, mi));
    ng.boundingSphere = g.boundingSphere ? g.boundingSphere.clone() : null; ng.boundingBox = g.boundingBox ? g.boundingBox.clone() : null; if (!ng.boundingSphere) ng.computeBoundingSphere();
    ng.userData = { lod372: true, de: g.uuid }; ng._orig372 = g;
    return ng;
  }
  /* ───────── SECCIONAR MALHAS LONGAS (estradas de quilômetros, muralhas, pontes) ─────────
     [372ª] CAUSA MEDIDA: na cidade de teste (22 avenidas de 3 km), 1,1 milhão de triângulos eram desenhados mesmo com a distância de 100 m —
     cada avenida é UMA malha de 3 km: o corte por campo de visão e pelo plano de corte trata a malha inteira (se um pedaço aparece, a malha
     toda vai para a placa de vídeo). Como as engines dividem o mundo em células (Unreal: World Partition; terreno em componentes), a malha
     longa vira PEDAÇOS de 100 m (filhos da própria malha, com os mesmos vértices e só um índice próprio): cada pedaço é cortado sozinho.
     A malha original continua no lugar (pais, visibilidade, mover, apagar e escolher funcionam igual) e só não desenha nada (drawRange 0);
     os pedaços herdam o userData (o clique e a mira continuam achando o objeto) e entram na lista de clique do motor. */
  const SEC = new WeakMap();   /* malha → { orig, proxy, pedacos[] } */
  function seccionavel(m, c) {
    if (!c.seccionar || !m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || !m.geometry || !m.geometry.attributes.position) return false;
    if (m.userData && (m.userData.tile372 || m.userData.semLod372 || m.userData.assadorMesh || m.userData.mundo372 || m.userData.mundo372agua)) return false;
    const g = SEC.has(m) ? SEC.get(m).orig : m.geometry; if (g.morphAttributes && Object.keys(g.morphAttributes).length) return false;
    if (triDe(g) < 6000) return false;
    const bs = g.boundingSphere || (g.computeBoundingSphere(), g.boundingSphere); if (!bs) return false;
    const e = m.matrixWorld.elements, sx = Math.hypot(e[0], e[1], e[2]); return bs.radius * sx >= 150;
  }
  function seccionar(eng, m) {
    const T = window.THREE, g = m.geometry, P = g.attributes.position, nv = P.count, I = g.index ? g.index.array : null, n = I ? I.length : nv;
    const e = m.matrixWorld.elements, grupos = (g.groups && g.groups.length) ? g.groups : [{ start: 0, count: n, materialIndex: 0 }];
    /* [372ª, 2ª medição] pedaços de 100 m numa avenida de 3 km eram ~30 chamadas de desenho por malha (a 5 km de distância a cidade passou de
       3.495 para 5.088 chamadas): o lado do pedaço agora cresce com o comprimento — no máximo ~12 pedaços por malha, nunca menos de 100 m */
    const raioMundo = (g.boundingSphere ? g.boundingSphere.radius : 0) * Math.hypot(e[0], e[1], e[2]), LADO = Math.max(100, raioMundo * 2 / 12);
    const cel = new Map();   /* "i,k" → Map(materialIndex → [índices]) */
    for (const gr of grupos) for (let t = gr.start; t + 2 < gr.start + gr.count; t += 3) {
      const a = I ? I[t] : t, b = I ? I[t + 1] : t + 1, c = I ? I[t + 2] : t + 2;
      const x = (P.getX(a) + P.getX(b) + P.getX(c)) / 3, y = (P.getY(a) + P.getY(b) + P.getY(c)) / 3, z = (P.getZ(a) + P.getZ(b) + P.getZ(c)) / 3;
      const wx = e[0] * x + e[4] * y + e[8] * z + e[12], wz = e[2] * x + e[6] * y + e[10] * z + e[14];
      const k = Math.floor(wx / LADO) + ',' + Math.floor(wz / LADO); let M2 = cel.get(k); if (!M2) cel.set(k, (M2 = new Map())); let L = M2.get(gr.materialIndex); if (!L) M2.set(gr.materialIndex, (L = [])); L.push(a, b, c);
    }
    if (cel.size < 2) return false;
    const pedacos = [];
    cel.forEach((M2) => {
      const idx = [], gs = []; let st = 0; M2.forEach((L, mi) => { for (let i = 0; i < L.length; i++) idx.push(L[i]); gs.push([st, L.length, mi]); st += L.length; });
      const ng = new T.BufferGeometry(); for (const nome in g.attributes) ng.setAttribute(nome, g.attributes[nome]);
      ng.setIndex(nv > 65535 ? new T.Uint32BufferAttribute(idx, 1) : new T.Uint16BufferAttribute(idx, 1)); if (g.groups && g.groups.length) gs.forEach(([a, b, mi]) => ng.addGroup(a, b, mi));
      const bb = new T.Box3(), v = new T.Vector3(); for (let i = 0; i < idx.length; i++) { v.fromBufferAttribute(P, idx[i]); bb.expandByPoint(v); } ng.boundingBox = bb; ng.boundingSphere = bb.getBoundingSphere(new T.Sphere());
      ng.userData = { lod372: true, sec372: true }; ng._orig372 = null;
      const pm = new T.Mesh(ng, m.material); pm.castShadow = m.castShadow; pm.receiveShadow = m.receiveShadow; pm.renderOrder = m.renderOrder; pm.frustumCulled = true;
      pm.userData = Object.assign({}, m.userData, { tile372: true, semLod372: true }); pm.matrixAutoUpdate = false; pm.updateMatrix();
      m.add(pm); pedacos.push(pm);
      if (eng._pickMeshes && eng._pickMeshes.indexOf(m) >= 0) eng._pickMeshes.push(pm);
    });
    const proxy = new T.BufferGeometry(); for (const nome in g.attributes) proxy.setAttribute(nome, g.attributes[nome]); if (g.index) proxy.setIndex(g.index); proxy.setDrawRange(0, 0);
    proxy.boundingSphere = g.boundingSphere; proxy.boundingBox = g.boundingBox; proxy.userData = { lod372: true, sec372: true }; proxy._orig372 = g;
    SEC.set(m, { orig: g, proxy, pedacos }); m.geometry = proxy; est.seccionadas = (est.seccionadas || 0) + 1; est.pedacos = (est.pedacos || 0) + pedacos.length;
    return true;
  }
  function desfazerSec(eng, m) {
    const S = SEC.get(m); if (!S) return; S.pedacos.forEach((pm) => { if (pm.parent) pm.parent.remove(pm); const pk = eng._pickMeshes; if (pk) { const i = pk.indexOf(pm); if (i >= 0) pk.splice(i, 1); } pm.geometry.dispose(); });
    if (m.geometry === S.proxy) m.geometry = S.orig; SEC.delete(m);
  }
  const SECLIST = new Set();
  function limparSec(eng) { SECLIST.forEach((m) => { let p = m, ok = false; while (p) { if (p === eng.scene) { ok = true; break; } p = p.parent; } if (!ok || (SEC.get(m) && m.geometry !== SEC.get(m).proxy)) { desfazerSec(eng, m); SECLIST.delete(m); } }); }
  /* [375ª N] a fila anda pelo que mais pesa e está na frente da câmera (antes: ordem da cena — as figuras diante de quem olha esperavam as de trás) */
  const fila = []; const naFila = new WeakSet(), ITEM = new WeakMap();
  function processarFila(c) {
    if (!M || !fila.length) return; const t0 = performance.now(); if (fila.length > 1) fila.sort((a, b) => (b.k || 0) - (a.k || 0));
    const orc = c.orcamentoMs * ((API.escala || 1) < 0.5 ? 4 : 1);   /* [375ª N] com o limite de triângulos estourado, os níveis ficam prontos 4× mais depressa: enquanto não ficam, o corte tira objetos da tela */
    while (fila.length && performance.now() - t0 < orc) {
      const { g, lv } = fila.shift(); naFila.delete(g); ITEM.delete(g); const L = NIV.get(g); if (!L || L[lv]) continue;
      try { L[lv] = nivel(g, lv === 'n1' ? c.razao1 : c.razao2, lv === 'n2'); est.prontas++; } catch (e) { L[lv] = 'falhou'; est.falhas++; }
    }
    est.msUlt = +(performance.now() - t0).toFixed(1); est.fila = fila.length;
  }
  /** [373ª] calcula AGORA os dois níveis de uma geometria (o 🏗️ Compilar prepara tudo antes do passeio). Devolve true se ficou com níveis. */
  API.preparar = function (g) {
    if (!M || !g || !g.attributes || !g.attributes.position) return false; const c = cfg();
    if (triDe(g) < c.minTri) return false;
    let L = NIV.get(g); if (!L) { L = { tri: triDe(g) }; NIV.set(g, L); }
    if (!L.n1) { try { L.n1 = nivel(g, c.razao1, false); est.prontas++; } catch (e) { L.n1 = 'falhou'; est.falhas++; } }
    if (!L.n2) { try { L.n2 = nivel(g, c.razao2, true); est.prontas++; } catch (e) { L.n2 = 'falhou'; est.falhas++; } }
    return L.n1 !== 'falhou';
  };
  /** [379ª] o nível `lv` ('n1'|'n2') de uma geometria que aparece em muitas cópias (js/instancias-379.js). Pronto: devolve; senão entra na mesma fila de
   *  segundo plano das malhas pesadas e devolve null (enquanto isso a cópia usa o que já existe). */
  API.nivelDe = function (g, lv, peso) {
    if (!M || !g || !g.attributes || !g.attributes.position) return null; let L = NIV.get(g); if (!L) { L = { tri: triDe(g) }; NIV.set(g, L); }
    const q = L[lv]; if (q) return q === 'falhou' ? null : q;
    if (!naFila.has(g)) { const it = { g, lv, k: peso || 0 }; fila.push(it); naFila.add(g); ITEM.set(g, it); } return null;
  };
  const _v = { x: 0, y: 0, z: 0 };
  function passo(eng) {
    const c = cfg(); if (!eng || !eng._group || !eng.camera3 || !window.THREE) return;
    const cam = eng.camera3.getWorldPosition(new THREE.Vector3());
    const dirV = eng.camera3.getWorldDirection(new THREE.Vector3());
    let nC = 0, n0 = 0, n1 = 0, n2 = 0, poup = 0;
    let nSec = 0;
    const visitar = (m) => {
      if (!(m.layers.mask & 1)) { if (SEC.has(m)) { desfazerSec(eng, m); SECLIST.delete(m); } const o = DONO.get(m); if (o && m.geometry !== o && m.geometry.userData && m.geometry.userData.lod372) m.geometry = o; return; }   /* [378ª] já está na malha da célula: não é desenhada, não precisa de nível */
      if (!c.ativo) { const o = DONO.get(m); if (o && m.geometry !== o) m.geometry = o; if (SEC.has(m)) { desfazerSec(eng, m); SECLIST.delete(m); } return; }
      if (SEC.has(m)) { if (!c.seccionar) { desfazerSec(eng, m); SECLIST.delete(m); } return; }
      if (!API._extra && nSec < 3 && seccionavel(m, c)) { nSec++; try { if (seccionar(eng, m)) { SECLIST.add(m); return; } } catch (e) { est.falhas++; } }
      /* a geometria foi trocada por outro código (objeto refeito no lugar)? a nova passa a ser a original */
      let orig = DONO.get(m); if (orig) { const L0 = NIV.get(orig); if (m.geometry !== orig && !(L0 && (m.geometry === L0.n1 || m.geometry === L0.n2))) { orig = m.geometry; DONO.set(m, orig); } } else { orig = m.geometry; DONO.set(m, orig); }
      if (!candidata(m, c)) { if (m.geometry !== orig) m.geometry = orig; return; } nC++;
      let L = NIV.get(orig); if (!L) { L = { tri: triDe(orig) }; NIV.set(orig, L); }
      const bs = orig.boundingSphere || (orig.computeBoundingSphere(), orig.boundingSphere); if (!bs) return;
      const e = m.matrixWorld.elements, sx = Math.hypot(e[0], e[1], e[2]), r = bs.radius * sx;
      let cx = bs.center.x, cy = bs.center.y, cz = bs.center.z; _v.x = e[0] * cx + e[4] * cy + e[8] * cz + e[12]; _v.y = e[1] * cx + e[5] * cy + e[9] * cz + e[13]; _v.z = e[2] * cx + e[6] * cy + e[10] * cz + e[14];
      const d = Math.max(0.01, Math.hypot(_v.x - cam.x, _v.y - cam.y, _v.z - cam.z) - r), tela = r / d;
      const esc373 = Math.max(0.05, API.escala || 1);   /* [373ª] orçamento de triângulos (js/orcamento-render-373.js): escala < 1 = o LOD entra mais cedo */
      let alvo = tela >= Math.min(c.tela1 / esc373, Math.max(c.tela1, 0.25)) ? 'orig' : tela >= Math.min(c.tela2 / esc373, Math.max(c.tela2, 0.1)) ? 'n1' : 'n2';   /* o que ocupa muito da tela (≥ 0,25) fica sempre com a malha original */
      if (alvo !== 'orig' && !L[alvo]) { const naFrente = (_v.x - cam.x) * dirV.x + (_v.y - cam.y) * dirV.y + (_v.z - cam.z) * dirV.z > -r; if (!naFila.has(orig)) { const it = { g: orig, lv: alvo, k: 0 }; fila.push(it); naFila.add(orig); ITEM.set(orig, it); } { const it = ITEM.get(orig); if (it) { it.lv = alvo; it.k = tela * L.tri * (naFrente ? 1 : 0.02); } } alvo = (alvo === 'n2' && L.n1 && L.n1 !== 'falhou') ? 'n1' : 'orig'; }
      if (L[alvo] === 'falhou') alvo = 'orig';
      const geo = alvo === 'orig' ? orig : L[alvo]; if (m.geometry !== geo) m.geometry = geo;
      if (alvo === 'orig') n0++; else if (alvo === 'n1') { n1++; poup += L.tri - triDe(geo); } else { n2++; poup += L.tri - triDe(geo); }
    };
    const rec = (o) => { if (!o.visible) return; if (o.isMesh) visitar(o); const ch = o.children; for (let i = 0; i < ch.length; i++) rec(ch[i]); };
    rec(eng._group);
    /* [373ª] raízes de fora do grupo do mapa (o compilado do 🏗️ Compilar): só troca de nível, nunca secciona */
    if (API.raizesExtras.size) { API._extra = true; try { API.raizesExtras.forEach((r) => { if (r.parent) rec(r); else API.raizesExtras.delete(r); }); } finally { API._extra = false; } }
    est.candidatas = nC; est.n0 = n0; est.n1 = n1; est.n2 = n2; est.triPoupados = poup; limparSec(eng);
    processarFila(c);
  }
  /* malhas já fora da cena: devolve a geometria original (quem descarta a malha libera a original) e solta os níveis */
  let tUlt = 0;
  function laco() {
    const V = window.View3D, E = V && V._engine; if (!E || !E._ready || !E._group) return;
    if (!M) { meshopt(); return; }
    const ag = performance.now(); if (ag - tUlt < 250) return; tUlt = ag;
    try { passo(E); } catch (e) { /* ignora */ }
  }
  (function gancho(n) { const ET = window.EnvironmentTimeSystem; if (!ET || !ET.porQuadro) { if (n < 300) setTimeout(() => gancho(n + 1), 300); return; } if (ET._lod372) return; ET._lod372 = true; ET.porQuadro.push(() => { try { laco(); } catch (e) { /* ignora */ } }); })(0);

  /* quem descarta a malha (assar de novo, sair do 3D) chama geometry.dispose() na geometria ATUAL: se for um nível, a original também deve ir */
  (function instalarDispose() {
    const T = window.THREE; if (!T || !T.BufferGeometry) { setTimeout(instalarDispose, 300); return; } const P = T.BufferGeometry.prototype; if (P.__lod372) return; P.__lod372 = true;
    const d0 = P.dispose;
    P.dispose = function () {
      const L = NIV.get(this);
      if (L) { NIV.delete(this); ['n1', 'n2'].forEach((k) => { const g = L[k]; if (g && g !== 'falhou') g.dispose(); }); }
      const u = this.userData;
      if (u && u.lod372) {   /* nível de LOD, pedaço ou "proxy" de malha seccionada: os vértices são da geometria original — libera só o que é dela */
        const a = this.attributes, ix = this.index, idxAlheio = u.sec372 && this.drawRange.count === 0;
        this.attributes = {}; if (idxAlheio) this.index = null; d0.call(this); this.attributes = a; this.index = ix;
        const o = this._orig372; if (o && !o.__disp372) { o.__disp372 = true; o.dispose(); }   /* a malha saiu de cena: a original vai junto */
        return;
      }
      return d0.apply(this, arguments);
    };
  })();

  // ───────────────────────── Configurações 3D ─────────────────────────
  function secao() {
    const ref = document.getElementById('mc-medidas372') || document.getElementById('mc-bancada372') || document.getElementById('mc-leve353'); if (!ref || document.getElementById('mc-lodmalhas372')) return;
    const c = cfg(), d = document.createElement('details'); d.id = 'mc-lodmalhas372'; d.style.cssText = 'margin-top:10px;padding:6px 8px;border:1px solid rgba(168,85,247,.55);border-radius:8px';
    const num = (k, v, a, b, st, t, tit) => '<label title="' + tit + '" style="display:flex;gap:6px;align-items:center;justify-content:space-between">' + t + ' <input type="number" data-lm372="' + k + '" value="' + v + '" min="' + a + '" max="' + b + '" step="' + st + '" style="width:80px"></label>';
    d.innerHTML = '<summary title="Malhas com muitos triângulos (células assadas, textos 3D, obras grandes) ganham versões simplificadas usadas quando ocupam pouco da tela — como o LOD por tamanho na tela da Unity e da Unreal."><b>🔻 LOD automático das malhas pesadas</b></summary>'
      + '<div style="display:flex;flex-direction:column;gap:6px;margin-top:6px;font-size:13px">'
      + '<label title="Desligado: toda malha é desenhada com o detalhe original em qualquer distância."><input type="checkbox" data-lm372="ativo"' + (c.ativo ? ' checked' : '') + '> Simplificar as malhas pesadas quando ficam pequenas na tela</label>'
      + '<label title="Malhas de mais de 150 m (estradas de quilômetros, muralhas, pontes) viram pedaços (100 m ou mais; até ~12 por malha) cortados um a um pelo campo de visão e pelo plano de corte."><input type="checkbox" data-lm372="seccionar"' + (c.seccionar ? ' checked' : '') + '> Dividir as malhas longas em pedaços (de 100 m ou mais)</label>'
      + '<label data-lm372-cop title="Mesas, computadores, cadeiras e outras peças iguais são desenhados numa malha só, com uma posição por cópia. Ligado: só as cópias que aparecem na tela vão para a placa de vídeo, e as de longe usam a versão com menos triângulos. Não se aplica com a célula única, que já tem os níveis dela."><input type="checkbox" data-lm372="instancias"' + (c.instancias !== false ? ' checked' : '') + '> Cópias iguais: desenhar só as que aparecem e simplificar as de longe</label>'
      + '<label title="Prédios, estradas e peças grandes que ficam além da distância de renderização (+20 %) saem da cena e voltam quando você se aproxima — antes elas nunca eram descarregadas e, andando por uma cidade grande, a memória só crescia (como o World Partition da Unreal)."><input type="checkbox" data-lm372g="descarregarEstruturas372"' + (((MapConfig._cache || {}).descarregarEstruturas372 !== false) ? ' checked' : '') + '> Descarregar estruturas além da distância visível</label>'
      + num('minTri', c.minTri, 200, 1000000, 100, 'A partir de (triângulos)', 'Só malhas com pelo menos este número de triângulos entram.')
      + num('tela1', c.tela1, 0.001, 1, 0.005, 'Tamanho na tela do nível 1', 'Raio ÷ distância abaixo do qual a malha usa o nível 1 (~35 % dos triângulos).')
      + num('tela2', c.tela2, 0.001, 1, 0.005, 'Tamanho na tela do nível 2', 'Raio ÷ distância abaixo do qual a malha usa o nível 2 (~10 %, aproximada).')
      + '<div data-lm372-est style="opacity:.8;font-size:12px"></div></div>';
    d.addEventListener('change', (e) => { const kg = e.target.dataset.lm372g; if (kg) { MapConfig.set({ [kg]: !!e.target.checked }); return; } const k = e.target.dataset.lm372; if (!k) return; const v = e.target.type === 'checkbox' ? e.target.checked : +e.target.value; MapConfig.set({ lodMalhas372: Object.assign({}, ((MapConfig._cache || {}).lodMalhas372) || {}, { [k]: v }) }); });
    ref.parentNode.insertBefore(d, ref.nextSibling);
    const vivo = setInterval(() => { const el = d.querySelector('[data-lm372-est]'); if (!el || !el.isConnected) { clearInterval(vivo); return; } const cop = d.querySelector('[data-lm372-cop]'), vale = !(window.CelulaUnica378 && CelulaUnica378.ativa()) && !(window.Superficie375 && Superficie375.cfg().modo !== 'padrao'); if (cop && cop._vale !== vale) { cop._vale = vale; cop.style.opacity = vale ? '' : '.45'; cop.querySelector('input').disabled = !vale; }   /* [379ª] */ const t = 'Malhas pesadas à vista: ' + est.candidatas + ' · originais ' + est.n0 + ' · nível 1: ' + est.n1 + ' · nível 2: ' + est.n2 + ' · triângulos poupados: ' + est.triPoupados.toLocaleString('pt-BR') + (est.fila ? ' · na fila: ' + est.fila : '') + (est.seccionadas ? ' · malhas longas divididas: ' + est.seccionadas + ' (' + est.pedacos + ' pedaços)' : '') + (window.Instancias379 && Instancias379.est.malhas ? ' · cópias iguais: ' + Instancias379.est.desenhadas + ' de ' + Instancias379.est.copias + ' desenhadas (' + Instancias379.est.triQuadro.toLocaleString('pt-BR') + ' de ' + Instancias379.est.triInteiro.toLocaleString('pt-BR') + ' triângulos)' : ''); if (el.textContent !== t) el.textContent = t; }, 1000);
  }
  setInterval(() => { try { secao(); } catch (e) { /* ignora */ } }, 900);
})();
