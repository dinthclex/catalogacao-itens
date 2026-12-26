/* =====================================================================================================================
 * js/subsolo.js — [220ª rodada, 09/10/2026] CONSTRUÇÃO SUBTERRÂNEA (window.Subsolo).
 *
 * Pedido verbatim: "Reestruture o motor para permitir remoção/adição de blocos do chão para baixo, além do chão para cima. Assim é possível
 * fazer construções subterrâneas."
 *
 * MODELO: o chão (y = 0) passa a ser a tampa de um maciço de terra dividido em células cúbicas de `tam` metros (padrão 1 m, a lajota do
 * chão). Só as células ESCAVADAS são guardadas: map.subsolo = { tam, celulas: ['i,j,k', …] } — i = ⌊x/tam⌋, k = ⌊z/tam⌋ (x/z do mundo =
 * x/y do mapa 2D), j = −1 é a camada logo abaixo do chão (y de −tam a 0), j = −2 a de baixo… até −PROF_MAX (abaixo disso é rocha).
 * Gravado no registro "meta" do mapa (PersistenceStateManager), como as outras propriedades que não são listas de elementos.
 *
 * MOTOR 3D (Engine3D, sem mexer no pipeline):
 *   • faces internas: para cada célula escavada, cada vizinho SÓLIDO vira uma face voltada para o vazio (culling de faces como os tijolos:
 *     nada é desenhado entre duas células escavadas nem entre duas sólidas) — UMA malha só, com textura de terra e cor escurecendo com a
 *     profundidade (terra → argila → rocha). Clicável (pick type 'subsolo').
 *   • tampa do chão com furos: o plano do chão não grava profundidade (depthWrite:false, desenhado primeiro); um "oclusor" invisível
 *     (colorWrite:false) logo abaixo de y = 0 grava a profundidade em todo o chão MENOS nas colunas abertas — assim o fundo e as paredes da
 *     escavação aparecem só através do buraco, e um túnel fechado não "vaza" pelo chão.
 *   • raycastFloor/raycastSurface/raycastMira: o chão não existe sobre uma coluna aberta; o raio segue até as faces da escavação (dá para
 *     colocar tijolos, objetos, paredes e portas no fundo de um buraco ou num túnel).
 * FÍSICA (View3D): _surfaceHeightAt desce até o topo da célula sólida embaixo dos pés (cai no buraco, anda no fundo, sobe degraus de terra
 *   de até STEP_MAX); _resolveCollision empurra para fora das células sólidas na altura do corpo (paredes do buraco/túnel).
 * FERRAMENTAS (Ver em 3D › 🧱 Blocos de construção): "⛏️ Escavar" (tira a célula atrás da face mirada — chão, parede ou fundo do buraco)
 *   e "🟫 Aterrar" (devolve a terra na célula vazia em frente à face mirada). Fantasma da célula na mira; desfazer/refazer próprios.
 * 2D: as colunas abertas aparecem hachuradas na planta (camada por cima do chão).
 * Script: Subsolo.escavar(map, x, y, z) / aterrar(map, x, y, z) / escavarCaixa(map, x0, y0, z0, x1, y1, z1) (coordenadas do mundo, m).
 *
 * [221ª rodada, 10/10/2026] pendências da 220ª ("hachura do subsolo na planta 2D, colisão de cabeça nos túneis e rampas de terra"):
 *   • RAMPAS: map.subsolo.rampas = { 'i,j,k': dir } — uma célula ESCAVADA com uma cunha de terra que sobe do fundo (y = j·tam) até o topo
 *     (y = (j+1)·tam) no sentido dir (0 = +x, 1 = −x, 2 = +z, 3 = −z). Desenhada na mesma malha (rampa + laterais só onde o vizinho é
 *     vazio); a física anda sobre ela (chaoSob devolve a altura da rampa no ponto); ferramenta "🛝 Rampa" no painel de blocos (sobe para
 *     onde a câmera olha; clicar de novo na mesma rampa gira/retira). Subsolo.rampa(map, i, j, k, dir|null).
 *   • CABEÇA: tetoSobre() = base da 1ª célula sólida acima dos pés na coluna; o olho nunca passa dela (−12 cm) e o pulo para ao bater —
 *     num túnel baixo o personagem anda agachado. A colisão lateral passou a considerar só a parte baixa do corpo (até 0,95 m), para dar
 *     para entrar agachado num túnel de 1 célula.
 *   • 2D: Subsolo.desenhar2D(renderer, ctx) — colunas abertas hachuradas em marrom, túneis fechados pontilhados, profundidade (m) no meio
 *     de cada trecho e seta nas rampas (chamado pelo Map2DRenderer logo depois da grade).
 *   • VOO SEM GRAVIDADE PARA BAIXO DO CHÃO (pedido: "as coisas ficam travadas e o céu fica balançando. Deve ser melhorada a transição para
 *     debaixo do chão"): a causa era o empurrão para fora das células sólidas — dentro da terra maciça todas as vizinhas são sólidas e ele
 *     jogava a câmera para a borda de uma célula a cada quadro (tremia/travava). Agora: sem gravidade (voo livre) nada empurra, e com o
 *     corpo dentro de terra maciça também não. Transição: abaixo de y = 0 fora de uma escavação/garagem entra o "modo terra" — véu marrom
 *     que escurece com a profundidade (.v3d-subterraneo), neblina cor de terra, céu/Sol/Lua escondidos (o céu não aparece mais por baixo
 *     do chão) e um selo com a profundidade; tudo volta ao subir.
 * LIMITAÇÕES: células cúbicas alinhadas à grade (rampas só retas, de 1 célula de altura); o oclusor esconde também o que já existia abaixo
 * do chão fora das escavações (redes de esgoto etc.) enquanto o mapa tiver escavações.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const PROF_MAX = 40;                 /* células abaixo do chão que podem ser escavadas (40 m com células de 1 m) */
  const _cache = new WeakMap();
  const chave = (i, j, k) => i + ',' + j + ',' + k;

  function dados(map, criar) {
    if (!map) return null;
    if (!map.subsolo && criar) { map.subsolo = { tam: 1, celulas: [] }; try { const V = window.View3D; const lid = V && V._map === map && V._layerIdParaNovosItens ? V._layerIdParaNovosItens() : (window.MapView && MapView._map === map ? MapView._activeLayerId : null); if (lid) map.subsolo.layerId = lid; } catch (e) { /* ignora */ } }   /* [222ª] o subsolo também pertence a uma camada */
    return map.subsolo || null;
  }
  function tam(map) { const d = dados(map); return d && +d.tam > 0 ? +d.tam : 1; }
  /** Set das células escavadas (cache invalidado quando a lista muda de tamanho ou é trocada). */
  function conj(map) {
    const d = dados(map); if (!d || !Array.isArray(d.celulas) || !d.celulas.length) return null;
    let c = _cache.get(map);
    if (!c || c.ref !== d.celulas || c.n !== d.celulas.length || c.v !== d._v) { c = { ref: d.celulas, n: d.celulas.length, v: d._v, set: new Set(d.celulas) }; _cache.set(map, c); }
    return c.set;
  }
  function escavado(map, i, j, k) { const s = conj(map); return !!(s && s.has(chave(i, j, k))); }
  function solido(map, i, j, k) { if (j >= 0) return false; if (j < -PROF_MAX) return true; return !escavado(map, i, j, k); }
  /* [221ª] rampas de terra */
  function rampaDir(map, i, j, k) { const d = dados(map); const r = d && d.rampas; if (!r) return undefined; const v = r[chave(i, j, k)]; return v === undefined || v === null ? undefined : +v; }
  function rampa(map, i, j, k, dir) {
    if (!escavado(map, i, j, k) && dir != null) return false;
    const d = dados(map, true), key = chave(i, j, k);
    if (dir == null) { if (!d.rampas || !(key in d.rampas)) return false; delete d.rampas[key]; }
    else { if (!d.rampas) d.rampas = {}; if (d.rampas[key] === +dir) return false; d.rampas[key] = ((+dir % 4) + 4) % 4; }
    _mudou(map); return true;
  }
  /** fração (0–1) da altura da rampa no ponto (x,z) dentro da célula */
  function fracRampa(dir, u, w) { return dir === 0 ? u : dir === 1 ? 1 - u : dir === 2 ? w : 1 - w; }
  function alturaRampa(map, i, j, k, x, z) {
    const dir = rampaDir(map, i, j, k); if (dir === undefined) return null;
    const t = tam(map), u = Math.max(0, Math.min(1, x / t - i)), w = Math.max(0, Math.min(1, z / t - k));
    return (j + fracRampa(dir, u, w)) * t;
  }
  function abertoNoChao(map, x, z) { const s = conj(map); if (!s) return false; const t = tam(map); return s.has(chave(Math.floor(x / t), -1, Math.floor(z / t))); }
  const celulaDe = (map, x, y, z) => { const t = tam(map); return [Math.floor(x / t), Math.floor(y / t), Math.floor(z / t)]; };

  function _mudou(map) { const d = dados(map); if (d) d._v = (d._v || 0) + 1; _cache.delete(map); }
  /** Escava a célula (i,j,k). Devolve true se mudou algo. */
  function escavarCel(map, i, j, k) {
    if (j >= 0 || j < -PROF_MAX) return false;
    const d = dados(map, true), key = chave(i, j, k); if (conj(map) && conj(map).has(key)) return false;
    d.celulas.push(key); _mudou(map); return true;
  }
  function aterrarCel(map, i, j, k) {
    const d = dados(map); if (!d || !Array.isArray(d.celulas)) return false;
    const key = chave(i, j, k), n = d.celulas.indexOf(key); if (n < 0) return false;
    d.celulas.splice(n, 1); if (d.rampas && key in d.rampas) delete d.rampas[key];   /* [221ª] a rampa vai junto com a célula */
    _mudou(map); return true;
  }
  /* API em coordenadas do mundo (m) */
  const escavar = (map, x, y, z) => escavarCel(map, ...celulaDe(map, x, y, z));
  const aterrar = (map, x, y, z) => aterrarCel(map, ...celulaDe(map, x, y, z));
  function escavarCaixa(map, x0, y0, z0, x1, y1, z1) {
    const t = tam(map), a = celulaDe(map, Math.min(x0, x1), Math.min(y0, y1), Math.min(z0, z1)), b = celulaDe(map, Math.max(x0, x1) - 1e-6, Math.max(y0, y1) - 1e-6, Math.max(z0, z1) - 1e-6);
    let n = 0; for (let i = a[0]; i <= b[0]; i++) for (let j = Math.max(a[1], -PROF_MAX); j <= Math.min(b[1], -1); j++) for (let k = a[2]; k <= b[2]; k++) if (escavarCel(map, i, j, k)) n++;
    void t; return n;
  }

  // ─────────────────────────── física ───────────────────────────
  /** Topo da célula sólida mais alta embaixo de (x,z) com topo ≤ limite; null quando o subsolo não interfere (coluna fechada e limite ≥ 0). */
  function chaoSob(map, x, z, limite) {
    const s = conj(map); if (!s) return null;
    const t = tam(map), i = Math.floor(x / t), k = Math.floor(z / t);
    if (limite >= 0 && !s.has(chave(i, -1, k))) return null;
    /* [221ª] rampa na célula do limite (subindo por ela): vale a altura da rampa no ponto, mesmo um pouco acima do limite */
    const jr = Math.floor(limite / t);
    if (jr <= -1) { const hr = alturaRampa(map, i, jr, k, x, z); if (hr !== null && hr <= limite + t) return hr; }
    for (let j = Math.min(-1, jr - 1); j >= -PROF_MAX - 1; j--) {
      const hr = alturaRampa(map, i, j, k, x, z); if (hr !== null) return hr;
      if (solido(map, i, j, k)) return (j + 1) * t;
    }
    return -PROF_MAX * t;
  }
  /** [221ª] Base (y) da 1ª célula sólida acima dos pés na coluna de (x,z) — o "teto" de um túnel; null = céu aberto/sem subsolo. */
  function tetoSobre(map, x, z, feetY) {
    const s = conj(map); if (!s || feetY >= -0.02) return null;
    const t = tam(map), i = Math.floor(x / t), k = Math.floor(z / t);
    for (let j = Math.floor((feetY + 0.05) / t); j <= -1; j++) if (j * t > feetY + 0.05 && solido(map, i, j, k)) return j * t;
    return null;
  }
  /** [221ª] true quando o ponto está dentro de terra maciça (célula sólida abaixo do chão). */
  function dentroDaTerra(map, x, y, z) { if (y >= 0) return false; const t = tam(map); return solido(map, Math.floor(x / t), Math.floor(y / t), Math.floor(z / t)); }
  /** Empurra (x,z) para fora das células sólidas que cruzam o corpo [feetY + degrau, feetY + alturaCorpo]. */
  function empurrar(map, x, z, feetY, R, degrau, alturaCorpo) {
    const s = conj(map); if (!s || feetY > -0.02) return { x, z };
    const t = tam(map), y0 = feetY + (degrau || 0.3), y1 = Math.min(-1e-4, feetY + (alturaCorpo || 1.7));
    if (y1 <= y0) return { x, z };
    /* [221ª] corpo já dentro de terra maciça (voo sem gravidade, teleporte): não há para onde empurrar — deixa andar (antes tremia) */
    if (solido(map, Math.floor(x / t), Math.floor((y0 + 0.02) / t), Math.floor(z / t))) return { x, z };
    const j0 = Math.floor(y0 / t), j1 = Math.floor(y1 / t), ic = Math.floor(x / t), kc = Math.floor(z / t);
    for (let pass = 0; pass < 2; pass++) for (let i = ic - 1; i <= ic + 1; i++) for (let k = kc - 1; k <= kc + 1; k++) for (let j = j0; j <= Math.min(j1, -1); j++) {
      if (!solido(map, i, j, k)) continue;
      const cx = Math.max(i * t, Math.min(x, (i + 1) * t)), cz = Math.max(k * t, Math.min(z, (k + 1) * t)), dx = x - cx, dz = z - cz, d = Math.hypot(dx, dz);
      if (d >= R) continue;
      if (d > 1e-6) { x = cx + dx / d * R; z = cz + dz / d * R; }
      else { /* centro dentro da célula: sai pelo lado mais perto */ const op = [[x - i * t, -1, 0], [(i + 1) * t - x, 1, 0], [z - k * t, 0, -1], [(k + 1) * t - z, 0, 1]].sort((a, b) => a[0] - b[0])[0]; x += op[1] * (op[0] + R); z += op[2] * (op[0] + R); }
      break;
    }
    return { x, z };
  }

  // ─────────────────────────── malha ───────────────────────────
  let _texTerra = null;
  function texTerra(T) {
    if (_texTerra) return _texTerra;
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    g.fillStyle = '#7b5b3d'; g.fillRect(0, 0, 128, 128);
    for (let n = 0; n < 2600; n++) { const v = Math.random() * 46 - 23; g.fillStyle = 'rgba(' + (123 + v | 0) + ',' + (91 + v | 0) + ',' + (61 + v | 0) + ',0.55)'; g.fillRect(Math.random() * 128, Math.random() * 128, 2, 2); }
    for (let n = 0; n < 40; n++) { const r = 1 + Math.random() * 3; g.fillStyle = 'rgba(' + (150 + Math.random() * 50 | 0) + ',' + (140 + Math.random() * 40 | 0) + ',' + (120 + Math.random() * 30 | 0) + ',0.8)'; g.beginPath(); g.arc(Math.random() * 128, Math.random() * 128, r, 0, Math.PI * 2); g.fill(); }
    g.strokeStyle = 'rgba(40,26,14,0.35)'; g.lineWidth = 2; g.strokeRect(1, 1, 126, 126);   /* aresta da célula (lê a escala) */
    _texTerra = new T.CanvasTexture(c); _texTerra.wrapS = _texTerra.wrapT = T.RepeatWrapping; if (T.SRGBColorSpace) _texTerra.colorSpace = T.SRGBColorSpace;
    return _texTerra;
  }
  const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
  function hash(i, j, k) { let h = (i * 73856093) ^ (j * 19349663) ^ (k * 83492791); h = (h ^ (h >>> 13)) >>> 0; return (h % 1000) / 1000; }
  function corProf(j, i, k) {
    const f = Math.min(1, (-j - 1) / 12), v = 0.86 + hash(i, j, k) * 0.14;
    const terra = [1, 0.97, 0.94], rocha = [0.78, 0.78, 0.8];
    return [(terra[0] + (rocha[0] - terra[0]) * f) * v, (terra[1] + (rocha[1] - terra[1]) * f) * v, (terra[2] + (rocha[2] - terra[2]) * f) * v];
  }
  function remover(engine) {
    const rt = engine._subsoloRT; if (!rt) return;
    [rt.malha, rt.oclusor].forEach((m) => { if (!m) return; if (m.parent) m.parent.remove(m); const ix = engine._pickMeshes ? engine._pickMeshes.indexOf(m) : -1; if (ix >= 0) engine._pickMeshes.splice(ix, 1); m.geometry && m.geometry.dispose(); m.material && m.material.dispose(); });
    engine._subsoloRT = null;
  }
  function construir(engine, map) {
    remover(engine);
    const s = map && conj(map); if (!s || !engine || !engine.THREE || !engine._group) return null;
    const T = engine.THREE, t = tam(map), wf = engine.mode === 'wireframe';
    const pos = [], nor = [], uv = [], col = [];
    /* [347ª] atlas de texturas (js/blocos-natureza.js): 8 ladrilhos — terra, carvão, ferro, diamante, pedra, areia, madeira, tijolo; cada face
     * usa o ladrilho da sua célula (minério com pintas de verdade em vez da face inteira pintada) */
    const AT = window.BlocosNatureza346 && BlocosNatureza346.atlas ? BlocosNatureza346 : null, semTex = !!(engine._config && engine._config.semTexturas3D);
    const uvT = (u, v, tl) => { if (!AT) return [u, v]; const col0 = tl % 4, row = Math.floor(tl / 4); return [(col0 + 0.02 + u * 0.96) / 4, (1 - row) * 0.5 + (0.02 + v * 0.96) / 2]; };
    const quad = (a, b, c, d, n, cor, tl) => {
      /* garante a ordem anti-horária vista do lado da normal */
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      const cx = uy * vz - uz * vy, cy = uz * vx - ux * vz, cz = ux * vy - uy * vx;
      if (cx * n[0] + cy * n[1] + cz * n[2] < 0) { const tmp = b; b = d; d = tmp; }
      [a, b, c, a, c, d].forEach((p, q) => { pos.push(p[0], p[1], p[2]); nor.push(n[0], n[1], n[2]); col.push(cor[0], cor[1], cor[2]); });
      [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]].forEach((q) => { const w = uvT(q[0], q[1], tl || 0); uv.push(w[0], w[1]); });
    };
    /* [221ª] triângulo (laterais da rampa) */
    const tri = (a, b, c, n, cor) => {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      if ((uy * vz - uz * vy) * n[0] + (uz * vx - ux * vz) * n[1] + (ux * vy - uy * vx) * n[2] < 0) { const tmp = b; b = c; c = tmp; }
      [a, b, c].forEach((p) => { pos.push(p[0], p[1], p[2]); nor.push(n[0], n[1], n[2]); col.push(cor[0], cor[1], cor[2]); });
      [[0, 0], [1, 0], [1, 1]].forEach((q) => { const w = uvT(q[0], q[1], 0); uv.push(w[0], w[1]); });
    };
    /* [221ª] rampa de terra: coordenadas locais u (sobe), w (lado), v (altura 0–1) → mundo */
    const RDIR = [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1]];
    const rampaGeo = (i, j, k, dir) => {
      const R = RDIR[dir], L = dir < 2 ? [0, 0, 1] : [1, 0, 0];
      const P = (u, w, v) => {
        const x = dir === 0 ? (i + u) * t : dir === 1 ? (i + 1 - u) * t : (i + w) * t;
        const z = dir === 2 ? (k + u) * t : dir === 3 ? (k + 1 - u) * t : (k + w) * t;
        return [x, (j + v) * t, z];
      };
      const cor = corProf(j, i, k), sq = Math.SQRT1_2;
      quad(P(0, 0, 0), P(1, 0, 1), P(1, 1, 1), P(0, 1, 0), [-R[0] * sq, sq, -R[2] * sq], cor);
      const mesma = (ii, kk) => rampaDir(map, ii, j, kk) === dir;
      const lat0 = [i - L[0], k - L[2]], lat1 = [i + L[0], k + L[2]];
      if (!solido(map, lat0[0], j, lat0[1]) && !mesma(lat0[0], lat0[1])) tri(P(0, 0, 0), P(1, 0, 0), P(1, 0, 1), [-L[0], 0, -L[2]], cor);
      if (!solido(map, lat1[0], j, lat1[1]) && !mesma(lat1[0], lat1[1])) tri(P(0, 1, 0), P(1, 1, 0), P(1, 1, 1), [L[0], 0, L[2]], cor);
      if (!solido(map, i + R[0], j, k + R[2])) quad(P(1, 0, 0), P(1, 1, 0), P(1, 1, 1), P(1, 0, 1), [R[0], 0, R[2]], cor);
    };
    s.forEach((key) => {
      const [i, j, k] = key.split(',').map(Number);
      DIRS.forEach(([dx, dy, dz]) => {
        const ni = i + dx, nj = j + dy, nk = k + dz;
        if (!solido(map, ni, nj, nk)) return;
        const n = [-dx, -dy, -dz], cor = corProf(dy !== 0 ? nj : j, ni, nk);
        /* [346ª] material da célula aterrada (pedra, areia, madeira…) ou minério natural (carvão/ferro/diamante) — js/blocos-natureza.js */
        let tl = 0; const ce = AT && AT.celula ? AT.celula(map, ni, nj, nk, semTex) : null;
        if (ce) { tl = semTex ? 0 : ce.tile; const sh = cor[0]; cor[0] = ce.cor[0] * sh; cor[1] = ce.cor[1] * sh; cor[2] = ce.cor[2] * sh; }
        else if (semTex && AT) { const tc = AT.TERRA_RGB; cor[0] *= tc[0]; cor[1] *= tc[1]; cor[2] *= tc[2]; }   /* sem texturas: a cor da terra vai na face */
        const x0 = i * t, x1 = (i + 1) * t, y0 = j * t, y1 = (j + 1) * t, z0 = k * t, z1 = (k + 1) * t;
        if (dx) { const x = dx > 0 ? x1 : x0; quad([x, y0, z0], [x, y0, z1], [x, y1, z1], [x, y1, z0], n, cor, tl); }
        else if (dy) { const y = dy > 0 ? y1 : y0; quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1], n, cor, tl); }
        else { const z = dz > 0 ? z1 : z0; quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], n, cor, tl); }
      });
      const rd = rampaDir(map, i, j, k); if (rd !== undefined) rampaGeo(i, j, k, rd);   /* [221ª] */
    });
    const rt = { malha: null, oclusor: null, map };
    if (pos.length) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3));
      g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.computeBoundingSphere();
      const mat = wf ? new T.MeshBasicMaterial({ color: 0x78c8ff, wireframe: true }) : new T.MeshLambertMaterial(semTex && AT ? { vertexColors: true } : { map: AT ? AT.atlas(T) : texTerra(T), vertexColors: true });
      const m = new T.Mesh(g, mat); m.userData.pick = { type: 'subsolo', id: 'subsolo' }; m.userData.subsolo = true; m.receiveShadow = true;
      engine._group.add(m); if (engine._pickMeshes) engine._pickMeshes.push(m); rt.malha = m;
    }
    /* oclusor: grava profundidade no chão inteiro menos nas colunas abertas (j = −1 escavada) */
    const abertas = []; s.forEach((key) => { const p = key.split(','); if (p[1] === '-1') abertas.push([+p[0], +p[2]]); });
    if (abertas.length && !wf) {
      let i0 = Infinity, i1 = -Infinity, k0 = Infinity, k1 = -Infinity; abertas.forEach(([i, k]) => { i0 = Math.min(i0, i); i1 = Math.max(i1, i); k0 = Math.min(k0, k); k1 = Math.max(k1, k); });
      const ab = new Set(abertas.map(([i, k]) => i + ',' + k)), P = [], Y = -0.002, L = 4000;
      const ret = (xa, za, xb, zb) => { P.push(xa, Y, za, xb, Y, za, xb, Y, zb, xa, Y, za, xb, Y, zb, xa, Y, zb); };
      const X0 = i0 * t, X1 = (i1 + 1) * t, Z0 = k0 * t, Z1 = (k1 + 1) * t;
      ret(X0 - L, Z0 - L, X1 + L, Z0); ret(X0 - L, Z1, X1 + L, Z1 + L); ret(X0 - L, Z0, X0, Z1); ret(X1, Z0, X1 + L, Z1);
      for (let k = k0; k <= k1; k++) { let ini = null; for (let i = i0; i <= i1 + 1; i++) { const fech = i <= i1 && !ab.has(i + ',' + k); if (fech && ini === null) ini = i; if (!fech && ini !== null) { ret(ini * t, k * t, i * t, (k + 1) * t); ini = null; } } }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeBoundingSphere();
      /* [221ª] polygonOffset empurra o oclusor (só profundidade, 2 mm abaixo do chão) para trás: de longe, em ângulo rasante, a precisão do depth buffer
       *  não distingue 2 mm e o chão "perdia" para o oclusor (pixels do chão sumindo/piscando = Z-fighting) */
      const oc = new T.Mesh(g, new T.MeshBasicMaterial({ colorWrite: false, depthWrite: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: 0.25, polygonOffsetUnits: 2 }));   /* [363ª D] era 2/4: em ângulo rasante o oclusor empurrado demais deixava o piso a −16,5 cm "aparecer" pelo chão (Exemplo 359ª F) */
      oc.renderOrder = -1990; oc.frustumCulled = false; oc.userData.subsoloOclusor = true;
      engine._group.add(oc); rt.oclusor = oc;
    }
    engine._subsoloRT = rt;
    return rt;
  }

  // ─────────────────────────── mira das ferramentas ───────────────────────────
  /** Célula alvo da mira para escavar (sólida atrás da face) ou aterrar (vazia na frente da face). */
  function alvo(engine, camera, modo) {
    const map = engine && engine.mapData; if (!map || !engine.raycastMira) return null;
    const ray = engine.centerRay(camera), h = engine.raycastMira(ray.origin, ray.dir);
    if (!h || h.t > 14 || (h.type !== 'floor' && h.type !== 'subsolo')) return null;
    const t = tam(map), e = 0.02 * Math.min(1, t), sgn = modo === 'escavar' ? -1 : 1;
    const c = celulaDe(map, h.x + sgn * h.normal.x * e, h.y + sgn * h.normal.y * e, h.z + sgn * h.normal.z * e);
    const base = { i: c[0], j: c[1], k: c[2], t, x: (c[0] + 0.5) * t, y: (c[1] + 0.5) * t, z: (c[2] + 0.5) * t };
    if (modo === 'rampa') {   /* [221ª] rampa: célula escavada logo acima do piso mirado; sobe para onde a câmera olha */
      if (!(h.normal.y > 0.5) || !escavado(map, c[0], c[1], c[2])) return null;
      const dx = ray.dir.x, dz = ray.dir.z, dir = Math.abs(dx) >= Math.abs(dz) ? (dx > 0 ? 0 : 1) : (dz > 0 ? 2 : 3);
      return Object.assign(base, { dir, atual: rampaDir(map, c[0], c[1], c[2]) });
    }
    if (modo === 'escavar' && rampaDir(map, c[0], c[1], c[2]) !== undefined) return Object.assign(base, { rampa: true });   /* [221ª] escavar a rampa = tirar a cunha */
    if (modo === 'aterrar' ? !escavado(map, c[0], c[1], c[2]) : (!solido(map, c[0], c[1], c[2]) || c[1] < -PROF_MAX)) return null;
    return base;
  }

  // ─────────────────────────── planta 2D ───────────────────────────
  let _padrao2D = null;
  function padraoHachura(ctx) {
    if (_padrao2D) return _padrao2D;
    const c = document.createElement('canvas'); c.width = c.height = 10; const g = c.getContext('2d');
    g.strokeStyle = 'rgba(122,82,44,0.75)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-2, 12); g.lineTo(12, -2); g.moveTo(-2, 2); g.lineTo(2, -2); g.moveTo(8, 12); g.lineTo(12, 8); g.stroke();
    _padrao2D = ctx.createPattern(c, 'repeat'); return _padrao2D;
  }
  /** [221ª] Hachura das escavações na planta: colunas abertas (buraco no chão) hachuradas, túneis fechados pontilhados, profundidade e
   *  setas das rampas. Chamado pelo Map2DRenderer logo depois da grade (fica "no chão", abaixo de paredes e objetos). */
  function desenhar2D(r, ctx) {
    const map = r && r.mapData, s = map && conj(map); if (!s || !ctx || !r.worldToScreen) return;
    if (map.subsolo && map.subsolo.layerId && r._layerVisible && !r._layerVisible(map.subsolo.layerId)) return;   /* [222ª] camada do subsolo oculta → sem hachura */
    const t = tam(map), col = new Map();
    s.forEach((key) => {
      const p = key.split(','), i = +p[0], j = +p[1], k = +p[2], ck = i + ',' + k;
      let c = col.get(ck); if (!c) { c = { i, k, min: 0, aberta: false, rampa: null }; col.set(ck, c); }
      if (j < c.min) c.min = j; if (j === -1) c.aberta = true;
      const rd = rampaDir(map, i, j, k); if (rd !== undefined && (c.rampa === null || j > c.rampaJ)) { c.rampa = rd; c.rampaJ = j; }
    });
    const a = r.worldToScreen(0, 0), b = r.worldToScreen(t, t), px = Math.abs(b.x - a.x);
    const W = ctx.canvas.width, H = ctx.canvas.height;
    ctx.save();
    const pat = padraoHachura(ctx);
    col.forEach((c) => {
      const p0 = r.worldToScreen(c.i * t, c.k * t), p1 = r.worldToScreen((c.i + 1) * t, (c.k + 1) * t);
      const x = Math.min(p0.x, p1.x), y = Math.min(p0.y, p1.y), w = Math.abs(p1.x - p0.x), h = Math.abs(p1.y - p0.y);
      if (x > W || y > H || x + w < 0 || y + h < 0) return;
      const prof = Math.min(1, (-c.min) / 8);
      ctx.fillStyle = c.aberta ? 'rgba(92,62,34,' + (0.28 + 0.4 * prof).toFixed(2) + ')' : 'rgba(150,110,70,0.16)';
      ctx.fillRect(x, y, w, h);
      if (c.aberta && pat) { ctx.fillStyle = pat; ctx.fillRect(x, y, w, h); }
      else if (!c.aberta && px >= 6) { ctx.fillStyle = 'rgba(122,82,44,0.6)'; const d = Math.max(3, px / 5); for (let yy = y + d / 2; yy < y + h; yy += d) for (let xx = x + d / 2; xx < x + w; xx += d) ctx.fillRect(xx - 0.7, yy - 0.7, 1.4, 1.4); }
      /* contorno só nas bordas com coluna vizinha não escavada */
      ctx.strokeStyle = c.aberta ? 'rgba(74,46,22,0.95)' : 'rgba(122,82,44,0.7)'; ctx.lineWidth = c.aberta ? 1.6 : 1; ctx.setLineDash(c.aberta ? [] : [3, 3]);
      ctx.beginPath();
      const viz = (di, dk) => col.has((c.i + di) + ',' + (c.k + dk));
      const xs = [p0.x, p1.x], ys = [p0.y, p1.y];
      if (!viz(0, -1)) { ctx.moveTo(xs[0], ys[0]); ctx.lineTo(xs[1], ys[0]); }
      if (!viz(0, 1)) { ctx.moveTo(xs[0], ys[1]); ctx.lineTo(xs[1], ys[1]); }
      if (!viz(-1, 0)) { ctx.moveTo(xs[0], ys[0]); ctx.lineTo(xs[0], ys[1]); }
      if (!viz(1, 0)) { ctx.moveTo(xs[1], ys[0]); ctx.lineTo(xs[1], ys[1]); }
      ctx.stroke(); ctx.setLineDash([]);
      const cx = x + w / 2, cy = y + h / 2;
      if (c.rampa !== null && px >= 14) {   /* seta da rampa (aponta para onde ela sobe) */
        const v = [[1, 0], [-1, 0], [0, 1], [0, -1]][c.rampa], sx = (p1.x - p0.x) >= 0 ? 1 : -1, sy = (p1.y - p0.y) >= 0 ? 1 : -1;
        const ux = v[0] * sx, uy = v[1] * sy, L = Math.min(w, h) * 0.32;
        ctx.strokeStyle = '#ffe2b0'; ctx.fillStyle = '#ffe2b0'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(cx - ux * L, cy - uy * L); ctx.lineTo(cx + ux * L, cy + uy * L); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(cx + ux * L, cy + uy * L); ctx.lineTo(cx + ux * L * 0.4 - uy * L * 0.45, cy + uy * L * 0.4 + ux * L * 0.45); ctx.lineTo(cx + ux * L * 0.4 + uy * L * 0.45, cy + uy * L * 0.4 - ux * L * 0.45); ctx.closePath(); ctx.fill();
      } else if (px >= 30) {
        ctx.fillStyle = c.aberta ? '#fff3e0' : '#7a522c'; ctx.font = 'bold ' + Math.min(13, Math.round(px / 4)) + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('−' + (+(-c.min * t).toFixed(1)).toLocaleString('pt-BR') + ' m', cx, cy);
      }
    });
    ctx.restore();
  }

  const Subsolo = { PROF_MAX, dados, tam, conj, escavado, solido, abertoNoChao, celulaDe, escavarCel, aterrarCel, escavar, aterrar, escavarCaixa, chaoSob, empurrar, construir, remover, alvo, rampa, rampaDir, alturaRampa, tetoSobre, dentroDaTerra, desenhar2D };
  window.Subsolo = Subsolo;

  // ─────────────────────────── ganchos no motor 3D ───────────────────────────
  const E = window.Engine3D;
  if (E && E.prototype && !E.prototype._subsoloHook) {
    E.prototype._subsoloHook = true;
    const s0 = E.prototype.setScene;
    E.prototype.setScene = function (mapData) { const r = s0.apply(this, arguments); try { construir(this, mapData); } catch (e) { console.warn('[Subsolo]', e); } return r; };
    E.prototype.rebuildSubsolo = function (mapData) { try { return construir(this, mapData || this.mapData); } catch (e) { console.warn('[Subsolo]', e); return null; } };
    const f0 = E.prototype.raycastFloor;
    E.prototype.raycastFloor = function (origin, dir) { const r = f0.call(this, origin, dir); if (r && this.mapData && abertoNoChao(this.mapData, r.x, r.z)) { const sub = this._raycastSubsoloTopo ? this._raycastSubsoloTopo(origin, dir) : null; return sub; } return r; };
    /** topo (face virada para cima) da escavação na mira — o "chão" dentro de um buraco */
    E.prototype._raycastSubsoloTopo = function (origin, dir) {
      const rt = this._subsoloRT; if (!rt || !rt.malha || !this._raycaster) return null;
      const T = this.THREE; this._rcLivre && this._rcLivre(); this._raycaster.set(new T.Vector3(origin.x, origin.y, origin.z), new T.Vector3(dir.x, dir.y, dir.z).normalize());
      const hs = this._raycaster.intersectObject(rt.malha, false);
      for (const h of hs) { if (h.face && h.face.normal.y > 0.5) return { x: h.point.x, z: h.point.z, y: h.point.y, t: h.distance }; }
      return null;
    };
  }

  // ─────────────────────────── ganchos na física do Ver em 3D ───────────────────────────
  function ganchoView() {
    const V = window.View3D; if (!V || V._subsoloHook) return !!V;
    V._subsoloHook = true;
    const h0 = V._surfaceHeightAt;
    V._surfaceHeightAtSemSubsolo = h0;   /* [221ª] usado pelo modo terra (garagem × terra maciça) */
    V._surfaceHeightAt = function (x, z, feetY) {
      const h = h0.call(this, x, z, feetY), m = this._map; if (!m || !m.subsolo) return h;
      const hs = chaoSob(m, x, z, (feetY || 0) + (this.STEP_MAX || 0.35) + 1e-4);
      if (hs === null) return h;
      return h > 1e-3 ? Math.max(h, hs) : hs;
    };
    const c0 = V._resolveCollision;
    V._resolveCollision = function (nx, nz, feetY) {
      const r = c0.apply(this, arguments), m = this._map; if (!m || !m.subsolo) return r;
      if (this._gravityEnabled === false) return r;   /* [221ª] voo livre: a terra não segura (antes tremia/travava debaixo do chão) */
      /* [221ª] só a parte baixa do corpo (0,95 m) bate de lado — dá para entrar agachado num túnel baixo; a cabeça é tratada pelo teto */
      return empurrar(m, r.x, r.z, feetY || 0, this.PLAYER_RADIUS || 0.25, this.STEP_MAX || 0.35, 0.95);
    };
    /* [221ª] cabeça no teto do túnel + transição para debaixo do chão (depois da física do quadro, antes do render) */
    const u0 = V._update;
    V._update = function (delta) {
      const r = u0.apply(this, arguments);
      try { tetoCabeca(this); } catch (e) { /* nunca derruba o quadro */ }
      try { modoTerra(this, delta); } catch (e) { /* idem */ }
      return r;
    };
    return true;
  }
  /** [221ª] Cabeça no teto: num túnel mais baixo que a altura dos olhos, a altura do olho (EYE_HEIGHT) encolhe (anda agachado — os pés
   *  continuam no piso, então a física de chão/degrau segue a mesma); num túnel alto, o pulo para ao bater o topo da cabeça no teto. */
  function tetoCabeca(V) {
    const m = V._map, cam = V._camera; if (!cam) return;
    if (V._eyeBase === undefined) V._eyeBase = V.EYE_HEIGHT || 1.65;
    const BASE = V._eyeBase;
    const restaurar = () => { if (V.EYE_HEIGHT !== BASE) { const pes = cam.y - V.EYE_HEIGHT; V.EYE_HEIGHT = BASE; if (V._gravityEnabled !== false) cam.y = pes + BASE; } V._agachadoSubsolo = false; };
    if (!m || !m.subsolo || V._gravityEnabled === false) { restaurar(); return; }
    const feet = cam.y - V.EYE_HEIGHT;
    const teto = tetoSobre(m, cam.x, cam.z, feet);
    if (teto === null) { restaurar(); return; }
    const livre = teto - feet;
    if (livre < BASE + 0.12) {
      const olho = Math.max(0.35, livre - 0.12);
      V.EYE_HEIGHT = olho; V._agachadoSubsolo = true;
      if (cam.y > feet + olho) cam.y = feet + olho;
      if (V._vel && V._vel.y > 0) V._vel.y = 0;
    } else {
      restaurar();
      if (cam.y > teto - 0.12) { cam.y = teto - 0.12; if (V._vel && V._vel.y > 0) V._vel.y = 0; }
    }
  }
  /** [221ª] "Modo terra": olho abaixo de y = 0 fora de escavação/garagem → véu marrom, neblina de terra, céu escondido. */
  function modoTerra(V, delta) {
    const eng = V._engine, cam = V._camera; if (!eng || !eng.scene || !cam || !eng.THREE) return;
    const m = V._map, eye = cam.y;
    let dentro = eye < -0.03;
    if (dentro && m && m.subsolo) dentro = dentroDaTerra(m, cam.x, eye, cam.z);
    const hBase = V._surfaceHeightAtSemSubsolo || V._surfaceHeightAt;
    if (dentro && hBase) {   /* garagem/piso abaixo do nível do chão logo embaixo: é um ambiente, não terra */
      const sfc = hBase.call(V, cam.x, cam.z, eye);
      if (sfc < -0.05 && eye - sfc < 8) dentro = false;
    }
    const alvo = dentro ? Math.min(1, (-eye) / 0.6) : 0;
    let st = V._modoTerra; if (!st || st.eng !== eng) st = V._modoTerra = { f: 0, ov: null, fog: null, fogOrig: null, ativo: false, eng };
    const k = Math.min(1, (delta || 0.016) * 6); st.f += (alvo - st.f) * k; if (Math.abs(alvo - st.f) < 0.01) st.f = alvo;
    /* véu */
    if (!st.ov || !st.ov.isConnected) {
      const wrap = V._container && (V._container.querySelector('#v3d-canvas') || {}).parentElement; if (!wrap) return;
      st.ov = document.createElement('div'); st.ov.className = 'v3d-subterraneo';
      st.ov.innerHTML = '<div class="v3d-subterraneo-selo" title="O olho está abaixo do nível do chão, dentro da terra. Suba com a seta para cima (sem gravidade) ou volte por uma escavação.">⛏️ <b>Abaixo do chão</b> <span></span></div>';
      wrap.appendChild(st.ov);
    }
    st.ov.style.opacity = st.f.toFixed(3);
    st.ov.classList.toggle('ativo', st.f > 0.02);
    if (st.f > 0.02) { const sp = st.ov.querySelector('span'); const txt = (-eye).toFixed(1).replace('.', ',') + ' m'; if (sp && sp.textContent !== txt) sp.textContent = txt; }
    const T = eng.THREE, sc = eng.scene, fx = eng._envFX;
    if (st.f > 0.02) {
      if (!st.ativo) { st.ativo = true; st.fogOrig = sc.fog; st.bgOrig = sc.background; st.fog = new T.Fog(0x2a1d12, 0.2, 40); }
      const corTerra = new T.Color(0x2a1d12);
      st.fog.far = 40 - 26 * st.f; st.fog.near = 0.2; st.fog.color.setHex(0x2a1d12);
      sc.fog = st.fog; sc.background = corTerra;
      if (fx && fx.ceu) fx.ceu.visible = false;
      if (eng._sunMesh) eng._sunMesh.visible = false; if (eng._moonMesh) eng._moonMesh.visible = false;
    } else if (st.ativo) {
      st.ativo = false; sc.fog = st.fogOrig || sc.fog; if (st.bgOrig) sc.background = st.bgOrig;
      if (fx && fx.ceu) fx.ceu.visible = true;
      try { eng._updateSky && eng._updateSky(); } catch (e) { /* ignora */ }
    }
  }
  if (!ganchoView()) document.addEventListener('DOMContentLoaded', ganchoView);
})();
