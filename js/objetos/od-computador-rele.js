/* =====================================================================================================================
 * js/objetos/od-computador-rele.js — [234ª rodada, 12/10/2026] COMPUTADORES A RELÉ (tipo 'computador-rele', window.ODRele).
 *
 * Pedido: "O objeto deve ser um supercomponente tridimensional do catálogo composto por sub-peças modulares individuais: bobinas de Relés,
 * Fios de cobre trançados, chaves de Registradores, Leitor de Fita e Gaveta de Cartões Perfurados [...] Mude o material da bobina do relé
 * ativo para um estado emissivo e execute uma micro-animação [...] simulando o contato físico da palheta de metal colando [...] som estalado
 * característico e mecânico de relés batendo ('clique-claque'), cujo ritmo acelera ou desacelera proporcionalmente à frequência [...] Ao
 * inserir a fita perfurada no leitor 3D, mova a fita linearmente [...] lâmpadas de filamento do painel." Pesquisa: seção 47.
 *
 * MODELOS (todos funcionais — o emulador é js/core/RelayComputerEngine.js; o painel do operador é js/os-simulators/system-relay-pc):
 *   zuse_z3        Zuse Z3 (Berlim, 1941) — réplica: 3 bastidores de relés expostos (memória e unidade aritmética), mesa do operador com
 *                  teclado decimal, fileira de lâmpadas e leitor de filme perfurado. Emulado com palavra de 22 bits e 64 palavras.
 *   harvard_mark1  Harvard Mark I / IBM ASCC (1944) — gabinete de 16 m × 2,4 m em aço e vidro: painéis de chaves de constantes, contadores de
 *                  rodas decimais, relés, unidade de multiplicação, 4 leitores de fita de 24 canais, eixo de transmissão de 15 m girando
 *                  (o "relógio" mecânico) e duas máquinas de escrever. Emulado com 24 bits e 64 palavras.
 *   bell_model_v   Bell Labs Model V (1946) — duas fileiras de bastidores cinza frente a frente, mesa de fitas e teleimpressor. 16 bits, 32 palavras.
 *   facom_128      Fujitsu FACOM 128 (1956/1959) — fileira de bastidores com portas de vidro, console com lâmpadas, chaves e máquina de
 *                  escrever, leitor de fita de papel. 20 bits, 32 palavras.
 *   didatico       computador a relé didático de bancada (como os construídos por entusiastas, ~400 relés): armário de madeira com vidro,
 *                  3 painéis de relés, mesa com lâmpadas, chaves, leitor de fita e gaveta de cartões. 8 bits, 16 palavras.
 * SUB-PEÇAS: bobinas, núcleos/culatras, palhetas (armaduras) e "brilho" de cada relé são InstancedMesh (milhares sem custo de chamadas de
 * desenho); cada posição de relé está ligada a um relé lógico do emulador (memória nos bastidores de memória, registradores na unidade
 * aritmética). Lâmpadas de filamento (A, B, saída, PC, IR, flags e fases), chaves dos registradores, leitor com a fita (textura com os
 * furos do programa, anda uma linha por instrução e corre nos saltos), gaveta de cartões (abre com E) e chicotes de fios trançados.
 * DESEMPENHO: longe da máquina (> 30 m) o relógio hiberna e os relés instanciados saem da GPU (dispose); voltam ao chegar perto.
 * PERSISTÊNCIA: fonte, fita, memória, registradores, chaves, clock e cartões em obj.rele (vai para os blocos do mapa no IndexedDB).
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const AM = () => window.UnifiedAudioManager || window.AudioManager;
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const RCE = () => window.RelayComputerEngine;

  /* rotação de um ponto (Euler XYZ do three: aplica Ry e depois Rx) */
  function tf(p, o) { let [x, y, z] = p; if (o.ry) { const c = Math.cos(o.ry), s = Math.sin(o.ry), nx = x * c + z * s, nz = -x * s + z * c; x = nx; z = nz; } if (o.rx) { const c = Math.cos(o.rx), s = Math.sin(o.rx), ny = y * c - z * s, nz = y * s + z * c; y = ny; z = nz; } return [o.x + x, o.y + y, o.z + z]; }

  /* ═════════════════════════════ sub-peças ═════════════════════════════ */
  /** Bastidor de relés: estrutura, painel de montagem e posições de relés (cols × rows). o = { x, z, ry }, rede = cor da estrutura. */
  function bastidor(P, c, o, w, h, d, cor, opc) {
    opc = opc || {}; const K = c.K, est = K.pintado(cor), pl = K.pintado(opc.painel || 0x2b2b2b), ox = { x: o.x, y: 0, z: o.z, ry: o.ry || 0 };
    P.sub(o.x, 0, o.z, { ry: o.ry || 0 }, (Q) => {
      [-1, 1].forEach((s) => Q.caixa(0.05, h, d, s * (w / 2 - 0.025), h / 2, 0, est)); Q.caixa(w, 0.05, d, 0, h - 0.025, 0, est); Q.caixa(w, 0.1, d, 0, 0.05, 0, est); Q.caixa(w - 0.1, h - 0.15, 0.02, 0, h / 2 + 0.025, -d / 2 + 0.06, pl);
      { const ps = opc.passo || 0.05, nr = Math.max(1, Math.floor((h - 0.35) / (ps * 1.5))); for (let k = 0; k < nr; k++) Q.caixa(w - 0.1, 0.006, 0.01, 0, 0.2 + k * ps * 1.5 - 0.02, -d / 2 + 0.0748, K.plastico(0x9ca3af, 0.4)); }   /* um trilho por fila */
      if (opc.vidro) { Q.caixa(w - 0.04, h - 0.1, 0.01, 0, h / 2, d / 2, K.vidro(0xcfe8f5, 0.18)); Q.caixa(0.03, 0.15, 0.03, w / 2 - 0.1, h / 2, d / 2 + 0.02, K.cromo()); }
      if (opc.placa) Q.add(new Q.T.PlaneGeometry(w * 0.5, 0.07), placa(K, opc.placa), 0, h - 0.11, d / 2 + 0.012);
      /* chicote de fios trançados (pares de cobre) descendo pela lateral */
      for (let k = 0; k < 3; k++) { const pts = []; for (let i = 0; i <= 24; i++) { const t = i / 24, a = t * 18 * Math.PI; pts.push([-w / 2 + 0.08 + k * 0.025 + Math.cos(a) * 0.006, h - 0.12 - t * (h - 0.3), -d / 2 + 0.1 + Math.sin(a) * 0.006]); } Q.tubo(pts, 0.004, K.metal(k === 1 ? 0xb87333 : 0xc2410c, 0.3), { cabo: 1, curvo: true, seg: 5 }); }
    });
    const passo = opc.passo || 0.05, cols = Math.max(1, Math.floor((w - 0.16) / passo)), rows = Math.max(1, Math.floor((h - 0.35) / (passo * 1.5))), z0 = -d / 2 + 0.0676;   /* [377ª] encostados na chapa (ficavam 3 cm à frente dela, soltos) */
    for (let r = 0; r < rows; r++) for (let k = 0; k < cols; k++) c.slots.push({ p: tf([-w / 2 + 0.11 + k * passo, 0.2 + r * passo * 1.5, z0], ox), ry: o.ry || 0 });
  }
  function placa(K, txt, cor) { return K.textura('computadorRele:' + txt, (g, w, h) => { g.fillStyle = cor || '#1f2937'; g.fillRect(0, 0, w, h); g.fillStyle = '#e5e7eb'; g.font = 'bold ' + (h * 0.55) + 'px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2); }, 512, 64); }
  /** Painel do operador inclinado: lâmpadas (por grupo), chaves dos registradores e área de projeção do painel HTML ('consola'). */
  function painelOperador(P, c, o, w, h, incl, cor, bits, mesaY) {
    if (mesaY != null) window.ReleDidatico377.apoioPainel(P, c, o, w, h, incl, mesaY, cor);   /* [377ª] o corpo que segura o painel na mesa (o painel ficava solto acima dela) */
    const K = c.K, ox = { x: o.x, y: o.y, z: o.z, rx: -incl }, gr = ['SEQ', 'IR', 'PC', 'A', 'B', 'SAIDA', 'Z', 'C'], nB = (g) => ({ SEQ: 5, IR: 10, PC: 6, Z: 1, C: 1 }[g] || bits);
    P.sub(o.x, o.y, o.z, { rx: -incl }, (Q) => {
      Q.caixa(w, h, 0.04, 0, 0, -0.02, K.pintado(cor)); Q.caixa(w + 0.04, 0.03, 0.06, 0, h / 2, -0.01, K.metal(0x9ca3af)); Q.caixa(w + 0.04, 0.03, 0.06, 0, -h / 2, -0.01, K.metal(0x9ca3af));
      const xl = -w / 2 + 0.07, dx = Math.min(0.03, (w * 0.55) / Math.max(bits, 10)); gr.forEach((g, r) => { const y = h / 2 - 0.06 - r * (h * 0.62) / gr.length; for (let i = 0; i < nB(g); i++) Q.cil(0.011, 0.011, 0.012, xl + i * dx, y, 0.006, K.metal(0x52525b), { rx: Math.PI / 2, seg: 10 }); });
      for (let i = 0; i < bits; i++) Q.caixa(0.018, 0.03, 0.01, xl + i * dx, -h / 2 + 0.09, 0.005, K.pintado(0x111827));   /* espelhos das chaves */
      Q.sub(w * 0.22, -0.02, 0.004, { parte: 'consola' }, (S) => S.add(new S.T.PlaneGeometry(w * 0.5, h * 0.82), K.tela(0x0b1220), 0, 0, 0));
    });
    const xl = -w / 2 + 0.07, dx = Math.min(0.03, (w * 0.55) / Math.max(bits, 10));
    gr.forEach((g, r) => { const y = h / 2 - 0.06 - r * (h * 0.62) / gr.length; for (let i = 0; i < nB(g); i++) c.lampadas.push({ p: tf([xl + i * dx, y, 0.014], ox), g, i, rx: -incl }); });
    for (let i = 0; i < bits; i++) c.chaves.push({ p: tf([xl + i * dx, -h / 2 + 0.09, 0.012], ox), i, rx: -incl });
    c.consola = { w: w * 0.5, h: h * 0.82 };
  }
  /** Leitor de fita: carcaça, roletes e a fita (malha com textura dos furos, rolagem pela linha do PC) + carretéis. */
  function leitorFita(P, c, o, larg) { window.ReleDidatico377.leitor(P, c, o, larg || 0.1); }   /* [377ª] carretéis em braços presos à carcaça e a fita passando por eles (antes ficavam soltos no ar) */
  function gaveta(P, c, o, w, d, topo) { window.ReleDidatico377.gaveta(P, c, o, w, d, 0.16, topo); }   /* [377ª] gaveta oca, que corre dentro da caixa presa ao tampo (era um bloco maciço dentro de outro) */
  /* [235ª] Pedido (limitação da 234ª): "Mark I com o eixo real de ~15 m (50 pés) e o motor elétrico de 5 hp como 'relógio' mecânico".
     No ASCC/Mark I (1944) um eixo de transmissão de 50 pés (15,24 m) corria ao longo da base, movido por um motor elétrico de 5 hp; todas as
     unidades (contadores, relés, leitores de fita) tiravam o movimento e o SINCRONISMO dele — uma volta do eixo = um ciclo da máquina.
     Aqui: eixo Ø 7 cm com mancais (a cada 1 m), luvas de acoplamento (a cada ~3 m) e um came/engrenagem por unidade; na ponta esquerda, o
     motor (carcaça aletada, tampas, pés, caixa de ligação e plaqueta "5 HP"), polia e correia até a polia grande do eixo. No 3D, o rotor do
     motor e o eixo giram (relação de polias 1:3,5) e cada volta do eixo dá um pulso de relógio — com inércia na partida e na parada. */
  function eixoMark1(P, c) {
    const K = c.K, L = 15.24, y = 0.22, z = -0.2, aco = K.cromo(), ferro = K.metal(0x5b6470), verde = K.pintado(0x3f5e4a), preto = K.pintado(0x1c1c1e);
    for (let k = 0; k <= 15; k++) { const x = -L / 2 + 0.12 + k * ((L - 0.24) / 15); P.caixa(0.12, 0.16, 0.2, x, y - 0.1, z, ferro); P.caixa(0.16, 0.04, 0.26, x, 0.02, z, ferro); }   /* mancais (pillow blocks) com base */
    P.sub(-L / 2 - 0.25, y, z, { parte: 'eixo' }, (Q) => {
      Q.cilDeitado(0.035, L, 'x', L / 2 + 0.25, 0, 0, aco, { seg: 16 });
      for (let k = 1; k < 5; k++) Q.cilDeitado(0.06, 0.12, 'x', 0.25 + k * L / 5, 0, 0, ferro, { seg: 16 });                       /* luvas de acoplamento */
      for (let k = 0; k < 15; k++) { const x = 0.25 + 0.6 + k * ((L - 1.2) / 14); Q.cilDeitado(0.1, 0.03, 'x', x, 0, 0, K.metal(0x6b7280), { seg: 18 }); Q.caixa(0.032, 0.03, 0.05, x, 0.1, 0, ferro); }   /* cames das unidades (o ressalto mostra o giro) */
      Q.cilDeitado(0.035, 0.56, 'x', -0.03, 0, 0, aco, { seg: 16 });                                                              /* ponta do eixo até a polia */
      Q.cilDeitado(0.21, 0.07, 'x', -0.23, 0, 0, ferro, { seg: 28 }); Q.caixa(0.075, 0.42, 0.03, -0.23, 0, 0, K.metal(0x4b5563));   /* polia grande + raio (alinhada à polia do motor) */
    });
    /* motor elétrico de 5 hp (≈ 3,7 kW), ao lado da ponta do eixo */
    const mx = -L / 2 - 0.25, mz = 0.25, my = 0.24, Rm = 0.16, Lm = 0.42;
    P.cilDeitado(Rm, Lm, 'x', mx + 0.08, my, mz, verde, { seg: 24 });
    for (let k = 0; k < 9; k++) P.cilDeitado(Rm + 0.012, 0.008, 'x', mx + 0.08 - Lm / 2 + 0.05 + k * 0.04, my, mz, verde, { seg: 24 });   /* aletas de refrigeração */
    [-1, 1].forEach((sg) => P.cilDeitado(Rm * 0.92, 0.05, 'x', mx + 0.08 + sg * (Lm / 2 + 0.02), my, mz, K.pintado(0x35503f), { seg: 24 }));   /* tampas */
    P.caixa(0.36, 0.05, 0.34, mx + 0.08, 0.025, mz, ferro); [-1, 1].forEach((sg) => P.caixa(0.05, my - Rm + 0.03, 0.3, mx + 0.08 + sg * 0.13, (my - Rm + 0.03) / 2 + 0.03, mz, verde));   /* pés */
    P.caixa(0.12, 0.09, 0.1, mx + 0.1, my + Rm + 0.03, mz, verde);   /* caixa de ligação */
    P.caixa(0.11, 0.06, 0.002, mx + 0.08, my, mz + Rm + 0.013, K.textura('mark1-motor', (g, w, h) => { g.fillStyle = '#d6d3c8'; g.fillRect(0, 0, w, h); g.fillStyle = '#1f2937'; g.font = 'bold ' + (h * 0.3) + 'px sans-serif'; g.textAlign = 'center'; g.fillText('5 HP', w / 2, h * 0.38); g.font = (h * 0.2) + 'px sans-serif'; g.fillText('1725 RPM · 220 V', w / 2, h * 0.7); g.fillText('3 FASES · 60 Hz', w / 2, h * 0.92); }, 128, 72));
    P.sub(mx + 0.08 - Lm / 2 - 0.08, my, mz, { parte: 'motorRotor' }, (Q) => { Q.cilDeitado(0.02, 0.1, 'x', 0.02, 0, 0, aco); Q.cilDeitado(0.06, 0.06, 'x', -0.02, 0, 0, ferro, { seg: 20 }); Q.caixa(0.065, 0.11, 0.02, -0.02, 0, 0, K.metal(0x4b5563)); });   /* polia do motor */
    /* correia (dois ramos retos entre a polia do motor e a polia grande) */
    const px = -L / 2 - 0.25 - 0.23, ax = px;   /* polias no mesmo plano */
    [[0.06, 0.21], [-0.06, -0.21]].forEach(([r1, r2]) => {   /* cada ramo vai do alto (ou da base) da polia do motor ao da polia grande */
      const z1 = mz, y1 = my + r1, z2 = z, y2 = y + r2, dz = z1 - z2, dy = y1 - y2, len = Math.hypot(dz, dy);
      P.caixa(0.05, 0.012, len, (px + ax) / 2, (y1 + y2) / 2, (z1 + z2) / 2, preto, { rx: -Math.atan2(dy, dz) });
    });
  }
  function mesa(P, c, x, z, w, d, h, cor) { const K = c.K, m = K.pintado(cor); P.caixa(w, 0.04, d, x, h - 0.02, z, m); [-1, 1].forEach((s) => P.caixa(0.04, h - 0.04, d - 0.06, x + s * (w / 2 - 0.03), (h - 0.04) / 2, z, m)); P.caixa(w - 0.08, 0.5, 0.02, x, h - 0.3, z - d / 2 + 0.03, m); }
  function maquinaEscrever(P, K, x, y, z) { P.caixa(0.42, 0.12, 0.34, x, y + 0.06, z, K.pintado(0x1f2937), { r: 0.02 }); P.cilDeitado(0.03, 0.46, 'x', x, y + 0.16, z - 0.1, K.borracha(0x111111)); P.caixa(0.3, 0.2, 0.002, x, y + 0.24, z - 0.12, K.papel()); for (let r = 0; r < 4; r++) for (let k = 0; k < 10; k++) P.cil(0.009, 0.009, 0.024 - r * 0.004, x - 0.14 + k * 0.031, y + 0.119 + (0.024 - r * 0.004) / 2, z + 0.06 + r * 0.03, K.pintado(0xe5e7eb), { seg: 8 }); }

  /* ═════════════════════════════ modelos ═════════════════════════════ */
  const DEF = {
    didatico: { rot: 'Computador a relé didático de bancada (~650 relés)', w: 2.5, d: 1.5, h: 1.95, bits: 16, palavras: 30, build(P, c) { window.ReleDidatico377.construir(P, c); } },   /* [377ª] refeito em rele-didatico-377.js: "não deixe peças voando. A gaveta deve funcionar de verdade, o computador deve funcionar de verdade" */
    zuse_z3: { rot: 'Zuse Z3 (1941) — réplica funcional (2.600 relés no original)', w: 4.4, d: 2.8, h: 2.05, bits: 22, palavras: 64, build(P, c) {
      const K = c.K; [-1.3, 0, 1.3].forEach((x, i) => bastidor(P, c, { x, z: -0.95 }, 1.15, 1.95, 0.55, 0x3f4a3f, { painel: 0x23291f, placa: ['MEMÓRIA I', 'MEMÓRIA II', 'UNIDADE ARITMÉTICA'][i] }));
      mesa(P, c, 0.2, 0.75, 1.8, 0.85, 0.78, 0x2f3a2f); painelOperador(P, c, { x: 0.2, y: 1.02, z: 0.62 }, 1.6, 0.42, 0.6, 0x1c2317, 22, 0.78);
      for (let r = 0; r < 4; r++) for (let k = 0; k < 5; k++) P.caixa(0.05, 0.02, 0.05, -0.5 + k * 0.07, 0.789, 0.86 + r * 0.07, K.pintado(0xe7e5e4));   /* teclado decimal */
      leitorFita(P, c, { x: -1.35, y: 0.78, z: 0.75 }, 0.035); mesa(P, c, -1.35, 0.75, 0.9, 0.6, 0.78, 0x2f3a2f); gaveta(P, c, { x: 0.8, y: 0.64, z: 0.86 }, 0.45, 0.6, 0.74);
    } },
    harvard_mark1: { rot: 'Harvard Mark I / IBM ASCC (1944) — 16 m, 3.500 relés no original', w: 16.6, d: 2.6, h: 2.5, bits: 24, palavras: 64, build(P, c) {
      const K = c.K, aco = K.pintado(0x9aa3ad), preto = K.pintado(0x1c1c1e), L = 16;
      P.caixa(L, 0.12, 0.7, 0, 0.06, -0.6, preto); P.caixa(L, 0.12, 0.7, 0, 2.39, -0.6, aco); P.caixa(L, 2.3, 0.04, 0, 1.2, -0.93, preto);
      for (let k = 0; k <= 16; k++) P.caixa(0.06, 2.3, 0.7, -L / 2 + k, 1.2, -0.6, aco); for (let k = 0; k < 16; k++) P.caixa(0.92, 2.1, 0.01, -L / 2 + 0.5 + k, 1.2, -0.25, K.vidro(0xd8eef8, 0.14));
      for (let s = 0; s < 3; s++) for (let r = 0; r < 24; r++) for (let k = 0; k < 20; k++) P.cil(0.012, 0.012, 0.02, -7.8 + s * 0.85 + k * 0.04, 0.35 + r * 0.075, -0.82, K.pintado(0x111111), { rx: Math.PI / 2, seg: 8 });   /* chaves de constantes */
      c.rodas = []; for (let w = 0; w < 64; w++) { const x = -5.3 + (w % 16) * 0.38, y0 = 0.4 + Math.floor(w / 16) * 0.48; for (let dgt = 0; dgt < 6; dgt++) c.rodas.push({ p: [x + dgt * 0.05, y0, -0.82], w, dgt }); P.caixa(0.34, 0.12, 0.05, x + 0.13, y0, -0.88, K.metal(0x52525b)); }
      [1.4, 2.6, 3.8].forEach((x, i) => bastidor(P, c, { x, z: -0.62 }, 1.15, 2.2, 0.55, 0x8a9199, { painel: 0x26262a, passo: 0.042, placa: i === 1 ? 'RELÉS' : null }));
      P.caixa(1.8, 1.6, 0.4, 5.6, 1.0, -0.7, K.pintado(0x4b5563)); for (let k = 0; k < 4; k++) { P.caixa(0.94, 0.02, 0.62, 7.5, 0.59 + k * 0.42, -0.6, aco); leitorFita(P, c, { x: 7.5, y: 0.6 + k * 0.42, z: -0.55 }, 0.12); }   /* [377ª] cada leitor na sua prateleira */
      mesa(P, c, 7.4, 0.6, 1.2, 0.7, 0.75, 0x4b5563); maquinaEscrever(P, K, 7.1, 0.75, 0.6); maquinaEscrever(P, K, 7.7, 0.75, 0.6); painelOperador(P, c, { x: -6.6, y: 1.25, z: -0.206 }, 1.4, 0.5, 0.0, 0x1c1c1e, 24);
      eixoMark1(P, c); gaveta(P, c, { x: 7.4, y: 0.61, z: 0.62 }, 0.45, 0.55, 0.71);   /* [235ª] eixo de 15,24 m + motor de 5 hp (relógio mecânico) */
    } },
    bell_model_v: { rot: 'Bell Labs Model V (1946) — ~9.000 relés no original', w: 9.4, d: 5.2, h: 2.25, bits: 16, palavras: 32, build(P, c) {
      const K = c.K; for (let k = 0; k < 6; k++) { bastidor(P, c, { x: -3.75 + k * 1.3, z: -1.95 }, 1.2, 2.15, 0.5, 0x6b7280, { passo: 0.06, placa: k === 0 ? 'PROBLEM TAPE' : null }); bastidor(P, c, { x: -3.75 + k * 1.3, z: 1.95, ry: Math.PI }, 1.2, 2.15, 0.5, 0x6b7280, { passo: 0.06 }); }
      mesa(P, c, 4.0, 0, 1.0, 1.4, 0.8, 0x52525b); leitorFita(P, c, { x: 4.0, y: 0.8, z: -0.35 }, 0.12); maquinaEscrever(P, K, 4.0, 0.8, 0.35); painelOperador(P, c, { x: 4.0, y: 1.1, z: 0.0, }, 0.9, 0.36, 0.5, 0x1f2937, 16, 0.8); gaveta(P, c, { x: 4.0, y: 0.66, z: 0.44 }, 0.4, 0.45, 0.76);
    } },
    facom_128: { rot: 'Fujitsu FACOM 128 (1956/1959) — computador a relé que ainda funciona', w: 7.4, d: 3.2, h: 2.15, bits: 20, palavras: 32, build(P, c) {
      const K = c.K; for (let k = 0; k < 6; k++) bastidor(P, c, { x: -3.0 + k * 1.2, z: -1.1 }, 1.1, 2.05, 0.6, 0x8aa0b0, { vidro: true, passo: 0.055, placa: k === 2 ? 'FACOM 128' : null });
      mesa(P, c, 0, 0.9, 2.6, 0.9, 0.78, 0x8aa0b0); painelOperador(P, c, { x: -0.4, y: 1.04, z: 1.1 }, 1.5, 0.42, 0.55, 0x334155, 20, 0.78); leitorFita(P, c, { x: 0.9, y: 0.78, z: 0.85 }, 0.1); maquinaEscrever(P, K, 0.95, 0.78, 1.2); gaveta(P, c, { x: -1.0, y: 0.64, z: 1.0 }, 0.45, 0.6, 0.74);
    } },
  };

  /* ═════════════════════════════ runtime ═════════════════════════════ */
  const RT = new Map();
  function estadoSalvo(o) { return (o && o.rele) || null; }
  function criarRuntime(g0, c, mid) {
    const d = DEF[mid], E = RCE(); if (!E) return null; const ant = RT.get(c.obj.id);
    const maq = ant && ant.maq && ant.mid === mid ? ant.maq : new E.RelayComputer({ bits: d.bits, palavras: d.palavras, nome: d.rot });
    if (!ant || ant.maq !== maq) { const e = estadoSalvo(c.obj); if (e) maq.importar(e); else maq.carregarFonte(E.EXEMPLOS.soma.fonte); if (e && e.fonte && !(e.fita && e.fita.length)) maq.carregarFonte(e.fonte); }
    const R = { id: c.obj.id, obj: c.obj, mid, g: g0, T: c.T, eng: c.engine, maq, slots: c.slots, lampadas: c.lampadas, chaves: c.chaves, rodas: c.rodas || [], leitor: c.leitor, consolaDim: c.consola, inst: null, alvo: new Float32Array(c.slots.length), ang: new Float32Array(c.slots.length), brilho: new Float32Array(c.slots.length), animando: new Set(), luz: new Float32Array(c.lampadas.length), fitaPos: maq.PC, fitaEntra: 0, hib: true, cartoes: (c.obj.rele && c.obj.rele.cartoes) || [], gravar: c.gravar || null, did: ant && ant.mid === mid ? ant.did : null, carr: [] };
    if (ant && ant.desliga) ant.desliga(); if (ant) liberarGPU(ant);
    R.desliga = maq.on((ev) => eventoMaq(R, ev));
    g0.traverse((x) => { const p = x.userData && x.userData.parte; if (p === 'consola') R.consola = x; else if (p === 'eixo') R.eixo = x; else if (p === 'motorRotor') R.rotor = x; else if (/^carretel:/.test(p || '')) R.carr.push(x); });
    R.omega = ant && ant.omega || 0; R.angEixo = ant && ant.angEixo || 0;   /* [235ª] relógio mecânico do Mark I: velocidade do eixo (voltas/s) e ângulo */
    /* mapeamento posição → relé lógico: registradores primeiro (unidade aritmética), memória nos demais bastidores */
    const n = maq.total, S = c.slots.length; R.mapa = new Int32Array(S); for (let k = 0; k < S; k++) R.mapa[k] = k % n;   /* ordem dos grupos = ordem nos bastidores (registradores, depois a memória); sobrando posição, repete */
    R.porRele = new Map(); for (let k = 0; k < S; k++) { const j = R.mapa[k]; if (!R.porRele.has(j)) R.porRele.set(j, []); R.porRele.get(j).push(k); }
    RT.set(R.id, R); return R;
  }
  function eventoMaq(R, ev) {
    if (ev.tipo === 'pulso') { const m = R.maq.rele; ev.mudou.forEach((j) => { (R.porRele.get(j) || []).forEach((k) => { R.alvo[k] = m[j]; R.brilho[k] = 1; R.animando.add(k); }); }); somPulso(R, ev.mudou.length); R.pulsoT = performance.now(); R.ultimaAcao = ev.acao; if (R.did) ReleDidatico377.evento(R, ev); if (!R.maq.isRunning || !R._ts) salvar(R); }
    else if (ev.tipo === 'fita') { if (R.leitor && R.leitor.pts) R.fitaPos = -9; else R.fitaEntra = 1; desenharFita(R); salvar(R); }
    else if (ev.tipo === 'chaves') salvar(R);
    if (window.RelayPCUI && RelayPCUI.atual && RelayPCUI.atual.R === R) RelayPCUI.pintar();
  }
  function salvar(R) { clearTimeout(R._ts); R._ts = setTimeout(() => { R._ts = 0; const e = Object.assign(R.maq.exportar(), { cartoes: R.cartoes }); if (R.did) e.did = { lig: R.did.lig, x: R.did.x, op: R.did.op, ent: R.did.ent, res: R.did.res, prog: R.did.prog, vel: R.did.vel, papel: R.did.papel.slice(-40), cartao: R.did.cartao || null, msg: R.did.rodando ? '' : R.did.msg }; if (R.gravar) R.gravar(e); else if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(R.id, { rele: e }); }, 600); }

  /* GPU: relés instanciados (bobina, culatra, palheta, brilho), lâmpadas, chaves, rodas e fita — montados só perto (hibernação) */
  function montarGPU(R) {
    if (R.inst || !R.slots.length) return; const T = R.T, g = new T.Group(); g.name = 'computadorRele:gpu'; R.g.add(g); const S = R.slots.length, m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s1 = new T.Vector3(1, 1, 1);
    const gBob = new T.CylinderGeometry(0.013, 0.013, 0.04, 10); gBob.rotateX(Math.PI / 2); gBob.translate(0, 0, 0.03);
    const gCul = new T.BoxGeometry(0.03, 0.008, 0.055); gCul.translate(0, 0.016, 0.03);
    const gPal = new T.BoxGeometry(0.028, 0.032, 0.004); gPal.translate(0, -0.016, 0); const gBri = new T.BoxGeometry(0.01, 0.01, 0.004);
    const mk = (geo, mat, nome) => { const im = new T.InstancedMesh(geo, mat, S); im.name = nome; g.add(im); return im; };
    const bob = mk(gBob, new T.MeshStandardMaterial({ color: 0xb45309, roughness: 0.5, metalness: 0.3 }), 'computadorRele:bobinas'), cul = mk(gCul, new T.MeshStandardMaterial({ color: 0x6b7280, metalness: 0.7, roughness: 0.4 }), 'computadorRele:culatras');
    const pal = mk(gPal, new T.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.85, roughness: 0.25 }), 'computadorRele:palhetas'), bri = mk(gBri, new T.MeshBasicMaterial({ color: 0xffffff }), 'computadorRele:brilho');
    R.slots.forEach((sl, k) => { e.set(0, sl.ry, 0); q.setFromEuler(e); v.set(sl.p[0], sl.p[1], sl.p[2]); m4.compose(v, q, s1); bob.setMatrixAt(k, m4); cul.setMatrixAt(k, m4); });
    R.inst = { g, bob, cul, pal, bri, m4, q, e, v, s1 };
    for (let k = 0; k < S; k++) { const j = R.mapa[k]; R.alvo[k] = R.ang[k] = R.maq.rele[j]; R.brilho[k] = 0; poseRele(R, k); }
    pal.instanceMatrix.needsUpdate = bri.instanceMatrix.needsUpdate = true; if (bri.instanceColor) bri.instanceColor.needsUpdate = true;
    /* lâmpadas de filamento e chaves */
    if (R.lampadas.length) { const lm = new T.InstancedMesh(new T.SphereGeometry(0.009, 8, 6), new T.MeshBasicMaterial({ color: 0xffffff }), R.lampadas.length); lm.name = 'computadorRele:lampadas'; R.lampadas.forEach((l, i) => { m4.makeTranslation(l.p[0], l.p[1], l.p[2]); lm.setMatrixAt(i, m4); lm.setColorAt(i, new T.Color(0x2a1a0a)); }); g.add(lm); R.inst.lamp = lm; }
    if (R.chaves.length) { const gC = new T.BoxGeometry(0.006, 0.026, 0.006); gC.translate(0, 0.012, 0); const ch = new T.InstancedMesh(gC, new T.MeshStandardMaterial({ color: 0xe5e7eb, metalness: 0.8, roughness: 0.3 }), R.chaves.length); ch.name = 'computadorRele:chaves'; g.add(ch); R.inst.ch = ch; poseChaves(R); }
    if (R.rodas.length) { const gR = new T.CylinderGeometry(0.022, 0.022, 0.03, 10); gR.rotateZ(Math.PI / 2); const rd = new T.InstancedMesh(gR, new T.MeshStandardMaterial({ color: 0xe7e5e4, roughness: 0.6, map: texDigitos(T) }), R.rodas.length); rd.name = 'computadorRele:rodas'; g.add(rd); R.inst.rd = rd; poseRodas(R); }
    if (R.leitor) montarFita(R);
    R.hib = false;
  }
  function liberarGPU(R) { if (!R.inst) return; const g = R.inst.g; g.parent && g.parent.remove(g); g.traverse((x) => { if (x.geometry) x.geometry.dispose(); if (x.material) { if (x.material.map && !(x.material.map.userData && x.material.map.userData.odCompartilhado)) x.material.map.dispose(); x.material.dispose(); } }); if (R.fita && R.fita.tx) R.fita.tx.dispose(); R.fita = null; R.inst = null; R.hib = true; }
  function poseRele(R, k) {
    const I = R.inst, sl = R.slots[k], a = R.ang[k]; I.e.set(-0.22 * a, sl.ry, 0, 'YXZ'); I.q.setFromEuler(I.e); const fz = 0.062 - 0.006 * a; I.v.set(sl.p[0] + Math.sin(sl.ry) * fz, sl.p[1] + 0.016, sl.p[2] + Math.cos(sl.ry) * fz); I.m4.compose(I.v, I.q, I.s1); I.pal.setMatrixAt(k, I.m4);
    I.e.set(0, sl.ry, 0, 'XYZ'); I.q.setFromEuler(I.e); const fb = 0.052; I.v.set(sl.p[0] + Math.sin(sl.ry) * fb, sl.p[1], sl.p[2] + Math.cos(sl.ry) * fb); I.m4.compose(I.v, I.q, I.s1); I.bri.setMatrixAt(k, I.m4);
    const ligado = R.alvo[k], b = R.brilho[k], col = R._cor || (R._cor = new R.T.Color()); col.setRGB(0.12 + 0.88 * Math.max(ligado * 0.75, b), 0.05 + 0.5 * Math.max(ligado * 0.55, b * 0.8), 0.02 + 0.15 * b); I.bri.setColorAt(k, col);
  }
  function poseChaves(R) { const I = R.inst; if (!I || !I.ch) return; const ch = R.maq.chaves; R.chaves.forEach((s, i) => { const on = (ch >> i) & 1; I.e.set(s.rx + (on ? -0.5 : 0.5), 0, 0); I.q.setFromEuler(I.e); I.v.set(s.p[0], s.p[1], s.p[2]); I.m4.compose(I.v, I.q, I.s1); I.ch.setMatrixAt(i, I.m4); }); I.ch.instanceMatrix.needsUpdate = true; R._chaves = ch; }
  function texDigitos(T) { const cv = document.createElement('canvas'); cv.width = 64; cv.height = 256; const g = cv.getContext('2d'); g.fillStyle = '#f5f5f4'; g.fillRect(0, 0, 64, 256); g.fillStyle = '#111'; g.font = 'bold 22px monospace'; g.textAlign = 'center'; for (let i = 0; i < 10; i++) g.fillText(String(i), 32, 22 + i * 25.6); const t = new T.CanvasTexture(cv); t.wrapS = t.wrapT = T.RepeatWrapping; return t; }
  function poseRodas(R) { const I = R.inst; if (!I || !I.rd) return; const mem = []; for (let a = 0; a < R.maq.palavras; a++) mem.push(R.maq.mem(a)); R.rodas.forEach((r, i) => { const val = mem[r.w % mem.length] || 0, dig = Math.floor(val / Math.pow(10, 5 - r.dgt)) % 10; I.e.set(dig * TAU / 10, 0, 0); I.q.setFromEuler(I.e); I.v.set(r.p[0], r.p[1], r.p[2]); I.m4.compose(I.v, I.q, I.s1); I.rd.setMatrixAt(i, I.m4); }); I.rd.instanceMatrix.needsUpdate = true; }

  /* fita perfurada: textura com uma linha por instrução (11 posições + furo de arraste), rola até a linha do PC */
  function montarFita(R) {
    const T = R.T, L = R.leitor, cv = document.createElement('canvas'); cv.width = 128; cv.height = 1024; const tx = new T.CanvasTexture(cv); tx.wrapT = T.RepeatWrapping; tx.repeat.set(1, 1 / (64 * 0.014));   /* 14 mm por linha */ if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace;
    const mat = new T.MeshStandardMaterial({ map: tx, roughness: 0.8, side: T.DoubleSide, transparent: true, alphaTest: 0.5 }), comp = 0.9, m = new T.Mesh(ReleDidatico377.geoFita(T, L), mat);
    const gr = new T.Group(); gr.position.set(L.o.x, L.o.y, L.o.z); gr.rotation.y = L.o.ry || 0; gr.add(m); R.inst.g.add(gr); R.fita = { cv, tx, m, gr, comp }; desenharFita(R);
  }
  function desenharFita(R) {
    if (!R.fita) return; const g = R.fita.cv.getContext('2d'), W = 128, H = 1024, linhas = 64, h = H / linhas, E = RCE(); g.clearRect(0, 0, W, H);
    g.fillStyle = '#f2e6b8'; g.fillRect(8, 0, W - 16, H);
    for (let r = 0; r < linhas; r++) { const c = r < R.maq.fita.length ? E.linhaFita(R.maq.fita[r]) : 0, y = H - (r + 0.5) * h; g.fillStyle = '#000'; g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(W / 2, y, 2.2, 0, TAU); g.fill(); for (let b = 0; b < 11; b++) if ((c >> b) & 1) { const x = 14 + b * ((W - 28) / 11) + (b >= 5 ? 6 : 0); g.beginPath(); g.arc(x, y, 3.6, 0, TAU); g.fill(); } g.globalCompositeOperation = 'source-over'; }
    R.fita.tx.needsUpdate = true;
  }

  /* som: clique (palheta colando) e claque (soltando) — ruído curto filtrado num passa-banda, um pouco espalhado no tempo */
  function audio(R) {
    const A = AM(); if (R.aud) return R.aud; if (!A || !A.createSpatialSource || !A.pronto || !A.pronto()) return null; if (window.__busInstrumentos) window.__busInstrumentos(A);
    const id = 'rele:' + R.id; A.createSpatialSource(R.id, (ctx, dest) => { const ganho = ctx.createGain(); ganho.gain.value = 0.9; ganho.connect(dest); R.aud = { ctx, dest: ganho }; return { parar() { R.aud = null; } }; }, { id, cat: 'maquinas', continuo: false, refDistance: 2, rolloff: 1.4 }); R.audId = id; return R.aud;
  }
  let _ruido = null;
  function somPulso(R, n) {
    if (R.hib || !n) return; if (window.Acess376) Acess376.som(R.id, { rotulo: 'relés estalando', cat: 'mecanica', forca: 0.7 }); const a = audio(R); if (!a) return; const ctx = a.ctx, t0 = ctx.currentTime + 0.005; if (!_ruido || _ruido.sampleRate !== ctx.sampleRate) { _ruido = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.03), ctx.sampleRate); const d = _ruido.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (d.length * 0.12)); }
    const k = Math.min(10, 1 + Math.floor(Math.sqrt(n) * 1.6)), esp = Math.min(0.06, 0.5 / R.maq.clockFrequency * 0.15);
    for (let i = 0; i < k; i++) { const s = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), gn = ctx.createGain(), claque = i % 2 === 1, t = t0 + Math.random() * esp; s.buffer = _ruido; s.playbackRate.value = claque ? 0.75 : 1.1 + Math.random() * 0.3; bp.type = 'bandpass'; bp.frequency.value = claque ? 1500 : 3200; bp.Q.value = 3; gn.gain.value = (claque ? 0.35 : 0.55) * (0.6 + 0.4 * Math.random()); s.connect(bp); bp.connect(gn); gn.connect(a.dest); s.start(t); s.stop(t + 0.05); }
  }

  /* ═════════════════════════════ por quadro ═════════════════════════════ */
  let _tq = 0;
  function quadro(dt, view) {
    if (!RT.size) return; const agora = performance.now(), dtR = Math.min(1, Math.max(0, (agora - (quadro._t || agora)) / 1000)); quadro._t = agora; _tq += dtR; const cam = view && view._camera;
    RT.forEach((R, id) => {
      if (!R.g.parent) { if (R.desliga) R.desliga(); liberarGPU(R); if (R.audId) try { AM().remover(R.audId); } catch (e) { /* ignora */ } RT.delete(id); return; }
      if (cam && Math.floor(_tq * 2) !== R._qd) { R._qd = Math.floor(_tq * 2); const p = R.g.getWorldPosition(new R.T.Vector3()), d = Math.hypot(p.x - cam.x, p.y - cam.y, p.z - cam.z), raio = Math.max(DEF[R.mid].w, DEF[R.mid].d) / 2; R.dist = d - raio; const fora = R.foraForcado != null ? R.foraForcado : R.dist > 30;
        if (fora && !R.hib) { liberarGPU(R); if (R.audId) { try { AM().remover(R.audId); } catch (e) { /* ignora */ } R.audId = null; R.aud = null; } } else if (!fora && R.hib) montarGPU(R); }
      if (R.hib) return;   /* hibernação profunda: relógio parado, sem GPU nem áudio */
      if (R.rotor) {   /* [235ª] Mark I: o motor (inércia na partida/parada) gira o eixo; cada volta completa do eixo = 1 pulso de relógio */
        const alvo = R.maq.isRunning ? R.maq.clockFrequency : 0, tau = alvo > R.omega ? 1.6 : 2.4;
        R.omega += (alvo - R.omega) * Math.min(1, dtR / tau); if (alvo === 0 && R.omega < 0.01) R.omega = 0;
        const a0 = R.angEixo; R.angEixo += R.omega * dtR;
        let voltas = Math.floor(R.angEixo) - Math.floor(a0); if (voltas > 4) voltas = 4;
        if (R.maq.isRunning) for (let v = 0; v < voltas && R.maq.isRunning; v++) R.maq.pulso();
        if (R.eixo) R.eixo.rotation.x = (R.angEixo % 1) * Math.PI * 2;
        R.rotor.rotation.x = ((R.angEixo * 3.5) % 1) * Math.PI * 2;
      } else R.maq.tick(dtR);
      const I = R.inst; if (!I) return;
      if (R.animando.size) { let mud = false; R.animando.forEach((k) => { const a0 = R.ang[k], al = R.alvo[k]; R.ang[k] = a0 + (al - a0) * Math.min(1, dtR * 28); R.brilho[k] = Math.max(0, R.brilho[k] - dtR * 4); poseRele(R, k); mud = true; if (Math.abs(R.ang[k] - al) < 0.01 && R.brilho[k] <= 0) { R.ang[k] = al; poseRele(R, k); R.animando.delete(k); } }); if (mud) { I.pal.instanceMatrix.needsUpdate = true; I.bri.instanceMatrix.needsUpdate = true; if (I.bri.instanceColor) I.bri.instanceColor.needsUpdate = true; } }
      if (I.lamp) { const m = R.maq, col = R._cl || (R._cl = new R.T.Color()); let mud = false; R.lampadas.forEach((l, i) => { const q = m.grupos[l.g], on = q ? m.rele[q.i0 + l.i] : 0, v0 = R.luz[i], v1 = v0 + (on - v0) * Math.min(1, dtR * (on ? 9 : 4)); if (Math.abs(v1 - v0) > 0.004) { R.luz[i] = v1; col.setRGB(0.16 + 0.84 * v1, 0.08 + 0.6 * v1 * v1, 0.03 + 0.25 * v1 * v1 * v1); I.lamp.setColorAt(i, col); mud = true; } }); if (mud && I.lamp.instanceColor) I.lamp.instanceColor.needsUpdate = true; }
      if (I.ch && R._chaves !== R.maq.chaves) poseChaves(R);
      if (I.rd && Math.floor(_tq * 2) !== R._qr) { R._qr = Math.floor(_tq * 2); poseRodas(R); }
      if (R.eixo && !R.rotor && R.maq.isRunning) R.eixo.rotation.x += dtR * 6;
      if (R.fita) { const alvo = R.maq.PC, F = R.fita; const an = (alvo - R.fitaPos) * Math.min(1, dtR * 3); R.fitaPos += an; F.tx.offset.y = (R.fitaPos + 0.5) / 64; if (R.carr.length && an) R.carr.forEach((x) => { x.rotation.z += an * 0.014 / (R.leitor.R * 0.735); }); F.m.visible = R.maq.fita.length > 0; }   /* [377ª] os carretéis giram com a fita */
    });
  }
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro);

  /* ═════════════════════════════ registro ═════════════════════════════ */
  const modelos = {};
  Object.keys(DEF).forEach((mid) => { const d = DEF[mid]; modelos[mid] = { rotulo: d.rot, w: d.w, d: d.d, h: d.h, build(P, c) { c.slots = []; c.lampadas = []; c.chaves = []; c.rodas = null; c.leitor = null; c.consola = null; d.build(P, c); }, depois(g0, c) { if (!c.wf) criarRuntime(g0, c, mid); } }; });
  function painel(obj) { const R = RT.get(obj.id), m = R && R.maq, did = (obj.modelo || 'didatico') === 'didatico'; return '<div class="map-panel-section relePainel"><div class="map-panel-section-title">🔌 Computador a relé</div>' + (did ? ReleDidatico377.formulario(R) : '') + '<div style="font-size:12px;margin-bottom:6px">' + (m ? m.total + ' relés lógicos · palavra de ' + m.bits + ' bits · memória de ' + m.palavras + ' palavras · ' + (m.isRunning ? '▶ executando' : m.parado ? '⏹ parado' : '⏸ pronto') + ' · A = ' + m.A + ' · saída = ' + m.SAIDA : '') + '</div><label style="font-size:12px">Clock <input type="range" min="0" max="' + (did ? 9.65 : 5) + '" step="0.01" data-clk value="' + (m ? Math.log2(m.clockFrequency / 0.25) : 3) + '"> <span data-hz>' + (m ? m.clockFrequency.toFixed(2) : '2.00') + ' Hz</span></label><div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button type="button" class="btn btn-primary btn-sm" data-ui>' + (did ? '🖥️ Programar em fita' : '🖥️ Painel do operador') + '</button><button type="button" class="btn btn-sm" data-run>▶ / ⏸</button><button type="button" class="btn btn-sm" data-passo>⏭ Pulso</button></div></div>'; }
  function wire(panel, obj) { const q = (s) => panel.querySelector('.relePainel ' + s), R = () => RT.get(obj.id); if (!q('[data-ui]')) return; if (window.ReleDidatico377) ReleDidatico377.ligarFormulario(panel, R); q('[data-ui]').onclick = () => window.RelayPCUI && RelayPCUI.abrir(obj.id); q('[data-run]').onclick = () => { const r = R(); if (r) { if (r.maq.isRunning) r.maq.stop(); else { ReleDidatico377.garantir(r); r.maq.run(); } } }; q('[data-passo]').onclick = () => { const r = R(); if (r) { ReleDidatico377.garantir(r); r.maq.pulso(); } }; q('[data-clk]').oninput = (e) => { const r = R(); if (!r) return; const hz = r.maq.setClock(0.25 * Math.pow(2, +e.target.value)); q('[data-hz]').textContent = hz.toFixed(2) + ' Hz'; salvar(r); }; }
  OD.registrar('computador-rele', { rotulo: 'Computador a relé (Z3, Mark I, Model V, FACOM 128, didático)', padrao: 'didatico', modelos, painelExtra: painel, wireExtra: wire, semEmpilhar: true });
  const C = window.ObjCategorias; if (C && C.CATEGORIAS && !C.CATEGORIAS.some((x) => x.id === 'cultura')) { const i = C.CATEGORIAS.findIndex((x) => x.id === 'outros'); C.CATEGORIAS.splice(i < 0 ? C.CATEGORIAS.length : i, 0, { id: 'cultura', label: 'Cultura e música (piano, teatro, ópera)', cor: '#be123c', icone: '🎭' }); }
  if (C && C.definir) C.definir('computador-rele', 'hardware');
  function registrarE() { const I = window.Interacao; if (!I || !I.registrar || registrarE.feito) return; registrarE.feito = true; I.registrar({ id: 'computador-rele', prioridade: 18, alvo(m) { const ex = m.malha && m.malha.userData && m.malha.userData.expoRele; const id = ex || (m.obj && m.obj.tipo === 'computador-rele' ? m.obj.id : null); if (!id || !RT.get(id)) return null; return { rotulo: RT.get(id).mid === 'didatico' ? 'programar em fita (instrução por instrução)' : 'operar o computador a relé', executar: () => window.RelayPCUI && RelayPCUI.abrir(id) }; } }); }
  registrarE(); document.addEventListener('DOMContentLoaded', registrarE); setTimeout(registrarE, 1500);

  /** Monta uma máquina dentro de outro objeto (exposição do museu): grupo com a geometria + runtime funcional. opc: { id, modelo, estado, gravar(e) } */
  function montarExposicao(T, eng, pai, opc) {
    const mid = opc.modelo || 'zuse_z3', d = DEF[mid], K = OD.kit(eng, false), P = new OD.Pecas(T, K), g = new T.Group(); g.name = 'computadorRele:expo';
    const obj = { id: opc.id, tipo: 'computador-rele', modelo: mid, rele: opc.estado || null }, c = { T, K, obj, engine: eng, wf: false, m: modelos[mid], gravar: opc.gravar, slots: [], lampadas: [], chaves: [], rodas: null, leitor: null, consola: null };
    d.build(P, c); P.finalizar(g); pai.add(g); const R = criarRuntime(g, c, mid); g.traverse((x) => { if (x.isMesh) x.userData.expoRele = opc.id; }); return R;
  }
  window.ODRele = { RT, DEF, montarExposicao, salvar, desenharFita, liberarGPU, montarGPU };
})();
