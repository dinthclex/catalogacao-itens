/* js/core/SecurityManager.js — [162ª rodada, 05/10/2026] Motor lógico da segurança: alarme, sensores e controle de acesso (window.SecurityManager).
 *
 * Pedido (prompt 9):
 *   - "sensores de presença/movimento (feixe de teto ou abertura de porta/janela), com linha/pirâmide de detecção invisível por padrão e visível
 *     com isDebugMode";
 *   - "estados DISARMED, ARMED e TRIGGERED: sensor detecta movimento com o sistema ARMED → TRIGGERED: bipes, LEDs físicos de câmeras e sirenes
 *     piscando em vermelho (material.emissive) e notificação imediata no software de CFTV da guarita destacando a câmera do cômodo violado";
 *   - "Controle de acesso: catracas, fechaduras eletromagnéticas e leitores biométricos [...] simular a passagem de crachá/biometria → busca no grafo
 *     de redes até o Servidor de Autenticação (se houver); autenticado → Tween.js gira os braços da catraca ou abre a porta";
 *   - "falha fechada: sem energia a catraca trava";
 *   - "serialize()/deserialize(): links IP das câmeras, estado do alarme, permissões de acesso, portas do switch ocupadas pelos cabos de segurança".
 *
 * DETECÇÃO (sensor IVP: 12 m, 90°): a cada passo do relógio (~2×/s, não por quadro) cada sensor procura ALVOS QUE SE MEXERAM
 *   (o usuário andando no 3D, carros e robôs do mapa) dentro do setor: distância ≤ alcance, ângulo horizontal ≤ metade da abertura, mesmo andar e
 *   linha de visada livre (nenhuma parede do mapa cortando o segmento sensor→alvo — o infravermelho passivo não atravessa parede).
 *   Sensor magnético: vinculado à porta/janela mais próxima (≤ 1,2 m); dispara quando ela abre.
 * ESTADOS: DISARMED → (armar) ARMING (tempo de saída, padrão 10 s) → ARMED → (detecção) TRIGGERED → (desarmar com a senha) DISARMED.
 *   A sirene toca por até 4 min (tempo típico das centrais) e os LEDs piscam enquanto disparado.
 * ACESSO: usuários com crachá (RFID) e/ou digital; permissão por dispositivo ou "todas". Se existir um Servidor de autenticação no mapa, a catraca/
 *   leitor PRECISA alcançá-lo pela rede (mesma BFS do ping); sem servidor, vale a lista local do equipamento (as catracas guardam milhares de digitais).
 *   Catraca sem energia: modo de falha configurável — "fechada" (padrão pedido: trava) ou "liberada" (braço livre). Eletroímã sem energia: abre
 *   (fail-safe — exigência de rota de fuga; é assim que a FE 20150 funciona).
 *
 * DADOS: map.seguranca = { alarme:{ estado, desde, senha, atrasoSaida }, usuarios:[{ id, nome, cracha, digital, permitido:'todas'|[ids], ativo }],
 *   eventos:[…últimos 200], acessos:[…últimos 200], placas:[…] (cancela, ver GateManager) }; obj.acesso = { falha:'fechada'|'liberada' } (catraca).
 */
(function () {
  'use strict';
  const IT = () => window.InfraTipos, IR = () => window.InfraRede, NM = () => window.NetworkManager, TM = () => window.TimeManager, CE = () => window.CameraEngine;
  const ESTADOS = { DISARMED: 'DISARMED', ARMING: 'ARMING', ARMED: 'ARMED', TRIGGERED: 'TRIGGERED' };
  const ROT = { DISARMED: 'Desarmado', ARMING: 'Armando (tempo de saída)', ARMED: 'Armado', TRIGGERED: 'DISPARADO' };
  const SENSOR = { sensor_ivp: { alcance: 12, abertura: 90 } };
  const RAD = Math.PI / 180;
  const USUARIOS_PADRAO = [
    { id: 'u1', nome: 'Ana Souza (TI)', cracha: '000123', digital: true, permitido: 'todas', ativo: true },
    { id: 'u2', nome: 'Bruno Lima (Portaria)', cracha: '000245', digital: true, permitido: 'todas', ativo: true },
    { id: 'u3', nome: 'Visitante temporário', cracha: '900001', digital: false, permitido: [], ativo: true },
  ];

  /** Segmentos (x1,z1)-(x2,z2) se cruzam? (teste de linha de visada contra as paredes) */
  function cruza(a, b, c, d) {
    const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
    const d1 = o(c, d, a), d2 = o(c, d, b), d3 = o(a, b, c), d4 = o(a, b, d);
    return ((d1 > 0) !== (d2 > 0)) && ((d3 > 0) !== (d4 > 0));
  }

  const SecurityManager = {
    ESTADOS, ROT,
    _alvosAnt: new Map(), _dispTempo: 0, _ouvintes: [],
    on(fn) { this._ouvintes.push(fn); return () => { const i = this._ouvintes.indexOf(fn); if (i >= 0) this._ouvintes.splice(i, 1); }; },
    _emitir(ev) { this._ouvintes.forEach((fn) => { try { fn(ev); } catch (e) { /* ignora */ } }); try { window.dispatchEvent(new CustomEvent('seguranca', { detail: ev })); } catch (e) { /* ignora */ } },
    mapa() { return IT().mapaAtivo(); },
    /** map.seguranca com os padrões (mesmo objeto nas cópias 2D/3D). */
    dados(map) {
      map = map || this.mapa(); if (!map) return null;
      const outro = IT().mapas().find((m) => m !== map && m.id === map.id && m.seguranca); if (outro && !map.seguranca) map.seguranca = outro.seguranca;
      const d = map.seguranca = map.seguranca || {};
      d.alarme = Object.assign({ estado: 'DISARMED', desde: Date.now(), senha: '1234', atrasoSaida: 10 }, d.alarme || {});
      if (!Array.isArray(d.usuarios)) d.usuarios = USUARIOS_PADRAO.map((u) => Object.assign({}, u));
      if (!Array.isArray(d.eventos)) d.eventos = []; if (!Array.isArray(d.acessos)) d.acessos = [];
      IT().mapas().forEach((m) => { if (m.id === map.id) m.seguranca = d; });
      return d;
    },
    salvar(map) { IT().salvar(map || this.mapa()); },
    _log(lista, item, max) { lista.unshift(Object.assign({ t: Date.now(), hora: TM() ? TM().horaTexto() : '' }, item)); if (lista.length > (max || 200)) lista.length = max || 200; },
    estado() { const d = this.dados(); return d ? d.alarme.estado : 'DISARMED'; },

    // ─────────────── central de alarme ───────────────
    centralOk(map) { const c = (map.objects || []).filter((o) => o.tipo === 'alarme_central'); if (!c.length) return { ok: false, motivo: 'Nenhuma central de alarme no mapa.' }; const e = IR().energizado(map, c[0]); return e.ok ? { ok: true, central: c[0], bateria: e.fonte === 'bateria' } : { ok: false, motivo: 'Central sem energia: ' + e.motivo }; },
    armar(senha) {
      const map = this.mapa(), d = this.dados(map); if (!d) return { ok: false };
      const c = this.centralOk(map); if (!c.ok) return c;
      if (senha != null && String(senha) !== String(d.alarme.senha)) return { ok: false, motivo: 'Senha incorreta.' };
      d.alarme.estado = 'ARMING'; d.alarme.desde = Date.now(); this._alvosAnt.clear();
      this._log(d.eventos, { tipo: 'armar', texto: 'Sistema armando — saída em ' + d.alarme.atrasoSaida + ' s' }); this.salvar(map); this._emitir({ tipo: 'estado', estado: 'ARMING' });
      return { ok: true };
    },
    desarmar(senha) {
      const map = this.mapa(), d = this.dados(map); if (!d) return { ok: false };
      if (senha != null && String(senha) !== String(d.alarme.senha)) { this._log(d.eventos, { tipo: 'senha', texto: 'Tentativa de desarme com senha incorreta' }); return { ok: false, motivo: 'Senha incorreta.' }; }
      d.alarme.estado = 'DISARMED'; d.alarme.desde = Date.now(); d.alarme.violados = []; this._sirene(false);
      this._log(d.eventos, { tipo: 'desarmar', texto: 'Sistema desarmado' }); this.salvar(map); this._emitir({ tipo: 'estado', estado: 'DISARMED' });
      return { ok: true };
    },
    /** Disparo: TRIGGERED, sirene, LEDs, evento no CFTV com as câmeras do cômodo violado. */
    disparar(sensor, motivo) {
      const map = this.mapa(), d = this.dados(map); if (d.alarme.estado === 'TRIGGERED') { if (!(d.alarme.violados || []).includes(sensor.id)) d.alarme.violados.push(sensor.id); return; }
      d.alarme.estado = 'TRIGGERED'; d.alarme.desde = Date.now(); d.alarme.violados = [sensor.id];
      const cams = this.camerasDoSensor(map, sensor).map((o) => o.id); d.alarme.cameras = cams;
      const comodo = this.comodoDe(map, sensor);
      this._log(d.eventos, { tipo: 'disparo', texto: '🚨 DISPARO: ' + (sensor.nome || 'sensor') + (comodo ? ' (' + comodo + ')' : '') + ' — ' + motivo, sensorId: sensor.id, cameras: cams });
      this._sirene(true); this.salvar(map); this._emitir({ tipo: 'disparo', sensor, cameras: cams, comodo });
      if (window.InfraUI) InfraUI.toast('🚨 ALARME DISPARADO — ' + (sensor.nome || 'sensor') + (comodo ? ' (' + comodo + ')' : ''), 'error', 5000);
    },
    comodoDe(map, o) { const cs = (map.eletrica && map.eletrica.comodos) || [], N = window.EletricaNucleo; if (!N) return ''; const c = cs.find((c2) => (window.Mapping && Mapping.noAndarDe ? Mapping.noAndarDe(c2, o) : (c2.piso || 0) === (o.piso || 0)) && new N.RoomZone(c2).isDeviceInside({ x: o.x, y: o.y })); return c ? c.rotulo : ''; },
    /** Câmeras que "cobrem" o sensor: mesmo cômodo; senão as que têm o sensor dentro do campo de visão (≤ 25 m). */
    camerasDoSensor(map, s) {
      const cams = CE() ? CE().cameras(map) : [], N = window.EletricaNucleo, cs = (map.eletrica && map.eletrica.comodos) || [];
      const cm = N && cs.find((c) => (window.Mapping && Mapping.noAndarDe ? Mapping.noAndarDe(c, s) : (c.piso || 0) === (s.piso || 0)) && new N.RoomZone(c).isDeviceInside({ x: s.x, y: s.y }));
      let r = cm ? cams.filter((c) => new N.RoomZone(cm).isDeviceInside({ x: c.x, y: c.y })) : [];
      if (!r.length) r = cams.filter((c) => {   // sem cômodo: câmeras a ≤ 25 m com o sensor dentro do campo de visão horizontal
        const dx = s.x - c.x, dz = s.y - c.y, d = Math.hypot(dx, dz); if (d > 25) return false; if (d < 3) return true;
        const spec = CE().spec(c), dd = CE().dados(c), rot = (window.objAnguloToRotY ? objAnguloToRotY(c.angulo) : -(c.angulo || 0)) - dd.pan * RAD;
        return (dx * Math.sin(rot) + dz * Math.cos(rot)) / d >= Math.cos((spec.fov * RAD) / 2);
      });
      return r;
    },
    camerasEmAlerta() { const d = this.dados(); return new Set(d && d.alarme.estado === 'TRIGGERED' ? (d.alarme.cameras || []) : []); },

    // ─────────────── sirene (Web Audio, mesmo contexto de js/audio.js) ───────────────
    _sirene(on) {
      clearInterval(this._tSir); this._tSir = null; if (!on) return;
      const A = window.AudioFX; if (A && A._ensureUnlockListeners) A._ensureUnlockListeners(); const ini = Date.now();
      let alto = false;
      this._tSir = setInterval(() => {
        if (this.estado() !== 'TRIGGERED' || Date.now() - ini > 240000) { clearInterval(this._tSir); this._tSir = null; return; }   // sirene: até 4 min
        const map = this.mapa(); if (!map || !(window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(map, 'sensor_ivp', 'sensor_magnetico', 'alarme_central', 'catraca', 'fechadura_eletroima') : (map.objects || [])).some((o) => o.tipo === 'sirene' || o.tipo === 'alarme_central')) return;
        if ((this.dados(map).alarme.mudo)) return;
        const ctx = A && A._ctx; if (!ctx || ctx.state !== 'running') return;
        alto = !alto; const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'square'; o.frequency.value = alto ? 1350 : 950;
        g.gain.setValueAtTime(0.0001, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.08, ctx.currentTime + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.32);
        o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.34);
      }, 380);
    },

    // ─────────────── detecção (passo do relógio) ───────────────
    /** Alvos móveis: o usuário (câmera do 3D, se não estiver dentro de um carro), carros e robôs. */
    _alvos(map) {
      const out = [], v = window.View3D, alt = map.alturaPiso || 2.8;
      if (v && v._running && v._map && v._map.id === map.id && v._camera && !v._carroControlado) out.push({ id: '_usuario', nome: 'Pessoa', x: v._camera.x, z: v._camera.z, y: v._camera.y - 0.8, piso: Math.max(0, Math.floor((v._camera.y - 0.1) / alt)) });
      (map.objects || []).forEach((o) => { if (o.tipo === 'carro' || /^robo/.test(o.tipo || '')) out.push({ id: o.id, nome: o.nome || o.tipo, x: o.x, z: o.y, y: (o.piso || 0) * alt + (+o.elevacao || 0) + 0.6, piso: (window.Mapping && Mapping.andarEfetivo ? Mapping.andarEfetivo(o) : (o.piso || 0)) }); });
      return out;
    },
    /** O sensor IVP enxerga o ponto (alcance, setor de 90°, mesmo andar, sem parede no caminho)? */
    sensorVe(map, s, p) {
      const spec = SENSOR[s.tipo] || SENSOR.sensor_ivp, alt = map.alturaPiso || 2.8;
      if ((p.piso || 0) !== (window.Mapping && Mapping.andarEfetivo ? Mapping.andarEfetivo(s) : (s.piso || 0))) return false;
      const dx = p.x - s.x, dz = p.z - s.y, d = Math.hypot(dx, dz); if (d > spec.alcance || d < 0.15) return false;
      const rot = window.objAnguloToRotY ? objAnguloToRotY(s.angulo) : -(s.angulo || 0);
      const fx = Math.sin(rot), fz = Math.cos(rot);   // frente local (+z) no mundo
      const cosA = (dx * fx + dz * fz) / d; if (cosA < Math.cos((spec.abertura / 2) * RAD)) return false;
      const sy = (s.piso || 0) * alt + (+s.elevacao || 2.2); if (p.y > sy + 0.3) return false;
      const a = [s.x, s.y], b = [p.x, p.z];
      return !(map.walls || []).some((w) => (window.Mapping && Mapping.noAndarDe ? Mapping.noAndarDe(w, s) : (w.piso || 0) === (s.piso || 0)) && cruza(a, b, [w.x1, w.y1], [w.x2, w.y2]));
    },
    portaDoSensor(map, s) {
      let best = null; [...(map.portas || []), ...(map.janelas || [])].forEach((el) => { const pos = window.Mapping && Mapping.resolveDoorWindowPos ? Mapping.resolveDoorWindowPos(map, el) : el; const d = Math.hypot(pos.x - s.x, pos.y - s.y); if (d <= 1.2 && (!best || d < best.d)) best = { el, d }; });
      return best && best.el;
    },
    passo() {
      const map = this.mapa(); if (!map || !(window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(map, 'sensor_ivp', 'sensor_magnetico', 'alarme_central', 'catraca', 'fechadura_eletroima') : (map.objects || [])).some((o) => o.tipo === 'sensor_ivp' || o.tipo === 'sensor_magnetico' || o.tipo === 'alarme_central' || o.tipo === 'catraca' || o.tipo === 'fechadura_eletroima')) return;
      const d = this.dados(map), al = d.alarme;
      if (al.estado === 'ARMING' && Date.now() - al.desde >= al.atrasoSaida * 1000) { al.estado = 'ARMED'; al.desde = Date.now(); this._log(d.eventos, { tipo: 'armado', texto: 'Sistema ARMADO' }); this._emitir({ tipo: 'estado', estado: 'ARMED' }); this.salvar(map); }
      this._fechaduras(map);
      // movimento: posições do passo anterior
      const alvos = this._alvos(map), moveu = alvos.filter((p) => { const a = this._alvosAnt.get(p.id); this._alvosAnt.set(p.id, p); return a && Math.hypot(a.x - p.x, a.z - p.z) > 0.05; });
      const central = this.centralOk(map);
      (map.objects || []).forEach((s) => {
        if (s.tipo === 'sensor_ivp') { const v = moveu.find((p) => this.sensorVe(map, s, p)); s._detectando = !!v; if (v && al.estado === 'ARMED' && central.ok) this.disparar(s, 'movimento (' + v.nome + ')'); }
        else if (s.tipo === 'sensor_magnetico') { const el = this.portaDoSensor(map, s), aberta = !!(el && (el.aberta || (el.anguloAbertura || 0) > 3)); s._detectando = aberta; if (aberta && al.estado === 'ARMED' && central.ok) this.disparar(s, 'abertura de ' + (map.portas && map.portas.indexOf(el) >= 0 ? 'porta' : 'janela')); }
      });
    },

    // ─────────────── controle de acesso ───────────────
    servidor(map) { return (map.objects || []).find((o) => o.tipo === 'servidor_autenticacao') || null; },
    /** Validação de uma passagem: { ok, motivo, usuario } — ver regras no topo. */
    validar(dispId, credencial) {
      const map = this.mapa(), d = this.dados(map), disp = IT().obj(dispId, map); if (!disp) return { ok: false, motivo: 'Dispositivo não encontrado.' };
      const en = IR().energizado(map, disp);
      if (!en.ok) {
        const falha = (disp.acesso || {}).falha || 'fechada';
        return disp.tipo === 'catraca' && falha === 'liberada' ? { ok: true, livre: true, motivo: 'Sem energia — catraca em modo LIBERADO (braço livre).' } : { ok: false, travada: true, motivo: 'Sem energia — ' + (disp.tipo === 'catraca' ? 'catraca TRAVADA (falha fechada)' : 'leitor desligado') + ': ' + en.motivo };
      }
      const u = d.usuarios.find((x) => (credencial.usuarioId && x.id === credencial.usuarioId) || (credencial.cracha && x.cracha === String(credencial.cracha)));
      const metodo = credencial.metodo || 'cracha';
      // caminho até o servidor (BFS de rede): sem servidor no mapa, vale a lista local do equipamento
      const srv = this.servidor(map); let via = 'lista local do equipamento';
      if (srv) {
        if (!IR().energizado(map, srv).ok) return { ok: false, motivo: 'Servidor de autenticação sem energia.', usuario: u };
        const st = NM().estado(map, disp); if (!st.link) return { ok: false, motivo: 'Dispositivo sem rede (' + (st.status || 'cabo desconectado') + ') — não alcança o servidor.', usuario: u };
        if (!NM().alcanca(map, disp, srv)) return { ok: false, motivo: 'Servidor de autenticação inacessível pela rede (sem caminho físico ou IP de outra sub-rede).', usuario: u };
        via = 'servidor ' + IR().rede(srv).ip;
      }
      if (!u) return { ok: false, motivo: 'Credencial desconhecida (' + via + ').' };
      if (!u.ativo) return { ok: false, motivo: 'Usuário bloqueado.', usuario: u };
      if (metodo === 'biometria' && !u.digital) return { ok: false, motivo: 'Digital não cadastrada para ' + u.nome + '.', usuario: u };
      const perm = u.permitido === 'todas' || (Array.isArray(u.permitido) && u.permitido.includes(disp.id));
      if (!perm) return { ok: false, motivo: u.nome + ' sem permissão neste acesso.', usuario: u };
      return { ok: true, usuario: u, via };
    },
    /** Simula a passagem (crachá/biometria). Liberado → gira o tripé (catraca) ou abre a porta da fechadura. */
    passagem(dispId, credencial) {
      const map = this.mapa(), d = this.dados(map), disp = IT().obj(dispId, map); if (!disp) return { ok: false };
      const r = this.validar(dispId, credencial);
      this._log(d.acessos, { dispositivo: disp.nome || disp.tipo, dispId, usuario: r.usuario ? r.usuario.nome : (credencial.cracha || '?'), metodo: credencial.metodo || 'cracha', ok: !!r.ok, motivo: r.motivo || r.via || '' });
      this.salvar(map); this._emitir({ tipo: 'acesso', dispId, r });
      this._ledAcesso(dispId, r.ok);
      if (r.ok) { if (disp.tipo === 'catraca') this.girarCatraca(dispId); else this.abrirPortaDoLeitor(map, disp); }
      return r;
    },
    _ledAcesso(id, ok) {
      const rt = CE() && CE().rtMalha(id); if (!rt || !rt.leds) return;
      const l = rt.leds[ok ? 'ok' : 'nok']; if (!l || !l.material.emissive) return; l.material.emissiveIntensity = 2.2; clearTimeout(l._t); l._t = setTimeout(() => { l.material.emissiveIntensity = 0; }, 2500);
      this._bip(ok);
    },
    _bip(ok) { const A = window.AudioFX, ctx = A && A._ctx; if (!ctx || ctx.state !== 'running') return; const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = ok ? 1800 : 400; o.type = 'sine'; g.gain.setValueAtTime(0.06, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + (ok ? 0.15 : 0.5)); o.connect(g); g.connect(ctx.destination); o.start(); o.stop(ctx.currentTime + 0.5); },
    /** Tween.js: o tripé gira 120° (um braço passa, o próximo trava a passagem). */
    girarCatraca(id) {
      const rt = CE() && CE().rtMalha(id); if (!rt || !rt.tripe) return;
      const k = { a: rt.tripe.rotation.x }, fim = k.a + Math.PI * 2 / 3;
      if (rt._tw) try { rt._tw.stop(); } catch (e) { /* ignora */ }
      if (!window.TWEEN) { rt.tripe.rotation.x = fim; return; }
      rt._tw = new TWEEN.Tween(k).to({ a: fim }, 900).easing(TWEEN.Easing.Cubic.InOut).onUpdate(() => { rt.tripe.rotation.x = k.a; }).onComplete(() => { rt._tw = null; }).start();
    },
    fechaduraDoLeitor(map, leitor) { let b = null; (map.objects || []).forEach((o) => { if (o.tipo !== 'fechadura_eletroima') return; const dd = Math.hypot(o.x - leitor.x, o.y - leitor.y); if (dd <= 3 && (!b || dd < b.d)) b = { o, d: dd }; }); return b && b.o; },
    portaDaFechadura(map, f) { let b = null; (map.portas || []).forEach((el) => { const p = window.Mapping && Mapping.resolveDoorWindowPos ? Mapping.resolveDoorWindowPos(map, el) : el; const dd = Math.hypot(p.x - f.x, p.y - f.y); if (dd <= 1.6 && (!b || dd < b.d)) b = { el, d: dd }; }); return b && b.el; },
    /** Porta da fechadura destravada e aberta por 5 s (Tween no ângulo da folha), depois fecha e trava de novo. */
    abrirPortaDoLeitor(map, leitor) {
      const f = this.fechaduraDoLeitor(map, leitor), el = f && this.portaDaFechadura(map, f); if (!el) return false;
      const copias = []; IT().mapas().forEach((m) => { const x = (m.portas || []).find((p) => p.id === el.id); if (x && copias.indexOf(x) < 0) copias.push(x); });
      f._liberadaAte = Date.now() + 6000; IT().paraTodos(f.id, (o) => { o._liberadaAte = f._liberadaAte; });
      copias.forEach((p) => { p.trancada = false; });
      const anima = (de, para, ms, fim) => { const k = { v: de }; if (!window.TWEEN) { copias.forEach((p) => { p.anguloAbertura = para; p.aberta = para > 0; }); if (fim) fim(); return; } new TWEEN.Tween(k).to({ v: para }, ms).easing(TWEEN.Easing.Quadratic.InOut).onUpdate(() => copias.forEach((p) => { p.anguloAbertura = k.v; p.aberta = k.v > 0.5; })).onComplete(() => { if (fim) fim(); }).start(); };
      anima(el.anguloAbertura || 0, 85, 700); setTimeout(() => anima(85, 0, 900, () => this._fechaduras(map)), 5000);
      return true;
    },
    /** Eletroímã: energizado e não liberado = porta trancada; sem energia = DESTRAVADA (fail-safe). */
    _fechaduras(map) {
      (map.objects || []).forEach((f) => {
        if (f.tipo !== 'fechadura_eletroima') return; const el = this.portaDaFechadura(map, f); if (!el) return;
        const en = IR().energizado(map, f).ok, trancar = en && !(f._liberadaAte && Date.now() < f._liberadaAte) && !(el.anguloAbertura > 1);
        IT().mapas().forEach((m) => { const x = (m.portas || []).find((p) => p.id === el.id); if (x) x.trancada = trancar; });
        const rt = CE() && CE().rtMalha(f.id); if (rt && rt.led && rt.led.material.emissive) rt.led.material.emissiveIntensity = trancar ? 0 : 1.2;   // verde = liberada
      });
    },

    // ─────────────── por quadro: LEDs piscando, cones do debug ───────────────
    quadro(view, eng) {
      const map = view._map; if (!map || !eng._segRT) return; const disp = this.estado() === 'TRIGGERED', on = ((performance.now() / 280) | 0) % 2 === 0;
      if (CE()) CE().leds(view, eng, disp);
      eng._segRT.forEach((rt) => {
        if (rt.classe === 'sirene' && rt.led && rt.led.material.emissive) rt.led.material.emissiveIntensity = disp && on ? 3 : 0;
        if (rt.classe === 'central' && rt.leds) { const est = this.estado(); if (rt.leds.armado.material.emissive) rt.leds.armado.material.emissiveIntensity = est === 'ARMED' ? 1.2 : est === 'TRIGGERED' ? (on ? 3 : 0) : est === 'ARMING' ? (on ? 1 : 0) : 0; if (rt.leds.pronto.material.emissive) rt.leds.pronto.material.emissiveIntensity = est === 'DISARMED' ? 1 : 0; }
        if (rt.classe === 'sensor' && rt.led && rt.led.material.emissive) rt.led.material.emissiveIntensity = rt.obj._detectando ? 2 : 0;
      });
      this._debug(view, eng, map);
    },
    /** Pirâmides/linhas de detecção (só no modo debug). Refeitas quando a lista de sensores muda. */
    _debug(view, eng, map) {
      const dbg = IT().debug(), T = eng.THREE;
      const sig = dbg ? JSON.stringify((map.objects || []).filter((o) => /^sensor_/.test(o.tipo)).map((o) => [o.id, o.x, o.y, o.angulo, o.elevacao, o.piso])) : '';
      if (sig === this._dbgSig && (!dbg || (eng._segDbg && eng._segDbg.parent))) { if (eng._segDbg) eng._segDbg.children.forEach((c) => { const o = c.userData.sensor && (map.objects || []).find((x) => x.id === c.userData.sensor); if (o && c.material) c.material.color.setHex(o._detectando ? 0xff3030 : 0x3dd6ff); }); return; }
      this._dbgSig = sig;
      if (eng._segDbg) { eng._segDbg.traverse((n) => { if (n.geometry) n.geometry.dispose(); if (n.material) n.material.dispose(); }); if (eng._segDbg.parent) eng._segDbg.parent.remove(eng._segDbg); eng._segDbg = null; }
      if (!dbg) return;
      const g = eng._segDbg = new T.Group(); g.name = 'seguranca:debug'; eng.scene.add(g); const alt = map.alturaPiso || 2.8;
      (map.objects || []).forEach((s) => {
        if (s.tipo === 'sensor_ivp') {
          const sp = SENSOR.sensor_ivp, rot = window.objAnguloToRotY ? objAnguloToRotY(s.angulo) : -(s.angulo || 0), y = (s.piso || 0) * alt + (+s.elevacao || 2.2), pts = [];
          const o = new T.Vector3(s.x, y, s.y), cantos = [-1, 1].flatMap((sx) => [0, 1].map((sy) => { const a = rot + sx * (sp.abertura / 2) * RAD; return new T.Vector3(s.x + Math.sin(a) * sp.alcance, (s.piso || 0) * alt + sy * 0.05, s.y + Math.cos(a) * sp.alcance); }));
          cantos.forEach((c) => pts.push(o, c)); pts.push(cantos[0], cantos[2], cantos[1], cantos[3]);
          const ln = new T.LineSegments(new T.BufferGeometry().setFromPoints(pts), new T.LineBasicMaterial({ color: 0x3dd6ff, transparent: true, opacity: 0.8, depthTest: false })); ln.userData.sensor = s.id; ln.renderOrder = 996; ln.raycast = () => {}; g.add(ln);
        } else if (s.tipo === 'sensor_magnetico') {
          const el = this.portaDoSensor(map, s); if (!el) return; const p = window.Mapping ? Mapping.resolveDoorWindowPos(map, el) : el, y = (s.piso || 0) * alt + (+s.elevacao || 2);
          const ln = new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(s.x, y, s.y), new T.Vector3(p.x, y, p.y)]), new T.LineBasicMaterial({ color: 0x3dd6ff, depthTest: false })); ln.userData.sensor = s.id; ln.raycast = () => {}; g.add(ln);
        }
      });
      g.traverse((n) => { n.userData.skip2D = true; n.userData.semPick = true; });
      eng._segOcultarEmRT = [g];   // os cones não aparecem na imagem das câmeras
    },

    // ─────────────── persistência ───────────────
    /** Pedido: links IP das câmeras, estado do alarme, permissões de acesso e portas do switch ocupadas pelos cabos de segurança. */
    serialize(map) {
      map = map || this.mapa(); const d = this.dados(map), segs = (map.objects || []).filter((o) => IR().def(o));
      const portas = []; (window.PCSim ? PCSim.cabos(map) : []).forEach((c) => { if (c.tipo !== 'rj45') return; const a = segs.find((o) => o.id === c.a.obj || o.id === c.b.obj); if (!a) return; const out = c.a.obj === a.id ? c.b : c.a, eq = (map.objects || []).find((o) => o.id === out.obj); portas.push({ dispositivo: a.id, nome: a.nome || a.tipo, equipamento: out.obj, equipamentoNome: eq ? (eq.nome || eq.tipo) : '?', porta: out.porta }); });
      return { alarme: d.alarme, usuarios: d.usuarios, cameras: (CE() ? CE().cameras(map) : []).map((o) => ({ id: o.id, nome: o.nome, ip: IR().rede(o).ip, cftv: CE().dados(o) })), portasOcupadas: portas, acessos: d.acessos.slice(0, 50), eventos: d.eventos.slice(0, 50) };
    },
    deserialize(map, s) {
      map = map || this.mapa(); if (!s) return; const d = this.dados(map);
      if (s.alarme) Object.assign(d.alarme, s.alarme); if (Array.isArray(s.usuarios)) d.usuarios = s.usuarios;
      (s.cameras || []).forEach((c) => IT().paraTodos(c.id, (o) => { o.rede = Object.assign({}, o.rede || {}, { ip: c.ip }); o.cftv = Object.assign({}, o.cftv || {}, c.cftv || {}); }));
      this.salvar(map);
    },
  };
  window.SecurityManager = SecurityManager;
  if (TM()) TM().on('onTick', () => { try { SecurityManager.passo(); } catch (e) { console.warn('[Segurança]', e); } });
  if (window.EnvironmentTimeSystem) EnvironmentTimeSystem.porQuadro.push((dt, view, eng) => SecurityManager.quadro(view, eng));
  // retoma a sirene se o mapa foi salvo disparado
  setTimeout(() => { try { if (SecurityManager.estado() === 'TRIGGERED') SecurityManager._sirene(true); } catch (e) { /* ignora */ } }, 3000);
})();
