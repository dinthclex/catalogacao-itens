/* js/objetos/funcionar-378.js — [378ª] FUNCIONAMENTO de objetos que só tinham o modelo (window.Func378).
 *
 * Pedido (verbatim): "Para objetos que deveriam ter algum funcionamento mecânico ou outro tipo, porém não tem. Tendo apenas seu modelo 3D e pouca
 *   ou nenhuma funcionalidade. Implemente uma funcionalidade. Para isso, não aumente muito os polígonos."
 *   "As animações devem funcionar independente de nível de detalhe."
 *
 * COMO FUNCIONA: cada tipo tem uma ficha (DEF) com o rótulo do E, o som, o tempo e o que se mexe. As peças móveis são só partes nomeadas do modelo
 *   (P.sub com parte 'f378:nome'), sem triângulo novo; jatos, fumaça e vapor são pontos criados ao ligar e apagados ao desligar.
 * CUSTO: objeto parado não custa nada (as partes continuam fundidas na malha da célula; quem começa a mexer sai dela sozinho — ver a vigia de
 *   js/celula-unica-378.js e js/assado-partes-365.js). Só o que está ligado e a menos de 45 m é atualizado por quadro.
 *
 * COM A SIMULAÇÃO DE ÁGUA (js/agua-378.js) [379ª]: hidrante, mangueira, filtro e mictório existem nos dois sistemas, e a tecla E oferecia "abrir o hidrante"
 *   duas vezes. Com a simulação ligada quem abre, gasta a água e desenha o jato é ela; a ficha daqui (campo `agua`) só acompanha: gira o volante, solta as
 *   tampas e toca o som enquanto houver água saindo. Com a simulação desligada, a ficha volta a fazer tudo sozinha.
 *
 * JavaScript global puro; funciona em file:///.
 */
(function () {
  'use strict';
  const DEF = {}, ATIVOS = new Map(), TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const V3 = () => window.View3D, OD = () => window.ObjDet, som = () => window.UnifiedAudioManager, SY = () => window.AudioSynthesizer;
  const toast = (t, d) => { try { if (window.Utils && Utils.toast) Utils.toast(t, { duration: d || 2400 }); } catch (e) { /* ignora */ } };
  const gravar = (o, p) => { try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(o.id, p); else Object.assign(o, p); } catch (e) { Object.assign(o, p); } };
  const modelo = (o) => { try { return OD().modeloDe(o) || o.modelo || ''; } catch (e) { return o.modelo || ''; } };

  /** dono de um grupo sem etiqueta no topo (modelos "delegados" ao construtor antigo: mictório, gabinete, monitor…); calculado uma vez por grupo */
  const donoDe = (n) => { const u = n.userData || (n.userData = {}); if (u._ref378 === undefined) { u._ref378 = ''; if (!u.assadorRaiz && !u.hlodRaiz && !u.semOrcamento) n.traverse((x) => { const k = !u._ref378 && x.userData && x.userData.pick, q = k && k.ref; if (q && q.id && q.tipo) u._ref378 = q.id; }); } return u._ref378; };
  function grupoDe(eng, o) {
    const f = eng._group ? eng._group.children : []; let r = null;
    for (const n of f) { const u = n.userData; if (u && (u.odObjId === o.id || (u.pick && (u.pick.ref === o || u.pick.id === o.id || (u.pick.ref && u.pick.ref.id === o.id))))) { if (n.visible) return n; r = r || n; } }
    if (!r) for (const n of f) if (donoDe(n) === o.id) { if (n.visible) return n; r = r || n; }
    return r;
  }

  /* ───────── tamanho das partículas ─────────
     CAUSA de as partículas do app inteiro (fumaça, faísca, vapor, poeira, água) saírem com 1 pixel: o three.js calcula o tamanho delas pela altura do
     CANVAS do WebGL, e o motor desenha num alvo de renderização com o canvas em 1 × 1. Aqui o tamanho é corrigido pela altura de verdade do alvo. */
  function corrigirPontos(T) {
    if (!T || !T.Points || T.Points.prototype._esc378) return; const P = T.Points.prototype, s = new T.Vector2(), v = new T.Vector4(); P._esc378 = true;
    P.onBeforeRender = function (R, cena, cam, geo, mat) { if (!mat || !mat.isPointsMaterial || !mat.sizeAttenuation || mat._tam378 != null || !R.getCurrentViewport) return; R.getSize(s); R.getCurrentViewport(v); const k = v.w / Math.max(1, s.y * R.getPixelRatio()); if (Math.abs(k - 1) < 0.02) return; mat._tam378 = mat.size; mat.size *= k; };
    P.onAfterRender = function (R, cena, cam, geo, mat) { if (mat && mat._tam378 != null) { mat.size = mat._tam378; mat._tam378 = null; } };
  }
  corrigirPontos(window.THREE);

  /* ───────── um objeto em funcionamento ───────── */
  let TXM = null; const macio = (T) => { if (TXM) return TXM; const cv = document.createElement('canvas'); cv.width = cv.height = 32; const g = cv.getContext('2d'), r = g.createRadialGradient(16, 16, 1, 16, 16, 15); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.5, 'rgba(255,255,255,.75)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return (TXM = new T.CanvasTexture(cv)); };
  class Func {
    constructor(o, def) { this.o = o; this.def = def; this.t = 0; this.k = 0; this.parando = false; this.fx = null; this.jatos = {}; this.eng = null; this.g = null; this.P = {}; this.m = {}; }
    achar(eng) {
      if (this.eng === eng && this.g && this.g.parent) return true;
      const g = grupoDe(eng, this.o); if (!g) return false; this.eng = eng; this.g = g; this.P = {}; this.novo = true; g.updateMatrixWorld(true);
      g.traverse((n) => { const p = n.userData && n.userData.parte; if (typeof p !== 'string' || p.indexOf('f378:') !== 0) return; const k = p.slice(5); (this.P[k] = this.P[k] || []).push(n); if (!n.userData._b378) n.userData._b378 = { p: n.position.clone(), r: n.rotation.clone(), s: n.scale.clone(), v: n.visible }; });
      return true;
    }
    p(n) { return this.P[n] || []; }
    base(n) { return n.userData._b378; }
    gira(n, eixo, vel) { this.p(n).forEach((x) => { x.rotation[eixo] = (x.rotation[eixo] + vel * this.k * this.dt) % (TAU * 1000); }); }
    giraAte(n, eixo, ang) { this.p(n).forEach((x) => { const v = this.base(x).r[eixo] + ang; if (x.rotation[eixo] !== v) { x.rotation[eixo] = v; this.mexe = true; } }); }
    osc(n, eixo, amp, per, fase) { const v = amp * this.k * Math.sin(TAU * (this.t / per + (fase || 0))); this.p(n).forEach((x) => { x.position[eixo] = this.base(x).p[eixo] + v; }); }
    oscR(n, eixo, amp, per, fase) { this.giraAte(n, eixo, amp * this.k * Math.sin(TAU * (this.t / per + (fase || 0)))); }
    leva(n, d, f) { this.p(n).forEach((x) => { const b = this.base(x).p; x.position.set(b.x + d[0] * f, b.y + d[1] * f, b.z + d[2] * f); }); }
    ver(n, v) { this.p(n).forEach((x) => { if (x.visible !== !!v) { x.visible = !!v; this.mexe = true; } }); }
    /** cor própria da peça (o material é clonado na 1ª vez: os do catálogo são compartilhados) */
    cor(n, hex, brilho) { this.p(n).forEach((q) => q.traverse((x) => { if (!x.isMesh) return; if (!x.userData._mat378) { x.userData._mat378 = x.material; x.material = x.material.clone(); } const c = hex == null ? null : hex; if (x.userData._cor378 === c + '|' + brilho) return; x.userData._cor378 = c + '|' + brilho; if (c == null) { x.material.color.copy(x.userData._mat378.color); if (x.material.emissive) { x.material.emissive.copy(x.userData._mat378.emissive); x.material.emissiveIntensity = x.userData._mat378.emissiveIntensity; } } else { x.material.color.setHex(c); if (x.material.emissive) { x.material.emissive.setHex(brilho ? c : 0); x.material.emissiveIntensity = brilho || 0; } } })); }
    /** visor: desenha num canvas próprio da peça, no máximo hz vezes por segundo */
    tela(n, w, h, fn, hz) {
      const T = this.eng.THREE; this.p(n).forEach((q) => q.traverse((x) => { if (!x.isMesh) return; let c = x.userData._tela378;
        if (!c) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const tx = new T.CanvasTexture(cv); if (T.SRGBColorSpace) tx.colorSpace = T.SRGBColorSpace; c = x.userData._tela378 = { cv, tx, t: -9 }; x.userData._mat378 = x.userData._mat378 || x.material; x.material = new T.MeshStandardMaterial({ map: tx, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0.55, roughness: 0.4 }); }
        if (this.t - c.t < 1 / (hz || 5) && c.t >= 0 && this.t >= c.t) return; c.t = this.t; const g = c.cv.getContext('2d'); g.clearRect(0, 0, w, h); fn(g, w, h); c.tx.needsUpdate = true; this.mexe = true; }));
    }
    /** ponto e direção (no espaço do objeto) de uma parte-marcador: o bico aponta para o +z dela */
    bico(n) { const T = this.eng.THREE, L = this.p(n); return L.map((x) => { x.updateMatrixWorld(true); const m = new T.Matrix4().copy(this.g.matrixWorld).invert().multiply(x.matrixWorld), p = new T.Vector3().setFromMatrixPosition(m), d = new T.Vector3(0, 0, 1).transformDirection(m); return { p: [p.x, p.y, p.z], d: [d.x, d.y, d.z] }; }); }
    /** jato de pontos: { p, d, v (m/s), n, leque, g (gravidade), vida, tam, cor, alfa, cresce } — posições por fórmula, sem alocar por quadro */
    jato(id, c, aberto) {
      if (this.agua && !this.def.jatoProprio) return;   /* [379ª] o jato é o da simulação de água */
      const T = this.eng.THREE; let J = this.jatos[id];
      if (!J) {
        const n = c.n || 80, geo = new T.BufferGeometry(), pos = new Float32Array(n * 3); geo.setAttribute('position', new T.BufferAttribute(pos, 3)); geo.boundingSphere = new T.Sphere(new T.Vector3(...c.p), 12);
        const pt = new T.Points(geo, new T.PointsMaterial({ color: c.cor || 0xbfe4ff, size: c.tam || 0.02, transparent: true, opacity: c.alfa || 0.75, depthWrite: false, sizeAttenuation: true, map: (c.tam || 0.02) > 0.03 ? macio(T) : null })); pt.frustumCulled = false; pt.raycast = () => {}; pt.userData.semAssar = true; pt.name = 'f378:' + id;
        if (!this.fx) { this.fx = new T.Group(); this.fx.name = 'func378'; this.fx.matrixAutoUpdate = false; this.fx.userData.semAssar = true; this.eng.scene.add(this.fx); }
        this.fx.add(pt); J = this.jatos[id] = { pt, pos, n, c, t: 0, f: new Float32Array(n), r: new Float32Array(n * 3), vivo: 0 }; for (let i = 0; i < n; i++) { J.f[i] = i / n; for (let k = 0; k < 3; k++) J.r[i * 3 + k] = Math.random() - 0.5; }
      }
      J.pt.parent !== this.fx && this.fx.add(J.pt); J.usado = true; J.t += this.dt; const k = aberto == null ? this.k : aberto; J.vivo = k > 0.02 ? J.t : J.vivo; c = J.c;
      const vida = c.vida || 1, lq = c.leque == null ? 0.12 : c.leque, G = c.g == null ? -9.8 : c.g, chao = c.chao == null ? 0.005 : c.chao, P = J.pos, a = c.arrasto || 0;
      for (let i = 0; i < J.n; i++) {
        const u = J.t / vida + J.f[i], ciclo = Math.floor(u), q = (u - ciclo) * vida, nasc = J.t - q, j = i * 3; if (k <= 0.02 && nasc > J.vivo || nasc < 0) { P[j + 1] = -999; continue; }
        const h = Math.sin(ciclo * 12.9 + i * 78.2) * 0.5, h2 = Math.sin(ciclo * 39.3 + i * 11.1) * 0.5, v = c.v * (0.85 + 0.3 * J.r[j + 2]) * (0.35 + 0.65 * Math.max(k, 0.2)), s = a ? (1 - Math.exp(-a * q)) / a : q, al = c.alarga ? q * c.alarga : 0;
        P[j] = c.p[0] + (c.d[0] + lq * (J.r[j] + h)) * v * s + J.r[j] * al; P[j + 1] = c.p[1] + (c.d[1] + lq * (J.r[j + 1] + h2)) * v * s + 0.5 * G * q * q + J.r[j + 1] * al; P[j + 2] = c.p[2] + (c.d[2] + lq * (h - h2)) * v * s + J.r[j + 2] * al;
        if (P[j + 1] < chao) P[j + 1] = c.some ? -999 : chao;
      }
      J.pt.geometry.attributes.position.needsUpdate = true;
    }
    tocar(on) {
      const A = som(); if (!A || !A.createSpatialSource) return; const id = 'f378:' + this.o.id;
      try { if (on && this.def.som) A.createSpatialSource(this.o.id, (ctx, d) => this.def.som(ctx, d, this), { id, cat: 'efeitos', continuo: true, vol: this.def.vol || 1, refDistance: this.def.ouve || 2, distMax: this.def.longe || 30, rotulo: this.def.nome || this.o.tipo }); else A.remover(id); } catch (e) { /* sem áudio */ }
    }
    /** devolve cada peça à pose de montagem */
    repor() { Object.keys(this.P).forEach((k) => this.P[k].forEach((x) => { const b = x.userData._b378; if (!b) return; if (this.def.fica && this.def.fica.test(k)) return; x.position.copy(b.p); x.rotation.copy(b.r); x.scale.copy(b.s); x.visible = b.v; })); }
    soltar() { this.tocar(false); if (this.fx) { this.fx.children.slice().forEach((q) => { q.geometry.dispose(); q.material.dispose(); }); if (this.fx.parent) this.fx.parent.remove(this.fx); this.fx = null; } this.jatos = {}; }
  }

  /* ───────── sons prontos ───────── */
  const ruido = (ctx) => { const b = ruido.b && ruido.sr === ctx.sampleRate ? ruido.b : (() => { const q = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), d = q.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; ruido.sr = ctx.sampleRate; return (ruido.b = q); })(); const s = ctx.createBufferSource(); s.buffer = b; s.loop = true; return s; };
  const S = {
    jato: (tipo, f, q, vol) => (ctx, d) => { const s = ruido(ctx), fl = ctx.createBiquadFilter(), g = ctx.createGain(); fl.type = tipo; fl.frequency.value = f; fl.Q.value = q || 0.7; g.gain.setValueAtTime(0.0001, ctx.currentTime); g.gain.linearRampToValueAtTime(vol || 0.25, ctx.currentTime + 0.25); s.connect(fl).connect(g).connect(d); s.start(); return { parar() { try { g.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.25); s.stop(ctx.currentTime + 0.3); } catch (e) { /* ignora */ } } }; },
    motor: (f, vol, tremor) => (ctx, d) => { const o = ctx.createOscillator(), o2 = ctx.createOscillator(), fl = ctx.createBiquadFilter(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(); o.type = 'sawtooth'; o2.type = 'square'; o.frequency.setValueAtTime(f * 0.3, ctx.currentTime); o.frequency.linearRampToValueAtTime(f, ctx.currentTime + 0.8); o2.frequency.setValueAtTime(f * 0.6, ctx.currentTime); o2.frequency.linearRampToValueAtTime(f * 2.01, ctx.currentTime + 0.8); fl.type = 'lowpass'; fl.frequency.value = f * 7; g.gain.value = vol || 0.08; l.frequency.value = tremor || 9; lg.gain.value = (vol || 0.08) * 0.25; l.connect(lg).connect(g.gain); o.connect(fl); o2.connect(fl); fl.connect(g).connect(d); [o, o2, l].forEach((x) => x.start()); return { parar() { try { const t = ctx.currentTime; o.frequency.linearRampToValueAtTime(f * 0.3, t + 0.5); g.gain.linearRampToValueAtTime(0.0001, t + 0.5); [o, o2, l].forEach((x) => x.stop(t + 0.55)); } catch (e) { /* ignora */ } } }; },
    zumbido: (vol) => (ctx, d) => SY().zumbido(ctx, d, { vol: vol || 0.05 }),
    /** melodia simples (acordes + baixo + chimbal), agendada de meio em meio segundo */
    musica: () => (ctx, d) => { const g = ctx.createGain(); g.gain.value = 0.22; g.connect(d); const AC = [[261.6, 329.6, 392], [220, 261.6, 329.6], [174.6, 220, 261.6], [196, 246.9, 293.7]]; let n = 0, prox = ctx.currentTime + 0.05; const nota = (f, t, dur, v, tp) => { const o = ctx.createOscillator(), e = ctx.createGain(); o.type = tp || 'triangle'; o.frequency.value = f; e.gain.setValueAtTime(0.0001, t); e.gain.linearRampToValueAtTime(v, t + 0.02); e.gain.exponentialRampToValueAtTime(0.0005, t + dur); o.connect(e).connect(g); o.start(t); o.stop(t + dur + 0.02); };
      const ch = (t) => { const s = ruido(ctx), f = ctx.createBiquadFilter(), e = ctx.createGain(); f.type = 'highpass'; f.frequency.value = 7000; e.gain.setValueAtTime(0.12, t); e.gain.exponentialRampToValueAtTime(0.0005, t + 0.05); s.connect(f).connect(e).connect(g); s.start(t); s.stop(t + 0.06); };
      const passo = () => { while (prox < ctx.currentTime + 0.6) { const a = AC[Math.floor(n / 8) % 4], i = n % 8; nota(a[[0, 1, 2, 1, 0, 2, 1, 2][i]] * 2, prox, 0.32, 0.35); if (i % 4 === 0) { nota(a[0] / 2, prox, 0.5, 0.6, 'sine'); a.forEach((f) => nota(f, prox, 0.9, 0.1)); } if (i % 2) ch(prox); n++; prox += 0.25; } }; passo(); const tm = setInterval(passo, 250); return { parar() { clearInterval(tm); try { g.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.1); setTimeout(() => g.disconnect(), 300); } catch (e) { /* ignora */ } } }; },
  };
  const bip = (o, f, vezes) => { try { som().tocarEm(o.id, (ctx, d) => SY().bip(ctx, d, { f: f || 1800, vezes: vezes || 1 }), { cat: 'efeitos', rotulo: 'bipe' }); } catch (e) { /* ignora */ } };
  const clique = (o, f) => { try { som().clique(o.id, f || 0.6, false); } catch (e) { /* ignora */ } };

  /* ───────── ligar, desligar e o quadro ───────── */
  function reg(tipos, def) { String(tipos).split(' ').forEach((t) => { (DEF[t] = DEF[t] || []).push(def); }); return def; }
  function fichaDe(o) { const L = o && DEF[o.tipo]; if (!L) return null; const m = modelo(o); return L.find((d) => !d.modelos || d.modelos.test(m)) || null; }
  /** [379ª] o aparelho deste objeto na simulação de água (null: simulação desligada, sem rede ou ficha que não usa água) */
  const naRede = (o, def) => { const A = window.Agua378; if (!def || !def.agua || !A || !A.ap || A.cfg().ativo === false) return null; try { return A.ap(o) || null; } catch (e) { return null; } };
  let redeAnt = null, comAgua = [];
  /** chamada quando a simulação muda alguma coisa: cada ficha segue o estado do aparelho */
  function acompanhar() {
    const V = V3(), A = window.Agua378, R = A && A.rede(); if (!V || !V._running || !V._engine || !R) { if (comAgua.length) ATIVOS.forEach((E) => { if (E.agua) desligar(E.o); }); comAgua = []; redeAnt = null; return; }
    if (R !== redeAnt) { redeAnt = R; comAgua = R.aps.filter((a) => { const d = fichaDe(a.o); return !!(d && d.agua); }); }
    for (const a of comAgua) { let on = false; try { on = !!fichaDe(a.o).agua(a, A); } catch (e) { on = false; } let E = ATIVOS.get(a.o.id); if (on && (!E || E.parando)) { ligar(a.o, { volta: true, agua: a }); E = ATIVOS.get(a.o.id); } else if (!on && E && E.agua && !E.parando) { desligar(a.o); continue; } if (!E || !E.agua || E.parando) continue; const sai = (+a.est.jato || 0) > 1e-4; if (E.soa !== sai) { E.soa = sai; E.tocar(sai); } }
  }
  function ligar(o, op) {
    const def = fichaDe(o); if (!def) return false; let E = ATIVOS.get(o.id); if (E && !E.parando) return true;
    const nao = def.impede && !(op && op.volta) ? def.impede(o) : ''; if (nao) { toast(nao); return false; }
    /* [379ª] na lista do LOD o objeto é uma malha só, sem as peças que se mexem: elas entram na hora, com o mesmo E */
    const L9 = window.LOD351; if (L9 && L9.LEVES && L9.LEVES.has(o.id) && !(op && op.volta)) L9.promoverJa(o.id, 'clique');
    if (E) E.soltar(); E = new Func(o, def); E.agua = (op && op.agua) || null; ATIVOS.set(o.id, E); if (def.guarda) gravar(o, { func378: true }); if (!(op && op.volta) && def.aviso) toast(def.aviso); try { if (def.inicio) def.inicio(o, E); } catch (e) { /* ignora */ } if (!E.agua) E.tocar(true); return true;
  }
  function desligar(o) { const E = ATIVOS.get(o.id); if (!E || E.parando) return; E.parando = true; E.tParou = E.t; E.tocar(false); if (E.def.guarda) gravar(o, { func378: undefined }); try { if (E.def.fim) E.def.fim(o, E); } catch (e) { /* ignora */ } }
  const ligado = (o) => { const E = o && ATIVOS.get(o.id); return !!(E && !E.parando); };
  let engAnt = null;
  function quadro(dt, view) {
    const eng = view && view._engine; if (!eng || !eng.scene || !eng.THREE) return;
    corrigirPontos(eng.THREE); if (eng !== engAnt || view._map !== quadro.mapa) { engAnt = eng; quadro.mapa = view._map; ATIVOS.forEach((E) => E.soltar()); ATIVOS.clear(); ((view._map && view._map.objects) || []).forEach((o) => { if (o.func378 && DEF[o.tipo]) ligar(o, { volta: true }); }); }
    if (!ATIVOS.size) return; const cam = view._camera, cx = cam ? (cam.x == null && cam.position ? cam.position.x : cam.x) : 0, cz = cam ? (cam.z == null && cam.position ? cam.position.z : cam.z) : 0; let mexeu = false;
    ATIVOS.forEach((E, id) => {
      const o = E.o, dx = (+o.x || 0) - cx, dz = (+o.y || 0) - cz; E.dt = dt; E.t += dt; E.k = E.parando ? Math.max(0, E.k - dt / (E.def.para || 0.4)) : Math.min(1, E.k + dt / (E.def.sobe || 0.4));
      if (!E.parando && E.def.dur && !E.agua && E.t >= E.def.dur) { desligar(o); }
      if (dx * dx + dz * dz > 45 * 45 && !(E.parando && E.k <= 0)) { if (E.fx) E.fx.visible = false; return; }
      if (!E.achar(eng)) { if (E.t > 3 && !(view._map.objects || []).some((q) => q.id === id)) { E.soltar(); ATIVOS.delete(id); } return; }
      if (E.fx) { E.fx.visible = true; E.fx.matrix.copy(E.g.matrixWorld); E.fx.matrixWorldNeedsUpdate = true; if (E.fx.parent !== eng.scene) eng.scene.add(E.fx); }
      const k9 = E.k9; E.k9 = E.k; E.mexe = false;
      try { if (E.def.quadro) E.def.quadro(E, o); } catch (e) { if (!E._erro) { E._erro = true; console.warn('[Func378]', o.tipo, e); } }
      /* [379ª] ligado mas parado (def.quieto: monitor, letreiro, estabilizador) não pede quadro novo: sem isto o 3D redesenhava a cena sem parar por causa de
         uma tela acesa */
      if (!E.def.quieto || E.parando || E.novo || E.mexe || k9 !== E.k) mexeu = true; E.novo = false;
      if (E.parando && E.k <= 0 && E.t - (E.tParou || 0) > (E.def.cauda || 0.05)) { if (!E.def.semRepor) E.repor(); E.soltar(); ATIVOS.delete(id); }
    });
    if (mexeu) { view._dirty = true; try { if (eng.requestRender) eng.requestRender(); } catch (e) { /* ignora */ } }
  }
  function alvo(m, i) {
    const o = m && m.obj, def = fichaDe(o); if (!def || m.dist > (def.alcance || 3.2)) return null; if (m.movel && !(m.movel.userData.odMovel || {}).semInteracao && !def.sobreMovel) return null;
    const E = ATIVOS.get(o.id), on = !!(E && !E.parando);
    if (i === 0) { if (!def.rot || naRede(o, def)) return null; const r = typeof def.rot === 'function' ? def.rot(o, on) : def.rot[on ? 1 : 0]; if (!r) return null; return { rotulo: r, executar: () => (on ? desligar(o) : ligar(o)) }; }
    const x = (def.extra || [])[i - 1]; if (!x) return null; const r = typeof x.rot === 'function' ? x.rot(o, on, E) : x.rot; return r ? { rotulo: r, executar: () => x.fazer(o, E, on) } : null;
  }
  (function instalar() {
    const I = window.Interacao, T = window.EnvironmentTimeSystem; if (!I || !I.registrar || !T || !T.porQuadro) { setTimeout(instalar, 400); return; }
    for (let i = 0; i < 4; i++) I.registrar({ id: 'func378' + (i ? '-' + i : ''), prioridade: 24 - i, alvo: (m) => alvo(m, i) });
    (function ouvirAgua(n) { const A = window.Agua378; if (A && A.ouvir) A.ouvir(acompanhar); else if (n < 100) setTimeout(() => ouvirAgua(n + 1), 400); })(0);
    T.porQuadro.push((dt, view) => { try { quadro(Math.min(0.1, dt || 0.016), view || V3()); } catch (e) { if (!quadro.erro) { quadro.erro = true; console.warn('[Func378] quadro', e); } } });
  })();

  /** frase para a documentação do objeto: o que E faz ("ligar a bomba / desligar a bomba · fazer contas") */
  function texto(tipo) {
    const L = []; (DEF[tipo] || []).forEach((d) => { const r = d.rot; if (Array.isArray(r)) L.push(r.filter(Boolean).join(' / ')); (d.extra || []).forEach((x) => { if (typeof x.rot === 'string') L.push(x.rot); else if (typeof x.rot === 'function') { [false, true].forEach((on) => { try { const s = x.rot({ tipo }, on); if (typeof s === 'string' && s && L.indexOf(s) < 0) L.push(s); } catch (e) { /* depende do cenário */ } }); } }); });
    const q = L.filter((x, i) => x && L.indexOf(x) === i); return q.length ? 'No Ver em 3D, mire nele e aperte E: ' + q.join(' · ') + '.' : '';
  }
  window.Func378 = { texto, reg, naRede, acompanhar, ligar, desligar, ligado, ativos: ATIVOS, DEF, ficha: fichaDe, quadro, S, bip, clique, toast, gravar, modelo, cl, grupoDe };
})();
