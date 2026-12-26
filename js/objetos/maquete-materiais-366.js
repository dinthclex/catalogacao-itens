/* js/objetos/maquete-materiais-366.js — [366ª, lote 7] MATERIAIS DE MAQUETE NO CATÁLOGO + OBJETO "MAQUETE" MONTADO NA BANCADA
 *
 * Pedido: "Faça todos os materiais usados em maquetes como objetos novos independentes no catálogo." — categoria nova "📐 Maquetes":
 *  • Papel cartaz (folha 48 × 66, meia folha, rolo; 8 cores)          • Papelão ondulado (onda B 3 mm, onda E 1,5 mm, parede dupla BC 7 mm)
 *  • Isopor / EPS (placas de 10, 20, 30 e 50 mm; bloco)                • Papel paraná (papelão cinza 2 mm)
 *  • Papel pluma / foam board (5 mm)                                   • Madeira balsa (chapa, varetas quadradas e redondas)
 *  • Palitos (churrasco, picolé, fósforo)                              • Colas (branca, de isopor, bastão, pistola de cola quente)
 *  • Corte e medida (base de corte, estilete, tesoura, régua de aço, esquadro, compasso, cortador de isopor a fio quente)
 *  • Acabamento (grama sintética, árvores de esponja, bonecos 1:100, guache e pincel, fita crepe, alfinetes, lixa)
 *  • Maquete (o objeto que sai da bancada: as peças coladas viram uma malha por material; "✂️ Editar na bancada" reabre as peças)
 * As chapas usam a mesma geometria da bancada (MaqueteGeo366): o papelão mostra o miolo ondulado nas bordas, o isopor as pérolas.
 * Propriedades: "✂️ Levar para a bancada" (abre a bancada com uma chapa daquele material) e, no papel cartaz, a cor.
 */
(function () {
  'use strict';
  const G = () => window.MaqueteGeo366;
  const CORES = { azul: '#2b6cb0', vermelho: '#c53030', amarelo: '#ecc94b', verde: '#2f855a', branco: '#f7f7f2', preto: '#1a202c', rosa: '#ed64a6', laranja: '#dd6b20' };
  /* casinha de exemplo (quando a maquete ainda não foi montada): base de papelão, corpo de papel cartaz em cruz com 4 abas dobradas
     a −90° (viram as paredes) e telhado de cartaz com vinco no meio (−70°, inclinado 35°) */
  function exemplo() {
    const eu = (x, y, z, rx) => { const c = Math.cos(rx || 0), s = Math.sin(rx || 0); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, x, y, z, 1]; };
    const base = { id: 'ex-base', mat: 'papelao', cor: '#b8875a', esp: 0.003, poly: [[-0.11, -0.08], [0.11, -0.08], [0.11, 0.08], [-0.11, 0.08]], raiz: [0, 0], linhas: [], cola: [[[-0.06, -0.04], [0.06, -0.04], [0.06, 0.04], [-0.06, 0.04], [-0.06, -0.04]]], onda: 0, m: eu(0, 0, 0), pai: null, rel: null };
    const a = 0.06, b = 0.04, h = 0.07;
    const corpo = { id: 'ex-corpo', mat: 'cartaz', cor: '#f7f7f2', esp: 0.0003, poly: [[-a, -b - h], [a, -b - h], [a, -b], [a + h, -b], [a + h, b], [a, b], [a, b + h], [-a, b + h], [-a, b], [-a - h, b], [-a - h, -b], [-a, -b]], raiz: [0, 0],
      linhas: [{ id: 'v1', tipo: 'vinco', a: [a, -b], b: [a, b], ang: -Math.PI / 2 }, { id: 'v2', tipo: 'vinco', a: [-a, -b], b: [-a, b], ang: -Math.PI / 2 }, { id: 'v3', tipo: 'vinco', a: [-a, b], b: [a, b], ang: -Math.PI / 2 }, { id: 'v4', tipo: 'vinco', a: [-a, -b], b: [a, -b], ang: -Math.PI / 2 }], cola: [], onda: 0, m: eu(0, 0.003 + h, 0), pai: 'ex-base', rel: null };
    const telhado = { id: 'ex-telhado', mat: 'cartaz', cor: '#c53030', esp: 0.0003, poly: [[-0.075, -0.055], [0.075, -0.055], [0.075, 0.055], [-0.075, 0.055]], raiz: [0, -0.04], linhas: [{ id: 'v5', tipo: 'vinco', a: [-0.075, 0], b: [0.075, 0], ang: -70 * Math.PI / 180 }], cola: [], onda: 0, m: eu(0, 0.003 + h + 0.0005 + 0.055 * Math.sin(35 * Math.PI / 180), 0, -35 * Math.PI / 180), pai: 'ex-corpo', rel: null };
    return { v: 1, pecas: [base, corpo, telhado] };
  }
  /** [376ª] peças do modelo do objeto: as que a pessoa montou na bancada (enquanto o modelo for o mesmo) ou as do roteiro de exemplo */
  const ROT = { padrao: 'casa', solar: 'solar', ponte: 'ponte', dado: 'dado' };
  function dadosDe(o) {
    const q = o && o.maquete366, mo = (o && ROT[o.modelo] && o.modelo) || 'padrao'; if (q && q.pecas && q.pecas.length && (q.modelo || 'padrao') === mo) return q;
    const R = window.MaqueteRoteiros376; if (R) { try { return { v: 1, pecas: R.montar(ROT[mo]), pronto376: mo }; } catch (e) { console.warn('[Maquete] exemplo', e); } } return exemplo();
  }
  const _comp = new Map();
  function compilado(T, dados, wf) {
    const k = (wf ? 'wf|' : '') + (dados.pronto376 || JSON.stringify(dados.pecas).length + '|' + hash(JSON.stringify(dados.pecas))); let c = _comp.get(k); if (c && c._T === T) return c;
    c = G().compilar(T, dados.pecas, { wf }); c._T = T; if (_comp.size > 30) _comp.delete(_comp.keys().next().value); _comp.set(k, c); return c;
  }
  function hash(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; }

  /* ═════════════ builds ═════════════ */
  /** bola de isopor (lisa ou pintada) apoiada no chão */
  function bola(P, c, pc, x, z) { const g = G().geometria(c.T, pc), m = G().materiais(c.T, pc, c.wf); P.add(g.face, m[0], x, pc.r, z, {}); }
  /** chapa de material de maquete (mesma geometria da bancada) */
  function chapa(P, c, mat, w, d, esp, cor) {
    const { T } = c; const pc = G().novaPeca(mat, w, d, { esp, cor }); const Gm = G().geometria(T, pc), M = G().materiais(T, pc, c.wf);
    Gm.face.deleteAttribute('plano'); P.add(Gm.face, M[0], 0, 0, 0, {}); P.add(Gm.borda, M[1], 0, 0, 0, {});
  }
  function pilha(P, c, mat, w, d, esp, n, cor) { for (let i = 0; i < n; i++) { const { T } = c; const pc = G().novaPeca(mat, w, d, { esp, cor }); const Gm = G().geometria(T, pc), M = G().materiais(T, pc, c.wf); Gm.face.deleteAttribute('plano'); P.add(Gm.face, M[0], (i % 2) * 0.004, i * esp * 1.02, (i % 3) * 0.003, { ry: (i % 2 ? 0.02 : -0.015) }); P.add(Gm.borda, M[1], (i % 2) * 0.004, i * esp * 1.02, (i % 3) * 0.003, { ry: (i % 2 ? 0.02 : -0.015) }); } }
  const corCartaz = (o) => CORES[o.corMaq366] || o.corMaq366 || CORES.azul;
  const B = {
    /* papel cartaz */
    'cartaz:folha': (P, c) => chapa(P, c, 'cartaz', c.W, c.D, 0.0003, corCartaz(c.obj)),
    'cartaz:meia': (P, c) => pilha(P, c, 'cartaz', c.W, c.D, 0.0003, 5, corCartaz(c.obj)),
    'cartaz:rolo': (P, c) => { const { K, T } = c, cor = corCartaz(c.obj); const m = K.plastico(parseInt(cor.slice(1), 16), 0.85); const r = c.D / 2; P.add(new T.CylinderGeometry(r, r, c.W, 28, 1, true), m, 0, r, 0, { rz: Math.PI / 2 }); P.cil(r * 0.72, r * 0.72, c.W - 0.002, 0, r, 0, m, { rz: Math.PI / 2, aberto: true, seg: 28 });   /* [378ª] o lado de dentro do rolo também tem face (olhando pela ponta, o papel sumia) */ P.add(new T.RingGeometry(r * 0.72, r, 28), m, c.W / 2, r, 0, { ry: Math.PI / 2 }); P.add(new T.RingGeometry(r * 0.72, r, 28), m, -c.W / 2, r, 0, { ry: -Math.PI / 2 }); P.caixa(0.003, 0.012, r * 2.1, 0.12, r, 0, K.plastico(0xc9a66b, 0.8)); },
    /* papelão */
    'papelao:chapaB': (P, c) => chapa(P, c, 'papelao', c.W, c.D, 0.003),
    'papelao:chapaE': (P, c) => chapa(P, c, 'papelaoE', c.W, c.D, 0.0015),
    'papelao:duplo': (P, c) => chapa(P, c, 'papelao', c.W, c.D, 0.007),
    'papelao:pilha': (P, c) => pilha(P, c, 'papelao', c.W, c.D, 0.003, 8),
    /* isopor */
    'isopor:placa10': (P, c) => chapa(P, c, 'isopor', c.W, c.D, 0.01), 'isopor:placa20': (P, c) => chapa(P, c, 'isopor', c.W, c.D, 0.02),
    'isopor:placa30': (P, c) => chapa(P, c, 'isopor', c.W, c.D, 0.03), 'isopor:placa50': (P, c) => chapa(P, c, 'isopor', c.W, c.D, 0.05),
    'isopor:bloco': (P, c) => chapa(P, c, 'isopor', c.W, c.D, c.H),
    /* [376ª] "Deve ter bolas de isopor para representar planetas e pintar com tinta a base de água" */
    'isopor:bola': (P, c) => bola(P, c, G().novaPeca('bola', c.H, 0, { id: 'b' }), 0, 0),
    'isopor:bolas': (P, c) => { let x = -c.W / 2; [100, 75, 60, 50, 35, 25, 20, 15].forEach((d) => { bola(P, c, G().novaPeca('bola', d / 1000, 0, { id: 'b' + d }), x + d / 2000, 0); x += d / 1000 + 0.006; }); },
    'isopor:planetas': (P, c) => { const R = window.MaqueteRoteiros376; if (!R) return; let x = -c.W / 2; R.montar('solar').filter((p) => p.forma === 'bola').forEach((p) => { bola(P, c, p, x + p.r, 0); x += p.r * 2 + 0.006; }); },
    'parana:folha': (P, c) => chapa(P, c, 'parana', c.W, c.D, 0.002), 'parana:pilha': (P, c) => pilha(P, c, 'parana', c.W, c.D, 0.002, 10),
    'pluma:a3': (P, c) => chapa(P, c, 'pluma', c.W, c.D, 0.005), 'pluma:grande': (P, c) => chapa(P, c, 'pluma', c.W, c.D, 0.005),
    /* balsa */
    'balsa:chapa': (P, c) => chapa(P, c, 'balsa', c.W, c.D, 0.002),
    'balsa:varetaQ': (P, c) => { const m = G().materiais(c.T, { mat: 'balsa' }, c.wf)[0]; for (let i = 0; i < 12; i++) P.caixa(c.W, 0.003, 0.003, 0, 0.0015 + Math.floor(i / 6) * 0.003, (i % 6 - 2.5) * 0.0032, m); },
    'balsa:varetaR': (P, c) => { const m = G().materiais(c.T, { mat: 'balsa' }, c.wf)[0]; for (let i = 0; i < 12; i++) P.cil(0.0015, 0.0015, c.W, 0, 0.0015 + Math.floor(i / 6) * 0.0028, (i % 6 - 2.5) * 0.0031, m, { rz: Math.PI / 2, seg: 8 }); },
    /* palitos */
    'palitos:churrasco': (P, c) => { const { K } = c, m = K.plastico(0xe1c48f, 0.8); for (let i = 0; i < 30; i++) { const a = (i * 2.399) % (Math.PI * 2), r = 0.0045 * Math.sqrt(i / 30); P.cil(0.0012, 0.0012, 0.25, 0, 0.0055 + r * Math.sin(a), r * Math.cos(a), m, { rz: Math.PI / 2, seg: 6 }); P.add(new c.T.ConeGeometry(0.0012, 0.008, 6), m, 0.129, 0.0055 + r * Math.sin(a), r * Math.cos(a), { rz: -Math.PI / 2 }); } P.toro(0.0065, 0.0008, 0.05, 0.0055, 0, K.borracha(0xb91c1c), { ry: Math.PI / 2 }); },
    'palitos:picole': (P, c) => { const { K, T } = c, m = K.plastico(0xe7cd9b, 0.8); const sh = new T.Shape(); const w = 0.01, l = 0.114; sh.moveTo(-l / 2 + w / 2, -w / 2); sh.lineTo(l / 2 - w / 2, -w / 2); sh.absarc(l / 2 - w / 2, 0, w / 2, -Math.PI / 2, Math.PI / 2, false); sh.lineTo(-l / 2 + w / 2, w / 2); sh.absarc(-l / 2 + w / 2, 0, w / 2, Math.PI / 2, Math.PI * 1.5, false); for (let i = 0; i < 20; i++) P.extrudar(sh, 0.002, (i % 3 - 1) * 0.0015, 0.001 + i * 0.002, 0, m, { rx: -Math.PI / 2, rz: (i % 5 - 2) * 0.09 * (i % 2 ? 1 : -1) }); const el = K.borracha(0xb91c1c); [-1, 1].forEach((s) => P.caixa(0.004, 0.041, 0.0012, 0, 0.0205, s * 0.0064, el)); P.caixa(0.004, 0.0012, 0.014, 0, 0.0406, 0, el); },   /* [378ª] a pilha tinha palitos no ar e atravessados: agora é um maço em leque, um sobre o outro, preso por um elástico */
    'palitos:fosforo': (P, c) => { const { K } = c, m = K.plastico(0xe9d3a4, 0.8), cab = K.plastico(0x7f1d1d, 0.6); P.caixa(0.053, 0.016, 0.036, 0, 0.008, 0, K.plastico(0xf2f2f2, 0.6)); P.caixa(0.054, 0.0165, 0.006, 0, 0.008, 0.0155, K.plastico(0x6b4423, 0.9)); for (let i = 0; i < 6; i++) { P.caixa(0.045, 0.0022, 0.0022, 0.03 + i * 0.001, 0.0011, 0.03 + i * 0.004, m, { ry: 0.2 * i }); P.esfera(0.0018, 0.053 + i * 0.001, 0.0012, 0.03 + i * 0.004 + 0.0015 * i, cab); } },
    /* colas */
    'cola:branca': (P, c) => { const { K } = c; P.torno([[0, 0], [0.022, 0], [0.024, 0.004], [0.024, 0.085], [0.02, 0.095], [0.008, 0.105], [0, 0.105]], 0, 0, 0, K.plastico(0xfafafa, 0.35)); P.add(new c.T.CylinderGeometry(0.0244, 0.0244, 0.045, 12, 1, true, -0.95, 1.9), K.plastico(0xf97316, 0.5), 0, 0.05, 0, { tinta: false }); P.add(new c.T.CylinderGeometry(0.0247, 0.0247, 0.014, 12, 1, true, -0.8, 1.6), K.plastico(0xfafafa, 0.5), 0, 0.054, 0, { tinta: false });   /* [378ª] rótulo colado na curva do frasco (era uma placa reta, solta na frente) */ P.torno([[0, 0], [0.008, 0], [0.008, 0.01], [0.004, 0.02], [0.0015, 0.032], [0, 0.034]], 0, 0.104, 0, K.plastico(0xf97316, 0.4)); },
    'cola:isopor': (P, c) => { const { K } = c; P.torno([[0, 0], [0.026, 0], [0.026, 0.07], [0.02, 0.08], [0, 0.08]], 0, 0, 0, K.plastico(0xf5f5f5, 0.4)); P.add(new c.T.CylinderGeometry(0.0265, 0.0265, 0.04, 24, 1, true), K.plastico(0x16a34a, 0.5), 0, 0.035, 0); P.torno([[0, 0], [0.01, 0], [0.01, 0.012], [0.003, 0.026], [0, 0.028]], 0, 0.08, 0, K.plastico(0x16a34a, 0.4)); },
    'cola:bastao': (P, c) => { const { K } = c; P.cil(0.011, 0.011, 0.075, 0, 0.0375, 0, K.plastico(0xf8fafc, 0.4)); P.cil(0.0112, 0.0112, 0.045, 0, 0.03, 0, K.plastico(0xdb2777, 0.4)); P.cil(0.0115, 0.0115, 0.028, 0, 0.089, 0, K.plastico(0xdb2777, 0.35)); },
    'cola:quente': (P, c) => { const { K } = c, pr = K.plastico(0x1f2937, 0.5), az = K.plastico(0x2563eb, 0.45); P.cil(0.018, 0.016, 0.13, 0, 0.11, 0, pr, { rz: Math.PI / 2 }); P.caixa(0.03, 0.1, 0.026, -0.03, 0.05, 0, az, { rz: -0.2 }); P.caixa(0.012, 0.045, 0.012, 0.0, 0.07, 0, K.plastico(0xf59e0b, 0.5), { rz: -0.2 }); P.add(new c.T.ConeGeometry(0.008, 0.03, 12), K.metal(0xb8860b, 0.3), 0.078, 0.11, 0, { rz: -Math.PI / 2 }); P.cil(0.0055, 0.0055, 0.06, -0.09, 0.11, 0, K.plastico(0xf1f5f9, 0.2), { rz: Math.PI / 2 }); for (let i = 0; i < 4; i++) P.cil(0.0055, 0.0055, 0.1, 0.06, 0.0055, 0.03 + i * 0.012, K.plastico(0xf1f5f9, 0.2), { rx: Math.PI / 2, rz: Math.PI / 2 }); },
    /* corte e medida ([377ª] estilete, tesoura, régua, esquadro, compasso e fio quente: js/objetos/ferramentas-corte-377.js) */
    'corte:base': (P, c) => { const { T, K } = c; const cv = document.createElement('canvas'); cv.width = 600; cv.height = 420; const g = cv.getContext('2d'); g.fillStyle = '#2d6a4f'; g.fillRect(0, 0, 600, 420); for (let i = 0; i <= 45; i++) { g.strokeStyle = i % 5 ? 'rgba(220,240,225,.3)' : 'rgba(240,255,245,.65)'; g.beginPath(); g.moveTo(i * 600 / 45, 0); g.lineTo(i * 600 / 45, 420); g.stroke(); } for (let j = 0; j <= 30; j++) { g.strokeStyle = j % 5 ? 'rgba(220,240,225,.3)' : 'rgba(240,255,245,.65)'; g.beginPath(); g.moveTo(0, j * 14); g.lineTo(600, j * 14); g.stroke(); } const tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; const m = new T.MeshStandardMaterial({ map: tx, roughness: 0.9 }); P.caixa(c.W, 0.003, c.D, 0, 0.0015, 0, K.plastico(0x1f4d3a, 0.9)); P.add(new T.PlaneGeometry(c.W, c.D), m, 0, 0.0031, 0, { rx: -Math.PI / 2 }); },
    /* acabamento */
    'acab:grama': (P, c) => { const { T, K } = c; const cv = document.createElement('canvas'); cv.width = cv.height = 256; const g = cv.getContext('2d'); g.fillStyle = '#3f7d2c'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 4000; i++) { g.fillStyle = ['#4f9a36', '#2f6b23', '#6bb04a', '#5a8a2e'][i % 4]; g.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5); } const tx = new T.CanvasTexture(cv); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.repeat.set(c.W / 0.1, c.D / 0.1); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; P.caixa(c.W, 0.002, c.D, 0, 0.001, 0, new T.MeshStandardMaterial({ map: tx, roughness: 1 })); void K; },
    'acab:arvore': (P, c) => { const { K } = c; P.cil(0.0012, 0.0018, 0.05, 0, 0.025, 0, K.plastico(0x6b4423, 0.8)); const v = K.plastico(0x2f855a, 0.95); [[0, 0.065, 0, 0.022], [0.012, 0.055, 0.006, 0.015], [-0.011, 0.058, -0.005, 0.016], [0.002, 0.082, 0.003, 0.014]].forEach(([x, y, z, r]) => P.esfera(r, x, y, z, v, { seg: 10, segV: 7 })); P.cil(0.012, 0.012, 0.003, 0, 0.0015, 0, K.plastico(0x8b5a2b, 0.8)); },
    'acab:bonecos': (P, c) => { const { K } = c; const cores = [0x1d4ed8, 0xb91c1c, 0x15803d, 0x7c3aed, 0xf59e0b, 0x334155]; for (let i = 0; i < 6; i++) { const x = (i % 3 - 1) * 0.012, z = (Math.floor(i / 3) - 0.5) * 0.012, m = K.plastico(cores[i], 0.6); P.cil(0.0018, 0.0022, 0.009, x, 0.0045, z, K.plastico(0x334155, 0.6)); P.cil(0.0025, 0.0022, 0.006, x, 0.012, z, m); P.esfera(0.0018, x, 0.0168, z, K.plastico(0xf1c27d, 0.6)); } },
    'acab:tinta': (P, c) => { const { K } = c; [0xdc2626, 0x2563eb, 0xfacc15, 0x16a34a, 0xffffff, 0x111827].forEach((cor, i) => { const x = (i % 3 - 1) * 0.032, z = (Math.floor(i / 3) - 0.5) * 0.032; P.cil(0.013, 0.013, 0.03, x, 0.015, z, K.plastico(0xf8fafc, 0.3)); P.cil(0.0135, 0.0135, 0.008, x, 0.034, z, K.plastico(cor, 0.4)); }); P.cil(0.0025, 0.002, 0.16, 0.0, 0.003, 0.055, K.plastico(0xb45309, 0.5), { rz: Math.PI / 2 }); P.cil(0.0035, 0.002, 0.02, 0.09, 0.003, 0.055, K.plastico(0x1f2937, 0.9), { rz: Math.PI / 2 }); },
    'acab:fita': (P, c) => { const { K, T } = c; P.add(new T.CylinderGeometry(0.035, 0.035, 0.025, 32, 1, true), K.plastico(0xf3e2b3, 0.85), 0, 0.0125, 0); P.add(ObjDet.virar378(new T.CylinderGeometry(0.0225, 0.0225, 0.025, 32, 1, true)), K.plastico(0xa16207, 0.9), 0, 0.0125, 0);   /* [378ª] o miolo de papelão olha para dentro (estava invisível) */ P.add(new T.RingGeometry(0.0225, 0.035, 32), K.plastico(0xe7d3a0, 0.9), 0, 0.025, 0, { rx: -Math.PI / 2 }); P.add(new T.RingGeometry(0.0225, 0.035, 32), K.plastico(0xe7d3a0, 0.9), 0, 0.0, 0, { rx: Math.PI / 2 }); },
    'acab:alfinetes': (P, c) => { const { K } = c; P.caixa(0.06, 0.012, 0.035, 0, 0.006, 0, K.plastico(0xf1f5f9, 0.3)); for (let i = 0; i < 10; i++) { const x = (i % 5 - 2) * 0.01, z = (Math.floor(i / 5) - 0.5) * 0.012; P.cil(0.0003, 0.0003, 0.025, x, 0.018, z, K.metal(0xc8ccd2, 0.2), { rz: 0.3 }); P.esfera(0.0018, x - 0.0037, 0.03, z, K.plastico([0xdc2626, 0x2563eb, 0xfacc15, 0x16a34a, 0xffffff][i % 5], 0.3)); } },
    'acab:lixa': (P, c) => { const { K } = c; P.caixa(c.W, 0.0006, c.D, 0, 0.0003, 0, K.plastico(0x9a3412, 1)); P.caixa(c.W, 0.0002, c.D, 0, 0.0007, 0, K.plastico(0x7c2d12, 1)); },
  };
  /** maquete montada na bancada: as peças compiladas (uma malha por material); escala = medidas do objeto ÷ medidas montadas */
  function buildMaquete(P, c) {
    const { T, obj } = c, dados = dadosDe(obj);
    const C = compilado(T, dados, c.wf); if (!C.partes.length) { P.caixa(c.W, 0.002, c.D, 0, 0.001, 0, c.K.plastico(0xb8875a)); return; }
    const sx = C.bbox[0] > 1e-4 ? c.W / C.bbox[0] : 1, sy = C.bbox[1] > 1e-4 ? c.H / C.bbox[1] : 1, sz = C.bbox[2] > 1e-4 ? c.D / C.bbox[2] : 1;
    C.partes.forEach((p) => P.add(p.geo.clone(), p.mat, 0, 0, 0, Math.abs(sx - 1) + Math.abs(sy - 1) + Math.abs(sz - 1) > 1e-3 ? { sx, sy, sz } : {}));
  }
  const MOD = {
    'maq-cartaz366': { rot: 'Papel cartaz (folha 48 × 66 cm, 8 cores)', ic: '🟦', m: { folha: ['Folha 48 × 66 cm', 0.48, 0.66, 0.0003, 'cartaz:folha'], meia: ['Meia folha 33 × 48 cm (5 folhas)', 0.33, 0.48, 0.002, 'cartaz:meia'], rolo: ['Rolo (folha enrolada)', 0.66, 0.06, 0.06, 'cartaz:rolo'] }, mat: 'cartaz' },
    'maq-papelao366': { rot: 'Papelão ondulado (onda B, onda E, parede dupla)', ic: '📦', m: { chapaB: ['Chapa onda B (3 mm) 50 × 70 cm', 0.5, 0.7, 0.003, 'papelao:chapaB'], chapaE: ['Chapa onda E / micro-ondulado (1,5 mm) 50 × 70 cm', 0.5, 0.7, 0.0015, 'papelao:chapaE'], duplo: ['Parede dupla BC (7 mm) 50 × 70 cm', 0.5, 0.7, 0.007, 'papelao:duplo'], pilha: ['Pilha de chapas (8 × onda B) 30 × 40 cm', 0.3, 0.4, 0.025, 'papelao:pilha'] }, mat: 'papelao' },
    'maq-isopor366': { rot: 'Isopor / EPS (placas, bloco e bolas)', ic: '⬜', m: { placa10: ['Placa 10 mm (50 × 100 cm)', 0.5, 1.0, 0.01, 'isopor:placa10'], placa20: ['Placa 20 mm (50 × 100 cm)', 0.5, 1.0, 0.02, 'isopor:placa20'], placa30: ['Placa 30 mm (50 × 100 cm)', 0.5, 1.0, 0.03, 'isopor:placa30'], placa50: ['Placa 50 mm (50 × 100 cm)', 0.5, 1.0, 0.05, 'isopor:placa50'], bloco: ['Bloco 20 × 20 × 10 cm', 0.2, 0.2, 0.1, 'isopor:bloco'], bolas: ['Bolas: 8 tamanhos (15 a 100 mm)', 0.422, 0.1, 0.1, 'isopor:bolas'], bola100: ['Bola 100 mm', 0.1, 0.1, 0.1, 'isopor:bola'], bola75: ['Bola 75 mm', 0.075, 0.075, 0.075, 'isopor:bola'], bola50: ['Bola 50 mm', 0.05, 0.05, 0.05, 'isopor:bola'], bola25: ['Bola 25 mm', 0.025, 0.025, 0.025, 'isopor:bola'], bolasPlan: ['Bolas pintadas: Sol e os 8 planetas', 0.438, 0.1, 0.1, 'isopor:planetas'] }, mat: 'isopor' },
    'maq-parana366': { rot: 'Papel paraná (papelão cinza 2 mm)', ic: '🟫', m: { folha: ['Folha 80 × 100 cm (2 mm)', 0.8, 1.0, 0.002, 'parana:folha'], pilha: ['Pilha A3 (10 folhas)', 0.297, 0.42, 0.021, 'parana:pilha'] }, mat: 'parana' },
    'maq-pluma366': { rot: 'Papel pluma / foam board (5 mm)', ic: '🗒️', m: { a3: ['A3 (29,7 × 42 cm)', 0.297, 0.42, 0.005, 'pluma:a3'], grande: ['50 × 70 cm', 0.5, 0.7, 0.005, 'pluma:grande'] }, mat: 'pluma' },
    'maq-balsa366': { rot: 'Madeira balsa (chapa e varetas)', ic: '🪵', m: { chapa: ['Chapa 10 × 91 cm (2 mm)', 0.91, 0.1, 0.002, 'balsa:chapa'], varetaQ: ['Varetas quadradas 3 × 3 mm (12 × 91 cm)', 0.91, 0.02, 0.006, 'balsa:varetaQ'], varetaR: ['Varetas redondas Ø 3 mm (12 × 91 cm)', 0.91, 0.02, 0.006, 'balsa:varetaR'] }, mat: 'balsa' },
    'maq-palitos366': { rot: 'Palitos (churrasco, picolé, fósforo)', ic: '🥢', m: { churrasco: ['Palitos de churrasco (30 × 25 cm)', 0.26, 0.012, 0.011, 'palitos:churrasco'], picole: ['Palitos de picolé (20)', 0.12, 0.05, 0.045, 'palitos:picole'], fosforo: ['Caixa de fósforos e palitos', 0.08, 0.06, 0.017, 'palitos:fosforo'] } },
    'maq-cola366': { rot: 'Colas (branca, de isopor, bastão, cola quente)', ic: '🧴', m: { branca: ['Cola branca (frasco 90 g)', 0.05, 0.05, 0.14, 'cola:branca'], isopor: ['Cola de isopor', 0.055, 0.055, 0.11, 'cola:isopor'], bastao: ['Cola bastão', 0.023, 0.023, 0.104, 'cola:bastao'], quente: ['Pistola de cola quente + bastões', 0.2, 0.08, 0.13, 'cola:quente'] } },
    'maq-corte366': { rot: 'Corte e medida (base, estilete, tesoura, régua, esquadro, compasso, fio quente)', ic: '✂️', m: { base: ['Base de corte A3 (45 × 30 cm)', 0.45, 0.3, 0.003, 'corte:base'], estilete: ['Estilete 18 mm', 0.16, 0.02, 0.02, 'corte:estilete'], tesoura: ['Tesoura', 0.13, 0.04, 0.008, 'corte:tesoura'], regua: ['Régua de aço 30 cm', 0.32, 0.03, 0.001, 'corte:regua'], esquadro: ['Esquadro 45° (20 cm)', 0.2, 0.2, 0.003, 'corte:esquadro'], compasso: ['Compasso', 0.06, 0.02, 0.13, 'corte:compasso'], fio: ['Cortador de isopor a fio quente', 0.06, 0.2, 0.19, 'corte:fio'] } },
    'maq-acabamento366': { rot: 'Acabamento (grama, árvores, bonecos, tinta, fita, alfinetes, lixa)', ic: '🌳', m: { grama: ['Grama sintética (placa 30 × 30 cm)', 0.3, 0.3, 0.002, 'acab:grama'], arvore: ['Árvore de maquete (esponja e arame)', 0.05, 0.05, 0.1, 'acab:arvore'], bonecos: ['Bonecos escala 1:100 (6)', 0.04, 0.03, 0.019, 'acab:bonecos'], tinta: ['Guache (6 potes) e pincel', 0.18, 0.12, 0.04, 'acab:tinta'], fita: ['Fita crepe (rolo)', 0.07, 0.07, 0.025, 'acab:fita'], alfinetes: ['Alfinetes (caixa)', 0.06, 0.035, 0.035, 'acab:alfinetes'], lixa: ['Lixa (folha 23 × 28 cm)', 0.23, 0.28, 0.001, 'acab:lixa'] } },
  };
  const DOCS = {
    'maq-cartaz366': 'Papel cartaz (~150 g/m², 0,3 mm): recorta com tesoura, dobra em vincos e curva em faixas. Na bancada: régua + risco, tesoura, dobra, curva e cola.',
    'maq-papelao366': 'Papelão ondulado: duas capas e o miolo em ondas (onda B ≈ 3 mm, E ≈ 1,5 mm, parede dupla BC ≈ 7 mm). Todo corte mostra o miolo ondulado. Corta com estilete, dobra nos vincos, encaixa e cola.',
    'maq-isopor366': 'Isopor (EPS, poliestireno expandido, pérolas fundidas): corta com estilete ou fio quente, encaixa e cola (com cola de isopor). Não dobra nem curva. As bolas servem para planetas, copas de árvore e cabeças de boneco. Pinte com guache ou acrílica, que são à base de água: o solvente do spray comum derrete o isopor.',
    'maq-parana366': 'Papel paraná (papelão cinza prensado, 2 mm): rígido, ótimo para bases e paredes. Corta com estilete; dobra só com vinco profundo.',
    'maq-pluma366': 'Papel pluma (foam board): espuma de poliestireno entre dois papéis, 5 mm. Leve e reto; corta com estilete.',
    'maq-balsa366': 'Madeira balsa: muito leve, corta com estilete; chapas finas curvam levemente; varetas para estruturas.',
    maquete366: 'Maquete montada na bancada: as peças cortadas, dobradas, curvadas e coladas viram um só objeto. "✂️ Editar na bancada" reabre as peças e "📖 Ver a montagem" mostra, ação por ação, como cada exemplo é feito: casa com varanda, sistema solar com bolas de isopor pintadas, ponte de palitos de picolé e dado de papel cartaz.',
  };

  /* ═════════════ painel e interação ═════════════ */
  const TIPOS_BANCADA = { 'maq-cartaz366': 'cartaz', 'maq-papelao366': 'papelao', 'maq-isopor366': 'isopor', 'maq-parana366': 'parana', 'maq-pluma366': 'pluma', 'maq-balsa366': 'balsa', 'maq-palitos366': 'espeto' };
  function abrirBancada(o, dono) {
    const B = window.MaqueteBancada366; if (!B) return;
    if (o.tipo === 'maquete366') { B.abrir({ objId: o.id, dono, pecas: dadosDe(o).pecas, exemplo: o.maquete366 ? null : ROT[o.modelo] || 'casa' }); return; }
    const modelo = o.modelo || '', mat = o.tipo === 'maq-palitos366' ? (modelo === 'picole' ? 'picole' : 'espeto') : /^bola/.test(modelo) ? 'bola' : TIPOS_BANCADA[o.tipo] || 'cartaz';
    B.abrir({ dono, material: mat === 'papelao' && modelo === 'chapaE' ? 'papelaoE' : mat, cor: o.tipo === 'maq-cartaz366' ? corCartaz(o) : null, origem: { x: (+o.x || 0) + 0.4, y: +o.y || 0, piso: o.piso || 0 } });
  }
  /* [376ª] exemplos montados ação por ação: js/maquete/maquete-roteiros-376.js */
  function painel() {
    document.querySelectorAll('.map2d-props-panel[data-panel-type="object"]').forEach((pn) => {
      if (!pn.isConnected || !pn.dataset.entityId) return;
      const dono = (window.View3D && View3D._container && View3D._container.contains(pn)) ? View3D : window.MapView, map = dono && dono._map, o = map && (map.objects || []).find((x) => String(x.id) === pn.dataset.entityId);
      const lin0 = pn.querySelector(':scope .mq366-linha'); if (!o || !(MOD[o.tipo] || o.tipo === 'maquete366')) { if (lin0) lin0.remove(); return; } if (lin0) return;
      const lin = document.createElement('div'); lin.className = 'mq366-linha'; lin.style.cssText = 'display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:4px 8px 0;font-size:12px;';
      let h = ''; if (o.tipo === 'maquete366') h += '<button type="button" class="btn sm" data-v="banc" title="Reabre as peças na bancada (cortar, dobrar, colar, encaixar)">✂️ Editar na bancada</button>' + (o.maquete366 ? '<span style="opacity:.8">' + ((o.maquete366.pecas || []).length) + ' peças</span>' : '') + '<button type="button" class="btn sm" data-v="roteiro" title="Abre a bancada e mostra a montagem passo a passo, com as ferramentas">📖 Ver a montagem</button>';
      else if (TIPOS_BANCADA[o.tipo]) h += '<button type="button" class="btn sm" data-v="banc" title="Abre a bancada de maquete com uma chapa deste material">✂️ Levar para a bancada</button>';
      if (o.tipo === 'maq-cartaz366') h += '<span>Cor</span><select data-v="cor">' + Object.keys(CORES).map((k) => '<option value="' + k + '">' + k + '</option>').join('') + '</select>';
      if (!h) return; lin.innerHTML = h;
      const b = lin.querySelector('[data-v="banc"]'); if (b) b.onclick = () => abrirBancada(o, dono);
      const rt = lin.querySelector('[data-v="roteiro"]'); if (rt) rt.onclick = () => window.MaqueteBancada366 && MaqueteBancada366.abrir({ dono, pecas: [], roteiro: ROT[o.modelo] || 'casa' });
      const s = lin.querySelector('[data-v="cor"]'); if (s) { s.value = o.corMaq366 || 'azul'; s.onchange = () => { o.corMaq366 = s.value; try { dono._saveMap ? dono._saveMap() : DB.saveMap(map); } catch (e) { /* ignora */ } try { const V = window.View3D; if (V && V._map === map && V._engine && V._engine.rebuildObjectIncremental) V._engine.rebuildObjectIncremental(o); } catch (e) { /* ignora */ } }; }
      ['pointerdown', 'mousedown', 'keydown'].forEach((t) => lin.addEventListener(t, (e) => e.stopPropagation()));
      const ref = pn.firstElementChild; if (ref && ref.nextSibling) pn.insertBefore(lin, ref.nextSibling); else pn.appendChild(lin);
    });
  }
  setInterval(painel, 600); if (window.AoPainel332) { try { AoPainel332(painel); } catch (e) { /* ignora */ } }
  (function registrarE() {
    const I = window.Interacao; if (!I || !I.registrar) { setTimeout(registrarE, 700); return; } if (I._mq366) return; I._mq366 = true;
    I.registrar({ id: 'maquete366', prioridade: 12, alvo(m) { const o = m && m.obj; if (!o || !(o.tipo === 'maquete366' || TIPOS_BANCADA[o.tipo]) || m.dist > 3.5) return null; return { rotulo: o.tipo === 'maquete366' ? '✂️ editar a maquete na bancada' : '✂️ levar para a bancada de maquete', executar: () => abrirBancada(o, window.View3D) }; } });
  })();

  /* ═════════════ registro ═════════════ */
  (function registrar(n) {
    const CC = window.CatalogoCasa, OC = window.ObjCategorias; if (!CC || !CC.reg || !window.ObjDet || !OC || !G()) { if (n < 200) setTimeout(() => registrar(n + 1), 300); return; } if (ObjDet.REG['maquete366']) return;
    const L = OC.CATEGORIAS; if (L && !L.some((c) => c.id === 'maquete')) { const i = L.findIndex((c) => c.id === 'outros'); L.splice(i >= 0 ? i : L.length, 0, { id: 'maquete', label: 'Maquetes — materiais, ferramentas e bancada', cor: '#d97757', icone: '📐' }); }
    Object.keys(MOD).forEach((tipo) => {
      const D = MOD[tipo], modelos = {}; Object.keys(D.m).forEach((k) => { const [rot, w, d, h, chave] = D.m[k]; modelos[k] = { rotulo: rot, w, d, h, semProto353: true, build: (P, c) => B[chave](P, c) }; });
      CC.reg(tipo, { rotulo: D.rot, icone: D.ic, cat: 'maquete', modelos, mao: true, nomeMao: D.rot.split(' (')[0].toLowerCase() });
    });
    CC.reg('maquete366', { rotulo: 'Maquete (montada na bancada: papelão, papel cartaz, isopor…)', icone: '🏠', cat: 'maquete', modelos: { padrao: { rotulo: 'Casa com varanda (ou a sua montagem)', w: 0.26, d: 0.2, h: 0.125, semProto353: true, build: buildMaquete }, solar: { rotulo: 'Sistema solar (bolas de isopor e palitos)', w: 0.62, d: 0.15, h: 0.155, semProto353: true, build: buildMaquete }, ponte: { rotulo: 'Ponte de palitos de picolé', w: 0.34, d: 0.17, h: 0.1065, semProto353: true, build: buildMaquete }, dado: { rotulo: 'Dado de papel cartaz', w: 0.0506, d: 0.0506, h: 0.0506, semProto353: true, build: buildMaquete } } });
    try { if (window.ObjDocs && ObjDocs.registrar) Object.keys(DOCS).forEach((k) => ObjDocs.registrar(k, { r: DOCS[k] })); } catch (e) { /* ignora */ }
  })(0);
  window.MaqueteMateriais366 = { MOD, B, exemplo, dadosDe, abrirBancada, CORES };
})();
