/* js/core/AudioManager.js — [168ª rodada, 05/10/2026] Ecossistema de som unificado (window.UnifiedAudioManager, apelido window.AudioManager).
 *
 * Pedido (prompt "som"): "um ecossistema completo de som otimizado (UnifiedAudioManager): áudio tridimensional dinâmico local, sons globais de
 * ambiente e síntese de áudio procedural para eventos mecânicos." O que este módulo faz:
 *
 * 1. NÚCLEO E ÁUDIO ESPACIAL
 *    - UM só THREE.AudioListener, filho direto da câmera do 3D (camera.add(listener)) = os "ouvidos" do usuário. O AudioContext é o mesmo de
 *      js/audio.js (AudioFX), criado só no 1º clique/tecla (política de autoplay dos navegadores).
 *    - createSpatialSource(alvo, url|gerador, opc): THREE.PositionalAudio com queda acústica realista: setRefDistance(1.0), setRolloffFactor(2.0),
 *      setDistanceModel('exponential') → ganho = (d / 1 m)^−2 (cai 6 dB a cada vez que a distância dobra, como uma fonte pontual ao ar livre).
 *      `alvo` pode ser uma malha (o som vira filho dela, como pedido) ou o id de um objeto do mapa (uma "âncora" segue a posição dele).
 *      `url`: carrega com THREE.AudioLoader (assíncrono) quando o app está num servidor (http/https). Aberto direto do arquivo (file:///) o navegador
 *      proíbe ler arquivos locais — então usa o gerador procedural de reserva (opc.reserva) e avisa uma vez no console.
 * 2. SÍNTESE PROCEDURAL — js/core/AudioSynthesizer.js (cliques, bip do POST, sirene, ventoinha, chuva, vento, zumbido, máquinas, vozes).
 * 3. HIERARQUIA DE FONTES (cada uma num "barramento" com volume próprio, todos num ganho mestre):
 *    - ambiente: chuva e vento em THREE.Audio (estéreo global, sem posição). O volume segue o WeatherEnvironmentSystem com Tween.js
 *      (gain.setValueAtTime a cada quadro da interpolação). Dentro de um cômodo coberto o som de fora fica abafado (passa-baixa 700 Hz). Trovão idem.
 *    - pc: ventoinha de cada computador ligado (pitch/rpm sobe no POST, com muitas janelas abertas e no superaquecimento; some ao desligar), bip de
 *      800 Hz por 0,15 s quando o POST passa (3 bips longos se o POST falha) e um CANAL DEDICADO por PC para os sons dos 3 sistemas simulados.
 *    - maquinas: chiller/torre (ronco grave), switches de rede ligados (chiado agudo), motor das câmeras PTZ e do carro (js/audio.js).
 *    - alarmes: sirene contínua 600 ↔ 1200 Hz nas sirenes/central quando o alarme dispara (até 4 min) e o bipe do no-break.
 *    - insetos: zumbido agudo oscilante preso ao enxame (THREE.Points) de cada lâmpada; o volume acompanha a opacidade do enxame (lâmpada
 *      apagada → os insetos somem → o zumbido vai a zero).
 *    - efeitos: interruptores (clique 300 → 150 Hz) e portas (o mesmo pulso + baque, com volume proporcional à velocidade com que a porta bate).
 *    - personagens: vozes curtas da Ovelha e do Urso (169ª rodada) — AudioManager.voz(perfil, alvo).
 * 4. PERFORMANCE
 *    - CULLING ACÚSTICO (a cada 250 ms): fonte contínua fora do campo de visão (THREE.Frustum) e a mais de 4 m, ou a mais de `distMax` (25 m), ou
 *      num bloco inativo do mapa (gancho chunkAtivo(x, z), usado pelos mapas extensos) → para os osciladores e desconecta do grafo. Volta sozinha.
 *    - LIMPEZA: objeto removido do mapa (ou som desligado) → remover(): stop(), disconnect() de todos os nós, buffer = null, sai da cena.
 *    - Fora do "Ver em 3D" nenhuma fonte contínua fica tocando.
 * PREFERÊNCIAS: liga/desliga, volume geral e por categoria (botão 🔊 Som no 3D) — guardadas neste navegador (localStorage).
 */
(function () {
  'use strict';
  const SY = () => window.AudioSynthesizer;
  const CHAVE = 'catalogo.audio';
  const CATS = {
    ambiente: { rotulo: '🌧️ Ambiente (chuva, vento, trovão)', vol: 0.7 },
    efeitos: { rotulo: '🔘 Interruptores e portas', vol: 0.8 },
    pc: { rotulo: '🖥️ Computadores (ventoinhas, bips, sistemas)', vol: 0.6 },
    maquinas: { rotulo: '⚙️ Máquinas (chiller, switches, motores)', vol: 0.6 },
    mecanica: { rotulo: '🕰️ Mecanismos (manivelas, prensas, relés, impressora 3D)', vol: 0.8 },   /* [376ª] js/oficina/som-mecanico-376.js */
    alarmes: { rotulo: '🚨 Alarmes, sirenes e no-break', vol: 0.7 },
    insetos: { rotulo: '🦟 Insetos', vol: 0.6 },
    personagens: { rotulo: '🐑 Personagens', vol: 0.8 },
    transporte: { rotulo: '🚆 Transporte (trens, estações, VilaTrilhos)', vol: 0.7 },   /* [209ª] od-transporte.js */
    sintetizador: { rotulo: '🎛️ Ruidário e efeitos dos scripts', vol: 0.8 },   /* [222ª] AudioKit / Sfxr */
    musica: { rotulo: '🎵 Música de fundo', vol: 0.35 },   /* [227ª] js/core/AmbienteMusical.js (música gerada na hora) */
    ambiente3d: { rotulo: '🌳 Sons do lugar (relógios, pássaros, grilos, eletrodomésticos)', vol: 0.6 },   /* [227ª] sons 3D de ambiente */
  };
  const ler = () => { try { return JSON.parse(localStorage.getItem(CHAVE) || 'null'); } catch (e) { return null; } };

  class UnifiedAudioManager {
    constructor() {
      const p = ler() || {};
      this.prefs = { ativo: p.ativo !== false, mestre: p.mestre == null ? 0.8 : +p.mestre, cats: {}, mudo: Object.assign({}, p.mudo || {}) };
      Object.keys(CATS).forEach((k) => { this.prefs.cats[k] = p.cats && p.cats[k] != null ? +p.cats[k] : CATS[k].vol; });
      this.ctx = null; this.mestre = null; this.analisador = null; this.bus = {}; this.listener = null;
      this.fontes = new Map();      // id → { id, audio, ancora, alvo, cat, gerador, handle, ativo, opc }
      this.amb = { chuva: null, vento: null, filtro: null, alvo: { chuva: 0, vento: 0 }, tw: {}, dentro: false };
      this._ancoras = null; this._tCull = 0; this._ultTick = 0; this._seq = 0; this._fasesPC = {}; this._portas = new Map(); this._avisouUrl = false;
      this.historico = [];          // últimos eventos sonoros (depuração e testes): { t, id, cat, rotulo }
      this.chunkAtivo = null;       // (x, z) → bool — preenchido pelos mapas extensos (170ª); null = tudo ativo
      this._vigia = setInterval(() => { if (this.ctx && performance.now() - this._ultTick > 1500) this._pausarTudo(); }, 1000);
    }
    get CATS() { return CATS; }

    // ─────────────── núcleo ───────────────
    /** Cria (uma vez) o grafo: barramentos → mestre → analisador → saída; listener do Three.js no mesmo AudioContext. */
    pronto() {
      if (this.listener) return this.ctx && this.ctx.state === 'running';
      const A = window.AudioFX; if (A && A._ensureUnlockListeners) A._ensureUnlockListeners();
      const ctx = A && A._ctx; if (!ctx || !window.THREE || !THREE.AudioListener) return false;
      this.ctx = ctx;
      this.mestre = ctx.createGain(); this.analisador = ctx.createAnalyser(); this.analisador.fftSize = 1024;
      /* [222ª] limitador mestre: muitos sons juntos (chuva + sirene + ventoinhas…) nunca passam de 0 dBFS (sem distorção/estalo) */
      this.limitador = ctx.createDynamicsCompressor(); this.limitador.threshold.value = -2; this.limitador.knee.value = 3; this.limitador.ratio.value = 20; this.limitador.attack.value = 0.002; this.limitador.release.value = 0.25;
      this.mestre.connect(this.limitador); this.limitador.connect(this.analisador); this.analisador.connect(ctx.destination);
      Object.keys(CATS).forEach((k) => { const g = ctx.createGain(); g.connect(this.mestre); this.bus[k] = g; });
      this.aplicarVolumes();
      try { THREE.AudioContext.setContext(ctx); } catch (e) { /* ignora */ }
      this.listener = new THREE.AudioListener(); this.listener.name = 'audio:ouvinte';
      return ctx.state === 'running';
    }
    /** Nó de entrada de uma categoria (para sons sem posição de outros módulos). Sem áudio iniciado: o destino do contexto (ou null). */
    destino(cat) { if (!this.ctx && !this.pronto()) return null; return this.bus[cat] || this.mestre || this.ctx.destination; }
    aplicarVolumes() {
      if (!this.mestre) return; const t = this.ctx.currentTime;
      this.mestre.gain.setTargetAtTime(this.prefs.ativo ? this.prefs.mestre : 0, t, 0.05);
      Object.keys(this.bus).forEach((k) => this.bus[k].gain.setTargetAtTime(this.prefs.mudo[k] ? 0 : this.prefs.cats[k], t, 0.05));
    }
    salvarPrefs() { try { localStorage.setItem(CHAVE, JSON.stringify(this.prefs)); } catch (e) { /* navegador sem armazenamento: vale só nesta sessão */ } }
    definir(patch) { Object.assign(this.prefs, patch || {}); this.aplicarVolumes(); this.salvarPrefs(); if (!this.prefs.ativo) this._pausarTudo(); }
    /** Nível RMS atual da saída (0..1) — usado nos testes e no medidor do painel. */
    nivel() { if (!this.analisador) return 0; const a = new Float32Array(this.analisador.fftSize); this.analisador.getFloatTimeDomainData(a); let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * a[i]; return Math.sqrt(s / a.length); }

    // ─────────────── fontes espaciais ───────────────
    /** Cria uma fonte 3D. alvo: Object3D (o som vira filho dela) | id de objeto do mapa | {x,y,z}. fonte: url (string) ou gerador(ctx, destino) → handle.
     *  opc: { id, cat, vol, loop, continuo, refDistance=1, rolloff=2, modelo='exponential', distMax=25, reserva: gerador para file:/// }. Devolve o id.
     *  [209ª] opc.semFrustum: o culling ignora o campo de visão (só distância/bloco) — trens que passam atrás de quem ouve continuam soando. */
    createSpatialSource(alvo, fonte, opc = {}) {
      if (!this.pronto()) return null;
      const id = opc.id || 'src' + (++this._seq); if (this.fontes.has(id)) this.remover(id);
      const audio = new THREE.PositionalAudio(this.listener);
      audio.setRefDistance(opc.refDistance == null ? 1.0 : opc.refDistance); audio.setRolloffFactor(opc.rolloff == null ? 2.0 : opc.rolloff); audio.setDistanceModel(opc.modelo || 'exponential');
      audio.setVolume(opc.vol == null ? 1 : opc.vol); audio.name = 'audio:' + id;
      try { audio.gain.disconnect(); } catch (e) { /* ignora */ } audio.gain.connect(this.bus[opc.cat] || this.mestre);   // passa pelo barramento da categoria
      const f = { id, audio, ancora: null, alvo, cat: opc.cat || 'efeitos', gerador: null, handle: null, ativo: false, opc, url: null };
      if (alvo && alvo.isObject3D) alvo.add(audio);
      else { f.ancora = new THREE.Object3D(); f.ancora.name = 'audio-ancora:' + id; f.ancora.add(audio); this._grupoAncoras().add(f.ancora); this._posicionar(f); }
      if (typeof fonte === 'function') f.gerador = fonte;
      else if (typeof fonte === 'string') {
        if (/^https?:/.test(location.protocol)) { f.url = fonte; new THREE.AudioLoader().load(fonte, (buf) => { if (!this.fontes.has(id)) return; audio.setBuffer(buf); audio.setLoop(opc.loop !== false && !!opc.continuo); if (f.ativo) try { audio.play(); } catch (e) { /* ignora */ } }, undefined, () => { f.url = null; f.gerador = opc.reserva || null; if (f.ativo) this._ligar(f); }); }
        else { if (!this._avisouUrl) { this._avisouUrl = true; console.info('[Som] Aberto como arquivo (file:///): o navegador não deixa ler áudio local — usando som sintetizado.'); } f.gerador = opc.reserva || null; }
      }
      this.fontes.set(id, f); this.historico.push({ t: Date.now(), id, cat: f.cat, rotulo: opc.rotulo || id }); if (this.historico.length > 40) this.historico.shift();
      if (!opc.continuo) this._ligar(f);   // som pontual: toca já (o culling cuida só dos contínuos)
      return id;
    }
    /** Som pontual numa posição: cria a fonte, toca o gerador e desmonta tudo quando termina. */
    tocarEm(alvo, gerador, opc = {}) {
      if (window.Acess376) Acess376.som(alvo, { rotulo: opc.rotulo, cat: opc.cat, forca: opc.vol == null ? 0.8 : Math.min(1, opc.vol) });   /* [376ª] antes das saídas: quem não ouve costuma deixar o som desligado */
      if (!this.prefs.ativo || this.prefs.mudo[opc.cat] || !this.pronto()) return null;
      /* [222ª] limite de sons pontuais simultâneos (um script em laço não entope o áudio): passou de 24, o novo é ignorado */
      let pont = 0; this.fontes.forEach((f) => { if (!f.opc.continuo) pont++; }); if (pont >= 24) return null;
      const id = this.createSpatialSource(alvo, (ctx, dest) => { const d = gerador(ctx, dest); return { parar() {}, dur: typeof d === 'number' ? d : 1 }; }, Object.assign({ continuo: false }, opc));
      const f = this.fontes.get(id); const dur = (f && f.handle && f.handle.dur) || 1;
      setTimeout(() => this.remover(id), (dur + 0.6) * 1000);
      return id;
    }
    _grupoAncoras() {
      const eng = window.View3D && View3D._engine;
      if (!this._ancoras) { this._ancoras = new THREE.Group(); this._ancoras.name = 'audio:ancoras'; }
      if (eng && eng.scene && this._ancoras.parent !== eng.scene) eng.scene.add(this._ancoras);
      return this._ancoras;
    }
    /** Posição de mundo de um alvo (id de objeto → pickable do 3D ou x/y do mapa; {x,y,z} direto; função → chamada). */
    _posDe(alvo) {
      if (!alvo) return null; if (typeof alvo === 'function') return alvo();
      if (typeof alvo === 'object' && alvo.x != null && alvo.z != null) return alvo;
      if (typeof alvo === 'string') {
        const pk = this._pk && this._pk.get(alvo); if (pk) return pk.pos;
        const map = window.View3D && View3D._map, o = map && (map.objects || []).find((x) => x.id === alvo); if (!o) return null;
        return { x: +o.x || 0, y: (+o.elevacao || 0) + 0.3 + (o.piso || 0) * ((map && map.alturaPiso) || 2.8), z: +o.y || 0 };
      }
      return null;
    }
    _posicionar(f) { if (!f.ancora) return true; const p = this._posDe(f.alvo); if (!p) return false; f.ancora.position.set(p.x, p.y, p.z); return true; }
    _ligar(f) {
      if (f.ativo && (f.handle || f.url)) return; f.ativo = true;
      if (f.url) { if (f.audio.buffer && !f.audio.isPlaying) try { f.audio.play(); } catch (e) { /* ignora */ } return; }
      if (f.gerador) try { f.handle = f.gerador(this.ctx, f.audio.getOutput()) || null; } catch (e) { console.warn('[Som] gerador:', e); }
    }
    _desligar(f) {
      if (!f.ativo) return; f.ativo = false;
      if (f.handle && f.handle.parar) try { f.handle.parar(); } catch (e) { /* ignora */ } f.handle = null;
      if (f.url && f.audio.isPlaying) try { f.audio.pause(); } catch (e) { /* ignora */ }
    }
    /** Limpeza reativa: para, desconecta todos os nós, solta o buffer e tira da cena. */
    remover(id) {
      const f = this.fontes.get(id); if (!f) return; this._desligar(f);
      try { if (f.audio.isPlaying) f.audio.stop(); } catch (e) { /* ignora */ }
      try { f.audio.disconnect(); } catch (e) { /* sem fonte conectada */ }
      try { f.audio.gain.disconnect(); f.audio.panner.disconnect(); } catch (e) { /* ignora */ }
      f.audio.buffer = null; if (f.audio.parent) f.audio.parent.remove(f.audio); if (f.ancora && f.ancora.parent) f.ancora.parent.remove(f.ancora);
      this.fontes.delete(id);
    }
    _pausarTudo() { this.fontes.forEach((f) => { if (f.opc.continuo) this._desligar(f); }); ['chuva', 'vento'].forEach((k) => this._ambParar(k)); }
    contar() { let a = 0; this.fontes.forEach((f) => { if (f.ativo) a++; }); return { total: this.fontes.size, ativas: a }; }

    // ─────────────── atalhos para os outros módulos ───────────────
    /** Clique de interruptor/porta numa posição (forca 0..1). */
    clique(alvo, forca, baque) { return this.tocarEm(alvo, (ctx, d) => SY().clique(ctx, d, { forca, baque }), { cat: 'efeitos', rotulo: (baque ? 'porta batendo ' : 'clique ') + (forca || 0).toFixed(2) }); }
    /** Voz curta de personagem ('ovelha' | 'urso') presa ao alvo. */
    voz(perfil, alvo, humor) { return this.tocarEm(alvo, (ctx, d) => { SY().voz(ctx, d, perfil, { humor }); return 0.8; }, { cat: 'personagens', vol: 1.2 }); }
    /** Canal dedicado de um PC (sons dos sistemas simulados): { ctx, destino } — um nó posicionado no gabinete/notebook. */
    canalPC(pcId) {
      if (!this.prefs.ativo || !this.pronto()) return null;
      const id = 'pcsis:' + pcId; let f = this.fontes.get(id);
      if (!f) { this.createSpatialSource(pcId, (ctx, dest) => { const g = ctx.createGain(); g.connect(dest); return { entrada: g, parar() { try { g.disconnect(); } catch (e) { /* ignora */ } } }; }, { id, cat: 'pc', continuo: true, vol: 2.5 }); f = this.fontes.get(id); }
      if (f && !f.ativo) this._ligar(f);
      return f && f.handle ? { ctx: this.ctx, destino: f.handle.entrada } : null;
    }

    // ─────────────── por quadro (chamado pelo loop do 3D) ───────────────
    quadro(dt, view, eng) {
      this._ultTick = performance.now();
      if ((!this.prefs.ativo && !(window.Acess376 && Acess376.on)) || !this.pronto() || !eng || !eng.camera3) return;   /* [376ª] com o modo Acessibilidade a lista de fontes continua viva; o volume mestre segue em zero */
      const cam = eng.camera3; if (this.listener.parent !== cam) cam.add(this.listener);
      this._grupoAncoras();
      const dtReal = this._tAntQ ? Math.min(0.5, (this._ultTick - this._tAntQ) / 1000) : 0.016; this._tAntQ = this._ultTick;   /* o delta do 3D tem teto de 0,05 s: a velocidade da porta usa o relógio real */
      this._portasQuadro(view._map, dtReal);
      if (this._ultTick - this._tCull < 250) return; this._tCull = this._ultTick;
      this._pk = new Map((eng.pickables || []).filter((p) => p.type === 'object' && p.id).map((p) => [p.id, p]));
      this._ambiente(eng);
      this._pcs(view._map); this._maquinas(view._map); this._insetos(eng); this._sireneQuadro(view._map);
      // culling acústico das fontes contínuas
      cam.updateMatrixWorld(); const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)), esf = new THREE.Sphere(new THREE.Vector3(), 1);
      this.fontes.forEach((f) => {
        if (!f.opc.continuo) { this._posicionar(f); return; }
        if (!this._posicionar(f)) { this.remover(f.id); return; }   // o objeto saiu do mapa
        const p = new THREE.Vector3(); (f.ancora || f.audio).getWorldPosition(p); const d = p.distanceTo(cam.position); esf.center.copy(p);
        const chunkOk = !this.chunkAtivo || this.chunkAtivo(p.x, p.z), ouve = chunkOk && !this.prefs.mudo[f.cat] && d < (f.opc.distMax || 25) && (d < 4 || f.opc.semFrustum || fr.intersectsSphere(esf));   /* [209ª] semFrustum */
        if (ouve) this._ligar(f); else this._desligar(f);
        f.dist = d;
      });
    }
    // chuva e vento (THREE.Audio, sem posição) acompanhando o clima, com Tween.js; abafado dentro de cômodo coberto
    _ambiente(eng) {
      const W = window.WeatherEnvironmentSystem; if (!W) return;
      const fx = eng._envFX && eng._envFX.weather, c = eng.camera3.position;
      let dentro = false; try { if (fx && fx._atualizarAbrigo) { fx._atualizarAbrigo(); dentro = fx._coberto(c.x, c.z); } } catch (e) { /* ignora */ }
      const alvoC = this.prefs.mudo.ambiente ? 0 : Math.min(1.35, W.densidadeChuva()),   /* [336ª] o temporal (até 300 %) fica mais alto, sem saturar */ alvoV = this.prefs.mudo.ambiente ? 0 : Math.min(1, (W.atual.vento || 0) / 3.2);
      this._ambAlvo('chuva', alvoC * 0.9); this._ambAlvo('vento', Math.max(0, alvoV - 0.12) * 0.8);
      if (this.amb.chuva && this.amb.chuva.handle && this.amb.chuva.handle.setIntensidade) this.amb.chuva.handle.setIntensidade(alvoC);   /* [222ª] densidade das gotas */
      if (this.amb.filtro && dentro !== this.amb.dentro) { this.amb.dentro = dentro; this.amb.filtro.frequency.setTargetAtTime(dentro ? 700 : 16000, this.ctx.currentTime, 0.4); }
      if (this.amb.vento && this.amb.vento.handle && this.amb.vento.handle.setForca) this.amb.vento.handle.setForca(alvoV);
    }
    _ambFiltro() { if (!this.amb.filtro) { this.amb.filtro = this.ctx.createBiquadFilter(); this.amb.filtro.type = 'lowpass'; this.amb.filtro.frequency.value = 16000; this.amb.filtro.connect(this.bus.ambiente); } return this.amb.filtro; }
    _ambAlvo(k, alvo) {
      const a = this.amb; if (Math.abs((a.alvo[k] || 0) - alvo) < 0.02 && (alvo === 0 || a[k])) return; a.alvo[k] = alvo;
      if (alvo > 0.01 && !a[k]) {   // cria o THREE.Audio global e o gerador só quando há chuva/vento
        const au = new THREE.Audio(this.listener); try { au.gain.disconnect(); } catch (e) { /* ignora */ } au.gain.connect(this._ambFiltro()); au.gain.gain.value = 0.0001;
        const h = SY()[k](this.ctx, au.getOutput(), { vol: 1 }); a[k] = { audio: au, handle: h, v: 0.0001 };
      }
      const s = a[k]; if (!s) return;
      if (a.tw[k]) try { a.tw[k].stop(); } catch (e) { /* ignora */ }
      const est = { v: s.v }, aplicar = () => { s.v = est.v; s.audio.gain.gain.setValueAtTime(Math.max(0.0001, est.v), this.ctx.currentTime); };
      /* [222ª] chegou a zero: o gerador continua vivo no volume mínimo por 20 s antes de ser desmontado — se a chuva voltar nesse meio tempo, ela
       *  "cresce" do mesmo som em vez de recomeçar (o recomeço abrupto era perceptível). */
      clearTimeout(a.tw['fim_' + k]);
      const fim = () => { if (alvo <= 0.01) a.tw['fim_' + k] = setTimeout(() => { if ((a.alvo[k] || 0) <= 0.01) this._ambParar(k); }, 20000); };
      if (window.TWEEN) a.tw[k] = new TWEEN.Tween(est).to({ v: Math.max(0.0001, alvo) }, 4000).easing(TWEEN.Easing.Sinusoidal.InOut).onUpdate(aplicar).onComplete(() => { a.tw[k] = null; fim(); }).start();
      else { s.audio.gain.gain.setTargetAtTime(Math.max(0.0001, alvo), this.ctx.currentTime, 1.3); s.v = alvo; fim(); }
    }
    _ambParar(k) { const s = this.amb[k]; if (!s) return; if (this.amb.tw[k]) try { this.amb.tw[k].stop(); } catch (e) { /* ignora */ } this.amb.tw[k] = null; try { s.handle.parar(); } catch (e) { /* ignora */ } try { s.audio.gain.disconnect(); } catch (e) { /* ignora */ } this.amb[k] = null; this.amb.alvo[k] = 0; }
    // computadores: ventoinha por PC ligado, bip do POST
    _pcs(map) {
      const S = window.PCSim; if (!S || !map) return; const vivos = new Set();
      (map.objects || []).forEach((o) => {
        const cl = S.classeDe(o.tipo); if (cl !== 'desktop' && cl !== 'notebook') return;
        const r = S.rt[o.id] || {}, fase = r.fase || 'desligado', ant = this._fasesPC[o.id]; this._fasesPC[o.id] = fase;
        if (ant === 'post' && (fase === 'logo' || fase === 'menu' || fase === 'carregando' || fase === 'desktop')) this.tocarEm(o.id, (ctx, d) => SY().bip(ctx, d, { freq: 800, dur: 0.15, vol: 0.3 }), { cat: 'pc', vol: 2, rotulo: 'bip do POST' });
        if (fase === 'erroPost' && ant !== 'erroPost') this.tocarEm(o.id, (ctx, d) => SY().bip(ctx, d, { freq: 800, dur: 0.5, vezes: 3, vol: 0.3 }), { cat: 'pc', vol: 2, rotulo: 'bips de erro do POST' });
        if (fase === 'desligado') return;
        const id = 'fan:' + o.id; vivos.add(id);
        let carga = fase === 'post' ? 1 : fase === 'superaquecido' ? 1 : fase === 'desktop' ? 0.3 : 0.55;
        if (fase === 'desktop' && window.PCSessao && PCSessao._inst && PCSessao._inst[o.id]) { try { carga = Math.min(0.9, 0.3 + PCSessao._inst[o.id].inst.janelas().length * 0.12); } catch (e) { /* ignora */ } }
        if (!this.fontes.has(id)) this.createSpatialSource(o.id, (ctx, dest) => SY().ventoinha(ctx, dest, { carga, vol: cl === 'notebook' ? 0.12 : 0.35 }), { id, cat: 'pc', continuo: true, vol: 1.5 });
        const f = this.fontes.get(id); if (f && f.handle && f.handle.setCarga) f.handle.setCarga(carga);
      });
      this.fontes.forEach((f, id) => { if (id.indexOf('fan:') === 0 && !vivos.has(id)) this.remover(id); });
    }
    // chiller/torre (ronco) e switches de rede ligados (chiado)
    _maquinas(map) {
      if (!map) return; const vivos = new Set(), RE = window.RedeEquip, H = window.HVACSystem;
      (map.objects || []).forEach((o) => {
        let tipo = null;
        if ((o.tipo === 'chiller_ar' || o.tipo === 'torre_resfriamento') && (o.hvac || {}).ligado !== false && (!H || !H.energia || H.energia(map, o).ok)) tipo = 'chiller';
        else if (RE && RE.ehSwitch && RE.ehSwitch(o.tipo) && RE.garantirRede(o).ligado) tipo = 'switch';
        if (!tipo) return; const id = 'maq:' + o.id; vivos.add(id);
        if (!this.fontes.has(id)) this.createSpatialSource(o.id, (ctx, dest) => SY().maquina(ctx, dest, { tipo }), { id, cat: 'maquinas', continuo: true, vol: tipo === 'chiller' ? 3 : 1.2, distMax: tipo === 'chiller' ? 40 : 15 });
      });
      this.fontes.forEach((f, id) => { if (id.indexOf('maq:') === 0 && !vivos.has(id)) this.remover(id); });
    }
    // enxames de insetos: zumbido preso ao centro do enxame; volume = opacidade (lâmpada apagada → some)
    _insetos(eng) {
      const vivos = new Set(); (eng._enxames || new Map()).forEach((s, lampId) => {
        const id = 'ins:' + lampId, u = s.mat.uniforms, op = u.uOpac.value * Math.min(1, s.quantidade / 150); if (op < 0.02) return; vivos.add(id);
        const alvo = () => ({ x: u.uTarget.value.x, y: u.uTarget.value.y, z: u.uTarget.value.z });
        if (!this.fontes.has(id)) this.createSpatialSource(alvo, (ctx, dest) => SY().zumbido(ctx, dest, { vol: 0.05 }), { id, cat: 'insetos', continuo: true, distMax: 12 });
        const f = this.fontes.get(id); if (f && f.handle) f.handle.volume(0.05 * op);
      });
      this.fontes.forEach((f, id) => { if (id.indexOf('ins:') === 0 && !vivos.has(id)) this.remover(id); });
    }
    // sirene contínua nas sirenes/central quando o alarme dispara (até 4 min, respeitando o "silenciar" da central)
    _sireneQuadro(map) {
      const SM = window.SecurityManager, vivos = new Set();
      if (SM && map && SM.estado && SM.estado() === 'TRIGGERED') {
        const d = SM.dados(map) || { alarme: {} }, desde = d.alarme.desde || Date.now();
        if (!d.alarme.mudo && Date.now() - desde < 240000) (map.objects || []).filter((o) => o.tipo === 'sirene' || o.tipo === 'alarme_central').forEach((o) => {
          const id = 'sir:' + o.id; vivos.add(id);
          if (!this.fontes.has(id)) this.createSpatialSource(o.id, (ctx, dest) => SY().sirene(ctx, dest, { vol: o.tipo === 'sirene' ? 0.35 : 0.12 }), { id, cat: 'alarmes', continuo: true, vol: 3, distMax: 60 });
        });
      }
      this.fontes.forEach((f, id) => { if (id.indexOf('sir:') === 0 && !vivos.has(id)) this.remover(id); });
    }
    // portas: batida ao fechar (volume ∝ velocidade angular), trinco ao começar a abrir
    _portasQuadro(map, dt) {
      if (!map || !Array.isArray(map.portas) || !window.Mapping) return;
      map.portas.forEach((d) => {
        const a = +d.anguloAbertura || (d.aberta ? 90 : 0), s = this._portas.get(d.id); if (!s) { this._portas.set(d.id, { a, v: 0 }); return; }
        const v = dt > 0 ? (a - s.a) / dt : 0; s.v = s.v * 0.5 + v * 0.5;
        const pos = () => { const p = Mapping.resolveDoorWindowPos(map, d); return { x: p.x, y: 1.0 + (d.piso || 0) * (map.alturaPiso || 2.8), z: p.y }; };
        if (s.a > 0.5 && a <= 0.5) this.clique(pos(), Math.max(0.08, Math.min(1, Math.abs(Math.min(s.v, v)) / 300)), true);   // bateu
        else if (s.a <= 0.5 && a > 0.5) this.clique(pos(), 0.15, false);   // trinco
        s.a = a;
      });
    }
  }

  const AM = new UnifiedAudioManager();
  AM.UnifiedAudioManager = UnifiedAudioManager;
  window.UnifiedAudioManager = AM; window.AudioManager = AM;

  // ─────────────── ganchos nos módulos existentes ───────────────
  function ganchos() {
    // interruptor: clique físico na posição dele
    const E = window.Eletrica; if (E && E.alternarInterruptor && !E._somPatch) { E._somPatch = true; const orig = E.alternarInterruptor; E.alternarInterruptor = function (id) { const r = orig.apply(this, arguments); try { AM.clique(id, 0.5); } catch (e) { /* ignora */ } return r; }; }
    // trovão do clima → barramento "ambiente" (abafado dentro de casa)
    if (window.AmbienteSom && !AmbienteSom._somPatch) { AmbienteSom._somPatch = true; const tv = AmbienteSom.trovao; AmbienteSom.trovao = function (atraso) { if (AM.pronto() && AM.prefs.ativo) { if (!AM.prefs.mudo.ambiente) SY().trovao(AM.ctx, AM._ambFiltro(), { atraso: atraso == null ? 0.8 : atraso }); return; } return tv.apply(this, arguments); }; }
    // sirene antiga (bipes) → a sirene contínua espacial deste módulo cuida quando o som unificado está ligado
    const SM = window.SecurityManager; if (SM && SM._sirene && !SM._somPatch) { SM._somPatch = true; const sr = SM._sirene; SM._sirene = function (on) { if (AM.pronto() && AM.prefs.ativo && window.View3D && View3D._running) { clearInterval(this._tSir); this._tSir = null; return; } return sr.apply(this, arguments); }; }
  }
  ganchos(); document.addEventListener('DOMContentLoaded', ganchos);
  if (window.AudioFX && AudioFX._ensureUnlockListeners) AudioFX._ensureUnlockListeners();
  if (window.EnvironmentTimeSystem) EnvironmentTimeSystem.porQuadro.push((dt, view, eng) => AM.quadro(dt, view, eng));

  // ─────────────── painel 🔊 Som (botão na barra do 3D) ───────────────
  const Painel = {
    abrir() {
      if (!window.InfraUI) return; AM.pronto();
      const p = InfraUI.painel('aud-painel', '🔊 Som', { largura: 380, aoFechar: () => clearInterval(this._t) }); this._p = p; this.render(); clearInterval(this._t); this._t = setInterval(() => this.medidor(), 300);
    },
    render() {
      const c = this._p.corpo, P = AM.prefs, esc = (s) => String(s).replace(/[&<>"]/g, (x) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[x]));
      c.innerHTML = `<label style="display:flex;gap:8px;align-items:center;font-weight:600"><input type="checkbox" id="au-on" ${P.ativo ? 'checked' : ''}> Som ligado</label>
        <label style="display:flex;gap:8px;align-items:center;margin:6px 0">Volume geral <input type="range" id="au-m" min="0" max="1" step="0.05" value="${P.mestre}" style="flex:1"></label>
        <div style="height:6px;background:#2a2f38;border-radius:3px;overflow:hidden;margin-bottom:8px"><div id="au-niv" style="height:100%;width:0;background:#22c55e;transition:width .2s"></div></div>
        ${Object.keys(CATS).map((k) => `<div style="display:flex;gap:6px;align-items:center;margin:4px 0;font-size:13px"><label style="width:150px;flex:none" title="Silenciar só esta categoria"><input type="checkbox" data-mudo="${k}" ${P.mudo[k] ? '' : 'checked'}> ${esc(CATS[k].rotulo)}</label><input type="range" data-cat="${k}" min="0" max="1" step="0.05" value="${P.cats[k]}" style="flex:1"></div>`).join('')}
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:10px"><button type="button" class="btn sm secondary" data-t="clique">🔘 Clique</button><button type="button" class="btn sm secondary" data-t="bip">🖥️ Bip do POST</button><button type="button" class="btn sm secondary" data-t="sirene">🚨 Sirene (2 s)</button><button type="button" class="btn sm secondary" data-t="ovelha">🐑 Ovelha</button><button type="button" class="btn sm secondary" data-t="urso">🧸 Urso</button></div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px"><button type="button" class="so-ruidario btn sm" id="au-ruidario" title="Estúdio de efeitos sonoros: gerador estilo Bfxr, sintetizador, sequenciador e banco de sons">🎛️ Ruidário</button><button type="button" class="btn sm secondary" id="au-doc" title="Como o som do app é feito (sintetizador, efeitos, AudioKit, Ruidário, scripts)">📖 Documentação do som</button></div>
        <p style="font-size:12px;opacity:.75;margin:10px 0 0">Som 3D: o volume cai com a distância (1/d², referência 1 m) e muda de lado conforme você vira. Fontes fora da vista e longe são pausadas. Todos os sons são sintetizados na hora (sem arquivos).</p>
        <p id="au-info" style="font-size:12px;opacity:.75;margin:4px 0 0"></p>`;
      c.querySelector('#au-on').onchange = (e) => AM.definir({ ativo: e.target.checked });
      c.querySelector('#au-m').oninput = (e) => AM.definir({ mestre: +e.target.value });
      c.querySelectorAll('[data-cat]').forEach((r) => { r.oninput = () => { AM.prefs.cats[r.dataset.cat] = +r.value; AM.definir({}); }; });
      c.querySelectorAll('[data-mudo]').forEach((r) => { r.onchange = () => { AM.prefs.mudo[r.dataset.mudo] = !r.checked; AM.definir({}); }; });
      c.querySelectorAll('[data-t]').forEach((b) => { b.onclick = () => Painel.testar(b.dataset.t); });
      /* [222ª] Ruidário e documentação do som */
      c.querySelector('#au-ruidario').onclick = () => { if (document.pointerLockElement) document.exitPointerLock(); if (window.Ruidario) Ruidario.abrirJanela(); };
      c.querySelector('#au-doc').onclick = () => { if (document.pointerLockElement) document.exitPointerLock(); if (window.RuidarioDocs) RuidarioDocs.abrir(); };
    },
    testar(t) {
      if (!AM.pronto()) { InfraUI.toast('Clique em qualquer lugar da página para liberar o som (regra dos navegadores) e tente de novo.', 'error', 3500); return; }
      const ctx = AM.ctx;
      if (t === 'clique') SY().clique(ctx, AM.destino('efeitos'), { forca: 0.8 });
      else if (t === 'bip') SY().bip(ctx, AM.destino('pc'), {});
      else if (t === 'sirene') { const h = SY().sirene(ctx, AM.destino('alarmes'), { vol: 0.15 }); setTimeout(() => h.parar(), 2000); }
      else SY().voz(ctx, AM.destino('personagens'), t, { humor: 0.8 });
    },
    medidor() { if (!this._p || !this._p.el.isConnected) { clearInterval(this._t); return; } const b = this._p.corpo.querySelector('#au-niv'), i = this._p.corpo.querySelector('#au-info'); if (b) b.style.width = Math.min(100, AM.nivel() * 400) + '%'; if (i) { const n = AM.contar(); i.textContent = AM.ctx ? `Fontes 3D: ${n.ativas} tocando de ${n.total}. Áudio: ${AM.ctx.state === 'running' ? 'liberado' : 'aguardando um clique'}.` : 'Áudio ainda não liberado: clique em qualquer lugar da página.'; } },
  };
  AM.Painel = Painel;
  document.addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('#v3d-som'); if (b) { e.stopPropagation(); Painel.abrir(); } }, true);
  /* [222ª] botões da seção 🔊 Som das Configurações */
  document.addEventListener('click', (e) => {
    const b = e.target && e.target.closest && e.target.closest('#mc-som-painel, #mc-som-ruidario, #mc-som-doc'); if (!b) return;
    if (b.id === 'mc-som-painel') { if (window.InfraUI) Painel.abrir(); else if (window.RuidarioDocs) RuidarioDocs.abrir(); }
    else if (b.id === 'mc-som-ruidario') { if (window.Ruidario) Ruidario.abrirJanela(); }
    else if (window.RuidarioDocs) RuidarioDocs.abrir();
  });
})();
