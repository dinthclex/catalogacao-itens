/**
 * js/celulas-juntas-379.js — [379ª] AS CÉLULAS DE UM MESMO MATERIAL NUMA CHAMADA DE DESENHO SÓ
 *
 * Pedido (26/12/2026): "Dedique-se as otimizações e correções do projeto."
 *
 * O QUE FOI MEDIDO (mapa de trabalho grande, 500 × 300, dez lugares): num lugar com 226 células à vista, o quadro levava 28 ms, dos quais 6 ms eram contas em JavaScript — e
 * quase todas se repetiam por célula: percorrer a malha, conferir o material, ligar os cinco vetores dela, enviar as matrizes, chamar o desenho. As mesmas faces com uma chamada por
 * material: 24 ms, com 1,6 a 2,7 ms de contas. Na placa por software (WARP, SwiftShader) cada chamada também custa caro do lado de lá.
 *
 * COMO FUNCIONA (é o "multi-draw indirect" com um vetor só, das engines que desenham a cena pela placa): cada material tem uma CALDEIRA, um conjunto de vetores grandes na placa. A
 * célula que aparece pela primeira vez tem os vértices e os índices copiados para um vão livre da caldeira do material dela; daí em diante ela não é mais desenhada sozinha. A escolha
 * do que se vê continua por célula e por bloco de 3 m (js/celula-unica-378.js: campo de visão, paredes na frente, nível de detalhe); aqui as faixas escolhidas de todas as células são
 * postas em ordem, das mais perto para as mais longe (vidro: o contrário), e seguem numa chamada (WEBGL_multi_draw).
 *
 *   • As malhas das células continuam na cena, com os dados delas na memória do navegador: clique, mira, limites por quadro, "tirar a peça que se mexe" e o 🔥 Assar não mudam. Só
 *     durante o desenho elas saem da camada da câmera, e voltam no fim.
 *   • Peça tirada da célula (porta que abre, objeto que se mexe): quem tira escreve no índice da célula; a versão do índice muda e só aquele trecho é reenviado.
 *   • Lâmpadas: a conta de luz pontual só é feita nas células que alguma lâmpada acesa alcança. Por isso cada caldeira tem duas malhas: sem luz e com luz.
 *   • Fica de fora (desenhada sozinha): célula com a malha trocada por outro módulo (caixas ao longe, material próprio), arame, material imposto à cena.
 *   • Contexto de vídeo perdido ou 3D reaberto: as caldeiras são refeitas a partir dos dados das células.
 *
 * Configuração: MapConfig celula378.juntar (ligado por padrão; Configurações 3D › Célula única › "Juntar as células do mesmo material num desenho só"). Depende de: js/lib three (r160), js/celula-unica-378.js. Carregar logo depois dela.
 */
(function () {
  'use strict';
  const est = { ativo: false, caldeiras: 0, celulas: 0, chamadas: 0, faixas: 0, mb: 0, enviadas: 0, reenvios: 0, cresceu: 0, erro: null };
  const ATR = [['position', 3, 12], ['aNor', 4, 4], ['aCor', 4, 4], ['uv', 2, 8], ['aExt', 4, 4]], K = 44;
  let T = null, R = null, gl = null, raiz = null, grupo = null, vao = null, posto = false, lixo = 0; const C = new Map(), masc = []; let REG = new WeakMap(); const tmp = { a: null };
  const cfg = () => (window.MapConfig && MapConfig._cache && MapConfig._cache.celula378) || {};

  /* ───────── vãos livres: lista em ordem de [início, tamanho] ───────── */
  function pegar(l, n) { let b = -1; for (let i = 0; i < l.length; i++) if (l[i][1] >= n && (b < 0 || l[i][1] < l[b][1])) b = i; if (b < 0) return -1; const q = l[b], s = q[0]; q[0] += n; q[1] -= n; if (!q[1]) l.splice(b, 1); return s; }
  function devolver(l, s, n) { if (!n) return; let i = 0; while (i < l.length && l[i][0] < s) i++; const a = l[i - 1], d = l[i]; if (a && a[0] + a[1] === s) { a[1] += n; if (d && a[0] + a[1] === d[0]) { a[1] += d[1]; l.splice(i, 1); } } else if (d && s + n === d[0]) { d[0] = s; d[1] += n; } else l.splice(i, 0, [s, n]); }

  /* ───────── a caldeira de um material ───────── */
  function caldeira(m) {
    const ch = m.material.uuid + (m.castShadow ? 's' : '') + (m.receiveShadow ? 'r' : ''); let c = C.get(ch); if (c) return c;
    c = { ch, mat: m.material, cast: m.castShadow, rec: m.receiveShadow, prof: m.customDepthMaterial, vidro: m.material.transparent === true, capV: 0, capI: 0, lV: [], lI: [], B: null, geo: null, usada: false, regs: new Set(), A: null, L: null, s: new Int32Array(256), n: new Int32Array(256), k: new Uint8Array(256), r: [], q: 0, comLuz: false };
    C.set(ch, c); return c;
  }
  function malha(c, luz) {
    const m = new T.Mesh(c.geo, c.mat); m.name = 'juntas379' + (luz ? '-luz' : ''); m.isBatchedMesh = true; m._matricesTexture = null; m._multiDrawStarts = new Int32Array(256); m._multiDrawCounts = new Int32Array(256); m._multiDrawCount = 0; m.frustumCulled = false; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.castShadow = c.cast; m.receiveShadow = c.rec; if (c.prof) m.customDepthMaterial = c.prof;
    m.raycast = () => {}; m.userData = { juntas379: true, semPick: true, semOrcamento: true, semLod372: true, skip2D: true }; m.onBeforeRender = (R0, cena, cam, geo, mat) => { c.usada = true; if (!luz && c.comLuz) separarLuz(c, cam); const u = mat.uniforms, v = R0.getRenderTarget() ? 1 : 0, l = luz ? 1 : 0; if (u && u.uLinear && (u.uLinear.value !== v || u.uLig.value !== l)) { u.uLinear.value = v; u.uLig.value = l; mat.uniformsNeedUpdate = true; } }; return m;
  }
  /** vetores maiores: os dados passam de um para o outro dentro da placa, sem voltar pelo JavaScript */
  function crescer(c, nv, ni) {
    const arr = (x, p) => Math.ceil(x / p) * p, fv = c.capV < 131072 ? 2 : 1.5, cv = arr(Math.max(c.capV * fv, c.capV + nv, 8192), 1024), ci = arr(Math.max(c.capI * fv, c.capI + ni, 24576), 3072), B = {}, V0 = gl.getParameter(gl.VERTEX_ARRAY_BINDING); if (!vao) vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    ATR.forEach(([nome, , by]) => { const b = B[nome] = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, cv * by, gl.DYNAMIC_DRAW); if (c.B) { gl.bindBuffer(gl.COPY_READ_BUFFER, c.B[nome]); gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.ARRAY_BUFFER, 0, 0, c.capV * by); } });
    const bi = B.ind = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bi); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ci * 4, gl.DYNAMIC_DRAW); if (c.B) { gl.bindBuffer(gl.COPY_READ_BUFFER, c.B.ind); gl.copyBufferSubData(gl.COPY_READ_BUFFER, gl.ELEMENT_ARRAY_BUFFER, 0, 0, c.capI * 4); est.cresceu++; }
    gl.bindBuffer(gl.COPY_READ_BUFFER, null); gl.bindBuffer(gl.ARRAY_BUFFER, null); gl.bindVertexArray(V0); soltarVetores(c); devolver(c.lV, c.capV, cv - c.capV); devolver(c.lI, c.capI, ci - c.capI); c.capV = cv; c.capI = ci; c.B = B;
    const g = new T.BufferGeometry(), F = gl.FLOAT, tp = { position: F, uv: F, aNor: gl.BYTE, aCor: gl.UNSIGNED_BYTE, aExt: gl.UNSIGNED_BYTE }; ATR.forEach(([nome, it, by]) => { const a = new T.GLBufferAttribute(B[nome], tp[nome], it, by / it, cv); a.normalized = tp[nome] !== F; g.setAttribute(nome, a); }); g.setIndex(new T.GLBufferAttribute(bi, gl.UNSIGNED_INT, 1, 4, ci));
    g.boundingSphere = new T.Sphere(new T.Vector3(), 1e9); g.boundingBox = new T.Box3(new T.Vector3(-1e6, -1e6, -1e6), new T.Vector3(1e6, 1e6, 1e6)); g.userData = { juntas379: true }; c.geo = g; c.usada = false; if (!c.A) { c.A = malha(c, false); c.L = malha(c, true); grupo.add(c.A, c.L); } c.A.geometry = c.L.geometry = g;
  }
  /** o three.js apaga os vetores quando a geometria que ele já desenhou é descartada; se ela nunca foi desenhada, apaga aqui */
  function soltarVetores(c) { if (!c.geo) return; if (!c.usada && c.B) Object.values(c.B).forEach((b) => gl.deleteBuffer(b)); c.geo.dispose(); c.geo = null; c.B = null; }
  const serve = (m) => { const g = m.geometry, a = g.attributes; return !!(g.index && a.position && a.aNor && a.aCor && a.uv && a.aExt && !a.aParte && a.position.array && g.index.array && m.material.wireframe !== true && !m.material.visible === false); };
  const versao = (g) => { const a = g.attributes; return a.position.version + a.aNor.version + a.aCor.version + a.uv.version + a.aExt.version; };
  function indices(c, r, de, n) { const a = r.geo.index.array, v0 = r.v0; if (!tmp.a || tmp.a.length < n) tmp.a = new Uint32Array(Math.max(n, 65536)); const t = tmp.a; for (let i = 0; i < n; i++) t[i] = a[de + i] + v0; gl.bindBuffer(gl.COPY_WRITE_BUFFER, c.B.ind); gl.bufferSubData(gl.COPY_WRITE_BUFFER, (r.i0 + de) * 4, t, 0, n); }
  function vertices(c, r) { const a = r.geo.attributes; ATR.forEach(([nome, , by]) => { gl.bindBuffer(gl.COPY_WRITE_BUFFER, c.B[nome]); gl.bufferSubData(gl.COPY_WRITE_BUFFER, r.v0 * by, a[nome].array); }); r.va = versao(r.geo); }
  function entrar(m) {
    const g = m.geometry, nv = g.attributes.position.count, ni = g.index.count, c = caldeira(m); if (!nv || !ni) return null; let v0 = c.capV ? pegar(c.lV, nv) : -1, i0 = v0 < 0 ? -1 : pegar(c.lI, ni); if (i0 < 0) { if (v0 >= 0) devolver(c.lV, v0, nv); crescer(c, nv, ni); v0 = pegar(c.lV, nv); i0 = pegar(c.lI, ni); }
    const r = { c, m, geo: g, mat: m.material, v0, nv, i0, ni, ver: g.index.version, va: 0, by: g.index.array.BYTES_PER_ELEMENT, luz: 0 }; r.fim = () => sair(r); g.addEventListener('dispose', r.fim); vertices(c, r); indices(c, r, 0, ni); c.regs.add(r); REG.set(m, r); est.enviadas++; return r;
  }
  function sair(r) { const c = r.c; r.geo.removeEventListener('dispose', r.fim); if (!c.regs.delete(r)) return; devolver(c.lV, r.v0, r.nv); devolver(c.lI, r.i0, r.ni); if (REG.get(r.m) === r) REG.delete(r.m); }
  function apagar(c, semGL) { [...c.regs].forEach(sair); if (semGL) { c.geo = null; c.B = null; } else soltarVetores(c); [c.A, c.L].forEach((m) => { if (m && m.parent) m.parent.remove(m); }); C.delete(c.ch); }
  function apagarTudo(semGL) { [...C.values()].forEach((c) => apagar(c, semGL)); if (vao && gl && !semGL) gl.deleteVertexArray(vao); vao = null; REG = new WeakMap(); }

  /* ───────── o quadro ───────── */
  function preparar(eng) {
    const R1 = eng.renderer; T = eng.THREE || window.THREE; if (R1 !== R) { apagarTudo(true); R = R1; gl = R.getContext(); raiz = null; if (!R.domElement.__juntas379) { R.domElement.__juntas379 = true; R.domElement.addEventListener('webglcontextrestored', () => { apagarTudo(true); }); } }
    if (raiz !== eng._as.raiz) { apagarTudo(false); raiz = eng._as.raiz; grupo = new T.Group(); grupo.name = 'juntas379'; grupo.matrixAutoUpdate = grupo.matrixWorldAutoUpdate = false; grupo.userData = { juntas379: true, semPick: true, skip2D: true }; }
    return typeof gl.copyBufferSubData === 'function' && !!R.extensions.get('WEBGL_multi_draw');
  }
  const ligado = () => cfg().juntar !== false;
  function faixa(c, r, s, n, d) {
    let q = c.q; if (q >= c.s.length) { const N = q * 2, a = new Int32Array(N), b = new Int32Array(N), k = new Uint8Array(N); a.set(c.s); b.set(c.n); k.set(c.k); c.s = a; c.n = b; c.k = k; }
    c.s[q] = (r.i0 + s) * 4; c.n[q] = n; let k = d > 1e5 ? K - 1 : Math.min(K - 2, (Math.log2(1 + d) * 6) | 0); if (c.vidro) k = K - 1 - k; c.k[q] = k; c.r[q] = r; c.q = q + 1;
  }
  const CT = new Int32Array(K + 1); let ORD = new Int32Array(256);
  /** em ordem de distância (contagem por faixas de distância, sem comparar um a um) e juntando as faixas vizinhas no vetor */
  function ordenar(c) {
    const q = c.q, k = c.k; if (ORD.length < q) ORD = new Int32Array(q * 2); CT.fill(0); for (let i = 0; i < q; i++) CT[k[i] + 1]++; for (let i = 0; i < K; i++) CT[i + 1] += CT[i]; for (let i = 0; i < q; i++) ORD[CT[k[i]]++] = i;
    const m = c.A; if (m._multiDrawStarts.length < q) { m._multiDrawStarts = new Int32Array(q * 2); m._multiDrawCounts = new Int32Array(q * 2); } const S = m._multiDrawStarts, N = m._multiDrawCounts, W = c.w && c.w.length >= q ? c.w : (c.w = new Array(q * 2)); let n = 0;
    for (let i = 0; i < q; i++) { const j = ORD[i], s = c.s[j], a = c.n[j]; if (n && S[n - 1] + N[n - 1] * 4 === s && (!c.comLuz || W[n - 1] === c.r[j])) { N[n - 1] += a; continue; } S[n] = s; N[n] = a; W[n++] = c.r[j]; } m._multiDrawCount = n; return n;
  }
  /** na hora de desenhar (as luzes do quadro já estão prontas): as células que alguma lâmpada acesa alcança passam para a malha com luz */
  function separarLuz(c, cam) {
    const A = c.A, L = c.L, n = A._multiDrawCount, al = window.CelulaUnica378 && CelulaUnica378._alcanca, u = c.mat.uniforms; c.comLuz = false; if (!al) return; if (L._multiDrawStarts.length < n) { L._multiDrawStarts = new Int32Array(n * 2); L._multiDrawCounts = new Int32Array(n * 2); } let a = 0, b = 0; const q = ++lixo;
    for (let i = 0; i < n; i++) { const r = c.w[i]; if (r.lq !== q) { r.lq = q; r.luz = al(u, r.geo, cam) ? 1 : 0; } const s = A._multiDrawStarts[i], k = A._multiDrawCounts[i]; if (r.luz) { L._multiDrawStarts[b] = s; L._multiDrawCounts[b++] = k; } else { A._multiDrawStarts[a] = s; A._multiDrawCounts[a++] = k; } } A._multiDrawCount = a; L._multiDrawCount = b;
  }
  const temLuz = (c) => { const u = c.mat.uniforms, acesa = (l) => l && l.color && l.color.r + l.color.g + l.color.b > 0; return !!(u && ((u.pointLights && u.pointLights.value && u.pointLights.value.some(acesa)) || (u.spotLights && u.spotLights.value && u.spotLights.value.some(acesa)))); };

  /** chamado de dentro do desenho (js/celula-unica-378.js), depois de as células escolherem o que mostrar e de os limites por quadro cortarem, antes de a cena ser percorrida */
  function antes(eng, cam) {
    if (posto) depois(); if (!eng._as || !eng._as.raiz || !ligado()) { if (est.ativo) { apagarTudo(false); raiz = null; est.ativo = false; } return; } if (!preparar(eng)) return; est.ativo = true;
    const F = raiz.children; let cel = 0; C.forEach((c) => { c.q = 0; });
    for (let i = 0; i < F.length; i++) {
      const m = F[i], L = m.userData.lod378; if (!L || !m.visible || !m.isBatchedMesh || !(m._multiDrawCount > 0) || !(m.layers.mask & 1)) continue;
      let r = REG.get(m); if (r && (r.geo !== m.geometry || r.mat !== m.material || r.c.cast !== m.castShadow || r.c.rec !== m.receiveShadow || m.material.wireframe === true)) { if (r.geo === m.geometry) sair(r); r = null; if (m.geometry.userData && m.geometry.userData.longe375) continue; }
      if (!r) { if (!serve(m)) continue; r = entrar(m); if (!r) continue; } const c = r.c, ix = r.geo.index;
      if (r.ver !== ix.version) { const F2 = ix.updateRanges; if (F2 && F2.length && F2.length < 40) F2.forEach((q) => indices(c, r, q.start, Math.min(q.count, r.ni - q.start))); else indices(c, r, 0, r.ni); if (F2) F2.length = 0; r.ver = ix.version; est.reenvios++; } if (r.va !== versao(r.geo)) vertices(c, r);
      const S = m._multiDrawStarts, N = m._multiDrawCounts, D = m._d379, by = L.by; for (let k = 0, n = m._multiDrawCount; k < n; k++) faixa(c, r, S[k] / by, N[k], D ? D[k] : 0); masc.push(m, m.layers.mask); m.layers.mask = 0; cel++;
    }
    let ch = 0, fx = 0, mb = 0; C.forEach((c) => { const v = c.q > 0; if (c.A) { c.A.visible = v; c.L.visible = false; } mb += c.capV * 32 + c.capI * 4; if (!v) { c.vazia = (c.vazia || 0) + 1; if (!c.regs.size && c.vazia > 600) apagar(c); return; } c.vazia = 0; c.comLuz = temLuz(c); fx += ordenar(c); ch++; if (c.comLuz) { c.L.visible = true; c.L._multiDrawCount = 0; ch++; } if (c.r.length > 4 * c.q + 512) c.r.length = c.q; });
    est.celulas = cel; est.chamadas = ch; est.faixas = fx; est.caldeiras = C.size; est.mb = mb / 1048576; if (!ch) return;
    grupo.matrixWorld.copy(raiz.matrixWorld); const p = cam.position; C.forEach((c) => { if (!c.A || !c.A.visible) return; c.A.matrixWorld.copy(raiz.matrixWorld); c.L.matrixWorld.copy(raiz.matrixWorld); if (c.vidro) { const e = cam.matrixWorld.elements; c.geo.boundingSphere.center.set(p.x - e[8] * 9e4, p.y - e[9] * 9e4, p.z - e[10] * 9e4); } }); F.push(grupo); grupo.parent = raiz; posto = true;
  }
  /** no fim do desenho: as células voltam para a camada da câmera e as caldeiras saem da cena (nenhum outro módulo as vê) */
  function depois() { for (let i = 0; i < masc.length; i += 2) masc[i].layers.mask = masc[i + 1]; masc.length = 0; if (posto) { posto = false; const F = raiz && raiz.children, i = F ? F.lastIndexOf(grupo) : -1; if (i >= 0) F.splice(i, 1); grupo.parent = null; } }

  window.CelulasJuntas379 = { antes, depois, est, ligado, apagarTudo: () => { apagarTudo(false); raiz = null; }, _caldeiras: C };
})();
