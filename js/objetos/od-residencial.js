/* =====================================================================================================================
 * js/objetos/od-residencial.js — [247ª rodada, 15/10/2026] PRÉDIO RESIDENCIAL (tipo 'residencial-predio'), objeto único com interior por
 * andar (setor). Usa o kit de edifícios (window.Kit, em od-estacionamento.js).
 *
 * Pedido (verbatim): "Prédio residencial com andares, vagas, pilares, banheiros, sistemas de esgoto, luminárias, escadas, sinalização,
 * terraço, parapeito do terraço, elevadores, cômodos dentro de cada quarto hall central por andar, janelas com vista para fora, TVs, mesas,
 * quarto, sala de estar, cozinha, portaria, câmeras, central de monitoramento, robô copeiros, serviço de lavagem."
 *
 *   • EXTERIOR fundido por material: pele com janelas (uma textura repetida por vão de 3 m × andar — as 4 fachadas usam o mesmo material, só
 *     a face de fora: de dentro se vê a cidade pelas janelas), testeiras, térreo com vitrine de vidro, portas automáticas, marquise com o nome,
 *     garagem aberta nos fundos com portão de correr, casa de máquinas/escada e caixas-d'água na cobertura, TERRAÇO com deck, pergolado,
 *     bancos, floreiras e PARAPEITO (mureta + guarda-corpo metálico), tampas da caixa de gordura, caixa de inspeção e PV da rua.
 *   • INTERIOR por ANDAR: andar da câmera completo, vizinhos ±1 só a "base" (paredes, lajes), um andar por quadro, descarte a mais de 2.
 *     Andar-tipo: HALL CENTRAL com 2 elevadores (funcionais: E no hall), escada de emergência em U com porta corta-fogo, forro modular com
 *     luminárias, câmera PTZ (gira) e domo; 4 APARTAMENTOS espelhados com hall de entrada, banheiro (vaso com caixa acoplada, pia, box com
 *     chuveiro, ralo), quarto (cama de casal, criados, guarda-roupa com etiqueta), cozinha americana (bancada, cuba, fogão, geladeira,
 *     armários), sala de jantar (mesa + 4 cadeiras — InstancedMesh), sala de estar (sofá, mesa de centro, tapete, TV com o noticiário ao
 *     vivo), janelas com vidro transparente para fora, spots no teto com INTERRUPTOR (E no hall de entrada do apartamento) e ROBÔS COPEIROS
 *     humanoides (MuseumGuideAI.GuiaRobo com fila de tarefas: cozinha → sala → quarto, bandeja na mão) no apartamento onde você está.
 *   • TÉRREO: PORTARIA com portas de vidro automáticas, balcão e porteiro-robô (E: fala), caixas de correio, sofás; CENTRAL DE MONITORAMENTO
 *     (sala de vidro) com mosaico de 4 câmeras AO VIVO (THREE.WebGLRenderTarget renderizado 2×/s só com você perto) e console com o botão
 *     de liberar o portão da garagem (E); GARAGEM com pilares, vagas, carros e o SERVIÇO DE LAVAGEM com braço robótico (E no painel ou
 *     Residencial.lavar(id)): a torre gira ao longo do carro, a escova gira e cai água.
 *   • ESGOTO: cada apartamento → tubos de queda nos shafts → coletor no teto da garagem → caixa de gordura (cozinhas) e caixa de inspeção →
 *     ramal até o PV da rua (dados em Residencial.esgoto(obj), UHC pela NBR 8160).
 * [248ª] Ligado às redes da cidade (esgoto/água pelo .esgoto(obj), energia GPE, internet). Por andar: SALA DOS DISJUNTORES (ponta oeste do hall:
 *   3 painéis com porta — iluminação, ar-condicionado, tomadas dos aptos — geral de cada subsistema; QGBT no térreo) e SALA DE TELECOM (ponta leste:
 *   rack + poço de calha no mesmo prumo; no térreo, salas na garagem com o DG da operadora). Splits por apto, TVs por apto ("SEM REDE").
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.Kit) return;
  const OD = window.ObjDet, KIT = window.Kit, TAU = Math.PI * 2, cl = KIT.cl;
  const TIPO = 'residencial-predio', PE = 3.0, LAJE = 0.22, FORRO = 2.6;
  const MODELOS = { r8: 8, r12: 12, r20: 20 };
  function cfgDe(o) {
    const c = Object.assign({ andares: MODELOS[o && o.modelo] || 12, nome: 'RESIDENCIAL JARDINS', numero: '247', cor: 'areia' }, (o && o.resid) || {});
    c.andares = Math.round(cl(+c.andares || 12, 4, 30)); c.N = c.andares; c.PE = PE; c.H = c.N * PE;
    c.W = Math.round(cl(+(o && o.largura) || 30, 27, 39) / 3) * 3; c.D = Math.round(cl(+(o && o.profundidade) || 24, 24, 30) / 3) * 3;
    return c;
  }
  const CORES = { areia: ['#d8c9ad', '#b9a888'], branca: ['#eeeae4', '#cfcac2'], terracota: ['#b8674a', '#8f4d36'], cinza: ['#9aa1a8', '#737b84'] };
  /* ─────────── planta (local: x largura, z profundidade; frente/entrada em +z) ─────────── */
  const _pl = new Map();
  function plano(c) {
    const k = c.W + 'x' + c.D; if (_pl.has(k)) return _pl.get(k);
    const W = c.W, D = c.D, uF = W / 2, vF = D / 2;
    const P = { W, D, uF, vF };
    P.elev = [-1, 1].map((s, i) => ({ n: 'E' + (i + 1), x: s * 1.5, z: 2.75, w: 2.6, d: 2.7, porta: { x: s * 1.5, z: 1.25, nx: 0, nz: -1 } }));
    P.esc = { land: [-2.9, -1.6], voo: [-1.6, 1.2], meio: [1.2, 2.9], z0: -4.15, z1: -1.3, b1: [-4.15, -2.75], b2: [-2.65, -1.3], porta: -2.25 };
    P.furos = [{ x0: P.esc.voo[0], x1: P.esc.meio[1], z0: P.esc.z0, z1: P.esc.z1 }].concat(P.elev.map((e) => ({ x0: e.x - 1.25, x1: e.x + 1.25, z0: 1.4, z1: 4.1 })));
    P.janelas = { x: [], z: [] }; for (let x = -W / 2 + 1.5; x < W / 2; x += 3) P.janelas.x.push(x); for (let z = -D / 2 + 1.5; z < D / 2; z += 3) P.janelas.z.push(z);
    /* paredes do hall/núcleo (todos os andares-tipo) */
    P.hall = [{ s: [-5.5, 1.25, 5.5, 1.25], vaos: [{ c: -4.25, w: 0.9 }, { c: 4.25, w: 0.9 }, { c: -1.5, w: 1.1 }, { c: 1.5, w: 1.1 }] }, { s: [-5.5, -1.25, 5.5, -1.25], vaos: [{ c: -4.25, w: 0.9 }, { c: 4.25, w: 0.9 }, { c: P.esc.porta, w: 1.0 }] }, { s: [-5.5, -1.25, -5.5, 1.25] }, { s: [5.5, -1.25, 5.5, 1.25] },
      { s: [0, 1.25, 0, 4.2] }, { s: [-3, 1.25, -3, 4.2] }, { s: [3, 1.25, 3, 4.2] }, { s: [-3, 4.2, 3, 4.2] }, { s: [-3, -4.2, -3, -1.25] }, { s: [3, -4.2, 3, -1.25] }, { s: [-3, -4.2, 3, -4.2] }];
    /* paredes internas de um apartamento (u, v) — espelhado por (sx, sz) */
    P.apto = [{ u: 5.5, v0: 1.25, v1: 4.2 }, { v: 4.2, u0: 5.5, u1: 8.5, vaos: [{ c: 6.2, w: 0.8 }] }, { u: 8.5, v0: 0, v1: 6.5, vaos: [{ c: 5.4, w: 0.85 }] }, { v: 6.5, u0: 8.5, u1: uF }, { u: 3, v0: 4.2, v1: vF, vaos: [{ c: 6.3, w: 2.6 }] }];
    P.mestras = [{ s: [0, 4.2, 0, vF] }, { s: [0, -4.2, 0, -vF] }, { s: [5.5, 0, uF, 0] }, { s: [-5.5, 0, -uF, 0] }];
    P.pilaresGar = []; [-7.5, 4.5, 10.5].forEach((x) => { if (Math.abs(x) < W / 2 - 1) P.pilaresGar.push([x, -6.6]); });
    P.vagas = []; for (let x = -W / 2 + 6.6; x < W / 2 - 7.5; x += 2.5) P.vagas.push({ x, z: -D / 2 + 2.9 });
    P.lavagem = { x: -W / 2 + 3.2, z: -D / 2 + 3.4 }; P.portao = { x0: W / 2 - 6.6, x1: W / 2 - 0.6 };
    P.cftv = { x0: 5.2, x1: W / 2 - 0.2, z0: 4.6, z1: D / 2 - 0.2 };
    _pl.set(k, P); return P;
  }
  const yA = (k) => (k === 0 ? 0.02 : k * PE);
  const yawDir = (dir, sx, sz) => (dir === 'v+' ? (sz > 0 ? 0 : Math.PI) : dir === 'v-' ? (sz > 0 ? Math.PI : 0) : dir === 'u+' ? sx * Math.PI / 2 : -sx * Math.PI / 2);
  const APTOS = [[-1, 1], [1, 1], [-1, -1], [1, -1]];
  const nomeApto = (k, i) => (k * 10 + i + 1);

  /* ─────────── texturas ─────────── */
  function texFachada(T, cor) {
    const C = CORES[cor] || CORES.areia;
    return KIT.tex(T, 'res_fach_' + cor, 192, 192, (g, w, h) => {
      g.fillStyle = C[0]; g.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { g.fillStyle = 'rgba(0,0,0,' + (Math.random() * 0.05) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
      const x0 = w * 0.2, x1 = w * 0.8, yT = h * (1 - 2.4 / 3), yB = h * (1 - 0.9 / 3);
      const gr = g.createLinearGradient(0, yT, w, yB); gr.addColorStop(0, '#5f86a6'); gr.addColorStop(0.5, '#23384d'); gr.addColorStop(1, '#6d93b2'); g.fillStyle = gr; g.fillRect(x0, yT, x1 - x0, yB - yT);
      g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.moveTo(x0 + 10, yT); g.lineTo(x0 + 45, yT); g.lineTo(x0 + 15, yB); g.lineTo(x0, yB); g.closePath(); g.fill();
      g.fillStyle = '#e5e7eb'; g.fillRect(x0 - 3, yT - 3, x1 - x0 + 6, 4); g.fillRect(x0 - 3, yB, x1 - x0 + 6, 6); g.fillRect(x0 - 3, yT, 4, yB - yT); g.fillRect(x1 - 1, yT, 4, yB - yT); g.fillRect((x0 + x1) / 2 - 1, yT, 3, yB - yT);
      g.fillStyle = C[1]; g.fillRect(0, h - 10, w, 10);
    });
  }
  const texPiso = (T, nome, base, linhas, esc) => KIT.tex(T, 'res_' + nome, 128, 128, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); for (let i = 0; i < 500; i++) { g.fillStyle = 'rgba(0,0,0,' + Math.random() * 0.06 + ')'; g.fillRect(Math.random() * w, Math.random() * h, 3, 1); } g.strokeStyle = linhas; g.lineWidth = 2; for (let i = 0; i <= esc; i++) { g.beginPath(); g.moveTo(0, i * h / esc); g.lineTo(w, i * h / esc); g.stroke(); if (nome !== 'lam') { g.beginPath(); g.moveTo(i * w / esc, 0); g.lineTo(i * w / esc, h); g.stroke(); } } if (nome === 'lam') for (let i = 0; i < esc; i++) { g.beginPath(); g.moveTo(((i * 37) % w), i * h / esc); g.lineTo(((i * 37) % w), (i + 1) * h / esc); g.stroke(); } });
  const texForro = (T) => KIT.tex(T, 'res_forro', 256, 128, (g, w, h) => { g.fillStyle = '#ecebe6'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(0,0,0,0.14)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); g.strokeRect(0, 0, w / 2, h); g.fillStyle = '#fffbea'; g.fillRect(w * 0.06, h * 0.38, w * 0.38, h * 0.24); });
  /** noticiário (TV): canvas dinâmico por motor, redesenhado 1×/s enquanto algum interior residencial estiver montado */
  function telaNoticias(eng) {
    if (eng._residencialPredioTv) return eng._residencialPredioTv; const T = eng.THREE, D = KIT.display(T, 384, 216, '#0b1e3f'); D.mat.userData.odCompartilhado = true; eng._residencialPredioTv = D; D.t = 0; return D;
  }
  function desenharNoticias(D) {
    const g = D.g2, w = D.cv.width, h = D.cv.height, BM = window.BroadcastManager, ms = BM && BM.manchetes ? (BM.manchetes(4) || []).map((x) => x.titulo) : [], hora = window.TimeManager && TimeManager.horaTexto ? TimeManager.horaTexto() : new Date().toLocaleTimeString('pt-BR').slice(0, 5);
    const lista = ms.length ? ms : ['Prefeitura inaugura novo edifício-garagem no centro', 'Lavanderias comerciais adotam dosagem automática', 'Tempo firme na cidade, máxima de 27 °C', 'Robôs copeiros chegam aos condomínios'];
    const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#0b1e3f'); gr.addColorStop(1, '#1e3a8a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#dc2626'; g.fillRect(0, 0, w, 34); g.fillStyle = '#fff'; g.font = 'bold 20px system-ui,Arial'; g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillText('HORA DO NOTICIÁRIO', 10, 18); g.textAlign = 'right'; g.fillText(hora, w - 10, 18);
    const i = Math.floor(Date.now() / 5000) % lista.length; g.textAlign = 'left'; g.font = 'bold 22px system-ui,Arial'; const pal = String(lista[i]).split(' '); let l = '', y = 80; pal.forEach((p) => { if (g.measureText(l + p).width > w - 30) { g.fillText(l, 14, y); y += 28; l = ''; } l += p + ' '; }); g.fillText(l, 14, y);
    g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(0, h - 30, w, 30); g.fillStyle = '#0b1e3f'; g.font = '15px system-ui'; const tk = lista.join('   •   '), off = (Date.now() / 25) % (g.measureText(tk).width + w); g.fillText(tk, w - off, h - 15);
    g.fillStyle = '#22c55e'; g.beginPath(); g.arc(w - 18, 52, 6, 0, TAU); g.fill(); D.tex.needsUpdate = true;
  }

  /* ─────────── EXTERIOR ─────────── */
  function construir(P, c) {
    const { T, K, obj, engine } = c, cf = cfgDe(obj), PL = plano(cf), W = cf.W, D = cf.D, N = cf.N, H = cf.H, C = CORES[cf.cor] || CORES.areia;
    const fach = engine ? KIT.mat(engine, 'residencial_fach_' + cf.cor, (T3) => new T3.MeshStandardMaterial({ map: texFachada(T3, cf.cor), roughness: 0.6, metalness: 0.05 })) : K.pintado(C[0]);
    const band = K.pintado(parseInt(C[1].slice(1), 16)), conc = K.pintado(0xb8b4ab), escuro = K.pintado(0x30363d), metal = K.metal(0x9aa3ad, 0.35), vidro = K.vidro(0xa9c6d8, 0.3);
    /* pele com janelas, do 1º andar à cobertura (só a face de fora) */
    const hP = H - PE; [[W, 0, D / 2, 0], [W, 0, -D / 2, Math.PI], [D, W / 2, 0, Math.PI / 2], [D, -W / 2, 0, -Math.PI / 2]].forEach(([w, x, z, ry]) => P.add(KIT.uvEscala(new T.PlaneGeometry(w, hP), w / 3, N - 1), fach, x, PE + hP / 2, z, { ry }));
    for (let k = 1; k <= N; k++) { const y = k * PE; P.caixa(W + 0.14, 0.14, 0.07, 0, y, D / 2 + 0.035, band); P.caixa(W + 0.14, 0.14, 0.07, 0, y, -D / 2 - 0.035, band); P.caixa(0.07, 0.14, D, W / 2 + 0.035, y, 0, band); P.caixa(0.07, 0.14, D, -W / 2 - 0.035, y, 0, band); }
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => P.caixa(0.4, H + 0.6, 0.4, sx * (W / 2 - 0.1), (H + 0.6) / 2, sz * (D / 2 - 0.1), band));
    /* TÉRREO: vitrine da portaria (frente), paredes laterais, garagem aberta nos fundos */
    [[-W / 2, -1.2], [1.2, W / 2]].forEach(([a, b]) => { P.add(new T.PlaneGeometry(b - a, PE - 0.35), vidro, (a + b) / 2, (PE - 0.35) / 2, D / 2, {}); for (let x = a; x <= b + 0.01; x += (b - a) / Math.max(1, Math.round((b - a) / 1.5))) P.caixa(0.08, PE - 0.35, 0.1, x, (PE - 0.35) / 2, D / 2, metal); });
    P.add(new T.PlaneGeometry(2.4, PE - 2.95), vidro, 0, 2.6 + (PE - 2.95) / 2, D / 2, {}); P.caixa(2.6, 0.1, 0.12, 0, 2.6, D / 2, metal);
    [-1, 1].forEach((s) => P.sub(s * 0.6, 0, D / 2 + 0.06, { parte: 'porta' + (s < 0 ? 'E' : 'D') }, (Q) => { Q.caixa(1.2, 2.55, 0.03, 0, 1.28, 0, K.vidro(0xcfe3ef, 0.28)); Q.caixa(1.2, 0.06, 0.06, 0, 2.55, 0, metal); Q.caixa(0.05, 2.55, 0.06, -s * 0.58, 1.28, 0, metal); }));
    [-1, 1].forEach((s) => { P.caixa(0.25, PE, D, s * (W / 2 - 0.125), PE / 2, 0, conc); for (let z = -D / 2 + 1; z < -2; z += 1.5) P.caixa(0.02, 0.5, 1.0, s * (W / 2 + 0.005), 1.8, z, escuro); });
    P.caixa(W, 0.4, 0.3, 0, PE - 0.2, -D / 2 + 0.15, escuro); P.caixa(PL.portao.x0 + W / 2, 1.0, 0.2, (-W / 2 + PL.portao.x0) / 2, 0.5, -D / 2 + 0.1, conc);
    P.sub((PL.portao.x0 + PL.portao.x1) / 2, 0, -D / 2 - 0.12, { parte: 'portao' }, (Q) => { const w = PL.portao.x1 - PL.portao.x0; Q.caixa(w, 0.08, 0.06, 0, 0.12, 0, metal); Q.caixa(w, 0.08, 0.06, 0, 2.3, 0, metal); for (let x = -w / 2 + 0.06; x <= w / 2; x += 0.12) Q.caixa(0.03, 2.2, 0.03, x, 1.2, 0, K.pintado(0x334155)); Q.caixa(0.3, 0.3, 0.1, w / 2 - 0.4, 1.2, -0.05, K.pintado(0xf59e0b)); });
    P.caixa(0.05, 0.05, 0.02, PL.portao.x1 + 0.2, 2.5, -D / 2 - 0.1, K.emissor(0xf59e0b, 1.5));
    P.caixa(W, 0.12, D, 0, -0.04, 0, conc); P.caixa(W + 4, 0.1, 5, 0, -0.03, D / 2 + 2.5, K.pintado(0x8f8e88));
    /* marquise e nome */
    P.caixa(8, 0.3, 3.2, 0, 3.2, D / 2 + 1.6, escuro); const nome = String(cf.nome).slice(0, 26);
    P.caixa(7.6, 0.55, 0.06, 0, 3.2, D / 2 + 3.22, K.textura('residencialPredio_nome_' + nome.replace(/\W/g, '_') + cf.numero, (g, w, h) => { g.fillStyle = '#111827'; g.fillRect(0, 0, w, h); g.fillStyle = '#e7d7b5'; g.font = 'bold ' + Math.round(h * 0.55) + 'px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(nome + '  ·  ' + cf.numero, w / 2, h / 2 + 2); }, 1024, 64, { emissive: 0x333333 }));
    /* cobertura: laje, parapeito (mureta + guarda-corpo metálico), casa de máquinas/escada, caixas-d'água, deck, pergolado, bancos, floreiras */
    P.caixa(W, 0.3, D, 0, H + 0.15, 0, conc);
    [[W, 0.2, 0, D / 2 - 0.1], [W, 0.2, 0, -D / 2 + 0.1], [0.2, D, W / 2 - 0.1, 0], [0.2, D, -W / 2 + 0.1, 0]].forEach(([w, d, x, z]) => { P.caixa(w, 0.8, d, x, H + 0.7, z, band); P.caixa(w < 1 ? 0.06 : w, 0.05, d < 1 ? 0.06 : d, x, H + 1.35, z, metal); for (let t = -(w > d ? w : d) / 2; t <= (w > d ? w : d) / 2; t += 1.5) P.caixa(0.04, 0.3, 0.04, w > d ? t : x, H + 1.2, w > d ? z : t, metal); });
    P.caixa(6.4, 3.2, 8.8, 0, H + 1.6 + 0.3, 0, conc); P.caixa(6.8, 0.2, 9.2, 0, H + 3.4, 0, escuro); P.caixa(0.05, 2.1, 1.0, -3.23, H + 1.35, -2.0, K.pintado(0x7f1d1d)); P.caixa(0.02, 0.18, 0.6, -3.26, H + 2.6, -2.0, K.emissor(0x16a34a, 1.2));
    [-1.6, 1.6].forEach((x) => P.cil(1.2, 1.2, 1.8, x, H + 4.4, 1.5, K.pintado(0x60a5fa), { seg: 20 }));
    const deck = K.madeira(0x8b5a2b); P.caixa(W - 9, 0.06, D / 2 - 3, 0, H + 0.33, D / 4 + 2.5, deck);
    const pgx = W / 2 - 6; for (let i = 0; i < 4; i++) P.caixa(0.15, 2.6, 0.15, pgx + (i % 2 ? 3 : -3), H + 1.6, D / 4 + (i < 2 ? -2 : 2.5), deck); [-3, 3].forEach((dx) => P.caixa(0.15, 0.14, 4.9, pgx + dx, H + 2.84, D / 4 + 0.25, deck));   /* [378ª] vigas do pergolado: as ripas do meio não tinham apoio */ for (let i = 0; i < 10; i++) P.caixa(6.4, 0.1, 0.12, pgx, H + 2.95, D / 4 - 2 + i * 0.5, deck);
    for (let i = 0; i < 3; i++) { P.caixa(1.8, 0.45, 0.5, -W / 2 + 4 + i * 3, H + 0.55, D / 2 - 1.2, deck); P.caixa(1.2, 0.6, 0.6, -W / 2 + 2, H + 0.6, -D / 2 + 2 + i * 3, conc); P.esfera(0.6, -W / 2 + 2, H + 1.2, -D / 2 + 2 + i * 3, K.planta(0x2f7d32), { seg: 10, segV: 7 }); }
    /* ESGOTO (tampas): caixa de gordura e caixa de inspeção nos fundos; PV na rua */
    [[-W / 2 - 0.9, -D / 2 + 4, 'CG'], [-W / 2 - 0.9, -D / 2 + 6, 'CI'], [-W / 2 - 0.9, 0, 'CI']].forEach(([x, z]) => { P.caixa(0.7, 0.06, 0.7, x, 0.03, z, K.pintado(0x52525b)); P.caixa(0.6, 0.02, 0.6, x, 0.065, z, K.metal(0x3f3f46, 0.6)); });
    P.cil(0.5, 0.5, 0.05, -W / 2 - 0.9, 0.0, D / 2 + 3.5, K.metal(0x27272a, 0.6), { seg: 20 });
    /* [248ª] medição de energia (concessionária) e caixa do hidrômetro na calçada */
    P.caixa(0.9, 1.3, 0.3, W / 2 - 4.2, 0.75, D / 2 + 0.2, K.pintado(0x9ca3af)); P.caixa(0.5, 0.06, 0.35, W / 2 - 2.5, 0.03, D / 2 + 1.0, K.pintado(0x1d4ed8));
    /* placas: número e "GARAGEM" */
    P.caixa(1.0, 0.5, 0.05, W / 2 - 1.5, 2.3, D / 2 + 0.1, K.textura('residencialPredio_num' + cf.numero, (g, w, h) => { g.fillStyle = '#0f172a'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 40px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Nº ' + cf.numero, w / 2, h / 2); }, 192, 96));
    P.caixa(2.2, 0.4, 0.05, (PL.portao.x0 + PL.portao.x1) / 2, PE - 0.65, -D / 2 - 0.2, K.textura('residencialPredio_gar', (g, w, h) => { g.fillStyle = '#1d4ed8'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = 'bold 34px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🚗 GARAGEM', w / 2, h / 2); }, 256, 64));
  }

  /* ─────────── INTERIOR: andar-tipo e térreo ─────────── */
  const _geos = new WeakMap();
  function geos(T) {
    let r = _geos.get(T); if (r) return r;
    const cadeira = KIT.geo(T, (P, m) => { P.caixa(0.44, 0.05, 0.44, 0, 0.46, 0, m); P.caixa(0.44, 0.5, 0.04, 0, 0.73, -0.2, m); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => P.caixa(0.04, 0.45, 0.04, a * 0.19, 0.225, b * 0.19, m)); });
    const carro = KIT.geo(T, (P, m) => { P.caixa(1.78, 0.62, 4.25, 0, 0.55, 0, m); P.caixa(1.7, 0.18, 1.0, 0, 0.92, 1.55, m); P.caixa(1.62, 0.12, 0.7, 0, 1.42, -0.55, m); });
    const carroEsc = KIT.geo(T, (P, m) => { P.caixa(1.6, 0.44, 2.4, 0, 1.12, -0.5, m); [[0.8, 1.35], [-0.8, 1.35], [0.8, -1.35], [-0.8, -1.35]].forEach(([x, z]) => P.cil(0.33, 0.33, 0.24, x, 0.33, z, m, { seg: 14, rz: Math.PI / 2 })); });
    r = { cadeira, carro, carroEsc }; _geos.set(T, r); return r;
  }
  function andar(R, k) {
    const T = R.T, eng = R.eng, K = OD.kit(eng, false), M = KIT.M(eng), cf = R.cf, PL = plano(cf), W = cf.W, D = cf.D, y = yA(k), yT = (k + 1) * PE - LAJE, N = cf.N;
    const g = new T.Group(); g.name = 'residencialPredio:andar:' + k; const baseG = new T.Group(), detW = new T.Group(), detG = new T.Group(); g.add(baseG); g.add(detW); detW.add(detG);
    const Pb = new OD.Pecas(T, K), Pd = new OD.Pecas(T, K), parede = K.pintado(0xefebe3), nucleo = K.pintado(0xd6d0c4), portasElev = {}, robos = [], disp = [], cams = [], extra = { luzes: {} }, A = { disp, cams, _pai: detG }, LZ = KIT.grupoLuz(R);
    const pisoMat = (nome, base, lin, esc) => KIT.mat(eng, 'residencialPredio_p_' + nome, (T3) => new T3.MeshStandardMaterial({ map: texPiso(T3, nome, base, lin, esc), roughness: nome === 'lam' ? 0.7 : 0.35, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    const lam = pisoMat('lam', '#a87a4f', 'rgba(60,35,15,0.35)', 8), porc = pisoMat('porc', '#d9d4ca', 'rgba(90,85,78,0.45)', 2), cer = pisoMat('cer', '#e5e7eb', 'rgba(120,120,120,0.5)', 4);
    const piso = (P, mat, x0, x1, z0, z1, esc) => P.add(KIT.uvEscala(new T.PlaneGeometry(x1 - x0, z1 - z0), (x1 - x0) / (esc || 1.2), (z1 - z0) / (esc || 1.2)), mat, (x0 + x1) / 2, y + 0.012, (z0 + z1) / 2, { rx: -Math.PI / 2 });
    const teto = KIT.mat(eng, 'residencialPredio_teto', (T3) => new T3.MeshStandardMaterial({ color: 0xf5f3ee, emissive: 0x3d3c38, roughness: 0.95 }));
    /* laje (vista de baixo no andar de cima) e forro */
    KIT.retMenos({ x0: -W / 2 + 0.12, x1: W / 2 - 0.12, z0: -D / 2 + 0.12, z1: D / 2 - 0.12 }, k < N - 1 ? PL.furos : PL.furos.slice(0, 1)).forEach((r) => Pb.add(new T.PlaneGeometry(r.x1 - r.x0, r.z1 - r.z0), teto, (r.x0 + r.x1) / 2, y + FORRO, (r.z0 + r.z1) / 2, { rx: Math.PI / 2 }));
    /* fachada por dentro: paredes com as janelas (peitoril 0,9 m, verga 2,4 m) e vidro transparente — de dentro se vê a cidade */
    if (k > 0) {
      const vI = K.vidro(0xd6e8f2, 0.14), caix = K.metal(0xe5e7eb, 0.3);
      [['x', D / 2 - 0.1, 1], ['x', -D / 2 + 0.1, -1], ['z', W / 2 - 0.1, 1], ['z', -W / 2 + 0.1, -1]].forEach(([eixo, f, s]) => {
        const L = eixo === 'x' ? W : D, cs = eixo === 'x' ? PL.janelas.x : PL.janelas.z, vaos = cs.map((c) => ({ c, w: 1.8 }));
        const box = (a, b, y0, y1) => { const m = (a + b) / 2, l = b - a; if (eixo === 'x') Pb.caixa(l, y1 - y0, 0.12, m, y + y0, f, parede); else Pb.caixa(0.12, y1 - y0, l, f, y + y0, m, parede); };
        KIT.trechos(-L / 2 + 0.2, L / 2 - 0.2, vaos).forEach(([a, b]) => box(a, b, FORRO / 2, FORRO)); vaos.forEach((v) => { box(v.c - 0.9, v.c + 0.9, 0.45, 0.9); box(v.c - 0.9, v.c + 0.9, 2.5, FORRO); });
        cs.forEach((c) => { const ry = eixo === 'x' ? (s > 0 ? Math.PI : 0) : (s > 0 ? -Math.PI / 2 : Math.PI / 2), gx = eixo === 'x' ? c : f - s * 0.03, gz = eixo === 'x' ? f - s * 0.03 : c; Pb.add(new T.PlaneGeometry(1.8, 1.5), vI, gx, y + 1.65, gz, { ry }); [[0, 0.9, 1.8, 0.05], [0, 2.4, 1.8, 0.05], [0, 1.65, 0.05, 1.5]].forEach(([o, yy, w, h]) => Pb.caixa(eixo === 'x' ? w : 0.06, h, eixo === 'x' ? 0.06 : w, eixo === 'x' ? c + o : f - s * 0.02, y + yy, eixo === 'x' ? f - s * 0.02 : c + o, caix)); Pb.caixa(eixo === 'x' ? 1.9 : 0.25, 0.03, eixo === 'x' ? 0.25 : 1.9, eixo === 'x' ? c : f - s * 0.1, y + 0.91, eixo === 'x' ? f - s * 0.1 : c, K.pintado(0xf5f5f4)); });
      });
    }
    /* NÚCLEO: paredes do hall, poços e escada */
    const hW = PE - LAJE - 0.02;
    PL.hall.forEach((p, i) => { if (k === 0 && i < 4 && !(i === 0)) { if (i === 1) KIT.parede(Pb, [-3, -1.25, 3, -1.25], y, hW, 0.15, nucleo, [{ c: PL.esc.porta, w: 1.0 }], 2.15); return; } if (k === 0 && i === 0) { KIT.parede(Pb, [-3, 1.25, 3, 1.25], y, hW, 0.15, nucleo, [{ c: -1.5, w: 1.1 }, { c: 1.5, w: 1.1 }], 2.15); return; } KIT.parede(Pb, p.s, y, hW, 0.15, nucleo, p.vaos, 2.15); });
    PL.elev.forEach((e) => { portasElev[e.n] = KIT.portaPouso(Pb, T, K, baseG, e, y, K.textura('residencialPredio_ind_' + k, (gg, w, h) => { gg.fillStyle = '#0b0f14'; gg.fillRect(0, 0, w, h); KIT.seg7(gg, k === 0 ? 'T' : String(k), w * 0.25, h * 0.12, w * 0.5, h * 0.76, '#f59e0b'); }, 64, 32, { emissive: 0xffffff, emissiveIntensity: 0.6 })); });
    if (k < N) { const e = PL.esc, nD = 10, eD = PE / 2 / nD, comp = e.voo[1] - e.voo[0], pD = comp / nD, mE = K.pintado(0x9ca3af), y0 = k * PE;
      for (let i = 0; i < nD; i++) { const h1 = eD * (i + 1); Pb.caixa(pD + 0.01, h1, e.b1[1] - e.b1[0], e.voo[0] + pD * (i + 0.5), y0 + h1 / 2, (e.b1[0] + e.b1[1]) / 2, mE); const h2 = PE / 2 + eD * (i + 1); Pb.caixa(pD + 0.01, eD + 0.15, e.b2[1] - e.b2[0], e.voo[1] - pD * (i + 0.5), y0 + h2 - (eD + 0.15) / 2, (e.b2[0] + e.b2[1]) / 2, mE); }
      Pb.caixa(e.meio[1] - e.meio[0], 0.2, e.z1 - e.z0, (e.meio[0] + e.meio[1]) / 2, y0 + PE / 2 - 0.1, (e.z0 + e.z1) / 2, mE); Pb.caixa(comp, PE, 0.1, (e.voo[0] + e.voo[1]) / 2, y0 + PE / 2, -2.7, nucleo);
      Pb.tubo([[e.voo[0], y0 + 0.95, e.b1[1] - 0.06], [e.voo[1], y0 + PE / 2 + 0.95, e.b1[1] - 0.06]], 0.025, M.inox, { seg: 6 }); Pb.tubo([[e.voo[1], y0 + PE / 2 + 0.95, e.b2[0] + 0.06], [e.voo[0], y0 + PE + 0.95, e.b2[0] + 0.06]], 0.025, M.inox, { seg: 6 });
      Pb.caixa(0.98, 2.1, 0.05, e.porta + 0.03, y + 1.05, -1.25 + 0.55, K.pintado(0x991b1b), { ry: Math.PI / 2 - 0.25 }); Pb.caixa(0.6, 0.18, 0.02, e.porta, y + 2.32, -1.25 + 0.09, K.emissor(0x16a34a, 1.3)); Pb.caixa(0.5, 0.25, 0.02, e.porta - 0.95, y + 1.5, -1.25 + 0.09, K.textura('residencialPredio_cf', (gg, w, h) => { gg.fillStyle = '#b91c1c'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#fff'; gg.font = 'bold 20px system-ui'; gg.textAlign = 'center'; gg.fillText('PORTA CORTA-FOGO', w / 2, 26); gg.font = '14px system-ui'; gg.fillText('mantenha fechada', w / 2, 46); }, 192, 64)); }
    /* hall: piso, forro modular com luminárias, câmera PTZ e domo, sinalização */
    if (k > 0) {
      piso(Pb, porc, -5.5, 5.5, -1.25, 1.25, 1.2);
      Pd.add(KIT.uvEscala(new T.PlaneGeometry(11, 2.5), 11 / 1.2, 2.5 / 0.6), KIT.mat(eng, 'residencial_forro', (T3) => new T3.MeshStandardMaterial({ map: texForro(T3), emissive: 0xffffff, emissiveMap: texForro(T3), emissiveIntensity: 0.35, roughness: 0.9 })), 0, y + FORRO - 0.012, 0, { rx: Math.PI / 2 });
      const ptz = KIT.ptz(T, K); ptz.position.set(-4.0, y + FORRO - 0.02, 0); ptz.userData.base = Math.PI / 2; ptz.userData.fase = k; detG.add(ptz); cams.push(ptz); KIT.domo(Pd, K, 4.0, y + FORRO - 0.02, 0);
      Pd.caixa(0.7, 0.3, 0.03, 0, y + 2.2, -1.25 + 0.09, K.textura('residencialPredio_and_' + k, (gg, w, h) => { gg.fillStyle = '#1f2937'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#e7d7b5'; gg.font = 'bold 34px Georgia,serif'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText(k + 'º ANDAR', w / 2, h / 2); }, 256, 96));
      APTOS.forEach(([sx, sz], i) => { Pd.caixa(0.22, 0.12, 0.02, sx * 4.25, y + 2.3, sz * (1.25 + 0.09) * -1 * -1 + (sz > 0 ? -0.18 : 0.18), K.textura('residencialPredio_ap_' + nomeApto(k, i), (gg, w, h) => { gg.fillStyle = '#d4af37'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#1c1917'; gg.font = 'bold 30px Georgia,serif'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText(String(nomeApto(k, i)), w / 2, h / 2 + 2); }, 96, 48), { ry: sz > 0 ? Math.PI : 0 }); });
      Pd.caixa(0.5, 0.6, 0.12, 0.9, y + 0.9, -1.25 + 0.14, K.pintado(0xdc2626));   /* [248ª] caixa de incêndio saiu do fim do hall (salas técnicas) */ Pd.caixa(0.3, 0.12, 0.05, 0, y + FORRO - 0.08, 1.1, K.emissor(0xffffff, 1.4));
      apartamentos(R, k, y, Pb, Pd, detG, M, K, { lam, cer, parede, extra, A });
      salasAndar(R, A, k, y, Pb, Pd, detG, K, nucleo);
    } else terreo(R, Pb, Pd, detG, M, K, y, { porc, parede, disp, extra, A, LZ });
    /* tubos de queda nos shafts (junto aos banheiros/cozinhas): visíveis nos cantos */
    if (k > 0) APTOS.forEach(([sx, sz]) => { [[5.65, 0.15], [0.15, 4.35]].forEach(([u, v]) => Pd.cil(0.055, 0.055, PE, sx * u, y + PE / 2, sz * v, K.pintado(0xd4d4d8), { seg: 10 })); });
    Pb.finalizar(baseG); Pd.finalizar(detG);
    Object.keys(extra.luzes).forEach((kk) => { const L = extra.luzes[kk]; L.P.finalizar(L.g); detG.add(L.g); KIT.carga(A, 'ilum', 'Apto ' + nomeApto(k, +kk), KIT.cargaMat(eng, [L.g])); });
    /* [248ª] cargas: forro luminoso do hall, luminárias por circuito, câmeras PTZ (giram só com o circuito do rack/CFTV) */
    LZ.finalizar(detG, A);
    if (k > 0) { const fm = KIT.mat(eng, 'residencial_forro', (T3) => new T3.MeshStandardMaterial({ map: texForro(T3), emissive: 0xffffff, emissiveMap: texForro(T3), emissiveIntensity: 0.35, roughness: 0.9 })); KIT.carga(A, 'ilum', 'Hall e escada', KIT.cargaMat(eng, KIT.malhasCom(detG, [fm]))); }
    KIT.carga(A, 'esc', 'Rack de telecom', (on) => { cams.concat(k === 0 ? (R._camsT || []) : []).forEach((c) => { c.userData.parada = !on; }); });
    return Object.assign(A, { g, detalhe: detW, detG, zonas: [{ nome: 'residencialPredio:base:' + k, g: baseG }, { nome: 'residencialPredio:det:' + k, g: detG }], portasElev, robos, disp, cams, luzes: extra.luzes, roboApto: {}, liberar: extra.liberar });
  }
  function apartamentos(R, k, y, Pb, Pd, detG, M, K, X) {
    const T = R.T, PL = plano(R.cf), uF = PL.uF, vF = PL.vF, hW = PE - LAJE - 0.02, G = geos(T), tv = telaNoticias(R.eng), cad = [];
    PL.mestras.forEach((p) => KIT.parede(Pb, p.s, y, hW, 0.15, X.parede));
    APTOS.forEach(([sx, sz], ia) => {
      const A = (u, v) => [sx * u, sz * v], Lc = (u, v, dir) => { const p = A(u, v); return KIT.local(Pd, T, p[0], y, p[1], yawDir(dir, sx, sz)); };
      const ret = (u0, u1, v0, v1) => { const a = A(u0, v0), b = A(u1, v1); return [Math.min(a[0], b[0]), Math.max(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[1], b[1])]; };
      const pisoR = (mat, u0, u1, v0, v1, e) => { const r = ret(u0, u1, v0, v1); Pb.add(KIT.uvEscala(new T.PlaneGeometry(r[1] - r[0], r[3] - r[2]), (r[1] - r[0]) / (e || 1), (r[3] - r[2]) / (e || 1)), mat, (r[0] + r[1]) / 2, y + 0.012, (r[2] + r[3]) / 2, { rx: -Math.PI / 2 }); };
      /* paredes internas (divisórias de 10 cm) */
      PL.apto.forEach((w) => { if (w.u != null) KIT.parede(Pb, [sx * w.u, sz * w.v0, sx * w.u, sz * w.v1], y, hW, 0.1, X.parede, (w.vaos || []).map((q) => ({ c: sz * q.c, w: q.w })), 2.1); else KIT.parede(Pb, [sx * w.u0, sz * w.v, sx * w.u1, sz * w.v], y, hW, 0.1, X.parede, (w.vaos || []).map((q) => ({ c: sx * q.c, w: q.w })), 2.1); });
      /* pisos: laminado (sala, quarto, hall), cerâmica (cozinha, banheiro) */
      pisoR(X.lam, 3, uF - 0.12, 4.2, vF - 0.12); pisoR(X.lam, 8.5, uF - 0.12, 0.05, 6.5); pisoR(X.lam, 3, 5.5, 1.25, 4.2); pisoR(X.cer, 5.5, 8.5, 0.05, 4.2, 0.6); pisoR(X.cer, 0.08, 3, 4.2, vF - 0.12, 0.6);
      /* portas (folhas abertas) */
      { const p = A(4.25 - 0.45, 1.25 + 0.45); Pd.caixa(0.04, 2.1, 0.88, p[0], y + 1.05, p[1], M.madeira); }
      { const p = A(6.2 - 0.4, 4.2 - 0.4); Pd.caixa(0.04, 2.1, 0.76, p[0], y + 1.05, p[1], M.branco); } { const p = A(8.5 + 0.4, 5.4 + 0.42); Pd.caixa(0.8, 2.1, 0.04, p[0], y + 1.05, p[1], M.branco); }
      /* hall de entrada: aparador e interruptor */
      Lc(3.1, 3.0, 'u+').caixa(1.0, 0.85, 0.35, 0, 0.42, 0.18, M.madeiraClara); const ip = A(3.06, 1.75); Pd.caixa(0.02, 0.12, 0.08, ip[0] + sx * 0.0, y + 1.15, ip[1], M.branco, { ry: 0 });
      /* BANHEIRO: vaso, pia, box com chuveiro e ralo */
      KIT.vaso(Lc(8.42, 1.0, 'u-'), M); KIT.pia(Lc(5.58, 1.4, 'u+'), M, 1.0, 1); { const L = Lc(7.85, 3.45, 'v-'); L.caixa(1.1, 2.0, 0.02, 0, 1.0, 0.6, M.vidro); L.cil(0.1, 0.1, 0.03, 0, 2.15, 0.05, M.cromo, { seg: 12 }); L.cil(0.012, 0.012, 1.0, 0, 1.65, -0.38, M.cromo, { seg: 6 }); L.caixa(0.15, 0.15, 0.01, 0, 0.013, 0.1, M.preto); }
      /* QUARTO: cama de casal, criados, guarda-roupa com etiqueta */
      KIT.cama(Lc(11.6, 1.15, 'v+'), M, 1.6, 0x3b5b8c); [10.3, 12.9].forEach((u) => Lc(u, 0.35, 'v+').caixa(0.45, 0.5, 0.4, 0, 0.25, 0, M.madeira)); [10.3, 12.9].forEach((u) => Lc(u, 0.35, 'v+').cil(0.1, 0.13, 0.3, 0, 0.65, 0, M.pint(0xfef3c7), { seg: 10 }));
      KIT.armario(Lc(8.85, 2.3, 'u+'), M, 2.6, 2.3, K.textura('residencialPredio_etq', (gg, w, h) => { gg.fillStyle = '#fffbeb'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#7c2d12'; gg.font = 'bold 22px system-ui'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText('ROUPAS DE CAMA', w / 2, h / 2); }, 256, 64));
      /* COZINHA americana: bancada com cuba e fogão, geladeira, armários aéreos */
      { const L = Lc(0.38, 7.0, 'u+'); L.caixa(4.2, 0.86, 0.6, 0, 0.43, 0, M.branco); L.caixa(4.25, 0.04, 0.62, 0, 0.88, 0, M.granito); L.cil(0.2, 0.17, 0.15, -0.8, 0.84, 0.02, M.inox, { seg: 14 }); L.cil(0.014, 0.014, 0.3, -0.8, 1.02, -0.2, M.cromo, { seg: 8 }); L.caixa(4.2, 0.7, 0.35, 0, 1.85, -0.12, M.madeiraClara); for (let i = 0; i < 4; i++) L.caixa(0.02, 0.6, 0.01, -1.5 + i, 1.85, 0.06, M.pint(0x6b5a48)); }
      KIT.fogao(Lc(0.38, 8.0, 'u+'), M); KIT.geladeira(Lc(0.42, 9.8, 'u+'), M); Lc(0.3, 6.0, 'u+').caixa(0.45, 0.3, 0.3, 0, 1.08, 0.05, M.inox);   /* micro-ondas */
      /* MESA de jantar (cadeiras: InstancedMesh) e SALA DE ESTAR com TV ao vivo */
      { const L = Lc(5.4, 9.0, 'v+'); KIT.mesa(L, M, 1.4, 0.9, 0.76, M.madeira); [[-0.45, -0.6, 0], [0.45, -0.6, 0], [-0.45, 0.6, Math.PI], [0.45, 0.6, Math.PI]].forEach(([dx, dz, r]) => { const p = L.pos(dx, dz); cad.push([p[0], y, p[1], L.yaw + r]); }); }
      KIT.sofa(Lc(11.4, vF - 1.05, 'v-'), M, 2.6, 0x475569); KIT.mesa(Lc(11.4, 8.6, 'v+'), M, 1.1, 0.6, 0.4, M.vidro, M.inox); Lc(11.4, 8.9, 'v+').add(new T.PlaneGeometry(3.0, 2.0), K.tecido(0x9a3412), 0, 0.015, 0, { rx: -Math.PI / 2 });
      { const L = Lc(11.4, 6.62, 'v+'); L.caixa(1.8, 0.45, 0.4, 0, 0.225, 0.15, M.madeira); const w = 1.3, h = w * 0.5625; L.caixa(w + 0.03, h + 0.03, 0.04, 0, 1.3, 0, M.preto);
        /* [248ª] tela própria por apartamento: noticiário (tomadas + rede ok), "SEM REDE" (rack/switch/internet fora) ou apagada (sem energia) */
        const sc = new T.Mesh(R._geoTv || (R._geoTv = new T.PlaneGeometry(w, h)), tv.mat), pp = L.pos(0, 0.022); R._geoTv.userData.kitPredioComp = true; sc.position.set(pp[0], y + 1.3, pp[1]); sc.rotation.y = L.yaw; sc.name = 'residencialRede:tv:' + nomeApto(k, ia); detG.add(sc);
        KIT.redeDisp(X.A, 'esc', 'Tomadas apto ' + nomeApto(k, ia), (est) => { sc.material = est === 'ok' ? tv.mat : est === 'semrede' ? KIT.telaSemRede(R.eng).mat : KIT.telaDesligada(R.eng); }); (X.A.tvs || (X.A.tvs = [])).push(sc); }
      /* splits (sala, acima da TV; quarto, acima da cabeceira) */
      [[9.6, 6.56, 'v+'], [11.6, 0.08, 'v+']].forEach(([u, v, dir]) => { const p = A(u, v); KIT.splitEl(R, X.A, detG, p[0], y + 2.3, p[1], yawDir(dir, sx, sz), 'Split apto ' + nomeApto(k, ia)); });
      KIT.planta(Lc(uF - 0.6, vF - 0.6, 'v+'), M, 1.2); KIT.planta(Lc(7.9, 5.9, 'v+'), M, 0.9);
      /* spots no teto (grupo próprio por apartamento — o interruptor apaga) */
      const lg = new T.Group(); lg.name = 'residencialPredio:luz:' + ia; const LP = new OD.Pecas(T, K), em = K.emissor(0xfff4dc, 1.3);
      [[4.25, 2.7], [7.0, 2.1], [11.6, 3.3], [1.6, 7.0], [1.6, 9.5], [5.4, 9.0], [11.4, 8.8], [6.0, 5.3]].forEach(([u, v]) => { const p = A(u, v); LP.cil(0.08, 0.08, 0.02, p[0], y + FORRO - 0.01, p[1], em, { seg: 12 }); });
      X.extra.luzes[ia] = { P: LP, g: lg }; lg.visible = R.luzes[k + ':' + ia] !== false;
    });
    const im = KIT.instanciar(T, G.cadeira, M.madeira, cad, 'residencialPredio:cadeiras'); if (im) detG.add(im);
  }
  function terreo(R, Pb, Pd, detG, M, K, y, X) {
    const T = R.T, PL = plano(R.cf), W = R.cf.W, D = R.cf.D, G = geos(T), hW = PE - LAJE - 0.02;
    piso(Pb, X.porc, -W / 2 + 0.25, W / 2 - 0.25, -1.25, D / 2 - 0.05);
    function piso(P, mat, x0, x1, z0, z1) { P.add(KIT.uvEscala(new T.PlaneGeometry(x1 - x0, z1 - z0), (x1 - x0) / 1.2, (z1 - z0) / 1.2), mat, (x0 + x1) / 2, y + 0.012, (z0 + z1) / 2, { rx: -Math.PI / 2 }); }
    /* separação portaria × garagem (porta para a garagem em x = −4,25) */
    [[-W / 2 + 0.25, -3], [3, W / 2 - 0.25]].forEach(([a, b]) => KIT.parede(Pb, [a, -1.25, b, -1.25], y, hW, 0.15, X.parede, a < 0 ? [{ c: -4.25, w: 1.0 }] : [], 2.15));
    /* PORTARIA: balcão, porteiro-robô, caixas de correio, sofás, plantas */
    const xr = -6, zr = D / 2 - 4.2; { const L = KIT.local(Pd, T, xr, y, zr, 0); L.caixa(3.4, 1.1, 0.7, 0, 0.55, 0, M.pint(0xe7e5e4)); L.caixa(3.6, 0.05, 0.85, 0, 1.12, 0, M.granito); L.caixa(0.5, 0.32, 0.03, -0.6, 1.32, -0.15, M.tela); L.caixa(0.5, 0.32, 0.03, 0.6, 1.32, -0.15, M.tela); [-0.7, 0.7].forEach((dx) => L.cil(0.025, 0.025, 1.78, dx, 0.89, -1.63, M.inox)); L.caixa(1.6, 0.4, 0.04, 0, 1.6, -1.6, K.textura('residencialPredio_port', (gg, w, h) => { gg.fillStyle = '#111827'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#e7d7b5'; gg.font = 'bold 34px Georgia,serif'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText('PORTARIA', w / 2, h / 2); }, 256, 64)); }
    for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) Pd.caixa(0.03, 0.22, 0.32, -W / 2 + 0.3, y + 0.9 + i * 0.26, -0.2 + j * 0.36 + 3.0, K.metal(j % 2 ? 0xa8a29e : 0xb8b4ab, 0.4));
    [-1, 1].forEach((s) => { KIT.sofa(KIT.local(Pd, T, -1.5 + s * 1.3, y, D / 2 - 7.5 + s * 1.2, s > 0 ? Math.PI : 0), M, 2.0, 0x334155); }); KIT.mesa(KIT.local(Pd, T, -1.5, y, D / 2 - 7.5, 0), M, 1.0, 0.6, 0.4, M.vidro, M.inox);
    [[-W / 2 + 1, D / 2 - 1], [3.5, D / 2 - 1], [-W / 2 + 1, 1.8]].forEach(([x, z]) => KIT.planta(KIT.local(Pd, T, x, y, z, 0), M, 1.3));
    /* CENTRAL DE MONITORAMENTO (sala de vidro) */
    const c = PL.cftv, vd = K.vidro(0xd6e8f2, 0.18); Pd.add(new T.PlaneGeometry(c.x1 - c.x0, 2.6), vd, (c.x0 + c.x1) / 2, y + 1.3, c.z0, {}); Pd.add(new T.PlaneGeometry(c.z1 - c.z0 - 1.0, 2.6), vd, c.x0, y + 1.3, (c.z0 + c.z1) / 2 + 0.5, { ry: Math.PI / 2 }); Pb.caixa(c.x1 - c.x0, 0.06, 0.08, (c.x0 + c.x1) / 2, y + 2.6, c.z0, M.inox); Pb.caixa(0.08, 0.06, c.z1 - c.z0, c.x0, y + 2.6, (c.z0 + c.z1) / 2, M.inox);
    Pd.caixa(0.9, 0.3, 0.03, c.x0 + 1.3, y + 2.35, c.z0 - 0.03, K.textura('residencialPredio_cm', (gg, w, h) => { gg.fillStyle = '#0f172a'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#38bdf8'; gg.font = 'bold 22px system-ui'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText('CENTRAL DE MONITORAMENTO', w / 2, h / 2); }, 384, 64));
    const xm = c.x1 - 0.12, zm = (c.z0 + c.z1) / 2; Pd.caixa(0.08, 1.5, 2.6, xm + 0.02, y + 1.75, zm, M.preto);
    { const L = KIT.local(Pd, T, xm - 1.3, y, zm, Math.PI / 2); L.caixa(2.4, 0.05, 0.8, 0, 0.76, 0, M.granito); L.caixa(2.4, 0.72, 0.05, 0, 0.36, -0.35, M.preto); [-0.7, 0, 0.7].forEach((dx) => { L.caixa(0.55, 0.34, 0.03, dx, 1.05, -0.25, M.tela, { rx: -0.1 }); L.caixa(0.05, 0.22, 0.05, dx, 0.88, -0.27, M.preto); }); L.caixa(0.6, 0.04, 0.25, 0.4, 0.8, 0.15, M.pint(0x374151)); for (let i = 0; i < 4; i++) L.cil(0.025, 0.025, 0.03, 0.2 + i * 0.13, 0.83, 0.15, K.emissor([0x22c55e, 0xef4444, 0xf59e0b, 0x3b82f6][i], 1.6), { seg: 8 }); L.caixa(0.5, 0.45, 0.5, -0.4, 0.23, 0.8, M.tecido(0x111827)); L.caixa(0.5, 0.5, 0.06, -0.4, 0.75, 1.05, M.tecido(0x111827)); }
    const mos = new T.Mesh(new T.PlaneGeometry(2.5, 1.4), new T.MeshBasicMaterial({ color: 0x111111, toneMapped: false })); mos.position.set(xm - 0.03, y + 1.75, zm); mos.rotation.y = -Math.PI / 2; mos.name = 'residencialPredio:mosaico'; detG.add(mos);
    const ov = KIT.display(T, 512, 288, 'rgba(0,0,0,0)'); ov.mat.transparent = true; ov.mat.depthWrite = false; X.disp.push(ov); { const g2 = ov.g2; g2.clearRect(0, 0, 512, 288); g2.strokeStyle = '#0f172a'; g2.lineWidth = 6; g2.strokeRect(0, 0, 512, 288); g2.beginPath(); g2.moveTo(256, 0); g2.lineTo(256, 288); g2.moveTo(0, 144); g2.lineTo(512, 144); g2.stroke(); g2.font = 'bold 14px monospace'; g2.fillStyle = '#facc15'; ['CAM 01 PORTARIA', 'CAM 02 ENTRADA', 'CAM 03 GARAGEM', 'CAM 04 LAVAGEM'].forEach((t, i) => g2.fillText(t, (i % 2) * 256 + 8, Math.floor(i / 2) * 144 + 18)); g2.fillStyle = '#ef4444'; [0, 1, 2, 3].forEach((i) => { g2.beginPath(); g2.arc((i % 2) * 256 + 244, Math.floor(i / 2) * 144 + 14, 5, 0, TAU); g2.fill(); }); ov.tex.needsUpdate = true; }
    const ovm = new T.Mesh(new T.PlaneGeometry(2.5, 1.4), ov.mat); ovm.position.set(xm - 0.04, y + 1.75, zm); ovm.rotation.y = -Math.PI / 2; detG.add(ovm);
    R.mosaico = mos; R.mosaicoOv = ovm;
    /* GARAGEM: pilares, vagas, carros, lavagem com braço robótico, coletor de esgoto no teto */
    const gz0 = -D / 2 + 0.25, gz1 = -1.25; Pb.add(KIT.uvEscala(new T.PlaneGeometry(W - 0.5, gz1 - gz0), 1, 1), KIT.mat(R.eng, 'residencialPredio_gpiso', (T3) => new T3.MeshStandardMaterial({ color: 0x7c7f84, roughness: 0.9, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 })), 0, y + 0.012, (gz0 + gz1) / 2, { rx: -Math.PI / 2 });
    PL.pilaresGar.forEach(([x, z]) => { Pb.caixa(0.45, hW, 0.45, x, y + hW / 2, z, K.pintado(0xb8b4ab)); Pd.caixa(0.47, 0.9, 0.47, x, y + 0.45, z, K.pintado(0xfacc15)); });
    const br = KIT.tinta(R.eng, 0xf8fafc), am = KIT.tinta(R.eng, 0xfacc15); PL.vagas.forEach((v) => { Pb.add(new T.PlaneGeometry(0.1, 4.8), br, v.x - 1.25, y + 0.02, v.z, { rx: -Math.PI / 2 }); }); if (PL.vagas.length) Pb.add(new T.PlaneGeometry(0.1, 4.8), br, PL.vagas[PL.vagas.length - 1].x + 1.25, y + 0.02, PL.vagas[0].z, { rx: -Math.PI / 2 });
    const oc = PL.vagas.filter((v, i) => KIT.hash(i, 5, 1) < 0.6), pos = oc.map((v) => [v.x, y + 0.01, v.z, Math.PI]), cores = oc.map((v, i) => [0xe5e7eb, 0x111827, 0x7f1d1d, 0x1e3a8a, 0x9ca3af][i % 5]);
    [[G.carro, KIT.mat(R.eng, 'residencialPredio_carro', (T3) => new T3.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0.55 })), cores], [G.carroEsc, KIT.mat(R.eng, 'residencialPredio_carroE', (T3) => new T3.MeshStandardMaterial({ color: 0x14181d, roughness: 0.25 })), null]].forEach(([geo, mat, cs]) => { const im = KIT.instanciar(T, geo, mat, pos, 'residencialPredio:carros', cs); if (im) detG.add(im); });
    /* lavagem: box com piso de ralo, carro, braço robótico (grupos animados) e painel */
    const lv = PL.lavagem; Pb.add(new T.PlaneGeometry(4.6, 6.2), KIT.tinta(R.eng, 0x3b82f6), lv.x, y + 0.018, lv.z, { rx: -Math.PI / 2 }); Pd.caixa(3.6, 0.01, 0.25, lv.x, y + 0.03, lv.z, K.metal(0x6b7280, 0.5));
    Pd.caixa(1.0, 0.5, 0.06, lv.x, PE - 0.75, -1.25 - 0.1, K.textura('residencialPredio_lav', (gg, w, h) => { gg.fillStyle = '#0369a1'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#fff'; gg.font = 'bold 26px system-ui'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText('💧 LAVAGEM', w / 2, h / 2); }, 256, 96), { ry: Math.PI });
    { const im1 = KIT.instanciar(T, G.carro, KIT.mat(R.eng, 'residencialPredio_carro', (T3) => new T3.MeshStandardMaterial({ color: 0xffffff })), [[lv.x, y + 0.01, lv.z, 0]], 'residencialPredio:carroLav', [0x0e7490]), im2 = KIT.instanciar(T, G.carroEsc, KIT.mat(R.eng, 'residencialPredio_carroE', (T3) => new T3.MeshStandardMaterial({ color: 0x14181d })), [[lv.x, y + 0.01, lv.z, 0]], 'residencialPredio:carroLavE'); [im1, im2].forEach((m) => m && detG.add(m)); }
    const braco = bracoRobo(T, K); braco.raiz.position.set(lv.x - 2.0, y, lv.z); detG.add(braco.raiz); R.braco = braco;
    Pd.caixa(0.4, 1.4, 0.25, lv.x - 2.0, y + 0.7, lv.z + 2.6, K.pintado(0x0369a1)); Pd.caixa(0.3, 0.2, 0.02, lv.x - 2.0, y + 1.2, lv.z + 2.73, M.tela); Pd.cil(0.04, 0.04, 0.02, lv.x - 2.0, y + 0.95, lv.z + 2.74, K.emissor(0x22c55e, 1.6), { seg: 10, rx: Math.PI / 2 });
    /* coletor de esgoto no teto da garagem (DN 100) → caixa de gordura/inspeção nos fundos */
    const cz = K.pintado(0xd4d4d8); Pd.cil(0.06, 0.06, W - 1, 0, y + FORRO - 0.15, -2.2, cz, { seg: 10, rz: Math.PI / 2 }); [5.65, -5.65].forEach((x) => Pd.cil(0.055, 0.055, FORRO, x, y + FORRO / 2, -0.15 - 0.1, cz, { seg: 10 })); Pd.cil(0.06, 0.06, D / 2 - 2.2 - 4, -W / 2 + 0.4, y + FORRO - 0.15, -2.2 - (D / 2 - 6.2) / 2, cz, { seg: 10, rx: Math.PI / 2 });
    Pd.caixa(0.4, 0.15, 0.6, -W / 2 + 0.4, y + FORRO - 0.15, -D / 2 + 4, K.pintado(0x52525b));
    /* luminárias da garagem e da portaria */
    for (let x = -W / 2 + 3; x < W / 2 - 1; x += 4) { const Pg = X.LZ.P('Garagem'); Pg.caixa(1.2, 0.05, 0.15, x, y + FORRO - 0.05, -4.5, K.emissor(0xf1f5f9, 1.3)); Pg.caixa(1.2, 0.05, 0.15, x, y + FORRO - 0.05, -D / 2 + 3, K.emissor(0xf1f5f9, 1.3)); }
    for (let x = -W / 2 + 3; x < W / 2 - 2; x += 3.5) for (let z = 2.5; z < D / 2 - 1; z += 3.5) { if (x > PL.cftv.x0 && z > PL.cftv.z0) continue; X.LZ.P('Portaria').cil(0.09, 0.09, 0.02, x, y + FORRO - 0.01, z, K.emissor(0xfff4dc, 1.3), { seg: 12 }); }
    const ptz = KIT.ptz(T, K); ptz.position.set(W / 2 - 1.5, y + FORRO, -3); ptz.userData.base = -Math.PI / 2; detG.add(ptz); (R._camsT = [ptz]);
    salasTerreo(R, X.A, y, Pb, Pd, detG, K, X.LZ, X.parede);
    /* porteiro-robô */
    if (window.Humanoide && Humanoide.criar) { try { const H = Humanoide.criar(T, { papel: 'artista', cor: 0x1e3a8a }); H.g.position.set(xr, y, zr - 0.9); H.g.rotation.y = -Math.PI / 2; detG.add(H.g); X.extra.liberar = () => { try { H.dispose(); } catch (e) { /* ignora */ } }; R.porteiro = H; } catch (e) { console.warn('[Residencial] porteiro', e); } }
  }
  /* ─────────── [248ª] SALAS TÉCNICAS: armários técnicos nas pontas do hall (andar-tipo) e salas na garagem (térreo) ─────────── */
  const circAndar = (k) => (k === 0 ? { ilum: ['Portaria', 'Garagem', 'Salas técnicas'], ac: ['Split portaria', 'Split central'], esc: ['Portaria e portões', 'CFTV e central', 'Rack de telecom'] }
    : { ilum: ['Hall e escada'].concat(APTOS.map((a, i) => 'Apto ' + nomeApto(k, i))), ac: APTOS.map((a, i) => 'Split apto ' + nomeApto(k, i)), esc: APTOS.map((a, i) => 'Tomadas apto ' + nomeApto(k, i)).concat(['Rack de telecom']) });
  const SHAFT = { x0: 4.82, x1: 5.42 };
  function salasAndar(R, A, k, y, Pb, Pd, detG, K, nucleo) {
    const T = R.T, hW = PE - LAJE - 0.02;
    /* divisórias nas pontas do hall com vão de 1,7 m: oeste = sala dos disjuntores; leste = sala de telecom com o poço de calha */
    [-1, 1].forEach((s) => KIT.parede(Pb, [s * 4.75, -1.25, s * 4.75, 1.25], y, hW, 0.1, nucleo, [{ c: 0, w: 1.7 }], 2.2));
    Pd.caixa(0.02, 0.2, 1.4, -4.69, y + 2.35, 0, KIT.placaSala(K, '⚡ SALA DOS DISJUNTORES', '#b45309')); Pd.caixa(0.02, 0.2, 1.4, 4.69, y + 2.35, 0, KIT.placaSala(K, '🌐 SALA DE TELECOM', '#1d4ed8'));
    Pb.caixa(0.68, 0.01, 2.4, -5.12, y + 0.016, 0, K.pintado(0x9ca3af)); Pb.caixa(0.68, 0.01, 2.4, 5.12, y + 0.016, 0, K.pintado(0x64748b));
    KIT.paineisAndar(R, A, k, circAndar(k), -5.42, y + 1.45, -0.62, 0, 0.62, Math.PI / 2, k + 'º ANDAR');
    Pd.cil(0.025, 0.025, PE - 1.9, -5.36, y + 1.9 + (PE - 1.9) / 2, 0.95, K.pintado(0x52525b), { seg: 6 });
    KIT.rackEl(R, A, { x: 5.12, y, z: 0.32, yaw: -Math.PI / 2, k, circ: 'Rack de telecom', hTeto: FORRO });
    KIT.shaft(Pb, K, SHAFT.x0, SHAFT.x1, -1.18, -0.5, y, PE, 'x-'); KIT.leito(Pd, K, [[5.12, -0.84], [5.12, 0.32]], y + 2.45, y + FORRO);
    void T; void detG;
  }
  function salasTerreo(R, A, y, Pb, Pd, detG, K, LZ, parede) {
    const T = R.T, hW = PE - LAJE - 0.02, M = KIT.M(R.eng);
    /* sala de telecom (x 3–6, com o poço de calha no mesmo prumo do andar-tipo) e sala dos disjuntores + QGBT (x 6–9), portas para a garagem */
    KIT.parede(Pb, [3, -4.2, 9, -4.2], y, hW, 0.15, parede, [{ c: 4.4, w: 0.9 }, { c: 7.5, w: 0.9 }], 2.15); KIT.parede(Pb, [6, -4.2, 6, -1.25], y, hW, 0.12, parede); KIT.parede(Pb, [9, -4.2, 9, -1.25], y, hW, 0.15, parede);
    Pd.caixa(1.4, 0.2, 0.02, 4.4, y + 2.35, -4.3, KIT.placaSala(K, '🌐 SALA DE TELECOM (DG)', '#1d4ed8'), { ry: Math.PI }); Pd.caixa(1.4, 0.2, 0.02, 7.5, y + 2.35, -4.3, KIT.placaSala(K, '⚡ SALA DOS DISJUNTORES', '#b45309'), { ry: Math.PI });
    [[3, 6, 0x64748b], [6, 9, 0x9ca3af]].forEach(([a, b, c]) => { Pb.caixa(b - a - 0.15, 0.01, 2.8, (a + b) / 2, y + 0.02, -2.72, K.pintado(c)); LZ.P('Salas técnicas').caixa(1.2, 0.05, 0.3, (a + b) / 2, y + FORRO - 0.05, -2.72, K.emissor(0xf8fafc, 1.4)); });
    KIT.paineisAndar(R, A, 0, circAndar(0), 8.9, y + 1.45, -3.55, 0, 0.62, -Math.PI / 2, 'TÉRREO'); KIT.qgbt(R, A, 7.1, y + 1.45, -1.35, Math.PI);
    KIT.rackEl(R, A, { x: 3.9, y, z: -2.75, yaw: Math.PI, k: 0, circ: 'Rack de telecom', hTeto: FORRO });
    KIT.shaft(Pb, K, SHAFT.x0, SHAFT.x1, -1.95, -1.36, y, PE, 'z-'); KIT.leito(Pd, K, [[5.12, -1.65], [3.9, -1.65], [3.9, -2.75]], y + 2.45, y + FORRO);
    Pd.caixa(0.6, 0.5, 0.25, 3.6, y + 1.6, -1.45, K.pintado(0x334155)); Pd.caixa(0.5, 0.12, 0.02, 3.6, y + 1.7, -1.32, KIT.placaSala(K, 'DG — OPERADORA', '#0f172a'));   /* distribuidor geral da operadora (entrada da fibra) */
    /* splits da portaria e da central de monitoramento */
    const c = plano(R.cf).cftv; KIT.splitEl(R, A, detG, 0, y + 2.3, 1.25 + 0.08, 0, 'Split portaria'); KIT.splitEl(R, A, detG, c.x1 - 0.06, y + 2.3, c.z0 + 0.8, -Math.PI / 2, 'Split central');
    /* mosaico do CFTV: "SEM REDE" sem o rack/internet, apagado sem energia */
    KIT.redeDisp(A, 'esc', 'CFTV e central', (est) => { R.cftvEst = est; if (!R.mosaico) return; R._mosMat = R._mosMat || R.mosaico.material; R.mosaico.material = est === 'ok' ? R._mosMat : est === 'semrede' ? KIT.telaSemRede(R.eng).mat : KIT.telaDesligada(R.eng); });
    void T; void M;
  }
  /** braço robótico de lavagem: base, torre (gira em y), braço, antebraço, escova (gira) e jato d'água (Points) */
  function bracoRobo(T, K) {
    const raiz = new T.Group(), mk = (fn) => { const g = new T.Group(), Q = new OD.Pecas(T, K); fn(Q); Q.finalizar(g); return g; }, lar = K.pintado(0xf97316), cinza = K.pintado(0x374151);
    raiz.add(mk((Q) => { Q.cil(0.3, 0.4, 1.0, 0, 0.5, 0, cinza, { seg: 16 }); Q.caixa(0.9, 0.06, 0.9, 0, 0.03, 0, cinza); Q.caixa(0.2, 0.08, 0.02, 0, 0.8, 0.31, K.emissor(0xf59e0b, 1.4)); }));
    const torre = mk((Q) => { Q.cil(0.25, 0.28, 0.5, 0, 0.25, 0, lar, { seg: 14 }); Q.caixa(0.3, 0.3, 0.5, 0, 0.6, 0, lar); }); torre.position.y = 1.0; raiz.add(torre);
    const ombro = mk((Q) => { Q.caixa(1.3, 0.18, 0.2, 0.65, 0, 0, lar); Q.cil(0.14, 0.14, 0.32, 0, 0, 0, cinza, { seg: 12, rx: Math.PI / 2 }); }); ombro.position.y = 0.75; torre.add(ombro);
    const cot = mk((Q) => { Q.caixa(1.1, 0.14, 0.16, 0.55, 0, 0, lar); Q.cil(0.11, 0.11, 0.28, 0, 0, 0, cinza, { seg: 12, rx: Math.PI / 2 }); }); cot.position.x = 1.3; ombro.add(cot);
    const pun = new T.Group(); pun.position.x = 1.1; cot.add(pun); const esc = mk((Q) => { Q.cil(0.22, 0.22, 0.7, 0, 0, 0, K.pintado(0x2563eb), { seg: 14 }); for (let i = 0; i < 8; i++) Q.caixa(0.02, 0.7, 0.12, 0.2 * Math.cos(i), 0, 0.2 * Math.sin(i), K.pintado(0x60a5fa), { ry: -i }); }); esc.position.y = -0.4; pun.add(esc);
    const n = 160, pos = new Float32Array(n * 3); const gp = new T.BufferGeometry(); gp.setAttribute('position', new T.BufferAttribute(pos, 3)); const agua = new T.Points(gp, new T.PointsMaterial({ color: 0x93c5fd, size: 0.05, transparent: true, opacity: 0.8 })); agua.visible = false; agua.frustumCulled = false; pun.add(agua);
    ombro.rotation.z = 0.5; cot.rotation.z = -1.4; pun.rotation.z = 0.9;
    return { raiz, torre, ombro, cot, pun, esc, agua, t: 0, ativo: false, prog: 0 };
  }

  /* ─────────── runtime ─────────── */
  const ROTEIRO = [{ no: 4, fala: 'Preparando o lanche' }, { no: 5, fala: 'Servindo na sala' }, { no: 8, fala: 'Arrumando o quarto' }, { no: 6, fala: 'Recolhendo a louça' }, { no: 7, fala: 'Repondo toalhas' }];
  function grafoApto(sx, sz, vF) {
    const nos = [[4.25, 2.6], [4.25, 5.2], [6.5, 5.3], [2.0, 6.2], [1.5, 8.2], [7.5, 8.6], [7.0, 3.3], [10.0, 9.0], [11.2, 3.6], [9.3, 5.4]].map(([u, v]) => [sx * u, sz * Math.min(v, vF - 1)]);
    return { nos, arestas: [[0, 1], [1, 2], [1, 3], [3, 4], [2, 5], [5, 7], [2, 6], [2, 9], [9, 8], [3, 5]] };
  }
  function aptoDe(p) { const ax = Math.abs(p.x), az = Math.abs(p.z); if (az < 1.3 && ax < 5.6) return -1; if (ax < 3 && az < 4.2) return -1; return APTOS.findIndex(([sx, sz]) => Math.sign(p.x || 1) === sx && Math.sign(p.z || 1) === sz); }
  function robos(R, A, rel) {
    if (!A || A.k === 0 || A.modo !== 'cheio' || !window.MuseumGuideAI) return;
    const ia = aptoDe(rel.p); if (ia < 0 || A.roboApto[ia]) return;
    const vivos = Object.keys(A.roboApto); if (vivos.length >= 2) { const v = vivos[0], r = A.roboApto[v]; try { r.dispose(); } catch (e) { /* ignora */ } A.robos.splice(A.robos.indexOf(r), 1); delete A.roboApto[v]; }
    const [sx, sz] = APTOS[ia], gr = grafoApto(sx, sz, plano(R.cf).vF), y = yA(A.k);
    const rb = new MuseumGuideAI.GuiaRobo({ T: R.T, pai: A.detG, grafo: gr, no: 4, y, cor: 0xf8fafc, nome: 'Copeiro ' + nomeApto(A.k, ia) });
    try { const mao = rb.H && rb.H.juntas.maoD; if (mao) { const b = new R.T.Mesh(new R.T.BoxGeometry(0.34, 0.02, 0.26), new R.T.MeshStandardMaterial({ color: 0xd1d5db, metalness: 0.7, roughness: 0.3 })); b.position.set(0.12, -0.08, 0); mao.add(b); const xc = new R.T.Mesh(new R.T.CylinderGeometry(0.04, 0.03, 0.08, 10), new R.T.MeshStandardMaterial({ color: 0xffffff })); xc.position.set(0.12, -0.03, 0.05); mao.add(xc); rb._extras = [b, xc]; } } catch (e) { /* ignora */ }
    const d0 = rb.dispose.bind(rb); rb.dispose = () => { (rb._extras || []).forEach((m) => { m.geometry.dispose(); m.material.dispose(); }); d0(); };
    const ciclo = (i) => { const r = ROTEIRO[i % ROTEIRO.length]; rb.tarefa({ tipo: 'ir', no: r.no }).tarefa({ tipo: 'gesto', nome: 'trabalhar' }).tarefa({ tipo: 'esperar', dur: 3 + (i % 3) }).tarefa({ tipo: 'fn', fn: () => { rb.tarefaAtual = r.fala; ciclo(i + 1); } }); };
    ciclo(ia); A.robos.push(rb); A.roboApto[ia] = rb; rb.ia = ia;
  }
  function mosaico(R, view) {
    const eng = R.eng, rd = eng.renderer, T = R.T, scn = eng.scene; if (!rd || !R.mosaico || !R.mosaico.parent) return;
    if (R._mosMat && R.mosaico.material !== R._mosMat) R.mosaico.material = R._mosMat;
    if (!R.rt) { R.rt = new T.WebGLRenderTarget(512, 288); R.camCF = new T.PerspectiveCamera(62, 16 / 9, 0.1, 90); R.mosaico.material.map = R.rt.texture; R.mosaico.material.color.set(0xffffff); R.mosaico.material.needsUpdate = true; }
    const PL = plano(R.cf), W = R.cf.W, D = R.cf.D, vistas = [[[-W / 2 + 1, 2.4, -0.5], [-2, 1, D / 2]], [[2, 3.0, D / 2 + 6], [0, 1, D / 2 - 2]], [[W / 2 - 1.5, 2.4, -2], [-4, 0.5, -D / 2 + 2]], [[PL.lavagem.x + 2, 2.5, PL.lavagem.z + 3.5], [PL.lavagem.x, 0.5, PL.lavagem.z]]];
    const ant = rd.getRenderTarget(), au = rd.shadowMap.autoUpdate, v0 = R.mosaico.visible, v1 = R.mosaicoOv.visible; rd.shadowMap.autoUpdate = false; R.mosaico.visible = false; R.mosaicoOv.visible = false;
    try {
      rd.setRenderTarget(R.rt); rd.clear(); R.rt.scissorTest = true; R.g.updateWorldMatrix(true, false);
      vistas.forEach(([de, para], i) => { const x = (i % 2) * 256, yv = (1 - Math.floor(i / 2)) * 144; R.rt.viewport.set(x, yv, 256, 144); R.rt.scissor.set(x, yv, 256, 144); rd.setRenderTarget(R.rt); const a = new T.Vector3(...de).applyMatrix4(R.g.matrixWorld), b = new T.Vector3(...para).applyMatrix4(R.g.matrixWorld); R.camCF.position.copy(a); R.camCF.lookAt(b); R.camCF.updateMatrixWorld(); rd.render(scn, R.camCF); });
      R.rt.scissorTest = false; R.rt.viewport.set(0, 0, 512, 288); R.rt.scissor.set(0, 0, 512, 288); R.mosaicoN = (R.mosaicoN || 0) + 1;
    } catch (e) { if (!R._errMos) { R._errMos = true; console.warn('[Residencial] mosaico CFTV', e); } }
    finally { rd.setRenderTarget(ant); rd.shadowMap.autoUpdate = au; R.mosaico.visible = v0; R.mosaicoOv.visible = v1; }
    void view;
  }
  function iniciar(R, g0) {
    R.luzes = {}; R.portas = ['portaE', 'portaD'].map((n) => g0.children.find((x) => x.userData && x.userData.parte === n)).filter(Boolean); R.portas.forEach((p) => { p.userData.x0 = p.position.x; }); R.portaK = 0;
    R.instExt = KIT.luzesExt(R, g0, (m) => m.emissive.getHex() !== 0x16a34a);   /* [248ª] letreiros apagam sem energia */
    R.portao = g0.children.find((x) => x.userData && x.userData.parte === 'portao'); if (R.portao) R.portao.userData.x0 = R.portao.position.x; R.portaoK = 0; R.tPortao = 0; R.lav = { ativo: false, prog: 0, lavados: 0 };
  }
  function passo(R, dt, rel, view, viajando, dtReal) {
    const cf = R.cf, PL = plano(cf), dtL = dtReal || dt;
    /* lavagem (roda mesmo sem o interior montado: o estado vive em R.lav) */
    if (R.lav.ativo) { R.lav.prog = Math.min(1, R.lav.prog + dtL / R.lav.dur); if (R.lav.prog >= 1) { R.lav.ativo = false; R.lav.lavados++; KIT.toast('🚗✨ Lavagem concluída no ' + cf.nome + '.'); } }
    const B = R.braco; if (B && B.raiz.parent) { const on = R.lav.ativo; B.t += dt; const u = R.lav.prog, sw = on ? Math.sin(u * TAU * 3) : 0; B.torre.rotation.y += ((on ? -0.25 + sw * 0.75 : 0.6) - B.torre.rotation.y) * Math.min(1, dt * 3); B.ombro.rotation.z += ((on ? 0.25 + 0.15 * Math.sin(B.t * 1.3) : 0.6) - B.ombro.rotation.z) * Math.min(1, dt * 3); B.cot.rotation.z += ((on ? -0.95 : -1.6) - B.cot.rotation.z) * Math.min(1, dt * 3); B.pun.rotation.z = -(B.ombro.rotation.z + B.cot.rotation.z); if (on) B.esc.rotation.y += dt * 18; B.agua.visible = on;
      if (on) { const a = B.agua.geometry.attributes.position; for (let i = 0; i < a.count; i++) { const f = ((B.t * 2 + i / a.count) % 1); a.setXYZ(i, Math.sin(i * 12.9) * 0.3 * f, -0.75 - f * 1.0, Math.cos(i * 7.3) * 0.3 * f); } a.needsUpdate = true; } }
    if (viajando || !rel) return;
    /* portas automáticas da portaria e portão da garagem */
    const dP = Math.hypot(rel.p.x, rel.p.z - cf.D / 2), alvo = dP < 3.5 && rel.pes < 2 ? 1 : 0; R.portaK += (alvo - R.portaK) * Math.min(1, dt * 4); R.portas.forEach((p) => { p.position.x = p.userData.x0 + Math.sign(p.userData.x0) * 1.1 * R.portaK; });
    if (R.tPortao > 0) R.tPortao -= dt; const gx = (PL.portao.x0 + PL.portao.x1) / 2, perto = rel.pes < 2.5 && Math.hypot(rel.p.x - gx, rel.p.z + cf.D / 2) < 4; R.portaoK += (((R.tPortao > 0 || perto) ? 1 : 0) - R.portaoK) * Math.min(1, dt * 1.2); if (R.portao) R.portao.position.x = R.portao.userData.x0 - (PL.portao.x1 - PL.portao.x0 + 0.2) * R.portaoK;
    /* andar atual: câmeras PTZ, robôs copeiros, porteiro; TV (1×/s); mosaico do CFTV (2×/s, só perto) */
    const A = R.andares.get(rel.k); R.t2 = (R.t2 || 0) + dt;
    R.andares.forEach((Q) => { if (Q.modo === 'cheio') (Q.cams || []).forEach((c, i) => { if (c.userData.parada) return; c.rotation.y = c.userData.base + Math.sin(R.t * 0.35 + i + (c.userData.fase || 0)) * 0.9; }); (Q.robos || []).forEach((rb) => { if (Q.modo === 'cheio') rb.passo(dt, view._camera); }); });
    if (R._camsT && R.andares.get(0) && R.andares.get(0).modo === 'cheio') R._camsT.forEach((c) => { if (c.userData.parada) return; c.rotation.y = c.userData.base + Math.sin(R.t * 0.3) * 0.9; });
    if (R.porteiro && R.porteiro.g.parent) { try { R.porteiro.mixer.update(dt); } catch (e) { /* ignora */ } }
    if (A && rel.dentro) robos(R, A, rel);
    const tv = R.eng._residencialPredioTv; if (tv && rel.dentro && rel.k > 0 && R.t2 > 1) { R.t2 = 0; desenharNoticias(tv); }
    if (A && rel.k === 0 && A.modo === 'cheio') { const c = PL.cftv; const dm = Math.hypot(rel.p.x - (c.x0 + c.x1) / 2, rel.p.z - (c.z0 + c.z1) / 2); R.tMos = (R.tMos || 0) + dt; if (dm < 10 && R.tMos > 0.5 && (R.cftvEst || 'ok') === 'ok') { R.tMos = 0; mosaico(R, view); } }
  }
  function acao(R, rel) {
    const PL = plano(R.cf), cf = R.cf;
    if (!rel.dentro) return null;
    if (rel.k === 0) {
      if (Math.hypot(rel.p.x + 6, rel.p.z - (cf.D / 2 - 4.2)) < 2.2) return { id: 'residencialPredio-porteiro', m: null, rotulo: 'falar com o porteiro', executar: () => { const f = ['Bom dia! Bem-vindo ao ' + cf.nome + '.', 'Os elevadores ficam no hall, logo atrás da portaria.', 'A garagem fica nos fundos; o serviço de lavagem é no box azul.', 'Encomendas ficam nas caixas de correio à esquerda.']; const t = f[(R.fala = (R.fala || 0) + 1) % f.length]; KIT.toast('🤖 Porteiro: ' + t); try { if (window.speechSynthesis) { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'pt-BR'; speechSynthesis.speak(u); } R.porteiro && R.porteiro.tocar('acenar', 0.25); } catch (e) { /* ignora */ } } };
      const c = PL.cftv; if (Math.hypot(rel.p.x - (c.x1 - 1.3), rel.p.z - (c.z0 + c.z1) / 2) < 1.6) return { id: 'residencialPredio-portao', m: null, rotulo: 'liberar o portão da garagem', executar: () => { R.tPortao = 12; KIT.beep(900, 0.25); KIT.toast('🔓 Central de monitoramento: portão da garagem liberado por 12 s.'); } };
      if (Math.hypot(rel.p.x - (PL.lavagem.x - 2.0), rel.p.z - (PL.lavagem.z + 2.6)) < 1.8) return { id: 'residencialPredio-lavar', m: null, rotulo: R.lav.ativo ? 'parar a lavagem' : 'iniciar a lavagem do carro', executar: () => { if (R.lav.ativo) { R.lav.ativo = false; KIT.toast('⏹ Lavagem interrompida (' + Math.round(R.lav.prog * 100) + ' %).'); } else lavar(R); } };
    } else {
      const ia = aptoDe(rel.p); if (ia >= 0) { const [sx, sz] = APTOS[ia]; if (Math.hypot(rel.p.x - sx * 3.3, rel.p.z - sz * 1.9) < 1.3) { const ch = rel.k + ':' + ia, on = R.luzes[ch] !== false; return { id: 'residencialPredio-luz', m: null, rotulo: on ? 'apagar as luzes do apto ' + nomeApto(rel.k, ia) : 'acender as luzes do apto ' + nomeApto(rel.k, ia), executar: () => { R.luzes[ch] = !on; const A = R.andares.get(rel.k), L = A && A.luzes && A.luzes[ia]; if (L) L.g.visible = !on; KIT.beep(400, 0.05); } }; } }
    }
    return null;
  }
  function lavar(R, dur) { if (!R) return false; R.lav = Object.assign(R.lav || {}, { ativo: true, prog: 0, dur: dur || 40 }); KIT.toast('💧 Lavagem robótica iniciada (' + Math.round(R.lav.dur) + ' s): pré-lavagem, escovação, enxágue e secagem.'); return true; }
  const RUN = KIT.criarRuntime({
    nome: 'residencialPredio', rotulo: 'Residencial', cfg: cfgDe, andar, iniciar, passo, acao, alcance: 22,
    yAndar: (R, k) => yA(k), elevadores: (R) => plano(R.cf).elev, nomeAndar: (R, k) => (k === 0 ? 'térreo (portaria e garagem)' : k + 'º andar'),
    desejados: (R, rel, d) => { if (rel.dentro && rel.pes > R.cf.H - 0.5) { d.clear(); d.set(R.cf.N - 1, 'leve'); } },
    descartar: (R) => { if (R.rt) { R.rt.dispose(); R.rt = null; } },
    aoDescartar: (R, k) => { if (k === 0) { R.braco = null; R.porteiro = null; R.mosaico = null; R._mosMat = null; R._camsT = null; if (R.rt) { R.rt.dispose(); R.rt = null; } } },
  });

  /* ─────────── ESTRUTURAS ─────────── */
  function estruturas(o) {
    const cf = cfgDe(o), PL = plano(cf), W = cf.W, D = cf.D, N = cf.N, H = cf.H, out = { paredes: [], blocos: [], lajes: [], rampas: [], raio: Math.hypot(W, D) / 2 + 8 }, w = W / 2, d = D / 2;
    out.lajes.push({ x: 0, z: 0, w: W, d: D, y: 0.02 });
    for (let k = 1; k <= N; k++) KIT.retMenos({ x0: -w + 0.1, x1: w - 0.1, z0: -d + 0.1, z1: d - 0.1 }, k < N ? PL.furos : PL.furos.slice(0, 1)).forEach((r) => out.lajes.push({ x: (r.x0 + r.x1) / 2, z: (r.z0 + r.z1) / 2, w: r.x1 - r.x0, d: r.z1 - r.z0, y: k * PE }));
    out.paredes.push([-w, d, -1.2, d, 0, H, 0.25], [1.2, d, w, d, 0, H, 0.25], [-1.2, d, 1.2, d, 2.6, H, 0.25], [-w, -d, w, -d, PE, H, 0.25], [-w, -d, PL.portao.x0, -d, 0, PE, 0.25], [PL.portao.x1, -d, w, -d, 0, PE, 0.25], [-w, -d, -w, d, 0, H, 0.25], [w, -d, w, d, 0, H, 0.25]);
    const seg = (s, vaos, y0, y1, esp) => { const porX = Math.abs(s[3] - s[1]) < 1e-6, a = porX ? Math.min(s[0], s[2]) : Math.min(s[1], s[3]), b = porX ? Math.max(s[0], s[2]) : Math.max(s[1], s[3]); KIT.trechos(a, b, vaos).forEach(([u0, u1]) => out.paredes.push(porX ? [u0, s[1], u1, s[1], y0, y1, esp] : [s[0], u0, s[0], u1, y0, y1, esp])); };
    PL.hall.forEach((p, i) => { if (i < 4) seg(p.s, p.vaos, PE, H, 0.15); else seg(p.s, p.vaos, 0, H, 0.15); });
    seg([-3, 1.25, 3, 1.25], [{ c: -1.5, w: 1.1 }, { c: 1.5, w: 1.1 }], 0, PE, 0.15); seg([-w, -1.25, 3, -1.25], [{ c: -4.25, w: 1.0 }, { c: PL.esc.porta, w: 1.0 }], 0, PE, 0.15); seg([3, -1.25, w, -1.25], [], 0, PE, 0.15);
    PL.mestras.forEach((p) => seg(p.s, null, PE, H, 0.15));
    [-1, 1].forEach((s) => seg([s * 4.75, -1.25, s * 4.75, 1.25], [{ c: 0, w: 1.7 }], PE, H, 0.1));   /* [248ª] salas técnicas do andar-tipo */
    seg([3, -4.2, 9, -4.2], [{ c: 4.4, w: 0.9 }, { c: 7.5, w: 0.9 }], 0, PE, 0.15); seg([6, -4.2, 6, -1.25], null, 0, PE, 0.12); seg([9, -4.2, 9, -1.25], null, 0, PE, 0.15);   /* salas do térreo */
    APTOS.forEach(([sx, sz]) => PL.apto.forEach((q) => { if (q.u != null) seg([sx * q.u, sz * q.v0, sx * q.u, sz * q.v1], (q.vaos || []).map((v) => ({ c: sz * v.c, w: v.w })), PE, H, 0.1); else seg([sx * q.u0, sz * q.v, sx * q.u1, sz * q.v], (q.vaos || []).map((v) => ({ c: sx * v.c, w: v.w })), PE, H, 0.1); }));
    PL.pilaresGar.forEach(([x, z]) => out.paredes.push([x, z, x, z, 0, PE, 0.45]));
    { const c = PL.cftv; out.paredes.push([c.x0, c.z0, c.x1, c.z0, 0, PE, 0.06], [c.x0, c.z0 + 1.0, c.x0, c.z1, 0, PE, 0.06]); }
    const e = PL.esc; for (let k = 0; k < N; k++) { const y = k * PE, cx = (e.voo[0] + e.voo[1]) / 2, comp = e.voo[1] - e.voo[0]; out.rampas.push({ x: cx, z: (e.b1[0] + e.b1[1]) / 2, w: comp, d: e.b1[1] - e.b1[0], y0: y, y1: y + PE / 2, eixo: 'x', sobe: 1 }); out.lajes.push({ x: (e.meio[0] + e.meio[1]) / 2, z: (e.z0 + e.z1) / 2, w: e.meio[1] - e.meio[0], d: e.z1 - e.z0, y: y + PE / 2 }); out.rampas.push({ x: cx, z: (e.b2[0] + e.b2[1]) / 2, w: comp, d: e.b2[1] - e.b2[0], y0: y + PE / 2, y1: y + PE, eixo: 'x', sobe: -1 }); out.paredes.push([e.voo[0], -2.7, e.voo[1], -2.7, y, y + PE, 0.1]); }
    out.paredes.push([-w, d, w, d, H, H + 1.4, 0.2], [-w, -d, w, -d, H, H + 1.4, 0.2], [-w, -d, -w, d, H, H + 1.4, 0.2], [w, -d, w, d, H, H + 1.4, 0.2]);
    out.paredes.push([-3.2, -4.4, 3.2, -4.4, H, H + 3.4, 0.2], [-3.2, 4.4, 3.2, 4.4, H, H + 3.4, 0.2], [3.2, -4.4, 3.2, 4.4, H, H + 3.4, 0.2], [-3.2, -1.4, -3.2, 4.4, H, H + 3.4, 0.2], [-3.2, -4.4, -3.2, -2.6, H, H + 3.4, 0.2]);
    out.lajes.push({ x: 0, z: 0, w: 6.8, d: 9.2, y: H + 3.5 }, { x: 0, z: d + 1.6, w: 8, d: 3.2, y: 3.35 });
    return out;
  }
  KIT.estruturas(TIPO, estruturas);
  function esgoto(o) { const cf = cfgDe(o), ap = (cf.N - 1) * 4, a = { vaso: ap, lavatorio: ap, chuveiro: ap, piaCozinha: ap, ralo: ap * 2 }, uhc = a.vaso * 6 + a.lavatorio + a.chuveiro * 2 + a.piaCozinha * 3 + a.ralo; return { apartamentos: ap, aparelhos: a, uhc, tubosQueda: '8 × DN 100 (2 por prumada de apartamento: banheiro e cozinha)', caixaGordura: 'Caixa de gordura dupla (CGD, NBR 8160) para ' + ap + ' cozinhas', coletor: 'DN 100 no teto da garagem, i = 1 %', ramalPredial: uhc > 700 ? 'DN 150' : 'DN 100', vazaoLs: +(0.3 * Math.sqrt(uhc)).toFixed(2), destino: 'Caixa de inspeção → PV da rua → ETE',
    /* [248ª] rede urbana: 3,5 moradores/apto × 200 L/hab·dia; C = 0,8; K1·K2 = 1,8 */
    populacao: Math.round(ap * 3.5), consumoLpd: 200, retorno: 0.8, aguaLs: +(ap * 3.5 * 200 / 86400).toFixed(4), aguaMaxHoraLs: +(ap * 3.5 * 200 * 1.8 / 86400).toFixed(4), vazaoRedeLs: +(ap * 3.5 * 200 * 0.8 * 1.8 / 86400).toFixed(4), dnRamal: uhc > 700 ? 150 : 100,
    saida: { lx: -cf.W / 2 - 0.9, lz: -cf.D / 2 + 6 }, hidrometro: { lx: cf.W / 2 - 2.5, lz: cf.D / 2 + 1.0 } }; }

  /* ─────────── painel e registro ─────────── */
  function painel(obj) {
    const c = cfgDe(obj), R = RUN.RT.get(obj.id), es = esgoto(obj), mont = R ? [...R.andares.keys()] : [];
    return '<div class="map-panel-section residencialPredio"><div class="map-panel-section-title">🏢 Prédio residencial (' + c.N + ' andares, ' + (c.N - 1) * 4 + ' apartamentos, ' + c.H.toFixed(0) + ' m)</div>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px"><label class="map-panel-field"><span>Nome</span><input data-r="nome" value="' + KIT.esc(c.nome) + '" maxlength="26"></label><label class="map-panel-field"><span>Andares (4–30)</span><input data-r="andares" type="number" min="4" max="30" value="' + c.N + '"></label>'
      + '<label class="map-panel-field"><span>Número</span><input data-r="numero" value="' + KIT.esc(c.numero) + '" maxlength="6"></label><label class="map-panel-field"><span>Fachada</span><select data-r="cor">' + Object.keys(CORES).map((k) => '<option value="' + k + '"' + (k === c.cor ? ' selected' : '') + '>' + k + '</option>').join('') + '</select></label></div>'
      + '<button type="button" class="btn sm primary" data-r-ok style="width:100%;margin-top:4px">Aplicar</button>'
      + '<button type="button" class="btn sm" data-r-lavar style="width:100%;margin-top:4px">💧 Iniciar lavagem robótica</button>'
      + '<div style="font-size:11px;opacity:.85;margin-top:6px;line-height:1.45">Interior por andar (setor) só perto/dentro' + (mont.length ? ' — montados: ' + mont.join(', ') : '') + '. E: elevador (hall), porteiro, portão (central de monitoramento), lavagem (painel azul), luzes (interruptor no hall do apto).<br>🚽 Esgoto: ' + es.uhc + ' UHC, ' + es.caixaGordura + ', ramal ' + es.ramalPredial + ' → PV da rua.<br>⚡ Por andar: sala dos disjuntores (3 painéis com porta — iluminação, ar-condicionado, tomadas dos aptos; geral de cada subsistema; QGBT no térreo) e sala de telecom (rack + poço de calha). TV sem rede mostra "SEM REDE".</div>' + KIT.htmlInfra(obj) + '</div>';
  }
  function wire(panel, obj, ctx, salvar) {
    const q = (s) => panel.querySelector('.residencialPredio ' + s); if (!q('[data-r-ok]')) return;
    q('[data-r-ok]').addEventListener('click', () => { const v = (k) => q('[data-r="' + k + '"]').value, n = Math.round(cl(+v('andares') || 12, 4, 30)); salvar({ resid: Object.assign({}, obj.resid || {}, { nome: v('nome').trim() || 'RESIDENCIAL', andares: n, numero: v('numero').trim() || '247', cor: v('cor') }), altura: +(n * PE + 5.4).toFixed(1) }); });
    q('[data-r-lavar]').addEventListener('click', () => lavar(RUN.RT.get(obj.id)));
  }
  const colisores = (W, D, H) => [[0, D / 4 + 0.6, W, D / 2 + 1.2, H], [0, -2.7, 6, 3, H], [-W / 2 + 0.15, -D / 4, 0.3, D / 2, H], [W / 2 - 0.15, -D / 4, 0.3, D / 2, H]].concat([-7.5, 4.5, 10.5].map((x) => [x, -6.6, 0.45, 0.45, PE]));
  const md = (n, rot) => ({ rotulo: rot, info: 'Objeto único: exterior fundido; interior por andar (setor) só perto/dentro', w: 30, d: 24, h: n * PE + 5.4, build: construir, depois: RUN.depois, colisores });
  KIT.registrarTipo(TIPO, { rotulo: 'Prédio residencial', categoria: 'cidade', perfil: { w: 30, d: 24, h: 41.4, y0: 0, color: 0xd8c9ad }, icone: '<path d="M5 22V4h14v18"/><path d="M8 7h2M14 7h2M8 11h2M14 11h2M8 15h2M14 15h2"/><path d="M10 22v-3h4v3"/>',
    od: { rotulo: 'Prédio residencial', padrao: 'r12', naoApoio: true, semEmpilhar: true, painelExtra: painel, wireExtra: wire, modelos: { r12: md(12, 'Residencial — 12 andares (44 aptos)'), r8: md(8, 'Residencial — 8 andares (28 aptos)'), r20: md(20, 'Residencial — 20 andares (76 aptos)') } } });
  KIT.docs(TIPO, { r: 'Prédio residencial multifamiliar como objeto único: térreo com portaria (portas de vidro automáticas, balcão com porteiro-robô, caixas de correio), central de monitoramento com mosaico de 4 câmeras ao vivo e botão do portão, garagem com pilares, vagas, carros e serviço de lavagem com braço robótico; andares-tipo com hall central, 2 elevadores, escada de emergência com porta corta-fogo, câmeras PTZ e 4 apartamentos mobiliados (sala com TV do noticiário, cozinha americana, mesa de jantar, quarto, banheiro), janelas com vista para fora, robôs copeiros; cobertura com terraço, deck, pergolado e parapeito.', u: 'Catálogo › Cidade › Prédio residencial. Painel: nome, número, andares (4–30), cor da fachada, botão de lavagem. No 3D: entre pela portaria (as portas abrem sozinhas); E no hall chama o elevador; E perto do porteiro fala com ele; E no console da central de monitoramento libera o portão da garagem; E no painel azul da lavagem inicia/para o braço robótico; E no interruptor do hall de entrada de cada apartamento acende/apaga os spots. O robô copeiro aparece no apartamento em que você está e circula entre cozinha, sala e quarto. API: Residencial.lavar(id), .chamar(id, andar), .esgoto(obj).', m: 'Pé-direito 3,0 m (forro a 2,60 m); apartamento de ≈ 150 m² (planta espelhada, 4 por andar); janelas 1,80 × 1,50 m com peitoril de 0,90 m em módulos de 3 m; hall 11 × 2,5 m; poços 2,6 × 2,7 m; escada em U de 20 espelhos de 15 cm; parapeito do terraço 1,10 m + guarda-corpo; tubos de queda DN 100, caixa de gordura dupla (NBR 8160).', f: 'Arquivo js/objetos/od-residencial.js, com o Kit 247 (od-estacionamento.js). Exterior juntado por material (pele com as janelas numa textura repetida — 1 material para as 4 fachadas, só a face de fora). Interior por andar (setor) só com a câmera perto/dentro: andar atual completo, vizinhos só paredes e lajes, um andar por quadro, descarte a mais de 2 andares, InteriorCulling/ChunkCulling em cada andar. Cadeiras e carros em InstancedMesh; spots de cada apartamento num grupo próprio (interruptor); TV com CanvasTexture redesenhada 1×/s; mosaico do CFTV com WebGLRenderTarget (4 viewports) renderizado 2×/s só com você a menos de 10 m da central; robôs copeiros (GuiaRobo) só no apartamento onde você está (no máximo 2 ao mesmo tempo).' });
  /* [248ª] instalações e consumidor da rede elétrica */
  KIT.instalacoes(TIPO, { cfg: cfgDe, andares: (cf) => Array.from({ length: cf.N }, (_, i) => i), circuitos: (cf, k) => circAndar(k), tensao: '220/127 V trifásico', rack: 'Rack de telecom' });
  KIT.consumidor(TIPO, (o, h) => { if (!KIT._getKey(o, 'M|*')) return 0; const cf = cfgDe(o), ap = (cf.N - 1) * 4; return ap * 1500 * KIT.perfilResid(h == null ? 12 : h) * (KIT._getKey(o, 'M|ac') ? 1 : 0.6) + 15000; });
  window.Residencial = { cfgDe, plano, estruturas, esgoto, RT: RUN.RT, chamar: RUN.chamar, lavar: (id, dur) => lavar(RUN.RT.get(id), dur), estadoLavagem: (id) => { const R = RUN.RT.get(id); return R ? Object.assign({}, R.lav) : null; }, PE };
})();
