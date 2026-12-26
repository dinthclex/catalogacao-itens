/* js/objetos/cinema-planta2d-378.js — [378ª, lote 7] CINEMA NO MAPA 2D: planta em traço, vista de cima (window.CinePlanta378)
 *
 * Pedidos (verbatim): 378ª "Sobre um novo objeto, cinema. Faça vários prédios de cinema, salas de cinema." e 363ª "devem ter um desenho 2D
 * representativo para cada um. Atualmente, est]ão apenas como um quadrado cinza no mapa 2D."
 * Causa: tipo novo do ObjDet entra no mapa 2D só com a pegada preenchida na cor do objeto. Num prédio de 60 metros sobrava um retângulo cinza, sem
 * dizer onde fica a porta, a tela ou as filas, e era preciso abrir o 3D para girar o cinema para a rua.
 * O que faz: desenha cada tipo do cinema em metros, com as MESMAS medidas do 3D (a planta da sala vem de CineSalas378.planta, as paredes de fora vêm
 * de Estruturas): paredes com o vão das portas, tela com a curva dela, cada poltrona no lugar e virada para onde vira, corredores, cabine, projetor e
 * feixe, saguão, bilheteria e pipoca. As peças soltas têm a sua silhueta vista de cima. A frente do objeto (a rua) fica embaixo quando o ângulo é 0.
 * Peso: cada desenho é feito uma vez por modelo e guardado em Path2D, uma camada por cor. Uma sala de 1.252 lugares custa um preenchimento por
 * quadro; de longe só saem as camadas que dá para distinguir.
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const W0 = window, PI = Math.PI, S = Math.sin, C = Math.cos, GUARDA = new Map();
  const TIPOS = ['sala-cinema', 'predio-cinema', 'poltrona-cinema', 'projetor-cinema', 'cinema-movel', 'cinematografo', 'rolo-filme'];
  const OD = () => W0.ObjDet, CS = () => W0.CineSalas378, C3 = () => W0.Cine378, NU = () => W0.CineNucleo378;

  /* ───────────────────────── papel em metros: formas da mesma cor numa camada só ───────────────────────── */
  function folha(w, d) {
    const L = [], F = { w, d, L };
    /** camada: f = preenchimento, s = traço, lw = grossura em metros, px = grossura mínima em pixels, de/ate = pixels por metro em que aparece */
    F.cam = (id, q) => { let c = L.find((x) => x.id === id); if (!c) { c = Object.assign({ id, p: new Path2D() }, q); L.push(c); } return c.p; };
    return F;
  }
  /** retângulo com centro (x, z), girado como o objeto 3D (a = giro em y) */
  function ret(p, x, z, w, d, a) {
    if (!a) { p.rect(x - w / 2, z - d / 2, w, d); return; } const c = C(-a), s = S(-a); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([i, j], k) => { const u = i * w / 2, v = j * d / 2, X = x + u * c - v * s, Z = z + u * s + v * c; if (k) p.lineTo(X, Z); else p.moveTo(X, Z); }); p.closePath();
  }
  const lin = (p, ...pt) => { for (let i = 0; i < pt.length; i += 2) { if (i) p.lineTo(pt[i], pt[i + 1]); else p.moveTo(pt[i], pt[i + 1]); } };
  const cir = (p, x, z, r) => { p.moveTo(x + r, z); p.arc(x, z, r, 0, PI * 2); };

  /* ───────────────────────── sala ───────────────────────── */
  /** T(x, z) leva da sala para o papel; o.muro desenha as paredes (o prédio e a sala solta trazem as de fora por outro caminho) */
  function sala(F, d, T, giro, o) {
    const Pl = CS().planta(d), t = d.tela, aberta = !!o.aberta, w2 = d.w / 2, d2 = d.d / 2, z1 = Pl.z1 - 1.1, zu = Pl.zu + 0.9, carro = d.id === 'carros1955';
    const pol = (p, pts) => { pts.forEach((q, i) => { const [X, Z] = T(q[0], q[1]); if (i) p.lineTo(X, Z); else p.moveTo(X, Z); }); p.closePath(); }, caixa = (p, x, z, w, h) => pol(p, [[x - w / 2, z - h / 2], [x + w / 2, z - h / 2], [x + w / 2, z + h / 2], [x - w / 2, z + h / 2]]);
    if (!o.redonda) pol(F.cam(aberta ? 'chaoAberto' : 'chao', { f: carro ? '#3b4048' : aberta ? '#2f5136' : '#1f2632' }), [[-w2, -d2], [w2, -d2], [w2, d2], [-w2, d2]]);
    (Pl.corr || []).forEach((c) => caixa(F.cam('corredor', { f: carro ? '#4a515b' : aberta ? 'rgba(226,232,240,.16)' : 'rgba(190,60,60,.28)', de: 1.6 }), c[0], (z1 + zu) / 2, c[1] || 1.2, zu - z1));
    const lin2 = F.cam('degraus', { s: 'rgba(203,213,225,.22)', lw: 0.03, de: 6 }); if (d.filas.tipo !== 'plano') Pl.fileiras.forEach((q) => { if (q.balcao) return; const m = o.redonda ? Math.min(w2, Math.sqrt(Math.max(1, o.redonda * o.redonda - Math.pow(q.z + 0.56, 2)))) - 0.4 : w2 - 0.2, a = T(-m, q.z + 0.56), b = T(m, q.z + 0.56); lin2.moveTo(a[0], a[1]); lin2.lineTo(b[0], b[1]); });
    /* feixe da lente até as pontas da tela */
    const pj = d.proj, zp = carro ? Pl.z1 + 1.5 * d.filas.passo - 4.1 : d.cab ? d2 + 0.7 : pj && pj.dist ? Pl.zT + pj.dist : d2 - 0.8; if (pj && t.tipo !== 'led') (pj.xs || [0]).forEach((x) => { pol(F.cam('feixe', { f: 'rgba(255,232,160,.12)', de: 1.6 }), [[x, zp], [(t.x || 0) - t.w / 2, Pl.zT], [(t.x || 0) + t.w / 2, Pl.zT]]); });
    if (d.cab) { caixa(F.cam('cabine', { f: '#3d4860' }), 0, d2 + d.cab.d / 2, d.w, d.cab.d); if (pj) pj.xs.forEach((x) => caixa(F.cam('proj', { f: '#e6c56a', de: 3 }), x, d2 + 1.25, 0.62, 1.4)); } else if (pj && t.tipo !== 'led') pj.xs.forEach((x) => caixa(F.cam('proj', { f: '#e6c56a', de: 3 }), x, zp + 0.5, 0.5, 0.9));
    if (d.piano) caixa(F.cam('piano', { f: '#7a4a24', s: '#e7d3b0', lw: 0.03, de: 3 }), d.piano[0], Pl.zT + 1.25, 1.5, 0.65);
    /* tela, com a curva dela */
    const ar = NU().arcoTela(t.w, t.fl || 0), tl = F.cam('tela', { s: '#ffffff', lw: 0.32, px: 2 }); for (let i = -12; i <= 12; i++) { const q = ar(i / 12), [X, Z] = T((t.x || 0) + q[0], Pl.zT + (t.fl ? q[1] : 0)); if (i > -12) tl.lineTo(X, Z); else tl.moveTo(X, Z); }
    /* lugares: assento e, de perto, o encosto. O balcão fica por cima da plateia: entra só a borda dele */
    const as = F.cam(carro ? 'carro' : 'assento', { f: carro ? '#8fb3d9' : '#c14b43', de: 1.3 }), en = F.cam('encosto', { f: carro ? '#24364b' : '#7d2a28', de: carro ? 3 : 7 }), lg = Math.min(0.62, (Pl.lug || 0.6) * 0.84);
    let x0 = 1e9, x1 = -1e9, za = 1e9, zb = -1e9; Pl.lugares.forEach((l) => { if (l.balcao) return; const [X, Z] = T(l.x, l.z), g = l.a + giro, fx = S(g), fz = C(g); if (carro) { ret(as, X, Z, 1.75, 4.1, g); ret(en, X + fx * 0.1, Z + fz * 0.1, 1.4, 1.5, g); } else { ret(as, X, Z, lg, 0.5, g); ret(en, X + fx * 0.26, Z + fz * 0.26, lg, 0.12, g); } x0 = Math.min(x0, l.x); x1 = Math.max(x1, l.x); za = Math.min(za, l.z); zb = Math.max(zb, l.z); });
    if (Pl.lugares.length) pol(F.cam('bloco', { f: 'rgba(193,75,67,.75)', ate: 1.3 }), [[x0 - 0.4, za - 0.4], [x1 + 0.4, za - 0.4], [x1 + 0.4, zb + 0.4], [x0 - 0.4, zb + 0.4]]);
    if (Pl.balc) { const a = T(-w2 + 0.1, Pl.balc.frente), b = T(w2 - 0.1, Pl.balc.frente), p = F.cam('balcao', { s: '#f1c98a', lw: 0.12, px: 1, traco: [0.7, 0.45], de: 1.6 }); p.moveTo(a[0], a[1]); p.lineTo(b[0], b[1]); }
    if (o.muro) { const zf = d2 + (d.cab ? d.cab.d : 0) + 0.1; pol(F.cam('parede', { s: '#dbe2ec', lw: 0.2, px: 1 }), [[-w2 - 0.1, -d2 - 0.1], [w2 + 0.1, -d2 - 0.1], [w2 + 0.1, zf], [-w2 - 0.1, zf]]); }
    /* portas entre o saguão e a sala */
    (o.portas || []).forEach((q) => { const z = o.zPorta != null ? o.zPorta : d2 + (d.cab ? d.cab.d : 0) + 0.1, a = T(q.x - q.w / 2, z), b = T(q.x + q.w / 2, z); lin(F.cam('porta', { s: '#f5c451', lw: 0.3, px: 2, de: 1.6 }), a[0], a[1], b[0], b[1]); });
  }
  /** paredes de verdade (as que seguram quem anda), só o que chega ao chão; verga de porta vira o vão */
  function paredes(F, E) {
    const p = F.cam('parede', { s: '#dbe2ec', lw: 0.2, px: 1 }), v = F.cam('vao', { s: '#f5c451', lw: 0.1, px: 1.4, de: 1.6 });
    (E.paredes || []).forEach((q) => { const alvo = q[4] < 1.2 ? p : q[4] < 3.2 && Math.hypot(q[2] - q[0], q[3] - q[1]) < 7 ? v : null; if (alvo) lin(alvo, q[0], q[1], q[2], q[3]); });
    (E.cilindros || []).forEach((q) => { const x = q.x != null ? q.x : q[0], z = q.z != null ? q.z : q[1], r = q.r != null ? q.r : q[2]; if (r < 3) cir(F.cam('pilar', { f: '#aeb8c6', de: 2 }), x, z, Math.max(0.12, r)); });
  }

  function planta(o) {
    const R = OD().REG[o.tipo], id = OD().modeloDe ? OD().modeloDe(o) : o.modelo, m = R.modelos[id] || R.modelos[R.padrao], n = o.tipo === 'poltrona-cinema' ? Math.max(1, Math.round((o.largura || m.w) / m.w)) : 0, sc = !!(o.estrutura && o.estrutura.semCasca), k = o.tipo + '|' + id + '|' + n + (sc ? '|s' : ''); if (GUARDA.has(k)) return GUARDA.get(k); let F = null;
    try { F = folha(m.w * (n || 1), m.d); ({ 'sala-cinema': fSala, 'predio-cinema': fPredio, 'poltrona-cinema': fPoltrona, 'projetor-cinema': fProjetor, 'cinema-movel': fMovel, cinematografo: fMaquina, 'rolo-filme': fRolo })[o.tipo](F, id, o, n, sc); } catch (e) { console.warn('[CinePlanta378]', k, e); F = null; } GUARDA.set(k, F); return F;
  }
  function fSala(F, id, o, n, sc) { const d = CS().SALAS[id], dz = C3().desloc(d); sala(F, d, (x, z) => [x, z + dz], 0, {}); if (!sc) paredes(F, C3().colFora(d)); }
  function fPredio(F, id) {
    const b = W0.CinePredios378.B[id], E = (W0.Estruturas && Estruturas.dados({ id: 'planta378', tipo: 'predio-cinema', modelo: id, x: 0, y: 0, angulo: 0, elevacao: 0 }, { objects: [] })) || {}, livre = b.slots.every((s) => s.ceu);
    if (!livre) { const q = E.paredes ? E.paredes.filter((w) => w[4] < 1.2) : []; if (id === 'cupula1963') cir(F.cam('piso', { f: '#2a3342' }), 0, b.slots[0].z || 0, F.w * 0.46); const c = b.perto; if (c) { const z1 = Math.min(c.z1, F.d / 2), x0 = Math.max(c.x0, -F.w / 2), x1 = Math.min(c.x1, F.w / 2); F.cam('piso', { f: '#2a3342' }).rect(x0, c.z0, x1 - x0, z1 - c.z0); } if (!q.length) F.cam('piso').rect(-F.w / 2, -F.d / 2, F.w, F.d); } else F.cam('patio', { f: id === 'praca' ? '#35593b' : '#33383f' }).rect(-F.w / 2, -F.d / 2, F.w, F.d);
    b.slots.forEach((s0) => { const s = Object.assign({ x: 0, z: 0, y: 0, ry: 0 }, s0); sala(F, s.d, (x, z) => C3().doSlot(s, x, z), s.ry, { aberta: !!s.ceu, muro: !s.ceu && id !== 'cupula1963', redonda: id === 'cupula1963' ? F.w * 0.455 : 0, zPorta: s.zPorta, portas: s.ceu ? null : s.d.portas || (s.d.porta ? [C3().portaDe(s.d)] : null) }); }); paredes(F, E);
    (b.pontos || []).forEach((q) => { if (q.t === 'pipoca') { const r = F.cam('pipoca', { f: '#e2574c', s: '#ffe9b0', lw: 0.12, px: 1, de: 1.6 }); r.rect(q.x - 1.2, q.z - 0.45, 2.4, 0.9); } else { const r = F.cam('bilheteria', { f: '#f5c451', s: '#fff4cf', lw: 0.1, px: 1, de: 1.6 }); r.rect(q.x - 0.9, q.z - 0.5, 1.8, 1); } });
  }
  function fPoltrona(F, id, o, n) {
    const m = OD().REG[o.tipo].modelos[id], w = m.w, d = m.d, COR = { palha: ['#d9b777', '#8a5a2c'], madeira: ['#a86f3c', '#6b421f'], veludo: ['#b8323a', '#74191f'], multiplex: ['#b8323a', '#5d1418'], reclinavel: ['#5b3a2c', '#38221a'], movimento: ['#2f55b5', '#1b3168'], escritorio: ['#3d5a78', '#24384d'], praia: ['#e9eef4', '#3f8fc4'] }[id] || ['#b8323a', '#74191f'];
    for (let i = 0; i < n; i++) { const x = -F.w / 2 + w * (i + 0.5); F.cam('as', { f: COR[0] }).rect(x - w * 0.4, -d * 0.12, w * 0.8, d * 0.6); F.cam('en', { f: COR[1] }).rect(x - w * 0.42, -d * 0.48, w * 0.84, d * 0.3); if (id !== 'palha') { const b = F.cam('br', { f: '#5a6675' }); b.rect(x - w * 0.49, -d * 0.34, w * 0.09, d * 0.7); b.rect(x + w * 0.4, -d * 0.34, w * 0.09, d * 0.7); } }
  }
  function fProjetor(F, id) {
    const P = NU().PROJETORES[id], w = F.w, d = F.d, zl = -P.lente[2], corpo = F.cam('corpo', { f: '#2b323d', s: '#c6cfdb', lw: 0.03, px: 1 }), luz = F.cam('luz', { f: 'rgba(255,232,160,.55)' }), lente = F.cam('lente', { f: '#e6c56a' });
    corpo.rect(-w * 0.36, -d / 2, w * 0.72, d / 2 + zl * 0.72); (id === 'laser' ? [-0.27, 0.27] : id === 'cinerama' ? [-0.2, 0, 0.2] : [0]).forEach((x) => { lente.rect(x - 0.07, zl * 0.72, 0.14, Math.max(0.1, zl * 0.28)); lin(luz, x, zl, x - 0.16, d / 2, x + 0.16, d / 2); luz.closePath(); });
    if (!/digital|laser/.test(id)) { const r = F.cam('rolo', { f: '#8d97a5', s: '#e8edf4', lw: 0.02, px: 1 }); if (id === 'gigante') cir(r, 0, -d * 0.12, w * 0.24); else r.rect(-0.05, -d * 0.02, 0.1, Math.min(0.56, d * 0.34)); }
    if (/carvao|setenta|cinerama|lumiere|manivela|xenonio/.test(id)) cir(F.cam('chamine', { f: '#5b6675', s: '#c6cfdb', lw: 0.02, px: 1 }), 0, -d * 0.3, w * 0.14);
  }
  /* silhueta de cada peça de saguão; a frente dela fica para baixo (+z) */
  const MOVEL = {
    pipoqueira1893(F, w, d) { F.cam('a', { f: '#a8322d', s: '#f0d9a0', lw: 0.03, px: 1 }).rect(-w * 0.36, -d * 0.4, w * 0.72, d * 0.8); F.cam('b', { f: '#f6e7a8' }).rect(-w * 0.27, -d * 0.28, w * 0.54, d * 0.56); [-1, 1].forEach((s) => F.cam('c', { f: '#e0b45a' }).rect(s * w * 0.42 - 0.03, -d * 0.36, 0.06, d * 0.72)); },
    pipoqueira(F, w, d) { F.cam('a', { f: '#c0342e', s: '#ffe9b0', lw: 0.03, px: 1 }).rect(-w / 2, -d / 2, w, d); F.cam('b', { f: '#f6e7a8' }).rect(-w * 0.38, -d * 0.34, w * 0.76, d * 0.7); const p = F.cam('c', { f: '#d9a441', de: 20 }); for (let i = 0; i < 14; i++) cir(p, -w * 0.3 + ((i * 37) % 60) / 100 * w, -d * 0.24 + ((i * 53) % 50) / 100 * d, 0.025); },
    cabineRedonda(F, w, d, cor) { cir(F.cam('a', { f: cor, s: '#f0d9a0', lw: 0.05, px: 1 }), 0, 0, Math.min(w, d) * 0.49); cir(F.cam('b', { f: '#cfe3ee' }), 0, 0, Math.min(w, d) * 0.34); F.cam('c', { f: '#f5c451' }).rect(-0.28, Math.min(w, d) * 0.3, 0.56, 0.16); },
    balcao(F, w, d, cx) { F.cam('a', { f: '#5a3b28', s: '#e8cfa6', lw: 0.03, px: 1 }).rect(-w / 2, d / 2 - Math.min(d, 0.8), w, Math.min(d, 0.8)); for (let i = 0; i < cx; i++) F.cam('b', { f: '#dfe8f2' }).rect(-w / 2 + w * (i + 0.5) / cx - 0.2, d / 2 - 0.55, 0.4, 0.26); if (d > 1.4) { F.cam('fundo', { f: '#7d2f2a', s: '#e8cfa6', lw: 0.03, px: 1 }).rect(-w / 2, -d / 2, w, 0.6); F.cam('piso', { f: 'rgba(60,72,90,.55)' }).rect(-w / 2, -d / 2 + 0.6, w, d - 1.4); } },
    cartaz(F, w, d) { F.cam('a', { f: '#2b323d' }).rect(-w / 2, -d / 2, w, d); F.cam('b', { f: '#ffd98a' }).rect(-w * 0.44, d * 0.05, w * 0.88, Math.max(0.03, d * 0.4)); },
    totem(F, w, d) { F.cam('a', { f: '#232a35', s: '#aeb8c6', lw: 0.02, px: 1 }).rect(-w / 2, -d / 2, w, d); F.cam('b', { f: '#6fc3ff' }).rect(-w * 0.38, d * 0.24, w * 0.76, d * 0.16); },
    cavalete(F, w, d) { const p = F.cam('a', { s: '#a86f3c', lw: 0.05, px: 1.4 }); lin(p, -w * 0.42, d * 0.42, 0, -d * 0.46, w * 0.42, d * 0.42); F.cam('b', { f: '#ffd98a' }).rect(-w * 0.46, d * 0.3, w * 0.92, 0.07); },
    cordao(F, w) { const n = 3; lin(F.cam('a', { s: '#c0342e', lw: 0.07, px: 1.6 }), -w / 2 + 0.16, 0, w / 2 - 0.16, 0); for (let i = 0; i < n; i++) cir(F.cam('b', { f: '#e0b45a' }), -w / 2 + 0.16 + (w - 0.32) * i / (n - 1), 0, 0.15); },
    banco(F, w, d) { F.cam('a', { f: '#8d2f35', s: '#e8c9a0', lw: 0.02, px: 1 }).rect(-w / 2, -d / 2, w, d); const p = F.cam('b', { f: '#5d1c22', de: 10 }); for (let i = 1; i < 6; i++) [-0.2, 0.2].forEach((s) => cir(p, -w / 2 + w * i / 6, s * d, 0.022)); },
    lixeira(F, w) { cir(F.cam('a', { f: '#5b6675', s: '#d5dce6', lw: 0.02, px: 1 }), 0, 0, w / 2); cir(F.cam('b', { f: '#10151d' }), 0, 0, w * 0.26); },
    marquise(F, w, d) { F.cam('a', { f: '#f7f1de', s: '#c0342e', lw: 0.08, px: 1.2 }).rect(-w / 2, -d / 2, w, d); const p = F.cam('b', { f: '#f5c451', de: 6 }); for (let i = 0; i <= 14; i++) cir(p, -w / 2 + w * i / 14, d / 2, 0.045); },
    oculos3d(F, w, d) { F.cam('a', { f: '#2f55b5', s: '#dbe7ff', lw: 0.02, px: 1 }).rect(-w / 2, -d / 2, w, d); const p = F.cam('b', { f: '#0f1722', s: '#ffffff', lw: 0.02, px: 1 }); [-1, 1].forEach((s) => p.rect(s * w * 0.2 - w * 0.14, -d * 0.14, w * 0.28, d * 0.3)); },
    claquete(F, w, d) { F.cam('a', { f: '#1f2937', s: '#c9a36a', lw: 0.04, px: 1.2 }).rect(-w * 0.4, -d * 0.36, w * 0.8, d * 0.72); F.cam('b', { f: '#111827' }).rect(-w * 0.4, -d * 0.44, w * 0.8, d * 0.1); const p = F.cam('c', { f: '#ffffff' }); for (let i = 0; i < 4; i++) p.rect(-w * 0.2 + i * w * 0.1, d * 0.02, w * 0.05, d * 0.12); },
    orgao(F, w, d) { const p = F.cam('a', { f: '#7a4a24', s: '#f0d9a0', lw: 0.03, px: 1 }); p.moveTo(-w / 2, d * 0.2); p.quadraticCurveTo(-w / 2, -d / 2, 0, -d / 2); p.quadraticCurveTo(w / 2, -d / 2, w / 2, d * 0.2); p.lineTo(w * 0.34, d * 0.2); p.quadraticCurveTo(w * 0.3, -d * 0.16, 0, -d * 0.16); p.quadraticCurveTo(-w * 0.3, -d * 0.16, -w * 0.34, d * 0.2); p.closePath(); F.cam('b', { f: '#f7f4ea' }).rect(-w * 0.27, -d * 0.1, w * 0.54, d * 0.12); F.cam('c', { f: '#4b2d16' }).rect(-w * 0.3, d * 0.3, w * 0.6, d * 0.18); },
    somCarro(F, w, d) { cir(F.cam('a', { f: '#aeb8c6' }), 0, 0, Math.min(w, d) * 0.2); [-1, 1].forEach((s) => F.cam('b', { f: '#3d4860', s: '#dbe2ec', lw: 0.02, px: 1 }).rect(s * w * 0.32 - 0.07, -0.09, 0.14, 0.18)); },
    pratos(F, w, d) { const r = Math.min(w, d) / 2; cir(F.cam('a', { f: '#8d97a5', s: '#e8edf4', lw: 0.02, px: 1 }), 0, 0, r * 0.98); cir(F.cam('b', { f: '#3a2a22' }), 0, 0, r * 0.74); cir(F.cam('c', { f: '#8d97a5' }), 0, 0, r * 0.24); },
  };
  function fMovel(F, id) { const w = F.w, d = F.d, M = MOVEL; if (M[id]) M[id](F, w, d); else if (/^bilheteria(1907|1942)$/.test(id)) M.cabineRedonda(F, w, d, id === 'bilheteria1907' ? '#7a4a24' : '#b8323a'); else if (/^cartaz/.test(id)) M.cartaz(F, w, d); else M.balcao(F, w, d, /1995/.test(id) ? 3 : id === 'bomboniere' ? 4 : 1); }

  /* [378ª] o cinematógrafo e o rolo de filme só tinham o retângulo com o nome (achado ao pôr todos os itens no projeto). Vistos de cima, com a frente (lente e
     ponta da fita) para baixo, nas medidas das peças do 3D */
  function fMaquina(F, id) {
    if (id === 'lumiere_camera') {   /* caixa de madeira com manivela, no tripé */
      lin(F.cam('pe', { s: '#8a5a2c', lw: 0.035, px: 1.4 }), 0, 0, 0, -0.36, 0, 0, 0.33, 0.24); lin(F.cam('pe'), 0, 0, -0.33, 0.24); F.cam('cx', { f: '#a86f3c', s: '#f0d9a0', lw: 0.012, px: 1 }).rect(-0.075, -0.1, 0.15, 0.2); cir(F.cam('lente', { f: '#cfe3ee' }), 0, 0.12, 0.028); lin(F.cam('man', { s: '#d8b25a', lw: 0.014, px: 1.2 }), 0.075, -0.02, 0.15, -0.02, 0.15, 0.05); return;
    }
    if (id === 'projetor_35mm') {   /* coluna, casa da lâmpada atrás, as duas bobinas vistas de lado e a lente na frente */
      F.cam('base', { f: '#39424e', s: '#aeb8c6', lw: 0.012, px: 1 }).rect(-0.2, -0.3, 0.4, 0.6); F.cam('luz', { f: '#5b6675', s: '#d5dce6', lw: 0.012, px: 1 }).rect(-0.13, -0.4, 0.26, 0.36); F.cam('corpo', { f: '#7b8796' }).rect(-0.08, -0.06, 0.16, 0.34); F.cam('bob', { f: '#2a2020', s: '#c9a36a', lw: 0.008, px: 1 }).rect(0.09, -0.2, 0.05, 0.4); cir(F.cam('lente', { f: '#cfe3ee' }), 0, 0.33, 0.04); return;
    }
    F.cam('tabua', { f: '#8a5a34', s: '#e8c99a', lw: 0.01, px: 1 }).rect(-F.w / 2, -F.d / 2 + 0.05, F.w, F.d - 0.05);   /* tábua, lanterna (lâmpada e condensador) e a caixa */
    F.cam('lant', { f: '#2b323d', s: '#aeb8c6', lw: 0.01, px: 1 }).rect(-0.15, -F.d / 2, 0.3, 0.32); cir(F.cam('cham', { f: '#11161d' }), 0, -F.d / 2 + 0.17, 0.05); F.cam('cx', { f: '#c08a4e', s: '#f0d9a0', lw: 0.008, px: 1 }).rect(-0.075, -0.02, 0.15, 0.24); cir(F.cam('lente', { f: '#cfe3ee' }), 0, 0.25, 0.03); lin(F.cam('man', { s: '#d8b25a', lw: 0.014, px: 1.2 }), 0.075, 0.08, 0.17, 0.08, 0.17, 0.15);
  }
  function fRolo(F, id) {   /* o carretel fica em pé: de cima vê-se a borda dele e a ponta da fita, com os quadros e as perfurações */
    const g = id === 'bobina_35mm', w = g ? 0.045 : F.w, r = g ? 0.15 : 0.045, zc = g ? F.d / 2 - 0.27 : -F.d / 2 + r;
    if (g) { cir(F.cam('lata', { f: '#9aa6b4', s: '#e8edf4', lw: 0.006, px: 1 }), 0, -F.d / 2 + 0.16, 0.155); cir(F.cam('lata2', { s: '#6b7684', lw: 0.004, px: 0.8 }), 0, -F.d / 2 + 0.16, 0.12); }
    const z0 = zc + r * 0.7, z1 = F.d / 2, n = Math.max(3, Math.round((z1 - z0) / 0.019)); F.cam('fita', { f: '#d9cdb0' }).rect(-w * 0.42, z0, w * 0.84, z1 - z0); const q = F.cam('quad', { f: '#4a3b2c', de: 60 }); for (let i = 0; i < n; i++) q.rect(-w * 0.26, z0 + (z1 - z0) * (i + 0.14) / n, w * 0.52, (z1 - z0) / n * 0.72);
    F.cam('car', { f: '#4a2c18', s: '#c9a36a', lw: 0.003, px: 1 }).rect(-w / 2, zc - r, w, r * 2); F.cam('filme', { f: '#1c140e' }).rect(-w * 0.34, zc - r * 0.86, w * 0.68, r * 1.72);
  }

  /* ───────────────────────── pintura no mapa ───────────────────────── */
  function pintar(R, ctx, o, box, cor, grossura) {
    const F = planta(o); if (!F) return; const z = (R && R.view && R.view.zoom) || 1, kx = (o.largura || F.w) * z / F.w, kz = (o.profundidade || F.d) * z / F.d, k = Math.min(kx, kz); if (!(k > 0)) return;
    ctx.save(); ctx.beginPath(); ctx.rect(-F.w * kx / 2, -F.d * kz / 2, F.w * kx, F.d * kz); if (!TIPOS.slice(2).includes(o.tipo)) { ctx.fillStyle = '#151b25'; ctx.fill(); } else { ctx.fillStyle = 'rgba(21,27,37,.9)'; ctx.fill(); } ctx.scale(kx, kz); ctx.lineJoin = 'round';
    for (const c of F.L) { if ((c.de && k < c.de) || (c.ate && k >= c.ate)) continue; if (c.f) { ctx.fillStyle = c.f; ctx.fill(c.p); } if (c.s) { ctx.strokeStyle = c.s; ctx.lineWidth = Math.max(c.lw || 0, (c.px || 0.8) / k); if (c.traco) ctx.setLineDash(c.traco); ctx.stroke(c.p); if (c.traco) ctx.setLineDash([]); } }
    ctx.restore(); ctx.beginPath(); ctx.rect(-F.w * kx / 2, -F.d * kz / 2, F.w * kx, F.d * kz); ctx.strokeStyle = cor || 'rgba(226,232,240,.6)'; ctx.lineWidth = grossura || 1.2; ctx.stroke();
  }
  function ligar() {
    const OT = W0.ObjectTypes; if (!OT || !OT.get || !OD() || !OD().REG || !CS() || !C3() || !NU() || !W0.CinePredios378) return false; let ok = 0;
    TIPOS.forEach((t) => { const def = OD().REG[t] && OT.get(t); if (!def) return; ok++; if (def._cine378p) return; def._cine378p = true; def.matchesDraw2D = (o) => !!o && o.tipo === t && o.forma !== 'imagem' && !!planta(o); def.draw2D = pintar; });
    try { if (OT._neg2D) OT._neg2D.clear(); } catch (e) { /* ignora */ } return ok === TIPOS.length;
  }
  (function tentar(i) { let ok = false; try { ok = ligar(); } catch (e) { console.warn('[CinePlanta378]', e); } if (!ok && i < 60) setTimeout(() => tentar(i + 1), 500); })(0);
  W0.CinePlanta378 = { planta, pintar, TIPOS, limpar: () => GUARDA.clear() };
})();
