/* =====================================================================================================================
 * js/objetos/od-lavanderia.js — [247ª rodada, 15/10/2026] LAVANDERIA COMERCIAL (tipo 'lavanderia') e LAVADORA INDUSTRIAL avulsa (tipo
 * 'lavadora-industrial'). Usa o kit de edifícios (window.Kit, em od-estacionamento.js).
 *
 * Pedido (verbatim): "Deve haver uma lavanderia, com máquinas e toda a sistemática de um estabelecimento deste tipo."
 *
 *   • LOJA (objeto único): fachada de vidro com porta automática, letreiro "LAVANDERIA 24h", toldo; dentro (montado só com a câmera perto,
 *     descartado longe): 6 LAVADORAS industriais de abertura frontal e 6 SECADORAS (3 torres de 2) — tambor que gira (lento na lavagem,
 *     alternando; rápido na centrifugação), porta com vidro, DISPLAY DE 7 SEGMENTOS com o tempo restante (mm:ss), fase e alertas (E-01 sem
 *     sabão, E-02 sem amaciante, E-03 ralo entupido, E-04 sem energia); mesas de dobra com roupas, carrinhos, bancos, TV, totem de pagamento
 *     (E: painel da loja), QUADRO TRIFÁSICO (R/S/T, 380 V) com disjuntor geral (E: liga/desliga), tanques de SABÃO LÍQUIDO e AMACIANTE com
 *     o nível visível (supplyLevel) e bomba dosadora; ÁGUA: hidrômetro na calçada → tubo azul pressurizado → barrilete atrás das lavadoras;
 *     ESGOTO: mangueiras de descarga → canaleta com grelha → CAIXA DE RETENÇÃO de fiapos/inspeção → ramal até o PV da rua (ETE).
 *   • SISTEMÁTICA (o estado vive na memória e é gravado em obj.lavanderia): iniciar (E na máquina, botão no painel ou
 *     Lavanderia.iniciar(id, maquina, programa)) → ENCHER → LAVAR (dosa sabão) → ENXÁGUE (dosa amaciante; descarrega no ralo) →
 *     CENTRIFUGAR → FIM. O ciclo TRAVA se faltar insumo na hora da dosagem, se o ralo estiver entupido (a água empoça no piso — poça
 *     reflexiva) ou se a energia cair (disjuntor desligado / objeto desligado); o display mostra o código e um CHAMADO TÉCNICO é aberto
 *     (TroubleshootingEngine → os robôs dos serviços urbanos atendem e corrigem: reabastecem, desentopem, religam).
 *   • Dados elétricos: lavadora 9 kW e secadora 6 kW em 380 V trifásico (corrente por fase no painel).
 * [248ª] Quadro trifásico da loja vira painel com porta (kit de edifícios): geral 3Φ (= disjuntor geral da loja) + iluminação, ar-condicionado e
 *   máquinas/tomadas; cada máquina depende do circuito dela e da energia da cidade. Rack (totem/TV "SEM REDE"), splits, letreiro no circuito da
 *   fachada; Lavanderia.esgoto(obj) alimenta a rede de esgoto (C = 0,9, DN 150, caixa de retenção) e a de água (30 L/kg de roupa).
 * JavaScript global puro; sem dependências; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.Kit) return;
  const OD = window.ObjDet, KIT = window.Kit, TAU = Math.PI * 2, cl = KIT.cl;
  const TIPO = 'lavanderia', TIPO_UN = 'lavadora-industrial', H = 4.2;
  /* [261ª] Pedido: "As máquinas de lavar usadas na lavanderia devem poder ser usadas como objetos à parte." — além da lavadora (que já
     existia avulsa, agora também na categoria 🔌 Eletrodomésticos), a SECADORA da lavanderia e a TORRE lava-seca (lavadora + secadora
     empilhada com kit de empilhamento), com a mesma lógica, display de 7 segmentos e alertas. */
  const TIPO_SEC = 'secadora-industrial', TIPO_EMP = 'lava-seca-empilhada', AVULSOS = new Set([TIPO_UN, TIPO_SEC, TIPO_EMP]);
  const baseAvulso = (t) => (t === TIPO_SEC ? [{ id: 'S1', tipo: 'secadora' }] : t === TIPO_EMP ? [{ id: 'L1', tipo: 'lavadora' }, { id: 'S1', tipo: 'secadora' }] : [{ id: 'L1', tipo: 'lavadora' }]);
  const PROG = { rapido: { rot: 'Rápido', dur: 60 }, normal: { rot: 'Normal', dur: 120 }, pesado: { rot: 'Pesado', dur: 180 }, secar: { rot: 'Secagem', dur: 90 } };
  const POT = { lavadora: 9000, secadora: 6000 };
  const ALERTAS = { 'E-01': 'Sem sabão líquido', 'E-02': 'Sem amaciante', 'E-03': 'Ralo entupido (água empoçada)', 'E-04': 'Sem energia (disjuntor/queda)' };
  function cfgDe(o) {
    const c = Object.assign({ nome: 'LAVANDERIA 24h' }, (o && o.lavCfg) || {});
    c.W = cl(+(o && o.largura) || 14, 12, 20); c.D = cl(+(o && o.profundidade) || 10, 9, 14); c.N = 1; c.PE = H; c.H = H; return c;
  }
  /* posições (locais) das máquinas */
  function maquinasPlano(cf) {
    const L = []; for (let i = 0; i < 6; i++) L.push({ id: 'L' + (i + 1), tipo: 'lavadora', x: -3.25 + i * 1.3, y: 0, z: -cf.D / 2 + 0.75, yaw: 0 });
    for (let t = 0; t < 3; t++) for (let n = 0; n < 2; n++) L.push({ id: 'S' + (t * 2 + n + 1), tipo: 'secadora', x: cf.W / 2 - 0.7, y: n * 0.96, z: -2.4 + t * 1.15, yaw: -Math.PI / 2 });
    return L;
  }

  /* ─────────── estado (lógica independe do 3D) ─────────── */
  const ESTADO = new Map();
  function estadoDe(o) {
    let S = ESTADO.get(o.id); if (S) return S; const g = o.lavanderia || {}, base = AVULSOS.has(o.tipo) ? baseAvulso(o.tipo) : maquinasPlano(cfgDe(o)).map((m) => ({ id: m.id, tipo: m.tipo }));
    S = { sabao: g.sabao != null ? +g.sabao : 100, amaciante: g.amaciante != null ? +g.amaciante : 100, disjuntor: g.disjuntor !== false, ralo: !!g.raloEntupido, poca: 0, ciclos: +g.ciclos || 0, sujo: false,
      maquinas: base.map((m) => { const s = (g.maquinas || []).find((x) => x.id === m.id) || {}; return { id: m.id, tipo: m.tipo, estado: s.estado && s.estado !== 'lavando' ? s.estado : (s.estado === 'lavando' ? 'pausa' : 'livre'), prog: +s.prog || 0, dur: +s.dur || (m.tipo === 'secadora' ? PROG.secar.dur : PROG.normal.dur), programa: s.programa || (m.tipo === 'secadora' ? 'secar' : 'normal'), alerta: s.alerta || null, dosouS: !!s.dosouS, dosouA: !!s.dosouA, rot: 0, vel: 0 }; }) };
    ESTADO.set(o.id, S); return S;
  }
  function gravar(o, S) {
    S.sujo = false; const d = { sabao: +S.sabao.toFixed(1), amaciante: +S.amaciante.toFixed(1), disjuntor: S.disjuntor, raloEntupido: S.ralo, ciclos: S.ciclos, maquinas: S.maquinas.map((m) => ({ id: m.id, estado: m.estado, prog: +m.prog.toFixed(3), dur: m.dur, programa: m.programa, alerta: m.alerta, dosouS: m.dosouS, dosouA: m.dosouA })) };
    if (window.InfraTipos && InfraTipos.paraTodos) { InfraTipos.paraTodos(o.id, (x) => { x.lavanderia = d; }); InfraTipos.salvar(null, { simulacao: true }); } else o.lavanderia = d;
  }
  /* [248ª] energia = geral 3Φ (S.disjuntor) · objeto ligado · rede da cidade; cada máquina ainda depende do disjuntor do seu circuito no painel */
  const CIRC_LAV = { ilum: ['Salão', 'Letreiro e fachada'], ac: ['Split 1', 'Split 2'], esc: ['Lavadoras L1–L6', 'Secadoras S1–S6', 'Totem, TV e rack'] };
  const energia = (o, S) => S.disjuntor && o.ligado !== false && KIT.energia(o);
  const energiaMaq = (o, S, m) => energia(o, S) && (o.tipo !== TIPO || KIT.energ(o, 0, 'esc', m.tipo === 'secadora' ? CIRC_LAV.esc[1] : CIRC_LAV.esc[0]));
  const fase = (m) => (m.tipo === 'secadora' ? 'SECAR' : m.prog < 0.1 ? 'ENCHER' : m.prog < 0.55 ? 'LAVAR' : m.prog < 0.75 ? 'ENXAG' : 'CENTRIF');
  function alertar(o, S, m, cod) {
    m.estado = 'alerta'; m.alerta = cod; S.sujo = true; KIT.beep(700, 0.35);
    KIT.toast('⚠️ ' + (cfgDe(o).nome || 'Lavanderia') + ' — ' + m.id + ': ' + cod + ' ' + ALERTAS[cod] + '. Chamado técnico aberto.', 'error');
    try { if (window.TroubleshootingEngine && TroubleshootingEngine.verificar) setTimeout(() => TroubleshootingEngine.verificar(), 50); } catch (e) { /* ignora */ }
  }
  /** avança a lógica de todas as máquinas (dt em s) */
  function logica(o, S, dt) {
    S.maquinas.forEach((m) => {
      const luz = energiaMaq(o, S, m);
      if (m.estado === 'lavando') {
        if (!luz) { alertar(o, S, m, 'E-04'); return; }
        const p0 = m.prog; m.prog = Math.min(1, m.prog + dt / m.dur);
        if (m.tipo === 'lavadora') {
          if (p0 < 0.1 && m.prog >= 0.1 && !m.dosouS) { if (S.sabao < 2) { m.prog = 0.1; alertar(o, S, m, 'E-01'); return; } S.sabao = Math.max(0, S.sabao - 2.5); m.dosouS = true; S.sujo = true; }
          if (p0 < 0.55 && m.prog >= 0.55) { if (S.ralo) { m.prog = 0.55; S.poca = Math.min(1, S.poca + 0.35); alertar(o, S, m, 'E-03'); return; } if (!m.dosouA) { if (S.amaciante < 1) { m.prog = 0.55; alertar(o, S, m, 'E-02'); return; } S.amaciante = Math.max(0, S.amaciante - 1.5); m.dosouA = true; S.sujo = true; } }
        }
        if (m.prog >= 1) { m.estado = 'concluido'; m.tFim = performance.now(); S.ciclos++; S.sujo = true; KIT.beep(1600, 0.25); }
      }
      /* tambor: velocidade alvo por fase (rad/s) */
      const alvo = m.estado !== 'lavando' ? 0 : m.tipo === 'secadora' ? 4.5 : fase(m) === 'CENTRIF' ? 32 : fase(m) === 'ENCHER' ? 1.2 : 3.6 * (Math.floor(m.prog * m.dur / 6) % 2 ? 1 : -1);
      m.vel += (alvo - m.vel) * Math.min(1, dt * 1.5); m.rot += m.vel * dt;
    });
    if (S.ralo && S.maquinas.some((m) => m.estado === 'alerta' && m.alerta === 'E-03')) S.poca = Math.min(1, S.poca + dt * 0.02); else if (!S.ralo) S.poca = Math.max(0, S.poca - dt * 0.05);
  }
  function maqDe(S, q) { if (typeof q === 'number') return S.maquinas[q - 1] || null; return S.maquinas.find((m) => m.id === String(q).toUpperCase()) || null; }
  function iniciar(o, q, programa) {
    const S = estadoDe(o), m = maqDe(S, q == null ? S.maquinas.findIndex((x) => x.estado === 'livre' || x.estado === 'concluido') + 1 : q); if (!m) return { ok: false, erro: 'máquina inexistente' };
    if (!energiaMaq(o, S, m)) { alertar(o, S, m, 'E-04'); return { ok: false, erro: 'sem energia' }; }
    if (m.estado === 'lavando') return { ok: false, erro: 'já em ciclo' };
    if (m.portaManual === true) return { ok: false, erro: 'feche a porta antes (E na porta)' };   /* [364ª G] */
    if (m.tipo === 'lavadora' && S.sabao < 2) { alertar(o, S, m, 'E-01'); return { ok: false, erro: 'sem sabão' }; }
    if (m.estado === 'alerta' || m.estado === 'pausa') { if (m.alerta === 'E-03' && S.ralo) return { ok: false, erro: 'ralo entupido' }; m.estado = 'lavando'; m.alerta = null; S.sujo = true; return { ok: true, retomado: true, id: m.id }; }
    const pg = m.tipo === 'secadora' ? 'secar' : (PROG[programa] && programa !== 'secar' ? programa : 'normal');
    Object.assign(m, { estado: 'lavando', prog: 0, programa: pg, dur: PROG[pg].dur, alerta: null, dosouS: false, dosouA: false }); S.sujo = true; KIT.beep(1200, 0.1);
    return { ok: true, id: m.id, programa: pg, dur: m.dur };
  }
  function parar(o, q) { const S = estadoDe(o), m = maqDe(S, q); if (!m) return false; if (m.estado === 'lavando') m.estado = 'pausa'; else if (m.estado !== 'livre') { m.estado = 'livre'; m.prog = 0; m.alerta = null; } S.sujo = true; return true; }
  function corrigirTudo(o) { const S = estadoDe(o); S.sabao = 100; S.amaciante = 100; S.ralo = false; S.disjuntor = true; S.maquinas.forEach((m) => { if (m.estado === 'alerta') { m.estado = 'pausa'; m.alerta = null; } }); S.sujo = true; }
  const textoDisplay = (m, luz) => {
    if (!luz) return [{ t: '    ', seg: true, h: 0.7, cor: '#300' }, { t: '', h: 0.3 }];
    if (m.estado === 'alerta') return [{ t: m.alerta, seg: true, h: 0.68, cor: Math.floor(Date.now() / 500) % 2 ? '#ff3b30' : '#7f1d1d' }, { t: ALERTAS[m.alerta].split(' ').slice(0, 3).join(' ').toUpperCase(), h: 0.3, cor: '#fca5a5' }];
    if (m.estado === 'concluido') return [{ t: 'End', seg: true, h: 0.68, cor: '#22c55e' }, { t: 'RETIRE A ROUPA', h: 0.3, cor: '#86efac' }];
    if (m.estado === 'livre') { const dd = (PROG[m.programa] || PROG.normal).dur; return [{ t: Math.floor(dd / 60) + ':' + String(dd % 60).padStart(2, '0'), seg: true, h: 0.68, cor: '#38bdf8' }, { t: 'LIVRE • ' + (PROG[m.programa] || PROG.normal).rot.toUpperCase(), h: 0.3, cor: '#93c5fd' }]; }
    const s = Math.ceil((1 - m.prog) * m.dur), mm = Math.floor(s / 60), ss = String(s % 60).padStart(2, '0');
    return [{ t: mm + ':' + ss, seg: true, h: 0.68, cor: m.estado === 'pausa' ? '#f59e0b' : '#ff6a00' }, { t: (m.estado === 'pausa' ? 'PAUSA • ' : '') + fase(m), h: 0.3, cor: '#fde68a' }];
  };

  /* ─────────── geometria de uma máquina (montagem local, frente +z) ─────────── */
  /* [262ª] "As máquinas de lavar do objeto Lavanderia devem ter tambor que gira de verdade, tampa de vidro e água de verdade": gabinete OCO
     com boca redonda (TamborFrontal.corpo), porta com aro e vidro convexo que abre quando a máquina está livre/concluída, tambor inox perfurado
     de Ø 620 × 350 mm (lavadora industrial 11 kg; boca Ø 410 mm) com aletas e roupas rolando, água de verdade no fundo do tambor (sobe no
     ENCHER, espuma na LAVAGEM, desce no fim do ENXÁGUE, some na CENTRIFUGAÇÃO); secadora com tambor de 580 × 500 mm e brilho morno. */
  const DIM = (tipo) => (tipo === 'secadora' ? { w: 0.9, h: 0.92, d: 0.85, yc: 0.46, rb: 0.19, rT: 0.29, prof: 0.5 } : { w: 0.95, h: 1.42, d: 0.9, yc: 0.62, rb: 0.205, rT: 0.31, prof: 0.35 });
  function corpoMaquina(L, M, K, tipo, T) {
    const D_ = DIM(tipo), inox = K.pintado(tipo === 'secadora' ? 0xcbd5e1 : 0xe5e7eb), w = D_.w, h = D_.h, d = D_.d, TF = window.TamborFrontal;
    if (TF && T) TF.corpo(L, K, { T, W: w, H: h, D: d, yc: D_.yc, r: D_.rb, mat: inox, rTambor: D_.rT, cuba: D_.prof }); else L.caixa(w, h, d, 0, h / 2, 0, inox);
    L.caixa(w + 0.02, 0.06, d + 0.02, 0, 0.03, 0, M.borracha);
    L.caixa(w - 0.04, 0.22, 0.02, 0, h - 0.13, d / 2 + 0.012, K.pintado(0x1f2937));   /* painel do display (à frente do painel frontal) */
    if (tipo === 'lavadora') { L.caixa(0.32, 0.12, 0.04, -0.25, h - 0.42, d / 2 + 0.02, K.pintado(0xe5e7eb)); L.caixa(0.28, 0.08, 0.02, -0.25, h - 0.37, d / 2 + 0.045, K.pintado(0x1d4ed8)); L.caixa(0.08, 0.08, 0.06, 0.32, 0.1, -d / 2 - 0.03, K.pintado(0x3b82f6)); }
    else L.caixa(0.18, 0.18, 0.3, 0, 0.7, -d / 2 - 0.15, K.metal(0x9ca3af, 0.5));
    return { w, h, d, yc: D_.yc };
  }
  /** tambor vivo + água + roupas (TamborFrontal) + porta com vidro (dobradiça) + display — devolve { g, tambor, disp, tf, porta } */
  function partesMoveis(T, K, pai, x, y, z, yaw, tipo, yc, d, mostrar) {
    const g = new T.Group(); g.position.set(x, y, z); g.rotation.y = yaw; pai.add(g); const D_ = DIM(tipo), TF = window.TamborFrontal; let tf = null, porta = null, tb;
    if (TF) {
      tf = TF.partes(T, { r: D_.rT, prof: D_.prof, secadora: tipo === 'secadora', semente: Math.round((x + z) * 7) }); tf.g.position.set(0, D_.yc, D_.d / 2); g.add(tf.g); tb = tf.tambor;
      porta = new T.Group(); porta.position.set(-D_.rb - 0.04, D_.yc, D_.d / 2 + 0.004); g.add(porta); const Q = new OD.Pecas(T, K); TF.porta(Q, K, D_.rb, { inox: true, dx: D_.rb + 0.04 }); Q.finalizar(porta); porta.traverse((m) => { if (m.isMesh) m.castShadow = false; });
    } else { tb = new T.Group(); tb.position.set(0, yc, d / 2 - 0.12); g.add(tb); }
    const dp = KIT.display(T, 160, 64); const pm = new T.Mesh(new T.PlaneGeometry(0.42, 0.17), dp.mat); pm.position.set(0.12, D_.h - 0.13, D_.d / 2 + 0.026); g.add(pm);
    void mostrar; return { g, tambor: tb, disp: dp, tf, porta };
  }
  /** nível de água visível (fração do diâmetro do tambor) pela fase da lavadora */
  function nivelAgua(m) {
    if (m.tipo !== 'lavadora' || !/lavando|pausa|alerta/.test(m.estado)) return 0; const p = m.prog;
    if (p < 0.1) return 0.3 * p / 0.1; if (p < 0.55) return 0.3; if (p < 0.7) return 0.27; if (p < 0.75) return 0.27 * (0.75 - p) / 0.05; return 0;
  }

  /* ─────────── EXTERIOR da loja ─────────── */
  function placaNome(K, nome) { return K.textura('lavand_nome_' + String(nome).replace(/\W/g, '_'), (g, w, h) => { g.fillStyle = '#0c4a6e'; g.fillRect(0, 0, w, h); g.fillStyle = '#e0f2fe'; g.beginPath(); g.arc(h * 0.6, h / 2, h * 0.36, 0, TAU); g.fill(); g.fillStyle = '#0c4a6e'; g.beginPath(); g.arc(h * 0.6, h / 2, h * 0.22, 0, TAU); g.fill(); g.fillStyle = '#7dd3fc'; g.beginPath(); g.arc(h * 0.6, h / 2 + 4, h * 0.16, 0, Math.PI); g.fill(); g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(h * 0.52) + 'px system-ui,Arial'; g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillText(String(nome).slice(0, 22), h * 1.2, h / 2 + 2); }, 1024, 96, { emissive: 0x222222 }); }
  function construir(P, c) {
    const { T, K, obj } = c, cf = cfgDe(obj), W = cf.W, D = cf.D, parede = K.pintado(0xe0f2fe), conc = K.pintado(0xb8b4ab), metal = K.metal(0x9aa3ad, 0.35), vidro = K.vidro(0xbfd8e6, 0.28), xP = -3.5;
    P.caixa(W, 0.12, D, 0, -0.055, 0, conc);   /* [378ª] a laje ficava 8 mm acima do piso da loja */ P.caixa(W + 2, 0.1, 4, 0, -0.03, D / 2 + 2, K.pintado(0x8f8e88));
    P.caixa(W, H, 0.2, 0, H / 2, -D / 2 + 0.1, parede); [-1, 1].forEach((s) => P.caixa(0.2, H, D, s * (W / 2 - 0.1), H / 2, 0, parede));
    P.caixa(W, H - 3.0, 0.2, 0, 3.0 + (H - 3.0) / 2, D / 2 - 0.1, parede); P.caixa(W, 0.3, D, 0, H + 0.15, 0, conc);
    /* vitrine e porta automática */
    [[-W / 2 + 0.2, xP - 1.0], [xP + 1.0, W / 2 - 0.2]].forEach(([a, b]) => { P.add(new T.PlaneGeometry(b - a, 2.9), vidro, (a + b) / 2, 1.5, D / 2 - 0.05, {}); for (let x = a; x <= b + 0.01; x += (b - a) / Math.max(1, Math.round((b - a) / 1.6))) P.caixa(0.06, 2.95, 0.1, x, 1.5, D / 2 - 0.05, metal); });
    P.caixa(W - 0.4, 0.08, 0.12, 0, 0.04, D / 2 - 0.05, metal); P.caixa(2.1, 0.12, 0.12, xP, 2.6, D / 2 - 0.05, metal); P.add(new T.PlaneGeometry(2.0, 0.34), vidro, xP, 2.82, D / 2 - 0.05, {});
    [-1, 1].forEach((s) => P.sub(xP + s * 0.5, 0, D / 2 + 0.02, { parte: 'porta' + (s < 0 ? 'E' : 'D') }, (Q) => { Q.caixa(1.0, 2.55, 0.03, 0, 1.28, 0, K.vidro(0xcfe3ef, 0.28)); Q.caixa(1.0, 0.06, 0.06, 0, 2.55, 0, metal); Q.caixa(0.05, 2.55, 0.06, -s * 0.48, 1.28, 0, metal); }));
    /* letreiro, toldo, "aberto 24h", ar-condicionado e dutos das secadoras na cobertura */
    P.caixa(W * 0.8, 0.8, 0.1, 0, 3.55, D / 2 + 0.05, placaNome(K, cf.nome));
    for (let i = 0; i < 8; i++) P.caixa(W * 0.9 / 8, 0.04, 1.4, -W * 0.45 + (i + 0.5) * W * 0.9 / 8, 3.0, D / 2 + 0.7, K.pintado(i % 2 ? 0xffffff : 0x0284c7), { rx: 0.35 });
    P.caixa(0.9, 0.35, 0.03, W / 2 - 1.2, 2.2, D / 2 - 0.034, K.textura('lavand_aberto', (g, w, h) => { g.fillStyle = '#111827'; g.fillRect(0, 0, w, h); g.fillStyle = '#f43f5e'; g.font = 'bold 34px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ABERTO 24h', w / 2, h / 2); }, 256, 80, { emissive: 0xffffff, emissiveIntensity: 0.5 }));
    [[-3, -2], [0, -2.5]].forEach(([x, z]) => { P.caixa(1.0, 0.7, 0.4, x, H + 0.65, z, K.pintado(0xe5e7eb)); P.cil(0.25, 0.25, 0.03, x, H + 0.65, z + 0.21, K.pintado(0x374151), { rx: Math.PI / 2, seg: 16 }); });
    for (let t = 0; t < 3; t++) { const z = -2.4 + t * 1.15; P.cil(0.1, 0.1, 0.7, W / 2 + 0.25, 1.4, z, K.metal(0x9ca3af, 0.5), { rz: Math.PI / 2, seg: 10 }); P.cil(0.1, 0.1, H - 1.2, W / 2 + 0.55, 1.4 + (H - 1.2) / 2, z, K.metal(0x9ca3af, 0.5), { seg: 10 }); P.cil(0.16, 0.12, 0.25, W / 2 + 0.55, H + 0.3, z, K.metal(0x6b7280, 0.5), { seg: 10 }); }
    /* hidrômetro (calçada), entrada de água, PV da rua */
    P.caixa(0.5, 0.45, 0.25, -W / 2 - 0.5, 0.56, D / 2 - 0.6, K.pintado(0x334155)); P.caixa(0.3, 0.2, 0.02, -W / 2 - 0.5, 0.61, D / 2 - 0.47, K.textura('lavand_hid', (g, w, h) => { g.fillStyle = '#e5e7eb'; g.fillRect(0, 0, w, h); g.fillStyle = '#111'; g.font = 'bold 20px monospace'; g.fillText('m³ 01247', 8, 36); }, 128, 64));
    P.cil(0.04, 0.04, 0.5, -W / 2 - 0.25, 0.3, D / 2 - 0.6, K.pintado(0x2563eb), { rz: Math.PI / 2, seg: 8 });
    P.caixa(0.7, 0.06, 0.7, -W / 2 - 0.6, 0.03, -D / 2 + 1.25, K.pintado(0x52525b)); P.caixa(0.6, 0.02, 0.6, -W / 2 - 0.6, 0.065, -D / 2 + 1.25, K.metal(0x3f3f46, 0.6));
    P.cil(0.5, 0.5, 0.05, -W / 2 - 0.6, 0.0, D / 2 + 3.2, K.metal(0x27272a, 0.6), { seg: 20 });
  }

  /* ─────────── INTERIOR da loja ─────────── */
  function interior(R, k) {
    const T = R.T, eng = R.eng, K = OD.kit(eng, false), M = KIT.M(eng), cf = R.cf, W = cf.W, D = cf.D, S = R.S;
    const g = new T.Group(); g.name = 'lavand:interior'; const baseG = new T.Group(), detG = new T.Group(); g.add(baseG); g.add(detG);
    const Pb = new OD.Pecas(T, K), Pd = new OD.Pecas(T, K), disp = [], mov = {};
    const piso = KIT.mat(eng, 'lavand_piso', (T3) => new T3.MeshStandardMaterial({ map: KIT.tex(T3, 'lav_piso', 128, 128, (gg, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { gg.fillStyle = (i + j) % 2 ? '#e2e8f0' : '#94a3b8'; gg.fillRect(i * 32, j * 32, 32, 32); } }), roughness: 0.3, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }));
    Pb.add(KIT.uvEscala(new T.PlaneGeometry(W - 0.4, D - 0.3), (W - 0.4) / 1.2, (D - 0.3) / 1.2), piso, 0, 0.012, 0, { rx: -Math.PI / 2 });
    Pb.add(new T.PlaneGeometry(W - 0.4, D - 0.3), KIT.mat(eng, 'lavand_teto', (T3) => new T3.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x444444, roughness: 0.9 })), 0, H - 0.6, 0, { rx: Math.PI / 2 });
    const A = { disp, _pai: detG }, LZ = KIT.grupoLuz(R);
    for (let x = -W / 2 + 2; x < W / 2 - 1; x += 3) for (let z = -D / 2 + 2; z < D / 2 - 1; z += 3) LZ.P('Salão').caixa(1.2, 0.05, 0.3, x, H - 0.63, z, K.emissor(0xf8fafc, 1.4));
    /* máquinas */
    maquinasPlano(cf).forEach((mp) => {
      const L = KIT.local(Pd, T, mp.x, mp.y, mp.z, mp.yaw), dim = corpoMaquina(L, M, K, mp.tipo, T);
      const pm = partesMoveis(T, K, detG, mp.x, mp.y, mp.z, mp.yaw, mp.tipo, dim.yc, dim.d, { eng }); disp.push(pm.disp); mov[mp.id] = pm;
      if (mp.tipo === 'lavadora') { Pd.cil(0.025, 0.025, 0.7, mp.x + 0.32, 0.35, mp.z - 0.5, K.pintado(0x52525b), { seg: 6 }); Pd.tubo([[mp.x + 0.32, 1.7, mp.z - 0.55], [mp.x + 0.32, 1.25, mp.z - 0.55]], 0.018, K.pintado(0x2563eb), { seg: 6 }); Pd.caixa(0.12, 0.04, 0.08, mp.x - 0.3, 1.43, mp.z + 0.3, K.pintado(0xf472b6)); }
      Pd.caixa(0.32, 0.12, 0.01, mp.x + (mp.yaw ? 0 : -0.25), mp.y + (mp.tipo === 'secadora' ? 0.8 : 1.12), mp.z + (mp.yaw ? -0.3 : 0.46), K.textura('lavand_id_' + mp.id, (gg, w, h) => { gg.fillStyle = mp.tipo === 'secadora' ? '#f59e0b' : '#1d4ed8'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#fff'; gg.font = 'bold 28px system-ui'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText(mp.id + (mp.tipo === 'secadora' ? ' SECA' : ' LAVA'), w / 2, h / 2); }, 128, 48), { ry: mp.yaw });
    });
    /* barrilete de água (azul) atrás das lavadoras e entrada pela parede esquerda */
    const azul = K.pintado(0x2563eb), cinza = K.pintado(0x9ca3af); Pd.cil(0.04, 0.04, 8.2, -0.1, 1.7, -D / 2 + 0.25, azul, { rz: Math.PI / 2, seg: 8 }); Pd.tubo([[-W / 2 + 0.25, 0.3, D / 2 - 0.6], [-W / 2 + 0.25, 0.3, -D / 2 + 0.25], [-W / 2 + 0.25, 1.7, -D / 2 + 0.25], [-4.2, 1.7, -D / 2 + 0.25]], 0.04, azul, { seg: 8 });
    Pd.caixa(0.25, 0.25, 0.12, -W / 2 + 0.3, 1.2, -1.8, K.pintado(0x1e40af)); Pd.caixa(0.02, 0.1, 0.18, -W / 2 + 0.37, 1.25, -1.8, K.textura('lavand_reg', (gg, w, h) => { gg.fillStyle = '#e5e7eb'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#111'; gg.font = 'bold 18px system-ui'; gg.fillText('ÁGUA 4 bar', 6, 26); }, 128, 40), { ry: Math.PI / 2 });
    /* canaleta com grelha, caixa de retenção de fiapos/inspeção e ramal de esgoto */
    const ralo = KIT.mat(eng, 'lavand_grelha', (T3) => new T3.MeshStandardMaterial({ map: KIT.tex(T3, 'lav_grelha', 64, 16, (gg, w, h) => { gg.fillStyle = '#6b7280'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#111'; for (let i = 0; i < 16; i++) gg.fillRect(i * 4 + 1, 2, 2, h - 4); }), metalness: 0.6, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    Pb.add(KIT.uvEscala(new T.PlaneGeometry(8.4, 0.22), 10, 1), ralo, -0.1, 0.016, -D / 2 + 1.35, { rx: -Math.PI / 2 });
    Pb.add(new T.PlaneGeometry(0.6, 0.6), KIT.mat(eng, 'lavand_tampa', (T3) => new T3.MeshStandardMaterial({ color: 0x52525b, metalness: 0.7, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })), -W / 2 + 0.9, 0.017, -D / 2 + 1.35, { rx: -Math.PI / 2 });
    Pd.caixa(0.5, 0.18, 0.02, -W / 2 + 0.9, 1.1, -D / 2 + 0.21, K.textura('lavand_cr', (gg, w, h) => { gg.fillStyle = '#fef3c7'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#78350f'; gg.font = 'bold 15px system-ui'; gg.textAlign = 'center'; gg.fillText('CAIXA DE RETENÇÃO', w / 2, 22); gg.fillText('DE FIAPOS → ESGOTO', w / 2, 42); }, 192, 56));
    /* tanques de insumos (sabão e amaciante) com nível visível e bomba dosadora */
    const tanq = []; [['sabao', 0x2563eb, 'SABÃO LÍQUIDO', -D / 2 + 1.2], ['amaciante', 0xec4899, 'AMACIANTE', -D / 2 + 2.2]].forEach(([chave, cor, rot, z]) => {
      const x = -W / 2 + 0.55; Pd.caixa(0.6, 0.35, 0.6, x, 0.18, z, K.pintado(0x475569)); Pd.add(new T.CylinderGeometry(0.26, 0.26, 0.9, 16, 1, true), K.vidro(0xe2e8f0, 0.25), x, 0.8, z, {}); Pd.cil(0.27, 0.27, 0.05, x, 1.27, z, K.pintado(0x334155), { seg: 16 });
      Pd.caixa(0.02, 0.25, 0.5, x + 0.31, 0.18, z, K.textura('lavand_t_' + chave, (gg, w, h) => { gg.fillStyle = '#' + cor.toString(16).padStart(6, '0'); gg.fillRect(0, 0, w, h); gg.fillStyle = '#fff'; gg.font = 'bold 22px system-ui'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.fillText(rot, w / 2, h / 2); }, 256, 64), { ry: Math.PI / 2 });
      const nv = new T.Mesh(new T.CylinderGeometry(0.24, 0.24, 1, 16), new T.MeshStandardMaterial({ color: cor, roughness: 0.3, transparent: true, opacity: 0.85 })); nv.position.set(x, 0.36, z); detG.add(nv); tanq.push({ chave, m: nv });
      Pd.caixa(0.18, 0.15, 0.12, x + 0.2, 1.35, z + 0.3, K.pintado(0x1f2937)); Pd.tubo([[x + 0.2, 1.4, z + 0.3], [x + 0.2, 1.9, z + 0.3], [-3.25, 1.9, -D / 2 + 0.4]], 0.01, K.pintado(cor), { seg: 5 });
    });
    /* [248ª] QUADRO TRIFÁSICO 380 V (painel da loja com porta): geral 3Φ + iluminação, ar-condicionado e máquinas/tomadas (geral de cada subsistema) */
    KIT.quadroEl(R, A, { x: -W / 2 + 0.21, y: 1.45, z: -0.6, yaw: Math.PI / 2, k: 0, sub: 'esc', titulo: 'QDC 3Φ 380 V — LAVANDERIA', linhas: [{ rot: 'Geral trifásico (R · S · T)', itens: [{ key: 'M|*', rot: 'GERAL 3Φ', geral: true }] }].concat(KIT.SUBS.map((sb) => ({ rot: sb.rot, itens: KIT.itensAndar(0, sb.id, CIRC_LAV[sb.id]) }))) });
    Pd.cil(0.03, 0.03, H - 2.1, -W / 2 + 0.3, 2.1 + (H - 2.1) / 2, -0.6, K.pintado(0x52525b), { seg: 6 });
    /* rack de rede (internet da operadora → switch → totem, TV) e splits */
    if (window.KitRedeReal) Pd.tubo([[-W / 2 + 0.45, 1.62, 0.85], [-W / 2 + 0.45, H - 0.85, 0.85]], 0.03, K.pintado(0x2563eb), { seg: 8 });   /* [262ª] rack/patch panel/switch de verdade (objetos do mapa — KitRedeReal); aqui só o feixe até a eletrocalha */
    else KIT.rackEl(R, A, { x: -W / 2 + 0.55, y: 0, z: 0.85, yaw: Math.PI / 2, k: 0, circ: CIRC_LAV.esc[2], hTeto: H - 0.6 }); KIT.leito(Pd, K, [[-W / 2 + 0.55, 0.85], [-W / 2 + 0.55, D / 2 - 0.5]], H - 0.85, H - 0.6);
    [-1.2, 3.2].forEach((x, i) => KIT.splitEl(R, A, detG, x, 3.2, D / 2 - 0.2, Math.PI, CIRC_LAV.ac[i]));
    /* mesas de dobra com roupas, carrinhos, bancos, TV, totem de pagamento */
    [[-0.6, 0.7], [2.4, 0.7]].forEach(([x, z]) => { const L = KIT.local(Pd, T, x, 0, z, 0); KIT.mesa(L, M, 2.0, 0.9, 0.9, K.pintado(0xf1f5f9), M.inox); for (let i = 0; i < 4; i++) L.caixa(0.35, 0.05 + (i % 2) * 0.06, 0.28, -0.7 + i * 0.45, 0.95 + (i % 2) * 0.03, 0.05, K.tecido([0xfca5a5, 0x93c5fd, 0xfde68a, 0xa7f3d0][i])); });
    [[-2.6, 2.6, 0.3], [1.0, 2.8, -0.2], [W / 2 - 2.2, -0.2, 1.4]].forEach(([x, z, r]) => { const L = KIT.local(Pd, T, x, 0, z, r); L.caixa(0.6, 0.04, 0.9, 0, 0.25, 0, M.inox); [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => { L.tubo([[a * 0.28, 0.25, b * 0.42], [a * 0.28, 0.9, b * 0.42]], 0.012, M.inox); L.caixa(0.05, 0.16, 0.03, a * 0.28, 0.155, b * 0.42, M.inox); L.cil(0.04, 0.04, 0.03, a * 0.28, 0.045, b * 0.42, M.borracha, { rz: Math.PI / 2, seg: 8 }); });   /* [378ª] garfo do rodízio: as rodas pairavam 14 cm abaixo do carrinho */ L.caixa(0.55, 0.45, 0.85, 0, 0.5, 0, K.tecido(0x60a5fa)); L.esfera(0.2, 0.05, 0.78, 0.1, K.tecido(0xfef3c7)); });
    for (let i = 0; i < 2; i++) { const L = KIT.local(Pd, T, 0.8 + i * 2.4, 0, D / 2 - 0.7, Math.PI); L.caixa(1.8, 0.06, 0.45, 0, 0.45, 0, K.madeira(0x92400e)); [-0.8, 0.8].forEach((dx) => L.caixa(0.06, 0.45, 0.4, dx, 0.22, 0, M.inox)); }
    { const L = KIT.local(Pd, T, -W / 2 + 0.22, 0, 2.2, Math.PI / 2), w = 1.1, h = w * 0.5625; L.caixa(w + 0.03, h + 0.03, 0.04, 0, 2.3, 0, M.preto); const tm = R.eng._residencialPredioTv ? R.eng._residencialPredioTv.mat : M.tela, sc = new T.Mesh(new T.PlaneGeometry(w, h), tm), pp = L.pos(0, 0.022); sc.position.set(pp[0], 2.3, pp[1]); sc.rotation.y = L.yaw; detG.add(sc);
      KIT.redeDisp(A, 'esc', CIRC_LAV.esc[2], (est) => { sc.material = est === 'ok' ? tm : est === 'semrede' ? KIT.telaSemRede(R.eng).mat : KIT.telaDesligada(R.eng); }); R.tv = sc; }
    { const L = KIT.local(Pd, T, -W / 2 + 0.9, 0, D / 2 - 2.0, Math.PI / 2); L.caixa(0.6, 1.5, 0.45, 0, 0.75, 0, K.pintado(0x0c4a6e)); L.caixa(0.45, 0.32, 0.02, 0, 1.2, 0.235, M.tela); L.caixa(0.4, 0.27, 0.01, 0, 1.2, 0.25, K.textura('lavand_kiosk', (gg, w, h) => { gg.fillStyle = '#0f172a'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#38bdf8'; gg.font = 'bold 20px system-ui'; gg.textAlign = 'center'; gg.fillText('PAGAMENTO', w / 2, 30); gg.fillStyle = '#e2e8f0'; gg.font = '15px system-ui'; gg.fillText('Lavar R$ 18 • Secar R$ 16', w / 2, 60); gg.fillText('PIX • cartão • app', w / 2, 84); gg.fillStyle = '#22c55e'; gg.fillRect(w / 2 - 50, 98, 100, 22); gg.fillStyle = '#052e16'; gg.font = 'bold 14px system-ui'; gg.fillText('TOQUE (E)', w / 2, 114); }, 256, 128, { emissive: 0xffffff, emissiveIntensity: 0.5 })); L.caixa(0.2, 0.03, 0.12, 0, 0.9, 0.24, M.preto); }
    Pd.caixa(0.9, 0.5, 0.02, 1.0, 2.6, -D / 2 + 0.21, K.textura('lavand_regras', (gg, w, h) => { gg.fillStyle = '#f8fafc'; gg.fillRect(0, 0, w, h); gg.fillStyle = '#0c4a6e'; gg.font = 'bold 20px system-ui'; gg.fillText('COMO USAR', 12, 26); gg.fillStyle = '#334155'; gg.font = '14px system-ui'; ['1. Coloque a roupa (até 10 kg)', '2. Pague no totem', '3. Sabão e amaciante: dosagem', '   automática pela central', '4. Lavar 35 min • Secar 45 min'].forEach((t, i) => gg.fillText(t, 12, 50 + i * 18)); }, 256, 144));
    /* poça (ralo entupido): plano reflexivo que cresce */
    const poca = new T.Mesh(new T.CircleGeometry(1, 28), new T.MeshStandardMaterial({ color: 0x9cc3dc, metalness: 0.9, roughness: 0.05, transparent: true, opacity: 0.6, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); poca.rotation.x = -Math.PI / 2; poca.position.set(-0.6, 0.02, -D / 2 + 1.9); poca.visible = false; detG.add(poca);
    Pb.finalizar(baseG); Pd.finalizar(detG); LZ.finalizar(detG, A);
    { const tt = KIT.mat(eng, 'lavand_teto', (T3) => new T3.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0x444444, roughness: 0.9 })); KIT.carga(A, 'ilum', 'Salão', KIT.cargaMat(eng, KIT.malhasCom(baseG, [tt]))); }
    R.mov = mov; R.tanques = tanq; R.poca = poca;
    return Object.assign(A, { g, zonas: [{ nome: 'lavand:base', g: baseG }, { nome: 'lavand:det', g: detG }], disp, liberar: () => { R.mov = null; R.tanques = null; R.poca = null; R.quadro = null; R.tv = null; } });
  }
  /** atualiza o 3D da loja (tambores, displays, níveis, poça, quadro) */
  function aplicar3D(R, S, luz, dt) {
    if (R.mov) S.maquinas.forEach((m) => { const p = R.mov[m.id]; if (!p) return;
      if (p.tf) TamborFrontal.atualizar(p.tf, dt || 0.016, { rot: m.rot, w: m.vel, nivel: nivelAgua(m), espuma: m.tipo === 'lavadora' && m.estado === 'lavando' ? (fase(m) === 'LAVAR' ? 0.85 : fase(m) === 'ENXAG' ? 0.3 : 0) : 0, secar: m.tipo === 'secadora' && m.estado === 'lavando' });   /* [262ª] */
      else p.tambor.rotation.z = m.rot;
      /* [364ª G] "máquinas com tambor deitado: deve ser possível abrir e fechar a porta" — a porta só abria/fechava sozinha (livre = aberta,
         em ciclo = fechada). Agora E na máquina tem "abrir a porta"/"fechar a porta" (m.portaManual); com ela aberta o ciclo não começa. */
      if (p.porta) { const alvo = m.estado === 'lavando' ? 0 : m.portaManual != null ? (m.portaManual ? -1.65 : 0) : m.estado === 'livre' || m.estado === 'concluido' ? -1.65 : 0; p.porta.rotation.y += (alvo - p.porta.rotation.y) * Math.min(1, (dt || 0.016) * 3); }   /* porta abre quando livre/concluída, fecha no ciclo */
      p.disp.escrever(textoDisplay(m, luz && energiaMaq(R.obj, S, m))); });
    if (R.tanques) R.tanques.forEach((t) => { const f = Math.max(0.02, S[t.chave] / 100); t.m.scale.y = 0.86 * f; t.m.position.y = 0.36 + 0.86 * f / 2; t.m.material.emissive && t.m.material.emissive.set(S[t.chave] < 10 ? 0x7f1d1d : 0x000000); });
    if (R.poca) { R.poca.visible = S.poca > 0.01; const s = 0.3 + S.poca * 2.2; R.poca.scale.set(s, s * 0.7, 1); }
    if (R.quadro) { R.quadro.alav.rotation.z += ((S.disjuntor ? 0 : -0.9) - R.quadro.alav.rotation.z) * Math.min(1, (dt || 0.016) * 8); R.quadro.leds.forEach((l) => { l.material.emissiveIntensity = luz ? 1.6 : 0.05; }); }
  }
  /* ─────────── painel (HUD do totem) ─────────── */
  function hudLoja(R) {
    if (R.hud2) { R.hud2.remove(); R.hud2 = null; return; }
    const cont = (window.View3D && View3D._container && (View3D._container.querySelector('.view3d-wrap') || View3D._container)) || document.body, h = document.createElement('div'); R.hud2 = h;
    h.className = 'arranhaCompacto-elevador lavand-hud'; h.style.maxWidth = 'min(94%, 620px)'; cont.appendChild(h); ['pointerdown', 'mousedown', 'wheel', 'keydown'].forEach((ev) => h.addEventListener(ev, (x) => x.stopPropagation()));
    const render = () => {
      if (!h.isConnected) return; const S = R.S, o = R.obj, luz = energia(o, S), kw = S.maquinas.filter((m) => m.estado === 'lavando').reduce((a, m) => a + POT[m.tipo], 0), I = kw / (Math.sqrt(3) * 380 * 0.92);
      const bar = (v, c) => '<span style="display:inline-block;width:90px;height:9px;background:#1e293b;border-radius:5px;vertical-align:middle"><span style="display:block;width:' + Math.round(v) + '%;height:100%;background:' + (v < 10 ? '#ef4444' : c) + ';border-radius:5px"></span></span> ' + Math.round(v) + '%';
      h.innerHTML = '<div class="arranhaCompacto-el-cab">🧺 ' + KIT.esc(cfgDe(o).nome) + ' — painel da loja <button type="button" class="arranhaCompacto-x" title="Fechar">✕</button></div>'
        + '<div style="display:flex;flex-wrap:wrap;gap:10px;font-size:12px;margin-bottom:6px">🧴 Sabão ' + bar(S.sabao, '#3b82f6') + ' <button data-a="sabao">Reabastecer</button> 🌸 Amaciante ' + bar(S.amaciante, '#ec4899') + ' <button data-a="amaciante">Reabastecer</button></div>'
        + '<div style="font-size:12px;margin-bottom:6px">⚡ Disjuntor geral: <b style="color:' + (S.disjuntor ? '#22c55e' : '#ef4444') + '">' + (S.disjuntor ? 'LIGADO' : 'DESARMADO') + '</b> <button data-a="disj">' + (S.disjuntor ? 'Desligar' : 'Religar') + '</button> · Carga ' + (kw / 1000).toFixed(1) + ' kW · ' + I.toFixed(1) + ' A por fase (R/S/T equilibradas) · 🕳️ Ralo: <b>' + (S.ralo ? 'ENTUPIDO' : 'ok') + '</b> <button data-a="ralo">' + (S.ralo ? 'Desentupir' : 'Simular entupimento') + '</button></div>'
        + '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:4px">' + S.maquinas.map((m) => { const t = textoDisplay(m, luz); return '<div style="background:#0b1220;border:1px solid #334155;border-radius:6px;padding:4px 6px;font-size:11px"><b>' + m.id + '</b> ' + (m.tipo === 'secadora' ? 'secadora' : 'lavadora') + '<br><span style="font:bold 15px monospace;color:' + (m.estado === 'alerta' ? '#f87171' : m.estado === 'lavando' ? '#fb923c' : '#7dd3fc') + '">' + KIT.esc(t[0].t) + '</span> <span style="opacity:.8">' + KIT.esc(t[1].t) + '</span><br>' + (m.estado === 'lavando' ? '<button data-p="' + m.id + '">⏸ Pausar</button>' : '<button data-i="' + m.id + '">▶ ' + (m.estado === 'pausa' || m.estado === 'alerta' ? 'Retomar' : 'Iniciar') + '</button>') + (m.tipo === 'lavadora' && m.estado !== 'lavando' ? ' <select data-g="' + m.id + '">' + ['rapido', 'normal', 'pesado'].map((p) => '<option value="' + p + '"' + (p === m.programa ? ' selected' : '') + '>' + PROG[p].rot + '</option>').join('') + '</select>' : '') + '</div>'; }).join('') + '</div>'
        + '<div class="arranhaCompacto-el-dica">Ciclos concluídos: ' + S.ciclos + '. Sem insumo, com o ralo entupido ou sem energia a máquina trava e abre um chamado técnico.</div>';
    };
    h.addEventListener('click', (x) => {
      const t = x.target, S = R.S, o = R.obj; if (t.closest('.arranhaCompacto-x')) { h.remove(); R.hud2 = null; return; }
      const a = t.dataset.a; if (a === 'sabao' || a === 'amaciante') { S[a] = 100; S.sujo = true; } if (a === 'disj') { S.disjuntor = !S.disjuntor; S.sujo = true; } if (a === 'ralo') { S.ralo = !S.ralo; if (!S.ralo) S.poca = Math.max(0, S.poca - 0.2); S.sujo = true; }
      if (t.dataset.i) { const sel = h.querySelector('select[data-g="' + t.dataset.i + '"]'); const r = iniciar(o, t.dataset.i, sel ? sel.value : null); if (!r.ok) KIT.toast('⛔ ' + t.dataset.i + ': ' + r.erro, 'aviso'); }
      if (t.dataset.p) parar(o, t.dataset.p); render();
    });
    render(); R.hudRender = render;
  }

  /* ─────────── runtime da loja ─────────── */
  function iniciarR(R, g0) {
    const ext = KIT.luzesExt(R, g0); R.instExt = () => ext(KIT.energ(R.obj, 0, 'ilum', CIRC_LAV.ilum[1]) && energia(R.obj, estadoDe(R.obj)));   /* [248ª] letreiro e "ABERTO 24h" no circuito da fachada */
    R.S = estadoDe(R.obj); R.tGrava = 0; R.portaK = 0; R.portas = ['portaE', 'portaD'].map((n) => g0.children.find((x) => x.userData && x.userData.parte === n)).filter(Boolean); R.portas.forEach((p) => { p.userData.x0 = p.position.x; });
  }
  function passo(R, dt, rel, view, viajando, dtReal) {
    const S = R.S = estadoDe(R.obj), luz = energia(R.obj, S); logica(R.obj, S, dtReal || dt); aplicar3D(R, S, luz, dt);
    R.tGrava += dtReal || dt; if (S.sujo && R.tGrava > 3) { R.tGrava = 0; gravar(R.obj, S); }
    if (R._disjAnt !== S.disjuntor) { R._disjAnt = S.disjuntor; KIT._ver++; }   /* geral 3Φ mudou pelo totem/API → reaplica cargas e indicadores */
    if (R.hud2 && (R.tH = (R.tH || 0) + dt) > 0.5) { R.tH = 0; if (!rel || rel.dist > 3 || !R.hud2.isConnected) { if (R.hud2) R.hud2.remove(); R.hud2 = null; } else R.hudRender && R.hudRender(); }
    if (rel) { const d = Math.hypot(rel.p.x + 3.5, rel.p.z - R.cf.D / 2), alvo = d < 3 && rel.pes < 2 && luz ? 1 : 0; R.portaK += (alvo - R.portaK) * Math.min(1, dt * 4); R.portas.forEach((p) => { p.position.x = p.userData.x0 + Math.sign(p.userData.x0 - -3.5) * 0.95 * R.portaK; }); }
  }
  function acao(R, rel) {
    if (!rel.dentro) return null; const cf = R.cf, o = R.obj, S = R.S;
    if (Math.hypot(rel.p.x - (-cf.W / 2 + 1.3), rel.p.z - (cf.D / 2 - 2.0)) < 1.3) return { id: 'lavand-totem', m: null, rotulo: 'abrir o painel da lavanderia', executar: () => hudLoja(R) };
    let best = null, bd = 1.25; maquinasPlano(cf).forEach((mp) => { const fx = mp.x + Math.sin(mp.yaw) * 0.9, fz = mp.z + Math.cos(mp.yaw) * 0.9, d = Math.hypot(rel.p.x - fx, rel.p.z - fz); if (d < bd) { bd = d; best = mp; } });
    if (best) { const m = maqDe(S, best.id); return { id: 'lavand-maq', m: null, rotulo: (m.estado === 'lavando' ? 'pausar ' : m.estado === 'alerta' || m.estado === 'pausa' ? 'retomar ' : 'iniciar ') + (best.tipo === 'secadora' ? 'a secadora ' : 'a lavadora ') + best.id, executar: () => { if (m.estado === 'lavando') { parar(o, best.id); return; } const r = iniciar(o, best.id); KIT.toast(r.ok ? '🧺 ' + best.id + ': ciclo ' + (r.retomado ? 'retomado' : (PROG[r.programa] || {}).rot + ' iniciado (' + Math.round(r.dur) + ' s)') : '⛔ ' + best.id + ': ' + r.erro, r.ok ? 'ok' : 'aviso'); } }; }
    return null;
  }
  const RUN = KIT.criarRuntime({ nome: 'lavand', rotulo: 'Lavanderia', cfg: cfgDe, andar: interior, iniciar: iniciarR, passo, acao, alcance: 30, kMax: () => 0, margem: 0.5, descartar: (R) => { if (R.hud2) { R.hud2.remove(); R.hud2 = null; } } });

  /* ─────────── LAVADORA INDUSTRIAL avulsa ─────────── */
  const RT_UN = new Map();
  function construirUn(P, c) { const L = KIT.local(P, c.T, 0, 0, 0, 0), M = KIT.M(c.engine || { THREE: c.T, _odMats: new Map() }); corpoMaquina(L, M, c.K, 'lavadora', c.T); P.caixa(0.12, 0.25, 0.08, -0.36, 1.2, 0.47, c.K.pintado(0x1d4ed8)); }
  function construirSec(P, c) { const L = KIT.local(P, c.T, 0, 0, 0, 0), M = KIT.M(c.engine || { THREE: c.T, _odMats: new Map() }); corpoMaquina(L, M, c.K, 'secadora', c.T); }
  function construirEmp(P, c) {   /* lavadora embaixo + secadora em cima (kit de empilhamento: trilhos e travas) */
    const M = KIT.M(c.engine || { THREE: c.T, _odMats: new Map() }); corpoMaquina(KIT.local(P, c.T, 0, 0, 0, 0), M, c.K, 'lavadora', c.T); P.caixa(0.12, 0.25, 0.08, -0.36, 1.2, 0.47, c.K.pintado(0x1d4ed8));
    corpoMaquina(KIT.local(P, c.T, 0, 1.44, 0, 0), M, c.K, 'secadora', c.T); [-1, 1].forEach((k) => P.caixa(0.04, 0.03, 0.88, k * 0.44, 1.43, 0, c.K.metal(0x6b7280, 0.5))); [-1, 1].forEach((k) => P.caixa(0.06, 0.08, 0.02, k * 0.44, 1.46, 0.45, c.K.metal(0x6b7280, 0.5)));
  }
  function depoisUn(g0, c) {
    const o = c.obj, ant = RT_UN.get(o.id); if (ant) soltarUn(ant); if (c.wf || !c.engine) return; const T = c.T, K = c.K;
    const R = { id: o.id, obj: o, g: g0, T, eng: c.engine, S: estadoDe(o), tGrava: 0 }; R.mov = {};
    if (o.tipo !== TIPO_SEC) R.mov.L1 = partesMoveis(T, K, g0, 0, 0, 0, 0, 'lavadora', 0.62, 0.9, { eng: c.engine });
    if (o.tipo !== TIPO_UN) R.mov.S1 = partesMoveis(T, K, g0, 0, o.tipo === TIPO_EMP ? 1.44 : 0, 0, 0, 'secadora', 0.48, 0.85, { eng: c.engine });   /* [261ª] secadora avulsa / em cima da lavadora */
    R.disp = (R.mov.L1 || R.mov.S1).disp; RT_UN.set(o.id, R);
  }
  function soltarUn(R) { Object.values(R.mov || {}).forEach((pm) => { try { pm.disp.dispose(); } catch (e) { /* ignora */ } }); RT_UN.delete(R.id); }
  let _tUn = 0;
  function quadroUn(dt0, view, eng) {
    if (!RT_UN.size) return; const ag = performance.now(), dt = Math.min(5, Math.max(0, (ag - (_tUn || ag)) / 1000)); _tUn = ag; RT_UN.forEach((R, id) => { let p = R.g; while (p && p.parent) p = p.parent; if (!R.g.parent || p !== eng.scene) { soltarUn(R); return; } const S = R.S = estadoDe(R.obj), luz = energia(R.obj, S); logica(R.obj, S, dt); aplicar3D(R, S, luz, dt); R.tGrava += dt || 0.016; if (S.sujo && R.tGrava > 3) { R.tGrava = 0; gravar(R.obj, S); } void id; });
  }
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadroUn);
  /* [364ª G] E: abrir/fechar a porta (avulsas: lavadora, secadora, torre; loja: a máquina mais perto da mira) */
  function portaAberta(m) { return m.estado !== 'lavando' && (m.portaManual != null ? !!m.portaManual : (m.estado === 'livre' || m.estado === 'concluido')); }
  function acaoPorta(o, S, m, rot) {
    if (!m || m.estado === 'lavando') return null; const ab = portaAberta(m);
    return { rotulo: (ab ? 'fechar a porta ' : 'abrir a porta ') + rot, executar: () => { m.portaManual = !ab; S.sujo = true; gravar(o, S); } };
  }
  (function regPorta(n) {
    const I = window.Interacao; if (!I || !I.registrar) { if (n < 160) setTimeout(() => regPorta(n + 1), 250); return; } if (I._lav364) return; I._lav364 = true;
    I.registrar({ id: 'lav364-porta', prioridade: 21, alvo(mi, view) {
      const o = mi && mi.obj; if (!o || mi.dist > 2.2) return null;
      /* máquina de lavar doméstica de tambor deitado (frontal / lava e seca): a porta é uma parte móvel, mas mirando o vidro (centro da escotilha)
         o raio passava pelo vidro e pegava o tambor — sem a opção de abrir. Aqui: mirando a frente da máquina, a porta abre/fecha. */
      if (o.tipo === 'maquina-lavar' && /frontal|lava_seca/.test(o.modelo || '') && !mi.movel && mi.raiz && mi.ponto) { const p = mi.raiz.worldToLocal(mi.ponto.clone()), W = +o.largura || 0.6, D = +o.profundidade || 0.6, H = +o.altura || 0.85; if (Math.abs(p.x) > W / 2 - 0.03 || p.z < -D / 2 + 0.05 || p.y > H - 0.13 || p.y < 0.08) return null;   /* frente (vidro → tambor), não a lateral, o topo ou o fundo */
        const OD = window.ObjDet, ab = !!(OD && OD.poseAberta(o, { chave: 'porta:0' }));
        return { rotulo: ab ? 'fechar a porta' : 'abrir a porta', executar: () => { const a = Object.assign({}, o.abertos || {}); a['porta:0'] = !ab; if (I.gravarObj) I.gravarObj(o.id, { abertos: a }); else o.abertos = a; } }; }
      if (AVULSOS.has(o.tipo)) { const R = RT_UN.get(o.id); if (!R) return null; const S = R.S, c = view && view._camera, qi = S.maquinas.length > 1 && c && (c.pitch || 0) < -0.08 ? 2 : 1, m = S.maquinas[qi - 1]; return acaoPorta(o, S, m, m.tipo === 'secadora' ? 'da secadora' : 'da lavadora'); }
      if (o.tipo === TIPO && mi.raiz && mi.ponto) { const R = RUN.RT ? RUN.RT.get(o.id) : null, S = (R && R.S) || estadoDe(o), p = mi.raiz.worldToLocal(mi.ponto.clone()); let best = null, bd = 1.0;
        maquinasPlano(cfgDe(o)).forEach((mp) => { const d = Math.hypot(p.x - mp.x, p.z - mp.z); if (d < bd) { bd = d; best = mp; } }); if (!best) return null; return acaoPorta(o, S, maqDe(S, best.id), (best.tipo === 'secadora' ? 'da secadora ' : 'da lavadora ') + best.id); }
      return null;
    } });
  })(0);
  KIT.acoes.push((view) => {
    if (!view || !view._camera || !RT_UN.size) return null; const c = view._camera;
    for (const R of RT_UN.values()) { const o = R.obj, a = o.angulo || 0, dx = c.x - o.x, dz = c.z - o.y; if (Math.hypot(dx, dz) > 1.6) continue;
      /* torre lava-seca: olhando para cima (pitch < 0) é a secadora de cima; senão a lavadora */
      const qi = R.S.maquinas.length > 1 && (c.pitch || 0) < -0.08 ? 2 : 1, m = R.S.maquinas[qi - 1], nome = m.tipo === 'secadora' ? 'a secadora' : 'a lavadora';
      return { id: 'lavand-un', m: null, rotulo: (m.estado === 'lavando' ? 'pausar ' : 'iniciar ') + nome + (R.S.maquinas.length > 1 ? (qi === 2 ? ' (de cima)' : ' (de baixo — olhe para cima para a secadora)') : ' industrial'), executar: () => { if (m.estado === 'lavando') parar(o, qi); else { const r = iniciar(o, qi); KIT.toast(r.ok ? (m.tipo === 'secadora' ? '🌬️ Secadora: secagem iniciada' : '🧺 Lavadora: ciclo iniciado') : '⛔ ' + r.erro, r.ok ? 'ok' : 'aviso'); } } }; void a; }
    return null;
  });

  /* ─────────── chamado técnico (TroubleshootingEngine → robôs dos serviços urbanos) ─────────── */
  function ganchoChamados() {
    const TE = window.TroubleshootingEngine; if (!TE || !TE.TIPOS || TE.TIPOS.lavanderia) return !!(TE && TE.TIPOS && TE.TIPOS.lavanderia);
    TE.TIPOS.lavanderia = { rotulo: '🧺 Lavanderia parada', prazoH: 4, pontos: 15, bonus: 200, custoTerc: 300, dica: 'Vá à lavanderia: abra o painel no totem (E) e reabasteça sabão/amaciante, desentupa o ralo ou religue o disjuntor; depois retome os ciclos.',
      detectar: (map) => (map.objects || []).filter((o) => (o.tipo === TIPO || AVULSOS.has(o.tipo)) && ESTADO.has(o.id) && ESTADO.get(o.id).maquinas.some((m) => m.estado === 'alerta')).map((o) => { const m = ESTADO.get(o.id).maquinas.find((x) => x.estado === 'alerta'); return { alvoId: o.id, texto: (o.lavCfg && o.lavCfg.nome || 'Lavanderia') + ': ' + m.id + ' parada com ' + m.alerta + ' (' + ALERTAS[m.alerta] + ').' }; }),
      resolvido: (map, c) => { const S = ESTADO.get(c.alvoId); return !S || !S.maquinas.some((m) => m.estado === 'alerta'); },
      corrigir: (map, c) => { const o = (map.objects || []).find((x) => x.id === c.alvoId); if (o) corrigirTudo(o); } };    return true;
  }
  ganchoChamados() || KIT.quando(() => window.TroubleshootingEngine && TroubleshootingEngine.TIPOS, ganchoChamados);

  /* ─────────── estruturas, painel, registro ─────────── */
  KIT.estruturas(TIPO, (o) => { const cf = cfgDe(o), w = cf.W / 2, d = cf.D / 2, out = { paredes: [[-w, -d, w, -d, 0, H, 0.2], [-w, -d, -w, d, 0, H, 0.2], [w, -d, w, d, 0, H, 0.2], [-w, d, -4.5, d, 0, H, 0.15], [-2.5, d, w, d, 0, H, 0.15], [-4.5, d, -2.5, d, 2.6, H, 0.15]], lajes: [{ x: 0, z: 0, w: cf.W, d: cf.D, y: 0.02 }, { x: 0, z: 0, w: cf.W, d: cf.D, y: H + 0.3 }], blocos: [], raio: Math.hypot(cf.W, cf.D) / 2 + 4 };
    maquinasPlano(cf).forEach((m) => { if (m.y === 0) out.blocos.push(m.tipo === 'secadora' ? { x: m.x, z: m.z, w: 0.85, d: 0.9, y0: 0, y1: 1.9 } : { x: m.x, z: m.z, w: 0.95, d: 0.9, y0: 0, y1: 1.42 }); }); return out; });
  function painel(obj) {
    const S = estadoDe(obj), c = cfgDe(obj), luz = energia(obj, S), em = S.maquinas.filter((m) => m.estado === 'lavando').length, al = S.maquinas.filter((m) => m.estado === 'alerta');
    return '<div class="map-panel-section lavand"><div class="map-panel-section-title">🧺 ' + ({ [TIPO_UN]: 'Lavadora industrial', [TIPO_SEC]: 'Secadora industrial', [TIPO_EMP]: 'Torre lava-seca (lavadora + secadora)' }[obj.tipo] || 'Lavanderia comercial') + '</div>'
      + (obj.tipo === TIPO ? '<label class="map-panel-field"><span>Nome</span><input data-l="nome" value="' + KIT.esc(c.nome) + '" maxlength="22"></label>' : '')
      + '<div style="font-size:11px;line-height:1.5">🧴 Sabão: <b>' + Math.round(S.sabao) + ' %</b> · 🌸 Amaciante: <b>' + Math.round(S.amaciante) + ' %</b> · ⚡ ' + (luz ? 'energia ok' : '<b style="color:#ef4444">sem energia</b>') + ' · 🕳️ ralo ' + (S.ralo ? '<b style="color:#ef4444">entupido</b>' : 'ok') + '<br>Em ciclo: ' + em + ' · Alertas: ' + (al.length ? al.map((m) => m.id + ' ' + m.alerta).join(', ') : 'nenhum') + ' · Ciclos: ' + S.ciclos + '<br>Elétrica: lavadora 9 kW / secadora 6 kW, 380 V trifásico (R, S, T). Água: entrada pressurizada (rede/ETA). Esgoto: caixa de retenção → PV da rua → ETE.</div>' + (obj.tipo === TIPO ? KIT.htmlInfra(obj) : '')
      + '<div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:4px">' + (obj.tipo === TIPO ? '<button class="btn sm primary" data-l-ok>Aplicar nome</button>' : '') + '<button class="btn sm" data-l-ini>▶ Iniciar ' + (obj.tipo === TIPO ? 'próxima livre' : 'ciclo') + '</button><button class="btn sm" data-l-abs>🧴 Reabastecer</button><button class="btn sm" data-l-cor>🔧 Corrigir alertas</button></div></div>';
  }
  function wire(panel, obj, ctx, salvar) {
    const q = (s) => panel.querySelector('.lavand ' + s); if (!q('[data-l-ini]')) return;
    if (q('[data-l-ok]')) q('[data-l-ok]').addEventListener('click', () => salvar({ lavCfg: Object.assign({}, obj.lavCfg || {}, { nome: q('[data-l="nome"]').value.trim() || 'LAVANDERIA 24h' }) }));
    q('[data-l-ini]').addEventListener('click', () => { const r = iniciar(obj); KIT.toast(r.ok ? '🧺 ' + r.id + ' iniciada' : '⛔ ' + r.erro, r.ok ? 'ok' : 'aviso'); });
    q('[data-l-abs]').addEventListener('click', () => { const S = estadoDe(obj); S.sabao = 100; S.amaciante = 100; S.sujo = true; KIT.toast('🧴 Insumos reabastecidos (100 %).'); });
    q('[data-l-cor]').addEventListener('click', () => { corrigirTudo(obj); KIT.toast('🔧 Alertas corrigidos: insumos cheios, ralo desentupido, disjuntor religado.'); });
  }
  /* [262ª] rack 12U de parede com patch panel 24p, switch 24p e nobreak — objetos de rede do app, companheiros da loja (KitRedeReal) */
  if (window.KitRedeReal) KitRedeReal.registrar(TIPO, (o) => { const cf = cfgDe(o); return { nome: cf.nome, rack: { lx: -cf.W / 2 + 0.2 + 0.245, lz: 0.85, yaw: Math.PI / 2, elev: 1.0, us: 12, prof: 450 }, sw: { nome: 'Switch 24p', hostname: 'SW-LAVANDERIA' }, cordoes: 6 }; });
  KIT.registrarTipo(TIPO, { rotulo: 'Lavanderia comercial', categoria: 'cidade', perfil: { w: 14, d: 10, h: 4.5, y0: 0, color: 0xe0f2fe }, icone: '<rect x="4" y="2" width="16" height="20" rx="2"/><circle cx="12" cy="13" r="5"/><path d="M8 6h2M14 6h2"/>',
    od: { rotulo: 'Lavanderia comercial', padrao: 'loja', naoApoio: true, semEmpilhar: true, painelExtra: painel, wireExtra: wire, modelos: { loja: { rotulo: 'Lavanderia 24h — 6 lavadoras + 6 secadoras', info: 'Objeto único: interior montado só perto', w: 14, d: 10, h: 4.5, build: construir, depois: RUN.depois, colisores: (W, D) => [[0, -D / 2 + 0.1, W, 0.2, H], [-W / 2 + 0.1, 0, 0.2, D, H], [W / 2 - 0.1, 0, 0.2, D, H], [0, D / 2 - 0.1, W, 0.2, H]] } } } });
  KIT.registrarTipo(TIPO_UN, { rotulo: 'Lavadora industrial', categoria: 'eletro', especial: true, perfil: { w: 0.95, d: 0.9, h: 1.42, y0: 0, color: 0xc0c6cc }, icone: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="13" r="4"/><path d="M8 6h5"/>',
    od: { rotulo: 'Lavadora industrial', padrao: 'f10', painelExtra: painel, wireExtra: wire, modelos: { f10: { rotulo: 'Lavadora industrial de abertura frontal 10 kg (380 V)', w: 0.95, d: 0.9, h: 1.42, build: construirUn, depois: depoisUn } } } });
  /* [261ª] secadora da lavanderia e torre lava-seca como objetos à parte (categoria 🔌 Eletrodomésticos) */
  KIT.registrarTipo(TIPO_SEC, { rotulo: 'Secadora industrial (lavanderia)', categoria: 'eletro', especial: true, perfil: { w: 0.9, d: 0.85, h: 0.92, y0: 0, color: 0xcbd5e1 }, icone: '<rect x="5" y="5" width="14" height="15" rx="2"/><circle cx="12" cy="13" r="4"/>',
    od: { rotulo: 'Secadora industrial', padrao: 'g6', painelExtra: painel, wireExtra: wire, modelos: { g6: { rotulo: 'Secadora industrial de tambor rotativo, 6 kW (90 × 85 × 92 cm) — empilhável', w: 0.9, d: 0.85, h: 0.92, build: construirSec, depois: depoisUn } } } });
  KIT.registrarTipo(TIPO_EMP, { rotulo: 'Torre lava-seca (lavadora + secadora empilhada)', categoria: 'eletro', especial: true, perfil: { w: 0.95, d: 0.9, h: 2.36, y0: 0, color: 0xe5e7eb }, icone: '<rect x="6" y="2" width="12" height="20" rx="1"/><circle cx="12" cy="7" r="2.5"/><circle cx="12" cy="16" r="3"/>',
    od: { rotulo: 'Torre lava-seca', padrao: 'torre', painelExtra: painel, wireExtra: wire, modelos: { torre: { rotulo: 'Lavadora industrial 10 kg + secadora 6 kW empilhadas (95 × 90 × 236 cm)', w: 0.95, d: 0.9, h: 2.36, build: construirEmp, depois: depoisUn } } } });
  /* [249ª] "Na documentação da lavanderia coloque mais detalhes." — seções: O que é, Como usar, O que faz (o ciclo), O que pode fazer, Teclas,
   * Medidas e Como foi feito (campos r, u, faz, pode, teclas, m, f de js/objdocs.js). */
  const docs = {
    r: 'Lavanderia comercial de autoatendimento ("lavanderia 24h"), montada como um objeto só. Por fora: fachada de vidro com porta automática, letreiro iluminado e toldo. Por dentro: 6 lavadoras industriais de abertura frontal (10 kg) e 6 secadoras em 3 torres de 2, mesas de dobra com roupas, carrinhos, bancos de espera, TV, totem de pagamento, quadro elétrico trifásico com porta e disjuntores, tanques de sabão líquido e de amaciante com nível visível e bomba dosadora, rack de rede e ar-condicionado. A água chega pressurizada pela rede da cidade (hidrômetro na calçada → tubo azul → barrilete atrás das lavadoras) e a água servida sai pelas mangueiras de descarga → canaleta com grelha no piso → caixa de retenção de fiapos → caixa de inspeção → ramal até o poço de visita da rua, que leva à estação de tratamento de esgoto (ETE).',
    u: 'Coloque pelo catálogo: Cidade › Lavanderia comercial (ou, só as máquinas, 🔌 Eletrodomésticos › Lavadora industrial, Secadora industrial e Torre lava-seca). No "Ver em 3D", entre pela porta automática. Diante de uma máquina, E inicia o ciclo (programa Normal), e outro E pausa ou retoma. No totem de pagamento, E abre o painel da loja: escolher o programa (Rápido, Normal, Pesado ou Secagem) e iniciar qualquer máquina, ver o tempo e a fase de cada uma, reabastecer sabão e amaciante, ligar/desligar o disjuntor geral e simular ou desentupir o ralo. No quadro elétrico, E abre a porta e liga/desliga os disjuntores (geral trifásico, iluminação, ar-condicionado e máquinas/tomadas). O painel de propriedades do objeto (no 2D ou no 3D) mostra os níveis dos insumos, a energia, o ralo e os ciclos concluídos.',
    faz: [
      'Ciclo da lavadora, mostrado no display de 7 segmentos (tempo restante mm:ss + fase): ENCHER (enche de água, tambor devagar) → LAVAR (dosa 2,5 % do tanque de sabão; o tambor gira alternando de sentido a cada 6 s) → ENXÁGUE (dosa 1,5 % do tanque de amaciante e descarrega a água no ralo) → CENTRIFUGAR (tambor em alta rotação) → FIM (bipe).',
      'Secadora: fase SECAR com o tambor girando contínuo, sem água nem insumos.',
      'Programas: Rápido 60 s, Normal 120 s, Pesado 180 s e Secagem 90 s (tempos de demonstração, contados em tempo real — não dependem do FPS).',
      'Alerta E-01 — sem sabão: na hora da dosagem o tanque está abaixo de 2 %; a máquina trava no início da lavagem.',
      'Alerta E-02 — sem amaciante: tanque abaixo de 1 % na hora do enxágue.',
      'Alerta E-03 — ralo entupido: a máquina não consegue descarregar; a água empoça no piso (poça reflexiva que cresce) e o ciclo para antes do enxágue.',
      'Alerta E-04 — sem energia: disjuntor geral desligado, circuito das máquinas desligado no quadro, ou a loja sem energia da cidade.',
      'Cada alerta abre um chamado técnico ("Lavanderia parada"); os robôs dos serviços urbanos vão até a loja e corrigem: reabastecem, desentopem o ralo ou religam o disjuntor. Corrigido o problema, a máquina retoma de onde parou.',
      'Redes da cidade: a loja é consumidora de água (cerca de 30 L por kg de roupa, 14 ciclos por dia por lavadora de 10 kg), de energia (380 V trifásico) e de internet (o totem e a TV mostram "SEM REDE" se faltar); o esgoto entra na rede urbana com retorno de 90 % da água, ramal DN 150 e caixa de retenção de fiapos antes da caixa de inspeção.',
      'O estado (insumos, disjuntor, ralo, ciclos, cada máquina) fica gravado no próprio objeto e continua valendo mesmo com o interior descartado (câmera longe).',
    ],
    pode: [
      'Iniciar, pausar e retomar cada máquina, escolhendo o programa.',
      'Reabastecer sabão e amaciante (0 a 100 %) e acompanhar o nível nos tanques e no painel.',
      'Desligar e religar disjuntores no quadro para ver as máquinas pararem com E-04.',
      'Entupir e desentupir o ralo para ver a poça e o alerta E-03.',
      'Comandar tudo por script: Lavanderia.iniciar(id, maquina, programa), Lavanderia.parar(id, maquina), Lavanderia.estado(id), Lavanderia.abastecer(id, "sabao" | "amaciante", pct), Lavanderia.disjuntor(id, ligado), Lavanderia.entupir(id), Lavanderia.desentupir(id), Lavanderia.corrigir(id) e Lavanderia.esgoto(id) (litros por dia, vazões, DN do ramal e destino, usados pelas redes de água e esgoto). A máquina é indicada pelo número (1 a 6 = lavadoras L1 a L6; 7 a 12 = secadoras S1 a S6) ou pelo nome ("L3", "S2"); o programa é "rapido", "normal" ou "pesado" (a secadora usa sempre a secagem).',
    ],
    teclas: ['E diante de uma máquina: iniciar / pausar / retomar', 'E no totem: painel da loja', 'E no quadro elétrico: abrir a porta e mexer nos disjuntores'],
    m: 'Loja de 14 × 10 m, pé-direito de 4,2 m (forro a 3,6 m). Lavadora industrial de abertura frontal: 95 × 90 × 142 cm, 10 kg de roupa seca, 9 kW em 380 V trifásico. Secadora: 90 × 85 × 92 cm, 6 kW, empilhada em torres de 2. Corrente por fase no quadro: I = P / (√3 × 380 V × 0,92) — cerca de 15 A por lavadora e 10 A por secadora. Água: cerca de 30 L por kg de roupa (300 L por ciclo de 10 kg). Esgoto: coeficiente de retorno 0,9, K1 × K2 = 1,8, ramal DN 150 mm com caixa de retenção de fiapos. Insumos por ciclo de lavagem: 2,5 % do tanque de sabão e 1,5 % do de amaciante.',
    f: 'Arquivo js/objetos/od-lavanderia.js, sobre o kit de edifícios (window.Kit, em js/objetos/od-estacionamento.js), o mesmo do estacionamento e do residencial. Por fora, a loja é fundida por material (poucas chamadas de desenho). O interior só é montado com a câmera a menos de 30 m e é descartado quando ela se afasta; as partes que se mexem ficam separadas da fusão: tambores, displays (CanvasTexture redesenhada só quando o texto muda), níveis dos tanques, poça, porta do quadro e alavancas dos disjuntores. A lógica das máquinas roda a cada quadro em tempo real e é gravada em obj.lavanderia; os alertas viram chamados do TroubleshootingEngine, atendidos pela equipe de serviços urbanos. As ligações com água, esgoto, energia e rede usam os sistemas da cidade (AguaUrbana, rede de esgoto urbana, rede elétrica e de dados).',
  };
  KIT.docs(TIPO, docs); KIT.docs(TIPO_UN, { r: 'Lavadora industrial de abertura frontal (10 kg, 9 kW, 380 V trifásico), avulsa: tambor que gira conforme a fase, display de 7 segmentos com tempo e fase e a mesma lógica da lavanderia comercial (sabão e amaciante próprios, alertas E-01 a E-04).', u: 'Catálogo › 🔌 Eletrodomésticos › Lavadora industrial. E perto dela inicia, pausa ou retoma o ciclo; o painel de propriedades mostra os insumos e os alertas e tem Reabastecer e Corrigir. Por script: Lavanderia.iniciar(id, 1).', faz: docs.faz, pode: docs.pode, teclas: docs.teclas.slice(0, 1), m: docs.m, f: docs.f });
  KIT.docs(TIPO_SEC, { r: 'Secadora industrial da lavanderia comercial (tambor rotativo, 6 kW), avulsa: tambor que gira contínuo, display de 7 segmentos (SECAR) e a mesma lógica da loja (alerta E-04 sem energia).', u: 'Catálogo › 🔌 Eletrodomésticos › Secadora industrial. E perto dela inicia, pausa ou retoma a secagem (90 s).', m: '90 × 85 × 92 cm, 6 kW, 380 V; empilhável.' });   /* [261ª] */
  KIT.docs(TIPO_EMP, { r: 'Torre lava-seca: lavadora industrial de 10 kg com a secadora de 6 kW empilhada em cima (kit de empilhamento com trilhos e travas), cada uma com o seu tambor e display.', u: 'Catálogo › 🔌 Eletrodomésticos › Torre lava-seca. E perto dela inicia/pausa a lavadora; olhando para cima, a secadora.', m: '95 × 90 × 236 cm (lavadora 142 cm + secadora 92 cm + kit).' });
  /* [248ª] dados de esgoto/água para as redes da cidade (Lavanderia.esgoto(obj)): 30 L/kg de roupa, 14 ciclos/dia por lavadora de 10 kg,
   *  retorno C = 0,9 (quase toda a água volta ao esgoto), K1·K2 = 1,8; ramal DN 150 com CAIXA DE RETENÇÃO de fiapos antes da caixa de inspeção */
  function esgoto(o) {
    const un = AVULSOS.has(o.tipo), nL = un ? (o.tipo === TIPO_SEC ? 0 : 1) : 6, kg = nL * 10 * 14, litros = kg * 30 + (un ? 0 : 400), md = litros / 86400, cf = cfgDe(o), S = ESTADO.get(o.id), drenando = S ? S.maquinas.filter((m) => m.tipo === 'lavadora' && m.estado === 'lavando' && m.prog >= 0.55).length : 0;
    return { lavadoras: nL, secadoras: un ? (o.tipo === TIPO_UN ? 0 : 1) : 6, kgRoupaDia: kg, litrosDia: litros, populacao: Math.round(litros / 200), consumoLpd: 200, retorno: 0.9, aguaLs: +md.toFixed(4), aguaMaxHoraLs: +(md * 1.8).toFixed(4), vazaoRedeLs: +(md * 0.9 * 1.8).toFixed(4), vazaoInstantaneaLs: +(drenando * 0.6).toFixed(2),
      uhc: nL * 3 + (un ? 0 : 6 + 1 + 2), dnRamal: un ? 100 : 150, caixaRetencao: !un, ramalPredial: un ? 'DN 75 (ao ralo do local)' : 'DN 150', destino: 'Canaleta → caixa de retenção de fiapos → caixa de inspeção → PV da rua → ETE',
      saida: un ? null : { lx: -cf.W / 2 - 0.6, lz: -cf.D / 2 + 1.25 }, hidrometro: un ? null : { lx: -cf.W / 2 - 0.5, lz: cf.D / 2 - 0.6 } };
  }
  KIT.instalacoes(TIPO, { cfg: cfgDe, andares: () => [0], circuitos: () => CIRC_LAV, tensao: '380/220 V trifásico (R, S, T)', rack: CIRC_LAV.esc[2],
    especial: (o, key) => (key === 'M|*' ? estadoDe(o).disjuntor : null), especialSet: (o, key, v) => { if (key !== 'M|*') return false; const S = estadoDe(o); S.disjuntor = !!v; S.sujo = true; return true; } });
  KIT.consumidor(TIPO, (o) => { const S = estadoDe(o); if (!S.disjuntor || o.ligado === false) return 0;   /* (não consulta a energia da cidade: a demanda não pode depender do próprio atendimento) */ return S.maquinas.filter((m) => m.estado === 'lavando').reduce((a, m) => a + POT[m.tipo], 0) + (KIT.energ(o, 0, 'ilum') ? 1500 : 0) + (KIT.energ(o, 0, 'ac') ? 5000 : 0) + 600; });
  [TIPO_UN, TIPO_SEC, TIPO_EMP].forEach((t) => KIT.consumidor(t, (o) => { const S = estadoDe(o); return S.maquinas.filter((m) => m.estado === 'lavando').reduce((a, m) => a + POT[m.tipo], 0) || 40; }));   /* [261ª] */
  const objDe = (id) => { const m = KIT.mapa(); return (m && (m.objects || []).find((o) => o.id === id)) || (RUN.RT.get(id) || RT_UN.get(id) || {}).obj || null; };
  window.Lavanderia = {
    esgoto: (idOuObj) => { const o = typeof idOuObj === 'object' ? idOuObj : objDe(idOuObj); return o ? esgoto(o) : null; },   /* [249ª] dados de água e esgoto (documentado) */
    iniciar: (id, maquina, programa) => { const o = objDe(id); return o ? iniciar(o, maquina, programa) : { ok: false, erro: 'objeto não encontrado' }; },
    parar: (id, maquina) => { const o = objDe(id); return o ? parar(o, maquina) : false; },
    estado: (id) => { const o = objDe(id); if (!o) return null; const S = estadoDe(o); return { sabao: S.sabao, amaciante: S.amaciante, disjuntor: S.disjuntor, energia: energia(o, S), ralo: S.ralo, poca: S.poca, ciclos: S.ciclos, maquinas: S.maquinas.map((m) => ({ id: m.id, tipo: m.tipo, estado: m.estado, fase: m.estado === 'lavando' ? fase(m) : null, prog: +m.prog.toFixed(3), restante: Math.ceil((1 - m.prog) * m.dur), alerta: m.alerta })) }; },
    abastecer: (id, insumo, pct) => { const o = objDe(id); if (!o) return false; const S = estadoDe(o); if (insumo !== 'sabao' && insumo !== 'amaciante') return false; S[insumo] = cl(pct == null ? 100 : +pct, 0, 100); S.sujo = true; return true; },
    disjuntor: (id, on) => { const o = objDe(id); if (!o) return false; const S = estadoDe(o); S.disjuntor = on !== false; S.sujo = true; return true; },
    entupir: (id) => { const o = objDe(id); if (!o) return false; estadoDe(o).ralo = true; return true; },
    desentupir: (id) => { const o = objDe(id); if (!o) return false; const S = estadoDe(o); S.ralo = false; return true; },
    corrigir: (id) => { const o = objDe(id); if (o) corrigirTudo(o); return !!o; },
    ALERTAS, PROG, POT, RT: RUN.RT, RT_UN, logica, estadoDe, esgoto, CIRC: CIRC_LAV,
  };
})();
