/* js/exportar-cena-3d.js — [344ª rodada] EXPORTAR O CENÁRIO 3D com opções (window.ExportarCena344).
 *
 * Pedido (verbatim, 343ª): "Deve ser possível exportar o cenário 3D com opções (apenas aba selecionada, apenas o visível, etc.)."
 *
 * Causa: o app só exportava o MAPA (.json, para o próprio app). Não havia como levar o cenário montado — paredes com os vãos, portas,
 * janelas, móveis — para outro programa de 3D (Blender, visualizadores de glTF, impressão).
 *
 * O que faz: ➕ › Ferramentas › "📦 Exportar cenário 3D" abre uma janela com:
 *   • O QUE: tudo o que está montado no Ver em 3D · só o que está à mostra agora (respeita o olho das camadas e o corte por
 *     distância/setor) · só uma aba de camadas (a aba ativa vem escolhida);
 *   • TIPOS: paredes, portas e janelas, objetos, itens/outros, chão;
 *   • FORMATO: glTF binário (.glb — um arquivo só, com cores) ou Wavefront OBJ + MTL (dois arquivos);
 *   • JUNTAR: uma malha por peça do mapa (com o nome dela) ou uma por material (arquivo menor, bom para só visualizar);
 *   • a contagem (peças, malhas, triângulos) antes de baixar.
 *   A geometria sai como está na cena (já com os vãos das portas, as folhas abertas ou fechadas), em metros, eixo Y para cima, na posição
 *   do mundo. Peças "assadas" (fundidas para desenhar mais rápido) são exportadas pelas malhas originais, não pela fusão.
 * Limites: sai o que está MONTADO na cena — com o carregamento por distância, o que está longe da câmera pode não estar montado (a janela
 *   mostra quantas peças do mapa estão na cena); texturas de imagem não vão (só a cor do material); luzes, céu e chuva ficam de fora.
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 */
(function () {
  'use strict';
  const F = () => window.Ferr344, V = () => window.View3D;
  const TIPOS = { wall: 'paredes', porta: 'aberturas', janela: 'aberturas', object: 'objetos' };
  function abasDoMapa(map) {
    const nos = (map && map.camadasNos) || [], porId = new Map(nos.map((n) => [n.id, n]));
    const raizDe = (id) => { let n = porId.get(id), g = 0; while (n && n.pai && porId.get(n.pai) && g++ < 50) n = porId.get(n.pai); return n ? n.id : null; };
    const abaDaCamada = new Map(); ((map && map.layers) || []).forEach((l) => { abaDaCamada.set(l.id, l.grupoPai ? raizDe(l.grupoPai) : null); });
    const abas = nos.filter((n) => !n.pai || !porId.get(n.pai)).map((n) => ({ id: n.id, nome: n.nome || n.id }));
    return { abas, abaDaCamada, ativa: (map && (map.camadasAbaAtiva || map.camadasAbaAtiva227)) || null };
  }
  /** Junta as malhas do cenário conforme as opções → { pecas: Map(chave → { nome, partes: [{ pos, nor, ind, mat }] }), mats, estat } */
  function coletar(opc) {
    opc = Object.assign({ escopo: 'tudo', aba: null, tipos: { paredes: true, aberturas: true, objetos: true, outros: true, chao: false }, juntar: 'peca', normais: true }, opc || {});
    const v = V(), E = v && v._engine, T = E && E.THREE; if (!E || !E._group || !T) return null;
    const map = v._map || E.mapData, info = abasDoMapa(map), raiz = E._group; raiz.updateMatrixWorld(true);
    const mats = [], matIdx = new Map(), pecas = new Map(), estat = { pecas: 0, malhas: 0, triangulos: 0, vertices: 0, puladas: 0 };
    const matDe = (m) => { const cor = m && m.color ? m.color.getHex() : 0xcccccc, op = m && m.transparent && m.opacity < 1 ? Math.round(m.opacity * 100) / 100 : 1, k = cor + '|' + op + '|' + ((m && m.metalness) > 0.5 ? 'm' : '');
      let i = matIdx.get(k); if (i == null) { i = mats.length; matIdx.set(k, i); mats.push({ nome: 'mat_' + ('000000' + cor.toString(16)).slice(-6) + (op < 1 ? '_a' + Math.round(op * 100) : '') + (k.endsWith('m') ? '_metal' : ''), cor, opacidade: op, metal: k.endsWith('m') }); } return i; };
    const desenha = (m) => m && m.visible !== false && !(m.transparent && m.opacity === 0) && m.colorWrite !== false;
    const tmp = new T.Vector3(), nm = new T.Matrix3(), mi = new T.Matrix4(), mw = new T.Matrix4();
    function refDe(n) { for (let a = n; a && a !== raiz; a = a.parent) { const pk = a.userData && a.userData.pick; if (pk && (pk.ref || pk.type)) return pk; } return null; }
    function somar(chave, nome, geo, matriz, materiais) {
      const P = geo.attributes.position; if (!P || !P.count) return; const N = opc.normais ? geo.attributes.normal : null, idx = geo.index;
      const dr = geo.drawRange || { start: 0, count: Infinity }, total = idx ? idx.count : P.count;
      const grupos = (Array.isArray(materiais) && geo.groups && geo.groups.length) ? geo.groups : [{ start: 0, count: total, materialIndex: 0 }];
      nm.getNormalMatrix(matriz);
      grupos.forEach((g) => {
        const m = Array.isArray(materiais) ? materiais[g.materialIndex] : materiais; if (!desenha(m)) return;
        const ini = Math.max(g.start, dr.start || 0), fim = Math.min(g.start + g.count, (dr.start || 0) + (isFinite(dr.count) ? dr.count : total), total), n = Math.floor((fim - ini) / 3) * 3; if (n <= 0) return;
        const pos = new Float32Array(n * 3), nor = N ? new Float32Array(n * 3) : null;
        for (let i = 0; i < n; i++) { const vi = idx ? idx.getX(ini + i) : ini + i;
          tmp.fromBufferAttribute(P, vi).applyMatrix4(matriz); pos[i * 3] = tmp.x; pos[i * 3 + 1] = tmp.y; pos[i * 3 + 2] = tmp.z;
          if (nor) { tmp.fromBufferAttribute(N, vi).applyMatrix3(nm).normalize(); nor[i * 3] = tmp.x; nor[i * 3 + 1] = tmp.y; nor[i * 3 + 2] = tmp.z; } }
        const mt = matDe(m), k = opc.juntar === 'material' ? 'm' + mt : chave; let p = pecas.get(k); if (!p) { p = { nome: opc.juntar === 'material' ? mats[mt].nome : nome, partes: [] }; pecas.set(k, p); }
        p.partes.push({ pos, nor, mat: mt }); estat.triangulos += n / 3; estat.vertices += n; });
      estat.malhas++;
    }
    const vistas = new Set();
    function visitar(n, topoOculto) {
      const u = n.userData || {};
      if (u.assadorMesh || u.assadorRaiz) return;   /* a fusão do assador repete as peças originais */
      if (n !== raiz) {
        const topo = n.parent === raiz, fora = !!(u.assadorUiFora || u.assadorUiFolha);
        if (n.visible === false && !fora) { if (!topo) return; if (opc.escopo === 'visivel') return; topoOculto = true; }   /* nó de topo escondido = corte por distância/setor/limite; por dentro = variação/LOD desligado */
        if (fora && opc.escopo === 'visivel' && u.assadorUiVis === false) return;
      }
      if (n.isLight || n.isSprite || n.isLine || n.isPoints) return;
      if (n.isMesh && n.geometry && n.geometry.attributes && n.geometry.attributes.position) {
        const pk = refDe(n), ref = pk && pk.ref, tipo = pk ? (TIPOS[pk.type] || 'outros') : 'outros';
        let entra = !!opc.tipos[tipo];
        if (entra && opc.escopo === 'aba') { const lid = ref && ref.layerId; entra = !!lid && info.abaDaCamada.get(lid) === opc.aba; }
        /* [347ª] escopos novos: camadas escolhidas (abas/pastas/camadas marcadas) e a seleção do 2D */
        if (entra && opc.escopo === 'camadas') { const lid = ref && ref.layerId; entra = !!lid && !!opc.camadas && opc.camadas.has(lid); }
        if (entra && opc.escopo === 'selecao') entra = !!(ref && ref.id && opc.ids && opc.ids.has(pk.type + ':' + ref.id));
        if (entra && u.semExportar) entra = false;
        if (entra) {
          const chave = ref && ref.id ? pk.type + ':' + ref.id : 'solto:' + n.uuid, nome = ref ? String(ref.nome || ref.tipo || pk.type) + (ref.id ? ' [' + String(ref.id).slice(-6) + ']' : '') : (n.name || 'malha');
          if (ref && ref.id && !vistas.has(chave)) { vistas.add(chave); estat.pecas++; }
          n.updateWorldMatrix(true, false);
          if (n.isInstancedMesh) { for (let i = 0; i < n.count; i++) { n.getMatrixAt(i, mi); mw.multiplyMatrices(n.matrixWorld, mi); somar(chave + '#' + i, nome, n.geometry, mw, n.material); } }
          else somar(chave, nome, n.geometry, n.matrixWorld, n.material);
        } else estat.puladas++;
      }
      for (let i = 0; i < n.children.length; i++) visitar(n.children[i], topoOculto);
    }
    visitar(raiz, false);
    if (opc.tipos.chao && (opc.escopo === 'tudo' || opc.escopo === 'visivel' || opc.escopo === 'mapa') && E._floorMesh && E._floorMesh.geometry) { try { E._floorMesh.updateWorldMatrix(true, false); somar('chao', 'chao', E._floorMesh.geometry, E._floorMesh.matrixWorld, E._floorMesh.material); } catch (e) { /* ignora */ } }
    const noMapa = ((map.objects || []).length + (map.walls || []).length + (map.portas || []).length + (map.janelas || []).length);
    return { pecas, mats, estat, opc, noMapa, mapaNome: map.nome || 'cenario' };
  }
  const f4 = (x) => { const s = (Math.round(x * 10000) / 10000).toString(); return s === '-0' ? '0' : s; };
  function gerarOBJ(c, base) {
    const o = ['# catalogacao-itens — cenario 3D exportado (metros, Y para cima)', 'mtllib ' + base + '.mtl'], mtl = ['# catalogacao-itens — materiais do cenario 3D'];
    c.mats.forEach((m) => { const r = ((m.cor >> 16) & 255) / 255, g = ((m.cor >> 8) & 255) / 255, b = (m.cor & 255) / 255; mtl.push('newmtl ' + m.nome, 'Kd ' + f4(r) + ' ' + f4(g) + ' ' + f4(b), 'Ka 0 0 0', 'Ks ' + (m.metal ? '0.5 0.5 0.5' : '0.04 0.04 0.04'), 'd ' + f4(m.opacidade), 'illum 2', ''); });
    let nv = 0, nn = 0;
    c.pecas.forEach((p) => {
      o.push('o ' + String(p.nome).replace(/\s+/g, '_').replace(/[^\w.\-\[\]À-ÿ]/g, ''));
      p.partes.forEach((pt) => { const L = [], n = pt.pos.length / 3;
        for (let i = 0; i < n; i++) L.push('v ' + f4(pt.pos[i * 3]) + ' ' + f4(pt.pos[i * 3 + 1]) + ' ' + f4(pt.pos[i * 3 + 2]));
        if (pt.nor) for (let i = 0; i < n; i++) L.push('vn ' + f4(pt.nor[i * 3]) + ' ' + f4(pt.nor[i * 3 + 1]) + ' ' + f4(pt.nor[i * 3 + 2]));
        L.push('usemtl ' + c.mats[pt.mat].nome);
        for (let i = 0; i < n; i += 3) { const a = nv + i + 1, b = a + 1, d = a + 2; if (pt.nor) { const x = nn + i + 1; L.push('f ' + a + '//' + x + ' ' + b + '//' + (x + 1) + ' ' + d + '//' + (x + 2)); } else L.push('f ' + a + ' ' + b + ' ' + d); }
        nv += n; if (pt.nor) nn += n; o.push(L.join('\n')); });
    });
    return { obj: o.join('\n') + '\n', mtl: mtl.join('\n') + '\n' };
  }
  /** glTF 2.0 binário (.glb): um nó por peça (ou por material), uma primitiva por material, sem índices (triângulos soltos). */
  function gerarGLB(c) {
    const j = { asset: { version: '2.0', generator: 'catalogacao-itens (344)' }, scene: 0, scenes: [{ name: c.mapaNome, nodes: [] }], nodes: [], meshes: [], materials: [], accessors: [], bufferViews: [], buffers: [{ byteLength: 0 }] };
    c.mats.forEach((m) => { const r = ((m.cor >> 16) & 255) / 255, g = ((m.cor >> 8) & 255) / 255, b = (m.cor & 255) / 255, lin = (x) => Math.pow(x, 2.2);
      const mt = { name: m.nome, pbrMetallicRoughness: { baseColorFactor: [lin(r), lin(g), lin(b), m.opacidade], metallicFactor: m.metal ? 0.8 : 0, roughnessFactor: m.metal ? 0.4 : 0.85 }, doubleSided: true }; if (m.opacidade < 1) mt.alphaMode = 'BLEND'; j.materials.push(mt); });
    const pedacos = []; let off = 0;
    const view = (arr) => { const bv = j.bufferViews.length; j.bufferViews.push({ buffer: 0, byteOffset: off, byteLength: arr.byteLength, target: 34962 }); pedacos.push(arr); off += arr.byteLength; return bv; };
    c.pecas.forEach((p) => {
      const porMat = new Map(); p.partes.forEach((pt) => { let l = porMat.get(pt.mat); if (!l) porMat.set(pt.mat, (l = [])); l.push(pt); });
      const prims = [];
      porMat.forEach((L, mat) => {
        let n = 0; L.forEach((pt) => { n += pt.pos.length; }); const pos = new Float32Array(n), temN = L.every((pt) => !!pt.nor), nor = temN ? new Float32Array(n) : null; let k = 0;
        L.forEach((pt) => { pos.set(pt.pos, k); if (nor) nor.set(pt.nor, k); k += pt.pos.length; });
        const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < n; i += 3) for (let a = 0; a < 3; a++) { const x = pos[i + a]; if (x < mn[a]) mn[a] = x; if (x > mx[a]) mx[a] = x; }
        const at = { POSITION: j.accessors.length }; j.accessors.push({ bufferView: view(pos), componentType: 5126, count: n / 3, type: 'VEC3', min: mn, max: mx });
        if (nor) { at.NORMAL = j.accessors.length; j.accessors.push({ bufferView: view(nor), componentType: 5126, count: n / 3, type: 'VEC3' }); }
        prims.push({ attributes: at, material: mat, mode: 4 });
      });
      if (!prims.length) return; j.scenes[0].nodes.push(j.nodes.length); j.nodes.push({ name: p.nome, mesh: j.meshes.length }); j.meshes.push({ name: p.nome, primitives: prims });
    });
    j.buffers[0].byteLength = off;
    let txt = JSON.stringify(j); const enc = new TextEncoder().encode(txt), padJ = (4 - (enc.length % 4)) % 4, lenJ = enc.length + padJ, padB = (4 - (off % 4)) % 4, lenB = off + padB;
    const cab = new DataView(new ArrayBuffer(12 + 8 + lenJ + 8)); cab.setUint32(0, 0x46546C67, true); cab.setUint32(4, 2, true); cab.setUint32(8, 12 + 8 + lenJ + 8 + lenB, true);
    cab.setUint32(12, lenJ, true); cab.setUint32(16, 0x4E4F534A, true); const u8 = new Uint8Array(cab.buffer); u8.set(enc, 20); for (let i = 0; i < padJ; i++) u8[20 + enc.length + i] = 0x20;
    cab.setUint32(20 + lenJ, lenB, true); cab.setUint32(24 + lenJ, 0x004E4942, true);
    const partes = [u8].concat(pedacos.map((a) => new Uint8Array(a.buffer, a.byteOffset, a.byteLength))); if (padB) partes.push(new Uint8Array(padB));
    return new Blob(partes, { type: 'model/gltf-binary' });
  }
  function baixarBlob(nome, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nome; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2500); }
  const slug = (s) => String(s || 'cenario').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40).toLowerCase() || 'cenario';
  function exportar(opc) {
    const c = coletar(opc); if (!c || !c.estat.triangulos) return null;
    const base = slug(c.mapaNome) + '-3d' + (c.opc.escopo === 'aba' ? '-aba' : c.opc.escopo === 'visivel' ? '-visivel' : '');
    if ((opc && opc.formato) === 'obj') { const r = gerarOBJ(c, base); baixarBlob(base + '.obj', new Blob([r.obj], { type: 'text/plain' })); setTimeout(() => baixarBlob(base + '.mtl', new Blob([r.mtl], { type: 'text/plain' })), 600); }
    else baixarBlob(base + '.glb', gerarGLB(c));
    return c.estat;
  }
  function abrir() {
    const v = V(); if (!v || !v._engine || !v._engine._group) { F().toast('Abra o Ver em 3D primeiro.', 'warn'); return; }
    const map = v._map, info = abasDoMapa(map), esc = F().esc, j = F().janela({ classe: 'exp344', titulo: '📦 Exportar cenário 3D', sub: 'para outros programas de 3D (.glb ou .obj)', largura: 620 });
    j.corpo.innerHTML = '<h4>O que exportar</h4>'
      + '<div class="jLinha"><label><input type="radio" name="e344-esc" value="tudo" checked> Tudo o que está montado no 3D</label><label><input type="radio" name="e344-esc" value="visivel"> Só o que está à mostra agora</label>'
      + (info.abas.length ? '<label><input type="radio" name="e344-esc" value="aba"> Só a aba <select id="e344-aba">' + info.abas.map((a) => '<option value="' + esc(a.id) + '"' + (a.id === info.ativa ? ' selected' : '') + '>' + esc(a.nome) + '</option>').join('') + '</select></label>' : '') + '</div>'
      + '<h4>Tipos</h4><div class="jLinha">' + [['paredes', 'Paredes', 1], ['aberturas', 'Portas e janelas', 1], ['objetos', 'Objetos', 1], ['outros', 'Itens e outros', 1], ['chao', 'Chão', 0]].map((t) => '<label><input type="checkbox" data-tp="' + t[0] + '"' + (t[2] ? ' checked' : '') + '> ' + t[1] + '</label>').join('') + '</div>'
      + '<h4>Formato</h4><div class="jLinha"><label><input type="radio" name="e344-fmt" value="glb" checked> glTF binário (.glb, um arquivo)</label><label><input type="radio" name="e344-fmt" value="obj"> OBJ + MTL (dois arquivos)</label></div>'
      + '<h4>Juntar</h4><div class="jLinha"><label><input type="radio" name="e344-jun" value="peca" checked> Uma malha por peça do mapa (com o nome)</label><label><input type="radio" name="e344-jun" value="material"> Uma por material (arquivo menor)</label><label><input type="checkbox" id="e344-nor" checked> Normais</label></div>'
      + '<div class="jLinha jDica" id="e344-conta"></div>';
    j.rod.innerHTML = '<button type="button" class="btn sm" data-a="exportar">⬇️ Exportar</button><button type="button" class="btn secondary sm" data-a="contar">Contar de novo</button><span class="jDica" data-a="msg"></span>';
    const ler = () => { const q = (s) => j.corpo.querySelector(s), tipos = {}; j.corpo.querySelectorAll('[data-tp]').forEach((x) => { tipos[x.dataset.tp] = x.checked; });
      return { escopo: q('[name="e344-esc"]:checked').value, aba: q('#e344-aba') ? q('#e344-aba').value : null, tipos, formato: q('[name="e344-fmt"]:checked').value, juntar: q('[name="e344-jun"]:checked').value, normais: q('#e344-nor').checked }; };
    const contar = () => { const c = coletar(ler()), el = j.corpo.querySelector('#e344-conta'); if (!c) { el.textContent = 'Cenário não disponível.'; return; }
      const idx = (() => { try { return v._engine._indiceIds().size; } catch (e) { return null; } })();
      el.innerHTML = '<b>' + c.estat.pecas.toLocaleString('pt-BR') + '</b> peça(s) do mapa · ' + c.estat.malhas.toLocaleString('pt-BR') + ' malha(s) · <b>' + Math.round(c.estat.triangulos).toLocaleString('pt-BR') + '</b> triângulos · ' + c.mats.length + ' material(is)'
        + (idx != null && idx < c.noMapa ? '<br>⚠ Na cena estão montadas ' + idx.toLocaleString('pt-BR') + ' de ' + c.noMapa.toLocaleString('pt-BR') + ' peças do mapa (carregamento por distância): o que está longe da câmera não sai. Aumente a distância de renderização ou exporte por partes.' : ''); };
    j.corpo.addEventListener('change', contar); j.rod.querySelector('[data-a="contar"]').addEventListener('click', contar);
    j.rod.querySelector('[data-a="exportar"]').addEventListener('click', () => { const msg = j.rod.querySelector('[data-a="msg"]'); msg.textContent = 'Gerando…'; setTimeout(() => { try { const e = exportar(ler()); msg.textContent = e ? 'Baixado: ' + Math.round(e.triangulos).toLocaleString('pt-BR') + ' triângulos.' : 'Nada para exportar com essas opções.'; } catch (er) { console.warn('[ExportarCena344]', er); msg.textContent = 'Não deu para exportar: ' + er.message; } }, 30); });
    contar();
  }
  window.ExportarCena344 = { abrir, coletar, gerarOBJ, gerarGLB, exportar, abasDoMapa };
  function registrar() { const f = F(); if (!f) return false; f.botao({ id: 'exportar-cena', html: '📦 Exportar cenário 3D', titulo: '📦 Exportar cenário 3D: baixa o cenário montado (.glb ou .obj + .mtl) — tudo, só o que está à mostra ou só uma aba de camadas', aoClicar: abrir }); return true; }
  if (!registrar()) { let n = 0; const iv = setInterval(() => { if (registrar() || ++n > 100) clearInterval(iv); }, 200); }
})();
