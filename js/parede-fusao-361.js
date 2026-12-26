/* js/parede-fusao-361.js — [361ª, lote C] FUSÃO E DESFUSÃO DE PAREDES (2D e 3D), COM DESCRIÇÃO, GHOST, OPÇÕES E ANIMAÇÃO (window.ParedeFusao361)
 *
 * Pedido (verbatim, resumido): "há 3 paredes uma do lado da outra [...]. A parede da meio tem a Altura um pouco menor, de modo que [...] parece ser
 * uma única parede com uma abertura mais em cima. Deve ser possível transformá-las em uma única parede preservando as suas formas e posições
 * relativas [...]. Outra situação [...] uma abertura em baixo e outra abertura em cima. Outra situação, 2 paredes uma em cima da outra, sendo que a
 * parede de cima tem um comprimento menor e ambas estão alinhadas no lado direito. Ao uni-las, fica uma única parede com uma abertura na
 * extremidade esquerda. [...] Avalie o caminho inverso e torne-o possível também. [...] Não é um grupo de 3 paredes que estão juntas nem unidas
 * pelos vértices, mas sim uma única parede mesmo. Ao selecioná-las, um botão para isso deve ter. Deve haver uma pequena descrição sobre o que irá
 * acontecer e um ghost com linhas guia para isso. Se forem coplanares (mesma inclinação) devem se tornar uma única parede. Se tiverem inclinações
 * diferentes, devem ser unidas com os vértices. Se houver algum afastamento entre uma e outra deve ter duas opções: estender até que se unam ou
 * colocar uma outra parede. Já deve ficar marcada as opções para isso. Deve haver a sistemática no 2D e no 3D. Deve haver uma animação em uma
 * janela à parte mostrando o que irá acontecer: fusão/desfusão, surgimento de uma nova parede, indicações que 3 se tornaram 1."
 *
 * A LÓGICA (a "sistemática bem definida")
 *  • COPLANARES = mesma direção (até 0,5°) e o mesmo eixo (até 1 cm de distância entre as linhas). Cada grupo coplanar vira UMA parede: o retângulo
 *    que envolve todas (do menor ao maior "ao longo" e da base mais baixa ao topo mais alto) MENOS o que nenhuma delas cobre — esse resto vira
 *    aberturas da parede (as 🕳️ da 359ª). A conta é feita numa grade com todas as bordas (pontas, bases, topos e as aberturas que já existiam);
 *    as células vazias se juntam em retângulos (primeiro na horizontal, depois na vertical). Exemplos do pedido: 3 lado a lado com a do meio
 *    mais baixa → 1 parede + 1 abertura em cima; a do meio elevada e mais baixa → 1 parede + abertura em cima + abertura embaixo; 2 empilhadas com
 *    a de cima mais curta e alinhada à direita → 1 parede + abertura no canto de cima à esquerda.
 *  • AFASTAMENTO no mesmo eixo (uma faixa vertical inteira sem parede): "↔ Estender" (a parede fundida cobre o vão — opção marcada) ou "＋ Nova
 *    parede" (uma parede nova preenche o vão e as partes ficam unidas pelos vértices, sem fundir através do vão).
 *  • INCLINAÇÕES DIFERENTES (direções diferentes): não se fundem — são UNIDAS pelos vértices (a união gravada da 326ª/360ª). Pontas a até 1 mm:
 *    une. Afastadas (até 3 m): "↔ Estender" leva as duas pontas ao cruzamento dos eixos e une (marcada) ou "＋ Nova parede" cria uma parede entre
 *    as pontas e a une às duas.
 *  • A parede fundida fica com o id, o nome e as propriedades da maior; as portas e janelas presas às outras passam para ela no mesmo lugar.
 *  • DESFUSÃO (o caminho inverso): uma parede com aberturas vira várias paredes sem aberturas, com o mesmo visual — "▥ Em colunas" (faixas
 *    verticais entre as bordas das aberturas; colunas vizinhas iguais se juntam — volta às 3 paredes do 1º exemplo) ou "▤ Em faixas" (faixas
 *    horizontais — volta às 2 empilhadas do 3º exemplo).
 *  • Só paredes de topo reto e base reta entram (as de topo inclinado/paralelogramo: aviso). Tudo com Ctrl+Z (um passo).
 *  • Janela "⧉ Fundir paredes"/"⧈ Desfundir" (botão no cabeçalho da seleção no 2D, na barra 🎯 do 3D e na janela da parede): descrição, opções já
 *    marcadas, ANIMAÇÃO (vista de lado: as peças em cores, deslizam, a nova parede surge em verde, as extensões em amarelo e o "3 → 1") e o
 *    GHOST no mapa (2D: contorno tracejado e cotas; 3D: caixas translúcidas e as aberturas em amarelo) enquanto a janela está aberta.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const MV = () => window.MapView, V3 = () => window.View3D, E3 = () => window.Edicao3DSelecao329;
  const num = (v, d) => (v != null && v !== '' && Number.isFinite(+v) ? +v : d);
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const toast = (m, t, d) => { try { Utils.toast(m, { type: t || 'ok', duration: d || 3600 }); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const uid = (p) => (window.Utils && Utils.uid ? Utils.uid(p) : p + '_' + Math.random().toString(36).slice(2, 9));
  const vg = (v) => String(+(+v).toFixed(3)).replace('.', ',');
  const EPS = 1e-6;
  const inclinada = (w) => !!(w.perfil375 || w.faces375 || +w.inclinacao367) || (w.alturaFim359 != null && w.alturaFim359 !== '' && Math.abs(+w.alturaFim359 - num(w.height, 2.6)) > 1e-4) || Math.abs(num(w.baseIni360, 0)) > 1e-4 || Math.abs(num(w.baseFim360, 0)) > 1e-4;

  /* ═════════════ geometria ═════════════ */
  function eixoDe(w) { const L = Math.hypot(w.x2 - w.x1, w.y2 - w.y1) || 1; return { L, ux: (w.x2 - w.x1) / L, uy: (w.y2 - w.y1) / L }; }
  const yBase = (map, w) => (w.piso || 0) * ((map && map.alturaPiso) || 2.8) + num(w.elevacaoBase, 0);
  /** grupos coplanares */
  function grupos(ws) {
    const G = [];
    ws.forEach((w) => {
      const e = eixoDe(w); let g = G.find((q) => { const c = q.ux * e.uy - q.uy * e.ux, dist = Math.abs((w.x1 - q.ox) * -q.uy + (w.y1 - q.oy) * q.ux); return Math.abs(c) < Math.sin(0.5 * Math.PI / 180) && dist < 0.01; });
      if (!g) { g = { ux: e.ux, uy: e.uy, ox: w.x1, oy: w.y1, walls: [] }; G.push(g); }
      g.walls.push(w);
    });
    return G;
  }
  const tDe = (g, x, y) => (x - g.ox) * g.ux + (y - g.oy) * g.uy;
  /** retângulos (no plano do grupo: t ao longo, y absoluto) cheios de cada parede, com as aberturas */
  function pecas(map, g) {
    return g.walls.map((w) => {
      const t1 = tDe(g, w.x1, w.y1), t2 = tDe(g, w.x2, w.y2), dir = t2 >= t1 ? 1 : -1, yb = yBase(map, w), h = num(w.height, 2.6);
      const ab = (Array.isArray(w.aberturas359) ? w.aberturas359 : []).map((a) => { const tc = t1 + dir * num(a.t, 0), l = num(a.l, 0.2); return { t0: tc - l / 2, t1: tc + l / 2, y0: yb + num(a.y, 0), y1: yb + num(a.y, 0) + num(a.h, 0.2) }; });
      return { w, t0: Math.min(t1, t2), t1: Math.max(t1, t2), y0: yb, y1: yb + h, dir, tIni: t1, ab };
    });
  }
  const uniq = (a) => { const s = a.slice().sort((p, q) => p - q), o = []; s.forEach((v) => { if (!o.length || Math.abs(v - o[o.length - 1]) > 1e-6) o.push(v); }); return o; };
  /** grade de células cobertas */
  function grade(P) {
    const T = uniq(P.flatMap((p) => [p.t0, p.t1].concat(p.ab.flatMap((a) => [a.t0, a.t1])))), Y = uniq(P.flatMap((p) => [p.y0, p.y1].concat(p.ab.flatMap((a) => [a.y0, a.y1]))));
    const C = []; for (let j = 0; j < Y.length - 1; j++) { C.push([]); for (let i = 0; i < T.length - 1; i++) { const tc = (T[i] + T[i + 1]) / 2, yc = (Y[j] + Y[j + 1]) / 2; C[j][i] = P.some((p) => tc > p.t0 && tc < p.t1 && yc > p.y0 && yc < p.y1 && !p.ab.some((a) => tc > a.t0 && tc < a.t1 && yc > a.y0 && yc < a.y1)); } }
    return { T, Y, C };
  }
  /** células vazias → retângulos (runs horizontais, depois iguais na vertical) */
  function retangulos(T, Y, vazio) {
    const runs = []; for (let j = 0; j < Y.length - 1; j++) { let i = 0; while (i < T.length - 1) { if (!vazio(j, i)) { i++; continue; } let k = i; while (k + 1 < T.length - 1 && vazio(j, k + 1)) k++; runs.push({ j, i0: i, i1: k }); i = k + 1; } }
    const out = []; const usado = new Set();
    runs.forEach((r, n) => { if (usado.has(n)) return; usado.add(n); let jf = r.j; for (;;) { const m = runs.findIndex((q, nn) => !usado.has(nn) && q.j === jf + 1 && q.i0 === r.i0 && q.i1 === r.i1); if (m < 0) break; usado.add(m); jf++; } out.push({ t0: T[r.i0], t1: T[r.i1 + 1], y0: Y[r.j], y1: Y[jf + 1] }); });
    return out;
  }

  /* ═════════════ plano (o que vai acontecer) ═════════════ */
  function planejar(map, ws, op) {
    op = Object.assign({ vao: 'estender', junta: 'estender' }, op || {});
    const avisos = [], acoes = [];
    const rasas = ws.filter((w) => !inclinada(w)), incl = ws.filter((w) => inclinada(w));
    if (incl.length) avisos.push(incl.length + ' parede(s) de topo inclinado/paralelogramo ficam de fora (' + incl.map((w) => w.nome || w.id).join(', ') + ').');
    const G = grupos(rasas);
    G.forEach((g) => {
      if (g.walls.length < 2) return;
      const P = pecas(map, g), { T, Y, C } = grade(P), nT = T.length - 1;
      const colVazia = (i) => C.every((row) => !row[i]);
      /* vãos verticais inteiros (entre partes) */
      const vaos = []; for (let i = 1; i < nT - 1; i++) if (colVazia(i)) { let k = i; while (k + 1 < nT - 1 && colVazia(k + 1)) k++; if (!colVazia(i - 1) && !colVazia(k + 1)) vaos.push({ i0: i, i1: k }); i = k; }
      const esp = Math.max(...g.walls.map((w) => num(w.espessura, 0.12))), espMin = Math.min(...g.walls.map((w) => num(w.espessura, 0.12)));
      if (esp - espMin > 0.002) avisos.push('Espessuras diferentes (' + vg(espMin) + ' a ' + vg(esp) + ' m): a parede fundida fica com ' + vg(esp) + ' m.');
      const maior = P.slice().sort((a, b) => (b.t1 - b.t0) * (b.y1 - b.y0) - (a.t1 - a.t0) * (a.y1 - a.y0))[0].w;
      const blocos = []; /* faixas de colunas a fundir (separadas pelos vãos se a opção for "nova parede") */
      if (op.vao === 'parede' && vaos.length) { let ini = 0; vaos.forEach((v) => { blocos.push([ini, v.i0 - 1]); ini = v.i1 + 1; }); blocos.push([ini, nT - 1]); }
      else blocos.push([0, nT - 1]);
      const pecasRes = [];
      blocos.forEach(([a, b], bi) => {
        const yA = Math.min(...P.filter((p) => p.t1 > T[a] + EPS && p.t0 < T[b + 1] - EPS).map((p) => p.y0)), yB = Math.max(...P.filter((p) => p.t1 > T[a] + EPS && p.t0 < T[b + 1] - EPS).map((p) => p.y1));
        const jA = Y.findIndex((v) => Math.abs(v - yA) < 1e-6), jB = Y.findIndex((v) => Math.abs(v - yB) < 1e-6);
        const T2 = T.slice(a, b + 2), Y2 = Y.slice(jA, jB + 1);
        const vaz = (j, i) => { const ii = i + a, jj = j + jA; if (op.vao !== 'parede' && vaos.some((v) => ii >= v.i0 && ii <= v.i1)) return false; return !C[jj][ii]; };
        const abs = retangulos(T2, Y2, vaz);
        pecasRes.push({ t0: T[a], t1: T[b + 1], y0: yA, y1: yB, ab: abs, manterId: bi === 0 ? maior.id : null });
      });
      const novas = op.vao === 'parede' ? vaos.map((v) => { const yA = Math.min(...P.map((p) => p.y0)), yB = Math.max(...P.map((p) => p.y1)); return { t0: T[v.i0], t1: T[v.i1 + 1], y0: yA, y1: yB }; }) : [];
      acoes.push({ tipo: 'fundir', g, P, maior, esp, pecasRes, novas, vaos: vaos.map((v) => ({ t0: T[v.i0], t1: T[v.i1 + 1] })) });
    });
    /* direções diferentes: unir pelos vértices (pares de grupos, pelas pontas mais próximas) */
    const repr = G.map((g) => g.walls);
    for (let a = 0; a < repr.length; a++) for (let b = a + 1; b < repr.length; b++) {
      const ga = G[a], gb = G[b]; if (Math.abs(ga.ux * gb.uy - ga.uy * gb.ux) < Math.sin(0.5 * Math.PI / 180)) continue;   /* paralelas em eixos diferentes: nada */
      let best = null; ga.walls.forEach((wa) => gb.walls.forEach((wb) => [[wa.x1, wa.y1, 0], [wa.x2, wa.y2, 1]].forEach(([xa, ya, ka]) => [[wb.x1, wb.y1, 0], [wb.x2, wb.y2, 1]].forEach(([xb, yb, kb]) => { const d = Math.hypot(xa - xb, ya - yb); if (!best || d < best.d) best = { d, wa, ka, wb, kb, xa, ya, xb, yb }; }))));
      if (!best || best.d > 3) { if (best) avisos.push('"' + (best.wa.nome || 'parede') + '" e "' + (best.wb.nome || 'parede') + '" estão a ' + vg(best.d) + ' m: longe demais para unir.'); continue; }
      if (best.d < 0.001) { acoes.push({ tipo: 'unir', ...best }); continue; }
      if (op.junta === 'parede') acoes.push({ tipo: 'ponte', ...best });
      else {
        const ea = eixoDe(best.wa), eb = eixoDe(best.wb), den = ea.ux * eb.uy - ea.uy * eb.ux, s = ((best.xb - best.xa) * eb.uy - (best.yb - best.ya) * eb.ux) / den, X = best.xa + ea.ux * s, Yv = best.ya + ea.uy * s;
        if (!Number.isFinite(X) || Math.hypot(X - best.xa, Yv - best.ya) > 3 || Math.hypot(X - best.xb, Yv - best.yb) > 3) acoes.push({ tipo: 'ponte', ...best, semCruzamento: true });
        else acoes.push({ tipo: 'estender', ...best, X, Y: Yv });
      }
    }
    const nAntes = ws.length, nDepois = acoes.filter((a) => a.tipo === 'fundir').reduce((s, a) => s - a.g.walls.length + a.pecasRes.length + a.novas.length, nAntes) + acoes.filter((a) => a.tipo === 'ponte').length;
    return { acoes, avisos, nAntes, nDepois, op };
  }
  /** desfusão de uma parede (colunas ou faixas) */
  function planejarDesfusao(map, w, modo) {
    if (inclinada(w)) return { erro: 'Esta parede tem topo inclinado ou base em ladeira — a desfusão vale para paredes de topo e base retos.' };
    const ab = Array.isArray(w.aberturas359) ? w.aberturas359 : []; if (!ab.length) return { erro: 'Esta parede não tem aberturas (🕳️): já é uma peça só.' };
    const L = eixoDe(w).L, H = num(w.height, 2.6), R = ab.map((a) => ({ t0: Math.max(0, num(a.t, 0) - num(a.l, 0.2) / 2), t1: Math.min(L, num(a.t, 0) + num(a.l, 0.2) / 2), y0: Math.max(0, num(a.y, 0)), y1: Math.min(H, num(a.y, 0) + num(a.h, 0.2)) }));
    const T = uniq([0, L].concat(R.flatMap((r) => [r.t0, r.t1]))), Y = uniq([0, H].concat(R.flatMap((r) => [r.y0, r.y1])));
    const cheio = (j, i) => { const tc = (T[i] + T[i + 1]) / 2, yc = (Y[j] + Y[j + 1]) / 2; return !R.some((r) => tc > r.t0 && tc < r.t1 && yc > r.y0 && yc < r.y1); };
    let pec = [];
    if (modo === 'faixas') {
      for (let j = 0; j < Y.length - 1; j++) { let i = 0; while (i < T.length - 1) { if (!cheio(j, i)) { i++; continue; } let k = i; while (k + 1 < T.length - 1 && cheio(j, k + 1)) k++; pec.push({ t0: T[i], t1: T[k + 1], y0: Y[j], y1: Y[j + 1] }); i = k + 1; } }
      /* faixas iguais em linhas seguidas se juntam */
      pec.sort((a, b) => a.t0 - b.t0 || a.y0 - b.y0); const out = []; pec.forEach((p) => { const q = out.find((o) => Math.abs(o.t0 - p.t0) < 1e-6 && Math.abs(o.t1 - p.t1) < 1e-6 && Math.abs(o.y1 - p.y0) < 1e-6); if (q) q.y1 = p.y1; else out.push(Object.assign({}, p)); }); pec = out;
    } else {
      const cols = []; for (let i = 0; i < T.length - 1; i++) { const iv = []; let j = 0; while (j < Y.length - 1) { if (!cheio(j, i)) { j++; continue; } let k = j; while (k + 1 < Y.length - 1 && cheio(k + 1, i)) k++; iv.push([Y[j], Y[k + 1]]); j = k + 1; } cols.push({ t0: T[i], t1: T[i + 1], iv }); }
      const juntas = []; cols.forEach((c) => { const u = juntas[juntas.length - 1]; if (u && JSON.stringify(u.iv) === JSON.stringify(c.iv)) u.t1 = c.t1; else juntas.push(Object.assign({}, c)); });
      juntas.forEach((c) => c.iv.forEach(([y0, y1]) => pec.push({ t0: c.t0, t1: c.t1, y0, y1 })));
    }
    pec = pec.filter((p) => p.t1 - p.t0 > 0.005 && p.y1 - p.y0 > 0.005);
    return { pec, L, H, modo };
  }

  /* ═════════════ aplicar ═════════════ */
  const ARRS = ['walls', 'portas', 'janelas'];
  const fotoMapa = (map) => { const s = {}; ARRS.forEach((k) => { s[k] = clone(map[k] || []); }); return s; };
  function mapasIrmaos(map) { const out = [map]; [MV() && MV()._map, V3() && V3()._map, V3() && V3()._engine && V3()._engine.mapData].forEach((m) => { if (m && m !== map && m.id === map.id && out.indexOf(m) < 0) out.push(m); }); return out; }
  function aplicarFoto(map, snap, rotulo) {
    const feitos = new Set(); mapasIrmaos(map).forEach((m) => ARRS.forEach((k) => { const a = m[k] || (m[k] = []); if (feitos.has(a)) return; feitos.add(a); a.splice(0, a.length, ...clone(snap[k])); }));
    try { Mapping.recalcBounds(map); } catch (e) { /* ignora */ }
    const M = MV(); try { if (M && M._map && M._map.id === map.id) { M._redrawDirty = true; M._saveMap && M._saveMap(rotulo); } else DB.saveMap(map); } catch (e) { /* ignora */ }
    try { const V = V3(); if (V && V._engine && V._container && V._container.isConnected && V._map && V._map.id === map.id) V._rebuildScene(); } catch (e) { /* ignora */ }
  }
  function paredeDe(base, ux, uy, ox, oy, map, r, extra) {
    const aP = (map && map.alturaPiso) || 2.8, w = clone(base);
    ['id', 'aberturas359', 'alturaFim359', 'baseIni360', 'baseFim360', 'uniao326', 'separa326', 'ligaAresta288', 'desligada288', 'assado', 'grupoId'].forEach((k) => delete w[k]);
    w.x1 = +(ox + ux * r.t0).toFixed(6); w.y1 = +(oy + uy * r.t0).toFixed(6); w.x2 = +(ox + ux * r.t1).toFixed(6); w.y2 = +(oy + uy * r.t1).toFixed(6);
    w.elevacaoBase = +(r.y0 - (w.piso || 0) * aP).toFixed(6); if (Math.abs(w.elevacaoBase) < 1e-9) delete w.elevacaoBase; w.height = +(r.y1 - r.y0).toFixed(6);
    return Object.assign(w, extra || {});
  }
  function executar(map, plano, rotulo) {
    const antes = fotoMapa(map), aP = map.alturaPiso || 2.8; let criadas = 0, removidas = 0;
    const U = window.ParedeUniao360;
    const remap = new Map();   /* id removido → id que ficou */
    plano.acoes.filter((a) => a.tipo === 'fundir').forEach((a) => {
      const g = a.g, base = a.maior, novos = [];
      a.pecasRes.forEach((r) => {
        const w = paredeDe(base, g.ux, g.uy, g.ox, g.oy, map, r, { espessura: a.esp });
        w.id = r.manterId || uid('wall');
        if (r.ab.length) w.aberturas359 = r.ab.map((q) => ({ t: +((q.t0 + q.t1) / 2 - r.t0).toFixed(4), y: +(q.y0 - r.y0).toFixed(4), l: +(q.t1 - q.t0).toFixed(4), h: +(q.y1 - q.y0).toFixed(4) }));
        if (r.manterId) w.nome = base.nome; else w.nome = Mapping._nextObjectName ? Mapping._nextObjectName(map, 'Parede') : base.nome;
        novos.push({ w, r });
      });
      a.novas.forEach((r) => { const w = paredeDe(base, g.ux, g.uy, g.ox, g.oy, map, r, { espessura: a.esp }); w.id = uid('wall'); w.nome = Mapping._nextObjectName ? Mapping._nextObjectName(map, 'Parede') : 'Parede'; w.criadoEm = new Date().toISOString(); novos.push({ w, r, nova: true }); criadas++; });
      /* portas/janelas presas às paredes do grupo → a peça que contém o ponto delas */
      const ids = new Set(g.walls.map((w) => String(w.id)));
      ['portas', 'janelas'].forEach((k) => (map[k] || []).forEach((d) => {
        if (!d || !ids.has(String(d.parentWallId))) return; const p = a.P.find((q) => String(q.w.id) === String(d.parentWallId)); if (!p) return;
        const tAbs = p.tIni + p.dir * num(d.posAoLongoDaParede, 0), alvo = novos.find((n) => tAbs >= n.r.t0 - 1e-6 && tAbs <= n.r.t1 + 1e-6) || novos[0];
        d.parentWallId = alvo.w.id; d.posAoLongoDaParede = +(tAbs - alvo.r.t0).toFixed(6); if (p.dir < 0) d.anguloExtra = (num(d.anguloExtra, 0) + Math.PI) % (2 * Math.PI);
      }));
      /* troca as paredes do grupo pelas novas (na posição da primeira) */
      const i0 = map.walls.findIndex((w) => ids.has(String(w.id)));
      g.walls.forEach((w) => { if (String(w.id) !== String(base.id)) remap.set(String(w.id), base.id); });
      const resto = map.walls.filter((w) => !ids.has(String(w.id))); removidas += ids.size;
      resto.splice(Math.max(0, Math.min(i0, resto.length)), 0, ...novos.map((n) => n.w));
      map.walls.splice(0, map.walls.length, ...resto);   /* no lugar: o 2D e o 3D podem dividir a mesma lista */
      /* as partes (vão com parede nova) ficam unidas pelos vértices */
      if (U && U.addUniao) novos.forEach((A) => novos.forEach((B) => { if (A === B) return; [[A.w.x1, A.w.y1, 0], [A.w.x2, A.w.y2, 1]].forEach(([x, y, ka]) => [[B.w.x1, B.w.y1, 0], [B.w.x2, B.w.y2, 1]].forEach(([x2, y2, kb]) => { if (Math.hypot(x - x2, y - y2) < 1e-6 && String(A.w.id) < String(B.w.id)) U.addUniao(A.w, ka, B.w, kb); })); }));
      criadas += a.pecasRes.length;
    });
    /* referências das outras paredes às removidas */
    if (remap.size) (map.walls || []).forEach((w) => ['uniao326', 'separa326'].forEach((c) => { const o = w[c]; if (!o) return; Object.keys(o).forEach((k) => { o[k] = [...new Set((o[k] || []).map((x) => remap.get(String(x)) || x))].filter((x) => x !== w.id); }); }));
    const atual = (w) => (map.walls || []).find((x) => String(x.id) === String(w.id)) || (map.walls || []).find((x) => String(x.id) === String(remap.get(String(w.id))));
    plano.acoes.filter((a) => a.tipo !== 'fundir').forEach((a) => {
      const wa = atual(a.wa), wb = atual(a.wb); if (!wa || !wb) return;
      const pt = (w, k) => (k === 0 ? [w.x1, w.y1] : [w.x2, w.y2]), kDe = (w, x, y) => (Math.hypot(w.x1 - x, w.y1 - y) <= Math.hypot(w.x2 - x, w.y2 - y) ? 0 : 1);
      const ka = kDe(wa, a.xa, a.ya), kb = kDe(wb, a.xb, a.yb);
      if (a.tipo === 'estender') { if (ka === 0) { wa.x1 = +a.X.toFixed(6); wa.y1 = +a.Y.toFixed(6); } else { wa.x2 = +a.X.toFixed(6); wa.y2 = +a.Y.toFixed(6); } if (kb === 0) { wb.x1 = +a.X.toFixed(6); wb.y1 = +a.Y.toFixed(6); } else { wb.x2 = +a.X.toFixed(6); wb.y2 = +a.Y.toFixed(6); } if (U) U.addUniao(wa, ka, wb, kb); }
      else if (a.tipo === 'unir') { if (U) U.addUniao(wa, ka, wb, kb); }
      else if (a.tipo === 'ponte') {
        const [x1, y1] = pt(wa, ka), [x2, y2] = pt(wb, kb), n = clone(wa);
        ['id', 'aberturas359', 'alturaFim359', 'baseIni360', 'baseFim360', 'uniao326', 'separa326', 'ligaAresta288', 'desligada288', 'assado', 'grupoId', 'nome'].forEach((k) => delete n[k]);
        Object.assign(n, { id: uid('wall'), x1, y1, x2, y2, nome: Mapping._nextObjectName ? Mapping._nextObjectName(map, 'Parede') : 'Parede', criadoEm: new Date().toISOString() });
        map.walls.push(n); criadas++; if (U) { U.addUniao(wa, ka, n, 0); U.addUniao(n, 1, wb, kb); }
      }
    });
    const depois = fotoMapa(map);
    try { History.push({ label: rotulo, undo: () => aplicarFoto(map, antes, rotulo), redo: () => aplicarFoto(map, depois, rotulo) }); } catch (e) { /* ignora */ }
    aplicarFoto(map, depois, rotulo);
    void aP; void removidas;
    return { criadas };
  }
  function executarDesfusao(map, w, pl, rotulo) {
    const antes = fotoMapa(map), e = eixoDe(w), novos = [];
    pl.pec.forEach((r, i) => {
      const n = paredeDe(w, e.ux, e.uy, w.x1, w.y1, map, { t0: r.t0, t1: r.t1, y0: yBase(map, w) + r.y0, y1: yBase(map, w) + r.y1 });
      n.id = i === 0 ? w.id : uid('wall'); n.nome = i === 0 ? w.nome : (Mapping._nextObjectName ? Mapping._nextObjectName(map, 'Parede') : w.nome); novos.push({ n, r });
    });
    ['portas', 'janelas'].forEach((k) => (map[k] || []).forEach((d) => { if (!d || String(d.parentWallId) !== String(w.id)) return; const t = num(d.posAoLongoDaParede, 0); const alvo = novos.filter((q) => t >= q.r.t0 - 1e-6 && t <= q.r.t1 + 1e-6).sort((a, b) => a.r.y0 - b.r.y0)[0] || novos[0]; d.parentWallId = alvo.n.id; d.posAoLongoDaParede = +(t - alvo.r.t0).toFixed(6); }));
    const i0 = map.walls.indexOf(w); map.walls.splice(i0, 1, ...novos.map((q) => q.n));
    const depois = fotoMapa(map);
    try { History.push({ label: rotulo, undo: () => aplicarFoto(map, antes, rotulo), redo: () => aplicarFoto(map, depois, rotulo) }); } catch (er) { /* ignora */ }
    aplicarFoto(map, depois, rotulo);
    return novos.length;
  }

  /* ═════════════ janela: descrição, opções, animação, ghost ═════════════ */
  let J = null, ESTADO = null, anim = 0;
  function contexto() {
    const V = V3(); if (V && V._engine && V._container && V._container.isConnected && V._map) { const S = E3() && E3().SEL; const ids = S ? [...S.itens.values()].filter((r) => r.kind === 'wall').map((r) => String(r.id)) : []; const pn = V._wallPanelEl; if (!ids.length && pn && pn.isConnected) ids.push(pn.dataset.entityId); return { dono: V, map: V._map, ws: (V._map.walls || []).filter((w) => ids.includes(String(w.id))) }; }
    const M = MV(); if (!M || !M._map) return null; const ws = window.ParedePontas284 ? ParedePontas284.selecionadas(M) : []; return { dono: M, map: M._map, ws };
  }
  function abrir(modo) {
    if (J && J.isConnected) J.remove(); cancelAnimationFrame(anim);
    const C = contexto(); if (!C || !C.ws.length) { toast('Selecione as paredes (2D: Shift+clique ou laço; 3D: 🎯 Selecionar).', 'warn'); return; }
    if (modo === 'desfundir' && C.ws.length !== 1) { toast('Para desfundir, selecione UMA parede com aberturas.', 'warn'); return; }
    if (modo === 'fundir' && C.ws.length < 2) { toast('Selecione 2 ou mais paredes para fundir.', 'warn'); return; }
    ESTADO = { modo, C, op: { vao: 'estender', junta: 'estender', des: 'colunas' } };
    J = document.createElement('div'); J.id = 'fusao361';
    J.style.cssText = 'position:fixed;right:24px;top:80px;width:min(560px,94vw);height:min(560px,84vh);min-width:320px;min-height:320px;resize:both;overflow:hidden;z-index:2147482600;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:12px;box-shadow:0 16px 40px rgba(0,0,0,.55);display:flex;flex-direction:column;font:13px system-ui,sans-serif';
    J.innerHTML = '<div data-cab style="display:flex;align-items:center;gap:6px;padding:8px 10px;border-bottom:1px solid #1e293b;cursor:move"><b style="flex:1">' + (modo === 'fundir' ? '⧉ Fundir paredes' : '⧈ Desfundir a parede') + '</b><button type="button" class="icon-btn sm" data-x title="Fechar">✕</button></div>'
      + '<div style="padding:8px 10px;overflow:auto;flex:0 0 auto;max-height:45%" data-desc></div>'
      + '<canvas data-anim style="flex:1;min-height:140px;width:100%;background:#0b1220;border-top:1px solid #1e293b;border-bottom:1px solid #1e293b"></canvas>'
      + '<div style="display:flex;gap:6px;justify-content:flex-end;padding:8px 10px"><button type="button" class="btn secondary sm" data-x>Cancelar</button><button type="button" class="btn primary sm" data-ok>✔ ' + (modo === 'fundir' ? 'Fundir' : 'Desfundir') + '</button></div>';
    document.body.appendChild(J);
    ['pointerdown', 'keydown', 'wheel'].forEach((t) => J.addEventListener(t, (e) => e.stopPropagation()));
    J.querySelectorAll('[data-x]').forEach((b) => b.addEventListener('click', fechar));
    J.querySelector('[data-ok]').addEventListener('click', confirmar);
    const cab = J.querySelector('[data-cab]'); cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = J.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY; const mv = (ev) => { J.style.left = Math.max(0, r.left + ev.clientX - x0) + 'px'; J.style.top = Math.max(0, r.top + ev.clientY - y0) + 'px'; J.style.right = 'auto'; }; const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); });
    J.addEventListener('change', (e) => { const n = e.target.name; if (n === 'vao361' || n === 'junta361' || n === 'des361') { ESTADO.op[{ vao361: 'vao', junta361: 'junta', des361: 'des' }[n]] = e.target.value; recalcular(); } });
    recalcular(); animar();
    return J;
  }
  function fechar() { if (J && J.isConnected) J.remove(); J = null; ESTADO = null; cancelAnimationFrame(anim); limparGhost3D(); try { MV()._redrawDirty = true; } catch (e) { /* ignora */ } }
  function recalcular() {
    const E = ESTADO; if (!E) return; const C = E.C, d = J.querySelector('[data-desc]');
    if (E.modo === 'fundir') {
      E.plano = planejar(C.map, C.ws, E.op); const P = E.plano, F = P.acoes.filter((a) => a.tipo === 'fundir'), temVao = F.some((a) => a.vaos.length), juntas = P.acoes.filter((a) => a.tipo !== 'fundir'), afast = juntas.filter((a) => a.tipo !== 'unir');
      const nomes = (L) => L.map((w) => '"' + esc(w.nome || w.id) + '"').join(', ');
      d.innerHTML = '<div style="font-size:15px;font-weight:700;margin-bottom:4px">' + P.nAntes + ' parede' + (P.nAntes === 1 ? '' : 's') + ' → ' + P.nDepois + '</div>'
        + (F.length ? F.map((a) => '<div style="margin:3px 0">⧉ <b>Coplanares</b> (' + nomes(a.g.walls) + '): viram <b>' + (a.pecasRes.length === 1 ? 'uma única parede' : a.pecasRes.length + ' paredes') + '</b> ("' + esc(a.maior.nome || 'parede') + '")' + (a.pecasRes.reduce((s, r) => s + r.ab.length, 0) ? ' com <b>' + a.pecasRes.reduce((s, r) => s + r.ab.length, 0) + ' abertura(s)</b> onde nenhuma delas cobria' : ' sem aberturas') + (a.novas.length ? ' + <b style="color:#4ade80">' + a.novas.length + ' parede(s) nova(s)</b> no vão' : '') + '.</div>').join('') : '<div style="opacity:.8">Nenhum par coplanar (mesma direção e mesmo eixo).</div>')
        + (juntas.length ? '<div style="margin:3px 0">🔗 <b>Direções diferentes</b>: ' + juntas.map((a) => '"' + esc(a.wa.nome || 'parede') + '" + "' + esc(a.wb.nome || 'parede') + '" ' + (a.tipo === 'unir' ? 'unidas pelos vértices' : a.tipo === 'estender' ? '<span style="color:#facc15">estendidas até se encontrarem</span> e unidas' : '<span style="color:#4ade80">ligadas por uma parede nova</span>' + (a.semCruzamento ? ' (os eixos não se cruzam perto)' : ''))).join('; ') + '.</div>' : '')
        + (temVao ? '<fieldset style="border:1px solid #334155;border-radius:8px;margin:6px 0;padding:4px 8px"><legend style="font-size:12px">Vão entre partes coplanares</legend><label style="margin-right:10px"><input type="radio" name="vao361" value="estender"' + (E.op.vao === 'estender' ? ' checked' : '') + '> ↔ Estender (a parede cobre o vão)</label><label><input type="radio" name="vao361" value="parede"' + (E.op.vao === 'parede' ? ' checked' : '') + '> ＋ Nova parede no vão</label></fieldset>' : '')
        + (afast.length || juntas.some((a) => a.tipo === 'ponte' || a.tipo === 'estender') ? '<fieldset style="border:1px solid #334155;border-radius:8px;margin:6px 0;padding:4px 8px"><legend style="font-size:12px">Afastamento entre direções diferentes</legend><label style="margin-right:10px"><input type="radio" name="junta361" value="estender"' + (E.op.junta === 'estender' ? ' checked' : '') + '> ↔ Estender até se unirem</label><label><input type="radio" name="junta361" value="parede"' + (E.op.junta === 'parede' ? ' checked' : '') + '> ＋ Colocar uma parede entre elas</label></fieldset>' : '')
        + (P.avisos.length ? '<div style="color:#fbbf24;font-size:12px;margin-top:4px">⚠ ' + P.avisos.map(esc).join('<br>⚠ ') + '</div>' : '')
        + '<div style="font-size:11px;opacity:.7;margin-top:4px">O ghost (contorno tracejado e cotas) mostra o resultado no mapa. Ctrl+Z desfaz tudo num passo.</div>';
      J.querySelector('[data-ok]').disabled = !P.acoes.length;
    } else {
      const w = C.ws[0]; E.des = planejarDesfusao(C.map, w, E.op.des);
      d.innerHTML = E.des.erro ? '<div style="color:#fbbf24">⚠ ' + esc(E.des.erro) + '</div>'
        : '<div style="font-size:15px;font-weight:700;margin-bottom:4px">1 parede → ' + E.des.pec.length + '</div><div>"' + esc(w.nome || w.id) + '" e as suas ' + (w.aberturas359 || []).length + ' abertura(s) viram ' + E.des.pec.length + ' paredes sem aberturas, com o mesmo visual.</div>'
        + '<fieldset style="border:1px solid #334155;border-radius:8px;margin:6px 0;padding:4px 8px"><legend style="font-size:12px">Como dividir</legend><label style="margin-right:10px"><input type="radio" name="des361" value="colunas"' + (E.op.des === 'colunas' ? ' checked' : '') + '> ▥ Em colunas (verticais)</label><label><input type="radio" name="des361" value="faixas"' + (E.op.des === 'faixas' ? ' checked' : '') + '> ▤ Em faixas (horizontais)</label></fieldset>';
      J.querySelector('[data-ok]').disabled = !!E.des.erro;
    }
    try { MV()._redrawDirty = true; } catch (e) { /* ignora */ }
    ghost3D();
  }
  function confirmar() {
    const E = ESTADO; if (!E) return; const C = E.C;
    if (E.modo === 'fundir') { if (!E.plano || !E.plano.acoes.length) return; const n0 = C.ws.length, r = executar(C.map, E.plano, '⧉ Fundir paredes'); toast('⧉ ' + n0 + ' parede(s) → ' + E.plano.nDepois + '.'); void r; }
    else { if (!E.des || E.des.erro) return; const n = executarDesfusao(C.map, C.ws[0], E.des, '⧈ Desfundir a parede'); toast('⧈ 1 parede → ' + n + '.'); }
    try { const S = E3() && E3().SEL; if (S) { S.itens.clear(); E3().desenharCaixas(); } } catch (e) { /* ignora */ }
    try { const M = MV(); if (M && M._clearToolSelection && C.dono === M) M._clearToolSelection(); } catch (e) { /* ignora */ }
    fechar();
  }
  /* ── animação (vista de lado do maior grupo; sem grupo coplanar, vista de cima) ── */
  const CORES = ['#38bdf8', '#f472b6', '#a3e635', '#fbbf24', '#c084fc', '#2dd4bf'];
  function animar() {
    const cv = J && J.querySelector('[data-anim]'); if (!cv) return; const t0 = performance.now();
    const passo = (t) => {
      if (!J || !J.isConnected || !ESTADO) return; const r = cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1); if (cv.width !== Math.round(r.width * dpr) || cv.height !== Math.round(r.height * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
      const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0); const W = r.width, H = r.height; g.clearRect(0, 0, W, H);
      const ciclo = 5200, f = ((t - t0) % ciclo) / ciclo; try { desenharAnim(g, W, H, f); } catch (e) { /* ignora */ }
      anim = requestAnimationFrame(passo);
    };
    anim = requestAnimationFrame(passo);
  }
  const ease = (x) => (x < 0 ? 0 : x > 1 ? 1 : x * x * (3 - 2 * x));
  function desenharAnim(g, W, H, f) {
    const E = ESTADO, map = E.C.map;
    let antes = [], depois = [], ab = [], novas = [], ext = [], titulo = '';
    if (E.modo === 'fundir') {
      const a = (E.plano.acoes.filter((q) => q.tipo === 'fundir').sort((p, q) => q.g.walls.length - p.g.walls.length))[0];
      if (a) { antes = a.P.map((p, i) => ({ t0: p.t0, t1: p.t1, y0: p.y0, y1: p.y1, cor: CORES[i % CORES.length], nome: p.w.nome || '' })); depois = a.pecasRes; ab = a.pecasRes.flatMap((r) => r.ab); novas = a.novas; titulo = a.g.walls.length + ' → ' + (a.pecasRes.length + a.novas.length); }
      else { /* vista de cima das uniões */ planta(g, W, H, f, E); return; }
    } else if (E.des && !E.des.erro) {
      const w = E.C.ws[0], yb = yBase(map, w); antes = [{ t0: 0, t1: E.des.L, y0: yb, y1: yb + E.des.H, cor: '#38bdf8', nome: w.nome || '' }]; ab = (w.aberturas359 || []).map((q) => ({ t0: num(q.t, 0) - num(q.l, 0.2) / 2, t1: num(q.t, 0) + num(q.l, 0.2) / 2, y0: yb + num(q.y, 0), y1: yb + num(q.y, 0) + num(q.h, 0.2) }));
      depois = E.des.pec.map((p, i) => ({ t0: p.t0, t1: p.t1, y0: yb + p.y0, y1: yb + p.y1, cor: CORES[i % CORES.length] })); titulo = '1 → ' + E.des.pec.length;
    } else return;
    const todos = antes.concat(depois, novas), t0 = Math.min(...todos.map((p) => p.t0)), t1 = Math.max(...todos.map((p) => p.t1)), y0 = Math.min(...todos.map((p) => p.y0), 0), y1 = Math.max(...todos.map((p) => p.y1));
    const pad = 30, k = Math.min((W - 2 * pad) / Math.max(0.1, t1 - t0), (H - 2 * pad - 20) / Math.max(0.1, y1 - y0)), X = (t) => pad + (t - t0) * k + (W - 2 * pad - (t1 - t0) * k) / 2, Y = (v) => H - pad - (v - y0) * k;
    g.strokeStyle = 'rgba(148,163,184,.35)'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(10, Y(0)); g.lineTo(W - 10, Y(0)); g.stroke(); g.setLineDash([]);
    const ret = (p, cor, alfa, gap) => { g.globalAlpha = alfa; g.fillStyle = cor; g.fillRect(X(p.t0) + gap, Y(p.y1) + gap, (p.t1 - p.t0) * k - 2 * gap, (p.y1 - p.y0) * k - 2 * gap); g.globalAlpha = 1; g.strokeStyle = cor; g.lineWidth = 1.5; g.strokeRect(X(p.t0) + gap, Y(p.y1) + gap, (p.t1 - p.t0) * k - 2 * gap, (p.y1 - p.y0) * k - 2 * gap); };
    const fundir = E.modo === 'fundir', a1 = ease(f / 0.35), a2 = ease((f - 0.35) / 0.3), a3 = ease((f - 0.65) / 0.2);
    if (fundir) {
      /* 1: as peças separadas (afastadas) → 2: deslizam até o lugar → 3: viram uma cor só, aberturas em amarelo, nova parede em verde */
      const sep = (1 - a1) * 8;
      if (a3 < 1) antes.forEach((p, i) => { ret(p, p.cor, 0.55 * (1 - a3), sep * (i % 2 ? 1 : -1) * 0 + Math.max(0, sep - 6) + 1); if (a1 < 1) { g.fillStyle = '#e2e8f0'; g.font = '11px system-ui'; g.textAlign = 'center'; g.fillText(p.nome, (X(p.t0) + X(p.t1)) / 2, (Y(p.y0) + Y(p.y1)) / 2); } });
      if (a2 > 0) depois.forEach((p) => ret(p, '#38bdf8', 0.18 + 0.4 * a3, 0));
      if (a2 > 0) novas.forEach((p) => { g.globalAlpha = a2; ret(p, '#4ade80', 0.45, 0); g.fillStyle = '#4ade80'; g.font = '700 11px system-ui'; g.textAlign = 'center'; g.fillText('nova parede', (X(p.t0) + X(p.t1)) / 2, Y(p.y1) - 6); g.globalAlpha = 1; });
      if (a3 > 0) ab.forEach((q) => { g.globalAlpha = a3; g.fillStyle = '#0b1220'; g.fillRect(X(q.t0), Y(q.y1), (q.t1 - q.t0) * k, (q.y1 - q.y0) * k); g.setLineDash([5, 3]); g.strokeStyle = '#facc15'; g.lineWidth = 2; g.strokeRect(X(q.t0), Y(q.y1), (q.t1 - q.t0) * k, (q.y1 - q.y0) * k); g.setLineDash([]); g.fillStyle = '#facc15'; g.font = '10px system-ui'; g.textAlign = 'center'; g.fillText('abertura', (X(q.t0) + X(q.t1)) / 2, (Y(q.y0) + Y(q.y1)) / 2 + 3); g.globalAlpha = 1; });
    } else {
      /* desfusão: a parede inteira → as peças se separam (cores) */
      if (a1 < 1) { antes.forEach((p) => ret(p, p.cor, 0.45 * (1 - a2), 0)); ab.forEach((q) => { g.fillStyle = '#0b1220'; g.fillRect(X(q.t0), Y(q.y1), (q.t1 - q.t0) * k, (q.y1 - q.y0) * k); g.strokeStyle = '#facc15'; g.setLineDash([5, 3]); g.strokeRect(X(q.t0), Y(q.y1), (q.t1 - q.t0) * k, (q.y1 - q.y0) * k); g.setLineDash([]); }); }
      if (a1 > 0.5) depois.forEach((p, i) => { const gap = 1 + 5 * a2 * (1 - a3); ret(p, p.cor, 0.5, gap); void i; });
    }
    g.fillStyle = '#e2e8f0'; g.font = '700 ' + Math.round(14 + 10 * a3) + 'px system-ui'; g.textAlign = 'center';
    g.globalAlpha = 0.35 + 0.65 * a3; g.fillText(titulo + (fundir ? ' (fusão)' : ' (desfusão)'), W / 2, 22); g.globalAlpha = 1;
  }
  function planta(g, W, H, f, E) {
    const acoes = E.plano.acoes.filter((a) => a.tipo !== 'fundir'), ws = E.C.ws; if (!ws.length) return;
    const xs = ws.flatMap((w) => [w.x1, w.x2]).concat(acoes.map((a) => a.X).filter(Number.isFinite)), ys = ws.flatMap((w) => [w.y1, w.y2]).concat(acoes.map((a) => a.Y).filter(Number.isFinite));
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), pad = 30, k = Math.min((W - 2 * pad) / Math.max(0.1, x1 - x0), (H - 2 * pad) / Math.max(0.1, y1 - y0)), X = (x) => pad + (x - x0) * k, Y = (y) => pad + (y - y0) * k;
    const a2 = ease((f - 0.3) / 0.4);
    ws.forEach((w, i) => { g.strokeStyle = CORES[i % CORES.length]; g.lineWidth = Math.max(4, num(w.espessura, 0.12) * k); g.beginPath(); g.moveTo(X(w.x1), Y(w.y1)); g.lineTo(X(w.x2), Y(w.y2)); g.stroke(); });
    acoes.forEach((a) => {
      if (a.tipo === 'estender') { g.strokeStyle = '#facc15'; g.lineWidth = 4; g.setLineDash([6, 4]); [[a.xa, a.ya], [a.xb, a.yb]].forEach(([x, y]) => { g.beginPath(); g.moveTo(X(x), Y(y)); g.lineTo(X(x + (a.X - x) * a2), Y(y + (a.Y - y) * a2)); g.stroke(); }); g.setLineDash([]); }
      else if (a.tipo === 'ponte') { g.strokeStyle = '#4ade80'; g.globalAlpha = a2; g.lineWidth = 6; g.beginPath(); g.moveTo(X(a.xa), Y(a.ya)); g.lineTo(X(a.xb), Y(a.yb)); g.stroke(); g.globalAlpha = 1; }
      const px = a.tipo === 'estender' ? a.X : a.xa, py = a.tipo === 'estender' ? a.Y : a.ya; if (a2 > 0.9) { g.fillStyle = '#fff'; g.beginPath(); g.arc(X(px), Y(py), 5, 0, Math.PI * 2); g.fill(); }
    });
    g.fillStyle = '#e2e8f0'; g.font = '700 14px system-ui'; g.textAlign = 'center'; g.fillText('unir pelos vértices (vista de cima)', W / 2, 20);
  }
  /* ── ghost 2D ── */
  (window.Desenho2DExtra = window.Desenho2DExtra || []).push((ctx, R) => {
    const E = ESTADO; if (!E || !J || !J.isConnected || E.C.dono !== MV()) return;
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.setLineDash([8, 5]); ctx.lineWidth = 2.5;
    const seg = (x1, y1, x2, y2, cor, txt) => { const p = R.worldToScreen(x1, y1), q = R.worldToScreen(x2, y2); ctx.strokeStyle = cor; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke(); if (txt) { ctx.fillStyle = cor; ctx.font = '600 12px system-ui'; ctx.textAlign = 'center'; ctx.fillText(txt, (p.x + q.x) / 2, (p.y + q.y) / 2 - 10); } };
    if (E.modo === 'fundir' && E.plano) E.plano.acoes.forEach((a) => {
      if (a.tipo === 'fundir') { const g = a.g; a.pecasRes.forEach((r) => seg(g.ox + g.ux * r.t0, g.oy + g.uy * r.t0, g.ox + g.ux * r.t1, g.oy + g.uy * r.t1, '#22d3ee', vg(r.t1 - r.t0) + ' m' + (r.ab.length ? ' · ' + r.ab.length + ' abertura(s)' : ''))); a.novas.forEach((r) => seg(g.ox + g.ux * r.t0, g.oy + g.uy * r.t0, g.ox + g.ux * r.t1, g.oy + g.uy * r.t1, '#4ade80', 'nova')); }
      else if (a.tipo === 'estender') { seg(a.xa, a.ya, a.X, a.Y, '#facc15'); seg(a.xb, a.yb, a.X, a.Y, '#facc15', 'estender'); }
      else if (a.tipo === 'ponte') seg(a.xa, a.ya, a.xb, a.yb, '#4ade80', 'nova parede');
    });
    else if (E.des && !E.des.erro) { const w = E.C.ws[0], e = eixoDe(w); E.des.pec.forEach((p, i) => seg(w.x1 + e.ux * p.t0, w.y1 + e.uy * p.t0, w.x1 + e.ux * p.t1, w.y1 + e.uy * p.t1, CORES[i % CORES.length], i === 0 ? E.des.pec.length + ' paredes' : '')); }
    ctx.restore(); MV()._redrawDirty = true;
  });
  /* ── ghost 3D ── */
  let G3 = null;
  function limparGhost3D() { if (G3 && G3.parent) { G3.parent.remove(G3); G3.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); } G3 = null; }
  function ghost3D() {
    limparGhost3D(); const E = ESTADO, V = V3(); if (!E || !V || E.C.dono !== V || !V._engine || !V._engine.scene) return;
    const T = V._engine.THREE, grp = new T.Group(); grp.name = 'fusao361-ghost'; grp.userData = { semPick: true, semAssar: true };
    const caixa = (x1, z1, x2, z2, yb, h, esp, cor, op) => { const L = Math.hypot(x2 - x1, z2 - z1); if (L < 1e-4 || h < 1e-4) return; const m = new T.Mesh(new T.BoxGeometry(L, h, esp + 0.03), new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: op, depthWrite: false })); m.position.set((x1 + x2) / 2, yb + h / 2, (z1 + z2) / 2); m.rotation.y = -Math.atan2(z2 - z1, x2 - x1); m.raycast = () => {}; m.renderOrder = 998; grp.add(m); const ar = new T.LineSegments(new T.EdgesGeometry(m.geometry), new T.LineBasicMaterial({ color: cor, depthTest: false, transparent: true })); ar.position.copy(m.position); ar.rotation.copy(m.rotation); ar.renderOrder = 999; ar.raycast = () => {}; grp.add(ar); };
    if (E.modo === 'fundir' && E.plano) E.plano.acoes.forEach((a) => {
      if (a.tipo === 'fundir') { const g = a.g; a.pecasRes.forEach((r) => { caixa(g.ox + g.ux * r.t0, g.oy + g.uy * r.t0, g.ox + g.ux * r.t1, g.oy + g.uy * r.t1, r.y0, r.y1 - r.y0, a.esp, 0x22d3ee, 0.16); r.ab.forEach((q) => caixa(g.ox + g.ux * q.t0, g.oy + g.uy * q.t0, g.ox + g.ux * q.t1, g.oy + g.uy * q.t1, q.y0, q.y1 - q.y0, a.esp + 0.02, 0xfacc15, 0.35)); }); a.novas.forEach((r) => caixa(g.ox + g.ux * r.t0, g.oy + g.uy * r.t0, g.ox + g.ux * r.t1, g.oy + g.uy * r.t1, r.y0, r.y1 - r.y0, a.esp, 0x4ade80, 0.3)); }
      else if (a.tipo === 'estender') { const wa = a.wa, yb = yBase(E.C.map, wa); caixa(a.xa, a.ya, a.X, a.Y, yb, num(wa.height, 2.6), num(wa.espessura, 0.12), 0xfacc15, 0.3); caixa(a.xb, a.yb, a.X, a.Y, yBase(E.C.map, a.wb), num(a.wb.height, 2.6), num(a.wb.espessura, 0.12), 0xfacc15, 0.3); }
      else if (a.tipo === 'ponte') caixa(a.xa, a.ya, a.xb, a.yb, yBase(E.C.map, a.wa), num(a.wa.height, 2.6), num(a.wa.espessura, 0.12), 0x4ade80, 0.3);
    });
    else if (E.des && !E.des.erro) { const w = E.C.ws[0], e = eixoDe(w), yb = yBase(E.C.map, w); E.des.pec.forEach((p, i) => caixa(w.x1 + e.ux * p.t0, w.y1 + e.uy * p.t0, w.x1 + e.ux * p.t1, w.y1 + e.uy * p.t1, yb + p.y0 + 0.01, p.y1 - p.y0 - 0.02, num(w.espessura, 0.12), [0x38bdf8, 0xf472b6, 0xa3e635, 0xfbbf24, 0xc084fc][i % 5], 0.28)); }
    V._engine.scene.add(grp); G3 = grp; try { V._engine.requestRender && V._engine.requestRender(); } catch (e) { /* ignora */ }
  }

  /* ═════════════ botões ═════════════ */
  function botoes2D() {
    const M = MV(), el = document.getElementById('map-toolctx'); if (!M || !el || M._navMode || !window.ParedePontas284) return;
    const sel = ParedePontas284.selecionadas(M), quer = sel.length >= 2 ? 'f' : (sel.length === 1 && Array.isArray(sel[0].aberturas359) && sel[0].aberturas359.length ? 'd' : '');
    let b = el.querySelector('.fusao361'); if (b && b.dataset.m === quer) return; if (b) b.remove(); if (!quer) return;
    b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn fusao361'; b.dataset.m = quer; b.style.marginLeft = '6px';
    b.textContent = quer === 'f' ? '⧉ Fundir paredes' : '⧈ Desfundir'; b.title = quer === 'f' ? 'Transforma as paredes selecionadas numa só (coplanares) ou as une pelos vértices (direções diferentes) — abre a descrição, as opções, o ghost e a animação' : 'Divide esta parede com aberturas em várias paredes sem aberturas, com o mesmo visual';
    b.addEventListener('click', (e) => { e.stopPropagation(); abrir(quer === 'f' ? 'fundir' : 'desfundir'); });
    (el.querySelector('.uniao326') || el.querySelector('.map2d-toolctx-label') || el.lastChild || el).insertAdjacentElement('afterend', b);
  }
  function botoes3D() {
    const V = V3(), bar = V && V._container && V._container.querySelector('#v3d-sel329'); if (!bar || bar.style.display === 'none') return;
    const S = E3() && E3().SEL, ws = S ? [...S.itens.values()].filter((r) => r.kind === 'wall') : [], w1 = ws.length === 1 && (V._map.walls || []).find((x) => String(x.id) === String(ws[0].id));
    const quer = ws.length >= 2 ? 'f' : (w1 && Array.isArray(w1.aberturas359) && w1.aberturas359.length ? 'd' : '');
    let b = bar.querySelector('.fusao361'); if (b && b.dataset.m === quer) return; if (b) b.remove(); if (!quer) return;
    b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn sm fusao361'; b.dataset.m = quer; b.textContent = quer === 'f' ? '⧉ Fundir' : '⧈ Desfundir';
    b.addEventListener('click', (e) => { e.stopPropagation(); abrir(quer === 'f' ? 'fundir' : 'desfundir'); });
    const n = bar.querySelector('[data-a="n"]'); bar.insertBefore(b, n || null);
  }
  function botaoPainel() {
    [MV(), V3()].forEach((M) => { const pn = M && M._wallPanelEl; if (!pn || !pn.isConnected || !M._map) return; const box = pn.querySelector('.par359'); if (!box) return; const w = (M._map.walls || []).find((x) => String(x.id) === pn.dataset.entityId); const tem = !!(w && Array.isArray(w.aberturas359) && w.aberturas359.length); let b = box.querySelector('.fusao361p'); if (!tem) { if (b) b.remove(); return; } if (b) return;
      b = document.createElement('button'); b.type = 'button'; b.className = 'btn secondary sm fusao361p'; b.style.cssText = 'margin:3px 0 0 4px'; b.textContent = '⧈ Desfundir em paredes'; b.title = 'Divide esta parede com aberturas em várias paredes sem aberturas (colunas ou faixas), com o mesmo visual';
      b.addEventListener('click', (e) => { e.stopPropagation(); if (M === MV() && M._toolSelection) { M._toolSelection = new Set(['wall:' + w.id]); } else { const S = E3() && E3().SEL; if (S) { S.itens.clear(); S.itens.set('wall:' + w.id, { kind: 'wall', id: w.id }); } } abrir('desfundir'); });
      const add = box.querySelector('.par359-add'); if (add) add.insertAdjacentElement('afterend', b); });
  }
  (function ganchoCtx(n) { const M = MV(); if (!M || typeof M._updateToolCtx !== 'function') { if (n < 200) setTimeout(() => ganchoCtx(n + 1), 300); return; } if (M._fus361) return; M._fus361 = true; const u0 = M._updateToolCtx; M._updateToolCtx = function () { const r = u0.apply(this, arguments); try { botoes2D(); } catch (e) { /* ignora */ } return r; }; })(0);
  setInterval(() => { try { botoes2D(); botoes3D(); botaoPainel(); if (ESTADO && J && J.isConnected && ESTADO.C.dono === V3() && !G3) ghost3D(); } catch (e) { /* ignora */ } }, 450);

  window.ParedeFusao361 = { planejar, planejarDesfusao, executar, executarDesfusao, abrir, fechar, grupos, grade, retangulos, estado: () => ESTADO };
})();
