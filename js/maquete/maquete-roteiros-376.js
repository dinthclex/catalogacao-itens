/* js/maquete/maquete-roteiros-376.js — [376ª] MAQUETES DE EXEMPLO, MONTADAS PEÇA POR PEÇA E AÇÃO POR AÇÃO (window.MaqueteRoteiros376)
 *
 * Pedido: "Sobre o objeto Maquete, coloque exemplo, detalhe mais a casa. Para cada exemplo, deve ser montado peça por peça e ação por ação (marcar
 * com a caneta, dobrar, cortar, passar cola, unir as partes etc). Caso não tenha os recursos para fazer, implemente. Use as ferramentas para fazer.
 * Será um teste de usabilidade do modo de edição do objeto Maquete. Deve ter bolas de isopor para representar planetas e pintar com tinta a base de
 * água, por exemplo. Palitos de churrasco, palitos de picole etc."
 *
 * Um exemplo é uma lista de passos { t: o que se faz, ops: [ações] }. As mesmas ações servem para duas coisas: a bancada as executa com as
 * ferramentas à vista (maquete-tocador-376.js) e o catálogo as executa sem animação para obter o objeto pronto (montar). Por isso o que aparece no
 * cenário é exatamente o que o passo a passo constrói. Medidas em milímetros nos roteiros; em metros nas peças.
 * AÇÕES: chapa, bola, haste, picole (pegar material) · riscar · cortar (num risco) · contorno (recorte que não encosta na borda) · vazar (recorte
 * livre de borda a borda) · dobrar · cola · unir (levar à pose e prender em outra peça) · pintar · escrever · copia · tirar (sobras).
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const G = () => window.MaqueteGeo366, R = Math.PI / 180, mm = (v) => v / 1000, pt = (p) => [p[0] / 1000, p[1] / 1000];
  /* ═════════ matrizes 4 × 4 por coluna, sem three.js ═════════ */
  const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + l] * b[c * 4 + k]; o[c * 4 + l] = s; } return o; };
  const ident = () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
  const invR = (m) => { const o = [m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0, 0, 0, 0, 1]; for (let l = 0; l < 3; l++) o[12 + l] = -(o[l] * m[12] + o[4 + l] * m[13] + o[8 + l] * m[14]); return o; };
  /** pose [x, y, z, ry, rx, rz] em mm e graus: primeiro rz, depois rx, depois ry */
  function pose(p) {
    const [x, y, z, ry = 0, rx = 0, rz = 0] = p, a = (g) => [Math.cos(g * R), Math.sin(g * R)], [cy, sy] = a(ry), [cx, sx] = a(rx), [cz, sz] = a(rz);
    const m = mul(mul([cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1], [1, 0, 0, 0, 0, cx, sx, 0, 0, -sx, cx, 0, 0, 0, 0, 1]), [cz, sz, 0, 0, -sz, cz, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); m[12] = mm(x); m[13] = mm(y); m[14] = mm(z); return m;
  }
  const ap = (m, x, y, z) => [m[0] * x + m[4] * y + m[8] * z + m[12], m[1] * x + m[5] * y + m[9] * z + m[13], m[2] * x + m[6] * y + m[10] * z + m[14]];

  /* ═════════ mesa: aplicar uma ação aos dados ═════════ */
  const acha = (L, id) => { const p = L.find((x) => x.id === id); if (!p) throw new Error('maquete: falta a peça ' + id); return p; };
  const filhos = (L, p) => L.filter((f) => f.pai === p.id).reduce((o, f) => o.concat([f], filhos(L, f)), []);
  function porPose(L, p, m) { const F = filhos(L, p), rel = F.map((f) => mul(invR(p.m), f.m)); p.m = m; F.forEach((f, i) => { f.m = mul(m, rel[i]); }); const pai = p.pai && L.find((x) => x.id === p.pai); if (pai) p.rel = mul(invR(pai.m), m); }
  /** menor altura da peça na pose atual (para apoiar na mesa) */
  function baixo(p) {
    const g = G(); if (p.forma === 'bola') return p.m[13] - p.r; if (p.forma === 'haste') return Math.min(p.m[13], p.m[13] + p.m[5] * p.comp) - p.r * Math.sqrt(Math.max(0, 1 - p.m[5] * p.m[5]));
    let b = 1e9; g.regioes(p).forEach((r) => r.poly.forEach((q) => [0, p.esp].forEach((h) => { const P = g.deformar(q[0], q[1], h, r.ops); b = Math.min(b, ap(p.m, P[0], P[1], P[2])[1]); }))); return b;
  }
  function apoiar(L, p) { const F = [p].concat(filhos(L, p)), b = Math.min(...F.map(baixo)), m = p.m.slice(); m[13] -= b; porPose(L, p, m); }
  /** riscos e cola de uma peça cortada: cada pedaço fica com os seus */
  function repartir(orig, poly) { const g = G(), n = JSON.parse(JSON.stringify(orig)); n.poly = poly; n.linhas = (orig.linhas || []).filter((l) => g.trechosDentro(poly, l).length); n.cola = (orig.cola || []).map((c) => c.filter((q) => g.dentro(q, poly))).filter((c) => c.length > 1); if (!g.dentro(n.raiz, poly)) { const c = g.centroide(poly); n.raiz = g.dentro(c, poly) ? c : [(poly[0][0] + poly[1][0] + poly[2][0]) / 3, (poly[0][1] + poly[1][1] + poly[2][1]) / 3]; } return n; }
  const linhaDe = (p, lid) => { const l = (p.linhas || []).find((x) => x.id === lid); if (!l) throw new Error('maquete: falta o risco ' + lid + ' em ' + p.id); return l; };
  const FAZ = {
    chapa(L, o) { const p = G().novaPeca(o.mat, mm(o.w || 114), mm(o.d || 10), { id: o.id, cor: o.cor, esp: o.esp ? mm(o.esp) : undefined, onda: o.onda ? o.onda * R : 0 }); p.m = pose((o.em || [0, 0, 0]).length === 3 ? [o.em[0], 0, o.em[1], o.em[2]] : [(o.em || [0, 0])[0], 0, (o.em || [0, 0])[1]]); L.push(p); apoiar(L, p); },
    bola(L, o) { const p = G().novaPeca('bola', mm(o.d), 0, { id: o.id }); p.m = pose([o.em[0], o.d / 2, o.em[1]]); L.push(p); },
    haste(L, o) { const p = G().novaPeca('espeto', mm(o.comp || 250), 0, { id: o.id, ponta: o.ponta, r: o.r ? mm(o.r) : undefined, cor: o.cor }); p.m = pose([o.em[0] + (o.comp || 250) / 2, (o.r || 1.5), o.em[1], o.em[2] || 0, 0, 90]); L.push(p); },
    riscar(L, o) { const p = acha(L, o.id); p.linhas.push({ id: o.l, tipo: o.tipo || 'corte', a: pt(o.a), b: pt(o.b), ang: 0, w: mm(o.larg || 30), seg: o.seg ? 1 : undefined }); },
    cortar(L, o) {   /* 'fica' = ponto (mm) do pedaço que continua sendo a peça; o outro vira 'novo' ou vai fora */
      const p = acha(L, o.id); if (p.forma === 'haste') { const c = mm(o.em), n = JSON.parse(JSON.stringify(p)); n.comp = p.comp - c; n.ponta = false; n.id = o.novo || p.id + '-sobra'; n.pai = null; n.rel = null; n.m = mul(p.m, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, c + (o.novo ? 0.004 : 0), 0, 1]); p.comp = c; if (o.novo) L.push(n); return; }
      const l = linhaDe(p, o.l), rt = G().reta(l), P = G().dividirPorReta(p.poly, rt.a, rt.n, 0), i = G().dentro(pt(o.fica), P[0]) ? 0 : 1; if (!P[0] || !P[1]) throw new Error('maquete: o corte ' + o.l + ' não atravessa ' + p.id); const base = JSON.parse(JSON.stringify(p)); base.linhas = base.linhas.filter((x) => x.id !== o.l);
      const A = repartir(base, P[i]), B = repartir(base, P[1 - i]); Object.assign(p, { poly: A.poly, linhas: A.linhas, cola: A.cola, raiz: A.raiz }); if (o.novo) { B.id = o.novo; B.pai = null; B.rel = null; L.push(B); }
    },
    contorno(L, o) {   /* laço fechado: 'novo' = o miolo vira outra peça; 'miolo' = fica só o miolo (o resto da chapa é sobra); senão o miolo é sobra */
      const p = acha(L, o.id), Q = G().recortarDentro(p.poly, o.p.map(pt)); if (!Q) throw new Error('maquete: recorte de ' + p.id + ' encosta na borda'); const base = JSON.parse(JSON.stringify(p));
      if (o.miolo) { const A = repartir(base, Q.miolo); Object.assign(p, { poly: A.poly, linhas: A.linhas, cola: A.cola, raiz: A.raiz }); return; } const A = repartir(base, Q.resto); Object.assign(p, { poly: A.poly, linhas: A.linhas, cola: A.cola, raiz: A.raiz }); if (o.novo) { const B = repartir(base, Q.miolo); B.id = o.novo; B.pai = null; B.rel = null; L.push(B); }
    },
    vazar(L, o) { const p = acha(L, o.id), Q = G().dividirPorPolilinha(p.poly, o.p.map(pt)); if (!Q) throw new Error('maquete: o recorte de ' + p.id + ' precisa entrar e sair pela borda'); const i = G().dentro(pt(o.fica), Q[0]) ? 0 : 1, base = JSON.parse(JSON.stringify(p)), A = repartir(base, Q[i]), B = repartir(base, Q[1 - i]); Object.assign(p, { poly: A.poly, linhas: A.linhas, cola: A.cola, raiz: A.raiz }); if (o.novo) { B.id = o.novo; B.pai = null; B.rel = null; L.push(B); } },
    dobrar(L, o) { const p = acha(L, o.id); (Array.isArray(o.l) ? o.l : [o.l]).forEach((k) => { linhaDe(p, k).ang = o.ang * R; }); if (!p.pai) apoiar(L, p); },
    cola(L, o) { const p = acha(L, o.id); if (p.forma) { p.cola = [[[0, 0]]]; return; } p.cola.push(o.p.map(pt)); },
    unir(L, o) { const p = acha(L, o.id), pai = o.pai && acha(L, o.pai); p.pai = null; p.rel = null; porPose(L, p, o.rel ? mul(pai.m, pose(o.m)) : pose(o.m)); if (pai) { p.pai = pai.id; p.rel = mul(invR(pai.m), p.m); p.cola = []; pai.cola = []; (p.linhas || []).forEach((l) => { l.seco = 1; }); } },   /* apertada na junção, a cola seca e some */
    secar(L, o) { const p = acha(L, o.id); p.cola = []; (p.linhas || []).forEach((l) => { l.seco = 1; }); },
    pintar(L, o) { const p = acha(L, o.id); p.tinta = p.tinta || { b: null, t: [] }; if (o.tudo) { p.tinta.b = o.tudo; return; } p.tinta.t.push({ c: o.c, r: mm(o.r || 2), f: o.f || 0, p: p.forma === 'bola' ? o.p.map((q) => [q[0] * R, q[1] * R]) : o.p.map(pt), volta: p.forma === 'bola' && o.volta ? 1 : undefined }); },
    escrever(L, o) { const p = acha(L, o.id); p.tinta = p.tinta || { b: null, t: [] }; p.tinta.t.push({ c: o.c || '#111827', x: o.x, h: mm(o.h || 6), f: o.f || 0, p: [pt(o.p || [0, 0])], g: o.g ? o.g * R : undefined }); },
    copia(L, o) { const p = JSON.parse(JSON.stringify(acha(L, o.id))); p.id = o.novo; p.pai = null; p.rel = null; p.m = p.m.slice(); p.m[12] += mm((o.d || [20, 20])[0]); p.m[14] += mm((o.d || [20, 20])[1]); L.push(p); },
    tirar(L, o) { const X = new Set([].concat(o.id)); for (let i = L.length - 1; i >= 0; i--) if (X.has(L[i].id)) L.splice(i, 1); },
  };
  const aplicar = (L, o) => { const f = FAZ[o.op]; if (!f) throw new Error('maquete: ação desconhecida ' + o.op); f(L, o); };

  /* ═════════ EXEMPLOS ═════════ */
  const ret = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  const circ = (x, y, r, n) => G().circulo(x, y, r, n || 32);
  /* ───── 1) casa ───── */
  function casa() {
    const P = [], y0 = 3, H = 58, esp = 2, passo = (t, ...ops) => P.push({ t, ops });
    /* base e terreno */
    passo('Pegue uma chapa de papelão ondulado de 260 × 200 mm: é o terreno.', { op: 'chapa', id: 'base', mat: 'papelao', w: 260, d: 200, em: [0, 0] });
    passo('Pinte o terreno de verde com guache (tinta à base de água).', { op: 'pintar', id: 'base', tudo: '#5d9447' });
    passo('Com outro verde, dê pinceladas curtas para parecer grama.', ...[-90, -78, -66, -54, 54, 66, 78, 90].map((z, i) => ({ op: 'pintar', id: 'base', c: i % 2 ? '#4f8a3a' : '#6fa653', r: 0.9, p: Array.from({ length: 74 }, (_, k) => [-126 + k * 3.4, z + (k % 2 ? 5 : -5) + ((k * 7) % 5) - 2]) })), ...[-118, -106, -94, -82, 82, 94, 106, 118].map((x, i) => ({ op: 'pintar', id: 'base', c: i % 2 ? '#6fa653' : '#4f8a3a', r: 0.9, p: Array.from({ length: 30 }, (_, k) => [x + (k % 2 ? 5 : -5) + ((k * 7) % 5) - 2, -50 + k * 3.4]) })));
    passo('Pinte o caminho de terra da calçada até a porta.', { op: 'pintar', id: 'base', c: '#c9a876', r: 11, p: [[-14, 98], [-14, 86], [-8, 76], [0, 66]] });
    /* parede da frente */
    passo('Pegue papel paraná (2 mm) para as paredes. Primeiro, a da frente e a de trás.', { op: 'chapa', id: 'frente', mat: 'parana', w: 300, d: 140, em: [0, 170] });
    passo('Com a régua, risque os cortes: uma linha separa as duas paredes e outra tira a sobra.', { op: 'riscar', id: 'frente', l: 'c1', a: [-10, -80], b: [-10, 80] }, { op: 'riscar', id: 'frente', l: 'c2', a: [-160, -12], b: [160, -12] });
    passo('Corte com o estilete, apoiado na régua.', { op: 'cortar', id: 'frente', l: 'c2', fica: [-50, -40] }, { op: 'cortar', id: 'frente', l: 'c1', fica: [-50, -40], novo: 'tras' });
    passo('Acerte as sobras para as duas paredes ficarem com 140 × 58 mm.', { op: 'riscar', id: 'tras', l: 'c3', a: [130, -80], b: [130, 0] }, { op: 'cortar', id: 'tras', l: 'c3', fica: [60, -40] });
    const cf = [-80, -12];   /* canto de baixo, no meio, da parede da frente (na chapa) */ const F = (x, y) => [cf[0] + x, cf[1] - y];
    passo('Marque a porta e as duas janelas e recorte com o estilete. A folha da porta não vai fora: vai ser usada.', { op: 'vazar', id: 'frente', p: [F(-12, -4), F(-12, 42), F(12, 42), F(12, -4)], fica: F(-60, 30), novo: 'porta' }, { op: 'contorno', id: 'frente', p: [F(-52, 20), F(-26, 20), F(-26, 42), F(-52, 42)] }, { op: 'contorno', id: 'frente', p: [F(26, 20), F(52, 20), F(52, 42), F(26, 42)] });
    const ct = [60, -12], K = (x, y) => [ct[0] + x, ct[1] - y];
    passo('Na parede de trás, recorte a janela da cozinha.', { op: 'contorno', id: 'tras', p: [K(-14, 24), K(14, 24), K(14, 44), K(-14, 44)] });
    /* laterais com oitão */
    passo('Pegue outra folha de papel paraná para as laterais, que têm a ponta do telhado (oitão).', { op: 'chapa', id: 'ladoD', mat: 'parana', w: 120, d: 120, em: [-190, 150] });
    passo('Risque os cortes: o pé, os dois lados e as duas águas do telhado.', { op: 'riscar', id: 'ladoD', l: 'p', a: [-70, 50], b: [70, 50] }, { op: 'riscar', id: 'ladoD', l: 'a', a: [-43, -70], b: [-43, 70] }, { op: 'riscar', id: 'ladoD', l: 'b', a: [43, -70], b: [43, 70] }, { op: 'riscar', id: 'ladoD', l: 't1', a: [-43, -8.4], b: [0, -42] }, { op: 'riscar', id: 'ladoD', l: 't2', a: [43, -8.4], b: [0, -42] });
    passo('Corte um risco de cada vez.', ...['p', 'a', 'b', 't1', 't2'].map((l) => ({ op: 'cortar', id: 'ladoD', l, fica: [0, 20] })));
    passo('Use a peça pronta como molde e faça a outra lateral.', { op: 'copia', id: 'ladoD', novo: 'ladoE', d: [100, 10] });
    passo('Recorte uma janela em cada lateral e uma janelinha redonda no sótão.', ...['ladoD', 'ladoE'].reduce((o, id) => o.concat([{ op: 'contorno', id, p: ret(-13, 6, 13, 28) }, { op: 'contorno', id, p: circ(0, -18, 6) }]), []));
    /* pintar */
    passo('Pinte as quatro paredes com guache amarelo-claro e deixe secar.', ...['frente', 'tras', 'ladoD', 'ladoE'].map((id) => ({ op: 'pintar', id, tudo: '#f3e2b3' })));
    passo('Pinte o barrado e os cantos de tijolo.', { op: 'pintar', id: 'frente', c: '#b4654a', r: 3.5, p: [F(-70, 3), F(-15.5, 3)] }, { op: 'pintar', id: 'frente', c: '#b4654a', r: 3.5, p: [F(15.5, 3), F(70, 3)] }, { op: 'pintar', id: 'tras', c: '#b4654a', r: 3.5, p: [K(-70, 3), K(70, 3)] }, { op: 'pintar', id: 'ladoD', c: '#b4654a', r: 3.5, p: [[-43, 47], [43, 47]] }, { op: 'pintar', id: 'ladoE', c: '#b4654a', r: 3.5, p: [[-43, 47], [43, 47]] });
    /* montar paredes */
    passo('Passe cola branca no pé da parede da frente e cole no terreno.', { op: 'cola', id: 'base', p: [[-68, 44], [-16, 44]] }, { op: 'cola', id: 'base', p: [[16, 44], [68, 44]] }, { op: 'unir', id: 'frente', pai: 'base', m: [-cf[0], y0 - 0 + (cf[1]), 43, 0, 90] });
    passo('Cole a lateral direita, com cola no pé e no canto.', { op: 'cola', id: 'base', p: [[69, -40], [69, 40]] }, { op: 'unir', id: 'ladoD', pai: 'base', m: [68, y0 + 50, 0, 90, 90] });
    passo('Cole a lateral esquerda.', { op: 'cola', id: 'base', p: [[-69, -40], [-69, 40]] }, { op: 'unir', id: 'ladoE', pai: 'base', m: [-68, y0 + 50, 0, -90, 90] });
    /* vidros antes de fechar */
    passo('Corte "vidros" de acetato, um pouco maiores que as janelas.', { op: 'chapa', id: 'vidro1', mat: 'acetato', w: 31, d: 27, em: [150, 120] }, { op: 'copia', id: 'vidro1', novo: 'vidro2', d: [36, 0] }, { op: 'copia', id: 'vidro1', novo: 'vidro3', d: [0, 32] }, { op: 'copia', id: 'vidro1', novo: 'vidro4', d: [36, 32] }, { op: 'copia', id: 'vidro1', novo: 'vidro5', d: [72, 0] });
    passo('Cole os vidros por dentro das janelas.', { op: 'unir', id: 'vidro1', pai: 'frente', m: [-39, y0 + 31, 42.7, 0, 90] }, { op: 'unir', id: 'vidro2', pai: 'frente', m: [39, y0 + 31, 42.7, 0, 90] }, { op: 'unir', id: 'vidro3', pai: 'ladoD', m: [67.7, y0 + 33, 0, 90, 90] }, { op: 'unir', id: 'vidro4', pai: 'ladoE', m: [-67.7, y0 + 33, 0, -90, 90] });
    /* interior */
    passo('Pinte o piso por dentro, imitando tábuas.', ...[-36, -27, -18, -9, 0, 9, 18, 27, 36].map((z, i) => ({ op: 'pintar', id: 'base', c: i % 2 ? '#a5713f' : '#b98550', r: 4.5, p: [[-62, z], [62, z]] })));
    passo('Feche com a parede de trás, já com o vidro da cozinha.', { op: 'unir', id: 'vidro5', pai: 'tras', rel: 1, m: [ct[0], -0.3, ct[1] - 34, 0, 0] }, { op: 'cola', id: 'base', p: [[-68, -44], [68, -44]] }, { op: 'unir', id: 'tras', pai: 'base', m: [ct[0], y0 + ct[1], -43, 180, 90] });
    /* molduras */
    passo('Com papel cartaz branco, faça a moldura das janelas: risque e recorte o contorno e os quatro vidros.', { op: 'chapa', id: 'mold1', mat: 'cartaz', cor: '#ffffff', w: 32, d: 28, em: [150, 60] }, ...[[-13, -11, -1, -1], [1, -11, 13, -1], [-13, 1, -1, 11], [1, 1, 13, 11]].map((q) => ({ op: 'contorno', id: 'mold1', p: ret(q[0], q[1], q[2], q[3]) })));
    passo('Copie a moldura para as outras janelas.', { op: 'copia', id: 'mold1', novo: 'mold2', d: [38, 0] }, { op: 'copia', id: 'mold1', novo: 'mold3', d: [76, 0] }, { op: 'copia', id: 'mold1', novo: 'mold4', d: [0, 34] }, { op: 'copia', id: 'mold1', novo: 'mold5', d: [38, 34] });
    passo('Cole as molduras por fora.', { op: 'unir', id: 'mold1', pai: 'frente', m: [-39, y0 + 31, 45.1, 0, 90] }, { op: 'unir', id: 'mold2', pai: 'frente', m: [39, y0 + 31, 45.1, 0, 90] }, { op: 'unir', id: 'mold3', pai: 'ladoD', m: [70.1, y0 + 33, 0, 90, 90] }, { op: 'unir', id: 'mold4', pai: 'ladoE', m: [-70.1, y0 + 33, 0, -90, 90] }, { op: 'unir', id: 'mold5', pai: 'tras', m: [0, y0 + 34, -45.1, 180, 90] });
    /* porta */
    passo('Pinte a folha da porta, com almofadas e maçaneta.', { op: 'pintar', id: 'porta', tudo: '#7a3b1d' }, { op: 'pintar', id: 'porta', c: '#5f2c14', r: 1, p: [F(-7, 6), F(7, 6), F(7, 18), F(-7, 18), F(-7, 6)] }, { op: 'pintar', id: 'porta', c: '#5f2c14', r: 1, p: [F(-7, 23), F(7, 23), F(7, 37), F(-7, 37), F(-7, 23)] }, { op: 'pintar', id: 'porta', c: '#f2c230', r: 1.4, p: [F(9.6, 20.5), F(9.7, 20.5)] });
    { const g = -62, c = Math.cos(g * R), s = Math.sin(g * R), u = F(-12, 0)[0]; passo('Cole a porta meio aberta, com a dobradiça no canto do vão.', { op: 'unir', id: 'porta', pai: 'frente', m: [-12 - u * c, y0 + cf[1], 45 + u * s, g, 90] }); }
    /* telhado */
    const ang = Math.atan2(33.6, 43) / R, cima = y0 + 58.4 + 33.6;
    passo('Telhado: pegue papelão fino (onda E) de 164 × 146 mm.', { op: 'chapa', id: 'telhado', mat: 'papelaoE', w: 164, d: 146, em: [0, 200] });
    passo('Risque um vinco no meio (a cumeeira) e pinte de vermelho-telha.', { op: 'riscar', id: 'telhado', tipo: 'vinco', l: 'cum', a: [-82, 0], b: [82, 0] }, { op: 'pintar', id: 'telhado', tudo: '#9c4a32' });
    passo('Dobre no vinco até as duas águas ficarem com a inclinação do oitão.', { op: 'dobrar', id: 'telhado', l: 'cum', ang: -2 * ang });
    passo('Passe cola na ponta das paredes e encaixe o telhado.', { op: 'unir', id: 'telhado', pai: 'ladoD', m: [0, cima + 0.2, 0, 0, -ang] });
    P[P.length - 1].ops[0].centro = 1;
    passo('Telhas: corte um papel cartaz em tiras de 18 mm.', { op: 'chapa', id: 'tira0', mat: 'cartaz', cor: '#c4583a', w: 166, d: 90, em: [0, 215] }, ...[-27, -9, 9, 27].map((z, i) => ({ op: 'riscar', id: 'tira0', l: 't' + i, a: [-90, z], b: [90, z] })), ...[-27, -9, 9, 27].map((z, i) => ({ op: 'cortar', id: 'tira0', l: 't' + i, fica: [0, 40], novo: 'tira' + (i + 1) })));
    passo('Marque os canais das telhas com a caneta em cada tira.', ...[0, 1, 2, 3, 4].map((i) => { const zc = i === 0 ? 36 : -36 + (i - 1) * 18; return { op: 'pintar', id: 'tira' + i, c: '#8e3b25', r: 0.7, p: Array.from({ length: 56 }, (_, k) => [-82 + Math.floor(k / 2) * 6.1, zc + ((k + (k >> 1)) % 2 ? 8 : -8)]) }; }));
    passo('Faça outras cinco tiras iguais para a água de trás.', ...[0, 1, 2, 3, 4].map((i) => ({ op: 'copia', id: 'tira' + i, novo: 'tirb' + i, d: [0, 0] })));
    const telha = (id, i, lado) => { const zc = i === 0 ? 36 : -36 + (i - 1) * 18, k = 4 - i, d = 9 + k * 14.4, a = (ang - 3) * R, n = 2 + 0.9, cy = cima + 1.7 - d * Math.sin(ang * R) + n * Math.cos(ang * R) * 0.62, cz = d * Math.cos(ang * R) + n * Math.sin(ang * R) * 0.62; return { op: 'unir', id, pai: 'telhado', m: lado > 0 ? [0, cy + zc * Math.sin(a), cz - zc * Math.cos(a), 0, (ang - 3)] : [0, cy + zc * Math.sin(a), -cz + zc * Math.cos(a), 180, (ang - 3)] }; };
    passo('Cole as tiras na água da frente, de baixo para cima, cada uma cobrindo um pouco a de baixo.', ...[0, 1, 2, 3, 4].map((i) => telha('tira' + i, i, 1)));
    passo('Faça o mesmo na água de trás.', ...[0, 1, 2, 3, 4].map((i) => telha('tirb' + i, i, -1)));
    passo('Cumeeira: um vinco numa tira de cartaz e cole por cima da junta.', { op: 'chapa', id: 'cumeeira', mat: 'cartaz', cor: '#a8452b', w: 168, d: 16, em: [0, 215] }, { op: 'riscar', id: 'cumeeira', tipo: 'vinco', l: 'v', a: [-90, 0], b: [90, 0] }, { op: 'dobrar', id: 'cumeeira', l: 'v', ang: -2 * ang }, { op: 'unir', id: 'cumeeira', pai: 'telhado', m: [0, cima + 5.6, 0, 0, -ang] });
    /* chaminé */
    passo('Chaminé: num papel cartaz, risque quatro vincos e a aba de colar.', { op: 'chapa', id: 'cham', mat: 'cartaz', cor: '#a9523c', w: 53, d: 44, em: [-170, 40] }, ...[-14.5, -2.5, 9.5, 21.5].map((x, i) => ({ op: 'riscar', id: 'cham', tipo: 'vinco', l: 'v' + i, a: [x, -30], b: [x, 30] })));
    passo('Pinte as juntas dos tijolos.', ...[-18, -12, -6, 0, 6, 12, 18].map((z) => ({ op: 'pintar', id: 'cham', c: '#d9b8a4', r: 0.45, p: [[-26, z], [26, z]] })));
    passo('Dobre os quatro vincos em 90°, passe cola na aba e feche o tubo.', { op: 'cola', id: 'cham', p: [[24, -18], [24, 18]] }, ...[0, 1, 2, 3].map((i) => ({ op: 'dobrar', id: 'cham', l: 'v' + i, ang: -90 })), { op: 'secar', id: 'cham' });
    passo('Cole a chaminé no telhado.', { op: 'unir', id: 'cham', pai: 'telhado', m: [48, y0 + 78 + 22, -14, 0, 90] });
    /* varanda */
    passo('Varanda: pegue quatro palitos de picolé e corte com 72 mm.', ...[0, 1, 2, 3].map((i) => ({ op: 'chapa', id: 'pic' + i, mat: 'picole', em: [150, 20 + i * 14] })), ...[0, 1, 2, 3].reduce((o, i) => o.concat([{ op: 'riscar', id: 'pic' + i, l: 'e', a: [-36, -10], b: [-36, 10] }, { op: 'riscar', id: 'pic' + i, l: 'd', a: [36, -10], b: [36, 10] }, { op: 'cortar', id: 'pic' + i, l: 'e', fica: [0, 0] }, { op: 'cortar', id: 'pic' + i, l: 'd', fica: [0, 0] }]), []));
    passo('Cole os palitos lado a lado: é o piso da varanda.', { op: 'cola', id: 'base', p: [[-30, 48], [-30, 90]] }, { op: 'cola', id: 'base', p: [[30, 48], [30, 90]] }, ...[0, 1, 2, 3].map((i) => ({ op: 'unir', id: 'pic' + i, pai: 'base', m: [0, y0 + 0.1, 50.6 + i * 10.4] })));
    passo('Corte dois palitos de churrasco com 46 mm para as colunas.', { op: 'haste', id: 'col1', em: [150, 90], ponta: false }, { op: 'cortar', id: 'col1', em: 46, novo: 'col2' }, { op: 'cortar', id: 'col2', em: 46 });
    passo('Cole as colunas na varanda.', { op: 'cola', id: 'col1' }, { op: 'unir', id: 'col1', pai: 'pic3', m: [-32, y0 + 2.1, 82] }, { op: 'cola', id: 'col2' }, { op: 'unir', id: 'col2', pai: 'pic3', m: [32, y0 + 2.1, 82] });
    passo('Cubra a varanda com papelão fino pintado, inclinado para a frente.', { op: 'chapa', id: 'cobVar', mat: 'papelaoE', w: 80, d: 48, em: [-160, 100] }, { op: 'pintar', id: 'cobVar', tudo: '#c4583a' }, { op: 'pintar', id: 'cobVar', c: '#8e3b25', r: 0.6, p: Array.from({ length: 28 }, (_, k) => [-39 + Math.floor(k / 2) * 6, (k + (k >> 1)) % 2 ? 23 : -23]) }, { op: 'unir', id: 'cobVar', pai: 'frente', m: [0, y0 + 51.2, 67.5, 0, 8] });
    /* cerca */
    { const X = [-120, -100, -80, -60, 60, 80, 100, 120]; passo('Cerca: corte palitos de churrasco em estacas de 22 mm.', { op: 'haste', id: 'est0', em: [0, 150], ponta: false }, ...X.slice(1).map((_, i) => ({ op: 'cortar', id: 'est' + i, em: 22, novo: 'est' + (i + 1) })), { op: 'cortar', id: 'est7', em: 22 });
      passo('Espete as estacas na borda do terreno.', ...X.map((x, i) => ({ op: 'unir', id: 'est' + i, pai: 'base', m: [x, 0.5, 95] })));
      passo('Cole duas ripas (palitos mais finos) de cada lado.', ...[[-90, 0], [90, 1]].reduce((o, [x, k]) => o.concat([8, 16].map((y, j) => ({ op: 'haste', id: 'ripa' + k + j, comp: 66, r: 1, ponta: false, em: [k ? 60 : -60, 140 + j * 6 + k * 12] })), [8, 16].map((y, j) => ({ op: 'unir', id: 'ripa' + k + j, pai: 'est' + (k ? 5 : 1), m: [x + 33, y + 3, 97.4, 0, 0, 90] }))), [])); }
    /* árvore */
    passo('Árvore: três bolas de isopor pintadas de verde e um palito de tronco.', { op: 'bola', id: 'copa1', d: 35, em: [170, -40] }, { op: 'bola', id: 'copa2', d: 25, em: [205, -40] }, { op: 'bola', id: 'copa3', d: 25, em: [235, -40] }, { op: 'pintar', id: 'copa1', tudo: '#3f8a3a' }, { op: 'pintar', id: 'copa2', tudo: '#4f9d45' }, { op: 'pintar', id: 'copa3', tudo: '#357a33' }, { op: 'haste', id: 'tronco', comp: 60, em: [130, -60], cor: '#7a4b26' });
    passo('Espete o tronco no terreno e as bolas no tronco.', { op: 'unir', id: 'tronco', pai: 'base', m: [104, 0.4, -58] }, { op: 'unir', id: 'copa1', pai: 'tronco', m: [104, 60, -58] }, { op: 'cola', id: 'copa2' }, { op: 'unir', id: 'copa2', pai: 'copa1', m: [116, 52, -51] }, { op: 'cola', id: 'copa3' }, { op: 'unir', id: 'copa3', pai: 'copa1', m: [94, 54, -48] });
    passo('Pedras do caminho: recorte rodelas de papel cinza com o compasso e cole.', { op: 'chapa', id: 'ped0', mat: 'cartaz', cor: '#9ca3af', w: 20, d: 18, em: [-150, -30] }, { op: 'contorno', id: 'ped0', p: circ(0, 0, 6.5, 14), miolo: 1 }, { op: 'copia', id: 'ped0', novo: 'ped1', d: [18, 0] }, { op: 'unir', id: 'ped0', pai: 'base', m: [-13, y0 + 0.1, 96 - 5] }, { op: 'unir', id: 'ped1', pai: 'base', m: [-26, y0 + 0.1, 90, 40] });
    return P;
  }
  /* ───── 2) sistema solar ───── */
  function solar() {
    const P = [], passo = (t, ...ops) => P.push({ t, ops }), faixa = (id, c, la, r) => ({ op: 'pintar', id, c, r, volta: 1, p: Array.from({ length: 13 }, (_, i) => [-180 + i * 30, la + (i % 2 ? 1.2 : -1.2)]) }), mancha = (id, c, lo, la, r, n) => ({ op: 'pintar', id, c, r, p: Array.from({ length: n || 4 }, (_, i) => [lo + i * 8, la + [0, 2.4, -1.6, 1][i % 4]]) });
    passo('Pegue uma placa de isopor de 20 mm, com 620 × 150 mm: é a base.', { op: 'chapa', id: 'base', mat: 'isopor', w: 620, d: 150, esp: 20, em: [0, 0] });
    passo('Pinte de preto-azulado com guache. Tinta à base de água não estraga o isopor; spray comum tem solvente e derrete.', { op: 'pintar', id: 'base', tudo: '#0b1026' });
    passo('Com o pincel fino, pingue estrelas brancas.', ...Array.from({ length: 34 }, (_, i) => { const x = -298 + ((i * 0.618034) % 1) * 596, z = -66 + ((i * i * 0.4142 + i * 0.27) % 1) * 122; return { op: 'pintar', id: 'base', c: i % 5 ? '#ffffff' : '#fde68a', r: i % 4 ? 0.8 : 1.4, p: [[x, z], [x + 0.2, z]] }; }));
    /* id, nome, Ø da bola, x, altura do centro, cor, detalhes */
    const A = 95, C = [
      ['sol', 'Sol', 100, -245, '#f59e0b', (id) => [faixa(id, '#fbbf24', 25, 5), faixa(id, '#fcd34d', -10, 6), mancha(id, '#ea580c', 20, 5, 4, 6), mancha(id, '#ea580c', 150, -30, 4, 5)], 'Pinte o Sol de laranja e faça manchas amarelas e vermelhas com o pincel quase seco.'],
      ['mercurio', 'Mercúrio', 15, -168, '#9ca3af', (id) => [mancha(id, '#6b7280', 20, 10, 1, 3), mancha(id, '#6b7280', 160, -20, 1, 3)], 'Mercúrio: cinza com crateras mais escuras.'],
      ['venus', 'Vênus', 25, -132, '#e8c27a', (id) => [faixa(id, '#f3dba6', 20, 1.6), faixa(id, '#d3a656', -15, 1.6)], 'Vênus: bege com nuvens claras.'],
      ['terra', 'Terra', 25, -92, '#2563eb', (id) => [mancha(id, '#3f9142', -80, 30, 2.4, 4), mancha(id, '#3f9142', -60, -15, 1.9, 3), mancha(id, '#3f9142', 20, 10, 2.4, 4), mancha(id, '#3f9142', 80, 40, 2.8, 5), mancha(id, '#3f9142', 130, -25, 1.8, 2), faixa(id, '#ffffff', 86, 1.8), faixa(id, '#ffffff', -86, 1.8)], 'Terra: azul, continentes verdes e gelo branco nos polos.'],
      ['marte', 'Marte', 20, -54, '#b4532a', (id) => [mancha(id, '#8a3a1c', 10, -5, 1.4, 5), mancha(id, '#8a3a1c', 170, 15, 1.4, 4), faixa(id, '#ffffff', 87, 1.1)], 'Marte: ferrugem, com uma tampa branca de gelo.'],
      ['jupiter', 'Júpiter', 75, 10, '#d9b48c', (id) => [faixa(id, '#a86b42', 18, 4.2), faixa(id, '#f3e3cc', 4, 4), faixa(id, '#b57a4f', -10, 3.6), faixa(id, '#c99a70', 42, 3), faixa(id, '#8f5d3b', -34, 2.6), mancha(id, '#b33a1e', -100, -23, 3.6, 2), mancha(id, '#b33a1e', 80, -23, 3.6, 2)], 'Júpiter: faixas marrons e brancas e a Grande Mancha Vermelha.'],
      ['saturno', 'Saturno', 60, 108, '#e3c78f', (id) => [faixa(id, '#cfa967', 22, 3), faixa(id, '#f1dfb8', 2, 3), faixa(id, '#c79f5c', -25, 2.6)], 'Saturno: faixas creme e douradas.'],
      ['urano', 'Urano', 35, 196, '#7fd3dc', (id) => [faixa(id, '#a5e6ea', 30, 2)], 'Urano: azul-esverdeado, quase liso.'],
      ['netuno', 'Netuno', 35, 258, '#2f55c8', (id) => [faixa(id, '#5b7fe0', 20, 1.8), mancha(id, '#1e3a8a', -90, -20, 2.4, 3), mancha(id, '#1e3a8a', 90, -20, 2.4, 3)], 'Netuno: azul forte, com a mancha escura.'],
    ];
    C.forEach(([id, nome, d, x, cor, det, txt], i) => {
      passo((i ? '' : 'Os planetas são bolas de isopor prontas. ') + 'Pegue a bola de ' + d + ' mm para ' + (id === 'sol' ? 'o Sol' : id === 'terra' ? 'a Terra' : nome) + '.', { op: 'bola', id, d, em: [-200 + i * 48, 170 + (i % 2) * 40] });
      passo(txt, { op: 'pintar', id, tudo: cor }, ...det(id));
      if (id === 'saturno') passo('Anel de Saturno: com o compasso, risque dois círculos num papel cartaz e recorte o de fora e o de dentro.', { op: 'chapa', id: 'anel', mat: 'cartaz', cor: '#e9d5a1', w: 124, d: 124, em: [150, 150] }, { op: 'pintar', id: 'anel', c: '#b98f4e', r: 1, p: circ(0, 0, 47, 48).concat([[47, 0]]) }, { op: 'pintar', id: 'anel', c: '#7c5a2a', r: 0.8, p: circ(0, 0, 51, 48).concat([[51, 0]]) }, { op: 'pintar', id: 'anel', c: '#cda766', r: 1, p: circ(0, 0, 38, 48).concat([[38, 0]]) }, { op: 'contorno', id: 'anel', p: circ(0, 0, 58, 56), miolo: 1 }, { op: 'contorno', id: 'anel', p: circ(0, 0, 30.4, 48) }, { op: 'cola', id: 'anel', p: circ(0, 0, 31.5, 40).concat([[31.5, 0]]) }, { op: 'unir', id: 'anel', pai: 'saturno', rel: 1, m: [0, 0, 0, 0, 0, 24] });
      const comp = Math.round(A - d / 2 + 10 + (i % 2 ? 8 : 0)), y = 20 + comp - 10 - Math.min(10, d * 0.4) + d / 2;
      passo('Corte um palito de churrasco com ' + comp + ' mm e espete ' + (id === 'terra' ? 'a Terra' : id === 'sol' ? 'o Sol' : nome) + ' na base.', { op: 'haste', id: 'p-' + id, em: [60, 110] }, { op: 'cortar', id: 'p-' + id, em: comp }, { op: 'unir', id: 'p-' + id, pai: 'base', m: [x, 10, 0] }, { op: 'unir', id, pai: 'p-' + id, m: [x, y, 0, 25, 0, id === 'urano' ? 90 : id === 'saturno' ? 0 : 0] });
      passo('Escreva o nome numa etiqueta e cole na frente.', { op: 'chapa', id: 'e-' + id, mat: 'cartaz', cor: '#f8fafc', w: Math.max(24, nome.length * 3.8 + 6), d: 10, em: [0, 120] }, { op: 'escrever', id: 'e-' + id, x: nome, h: 6.2 }, { op: 'unir', id: 'e-' + id, pai: 'base', m: [x, 20.1, 64] });
    });
    return P;
  }
  /* ───── 3) ponte de palitos de picolé ───── */
  function ponte() {
    const P = [], passo = (t, ...ops) => P.push({ t, ops }), h = 70, Y = 28.4, n = [[-140, 0], [-70, 0], [0, 0], [70, 0], [140, 0]], T = [[-70, h], [0, h], [70, h]];
    const L = []; [[-93, 0, 0], [0, 0, 1], [93, 0, 0]].forEach(([x, z, c]) => L.push([x, z, 0, c, 'corda de baixo'])); [[-33, h, 0], [33, h, 1]].forEach(([x, z, c]) => L.push([x, z, 0, c, 'corda de cima'])); [-70, 0, 70].forEach((x) => L.push([x, h / 2, 90, 2, 'montante'])); const dg = (a, b, c, r) => L.push([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.atan2(b[1] - a[1], b[0] - a[0]) / R, c, r]); dg(n[0], T[0], 3, 'perna inclinada'); dg(n[4], T[2], 3, 'perna inclinada'); dg(T[0], n[2], 3, 'diagonal'); dg(T[2], n[2], 4, 'diagonal');
    const pos = (q, y) => [q[0], y + q[3] * 2.02, -q[1], q[2]];
    const cort = (id) => [{ op: 'riscar', id, l: 'e', a: [-40, -10], b: [-40, 10] }, { op: 'riscar', id, l: 'd', a: [40, -10], b: [40, 10] }, { op: 'cortar', id, l: 'e', fica: [0, 0] }, { op: 'cortar', id, l: 'd', fica: [0, 0] }], pontas = (q) => { const m = q[4] === 'montante' ? 38 : 52; return [[[-m, 0], [-m + 9, 0]], [[m - 9, 0], [m, 0]]]; };
    passo('Pegue o primeiro palito de picolé e deixe na mesa: é o começo da corda de baixo da treliça.', { op: 'chapa', id: 'a0', mat: 'picole', em: [-93, 40] }, { op: 'unir', id: 'a0', m: pos(L[0], 0) });
    L.slice(1).forEach((q, i) => passo('Palito ' + (i + 2) + ' (' + q[4] + '): pegue, ' + (q[4] === 'montante' ? 'corte com 80 mm, ' : '') + 'passe cola nas pontas e cole sobre os outros.', { op: 'chapa', id: 'a' + (i + 1), mat: 'picole', em: [0, 150] }, ...(q[4] === 'montante' ? cort('a' + (i + 1)) : []), { op: 'cola', id: 'a' + (i + 1), p: pontas(q)[0] }, { op: 'cola', id: 'a' + (i + 1), p: pontas(q)[1] }, { op: 'unir', id: 'a' + (i + 1), pai: 'a0', m: pos(q, 0) }));
    passo('A primeira treliça secou: levante e apoie de lado, em pé.', { op: 'unir', id: 'a0', m: [-93, 6.4, -46, 0, 90, 0] });
    passo('Monte a segunda treliça do mesmo jeito. Comece pela corda de baixo.', { op: 'chapa', id: 'b0', mat: 'picole', em: [-93, 120] }, { op: 'unir', id: 'b0', m: [L[0][0], 0, 150] });
    passo('Cole os outros palitos, na mesma ordem.', ...L.slice(1).reduce((o, q, i) => o.concat([{ op: 'chapa', id: 'b' + (i + 1), mat: 'picole', em: [0, 230] }, ...(q[4] === 'montante' ? cort('b' + (i + 1)) : []), { op: 'cola', id: 'b' + (i + 1), p: pontas(q)[0] }, { op: 'cola', id: 'b' + (i + 1), p: pontas(q)[1] }, { op: 'unir', id: 'b' + (i + 1), pai: 'b0', m: [q[0], q[3] * 2.02, 150 - q[1], q[2]] }]), []));
    passo('Levante a segunda treliça na frente da primeira, a 92 mm.', { op: 'unir', id: 'b0', m: [93, 6.4, 46, 180, 90, 0] });
    passo('Margens do rio: recorte dois blocos de isopor de 20 mm e pinte de verde. Entre eles, um papel cartaz azul é a água.', { op: 'chapa', id: 'agua', mat: 'cartaz', cor: '#3f8fc4', w: 340, d: 170, em: [0, -260] }, ...[[-120, 1], [-40, 2], [50, 1.4], [120, 1]].map(([x, k]) => ({ op: 'pintar', id: 'agua', c: '#a5d3ee', r: 0.8, p: Array.from({ length: 9 }, (_, i) => [x * 0.55 + (i % 2) * 5 * k, -72 + i * 18]) })), { op: 'chapa', id: 'mar1', mat: 'isopor', w: 56, d: 170, esp: 20, em: [-230, -60] }, { op: 'pintar', id: 'mar1', tudo: '#5d9447' }, { op: 'copia', id: 'mar1', novo: 'mar2', d: [460, 0] });
    passo('Cole as margens no papel azul e apoie as duas treliças nelas.', { op: 'unir', id: 'agua', m: [0, 0, 0] }, { op: 'cola', id: 'agua', p: [[-150, -70], [-150, 70]] }, { op: 'unir', id: 'mar1', pai: 'agua', m: [-142, 0.4, 0] }, { op: 'cola', id: 'agua', p: [[150, -70], [150, 70]] }, { op: 'unir', id: 'mar2', pai: 'agua', m: [142, 0.4, 0] }, { op: 'cola', id: 'mar1', p: [[4, -46], [4, 46]] }, { op: 'cola', id: 'mar2', p: [[-4, -46], [-4, 46]] }, { op: 'unir', id: 'a0', pai: 'mar1', m: [-93, Y, -46, 0, 90, 0] }, { op: 'unir', id: 'b0', pai: 'mar1', m: [93, Y, 46, 180, 90, 0] }, { op: 'secar', id: 'mar1' }, { op: 'secar', id: 'mar2' });
    passo('Passe cola nas cordas de baixo e cole o primeiro palito do piso, ligando as duas treliças.', { op: 'chapa', id: 'd0', mat: 'picole', em: [-180, 120] }, { op: 'cola', id: 'd0', p: [[-48, 0], [48, 0]] }, { op: 'unir', id: 'd0', pai: 'a0', m: [-132, Y + 5.1, 0, 90] }, { op: 'cola', id: 'b0', p: [[-40, 0], [-30, 0]] });
    { const N = 23; for (let i = 1; i < N; i += 4) { const g = []; for (let k = i; k < Math.min(N, i + 4); k++) g.push({ op: 'chapa', id: 'd' + k, mat: 'picole', em: [-180, 120] }, { op: 'cola', id: 'd' + k, p: [[-48, 0], [48, 0]] }, { op: 'unir', id: 'd' + k, pai: 'a0', m: [-132 + k * 12, Y + 5.1, 0, 90] }); passo('Continue o piso: mais ' + g.length / 3 + ' palitos, um ao lado do outro.', ...g); } }
    passo('Em cima, corte palitos de churrasco com 108 mm para travar as treliças.', { op: 'haste', id: 't0', em: [-60, 130], ponta: false }, { op: 'cortar', id: 't0', em: 108, novo: 't1' }, { op: 'cortar', id: 't1', em: 108 }, { op: 'haste', id: 't2', em: [-60, 140], ponta: false }, { op: 'cortar', id: 't2', em: 108 });
    passo('Cole as três travessas nas cordas de cima.', ...[-70, 0, 70].map((x, i) => ({ op: 'unir', id: 't' + i, pai: 'a0', m: [x, Y + h + 6.6, -54, 0, 90] })));
    passo('Pinte uma faixa amarela no meio do piso para marcar as duas mãos.', ...Array.from({ length: 23 }, (_, k) => ({ op: 'pintar', id: 'd' + k, c: '#eab308', r: 1.6, p: [[0, -4.5], [0, 4.5]] })));
    return P;
  }
  /* ───── 4) dado ───── */
  function dado() {
    const P = [], passo = (t, ...ops) => P.push({ t, ops }), a = 25, b = 75, k = 125, e = 8, c = 6;
    const rede = [[-a, -b], [a, -b], [a, -a], [b, -a], [b, a], [a, a], [a, b], [a, k], [-a, k], [-a, b], [-a, a], [-b, a], [-b, -a], [-a, -a]];
    const abas = [[-a, -b], [-a + c, -b - e], [a - c, -b - e], [a, -b], [a, -a], [a + c, -a - e], [b - c, -a - e], [b, -a], [b, a], [b - c, a + e], [a + c, a + e], [a, a], [a, b], [a, b], [a, k], [-a, k], [-a, b], [-a, a], [-a - c, a + e], [-b + c, a + e], [-b, a], [-b, -a], [-b + c, -a - e], [-a - c, -a - e], [-a, -a]]; void rede;
    const limpa = abas.filter((p, i) => !i || p[0] !== abas[i - 1][0] || p[1] !== abas[i - 1][1]);
    passo('Pegue um papel cartaz branco de 190 × 240 mm.', { op: 'chapa', id: 'dado', mat: 'cartaz', cor: '#fdfdf8', w: 190, d: 270, em: [0, 0] });
    passo('Recorte a planificação do cubo com a tesoura: seis quadrados de 50 mm em cruz, com abas para colar.', { op: 'contorno', id: 'dado', p: limpa, miolo: 1 });
    passo('Com a régua, risque os vincos (linhas azuis) onde o papel vai dobrar.', { op: 'riscar', id: 'dado', tipo: 'vinco', l: 'x1', a: [-a, -90], b: [-a, 130] }, { op: 'riscar', id: 'dado', tipo: 'vinco', l: 'x2', a: [a, -90], b: [a, 130] }, ...[['y1', -a, -a, a], ['y2', a, -a, a], ['y3', b, -a, a], ['y0', -b + 0.4, -a, a], ['f1', -a + 0.4, a, b], ['f2', -a + 0.4, -b, -a], ['f3', a - 0.4, a, b], ['f4', a - 0.4, -b, -a]].map(([l, y, x0, x1]) => ({ op: 'riscar', id: 'dado', tipo: 'vinco', l, a: [x0, y], b: [x1, y], seg: 1 })));
    const d = 12, pip = (x, y) => ({ op: 'pintar', id: 'dado', c: '#111827', r: 4.6, p: [[x, y], [x + 0.1, y]] }), F = { 1: [[0, 0]], 2: [[-d, -d], [d, d]], 3: [[-d, -d], [0, 0], [d, d]], 4: [[-d, -d], [d, d], [-d, d], [d, -d]], 5: [[-d, -d], [d, d], [-d, d], [d, -d], [0, 0]], 6: [[-d, -d], [d, d], [-d, d], [d, -d], [-d, 0], [d, 0]] };
    [[1, 0, 0], [2, 0, -50], [3, 50, 0], [4, -50, 0], [5, 0, 50], [6, 0, 100]].forEach(([n, x, y]) => passo('Pinte a face ' + n + (n === 1 ? '. As faces opostas de um dado somam 7.' : '.'), ...F[n].map(([p, q]) => pip(x + p, y + q))));
    passo('Dobre as duas laterais em 90°.', { op: 'dobrar', id: 'dado', l: 'x1', ang: -90 }, { op: 'dobrar', id: 'dado', l: 'x2', ang: -90 });
    passo('Dobre as abas de colar para dentro.', { op: 'dobrar', id: 'dado', l: ['f1', 'f2', 'f3', 'f4'], ang: -90 });
    passo('Passe cola nas abas.', { op: 'cola', id: 'dado', p: [[-16, -79], [16, -79]] }, { op: 'cola', id: 'dado', p: [[33, -29], [67, -29]] }, { op: 'cola', id: 'dado', p: [[33, 29], [67, 29]] }, { op: 'cola', id: 'dado', p: [[-33, 29], [-67, 29]] }, { op: 'cola', id: 'dado', p: [[-33, -29], [-67, -29]] });
    passo('Levante as faces de cima e de baixo e cole nas abas das laterais.', { op: 'dobrar', id: 'dado', l: 'y1', ang: -90 }, { op: 'dobrar', id: 'dado', l: 'y2', ang: -90 });
    passo('Feche a tampa sobre a última aba e aperte até secar.', { op: 'dobrar', id: 'dado', l: 'y0', ang: -90 }, { op: 'dobrar', id: 'dado', l: 'y3', ang: -90 }, { op: 'secar', id: 'dado' });
    return P;
  }
  const EX = {
    casa: { nome: 'Casa com varanda', sub: 'papelão, papel paraná, papel cartaz, acetato, palitos e isopor', passos: casa, dim: [0.26, 0.2, 0.12] },
    solar: { nome: 'Sistema solar', sub: 'bolas de isopor pintadas com guache, em palitos de churrasco (tamanhos e distâncias fora de escala)', passos: solar, dim: [0.62, 0.15, 0.2] },
    ponte: { nome: 'Ponte de palitos de picolé', sub: 'treliça colada palito por palito', passos: ponte, dim: [0.3, 0.12, 0.1] },
    dado: { nome: 'Dado de papel cartaz', sub: 'o mais rápido: recortar, vincar, dobrar e colar', passos: dado, dim: [0.05, 0.05, 0.05] },
  };
  const _p = {}, _m = {}; const passos = (k) => _p[k] || (_p[k] = EX[k].passos());
  /** executa o roteiro inteiro, sem animação: as peças do objeto pronto */
  function montar(k) { if (_m[k]) return _m[k]; const L = []; passos(k).forEach((q) => q.ops.forEach((o) => aplicar(L, o))); L.forEach((p) => { p.m = p.m.map((v) => +v.toFixed(7)); }); return (_m[k] = L); }
  window.MaqueteRoteiros376 = { EX, passos, montar, aplicar, pose, mul, invR, baixo };
})();
