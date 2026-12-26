/* =====================================================================================================================
 * js/exportar-objeto.js — [322ª rodada, 02/11/2026] 📤 EXPORTAR OBJETO (window.ExportarObjeto).
 *
 * Pedido verbatim: "Sobre exportação de objetos, agora. Assim como é possível importar objetos, deve ser possível exportar objetos do
 * app também: o JSON do próprio app (deve ser reconhecido na importação) e os formatos de arquivos usados nos programas de edição e
 * modelagem 3D usados no mercado."
 *
 *  • Botão "📤 Exportar" ao lado do "📖 Documentação" no painel do objeto (2D) e no cartão do objeto (3D, Modo Edição); também
 *    ExportarObjeto.abrir(obj) por código e a partir da seleção do 2D.
 *  • Formatos:
 *      .json do app (catalogacao-objeto) — o objeto com TODAS as propriedades; se for um objeto importado (.obj), leva a malha junto.
 *          Reconhecido ao importar (janela Importar objeto, arrastar para o app): instala a malha, se houver, e cola o objeto no mapa.
 *      .glb / .gltf (glTF 2.0)  — Blender, 3ds Max, Maya, Cinema 4D, SketchUp (extensão), Unity/Unreal/Godot, three.js, Windows 3D Viewer.
 *      .obj + .mtl (zip)        — o formato mais aceito; cores e texturas no .mtl.
 *      .stl (binário, mm)       — impressão 3D (Cura, PrusaSlicer, Bambu Studio) e CAD.
 *      .ply (binário)           — com cores por vértice (MeshLab, CloudCompare, Blender).
 *      .dae (COLLADA 1.4.1)     — SketchUp, 3ds Max, Maya, Blender (antigo, mas muito aceito).
 *    (FBX é um formato fechado da Autodesk sem especificação pública: quem precisa de FBX abre o .glb no Blender e exporta.)
 *  • A malha é montada no mesmo "estúdio" da documentação (ObjDocs: Engine3D fora da tela) com as medidas e a configuração do objeto,
 *    em METROS, Y para cima, a base no chão (y = 0) e centrada em x/z. Instâncias (InstancedMesh) viram malhas comuns.
 *  • Rodando por um servidor, cada arquivo exportado também é guardado em storage/3d/exportados/ (sem duplicar conteúdo igual).
 * JavaScript global puro; sem dependências novas (o .zip usa o ArchiveCodec do app); funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const T_ = (m, o) => { try { window.Utils?.toast?.(m, o); } catch (e) { /* ignora */ } };
  const FORMATO_JSON = 'catalogacao-objeto';
  const nomeArq = (s) => (String(s || 'objeto').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'objeto').slice(0, 60);
  const rotulo = (obj) => {
    let r = null;
    try { const d = window.ObjDet?.REG?.[obj.tipo]; r = (d && (d.modelos?.[obj.modelo]?.rotulo || d.rotulo)) || window.Icons?.MAP_OBJECT_EXTRAS?.[obj.tipo]?.label || window.Icons?.LIBRARY?.[obj.tipo]?.label || window.NovosObjetos?.info?.(obj.tipo)?.nome; } catch (e) { r = null; }
    r = String(r || obj.nome || obj.tipo).replace(/\s*\(.*$/, '').trim();
    return r.length > 48 ? r.slice(0, 46) + '…' : r;
  };

  /* ------------------------------------------------ montar a malha ------------------------------------------------ */
  /** Monta o objeto no estúdio e devolve as partes: [{ nome, pos: Float32Array, nor, uv|null, idx: Uint32Array, mat }]. */
  async function montar(obj) {
    if (!window.ObjDocs || !ObjDocs._criarEstudio || !ObjDocs._cenaDe) throw new Error('o motor 3D não está nesta versão do app');
    const est = await ObjDocs._criarEstudio(96, 96, {});
    try {
      const E = est.engine, T = E.THREE;
      if (obj && obj.__pj) return await montarPeca(E, T, obj);   /* [325ª] porta / janela */
      const campos = JSON.parse(JSON.stringify(obj || {}));
      ['id', 'x', 'y', 'rot', 'rotacao', 'angulo', 'layerId', 'grupoId', '_sel'].forEach((k) => { delete campos[k]; });
      campos.elevacao = 0;
      try { if (window.ObjectAssets?.ensureModelLoaded) await ObjectAssets.ensureModelLoaded(obj.tipo); } catch (e) { /* segue */ }
      try { if (window.ObjMeshSource?.preload) await ObjMeshSource.preload(obj.tipo); } catch (e) { /* segue */ }
      const { mapa, obj: o2 } = ObjDocs._cenaDe(obj.tipo, obj.modelo, false, campos);
      try { if (window.ObjectAssets?.ensureMeshesReadyForMap) await ObjectAssets.ensureMeshesReadyForMap(mapa); } catch (e) { /* segue */ }
      E.setScene(mapa); await new Promise((r) => setTimeout(r, 30)); E.scene.updateMatrixWorld(true);
      const raizes = [];
      E.scene.traverse((n) => { const pk = n.userData && n.userData.pick; if (pk && pk.type === 'object' && (pk.ref === o2 || pk.id === o2.id)) raizes.push(n); });
      return extrair(T, raizes);
    } finally { est.dispose(); }
  }
  /** [325ª] Porta ou janela: montada solta no estúdio (sem parede), fechada, com as medidas e a configuração dela. */
  async function montarPeca(E, T, el) {
    const kind = el.__pj, c = JSON.parse(JSON.stringify(el)); delete c.__pj; delete c.parentWallId; delete c.posAoLongoDaParede;
    Object.assign(c, { id: 'exp325-' + kind, x: 0, y: 0, angulo: 0, anguloExtra: 0, elevacaoBase: 0, piso: 0, aberta: false, anguloAbertura: 0, anguloFolha2: 0, layerId: null });
    const mapa = { id: 'exp325', nome: 'Estúdio', bounds: { minX: -4, minY: -4, maxX: 4, maxY: 4 }, objects: [], walls: [], portas: kind === 'porta' ? [c] : [], janelas: kind === 'janela' ? [c] : [], alturaPiso: 2.8, layers: [] };
    E.setScene(mapa); await new Promise((r) => setTimeout(r, 30)); E.scene.updateMatrixWorld(true);
    const raizes = []; E.scene.traverse((n) => { const pk = n.userData && n.userData.pick; if (pk && pk.type === kind && pk.id === c.id && (n.isMesh || n.isInstancedMesh)) raizes.push(n); });
    return extrair(T, raizes);
  }
  function extrair(T, raizes) {
    {
      const vistos = new Set(), malhas = [];
      raizes.forEach((r) => r.traverse((n) => { if (vistos.has(n)) return; vistos.add(n); if ((n.isMesh || n.isInstancedMesh) && n.visible !== false && n.geometry && n.geometry.attributes.position) malhas.push(n); }));
      const partes = [];
      const m4 = new T.Matrix4();
      const add = (geo, mat, nome) => {
        let g = geo.index ? geo : geo;   // mantém índices quando existem
        const pos = g.attributes.position; if (!pos || pos.count < 3) return;
        let nor = g.attributes.normal; if (!nor) { g.computeVertexNormals(); nor = g.attributes.normal; }
        const uv = g.attributes.uv || null;
        let idx;
        if (g.index) idx = Uint32Array.from(g.index.array); else { idx = new Uint32Array(pos.count); for (let i = 0; i < pos.count; i++) idx[i] = i; }
        const P = new Float32Array(pos.count * 3), N = new Float32Array(pos.count * 3), U = uv ? new Float32Array(pos.count * 2) : null;
        for (let i = 0; i < pos.count; i++) { P[i * 3] = pos.getX(i); P[i * 3 + 1] = pos.getY(i); P[i * 3 + 2] = pos.getZ(i); N[i * 3] = nor.getX(i); N[i * 3 + 1] = nor.getY(i); N[i * 3 + 2] = nor.getZ(i); if (U) { U[i * 2] = uv.getX(i); U[i * 2 + 1] = uv.getY(i); } }
        partes.push({ nome, pos: P, nor: N, uv: U, idx, mat: infoMaterial(mat, T) });
      };
      malhas.forEach((m, k) => {
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        const contagem = m.isInstancedMesh ? m.count : 1;
        for (let inst = 0; inst < contagem; inst++) {
          const geo = m.geometry.clone();
          if (m.isInstancedMesh) { m.getMatrixAt(inst, m4); geo.applyMatrix4(m4); }
          geo.applyMatrix4(m.matrixWorld);
          const nome = (m.name || ('parte' + (k + 1))) + (contagem > 1 ? '_' + (inst + 1) : '');
          if (Array.isArray(m.material) && geo.groups && geo.groups.length && geo.index) {
            geo.groups.forEach((gr, gi) => {
              const sub = new T.BufferGeometry();
              Object.keys(geo.attributes).forEach((a) => sub.setAttribute(a, geo.attributes[a]));
              sub.setIndex(Array.from(geo.index.array.slice(gr.start, gr.start + gr.count)));
              add(sub, mats[gr.materialIndex] || mats[0], nome + '_' + gi);
            });
          } else add(geo, mats[0], nome);
        }
      });
      if (!partes.length) throw new Error('não encontrei a malha 3D deste objeto');
      /* base no chão e centrada em x/z */
      let mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
      partes.forEach((p) => { for (let i = 0; i < p.pos.length; i += 3) for (let a = 0; a < 3; a++) { const v = p.pos[i + a]; if (v < mn[a]) mn[a] = v; if (v > mx[a]) mx[a] = v; } });
      const cx = (mn[0] + mx[0]) / 2, cz = (mn[2] + mx[2]) / 2, y0 = mn[1];
      partes.forEach((p) => { for (let i = 0; i < p.pos.length; i += 3) { p.pos[i] -= cx; p.pos[i + 1] -= y0; p.pos[i + 2] -= cz; } });
      return { partes, medidas: { w: mx[0] - mn[0], h: mx[1] - mn[1], d: mx[2] - mn[2] } };
    }
  }
  const _png365 = new WeakMap();
  function infoMaterial(mat, T) {
    const m = mat || {};
    const cor = m.color && m.color.isColor ? [m.color.r, m.color.g, m.color.b] : (m.uniforms && m.uniforms.cor && m.uniforms.cor.value && m.uniforms.cor.value.isColor ? [m.uniforms.cor.value.r, m.uniforms.cor.value.g, m.uniforms.cor.value.b] : [0.7, 0.7, 0.72]);
    const em = m.emissive && m.emissive.isColor ? [m.emissive.r * (m.emissiveIntensity ?? 1), m.emissive.g * (m.emissiveIntensity ?? 1), m.emissive.b * (m.emissiveIntensity ?? 1)] : [0, 0, 0];
    let textura = null;
    try {
      const img = m.map && m.map.image;
      /* [365ª] a textura vira PNG UMA vez por imagem (antes: uma vez por PARTE — 66 codificações de PNG de até 1024² num gabinete) */
      if (img && typeof img === 'object' && _png365.has(img)) textura = _png365.get(img);
      else if (img && (img.width || img.videoWidth) > 1) {
        const w = Math.min(1024, img.width || img.videoWidth), h = Math.min(1024, img.height || img.videoHeight);
        const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h);
        textura = c.toDataURL('image/png'); try { _png365.set(img, textura); } catch (e2) { /* ignora */ }
      }
    } catch (e) { textura = null; }   // imagem de outra origem/sem leitura: fica só a cor
    return {
      nome: (m.name || '').replace(/[^A-Za-z0-9_-]/g, '_') || null, cor, opacidade: m.transparent ? (m.opacity ?? 1) : 1,
      metal: typeof m.metalness === 'number' ? m.metalness : 0, aspereza: typeof m.roughness === 'number' ? m.roughness : 0.7, emissiva: em, textura,
      duplo: m.side === T.DoubleSide,
    };
  }
  /** agrupa materiais iguais (nomes estáveis mat_1, mat_2…) */
  function materiais(partes) {
    const lista = [], chave = new Map();
    partes.forEach((p) => {
      const k = JSON.stringify([p.mat.cor.map((v) => v.toFixed(3)), p.mat.opacidade.toFixed(2), p.mat.metal.toFixed(2), p.mat.aspereza.toFixed(2), p.mat.emissiva.map((v) => v.toFixed(2)), p.mat.textura ? p.mat.textura.length + p.mat.textura.slice(-40) : '']);
      if (!chave.has(k)) { chave.set(k, lista.length); lista.push(Object.assign({}, p.mat, { id: 'mat_' + (lista.length + 1) })); }
      p.mi = chave.get(k);
    });
    return lista;
  }
  const hex = (c) => c.map((v) => Math.max(0, Math.min(255, Math.round(v * 255))).toString(16).padStart(2, '0')).join('');
  const b64aU8 = (d) => { const s = atob(d.slice(d.indexOf(',') + 1)); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
  const u8aB64 = (u) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
  const f6 = (v) => (Math.abs(v) < 1e-9 ? 0 : +v.toFixed(6));

  /* ------------------------------------------------ formatos ------------------------------------------------ */
  function paraOBJ(partes, base) {
    const mats = materiais(partes);
    let o = `# ${base}.obj — exportado pelo Catalogação de Itens (${new Date().toISOString()})\n# unidades: metros, Y para cima\nmtllib ${base}.mtl\n`;
    let vb = 1, tb = 1;
    partes.forEach((p) => {
      o += `o ${p.nome.replace(/\s+/g, '_')}\n`;
      for (let i = 0; i < p.pos.length; i += 3) o += `v ${f6(p.pos[i])} ${f6(p.pos[i + 1])} ${f6(p.pos[i + 2])}\n`;
      if (p.uv) for (let i = 0; i < p.uv.length; i += 2) o += `vt ${f6(p.uv[i])} ${f6(p.uv[i + 1])}\n`;
      for (let i = 0; i < p.nor.length; i += 3) o += `vn ${f6(p.nor[i])} ${f6(p.nor[i + 1])} ${f6(p.nor[i + 2])}\n`;
      o += `usemtl ${mats[p.mi].id}\n`;
      const fv = (i) => { const v = p.idx[i] + vb; return p.uv ? `${v}/${p.idx[i] + tb}/${v}` : `${v}//${v}`; };
      for (let i = 0; i + 2 < p.idx.length; i += 3) o += `f ${fv(i)} ${fv(i + 1)} ${fv(i + 2)}\n`;
      vb += p.pos.length / 3; if (p.uv) tb += p.uv.length / 2; else tb += 0;
    });
    let mtl = `# ${base}.mtl — Catalogação de Itens\n`; const texturas = [];
    mats.forEach((m) => {
      mtl += `\nnewmtl ${m.id}\nKa 0 0 0\nKd ${m.cor.map(f6).join(' ')}\nKs ${f6(m.metal * 0.5)} ${f6(m.metal * 0.5)} ${f6(m.metal * 0.5)}\nNs ${Math.round((1 - m.aspereza) * 200)}\nd ${f6(m.opacidade)}\n`;
      if (m.emissiva.some((v) => v > 0)) mtl += `Ke ${m.emissiva.map(f6).join(' ')}\n`;
      if (m.textura) { const n = `${base}_${m.id}.png`; mtl += `map_Kd ${n}\n`; texturas.push({ nome: n, dados: b64aU8(m.textura) }); }
    });
    return { obj: o, mtl, texturas };
  }
  function triangulos(partes, fn) {
    partes.forEach((p) => { for (let i = 0; i + 2 < p.idx.length; i += 3) fn(p, p.idx[i], p.idx[i + 1], p.idx[i + 2]); });
  }
  function paraSTL(partes, escala) {
    let n = 0; triangulos(partes, () => n++);
    const buf = new ArrayBuffer(84 + n * 50), dv = new DataView(buf);
    const cab = 'Catalogacao de Itens - STL binario (' + (escala === 1000 ? 'milimetros' : 'metros') + ', Z para cima)';
    for (let i = 0; i < 80; i++) dv.setUint8(i, i < cab.length ? cab.charCodeAt(i) & 127 : 32);
    dv.setUint32(80, n, true); let o = 84;
    /* STL de impressão 3D: Z para cima (x, -z, y) */
    const v = (p, i) => [p.pos[i * 3] * escala, -p.pos[i * 3 + 2] * escala, p.pos[i * 3 + 1] * escala];
    triangulos(partes, (p, a, b, c) => {
      const A = v(p, a), B = v(p, b), C = v(p, c);
      const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], w = [C[0] - A[0], C[1] - A[1], C[2] - A[2]];
      let nx = u[1] * w[2] - u[2] * w[1], ny = u[2] * w[0] - u[0] * w[2], nz = u[0] * w[1] - u[1] * w[0]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      [nx, ny, nz].concat(A, B, C).forEach((x) => { dv.setFloat32(o, x, true); o += 4; }); dv.setUint16(o, 0, true); o += 2;
    });
    return buf;
  }
  function paraPLY(partes) {
    let nv = 0, nf = 0; partes.forEach((p) => { nv += p.pos.length / 3; nf += Math.floor(p.idx.length / 3); });
    const cab = `ply\nformat binary_little_endian 1.0\ncomment Catalogacao de Itens (metros, Y para cima)\nelement vertex ${nv}\nproperty float x\nproperty float y\nproperty float z\nproperty float nx\nproperty float ny\nproperty float nz\nproperty uchar red\nproperty uchar green\nproperty uchar blue\nelement face ${nf}\nproperty list uchar int vertex_indices\nend_header\n`;
    const c8 = new TextEncoder().encode(cab), buf = new ArrayBuffer(c8.length + nv * 27 + nf * 13), dv = new DataView(buf);
    new Uint8Array(buf).set(c8); let o = c8.length;
    partes.forEach((p) => { const cor = p.mat.cor.map((x) => Math.max(0, Math.min(255, Math.round(x * 255)))); for (let i = 0; i < p.pos.length / 3; i++) { for (let a = 0; a < 3; a++) { dv.setFloat32(o, p.pos[i * 3 + a], true); o += 4; } for (let a = 0; a < 3; a++) { dv.setFloat32(o, p.nor[i * 3 + a], true); o += 4; } cor.forEach((x) => { dv.setUint8(o, x); o++; }); } });
    let base = 0;
    partes.forEach((p) => { for (let i = 0; i + 2 < p.idx.length; i += 3) { dv.setUint8(o, 3); o++; for (let a = 0; a < 3; a++) { dv.setInt32(o, p.idx[i + a] + base, true); o += 4; } } base += p.pos.length / 3; });
    return buf;
  }
  function paraGLTF(partes, base, binario) {
    const mats = materiais(partes);
    const bin = []; let tam = 0;
    const bufferViews = [], accessors = [], meshes = [], nodes = [], images = [], textures = [], samplers = [];
    const alinha = () => { const pad = (4 - (tam % 4)) % 4; if (pad) { bin.push(new Uint8Array(pad)); tam += pad; } };
    const view = (u8, alvo) => { alinha(); bufferViews.push(Object.assign({ buffer: 0, byteOffset: tam, byteLength: u8.byteLength }, alvo ? { target: alvo } : {})); bin.push(u8); tam += u8.byteLength; return bufferViews.length - 1; };
    const acc = (arr, tipo, comp, alvo, minmax) => {
      const bv = view(new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength), alvo);
      const a = { bufferView: bv, componentType: comp, count: arr.length / ({ SCALAR: 1, VEC2: 2, VEC3: 3 }[tipo]), type: tipo };
      if (minmax) { const n = 3, mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < arr.length; i += n) for (let k = 0; k < n; k++) { mn[k] = Math.min(mn[k], arr[i + k]); mx[k] = Math.max(mx[k], arr[i + k]); } a.min = mn; a.max = mx; }
      accessors.push(a); return accessors.length - 1;
    };
    const materials = mats.map((m) => {
      const mm = { name: m.id, pbrMetallicRoughness: { baseColorFactor: [m.cor[0], m.cor[1], m.cor[2], m.opacidade], metallicFactor: m.metal, roughnessFactor: m.aspereza }, doubleSided: !!m.duplo };
      if (m.opacidade < 1) mm.alphaMode = 'BLEND';
      if (m.emissiva.some((v) => v > 0)) mm.emissiveFactor = m.emissiva.map((v) => Math.min(1, v));
      if (m.textura) {
        if (!samplers.length) samplers.push({ magFilter: 9729, minFilter: 9987, wrapS: 10497, wrapT: 10497 });
        const u8 = b64aU8(m.textura);
        images.push(binario ? { bufferView: view(u8), mimeType: 'image/png' } : { uri: m.textura });
        textures.push({ sampler: 0, source: images.length - 1 });
        mm.pbrMetallicRoughness.baseColorTexture = { index: textures.length - 1 };
      }
      return mm;
    });
    partes.forEach((p) => {
      const attrs = { POSITION: acc(p.pos, 'VEC3', 5126, 34962, true), NORMAL: acc(p.nor, 'VEC3', 5126, 34962) };
      if (p.uv) attrs.TEXCOORD_0 = acc(p.uv, 'VEC2', 5126, 34962);
      meshes.push({ name: p.nome, primitives: [{ attributes: attrs, indices: acc(p.idx, 'SCALAR', 5125, 34963), material: p.mi, mode: 4 }] });
      nodes.push({ name: p.nome, mesh: meshes.length - 1 });
    });
    alinha();
    const corpo = new Uint8Array(tam); let o = 0; bin.forEach((u) => { corpo.set(u, o); o += u.byteLength; });
    const g = { asset: { version: '2.0', generator: 'Catalogação de Itens — exportar objeto' }, scene: 0, scenes: [{ name: base, nodes: [nodes.length] }],
      nodes: nodes.concat([{ name: base, children: nodes.map((n, i) => i) }]), meshes, materials, accessors, bufferViews,
      buffers: [binario ? { byteLength: tam } : { byteLength: tam, uri: 'data:application/octet-stream;base64,' + u8aB64(corpo) }] };
    if (images.length) { g.images = images; g.textures = textures; g.samplers = samplers; }
    if (!binario) return JSON.stringify(g);
    let js = new TextEncoder().encode(JSON.stringify(g)); const pj = (4 - (js.length % 4)) % 4; if (pj) { const t = new Uint8Array(js.length + pj); t.set(js); t.fill(32, js.length); js = t; }
    const total = 12 + 8 + js.length + 8 + corpo.length, out = new ArrayBuffer(total), dv = new DataView(out), u = new Uint8Array(out);
    dv.setUint32(0, 0x46546C67, true); dv.setUint32(4, 2, true); dv.setUint32(8, total, true);
    dv.setUint32(12, js.length, true); dv.setUint32(16, 0x4E4F534A, true); u.set(js, 20);
    dv.setUint32(20 + js.length, corpo.length, true); dv.setUint32(24 + js.length, 0x004E4942, true); u.set(corpo, 28 + js.length);
    return out;
  }
  function paraDAE(partes, base) {
    const mats = materiais(partes), x = (s) => esc(s);
    const fl = (arr) => Array.from(arr, (v) => f6(v)).join(' ');
    let fx = '', ml = '', geo = '', nos = '';
    mats.forEach((m) => {
      fx += `<effect id="${m.id}-fx"><profile_COMMON><technique sid="common"><phong><emission><color>${m.emissiva.map(f6).join(' ')} 1</color></emission><diffuse><color>${m.cor.map(f6).join(' ')} 1</color></diffuse><shininess><float>${Math.round((1 - m.aspereza) * 100)}</float></shininess><transparency><float>${f6(m.opacidade)}</float></transparency></phong></technique></profile_COMMON></effect>`;
      ml += `<material id="${m.id}" name="${m.id}"><instance_effect url="#${m.id}-fx"/></material>`;
    });
    partes.forEach((p, k) => {
      const id = 'g' + k, nv = p.pos.length / 3, nt = Math.floor(p.idx.length / 3);
      const ps = Array.from(p.idx.subarray(0, nt * 3), (v) => v + ' ' + v).join(' ');
      geo += `<geometry id="${id}" name="${x(p.nome)}"><mesh><source id="${id}-p"><float_array id="${id}-pa" count="${nv * 3}">${fl(p.pos)}</float_array><technique_common><accessor source="#${id}-pa" count="${nv}" stride="3"><param name="X" type="float"/><param name="Y" type="float"/><param name="Z" type="float"/></accessor></technique_common></source>`
        + `<source id="${id}-n"><float_array id="${id}-na" count="${nv * 3}">${fl(p.nor)}</float_array><technique_common><accessor source="#${id}-na" count="${nv}" stride="3"><param name="X" type="float"/><param name="Y" type="float"/><param name="Z" type="float"/></accessor></technique_common></source>`
        + `<vertices id="${id}-v"><input semantic="POSITION" source="#${id}-p"/></vertices><triangles material="m" count="${nt}"><input semantic="VERTEX" source="#${id}-v" offset="0"/><input semantic="NORMAL" source="#${id}-n" offset="1"/><p>${ps}</p></triangles></mesh></geometry>`;
      nos += `<node id="n${k}" name="${x(p.nome)}"><instance_geometry url="#${id}"><bind_material><technique_common><instance_material symbol="m" target="#${mats[p.mi].id}"/></technique_common></bind_material></instance_geometry></node>`;
    });
    return `<?xml version="1.0" encoding="utf-8"?>\n<COLLADA xmlns="http://www.collada.org/2005/11/COLLADASchema" version="1.4.1"><asset><contributor><authoring_tool>Catalogação de Itens</authoring_tool></contributor><created>${new Date().toISOString()}</created><modified>${new Date().toISOString()}</modified><unit name="meter" meter="1"/><up_axis>Y_UP</up_axis></asset>`
      + `<library_effects>${fx}</library_effects><library_materials>${ml}</library_materials><library_geometries>${geo}</library_geometries><library_visual_scenes><visual_scene id="cena" name="${x(base)}">${nos}</visual_scene></library_visual_scenes><scene><instance_visual_scene url="#cena"/></scene></COLLADA>\n`;
  }
  /** .json do app: o objeto com todas as propriedades (+ a malha, se for um objeto importado de .obj). */
  function paraJSON(objs) {
    const lista = (Array.isArray(objs) ? objs : [objs]).map((o) => JSON.parse(JSON.stringify(o)));
    const malhas = [];
    lista.forEach((o) => {
      const t = o.tipo, info = window.NovosObjetos?.info?.(t), texto = window.ObjMeshSource?.getTexto?.(t);
      if (info && texto && !malhas.some((m) => m.tipo === t)) {
        const mats = window.ObjMeshSource.getMateriais?.(t) || null, mm = {};
        if (mats) Object.entries(mats).forEach(([n, v]) => { if (v && typeof v.cor === 'number') mm[n] = Object.assign({ corHex: v.cor.toString(16).padStart(6, '0') }, typeof v.opacidade === 'number' ? { opacidade: v.opacidade } : {}); });
        malhas.push({ tipo: t, nome: info.nome || t, categoria: info.categoria || 'outros', criadoEm: info.criadoEm || null, medidas: { w: info.w, d: info.d, h: info.h, y0: info.y0 || 0 }, obj: texto, materiais: Object.keys(mm).length ? mm : null });
      }
    });
    return JSON.stringify({ formato: FORMATO_JSON, versao: 1, app: 'catalogacao-itens', versaoApp: window.Utils?.APP_VERSION || '', exportadoEm: new Date().toISOString(), objetos: lista, malhas }, null, 1);
  }
  /** É um .json de objeto do app? */
  function ehJSONDoApp(j) { return !!(j && typeof j === 'object' && j.formato === FORMATO_JSON && Array.isArray(j.objetos)); }

  const FORMATOS = [
    { id: 'json', ext: '.json', rot: 'JSON do app', d: 'O objeto com todas as propriedades (e a malha, se foi importado de .obj). Volta para o app pela importação ou arrastando.' },
    { id: 'glb', ext: '.glb', rot: 'glTF binário (.glb)', d: 'Blender, 3ds Max, Maya, Cinema 4D, SketchUp, Unity, Unreal, Godot, Windows 3D Viewer. Um arquivo só, com cores e texturas.' },
    { id: 'gltf', ext: '.gltf', rot: 'glTF (.gltf, texto)', d: 'O mesmo glTF 2.0 em texto (JSON) com tudo embutido.' },
    { id: 'obj', ext: '.zip', rot: 'OBJ + MTL (.zip)', d: 'O formato mais aceito por qualquer programa 3D. O .zip leva o .obj, o .mtl (cores) e as texturas.' },
    { id: 'stl', ext: '.stl', rot: 'STL (impressão 3D)', d: 'Cura, PrusaSlicer, Bambu Studio, CAD. Binário, em milímetros, Z para cima; só a forma (sem cores).' },
    { id: 'ply', ext: '.ply', rot: 'PLY', d: 'MeshLab, CloudCompare, Blender. Binário, com a cor de cada parte nos vértices.' },
    { id: 'dae', ext: '.dae', rot: 'COLLADA (.dae)', d: 'SketchUp, 3ds Max, Maya, Blender. Antigo, mas aberto por quase todos.' },
  ];
  /** Gera o arquivo. Devolve { nome, blob }. */
  async function gerar(obj, fmt) {
    const base = nomeArq(rotulo(obj));
    if (fmt === 'json') return { nome: base + '.objeto.json', blob: new Blob([paraJSON(obj)], { type: 'application/json' }) };
    const { partes } = await montar(obj);
    if (fmt === 'glb') return { nome: base + '.glb', blob: new Blob([paraGLTF(partes, base, true)], { type: 'model/gltf-binary' }) };
    if (fmt === 'gltf') return { nome: base + '.gltf', blob: new Blob([paraGLTF(partes, base, false)], { type: 'model/gltf+json' }) };
    if (fmt === 'stl') return { nome: base + '.stl', blob: new Blob([paraSTL(partes, 1000)], { type: 'model/stl' }) };
    if (fmt === 'ply') return { nome: base + '.ply', blob: new Blob([paraPLY(partes)], { type: 'application/octet-stream' }) };
    if (fmt === 'dae') return { nome: base + '.dae', blob: new Blob([paraDAE(partes, base)], { type: 'model/vnd.collada+xml' }) };
    if (fmt === 'obj') {
      const r = paraOBJ(partes, base), te = new TextEncoder();
      const arqs = [{ nome: base + '.obj', dados: te.encode(r.obj) }, { nome: base + '.mtl', dados: te.encode(r.mtl) }].concat(r.texturas);
      const blob = window.ArchiveCodec?.criar ? await ArchiveCodec.criar('zip', arqs) : new Blob([r.obj], { type: 'text/plain' });
      return { nome: base + (window.ArchiveCodec?.criar ? '.obj.zip' : '.obj'), blob };
    }
    throw new Error('formato desconhecido: ' + fmt);
  }
  function baixar(nome, blob) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  /* ------------------------------------------------ janela ------------------------------------------------ */
  function css() {
    if (document.getElementById('expobj-css')) return;
    const s = document.createElement('style'); s.id = 'expobj-css';
    s.textContent = `.expobj-ov{position:fixed;inset:0;background:rgba(0,0,0,.55);display:flex;align-items:center;justify-content:center;padding:16px;z-index:2147483600}
.expobj-box{background:#1c2230;color:#e6ebf5;border:1px solid #39425a;border-radius:12px;width:min(640px,100%);max-height:92vh;overflow:auto;box-shadow:0 12px 40px rgba(0,0,0,.5);font-size:13px}
.expobj-box header{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid #39425a}.expobj-box header h2{margin:0;font-size:16px}
.expobj-box .c{padding:12px 16px;display:flex;flex-direction:column;gap:8px}
.expobj-f{display:flex;gap:10px;align-items:flex-start;padding:8px 10px;border:1px solid #39425a;border-radius:8px;cursor:pointer}
.expobj-f:hover{border-color:#5b7cff;background:rgba(91,124,255,.08)}.expobj-f input{margin-top:3px}
.expobj-f b{display:block}.expobj-f span{color:#9aa6bf;font-size:11.5px}
.expobj-st{font-size:12px;color:#9aa6bf;min-height:1.3em}.expobj-st.ok{color:#7ce39a}.expobj-st.erro{color:#ff8a80}
.expobj-acoes{display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap;align-items:center}`;
    document.head.appendChild(s);
  }
  function abrir(obj) {
    if (obj && obj.__pj) { const so3D = FORMATOS.filter((f) => f.id !== 'json'); return abrirCom(obj, so3D); }
    return abrirCom(obj, FORMATOS);
  }
  function abrirCom(obj, FORMATOS) {
    if (!obj || !obj.tipo) { T_('Selecione um objeto para exportar.', { type: 'warn' }); return null; }
    css(); try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ }
    document.getElementById('expobj-ov')?.remove();
    const srv = !!window.ServidorApp?.ativo;
    const ov = document.createElement('div'); ov.className = 'expobj-ov'; ov.id = 'expobj-ov';
    ov.innerHTML = `<div class="expobj-box" role="dialog" aria-label="Exportar objeto"><header><h2>📤 Exportar objeto — ${esc(rotulo(obj))}</h2><button type="button" class="btn secondary sm" data-x title="Fechar">✕</button></header>
      <div class="c"><div class="expobj-st">Escolha um ou mais formatos. Medidas reais em metros (STL em milímetros), Y para cima, a base no chão.</div>
      ${FORMATOS.map((f, i) => `<label class="expobj-f" title="${esc(f.d)}"><input type="checkbox" value="${f.id}" ${i < 2 ? 'checked' : ''}><div><b>${esc(f.rot)}</b><span>${esc(f.d)}</span></div></label>`).join('')}
      ${srv ? '<label class="expobj-f" title="Além de baixar, guarda uma cópia na pasta do app no servidor (sem duplicar conteúdo igual)"><input type="checkbox" id="expobj-srv" checked><div><b>📁 Guardar também na pasta do app (storage/3d/exportados/)</b><span>O app está rodando por um servidor.</span></div></label>' : ''}
      <div class="expobj-st" id="expobj-st"></div>
      <div class="expobj-acoes"><button type="button" class="btn secondary sm" data-x>Fechar</button><button type="button" class="btn primary sm" id="expobj-ir" title="Gera e baixa os arquivos marcados">⬇ Exportar</button></div></div></div>`;
    document.body.appendChild(ov);
    const fechar = () => ov.remove();
    ov.querySelectorAll('[data-x]').forEach((b) => { b.onclick = fechar; });
    ov.addEventListener('mousedown', (e) => { if (e.target === ov) fechar(); });
    const st = ov.querySelector('#expobj-st'), ir = ov.querySelector('#expobj-ir');
    const atualizar = () => { ir.disabled = !ov.querySelector('.expobj-f input[type=checkbox][value]:checked'); };
    ov.querySelectorAll('.expobj-f input').forEach((i) => { i.onchange = atualizar; });
    ir.onclick = async () => {
      const fmts = [...ov.querySelectorAll('.expobj-f input[value]:checked')].map((i) => i.value); if (!fmts.length) return;
      ir.disabled = true; st.className = 'expobj-st'; const feitos = [];
      try {
        for (const f of fmts) {
          st.textContent = `Gerando ${FORMATOS.find((x) => x.id === f).rot}…`; await new Promise((r) => setTimeout(r, 20));
          const { nome, blob } = await gerar(obj, f); baixar(nome, blob); feitos.push(nome + ' (' + (blob.size / 1024).toFixed(0) + ' KB)');
          if (srv && ov.querySelector('#expobj-srv')?.checked) { try { const r = await window.ServidorApp.salvarArquivo('3d/exportados', nome, blob); if (r && r.arquivo) feitos[feitos.length - 1] += ' → storage/' + r.arquivo + (r.gravado ? '' : ' (já estava)'); } catch (e) { /* baixou mesmo assim */ } }
        }
        st.className = 'expobj-st ok'; st.textContent = '✅ ' + feitos.join(' · ');
      } catch (e) { st.className = 'expobj-st erro'; st.textContent = '⚠️ ' + ((e && e.message) || e); }
      ir.disabled = false;
    };
    return { fechar };
  }

  /* ------------------------------------------------ botões nos painéis ------------------------------------------------ */
  function botaoExportar(obter) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn secondary sm expobj-btn322'; b.textContent = '📤 Exportar';
    b.title = 'Exportar este objeto: .json do app (volta pela importação) ou para programas 3D (.glb, .gltf, .obj, .stl, .ply, .dae)';
    b.style.marginLeft = '6px';
    b.addEventListener('click', (e) => { e.stopPropagation(); const o = obter(); if (o) abrir(o); });
    ['pointerdown', 'mousedown'].forEach((t) => b.addEventListener(t, (e) => e.stopPropagation()));
    return b;
  }
  /** [325ª] Botão 📤 Exportar no cabeçalho da janela de propriedades da porta / janela (kind: 'porta' | 'janela'). */
  function botaoPeca(painel, kind, obter) {
    if (!painel) return; const cab = painel.querySelector('.map-panel-head'); if (!cab || cab.querySelector('.expobj-btn322')) return;
    const b = botaoExportar(() => { const el = obter(); return el ? Object.assign({}, el, { __pj: kind, nome: el.nome || ((kind === 'porta' ? (window.DOOR_TYPES || {}) : (window.WINDOW_TYPES || {}))[el.tipo] || {}).label || kind }) : null; });
    b.title = 'Exportar esta ' + kind + ' para programas 3D (.glb, .gltf, .obj, .stl, .ply, .dae) — montada fechada, sem a parede';
    const x = cab.querySelector('.map-panel-close'); if (x) cab.insertBefore(b, x); else cab.appendChild(b);
  }
  function pendurar(painel, obter, tentativa) {
    if (!painel) return;
    const lugar = painel.querySelector('.bdoc314');
    if (!lugar) { if ((tentativa || 0) < 3) setTimeout(() => pendurar(painel, obter, (tentativa || 0) + 1), 30); return; }   // o 📖 ainda não entrou
    if (lugar.querySelector('.expobj-btn322')) return;
    lugar.appendChild(botaoExportar(obter));
  }
  function instalar() {
    let ok2 = false, ok3 = false;
    const MV = window.MapView;
    if (MV && typeof MV._openPanel === 'function') {
      if (!MV._openPanel._expobj) {
        const f0 = MV._openPanel;
        MV._openPanel = function () {
          const r = f0.apply(this, arguments);
          try {
            const id = this._selectedObjectId, m = this._map;
            if (id && m) { const obter = () => (this._map.objects || []).find((o) => o && o.id === id); if (obter()) pendurar(this._panelEl, obter); }
          } catch (e) { /* ignora */ }
          return r;
        };
        MV._openPanel._expobj = true;
      }
      ok2 = true;
    }
    const V = window.View3D;
    if (V && typeof V._showObjectCard3D === 'function') {
      if (!V._expobj) {
        V._expobj = true; const f0 = V._showObjectCard3D;
        V._showObjectCard3D = function (obj) {
          const r = f0.apply(this, arguments);
          const fazer = () => { try { const card = this._container && this._container.querySelector('.flashcard3d-overlay'); if (obj && obj.tipo && card) pendurar(card, () => obj); } catch (e) { /* ignora */ } };
          if (r && typeof r.then === 'function') r.then(fazer, () => {}); else fazer();
          return r;
        };
      }
      ok3 = true;
    }
    return ok2 && ok3;
  }
  /* depois do botao-documentacao.js (que acrescenta o .bdoc314): espera os dois envoltórios */
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 500); setTimeout(() => clearInterval(t), 30000); }

  window.ExportarObjeto = { botaoPeca, abrir, gerar, montar, paraJSON, ehJSONDoApp, FORMATO_JSON, FORMATOS, _int: { paraOBJ, paraSTL, paraPLY, paraGLTF, paraDAE } };
})();
