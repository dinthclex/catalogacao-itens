/* =====================================================================================================================
 * js/objetos/od-telecom.js — [233ª rodada, 12/10/2026] OBJETOS DE TELECOMUNICAÇÕES (cada um um objeto à parte, com modelos).
 *
 * Pedido: "Deve haver objetos diversos para isto, também o objeto central telefônica a relé, aparelhos telefônicos, secretárias eletrônicas e
 * robôs secretária eletrônica." + torres de transmissão/retransmissão, emissoras de TV e rádio, rádios locais, centrais, sistemas cabeados.
 * Medidas e fontes: assets/pesquisas/pesquisa-objetos-detalhados.md (seção 46). A lógica (cobertura, linhas, chamadas, programação) está em
 * js/core/TelecomManager.js; a interface do celular em js/os-simulators/system-phone/phone-os.js; o painel da central em
 * js/os-simulators/system-telephony/central-ui.js.
 *   erb                    ERB (estação rádio-base): torre autoportante treliçada 45 m · monopolo 30 m · mastro de topo de prédio · small cell
 *                          em poste · torre camuflada (pinheiro). 3 setores de antenas-painel (120°), RRUs, enlaces de micro-ondas, abrigo de
 *                          equipamentos, cerca, para-raios e balizamento noturno. Painel: raio de cobertura, tecnologia, banda, operadora.
 *   emissora-tv            torre autoportante 120 m com antena UHF de fendas · mastro estaiado 200 m; prédio do transmissor e estúdio com antenas
 *                          parabólicas. Painel: canal/frequência, potência, raio, nome.
 *   emissora-radio         FM (torre 80 m com baias de dipolos) · AM (mastro radiante isolado na base, radiais de terra e casa de sintonia) ·
 *                          rádio comunitária (casa + mastro de 18 m, 25 W).
 *   central-telefonica     central a relé PASSO A PASSO (seletores Strowger girando) · CROSSBAR (barras e relés) · DIGITAL (CPA, racks de placas) ·
 *                          ESTAÇÃO TELEFÔNICA (prédio com DG e antenas). Os relés batem/giram durante a discagem e as chamadas.
 *   tomada-telefone        tomada RJ11 de parede (criada sozinha ao ligar um aparelho à central).
 *   telefone               mesa de disco (baquelite) · mesa de teclas · de parede · sem fio · orelhão · PABX de mesa (vários ramais).
 *   secretaria-eletronica  de fita cassete · digital — mensagem, bipe, recados com LED piscando.
 *   robo-secretaria        robô humanoide de fone de cabeça numa mesa de atendimento: atende as chamadas da linha, fala (voz sintetizada) e anota
 *                          recados (fila de tarefas).
 *   smartphone             padrão · compacto · tela grande · dobrável · celular clássico (de teclas) — SO próprio (phone-os.js).
 *   radio-receptor         rádio de mesa valvulado · portátil · rádio-relógio — sintoniza as emissoras que alcançam o lugar.
 *   tv-receptor            TV de tubo · TV LED · smart TV — tela animada com a programação do canal.
 *   armario-telecom        armário de rua (OLT/DSLAM): fibra óptica e par metálico dos bairros.
 * Tecla E (Interacao): usar o celular / o telefone / ouvir recados / ligar o rádio ou a TV / painel da central.
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const GT = () => window.GlobalTelecomAndRFGridEngine;
  const mapa = () => (window.View3D && View3D._map) || (window.MapView && MapView._map) || null;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const T3 = () => window.THREE;

  /* ─────────────────────────── geometria auxiliar ─────────────────────────── */
  /** Barra (perfil) entre dois pontos. */
  function barra(P, mat, a, b, r, seg) {
    const T = P.T, A = new T.Vector3(a[0], a[1], a[2]), B = new T.Vector3(b[0], b[1], b[2]), d = new T.Vector3().subVectors(B, A), L = d.length(); if (L < 1e-4) return;
    const q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()), e = new T.Euler().setFromQuaternion(q, 'XYZ'), m = A.add(B).multiplyScalar(0.5);
    P.add(new T.CylinderGeometry(r, r, L, seg || 4, 1), mat, m.x, m.y, m.z, { rx: e.x, ry: e.y, rz: e.z });
  }
  /** Torre treliçada de seção quadrada: base b0, topo b1, altura h, n módulos (montantes, travessas e diagonais em X). */
  function trelica(P, mat, x, z, h, b0, b1, n, r, topo) {   /* topo = false: o quadro de cima é o primeiro do módulo seguinte (desenhar os dois fazia as cores brigarem) */
    const pt = (y, sx, sz) => { const b = (b0 + (b1 - b0) * (y / h)) / 2; return [x + sx * b, y, z + sz * b]; }, cant = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    cant.forEach(([sx, sz]) => barra(P, mat, pt(0, sx, sz), pt(h, sx, sz), r * 1.6, 6));
    for (let k = 0; k <= n; k++) { const y = h * k / n; for (let i = 0; i < 4; i++) { const a = cant[i], b = cant[(i + 1) % 4]; if (k < n || topo !== false) barra(P, mat, pt(y, a[0], a[1]), pt(y, b[0], b[1]), r); if (k < n) { const y2 = h * (k + 1) / n; barra(P, mat, pt(y, a[0], a[1]), pt(y2, b[0], b[1]), r * 0.8); barra(P, mat, pt(y, b[0], b[1]), pt(y2, a[0], a[1]), r * 0.8); } } }
  }
  /** Antenas-painel de 3 setores (120°) com RRUs, no topo (y) a raio rr do eixo. */
  function setores(P, K, x, y, z, rr, nPorSetor) {
    const branco = K.pintado(0xe5e7eb), cinza = K.pintado(0x6b7280);
    for (let s = 0; s < 3; s++) { const a = s * TAU / 3 + Math.PI / 6; for (let k = 0; k < (nPorSetor || 2); k++) { const da = (k - ((nPorSetor || 2) - 1) / 2) * 0.35, ax = x + Math.cos(a + da) * rr, az = z + Math.sin(a + da) * rr; P.caixa(0.3, 1.9, 0.12, ax, y, az, branco, { ry: -(a + da) + Math.PI / 2 }); P.caixa(0.3, 0.45, 0.2, x + Math.cos(a + da) * (rr - 0.3), y - 1.15, z + Math.sin(a + da) * (rr - 0.3), cinza, { ry: -(a + da) }); [0.9, -0.9].forEach((dy) => barra(P, cinza, [x, y + dy, z], [ax, y + dy, az], 0.04)); } }   /* [378ª] um par de braços por antena (com duas por setor, os braços passavam entre elas) */
  }
  function parabolica(P, K, x, y, z, r, ry, apoio) {   /* apoio: ponto do mastro/torre em que o suporte do prato se prende */
    const T = P.T, cz = K.pintado(0x9ca3af), sn = Math.sin(ry || 0), cs = Math.cos(ry || 0), em = (k) => [x - sn * r * k, y, z - cs * r * k], h = Math.min(0.08, r * 0.06);
    P.add(new T.SphereGeometry(r, 16, 6, 0, TAU, 0, 0.9).rotateX(-Math.PI / 2), K.pintado(0xf1f5f9), x, y, z, { ry: ry || 0 });
    /* [378ª] a haste do alimentador ia sempre no eixo Z, e não no do prato: a bola do alimentador ficava solta no ar */
    barra(P, cz, em(0.99), em(0.15), h, 6); const f = em(0.16); P.esfera(r * 0.09, f[0], f[1], f[2], cz, { seg: 8, segV: 6 });
    if (apoio) barra(P, cz, em(0.98), apoio, Math.max(0.03, h), 6);
  }
  function abrigo(P, K, x, z, ry) { const T = P.T; P.caixa(2.5, 2.6, 6, x, 1.3, z, K.pintado(0xd6d3d1), { ry: ry || 0 }); P.caixa(0.9, 0.7, 0.4, x + 1.45 * Math.cos(ry || 0), 1.8, z - 1.45 * Math.sin(ry || 0), K.pintado(0xe5e7eb), { ry: ry || 0 }); void T; }
  function cerca(P, K, x, z, w, d) { const m = K.metal(0x9ca3af, 0.5); [[0, -d / 2, w, 0.04], [0, d / 2, w, 0.04], [-w / 2, 0, 0.04, d], [w / 2, 0, 0.04, d]].forEach(([dx, dz, ww, dd]) => P.caixa(ww || 0.04, 2.2, dd || 0.04, x + dx, 1.1, z + dz, m)); }
  const placaTex = (K, txt, fundo, cor) => K.textura('tlc_' + txt + (fundo || ''), (g, W, H) => { g.fillStyle = fundo || '#0f3d6e'; g.fillRect(0, 0, W, H); g.fillStyle = cor || '#fff'; g.font = 'bold ' + Math.round(H * 0.5) + 'px system-ui,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, W / 2, H / 2 + 2, W * 0.94); }, 512, 96);
  const balizamento = (P, K, x, y, z, i) => P.sub(x, y, z, { parte: 'baliza:' + (i || 0) }, (Q) => Q.esfera(0.25, 0, 0, 0, K.emissor(0xff2020, 2.4), { seg: 8, segV: 6 }));

  /* ═════════════════════════════ ERB ═════════════════════════════ */
  const ERB = {
    autoportante: { rotulo: 'Torre autoportante treliçada 45 m (macrocélula)', w: 14, d: 14, h: 47, build(P, c) { const K = c.K, aco = K.metal(0x9aa0a6, 0.45); trelica(P, aco, 0, 0, 45, 4.5, 1.2, 9, 0.05); P.caixa(1.4, 0.12, 1.4, 0, 45, 0, aco); setores(P, K, 0, 43, 0, 1.4, 2); setores(P, K, 0, 38, 0, 1.6, 1); P.cil(0.06, 0.06, 8.6, 0, 40.8, 0, aco, { seg: 6 });   /* mastro central dos setores */ parabolica(P, K, 0.9, 35, 0, 0.6, 0.6, [0.967, 35, -0.49]); parabolica(P, K, -0.9, 35, 0, 0.6, -2.2, [-0.967, 35, 0.35]); P.cil(0.03, 0.03, 3, 0, 46.6, 0, aco, { seg: 4 }); balizamento(P, K, 0, 45.4, 0.7); abrigo(P, K, 4.5, 3, 0); cerca(P, K, 0, 0, 14, 14); P.caixa(0.3, 45, 0.15, 2.0, 22.5, 2.0, K.metal(0x6b7280, 0.5)); } },
    monopolo: { rotulo: 'Monopolo 30 m (poste metálico)', w: 10, d: 10, h: 32, build(P, c) { const K = c.K, aco = K.metal(0x9aa0a6, 0.4); P.cil(0.35, 0.75, 30, 0, 15, 0, aco, { seg: 12 }); P.cil(1.6, 1.6, 0.12, 0, 29, 0, aco, { seg: 12 }); setores(P, K, 0, 28.2, 0, 1.2, 2); parabolica(P, K, 0.7, 25, 0, 0.45, 0.4, [0, 25, 0]); P.cil(0.03, 0.03, 2.5, 0, 31.2, 0, aco, { seg: 4 }); balizamento(P, K, 0, 30.2, 0.3); abrigo(P, K, 3.2, 2.2, 0); cerca(P, K, 0, 0, 10, 10); } },
    rooftop: { rotulo: 'Mastro de topo de prédio 6 m (instale com elevação = altura do prédio)', w: 6, d: 6, h: 7, build(P, c) { const K = c.K, aco = K.metal(0x9aa0a6, 0.4); P.cil(0.12, 0.15, 6, 0, 3, 0, aco, { seg: 8 }); P.caixa(2.4, 0.2, 2.4, 0, 0.1, 0, K.pintado(0x6b7280)); setores(P, K, 0, 5.2, 0, 0.9, 1); P.caixa(1.2, 1.6, 0.8, 1.8, 0.8, 1.8, K.pintado(0xd6d3d1)); balizamento(P, K, 0, 6.2, 0.2); } },
    small_cell: { rotulo: 'Small cell em poste urbano 9 m (5G)', w: 1.5, d: 1.5, h: 10, build(P, c) { const K = c.K, cin = K.pintado(0x52525b); P.cil(0.1, 0.14, 9, 0, 4.5, 0, cin, { seg: 8 }); P.cil(0.25, 0.25, 1.2, 0, 8.8, 0, K.pintado(0x334155), { seg: 10 }); P.caixa(0.45, 0.7, 0.3, 0, 3.2, 0.2, K.pintado(0x334155)); P.caixa(1.4, 0.12, 0.35, 0.7, 7.6, 0, cin); P.caixa(0.6, 0.15, 0.3, 1.3, 7.5, 0, K.emissor(0xfff7d6, 0.8)); } },
    camuflada: { rotulo: 'Torre camuflada 25 m (pinheiro artificial)', w: 9, d: 9, h: 27, build(P, c) { const K = c.K, tronco = K.pintado(0x5b4636), folha = K.planta(0x1f4d2b); P.cil(0.3, 0.55, 25, 0, 12.5, 0, tronco, { seg: 10 }); for (let k = 0; k < 9; k++) { const y = 7 + k * 2.1, r = 4.2 - k * 0.42; P.add(new P.T.ConeGeometry(r, 2.6, 12, 1, true), folha, 0, y, 0); } setores(P, K, 0, 22, 0, 0.9, 1); abrigo(P, K, 3, 2, 0); } },
  };
  /* ═════════════════════════════ EMISSORAS ═════════════════════════════ */
  function predioTransmissor(P, K, x, z, nome) { P.caixa(15, 5, 10, x, 2.5, z, K.pintado(0xe7e5e4)); P.caixa(15.4, 0.4, 10.4, x, 5.2, z, K.pintado(0x9ca3af)); P.caixa(1.6, 2.4, 0.1, x - 3, 1.2, z + 5.05, K.pintado(0x334155)); P.add(new P.T.PlaneGeometry(8, 1), placaTex(K, nome, '#7c2d12'), x + 2, 4, z + 5.012); parabolica(P, K, x + 5, 6.4, z - 2, 1.4, 0.8, [x + 4.0, 5.4, z - 2.97]); parabolica(P, K, x + 2, 6.2, z - 2.5, 1.0, 1.2, [x + 1.07, 5.4, z - 2.86]); P.caixa(2, 1.2, 1.2, x - 5, 5.9, z - 2, K.pintado(0xd1d5db)); }
  const TV = {
    torre_autoportante: { rotulo: 'Torre autoportante 120 m + antena UHF de fendas + transmissor', w: 40, d: 40, h: 132, build(P, c) { const K = c.K, aco = K.pintado(0xdc2626), br = K.pintado(0xf8fafc); for (let k = 0; k < 6; k++) { const y0 = k * 20; P.sub(0, y0, 0, {}, (Q) => trelica(Q, k % 2 ? br : aco, 0, 0, 20, 12 - k * 1.8, 12 - (k + 1) * 1.8, 2, 0.08, k === 5)); } P.cil(0.6, 0.6, 12, 0, 126, 0, K.pintado(0xe5e7eb), { seg: 12 }); for (let k = 0; k < 8; k++) P.caixa(0.12, 0.9, 0.05, Math.cos(k) * 0.62, 121 + k * 1.3, Math.sin(k) * 0.62, K.pintado(0x111827), { ry: -k }); [40, 80, 120, 132].forEach((y, i) => { const b = i < 3 ? (12 - y * 0.09) / 2 + 0.2 : 0; balizamento(P, K, b, y + (i < 3 ? 0 : 0.2), b, i); });   /* [378ª] as luzes de balizamento flutuavam no eixo da torre: vão na quina */ predioTransmissor(P, K, 16, 12, 'TV — TRANSMISSOR'); } },
    mastro_estaiado: { rotulo: 'Mastro estaiado 200 m (cabos de aço em 3 direções)', w: 180, d: 180, h: 205, build(P, c) { const K = c.K, aco = K.pintado(0xdc2626), br = K.pintado(0xf8fafc), cabo = K.metal(0x6b7280, 0.4); for (let k = 0; k < 10; k++) P.sub(0, k * 20, 0, {}, (Q) => { const s = 1.2; for (let i = 0; i < 3; i++) { const a = i * TAU / 3, b = (i + 1) * TAU / 3; barra(Q, k % 2 ? br : aco, [Math.cos(a) * s, 0, Math.sin(a) * s], [Math.cos(a) * s, 20, Math.sin(a) * s], 0.07); for (let j = 0; j < 4; j++) barra(Q, k % 2 ? br : aco, [Math.cos(a) * s, j * 5, Math.sin(a) * s], [Math.cos(b) * s, j * 5 + 5, Math.sin(b) * s], 0.03); } }); [60, 120, 180].forEach((y) => { for (let i = 0; i < 3; i++) { const a = i * TAU / 3 + 0.3, r = 80; barra(P, cabo, [0, y, 0], [Math.cos(a) * r, 0.5, Math.sin(a) * r], 0.04); P.caixa(2, 1, 2, Math.cos(a) * r, 0.5, Math.sin(a) * r, K.pintado(0x9ca3af)); } }); P.cil(0.5, 0.5, 5, 0, 202.5, 0, K.pintado(0xe5e7eb), { seg: 10 }); P.cil(1.3, 1.3, 0.16, 0, 200, 0, aco, { seg: 12 });   /* tampa do mastro, base da antena */ [50, 100, 150, 200].forEach((y, i) => balizamento(P, K, 0, y, 1, i)); predioTransmissor(P, K, 14, 10, 'TV — TRANSMISSOR'); } },
  };
  const RADIO = {
    fm_torre: { rotulo: 'FM — torre 80 m com baias de dipolos', w: 30, d: 30, h: 84, build(P, c) { const K = c.K, aco = K.pintado(0xdc2626), br = K.pintado(0xf8fafc); for (let k = 0; k < 4; k++) P.sub(0, k * 20, 0, {}, (Q) => trelica(Q, k % 2 ? br : aco, 0, 0, 20, 6 - k * 1.1, 6 - (k + 1) * 1.1, 3, 0.06, k === 3)); P.cil(0.05, 0.05, 11.7, 0.8, 75.6, 0, K.metal(0x9ca3af, 0.4), { seg: 8 });   /* [378ª] tubo que segura as baias de dipolos */ for (let k = 0; k < 6; k++) { const y = 70 + k * 2.2; P.toro(0.5, 0.04, 1.4, y, 0, K.metal(0xd1d5db, 0.3), { rx: Math.PI / 2, seg: 16, segT: 4 }); barra(P, K.metal(0x9ca3af, 0.4), [0.5, y, 0], [1.0, y, 0], 0.03); } barra(P, br, [-0.8, 80, 0], [0.8, 80, 0], 0.06); barra(P, br, [0, 80, 0], [0, 82, 0], 0.05); [[1.9 + 0.2, 40, 1.9 + 0.2], [0, 82.2, 0]].forEach(([x, y, z], i) => balizamento(P, K, x, y, z, i)); predioTransmissor(P, K, 12, 9, 'RÁDIO FM'); } },
    am_mastro: { rotulo: 'AM — mastro radiante 60 m isolado na base, radiais de terra', w: 130, d: 130, h: 62, build(P, c) { const K = c.K, aco = K.pintado(0xdc2626), br = K.pintado(0xf8fafc); P.cil(0.25, 0.6, 1.2, 0, 1.0, 0, K.pintado(0xa16207), { seg: 12 }); P.caixa(1.6, 0.4, 1.6, 0, 0.2, 0, K.pintado(0x9ca3af)); for (let k = 0; k < 6; k++) P.sub(0, 1.6 + k * 10, 0, {}, (Q) => { const s = 0.7; for (let i = 0; i < 3; i++) { const a = i * TAU / 3, b = (i + 1) * TAU / 3; barra(Q, k % 2 ? br : aco, [Math.cos(a) * s, 0, Math.sin(a) * s], [Math.cos(a) * s, 10, Math.sin(a) * s], 0.05); barra(Q, k % 2 ? br : aco, [Math.cos(a) * s, 0, Math.sin(a) * s], [Math.cos(b) * s, 10, Math.sin(b) * s], 0.025); } }); for (let i = 0; i < 48; i++) { const a = i * TAU / 48; P.caixa(60, 0.02, 0.03, Math.cos(a) * 30.5, 0.02, Math.sin(a) * 30.5, K.metal(0xb45309, 0.4), { ry: -a }); } [30, 20].forEach((r, i) => { for (let k = 0; k < 3; k++) { const a = k * TAU / 3 + 0.5; barra(P, K.metal(0x6b7280, 0.4), [0, 50 - i * 25, 0], [Math.cos(a) * r, 0.4, Math.sin(a) * r], 0.025); } }); P.caixa(4, 3, 3, 6, 1.5, 0, K.pintado(0xe7e5e4)); P.add(new P.T.PlaneGeometry(3.6, 0.5), placaTex(K, 'CASA DE SINTONIA', '#7c2d12'), 6, 2.4, 1.51); balizamento(P, K, 0, 61.8, 0); predioTransmissor(P, K, 20, 14, 'RÁDIO AM'); } },
    comunitaria: { rotulo: 'Rádio comunitária (casa + mastro 18 m, 25 W)', w: 10, d: 9, h: 20, build(P, c) { const K = c.K; P.caixa(7, 3, 6, 0, 1.5, 0, K.pintado(0xfde68a)); P.add(new P.T.ConeGeometry(5, 1.6, 4), K.pintado(0xb45309), 0, 3.79, 0, { ry: Math.PI / 4 }); P.caixa(1, 2.1, 0.1, -1.5, 1.05, 3.05, K.madeira(0x8a5a33)); P.caixa(1.2, 1, 0.1, 1.5, 1.6, 3.05, K.vidro(0xbfdbfe, 0.4)); P.add(new P.T.PlaneGeometry(5, 0.7), placaTex(K, 'RÁDIO COMUNITÁRIA', '#15803d'), 0, 2.75, 3.06); P.cil(0.06, 0.08, 15, 2.8, 10.5, -2, K.metal(0x9ca3af, 0.4), { seg: 6 }); for (let k = 0; k < 2; k++) barra(P, K.metal(0xd1d5db, 0.3), [2.8, 16 + k * 1.5, -2], [3.6, 16 + k * 1.5 + 0.7, -2], 0.02); P.caixa(1.8, 0.04, 0.04, 2.8, 17.8, -2, K.metal(0xd1d5db, 0.3)); } },
  };
  /* ═════════════════════════════ CENTRAL TELEFÔNICA ═════════════════════════════ */
  function bastidor(P, K, x, z, w, h) { const aco = K.pintado(0x52525b); [-w / 2, w / 2].forEach((dx) => P.caixa(0.08, h, 0.3, x + dx, h / 2, z, aco)); for (let k = 0; k <= 6; k++) P.caixa(w, 0.05, 0.3, x, 0.2 + k * (h - 0.3) / 6, z, aco); }
  const CENTRAL = {
    passo_a_passo: { rotulo: 'Central a relé PASSO A PASSO (seletores Strowger) — 3 bastidores', w: 4.2, d: 1.2, h: 2.8, build(P, c) {
      const K = c.K; for (let b = 0; b < 3; b++) { const x = -1.35 + b * 1.35; bastidor(P, K, x, 0, 1.2, 2.7);
        for (let r = 0; r < 5; r++) for (let k = 0; k < 4; k++) { const y = 0.45 + r * 0.45, xx = x - 0.42 + k * 0.28, id = b * 20 + r * 4 + k; P.cil(0.1, 0.1, 0.22, xx, y, 0.05, K.metal(0x9ca3af, 0.3), { rx: Math.PI / 2, seg: 10 }); P.sub(xx, y, 0.18, { parte: 'rele:' + id }, (Q) => { Q.caixa(0.02, 0.09, 0.02, 0, 0.045, 0, K.metal(0xd97706, 0.3)); Q.caixa(0.05, 0.05, 0.03, 0, 0, 0, K.pintado(0x111827)); }); P.caixa(0.08, 0.06, 0.08, xx, y - 0.16, 0.12, K.pintado(0x1f2937)); } }
      for (let k = 0; k < 12; k++) P.sub(-1.9 + k * 0.33, 2.62, 0.18, { parte: 'led:' + k }, (Q) => Q.esfera(0.025, 0, 0, 0, K.emissor(0xef4444, 2), { seg: 6, segV: 4 }));
      P.caixa(4.2, 0.12, 1.2, 0, 2.8, 0, K.pintado(0x334155)); P.add(new P.T.PlaneGeometry(2.4, 0.22), placaTex(K, 'CENTRAL TELEFÔNICA — PASSO A PASSO', '#1f2937'), 0, 2.72, 0.17); P.caixa(1.6, 1.8, 0.4, 2.9, 0.9, 0, K.pintado(0x64748b)); for (let k = 0; k < 6; k++) P.caixa(1.3, 0.08, 0.05, 2.9, 0.4 + k * 0.25, 0.22, K.pintado(0xf8fafc));   /* DG (distribuidor geral) */
    } },
    crossbar: { rotulo: 'Central CROSSBAR (matriz de barras cruzadas e relés)', w: 4.2, d: 1.2, h: 2.8, build(P, c) {
      const K = c.K; for (let b = 0; b < 3; b++) { const x = -1.35 + b * 1.35; bastidor(P, K, x, 0, 1.2, 2.7); for (let r = 0; r < 4; r++) { const y = 0.5 + r * 0.55; for (let k = 0; k < 6; k++) P.caixa(0.03, 0.4, 0.04, x - 0.5 + k * 0.2, y, 0.16, K.metal(0xd1d5db, 0.3)); P.sub(x, y, 0.2, { parte: 'rele:' + (b * 4 + r) }, (Q) => { for (let k = 0; k < 4; k++) Q.caixa(1.0, 0.03, 0.04, 0, -0.15 + k * 0.1, 0, K.metal(0xb45309, 0.3)); }); P.caixa(1.1, 0.08, 0.1, x, y - 0.25, 0.14, K.pintado(0x1f2937)); } }
      for (let k = 0; k < 12; k++) P.sub(-1.9 + k * 0.33, 2.62, 0.18, { parte: 'led:' + k }, (Q) => Q.esfera(0.025, 0, 0, 0, K.emissor(0xef4444, 2), { seg: 6, segV: 4 }));
      P.caixa(4.2, 0.12, 1.2, 0, 2.8, 0, K.pintado(0x334155)); P.add(new P.T.PlaneGeometry(2.4, 0.22), placaTex(K, 'CENTRAL TELEFÔNICA — CROSSBAR', '#1f2937'), 0, 2.72, 0.17);
    } },
    digital: { rotulo: 'Central DIGITAL (CPA-T, racks de placas)', w: 1.9, d: 1.0, h: 2.1, build(P, c) {
      const K = c.K; [-0.48, 0.48].forEach((x, j) => { P.caixa(0.9, 2.0, 0.9, x, 1.0, 0, K.pintado(0x1f2937)); for (let r = 0; r < 4; r++) for (let k = 0; k < 10; k++) { P.caixa(0.06, 0.38, 0.02, x - 0.36 + k * 0.08, 0.35 + r * 0.45, 0.46, K.pintado(0x475569)); } for (let k = 0; k < 6; k++) P.sub(x - 0.3 + k * 0.12, 1.92, 0.46, { parte: 'led:' + (j * 6 + k) }, (Q) => Q.caixa(0.03, 0.02, 0.01, 0, 0, 0, K.emissor(0x22c55e, 2))); });
      P.caixa(1.63, 0.19, 0.03, 0, 2.05, 0.4435, K.plastico(0x0f172a, 0.6), { semArred: true }); P.add(new P.T.PlaneGeometry(1.6, 0.16), placaTex(K, 'CPA DIGITAL', '#0f172a'), 0, 2.05, 0.4594);   /* [378ª] a placa era um plano sem costas */ for (let r = 0; r < 4; r++) P.sub(0, 0.35 + r * 0.45, 0.453, { parte: 'rele:' + r }, (Q) => Q.caixa(0.02, 0.02, 0.01, 0, 0, 0, K.emissor(0xf59e0b, 1.5)));
    } },
    estacao_predio: { rotulo: 'Estação telefônica (prédio da central, DG e antenas)', w: 24, d: 16, h: 14, build(P, c) {
      const K = c.K; P.caixa(24, 8, 16, 0, 4, 0, K.pintado(0xd6d3d1)); P.caixa(24.4, 0.5, 16.4, 0, 8.25, 0, K.pintado(0x9ca3af)); for (let k = 0; k < 10; k++) { P.caixa(1.4, 1.2, 0.08, -10 + k * 2.2, 5.6, 8.02, K.vidro(0x93c5fd, 0.45)); P.caixa(1.4, 1.2, 0.08, -10 + k * 2.2, 2.4, 8.02, K.vidro(0x93c5fd, 0.45)); }
      P.caixa(2.4, 2.6, 0.1, 0, 1.3, 8.05, K.pintado(0x334155)); P.add(new P.T.PlaneGeometry(10, 1.2), placaTex(K, 'ESTAÇÃO TELEFÔNICA', '#1e3a8a'), 0, 7.2, 8.012); P.cil(0.15, 0.2, 6, 8, 11.3, -4, K.metal(0x9ca3af, 0.4), { seg: 8 }); parabolica(P, K, 8.6, 13, -4, 0.9, 0.6, [8, 13, -4]); parabolica(P, K, 7.4, 12, -4, 0.7, -2, [8, 12, -4]); setores(P, K, 8, 13.5, -4, 0.8, 1);
      for (let k = 0; k < 12; k++) P.sub(-11 + k * 2, 8.55, 7.9, { parte: 'led:' + k }, (Q) => Q.esfera(0.06, 0, 0, 0, K.emissor(0x22c55e, 2), { seg: 6, segV: 4 })); for (let r = 0; r < 4; r++) P.sub(-6 + r * 4, 1.2, 8.012, { parte: 'rele:' + r }, (Q) => Q.caixa(0.3, 0.05, 0.02, 0, 0, 0, K.emissor(0xf59e0b, 1.5)));
    } },
  };
  /* ═════════════════════════════ APARELHOS ═════════════════════════════ */
  const telBase = (K, cor) => K.brilho ? K.brilho(cor) : K.pintado(cor);
  /* [367ª] aparelhos refeitos — pedido: "Telefones: inclinação/orientação do teclado de cima para baixo, fone no gancho encostando nas duas
     partes e virado para a base, sem partes voando; telefone de mesa com disco: posição do disco em relação à base; pesquisar formato e
     medidas do orelhão". Frente do aparelho = +Z (lado da pessoa). Tampo com teclado/disco desce para a FRENTE (mais alto atrás); o fone
     fica deitado no gancho com as duas cápsulas (fone de ouvido e microfone) para BAIXO, apoiadas nos dois garfos do gancho. */
  /** Monofone (parte 'fone'): cabo + 2 cápsulas viradas para baixo. (x, y, z) = ponto de apoio (fundo das cápsulas); eixo 'x' ou 'z'. */
  function monofone(P, K, mat, x, y, z, L, eixo) {
    P.sub(x, y, z, { parte: 'fone', ry: eixo === 'z' ? Math.PI / 2 : 0 }, (Q) => {
      const dx = L / 2 - 0.026;
      [-1, 1].forEach((k) => { Q.cil(0.026, 0.022, 0.03, k * dx, 0.015, 0, mat, { seg: 16 }); Q.cil(0.018, 0.018, 0.002, k * dx, 0.0005, 0, K.plastico(0x2a2b2e, 0.8), { seg: 12 }); });
      Q.caixa(L - 0.01, 0.022, 0.04, 0, 0.034, 0, mat, { r: 0.009 });
    });
  }
  /** Teclado 4 × 3 sobre um plano local (y = topo do tampo). */
  function teclas(Q, K, x0, z0, passoX, passoZ, cor, tam) {
    for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) Q.caixa(tam || 0.018, 0.006, (tam || 0.018) * 0.8, x0 + k * passoX, 0.003, z0 + r * passoZ, K.pintado(cor), { r: 0.002 });
  }
  const TELEFONE = {
    mesa_disco: { rotulo: 'Telefone de mesa com disco (baquelite)', info: 'Medidas típicas dos aparelhos de disco dos anos 1960–70: 22 × 24 × 13 cm; disco de 10 furos de frente para a pessoa, no tampo inclinado', w: 0.22, d: 0.24, h: 0.14, build(P, c) {
      const K = c.K, b = telBase(K, 0x111111);
      P.caixa(0.21, 0.05, 0.23, 0, 0.025, 0, b, { r: 0.02 });                                        /* base */
      P.caixa(0.18, 0.06, 0.11, 0, 0.075, -0.055, b, { r: 0.02 });                                   /* corpo de trás (gancho) */
      /* tampo da frente inclinado com o disco (desce para a frente) */
      P.sub(0, 0.05, 0.1, { rx: 0.42 }, (Q0) => Q0.sub(0, 0, -0.07, {}, (Q) => {
        Q.caixa(0.18, 0.03, 0.15, 0, 0.0, 0, b, { r: 0.012 });
        Q.cil(0.066, 0.066, 0.004, 0, 0.017, 0.005, K.pintado(0xf5f5f4), { seg: 28 });                /* placa dos números */
        Q.cil(0.062, 0.062, 0.004, 0, 0.021, 0.005, K.plastico(0x1a1a1a, 0.3), { seg: 28 });          /* disco (roda) */
        for (let n = 0; n < 10; n++) { const a = Math.PI * 0.35 + n * (Math.PI * 1.55 / 9); Q.cil(0.008, 0.008, 0.002, Math.cos(a) * 0.045, 0.0235, 0.005 + Math.sin(a) * 0.045, K.pintado(0xf5f5f4), { seg: 10 }); }
        Q.cil(0.02, 0.02, 0.002, 0, 0.0235, 0.005, K.pintado(0xf5f5f4), { seg: 16 });                 /* etiqueta do número */
        Q.caixa(0.006, 0.006, 0.02, 0.05, 0.022, 0.05, K.cromo(), {});                               /* batente do dedo */
      }));
      [-1, 1].forEach((k) => P.caixa(0.034, 0.03, 0.06, k * 0.078, 0.12, -0.055, b, { r: 0.01 }));   /* garfos do gancho (topo 0,135) */
      monofone(P, K, b, 0, 0.135, -0.055, 0.21, 'x');
      P.sub(0.088, 0.05, 0.09, { parte: 'luz' }, (Q) => Q.esfera(0.004, 0, 0, 0, K.emissor(0xef4444, 2), { seg: 6, segV: 4 }));
    } },
    mesa_teclado: { rotulo: 'Telefone de mesa de teclas', w: 0.2, d: 0.22, h: 0.1, build(P, c) {
      const K = c.K, b = K.pintado(0xe5e7eb);
      P.caixa(0.19, 0.035, 0.21, 0, 0.0175, 0, b, { r: 0.015 });
      P.caixa(0.17, 0.04, 0.08, 0, 0.055, -0.06, b, { r: 0.012 });                                   /* corpo de trás (gancho) */
      P.sub(0, 0.035, 0.1, { rx: 0.3 }, (Q0) => Q0.sub(0, 0, -0.065, {}, (Q) => { Q.caixa(0.17, 0.02, 0.13, 0, 0.0, 0, b, { r: 0.01 }); Q.sub(0, 0.01, 0, {}, (R) => teclas(R, K, -0.03, -0.035, 0.03, 0.022, 0x374151, 0.022)); }));
      [-1, 1].forEach((k) => P.caixa(0.03, 0.015, 0.05, k * 0.07, 0.0825, -0.06, b, { r: 0.006 }));   /* garfos (topo 0,09) */
      monofone(P, K, b, 0, 0.09, -0.06, 0.19, 'x');
      P.sub(0.075, 0.0478, 0.09, { parte: 'luz' }, (Q) => Q.esfera(0.004, 0, 0, 0, K.emissor(0xef4444, 2), { seg: 6, segV: 4 }));
    } },
    parede: { rotulo: 'Telefone de parede', w: 0.11, d: 0.08, h: 0.24, y0: 1.3, build(P, c) {
      const K = c.K, b = K.pintado(0xfef3c7);
      P.caixa(0.11, 0.23, 0.04, 0, 0.115, -0.02, b, { r: 0.012 });                                  /* corpo (costas na parede, frente = +Z) */
      for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) P.caixa(0.012, 0.011, 0.006, 0.014 + k * 0.016, 0.06 + r * 0.02, 0.002, K.pintado(0x57534e));
      P.caixa(0.012, 0.012, 0.016, -0.03, 0.215, 0.006, b, { r: 0.003 });                            /* gancho de cima */
      /* fone de pé na frente, cápsulas encostadas no corpo */
      P.sub(-0.026, 0.11, 0.0, { parte: 'fone' }, (Q) => { [-1, 1].forEach((k) => Q.cil(0.021, 0.019, 0.022, 0, k * 0.08, 0.011, b, { rx: Math.PI / 2, seg: 14 })); Q.caixa(0.034, 0.2, 0.02, 0, 0, 0.03, b, { r: 0.008 }); });
      P.sub(0.03, 0.2, 0.002, { parte: 'luz' }, (Q) => Q.esfera(0.004, 0, 0, 0, K.emissor(0xef4444, 2), { seg: 6, segV: 4 }));
    } },
    sem_fio: { rotulo: 'Telefone sem fio (base + monofone)', w: 0.12, d: 0.12, h: 0.18, build(P, c) {
      const K = c.K, b = K.pintado(0x1f2937);
      P.caixa(0.11, 0.035, 0.11, 0, 0.0175, 0, b, { r: 0.02 });
      P.caixa(0.07, 0.06, 0.025, 0, 0.065, -0.035, b, { r: 0.01 });                                  /* encosto do berço */
      P.sub(0, 0.035, -0.005, { parte: 'fone', rx: -0.2 }, (Q) => {                                   /* monofone de pé, encostado para trás */
        Q.caixa(0.05, 0.16, 0.025, 0, 0.08, 0, b, { r: 0.012 });
        Q.caixa(0.038, 0.04, 0.002, 0, 0.125, 0.0128, K.tela(0x0b3d2e));
        for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) Q.caixa(0.01, 0.007, 0.002, -0.013 + k * 0.013, 0.035 + r * 0.013, 0.0128, K.pintado(0x9ca3af));
      });
      P.sub(0.04, 0.036, 0.045, { parte: 'luz' }, (Q) => Q.esfera(0.004, 0, 0, 0, K.emissor(0x22c55e, 2), { seg: 6, segV: 4 }));
    } },
    orelhao: { rotulo: 'Telefone público (orelhão)', info: 'Desenho de Chu Ming Silveira (1971): concha de fibra de vidro em forma de ovo, aberta na frente e embaixo, presa a um poste por trás; topo a ~2,35 m, borda de baixo a ~1,37 m; aparelho (TP) dentro da concha a ~1,5 m. Medidas aproximadas, tiradas de fotos e descrições', w: 1.0, d: 1.0, h: 2.4, build(P, c) {
      const K = c.K, T = P.T, laranja = new T.MeshStandardMaterial({ color: 0xf97316, roughness: 0.45, side: T.DoubleSide });
      const yc = 1.75, R = 0.5, sx = 1.0, sy = 1.2, sz = 0.9;
      /* concha: elipsoide aberto na frente (+Z) e embaixo */
      P.add(new T.SphereGeometry(R, 36, 18, Math.PI / 2 + 0.85, TAU - 1.7, 0, Math.PI * 0.72).scale(sx, sy, sz), laranja, 0, yc, 0);
      P.cil(0.05, 0.06, 1.8, 0, 0.9, -0.47, K.pintado(0x6b7280), { seg: 10 });                       /* poste (encosta na concha por trás) */
      P.caixa(0.16, 0.12, 0.06, 0, 1.75, -0.44, K.pintado(0x6b7280), {});                             /* suporte poste → concha */
      /* aparelho (TP) preso no fundo da concha */
      const zt = -0.35, yt = 1.55;
      P.caixa(0.24, 0.36, 0.12, 0, yt, zt, K.pintado(0x9ca3af), { r: 0.01 });
      for (let r = 0; r < 4; r++) for (let k = 0; k < 3; k++) P.caixa(0.026, 0.02, 0.008, 0.03 + k * 0.032, yt - 0.1 + r * 0.03, zt + 0.064, K.pintado(0x111827));
      P.caixa(0.1, 0.012, 0.01, 0.06, yt + 0.08, zt + 0.064, K.pintado(0x111827));                    /* fenda do cartão */
      P.add(new T.PlaneGeometry(0.2, 0.04), placaTex(K, 'TELEFONE PÚBLICO', '#1e3a8a'), 0, yt + 0.145, zt + 0.061);
      P.caixa(0.016, 0.03, 0.03, -0.06, yt + 0.11, zt + 0.07, K.pintado(0x4b5563));                   /* gancho */
      P.sub(-0.06, yt - 0.005, zt + 0.06, { parte: 'fone' }, (Q) => { [-1, 1].forEach((k) => Q.cil(0.022, 0.02, 0.022, 0, k * 0.085, 0.011, K.pintado(0x1f2937), { rx: Math.PI / 2, seg: 14 })); Q.caixa(0.036, 0.21, 0.022, 0, 0, 0.031, K.pintado(0x1f2937), { r: 0.009 }); });
      P.sub(0.1, yt + 0.15, zt + 0.062, { parte: 'luz' }, (Q) => Q.esfera(0.008, 0, 0, 0, K.emissor(0xef4444, 2), { seg: 6, segV: 4 }));
    } },
    pabx_mesa: { rotulo: 'Telefone de mesa PABX (vários ramais, visor)', w: 0.24, d: 0.22, h: 0.1, build(P, c) {
      const K = c.K, b = K.pintado(0x374151);
      P.caixa(0.23, 0.03, 0.21, 0, 0.015, 0, b, { r: 0.015 });
      P.caixa(0.22, 0.035, 0.1, 0, 0.0475, -0.05, b, { r: 0.01 });                                    /* calço de trás */
      P.sub(0, 0.03, 0.1, { rx: 0.22 }, (Q0) => Q0.sub(0, 0, -0.1, {}, (Q) => {
        Q.caixa(0.23, 0.02, 0.2, 0, 0.0, 0, b, { r: 0.01 });
        Q.caixa(0.1, 0.003, 0.04, 0.045, 0.0115, -0.06, K.tela(0x0b3d2e));                            /* visor */
        Q.sub(0, 0.01, 0, {}, (R) => { teclas(R, K, 0.02, 0.0, 0.026, 0.02, 0x9ca3af, 0.02); for (let k = 0; k < 6; k++) R.caixa(0.016, 0.006, 0.012, -0.015, 0.003, -0.05 + k * 0.022, K.pintado(0x22c55e)); });
      }));
      /* berço do fone à esquerda (plano, na altura de trás) e fone deitado ao comprido (cápsulas para baixo) */
      P.caixa(0.056, 0.05, 0.19, -0.084, 0.055, 0, b, { r: 0.008 });
      monofone(P, K, b, -0.085, 0.08, 0, 0.2, 'z');
      P.sub(0.1, 0.045, 0.09, { parte: 'luz' }, (Q) => Q.esfera(0.004, 0, 0, 0, K.emissor(0xef4444, 2), { seg: 6, segV: 4 }));
    } },
  };
  const SECRETARIA = {
    fita: { rotulo: 'Secretária eletrônica de fita cassete', w: 0.26, d: 0.2, h: 0.07, build(P, c) { const K = c.K, b = K.pintado(0x1f2937); P.caixa(0.25, 0.06, 0.19, 0, 0.03, 0, b, { r: 0.01 }); [-0.06, 0.06].forEach((x) => { P.caixa(0.09, 0.005, 0.06, x, 0.062, -0.03, K.vidro(0x94a3b8, 0.5)); P.cil(0.012, 0.012, 0.004, x - 0.02, 0.063, -0.03, K.pintado(0xf5f5f4), { seg: 8 }); P.cil(0.012, 0.012, 0.004, x + 0.02, 0.063, -0.03, K.pintado(0xf5f5f4), { seg: 8 }); }); for (let k = 0; k < 5; k++) P.caixa(0.03, 0.008, 0.018, -0.08 + k * 0.04, 0.062, 0.05, K.pintado(0x6b7280)); P.sub(0.1, 0.064, 0.06, { parte: 'ledRec' }, (Q) => Q.esfera(0.006, 0, 0, 0, K.emissor(0xef4444, 2.5), { seg: 6, segV: 4 })); } },
    digital: { rotulo: 'Secretária eletrônica digital (visor de recados)', w: 0.16, d: 0.12, h: 0.05, build(P, c) { const K = c.K, b = K.pintado(0xe5e7eb); P.caixa(0.15, 0.04, 0.11, 0, 0.02, 0, b, { r: 0.015 }); P.caixa(0.05, 0.022, 0.004, -0.03, 0.042, -0.01, K.tela(0x14532d), { rx: -0.3 }); for (let k = 0; k < 4; k++) P.caixa(0.016, 0.006, 0.016, 0.02 + (k % 2) * 0.024, 0.042, -0.02 + Math.floor(k / 2) * 0.024, K.pintado(0x334155)); P.sub(0.055, 0.044, 0.04, { parte: 'ledRec' }, (Q) => Q.esfera(0.005, 0, 0, 0, K.emissor(0xef4444, 2.5), { seg: 6, segV: 4 })); } },
  };
  const SMART = {
    padrao: { rotulo: 'Smartphone 6,1" (SO próprio)', w: 0.072, d: 0.147, h: 0.009, tela: [0.066, 0.14] },
    compacto: { rotulo: 'Smartphone compacto 5,4"', w: 0.064, d: 0.131, h: 0.008, tela: [0.059, 0.125] },
    plus: { rotulo: 'Smartphone tela grande 6,7"', w: 0.078, d: 0.161, h: 0.009, tela: [0.072, 0.155] },
    dobravel: { rotulo: 'Smartphone dobrável (aberto)', w: 0.134, d: 0.155, h: 0.007, tela: [0.128, 0.149] },
    classico: { rotulo: 'Celular clássico de teclas', w: 0.05, d: 0.115, h: 0.015, tela: [0.04, 0.035], classico: true },
  };
  Object.keys(SMART).forEach((k) => { const m = SMART[k]; m.build = (P, c) => {
    const K = c.K, b = K.pintado(m.classico ? 0x1f2937 : 0x111827); P.caixa(m.w, m.h, m.d, 0, m.h / 2, 0, b, { r: Math.min(m.w, m.d) * 0.12 });
    if (m.classico) { P.sub(0, m.h + 0.0006, -m.d * 0.22, { parte: 'tela' }, (Q) => Q.add(new Q.T.PlaneGeometry(m.tela[0], m.tela[1]).rotateX(-Math.PI / 2), K.tela(0x14532d), 0, 0, 0)); for (let r = 0; r < 4; r++) for (let j = 0; j < 3; j++) P.caixa(0.011, 0.002, 0.008, -0.013 + j * 0.013, m.h + 0.001, 0.008 + r * 0.011, K.pintado(0x9ca3af)); }
    else { P.sub(0, m.h + 0.0006, 0, { parte: 'tela' }, (Q) => Q.add(new Q.T.PlaneGeometry(m.tela[0], m.tela[1]).rotateX(-Math.PI / 2), K.tela(0x0b0f14), 0, 0, 0)); P.cil(0.005, 0.005, 0.002, m.w * 0.3, -0.0005, -m.d * 0.38, K.pintado(0x334155), { seg: 10 }); if (k === 'dobravel') P.caixa(0.002, 0.0004, m.d * 0.98, 0, m.h + 0.0008, 0, K.pintado(0x334155)); }
  }; });
  const RADIOREC = {
    valvulado: { rotulo: 'Rádio de mesa valvulado (antigo, madeira)', w: 0.5, d: 0.25, h: 0.34, build(P, c) { const K = c.K; P.caixa(0.5, 0.34, 0.25, 0, 0.17, 0, K.madeira(0x7c4a24), { r: 0.04 }); P.caixa(0.3, 0.2, 0.01, -0.06, 0.19, 0.126, K.tecido(0xb59a6a)); P.caixa(0.14, 0.05, 0.01, 0.16, 0.25, 0.126, K.pintado(0xfef3c7)); P.sub(0.16, 0.25, 0.132, { parte: 'ponteiro' }, (Q) => Q.caixa(0.003, 0.045, 0.003, 0, 0, 0, K.pintado(0xdc2626))); [0.12, 0.2].forEach((x) => P.cil(0.022, 0.022, 0.02, x, 0.12, 0.13, K.madeira(0x3f2a16), { rx: Math.PI / 2, seg: 12 })); P.sub(0.16, 0.18, 0.132, { parte: 'luz' }, (Q) => Q.esfera(0.006, 0, 0, 0, K.emissor(0xfbbf24, 2), { seg: 6, segV: 4 })); } },
    portatil: { rotulo: 'Rádio portátil AM/FM', w: 0.24, d: 0.07, h: 0.15, build(P, c) { const K = c.K; P.caixa(0.24, 0.13, 0.07, 0, 0.065, 0, K.pintado(0x334155), { r: 0.015 }); P.cil(0.045, 0.045, 0.005, -0.05, 0.065, 0.036, K.pintado(0x111827), { rx: Math.PI / 2, seg: 16 }); P.caixa(0.08, 0.025, 0.005, 0.06, 0.09, 0.036, K.pintado(0xfef3c7)); P.sub(0.06, 0.09, 0.04, { parte: 'ponteiro' }, (Q) => Q.caixa(0.002, 0.02, 0.002, 0, 0, 0, K.pintado(0xdc2626))); P.cil(0.003, 0.003, 0.3, 0.1, 0.27, -0.02, K.cromo(), { rz: -0.3, seg: 4 }); P.sub(0.1, 0.05, 0.037, { parte: 'luz' }, (Q) => Q.esfera(0.004, 0, 0, 0, K.emissor(0x22c55e, 2), { seg: 6, segV: 4 })); } },
    relogio: { rotulo: 'Rádio-relógio', w: 0.2, d: 0.1, h: 0.08, build(P, c) { const K = c.K; P.caixa(0.2, 0.08, 0.1, 0, 0.04, 0, K.pintado(0x111827), { r: 0.015 }); P.sub(-0.03, 0.045, 0.051, { parte: 'luz' }, (Q) => Q.caixa(0.09, 0.03, 0.002, 0, 0, 0, K.emissor(0xef4444, 1.8))); P.caixa(0.05, 0.05, 0.005, 0.065, 0.04, 0.051, K.tecido(0x374151)); } },
  };
  const TVREC = {
    crt: { rotulo: 'TV de tubo 29" (CRT)', w: 0.74, d: 0.5, h: 0.6, tela: [0.56, 0.42, 0.3], build: null },
    led: { rotulo: 'TV LED 50" (com pé)', w: 1.12, d: 0.25, h: 0.72, tela: [1.09, 0.61, 0.42], build: null },
    smart: { rotulo: 'Smart TV 65" (de parede)', w: 1.45, d: 0.06, h: 0.84, y0: 1.2, tela: [1.42, 0.8, 0.42], build: null },
  };
  Object.keys(TVREC).forEach((k) => { const m = TVREC[k]; m.build = (P, c) => {
    const K = c.K; if (k === 'crt') {   /* [378ª] era uma caixa preta com outra atrás: agora tem moldura clara, tubo afunilado, alto-falantes, botões, entradas de vídeo e pés */
      const T = P.T, cor = K.pintado(0x3a3d43), esc = K.plastico(0x17181b, 0.55), sh = new T.Shape(), R = (s, w, h, x, y) => { s.moveTo(x - w / 2, y - h / 2); s.lineTo(x + w / 2, y - h / 2); s.lineTo(x + w / 2, y + h / 2); s.lineTo(x - w / 2, y + h / 2); s.lineTo(x - w / 2, y - h / 2); return s; };
      R(sh, 0.74, 0.57, 0, 0.315); sh.holes.push(R(new T.Path(), 0.565, 0.425, 0, 0.335)); const gm = new T.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: false }); P.add(gm, cor, 0, 0, 0.185);   /* moldura */
      P.caixa(0.74, 0.57, 0.17, 0, 0.315, 0.1, cor, { r: 0.012 }); P.add(new T.PlaneGeometry(0.58, 0.44), esc, 0, 0.335, 0.2405);
      const gt = new T.CylinderGeometry(0.235, 0.47, 0.32, 4, 1); gt.rotateY(Math.PI / 4); gt.rotateX(-Math.PI / 2); gt.scale(1.04, 0.78, 1); P.add(gt, esc, 0, 0.3, -0.145); P.caixa(0.24, 0.2, 0.05, 0, 0.3, -0.325, esc, { r: 0.01 });   /* tampa traseira afunilada e o pescoço do tubo */
      [-1, 1].forEach((sd) => { for (let i = 0; i < 9; i++) P.caixa(0.05, 0.004, 0.002, sd * 0.328, 0.2 + i * 0.022, 0.2555, esc, { semArred: true }); P.caixa(0.09, 0.03, 0.3, sd * 0.25, 0.015, 0.08, esc); });   /* grades dos alto-falantes e pés */
      for (let i = 0; i < 6; i++) P.cil(0.0075, 0.0075, 0.004, -0.1 + i * 0.04, 0.075, 0.257, esc, { rx: Math.PI / 2, seg: 12 }); [0xfacc15, 0xf8fafc, 0xdc2626].forEach((q, i) => P.cil(0.0055, 0.0055, 0.003, -0.26 + i * 0.022, 0.075, 0.2565, K.plastico(q, 0.5), { rx: Math.PI / 2, seg: 10 }));   /* botões e entradas AV da frente */
    }
    else if (k === 'led') { P.caixa(1.12, 0.64, 0.04, 0, 0.42, 0, K.pintado(0x111827)); P.caixa(0.35, 0.02, 0.22, 0, 0.01, 0, K.pintado(0x1f2937)); P.caixa(0.06, 0.1, 0.04, 0, 0.06, 0, K.pintado(0x1f2937)); }
    else P.caixa(1.45, 0.84, 0.05, 0, 0.42, -0.005, K.pintado(0x111827));
    P.sub(0, k === 'crt' ? 0.31 : 0.42, (k === 'crt' ? 0.252 : k === 'led' ? 0.021 : 0.022), { parte: 'tela' }, (Q) => Q.add(new Q.T.PlaneGeometry(m.tela[0], m.tela[1]), K.tela(0x05070a), 0, 0, 0));
    P.sub(m.w / 2 - 0.05, k === 'led' ? 0.107 : 0.06, k === 'crt' ? 0.2505 : 0.0205, { parte: 'luz' }, (Q) => Q.esfera(0.005, 0, 0, 0, K.emissor(0xef4444, 2), { seg: 6, segV: 4 }));
  }; m.tela = m.tela; });

  /* ═════════════════════════════ registro ═════════════════════════════ */
  /* tipo já registrado por outro módulo (o 'telefone' do escritório: pleno/IP): os modelos novos se SOMAM aos antigos e o padrão antigo fica
     (mapas existentes não mudam de aparência); a categoria original também fica. */
  const reg = (tipo, rotulo, padrao, modelos, extra) => {
    const ant = OD.REG[tipo]; if (ant && !ant._tlc) { OD.registrar(tipo, Object.assign({}, ant, extra || {}, { rotulo: ant.rotulo || rotulo, padrao: ant.padrao, modelos: Object.assign({}, ant.modelos, modelos), _tlc: true })); return; }
    OD.registrar(tipo, Object.assign({ rotulo, padrao, modelos, _tlc: true }, extra || {})); if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(tipo, 'telecom');
  };
  function garantirCategoria() { const C = window.ObjCategorias; if (!C || !C.CATEGORIAS || C.CATEGORIAS.some((x) => x.id === 'telecom')) return; const i = C.CATEGORIAS.findIndex((x) => x.id === 'outros'); C.CATEGORIAS.splice(i < 0 ? C.CATEGORIAS.length : i, 0, { id: 'telecom', label: 'Telecomunicações (celular, telefonia, rádio e TV)', cor: '#0ea5e9', icone: '📡' }); }
  garantirCategoria();

  /* painéis */
  function painelERB(obj) { const G = GT(); if (!G) return ''; const c = G.cfgERB(obj); return '<div class="map-panel-section tlc"><div class="map-panel-section-title">📶 ERB — ' + esc(c.operadora) + ' ' + esc(c.tec) + '</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px"><label class="map-panel-field"><span>Raio de cobertura (m)</span><input type="number" data-k="raio" value="' + c.raio + '" min="50" max="40000"></label><label class="map-panel-field"><span>Tecnologia</span><select data-k="tec">' + ['2G', '3G', '4G', '5G'].map((t) => '<option' + (t === c.tec ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label><label class="map-panel-field"><span>Banda (MHz)</span><input type="number" data-k="banda" value="' + c.banda + '"></label><label class="map-panel-field"><span>Operadora</span><input data-k="operadora" value="' + esc(c.operadora) + '"></label><label class="map-panel-field"><span>Potência (dBm)</span><input type="number" data-k="potencia" value="' + c.potencia + '"></label><label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-k="ligada"' + (c.ligada !== false ? ' checked' : '') + ' style="width:auto"> <span>Ligada</span></label></div><button type="button" class="btn btn-primary btn-sm" data-ok>Aplicar</button><div style="font-size:11px;opacity:.75;margin-top:4px">Celulares e rádios dentro do raio têm sinal (barras pela perda no espaço livre). Sem energia da rede da cidade, a ERB cai.</div></div>'; }
  function painelEmissora(obj) { const G = GT(); if (!G) return ''; const c = G.cfgEmissora(obj); return '<div class="map-panel-section tlc"><div class="map-panel-section-title">' + (obj.tipo === 'emissora-tv' ? '📺' : '📻') + ' ' + esc(c.nome) + '</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:4px"><label class="map-panel-field"><span>Nome</span><input data-k="nome" value="' + esc(c.nome) + '"></label><label class="map-panel-field"><span>Frequência (' + c.unidade + ')</span><input type="number" step="0.1" data-k="freq" value="' + c.freq + '"></label>' + (obj.tipo === 'emissora-tv' ? '<label class="map-panel-field"><span>Canal virtual</span><input type="number" data-k="canal" value="' + (c.canal || 22) + '"></label>' : '') + '<label class="map-panel-field"><span>Raio (m)</span><input type="number" data-k="raio" value="' + c.raio + '"></label><label class="map-panel-field"><span>Estilo musical</span><select data-k="estilo">' + ['pop', 'jazz', 'classica', 'sertanejo', 'noticias'].map((t) => '<option' + (t === c.estilo ? ' selected' : '') + '>' + t + '</option>').join('') + '</select></label><label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" data-k="ligada"' + (c.ligada !== false ? ' checked' : '') + ' style="width:auto"> <span>No ar</span></label></div><button type="button" class="btn btn-primary btn-sm" data-ok>Aplicar</button><div style="font-size:11px;opacity:.75;margin-top:4px">Programação: noticiário com as manchetes da cidade (BroadcastManager) e música gerada na hora.</div></div>'; }
  function wireCampos(campo) { return (panel, obj, ctx, salvar) => { const b = panel.querySelector('.tlc [data-ok]'); if (!b) return; b.addEventListener('click', () => { const v = Object.assign({}, obj[campo] || {}); panel.querySelectorAll('.tlc [data-k]').forEach((el) => { const k = el.dataset.k; v[k] = el.type === 'checkbox' ? el.checked : el.type === 'number' ? parseFloat(el.value) : el.value; }); salvar({ [campo]: v }); }); }; }
  function painelAparelho(obj) { const G = GT(), m = mapa(); if (!G || !m) return ''; const r = G.linhaOk(m, obj.id), n = G.numeroDe(m, obj.id); const rec = obj.tipo === 'secretaria-eletronica' ? ((obj.secretaria && obj.secretaria.recados) || []) : obj.tipo === 'robo-secretaria' ? ((obj.roboSec && obj.roboSec.recados) || []) : [];
    return '<div class="map-panel-section tlc"><div class="map-panel-section-title">☎️ Linha telefônica</div><div style="font-size:12px">' + (r.ok ? '🟢 Linha OK — nº <b>' + esc(n) + '</b> (' + esc(r.central) + ')' : '🔴 Linha muda: ' + esc(r.motivo)) + '</div>'
      + (rec.length ? '<div style="font-size:12px;margin-top:4px"><b>' + rec.length + ' recado(s)</b><br>' + rec.slice(-4).reverse().map((x) => '• ' + esc(x.de) + ': ' + esc(x.texto)).join('<br>') + '</div>' : '')
      + (obj.tipo === 'secretaria-eletronica' ? '<label class="map-panel-field"><span>Mensagem de saudação</span><input data-k="mensagem" value="' + esc((obj.secretaria && obj.secretaria.mensagem) || 'Atenção, o assinante está ocupado. Deixe seu recado após o sinal.') + '"></label>' : '')
      + (obj.tipo === 'robo-secretaria' ? '<label class="map-panel-field"><span>Empresa</span><input data-k="empresa" value="' + esc((obj.roboSec && obj.roboSec.empresa) || 'Empresa Modelo') + '"></label>' : '')
      + '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px"><button type="button" class="btn btn-primary btn-sm" data-ligar>🔌 Ligar à central</button>' + (obj.tipo !== 'robo-secretaria' ? '<button type="button" class="btn btn-sm" data-usar>☎️ Usar (discar)</button>' : '') + (obj.tipo === 'secretaria-eletronica' || obj.tipo === 'robo-secretaria' ? '<button type="button" class="btn btn-sm" data-salvar>Salvar</button>' : '') + '</div></div>'; }
  function wireAparelho(panel, obj, ctx, salvar) { const q = (s) => panel.querySelector('.tlc ' + s); q('[data-ligar]') && q('[data-ligar]').addEventListener('click', () => { const r = GT() && GT().ligarACentral(obj.id); if (r && r.ok) salvar({}); }); q('[data-usar]') && q('[data-usar]').addEventListener('click', () => abrirDiscador(obj)); q('[data-salvar]') && q('[data-salvar]').addEventListener('click', () => { const campo = obj.tipo === 'robo-secretaria' ? 'roboSec' : 'secretaria', v = Object.assign({}, obj[campo] || {}); panel.querySelectorAll('.tlc [data-k]').forEach((el) => { v[el.dataset.k] = el.value; }); salvar({ [campo]: v }); }); }
  function painelCentral(obj) { const G = GT(), m = mapa(); if (!G || !m) return ''; const T = m.telefonia || { fios: [] }, linhas = (m.objects || []).filter((o) => G.ehAparelhoFixo(o) && G.linhaOk(m, o.id).centralObj && G.linhaOk(m, o.id).centralObj.id === obj.id); return '<div class="map-panel-section tlc"><div class="map-panel-section-title">☎️ Central telefônica</div><div style="font-size:12px">' + linhas.length + ' linha(s) ativa(s) · ' + T.fios.length + ' fio(s) na rede</div><label class="map-panel-field"><span>Prefixo</span><input data-k="prefixo" value="' + esc((obj.central && obj.central.prefixo) || '') + '" placeholder="ex.: 3201"></label><div style="display:flex;gap:4px"><button type="button" class="btn btn-primary btn-sm" data-ok>Aplicar</button><button type="button" class="btn btn-sm" data-painel>🖥️ Painel da central</button></div></div>'; }
  function wireCentral(panel, obj, ctx, salvar) { wireCampos('central')(panel, obj, ctx, salvar); const b = panel.querySelector('.tlc [data-painel]'); if (b) b.addEventListener('click', () => { if (window.CentralTelefonicaUI) CentralTelefonicaUI.abrir(obj.id); }); }
  function painelReceptor(obj) { const G = GT(), m = mapa(); if (!G || !m) return ''; const banda = obj.tipo === 'tv-receptor' ? 'tv' : 'radio', l = G.frequenciasEm(m, obj.x, obj.y, banda === 'tv' ? 'tv' : null), r = obj.receptor || {}; return '<div class="map-panel-section tlc"><div class="map-panel-section-title">' + (banda === 'tv' ? '📺 Canais' : '📻 Estações') + ' que alcançam este lugar</div>' + (l.length ? l.map((x) => '<div style="font-size:12px">' + (r.estacao === x.id ? '▶ ' : '') + esc(x.nome) + ' — ' + x.freq + ' ' + x.unidade + (x.canal ? ' (canal ' + x.canal + ')' : '') + '</div>').join('') : '<div style="font-size:12px">Nenhuma emissora alcança este ponto (só chiado).</div>') + '<div style="display:flex;gap:4px;margin-top:4px"><button type="button" class="btn btn-primary btn-sm" data-onoff>' + (r.ligado ? '⏻ Desligar' : '⏻ Ligar') + '</button><button type="button" class="btn btn-sm" data-prox>⏭ Próxima</button></div></div>'; }
  function wireReceptor(panel, obj, ctx, salvar) { const q = (s) => panel.querySelector('.tlc ' + s); q('[data-onoff]') && q('[data-onoff]').addEventListener('click', () => { RX.alternar(obj.id); salvar({}); }); q('[data-prox]') && q('[data-prox]').addEventListener('click', () => { RX.proxima(obj.id); salvar({}); }); }

  reg('erb', 'ERB — torre de celular (estação rádio-base)', 'autoportante', ERB, { naoApoio: true, semEmpilhar: true, painelExtra: painelERB, wireExtra: wireCampos('telecom') });
  reg('emissora-tv', 'Emissora de TV (torre + transmissor)', 'torre_autoportante', TV, { naoApoio: true, semEmpilhar: true, painelExtra: painelEmissora, wireExtra: wireCampos('emissora') });
  reg('emissora-radio', 'Emissora de rádio (FM, AM ou comunitária)', 'fm_torre', RADIO, { naoApoio: true, semEmpilhar: true, painelExtra: painelEmissora, wireExtra: wireCampos('emissora') });
  reg('central-telefonica', 'Central telefônica (a relé, crossbar, digital ou estação)', 'passo_a_passo', CENTRAL, { semEmpilhar: true, painelExtra: painelCentral, wireExtra: wireCentral });
  reg('tomada-telefone', 'Tomada telefônica (RJ11)', 'padrao', { padrao: { rotulo: 'Tomada telefônica RJ11 de parede', w: 0.08, d: 0.03, h: 0.08, build(P, c) { const K = c.K; P.caixa(0.08, 0.08, 0.02, 0, 0.04, 0, K.pintado(0xf5f5f4), { r: 0.006 }); P.caixa(0.016, 0.012, 0.006, 0, 0.04, 0.011, K.pintado(0x1f2937)); } } }, { semEmpilhar: true });
  reg('telefone', 'Telefone fixo', 'mesa_disco', TELEFONE, { painelExtra: painelAparelho, wireExtra: wireAparelho });
  reg('secretaria-eletronica', 'Secretária eletrônica', 'fita', SECRETARIA, { painelExtra: painelAparelho, wireExtra: wireAparelho });
  reg('robo-secretaria', 'Robô secretária eletrônica (atendimento)', 'padrao', { padrao: { rotulo: 'Robô secretária numa mesa de atendimento (com telefone)', w: 1.6, d: 1.2, h: 1.5, build(P, c) { const K = c.K; P.caixa(1.4, 0.04, 0.7, 0, 0.75, -0.2, K.madeira(0xd6c4a8, 'mdf')); P.caixa(1.4, 0.72, 0.03, 0, 0.37, -0.53, K.madeira(0xd6c4a8, 'mdf')); [-0.68, 0.68].forEach((x) => P.caixa(0.04, 0.72, 0.66, x, 0.37, -0.2, K.madeira(0xd6c4a8, 'mdf'))); P.caixa(0.2, 0.06, 0.22, 0.4, 0.8, -0.25, K.pintado(0x374151)); P.caixa(0.36, 0.22, 0.02, -0.2, 0.92, -0.4, K.pintado(0x111827)); P.caixa(0.05, 0.08, 0.02, -0.2, 0.8, -0.415, K.pintado(0x111827)); P.caixa(0.16, 0.012, 0.12, -0.2, 0.776, -0.4, K.pintado(0x111827));   /* monitor com pé */ P.add(new P.T.PlaneGeometry(0.6, 0.1), placaTex(K, 'ATENDIMENTO', '#1e3a8a'), 0, 0.6, 0.165); P.caixa(0.46, 0.06, 0.44, 0, 0.46, 0.35, K.tecido(0x1f2937)); P.cil(0.03, 0.03, 0.42, 0, 0.23, 0.35, K.metal(0x374151), { seg: 6 }); P.sub(0.4, 0.8315, -0.25, { parte: 'luz' }, (Q) => Q.esfera(0.006, 0, 0, 0, K.emissor(0xef4444, 2), { seg: 6, segV: 4 })); }, depois: depoisRobo } }, { painelExtra: painelAparelho, wireExtra: wireAparelho });
  reg('smartphone', 'Celular (smartphone com SO próprio)', 'padrao', SMART, { painelExtra: (obj) => '<div class="map-panel-section tlc"><div class="map-panel-section-title">📱 Celular</div><div style="font-size:12px">Nº ' + esc(GT() ? GT().numeroDe(mapa(), obj.id) : '') + ' · ' + (((obj.celular && obj.celular.apps) || []).length || 'apps padrão') + '</div><button type="button" class="btn btn-primary btn-sm" data-usar>📱 Usar o celular</button></div>', wireExtra: (panel, obj) => { const b = panel.querySelector('.tlc [data-usar]'); if (b) b.addEventListener('click', () => { if (window.PhoneOS) PhoneOS.abrir(obj.id); }); } });
  reg('radio-receptor', 'Aparelho de rádio', 'valvulado', RADIOREC, { painelExtra: painelReceptor, wireExtra: wireReceptor });
  reg('tv-receptor', 'Aparelho de TV', 'led', TVREC, { painelExtra: painelReceptor, wireExtra: wireReceptor });
  reg('armario-telecom', 'Armário de telecom de rua (OLT/DSLAM)', 'padrao', { padrao: { rotulo: 'Armário de rua 1,6 × 0,6 m (fibra e par metálico)', w: 1.6, d: 0.6, h: 1.5, build(P, c) { const K = c.K; /* [378ª] era uma caixa maciça: agora são duas portas que abrem (E), com as bandejas de fibra e o bloco de pares por dentro */
      const vd = K.pintado(0x4d7c0f), pr = K.plastico(0x1f2937, 0.5), az = K.plastico(0x2563eb, 0.5); P.caixa(1.6, 1.4, 0.02, 0, 0.75, -0.29, vd); [-1, 1].forEach((s) => { P.caixa(0.02, 1.4, 0.56, s * 0.79, 0.75, 0, vd); P.caixa(1.56, 0.02, 0.56, 0, s > 0 ? 1.44 : 0.11, 0, vd); }); P.caixa(0.03, 1.3, 0.5, 0, 0.775, -0.03, vd);
      P.caixa(1.64, 0.06, 0.64, 0, 1.48, 0, K.pintado(0x3f6212));
      for (let i = 0; i < 6; i++) { P.caixa(0.66, 0.045, 0.34, -0.405, 0.3 + i * 0.17, -0.1, pr); for (let j = 0; j < 4; j++) P.caixa(0.09, 0.02, 0.008, -0.64 + j * 0.15, 0.3 + i * 0.17, 0.073, az); }   /* bandejas de fibra (OLT) com os conectores */
      P.caixa(0.6, 1.1, 0.03, 0.4, 0.75, -0.26, K.metal(0xc0c4c8, 0.4)); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) P.caixa(0.15, 0.17, 0.05, 0.22 + j * 0.18, 0.32 + i * 0.21, -0.22, K.plastico(j % 2 ? 0xf3f4f6 : 0xe5e7eb, 0.6));   /* blocos de pares metálicos */
      [-0.7, -0.6, 0.6, 0.7].forEach((x, i) => P.tubo([[x, 0.12, -0.15], [x, 0.7, -0.17], [x * 0.92, 1.3, -0.2]], 0.012, i % 2 ? K.borracha() : K.plastico(0xf59e0b, 0.6), { seg: 6 }));
      [-1, 1].forEach((s) => P.sub(s * 0.79, 0, 0.29, { movel: { chave: 'porta' + s, tipo: 'porta', eixo: 'y', angulo: s * 1.9, rotulos: ['abrir a porta', 'fechar a porta'] } }, (Q) => { Q.caixa(0.785, 1.33, 0.02, -s * 0.395, 0.775, 0, vd); Q.caixa(0.02, 0.14, 0.02, -s * 0.74, 0.8, 0.018, pr); if (s < 0) for (let k = 0; k < 8; k++) Q.caixa(0.5, 0.02, 0.01, 0.39, 0.4 + k * 0.08, 0.014, K.pintado(0x365314)); else Q.add(new P.T.PlaneGeometry(0.5, 0.12), placaTex(K, 'TELECOM', '#1a2e05'), -0.39, 1.2, 0.0115); })); P.caixa(1.7, 0.1, 0.7, 0, 0.05, 0, K.pintado(0x9ca3af)); } } }, { semEmpilhar: true });

  /* robô secretária: humanoide sentado com fone de cabeça; anima conforme a fila de tarefas */
  const _robos = new Map();
  function depoisRobo(g, c) { if (c.wf || !window.Humanoide) return; const H = Humanoide.criar(c.T, { papel: 'operario' }); H.g.position.set(0, 0.0, 0.32); H.g.rotation.y = Math.PI; H.g.scale.setScalar(0.95); g.add(H.g); const fone = new c.T.Mesh(new c.T.TorusGeometry(0.1, 0.012, 6, 16, Math.PI), new c.T.MeshStandardMaterial({ color: 0x111827 })); fone.position.set(0, 1.62, 0.32); g.add(fone); _robos.set(c.obj.id, { H, g, obj: c.obj }); }

  /* ═════════════════════════════ receptores (rádio/TV) ═════════════════════════════ */
  const RX = {
    _rt: new Map(),
    /* [377ª] usados pelo controle remoto: emissoras que chegam ao aparelho, a tela dele (mostrador) e o volume do som que está tocando */
    lista(id) { const m = mapa(), o = (m.objects || []).find((q) => q.id === id); return o ? GT().frequenciasEm(m, o.x, o.y, o.tipo === 'tv-receptor' ? 'tv' : null) : []; }, telaDe(id) { return _telas.get(id) || null; }, volume(id, v) { const a = RX._rt.get(id); if (a && a.som && a.som.setVolume) try { a.som.setVolume(v); } catch (e) { /* ignora */ } },
    alternar(id) { const m = mapa(), o = (m.objects || []).find((q) => q.id === id); if (!o) return; const r = Object.assign({}, o.receptor || {}); r.ligado = !r.ligado; if (!r.estacao) { const l = GT().frequenciasEm(m, o.x, o.y, o.tipo === 'tv-receptor' ? 'tv' : null); r.estacao = l[0] ? l[0].id : null; } GT()._gravar(id, { receptor: r }); RX.aplicar(id); },
    proxima(id) { const m = mapa(), o = (m.objects || []).find((q) => q.id === id); if (!o) return; const l = GT().frequenciasEm(m, o.x, o.y, o.tipo === 'tv-receptor' ? 'tv' : null); if (!l.length) { if (o.tipo === 'tv-receptor' && window.CRTFuncional) { const C = CRTFuncional, L = C.CANAIS, i = L.indexOf(C.canalDe(o)), n = L[(i + 1) % L.length]; const r2 = Object.assign({}, o.receptor || {}, { ligado: true }); GT()._gravar(id, { canalNum: n.n, receptor: r2 }); const tt = _telas.get(id); if (tt) { tt.tOsd = performance.now(); tt._q = -1; } } return; } const r = Object.assign({}, o.receptor || {}), i = l.findIndex((x) => x.id === r.estacao); r.estacao = l[(i + 1) % l.length].id; r.ligado = true; GT()._gravar(id, { receptor: r }); RX.aplicar(id); },
    aplicar(id) { const m = mapa(), o = (m.objects || []).find((q) => q.id === id); const a = RX._rt.get(id); if (a && a.som) { a.som.parar(); a.som = null; } if (!o || !(o.receptor && o.receptor.ligado)) { RX._rt.set(id, Object.assign(a || {}, { som: null })); return; } const l = GT().frequenciasEm(m, o.x, o.y, o.tipo === 'tv-receptor' ? 'tv' : null), est = l.find((x) => x.id === o.receptor.estacao) || null; const som = window.BroadcastManager ? BroadcastManager.tocarReceptor(id, est) : null; RX._rt.set(id, Object.assign(a || {}, { som, est })); },
  };
  window.Receptores = RX;

  /* ═════════════════════════════ por quadro: relés, LEDs, balizas, telas de TV, toque ═════════════════════════════ */
  const _telas = new Map();
  function telaTV(T, id) { let t = _telas.get(id); if (t) return t; const cv = document.createElement('canvas'); cv.width = 320; cv.height = 180; const tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; t = { cv, tx, mat: new T.MeshBasicMaterial({ map: tx }), f: 0 }; _telas.set(id, t); return t; }
  function desenharTV(t, est, liga, o) {
    const g = t.cv.getContext('2d'), W = 320, H = 180; t.f++;
    if (!liga) { g.fillStyle = '#05070a'; g.fillRect(0, 0, W, H); t.tx.needsUpdate = true; return; }
    /* [324ª] "A troca de canal não está funcionando na TV Smart": sem emissoras no mapa a tela ficava só no chuvisco e "próximo canal" não
       fazia nada. Agora a TV LED/smart mostra os canais do app (2, 4, 7, 9, 11 — os mesmos da TV de tubo), imagem limpa (digital), com
       barras laterais (4:3 numa tela 16:9) e o número do canal ao trocar. */
    if (!est && o && window.CRTFuncional && CRTFuncional.conteudoTv) {
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
      g.save(); g.translate(40, 0); g.scale(240 / 256, 180 / 192); try { CRTFuncional.conteudoTv(g, 256, 192, o, performance.now(), t); } catch (e) { /* ignora */ } g.restore();
      t.tx.needsUpdate = true; return;
    }
    if (!est) { const im = g.createImageData(W, H); for (let i = 0; i < im.data.length; i += 4) { const v = Math.random() * 255; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255; } g.putImageData(im, 0, 0); t.tx.needsUpdate = true; return; }
    const BM = window.BroadcastManager, ms = BM ? BM.manchetes(5) : [], hue = (hashS(est.nome) % 360);
    const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, 'hsl(' + hue + ',55%,22%)'); gr.addColorStop(1, 'hsl(' + ((hue + 40) % 360) + ',55%,12%)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = '#fff'; g.font = 'bold 16px system-ui'; g.fillText(est.nome, 12, 24); g.font = '11px system-ui'; g.fillText('canal ' + (est.canal || '') + ' · AO VIVO', 12, 40);
    const k = Math.floor(t.f / 40) % Math.max(1, ms.length); g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(12, 56, W - 24, 70); g.fillStyle = '#fde68a'; g.font = 'bold 13px system-ui'; wrap(g, ms[k] ? ms[k].titulo : 'Programação da emissora', 20, 78, W - 40, 16);
    for (let i = 0; i < 6; i++) { const h = 10 + 30 * Math.abs(Math.sin(t.f * 0.08 + i)); g.fillStyle = 'hsl(' + ((hue + i * 30) % 360) + ',70%,55%)'; g.fillRect(W - 90 + i * 12, 150 - h, 8, h); }
    g.fillStyle = '#b91c1c'; g.fillRect(0, H - 20, W, 20); g.fillStyle = '#fff'; g.font = 'bold 11px system-ui'; const txt = ms.map((x) => x.titulo).join('   •   '), off = (t.f * 2) % (txt.length * 6 + W); g.fillText(txt, W - off, H - 6);
    /* [377ª] mostrador do controle remoto: número do canal e volume */
    const ag = performance.now(); if (ag - (t.tOsd || 0) < 2200 && o) { const L = RX.lista(o.id), i = L.findIndex((x) => x.id === est.id); g.fillStyle = 'rgba(80,255,120,.95)'; g.font = 'bold 24px monospace'; g.textAlign = 'right'; g.fillText(String(i + 1).padStart(2, '0'), W - 12, 26); g.textAlign = 'left'; }
    if (ag - (t.tVol || 0) < 1800 && o) { const v = o.volume != null ? +o.volume : 18; g.fillStyle = 'rgba(80,255,120,.95)'; g.font = 'bold 13px monospace'; g.fillText('VOL', 14, 148); for (let i = 0; i < 20; i++) g.fillRect(48 + i * 7, 138, 5, i < v ? 12 : 2); }
    t.tx.needsUpdate = true;
  }
  const hashS = (s) => { let h = 0; for (let i = 0; i < String(s).length; i++) h = (h * 31 + String(s).charCodeAt(i)) >>> 0; return h; };
  function wrap(g, txt, x, y, w, lh) { const ws = String(txt).split(' '); let l = ''; ws.forEach((p) => { if (g.measureText(l + p).width > w) { g.fillText(l, x, y); y += lh; l = ''; } l += p + ' '; }); g.fillText(l, x, y); }
  let _tQ = 0;
  const TIPOS_TEL = new Set(['erb', 'emissora-tv', 'emissora-radio', 'central-telefonica', 'telefone', 'secretaria-eletronica', 'robo-secretaria', 'tv-receptor', 'radio-receptor']);   /* [241ª] únicos tipos que este laço anima */
  function quadro(dt, view, eng) {
    if (!eng || !eng._group) return; _tQ += dt || 0.016; const m = view._map, G = GT(); if (!m || !G) return;
    const noite = !!(window.TimeManager && TimeManager.estado && TimeManager.estado.noite), pisca = Math.floor(performance.now() / 700) % 2 === 0;
    /* [241ª] antes: para CADA nó de topo com odTipo (quase todo objeto detalhado) procurava o objeto no mapa com find (23 mil) — 3,8 s por
       quadro no campus — e nem usava o resultado. Agora: só os nós dos tipos de telecom, lista refeita quando a cena muda. */
    const fs = eng._group.children, sig = fs.length; let LT = quadro._l;
    if (!LT || LT.g !== eng._group || LT.sig !== sig || LT.nos.some((n) => n.parent !== eng._group)) { LT = quadro._l = { g: eng._group, sig, nos: fs.filter((g) => g.userData && TIPOS_TEL.has(g.userData.odTipo)) }; }
    LT.nos.forEach((g) => {
      const tp = g.userData && g.userData.odTipo; if (!tp) return;
      if (tp === 'erb' || tp === 'emissora-tv' || tp === 'emissora-radio') { g.children.forEach((x) => { if (x.userData && /^baliza/.test(x.userData.parte || '')) x.visible = noite && pisca; }); return; }
      if (tp === 'central-telefonica') { const ref = refDe(g); if (!ref) return; const n = G.consumirReles(ref.id), ativas = G.ativasNaCentral(m, ref.id); g.children.forEach((x) => { const p = x.userData && x.userData.parte || ''; if (/^rele:/.test(p)) { if (n || ativas) { const k = +p.split(':')[1]; if ((k + Math.floor(_tQ * 12)) % 5 < (ativas ? 2 : 1) + (n ? 1 : 0)) x.rotation.z = (x.rotation.z || 0) + 0.6; } } else if (/^led:/.test(p)) x.visible = (+p.split(':')[1]) < ativas * 2 + (n ? 1 : 0) || (/digital|estacao/.test(g.userData.odModelo) && pisca); }); return; }
      if (tp === 'telefone' || tp === 'secretaria-eletronica' || tp === 'robo-secretaria') { const ref = refDe(g); if (!ref) return; const tocando = [...G.chamadas.values()].some((ch) => ch.para === ref.id && ch.fase === 'chamando'); const rec = tp === 'secretaria-eletronica' ? ((ref.secretaria && ref.secretaria.recados) || []).some((r) => !r.ouvido) : false; g.children.forEach((x) => { const p = x.userData && x.userData.parte; if (p === 'luz') x.visible = tocando ? pisca : true; if (p === 'ledRec') x.visible = rec ? pisca : false; if (p === 'fone' && tp !== 'robo-secretaria') { const emUso = [...G.chamadas.values()].some((ch) => (ch.de === ref.id || (ch.para === ref.id && ch.fase === 'conversando')) && ch.fase !== 'encerrada'); x.position.y = (x.userData._y0 == null ? (x.userData._y0 = x.position.y) : x.userData._y0) + (emUso ? 0.12 : tocando ? 0.004 * Math.sin(performance.now() / 30) : 0); } }); if (tp === 'robo-secretaria') { const R = _robos.get(ref.id); if (R) { const t = G.roboTarefaAtual(ref.id); R.H.tocar(t ? (t.tipo === 'anotar' ? 'trabalhar' : 'olhar') : 'parado'); R.H.mixer.update(dt || 0.016); } } return; }
      if (tp === 'tv-receptor') { const ref = refDe(g); if (!ref) return; const tela = g.children.find((x) => x.userData && x.userData.parte === 'tela'); if (!tela) return; const t = telaTV(eng.THREE, ref.id), rt = RX._rt.get(ref.id); if (ref.receptor && ref.receptor.ligado && (!rt || rt.som == null) && !(rt && rt._tentou)) { RX.aplicar(ref.id); (RX._rt.get(ref.id) || {})._tentou = true; } const msh = tela.children[0]; if (msh && msh.material !== t.mat) msh.material = t.mat; if (Math.floor(_tQ * 8) !== t._q) { t._q = Math.floor(_tQ * 8); desenharTV(t, rt && rt.est, !!(ref.receptor && ref.receptor.ligado), ref); } return; }
      if (tp === 'radio-receptor') { const ref = refDe(g); if (!ref) return; const rt = RX._rt.get(ref.id); if (ref.receptor && ref.receptor.ligado && !rt) RX.aplicar(ref.id); g.children.forEach((x) => { const p = x.userData && x.userData.parte; if (p === 'luz') x.visible = !!(ref.receptor && ref.receptor.ligado); if (p === 'ponteiro' && rt && rt.est) x.position.x = (x.userData._x0 == null ? (x.userData._x0 = x.position.x) : x.userData._x0) + ((rt.est.freq % 20) / 20 - 0.5) * 0.08; }); }
    });
  }
  function refDe(g) { if (g.userData && g.userData.pick && g.userData.pick.ref) return g.userData.pick.ref; let r = null; g.traverse((x) => { if (!r && x.userData && x.userData.pick && x.userData.pick.ref) r = x.userData.pick.ref; }); return r; }
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro);

  /* ═════════════════════════════ discador (telefone fixo) ═════════════════════════════ */
  let _disc = null;
  function abrirDiscador(obj) {
    if (_disc) _disc.remove(); const G = GT(), m = mapa(); if (!G || !m) return; const d = _disc = document.createElement('div');
    d.style.cssText = 'position:fixed;right:18px;bottom:90px;z-index:9999;width:250px;background:#1f2937;color:#f9fafb;border-radius:14px;padding:12px;font:13px system-ui;box-shadow:0 10px 30px rgba(0,0,0,.4)';
    const r = G.linhaOk(m, obj.id), n = G.numeroDe(m, obj.id), contatos = (m.objects || []).filter((o) => o.id !== obj.id && (G.ehAparelhoFixo(o) || G.ehCelular(o))).map((o) => ({ o, n: G.numeroDe(m, o.id) })).filter((x) => x.n);
    d.innerHTML = '<div style="display:flex;justify-content:space-between;align-items:center"><b>☎️ ' + esc(obj.nome || 'Telefone') + '</b><button data-x style="background:none;border:0;color:#fff;font-size:16px;cursor:pointer">✕</button></div><div style="font-size:11px;opacity:.8">' + (r.ok ? 'Meu nº ' + esc(n) : '🔴 ' + esc(r.motivo)) + '</div><input data-num style="width:100%;box-sizing:border-box;margin:8px 0;padding:8px;font-size:18px;text-align:center;border-radius:8px;border:0" placeholder="número"><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px">' + '123456789*0#'.split('').map((k) => '<button data-k="' + k + '" style="padding:9px;border-radius:8px;border:0;background:#374151;color:#fff;font-size:16px;cursor:pointer">' + k + '</button>').join('') + '</div><div style="display:flex;gap:6px;margin-top:8px"><button data-ch style="flex:1;padding:8px;border:0;border-radius:8px;background:#16a34a;color:#fff;font-weight:700;cursor:pointer">📞 Chamar</button><button data-fim style="flex:1;padding:8px;border:0;border-radius:8px;background:#dc2626;color:#fff;font-weight:700;cursor:pointer">Desligar</button></div><div data-st style="margin-top:8px;font-size:12px;min-height:18px"></div><div data-rec style="display:none;margin-top:6px"><input data-txt style="width:100%;box-sizing:border-box;padding:6px;border-radius:6px;border:0" placeholder="Fale seu recado (digite)…"><button data-env style="margin-top:4px;width:100%;padding:6px;border:0;border-radius:6px;background:#2563eb;color:#fff;cursor:pointer">Deixar recado</button></div><div style="margin-top:8px;font-size:11px;opacity:.85;max-height:90px;overflow:auto">' + contatos.map((c) => '<div data-c="' + esc(c.n) + '" style="cursor:pointer;padding:2px 0">👤 ' + esc(c.o.nome || c.o.tipo) + ' — ' + esc(c.n) + '</div>').join('') + '</div>';
    document.body.appendChild(d); const q = (s) => d.querySelector(s); let ch = null;
    d.addEventListener('keydown', (e) => e.stopPropagation());
    d.addEventListener('click', (e) => { const k = e.target.closest('[data-k]'); if (k) { q('[data-num]').value += k.dataset.k; GT().SOM && G.SOM && null; } const c = e.target.closest('[data-c]'); if (c) q('[data-num]').value = c.dataset.c; });
    const st = (txt) => { q('[data-st]').textContent = txt; };
    const FASES = { discando: '🔄 Discando… (os relés da central estão comutando)', chamando: '🔔 Chamando…', conversando: '🗣️ Em conversa', ocupado: '⛔ Ocupado', secretaria: '📼 Secretária eletrônica atendeu', robo: '🤖 O robô secretária atendeu', muda: '🔇 Linha muda', 'destino-mudo': '🔇 O destino está com a linha muda', inexistente: '❓ Número inexistente', 'nao-atende': '😶 Ninguém atende', 'ocupado-fim': '⛔ Ocupado — tente mais tarde', encerrada: '📴 Chamada encerrada' };
    q('[data-ch]').onclick = () => { const num = q('[data-num]').value.trim(); if (!num) return; ch = G.chamar(obj.id, num, { aoMudar(c) { st((FASES[c.fase] || c.fase) + (c.toques && c.fase === 'chamando' ? ' (' + c.toques + ' toque' + (c.toques > 1 ? 's' : '') + ')' : '') + (c.motivo ? ' — ' + c.motivo : '')); q('[data-rec]').style.display = c.gravando && /secretaria|robo/.test(c.fase) ? 'block' : 'none'; } }); };
    q('[data-fim]').onclick = () => { if (ch) G.desligar(ch.id); };
    q('[data-env]').onclick = () => { if (ch && G.deixarRecado(ch.id, q('[data-txt]').value)) { st('✅ Recado deixado.'); q('[data-rec]').style.display = 'none'; } };
    q('[data-x]').onclick = () => { if (ch) G.desligar(ch.id); d.remove(); _disc = null; };
    return d;
  }

  /* ═════════════════════════════ tecla E ═════════════════════════════ */
  function registrarE() {
    const I = window.Interacao; if (!I || !I.registrar || registrarE.feito) return; registrarE.feito = true;
    I.registrar({ id: 'celular', prioridade: 26, alvo(m) { if (!m.obj || m.obj.tipo !== 'smartphone') return null; return { rotulo: 'usar o celular', executar: () => window.PhoneOS && PhoneOS.abrir(m.obj.id) }; } });
    I.registrar({ id: 'telefone', prioridade: 26, alvo(m) { if (!m.obj || !/^(telefone|secretaria-eletronica)$/.test(m.obj.tipo)) return null; const G = GT(); const toca = G && [...G.chamadas.values()].some((ch) => ch.para === m.obj.id && ch.fase === 'chamando'); if (toca) return { rotulo: 'atender o telefone', executar: () => { const ch = G.atender(m.obj.id); if (ch) { window.speechSynthesis && window.SpeechSynthesisUtterance && GT().falar('Alô?'); } } }; if (m.obj.tipo === 'secretaria-eletronica') return { rotulo: 'ouvir os recados', executar: () => ouvirRecados(m.obj) }; return { rotulo: 'usar o telefone', executar: () => abrirDiscador(m.obj) }; } });
    I.registrar({ id: 'receptor', prioridade: 26, alvo(m) { if (!m.obj || !/^(radio-receptor|tv-receptor)$/.test(m.obj.tipo)) return null; return { rotulo: (m.obj.receptor && m.obj.receptor.ligado ? 'trocar de estação' : 'ligar o ' + (m.obj.tipo === 'tv-receptor' ? 'televisor' : 'rádio')), executar: () => { if (m.obj.receptor && m.obj.receptor.ligado) RX.proxima(m.obj.id); else RX.alternar(m.obj.id); } }; } });
    I.registrar({ id: 'central', prioridade: 26, alvo(m) { if (!m.obj || m.obj.tipo !== 'central-telefonica') return null; return { rotulo: 'abrir o painel da central', executar: () => window.CentralTelefonicaUI && CentralTelefonicaUI.abrir(m.obj.id) }; } });
  }
  function ouvirRecados(o) { const G = GT(), l = ((o.secretaria && o.secretaria.recados) || []); if (!l.length) { G.falar('Nenhum recado.'); return; } G.falar('Você tem ' + l.length + ' recado' + (l.length > 1 ? 's' : '') + '. ' + l.map((r, i) => 'Recado ' + (i + 1) + ', do número ' + r.de.split('').join(' ') + ': ' + r.texto).join('. ')); const s = Object.assign({}, o.secretaria); s.recados = l.map((r) => Object.assign({}, r, { ouvido: true })); G._gravar(o.id, { secretaria: s }); }
  registrarE(); document.addEventListener('DOMContentLoaded', registrarE); setTimeout(registrarE, 1500);
  window.ODTelecom = { abrirDiscador, ouvirRecados, ERB, TV, RADIO, CENTRAL, TELEFONE, SECRETARIA, SMART, RADIOREC, TVREC, barra, trelica, robos: _robos };
})();
