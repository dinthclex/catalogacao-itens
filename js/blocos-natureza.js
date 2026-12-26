/* js/blocos-natureza.js — [346ª rodada] BLOCOS: "⛏️ Escavar" / "🟫 Aterrar" no rodapé do Ver em 3D, blocos ACIMA do chão, tipos de bloco
 * (terra, grama, pedra, areia, madeira, alumínio, tijolo) e o COMPORTAMENTO DE CADA NATUREZA (window.BlocosNatureza346).
 *
 * Pedidos (verbatim, resumidos):
 *  • "Os tijolos 'Escavar' e 'Aterrar' devem poder ficar, como opção, nos botões do rodapé do 'Ver em 3D' (configurável nas configurações 3D).
 *    Deve dar para colocar blocos acima do chão. No nível do chão, o bloco aterrado deve manter a textura de bloco por um tempo (1 minuto,
 *    configurável). Generalize para outros tipos de blocos. Pesquise jogos de construção."
 *  • "Chão e sombras: comportamento de acordo com a natureza do bloco (terra cria grama; pedra tem diamante/carvão em profundidade; madeira,
 *    alumínio etc.)."
 *
 * Causa: o "🟫 Aterrar" (220ª) só devolvia terra a uma célula ESCAVADA — mirando o chão ou um bloco, não fazia nada; e ao tampar o buraco
 * no nível do chão a célula sumia na hora sob o piso. As ferramentas só existiam no painel 🧱 Blocos de construção.
 *
 * O que faz (pesquisa: assets/pesquisas/…-346b — Minecraft/Terraria/Valheim):
 *  • RODAPÉ: Configurações 3D › 🎛️ Rodapé › "⛏️ Escavar e 🟫 Aterrar no rodapé" (padrão desligado) — entram como botões da barra (dá para
 *    mover/ocultar como os outros). O botão Aterrar mostra o material escolhido; com ele ativo, a tecla B troca o material.
 *  • ACIMA DO CHÃO: Aterrar mirando o chão ou a face de um bloco coloca um bloco de 1 célula (1 m) do material escolhido em frente à face
 *    (blocos iguais encostados se fundem — os tijolos da 07/09). Escavar mirando um bloco o retira. Desfazer/refazer do painel de blocos.
 *  • NO NÍVEL DO CHÃO: ao aterrar a célula logo abaixo do chão, a tampa mostra a textura do bloco por "Tempo da textura do bloco no chão"
 *    (padrão 60 s) e depois volta a ser chão.
 *  • NO SUBSOLO: aterrar com outro material grava a célula com esse material (cor da face); a pedra natural esconde minérios por
 *    profundidade, como nos jogos de construção: carvão a partir de 4 m, ferro a partir de 8 m e diamante a partir de 16 m (raro) —
 *    aparecem nas paredes da escavação e, ao escavar, contam em map.subsolo.achados (aviso na tela).
 *  • NATUREZA (a cada 0,5 s no Ver em 3D, só nos blocos):
 *      terra → vira GRAMA por cima depois de "Tempo para a terra virar grama" (padrão 60 s) com o topo livre; grama coberta volta a ser terra;
 *      areia → CAI enquanto não tiver nada embaixo (sobre um buraco do subsolo, desce e tampa a célula);
 *      madeira → ENVELHECE: escurece aos poucos em 10 min;
 *      pedra, alumínio e tijolo → estáveis (o alumínio não enferruja).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const cfg = () => (window.MapConfig && MapConfig._cache) || {};
  const MATS = {
    terra: { nome: 'Terra', ic: '🟫', cor: '#7b5b3d', nat: 'vira grama por cima depois de um tempo com o topo livre' },
    grama: { nome: 'Grama', ic: '🟩', cor: '#7b5b3d', topo: '#5e9b38', lado: '#6e6a38', nat: 'coberta, volta a ser terra' },
    pedra: { nome: 'Pedra', ic: '🪨', cor: '#8a8d91', nat: 'no subsolo esconde carvão (4 m), ferro (8 m) e diamante (16 m)' },
    areia: { nome: 'Areia', ic: '🟨', cor: '#d8c48a', nat: 'cai se não tiver nada embaixo' },
    madeira: { nome: 'Madeira', ic: '🪵', cor: '#b98a52', velha: '#6b4a2b', nat: 'escurece com o tempo (envelhece em 10 min)' },
    aluminio: { nome: 'Alumínio', ic: '⬜', cor: '#c9ced4', nat: 'estável — não enferruja' },
    tijolo: { nome: 'Tijolo', ic: '🧱', cor: '#b5603f', nat: 'estável' },
  };
  const ORDEM = ['terra', 'pedra', 'areia', 'madeira', 'aluminio', 'tijolo', 'grama'];
  const matAtual = () => (MATS[cfg().blocoMaterial346] ? cfg().blocoMaterial346 : 'terra');
  const setCfg = (o) => { try { return MapConfig.set(o); } catch (e) { return null; } };
  const hex2 = (h) => { const n = parseInt(String(h).slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };
  const mix = (a, b, f) => { const A = hex2(a), B = hex2(b); return '#' + A.map((v, i) => Math.round((v + (B[i] - v) * f) * 255).toString(16).padStart(2, '0')).join(''); };
  const TERRA = hex2('#7b5b3d');
  const toast = (t, tipo, ms) => { try { Utils.toast(t, { type: tipo || 'ok', duration: ms || 2200 }); } catch (e) { /* ignora */ } };

  /* ── cor da célula do SUBSOLO (multiplica a textura de terra) — chamada por js/subsolo.js ── */
  function hash2(i, j, k) { let h = (i * 2654435761) ^ (j * 40503) ^ (k * 2246822519); h = Math.imul(h ^ (h >>> 15), 2246822507); h = (h ^ (h >>> 13)) >>> 0; return (h % 100000) / 100000; }
  function minerio(map, i, j, k) {
    const d = map && map.subsolo; if (d && d.mat && d.mat[i + ',' + j + ',' + k]) return null;   /* célula aterrada pela pessoa: sem minério */
    if (cfg().blocoMinerios346 === false || j > -4) return null;
    const h = hash2(i, j, k);
    if (j <= -16 && h < 0.012) return 'diamante';
    if (j <= -8 && h >= 0.02 && h < 0.055) return 'ferro';
    if (h >= 0.06 && h < 0.13) return 'carvao';
    return null;
  }
  const COR_MIN = { carvao: '#2a2a2c', ferro: '#b98a6a', diamante: '#5fd8e6' };
  const NOME_MIN = { carvao: 'carvão', ferro: 'ferro', diamante: '💎 diamante' };
  function corCelula(map, i, j, k) {
    const d = map && map.subsolo, m = d && d.mat && d.mat[i + ',' + j + ',' + k];
    const mn = m ? null : minerio(map, i, j, k), alvo = m && MATS[m] ? MATS[m].cor : (mn ? COR_MIN[mn] : null);
    if (!alvo) return null; const c = hex2(alvo); return [c[0] / TERRA[0], c[1] / TERRA[1], c[2] / TERRA[2]];
  }

  /* ── [347ª] TEXTURAS dos blocos e dos minérios. Pedido: "Blocos: devem usar o que estiver configurado. Deve possuir textura, porém são aplicadas
   * de acordo com as configurações do 3D. O minério não deve pintar a face inteira, deve ser como na vida real. [...] Se estiver de tal jeito que
   * a simplicidade do cenário faça com que os blocos fiquem com as faces com apenas uma cor, então, assim deve ficar." — texturas desenhadas no
   * próprio app (canvas, sem arquivos): terra com torrões, pedra com fissuras, areia em grão fino, madeira com veios, tijolo com rejunte, grama
   * com folhas, alumínio escovado; minério = pedra com PINTAS (carvão preto, ferro ferrugem, diamante azul-claro brilhando), como o veio na rocha.
   * A cor vem da cor de cada bloco (tons de cinza na textura); com "Sem texturas" nas Configurações 3D (semTexturas3D) cada face fica de uma cor
   * só. Subsolo: um atlas de 8 ladrilhos (terra, carvão, ferro, diamante, pedra, areia, madeira, tijolo); acima do chão: uma malha fundida por
   * material (faces encostadas somem, como os tijolos), com coordenadas de textura por face (1 bloco = 1 repetição). */
  const TILE = { terra: 0, carvao: 1, ferro: 2, diamante: 3, pedra: 4, areia: 5, madeira: 6, tijolo: 7, aluminio: 4, grama: 0 };
  const TERRA_RGB = [0x7b / 255, 0x5b / 255, 0x3d / 255];
  const semTexAgora = () => cfg().semTexturas3D === true;
  function pintarTex(g, x0, y0, S, tipo) {
    const R = (a, b) => a + Math.random() * (b - a), cinza = (v, a) => 'rgba(' + v + ',' + v + ',' + v + ',' + a + ')';
    g.save(); g.beginPath(); g.rect(x0, y0, S, S); g.clip();
    if (tipo === 'terra') { g.fillStyle = '#7b5b3d'; g.fillRect(x0, y0, S, S); for (let n = 0; n < S * 20; n++) { const v = R(-23, 23); g.fillStyle = 'rgba(' + (123 + v | 0) + ',' + (91 + v | 0) + ',' + (61 + v | 0) + ',0.55)'; g.fillRect(x0 + R(0, S), y0 + R(0, S), 2, 2); }
      for (let n = 0; n < S / 3; n++) { g.fillStyle = 'rgba(' + (150 + R(0, 50) | 0) + ',' + (140 + R(0, 40) | 0) + ',' + (120 + R(0, 30) | 0) + ',0.8)'; g.beginPath(); g.arc(x0 + R(0, S), y0 + R(0, S), R(1, 4), 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(40,26,14,0.35)'; g.lineWidth = 2; g.strokeRect(x0 + 1, y0 + 1, S - 2, S - 2); }
    else {
      g.fillStyle = cinza(214, 1); g.fillRect(x0, y0, S, S);
      const base = { pedra: 0, carvao: 0, ferro: 0, diamante: 0 }[tipo] === 0;
      if (base || tipo === 'pedra') { for (let n = 0; n < S * 14; n++) g.fillStyle = cinza(R(150, 255) | 0, 0.35), g.fillRect(x0 + R(0, S), y0 + R(0, S), R(1, 4), R(1, 4)); g.strokeStyle = cinza(90, 0.45); g.lineWidth = 1.2; for (let n = 0; n < 4; n++) { g.beginPath(); let x = x0 + R(0, S), y = y0 + R(0, S); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += R(-S / 5, S / 5); y += R(-S / 5, S / 5); g.lineTo(x, y); } g.stroke(); } }
      if (tipo === 'carvao' || tipo === 'ferro' || tipo === 'diamante') {
        const cor = { carvao: ['#141416', '#2a2a2e'], ferro: ['#b26a3a', '#d89a6a'], diamante: ['#5fe0f0', '#d8fbff'] }[tipo], nV = tipo === 'diamante' ? 6 : 10;
        for (let n = 0; n < nV; n++) { const cx = x0 + R(S * 0.12, S * 0.88), cy = y0 + R(S * 0.12, S * 0.88); for (let k = 0; k < (tipo === 'diamante' ? 3 : 6); k++) { g.fillStyle = cor[k % 2]; g.beginPath(); const r = R(S * 0.02, S * 0.05), a = R(0, 6.28); g.moveTo(cx + Math.cos(a) * r * 2, cy + Math.sin(a) * r * 2); for (let q = 1; q < 5; q++) g.lineTo(cx + Math.cos(a + q * 1.3) * r * R(1, 2.2) + R(-3, 3), cy + Math.sin(a + q * 1.3) * r * R(1, 2.2) + R(-3, 3)); g.closePath(); g.fill(); }
          if (tipo === 'diamante') { g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(cx - 1, cy - 1, 2, 2); } }
      }
      if (tipo === 'areia') for (let n = 0; n < S * 40; n++) { g.fillStyle = cinza(R(170, 255) | 0, 0.5); g.fillRect(x0 + R(0, S), y0 + R(0, S), 1, 1); }
      if (tipo === 'madeira') { for (let y = 0; y < S; y += 2) { g.fillStyle = cinza(185 + Math.sin(y * 0.35 + Math.sin(y * 0.05) * 3) * 35 | 0, 0.6); g.fillRect(x0, y0 + y, S, 2); } g.strokeStyle = cinza(110, 0.6); g.lineWidth = 2; g.strokeRect(x0 + 1, y0 + 1, S - 2, S - 2); g.beginPath(); g.moveTo(x0, y0 + S / 2); g.lineTo(x0 + S, y0 + S / 2); g.stroke(); }
      if (tipo === 'tijolo') { const h = S / 4; g.fillStyle = cinza(120, 1); g.fillRect(x0, y0, S, S); for (let r = 0; r < 4; r++) for (let c = -1; c < 3; c++) { const off = r % 2 ? S / 4 : 0; g.fillStyle = cinza(200 + R(-25, 25) | 0, 1); g.fillRect(x0 + c * S / 2 + off + 2, y0 + r * h + 2, S / 2 - 4, h - 4); } }
      if (tipo === 'grama') { for (let n = 0; n < S * 12; n++) { g.strokeStyle = cinza(R(150, 255) | 0, 0.7); g.lineWidth = 1; const x = x0 + R(0, S), y = y0 + R(0, S); g.beginPath(); g.moveTo(x, y); g.lineTo(x + R(-2, 2), y - R(2, 6)); g.stroke(); } }
      if (tipo === 'aluminio') { for (let y = 0; y < S; y++) { g.fillStyle = cinza(R(200, 245) | 0, 0.5); g.fillRect(x0, y0 + y, S, 1); } g.strokeStyle = cinza(150, 0.5); g.strokeRect(x0 + 0.5, y0 + 0.5, S - 1, S - 1); }
    }
    g.restore();
  }
  let _atlas = null; const _tex = {};
  function atlas(T) {
    if (_atlas) return _atlas; const S = 128, c = document.createElement('canvas'); c.width = S * 4; c.height = S * 2; const g = c.getContext('2d');
    ['terra', 'carvao', 'ferro', 'diamante', 'pedra', 'areia', 'madeira', 'tijolo'].forEach((t, i) => pintarTex(g, (i % 4) * S, Math.floor(i / 4) * S, S, t));
    _atlas = new T.CanvasTexture(c); _atlas.anisotropy = 4; if (T.SRGBColorSpace) _atlas.colorSpace = T.SRGBColorSpace; return _atlas;
  }
  function texDe(T, mat) {
    if (_tex[mat]) return _tex[mat]; const S = 128, c = document.createElement('canvas'); c.width = c.height = S; pintarTex(c.getContext('2d'), 0, 0, S, mat === 'terra' ? 'pedra' : mat);
    const tx = new T.CanvasTexture(c); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.anisotropy = 4; if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; _tex[mat] = tx; return tx;
  }
  /* cor (absoluta) e ladrilho da célula do subsolo; null = terra natural (o ladrilho 0 de sempre) */
  const ROCHA = [0.55, 0.55, 0.57];
  function celula(map, i, j, k, semTex) {
    const d = map && map.subsolo, m = d && d.mat && d.mat[i + ',' + j + ',' + k];
    if (m && MATS[m]) { if (m === 'terra') return null; const c = hex2(MATS[m].cor), tl = TILE[m] || 0;
      return { tile: tl, cor: (tl === 0 && !semTex) ? c.map((v, q) => Math.min(2, v / TERRA_RGB[q])) : c }; }   /* ladrilho 0 já é marrom: a cor vira um ajuste relativo */
    const mn = minerio(map, i, j, k); if (!mn) return null;
    return { tile: TILE[mn], cor: semTex ? hex2(COR_MIN[mn]) : ROCHA };
  }
  /* acima do chão: os blocos (tijolos com bloco346) viram uma malha fundida por material, com textura (ou cor só, sem texturas) */
  function instalarTijolos() {
    const TJ = window.Tijolos; if (!TJ || !TJ.buildAll || TJ._bn347) return !!(TJ && TJ._bn347); TJ._bn347 = true;
    const b0 = TJ.buildAll;
    TJ.buildAll = function (THREE, tijolos, wireframe) {
      const blocos = (tijolos || []).filter((t) => t && t.bloco346 && (t.formato || 'caixa') === 'caixa' && !t.texturaUrl), resto = (tijolos || []).filter((t) => !(t && t.bloco346 && (t.formato || 'caixa') === 'caixa' && !t.texturaUrl));
      const out = b0.call(this, THREE, resto, wireframe); if (!blocos.length) return out;
      const porMat = new Map(); blocos.forEach((t) => { const k = t.bloco346.temp ? 'temp-' + t.bloco346.mat : t.bloco346.mat; if (!porMat.has(k)) porMat.set(k, []); porMat.get(k).push(t); });
      const semTex = semTexAgora() || wireframe;
      porMat.forEach((L, k) => {
        const mg = this.buildMergedGeometry(L); if (!mg) return; const mat = k.replace(/^temp-/, '');
        const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(mg.positions, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(mg.normals, 3)); geo.setAttribute('color', new THREE.BufferAttribute(mg.colors, 3));
        if (!semTex) { const P = mg.positions, N = mg.normals, n = P.length / 3, uv = new Float32Array(n * 2), s = tamCel(window.View3D && View3D._map) || 1;
          for (let i = 0; i < n; i++) { const ax = Math.abs(N[i * 3]), ay = Math.abs(N[i * 3 + 1]); let u, v; if (ay > 0.5) { u = P[i * 3]; v = P[i * 3 + 2]; } else if (ax > 0.5) { u = P[i * 3 + 2]; v = P[i * 3 + 1]; } else { u = P[i * 3]; v = P[i * 3 + 1]; } uv[i * 2] = u / s; uv[i * 2 + 1] = v / s; }
          geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); }
        const A365 = MATS[mat] && MATS[mat].acab;   /* [365ª, lote 9] metal polido/anodizado, áspero, pedra polida: material próprio (js/rodape-blocos-365.js) */
        const mt = wireframe ? new THREE.MeshBasicMaterial({ color: 0x78c8ff, wireframe: true }) : (A365 && window.RodapeBlocos365 && k.indexOf('temp-') !== 0) ? RodapeBlocos365.materialBloco(THREE, mat, semTex) : new THREE.MeshStandardMaterial(Object.assign({ vertexColors: true, roughness: mat === 'aluminio' ? 0.35 : 0.9, metalness: mat === 'aluminio' ? 0.7 : 0.02 }, semTex ? {} : { map: texDe(THREE, mat) }));
        if (k.indexOf('temp-') === 0) { mt.polygonOffset = true; mt.polygonOffsetFactor = -2; mt.polygonOffsetUnits = -2; }   /* tampa no nível do chão: por cima do piso, sem z-fighting */
        const mesh = new THREE.Mesh(geo, mt); out.push({ mesh, textured: false });
      });
      return out;
    };
    return true;
  }
  let semTexAnt = null;
  setInterval(() => { const st = semTexAgora(); if (semTexAnt !== null && st !== semTexAnt) { const V = window.View3D; try { if (V && V._engine && V._map) { V._engine.rebuildTijolos?.(V._map); V._engine.rebuildSubsolo?.(V._engine.mapData || V._map); } } catch (e) { /* ignora */ } } semTexAnt = st; }, 1000);

  /* ── índice dos blocos (tijolos com bloco346) ── */
  function indice(map) { const ix = new Map(); (map.tijolos || []).forEach((t) => { if (t && t.bloco346 && !t.bloco346.temp) ix.set(t.bloco346.c, t); }); return ix; }
  const tamCel = (map) => (window.Subsolo && Subsolo.tam ? Subsolo.tam(map) : 1);
  function facesDe(mat, idade) {
    const M = MATS[mat] || MATS.terra;
    if (mat === 'grama') return { cor: M.lado, corFaces: [M.lado, M.lado, M.topo, MATS.terra.cor, M.lado, M.lado] };
    if (mat === 'madeira') { const c = mix(M.cor, M.velha, Math.min(1, (idade || 0) / 600000)); return { cor: c, corFaces: null }; }
    return { cor: M.cor, corFaces: null };
  }
  function pintar(t, mat) { const f = facesDe(mat, Date.now() - (t.bloco346.t0 || Date.now())); t.cor = f.cor; t.corFaces = f.corFaces; t.bloco346.mat = mat; }
  function novoBloco(map, i, j, k, mat, temp) {
    const s = tamCel(map), f = facesDe(mat, 0);
    const t = window.Tijolos.add(map, temp ? { x: (i + 0.5) * s, y: 0.004, z: (k + 0.5) * s, sx: s, sy: 0.008, sz: s, cor: f.cor, corFaces: f.corFaces } : { x: (i + 0.5) * s, y: (j + 0.5) * s, z: (k + 0.5) * s, sx: s, sy: s, sz: s, cor: f.cor, corFaces: f.corFaces });
    t.bloco346 = { c: i + ',' + j + ',' + k, i, j, k, mat, t0: Date.now() };
    if (temp) { t.bloco346.temp = true; t.bloco346.expira = Date.now() + Math.max(0, +(cfg().blocoChaoSeg346 ?? 60)) * 1000; t.nome = 'Tampa ' + (MATS[mat] || MATS.terra).nome; }
    else t.nome = (window.Mapping && Mapping._nextObjectName) ? Mapping._nextObjectName(map, (MATS[mat] || MATS.terra).nome) : t.nome;
    return t;
  }
  function refazer(V, salvar) {
    try { if (V._engine.mapData && V._engine.mapData !== V._map) V._engine.mapData.tijolos = V._map.tijolos; V._engine.rebuildTijolos?.(V._map); } catch (e) { /* ignora */ }
    if (salvar) { clearTimeout(refazer._t); refazer._t = setTimeout(() => { try { DB.saveMap(V._map); } catch (e) { /* ignora */ } }, 400); }
  }
  function celulaDoPonto(map, x, y, z) { const s = tamCel(map); return [Math.floor(x / s), Math.floor(y / s), Math.floor(z / s)]; }

  /* ── ferramentas ── */
  function instalarView() {
    const V = window.View3D; if (!V || !V._subsoloClique || !V._tijoloUndo) return false; if (V._blocos346) return true; V._blocos346 = true;
    const sc0 = V._subsoloClique, sa0 = V._subsoloAplicar, un0 = V._tijoloUndo, re0 = V._tijoloRedo, hb0 = V._hotbarLayoutBase, hh0 = V._hotbarBtnHtml;
    V._subsoloClique = function (modo) {
      const eng = this._engine; if (!eng || !eng._ready || !this._map || !window.Tijolos) return sc0.apply(this, arguments);
      if (modo === 'escavar' || modo === 'aterrar') {
        const ray = eng.centerRay(this._camera), h = eng.raycastMira ? eng.raycastMira(ray.origin, ray.dir) : null;
        if (h && h.t <= 14 && h.type === 'tijolo') {
          const e = 0.02, sg = modo === 'escavar' ? -1 : 1, c = celulaDoPonto(this._map, h.x + sg * h.normal.x * e, h.y + sg * h.normal.y * e, h.z + sg * h.normal.z * e), ix = indice(this._map);
          if (modo === 'escavar') { const t = ix.get(c.join(',')); if (t) { Tijolos.remove(this._map, t.id); (this._tijoloUndoStack = this._tijoloUndoStack || []).push({ bloco346: 'remover', t }); this._tijoloRedoStack = []; refazer(this, true); this._renderTijoloPanel?.(); return; } }
          else if (c[1] >= 0 && !ix.has(c.join(','))) { const t = novoBloco(this._map, c[0], c[1], c[2], matAtual()); (this._tijoloUndoStack = this._tijoloUndoStack || []).push({ tijolos: [t] }); this._tijoloRedoStack = []; refazer(this, true); this._renderTijoloPanel?.(); return; }
        }
        if (modo === 'aterrar') {
          const a = window.Subsolo && Subsolo.alvo(eng, this._camera, 'aterrar');
          if (!a && h && h.t <= 14 && h.type === 'floor' && h.normal.y > 0.5) {
            const c = celulaDoPonto(this._map, h.x, 0.01, h.z), ix = indice(this._map);
            if (!ix.has(c[0] + ',0,' + c[2])) { const t = novoBloco(this._map, c[0], 0, c[2], matAtual()); (this._tijoloUndoStack = this._tijoloUndoStack || []).push({ tijolos: [t] }); this._tijoloRedoStack = []; refazer(this, true); this._renderTijoloPanel?.(); return; }
          }
        }
      }
      return sc0.apply(this, arguments);
    };
    V._subsoloAplicar = function (modo, c) {
      const map = this._map; let achou = null;
      if (modo === 'escavar' && map && c && c.j < 0) achou = minerio(map, c.i, c.j, c.k);
      const ok = sa0.apply(this, arguments); if (!ok || !map || !c) return ok;
      const d = map.subsolo, key = c.i + ',' + c.j + ',' + c.k;
      if (modo === 'escavar') {
        if (d && d.mat && d.mat[key]) delete d.mat[key];
        if (achou) { d.achados = d.achados || {}; d.achados[achou] = (d.achados[achou] || 0) + 1; toast('⛏️ Achou ' + NOME_MIN[achou] + '! (' + Object.entries(d.achados).map(([k, v]) => NOME_MIN[k].replace('💎 ', '') + ' ' + v).join(' · ') + ')', achou === 'diamante' ? 'ok' : 'info', 2600); }
      } else if (modo === 'aterrar') {
        const mat = matAtual();
        if (mat !== 'terra' && d) { d.mat = d.mat || {}; d.mat[key] = mat; this._engine.rebuildSubsolo?.(this._engine.mapData || map); }
        if (c.j === -1 && +(cfg().blocoChaoSeg346 ?? 60) > 0) { novoBloco(map, c.i, -1, c.k, mat, true); refazer(this, true); }
      }
      return ok;
    };
    V._tijoloUndo = function () {
      const st = this._tijoloUndoStack || [], e = st[st.length - 1];
      if (e && e.bloco346 === 'remover') { st.pop(); (this._map.tijolos = this._map.tijolos || []).push(e.t); (this._tijoloRedoStack = this._tijoloRedoStack || []).push(e); refazer(this, true); this._renderTijoloPanel?.(); return; }
      return un0.apply(this, arguments);
    };
    V._tijoloRedo = function () {
      const st = this._tijoloRedoStack || [], e = st[st.length - 1];
      if (e && e.bloco346 === 'remover') { st.pop(); Tijolos.remove(this._map, e.t.id); (this._tijoloUndoStack = this._tijoloUndoStack || []).push(e); refazer(this, true); this._renderTijoloPanel?.(); return; }
      return re0.apply(this, arguments);
    };
    /* rodapé: Escavar/Aterrar como botões da barra (opção) */
    if (hb0) V._hotbarLayoutBase = function () {
      const b = hb0.apply(this, arguments), d0 = b.defs;
      b.defs = () => { const L = d0(); if (cfg().blocosRodape346 === true) { const M = MATS[matAtual()]; L.push({ id: 'escavar', tool: 'escavar', icon: '⛏️', label: 'Escavar (tira a célula/bloco na mira)' }, { id: 'aterrar', tool: 'aterrar', icon: M.ic, label: 'Aterrar / colocar bloco de ' + M.nome + ' (tecla B troca o material)' }); } return L; };
      return b;
    };
    if (hh0) V._hotbarBtnHtml = function (slot) { let h = hh0.apply(this, arguments); if (slot && slot.tool === 'aterrar') h = h.replace('</button>', '<span class="v3d-hotbar-sub">' + MATS[matAtual()].nome + '</span></button>'); return h; };
    return true;
  }
  function atualizarRodape() { const V = window.View3D; try { if (V && V._hotbarLayout) { V._hotbarLayout._carregado = false; V._renderHotbar(); } } catch (e) { /* ignora */ } }
  /* tecla B: troca o material com o Aterrar ativo */
  document.addEventListener('keydown', (e) => {
    const V = window.View3D; if (!V || V._buildTool !== 'aterrar' || e.key.toLowerCase() !== 'b' || e.ctrlKey || e.altKey || e.metaKey) return;
    const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.isContentEditable)) return;
    const k = ORDEM.indexOf(matAtual()), prox = ORDEM[(k + 1) % ORDEM.length];
    Promise.resolve(setCfg({ blocoMaterial346: prox })).then(() => { atualizarRodape(); syncSelects(); }); toast(MATS[prox].ic + ' Material do bloco: ' + MATS[prox].nome + ' — ' + MATS[prox].nat, 'info', 1800);
  });

  /* ── natureza (a cada 0,5 s no Ver em 3D) ── */
  function natureza() {
    const V = window.View3D, map = V && V._map; if (!map || !V._engine || !V._engine._ready || !Array.isArray(map.tijolos) || !V._container || !V._container.isConnected) return;
    const agora = Date.now(), ix = indice(map), gramaMs = Math.max(5, +(cfg().gramaSeg346 ?? 60)) * 1000; let mudou = false;
    for (let n = map.tijolos.length - 1; n >= 0; n--) {
      const t = map.tijolos[n], b = t && t.bloco346; if (!b) continue;
      if (b.temp) { if (agora >= (b.expira || 0)) { map.tijolos.splice(n, 1); mudou = true; } continue; }
      if (cfg().blocoNatureza346 === false) continue;
      const acima = ix.has(b.i + ',' + (b.j + 1) + ',' + b.k);
      if (b.mat === 'terra' && !acima) { b.tl = b.tl || agora; if (agora - b.tl >= gramaMs) { pintar(t, 'grama'); mudou = true; } }
      else if (b.mat === 'terra') b.tl = 0;
      else if (b.mat === 'grama' && acima) { pintar(t, 'terra'); b.tl = 0; mudou = true; }
      else if (b.mat === 'madeira') { const f = Math.min(1, (agora - b.t0) / 600000); if (f < 1 && Math.round(f * 40) !== b.velho) { b.velho = Math.round(f * 40); pintar(t, 'madeira'); mudou = true; } }
      else if (b.mat === 'areia') {
        const abaixo = b.j - 1, livre = b.j > 0 ? !ix.has(b.i + ',' + abaixo + ',' + b.k) && !objetoEmbaixo(map, t) : (window.Subsolo && Subsolo.escavado && Subsolo.escavado(map, b.i, -1, b.k));
        if (livre) {
          if (b.j > 0) { ix.delete(b.c); b.j = abaixo; b.c = b.i + ',' + b.j + ',' + b.k; t.y -= tamCel(map); ix.set(b.c, t); mudou = true; }
          else { map.tijolos.splice(n, 1); ix.delete(b.c); try { Subsolo.aterrarCel(map, b.i, -1, b.k); const d = map.subsolo; d.mat = d.mat || {}; d.mat[b.i + ',-1,' + b.k] = 'areia'; V._engine.rebuildSubsolo?.(V._engine.mapData || map); } catch (e) { /* ignora */ } mudou = true; }
        }
      }
    }
    if (mudou) refazer(V, true);
  }
  function objetoEmbaixo(map, t) {
    const y = t.y - t.sy / 2; if (y <= 0.01) return true;
    try { return window.Mapping && Mapping.alturaDoPiso ? Mapping.alturaDoPiso(map, t.x, t.z, { limite: y + 0.01 }) >= y - 0.02 : false; } catch (e) { return false; }
  }
  setInterval(() => { try { natureza(); } catch (e) { /* ignora */ } }, 500);

  /* ── interface: Configurações 3D › 🎛️ Rodapé e painel 🧱 Blocos ── */
  const optsMat = () => ORDEM.map((k) => '<option value="' + k + '"' + (k === matAtual() ? ' selected' : '') + '>' + MATS[k].ic + ' ' + MATS[k].nome + ' — ' + MATS[k].nat + '</option>').join('');
  function syncSelects() { document.querySelectorAll('select.blocomat346').forEach((s) => { if (s.value !== matAtual()) s.value = matAtual(); }); }
  function ligarSelect(sel) { sel.addEventListener('change', () => { Promise.resolve(setCfg({ blocoMaterial346: sel.value })).then(() => { atualizarRodape(); syncSelects(); }); }); ['keydown', 'mousedown', 'pointerdown'].forEach((t) => sel.addEventListener(t, (e) => e.stopPropagation())); }
  setInterval(() => {
    const ref = document.getElementById('mc-layout-rodape');
    if (ref && !document.getElementById('mc-blocos346')) {
      const c = cfg(), w = document.createElement('div'); w.id = 'mc-blocos346'; w.style.margin = '0 0 10px';
      w.innerHTML = '<label class="radio-opt"><input type="checkbox" data-k="blocosRodape346"' + (c.blocosRodape346 === true ? ' checked' : '') + '><span><span class="t">⛏️ Escavar e 🟫 Aterrar no rodapé</span><br><span class="d">Os dois botões entram na barra de baixo do "Ver em 3D" (dá para mover/ocultar como os outros). Com o Aterrar ativo, a tecla B troca o material.</span></span></label>'
        + '<label class="field" style="margin-top:6px"><span class="lbl">Material do bloco (Aterrar)</span><select class="blocomat346">' + optsMat() + '</select></label>'
        + '<label class="field" style="margin-top:6px" title="Ao aterrar a célula logo abaixo do chão, a tampa mostra a textura do bloco por este tempo e depois volta a ser chão (0 = volta na hora)"><span class="lbl">Tempo da textura do bloco no chão (s)</span><input type="number" min="0" max="3600" step="5" data-k="blocoChaoSeg346" value="' + (+(c.blocoChaoSeg346 ?? 60)) + '"></label>'
        + '<label class="field" style="margin-top:6px" title="Um bloco de terra com o topo livre vira grama depois deste tempo"><span class="lbl">Tempo para a terra virar grama (s)</span><input type="number" min="5" max="3600" step="5" data-k="gramaSeg346" value="' + (+(c.gramaSeg346 ?? 60)) + '"></label>'
        + '<label class="radio-opt" style="margin-top:6px"><input type="checkbox" data-k="blocoNatureza346"' + (c.blocoNatureza346 !== false ? ' checked' : '') + '><span><span class="t">Natureza dos blocos (padrão)</span><br><span class="d">Terra vira grama, areia cai, madeira envelhece; pedra, alumínio e tijolo ficam estáveis.</span></span></label>'
        + '<label class="radio-opt" style="margin-top:4px"><input type="checkbox" data-k="blocoMinerios346"' + (c.blocoMinerios346 !== false ? ' checked' : '') + '><span><span class="t">Minérios no subsolo (padrão)</span><br><span class="d">Carvão a partir de 4 m, ferro a partir de 8 m e diamante a partir de 16 m de profundidade, nas paredes da escavação.</span></span></label>';
      const sec = ref.closest('.mapconfig-section') || ref.parentNode; const tit = document.getElementById('mc-rodape-tit352'); sec.insertBefore(w, tit && tit.parentNode === sec ? tit : ref);   /* [352ª] as opções ficam ANTES do título dos botões */
      w.querySelectorAll('[data-k]').forEach((i) => i.addEventListener('change', () => { const v = i.type === 'checkbox' ? i.checked : Math.max(+i.min || 0, +i.value || 0); Promise.resolve(setCfg({ [i.dataset.k]: v })).then(() => { if (i.dataset.k === 'blocosRodape346') atualizarRodape(); if (i.dataset.k === 'blocoMinerios346') { try { View3D._engine.rebuildSubsolo?.(View3D._engine.mapData || View3D._map); } catch (e) { /* ignora */ } } }); }));
      ligarSelect(w.querySelector('select'));
    }
    const pn = document.querySelector('#v3d-tijolo-panel'), bt = pn && pn.querySelector('#tj-aterrar');
    if (bt && !pn.querySelector('.blocomat346')) {
      const l = document.createElement('label'); l.style.cssText = 'display:flex;gap:6px;align-items:center;font-size:12px;margin:2px 0 4px';
      l.innerHTML = '<span>Bloco:</span><select class="blocomat346" style="flex:1;min-width:0" title="Material do Aterrar / bloco acima do chão">' + optsMat() + '</select>';
      bt.parentNode.parentNode.insertBefore(l, bt.parentNode.nextSibling); ligarSelect(l.querySelector('select'));
    }
  }, 800);
  window.BlocosNatureza346 = { MATS, ORDEM, corCelula, minerio, indice, natureza, novoBloco, atlas, texDe, celula, TERRA_RGB, TILE, pintarTex };
  let n = 0; const iv = setInterval(() => { const a = instalarView(), b = instalarTijolos(); if ((a && b) || ++n > 300) clearInterval(iv); }, 200);
})();
