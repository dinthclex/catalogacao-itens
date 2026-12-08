/* =====================================================================================================================
 * js/cinema-tour.js — [261ª rodada, 20/10/2026] TOUR "ESPAÇONAVE" PELO MAPA + MODO DIRETOR (linha do tempo, tomadas, gravação em vídeo)
 *
 * Pedido: "Deve se poder fazer um tour pelo mapa. Como uma espaçonave voando entre as passarelas prédios (no meio deles, não só por cima).
 * Entrando em salas, subindo escadas com rasantes. Tudo para ter um panorama de todo o mapa. Deve ser independente de mapa poder definir se
 * é só por fora ou interiores e entre as construções do cenário. Deve ter um trajeto gerado para aquele cenário naquela configuração de
 * objetos. Deve ser possível gerar outros trajetos, a seed deve ser conhecida. Deve ser possível fazer um trajeto como um diretor de
 * cinema. Com isto, deve ser possível controlar a câmera, seu trajeto, takes, produzir um filme de verdade. Pode basear-se no editor de
 * filmagem de editores para isto."
 *
 * 1) ANÁLISE DA CENA (só dados do mapa — o 3D carrega interiores por proximidade, então o plano não depende do que está montado):
 *    mapa de alturas em células (topo mais alto de objetos, prédios e paredes — prédios pelos geradores: modular, predio-comercial,
 *    configurável, arranha-céu compacto, megatorre), lista de construções (pegada + altura), cômodos (HVACSystem.comodos), portas
 *    (Mapping.resolveDoorWindowPos → normal da parede), escadas (base/topo pela direção de subida), passarelas.
 * 2) GERAÇÃO DO TRAJETO (semente mulberry32 — a mesma semente + a mesma configuração de objetos = o mesmo trajeto):
 *    abertura alta (panorama) → descida → voo ENTRE as construções (vãos entre pares de prédios, em alturas variadas, rasantes nas ruas)
 *    → passarelas (por baixo) → INTERIOR: porta (fora → vão → dentro), cômodos do andar (A* de 30 cm com paredes e vãos de porta),
 *    escada com RASANTE (0,9 m acima dos degraus), cômodo do andar de cima, volta e saída → mais vãos → final subindo e abrindo.
 *    Pernas externas: reta se o mapa de alturas deixa; senão A* 2D na altitude do voo; se falhar, sobe por cima. Suavização por
 *    Catmull-Rom; velocidade por trecho (dentro 2,4 m/s, rasante 7, fora 12 × fator), olhar à frente e inclinação nas curvas (roll).
 *    Validação: amostras com o topo do mapa de alturas acima da câmera viram "pontos de risco" (mostrados no painel).
 * 3) VOO (espaçonave): View3D._camera é escrito a cada quadro (os interiores carregam pela câmera), teclas do jogador desligadas,
 *    Esc para, Espaço pausa. Prévia do trajeto em linha no 3D e no 2D.
 * 4) DIRETOR (como um editor de vídeo — trilha de câmera com clipes, cortes e fusões como na Timeline do Cinemachine/Unity):
 *    tomadas (takes) na trilha V1: trajeto (trecho do tour), keyframes (pose atual marcada no cursor), órbita, grua, dolly, fixa e seguir
 *    objeto; transição de entrada (corte, fusão, fade do preto/branco), FOV, tremor de câmera na mão, letreiro (título/legenda);
 *    cursor arrastável, dividir, duplicar, reordenar, aspecto (16:9, 2,39:1 com tarjas), prévia e GRAVAÇÃO em WebM (canvas do 3D
 *    composto com tarjas, letreiros e transições → MediaRecorder). "Gerar filme do trajeto" monta as tomadas automaticamente.
 *    Tudo fica no mapa: map.cinema = { seed, modo, velocidade, trajetos[], filme }.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const V3 = () => window.View3D, MV = () => window.MapView, eng = () => (window.View3D && View3D._engine) || null;
  const mapa = () => (V3() && V3()._engine && V3()._map) || (MV() && MV()._map) || null;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), TAU = Math.PI * 2;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const toast = (t, ms) => { try { if (window.Utils && Utils.toast) Utils.toast(t, ms || 2400); } catch (e) { /* ignora */ } };
  const lerp = (a, b, t) => a + (b - a) * t, angD = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  function rng(seed) { let a = (seed >>> 0) || 1; return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const MODO_PADRAO = { exterior: true, entre: true, interior: true, escadas: true, passarelas: true };
  function cfgDe(m) { const c = Object.assign({ seed: 2026, modo: Object.assign({}, MODO_PADRAO), velocidade: 1, alturaMax: 60, trajetos: [], filme: null, atual: null }, (m && m.cinema) || {}); c.modo = Object.assign({}, MODO_PADRAO, c.modo || {}); return c; }
  function gravarCfg(m, patch) {
    const c = Object.assign(cfgDe(m), patch); const copias = [m]; [V3() && V3()._map, MV() && MV()._map].forEach((x) => { if (x && x !== m && x.id === m.id) copias.push(x); });
    copias.forEach((x) => { x.cinema = JSON.parse(JSON.stringify(c)); });
    clearTimeout(gravarCfg._t); gravarCfg._t = setTimeout(() => { try { if (MV() && MV()._map && MV()._saveMap) MV()._saveMap(); else if (window.DB && DB.saveMap) DB.saveMap(m); } catch (e) { /* ignora */ } }, 600);
    return c;
  }

  // ═════════════════════════════════════ 1) ANÁLISE DA CENA ═════════════════════════════════════
  const IGN = /^(via-|calcada|piso|tapete|terreno|grama|pintura|vaga|faixa|sinalizacao|setor-render|cubo-luz|texto)/;
  function topoObj(o, H) {
    const base = (+o.piso || 0) * H + (+o.elevacao || 0);
    try { if (o.tipo === 'predio-comercial' && window.ODPredio) return base + ODPredio.params(o).alturaTotal; } catch (e) { /* ignora */ }
    try { if (o.tipo === 'predio-configuravel' && window.PredioConfiguravel) return base + PredioConfiguravel.cfgDe(o).andares * 3.6; } catch (e) { /* ignora */ }
    try { if (o.tipo === 'arranha-ceu-compacto' && window.ODArranhaCompacto) return base + ODArranhaCompacto.cfgDe(o).H; } catch (e) { /* ignora */ }
    try { if (o.tipo === 'megatorre' && window.MegaTorre) { const c = MegaTorre.cfgDe(o); return base + c.andares * (c.pe || 3.6); } } catch (e) { /* ignora */ }
    return base + (+o.altura || 0.8);
  }
  function analisar(m) {
    const H = +m.alturaPiso || 2.8, objs = m.objects || [], walls = m.walls || [], caixas = [];
    objs.forEach((o) => {
      if (IGN.test(o.tipo || '') || o.temporarioImprensa || o.temporarioPerseguicao) return;
      if (o.tipo === 'edificio-modular' && window.ModularBuildingEngine) { try { const b = ModularBuildingEngine.norm(o.modular); caixas.push({ x: b.cx, z: b.cy, w: b.largura, d: b.profundidade, a: b.ang, y0: 0, y1: b.andares * H, pred: true, nome: b.nome, o }); } catch (e) { /* ignora */ } return; }
      if (o.edificioId) return;   /* peças do modular: dentro do volume do prédio */
      const w = +o.largura || 0.5, d = +o.profundidade || 0.5, y1 = topoObj(o, H); if (y1 - ((+o.piso || 0) * H + (+o.elevacao || 0)) < 0.25) return;
      caixas.push({ x: +o.x || 0, z: +o.y || 0, w, d, a: o.angulo || 0, y0: (+o.piso || 0) * H + (+o.elevacao || 0), y1, pred: w * d > 15 && y1 > 4.5, nome: o.nome || o.tipo, o });
    });
    /* construções desenhadas com PAREDES (plantas): paredes ligadas pelas pontas (≤ 0,5 m) viram um bloco com a pegada e a altura do andar mais alto */
    if (walls.length) {
      const pai = walls.map((_, i) => i), raiz = (i) => { while (pai[i] !== i) { pai[i] = pai[pai[i]]; i = pai[i]; } return i; }, hash = new Map();
      walls.forEach((w, i) => [[w.x1, w.y1], [w.x2, w.y2]].forEach(([x, y]) => { const k = Math.round(x * 2) + ',' + Math.round(y * 2), j = hash.get(k); if (j == null) hash.set(k, i); else pai[raiz(i)] = raiz(j); }));
      const grupos = new Map(); walls.forEach((w, i) => { const r = raiz(i); if (!grupos.has(r)) grupos.set(r, []); grupos.get(r).push(w); });
      grupos.forEach((ws) => { if (ws.length < 3) return; let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity, top = 0; ws.forEach((w) => { x0 = Math.min(x0, w.x1, w.x2); x1 = Math.max(x1, w.x1, w.x2); z0 = Math.min(z0, w.y1, w.y2); z1 = Math.max(z1, w.y1, w.y2); top = Math.max(top, (+w.piso || 0) * H + (+w.elevacaoBase || 0) + (+w.height || +w.altura || 2.6)); }); const w_ = x1 - x0, d_ = z1 - z0; if (w_ * d_ < 15 || w_ < 2 || d_ < 2) return; caixas.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: w_, d: d_, a: 0, y0: 0, y1: top, pred: top > 4.5, nome: 'Construção', paredes: true }); });
    }
    let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
    const inc = (x, z) => { if (x < minX) minX = x; if (x > maxX) maxX = x; if (z < minZ) minZ = z; if (z > maxZ) maxZ = z; };
    caixas.forEach((c) => { const r = Math.hypot(c.w, c.d) / 2; inc(c.x - r, c.z - r); inc(c.x + r, c.z + r); }); walls.forEach((w) => { inc(w.x1, w.y1); inc(w.x2, w.y2); });
    if (!Number.isFinite(minX)) { minX = -10; maxX = 10; minZ = -10; maxZ = 10; }
    minX -= 20; minZ -= 20; maxX += 20; maxZ += 20;
    const cel = Math.max(1, Math.sqrt((maxX - minX) * (maxZ - minZ) / 160000)), nx = Math.ceil((maxX - minX) / cel), nz = Math.ceil((maxZ - minZ) / cel), hm = new Float32Array(nx * nz);
    const pinta = (x, z, y) => { const i = Math.floor((x - minX) / cel), k = Math.floor((z - minZ) / cel); if (i < 0 || k < 0 || i >= nx || k >= nz) return; const j = k * nx + i; if (y > hm[j]) hm[j] = y; };
    caixas.forEach((c) => { const cs = Math.cos(c.a), sn = Math.sin(c.a), r = Math.hypot(c.w, c.d) / 2 + cel; for (let x = c.x - r; x <= c.x + r; x += cel * 0.5) for (let z = c.z - r; z <= c.z + r; z += cel * 0.5) { const dx = x - c.x, dz = z - c.z, lx = dx * cs + dz * sn, lz = -dx * sn + dz * cs; if (Math.abs(lx) <= c.w / 2 + 0.3 && Math.abs(lz) <= c.d / 2 + 0.3) pinta(x, z, c.y1); } });
    walls.forEach((w) => { const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1), n = Math.max(1, Math.ceil(L / (cel * 0.5))), top = (+w.piso || 0) * H + (+w.elevacaoBase || 0) + (+w.height || +w.altura || 2.6); for (let i = 0; i <= n; i++) pinta(lerp(w.x1, w.x2, i / n), lerp(w.y1, w.y2, i / n), top); });
    /* mapa de alturas DILATADO (máximo 3×3): folga de ~1 célula em volta das construções para o A* e a checagem de linha livre */
    const hmD = new Float32Array(nx * nz); for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) { let mx = 0; for (let dk = -1; dk <= 1; dk++) for (let di = -1; di <= 1; di++) { const a = i + di, b = k + dk; if (a >= 0 && b >= 0 && a < nx && b < nz && hm[b * nx + a] > mx) mx = hm[b * nx + a]; } hmD[k * nx + i] = mx; }
    const alturaFolga = (x, z) => { const i = Math.floor((x - minX) / cel), k = Math.floor((z - minZ) / cel); if (i < 0 || k < 0 || i >= nx || k >= nz) return 0; return hmD[k * nx + i]; };
    const alturaEm = (x, z) => { const i = Math.floor((x - minX) / cel), k = Math.floor((z - minZ) / cel); if (i < 0 || k < 0 || i >= nx || k >= nz) return 0; return hm[k * nx + i]; };
    const maxTopo = Math.max(3, ...caixas.map((c) => c.y1));
    /* interiores */
    let comodos = []; try { comodos = (window.HVACSystem && HVACSystem.comodos ? HVACSystem.comodos(m) : (m.eletrica && m.eletrica.comodos) || []).filter((c) => c.pontos && c.pontos.length > 2); } catch (e) { comodos = []; }
    const portas = (m.portas || []).map((p) => { let r = null; try { r = Mapping.resolveDoorWindowPos(m, p); } catch (e) { r = null; } if (!r || !r.wall) return null; const a = r.angulo; return { x: r.x, z: r.y, nx: -Math.sin(a), nz: Math.cos(a), piso: +r.wall.piso || 0, larg: +p.largura || 0.8, alt: +p.altura || 2.1, base: (+r.wall.piso || 0) * H + (+p.elevacaoBase || 0), id: p.id }; }).filter(Boolean);
    const escadas = objs.filter((o) => o.tipo === 'escada' || /escada/.test(o.tipo || '') && !/rolante|marinheiro|aluminio|incendio/.test(o.modelo || '')).map((o) => { const a = o.angulo || 0, gx = -Math.sin(a), gz = Math.cos(a), pr = +o.profundidade || 3, h = +o.alturaEscada || +o.altura || H, y0 = (+o.piso || 0) * H + (+o.elevacao || 0); return { o, x0: o.x - gx * pr / 2, z0: o.y - gz * pr / 2, x1: o.x + gx * pr / 2, z1: o.y + gz * pr / 2, y0, y1: y0 + h, piso: +o.piso || 0, gx, gz }; });
    /* passarelas: objetos com tipo/papel/nome "passarela" (no campus do IF são várias peças) → agrupadas em células de 8 m, 1 ponto por grupo */
    const grpP = new Map(); objs.forEach((o) => { if (!(/passarela/.test(o.tipo || '') || (o.campusIF && /passarela/.test(o.campusIF.papel || '')) || /passarela/i.test(o.nome || ''))) return; const k = Math.round(o.x / 8) + ',' + Math.round(o.y / 8), y0 = (+o.piso || 0) * H + (+o.elevacao || 0); const g = grpP.get(k); if (!g) grpP.set(k, { x: o.x, y: o.y, piso: 0, elevacao: y0, altura: +o.altura || 0.3, n: 1 }); else { g.x = (g.x * g.n + o.x) / (g.n + 1); g.y = (g.y * g.n + o.y) / (g.n + 1); g.n++; if (y0 > 2 && (g.elevacao < 2 || y0 < g.elevacao)) g.elevacao = y0; } });
    const passarelas = [...grpP.values()].slice(0, 8);
    const predios = caixas.filter((c) => c.pred);
    return { H, caixas, predios, comodos, portas, escadas, passarelas, alturaEm, alturaFolga, hm, hmD, nx, nz, cel, minX, minZ, maxX: minX + nx * cel, maxZ: minZ + nz * cel, maxTopo, cx: (minX + maxX) / 2, cz: (minZ + maxZ) / 2, raio: Math.hypot(maxX - minX, maxZ - minZ) / 2 };
  }
  const centroide = (c) => { let x = 0, z = 0; c.pontos.forEach((p) => { x += Array.isArray(p) ? p[0] : p.x; z += Array.isArray(p) ? p[1] : p.y; }); return { x: x / c.pontos.length, z: z / c.pontos.length }; };
  function dentroComodo(A, x, z, piso) { return A.comodos.some((c) => (c.piso || 0) === piso && pip(x, z, c.pontos)); }
  function pip(x, z, pts) { let d = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j], ax = a[0] != null ? a[0] : a.x, az = a[1] != null ? a[1] : a.y, bx = b[0] != null ? b[0] : b.x, bz = b[1] != null ? b[1] : b.y; if ((az > z) !== (bz > z) && x < (bx - ax) * (z - az) / (bz - az) + ax) d = !d; } return d; }

  // ═════════════════════════════════════ 2) GERAÇÃO DO TRAJETO ═════════════════════════════════════
  /** Segmento externo livre na altitude y? (amostra o mapa de alturas a cada meia célula) */
  function livre(A, a, b, folga) { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.max(2, Math.ceil(d / (A.cel * 0.5))); for (let i = 0; i <= n; i++) { const t = i / n, y = lerp(a.y, b.y, t); if (A.alturaFolga(lerp(a.x, b.x, t), lerp(a.z, b.z, t)) > y - (folga || 2)) return false; } return true; }
  /** A* 2D no mapa de alturas: células com topo acima de y − 2 m bloqueadas. Devolve pontos {x,z} ou null. */
  function astar2D(A, a, b, y) {
    const { nx, nz, cel, minX, minZ, hmD: hm } = A, id = (i, k) => k * nx + i, ci = (x) => cl(Math.floor((x - minX) / cel), 0, nx - 1), ck = (z) => cl(Math.floor((z - minZ) / cel), 0, nz - 1);
    const si = ci(a.x), sk = ck(a.z), ti = ci(b.x), tk = ck(b.z), bloq = (j) => hm[j] > y - 2;
    const g = new Float32Array(nx * nz).fill(Infinity), pai = new Int32Array(nx * nz).fill(-1), fech = new Uint8Array(nx * nz);
    const h = (j) => Math.hypot((j % nx) - ti, ((j / nx) | 0) - tk); let it = 0;
    /* fila de prioridade (heap binário) — a lista com varredura linear travava em mapas com alvo inalcançável */
    const hv = [], hf = [], push = (v, f) => { hv.push(v); hf.push(f); let i = hv.length - 1; while (i > 0) { const pq = (i - 1) >> 1; if (hf[pq] <= hf[i]) break; [hv[pq], hv[i]] = [hv[i], hv[pq]]; [hf[pq], hf[i]] = [hf[i], hf[pq]]; i = pq; } };
    const pop = () => { const v = hv[0], lv = hv.pop(), lf = hf.pop(); if (hv.length) { hv[0] = lv; hf[0] = lf; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let m = i; if (a < hv.length && hf[a] < hf[m]) m = a; if (b < hv.length && hf[b] < hf[m]) m = b; if (m === i) break; [hv[m], hv[i]] = [hv[i], hv[m]]; [hf[m], hf[i]] = [hf[i], hf[m]]; i = m; } } return v; };
    const ab = { get length() { return hv.length; } }; g[id(si, sk)] = 0; push(id(si, sk), h(id(si, sk)));
    while (ab.length && it++ < 60000) {
      const u = pop(); if (fech[u]) continue; fech[u] = 1;
      const ui = u % nx, uk = (u / nx) | 0; if (ui === ti && uk === tk) break;
      for (let di = -1; di <= 1; di++) for (let dk = -1; dk <= 1; dk++) { if (!di && !dk) continue; const vi = ui + di, vk = uk + dk; if (vi < 0 || vk < 0 || vi >= nx || vk >= nz) continue; const v = id(vi, vk); if (fech[v] || (bloq(v) && !(vi === ti && vk === tk))) continue; const c = g[u] + (di && dk ? 1.414 : 1); if (c < g[v]) { g[v] = c; pai[v] = u; push(v, c + h(v)); } }
    }
    const fim = id(ti, tk); if (pai[fim] < 0) return null; const out = []; for (let v = fim; v >= 0 && v !== id(si, sk); v = pai[v]) out.unshift({ x: minX + ((v % nx) + 0.5) * cel, z: minZ + (((v / nx) | 0) + 0.5) * cel });
    return out;
  }
  function pernaExterna(A, a, b, out) {
    if (livre(A, a, b)) { out.push(b); return; }
    const y = Math.max(a.y, b.y), cam = astar2D(A, a, b, y);
    if (cam && cam.length < 400) {
      /* "puxar o barbante": de cada ponto, pula para o mais distante ainda visível em linha livre na altitude do voo (sem cortar quinas) */
      const L = [{ x: a.x, z: a.z, y }].concat(cam.map((p) => ({ x: p.x, z: p.z, y }))); let i = 0; const sel = [];
      while (i < L.length - 1) { let j = L.length - 1; while (j > i + 1 && !livre(A, L[i], L[j], 1.5)) j--; sel.push(L[j]); i = j; }
      /* subida/descida: o A* vale na altitude y — sobe logo no começo (ponto de subida a até 8 m, ou na vertical) e desce só no fim */
      const ptsAlt = sel.slice(0, -1).map((p) => ({ x: p.x, z: p.z, y, k: 'ext' })), prim = ptsAlt[0] || b, ult = ptsAlt[ptsAlt.length - 1] || a;
      if (a.y < y - 1) { const d = Math.hypot(prim.x - a.x, prim.z - a.z), f = d > 1e-3 ? Math.min(1, Math.min(8, d / 3) / d) : 0, c = { x: lerp(a.x, prim.x, f), z: lerp(a.z, prim.z, f), y, k: 'ext' }; out.push(livre(A, a, c, 1.5) ? c : { x: a.x, z: a.z, y, k: 'ext' }); }
      ptsAlt.forEach((p) => out.push(p));
      if (b.y < y - 1) { const d = Math.hypot(b.x - ult.x, b.z - ult.z), f = d > 1e-3 ? Math.min(1, Math.min(8, d / 3) / d) : 0, c = { x: lerp(b.x, ult.x, f), z: lerp(b.z, ult.z, f), y, k: 'ext' }; out.push(livre(A, c, b, 1.5) ? c : { x: b.x, z: b.z, y, k: 'ext' }); }
      out.push(b); return;
    }
    const yc = Math.min(A.maxTopo + 6, 200); out.push({ x: a.x, z: a.z, y: yc, k: 'ext' }, { x: b.x, z: b.z, y: yc, k: 'ext' }); out.push(b);   /* por cima */
  }
  function pernaInterna(m, A, a, b, piso, out) {
    let cam = null; try { if (window.RobosOperarios && RobosOperarios.rota) cam = RobosOperarios.rota(m, piso, a.x, a.z, b.x, b.z, new Set()); } catch (e) { cam = null; }
    const y = piso * A.H + 1.6; (cam || [a, b]).slice(1).forEach((p) => out.push({ x: p.x, z: p.z, y, k: 'int' })); const u = out[out.length - 1]; if (u) { u.k = b.k || 'int'; }
  }
  /** Gera o trajeto do tour. Devolve { seed, modo, pts:[{x,y,z,k}], stats }. */
  function gerar(m, opc) {
    const c = cfgDe(m), seed = (opc && opc.seed != null ? +opc.seed : c.seed) >>> 0, modo = Object.assign({}, c.modo, (opc && opc.modo) || {}), R = rng(seed), A = analisar(m), pts = [], stats = { vaos: 0, rasantes: 0, portas: 0, comodos: 0, escadas: 0, passarelas: 0 };
    const altMax = Math.min(+c.alturaMax || 60, A.maxTopo + 25), Rv = Math.max(15, A.raio * 0.7);
    /* abertura: alto, fora da cena, olhando o centro */
    const a0 = R() * TAU, alto = Math.min(altMax, Math.max(18, A.maxTopo * 1.25 + 8));
    pts.push({ x: A.cx + Math.cos(a0) * Rv, z: A.cz + Math.sin(a0) * Rv, y: alto, k: 'abertura' });
    /* candidatos externos */
    const alvos = [];
    if (modo.exterior && modo.entre && A.predios.length >= 2) {
      for (let i = 0; i < A.predios.length; i++) for (let j = i + 1; j < A.predios.length; j++) {
        const p = A.predios[i], q = A.predios[j], d = Math.hypot(p.x - q.x, p.z - q.z); if (d > 80) continue;
        const x = (p.x + q.x) / 2, z = (p.z + q.z) / 2, yTop = Math.min(p.y1, q.y1), y = cl(lerp(3, yTop * 0.7, R()), 2.5, altMax);
        if (A.alturaEm(x, z) < y - 2.5) { alvos.push({ x, z, y, k: 'vao' }); stats.vaos++; }
      }
    }
    if (modo.exterior) {
      /* rasantes nas ruas / áreas livres em volta das construções */
      for (let t = 0, n = 0; t < 80 && n < 4; t++) { const ang = R() * TAU, r = (0.25 + R() * 0.6) * A.raio, x = A.cx + Math.cos(ang) * r, z = A.cz + Math.sin(ang) * r; if (A.alturaEm(x, z) < 0.6) { alvos.push({ x, z, y: 2.2 + R() * 1.5, k: 'rasante' }); n++; stats.rasantes++; } }
      A.predios.slice(0, 8).forEach((p) => { const ang = R() * TAU, r = Math.hypot(p.w, p.d) / 2 + 6, x = p.x + Math.cos(ang) * r, z = p.z + Math.sin(ang) * r, y = cl(p.y1 * (0.4 + R() * 0.5), 3, altMax); if (A.alturaEm(x, z) < y - 2.5) alvos.push({ x, z, y, k: 'fachada' }); });
    }
    if (modo.passarelas) A.passarelas.forEach((o) => { const y0 = (+o.piso || 0) * A.H + (+o.elevacao || 0); if (y0 > 3) { alvos.push({ x: o.x, z: o.y, y: y0 - 1.4, k: 'passarela' }); stats.passarelas++; } else alvos.push({ x: o.x, z: o.y, y: y0 + (+o.altura || 3) + 1.5, k: 'passarela' }); });
    /* ordem: vizinho mais perto com sorteio */
    const ordem = []; let cur = pts[0]; const rest = alvos.slice();
    while (rest.length) { rest.sort((p, q) => Math.hypot(p.x - cur.x, p.z - cur.z) - Math.hypot(q.x - cur.x, q.z - cur.z)); const k = Math.min(rest.length - 1, Math.floor(R() * Math.min(3, rest.length))); cur = rest.splice(k, 1)[0]; ordem.push(cur); }
    /* interior: escolhe uma porta do térreo com a frente livre */
    let interior = null;
    if (modo.interior && A.portas.length && A.comodos.length) {
      const cand = A.portas.filter((p) => p.piso === 0).map((p) => { const fora1 = { x: p.x + p.nx * 2.5, z: p.z + p.nz * 2.5 }, fora2 = { x: p.x - p.nx * 2.5, z: p.z - p.nz * 2.5 }; const d1 = dentroComodo(A, fora1.x, fora1.z, 0), d2 = dentroComodo(A, fora2.x, fora2.z, 0); if (d1 === d2) return null; return { p, fora: d1 ? fora2 : fora1, dentro: d1 ? fora1 : fora2 }; }).filter(Boolean);
      if (cand.length) interior = cand[Math.floor(R() * cand.length)];
    }
    const meio = Math.floor(ordem.length / 2); const seq = ordem.slice(0, meio).concat(interior ? [{ interior }] : [], ordem.slice(meio));
    const out = [pts[0]]; let ult = pts[0];
    seq.forEach((alvo) => {
      if (alvo.interior) {
        const I = alvo.interior, p = I.p, yb = p.base + 1.4, fora = { x: I.fora.x, z: I.fora.z, y: yb, k: 'porta' };
        pernaExterna(A, ult, Object.assign({}, fora, { y: Math.max(yb, 1.6) }), out);
        out.push({ x: p.x + (I.fora.x - p.x) * 0.25, z: p.z + (I.fora.z - p.z) * 0.25, y: yb, k: 'porta' }, { x: p.x, z: p.z, y: yb, k: 'porta' }, { x: I.dentro.x, z: I.dentro.z, y: 1.6, k: 'int' }); stats.portas++;
        let pos = { x: I.dentro.x, z: I.dentro.z };
        const salas = A.comodos.filter((cc) => (cc.piso || 0) === 0).map((cc) => Object.assign({ c: cc }, centroide(cc))).sort((q1, q2) => Math.hypot(q1.x - pos.x, q1.z - pos.z) - Math.hypot(q2.x - pos.x, q2.z - pos.z)).slice(0, 2 + Math.floor(R() * 2));
        salas.forEach((s) => { pernaInterna(m, A, pos, { x: s.x, z: s.z, k: 'sala' }, 0, out); pos = { x: s.x, z: s.z }; stats.comodos++; });
        const esc_ = modo.escadas ? A.escadas.filter((e) => e.piso === 0).sort((e1, e2) => Math.hypot(e1.x0 - pos.x, e1.z0 - pos.z) - Math.hypot(e2.x0 - pos.x, e2.z0 - pos.z))[0] : null;
        if (esc_) {
          const pe = { x: esc_.x0 - esc_.gx * 1.2, z: esc_.z0 - esc_.gz * 1.2 }; pernaInterna(m, A, pos, pe, 0, out);
          for (let i = 0; i <= 6; i++) { const t = i / 6; out.push({ x: lerp(esc_.x0, esc_.x1, t), z: lerp(esc_.z0, esc_.z1, t), y: lerp(esc_.y0, esc_.y1, t) + 0.9, k: 'escada' }); }   /* RASANTE: 0,9 m acima dos degraus */
          const topo = { x: esc_.x1 + esc_.gx * 1.2, z: esc_.z1 + esc_.gz * 1.2 }, pisoS = Math.round(esc_.y1 / A.H); out.push({ x: topo.x, z: topo.z, y: pisoS * A.H + 1.6, k: 'int' }); stats.escadas++;
          const salaC = A.comodos.filter((cc) => (cc.piso || 0) === pisoS).map((cc) => Object.assign({ c: cc }, centroide(cc))).sort((q1, q2) => Math.hypot(q1.x - topo.x, q1.z - topo.z) - Math.hypot(q2.x - topo.x, q2.z - topo.z))[0];
          let posS = topo; if (salaC) { pernaInterna(m, A, topo, { x: salaC.x, z: salaC.z, k: 'sala' }, pisoS, out); posS = salaC; stats.comodos++; pernaInterna(m, A, posS, topo, pisoS, out); }
          for (let i = 6; i >= 0; i--) { const t = i / 6; out.push({ x: lerp(esc_.x0, esc_.x1, t), z: lerp(esc_.z0, esc_.z1, t), y: lerp(esc_.y0, esc_.y1, t) + 1.0, k: 'escada' }); }
          pos = { x: esc_.x0 - esc_.gx * 1.2, z: esc_.z0 - esc_.gz * 1.2 }; out.push({ x: pos.x, z: pos.z, y: 1.6, k: 'int' });
        }
        pernaInterna(m, A, pos, { x: I.dentro.x, z: I.dentro.z }, 0, out);
        out.push({ x: p.x, z: p.z, y: yb, k: 'porta' }, { x: I.fora.x, z: I.fora.z, y: yb + 0.6, k: 'porta' });
        ult = out[out.length - 1]; return;
      }
      pernaExterna(A, ult, alvo, out); ult = alvo;
    });
    /* final: sobe e abre */
    const af = a0 + Math.PI * (0.6 + R() * 0.8), fim = { x: A.cx + Math.cos(af) * Rv * 1.1, z: A.cz + Math.sin(af) * Rv * 1.1, y: Math.min(altMax, alto + 10), k: 'final' };
    out.push({ x: lerp(ult.x, fim.x, 0.4), z: lerp(ult.z, fim.z, 0.4), y: Math.max(ult.y + 4, lerp(ult.y, fim.y, 0.6)), k: 'ext' }, fim);
    /* tira pontos repetidos */
    const lim = []; out.forEach((p) => { const u = lim[lim.length - 1]; if (!u || Math.hypot(p.x - u.x, p.z - u.z, p.y - u.y) > 0.2) lim.push({ x: +p.x.toFixed(2), y: +p.y.toFixed(2), z: +p.z.toFixed(2), k: p.k || 'ext' }); });
    const tr = { id: 'tr_' + seed + '_' + Date.now().toString(36), nome: 'Tour semente ' + seed, seed, modo, pts: lim, criado: new Date().toISOString(), stats, sig: assinaturaCena(m) };
    /* REPARO: a curva suave pode passar do ponto (para baixo do chão ou contra uma quina). Onde a amostra fica abaixo do topo + folga,
       insere um ponto de controle levantado nesse lugar e amostra de novo (até 8 vezes) — determinístico, fica tudo em tr.pts */
    for (let it = 0; it < 8; it++) {
      const S0 = amostrar(tr, 1), ruins = new Map(); S0.s.forEach((p) => { if (/int|sala|escada|porta/.test(p.k) || p.seg == null) return; const h = A.alturaEm(p.x, p.z), falta = h + (h > 0 ? 1.2 : 1.1) - p.y; if (falta > 0 && (!ruins.has(p.seg) || falta > ruins.get(p.seg).falta)) ruins.set(p.seg, { falta, p, h }); });
      if (!ruins.size) break; [...ruins.keys()].sort((a, b) => b - a).forEach((sg) => { const r = ruins.get(sg); tr.pts.splice(sg + 1, 0, { x: +r.p.x.toFixed(2), y: +(Math.max(r.p.y, r.h) + (r.h > 0 ? 2.5 : 1.6)).toFixed(2), z: +r.p.z.toFixed(2), k: r.p.k === 'rasante' ? 'rasante' : 'ext' }); });
    }
    const S = amostrar(tr, cfgDe(m).velocidade); tr.stats.comprimento = Math.round(S.L); tr.stats.duracao = Math.round(S.T); tr.stats.riscos = riscos(A, S); return tr;
  }
  /** Assinatura da configuração de objetos (o mesmo trajeto só se repete com a mesma semente E o mesmo cenário). */
  function assinaturaCena(m) { let h = 0; const add = (v) => { h = (Math.imul(h, 31) + Math.round(v * 10)) | 0; }; (m.objects || []).forEach((o) => { add(o.x || 0); add(o.y || 0); add((o.tipo || '').length); }); (m.walls || []).forEach((w) => { add(w.x1); add(w.y1); add(w.x2); add(w.y2); }); return ((m.objects || []).length) + ':' + ((m.walls || []).length) + ':' + (h >>> 0).toString(36); }

  /** Amostras suaves (Catmull-Rom) a cada ~0,5 m com tempo, olhar e inclinação. */
  function amostrar(tr, fator) {
    const P = tr.pts; if (!P || P.length < 2) return { s: [], L: 0, T: 0 };
    /* Catmull-Rom CENTRÍPETA (α = 0,5, Barry–Goldman): com pontos de controle a distâncias muito diferentes (A* a cada 3 células × pernas
       longas) a uniforme faz laços e bicos; a centrípeta não laça nem passa do ponto (Yuksel et al., 2011) */
    const crc = (a, b, c, d, t) => {
      const dd = (p, q) => Math.max(1e-4, Math.sqrt(Math.hypot(q.x - p.x, q.y - p.y, q.z - p.z))), t0 = 0, t1 = dd(a, b), t2 = t1 + dd(b, c), t3 = t2 + dd(c, d), u = lerp(t1, t2, t);
      const L = (p, q, ta, tb) => { const w = (u - ta) / (tb - ta); return { x: lerp(p.x, q.x, w), y: lerp(p.y, q.y, w), z: lerp(p.z, q.z, w) }; };
      const A1 = L(a, b, t0, t1), A2 = L(b, c, t1, t2), A3 = L(c, d, t2, t3), B1 = L(A1, A2, t0, t2), B2 = L(A2, A3, t1, t3); return L(B1, B2, t1, t2);
    };
    const ext = (p, q) => ({ x: 2 * p.x - q.x, y: 2 * p.y - q.y, z: 2 * p.z - q.z });
    const s = [];
    if (tr.suave && tr.suave !== 'suave' && window.CurvaTrilho) {   /* [312ª] curva escolhida no editor (só nos cantos, bem macia, reta) */
      CurvaTrilho.densificar(P, tr.suave, { raio: tr.raio, passo: 0.5 }).forEach((c) => { const p1 = P[c.seg], p2 = P[Math.min(P.length - 1, c.seg + 1)]; s.push({ x: c.x, y: c.y, z: c.z, k: p2.k === 'abertura' ? p2.k : (c.t < 0.5 && /int|sala|escada|porta/.test(p1.k) ? p1.k : p2.k), seg: c.seg }); });
      s.pop();
    } else
    for (let i = 0; i < P.length - 1; i++) { const p1 = P[i], p2 = P[i + 1], p0 = i > 0 ? P[i - 1] : ext(p1, p2), p3 = i + 2 < P.length ? P[i + 2] : ext(p2, p1), d = Math.hypot(p2.x - p1.x, p2.y - p1.y, p2.z - p1.z), n = Math.max(1, Math.ceil(d / 0.5)), dentro = /int|sala|escada|porta/.test(p1.k) && /int|sala|escada|porta/.test(p2.k);
      for (let j = 0; j < n; j++) { const t = j / n, c = crc(p0, p1, p2, p3, t), w = dentro ? 0.5 : 0; s.push({ x: lerp(c.x, lerp(p1.x, p2.x, t), w), y: lerp(c.y, lerp(p1.y, p2.y, t), w), z: lerp(c.z, lerp(p1.z, p2.z, t), w), k: p2.k === 'abertura' ? p2.k : (t < 0.5 && /int|sala|escada|porta/.test(p1.k) ? p1.k : p2.k), seg: i }); } }
    s.push(Object.assign({}, P[P.length - 1]));
    let L = 0, T = 0; const vel = (k) => ({ int: 2.4, sala: 2.4, escada: 2.8, porta: 2.6, rasante: 7, vao: 9, passarela: 7, fachada: 10, abertura: 14, final: 12 }[k] || 12) * (fator || 1);
    s.forEach((p, i) => { if (i) { const q = s[i - 1], d = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z); L += d; T += d / vel(p.k); } p.l = L; p.t = T; });
    /* velocidade suavizada (tempo) para não dar trancos entre trechos */
    for (let it = 0; it < 3; it++) for (let i = 1; i < s.length - 1; i++) { const dt0 = s[i].t - s[i - 1].t, dt1 = s[i + 1].t - s[i].t; s[i]._dt = (dt0 + dt1) / 2; }
    return { s, L, T };
  }
  function riscos(A, S) { let n = 0; S.s.forEach((p) => { if (/int|sala|escada|porta/.test(p.k)) return; if (A.alturaEm(p.x, p.z) > p.y - 0.4 || p.y < 0.6) n++; }); return n; }
  /** Pose no tempo t (s) de um trajeto amostrado: posição, olhar à frente e inclinação nas curvas. */
  function poseEm(S, t, opc) {
    const s = S.s; if (!s.length) return null; t = cl(t, 0, S.T); let lo = 0, hi = s.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (s[m].t <= t) lo = m; else hi = m; }
    const a = s[lo], b = s[hi], u = b.t > a.t ? (t - a.t) / (b.t - a.t) : 0, p = { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), z: lerp(a.z, b.z, u) }, l = lerp(a.l, b.l, u);
    const dentro = /int|sala|escada|porta/.test(a.k), olhar = (opc && opc.olhar) || (dentro ? 3 : a.k === 'abertura' ? 0 : 10);
    let alvo; if (a.k === 'abertura' && opc && opc.centro) alvo = opc.centro; else { const tg = pontoL(S, l + Math.max(1.5, olhar)); alvo = { x: tg.x, y: tg.y - (dentro ? 0.15 : 0.6), z: tg.z }; }
    const dx = alvo.x - p.x, dy = alvo.y - p.y, dz = alvo.z - p.z, dh = Math.hypot(dx, dz) || 1e-6; const yaw = Math.atan2(-dx, dz), pitch = cl(Math.atan2(-dy, dh) * 0.75, -0.45, a.k === 'abertura' ? 0.9 : 0.6);   /* olhar menos inclinado que a subida/descida */
    const t1 = pontoL(S, l + 4), t2 = pontoL(S, l + 9), a1 = Math.atan2(t1.z - p.z, t1.x - p.x), a2 = Math.atan2(t2.z - t1.z, t2.x - t1.x), curva = angD(a1, a2);
    return { x: p.x, y: p.y, z: p.z, yaw, pitch, roll: dentro ? 0 : cl(-curva * 0.35, -0.28, 0.28), k: a.k };
  }
  function pontoL(S, l) { const s = S.s; l = cl(l, 0, s[s.length - 1].l); let lo = 0, hi = s.length - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (s[m].l <= l) lo = m; else hi = m; } const a = s[lo], b = s[hi], u = b.l > a.l ? (l - a.l) / (b.l - a.l) : 0; return { x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), z: lerp(a.z, b.z, u) }; }

  // ═════════════════════════════════════ 3) CONTROLE DA CÂMERA (voo e diretor) ═════════════════════════════════════
  const CT = { ativo: false, modo: null, t: 0, T: 0, pausado: false, pose: null, fov: 72, _ult: 0, S: null, tr: null, filme: null, rec: null, linha3D: null };
  function instalarGancho() {
    const V = V3(); if (!V || V._cinemaGancho) return !!(V && V._cinemaGancho); V._cinemaGancho = true;
    const u0 = V._update; V._update = function (delta) { if (CT.ativo) this._keys = {}; const r = u0.apply(this, arguments); if (CT.ativo && CT.pose) { const p = CT.pose; this._camera.x = p.x; this._camera.y = p.y; this._camera.z = p.z; this._camera.yaw = p.yaw; this._camera.pitch = p.pitch; this._camera.roll = p.roll || 0; this._vel && (this._vel.y = 0); } return r; };
    return true;
  }
  let _raf = 0;
  function iniciarControle(modo) {
    const V = V3(), E = eng(); if (!V || !E) { toast('Abra o "Ver em 3D" primeiro.'); return false; } instalarGancho();
    try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { /* ignora */ }
    try { if (window.Reproducao3D) Reproducao3D.iniciar(modo === 'voo' ? 'tour-voo' : 'diretor', modo === 'voo' ? '🛸 Voo do tour' + (CT.tr ? ' (' + (CT.tr.nome || 'semente ' + CT.tr.seed) + ')' : '') : CT.offline ? '🎞️ Renderização do filme' : '🎬 Filme do Diretor', () => pararControle(), modo === 'voo' ? 'tour' : 'diretor'); } catch (e) { /* ignora */ }   /* [311ª] um só reprodutor por vez, com selo "Tocando agora" */
    setTimeout(() => { try { legenda3D(); } catch (e) { /* ignora */ } }, 0);
    CT.ativo = true; CT.modo = modo; CT.pausado = false; CT._ult = performance.now(); CT._salvo = { hover: E._suppressHoverHighlight, cfg: Object.assign({}, E._config) };
    E._suppressHoverHighlight = true; try { E.clearHoverHighlight && E.clearHoverHighlight(); } catch (e) { /* ignora */ }
    document.body.classList.add('cinemaAtivo'); cssCinema(); try { if (window.Hud3D && Hud3D.st) { CT._hud = Hud3D.st.tudoOculto; Hud3D.st.tudoOculto = true; Hud3D.aplicar(); } } catch (e) { /* ignora */ } window.addEventListener('keydown', teclas, true);
    cancelAnimationFrame(_raf); const passo = () => { if (!CT.ativo) return; const ag = performance.now(), dt = Math.min(CT.rec ? 0.5 : 0.1, (ag - CT._ult) / 1000);   /* gravando: tempo real (o vídeo tem a duração certa mesmo com fps baixo) */ CT._ult = ag; CT._dt = dt; if (!CT.pausado && !CT.offline) CT.t += dt * (CT.vel || 1);   /* [309ª] CT.offline: a renderização quadro a quadro (js/cinema-render-video.js) dita o tempo */ atualizarPose(); _raf = requestAnimationFrame(passo); }; _raf = requestAnimationFrame(passo);
    return true;
  }
  function pararControle(motivo) {
    if (!CT.ativo) return; CT.ativo = false; cancelAnimationFrame(_raf); const V = V3(), E = eng();
    try { if (window.Reproducao3D) { Reproducao3D.terminar('tour-voo'); Reproducao3D.terminar('diretor'); } } catch (e) { /* ignora */ }
    setTimeout(() => { try { legenda3D(); } catch (e) { /* ignora */ } }, 0);
    try { if (window.AnimFilme) { if (window.CinemaDiretor && CinemaDiretor.aberto && CinemaDiretor.aberto()) AnimFilme.aplicar(filmeAtual(), CT._tCursor || 0); else AnimFilme.limpar(); } } catch (e) { /* ignora */ }   /* [311ª] animação dos objetos: fica no instante do cursor com o Diretor aberto */
    window.removeEventListener('keydown', teclas, true); document.body.classList.remove('cinemaAtivo'); try { if (window.Hud3D && Hud3D.st && CT._hud != null) { Hud3D.st.tudoOculto = CT._hud; CT._hud = null; Hud3D.aplicar(); } } catch (e) { /* ignora */ }
    if (E) { E._suppressHoverHighlight = CT._salvo ? CT._salvo.hover : false; try { E.setFov && E.setFov(72); } catch (e) { /* ignora */ } }
    if (V) { V._grounded = false; if (V._vel) V._vel.y = 0; if (V._camera) V._camera.roll = 0; }
    if (CT.rec && CT.rec.state === 'recording') pararGravacao(); sobreposicao(null); CT.pose = null; fecharPortasCinema(); if (CT.linha3D) CT.linha3D.visible = true; if (CT.linhaFilme3D) CT.linhaFilme3D.visible = true; if (motivo) toast(motivo, 1800);
    atualizarUIs();
  }
  function teclas(e) {
    if (!CT.ativo) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); pararControle('⏹ Parado.'); return; }
    if (e.code === 'Space' && !(e.target && /input|textarea|select/i.test(e.target.tagName))) { e.preventDefault(); e.stopPropagation(); CT.pausado = !CT.pausado; return; }
    if (!(e.target && /input|textarea|select/i.test(e.target.tagName))) { e.stopPropagation(); }
  }
  function atualizarPose() {
    const E = eng(); let p = null;
    if (CT.modo === 'voo' && CT.S) { if (CT.t >= CT.T) { pararControle('🏁 Fim do tour.'); return; } p = poseEm(CT.S, CT.t, { centro: CT.centro }); }
    else if (CT.modo === 'filme' && CT.filme) { const fim = CT.ate != null ? Math.min(CT.ate, CT.T) : CT.T; if (CT.t >= fim && !CT.offline) { if (CT.rec) { CT.t = fim; } pararControle(CT.rec ? null : '🏁 Fim do filme.'); return; } p = poseFilme(CT.filme, CT.t); }   /* [309ª] CT.ate: tocar só uma cena */
    if (!p) return;
    /* suavização da orientação (filtro exponencial) — sem trancos de olhar; um salto no tempo (cursor, teste) assenta direto */
    const q = CT.pose, salto = Math.abs(CT.t - (CT._tAnt == null ? -9 : CT._tAnt)) > 0.6; CT._tAnt = CT.t;
    if (q && !salto && CT.modo === 'voo') { const k = 1 - Math.exp(-(CT._dt || 0.016) * 3.5); p.yaw = q.yaw + angD(q.yaw, p.yaw) * k; p.pitch = lerp(q.pitch, p.pitch, k); p.roll = lerp(q.roll || 0, p.roll || 0, k); }
    CT.pose = p; portasCinema(p);
    if (CT.linha3D) CT.linha3D.visible = !(CT.modo === 'filme' || CT.rec);
    if (CT.linhaFilme3D) CT.linhaFilme3D.visible = !CT.ativo;   /* [310ª] o trilho da câmera do filme não aparece no próprio filme */
    if (E && E.setFov && p.fov && Math.abs((CT._fov || 72) - p.fov) > 0.05) { CT._fov = p.fov; try { E.setFov(p.fov); } catch (e) { /* ignora */ } }
    if (CT.modo === 'filme' && CT.filme && window.AnimFilme) { try { AnimFilme.aplicar(CT.filme, CT.t); } catch (e) { /* ignora */ } }   /* [311ª] objetos animados no instante do filme */
    sobreposicao(p.over || null); if (CT.rec) compor(p.over || null);
    try { if (window.CinemaDiretor && CinemaDiretor.aoPose) CinemaDiretor.aoPose(); } catch (e) { /* ignora */ }   /* [309ª] cursor da linha do tempo (js/cinema-diretor-timeline.js) */
  }

  /* portas: a nave abre as portas fechadas (não trancadas) a até 3,5 m e fecha depois de passar (como os robôs operários) */
  function portasCinema(p) {
    const ag = performance.now(); if (ag - (CT._tPortas || 0) < 200) return; CT._tPortas = ag; const m = V3() && V3()._map; if (!m || !p) return; const H = +m.alturaPiso || 2.8, piso = Math.floor((p.y + 0.3) / H);
    CT._abertas = CT._abertas || new Map();
    (m.portas || []).forEach((d) => { let r = null; try { r = Mapping.resolveDoorWindowPos(m, d); } catch (e) { r = null; } if (!r || !r.wall) return; const dist = Math.hypot(r.x - p.x, r.y - p.z), mesmo = (+r.wall.piso || 0) === piso;
      if (mesmo && dist < 3.5 && !d.trancada && !(d.aberta || +d.anguloAbertura >= 60) && !CT._abertas.has(d.id)) { CT._abertas.set(d.id, true); gravarPorta(d, { anguloAbertura: 90, aberta: true }); }
      else if (CT._abertas.has(d.id) && (dist > 5 || !mesmo)) { CT._abertas.delete(d.id); gravarPorta(d, { anguloAbertura: 0, aberta: false }); } });
  }
  function gravarPorta(d, patch) { try { if (window.MetalDoors && MetalDoors.gravarPorta) { MetalDoors.gravarPorta(d.id, patch); return; } } catch (e) { /* ignora */ } Object.assign(d, patch); try { const E = eng(); E && E.updateDoor && E.updateDoor(d); } catch (e) { /* ignora */ } }
  function fecharPortasCinema() { const m = V3() && V3()._map; if (!m || !CT._abertas) return; CT._abertas.forEach((_, id) => { const d = (m.portas || []).find((x) => x.id === id); if (d) gravarPorta(d, { anguloAbertura: 0, aberta: false }); }); CT._abertas.clear(); }

  // ═════════════════════════════════════ 4) DIRETOR: tomadas, linha do tempo e gravação ═════════════════════════════════════
  const TIPOS_TOMADA = { trajeto: '🛸 Trecho do tour', keyframes: '📍 Keyframes', orbita: '🔄 Órbita', grua: '🏗️ Grua', dolly: '🛤️ Dolly', fixa: '📷 Fixa', seguir: '🎯 Seguir objeto', letreiro: '🔤 Letreiro', camera: '📹 Câmera do cenário', anim: '🎞️ Animação de objeto/câmera' };   /* [311ª] câmeras do cenário e animação (js/animacao-filme.js) */   /* [309ª] letreiro = faixa só de texto */
  const TRANS = { corte: 'Corte seco', fusao: 'Fusão', fade: 'Fade do preto', fadeBranco: 'Fade do branco' };
  /* [312ª] pedido verbatim: "Nas tomadas, têm o campo 'Entrada', deve ter um campo 'Saída' com a duração da transição também." */
  const TRANS_SAIDA = { corte: 'Corte seco', fade: 'Fade para o preto', fadeBranco: 'Fade para o branco' };
  const CORES_T = { trajeto: '#2563eb', keyframes: '#a855f7', orbita: '#16a34a', grua: '#ca8a04', dolly: '#0891b2', fixa: '#64748b', seguir: '#dc2626', letreiro: '#db2777', camera: '#0d9488', anim: '#b45309' };
  const ease = (u, e) => (e === 'linear' ? u : u * u * (3 - 2 * u));
  function poseCam() { const c = V3() && V3()._camera; return c ? { x: +c.x.toFixed(3), y: +c.y.toFixed(3), z: +c.z.toFixed(3), yaw: +c.yaw.toFixed(4), pitch: +c.pitch.toFixed(4), roll: +(c.roll || 0).toFixed(4) } : { x: 0, y: 2, z: 5, yaw: Math.PI, pitch: 0.1, roll: 0 }; }
  const olharPara = (p, a) => { const dx = a.x - p.x, dy = a.y - p.y, dz = a.z - p.z; return { yaw: Math.atan2(-dx, dz), pitch: Math.atan2(-dy, Math.hypot(dx, dz) || 1e-6) }; };
  function novaTomada(tipo, base) {
    const p = poseCam(), m = mapa(), A = m ? analisar(m) : { cx: 0, cz: 0, raio: 20, maxTopo: 10 }, alvo = { x: A.cx, y: Math.min(8, A.maxTopo * 0.4), z: A.cz };
    const t = { id: 'tk' + Math.random().toString(36).slice(2, 8), nome: TIPOS_TOMADA[tipo].replace(/^\S+ /, ''), tipo, dur: 5, trans: 'corte', transDur: 0.8, saida: 'corte', saidaDur: 0.8, fov: 60, tremor: 0, easing: 'suave', texto: '', sub: '', textoPos: 'baixo' };
    if (tipo === 'trajeto') Object.assign(t, { trajetoId: (cfgDe(m).atual) || ((cfgDe(m).trajetos[0] || {}).id), s0: 0, s1: 1, dur: 20 });
    if (tipo === 'keyframes') t.kfs = [Object.assign({ u: 0 }, p)];
    if (tipo === 'orbita') Object.assign(t, { alvo, raio: Math.max(12, A.raio * 0.6), altura: Math.max(8, A.maxTopo * 0.6), a0: 0, giro: Math.PI / 2, dur: 8 });
    if (tipo === 'grua') Object.assign(t, { alvo, raio: Math.max(8, A.raio * 0.4), y0: 2, y1: Math.max(14, A.maxTopo + 6), a0: 0, da: 0.6, dur: 7 });
    if (tipo === 'dolly') Object.assign(t, { de: p, para: Object.assign({}, p, { x: p.x - Math.sin(p.yaw) * 6, z: p.z + Math.cos(p.yaw) * 6 }) });
    if (tipo === 'fixa') t.pose = p;
    if (tipo === 'camera') { const cs = window.AnimFilme ? AnimFilme.cameras(m) : []; Object.assign(t, { nome: 'Câmera do cenário', camId: cs.length ? cs[0].id : null, dur: 5, fov: 60 }); }
    if (tipo === 'anim') { const o = ((m && m.objects) || []).find((x) => /carro|onibus|robo|drone|trem|porta|elevador/.test(x.tipo)) || ((m && m.objects) || [])[0]; Object.assign(t, { nome: 'Animação', alvo: o ? { lista: 'objects', id: o.id } : null, modo: 'keyframes', kfs: [{ u: 0, dx: 0, dy: 0, dz: 0, giro: 0 }, { u: 1, dx: 3, dy: 0, dz: 0, giro: 0 }], trilho: { pts: [], orientar: true }, orbita: { raio: 6, voltas: 1, olharCentro: true }, repetir: 'uma', vezes: 1, easing: 'suave', manter: true, dur: 6 }); }
    if (tipo === 'letreiro') Object.assign(t, { nome: 'Letreiro', texto: 'Título', sub: '', dur: 4, fadeIn: 0.5, fadeOut: 0.5, escala: 1, cor: '#ffffff' });
    if (tipo === 'seguir') { const alvoO = ((m && m.objects) || []).find((o) => o.tipo === 'carro' || o.tipo === 'onibus' || /robo/.test(o.tipo)); Object.assign(t, { objId: alvoO ? alvoO.id : null, dist: 7, altura: 3, lado: 0.4 }); }
    return Object.assign(t, base || {});   /* o que veio em base vale por cima dos padrões do tipo */
  }
  const _amostras = new Map();
  function amostrasDe(trId) { const m = mapa(), tr = cfgDe(m).trajetos.find((x) => x.id === trId); if (!tr) return null; const k = trId + '|' + cfgDe(m).velocidade + '|' + tr.pts.length + '|' + (tr.ver || 0) + '|' + (tr.suave || '') + (tr.raio || '');   /* [311ª] ver: muda a cada edição do trilho */ let S = _amostras.get(k); if (!S) { S = amostrar(tr, cfgDe(m).velocidade); _amostras.set(k, S); } return S; }
  /** Pose de uma tomada em u (0..1) e tempo local tl (s). */
  function poseTomada(tk, u, tl, tAbs) {
    const e = ease(u, tk.easing); let p = null;
    if (tk.tipo === 'trajeto') { const S = amostrasDe(tk.trajetoId); if (S) { const tt = lerp(S.T * (tk.s0 || 0), S.T * (tk.s1 == null ? 1 : tk.s1), tk.easing === 'linear' ? u : e); const m = mapa(), A = m ? (CT._A || (CT._A = analisar(m))) : null; p = poseEm(S, tt, { centro: A ? { x: A.cx, y: 2, z: A.cz } : null }); } }
    else if (tk.tipo === 'keyframes' && tk.kfs && tk.kfs.length) { const K = tk.kfs.slice().sort((a, b) => a.u - b.u); if (K.length === 1) p = Object.assign({}, K[0]); else { let i = 0; while (i < K.length - 2 && K[i + 1].u < e) i++; const a = K[i], b = K[i + 1], v = b.u > a.u ? cl((e - a.u) / (b.u - a.u), 0, 1) : 0, w = ease(v, 'suave'); const p0 = K[Math.max(0, i - 1)], p3 = K[Math.min(K.length - 1, i + 2)], cr = (q0, q1, q2, q3, t) => 0.5 * ((2 * q1) + (-q0 + q2) * t + (2 * q0 - 5 * q1 + 4 * q2 - q3) * t * t + (-q0 + 3 * q1 - 3 * q2 + q3) * t * t * t); p = { x: cr(p0.x, a.x, b.x, p3.x, v), y: cr(p0.y, a.y, b.y, p3.y, v), z: cr(p0.z, a.z, b.z, p3.z, v), yaw: a.yaw + angD(a.yaw, b.yaw) * w, pitch: lerp(a.pitch, b.pitch, w), roll: lerp(a.roll || 0, b.roll || 0, w), fov: a.fov && b.fov ? lerp(a.fov, b.fov, w) : null }; } }
    else if (tk.tipo === 'orbita') { const a = (tk.a0 || 0) + (tk.giro || 0) * e, q = { x: tk.alvo.x + Math.cos(a) * tk.raio, y: tk.altura, z: tk.alvo.z + Math.sin(a) * tk.raio }; p = Object.assign(q, olharPara(q, tk.alvo), { roll: 0 }); }
    else if (tk.tipo === 'grua') { const a = (tk.a0 || 0) + (tk.da || 0) * e, r = tk.raio * (1 + 0.3 * e), q = { x: tk.alvo.x + Math.cos(a) * r, y: lerp(tk.y0, tk.y1, e), z: tk.alvo.z + Math.sin(a) * r }; p = Object.assign(q, olharPara(q, tk.alvo), { roll: 0 }); }
    else if (tk.tipo === 'dolly' && tk.de && tk.para) { const a = tk.de, b = tk.para; p = { x: lerp(a.x, b.x, e), y: lerp(a.y, b.y, e), z: lerp(a.z, b.z, e), yaw: a.yaw + angD(a.yaw, b.yaw) * e, pitch: lerp(a.pitch, b.pitch, e), roll: lerp(a.roll || 0, b.roll || 0, e) }; }
    else if (tk.tipo === 'fixa' && tk.pose) p = Object.assign({}, tk.pose);
    else if (tk.tipo === 'camera' && window.AnimFilme) { const pc = AnimFilme.poseCameraCena(mapa(), tk.camId, (CT.ativo && CT.modo === 'filme' && CT.filme) ? CT.filme : (CT._Fpose && CT._FposeOk ? CT._Fpose : filmeAtual()), tAbs != null ? tAbs : (+tk.inicio || 0) + (tl || 0)); if (pc) p = pc; }   /* [311ª] câmera do cenário (com o carrossel/trilho dela) */
    else if (tk.tipo === 'seguir') { const m = mapa(), o = m && (m.objects || []).find((q) => q.id === tk.objId); if (o) { const a = o.angulo || 0, fx = -Math.sin(a), fz = Math.cos(a), sx = Math.cos(a), sz = Math.sin(a), H = +m.alturaPiso || 2.8, oy = (+o.piso || 0) * H + (+o.elevacao || 0) + 1; const q = { x: o.x - fx * tk.dist + sx * tk.dist * (tk.lado || 0), y: oy + tk.altura, z: o.y - fz * tk.dist + sz * tk.dist * (tk.lado || 0) }; p = Object.assign(q, olharPara(q, { x: o.x, y: oy, z: o.y }), { roll: 0 }); } }
    if (!p) p = poseCam();
    if (tk.tremor > 0) { const t = tAbs != null ? tAbs : performance.now() / 1000 + (tl || 0), k = tk.tremor;   /* [309ª] tremor pelo relógio do FILME: a renderização quadro a quadro dá o mesmo tremor da prévia */ p.yaw += (Math.sin(t * 1.7) * 0.6 + Math.sin(t * 4.3) * 0.25) * 0.012 * k; p.pitch += (Math.sin(t * 2.1 + 1) * 0.6 + Math.sin(t * 5.7) * 0.2) * 0.01 * k; p.roll = (p.roll || 0) + Math.sin(t * 1.3) * 0.008 * k; p.y += Math.sin(t * 2.9) * 0.02 * k; }
    p.fov = p.fov || tk.fov || 60; return p;
  }
  /* [309ª] MODELO DE TRILHAS (como os canais do sequenciador do Blender / as trilhas do Kdenlive). Pedido verbatim: "Reposicionar os takes,
   * cenas colocar diversas trilhas. Pesquise sobre o Blender e outros programas que tenham esta edição de vídeo e implemente no nosso projeto."
   *  • F.trilhas = [{ id, nome, tipo: 'video' | 'texto', mudo, travada }] — a ordem das trilhas de vídeo é a dos canais: a de índice maior fica
   *    POR CIMA (a tomada ativa num instante é a da trilha de vídeo mais alta, não muda, que cobre aquele instante); buraco = tela preta.
   *  • cada tomada tem `inicio` (s) e `trilha`; tipo 'letreiro' = faixa só de texto (sem câmera), em qualquer trilha.
   *  • F.cenas = [{ id, nome, inicio, dur, cor }] — blocos na faixa "Cenas" que agrupam (como as meta-faixas do Blender): mover a cena move
   *    as tomadas que começam dentro dela. F.fps = quadros por segundo do projeto (régua em quadros, renderização).
   *  Filmes antigos (sem `inicio`) viram uma trilha V1 com as tomadas em sequência — o mesmo filme de antes. */
  const novoId = (p) => p + Math.random().toString(36).slice(2, 8);
  const ehCamera = (tk) => !!tk && tk.tipo !== 'letreiro' && tk.tipo !== 'anim';   /* [311ª] animação não é câmera */
  const durDe = (tk) => Math.max(0.2, +tk.dur || 1);
  function normalizarFilme(F) {
    if (!F) return F; if (!Array.isArray(F.tomadas)) F.tomadas = [];
    if (!Array.isArray(F.trilhas) || !F.trilhas.length) F.trilhas = [{ id: 'V1', nome: 'V1', tipo: 'video' }, { id: 'T1', nome: 'T1', tipo: 'texto' }];
    if (!F.trilhas.some((x) => x.tipo === 'video')) F.trilhas.unshift({ id: novoId('V'), nome: 'V1', tipo: 'video' });
    if (F.tomadas.some((tk) => tk.tipo === 'anim') && !F.trilhas.some((x) => x.tipo === 'anim')) F.trilhas.push({ id: novoId('A'), nome: 'A1', tipo: 'anim' });   /* [311ª] trilha de animação */
    const v1 = F.trilhas.find((x) => x.tipo === 'video').id, tx = (F.trilhas.find((x) => x.tipo === 'texto') || {}).id, an = (F.trilhas.find((x) => x.tipo === 'anim') || {}).id;
    let t = 0; F.tomadas.forEach((tk) => { if (!tk.id) tk.id = novoId('tk'); tk.dur = durDe(tk); if (!(+tk.inicio >= 0) || tk.inicio === '' || tk.inicio == null) tk.inicio = +t.toFixed(3); else tk.inicio = +tk.inicio; const trk = F.trilhas.find((x) => x.id === tk.trilha); if (!trk || (tk.tipo === 'anim') !== (trk.tipo === 'anim')) tk.trilha = tk.tipo === 'anim' ? an : tk.tipo === 'letreiro' ? (tx || v1) : v1; t = Math.max(t, tk.inicio + tk.dur); });
    if (!Array.isArray(F.cenas)) F.cenas = []; if (!(+F.fps > 0)) F.fps = 30; F.versao = 2; return F;
  }
  const trilhaDe = (F, id) => (F.trilhas || []).find((x) => x.id === id) || null;
  /** tomadas de CÂMERA com início/fim (todas as trilhas), em ordem de início */
  function tempos(F) { normalizarFilme(F); return F.tomadas.filter(ehCamera).map((tk) => ({ tk, t0: tk.inicio, t1: tk.inicio + durDe(tk), trilha: tk.trilha })).sort((a, b) => a.t0 - b.t0); }
  const duracao = (F) => { if (!F) return 0; normalizarFilme(F); return F.tomadas.reduce((m_, tk) => Math.max(m_, tk.inicio + durDe(tk)), 0); };
  /** tomada de câmera ATIVA em t: a da trilha de vídeo mais alta (não muda) que cobre t */
  function ativaEm(F, t) {
    const ordem = F.trilhas.filter((x) => x.tipo === 'video' && !x.mudo).map((x) => x.id); let melhor = null, nivel = -1;
    F.tomadas.forEach((tk) => { if (!ehCamera(tk) || tk.mudo) return; const t0 = tk.inicio, t1 = t0 + durDe(tk); if (t < t0 || t >= t1) return; const n = ordem.indexOf(tk.trilha); if (n > nivel) { nivel = n; melhor = { tk, t0, t1 }; } });
    return melhor;
  }
  function poseFilme(F, t) {
    normalizarFilme(F); CT._Fpose = F; CT._FposeOk = false;   /* [311ª] as câmeras do cenário leem a animação deste filme */ const T = duracao(F); if (!T) return null;
    let r = ativaEm(F, t); if (!r && t >= T - 1e-3) r = ativaEm(F, Math.max(0, T - 1e-3));
    const over = { aspecto: F.aspecto || '16:9', titulo: null, titulos: [], alpha: 0, cor: '#000', snap: false, tomada: r ? r.tk.id : null };
    let p;
    if (!r) { p = Object.assign({}, CT.pose || poseCam()); over.alpha = 1; over.cor = '#000'; over.vazio = true; }   /* nenhuma tomada neste instante: tela preta */
    else {
      const tl = t - r.t0, u = cl(tl / (r.t1 - r.t0), 0, 1); p = poseTomada(r.tk, u, tl, t);
      const tr = r.tk.trans || 'corte', td = Math.max(0.05, +r.tk.transDur || 0.8);
      if (tl < td && tr !== 'corte') { const k = 1 - tl / td; if (tr === 'fade') { over.alpha = k; over.cor = '#000'; } else if (tr === 'fadeBranco') { over.alpha = k; over.cor = '#fff'; } else if (tr === 'fusao' && r.t0 > 0.01) { over.fusao = k; } }
      const sa = r.tk.saida || 'corte', sd = Math.max(0.05, +r.tk.saidaDur || 0.8), falta = r.t1 - t;   /* [312ª] saída da tomada */
      if (sa !== 'corte' && falta < sd) { const k = cl(1 - falta / sd, 0, 1); if (k > over.alpha) { over.alpha = k; over.cor = sa === 'fadeBranco' ? '#fff' : '#000'; } }
      if (r.tk.texto) { const dur = Math.min(r.t1 - r.t0, 4.5), a = tl < 0.6 ? tl / 0.6 : tl > dur - 0.6 ? Math.max(0, (dur - tl) / 0.6) : 1; if (tl < dur) over.titulos.push({ t: r.tk.texto, s: r.tk.sub || '', pos: r.tk.textoPos || 'baixo', a }); }
    }
    /* faixas de letreiro (trilhas de texto ou qualquer trilha), na ordem das trilhas */
    const ordemT = F.trilhas.map((x) => x.id);
    F.tomadas.filter((tk) => tk.tipo === 'letreiro' && !tk.mudo && !(trilhaDe(F, tk.trilha) || {}).mudo).sort((a, b) => ordemT.indexOf(a.trilha) - ordemT.indexOf(b.trilha)).forEach((tk) => {
      const t0 = tk.inicio, d = durDe(tk); if (t < t0 || t >= t0 + d) return; const tl = t - t0, fi = Math.max(0.01, tk.fadeIn == null ? 0.5 : +tk.fadeIn), fo = Math.max(0.01, tk.fadeOut == null ? 0.5 : +tk.fadeOut);
      over.titulos.push({ t: tk.texto || '', s: tk.sub || '', pos: tk.textoPos || 'baixo', a: cl(Math.min(1, tl / fi, (d - tl) / fo), 0, 1), escala: +tk.escala || 1, cor: tk.cor || '#ffffff' });
    });
    over.titulo = over.titulos[0] || null;
    if (F.fadeFinal !== false && T - t < 1.2) { over.alpha = Math.max(over.alpha, 1 - (T - t) / 1.2); over.cor = '#000'; }
    const idT = r ? r.tk.id : null; if (CT._iTom !== idT) { CT._iTom = idT; if (over.fusao != null) capturarQuadro(); }
    p.over = over; return p;
  }
  /* sobreposição na tela (tarjas, letreiro, transições) — mesma composição que vai para o vídeo */
  let _ov = null, _snap = null;
  function capturarQuadro() { const cv = document.querySelector('#v3d-canvas'); if (!cv || !cv.width) return; if (!_snap) _snap = document.createElement('canvas'); _snap.width = cv.width; _snap.height = cv.height; try { _snap.getContext('2d').drawImage(cv, 0, 0); } catch (e) { /* ignora */ } }
  function sobreposicao(over) {
    const cv = document.querySelector('#v3d-canvas'); if (!over || !cv) { if (_ov) { _ov.remove(); _ov = null; } return; }
    if (!_ov) { _ov = document.createElement('canvas'); _ov.className = 'cinemaOverlay'; _ov.style.cssText = 'position:absolute;pointer-events:none;z-index:55'; (cv.parentElement || document.body).appendChild(_ov); }
    const r = cv.getBoundingClientRect(), pr = cv.parentElement.getBoundingClientRect(); _ov.style.left = (r.left - pr.left) + 'px'; _ov.style.top = (r.top - pr.top) + 'px'; _ov.style.width = r.width + 'px'; _ov.style.height = r.height + 'px';
    if (_ov.width !== Math.round(r.width) || _ov.height !== Math.round(r.height)) { _ov.width = Math.round(r.width); _ov.height = Math.round(r.height); }
    const g = _ov.getContext('2d'); g.clearRect(0, 0, _ov.width, _ov.height); desenharOver(g, _ov.width, _ov.height, over, false);
  }
  function desenharOver(g, W, H, over, comFundo) {
    if (over.fusao != null && _snap) { g.save(); g.globalAlpha = over.fusao; g.drawImage(_snap, 0, 0, W, H); g.restore(); }
    if (over.aspecto && over.aspecto !== '16:9') { const ar = over.aspecto === '2.39' ? 2.39 : over.aspecto === '1.85' ? 1.85 : over.aspecto === '4:3' ? 4 / 3 : 16 / 9; if (W / H < ar) { const h = W / ar, b = (H - h) / 2; g.fillStyle = '#000'; g.fillRect(0, 0, W, b); g.fillRect(0, H - b, W, b); } else { const w = H * ar, b = (W - w) / 2; g.fillStyle = '#000'; g.fillRect(0, 0, b, H); g.fillRect(W - b, 0, b, H); } }
    const lista = over.titulos && over.titulos.length ? over.titulos : (over.titulo ? [over.titulo] : []), usados = { baixo: 0, centro: 0, topo: 0 };   /* [309ª] vários letreiros ao mesmo tempo (faixas de texto) */
    lista.forEach((T_) => { if (!T_ || !(T_.a > 0) || (!T_.t && !T_.s)) return; const pos = T_.pos === 'centro' || T_.pos === 'topo' ? T_.pos : 'baixo', esc_ = T_.escala || 1, n = usados[pos]++; g.save(); g.globalAlpha = cl(T_.a, 0, 1); g.textAlign = 'center'; g.fillStyle = T_.cor || '#fff'; g.shadowColor = 'rgba(0,0,0,.75)'; g.shadowBlur = Math.max(4, H * 0.008); const passo = H * 0.11 * esc_, y = (pos === 'centro' ? H * 0.48 : pos === 'topo' ? H * 0.16 : H * 0.8) + (pos === 'topo' ? n * passo : -n * passo); g.font = '600 ' + Math.round(H * 0.06 * esc_) + 'px Georgia, serif'; if (T_.t) g.fillText(T_.t, W / 2, y); if (T_.s) { g.font = Math.round(H * 0.032 * esc_) + 'px system-ui, sans-serif'; g.fillText(T_.s, W / 2, y + H * 0.055 * esc_); } g.restore(); });
    if (over.alpha > 0) { g.save(); g.globalAlpha = cl(over.alpha, 0, 1); g.fillStyle = over.cor || '#000'; g.fillRect(0, 0, W, H); g.restore(); }
    void comFundo;
  }
  /* gravação: canvas do 3D + sobreposição → canvas de gravação → MediaRecorder (WebM) */
  let _rc = null, _rcRaf = 0;
  function compor(over) { const cv = document.querySelector('#v3d-canvas'); if (!_rc || !cv) return; const g = _rc.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, _rc.width, _rc.height); try { g.drawImage(cv, 0, 0, _rc.width, _rc.height); } catch (e) { /* ignora */ } if (over) desenharOver(g, _rc.width, _rc.height, over, true); }
  function iniciarGravacao(nome) {
    if (!window.MediaRecorder) { toast('Este navegador não grava vídeo (MediaRecorder).'); return false; }
    const cv = document.querySelector('#v3d-canvas'); if (!cv) return false; _rc = document.createElement('canvas'); _rc.width = Math.min(1920, cv.width - (cv.width % 2)); _rc.height = Math.round(_rc.width * cv.height / cv.width / 2) * 2;
    const E = eng(); if (E && E._config) { CT._cfgAd = { a: E._config.resolucaoAdaptativa3D, b: E._config.adaptDistancia3D, c: E._config.adaptLodPequenos3D, d: E._config.adaptSombras3D, e: E._config.adaptLuzes3D }; Object.assign(E._config, { resolucaoAdaptativa3D: false, adaptDistancia3D: false, adaptLodPequenos3D: false, adaptSombras3D: false, adaptLuzes3D: false }); }
    const st = _rc.captureStream(30), tipo = ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].find((x) => MediaRecorder.isTypeSupported(x)) || '';
    const rec = CT.rec = new MediaRecorder(st, tipo ? { mimeType: tipo, videoBitsPerSecond: 8e6 } : undefined), partes = [];
    rec.ondataavailable = (e) => { if (e.data && e.data.size) partes.push(e.data); };
    rec.onstop = () => { const b = new Blob(partes, { type: 'video/webm' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = (nome || 'filme') .replace(/[^\w\-]+/g, '_') + '.webm'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000); toast('🎞️ Vídeo gravado: ' + a.download + ' (' + (b.size / 1048576).toFixed(1) + ' MB)', 4000); CT.ultimoVideo = { nome: a.download, bytes: b.size }; };
    rec.start(500); const loop = () => { if (!CT.rec || CT.rec.state !== 'recording') return; if (CT.modo === 'voo') compor(null); _rcRaf = requestAnimationFrame(loop); }; _rcRaf = requestAnimationFrame(loop);
    return true;
  }
  function pararGravacao() { cancelAnimationFrame(_rcRaf); const r = CT.rec; CT.rec = null; if (r && r.state === 'recording') r.stop(); const E = eng(); if (E && CT._cfgAd) { Object.assign(E._config, { resolucaoAdaptativa3D: CT._cfgAd.a, adaptDistancia3D: CT._cfgAd.b, adaptLodPequenos3D: CT._cfgAd.c, adaptSombras3D: CT._cfgAd.d, adaptLuzes3D: CT._cfgAd.e }); CT._cfgAd = null; } }

  // ═════════════════════════════════════ API de alto nível ═════════════════════════════════════
  function trajetoAtual(m) { const c = cfgDe(m); return c.trajetos.find((t) => t.id === c.atual) || c.trajetos[c.trajetos.length - 1] || null; }
  /* [310ª] pedido verbatim: "No Tour, modo Diretor, deve ser possível gerar novos trajetos (aleatórios), guardados em lista para caso se queira
     retomá-los. Poder habilitar/desabilitar o trajeto/trilho que a câmera faz." — a lista guarda até 40 trajetos (os ⭐ fixados nunca saem;
     os mais antigos não fixados saem primeiro); cada um pode ser usado de novo, renomeado, fixado, apagado, voado ou virar tomada/filme. */
  const MAX_TRAJETOS = 40;
  /* [311ª] pedido verbatim: "O trajeto é feito com azul e verde, porém não se sabe o que significa cada cor. Detalhe mais isto." — cada ponto do
     trajeto tem um TIPO DE TRECHO (k) que decide a velocidade da nave (m/s × a velocidade escolhida) e a cor da linha no 3D e no 2D. */
  const K_INFO = {
    abertura: { cor: '#a855f7', nome: 'Abertura — panorama alto', vel: 14, desc: 'começo do tour, bem alto, mostrando tudo' },
    ext: { cor: '#3b82f6', nome: 'Voo por fora', vel: 12, desc: 'deslocamento livre por cima e em volta das construções' },
    fachada: { cor: '#e2e8f0', nome: 'Ao longo das fachadas', vel: 10, desc: 'acompanha a frente de um prédio' },
    vao: { cor: '#06b6d4', nome: 'Vão entre construções', vel: 9, desc: 'passa no meio de dois prédios, em alturas variadas' },
    rasante: { cor: '#22c55e', nome: 'Rasante', vel: 7, desc: 'perto do chão das ruas ou dos telhados' },
    passarela: { cor: '#a3e635', nome: 'Por baixo da passarela', vel: 7, desc: 'atravessa por baixo de uma passarela' },
    porta: { cor: '#f59e0b', nome: 'Porta (entrando/saindo)', vel: 2.6, desc: 'devagar, passando pelo vão da porta' },
    int: { cor: '#f97316', nome: 'Dentro — cômodos', vel: 2.4, desc: 'por dentro das salas, na altura dos olhos' },
    sala: { cor: '#f97316', nome: 'Dentro — centro da sala', vel: 2.4, desc: 'ponto no meio de um cômodo' },
    escada: { cor: '#ec4899', nome: 'Escada (rasante nos degraus)', vel: 2.8, desc: '0,9 m acima dos degraus' },
    final: { cor: '#c084fc', nome: 'Final — sobe e abre', vel: 12, desc: 'termina subindo e abrindo o plano' },
  };
  const corK = (k) => (K_INFO[k] || K_INFO.ext).cor;
  /** legenda dos trechos (só os que aparecem no trajeto), com a parte do tempo de cada um */
  function legendaTrajeto(tr, compacta) {
    const m = mapa(), S = tr && amostrasDe(tr.id); if (!S || !S.s.length) return ''; const tempo = {}; for (let i = 1; i < S.s.length; i++) { const k = S.s[i].k === 'sala' ? 'int' : S.s[i].k; tempo[k] = (tempo[k] || 0) + (S.s[i].t - S.s[i - 1].t); }
    const vel = +cfgDe(m).velocidade || 1;
    return '<div class="cinLeg">' + Object.keys(K_INFO).filter((k) => tempo[k] > 0.05).map((k) => '<div title="' + esc(K_INFO[k].desc) + '"><i style="background:' + K_INFO[k].cor + '"></i>' + esc(K_INFO[k].nome) + (compacta ? '' : ' <small>' + String(+(K_INFO[k].vel * vel).toFixed(1)).replace('.', ',') + ' m/s · ' + Math.round(100 * tempo[k] / S.T) + '% do tempo</small>') + '</div>').join('') + '</div>';
  }
  /** legenda flutuante no 3D (com os trilhos ligados) */
  function legenda3D() {
    const cv = document.querySelector('#v3d-canvas'), pai = cv && cv.parentElement; let el = pai && pai.querySelector('.cinLegenda3D');
    const m = mapa(), tr = m && trajetoAtual(m), F = m && cfgDe(m).filme, temTour = CT.previa && tr, temFilme = CT.trilhoFilme && F && (F.tomadas || []).length;
    if (!pai || (!temTour && !temFilme) || CT.ativo) { if (el) el.remove(); return; }
    if (!el) { el = document.createElement('div'); el.className = 'cinLegenda3D'; pai.appendChild(el); ['pointerdown', 'mousedown', 'wheel'].forEach((ev) => el.addEventListener(ev, (e) => e.stopPropagation())); }
    let h = ''; if (temTour) h += '<b>🛤️ Trilho do tour</b> — ' + esc(tr.nome || ('semente ' + tr.seed)) + legendaTrajeto(tr, true);
    if (temFilme) { const tipos = [...new Set(F.tomadas.filter((tk) => ehCamera(tk)).map((tk) => tk.tipo))]; h += '<b>〰️ Trilho da câmera do filme</b><div class="cinLeg">' + tipos.map((k) => '<div><i style="background:' + (CORES_T[k] || '#94a3b8') + '"></i>' + esc(TIPOS_TOMADA[k] || k) + '</div>').join('') + '</div>'; }
    el.innerHTML = h;
  }

  function gerarEGuardar(m, opc) {
    const tr = gerar(m, opc); const c = cfgDe(m); let lista = c.trajetos.filter((t) => t.seed !== tr.seed || JSON.stringify(t.modo) !== JSON.stringify(tr.modo)).concat(tr);
    while (lista.length > MAX_TRAJETOS) { const i = lista.findIndex((t) => !t.fixo && t !== tr); if (i < 0) break; lista.splice(i, 1); }
    gravarCfg(m, { trajetos: lista, atual: tr.id, seed: tr.seed }); _amostras.clear(); CT._A = null; desenharPrevia(); return tr;
  }
  /** novo trajeto com semente aleatória (a semente fica anotada: dá para refazer o mesmo depois) */
  function novoTrajetoAleatorio(m) { m = m || mapa(); const seed = 1 + Math.floor(Math.random() * 999998); gravarCfg(m, { seed }); return gerarEGuardar(m, { seed }); }
  function usarTrajeto(id) { const m = mapa(); if (!m || !cfgDe(m).trajetos.some((t) => t.id === id)) return false; gravarCfg(m, { atual: id }); desenharPrevia(); try { MV() && (MV()._redrawDirty = true); } catch (e) { /* ignora */ } return true; }
  function mudarTrajeto(id, patch) { const m = mapa(); if (!m) return null; const c = cfgDe(m), lista = c.trajetos.map((t) => (t.id === id ? Object.assign({}, t, patch) : t)); gravarCfg(m, { trajetos: lista }); return lista.find((t) => t.id === id) || null; }
  /** apaga o trajeto (não apaga se alguma tomada do filme usa: devolve as tomadas) */
  function excluirTrajeto(id) {
    const m = mapa(); if (!m) return { ok: false }; const c = cfgDe(m), usam = ((c.filme && c.filme.tomadas) || []).filter((tk) => tk.tipo === 'trajeto' && tk.trajetoId === id);
    if (usam.length) return { ok: false, usam };
    const lista = c.trajetos.filter((t) => t.id !== id); gravarCfg(m, { trajetos: lista, atual: c.atual === id ? ((lista[lista.length - 1] || {}).id || null) : c.atual }); _amostras.clear(); desenharPrevia(); try { MV() && (MV()._redrawDirty = true); } catch (e) { /* ignora */ } return { ok: true };
  }
  /* [311ª] pedido verbatim: "Sobre o trajeto gerado pela câmera, deve ser possível fazer/editar o trajeto no mapa 2D. Deve ser possível editá-lo
     no 3D também." — js/trilho-editor.js; ao mexer, o trilho e o voo usam os pontos novos na hora (tr.ver invalida as amostras); Esc devolve. */
  function statsDe(m, tr) { const S = amostrar(tr, cfgDe(m).velocidade); return Object.assign({ vaos: 0, rasantes: 0, portas: 0, comodos: 0, escadas: 0, passarelas: 0, riscos: 0 }, tr.stats || {}, { comprimento: Math.round(S.L), duracao: Math.round(S.T) }); }
  function editarTrajeto(id, onde) {
    const m = mapa(), tr = m && cfgDe(m).trajetos.find((t) => t.id === id); if (!tr || !window.TrilhoEditor) return false;
    const vivo = (pts, me) => { const mm = mapa(); const t = mm && cfgDe(mm).trajetos.find((x) => x.id === id); if (!t) return; t.pts = pts; t.ver = (t.ver || 0) + 1; if (me) { t.suave = me.suave; t.raio = me.raio; } _amostras.clear(); desenharPrevia(); try { MV() && (MV()._redrawDirty = true); } catch (e) { /* ignora */ } };
    if (!CT.previa) definirTrilho(true);
    return TrilhoEditor.editar({ onde, titulo: tr.nome || ('Trajeto semente ' + tr.seed), pts: tr.pts, comK: true, kInfo: K_INFO, yPadrao: 8, suave: tr.suave || 'suave', raio: tr.raio || 3, aoMudar: vivo,
      aoConcluir: (pts, me) => { if (!pts) return; if (pts.length < 2) { toast('Um trajeto precisa de pelo menos 2 pontos — nada mudou.'); return; } const mm = mapa(), t = cfgDe(mm).trajetos.find((x) => x.id === id); const extra = me ? { suave: me.suave, raio: me.raio } : {}; const novo = Object.assign({}, t, { pts, ver: (t.ver || 0) + 1, editado: true }, extra); novo.stats = statsDe(mm, novo); mudarTrajeto(id, Object.assign({ pts, ver: novo.ver, editado: true, stats: novo.stats }, extra)); _amostras.clear(); desenharPrevia(); atualizarUIs(); toast('✏️ Trajeto salvo: ' + pts.length + ' pontos, ' + novo.stats.comprimento + ' m, ' + novo.stats.duracao + ' s.'); } });
  }
  function novoTrajetoDesenhado() {
    if (!window.TrilhoEditor) return false; if (!CT.previa) definirTrilho(true);
    return TrilhoEditor.editar({ onde: '2d', titulo: 'Trajeto novo (clique os pontos)', pts: [], comK: true, kInfo: K_INFO, yPadrao: 8, desenhar: true,
      aoConcluir: (pts, me) => { if (!pts) return; if (pts.length < 2) { toast('Trajeto desenhado com menos de 2 pontos — descartado.'); return; } const m = mapa(), c = cfgDe(m), n = c.trajetos.filter((t) => t.desenhado).length + 1;
        const tr = { id: 'tr_des_' + Date.now().toString(36), nome: 'Trajeto desenhado ' + n, seed: null, desenhado: true, modo: {}, pts: pts.map((p) => Object.assign({ k: 'ext' }, p)), criado: new Date().toISOString(), ver: 1, sig: assinaturaCena(m), suave: (me && me.suave) || 'suave', raio: (me && me.raio) || 3 }; tr.stats = statsDe(m, tr);
        let lista = c.trajetos.concat(tr); while (lista.length > MAX_TRAJETOS) { const i = lista.findIndex((t) => !t.fixo && t !== tr); if (i < 0) break; lista.splice(i, 1); }
        gravarCfg(m, { trajetos: lista, atual: tr.id }); _amostras.clear(); desenharPrevia(); atualizarUIs(); toast('🖊️ ' + tr.nome + ' guardado: ' + pts.length + ' pontos, ' + tr.stats.duracao + ' s.'); } });
  }
  /** liga/desliga o trilho do tour (linha do trajeto atual no 3D e no 2D) — fica gravado no mapa */
  function definirTrilho(on) { const m = mapa(); CT.previa = !!on; if (m) gravarCfg(m, { mostrarTrilho: !!on }); desenharPrevia(); try { MV() && (MV()._redrawDirty = true); } catch (e) { /* ignora */ } }
  /** liga/desliga o trilho da câmera do FILME (por onde a câmera passa em todas as tomadas, na cor de cada tomada) */
  function definirTrilhoFilme(on) { const m = mapa(); CT.trilhoFilme = !!on; if (m) gravarCfg(m, { mostrarTrilhoFilme: !!on }); desenharTrilhoFilme(); try { MV() && (MV()._redrawDirty = true); } catch (e) { /* ignora */ } }
  /** amostras do caminho da câmera do filme: [{x,y,z,cor,corte}] a cada 1/8 s (corte = começa outra tomada) */
  function amostrasFilme(F) {
    if (!F) return []; normalizarFilme(F); CT._Fpose = F; CT._FposeOk = true; const T = duracao(F), passo = Math.max(1 / 8, T / 2500), out = []; let ant = null; try {
    for (let t = 0; t <= T + 1e-6; t += passo) { const r = ativaEm(F, Math.min(t, T - 1e-3)); if (!r) { ant = null; continue; } const tl = Math.min(t, T - 1e-3) - r.t0, u = cl(tl / (r.t1 - r.t0), 0, 1); let p = null; try { p = poseTomada(r.tk, u, tl, t); } catch (e) { p = null; } if (!p) continue; out.push({ x: p.x, y: p.y, z: p.z, cor: CORES_T[r.tk.tipo] || '#94a3b8', tipo: r.tk.tipo, corte: !ant || ant !== r.tk.id }); ant = r.tk.id; }
    } finally { CT._FposeOk = false; }
    return out;
  }
  /** [310ª] liga os trilhos como ficaram gravados no mapa (ao abrir o painel do tour ou o Diretor) */
  function restaurarTrilhos() { const m = mapa(); if (!m) return; const c = cfgDe(m); if (c.mostrarTrilho != null && !!c.mostrarTrilho !== !!CT.previa) { CT.previa = !!c.mostrarTrilho; desenharPrevia(); } if (!!c.mostrarTrilhoFilme !== !!CT.trilhoFilme || (CT.trilhoFilme && !CT.linhaFilme3D)) { CT.trilhoFilme = !!c.mostrarTrilhoFilme; desenharTrilhoFilme(); } }
  function redesenhar2D() { try { const mv = MV(); if (mv) { mv._redrawDirty = true; if (mv._renderer && mv._renderer.render) mv._renderer.render(); } } catch (e) { /* ignora */ } }
  function desenharTrilhoFilme() {
    setTimeout(legenda3D, 0);   /* [311ª] */
    const E = eng(); if (CT.linhaFilme3D && CT.linhaFilme3D.parent) CT.linhaFilme3D.parent.remove(CT.linhaFilme3D); CT.linhaFilme3D = null; CT._amFilme = null;
    const m = mapa(); if (!m || !CT.trilhoFilme) { redesenhar2D(); return; } const F = cfgDe(m).filme; if (!F) { redesenhar2D(); return; } const A = amostrasFilme(JSON.parse(JSON.stringify(F))); CT._amFilme = A; redesenhar2D(); const T = E && (E.THREE || window.THREE); if (!E || A.length < 2 || !T) return;   /* [312ª] sem o 3D aberto, as amostras servem para o mapa 2D */
    const pos = [], cor = [], c = new T.Color(); for (let i = 1; i < A.length; i++) { if (A[i].corte) continue; const a = A[i - 1], b = A[i]; pos.push(a.x, a.y, a.z, b.x, b.y, b.z); c.set(b.cor); cor.push(c.r, c.g, c.b, c.r, c.g, c.b); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cor, 3));
    CT.linhaFilme3D = new T.LineSegments(g, new T.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true, opacity: 0.95 })); CT.linhaFilme3D.renderOrder = 999; CT.linhaFilme3D.userData.semPick = true; CT.linhaFilme3D.raycast = () => {}; E.scene.add(CT.linhaFilme3D);
  }
  function voar(trId, gravar_) {
    const m = mapa(); if (!m) return false; let tr = trId ? cfgDe(m).trajetos.find((t) => t.id === trId) : trajetoAtual(m); if (!tr) tr = gerarEGuardar(m);
    if (tr.sig && tr.sig !== assinaturaCena(m)) toast('⚠️ O cenário mudou desde que este trajeto foi gerado (semente ' + tr.seed + ') — gere de novo para recalcular.', 3200);
    const S = amostrasDe(tr.id), A = analisar(m); CT.S = S; CT.T = S.T; CT.t = 0; CT.tr = tr; CT.centro = { x: A.cx, y: 2, z: A.cz }; CT.vel = 1;
    if (!iniciarControle('voo')) return false; if (gravar_) iniciarGravacao('tour_semente_' + tr.seed); try { eng() && eng().setFov(70); } catch (e) { /* ignora */ }
    toast('🛸 Tour (semente ' + tr.seed + ', ' + Math.round(S.T) + ' s) — Esc para, Espaço pausa.', 2600); return true;
  }
  function tocarFilme(gravar_, opc) {
    const m = mapa(); const F = normalizarFilme((cfgDe(m).filme) || null); if (!F || !(F.tomadas || []).length) { toast('O filme não tem tomadas. Use "Gerar filme do trajeto" ou "+ Tomada".'); return false; }
    CT.filme = F; CT.T = duracao(F); CT.t = CT._tCursor || 0; if (gravar_) CT.t = 0; CT.vel = 1; CT._iTom = undefined; CT._A = null;
    CT.ate = null; if (opc && opc.de != null) CT.t = Math.max(0, +opc.de); if (opc && opc.ate != null) CT.ate = +opc.ate;   /* [309ª] tocar só uma cena */
    if (CT.t >= (CT.ate != null ? CT.ate : CT.T) - 0.05) CT.t = opc && opc.de != null ? +opc.de : 0;
    if (!iniciarControle('filme')) return false; if (gravar_) iniciarGravacao((F.nome || 'filme')); return true;
  }

  /** Filme automático a partir do trajeto: tomadas cortadas onde o tipo de trecho muda (abertura, vãos, porta, interior, escada, final). */
  function filmeDoTrajeto(m, tr) {
    tr = tr || trajetoAtual(m) || gerarEGuardar(m); const S = amostrasDe(tr.id); if (!S) return null; const A = analisar(m), grupo = (k) => (/int|sala/.test(k) ? 'interior' : k === 'escada' ? 'escada' : k === 'porta' ? 'porta' : k === 'abertura' ? 'abertura' : k === 'final' ? 'final' : 'exterior');
    const cortes = []; let g0 = grupo(S.s[0].k), t0 = 0; S.s.forEach((p) => { const g = grupo(p.k); if (g !== g0 && p.t - t0 > 2.5) { cortes.push({ g: g0, t0, t1: p.t }); g0 = g; t0 = p.t; } }); cortes.push({ g: g0, t0, t1: S.T });
    const nomes = { abertura: 'Panorama', exterior: 'Entre as construções', porta: 'Entrando', interior: 'Por dentro', escada: 'Rasante na escada', final: 'Final' }, tks = [];
    tks.push(Object.assign(novaTomada('grua'), { nome: 'Abertura', dur: 6, trans: 'fade', transDur: 1.4, texto: (m.nome || 'O mapa'), sub: 'tour — semente ' + tr.seed, textoPos: 'centro', alvo: { x: A.cx, y: 2, z: A.cz }, raio: Math.max(15, A.raio * 0.7), y0: Math.max(10, A.maxTopo * 0.6), y1: Math.max(24, A.maxTopo + 14), a0: Math.random() * TAU, da: 0.7 }));
    const cortes2 = []; cortes.forEach((c) => { const n = Math.max(1, Math.ceil((c.t1 - c.t0) / 20)); for (let q = 0; q < n; q++) cortes2.push({ g: c.g, t0: lerp(c.t0, c.t1, q / n), t1: lerp(c.t0, c.t1, (q + 1) / n), parte: n > 1 ? q + 1 : 0 }); }); cortes.length = 0; cortes2.forEach((c) => cortes.push(c));   /* trechos longos viram tomadas de até 20 s (cortes secos) */
    cortes.forEach((c, i) => { const dur = Math.max(1.5, c.t1 - c.t0); tks.push(Object.assign(novaTomada('trajeto'), { nome: (nomes[c.g] || 'Trecho') + (c.parte ? ' ' + c.parte : ''), trajetoId: tr.id, s0: c.t0 / S.T, s1: c.t1 / S.T, dur: +dur.toFixed(2), easing: 'linear', trans: i === 0 ? 'fusao' : c.parte > 1 ? 'corte' : c.g === 'interior' || c.g === 'escada' ? 'fusao' : 'corte', transDur: 0.7, fov: c.g === 'interior' || c.g === 'escada' ? 74 : 62, tremor: c.g === 'escada' ? 0.4 : 0, texto: c.g === 'escada' ? '' : '', sub: '' })); });
    tks.push(Object.assign(novaTomada('orbita'), { nome: 'Encerramento', dur: 7, trans: 'fusao', transDur: 1.2, alvo: { x: A.cx, y: 2, z: A.cz }, raio: Math.max(18, A.raio * 0.8), altura: Math.max(16, A.maxTopo + 10), a0: Math.random() * TAU, giro: 1.1, texto: 'Fim', sub: '', textoPos: 'centro' }));
    const F = { nome: (m.nome || 'filme') + ' — semente ' + tr.seed, aspecto: '2.39', tomadas: tks, fadeFinal: true };
    gravarCfg(m, { filme: F }); return F;
  }

  // ═════════════════════════════════════ 3D/2D: prévia do trajeto ═════════════════════════════════════
  function desenharPrevia() {
    setTimeout(legenda3D, 0);   /* [311ª] */
    const E = eng(), m = mapa(); if (CT.linha3D && CT.linha3D.parent) CT.linha3D.parent.remove(CT.linha3D); CT.linha3D = null; if (!E || !m || !CT.previa) return; const tr = trajetoAtual(m); if (!tr) return; const S = amostrasDe(tr.id), T = E.THREE || window.THREE; if (!S || !T) return;
    const pos = [], cor = []; S.s.forEach((p) => { pos.push(p.x, p.y, p.z); const cc = new T.Color(corK(p.k)); cor.push(cc.r, cc.g, cc.b);   /* [311ª] cores de K_INFO (legenda) */ });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(cor, 3));
    CT.linha3D = new T.Line(g, new T.LineBasicMaterial({ vertexColors: true, depthTest: false, transparent: true, opacity: 0.9 })); CT.linha3D.renderOrder = 999; E.scene.add(CT.linha3D);
  }
  (window.Desenho2DExtra = window.Desenho2DExtra || []).push((ctx, R) => {
    const m0 = R.mapData || mapa();
    if (CT.trilhoFilme && CT._amFilme && CT._amFilme.length > 1) { const A = CT._amFilme; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.lineWidth = 2; ctx.setLineDash([5, 3]); for (let i = 1; i < A.length; i++) { if (A[i].corte) continue; const a = R.worldToScreen(A[i - 1].x, A[i - 1].z), b = R.worldToScreen(A[i].x, A[i].z); ctx.strokeStyle = A[i].cor; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); } ctx.restore(); }   /* [310ª] trilho da câmera do filme */
    if (!CT.previa) return; const m = m0; if (!m || !m.cinema) return; const tr = trajetoAtual(m); if (!tr) return; const S = amostrasDe(tr.id); if (!S) return;
    /* [312ª] a legenda das cores agora é desenhada por cima das réguas (Desenho2DTopo, logo abaixo) */
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.lineWidth = 2.5; let ant = null;
    S.s.forEach((p, i) => { if (i % 2) return; const q = R.worldToScreen(p.x, p.z); if (ant) { ctx.strokeStyle = corK(p.k); ctx.beginPath(); ctx.moveTo(ant.x, ant.y); ctx.lineTo(q.x, q.y); ctx.stroke(); } ant = q; });
    if (CT.pose) { const q = R.worldToScreen(CT.pose.x, CT.pose.z); ctx.fillStyle = '#ef4444'; ctx.beginPath(); ctx.arc(q.x, q.y, 6, 0, TAU); ctx.fill(); }
    ctx.restore();
  });

  /* [312ª] pedido verbatim: "A legenda de cores do tour deve ficar mais a frente. Atualmente, acaba ficando atrás da régua lateral
     esquerda." — desenhada DEPOIS das réguas (gancho Desenho2DTopo do mapview) e posta logo à direita/abaixo delas (a régua tem 22 px de
     tela fixos; com o zoom do navegador abaixo de 100 % a legenda, que era medida em px × devicePixelRatio, caía embaixo dela). */
  /* [312ª] pedido verbatim: "No mapa 2D, deve ser possível ativar/desativar a exibição do trajeto do modo Diretor." — dois botões no canto do
     mapa 2D (logo depois das réguas): 🛤️ trilho do tour e 〰️ trajeto do filme do Diretor (por onde a câmera passa em todas as tomadas).
     Só aparecem num mapa que tem tour/filme; o estado fica gravado no mapa (os mesmos do painel do Tour e do Diretor). */
  function botoes2D(R, regua) {
    try {
      const cv = R && R.canvas, pai = cv && cv.parentElement; if (!pai) return; const m = R.mapData || mapa(); const c = m && m.cinema;
      let b = pai.querySelector(':scope > .cin2dBotoes');
      const tem = !!(c && ((c.trajetos && c.trajetos.length) || (c.filme && c.filme.tomadas && c.filme.tomadas.length)));
      if (!tem) { if (b) b.remove(); return; }
      if (!b) {
        cssCinema(); if (getComputedStyle(pai).position === 'static') pai.style.position = 'relative';
        b = document.createElement('div'); b.className = 'cin2dBotoes'; pai.appendChild(b);
        b.innerHTML = '<button type="button" data-c2="tour" title="Mostrar/esconder o trilho do tour (trajeto atual) no mapa 2D">🛤️ Tour</button><button type="button" data-c2="filme" title="Mostrar/esconder o trajeto do filme do Diretor (por onde a câmera passa em todas as tomadas, na cor de cada tipo de tomada)">〰️ Diretor</button>';
        ['pointerdown', 'mousedown', 'wheel', 'dblclick'].forEach((n) => b.addEventListener(n, (e) => e.stopPropagation()));
        b.addEventListener('click', (e) => { e.stopPropagation(); const k = e.target.closest('[data-c2]'); if (!k) return; if (k.dataset.c2 === 'tour') definirTrilho(!CT.previa); else definirTrilhoFilme(!CT.trilhoFilme); atualizar(); redesenhar2D(); });
      }
      const atualizar = () => { const t = b.querySelector('[data-c2="tour"]'), f = b.querySelector('[data-c2="filme"]'); t.classList.toggle('on', !!CT.previa); f.classList.toggle('on', !!CT.trilhoFilme); t.disabled = !(c.trajetos && c.trajetos.length); f.disabled = !(c.filme && c.filme.tomadas && c.filme.tomadas.length); };
      atualizar(); const css = (regua || 0) / (window.devicePixelRatio || 1); b.style.left = (css + 8) + 'px'; b.style.top = (css + 6) + 'px';
      if (CT.trilhoFilme && !CT._amFilme && !CT._calcFilme2D) { CT._calcFilme2D = true; setTimeout(() => { CT._calcFilme2D = false; if (CT.trilhoFilme && !CT._amFilme) desenharTrilhoFilme(); }, 0); }
    } catch (e) { /* ignora */ }
  }
  (window.Desenho2DTopo = window.Desenho2DTopo || []).push((ctx, R, opts) => {
    if (!R._cin2dRestaurado) { R._cin2dRestaurado = true; setTimeout(() => { try { restaurarTrilhos(); } catch (e) { /* ignora */ } }, 0); }   /* liga como ficou gravado no mapa */
    botoes2D(R, (opts && opts.regua) || 0);
    if (!CT.previa && !(CT.trilhoFilme && CT._amFilme && CT._amFilme.length > 1)) return;
    const m = R.mapData || mapa(); if (!m || !m.cinema) return;
    const linhas = [];
    if (CT.previa) { const tr = trajetoAtual(m), S = tr && amostrasDe(tr.id); if (S) { [...new Set(S.s.map((p) => (p.k === 'sala' ? 'int' : p.k)))].filter((k) => K_INFO[k]).forEach((k) => linhas.push([K_INFO[k].cor, K_INFO[k].nome + ' (' + String(K_INFO[k].vel).replace('.', ',') + ' m/s)', false])); } }
    if (CT.trilhoFilme && CT._amFilme && CT._amFilme.length > 1) { const vistos = new Map(); CT._amFilme.forEach((a) => { if (a.tipo && !vistos.has(a.tipo)) vistos.set(a.tipo, a.cor); }); if (!vistos.size) vistos.set('filme', '#f59e0b'); linhas.push(['', '〰️ Trilho da câmera do filme (tracejado)', true]); vistos.forEach((cor, tipo) => linhas.push([cor, (TIPOS_TOMADA[tipo] || tipo).replace(/^\S+ /, ''), true])); }
    if (!linhas.length) return;
    const sc = Math.max(1, window.devicePixelRatio || 1), dpr = window.devicePixelRatio || 1, base = (opts && opts.regua) || 0, x0 = base + 12 * sc, lh = 16 * sc; let y = base + 46 * dpr;   /* abaixo dos botões 🛤️/〰️ */
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    const temTour = linhas.some((l) => !l[2]); const nTit = (temTour ? 1 : 0);
    ctx.textAlign = 'left'; ctx.font = Math.round(11 * sc) + 'px system-ui'; const larg = Math.max(220 * sc, ...linhas.map((l) => ctx.measureText(l[1]).width + 34 * sc));
    ctx.fillStyle = 'rgba(15,23,42,.88)'; ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.lineWidth = 1;
    ctx.fillRect(x0 - 6 * sc, y - 6 * sc, larg, (linhas.length + nTit) * lh + 10 * sc); ctx.strokeRect(x0 - 6 * sc, y - 6 * sc, larg, (linhas.length + nTit) * lh + 10 * sc);
    ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.setLineDash([]); ctx.globalAlpha = 1;
    if (temTour) { ctx.font = 'bold ' + Math.round(11 * sc) + 'px system-ui'; ctx.fillStyle = '#fff'; ctx.fillText('🛤️ Trilho do tour — cores', x0, y); y += lh; }
    linhas.forEach(([cor, txt, filme]) => {
      ctx.font = (cor ? '' : 'bold ') + Math.round(11 * sc) + 'px system-ui';
      if (cor) { ctx.fillStyle = cor; if (filme) { ctx.fillRect(x0, y + 4 * sc, 5 * sc, 4 * sc); ctx.fillRect(x0 + 8 * sc, y + 4 * sc, 6 * sc, 4 * sc); } else ctx.fillRect(x0, y + 3 * sc, 14 * sc, 6 * sc); ctx.fillStyle = '#e5e7eb'; ctx.fillText(txt, x0 + 20 * sc, y); }
      else { ctx.fillStyle = '#fff'; ctx.fillText(txt, x0, y); }
      y += lh;
    });
    ctx.restore();
  });

  // ═════════════════════════════════════ UI: painel do tour ═════════════════════════════════════
  function cssCinema() {
    if (document.getElementById('cinemaCss')) return; const s = document.createElement('style'); s.id = 'cinemaCss';
    s.textContent = 'body.cinemaAtivo .crosshair,body.cinemaAtivo #v3d-compass-ring,body.cinemaAtivo .v3d-compass-ring,body.cinemaAtivo #v3d-lockstate,body.cinemaAtivo #v3d-hotbar,body.cinemaAtivo #v3d-mode,body.cinemaAtivo #v3d-mira,body.cinemaAtivo #v3d-joystick,body.cinemaAtivo #v3d-jumpbtn,body.cinemaAtivo #v3d-mascote,body.cinemaAtivo .hud3d-dica,body.cinemaAtivo .hud3d-lista,body.cinemaAtivo .v3d-lockstate{opacity:0!important;pointer-events:none!important}'
      + '.cinJan{position:fixed;z-index:10050;background:var(--panel-bg,#1f2430);color:var(--text,#e5e7eb);border:1px solid var(--border,#3a4250);border-radius:10px;box-shadow:0 12px 40px rgba(0,0,0,.45);font:13px system-ui,sans-serif}'
      + '.cinJan button{font:inherit;padding:4px 8px;border-radius:6px;border:1px solid rgba(127,127,127,.45);background:rgba(127,127,127,.15);color:inherit;cursor:pointer}.cinJan button.pri{background:#2563eb;border-color:#2563eb;color:#fff}.cinJan button.rec{background:#dc2626;border-color:#dc2626;color:#fff}.cinJan input,.cinJan select{font:inherit;padding:2px 4px}'
      + '.cinTl{left:8px;right:8px;bottom:8px;height:250px;display:flex;flex-direction:column}.cinTl .bar{display:flex;gap:4px;align-items:center;flex-wrap:wrap;padding:6px 8px;border-bottom:1px solid rgba(127,127,127,.3)}.cinTl .corpo{flex:1;display:flex;min-height:0}.cinTl .trilhas{flex:1;position:relative;overflow-x:auto;overflow-y:hidden}.cinTl .insp{width:300px;overflow:auto;border-left:1px solid rgba(127,127,127,.3);padding:6px 8px}.cinTl .regua{height:20px;position:relative;font-size:10px;opacity:.7}.cinTl .trilha{height:54px;position:relative;margin-top:4px;background:rgba(127,127,127,.08)}.cinTl .clip{position:absolute;top:4px;height:46px;border-radius:6px;padding:3px 6px;box-sizing:border-box;overflow:hidden;cursor:grab;color:#fff;font-size:11px;border:2px solid transparent}.cinTl .clip.sel{border-color:#facc15}.cinTl .clip .tr{position:absolute;left:0;top:0;bottom:0;background:linear-gradient(90deg,rgba(0,0,0,.45),transparent)}.cinTl .cursor{position:absolute;top:0;bottom:0;width:2px;background:#ef4444;pointer-events:none}.cinTl .tit{height:22px;position:relative;margin-top:4px}.cinTl .tit div{position:absolute;top:0;height:20px;border-radius:4px;background:#f59e0b;color:#111;font-size:10px;padding:2px 4px;overflow:hidden;white-space:nowrap}.cinTl label{display:block;margin:3px 0}.cinTl .bar select,.cinTl .bar input{width:auto!important;flex:none;max-width:170px}.cinTl .bar button{flex:none}.cinTl .insp input,.cinTl .insp select{width:100%;box-sizing:border-box}'
      + '.cinLeg{display:flex;flex-direction:column;gap:2px;margin:3px 0}.cinLeg div{display:flex;align-items:center;gap:6px;font-size:12px}.cinLeg i{display:inline-block;width:18px;height:6px;border-radius:3px;flex:none}.cinLeg small{opacity:.7}'
      + '.cin2dBotoes{position:absolute;z-index:6;display:flex;gap:4px;pointer-events:auto}.cin2dBotoes button{font:12px system-ui,sans-serif;padding:3px 8px;border-radius:14px;border:1px solid rgba(255,255,255,.25);background:rgba(15,23,42,.82);color:#cbd5e1;cursor:pointer}.cin2dBotoes button.on{background:#2563eb;border-color:#60a5fa;color:#fff}.cin2dBotoes button:disabled{opacity:.4;cursor:default}'
      + '.cinLegenda3D{position:absolute;left:10px;bottom:56px;z-index:56;background:rgba(15,23,42,.84);color:#e5e7eb;border:1px solid rgba(255,255,255,.15);border-radius:8px;padding:6px 9px;font:12px system-ui,sans-serif;max-width:300px;pointer-events:auto}.cinLegenda3D b{font-size:12px}';   /* [311ª] legenda das cores */
    document.head.appendChild(s);
  }
  /* [311ª] arraste das janelas do tour/Diretor: js/reproducao-3d.js (JanelaArrastavel) — segue o cursor desde o primeiro pixel, sem pular */
  function arrastavel(j, cab) { if (window.JanelaArrastavel) JanelaArrastavel.ligar(j, cab); ['pointerdown', 'mousedown', 'wheel', 'keydown', 'keyup', 'click'].forEach((ev) => j.addEventListener(ev, (e) => e.stopPropagation())); }
  let _jan = null;
  function htmlPainel(m) {
    const c = cfgDe(m), tr = trajetoAtual(m), chk = (k, t, tit) => '<label title="' + esc(tit || '') + '" style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-mk="' + k + '"' + (c.modo[k] ? ' checked' : '') + '> ' + t + '</label>';
    return '<div style="display:grid;grid-template-columns:1fr 1fr;gap:3px 10px">' + chk('exterior', '🌆 Por fora') + chk('entre', '🏢 Entre as construções', 'Voa nos vãos entre os prédios, em alturas variadas — não só por cima') + chk('interior', '🚪 Interiores (salas)', 'Entra por uma porta do térreo e passa pelas salas') + chk('escadas', '🪜 Escadas com rasante') + chk('passarelas', '🌉 Passarelas (por baixo)') + '</div>'
      + '<div style="display:flex;gap:6px;align-items:center;margin:6px 0;flex-wrap:wrap">Semente <input data-seed type="number" value="' + c.seed + '" style="width:90px"><button data-a="dado" title="Outra semente">🎲</button> Velocidade <select data-vel>' + [0.5, 0.75, 1, 1.5, 2].map((v) => '<option value="' + v + '"' + (+c.velocidade === v ? ' selected' : '') + '>' + v + '×</option>').join('') + '</select> Altura máx. <input data-alt type="number" min="10" max="400" value="' + c.alturaMax + '" style="width:60px"> m</div>'
      + '<div style="display:flex;gap:4px;flex-wrap:wrap"><button class="pri" data-a="gerar">⚙️ Gerar trajeto</button><button data-a="voar">🛸 Voar</button><button class="rec" data-a="gravarVoo">⏺ Gravar o tour</button><button data-a="previa">👁 Prévia ' + (CT.previa ? '✓' : '') + '</button><button data-a="diretor">🎬 Diretor</button></div>'
      + '<div style="margin-top:6px;font-size:12px">' + (tr ? '<b>' + esc(tr.nome) + '</b>' + (tr.seed != null ? ' · semente <b>' + tr.seed + '</b>' : ' · ✏️ desenhado') + ' · ' + tr.stats.comprimento + ' m · ' + tr.stats.duracao + ' s · ' + tr.stats.vaos + ' vão(s) entre construções · ' + tr.stats.rasantes + ' rasante(s) · ' + tr.stats.portas + ' porta(s) · ' + tr.stats.comodos + ' sala(s) · ' + tr.stats.escadas + ' escada(s) · ' + tr.stats.passarelas + ' passarela(s) · ' + (tr.stats.riscos ? '<span style="color:#f59e0b">⚠️ ' + tr.stats.riscos + ' ponto(s) de risco</span>' : '✅ sem colisão prevista') + (tr.sig && tr.sig !== assinaturaCena(m) ? '<br><span style="color:#f59e0b">O cenário mudou depois deste trajeto — gere de novo.</span>' : '') : 'Nenhum trajeto ainda — clique em "Gerar trajeto".') + '</div>'
      + (c.trajetos.length > 1 ? '<div style="margin-top:4px;font-size:12px">Trajetos guardados: ' + c.trajetos.map((t) => '<a href="#" data-tr="' + esc(t.id) + '" title="' + esc(t.nome || '') + '" style="color:' + (t.id === (tr && tr.id) ? '#facc15' : '#93c5fd') + '">' + (t.seed != null ? t.seed : '✏️ ' + esc(String(t.nome || 'desenhado').replace(/^Trajeto desenhado\s*[—-]?\s*/, '').slice(0, 22) || 'desenhado')) + '</a>').join(' · ') + '</div>' : '')
      + '<div style="font-size:11px;opacity:.7;margin-top:6px;line-height:1.4">A mesma semente com o mesmo cenário gera o mesmo trajeto. Durante o voo: Esc para, Espaço pausa. A configuração fica gravada neste mapa.</div>'
      + (tr ? '<div style="margin-top:6px"><b style="font-size:12px">Cores do trajeto (tipo do trecho → velocidade, parte do tempo):</b>' + legendaTrajeto(tr, false) + '</div><div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:6px"><button data-a="edit2d" title="Edita os pontos deste trajeto no Mapa 2D (arrastar, inserir, apagar, altura, tipo do trecho)">✏️ Editar no 2D</button><button data-a="edit3d" title="Edita os pontos no 3D: esferas nos pontos, trazer o ponto até a câmera, inserir na câmera">✏️ Editar no 3D</button><button data-a="desenhar2d" title="Desenha um trajeto novo no Mapa 2D, clicando os pontos">🖊️ Desenhar novo no 2D</button></div>' : '<div style="margin-top:6px"><button data-a="desenhar2d">🖊️ Desenhar um trajeto no 2D</button></div>');   /* [311ª] legenda e edição */
  }
  function abrirPainel() {
    const m = mapa(); if (!m) { toast('Abra um mapa.'); return; } cssCinema(); if (_jan) _jan.remove(); restaurarTrilhos();   /* [310ª] */
    const j = _jan = document.createElement('div'); j.className = 'cinJan'; j.style.cssText += ';right:16px;top:90px;width:min(470px,94vw);padding:10px 12px;max-height:80vh;overflow:auto';
    j.innerHTML = '<div data-cab style="display:flex;align-items:center;gap:6px;cursor:move;margin-bottom:6px"><b>🛸 Tour pelo mapa</b><span style="flex:1"></span><button data-a="x">✕</button></div><div data-corpo>' + htmlPainel(m) + '</div>';
    document.body.appendChild(j); arrastavel(j, j.querySelector('[data-cab]')); try { window.Reproducao3D && Reproducao3D.registrarJanela('tour', j); } catch (e) { /* ignora */ }   /* [311ª] */
    const re = () => { const mm = mapa(); if (mm) j.querySelector('[data-corpo]').innerHTML = htmlPainel(mm); };
    j.addEventListener('change', (e) => { const t = e.target, mm = mapa(); if (!mm) return; if (t.dataset.mk) gravarCfg(mm, { modo: Object.assign(cfgDe(mm).modo, { [t.dataset.mk]: t.checked }) }); if (t.dataset.seed != null) gravarCfg(mm, { seed: (+t.value) >>> 0 }); if (t.dataset.vel != null) { gravarCfg(mm, { velocidade: +t.value }); _amostras.clear(); } if (t.dataset.alt != null) gravarCfg(mm, { alturaMax: cl(+t.value || 60, 10, 400) }); });
    j.addEventListener('click', (e) => {
      const b = e.target.closest('[data-a],[data-tr]'); if (!b) return; e.preventDefault(); const mm = mapa(); if (!mm) return;
      if (b.dataset.tr) { gravarCfg(mm, { atual: b.dataset.tr }); desenharPrevia(); re(); return; }
      const a = b.dataset.a; if (a === 'x') { j.remove(); _jan = null; return; }
      if (a === 'dado') { gravarCfg(mm, { seed: Math.floor(Math.random() * 1e6) }); re(); }
      if (a === 'gerar') { const t0 = performance.now(), tr = gerarEGuardar(mm); toast('⚙️ Trajeto gerado em ' + Math.round(performance.now() - t0) + ' ms — semente ' + tr.seed + ', ' + tr.stats.duracao + ' s.', 2600); re(); }
      if (a === 'voar') voar(); if (a === 'gravarVoo') voar(null, true);
      if (a === 'previa') { definirTrilho(!CT.previa); re(); }   /* [310ª] fica gravado no mapa */
      if (a === 'diretor') abrirDiretor();
      if (a === 'edit2d' || a === 'edit3d') { const t = trajetoAtual(mm); if (t) editarTrajeto(t.id, a === 'edit2d' ? '2d' : '3d'); }   /* [311ª] */
      if (a === 'desenhar2d') novoTrajetoDesenhado();
    });
  }
  const atualizarUIs = () => { if (_jan && _jan.isConnected) { const mm = mapa(); if (mm) _jan.querySelector('[data-corpo]').innerHTML = htmlPainel(mm); } try { if (window.CinemaDiretor && CinemaDiretor.aberto && CinemaDiretor.aberto()) CinemaDiretor.render(); } catch (e) { /* ignora */ } };

  // ═════════════════════════════════════ Diretor ═════════════════════════════════════
  /* [309ª] a janela do Diretor (linha do tempo com trilhas, cenas, miniaturas dos quadros e o cursor só na régua) foi para
     js/cinema-diretor-timeline.js e a renderização do filme em alta qualidade para js/cinema-render-video.js. Aqui ficam o filme e a prévia. */
  function filmeAtual() { const m = mapa(); if (!m) return null; let F = cfgDe(m).filme; if (!F) { F = { nome: (m.nome || 'filme'), aspecto: '16:9', tomadas: [], fadeFinal: true }; gravarCfg(m, { filme: normalizarFilme(F) }); } return normalizarFilme(cfgDe(m).filme); }
  function salvarFilme(F) { const m = mapa(); normalizarFilme(F); gravarCfg(m, { filme: F }); if (CT.trilhoFilme) { clearTimeout(CT._tTrilho); CT._tTrilho = setTimeout(desenharTrilhoFilme, 120); } if (CT.filme && CT.modo === 'filme') { CT.filme = normalizarFilme(cfgDe(m).filme); CT.T = duracao(CT.filme); } }
  function abrirDiretor() { if (window.CinemaDiretor && CinemaDiretor.abrir) return CinemaDiretor.abrir(); toast('O Diretor não carregou (js/cinema-diretor-timeline.js).'); return null; }
  /** Pôr o cursor num instante = ver a pose daquele instante (a câmera vai para lá, sem tocar). */
  function previaCursor() { const F = filmeAtual(); if (!F) return; try { if (window.AnimFilme) AnimFilme.aplicar(F, CT._tCursor || 0); } catch (e) { /* ignora */ }   /* [311ª] */ const p = poseFilme(F, CT._tCursor || 0); if (p && V3() && V3()._camera) { const c = V3()._camera; Object.assign(c, { x: p.x, y: p.y, z: p.z, yaw: p.yaw, pitch: p.pitch, roll: p.roll || 0 }); if (V3()._vel) V3()._vel.y = 0; V3()._gravityEnabled = false; try { eng() && eng().setFov(p.fov || 60); } catch (e) { /* ignora */ } sobreposicao(p.over); } }

  // ═════════════════════════════════════ instalação (botão no cabeçalho do 3D) ═════════════════════════════════════
  function instalar() {
    const V = V3(); if (!V) return false; instalarGancho();
    if (!V._cinemaPatch) {
      V._cinemaPatch = true;
      if (Array.isArray(V._FERRAMENTAS_CABECALHO) && !V._FERRAMENTAS_CABECALHO.includes('v3d-cinema')) V._FERRAMENTAS_CABECALHO = V._FERRAMENTAS_CABECALHO.concat('v3d-cinema');
      const mount = V.mount; V.mount = async function () { const r = await mount.apply(this, arguments); try { const bar = this._v3dTopbar || this._container, ref = (bar && (bar.querySelector('#v3d-imprensa') || bar.querySelector('#v3d-mundo-proc') || bar.querySelector('#v3d-assar'))) || document.getElementById('v3d-mundo-proc'); if (ref && !document.getElementById('v3d-cinema')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn sm v3d-btn-ferr'; b.id = 'v3d-cinema'; b.title = 'Tour pelo mapa (espaçonave) e modo Diretor (tomadas, linha do tempo, gravação)'; b.textContent = '🎬 Tour'; ref.insertAdjacentElement('afterend', b); } } catch (e) { /* ignora */ } return r; };
      const um = V.unmount; if (typeof um === 'function') V.unmount = function () { try { pararControle(); if (CT.linha3D && CT.linha3D.parent) CT.linha3D.parent.remove(CT.linha3D); CT.linha3D = null; if (CT.linhaFilme3D && CT.linhaFilme3D.parent) CT.linhaFilme3D.parent.remove(CT.linhaFilme3D); CT.linhaFilme3D = null;   /* [310ª] */ } catch (e) { /* ignora */ } return um.apply(this, arguments); };
      document.addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('#v3d-cinema'); if (!b) return; e.stopPropagation(); abrirPainel(); }, true);
    }
    return true;
  }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 400); setTimeout(() => clearInterval(t), 20000); }
  document.addEventListener('DOMContentLoaded', instalar);

  window.CinemaTour = { CT, cfgDe, gravarCfg, analisar, gerar, gerarEGuardar, amostrar, poseEm, voar, tocarFilme, filmeDoTrajeto, abrirPainel, abrirDiretor, pararControle, iniciarGravacao, pararGravacao, assinaturaCena, poseFilme, duracao, novaTomada, TIPOS_TOMADA, TRANS, TRANS_SAIDA, desenharPrevia, trajetoAtual,
    /* [309ª] para o Diretor (linha do tempo) e a renderização */ normalizarFilme,
    /* [310ª] lista de trajetos e trilhos */ novoTrajetoAleatorio, usarTrajeto, mudarTrajeto, excluirTrajeto, definirTrilho, definirTrilhoFilme, desenharTrilhoFilme, restaurarTrilhos,
    /* [311ª] */ K_INFO, legendaTrajeto, legenda3D, editarTrajeto, novoTrajetoDesenhado, statsDe, amostrasFilme, MAX_TRAJETOS, tempos, ativaEm, poseTomada, poseCam, filmeAtual, salvarFilme, previaCursor, sobreposicao, desenharOver, capturarQuadro, iniciarControle, atualizarPose, cssCinema, arrastavel, mapa, eng, CORES_T, ehCamera, novoId };
})();
