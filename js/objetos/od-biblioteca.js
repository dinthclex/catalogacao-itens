/* =====================================================================================================================
 * js/objetos/od-biblioteca.js — [234ª rodada, 12/10/2026] BIBLIOTECA MUNICIPAL (tipo 'biblioteca', window.ODBiblioteca).
 *
 * Pedido: "Gere estantes de livros proceduralmente e de forma performática. Cada livro (BookEntity) deve ser clicável e possuir um conteúdo
 * de texto real estruturado em seu banco de dados no IndexedDB [...] ROBÔ BIBLIOTECÁRIO [...] Utilize o SearchEngineInterpreter para fazer
 * o robô analisar perguntas do usuário de forma isolada e responder estritamente com base no conteúdo dos livros presentes no acervo.
 * Ex: 'Quais livros falam sobre a NBR 5410?' ou 'Explique-me o que é um disjuntor de acordo com o acervo'." Pesquisa: §47.
 *
 * MODELOS (tipologias pesquisadas)
 *   classica   salão de leitura à Labrouste (Ste-Geneviève, Paris, 1851): nave dupla com abóbadas de berço sobre arcos de ferro e uma
 *              espinha central de colunas finas de ferro fundido; estantes nas paredes em dois níveis com galerias (escadas nas pontas);
 *              mesas longas com luminárias verdes; nomes de autores gravados na fachada sob as janelas em arco.
 *   rotunda    sala circular com cúpula e óculo (Reading Room do British Museum, 1857; Library of Congress; Real Gabinete Português de
 *              Leitura): estantes em anel em dois níveis com galeria circular (escada radial ao fundo), mesas radiais e o balcão central
 *              do bibliotecário, de onde ele enxerga a sala inteira.
 *   moderna    planta livre (bibliotecas públicas contemporâneas): fachada de vidro em diagrid, área de acolhimento com balcão,
 *              autoatendimento, mesas e espaço infantil; acervo em fileiras de estantes dupla-face baixas (≈ 2 m) com corredores ≥ 1,2 m;
 *              mezanino de acervo com escada.
 * ACERVO: os livros nas estantes são InstancedMesh (uma por zona — o mesmo corte por distância do teatro/museu); cada instância aponta para
 *   um título do LibraryCatalog (BookEntity: instanceId → id do título, estante, prateleira). Organização pela CDD: cada prateleira guarda
 *   exemplares de um título, na ordem das classes; plaquinhas com a classe em cada estante. E num livro → leitor com o texto lido do
 *   IndexedDB (capítulos, ← →). E no robô (ou no painel) → conversa: a pergunta vai ao SearchEngineInterpreter.buscarAcervo com os livros
 *   lidos do IndexedDB; o robô responde (balão + voz), anda até a estante do livro citado, aponta e o livro pisca.
 * Interior montado só com a câmera dentro (descartado 1 s depois de sair) — robô e livros saem da GPU; posição do robô, última leitura
 * e conversas gravadas no objeto (mapa no IndexedDB).
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function rnd(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  const CLASSES = ['000 Generalidades e computação', '100 Filosofia', '200 Religião', '300 Ciências sociais', '400 Línguas', '500 Ciências', '600 Tecnologia', '700 Artes', '800 Literatura', '900 História'];
  const classeDe = (cdd) => Math.max(0, Math.min(9, Math.floor(parseFloat(cdd) / 100)));
  const titulos = () => { const L = window.LibraryCatalog ? LibraryCatalog.LIVROS.slice() : []; return L.sort((a, b) => parseFloat(a.cdd) - parseFloat(b.cdd)); };
  /** ponto local da estante (lx ao longo, lz para a frente) → local do prédio */
  const rot = (e, lx, lz) => [e.x + lx * Math.cos(e.ry) + lz * Math.sin(e.ry), e.z - lx * Math.sin(e.ry) + lz * Math.cos(e.ry)];

  /* ═════════════════════════════ layouts (estantes, mesas, grafo do robô, colisão interna) ═════════════════════════════ */
  function layout(mid) {
    const E = [], M = [], nos = [], ar = [], L = { E, M, nos, ar, mid };
    const no = (x, z, y) => { nos.push(y ? [x, z, y] : [x, z]); return nos.length - 1; };   /* [235ª] y = altura do nível (galeria/mezanino) para o robô subir */
    const est = (x, z, ry, w, h, prat, y, nivel, grupo, noA) => E.push({ x, z, ry, w, h, prat, y, nivel, grupo, prof: 0.34, no: noA == null ? -1 : noA });
    const cadeia = (ids) => { for (let i = 1; i < ids.length; i++) ar.push([ids[i - 1], ids[i]]); };
    if (mid === 'classica') {
      const zi = 8.75; L.zi = zi; L.xi = 21.75; L.yG = 3.0;
      const corr = (z, xs) => { const m = new Map(); xs.slice().sort((a, b) => a - b).forEach((x) => { if (!m.has(x)) m.set(x, no(x, z)); }); cadeia([...m.values()]); return m; };
      const xsF = [], xsB = []; for (let k = 0; k < 10; k++) xsB.push(+(-17.65 + k * 3.9).toFixed(2)); for (let k = 0; k < 4; k++) { xsF.push(+(-19.4 + 4.35 * (k + 0.5)).toFixed(2), +(2 + 4.35 * (k + 0.5)).toFixed(2)); }
      L.home = no(0, 2.3); const s1 = no(2.3, 2.3), cB = no(2.3, 0); const cf = corr(5.9, xsF.concat([2.3])), cb = corr(-5.9, xsB.concat([2.3]));
      ar.push([L.home, s1], [s1, cf.get(2.3)], [s1, cB], [cB, cb.get(2.3)]);
      xsB.forEach((x, k) => { const n = no(x, -7.7); ar.push([cb.get(x), n]); est(x, -zi + 0.17, 0, 3.8, 2.5, 6, 0.1, 0, 'terreo-fundos-' + (k < 5 ? 'o' : 'l'), n); });
      xsF.forEach((x) => { const n = no(x, 7.7); ar.push([cf.get(x), n]); est(x, zi - 0.17, Math.PI, 4.25, 2.5, 6, 0.1, 0, 'terreo-frente-' + (x < 0 ? 'o' : 'l'), n); });
      /* [235ª] "o robô deve subir às galerias": nós na altura da galeria (2,9 m acima do piso do robô), ligados pelas duas escadas das pontas */
      const yg = 2.9, gF = [], gB = [];
      for (let k = 0; k < 10; k++) { gB.push(no(-21.1 + 4.1 * (k + 0.5), -7.85, yg)); gF.push(no(-19.9 + 4.1 * (k + 0.5), 7.85, yg)); }
      cadeia(gB); cadeia(gF);
      const eB0 = no(20.55, 3.6), eB1 = no(20.55, -3.7, yg), eB2 = no(20.6, -6.4, yg), eF0 = no(-20.55, -3.6), eF1 = no(-20.55, 3.7, yg), eF2 = no(-20.6, 6.4, yg), lB = no(19.4, 2.3), lF = no(-19.4, -2.3);
      ar.push([s1, lB], [lB, eB0], [eB0, eB1], [eB1, eB2], [eB2, gB[9]], [cB, lF], [lF, eF0], [eF0, eF1], [eF1, eF2], [eF2, gF[0]]);
      for (let k = 0; k < 10; k++) { est(-21.1 + 4.1 * (k + 0.5), -zi + 0.17, 0, 4.0, 2.3, 6, 3.0, 1, 'galeria-fundos-' + (k < 5 ? 'o' : 'l'), gB[k]); est(-19.9 + 4.1 * (k + 0.5), zi - 0.17, Math.PI, 4.0, 2.3, 6, 3.0, 1, 'galeria-frente-' + (k < 5 ? 'o' : 'l'), gF[k]); }
      [-1, 1].forEach((s) => [[-13.5, 7], [-6.25, 6.5], [6.25, 6.5], [13.5, 7]].forEach(([x, w]) => M.push({ tipo: 'longa', x, z: s * 4.3, w, d: 1.1, ry: 0, zona: 'leitura-' + (x < 0 ? 'o' : 'l') })));
      L.balcao = { tipo: 'reto', x: 0, z: 3.4, w: 2.6, ry: 0 };
    } else if (mid === 'rotunda') {
      const n = 28, st = TAU / n, rS = 14.8 - 0.17; L.R = 15.1; L.yG = 3.4;
      const ring = new Map(); for (let k = 0; k < 24; k++) { if (k === 12) continue; const a = k * TAU / 24; ring.set(k, no(Math.sin(a) * 12.3, Math.cos(a) * 12.3)); }
      for (let k = 0; k < 23; k++) if (ring.has(k) && ring.has(k + 1)) ar.push([ring.get(k), ring.get(k + 1)]); ar.push([ring.get(23), ring.get(0)]);
      L.home = no(0, 0); const g = no(0, 3.6); ar.push([L.home, g], [g, ring.get(0)]);
      /* [235ª] galerias acessíveis ao robô: contorna o balcão por um arco de 3,7 m, sobe a escada radial até a galeria 1 (3,3 m) e a escada
         em caracol (a oeste) até a galeria 2 — o 3º nível de estantes (6,3 m) */
      const yg1 = 3.3, yg2 = 6.3; L.yG2 = 6.4;
      const arco = [g]; for (let k = 1; k <= 4; k++) arco.push(no(Math.sin(k * Math.PI / 4) * 3.7, Math.cos(k * Math.PI / 4) * 3.7)); cadeia(arco);
      const sB = no(0, -7.0), sT = no(0, -13.55, yg1); ar.push([arco[4], sB], [sB, sT]);
      const G1 = [], G2 = []; for (let k = 0; k < 24; k++) { const a = k * TAU / 24; G1.push(no(Math.sin(a) * 14.05, Math.cos(a) * 14.05, yg1)); G2.push(no(Math.sin(a) * 14.05, Math.cos(a) * 14.05, yg2)); }
      cadeia(G1); cadeia(G2); ar.push([G1[23], G1[0]], [G2[23], G2[0]], [sT, G1[12]]);
      L.caracol = { x: -11.75, z: 0, r: 0.75, y0: 3.4, y1: 6.4 };
      const cB0 = no(-12.55, 0, yg1); ar.push([G1[18], cB0]); let antC = cB0;
      for (let k = 1; k <= 8; k++) { const a = Math.PI + k * TAU / 8, y = yg1 + (yg2 - yg1) * k / 8; const nk = no(L.caracol.x + Math.cos(a) * 0.8, L.caracol.z - Math.sin(a) * 0.8, y); ar.push([antC, nk]); antC = nk; }
      ar.push([antC, G2[18]]);
      const noAnel = (lista, a) => lista[Math.round(((a % TAU) + TAU) % TAU / (TAU / 24)) % 24];
      const w = 2 * rS * Math.sin(st / 2) - 0.08, setor = (a) => Math.floor((((a + Math.PI / 8) % TAU) + TAU) % TAU / (Math.PI / 4)) % 8;
      for (let k = 0; k < n; k++) {
        const a = (k + 0.5) * st, x = Math.sin(a) * rS, z = Math.cos(a) * rS, ad = ((a + Math.PI) % TAU) - Math.PI;
        let kk = Math.round(a / (TAU / 24)) % 24; if (kk === 12) kk = a < Math.PI ? 11 : 13;
        const nE = no(Math.sin(a) * 13.7, Math.cos(a) * 13.7); ar.push([ring.get(kk), nE]);
        if (Math.abs(ad) > 0.3) est(x, z, a + Math.PI, w, 2.9, 6, 0.1, 0, 'terreo-' + setor(a), nE);
        est(x, z, a + Math.PI, w, 2.6, 5, 3.4, 1, 'galeria-' + setor(a), noAnel(G1, a));
        est(x, z, a + Math.PI, w, 1.95, 4, 6.4, 2, 'galeria2-' + setor(a), noAnel(G2, a));   /* [235ª] 3º nível */
      }
      for (let k = 0; k < 12; k++) { const a = (15 + 30 * k) * Math.PI / 180; M.push({ tipo: 'radial', x: Math.sin(a) * 7.5, z: Math.cos(a) * 7.5, w: 1.0, d: 7, ry: a, zona: 'leitura-' + Math.floor(k / 3) }); }
      L.balcao = { tipo: 'anel', x: 0, z: 0, r: 2.5 };
    } else {
      L.xi = 19.75; L.zi = 14.75; L.yM = 4.2;
      const xsE = [-13, -10, -7, -4, 4, 7, 10, 13], aisles = [0.6, -2.75, -6.25, -9.9], rows = [-1, -4.5, -8], an = aisles.map((z) => { const m = new Map(); [...xsE, 0].sort((a, b) => a - b).forEach((x) => m.set(x, no(x, z))); cadeia([...m.values()]); return m; });
      const main = new Map(); [-13, -10, -7, -6, -4, 0, 4, 7, 10, 13].forEach((x) => main.set(x, no(x, 3.5))); cadeia([...main.values()]);
      cadeia([main.get(0)].concat(an.map((m) => m.get(0))));
      L.home = no(-6, 8.4); ar.push([L.home, main.get(-6)]);
      rows.forEach((z, r) => xsE.forEach((x) => { const lado = x < 0 ? 'o' : 'l'; est(x, z + 0.17, 0, 2.9, 2.0, 5, 0.05, 0, 'fileira' + r + '-' + lado, an[r].get(x)); est(x, z - 0.17, Math.PI, 2.9, 2.0, 5, 0.05, 0, 'fileira' + r + '-' + lado, an[r + 1].get(x)); }));
      /* [235ª] o robô sobe ao mezanino pela escada da direita: nós a 4,1 m sobre a passarela do mezanino */
      const ym = 4.1, mz = []; for (let k = 0; k <= 10; k++) mz.push(no(-17.5 + 3.1 * k, -13.3, ym)); cadeia(mz);
      const eM0 = no(18.6, -0.8), eM1 = no(18.6, -12.0, ym), eM2 = no(17.5, -12.9, ym); ar.push([main.get(13), eM0], [eM0, eM1], [eM1, eM2], [eM2, mz[10]]);
      for (let k = 0; k <= 10; k++) { const x = -17.5 + 3.1 * k; est(x, -14.75 + 0.17, 0, 3.0, 2.2, 5, 4.2, 1, 'mezanino-' + (x < 0 ? 'o' : 'l'), mz[k]); }
      [[5, 8.5], [10.5, 8.5], [5, 12], [10.5, 12]].forEach(([x, z]) => M.push({ tipo: 'redonda', x, z, w: 1.3, d: 1.3, ry: 0, zona: 'acolhimento' }));
      L.balcao = { tipo: 'reto', x: -6, z: 9.5, w: 3.2, ry: 0 };
    }
    E.forEach((e, i) => { e.i = i; });
    E.forEach((e) => { if (e.no >= 0) return; let b = null; E.forEach((f) => { if (f.nivel === 0 && f.no >= 0 && Math.sign(f.z) === Math.sign(e.z) && (!b || Math.abs(f.x - e.x) < Math.abs(b.x - e.x))) b = f; }); e.no = b ? b.no : L.home; });   /* galeria: o robô para embaixo e aponta */
    return L;
  }

  /* ═════════════════════════════ exterior (sempre presente) ═════════════════════════════ */
  function placa(K, txt, cor, fonte) { return K.textura('bibliotecaTex:' + txt + cor, (g, w, h) => { g.fillStyle = cor; g.fillRect(0, 0, w, h); g.fillStyle = '#f8fafc'; g.font = 'bold ' + (h * 0.5) + 'px ' + (fonte || 'Georgia, serif'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2); }, 1024, 128); }
  const AUTORES = 'MOISÉS · HOMERO · SÓFOCLES · PLATÃO · ARISTÓTELES · EUCLIDES · ARQUIMEDES · VIRGÍLIO · CÍCERO · SÊNECA · PTOLOMEU · AGOSTINHO · DANTE · PETRARCA · GUTENBERG · COPÉRNICO · CAMÕES · CERVANTES · SHAKESPEARE · GALILEU · KEPLER · DESCARTES · PASCAL · NEWTON · LEIBNIZ · VOLTAIRE · FRANKLIN · LAVOISIER · VOLTA · AMPÈRE · FARADAY · MACHADO DE ASSIS';
  function texNomes(K) { return K.textura('bibliotecaTex:nomes', (g, w, h) => { g.fillStyle = '#d9cdb2'; g.fillRect(0, 0, w, h); g.fillStyle = '#5b4a33'; g.font = 'bold 22px Georgia, serif'; g.textBaseline = 'middle'; const pal = AUTORES.split(' · '); let y = 26, x = 10; pal.concat(pal).forEach((p) => { const t = p + '   '; const tw = g.measureText(t).width; if (x + tw > w - 10) { x = 10; y += 34; } if (y < h) g.fillText(t, x, y); x += tw; }); }, 2048, 256); }
  /** parede (no plano XY local, espessura em z) com vãos em arco: janelas [{ x, y0, y1, w }] */
  function paredeArcos(P, mat, L, H, t, x, y, z, ry, vaos) {
    const T = P.T, s = new T.Shape(); s.moveTo(-L / 2, 0); s.lineTo(L / 2, 0); s.lineTo(L / 2, H); s.lineTo(-L / 2, H); s.closePath();
    vaos.forEach((v) => { const h = new T.Path(), r = v.w / 2; h.moveTo(v.x - r, v.y0); h.lineTo(v.x - r, v.y1 - r); h.absarc(v.x, v.y1 - r, r, Math.PI, 0, true); h.lineTo(v.x + r, v.y0); h.closePath(); s.holes.push(h); });
    P.extrudar(s, t, x, y, z, mat, { ry, curva: 8 });
  }
  const DEF = {
    classica: { rot: 'Biblioteca — clássica (salão de leitura à Labrouste, galerias)', W: 46, D: 22, H: 17, dentro: (p) => Math.abs(p.x) < 22 && Math.abs(p.z) < 9.05 && p.y < 15,
      build(P, c) {
        const K = c.K, T = P.T, ped = K.pintado(0xe3d7bd), ped2 = K.pintado(0xcbbd9c), vid = K.vidro(0x9fb8c8, 0.35), W = 44, D = 18, H = 14;
        P.caixa(W + 0.8, 0.1, D + 0.8, 0, 0.05, 0, ped2);
        const jan = (L, n, porta) => { const v = []; for (let i = 0; i < n; i++) { const x = -L / 2 + L * (i + 0.5) / n; if (porta && Math.abs(x) < 2.6) continue; v.push({ x, y0: 7.2, y1: 12.2, w: 1.5 }); } if (porta) v.push({ x: 0, y0: 0.1, y1: 5.0, w: 2.8 }); return v; };
        [-1, 1].forEach((s) => { paredeArcos(P, ped, W, H, 0.5, 0, 0, s * D / 2, 0, jan(W, 19, s > 0)); P.caixa(W - 1, 4.9, 0.08, 0, 9.7, s * D / 2, vid); });
        [-1, 1].forEach((s) => { paredeArcos(P, ped, D - 0.5, H, 0.5, s * W / 2, 0, 0, Math.PI / 2, jan(D - 0.5, 7, false)); P.caixa(0.08, 4.9, D - 1.5, s * W / 2, 9.7, 0, vid); });
        const nm = texNomes(K); [-1, 1].forEach((s) => { P.add(new T.PlaneGeometry(W - 3, 2.2), nm, 0, 5.9, s * (D / 2 + 0.27), { ry: s > 0 ? 0 : Math.PI }); P.caixa(W + 0.4, 0.35, 0.7, 0, 7.0, s * D / 2, ped2); P.caixa(W + 0.6, 0.5, 0.9, 0, H - 0.25, s * D / 2, ped2); });
        for (let i = 0; i <= 20; i++) [-1, 1].forEach((s) => { const x = -W / 2 + W * i / 20; if (s > 0 && Math.abs(x) < 2.6) return; P.caixa(0.5, 7.0, 0.3, x, 3.5, s * (D / 2 + 0.3), ped2); });
        const tl = K.pintado(0x5b6470); [-1, 1].forEach((s) => P.caixa(W + 1, 0.2, D / 2 + 1.3, 0, H + 1.3, s * (D / 4 + 0.4), tl, { rx: s * 0.27 }));
        [-1, 1].forEach((s) => { const tri = new T.Shape(); tri.moveTo(-D / 2 - 0.4, 0); tri.lineTo(D / 2 + 0.4, 0); tri.lineTo(0, 2.7); tri.closePath(); P.extrudar(tri, 0.4, s * W / 2, H, 0, ped, { ry: Math.PI / 2 }); });
        P.add(new T.PlaneGeometry(9, 0.9), placa(K, 'BIBLIOTECA MUNICIPAL', '#3f3a33'), 0, 5.4, D / 2 + 0.28);
        for (let k = 0; k < 3; k++) P.caixa(7 - k * 0.6, 0.12, 0.45, 0, 0.06 + k * 0.12, D / 2 + 1.4 - k * 0.4, ped2);
      } },
    rotunda: { rot: 'Biblioteca — rotunda (sala circular com cúpula, galeria e balcão central)', W: 34, D: 40, H: 22, dentro: (p) => (Math.hypot(p.x, p.z) < 15.0 || (Math.abs(p.x) < 1.6 && p.z > 14 && p.z < 16)) && p.y < 20,
      build(P, c) {
        const K = c.K, T = P.T, ped = K.pintado(0xe6dcc6), ped2 = K.pintado(0xcdbf9f), R = 15.4, H = 11;
        P.cil(R + 0.6, R + 0.6, 0.1, 0, 0.05, 0, ped2, { seg: 64 });   /* [367ª] topo a 0,10 m: o piso de madeira do interior (0,10–0,12) não briga mais com a base (z-fighting) */
        const gv = 1.3 / R, pedD = ped.clone(); pedD.side = T.DoubleSide;   /* tambor com o vão da porta em +z (θ = 0) e verga acima dela */
        [[R, ped], [R - 0.5, pedD]].forEach(([rr, mt]) => { P.add(new T.CylinderGeometry(rr, rr, H, 64, 1, true, gv, TAU - 2 * gv), mt, 0, H / 2, 0); P.add(new T.CylinderGeometry(rr, rr, H - 4.3, 4, 1, true, -gv, 2 * gv), mt, 0, 4.3 + (H - 4.3) / 2, 0); });
        for (let k = 0; k < 24; k++) { const a = (k + 0.5) * TAU / 24; P.caixa(1.3, 2.6, 0.12, Math.sin(a) * (R + 0.04), 8.4, Math.cos(a) * (R + 0.04), K.vidro(0x8fb3c9, 0.6), { ry: a }); P.caixa(0.5, H, 0.4, Math.sin(a + TAU / 48) * (R + 0.15), H / 2, Math.cos(a + TAU / 48) * (R + 0.15), ped2, { ry: a }); }
        P.cil(R + 0.5, R + 0.5, 0.7, 0, H + 0.35, 0, ped2, { seg: 64 });
        P.esfera(R, 0, H + 0.7, 0, K.pintado(0x6f9f8c), { seg: 48, segV: 16, thetaL: Math.PI / 2, sy: 0.6 });
        P.cil(2.2, 2.2, 1.8, 0, H + 0.7 + R * 0.6 - 0.3, 0, K.vidro(0xcfe8f5, 0.4), { seg: 20 }); P.esfera(2.4, 0, H + 0.7 + R * 0.6 + 0.6, 0, K.pintado(0x6f9f8c), { seg: 20, segV: 6, thetaL: Math.PI / 2, sy: 0.5 }); P.cil(2.4, 2.4, 0.1, 0, H + 0.7 + R * 0.6 + 0.56, 0, K.pintado(0x6f9f8c), { seg: 20 });   /* [378ª] beiral fechado por baixo */
        /* pórtico de entrada (+z) */
        P.caixa(8, 0.5, 4.6, 0, 0.25, R + 2.0, ped2); for (let i = 0; i < 4; i++) { const x = -3 + i * 2; P.cil(0.32, 0.36, 6.4, x, 0.5 + 3.2, R + 3.6, ped, { seg: 16 }); } P.caixa(8.2, 0.9, 4.8, 0, 7.35, R + 2.0, ped2);
        const tri = new T.Shape(); tri.moveTo(-4.2, 0); tri.lineTo(4.2, 0); tri.lineTo(0, 1.8); tri.closePath(); P.extrudar(tri, 0.6, 0, 7.8, R + 4.0, ped2);
        P.add(new T.PlaneGeometry(6.4, 0.6), placa(K, 'BIBLIOTECA MUNICIPAL', '#3f3a33'), 0, 7.35, R + 4.42);
        [-1.35, 1.35].forEach((x) => P.caixa(0.25, 4.3, 0.7, x, 2.15, R - 0.25, K.pintado(0x2b2118))); P.caixa(2.95, 0.3, 0.7, 0, 4.3, R - 0.25, K.pintado(0x2b2118));   /* batentes da porta */
      } },
    moderna: { rot: 'Biblioteca — moderna (planta livre, diagrid de vidro, mezanino)', W: 42, D: 32, H: 10, dentro: (p) => Math.abs(p.x) < 20 && Math.abs(p.z) < 15 && p.y < 10,
      build(P, c) {
        const K = c.K, T = P.T, br = K.pintado(0xf1f5f9), vid = K.vidro(0x9fd3ea, 0.28), ac = K.metal(0x334155), W = 40, D = 30, H = 9;
        P.caixa(W + 0.4, 0.05, D + 0.4, 0, 0.025, 0, K.pintado(0xd6d3d1)); P.caixa(W + 3, 0.5, D + 3, 0, H + 0.25, 0, br); P.caixa(W, H, 0.4, 0, H / 2, -D / 2, br);
        const diag = (L, x0, z0, ry) => { P.caixa(L, H, 0.06, x0, H / 2, z0, vid, { ry }); const n = Math.round(L / 3); for (let i = 0; i < n; i++) { const u = -L / 2 + L * (i + 0.5) / n; [1, -1].forEach((sg) => { const lx = u, px = x0 + lx * Math.cos(ry), pz = z0 - lx * Math.sin(ry); P.caixa(0.12, Math.hypot(H, L / n), 0.12, px, H / 2, pz, ac, { ry, rz: sg * Math.atan2(L / n, H) }); }); } P.caixa(L, 0.2, 0.2, x0, 0.1, z0, ac, { ry }); P.caixa(L, 0.2, 0.2, x0, H - 0.1, z0, ac, { ry }); };
        diag(W, 0, D / 2, 0); diag(D, -W / 2, 0, Math.PI / 2); diag(D, W / 2, 0, Math.PI / 2);
        P.caixa(3.4, 2.8, 0.1, 0, 1.4, D / 2 + 0.05, K.pintado(0x0f172a));   /* portas de vidro escuro (vão) */
        P.add(new T.PlaneGeometry(10, 1), placa(K, 'BIBLIOTECA', '#0f172a', 'system-ui, sans-serif'), 0, H + 0.25, D / 2 + 1.52);
        P.caixa(W, 0.3, 3.15, 0, 4.2 - 0.15, -D / 2 + 1.6, br);   /* mezanino (visto pelo vidro) */
      } },
  };

  /* ═════════════════════════════ interior ═════════════════════════════ */
  function texLombada(eng) { if (texLombada.t) return texLombada.t; const T = eng.THREE, cv = document.createElement('canvas'); cv.width = 32; cv.height = 128; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 32, 128); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, 12, 32, 4); g.fillRect(0, 112, 32, 4); g.fillStyle = 'rgba(255,240,200,.85)'; g.fillRect(6, 30, 20, 26); g.fillStyle = 'rgba(0,0,0,.3)'; for (let i = 0; i < 3; i++) g.fillRect(9, 35 + i * 7, 14, 2); const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; return (texLombada.t = t); }
  function texClasse(eng, cl) { const T = eng.THREE, cv = document.createElement('canvas'); cv.width = 256; cv.height = 48; const g = cv.getContext('2d'); g.fillStyle = '#1f2937'; g.fillRect(0, 0, 256, 48); g.fillStyle = '#fbbf24'; g.font = 'bold 22px system-ui'; g.textBaseline = 'middle'; g.fillText(CLASSES[cl].slice(0, 22), 8, 24); const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; return t; }
  /** [367ª] "Assa" um grupo estático: junta todas as malhas simples (inclusive as de P.sub — mesas, cadeiras, balcão) numa malha por material.
   *  Ficam de fora: InstancedMesh (livros), partes móveis (odMovel), malhas com userData próprio (pick, robô…), multimaterial e skinned. */
  function assar367(T, raiz) {
    const J = window.ObjDet && ObjDet.juntar; if (!J) return 0; raiz.updateMatrixWorld(true);
    const inv = new T.Matrix4().copy(raiz.matrixWorld).invert(), baldes = new Map(), OK = { tinta: 1, odLampada: 1 };
    const vai = (o) => { o.children.slice().forEach((c) => {
      if (c.userData && c.userData.odMovel) return;
      if (c.isMesh && !c.isInstancedMesh && !c.isSkinnedMesh && !Array.isArray(c.material) && c.geometry && c.geometry.attributes.position && !c.morphTargetInfluences && Object.keys(c.userData || {}).every((k) => OK[k])) {
        const ch = c.material.uuid + (c.userData.odLampada ? '|L' : ''); let b = baldes.get(ch); if (!b) baldes.set(ch, (b = { mat: c.material, lamp: !!c.userData.odLampada, tinta: !!c.userData.tinta, itens: [], malhas: [] }));
        b.itens.push({ geo: c.geometry, m: new T.Matrix4().multiplyMatrices(inv, c.matrixWorld) }); b.malhas.push(c);
      }
      vai(c);
    }); };
    vai(raiz); let n = 0;
    baldes.forEach((b) => { if (b.malhas.length < 2) return; b.malhas.forEach((m) => m.parent && m.parent.remove(m)); const geo = J(T, b.itens); if (!geo) return; const m = new T.Mesh(geo, b.mat); m.castShadow = !b.lamp; m.receiveShadow = true; if (b.tinta) m.userData.tinta = true; if (b.lamp) m.userData.odLampada = true; raiz.add(m); n += b.malhas.length; });
    const limpar = (o) => { o.children.slice().forEach((c) => { limpar(c); if (!c.isMesh && !c.isLight && !c.children.length && !(c.userData && c.userData.odMovel)) o.remove(c); }); }; limpar(raiz);
    return n;
  }
  function construirInterior(R) {
    const eng = R.eng, T = eng.THREE, K = OD.kit(eng, false), L = R.L, g = new T.Group(); g.name = 'bibliotecaTex:interior'; R.g.add(g);
    const zonas = [], porNome = new Map(), mats = [], geos = [], TIT = titulos(), nT = TIT.length || 1;
    /* [367ª] rotunda (sala única de 30 m, sempre inteira dentro da distância de renderização): todas as zonas usam UM só conjunto de peças estáticas, mesclado por material ("assado") — de ~250 para ~10 chamadas de desenho; os livros continuam em InstancedMesh por zona */
    const Pcomum = R.mid === 'rotunda' ? new OD.Pecas(T, K) : null;
    const zona = (nome) => { if (porNome.has(nome)) return porNome.get(nome); const gz = new T.Group(); gz.name = 'bibliotecaTex:zona:' + nome; g.add(gz); const z = { nome, g: gz, P: Pcomum || new OD.Pecas(T, K), est: [] }; porNome.set(nome, z); zonas.push(z); return z; };
    const mad = K.madeira(R.mid === 'moderna' ? 0xc8a77a : 0x6b3f1f), madC = K.madeira(0x8a5a33), ferro = K.metal(0x2f3640), verde = K.pintado(0x1f5f3a), lum = K.emissor(0xfff1c8, 1.4), lumV = K.emissor(0x9ee6a8, 0.9);
    /* estantes: caixa de madeira + prateleiras; cada prateleira guarda um título (ordem CDD) */
    L.E.forEach((e) => {
      const z = zona(e.grupo); z.est.push(e); const P = z.P, sp = (e.h - 0.12) / e.prat; e.titulos = [];
      for (let s = 0; s < e.prat; s++) e.titulos.push((e.i * e.prat + s) % nT);
      P.sub(e.x, e.y, e.z, { ry: e.ry }, (Q) => {
        [-1, 1].forEach((sg) => Q.caixa(0.03, e.h, e.prof, sg * (e.w / 2 - 0.015), e.h / 2, 0, mad)); Q.caixa(e.w, e.h, 0.02, 0, e.h / 2, -e.prof / 2 + 0.01, mad);
        for (let s = 0; s <= e.prat; s++) Q.caixa(e.w - 0.04, 0.025, e.prof - 0.02, 0, 0.06 + s * sp, 0.01, mad); Q.caixa(e.w + 0.04, 0.06, e.prof + 0.04, 0, e.h + 0.03, 0, madC);
      });
    });
    /* plaquinhas de classe (uma textura por classe usada) */
    const plq = new Map(); L.E.forEach((e) => { const t0 = TIT[e.titulos[0]]; if (!t0) return; const cl = classeDe(t0.cdd); if (!plq.has(cl)) { const tx = texClasse(eng, cl), mt = new T.MeshBasicMaterial({ map: tx }); mats.push(mt); plq.set(cl, mt); } const pz = zona(e.grupo).P, [px, pz2] = rot(e, 0, e.prof / 2 + 0.03); pz.add(new T.PlaneGeometry(0.62, 0.12), plq.get(cl), px, e.y + e.h - 0.05, pz2, { ry: e.ry }); });
    /* livros: InstancedMesh por zona (BookEntity: instanceId → título, estante, prateleira) */
    const geoL = new T.BoxGeometry(1, 1, 1); { const ix = geoL.index.array, nv = []; for (let f = 0; f < 6; f++) if (f !== 3 && f !== 5) for (let i = 0; i < 6; i++) nv.push(ix[f * 6 + i]); geoL.setIndex(nv); geoL.clearGroups(); }   /* [367ª] livro sem as faces de baixo e de trás (nunca vistas na prateleira): 12 → 8 triângulos por livro */
    geos.push(geoL); const matL = new T.MeshLambertMaterial({ color: 0xffffff, map: texLombada(eng) });   /* [367ª] Lambert: bem mais leve por pixel que o Standard, com aparência igual na lombada fosca */ mats.push(matL);
    const r = rnd(R.semente), m4 = new T.Matrix4(), q = new T.Quaternion(), ey = new T.Vector3(0, 1, 0), pv = new T.Vector3(), sv = new T.Vector3(), cor = new T.Color(); let total = 0;
    R.livrosMalhas = [];
    zonas.forEach((z) => {
      if (!z.est.length) return; const itens = [];
      z.est.forEach((e) => { const sp = (e.h - 0.12) / e.prat; for (let s = 0; s < e.prat; s++) { const ti = e.titulos[s]; let u = -e.w / 2 + 0.05; const yb = e.y + 0.06 + s * sp + 0.0125; while (u < e.w / 2 - 0.08) { const bw = 0.03 + r() * 0.04, bh = Math.min(sp - 0.05, 0.2 + r() * 0.12), bd = 0.15 + r() * 0.08; if (r() < 0.04) { u += bw * 1.6; continue; } itens.push({ e, s, ti, lx: u + bw / 2, y: yb + bh / 2, bw, bh, bd }); u += bw + 0.002; } } });
      const im = new T.InstancedMesh(geoL, matL, itens.length); im.name = 'bibliotecaTex:livros:' + z.nome; const ids = new Uint8Array(itens.length), estI = new Uint16Array(itens.length), pratI = new Uint8Array(itens.length), base = new Float32Array(itens.length * 3);
      itens.forEach((b, k) => { const [x, zz] = rot(b.e, b.lx, b.e.prof / 2 - b.bd / 2 - 0.012); q.setFromAxisAngle(ey, b.e.ry); m4.compose(pv.set(x, b.y, zz), q, sv.set(b.bw, b.bh, b.bd)); im.setMatrixAt(k, m4); const t = TIT[b.ti]; cor.set(t ? t.cor : '#888'); const hsl = {}; cor.getHSL(hsl); cor.setHSL(hsl.h, Math.min(1, hsl.s * (0.75 + r() * 0.35)), Math.max(0.12, Math.min(0.8, hsl.l * (0.75 + r() * 0.5)))); im.setColorAt(k, cor); base[k * 3] = cor.r; base[k * 3 + 1] = cor.g; base[k * 3 + 2] = cor.b; ids[k] = b.ti; estI[k] = b.e.i; pratI[k] = b.s; });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true; im.computeBoundingSphere && im.computeBoundingSphere(); im.computeBoundingBox && im.computeBoundingBox();
      im.userData.livrosEstante = { R, ids, estI, pratI, base }; im.castShadow = false; im.receiveShadow = true; z.g.add(im); R.livrosMalhas.push(im); total += itens.length;
    });
    R.totalLivros = total;
    /* [235ª] "sentar nas cadeiras da biblioteca": lugares (x, z locais do prédio, frente voltada para a mesa) de cada cadeira desenhada abaixo */
    R.assentos = []; const lugar = (m, lx, lz, fx, fz, alt) => { const c = Math.cos(m.ry), sn = Math.sin(m.ry); R.assentos.push({ x: m.x + lx * c + lz * sn, z: m.z - lx * sn + lz * c, fx: fx * c + fz * sn, fz: -fx * sn + fz * c, alt: alt || 0.47 }); };
    L.M.forEach((m) => {
      if (m.tipo === 'longa') { const n = Math.round(m.w / 1.3); for (let i = 0; i < n; i++) { const x = -m.w / 2 + m.w * (i + 0.5) / n; [-1, 1].forEach((sg) => lugar(m, x, sg * (m.d / 2 + 0.3), 0, -sg)); } }
      else if (m.tipo === 'radial') { for (let i = 0; i < 5; i++) [-1, 1].forEach((sg) => lugar(m, sg * 0.75, -m.d / 2 + m.d * (i + 0.5) / 5, -sg, 0)); }
      else for (let i = 0; i < 4; i++) { const a = i * TAU / 4; lugar(m, Math.sin(a) * 1.0, Math.cos(a) * 1.0, -Math.sin(a), -Math.cos(a), 0.45); }
    });
    /* mesas e luminárias */
    L.M.forEach((m) => { const P = zona(m.zona).P;
      P.sub(m.x, R.L.yP || 0.1, m.z, { ry: m.ry }, (Q) => {
        if (m.tipo === 'longa') { Q.caixa(m.w, 0.06, m.d, 0, 0.76, 0, madC); for (let i = 0; i <= Math.round(m.w / 2.2); i++) Q.caixa(0.08, 0.73, m.d - 0.2, -m.w / 2 + 0.2 + (m.w - 0.4) * i / Math.round(m.w / 2.2), 0.365, 0, mad); const n = Math.round(m.w / 1.3); for (let i = 0; i < n; i++) { const x = -m.w / 2 + m.w * (i + 0.5) / n; Q.cil(0.012, 0.012, 0.3, x, 0.94, 0, ferro, { seg: 6 }); Q.cil(0.05, 0.12, 0.1, x, 1.1, 0, verde, { seg: 12 }); Q.cil(0.04, 0.04, 0.02, x, 1.06, 0, lumV, { seg: 10 }); [-1, 1].forEach((sg) => { Q.caixa(0.42, 0.04, 0.42, x, 0.45, sg * (m.d / 2 + 0.3), mad); Q.caixa(0.42, 0.45, 0.04, x, 0.68, sg * (m.d / 2 + 0.49), mad); [-0.18, 0.18].forEach((dx) => Q.caixa(0.035, 0.44, 0.38, x + dx, 0.22, sg * (m.d / 2 + 0.3), mad, { semArred: true })); });   /* [378ª] pés das cadeiras (eram só assento e encosto, no ar) */ } }
        else if (m.tipo === 'radial') { Q.caixa(m.w, 0.05, m.d, 0, 0.76, 0, madC); Q.caixa(0.08, 0.3, m.d, 0, 0.95, 0, mad); Q.caixa(m.w - 0.1, 0.74, 0.1, 0, 0.37, -m.d / 2 + 0.1, mad); Q.caixa(m.w - 0.1, 0.74, 0.1, 0, 0.37, m.d / 2 - 0.1, mad); for (let i = 0; i < 5; i++) [-1, 1].forEach((sg) => { const zz = -m.d / 2 + m.d * (i + 0.5) / 5; Q.caixa(0.42, 0.04, 0.42, sg * 0.75, 0.45, zz, mad); Q.caixa(0.04, 0.45, 0.42, sg * 0.94, 0.68, zz, mad); [-0.18, 0.18].forEach((dz) => Q.caixa(0.38, 0.44, 0.035, sg * 0.75, 0.22, zz + dz, mad, { semArred: true })); }); for (let i = 0; i < 3; i++) Q.cil(0.04, 0.04, 0.02, 0, 1.11, -m.d / 2 + m.d * (i + 0.5) / 3, lumV, { seg: 10 }); }
        else { Q.cil(m.w / 2, m.w / 2, 0.05, 0, 0.74, 0, K.pintado(0xf8fafc), { seg: 24 }); Q.cil(0.05, 0.05, 0.72, 0, 0.36, 0, ac(K), { seg: 8 }); for (let i = 0; i < 4; i++) { const a = i * TAU / 4; Q.cil(0.22, 0.22, 0.45, Math.sin(a) * 1.0, 0.225, Math.cos(a) * 1.0, K.pintado([0xf97316, 0x22c55e, 0x3b82f6, 0xeab308][i]), { seg: 14 }); } }
      }); });
    /* estrutura: piso, colunas, abóbadas, galerias, escadas, balcão */
    const ze = zona('estrutura'), P = ze.P, yP = R.L.yP || 0.1;
    const degraus = (x, z0, z1, ya, yb, w) => { const n = Math.max(2, Math.round((yb - ya) / 0.18)); for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, z = z0 + (z1 - z0) * t, h = (yb - ya) / n * (k + 1); P.caixa(w, h, Math.abs(z1 - z0) / n + 0.02, x, ya + h / 2, z, madC); } };
    const parapeito = (x0, z0, x1, z1, y) => { const l = Math.hypot(x1 - x0, z1 - z0), a = Math.atan2(-(z1 - z0), x1 - x0); P.caixa(l, 0.06, 0.08, (x0 + x1) / 2, y + 1.0, (z0 + z1) / 2, ferro, { ry: a }); P.caixa(l, 0.04, 0.04, (x0 + x1) / 2, y + 0.12, (z0 + z1) / 2, ferro, { ry: a }); const n = Math.max(1, Math.round(l / 0.15)); for (let i = 0; i <= n; i++) { const t = i / n, m = i === 0 || i === n || i % 12 === 0; P.caixa(m ? 0.035 : 0.02, m ? 1.0 : 0.9, m ? 0.035 : 0.02, x0 + (x1 - x0) * t, y + (m ? 0.5 : 0.55), z0 + (z1 - z0) * t, ferro); } };   /* [378ª] montantes até o piso: o guarda-corpo pairava 10 cm acima dele */
    if (R.mid === 'classica') {
      P.caixa(43.4, 0.02, 17.4, 0, 0.11, 0, K.madeira(0x9a6b3f));
      for (let i = 0; i < 9; i++) { const x = -18 + i * 4.5; P.cil(0.13, 0.16, 9.1, x, 0.1 + 4.55, 0, ferro, { seg: 12 }); P.cil(0.26, 0.16, 0.35, x, 9.1, 0, ferro, { seg: 12 }); P.cil(0.3, 0.3, 0.3, x, 0.25, 0, K.pintado(0xbfb39a), { seg: 12 }); [-1, 1].forEach((sg) => P.toro(4.375, 0.07, x, 9.2, sg * 4.375, ferro, { arco: Math.PI, ry: Math.PI / 2, segT: 6, seg: 20 })); }
      const ab = K.pintado(0xf3ead8).clone(); ab.side = T.DoubleSide; mats.push(ab); [-1, 1].forEach((sg) => P.add(new T.CylinderGeometry(4.375, 4.375, 43.4, 28, 1, true, 0, Math.PI), ab, 0, 9.2, sg * 4.375, { rz: Math.PI / 2 }));
      [-1, 1].forEach((sg) => { P.caixa(43.5, 0.12, 1.35, 0, 3.0 - 0.06, sg * (8.75 - 0.675), madC); for (let i = 0; i < 12; i++) P.caixa(0.1, 0.4, 0.1, -21 + i * 3.8, 2.7, sg * 7.45, ferro); });
      parapeito(-21.75, -7.4, 19.9, -7.4, 3.0); parapeito(19.9, -7.4, 19.9, -3.6, 3.0); parapeito(-19.9, 7.4, 21.75, 7.4, 3.0); parapeito(-19.9, 7.4, -19.9, 3.6, 3.0);
      P.caixa(1.6, 0.12, 4.55, 20.7, 2.94, -5.9, madC); P.caixa(1.6, 0.12, 4.55, -20.7, 2.94, 5.9, madC);
      const dg = (x, z0, z1) => { const n = 17; for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, zz = z0 + (z1 - z0) * t, h = 2.9 / n * (k + 1); P.caixa(1.3, h, Math.abs(z1 - z0) / n + 0.02, x, 0.1 + h / 2, zz, madC); } };
      dg(20.55, 3.0, -3.6); dg(-20.55, -3.0, 3.6);
      for (let i = 0; i < 9; i++) [-1, 1].forEach((sg) => { const x = -18 + i * 4.5; P.cil(0.03, 0.03, 5.36, x, 8.2 + 2.68, sg * 4.375, ferro, { seg: 6 });   /* [378ª] a haste vai até a abóbada (as luminárias pairavam 5 m abaixo dela) */ P.cil(0.35, 0.2, 0.25, x, 8.1, sg * 4.375, lum, { seg: 12 }); });
    } else if (R.mid === 'rotunda') {
      P.cil(14.8, 14.8, 0.02, 0, 0.11, 0, K.madeira(0x9a6b3f), { seg: 64 });
      const cup = K.pintado(0x9fb7c9).clone(); cup.side = T.DoubleSide; mats.push(cup); P.add(new T.SphereGeometry(14.8, 48, 14, 0, TAU, 0.16, Math.PI / 2 - 0.16), cup, 0, 11, 0, { sy: 0.6 });
      P.add(new T.RingGeometry(13.3, 14.8, 64), madC, 0, 3.4, 0, { rx: -Math.PI / 2 }); P.add(new T.RingGeometry(13.3, 14.8, 64), madC, 0, 3.34, 0, { rx: Math.PI / 2 });
      const vaoC = (a0) => Math.abs(((a0 + TAU / 128) % TAU) - 1.5 * Math.PI) < 0.07;   /* [235ª] passagem para a escada em caracol */
      for (let k = 0; k < 64; k++) { const a0 = k * TAU / 64, a1 = (k + 1) * TAU / 64; if (Math.abs(((a0 + TAU / 128) % TAU) - Math.PI) < 0.07 || vaoC(a0)) continue; parapeito(Math.sin(a0) * 13.3, Math.cos(a0) * 13.3, Math.sin(a1) * 13.3, Math.cos(a1) * 13.3, 3.4); }
      /* [235ª] 3º nível: galeria 2 a 6,4 m (piso em anel, guarda-corpo, colunas finas) + escada em caracol a oeste ligando as galerias */
      P.add(new T.RingGeometry(13.3, 14.8, 64), madC, 0, 6.4, 0, { rx: -Math.PI / 2 }); P.add(new T.RingGeometry(13.3, 14.8, 64), madC, 0, 6.34, 0, { rx: Math.PI / 2 });
      for (let k = 0; k < 64; k++) { const a0 = k * TAU / 64, a1 = (k + 1) * TAU / 64; if (vaoC(a0)) continue; parapeito(Math.sin(a0) * 13.3, Math.cos(a0) * 13.3, Math.sin(a1) * 13.3, Math.cos(a1) * 13.3, 6.4); }
      for (let k = 0; k < 16; k++) { const a = (k + 0.5) * TAU / 16; P.cil(0.07, 0.07, 2.94, Math.sin(a) * 13.4, 3.4 + 1.47, Math.cos(a) * 13.4, ferro, { seg: 8 }); }
      const cc = R.L.caracol; P.cil(0.08, 0.08, cc.y1 - 0.1 + 1.1, cc.x, (cc.y1 + 1.1 + 0.1) / 2, cc.z, ferro, { seg: 10 });
      for (let k = 0; k < 16; k++) { const a = Math.PI + (k + 0.5) * TAU / 16, y = cc.y0 + (cc.y1 - cc.y0) * (k + 1) / 16; P.caixa(0.95, 0.05, 0.34, cc.x + Math.cos(a) * 0.5, y - 0.025, cc.z - Math.sin(a) * 0.5, madC, { ry: a }); P.cil(0.012, 0.012, 0.9, cc.x + Math.cos(a) * 0.95, y + 0.45, cc.z - Math.sin(a) * 0.95, ferro, { seg: 5 }); }
      { const pts = []; for (let k = 0; k <= 32; k++) { const a = Math.PI + k * TAU / 32; pts.push([cc.x + Math.cos(a) * 0.95, cc.y0 + (cc.y1 - cc.y0) * k / 32 + 0.9, cc.z - Math.sin(a) * 0.95]); } P.tubo(pts, 0.022, ferro, { curvo: true }); }   /* corrimão helicoidal */
      [3.4, 6.4].forEach((y) => P.caixa(0.85, 0.08, 0.95, -12.9, y - 0.04, 0, madC));   /* pontes entre a galeria e a escada */
      for (let k = 0; k < 16; k++) { const a = (k + 0.5) * TAU / 16; P.cil(0.08, 0.08, 3.3, Math.sin(a) * 13.4, 1.75, Math.cos(a) * 13.4, ferro, { seg: 8 }); }
      degraus(0, -7.5, -13.3, 0.1, 3.4, 1.2); [-0.65, 0.65].forEach((x) => { const n = 12; for (let i = 0; i <= n; i++) { const t = i / n; P.caixa(0.03, 0.9, 0.03, x, 0.1 + 3.3 * t + 0.55, -7.5 - 5.8 * t, ferro); } P.caixa(0.06, 0.06, Math.hypot(5.8, 3.3), x, 0.1 + 1.65 + 1.0, -10.4, ferro, { rx: Math.atan2(3.3, 5.8) }); });
      for (let k = 0; k < 8; k++) { const a = k * TAU / 8; P.cil(0.03, 0.03, 9.98, Math.sin(a) * 9, 8.05 + 4.99, Math.cos(a) * 9, ferro, { seg: 6 });   /* [378ª] a haste vai até a cúpula */ P.cil(0.6, 0.3, 0.3, Math.sin(a) * 9, 7.9, Math.cos(a) * 9, lum, { seg: 14 }); }
    } else {
      P.caixa(39.5, 0.02, 29.5, 0, 0.06, 0, K.pintado(0x94a3b8)); P.caixa(39.5, 0.2, 3.15, 0, 4.1, -14.75 + 1.575, K.pintado(0xe2e8f0));
      const vg = K.vidro(0xcfe8f5, 0.35); P.caixa(37.65, 1.0, 0.04, -0.93, 4.7, -11.6, vg); P.caixa(37.65, 0.05, 0.08, -0.93, 5.22, -11.6, K.metal(0x94a3b8));
      const n = 23; for (let k = 0; k < n; k++) { const t = (k + 0.5) / n, zz = -1.6 - 10 * t, h = 4.15 / n * (k + 1); P.caixa(1.4, 0.08, 10 / n + 0.02, 18.6, 0.05 + h - 0.04, zz, K.pintado(0xe2e8f0)); } P.caixa(0.04, 1.0, 10.4, 17.85, 2.6, -6.6, vg, { rx: Math.atan2(4.15, 10) });
      for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) P.caixa(2.4, 0.06, 0.4, -15 + i * 6, 8.975, -10 + j * 7, lum);
      [[-14, 10, 0xf97316], [-15.6, 11.6, 0x22c55e], [-12.4, 12, 0x3b82f6]].forEach(([x, z, c2]) => P.cil(0.4, 0.45, 0.4, x, 0.25, z, K.tecido(c2), { seg: 16 })); P.caixa(3, 0.9, 0.4, -14, 0.45, 13.6, mad);
      P.caixa(0.5, 1.4, 0.4, -2.5, 0.7, 11.5, K.pintado(0x1e293b)); P.caixa(0.36, 0.26, 0.02, -2.5, 1.25, 11.71, K.tela(0x38bdf8));
    }
    const b = L.balcao; if (b.tipo === 'anel') { for (let k = 0; k < 20; k++) { const a0 = 0.45 + k * (TAU - 0.9) / 20, a1 = 0.45 + (k + 1) * (TAU - 0.9) / 20, am = (a0 + a1) / 2; P.caixa(2 * b.r * Math.sin((a1 - a0) / 2) + 0.04, 1.05, 0.5, Math.sin(am) * b.r, yP + 0.52, Math.cos(am) * b.r, madC, { ry: am }); } /* [378ª] mesa do bibliotecário com computador (era um bloco solto no ar) */ P.caixa(1.2, 0.04, 0.6, 0.8, yP + 0.74, -0.6, madC); [-0.56, 0.56].forEach((dx) => P.caixa(0.04, 0.72, 0.55, 0.8 + dx, yP + 0.36, -0.6, madC, { semArred: true })); P.caixa(0.5, 0.32, 0.03, 0.8, yP + 1.05, -0.72, K.pintado(0x1f2937)); P.caixa(0.05, 0.16, 0.05, 0.8, yP + 0.83, -0.74, K.pintado(0x1f2937)); P.caixa(0.22, 0.015, 0.16, 0.8, yP + 0.767, -0.72, K.pintado(0x1f2937)); P.caixa(0.46, 0.28, 0.006, 0.8, yP + 1.05, -0.702, K.tela(0x38bdf8)); }
    else P.sub(b.x, yP, b.z, { ry: b.ry }, (Q) => { Q.caixa(b.w, 1.05, 0.6, 0, 0.525, 0, madC); Q.caixa(b.w + 0.1, 0.05, 0.75, 0, 1.08, 0.05, K.pintado(0x1f2937)); Q.caixa(0.45, 0.32, 0.03, 0.6, 1.3, -0.15, K.tela(0x38bdf8)); });
    { const feitos = new Set(); zonas.forEach((z) => { if (feitos.has(z.P)) return; feitos.add(z.P); z.P.finalizar(z.g); if (z.P === Pcomum) assar367(T, z.g); }); }
    /* robô bibliotecário */
    const Gr = window.MuseumGuideAI, gm = R.obj.biblioteca && R.obj.biblioteca.robo, pick = (eng.pickables || []).find((p) => p.id === R.id); R.pickMeshes = [];
    if (Gr) {
      R.robo = new Gr.GuiaRobo({ T, pai: g, grafo: { nos: L.nos, arestas: L.ar }, no: gm ? gm.no || L.home : L.home, pos: gm ? [gm.x, gm.z, gm.y || 0] : null, y: yP, cor: 0x7c2d12, nome: 'Bibliotecário', ry: Math.PI / 2, voz: { pitch: 0.95 }, salvarPos: (x, z, no, y) => gravar(R, { robo: { x, z, no, y } }) });
      R.robo.g.traverse((x) => { if (x.isMesh) { x.userData.bibliotecaTexRobo = R.id; if (pick) { x.userData.pick = pick; eng._pickMeshes.push(x); R.pickMeshes.push(x); } } });
    }
    if (pick) R.livrosMalhas.forEach((m) => { m.userData.pick = pick; eng._pickMeshes.push(m); R.pickMeshes.push(m); });
    /* colisão interna: estantes, mesas, balcão */
    const paredes = []; L.E.forEach((e) => { const [ax, az] = rot(e, -e.w / 2, 0), [bx, bz] = rot(e, e.w / 2, 0); paredes.push([ax, az, bx, bz, e.y, e.y + e.h, e.prof]); });
    L.M.forEach((m) => { const half = (m.tipo === 'redonda' ? 0 : m.tipo === 'radial' ? m.d / 2 : m.w / 2), ext = m.tipo === 'redonda' ? 2.0 : m.tipo === 'radial' ? m.w : m.d + 0.4, ax = m.x - Math.cos(m.ry) * half, az = m.z + Math.sin(m.ry) * half; if (m.tipo === 'radial') paredes.push([m.x - Math.sin(m.ry) * half, m.z - Math.cos(m.ry) * half, m.x + Math.sin(m.ry) * half, m.z + Math.cos(m.ry) * half, 0, 1.0, ext]); else paredes.push([ax, az, m.x + Math.cos(m.ry) * half + (m.tipo === 'redonda' ? 0.01 : 0), m.z - Math.sin(m.ry) * half, 0, 1.0, ext]); });
    if (b.tipo === 'anel') { for (let k = 0; k < 20; k++) { const a0 = 0.45 + k * (TAU - 0.9) / 20, a1 = a0 + (TAU - 0.9) / 20; paredes.push([Math.sin(a0) * b.r, Math.cos(a0) * b.r, Math.sin(a1) * b.r, Math.cos(a1) * b.r, 0, 1.1, 0.5]); } } else { const ca = Math.cos(b.ry), sa = Math.sin(b.ry); paredes.push([b.x - ca * b.w / 2, b.z + sa * b.w / 2, b.x + ca * b.w / 2, b.z - sa * b.w / 2, 0, 1.1, 0.6]); }
    if (window.Estruturas) Estruturas.extra(R.obj, 'interior', { paredes });
    const cull = window.InteriorCulling ? InteriorCulling.criar(zonas.map((z) => ({ nome: z.nome, g: z.g })), { blocos: !Pcomum }) : null;
    return { g, zonas, cull, mats, geos };
  }
  function ac(K) { return K.metal(0x64748b); }
  function descartar(R) {
    if (!R.int) return; const eng = R.eng; fecharLeitor(R.id); fecharChat(R.id);
    if (R.robo) { R.robo.dispose(); R.robo = null; } if (R.pickMeshes && eng._pickMeshes) { const s = new Set(R.pickMeshes); eng._pickMeshes = eng._pickMeshes.filter((m) => !s.has(m)); R.pickMeshes = []; }
    const I = R.int; I.g.parent && I.g.parent.remove(I.g); I.g.traverse((x) => { if (x.userData && x.userData.roboHumanoide) return; if (x.geometry && x.geometry !== (texLombada._geo)) x.geometry.dispose(); if (x.isInstancedMesh && x.dispose) x.dispose(); }); I.mats.forEach((m) => { if (m.map && m.map !== texLombada.t) m.map.dispose(); m.dispose(); });
    R.livrosMalhas = []; R.destaque = null; if (window.Estruturas) Estruturas.extra(R.obj, 'interior', null); R.int = null;
  }
  function gravar(R, patch) { const b = Object.assign({}, R.obj.biblioteca || {}, patch); R.obj.biblioteca = b; if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(R.id, { biblioteca: b }); }

  /* ═════════════════════════════ quadro (hibernação, corte, robô, destaque) ═════════════════════════════ */
  const RT = new Map();
  function camLocal(R, cam) { R.g.updateWorldMatrix(true, false); const inv = (R._inv || (R._inv = new R.T.Matrix4())).copy(R.g.matrixWorld).invert(); return (R._v || (R._v = new R.T.Vector3())).set(cam.x, cam.y, cam.z).applyMatrix4(inv); }
  function quadro(dt, view) {
    if (!RT.size) return; const agora = performance.now(), dtR = Math.min(0.5, Math.max(0, (agora - (quadro._t || agora)) / 1000)); quadro._t = agora; const cam = view && view._camera; if (!cam) return;
    RT.forEach((R, id) => {
      if (!R.g.parent) { descartar(R); RT.delete(id); return; }
      const p = camLocal(R, cam), d = DEF[R.mid].dentro(p); R.camL = { x: p.x, y: p.y, z: p.z };
      if (d) { R.tFora = 0; if (!R.int) R.int = construirInterior(R); } else if (R.int) { R.tFora = (R.tFora || 0) + dtR; if (R.tFora > 1) descartar(R); }
      if (!R.int) return;   /* hibernação profunda: sem livros, sem robô */
      if (R.robo) R.robo.passo(dtR, cam);
      if (R.int.cull) R.int.cull.passo(view);
      const ds = R.destaque; if (ds) { ds.t += dtR; const on = Math.floor(ds.t * 3) % 2 === 0 && ds.t < 14, c = R._c || (R._c = new R.T.Color()); if (on !== ds.on) { ds.on = on; ds.idx.forEach((k) => { if (on) c.setRGB(1, 0.85, 0.2); else c.setRGB(ds.m.userData.livrosEstante.base[k * 3], ds.m.userData.livrosEstante.base[k * 3 + 1], ds.m.userData.livrosEstante.base[k * 3 + 2]); ds.m.setColorAt(k, c); }); ds.m.instanceColor.needsUpdate = true; } if (ds.t >= 14) R.destaque = null; }
    });
    const eng = view && view._engine; if (eng) { eng._semNeblinaPredios = eng._semNeblinaPredios || {}; eng._semNeblinaPredios.biblioteca = [...RT.values()].some((R) => R.int && R.tFora === 0); }
  }
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro);

  /* ═════════════════════════════ BookEntity, destaque, robô ═════════════════════════════ */
  /** BookEntity sob a mira (raio central) ou null: { R, titulo, livro (id), estante, prateleira, malha, instancia } */
  function livroNaMira(view, alcance) {
    const eng = view && view._engine; if (!eng || !eng.centerRay) return null; const T = eng.THREE, ray = eng.centerRay(view._camera), rc = livroNaMira._rc || (livroNaMira._rc = new T.Raycaster());
    rc.set(new T.Vector3(ray.origin.x, ray.origin.y, ray.origin.z), new T.Vector3(ray.dir.x, ray.dir.y, ray.dir.z).normalize()); rc.near = 0.05; rc.far = alcance || 3.2;
    const ms = []; RT.forEach((R) => { if (R.int) R.livrosMalhas.forEach((m) => { if (m.parent && m.parent.visible !== false) ms.push(m); }); });
    const h = rc.intersectObjects(ms, false)[0]; if (!h || h.instanceId == null) return null; const u = h.object.userData.livrosEstante, t = titulos()[u.ids[h.instanceId]];
    return t ? { R: u.R, livro: t.id, titulo: t.titulo, estante: u.estI[h.instanceId], prateleira: u.pratI[h.instanceId], malha: h.object, instancia: h.instanceId } : null;
  }
  function destacar(R, livro, estI) {
    const TIT = titulos(), ti = TIT.findIndex((t) => t.id === livro); if (ti < 0 || !R.int) return 0; let melhor = null;
    R.livrosMalhas.forEach((m) => { const u = m.userData.livrosEstante, idx = []; for (let k = 0; k < u.ids.length; k++) if (u.ids[k] === ti && (estI == null || u.estI[k] === estI)) idx.push(k); if (idx.length && (!melhor || idx.length > melhor.idx.length)) melhor = { m, idx }; });
    if (R.destaque) { const d0 = R.destaque, c = new R.T.Color(); d0.idx.forEach((k) => { const b = d0.m.userData.livrosEstante.base; c.setRGB(b[k * 3], b[k * 3 + 1], b[k * 3 + 2]); d0.m.setColorAt(k, c); }); d0.m.instanceColor.needsUpdate = true; }
    R.destaque = melhor ? { m: melhor.m, idx: melhor.idx, t: 0, on: null } : null; return melhor ? melhor.idx.length : 0;
  }
  /** estante (térrea, se houver) mais perto do robô que tem o título */
  function estanteDe(R, livro) {
    const TIT = titulos(), ti = TIT.findIndex((t) => t.id === livro); if (ti < 0) return null; const p = R.robo ? R.robo.g.position : { x: 0, z: 0 };
    const cand = R.L.E.filter((e) => e.titulos && e.titulos.includes(ti)); if (!cand.length) return null;
    cand.sort((a, b) => (a.nivel - b.nivel) || (Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))); return cand[0];
  }
  function levarAoLivro(R, livro, intro) {
    const e = estanteDe(R, livro), t = titulos().find((x) => x.id === livro); if (!e || !R.robo || !t) return false; const G = R.robo;
    if (intro) G.tarefa({ tipo: 'falar', texto: intro });
    G.tarefa({ tipo: 'ir', no: e.no >= 0 ? e.no : R.L.home }); G.tarefa({ tipo: 'olhar', alvo: [e.x, e.z] }); G.tarefa({ tipo: 'gesto', nome: 'apontar' });
    G.tarefa({ tipo: 'fn', fn: () => destacar(R, livro, e.i) });
    const cl = CLASSES[classeDe(t.cdd)]; G.tarefa({ tipo: 'falar', titulo: t.titulo, texto: 'O livro "' + t.titulo + '" (CDD ' + t.cdd + ', classe ' + cl + ') está ' + (e.nivel ? (R.mid === 'moderna' ? 'aqui no mezanino, nesta estante.' : e.nivel === 2 ? 'aqui na galeria de cima, no terceiro nível, nesta estante.' : 'aqui na galeria, nesta estante.') : 'nesta estante, na prateleira que está piscando.') + ' Aproxime-se e aperte E na lombada para ler.' });
    return true;
  }
  const curto = (s, n) => { s = String(s || ''); if (s.length <= n) return s; const c = s.slice(0, n); const k = Math.max(c.lastIndexOf('. '), c.lastIndexOf('; ')); return (k > n * 0.5 ? c.slice(0, k + 1) : c + '…'); };
  /** pergunta ao bibliotecário: responde SÓ com o acervo (lido do IndexedDB) e leva até o livro. Devolve a resposta (Promise). */
  function perguntar(id, pergunta) {
    const R = RT.get(id), S = window.SearchEngineInterpreter; if (!S || !S.buscarAcervo || !window.LibraryCatalog) return Promise.resolve(null);
    return LibraryCatalog.lerTodos().then((livros) => {
      const r = S.buscarAcervo(pergunta, livros); r.pergunta = pergunta;
      if (R) {
        const conv = ((R.obj.biblioteca && R.obj.biblioteca.conversas) || []).concat([{ p: pergunta, r: curto(r.resposta, 400), livros: (r.livros || []).slice(0, 4), em: Date.now() }]).slice(-8); gravar(R, { conversas: conv });
        if (R.robo) { const G = R.robo; G.limpar(); if (R.camL) G.tarefa({ tipo: 'olhar', alvo: [R.camL.x, R.camL.z] }); G.tarefa({ tipo: 'falar', texto: curto(r.resposta, 420) }); const alvo = r.livro || (r.livros && r.livros[0]); if (alvo && r.confianca >= 40) levarAoLivro(R, alvo, null); }
      }
      return r;
    });
  }

  /* ═════════════════════════════ leitor e conversa (HTML) ═════════════════════════════ */
  function fecharLeitor(id) { const d = document.getElementById('livroLeitor'); if (d && (!id || d.dataset.bib === id)) { d.remove(); document.removeEventListener('keydown', teclaLeitor, true); } }
  function teclaLeitor(e) { const d = document.getElementById('livroLeitor'); if (!d) return; if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fecharLeitor(); } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); const b = d.querySelector(e.key === 'ArrowRight' ? '[data-prox]' : '[data-ant]'); if (b && !b.disabled) b.click(); } }
  /** abre o leitor com o texto do título lido do IndexedDB */
  function abrirLeitor(id, livro, cap) {
    fecharLeitor(); const d = document.createElement('div'); d.id = 'livroLeitor'; d.dataset.bib = id || ''; d.dataset.livro = livro;
    d.style.cssText = 'position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9996;width:min(860px,94vw);height:min(560px,86vh);background:#f8f1e1;color:#2b2118;border-radius:10px;box-shadow:0 18px 50px rgba(0,0,0,.55);display:flex;flex-direction:column;font:15px Georgia,serif;border:1px solid #c8b38a';
    d.innerHTML = '<div style="padding:16px">Abrindo o livro…</div>'; document.body.appendChild(d); document.addEventListener('keydown', teclaLeitor, true);
    const fonte = window.LibraryCatalog ? LibraryCatalog.ler(livro) : Promise.resolve(null);
    return fonte.then((l) => {
      if (!document.body.contains(d)) return null; if (!l) { d.innerHTML = '<div style="padding:16px">Livro não encontrado no acervo.</div>'; return null; }
      let c = Math.max(0, Math.min(l.capitulos.length - 1, cap || 0));
      const pintar = () => {
        const k = l.capitulos[c]; d.dataset.cap = c;
        d.innerHTML = '<div style="display:flex;align-items:center;gap:10px;padding:10px 16px;border-bottom:1px solid #d9c7a3;background:' + esc(l.cor) + ';color:#fff;border-radius:10px 10px 0 0"><div style="flex:1"><div style="font-weight:700;font-size:17px">📖 ' + esc(l.titulo) + '</div><div style="font-size:12px;opacity:.9">' + esc(l.autor) + ' · CDD ' + esc(l.cdd) + ' · ' + esc(CLASSES[classeDe(l.cdd)]) + (l.versao ? ' · lido do IndexedDB' : '') + '</div></div><button type="button" data-fechar style="background:rgba(0,0,0,.25);color:#fff;border:0;border-radius:6px;padding:4px 10px;cursor:pointer">✕ Esc</button></div>' +
          '<div style="flex:1;display:flex;min-height:0"><div style="width:220px;border-right:1px solid #e3d5b8;overflow:auto;padding:8px;font:13px system-ui">' + l.capitulos.map((x, i) => '<div data-cap="' + i + '" style="padding:6px 8px;border-radius:6px;cursor:pointer;' + (i === c ? 'background:#e9dcc0;font-weight:700' : '') + '">' + esc(x.titulo) + '</div>').join('') + '</div>' +
          '<div style="flex:1;overflow:auto;padding:18px 26px;line-height:1.65"><h3 style="margin:0 0 10px;font-size:19px">' + esc(k.titulo) + '</h3><p data-texto style="margin:0;text-align:justify">' + esc(k.texto) + '</p></div></div>' +
          '<div style="display:flex;justify-content:space-between;align-items:center;padding:8px 16px;border-top:1px solid #e3d5b8;font:13px system-ui"><button type="button" data-ant ' + (c ? '' : 'disabled') + ' class="btn btn-sm">← Anterior</button><span>Capítulo ' + (c + 1) + ' de ' + l.capitulos.length + '</span><button type="button" data-prox ' + (c < l.capitulos.length - 1 ? '' : 'disabled') + ' class="btn btn-sm">Próximo →</button></div>';
        d.querySelector('[data-fechar]').onclick = () => fecharLeitor(); d.querySelectorAll('[data-cap]').forEach((x) => { if (x.tagName === 'DIV' && x.parentNode !== d) x.onclick = () => { c = +x.dataset.cap; pintar(); }; });
        d.querySelector('[data-ant]').onclick = () => { if (c) { c--; pintar(); } }; d.querySelector('[data-prox]').onclick = () => { if (c < l.capitulos.length - 1) { c++; pintar(); } };
        const R = RT.get(id); if (R) gravar(R, { leitura: { id: l.id, cap: c } });
      };
      pintar(); return l;
    });
  }
  function fecharChat(id) { const d = document.getElementById('bibchat'); if (d && (!id || d.dataset.bib === id)) d.remove(); }
  const EXEMPLOS = ['Quais livros falam sobre a NBR 5410?', 'Explique-me o que é um disjuntor de acordo com o acervo', 'Quem inventou o telefone?', 'O que é uma porta lógica E feita com relés?', 'Quantas teclas tem um piano?'];
  function abrirChat(id) {
    fecharChat(); const R = RT.get(id), d = document.createElement('div'); d.id = 'bibchat'; d.dataset.bib = id;
    d.style.cssText = 'position:fixed;right:14px;top:70px;bottom:90px;width:min(380px,92vw);z-index:9996;background:#fffbeb;color:#1c1917;border:2px solid #b45309;border-radius:12px;box-shadow:0 12px 34px rgba(0,0,0,.45);display:flex;flex-direction:column;font:13px system-ui,sans-serif';
    d.innerHTML = '<div style="display:flex;align-items:center;padding:8px 12px;background:#b45309;color:#fff;border-radius:9px 9px 0 0"><b style="flex:1">🤖 Bibliotecário — pergunte sobre o acervo</b><button type="button" data-fechar style="background:transparent;color:#fff;border:0;font-size:16px;cursor:pointer">✕</button></div>' +
      '<div data-log style="flex:1;overflow:auto;padding:10px"></div><div style="padding:6px 10px;display:flex;gap:4px;flex-wrap:wrap">' + EXEMPLOS.map((e) => '<button type="button" data-ex style="font-size:11px;border:1px solid #d6b98a;background:#fff;border-radius:10px;padding:2px 8px;cursor:pointer">' + esc(e) + '</button>').join('') + '</div>' +
      '<form data-form style="display:flex;gap:6px;padding:8px 10px;border-top:1px solid #f0d9a8"><input data-q class="input" style="flex:1" placeholder="Sua pergunta (só respondo com o que está nos livros)" autocomplete="off"><button class="btn btn-primary btn-sm" type="submit">Perguntar</button></form>';
    document.body.appendChild(d); const log = d.querySelector('[data-log]'), inp = d.querySelector('[data-q]');
    const msg = (html, quem) => { const m = document.createElement('div'); m.style.cssText = 'margin:6px 0;padding:7px 9px;border-radius:9px;' + (quem === 'eu' ? 'background:#fde68a;margin-left:40px' : 'background:#fff;border:1px solid #f0d9a8;margin-right:16px'); m.innerHTML = html; log.appendChild(m); log.scrollTop = log.scrollHeight; return m; };
    ((R && R.obj.biblioteca && R.obj.biblioteca.conversas) || []).slice(-3).forEach((c) => { msg(esc(c.p), 'eu'); msg(esc(c.r)); });
    msg('Olá! Sou o bibliotecário. Respondo apenas com base nos ' + titulos().length + ' livros do acervo e levo você até a estante.');
    const enviar = (q) => { q = String(q || '').trim(); if (!q) return; msg(esc(q), 'eu'); inp.value = ''; const esp = msg('<i>Consultando o acervo…</i>');
      perguntar(id, q).then((r) => { if (!r) { esp.innerHTML = 'O acervo não está disponível.'; return; } const TIT = titulos();
        esp.innerHTML = '<div data-resp>' + esc(r.resposta) + '</div>' + ((r.trechos || []).length ? '<div style="margin-top:6px;font-size:11px;color:#78350f">Fontes no acervo: ' + r.trechos.slice(0, 3).map((t) => { const L0 = TIT.find((x) => x.id === t.livro), ci = L0 ? L0.capitulos.findIndex((k) => k.titulo === t.capitulo) : 0; return '<a href="#" data-abrir="' + esc(t.livro) + '" data-c="' + Math.max(0, ci) + '" style="color:#b45309">' + esc(t.titulo) + ' — ' + esc(t.capitulo) + '</a>'; }).join(' · ') + '</div>' : '') + '<div style="font-size:10px;color:#a8a29e;margin-top:3px">confiança ' + r.confianca + '%</div>';
        esp.querySelectorAll('[data-abrir]').forEach((a) => { a.onclick = (ev) => { ev.preventDefault(); abrirLeitor(id, a.dataset.abrir, +a.dataset.c); }; }); }); };
    d.querySelector('[data-form]').onsubmit = (e) => { e.preventDefault(); enviar(inp.value); }; d.querySelectorAll('[data-ex]').forEach((b) => { b.onclick = () => enviar(b.textContent); });
    d.querySelector('[data-fechar]').onclick = () => fecharChat(); d.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.key === 'Escape') fecharChat(); });
    setTimeout(() => { try { inp.focus(); } catch (e) { /* ignora */ } }, 50); d.enviar = enviar; return d;
  }

  /* ═════════════════════════════ estruturas (colisão) ═════════════════════════════ */
  function estruturas(o) {
    const mid = OD.modeloDe(o) || 'classica', out = { paredes: [], lajes: [], rampas: [], aneis: [], setores: [], cilindros: [] };   /* [379ª] faltava a lista dos cilindros: na rotunda (coluna do caracol) a conta parava com erro e o prédio inteiro ficava sem parede, piso e rampa para quem anda */
    if (mid === 'classica') {
      const W = 44, D = 18, H = 14; out.paredes.push([-W / 2, -D / 2, W / 2, -D / 2, 0, H, 0.5], [-W / 2, -D / 2, -W / 2, D / 2, 0, H, 0.5], [W / 2, -D / 2, W / 2, D / 2, 0, H, 0.5], [-W / 2, D / 2, -1.4, D / 2, 0, H, 0.5], [1.4, D / 2, W / 2, D / 2, 0, H, 0.5], [-1.4, D / 2, 1.4, D / 2, 4.6, H, 0.5]);
      out.lajes.push({ x: 0, z: 0, w: W, d: D, y: 0.1 }, { x: 0, z: -(8.75 - 0.675), w: 43.5, d: 1.35, y: 3.0 }, { x: 0, z: 8.75 - 0.675, w: 43.5, d: 1.35, y: 3.0 }, { x: 20.7, z: -5.9, w: 1.6, d: 4.55, y: 3.0 }, { x: -20.7, z: 5.9, w: 1.6, d: 4.55, y: 3.0 });
      out.rampas.push({ x: 20.55, z: -0.3, w: 1.3, d: 6.6, y0: 0.1, y1: 3.0, eixo: 'z', sobe: -1 }, { x: -20.55, z: 0.3, w: 1.3, d: 6.6, y0: 0.1, y1: 3.0, eixo: 'z', sobe: 1 });
      const pp = (a, b, c2, d2) => out.paredes.push([a, b, c2, d2, 3.0, 4.1, 0.1]); pp(-21.75, -7.4, 19.9, -7.4); pp(19.9, -7.4, 19.9, -3.6); pp(-19.9, 7.4, 21.75, 7.4); pp(-19.9, 7.4, -19.9, 3.6);
      out.paredes.push([19.85, -3.6, 19.85, 3.0, 0, 4.1, 0.1], [-19.85, 3.6, -19.85, -3.0, 0, 4.1, 0.1]);
    } else if (mid === 'rotunda') {
      out.aneis.push({ x: 0, z: 0, r: 15.15, t: 0.6, y0: 0, y1: 11, vao: { a: Math.PI / 2, l: 2.4 } }, { x: 0, z: 0, r: 13.3, t: 0.1, y0: 3.4, y1: 4.4, vaos: [{ a: -Math.PI / 2, l: 1.4 }, { a: Math.PI, l: 1.0 }] }, { x: 0, z: 0, r: 13.3, t: 0.1, y0: 6.4, y1: 7.4, vao: { a: Math.PI, l: 1.0 } });   /* [235ª] 2º vão (caracol) e guarda-corpo da galeria 2 */
      out.setores.push({ x: 0, z: 0, r0: 0, r1: 15.2, a0: -Math.PI, a1: Math.PI, y0: 0.1, y1: 0.1 }, { x: 0, z: 0, r0: 13.25, r1: 15.0, a0: -Math.PI, a1: Math.PI, y0: 3.4, y1: 3.4 }, { x: 0, z: 0, r0: 13.25, r1: 15.0, a0: -Math.PI, a1: Math.PI, y0: 6.4, y1: 6.4 });
      out.lajes.push({ x: -12.9, z: 0, w: 0.85, d: 0.95, y: 3.4 }, { x: -12.9, z: 0, w: 0.85, d: 0.95, y: 6.4 });
      for (let k = 0; k < 16; k++) { const a = Math.PI + (k + 0.5) * TAU / 16; out.lajes.push({ x: -11.75 + Math.cos(a) * 0.5, z: -Math.sin(a) * 0.5, w: 0.5, d: 0.5, y: 3.4 + 3.0 * (k + 1) / 16 }); }   /* degraus do caracol (o jogador sobe degrau a degrau) */
      out.cilindros.push({ x: -11.75, z: 0, r: 0.08, y0: 0, y1: 7.5 });
      out.rampas.push({ x: 0, z: -10.4, w: 1.2, d: 5.8, y0: 0.1, y1: 3.4, eixo: 'z', sobe: -1 }); out.paredes.push([-0.65, -7.5, -0.65, -13.3, 0, 4.4, 0.06], [0.65, -7.5, 0.65, -13.3, 0, 4.4, 0.06]);
      out.lajes.push({ x: 0, z: 17.4, w: 8, d: 4.6, y: 0.5 }); out.rampas.push({ x: 0, z: 20.2, w: 7, d: 1.2, y0: 0, y1: 0.5, eixo: 'z', sobe: -1 });
    } else {
      const W = 40, D = 30, H = 9; out.paredes.push([-W / 2, -D / 2, W / 2, -D / 2, 0, H, 0.4], [-W / 2, -D / 2, -W / 2, D / 2, 0, H, 0.2], [W / 2, -D / 2, W / 2, D / 2, 0, H, 0.2], [-W / 2, D / 2, -1.7, D / 2, 0, H, 0.2], [1.7, D / 2, W / 2, D / 2, 0, H, 0.2], [-1.7, D / 2, 1.7, D / 2, 2.8, H, 0.2]);
      out.lajes.push({ x: 0, z: 0, w: W, d: D, y: 0.05 }, { x: 0, z: -14.75 + 1.575, w: 39.5, d: 3.15, y: 4.2 }); out.rampas.push({ x: 18.6, z: -6.6, w: 1.4, d: 10, y0: 0.05, y1: 4.2, eixo: 'z', sobe: -1 });
      out.paredes.push([-19.75, -11.6, 17.9, -11.6, 4.2, 5.3, 0.1], [17.85, -11.6, 17.85, -1.6, 0, 5.3, 0.06]);
    }
    return out;
  }
  if (window.Estruturas) Estruturas.registrar('biblioteca', estruturas);

  /* ═════════════════════════════ registro, painel, tecla E ═════════════════════════════ */
  function painel(obj) { const TIT = titulos(); return '<div class="map-panel-section bibliotecaPainel"><div class="map-panel-section-title">📚 Biblioteca</div><div style="font-size:12px;margin-bottom:6px">' + TIT.length + ' títulos (texto no IndexedDB) organizados pela CDD · robô bibliotecário. Entre no prédio para montar o acervo.</div><div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn btn-primary btn-sm" data-chat>🤖 Perguntar ao bibliotecário</button><select data-ler class="input" style="font-size:12px"><option value="">Ler um livro…</option>' + TIT.map((t) => '<option value="' + t.id + '">' + esc(t.cdd + ' · ' + t.titulo) + '</option>').join('') + '</select></div></div>'; }
  function wire(panel, obj) { const q = (s) => panel.querySelector('.bibliotecaPainel ' + s); if (!q('[data-chat]')) return; q('[data-chat]').onclick = () => abrirChat(obj.id); q('[data-ler]').onchange = (e) => { if (e.target.value) abrirLeitor(obj.id, e.target.value, 0); }; }
  const modelos = {}; Object.keys(DEF).forEach((mid) => { const d = DEF[mid]; modelos[mid] = { rotulo: d.rot, w: d.W, d: d.D, h: d.H, build(P, c) { d.build(P, c); }, depois(g0, c) { if (c.wf) return; const ant = RT.get(c.obj.id); if (ant) descartar(ant); let s = 7; String(c.obj.id).split('').forEach((ch) => { s = (s * 31 + ch.charCodeAt(0)) >>> 0; }); RT.set(c.obj.id, { id: c.obj.id, obj: c.obj, mid, g: g0, eng: c.engine, T: c.T, int: null, L: Object.assign(layout(mid), { yP: mid === 'moderna' ? 0.05 : 0.1 }), semente: s, livrosMalhas: [] }); } }; });
  OD.registrar('biblioteca', { rotulo: 'Biblioteca (clássica, rotunda, moderna)', padrao: 'classica', modelos, painelExtra: painel, wireExtra: wire, naoApoio: true, semEmpilhar: true });
  const C = window.ObjCategorias; if (C && C.definir) C.definir('biblioteca', 'cultura');
  /** [235ª] cadeira da biblioteca mais próxima, à frente da câmera, no térreo (até 1,7 m). */
  function assentoProximo(view) {
    const cam = view && view._camera; if (!cam || view._sentado) return null; let melhor = null;
    RT.forEach((R) => {
      if (!R.int || !R.assentos || !R.assentos.length) return;
      const pc = camLocal(R, cam).clone(), ah = camLocal(R, { x: cam.x - Math.sin(cam.yaw || 0), y: cam.y, z: cam.z + Math.cos(cam.yaw || 0) }), dx0 = ah.x - pc.x, dz0 = ah.z - pc.z, n0 = Math.hypot(dx0, dz0) || 1;
      const yP = R.L.yP || 0.1, eye = (view.EYE_HEIGHT || 1.65);
      if (Math.abs(pc.y - eye - yP) > 1.0) return;   /* só no térreo (onde ficam as mesas) */
      R.assentos.forEach((a, i) => { const dx = a.x - pc.x, dz = a.z - pc.z, d = Math.hypot(dx, dz); if (d > 1.7 || d < 0.05) return; const cos = (dx * dx0 + dz * dz0) / (d * n0); if (cos < 0.6) return; const sc = d - cos; if (!melhor || sc < melhor.sc) melhor = { R, a, i, sc }; });
    });
    return melhor;
  }
  function sentarBib(view, s) {
    const R = s.R, a = s.a, yP = R.L.yP || 0.1, T = R.T; R.g.updateWorldMatrix(true, false);
    const p = new T.Vector3(a.x, yP, a.z).applyMatrix4(R.g.matrixWorld), f = new T.Vector3(a.fx, 0, a.fz).transformDirection(R.g.matrixWorld);
    const yOlho = p.y + a.alt + 0.74;
    view._sentado = { o: R.obj, x: p.x - f.x * 0.05, z: p.z - f.z * 0.05, y: yOlho, chao: p.y, fx: f.x, fz: f.z, biblioteca: true };
    Object.assign(view._camera, { x: view._sentado.x, z: view._sentado.z, y: yOlho, yaw: Math.atan2(-f.x, f.z), pitch: -0.25 });
    try { Utils.toast('🪑 Sentado à mesa de leitura. E (ou andar) para levantar.', { duration: 2200 }); } catch (e) { /* ignora */ }
  }
  function registrarE() {
    const I = window.Interacao; if (!I || !I.registrar || registrarE.feito) return; registrarE.feito = true;
    const res0 = I.resolver;   /* [235ª] as cadeiras são parte do interior (sem mira própria): sem outro alvo, E na frente de uma cadeira senta */
    I.resolver = function (view) { const r = res0.call(this, view); if (r) return r; const s = assentoProximo(view); return s ? { id: 'sentar-biblioteca', m: null, rotulo: 'sentar', executar: () => sentarBib(view, s) } : null; };
    I.registrar({ id: 'biblioteca', prioridade: 26, alvo(m, view) {
      const rid = m && m.malha && m.malha.userData && m.malha.userData.bibliotecaTexRobo; if (rid && RT.get(rid)) return { rotulo: 'conversar com o bibliotecário', executar: () => abrirChat(rid) };
      if (!m || !m.malha || !m.malha.userData || !m.malha.userData.livrosEstante) return null; const b = livroNaMira(view); if (!b) return null; return { rotulo: 'ler "' + b.titulo + '"', executar: () => abrirLeitor(b.R.id, b.livro, 0) };
    } });
  }
  registrarE(); document.addEventListener('DOMContentLoaded', registrarE); setTimeout(registrarE, 1500);
  window.ODBiblioteca = { RT, DEF, CLASSES, layout, livroNaMira, destacar, estanteDe, levarAoLivro, perguntar, abrirLeitor, fecharLeitor, abrirChat, fecharChat, assentoProximo, sentarBib };
})();
