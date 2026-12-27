/* =====================================================================================================================
 * [259ª] MUNDO PROCEDURAL — o mundo vai sendo criado conforme se avança (window.MundoProcedural).
 *
 * Pedido: "Mundo procedural, vai sendo criado conforme se avança. Pesquise sobre em sites sobre o assunto, como implementar, métodos,
 * algoritmos de otimização e geração. Isto deve ser opcional (fazer a geração procedural do mundo ou não). Deste modo, pode-se controlar
 * se avança na geração ou fica o que já se tem." (pesquisa: assets/pesquisas/pesquisa-259-*.md)
 *
 * COMO FUNCIONA
 *   • GRADE GLOBAL DE VIAS: linhas de rua a cada P = quadra + 13 m nos dois eixos (a linha k fica em x = k·P). Uma linha em cada 5 é avenida
 *     (23 m); as outras são ruas (13 m). Como a grade é uma fórmula (não depende do que já foi gerado), qualquer pedaço do mundo pode ser
 *     gerado em qualquer ordem e os pedaços se encaixam sozinhos.
 *   • CHUNKS (pedaços) de 2 × 2 quadras. Cada chunk é DONO das linhas que começam nele (borda de cima e da esquerda): gera os cruzamentos
 *     delas, o trecho de rua até o próximo cruzamento e as quadras. Assim nenhum trecho é gerado duas vezes nem fica faltando entre chunks.
 *   • DETERMINISMO: tudo sai de um gerador pseudoaleatório semeado por (semente do mundo, chunk) e de RUÍDO de valor 2D com várias oitavas
 *     (fBm). O mesmo chunk com a mesma semente gera sempre o mesmo conteúdo — dá para apagar e gerar de novo idêntico.
 *   • ZONAS pelo ruído de "urbanização" (baixa frequência, ~700 m): centro (torres comerciais), residencial (prédios), bairro (sobrados),
 *     periferia, campo (bosque com árvores em amostragem de disco de Poisson por grade com tremor, morros, campo aberto); um segundo ruído
 *     marca zonas industriais (galpões). Raros: praça, UBS, posto, escola e igreja. Estilo (cidade grande / misto / campo) e densidade
 *     deslocam os limiares.
 *   • STREAMING: com o "Ver em 3D" aberto, a cada 1/4 s o chunk da câmera é calculado; o chunk mais próximo que ainda não existe, dentro
 *     do raio, é gerado (um por vez, em anel a partir da câmera). Os objetos entram no mapa (camada "🌍 Mundo procedural",
 *     obj.geradoPor = 'mundo-proc') e são montados no 3D aos poucos (orçamento de ~6 ms por quadro), sem reconstruir a cena.
 *   • OPCIONAL E CONTROLÁVEL: desligado por padrão. "Avançar a geração" ligado = cria o que falta ao andar; desligado = fica só o que já
 *     foi gerado (o mundo para de crescer). "Remover o que foi gerado" apaga só o que o mundo procedural criou.
 *   • O que o usuário já tinha no mapa é respeitado: nada é gerado sobre a área ocupada pelos objetos/paredes dele (+15 m de folga).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, PI = Math.PI, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const V3 = () => window.View3D, MV = () => window.MapView;
  const toast = (t, d) => { try { window.Utils && Utils.toast && Utils.toast(t, { duration: d || 2400 }); } catch (e) { /* ignora */ } };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const N = 2, RUA = 13, AV = 23, GER = 'mundo-proc', CAMADA = '🌍 Mundo procedural';
  const PADRAO = { ativo: false, avancar: true, semente: 2026, raio: 1, quadra: 80, estilo: 'misto', arquitetura: '', assar: true, densidade: 0.5, postes: true, arvores: true, carros: false, pedestres: false };

  // ─────────────────────────── aleatório determinístico e ruído ───────────────────────────
  function hash3(i, j, s) { let h = Math.imul(i | 0, 374761393) ^ Math.imul(j | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1274126177); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
  /** mulberry32 semeado (uma sequência por chunk). */
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const suave = (t) => t * t * (3 - 2 * t);
  /** Ruído de valor 2D (interpolação suave entre os cantos da célula). */
  function ruido(x, y, s) { const i = Math.floor(x), j = Math.floor(y), fx = suave(x - i), fy = suave(y - j); const a = hash3(i, j, s), b = hash3(i + 1, j, s), c = hash3(i, j + 1, s), d = hash3(i + 1, j + 1, s); return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy; }
  /** fBm: 4 oitavas (frequência ×2, amplitude ×0,5), normalizado a 0..1. */
  function fbm(x, y, s) { let t = 0, n = 0, a = 1, f = 1; for (let o = 0; o < 4; o++) { t += a * ruido(x * f, y * f, s + o * 101); n += a; a *= 0.5; f *= 2; } return t / n; }

  // ─────────────────────────── configuração (no mapa) ───────────────────────────
  const mapaAlvo = () => { const V = V3(); if (V && V._map && V._engine && V._container && V._container.isConnected) return V._map; const M = MV(); return (M && M._map) || null; };
  function cfgDe(m) { const c = Object.assign({}, PADRAO, (m && m.mundoProcedural) || {}); c.raio = cl(Math.round(+c.raio || 1), 1, 3); c.quadra = cl(+c.quadra || 80, 60, 140); c.densidade = cl(+c.densidade, 0, 1); return c; }
  const copias = (m) => { const out = [m]; [MV() && MV()._map, V3() && V3()._map].forEach((x) => { if (x && x !== m && x.id === m.id && out.indexOf(x) < 0) out.push(x); }); return out; };
  function gravarCfg(m, patch) { copias(m).forEach((mm) => { mm.mundoProcedural = Object.assign({}, cfgDe(mm), (mm.mundoProcedural || {}), patch); if (!mm.mundoProcedural.gerados) mm.mundoProcedural.gerados = {}; }); agendarSalvar(m); }
  const gerados = (m) => { if (!m.mundoProcedural) m.mundoProcedural = Object.assign({}, PADRAO); if (!m.mundoProcedural.gerados) m.mundoProcedural.gerados = {}; return m.mundoProcedural.gerados; };

  // ─────────────────────────── grade global ───────────────────────────
  const larg = (k, s) => (((k % 5) + 5) % 5 === (s % 5 + 5) % 5 ? AV : RUA);   /* uma linha em cada 5 é avenida (a semente desloca qual) */
  const passo = (c) => c.quadra + RUA;
  /** Zona da quadra (k, l) pelo ruído. */
  function zona(c, k, l) {
    const P = passo(c), bx = (k + 0.5) * P, by = (l + 0.5) * P, s = c.semente | 0;
    let U = fbm(bx / 700, by / 700, s) + (c.densidade - 0.5) * 0.35 + ({ cidade: 0.22, misto: 0, campo: -0.28 }[c.estilo] || 0);
    const I = fbm(bx / 520 + 37.1, by / 520 - 11.3, s + 7), h = hash3(k, l, s + 911);
    if (U > 0.36 && U < 0.6 && I > 0.72) return 'industrial';
    if (U > 0.36 && h < 0.05) return 'praca';
    if (U > 0.42 && h > 0.955) return 'especial';
    if (U > 0.68) return 'centro'; if (U > 0.55) return 'residencial'; if (U > 0.44) return 'bairro'; if (U > 0.37) return 'periferia';
    const F = fbm(bx / 300 + 5, by / 300 + 9, s + 13); return F > 0.6 ? 'morro' : F > 0.38 ? 'bosque' : 'campo';
  }
  const tipoOk = (t) => !!(OD.REG[t] || (window.ObjectTypes && ObjectTypes.get && ObjectTypes.get(t)));
  const md = (tipo, modelo) => { const d = OD.REG[tipo]; return d && d.modelos[modelo] ? d.modelos[modelo] : null; };

  /** Plano de um chunk: lista de { tipo, x, y, ex }. */
  function planejarChunk(c, ci, cj) {
    const P = passo(c), s = c.semente | 0, R = rng(Math.imul(ci, 73856093) ^ Math.imul(cj, 19349663) ^ s), out = [];
    const add = (tipo, x, y, ex) => { out.push({ tipo, x: +x.toFixed(2), y: +y.toFixed(2), ex: ex || {} }); };
    const k0 = ci * N, l0 = cj * N;
    for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) {
      const k = k0 + a, l = l0 + b, xk = k * P, yl = l * P, wv = larg(k, s), wh = larg(l, s + 3), wv1 = larg(k + 1, s), wh1 = larg(l + 1, s + 3);
      const zk = zona(c, k, l), urb = !/morro|bosque|campo/.test(zk);
      /* cruzamento (k, l) */
      add('via-urbana', xk, yl, { modelo: 'cruzamento', largura: wv, profundidade: wh });
      /* rua horizontal na linha l, de k a k+1; vertical na linha k, de l a l+1 */
      const xa = xk + wv / 2, xb = (k + 1) * P - wv1 / 2, ya = yl + wh / 2, yb = (l + 1) * P - wh1 / 2;
      add('via-urbana', (xa + xb) / 2, yl, { modelo: wh > RUA ? 'avenida' : 'rua', largura: +(xb - xa).toFixed(2), profundidade: wh, angulo: 0 });
      add('via-urbana', xk, (ya + yb) / 2, { modelo: wv > RUA ? 'avenida' : 'rua', largura: +(yb - ya).toFixed(2), profundidade: wv, angulo: PI / 2 });
      /* semáforos no cruzamento de duas avenidas (ou, na cidade, às vezes) */
      if (c.postes && (wv > RUA && wh > RUA || (urb && hash3(k, l, s + 5) < 0.18))) {
        add('semaforo', xk + wv / 2 + 1.5, yl - (wh / 2 + 1), { modelo: 'veicular', angulo: 0 }); add('semaforo', xk - (wv / 2 + 1.5), yl + wh / 2 + 1, { modelo: 'veicular', angulo: PI });
        add('semaforo', xk - (wv / 2 + 1), yl - (wh / 2 + 1), { modelo: 'pedestre' }); add('semaforo', xk + wv / 2 + 1, yl + wh / 2 + 1, { modelo: 'pedestre' });
      }
      /* postes, árvores de calçada, carros e pedestres ao longo dos dois trechos */
      [[xa, yl, xb, yl, wh, 0], [xk, ya, xk, yb, wv, PI / 2]].forEach(([x0, y0, x1, y1, D, ang], ti) => {
        const len = Math.hypot(x1 - x0, y1 - y0), ux = (x1 - x0) / len, uy = (y1 - y0) / len, nx = -uy, ny = ux, p = (t, o) => [x0 + ux * t + nx * o, y0 + uy * t + ny * o];
        if (c.postes && (urb || ti === 0)) for (let t = 8, q = 0; t < len - 6; t += 32, q++) { const sd = q % 2 ? 1 : -1, [x, y] = p(t, sd * (D / 2 - 1.1)); add('poste', x, y, { modelo: D > RUA ? 'curvo_led' : 'reto', angulo: ang + (sd < 0 ? PI / 2 : -PI / 2) }); }
        if (c.arvores && D > RUA) for (let t = 20; t < len - 10; t += 24) [-1, 1].forEach((sd) => { const [x, y] = p(t, sd * (D / 2 - 1.6)); add('arvore-urbana', x, y, { modelo: hash3(Math.round(x), Math.round(y), s) < 0.5 ? 'ipe' : 'sibipiruna' }); });
        const fx = D > RUA ? [2.75, 6.25] : [1.75];
        if (c.carros && urb && R() < 0.35) { const dir = R() < 0.5 ? 1 : -1, [x, y] = p(len * (0.3 + 0.4 * R()), dir * fx[fx.length - 1]); add('carro', x, y, { modelo: ['hatch', 'sedan', 'suv', 'popular', 'taxi', 'kombi', 'caminhao_carga'][Math.floor(R() * 7)], angulo: ang + (dir < 0 ? PI : 0), veiculo: { autonomo: true } }); }
        if (c.pedestres && urb && R() < 0.3) { const sd = R() < 0.5 ? 1 : -1, [x, y] = p(len * 0.5, sd * (D / 2 - 1.5)); add('pedestre', x, y, { modelo: ['azul', 'vermelha', 'verde', 'amarela', 'branca'][Math.floor(R() * 5)], angulo: ang + (R() < 0.5 ? 0 : PI) }); }
      });
      /* a quadra */
      quadra(c, add, R, zk, xk + wv / 2, (k + 1) * P - wv1 / 2, yl + wh / 2, (l + 1) * P - wh1 / 2, k, l);
    }
    return out;
  }
  /** Conteúdo de uma quadra (retângulo livre entre as ruas: x0..x1 × y0..y1). Frente dos prédios para a rua mais próxima. */
  function quadra(c, add, R, zk, x0, x1, y0, y1, k, l) {
    const W = x1 - x0, D = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, s = c.semente | 0;
    /* 4 lotes (2 × 2); lote (ia, ja): frente para o norte (ja = 0: −y, ângulo π) ou para o sul (ja = 1: +y, ângulo 0) */
    const lotes = []; for (let ia = 0; ia < 2; ia++) for (let ja = 0; ja < 2; ja++) lotes.push({ ia, ja, x: x0 + W * (ia + 0.5) / 2, y: y0 + D * (ja + 0.5) / 2, w: W / 2, d: D / 2, ang: ja ? 0 : PI, fy: ja ? 1 : -1 });
    const noLote = (L, tipo, modelo, recuo, ex) => { const m = md(tipo, modelo); if (!m || Math.max(m.w, m.d) > Math.min(L.w, L.d) - 2) return false; const y = L.y + L.fy * (L.d / 2 - m.d / 2 - (recuo || 3)); add(tipo, L.x, y, Object.assign({ modelo, angulo: L.ang }, ex || {})); return true; };
    const arvores = (n, raio) => { /* grade com tremor (aproximação barata do disco de Poisson): uma árvore por célula, deslocada dentro dela */
      const cel = raio, nx = Math.max(1, Math.floor((W - 6) / cel)), ny = Math.max(1, Math.floor((D - 6) / cel));
      for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { if (R() > n) continue; add('arvore-urbana', x0 + 3 + (i + 0.2 + 0.6 * R()) * cel, y0 + 3 + (j + 0.2 + 0.6 * R()) * cel, { modelo: R() < 0.12 ? 'palmeira' : R() < 0.5 ? 'ipe' : 'sibipiruna' }); }
    };
    /* [269ª] "Quanto aos estilos das cidades da França, EUA e Brasil deve haver diversos modelos de construções": com uma arquitetura
     * escolhida, as quadras urbanas usam os prédios do país (od-predios-estilo.js); indústria, praças, campo e bosque seguem como antes */
    if (c.arquitetura && window.PrediosEstilo && PrediosEstilo.quadra(c, add, R, zk, x0, x1, y0, y1, k, l, { lotes, noLote, arvores })) return;
    if (zk === 'centro') {
      if (R() < 0.12 && md('predio-comercial', 'espelhado_40')) { add('predio-comercial', cx, cy, { modelo: 'espelhado_40', angulo: R() < 0.5 ? 0 : PI }); return; }
      lotes.forEach((L) => { if (R() < 0.15) return; noLote(L, 'predio-comercial', R() < 0.5 ? 'fume_12' : 'verde_20', 2); }); return;
    }
    if (zk === 'residencial') { lotes.forEach((L) => { const op = R(); if (op < 0.35) noLote(L, 'residencial-predio', R() < 0.5 ? 'r8' : 'r12', 3); else if (op < 0.65) noLote(L, 'predio-residencial', 'torre_16', 4); else if (op < 0.9) noLote(L, 'predio-residencial', 'bloco_8', 4); }); return; }
    if (zk === 'bairro' || zk === 'periferia') {
      const m = md('predio-residencial', 'sobrado'); if (!m) return; const prob = zk === 'bairro' ? 0.85 : 0.45;
      lotes.forEach((L) => { const n = Math.max(1, Math.floor((L.w - 2) / (m.w + 0.6))); for (let i = 0; i < n; i++) { if (R() > prob) continue; const x = L.x - L.w / 2 + 1 + (i + 0.5) * (L.w - 2) / n, y = L.y + L.fy * (L.d / 2 - m.d / 2 - 2); add('predio-residencial', x, y, { modelo: 'sobrado', angulo: L.ang }); } });
      if (zk === 'periferia' && c.arvores) arvores(0.25, 14); return;
    }
    if (zk === 'industrial') { const op = R() < 0.6 ? 'galpao_40' : 'fabrica_shed', m = md('galpao-industrial', op); if (m && Math.max(m.w, m.d) < Math.min(W, D) - 4) add('galpao-industrial', cx, cy, { modelo: op, angulo: R() < 0.5 ? 0 : PI }); return; }
    if (zk === 'praca') {
      const n = 4, pa = (Math.min(W, D) - 14) / (n - 1); for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) { if ((a === 1 || a === 2) && (b === 1 || b === 2)) continue; add('arvore-urbana', cx - (Math.min(W, D) - 14) / 2 + a * pa + (R() - 0.5) * 2, cy - (Math.min(W, D) - 14) / 2 + b * pa + (R() - 0.5) * 2, { modelo: R() < 0.4 ? 'ipe' : 'sibipiruna' }); }
      [-1, 1].forEach((sd) => add('banco_praca', cx + sd * 3.5, cy, { angulo: sd < 0 ? PI / 2 : -PI / 2 })); add('lixeira', cx + 6, cy + 3, { lixo: 20 }); return;
    }
    if (zk === 'especial') {
      const op = [['hospital', 'ubs'], ['posto-combustivel', 'pequeno'], ['escola-infantil', 'padrao'], ['igreja-moderna', 'padrao']][Math.floor(hash3(k, l, s + 3) * 4)];
      const m = md(op[0], op[1]); if (m && Math.max(m.w, m.d) < Math.min(W, D) - 4) add(op[0], cx, cy, { modelo: op[1], angulo: PI }); else lotes.forEach((L) => noLote(L, 'predio-residencial', 'sobrado', 2)); return;
    }
    if (zk === 'morro') { const h = 8 + R() * 10; add('terreno', cx, cy, { modelo: 'colinas', largura: +(W - 6).toFixed(1), profundidade: +(D - 6).toFixed(1), altura: +h.toFixed(1), terreno: { semente: Math.floor(hash3(k, l, s) * 997) } }); return; }
    if (zk === 'bosque') { if (c.arvores !== false) arvores(0.8, 9); return; }
    if (c.arvores !== false) arvores(0.12, 18);   /* campo aberto: árvores esparsas */
  }

  // ─────────────────────────── área do usuário (respeitada) ───────────────────────────
  /* Grade espacial (células de 20 m) com as caixas dos objetos e paredes do USUÁRIO (+3 m): um objeto gerado que encosta numa delas
     não é criado. Antes era a caixa de TUDO o que o usuário tinha — uma mesa na origem cortava 80 m de rua. */
  let _reserva = null; const CEL = 20;
  function reserva(m) {
    if (_reserva && _reserva.m === m && performance.now() - _reserva.t < 15000) return _reserva;
    const g = new Map(), caixas = [];
    const inc = (x0, y0, x1, y1) => { if (![x0, y0, x1, y1].every(Number.isFinite)) return; const b = { x0: x0 - 3, y0: y0 - 3, x1: x1 + 3, y1: y1 + 3 }; caixas.push(b); for (let i = Math.floor(b.x0 / CEL); i <= Math.floor(b.x1 / CEL); i++) for (let j = Math.floor(b.y0 / CEL); j <= Math.floor(b.y1 / CEL); j++) { const k = i + ',' + j; if (!g.has(k)) g.set(k, []); g.get(k).push(b); } };
    (m.objects || []).forEach((o) => { if (o.geradoPor === GER) return; const a = +o.angulo || 0, w = o.raio ? o.raio * 2 : (+o.largura || 1), d = o.raio ? o.raio * 2 : (+o.profundidade || +o.largura || 1); const hx = Math.abs(w / 2 * Math.cos(a)) + Math.abs(d / 2 * Math.sin(a)), hy = Math.abs(w / 2 * Math.sin(a)) + Math.abs(d / 2 * Math.cos(a)); inc(+o.x - hx, +o.y - hy, +o.x + hx, +o.y + hy); });
    (m.walls || []).forEach((w) => inc(Math.min(w.x1, w.x2) - 0.3, Math.min(w.y1, w.y2) - 0.3, Math.max(w.x1, w.x2) + 0.3, Math.max(w.y1, w.y2) + 0.3));
    _reserva = { m, t: performance.now(), g, n: caixas.length }; return _reserva;
  }
  function invadeReserva(rv, p) {
    if (!rv || !rv.n) return false; const d = OD.REG[p.tipo], mm = d && d.modelos[p.ex.modelo || d.padrao]; const w = +p.ex.largura || (mm && mm.w) || 2, dd = +p.ex.profundidade || (mm && mm.d) || 2, a = +p.ex.angulo || 0;
    const hx = Math.abs(w / 2 * Math.cos(a)) + Math.abs(dd / 2 * Math.sin(a)), hy = Math.abs(w / 2 * Math.sin(a)) + Math.abs(dd / 2 * Math.cos(a)), x0 = p.x - hx, x1 = p.x + hx, y0 = p.y - hy, y1 = p.y + hy;
    for (let i = Math.floor(x0 / CEL); i <= Math.floor(x1 / CEL); i++) for (let j = Math.floor(y0 / CEL); j <= Math.floor(y1 / CEL); j++) { const L = rv.g.get(i + ',' + j); if (L && L.some((b) => x1 > b.x0 && x0 < b.x1 && y1 > b.y0 && y0 < b.y1)) return true; }
    return false;
  }

  // ─────────────────────────── aplicar no mapa e no 3D ───────────────────────────
  function camadaDe(m) {
    let L = (m.layers || []).find((x) => x.mundoProc || x.nome === CAMADA); if (L) return L.id;
    if (window.Mapping && Mapping.addLayer) { L = Mapping.addLayer(m, CAMADA); if (L) { L.mundoProc = true; copias(m).forEach((mm) => { if (mm !== m && !(mm.layers || []).some((x) => x.id === L.id)) (mm.layers || (mm.layers = [])).push(Object.assign({}, L)); }); return L.id; } }
    return null;
  }
  function completar(p) { const d = OD.REG[p.tipo], mm = d && d.modelos[p.ex.modelo || d.padrao]; const ex = Object.assign({ elevacao: 0 }, p.ex); if (mm) { if (ex.largura == null) ex.largura = mm.w; if (ex.profundidade == null) ex.profundidade = mm.d; if (ex.altura == null) ex.altura = mm.h; if (!ex.modelo) ex.modelo = d.padrao; } return ex; }
  const FILA = []; let _tSalvar = 0, _salvarPend = null;
  function agendarSalvar(m) { _salvarPend = m; }
  function salvarJa() {
    const m = _salvarPend; if (!m) return; _salvarPend = null; _tSalvar = performance.now();
    try { if (window.Mapping && Mapping.recalcBounds) Mapping.recalcBounds(m); } catch (e) { /* ignora */ }
    try { const M = MV(); if (M && M._map === m && M._saveMap) M._saveMap('mundo procedural', { silencioso: true }); else if (window.DB && DB.saveMap) DB.saveMap(m); } catch (e) { console.warn('[MundoProc] gravar:', e); }
    try { const M = MV(); if (M && M._externoMudou) M._externoMudou(); } catch (e) { /* ignora */ }   /* a cópia 2D aberta passa a ver os mesmos objetos */
  }
  /** [270ª] grupo assado do Mundo procedural (o mesmo em todas as cópias do mapa) */
  function grupoAssado(m) {
    const ID = 'asg_mundoproc'; copias(m).forEach((mm) => { if (!Array.isArray(mm.assados)) mm.assados = []; if (!mm.assados.some((g) => g.id === ID)) mm.assados.push({ id: ID, nome: '🌍 Mundo procedural', cor: '#22c55e', criadoEm: new Date().toISOString() }); });
    try { if (window.Assador) Assador.sujo = true; } catch (e) { /* ignora */ } return ID;
  }
  /** Gera o chunk (ci, cj) no mapa m: objetos no mapa e na fila do 3D. Devolve o nº de objetos. */
  function gerarChunk(m, ci, cj) {
    const g = gerados(m), key = ci + ',' + cj; if (g[key] != null) return 0;
    const c = cfgDe(m), box = reserva(m), lay = camadaDe(m), plano = planejarChunk(c, ci, cj).filter((p) => tipoOk(p.tipo) && !invadeReserva(box, p));
    let n = 0;
    /* [270ª] "sobre ter milhares de objetos, todos os recursos de chunks, setores e demais controles foram desenvolvidos para melhorar a
     *  fluidez": o que o Mundo procedural gera (prédios, casas, árvores, postes…) entra ASSADO num grupo próprio ("🌍 Mundo procedural") —
     *  o Assador funde as malhas por material em células de 40 m e transforma os prédios repetidos em instâncias (InstancedMesh). Peças que
     *  não podem ser assadas (carros, semáforos, pedestres…) ficam como estão. Opção "Assar o que for gerado" no painel (padrão ligado). */
    const gidAs = c.assar !== false && window.Assador && Assador.assavel ? grupoAssado(m) : null;
    /* [379ª] num lote: cada objeto novo refazia os limites do mapa e a lista de todos os nomes (o tempo crescia com o quadrado do tamanho da cidade) */
    const montar = () => plano.forEach((p) => {
      const ex = Object.assign(completar(p), { geradoPor: GER, procChunk: key }); if (lay) ex.layerId = lay;
      if (gidAs && Assador.assavel(Object.assign({ tipo: p.tipo }, ex), 'object')) ex.assado = gidAs;
      ex.nome = ((OD.REG[p.tipo] && OD.REG[p.tipo].rotulo) || p.tipo) + ' (mundo ' + key + ')';
      const o = Mapping.addObject(m, p.x, p.y, p.tipo, ex); if (o) { FILA.push(o); n++; }
    });
    if (Mapping.emLote) Mapping.emLote(montar); else montar();
    copias(m).forEach((mm) => { gerados(mm)[key] = n; });
    if (window.ODTransito && ODTransito._reset) ODTransito._reset();
    agendarSalvar(m); return n;
  }
  /** Monta no 3D os objetos da fila (orçamento por quadro) sem reconstruir a cena. */
  function montarFila(eng, m) {
    if (!FILA.length || !eng || !eng._ready || !eng._group || typeof eng._buildOneObjectMesh !== 'function') return;
    const t0 = performance.now(), wf = eng.mode === 'wireframe'; let feitos = 0;
    /* com o carregamento progressivo (SceneStreamer) ligado, o objeto novo entra na fila dele por distância: longe da câmera espera, e o que
       fica longe depois é descarregado — o mesmo tratamento dos objetos que já estavam no mapa */
    const SS = window.SceneStreamer, ss = eng._ss; if (ss && !ss.usar && SS && SS.ativo && eng.mapData && (eng.mapData.objects || []).length > 250) ss.usar = true;
    while (FILA.length && performance.now() - t0 < 6) {
      const o = FILA.shift(); if (!(m.objects || []).includes(o)) continue;
      try {
        if (eng.mapData && eng.mapData.objects && eng.mapData.objects !== m.objects) eng.mapData.objects.push(o);
        if (ss && ss.usar && SS && SS.adiar(eng, o)) continue;   /* ficou na fila do carregamento por distância */
        const antes = eng._group.children.length; eng._buildOneObjectMesh(o, wf, 0x78c8ff); if (eng._applyObjMaterialOverride) eng._applyObjMaterialOverride(o, antes); feitos++;
      } catch (e) { console.warn('[MundoProc] montar', o.tipo, e); }
    }
    if (feitos) { try { if (wf && eng._addWireframeOcclusion) eng._addWireframeOcclusion(); if (eng.mode === 'hibrido' && eng._setupHybridMeshes) eng._setupHybridMeshes(); if (!FILA.length && eng._setupCullMeshes) eng._setupCullMeshes(); } catch (e) { /* ignora */ } EST.montados += feitos; }
  }
  /** Chunk da posição (x, y do mapa). */
  const chunkDe = (c, x, y) => { const T = passo(c) * N; return [Math.floor(x / T), Math.floor(y / T)]; };
  /** Próximo chunk que falta (anel a partir da câmera, Chebyshev ≤ raio) ou null. */
  function proximoQueFalta(m, x, y) {
    const c = cfgDe(m), [ci, cj] = chunkDe(c, x, y), g = gerados(m);
    for (let r = 0; r <= c.raio; r++) { let melhor = null, bd = 1e18; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (Math.max(Math.abs(a), Math.abs(b)) !== r || g[(ci + a) + ',' + (cj + b)] != null) continue; const T = passo(c) * N, dx = (ci + a + 0.5) * T - x, dy = (cj + b + 0.5) * T - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; melhor = [ci + a, cj + b]; } } if (melhor) return melhor; }
    return null;
  }
  /** Gera todos os chunks que faltam em volta de (x, y) — botão "Gerar em volta agora" (também no 2D). */
  function gerarEmVolta(m, x, y) { let n = 0, k = 0, nx; while ((nx = proximoQueFalta(m, x, y)) && k++ < 64) n += gerarChunk(m, nx[0], nx[1]); salvarJa(); return n; }
  /** Apaga tudo o que o mundo procedural gerou (em todas as cópias abertas do mapa). */
  async function remover(m) {
    let n = 0; FILA.length = 0;
    copias(m).forEach((mm) => { const ids = (mm.objects || []).filter((o) => o.geradoPor === GER).map((o) => o.id); n = Math.max(n, ids.length); ids.forEach((id) => Mapping.removeObject(mm, id)); if (mm.mundoProcedural) mm.mundoProcedural.gerados = {}; });
    if (window.ODTransito && ODTransito._reset) ODTransito._reset();
    const V = V3(); if (V && V._engine && V._map && copias(m).indexOf(V._map) >= 0 && V._afterMapMutated) { try { await V._afterMapMutated(); } catch (e) { console.warn('[MundoProc] 3D:', e); } } else { _salvarPend = m; salvarJa(); }
    return n;
  }

  // ─────────────────────────── por quadro ───────────────────────────
  const EST = { montados: 0, t: 0, chunk: null };
  function quadro(dt, view) {
    const V = view || V3(); if (!V || !V._engine || !V._map || !V._camera) return; const m = V._map, c = cfgDe(m);
    montarFila(V._engine, m);
    const ag = performance.now();
    if (_salvarPend && ag - _tSalvar > 4000 && !FILA.length) salvarJa();
    if (!c.ativo || !c.avancar || FILA.length > 40 || ag - EST.t < 250) return; EST.t = ag;
    EST.chunk = chunkDe(c, V._camera.x, V._camera.z);
    const nx = proximoQueFalta(m, V._camera.x, V._camera.z); if (nx) gerarChunk(m, nx[0], nx[1]);
    if (_jan && _jan.isConnected && ag - (EST.tUi || 0) > 700) { EST.tUi = ag; renderStatus(); }
  }

  // ─────────────────────────── painel ───────────────────────────
  let _jan = null;
  function contar(m) { const g = gerados(m); return { chunks: Object.keys(g).length, objs: (m.objects || []).filter((o) => o.geradoPor === GER).length }; }
  function htmlStatus(m) {
    const c = cfgDe(m), k = contar(m), V = V3(), ch = V && V._camera ? chunkDe(c, V._camera.x, V._camera.z) : null;
    return '<b>' + (c.ativo ? (c.avancar ? '▶ gerando ao avançar' : '⏸ parado (fica o que já existe)') : '⛔ desligado') + '</b> · ' + k.chunks + ' pedaço(s) · ' + k.objs + ' objeto(s) gerado(s)' + (FILA.length ? ' · montando ' + FILA.length + ' no 3D…' : '') + (ch ? ' · você está no pedaço ' + ch.join(', ') : '') + (V && V._engine ? '' : ' · (abra o "Ver em 3D" para gerar andando)');
  }
  function renderStatus() { const m = mapaAlvo(), el = _jan && _jan.querySelector('[data-st]'); if (el && m) el.innerHTML = htmlStatus(m); }
  function htmlPainel(m) {
    const c = cfgDe(m), chk = (k, rot, tit) => '<label title="' + esc(tit || '') + '" style="display:flex;gap:6px;align-items:center"><input type="checkbox" data-k="' + k + '"' + (c[k] ? ' checked' : '') + '> ' + rot + '</label>';
    return '<div style="display:flex;flex-direction:column;gap:6px">'
      + chk('ativo', '<b>Gerar o mundo procedural neste mapa</b>', 'Desligado (padrão): nada é gerado. Ligado: o mundo vai sendo criado em volta da câmera no Ver em 3D.')
      + chk('avancar', '▶ Avançar a geração conforme se anda (desligado: fica só o que já foi gerado)', 'Ligado: ao andar/dirigir, os pedaços que faltam em volta da câmera são criados. Desligado: o mundo para de crescer e fica como está.')
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">'
      + '<label>Semente <span style="display:flex;gap:4px"><input type="number" data-n="semente" value="' + c.semente + '" style="width:100%"><button type="button" class="btn btn-sm" data-a="dado" title="Semente aleatória (vale para os pedaços que ainda não foram gerados)">🎲</button></span></label>'
      + '<label>Estilo <select data-n="estilo"><option value="cidade"' + (c.estilo === 'cidade' ? ' selected' : '') + '>Cidade grande</option><option value="misto"' + (c.estilo === 'misto' ? ' selected' : '') + '>Misto (cidade e campo)</option><option value="campo"' + (c.estilo === 'campo' ? ' selected' : '') + '>Campo (pouca cidade)</option></select></label>'
      + '<label title="Prédios típicos do país nas quadras urbanas (centro, residencial, bairro e periferia)">Arquitetura <select data-n="arquitetura">' + [['', 'Genérica (padrão)'], ['eua', '🇺🇸 EUA'], ['franca', '🇫🇷 França'], ['brasil', '🇧🇷 Brasil'], ['misto', 'Misto dos três']].map(([v, r]) => '<option value="' + v + '"' + ((c.arquitetura || '') === v ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>'
      + '<label>Densidade <input type="range" min="0" max="1" step="0.05" data-n="densidade" value="' + c.densidade + '"></label>'
      + '<label title="Quantos pedaços em volta da câmera (cada pedaço = 2 × 2 quadras)">Raio de geração <select data-n="raio">' + [1, 2, 3].map((r) => '<option value="' + r + '"' + (c.raio === r ? ' selected' : '') + '>' + r + ' (' + (2 * r + 1) + ' × ' + (2 * r + 1) + ' pedaços)</option>').join('') + '</select></label>'
      + '<label title="Lado da quadra (as ruas têm 13 m e as avenidas 23 m)">Quadra (m) <input type="number" min="60" max="140" step="5" data-n="quadra" value="' + c.quadra + '"></label><div></div></div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px">' + chk('postes', 'Postes e semáforos') + chk('arvores', 'Árvores (calçadas, praças, bosques)') + chk('assar', '🔥 Assar o que for gerado (mais fluido)', 'Prédios, casas, árvores e postes gerados entram assados (malhas fundidas por material em células de 40 m e instâncias para os repetidos). Vale para os pedaços gerados daqui em diante.') + chk('carros', 'Carros autônomos', 'Carros que dirigem sozinhos nas ruas geradas (custam processamento)') + chk('pedestres', 'Pedestres') + '</div>'
      + '<div data-st style="font-size:12px;opacity:.9">' + htmlStatus(m) + '</div>'
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn btn-primary btn-sm" data-a="volta" title="Gera agora todos os pedaços que faltam em volta da câmera (no 2D: em volta do personagem ou do centro da tela)">🌍 Gerar em volta agora</button><button type="button" class="btn btn-sm" data-a="remover" title="Apaga só o que o mundo procedural criou (camada 🌍 Mundo procedural)">🗑️ Remover o que foi gerado</button></div>'
      + '<div style="font-size:11px;opacity:.75;line-height:1.4">Vias numa grade global (uma linha em cada 5 é avenida), pedaços de 2 × 2 quadras gerados em anel a partir da câmera, zonas pelo ruído (centro, residencial, bairro, periferia, indústria, praças, campo, bosque, morros). Mesma semente = mesmo mundo. A área que você já ocupou no mapa é respeitada. Os objetos ficam na camada "🌍 Mundo procedural" (dá para esconder/bloquear) e são gravados com o mapa; mudar a semente ou o estilo vale para os pedaços ainda não gerados (para refazer tudo: Remover e gerar de novo).</div></div>';
  }
  function abrirPainel() {
    const m = mapaAlvo(); if (!m) { toast('Abra um mapa.'); return; } if (_jan) { _jan.remove(); _jan = null; }
    const j = _jan = document.createElement('div'); j.className = 'mundoProcJanela';
    j.style.cssText = 'position:fixed;right:16px;top:90px;z-index:10040;width:min(430px,94vw);max-height:80vh;overflow:auto;background:var(--panel-bg,#1f2430);color:var(--text,#e5e7eb);border:1px solid var(--border,#3a4250);border-radius:10px;box-shadow:0 12px 40px rgba(0,0,0,.45);padding:10px 12px;font:13px system-ui,sans-serif';
    j.innerHTML = '<div data-cab style="display:flex;align-items:center;gap:6px;cursor:move;margin-bottom:6px"><b>🌍 Mundo procedural</b><span style="flex:1"></span><button type="button" class="btn btn-sm" data-a="x" title="Fechar">✕</button></div><div data-corpo>' + htmlPainel(m) + '</div>';
    document.body.appendChild(j);
    const cab = j.querySelector('[data-cab]'); let arr = null;
    cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = j.getBoundingClientRect(); arr = { dx: e.clientX - r.left, dy: e.clientY - r.top }; j.style.right = 'auto'; cab.setPointerCapture(e.pointerId); });
    cab.addEventListener('pointermove', (e) => { if (!arr) return; j.style.left = Math.max(0, e.clientX - arr.dx) + 'px'; j.style.top = Math.max(0, e.clientY - arr.dy) + 'px'; });
    cab.addEventListener('pointerup', () => { arr = null; });
    ['pointerdown', 'mousedown', 'wheel', 'keydown', 'keyup'].forEach((ev) => j.addEventListener(ev, (e) => e.stopPropagation()));
    const redesenhar = () => { const mm = mapaAlvo(); if (mm) j.querySelector('[data-corpo]').innerHTML = htmlPainel(mm); };
    j.addEventListener('change', (e) => {
      const t = e.target, mm = mapaAlvo(); if (!mm) return;
      if (t.dataset.k) { gravarCfg(mm, { [t.dataset.k]: t.checked }); if (t.dataset.k === 'ativo' && t.checked) toast(V3() && V3()._engine ? '🌍 Mundo procedural ligado — ande para ver o mundo crescer.' : '🌍 Ligado — abra o "Ver em 3D" para gerar andando (ou "Gerar em volta agora").', 3000); }
      if (t.dataset.n) { const v = t.dataset.n === 'estilo' || t.dataset.n === 'arquitetura' ? t.value : +t.value;   /* [269ª] arquitetura é texto */ gravarCfg(mm, { [t.dataset.n]: v }); }
      renderStatus(); salvarJa();
    });
    j.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-a]'); if (!b) return; e.stopPropagation(); const a = b.dataset.a, mm = mapaAlvo();
      if (a === 'x') { j.remove(); _jan = null; return; } if (!mm) return;
      if (a === 'dado') { gravarCfg(mm, { semente: Math.floor(Math.random() * 1e6) }); redesenhar(); }
      if (a === 'volta') { const V = V3(), M = MV(); let x = 0, y = 0; if (V && V._engine && V._camera && V._map === mm) { x = V._camera.x; y = V._camera.z; } else if (M && M._personagem2D) { x = M._personagem2D.x; y = M._personagem2D.y; } else if (M && M._renderer && M._renderer.view) { const cv = M._renderer.canvas; const p = M._renderer.screenToWorld ? M._renderer.screenToWorld((cv && cv.clientWidth || 800) / 2, (cv && cv.clientHeight || 600) / 2) : null; if (p) { x = p.x; y = p.y; } }
        if (!cfgDe(mm).ativo) gravarCfg(mm, { ativo: true });
        const n = gerarEmVolta(mm, x, y); if (!(V && V._engine && V._map === mm)) { try { M && (M._redrawDirty = true); } catch (er) { /* ignora */ } } toast(n ? '🌍 ' + n + ' objeto(s) gerado(s) em volta.' : 'Nada novo: os pedaços em volta já existem.'); redesenhar(); }
      if (a === 'remover') { const n = await remover(mm); toast('🗑️ ' + n + ' objeto(s) do mundo procedural removido(s).'); redesenhar(); try { MV() && (MV()._redrawDirty = true); } catch (er) { /* ignora */ } }
    });
    return j;
  }

  // ─────────────────────────── instalação (botão no cabeçalho do 3D e ferramenta no 2D) ───────────────────────────
  function instalar() {
    const V = V3(); if (!V || !window.EnvironmentTimeSystem || !EnvironmentTimeSystem.porQuadro) return false;
    if (!instalar._q) { instalar._q = true; EnvironmentTimeSystem.porQuadro.push(quadro); }
    if (!V._mundoProcPatch) {
      V._mundoProcPatch = true;
      if (Array.isArray(V._FERRAMENTAS_CABECALHO) && !V._FERRAMENTAS_CABECALHO.includes('v3d-mundo-proc')) V._FERRAMENTAS_CABECALHO = V._FERRAMENTAS_CABECALHO.concat('v3d-mundo-proc');
      const mount = V.mount; V.mount = async function () {
        FILA.length = 0; _reserva = null;
        const r = await mount.apply(this, arguments);
        try { const c = this._container, bar = this._v3dTopbar || c, ref = (bar && (bar.querySelector('#v3d-assar') || bar.querySelector('#v3d-hud') || bar.querySelector('#v3d-subsolo'))) || document.getElementById('v3d-subsolo'); if (ref && !document.getElementById('v3d-mundo-proc')) { const b = document.createElement('button'); b.type = 'button'; b.className = 'icon-btn sm v3d-btn-ferr'; b.id = 'v3d-mundo-proc'; b.title = 'Mundo procedural: o mundo vai sendo criado conforme se anda (opcional)'; b.textContent = '🌍 Mundo'; ref.insertAdjacentElement('afterend', b); } } catch (e) { /* ignora */ }
        return r;
      };
      document.addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('#v3d-mundo-proc'); if (!b) return; e.stopPropagation(); abrirPainel(); }, true);
    }
    const M = MV(); if (M && Array.isArray(M.PTOOLS) && !M.PTOOLS.some((t) => t.id === 'mundo-proc')) {
      M.PTOOLS.push({ id: 'mundo-proc', icon: '🌍', label: 'Mundo', title: 'Mundo procedural: gerar o mundo em volta (cidade, bairros, campo) — opcional; no Ver em 3D ele cresce conforme se anda.' });
      if (typeof M._setPTool === 'function' && !M._mundoProcPatch) { M._mundoProcPatch = true; const s0 = M._setPTool; M._setPTool = function (tool) { if (tool === 'mundo-proc') { abrirPainel(); return; } return s0.apply(this, arguments); }; }
    }
    return true;
  }
  if (!instalar()) { const t = setInterval(() => { if (instalar()) clearInterval(t); }, 300); setTimeout(() => clearInterval(t), 20000); }
  document.addEventListener('DOMContentLoaded', instalar);
  window.MundoProcedural = { PADRAO, cfgDe, gravarCfg, planejarChunk, zona, gerarChunk, gerarEmVolta, proximoQueFalta, chunkDe, remover, abrirPainel, fbm, ruido, hash3, FILA, EST, GER };
})();
