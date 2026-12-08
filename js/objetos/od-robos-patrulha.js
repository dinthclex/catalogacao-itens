/* =====================================================================================================================
 * js/objetos/od-robos-patrulha.js — [256ª] ROBÔS POLICIAIS HUMANOIDES E DRONES PATRULHEIROS (window.RobosPatrulha).
 *
 * Pedido (verbatim): "Deve haver robôs policiais com carcaça de metal reluzente, com detalhes nos membros e IA mais apurada. Pesquise sobre
 * os robôs humanoides usados na China para desenvolver isto. Pegue referências de filmes como 'AI Inteligência Artificial' (2001),
 * 'I Robot' (2004). -Robôs voadores (patrulheiros dos ares) ficam sobrevoando a cidade e regiões próximas para garantir o controle social e
 * evitar incidentes. Todos os robôs devem ser objetos e scriptáveis. Use uma sistemática de 'ossos' para desenvolver articulações
 * realistas para as animações. Deve ser otimizado para não gerar gargalos no 3D. Os robôs devem ter rotinas que podem ser
 * ativadas/desativadas. Deve ser possível ver através da perspectiva do robô, mesmo enquanto executa as suas rotinas."
 *
 * REFERÊNCIAS (assets/pesquisas/pesquisa-256-…): EngineAI PM01 (1,38 m, 23 graus de liberdade — 6 por perna, 5 por braço, cintura de
 * 320° —, 2 m/s; patrulhou com a polícia de Shenzhen em 2025 com colete refletivo, apertando mãos e respondendo a comandos de voz),
 * Unitree H1 (1,80 m, 47 kg, 3,3 m/s, LiDAR 3D + câmera de profundidade), UBTech Walker S (≈1,70 m) e o agente de trânsito "Hangxing nº 1"
 * de Hangzhou (2025: gestos de pare/siga/aguarde sincronizados com o semáforo, apito eletrônico, avisos de voz e registro de infrações).
 * Dos filmes vem só a ESTÉTICA geral — casca lisa e reluzente, juntas mecânicas à mostra, rosto com visor que "olha" —; o desenho é
 * próprio (nenhum personagem é reproduzido).
 *
 * TIPOS (janela Objetos › 🤖 Automação e Robótica):
 *   'robo-policial' — humanoide de 23 ossos (pelve, coluna, peito, pescoço, cabeça; ombro/cotovelo/mão/dedos/polegar × 2; quadril/joelho/
 *     tornozelo/artelho × 2). Modelos: Patrulheiro (cromado, 1,85 m), Agente de trânsito (cromado + colete refletivo e luvas brancas),
 *     Tático (titânio escuro, ombreiras) e Compacto (1,42 m, porte do PM01).
 *   'drone-patrulha' — Quadricóptero de patrulha, Hexacóptero pesado e VTOL de asa fixa: ossos para rotores (giram), gimbal da câmera
 *     (gira e inclina para o alvo), trem de pouso (recolhe em voo) e holofote.
 * ROTINAS (cada uma liga/desliga no painel do objeto ou por script — obj.robo.rotinas / obj.drone.rotinas):
 *   robô:  patrulha (rota pelas calçadas do grafo viário dentro do raio da base, ou pelos pontos de ronda definidos), transito (vai ao
 *          cruzamento com semáforo mais próximo e faz os gestos de pare/siga sincronizados com as fases), lpr (lê placas no cone de visão;
 *          placa com restrição → abordagem), atendimento (você chega perto: vira, acena e fala), ocorrencias (atende os chamados da
 *          central — vindos dos drones), portas (abre e fecha portas no caminho), recarga (bateria baixa → volta à base).
 *   drone: sobrevoo (circuito sobre a cidade e arredores — toda a área com objetos + margem), vigilancia (procura veículos danificados,
 *          em alta velocidade e o carro que você dirige acima do limite; avisa no alto-falante e abre chamado na central), seguir (persegue o
 *          alvo de um chamado até um robô chegar), holofote (à noite, facho sobre o chão), recarga (volta ao ponto de decolagem).
 * IA (robô): máquina de estados com prioridades (desligado > script > recarga > ocorrência > abordagem > atendimento > trânsito >
 *   patrulha > vigia), PERCEPÇÃO a cada 0,35 s — cone de 110° e 18 m com linha de visada testada contra as paredes do mapa (segmentos 2D,
 *   barato) —, memória de placas lidas, desvio de obstáculos móveis (você, pedestres, outros robôs, carros), central de despacho que escolhe
 *   o robô livre mais perto de cada chamado.
 * VISÃO DO ROBÔ: botão "👁️ Ver pelo robô" (painel, cartão do 3D ou obj.ver_pelo_robo()): a câmera vai para os olhos do robô (ou para a
 *   câmera do gimbal do drone) e o acompanha enquanto ele segue as rotinas; HUD com estado, rotina, bateria e as caixas do que ele está
 *   vendo (placas lidas, pessoas). [ e ] trocam de robô, Tab troca a câmera do drone (gimbal / perseguição), Esc volta.
 * DESEMPENHO: pele rígida (RigOssos) — 4 a 7 chamadas de desenho por robô; animação a cada quadro até 30 m, a cada 2 quadros até 80 m, a
 *   cada 4 até 200 m; além disso (e com a camada oculta) o robô some e só a lógica leve anda (sem ossos, sem percepção).
 * Convenções: frente do robô = +x local (rumo = ang, direção (cos, sin) no plano x/z do mapa); base em y = 0.
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const num = (v, d) => (Number.isFinite(+v) && v !== '' && v != null ? +v : d);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const mapa = () => (window.View3D && View3D._map) || null;
  const agora = () => performance.now() / 1000;
  const wrapA = (a) => ((a + Math.PI) % TAU + TAU) % TAU - Math.PI;
  const hashId = (s) => { let h = 7; String(s || '').split('').forEach((c) => { h = (h * 31 + c.charCodeAt(0)) % 1000003; }); return h; };
  const toast = (t, d) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: d || 2600 }); } catch (e) { /* ignora */ } };
  const alturaPiso = () => { const m = mapa(); return (m && +m.alturaPiso) || 2.8; };
  const V3 = () => window.View3D;

  /* ═══════════════════════════════════════════ materiais (cache por motor) ═══════════════════════════════════════════ */
  function materiais(eng, wf, cw) {
    const T = eng.THREE;
    if (wf) { const w = new T.MeshBasicMaterial({ color: cw || 0x22c55e, wireframe: true }); return new Proxy({}, { get: () => w }); }
    if (eng._roboMats) return eng._roboMats;
    const env = window.RigOssos ? RigOssos.ambienteReflexo(T) : null;
    const S = (c, r, m, ex) => new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m }, env ? { envMap: env, envMapIntensity: 1.0 } : {}, ex || {}));
    const cracha = (() => {
      const cv = document.createElement('canvas'); cv.width = 256; cv.height = 96; const g = cv.getContext('2d');
      g.fillStyle = '#0b1b3a'; g.fillRect(0, 0, 256, 96); g.strokeStyle = '#e5e7eb'; g.lineWidth = 5; g.strokeRect(5, 5, 246, 86);
      g.fillStyle = '#f8fafc'; g.font = 'bold 44px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('POLÍCIA', 128, 40);
      g.fillStyle = '#60a5fa'; g.font = 'bold 22px monospace'; g.fillText('UNIDADE ROBÓTICA', 128, 74);
      const t = new T.CanvasTexture(cv); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; return new T.MeshStandardMaterial({ map: t, roughness: 0.4, metalness: 0.2, emissive: 0x111827, emissiveIntensity: 0.3 });
    })();
    eng._roboMats = {
      cromo: S(0xdfe4ea, 0.14, 1.0, { envMapIntensity: 1.25 }),
      cromoAzul: S(0xb9c7da, 0.2, 1.0),
      titanio: S(0x5b6470, 0.26, 0.95),
      junta: S(0x22262c, 0.34, 0.85),
      pistao: S(0xc7ccd2, 0.1, 1.0, { envMapIntensity: 1.4 }),
      borracha: new T.MeshStandardMaterial({ color: 0x141518, roughness: 0.9, metalness: 0 }),
      vidroRosto: S(0x05070b, 0.06, 0.6, { envMapIntensity: 1.6 }),
      visor: new T.MeshStandardMaterial({ color: 0x67e8f9, emissive: 0x22d3ee, emissiveIntensity: 2.2, roughness: 0.2 }),
      led: new T.MeshStandardMaterial({ color: 0x93c5fd, emissive: 0x3b82f6, emissiveIntensity: 1.8, roughness: 0.3 }),
      colete: new T.MeshStandardMaterial({ color: 0xd4ff3a, emissive: 0x4d6b00, emissiveIntensity: 0.35, roughness: 0.65, metalness: 0 }),
      faixa: new T.MeshStandardMaterial({ color: 0xeef2f7, emissive: 0x9ca3af, emissiveIntensity: 0.5, roughness: 0.3, metalness: 0.2 }),
      luva: new T.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.7, metalness: 0 }),
      cracha,
      cascoDrone: S(0x1f2937, 0.3, 0.6), branco: S(0xe5e7eb, 0.35, 0.4), helice: new T.MeshStandardMaterial({ color: 0x0f1115, roughness: 0.5, metalness: 0.2, side: T.DoubleSide }),
      lente: S(0x020617, 0.05, 0.9, { envMapIntensity: 2 }),
      facho: new T.MeshBasicMaterial({ color: 0xfff7d6, transparent: true, opacity: 0.12, depthWrite: false, side: T.DoubleSide }),
    };
    Object.values(eng._roboMats).forEach((m) => { m.userData = Object.assign(m.userData || {}, { odCompartilhado: true }); });
    return eng._roboMats;
  }
  /** Luzes que piscam (vermelho/azul) — materiais do PRÓPRIO robô (para piscar só nele). */
  function luzesProprias(T) {
    return { verm: new T.MeshStandardMaterial({ color: 0xef4444, emissive: 0xdc2626, emissiveIntensity: 0.25, roughness: 0.3 }), azul: new T.MeshStandardMaterial({ color: 0x3b82f6, emissive: 0x2563eb, emissiveIntensity: 0.25, roughness: 0.3 }) };
  }

  /* ═══════════════════════════════════════════ geometrias (cache global) ═══════════════════════════════════════════ */
  const _G = new Map();
  const geo = (T, chave, fn) => { if (!_G.has(chave)) _G.set(chave, fn()); return _G.get(chave); };
  const caps = (T, r, l, sr) => geo(T, 'cap' + r + ',' + l + ',' + (sr || 10), () => new T.CapsuleGeometry(r, l, 4, sr || 10));
  const cil = (T, r1, r2, h, s) => geo(T, 'cil' + r1 + ',' + r2 + ',' + h + ',' + (s || 14), () => new T.CylinderGeometry(r1, r2, h, s || 14));
  const esf = (T, r, s) => geo(T, 'esf' + r + ',' + (s || 14), () => new T.SphereGeometry(r, s || 14, Math.max(8, Math.round((s || 14) * 0.7))));
  const toro = (T, r, t, arco, s) => geo(T, 'to' + r + ',' + t + ',' + (arco || TAU) + ',' + (s || 20), () => new T.TorusGeometry(r, t, 6, s || 20, arco || TAU));
  const torno = (T, chave, perfil, s) => geo(T, 'tn' + chave, () => new T.LatheGeometry(perfil.map(([r, y]) => new T.Vector2(r, y)), s || 20));
  const plano = (T, w, h) => geo(T, 'pl' + w + ',' + h, () => new T.PlaneGeometry(w, h));
  const caixaR = (T, w, h, d, r) => geo(T, 'cr' + w + ',' + h + ',' + d + ',' + r, () => OD.caixaArred(T, w, h, d, r));

  /* ═══════════════════════════════════════════ humanoide: ossos + peças ═══════════════════════════════════════════ */
  const OSSOS_H = [
    { nome: 'pelve', pos: [0, 0.98, 0] },
    { nome: 'coluna', pai: 'pelve', pos: [0, 0.1, 0] },
    { nome: 'peito', pai: 'coluna', pos: [0, 0.22, 0] },
    { nome: 'pescoco', pai: 'peito', pos: [0, 0.27, 0] },
    { nome: 'cabeca', pai: 'pescoco', pos: [0, 0.07, 0] },
  ];
  ['E', 'D'].forEach((L) => {
    const s = L === 'E' ? 1 : -1;
    OSSOS_H.push({ nome: 'ombro' + L, pai: 'peito', pos: [0, 0.2, s * 0.215] }, { nome: 'cotovelo' + L, pai: 'ombro' + L, pos: [0, -0.29, 0] },
      { nome: 'mao' + L, pai: 'cotovelo' + L, pos: [0, -0.26, 0] }, { nome: 'dedos' + L, pai: 'mao' + L, pos: [0, -0.085, 0] }, { nome: 'polegar' + L, pai: 'mao' + L, pos: [0.03, -0.035, -s * 0.014] },
      { nome: 'quadril' + L, pai: 'pelve', pos: [0, -0.05, s * 0.1] }, { nome: 'joelho' + L, pai: 'quadril' + L, pos: [0, -0.43, 0] },
      { nome: 'tornozelo' + L, pai: 'joelho' + L, pos: [0, -0.42, 0] }, { nome: 'artelho' + L, pai: 'tornozelo' + L, pos: [0.1, -0.055, 0] });
  });

  /** Monta o humanoide (peças presas aos ossos). variante: { tatico, colete, luvas, cor: material da casca } */
  function montarHumanoide(T, M, Lz, variante) {
    const rig = RigOssos.criar(T, OSSOS_H), casca = variante.tatico ? M.titanio : M.cromo, casca2 = variante.tatico ? M.cromo : M.cromoAzul;
    const P = (o, g, m, opc) => rig.peca(o, g, m, opc);
    /* pelve: bacia em casca, cinto e módulos */
    P('pelve', caixaR(T, 0.22, 0.15, 0.36, 0.05), casca, { y: -0.02 });
    P('pelve', caixaR(T, 0.25, 0.05, 0.39, 0.015), M.junta, { y: 0.055 });
    [[0.12, 0.13], [0.12, -0.13], [-0.12, 0.1], [-0.12, -0.1]].forEach(([x, z]) => P('pelve', caixaR(T, 0.05, 0.07, 0.07, 0.01), M.titanio, { x, y: 0.035, z }));
    P('pelve', caixaR(T, 0.04, 0.03, 0.08, 0.008), M.led, { x: 0.13, y: 0.055, z: 0, sombra: false });
    /* coluna: anéis do abdômen (cintura que gira) */
    [0, 0.06, 0.12].forEach((y, i) => P('coluna', cil(T, 0.115 - i * 0.004, 0.12 - i * 0.004, 0.045, 18), i % 2 ? casca2 : M.junta, { y: y + 0.02, sz: 1.3 }));
    P('coluna', caixaR(T, 0.05, 0.18, 0.06, 0.015), M.titanio, { x: -0.12, y: 0.08 });   /* tampa da coluna */
    /* peito: casca oval em torno, placa frontal, crachá, LEDs, mochila de bateria, luzes nos ombros */
    P('peito', torno(T, 'torso', [[0.11, -0.04], [0.14, 0.0], [0.165, 0.08], [0.17, 0.18], [0.15, 0.25], [0.1, 0.29], [0.05, 0.3]], 22), casca, { sz: 1.32, sx: 0.86 });
    P('peito', caixaR(T, 0.035, 0.15, 0.24, 0.012), casca2, { x: 0.135, y: 0.14 });
    P('peito', plano(T, 0.17, 0.064), M.cracha, { x: 0.1535, y: 0.15, ry: Math.PI / 2, sombra: false });
    [-1, 1].forEach((s) => P('peito', caixaR(T, 0.012, 0.012, 0.09, 0.004), M.led, { x: 0.152, y: 0.075, z: s * 0.06, sombra: false }));
    P('peito', caixaR(T, 0.12, 0.27, 0.25, 0.03), M.junta, { x: -0.16, y: 0.13 });
    [0.05, 0.1, 0.15, 0.2].forEach((y) => P('peito', caixaR(T, 0.005, 0.012, 0.2, 0.002), M.titanio, { x: -0.222, y: y + 0.01 }));
    P('peito', toro(T, 0.07, 0.014, TAU, 20), M.junta, { y: 0.28, rx: Math.PI / 2 });
    P('peito', caixaR(T, 0.05, 0.022, 0.06, 0.008), Lz.verm, { x: 0.02, y: 0.255, z: 0.16, sombra: false });
    P('peito', caixaR(T, 0.05, 0.022, 0.06, 0.008), Lz.azul, { x: 0.02, y: 0.255, z: -0.16, sombra: false });
    if (variante.colete) {
      /* [256ª] colete em painéis (frente, costas, laterais baixas e alças) — a versão em sólido de revolução parecia uma bola */
      P('peito', caixaR(T, 0.024, 0.25, 0.3, 0.01), M.colete, { x: 0.166, y: 0.105 });   /* painel da frente */
      P('peito', caixaR(T, 0.024, 0.27, 0.3, 0.01), M.colete, { x: -0.232, y: 0.115 });   /* painel das costas (sobre a bateria) */
      [-1, 1].forEach((sz) => {
        P('peito', caixaR(T, 0.38, 0.12, 0.02, 0.008), M.colete, { x: -0.033, y: 0.03, z: sz * 0.212 });   /* laterais (cava livre acima) */
        P('peito', caixaR(T, 0.42, 0.022, 0.075, 0.008), M.colete, { x: -0.033, y: 0.24, z: sz * 0.1 });   /* alças sobre os ombros */
      });
      [0.03, 0.115].forEach((y) => { P('peito', caixaR(T, 0.005, 0.026, 0.3, 0.002), M.faixa, { x: 0.179, y: y + 0.01, sombra: false }); P('peito', caixaR(T, 0.005, 0.026, 0.3, 0.002), M.faixa, { x: -0.245, y: y + 0.01, sombra: false }); });
      P('peito', plano(T, 0.17, 0.064), M.cracha, { x: 0.1795, y: 0.19, ry: Math.PI / 2, sombra: false });   /* "POLÍCIA" sobre o colete */
      P('peito', plano(T, 0.2, 0.075), M.cracha, { x: -0.2445, y: 0.2, ry: -Math.PI / 2, sombra: false });
    }
    /* pescoço e cabeça: elmo cromado, face de vidro escuro, visor que brilha, módulos de "ouvido", antena */
    P('pescoco', cil(T, 0.042, 0.05, 0.08, 12), M.junta, { y: 0.03 });
    [-1, 1].forEach((s) => P('pescoco', cil(T, 0.008, 0.008, 0.09, 6), M.pistao, { x: -0.03, y: 0.03, z: s * 0.03, rz: 0.1 }));
    P('cabeca', esf(T, 0.12, 22), casca, { y: 0.1, sx: 1.0, sy: 1.1, sz: 0.9 });
    P('cabeca', esf(T, 0.112, 20), M.vidroRosto, { x: 0.032, y: 0.085, sx: 0.85, sy: 0.82, sz: 0.86 });
    P('cabeca', toro(T, 0.108, 0.009, Math.PI * 0.75, 20), M.visor, { x: 0.012, y: 0.1, rx: Math.PI / 2, rz: -Math.PI * 0.375, sy: 0.9, sombra: false });
    [-1, 1].forEach((s) => { P('cabeca', cil(T, 0.035, 0.035, 0.03, 16), casca2, { y: 0.1, z: s * 0.112, rx: Math.PI / 2 }); P('cabeca', toro(T, 0.026, 0.004, TAU, 16), M.led, { y: 0.1, z: s * 0.128, sombra: false }); });
    P('cabeca', cil(T, 0.005, 0.005, 0.11, 6), M.junta, { x: -0.06, y: 0.24, z: -0.04, rz: 0.25 });
    P('cabeca', esf(T, 0.012, 8), Lz.verm, { x: -0.074, y: 0.295, z: -0.04, sombra: false });
    /* braços */
    ['E', 'D'].forEach((L) => {
      const s = L === 'E' ? 1 : -1, luva = variante.luvas ? M.luva : M.titanio;
      P('ombro' + L, esf(T, 0.082, 16), casca, { y: 0.02, z: s * 0.015, sy: 0.82 });
      P('ombro' + L, cil(T, 0.05, 0.05, 0.07, 14), M.junta, { rx: Math.PI / 2 });
      if (variante.tatico) P('ombro' + L, caixaR(T, 0.16, 0.05, 0.12, 0.02), M.titanio, { y: 0.06, z: s * 0.03, rx: -s * 0.25 });
      P('ombro' + L, caps(T, 0.048, 0.17, 12), casca, { y: -0.15 });
      P('ombro' + L, cil(T, 0.009, 0.009, 0.18, 6), M.pistao, { x: -0.045, y: -0.15 });
      P('ombro' + L, cil(T, 0.016, 0.016, 0.05, 8), M.junta, { x: -0.045, y: -0.07 });
      P('ombro' + L, toro(T, 0.05, 0.007, TAU, 16), M.junta, { y: -0.245, rx: Math.PI / 2 });
      P('cotovelo' + L, esf(T, 0.043, 12), M.junta);
      P('cotovelo' + L, cil(T, 0.04, 0.047, 0.2, 14), casca, { y: -0.12 });
      P('cotovelo' + L, caixaR(T, 0.02, 0.12, 0.05, 0.006), casca2, { x: 0.042, y: -0.11 });
      P('cotovelo' + L, cil(T, 0.007, 0.007, 0.15, 6), M.pistao, { x: -0.04, y: -0.12 });
      P('cotovelo' + L, cil(T, 0.042, 0.042, 0.03, 14), M.junta, { y: -0.235 });
      P('mao' + L, caixaR(T, 0.075, 0.085, 0.032, 0.012), luva, { y: -0.045 });
      for (let k = 0; k < 4; k++) { const x = -0.026 + k * 0.0175; P('dedos' + L, caixaR(T, 0.015, 0.035, 0.016, 0.005), luva, { x, y: -0.017 }); P('dedos' + L, caixaR(T, 0.014, 0.03, 0.015, 0.005), M.junta, { x, y: -0.048 }); }
      P('polegar' + L, caixaR(T, 0.016, 0.045, 0.016, 0.005), luva, { y: -0.02, rz: 0.3 });
      if (L === 'D') P('mao' + L, caixaR(T, 0.03, 0.02, 0.06, 0.006), M.led, { x: 0.0, y: -0.02, z: -s * 0.02, sombra: false });   /* leitor (LPR) na palma direita */
    });
    /* pernas */
    ['E', 'D'].forEach((L) => {
      const s = L === 'E' ? 1 : -1;
      P('quadril' + L, esf(T, 0.06, 12), M.junta);
      P('quadril' + L, caps(T, 0.066, 0.24, 12), casca, { y: -0.2 });
      P('quadril' + L, caixaR(T, 0.035, 0.2, 0.08, 0.012), casca2, { x: 0.055, y: -0.2 });
      P('quadril' + L, cil(T, 0.011, 0.011, 0.24, 6), M.pistao, { x: -0.055, y: -0.22 });
      P('joelho' + L, cil(T, 0.05, 0.05, 0.1, 14), M.junta, { rx: Math.PI / 2 });
      P('joelho' + L, esf(T, 0.048, 12), casca2, { x: 0.035, sx: 0.7 });
      P('joelho' + L, caps(T, 0.052, 0.24, 12), casca, { y: -0.21 });
      P('joelho' + L, caixaR(T, 0.05, 0.16, 0.06, 0.015), M.junta, { x: -0.05, y: -0.17 });
      P('joelho' + L, cil(T, 0.008, 0.008, 0.2, 6), M.pistao, { x: 0.05, y: -0.22 });
      P('tornozelo' + L, esf(T, 0.04, 10), M.junta);
      P('tornozelo' + L, caixaR(T, 0.17, 0.055, 0.1, 0.02), casca2, { x: 0.02, y: -0.04 });
      P('tornozelo' + L, caixaR(T, 0.18, 0.015, 0.105, 0.005), M.borracha, { x: 0.02, y: -0.072 });
      P('artelho' + L, caixaR(T, 0.06, 0.04, 0.1, 0.015), casca2, { x: 0.02, y: 0.005 });
      P('artelho' + L, caixaR(T, 0.062, 0.012, 0.102, 0.004), M.borracha, { x: 0.02, y: -0.017 });
    });
    return rig;
  }

  /* ─────────── poses (ângulos alvo em rad; frente = +x, esquerda = +z; z = flexão para a frente, x = abrir para o lado, y = girar) ─────────── */
  const sg = { E: 1, D: -1 };
  const POSES = {
    parado(t, p) {
      const r = Math.sin(t * 1.3) * 0.02;
      return { coluna: [0, Math.sin(t * 0.21) * 0.05, r], peito: [0, 0, r], cabeca: [0, (p.olharY || 0) + Math.sin(t * 0.37) * 0.25, (p.olharP || 0)], ombroE: [-0.08, 0, 0.02], ombroD: [0.08, 0, 0.02], cotoveloE: [0, 0, 0.18], cotoveloD: [0, 0, 0.18], dedosE: [0.5, 0, 0], dedosD: [-0.5, 0, 0], _y: 0 };
    },
    andar(t, p) {
      const f = p.fase || 0, A = cl(0.25 + (p.v || 1.4) * 0.16, 0.25, 0.85), corr = (p.v || 0) > 2.3, sF = Math.sin(f), cF = Math.cos(f);
      const joe = (ph) => -(0.12 + Math.max(0, Math.sin(ph + 1.3)) * (corr ? 1.25 : 0.75));
      return {
        pelve: [0, sF * 0.06, 0], coluna: [0, -sF * 0.1, corr ? -0.18 : -0.03], peito: [0, -sF * 0.06, 0], cabeca: [0, (p.olharY || 0), 0.02],
        quadrilE: [0, 0, A * sF], quadrilD: [0, 0, -A * sF], joelhoE: [0, 0, joe(f)], joelhoD: [0, 0, joe(f + Math.PI)],
        tornozeloE: [0, 0, 0.15 * Math.sin(f - 0.6)], tornozeloD: [0, 0, 0.15 * Math.sin(f + Math.PI - 0.6)], artelhoE: [0, 0, Math.max(0, -Math.sin(f)) * 0.4], artelhoD: [0, 0, Math.max(0, Math.sin(f)) * 0.4],
        ombroE: [-0.1, 0, -A * 0.85 * sF], ombroD: [0.1, 0, A * 0.85 * sF], cotoveloE: [0, 0, corr ? 1.35 : 0.3 + 0.15 * Math.max(0, -sF)], cotoveloD: [0, 0, corr ? 1.35 : 0.3 + 0.15 * Math.max(0, sF)],
        dedosE: [corr ? 1.2 : 0.5, 0, 0], dedosD: [corr ? -1.2 : -0.5, 0, 0], _y: (corr ? 0.035 : 0.018) * Math.abs(cF) - (corr ? 0.03 : 0.01),
      };
    },
    varrer(t) { const a = Math.sin(t * 0.9); return Object.assign(POSES.parado(t, {}), { coluna: [0, a * 0.35, 0], cabeca: [0, a * 0.7, -0.05] }); },
    acenar(t) { return Object.assign(POSES.parado(t, {}), { ombroD: [2.55, 0, 0.25], cotoveloD: [0, 0, 0.45 + Math.sin(t * 7) * 0.4], maoD: [0, 0, 0], dedosD: [0, 0, 0], cabeca: [0, 0, 0.08] }); },
    saudar(t) { return Object.assign(POSES.parado(t, {}), { ombroD: [1.15, 0, 1.25], cotoveloD: [0, 0, 2.05], maoD: [0, -0.4, 0], dedosD: [0, 0, 0] }); },
    apontar(t, p) { return Object.assign(POSES.parado(t, p), { ombroD: [0.15, 0, 1.45], cotoveloD: [0, 0, 0.06], maoD: [0, 0, -0.1], dedosD: [-1.3, 0, 0], cabeca: [0, 0, -0.05] }); },
    pare(t) { return Object.assign(POSES.parado(t, {}), { ombroD: [0.15, 0, 1.55], cotoveloD: [0, 0, 0.35], maoD: [0, 0, -1.35], dedosD: [0, 0, 0], ombroE: [-0.05, 0, 0], cabeca: [0, 0, 0.02] }); },
    siga(t) { const k = 0.5 + 0.5 * Math.sin(t * 3.2); return Object.assign(POSES.parado(t, {}), { ombroE: [-1.45, 0, 0.05], cotoveloE: [0, 0, 0.05], maoE: [0, 0, 0], ombroD: [0.9, -0.2 * k, 0.4 + 1.0 * k], cotoveloD: [0, 0, 0.4 + 0.5 * k], dedosD: [0, 0, 0], coluna: [0, 0.25, 0], cabeca: [0, 0.4, 0] }); },
    aguarde(t) { return Object.assign(POSES.parado(t, {}), { ombroE: [-1.5, 0, 0.0], ombroD: [1.5, 0, 0.0], cotoveloE: [0, 0, 0.05], cotoveloD: [0, 0, 0.05], dedosE: [0, 0, 0], dedosD: [0, 0, 0] }); },
    investigar(t) { const a = Math.sin(t * 1.2); return { pelve: [0, 0, 0], coluna: [0, a * 0.2, -0.25], cabeca: [0, a * 0.4, -0.45], quadrilE: [0, 0, 1.0], quadrilD: [0, 0, 0.45], joelhoE: [0, 0, -1.75], joelhoD: [0, 0, -1.15], tornozeloE: [0, 0, 0.7], tornozeloD: [0, 0, 0.6], ombroD: [0.1, 0, 1.0 + a * 0.15], cotoveloD: [0, 0, 0.5], dedosD: [-1.2, 0, 0], ombroE: [-0.2, 0, 0.5], cotoveloE: [0, 0, 1.1], _y: -0.26 }; },
    recarga(t) { return Object.assign(POSES.parado(t, {}), { cabeca: [0, 0, -0.42], coluna: [0, 0, -0.08], ombroE: [-0.05, 0, -0.05], ombroD: [0.05, 0, -0.05], cotoveloE: [0, 0, 0.05], cotoveloD: [0, 0, 0.05] }); },
    falar(t, p) { return Object.assign(POSES.parado(t, p), { cabeca: [0, (p.olharY || 0), 0.06 + Math.sin(t * 5.5) * 0.04], ombroD: [0.3, 0, 0.55 + Math.sin(t * 2.2) * 0.15], cotoveloD: [0, 0, 1.1], maoD: [0, 0.6, 0], dedosD: [0, 0, 0] }); },
  };

  /* ═══════════════════════════════════════════ drone: ossos + peças ═══════════════════════════════════════════ */
  const DRONES = {
    quadricoptero: { rotulo: 'Drone patrulheiro — quadricóptero (envergadura 1,1 m, câmera no gimbal, holofote, alto-falante)', w: 1.1, d: 1.1, h: 0.42, rotores: 4, braco: 0.55, helice: 0.2, vel: 12, alt: 38 },
    hexacoptero: { rotulo: 'Drone patrulheiro pesado — hexacóptero (1,6 m, câmera térmica, holofote duplo)', w: 1.6, d: 1.6, h: 0.55, rotores: 6, braco: 0.8, helice: 0.27, vel: 10, alt: 45 },
    vtol: { rotulo: 'Drone de vigilância VTOL de asa fixa (envergadura 2,4 m, 4 rotores de sustentação + hélice de cruzeiro)', w: 2.4, d: 1.5, h: 0.45, rotores: 4, braco: 0.0, helice: 0.17, vel: 22, alt: 70, asa: true },
  };
  function montarDrone(T, M, Lz, D) {
    const os = [{ nome: 'corpo', pos: [0, D.h * 0.62, 0] }, { nome: 'gimbalY', pai: 'corpo', pos: [0.08, -0.13, 0] }, { nome: 'gimbalP', pai: 'gimbalY', pos: [0, -0.05, 0] }, { nome: 'holofote', pai: 'corpo', pos: [-0.06, -0.12, 0] }];
    const pos = [];
    for (let i = 0; i < D.rotores; i++) {
      let x, z;
      if (D.asa) { x = i < 2 ? 0.42 : -0.42; z = (i % 2 ? -1 : 1) * 0.62; } else { const a = TAU * (i + 0.5) / D.rotores; x = Math.cos(a) * D.braco; z = Math.sin(a) * D.braco; }
      pos.push([x, z]); os.push({ nome: 'rotor' + i, pai: 'corpo', pos: [x, 0.07, z] });
    }
    ['E', 'D'].forEach((L) => os.push({ nome: 'perna' + L, pai: 'corpo', pos: [0, -0.06, (L === 'E' ? 1 : -1) * 0.13] }));
    if (D.asa) os.push({ nome: 'propulsor', pai: 'corpo', pos: [-0.62, 0, 0] });
    const rig = RigOssos.criar(T, os), P = (o, g, m, opc) => rig.peca(o, g, m, opc);
    /* corpo: casco aerodinâmico, faixa POLÍCIA, luzes, antena */
    if (D.asa) {
      P('corpo', caps(T, 0.11, 0.9, 14), M.branco, { rz: Math.PI / 2 });
      P('corpo', caixaR(T, 0.42, 0.03, D.w, 0.012), M.branco, { y: 0.06 });
      P('corpo', caixaR(T, 0.2, 0.02, 0.8, 0.008), M.branco, { x: -0.62, y: 0.05 });
      P('corpo', caixaR(T, 0.16, 0.22, 0.02, 0.008), M.branco, { x: -0.64, y: 0.15 });
      [-1, 1].forEach((s) => P('corpo', caixaR(T, 1.0, 0.04, 0.04, 0.01), M.cascoDrone, { y: 0.07, z: s * 0.62 }));
    } else {
      P('corpo', caixaR(T, 0.36, 0.13, 0.26, 0.05), M.cascoDrone);
      P('corpo', caixaR(T, 0.28, 0.06, 0.2, 0.03), M.branco, { y: 0.085 });
      for (let i = 0; i < D.rotores; i++) { const [x, z] = pos[i], L = Math.hypot(x, z), a = Math.atan2(z, x); P('corpo', caixaR(T, L, 0.035, 0.045, 0.012), M.cascoDrone, { x: x / 2, y: 0.03, z: z / 2, ry: -a }); }
    }
    P('corpo', caixaR(T, 0.05, 0.02, 0.18, 0.006), Lz.verm, { x: 0.05, y: D.asa ? 0.12 : 0.12, z: 0.05, sombra: false });
    P('corpo', caixaR(T, 0.05, 0.02, 0.18, 0.006), Lz.azul, { x: 0.05, y: 0.12, z: -0.05, sombra: false });
    P('corpo', caixaR(T, 0.1, 0.05, 0.08, 0.01), M.junta, { x: -0.12, y: -0.075 });   /* alto-falante */
    P('corpo', cil(T, 0.004, 0.004, 0.14, 5), M.junta, { x: -0.1, y: 0.15, z: 0.05 });
    /* rotores: motor + hélice (2 pás) presos ao osso do rotor — o osso gira */
    for (let i = 0; i < D.rotores; i++) {
      P('rotor' + i, cil(T, 0.035, 0.04, 0.05, 12), M.junta, { y: -0.025 });
      P('rotor' + i, caixaR(T, D.helice * 2, 0.006, 0.035, 0.003), M.helice, { y: 0.01, sombra: false });
      P('rotor' + i, cil(T, 0.012, 0.012, 0.02, 8), M.pistao, { y: 0.02 });
      if (!D.asa) P('rotor' + i, toro(T, D.helice + 0.02, 0.008, TAU, 24), M.cascoDrone, { y: 0.0, rx: Math.PI / 2 });   /* protetor da hélice */
    }
    if (D.asa) { P('propulsor', cil(T, 0.03, 0.04, 0.06, 10), M.junta, { rz: Math.PI / 2 }); P('propulsor', caixaR(T, 0.006, 0.3, 0.03, 0.003), M.helice, { x: -0.04, sombra: false }); }
    /* gimbal: garfo + câmera esférica com lente */
    P('gimbalY', cil(T, 0.03, 0.03, 0.03, 10), M.junta);
    P('gimbalP', esf(T, 0.055, 14), M.branco); P('gimbalP', cil(T, 0.028, 0.028, 0.03, 14), M.lente, { x: 0.05, rz: Math.PI / 2 });
    P('gimbalP', toro(T, 0.03, 0.004, TAU, 14), M.led, { x: 0.066, rz: Math.PI / 2, ry: Math.PI / 2, sombra: false });
    /* holofote + facho (cone translúcido, só aparece à noite) */
    P('holofote', cil(T, 0.035, 0.03, 0.06, 12), M.junta, { rz: Math.PI });
    P('holofote', cil(T, 0.03, 0.03, 0.005, 12), M.visor, { y: -0.032, sombra: false });
    /* trem de pouso (perna em L): o osso dobra para cima em voo */
    ['E', 'D'].forEach((L) => { const s = L === 'E' ? 1 : -1; P('perna' + L, cil(T, 0.01, 0.01, 0.16, 6), M.cascoDrone, { y: -0.07, z: s * 0.02, rx: s * 0.25 }); P('perna' + L, cil(T, 0.012, 0.012, 0.3, 8), M.cascoDrone, { y: -0.15, z: s * 0.04, rx: Math.PI / 2, rz: Math.PI / 2 }); });
    return { rig, pos };
  }

  /* ═══════════════════════════════════════════ registro de entidades (por motor) ═══════════════════════════════════════════ */
  const ENT = new Map();   /* obj.id → entidade */
  const LOG = [];          /* últimos acontecimentos (central) */
  function registrarLog(txt) { LOG.push({ t: Date.now(), txt }); if (LOG.length > 80) LOG.shift(); }
  const CENTRAL = { chamados: [], prox: 1 };
  /** Abre um chamado na central (drones, robôs ou scripts). tipo: 'veiculo_danificado' | 'velocidade' | 'restricao' | 'manual' … */
  function abrirChamado(tipo, x, z, info) {
    const ja = CENTRAL.chamados.find((c) => !c.fechado && c.tipo === tipo && Math.hypot(c.x - x, c.z - z) < 12); if (ja) { ja.t = agora(); return ja; }
    const c = { id: CENTRAL.prox++, tipo, x, z, info: info || {}, t: agora(), aberto: agora(), robo: null, fechado: false };
    CENTRAL.chamados.push(c); if (CENTRAL.chamados.length > 40) CENTRAL.chamados.shift();
    registrarLog('📟 Chamado #' + c.id + ' — ' + ROT_CHAMADO[tipo] + (info && info.placa ? ' (' + info.placa + ')' : '') + ' em ' + x.toFixed(0) + ', ' + z.toFixed(0));
    return c;
  }
  const ROT_CHAMADO = { veiculo_danificado: 'veículo danificado/incêndio', velocidade: 'veículo acima da velocidade', restricao: 'placa com restrição', manual: 'chamado manual', pessoa: 'pessoa precisando de ajuda' };
  /** Despacho: cada chamado aberto vai para o robô livre (rotina "ocorrências" ligada) mais perto. */
  function despachar() {
    CENTRAL.chamados.forEach((c) => {
      if (c.fechado) return; if (agora() - c.t > 240) { c.fechado = true; return; }
      if (c.robo && ENT.has(c.robo)) return; c.robo = null;
      let melhor = null, bd = Infinity;
      ENT.forEach((e) => { if (e.tipo !== 'robo' || !e.cfg().ativo || !e.cfg().rotinas.ocorrencias || e.chamado || e.bateria < 20) return; const d = Math.hypot(e.x - c.x, e.z - c.z); if (d < bd) { bd = d; melhor = e; } });
      if (melhor) { c.robo = melhor.obj.id; melhor.chamado = c; melhor.pernas = null; registrarLog('🤖 ' + melhor.nome() + ' despachado para o chamado #' + c.id + ' (' + bd.toFixed(0) + ' m)'); }
    });
  }

  /* placa (Mercosul) — a do objeto ou uma fixa pelo id */
  function placaDe(o) {
    const v = o && (o.placa || (o.veiculo && o.veiculo.placa)); if (v) return String(v);
    const h = hashId(o && o.id), L = 'ABCDEFGHJKLMNPRSTUVWXYZ'; return L[h % 23] + L[(h >> 3) % 23] + L[(h >> 6) % 23] + ((h >> 9) % 10) + L[(h >> 11) % 23] + ((h >> 14) % 10) + ((h >> 16) % 10);
  }
  const restrita = (o) => !!((o.veiculo && o.veiculo.restricao) || hashId(o.id + 'r') % 100 < 6);

  /* linha de visada contra as paredes do mapa (segmentos 2D) — barato e suficiente para "ver através" de portas abertas */
  function visada(m, x0, z0, x1, z1) {
    const ws = (m && m.walls) || []; const minX = Math.min(x0, x1) - 0.5, maxX = Math.max(x0, x1) + 0.5, minZ = Math.min(z0, z1) - 0.5, maxZ = Math.max(z0, z1) + 0.5;
    for (let i = 0; i < ws.length; i++) {
      const w = ws[i]; if ((w.x1 < minX && w.x2 < minX) || (w.x1 > maxX && w.x2 > maxX) || (w.y1 < minZ && w.y2 < minZ) || (w.y1 > maxZ && w.y2 > maxZ)) continue;
      if (segCruza(x0, z0, x1, z1, w.x1, w.y1, w.x2, w.y2)) return false;
    }
    return true;
  }
  function segCruza(ax, ay, bx, by, cx2, cy, dx, dy) { const d = (bx - ax) * (dy - cy) - (by - ay) * (dx - cx2); if (Math.abs(d) < 1e-9) return false; const u = ((cx2 - ax) * (dy - cy) - (cy - ay) * (dx - cx2)) / d, v = ((cx2 - ax) * (by - ay) - (cy - ay) * (bx - ax)) / d; return u > 0.02 && u < 0.98 && v >= 0 && v <= 1; }

  function alturaChao(x, z, yAtual) {
    const M = window.Mapping, m = mapa(); if (!M || !M.alturaDoPiso || !m) return 0;
    try { const y = M.alturaDoPiso(m, x, z, { limite: (yAtual || 0) + 0.5, ignorarTipos: ['robo-policial', 'drone-patrulha'] }); return Number.isFinite(y) ? y : 0; } catch (e) { return 0; }
  }
  /* a câmera é "você" — menos quando se está vendo PELO robô (aí ela está nos olhos dele) */
  const jogador = () => { const v = V3(); if (POV.e) return null; return v && v._camera ? { x: v._camera.x, z: v._camera.z, y: v._camera.y } : null; };
  function falarBalao(e, txt) {
    const PR = window.PredioRuntime, eng = e.eng;
    if (PR && PR.balaoTexto && eng) { try { PR.balaoTexto(eng, { id: 'rp-' + e.obj.id, x: e.x, y: e.z, elevacao: e.y + (e.tipo === 'drone' ? 0.6 : 0.3) }, (e.tipo === 'drone' ? '🛸 ' : '🤖 ') + e.nome() + ': ' + txt); } catch (er) { /* ignora */ } }
    if (e.cfg().voz && window.speechSynthesis && e.distCam < 25) { try { const u = new SpeechSynthesisUtterance(txt); u.lang = 'pt-BR'; u.rate = 1.05; u.pitch = e.tipo === 'drone' ? 0.8 : 0.9; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (er) { /* ignora */ } }
    e.ultimaFala = txt; e.tFala = agora();
  }

  /* ═══════════════════════════════════════════ configuração gravada no objeto ═══════════════════════════════════════════ */
  const ROTINAS_ROBO = [
    ['patrulha', '🚶 Patrulha', 'Ronda pelas calçadas (ou pelos pontos de ronda) dentro do raio da base.'],
    ['transito', '🚦 Agente de trânsito', 'Vai ao cruzamento com semáforo mais próximo e faz os gestos de pare/siga junto com as fases.'],
    ['lpr', '📷 Leitura de placas', 'Lê as placas dos carros no campo de visão; placa com restrição → abordagem.'],
    ['atendimento', '🙋 Atendimento ao cidadão', 'Quando você chega perto: vira, acena e conversa.'],
    ['ocorrencias', '📟 Ocorrências da central', 'Atende os chamados abertos pelos drones, por outros robôs ou por script.'],
    ['portas', '🚪 Abrir portas', 'Abre a porta fechada no caminho e fecha depois de passar.'],
    ['recarga', '🔋 Recarga automática', 'Com a bateria abaixo de 20 % volta à base para recarregar.'],
  ];
  const ROTINAS_DRONE = [
    ['sobrevoo', '🛸 Sobrevoo da cidade', 'Circuito sobre toda a área com objetos do mapa e os arredores (margem configurável).'],
    ['vigilancia', '🔎 Vigilância', 'Procura veículos danificados ou acima da velocidade; avisa no alto-falante e abre chamado na central.'],
    ['seguir', '🎯 Seguir ocorrência', 'Acompanha o alvo do chamado até um robô chegar ao local.'],
    ['holofote', '🔦 Holofote noturno', 'Acende o facho sobre o chão à noite.'],
    ['recarga', '🔋 Recarga automática', 'Volta ao ponto de decolagem com a bateria abaixo de 20 %.'],
  ];
  const PAD_ROBO = () => ({ ativo: true, raio: 60, velocidade: 1.4, voz: false, rotinas: { patrulha: true, transito: false, lpr: true, atendimento: true, ocorrencias: true, portas: true, recarga: true }, pontos: [] });
  const PAD_DRONE = () => ({ ativo: true, altitude: null, margem: 80, velocidade: null, voz: false, rotinas: { sobrevoo: true, vigilancia: true, seguir: true, holofote: true, recarga: true } });
  function cfgRobo(o) { const c = Object.assign(PAD_ROBO(), (o && o.robo) || {}); c.rotinas = Object.assign(PAD_ROBO().rotinas, ((o && o.robo) || {}).rotinas || {}); return c; }
  function cfgDrone(o) { const c = Object.assign(PAD_DRONE(), (o && o.drone) || {}); c.rotinas = Object.assign(PAD_DRONE().rotinas, ((o && o.drone) || {}).rotinas || {}); return c; }

  /* ═══════════════════════════════════════════ entidade: ROBÔ POLICIAL ═══════════════════════════════════════════ */
  class RoboPolicial {
    constructor(obj, eng) {
      this.tipo = 'robo'; this.obj = obj; this.eng = eng; this.x = +obj.x || 0; this.z = +obj.y || 0; this.y = (+obj.piso || 0) * alturaPiso() + (+obj.elevacao || 0); this.ang = +obj.angulo || 0; this.v = 0;
      this.base = { x: this.x, z: this.z }; this.estado = 'vigia'; this.pernas = null; this.k = 0; this.d = 0; this.desvio = 0; this.tDesvio = 0;
      this.bateria = 100; this.fase = 0; this.t = 0; this.tPerc = Math.random() * 0.35; this.tChao = 0; this.lidas = new Map(); this.vistos = []; this.chamado = null; this.abordagem = null;
      this.tConversa = -999; this.anim = 'parado'; this.animT = 0; this.gesto = null; this.script = null; this.portaAberta = null; this.posto = null; this.tQuadro = 0; this.distCam = 0; this.frame = 0;
      this.manual = {};   /* ossos posados por script: nome → [rx, ry, rz] */
    }
    cfg() { return cfgRobo(this.obj); }
    nome() { return this.obj.nome || 'Robô ' + String(this.obj.id).slice(-3); }
    ligar(g, rig, lz) { this.g = g; this.rig = rig; this.lz = lz; }
    rotaAte(x, z) { const S = window.ODServicos, Gc = S && S.grafoCalcadas ? S.grafoCalcadas() : null; this.pernas = Gc ? S.rota(Gc, this.x, this.z, x, z) : [{ pts: [{ x: this.x, z: this.z }, { x, z }] }]; this.k = 0; this.d = 0; this.destino = { x, z }; }
    novoDestinoPatrulha() {
      const c = this.cfg(), S = window.ODServicos, Gc = S && S.grafoCalcadas ? S.grafoCalcadas() : null, B = this.base, R = cl(num(c.raio, 60), 5, 2000);
      if (Array.isArray(c.pontos) && c.pontos.length) { this.iPonto = ((this.iPonto == null ? -1 : this.iPonto) + 1) % c.pontos.length; const p = c.pontos[this.iPonto]; this.rotaAte(+p[0], +p[1]); return; }
      if (Gc && Gc.nos.length) { const cand = Gc.nos.filter((n) => Math.hypot(n.x - B.x, n.z - B.z) <= R); if (cand.length) { const n = cand[Math.floor(Math.random() * cand.length)]; this.rotaAte(n.x, n.z); return; } }
      const a = Math.random() * TAU, r = R * (0.3 + Math.random() * 0.6); this.rotaAte(B.x + Math.cos(a) * r, B.z + Math.sin(a) * r);
    }
    /** Posto de trânsito: esquina do cruzamento com semáforo mais perto da base (na calçada, virado para o centro). */
    postoTransito() {
      const Gr = window.ODTransito && ODTransito.grafo && ODTransito.grafo(); if (!Gr || !Gr.cruz) return null;
      let melhor = null, bd = Infinity; Gr.cruz.forEach((C) => { if (!C.sem) return; const d = Math.hypot(C.c.x - this.base.x, C.c.z - this.base.z); if (d < bd) { bd = d; melhor = C; } });
      if (!melhor || bd > Math.max(80, this.cfg().raio * 2)) return null;
      const C = melhor, ox = C.W / 2 + 0.9, oz = C.D / 2 + 0.9, lx = ox, lz = oz;
      const x = C.c.x + C.ex.x * lx + C.ez.x * lz, z = C.c.z + C.ex.z * lx + C.ez.z * lz;
      return { C, x, z, ang: Math.atan2(C.c.z - z, C.c.x - x) };
    }
    perceber() {
      const m = mapa(); if (!m) return; const hx = Math.cos(this.ang), hz = Math.sin(this.ang), vis = [], c = this.cfg(), alcance = 18, cosMax = Math.cos(55 * Math.PI / 180);
      const ver = (x, z, r) => { const dx = x - this.x, dz = z - this.z, d = Math.hypot(dx, dz); if (d > alcance + (r || 0) || d < 0.05) return -1; if ((dx * hx + dz * hz) / d < cosMax) return -1; return d; };
      const carros = window.Desempenho && Desempenho.porTipo ? Desempenho.porTipo(m, 'carro').concat(Desempenho.porTipo(m, 'onibus')) : (m.objects || []).filter((o) => o.tipo === 'carro' || o.tipo === 'onibus');
      let testes = 0;
      carros.forEach((o) => {
        const d = ver(+o.x, +o.y, 2.5); if (d < 0 || testes > 6) return; testes++; if (!visada(m, this.x, this.z, +o.x, +o.y)) return;
        const pl = placaDe(o), info = { tipo: 'veiculo', o, d, placa: pl }; vis.push(info);
        /* velocidade (posição anterior guardada por id) */
        const ant = this._velMem && this._velMem.get(o.id), tt = agora(); if (ant) { const vv = Math.hypot(+o.x - ant.x, +o.y - ant.z) / Math.max(0.05, tt - ant.t); info.vel = vv; if (vv > 13.9 && !this.lidas.get('v' + o.id)) { this.lidas.set('v' + o.id, tt); registrarLog('⚠️ ' + this.nome() + ': ' + pl + ' a ' + (vv * 3.6).toFixed(0) + ' km/h'); if (c.rotinas.lpr) abrirChamado('velocidade', +o.x, +o.y, { placa: pl }); } }
        (this._velMem = this._velMem || new Map()).set(o.id, { x: +o.x, z: +o.y, t: tt });
        const vd = o.veiculo || {}; if ((+vd.dano > 60 || vd.fogoDesde) && !this.lidas.get('d' + o.id)) { this.lidas.set('d' + o.id, tt); abrirChamado('veiculo_danificado', +o.x, +o.y, { placa: pl }); }
        if (c.rotinas.lpr && d < 14) {
          const ult = this.lidas.get(pl); if (!ult || tt - ult > 120) {
            this.lidas.set(pl, tt); info.lida = true; this.leituras = (this.leituras || 0) + 1;
            if (restrita(o) && this.estado !== 'abordagem' && !this.chamado) { this.abordagem = { o, placa: pl, t: 0 }; registrarLog('🚨 ' + this.nome() + ': placa ' + pl + ' com restrição — abordagem'); }
          }
        }
      });
      const P = window.ODTransito && ODTransito.pedestres; if (P) P.forEach((pp) => { const o = pp.o; const d = ver(+o.x, +o.y, 0.3); if (d >= 0 && vis.length < 10) vis.push({ tipo: 'pessoa', o, d }); });
      const j = jogador(); if (j) { const d = ver(j.x, j.z, 0.3); if (d >= 0 && visada(m, this.x, this.z, j.x, j.z)) vis.push({ tipo: 'voce', d, x: j.x, z: j.z }); }
      ENT.forEach((e) => { if (e === this || e.tipo !== 'robo') return; const d = ver(e.x, e.z, 0.3); if (d >= 0) vis.push({ tipo: 'robo', e, d }); });
      this.vistos = vis;
      if (c.rotinas.portas) this.verPortas(m);
    }
    verPortas(m) {
      const M = window.Mapping, hx = Math.cos(this.ang), hz = Math.sin(this.ang);
      if (this.portaAberta && agora() - this.portaAberta.t > 5) { const d = this.portaAberta.ref; if (!d.molaAerea) portaSdk(d, 0); this.portaAberta = null; }
      if (this.v < 0.2 || this.portaAberta) return;
      (m.portas || []).some((d) => {
        let p; try { p = M && M.resolveDoorWindowPos ? M.resolveDoorWindowPos(m, d) : { x: d.x, y: d.y }; } catch (e) { return false; }
        if (!p) return false; const dx = p.x - this.x, dz = p.y - this.z, fr = dx * hx + dz * hz; if (fr < 0 || fr > 2.2 || Math.abs(-dx * hz + dz * hx) > 1) return false;
        const ang = d.anguloAbertura != null ? +d.anguloAbertura : (d.aberta ? 90 : 0); if (ang > 30) return false;
        portaSdk(d, 90); this.portaAberta = { ref: d, t: agora() }; registrarLog('🚪 ' + this.nome() + ' abriu a porta "' + (d.nome || d.id) + '"'); return true;
      });
    }
    /** Um passo da IA. leve = hibernando (só a posição anda). */
    passo(dt, leve) {
      const c = this.cfg(), R = c.rotinas; let vAlvo = 0, anim = 'parado', p = {}, olharPara = null;
      this.t += dt; this.animT += dt;
      if (!leve) { this.tPerc -= dt; if (this.tPerc <= 0) { this.tPerc = 0.35; this.perceber(); } }
      const j = jogador();
      /* ── prioridades ── */
      if (!c.ativo) { this.estado = 'desligado'; anim = 'recarga'; }
      else if (this.script) {
        this.estado = 'script';
        if (this.script.tipo === 'ir') { if (!this.pernas || this.k >= this.pernas.length) { if (Math.hypot(this.x - this.script.x, this.z - this.script.z) < 0.6 || this.script.chegou) { this.script = null; } else { this.rotaAte(this.script.x, this.script.z); this.script.chegou = true; } } vAlvo = num(c.velocidade, 1.4); anim = 'andar'; }
        else if (this.script.tipo === 'gesto') { anim = this.script.nome; if (this.t - this.script.t0 > (this.script.dur || 3)) this.script = null; }
      }
      else if (R.recarga && (this.estado === 'indo_recarga' || this.estado === 'recarga' || this.bateria < 20)) {
        if (this.estado !== 'indo_recarga' && this.estado !== 'recarga') { this.estado = 'indo_recarga'; this.rotaAte(this.base.x, this.base.z); registrarLog('🔋 ' + this.nome() + ' volta à base para recarregar (' + Math.round(this.bateria) + ' %)'); }
        if (this.estado === 'indo_recarga') { vAlvo = num(c.velocidade, 1.4); anim = 'andar'; if (!this.pernas || this.k >= this.pernas.length) this.estado = 'recarga'; }
        if (this.estado === 'recarga') { anim = 'recarga'; this.bateria = Math.min(100, this.bateria + 3 * dt); if (this.bateria >= 99) { this.estado = 'vigia'; this.pernas = null; } }
      }
      else if (this.chamado && R.ocorrencias) {
        const ch = this.chamado, d = Math.hypot(ch.x - this.x, ch.z - this.z);
        if (ch.fechado) { this.chamado = null; }
        else if (d > 3) { if (this.estado !== 'ocorrencia') { this.estado = 'ocorrencia'; this.rotaAte(ch.x, ch.z); if (!leve) falarBalao(this, 'A caminho do chamado ' + ch.id + '.'); } else if (!this.pernas || this.k >= this.pernas.length) this.pernas = [{ pts: [{ x: this.x, z: this.z }, { x: ch.x, z: ch.z }] }]; vAlvo = 2.6; anim = 'andar'; }
        else { if (this.estado !== 'investigando') { this.estado = 'investigando'; this.tInv = 0; if (!leve) falarBalao(this, 'No local. Verificando a ocorrência.'); } anim = 'investigar'; this.tInv += dt; olharPara = { x: ch.x, z: ch.z };
          if (this.tInv > 8) { ch.fechado = true; ch.robo = null; registrarLog('✅ Chamado #' + ch.id + ' atendido por ' + this.nome()); this.atendidos = (this.atendidos || 0) + 1; this.chamado = null; this.estado = 'vigia'; this.pernas = null; } }
      }
      else if (this.abordagem) {
        const A = this.abordagem, o = A.o, dx = +o.x - this.x, dz = +o.y - this.z, d = Math.hypot(dx, dz); A.t += dt; this.estado = 'abordagem';
        if (d > 3.2 && A.t < 20) { vAlvo = 3.0; anim = 'andar'; this.pernas = [{ pts: [{ x: this.x, z: this.z }, { x: +o.x - dx / d * 3, z: +o.y - dz / d * 3 }] }]; this.k = 0; this.d = 0; }
        else { anim = 'apontar'; olharPara = { x: +o.x, z: +o.y }; if (!A.falou && !leve) { A.falou = true; falarBalao(this, 'Veículo ' + A.placa + ', polícia. Permaneça parado.'); } A.t2 = (A.t2 || 0) + dt; if (A.t2 > 7) { this.abordagem = null; this.estado = 'vigia'; this.pernas = null; abrirChamado('restricao', +o.x, +o.y, { placa: A.placa }).fechado = true; } }
      }
      else if (R.atendimento && j && Math.hypot(j.x - this.x, j.z - this.z) < 3.2 && (this.estado === 'conversa' || agora() - this.tConversa > 30)) {
        if (this.estado !== 'conversa') { this.estado = 'conversa'; this.tConvIni = this.t; this.tConversa = agora(); if (!leve) falarBalao(this, FRASES[hashId(this.obj.id + Math.floor(agora() / 60)) % FRASES.length]); }
        olharPara = { x: j.x, z: j.z }; anim = this.t - this.tConvIni < 1.8 ? 'acenar' : 'falar'; if (this.t - this.tConvIni > 6) { this.estado = 'vigia'; }
      }
      else if (R.transito && (this.posto || (this.t > (this._tPosto || 0) && ((this._tPosto = this.t + 5), (this.posto = this.postoTransito()))))) {
        const Pp = this.posto, d = Math.hypot(Pp.x - this.x, Pp.z - this.z);
        if (d > 0.5) { if (this.estado !== 'indo_posto') { this.estado = 'indo_posto'; this.rotaAte(Pp.x, Pp.z); } vAlvo = num(c.velocidade, 1.4); anim = 'andar'; if (!this.pernas || this.k >= this.pernas.length) { this.pernas = [{ pts: [{ x: this.x, z: this.z }, { x: Pp.x, z: Pp.z }] }]; this.k = 0; this.d = 0; } }
        else {
          this.estado = 'transito'; const ex = window.ODTransito.estadoEixo(Pp.C, 'x'), ez = window.ODTransito.estadoEixo(Pp.C, 'z');
          /* fica virado para o eixo que está parado (palma para os carros) e indica com o outro braço o eixo que segue */
          const eixoPare = ex === 'vermelho' ? 'x' : 'z', u = eixoPare === 'x' ? Pp.C.ex : Pp.C.ez, s = ((Pp.C.c.x - this.x) * u.x + (Pp.C.c.z - this.z) * u.z) >= 0 ? 1 : -1;
          this.angAlvo = Math.atan2(u.z * s, u.x * s); anim = (ex === 'amarelo' || ez === 'amarelo') ? 'aguarde' : (Math.floor(this.t / 4) % 2 ? 'pare' : 'siga');
          if (!this.apito || this.t - this.apito > 12) { this.apito = this.t; if (!leve && this.distCam < 40) apito(); }
        }
      }
      else if (R.patrulha) {
        if (this.estado !== 'patrulha' || !this.pernas || this.k >= this.pernas.length) { if (this.estado === 'patrulha' && this.pernas && this.k >= this.pernas.length && (this.tPausa = (this.tPausa || 0) + dt) < 3) { anim = 'varrer'; } else { this.tPausa = 0; this.estado = 'patrulha'; this.novoDestinoPatrulha(); } }
        if (anim !== 'varrer') { vAlvo = num(c.velocidade, 1.4); anim = 'andar'; }
      }
      else { this.estado = 'vigia'; anim = 'varrer'; }
      /* ── desvio de obstáculos móveis ── */
      if (vAlvo > 0 && !leve) {
        const hx = Math.cos(this.ang), hz = Math.sin(this.ang); let bloqueio = null;
        obstaculos(this).forEach((ob) => { const dx = ob.x - this.x, dz = ob.z - this.z, fr = dx * hx + dz * hz, la = -dx * hz + dz * hx; if (fr > 0 && fr < 1.6 + ob.r && Math.abs(la) < 0.5 + ob.r) { if (!bloqueio || fr < bloqueio.fr) bloqueio = { fr, la, ob }; } });
        if (bloqueio) { if (bloqueio.ob.tipo === 'veiculo' || Math.abs(bloqueio.la) > 0.2) { this.desvio = cl(this.desvio - Math.sign(bloqueio.la || 1) * 1.8 * dt, -1.1, 1.1); this.tDesvio = 1.2; } else vAlvo = Math.min(vAlvo, 0.2); }
      }
      if (this.tDesvio > 0) this.tDesvio -= dt; else this.desvio *= Math.max(0, 1 - dt * 1.5);
      /* ── andar pela rota ── */
      this.v += cl(vAlvo - this.v, -4 * dt, 2.5 * dt);
      if (this.pernas && this.k < this.pernas.length && this.v > 0.02) {
        const pr = this.pernas[this.k], A = pr.pts[0], B = pr.pts[1], L = Math.hypot(B.x - A.x, B.z - A.z);
        if (pr.travessia && this.d === 0 && window.ODTransito && ODTransito.estadoEixo(pr.travessia.C, pr.travessia.eixoCarros) !== 'vermelho') { this.v = 0; anim = 'varrer'; }
        else {
          this.d += this.v * dt; const f = Math.min(1, this.d / Math.max(L, 1e-3)), ux = (B.x - A.x) / (L || 1), uz = (B.z - A.z) / (L || 1);
          this.x = A.x + (B.x - A.x) * f - uz * this.desvio; this.z = A.z + (B.z - A.z) * f + ux * this.desvio;
          if (L > 0.05) this.angAlvo = Math.atan2(uz, ux);
          this.bateria = Math.max(0, this.bateria - (this.v > 2 ? 0.1 : 0.04) * dt);
          if (f >= 1) { this.k++; this.d = 0; }
        }
      }
      if (olharPara) this.angAlvo = Math.atan2(olharPara.z - this.z, olharPara.x - this.x);
      if (this.angAlvo != null) this.ang += wrapA(this.angAlvo - this.ang) * Math.min(1, dt * 6);
      this.bateria = Math.max(0, this.bateria - 0.004 * dt);
      if (this.v < 0.05 && anim === 'andar') anim = 'parado';
      this.anim = anim; this.p = p; this.p.v = this.v;
    }
    /** Pose dos ossos + posição da malha (só perto da câmera). */
    desenhar(dt, passoAnim) {
      if (!this.g) return;
      this.tChao -= dt; if (this.tChao <= 0) { this.tChao = 0.25; this.y = alturaChao(this.x, this.z, this.y); }
      this.g.position.set(this.x, this.y, this.z); this.g.rotation.y = -this.ang;
      if (!passoAnim || !this.rig) return;
      this.fase += dt * TAU * (this.v / 1.45) * (this.v > 2.3 ? 0.8 : 1);
      const pose = (POSES[this.anim] || POSES.parado)(this.animT, Object.assign({ fase: this.fase, v: this.v }, this.p));
      const yP = pose._y || 0; delete pose._y;
      Object.assign(pose, this.manual);
      this.rig.alvo(pose, this.anim === 'andar' ? 14 : 7, true);
      this.rig.desloc.pelve = [0, yP, 0];
      this.rig.aplicar(dt);
      /* luzes: piscam em abordagem/ocorrência; visor apagado desligado */
      const pisca = this.estado === 'abordagem' || this.estado === 'ocorrencia' || this.estado === 'investigando', f = Math.floor(agora() * 4) % 2;
      this.lz.verm.emissiveIntensity = pisca ? (f ? 3 : 0.2) : 0.25; this.lz.azul.emissiveIntensity = pisca ? (f ? 0.2 : 3) : 0.25;
    }
    olho(destPos, destDir) { const r = this.rig; if (!r) return null; r.posMundo('cabeca', [0.13, 0.1, 0], destPos); r.dirMundo('cabeca', [1, -0.05, 0], destDir); return true; }
  }
  const FRASES = ['Olá, cidadão! Patrulha preventiva em andamento. Precisa de ajuda?', 'Bom dia! Esta área está monitorada. Tenha um bom passeio.', 'Unidade robótica de patrulha. Em caso de emergência, chame o 190.', 'Atenção ao atravessar: use sempre a faixa de pedestres.'];
  function portaSdk(d, ang) {
    try { if (window.ScriptableEntity) new ScriptableEntity(d, { map: mapa() }).set('anguloAbertura', ang); else d.anguloAbertura = ang; } catch (e) { d.anguloAbertura = ang; }
    try { if (window.MetalDoors && MetalDoors.gravarPorta) MetalDoors.gravarPorta(d.id, { anguloAbertura: ang, aberta: ang > 0 }); } catch (e) { /* ignora */ }
  }
  function obstaculos(eu) {
    const out = [], j = jogador(); if (j) out.push({ x: j.x, z: j.z, r: 0.3, tipo: 'jogador' });
    ENT.forEach((e) => { if (e !== eu && e.tipo === 'robo' && Math.abs(e.x - eu.x) < 4 && Math.abs(e.z - eu.z) < 4) out.push({ x: e.x, z: e.z, r: 0.35, tipo: 'robo' }); });
    const P = window.ODTransito && ODTransito.pedestres; if (P) P.forEach((pp) => { const o = pp.o; if (Math.abs(o.x - eu.x) < 4 && Math.abs(o.y - eu.z) < 4) out.push({ x: o.x, z: o.y, r: 0.3, tipo: 'pedestre' }); });
    const m = mapa(); ((m && m.objects) || []).forEach((o) => { if ((o.tipo === 'carro' || o.tipo === 'onibus') && Math.abs(o.x - eu.x) < 6 && Math.abs(o.y - eu.z) < 6) out.push({ x: +o.x, z: +o.y, r: 1.2, tipo: 'veiculo' }); });
    return out;
  }
  let _apitoCtx = null;
  function apito() {
    try { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; _apitoCtx = _apitoCtx || new AC(); const a = _apitoCtx, o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
      o.type = 'square'; o.frequency.setValueAtTime(2800, t); o.frequency.setValueAtTime(3100, t + 0.08); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.04, t + 0.01); g.gain.setValueAtTime(0.04, t + 0.28); g.gain.linearRampToValueAtTime(0, t + 0.32);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.35); } catch (e) { /* ignora */ }
  }

  /* ═══════════════════════════════════════════ entidade: DRONE PATRULHEIRO ═══════════════════════════════════════════ */
  class DronePatrulha {
    constructor(obj, eng) {
      this.tipo = 'drone'; this.obj = obj; this.eng = eng; this.x = +obj.x || 0; this.z = +obj.y || 0; this.y = (+obj.piso || 0) * alturaPiso() + (+obj.elevacao || 0); this.ang = +obj.angulo || 0; this.vx = 0; this.vz = 0; this.vy = 0;
      this.base = { x: this.x, z: this.z }; this.estado = 'pousado'; this.bateria = 100; this.t = 0; this.wp = null; this.iWp = 0; this.tVig = Math.random(); this.vistos = []; this.alvo = null; this.distCam = 0; this.tilt = { p: 0, r: 0 }; this.giro = 0; this.manual = {};
    }
    cfg() { return cfgDrone(this.obj); }
    modelo() { return DRONES[OD.modeloDe(this.obj)] || DRONES.quadricoptero; }
    nome() { return this.obj.nome || 'Drone ' + String(this.obj.id).slice(-3); }
    ligar(g, rig, lz) { this.g = g; this.rig = rig; this.lz = lz; }
    altitude() { const c = this.cfg(); return cl(num(c.altitude, this.modelo().alt), 8, 150); }
    /** Circuito de sobrevoo: retângulo de toda a área com objetos + margem, percorrido em "faixas" (cortador de grama) — cada drone defasado. */
    circuito() {
      const m = mapa(); if (!m) return [[this.base.x, this.base.z]];
      if (this._circ && this._circ.n === (m.objects || []).length && agora() - this._circ.t < 30) return this._circ.pts;
      let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity; (m.objects || []).forEach((o) => { const x = +o.x, z = +o.y; if (!Number.isFinite(x) || !Number.isFinite(z)) return; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; });
      const mg = cl(num(this.cfg().margem, 80), 0, 2000); if (!Number.isFinite(x0)) { x0 = x1 = this.base.x; z0 = z1 = this.base.z; }
      x0 -= mg; x1 += mg; z0 -= mg; z1 += mg;
      const faixa = Math.max(40, this.altitude() * 1.6), pts = [], nF = Math.max(1, Math.ceil((z1 - z0) / faixa));
      for (let i = 0; i <= nF; i++) { const z = z0 + (z1 - z0) * i / nF; if (i % 2) pts.push([x1, z], [x0, z]); else pts.push([x0, z], [x1, z]); }
      this._circ = { pts, n: (m.objects || []).length, t: agora() }; return pts;
    }
    passo(dt, leve) {
      const c = this.cfg(), R = c.rotinas, M = this.modelo(), vmax = num(c.velocidade, M.vel); this.t += dt;
      let alvo = null, altAlvo = this.altitude(), parado = false;
      if (!c.ativo) { this.estado = this.y > 0.3 ? 'pousando' : 'pousado'; alvo = this.base; altAlvo = 0; }
      else if (this.script && this.script.tipo === 'ir') { this.estado = 'script'; alvo = this.script; if (Math.hypot(this.x - alvo.x, this.z - alvo.z) < 2) { this.script = null; } }
      else if (R.recarga && (this.estado === 'voltando' || this.estado === 'recarga' || this.bateria < 20)) {
        if (this.estado !== 'voltando' && this.estado !== 'recarga') { this.estado = 'voltando'; registrarLog('🔋 ' + this.nome() + ' volta para recarregar (' + Math.round(this.bateria) + ' %)'); }
        alvo = this.base; if (Math.hypot(this.x - this.base.x, this.z - this.base.z) < 1.5) { altAlvo = 0; if (this.y < 0.1) { this.estado = 'recarga'; this.bateria = Math.min(100, this.bateria + 4 * dt); if (this.bateria >= 99) this.estado = 'decolando'; } }
      }
      else if (R.seguir && this.alvo && !this.alvo.fechado) {
        this.estado = 'seguindo'; const ch = this.alvo; const o = ch.info && ch.info.obj; alvo = o ? { x: +o.x, z: +o.y } : { x: ch.x, z: ch.z }; altAlvo = Math.min(altAlvo, 25);
        if (Math.hypot(this.x - alvo.x, this.z - alvo.z) < 6) { parado = true; this.giro += dt * 0.35; alvo = { x: alvo.x + Math.cos(this.giro) * 12, z: alvo.z + Math.sin(this.giro) * 12 }; parado = false; }
      }
      else if (R.sobrevoo) {
        this.estado = this.y < altAlvo * 0.6 ? 'decolando' : 'sobrevoo';
        const pts = this.circuito(); if (this.iWp >= pts.length) this.iWp = 0; const w = pts[this.iWp]; alvo = { x: w[0], z: w[1] };
        if (Math.hypot(this.x - alvo.x, this.z - alvo.z) < 6) this.iWp = (this.iWp + 1) % pts.length;
      }
      else { this.estado = this.y > 0.3 ? 'pairando' : 'pousado'; alvo = { x: this.x, z: this.z }; altAlvo = this.y > 0.3 ? Math.max(8, this.y) : 0; }
      if (this.estado === 'decolando' || this.estado === 'pousado') { if (this.y < altAlvo * 0.7 && altAlvo > 1) { alvo = { x: this.x, z: this.z }; this.estado = 'decolando'; } }
      /* vigilância a cada 1 s (cálculo leve: lista de veículos) */
      if (R.vigilancia && !leve && this.y > 5) { this.tVig -= dt; if (this.tVig <= 0) { this.tVig = 1; this.vigiar(); } }
      /* voo: velocidade horizontal para o alvo (freia perto), vertical para a altitude; inclinação pela aceleração */
      const chao = this.chao(); let vxA = 0, vzA = 0;
      if (alvo && !parado) { const dx = alvo.x - this.x, dz = alvo.z - this.z, d = Math.hypot(dx, dz); if (d > 0.3) { const v = Math.min(vmax, Math.sqrt(2 * 3 * d)); vxA = dx / d * v; vzA = dz / d * v; } }
      if (this.y < 3 && altAlvo > 1) { vxA *= 0.2; vzA *= 0.2; }   /* sobe antes de sair andando */
      const ax = cl((vxA - this.vx) * 1.6, -6, 6), az = cl((vzA - this.vz) * 1.6, -6, 6); this.vx += ax * dt; this.vz += az * dt;
      const yAlvo = chao + altAlvo, vyA = cl((yAlvo - this.y) * 0.8, -3, 4); this.vy += cl((vyA - this.vy) * 2, -6, 6) * dt; this.y = Math.max(chao, this.y + this.vy * dt); if (this.y <= chao + 0.001 && this.vy < 0) this.vy = 0;
      this.x += this.vx * dt; this.z += this.vz * dt;
      const vh = Math.hypot(this.vx, this.vz); if (vh > 0.5) this.ang += wrapA(Math.atan2(this.vz, this.vx) - this.ang) * Math.min(1, dt * 2);
      const ca = Math.cos(this.ang), sa = Math.sin(this.ang), fw = ax * ca + az * sa, lat = -ax * sa + az * ca;
      this.tilt.p += (cl(-fw * 0.06, -0.35, 0.35) - this.tilt.p) * Math.min(1, dt * 4); this.tilt.r += (cl(lat * 0.06, -0.35, 0.35) - this.tilt.r) * Math.min(1, dt * 4);
      if (this.y - chao > 0.2) this.bateria = Math.max(0, this.bateria - (100 / (25 * 60)) * dt);   /* ~25 min de voo */
      this.chaoY = chao;
    }
    chao() { this.tChao = (this.tChao || 0) - 1; if (this.tChao <= 0 || this._chao == null) { this.tChao = 20; this._chao = this.y < 3 ? alturaChao(this.x, this.z, this.y) : (window.Mapping && mapa() ? (() => { try { return Mapping.alturaDoPiso(mapa(), this.x, this.z, { limite: this.y - 2 }) || 0; } catch (e) { return 0; } })() : 0); } return this._chao; }
    vigiar() {
      const m = mapa(); if (!m) return; const vis = [], tt = agora(), raio = Math.max(40, this.y * 1.4);
      const carros = window.Desempenho && Desempenho.porTipo ? Desempenho.porTipo(m, 'carro').concat(Desempenho.porTipo(m, 'onibus')) : (m.objects || []).filter((o) => o.tipo === 'carro' || o.tipo === 'onibus');
      const V = V3(), dirigido = V && V._carroControlado;
      carros.forEach((o) => {
        const d = Math.hypot(+o.x - this.x, +o.y - this.z); if (d > raio) return;
        const ant = (this._mem = this._mem || new Map()).get(o.id), info = { tipo: 'veiculo', o, d, placa: placaDe(o) };
        if (ant) { info.vel = Math.hypot(+o.x - ant.x, +o.y - ant.z) / Math.max(0.05, tt - ant.t); }
        this._mem.set(o.id, { x: +o.x, z: +o.y, t: tt }); vis.push(info);
        const vd = o.veiculo || {}, k = 'd' + o.id;
        if ((+vd.dano > 60 || vd.fogoDesde) && !(this._av || (this._av = new Map())).get(k)) { this._av.set(k, tt); const ch = abrirChamado('veiculo_danificado', +o.x, +o.y, { placa: info.placa, obj: o }); this.alvo = this.alvo || ch; falarBalao(this, 'Ocorrência registrada: veículo ' + info.placa + ' danificado. Unidade a caminho.'); }
        const lim = o === dirigido ? 16.7 : 13.9;   /* 60 km/h para quem você dirige (avenida), 50 para os outros */
        if (info.vel > lim && !(this._av || (this._av = new Map())).get('v' + o.id)) { this._av.set('v' + o.id, tt); const ch = abrirChamado('velocidade', +o.x, +o.y, { placa: info.placa, obj: o }); if (!this.alvo || this.alvo.fechado) this.alvo = ch; falarBalao(this, 'Atenção, veículo ' + info.placa + ': reduza a velocidade. Você está sendo monitorado.'); }
      });
      if (this._av) this._av.forEach((t, k) => { if (tt - t > 90) this._av.delete(k); });
      this.vistos = vis;
    }
    desenhar(dt, passoAnim) {
      if (!this.g) return;
      this.g.position.set(this.x, this.y, this.z); this.g.rotation.order = 'YXZ'; this.g.rotation.y = -this.ang;
      const r = this.rig; if (!r) return;
      const voando = this.y - (this.chaoY || 0) > 0.15 || this.cfg().ativo;
      const rot = this.modelo().rotores, w = voando ? 70 : 0;
      for (let i = 0; i < rot; i++) { const b = r.osso('rotor' + i); if (b) b.rotation.y += (i % 2 ? 1 : -1) * w * Math.min(dt, 0.05); }
      if (this.modelo().asa) { const b = r.osso('propulsor'); if (b) b.rotation.x += (this.estado === 'sobrevoo' ? 90 : 0) * Math.min(dt, 0.05); }
      if (!passoAnim) return;
      const corpo = r.osso('corpo'); if (corpo) { corpo.rotation.z = this.tilt.p; corpo.rotation.x = this.tilt.r; }
      /* gimbal aponta para o alvo (ou 35° para baixo à frente) */
      const gy = r.osso('gimbalY'), gp = r.osso('gimbalP'); let yawG = 0, pitG = -0.6;
      const al = this.alvo && !this.alvo.fechado ? this.alvo : (this.vistos[0] ? { x: +this.vistos[0].o.x, z: +this.vistos[0].o.y } : null);
      if (al) { const dx = al.x - this.x, dz = al.z - this.z, a = Math.atan2(dz, dx) - this.ang; yawG = -wrapA(a); pitG = -Math.atan2(this.y - (this.chaoY || 0), Math.hypot(dx, dz)); }
      if (this.manual.gimbal) { yawG = this.manual.gimbal[1] || 0; pitG = this.manual.gimbal[2] || 0; }
      if (gy) gy.rotation.y += (yawG - gy.rotation.y) * Math.min(1, dt * 3); if (gp) gp.rotation.z += (pitG - gp.rotation.z) * Math.min(1, dt * 3);
      ['E', 'D'].forEach((L) => { const b = r.osso('perna' + L); if (b) b.rotation.x += ((this.y - (this.chaoY || 0) > 1.2 ? (L === 'E' ? -1.1 : 1.1) : 0) - b.rotation.x) * Math.min(1, dt * 3); });
      const f = Math.floor(agora() * 2.5) % 2; this.lz.verm.emissiveIntensity = voando ? (f ? 2.5 : 0.2) : 0.2; this.lz.azul.emissiveIntensity = voando ? (f ? 0.2 : 2.5) : 0.2;
      /* facho do holofote à noite */
      const noite = horaNoite(); if (this.facho) this.facho.visible = !!(this.cfg().rotinas.holofote && noite && this.y > 3);
    }
    olho(destPos, destDir) { const r = this.rig; if (!r) return null; if (this.cam === 'perseguicao') { const T = this.eng.THREE; destPos.set(this.x - Math.cos(this.ang) * 7, this.y + 2.6, this.z - Math.sin(this.ang) * 7); destDir.set(this.x - destPos.x, this.y - destPos.y, this.z - destPos.z).normalize(); return !!T; } r.posMundo('gimbalP', [0.09, 0, 0], destPos); r.dirMundo('gimbalP', [1, 0, 0], destDir); return true; }
  }
  function horaNoite() { try { const T = window.TimeManager; const h = T && T.horaDecimal ? T.horaDecimal() : new Date().getHours() + new Date().getMinutes() / 60; return h < 6 || h > 18.3; } catch (e) { return false; } }

  /* ═══════════════════════════════════════════ build / depois (ObjDet) ═══════════════════════════════════════════ */
  function buildRoboProxy(P, c) { if (c.wf || !window.RigOssos) { const K = c.K; P.caixa(0.36, 1.0, 0.4, 0, 0.5, 0, K.metal(0xd1d5db)); P.esfera(0.13, 0, 1.72, 0, K.metal(0xd1d5db)); P.caixa(0.3, 0.6, 0.5, 0, 1.3, 0, K.metal(0xcbd5e1)); } }
  function depoisRobo(variante) {
    return (g, c) => {
      if (c.wf || !window.RigOssos) return;
      const T = c.T, M = materiais(c.engine), Lz = luzesProprias(T), rig = montarHumanoide(T, M, Lz, variante);
      const raiz = rig.finalizar({}); if (variante.escala && variante.escala !== 1) raiz.scale.setScalar(variante.escala);
      g.add(raiz); rig.alvo(POSES.parado(0, {}), 10); rig.aplicar(1);
      g.userData.semAssar = true; g.userData.roboOssos = rig;
      if (c.engine._estudio3d) return;   /* estúdio (galeria, ícones): só a malha, sem IA */
      let e = ENT.get(c.obj.id); if (!e || e.eng !== c.engine) { e = new RoboPolicial(c.obj, c.engine); ENT.set(c.obj.id, e); } else e.obj = c.obj;
      e.ligar(g, rig, Lz); e.escala = variante.escala || 1; g.position.set(e.x, g.position.y, e.z); g.rotation.y = -e.ang;
    };
  }
  function buildDroneProxy(P, c) { if (c.wf || !window.RigOssos) { const K = c.K, D = DRONES[OD.modeloDe(c.obj)] || DRONES.quadricoptero; P.caixa(0.36, 0.13, 0.26, 0, D.h * 0.6, 0, K.plastico(0x1f2937)); for (let i = 0; i < D.rotores; i++) { const a = TAU * (i + 0.5) / D.rotores; P.cil(D.helice, D.helice, 0.01, Math.cos(a) * (D.braco || 0.5), D.h * 0.6 + 0.08, Math.sin(a) * (D.braco || 0.5), K.plastico(0x111111)); } } }
  function depoisDrone(g, c) {
    if (c.wf || !window.RigOssos) return;
    const T = c.T, M = materiais(c.engine), Lz = luzesProprias(T), D = DRONES[OD.modeloDe(c.obj)] || DRONES.quadricoptero, { rig } = montarDrone(T, M, Lz, D);
    const raiz = rig.finalizar({ folga: 1.2 }); g.add(raiz); rig.aplicar(1);
    /* facho do holofote: cone translúcido no osso do holofote (sem luz real — custo zero de sombras/iluminação) */
    const hol = rig.osso('holofote'), facho = new T.Mesh(new T.ConeGeometry(6, 40, 20, 1, true), M.facho); facho.position.y = -20.05; facho.visible = false; facho.userData.semPick = true; facho.userData.semAssar = true; facho.renderOrder = 5; if (hol) hol.add(facho);
    g.userData.semAssar = true; g.userData.roboOssos = rig;
    if (c.engine._estudio3d) return;
    let e = ENT.get(c.obj.id); if (!e || e.eng !== c.engine) { e = new DronePatrulha(c.obj, c.engine); ENT.set(c.obj.id, e); } else e.obj = c.obj;
    e.ligar(g, rig, Lz); e.facho = facho; g.position.set(e.x, e.y, e.z);
  }

  /* ═══════════════════════════════════════════ laço por quadro ═══════════════════════════════════════════ */
  let _tDesp = 0, _tIds = 0, _ids = null;
  function quadro(dt, view, eng) {
    if (!ENT.size || !eng) return; dt = Math.min(dt || 0.016, 0.1);
    const cam = eng.camera3, cp = cam ? cam.position : null, m = mapa();
    _tDesp -= dt; if (_tDesp <= 0) { _tDesp = 0.5; despachar(); }
    _tIds -= dt; if (_tIds <= 0 || !_ids) { _tIds = 1; _ids = new Map(); const lista = window.Desempenho && Desempenho.porTipo ? Desempenho.porTipo(m, 'robo-policial').concat(Desempenho.porTipo(m, 'drone-patrulha')) : ((m && m.objects) || []).filter((o) => o.tipo === 'robo-policial' || o.tipo === 'drone-patrulha'); lista.forEach((o) => _ids.set(o.id, o)); }
    ENT.forEach((e, id) => {
      if (e.eng !== eng) return;
      /* saiu do mapa? (conferido 1×/s pelo índice por tipo) */
      if (_ids && !_ids.has(id)) { ENT.delete(id); if (POV.e === e) POV.sair(); return; }
      if (_ids) e.obj = _ids.get(id) || e.obj;
      let p = e.g; while (p && p !== eng._group && p.parent) p = p.parent; const naCena = p === eng._group;
      e.distCam = cp ? Math.hypot(e.x - cp.x, e.z - cp.z) : 0;
      const vis = naCena && camadaVisivel(e.obj) && !e.obj.oculto;
      const longe = e.distCam > (e.tipo === 'drone' ? 600 : 200), leve = longe || !vis;
      e.passo(dt, leve);
      if (!naCena) return;
      e.g.visible = !leve || POV.e === e;
      if (leve && POV.e !== e) { e.g.position.set(e.x, e.y, e.z); return; }
      e.frame = (e.frame || 0) + 1; e.acum = (e.acum || 0) + dt;
      const div = POV.e === e ? 1 : e.distCam < 30 ? 1 : e.distCam < 80 ? 2 : 4;
      const passoAnim = e.frame % div === 0;
      e.desenhar(passoAnim ? e.acum : dt, passoAnim); if (passoAnim) e.acum = 0;
      atualizarPick(e, eng);
    });
    if (POV.e) POV.quadro(dt);
  }
  function camadaVisivel(o) { const m = mapa(); const l = o && o.layerId && m && (m.layers || []).find((x) => x.id === o.layerId); return !l || l.visivel !== false; }
  function atualizarPick(e, eng) {
    if (!e.pick || e.pick.ref !== e.obj) e.pick = (eng.pickables || []).find((k) => k.ref === e.obj) || null;
    if (e.pick) { const yc = e.y + (e.tipo === 'drone' ? 0.3 : 0.9 * (e.escala || 1)); e.pick.pos.x = e.x; e.pick.pos.z = e.z; e.pick.pos.y = yc; if (e.pick.center && e.pick.center !== e.pick.pos) { e.pick.center.x = e.x; e.pick.center.z = e.z; e.pick.center.y = yc; } if (e.pick.obb) e.pick.obb.rotY = -e.ang; }
  }

  /* ═══════════════════════════════════════════ VER PELO ROBÔ (POV) ═══════════════════════════════════════════ */
  const POV = {
    e: null, hud: null, _p: null, _d: null, caixas: [], tHud: 0,
    entrar(e) {
      const V = V3(); if (!V || !V._engine || !window.Foco3D) { toast('👁️ Abra o "Ver em 3D" para ver pela câmera do robô.'); return false; }
      const T = V._engine.THREE; this._p = this._p || new T.Vector3(); this._d = this._d || new T.Vector3();
      if (this.e) { this.e = e; this.montarHud(); return true; }
      this.e = e; if (!e.olho(this._p, this._d)) { this.e = null; return false; }
      Foco3D.entrar({ id: 'pov-robo', livre: true, dur: 0.6, pose: this.pose(), aoQuadro: () => {}, teclas: (ev) => this.teclas(ev), aoSair: () => this.limpar() });
      this.montarHud(); registrarLog('👁️ Visão pela câmera de ' + e.nome()); return true;
    },
    pose() { const p = this._p, d = this._d; return { x: p.x, y: p.y, z: p.z, yaw: Math.atan2(-d.x, d.z), pitch: Math.atan2(-d.y, Math.hypot(d.x, d.z)) }; },
    quadro(dt) {
      const e = this.e, V = V3(); if (!e || !V || !V._camera || !Foco3D.ativo || Foco3D.ativo.id !== 'pov-robo') { if (e && !(Foco3D.ativo && Foco3D.ativo.id === 'pov-robo') && !Foco3D._anim) this.limpar(); return; }
      if (Foco3D._anim) return;
      if (!e.olho(this._p, this._d)) return; const p = this.pose(), c = V._camera; c.x = p.x; c.y = p.y; c.z = p.z; c.yaw = p.yaw; c.pitch = p.pitch;
      this.tHud -= dt; if (this.tHud <= 0) { this.tHud = 0.2; this.atualizarHud(); }
    },
    teclas(ev) {
      if (ev.type !== 'keydown') return false;
      if (ev.key === '[' || ev.key === ']') { const L = [...ENT.values()].filter((x) => x.eng === this.e.eng); const i = L.indexOf(this.e); const n = L[(i + (ev.key === ']' ? 1 : -1) + L.length) % L.length]; if (n) { this.e = n; this.montarHud(); } return true; }
      if (ev.key === 'Tab' && this.e.tipo === 'drone') { this.e.cam = this.e.cam === 'perseguicao' ? 'gimbal' : 'perseguicao'; return true; }
      return true;   /* teclas do andar não vão para o personagem enquanto se vê pelo robô */
    },
    sair() { if (Foco3D && Foco3D.ativo && Foco3D.ativo.id === 'pov-robo') Foco3D.sair(); else this.limpar(); },
    limpar() { this.e = null; if (this.hud) { this.hud.remove(); this.hud = null; } this.caixas = []; },
    montarHud() {
      const host = document.body; if (this.hud) this.hud.remove();
      const h = document.createElement('div'); h.className = 'pov-robo-hud'; h.style.cssText = 'position:fixed;left:0;top:0;width:100vw;height:100vh;pointer-events:none;z-index:40;font:12px/1.35 ui-monospace,Consolas,monospace;color:#bff7ff';
      h.innerHTML = '<div style="position:absolute;inset:0;box-shadow:inset 0 0 120px rgba(0,30,40,.55);border:1px solid rgba(103,232,249,.35)"></div>'
        + '<div class="ph-topo" style="position:absolute;left:12px;top:52px;background:rgba(2,14,20,.62);padding:6px 9px;border-radius:6px;border:1px solid rgba(103,232,249,.4);max-width:46vw"></div>'
        + '<div style="position:absolute;right:14px;top:58px;color:#f87171;font-weight:700;letter-spacing:1px">● REC</div>'
        + '<div style="position:absolute;left:50%;top:50%;width:46px;height:46px;margin:-23px 0 0 -23px;border:1px solid rgba(103,232,249,.7);border-radius:50%"></div>'
        + '<div style="position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px 0 0 -3px;background:#67e8f9;border-radius:50%"></div>'
        + '<div class="ph-cx"></div>'
        + '<div style="position:absolute;left:50%;bottom:64px;transform:translateX(-50%);background:rgba(2,14,20,.6);padding:4px 10px;border-radius:6px">Esc volta · [ e ] trocam de robô' + (this.e.tipo === 'drone' ? ' · Tab: câmera do gimbal / perseguição' : '') + '</div>';
      host.appendChild(h); this.hud = h; this.atualizarHud();
    },
    atualizarHud() {
      const e = this.e, h = this.hud; if (!e || !h) return;
      const rot = e.tipo === 'drone' ? ROTINAS_DRONE : ROTINAS_ROBO, cf = e.cfg(), lig = rot.filter((r) => cf.rotinas[r[0]]).map((r) => r[1].split(' ')[0]).join(' ');
      h.querySelector('.ph-topo').innerHTML = '<b>' + esc(e.nome()) + '</b> — ' + esc(ESTADOS[e.estado] || e.estado) + '<br>🔋 ' + Math.round(e.bateria) + ' % · ' + (e.tipo === 'drone' ? '⬆ ' + e.y.toFixed(0) + ' m · ' + (Math.hypot(e.vx, e.vz) * 3.6).toFixed(0) + ' km/h' : (e.v * 3.6).toFixed(1) + ' km/h') + ' · x ' + e.x.toFixed(1) + ' z ' + e.z.toFixed(1)
        + '<br>Rotinas: ' + (cf.ativo ? lig || '—' : 'robô desligado') + (e.chamado ? '<br>📟 Chamado #' + e.chamado.id + ' — ' + esc(ROT_CHAMADO[e.chamado.tipo] || '') : '') + (e.ultimaFala && agora() - e.tFala < 6 ? '<br>💬 ' + esc(e.ultimaFala) : '');
      /* caixas do que o robô vê (projeção na tela) */
      const V = V3(), eng = V && V._engine, cam = eng && eng.camera3, cv = (V && V._container && V._container.querySelector('#v3d-canvas')) || (eng && eng.renderer && eng.renderer.domElement); const cx = h.querySelector('.ph-cx'); if (!cam || !cv) return;
      const r = cv.getBoundingClientRect(), T = eng.THREE, v = new T.Vector3(); let html = '';
      Object.assign(h.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });   /* o HUD cobre exatamente o canvas do 3D */
      cam.updateMatrixWorld(); 
      (e.vistos || []).slice(0, 10).forEach((s) => {
        const x = s.o ? +s.o.x : (s.e ? s.e.x : s.x), z = s.o ? +s.o.y : (s.e ? s.e.z : s.z), alt = s.tipo === 'veiculo' ? 1.6 : 1.8, y0 = s.tipo === 'voce' ? (V._camera.y - 1.6) : (s.e ? s.e.y : 0);
        v.set(x, y0 + alt * 0.55, z).project(cam); if (v.z > 1 || Math.abs(v.x) > 1.1 || Math.abs(v.y) > 1.1) return;
        const px = (v.x + 1) / 2 * r.width, py = (1 - v.y) / 2 * r.height, tam = cl(900 / Math.max(2, s.d), 26, 220) * (s.tipo === 'veiculo' ? 1.6 : 0.7);
        const cor = s.tipo === 'veiculo' ? (s.vel > 13.9 ? '#f87171' : '#facc15') : s.tipo === 'robo' ? '#93c5fd' : '#86efac';
        const rot2 = s.tipo === 'veiculo' ? '🚗 ' + esc(s.placa || '') + (s.vel ? ' · ' + (s.vel * 3.6).toFixed(0) + ' km/h' : '') : s.tipo === 'voce' ? '🧍 você' : s.tipo === 'robo' ? '🤖 ' + esc(s.e.nome()) : '🚶 pedestre';
        html += '<div style="position:absolute;left:' + (px - tam / 2) + 'px;top:' + (py - tam * 0.45) + 'px;width:' + tam + 'px;height:' + (tam * 0.9) + 'px;border:1.5px solid ' + cor + ';border-radius:3px"><span style="position:absolute;left:-1px;top:-17px;background:' + cor + ';color:#0b1220;padding:0 4px;font-size:11px;white-space:nowrap">' + rot2 + ' · ' + s.d.toFixed(0) + ' m</span></div>';
      });
      cx.innerHTML = html;
    },
  };
  const ESTADOS = { vigia: 'em vigia', patrulha: 'patrulhando', transito: 'controlando o trânsito', indo_posto: 'indo ao posto de trânsito', abordagem: 'em abordagem', conversa: 'conversando', ocorrencia: 'indo ao chamado', investigando: 'verificando a ocorrência', indo_recarga: 'indo recarregar', recarga: 'recarregando', desligado: 'desligado', script: 'comandado por script', pousado: 'pousado', decolando: 'decolando', sobrevoo: 'sobrevoando a cidade', seguindo: 'acompanhando a ocorrência', voltando: 'voltando à base', pairando: 'pairando', pousando: 'pousando' };

  /* ═══════════════════════════════════════════ painel do objeto ═══════════════════════════════════════════ */
  function painel(tipo) {
    const ehDrone = tipo === 'drone-patrulha', ROT = ehDrone ? ROTINAS_DRONE : ROTINAS_ROBO;
    return {
      html(obj) {
        const c = ehDrone ? cfgDrone(obj) : cfgRobo(obj), e = ENT.get(obj.id);
        const chk = (id, on, rot, tit) => '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="' + esc(tit || '') + '"><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + ' style="width:auto"><span>' + rot + '</span></label>';
        const campo = (rot, id, v, ex, tit) => '<label class="map-panel-field" title="' + esc(tit || '') + '"><span>' + rot + '</span><input type="number" id="' + id + '" value="' + v + '"' + (ex || '') + '></label>';
        let h = '<div class="map-panel-section"><div class="map-panel-section-title">' + (ehDrone ? '🛸 Drone patrulheiro' : '🤖 Robô policial') + '</div>'
          + chk('rp-ativo', c.ativo !== false, ehDrone ? 'Ativo (desligado: pousa na base)' : 'Ativo (desligado: fica parado, visor apagado)')
          + '<div style="font-size:12px;opacity:.8;margin:4px 0 2px">Rotinas (cada uma liga/desliga):</div>'
          + ROT.map(([k, r, t]) => chk('rp-rot-' + k, !!c.rotinas[k], r, t)).join('');
        if (ehDrone) h += campo('Altitude de cruzeiro (m)', 'rp-alt', num(c.altitude, (DRONES[OD.modeloDe(obj)] || DRONES.quadricoptero).alt), ' min="8" max="150" step="1"') + campo('Margem além da cidade (m)', 'rp-margem', num(c.margem, 80), ' min="0" max="2000" step="10"', 'Os "arredores": quanto o circuito passa além da área com objetos.') + campo('Velocidade de cruzeiro (km/h)', 'rp-vel', Math.round(num(c.velocidade, (DRONES[OD.modeloDe(obj)] || DRONES.quadricoptero).vel) * 3.6), ' min="5" max="150" step="1"');
        else h += campo('Raio de patrulha a partir da base (m)', 'rp-raio', num(c.raio, 60), ' min="5" max="2000" step="5"') + campo('Velocidade de patrulha (km/h)', 'rp-vel', (num(c.velocidade, 1.4) * 3.6).toFixed(1), ' min="1" max="12" step="0.5"', 'Andar normal: 5 km/h. Corrida (abordagem): 10,8 km/h.')
          + '<label class="map-panel-field"><span>Pontos de ronda (x, y por linha; vazio = calçadas/aleatório)</span><textarea id="rp-pontos" rows="3" style="width:100%;font:12px monospace">' + esc((c.pontos || []).map((p) => p[0] + ', ' + p[1]).join('\n')) + '</textarea></label>';
        h += chk('rp-voz', !!c.voz, '🔊 Falar em voz alta (síntese de voz do navegador)')
          + '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px"><button type="button" class="btn sm" id="rp-ver">👁️ Ver pelo ' + (ehDrone ? 'drone' : 'robô') + '</button><button type="button" class="btn secondary sm" id="rp-base">📍 Base = posição atual</button><button type="button" class="btn secondary sm" id="rp-chamado">📟 Chamado aqui</button></div>'
          + '<div id="rp-status" style="font-size:11px;opacity:.85;margin-top:6px">' + (e ? statusTxt(e) : 'Abra o Ver em 3D para o ' + (ehDrone ? 'drone decolar' : 'robô começar as rotinas') + '.') + '</div>'
          + '<div style="font-size:11px;opacity:.7;margin-top:4px">Script: <code>app.data.objects["' + esc(obj.nome || '') + '"].acoes()</code></div></div>';
        return h;
      },
      wire(panel, obj, ctx, salvar) {
        const chave = ehDrone ? 'drone' : 'robo', cf = () => (ehDrone ? cfgDrone(obj) : cfgRobo(obj)), q = (id) => panel.querySelector('#' + id);
        const up = (p) => { const atual = Object.assign({}, obj[chave] || {}); if (p.rotinas) p.rotinas = Object.assign({}, cf().rotinas, p.rotinas); salvar({ [chave]: Object.assign(atual, p) }); };
        q('rp-ativo')?.addEventListener('change', (ev) => up({ ativo: ev.target.checked }));
        ROT.forEach(([k]) => q('rp-rot-' + k)?.addEventListener('change', (ev) => up({ rotinas: { [k]: ev.target.checked } })));
        q('rp-voz')?.addEventListener('change', (ev) => up({ voz: ev.target.checked }));
        q('rp-raio')?.addEventListener('change', (ev) => up({ raio: cl(num(ev.target.value, 60), 5, 2000) }));
        q('rp-alt')?.addEventListener('change', (ev) => up({ altitude: cl(num(ev.target.value, 38), 8, 150) }));
        q('rp-margem')?.addEventListener('change', (ev) => up({ margem: cl(num(ev.target.value, 80), 0, 2000) }));
        q('rp-vel')?.addEventListener('change', (ev) => up({ velocidade: cl(num(ev.target.value, 5) / 3.6, 0.3, 45) }));
        q('rp-pontos')?.addEventListener('change', (ev) => up({ pontos: String(ev.target.value).split('\n').map((l) => l.split(/[;,\s]+/).filter(Boolean).map(Number)).filter((p) => p.length >= 2 && p.every(Number.isFinite)) }));
        q('rp-ver')?.addEventListener('click', () => { const e = ENT.get(obj.id); if (!e) { toast('👁️ Abra o "Ver em 3D" para ver pela câmera.'); return; } POV.entrar(e); });
        q('rp-base')?.addEventListener('click', () => { const e = ENT.get(obj.id); if (e) { e.base = { x: e.x, z: e.z }; toast('📍 Base de ' + e.nome() + ' em ' + e.x.toFixed(1) + ', ' + e.z.toFixed(1)); } });
        q('rp-chamado')?.addEventListener('click', () => { const e = ENT.get(obj.id); const x = e ? e.x : +obj.x, z = e ? e.z : +obj.y; abrirChamado('manual', x + 4, z + 4, {}); toast('📟 Chamado aberto na central.'); });
        const st = q('rp-status'); if (st) { const t = setInterval(() => { if (!st.isConnected) { clearInterval(t); return; } const e = ENT.get(obj.id); if (e) st.innerHTML = statusTxt(e); }, 700); }
      },
    };
  }
  function statusTxt(e) { return '<b>' + esc(ESTADOS[e.estado] || e.estado) + '</b> · 🔋 ' + Math.round(e.bateria) + ' %' + (e.chamado ? ' · 📟 #' + e.chamado.id : '') + (e.leituras ? ' · 📷 ' + e.leituras + ' placas' : '') + (e.atendidos ? ' · ✅ ' + e.atendidos + ' chamados' : '') + '<br><span style="opacity:.8">' + LOG.slice(-3).map((l) => esc(l.txt)).join('<br>') + '</span>'; }

  /* ═══════════════════════════════════════════ 2D ═══════════════════════════════════════════ */
  function draw2DRobo(renderer, ctx, obj, box) {
    const r = Math.min(box.w, box.h) / 2;
    ctx.save(); ctx.fillStyle = '#cbd5e1'; ctx.strokeStyle = '#1e3a8a'; ctx.lineWidth = Math.max(1, r * 0.12);
    ctx.beginPath(); ctx.ellipse(0, 0, r * 0.62, r * 0.95, 0, 0, TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#0f172a'; ctx.beginPath(); ctx.arc(0, 0, r * 0.42, 0, TAU); ctx.fill();
    ctx.fillStyle = '#22d3ee'; ctx.fillRect(r * 0.15, -r * 0.3, r * 0.25, r * 0.6);
    ctx.fillStyle = '#ef4444'; ctx.fillRect(-r * 0.1, r * 0.55, r * 0.2, r * 0.25); ctx.fillStyle = '#3b82f6'; ctx.fillRect(-r * 0.1, -r * 0.8, r * 0.2, r * 0.25);
    ctx.restore();
  }
  function draw2DDrone(renderer, ctx, obj, box) {
    const D = DRONES[OD.modeloDe(obj)] || DRONES.quadricoptero, kx = box.w / D.w, k = Math.min(box.w / D.w, box.h / D.d);
    ctx.save(); ctx.strokeStyle = '#1f2937'; ctx.lineWidth = Math.max(1, k * 0.04); ctx.fillStyle = 'rgba(31,41,55,0.85)';
    if (D.asa) { ctx.fillRect(-0.55 * k, -0.11 * k, 1.1 * k, 0.22 * k); ctx.fillRect(-0.21 * k, -D.w / 2 * k, 0.42 * k, D.w * k); }
    else for (let i = 0; i < D.rotores; i++) { const a = TAU * (i + 0.5) / D.rotores, x = Math.cos(a) * D.braco * k, y = Math.sin(a) * D.braco * k; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(x, y); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, D.helice * k, 0, TAU); ctx.strokeStyle = '#64748b'; ctx.stroke(); ctx.strokeStyle = '#1f2937'; }
    ctx.fillRect(-0.18 * k, -0.13 * k, 0.36 * k, 0.26 * k); ctx.fillStyle = '#ef4444'; ctx.fillRect(0.05 * k, 0.02 * k, 0.05 * k, 0.08 * k); ctx.fillStyle = '#3b82f6'; ctx.fillRect(0.05 * k, -0.1 * k, 0.05 * k, 0.08 * k);
    ctx.restore(); void kx;
  }

  /* ═══════════════════════════════════════════ registro dos tipos ═══════════════════════════════════════════ */
  const VAR = {
    patrulheiro: { escala: 1 }, transito: { escala: 1, colete: true, luvas: true }, tatico: { escala: 1.03, tatico: true }, compacto: { escala: 0.77 },
  };
  const modelosRobo = {
    patrulheiro: { rotulo: 'Robô policial patrulheiro — casca cromada, 1,85 m, 23 ossos', w: 0.6, d: 0.45, h: 1.86, build: buildRoboProxy, depois: depoisRobo(VAR.patrulheiro) },
    transito: { rotulo: 'Robô agente de trânsito — cromado, colete refletivo e luvas brancas, 1,85 m', w: 0.6, d: 0.45, h: 1.86, build: buildRoboProxy, depois: depoisRobo(VAR.transito) },
    tatico: { rotulo: 'Robô policial tático — titânio escuro com ombreiras, 1,91 m', w: 0.65, d: 0.5, h: 1.92, build: buildRoboProxy, depois: depoisRobo(VAR.tatico) },
    compacto: { rotulo: 'Robô policial compacto — 1,42 m (porte do EngineAI PM01)', w: 0.46, d: 0.36, h: 1.43, build: buildRoboProxy, depois: depoisRobo(VAR.compacto) },
  };
  const modelosDrone = {}; Object.keys(DRONES).forEach((k) => { const D = DRONES[k]; modelosDrone[k] = { rotulo: D.rotulo, w: D.w, d: D.d, h: D.h, build: buildDroneProxy, depois: depoisDrone }; });
  const ICONE_ROBO = '<circle cx="12" cy="5" r="2.5"/><path d="M8 9h8v7H8zM9 16v5M15 16v5M8 10l-3 4M16 10l3 4"/><path d="M10 5h4"/>';
  const ICONE_DRONE = '<circle cx="5" cy="6" r="2.5"/><circle cx="19" cy="6" r="2.5"/><circle cx="5" cy="18" r="2.5"/><circle cx="19" cy="18" r="2.5"/><path d="M7 8l3 3M17 8l-3 3M7 16l3-3M17 16l-3-3"/><rect x="9.5" y="10" width="5" height="4" rx="1"/>';
  function reg(tipo, rotulo, icone, def, d2, corP) {
    if (window.InfraTipos && InfraTipos.registrar) InfraTipos.registrar(tipo, { rotulo, categoria: 'robotica', especial: true, perfil: { w: def.modelos[def.padrao].w, d: def.modelos[def.padrao].d, h: def.modelos[def.padrao].h, y0: 0, color: corP }, icone, build: () => {} });
    if (window.ObjCategorias && ObjCategorias.definir) ObjCategorias.definir(tipo, 'robotica');
    OD.registrar(tipo, def);
    if (window.ObjectTypes) { const t = ObjectTypes.get(tipo) || {}; t.matchesDraw2D = (o) => o.tipo === tipo; t.draw2D = d2; }
    if (window.ObjectAssets && ObjectAssets.registerModel && !ObjectAssets.getModel(tipo)) ObjectAssets.registerModel(tipo, { onModelCardButtons: (entity) => [{ label: '👁️ Ver pelo ' + (tipo === 'drone-patrulha' ? 'drone' : 'robô'), title: 'Câmera nos olhos do robô (ou no gimbal do drone), acompanhando as rotinas. Esc volta.', onClick: (ent) => { const e = ENT.get((ent || entity).id); if (e) POV.entrar(e); } }] });
  }
  const pR = painel('robo-policial'), pD = painel('drone-patrulha');
  reg('robo-policial', 'Robô policial humanoide', ICONE_ROBO, { rotulo: 'Robô policial humanoide', padrao: 'patrulheiro', modelos: modelosRobo, semEmpilhar: true, naoApoio: true, manterForma: true, painelExtra: pR.html, wireExtra: pR.wire }, draw2DRobo, 0xd1d5db);
  reg('drone-patrulha', 'Drone patrulheiro (sobrevoa a cidade)', ICONE_DRONE, { rotulo: 'Drone patrulheiro', padrao: 'quadricoptero', modelos: modelosDrone, semEmpilhar: true, naoApoio: true, manterForma: true, painelExtra: pD.html, wireExtra: pD.wire }, draw2DDrone, 0x1f2937);
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro);

  /* ═══════════════════════════════════════════ scripts (app.data.objects["Robô"]…) ═══════════════════════════════════════════ */
  const entDe = (api) => { const e = ENT.get(api.id); if (!e) throw new Error('"' + api.name + '": o robô só age com o Ver em 3D aberto.'); return e; };
  const EXT = {
    get rotinas() { const e = ENT.get(this.id), c = e ? e.cfg() : (this.tipo === 'drone-patrulha' ? cfgDrone(this.ref) : cfgRobo(this.ref)); return Object.assign({}, c.rotinas); },
    get rotinas_disponiveis() { return (this.tipo === 'drone-patrulha' ? ROTINAS_DRONE : ROTINAS_ROBO).map((r) => r[0]); },
    ligar_rotina(nome) { return mudarRotina(this, nome, true); },
    desligar_rotina(nome) { return mudarRotina(this, nome, false); },
    alternar_rotina(nome) { return mudarRotina(this, nome, null); },
    ativar() { gravarCfg(this, { ativo: true }); return this; },
    desativar() { gravarCfg(this, { ativo: false }); return this; },
    get estado() { const e = ENT.get(this.id); return e ? e.estado : 'sem 3D'; },
    get bateria() { const e = ENT.get(this.id); return e ? Math.round(e.bateria) : null; },
    set bateria(v) { const e = ENT.get(this.id); if (e) e.bateria = cl(+v, 0, 100); },
    get posicao() { const e = ENT.get(this.id); return e ? [+e.x.toFixed(3), -(+e.z.toFixed(3)), +e.y.toFixed(3)] : null; },
    get vendo() { const e = ENT.get(this.id); return e ? (e.vistos || []).map((s) => ({ tipo: s.tipo, distancia: +s.d.toFixed(1), placa: s.placa || null, nome: s.o ? s.o.nome || s.o.id : s.e ? s.e.nome() : 'você' })) : []; },
    get ossos() { const e = ENT.get(this.id); return e && e.rig ? e.rig.nomes() : (this.tipo === 'drone-patrulha' ? ['corpo', 'gimbalY', 'gimbalP', 'holofote', 'rotor0…', 'pernaE', 'pernaD'] : OSSOS_H.map((o) => o.nome)); },
    /** posa um osso (graus) por cima da animação; sem ângulos, solta o osso de volta para a animação */
    osso(nome, graus) { const e = entDe(this); if (!graus) { delete e.manual[nome]; return this; } e.manual[nome] = graus.map((g) => (+g || 0) * Math.PI / 180); return this; },
    soltar_ossos() { const e = entDe(this); e.manual = {}; return this; },
    /** ir até [x, y] do mapa (convenção da API: y para o norte = −y do mapa 2D) */
    ir_para(p) { const e = entDe(this); const x = +p[0], z = -(+p[1]); e.script = { tipo: 'ir', x, z }; e.pernas = null; return this; },
    voltar_base() { const e = entDe(this); e.script = { tipo: 'ir', x: e.base.x, z: e.base.z }; e.pernas = null; return this; },
    definir_base(p) { const e = entDe(this); e.base = p ? { x: +p[0], z: -(+p[1]) } : { x: e.x, z: e.z }; return this; },
    falar(txt) { falarBalao(entDe(this), String(txt)); return this; },
    /** gesto: 'acenar' | 'saudar' | 'apontar' | 'pare' | 'siga' | 'aguarde' | 'investigar' | 'varrer' | 'falar' */
    gesto(nome, segundos) { const e = entDe(this); if (!POSES[nome]) throw new Error('Gestos: ' + Object.keys(POSES).join(', ')); e.script = { tipo: 'gesto', nome, t0: e.t, dur: +segundos || 3 }; return this; },
    chamado(p, tipo) { const e = ENT.get(this.id); const x = p ? +p[0] : e ? e.x : +this.ref.x, z = p ? -(+p[1]) : e ? e.z : +this.ref.y; return abrirChamado(tipo || 'manual', x, z, {}).id; },
    ver_pelo_robo() { return POV.entrar(entDe(this)); },
    sair_da_visao() { POV.sair(); return this; },
    get registro() { return LOG.slice(-20).map((l) => l.txt); },
  };
  function gravarCfg(api, patch) {
    const chave = api.tipo === 'drone-patrulha' ? 'drone' : 'robo', r = api.ref;
    if (window.InfraTipos && InfraTipos.gravar) InfraTipos.gravar(r.id, chave, patch, { refazer: false }); else r[chave] = Object.assign({}, r[chave] || {}, patch);
  }
  function mudarRotina(api, nome, on) {
    const lista = (api.tipo === 'drone-patrulha' ? ROTINAS_DRONE : ROTINAS_ROBO).map((r) => r[0]); if (lista.indexOf(nome) < 0) throw new Error('Rotinas: ' + lista.join(', '));
    const c = api.tipo === 'drone-patrulha' ? cfgDrone(api.ref) : cfgRobo(api.ref), rot = Object.assign({}, c.rotinas); rot[nome] = on == null ? !rot[nome] : !!on;
    gravarCfg(api, { rotinas: rot }); return api;
  }
  function instalarAPI() { const A = window.AppRuntimeAPI || (window.app && window.app.extender ? window.app : null); if (A && A.extender) { A.extender('robo-policial', EXT); A.extender('drone-patrulha', EXT); return true; } window.AppExtensoesPendentes = Object.assign(window.AppExtensoesPendentes || {}, { 'robo-policial': EXT, 'drone-patrulha': EXT }); return false; }
  if (!instalarAPI()) document.addEventListener('DOMContentLoaded', instalarAPI);

  window.RobosPatrulha = { ENT, CENTRAL, LOG, POV, abrirChamado, despachar, POSES, OSSOS_H, DRONES, cfgRobo, cfgDrone, placaDe, montarHumanoide, montarDrone, materiais, ROTINAS_ROBO, ROTINAS_DRONE };
})();
