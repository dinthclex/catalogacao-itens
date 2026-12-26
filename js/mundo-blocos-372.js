/* =====================================================================================================================
 * js/mundo-blocos-372.js — [372ª rodada] MUNDO DE BLOCOS POR CHUNKS + ÁGUA QUE FLUI (window.MundoBlocos372)
 *
 * Pedido (literal): "Sobre a sistemática de construção do mundo, retirar blocos do mundo, colocar blocos no mundo. Blocos com tipos de
 * materiais variados. Deve ter o bloco de água, na verdade é a água apenas, porém, quando é colocada no mundo, flui em um sentido. Pesquise
 * como poder fazer isso, ao colocar a água em uma posição de bloco no mundo, ela flui e vai diminuindo até quantos blocos a frente? Na
 * posição que foi colocada, passa a ser fonte. e se propaga. Se for colocada em um lugar alto, se propaga e se espalha até essa quantidade
 * de blocos, atualizando os blocos até onde ela se propagou a cada porção de tempo definida. Deve funcionar de perto e de longe. A textura
 * animada, olhando de longe, não deve ser animada se consumir muito mais para isso. Faça teste com cenário, com várias fontes de água e
 * lagos. Estruture o renderizador para otimizar a cena, sem remendos, mas sim com passos bem definidos e organizados de modo que funcione
 * muito bem com muitas edições no mundo sem objetos do catálogo e com objetos do catálogo."
 *
 * COMO ERA: os blocos (⛏️ Escavar / 🟫 Aterrar, 346ª) são tijolos com `bloco346`; a CADA edição o motor refazia TODOS os tijolos do mapa
 * (Engine3D.rebuildTijolos → Tijolos.buildAll → uma malha fundida por material com o mundo inteiro). Com milhares de blocos, cada clique
 * custava o mundo todo, e não havia água.
 *
 * COMO FICOU — quatro passos fixos, nesta ordem (pesquisa: assets/pesquisas/mundo-blocos-agua-372.md):
 *   1. SINCRONIZAR (dados → grade): os tijolos `bloco346` do mapa continuam sendo os dados (salvar, desfazer, natureza, exportar: iguais).
 *      Quando o motor pede "refazer os tijolos", este módulo compara o mapa com a grade de voxels (chunks de 16 × 16 × 16 blocos) e marca
 *      como SUJOS só os chunks que mudaram (e o vizinho, se a mudança foi na borda). Nada é remontado do zero.
 *   2. SIMULAR A ÁGUA em tiques fixos (padrão 250 ms = 1 bloco por tique, como os 5 tiques de jogo do Minecraft): fila de células a
 *      reavaliar; fonte = nível 8; corre até 7 blocos no plano, perdendo 1 nível por bloco; cai sem limite (a queda chega "cheia" e volta
 *      a correr 7 blocos ao bater no chão); escolhe o lado do buraco mais próximo (até 4 blocos); duas fontes ao lado de uma célula com chão
 *      criam outra fonte; tirando a fonte, a água corrente recua 1 nível por tique até secar. Só as células vizinhas de uma mudança entram
 *      na fila — água parada não custa nada.
 *   3. REMALHAR os chunks sujos com ORÇAMENTO por quadro (padrão 4 ms, os mais perto da câmera primeiro): malha "gulosa" (greedy
 *      meshing: faces iguais e encostadas viram um retângulo só) para os blocos e uma malha separada, transparente, para a água.
 *   4. VISIBILIDADE: chunk além da distância de renderização fica fora do desenho; água a até "animar até" (padrão 40 m) usa o material
 *      animado (só um deslocamento de textura por quadro); mais longe, o mesmo desenho parado (sem custo de animação).
 *   A água entra no 🟫 Aterrar como mais um material (💧 Água: coloca uma FONTE); ⛏️ Escavar mirando a água tira a fonte.
 *   Configurações 3D › "🧱 Mundo de blocos e água (372ª)".
 * JavaScript global puro; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (window.MundoBlocos372) return;
  const CH = 16, CH3 = CH * CH * CH;
  const PADRAO = { ativo: true, tique: 250, alcance: 7, animarAte: 40, orcamentoMs: 4, celulasPorTique: 6000, assentarAoAbrir: true };
  const cfg = () => Object.assign({}, PADRAO, ((window.MapConfig && MapConfig._cache) || {}).mundo372 || {});
  const est = { chunks: 0, comMalha: 0, remalhados: 0, msMalha: 0, quads: 0, celulasAgua: 0, fontes: 0, tiques: 0, msAgua: 0, sincronias: 0, msSinc: 0, fila: 0, filaAgua: 0, perto: 0, longe: 0 };
  const API = window.MundoBlocos372 = { est, cfg, PADRAO, CH };
  const ck = (cx, cy, cz) => cx + ',' + cy + ',' + cz;
  const key = (i, j, k) => i + ',' + j + ',' + k;
  const fdiv = (a) => Math.floor(a / CH);
  const mod = (a) => ((a % CH) + CH) % CH;
  const hexRgb = (h) => { const n = parseInt(String(h || '#888888').replace('#', '').slice(0, 6), 16) || 0; return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
  const ehBloco = (t) => t && t.bloco346 && !t.bloco346.temp && (t.formato || 'caixa') === 'caixa' && !t.texturaUrl;
  const ligado = () => cfg().ativo !== false;
  const VIZ = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  const HOR = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];

  // ───────────────────────── texturas (procedurais, compartilhadas) ─────────────────────────
  let TEX = null;
  function texturas(T) {
    if (TEX && TEX.T === T) return TEX;
    const mk = (fn, n) => { const c = document.createElement('canvas'); c.width = c.height = n; fn(c.getContext('2d'), n); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 2; if ('colorSpace' in t && T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; return t; };
    const grao = (g, n) => { const im = g.createImageData(n, n); let s = 372; for (let i = 0; i < n * n; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; const v = 205 + (s % 50); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = v; im.data[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; g.strokeRect(1, 1, n - 2, n - 2); };
    const ondas = (g, n) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, n, n); for (let y = 0; y < n; y++) for (let x = 0; x < n; x += 2) { const a = 2 * Math.PI / n, v = 0.5 + 0.25 * Math.sin(a * (3 * x + 2 * y)) + 0.25 * Math.sin(a * (2 * x - 3 * y));   /* periódica no tamanho da textura: sem emenda entre um bloco e outro */ const c = Math.round(185 + v * 70); g.fillStyle = 'rgb(' + c + ',' + c + ',255)'; g.fillRect(x, y, 2, 1); } };
    TEX = { T, bloco: mk(grao, 64), aguaPerto: mk(ondas, 128), aguaLonge: null };
    TEX.aguaLonge = TEX.aguaPerto.clone(); TEX.aguaLonge.needsUpdate = true;
    return TEX;
  }
  function materiais(S) {
    if (S.mats) return S.mats; const T = S.T, X = texturas(T), semTex = !!(((window.MapConfig && MapConfig._cache) || {}).semTexturas3D);
    const base = { vertexColors: true, map: semTex ? null : X.bloco };
    S.mats = {
      fosco: new T.MeshStandardMaterial(Object.assign({ roughness: 0.92, metalness: 0 }, base)),
      metal: new T.MeshStandardMaterial(Object.assign({ roughness: 0.35, metalness: 0.55 }, base)),
      aguaPerto: new T.MeshStandardMaterial({ color: 0x3f86d8, map: X.aguaPerto, transparent: true, opacity: 0.74, roughness: 0.12, metalness: 0.05, depthWrite: false, side: T.DoubleSide }),
      aguaLonge: new T.MeshStandardMaterial({ color: 0x3f86d8, map: X.aguaLonge, transparent: true, opacity: 0.74, roughness: 0.12, metalness: 0.05, depthWrite: false, side: T.DoubleSide }),
    };
    S.mats.aguaPerto.userData.manterProfundidade = true; S.mats.aguaLonge.userData.manterProfundidade = true;   /* js/vidros-renderizacao.js não mexe */
    return S.mats;
  }

  // ───────────────────────── estado por motor ─────────────────────────
  function estado(eng) {
    const S0 = eng._mb372; if (S0 && S0.g === eng._group && S0.raiz.parent === eng._group) return S0;
    if (S0) descartar(eng, S0);
    const T = eng.THREE; const raiz = new T.Group(); raiz.name = 'mundoBlocos372'; raiz.userData.semOrcamento = true; raiz.userData.mundo372 = true;
    eng._group.add(raiz);
    const S = eng._mb372 = { eng, g: eng._group, raiz, T, chunks: new Map(), cel: new Map(), apar: new Map(), aparLista: [null], fila: new Set(), agua: new Map(), fontes: new Set(), fontesAuto: new Set(), filaAgua: new Set(), acc: 0, map: null, s: 1, tVis: 0, mats: null };
    return S;
  }
  function descartar(eng, S) {
    S.chunks.forEach((c) => tirarMalhas(S, c));
    if (S.raiz.parent) S.raiz.parent.remove(S.raiz);
    if (S.mats) Object.values(S.mats).forEach((m) => m.dispose && m.dispose());
    eng._mb372 = null;
  }
  function tirarMalhas(S, c) {
    [c.mesh, c.maguas].forEach((m) => { if (!m) return; if (m.parent) m.parent.remove(m); m.geometry.dispose(); const pm = S.eng._pickMeshes; if (pm) { const i = pm.indexOf(m); if (i >= 0) pm.splice(i, 1); } });
    c.mesh = null; c.maguas = null;
  }
  function chunkDe(S, i, j, k, criar) {
    const cx = fdiv(i), cy = fdiv(j), cz = fdiv(k), kk = ck(cx, cy, cz); let c = S.chunks.get(kk);
    if (!c && criar) { c = { k: kk, cx, cy, cz, v: new Uint16Array(CH3), n: 0, aguas: new Set(), mesh: null, maguas: null }; S.chunks.set(kk, c); }
    return c;
  }
  const idx = (i, j, k) => mod(i) + mod(j) * CH + mod(k) * CH * CH;
  function voxel(S, i, j, k) { const c = S.chunks.get(ck(fdiv(i), fdiv(j), fdiv(k))); return c ? c.v[idx(i, j, k)] : 0; }
  function sujar(S, i, j, k) {
    const c = chunkDe(S, i, j, k, true); S.fila.add(c.k);
    const li = mod(i), lj = mod(j), lk = mod(k);   /* na borda, o vizinho também (a face entre os dois muda) */
    if (li === 0) S.fila.add(ck(c.cx - 1, c.cy, c.cz)); if (li === CH - 1) S.fila.add(ck(c.cx + 1, c.cy, c.cz));
    if (lj === 0) S.fila.add(ck(c.cx, c.cy - 1, c.cz)); if (lj === CH - 1) S.fila.add(ck(c.cx, c.cy + 1, c.cz));
    if (lk === 0) S.fila.add(ck(c.cx, c.cy, c.cz - 1)); if (lk === CH - 1) S.fila.add(ck(c.cx, c.cy, c.cz + 1));
  }

  // ───────────────────────── 1) sincronizar dados → grade ─────────────────────────
  /** código de aparência (material + cores das 6 faces): blocos com o mesmo código se fundem na malha gulosa */
  const APC = new WeakMap();   /* tijolo → { cor, faces, mat, c }: sem montar a assinatura de novo se nada mudou (sincronizar fica barato) */
  function aparencia(S, t) {
    const ca = APC.get(t); if (ca && ca.S === S && ca.cor === t.cor && ca.faces === t.corFaces && ca.mat === t.bloco346.mat) return ca.c;
    const c0 = aparencia0(S, t); APC.set(t, { S, cor: t.cor, faces: t.corFaces, mat: t.bloco346.mat, c: c0 }); return c0;
  }
  function aparencia0(S, t) {
    const mat = t.bloco346.mat || 'terra', faces = Array.isArray(t.corFaces) && t.corFaces.length === 6 ? t.corFaces : null;
    const sig = mat + '|' + (t.cor || '') + '|' + (faces ? faces.join(',') : ''); let c = S.apar.get(sig);
    if (c == null) {
      const BN = window.BlocosNatureza346, M = (BN && BN.MATS && BN.MATS[mat]) || {}, cor = hexRgb(t.cor || M.cor);
      c = S.aparLista.length; S.aparLista.push({ mat, faces: [0, 1, 2, 3, 4, 5].map((f) => (faces ? hexRgb(faces[f]) : cor)), classe: (mat === 'aluminio' || (M.acab && M.acab.metal)) ? 'metal' : 'fosco' });
      S.apar.set(sig, c);
    }
    return c;
  }
  function sincronizar(eng, map) {
    if (!eng || !eng._group || !eng.THREE || !map || !ligado()) return;
    const t0 = performance.now(), S = estado(eng), s = (window.Subsolo && Subsolo.tam ? Subsolo.tam(map) : 1) || 1;
    if (S.map !== map || S.s !== s) { /* mapa novo (ou célula de outro tamanho): grade do zero */
      S.chunks.forEach((c) => tirarMalhas(S, c)); S.chunks.clear(); S.cel.clear(); S.agua.clear(); S.fontesAuto.clear(); S.filaAgua.clear(); S.fila.clear();
      S.map = map; S.s = s; S.fontes = new Set(((map.agua372 && map.agua372.fontes) || []).map(String)); S.fontes.forEach((k) => S.filaAgua.add(k)); S.assentar = cfg().assentarAoAbrir !== false;
    }
    const novo = new Map(); (map.tijolos || []).forEach((t) => { if (ehBloco(t)) novo.set(t.bloco346.c, aparencia(S, t)); });
    let fontesMudaram = false; const inicial = S.cel.size === 0;   /* ao abrir, a água só parte das fontes (não de cada bloco montado) */
    const mudou = (kk, cod) => { const [i, j, k] = kk.split(',').map(Number); const c = chunkDe(S, i, j, k, true), ix = idx(i, j, k), antes = c.v[ix]; c.v[ix] = cod; c.n += (cod ? 1 : 0) - (antes ? 1 : 0); sujar(S, i, j, k); if (!inicial) { S.filaAgua.add(kk); VIZ.forEach((d) => S.filaAgua.add(key(i + d[0], j + d[1], k + d[2]))); } if (cod && (S.fontes.delete(kk) | S.fontesAuto.delete(kk))) fontesMudaram = true; };   /* bloco posto no lugar de uma fonte: a fonte acaba */
    S.cel.forEach((cod, kk) => { if (!novo.has(kk)) mudou(kk, 0); });
    novo.forEach((cod, kk) => { if (S.cel.get(kk) !== cod) mudou(kk, cod); });
    S.cel = novo; if (fontesMudaram) salvarDepois(S); est.sincronias++; est.msSinc = +(performance.now() - t0).toFixed(1);
  }

  // ───────────────────────── 2) água ─────────────────────────
  function solidoCel(S, i, j, k) {
    if (voxel(S, i, j, k)) return true;
    if (j < 0) { const Sb = window.Subsolo; return Sb && Sb.solido ? Sb.solido(S.map, i, j, k) : true; }
    return false;
  }
  const livre = (S, i, j, k) => !solidoCel(S, i, j, k);
  /** direções preferidas para a água que está em (i,j,k) correr de lado: as que levam ao buraco mais perto (até 4 blocos); sem buraco, todas */
  function preferidas(S, i, j, k, memo) {
    const kk = key(i, j, k); if (memo.has(kk)) return memo.get(kk);
    let melhor = 99; const ok = [];
    HOR.forEach((d, di) => {
      let dist = 99; const fila = [[i + d[0], k + d[2], 1]], visto = new Set([i + ',' + k]);
      while (fila.length) { const [x, z, n] = fila.shift(); const kz = x + ',' + z; if (visto.has(kz) || n > 4) continue; visto.add(kz); if (!livre(S, x, j, z)) continue; if (livre(S, x, j - 1, z)) { dist = n; break; } HOR.forEach((e) => fila.push([x + e[0], z + e[2], n + 1])); }
      if (!livre(S, i + d[0], j, k + d[2])) dist = 999; ok.push([di, dist]); if (dist < melhor) melhor = dist;
    });
    const r = new Set(ok.filter(([, dist]) => dist < 999 && (melhor >= 99 || dist === melhor)).map(([di]) => di));
    memo.set(kk, r); return r;
  }
  function desejado(S, i, j, k, memo, alc) {
    if (!livre(S, i, j, k)) return null;
    const kk = key(i, j, k);
    if (S.fontes.has(kk) || S.fontesAuto.has(kk)) return { n: 8, cai: false };
    if (S.agua.has(key(i, j + 1, k))) return { n: alc, cai: true };   /* água em cima: queda (cheia) */
    let fontesViz = 0, best = 0;
    HOR.forEach((d, di) => {
      const wi = i - d[0], wk = k - d[2], w = S.agua.get(key(wi, j, wk)); if (!w) return;   /* vizinho w, que correria na direção d para chegar aqui */
      if (w.n === 8) fontesViz++;
      const emite = (w.n === 8 || w.cai) ? alc : w.n - 1; if (emite <= 0) return;
      if (w.n !== 8 && !solidoCel(S, wi, j - 1, wk)) return;   /* corrente sem chão embaixo (cai ou está sobre a água) não se espalha de lado */
      if (!preferidas(S, wi, j, wk, memo).has(di)) return;
      if (emite > best) best = emite;
    });
    /* fonte infinita: 2+ fontes ao lado e chão (ou fonte) embaixo */
    if (fontesViz >= 2 && (solidoCel(S, i, j - 1, k) || S.fontes.has(key(i, j - 1, k)) || S.fontesAuto.has(key(i, j - 1, k)))) { S.fontesAuto.add(kk); return { n: 8, cai: false }; }
    return best > 0 ? { n: best, cai: false } : null;
  }
  function tique(S) {
    const t0 = performance.now(), c = cfg(), alc = Math.max(1, Math.min(7, +c.alcance || 7)), lim = Math.max(200, +c.celulasPorTique || 6000);
    if (!S.filaAgua.size) return 0;
    const F = [...S.filaAgua]; S.filaAgua = new Set(); if (F.length > lim) F.slice(lim).forEach((k) => S.filaAgua.add(k));
    const memo = new Map(), mud = [];
    for (let q = 0; q < Math.min(F.length, lim); q++) {
      const kk = F[q], [i, j, k] = kk.split(',').map(Number); if (j < -60 || j > 400) continue;
      const a = S.agua.get(kk), d = desejado(S, i, j, k, memo, alc);
      if (!a && !d) { S.fontesAuto.delete(kk); continue; }
      if (a && d && a.n === d.n && a.cai === d.cai) continue;
      mud.push([kk, i, j, k, d]);
    }
    /* aplica todas de uma vez (a simulação de um tique lê o estado do tique anterior) */
    mud.forEach(([kk, i, j, k, d]) => {
      const c0 = chunkDe(S, i, j, k, true);
      if (d) { S.agua.set(kk, d); c0.aguas.add(kk); } else { S.agua.delete(kk); c0.aguas.delete(kk); S.fontesAuto.delete(kk); }
      sujar(S, i, j, k); S.filaAgua.add(kk); VIZ.forEach((v) => S.filaAgua.add(key(i + v[0], j + v[1], k + v[2])));
    });
    est.tiques++; est.msAgua = +(performance.now() - t0).toFixed(2); est.celulasAgua = S.agua.size; est.fontes = S.fontes.size + S.fontesAuto.size;
    return mud.length;
  }

  // ───────────────────────── 3) malhas (gulosa para blocos, simples para água) ─────────────────────────
  function remalhar(S, c) {
    const T = S.T, s = S.s, ox = c.cx * CH, oy = c.cy * CH, oz = c.cz * CH;
    const B = { fosco: { p: [], n: [], c: [], u: [], i: [] }, metal: { p: [], n: [], c: [], u: [], i: [] } };
    const getL = (x, y, z) => (x >= 0 && x < CH && y >= 0 && y < CH && z >= 0 && z < CH) ? c.v[x + y * CH + z * CH * CH] : voxel(S, ox + x, oy + y, oz + z);
    const mask = new Int32Array(CH * CH), x = [0, 0, 0], q = [0, 0, 0]; let quads = 0;
    if (c.n > 0) for (let d = 0; d < 3; d++) {
      const u = (d + 1) % 3, v = (d + 2) % 3; q[0] = q[1] = q[2] = 0; q[d] = 1;
      for (x[d] = -1; x[d] < CH; x[d]++) {
        let n = 0;
        for (x[v] = 0; x[v] < CH; x[v]++) for (x[u] = 0; x[u] < CH; x[u]++, n++) {
          const a = getL(x[0], x[1], x[2]), b = getL(x[0] + q[0], x[1] + q[1], x[2] + q[2]);
          let m = 0; if (a && !b && x[d] >= 0) m = a; else if (b && !a && x[d] < CH - 1) m = -b;
          mask[n] = m;
        }
        n = 0;
        for (let j = 0; j < CH; j++) for (let i = 0; i < CH;) {
          const m = mask[n]; if (!m) { i++; n++; continue; }
          let w = 1; while (i + w < CH && mask[n + w] === m) w++;
          let h = 1, ok = true; while (j + h < CH) { for (let k = 0; k < w; k++) if (mask[n + k + h * CH] !== m) { ok = false; break; } if (!ok) break; h++; }
          x[u] = i; x[v] = j; const du = [0, 0, 0], dv = [0, 0, 0]; du[u] = w; dv[v] = h;
          const ap = S.aparLista[Math.abs(m)], pos = m > 0, fi = d * 2 + (pos ? 0 : 1), cor = ap.faces[fi], b = B[ap.classe] || B.fosco, base = b.p.length / 3;
          const px = x[0] + q[0], py = x[1] + q[1], pz = x[2] + q[2];   /* plano da face: x[d] + 1 */
          const P = [[px, py, pz], [px + du[0], py + du[1], pz + du[2]], [px + du[0] + dv[0], py + du[1] + dv[1], pz + du[2] + dv[2]], [px + dv[0], py + dv[1], pz + dv[2]]];
          const nrm = [0, 0, 0]; nrm[d] = pos ? 1 : -1;
          P.forEach((p) => { const wx = (ox + p[0]) * s, wy = (oy + p[1]) * s, wz = (oz + p[2]) * s; b.p.push(wx, wy, wz); b.n.push(nrm[0], nrm[1], nrm[2]); b.c.push(cor[0], cor[1], cor[2]); const W = [wx / s, wy / s, wz / s]; b.u.push(W[u], W[v]); });
          if (pos) b.i.push(base, base + 1, base + 2, base, base + 2, base + 3); else b.i.push(base, base + 2, base + 1, base, base + 3, base + 2);
          quads++;
          for (let l = 0; l < h; l++) for (let k = 0; k < w; k++) mask[n + k + l * CH] = 0;
          i += w; n += w;
        }
      }
    }
    tirarMalhas(S, c);
    const M = materiais(S);
    const tot = B.fosco.p.length + B.metal.p.length;
    if (tot) {
      const P = [], N = [], C = [], U = [], I = []; const grupos = []; let iOff = 0, vOff = 0;
      ['fosco', 'metal'].forEach((cl, mi) => { const b = B[cl]; if (!b.i.length) return; b.p.forEach((v) => P.push(v)); b.n.forEach((v) => N.push(v)); b.c.forEach((v) => C.push(v)); b.u.forEach((v) => U.push(v)); b.i.forEach((v) => I.push(v + vOff)); grupos.push([iOff, b.i.length, mi]); iOff += b.i.length; vOff += b.p.length / 3; });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
      g.setIndex(vOff > 65000 ? new T.Uint32BufferAttribute(I, 1) : new T.Uint16BufferAttribute(I, 1)); grupos.forEach(([st, cn, mi]) => g.addGroup(st, cn, mi)); g.computeBoundingSphere(); g.computeBoundingBox();
      const ms = new T.Mesh(g, [M.fosco, M.metal]); ms.castShadow = true; ms.receiveShadow = true; ms.matrixAutoUpdate = false; ms.updateMatrix();
      ms.userData = { pick: { type: 'tijolo', id: 'tijolos-merged' }, mundo372: c.k, semOrcamento: true };
      S.raiz.add(ms); c.mesh = ms; if (S.eng._pickMeshes) S.eng._pickMeshes.push(ms);
    }
    if (c.aguas.size) c.maguas = malhaAgua(S, c);
    est.quads = quads;
  }
  function alturaAgua(S, i, j, k) {
    const a = S.agua.get(key(i, j, k)); if (!a) return 0;
    if (S.agua.has(key(i, j + 1, k))) return 1;
    return a.n === 8 ? 0.88 : a.cai ? 0.88 : Math.max(0.1, a.n / 8 * 0.88);
  }
  function malhaAgua(S, c) {
    const T = S.T, s = S.s, P = [], N = [], U = [], I = [];
    const quad = (pts, nrm, uvs) => { const b = P.length / 3; pts.forEach((p, n) => { P.push(p[0] * s, p[1] * s, p[2] * s); N.push(nrm[0], nrm[1], nrm[2]); U.push(uvs[n][0], uvs[n][1]); }); I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
    c.aguas.forEach((kk) => {
      const [i, j, k] = kk.split(',').map(Number), h = alturaAgua(S, i, j, k); if (!h) return; const y0 = j, y1 = j + h;
      if (!S.agua.has(key(i, j + 1, k))) quad([[i, y1, k], [i, y1, k + 1], [i + 1, y1, k + 1], [i + 1, y1, k]], [0, 1, 0], [[i, k], [i, k + 1], [i + 1, k + 1], [i + 1, k]]);
      if (livre(S, i, j - 1, k) && !S.agua.has(key(i, j - 1, k))) quad([[i, y0, k], [i + 1, y0, k], [i + 1, y0, k + 1], [i, y0, k + 1]], [0, -1, 0], [[i, k], [i + 1, k], [i + 1, k + 1], [i, k + 1]]);
      HOR.forEach((d) => {
        const ni = i + d[0], nk = k + d[2]; if (!livre(S, ni, j, nk)) return; const hn = alturaAgua(S, ni, j, nk); if (hn >= h) return; const ya = y0 + hn;
        if (d[0] === 1) quad([[i + 1, ya, k], [i + 1, ya, k + 1], [i + 1, y1, k + 1], [i + 1, y1, k]], [1, 0, 0], [[k, ya], [k + 1, ya], [k + 1, y1], [k, y1]]);
        else if (d[0] === -1) quad([[i, ya, k + 1], [i, ya, k], [i, y1, k], [i, y1, k + 1]], [-1, 0, 0], [[k + 1, ya], [k, ya], [k, y1], [k + 1, y1]]);
        else if (d[2] === 1) quad([[i + 1, ya, k + 1], [i, ya, k + 1], [i, y1, k + 1], [i + 1, y1, k + 1]], [0, 0, 1], [[i + 1, ya], [i, ya], [i, y1], [i + 1, y1]]);
        else quad([[i, ya, k], [i + 1, ya, k], [i + 1, y1, k], [i, y1, k]], [0, 0, -1], [[i, ya], [i + 1, ya], [i + 1, y1], [i, y1]]);
      });
    });
    if (!I.length) return null;
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
    g.setIndex(P.length / 3 > 65000 ? new T.Uint32BufferAttribute(I, 1) : new T.Uint16BufferAttribute(I, 1)); g.computeBoundingSphere();
    const M = materiais(S), ms = new T.Mesh(g, M.aguaLonge); ms.renderOrder = 3; ms.matrixAutoUpdate = false; ms.updateMatrix(); ms.userData = { mundo372agua: c.k, semPick: true, semOrcamento: true };
    S.raiz.add(ms); return ms;
  }

  // ───────────────────────── 4) passo por quadro: tique, remalhar com orçamento, visibilidade ─────────────────────────
  function passo(dt, eng) {
    if (!eng || !eng._ready || !eng._group || !eng.THREE || !ligado()) return; const S = eng._mb372; if (!S || S.g !== eng._group) return;
    const c = cfg(), cam = eng.camera3; let mudou = 0;
    /* ao abrir o mapa: assenta a água de uma vez (até 60 ms), sem esperar os tiques */
    if (S.assentar) { const t0 = performance.now(); while (S.filaAgua.size && performance.now() - t0 < 60) tique(S); if (!S.filaAgua.size || performance.now() - t0 >= 60) S.assentar = false; }
    S.acc += Math.min(1000, (dt || 0.016) * 1000); const tq = Math.max(50, +c.tique || 250);
    if (S.acc >= tq) { S.acc = S.acc % tq; mudou += tique(S); if (mudou) salvarDepois(S); }
    if (S.fila.size) {
      const t0 = performance.now(), orc = Math.max(1, +c.orcamentoMs || 4), cx = cam ? cam.position.x / S.s / CH : 0, cy = cam ? cam.position.y / S.s / CH : 0, cz = cam ? cam.position.z / S.s / CH : 0;
      const L = [...S.fila].map((kk) => { const [a, b, d] = kk.split(',').map(Number); return [kk, (a - cx) ** 2 + (b - cy) ** 2 + (d - cz) ** 2]; }).sort((a, b) => a[1] - b[1]);
      for (const [kk] of L) { const ch = S.chunks.get(kk); S.fila.delete(kk); if (ch) { remalhar(S, ch); est.remalhados++; if (!ch.n && !ch.aguas.size && !ch.mesh && !ch.maguas) S.chunks.delete(kk); } if (performance.now() - t0 > orc) break; }
      est.msMalha = +(performance.now() - t0).toFixed(1);
    }
    /* água animada só perto: desloca a textura (um uniform) — os chunks longe usam a textura parada */
    const X = TEX; if (X && X.aguaPerto) { X.aguaPerto.offset.x = (X.aguaPerto.offset.x + (dt || 0.016) * 0.06) % 1; X.aguaPerto.offset.y = (X.aguaPerto.offset.y + (dt || 0.016) * 0.035) % 1; }
    const ag = performance.now(); if (ag - S.tVis > 400 && cam) {
      S.tVis = ag; const rd = Math.max(20, (eng._renderDistance ? eng._renderDistance() : 200)) + CH * S.s, perto = Math.max(0, +c.animarAte || 40), M = materiais(S); let nP = 0, nL = 0, nM = 0;
      S.chunks.forEach((ch) => {
        const mx = (ch.cx + 0.5) * CH * S.s, my = (ch.cy + 0.5) * CH * S.s, mz = (ch.cz + 0.5) * CH * S.s, dd = Math.hypot(mx - cam.position.x, my - cam.position.y, mz - cam.position.z) - CH * S.s * 0.87;
        if (ch.mesh) { ch.mesh.visible = dd <= rd; nM++; }
        if (ch.maguas) { ch.maguas.visible = dd <= rd; const m = dd <= perto ? M.aguaPerto : M.aguaLonge; if (ch.maguas.material !== m) ch.maguas.material = m; if (m === M.aguaPerto) nP++; else nL++; }
      });
      est.chunks = S.chunks.size; est.comMalha = nM; est.perto = nP; est.longe = nL; est.fila = S.fila.size; est.filaAgua = S.filaAgua.size;
    }
  }
  function salvarDepois(S) {
    const m = S.map; if (!m) return; const lista = [...S.fontes]; const ant = (m.agua372 && m.agua372.fontes) || [];
    if (ant.length === lista.length && ant.every((k, n) => k === lista[n])) return;
    m.agua372 = { fontes: lista }; clearTimeout(salvarDepois._t); salvarDepois._t = setTimeout(() => { try { if (window.DB && DB.saveMap) DB.saveMap(m); } catch (e) { /* ignora */ } }, 600);
  }

  // ───────────────────────── API: fontes de água, raio na água ─────────────────────────
  API.colocarAgua = function (map, i, j, k) {
    const V = window.View3D, eng = V && V._engine; if (!eng || !map) return false; sincronizar(eng, map); const S = eng._mb372; if (!S) return false;
    if (solidoCel(S, i, j, k)) return false; const kk = key(i, j, k); S.fontes.add(kk); S.filaAgua.add(kk);
    map.agua372 = { fontes: [...S.fontes] }; salvarDepois(S); return true;
  };
  API.tirarAgua = function (map, i, j, k) {
    const V = window.View3D, eng = V && V._engine, S = eng && eng._mb372; if (!S) return false; const kk = key(i, j, k);
    const era = S.fontes.delete(kk) | S.fontesAuto.delete(kk); if (!era) return false; S.filaAgua.add(kk); map.agua372 = { fontes: [...S.fontes] }; salvarDepois(S); return true;
  };
  /** primeira célula com água ao longo do raio (até `max` m), antes de um bloco sólido */
  API.aguaNoRaio = function (eng, origem, dir, max) {
    const S = eng && eng._mb372; if (!S || !S.agua.size) return null; const s = S.s; max = max || 14;
    let i = Math.floor(origem.x / s), j = Math.floor(origem.y / s), k = Math.floor(origem.z / s);
    const st = [Math.sign(dir.x), Math.sign(dir.y), Math.sign(dir.z)], tD = [Math.abs(s / (dir.x || 1e-9)), Math.abs(s / (dir.y || 1e-9)), Math.abs(s / (dir.z || 1e-9))];
    const prox = (o, d, c) => (d > 0 ? ((c + 1) * s - o) / d : d < 0 ? (c * s - o) / d : Infinity);
    let tM = [prox(origem.x, dir.x, i), prox(origem.y, dir.y, j), prox(origem.z, dir.z, k)], t = 0;
    for (let n = 0; n < 400 && t <= max; n++) {
      const kk = key(i, j, k); if (S.agua.has(kk)) return { i, j, k, t, fonte: S.fontes.has(kk) || S.fontesAuto.has(kk), nivel: S.agua.get(kk).n }; if (solidoCel(S, i, j, k)) return null;
      const a = tM[0] < tM[1] ? (tM[0] < tM[2] ? 0 : 2) : (tM[1] < tM[2] ? 1 : 2); t = tM[a]; tM[a] += tD[a]; if (a === 0) i += st[0]; else if (a === 1) j += st[1]; else k += st[2];
    }
    return null;
  };
  /** a fonte que alimenta a água em (i,j,k): sobe o fluxo (nível crescente) até achar uma fonte */
  API.fonteDe = function (eng, i, j, k) {
    const S = eng && eng._mb372; if (!S) return null; let cur = [i, j, k];
    for (let n = 0; n < 64; n++) { const kk = key(...cur); if (S.fontes.has(kk) || S.fontesAuto.has(kk)) return cur; let melhor = null, nm = -1; [[0, 1, 0], ...HOR].forEach((d) => { const p = [cur[0] + d[0], cur[1] + d[1], cur[2] + d[2]], a = S.agua.get(key(...p)); if (a && (a.n > nm || d[1] === 1 && a)) { nm = d[1] === 1 ? 99 : a.n; melhor = p; } }); if (!melhor) return null; cur = melhor; }
    return null;
  };
  API.sincronizar = sincronizar; API.passo = passo; API.estado = (eng) => eng && eng._mb372;

  // ───────────────────────── ganchos ─────────────────────────
  function instalarTijolos() {
    const TJ = window.Tijolos; if (!TJ || !TJ.buildAll || !TJ._bn347) return false; if (TJ._mb372) return true; TJ._mb372 = true;
    const b0 = TJ.buildAll;
    TJ.buildAll = function (THREE, tijolos, wireframe) {
      if (!ligado() || wireframe) return b0.call(this, THREE, tijolos, wireframe);
      return b0.call(this, THREE, (tijolos || []).filter((t) => !ehBloco(t)), wireframe);   /* os blocos de mundo são desenhados pelos chunks */
    };
    return true;
  }
  function instalarMotor() {
    const E = window.Engine3D; if (!E || !E.prototype || !E.prototype._rebuildTijolos) return false; const P = E.prototype; if (P.__mb372) return true; P.__mb372 = true;
    const r0 = P._rebuildTijolos;
    P._rebuildTijolos = function (mapData) {
      const out = r0.apply(this, arguments);
      try { if (ligado() && this.mode !== 'wireframe') sincronizar(this, (window.View3D && View3D._map && View3D._map.id === (mapData && mapData.id)) ? View3D._map : mapData); else if (this._mb372) descartar(this, this._mb372); } catch (e) { console.warn('[MundoBlocos372] sincronizar', e); }
      return out;
    };
    return true;
  }
  function instalarQuadro() {
    const ET = window.EnvironmentTimeSystem; if (!ET || !ET.porQuadro) return false; if (ET._mb372) return true; ET._mb372 = true;
    ET.porQuadro.push((dt, view, eng) => { try { passo(dt, eng || (view && view._engine)); } catch (e) { /* ignora */ } });
    return true;
  }
  /* 💧 Água como material do 🟫 Aterrar; ⛏️ Escavar mirando a água tira a fonte */
  function instalarFerramentas() {
    const BN = window.BlocosNatureza346, V = window.View3D; if (!BN || !BN.MATS || !V || !V._subsoloClique || !V._blocos346) return false; if (V._mb372) return true; V._mb372 = true;
    if (!BN.MATS.agua) { BN.MATS.agua = { nome: 'Água', ic: '💧', cor: '#3f86d8', nat: 'no lugar vira FONTE: corre até 7 blocos perdendo nível, cai sem limite e forma cachoeiras; duas fontes juntas criam outra' }; if (Array.isArray(BN.ORDEM) && BN.ORDEM.indexOf('agua') < 0) BN.ORDEM.push('agua'); }
    const sc0 = V._subsoloClique;
    V._subsoloClique = function (modo) {
      const eng = this._engine, map = this._map; if (!eng || !eng._ready || !map || !ligado()) return sc0.apply(this, arguments);
      const mat = ((window.MapConfig && MapConfig._cache) || {}).blocoMaterial346;
      const ray = eng.centerRay(this._camera), h = eng.raycastMira ? eng.raycastMira(ray.origin, ray.dir) : null, s = (window.Subsolo && Subsolo.tam ? Subsolo.tam(map) : 1) || 1;
      if (modo === 'escavar') {
        const w = API.aguaNoRaio(eng, ray.origin, ray.dir, 14);
        if (w && (!h || w.t <= h.t)) {
          const f = w.fonte ? [w.i, w.j, w.k] : API.fonteDe(eng, w.i, w.j, w.k);
          if (f && API.tirarAgua(map, f[0], f[1], f[2])) { toast(w.fonte ? '💧 Fonte retirada — a água recua até secar.' : '💧 Fonte que alimentava esta água retirada — a água recua até secar.'); return; }
        }
      }
      if (modo === 'aterrar' && mat === 'agua') {
        let c = null;
        if (h && h.t <= 14 && (h.type === 'tijolo' || h.type === 'object' || h.type === 'wall') && h.normal) c = [Math.floor((h.x + h.normal.x * 0.02) / s), Math.floor((h.y + h.normal.y * 0.02) / s), Math.floor((h.z + h.normal.z * 0.02) / s)];
        else if (h && h.t <= 14 && h.type === 'floor') c = [Math.floor(h.x / s), 0, Math.floor(h.z / s)];
        if (c && c[1] >= 0 && API.colocarAgua(map, c[0], c[1], c[2])) { toast('💧 Fonte de água colocada (corre até ' + cfg().alcance + ' blocos).'); return; }
        toast('💧 Mire o chão ou a face de um bloco, a até 14 m.', 'aviso'); return;
      }
      return sc0.apply(this, arguments);
    };
    return true;
  }
  function toast(t, tipo) { try { Utils.toast(t, { type: tipo || 'ok', duration: 2400 }); } catch (e) { /* ignora */ } }
  const tentativas = { t: 0 };
  const iv = setInterval(() => { const a = instalarTijolos(), b = instalarMotor(), c = instalarQuadro(), d = instalarFerramentas(); if ((a && b && c && d) || ++tentativas.t > 600) clearInterval(iv); }, 200);

  // ───────────────────────── Configurações 3D ─────────────────────────
  function secaoConfig() {
    const ref = document.getElementById('mc-leve353') || document.getElementById('mc-lod351'); if (!ref || document.getElementById('mc-mundo372')) return;
    const c = cfg(), d = document.createElement('details'); d.id = 'mc-mundo372'; d.style.cssText = 'margin-top:10px;padding:6px 8px;border:1px solid rgba(63,134,216,.55);border-radius:8px';
    const num = (k, v, a, b, st, t, tit) => '<label title="' + tit + '" style="display:flex;gap:6px;align-items:center;justify-content:space-between">' + t + ' <input type="number" data-mb372="' + k + '" value="' + v + '" min="' + a + '" max="' + b + '" step="' + st + '" style="width:80px"></label>';
    d.innerHTML = '<summary title="Blocos do ⛏️ Escavar / 🟫 Aterrar desenhados por chunks de 16 blocos (só o pedaço editado é refeito) e água que corre como nos jogos de construção."><b>🧱 Mundo de blocos e água</b></summary>'
      + '<div style="display:flex;flex-direction:column;gap:6px;margin-top:6px;font-size:13px">'
      + '<label title="Desligado: os blocos voltam a ser uma malha única refeita a cada edição (como era antes da 372ª) e a água some."><input type="checkbox" data-mb372="ativo"' + (c.ativo ? ' checked' : '') + '> Desenhar os blocos por chunks (com água)</label>'
      + num('tique', c.tique, 50, 2000, 50, 'Tique da água (ms)', 'De quanto em quanto tempo a água avança um bloco (padrão 250 ms = 4 blocos por segundo).')
      + num('alcance', c.alcance, 1, 7, 1, 'Alcance no plano (blocos)', 'Quantos blocos a água corre no plano a partir da fonte, perdendo um nível por bloco (padrão 7).')
      + num('animarAte', c.animarAte, 0, 2000, 5, 'Água animada até (m)', 'Até esta distância a superfície da água se mexe; mais longe fica parada (mesmo desenho, sem custo de animação).')
      + num('orcamentoMs', c.orcamentoMs, 1, 30, 1, 'Orçamento por quadro (ms)', 'Tempo máximo, por quadro, para refazer os chunks que mudaram (os mais perto primeiro).')
      + '<label title="Ao abrir o mapa, a água já aparece assentada (simula até 60 ms de uma vez)."><input type="checkbox" data-mb372="assentarAoAbrir"' + (c.assentarAoAbrir ? ' checked' : '') + '> Assentar a água ao abrir o mapa</label>'
      + '<div data-mb372-est style="opacity:.8;font-size:12px"></div></div>';
    d.addEventListener('change', (e) => { const k = e.target.dataset.mb372; if (!k) return; const v = e.target.type === 'checkbox' ? e.target.checked : +e.target.value; const atual = Object.assign({}, ((MapConfig._cache || {}).mundo372) || {}, { [k]: v }); MapConfig.set({ mundo372: atual }).then(() => { if (k === 'ativo') { const V = window.View3D; try { V._engine && V._map && V._engine.rebuildTijolos(V._map); } catch (er) { /* ignora */ } } }); });
    ref.parentNode.insertBefore(d, ref.nextSibling);
    const vivo = setInterval(() => { const el = d.querySelector('[data-mb372-est]'); if (!el || !el.isConnected) { clearInterval(vivo); return; } const t = 'Chunks: ' + est.chunks + ' (' + est.comMalha + ' com malha) · fila ' + est.fila + ' · água: ' + est.celulasAgua + ' células, ' + est.fontes + ' fontes, tique ' + est.msAgua + ' ms · animada perto ' + est.perto + ' / parada longe ' + est.longe; if (el.textContent !== t) el.textContent = t; }, 1000);
  }
  setInterval(() => { try { secaoConfig(); } catch (e) { /* ignora */ } }, 700);
})();
