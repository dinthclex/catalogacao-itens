/* ============================================================================================================================================
 * js/objetos/reliquias-374.js — [374ª rodada, lote I] RELÍQUIAS SAGRADAS, UTENSÍLIOS DO TABERNÁCULO/TEMPLO E A PEDRA NEGRA (window.Reliquias374)
 *
 * Pedidos (verbatim): "Sobre novos objetos, relíquias sagradas. Santo Sudário (Sudário de Turim), Coroa de Espinhos, Vera Cruz (Madeira da Cruz),
 * Santos Cravos, Santo Graal (Santo Cálice), Lança do Destino (Santa Lança), Véu de Verônica." · "Sobre novos objetos, utensílios sagrados do
 * Tabernáculo e do Templo de Jerusalém. O que estava dentro da Arca da Aliança; Tábuas da Lei (Tábuas dos Dez Mandamentos); Cajado (Vara) de Aarão;
 * Vaso com Maná. Outros Utensílios do Templo de Jerusalém: Mesa dos Pães da Proposição; Altar do Incenso (Altar de Ouro); Altar dos Holocaustos
 * (Altar de Bronze); Bacia de Bronze (Pia) [...] Outras Relíquias Históricas e Bíblicas Famosas: Serpente de Bronze (Nehushtan); Cajado de Moisés;
 * Trombetas de Prata. Arca da aliança, Menorá (Candelabro)." · "Sobre outros objetos, Pedra Negra no Islã." · prompt 'prompt-IA relíquias.txt'.
 *
 * Medidas (nota de pesquisa 266): côvado ≈ 45 cm (nota da ESV). Arca 2,5 × 1,5 × 1,5 côvados; mesa dos pães 2 × 1 × 1,5; altar do incenso 1 × 1 × 2;
 * altar dos holocaustos 5 × 5 × 3 (grelha de bronze sob a borda, até a metade da altura); Mar de bronze 10 côvados de boca a boca, 5 de altura,
 * um palmo de espessura, borda como flor de lírio, sobre 12 bois (3 para cada ponto cardeal, traseiras para dentro); Sudário 4,4 × 1,1 m (sarja
 * em espinha de peixe, queimaduras do incêndio de 1532 dos dois lados, remendos triangulares); Coroa de Espinhos de Notre-Dame: círculo de juncos
 * em feixes presos por fios de ouro, 21 cm de diâmetro, num tubo de cristal e ouro; Cálice de Valência: taça de ágata vermelho-escura de ~9 cm,
 * 17 cm no total, base de calcedônia (taça invertida), haste com nó e duas alças; Lança de Viena: 50,7 cm, pino no recorte da lâmina, mangas de
 * prata (séc. XI) e ouro (séc. XIV); Pedra Negra: face à mostra ~20 × 16 cm, moldura de prata pregada no canto LESTE da Caaba.
 * Regras do prompt seguidas: nenhuma peça solta (toda subpeça encosta/entra 1–3 mm na peça-mãe), afastamento ≥ 1,5 mm entre camadas sobrepostas
 * (nada coplanar), base no chão (y = 0), materiais compartilhados (ouro, bronze, prata, ferro, acácia, linho). Ouro, bronze e prata usam metálico
 * 0,5 (com 1,0 ficariam pretos sem mapa de ambiente no 3D do app).
 * Interações (E): abrir/fechar o propiciatório da Arca (os 3 objetos dentro aparecem), tampa do Vaso com Maná, acender/apagar a Menorá, brasas dos
 * altares, tocar as trombetas.
 * JavaScript global puro; funciona em file:///.
 * ========================================================================================================================================== */
(function () {
  'use strict';
  if (window.Reliquias374) return;
  const TAU = Math.PI * 2, C = 0.45;   /* côvado */
  const num = (v, d, a, b) => { const n = +String(v == null ? '' : v).replace(',', '.'); return Number.isFinite(n) && v !== '' && v != null ? Math.max(a, Math.min(b, n)) : d; };
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const rnd = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  /* ═════════════ materiais compartilhados ═════════════ */
  const ruido = (base, amp, n) => (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < (n || 900); i++) { const a = (rnd(i) - 0.5) * amp; g.fillStyle = a > 0 ? 'rgba(255,255,255,' + a + ')' : 'rgba(0,0,0,' + (-a) + ')'; g.fillRect(rnd(i + 7) * w, rnd(i + 13) * h, 2 + rnd(i + 3) * 3, 2 + rnd(i + 5) * 3); } };
  function mats(K) {
    return {
      ouro: K.textura('rel374-ouro', ruido('#d4af37', 0.16), 64, 64, { metalness: 0.5, roughness: 0.26 }),
      bronze: K.textura('rel374-bronze', ruido('#b8773f', 0.2), 64, 64, { metalness: 0.5, roughness: 0.36 }),
      prata: K.textura('rel374-prata', ruido('#e3e7ea', 0.1), 64, 64, { metalness: 0.5, roughness: 0.2 }),
      ferro: K.textura('rel374-ferro', ruido('#3a3a3e', 0.25), 64, 64, { metalness: 0.4, roughness: 0.68 }),
      acacia: K.madeira(0x5a3b22),
      madeiraRustica: K.madeira(0x4a321f, 'rustica'),
      linho: K.textura('rel374-linho', (g, w, h) => { g.fillStyle = '#dcd3be'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 4) { g.fillStyle = ((x / 4 + y / 2) % 6 < 3) ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.05)'; g.fillRect(x, y, 4, 1); } }, 128, 128, { roughness: 0.92 }),
      veludo: K.tecido(0x8b1020),
      pedraClara: K.textura('rel374-calcario', ruido('#d9cfb8', 0.18, 1400), 128, 128, { roughness: 0.85 }),
      madeiraEscura: K.madeira(0x3b2616),
      cristal: K.vidro(0xeaf6ff, 0.22),
      chama: K.emissor(0xffb347, 1.6),
      brasa: K.emissor(0xff5a1f, 1.3),
      carvao: K.plastico(0x1c1916, 0.95),
      agua: K.vidro(0x3f8f8a, 0.55),
    };
  }

  /* ═════════════ texturas próprias ═════════════ */
  /** Sudário: linho em espinha de peixe, faixas de queimadura dos dois lados (incêndio de 1532), remendos triangulares, imagem frontal e dorsal em sépia */
  function texSudario(intensidade) {
    const I = Math.max(0, Math.min(1, intensidade));
    return (g, w, h) => {
      g.fillStyle = '#ddd2b6'; g.fillRect(0, 0, w, h);
      for (let x = 0; x < w; x += 6) for (let y = 0; y < h; y += 3) { g.fillStyle = ((Math.floor(x / 6) + Math.floor(y / 3)) % 2) ? 'rgba(90,70,40,.05)' : 'rgba(255,255,255,.04)'; g.fillRect(x, y, 6, 3); }   /* sarja em espinha */
      const sep = (a) => 'rgba(120,80,40,' + (a * I) + ')';
      const corpo = (cx, dir) => { g.save(); g.translate(cx, h / 2); g.scale(dir, 1);
        g.fillStyle = sep(0.42); g.beginPath(); g.ellipse(w * 0.035, 0, w * 0.028, h * 0.16, 0, 0, TAU); g.fill();   /* cabeça */
        g.fillStyle = sep(0.3); g.beginPath(); g.ellipse(w * 0.15, 0, w * 0.1, h * 0.2, 0, 0, TAU); g.fill();   /* tronco */
        g.fillStyle = sep(0.26); [-1, 1].forEach((s) => { g.beginPath(); g.ellipse(w * 0.32, s * h * 0.07, w * 0.12, h * 0.055, 0, 0, TAU); g.fill(); });   /* pernas */
        g.fillStyle = sep(0.2); g.beginPath(); g.ellipse(w * 0.2, 0, w * 0.03, h * 0.12, 0, 0, TAU); g.fill(); g.restore(); };   /* mãos cruzadas */
      corpo(w * 0.5 - w * 0.012, -1); corpo(w * 0.5 + w * 0.012, 1);   /* frente e costas, cabeça com cabeça no meio */
      [0.07, 0.93].forEach((fy) => { for (let i = 0; i < 9; i++) { const x = w * (0.04 + i * 0.11); g.fillStyle = 'rgba(70,40,15,.55)'; g.beginPath(); g.ellipse(x, h * fy, w * 0.018, h * 0.045, 0, 0, TAU); g.fill();
        g.fillStyle = 'rgba(245,238,220,.95)'; g.beginPath(); g.moveTo(x - w * 0.012, h * fy - h * 0.03); g.lineTo(x + w * 0.012, h * fy - h * 0.03); g.lineTo(x, h * fy + h * 0.035); g.closePath(); g.fill(); } });   /* queimaduras + remendos */
      g.strokeStyle = 'rgba(110,80,50,.25)'; g.lineWidth = 1; [0.18, 0.82].forEach((fy) => { g.beginPath(); g.moveTo(0, h * fy); g.lineTo(w, h * fy); g.stroke(); });   /* marcas de dobra (água) */
    };
  }
  function texVeronica(g, w, h) {
    g.fillStyle = '#e6dcc6'; g.fillRect(0, 0, w, h); for (let y = 0; y < h; y += 2) { g.fillStyle = 'rgba(0,0,0,.025)'; g.fillRect(0, y, w, 1); }
    const s = 'rgba(115,78,42,'; g.fillStyle = s + '.22)'; g.beginPath(); g.ellipse(w / 2, h * 0.5, w * 0.2, h * 0.28, 0, 0, TAU); g.fill();
    g.fillStyle = s + '.3)'; [[-0.07, 0.42], [0.07, 0.42]].forEach(([dx, y]) => { g.beginPath(); g.ellipse(w / 2 + dx * w, h * y, w * 0.03, h * 0.015, 0, 0, TAU); g.fill(); });
    g.fillRect(w / 2 - 2, h * 0.44, 4, h * 0.12); g.fillRect(w / 2 - w * 0.05, h * 0.62, w * 0.1, 3);
    g.fillStyle = s + '.15)'; g.beginPath(); g.ellipse(w / 2, h * 0.27, w * 0.24, h * 0.1, 0, Math.PI, TAU); g.fill();   /* cabelos */
  }
  /** Tábuas da Lei: 5 blocos por tábua (a tradição desenha as 10 primeiras letras hebraicas, uma por mandamento) */
  function texTabua(pedra, lado) {
    const fundo = pedra === 'granito' ? '#4a4a4f' : pedra === 'lapis' ? '#1f3a8a' : '#dccfb0', letra = pedra === 'calcario' ? '#5a4a32' : '#f2e6c4';
    const L = lado ? ['ו', 'ז', 'ח', 'ט', 'י'] : ['א', 'ב', 'ג', 'ד', 'ה'];
    return (g, w, h) => {
      g.fillStyle = fundo; g.fillRect(0, 0, w, h); for (let i = 0; i < 1200; i++) { g.fillStyle = 'rgba(255,255,255,' + (rnd(i) * 0.08) + ')'; g.fillRect(rnd(i + 1) * w, rnd(i + 2) * h, 2, 2); }
      if (pedra === 'lapis') for (let i = 0; i < 120; i++) { g.fillStyle = 'rgba(255,215,90,.5)'; g.fillRect(rnd(i + 9) * w, rnd(i + 11) * h, 1.5, 1.5); }   /* pintas de pirita */
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold ' + Math.round(h * 0.12) + 'px "Times New Roman", serif';
      L.forEach((c, i) => { const y = h * (0.3 + i * 0.145); g.fillStyle = 'rgba(0,0,0,.45)'; g.fillText(c, w / 2 + 2, y + 2); g.fillStyle = letra; g.fillText(c, w / 2, y);
        g.strokeStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.moveTo(w * 0.15, y + h * 0.06); g.lineTo(w * 0.85, y + h * 0.06); g.stroke(); });
    };
  }
  function texAgata(g, w, h) { g.fillStyle = '#6b1d14'; g.fillRect(0, 0, w, h); for (let i = 0; i < 28; i++) { g.strokeStyle = 'rgba(' + (150 + (i % 3) * 30) + ',' + (60 + (i % 4) * 15) + ',40,.35)'; g.lineWidth = 2 + (i % 3); g.beginPath(); g.ellipse(w / 2, h * 1.2, w * (0.2 + i * 0.04), h * (0.3 + i * 0.05), 0, 0, TAU); g.stroke(); } }
  function texGranito(g, w, h) { g.fillStyle = '#6d6862'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2200; i++) { g.fillStyle = ['#2b2826', '#9d968c', '#4d4844', '#b8b0a4'][i % 4]; g.globalAlpha = 0.5; g.fillRect(rnd(i) * w, rnd(i + 3) * h, 2, 2); } g.globalAlpha = 1; g.strokeStyle = 'rgba(30,28,26,.6)'; g.lineWidth = 2; for (let y = 0; y < h; y += h / 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }
  function texInri(g, w, h) { g.fillStyle = '#c9b38a'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a2412'; g.font = 'bold ' + Math.round(h * 0.6) + 'px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('INRI', w / 2, h / 2); }

  /* ═════════════ peças comuns ═════════════ */
  /** varal (vara de transporte) passando por 2 argolas; eixo: 'x' ou 'z' */
  function varaisEArgolas(P, M, mat, eixo, comp, sep, y, ext, rArg, mostrarVarais) {
    const r = rArg || 0.025;
    [-1, 1].forEach((s) => {
      [-1, 1].forEach((k) => { const ax = eixo === 'x' ? k * ext : s * sep, az = eixo === 'x' ? s * sep : k * ext; P.toro(r, 0.006, ax, y, az, mat, { seg: 16, segT: 6, ry: eixo === 'x' ? 0 : Math.PI / 2 }); });   /* argolas (o anel encosta na face: centro a r da parede) */
      if (mostrarVarais) { const cx = eixo === 'x' ? 0 : s * sep, cz = eixo === 'x' ? s * sep : 0; P.cil(0.016, 0.016, comp, cx, y, cz, mat, { seg: 12, rz: eixo === 'x' ? Math.PI / 2 : 0, rx: eixo === 'z' ? Math.PI / 2 : 0 }); }
    });
  }
  /** chifre (ponta) de altar: cone curvo levemente para fora, base enterrada 3 mm no tampo */
  function chifre(P, mat, x, y, z, h, r) { P.cil(r * 0.35, r, h, x, y + h / 2 - 0.003, z, mat, { seg: 10 }); P.esfera(r * 0.36, x, y + h - 0.003, z, mat, { seg: 8, segV: 6 }); }
  /** moldura (coroa) em volta do topo: 4 réguas que se sobrepõem nas quinas por dentro (sem faces coplanares: cada uma 1,5 mm mais alta) */
  function moldura(P, mat, w, d, y, e, hh) { P.caixa(w + 2 * e, hh, e, 0, y, d / 2 + e / 2 - 0.001, mat, { semArred: true }); P.caixa(w + 2 * e, hh, e, 0, y, -d / 2 - e / 2 + 0.001, mat, { semArred: true }); P.caixa(e, hh + 0.0015, d + 2 * e - 0.004, w / 2 + e / 2 - 0.001, y, 0, mat, { semArred: true }); P.caixa(e, hh + 0.0015, d + 2 * e - 0.004, -w / 2 - e / 2 + 0.001, y, 0, mat, { semArred: true }); }

  /* ═════════════ RELÍQUIAS CRISTÃS ═════════════ */
  function sudario(P, ctx, urna) {
    const { T, K, obj } = ctx, M = mats(K), c = cfg(obj), L = 4.4, W = 1.1, I = num(c.impressao, 0.8, 0, 1), y0 = urna ? 0.78 : 0;
    const mt = K.textura('rel374-sud-' + Math.round(I * 10), texSudario(I), 2048, 512, { roughness: 0.9, side: T.DoubleSide });
    const g = new T.PlaneGeometry(L, W, 88, 22), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, 0.004 + 0.004 * (1 + Math.sin(x * 9) * Math.cos(y * 7)) + (urna ? 0 : 0.006 * Math.abs(Math.sin(x * 3.1)))); }
    g.computeVertexNormals(); g.rotateX(-Math.PI / 2);
    if (urna) {   /* urna expositora: móvel de madeira, fundo de veludo, tampo de vidro levemente inclinado */
      const inc = 0.06;
      P.caixa(L + 0.3, 0.06, W + 0.3, 0, y0 - 0.03, 0, M.madeiraEscura, { r: 0.01 });
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => P.caixa(0.08, y0 - 0.06, 0.08, sx * (L / 2 + 0.08), (y0 - 0.06) / 2, sz * (W / 2 + 0.08), M.madeiraEscura, { semArred: true }));
      P.sub(0, y0, 0, { rx: inc }, (Q) => {
        Q.caixa(L + 0.2, 0.02, W + 0.2, 0, 0.01, 0, M.veludo, { semArred: true });
        Q.add(g, mt, 0, 0.021, 0, {});
        [[L + 0.24, 0.12, 0.04, 0, 0.06, W / 2 + 0.12], [L + 0.24, 0.12, 0.04, 0, 0.06, -W / 2 - 0.12], [0.04, 0.12, W + 0.2, L / 2 + 0.12, 0.06, 0], [0.04, 0.12, W + 0.2, -L / 2 - 0.12, 0.06, 0]].forEach((b) => Q.caixa(b[0], b[1], b[2], b[3], b[4], b[5], M.madeiraEscura, { semArred: true }));
        Q.caixa(L + 0.2, 0.008, W + 0.2, 0, 0.124, 0, M.cristal, { semArred: true });
      });
    } else P.add(g, mt, 0, 0, 0, {});
  }
  function veronica(P, ctx, moldura) {
    const { T, K } = ctx, M = mats(K), S = 0.6, mt = K.textura('rel374-veronica', texVeronica, 256, 256, { roughness: 0.9, side: T.DoubleSide });
    const g = new T.PlaneGeometry(S, S, 18, 18), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), cx = (Math.abs(x) / (S / 2)), cy = (y - S / 2 + 0.12) / 0.12; p.setZ(i, (moldura ? 0 : 0.012 * Math.sin(x * 18)) + (!moldura && cy > 0 && cx > 0.7 ? 0.04 * cy * (cx - 0.7) / 0.3 : 0)); }   /* cantos de cima dobrados */
    g.computeVertexNormals();
    if (moldura) {   /* relicário: moldura dourada com cristal, sobre pedestal */
      const yC = 1.05;
      P.torno([[0.16, 0], [0.16, 0.03], [0.05, 0.06], [0.035, 0.6], [0.06, 0.66], [0, 0.67]], 0, 0, 0, M.ouro, { seg: 24 });
      P.caixa(S + 0.12, S + 0.12, 0.04, 0, yC, 0, M.ouro, { r: 0.01 });
      P.caixa(S + 0.02, S + 0.02, 0.012, 0, yC, 0.0145, M.veludo, { semArred: true });
      P.add(g, mt, 0, yC, 0.022, {});
      P.caixa(S, S, 0.006, 0, yC, 0.03, M.cristal, { semArred: true });
      P.caixa(0.06, 0.1, 0.03, 0, 0.7, 0, M.ouro, { r: 0.01 });   /* encaixe da moldura no pedestal */
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; P.esfera(0.018, Math.cos(a) * (S / 2 + 0.07), yC + Math.sin(a) * (S / 2 + 0.07), 0.012, M.ouro, { seg: 10, segV: 6 }); }   /* raios */
    } else {   /* pano solto, pendurado num bastão sobre dois suportes */
      const yT = 1.35;
      [-1, 1].forEach((s) => { P.caixa(0.05, yT + 0.03, 0.05, s * (S / 2 + 0.08), (yT + 0.03) / 2, 0, M.madeiraEscura, { semArred: true }); P.caixa(0.2, 0.03, 0.2, s * (S / 2 + 0.08), 0.015, 0, M.madeiraEscura, { semArred: true }); });
      P.cil(0.012, 0.012, S + 0.22, 0, yT, 0, M.madeiraEscura, { seg: 10, rz: Math.PI / 2 });
      P.add(g, mt, 0, yT - S / 2 - 0.006, 0.0, {});
    }
  }
  function coroaEspinhos(P, ctx) {
    const { T, K, obj } = ctx, M = mats(K), c = cfg(obj), R = 0.105, n = Math.round(num(c.espinhos, 38, 30, 45)), junco = K.textura('rel374-junco', ruido('#8a6a3c', 0.25), 64, 64, { roughness: 0.85 }), y = c.redoma ? 0.95 : 0.035;
    if (c.redoma) {   /* pedestal + tubo (anel) de cristal com montantes de ouro, como em Notre-Dame */
      P.torno([[0.14, 0], [0.14, 0.04], [0.05, 0.08], [0.03, 0.82], [0.07, 0.86], [0, 0.87]], 0, 0, 0, M.ouro, { seg: 24 });
      P.toro(R, 0.035, 0, y, 0, M.cristal, { seg: 48, segT: 14, rx: Math.PI / 2 });
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; P.caixa(0.012, 0.1, 0.012, Math.cos(a) * (R + 0.034), y, Math.sin(a) * (R + 0.034), M.ouro, { semArred: true, ry: -a }); }
      P.cil(0.012, 0.012, y - 0.87 - R + 0.04, 0, 0.87 + (y - 0.87 - R + 0.04) / 2, 0, M.ouro, { seg: 10 });   /* haste até o anel */
    }
    const vec = (t, k) => { const a = t * TAU, off = 0.009 * Math.sin(a * 14 + k * TAU / 3), up = 0.009 * Math.cos(a * 14 + k * TAU / 3); return [(R + off) * Math.cos(a), y + up, (R + off) * Math.sin(a)]; };
    for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i <= 96; i++) pts.push(vec(i / 96, k)); P.tubo(pts, 0.0055, junco, { curvo: true, seg: 6 }); }   /* juncos trançados (3 feixes) */
    for (let i = 0; i < 18; i++) { const a = i / 18 * TAU; P.toro(0.012, 0.0012, R * Math.cos(a), y, R * Math.sin(a), M.ouro, { seg: 10, segT: 4, ry: -a }); }   /* fios de ouro */
    const esp = K.textura('rel374-espinho', ruido('#5b4326', 0.2), 32, 32, { roughness: 0.8 });
    for (let i = 0; i < n; i++) {   /* espinhos: base enterrada 2 mm no feixe, inclinados para fora */
      const a = (i + rnd(i) * 0.5) / n * TAU, l = 0.03 + rnd(i + 2) * 0.02, el = (rnd(i + 4) - 0.5) * 1.2, ox = Math.cos(a), oz = Math.sin(a);
      P.sub(R * ox, y + (rnd(i + 6) - 0.5) * 0.012, R * oz, { ry: -a, rz: -Math.PI / 2 + el * 0.5 }, (Q) => Q.cil(0.0001, 0.0022, l, 0, l / 2 + 0.004, 0, esp, { seg: 5 }));
    }
  }
  function veraCruz(P, ctx, relicario) {
    const { K, obj } = ctx, M = mats(K), c = cfg(obj);
    if (!relicario) {   /* cruz completa: estipe e travessão encaixados a meia-madeira (o travessão 2 mm mais fino: nenhuma face coplanar) */
      const H = 2.4, b = 0.14, e = 0.1, yT = 1.75, inri = K.textura('rel374-inri', texInri, 128, 48, { roughness: 0.8 });
      P.caixa(0.7, 0.3, 0.7, 0, 0.15, 0, M.pedraClara, { r: 0.02 });   /* base de pedra */
      P.caixa(b, H, e, 0, 0.3 + H / 2 - 0.15, 0, M.madeiraRustica, { semArred: true });
      P.caixa(1.5, b, e - 0.004, 0, yT, 0, M.madeiraRustica, { semArred: true });
      for (let i = 0; i < 7; i++) P.caixa(0.004, 0.03 + rnd(i) * 0.05, 0.006, (rnd(i + 3) - 0.5) * 0.08, 0.6 + i * 0.25, e / 2 + 0.001, M.madeiraEscura, { semArred: true });   /* lascas/veios */
      if (c.inri !== false) { P.caixa(0.36, 0.14, 0.02, 0, 0.3 + H - 0.15 - 0.2, e / 2 + 0.008, M.madeiraRustica, { semArred: true }); P.plano(0.34, 0.12, 0, 0.3 + H - 0.15 - 0.2, e / 2 + 0.0185, inri); }
      return;
    }
    /* relicário: cruz de ouro de 40 cm com o fragmento de madeira atrás de um cristal, sobre pé */
    P.torno([[0.11, 0], [0.11, 0.025], [0.04, 0.05], [0.025, 0.24], [0.045, 0.27], [0, 0.275]], 0, 0, 0, M.ouro, { seg: 24 });
    const yC = 0.275 + 0.2 - 0.004;
    P.caixa(0.06, 0.4, 0.025, 0, yC, 0, M.ouro, { r: 0.006 }); P.caixa(0.28, 0.06, 0.025, 0, yC + 0.07, 0, M.ouro, { r: 0.006 });
    [[0, yC + 0.2], [0, yC - 0.2], [0.14, yC + 0.07], [-0.14, yC + 0.07]].forEach(([x, y]) => P.esfera(0.02, x, y, 0, M.ouro, { seg: 10, segV: 8 }));
    P.caixa(0.012, 0.09, 0.006, 0, yC + 0.07, 0.0155, M.madeiraRustica, { semArred: true }); P.caixa(0.05, 0.01, 0.006, 0, yC + 0.09, 0.0155, M.madeiraRustica, { semArred: true });   /* fragmentos em cruz */
    P.cil(0.034, 0.034, 0.004, 0, yC + 0.07, 0.0215, M.cristal, { seg: 24, rx: Math.PI / 2 }); P.toro(0.034, 0.004, 0, yC + 0.07, 0.0175, M.ouro, { seg: 24, segT: 6 });
  }
  function santosCravos(P, ctx) {
    const { K, obj } = ctx, M = mats(K), c = cfg(obj), n = Math.round(num(c.quantidade, 3, 1, 4)), almofada = c.almofada !== false, y = almofada ? 0.06 : 0;
    if (almofada) { P.caixa(0.36, 0.06, 0.26, 0, 0.03, 0, M.veludo, { r: 0.025 }); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => P.esfera(0.012, sx * 0.17, 0.055, sz * 0.12, M.ouro, { seg: 8, segV: 6 })); }
    for (let i = 0; i < n; i++) {   /* cravo forjado: haste piramidal quadrada (18 cm) e cabeça larga facetada, deitado */
      const z = (i - (n - 1) / 2) * 0.05, L = 0.18;
      P.sub(0, y + 0.006, z, { rz: Math.PI / 2, ry: (rnd(i) - 0.5) * 0.15 }, (Q) => {
        Q.cil(0.0012, 0.0055, L, 0, 0, 0, M.ferro, { seg: 4 });
        Q.cil(0.011, 0.012, 0.008, 0, L / 2 + 0.002, 0, M.ferro, { seg: 6 });
      });
    }
  }
  function santoGraal(P, ctx) {
    const { T, K, obj } = ctx, M = mats(K), c = cfg(obj), estilo = c.estilo || 'valencia';
    if (estilo === 'rustico') { P.torno([[0.035, 0], [0.04, 0.008], [0.012, 0.02], [0.01, 0.06], [0.045, 0.1], [0.05, 0.14], [0.046, 0.14], [0.041, 0.1], [0.006, 0.068], [0, 0.068]], 0, 0, 0, K.textura('rel374-barro', ruido('#8a5a34', 0.25), 64, 64, { roughness: 0.9 }), { seg: 28 }); return; }
    if (estilo === 'dourado') { P.torno([[0.055, 0], [0.058, 0.006], [0.02, 0.03], [0.012, 0.08], [0.022, 0.09], [0.012, 0.1], [0.05, 0.15], [0.055, 0.2], [0.051, 0.2], [0.046, 0.152], [0.006, 0.104], [0, 0.104]], 0, 0, 0, M.ouro, { seg: 32 }); return; }
    /* Valência: base de calcedônia (taça invertida) com aro de ouro, pérolas e gemas; haste de ouro com nó; taça de ágata de 9 cm; duas alças; 17 cm */
    const calced = K.textura('rel374-calcedonia', ruido('#b9a690', 0.15), 64, 64, { roughness: 0.25 }), ag = K.textura('rel374-agata', texAgata, 128, 128, { roughness: 0.18 });
    P.torno([[0.07, 0], [0.072, 0.004], [0.066, 0.03], [0.04, 0.058], [0.012, 0.064], [0, 0.064]], 0, 0, 0, calced, { seg: 32 });
    P.toro(0.0705, 0.004, 0, 0.004, 0, M.ouro, { seg: 40, segT: 6, rx: Math.PI / 2 });
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; P.esfera(i % 4 === 0 ? 0.0045 : 0.003, Math.cos(a) * 0.069, 0.012, Math.sin(a) * 0.069, i % 4 === 0 ? K.plastico(i % 8 ? 0x0f7a3a : 0xa30f1f, 0.1) : K.plastico(0xf4efe4, 0.15), { seg: 8, segV: 6 }); }
    P.torno([[0.014, 0.06], [0.01, 0.075], [0.016, 0.085], [0.018, 0.09], [0.016, 0.095], [0.01, 0.1], [0.024, 0.112], [0, 0.113]], 0, 0, 0, M.ouro, { seg: 24 });   /* haste e nó */
    P.torno([[0.006, 0.111], [0.03, 0.125], [0.042, 0.145], [0.045, 0.17], [0.042, 0.17], [0.039, 0.147], [0.028, 0.128], [0, 0.119]], 0, 0, 0, ag, { seg: 32 });   /* taça de ágata, 9 cm */
    P.toro(0.0442, 0.0022, 0, 0.1695, 0, M.ouro, { seg: 40, segT: 6, rx: Math.PI / 2 });
    [-1, 1].forEach((s) => P.tubo([[s * 0.012, 0.09, 0], [s * 0.04, 0.095, 0], [s * 0.055, 0.12, 0], [s * 0.038, 0.135, 0]], 0.0035, M.ouro, { curvo: true, seg: 8 }));   /* alças: do nó até a taça */
    void T;
  }
  /* [375ª F] "a lança deveria ficar em cima da peça vermelha […] apenas a lança, sem a peça vermelha […] pegar a lança e colocá-la em outro lugar":
     a lança era deitada com um giro só (em z), que a deixava DE CANTO: a lâmina, com 7 cm de largura, atravessava a almofada, e o conjunto começava
     no meio dela e passava 30 cm da borda. Agora deita de chapa, centrada, sobre dois apoios; o E tira a lança da peça (fica na mão) e existe a
     lança avulsa no catálogo ('lanca-santa375'). avulsa = 'ponta' | 'haste' (deitada no chão/mesa, sem a peça vermelha). */
  function lancaDestino(P, ctx, avulsa) {
    const { T, K, obj } = ctx, M = mats(K), c = cfg(obj), completa = c.exibir === 'completa', manga = c.cinta === 'prata' ? M.prata : M.ouro, Lb = 0.507;
    const sh = new T.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.045, 0.1, 0.03, 0.3); sh.quadraticCurveTo(0.02, 0.42, 0, Lb); sh.quadraticCurveTo(-0.02, 0.42, -0.03, 0.3); sh.quadraticCurveTo(-0.045, 0.1, 0, 0);
    const furo = new T.Path(); furo.absellipse(0, 0.25, 0.006, 0.06, 0, TAU, true); sh.holes.push(furo);
    const lam = new T.ExtrudeGeometry(sh, { depth: 0.006, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1, curveSegments: 18 }); lam.translate(0, 0, -0.003);
    const montar = (Q) => {
      Q.add(lam, M.ferro, 0, 0, 0, {});
      Q.caixa(0.004, Lb * 0.8, 0.012, 0, Lb * 0.45, 0, M.ferro, { semArred: true });   /* nervura central */
      Q.cil(0.0035, 0.0035, 0.13, 0, 0.25, 0, M.ferro, { seg: 8 });   /* o pino (cravo) no recorte */
      for (let i = 0; i < 6; i++) Q.toro(0.008, 0.0012, 0, 0.215 + i * 0.012, 0, K.cromo(), { seg: 12, segT: 4, rx: Math.PI / 2 });   /* arame de amarração */
      Q.cil(0.04, 0.04, 0.07, 0, 0.17, 0, M.prata, { seg: 24, sz: 0.45 });   /* manga de prata (séc. XI), achatada em volta da lâmina */
      Q.cil(0.042, 0.042, 0.05, 0, 0.17, 0, manga, { seg: 24, sz: 0.5 });   /* manga de ouro (séc. XIV) por cima */
      Q.cil(0.014, 0.012, 0.09, 0, -0.04, 0, M.ferro, { seg: 12 });   /* alvado (virola) */
    };
    const deitada = (y, x) => P.sub(x, y, 0, { rx: Math.PI / 2, rz: 0 }, (Q) => Q.sub(0, 0, 0, { rz: -Math.PI / 2 }, montar));   /* ponta para +X, lâmina de chapa */
    if (avulsa === 'haste') { const H = 2.2, comp = H + Lb + 0.085, x1 = comp / 2 - Lb; deitada(0.0215, x1); P.cil(0.016, 0.016, H, x1 - 0.085 - H / 2, 0.0215, 0, M.madeiraRustica, { seg: 12, rz: Math.PI / 2 }); return; }
    if (avulsa) { deitada(0.0215, -0.211); return; }
    if (completa) { const H = 2.2; P.caixa(0.4, 0.06, 0.4, 0, 0.03, 0, M.pedraClara, { r: 0.01 }); P.torno([[0.0162, 0], [0.03, 0], [0.026, 0.05], [0.0162, 0.06], [0.0162, 0]], 0, 0.0602, 0, M.ferro, { seg: 20 }); if (c.semLanca) return; P.cil(0.016, 0.016, H, 0, 0.06 + H / 2, 0, M.madeiraRustica, { seg: 12 }); P.sub(0, 0.06 + H + 0.085, 0, {}, montar); }
    else {
      P.caixa(0.7, 0.05, 0.25, 0, 0.025, 0, M.veludo, { r: 0.015 });
      [-0.13, 0.17].forEach((x) => { P.caixa(0.014, 0.0165, 0.09, x, 0.058, 0, M.ouro, { semArred: true }); [-1, 1].forEach((k) => P.caixa(0.014, 0.03, 0.006, x, 0.0647, k * 0.0482, M.ouro, { semArred: true })); });   /* dois apoios baixos */
      if (!c.semLanca) deitada(0.0716, -0.211);
    }
  }

  /* ═════════════ TABERNÁCULO E TEMPLO ═════════════ */
  function tabuas(P, ctx, dentro) {
    const { T, K, obj } = ctx, M = mats(K), c = cfg(obj), pedra = c.pedra || 'calcario', W = dentro ? 0.2 : 0.32, H = dentro ? 0.36 : 0.5, E = dentro ? 0.045 : 0.06;
    const sh = new T.Shape(); sh.moveTo(-W / 2, 0); sh.lineTo(W / 2, 0); sh.lineTo(W / 2, H - W / 2); sh.absarc(0, H - W / 2, W / 2, 0, Math.PI, false); sh.lineTo(-W / 2, 0);
    const geo = new T.ExtrudeGeometry(sh, { depth: E, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 20 }); geo.translate(0, 0, -E / 2);
    const corP = pedra === 'granito' ? 0x4a4a4f : pedra === 'lapis' ? 0x1f3a8a : 0xdccfb0, mp = K.textura('rel374-pedra-' + pedra, ruido('#' + corP.toString(16).padStart(6, '0'), 0.15), 64, 64, { roughness: 0.75 });
    const incl = !dentro && c.disposicao === 'inclinadas';
    if (incl) P.caixa(0.85, 0.08, 0.3, 0, 0.04, -0.02, M.pedraClara, { r: 0.01 });
    [0, 1].forEach((k) => {
      const x = (k ? 1 : -1) * (W / 2 + 0.015), yB = incl ? 0.08 : (dentro ? 0.004 : 0), rx = incl ? -0.25 : 0;
      P.sub(x, yB, incl ? 0.03 : 0, { rx }, (Q) => { Q.add(geo.clone(), mp, 0, 0, 0, {}); Q.plano(W * 0.86, H * 0.84, 0, H * 0.46, E / 2 + 0.0045, K.textura('rel374-tab-' + pedra + k, texTabua(pedra, k), 128, 256, { roughness: 0.7, transparent: false })); });
    });
  }
  function varaAarao(P, ctx, dentro) {
    const { K, obj } = ctx, M = mats(K), c = cfg(obj), florida = c.estado !== 'simples', L = dentro ? 0.8 : 1.4, folha = K.plastico(0x3f7f2f, 0.7), flor = K.plastico(0xf7e8ee, 0.6), amendoa = K.textura('rel374-amendoa', ruido('#b98a55', 0.2), 32, 32, { roughness: 0.7 });
    const montar = (Q) => {
      const pts = []; for (let i = 0; i <= 14; i++) pts.push([0.006 * Math.sin(i * 1.7), i / 14 * L, 0.005 * Math.cos(i * 1.3)]);
      Q.tubo(pts, 0.014, M.madeiraRustica, { curvo: true, seg: 8 });
      for (let i = 1; i < 8; i++) Q.esfera(0.017, pts[i * 2][0], pts[i * 2][1], pts[i * 2][2], M.madeiraRustica, { seg: 8, segV: 6, sy: 0.6 });   /* nós */
      if (!florida) return;
      for (let b = 0; b < 6; b++) {   /* raminhos no terço de cima, saindo do bastão */
        const y0 = L * (0.68 + b * 0.05), a = b * 2.1, d = 0.07 + rnd(b) * 0.04, ex = Math.cos(a) * d, ez = Math.sin(a) * d;
        Q.tubo([[Math.cos(a) * 0.008, y0, Math.sin(a) * 0.008], [ex * 0.6, y0 + 0.03, ez * 0.6], [ex, y0 + 0.06, ez]], 0.004, M.madeiraRustica, { curvo: true, seg: 6 });
        Q.esfera(0.02, ex * 1.05, y0 + 0.07, ez * 1.05, folha, { seg: 6, segV: 4, sx: 0.4, sz: 1.1, sy: 0.25 });
        if (b % 2) for (let p = 0; p < 5; p++) { const ap = p / 5 * TAU; Q.esfera(0.007, ex + Math.cos(ap) * 0.008, y0 + 0.062, ez + Math.sin(ap) * 0.008, flor, { seg: 6, segV: 4, sy: 0.4 }); }
        else Q.esfera(0.01, ex * 0.8, y0 + 0.045, ez * 0.8, amendoa, { seg: 8, segV: 6, sy: 1.5 });
      }
    };
    if (dentro) { P.sub(0, 0.017, 0, { rz: -Math.PI / 2 }, (Q) => Q.sub(0, -L / 2, 0, {}, montar)); return; }
    P.torno([[0.12, 0], [0.12, 0.04], [0.05, 0.06], [0.03, 0.14], [0, 0.14]], 0, 0, 0, M.pedraClara, { seg: 20 });   /* suporte com o furo onde a vara entra */
    P.sub(0, 0.1, 0, {}, montar);
  }
  /** [374ª I] "Não devem ter partes voando": tampa removível que ERGUE, vai para o lado e é POUSADA no chão (não fica parada no ar).
   *  Três subs encaixados com a mesma chave: sobe (curva 'sin', rápida no começo), desce até o chão (curva 'cos', no fim) e afasta (curva 'sin').
   *  ergue A precisa ser grande o bastante para a tampa passar por cima da borda antes de começar a descer (conta no comentário de cada uso). */
  function tampaPousada(P, x, y, z, o, fn) {
    const mv = (curso, k) => ({ chave: o.chave, tipo: 'gaveta', curso, curvaK: k, rotulos: o.rotulos, legado: o.legado });
    P.sub(x, y, z, { movel: mv([0, o.ergue, 0], 'sin') }, (A) => A.sub(0, 0, 0, { movel: mv([0, -(o.ergue + y), 0], 'cos') }, (B) => B.sub(0, 0, 0, { movel: mv([o.dx || 0, 0, o.dz || 0], 'sin') }, fn)));
  }
  function vasoMana(P, ctx, dentro) {
    const { K, obj } = ctx, M = mats(K), c = cfg(obj), mat = c.material === 'alabastro' ? K.textura('rel374-alabastro', ruido('#f1ebe0', 0.08), 64, 64, { roughness: 0.25 }) : M.ouro, s = dentro ? 0.6 : 1;
    const H = 0.34 * s;
    P.torno([[0.07, 0], [0.072, 0.008], [0.05, 0.02], [0.04, 0.04], [0.09, 0.1], [0.11, 0.17], [0.1, 0.24], [0.06, 0.28], [0.045, 0.3], [0.05, 0.31], [0, 0.31]].map(([r, y]) => [r * s, y * s]), 0, 0, 0, mat, { seg: 28 });
    [-1, 1].forEach((k) => P.tubo([[k * 0.046 * s, 0.29 * s, 0], [k * 0.12 * s, 0.29 * s, 0], [k * 0.125 * s, 0.22 * s, 0], [k * 0.104 * s, 0.19 * s, 0]], 0.007 * s, mat, { curvo: true, seg: 8 }));   /* alças soldadas no gargalo e no bojo */
    const graos = K.plastico(0xf5f1e6, 0.8);
    for (let i = 0; i < 24; i++) { const a = rnd(i) * TAU, r = rnd(i + 1) * 0.035 * s; P.esfera(0.004 * s, Math.cos(a) * r, 0.302 * s + rnd(i + 2) * 0.004, Math.sin(a) * r, graos, { seg: 5, segV: 4 }); }   /* maná (aparece com a tampa aberta) */
    /* tampa: ergue 45 cm·s no meio do caminho, vai 19 cm·s para a frente (lado sem alças) e é pousada no chão ao lado do vaso
       (bojo 11 cm + tampa 5,4 cm = 16,4 cm de folga; aos 66% do curso ela já passou e ainda está acima da boca) */
    tampaPousada(P, 0, H - 0.03 * s + 0.002, 0, { chave: 'tampa', ergue: 0.45 * s, dz: 0.19 * s, rotulos: ['abrir a tampa do vaso', 'fechar a tampa do vaso'], legado: !!c.tampaAberta }, (Q) => {
      Q.torno([[0.052, 0], [0.054, 0.006], [0.02, 0.05], [0.008, 0.06], [0.012, 0.07], [0, 0.072]].map(([r, y]) => [r * s, y * s]), 0, 0, 0, mat, { seg: 24 });
    });
  }
  function arca(P, ctx) {
    const { K, obj } = ctx, M = mats(K), c = cfg(obj), L = 2.5 * C, W = 1.5 * C, H = 1.5 * C, pe = 0.06, e = 0.018;
    /* caixa revestida de ouro por dentro e por fora (paredes com espessura: por dentro também é ouro), 4 pés */
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => P.caixa(0.08, pe + 0.004, 0.08, sx * (L / 2 - 0.05), (pe + 0.004) / 2, sz * (W / 2 - 0.05), M.ouro, { semArred: true }));
    P.caixa(L, e, W, 0, pe + e / 2, 0, M.ouro, { semArred: true });   /* fundo */
    P.caixa(L, H - pe - e, e, 0, pe + e + (H - pe - e) / 2, W / 2 - e / 2, M.ouro, { semArred: true }); P.caixa(L, H - pe - e, e, 0, pe + e + (H - pe - e) / 2, -W / 2 + e / 2, M.ouro, { semArred: true });
    P.caixa(e, H - pe - e, W - 2 * e, L / 2 - e / 2, pe + e + (H - pe - e) / 2, 0, M.ouro, { semArred: true }); P.caixa(e, H - pe - e, W - 2 * e, -L / 2 + e / 2, pe + e + (H - pe - e) / 2, 0, M.ouro, { semArred: true });
    moldura(P, M.ouro, L, W, H - 0.02, 0.022, 0.04);   /* coroa de ouro em volta */
    /* 4 argolas nos pés (2 de cada lado comprido) e 2 varais de acácia revestidos de ouro */
    varaisEArgolas(P, M, M.ouro, 'x', 2.6, W / 2 + 0.028, pe + 0.08, L / 2 - 0.16, 0.028, c.varais !== false);
    /* dentro: Tábuas, Vaso com Maná e Vara de Aarão (menores, assentados no fundo, sem tocar as paredes) */
    P.sub(-0.38, pe + e, 0, { ry: Math.PI / 2 }, (Q) => tabuas(Q, ctx, true));   /* lado a lado no sentido da largura */
    P.sub(0.3, pe + e, -0.15, {}, (Q) => vasoMana(Q, ctx, true));
    P.sub(0.08, pe + e, 0.12, { ry: 0.15 }, (Q) => varaAarao(Q, ctx, true));
    /* propiciatório (tampa) com os 2 querubins de ouro batido — parte móvel: E abre (ergue e desliza para trás) */
    /* [374ª I] antes o propiciatório terminava parado no ar (ergue 32 cm e recua): agora ergue ~29 cm, recua 80 cm (passa o varal
       de trás em z = −0,37 m) e é pousado no chão atrás da Arca. Com ergue 1,05 m nas curvas, aos 68% do curso (quando a tampa
       já saiu de cima da caixa) ela ainda está 2,8 cm acima da coroa; depois desce. */
    tampaPousada(P, 0, H + 0.002, 0, { chave: 'propiciatorio', ergue: 1.05, dz: -0.8, rotulos: ['abrir a Arca (erguer o propiciatório e pousá-lo no chão)', 'fechar a Arca'], legado: !!c.tampaAberta }, (Q) => {
      Q.caixa(L, 0.035, W, 0, 0.0175, 0, M.ouro, { r: 0.006 });
      [-1, 1].forEach((s) => Q.sub(s * (L / 2 - 0.16), 0.035, 0, { ry: s > 0 ? -Math.PI / 2 : Math.PI / 2 }, (R) => querubim(R, M.ouro)));
    });
  }
  /** querubim ajoelhado, de frente para o centro (+z local), asas curvas abertas para a frente e para cima */
  function querubim(Q, mat) {
    Q.esfera(0.075, 0, 0.07, -0.02, mat, { seg: 14, segV: 10, sx: 1, sy: 0.7, sz: 1.3 });   /* pernas dobradas */
    Q.esfera(0.07, 0, 0.18, 0, mat, { seg: 14, segV: 10, sy: 1.5, sz: 0.8 });   /* tronco */
    Q.esfera(0.045, 0, 0.32, 0.02, mat, { seg: 14, segV: 10 });   /* cabeça (inclinada, olhando o propiciatório) */
    [-1, 1].forEach((s) => {
      Q.tubo([[s * 0.04, 0.24, 0], [s * 0.1, 0.33, 0.02], [s * 0.12, 0.42, 0.12], [s * 0.08, 0.46, 0.26]], 0.012, mat, { curvo: true, seg: 8 });   /* osso da asa */
      for (let f = 0; f < 5; f++) { const t = f / 4; Q.esfera(0.06, s * (0.07 + 0.04 * t), 0.3 + 0.1 * t, 0.04 + 0.18 * t, mat, { seg: 8, segV: 6, sx: 0.18, sy: 0.9, sz: 0.5, rx: -0.6 }); }   /* penas, sobrepostas e presas ao osso */
      Q.tubo([[s * 0.06, 0.2, 0.02], [s * 0.05, 0.16, 0.08], [s * 0.012, 0.2, 0.1]], 0.012, mat, { curvo: true, seg: 6 });   /* braços em prece */
    });
  }
  const MEN_X = [-0.47, -0.32, -0.17, 0, 0.17, 0.32, 0.47];
  /** Lâmpadas da Menorá: 7 liga/desliga (c.luzes375); sem o campo vale o "Chamas acesas" antigo para todas. */
  const luzesMen = (c) => MEN_X.map((x, i) => (Array.isArray(c.luzes375) ? !!c.luzes375[i] : !!c.chamas));
  function menora(P, ctx) {
    const { K, obj } = ctx, M = mats(K), c = cfg(obj), luzes = luzesMen(c), base = c.base || 'escalonada', yB = base === 'tripe' ? 0.16 : 0.2, yTop = 1.35, haste = 0.025;
    if (base === 'tripe') { for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + Math.PI / 2; P.tubo([[0, yB + 0.02, 0], [Math.cos(a) * 0.12, 0.08, Math.sin(a) * 0.12], [Math.cos(a) * 0.2, 0.012, Math.sin(a) * 0.2]], 0.018, M.ouro, { curvo: true, seg: 8 }); P.esfera(0.028, Math.cos(a) * 0.2, 0.022, Math.sin(a) * 0.2, M.ouro, { seg: 10, segV: 8, sy: 0.8 }); } }
    else [[0.36, 0.06], [0.28, 0.07], [0.2, 0.07]].reduce((y, [w, h]) => { P.caixa(w, h, w * 0.7, 0, y + h / 2, 0, M.ouro, { r: 0.008 }); return y + h - 0.001; }, 0);
    /* [375ª F] "Verifique cada um dos 7 braços, se suas partes estão alinhadas ao longo dos seus centros": não estavam. O braço era um semicírculo que
       terminava no topo, então 8 cm abaixo dele (onde ficava o cálice) o tubo já estava até 2 cm para dentro; e o bico e a chama saíam 4,2 cm para o
       lado da lâmpada. Agora cada braço sobe reto nos últimos 12 cm e cálice, botão, lâmpada, pavio e chama usam o mesmo eixo. */
    P.cil(haste, haste, yTop - yB + 0.01, 0, yB + (yTop - yB) / 2, 0, M.ouro, { seg: 18 });   /* haste central */
    const reto = 0.12, yC = yTop - reto;
    const calice = (x, y, r) => P.torno([[r - 0.001, -0.026], [r + 0.004, -0.018], [r + 0.012, 0.002], [r + 0.015, 0.014], [r + 0.012, 0.0155], [r + 0.004, 0.006], [r - 0.001, 0.004], [r - 0.001, -0.026]], x, y, 0, M.ouro, { seg: 20 });   /* cálice de flor de amendoeira, em volta do braço */
    [0.17, 0.32, 0.47].forEach((r) => {
      const pts = [[-r, yTop, 0]]; for (let i = 0; i <= 28; i++) { const t = Math.PI * i / 28; pts.push([-r * Math.cos(t), yC - r * Math.sin(t), 0]); } pts.push([r, yTop, 0]);
      P.tubo(pts, 0.0165, M.ouro, { seg: 14 });
      [0.2, 0.8].forEach((t) => { const a = Math.PI * t; P.esfera(0.0225, -r * Math.cos(a), yC - r * Math.sin(a), 0, M.ouro, { seg: 14, segV: 10 }); });   /* botões no eixo do braço */
      [-1, 1].forEach((s) => { calice(s * r, yTop - 0.075, 0.0165); P.esfera(0.0225, s * r, yTop - 0.03, 0, M.ouro, { seg: 14, segV: 10, sy: 0.7 }); });
      P.esfera(0.034, 0, yC - r, 0, M.ouro, { seg: 16, segV: 12, sy: 0.75 });   /* botão da haste onde sai cada par de braços (Êxodo 25:35) */
    });
    calice(0, yTop - 0.075, haste); P.esfera(0.031, 0, yTop - 0.03, 0, M.ouro, { seg: 14, segV: 10, sy: 0.7 });
    MEN_X.forEach((x, i) => {   /* 7 lâmpadas de azeite na mesma altura, com o pavio no centro */
      P.torno([[0, 0], [0.012, 0], [0.024, 0.006], [0.033, 0.02], [0.034, 0.028], [0.031, 0.028], [0.022, 0.012], [0, 0.008]], x, yTop + 0.0045, 0, M.ouro, { seg: 22 });
      P.cil(0.0285, 0.0285, 0.0008, x, yTop + 0.0265, 0, K.plastico(0xc9a227, 0.15), { seg: 20 }); P.cil(0.0022, 0.0022, 0.03, x, yTop + 0.028, 0, K.plastico(luzes[i] ? 0x2a1a10 : 0xe9e2cf, 0.9), { seg: 8 });   /* azeite e pavio */
      if (luzes[i]) P.sub(x, yTop + 0.0405, 0, { parte: 'chama375:' + i }, (Q) => { Q.torno([[0, 0], [0.004, 0.002], [0.0072, 0.012], [0.006, 0.024], [0.0025, 0.038], [0, 0.047]], 0, 0, 0, M.chama, { seg: 12 }); Q.torno([[0, 0.001], [0.002, 0.003], [0.0032, 0.011], [0, 0.021]], 0, 0, 0, K.emissor(0xfff3c4, 1.4), { seg: 8 }); });
    });
  }
  function mesaPaes(P, ctx) {
    const { K, obj } = ctx, M = mats(K), c = cfg(obj), L = 2 * C, W = 1 * C, H = 1.5 * C, t = 0.03, leg = 0.04;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => P.caixa(leg, H - t, leg, sx * (L / 2 - leg / 2 - 0.01), (H - t) / 2, sz * (W / 2 - leg / 2 - 0.01), M.ouro, { semArred: true }));
    P.caixa(L, t, W, 0, H - t / 2, 0, M.ouro, { semArred: true });
    moldura(P, M.ouro, L, W, H + 0.012, 0.012, 0.026);   /* moldura de ouro em volta (borda de cima) */
    moldura(P, M.ouro, L - 0.1, W - 0.1, H - 0.075, 0.012, 0.07);   /* aro de um palmo, logo abaixo do tampo (2ª moldura) */
    [[L - 0.07, 0.03, 0.02, 0, 0.18, W / 2 - 0.03], [L - 0.07, 0.03, 0.02, 0, 0.18, -W / 2 + 0.03], [0.02, 0.03, W - 0.07, L / 2 - 0.03, 0.18, 0], [0.02, 0.03, W - 0.07, -L / 2 + 0.03, 0.18, 0]].forEach((b) => P.caixa(b[0], b[1], b[2], b[3], b[4], b[5], M.ouro, { semArred: true }));   /* travessas */
    varaisEArgolas(P, M, M.ouro, 'x', 1.6, W / 2 + 0.03, H - 0.12, L / 2 - 0.04, 0.026, c.varais !== false);
    if (c.paes !== false) {
      const pao = K.textura('rel374-pao', ruido('#d9a75a', 0.22), 64, 64, { roughness: 0.85 });
      [-0.19, 0.19].forEach((x) => { for (let i = 0; i < 6; i++) P.cil(0.115, 0.118, 0.028, x, H + 0.016 + i * 0.0295, 0, pao, { seg: 20 }); });   /* 12 pães em 2 pilhas de 6 (1,5 mm entre eles) */
      [-0.19, 0.19].forEach((x) => P.torno([[0.02, 0], [0.032, 0.01], [0.034, 0.03], [0.03, 0.03], [0, 0.012]], x, H + 0.0155 + 5 * 0.0295 + 0.0145, 0, M.ouro, { seg: 16 }));   /* taças de incenso sobre as pilhas */
    }
  }
  function altarIncenso(P, ctx) {
    const { K, obj } = ctx, M = mats(K), c = cfg(obj), A = 1 * C, H = 2 * C;
    P.caixa(A, H, A, 0, H / 2, 0, M.ouro, { semArred: true });
    moldura(P, M.ouro, A, A, H - 0.04, 0.02, 0.035);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => chifre(P, M.ouro, sx * (A / 2 - 0.035), H, sz * (A / 2 - 0.035), 0.07, 0.03));
    varaisEArgolas(P, M, M.ouro, 'z', 1.3, A / 2 + 0.028, H - 0.12, A / 2 - 0.08, 0.024, c.varais !== false);
    P.caixa(A - 0.14, 0.015, A - 0.14, 0, H + 0.0075 + 0.002, 0, M.ouro, { semArred: true });   /* braseiro */
    for (let i = 0; i < 14; i++) P.esfera(0.02, (rnd(i) - 0.5) * 0.22, H + 0.02, (rnd(i + 5) - 0.5) * 0.22, c.brasa ? M.brasa : M.carvao, { seg: 6, segV: 5, sy: 0.6 });
  }
  function altarHolocaustos(P, ctx) {
    const { T, K, obj } = ctx, M = mats(K), c = cfg(obj), A = 5 * C, H = 3 * C, e = 0.05;
    /* oco, de tábuas revestidas de bronze: 4 paredes, borda saliente (ledge) a meia altura e a grelha de bronze em rede logo abaixo dela */
    P.caixa(A, H, e, 0, H / 2, A / 2 - e / 2, M.bronze, { semArred: true }); P.caixa(A, H, e, 0, H / 2, -A / 2 + e / 2, M.bronze, { semArred: true });
    P.caixa(e, H, A - 2 * e, A / 2 - e / 2, H / 2, 0, M.bronze, { semArred: true }); P.caixa(e, H, A - 2 * e, -A / 2 + e / 2, H / 2, 0, M.bronze, { semArred: true });
    moldura(P, M.bronze, A, A, H / 2 + 0.04, 0.08, 0.06);   /* borda (karkov) */
    const rede = K.textura('rel374-rede', (g, w, h) => { g.clearRect(0, 0, w, h); g.fillStyle = '#9a5f2e'; for (let i = 0; i <= 8; i++) { g.fillRect(i * w / 8 - 2, 0, 4, h); g.fillRect(0, i * h / 8 - 2, w, 4); } }, 64, 64, { alphaTest: 0.5, side: T.DoubleSide, metalness: 0.5, roughness: 0.4 });
    [1, -1].forEach((s) => { const g = new T.PlaneGeometry(A + 0.02, H / 2 - 0.1), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 12, uv.getY(i) * 3); P.add(g, rede, 0, H / 4 + 0.02, s * (A / 2 + 0.012), {}); const g2 = g.clone(); P.add(g2, rede, s * (A / 2 + 0.012), H / 4 + 0.02, 0, { ry: Math.PI / 2 }); });   /* grelha (rede) por fora, até a metade */
    varaisEArgolas(P, M, M.bronze, 'x', 3.4, A / 2 + 0.045, H / 2 - 0.12, A / 2 - 0.2, 0.04, c.varais !== false);
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => chifre(P, M.bronze, sx * (A / 2 - 0.06), H, sz * (A / 2 - 0.06), 0.16, 0.06));
    const gr = new T.PlaneGeometry(A - 2 * e - 0.004, A - 2 * e - 0.004); gr.rotateX(-Math.PI / 2); const uv = gr.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 10, uv.getY(i) * 10);
    P.add(gr, rede, 0, H - 0.25, 0, {});   /* grelha de cima (onde fica o fogo) */
    P.caixa(A - 2 * e - 0.004, 0.01, A - 2 * e - 0.004, 0, H - 0.6, 0, M.carvao, { semArred: true });   /* fundo das cinzas */
    if (c.brasas !== false) for (let i = 0; i < 40; i++) P.esfera(0.05, (rnd(i) - 0.5) * (A - 0.4), H - 0.235, (rnd(i + 9) - 0.5) * (A - 0.4), c.brasas ? M.brasa : M.carvao, { seg: 6, segV: 5, sy: 0.5 });
  }
  function baciaTabernaculo(P, ctx) {
    const { T, K, obj } = ctx, M = mats(K), c = cfg(obj), nivel = num(c.nivel, 70, 0, 100) / 100;
    P.torno([[0.3, 0], [0.3, 0.04], [0.2, 0.08], [0.09, 0.12], [0.07, 0.45], [0.1, 0.55], [0.07, 0.6], [0.07, 0.68], [0, 0.68]], 0, 0, 0, M.bronze, { seg: 32 });   /* pedestal torneado */
    const CC = window.CatalogoCasa, ext = [[0.1, 0], [0.3, 0.06], [0.42, 0.16], [0.46, 0.26]], pf = CC && CC.paredeFina ? CC.paredeFina(ext, 0.018, 0.02) : [[0, 0]].concat(ext).concat([[0.44, 0.26], [0.4, 0.17], [0.28, 0.075], [0, 0.02]]);
    P.torno(pf, 0, 0.675, 0, M.bronze, { seg: 40 });   /* bacia funda */
    if (nivel > 0.01) { const y = 0.675 + 0.022 + (0.26 - 0.03) * nivel, dy = y - 0.675, i = dy < 0.06 ? 1 : dy < 0.16 ? 2 : 3, r = ext[i - 1][0] + (ext[i][0] - ext[i - 1][0]) * Math.min(1, (dy - ext[i - 1][1]) / (ext[i][1] - ext[i - 1][1])) - 0.012; const g = new T.CircleGeometry(Math.max(0.05, r), 40); g.rotateX(-Math.PI / 2); P.add(g, M.agua, 0, y, 0, {}); }
  }
  function boi(Q, mat) {   /* boi estilizado (corpo, peito, cabeça, chifres, 4 patas) olhando para +z */
    Q.esfera(0.42, 0, 0.95, 0, mat, { seg: 14, segV: 10, sx: 0.6, sy: 0.62, sz: 1.15 });
    Q.esfera(0.3, 0, 1.0, 0.36, mat, { seg: 12, segV: 8, sx: 0.75, sy: 0.85 });
    Q.esfera(0.16, 0, 1.16, 0.78, mat, { seg: 12, segV: 8, sx: 0.85, sy: 0.9, sz: 1.2 });
    [-1, 1].forEach((s) => { Q.tubo([[s * 0.08, 1.28, 0.76], [s * 0.2, 1.32, 0.74], [s * 0.24, 1.42, 0.8]], 0.022, mat, { curvo: true, seg: 6 });
      [-0.3, 0.32].forEach((z) => Q.cil(0.09, 0.06, 0.86, s * 0.14, 0.43, z, mat, { seg: 10 })); });   /* [378ª] as patas entram no corpo (paravam 5 cm abaixo) */
  }
  function marBronze(P, ctx) {
    const { T, K, obj } = ctx, M = mats(K), c = cfg(obj), nivel = num(c.nivel, 60, 0, 100) / 100, D = 10 * C, H = 5 * C, e = 0.075, y0 = 1.38;
    const ang = [[0, 1], [Math.PI / 2, 1], [Math.PI, 1], [-Math.PI / 2, 1]];
    ang.forEach(([a]) => [-0.62, 0, 0.62].forEach((d) => {   /* 3 bois para cada ponto cardeal, traseira para dentro */
      const fx = Math.sin(a), fz = Math.cos(a), px = fx * 1.05 + fz * d, pz = fz * 1.05 - fx * d; P.sub(px, 0, pz, { ry: a }, (Q) => boi(Q, M.bronze));
    }));
    const ext = [[1.45, 0], [1.75, 0.5], [2.05, 1.2], [2.2, 1.9], [2.25, H - 0.06], [2.36, H]], pf = window.CatalogoCasa && CatalogoCasa.paredeFina ? CatalogoCasa.paredeFina(ext, e, e) : ext;
    P.torno(pf, 0, y0, 0, M.bronze, { seg: 56 });   /* o "mar": 10 côvados de boca a boca, 5 de altura, um palmo de espessura */
    for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; P.esfera(0.07, Math.cos(a) * 2.33, y0 + H - 0.02, Math.sin(a) * 2.33, M.bronze, { seg: 8, segV: 6, sx: 0.6, sy: 0.9, sz: 1.3, ry: -a }); }   /* borda como flor de lírio (pétalas) */
    for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; P.esfera(0.035, Math.cos(a) * 2.21, y0 + H - 0.5, Math.sin(a) * 2.21, M.bronze, { seg: 6, segV: 4 }); }   /* 2 fileiras de colocíntidas (cabaças) sob a borda */
    if (nivel > 0.01) { const y = y0 + e + (H - e - 0.1) * nivel, dy = y - y0, i = dy < 0.5 ? 1 : dy < 1.2 ? 2 : dy < 1.9 ? 3 : 4, r = ext[i - 1][0] + (ext[i][0] - ext[i - 1][0]) * Math.min(1, (dy - ext[i - 1][1]) / (ext[i][1] - ext[i - 1][1])) - e * 0.6; const g = new T.CircleGeometry(r, 56); g.rotateX(-Math.PI / 2); P.add(g, M.agua, 0, y, 0, {}); }
  }
  function serpente(P, ctx) {
    const { K } = ctx, M = mats(K), Hp = 2.4;
    P.caixa(0.6, 0.3, 0.6, 0, 0.15, 0, M.pedraClara, { r: 0.02 });
    P.cil(0.035, 0.04, Hp, 0, 0.3 + Hp / 2 - 0.05, 0, M.madeiraRustica, { seg: 12 });   /* haste */
    P.cil(0.03, 0.03, 0.5, 0, 0.3 + Hp - 0.25, 0, M.madeiraRustica, { seg: 10, rz: Math.PI / 2 });   /* travessa no alto */
    const pts = []; for (let i = 0; i <= 80; i++) { const t = i / 80, a = t * TAU * 3.2, r = 0.058; pts.push([Math.cos(a) * r, 0.3 + Hp * 0.45 + t * Hp * 0.45, Math.sin(a) * r]); }
    P.tubo(pts, 0.022, M.bronze, { curvo: true, seg: 8 });   /* a serpente de bronze enrolada (encosta na haste) */
    const fim = pts[pts.length - 1]; P.esfera(0.035, fim[0] * 1.2, fim[1] + 0.03, fim[2] * 1.2, M.bronze, { seg: 10, segV: 8, sx: 1, sy: 0.7, sz: 1.5 });   /* cabeça */
    P.tubo([pts[0], [pts[0][0] * 1.1, pts[0][1] - 0.08, pts[0][2] * 1.1]], 0.012, M.bronze, { seg: 6 });   /* ponta da cauda */
  }
  function cajadoMoises(P, ctx) {
    const { K } = ctx, M = mats(K), L = 1.8;
    P.torno([[0.12, 0], [0.12, 0.04], [0.05, 0.06], [0.03, 0.14], [0, 0.14]], 0, 0, 0, M.pedraClara, { seg: 20 });
    const pts = []; for (let i = 0; i <= 10; i++) pts.push([0.004 * Math.sin(i * 2.1), 0.1 + i / 10 * (L - 0.22), 0]);
    for (let i = 1; i <= 10; i++) { const a = i / 10 * Math.PI * 1.15; pts.push([0.09 - Math.cos(a) * 0.09, 0.1 + L - 0.22 + Math.sin(a) * 0.12, 0]); }   /* curva (cajado de pastor) */
    P.tubo(pts, 0.016, M.madeiraRustica, { curvo: true, seg: 8 });
  }
  function trombetas(P, ctx) {
    const { K } = ctx, M = mats(K), L = 0.45;
    P.caixa(0.6, 0.05, 0.3, 0, 0.025, 0, M.veludo, { r: 0.015 });
    [-0.06, 0.06].forEach((z, k) => P.sub(0, 0.06, z, { rz: Math.PI / 2, ry: k ? 0.12 : -0.12 }, (Q) => {   /* deitadas, sobre a almofada (encostando 1 mm) */
      Q.sub(0, -L / 2, 0, {}, (R) => {
        R.torno([[0.008, 0], [0.007, 0.02], [0.0045, 0.03], [0.0055, 0.035], [0.0055, 0.4], [0.012, 0.44], [0.03, 0.465], [0.05, 0.475], [0.046, 0.478], [0.028, 0.47], [0.01, 0.445], [0.004, 0.4], [0.004, 0.04], [0.005, 0.02], [0, 0.015]], 0, 0, 0, M.prata, { seg: 20 });   /* tubo batido, bocal e campânula */
        [0.12, 0.25].forEach((y) => R.toro(0.0062, 0.0018, 0, y, 0, M.prata, { seg: 14, segT: 5, rx: Math.PI / 2 }));
      });
    }));
  }

  /* ═════════════ PEDRA NEGRA ═════════════ */
  function pedraNegra(P, ctx) {
    const { T, K } = ctx, M = mats(K), gr = K.textura('rel374-granito', texGranito, 128, 128, { roughness: 0.8 }), H = 2.4, A = 1.4, yC = 1.12;
    /* canto leste: duas paredes de granito a 90° com a quina virada para quem olha (o objeto fica de frente para a quina); a moldura é pregada
       num pilarete de pedra na quina */
    P.sub(0, 0, 0, { ry: -Math.PI / 4 }, (Q) => { Q.caixa(A, H, 0.4, -A / 2, H / 2, -0.2, gr, { semArred: true }); Q.caixa(0.4, H, A - 0.4, -0.2, H / 2, -0.4 - (A - 0.4) / 2, gr, { semArred: true }); });
    P.caixa(0.4, H, 0.08, 0, H / 2, 0, gr, { semArred: true });   /* pilarete na quina */
    const kiswa = K.textura('rel374-kiswa', (g, w, h) => { g.fillStyle = '#0d0d0f'; g.fillRect(0, 0, w, h); g.fillStyle = '#c9a43a'; g.fillRect(0, h * 0.3, w, h * 0.08); g.fillStyle = 'rgba(255,255,255,.04)'; for (let i = 0; i < 400; i++) g.fillRect(rnd(i) * w, rnd(i + 1) * h, 3, 1); }, 128, 128, { roughness: 0.9 });
    P.caixa(0.38, 0.9, 0.012, 0, H - 0.45, 0.0475, kiswa, { semArred: true });   /* pano preto com a faixa dourada (sem inscrições) */
    /* moldura de prata (oval alongado, aberta no meio) pregada com pinos de prata; a pedra em fragmentos dentro (face à mostra ~20 × 16 cm) */
    const sh = new T.Shape(); sh.absellipse(0, 0, 0.2, 0.27, 0, TAU, false); const furo = new T.Path(); furo.absellipse(0, 0, 0.1, 0.08, 0, TAU, true); sh.holes.push(furo);
    const geo = new T.ExtrudeGeometry(sh, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 32 });
    P.add(geo, M.prata, 0, yC, 0.041, {});
    for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; P.esfera(0.007, Math.cos(a) * 0.17, yC + Math.sin(a) * 0.235, 0.086, M.prata, { seg: 6, segV: 4 }); }   /* cravos de prata */
    const pn = K.plastico(0x141215, 0.25);
    for (let i = 0; i < 8; i++) P.esfera(0.03 + rnd(i) * 0.015, (rnd(i + 1) - 0.5) * 0.12, yC + (rnd(i + 2) - 0.5) * 0.09, 0.058 + rnd(i + 3) * 0.008, pn, { seg: 8, segV: 6, sz: 0.5 });   /* fragmentos da pedra */
  }

  /* ═════════════ configuração (painel) ═════════════ */
  const cfg = (o) => Object.assign({}, (o && o.rel374) || {});
  const CAMPOS = {
    sudarioEstendido: [['impressao', 'Intensidade da impressão (0 a 1)', 'num']], sudarioUrna: [['impressao', 'Intensidade da impressão (0 a 1)', 'num']],
    coroaEspinhos: [['redoma', 'Redoma relicário (tubo de cristal e ouro, como em Notre-Dame)', 'bool'], ['espinhos', 'Espinhos (30 a 45)', 'num']],
    veraCruz: [['inri', 'Placa INRI', 'bool', true]], santosCravos: [['quantidade', 'Quantidade (1 a 4)', 'num'], ['almofada', 'Almofada de veludo', 'bool', true]],
    santoGraal: [['estilo', 'Estilo', 'sel', [['valencia', 'Cálice de Valência (ágata, ouro, pérolas)'], ['dourado', 'Cálice dourado liso'], ['rustico', 'Cálice rústico (barro)']]]],
    lancaDestino: [['exibir', 'Exibir', 'sel', [['ponta', 'Apenas a ponta (sobre veludo)'], ['completa', 'Lança completa (com a haste)']]], ['cinta', 'Material da cinta de cima', 'sel', [['ouro', 'Ouro'], ['prata', 'Prata']]]],
    arca: [['tampaAberta', 'Propiciatório aberto ao abrir o mapa', 'bool'], ['varais', 'Varais', 'bool', true]],
    tabuasLei: [['pedra', 'Pedra', 'sel', [['calcario', 'Calcário claro'], ['granito', 'Granito escuro'], ['lapis', 'Lápis-lazúli']]], ['disposicao', 'Disposição', 'sel', [['lado', 'Lado a lado'], ['inclinadas', 'Inclinadas em apoio']]]],
    varaAarao: [['estado', 'Estado', 'sel', [['florida', 'Com flores e amêndoas'], ['simples', 'Bastão simples']]]],
    vasoMana: [['material', 'Material', 'sel', [['ouro', 'Ouro polido'], ['alabastro', 'Alabastro']]], ['tampaAberta', 'Tampa aberta ao abrir o mapa (grãos de maná à mostra)', 'bool']],
    menora: [['chamas', 'Acender/apagar as 7 (uma a uma: mire no braço e aperte E)', 'bool'], ['base', 'Base', 'sel', [['escalonada', 'Escalonada'], ['tripe', 'Tripé']]]],
    mesaPaes: [['paes', 'Pães e taças', 'bool', true], ['varais', 'Varais', 'bool', true]],
    altarIncenso: [['brasa', 'Brasa / incenso aceso', 'bool'], ['varais', 'Varais', 'bool', true]],
    altarHolocaustos: [['brasas', 'Brasas na grelha', 'bool'], ['varais', 'Varais', 'bool', true]],
    baciaTabernaculo: [['nivel', 'Nível da água (0 a 100 %)', 'num']], marBronze: [['nivel', 'Nível da água (0 a 100 %)', 'num']],
  };
  function painel(o) {
    const mod = ObjDet.modeloDe(o), cs = CAMPOS[mod]; if (!cs) return ''; const c = cfg(o);
    return '<div class="map-panel-section" id="rel374"><div class="map-panel-section-title">🕯️ Opções deste objeto</div>' + cs.map(([k, rot, tp, def]) => {
      if (tp === 'bool') { const v = c[k] == null ? !!def : !!c[k]; return '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-rel374="' + k + '"' + (v ? ' checked' : '') + '> ' + esc(rot) + '</label>'; }
      if (tp === 'sel') return '<label class="map-panel-field"><span>' + esc(rot) + '</span><select data-rel374="' + k + '">' + def.map(([v, r]) => '<option value="' + v + '"' + (String(c[k] || def[0][0]) === v ? ' selected' : '') + '>' + esc(r) + '</option>').join('') + '</select></label>';
      return '<label class="map-panel-field"><span>' + esc(rot) + '</span><input type="number" step="any" data-rel374="' + k + '" value="' + esc(c[k] == null ? '' : c[k]) + '"></label>';
    }).join('') + '<div style="font-size:11px;opacity:.75">Medidas e fontes: nota de pesquisa 266 (assets/pesquisas).</div></div>';
  }
  function wire(pn, o, ctx, salvar) {
    pn.querySelectorAll('[data-rel374]').forEach((el) => el.addEventListener('change', () => {
      const cur = cfg(o), k = el.dataset.rel374; if (k === 'chamas') delete cur.luzes375; cur[k] = el.type === 'checkbox' ? el.checked : el.tagName === 'SELECT' ? el.value : +String(el.value).replace(',', '.'); o.rel374 = cur;
      try { if (typeof salvar === 'function') salvar({ rel374: cur }); } catch (e) { /* ignora */ }
    }));
  }

  /* ═════════════ registro ═════════════ */
  const SAGRADOS = {
    sudarioEstendido: { rotulo: 'Santo Sudário (Sudário de Turim) — estendido, 4,4 × 1,1 m', w: 4.4, d: 1.1, h: 0.03, build: (P, c) => sudario(P, c, false) },
    sudarioUrna: { rotulo: 'Santo Sudário — em urna expositora de madeira e vidro', w: 4.9, d: 1.5, h: 1.05, build: (P, c) => sudario(P, c, true) },
    veronicaPano: { rotulo: 'Véu de Verônica — pano solto pendurado (60 × 60 cm)', w: 0.86, d: 0.2, h: 1.4, build: (P, c) => veronica(P, c, false) },
    veronicaMoldura: { rotulo: 'Véu de Verônica — em moldura relicário dourada', w: 0.84, d: 0.32, h: 1.45, build: (P, c) => veronica(P, c, true) },
    coroaEspinhos: { rotulo: 'Coroa de Espinhos — juncos trançados, 21 cm, com redoma opcional', w: 0.3, d: 0.3, h: 0.08, build: coroaEspinhos },
    veraCruz: { rotulo: 'Vera Cruz — cruz completa de madeira rústica com placa INRI', w: 1.5, d: 0.7, h: 2.55, build: (P, c) => veraCruz(P, c, false) },
    veraCruzRelicario: { rotulo: 'Vera Cruz — relicário de ouro com o fragmento de madeira', w: 0.3, d: 0.22, h: 0.7, build: (P, c) => veraCruz(P, c, true) },
    santosCravos: { rotulo: 'Santos Cravos — cravos forjados de 18 cm (1 a 4) sobre almofada', w: 0.36, d: 0.26, h: 0.08, build: santosCravos },
    santoGraal: { rotulo: 'Santo Graal (Santo Cálice) — Valência, dourado ou rústico', w: 0.15, d: 0.15, h: 0.17, build: santoGraal },
    lancaDestino: { rotulo: 'Lança do Destino (Santa Lança) — 50,7 cm, mangas de prata e ouro', w: 0.7, d: 0.25, h: 0.12, build: lancaDestino },
  };
  const TEMPLO = {
    arca: { rotulo: 'Arca da Aliança — 2,5 × 1,5 × 1,5 côvados, querubins, varais (E abre o propiciatório)', w: 2.6, d: 0.8, h: 1.25, build: arca },
    tabuasLei: { rotulo: 'Tábuas da Lei — par de tábuas de pedra com os 10 mandamentos', w: 0.75, d: 0.12, h: 0.52, build: (P, c) => tabuas(P, c, false) },
    varaAarao: { rotulo: 'Vara de Aarão — amendoeira florida com amêndoas (1,4 m)', w: 0.3, d: 0.3, h: 1.6, build: (P, c) => varaAarao(P, c, false) },
    vasoMana: { rotulo: 'Vaso com Maná — ânfora de ouro (ou alabastro) com tampa (E abre)', w: 0.26, d: 0.16, h: 0.38, build: (P, c) => vasoMana(P, c, false) },
    menora: { rotulo: 'Menorá — candelabro de 7 braços (E acende/apaga cada um)', w: 1.05, d: 0.3, h: 1.42, build: menora },
    mesaPaes: { rotulo: 'Mesa dos Pães da Proposição — 2 × 1 × 1,5 côvados, 12 pães', w: 1.6, d: 0.55, h: 0.88, build: mesaPaes },
    altarIncenso: { rotulo: 'Altar do Incenso (Altar de Ouro) — 1 × 1 × 2 côvados, 4 chifres', w: 1.3, d: 0.55, h: 0.98, build: altarIncenso },
    altarHolocaustos: { rotulo: 'Altar dos Holocaustos (Altar de Bronze) — 5 × 5 × 3 côvados, grelha', w: 3.4, d: 2.5, h: 1.52, build: altarHolocaustos },
    baciaTabernaculo: { rotulo: 'Bacia de Bronze (Pia do Tabernáculo) — sobre pedestal', w: 0.95, d: 0.95, h: 0.95, build: baciaTabernaculo },
    marBronze: { rotulo: 'Mar de Bronze do Templo — 10 côvados, sobre 12 bois', w: 4.8, d: 4.8, h: 3.7, build: marBronze },
    serpenteBronze: { rotulo: 'Serpente de Bronze (Neustã) — enrolada na haste', w: 0.6, d: 0.6, h: 2.7, build: serpente },
    cajadoMoises: { rotulo: 'Cajado de Moisés — cajado de pastor (1,8 m) em suporte', w: 0.3, d: 0.3, h: 1.72, build: cajadoMoises },
    trombetasPrata: { rotulo: 'Trombetas de Prata — par de trombetas batidas (E toca)', w: 0.6, d: 0.3, h: 0.12, build: trombetas },
  };
  function registrar(n) {
    const CC = window.CatalogoCasa, OD = window.ObjDet; if (!CC || !CC.reg || !OD) { if (n < 200) setTimeout(() => registrar(n + 1), 250); return; } if (OD.REG.reliquia374) return;
    CC.reg('reliquia374', { rotulo: 'Relíquia sagrada (Sudário, Véu de Verônica, Coroa de Espinhos, Vera Cruz, Cravos, Graal, Lança)', icone: '✝️', cat: 'cultura', semEmpilhar: true, modelos: SAGRADOS, painelExtra: painel, wireExtra: wire });
    CC.reg('templo374', { rotulo: 'Tabernáculo e Templo (Arca, Tábuas, Vara de Aarão, Maná, Menorá, Mesa dos Pães, Altares, Bacia, Mar de Bronze, Serpente, Cajado, Trombetas)', icone: '🕎', cat: 'cultura', semEmpilhar: true, modelos: TEMPLO, painelExtra: painel, wireExtra: wire });
    CC.reg('lanca-santa375', { rotulo: 'Lança do Destino avulsa (Santa Lança, sem a peça de exposição)', icone: '🗡️', cat: 'cultura', mao: true, nomeMao: 'a Santa Lança', padrao: 'ponta', modelos: {
      ponta: { rotulo: 'Ponta da lança — 50,7 cm, mangas de prata e ouro', w: 0.6, d: 0.09, h: 0.043, build: (P, c) => lancaDestino(P, c, 'ponta') },
      haste: { rotulo: 'Lança com a haste de madeira — 2,79 m', w: 2.79, d: 0.09, h: 0.043, build: (P, c) => lancaDestino(P, c, 'haste') } },
      painelExtra: (o) => painel(Object.assign({}, o, { tipo: 'reliquia374', modelo: 'lancaDestino' })).replace(/<label class="map-panel-field"><span>Exibir[\s\S]*?<\/label>/, ''), wireExtra: wire });
    CC.reg('pedra-negra374', { rotulo: 'Pedra Negra (canto leste da Caaba, moldura de prata)', icone: '🕋', cat: 'cultura', semEmpilhar: true, modelos: { canto: { rotulo: 'Pedra Negra na moldura de prata, no canto da parede de granito', w: 1.4, d: 1.4, h: 2.4, build: pedraNegra } } });
  }
  registrar(0);

  /* ═════════════ interações (E): menorá, brasas, trombetas ═════════════ */
  function gravarRel(o, patch) { const cur = Object.assign(cfg(o), patch); if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, { rel374: cur }); else o.rel374 = cur; try { const V = window.View3D; if (V && V._engine) V._engine.rebuildObjectIncremental((V._map.objects || []).find((x) => x.id === o.id) || o); } catch (e) { /* ignora */ } }
  function trombeta() { try { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = trombeta.c || (trombeta.c = new A()), t = c.currentTime, g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400; g.connect(c.destination); f.connect(g);
    [[466, 0, 0.5], [622, 0.5, 0.35], [698, 0.85, 1.0]].forEach(([fr, d, du]) => { const o = c.createOscillator(), o2 = c.createOscillator(), gg = c.createGain(); o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = fr; o2.frequency.value = fr * 1.003; gg.gain.setValueAtTime(0.0001, t + d); gg.gain.exponentialRampToValueAtTime(0.06, t + d + 0.05); gg.gain.setValueAtTime(0.06, t + d + du - 0.08); gg.gain.exponentialRampToValueAtTime(0.0001, t + d + du); o.connect(gg); o2.connect(gg); gg.connect(f); o.start(t + d); o2.start(t + d); o.stop(t + d + du + 0.05); o2.stop(t + d + du + 0.05); }); } catch (e) { /* ignora */ } }
  function lampadaMirada(m, o) {   /* x da mira no referencial do objeto, medido no ponto atingido */
    const a = window.objAnguloToRotY ? objAnguloToRotY(o.angulo) : -(o.angulo || 0), dx = m.ponto.x - o.x, dz = m.ponto.z - o.y, x = dx * Math.cos(a) - dz * Math.sin(a), y = m.ponto.y - (+o.elevacao || 0); if (y < 0.45) return -1;
    let b = -1, d = 0.08; MEN_X.forEach((q, i) => { const e = Math.abs(q - x); if (e < d) { d = e; b = i; } }); return b;
  }
  /* chamas: tremulam (escala e inclinação) sem refazer o objeto */
  (function tremular(n) { const E = window.EnvironmentTimeSystem; if (!E || !E.porQuadro) { if (n < 200) setTimeout(() => tremular(n + 1), 300); return; } let t = 0, lista = [], prox = 0;
    E.porQuadro.push((dt, view) => { t += Math.min(0.1, dt || 0.016); const eng = view && view._engine; if (!eng || !eng._group) return; if (t > prox) { prox = t + 1; lista = []; const ids = new Set(((view._map && view._map.objects) || []).filter((o) => o.tipo === 'templo374').map((o) => o.id)); if (ids.size) eng._group.children.forEach((g) => { if (g.userData.odModelo === 'menora') g.traverse((x) => { if (x.userData && typeof x.userData.parte === 'string' && x.userData.parte.indexOf('chama375:') === 0) lista.push(x); }); }); }
      lista.forEach((x, i) => { const f = Math.sin(t * 11 + i * 1.9) * 0.5 + Math.sin(t * 17.3 + i) * 0.5; x.scale.set(1 - f * 0.06, 1 + f * 0.13, 1 - f * 0.06); x.rotation.z = f * 0.07; }); }); })(0);
  /** Tira a lança da peça de exposição: fica na mão (E ou clique põe onde a mira estiver; Esc devolve). */
  function pegarLanca(view, o) {
    const c = cfg(o), M = window.MaoItens; if (!M) return; gravarRel(o, { semLanca: true });
    M.segurar(view, 'lanca-santa375', { modelo: c.exibir === 'completa' ? 'haste' : 'ponta', rel374: { cinta: c.cinta || 'ouro' } }, { desfazer: () => gravarRel(o, { semLanca: false }) });
  }
  (function interacoes(n) {
    const I = window.Interacao; if (!I || !I.registrar) { if (n < 300) setTimeout(() => interacoes(n + 1), 300); return; } if (I._rel374) return; I._rel374 = true;
    I.registrar({ id: 'menora-todas375', prioridade: 24, alvo(m) { const o = m && m.obj; if (!o || o.tipo !== 'templo374' || m.dist > 3.5 || ObjDet.modeloDe(o) !== 'menora') return null; const L = luzesMen(cfg(o)), todas = L.every(Boolean); return { rotulo: todas ? 'apagar as 7 lâmpadas' : 'acender as 7 lâmpadas', executar: () => gravarRel(o, { luzes375: L.map(() => !todas), chamas: !todas }) }; } });
    I.registrar({ id: 'lanca375', prioridade: 25, alvo(m, view) { const o = m && m.obj; if (!o || o.tipo !== 'reliquia374' || m.dist > 3 || ObjDet.modeloDe(o) !== 'lancaDestino' || (window.MaoItens && MaoItens.segurando())) return null; const c = cfg(o);
      if (!c.semLanca) return { rotulo: 'pegar a lança', executar: () => pegarLanca(view, o) };
      return { rotulo: 'pôr outra lança na peça', executar: () => gravarRel(o, { semLanca: false }) }; } });
    I.registrar({ id: 'rel374', prioridade: 25, alvo(m) {
      const o = m && m.obj; if (!o || o.tipo !== 'templo374' || m.dist > 3.5) return null; const mod = ObjDet.modeloDe(o), c = cfg(o);
      if (mod === 'menora') {   /* [375ª F] "acender ou apagar com fogo cada um dos braços": a lâmpada mais perto da mira */
        const i = lampadaMirada(m, o), L = luzesMen(c); if (i < 0) return null;
        return { rotulo: (L[i] ? 'apagar' : 'acender') + ' a lâmpada ' + (i + 1) + ' de 7 (' + (i === 3 ? 'haste central' : (i < 3 ? 'braço esquerdo ' : 'braço direito ') + ['de fora', 'do meio', 'de dentro'][i < 3 ? i : 6 - i]) + ')', executar: () => { L[i] = !L[i]; gravarRel(o, { luzes375: L, chamas: L.every(Boolean) }); } };
      }
      if (mod === 'altarIncenso') return { rotulo: c.brasa ? 'apagar a brasa do incenso' : 'acender a brasa do incenso', executar: () => gravarRel(o, { brasa: !c.brasa }) };
      if (mod === 'altarHolocaustos') return { rotulo: c.brasas ? 'apagar as brasas' : 'acender as brasas da grelha', executar: () => gravarRel(o, { brasas: !c.brasas }) };
      if (mod === 'trombetasPrata') return { rotulo: 'tocar as trombetas de prata', executar: () => { trombeta(); try { Utils.toast('🎺 "Para convocar a congregação e para levantar o acampamento" (Números 10).', { duration: 3000 }); } catch (e) { /* ignora */ } } };
      return null;
    } });
  })(0);

  window.Reliquias374 = { SAGRADOS, TEMPLO, CAMPOS, mats, cfg, C };
})();
