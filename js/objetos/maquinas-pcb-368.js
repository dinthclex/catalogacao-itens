/* =====================================================================================================================
 * js/objetos/maquinas-pcb-368.js — [368ª rodada, lote 6] MÁQUINAS DA FABRICAÇÃO DE PLACAS (categoria Eletrônica), além da Fresadora CNC 3018 e da
 * Estação automatizada (281ª): estação de solda de bancada (digital, analógica, ar quente), cuba de corrosão (vertical com aquecedor e bomba de
 * ar; bandeja), insoladora UV, laminadora de transferência térmica, furadeira de bancada para PCB, guilhotina de placas, máquina de solda por onda
 * e forno de refusão. Medidas de catálogo dos modelos comuns (nota de pesquisa 249). Painéis com o que cada uma mostra (temperatura, tempo).
 * O app que usa todas elas é a 🛠️ Fábrica de placas (js/eletronica/fabrica-placas-368.js), aberta pela Bancada de eletrônica.
 * JavaScript global puro; file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  /** painel de LCD/LED como textura (texto em linhas) */
  function tela(K, chave, linhas, fundo, cor, w, h) {
    return K.textura('mpcb368_' + chave, (g, W, H) => { g.fillStyle = fundo || '#0b1d12'; g.fillRect(0, 0, W, H); g.fillStyle = cor || '#ff3b2f'; g.textAlign = 'center'; g.textBaseline = 'middle'; const n = linhas.length; linhas.forEach((l, i) => { g.font = (i === 0 ? 'bold ' : '') + Math.round(H / (n + 0.6) * (i === 0 ? 0.8 : 0.5)) + 'px monospace'; g.fillText(l, W / 2, H * (i + 0.6) / (n + 0.2)); }); }, w || 256, h || 128, { roughness: 0.3, emissiveIntensity: 0 });
  }
  /* ── estação de solda ── */
  function ferro(P, K, x, y, z, ang) {
    P.sub(x, y, z, { rz: ang || 0 }, (Q) => { Q.cil(0.011, 0.012, 0.1, 0, 0.05, 0, K.plastico(0x1e40af, 0.5), { seg: 14 }); Q.cil(0.006, 0.006, 0.05, 0, 0.125, 0, K.metal(0xc0c4c8, 0.25), { seg: 12 }); Q.cil(0.002, 0.0035, 0.03, 0, 0.165, 0, K.metal(0x6b7280, 0.3), { seg: 10 }); Q.cil(0.0035, 0.0035, 0.06, 0, -0.03, 0, K.plastico(0x111111, 0.6), { seg: 8 }); });
  }
  function suporteFerro(P, K, x, z) {
    P.caixa(0.08, 0.02, 0.12, x, 0.01, z, K.plastico(0x111111, 0.5), { semArred: true }); P.caixa(0.06, 0.006, 0.05, x, 0.022, z + 0.025, K.plastico(0xf5d36b, 0.9), { semArred: true });   /* esponja */
    P.cil(0.02, 0.02, 0.02, x, 0.03, z - 0.03, K.metal(0xd4b35a, 0.3), { seg: 14 });   /* lã de latão */
    P.cil(0.018, 0.012, 0.08, x, 0.07, z - 0.01, K.metal(0x9ca3af, 0.35), { seg: 14, aberto: true, rx: -0.7 }); ferro(P, K, x, 0.05, z + 0.01, 0);
  }
  function estacaoSolda(P, c) {
    const { K, obj } = c, m = (obj && obj.modelo) || 'digital';
    if (m === 'arquente') { P.caixa(0.14, 0.11, 0.2, 0, 0.055, 0, K.plastico(0xe5e7eb, 0.5), { semArred: true }); P.sub(0, 0.08, 0.101, { parte: 'f378:lcd' }, (Q) => Q.caixa(0.1, 0.03, 0.004, 0, 0, 0, tela(K, 'ar', ['350°C', 'AR 40 %'], '#06140b', '#ff5a3c'), { semArred: true })); P.sub(0.18, 0.25, 0, { parte: 'f378:bico', rx: -Math.PI / 2 }, () => {}); [-0.04, 0.04].forEach((x) => P.cil(0.009, 0.009, 0.012, x, 0.035, 0.104, K.plastico(0x111111, 0.4), { seg: 14, rx: Math.PI / 2 }));
      P.sub(0.13, 0.12, 0, { rz: -0.4 }, (Q) => { Q.cil(0.018, 0.016, 0.16, 0, 0, 0, K.plastico(0x1f2937, 0.5), { seg: 16 }); Q.cil(0.008, 0.012, 0.06, 0, 0.11, 0, K.metal(0xc0c4c8, 0.3), { seg: 14 }); }); P.caixa(0.05, 0.08, 0.05, 0.11, 0.04, 0, K.plastico(0x111111, 0.5), { semArred: true }); return; }
    const digital = m === 'digital';
    P.caixa(0.12, 0.1, 0.15, 0, 0.05, 0, K.plastico(digital ? 0x2563eb : 0xd1d5db, 0.45), { semArred: true });
    P.sub(0, 0.07, 0.077, digital ? { parte: 'f378:lcd' } : {}, (Q) => Q.caixa(0.08, 0.035, 0.004, 0, 0, 0, digital ? tela(K, 'dig', ['350°C', 'SET 350'], '#120404', '#ff3b2f') : K.plastico(0x111111, 0.5), { semArred: true }));
    if (digital) [-0.03, 0, 0.03].forEach((x) => P.cil(0.006, 0.006, 0.006, x, 0.03, 0.078, K.plastico(0xe5e7eb, 0.4), { seg: 12, rx: Math.PI / 2 }));
    else { P.cil(0.022, 0.022, 0.02, 0, 0.065, 0.085, K.plastico(0x111111, 0.4), { seg: 24, rx: Math.PI / 2 }); P.caixa(0.003, 0.016, 0.003, 0, 0.074, 0.096, K.plastico(0xef4444, 0.4), { semArred: true }); }
    P.cil(0.006, 0.006, 0.004, 0.04, 0.025, 0.077, K.plastico(0x14532d, 0.3), { seg: 10, rx: Math.PI / 2 }); P.sub(0.04, 0.025, 0.0785, { parte: 'f378:led' }, (Q) => Q.cil(0.006, 0.006, 0.002, 0, 0, 0, K.led(0x22c55e), { seg: 10, rx: Math.PI / 2 })).visible = false;
    P.sub(0.13, 0.1, -0.02, { parte: 'f378:bico', rx: -Math.PI / 2 }, () => {});
    suporteFerro(P, K, 0.13, 0.0);
  }
  /* ── cuba de corrosão ── */
  function cuba(P, c) {
    const { K, obj, T } = c, liq = new T.MeshStandardMaterial({ color: 0x4a2208, roughness: 0.15, metalness: 0, transparent: true, opacity: 0.94 });
    if ((obj && obj.modelo) === 'bandeja') { const pl = K.plastico(0xf8fafc, 0.4), e = 0.004; P.caixa(0.3, e, 0.22, 0, e / 2, 0, pl, { semArred: true }); [-1, 1].forEach((q) => { P.caixa(0.3, 0.056, e, 0, 0.032, q * (0.11 - e / 2), pl, { semArred: true }); P.caixa(e, 0.056, 0.22 - 2 * e, q * (0.15 - e / 2), 0.032, 0, pl, { semArred: true }); }); P.caixa(0.3 - 2 * e, 0.024, 0.22 - 2 * e, 0, e + 0.012, 0, liq, { semArred: true }); P.caixa(0.1, 0.0016, 0.07, 0.03, e + 0.0252, 0, K.plastico(0xb98a4e, 0.8), { semArred: true, ry: 0.2 }); return; }   /* [378ª] bandeja aberta, com o líquido e a placa à vista (era um bloco maciço) */
    /* tanque vertical: acrílico, aquecedor de aquário, bomba de ar com difusor, tampa e suporte da placa */
    const vid = new T.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.05, metalness: 0, transparent: true, opacity: 0.22, depthWrite: false });
    P.caixa(0.32, 0.3, 0.06, 0, 0.17, 0, vid, { semArred: true }); P.caixa(0.31, 0.24, 0.05, 0, 0.14, 0, liq, { semArred: true });
    P.caixa(0.36, 0.02, 0.12, 0, 0.01, 0, K.plastico(0x111111, 0.5), { semArred: true }); P.caixa(0.34, 0.012, 0.075, 0, 0.326, 0, K.plastico(0x111111, 0.5), { semArred: true });
    P.cil(0.009, 0.009, 0.24, -0.13, 0.17, 0, new T.MeshStandardMaterial({ color: 0x9ca3af, transparent: true, opacity: 0.6 }), { seg: 12 });   /* aquecedor 50 °C */
    P.caixa(0.27, 0.006, 0.01, 0, 0.03, 0, K.plastico(0x1f2937, 0.4), { semArred: true });   /* difusor de bolhas */
    void T;   /* [378ª] as 40 bolhas paradas (40 materiais e 1.280 triângulos) viraram bolhas que sobem, só com a bomba ligada (E) */
    P.caixa(0.12, 0.16, 0.0016, 0.03, 0.17, 0.006, K.plastico(0xb98a4e, 0.8), { semArred: true }); P.caixa(0.006, 0.2, 0.004, 0.03, 0.24, 0.006, K.plastico(0x111111, 0.5), { semArred: true });
    P.caixa(0.12, 0.07, 0.08, 0.26, 0.035, 0.0, K.plastico(0x334155, 0.5), { semArred: true }); P.tubo([[0.22, 0.05, 0], [0.18, 0.34, 0.02], [0.1, 0.34, 0.02], [0.1, 0.03, 0.02]], 0.003, K.plastico(0xe5e7eb, 0.5), { seg: 6 });   /* bomba de ar + mangueira */
  }
  /* ── insoladora UV ── */
  function insoladora(P, c) {
    const { K, T } = c; P.caixa(0.36, 0.09, 0.27, 0, 0.045, 0, K.plastico(0xe5e7eb, 0.5), { semArred: true });
    P.sub(0, 0.092, 0, { parte: 'f378:uv' }, (Q) => Q.caixa(0.32, 0.004, 0.23, 0, 0, 0, new T.MeshStandardMaterial({ color: 0x4c3a7a, emissive: 0x000000, transparent: true, opacity: 0.85 }), { semArred: true }));   /* vidro com os LEDs UV embaixo */
    [-0.12, 0.12].forEach((x) => P.caixa(0.03, 0.022, 0.012, x, 0.09, -0.139, K.metal(0x9ca3af, 0.4), { semArred: true }));   /* [378ª] dobradiças (a tampa aberta ficava solta) */
    P.sub(0, 0.0955, -0.135, { movel: { chave: 'tampa', tipo: 'porta', eixo: 'x', angulo: -1.2, rotulos: ['abrir a tampa', 'fechar a tampa'] } }, (Q) => {   /* [378ª] a tampa abre e fecha */ Q.caixa(0.36, 0.02, 0.27, 0, 0.01, 0.135, K.plastico(0x111111, 0.5), { semArred: true }); Q.caixa(0.32, 0.004, 0.23, 0, -0.002, 0.135, K.plastico(0x334155, 0.9), { semArred: true }); });
    P.sub(0.1, 0.05, 0.137, { parte: 'f378:lcd' }, (Q) => Q.caixa(0.08, 0.03, 0.004, 0, 0, 0, tela(K, 'uv', ['02:30', 'UV 405 nm'], '#030a1a', '#38bdf8'), { semArred: true })); P.cil(0.007, 0.007, 0.006, 0.02, 0.05, 0.138, K.plastico(0x22c55e, 0.4), { seg: 12, rx: Math.PI / 2 });
  }
  /* ── laminadora ── */
  function laminadora(P, c) {
    const { K } = c; P.caixa(0.34, 0.07, 0.12, 0, 0.035, 0, K.plastico(0xf8fafc, 0.4), { semArred: true }); P.caixa(0.25, 0.006, 0.03, 0, 0.05, 0.061, K.plastico(0x111111, 0.4), { semArred: true });
    P.caixa(0.05, 0.02, 0.004, 0.12, 0.05, 0.061, tela(K, 'lam', ['180°C'], '#120404', '#f97316'), { semArred: true }); P.caixa(0.3, 0.004, 0.08, 0, 0.012, 0.1, K.plastico(0xe5e7eb, 0.5), { semArred: true });
    [0.062, 0.038].forEach((y, i) => P.sub(0, y, 0.054, { parte: 'f378:rolo' + i }, (Q) => { Q.cil(0.0105, 0.0105, 0.25, 0, 0, 0, K.plastico(0x7c2d12, 0.6), { seg: 10, rz: Math.PI / 2 }); }));   /* [378ª] dois rolos na boca (o único rolo ficava solto dentro da caixa) */
    P.sub(0, 0.05, 0.16, { parte: 'f378:placa' }, (Q) => Q.caixa(0.12, 0.0016, 0.1, 0, 0, 0, K.plastico(0xb98a4e, 0.6), { semArred: true })).visible = false;
  }
  /* ── furadeira de PCB ── */
  function furadeira(P, c) {
    const { K } = c; P.caixa(0.2, 0.02, 0.16, 0, 0.01, 0, K.metal(0x4b5563, 0.4), { semArred: true }); P.caixa(0.14, 0.004, 0.1, 0, 0.022, 0.02, K.plastico(0x111111, 0.6), { semArred: true });
    P.cil(0.012, 0.012, 0.3, 0, 0.17, -0.06, K.metal(0xc0c4c8, 0.25), { seg: 16 });
    P.sub(0, 0, 0, { parte: 'f378:cabeca' }, (Q) => {   /* [378ª] a cabeça desce na coluna, o mandril gira e a alavanca acompanha */
      Q.caixa(0.06, 0.06, 0.08, 0, 0.22, -0.02, K.metal(0x4b5563, 0.4), { semArred: true }); Q.cil(0.018, 0.016, 0.16, 0, 0.17, 0.02, K.plastico(0x1f2937, 0.5), { seg: 16 });
      Q.sub(0, 0, 0.02, { parte: 'f378:broca' }, (M) => { M.cil(0.006, 0.004, 0.025, 0, 0.078, 0, K.metal(0x9ca3af, 0.3), { seg: 6 }); M.cil(0.0004, 0.0004, 0.02, 0, 0.056, 0, K.metal(0xd4b35a, 0.3), { seg: 6 }); });   /* broca 0,8 mm */
      Q.sub(0.03, 0.22, -0.02, { parte: 'f378:alav' }, (M) => { M.cil(0.006, 0.006, 0.02, 0.01, 0, 0, K.metal(0x4b5563, 0.4), { seg: 8, rz: Math.PI / 2 }); M.cil(0.003, 0.003, 0.09, 0.018, 0.02, 0.04, K.metal(0xc0c4c8, 0.3), { seg: 8, rx: 1.1 }); M.add(new c.T.SphereGeometry(0.01, 10, 6), K.plastico(0x111111, 0.4), 0.018, 0.042, 0.082); });
    });
    P.sub(0, 0.025, 0.02, { parte: 'f378:placa' }, (Q) => Q.caixa(0.1, 0.0016, 0.07, 0, 0, 0, K.plastico(0xb98a4e, 0.6), { semArred: true }));
  }
  /* ── guilhotina ── */
  function guilhotina(P, c) {
    const { K } = c; P.caixa(0.42, 0.03, 0.3, 0, 0.015, 0, K.metal(0x374151, 0.45), { semArred: true }); P.caixa(0.4, 0.004, 0.26, 0, 0.032, 0, K.metal(0xd1d5db, 0.3), { semArred: true });
    P.caixa(0.42, 0.06, 0.02, 0, 0.06, -0.14, K.metal(0x1f2937, 0.4), { semArred: true }); P.sub(-0.2, 0.08, -0.14, { rz: 0.35, parte: 'f378:lamina' }, (Q) => { Q.caixa(0.44, 0.012, 0.012, 0.22, 0, 0, K.metal(0xc0c4c8, 0.25), { semArred: true }); Q.cil(0.012, 0.012, 0.1, 0.48, 0, 0, K.plastico(0xdc2626, 0.5), { seg: 12, rz: Math.PI / 2 }); });
    for (let i = 0; i < 9; i++) P.caixa(0.002, 0.001, 0.24, -0.16 + i * 0.04, 0.0345, 0.01, K.plastico(0x111111, 0.6), { semArred: true });   /* régua */
  }
  /* ── solda por onda ── */
  function ondas(P, c) {
    const { K, T } = c; const L = 2.2, Wd = 1.0;
    P.caixa(L, 0.85, Wd, 0, 0.425, 0, K.pintado(0xd6d3d1), { semArred: true }); P.caixa(L - 0.1, 0.25, Wd - 0.2, 0, 1.0, 0, new T.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.25, roughness: 0.05 }), { semArred: true });
    P.caixa(L + 0.4, 0.02, 0.4, 0, 0.92, 0, K.metal(0x6b7280, 0.35), { semArred: true }); [-0.18, 0.18].forEach((z) => P.caixa(L + 0.4, 0.03, 0.02, 0, 0.94, z, K.metal(0x9ca3af, 0.3), { semArred: true }));   /* esteira (dedos) */
    P.caixa(0.5, 0.06, 0.34, 0.45, 0.86, 0, K.metal(0x9ca3af, 0.3), { semArred: true }); P.sub(0.45, 0.895, 0, { parte: 'f378:onda' }, (Q) => Q.cilDeitado(0.05, 0.3, 'z', 0, -0.03, 0, K.metal(0xd1d5db, 0.15), { seg: 12, sx: 2.6, sy: 0.7 }));   /* cuba de estanho com a onda */
    P.sub(-0.45, 0.87, 0, { parte: 'f378:brasa' }, (Q) => Q.caixa(0.7, 0.02, 0.34, 0, 0, 0, new T.MeshStandardMaterial({ color: 0x5a2a1c, emissive: 0x000000 }), { semArred: true })); [0, 1].forEach((i) => { P.sub(-1.25, 0.9555, 0, { parte: 'f378:placa' + i }, (Q) => { Q.caixa(0.24, 0.0024, 0.2, 0, 0, 0, K.plastico(0x15803d, 0.5), { semArred: true }); for (let k = 0; k < 4; k++) Q.caixa(0.04, 0.012, 0.03, -0.07 + k * 0.045, 0.007, (k % 2 ? 1 : -1) * 0.04, K.plastico(0x111111, 0.5), { semArred: true }); }).visible = false; });   /* preaquecimento */
    P.caixa(0.05, 0.4, 0.05, -0.8, 1.03, Wd / 2 - 0.03, K.metal(0x6b7280, 0.35), { semArred: true }); P.caixa(0.35, 0.25, 0.05, -0.8, 1.3, Wd / 2 + 0.02, K.plastico(0x111111, 0.4), { semArred: true });   /* [378ª] braço do monitor */ P.caixa(0.3, 0.18, 0.004, -0.8, 1.3, Wd / 2 + 0.046, tela(K, 'onda', ['ESTANHO 255°C', 'PRÉ 110°C', 'ESTEIRA 1,2 m/min'], '#06140b', '#22c55e', 256, 160), { semArred: true });
    P.caixa(0.04, 0.54, 0.04, 0.95, 1.115, Wd / 2 - 0.05, K.plastico(0x111111, 0.4), { semArred: true }); [0xef4444, 0xf59e0b, 0x22c55e].forEach((cr, i) => P.sub(0.95, 1.4 + i * 0.045, Wd / 2 - 0.05, { parte: 'f378:luz' + i }, (Q) => Q.cil(0.024, 0.024, 0.04, 0, 0, 0, K.plastico(cr, 0.3), { seg: 14 })));   /* torre de sinalização */
  }
  /* ── forno de refusão ── */
  function forno(P, c) {
    const { K, T } = c; P.caixa(0.32, 0.21, 0.37, 0, 0.105, 0, K.pintado(0xe5e7eb), { semArred: true }); 
    P.sub(0, 0.06, 0.186, { movel: { chave: 'gaveta', tipo: 'gaveta', curso: [0, 0, 0.24], rotulos: ['puxar a gaveta', 'fechar a gaveta'] } }, (Q) => { Q.sub(0, 0, 0, { parte: 'f378:brasa' }, (V) => V.caixa(0.26, 0.06, 0.004, 0, 0, 0, new T.MeshStandardMaterial({ color: 0x111111, transparent: true, opacity: 0.75 }), { semArred: true })); Q.caixa(0.22, 0.01, 0.03, 0, 0.038, 0.012, K.plastico(0x111111, 0.4), { semArred: true }); Q.caixa(0.26, 0.004, 0.25, 0, -0.024, -0.127, K.metal(0x9ca3af, 0.4), { semArred: true }); Q.caixa(0.1, 0.0016, 0.08, 0, -0.0212, -0.12, K.plastico(0x15803d, 0.5), { semArred: true }); });   /* [378ª] a gaveta puxa, com a placa em cima da grelha */
    P.sub(-0.06, 0.17, 0.186, { parte: 'f378:lcd' }, (Q) => Q.caixa(0.12, 0.06, 0.004, 0, 0, 0, tela(K, 'forno', ['PERFIL 2', '217°C  t=185s'], '#041007', '#a3e635'), { semArred: true }));
    for (let i = 0; i < 4; i++) P.caixa(0.018, 0.012, 0.006, 0.06 + i * 0.024, 0.165, 0.188, K.plastico(0x374151, 0.4), { semArred: true });
  }
  const MAQ = {
    'estacao-solda-bancada368': { rot: 'Estação de solda de bancada (ferro, suporte, esponja; ar quente)', icone: '🔥', mods: { digital: ['Estação digital 70 W (12 × 15 × 10 cm, 200–480 °C)', 0.24, 0.15, 0.17], analogica: ['Estação analógica 60 W (botão giratório)', 0.24, 0.15, 0.17], arquente: ['Estação de ar quente para retrabalho SMD (100–480 °C)', 0.26, 0.2, 0.2] }, build: estacaoSolda },
    'cuba-corrosao368': { rot: 'Cuba de corrosão de placas (percloreto de ferro)', icone: '🧪', mods: { vertical: ['Tanque vertical com aquecedor e bomba de ar (32 × 30 cm)', 0.5, 0.12, 0.34], bandeja: ['Bandeja plástica (30 × 22 cm)', 0.3, 0.22, 0.06] }, build: cuba },
    'insoladora368': { rot: 'Insoladora UV (exposição de placa fotossensível)', icone: '🟪', mods: { a4: ['Insoladora de LEDs UV A4 com temporizador (36 × 27 cm)', 0.36, 0.27, 0.1] }, build: insoladora },
    'laminadora368': { rot: 'Laminadora para transferência térmica de toner', icone: '🖨️', mods: { a4: ['Laminadora A4 com controle de temperatura (até 180 °C)', 0.34, 0.2, 0.07] }, build: laminadora },
    'furadeira-pcb368': { rot: 'Furadeira de bancada para placas (micro retífica no suporte)', icone: '🔩', mods: { mini: ['Mini furadeira de coluna (brocas 0,6–1,5 mm)', 0.2, 0.16, 0.33] }, build: furadeira },
    'guilhotina-pcb368': { rot: 'Guilhotina de placas de circuito', icone: '✂️', mods: { g400: ['Guilhotina manual 400 mm (até 2 mm de espessura)', 0.5, 0.3, 0.2] }, build: guilhotina },
    'solda-onda368': { rot: 'Máquina de solda por onda (esteira, preaquecimento, cuba de estanho)', icone: '🌊', mods: { compacta: ['Solda por onda compacta (2,2 × 1,0 m, placas até 250 mm)', 2.6, 1.0, 1.6] }, build: ondas },
    'forno-refusao368': { rot: 'Forno de refusão de bancada (SMD)', icone: '🔥', mods: { t962: ['Forno de gaveta infravermelho (área 18 × 23,5 cm)', 0.32, 0.37, 0.21] }, build: forno },
  };
  function registrar(n) {
    const CC = window.CatalogoCasa, OD = window.ObjDet; if (!CC || !CC.reg || !OD) { if (n < 200) setTimeout(() => registrar(n + 1), 250); return; } if (OD.REG['cuba-corrosao368']) return;
    Object.entries(MAQ).forEach(([tipo, d]) => CC.reg(tipo, { rotulo: d.rot, icone: d.icone, cat: 'eletronica', semEmpilhar: tipo === 'solda-onda368', modelos: Object.fromEntries(Object.entries(d.mods).map(([k, [r, w, dd, h]]) => [k, { rotulo: r, w, d: dd, h, info: 'O processo completo (trilhas, fresar ou corroer, furar, soldar, testar) fica na 🛠️ Fábrica de placas, aberta pela Bancada de eletrônica.', build: d.build }])) }));
  }
  registrar(0);
  window.MaquinasPCB368 = { MAQ };
})();
