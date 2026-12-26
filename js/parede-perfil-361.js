/* js/parede-perfil-361.js — [361ª, lote C] PAREDE: EDITOR DO PERFIL PELOS VÉRTICES (VISTA DE LADO), JANELA À PARTE, FACE A/B, ORBS NO 3D,
 * ABERTURAS ARRASTÁVEIS E LINHAS GUIA (window.ParedePerfil361).
 *
 * Pedidos (verbatim):
 *  • "Deve haver orbs nas pontas para controlar a modificação da forma da parede no 'Ver em 3D', no 'Modo Edição'. Deve haver uma sistemática
 *    simples para poder se definir o formato da parede em uma vista lateral, por controle de seus vértices. Essa sistemática deve ser ativada de
 *    algum jeito, com alguma tecla e também pela janela de propriedades. Naquele desenho representativo que aparece na janela de propriedades,
 *    deve ser possível clicar e arrastar os vértices. O segurar o shift deve servir para manter alinhado e múltiplos de 15 graus. Deve aparecer
 *    um desenho guia indicando os graus à partir de uma linha horizontal. Deve ser possível destacar esse desenho em uma janela à parte. Deve
 *    ser possível aumentar/diminuir essa janela [...]. No desenho deve aparecer quando a face está voltada para a tela. Deve ser possível olhar
 *    pelo outro lado [...] a representação da face B voltada para a tela."
 *  • "Deve haver linhas guia, assim como o objeto Viga. [...] Por padrão, fica habilitada."
 *  • "ao adicionar uma abertura, deve ser tão simples quanto é para o objeto viga. Deve ter as linhas guia para a parede. Os campos devem ser com
 *    vírgula (','), não com o ponto ('.'). [...] A linha guia deve ganhar um destaque diferente no exato campo em que se está em foco na janela de
 *    propriedades. No desenho de referência, deve ser possível clicar e arrastar uma abertura feita. Inclusive, quando a janela desse desenho
 *    representativo está destacado em uma janela à parte e redimensionada para ver melhor o desenho."
 *
 * COMO FUNCIONA
 *  • O desenho "📐 Topo inclinado e base das pontas" da janela da Parede virou um EDITOR (SVG): os 4 vértices (base e topo de cada ponta) se
 *    arrastam na vertical (encaixe de 1 cm); com Shift, a aresta (topo ou base) fica em múltiplos de 15° a partir da horizontal (0° = alinhada) —
 *    um transferidor tracejado aparece no outro vértice da aresta, com o ângulo atual. As aberturas (🕳️) também se arrastam (centro e base).
 *  • "Vendo a face A / B": a face voltada para a tela. Vendo a face A, a ponta 1 fica à DIREITA (a face A fica à esquerda de quem anda da ponta 1
 *    para a ponta 2 — quem olha para ela de frente vê a ponta 1 à sua direita); vendo a face B, à esquerda. O desenho espelha.
 *  • "⧉ Destacar": o mesmo editor numa janela à parte, arrastável e redimensionável (o desenho acompanha o tamanho). Tecla K: com uma parede
 *    selecionada no 2D, ou mirada no Modo Edição do 3D, abre/fecha essa janela.
 *  • Linhas guia (cotas) das aberturas: centro (da ponta 1), base, largura e altura — a do campo em foco fica AMARELA e mais grossa, as outras em
 *    ciano. Aparecem no desenho e no 3D (na face da parede). "📐 Linhas guia" (na própria seção) liga/desliga só nesta parede (padrão: ligadas).
 *  • No Ver em 3D (Modo Edição), com a janela da parede aberta ou o editor destacado: 4 orbs brancos nos vértices do perfil. Mire um, segure o
 *    botão esquerdo e mova a mira: a altura acompanha (o contorno novo aparece em amarelo); solte para aplicar. Shift: 15°. Tudo com Ctrl+Z.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const MV = () => window.MapView, V3 = () => window.View3D;
  const num = (v, d) => (v != null && v !== '' && Number.isFinite(+v) ? +v : d);
  const temFim = (w) => w && w.alturaFim359 != null && w.alturaFim359 !== '' && Number.isFinite(+w.alturaFim359);
  const baseDe = (w, k) => num(w && w[k === 0 ? 'baseIni360' : 'baseFim360'], 0);
  const vg = (v) => { const s = String(+(+v).toFixed(4)); return s.replace('.', ','); };
  const cmTxt = (v) => { const c = Math.round(v * 1000) / 10; return String(c).replace('.', ',') + ' cm'; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const COR_A = '#22d3ee', COR_B = '#fb923c';
  const comp = (w) => Math.hypot(w.x2 - w.x1, w.y2 - w.y1);
  /** os 4 pontos (t ao longo da parede a partir da ponta 1; v a partir da base da parede): 0 base p1, 1 base p2, 2 topo p2, 3 topo p1 */
  function pontos(w) { const L = comp(w), h = num(w.height, 2.6), h1 = temFim(w) ? Math.max(0, +w.alturaFim359) : h; return [[0, baseDe(w, 0)], [L, baseDe(w, 1)], [L, h1], [0, h]]; }
  /* ═════════ [375ª] vértices a mais e ângulos do topo e da base ═════════
     Pedido: "Sobre o objeto Parede, deve ser possível definir a inclinação do topo e a base por um ângulo em relação ao horizonte [...] E no desenho
     representativo, deve aparecer os dois ângulos, no mesmo estilo do desenho representativo da inclinação" e "deve ser possível, colocar mais vértices,
     transformando em um octógono, um trapézio ou outras formas geométricas". Os vértices a mais ficam em w.perfil375 (js/paredes-359.js). */
  const EX = (w, k) => (window.Paredes359 && Paredes359.extras375 ? Paredes359.extras375(w, k) : []);
  /** vértices a mais: [{ k: 'topo'|'base', i, p: [t, v] }] */
  function extras(w) { const out = []; ['base', 'topo'].forEach((k) => EX(w, k).forEach((p, i) => out.push({ k, i, p }))); return out; }
  function gravarExtras(w, k, L) { const L0 = Object.assign({}, w.perfil375 || {}); L = L.slice().sort((a, b) => a[0] - b[0]); if (L.length) L0[k] = L.map((p) => [+(+p[0]).toFixed(4), +(+p[1]).toFixed(4)]); else delete L0[k]; if (L0.topo || L0.base) w.perfil375 = L0; else delete w.perfil375; }
  /** contorno completo, da base (ponta 1 → 2) ao topo (2 → 1) */
  function contorno(w) { const P = pontos(w); return [P[0]].concat(EX(w, 'base'), [P[1], P[2]], EX(w, 'topo').reverse(), [P[3]]); }
  /** põe um vértice na linha (topo/base) mais perto de (t, v); devolve { k, i } */
  function inserirExtra(w, t, v, k0) {
    const L = comp(w); if (!(t > 0.02 && t < L - 0.02) || !window.Paredes359 || !Paredes359.linha375) return null; const yT = Paredes359.em375(Paredes359.linha375(w, 'topo'), t), yB = Paredes359.em375(Paredes359.linha375(w, 'base'), t), k = k0 || (Math.abs(v - yT) <= Math.abs(v - yB) ? 'topo' : 'base');
    const q = EX(w, k); if (q.some((p) => Math.abs(p[0] - t) < 0.02)) return null; const p = [Math.round(t * 100) / 100, +(k === 'topo' ? yT : yB).toFixed(4)]; q.push(p); gravarExtras(w, k, q); return { k, i: EX(w, k).findIndex((x) => Math.abs(x[0] - p[0]) < 1e-6) };
  }
  function removerExtra(w, k, i) { const q = EX(w, k); q.splice(i, 1); gravarExtras(w, k, q); }
  /** move um vértice a mais (encaixe de 1 cm; Shift: 15° com o vizinho mais próximo); fica entre os vizinhos e não cruza a outra linha */
  function moverExtra(w, k, i, t, v, shift) {
    const q = EX(w, k); if (!q[i]) return; const L = comp(w), P = pontos(w), a = i ? q[i - 1] : (k === 'topo' ? P[3] : P[0]), b = i < q.length - 1 ? q[i + 1] : (k === 'topo' ? P[2] : P[1]);
    t = Math.max(a[0] + 0.02, Math.min(b[0] - 0.02, Math.round(t * 100) / 100)); void L;
    if (shift) { const n = Math.abs(t - a[0]) < Math.abs(b[0] - t) ? a : b, dt = t - n[0], g = Math.round(Math.atan2(v - n[1], Math.abs(dt)) * 12 / Math.PI) * 15; v = n[1] + Math.abs(dt) * Math.tan(Math.max(-75, Math.min(75, g)) * Math.PI / 180); } else v = Math.round(v * 100) / 100;
    const o = Paredes359.em375(Paredes359.linha375(w, k === 'topo' ? 'base' : 'topo'), t); v = k === 'topo' ? Math.max(o, v) : Math.min(o, v); q[i] = [t, v]; gravarExtras(w, k, q);
  }
  /** inclinação da linha do topo ('topo') ou da base ('base'), de ponta a ponta, em graus com o horizonte (+ = sobe da ponta 1 para a 2) */
  const anguloLinha = (w, k) => { const P = pontos(w), a = k === 'topo' ? P[3] : P[0], b = k === 'topo' ? P[2] : P[1]; return Math.atan2(b[1] - a[1], Math.max(1e-6, comp(w))) * 180 / Math.PI; };
  /** gira o topo ou a base em torno do meio da extensão: uma ponta sobe o que a outra desce; não cruza a outra linha nem o zero da altura */
  function girarLinha(w, k, graus) {
    const L = comp(w), d = Math.tan(Math.max(-75, Math.min(75, graus)) * Math.PI / 180) * L / 2, P = pontos(w), A = k === 'topo' ? 3 : 0, B = k === 'topo' ? 2 : 1; let m = (P[A][1] + P[B][1]) / 2; const ex = EX(w, k), g0 = Math.tan(anguloLinha(w, k) * Math.PI / 180);
    if (k === 'topo') m = Math.max(m, P[0][1] + d, P[1][1] - d, 0.001 + d); let na = m - d, nb = m + d; if (k === 'base') { const s = Math.max(0, na - P[3][1], nb - P[2][1]); na -= s; nb -= s; }
    /* primeiro a ponta que se afasta da outra linha (setVertice limita uma pela outra) */
    P[A][1] = na; P[B][1] = nb; setVertice(w, A, na); setVertice(w, B, nb); const g1 = Math.tan(Math.atan2(nb - na, L)); if (ex.length) gravarExtras(w, k, ex.map((p) => [p[0], p[1] + (g1 - g0) * (p[0] - L / 2)]));
  }
  const guiasOn = (w) => !(w && w.guias361 === false);

  /* ───────────── estado de cada editor (painel ou janela) ───────────── */
  const EST = { vistaB: false, foco: null /* {i, k} */, sel: null /* índice da abertura */ };
  try { EST.vistaB = localStorage.getItem('perfil361.vista') === 'B'; } catch (e) { /* ignora */ }

  /** todas as cópias da parede (2D, 3D, motor) */
  function copias(id) { const out = []; [MV() && MV()._map, V3() && V3()._map, V3() && V3()._engine && V3()._engine.mapData].forEach((m) => { const x = m && (m.walls || []).find((q) => String(q.id) === String(id)); if (x && out.indexOf(x) < 0) out.push(x); }); return out; }
  const CAMPOS = ['height', 'alturaFim359', 'baseIni360', 'baseFim360', 'aberturas359', 'guias361', 'perfil375', 'faces375', 'inclinacao367'];   /* [375ª] + vértices a mais, giro das faces e inclinação */
  const foto = (w) => { const o = {}; CAMPOS.forEach((k) => { o[k] = w[k] === undefined ? undefined : JSON.parse(JSON.stringify(w[k])); }); return o; };
  function aplicarCampos(id, f) { copias(id).forEach((x) => CAMPOS.forEach((k) => { if (f[k] === undefined || f[k] === null) delete x[k]; else x[k] = JSON.parse(JSON.stringify(f[k])); })); }
  let tRefaz = 0;
  function refazer(id, rotulo, imediato) {
    const M = MV(), V = V3();
    try { if (M && M._map && (M._map.walls || []).some((x) => String(x.id) === String(id))) { M._redrawDirty = true; if (M._saveMap) M._saveMap(rotulo || 'Perfil da parede'); } } catch (e) { /* ignora */ }
    clearTimeout(tRefaz); const f = () => { try { if (V && V._engine && V._container && V._container.isConnected && V._map) { if (!(M && M._map === V._map) && V._map.id) DB.saveMap(V._map); V._rebuildScene && V._rebuildScene(); } } catch (e) { /* ignora */ } };
    if (imediato) f(); else tRefaz = setTimeout(f, 60);
  }
  function gravarComHistorico(w, rotulo, fn) {
    const id = w.id, antes = foto(w); fn(); const depois = foto(w); aplicarCampos(id, depois);
    if (JSON.stringify(antes) === JSON.stringify(depois)) return false;
    try { if (window.History && History.push) History.push({ label: rotulo, undo: () => { aplicarCampos(id, antes); refazer(id, rotulo, true); atualizarTodos(); }, redo: () => { aplicarCampos(id, depois); refazer(id, rotulo, true); atualizarTodos(); } }); } catch (e) { /* ignora */ }
    refazer(id, rotulo); atualizarTodos(); return true;
  }
  /** aplica o perfil (alturas dos 4 vértices) normalizando: topo da ponta 2 igual ao da ponta 1 → reto (sem alturaFim359) */
  function setVertice(w, k, v) {
    const P = pontos(w); P[k][1] = v;
    const b0 = P[0][1], b1 = P[1][1], h1 = P[2][1], h0 = P[3][1];
    w.height = Math.max(0.001, +h0.toFixed(4));   /* [362ª] altura 0 na ponta 1 vira 1 mm: em todo o app "altura 0" valia "altura padrão 2,6 m" */
    if (Math.abs(h1 - h0) < 1e-6) delete w.alturaFim359; else w.alturaFim359 = +h1.toFixed(4);
    if (Math.abs(b0) < 1e-6) delete w.baseIni360; else w.baseIni360 = +b0.toFixed(4);
    if (Math.abs(b1) < 1e-6) delete w.baseFim360; else w.baseFim360 = +b1.toFixed(4);
  }
  /** valor do vértice k ao arrastar para a altura `v` (encaixe de 1 cm; Shift = aresta em múltiplos de 15° a partir da horizontal) */
  function valorArraste(w, k, v, shift) {
    const P = pontos(w), L = Math.max(1e-6, comp(w)), par = { 0: 1, 1: 0, 2: 3, 3: 2 }[k], vp = P[par][1];
    let r;
    if (shift) { const dir = (k === 1 || k === 2) ? 1 : -1; let ang = Math.atan2((v - vp) * dir, L) * 180 / Math.PI; ang = Math.max(-75, Math.min(75, Math.round(ang / 15) * 15)); r = vp + dir * L * Math.tan(ang * Math.PI / 180); }
    else r = Math.round(v * 100) / 100;
    /* [362ª] "Em dois vértices verticais, deve ser possível chegar até 0, ou seja, um em cima do outro. Atualmente, acaba ficando limitado em
       '0,05'." — o topo pode encostar na base da mesma ponta (0 de distância), nunca passar dela */
    if (k === 3) r = Math.max(P[0][1], r); else if (k === 2) r = Math.max(P[1][1], r); else if (k === 0) r = Math.min(P[3][1], r); else r = Math.min(P[2][1], r);
    return +r.toFixed(4);
  }
  const anguloAresta = (w, k) => { const P = pontos(w), L = Math.max(1e-6, comp(w)), par = { 0: 1, 1: 0, 2: 3, 3: 2 }[k], d = (k === 1 || k === 2) ? (P[k][1] - P[par][1]) : (P[par][1] - P[k][1]); return Math.atan2(d, L) * 180 / Math.PI; };

  /* ───────────── desenho (SVG) ───────────── */
  function svg(w, Wpx, Hpx, drag) {
    const L = Math.max(0.05, comp(w)), P = pontos(w), ab = Array.isArray(w.aberturas359) ? w.aberturas359 : [];
    const ys = contorno(w).map((p) => p[1]).concat(ab.map((a) => num(a.y, 0) + num(a.h, 0.2)), [0]), mn = Math.min(...ys), mx = Math.max(...ys);
    const pad = 26, padB = 22, k = Math.min((Wpx - 2 * pad) / L, (Hpx - pad - padB) / Math.max(0.3, mx - mn));
    const ox = (Wpx - L * k) / 2, X = (t) => (EST.vistaB ? ox + t * k : ox + (L - t) * k), Y = (v) => Hpx - padB - (v - mn) * k;
    const corFace = EST.vistaB ? COR_B : COR_A;
    let s = '<svg class="pp361-svg" viewBox="0 0 ' + Wpx + ' ' + Hpx + '" width="100%" height="' + Hpx + '" style="display:block;touch-action:none;user-select:none;background:rgba(127,127,127,.08);border-radius:6px;border-bottom:3px solid ' + corFace + '">';
    s += '<line x1="4" x2="' + (Wpx - 4) + '" y1="' + Y(0) + '" y2="' + Y(0) + '" stroke="currentColor" stroke-opacity=".35" stroke-dasharray="3 3"/>';
    s += '<polygon class="pp361-pol" points="' + contorno(w).map((p) => X(p[0]) + ',' + Y(p[1])).join(' ') + '" fill="' + (EST.vistaB ? 'rgba(251,146,60,.16)' : 'rgba(34,211,238,.14)') + '" stroke="currentColor" stroke-opacity=".85"/>';
    ab.forEach((a, i) => { const t = num(a.t, 0), y = num(a.y, 0), l = Math.max(0.01, num(a.l, 0.2)), h = Math.max(0.01, num(a.h, 0.2)), xa = Math.min(X(t - l / 2), X(t + l / 2));
      s += '<rect class="pp361-ab" data-i="' + i + '" x="' + xa + '" y="' + Y(y + h) + '" width="' + l * k + '" height="' + h * k + '" fill="rgba(15,23,42,.75)" stroke="' + (EST.sel === i ? '#facc15' : '#94a3b8') + '" stroke-width="' + (EST.sel === i ? 2 : 1) + '" style="cursor:move"><title>Abertura ' + (i + 1) + ' — arraste (Shift: só na horizontal ou só na vertical)</title></rect>'; });
    /* cotas (linhas guia) da abertura em foco/selecionada */
    const iSel = EST.foco ? EST.foco.i : EST.sel;
    if (guiasOn(w) && iSel != null && ab[iSel]) {
      const a = ab[iSel], t = num(a.t, 0), y = num(a.y, 0), l = num(a.l, 0.2), h = num(a.h, 0.2), fk = EST.foco && EST.foco.i === iSel ? EST.foco.k : null;
      const cota = (x1, y1, x2, y2, on, txt, tx, ty) => { const c = on ? '#facc15' : '#22d3ee', sw = on ? 2.4 : 1.1; let r = '<line x1="' + x1 + '" y1="' + y1 + '" x2="' + x2 + '" y2="' + y2 + '" stroke="' + c + '" stroke-width="' + sw + '"' + (on ? '' : ' stroke-dasharray="4 3"') + '/>'; const vert = Math.abs(x1 - x2) < 0.5; [[x1, y1], [x2, y2]].forEach(([px, py]) => { r += vert ? '<line x1="' + (px - 4) + '" x2="' + (px + 4) + '" y1="' + py + '" y2="' + py + '" stroke="' + c + '" stroke-width="' + sw + '"/>' : '<line x1="' + px + '" x2="' + px + '" y1="' + (py - 4) + '" y2="' + (py + 4) + '" stroke="' + c + '" stroke-width="' + sw + '"/>'; }); if (txt) r += '<text x="' + tx + '" y="' + ty + '" font-size="' + (on ? 11 : 9.5) + '" font-weight="' + (on ? 700 : 400) + '" fill="' + c + '" text-anchor="middle">' + esc(txt) + '</text>'; return r; };
      const yCt = Y(y + h) - 8, yLin = Y(y + h) - 4;
      s += cota(X(0), yCt - 8, X(t), yCt - 8, fk === 't', 'centro ' + vg(t) + ' m', (X(0) + X(t)) / 2, yCt - 12);
      s += cota(X(t - l / 2), yLin, X(t + l / 2), yLin, fk === 'l', vg(l) + ' m', X(t), yLin - 3 - 12);
      const xr = Math.max(X(t - l / 2), X(t + l / 2)) + 8; s += cota(xr, Y(y), xr, Y(y + h), fk === 'h', vg(h) + ' m', xr + 22, (Y(y) + Y(y + h)) / 2 + 4);
      const xb = Math.min(X(t - l / 2), X(t + l / 2)) - 8; s += cota(xb, Y(0), xb, Y(y), fk === 'y', 'base ' + vg(y), xb - 26, (Y(0) + Y(y)) / 2 + 4);
    }
    /* transferidor (guia de ângulos) durante o arraste de um vértice */
    if (drag && drag.v != null) {
      const par = { 0: 1, 1: 0, 2: 3, 3: 2 }[drag.v], pc = P[par], cx = X(pc[0]), cy = Y(pc[1]), R = Math.min(70, L * k * 0.45), dirX = X(P[drag.v][0]) > cx ? 1 : -1;
      for (let g = -75; g <= 75; g += 15) { const a = g * Math.PI / 180, x2 = cx + dirX * R * Math.cos(a), y2 = cy - R * Math.sin(a); s += '<line x1="' + cx + '" y1="' + cy + '" x2="' + x2 + '" y2="' + y2 + '" stroke="#a78bfa" stroke-opacity="' + (g === 0 ? 0.9 : 0.35) + '" stroke-dasharray="2 3"/>' + (g % 30 === 0 ? '<text x="' + (cx + dirX * (R + 12) * Math.cos(a)) + '" y="' + (cy - (R + 12) * Math.sin(a) + 3) + '" font-size="8.5" fill="#a78bfa" text-anchor="middle">' + g + '°</text>' : ''); }
      const ang = anguloAresta(w, drag.v); s += '<text x="' + cx + '" y="' + (cy + 14) + '" font-size="11" font-weight="700" fill="#c4b5fd" text-anchor="middle">' + (Math.round(ang * 10) / 10).toString().replace('.', ',') + '°' + (drag.shift ? ' (Shift: 15°)' : '') + '</text>';
    }
    const CORV = ['#22c55e', '#22c55e', '#f59e0b', '#f59e0b'], NOME = ['base da ponta 1', 'base da ponta 2', 'topo da ponta 2', 'topo da ponta 1'];
    P.forEach((p, i) => { s += '<circle class="pp361-v" data-v="' + i + '" cx="' + X(p[0]) + '" cy="' + Y(p[1]) + '" r="' + (drag && drag.v === i ? 8 : 6) + '" fill="' + CORV[i] + '" stroke="#0f172a" stroke-width="1.5" style="cursor:ns-resize"><title>' + NOME[i] + ': ' + vg(p[1]) + ' m — arraste (Shift: aresta em múltiplos de 15°)</title></circle>'; });
    P.forEach((p, i) => { const tx = X(p[0]) + ((X(p[0]) > Wpx / 2) ? 10 : -10); s += '<text x="' + tx + '" y="' + (Y(p[1]) + (i < 2 ? 12 : -5)) + '" font-size="9" fill="currentColor" fill-opacity=".8" text-anchor="' + (X(p[0]) > Wpx / 2 ? 'start' : 'end') + '">' + vg(p[1]) + '</text>'; });
    /* [375ª] vértices a mais (losangos azuis) e os dois mostradores de ângulo (topo e base), no mesmo desenho do giro de inclinação */
    extras(w).forEach((q) => { const x = X(q.p[0]), y = Y(q.p[1]), r = drag && drag.x && drag.x.k === q.k && drag.x.i === q.i ? 8 : 6; s += '<path class="pp361-x" data-x="' + q.k + ':' + q.i + '" d="M' + x + ' ' + (y - r) + 'L' + (x + r) + ' ' + y + 'L' + x + ' ' + (y + r) + 'L' + (x - r) + ' ' + y + 'Z" fill="#38bdf8" stroke="#0f172a" stroke-width="1.5" style="cursor:move"><title>Vértice a mais: a ' + vg(q.p[0]) + ' m da ponta 1, altura ' + vg(q.p[1]) + ' m — arraste; duplo clique tira</title></path>'; });
    if (window.R367a && R367a.mostrador && !(drag && drag.v != null)) { const M = (g, y, t) => '<g><title>' + t + '</title>' + R367a.mostrador(EST.vistaB ? g : -g).replace('<svg class="inc367"', '<svg class="inc367" x="' + (Wpx / 2 - 14) + '" y="' + y + '"').replace(/<title>[^<]*<\/title>/, '') + '</g>'; const yt = (Y(P[3][1]) + Y(P[2][1])) / 2, yb = (Y(P[0][1]) + Y(P[1][1])) / 2; if (yb - yt > 84) { s += M(anguloLinha(w, 'topo'), yt + 2, 'Ângulo do topo com o horizonte') + M(anguloLinha(w, 'base'), yb - 42, 'Ângulo da base com o horizonte'); } else s += '<text x="' + (Wpx / 2) + '" y="' + ((yt + yb) / 2 + 4) + '" font-size="10" fill="#a78bfa" text-anchor="middle">topo ' + vg(Math.round(anguloLinha(w, 'topo') * 10) / 10) + '° · base ' + vg(Math.round(anguloLinha(w, 'base') * 10) / 10) + '°</text>'; }
    s += '<text x="' + X(0) + '" y="' + (Hpx - 5) + '" font-size="9.5" fill="currentColor" text-anchor="middle">ponta 1</text><text x="' + X(L) + '" y="' + (Hpx - 5) + '" font-size="9.5" fill="currentColor" text-anchor="middle">ponta 2</text>';
    s += '<text x="' + (Wpx / 2) + '" y="13" font-size="10.5" font-weight="700" fill="' + corFace + '" text-anchor="middle">Vendo a face ' + (EST.vistaB ? 'B' : 'A') + ' · ' + vg(L) + ' m</text>';
    return s + '</svg>';
  }
  /** HTML da seção (painel) ou da janela */
  function html(w, ondeJanela) {
    return '<div class="pp361" data-w="' + esc(w.id) + '"' + (ondeJanela ? ' data-jan="1"' : '') + '>'
      + '<div class="pp361-desenho" style="margin:2px 0 4px"></div>'
      + '<div style="display:flex;gap:4px;flex-wrap:wrap;align-items:center;margin-bottom:4px">'
      + '<button type="button" class="btn secondary sm" data-pp361="vista" title="Olhar pelo outro lado: a face voltada para a tela troca (o desenho espelha)">👁 Ver a face ' + (EST.vistaB ? 'A' : 'B') + '</button>'
      + (ondeJanela ? '' : '<button type="button" class="btn secondary sm" data-pp361="destacar" title="Abre este desenho numa janela à parte, arrastável e redimensionável (tecla K)">⧉ Destacar</button>')
      + '<label style="display:inline-flex;align-items:center;gap:4px;font-size:11.5px" title="Linhas guia (cotas) das aberturas no desenho e no 3D — só nesta parede. Padrão: ligadas."><input type="checkbox" data-pp361="guias" style="width:auto"' + (guiasOn(w) ? ' checked' : '') + '> 📐 Linhas guia</label>'
      + '</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;margin-bottom:4px"><label class="map-panel-field" style="margin:0" title="Ângulo da linha do topo com o horizonte. + sobe da ponta 1 para a ponta 2. Gira no meio da extensão; as alturas das pontas acompanham (e o contrário também)."><span>Topo (°)</span><input type="text" inputmode="decimal" data-ang375="topo" value="' + vg(+anguloLinha(w, 'topo').toFixed(2)) + '"></label><label class="map-panel-field" style="margin:0" title="Ângulo da linha da base com o horizonte. + sobe da ponta 1 para a ponta 2."><span>Base (°)</span><input type="text" inputmode="decimal" data-ang375="base" value="' + vg(+anguloLinha(w, 'base').toFixed(2)) + '"></label></div>'
      + '<div style="font-size:10.5px;opacity:.7;margin-bottom:4px">Arraste os vértices (Shift: 15°) e as aberturas. Duplo clique numa borda cria um vértice; num vértice azul, tira. No 3D (Modo Edição) os orbs fazem o mesmo.</div></div>';
  }
  /* ───────────── ligar um editor (painel ou janela) ───────────── */
  function achar(id) { const M = MV(), V = V3(); for (const C of [V, M]) { const m = C && C._map; const x = m && (m.walls || []).find((q) => String(q.id) === String(id)); if (x) return x; } return null; }
  function desenhar(box, drag) {
    const w = achar(box.dataset.w), alvo = box.querySelector('.pp361-desenho'); if (!w || !alvo) return;
    const Wpx = Math.max(180, Math.round(alvo.clientWidth || 240)), Hpx = box.dataset.jan ? Math.max(140, Math.round((box.clientHeight || 300) - 60)) : 150;
    alvo.innerHTML = svg(w, Wpx, Hpx, drag || box._drag);
  }
  function atualizarTodos() { document.querySelectorAll('.pp361').forEach((b) => { if (!b._drag) desenhar(b); }); }
  function ligar(box) {
    if (!box || box._pp361) return; box._pp361 = true;
    const id = box.dataset.w;
    ['pointerdown', 'mousedown', 'click', 'keydown', 'wheel'].forEach((t) => box.addEventListener(t, (e) => e.stopPropagation()));
    box.addEventListener('click', (e) => {
      const b = e.target.closest('[data-pp361]'); if (!b) return; const a = b.dataset.pp361;
      if (a === 'vista') { EST.vistaB = !EST.vistaB; try { localStorage.setItem('perfil361.vista', EST.vistaB ? 'B' : 'A'); } catch (er) { /* ignora */ } document.querySelectorAll('.pp361 [data-pp361="vista"]').forEach((x) => { x.textContent = '👁 Ver a face ' + (EST.vistaB ? 'A' : 'B'); }); atualizarTodos(); }
      else if (a === 'destacar') abrirJanela(id);
    });
    box.querySelectorAll('[data-ang375]').forEach((el) => el.addEventListener('change', () => { const w = achar(id), v = parseFloat(String(el.value).replace(',', '.')); if (!w || !Number.isFinite(v)) return; const k = el.dataset.ang375; gravarComHistorico(w, '📐 Ângulo ' + (k === 'topo' ? 'do topo' : 'da base') + ' da parede', () => girarLinha(w, k, v)); sincronizarCampos(id); }));
    box.querySelector('[data-pp361="guias"]')?.addEventListener('change', (e) => { const w = achar(id); if (w) gravarComHistorico(w, e.target.checked ? '📐 Linhas guia da parede' : 'Sem linhas guia na parede', () => { if (e.target.checked) delete w.guias361; else w.guias361 = false; }); document.querySelectorAll('.pp361[data-w="' + id + '"] [data-pp361="guias"]').forEach((x) => { x.checked = e.target.checked; }); });
    const alvo = box.querySelector('.pp361-desenho');
    const ponto = (ev) => { const sv = alvo.querySelector('svg'); const r = sv.getBoundingClientRect(), vb = sv.viewBox.baseVal; return { x: (ev.clientX - r.left) * vb.width / r.width, y: (ev.clientY - r.top) * vb.height / r.height, sv }; };
    alvo.addEventListener('pointerdown', (ev) => {
      const w = achar(id); if (!w) return; const vEl = ev.target.closest('.pp361-v'), xEl = ev.target.closest('.pp361-x'), aEl = ev.target.closest('.pp361-ab'); if (!vEl && !aEl && !xEl) return;
      ev.preventDefault(); try { alvo.setPointerCapture(ev.pointerId); } catch (er) { /* ignora */ }
      const sv = alvo.querySelector('svg'), vb = sv.viewBox.baseVal, L = Math.max(0.05, comp(w)), P = pontos(w), ab = Array.isArray(w.aberturas359) ? w.aberturas359 : [];
      const ys = contorno(w).map((p) => p[1]).concat(ab.map((a) => num(a.y, 0) + num(a.h, 0.2)), [0]), mn = Math.min(...ys), mx = Math.max(...ys), pad = 26, padB = 22, k = Math.min((vb.width - 2 * pad) / L, (vb.height - pad - padB) / Math.max(0.3, mx - mn));
      const ox = (vb.width - L * k) / 2, T = (x) => (EST.vistaB ? (x - ox) / k : L - (x - ox) / k), VV = (y) => (vb.height - padB - y) / k + mn;
      const antes = foto(w), p0 = ponto(ev);
      const d = box._drag = xEl ? { x: { k: xEl.dataset.x.split(':')[0], i: +xEl.dataset.x.split(':')[1] }, antes, shift: ev.shiftKey } : vEl ? { v: +vEl.dataset.v, antes, shift: ev.shiftKey } : { a: +aEl.dataset.i, antes, t0: num(ab[+aEl.dataset.i].t, 0), y0: num(ab[+aEl.dataset.i].y, 0), p0 };
      if (d.a != null) { EST.sel = d.a; }
      const mover = (e2) => {
        const p = ponto(e2), wv = achar(id); if (!wv) return; d.shift = e2.shiftKey;
        if (d.v != null || d.x) { if (d.x) moverExtra(wv, d.x.k, d.x.i, T(p.x), VV(p.y), e2.shiftKey); else setVertice(wv, d.v, valorArraste(wv, d.v, VV(p.y), e2.shiftKey)); copias(id).forEach((x) => { if (x !== wv) CAMPOS.forEach((c) => { if (wv[c] === undefined) delete x[c]; else x[c] = JSON.parse(JSON.stringify(wv[c])); }); }); }
        else { const L2 = comp(wv), lst = (wv.aberturas359 || []).map((q) => Object.assign({}, q)), a = lst[d.a]; if (!a) return; let dt = T(p.x) - T(d.p0.x), dy = VV(p.y) - VV(d.p0.y);
          if (e2.shiftKey) { if (Math.abs(dt) > Math.abs(dy)) dy = 0; else dt = 0; }
          const l = num(a.l, 0.2), h = num(a.h, 0.2); a.t = +Math.max(l / 2, Math.min(L2 - l / 2, Math.round((d.t0 + dt) * 100) / 100)).toFixed(4); a.y = +Math.max(0, Math.round((d.y0 + dy) * 100) / 100).toFixed(4); void h;
          copias(id).forEach((x) => { x.aberturas359 = lst.map((q) => Object.assign({}, q)); }); }
        desenhar(box, d); try { if (MV()) MV()._redrawDirty = true; } catch (er) { /* ignora */ }
        sincronizarCampos(id);
      };
      const soltar = () => {
        alvo.removeEventListener('pointermove', mover); alvo.removeEventListener('pointerup', soltar); alvo.removeEventListener('pointercancel', soltar); box._drag = null;
        const wv = achar(id); if (!wv) return; const depois = foto(wv);
        if (JSON.stringify(depois) !== JSON.stringify(d.antes)) {
          const rot = d.v != null || d.x ? '📐 Perfil da parede (vértice)' : '🕳️ Mover abertura da parede';
          try { if (window.History && History.push) History.push({ label: rot, undo: () => { aplicarCampos(id, d.antes); refazer(id, rot, true); atualizarTodos(); sincronizarCampos(id); }, redo: () => { aplicarCampos(id, depois); refazer(id, rot, true); atualizarTodos(); sincronizarCampos(id); } }); } catch (er) { /* ignora */ }
          refazer(id, rot);
        }
        atualizarTodos();
      };
      alvo.addEventListener('pointermove', mover); alvo.addEventListener('pointerup', soltar); alvo.addEventListener('pointercancel', soltar);
      desenhar(box, d);
    });
    /* [375ª] duplo clique: cria um vértice na borda (topo ou base) mais perto; em cima de um vértice azul, tira */
    alvo.addEventListener('dblclick', (ev) => {
      const w = achar(id); if (!w) return; ev.preventDefault(); const xEl = ev.target.closest('.pp361-x'); if (ev.target.closest('.pp361-v') || ev.target.closest('.pp361-ab')) return;
      if (xEl) { const [k, i] = xEl.dataset.x.split(':'); gravarComHistorico(w, 'Tirar vértice da parede', () => removerExtra(w, k, +i)); return; }
      const sv = alvo.querySelector('svg'), vb = sv.viewBox.baseVal, L = Math.max(0.05, comp(w)), ab = Array.isArray(w.aberturas359) ? w.aberturas359 : [], ys = contorno(w).map((p) => p[1]).concat(ab.map((a) => num(a.y, 0) + num(a.h, 0.2)), [0]), mn = Math.min(...ys), mx = Math.max(...ys), k = Math.min((vb.width - 52) / L, (vb.height - 48) / Math.max(0.3, mx - mn)), ox = (vb.width - L * k) / 2, q = ponto(ev);
      const t = EST.vistaB ? (q.x - ox) / k : L - (q.x - ox) / k, v = (vb.height - 22 - q.y) / k + mn; gravarComHistorico(w, 'Vértice novo na parede', () => { inserirExtra(w, t, v); });
    });
    desenhar(box);
  }
  /** campos da seção 📐/🕳️ (paredes-359) acompanham o arraste */
  function sincronizarCampos(id) {
    const w = achar(id); if (!w) return;
    document.querySelectorAll('.map2d-props-panel[data-panel-type="wall"]').forEach((pn) => {
      if (String(pn.dataset.entityId) !== String(id)) return; const box = pn.querySelector('.par359'); if (!box) return;
      const set = (sel, v) => { const el = box.querySelector(sel); if (el && document.activeElement !== el) el.value = v; };
      pn.querySelectorAll('[data-ang375]').forEach((el) => { if (document.activeElement !== el) el.value = vg(+anguloLinha(w, el.dataset.ang375).toFixed(2)); });
      set('.par359-fim', temFim(w) ? vg(+w.alturaFim359) : ''); set('.par360-b0', vg(baseDe(w, 0))); set('.par360-b1', vg(baseDe(w, 1)));
      const hIn = pn.querySelector('#wall-alt, #wall-height, input[data-campo="height"]');   /* [362ª] o campo é #wall-alt (o seletor antigo nunca achava: Altura não acompanhava o editor) */ if (hIn && document.activeElement !== hIn) hIn.value = String(+(+w.height).toFixed(4));
      (w.aberturas359 || []).forEach((a, i) => { const row = box.querySelector('.par359-ab[data-i="' + i + '"]'); if (!row) return; ['t', 'y', 'l', 'h'].forEach((k) => { const el = row.querySelector('[data-k="' + k + '"]'); if (el && document.activeElement !== el) el.value = vg(num(a[k], 0)); }); });
      box.dataset.assin = '';   /* a seção se refaz quando o foco sair (assinatura nova) */
    });
  }
  /* foco nos campos das aberturas → cota destacada (no desenho e no 3D) */
  document.addEventListener('focusin', (e) => { const inp = e.target, row = inp && inp.closest && inp.closest('.par359-ab'); if (row && inp.dataset.k) { EST.foco = { i: +row.dataset.i, k: inp.dataset.k }; EST.sel = EST.foco.i; atualizarTodos(); } }, true);
  document.addEventListener('focusout', (e) => { const inp = e.target, row = inp && inp.closest && inp.closest('.par359-ab'); if (row) setTimeout(() => { const a = document.activeElement; if (!(a && a.closest && a.closest('.par359-ab'))) { EST.foco = null; atualizarTodos(); } }, 0); }, true);

  /* ───────────── janela à parte ───────────── */
  let JAN = null;
  function abrirJanela(id) {
    if (JAN && JAN.isConnected) { if (JAN.dataset.w === String(id)) { JAN.remove(); JAN = null; return; } JAN.remove(); }
    const w = achar(id); if (!w) { try { Utils.toast('Selecione uma parede (2D) ou mire uma (3D, Modo Edição).', { type: 'warn' }); } catch (e) { /* ignora */ } return; }
    JAN = document.createElement('div'); JAN.id = 'pp361-jan'; JAN.dataset.w = String(id);
    JAN.style.cssText = 'position:fixed;left:calc(50% - 260px);top:90px;width:520px;height:380px;min-width:260px;min-height:220px;resize:both;overflow:hidden;z-index:2147482500;background:#0f172a;color:#e2e8f0;border:1px solid #334155;border-radius:12px;box-shadow:0 16px 40px rgba(0,0,0,.55);display:flex;flex-direction:column;font:13px system-ui,sans-serif';
    JAN.innerHTML = '<div data-cab style="display:flex;align-items:center;gap:6px;padding:7px 10px;border-bottom:1px solid #1e293b;cursor:move"><b style="flex:1">📐 Perfil da parede — ' + esc(w.nome || w.id) + '</b><button type="button" class="icon-btn sm" data-x title="Fechar (K)">✕</button></div><div data-corpo style="flex:1;padding:6px 10px;overflow:hidden;display:flex;flex-direction:column"></div>';
    document.body.appendChild(JAN);
    const corpo = JAN.querySelector('[data-corpo]'); corpo.innerHTML = html(w, true); const box = corpo.querySelector('.pp361'); box.style.cssText = 'flex:1;display:flex;flex-direction:column'; box.querySelector('.pp361-desenho').style.flex = '1';
    ligar(box);
    JAN.querySelector('[data-x]').addEventListener('click', () => { JAN.remove(); JAN = null; });
    ['pointerdown', 'keydown', 'wheel'].forEach((t) => JAN.addEventListener(t, (e) => e.stopPropagation()));
    const cab = JAN.querySelector('[data-cab]'); cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = JAN.getBoundingClientRect(), x0 = e.clientX, y0 = e.clientY; const mv = (ev) => { JAN.style.left = Math.max(0, r.left + ev.clientX - x0) + 'px'; JAN.style.top = Math.max(0, r.top + ev.clientY - y0) + 'px'; }; const up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); });
    try { new ResizeObserver(() => { if (box.isConnected && !box._drag) desenhar(box); }).observe(JAN); } catch (e) { /* ignora */ }
    return JAN;
  }

  /* ───────────── seção no painel da parede (substitui o desenho fixo da 360ª) ───────────── */
  function noPainel() {
    [MV(), V3()].forEach((M) => {
      const pn = M && M._wallPanelEl; if (!pn || !pn.isConnected || !M._map) return;
      const box359 = pn.querySelector('.par359'); if (!box359) return;
      const w = (M._map.walls || []).find((x) => String(x.id) === pn.dataset.entityId); if (!w) return;
      let box = box359.querySelector('.pp361');
      if (box && box.dataset.w === String(w.id)) return;
      if (box) box.remove();
      const velho = box359.querySelector('svg:not(.pp361-svg)'); const tmp = document.createElement('div'); tmp.innerHTML = html(w, false); box = tmp.firstChild;
      if (velho) velho.replaceWith(box); else { const t2 = box359.querySelectorAll('.map-panel-section-title')[1]; if (t2) box359.insertBefore(box, t2); else box359.appendChild(box); }
      ligar(box);
    });
  }
  setInterval(noPainel, 350); if (window.AoPainel332) try { AoPainel332(noPainel); } catch (e) { /* ignora */ }

  /* ───────────── tecla K ───────────── */
  function paredeAlvo() {
    const V = V3();
    if (V && V._engine && V._container && V._container.isConnected && V._modelarObjetosHabilitado) {
      /* [363ª D] "Para que o 'perfil (k)' funcione, uma parede deve estar selecionada. Atualmente, está ativado direto." — K só vale para a
       * parede SELECIONADA (Selecionar do Modo Edição) ou com a janela de propriedades aberta; mirar uma parede não basta mais. */
      try { const S = window.Edicao3DSelecao329 && Edicao3DSelecao329.SEL; const it = S && S.itens; const ks = it ? (it instanceof Map ? [...it.keys()] : (it instanceof Set ? [...it] : Object.keys(it))) : []; const k = ks.find((x) => String(x).indexOf('wall:') === 0); if (k) return String(k).slice(5); } catch (e) { /* ignora */ }
      const pn = V._wallPanelEl; if (pn && pn.isConnected && pn.style.display !== 'none') return pn.dataset.entityId;
      return null;
    }
    const M = MV(); if (!M || !M._map) return null;
    const R = M._renderer; if (R && R.selectedWallId) return R.selectedWallId;
    const sel = M._toolSelection && [...M._toolSelection].find((k) => String(k).indexOf('wall:') === 0); if (sel) return sel.slice(5);
    const pn = M._wallPanelEl; if (pn && pn.isConnected && pn.style.display !== 'none') return pn.dataset.entityId;
    return null;
  }
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || (e.key || '').toLowerCase() !== 'k' || e.repeat) return;
    const el = document.activeElement; if (el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable)) return;
    const id = paredeAlvo(); if (!id) { if (JAN && JAN.isConnected) { JAN.remove(); JAN = null; } return; }
    e.preventDefault(); abrirJanela(id);
  }, true);

  /* ───────────── 3D: orbs nos vértices + linhas guia das aberturas ───────────── */
  const O3 = { grupo: null, cena: null, esferas: [], drag: null, hover: null, id: null, guia: null, chaveGuia: '' };
  function paredeAtiva3D(V) {
    if (!V || !V._modelarObjetosHabilitado) return null;
    if (JAN && JAN.isConnected) return JAN.dataset.w;
    if (V._paredeVerts375 != null) return V._paredeVerts375;   /* [375ª] botão 🔵 Vértices da barra flutuante (js/ferramentas-3d-362.js) */
    const pn = V._wallPanelEl; if (pn && pn.isConnected && pn.style.display !== 'none' && pn.getClientRects().length) return pn.dataset.entityId;
    return null;
  }
  function geoParede(V, w) {
    const aP = (V._map && V._map.alturaPiso) || 2.8, L = comp(w), ux = (w.x2 - w.x1) / (L || 1), uz = (w.y2 - w.y1) / (L || 1), base = (w.piso || 0) * aP + num(w.elevacaoBase, 0);
    const nA = { x: uz, z: -ux }, e = Math.max(0.005, num(w.espessura, 0.12)) / 2;
    /* [375ª] parede inclinada: a altura e a normal giram junto (em torno da linha da base) */
    const g = (+w.inclinacao367 || 0) * Math.PI / 180, cg = Math.cos(g), sg = Math.sin(g), up = { x: -nA.x * sg, y: cg, z: -nA.z * sg }, nm = { x: nA.x * cg, y: sg, z: nA.z * cg };
    return { L, ux, uz, base, nA, nm, up, e, P: (t, v, off) => ({ x: w.x1 + ux * t + up.x * v + nm.x * (off || 0), y: base + up.y * v + nm.y * (off || 0), z: w.y1 + uz * t + up.z * v + nm.z * (off || 0) }) };
  }
  function limpar3D() { if (O3.grupo) O3.grupo.visible = false; if (O3.guia && O3.guia.parent) { O3.guia.parent.remove(O3.guia); O3.guia.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); } O3.guia = null; O3.chaveGuia = ''; }
  function update3D(V) {
    const eng = V && V._engine; if (!eng || !eng.THREE || !eng.scene) return;
    const id = paredeAtiva3D(V), w = id && (V._map.walls || []).find((x) => String(x.id) === String(id));
    if (!w) { limpar3D(); O3.drag = null; return; }
    const T = eng.THREE, G = geoParede(V, w);
    if (!O3.grupo || O3.cena !== eng.scene) { O3.grupo = new T.Group(); O3.grupo.name = 'perfil361-orbs'; O3.grupo.userData.semPick = true; O3.grupo.userData.semAssar = true; O3.cena = eng.scene; eng.scene.add(O3.grupo); O3.esferas = []; }
    const EXs = extras(w); while (O3.esferas.length > 4 + EXs.length) { const m = O3.esferas.pop(); O3.grupo.remove(m); m.geometry.dispose(); m.material.dispose(); }
    while (O3.esferas.length < 4 + EXs.length) { const m = new T.Mesh(new T.SphereGeometry(1, 14, 10), new T.MeshBasicMaterial({ color: 0xffffff, depthTest: false, depthWrite: false, transparent: true, opacity: 0.95 })); m.renderOrder = 999; m.raycast = () => {}; O3.grupo.add(m); O3.esferas.push(m); }
    O3.grupo.visible = true;
    if (O3.drag) seguir3D(V, eng, w, G);
    const P = pontos(w).concat(extras(w).map((q) => q.p)), cam = eng.camera3 ? eng.camera3.position : { x: 0, y: 0, z: 0 };
    P.forEach((p, k) => { const q = G.P(p[0], p[1], 0), m = O3.esferas[k], d = Math.hypot(cam.x - q.x, cam.y - q.y, cam.z - q.z), r = Math.min(0.35, Math.max(0.04, d * 0.016)); m.position.set(q.x, q.y, q.z); m.userData.r = r; const quente = O3.drag ? O3.drag.v === k : (O3.hover && O3.hover.k === k); m.scale.setScalar(quente ? r * 1.5 : r); m.material.color.setHex(quente ? 0xffe066 : k > 3 ? 0x38bdf8 : 0xffffff); });
    if (!O3.drag) O3.hover = document.pointerLockElement ? pick3D(eng, eng.centerRay(V._camera)) : null;
    guias3D(V, eng, w, G);
  }
  function pick3D(eng, ray) {
    const D = ray.dir, L = Math.hypot(D.x, D.y, D.z) || 1; let best = null;
    O3.esferas.forEach((m, k) => { const px = m.position.x - ray.origin.x, py = m.position.y - ray.origin.y, pz = m.position.z - ray.origin.z, t = (px * D.x + py * D.y + pz * D.z) / L; if (t <= 0) return; const d = Math.hypot(px - t * D.x / L, py - t * D.y / L, pz - t * D.z / L); if (d <= (m.userData.r || 0.1) * 2.2 && (!best || d < best.d)) best = { d, k }; });
    return best;
  }
  /** raio da mira × plano vertical da parede → altura (a partir da base da parede) */
  function alturaNaMira(V, eng, G) { const q = pontoNaMira(V, eng, G); return q && q.v; }
  /** [375ª] raio da mira × plano da parede (inclinada ou não) → { t: ao longo, v: altura } */
  function pontoNaMira(V, eng, G) {
    const ray = eng.centerRay(V._camera), D = ray.dir, q = G.P(0, 0, 0), n = G.nm, den = D.x * n.x + D.y * n.y + D.z * n.z; if (Math.abs(den) < 1e-3) { const v0 = alturaRasante(V, eng, G); return v0 == null ? null : { t: 0, v: v0 }; }
    const k = ((q.x - ray.origin.x) * n.x + (q.y - ray.origin.y) * n.y + (q.z - ray.origin.z) * n.z) / den; if (!(k > 0)) return null; const dx = ray.origin.x + D.x * k - q.x, dy = ray.origin.y + D.y * k - q.y, dz = ray.origin.z + D.z * k - q.z;
    return { t: dx * G.ux + dz * G.uz, v: dx * G.up.x + dy * G.up.y + dz * G.up.z };
  }
  function alturaRasante(V, eng, G) {
    const ray = eng.centerRay(V._camera), n = G.nA, den = ray.dir.x * n.x + ray.dir.z * n.z; let t;
    if (Math.abs(den) < 1e-4) { const q = G.P(0, 0, 0), dx = q.x - ray.origin.x, dz = q.z - ray.origin.z; t = Math.hypot(dx, dz) / (Math.hypot(ray.dir.x, ray.dir.z) || 1); }
    else { const q = G.P(0, 0, 0); t = ((q.x - ray.origin.x) * n.x + (q.z - ray.origin.z) * n.z) / den; }
    if (!(t > 0)) return null; return ray.origin.y + ray.dir.y * t - G.base;
  }
  function seguir3D(V, eng, w, G) {
    const d = O3.drag, pm = pontoNaMira(V, eng, G), v = pm && pm.v; if (v == null) return; const shift = !!O3.shift;
    if (d.x) { const a0 = JSON.stringify(w.perfil375); moverExtra(w, d.x.k, d.x.i, pm.t, v, shift); if (JSON.stringify(w.perfil375) === a0) return; copias(w.id).forEach((x) => { if (x !== w) CAMPOS.forEach((c) => { if (w[c] === undefined) delete x[c]; else x[c] = JSON.parse(JSON.stringify(w[c])); }); }); atualizarTodos(); try { if (MV()) MV()._redrawDirty = true; } catch (e) { /* ignora */ } d.mudou = true; return; }
    const nv = valorArraste(w, d.v, v + d.off, shift); d.off *= 0.8; if (Math.abs(d.off) < 1e-3) d.off = 0;
    if (Math.abs(nv - pontos(w)[d.v][1]) < 1e-5) return;
    setVertice(w, d.v, nv); copias(w.id).forEach((x) => { if (x !== w) CAMPOS.forEach((c) => { if (w[c] === undefined) delete x[c]; else x[c] = JSON.parse(JSON.stringify(w[c])); }); });
    atualizarTodos(); sincronizarCampos(w.id); try { if (MV()) MV()._redrawDirty = true; } catch (e) { /* ignora */ }
    d.mudou = true;
  }
  function guias3D(V, eng, w, G) {
    const T = eng.THREE, ab = Array.isArray(w.aberturas359) ? w.aberturas359 : [], iSel = EST.foco ? EST.foco.i : EST.sel, fk = EST.foco ? EST.foco.k : null;
    const chave = JSON.stringify([w.id, contorno(w), w.inclinacao367, ab, iSel, fk, guiasOn(w), !!O3.drag, w.x1, w.y1, w.x2, w.y2]);
    if (chave === O3.chaveGuia) return; if (O3.guia && O3.guia.parent) { O3.guia.parent.remove(O3.guia); O3.guia.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); }); } O3.guia = null; O3.chaveGuia = chave;
    const grp = new T.Group(); grp.name = 'perfil361-guias'; grp.userData = { pa361Marca: true, semPick: true, semAssar: true };
    const mat = (c, op) => new T.LineBasicMaterial({ color: c, depthTest: false, transparent: true, opacity: op || 0.95 });
    const linha = (pts, c, op) => { const l = new T.Line(new T.BufferGeometry().setFromPoints(pts.map((p) => new T.Vector3(p.x, p.y, p.z))), mat(c, op)); l.renderOrder = 1000; l.raycast = () => {}; l.frustumCulled = false; grp.add(l); };
    const P = pontos(w), off = G.e + 0.012;
    /* contorno do perfil (amarelo enquanto arrasta um orb) */
    const Ct = contorno(w); linha(Ct.concat([Ct[0]]).map((p) => G.P(p[0], p[1], off)), O3.drag ? 0xffe066 : 0x22d3ee, O3.drag ? 1 : 0.55);
    if (guiasOn(w) && iSel != null && ab[iSel]) {
      const a = ab[iSel], t = num(a.t, 0), y = num(a.y, 0), l = num(a.l, 0.2), h = num(a.h, 0.2);
      linha([[t - l / 2, y], [t + l / 2, y], [t + l / 2, y + h], [t - l / 2, y + h], [t - l / 2, y]].map(([tt, vv]) => G.P(tt, vv, off)), 0xfacc15, 1);
      const cota = (a1, b1, a2, b2, on) => linha([G.P(a1, b1, off), G.P(a2, b2, off)], on ? 0xffd166 : 0x22d3ee, on ? 1 : 0.6);
      cota(0, y + h + 0.12, t, y + h + 0.12, fk === 't'); cota(t - l / 2, y + h + 0.06, t + l / 2, y + h + 0.06, fk === 'l');
      cota(t + l / 2 + 0.08, y, t + l / 2 + 0.08, y + h, fk === 'h'); cota(t - l / 2 - 0.08, 0, t - l / 2 - 0.08, y, fk === 'y');
    }
    eng.scene.add(grp); O3.guia = grp;
    try { eng.requestRender && eng.requestRender(); } catch (e) { /* ignora */ }
  }
  function mouseDown3D(V, e) {
    const eng = V && V._engine, id = paredeAtiva3D(V); if (!eng || !id || !O3.grupo || !O3.grupo.visible || V._buildTool) return false;
    const w = (V._map.walls || []).find((x) => String(x.id) === String(id)); if (!w) return false; let h = pick3D(eng, eng.centerRay(V._camera)); const antes375 = foto(w);
    /* [375ª] Shift + clique perto do topo ou da base: vértice novo, já preso à mira; Alt + clique num vértice azul: tira */
    if (!h && e.shiftKey) { const q = pontoNaMira(V, eng, geoParede(V, w)); if (q && window.Paredes359 && q.t > 0 && q.t < comp(w)) { const dT = Math.abs(q.v - Paredes359.em375(Paredes359.linha375(w, 'topo'), q.t)), dB = Math.abs(q.v - Paredes359.em375(Paredes359.linha375(w, 'base'), q.t)); if (Math.min(dT, dB) < 0.3) { const n = inserirExtra(w, q.t, q.v, dT <= dB ? 'topo' : 'base'); if (n) { const j = extras(w).findIndex((x) => x.k === n.k && x.i === n.i); h = { k: 4 + j, novo: true }; } } } }
    if (!h) return false;
    if (h.k > 3 && e.altKey) { const q = extras(w)[h.k - 4]; if (q) gravarComHistorico(w, 'Tirar vértice da parede', () => removerExtra(w, q.k, q.i)); return true; }
    if (h.k > 3) { const q = extras(w)[h.k - 4]; if (!q) return false; O3.drag = { v: h.k, x: { k: q.k, i: q.i }, id: w.id, antes: antes375, off: 0, mudou: !!h.novo }; O3.shift = false; return true; }
    const G = geoParede(V, w), v = alturaNaMira(V, eng, G), P = pontos(w);
    O3.drag = { v: h.k, id: w.id, antes: foto(w), off: v == null ? 0 : P[h.k][1] - v }; O3.shift = e.shiftKey;
    return true;
  }
  function mouseUp3D(V) {
    const d = O3.drag; if (!d) return false; O3.drag = null;
    const w = achar(d.id); if (w && d.mudou) { const depois = foto(w), rot = '📐 Perfil da parede (orb no 3D)'; try { if (window.History && History.push) History.push({ label: rot, undo: () => { aplicarCampos(d.id, d.antes); refazer(d.id, rot, true); atualizarTodos(); sincronizarCampos(d.id); }, redo: () => { aplicarCampos(d.id, depois); refazer(d.id, rot, true); atualizarTodos(); sincronizarCampos(d.id); } }); } catch (e) { /* ignora */ } refazer(d.id, rot, true); }
    O3.chaveGuia = ''; return true;
  }
  window.addEventListener('keydown', (e) => { if (e.key === 'Shift') O3.shift = true; }, true); window.addEventListener('keyup', (e) => { if (e.key === 'Shift') O3.shift = false; }, true);
  /* ganchos no ciclo do 3D: o PisoCustomEdit já é chamado a cada quadro e no mousedown/mouseup do canvas travado */
  (function gancho(n) {
    const P = window.PisoCustomEdit; if (!P || !P.update3D) { if (n < 200) setTimeout(() => gancho(n + 1), 300); return; } if (P._pp361) return; P._pp361 = true;
    const u0 = P.update3D, d0 = P.mouseDown3D, m0 = P.mouseUp3D;
    P.update3D = function (v) { const r = u0.apply(this, arguments); try { update3D(v); } catch (e) { /* os orbs nunca derrubam o quadro */ } return r; };
    P.mouseDown3D = function (v, e) { try { if (mouseDown3D(v, e)) return true; } catch (er) { /* ignora */ } return d0.apply(this, arguments); };
    P.mouseUp3D = function (v) { let r = false; try { r = mouseUp3D(v); } catch (er) { /* ignora */ } return d0 && m0 ? (m0.apply(this, arguments) || r) : r; };
  })(0);

  window.ParedePerfil361 = { contorno, extras, inserirExtra, removerExtra, moverExtra, anguloLinha, girarLinha, geoParede, refazer, copias, pontos, setVertice, valorArraste, anguloAresta, svg, html, ligar, abrirJanela, EST, O3, update3D, mouseDown3D, mouseUp3D, atualizarTodos, gravarComHistorico, achar, vg };
})();
