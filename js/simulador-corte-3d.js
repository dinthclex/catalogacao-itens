/* =====================================================================================================================
 * js/simulador-corte-3d.js — SIMULADOR DO CORTE DO "VER EM 3D": DESENHO AO VIVO DO QUE CADA OPÇÃO FAZ (window.SimuladorCorte3D)
 *
 * [300ª rodada, 29/10/2026] Pedido (verbatim): "Sobre as opções de corte, deve ter algum desenho renderizado representativa que deve aparecer
 * em uma janela à parte para poder se ter noção do que acontece quando se ativa/desativa, seleciona/deseleciona cada opção dessas."
 *
 * Janela flutuante (não bloqueia as Configurações 3D: dá para mexer nas opções com ela aberta) com uma cena de exemplo renderizada pelo
 * three.js — vista DE CIMA (padrão) ou EM 3D (arrastar gira, roda aproxima):
 *   • a câmera do jogador (seta), o frustum (leque azul até o Fim/far), os anéis da Distância de renderização, do Fim, do corte final
 *     (o menor dos dois), dos chunks ativos, dos cabos, de "objetos pequenos só de perto", da carga (+6 m), da pré-carga, da distância
 *     adaptativa e da lógica — cada um só aparece quando a opção correspondente está valendo;
 *   • a grade dos blocos (setor/chunk): verde = bloco ativo (tudo), azul = bloco dentro da vista além do raio (só estrutura/grandes),
 *     roxo = pré-carregado fora da vista;
 *   • ~330 objetos de exemplo em posições fixas (distribuídos em escala logarítmica de 1,5 a 420 m, para haver objetos em qualquer zoom):
 *     pequenos, médios, grandes (árvores/lajes), paredes com portas e janelas, cabos. Desenhados = cor do tipo; HLOD = magenta (fundidos);
 *     cortados = fantasmas cinza (ou vermelhos quando a opção que os cortou está sob o mouse);
 *   • ao lado, a contagem por motivo (além da distância/Fim, fora do frustum, chunks ativos, cabos, objetos pequenos, oclusão, limites,
 *     não montados) e "Última mudança": qual opção mudou e quantos objetos entraram/saíram do desenho.
 * As regras são uma réplica simplificada das de js/engine3d.js (_corteSetores, _updateFrameBudgetCulling, _cfgRes, _distObrigatoria299,
 * _lodEfetivo) e js/scene-streamer.js (raio de carga), com os valores ATUAIS da tela (lidos ao vivo por Config3DRelacoesCorte.leitor).
 * Tamanhos dos objetos fora de escala (aumentados para aparecer no zoom); distâncias em escala.
 * Renderiza só quando algo muda (sem laço contínuo). JavaScript global puro; usa o THREE global (r160); funciona em file:///.
 *
 * [375ª D] Pedido (verbatim): "ao se clicar na barra de título da janela que se abre a fim de movê-la, a janela acaba indo para trás. Observe o
 * que foi feito na janela 'Como a renderização funciona' e adicione funcionalidades na janela '🖼️ Simulador do corte', por exemplo, como poder
 * se mover pelo cenário fictício montado. Deve haver uma geração procedural com uma semente fixa configurável."
 * Causa: WindowManager.focus numera a partir de 961, abaixo das Configurações 3D → agora Janelas351.porCima.
 * Novo: andar pelo cenário (WASD ou setas, Shift corre; ou "anda sozinho"), 👁 Pelos olhos do jogador, cenários procedurais (espalhado, bairro,
 * prédio, floresta) com semente e quantidade, "Experimentar aqui" (mexe nas opções só do desenho, sem gravar nada) e 📤 Exportar página.
 * O jogador fica sempre na origem do cálculo: os objetos são guardados na posição do mundo (wx, wz) e deslocados por ele; o giro é do frustum
 * (YAW), não do mundo — por isso os blocos do corte continuam presos ao mapa enquanto se anda, como no motor.
 * ===================================================================================================================== */
(function moduloSimuladorCorte() {
  'use strict';
  if (window.SimuladorCorte3D) return;
  const n1 = (v) => (Math.round(v * 10) / 10).toLocaleString('pt-BR');
  let J = null;   /* estado da janela aberta */
  /* ─────────── cena de exemplo (sempre a mesma: semente fixa) ─────────── */
  function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function gerarEspalhado(hHalf, semente, qtd) {
    const R = rng(semente), objs = [], paredes = [];
    const P = [[-7, 13, 5, 13], [9, 28, 9, 50], [-34, 58, -12, 62], [22, 92, 48, 97], [-64, 128, -30, 140], [34, 178, 66, 172], [-18, 248, 16, 252], [-12, 7, -12, 22], [70, 40, 70, 75]];
    P.forEach(([x0, z0, x1, z1], i) => {
      const L = Math.hypot(x1 - x0, z1 - z0), w = { x0, z0, x1, z1, h: 2.8, i }; paredes.push(w);
      objs.push({ tipo: 'parede', x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: L / 2, h: 2.8, est: true, sempre: true, ang: Math.atan2(z1 - z0, x1 - x0), L, parede: i, dc: 1 });
      [0.3, 0.7].forEach((f, k) => objs.push({ tipo: k ? 'janela' : 'porta', x: x0 + (x1 - x0) * f, z: z0 + (z1 - z0) * f, r: 0.5, h: k ? 1.2 : 2.1, est: true, ang: Math.atan2(z1 - z0, x1 - x0), parede: i, dc: 3 }));
    });
    for (let i = 0; i < qtd; i++) {
      const u = R(), d = 1.5 * Math.pow(420 / 1.5, u), naVista = R() < 0.72, a = naVista ? (R() * 2 - 1) * (hHalf + 0.35) : R() * Math.PI * 2, x = Math.sin(a) * d, z = Math.cos(a) * d, t = R();
      if (t < 0.48) objs.push({ tipo: 'pequeno', x, z, r: 0.12 + R() * 0.11, h: 0.15 + R() * 0.2, dc: 1 });
      else if (t < 0.7) objs.push({ tipo: 'medio', x, z, r: 0.45 + R() * 0.8, h: 0.8 + R() * 1.2, dc: 2 });
      else if (t < 0.81) objs.push({ tipo: R() < 0.6 ? 'arvore' : 'laje', x, z, r: 2.4 + R() * 3.8, h: 3 + R() * 6, sempre: true, dc: 2 });
      else if (t < 0.93) objs.push({ tipo: 'cabo', x, z, r: 0.35 + R() * 0.5, h: 0.05, fino: R() < 0.4, ang: R() * Math.PI, dc: 3 });
      else objs.push({ tipo: 'medio', x, z, r: 0.6 + R() * 0.6, h: 1.0, dc: 2 });
    }
    return { objs, paredes };
  }
  /* [375ª D] geração procedural: a mesma semente (com o mesmo cenário e quantidade) monta sempre o mesmo lugar. 300/300/espalhado = o de sempre. */
  const CEN = { espalhado: '🎯 Espalhado (padrão)', bairro: '🏙️ Bairro com ruas', predio: '🏢 Andar de um prédio', floresta: '🌲 Floresta' };
  function gerarCena(hHalf, op) {
    op = Object.assign({ cen: 'espalhado', semente: 300, qtd: 300 }, op || {}); const R = rng(op.semente), objs = [], paredes = [], N = op.qtd, ent = (a, b) => a + (b - a) * R(); let i = 0;
    const parede = (x0, z0, x1, z1, abre) => { const L = Math.hypot(x1 - x0, z1 - z0), ang = Math.atan2(z1 - z0, x1 - x0), k = paredes.length; paredes.push({ x0, z0, x1, z1, h: 2.8, i: k }); objs.push({ tipo: 'parede', x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: L / 2, h: 2.8, est: true, sempre: true, ang, L, parede: k, dc: 1 }); (abre || []).forEach(([t, f]) => objs.push({ tipo: t, x: x0 + (x1 - x0) * f, z: z0 + (z1 - z0) * f, r: 0.5, h: t === 'porta' ? 2.1 : 1.2, est: true, ang, parede: k, dc: 3 })); };
    const pequeno = (x, z) => objs.push({ tipo: 'pequeno', x, z, r: ent(0.08, 0.23), h: ent(0.15, 0.35), dc: 1 }), medio = (x, z) => objs.push({ tipo: 'medio', x, z, r: ent(0.45, 1.1), h: ent(0.7, 1.8), dc: 2 }), arv = (x, z) => objs.push({ tipo: 'arvore', x, z, r: ent(0.9, 2.6), h: ent(3, 9), sempre: true, dc: 2 }), cabo = (x, z) => objs.push({ tipo: 'cabo', x, z, r: ent(0.35, 0.9), h: 0.05, fino: R() < 0.4, ang: R() * Math.PI, dc: 3 });
    if (op.cen === 'bairro') {   /* quadras de 34 m com ruas de 10 m */
      const q = 44, m = Math.max(1, Math.round(Math.sqrt(N / 12) / 2)); for (let a = -m; a < m; a++) for (let b = -m; b < m; b++) { const cx = a * q + q / 2, cz = b * q + q / 2; [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([s, t]) => { const w = ent(9, 14), p = ent(9, 14); if (R() < 0.85) objs.push({ tipo: 'predio', x: cx + s * 8.5, z: cz + t * 8.5, r: Math.hypot(w, p) / 2, w, p, h: ent(4, 26), est: true, sempre: true, dc: 2 }); else for (let k = 0; k < 4; k++) arv(cx + s * ent(4, 14), cz + t * ent(4, 14)); }); }
      const T = m * q; for (; objs.length < N && i < N * 4; i++) { const linha = Math.round(ent(-m, m)) * q, ao = ent(-T, T), lado = R() < 0.5 ? -1 : 1, t = R(); const p = (af) => (R() < 0.5 ? [linha + lado * af, ao] : [ao, linha + lado * af]); if (t < 0.4) medio(...p(2.6)); else if (t < 0.6) arv(...p(4.6)); else if (t < 0.9) pequeno(...p(4.2)); else cabo(...p(4.4)); }
    } else if (op.cen === 'predio') {   /* corredor de 3 m com salas dos dois lados; a cada 5 salas, um corredor cruzado */
      const salas = Math.max(6, Math.round(N / 14)), nl = Math.ceil(salas / 10); let feitas = 0;
      for (let c = 0; c < nl; c++) { const ox = (c % 2 ? -1 : 1) * Math.ceil(c / 2) * 20; for (let k = 0; k < 10 && feitas < salas; k++, feitas++) { const s = k % 2 ? 1 : -1, z0 = -10 + Math.floor(k / 2) * 6 + (Math.floor(k / 2) > 2 ? 3 : 0), x = ox + s * 1.5, xf = ox + s * 8.5; parede(x, z0, x, z0 + 6, [['porta', ent(0.25, 0.75)]]); parede(x, z0, xf, z0); parede(xf, z0, xf, z0 + 6, [['janela', 0.3], ['janela', 0.7]]); if (k > 7 || feitas === salas - 1) parede(x, z0 + 6, xf, z0 + 6);
        const nM = 1 + Math.floor(R() * 4); for (let j = 0; j < nM; j++) { const mx = ox + s * ent(2.8, 7.4), mz = z0 + ent(1, 5); medio(mx, mz); const a = 1 + Math.floor(R() * 3); for (let y = 0; y < a; y++) pequeno(mx + ent(-0.6, 0.6), mz + ent(-0.6, 0.6)); if (R() < 0.5) cabo(mx + ent(-0.5, 0.5), mz); } } }
    } else if (op.cen === 'floresta') {
      const T = Math.sqrt(N) * 5.5; for (; i < N; i++) { const x = ent(-T, T), z = ent(-T, T), t = R(); if (Math.hypot(x, z) < 3) continue; if (t < 0.6) arv(x, z); else if (t < 0.8) pequeno(x, z); else medio(x, z); }
    } else return mundo(gerarEspalhado(hHalf, op.semente, op.qtd));
    return mundo({ objs, paredes });
  }
  /* guarda a posição do mundo e põe o jogador na origem do cálculo */
  function mundo(cena) { cena.objs.forEach((o) => { o.wx = o.x; o.wz = o.z; }); cena.paredes = cena.paredes.map((w) => Object.assign({}, w, { w: [w.x0, w.z0, w.x1, w.z1] })); return aplicarPose(cena, { x: 0, z: 0, yaw: 0 }); }
  function aplicarPose(cena, P) {
    cena.objs.forEach((o) => { o.x = o.wx - P.x; o.z = o.wz - P.z; o.d = Math.hypot(o.x, o.z); o.a = Math.atan2(o.x, o.z); });
    cena.paredes.forEach((w) => { w.x0 = w.w[0] - P.x; w.z0 = w.w[1] - P.z; w.x1 = w.w[2] - P.x; w.z1 = w.w[3] - P.z; }); cena.P = P; return cena;
  }
  let YAW = 0; const dA = (a) => { a -= YAW; while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; };   /* ângulo em relação a para onde o jogador olha */
  /* [374ª B] "deve ser possível fazer com o mapa aberto ou com um mapa fictício. O padrão deve ser com o mapa fictício, com valores reais e não
     simplesmente aproximados." — cena a partir do MAPA ABERTO: os objetos, paredes, portas e janelas do mapa com a posição e o tamanho de verdade
     (largura/profundidade do objeto, comprimento da parede), em volta de onde a câmera do 3D está (ou do centro do mapa), girados para o
     jogador olhar para a frente. Classificação para as regras do corte: < 50 cm = pequeno, até 3 m = médio, maior = grande (laje/árvore);
     cabos e vegetação pelo tipo. Até 6.000 itens (os mais perto). */
  function cenaDoMapa(cam) {
    const V = window.View3D, M = (V && V._map) || (window.MapView && MapView._map); if (!M) return null;
    const c = V && V._camera; let cx = 0, cz = 0, yaw = 0;
    if (c && V._container && V._container.isConnected) { cx = +c.x || 0; cz = +c.z || 0; yaw = +c.yaw || 0; }
    else { const xs = (M.objects || []).map((o) => +o.x || 0), zs = (M.objects || []).map((o) => +o.y || 0); if (xs.length) { cx = (Math.min(...xs) + Math.max(...xs)) / 2; cz = (Math.min(...zs) + Math.max(...zs)) / 2; } }
    /* a câmera do 3D olha para (−sin yaw, cos yaw)… no simulador o jogador olha para +z: gira o mapa por yaw */
    const cs = Math.cos(yaw), sn = Math.sin(yaw);
    const loc = (x, z) => { const dx = x - cx, dz = z - cz; return [dx * cs + dz * sn, -dx * sn + dz * cs]; };
    const objs = [], paredes = [];
    (M.walls || []).forEach((w, i) => { if (w.x1 == null) return; const [x0, z0] = loc(+w.x1, +w.y1), [x1, z1] = loc(+w.x2, +w.y2); const L = Math.hypot(x1 - x0, z1 - z0); if (L < 0.01) return; paredes.push({ x0, z0, x1, z1, h: +w.height || 2.8, i }); objs.push({ tipo: 'parede', x: (x0 + x1) / 2, z: (z0 + z1) / 2, r: L / 2, h: +w.height || 2.8, est: true, sempre: true, ang: Math.atan2(z1 - z0, x1 - x0), L, parede: i, dc: 1 }); });
    [['porta', M.portas], ['janela', M.janelas]].forEach(([t, L]) => (L || []).forEach((p) => { if (p.x == null) return; const [x, z] = loc(+p.x, +p.y); objs.push({ tipo: t, x, z, r: Math.max(0.3, (+p.largura || 0.9) / 2), h: t === 'porta' ? 2.1 : 1.2, est: true, ang: +p.angulo || 0, dc: 3 }); }));
    (M.objects || []).forEach((o) => {
      if (o.x == null || o.visibility === false) return; const [x, z] = loc(+o.x, +o.y); const w = +o.largura || +o.raio * 2 || 0.5, d = +o.profundidade || w, r = Math.max(w, d) / 2, h = +o.altura || 1, t = String(o.tipo || '');
      let tipo = r < 0.25 ? 'pequeno' : r < 1.5 ? 'medio' : 'laje'; if (/cabo/i.test(t)) tipo = 'cabo'; else if (/arvore|árvore|planta|vegeta|palmeira|bambu/i.test(t)) tipo = 'arvore';
      objs.push({ tipo, x, z, r: Math.max(0.03, r), h, sempre: tipo === 'laje' || tipo === 'arvore', ang: -(+o.angulo || 0) - yaw, dc: tipo === 'medio' || tipo === 'arvore' || tipo === 'laje' ? 2 : 1 });
    });
    objs.forEach((o) => { o.d = Math.hypot(o.x, o.z); });
    if (objs.length > 6000) { objs.sort((a2, b2) => a2.d - b2.d); objs.length = 6000; }
    return mundo({ objs, paredes, doMapa: true, nome: M.nome || '' });
  }
  /* ─────────── parâmetros da câmera do jogador ─────────── */
  function camJogador() {
    const e = window.View3D && View3D._engine, c = e && e.camera3;
    const fov = c && c.fov ? c.fov : 72, asp = c && c.aspect ? c.aspect : 16 / 9;
    return { fov, asp, hHalf: Math.atan(Math.tan(fov / 2 * Math.PI / 180) * asp) };
  }
  /* [304ª] pedido verbatim: "Sobre a janela do 'Simulador de corte - o que cada opção faz' os valores apresentados ali devem ser exatos,
     não aproximados. Ou seja, deve acessar os mesmos dados que o restante do 'Ver em 3D' acessa." — com o Ver em 3D aberto, os números
     vêm do PRÓPRIO motor (Engine3D): distância efetiva (_renderDistance, com a adaptativa), Fim real da câmera (camera3.far), corte da cena
     = o mesmo min() do _updateDistanceCulling, raios do _cfgRes (com "a distância manda"), tamanho do bloco e modo do _config, raio de carga
     do SceneStreamer; e o painel mostra as contagens REAIS do quadro (blocos, itens desenhados, montagem). Sem o 3D aberto, as mesmas
     fórmulas do motor aplicadas às Configurações. A cena desenhada continua sendo a de exemplo (os objetos do mapa não cabem num desenho). */
  function motor() { const e = window.View3D && View3D._engine; return e && e.camera3 && e._config && typeof e._renderDistance === 'function' ? e : null; }
  function cfgDoMotor(v, e) {
    const C = e._config, rd = e._renderDistance(), far = e.camera3.far, RC = e._cfgRes ? e._cfgRes() : null;
    v.rd = rd; v.far = far; v.corte = Math.min(rd, far); v.farU = Number.isFinite(+C.cameraZFar) && +C.cameraZFar > 0 ? +C.cameraZFar : null;
    v.manda = e._distObrigatoria299 ? e._distObrigatoria299() > 0 : C.distanciaManda299 !== false;
    v.limSusp = (window.RenderBudget373 && RenderBudget373.cfg ? RenderBudget373.cfg().distSuspende375 === true : false);   /* [375ª C] limites habilitados valem mesmo com a distância mandando */
    v.modo = C.objetoRenderModo || 'objeto'; v.tam = Math.max(2, Number(C.objetoChunkTamanho) || 10);
    if (RC) { v.ativos = RC.ativo; v.grande = RC.grande; v.hlod = RC.hlod; v.hcel = RC.hcel; }
    v.raio = +C.raioChunksAtivos || 32; v.cabos = +C.raioCabos || 10;
    try { const ss = window.SceneStreamer && SceneStreamer.info(e); v.cargaReal = ss && ss.raio != null ? ss.raio : null; v.montagem = ss; } catch (er) { /* segue */ }
    v.infoBlocos = e._corteBlocosInfo || null; v.fonte = 'motor';
    return v;
  }
  function cfgAtual() {
    if (J && J.local) { const v = J.local; v.corte = Math.min(v.rd, v.far); v.fonte = 'local'; v.cargaReal = null; return Object.assign({}, v); }   /* [375ª D] "Experimentar aqui" */
    if (window.SIM375_CFG) return Object.assign({}, window.SIM375_CFG);
    const sheet = document.querySelector('.mapconfig-sheet #mc-render-distance') ? document.querySelector('.mapconfig-sheet') : document.createElement('div');
    const e = motor();
    if (window.Config3DRelacoesCorte) { const v = Config3DRelacoesCorte.leitor(sheet); return e ? cfgDoMotor(v, e) : Object.assign(v, { fonte: 'config' }); }
    const C = (window.MapConfig && MapConfig._cache) || {}, rd = Math.max(3, +C.renderDistance || 42), far = +C.cameraZFar > 0 ? +C.cameraZFar : Math.max(rd * 2.4, 60);
    return { rd, far, corte: Math.min(rd, far), manda: C.distanciaManda299 !== false, modo: C.objetoRenderModo || 'chunk', tam: 16, ativos: true, raio: 32, grande: 2, cabos: 10, hlod: true, hcel: 48, neb: true, carga: true, lim: true, limN: 1200 };
  }
  /* ─────────── geometria 2D (vista de cima; jogador na origem olhando para +z) ─────────── */
  const dentroLeque = (x, z, hH, far) => { const d = Math.hypot(x, z); if (d > far) return false; if (d < 1e-6) return true; return Math.abs(dA(Math.atan2(x, z))) <= hH; };
  function segCaixa(x0, z0, x1, z1, b) {   /* segmento × caixa (slab) */
    let t0 = 0, t1 = 1; const dx = x1 - x0, dz = z1 - z0;
    for (const [p, dp, mn, mx] of [[x0, dx, b.x0, b.x1], [z0, dz, b.z0, b.z1]]) { if (Math.abs(dp) < 1e-9) { if (p < mn || p > mx) return false; } else { let a = (mn - p) / dp, c = (mx - p) / dp; if (a > c) [a, c] = [c, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, c); if (t0 > t1) return false; } }
    return true;
  }
  function caixaNoLeque(b, hH, far) {
    const cs = [[b.x0, b.z0], [b.x1, b.z0], [b.x0, b.z1], [b.x1, b.z1], [(b.x0 + b.x1) / 2, (b.z0 + b.z1) / 2]]; if (cs.some(([x, z]) => dentroLeque(x, z, hH, far))) return true;
    if (0 >= b.x0 && 0 <= b.x1 && 0 >= b.z0 && 0 <= b.z1) return true;
    for (const s of [-1, 1]) if (segCaixa(0, 0, Math.sin(YAW + s * hH) * far, Math.cos(YAW + s * hH) * far, b)) return true;
    for (let i = 0; i < 16; i++) { const a0 = YAW - hH + 2 * hH * i / 16, a1 = YAW - hH + 2 * hH * (i + 1) / 16; if (segCaixa(Math.sin(a0) * far, Math.cos(a0) * far, Math.sin(a1) * far, Math.cos(a1) * far, b)) return true; }
    return false;
  }
  const distCaixa = (b) => Math.hypot(Math.max(b.x0, Math.min(0, b.x1)), Math.max(b.z0, Math.min(0, b.z1)));
  function cruza(ax, az, bx, bz, cx, cz, dx, dz) { const d = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx); if (Math.abs(d) < 1e-9) return false; const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / d, u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / d; return t > 0.001 && t < 0.999 && u >= 0 && u <= 1; }
  /* ─────────── as regras (réplica simplificada do motor) ─────────── */
  function avaliar(cena, v, cam, op) {
    const hH = cam.hHalf, far = v.far, M = v.manda, k = Math.max(1, op.k || 1), P = cena.P || { x: 0, z: 0, yaw: 0 }; YAW = P.yaw;
    let corte = v.corte; const adaptOn = !M && op.fpsBaixo;
    if (adaptOn && v.aDist) corte = corte * 0.35;
    const R = { ativo: v.ativos !== false, raio: Math.max(4, v.raio, M ? corte : 0), grande: Math.max(0.25, v.grande), hlod: v.hlod !== false, hcel: Math.max(8, v.hcel), cabos: Math.max(2, v.cabos, M ? corte : 0) };
    const lod = M || v.modo !== 'objeto' ? 0 : (adaptOn && v.aLod ? 8 : (v.lod || 0)), lodR = adaptOn && v.aLod ? 0.5 : 0.25;
    const cargaR = v.cargaReal != null ? v.cargaReal : v.carga ? Math.max(8, corte) + 6 : Infinity,   /* [304ª] o raio do SceneStreamer, quando o 3D está aberto */ raioDet = !M && v.raioDet > 0 && v.raioDet < cargaR ? v.raioDet : 0;
    const tam = Math.max(2, v.tam || 16), blocos = new Map(), cel = new Map();
    const est = (o) => o.est || !R.ativo || o.r >= R.grande;
    cena.objs.forEach((o) => {
      o.motivo = null; o.hlodF = false;
      const dE = Math.max(0, o.d - o.r);
      if (!o.sempre && o.d > cargaR) { o.motivo = 'naoMontado'; return; }
      if (raioDet && !o.est && o.r < 0.3 && o.d > raioDet) { o.motivo = 'naoMontado'; return; }
      if (v.modo === 'objeto') {
        if (dE > corte) { o.motivo = 'distancia'; return; }
      } else {
        const bx = Math.floor((o.x + P.x) / tam), bz = Math.floor((o.z + P.z) / tam), kb = bx + ',' + bz; let b = blocos.get(kb);
        if (!b) { b = { x0: bx * tam - P.x, x1: (bx + 1) * tam - P.x, z0: bz * tam - P.z, z1: (bz + 1) * tam - P.z, k: kb }; b.dB = distCaixa(b); b.tela = b.dB <= corte && caixaNoLeque(b, hH, far); b.perto = !R.ativo || b.dB <= R.raio; blocos.set(kb, b);
          const cx = Math.floor((bx + 0.5) * tam / R.hcel), cz = Math.floor((bz + 0.5) * tam / R.hcel), ck = cx + ',' + cz; let ce = cel.get(ck); if (!ce) { ce = { x0: cx * R.hcel - P.x, x1: (cx + 1) * R.hcel - P.x, z0: cz * R.hcel - P.z, z1: (cz + 1) * R.hcel - P.z }; ce.perto = !R.ativo || distCaixa(ce) <= R.raio; cel.set(ck, ce); } b.cel = ce;
          b.pre = !b.tela && v.pre && b.dB <= corte && (b.dB <= Math.min(v.preRaio || 0, corte) || caixaNoLeque(b, hH + 25 * Math.PI / 180, far)); }
        o.bloco = b;
        if (b.dB > corte) { o.motivo = 'distancia'; return; }
        if (!b.tela) { o.motivo = 'frustum'; return; }
        if (!b.perto && !est(o)) { o.motivo = 'chunks'; return; }
        if (!b.perto && R.hlod && b.cel && !b.cel.perto && (o.tipo === 'parede' || o.tipo === 'porta' || o.tipo === 'janela' || o.r >= R.grande)) o.hlodF = true;
        if (o.tipo === 'cabo' && b.perto && o.d > (o.fino && !M ? Math.min(3, R.cabos) : R.cabos)) { o.motivo = 'cabos'; return; }
      }
      if (dE > far) { o.motivo = 'distancia'; return; }
      if (o.tipo !== 'parede') { const ang = Math.abs(dA(Math.atan2(o.x, o.z))), marg = o.d > 0.01 ? Math.asin(Math.min(1, o.r / o.d)) : Math.PI; if (ang > hH + marg) { o.motivo = 'frustum'; return; } }
      if (lod > 0 && o.r < lodR && dE > lod) { o.motivo = 'lod'; return; }
      if (v.ocl && o.tipo !== 'parede' && o.h <= 2.8 && cena.paredes.some((w) => w.i !== o.parede && cruza(0, 0, o.x, o.z, w.x0, w.z0, w.x1, w.z1))) { o.motivo = 'ocl'; return; }
      if (v.oclGpu && o.tipo !== 'parede') { const tapa = cena.objs.some((q) => q !== o && q.r >= 2.4 && q.h > o.h && q.d + q.r * 0.5 < o.d && !q.motivo && Math.abs(dA(q.a - o.a + YAW)) < Math.asin(Math.min(1, q.r * 0.7 / Math.max(q.d, 0.1)))); if (tapa) { o.motivo = 'oclGpu'; return; } }
    });
    /* limites por quadro: estruturas primeiro, depois do mais perto ao mais longe (fundidos do HLOD descontados) */
    const vis = cena.objs.filter((o) => !o.motivo && !o.hlodF).sort((a, b) => (est(b) - est(a)) || (a.d - b.d));
    if (!(M && v.limSusp) && v.lim) { const lim = Math.max(1, Math.round(v.limN / k)); vis.slice(lim).forEach((o) => { o.motivo = 'limite'; }); }
    if (!(M && v.limSusp) && v.dc) { const lim = Math.max(1, v.dcN / k); let s = 0; vis.forEach((o) => { if (o.motivo) return; s += o.dc; if (s > lim) o.motivo = 'limiteDc'; }); }
    return { corte, R, lod, cargaR, raioDet, blocos: [...blocos.values()], cel: [...cel.values()], adaptOn };
  }
  const MOTIVOS = [
    ['ok', '● Desenhados', '#e2e8f0'], ['hlod', '▦ Desenhados fundidos (HLOD)', '#d946ef'],
    ['distancia', '○ Além da distância/Fim', '#64748b', 'manda'], ['frustum', '○ Fora do frustum (fora da tela)', '#64748b', 'modo'],
    ['chunks', '✂ Chunks ativos (detalhe além do raio)', '#f59e0b', 'raio'], ['cabos', '✂ Cabos além do raio dos cabos', '#f59e0b', 'cabos'],
    ['lod', '✂ Objetos pequenos só de perto', '#f59e0b', 'lod'], ['ocl', '◐ Atrás das paredes (oclusão)', '#a3a3a3', 'ocl'], ['oclGpu', '◐ Tapados (oclusão na GPU)', '#a3a3a3', 'oclGpu'],
    ['limite', '✂ Limite de objetos por quadro', '#f59e0b', 'limite'], ['limiteDc', '✂ Limite de chamadas de desenho', '#f59e0b', 'limDc'], ['naoMontado', '◌ Não montados (carga por distância)', '#475569', 'carga'],
  ];
  const DESTAQUE_MOTIVOS = { raio: ['chunks'], grande: ['chunks'], cabos: ['cabos'], hlod: ['hlod'], limite: ['limite'], limDc: ['limiteDc'], lod: ['lod'], ocl: ['ocl'], oclGpu: ['oclGpu'], carga: ['naoMontado'], raioDet: ['naoMontado'], manda: ['distancia', 'chunks', 'cabos', 'lod', 'limite', 'limiteDc'], adaptDist: ['distancia'], modo: ['frustum', 'distancia'], tam: ['frustum', 'distancia'] };
  const DESTAQUE_ANEL = { raio: 'raio', grande: 'raio', cabos: 'cabos', lod: 'lod', carga: 'carga', raioDet: 'raioDet', manda: 'corte', adaptDist: 'adapt', precarga: 'pre', logica: 'logica', neblina: 'corte', nebLim: 'corte', hlod: 'raio' };
  const NOMES = { rd: 'Distância de renderização', far: 'Fim (far)', manda: 'A distância de renderização manda', neb: 'Neblina', nebLim: 'Neblina marca o limite', modo: 'Corte por objeto/setor', tam: 'Tamanho do bloco', ativos: 'Só os chunks ativos', raio: 'Raio dos chunks ativos', grande: 'Objetos grandes além do raio', cabos: 'Raio dos cabos', hlod: 'HLOD', hcel: 'Célula do HLOD', logica: 'Lógica só nos chunks ativos', raioLog: 'Raio da lógica', c3d: 'Blocos em 3D', alt: 'Altura do bloco', carga: 'Carregar só até a distância', pre: 'Pré-carga', preRaio: 'Raio da pré-carga', ocl: 'Oclusão pelas paredes', oclGpu: 'Oclusão na GPU', lim: 'Limite de objetos', limN: 'Limite de objetos (nº)', dc: 'Limite de chamadas', dcN: 'Limite de chamadas (nº)', lod: 'Objetos pequenos só de perto', aDist: 'Distância adaptativa', aLod: 'Pequenos só de perto (adaptativo)', raioDet: 'Detalhes pequenos só a até' };
  const fmtV = (k, x) => typeof x === 'boolean' ? (x ? 'ligado' : 'desligado') : typeof x === 'number' ? n1(x) + (/^(rd|far|raio|grande|cabos|hcel|raioLog|alt|preRaio|lod|raioDet|tam)$/.test(k) ? ' m' : '') : x === 'chunk' ? 'por setor/chunk' : x === 'objeto' ? 'por objeto' : String(x);

  /* ─────────── janela ─────────── */
  function estilo() {
    if (document.getElementById('simcorte-css')) return; const st = document.createElement('style'); st.id = 'simcorte-css';
    st.textContent = '.simcorte{position:fixed;right:16px;top:64px;width:min(640px,calc(100vw - 24px));max-height:calc(100vh - 80px);z-index:99990;display:flex;flex-direction:column;background:var(--bg-elev,#141a26);color:var(--text,#e5e7eb);border:1px solid rgba(56,189,248,.55);border-radius:10px;box-shadow:0 14px 40px rgba(0,0,0,.5);font-size:12.5px;resize:both;overflow:hidden;min-width:300px;min-height:260px}'
      + '.simcorte-cab{display:flex;align-items:center;gap:8px;padding:7px 10px;background:rgba(56,189,248,.12);cursor:move;user-select:none;font-weight:700}'
      + '.simcorte-cab button{margin-left:auto;background:transparent;border:0;color:inherit;font-size:18px;cursor:pointer;line-height:1}'
      + '.simcorte-corpo{overflow:auto;padding:8px 10px;display:flex;flex-direction:column;gap:6px}'
      + '.simcorte-tela{position:relative;width:100%;aspect-ratio:16/10;background:#0b1220;border-radius:8px;overflow:hidden;touch-action:none}'
      + '.simcorte-tela canvas{width:100%!important;height:100%!important;display:block}'
      + '.simcorte-rot{position:absolute;transform:translate(-50%,-110%);font-size:10.5px;font-weight:700;padding:0 4px;border-radius:4px;background:rgba(2,6,23,.72);white-space:nowrap;pointer-events:none}'
      + '.simcorte-barra{display:flex;flex-wrap:wrap;gap:6px;align-items:center}.simcorte-barra label{display:flex;gap:4px;align-items:center;white-space:nowrap}.simcorte-barra select{width:auto!important;min-width:0;padding:1px 4px;height:auto;font-size:12px}'
      + '.simcorte-barra button.on{background:rgba(56,189,248,.25)}'
      + '.simcorte-leg{display:grid;grid-template-columns:repeat(auto-fill,minmax(210px,1fr));gap:2px 10px}'
      + '.simcorte-leg div{display:flex;gap:6px;align-items:baseline;padding:1px 4px;border-radius:4px;cursor:default}.simcorte-leg div:hover,.simcorte-leg div.real{background:rgba(250,204,21,.16)}'
      + '.simcorte-leg b{margin-left:auto;font-variant-numeric:tabular-nums}'
      + '.simcorte-mud{padding:5px 8px;border-radius:6px;background:rgba(250,204,21,.10);border:1px solid rgba(250,204,21,.35);line-height:1.4}'
      + '.simcorte.dentro{position:static;width:auto;max-height:none;resize:none;box-shadow:none}.simcorte.dentro .simcorte-cab{cursor:default}.simcorte-barra input[type=number]{width:92px!important;min-width:0;padding:1px 6px;height:auto;font-size:12px}.simcorte-exp{display:none;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:3px 12px;padding:6px 8px;border:1px solid rgba(56,189,248,.35);border-radius:8px}.simcorte-exp.on{display:grid}.simcorte-exp label{display:flex;gap:6px;align-items:center}.simcorte-exp label span{flex:1}.simcorte-exp input[type=number]{width:78px!important;min-width:0;padding:1px 4px;height:auto;font-size:12px}.simcorte-pos{position:absolute;right:8px;bottom:6px;font-size:11px;background:rgba(2,6,23,.72);padding:1px 6px;border-radius:4px;pointer-events:none;font-variant-numeric:tabular-nums}.simcorte-tela:focus{outline:2px solid rgba(250,204,21,.7);outline-offset:-2px}'
      + '.simcorte-regras{line-height:1.45;opacity:.9}.simcorte-regras span{display:inline-block;margin-right:8px}';
    document.head.appendChild(st);
  }
  const LS = 'simcorte375', lerLS = () => { try { return JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch (e) { return {}; } }, gravaLS = () => { try { localStorage.setItem(LS, JSON.stringify(J.ger)); } catch (e) { /* ignora */ } };
  const T3 = () => window.THREE || window.MiniTres375;
  /* opções do "Experimentar aqui": [chave, nome, tipo, mín, máx, passo] */
  const EXP = [['rd', 'Distância de renderização (m)', 'n', 3, 500, 1], ['far', 'Fim / far (m)', 'n', 3, 1000, 1], ['manda', 'A distância manda', 'b'], ['modo', 'Corte por setor/chunk', 'm'], ['tam', 'Tamanho do bloco (m)', 'n', 2, 100, 1], ['ativos', 'Só os chunks ativos', 'b'], ['raio', 'Raio dos chunks ativos (m)', 'n', 4, 300, 1], ['grande', 'Objetos grandes: raio de (m)', 'n', 0.25, 20, 0.25], ['cabos', 'Raio dos cabos (m)', 'n', 2, 200, 1], ['hlod', 'Fundir o que está longe (HLOD)', 'b'], ['hcel', 'Célula do HLOD (m)', 'n', 8, 200, 1], ['lod', 'Pequenos só até (m; 0 = sem limite)', 'n', 0, 200, 1], ['ocl', 'Oclusão pelas paredes', 'b'], ['oclGpu', 'Oclusão na GPU', 'b'], ['lim', 'Limite de objetos por quadro', 'b'], ['limN', 'Máximo de objetos', 'n', 1, 20000, 10], ['dc', 'Limite de chamadas', 'b'], ['dcN', 'Máximo de chamadas', 'n', 1, 20000, 10], ['carga', 'Carga por distância', 'b'], ['neb', 'Neblina', 'b'], ['aDist', 'Distância adaptativa', 'b']];
  function abrir(op) {
    op = op && op.dentro ? op : {};
    if (!T3()) { try { Utils.toast('O simulador precisa do three.js carregado.', { type: 'error' }); } catch (e) { /* ignora */ } return; }
    if (J) { J.el.style.display = ''; frenteDe(J.el); render(); return; }
    estilo();
    const el = document.createElement('div'); el.className = 'simcorte' + (op.dentro ? ' dentro' : ''); el.setAttribute('role', op.dentro ? 'region' : 'dialog'); el.setAttribute('aria-label', 'Simulador do corte do Ver em 3D');
    el.innerHTML = '<div class="simcorte-cab" title="Arraste por aqui para mover; o canto de baixo à direita redimensiona">🖼️ Simulador do corte — o que cada opção faz<span style="flex:1"></span><button type="button" class="btn secondary sm" data-exp375 style="font-size:12px;margin-left:auto" title="Salva este simulador (sozinho ou com as outras duas explicações) como uma página web que funciona sem o app">📤 Exportar página</button><button type="button" data-x title="Fechar" style="margin-left:0">×</button></div>'
      + '<div class="simcorte-corpo">'
      + '<div class="simcorte-tela" style="position:relative" title="Vista do alto: o jogador (seta amarela) olha para cima. Arraste para girar (vista 3D), Shift + arrastar desloca para o lado sem girar, roda aproxima/afasta."><div class="simcorte-carimbo374" style="position:absolute;left:50%;top:10px;transform:translateX(-50%);z-index:2;pointer-events:none;background:rgba(250,204,21,.92);color:#111;font:600 12px system-ui,sans-serif;padding:3px 10px;border-radius:999px;box-shadow:0 2px 8px rgba(0,0,0,.4)">🖱️ Clique na imagem: W A S D anda · Shift corre · arrastar gira a vista · roda aproxima</div><div class="simcorte-pos" data-pos></div></div>'
      + '<div class="simcorte-barra">'
      + '<button type="button" class="btn secondary sm on" data-vista="cima" title="Vista do alto (ortográfica): anéis e blocos em escala">⬇ De cima</button>'
      + '<button type="button" class="btn secondary sm" data-vista="3d" title="Vista em perspectiva, por trás e acima do jogador (arraste para girar)">🧊 Em 3D</button>'
      + '<button type="button" class="btn secondary sm" data-vista="olho" title="O que o jogador vê: a mesma cena, com os cortes, a neblina e o campo de visão valendo">👁 Pelos olhos do jogador</button>'
      + '<label title="Cena do desenho: o mapa fictício (sempre o mesmo, padrão) ou os objetos do mapa aberto em volta da câmera">Cena <select data-fonte374><option value="ficticio">🧪 Mapa fictício</option><option value="mapa">🗺️ Mapa aberto</option></select></label>'
      + '<label title="Marcado: cada objeto é desenhado com o tamanho de verdade (em metros). Desmarcado: os pequenos são aumentados para aparecer de longe."><input type="checkbox" data-real374 checked> tamanhos reais</label>'
      + '<label title="Mostra os objetos cortados como fantasmas (cinza; vermelhos quando a opção que os corta está sob o mouse)"><input type="checkbox" data-fant checked> fantasmas</label>'
      + '<label title="Simula o FPS abaixo do alvo com os campos adaptativos no máximo: a distância adaptativa encolhe para 35 % e os objetos pequenos (adaptativo) ficam a até 8 m — só quando eles estão ligados e &quot;A distância de renderização manda&quot; está desligada."><input type="checkbox" data-fps> simular FPS baixo</label>'
      + '<label title="Cada objeto do desenho vale quantos objetos do mapa (para o limite de objetos/chamadas por quadro fazer sentido na cena de exemplo)">1 objeto = <select data-k><option value="1" title="Cada objeto do desenho vale 1 objeto do mapa (os limites por quadro quase nunca chegam a cortar).">1</option><option value="5" title="Cada objeto do desenho vale 5 objetos do mapa (mapa de ~1.650 objetos).">5</option><option value="25" title="Cada objeto do desenho vale 25 objetos do mapa (mapa de ~8 mil objetos).">25</option><option value="100" title="Cada objeto do desenho vale 100 objetos do mapa (mapa de ~33 mil objetos).">100</option></select> do mapa</label>'
      + '</div>'
      + '<div class="simcorte-barra"><label title="Que lugar é gerado para o desenho">Cenário <select data-ger="cen">' + Object.keys(CEN).map((k) => '<option value="' + k + '">' + CEN[k] + '</option>').join('') + '</select></label><label title="O número que gera o cenário: a mesma semente monta sempre o mesmo lugar (padrão 300)">Semente <input type="number" data-ger="semente" min="1" max="999999" step="1"></label><button type="button" class="btn secondary sm" data-sorteia title="Sorteia outra semente">🎲 Outra semente</button><label title="Quantos objetos o gerador espalha (padrão 300)">Objetos <input type="number" data-ger="qtd" min="50" max="4000" step="50"></label><button type="button" class="btn secondary sm" data-padger title="Volta ao cenário padrão: espalhado, semente 300, 300 objetos">↺ Padrão</button></div>'
      + '<div class="simcorte-barra"><label title="Velocidade ao andar com W A S D ou as setas (Shift corre 3×)">Andar a <select data-vel><option value="1.4">1,4 m/s (passo)</option><option value="5" selected>5 m/s</option><option value="15">15 m/s</option><option value="40">40 m/s</option></select></label><label title="O jogador passeia sozinho, em curva, para ver os blocos entrando e saindo"><input type="checkbox" data-auto> anda sozinho</label><label title="Marcado: o desenho gira junto e o jogador olha sempre para cima. Desmarcado: o mapa fica parado e a seta gira."><input type="checkbox" data-segue checked> o desenho gira com o jogador</label><button type="button" class="btn secondary sm" data-volta title="Leva o jogador e a vista de volta ao começo">⌂ Voltar ao início</button><label title="Mexe nas opções só deste desenho, sem gravar nas Configurações 3D"><input type="checkbox" data-local> experimentar aqui, sem mudar o app</label></div>'
      + '<div class="simcorte-exp"></div>'
      + '<div class="simcorte-regras"></div><div class="simcorte-leg"></div><div class="simcorte-mud" style="display:none"></div>'
      + '<div style="opacity:.65;font-size:11px">Desenho representativo (cena de exemplo): as distâncias estão em escala; com "tamanhos reais" marcado (padrão) cada objeto tem o tamanho de verdade; desmarcado, os pequenos são aumentados para aparecerem de longe. Os valores (distância, Fim, corte, raios, bloco) são os do motor do "Ver em 3D" — com ele aberto, lidos dele na hora; as contagens do mapa aberto aparecem acima da legenda.</div>'
      + '</div>';
    (op.dentro || document.body).appendChild(el);
    const tela = el.querySelector('.simcorte-tela'), T = T3(); tela.tabIndex = 0;
    const ren = new T.WebGLRenderer({ antialias: true }); ren.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); ren.setClearColor(0x0b1220); tela.appendChild(ren.domElement);
    const cam = camJogador(), ger = Object.assign({ cen: 'espalhado', semente: 300, qtd: 300 }, window.SIM375_GER || lerLS()); if (!CEN[ger.cen]) ger.cen = 'espalhado'; const cena = gerarCena(cam.hHalf, ger);
    const mapa = window.View3D && View3D._map, nObj = mapa && mapa.objects ? mapa.objects.length : 0; const kIni = nObj > 20000 ? 100 : nObj > 5000 ? 25 : nObj > 1000 ? 5 : 1;
    J = { ger, P: { x: 0, z: 0, yaw: 0 }, teclas: new Set(), vel: 5, segue: true, auto: false, local: null, dentro: !!op.dentro, el, tela, ren, T, cam, cena, cenaFic: cena, fonte: 'ficticio', real: true, pan: { x: 0, z: 0 }, vista: 'cima', fant: true, fps: false, k: kIni, yaw: 0, pitch: 0.95, zoom: 1, dest: null, ant: null, antCfg: null, rots: [] };
    /* [374ª B] "Ao clicar em 'Em 3D', a janela acaba indo para trás da janela de 'configurações'" — a janela entra no gerenciador de janelas e vem
       para a frente a cada toque (antes ficava com z-index fixo e as Configurações, focadas por último, passavam por cima) */
    if (!J.dentro) { el.addEventListener('pointerdown', () => frenteDe(el), true); frenteDe(el); }   /* [375ª D] antes: WindowManager.focus, que numera abaixo das Configurações 3D */
    ligarAndar();
    el.querySelector('[data-fonte374]').addEventListener('change', (e) => { J.fonte = e.target.value; if (J.fonte === 'mapa') { const c2 = cenaDoMapa(J.cam); if (!c2) { try { Utils.toast('Nenhum mapa aberto: o simulador continua com o mapa fictício.', { type: 'warn' }); } catch (er) { /* ignora */ } e.target.value = 'ficticio'; J.fonte = 'ficticio'; J.cena = J.cenaFic; } else J.cena = c2; } else J.cena = J.cenaFic; irInicio(); });
    el.querySelector('[data-real374]').addEventListener('change', (e) => { J.real = e.target.checked; render(); });
    el.querySelector('[data-k]').value = String(kIni);
    /* ouvintes */
    if (J.dentro) { el.querySelector('[data-x]').remove(); el.querySelector('[data-exp375]').remove(); const sf = el.querySelector('[data-fonte374]'); if (sf) sf.parentNode.remove(); } else { el.querySelector('[data-x]').addEventListener('click', fechar); el.querySelector('[data-exp375]').addEventListener('click', () => { if (window.ExportarExplicacoes375) ExportarExplicacoes375.abrir(['corte']); }); }
    el.querySelectorAll('[data-vista]').forEach((b) => b.addEventListener('click', () => { J.vista = b.getAttribute('data-vista'); el.querySelectorAll('[data-vista]').forEach((x) => x.classList.toggle('on', x === b)); render(); }));
    el.querySelector('[data-fant]').addEventListener('change', (e) => { J.fant = e.target.checked; render(); });
    el.querySelector('[data-fps]').addEventListener('change', (e) => { J.fps = e.target.checked; render(); });
    el.querySelector('[data-k]').addEventListener('change', (e) => { J.k = +e.target.value || 1; render(); });
    /* arrastar a janela pelo cabeçalho */
    if (!J.dentro) { const cab = el.querySelector('.simcorte-cab'); let o = null; cab.addEventListener('pointerdown', (e) => { if (e.target.closest('button')) return; const r = el.getBoundingClientRect(); o = { x: e.clientX - r.left, y: e.clientY - r.top }; cab.setPointerCapture(e.pointerId); });
      cab.addEventListener('pointermove', (e) => { if (!o) return; el.style.left = Math.max(0, Math.min(window.innerWidth - 80, e.clientX - o.x)) + 'px'; el.style.top = Math.max(0, Math.min(window.innerHeight - 40, e.clientY - o.y)) + 'px'; el.style.right = 'auto'; });
      cab.addEventListener('pointerup', () => { o = null; }); }
    /* girar (vista 3D) e aproximar */
    { let a = null; tela.addEventListener('pointerdown', (e) => { const cb = tela.querySelector('.simcorte-carimbo374'); if (cb) cb.remove(); tela.focus({ preventScroll: true }); a = { x: e.clientX, y: e.clientY, pyaw: J.P.yaw, yaw: J.yaw, pitch: J.pitch, px: J.pan.x, pz: J.pan.z }; tela.setPointerCapture(e.pointerId); });
      /* [374ª B] Shift + arrastar: desloca para o lado/para a frente SEM girar (a câmera mantém o mesmo apontamento enquanto o Shift está apertado) */
      tela.addEventListener('pointermove', (e) => { if (!a || !e.shiftKey || J.vista === 'olho') return; e.stopImmediatePropagation(); const k = (J.ultViewR || 60) / Math.max(120, tela.clientHeight) * 2.2, dx = (e.clientX - a.x) * k, dy = (e.clientY - a.y) * k;
        if (J.vista === '3d') { const cy = Math.cos(J.yaw), sy = Math.sin(J.yaw); J.pan.x = a.px + dx * cy + dy * sy; J.pan.z = a.pz - dx * sy + dy * cy; } else { J.pan.x = a.px + dx; J.pan.z = a.pz + dy; } agendar(); }, true);
      tela.addEventListener('pointermove', (e) => { if (!a) return; if (J.vista === 'olho') { J.P.yaw = a.pyaw + (e.clientX - a.x) * 0.005; mover(); return; } if (J.vista !== '3d') { J.vista = '3d'; el.querySelectorAll('[data-vista]').forEach((x) => x.classList.toggle('on', x.getAttribute('data-vista') === '3d')); } J.yaw = a.yaw - (e.clientX - a.x) * 0.008; J.pitch = Math.max(0.15, Math.min(1.5, a.pitch + (e.clientY - a.y) * 0.006)); render(); });
      tela.addEventListener('pointerup', () => { a = null; });
      tela.addEventListener('wheel', (e) => { e.preventDefault(); J.zoom = Math.max(0.15, Math.min(4, J.zoom * (e.deltaY > 0 ? 1.15 : 1 / 1.15))); render(); }, { passive: false }); }
    /* ao vivo: config gravada (MapConfig) e campos da tela (antes de gravar) */
    J.onCfg = () => agendar(); if (window.MapConfig && MapConfig.onChange) MapConfig.onChange(J.onCfg);
    J.onDom = (e) => { if (e.target && e.target.closest && e.target.closest('.mapconfig-sheet')) agendar(); }; document.addEventListener('input', J.onDom, true); document.addEventListener('change', J.onDom, true);
    J.ro = window.ResizeObserver ? new ResizeObserver(() => agendar()) : null; if (J.ro) J.ro.observe(tela);
    J.tVivo = setInterval(() => { if (J && motor()) agendar(); }, 1500);   /* [304ª] contagens reais do Ver em 3D atualizadas ao vivo */
    render();
  }
  function frenteDe(el) { if (J && J.dentro) return; try { if (window.Janelas351 && Janelas351.porCima) Janelas351.porCima(el); else el.style.zIndex = 100060; } catch (e) { /* ignora */ } }
  /* ─────────── [375ª D] andar pelo cenário, gerador e "experimentar aqui" ─────────── */
  function mover() { aplicarPose(J.cena, J.P); agendar(); }
  function irInicio() { J.P = { x: 0, z: 0, yaw: 0 }; J.pan = { x: 0, z: 0 }; J.yaw = 0; J.pitch = 0.95; J.zoom = 1; mover(); }
  function regerar() { J.cenaFic = gerarCena(J.cam.hHalf, J.ger); const s = J.el.querySelector('[data-fonte374]'); if (s) s.value = 'ficticio'; J.fonte = 'ficticio'; J.cena = J.cenaFic; if (!J.dentro) gravaLS(); irInicio(); }
  function andar() {   /* laço só enquanto há tecla apertada ou "anda sozinho" */
    if (!J || J.raf) return; let ult = performance.now();
    const passo = (t) => {
      if (!J) return; J.raf = 0; const k = J.teclas, dt = Math.min(0.5, Math.max(0, (t - ult) / 1000)); ult = t;
      const f = (k.has('w') || k.has('arrowup') ? 1 : 0) - (k.has('s') || k.has('arrowdown') ? 1 : 0), g = (k.has('a') || k.has('arrowleft') ? 1 : 0) - (k.has('d') || k.has('arrowright') ? 1 : 0);
      if (!f && !g && !J.auto) { J.andando = false; render(); return; }
      const P = J.P, v = J.vel * (k.has('shift') ? 3 : 1) * dt; P.yaw += g * 1.8 * dt; let av = f; if (J.auto && !f) { av = 1; if (!g) { const meta = Math.hypot(P.x, P.z) > 120 ? Math.atan2(-P.x, -P.z) : P.yaw + 0.5; let d = meta - P.yaw; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; P.yaw += Math.max(-0.35, Math.min(0.35, d)) * dt; } }
      P.x += Math.sin(P.yaw) * v * av; P.z += Math.cos(P.yaw) * v * av; J.andando = true; aplicarPose(J.cena, P); if (!document.hidden) render(); J.raf = requestAnimationFrame(passo);
    };
    J.raf = requestAnimationFrame(passo);
  }
  function montarExp() {
    const box = J.el.querySelector('.simcorte-exp'); box.classList.toggle('on', !!J.local); if (!J.local) { box.innerHTML = ''; return; }
    box.innerHTML = EXP.map(([k, nome, t, mn, mx, ps]) => '<label title="' + nome + ' — só neste desenho"><span>' + nome + '</span>' + (t === 'n' ? '<input type="number" data-e="' + k + '" min="' + mn + '" max="' + mx + '" step="' + ps + '" value="' + (Math.round((+J.local[k] || 0) * 100) / 100) + '">' : '<input type="checkbox" data-e="' + k + '"' + ((t === 'm' ? J.local.modo === 'chunk' : J.local[k]) ? ' checked' : '') + '>') + '</label>').join('');
  }
  function ligarAndar() {
    const el = J.el, tela = J.tela, q = (s) => el.querySelector(s), sinc = () => el.querySelectorAll('[data-ger]').forEach((i) => { i.value = J.ger[i.getAttribute('data-ger')]; }); sinc();
    const TEC = ['w', 'a', 's', 'd', 'shift', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'];
    tela.addEventListener('keydown', (e) => { const k = e.key.toLowerCase(); if (TEC.indexOf(k) < 0) return; e.preventDefault(); e.stopPropagation(); J.teclas.add(k); if (k !== 'shift') andar(); });
    tela.addEventListener('keyup', (e) => { const k = e.key.toLowerCase(); if (TEC.indexOf(k) < 0) return; e.stopPropagation(); if (J) J.teclas.delete(k); });
    tela.addEventListener('blur', () => { if (J) J.teclas.clear(); });
    el.querySelectorAll('[data-ger]').forEach((i) => i.addEventListener('change', () => { const k = i.getAttribute('data-ger'); J.ger[k] = k === 'cen' ? i.value : k === 'qtd' ? Math.max(50, Math.min(4000, Math.round(+i.value) || 300)) : Math.max(1, Math.min(999999, Math.round(+i.value) || 300)); sinc(); regerar(); }));
    q('[data-sorteia]').addEventListener('click', () => { J.ger.semente = 1 + Math.floor(Math.random() * 999999); sinc(); regerar(); });
    q('[data-padger]').addEventListener('click', () => { J.ger = { cen: 'espalhado', semente: 300, qtd: 300 }; sinc(); regerar(); });
    q('[data-vel]').addEventListener('change', (e) => { J.vel = +e.target.value; });
    q('[data-auto]').addEventListener('change', (e) => { J.auto = e.target.checked; if (J.auto) andar(); });
    q('[data-segue]').addEventListener('change', (e) => { J.segue = e.target.checked; render(); });
    q('[data-volta]').addEventListener('click', () => { J.auto = false; q('[data-auto]').checked = false; irInicio(); });
    q('[data-local]').addEventListener('change', (e) => { const v = cfgAtual(); J.local = e.target.checked ? Object.assign({}, v) : null; montarExp(); render(); });
    q('.simcorte-exp').addEventListener('input', (e) => { const k = e.target.getAttribute('data-e'); if (!k || !J.local) return; const d = EXP.find((x) => x[0] === k); if (d[2] === 'n') { const n = parseFloat(e.target.value); if (!Number.isFinite(n)) return; J.local[k] = Math.max(d[3], Math.min(d[4], n)); if (k === 'far') J.local.farU = J.local.far; } else if (d[2] === 'm') J.local.modo = e.target.checked ? 'chunk' : 'objeto'; else J.local[k] = e.target.checked; agendar(); });
    if (J.dentro) { q('[data-local]').checked = true; q('[data-local]').disabled = true; J.local = Object.assign({}, cfgAtual()); montarExp(); q('[data-local]').parentNode.style.display = 'none'; }
  }
  let _pend = 0; function agendar() { if (_pend || !J) return; _pend = requestAnimationFrame(() => { _pend = 0; render(); }); }
  function fechar() {
    if (!J) return; const j = J; J = null; if (j.raf) cancelAnimationFrame(j.raf);
    try { if (window.MapConfig && MapConfig.offChange) MapConfig.offChange(j.onCfg); } catch (e) { /* ignora */ }
    document.removeEventListener('input', j.onDom, true); document.removeEventListener('change', j.onDom, true); if (j.ro) j.ro.disconnect(); clearInterval(j.tVivo);
    try { limparCena(j); j.ren.dispose(); j.ren.forceContextLoss && j.ren.forceContextLoss(); } catch (e) { /* ignora */ }
    j.el.remove();
  }
  function limparCena(j) { if (!j.scene) return; j.scene.traverse((m) => { if (m.geometry) m.geometry.dispose(); if (m.material) (Array.isArray(m.material) ? m.material : [m.material]).forEach((x) => x.dispose()); }); j.scene = null; }
  function destacar(chave) { if (!J) return; if (J.dest === chave) return; J.dest = chave; agendar(); }

  /* ─────────── desenho ─────────── */
  function render() {
    if (!J) return; const { T, ren, tela, cam, cena } = J;
    const w = Math.max(50, tela.clientWidth), h = Math.max(40, tela.clientHeight); ren.setSize(w, h, false);
    const v = cfgAtual(), res = avaliar(cena, v, cam, { k: J.k, fpsBaixo: J.fps });
    limparCena(J); const S = new T.Scene(); J.scene = S;
    const corte = res.corte, viewR = Math.min(430, Math.max(24, Math.max(corte, v.modo === 'chunk' ? corte + (v.tam || 16) : corte) * 1.2)) * J.zoom;
    const escala = J.real ? 0 : Math.max(1, viewR / 60);   /* [374ª B] tamanhos reais (padrão) ou objetos aumentados para aparecer no zoom */
    J.ultViewR = viewR; const P = J.P, olho = J.vista === 'olho', gy = J.segue ? P.yaw : 0, cg = Math.cos(gy), sg = Math.sin(gy), PX = J.pan.x * cg + J.pan.z * sg, PZ = -J.pan.x * sg + J.pan.z * cg;
    if (ren.setClearColor) ren.setClearColor(olho ? 0x9fb3c8 : 0x0b1220);
    S.add(new T.AmbientLight(0xffffff, 0.75)); const dl = new T.DirectionalLight(0xffffff, 0.9); dl.position.set(-30, 80, -20); S.add(dl);
    /* chão */
    const chao = new T.Mesh(new T.PlaneGeometry(viewR * 4, viewR * 4), new T.MeshBasicMaterial({ color: olho ? 0x4b5d52 : 0x0f172a })); chao.rotation.x = -Math.PI / 2; chao.position.set(0, -0.05, 0); S.add(chao);
    /* blocos (setor/chunk) */
    if (v.modo === 'chunk') {
      const tam = Math.max(2, v.tam || 16), pts = [], lim = viewR * 1.6;
      for (let x = Math.floor((-lim + P.x) / tam) * tam - P.x; x <= lim; x += tam) pts.push(x, 0, -lim, x, 0, lim);   /* a grade é do mapa: fica parada enquanto o jogador anda */
      for (let z = Math.floor((-lim + P.z) / tam) * tam - P.z; z <= lim; z += tam) pts.push(-lim, 0, z, lim, 0, z);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pts, 3)); S.add(new T.LineSegments(g, new T.LineBasicMaterial({ color: 0x1e293b })));
      const realce = J.dest === 'tam' || J.dest === 'modo' || J.dest === 'raio' || J.dest === 'precarga' || J.dest === 'chunk3d';
      if (!olho) res.blocos.forEach((b) => { const cor = b.tela ? (b.perto ? 0x22c55e : 0x3b82f6) : b.pre ? 0xa855f7 : null; if (cor == null) return;
        const q = new T.Mesh(new T.PlaneGeometry(tam * 0.96, tam * 0.96), new T.MeshBasicMaterial({ color: cor, transparent: true, opacity: realce ? 0.32 : 0.16, depthWrite: false })); q.rotation.x = -Math.PI / 2; q.position.set(b.x0 + tam / 2, 0.01, b.z0 + tam / 2); S.add(q);
        if (v.c3d && J.vista === '3d' && b.tela) { const bx = new T.LineSegments(new T.EdgesGeometry(new T.BoxGeometry(tam * 0.96, Math.max(2, v.alt || 12), tam * 0.96)), new T.LineBasicMaterial({ color: cor, transparent: true, opacity: 0.35 })); bx.position.set(b.x0 + tam / 2, Math.max(2, v.alt || 12) / 2, b.z0 + tam / 2); S.add(bx); } });
      if (v.hlod && v.ativos && J.dest === 'hlod') res.cel.forEach((c) => { if (c.perto) return; const L = new T.LineLoop(new T.BufferGeometry().setFromPoints([new T.Vector3(c.x0, 0.05, c.z0), new T.Vector3(c.x1, 0.05, c.z0), new T.Vector3(c.x1, 0.05, c.z1), new T.Vector3(c.x0, 0.05, c.z1)]), new T.LineBasicMaterial({ color: 0xd946ef })); S.add(L); });
    }
    /* frustum (leque até o Fim) */
    if (!olho) { const hH = cam.hHalf, fr = Math.min(v.far, viewR * 3), pts = [new T.Vector2(0, 0)]; for (let i = 0; i <= 32; i++) { const a = P.yaw - hH + 2 * hH * i / 32; pts.push(new T.Vector2(Math.sin(a) * fr, Math.cos(a) * fr)); }
      const sh = new T.Shape(pts), m = new T.Mesh(new T.ShapeGeometry(sh), new T.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: J.dest === 'modo' ? 0.16 : 0.08, depthWrite: false, side: T.DoubleSide })); m.rotation.x = Math.PI / 2; m.position.y = 0.02; S.add(m);
      const lp = [0, 0.03, 0, Math.sin(P.yaw - hH) * fr, 0.03, Math.cos(P.yaw - hH) * fr, 0, 0.03, 0, Math.sin(P.yaw + hH) * fr, 0.03, Math.cos(P.yaw + hH) * fr]; const lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); S.add(new T.LineSegments(lg, new T.LineBasicMaterial({ color: 0x38bdf8 }))); }
    /* anéis */
    J.rots.forEach((r) => r.remove()); J.rots = []; const aneis = [];
    const anel = (chave, r, cor, txt, tracejado) => { if (olho || !(r > 0) || !isFinite(r)) return; const forte = DESTAQUE_ANEL[J.dest] === chave; const pts = []; for (let i = 0; i <= 128; i++) { const a = i / 128 * Math.PI * 2; pts.push(new T.Vector3(Math.sin(a) * r, 0.06, Math.cos(a) * r)); }
      const g = new T.BufferGeometry().setFromPoints(pts), mat = tracejado ? new T.LineDashedMaterial({ color: forte ? 0xfacc15 : cor, dashSize: Math.max(0.4, viewR / 70), gapSize: Math.max(0.3, viewR / 110) }) : new T.LineBasicMaterial({ color: forte ? 0xfacc15 : cor });
      const L = new T.Line(g, mat); if (tracejado) L.computeLineDistances(); S.add(L);
      if (forte) { const g2 = new T.RingGeometry(r - viewR * 0.004, r + viewR * 0.004, 128); const m2 = new T.Mesh(g2, new T.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.55, side: T.DoubleSide, depthWrite: false })); m2.rotation.x = -Math.PI / 2; m2.position.y = 0.07; S.add(m2); }
      aneis.push({ chave, r, cor: forte ? '#facc15' : '#' + cor.toString(16).padStart(6, '0'), txt }); };
    anel('dist', v.rd, 0x22d3ee, 'Distância ' + n1(v.rd) + ' m', false);
    anel('far', v.far, 0xef4444, 'Fim/far ' + n1(v.far) + ' m', true);
    if (v.far < v.rd - 0.01 || res.adaptOn) anel('corte', res.corte, 0xffffff, 'Corte ' + n1(res.corte) + ' m' + (res.adaptOn && v.aDist ? ' (adaptativo, 35 %)' : ''), false);
    if (v.modo === 'chunk' && v.ativos && res.R.raio < res.corte) anel('raio', res.R.raio, 0x22c55e, 'Chunks ativos ' + n1(res.R.raio) + ' m', true);
    if (v.modo === 'chunk' && v.ativos && res.R.cabos < res.corte) anel('cabos', res.R.cabos, 0xfb923c, 'Cabos ' + n1(res.R.cabos) + ' m', true);
    if (res.lod > 0) anel('lod', res.lod, 0xfde047, 'Pequenos ' + n1(res.lod) + ' m', true);
    if (v.carga && isFinite(res.cargaR)) anel('carga', res.cargaR, 0x64748b, 'Carga ' + n1(res.cargaR) + ' m', true);
    if (res.raioDet) anel('raioDet', res.raioDet, 0x94a3b8, 'Detalhes ' + n1(res.raioDet) + ' m', true);
    if (v.modo === 'chunk' && v.pre && v.preRaio > 0) anel('pre', Math.min(v.preRaio, res.corte), 0xa855f7, 'Pré-carga ' + n1(Math.min(v.preRaio, res.corte)) + ' m', true);
    if (!v.manda && v.aDist && !res.adaptOn) anel('adapt', v.corte * 0.35, 0x22d3ee, 'Adaptativa até ' + n1(v.corte * 0.35) + ' m', true);
    if (v.logica && J.dest === 'logica') anel('logica', v.raioLog, 0xf472b6, 'Lógica ' + n1(v.raioLog) + ' m', true);
    /* objetos */
    const dm = DESTAQUE_MOTIVOS[J.dest] || [], fogCor = new T.Color(0x9fb3c8);
    const corTipo = { pequeno: 0xf8fafc, medio: 0xfbbf24, arvore: 0x22c55e, laje: 0x94a3b8, parede: 0xcbd5e1, predio: 0xa8b3c4, porta: 0xf97316, janela: 0x38bdf8, cabo: 0xe879f9 };
    const mats = new Map(); const matDe = (cor, op) => { const k = cor + '|' + op; let m = mats.get(k); if (!m) { m = new T.MeshLambertMaterial({ color: cor, transparent: op < 1, opacity: op, depthWrite: op >= 1 }); mats.set(k, m); } return m; };
    const caixa = new T.BoxGeometry(1, 1, 1), cil = new T.CylinderGeometry(0.5, 0.5, 1, 10);
    cena.objs.forEach((o) => {
      const mot = o.motivo, desenha = !mot; if (!desenha && !J.fant) return; if (o.d > viewR * 2.2) return;
      let cor, op = 1;
      if (desenha) { cor = new T.Color(o.hlodF ? 0xd946ef : corTipo[o.tipo] || 0xffffff);
        if (v.neb) { const ini = v.nebLim ? res.corte * 0.4 : res.corte * 0.55, f = Math.max(0, Math.min(1, (o.d - ini) / Math.max(1, res.corte - ini))); cor.lerp(fogCor, f * 0.75); }
        if (dm.indexOf(o.hlodF ? 'hlod' : 'ok') >= 0) cor = new T.Color(0xfacc15); }
      else { const real = dm.indexOf(mot) >= 0; cor = new T.Color(real ? 0xef4444 : 0x64748b); op = real ? 0.85 : 0.2; }
      const mat = matDe(cor.getHex(), op); let m;
      if (o.tipo === 'parede') { m = new T.Mesh(caixa, mat); m.scale.set(o.L, o.h, Math.max(0.25, 0.2 * escala)); m.rotation.y = -o.ang; m.position.set(o.x, o.h / 2, o.z); }
      else if (o.w && o.p) { m = new T.Mesh(caixa, mat); m.scale.set(o.w, o.h, o.p); m.position.set(o.x, o.h / 2, o.z); }
      else if (o.tipo === 'arvore') { m = new T.Mesh(cil, mat); const r = Math.max(o.r, 0.6 * escala); m.scale.set(r * 2, o.h, r * 2); m.position.set(o.x, o.h / 2, o.z); }
      else if (o.tipo === 'cabo') { m = new T.Mesh(caixa, mat); m.scale.set(Math.max(o.r * 2, 0.9 * escala), 0.06, Math.max(0.05, 0.12 * escala)); m.rotation.y = o.ang; m.position.set(o.x, 0.05, o.z); }
      else { const s = Math.max(o.r * 2, (o.tipo === 'pequeno' ? 0.45 : 0.8) * escala); m = new T.Mesh(caixa, mat); m.scale.set(o.tipo === 'porta' || o.tipo === 'janela' ? s * 1.6 : s, o.tipo === 'laje' ? 0.3 : o.h, o.tipo === 'porta' || o.tipo === 'janela' ? Math.max(0.35, 0.3 * escala) : s); if (o.ang != null) m.rotation.y = -o.ang; m.position.set(o.x, (o.tipo === 'laje' ? 0.3 : o.h) / 2 + (o.tipo === 'janela' ? 0.9 : 0), o.z); }
      S.add(m);
    });
    /* jogador (seta) */
    if (!olho) { const s = Math.max(1.2, viewR / 28), cy = Math.cos(P.yaw), sy = Math.sin(P.yaw), V2 = (x, y) => new T.Vector2(x * cy + y * sy, -x * sy + y * cy), sh = new T.Shape([V2(0, s), V2(s * 0.55, -s * 0.6), V2(0, -s * 0.25), V2(-s * 0.55, -s * 0.6)]); const m = new T.Mesh(new T.ShapeGeometry(sh), new T.MeshBasicMaterial({ color: 0xfacc15, side: T.DoubleSide, depthTest: false })); m.rotation.x = Math.PI / 2; m.position.y = 0.2; m.renderOrder = 20; S.add(m);
      const aro = new T.Mesh(new T.RingGeometry(s * 1.05, s * 1.3, 32), new T.MeshBasicMaterial({ color: 0x0b1220, side: T.DoubleSide, depthTest: false })); aro.rotation.x = -Math.PI / 2; aro.position.y = 0.19; aro.renderOrder = 19; S.add(aro); }   /* a seta fica sempre por cima dos objetos */
    /* câmera do desenho */
    let C3;
    if (J.vista === 'cima') { const asp = w / h, alt = viewR * 1.05, larg = alt * asp; C3 = new T.OrthographicCamera(-larg / 2, larg / 2, alt / 2, -alt / 2, 0.1, 2000); const ax = PX + sg * viewR * 0.42, az = PZ + cg * viewR * 0.42; C3.position.set(ax, 600, az); C3.up.set(sg, 0, cg); C3.lookAt(ax, 0, az); }
    else if (olho) { C3 = new T.PerspectiveCamera(Math.min(150, 2 * Math.atan(Math.tan(cam.hHalf) / (w / h)) * 180 / Math.PI), w / h, 0.1, Math.max(1, Math.min(v.far, res.corte * 1.02 + 8))); C3.position.set(0, 1.6, 0); C3.lookAt(Math.sin(P.yaw) * 10, 1.6, Math.cos(P.yaw) * 10); }
    else { C3 = new T.PerspectiveCamera(50, w / h, 0.1, 5000); const dist = viewR * 1.25, alvo = new T.Vector3(PX + sg * viewR * 0.38, 0, PZ + cg * viewR * 0.38), oy = J.yaw + gy + Math.PI; C3.position.set(alvo.x + Math.sin(oy) * Math.cos(J.pitch) * dist, Math.sin(J.pitch) * dist, alvo.z + Math.cos(oy) * Math.cos(J.pitch) * dist); C3.lookAt(alvo); }
    ren.render(S, C3);
    /* rótulos dos anéis (no ponto do anel 25° à direita do jogador) */
    const vec = new T.Vector3(); let usados = [];
    aneis.forEach((a, i) => { const ang = P.yaw + 0.42 + (i % 3) * 0.16; vec.set(Math.sin(ang) * a.r, 0, Math.cos(ang) * a.r).project(C3); if (vec.z > 1 || Math.abs(vec.x) > 1.02 || Math.abs(vec.y) > 1.02) { a.fora = true; return; }
      let px = (vec.x + 1) / 2 * w, py = (1 - vec.y) / 2 * h; while (usados.some((u) => Math.abs(u[0] - px) < 70 && Math.abs(u[1] - py) < 14)) py += 14; usados.push([px, py]);
      const d = document.createElement('div'); d.className = 'simcorte-rot'; d.style.left = px + 'px'; d.style.top = py + 'px'; d.style.color = a.cor; d.textContent = a.txt; tela.appendChild(d); J.rots.push(d); });
    { const g = ((P.yaw * 180 / Math.PI) % 360 + 360) % 360; J.el.querySelector('[data-pos]').textContent = 'x ' + n1(P.x) + ' · z ' + n1(P.z) + ' m · ' + Math.round(g) + '°'; }
    const ag = performance.now(); if (!J.andando || !J.tPainel || ag - J.tPainel > 250) { J.tPainel = ag; painel(v, res, aneis); }   /* andando: os números trocam 4× por segundo */
  }
  function painel(v, res, aneis) {
    const el = J.el, cont = {}; MOTIVOS.forEach(([k]) => { cont[k] = 0; });
    J.cena.objs.forEach((o) => { const k = o.motivo || (o.hlodF ? 'hlod' : 'ok'); cont[k] = (cont[k] || 0) + 1; });
    const fora = aneis.filter((a) => a.fora).map((a) => a.txt);
    const regras = [];
    regras.push('<span>📐 Corte da cena = menor entre distância (' + n1(v.rd) + ' m) e Fim (' + n1(v.far) + ' m' + (v.farU == null ? ', auto' : '') + ') = <b>' + n1(res.corte) + ' m</b></span>');
    regras.push(v.manda ? '<span style="color:#22c55e">✅ A distância manda: nada é tirado de dentro dela</span>' : '<span style="color:#f59e0b">⚠️ A distância NÃO manda: cortes de desempenho valem dentro dela</span>');
    regras.push('<span>' + (v.modo === 'chunk' ? '🧱 Por setor/chunk (blocos de ' + n1(v.tam) + ' m)' : '🔍 Por objeto') + '</span>');
    /* [304ª] de onde vêm os números, e as contagens reais do quadro do Ver em 3D */
    if (v.fonte === 'motor') {
      const ib = v.infoBlocos, ss = v.montagem;
      regras.push('<span style="color:#38bdf8">📡 Valores do Ver em 3D aberto agora (exatos, do motor)</span>');
      if (ib) regras.push('<span>No mapa aberto: <b>' + ib.itens.toLocaleString('pt-BR') + '</b> objetos desenhados no quadro · blocos ' + ib.dentro + ' de ' + ib.blocos + ' na vista, ' + ib.ativos + ' ativos' + (ib.raio ? ' (raio ' + n1(ib.raio) + ' m)' : '') + '</span>');
      if (ss && ss.usar) regras.push('<span>Montagem: ' + ss.feitos.toLocaleString('pt-BR') + ' de ' + ss.total.toLocaleString('pt-BR') + ' na fila já montados' + (ss.raio != null ? ' · raio de carga ' + n1(ss.raio) + ' m' : '') + '</span>');
    } else if (v.fonte === 'local') regras.push('<span style="color:#facc15">🧪 Valores escolhidos aqui (as Configurações 3D não mudam)</span>');
    else regras.push('<span style="opacity:.8">Ver em 3D fechado: as mesmas fórmulas do motor, com os valores das Configurações 3D</span>');
    if (fora.length) regras.push('<span style="opacity:.75">fora do desenho: ' + fora.join(', ') + '</span>');
    el.querySelector('.simcorte-regras').innerHTML = regras.join('');
    const total = J.cena.objs.length;
    el.querySelector('.simcorte-leg').innerHTML = MOTIVOS.filter(([k]) => k === 'ok' || cont[k]).map(([k, txt, cor, chave]) => '<div data-m="' + k + '" data-chave="' + (chave || '') + '" class="' + ((DESTAQUE_MOTIVOS[J.dest] || []).indexOf(k) >= 0 ? 'real' : '') + '" title="' + (k === 'ok' ? 'Objetos do exemplo desenhados no quadro (de ' + total + ').' : 'Passe o mouse para ver estes objetos em vermelho no desenho.') + '"><span style="color:' + cor + '">' + txt + '</span><b>' + cont[k] + '</b></div>').join('');
    el.querySelectorAll('.simcorte-leg [data-m]').forEach((d) => { const m = d.getAttribute('data-m'); d.addEventListener('mouseenter', () => { J.destM = J.dest; const ch = Object.keys(DESTAQUE_MOTIVOS).find((c) => DESTAQUE_MOTIVOS[c].length === 1 && DESTAQUE_MOTIVOS[c][0] === m) || (m === 'distancia' ? 'adaptDist' : m === 'frustum' ? 'modo' : m === 'hlod' ? 'hlod' : null); if (ch) destacar(ch); }); d.addEventListener('mouseleave', () => destacar(null)); });
    /* última mudança: compara com a configuração e as contagens anteriores */
    const desenhados = cont.ok + cont.hlod;
    if (J.antCfg) {
      const mud = Object.keys(NOMES).filter((k) => v[k] !== undefined && J.antCfg[k] !== undefined && JSON.stringify(v[k]) !== JSON.stringify(J.antCfg[k]));
      if (mud.length) {
        const dif = desenhados - J.ant, porMotivo = MOTIVOS.filter(([k]) => k !== 'ok' && (cont[k] || 0) !== (J.antCont[k] || 0)).map(([k, t]) => t.replace(/^\S+\s/, '') + ' ' + (J.antCont[k] || 0) + ' → ' + (cont[k] || 0));
        const box = el.querySelector('.simcorte-mud'); box.style.display = '';
        box.innerHTML = '🔁 <b>Última mudança:</b> ' + mud.slice(0, 3).map((k) => NOMES[k] + ': ' + fmtV(k, J.antCfg[k]) + ' → ' + fmtV(k, v[k])).join(' · ') + '<br>Desenhados: ' + J.ant + ' → ' + desenhados + ' (' + (dif > 0 ? '+' : '') + dif + ')' + (porMotivo.length ? ' · ' + porMotivo.join(' · ') : ' · nada mudou no desenho desta cena' + (v.manda && /raio|cabos|lim|dc|lod|grande|aDist|aLod|raioDet/.test(mud.join(',')) ? ' (a distância manda: esta opção não corta nada dentro dela)' : ''));
      }
    }
    J.antCfg = JSON.parse(JSON.stringify(v)); J.ant = desenhados; J.antCont = cont;
  }
  window.SimuladorCorte3D = { abrir, fechar, destacar, codigo: () => moduloSimuladorCorte.toString(), instantaneo: () => ({ cfg: Object.assign({}, cfgAtual(), { infoBlocos: null, montagem: null, cargaReal: null }), ger: J ? J.ger : Object.assign({ cen: 'espalhado', semente: 300, qtd: 300 }, lerLS()) }), CEN, _avaliar: avaliar, _gerarCena: gerarCena, aberto: () => !!J, estado: () => (J ? { pan: Object.assign({}, J.pan), fonte: J.fonte, real: J.real, objetos: J.cena.objs.length, vista: J.vista, P: Object.assign({}, J.P), ger: Object.assign({}, J.ger), cont: J.antCont, local: !!J.local } : null) };
})();
