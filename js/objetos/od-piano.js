/* =====================================================================================================================
 * js/objetos/od-piano.js — [233ª rodada, 12/10/2026] PIANOS (window.VirtualPianoSystem + window.PianoSynth).
 *
 * Pedido: "Deve haver o objeto piano. Com todos os tipos, formatos e modelos que há no mercado: piano de cauda, curto e outros. Deve haver todas
 * as teclas com os sons funcionais. Por dentro, deve haver a sistemática dos cabos para gerar os sons. Deve ser possível sentar-se em frente ao
 * piano e tocar com ele." (+ prompt-IA piano.txt: Web Audio com harmônicos e ADSR, tabela de frequências, martelos e cordas visíveis e animados,
 * câmera em primeira pessoa com Tween, mapeamento QWERTY e clique do mouse, Esc reverte, culling/dispose de longe).
 * Medidas e fontes: assets/pesquisas/pesquisa-objetos-detalhados.md (seção 46).
 *
 * MODELOS (tipo 'piano'):
 *   cauda_concerto 274 cm · semi_concerto 211 cm · salao 188 cm · meia_cauda (cauda curta, "baby grand") 155 cm · petit 140 cm  — de CAUDA:
 *     aro (rim) com a curva da lateral (bentside), tampa articulada no lado reto com vareta, harpa de ferro fundido dourada com furos,
 *     tampo harmônico de abeto, cordas horizontais (bordão de cobre encapado no grave, aço no agudo; 1, 2 ou 3 cordas por nota), cravelhas,
 *     martelos que sobem por baixo das cordas, abafadores por cima (o agudo extremo não tem abafador), estante de partitura, lira com 3 pedais
 *     (una corda, tonal/sostenuto, sustentação), 3 pernas torneadas com rodízios e banqueta.
 *   armario_grande 132 cm · estudio 114 cm · console 104 cm · espineta 94 cm  — de ARMÁRIO (verticais): cordas verticais, martelos que batem
 *     para trás, abafadores, harpa e tampo atrás; tampa de cima e painel frontal que abrem para ver a mecânica; na espineta a mecânica fica
 *     ABAIXO do teclado (ação rebaixada).
 *   digital — piano digital de estante (88 teclas com ação de martelo, alto-falantes, visor).
 *   quadrado — piano quadrado histórico (séc. XIX, 73 teclas, cordas no sentido do teclado).
 * SOM (PianoSynth): síntese aditiva por nota — f = 440·2^((n−69)/12); parciais com inarmonicidade (fₖ = k·f·√(1+B·k²)), filtro de "pente" do
 *   ponto de ataque do martelo (≈1/8 da corda), 1–3 cordas por nota levemente desafinadas (batimento), ruído do martelo, ADSR (ataque 3 ms,
 *   queda exponencial mais longa no grave, abafamento ao soltar a tecla), brilho pela velocidade, pedal de sustentação e una corda.
 *   Sai por uma fonte espacial do AudioManager (categoria '🎹 Instrumentos').
 * TOCAR: E mirando o piano → senta (Foco3D: tween até a banqueta), a tampa abre; teclas A S D F G H J K L Ç ' = brancas (Dó a Fá),
 *   W E T Y U O P = pretas; Z/X oitava −/+; C/V intensidade −/+; Espaço = pedal de sustentação; 1 = una corda; Enter = demonstração (Für Elise,
 *   Beethoven — domínio público). O mouse clica nas teclas 3D. Esc levanta (tween reverso) e fecha a tampa.
 * DESEMPENHO: teclas, martelos, abafadores e cravelhas são InstancedMesh (poucas chamadas de desenho); cordas são 2 LineSegments que só são
 *   reescritas enquanto vibram; a mecânica interna some a mais de 20 m e a fonte de som é descartada quando ninguém toca.
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  const TAU = Math.PI * 2, cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const AM = () => window.UnifiedAudioManager || window.AudioManager;
  const NOMES = ['Dó', 'Dó♯', 'Ré', 'Ré♯', 'Mi', 'Fá', 'Fá♯', 'Sol', 'Sol♯', 'Lá', 'Lá♯', 'Si'];
  const ehPreta = (m) => [1, 3, 6, 8, 10].indexOf(((m % 12) + 12) % 12) >= 0;

  /* ═════════════════════════════ SÍNTESE ═════════════════════════════ */
  const Synth = {
    freq: (m) => 440 * Math.pow(2, (m - 69) / 12),
    nome: (m) => NOMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1),
    _ruido: new WeakMap(),
    ruido(ctx) { let b = Synth._ruido.get(ctx); if (b) return b; b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.25), ctx.sampleRate); const d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; Synth._ruido.set(ctx, b); return b; },
    /** Uma nota de piano. op: { unaCorda, tauMult, atraso, ganho } → { m, soltar(), parar(), fim } */
    voz(ctx, dest, m, vel, op) {
      op = op || {}; vel = cl(vel == null ? 0.7 : vel, 0.05, 1);
      const t = ctx.currentTime + (op.atraso || 0), f = Synth.freq(m), pos = cl((m - 21) / 87, 0, 1), bri = vel * (op.unaCorda ? 0.62 : 1);
      const out = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = Math.min(16000, f * (2.5 + 13 * bri) + 400); lp.Q.value = 0.4;
      lp.connect(out); out.connect(dest); const pico = (op.ganho || 0.2) * (0.25 + 0.75 * vel) * (op.unaCorda ? 0.72 : 1);
      out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(pico, t + 0.003);
      const tau = (0.55 + 7.2 * Math.pow(1 - pos, 1.7)) * (op.tauMult || 1), B = 0.00008 * Math.pow(2, pos * 5), nP = Math.max(2, Math.min(10, Math.floor(8500 / f)));
      const nU = m < 31 ? 1 : m < 44 ? 2 : 3, fim = t + Math.min(14, tau * 4.5), nos = [];
      for (let k = 1; k <= nP; k++) {
        const fk = k * f * Math.sqrt(1 + B * k * k); if (fk > 15000) break;
        const pente = 0.25 + 0.75 * Math.abs(Math.sin(Math.PI * k / 8)), amp = pente * Math.pow(k, -(1.7 - 0.95 * bri)), tk = tau / (1 + 0.55 * (k - 1)), u = k <= 2 ? nU : 1;
        for (let j = 0; j < u; j++) {
          const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = fk * (1 + (j - (u - 1) / 2) * 0.0009); o.type = 'sine';
          g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(amp / u, t + 0.003); g.gain.setTargetAtTime(amp / u * 0.4, t + 0.003, tk * 0.12); g.gain.setTargetAtTime(0, t + 0.06, tk);
          o.connect(g); g.connect(lp); o.start(t); o.stop(fim); nos.push(o);
        }
      }
      /* baque do martelo (feltro na corda) */
      const ns = ctx.createBufferSource(), bp = ctx.createBiquadFilter(), gn = ctx.createGain(); ns.buffer = Synth.ruido(ctx); bp.type = 'bandpass'; bp.frequency.value = cl(f * 3, 300, 5000); bp.Q.value = 1.2;
      gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(0.5 * vel * vel, t + 0.002); gn.gain.setTargetAtTime(0, t + 0.004, 0.012); ns.connect(bp); bp.connect(gn); gn.connect(lp); ns.start(t); ns.stop(t + 0.12);
      let solta = false;
      const v = {
        m, t0: t, fim,
        soltar() { if (solta) return; solta = true; const tr = ctx.currentTime; try { if (out.gain.cancelAndHoldAtTime) out.gain.cancelAndHoldAtTime(tr); else { out.gain.cancelScheduledValues(tr); out.gain.setValueAtTime(out.gain.value, tr); } out.gain.setTargetAtTime(0, tr, 0.06 + 0.1 * (1 - pos)); nos.forEach((o) => { try { o.stop(tr + 0.8); } catch (e) { /* ignora */ } }); } catch (e) { /* ignora */ } v.fim = tr + 0.8; },
        parar() { try { nos.forEach((o) => { try { o.stop(); } catch (e) { /* ignora */ } }); out.disconnect(); } catch (e) { /* ignora */ } v.fim = 0; },
      };
      return v;
    },
  };
  window.PianoSynth = Synth;

  /* categoria de som própria */
  function busInstrumentos(A) {
    if (!A || !A.CATS) return; if (!A.CATS.instrumentos) { A.CATS.instrumentos = { rotulo: '🎹 Instrumentos (piano, orquestra, teatro)', vol: 0.9 }; if (A.prefs && A.prefs.cats && A.prefs.cats.instrumentos == null) A.prefs.cats.instrumentos = 0.9; }
    if (A.ctx && A.mestre && !A.bus.instrumentos) { const g = A.ctx.createGain(); g.gain.value = (A.prefs && A.prefs.cats && A.prefs.cats.instrumentos != null) ? A.prefs.cats.instrumentos : 0.9; g.connect(A.mestre); A.bus.instrumentos = g; }
  }
  busInstrumentos(AM());
  window.__busInstrumentos = busInstrumentos;

  /* ═════════════════════════════ MODELOS ═════════════════════════════ */
  const KW = 0.0235, BANCO = 0.65;
  const DEF = {
    cauda_concerto: { fam: 'cauda', L: 2.74, W: 1.57, rot: 'Piano de cauda inteira (de concerto) — 274 × 157 cm' },
    semi_concerto: { fam: 'cauda', L: 2.11, W: 1.52, rot: 'Piano de cauda semi-concerto — 211 × 152 cm' },
    salao: { fam: 'cauda', L: 1.88, W: 1.49, rot: 'Piano de cauda de salão (parlor) — 188 × 149 cm' },
    meia_cauda: { fam: 'cauda', L: 1.55, W: 1.47, rot: 'Meia cauda / cauda curta ("baby grand") — 155 × 147 cm' },
    petit: { fam: 'cauda', L: 1.40, W: 1.42, rot: 'Piano de cauda petit (mignon) — 140 × 142 cm' },
    armario_grande: { fam: 'armario', H: 1.32, W: 1.52, rot: 'Piano de armário grande (upright) — 132 cm de altura' },
    estudio: { fam: 'armario', H: 1.14, W: 1.50, rot: 'Piano de estúdio (vertical) — 114 cm' },
    console: { fam: 'armario', H: 1.04, W: 1.46, rot: 'Piano console (vertical) — 104 cm' },
    espineta: { fam: 'armario', H: 0.94, W: 1.42, rot: 'Espineta (vertical de ação rebaixada) — 94 cm' },
    digital: { fam: 'digital', W: 1.36, rot: 'Piano digital de estante — 88 teclas com ação de martelo' },
    quadrado: { fam: 'quadrado', W: 1.8, rot: 'Piano quadrado histórico (séc. XIX) — 73 teclas, 180 × 85 cm', lo: 29, hi: 101 },
  };
  /** Geometria comum (local): extensão do teclado, alturas, posições. */
  function geo(mid) {
    const d = DEF[mid], lo = d.lo || 21, hi = d.hi || 108; let nW = 0; for (let m = lo; m <= hi; m++) if (!ehPreta(m)) nW++;
    const KBW = nW * KW, g = { mid, fam: d.fam, lo, hi, nW, KBW, W: d.W, YK: d.fam === 'digital' ? 0.78 : d.fam === 'quadrado' ? 0.8 : 0.72, x0: d.fam === 'quadrado' ? -0.3 : 0 };
    if (d.fam === 'cauda') { g.Lc = d.L; g.D = d.L + BANCO; g.zkf = -g.D / 2 + d.L; g.zc0 = g.zkf - 0.2; g.H = 1.0; g.L0 = d.L - 0.2; }
    else if (d.fam === 'armario') { g.H = d.H; g.D = 0.62 + BANCO; g.zb = -g.D / 2; g.zkf = g.zb + 0.62; g.zs = g.zb + 0.14; g.drop = mid === 'espineta'; }
    else if (d.fam === 'digital') { g.H = 0.92; g.D = 0.38 + BANCO; g.zb = -g.D / 2; g.zkf = g.zb + 0.38; }
    else { g.H = 0.92; g.D = 0.85 + BANCO; g.zb = -g.D / 2; g.zcf = g.zb + 0.85; g.zkf = g.zcf - 0.01; }
    g.xDe = (m) => { let wi = 0; for (let k = lo; k < m; k++) if (!ehPreta(k)) wi++; if (!ehPreta(m)) return g.x0 - KBW / 2 + (wi + 0.5) * KW; const pc = m % 12, off = { 1: -0.1, 3: 0.1, 6: -0.13, 8: 0, 10: 0.13 }[pc] || 0; return g.x0 - KBW / 2 + (wi + off) * KW; };
    return g;
  }
  const _geo = {}; const G = (mid) => _geo[mid] || (_geo[mid] = geo(mid));

  /* contorno do aro do piano de cauda (vista de cima): frente reta em zc0, lateral esquerda reta (graves, lado da dobradiça da tampa),
   * [246ª] "refaça as caudas dos pianos de cauda baseando-se em modelos reais, pois não é uma parte pontiaguda": a cauda é ARREDONDADA, como
   * nos pianos reais (Steinway, Yamaha, Bösendorfer): a lateral reta dos graves termina num arco de raio ≈ 0,17 × largura (o "rabo" do
   * piano, sem quina) e dali o aro curvo (bentside) volta para a frente em "S" — convexo perto da cauda, côncavo perto da bochecha dos
   * agudos —, encontrando a lateral direita reta (≈ 27 % do comprimento). Antes era uma curva de potência que fechava em ponta. */
  function bezier(p0, p1, p2, p3, u) { const a = 1 - u; return [a * a * a * p0[0] + 3 * a * a * u * p1[0] + 3 * a * u * u * p2[0] + u * u * u * p3[0], a * a * a * p0[1] + 3 * a * a * u * p1[1] + 3 * a * u * u * p2[1] + u * u * u * p3[1]]; }
  /** borda de trás (x, profundidade d a partir da frente do aro), da lateral esquerda até a bochecha direita, afastada `t` para dentro */
  function bordaFundo(g, t) {
    const k = '_borda' + t; if (g[k]) return g[k];
    const W = g.W - 2 * t, L0 = g.L0 - 2 * t, xl = -W / 2, xr = W / 2, r = 0.17 * g.W - t * 0.5, Lt = 0.27 * g.L0, out = [];
    const cx = xl + r, cd = L0 - r, fimA = Math.PI / 2 - 0.62;
    out.push([xl, cd * 0.15]);   /* começo da lateral reta (os pontos da frente entram em contorno) */
    for (let i = 0; i <= 14; i++) { const f = Math.PI - (Math.PI - fimA) * (i / 14); out.push([cx + r * Math.cos(f), cd + r * Math.sin(f)]); }
    const p0 = out[out.length - 1], tg = [Math.sin(fimA), -Math.cos(fimA)], p3 = [xr, Lt], p1 = [p0[0] + tg[0] * 0.36 * L0, p0[1] + tg[1] * 0.36 * L0], p2 = [xr - 0.03 * W, Lt + 0.3 * L0];
    for (let i = 1; i <= 24; i++) out.push(bezier(p0, p1, p2, p3, i / 24));
    g[k] = out; return out;
  }
  /** z do fundo do aro na abscissa x (para o comprimento das cordas etc.) */
  function zFundo(g, x) {
    const b = bordaFundo(g, 0); let d = b[1][1];
    if (x <= b[1][0]) d = b[1][1]; else if (x >= b[b.length - 1][0]) d = b[b.length - 1][1];
    else for (let i = 1; i < b.length - 1; i++) { const a = b[i], c = b[i + 1]; if (x >= a[0] && x <= c[0]) { const u = c[0] > a[0] ? (x - a[0]) / (c[0] - a[0]) : 0; d = a[1] + (c[1] - a[1]) * u; break; } }
    return g.zc0 - d;
  }
  function contorno(g, t) {
    const xl = -g.W / 2 + t, xr = g.W / 2 - t, zf = g.zc0 - t, pts = [[xl, zf], [xr, zf]];
    const b = bordaFundo(g, t); for (let i = b.length - 1; i >= 1; i--) pts.push([b[i][0], g.zc0 - t - b[i][1]]);   /* bochecha direita → bentside → cauda arredondada → lateral esquerda */
    return pts;
  }
  function forma(T, pts, furos) { const s = new T.Shape(); pts.forEach(([x, z], i) => (i ? s.lineTo(x, -z) : s.moveTo(x, -z))); s.closePath(); (furos || []).forEach((h) => s.holes.push(h)); return s; }
  function furoPts(T, pts) { const p = new T.Path(); pts.slice().reverse().forEach(([x, z], i) => (i ? p.lineTo(x, -z) : p.moveTo(x, -z))); p.closePath(); return p; }
  function furoCirc(T, x, z, r) { const p = new T.Path(); p.absarc(x, -z, r, 0, TAU, true); return p; }

  /* ═════════════════════════════ CORPO (Pecas) ═════════════════════════════ */
  function banqueta(P, K, z, larg) {
    const pr = K.brilho(0x0b0b0c), est = K.tecido(0x1f1f23); P.caixa(larg, 0.06, 0.36, 0, 0.47, z, pr, { r: 0.01 }); P.caixa(larg - 0.04, 0.04, 0.32, 0, 0.52, z, est, { r: 0.015 });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => P.cil(0.022, 0.016, 0.44, a * (larg / 2 - 0.05), 0.22, z + b * 0.13, pr, { seg: 10 }));
    [-1, 1].forEach((a) => P.cilDeitado(0.012, 0.24, 'z', a * (larg / 2 - 0.05), 0.42, z, K.cromo()));   /* manivelas de altura */
  }
  function perna(P, K, x, z, h) { const pr = K.brilho(0x0b0b0c); P.torno([[0, 0.06], [0.05, 0.06], [0.055, 0.12], [0.04, 0.2], [0.05, h * 0.55], [0.035, h - 0.1], [0.07, h - 0.05], [0.07, h], [0, h]], x, 0, z, pr, { seg: 18 }); P.cil(0.03, 0.03, 0.03, x, 0.03, z, K.metal(0xc9a227), { seg: 12 }); P.esfera(0.028, x, 0.028, z, K.borracha(0x111111), { seg: 10, segV: 6 }); }
  function pedais(P, K, x0, y, z, n, larg) {
    for (let i = 0; i < n; i++) { const x = x0 + (i - (n - 1) / 2) * larg; P.sub(x, y, z, { parte: 'pedal:' + i }, (Q) => { Q.caixa(0.04, 0.015, 0.16, 0, 0, 0.08, K.metal(0xd4af37, 0.25), { r: 0.006 }); Q.caixa(0.018, 0.02, 0.05, 0, 0.004, 0.0, K.metal(0xb08d2a)); }); }
  }
  function placaNome(K, txt) { return K.textura('pianoPainel' + txt, (g, w, h) => { g.fillStyle = '#0b0b0c'; g.fillRect(0, 0, w, h); g.fillStyle = '#d4af37'; g.font = 'italic bold ' + (h * 0.55) + 'px Georgia, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, w / 2, h / 2); }, 512, 64); }

  function corpoCauda(P, c, g) {
    const K = c.K, T = P.T, pr = K.brilho(0x0a0a0b), mad = K.madeira(0xd9b88c, 'abeto'), ouro = K.metal(0xc9a227, 0.3), mi = K.madeira(0x6b4a2b);
    const yR0 = 0.62, hR = 0.36, ext = contorno(g, 0), int = contorno(g, 0.045);
    P.extrudar(forma(T, ext, [furoPts(T, int)]), hR, 0, yR0 + hR / 2, 0, pr, { rx: -Math.PI / 2 });                  /* aro (rim) */
    P.extrudar(forma(T, int), 0.03, 0, yR0 + 0.015, 0, mi, { rx: -Math.PI / 2 });                                     /* fundo / cintas */
    P.extrudar(forma(T, contorno(g, 0.05)), 0.008, 0, 0.665, 0, mad, { rx: -Math.PI / 2 });                         /* tampo harmônico */
    /* harpa (plate) de ferro fundido com furos, atrás da linha de ataque */
    const pl = contorno(g, 0.07).map(([x, z]) => [x, Math.min(z, g.zc0 - 0.24)]), furos = [];
    for (let i = 0; i < 6; i++) { const x = -g.W / 2 + 0.25 + i * (g.W - 0.5) / 5, zm = (g.zc0 - 0.32 + zFundo(g, x)) / 2; if (g.zc0 - 0.32 - zFundo(g, x) > 0.35) furos.push(furoCirc(T, x, zm, Math.min(0.09, (g.zc0 - 0.32 - zFundo(g, x)) * 0.18))); }
    P.extrudar(forma(T, pl, furos), 0.018, 0, 0.83, 0, ouro, { rx: -Math.PI / 2 });
    P.caixa(g.W - 0.1, 0.05, 0.1, 0, 0.83, g.zc0 - 0.07, K.madeira(0x8a5a33));                                       /* cepo das cravelhas (pinblock) */
    P.caixa(g.W - 0.12, 0.012, 0.02, 0, 0.855, g.zc0 - 0.15, ouro);                                                  /* barra de pressão (capo) */
    /* teclado: leito, blocos laterais, régua frontal, tampa do teclado (fallboard) */
    P.caixa(g.W, 0.05, g.zkf - g.zc0 + 0.06, 0, g.YK - 0.06, (g.zkf + g.zc0) / 2 + 0.02, pr);
    [-1, 1].forEach((s) => P.caixa(0.075, 0.1, g.zkf - g.zc0 + 0.03, s * (g.KBW / 2 + 0.045), g.YK + 0.015, (g.zkf + g.zc0) / 2 + 0.015, pr, { r: 0.01 }));
    P.caixa(g.KBW + 0.16, 0.035, 0.016, 0, g.YK - 0.03, g.zkf + 0.01, pr);
    P.caixa(g.KBW, 0.085, 0.05, 0, g.YK + 0.04, g.zkf - 0.175, pr);
    P.add(new T.PlaneGeometry(0.4, 0.05), placaNome(K, 'Cidade & Filhos'), 0, g.YK + 0.05, g.zkf - 0.149);
    /* estante de partitura */
    P.caixa(g.KBW * 0.62, 0.3, 0.014, 0, 1.12, g.zc0 - 0.1, pr, { rx: -0.22 }); P.caixa(g.KBW * 0.62, 0.02, 0.05, 0, 0.98, g.zc0 - 0.07, pr);
    /* pernas (3), lira e pedais */
    const xt = -g.W / 2 + 0.3; perna(P, K, -g.W / 2 + 0.13, g.zc0 - 0.12, yR0); perna(P, K, g.W / 2 - 0.13, g.zc0 - 0.12, yR0); perna(P, K, xt, zFundo(g, xt) + 0.28, yR0);
    [-0.07, 0.07].forEach((x) => P.caixa(0.03, 0.56, 0.03, x, 0.355, g.zkf - 0.3, pr)); P.caixa(0.24, 0.05, 0.12, 0, 0.08, g.zkf - 0.28, pr, { r: 0.01 });   /* [378ª] a lira vai até o fundo do piano (faltavam 4 cm) */
    P.caixa(g.W - 0.12, 0.012, 0.052, 0, 0.866, g.zc0 - 0.168, K.madeira(0x2a1a10));   /* trilho dos abafadores */
    pedais(P, K, 0, 0.075, g.zkf - 0.28, 3, 0.07);
    /* tampa (lid) articulada no lado reto (esquerdo) e vareta */
    P.sub(-g.W / 2, yR0 + hR + 0.012, 0, { parte: 'tampa' }, (Q) => Q.extrudar(forma(T, ext.map(([x, z]) => [x + g.W / 2, z])), 0.022, 0, 0, 0, pr, { rx: -Math.PI / 2 }));
    const xv = g.W / 2 - 0.1, Lv = (xv + g.W / 2) * Math.sin(0.55) + 0.01; P.sub(xv, yR0 + hR, g.zc0 - 0.13 * g.L0, { parte: 'vara' }, (Q) => { Q.cil(0.009, 0.009, Lv, 0, Lv / 2, 0, pr, { seg: 6 }); Q.esfera(0.012, 0, Lv, 0, ouro, { seg: 8, segV: 6 }); });
    banqueta(P, K, g.zkf + 0.48, 0.78);
  }
  function corpoArmario(P, c, g) {
    const K = c.K, T = P.T, pr = K.brilho(0x0b0b0c), mad = K.madeira(0xd9b88c, 'abeto'), ouro = K.metal(0xc9a227, 0.3), W = g.W, zb = g.zb, H = g.H, zf = zb + 0.42;
    [-1, 1].forEach((s) => { P.caixa(0.025, H, 0.42, s * (W / 2 - 0.0125), H / 2, zb + 0.21, pr); P.caixa(0.07, 0.11, 0.22, s * (W / 2 - 0.035), g.YK + 0.0, zf + 0.1, pr, { r: 0.012 }); P.cil(0.03, 0.026, g.YK - 0.06, s * (W / 2 - 0.05), (g.YK - 0.06) / 2, zf + 0.16, pr, { seg: 12 }); });
    P.caixa(W, 0.02, 0.44, 0, H - 0.01, zb + 0.21, pr);                                                              /* tampo fixo de cima (parte traseira) */
    P.caixa(W - 0.05, 0.05, 0.22, 0, g.YK - 0.06, zf + 0.1, pr);                                                      /* leito do teclado */
    P.caixa(g.KBW + 0.02, 0.035, 0.016, 0, g.YK - 0.03, g.zkf + 0.01, pr);
    P.caixa(g.KBW, 0.07, 0.05, 0, g.YK + 0.035, g.zkf - 0.175, pr); P.add(new T.PlaneGeometry(0.36, 0.045), placaNome(K, 'Cidade & Filhos'), 0, g.YK + 0.04, g.zkf - 0.149);
    P.caixa(W - 0.05, g.YK - 0.16, 0.02, 0, 0.08 + (g.YK - 0.16) / 2, zf - 0.02, pr);                                 /* painel inferior (rodapé) */
    P.caixa(W - 0.05, H - 0.1, 0.03, 0, H / 2, zb + 0.015, K.madeira(0x7a5230));                                      /* costas (postes) */
    P.caixa(W - 0.1, H - 0.2, 0.008, 0, H / 2, zb + 0.05, mad);                                                       /* tampo harmônico */
    /* harpa com furos */
    const sh = new T.Shape(); const x0 = -W / 2 + 0.08, x1 = W / 2 - 0.08, y0 = 0.14, y1 = H - 0.06; sh.moveTo(x0, y0); sh.lineTo(x1, y0); sh.lineTo(x1, y1); sh.lineTo(x0, y1); sh.closePath();
    for (let i = 0; i < 4; i++) sh.holes.push((() => { const p = new T.Path(); p.absarc(-W / 3 + i * W / 4.5, H * 0.45, Math.min(0.08, H * 0.08), 0, TAU, true); return p; })());
    P.extrudar(sh, 0.016, 0, 0, g.zs - 0.02, ouro);
    P.caixa(W - 0.05, 0.08, 0.125, 0, H - 0.1, zb + 0.0925, K.madeira(0x8a5a33)); P.caixa(W - 0.05, 0.05, 0.09, 0, 0.125, zb + 0.075, K.madeira(0x8a5a33));   /* cepo das cravelhas e travessa de baixo — [378ª] das costas até a harpa (harpa, tampo e cordas flutuavam dentro do móvel) */
    { const yh = g.drop ? g.YK - 0.25 : g.YK + 0.1, mm = K.madeira(0x5a3a22); P.caixa(W - 0.03, 0.02, 0.03, 0, yh + 0.17, g.zs + 0.034, mm); P.caixa(W - 0.03, 0.03, 0.05, 0, yh - 0.01, g.zs + 0.055, mm); }   /* trilhos dos abafadores e dos martelos */
    pedais(P, K, 0, 0.06, zf - 0.03, g.mid === 'espineta' ? 2 : 3, 0.075);
    /* tampa de cima (dobradiça atrás) e painel frontal superior (abrem ao sentar para mostrar a mecânica) */
    P.sub(0, H + 0.002, zb + 0.06, { parte: 'tampa' }, (Q) => Q.caixa(W, 0.018, 0.4, 0, 0.009, 0.2, pr));
    const yF0 = g.YK + 0.1, yF1 = H - 0.02; P.sub(0, yF1, zf - 0.012, { parte: 'frente' }, (Q) => { Q.caixa(W - 0.05, yF1 - yF0, 0.02, 0, -(yF1 - yF0) / 2, 0, pr); Q.caixa(W - 0.05, 0.082, 0.016, 0, -(yF1 - yF0) - 0.037, -0.006, pr); [-1, 1].forEach((sd) => Q.caixa((W - 0.05 - g.KBW) / 2, 0.09, 0.016, sd * (g.KBW / 2 + (W - 0.05 - g.KBW) / 4), -(yF1 - yF0) - 0.12, -0.006, pr)); /* [378ª] régua atrás das teclas e os cantos dela: por esse vão apareciam as cordas */ Q.caixa(g.KBW * 0.5, 0.025, 0.06, 0, -(yF1 - yF0) * 0.75, 0.035, pr); });
    banqueta(P, K, g.zkf + 0.48, 0.76);
  }
  function corpoDigital(P, c, g) {
    const K = c.K, T = P.T, pr = K.pintado(0x1c1c1f), W = g.W, zb = g.zb;
    P.caixa(W, 0.12, 0.395, 0, g.YK - 0.07, zb + 0.1975, pr, { r: 0.01 }); P.caixa(W, 0.08, 0.14, 0, g.YK + 0.03, zb + 0.07, pr, { r: 0.01 });
    P.caixa(W * 0.6, 0.06, 0.003, 0, g.YK + 0.035, zb + 0.141, K.tecido(0x111114));
    P.sub(0.3, g.YK + 0.05, zb + 0.142, { parte: 'visor' }, (Q) => Q.add(new T.PlaneGeometry(0.1, 0.025), K.emissor(0x22d3ee, 1.4), 0, 0, 0));
    [-1, 1].forEach((s) => P.caixa(0.03, g.YK - 0.13, 0.34, s * (W / 2 - 0.03), (g.YK - 0.13) / 2, zb + 0.18, pr)); P.caixa(W - 0.06, 0.25, 0.015, 0, 0.35, zb + 0.05, pr);
    P.caixa(W - 0.06, 0.05, 0.03, 0, 0.035, zb + 0.225, pr); P.caixa(0.3, 0.04, 0.12, 0, 0.03, zb + 0.28, pr); pedais(P, K, 0, 0.055, zb + 0.24, 3, 0.07);
    P.caixa(0.5, 0.25, 0.012, 0, g.YK + 0.18, zb + 0.06, K.plastico(0x111114), { rx: -0.18 });
    banqueta(P, K, g.zkf + 0.48, 0.7);
  }
  function corpoQuadrado(P, c, g) {
    const K = c.K, mog = K.madeira(0x5a2e16, 'mogno'), W = g.W, zb = g.zb, zc = g.zcf, mad = K.madeira(0xd9b88c, 'abeto');
    /* [378ª] "faces invisíveis": a caixa era um bloco maciço que escondia o teclado, os martelos, os abafadores e as cordas. Agora é oca, com o vão do
       teclado na frente (à esquerda, como nos pianos quadrados), a régua atrás das teclas e a tampa só sobre a mecânica. */
    const kb0 = g.x0 - g.KBW / 2 - 0.01, kb1 = g.x0 + g.KBW / 2 + 0.01, kbw = kb1 - kb0, zr = g.zkf - 0.212, ld = kb1 + 0.02, lw = W / 2 - ld;
    P.caixa(W, 0.03, 0.85, 0, 0.635, zb + 0.425, mog); P.caixa(W, 0.28, 0.025, 0, 0.76, zb + 0.0125, mog); [-1, 1].forEach((s) => P.caixa(0.025, 0.28, 0.85, s * (W / 2 - 0.0125), 0.76, zb + 0.425, mog));
    P.caixa(kbw, 0.15, 0.025, g.x0, 0.695, zc - 0.0125, mog); P.caixa(lw, 0.28, 0.025, ld + lw / 2, 0.76, zc - 0.0125, mog); P.caixa(kb0 + W / 2, 0.28, 0.025, (kb0 - W / 2) / 2, 0.76, zc - 0.0125, mog);
    P.caixa(kbw, 0.1, 0.016, g.x0, 0.853, zr, mog); [kb0 - 0.01, kb1 + 0.01].forEach((x) => P.caixa(0.02, 0.14, zc - zr, x, 0.835, (zc + zr) / 2, mog));
    P.caixa(W - 0.05, 0.004, zr - zb - 0.03, 0, 0.79, (zr + zb + 0.02) / 2, mad); P.caixa(lw, 0.02, 0.22, ld + lw / 2, 0.915, zc - 0.11, mog); P.caixa(kb0 + W / 2, 0.02, 0.22, (kb0 - W / 2) / 2, 0.915, zc - 0.11, mog);
    P.caixa(0.1, 0.05, 0.25, W / 2 - 0.12, 0.817, g.zkf - 0.345, K.madeira(0x8a5a33), { semArred: true }); P.caixa(0.04, 0.07, 0.25, -W / 2 + 0.05, 0.828, g.zkf - 0.345, K.madeira(0x8a5a33), { semArred: true });   /* cepo das cravelhas e travessa onde as cordas prendem ([378ª] as cordas graves saíam 27 cm pela lateral do móvel) */
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([a, b]) => P.torno([[0, 0], [0.03, 0], [0.04, 0.1], [0.035, 0.3], [0.05, 0.5], [0.05, 0.62], [0, 0.62]], a * (W / 2 - 0.08), 0, zb + 0.425 + b * 0.34, mog, { seg: 14 }));
    P.caixa(0.12, 0.05, 0.1, -0.1, 0.07, zc - 0.25, mog); [-0.04, 0.04].forEach((x) => P.caixa(0.02, 0.54, 0.03, -0.1 + x, 0.36, zc - 0.25, mog)); pedais(P, K, -0.1, 0.06, zc - 0.25, 1, 0.07);
    P.sub(0, 0.905, zb + 0.02, { parte: 'tampa' }, (Q) => Q.caixa(W, 0.02, 0.61, 0, 0.01, 0.305, mog));
    banqueta(P, K, g.zkf + 0.48, 0.7);
  }

  /* ═════════════════════════════ MECÂNICA (InstancedMesh + cordas) ═════════════════════════════ */
  const KANG = 0.065;
  function mecanica(g0, c) {
    const T = c.T, K = c.K, g = G(c.m.mid), R = { g: g0, geo: g, obj: c.obj, id: c.obj.id, mid: c.m.mid, T, down: {}, ang: {}, hT: {}, damp: {}, vib: {}, fase: {}, vel: {}, sustain: false, unaCorda: false, tampa: 0, tampaAlvo: 0, pedal: [0, 0, 0], vozes: [], sujo: true };
    const m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s1 = new T.Vector3(1, 1, 1);
    const brancas = [], pretas = []; for (let m = g.lo; m <= g.hi; m++) (ehPreta(m) ? pretas : brancas).push(m);
    const gB = new T.BoxGeometry(0.0222, 0.022, 0.2); gB.translate(0, -0.011, 0.1); const gP = new T.BoxGeometry(0.0125, 0.024, 0.095); gP.translate(0, 0.0, 0.0475);
    const mB = new T.InstancedMesh(gB, new T.MeshStandardMaterial({ color: 0xf6f3ea, roughness: 0.32, metalness: 0 }), brancas.length), mP = new T.InstancedMesh(gP, new T.MeshStandardMaterial({ color: 0x0c0c0d, roughness: 0.22, metalness: 0.1 }), pretas.length);
    mB.name = 'piano:brancas'; mP.name = 'piano:pretas'; mB.castShadow = mP.castShadow = false; g0.add(mB); g0.add(mP);
    R.tecla = {}; brancas.forEach((m, i) => { R.tecla[m] = { mesh: mB, i, x: g.xDe(m), y: g.YK, z: g.zkf - 0.2 }; }); pretas.forEach((m, i) => { R.tecla[m] = { mesh: mP, i, x: g.xDe(m), y: g.YK + 0.012, z: g.zkf - 0.15 }; });
    R.pickTecla = (mesh, id) => { const l = mesh === mB ? brancas : mesh === mP ? pretas : null; return l ? l[id] : null; }; R.mB = mB; R.mP = mP;
    R.setTecla = (m, a) => { const t = R.tecla[m]; if (!t) return; e.set(a, 0, 0); q.setFromEuler(e); v.set(t.x, t.y, t.z); m4.compose(v, q, s1); t.mesh.setMatrixAt(t.i, m4); t.mesh.instanceMatrix.needsUpdate = true; };
    for (let m = g.lo; m <= g.hi; m++) R.setTecla(m, 0);
    const mech = new T.Group(); mech.name = 'piano:mecanica'; g0.add(mech); R.mech = mech;
    if (g.fam === 'digital' || c.wf) { R.semMecanica = true; return R; }
    /* posições por família */
    const n = g.hi - g.lo + 1, HM = {}, DM = {}, CORDAS = [];
    const nU = (m) => (m < 31 ? 1 : m < 44 ? 2 : 3);
    for (let m = g.lo; m <= g.hi; m++) {
      const u = (m - g.lo) / (n - 1), x = g.xDe(m);
      if (g.fam === 'cauda') {
        HM[m] = { p: [x, 0.80, g.zc0 - 0.04], tipo: 'cauda' }; if (m <= 88) DM[m] = { p: [x, 0.875, g.zc0 - 0.2], mov: [0, 0.014, 0] };
        const zA = g.zc0 - 0.08, zB = zFundo(g, x) + 0.07; for (let j = 0; j < nU(m); j++) CORDAS.push({ m, a: [x + (j - (nU(m) - 1) / 2) * 0.0035, 0.862, zA], b: [x + (j - (nU(m) - 1) / 2) * 0.0035, 0.852, zB], dir: [0, 1, 0], cobre: m < 47 });
      } else if (g.fam === 'armario') {
        const yh = g.drop ? g.YK - 0.25 : g.YK + 0.1, xs = x * ((g.W - 0.2) / g.KBW); HM[m] = { p: [xs, yh, g.zs + 0.05], tipo: 'armario' }; if (m <= 88) DM[m] = { p: [xs, yh + 0.17, g.zs + 0.014], mov: [0, 0, 0.012] };
        const y0 = 0.16 + 0.32 * u, y1 = g.H - 0.12 - 0.12 * u; for (let j = 0; j < nU(m); j++) CORDAS.push({ m, a: [xs + (j - (nU(m) - 1) / 2) * 0.0035, y0, g.zs], b: [xs + (j - (nU(m) - 1) / 2) * 0.0035, y1, g.zs], dir: [0, 0, 1], cobre: m < 47 });
      } else {
        const zh = g.zkf - 0.24 - 0.2 * u; HM[m] = { p: [x, 0.83, zh + 0.1], tipo: 'cauda' }; DM[m] = { p: [x, 0.88, zh - 0.03], mov: [0, 0.012, 0] };
        for (let j = 0; j < (m < 40 ? 1 : 2); j++) CORDAS.push({ m, a: [Math.max(-g.W / 2 + 0.05, x - 0.12 - 0.25 * (1 - u)), 0.865, zh - j * 0.004], b: [g.W / 2 - 0.12, 0.86, zh - j * 0.004], dir: [0, 1, 0], cobre: m < 45 });
      }
    }
    /* martelos: cabo + cabeça (mesmas matrizes) */
    const lista = Object.keys(HM).map(Number), gCabo = new T.BoxGeometry(0.003, 0.003, 0.12), gCab = new T.BoxGeometry(0.016, 0.03, 0.035);
    if (g.fam === 'armario') { gCabo.rotateX(Math.PI / 2); gCabo.translate(0, 0.06, 0); gCab.translate(0, 0.11, -0.025); } else { gCabo.translate(0, 0, -0.06); gCab.translate(0, 0.016, -0.12); }
    const mCabo = new T.InstancedMesh(gCabo, K.madeira(0xd9c39a), lista.length), mCab = new T.InstancedMesh(gCab, new T.MeshStandardMaterial({ color: 0xece5d3, roughness: 0.95 }), lista.length);
    mech.add(mCabo); mech.add(mCab); R.mart = {}; lista.forEach((m, i) => { R.mart[m] = Object.assign({ i }, HM[m]); });
    R.setMartelo = (m, a) => { const h = R.mart[m]; if (!h) return; e.set(h.tipo === 'armario' ? -a : a, 0, 0); q.setFromEuler(e); v.set(h.p[0], h.p[1], h.p[2]); m4.compose(v, q, s1); mCabo.setMatrixAt(h.i, m4); mCab.setMatrixAt(h.i, m4); mCabo.instanceMatrix.needsUpdate = mCab.instanceMatrix.needsUpdate = true; };
    lista.forEach((m) => R.setMartelo(m, 0));
    /* abafadores */
    const ld = Object.keys(DM).map(Number), gD = new T.BoxGeometry(0.012, 0.018, 0.022); const mD = new T.InstancedMesh(gD, new T.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 1 }), Math.max(1, ld.length)); mech.add(mD);
    R.abaf = {}; ld.forEach((m, i) => { R.abaf[m] = Object.assign({ i }, DM[m]); });
    R.setAbaf = (m, k) => { const d = R.abaf[m]; if (!d) return; v.set(d.p[0] + d.mov[0] * k, d.p[1] + d.mov[1] * k, d.p[2] + d.mov[2] * k); m4.compose(v, q.identity(), s1); mD.setMatrixAt(d.i, m4); mD.instanceMatrix.needsUpdate = true; };
    ld.forEach((m) => R.setAbaf(m, 0)); if (!ld.length) mD.count = 0;
    /* cordas (2 LineSegments: cobre e aço), 10 segmentos cada, + cravelhas */
    const SEG = 10; R.SEG = SEG; R.cordas = { cobre: [], aco: [] }; CORDAS.forEach((cd) => R.cordas[cd.cobre ? 'cobre' : 'aco'].push(cd));
    ['cobre', 'aco'].forEach((k) => {
      const l = R.cordas[k]; if (!l.length) return; const pos = new Float32Array(l.length * SEG * 2 * 3), gl = new T.BufferGeometry(); gl.setAttribute('position', new T.BufferAttribute(pos, 3));
      const ls = new T.LineSegments(gl, new T.LineBasicMaterial({ color: k === 'cobre' ? 0xb87333 : 0xd7dbe0 })); ls.frustumCulled = false; mech.add(ls); R['ls_' + k] = ls;
      l.forEach((cd, i) => { cd.k = k; cd.i = i; escreverCorda(R, cd, 0); }); gl.attributes.position.needsUpdate = true; gl.computeBoundingSphere();
    });
    const gPin = new T.CylinderGeometry(0.0035, 0.0035, 0.03, 6), mPin = new T.InstancedMesh(gPin, K.cromo(), CORDAS.length); mech.add(mPin);
    CORDAS.forEach((cd, i) => { const pin = g.fam === 'armario' ? [cd.b[0], cd.b[1] + 0.02, cd.b[2] + 0.01] : g.fam === 'cauda' ? [cd.a[0], cd.a[1] - 0.005, cd.a[2] + 0.02] : [cd.b[0], cd.b[1] - 0.005, cd.b[2]]; e.set(g.fam === 'armario' ? Math.PI / 2 : 0, 0, 0); q.setFromEuler(e); v.set(pin[0], pin[1], pin[2]); m4.compose(v, q, s1); mPin.setMatrixAt(i, m4); });
    R.cordasDe = {}; CORDAS.forEach((cd) => { (R.cordasDe[cd.m] = R.cordasDe[cd.m] || []).push(cd); });
    return R;
  }
  function escreverCorda(R, cd, amp, fase) {
    const ls = R['ls_' + cd.k]; if (!ls) return; const a = ls.geometry.attributes.position.array, S = R.SEG, o = cd.i * S * 6, s = Math.sin(fase || 0) * amp;
    for (let j = 0; j < S; j++) for (let h = 0; h < 2; h++) { const t = (j + h) / S, w = Math.sin(Math.PI * t) * s, b = o + j * 6 + h * 3; a[b] = cd.a[0] + (cd.b[0] - cd.a[0]) * t + cd.dir[0] * w; a[b + 1] = cd.a[1] + (cd.b[1] - cd.a[1]) * t + cd.dir[1] * w; a[b + 2] = cd.a[2] + (cd.b[2] - cd.a[2]) * t + cd.dir[2] * w; }
  }

  /* ═════════════════════════════ RUNTIME ═════════════════════════════ */
  const RT = new Map();
  function depois(g0, c) { const R = mecanica(g0, c); const ant = RT.get(R.id); if (ant) { R.sentado = ant.sentado; R.audio = ant.audio; R.srcId = ant.srcId; R.tampa = ant.tampa; R.tampaAlvo = ant.tampaAlvo; R.demo = ant.demo; } g0.traverse((x) => { const p = x.userData && x.userData.parte; if (!p) return; if (p === 'tampa') R.pTampa = x; else if (p === 'vara') R.pVara = x; else if (p === 'frente') R.pFrente = x; else if (/^pedal:/.test(p)) (R.pPedal = R.pPedal || [])[+p.split(':')[1]] = x; }); aplicarTampa(R); RT.set(R.id, R); }
  function aplicarTampa(R) {
    const k = R.tampa, f = R.geo.fam;
    if (R.pTampa) { if (f === 'cauda') R.pTampa.rotation.z = 0.55 * k; else if (f === 'armario') R.pTampa.rotation.x = -1.1 * k; else if (f === 'quadrado') R.pTampa.rotation.x = -1.2 * k; }
    if (R.pVara) { R.pVara.rotation.z = (1 - k) * (Math.PI / 2 - 0.05); R.pVara.visible = k > 0.02; }
    if (R.pFrente) R.pFrente.rotation.x = -1.35 * k;
  }
  function audio(R) {
    const A = AM(); if (R.audio && !(R.audio.proprio && A && A.pronto && A.pronto())) return R.audio; if (R.audio) R.audio = null;   /* o áudio do app destravou depois: passa para a fonte espacial */
    if (A && A.createSpatialSource && A.pronto && A.pronto()) { busInstrumentos(A); const id = 'piano:' + R.id; A.createSpatialSource(R.id, (ctx, dest) => { R.audio = { ctx, dest }; return { parar() { R.audio = null; } }; }, { id, cat: 'instrumentos', continuo: false, refDistance: 2.5, rolloff: 1.3 }); R.srcId = id; if (R.audio) return R.audio; }
    try { const C = Synth._ctx || (Synth._ctx = new (window.AudioContext || window.webkitAudioContext)()); if (C.state === 'suspended') C.resume(); R.audio = { ctx: C, dest: C.destination, proprio: true }; } catch (e) { R.audio = null; }
    return R.audio;
  }
  function liberarAudio(R) { R.vozes.forEach((v) => v.parar()); R.vozes = []; if (R.srcId) { try { AM().remover(R.srcId); } catch (e) { /* ignora */ } R.srcId = null; } R.audio = null; }
  function noteOn(R, m, vel) {
    if (m < R.geo.lo || m > R.geo.hi) return false; vel = cl(vel == null ? 0.7 : vel, 0.05, 1); const A = audio(R);
    R.vozes.filter((x) => x.m === m).forEach((x) => x.soltar());
    if (window.Acess376) Acess376.som(R.id, { rotulo: 'piano', cat: 'instrumentos', forca: 0.4 + 0.6 * vel }); 
    if (A) { const v = Synth.voz(A.ctx, A.dest, m, vel, { unaCorda: R.unaCorda, tauMult: R.geo.fam === 'cauda' ? 1.15 : R.geo.fam === 'quadrado' ? 0.7 : R.geo.fam === 'digital' ? 0.95 : 1 }); R.vozes.push(v); if (R.vozes.length > 28) R.vozes.shift().parar(); }
    R.down[m] = true; R.hT[m] = 0; R.vel[m] = vel; R.vib[m] = 0.0035 * (0.4 + vel); R.fase[m] = 0; R.sujo = true; R.ultima = { m, nome: Synth.nome(m), hz: Synth.freq(m) }; R.tocadas = (R.tocadas || 0) + 1; return true;
  }
  function noteOff(R, m) { if (!R.down[m]) return; R.down[m] = false; R.sujo = true; if (R.sustain || m > 88) return; R.vozes.filter((x) => x.m === m).forEach((x) => x.soltar()); }
  function pedalSust(R, on) { R.sustain = on; R.sujo = true; if (!on) R.vozes.forEach((v) => { if (!R.down[v.m] && v.m <= 88) v.soltar(); }); }

  let _tq = 0;
  function quadro(dt, view) {
    if (!RT.size) return; dt = Math.min(0.2, dt || 0.016);   /* [378ª] real até 10 quadros por segundo (o limite de 0,05 s deixava tudo em câmera lenta abaixo de 20) */ _tq += dt; const cam = view && view._camera;
    RT.forEach((R, id) => {
      if (!R.g.parent) { if (!R.sentado) { liberarAudio(R); RT.delete(id); } return; }
      /* culling da mecânica e descarte do som */
      if (Math.floor(_tq * 2) !== R._qc && cam) { R._qc = Math.floor(_tq * 2); const p = R.g.getWorldPosition(new R.T.Vector3()), d = Math.hypot(p.x - cam.x, p.y - cam.y, p.z - cam.z); R.mech.visible = d < 20; R.dist = d; if (d > 40 && !R.sentado && R.srcId && !R.demo) liberarAudio(R); R.vozes = R.vozes.filter((v) => v.fim > ((R.audio && R.audio.ctx.currentTime) || 0)); }
      if (R.demo) passoDemo(R);
      const dtam = R.tampaAlvo - R.tampa; if (Math.abs(dtam) > 1e-3) { R.tampa += Math.sign(dtam) * Math.min(Math.abs(dtam), dt / 1.2); aplicarTampa(R); }
      if (R.pPedal) { const alvo = [R.unaCorda ? 1 : 0, 0, R.sustain ? 1 : 0]; R.pPedal.forEach((p, i) => { if (!p) return; const a = (R.geo.fam === 'armario' && R.pPedal.length === 2 && i === 1 ? alvo[2] : alvo[i]) * 0.12; p.rotation.x += (a - p.rotation.x) * Math.min(1, dt * 20); }); }
      if (!R.sujo) return; let ativo = false;
      for (let m = R.geo.lo; m <= R.geo.hi; m++) {
        const alvo = R.down[m] ? KANG : 0, a0 = R.ang[m] || 0; if (Math.abs(alvo - a0) > 1e-4) { R.ang[m] = a0 + (alvo - a0) * Math.min(1, dt * (R.down[m] ? 45 : 22)); R.setTecla(m, R.ang[m]); ativo = true; }
        if (R.semMecanica) continue;
        if (R.hT[m] != null) { const t = (R.hT[m] += dt), str = R.geo.fam === 'armario' ? 0.22 : 0.27, a = t < 0.02 ? str * t / 0.02 : Math.max(R.down[m] ? str * 0.35 : 0, str * (1 - (t - 0.02) / 0.09)); R.setMartelo(m, a); if (t > 0.25 && !R.down[m]) { R.setMartelo(m, 0); R.hT[m] = null; } else ativo = true; }
        if (R.abaf[m]) { const k0 = R.damp[m] || 0, k1 = (R.down[m] || R.sustain) ? 1 : 0; if (Math.abs(k1 - k0) > 1e-3) { R.damp[m] = k0 + (k1 - k0) * Math.min(1, dt * 25); R.setAbaf(m, R.damp[m]); ativo = true; } }
        if (R.vib[m] > 1e-5) { const abafada = R.abaf[m] && !R.down[m] && !R.sustain; R.vib[m] *= Math.exp(-dt / (abafada ? 0.06 : 0.6 + 2.5 * (1 - (m - 21) / 87))); R.fase[m] = (R.fase[m] || 0) + dt * (38 + (m - 21) * 0.9); (R.cordasDe[m] || []).forEach((cd, j) => escreverCorda(R, cd, R.vib[m], R.fase[m] + j * 0.7)); R.cordasMudou = true; ativo = true; }
        else if (R.vib[m]) { R.vib[m] = 0; (R.cordasDe[m] || []).forEach((cd) => escreverCorda(R, cd, 0)); R.cordasMudou = true; }
      }
      if (R.cordasMudou) { ['ls_cobre', 'ls_aco'].forEach((k) => { if (R[k]) R[k].geometry.attributes.position.needsUpdate = true; }); R.cordasMudou = false; }
      R.sujo = ativo || R.sustain || Object.keys(R.down).some((k) => R.down[k]);
    });
  }
  if (window.EnvironmentTimeSystem && EnvironmentTimeSystem.porQuadro) EnvironmentTimeSystem.porQuadro.push(quadro);

  /* ═════════════════════════════ demonstração (sequenciador) ═════════════════════════════ */
  /* Für Elise (WoO 59, Beethoven, 1810 — domínio público), seção A — [semicolcheia, nota MIDI, duração] */
  const FUR_ELISE = (() => {
    const r = [], add = (t, m, d) => r.push([t, m, d || 1]); add(0, 76); add(1, 75);
    const frase = (t) => { [76, 75, 76, 71, 74, 72].forEach((m, i) => add(t + i, m)); };
    const arp = (t, lh, rh, top) => { add(t, top, 2); lh.forEach((m, i) => add(t + i, m, 1.5)); rh.forEach((m, i) => add(t + 3 + i, m)); };
    frase(2); arp(8, [45, 52, 57], [60, 64, 69], 69); arp(14, [40, 52, 56], [64, 68, 71], 71); arp(20, [45, 52, 57], [64, 76, 75], 72);
    frase(26); arp(32, [45, 52, 57], [60, 64, 69], 69); arp(38, [40, 52, 56], [64, 72, 71], 71); add(44, 69, 4); [45, 52, 57].forEach((m, i) => add(44 + i, m, 3));
    return r;
  })();
  function tocarSequencia(R, notas, passo) { R.demo = { notas: notas.slice().sort((a, b) => a[0] - b[0]), passo: passo || 0.16, t0: performance.now() / 1000 + 0.2, i: 0, solt: [] }; R.sujo = true; }
  function passoDemo(R) {
    const D = R.demo, t = performance.now() / 1000 - D.t0;
    while (D.i < D.notas.length && D.notas[D.i][0] * D.passo <= t) { const [t0, m, d] = D.notas[D.i++]; noteOn(R, m, 0.55 + 0.2 * Math.random()); D.solt.push([(t0 + d) * D.passo, m]); }
    D.solt = D.solt.filter(([tf, m]) => { if (tf <= t) { noteOff(R, m); return false; } return true; });
    if (D.i >= D.notas.length && !D.solt.length) R.demo = null;
  }

  /* ═════════════════════════════ sentar e tocar ═════════════════════════════ */
  const MAPA_T = { KeyA: 0, KeyW: 1, KeyS: 2, KeyE: 3, KeyD: 4, KeyF: 5, KeyT: 6, KeyG: 7, KeyY: 8, KeyH: 9, KeyU: 10, KeyJ: 11, KeyK: 12, KeyO: 13, KeyL: 14, KeyP: 15, Semicolon: 16, Quote: 17, Backslash: 17 };
  const S = { R: null, oit: 4, vel: 0.7, hud: null, presas: {}, mouse: null };
  function pose(R) {
    const T = R.T, g = R.geo; R.g.updateWorldMatrix(true, false); const olho = new T.Vector3(g.x0 * 0.6, g.YK + 0.5, g.zkf + 0.52).applyMatrix4(R.g.matrixWorld), alvo = new T.Vector3(g.x0 * 0.6, g.YK, g.zkf - 0.14).applyMatrix4(R.g.matrixWorld), d = alvo.clone().sub(olho).normalize();
    return { x: olho.x, y: olho.y, z: olho.z, yaw: Math.atan2(-d.x, d.z), pitch: Math.asin(cl(-d.y, -1, 1)) };
  }
  function sentar(id) {
    const R = RT.get(id); if (!R || !window.Foco3D) return false; if (S.R) levantar(true);
    S.R = R; R.sentado = true; R._tampaAntes = R.tampaAlvo; R.tampaAlvo = 1; R.sujo = true; audio(R); S.presas = {};
    Foco3D.entrar({ id: 'piano', pose: pose(R), dur: 1.0, teclas: tecla, teclasUp: teclaUp, aoSair: () => levantar(false, true) });
    hud(); window.addEventListener('pointerdown', ptrDown, true); window.addEventListener('pointerup', ptrUp, true); window.addEventListener('mousedown', bloq, true); window.addEventListener('click', bloq, true);
    return true;
  }
  function levantar(semAnim, deFoco) {
    const R = S.R; if (!R) return; S.R = null; Object.keys(S.presas).forEach((k) => noteOff(R, S.presas[k])); S.presas = {}; pedalSust(R, false); R.sentado = false; R.tampaAlvo = R._tampaAntes || 0; R.sujo = true;
    window.removeEventListener('pointerdown', ptrDown, true); window.removeEventListener('pointerup', ptrUp, true); window.removeEventListener('mousedown', bloq, true); window.removeEventListener('click', bloq, true);
    if (S.hud) { S.hud.remove(); S.hud = null; } if (!deFoco && window.Foco3D && Foco3D.ativo && Foco3D.ativo.id === 'piano') Foco3D.sair(semAnim === true);
    setTimeout(() => { if (!R.sentado && !R.demo) liberarAudio(R); }, 9000);
  }
  function tecla(e) {
    const R = S.R; if (!R) return false; if (e.repeat) return true;
    if (e.code in MAPA_T) { const m = 12 * (S.oit + 1) + MAPA_T[e.code]; if (noteOn(R, m, S.vel)) S.presas[e.code] = m; hudAt(); return true; }
    if (e.code === 'KeyZ') { S.oit = Math.max(0, S.oit - 1); hudAt(); return true; } if (e.code === 'KeyX') { S.oit = Math.min(7, S.oit + 1); hudAt(); return true; }
    if (e.code === 'KeyC') { S.vel = Math.max(0.15, +(S.vel - 0.15).toFixed(2)); hudAt(); return true; } if (e.code === 'KeyV') { S.vel = Math.min(1, +(S.vel + 0.15).toFixed(2)); hudAt(); return true; }
    if (e.code === 'Space') { pedalSust(R, true); hudAt(); return true; } if (e.code === 'Digit1') { R.unaCorda = !R.unaCorda; R.sujo = true; hudAt(); return true; }
    if (e.code === 'Enter') { tocarSequencia(R, FUR_ELISE, 0.17); return true; }
    return true;   /* o resto do teclado não vai para o 3D enquanto está sentado */
  }
  function teclaUp(e) { const R = S.R; if (!R) return; if (S.presas[e.code] != null) { noteOff(R, S.presas[e.code]); delete S.presas[e.code]; } if (e.code === 'Space') { pedalSust(R, false); hudAt(); } }
  const noCanvas = (e) => e.target && e.target.id === 'v3d-canvas';
  function bloq(e) { if (S.R && noCanvas(e)) { e.stopImmediatePropagation(); e.preventDefault(); } }
  function pickMouse(e) {
    const R = S.R, V = window.View3D, eng = V && V._engine; if (!R || !eng) return null; const cv = e.target, r = ((V._caixaImagem3D329 && V._caixaImagem3D329()) || cv.getBoundingClientRect()), T = R.T;   /* [380ª] caixa real da imagem */
    const rc = pickMouse._rc || (pickMouse._rc = new T.Raycaster()); rc.setFromCamera(new T.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), eng.camera3);
    const h = rc.intersectObjects([R.mP, R.mB], false)[0]; return h ? R.pickTecla(h.object, h.instanceId) : null;
  }
  function ptrDown(e) { if (!S.R || !noCanvas(e)) return; e.stopImmediatePropagation(); e.preventDefault(); const m = pickMouse(e); if (m != null) { const r = e.target.getBoundingClientRect(); noteOn(S.R, m, cl(0.45 + 0.5 * ((e.clientY - r.top) / r.height), 0.2, 1)); S.mouse = m; hudAt(); } }
  function ptrUp(e) { if (!S.R) return; if (S.mouse != null) { noteOff(S.R, S.mouse); S.mouse = null; } if (noCanvas(e)) { e.stopImmediatePropagation(); e.preventDefault(); } }
  function hud() {
    const d = S.hud = document.createElement('div'); d.id = 'pianoHud';
    d.style.cssText = 'position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:9997;background:rgba(15,15,18,.86);color:#f5f5f4;font:12px system-ui;padding:8px 14px;border-radius:10px;pointer-events:none;text-align:center;max-width:94vw';
    document.body.appendChild(d); hudAt();
  }
  function hudAt() { if (!S.hud || !S.R) return; const R = S.R, u = R.ultima; S.hud.innerHTML = '🎹 <b>' + (DEF[R.mid] || {}).rot + '</b><br>Brancas: A S D F G H J K L Ç \' · Pretas: W E T Y U O P · Oitava <b>' + S.oit + '</b> (Z/X) · Intensidade <b>' + Math.round(S.vel * 100) + '%</b> (C/V) · Espaço = pedal ' + (R.sustain ? '<b style="color:#fde047">sustentação</b>' : 'sustentação') + ' · 1 = una corda ' + (R.unaCorda ? '<b style="color:#fde047">ON</b>' : 'off') + ' · Enter = Für Elise · clique nas teclas · Esc levanta' + (u ? '<br>♪ ' + u.nome + ' — ' + u.hz.toFixed(2) + ' Hz' : ''); }

  /* ═════════════════════════════ registro ═════════════════════════════ */
  const modelos = {};
  Object.keys(DEF).forEach((mid) => {
    const g = G(mid), d = DEF[mid];
    modelos[mid] = { rotulo: d.rot, w: (g.fam === 'cauda' ? d.W : g.W) + 0.02, d: g.D, h: g.fam === 'armario' ? g.H : g.H, mid,
      build(P, c) { c.m.mid = mid; ({ cauda: corpoCauda, armario: corpoArmario, digital: corpoDigital, quadrado: corpoQuadrado })[g.fam](P, c, g); },
      depois(g0, c) { c.m.mid = mid; depois(g0, c); } };
  });
  function painel(obj) { const R = RT.get(obj.id); return '<div class="map-panel-section pianoPainel"><div class="map-panel-section-title">🎹 Piano</div><div style="font-size:12px;margin-bottom:6px">88 teclas sintetizadas (' + ((R && R.geo.lo) || 21) + '–' + ((R && R.geo.hi) || 108) + ' MIDI). E mirando o piano para sentar.</div><div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn btn-primary btn-sm" data-sentar>🎹 Sentar e tocar</button><button type="button" class="btn btn-sm" data-tampa>Abrir/fechar a tampa</button><button type="button" class="btn btn-sm" data-demo>▶ Für Elise</button></div></div>'; }
  function wire(panel, obj) { const q = (s) => panel.querySelector('.pianoPainel ' + s); const R = () => RT.get(obj.id); if (q('[data-sentar]')) q('[data-sentar]').onclick = () => sentar(obj.id); if (q('[data-tampa]')) q('[data-tampa]').onclick = () => { const r = R(); if (r) { r.tampaAlvo = r.tampaAlvo > 0.5 ? 0 : 1; r.sujo = true; } }; if (q('[data-demo]')) q('[data-demo]').onclick = () => { const r = R(); if (r) tocarSequencia(r, FUR_ELISE, 0.17); }; }
  if (window.ObjDet) {
    ObjDet.registrar('piano', { rotulo: 'Piano (cauda, armário, digital, quadrado)', padrao: 'meia_cauda', modelos, painelExtra: painel, wireExtra: wire, semEmpilhar: true });
    const C = window.ObjCategorias; if (C && C.CATEGORIAS && !C.CATEGORIAS.some((x) => x.id === 'cultura')) { const i = C.CATEGORIAS.findIndex((x) => x.id === 'outros'); C.CATEGORIAS.splice(i < 0 ? C.CATEGORIAS.length : i, 0, { id: 'cultura', label: 'Cultura e música (piano, teatro, ópera)', cor: '#be123c', icone: '🎭' }); }
    if (C && C.definir) C.definir('piano', 'cultura');
  }
  function registrarE() { const I = window.Interacao; if (!I || !I.registrar || registrarE.feito) return; registrarE.feito = true; I.registrar({ id: 'piano', prioridade: 27, alvo(m) { if (!m.obj || m.obj.tipo !== 'piano' || m.dist > 4) return null; return { rotulo: 'sentar ao piano e tocar', executar: () => sentar(m.obj.id) }; } }); }
  registrarE(); document.addEventListener('DOMContentLoaded', registrarE); setTimeout(registrarE, 1500);

  window.VirtualPianoSystem = { RT, DEF, geo: G, sentar, levantar, noteOn: (id, m, v) => { const R = RT.get(id); return R ? noteOn(R, m, v) : false; }, noteOff: (id, m) => { const R = RT.get(id); if (R) noteOff(R, m); }, pedal: (id, on) => { const R = RT.get(id); if (R) pedalSust(R, on); }, tocarSequencia: (id, n, p) => { const R = RT.get(id); if (R) tocarSequencia(R, n, p); }, FUR_ELISE, estado: () => S, ehPreta };
})();
