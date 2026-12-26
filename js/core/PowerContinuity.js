/* js/core/PowerContinuity.js — [163ª rodada, 05/10/2026] Continuidade de energia do data center e qualidade de energia (window.PowerContinuity).
 *
 * Pedido (prompt 11, pilar 2): "Nobreak/UPS no data center [...] simulateGridFailure(): a concessionária cai, as luzes comuns apagam, mas o UPS segura o
 * rack, os servidores e as tomadas estabilizadas (vermelhas), descarregando a bateria pelo tempo de autonomia conforme a carga [...] banco de capacitores
 * para corrigir o fator de potência: com FP < 0,92 a conta de luz recebe a multa de reativo (hasReactivePenalty)".
 *
 * CONCESSIONÁRIA: map.energia.concessionaria (true/false). Com a rede caída:
 *   • quadros comuns ficam sem alimentação (Eletrica.montarModelo → quadro.ligado = false); quadro ESTABILIZADO (eletrica.upsId) segue ligado enquanto o
 *     no-break dele tiver saída;
 *   • tomadas comuns ficam sem energia (PCSim.tomadaEnergizada); tomadas ESTABILIZADAS (eletrica.upsId — pintadas de vermelho no 3D, como manda a
 *     convenção de obra brasileira) seguem com energia pelo no-break;
 *   • equipamentos de rede no MESMO RACK de um no-break são alimentados por ele;
 *   • aparelhos com energia "ideal" (simulação elétrica desligada) também apagam.
 * NO-BREAK (tipos nobreak_* do catálogo de redes — potenciaVA, autonomiaMinutos):
 *   P_nominal = VA × 0,9 (FP de saída típico); carga = tomadas e quadros estabilizados + equipamentos do rack.
 *   Autonomia (min) = autonomia_nominal × (P_nominal / P)^1,3 — curva de descarga pela lei de Peukert (bateria chumbo-ácida VRLA, k ≈ 1,3). Confere com
 *   a ficha de um nobreak online de 3 kVA: 4 min a plena carga (2.700 W) e ≈ 37 min a 500 W → 4 × (2700/500)^1,3 = 36 min.
 *   Bateria (soc 0–1) descarrega no tempo SIMULADO do relógio; recarrega em 4 h quando a rede volta. Carga > P_nominal → desliga por sobrecarga e
 *   fica travado até "Rearmar" (comportamento real do no-break). Bipe a cada 10 s na bateria (como o aparelho real).
 * FATOR DE POTÊNCIA (ANEEL REN 1000/2021, art. 302 — FP de referência 0,92): Q = Σ P·tan(acos fp) das cargas ativas (LED 0,92; fluorescente com reator
 *   0,55; incandescente 1,0; tomadas/fontes de PC 0,75; motores 0,8–0,85; chiller 0,82). Banco de capacitores automático (estágios de 1/5 da
 *   potência) compensa até FP 0,95 sem sobrecompensar: Qc = Σ estágios ≤ Q − P·tan(acos 0,95). FP = P / √(P² + (Q − Qc)²).
 *   Multa (excedente de reativo, simplificada): kWh × (0,92 / FP − 1) × tarifa vigente — acumulada em map.energia.reativo.
 */
(function () {
  'use strict';
  /* [242ª] listas por filtro guardadas por mapa (refeitas quando o nº de objetos muda ou a cada 5 s) — os filtros por passo do relógio
     varriam o mapa inteiro (campus: 23 mil objetos) várias vezes a cada meio segundo */
  const _listas = new WeakMap();
  function listaDe(map, k, filtro) {
    if (!map) return []; const objs = map.objects || []; let M = _listas.get(map); if (!M) { M = {}; _listas.set(map, M); }
    const L = M[k], t = performance.now(); if (L && L.objs === objs && L.n === objs.length && L.u === objs[objs.length - 1] && t - L.t < 5000) return L.v;
    const v = objs.filter(filtro); M[k] = { objs, n: objs.length, u: objs[objs.length - 1], t, v }; return v;
  }
  const IT = () => window.InfraTipos, IR = () => window.InfraRede, TM = () => window.TimeManager, E = () => window.Eletrica, S = () => window.PCSim, RE = () => window.RedeEquip;
  const FP_REF = 0.92, FP_ALVO = 0.95, PEUKERT = 1.3, RECARGA_H = 4;
  const toast = (m, t) => { if (window.InfraUI) InfraUI.toast(m, t); };

  const ehNobreak = (o) => { const T = RE() && RE().REDE_CATALOGO && RE().REDE_CATALOGO.TIPOS[o && o.tipo]; return !!(T && T.familia === 'nobreak'); };
  const spec = (o) => (RE() && RE().especificar ? RE().especificar(o.tipo) : null) || {};
  const simAtiva = (map) => !!(map && map.eletrica && map.eletrica.ativo && E() && E().estado && E().estado.mapaId === map.id && E().estado.res);

  const PowerContinuity = {
    FP_REF, FP_ALVO,
    _orig: {},
    dados(map) {
      map = map || IT().mapaAtivo(); if (!map) return null;
      const outro = IT().mapas().find((m) => m !== map && m.id === map.id && m.energia); if (outro && !map.energia) map.energia = outro.energia;
      const d = map.energia = map.energia || {}; if (d.concessionaria == null) d.concessionaria = true; d.ups = d.ups || {}; d.reativo = d.reativo || { kWhExcedente: 0, reais: 0, horasAbaixo: 0 }; if (d.bipe == null) d.bipe = true;
      IT().mapas().forEach((m) => { if (m.id === map.id) m.energia = d; });
      return d;
    },
    redeOk(map) { map = map || IT().mapaAtivo(); const d = map && map.energia; return !d || d.concessionaria !== false; },
    nobreaks(map) { return listaDe(map, 'ups', ehNobreak); },   /* [242ª] lista guardada (antes: filter nos 23 mil objetos, 3× por passo do relógio) */
    upsDe(map, o) { const id = o && o.eletrica && o.eletrica.upsId; return id ? (map.objects || []).find((x) => x.id === id && ehNobreak(x)) || null : null; },

    // ─────────────── no-break ───────────────
    /** Tomada comum mais próxima (≤ 8 m, mesmo andar) ou a do cabo de força — entrada do no-break. */
    /* [244ª] memo de 2 s (por mapa e nº de objetos/cabos) das buscas "tomada mais próxima": a cada passo do tempo elas varriam os 23 mil
       objetos do campus por no-break e por aparelho pendurado nele (medido no perfil do zoom do 2D: ~4,5 s em 5 min) */
    _memoTomada(map, k, fn) {
      const ag = performance.now(), sig = (map.objects || []).length + ':' + ((map.pcCabos || []).length);
      let M = this._memoMapa; if (!M || M.map !== map || M.sig !== sig || ag - M.t > 2000) M = this._memoMapa = { map, sig, t: ag, v: new Map() };
      if (M.v.has(k)) return M.v.get(k); const r = fn(); M.v.set(k, r); return r;
    },
    _tomadaEntrada(map, ups) { return this._memoTomada(map, 'e:' + ups.id, () => this._tomadaEntrada0(map, ups)); },
    _tomadaEntrada0(map, ups) {
      const cab = S() && (S().cabosDe ? S().cabosDe(map, ups.id) : S().cabos(map)).find((k) => k.tipo === 'ac' && (k.a.obj === ups.id || k.b.obj === ups.id));
      if (cab) { const t = (map.objects || []).find((x) => x.id === (cab.a.obj === ups.id ? cab.b.obj : cab.a.obj)); if (t) return t; }
      let best = null, bd = 8; (map.objects || []).forEach((t) => { if (!S() || S().classeDe(t.tipo) !== 'tomada' || !(window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(t, ups) : (t.piso || 0) === (ups.piso || 0)) || (t.eletrica && t.eletrica.upsId)) return; const dd = Math.hypot(t.x - ups.x, t.y - ups.y); if (dd < bd) { bd = dd; best = t; } });
      return best;
    },
    /** O no-break recebe energia da rede? (concessionária + tomada de entrada energizada) */
    entrada(map, ups) {
      if (!this.redeOk(map)) return false;
      const t = this._tomadaEntrada(map, ups); if (!t) return !simAtiva(map);
      return this._orig.tomadaEnergizada ? this._orig.tomadaEnergizada.call(S(), map, t.id) : true;
    },
    /** Carga (W) pendurada no no-break. */
    carga(map, ups) {
      if (this._calc) return { W: 0, det: [] };   // proteção contra recursão (tomada → no-break → carga → tomada…)
      this._calc = true; try { return this._carga(map, ups); } finally { this._calc = false; }
    },
    /** Tomada onde um aparelho de infraestrutura está ligado (cabo de força ou a mais próxima ≤ 8 m) — sem consultar energia. */
    _tomadaDe(map, x) { return this._memoTomada(map, 'd:' + x.id, () => this._tomadaDe0(map, x)); },
    _tomadaDe0(map, x) {
      const cab = S() && (S().cabosDe ? S().cabosDe(map, x.id) : S().cabos(map)).find((k) => k.tipo === 'ac' && (k.a.obj === x.id || k.b.obj === x.id)); if (cab) return cab.a.obj === x.id ? cab.b.obj : cab.a.obj;
      let best = null, bd = 8; (map.objects || []).forEach((t) => { if (!S() || S().classeDe(t.tipo) !== 'tomada' || !(window.Mapping && Mapping.mesmoAndar ? Mapping.mesmoAndar(t, x) : (t.piso || 0) === (x.piso || 0))) return; const dd = Math.hypot(t.x - x.x, t.y - x.y); if (dd < bd) { bd = dd; best = t.id; } }); return best;
    },
    _carga(map, ups) {
      let W = 0; const det = [];
      (map.objects || []).forEach((o) => {
        if (!o.eletrica || o.eletrica.upsId !== ups.id) return;
        const cl = E() && E().classeDe(o.tipo);
        if (cl === 'tomada') { const e = E().eDe(o); let w = (e.aparelhoLigado ? +e.potencia || 0 : 0) + (S() && S().cargaNaTomada ? S().cargaNaTomada(map, o.id) || 0 : 0);
          // aparelhos de infraestrutura (câmeras com fonte, catracas, servidores…) ligados implicitamente nesta tomada
          (map.objects || []).forEach((x) => { const d = IR() && IR().def(x); if (!d || d.alimentacao !== 'ac' || (x.infra && x.infra.ligado === false)) return; if (this._tomadaDe(map, x) === o.id) w += d.watts || 0; });
          W += w; det.push({ id: o.id, nome: o.nome || 'Tomada estabilizada', W: w }); }
        else if (cl === 'quadro') { const st = E().estado, pq = st && st.sis && st.sis._carga && st.sis._carga.porQuadro && st.sis._carga.porQuadro[o.id]; const w = pq ? +pq.P || 0 : 0; W += w; det.push({ id: o.id, nome: (E().eDe(o).nomeQuadro || o.nome || 'Quadro') + ' (estabilizado)', W: w }); }
      });
      // equipamentos de rede no mesmo rack
      /* [378ª] dois ou mais no-breaks no mesmo rack dividem a carga pela potência de cada um; o que desligou passa a parte dele aos outros. CAUSA: cada um contava o rack inteiro, e o
         de 1U desligava por sobrecarga ao lado de um de 20 kVA quase sem carga */
      let soma = 0; if (ups.rackId) { const u = this.dados(map).ups; this.nobreaks(map).forEach((o) => { if (o.rackId === ups.rackId && (o === ups || !(u[o.id] || {}).falha)) soma += this.pNominal(o); }); } const parte = soma > 0 ? this.pNominal(ups) / soma : 1;
      if (ups.rackId) (map.objects || []).forEach((o) => { if (o.id === ups.id || o.rackId !== ups.rackId || ehNobreak(o) || !(RE().ehEquipRede && RE().ehEquipRede(o.tipo))) return; const sp = spec(o); let w = sp.familia === 'storage' && RE().storageResumo ? RE().storageResumo(o).watts : sp.watts || (sp.familia === 'switch' ? 20 + (+sp.rj45 || 24) * 0.8 : /^(patchpanel|dio|guia|bandeja|pdu|frente|tomada|abracadeira)$/.test(sp.familia || '') ? 0 /* [378ª] peça passiva não gasta energia (contava 15 W) */ : 15); if (RE().garantirRede(o).ligado === false) w = 0; w *= parte; W += w; det.push({ id: o.id, nome: o.nome || sp.rotulo || o.tipo, W: Math.round(w) }); });
      return { W: Math.round(W), det };
    },
    pNominal(ups) { return (spec(ups).potenciaVA || 1000) * 0.9; },
    /** Autonomia (min) na carga P — Peukert. */
    autonomia(ups, P, soc) { const s = spec(ups), tn = s.autonomiaMinutos || 10, Pn = this.pNominal(ups); const t = P <= 1 ? tn * 20 : Math.min(tn * 20, tn * Math.pow(Pn / P, PEUKERT)); return t * (soc == null ? 1 : soc); },
    /** Estado do no-break: { modo:'rede'|'bateria'|'esgotado'|'sobrecarga'|'desligado', saida, soc, P, Pn, autonomiaMin, entrada } */
    estadoUps(map, ups) {
      const d = this.dados(map), u = d.ups[ups.id] = d.ups[ups.id] || { soc: 1, falha: null }, ent = this.entrada(map, ups), Pn = this.pNominal(ups);
      const c = this._cacheCarga && this._cacheCarga[ups.id] ? this._cacheCarga[ups.id] : this.carga(map, ups);
      let modo = ent ? 'rede' : 'bateria';
      if (u.falha === 'desligado') modo = 'desligado'; else if (u.falha === 'sobrecarga') modo = 'sobrecarga'; else if (!ent && u.soc <= 0.001) modo = 'esgotado';
      const saida = modo === 'rede' || modo === 'bateria';
      return { modo, saida, soc: u.soc, P: c.W, det: c.det, Pn, carga: Pn ? c.W / Pn : 0, autonomiaMin: this.autonomia(ups, c.W, u.soc), entrada: ent };
    },
    upsSaida(map, ups) { return this.estadoUps(map, ups).saida; },
    rearmar(id) { const map = IT().mapaAtivo(), d = this.dados(map); if (d.ups[id]) d.ups[id].falha = null; IT().salvar(map); this._reavaliar(map, true); },
    desligarUps(id, on) { const map = IT().mapaAtivo(), d = this.dados(map); d.ups[id] = d.ups[id] || { soc: 1 }; d.ups[id].falha = on ? null : 'desligado'; IT().salvar(map); this._reavaliar(map, true); },

    // ─────────────── concessionária ───────────────
    /** Simula a queda da concessionária por `minutos` simulados (null = até restaurar). */
    simulateGridFailure(minutos) {
      const map = IT().mapaAtivo(); if (!map) return; const d = this.dados(map);
      d.concessionaria = false; d.falhaInicio = TM() ? TM().diaDoAno() * 24 + TM().hora() : 0; d.falhaAte = minutos ? d.falhaInicio + minutos / 60 : null; d.falhas = (d.falhas || 0) + 1;
      IT().salvar(map); this._reavaliar(map, true);
      const n = this.nobreaks(map).length;
      toast('⚡ Queda da concessionária! ' + (n ? 'No-break(s) assumiram a carga estabilizada.' : 'Sem no-break: tudo desligou.') + (simAtiva(map) ? '' : ' (Ative a simulação elétrica para ver as luzes apagarem.)'), 'error', 4500);
      if (TM()) TM().emit('onGridFailure', { minutos });
    },
    restaurarRede() {
      const map = IT().mapaAtivo(); if (!map) return; const d = this.dados(map); if (d.concessionaria) return;
      d.concessionaria = true; d.falhaAte = null; IT().salvar(map); this._reavaliar(map, true); toast('🔌 Energia da concessionária restabelecida — no-breaks recarregando.');
      if (TM()) TM().emit('onGridRestored', {});
    },
    /** Reaplica tudo que depende da energia (cascata elétrica, PCs, cores das tomadas). */
    _reavaliar(map, forcar) {
      if (forcar) this._cacheCarga = null;
      const sig = JSON.stringify([this.redeOk(map), this.nobreaks(map).map((u) => this.upsSaida(map, u))]);
      if (!forcar && sig === this._sigEnergia) return; this._sigEnergia = sig;
      try { if (simAtiva(map) || (map.eletrica && map.eletrica.ativo)) E().atualizar(map, { avisar: false }); } catch (e) { console.warn('[Energia]', e); }
      try { if (S() && S().atualizar) S().atualizar(null, { forcar: true }); } catch (e) { /* ignora */ }
      this._sigCor = '';
    },
    /** Passo (horas simuladas): bateria, sobrecarga, fim programado da falha, recarga e multa de reativo. */
    passo(dh) {
      const map = IT().mapaAtivo(); if (!map || !(dh > 0)) return; const d = this.dados(map);
      if (!d.concessionaria && d.falhaAte != null && TM()) { let agora = TM().diaDoAno() * 24 + TM().hora(); if (agora < d.falhaInicio) agora += 365 * 24; if (agora >= d.falhaAte) this.restaurarRede(); }
      this._cacheCarga = {}; this.nobreaks(map).forEach((u) => { this._cacheCarga[u.id] = this.carga(map, u); });
      this.nobreaks(map).forEach((u) => {
        const st = this.estadoUps(map, u), r = d.ups[u.id];
        if (st.saida && st.P > st.Pn * 1.0) { r.falha = 'sobrecarga'; toast('🔋 No-break "' + (u.nome || spec(u).rotulo) + '" DESLIGOU por sobrecarga (' + st.P + ' W > ' + Math.round(st.Pn) + ' W). Reduza a carga e rearme.', 'error', 4500); if (TM()) TM().emit('onUpsOverload', { id: u.id }); return; }
        if (st.modo === 'bateria') { const tFull = this.autonomia(u, st.P, 1) / 60; const antes = r.soc; r.soc = Math.max(0, r.soc - dh / Math.max(1e-3, tFull)); if (antes > 0.2 && r.soc <= 0.2) toast('🔋 Bateria do no-break abaixo de 20 %!', 'error', 4500); if (r.soc <= 0) { toast('🔋 Bateria esgotada — "' + (u.nome || spec(u).rotulo) + '" desligou a saída.', 'error', 4500); if (TM()) TM().emit('onUpsDepleted', { id: u.id }); } this._bipe(d); }
        else if (st.entrada && r.soc < 1) r.soc = Math.min(1, r.soc + dh / RECARGA_H);
      });
      // fator de potência → multa de reativo
      const fp = this.fatorPotencia(map); if (fp.P > 0 && fp.hasReactivePenalty) { const kWh = fp.P / 1000 * dh, tar = TM() ? (TM().estado.ponta ? TM().tarifa.ponta : TM().tarifa.foraPonta) : 0.6; d.reativo.kWhExcedente += kWh * (FP_REF / fp.FP - 1); d.reativo.reais += kWh * (FP_REF / fp.FP - 1) * tar; d.reativo.horasAbaixo += dh; }
      this._ultimoFP = fp;
      this._reavaliar(map, false);
      IT().salvar(map, { simulacao: true });   /* [184ª] era a cada passo do relógio (11× em 20 s): agora só a simulação, silenciosa, ≤ 1×/30 s */
    },
    _bipe(d) { if (!d.bipe) return; const ag = performance.now(); if (this._tBipe && ag - this._tBipe < 10000) return; this._tBipe = ag; try { const ctx = (window.AudioFX && AudioFX._ctx) || (this._ctx = this._ctx || new (window.AudioContext || window.webkitAudioContext)()); const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = 2900; g.gain.value = 0.05; o.connect(g); g.connect((window.AudioFX && AudioFX._ctx === ctx && AudioFX.destino) ? AudioFX.destino('alarmes') : ctx.destination); o.start(); o.stop(ctx.currentTime + 0.18);   /* [168ª] barramento "alarmes" */ } catch (e) { /* sem áudio */ } },

    // ─────────────── fator de potência ───────────────
    fpPadrao(o, cl, e) {
      if (e.fp) return +e.fp;
      if (cl === 'lampada') { const t = (o.eletrica && o.eletrica.lampada) || 'led'; return t === 'fluorescente' ? 0.55 : t === 'incandescente' ? 1 : 0.92; }
      if (cl === 'tomada') return 0.75;
      return e.esquema === 'tri' ? 0.85 : 0.8;
    },
    /** { P (W), Q (var), Qc (var compensado), FP, FPsem, hasReactivePenalty, kvarNecessario, bancos } */
    fatorPotencia(map) {
      map = map || IT().mapaAtivo(); const Ee = E(); if (!map || !Ee) return { P: 0, Q: 0, Qc: 0, FP: 1, FPsem: 1, hasReactivePenalty: false, kvarNecessario: 0 };
      const st = Ee.estado, sim = simAtiva(map); let Pe = 0, Qe = 0;
      listaDe(map, 'fp', (o) => { const cl = Ee.classeDe(o.tipo); return !!cl && cl !== 'interruptor' && cl !== 'quadro' && o.tipo !== 'banco_capacitores'; }).forEach((o) => {   /* [242ª] só os aparelhos elétricos (lista guardada) */
        const cl = Ee.classeDe(o.tipo); if (!cl || cl === 'interruptor' || cl === 'quadro' || o.tipo === 'banco_capacitores') return;
        if (sim && !st.res.alimentados.has(o.id)) return; if (!sim && !this.redeOk(map) && !(o.eletrica && o.eletrica.upsId)) return;
        const e = Ee.eDe(o); let W = 0;
        if (cl === 'lampada') W = +e.potencia || 0; else if (cl === 'tomada') W = (e.aparelhoLigado ? +e.potencia || 0 : 0) + (S() && S().cargaNaTomada ? S().cargaNaTomada(map, o.id) || 0 : 0); else if (cl === 'aparelho' && e.ligado !== false) W = +e.potencia || 0;
        if (W <= 0) return; const fp = Math.max(0.3, Math.min(1, this.fpPadrao(o, cl, e))); Pe += W; Qe += W * Math.tan(Math.acos(fp));
      });
      const P = TM() ? Math.max(Pe, TM().potenciaInstantanea(map)) : Pe, Q = Pe > 0 ? Qe * P / Pe : 0;
      const bancos = listaDe(map, 'bc', (o) => o.tipo === 'banco_capacitores'); let Qc = 0; const det = [];
      const qLivre = Math.max(0, Q - P * Math.tan(Math.acos(FP_ALVO)));
      bancos.forEach((b) => { const kvar = +((b.capacitor || {}).kvar) || 25, est = kvar * 1000 / 5, on = (b.capacitor || {}).ligado !== false && energiaBanco(map, b).ok; let n = 0; if (on) { n = Math.min(5, Math.round((qLivre - Qc) / est)); while (n > 0 && Qc + n * est > Q) n--; n = Math.max(0, n); Qc += n * est; }   /* estágio mais próximo do alvo 0,95, sem passar de capacitivo */ det.push({ id: b.id, kvar, estagios: n, on }); b._estagios = n; });
      const FPsem = P > 0 ? P / Math.hypot(P, Q) : 1, FP = P > 0 ? P / Math.hypot(P, Math.max(0, Q - Qc)) : 1;
      const kvarNec = Math.max(0, (Q - P * Math.tan(Math.acos(FP_ALVO))) / 1000);
      return { P: Math.round(P), Q: Math.round(Q), Qc: Math.round(Qc), FP: Math.round(FP * 1000) / 1000, FPsem: Math.round(FPsem * 1000) / 1000, hasReactivePenalty: P > 0 && FP < FP_REF, kvarNecessario: Math.round(kvarNec * 10) / 10, bancos: det };
    },
    hasReactivePenalty(map) { return this.fatorPotencia(map).hasReactivePenalty; },

    // ─────────────── 3D: tomadas estabilizadas em vermelho ───────────────
    quadro(view, eng) {
      const map = view._map, Ee = E(); if (!map || !Ee || !Ee._malhasPorId) return;
      { const ag = performance.now(), np = (eng._pickMeshes || []).length, no = (map.objects || []).length; if (this._pickCheck && ag - this._pickCheck.t < 1000 && this._pickCheck.np === np && this._pickCheck.no === no) return; this._pickCheck = { t: ag, np, no }; }   /* [241ª] varria os 23 mil objetos a cada quadro: agora 1×/s ou quando a cena muda */
      const tomadas = listaDe(map, 'tom', (o) => S() && S().classeDe(o.tipo) === 'tomada');   /* [242ª] só as tomadas (lista guardada) */
      const ids = tomadas.filter((o) => o.eletrica && o.eletrica.upsId).map((o) => o.id).sort();
      const sig = ids.join(',') + '|' + (eng._pickMeshes || []).length; if (sig === this._sigCor) return; this._sigCor = sig;
      const malhas = Ee._malhasPorId(eng), set = new Set(ids);
      tomadas.forEach((o) => { if (!S() || S().classeDe(o.tipo) !== 'tomada') return; (malhas.get(o.id) || []).forEach((m) => { const alvo = []; m.traverse ? m.traverse((n) => { if (n.isMesh) alvo.push(n); }) : alvo.push(m); alvo.forEach((n) => { if (!set.has(o.id) && !(n.userData.elMat && n.userData.upsCor)) return; const mt = Ee._matProprio(n); if (!mt || !mt.color) return; if (set.has(o.id)) { mt.color.setHex(0xc62828); n.userData.upsCor = true; } else { if (n.userData.elMat.cor != null) mt.color.setHex(n.userData.elMat.cor); n.userData.upsCor = false; } }); }); });
    },
    serialize(map) { return JSON.parse(JSON.stringify(this.dados(map))); },
    deserialize(map, s) { if (!s) return; Object.assign(this.dados(map), s); IT().salvar(map); },
  };
  window.PowerContinuity = PowerContinuity;
  const PC = PowerContinuity;

  // ─────────────── ganchos nos sistemas existentes ───────────────
  function ganchos() {
    const Ee = E(), Ss = S(), Ir = IR();
    if (Ee && !Ee._pcSimPatch) { Ee._pcSimPatch = true;
      const mm = Ee.montarModelo; Ee.montarModelo = function (map) { const M = mm.apply(this, arguments); if (!PC.redeOk(map)) M.quadros.forEach((q) => { const u = PC.upsDe(map, q._obj); q.ligado = q.ligado && !!(u && PC.upsSaida(map, u)); }); else M.quadros.forEach((q) => { const u = PC.upsDe(map, q._obj); if (u && !PC.upsSaida(map, u)) q.ligado = false; }); return M; };
      // painel elétrico de tomadas e quadros: "alimentação estabilizada (no-break)"
      const ph = Ee.painelObjetoHtml; Ee.painelObjetoHtml = function (obj) {
        let h = ph.apply(this, arguments); const cl = this.classeDe(obj.tipo); if (cl !== 'tomada' && cl !== 'quadro') return h;
        const map = this.mapaAtivo(); if (!map) return h; const ups = PC.nobreaks(map), sel = (obj.eletrica || {}).upsId || '';
        return h + `<label class="map-panel-field" title="Tomada/quadro ESTABILIZADO: alimentado pelo no-break (segura a carga na queda da concessionária, pela autonomia da bateria). Tomadas estabilizadas ficam vermelhas no 3D."><span>🔋 Estabilizada (no-break)</span><select id="pc-ups"><option value="">— rede comum —</option>${ups.map((u) => `<option value="${u.id}"${u.id === sel ? ' selected' : ''}>${InfraUI.esc(u.nome || spec(u).rotulo || u.tipo)} (${spec(u).potenciaVA || '?'} VA)</option>`).join('')}</select></label>${ups.length ? '' : '<div style="font-size:11px;color:var(--text-dim)">Coloque um no-break (categoria Redes) para estabilizar.</div>'}`;
      };
      const lp = Ee.ligarPainelObjeto; Ee.ligarPainelObjeto = function (panel, obj) { lp.apply(this, arguments); const s = panel.querySelector('#pc-ups'); if (s && !s._pc) { s._pc = true; s.addEventListener('change', () => { this.paraTodos(obj.id, (o) => { o.eletrica = Object.assign({}, o.eletrica || {}, { upsId: s.value || null }); }); const map = this.mapaAtivo(); if (map) { IT().salvar(map); PC._reavaliar(map, true); } }); } };
    }
    if (Ss && !Ss._pcSimPatch) { Ss._pcSimPatch = true;
      const te = PC._orig.tomadaEnergizada = Ss.tomadaEnergizada;
      Ss.tomadaEnergizada = function (map, tomadaId) {
        const t = map && (window.InfraRede && InfraRede._idx ? InfraRede._idx(map).porId.get(tomadaId) : (map.objects || []).find((x) => x.id === tomadaId)), u = t && PC.upsDe(map, t);   /* [213ª] índice */
        if (u) return PC.upsSaida(map, u);
        if (map && !PC.redeOk(map)) return false;
        return te.apply(this, arguments);
      };
    }
    if (Ir && !Ir._pcSimPatch) { Ir._pcSimPatch = true;
      const en = Ir.energizado; Ir.energizado = function (map, o) {
        map = map || (S() && S().mapaAtivo());
        // equipamento de rede no mesmo rack de um no-break → alimentado pelo no-break
        if (map && o && o.rackId && !ehNobreak(o) && RE() && RE().ehEquipRede && RE().ehEquipRede(o.tipo)) { const u = (window.InfraRede && InfraRede._idx ? (InfraRede._idx(map).porRack.get(o.rackId) || []) : (map.objects || [])).find((x) => x.rackId === o.rackId && ehNobreak(x));   /* [213ª] índice por rack */ if (u) { if (RE().garantirRede(o).ligado === false) return { ok: false, motivo: 'Equipamento desligado.' }; return PC.upsSaida(map, u) ? { ok: true, fonte: 'ups', upsId: u.id } : { ok: false, motivo: 'O no-break do rack está sem saída (' + PC.estadoUps(map, u).modo + ').', upsId: u.id }; } }
        if (map && o && ehNobreak(o)) { const st = PC.estadoUps(map, o); return st.saida ? { ok: true, fonte: st.modo === 'rede' ? 'tomada' : 'bateria' } : { ok: false, motivo: 'No-break ' + st.modo + '.' }; }
        const r = en.apply(this, arguments);
        if (r && r.ok && r.fonte === 'ideal' && map && !PC.redeOk(map)) return { ok: false, motivo: 'Queda da concessionária (sem energia da rede).' };
        return r;
      };
    }
  }
  ganchos(); document.addEventListener('DOMContentLoaded', ganchos);

  // ─────────────── banco de capacitores (tipo novo) ───────────────
  function construirBanco(eng, obj, baseY, wf, cw) {
    const T = eng.THREE, mk = IT().mat(T, wf, cw), g = IT().grupo(eng, obj, baseY);
    const cx = new T.Mesh(new T.BoxGeometry(0.8, 1.6, 0.5), mk(0xd9dcdf)); cx.position.y = 0.8; g.add(cx);
    const porta = new T.Mesh(new T.BoxGeometry(0.74, 1.5, 0.01), mk(0xc4c8cc)); porta.position.set(0, 0.8, 0.255); g.add(porta);
    const ctrl = new T.Mesh(new T.BoxGeometry(0.14, 0.14, 0.02), mk(0x1f2937)); ctrl.position.set(0, 1.25, 0.265); g.add(ctrl);
    const leds = []; for (let i = 0; i < 5; i++) { const l = new T.Mesh(new T.SphereGeometry(0.012, 8, 6), wf ? mk(0) : new T.MeshLambertMaterial({ color: 0x222222, emissive: 0x22ff66, emissiveIntensity: 0 })); l.position.set(-0.12 + i * 0.06, 1.05, 0.27); g.add(l); leds.push(l); }
    const pl = new T.Mesh(new T.BoxGeometry(0.12, 0.12, 0.005), mk(0xffd400)); pl.position.set(0, 0.55, 0.265); g.add(pl);   // placa "perigo — alta tensão"
    IT().pick(eng, obj, g, 0.8, 1.6, 0.5, baseY + 0.8);
    if (!eng._capRT) eng._capRT = new Map(); eng._capRT.set(obj.id, { obj, grupo: g, leds });
  }
  IT().registrar('banco_capacitores', { rotulo: 'Banco de capacitores automático (correção do FP)', categoria: 'eletrica', perfil: { w: 0.8, d: 0.5, h: 1.6, y0: 0, color: 0xd9dcdf }, icone: '<rect x="4" y="2" width="16" height="20" rx="1"/><path d="M9 7v6M12 7v6M15 7v6M8 16h8"/>', build: construirBanco,
    panelHtml(obj) { const c = Object.assign({ kvar: 25, ligado: true }, obj.capacitor || {}), fp = PC.fatorPotencia(); return `<div class="map-panel-section"><div class="map-panel-section-title">⚡ Banco de capacitores</div><label class="map-panel-field"><span>Ligado (controlador automático)</span><input type="checkbox" id="cap-on" ${c.ligado ? 'checked' : ''}></label><label class="map-panel-field" title="Potência reativa total; o controlador liga de 1 a 5 estágios iguais para chegar em FP 0,95 sem sobrecompensar."><span>Potência (kvar)</span><select id="cap-kvar">${[5, 10, 15, 25, 50, 75, 100].map((k) => `<option value="${k}"${k === +c.kvar ? ' selected' : ''}>${k} kvar (5 × ${k / 5})</option>`).join('')}</select></label><div class="map-panel-field" style="font-size:12px"><span>Instalação</span><span>FP ${InfraUI.num(fp.FPsem, 2)} → <b style="color:${fp.hasReactivePenalty ? '#ef4444' : '#22c55e'}">${InfraUI.num(fp.FP, 2)}</b> · ${obj._estagios || 0}/5 estágios · necessário ${InfraUI.num(fp.kvarNecessario, 1)} kvar</span></div><button type="button" class="btn sm secondary" id="cap-painel">🔋 Painel de energia</button></div>` + (window.Eletrica ? Eletrica.painelObjetoHtml(obj) : ''); },
    wirePanel(panel, obj) { const q = (s) => panel.querySelector(s); q('#cap-on')?.addEventListener('change', (e) => IT().gravar(obj.id, 'capacitor', { ligado: e.target.checked }, { refazer: false })); q('#cap-kvar')?.addEventListener('change', (e) => IT().gravar(obj.id, 'capacitor', { kvar: +e.target.value }, { refazer: false })); q('#cap-painel')?.addEventListener('click', () => EnergiaUI.abrir()); if (window.Eletrica) try { Eletrica.ligarPainelObjeto(panel, obj, null, null); } catch (er) { /* ignora */ } },
  });
  (function eletricaCap() { const Ee = E(); if (!Ee) return document.addEventListener('DOMContentLoaded', eletricaCap); Ee.CLASSE.banco_capacitores = 'aparelho'; Ee.PADRAO.banco_capacitores = { potencia: 12, esquema: 'tri', fp: 1 }; })();
  const energiaBanco = (map, o) => (window.HVACSystem ? HVACSystem.energia(map, o) : { ok: PowerContinuity.redeOk(map) });

  // ─────────────── relógio + quadro ───────────────
  if (TM()) { let ult = null; TM().on('onTick', () => { const tm = TM(), agora = tm.diaDoAno() * 24 + tm.hora(); if (ult == null) { ult = agora; return; } let dh = agora - ult; ult = agora; if (dh < 0) dh += 365 * 24; if (dh > 6) dh = 6; try { PC.passo(dh); } catch (e) { console.warn('[Energia]', e); } }); }
  if (window.EnvironmentTimeSystem) EnvironmentTimeSystem.porQuadro.push((dt, view, eng) => { PC.quadro(view, eng); if (eng._capRT) eng._capRT.forEach((rt, id) => { if (!rt.grupo.parent) { eng._capRT.delete(id); return; } rt.leds.forEach((l, i) => { if (l.material.emissive) l.material.emissiveIntensity = i < (rt.obj._estagios || 0) ? 1.6 : 0; }); }); });

  // ─────────────── painel ───────────────
  const EnergiaUI = {
    abrir() { this._p = InfraUI.painel('energia-painel', '🔋 Energia: no-breaks e fator de potência', { largura: 480, aoFechar: () => clearInterval(this._t) }); this.render(); clearInterval(this._t); this._t = setInterval(() => { if (!document.getElementById('energia-painel')) { clearInterval(this._t); return; } this.render(); }, 1000); },
    render() {
      const p = this._p, map = IT().mapaAtivo(); if (!p || !map) return; if (document.activeElement && p.corpo.contains(document.activeElement) && document.activeElement.tagName === 'SELECT') return;
      const d = PC.dados(map), esc = InfraUI.esc, n = InfraUI.num, fp = PC.fatorPotencia(map), ups = PC.nobreaks(map);
      const cor = { rede: '#22c55e', bateria: '#f59e0b', esgotado: '#ef4444', sobrecarga: '#ef4444', desligado: '#999' };
      p.corpo.innerHTML = `<div class="infra-kpi"><div>Concessionária<b style="color:${d.concessionaria ? '#22c55e' : '#ef4444'}">${d.concessionaria ? '🟢 normal' : '🔴 EM FALHA'}</b>${d.falhaAte != null ? 'volta em ' + n(Math.max(0, (d.falhaAte - (TM().diaDoAno() * 24 + TM().hora())) * 60), 0) + ' min' : ''}</div><div>Fator de potência<b style="color:${fp.hasReactivePenalty ? '#ef4444' : '#22c55e'}">${n(fp.FP, 3)}</b>${fp.hasReactivePenalty ? '⚠ abaixo de 0,92' : 'ok (≥ 0,92)'}</div><div>Multa de reativo<b>${InfraUI.reais(d.reativo.reais)}</b>${n(d.reativo.horasAbaixo, 1)} h abaixo</div></div>
        <div class="infra-lin">${d.concessionaria ? `<select id="en-dur"><option value="0">até restaurar</option><option value="5">5 min</option><option value="15" selected>15 min</option><option value="30">30 min</option><option value="60">1 h</option></select><button type="button" class="btn sm" id="en-falha" style="background:#b91c1c">⚡ Simular queda da concessionária</button>` : '<button type="button" class="btn sm" id="en-volta">🔌 Restaurar a rede</button>'}<label style="font-size:12px"><input type="checkbox" id="en-bipe" ${d.bipe ? 'checked' : ''}> bipe na bateria</label></div>
        <div class="pcb-sec">No-breaks (UPS)</div>${ups.length ? ups.map((u) => { const s = PC.estadoUps(map, u); return `<div class="pcb-slot" style="display:block"><b>${esc(u.nome || spec(u).rotulo)}</b> — ${spec(u).potenciaVA} VA / ${Math.round(s.Pn)} W · <span style="color:${cor[s.modo]}">${{ rede: 'na rede', bateria: 'NA BATERIA', esgotado: 'bateria esgotada', sobrecarga: 'DESLIGADO por sobrecarga', desligado: 'desligado' }[s.modo]}</span>
          <div style="display:flex;align-items:center;gap:6px;margin:3px 0"><div style="flex:1;height:9px;background:#333;border-radius:4px;overflow:hidden"><div style="width:${Math.round(s.soc * 100)}%;height:100%;background:${s.soc > 0.5 ? '#22c55e' : s.soc > 0.2 ? '#f59e0b' : '#ef4444'}"></div></div><span style="font-size:11px">${Math.round(s.soc * 100)} %</span></div>
          <div style="font-size:11.5px;color:var(--text-dim)">Carga ${s.P} W (${Math.round(s.carga * 100)} %) · autonomia ${s.modo === 'rede' ? 'cheia ' + n(PC.autonomia(u, s.P, 1), 0) : n(s.autonomiaMin, 0)} min${s.det.length ? ' · ' + s.det.map((x) => esc(x.nome) + ' ' + x.W + ' W').join(', ') : ' · nada estabilizado ainda (marque tomadas/quadro como "Estabilizada")'}</div>
          ${s.modo === 'sobrecarga' || s.modo === 'desligado' ? `<button type="button" class="btn sm secondary" data-rearmar="${u.id}">↺ Rearmar / ligar</button>` : `<button type="button" class="btn sm secondary" data-desl="${u.id}">⏻ Desligar</button>`}</div>`; }).join('') : '<div class="pcb-msg">Nenhum no-break no mapa (categoria Redes: no-break torre, 1U, 2U ou corporativo).</div>'}
        <div class="pcb-sec">Qualidade de energia (ANEEL REN 1000, art. 302)</div>
        <table><tr><td>Potência ativa</td><td><b>${n(fp.P / 1000, 2)} kW</b></td></tr><tr><td>Reativa (cargas)</td><td>${n(fp.Q / 1000, 2)} kvar</td></tr><tr><td>Compensada (capacitores)</td><td>${n(fp.Qc / 1000, 2)} kvar ${fp.bancos.map((b) => '· ' + b.estagios + '/5 est.').join(' ')}</td></tr><tr><td>FP sem / com banco</td><td>${n(fp.FPsem, 3)} → <b>${n(fp.FP, 3)}</b></td></tr><tr><td>Banco necessário p/ 0,95</td><td>${n(fp.kvarNecessario, 1)} kvar</td></tr></table>
        <div class="pcb-msg" style="color:var(--text-dim)">Na queda da concessionária só ficam ligados: tomadas/quadros "Estabilizada (no-break)", o rack com no-break e aparelhos com bateria própria. Autonomia pela curva de Peukert (k = 1,3). FP abaixo de 0,92 gera cobrança de excedente de reativo na conta.</div>`;
      const q = (s) => p.corpo.querySelector(s);
      q('#en-falha') && (q('#en-falha').onclick = () => { PC.simulateGridFailure(+q('#en-dur').value || null); this.render(); });
      q('#en-volta') && (q('#en-volta').onclick = () => { PC.restaurarRede(); this.render(); });
      q('#en-bipe').onchange = (e) => { d.bipe = e.target.checked; IT().salvar(map); };
      p.corpo.querySelectorAll('[data-rearmar]').forEach((b) => { b.onclick = () => { PC.rearmar(b.dataset.rearmar); this.render(); }; });
      p.corpo.querySelectorAll('[data-desl]').forEach((b) => { b.onclick = () => { PC.desligarUps(b.dataset.desl, false); this.render(); }; });
    },
  };
  window.EnergiaUI = EnergiaUI;
})();
