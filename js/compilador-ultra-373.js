/* =====================================================================================================================
 * js/compilador-ultra-373.js — [373ª rodada] ULTRAOTIMIZAÇÃO NO "🏗️ COMPILAR" DO VER EM 3D (window.CompiladorUltra373)
 *
 * Pedido (verbatim): "Pesquise, além do que já aprendemos e ficou nas pesquisas deixadas em outputs\assets, sobre maneiras de otimizar um
 * cenário com muitos objetos. Depois acrescente ao botão 'Compilar' do 'Ver em 3D' (que já tem várias funções para gerar um cenário
 * otimizado). Mesmo que demore muito, deve ser possível gerar um cenário ultraotimizado para aquele mapa específico. Deixe marcada como
 * padrão as configurações (no 'Compilar') para produzir o melhor desempenho possível em tempo de execução, mesmo demorando para construir
 * este mapa específico otimizado." (arquivo de passos do IF-mapa a 200 m: 1–5 fps, 803 chamadas, 373 mil triângulos, e 82 % do quadro no
 * DESENHO — `_presentFrame` 13,3 s de 16,2 s —, ou seja: a placa de vídeo, não o JavaScript.)
 *
 * O compilador da 354ª já fazia: fusão estática por região e material, instâncias, PVS por raios (células de visão), sombra congelada,
 * matrizes congeladas, shaders pré-compilados e vidros distantes opacos. Esta etapa roda DEPOIS dele, sobre as malhas compiladas, e ataca o
 * que sobra no desenho (nota de pesquisa 260):
 *  1. ILUMINAÇÃO ASSADA NOS VÉRTICES ("lightmap por vértice", como o bake de AO do glTF-pipeline da Cesium e o vertex AO): uma grade de voxels
 *     das superfícies opacas; de cada vértice sai um raio para o sol (sombra) e 6 raios no hemisfério da normal (oclusão ambiente, até 2,5 m);
 *     o resultado escurece a cor do vértice. Com isso as malhas compiladas deixam de projetar e receber a sombra em tempo real.
 *  2. SEM MAPA DE SOMBRA enquanto compilado (opcional, padrão ligado): a luz do sol para de desenhar o mapa de sombra — a passada extra de
 *     sombra (227 chamadas no print do pedido) some; o que é vivo (portas, PCs, carros) fica sem sombra.
 *  3. MATERIAIS LEVES: MeshStandard/MeshPhysical (PBR, várias texturas e contas por pixel) → MeshLambert com a mesma cor, textura,
 *     transparência e lado; o custo por pixel cai (o print do pedido mostra o quadro limitado pelo desenho).
 *  4. NÍVEIS DE DETALHE PRÉ-CALCULADOS (HLOD por região): cada malha compilada pesada ganha agora (não durante o passeio) os níveis de ~35 % e
 *     ~10 % dos triângulos (meshoptimizer, mesmos vértices, mesma cor assada) e o LodMalhas372 escolhe pelo tamanho na tela.
 *  Tudo volta como era em "↩️ Voltar ao modo edição".
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.CompiladorUltra373) return;
  const pausa = () => new Promise((r) => setTimeout(r, 0));
  const API = window.CompiladorUltra373 = { estat: {} };
  const PBR = (m) => m && (m.isMeshStandardMaterial || m.isMeshPhysicalMaterial || m.isMeshPhongMaterial);

  /* ───────── materiais ───────── */
  function paraLambert(T, m) {
    const n = new T.MeshLambertMaterial();
    ['color', 'emissive'].forEach((k) => { if (m[k] && n[k]) n[k].copy(m[k]); });
    ['map', 'alphaMap', 'emissiveMap', 'aoMap', 'lightMap'].forEach((k) => { if (m[k] !== undefined && k in n) n[k] = m[k]; });
    ['emissiveIntensity', 'aoMapIntensity', 'lightMapIntensity', 'opacity', 'transparent', 'alphaTest', 'side', 'depthWrite', 'depthTest', 'vertexColors', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits', 'fog', 'flatShading', 'visible', 'blending', 'colorWrite', 'toneMapped', 'name'].forEach((k) => { if (m[k] !== undefined && k in n) n[k] = m[k]; });
    n.userData = Object.assign({}, m.userData, { ultra373: true });
    return n;
  }

  /* ───────── grade de voxels das superfícies opacas ───────── */
  function opaco(m) { const L = Array.isArray(m) ? m : [m]; return L.every((x) => x && !x.transparent && x.opacity >= 0.99 && x.visible !== false && x.colorWrite !== false); }
  async function voxelizar(T, malhas, prog) {
    const lim = new T.Box3(), bb = new T.Box3();
    malhas.forEach((m) => { m.updateMatrixWorld(true); if (m.isInstancedMesh) { if (m.computeBoundingBox) m.computeBoundingBox(); if (m.boundingBox) lim.union(bb.copy(m.boundingBox).applyMatrix4(m.matrixWorld)); } else { const g = m.geometry; if (!g.boundingBox) g.computeBoundingBox(); lim.union(bb.copy(g.boundingBox).applyMatrix4(m.matrixWorld)); } });
    if (lim.isEmpty()) return null;
    lim.expandByScalar(1);
    const tam = lim.getSize(new T.Vector3()); let VX = 0.5; while ((tam.x / VX) * (tam.y / VX) * (tam.z / VX) > 64e6) VX *= 1.15;
    const nx = Math.ceil(tam.x / VX), ny = Math.ceil(tam.y / VX), nz = Math.ceil(tam.z / VX), x0 = lim.min.x, y0 = lim.min.y, z0 = lim.min.z;
    const vox = new Uint8Array(nx * ny * nz);
    const marca = (x, y, z) => { const ix = ((x - x0) / VX) | 0, iy = ((y - y0) / VX) | 0, iz = ((z - z0) / VX) | 0; if (ix < 0 || iy < 0 || iz < 0 || ix >= nx || iy >= ny || iz >= nz) return; vox[(iy * nz + iz) * nx + ix] = 1; };
    const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), M = new T.Matrix4(), MI = new T.Matrix4();
    let tq = performance.now(), nTri = 0;
    const tri = (P, I, s0, s1, e) => {
      for (let i = s0; i + 2 < s1; i += 3) {
        const i0 = I ? I.getX(i) : i, i1 = I ? I.getX(i + 1) : i + 1, i2 = I ? I.getX(i + 2) : i + 2;
        a.fromBufferAttribute(P, i0).applyMatrix4(e); b.fromBufferAttribute(P, i1).applyMatrix4(e); c.fromBufferAttribute(P, i2).applyMatrix4(e);
        const L = Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)), m = Math.max(1, Math.ceil(L / (VX * 0.5)));
        for (let p = 0; p <= m; p++) for (let q = 0; q <= m - p; q++) { const u = p / m, w = q / m; marca(a.x + (b.x - a.x) * u + (c.x - a.x) * w, a.y + (b.y - a.y) * u + (c.y - a.y) * w, a.z + (b.z - a.z) * u + (c.z - a.z) * w); }
        nTri++;
      }
    };
    for (let k = 0; k < malhas.length; k++) {
      const m = malhas[k]; if (!opaco(m.material)) continue;
      const g = m.geometry, P = g.attributes.position, I = g.index, cnt = I ? I.count : P.count, dr = g.drawRange, s0 = Math.max(0, dr.start || 0), s1 = Math.min(cnt, Number.isFinite(dr.count) ? s0 + dr.count : cnt);
      if (m.isInstancedMesh) { for (let j = 0; j < m.count; j++) { m.getMatrixAt(j, MI); M.multiplyMatrices(m.matrixWorld, MI); tri(P, I, s0, s1, M); } }
      else tri(P, I, s0, s1, m.matrixWorld);
      if (performance.now() - tq > 150) { tq = performance.now(); prog && prog('Iluminação assada: voxels ' + (k + 1) + ' de ' + malhas.length + ' malhas'); await pausa(); }
    }
    return { vox, nx, ny, nz, x0, y0, z0, VX, nTri };
  }
  /* raio marchando pela grade (passo de meio voxel): true = bateu em algo até `dist` */
  function bate(G, ox, oy, oz, dx, dy, dz, dist) {
    const passo = G.VX * 0.5, n = Math.ceil(dist / passo), V = G.VX, nx = G.nx, ny = G.ny, nz = G.nz, vox = G.vox;
    let x = ox, y = oy, z = oz; const sx = dx * passo, sy = dy * passo, sz = dz * passo;
    for (let i = 0; i < n; i++) {
      x += sx; y += sy; z += sz;
      const ix = ((x - G.x0) / V) | 0, iy = ((y - G.y0) / V) | 0, iz = ((z - G.z0) / V) | 0;
      if (ix < 0 || iy < 0 || iz < 0 || ix >= nx || iy >= ny || iz >= nz) return false;
      if (vox[(iy * nz + iz) * nx + ix]) return true;
    }
    return false;
  }
  /* 6 direções no hemisfério (z = normal), inclinadas ~45° e ~70° */
  const HEMI = (() => { const o = []; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + (i % 2 ? 0.5 : 0), el = i % 2 ? 0.35 : 0.85; const r = Math.cos(el); o.push([Math.cos(a) * r, Math.sin(a) * r, Math.sin(el)]); } return o; })();

  async function assarLuz(T, eng, malhas, G, O, prog) {
    const sd = eng._sunDir ? new T.Vector3(eng._sunDir.x, eng._sunDir.y, eng._sunDir.z).normalize() : new T.Vector3(0.4, 0.8, 0.3).normalize();
    const comSol = O.sombraSol !== false && sd.y > 0.05, escSom = 0.5, forcaAO = 0.55, distSol = 80, distAO = 2.5, off = G.VX * 1.25;
    const p = new T.Vector3(), nrm = new T.Vector3(), t1 = new T.Vector3(), t2 = new T.Vector3(), NM = new T.Matrix3();
    let nV = 0, nSom = 0, tq = performance.now(), total = 0;
    malhas.forEach((m) => { if (!m.isInstancedMesh) total += m.geometry.attributes.position.count; });
    for (let k = 0; k < malhas.length; k++) {
      const m = malhas[k], g = m.geometry, e = m.matrixWorld;
      if (m.isInstancedMesh) {
        /* instância: a geometria é a da peça original (compartilhada) — só a cor da instância é escurecida, pela sombra no centro dela */
        if (!comSol) continue; const MI = new T.Matrix4(), c = new T.Color(); if (!g.boundingSphere) g.computeBoundingSphere(); const bs = g.boundingSphere;
        const tinhaCor = !!m.instanceColor;   /* sem cor de instância: começa do branco (setColorAt cria o atributo zerado na 1ª chamada) */
        for (let j = 0; j < m.count; j++) {
          m.getMatrixAt(j, MI); p.copy(bs.center).applyMatrix4(MI).applyMatrix4(e); const r = bs.radius;
          const ox = p.x + sd.x * (r + off), oy = p.y + sd.y * (r + off), oz = p.z + sd.z * (r + off), som = bate(G, ox, oy, oz, sd.x, sd.y, sd.z, distSol);
          if (tinhaCor) m.getColorAt(j, c); else c.setRGB(1, 1, 1);
          if (som) { c.multiplyScalar(escSom + (1 - escSom) * 0.35); nSom++; }
          m.setColorAt(j, c);
        }
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
        continue;
      }
      const P = g.attributes.position; if (!g.attributes.normal) g.computeVertexNormals(); const N = g.attributes.normal, nv = P.count;
      let C = g.attributes.color;
      if (!C) { const arr = new Float32Array(nv * 3).fill(1); C = new T.BufferAttribute(arr, 3); g.setAttribute('color', C); }
      NM.getNormalMatrix(e); const cs = C.itemSize;
      for (let i = 0; i < nv; i++) {
        p.fromBufferAttribute(P, i).applyMatrix4(e); nrm.fromBufferAttribute(N, i).applyMatrix3(NM).normalize();
        const ox = p.x + nrm.x * off, oy = p.y + nrm.y * off, oz = p.z + nrm.z * off;
        let f = 1;
        if (comSol && nrm.dot(sd) > 0.02 && bate(G, ox, oy, oz, sd.x, sd.y, sd.z, distSol)) { f *= escSom; nSom++; }
        if (O.ao !== false) {
          /* base do hemisfério */
          if (Math.abs(nrm.y) < 0.9) t1.set(0, 1, 0).cross(nrm).normalize(); else t1.set(1, 0, 0).cross(nrm).normalize(); t2.crossVectors(nrm, t1);
          let oc = 0; for (let h = 0; h < 6; h++) { const d = HEMI[h], dx = t1.x * d[0] + t2.x * d[1] + nrm.x * d[2], dy = t1.y * d[0] + t2.y * d[1] + nrm.y * d[2], dz = t1.z * d[0] + t2.z * d[1] + nrm.z * d[2]; if (bate(G, ox, oy, oz, dx, dy, dz, distAO)) oc++; }
          f *= 1 - forcaAO * (oc / 6);
        }
        if (f < 0.999) { const o = i * cs; C.array[o] *= f; C.array[o + 1] *= f; C.array[o + 2] *= f; }
        nV++;
        if ((nV & 4095) === 0 && performance.now() - tq > 150) { tq = performance.now(); prog && prog('Iluminação assada: ' + Math.round(nV / Math.max(1, total) * 100) + ' % dos vértices'); await pausa(); }
      }
      C.needsUpdate = true;
      /* o material já vem da cópia com vertexColors (conv(…, vc)); malha compilada que não passou pela troca de material: cópia própria */
      const L = Array.isArray(m.material) ? m.material : [m.material]; if (L.some((mt) => mt && !mt.vertexColors)) { const nv = L.map((mt) => { if (!mt || mt.vertexColors) return mt; const c = mt.clone(); c.vertexColors = true; c.userData = Object.assign({}, c.userData, { ultra373: true }); (API._criados || []).push(c); return c; }); if (!m.userData.mat0_373) m.userData.mat0_373 = m.material; m.material = Array.isArray(m.material) ? nv : nv[0]; }
    }
    return { vertices: nV, sombreados: nSom, comSol };
  }

  /* ───────── 5. instâncias das peças vivas iguais (PCs de laboratório…) ─────────
     Medido no IF-mapa, olhando os blocos do alto: 912 das ~2.200 chamadas eram de 48 PCs de laboratório (modelo intermediário da 365ª:
     ~19 malhas por gabinete), que ficam "vivos" (abrem, ligam) e por isso fora da fusão. As malhas deles são as MESMAS em todos os PCs iguais
     (geometria e material compartilhados): cada parte vira uma InstancedMesh (19 chamadas para os 48). O PC que abrir, trocar de modelo ou
     se mexer sai da instância na hora e volta a ser desenhado sozinho (vigia a cada 0,3 s). */
  const PROTO_OBR = (T) => T.Mesh.prototype.onBeforeRender;
  function instanciavel(T, m) {
    if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || !m.geometry || !m.geometry.attributes || !m.geometry.attributes.position) return false;
    const u = m.userData || {}; if (u.assadorUiFolha || u.semAssar || u.inst373) return false;
    if (m.geometry.morphAttributes && Object.keys(m.geometry.morphAttributes).length) return false;
    if (m.onBeforeRender && m.onBeforeRender !== PROTO_OBR(T)) return false;
    const L = Array.isArray(m.material) ? m.material : [m.material];
    /* textura de canvas COMPARTILHADA (a mesma em 4+ peças) é estática do modelo (o grupo exige 4 iguais); tela com conteúdo próprio de cada PC
       tem textura só dela e nunca forma grupo */
    return L.every((mt) => mt && !(mt.map && mt.map.isVideoTexture));
  }
  function sigM(m) { const e = m.matrixWorld.elements; return e[12] + e[13] * 7 + e[14] * 13 + e[0] * 3 + e[5] * 5 + e[10] * 11 + e[2] * 17 + e[8] * 19; }
  async function instanciarVivos(st, T, O, prog) {
    const eng = st.eng, G = eng._group, grupos = new Map();
    const efetivo = (m, top) => { let p = m; while (p && p !== G) { const pu = p.userData || {}; if (p.visible === false && !pu.corte372 && pu.vivoCorte !== true) return false; p = p.parent; } return true; };
    st.itens.forEach((it) => {
      if (it.tipo !== 'vivo' || !it.malhas || !it.malhas.length) return;
      let top = it.malhas[0]; while (top.parent && top.parent !== G) top = top.parent; if (top.parent !== G) return;
      const tu = top.userData || {}; if (tu.lod351 || tu.oh350 || tu.hlodMembro) return;   /* LOD351/impostor trocam a visibilidade sozinhos: ficam como estão */
      const ref = (tu.pick && tu.pick.ref) || null; if (ref && ref.tipo && /^(robo|carro|onibus|pedestre|humanoide|elevador|ventilador|relogio|helicoptero|aviao|bicicleta|moto|animal|ave|inseto)/.test(ref.tipo)) return;
      it.malhas.forEach((m) => {
        if (!instanciavel(T, m) || !efetivo(m, top)) return;
        const k = m.geometry.uuid + '|' + (Array.isArray(m.material) ? m.material.map((x) => x.uuid).join(',') : m.material.uuid);
        let L = grupos.get(k); if (!L) { L = []; grupos.set(k, L); } L.push({ m, top });
      });
    });
    const lista = [], novas = []; let nC = 0;
    for (const [, L] of grupos) {
      if (L.length < 4) continue;
      const m0 = L[0].m, im = new T.InstancedMesh(m0.geometry, m0.material, L.length);
      L.forEach((e, i) => { e.m.updateMatrixWorld(true); im.setMatrixAt(i, e.m.matrixWorld); });
      im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere(); if (im.computeBoundingBox) im.computeBoundingBox();
      im.castShadow = false; im.receiveShadow = !!m0.receiveShadow; im.matrixAutoUpdate = false; im.updateMatrix();
      im.userData = { comp354: true, comp354Inst: true, inst373: true, semPick: true, semOrcamento: true, n: L.length };
      st.raiz.add(im); im.updateMatrixWorld(true); novas.push(im);
      L.forEach((e, i) => { const u = e.m.userData; u.inst373 = true; u.assadorUiFolha = true; e.m.visible = false; lista.push({ m: e.m, top: e.top, im, i, sig: sigM(e.m) }); nC++; });
    }
    if (!lista.length) return null;
    const Z = new T.Matrix4().makeScale(0, 0, 0);
    const soltar = (e) => { e.im.setMatrixAt(e.i, Z); e.im.instanceMatrix.needsUpdate = true; const u = e.m.userData; if (u.inst373) { delete u.inst373; delete u.assadorUiFolha; if (e.m.parent) e.m.visible = true; } };
    const vig = setInterval(() => {
      if (!st.ultra373 || st.raiz.parent !== eng.scene) { clearInterval(vig); return; }
      for (let j = lista.length - 1; j >= 0; j--) {
        const e = lista[j]; const fora = !e.m.parent || e.top.parent !== G || !e.m.userData.inst373;
        if (fora || sigM(e.m) !== e.sig) { soltar(e); lista.splice(j, 1); }
      }
    }, 300);
    return { lista, novas, vig, soltar, malhas: nC, chamadas: novas.length };
  }

  /* ───────── etapa principal (chamada pelo compilador depois da fusão/PVS) ───────── */
  API.rodar = async function (st, O, prog) {
    const eng = st.eng, T = st.T, t0 = performance.now(), E = API.estat = {};
    const p = (f, t) => { try { prog && prog(f, t); } catch (e) { /* ignora */ } };
    const malhas = st.raiz.children.filter((m) => m.isMesh && m.geometry && m.geometry.attributes && m.geometry.attributes.position);
    const desf = st.ultra373 = { mats: new Map(), criados: [], luz: null }; API._criados = desf.criados;
    /* materiais: cópia por material original (as malhas compiladas compartilham materiais por balde) */
    /* vc = a malha recebe a cor assada nos vértices. Uma cópia por material E por tipo de malha: a instância usa a geometria da peça original
       (sem cor por vértice) e muitas vezes o MESMO material da malha fundida — ligar vertexColors nele deixava as instâncias pretas (atributo
       de cor ausente = 0); visto nos telhados do IF-mapa. */
    const conv = (mt, vc) => {
      if (!mt) return mt; if (Array.isArray(mt)) return mt.map((x) => conv(x, vc));
      const cache = vc ? (desf.matsVC || (desf.matsVC = new Map())) : desf.mats;
      let n = cache.get(mt); if (n) return n;
      /* remendo de shader (variação por posição, textura de perto, recorte…): os genéricos ('void main', '#include <color_fragment>' etc.)
         existem também no Lambert e são copiados; os que dependem do PBR (rugosidade, metal, relevo POM) deixam o material como está */
      const obc = mt.onBeforeCompile && mt.onBeforeCompile !== T.Material.prototype.onBeforeCompile ? mt.onBeforeCompile : null;
      const pbrSo = obc && /roughness|metalness|uAltura316|clearcoat|transmission|sheen|iridescence|physical|normalMap|tBib296/i.test(String(obc));
      n = O.leve373 !== false && PBR(mt) && !pbrSo ? paraLambert(T, mt) : (vc ? mt.clone() : mt);
      if (vc && n !== mt) n.vertexColors = true;
      if (n !== mt && obc) { n.onBeforeCompile = obc; if (mt.customProgramCacheKey && mt.customProgramCacheKey !== T.Material.prototype.customProgramCacheKey) n.customProgramCacheKey = () => 'l373|' + mt.customProgramCacheKey(); }
      if (n !== mt) { n.userData = Object.assign({}, n.userData, { ultra373: true }); desf.criados.push(n); }
      cache.set(mt, n); return n;
    };
    if (O.leve373 !== false || O.assar373 !== false) {
      p(0.976, '🚀 Materiais leves (Lambert) nas malhas compiladas');
      st.itens.forEach((it) => { if (it.tipo !== 'malha') return; const o = it.obj, vc = O.assar373 !== false && !o.isInstancedMesh; if (!o.userData.mat0_373) o.userData.mat0_373 = o.material; o.material = conv(o.material, vc); if (it.mt) { it.mt0_373 = it.mt; it.mt = conv(it.mt, vc); } if (it.mo) { it.mo0_373 = it.mo; it.mo = conv(it.mo, vc); } });
      E.materiaisConvertidos = desf.criados.filter((m) => m.isMeshLambertMaterial).length;
    }
    if (O.assar373 !== false) {
      p(0.978, '🚀 Iluminação assada: montando a grade de voxels');
      /* a grade de voxels do PVS (mesmas superfícies que tapam a visão, 0,5 m) é reaproveitada: refazer pela amostragem dos triângulos levava minutos */
      const G = st.vox373 && st.vox373.vox ? Object.assign({ reuso: true }, st.vox373) : await voxelizar(T, malhas, (t) => p(0.978, t)); st.vox373 = null;
      if (G) {
        E.voxel = +G.VX.toFixed(2); E.grade = G.nx + '×' + G.ny + '×' + G.nz + (G.reuso ? ' (a do PVS)' : '');
        const sombras = ((window.MapConfig && MapConfig._cache) || {}).sombras3D;
        const r = await assarLuz(T, eng, malhas, G, { sombraSol: sombras !== 'desligadas', ao: true }, (t) => p(0.982, t));
        Object.assign(E, r);
        malhas.forEach((m) => { m.userData.cast0_373 = m.castShadow; m.userData.rec0_373 = m.receiveShadow; m.castShadow = false; m.receiveShadow = false; });
      }
    }
    if (O.semMapaSombra373 !== false) {
      const dl = eng._dirLight; if (dl && dl.castShadow) { desf.luz = dl; dl.castShadow = false; E.semMapaSombra = true; }
      /* qualquer mudança nas Configurações 3D chama _aplicarSombras, que religava a sombra do sol: enquanto compilado, ela fica desligada */
      if (dl && !Object.prototype.hasOwnProperty.call(eng, '_aplicarSombras')) { const ap0 = eng._aplicarSombras; eng._aplicarSombras = function () { const r = ap0.apply(this, arguments); if (this._dirLight && this._dirLight.castShadow) { desf.luz = this._dirLight; this._dirLight.castShadow = false; } return r; }; desf.apSombra = true; }
    }
    if (O.lod373 !== false && window.LodMalhas372 && LodMalhas372.preparar) {
      p(0.984, '🚀 Níveis de detalhe das malhas compiladas');
      let n = 0, tq = performance.now();
      for (let i = 0; i < malhas.length; i++) {
        const m = malhas[i]; if (m.isInstancedMesh) continue;
        try { if (LodMalhas372.preparar(m.geometry)) n++; } catch (e) { /* ignora */ }
        if (performance.now() - tq > 150) { tq = performance.now(); p(0.984, '🚀 Níveis de detalhe: ' + (i + 1) + ' de ' + malhas.length + ' malhas'); await pausa(); }
      }
      LodMalhas372.raizesExtras.add(st.raiz); desf.lod = true; E.niveis = n;
    }
    if (O.inst373 !== false) {
      p(0.986, '🚀 Instâncias das peças vivas iguais (PCs…)');
      try { const r = await instanciarVivos(st, T, O, prog); if (r) { desf.inst = r; E.instVivas = r.malhas; E.instChamadas = r.chamadas; } } catch (e) { E.instErro = String((e && e.message) || e); }
    }
    E.ms = Math.round(performance.now() - t0);
    return E;
  };
  /* ───────── volta ao modo edição ───────── */
  API.desfazer = function (st) {
    const d = st && st.ultra373; if (!d) return;
    st.itens.forEach((it) => { if (it.tipo !== 'malha') return; const o = it.obj; if (o.userData.mat0_373) { o.material = o.userData.mat0_373; delete o.userData.mat0_373; } if (it.mt0_373) { it.mt = it.mt0_373; delete it.mt0_373; } if (it.mo0_373) { it.mo = it.mo0_373; delete it.mo0_373; } });
    d.criados.forEach((m) => { try { m.dispose(); } catch (e) { /* ignora */ } });
    if (d.apSombra) { delete st.eng._aplicarSombras; try { st.eng._aplicarSombras(); } catch (e) { /* ignora */ } } else if (d.luz) d.luz.castShadow = true;
    if (d.inst) { clearInterval(d.inst.vig); d.inst.lista.forEach((e) => { const u = e.m.userData; if (u.inst373) { delete u.inst373; delete u.assadorUiFolha; if (e.m.parent) e.m.visible = true; } }); d.inst.novas.forEach((im) => { if (im.parent) im.parent.remove(im); try { im.dispose(); } catch (e) { /* ignora */ } }); }
    if (d.lod && window.LodMalhas372) LodMalhas372.raizesExtras.delete(st.raiz);
    st.ultra373 = null;
  };
})();
