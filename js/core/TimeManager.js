/* js/core/TimeManager.js — [161ª rodada, 05/10/2026] Relógio e calendário do cenário (window.TimeManager).
 *
 * Pedido (prompt 12_tempo): "Sistema de Tempo e Clima Global (EnvironmentTimeSystem) [...] ciclo dia/noite e calendário de estações, integrando-se
 * de forma inteligente e de baixíssimo consumo de hardware com os motores já existentes (consumo elétrico de pico, eficiência térmica de HVAC e
 * geração de energia solar)". Este arquivo é só a LÓGICA (não conhece o Three.js): hora, dia do ano, posição do Sol (equações da NOAA),
 * temperatura externa, intensidade solar, posto tarifário e o histórico de kWh por faixa horária. O desenho (céu, Sol, sombras, neblina, luzes
 * internas) fica em js/core/EnvironmentTimeSystem.js e o clima (chuva, nuvens, relâmpagos) em js/core/WeatherEnvironmentSystem.js.
 *
 * OTIMIZAÇÃO (o porquê de cada escolha):
 *   - O tempo é UM número de ponto flutuante (`gameTime`, 0.0 = meia-noite, 24.0 = fim do dia) + o dia do ano. Nada de objetos Date por quadro.
 *   - O loop de 60 FPS NÃO recalcula o tempo: ele só soma o delta num acumulador (`acumular(dtMs)`); a lógica (Sol, temperatura, tarifa, kWh,
 *     eventos) roda em passos discretos de `passoMs` (padrão 500 ms reais). São ~2 recálculos por segundo em vez de 60.
 *   - Os outros sistemas NÃO são consultados daqui: o relógio só DISPARA eventos quando algo muda de verdade (padrão Observer + CustomEvent no
 *     window + SceneEventBus.emitGlobal para os Scripts de objeto). Quem precisa reage — e só quando precisa.
 *       onHourChanged               { hora, dia, ponta, diaUtil }        — virou a hora (o orçamento troca a tarifa de ponta 18h–21h)
 *       onTemperatureAmbientChanged { temperatura, anterior }            — mudou ≥ 0,1 °C (HVAC recalcula o esforço do chiller)
 *       onSolarIntensityChanged     { intensidade, elevacao, azimute }   — mudou ≥ 1 % (telhas fotovoltaicas recalculam a geração)
 *       onNightChanged              { noite }                            — o Sol cruzou o horizonte (luzes internas acendem/apagam)
 *       onDayChanged                { dia }                              — virou o dia (envelhecimento da rede de proteção etc.)
 *   - Fora do "Ver em 3D" (só o 2D aberto), um setInterval de 1 s mantém o relógio andando; com o 3D aberto quem alimenta é o próprio loop.
 *
 * FONTES DA HORA:
 *   'relogio' (padrão): a hora de sempre do app — "Hora do dia" das Configurações 3D (fixa, relógio do mundo ou hora do computador) e o dia do
 *               ano de hoje. Nada muda para quem não mexer.
 *   'cenario':  relógio PRÓPRIO do cenário, salvo com o mapa (hora exata, dia do ano e velocidade). 1× = tempo real; 60× = 1 min por segundo…
 *
 * PERSISTÊNCIA (IndexedDB, junto com o mapa — DB.saveMap): map.ambiente.tempo = serialize() =
 *   { fonte, gameTime, dia, velocidade, latitude, longitude, fuso, ajusteTemp, kWh: { ponta, foraPonta, porHora[24], custoEstimado } }
 */
(function () {
  'use strict';

  // ───────────────────────── constantes ─────────────────────────
  const RAD = Math.PI / 180;
  /** Padrão: São Paulo (Mirante de Santana). */
  const LOCAL_PADRAO = { latitude: -23.55, longitude: -46.63, fuso: -3 };
  /** Normais climatológicas (INMET) usadas na curva de temperatura: janeiro (máx 28,6 / mín 19,4) e julho (≈ 23,0 / 12,4). */
  const CLIMA = { maxMedia: 25.8, maxAmp: 2.8, minMedia: 15.9, minAmp: 3.5, diaMaisQuente: 30 };
  /** Posto tarifário (ANEEL): ponta = 3 h consecutivas em dias úteis; o mais comum é 18h–21h. */
  const PONTA = { inicio: 18, fim: 21 };
  const TARIFA_PADRAO = { foraPonta: 0.55, ponta: 1.65 };   // R$/kWh — referência editável (ver pesquisa: ponta ≈ 3× fora de ponta)

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ehBissexto = (ano) => (ano % 4 === 0 && ano % 100 !== 0) || ano % 400 === 0;
  function diaDoAnoDe(d) { const ini = new Date(d.getFullYear(), 0, 1); return Math.floor((d - ini) / 86400000) + 1; }

  // ───────────────────────── mapa ativo e salvamento (mesmo padrão de js/eletrica/el-app.js) ─────────────────────────
  const Mapas = {
    ativo() {
      const mv = window.MapView && MapView._map, v = window.View3D && View3D._map;
      if (mv && v && mv.id !== v.id) { const c = View3D._container; if (c && document.body.contains(c) && c.offsetParent !== null) return v; }
      return mv || v || null;
    },
    todos() { const out = []; [window.MapView && MapView._map, window.View3D && View3D._map].forEach((m) => { if (m && out.indexOf(m) < 0) out.push(m); }); return out; },
    /** Grava `chave` em map.ambiente de TODAS as cópias abertas do mesmo mapa (2D e 3D podem ser objetos diferentes). */
    gravar(map, chave, valor, opc) {   // [184ª] opc.silencioso: gravação sem acender o indicador (relógio do cenário)
      if (!map) return;
      const sil = !!(opc && opc.silencioso); this._sil = this._t ? (this._sil && sil) : sil;
      this.todos().forEach((m) => { if (m.id === map.id) { m.ambiente = m.ambiente || {}; m.ambiente[chave] = valor; } });
      clearTimeout(this._t);
      this._t = setTimeout(() => {
        const silencioso = this._sil; this._t = null;
        try {
          if (window.MapView && MapView._map && MapView._map.id === map.id && MapView._saveMap) MapView._saveMap('ambiente', { silencioso });
          else if (window.DB && DB.saveMap) DB.saveMap(map, { silencioso });
        } catch (e) { console.warn('[Ambiente] salvar:', e); }
      }, 400);
    },
  };

  // ───────────────────────── a classe ─────────────────────────
  class TimeManager {
    constructor() {
      this.fonte = 'relogio';
      this.gameTime = 12.0;          // 0.0 – 24.0 (só usado como fonte na fonte 'cenario'; na 'relogio' é espelho da hora do app)
      this.dia = diaDoAnoDe(new Date());
      this.ano = 0;                  // [162ª] anos completos do relógio do cenário (idade da rede de proteção etc.)
      this.velocidade = 60;          // segundos simulados por segundo real (fonte 'cenario')
      Object.assign(this, LOCAL_PADRAO);
      this.ajusteTemp = 0;           // °C somados à curva (cenário mais quente/frio)
      this.passoMs = 500;            // throttling da lógica
      this.tarifa = Object.assign({}, TARIFA_PADRAO);
      this.kWh = { ponta: 0, foraPonta: 0, porHora: new Array(24).fill(0), custo: 0 };
      this.estado = { hora: -1, temperatura: null, intensidade: null, noite: null, elevacao: 0, azimute: 0, ponta: false, potenciaW: 0 };
      this._acc = 0;
      this._ultimoTickReal = 0;
      this._ouvintes = {};
      this._mapaId = null;
      this._salvarAcc = 0;
      /** Fontes extras de carga elétrica (W) — outros módulos (HVAC, nobreak, data center) se registram aqui. fn(map) → W */
      this.fontesDeCarga = [];
      /** Multiplicador do clima na intensidade solar (WeatherEnvironmentSystem preenche: céu limpo 1, nublado/chuva/tempestade 0,1). */
      this.fatorClima = () => 1;
      /** Ajuste do clima na temperatura (°C) — nublado/chuva/tempestade esfriam. */
      this.ajusteClima = () => 0;
    }

    // ─────────────── Observer ───────────────
    on(ev, fn) { (this._ouvintes[ev] = this._ouvintes[ev] || []).push(fn); return () => this.off(ev, fn); }
    off(ev, fn) { const l = this._ouvintes[ev]; if (l) { const i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); } }
    emit(ev, dado) {
      (this._ouvintes[ev] || []).slice().forEach((fn) => { try { fn(dado); } catch (e) { console.warn('[TimeManager] ouvinte ' + ev + ':', e); } });
      try { window.dispatchEvent(new CustomEvent(ev, { detail: dado })); } catch (e) { /* navegador sem CustomEvent */ }
      try { if (window.SceneEventBus && SceneEventBus.emitGlobal) SceneEventBus.emitGlobal(ev, dado); } catch (e) { /* ignora */ }
    }

    // ─────────────── hora e calendário ───────────────
    /** Hora atual (0–24, fracionária). */
    hora() {
      if (this.fonte === 'cenario') return this.gameTime;
      const cfg = (window.MapConfig && MapConfig._cache) || {}, manual = cfg.horaDoDiaManual;
      if (manual === 'mundo') { const h = window.RelogioMundo && RelogioMundo.getHoraAtual && RelogioMundo.getHoraAtual(); if (h) return (+h.horas || 0) + (+h.minutos || 0) / 60 + (+h.segundos || 0) / 3600; }
      else if (manual != null && manual !== '' && !isNaN(+manual)) return +manual;
      const d = new Date(); return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
    }
    /** [173ª] Hora com precisão de MILISSEGUNDO (0–24, fracionária) — o que os ponteiros de varredura contínua precisam. hora() anda em
     *  passos (a lógica do cenário roda a cada 500 ms; a hora do computador vem em segundos inteiros); aqui o tempo entre os passos é somado:
     *  cenário = gameTime + (acumulado + tempo desde o último quadro) × velocidade; computador = Date com ms; relógio do mundo = RelogioMundo
     *  com ms. Fonte ÚNICA de hora dos relógios do cenário (CommercialClockSystem) — eles não contam tempo sozinhos. */
    horaExata() {
      if (this.fonte === 'cenario') {
        const extraMs = Math.min(1000, this._acc + (this._ultimoTickReal ? Math.max(0, performance.now() - this._ultimoTickReal) : 0));
        return ((this.gameTime + extraMs / 1000 * this.velocidade / 3600) % 24 + 24) % 24;
      }
      const cfg = (window.MapConfig && MapConfig._cache) || {}, manual = cfg.horaDoDiaManual;
      if (manual === 'mundo' && window.RelogioMundo && RelogioMundo.getHoraExata) return RelogioMundo.getHoraExata();
      if (manual !== 'mundo' && manual != null && manual !== '' && !isNaN(+manual)) return +manual;
      if (manual === 'mundo') return this.hora();
      const d = new Date(); return d.getHours() + d.getMinutes() / 60 + (d.getSeconds() + d.getMilliseconds() / 1000) / 3600;
    }
    diaDoAno() { return this.fonte === 'cenario' ? this.dia : diaDoAnoDe(new Date()); }
    /** Dia da semana (0 = domingo). Na fonte 'cenario', o dia do ano de 2026 decide (1º/jan/2026 = quinta). */
    diaDaSemana() { if (this.fonte !== 'cenario') return new Date().getDay(); return (4 + this.dia - 1) % 7; }
    horaTexto(h) { h = h == null ? this.hora() : h; const m = Math.floor((h % 1) * 60 + 1e-6); return String(Math.floor(h) % 24).padStart(2, '0') + ':' + String(m).padStart(2, '0'); }
    dataTexto() { const d = new Date(2026, 0, 1); d.setDate(this.diaDoAno()); return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' }); }
    estacao() {
      // hemisfério sul: verão (21/12–20/03), outono, inverno (21/06–22/09), primavera
      const d = this.diaDoAno(), sul = this.latitude < 0;
      const n = d < 80 || d >= 355 ? 0 : d < 172 ? 1 : d < 266 ? 2 : 3;
      return (sul ? ['Verão', 'Outono', 'Inverno', 'Primavera'] : ['Inverno', 'Primavera', 'Verão', 'Outono'])[n];
    }

    // ─────────────── Sol (NOAA) ───────────────
    /** Posição do Sol para a hora/dia atuais: { elevacao (graus), azimute (graus, a partir do Norte, horário), dir:{x,y,z} no mundo 3D }.
     *  Mundo do app: Norte = topo do mapa 2D = −z; Leste = +x. */
    sol(h, dia) {
      h = h == null ? this.hora() : h; dia = dia == null ? this.diaDoAno() : dia;
      const ano = 2026, nDias = ehBissexto(ano) ? 366 : 365;
      const g = (2 * Math.PI / nDias) * (dia - 1 + (h - 12) / 24);                                          // ano fracionário γ
      const eqtime = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
      const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
      const offset = eqtime + 4 * this.longitude - 60 * this.fuso;                                          // minutos
      const tst = h * 60 + offset;                                                                          // tempo solar verdadeiro (min)
      const ha = (tst / 4 - 180) * RAD;                                                                     // ângulo horário
      const lat = this.latitude * RAD;
      const cosZ = clamp(Math.sin(lat) * Math.sin(decl) + Math.cos(lat) * Math.cos(decl) * Math.cos(ha), -1, 1);
      const zen = Math.acos(cosZ), elev = 90 - zen / RAD;
      // azimute (a partir do Norte, sentido horário): cos(180 − θ) = −(sen lat · cos z − sen decl) / (cos lat · sen z)
      let az = 180;
      const sz = Math.sin(zen);
      if (sz > 1e-6) { const c = clamp(-(Math.sin(lat) * cosZ - Math.sin(decl)) / (Math.cos(lat) * sz), -1, 1); az = 180 - Math.acos(c) / RAD; if (ha > 0) az = 360 - az; }
      const e = elev * RAD, a = az * RAD;
      return { elevacao: elev, azimute: (az + 360) % 360, declinacao: decl / RAD, dir: { x: Math.cos(e) * Math.sin(a), y: Math.sin(e), z: -Math.cos(e) * Math.cos(a) } };
    }
    /** Nascer/pôr do Sol aproximados (busca de 2 min em 2 min no dia de hoje) — para o painel. */
    nascerPor() {
      let nasc = null, por = null, prev = this.sol(0).elevacao;
      for (let m = 2; m <= 1440; m += 2) { const e = this.sol(m / 60).elevacao; if (prev < 0 && e >= 0 && nasc == null) nasc = m / 60; if (prev >= 0 && e < 0) por = m / 60; prev = e; }
      return { nascer: nasc, por };
    }
    /** Intensidade solar 0–1 (sol a pino = 1; inclinado = menos; noite = 0), já com o fator do clima. */
    intensidadeSolar(s) { s = s || this.sol(); return clamp(Math.sin(Math.max(0, s.elevacao) * RAD), 0, 1) * clamp(this.fatorClima(), 0, 1); }

    // ─────────────── temperatura externa ───────────────
    /** Curva diária: mínima ~6h, máxima ~15h, amplitudes pela estação (dia do ano), + ajuste do clima e do usuário. */
    temperaturaExterna(h, dia) {
      h = h == null ? this.hora() : h; dia = dia == null ? this.diaDoAno() : dia;
      const sazonal = Math.cos(2 * Math.PI * (dia - CLIMA.diaMaisQuente) / 365) * (this.latitude < 0 ? 1 : -1);
      const tMax = CLIMA.maxMedia + CLIMA.maxAmp * sazonal, tMin = CLIMA.minMedia + CLIMA.minAmp * sazonal;
      // aquecimento das 6h às 15h (meia senoide), resfriamento das 15h às 6h do dia seguinte (decaimento suave)
      let f;
      if (h >= 6 && h <= 15) f = 0.5 - 0.5 * Math.cos(Math.PI * (h - 6) / 9);
      else { const t = h > 15 ? h - 15 : h + 9; f = 0.5 + 0.5 * Math.cos(Math.PI * t / 15); }
      return tMin + (tMax - tMin) * f + this.ajusteTemp + (+this.ajusteClima() || 0);
    }

    // ─────────────── tarifa (posto horário) ───────────────
    postoTarifario(h) {
      h = h == null ? this.hora() : h; const dw = this.diaDaSemana(), util = dw >= 1 && dw <= 5;
      const ponta = util && h >= PONTA.inicio && h < PONTA.fim;
      return { ponta, diaUtil: util, rotulo: ponta ? 'Ponta (18h–21h)' : 'Fora de ponta', tarifa: ponta ? this.tarifa.ponta : this.tarifa.foraPonta };
    }

    // ─────────────── consumo instantâneo (W) ───────────────
    /** Soma das cargas ativas: com a simulação elétrica ligada, a carga calculada por quadro (lâmpadas acesas, aparelhos e PCs nas tomadas); sem
     *  ela, uma estimativa (lâmpadas do mapa + aparelhos ligados nas tomadas). Mais as fontes registradas (HVAC, nobreak…). */
    potenciaInstantanea(map) {
      map = map || Mapas.ativo(); if (!map) return 0;
      let W = 0;
      const E = window.Eletrica, st = E && E.estado;
      if (map.eletrica && map.eletrica.ativo && st && st.mapaId === map.id && st.sis && st.sis._carga) {
        Object.values(st.sis._carga.porQuadro || {}).forEach((q) => { W += +q.P || 0; });
      } else if (E) {
        (window.Desempenho && Desempenho.daClasse ? Desempenho.daClasse(map, 'eletrica', (t) => !!E.classeDe(t)) : (map.objects || [])).forEach((o) => {   /* [379ª] só o que é elétrico (era o mapa inteiro a cada passo do relógio) */
          const cl = E.classeDe(o.tipo); if (!cl) return; const e = E.eDe(o);
          if (cl === 'lampada') W += +e.potencia || 0;
          else if (cl === 'tomada') W += (e.aparelhoLigado ? +e.potencia || 0 : 0) + (window.PCSim && PCSim.cargaNaTomada ? PCSim.cargaNaTomada(map, o.id) || 0 : 0);
          else if (cl === 'aparelho' && e.ligado !== false) W += +e.potencia || 0;
        });
      }
      this.fontesDeCarga.forEach((fn) => { try { W += +fn(map) || 0; } catch (e) { /* fonte com erro não para o relógio */ } });
      return W;
    }

    // ─────────────── o passo lógico ───────────────
    /** Chamado pelo loop do 3D (a cada quadro) ou pelo setInterval do 2D: só ACUMULA; a lógica roda a cada `passoMs`. */
    acumular(dtMs) {
      this._ultimoTickReal = performance.now();
      this._acc += dtMs;
      if (this._acc < this.passoMs) return false;
      const dt = this._acc; this._acc = 0;
      this.passo(dt);
      return true;
    }
    /** Avança `dtMs` reais: relógio (fonte 'cenario'), Sol, temperatura, tarifa, kWh e eventos. */
    passo(dtMs) {
      const map = Mapas.ativo();
      if (map && map.id !== this._mapaId) { this._mapaId = map.id; this.deserialize((map.ambiente || {}).tempo); }
      const horaAntes = this.hora();
      let dtSimH;
      if (this.fonte === 'cenario') {
        dtSimH = dtMs / 1000 * this.velocidade / 3600;
        this.gameTime += dtSimH;
        while (this.gameTime >= 24) { this.gameTime -= 24; if (this.dia >= 365) { this.dia = 1; this.ano++; } else this.dia++; this.emit('onDayChanged', { dia: this.dia, ano: this.ano }); }
      } else {
        // na fonte 'relogio' o tempo simulado anda com o relógio do mundo (velocidade dele) ou com o real
        const v = (window.RelogioMundo && RelogioMundo.getConfig && (((window.MapConfig && window.MapConfig._cache) || {}).horaDoDiaManual === 'mundo'))   /* [214ª] MapConfig pode ainda não existir (aviso no console) */ ? (+RelogioMundo.getConfig().velocidade || 1) : 1;
        dtSimH = dtMs / 1000 * v / 3600;
      }
      void horaAntes;
      const h = this.hora(), s = this.sol(h), st = this.estado;
      st.elevacao = s.elevacao; st.azimute = s.azimute; st.dir = s.dir;
      // hora inteira mudou → tarifa
      const hi = Math.floor(h);
      const posto = this.postoTarifario(h);
      if (hi !== st.hora) { st.hora = hi; st.ponta = posto.ponta; this.emit('onHourChanged', { hora: hi, dia: this.diaDoAno(), ponta: posto.ponta, diaUtil: posto.diaUtil, tarifa: posto.tarifa }); }
      // temperatura
      const T = Math.round(this.temperaturaExterna(h) * 10) / 10;
      if (st.temperatura == null || Math.abs(T - st.temperatura) >= 0.1) { const ant = st.temperatura; st.temperatura = T; this.emit('onTemperatureAmbientChanged', { temperatura: T, anterior: ant }); }
      // intensidade solar
      const I = Math.round(this.intensidadeSolar(s) * 100) / 100;
      if (st.intensidade == null || Math.abs(I - st.intensidade) >= 0.01) { st.intensidade = I; this.emit('onSolarIntensityChanged', { intensidade: I, elevacao: s.elevacao, azimute: s.azimute }); }
      // noite: Sol abaixo do horizonte (com 0,5° de histerese para não piscar no limite)
      const noite = st.noite ? s.elevacao < 0.5 : s.elevacao < -0.5;
      if (noite !== st.noite) { st.noite = noite; this.emit('onNightChanged', { noite }); }
      // consumo: kWh por faixa horária (integração retangular a cada passo — erro desprezível com passos de 0,5 s)
      const W = this.potenciaInstantanea(map); st.potenciaW = W;
      if (map && dtSimH > 0 && W > 0) {
        const kwh = W / 1000 * dtSimH;
        this.kWh[posto.ponta ? 'ponta' : 'foraPonta'] += kwh;
        this.kWh.porHora[hi] = (this.kWh.porHora[hi] || 0) + kwh;
        this.kWh.custo += kwh * posto.tarifa;
      }
      // salva com o mapa de vez em quando (a hora do cenário e o kWh acumulado) — não a cada passo
      this._salvarAcc += dtMs;
      // [184ª] era a cada 15 s com o indicador de "salvo": o relógio andando não é alteração da pessoa — agora a cada 60 s, em silêncio
      if (map && this._salvarAcc > 60000) { this._salvarAcc = 0; this.salvar(map, { silencioso: true }); }
      this.emit('onTick', { hora: h, sol: s, temperatura: T, intensidade: I, noite, potenciaW: W });
    }

    // ─────────────── comandos ───────────────
    _mudou(salvar) { this.estado.hora = -1; this.estado.temperatura = null; this.estado.intensidade = null; this.passo(0); if (salvar !== false) this.salvar(); }
    setFonte(f) { if (f !== 'cenario' && f !== 'relogio') return; if (f === 'cenario' && this.fonte !== 'cenario') { this.gameTime = this.hora(); this.dia = this.diaDoAno(); } this.fonte = f; this._mudou(); }
    setHora(h) { if (this.fonte !== 'cenario') this.setFonte('cenario'); this.gameTime = ((+h % 24) + 24) % 24; this._mudou(); }
    setDia(d) { if (this.fonte !== 'cenario') this.setFonte('cenario'); this.dia = clamp(Math.round(+d) || 1, 1, 365); this._mudou(); }
    setVelocidade(v) { this.velocidade = clamp(+v || 1, 0, 86400); this._mudou(); }
    setLocal(lat, lon, fuso) { if (isFinite(+lat)) this.latitude = clamp(+lat, -66, 66); if (isFinite(+lon)) this.longitude = clamp(+lon, -180, 180); if (isFinite(+fuso)) this.fuso = clamp(+fuso, -12, 14); this._mudou(); }
    setAjusteTemperatura(v) { this.ajusteTemp = clamp(+v || 0, -15, 15); this._mudou(); }
    zerarConsumo() { this.kWh = { ponta: 0, foraPonta: 0, porHora: new Array(24).fill(0), custo: 0 }; this.salvar(); }

    // ─────────────── persistência ───────────────
    serialize() {
      return { fonte: this.fonte, gameTime: Math.round(this.gameTime * 10000) / 10000, dia: this.dia, ano: this.ano, velocidade: this.velocidade, latitude: this.latitude, longitude: this.longitude, fuso: this.fuso, ajusteTemp: this.ajusteTemp,
        tarifa: Object.assign({}, this.tarifa), kWh: { ponta: +this.kWh.ponta.toFixed(4), foraPonta: +this.kWh.foraPonta.toFixed(4), porHora: this.kWh.porHora.map((x) => +(+x || 0).toFixed(4)), custo: +this.kWh.custo.toFixed(2) } };
    }
    deserialize(d) {
      d = d || {};
      this.fonte = d.fonte === 'cenario' ? 'cenario' : 'relogio';
      this.gameTime = isFinite(+d.gameTime) ? ((+d.gameTime % 24) + 24) % 24 : 12;
      this.dia = clamp(Math.round(+d.dia) || diaDoAnoDe(new Date()), 1, 365);
      this.ano = Math.max(0, Math.round(+d.ano) || 0);
      this.velocidade = isFinite(+d.velocidade) ? +d.velocidade : 60;
      this.latitude = isFinite(+d.latitude) ? +d.latitude : LOCAL_PADRAO.latitude;
      this.longitude = isFinite(+d.longitude) ? +d.longitude : LOCAL_PADRAO.longitude;
      this.fuso = isFinite(+d.fuso) ? +d.fuso : LOCAL_PADRAO.fuso;
      this.ajusteTemp = isFinite(+d.ajusteTemp) ? +d.ajusteTemp : 0;
      this.tarifa = Object.assign({}, TARIFA_PADRAO, d.tarifa || {});
      const k = d.kWh || {};
      this.kWh = { ponta: +k.ponta || 0, foraPonta: +k.foraPonta || 0, porHora: Array.isArray(k.porHora) && k.porHora.length === 24 ? k.porHora.map((x) => +x || 0) : new Array(24).fill(0), custo: +k.custo || 0 };
      this.estado.hora = -1; this.estado.temperatura = null; this.estado.intensidade = null; this.estado.noite = null;
      return this;
    }
    salvar(map, opc) { map = map || Mapas.ativo(); if (map) Mapas.gravar(map, 'tempo', this.serialize(), opc); }
  }

  // ───────────────────────── seções extras das Configurações 3D (registro compartilhado pelos módulos das rodadas 161+) ─────────────────────────
  // Cada módulo registra { id, ordem, html(cfg) → string, wire(modal, cfg, MapConfig) }; js/mapconfig.js chama html() e wire() ao abrir o modal.
  if (!window.MapConfigExtras) {
    window.MapConfigExtras = {
      itens: [],
      registrar(x) { const i = this.itens.findIndex((y) => y.id === x.id); if (i >= 0) this.itens[i] = x; else this.itens.push(x); this.itens.sort((a, b) => (a.ordem || 0) - (b.ordem || 0)); },
      html(cfg) { return this.itens.map((x) => { try { return x.html(cfg || {}); } catch (e) { console.warn('[MapConfigExtras] ' + x.id + ':', e); return ''; } }).join(''); },
      wire(modal, cfg, mc) { this.itens.forEach((x) => { try { if (x.wire) x.wire(modal, cfg || {}, mc); } catch (e) { console.warn('[MapConfigExtras] ' + x.id + ':', e); } }); },
    };
  }

  const TM = new TimeManager();
  TM.Mapas = Mapas; TM.TimeManager = TimeManager; TM.PONTA = PONTA; TM.LOCAL_PADRAO = LOCAL_PADRAO; TM.CLIMA = CLIMA;
  window.TimeManager = TM;

  // [184ª] o relógio do cenário agora grava só a cada 60 s (em silêncio): ao fechar/recarregar a aba, grava a hora na hora (melhor esforço)
  window.addEventListener('pagehide', () => {
    try { const map = Mapas.ativo(); if (!map || !window.DB || !DB.saveMap) return; const v = TM.serialize(); Mapas.todos().forEach((m) => { if (m.id === map.id) { m.ambiente = m.ambiente || {}; m.ambiente.tempo = v; } }); DB.saveMap(map, { immediate: true, silencioso: true }).catch(() => {}); } catch (e) { /* ignora */ }
  }, { capture: true });

  // relógio andando com só o 2D aberto (o 3D, quando aberto, alimenta pelo próprio loop — ver EnvironmentTimeSystem.tick)
  let ult = performance.now();
  setInterval(() => {
    const agora = performance.now(), dt = agora - ult; ult = agora;
    if (agora - TM._ultimoTickReal < 1500) return;   // o loop do 3D já está alimentando
    try { TM.passo(dt); } catch (e) { console.warn('[TimeManager] passo:', e); }
  }, 1000);
})();
