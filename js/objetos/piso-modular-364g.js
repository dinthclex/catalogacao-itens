/* =====================================================================================================================
 * js/objetos/piso-modular-364g.js — [364ª rodada, lote G, 13/12/2026] TIPOS DE MÓDULO DO PISO ELEVADO (window.PisoModulos364).
 *
 * Pedido (verbatim): "Sobre o objeto 'Piso modular elevado (sala de servidores)', na janela de propriedades, deve ser possível selecionar o
 * tipo de módulo usado. Além do que já foi feito, pesquise sobre mais conjuntos e tipos de módulos (para piso modular), pois, para um mesmo
 * conjunto, há diversos tipos (com furos para passagem de ar, tampa cega, com abertura para se colocar a mão e levantar, com outras
 * características). Cada um dos módulos deve existir como objeto individual (no catálogo) […]"
 *
 * Pesquisa: assets/pesquisas/piso-elevado-modulos-364.md (nota 232). Os tipos seguem os catálogos de piso elevado (60 × 60 cm):
 *   construção: aço preenchido com concreto/cimentício ("Concore"), aço com núcleo de madeira, todo aço, alumínio fundido;
 *   tampos: cego (HPL antiestático, vinílico condutivo, carpete em placa, aço nu); de ar: perfurado 25 % (≈ 1764 furos de 6 mm),
 *   perfurado direcional 28–32 %, grelha de alumínio 56–68 % (com ou sem registro/damper), difusor redondo (swirl); de serviço: com abertura
 *   para a mão (pega), com passa-cabos de escova (grommet), com caixa de tomadas/dados embutida (tampa com o mesmo acabamento), visor de inspeção.
 * Este arquivo só DESENHA um módulo (usado pelo piso em objetos-362h.js e pelo módulo solto 'modulo-piso363' em objetos-363e.js).
 * JavaScript global puro; file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TAU = Math.PI * 2;
  /* ordem = ordem dos menus e do ciclo do E */
  const TIPOS = {
    lisa: { rot: 'Liso cego — HPL antiestático (padrão)', curto: 'liso', cor: '#d9dad6', sim: '□' },
    perf: { rot: 'Perfurado 25 % (insuflamento, ~1764 furos Ø 6 mm)', curto: 'perfurado 25 %', cor: '#a3a6a2', sim: '⠿' },
    perf_dir: { rot: 'Perfurado direcional 30 % (joga o ar para os racks)', curto: 'perfurado direcional', cor: '#8fa3b5', sim: '⇗' },
    grelha: { rot: 'Grelha de alumínio 56 % (alta vazão)', curto: 'grelha 56 %', cor: '#b8bcc0', sim: '▦' },
    grelha_damper: { rot: 'Grelha 56 % com registro (damper) regulável', curto: 'grelha com damper', cor: '#9aa0a6', sim: '▤' },
    difusor: { rot: 'Com difusor redondo (swirl) Ø 20 cm', curto: 'difusor redondo', cor: '#c7cbc5', sim: '◎' },
    abert: { rot: 'Com abertura (pega) para a mão levantar', curto: 'com abertura para a mão', cor: '#d0d1cc', sim: '▭' },
    grommet: { rot: 'Com passa-cabos de escova (grommet) 22 × 10 cm', curto: 'passa-cabos', cor: '#c4c5c0', sim: '≋' },
    floorbox: { rot: 'Com caixa de tomadas/dados embutida (tampa articulada)', curto: 'caixa de tomadas', cor: '#bfc2bd', sim: '⏚' },
    carpete: { rot: 'Revestido de carpete em placa (escritório)', curto: 'carpete', cor: '#5b6473', sim: '░' },
    vinilico: { rot: 'Vinílico condutivo (ESD) — laboratório/eletrônica', curto: 'vinílico condutivo', cor: '#7d8a83', sim: '▒' },
    aco_nu: { rot: 'Aço sem revestimento (pintado, todo aço)', curto: 'aço nu', cor: '#8d9399', sim: '▣' },
    vidro: { rot: 'Visor de inspeção (vidro laminado em moldura de aço)', curto: 'visor de vidro', cor: '#9fd3e6', sim: '◇' },
  };
  const ORDEM = Object.keys(TIPOS);
  const VAZAO = { perf: 25, perf_dir: 30, grelha: 56, grelha_damper: 56, difusor: 15 };

  function tex(K, tipo) {
    const borda = (g, w, h) => { g.strokeStyle = '#8a8c88'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4); };
    const D = {
      lisa: [(g, w, h) => { g.fillStyle = '#d9dad6'; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(0,0,0,' + ((i * 37 % 10) / 200) + ')'; g.fillRect((i * 53) % w, (i * 97) % h, 2, 2); } borda(g, w, h); }, { roughness: 0.6 }],
      perf: [(g, w, h) => { g.fillStyle = '#c9cbc7'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f2123'; for (let y = 7; y < h - 4; y += 5) for (let x = 7; x < w - 4; x += 5) { g.beginPath(); g.arc(x, y, 1.6, 0, TAU); g.fill(); } borda(g, w, h); }, { roughness: 0.55, metalness: 0.3 }],
      perf_dir: [(g, w, h) => { g.fillStyle = '#c6cbcf'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1b1e21'; g.lineWidth = 2; for (let y = 8; y < h - 6; y += 6) for (let x = 8; x < w - 8; x += 9) { g.beginPath(); g.moveTo(x, y + 2); g.lineTo(x + 5, y - 1); g.stroke(); } borda(g, w, h); }, { roughness: 0.5, metalness: 0.35 }],
      grelha: [(g, w, h) => { g.fillStyle = '#c3c7cb'; g.fillRect(0, 0, w, h); g.fillStyle = '#121416'; for (let y = 6; y < h - 6; y += 6) for (let x = 6; x < w - 6; x += 6) g.fillRect(x, y, 4, 4); borda(g, w, h); }, { roughness: 0.35, metalness: 0.7 }],
      grelha_damper: [(g, w, h) => { g.fillStyle = '#b3b8bd'; g.fillRect(0, 0, w, h); g.fillStyle = '#2b2f33'; for (let y = 6; y < h - 6; y += 6) for (let x = 6; x < w - 6; x += 6) g.fillRect(x, y, 4, 4); g.fillStyle = 'rgba(60,64,68,.55)'; for (let x = 10; x < w - 6; x += 16) g.fillRect(x, 6, 6, h - 12); borda(g, w, h); }, { roughness: 0.4, metalness: 0.65 }],
      carpete: [(g, w, h) => { g.fillStyle = '#5b6473'; g.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { const v = 70 + (i * 131 % 60); g.fillStyle = 'rgba(' + v + ',' + (v + 8) + ',' + (v + 22) + ',.5)'; g.fillRect((i * 71) % w, (i * 113) % h, 1, 1); } }, { roughness: 0.95 }],
      vinilico: [(g, w, h) => { g.fillStyle = '#7d8a83'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(20,24,22,.45)'; g.lineWidth = 1; for (let i = 0; i < 40; i++) { g.beginPath(); g.moveTo((i * 37) % w, (i * 59) % h); g.lineTo(((i * 37) % w) + 14, ((i * 59) % h) + 5); g.stroke(); } borda(g, w, h); }, { roughness: 0.45 }],
      aco_nu: [(g, w, h) => { g.fillStyle = '#8d9399'; g.fillRect(0, 0, w, h); g.strokeStyle = '#6f757b'; g.lineWidth = 2; g.strokeRect(10, 10, w - 20, h - 20); g.beginPath(); g.moveTo(10, 10); g.lineTo(w - 10, h - 10); g.moveTo(w - 10, 10); g.lineTo(10, h - 10); g.stroke(); borda(g, w, h); }, { roughness: 0.45, metalness: 0.6 }],
    };
    const k = D[tipo] ? tipo : 'lisa';
    const m = K.textura('pm364_' + k, D[k][0], 128, 128, D[k][1]); if (m) { m.userData = m.userData || {}; m.userData.manterTextura = true; }   /* furos/grelha identificam o tipo: ficam mesmo com 'texturas desligadas' */
    return m;
  }
  const uvEsc = (g, w, d) => { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * (w / 0.6), a.getY(i) * (d / 0.6)); return g; };
  /** desenha um módulo w × d × esp com o CENTRO em (x, yc, z) no construtor P (Pecas). Topo em yc + esp/2. */
  function desenhar(P, K, T, tipo, x, yc, z, w, d, esp, opc) {
    tipo = TIPOS[tipo] ? tipo : 'lisa'; opc = opc || {};
    const topo = yc + esp / 2, escuro = K.plastico(0x161718, 0.8), aco = K.metal(0x9aa0a6, 0.4);
    const baseTex = ['difusor', 'abert', 'grommet', 'floorbox'].includes(tipo) ? 'lisa' : tipo;
    if (tipo === 'vidro') {
      const f = 0.06; [[w, f, 0, -d / 2 + f / 2], [w, f, 0, d / 2 - f / 2], [f, d - 2 * f, -w / 2 + f / 2, 0], [f, d - 2 * f, w / 2 - f / 2, 0]].forEach(([a, b, dx, dz]) => P.caixa(a, esp, b, x + dx, yc, z + dz, aco, { semArred: true }));
      P.caixa(w - 2 * f, 0.012, d - 2 * f, x, topo - 0.006, z, K.vidro(0xcfeaf3), { semArred: true });
      return;
    }
    P.add(uvEsc(new T.BoxGeometry(w, esp, d), w, d), tex(K, baseTex), x, yc, z, opc.ry ? { ry: opc.ry } : {});
    P.caixa(w, 0.003, d, x, yc - esp / 2 + 0.0015, z, K.metal(0x8f9499, 0.4), { semArred: true });   /* chapa de aço por baixo */
    if (tipo === 'abert') { P.caixa(0.13, 0.002, 0.035, x, topo + 0.0005, z - d / 2 + 0.06, escuro, { semArred: true }); P.caixa(0.1, 0.002, 0.012, x, topo + 0.0008, z - d / 2 + 0.06, K.plastico(0x050505), { semArred: true }); }
    if (tipo === 'difusor') { P.cil(0.1, 0.1, 0.004, x, topo + 0.002, z, K.metal(0xd8dadc, 0.35), { seg: 32 }); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; P.caixa(0.07, 0.0015, 0.008, x + Math.cos(a) * 0.05, topo + 0.0045, z + Math.sin(a) * 0.05, escuro, { semArred: true, ry: -a + 0.6 }); } P.cil(0.022, 0.022, 0.005, x, topo + 0.004, z, aco, { seg: 16 }); }
    if (tipo === 'grommet') { P.caixa(0.22, 0.004, 0.1, x, topo + 0.002, z + d / 2 - 0.12, escuro, { semArred: true }); P.caixa(0.2, 0.003, 0.08, x, topo + 0.0045, z + d / 2 - 0.12, K.plastico(0x0a0a0a, 0.95), { semArred: true }); for (let i = 0; i < 18; i++) P.caixa(0.002, 0.002, 0.07, x - 0.095 + i * 0.011, topo + 0.006, z + d / 2 - 0.12, K.plastico(0x2a2a2a, 0.95), { semArred: true }); }
    if (tipo === 'floorbox') { const bw = 0.3, bd = 0.25; P.caixa(bw + 0.01, 0.002, bd + 0.01, x, topo + 0.001, z, aco, { semArred: true }); P.caixa(bw, 0.003, bd, x, topo + 0.0025, z, tex(K, 'lisa'), { semArred: true }); P.caixa(0.06, 0.004, 0.02, x, topo + 0.003, z + bd / 2 - 0.02, escuro, { semArred: true }); P.caixa(bw - 0.02, 0.0015, 0.004, x, topo + 0.004, z - bd / 2 + 0.03, escuro, { semArred: true }); }
    if (tipo === 'grelha_damper') P.caixa(0.03, 0.006, 0.01, x + w / 2 - 0.05, topo + 0.003, z + d / 2 - 0.05, K.metal(0xc8a24a, 0.3), { semArred: true });   /* alavanca do registro */
  }
  window.PisoModulos364 = { TIPOS, ORDEM, VAZAO, desenhar, tex };
})();
