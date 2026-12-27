/* =====================================================================================================================
 * js/objetos/od-departamentos.js — [230ª rodada, 12/10/2026] SISTEMA CENTRAL DE DEPARTAMENTOS E FROTAS DE ROBÔS
 * (window.UrbanDepartmentHubSystem).
 *
 * Pedido: "ao colocar uma empresa no cenário, ela deve passar a operar de acordo com a sua função na cidade. Ao colocar a empresa no mapa,
 * ela deve começar a atuar (opcional, pode estar no mapa o prédio, porém com as atividades desabilitadas)." + prompt-IA
 * "UrbanDepartmentHubSystem" (Hubs de comando com frotas de robôs).
 *
 * ARQUITETURA
 *   • DepartmentHub (classe base, estende ScriptableEntity — o mesmo SDK dos scripts): id, raio de cobertura lógica (obj.departamento.raio),
 *     consumo elétrico estimado (base + recarga dos robôs, em W — informado no painel e em obj.eletrica.potencia), frota ativa
 *     (this.robotFleet) e o estado gravado no próprio objeto (obj.departamento.estado: frota, pendências, registro) — o objeto mora no
 *     bloco regional (chunk) do mapa, então a persistência no IndexedDB já sai segmentada por região.
 *   • Tipos de Hub: POLICE_DEPARTMENT ('delegacia-policia'), RAILWAY_CONSTRUCTION_COMPANY ('empresa-ferroviaria', js/objetos/od-operadora.js)
 *     e URBAN_SERVICES_COMPANY ('empresa-servicos', robôs de js/objetos/od-servicos.js).
 *   • Colocou o prédio no mapa → o Hub nasce e começa a atuar. "Atividades habilitadas" (painel 🏢 Operação) desliga: o prédio fica, os robôs
 *     voltam para a base e param.
 * DEPARTAMENTO DE POLÍCIA — robôs-patrulha humanoides articulados (js/objetos/od-humanoide.js: AnimationMixer com andar/correr/olhar/
 *   acenar/apontar). IA própria (máquina de estados):
 *     PATRULHA → anda pelas calçadas (grafo das calçadas das ruas) entre pontos sorteados dentro do raio; sem ruas, faz uma ronda em volta
 *     da delegacia. CONE DE VISÃO por raycast frontal (5 raios, ±35°, 14 m, a cada 0,3 s).
 *     DESVIO → obstáculos móveis à frente (pedestres, outros robôs, carros, você): passo lateral ou espera.
 *     LPR → carro visto pelo cone: lê a placa (Mercosul), registra; placa com restrição (sorteio de 6 %) → ABORDAGEM: corre até 3 m do carro,
 *     aponta o leitor, sinalizador ligado por 8 s, registra a ocorrência.
 *     PORTA → porta fechada no caminho (a até 2,2 m): abre pela chamada do SDK (ScriptableEntity.set('anguloAbertura', 90)) e fecha depois de
 *     passar (portas com mola aérea fecham sozinhas).
 *     CONVERSA → você a até 3,5 m na frente: para, vira, acena e fala (balão).
 *     RECARGA → bateria < 25 %: volta à delegacia e recarrega.
 * HIBERNAÇÃO: robô a mais de 250 m da câmera, ou com a camada da delegacia oculta, não anima esqueleto nem lança raios — só a posição anda
 *   (cálculo leve). Malhas e mixer liberados (dispose) quando o prédio sai do mapa ou o 3D fecha.
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet) return;
  const OD = window.ObjDet, TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const mapa = () => (window.View3D && View3D._map) || null;
  const toast = (t) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: 2600 }); } catch (e) { /* ignora */ } };
  const Base = window.ScriptableEntity || class { constructor(ref) { this._ref = ref; } };
  const hora = () => { const T = window.TimeManager; return T && T.horaTexto ? T.horaTexto() : new Date().toLocaleTimeString('pt-BR').slice(0, 5); };
  const agora = () => performance.now() / 1000;

  const HUB_TIPOS = {
    POLICE_DEPARTMENT: { objTipo: 'delegacia-policia', rotulo: 'Departamento de Polícia', robos: 3, raio: 160, baseW: 3500, roboW: 450 },
    RAILWAY_CONSTRUCTION_COMPANY: { objTipo: 'empresa-ferroviaria', rotulo: 'Operadora e construtora ferroviária', robos: 4, raio: 2000, baseW: 6000, roboW: 600 },
    URBAN_SERVICES_COMPANY: { objTipo: 'empresa-servicos', rotulo: 'Empresa de serviços urbanos', robos: 3, raio: 500, baseW: 4000, roboW: 500 },
  };
  /* [230ª] a delegacia colocada no cenário vira prédio modular (totem 'edificio-modular' com modular.origem = o objeto original): o hub
     reconhece o totem pela origem e usa o contorno do prédio gerado (modular.cx/cy/ang/largura/profundidade) */
  const tipoBase = (o) => (o && o.tipo === 'edificio-modular' && o.modular && o.modular.origem && o.modular.origem.tipo) || (o && o.tipo);
  const tipoHubDe = (o) => Object.keys(HUB_TIPOS).find((k) => HUB_TIPOS[k].objTipo === tipoBase(o)) || null;
  const geo = (o) => { const md = o && o.tipo === 'edificio-modular' && o.modular; return md ? { x: Number.isFinite(+md.cx) ? +md.cx : o.x, y: Number.isFinite(+md.cy) ? +md.cy : o.y, a: +md.ang || 0, W: +md.largura || 26, D: +md.profundidade || 22 } : { x: o.x, y: o.y, a: o.angulo || 0, W: +o.largura || 26, D: +o.profundidade || 20 }; };
  const cfg = (o) => { const k = tipoHubDe(o), H = HUB_TIPOS[k] || {}; return Object.assign({ ativo: true, raio: H.raio, robos: H.robos }, o.departamento || {}); };
  const ativo = (o) => cfg(o).ativo !== false;

  /* ─────────────────────────── classe base ─────────────────────────── */
  class DepartmentHub extends Base {
    constructor(obj, tipoHub, eng) {
      super(obj, { map: mapa() });
      Object.defineProperty(this, 'obj', { value: obj, writable: true });
      this.tipoHub = tipoHub; this.eng = eng; this.robotFleet = []; this.registro = []; this._tSalvar = 0;
      const est = (obj.departamento && obj.departamento.estado) || {}; this.registro = Array.isArray(est.registro) ? est.registro.slice(0, 30) : [];
    }
    get raio() { return +cfg(this.obj).raio || HUB_TIPOS[this.tipoHub].raio; }
    get ativo() { return ativo(this.obj); }
    get consumoW() { const H = HUB_TIPOS[this.tipoHub]; return H.baseW + (this.ativo ? this.robotFleet.length * H.roboW : 0); }
    log(txt) { this.registro.unshift(hora() + ' · ' + txt); this.registro.length = Math.min(this.registro.length, 30); }
    /** posição de mundo de um ponto local do prédio */
    get geo() { return geo(this.obj); }
    mundo(lx, lz) { const o = geo(this.obj), a = o.a; return { x: o.x + lx * Math.cos(a) - lz * Math.sin(a), z: o.y + lx * Math.sin(a) + lz * Math.cos(a) }; }
    porta() { return this.mundo(0, geo(this.obj).D / 2 + 2.5); }
    camadaVisivel() { const m = mapa(), L = m && (m.layers || []).find((l) => l.id === this.obj.layerId); return !L || L.visivel !== false; }
    atualizar() { /* cada tipo */ }
    estadoParaGravar() { return {}; }
    salvar(forcar) {
      const t = agora(); if (!forcar && t - this._tSalvar < 15) return; this._tSalvar = t;
      const o = this.obj, d = Object.assign({}, o.departamento || {}); d.estado = Object.assign({ registro: this.registro.slice(0, 30), em: Date.now() }, this.estadoParaGravar());
      o.departamento = d; o.eletrica = Object.assign({}, o.eletrica || {}, { potencia: this.consumoW });
      try { if (window.InfraTipos && InfraTipos.salvar) InfraTipos.salvar(mapa(), { simulacao: true }); } catch (e) { /* ignora */ }
    }
    descartar() { this.robotFleet.forEach((r) => r.dispose && r.dispose()); this.robotFleet = []; }
    resumoHtml() { return ''; }
  }

  /* ─────────────────────────── utilidades de IA ─────────────────────────── */
  const PLACA_LETRAS = 'ABCDEFGHJKLMNPRSTUVWXYZ';
  function placaDe(o) {
    if (o.placa) return String(o.placa); let h = 7; String(o.id || '').split('').forEach((c) => { h = (h * 31 + c.charCodeAt(0)) >>> 0; });
    const L = (n) => PLACA_LETRAS[n % PLACA_LETRAS.length]; return L(h) + L(h >> 5) + L(h >> 10) + (h % 10) + L(h >> 15) + ((h >> 7) % 10) + ((h >> 3) % 10);
  }
  function jogador() { const V = window.View3D, c = V && V._camera; if (!c || !V._engine) return null; return { x: c.x, z: c.z, y: c.y - (V.EYE_HEIGHT || 1.65), yaw: c.yaw }; }
  function obstaculosMoveis(ignorar) {
    const out = [], m = mapa(); if (!m) return out;
    (window.Desempenho && Desempenho.doTipo ? Desempenho.doTipo(m, 'carro', 'onibus') : (m.objects || [])).forEach((o) => { if (o.tipo === 'carro' || o.tipo === 'onibus') out.push({ x: o.x, z: o.y, r: o.tipo === 'onibus' ? 6 : 2.6, tipo: 'veiculo' }); });
    if (window.ODTransito && ODTransito.pedestres) ODTransito.pedestres.forEach((P) => out.push({ x: P.o.x, z: P.o.y, r: 0.5, tipo: 'pedestre' }));
    if (window.ODServicos && ODServicos.obstaculos) ODServicos.obstaculos().forEach((q) => out.push({ x: q.o.x, z: q.o.y, r: 0.6, tipo: 'robo' }));
    _hubs.forEach((H) => H.robotFleet.forEach((r) => { if (r !== ignorar) out.push({ x: r.x, z: r.z, r: 0.45, tipo: 'robo', robo: r }); }));
    const j = jogador(); if (j) out.push({ x: j.x, z: j.z, r: 0.4, tipo: 'jogador' });
    return out;
  }
  function alturaChao(x, z, yAtual) {
    const M = window.Mapping, m = mapa(); if (!M || !M.alturaDoPiso || !m) return 0;
    try { const y = M.alturaDoPiso(m, x, z, { limite: (yAtual || 0) + 0.45 }); return Number.isFinite(y) ? y : 0; } catch (e) { return 0; }
  }

  /* ─────────────────────────── robô-patrulha ─────────────────────────── */
  class RoboPatrulha {
    constructor(hub, i, salvo) {
      this.hub = hub; this.id = 'P-' + String(i + 1).padStart(2, '0'); this.i = i;
      const p0 = hub.porta(); this.x = salvo && Number.isFinite(salvo.x) ? salvo.x : p0.x + (i - 1) * 1.2; this.z = salvo && Number.isFinite(salvo.z) ? salvo.z : p0.z; this.y = 0;
      this.ang = salvo && Number.isFinite(salvo.ang) ? salvo.ang : 0; this.bateria = salvo && Number.isFinite(salvo.bateria) ? salvo.bateria : 100;
      this.estado = 'patrulha'; this.pernas = null; this.k = 0; this.d = 0; this.t = 0; this.tVisao = Math.random() * 0.3; this.lidas = new Map(); this.desvio = 0; this.tDesvio = 0;
      this.portaAberta = null; this.tConversa = -999; this.alvo = null; this.v = 0;
      const T = hub.eng.THREE; this.H = window.Humanoide.criar(T, { papel: 'policia' }); this.g = this.H.g; hub.eng.scene.add(this.g);
      this.g.position.set(this.x, 0, this.z); this.g.rotation.y = -this.ang;
      this._rc = new T.Raycaster(); this._v1 = new T.Vector3(); this._v2 = new T.Vector3();
    }
    dispose() { this.H.dispose(); this.g.traverse((m) => { if (m.isMesh && m.geometry && !m.geometry.userData) { /* geometria compartilhada: não libera */ } }); }
    salvar() { return { x: +this.x.toFixed(2), z: +this.z.toFixed(2), ang: +this.ang.toFixed(3), bateria: Math.round(this.bateria), estado: this.estado }; }
    /** rota até (x, z): calçadas das ruas quando existem; senão, linha reta */
    rotaAte(x, z) {
      const S = window.ODServicos, Gc = S && S.grafoCalcadas ? S.grafoCalcadas() : null;
      this.pernas = Gc ? S.rota(Gc, this.x, this.z, x, z) : [{ pts: [{ x: this.x, z: this.z }, { x, z }] }]; this.k = 0; this.d = 0;
    }
    novoDestino() {
      const H = this.hub, S = window.ODServicos, Gc = S && S.grafoCalcadas ? S.grafoCalcadas() : null, c = H.porta();
      if (Gc && Gc.nos.length) { const cand = Gc.nos.filter((n) => Math.hypot(n.x - c.x, n.z - c.z) <= H.raio); if (cand.length) { const n = cand[Math.floor(Math.random() * cand.length)]; this.rotaAte(n.x, n.z); return; } }
      /* ronda em volta do prédio (6 pontos num anel), cada robô defasado */
      const o = geo(H.obj), R = Math.min(H.raio, Math.max(o.W, o.D) * 0.75 + 8), k = Math.floor(agora() / 15 + this.i * 2) % 6, a = o.a + k * TAU / 6;
      this.rotaAte(o.x + Math.cos(a) * R, o.y + Math.sin(a) * R);
    }
    /** passo da IA (dt em s). leve = hibernando (só posição). */
    passo(dt, leve) {
      const H = this.hub;
      if (!H.ativo) { if (this.estado !== 'base') { this.estado = 'voltando_base'; } }
      if (this.estado === 'voltando_base' || (this.estado !== 'recarga' && this.estado !== 'indo_recarga' && this.bateria < 25)) {
        if (this.estado !== 'voltando_base' && this.estado !== 'indo_recarga') { this.estado = H.ativo ? 'indo_recarga' : 'voltando_base'; const p = H.porta(); this.rotaAte(p.x, p.z); if (!leve) H.log('🤖 ' + this.id + (H.ativo ? ' volta para recarregar (' + Math.round(this.bateria) + ' %)' : ' recolhido à base')); }
      }
      let vAlvo = 1.4, anim = 'andar';
      switch (this.estado) {
        case 'patrulha': if (!this.pernas || this.k >= this.pernas.length) this.novoDestino(); break;
        case 'abordagem': {
          const c = this.alvo; if (!c || !c.o) { this.estado = 'patrulha'; break; }
          const dx = c.o.x - this.x, dz = c.o.y - this.z, d = Math.hypot(dx, dz);
          if (d > 3.2 && this.t < 20) { vAlvo = 3.0; anim = 'correr'; this.pernas = [{ pts: [{ x: this.x, z: this.z }, { x: c.o.x - dx / d * 3, z: c.o.y - dz / d * 3 }] }]; this.k = 0; this.d = 0; }
          else { vAlvo = 0; anim = 'apontar'; this.ang = Math.atan2(dz, dx); this.t2 = (this.t2 || 0) + dt; this.H.sinalizador(true); if (this.t2 > 8) { this.H.sinalizador(false); this.estado = 'patrulha'; this.t2 = 0; this.pernas = null; H.log('🚔 ' + this.id + ': abordagem do veículo ' + c.placa + ' concluída'); } }
          this.t += dt; break;
        }
        case 'conversa': vAlvo = 0; anim = this.t < 1.6 ? 'acenar' : 'parado'; this.t += dt; { const j = jogador(); if (j) this.ang = Math.atan2(j.z - this.z, j.x - this.x); } if (this.t > 4) { this.estado = 'patrulha'; } break;
        case 'porta': vAlvo = 0; anim = 'parado'; this.t += dt; if (this.t > 1.2) this.estado = this.estadoAnt || 'patrulha'; break;
        case 'recarga': vAlvo = 0; anim = 'parado'; this.bateria = Math.min(100, this.bateria + 2 * dt); if (this.bateria >= 99 && H.ativo) { this.estado = 'patrulha'; this.pernas = null; } break;
        case 'base': vAlvo = 0; anim = 'parado'; if (H.ativo) { this.estado = 'patrulha'; this.pernas = null; } break;
        default: break;
      }
      /* desvio de obstáculos móveis (à frente, até 1,6 m): passo lateral; bloqueado → espera */
      if (vAlvo > 0 && !leve) {
        const hx = Math.cos(this.ang), hz = Math.sin(this.ang); let bloqueio = null;
        obstaculosMoveis(this).forEach((ob) => { const dx = ob.x - this.x, dz = ob.z - this.z, fr = dx * hx + dz * hz, la = -dx * hz + dz * hx; if (fr > 0 && fr < 1.6 + ob.r && Math.abs(la) < 0.55 + ob.r) { if (!bloqueio || fr < bloqueio.fr) bloqueio = { fr, la, ob }; } });
        if (bloqueio) {
          if (bloqueio.ob.tipo === 'jogador' && agora() - this.tConversa > 40 && this.estado === 'patrulha') { this.estadoAnt = this.estado; this.estado = 'conversa'; this.t = 0; this.tConversa = agora(); this.falar('Olá, cidadão! Patrulha em andamento. Está tudo bem por aqui?'); H.log('💬 ' + this.id + ' conversou com você'); vAlvo = 0; }
          else if (bloqueio.ob.tipo === 'veiculo' || Math.abs(bloqueio.la) > 0.25) { this.desvio = cl(this.desvio - Math.sign(bloqueio.la || 1) * 1.8 * dt, -1.1, 1.1); this.tDesvio = 1.2; }
          else vAlvo = 0.2;
        }
      }
      if (this.tDesvio > 0) this.tDesvio -= dt; else this.desvio *= Math.max(0, 1 - dt * 1.5);
      /* andar pela rota */
      this.v += cl(vAlvo - this.v, -4 * dt, 2.5 * dt);
      if (this.pernas && this.k < this.pernas.length && this.v > 0.01) {
        const p = this.pernas[this.k], A = p.pts[0], B = p.pts[1], L = Math.hypot(B.x - A.x, B.z - A.z);
        if (p.travessia && this.d === 0 && window.ODTransito) { const e = ODTransito.estadoEixo(p.travessia.C, p.travessia.eixoCarros); if (e !== 'vermelho') { this.v = 0; anim = 'olhar'; } }
        if (this.v > 0.01) {
          this.d += this.v * dt; const f = Math.min(1, this.d / Math.max(L, 1e-3)), ux = (B.x - A.x) / (L || 1), uz = (B.z - A.z) / (L || 1);
          this.x = A.x + (B.x - A.x) * f - uz * this.desvio; this.z = A.z + (B.z - A.z) * f + ux * this.desvio;
          if (L > 0.05) { const alvo = Math.atan2(uz, ux), da = ((alvo - this.ang + Math.PI * 3) % TAU) - Math.PI; this.ang += da * Math.min(1, dt * 6); }
          this.bateria = Math.max(0, this.bateria - 0.05 * this.v * dt);
          if (f >= 1) { this.k++; this.d = 0; }
        }
      } else if (this.pernas && this.k >= this.pernas.length) {
        if (this.estado === 'indo_recarga') this.estado = 'recarga'; else if (this.estado === 'voltando_base') this.estado = 'base';
      }
      if (this.v < 0.05 && anim === 'andar') anim = 'parado';
      /* visão (raycast) */
      if (!leve) { this.tVisao -= dt; if (this.tVisao <= 0) { this.tVisao = 0.3; this.olhar(); } }
      /* malha */
      if (!leve) {
        this.tChao = (this.tChao || 0) - dt; if (this.tChao <= 0) { this.tChao = 0.25; this.y = alturaChao(this.x, this.z, this.y); }
        this.g.visible = true; this.g.position.set(this.x, this.y, this.z); this.g.rotation.y = -this.ang;
        this.H.tocar(anim); this.H.mixer.update(dt * (anim === 'andar' ? cl(this.v / 1.4, 0.4, 1.3) : 1));
      } else this.g.visible = false;
    }
    falar(txt) {
      const PR = window.PredioRuntime, eng = this.hub.eng;
      if (PR && PR.balaoTexto && eng) { try { PR.balaoTexto(eng, { id: 'robo-' + this.hub.obj.id + '-' + this.id, x: this.x, y: this.z, elevacao: this.y }, '🤖 ' + this.id + ': ' + txt); return; } catch (e) { /* ignora */ } }
      toast('🤖 ' + this.id + ': ' + txt);
    }
    /** cone de visão: 5 raios à altura da cabeça */
    olhar() {
      const eng = this.hub.eng, T = eng.THREE, ms = (eng._pickMeshes || []).filter((m) => m && m.visible !== false); if (!ms.length) return;
      for (let k = -2; k <= 2; k++) {
        const a = this.ang + k * 0.3; this._v1.set(this.x, this.y + 1.55, this.z); this._v2.set(Math.cos(a), -0.06, Math.sin(a)).normalize();
        this._rc.set(this._v1, this._v2); this._rc.near = 0.3; this._rc.far = 14;
        const h = this._rc.intersectObjects(ms, false)[0]; if (!h) continue;
        const pk = h.object.userData && h.object.userData.pick; if (!pk || !pk.ref) continue;
        const ref = pk.ref;
        if (pk.type === 'object' && (ref.tipo === 'carro' || ref.tipo === 'onibus')) this.lpr(ref, h.distance);
        else if (pk.type === 'porta' && h.distance < 2.2) this.abrirPorta(ref);
      }
      if (this.portaAberta && agora() - this.portaAberta.t > 4.5) {   /* fecha a porta depois de passar */
        const d = this.portaAberta.ref; if (!d.molaAerea) this.portaPorSdk(d, 0); this.portaAberta = null;
      }
    }
    lpr(ref, dist) {
      const pl = placaDe(ref), ult = this.lidas.get(pl); if (ult && agora() - ult < 120) return; this.lidas.set(pl, agora());
      const H = this.hub, restricao = this.estado === 'patrulha' && Math.random() < 0.06;
      H.leituras = (H.leituras || 0) + 1; H.log('📷 ' + this.id + ' leu a placa ' + pl + ' a ' + dist.toFixed(0) + ' m — ' + (restricao ? '⚠️ COM RESTRIÇÃO' : 'sem restrição'));
      if (restricao) { this.estado = 'abordagem'; this.alvo = { o: ref, placa: pl }; this.t = 0; this.t2 = 0; H.ocorrencias = (H.ocorrencias || 0) + 1; toast('🚔 Robô ' + this.id + ': veículo ' + pl + ' com restrição — abordagem'); }
    }
    portaPorSdk(d, ang) {
      try { if (window.ScriptableEntity) new ScriptableEntity(d, { map: mapa() }).set('anguloAbertura', ang); } catch (e) { d.anguloAbertura = ang; }
      try { if (window.MetalDoors && MetalDoors.gravarPorta) MetalDoors.gravarPorta(d.id, { anguloAbertura: ang, aberta: ang > 0 }); } catch (e) { /* ignora */ }
    }
    abrirPorta(d) {
      if (this.estado === 'conversa' || this.estado === 'abordagem' || this.estado === 'base' || this.estado === 'recarga') return;   /* [230ª] parado conversando/abordando: não sai abrindo portas */
      const ang = d.anguloAbertura != null ? +d.anguloAbertura : (d.aberta ? 90 : 0); if (ang > 30 || d.calcada) return;
      this.portaPorSdk(d, 90); this.portaAberta = { ref: d, t: agora() }; this.estadoAnt = this.estado === 'porta' ? this.estadoAnt : this.estado; this.estado = 'porta'; this.t = 0;
      this.hub.log('🚪 ' + this.id + ' abriu a porta "' + (d.nome || d.id) + '"');
    }
  }

  /* ─────────────────────────── Departamento de Polícia ─────────────────────────── */
  class PoliceDepartment extends DepartmentHub {
    constructor(obj, eng) {
      super(obj, 'POLICE_DEPARTMENT', eng);
      const est = (obj.departamento && obj.departamento.estado) || {}, n = cl(Math.round(+cfg(obj).robos || 3), 1, 8);
      this.leituras = est.leituras || 0; this.ocorrencias = est.ocorrencias || 0;
      if (window.Humanoide) for (let i = 0; i < n; i++) this.robotFleet.push(new RoboPatrulha(this, i, (est.frota || [])[i]));
      if (!est.em) this.log('🏢 Departamento de Polícia em operação — ' + n + ' robô(s)-patrulha');
    }
    atualizar(dt, cp) {
      const vis = this.camadaVisivel();
      this.robotFleet.forEach((r) => { const longe = !cp || Math.hypot(r.x - cp.x, r.z - cp.z) > 250; r.passo(dt, longe || !vis); });
      this.salvar();
    }
    estadoParaGravar() { return { frota: this.robotFleet.map((r) => r.salvar()), leituras: this.leituras || 0, ocorrencias: this.ocorrencias || 0 }; }
    resumoHtml() {
      const est = { patrulha: 'patrulhando', abordagem: 'em abordagem', conversa: 'conversando', porta: 'abrindo porta', recarga: 'recarregando', indo_recarga: 'indo recarregar', voltando_base: 'voltando à base', base: 'na base' };
      return this.robotFleet.map((r) => '🤖 ' + r.id + ': ' + (est[r.estado] || r.estado) + ' · 🔋 ' + Math.round(r.bateria) + ' %').join('<br>') + '<br>Placas lidas: ' + (this.leituras || 0) + ' · ocorrências: ' + (this.ocorrencias || 0);
    }
  }

  /* ─────────────────────────── Empresa de serviços urbanos (robôs do od-servicos.js) ─────────────────────────── */
  class UrbanServicesHub extends DepartmentHub {
    constructor(obj, eng) { super(obj, 'URBAN_SERVICES_COMPANY', eng); if (!(obj.departamento && obj.departamento.estado && obj.departamento.estado.em)) this.log('🏢 Serviços urbanos em operação'); }
    get robotFleet() { const H = window.ODServicos && ODServicos.hubs.get(this.obj.id); return H ? H.robos : []; }
    set robotFleet(v) { /* frota do od-servicos */ }
    atualizar() { this.salvar(); }
    resumoHtml() { const H = window.ODServicos && ODServicos.hubs.get(this.obj.id); return H ? 'Chamados atendidos: ' + H.feitos + ' · na fila: ' + (window.ODServicos.chamados ? ODServicos.chamados(H, mapa()).length : 0) : 'Abra o 3D para ver os robôs.'; }
    descartar() { /* malhas do od-servicos */ }
  }

  /* ─────────────────────────── registro dos hubs ─────────────────────────── */
  const _hubs = new Map();   /* id do objeto → hub */
  const CLASSES = { POLICE_DEPARTMENT: PoliceDepartment, URBAN_SERVICES_COMPANY: UrbanServicesHub };
  let _tReconc = 0, _engAtual = null;
  function reconciliar(eng) {
    const m = mapa(); if (!m) return;
    const vivos = new Set();
    ((window.Desempenho && Desempenho.filtro) ? Desempenho.filtro(m, 'filtroHubs', (o) => !!tipoHubDe(o)) : (m.objects || [])).forEach((o) => {   /* [242ª] lista guardada */
      const k = tipoHubDe(o); if (!k) return; const C = CLASSES[k] || (window.ODOperadora && ODOperadora.classeHub && ODOperadora.classeHub(k)); if (!C) return;
      vivos.add(o.id); let H = _hubs.get(o.id);
      const n = cl(Math.round(+cfg(o).robos || HUB_TIPOS[k].robos), 1, 8);
      if (H && (H.eng !== eng || H.obj !== o || (H._n != null && H._n !== n))) { H.descartar(); _hubs.delete(o.id); H = null; }
      if (!H) { try { H = new C(o, eng); H._n = n; _hubs.set(o.id, H); } catch (e) { console.warn('[Departamentos]', e); } }
    });
    _hubs.forEach((H, id) => { if (!vivos.has(id)) { H.descartar(); _hubs.delete(id); } });
  }
  function quadro(dt, view, eng) {
    if (!eng || !eng.scene) return;
    if (_engAtual !== eng) { _hubs.forEach((H) => H.descartar()); _hubs.clear(); _engAtual = eng; }
    dt = Math.min(dt || 0.016, 0.1);
    _tReconc -= dt; if (_tReconc <= 0) { _tReconc = 1; reconciliar(eng); }
    if (!_hubs.size) return;
    const cp = eng.camera3 ? eng.camera3.getWorldPosition(new eng.THREE.Vector3()) : null, c2 = cp ? { x: cp.x, z: cp.z } : null;
    _hubs.forEach((H) => { try { H.atualizar(dt, c2); } catch (e) { if (!H._avisou) { H._avisou = true; console.warn('[Departamentos] ' + H.tipoHub, e); } } });
  }
  /* 3D fechado: libera robôs */
  (function ganchoFechar() { const V = window.View3D; if (!V || V._deptGancho || typeof V.unmount !== 'function') { if (!V) document.addEventListener('DOMContentLoaded', ganchoFechar); return; } V._deptGancho = true; const u = V.unmount; V.unmount = function () { try { _hubs.forEach((H) => { H.salvar(true); H.descartar(); }); _hubs.clear(); _engAtual = null; } catch (e) { /* ignora */ } return u.apply(this, arguments); }; })();

  /* ─────────────────────────── painel 🏢 Operação (nos 3 tipos) ─────────────────────────── */
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  function painelOperacao(obj) {
    const k = tipoHubDe(obj); if (!k) return ''; const c = cfg(obj), H = _hubs.get(obj.id), D = HUB_TIPOS[k];
    const reg = H ? H.registro : (((obj.departamento || {}).estado || {}).registro || []);
    const consumo = H ? H.consumoW : D.baseW + (c.ativo ? c.robos * D.roboW : 0);
    return '<div class="map-panel-section dept"><div class="map-panel-section-title">🏢 Operação — ' + esc(D.rotulo) + '</div>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="dept-ativo"' + (c.ativo ? ' checked' : '') + ' style="width:auto"> <span title="Desmarcado: o prédio fica no mapa, mas a empresa para (robôs recolhidos, nenhuma atividade)">Atividades habilitadas</span></label>'
      + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px"><label class="map-panel-field"><span>Robôs</span><input id="dept-robos" type="number" min="1" max="8" value="' + c.robos + '"></label>'
      + '<label class="map-panel-field"><span>Raio de atuação (m)</span><input id="dept-raio" type="number" min="20" max="5000" step="10" value="' + c.raio + '"></label></div>'
      + '<div style="font-size:11px;opacity:.8">Consumo estimado: ' + (consumo / 1000).toFixed(1) + ' kW' + (H ? '' : ' · abra o "Ver em 3D" para a frota entrar em ação') + '</div>'
      + (H ? '<div style="font-size:11px;margin-top:4px">' + H.resumoHtml() + '</div>' : '')
      + (reg.length ? '<details style="margin-top:4px"><summary style="cursor:pointer;font-size:12px">Registro</summary><div style="font-size:11px;max-height:140px;overflow:auto">' + reg.slice(0, 20).map(esc).join('<br>') + '</div></details>' : '')
      + '</div>';
  }
  function ligarOperacao(panel, obj, salvar) {
    const q = (s) => panel.querySelector(s), grava = (patch) => { const d = Object.assign({}, obj.departamento || {}, patch); salvar({ departamento: d }); const H = _hubs.get(obj.id); if (H) { H.obj.departamento = d; H.log(patch.ativo === false ? '⏸️ Atividades desabilitadas' : patch.ativo === true ? '▶️ Atividades habilitadas' : '⚙️ Configuração alterada'); } };
    const a = q('#dept-ativo'); if (a) a.addEventListener('change', () => grava({ ativo: a.checked }));
    const r = q('#dept-robos'); if (r) r.addEventListener('change', () => grava({ robos: cl(Math.round(+r.value || 1), 1, 8) }));
    const ra = q('#dept-raio'); if (ra) ra.addEventListener('change', () => grava({ raio: cl(+ra.value || 100, 20, 5000) }));
  }
  function instalarPainel(tipo) {
    const d = OD.REG[tipo]; if (!d || d._dept) return !!d; d._dept = true;
    const pe = d.painelExtra, we = d.wireExtra;
    d.painelExtra = (obj) => painelOperacao(obj) + (pe ? pe(obj) || '' : '');
    d.wireExtra = (panel, obj, ctx, salvar) => { ligarOperacao(panel, obj, salvar); if (we) we(panel, obj, ctx, salvar); };
    return true;
  }
  function instalarTudo() { Object.keys(HUB_TIPOS).forEach((k) => instalarPainel(HUB_TIPOS[k].objTipo)); instalarPainel('edificio-modular'); }   /* totem da delegacia convertida */
  instalarTudo(); document.addEventListener('DOMContentLoaded', instalarTudo); setTimeout(instalarTudo, 1500);

  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro);
  window.UrbanDepartmentHubSystem = { HUB_TIPOS, DepartmentHub, PoliceDepartment, UrbanServicesHub, RoboPatrulha, hubs: _hubs, quadro, reconciliar, ativo, cfg, tipoHubDe, tipoBase, geo, placaDe, painelOperacao, instalarPainel };
})();
