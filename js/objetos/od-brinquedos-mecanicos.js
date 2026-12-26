/* =====================================================================================================================
 * js/objetos/od-brinquedos-mecanicos.js — [326ª rodada, 03/11/2026] CAIXINHA DE MÚSICA, CAIXA SURPRESA, ANIMATRÔNICO E PALHAÇO DE CIRCO
 * (window.Brinquedos326)
 *
 * Pedido verbatim: "Novos objetos: caixinha de música; caixa surpresa (que dá corda e depois de um tempo tocando a música 'Pop Goes the
 * Weasel', a tampa sobe com a cabeça do boneco); animatrônicos; palhaço de circo." + o prompt "prompt-IA jack in the box, caixinha de música,
 * animatrônicos, palhaço de circo.txt" (CaixinhaMusicaBailarina, CaixaSurpresaJack, AnimatronicoCinema, PalhacoMecanicoCirco).
 *
 *  • 🎶 CAIXINHA DE MÚSICA (caixinha-musica): caixa de madeira com tampa de espelho; por baixo do vidro, o MOTOR DE MOLA espiral no tambor, o
 *    trem de engrenagens, o REGULADOR de palhetas (o ar freia as palhetas e segura a velocidade), o CILINDRO de latão com os pinos na posição
 *    de cada nota da partitura e o PENTE de aço com dentes de comprimentos diferentes (f ∝ 1/L²). Cada pino que passa pela ponta de um dente o
 *    "belisca": o dente vibra no 3D e a nota soa (Web Audio: senoide + triângulo com decaimento rápido), no mesmo quadro.
 *    Bailarina (propriedades): Método magnético (um braço com ímã gira por baixo do espelho e a boneca, com outro ímã no pé, gira e orbita
 *    por cima) ou Método de eixo físico (engrenagens cônicas a 45° passam o giro do cilindro horizontal para um eixo vertical que atravessa o
 *    tampo). Melodia: "Für Elise" (Beethoven, domínio público). E: dar corda / abrir e fechar a tampa (a música só toca com a tampa aberta).
 *  • 🤡 CAIXA SURPRESA (caixa-surpresa, jack-in-the-box): manivela → engrenagem → minicilindro musical ("Pop Goes the Weasel", tradicional)
 *    com um RESSALTO EXCÊNTRICO que, na nota do "pop" (a última que o cilindro toca), empurra a alavanca da TRAVA da tampa. A tampa abre e o
 *    boneco salta: corpo de pano num THREE.SkinnedMesh com 7 ossos verticais em volta de uma MOLA HELICOIDAL; a subida usa a interpolação
 *    elástica (Elastic.Out, a mesma fórmula do TweenJS — escrita aqui, sem biblioteca nova). E: girar a manivela / empurrar o boneco de volta.
 *  • 🦖 ANIMATRÔNICO (animatronico): Humanoide, Dinossauro/réptil ou Monstro estilizado; endoesqueleto de alumínio, cabos de aço, juntas
 *    (pescoço, cabeça, mandíbula, braço, cauda) e atuadores trocáveis: Servomotores elétricos, Pneumáticos ou Hidráulicos. "Raio-X"
 *    (propriedades e estudo) deixa a pele com opacidade 0,25 e mostra o esqueleto e os atuadores se mexendo. E: liga/desliga o movimento.
 *  • 🎪 PALHAÇO DE CIRCO (palhaco-circo): Augusto (roupa folgada xadrez, sapatos enormes, desajeitado) ou Branco (maquiagem branca inteira,
 *    cetim, chapéu pontudo). Pintura do rosto em camadas; o NARIZ vermelho (plástico com brilho) é a âncora do olhar: as pupilas seguem a
 *    câmera. Mecânico: aceno, cabeça que balança (E liga/desliga).
 *  • 🔬 MODO ESTUDO de cada um (Estudo320): o objeto em 3D (nomes das partes, raio-X, câmera lenta), esquemas 2D animados e o DOSSIÊ em
 *    páginas de livro (Livro320.paginar/desenharPagina — o mesmo sistema do objeto livro), com ◀ ▶ para virar as páginas.
 *  • Memória de vídeo: cada runtime guarda o que criou (geometria/material/textura próprios) e chama .dispose() quando o objeto sai da cena.
 * JavaScript global puro; sem dependências novas; funciona em file:///.
 * ===================================================================================================================== */
(function () {
  'use strict';
  if (!window.ObjDet || !window.CatalogoCasa) return;
  const CC = window.CatalogoCasa, PI = Math.PI, TAU = PI * 2;
  const E3 = () => window.Estudo320;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const toast = (m) => { try { Utils.toast(m, { duration: 2200 }); } catch (e) { /* ignora */ } };

  /* ═════════════════════════════ 1. TEMPO, INTERPOLAÇÃO E SOM ═════════════════════════════ */
  /** as curvas do TweenJS (Easing.Elastic.Out, Quadratic.InOut, Back.Out) */
  const EASE = {
    elasticOut: (k) => (k <= 0 ? 0 : k >= 1 ? 1 : Math.pow(2, -10 * k) * Math.sin((k - 0.1) * 5 * PI) + 1),
    quadInOut: (k) => (k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2),
    backOut: (k) => { const s = 1.70158; return --k * k * ((s + 1) * k + s) + 1; },
    linear: (k) => k,
  };
  /** tween: { de, para, dur, ease, set(v), fim() } — andam no tick do runtime */
  function tween(rt, de, para, dur, ease, set, fim) { const t = { de, para, dur: Math.max(0.01, dur), t: 0, ease: EASE[ease] || EASE.quadInOut, set, fim }; rt.tw.push(t); set(de); return t; }
  function passoTweens(rt, dt) { for (let i = rt.tw.length - 1; i >= 0; i--) { const t = rt.tw[i]; t.t += dt; const k = cl(t.t / t.dur, 0, 1); t.set(t.de + (t.para - t.de) * t.ease(k)); if (k >= 1) { rt.tw.splice(i, 1); if (t.fim) t.fim(); } } }

  let AC = null;
  const ac = () => { try { if (!AC) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; AC = new C(); } if (AC.state === 'suspended') AC.resume().catch(() => {}); return AC; } catch (e) { return null; } };
  const NOMES = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  const freq = (n) => { const m = /^([A-G]#?)(\d)$/.exec(n); return m ? 440 * Math.pow(2, ((+m[2] + 1) * 12 + NOMES[m[1]] - 69) / 12) : 440; };
  /** a nota "beliscada" de um dente de aço: senoide + triângulo (2º parcial levemente desafinado), ataque de 4 ms e decaimento rápido */
  function beliscar(f, vol, dur, atraso) {   /* [327ª] atraso (s): a nota pode ser agendada no relógio do áudio */
    const a = ac(); if (!a || !(vol > 0.002)) return; const t = a.currentTime + Math.max(0, atraso || 0), d = dur || 1.6;
    const g = a.createGain(), o1 = a.createOscillator(), o2 = a.createOscillator(), g2 = a.createGain();
    o1.type = 'sine'; o1.frequency.value = f; o2.type = 'triangle'; o2.frequency.value = f * 2.006; g2.gain.value = 0.22;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0006, t + d);
    o1.connect(g); o2.connect(g2); g2.connect(g); g.connect(a.destination); o1.start(t); o2.start(t); o1.stop(t + d + 0.05); o2.stop(t + d + 0.05);
  }
  /** "boing" da mola + estalo da trava */
  function boing(vol) {
    const a = ac(); if (!a || !(vol > 0.002)) return; const t = a.currentTime;
    const o = a.createOscillator(), g = a.createGain(), lfo = a.createOscillator(), lg = a.createGain();
    o.type = 'triangle'; o.frequency.setValueAtTime(160, t); o.frequency.exponentialRampToValueAtTime(520, t + 0.18); o.frequency.exponentialRampToValueAtTime(240, t + 0.9);
    lfo.frequency.value = 11; lg.gain.value = 60; lfo.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 1.0); o.connect(g); g.connect(a.destination); o.start(t); lfo.start(t); o.stop(t + 1.05); lfo.stop(t + 1.05);
    const n = a.createBufferSource(), b = a.createBuffer(1, a.sampleRate * 0.05, a.sampleRate), dd = b.getChannelData(0); for (let i = 0; i < dd.length; i++) dd[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / dd.length, 3);
    const gn = a.createGain(); gn.gain.value = vol * 1.4; n.buffer = b; n.connect(gn); gn.connect(a.destination); n.start(t);
  }
  /** catraca da manivela/chave (clique curto) */
  function clique(vol) { const a = ac(); if (!a || !(vol > 0.002)) return; const t = a.currentTime, o = a.createOscillator(), g = a.createGain(); o.type = 'square'; o.frequency.value = 2400 + Math.random() * 600; g.gain.setValueAtTime(vol * 0.25, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.025); o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + 0.03); }
  /** servo (zumbido) / pneumático (sopro) / hidráulico (ronco), curto, quando uma junta anda */
  function somAtuador(tipo, vol) {
    const a = ac(); if (!a || !(vol > 0.002)) return; const t = a.currentTime, g = a.createGain(); g.gain.setValueAtTime(vol * 0.18, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.35); g.connect(a.destination);
    if (tipo === 'pneumatico') { const n = a.createBufferSource(), b = a.createBuffer(1, a.sampleRate * 0.35, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; const f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500; n.buffer = b; n.connect(f); f.connect(g); n.start(t); return; }
    const o = a.createOscillator(); o.type = tipo === 'hidraulico' ? 'sawtooth' : 'square'; o.frequency.setValueAtTime(tipo === 'hidraulico' ? 70 : 520, t); o.frequency.linearRampToValueAtTime(tipo === 'hidraulico' ? 55 : 760, t + 0.3); const f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = tipo === 'hidraulico' ? 400 : 1800; o.connect(f); f.connect(g); o.start(t); o.stop(t + 0.36);
  }
  /** volume no cenário pela distância até a câmera (no estudo, fixo) */
  function volDe(rt) {
    if (rt.estudo) return rt.estudoVol != null ? rt.estudoVol : 0.5;
    try { const V = window.View3D, E = V && V._engine; if (!E || !E.camera3 || !rt.T) return 0; const p = new rt.T.Vector3(); rt.g.getWorldPosition(p); return cl(1 - p.distanceTo(E.camera3.position) / 9, 0, 1) * 0.55; } catch (e) { return 0; }
  }

  /* ═════════════════════════════ 2. MELODIAS (domínio público) ═════════════════════════════ */
  /** [nota, duração (em semicolcheias / colcheias), marca] */
  const FUR_ELISE = [['E5', 1], ['D#5', 1], ['E5', 1], ['D#5', 1], ['E5', 1], ['B4', 1], ['D5', 1], ['C5', 1], ['A4', 3], ['C4', 1], ['E4', 1], ['A4', 1], ['B4', 3], ['E4', 1], ['G#4', 1], ['B4', 1], ['C5', 3],
    ['E4', 1], ['E5', 1], ['D#5', 1], ['E5', 1], ['D#5', 1], ['E5', 1], ['B4', 1], ['D5', 1], ['C5', 1], ['A4', 3], ['C4', 1], ['E4', 1], ['A4', 1], ['B4', 3], ['E4', 1], ['C5', 1], ['B4', 1], ['A4', 5]];
  /* "Pop Goes the Weasel" (tradicional inglesa, séc. XIX), em 6/8 — o cilindro da caixa surpresa termina na nota do "pop" */
  const POP = [['C4', 2], ['C4', 1], ['D4', 2], ['D4', 1], ['E4', 1], ['G4', 1], ['E4', 1], ['C4', 3], ['C4', 2], ['C4', 1], ['D4', 2], ['D4', 1], ['E4', 3], ['C4', 3],
    ['C4', 2], ['C4', 1], ['D4', 2], ['D4', 1], ['E4', 1], ['G4', 1], ['E4', 1], ['C4', 3], ['A4', 3, 'pop']];
  /** partitura → notas com início (fração da volta do cilindro), dentes (uma nota por dente, do grave ao agudo) e a posição do dente */
  function partitura(mel) {
    const total = mel.reduce((s, n) => s + n[1], 0); let t = 0; const notas = mel.map(([n, d, marca]) => { const r = { n, f: freq(n), ini: t / total, marca }; t += d; return r; });
    const dentes = [...new Set(mel.map((x) => x[0]))].sort((a, b) => freq(a) - freq(b)).map((n) => ({ n, f: freq(n) }));
    notas.forEach((x) => { x.dente = dentes.findIndex((d) => d.n === x.n); });
    return { total, notas, dentes };
  }
  const PART_ELISE = partitura(FUR_ELISE), PART_POP = partitura(POP);

  /* ═════════════════════════════ 3. RUNTIMES (um por objeto na cena ou no estudo) ═════════════════════════════ */
  const RTS = new Set();
  /** guarda o que o runtime criou fora do ObjDet, para o .dispose() */
  const proprio = (rt, x) => { if (x) rt.descartar.push(x); return x; };
  function descartar(rt) { rt.descartar.forEach((x) => { try { x.dispose(); } catch (e) { /* ignora */ } }); rt.descartar = []; RTS.delete(rt); }
  function partes(g) { const P = {}; g.traverse((x) => { const k = x.userData && x.userData.parte; if (k && !P[k]) P[k] = x; }); return P; }
  function novoRT(g, c, tipo) {
    const ant = g.userData.brinq326; if (ant) descartar(ant);
    const rt = { tipo, g, obj: c.obj, T: c.T, K: c.K, P: partes(g), t: 0, tw: [], descartar: [], estudo: !!(c.engine && c.engine._estudio3d) };
    rt.vivoEm = performance.now(); g.userData.brinq326 = rt; RTS.add(rt); return rt;
  }
  const naCena = (rt, cena) => { let n = rt.g; while (n) { if (n === cena) return true; n = n.parent; } return false; };
  function tick(rt, dt, E) { rt.vivoEm = performance.now(); rt.t += dt; passoTweens(rt, dt); const f = TICK[rt.tipo]; if (f) f(rt, dt, E); }
  (function laco() {
    const ET = window.EnvironmentTimeSystem; if (!ET || !ET.porQuadro) { setTimeout(laco, 600); return; } if (ET._brinq326) return; ET._brinq326 = true;
    ET.porQuadro.push((dt, view) => {
      const E = view && view._engine; if (!E || !E.scene || !RTS.size) return; const d = Math.min(0.1, dt || 0.016);
      const ag = performance.now();
      RTS.forEach((rt) => { if (rt.estudo) { if (ag - (rt.vivoEm || 0) > 6000) descartar(rt); return; } if (!rt.g.parent) { descartar(rt); return; } if (!naCena(rt, E.scene)) return; rt.dtMus = Math.min(0.5, dt || 0.016); try { tick(rt, d, E); } catch (e) { if (!rt._e) { rt._e = true; console.warn('[Brinquedos 326]', e); } } rt.dtMus = null; });   /* [327ª] dtMus: o tempo real do quadro (a música não fica lenta quando o quadro demora) */
    });
  })();
  /** gravar no objeto do mapa (Ver em 3D e 2D) */
  const gravar = (obj, ch) => { Object.assign(obj, ch); try { if (window.Interacao && Interacao.gravarObj) Interacao.gravarObj(obj.id, ch); } catch (e) { /* ignora */ } };

  /* ═════════════════════════════ 4. CAIXINHA DE MÚSICA ═════════════════════════════
     [327ª] pedidos verbatim: "Na caixinha de música, detalhe o 'Método magnético' e o 'Método de eixo físico'." · "Deve ter uma versão sem a
     bailarina." · "Apresente em 3D: engrenagens, peças móveis, eixos, molas, cilindro dentado, notas, formatos das peças, encaixes, caixas de
     madeira de vários estilos e formatos com espelho opcional na tampa." · "Deve ser possível dar corda por meio de uma alavanca modelada.
     Deve ser possível escolher a posição da alavanca (chave embaixo, ou manivela na lateral) e o mecanismo deve se reajustar de forma que as
     engrenagens se encaixem realmente." · "Opções de: curvas nas bordas da madeira, uma base saliente, acabamento em alto brilho, fechadura
     parecida com a de baú."
     • Trem de verdade (módulo 0,6 mm, dentes recortados): tambor da mola com roda de 60 → pinhão de 10 do cilindro (o tambor dá 1/6 de volta por
       música); roda de 40 na outra ponta do cilindro → pinhão de 8 + roda de 30 → sem-fim (rosca de 1 entrada) do regulador de palhetas
       (30 voltas do sem-fim por volta da roda: as palhetas giram ~16 voltas/s). Todos os ângulos saem do ângulo do cilindro × razão de dentes,
       com a fase de encaixe (dente em vão) calculada — não derrapam.
     • Bailarina: roda de COROA (dentes na face, 24) no eixo do cilindro → pinhão vertical de 8 (3 voltas por volta do cilindro) num eixo que
       sobe até o palco. Eixo físico: a boneca fica presa na ponta desse eixo, atravessando o tampo. Magnético: o eixo para embaixo do espelho e
       gira um braço com um ímã; a boneca (com um ímã no pé) é arrastada por cima do espelho — orbita o eixo e gira no próprio eixo.
     • Corda: CHAVE embaixo → eixo vertical com pinhão de 8 que engrena numa coroa de 16 no eixo do tambor (2 voltas da chave = 1 do eixo);
       MANIVELA na lateral → o próprio eixo do tambor atravessa a parede e leva a manivela. Nos dois, catraca de 20 dentes + lingueta: dar corda
       não gira o tambor para trás (a música não para).
     • Caixa: retangular, baú (tampa abaulada) ou chanfrada (tampa em pirâmide); estilo simples ou de luxo (madeira escura, marchetaria na tampa,
       cantoneiras e espelho de fechadura de latão, pés); bordas curvas, base saliente, alto brilho (verniz), fechadura de baú e espelho na
       tampa — todos opcionais. */
  const CX = { W: 0.20, H: 0.24, D: 0.14 };
  const MODELOS_CX = {
    madeira: { rotulo: 'Caixinha de música de madeira com bailarina (20 × 14 cm)', pad: {} },
    semBailarina: { rotulo: 'Caixinha de música sem bailarina — mecanismo à vista sob o vidro (20 × 14 cm)', pad: { caixinhaBailarina: false } },
    luxo: { rotulo: 'Caixa de música de luxo — marchetaria, verniz alto brilho, base e fechadura de baú (20 × 14 cm)', pad: { caixinhaEstilo: 'luxo', caixinhaFormato: 'chanfrada', caixinhaBase: true, caixinhaBrilho: true, caixinhaFechadura: true, caixinhaBordas: true, caixinhaCorda: 'manivela' } },
  };
  /** opções da caixinha: o que o objeto define vale; o que não define vem do modelo */
  function cfgCx(o) {
    const pad = (MODELOS_CX[o.modelo] || MODELOS_CX.madeira).pad, v = (k, d) => (o[k] != null ? o[k] : pad[k] != null ? pad[k] : d);
    return { met: o.bailarinaMetodo === 'eixo' ? 'eixo' : 'magnetico', bailarina: v('caixinhaBailarina', true) !== false, corda: v('caixinhaCorda', 'chave') === 'manivela' ? 'manivela' : 'chave',
      estilo: v('caixinhaEstilo', 'simples') === 'luxo' ? 'luxo' : 'simples', formato: ['bau', 'chanfrada'].includes(v('caixinhaFormato', 'retangular')) ? v('caixinhaFormato') : 'retangular',
      bordas: !!v('caixinhaBordas', false), base: !!v('caixinhaBase', false), brilho: !!v('caixinhaBrilho', false), fechadura: !!v('caixinhaFechadura', false), espelho: v('caixinhaEspelho', true) !== false, ex: cl(+o.explodir327 || 0, 0, 1) };
  }
  /* geometria das engrenagens (eixo em x: um ângulo α no plano y-z, y = sen α, z = −cos α; a rotação .x soma em α) */
  const M_CX = 0.0006;
  function geoEngrX(T, z, m, e) {
    const r = m * z / 2, ra = r + m, rr = r - 1.25 * m, p = TAU / z, sh = new T.Shape();
    for (let k = 0; k < z; k++) { const a = k * p; [[rr, a - p * 0.5], [rr, a - p * 0.3], [ra, a - p * 0.14], [ra, a + p * 0.14], [rr, a + p * 0.3]].forEach(([rad, an], i) => { const x = Math.cos(an) * rad, y = Math.sin(an) * rad; if (!k && !i) sh.moveTo(x, y); else sh.lineTo(x, y); }); }
    sh.closePath(); const g = new T.ExtrudeGeometry(sh, { depth: e, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -e / 2); g.rotateY(PI / 2); return g;   /* dente 0 em α = 0 (z = −r) */
  }
  /** pinhão de eixo vertical (ângulo β: ponto (r cos β, 0, −r sen β), como a rotação .y) */
  function geoEngrY(T, z, m, e) {
    const r = m * z / 2, ra = r + m, rr = r - 1.25 * m, p = TAU / z, sh = new T.Shape();
    for (let k = 0; k < z; k++) { const a = k * p; [[rr, a - p * 0.5], [rr, a - p * 0.3], [ra, a - p * 0.14], [ra, a + p * 0.14], [rr, a + p * 0.3]].forEach(([rad, an], i) => { const x = Math.cos(an) * rad, y = Math.sin(an) * rad; if (!k && !i) sh.moveTo(x, y); else sh.lineTo(x, y); }); }
    sh.closePath(); const g = new T.ExtrudeGeometry(sh, { depth: e, bevelEnabled: false, curveSegments: 4 }); g.translate(0, 0, -e / 2); g.rotateX(-PI / 2); return g;
  }
  /** roda de coroa (eixo x): disco + z dentes na face +x (ou −x), dente k no ângulo γ = 2πk/z a partir de +y */
  function coroaX(Q, T, z, R, e, mat, lado) {
    Q.add(new T.CylinderGeometry(R + 0.0006, R + 0.0006, e, 24), mat, 0, 0, 0, { rz: PI / 2 });
    for (let k = 0; k < z; k++) { const gm = k / z * TAU; Q.caixa(0.0014, 0.0011, M_CX * 1.4, (lado || 1) * (e / 2 + 0.0007), Math.cos(gm) * R, Math.sin(gm) * R, mat, { rx: gm, semArred: true }); }
  }
  const faseCx = (tx, zx, zy, phi) => -(zx / zy) * (tx - phi) + phi + PI - PI / zy;
  /* posições do trem (no grupo do movimento): eixo do cilindro em y = 0,045, z = −0,005 */
  const TCX = (() => {
    const yc = 0.045, zc = -0.005, dB = M_CX * (60 + 10) / 2, fB = Math.atan2(-0.0115, 0.0176), dI = M_CX * (40 + 8) / 2, fI = Math.atan2(-0.007, 0.0126);
    const pos = (d, f) => ({ y: yc + d * Math.sin(f), z: zc - d * Math.cos(f) });
    return { yc, zc, fB, fI, B: pos(dB, fB), I: pos(dI, fI), Rc: M_CX * 24 / 2, rp: M_CX * 8 / 2, Rk: M_CX * 16 / 2, rk: M_CX * 8 / 2, xCil0: -0.07, xCil1: 0.0 };
  })();
  const XEIXO_V = 0.048 + 0.0015 + TCX.rp + 0.0004;   /* eixo vertical da bailarina */
  const GLOSS = new Map();
  /** acabamento alto brilho: o mesmo material com verniz (clearcoat) */
  function brilhoDe(T, m) {
    if (!m) return m; if (GLOSS.has(m.uuid)) return GLOSS.get(m.uuid);
    let g; try { g = new T.MeshPhysicalMaterial({ color: m.color ? m.color.clone() : 0xffffff, map: m.map || null, roughness: 0.18, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04 }); } catch (e) { g = m.clone(); g.roughness = 0.15; }
    g.userData = Object.assign({}, m.userData || {}, { brilho327: true }); GLOSS.set(m.uuid, g); return g;
  }
  function texMarchetaria(K) {
    return K.textura('cxMarch327', (g, w, h) => {
      g.fillStyle = '#3a1a0c'; g.fillRect(0, 0, w, h); for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(20,8,2,' + (0.15 + Math.random() * 0.2) + ')'; g.lineWidth = 1 + Math.random() * 2; g.beginPath(); const y = Math.random() * h; g.moveTo(0, y); g.bezierCurveTo(w * 0.3, y + 8, w * 0.6, y - 8, w, y + 3); g.stroke(); }
      const fio = (x, y, ww, hh) => { g.strokeStyle = '#e8c98a'; g.lineWidth = 5; g.strokeRect(x, y, ww, hh); g.strokeStyle = '#1a0a04'; g.lineWidth = 1.5; g.strokeRect(x + 6, y + 6, ww - 12, hh - 12); };
      fio(14, 14, w - 28, h - 28);
      const cx = w / 2, cy = h / 2; for (let k = 0; k < 12; k++) { g.save(); g.translate(cx, cy); g.rotate(k / 12 * TAU); g.fillStyle = k % 2 ? '#d9b26b' : '#f1deb0'; g.beginPath(); g.ellipse(0, -h * 0.17, w * 0.035, h * 0.12, 0, 0, TAU); g.fill(); g.restore(); }
      g.fillStyle = '#7a4a1e'; g.beginPath(); g.arc(cx, cy, h * 0.06, 0, TAU); g.fill(); g.fillStyle = '#e8c98a'; g.beginPath(); g.arc(cx, cy, h * 0.03, 0, TAU); g.fill();
      [[0.15, 0.2], [0.85, 0.2], [0.15, 0.8], [0.85, 0.8]].forEach(([fx, fy]) => { g.fillStyle = '#e8c98a'; for (let k = 0; k < 4; k++) { g.save(); g.translate(w * fx, h * fy); g.rotate(k * PI / 2 + PI / 4); g.beginPath(); g.ellipse(0, -10, 4, 10, 0, 0, TAU); g.fill(); g.restore(); } });
    }, 512, 360);
  }
  function caixinha(P, c) {
    const { K, T } = c, o = c.obj || {}, S = cfgCx(o), luxo = S.estilo === 'luxo';
    let mad = luxo ? K.madeira(0x4a2412) : K.madeira(c.cor || 0x7a3e1f); if (S.brilho) mad = brilhoDe(T, mad);
    const lat = K.metal(0xb8933f, 0.32), latV = K.pintado(0xc9a24d), aco = K.metal(0xc9ced6, 0.22), acoV = K.pintado(0xaab2bd), veludo = K.tecido(0x8b1e3f), vid = K.vidro(0xeaf6ff, 0.18), esp = K.plastico(0xd6e2ee, 0.06),   /* espelho: claro e liso (sem mapa de ambiente, metal puro sairia escuro) */ rosa = K.plastico(0xf7b6cf, 0.45), pele = K.plastico(0xf3d2bd, 0.5), chumbo = K.plastico(0x55595f, 0.6), ferroB = K.pintado(luxo ? 0x8a7a55 : 0x9a8a5a), preto = K.plastico(0x111111, 0.5);
    const rB = S.bordas ? { r: 0.0032 } : {}, ex = S.ex, yb = S.base ? 0.012 : 0;
    /* [378ª] "verificar se estão funcionando": a chave de dar corda, embaixo da caixa, passa 1,8 cm do fundo; sem pés ela atravessava a mesa. Com a chave
       embaixo a caixa fica sobre 4 pés torneados de 1,9 cm (na manivela lateral não precisa); no estilo de luxo os pés de bola agora encostam na mesa. */
    const hPe = S.corda === 'chave' ? 0.0188 : luxo ? 0.0069 : 0;
    CC.escalado(P, c, CX.W, CX.H, CX.D, (Qp) => {
      if (S.corda === 'chave') [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { Qp.cil(0.0062, 0.0082, hPe, sx * (CX.W / 2 - 0.012), hPe / 2, sz * (CX.D / 2 - 0.012), mad, { seg: 14 }); });
      Qp.sub(0, hPe, 0, {}, (Q0) => {
      /* base saliente (moldura) e pés */
      if (S.base) { Q0.caixa(CX.W + 0.014, 0.008, CX.D + 0.014, 0, 0.004, 0, mad, S.bordas ? { r: 0.003 } : {}); Q0.caixa(CX.W + 0.007, 0.006, CX.D + 0.007, 0, 0.011, 0, mad, S.bordas ? { r: 0.0025 } : {}); }
      if (luxo && S.corda !== 'chave') [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => Q0.esfera(0.007, sx * (CX.W / 2 - 0.004), -0.002, sz * (CX.D / 2 - 0.004), mad, { sy: 0.7 }));
      Q0.sub(0, yb, 0, {}, (Q) => {
        const e = 0.008, hC = 0.088;
        /* caixa: fundo e paredes (bordas curvas = quinas arredondadas) */
        Q.caixa(CX.W, e, CX.D, 0, e / 2, 0, mad, rB);
        Q.caixa(CX.W, hC, e, 0, hC / 2, -CX.D / 2 + e / 2, mad, rB); Q.caixa(CX.W, hC, e, 0, hC / 2, CX.D / 2 - e / 2, mad, rB);
        Q.caixa(e, hC, CX.D - 2 * e, -CX.W / 2 + e / 2, hC / 2, 0, mad, rB); Q.caixa(e, hC, CX.D - 2 * e, CX.W / 2 - e / 2, hC / 2, 0, mad, rB);
        if (luxo) { [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { Q.caixa(0.012, 0.012, 0.012, sx * (CX.W / 2 - 0.004), hC - 0.005, sz * (CX.D / 2 - 0.004), lat); Q.caixa(0.012, 0.012, 0.012, sx * (CX.W / 2 - 0.004), 0.005, sz * (CX.D / 2 - 0.004), lat); }); Q.caixa(CX.W + 0.001, 0.003, CX.D + 0.001, 0, hC - 0.016, 0, K.madeira(0xd9b26b)); }   /* cantoneiras de latão e filete claro */
        /* fechadura de baú: espelho com o buraco da chave na frente e o grampo onde a aldraba da tampa encaixa */
        if (S.fechadura || luxo) { Q.caixa(0.022, 0.026, 0.002, 0, hC - 0.016, CX.D / 2 + 0.001, lat, { r: 0.002 }); Q.cil(0.0022, 0.0022, 0.003, 0, hC - 0.013, CX.D / 2 + 0.0022, preto, { rx: PI / 2, seg: 10 }); Q.caixa(0.0016, 0.006, 0.003, 0, hC - 0.0175, CX.D / 2 + 0.0022, preto); }
        if (S.fechadura) Q.toro(0.0035, 0.0009, 0, hC - 0.004, CX.D / 2 + 0.0035, aco, { seg: 12, arco: PI });
        if (S.bailarina) {
          /* palco (tampo da direita, com veludo e o espelho redondo) e vidro (esquerda) sobre o mecanismo */
          Q.caixa(0.077, 0.006, CX.D - 2 * e, 0.0535, hC - 0.003, 0, mad); Q.caixa(0.075, 0.0012, CX.D - 2 * e - 0.004, 0.0535, hC + 0.0006, 0, veludo);
          Q.cil(0.028, 0.028, 0.0015, XEIXO_V, hC + 0.0018, TCX.zc, esp, { seg: 32, parte: 'espelho' });
          Q.add(new T.BoxGeometry(0.107, 0.002, CX.D - 2 * e), vid, -0.0385, hC - 0.001, 0, { solta: true, parte: 'vidro' });
        } else {
          /* sem bailarina: o vidro cobre o mecanismo inteiro e, à direita, um compartimento forrado (porta-joias) */
          Q.caixa(0.05, 0.03, CX.D - 2 * e, 0.067, hC - 0.02, 0, veludo); Q.caixa(0.002, 0.03, CX.D - 2 * e, 0.041, hC - 0.02, 0, mad);
          Q.add(new T.BoxGeometry(CX.W - 2 * e, 0.002, CX.D - 2 * e), vid, 0, hC - 0.001, 0, { solta: true, parte: 'vidro' });
        }
        /* ── MOVIMENTO (placa, tambor, cilindro, pente, regulador e o trem) — no estudo "explodido" cada peça se afasta para mostrar os encaixes ── */
        Q.sub(0, ex * 0.03, 0, { parte: 'movimento' }, (M) => {
          M.caixa(0.17, 0.004, 0.11, -0.012, 0.012, -0.004, ferroB);   /* placa (bedplate) */
          /* mancais do cilindro (pontes nas duas pontas) e do tambor */
          [TCX.xCil0 - 0.009, TCX.xCil1 + 0.012].forEach((x) => { M.caixa(0.003, TCX.yc - 0.012, 0.012, x, 0.014 + (TCX.yc - 0.014) / 2, TCX.zc, latV); M.cil(0.003, 0.003, 0.0035, x, TCX.yc, TCX.zc, lat, { rz: PI / 2, seg: 10 }); });
          M.caixa(0.003, TCX.B.y - 0.012, 0.01, -0.093 + ex * -0.03, 0.014 + (TCX.B.y - 0.014) / 2, TCX.B.z, latV);
          /* TAMBOR da mola: tambor com a roda de 60 (gira 1/6 por música) e, por dentro, a fita de aço enrolada (vista na face) */
          M.sub(-0.083 - ex * 0.03, TCX.B.y, TCX.B.z, { parte: 'mola' }, (S2) => {
            S2.cilDeitado(0.016, 0.013, 'x', 0, 0, 0, lat, { seg: 28 });
            const pts = []; for (let i = 0; i <= 140; i++) { const a = i / 140 * 7 * TAU, r = 0.003 + 0.011 * i / 140; pts.push([0.0068, Math.cos(a) * r, Math.sin(a) * r]); } S2.tubo(pts, 0.00045, aco, { curvo: true });
            S2.add(geoEngrX(T, 60, M_CX, 0.0016), latV, 0.009, 0, 0);
          });
          /* catraca + lingueta (presa na placa): o eixo de dentro gira ao dar corda; o tambor não volta */
          M.sub(-0.0905 - ex * 0.03, TCX.B.y, TCX.B.z, { parte: 'catraca' }, (S2) => { const n = 20, r = 0.008; for (let k = 0; k < n; k++) { const a = k / n * TAU; S2.caixa(0.0015, 0.0022, 0.0016, 0, Math.cos(a) * r, Math.sin(a) * r, acoV, { rx: a + 0.5, semArred: true }); } S2.cilDeitado(r - 0.0008, 0.0015, 'x', 0, 0, 0, acoV, { seg: 20 }); S2.cilDeitado(0.0016, 0.012, 'x', 0.004, 0, 0, aco); });
          M.caixa(0.0015, 0.0012, 0.009, -0.0905 - ex * 0.03, TCX.B.y + 0.0085, TCX.B.z + 0.004, acoV, { rx: -0.4 });
          if (S.corda === 'chave') {
            /* chave embaixo: o eixo do tambor vem até x = −0,05 e leva uma coroa de 16; o pinhão de 8 da chave engrena nela por baixo */
            M.cilDeitado(0.0013, 0.038, 'x', -0.069 - ex * 0.015, TCX.B.y, TCX.B.z, aco);
            M.sub(-0.05, TCX.B.y, TCX.B.z, { parte: 'coroa_chave' }, (S2) => coroaX(S2, T, 16, TCX.Rk, 0.0012, latV, 1));
            M.caixa(0.008, 0.003, 0.008, -0.05 + 0.0015 + TCX.rk + 0.0004, 0.0155, TCX.B.z, latV);   /* mancal de baixo do eixo da chave */
          } else {
            /* manivela na lateral: o eixo do tambor atravessa a parede esquerda */
            M.cilDeitado(0.0016, 0.022, 'x', -0.1, TCX.B.y, TCX.B.z, aco);
          }
          /* CILINDRO de latão com os PINOS (um por nota, na posição da partitura), o pinhão de 10 (tambor) e a roda de 40 (regulador) */
          const Lc = 0.07, rc = 0.011, Pt = PART_ELISE, nD = Pt.dentes.length, xs = (i) => TCX.xCil0 + 0.004 + (Lc - 0.008) * (i + 0.5) / nD, xm = (TCX.xCil0 + TCX.xCil1) / 2;
          M.sub(xm, TCX.yc + ex * 0.025, TCX.zc, { parte: 'cilindro' }, (S2) => {
            S2.cilDeitado(rc, Lc, 'x', 0, 0, 0, lat, { seg: 32 }); S2.cilDeitado(0.0015, 0.135, 'x', 0.0245, 0, 0, aco);
            Pt.notas.forEach((n) => { const th = PI / 2 + n.ini * TAU; S2.cil(0.0006, 0.0006, 0.0026, xs(n.dente) - xm, Math.cos(th) * (rc + 0.0011), Math.sin(th) * (rc + 0.0011), aco, { rx: th, seg: 6 }); });
            S2.add(geoEngrX(T, 10, M_CX, 0.003), acoV, TCX.xCil0 - 0.004 - xm, 0, 0);
            S2.add(geoEngrX(T, 40, M_CX, 0.0014), latV, TCX.xCil1 + 0.003 - xm, 0, 0);
            if (S.bailarina) S2.sub(0.048 - xm, 0, 0, {}, (S3) => coroaX(S3, T, 24, TCX.Rc, 0.0012, latV, 1));
          });
          /* PENTE de aço: dentes de comprimentos diferentes (graves mais longos, com chumbo por baixo), base aparafusada na placa */
          const zT = TCX.zc + rc + 0.0016 + ex * 0.035, Lmax = 0.042;
          Pt.dentes.forEach((d, i) => {
            const L = cl(Lmax * Math.sqrt(Pt.dentes[0].f / d.f), 0.016, Lmax), x = xs(i);
            M.sub(x, TCX.yc, zT, { parte: 'dente' + i }, (S2) => { S2.caixa((Lc - 0.008) / nD * 0.82, 0.0011, L, 0, 0, L / 2, aco); if (i < 3) { S2.caixa((Lc - 0.008) / nD * 0.7, 0.003, 0.008, 0, -0.002, L * 0.75, chumbo); S2.caixa((Lc - 0.008) / nD * 0.25, 0.0003, 0.007, 0, -0.0009, 0.0035, aco); } });   /* [328ª] amortecedor (pena de aço) sob o dente grave */
            M.caixa((Lc - 0.008) / nD, 0.004, Lmax + 0.008 - L, x, TCX.yc + 0.0005, zT + L + (Lmax + 0.008 - L) / 2, aco);
          });
          M.caixa(0.012, 0.03, 0.012, TCX.xCil0 + 0.004, 0.03, zT + Lmax + 0.002, latV); M.caixa(0.012, 0.03, 0.012, TCX.xCil1 - 0.004, 0.03, zT + Lmax + 0.002, latV);
          [TCX.xCil0 + 0.004, TCX.xCil1 - 0.004].forEach((x) => M.cil(0.0018, 0.0018, 0.002, x, 0.0455, zT + Lmax + 0.002, aco, { seg: 8 }));   /* parafusos do pente */
          /* eixo intermediário (pinhão 8 na roda 40 + roda 30) e o SEM-FIM vertical com as palhetas do regulador */
          M.sub(0.006 + ex * 0.02, TCX.I.y, TCX.I.z, { parte: 'intermediaria' }, (S2) => { S2.cilDeitado(0.0009, 0.016, 'x', 0.001, 0, 0, aco); S2.add(geoEngrX(T, 8, M_CX, 0.0026), acoV, -0.003, 0, 0); S2.add(geoEngrX(T, 30, M_CX, 0.0012), latV, 0.003, 0, 0); });
          const zW = TCX.I.z - M_CX * 30 / 2 - 0.0022;
          M.sub(0.009 + ex * 0.02, 0.018, zW, { parte: 'governador' }, (S2) => { S2.cil(0.0009, 0.0009, 0.05, 0, 0.025, 0, aco); const pts = []; for (let i = 0; i <= 90; i++) { const a = i / 90 * 6 * TAU; pts.push([Math.cos(a) * 0.0019, 0.014 + i / 90 * 0.012, -Math.sin(a) * 0.0019]); } S2.tubo(pts, 0.00055, acoV, { curvo: true }); S2.caixa(0.026, 0.012, 0.0008, 0, 0.045, 0, latV); S2.caixa(0.003, 0.012, 0.003, 0, 0.045, 0, latV); });
          M.caixa(0.008, 0.0025, 0.008, 0.009 + ex * 0.02, 0.0505, zW, latV); M.caixa(0.0025, 0.036, 0.004, 0.0135 + ex * 0.02, 0.033, zW, latV);   /* ponte do sem-fim */
          /* [328ª] "Sobre o objeto caixinha de música, detalhe mais os seus mecanismos." —
             • pedra (rubi) no mancal de cima do sem-fim e o contra-pivô embaixo (o eixo do regulador é o que gira mais depressa);
             • ALAVANCA DE PARADA: um arame de aço num pino da placa; com a tampa fechada a vareta empurra a alavanca e a ponta entra no
               giro das palhetas (a música para); abrindo a tampa, a mola a afasta e o regulador gira livre — o mesmo freio das caixinhas reais;
             • parafusos da placa; amortecedores (penas de aço) sob os dentes graves. */
          M.cil(0.0014, 0.0014, 0.003, 0.009 + ex * 0.02, 0.0505, zW, K.plastico(0xb91c1c, 0.15), { seg: 10 }); M.cil(0.0016, 0.0016, 0.0022, 0.009 + ex * 0.02, 0.0158, zW, latV, { seg: 10 });
          M.cil(0.0012, 0.0012, 0.049, 0.031 + ex * 0.02, 0.0385, zW, latV, { seg: 8 });   /* pino da alavanca */
          M.sub(0.031 + ex * 0.02, 0.063, zW, { parte: 'parada' }, (S2) => {
            S2.cil(0.0018, 0.0018, 0.003, 0, 0, 0, latV, { seg: 10 }); S2.caixa(0.012, 0.0009, 0.0009, -0.006, 0, 0, aco); S2.caixa(0.0016, 0.004, 0.0016, -0.0118, 0, 0, acoV);   /* braço e a ponta (freio) */
            S2.caixa(0.007, 0.0008, 0.0008, 0.0035, 0, 0, aco); S2.cil(0.0006, 0.0006, 0.022, 0.0068, 0.011, 0, aco, { seg: 6 });   /* contra-braço e a vareta que a tampa empurra */
            S2.tubo([[0.0018, -0.0012, 0], [0.003, -0.004, 0.002], [0.0005, -0.006, 0.003]], 0.0003, aco, { curvo: true });   /* mola de retorno */
          });
          [[-0.088, -0.05], [0.064, -0.05], [-0.088, 0.042], [0.064, 0.042]].forEach(([x, z]) => { M.cil(0.0022, 0.0022, 0.0012, x, 0.0146, z, aco, { seg: 10 }); M.caixa(0.0032, 0.0004, 0.0006, x, 0.0153, z, preto); });   /* parafusos da placa */
          /* BAILARINA: pinhão vertical de 8 na coroa de 24 e o eixo que sobe até o palco */
          if (S.bailarina) {
            const yP = TCX.yc + TCX.Rc + 0.0005;
            M.sub(XEIXO_V, yP, TCX.zc, { parte: 'pinhao_v' }, (S2) => { S2.add(geoEngrY(T, 8, M_CX, 0.0016), acoV, 0, 0, 0); S2.cil(0.0012, 0.0012, (hC - 0.004) - yP - (S.met === 'magnetico' ? 0.012 : -0.004), 0, ((hC - 0.004) - yP - (S.met === 'magnetico' ? 0.012 : -0.004)) / 2, 0, aco, { seg: 8 });
              if (S.met === 'magnetico') { const yA = (hC - 0.004) - yP - 0.012; S2.caixa(0.019, 0.0018, 0.005, 0.0085, yA, 0, latV); S2.cil(0.0042, 0.0042, 0.0045, 0.016, yA + 0.0028, 0, K.plastico(0x1f2937, 0.35), { seg: 16 }); S2.caixa(0.0045, 0.0012, 0.0084, 0.016, yA + 0.0052, 0, K.plastico(0xb91c1c, 0.4)); } });
            M.caixa(0.008, 0.0025, 0.008, XEIXO_V, yP + 0.012, TCX.zc, latV); M.caixa(0.003, 0.012, 0.004, XEIXO_V + 0.0045, yP + 0.006, TCX.zc, latV);   /* ponte do eixo vertical */
          }
        });
        /* CHAVE embaixo (eixo vertical com o pinhão de 8) ou MANIVELA na lateral esquerda */
        if (S.corda === 'chave') Q.sub(-0.05 + 0.0015 + TCX.rk + 0.0004, ex * 0.03, TCX.B.z, { parte: 'chave' }, (S2) => { S2.add(geoEngrY(T, 8, M_CX, 0.0016), acoV, 0, TCX.B.y - TCX.Rk - 0.0005, 0); S2.cil(0.0012, 0.0012, TCX.B.y - TCX.Rk + 0.004, 0, (TCX.B.y - TCX.Rk) / 2 - 0.004, 0, aco, { seg: 8 }); S2.cil(0.0022, 0.0022, 0.006, 0, -0.006, 0, aco, { seg: 10 }); S2.caixa(0.024, 0.009, 0.0025, 0, -0.0135, 0, aco, { r: 0.002 }); });
        else Q.sub(-CX.W / 2 - 0.004, TCX.B.y + ex * 0.03, TCX.B.z, { parte: 'chave' }, (S2) => { S2.cilDeitado(0.0035, 0.004, 'x', 0, 0, 0, lat, { seg: 16 }); S2.caixa(0.003, 0.03, 0.007, -0.002, -0.014, 0, lat, { r: 0.0015 }); S2.cilDeitado(0.0035, 0.014, 'x', -0.009, -0.027, 0, luxo ? K.madeira(0x2a1408) : K.madeira(0xb91c1c), { seg: 12 }); });
        /* BAILARINA (no eixo físico: presa no eixo; no magnético: arrastada pelo ímã, orbita e gira) */
        if (S.bailarina) Q.sub(XEIXO_V, hC + 0.0025, TCX.zc, { parte: 'bailarina' }, (S2) => {
          S2.cil(0.004, 0.004, 0.002, 0, 0.001, 0, S.met === 'magnetico' ? K.plastico(0x1f2937, 0.4) : aco);
          S2.cil(0.0012, 0.0014, 0.02, 0.0012, 0.012, 0, pele); S2.cil(0.0012, 0.0014, 0.02, -0.0012, 0.012, 0, pele, { rz: 0.15 });
          S2.cil(0.012, 0.005, 0.004, 0, 0.024, 0, rosa, { seg: 20 }); S2.cil(0.003, 0.0035, 0.012, 0, 0.032, 0, rosa); S2.esfera(0.0035, 0, 0.042, 0, pele); S2.esfera(0.0022, 0, 0.0455, -0.001, K.plastico(0x3b2414, 0.6));
          S2.tubo([[-0.003, 0.036, 0], [-0.006, 0.043, 0], [-0.002, 0.05, 0]], 0.0008, pele, { curvo: true }); S2.tubo([[0.003, 0.036, 0], [0.006, 0.043, 0], [0.002, 0.05, 0]], 0.0008, pele, { curvo: true });
          if (S.met === 'eixo') S2.cil(0.0012, 0.0012, 0.008, 0, -0.002, 0, aco, { seg: 8 });
        });
        /* TAMPA (dobradiça atrás): retangular, de baú (abaulada) ou chanfrada; marchetaria no luxo; espelho por dentro (opcional); aldraba da fechadura */
        [-1, 1].forEach((k) => Q.caixa(0.018, 0.014, 0.0016, k * CX.W * 0.3, hC + 0.002, -CX.D / 2 - 0.0008, lat, { semArred: true }));   /* [378ª] dobradiças (a tampa aberta ficava solta atrás da caixa) */
        Q.sub(0, hC + 0.006 + ex * 0.08, -CX.D / 2, { parte: 'tampa' }, (S2) => {
          [-1, 1].forEach((k) => S2.cilDeitado(0.0022, 0.016, 'x', k * CX.W * 0.3, 0.0005, -0.001, lat, { seg: 8 }));
          const tw = CX.W + 0.004, td = CX.D + 0.004, mTopo = luxo ? (S.brilho ? brilhoDe(T, texMarchetaria(K)) : texMarchetaria(K)) : mad;
          if (S.formato === 'bau') { const g = new T.CylinderGeometry(td / 2, td / 2, tw, 32, 1, false, 0, PI); g.rotateZ(PI / 2); S2.add(g, mad, 0, 0.008, CX.D / 2, { sy: 0.42 }); S2.caixa(tw, 0.008, td, 0, 0.004, CX.D / 2, mad, S.bordas ? { r: 0.003 } : {}); if (luxo) S2.caixa(tw * 0.5, 0.0012, td * 0.3, 0, 0.008 + td * 0.21 - 0.0004, CX.D / 2, mTopo); }
          else if (S.formato === 'chanfrada') { const g = new T.CylinderGeometry(Math.SQRT1_2 * 0.62, Math.SQRT1_2, 1, 4, 1); g.rotateY(PI / 4); g.translate(0, 0.5, 0); S2.add(g, mad, 0, 0.008, CX.D / 2, { sx: tw, sy: 0.016, sz: td }); S2.caixa(tw, 0.008, td, 0, 0.004, CX.D / 2, mad, S.bordas ? { r: 0.003 } : {}); S2.caixa(tw * 0.62, 0.0012, td * 0.62, 0, 0.0246, CX.D / 2, mTopo); }
          else { S2.caixa(tw, 0.008, td, 0, 0.004, CX.D / 2, mad, S.bordas ? { r: 0.0035 } : {}); if (luxo) S2.caixa(tw - 0.012, 0.0012, td - 0.012, 0, 0.0084, CX.D / 2, mTopo); }
          if (S.espelho) S2.caixa(CX.W - 0.03, 0.001, CX.D - 0.03, 0, -0.0005, CX.D / 2, esp, { parte: 'espelhoTampa' });
          if (S.fechadura) { S2.caixa(0.012, 0.022, 0.0018, 0, -0.008, CX.D + 0.0028, lat, { r: 0.0015 }); S2.caixa(0.005, 0.006, 0.0022, 0, -0.016, CX.D + 0.0032, preto); }
          if (luxo) [-1, 1].forEach((s) => S2.caixa(0.016, 0.0015, 0.012, s * 0.06, 0.002, 0.004, lat));   /* dobradiças de latão */
        });
      });
      });
    });
  }
  function prepCaixinha(g, c) {
    const rt = novoRT(g, c, 'caixinha'), o = c.obj || {}, S = cfgCx(o);
    rt.corda = cl(+o.cordaCaixinha || 0, 0, 1); rt.aberta = o.tampaCaixinha !== 'fechada'; rt.ang = rt.aberta ? 1.75 : 0; rt.fase = 0; rt.vib = {}; rt.w = 0; rt.agAte = 0;
    rt.met = S.met; rt.S = S;
    if (rt.P.tampa) rt.P.tampa.rotation.x = -rt.ang;
    if (rt.P.vidro) { const m = rt.P.vidro.material.clone(); m.transparent = true; m.opacity = 0.18; m.depthWrite = false; rt.P.vidro.material = proprio(rt, m); }
    TICK.caixinha(rt, 0);
  }
  function darCordaCaixinha(rt) { if (!rt) return; const w0 = rt.w || 0; rt.corda = 1; let ultimo = 0; tween(rt, 0, 1, 1.2, 'quadInOut', (v) => { rt.w = w0 + v * TAU * 1.5; if (Math.floor(v * 12) !== ultimo) { ultimo = Math.floor(v * 12); clique(volDe(rt)); } }); if (!rt.aberta) abrirTampa(rt, true); gravar(rt.obj, { cordaCaixinha: 1 }); }
  function abrirTampa(rt, abrir) { rt.aberta = abrir; const de = rt.ang; tween(rt, de, abrir ? 1.75 : 0, 0.8, abrir ? 'backOut' : 'quadInOut', (v) => { rt.ang = v; if (rt.P.tampa) rt.P.tampa.rotation.x = -v; }); gravar(rt.obj, { tampaCaixinha: abrir ? 'aberta' : 'fechada' }); }
  const TICK = {};
  TICK.caixinha = (rt, dt) => {
    const P = rt.P, Pt = PART_ELISE, toca = rt.aberta && rt.ang > 0.9 && rt.corda > 0, S = rt.S || {};
    /* [327ª] "Ao aproximar com a gravidade desligada [...] fica lento (inclusive a música)" — o quadro pode demorar (câmera colada no objeto);
       o tempo do quadro era limitado a 0,1 s e a música andava devagar. A música agora anda pelo tempo REAL (rt.dtMus) e as notas são
       AGENDADAS no relógio do áudio com 0,15 s de antecedência: o ritmo fica certo mesmo com poucos quadros por segundo. */
    const dm = rt.dtMus != null ? rt.dtMus : dt;
    /* o regulador segura a velocidade quase constante; no fim da corda a mola perde força e a música arrasta */
    const vel = toca ? (1 / 9.5) * cl(rt.corda / 0.08, 0.25, 1) : 0, ant = rt.fase;
    rt.fase += dm * vel; if (toca) rt.corda = Math.max(0, rt.corda - dm / 70);
    if (toca && dm > 0) {
      const v = volDe(rt), lim = rt.fase + vel * 0.15, de = Math.max(rt.agAte || 0, ant), a0 = ant % 1, b0 = rt.fase % 1;
      for (let k = Math.floor(de); k <= Math.floor(lim); k++) Pt.notas.forEach((n) => { const tn = k + n.ini; if (tn > de && tn <= lim) beliscar(n.f, v * 0.6, 1.6, Math.max(0, (tn - rt.fase) / vel)); });
      rt.agAte = lim;
      Pt.notas.forEach((n) => { const passou = a0 <= b0 ? n.ini > a0 && n.ini <= b0 : n.ini > a0 || n.ini <= b0; if (!passou) return; rt.vib[n.dente] = 0; if (rt.aoNota) rt.aoNota(n); });
    } else rt.agAte = rt.fase;
    /* o trem: tudo a partir do ângulo do cilindro (razões de dentes e fase de encaixe) */
    const tc = -(rt.fase % 6) * TAU;   /* 6 voltas do cilindro = 1 do tambor: o resto não cria salto */
    if (P.cilindro) P.cilindro.rotation.x = tc;
    if (P.mola) P.mola.rotation.x = faseCx(tc, 10, 60, TCX.fB);
    if (P.intermediaria) P.intermediaria.rotation.x = faseCx(tc, 40, 8, TCX.fI);
    if (P.governador) P.governador.rotation.y = -faseCx(tc, 40, 8, TCX.fI) * 30;
    const tp = 3 * tc + 7 * PI / 8;   /* pinhão vertical de 8 na coroa de 24 */
    if (P.pinhao_v) P.pinhao_v.rotation.y = tp;
    /* [328ª] alavanca de parada: tampa fechada → a ponta entra no giro das palhetas (freio); aberta → afastada */
    if (P.parada) P.parada.rotation.y = 0.9 * cl((rt.ang - 0.3) / 0.6, 0, 1);
    /* corda: o eixo de dentro do tambor (catraca, coroa da chave ou manivela) gira só ao dar corda */
    const w = rt.w || 0;
    if (P.catraca) P.catraca.rotation.x = w; if (P.coroa_chave) P.coroa_chave.rotation.x = w;
    if (P.chave) { if (S.corda === 'manivela') P.chave.rotation.x = w; else P.chave.rotation.y = -2 * w + 7 * PI / 8; }
    Object.keys(rt.vib).forEach((k) => { rt.vib[k] += dt; const d = P['dente' + k], tt = rt.vib[k]; if (d) d.rotation.x = 0.06 * Math.exp(-tt * 9) * Math.sin(tt * 90); if (tt > 0.8) { if (d) d.rotation.x = 0; delete rt.vib[k]; } });
    const B = P.bailarina; if (B) {
      B.visible = rt.ang > 0.5;
      if (!rt.b0) rt.b0 = B.position.clone();
      if (rt.met === 'magnetico') { const r = 0.016; B.position.x = rt.b0.x + Math.cos(tp) * r; B.position.z = rt.b0.z - Math.sin(tp) * r; B.rotation.y = tp * 3; }   /* arrastada pelo ímã na ponta do braço: orbita junto e gira no próprio eixo */
      else B.rotation.y = tp;
    }
  };

  /* ═════════════════════════════ 5. CAIXA SURPRESA (jack-in-the-box) ═════════════════════════════ */
  const JX = { W: 0.17, H: 0.36, D: 0.16, L: 0.15 };
  function texListras(K, chave, cores, n, diag) { return K.textura(chave, (g, w, h) => { const k = w / n; for (let i = 0; i < n * 2 + 2; i++) { g.fillStyle = cores[i % cores.length]; g.save(); if (diag) { g.translate(w / 2, h / 2); g.rotate(PI / 4); g.translate(-w, -h); } g.fillRect(i * k, 0, k, diag ? h * 3 : h); g.restore(); } }); }
  function texXadrez(K, chave, c1, c2, n) { return K.textura(chave, (g, w, h) => { const k = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.fillStyle = (i + j) % 2 ? c1 : c2; g.fillRect(i * k, j * k, k, k); } }); }
  function texBolinhas(K, chave, fundo, cor, n) { return K.textura(chave, (g, w, h) => { g.fillStyle = fundo; g.fillRect(0, 0, w, h); g.fillStyle = cor; const k = w / n; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { g.beginPath(); g.arc(i * k + k / 2 + (j % 2) * k / 2, j * k + k / 2, k * 0.22, 0, TAU); g.fill(); } }); }
  function caixaSurpresa(P, c) {
    const { K, T } = c, L = JX.L, e = 0.008, aco = K.metal(0xc0c6ce, 0.25), lat = K.metal(0xb8933f, 0.32);
    const lado = texBolinhas(K, 'jackLado326', '#1e40af', '#facc15', 5), tampa = texListras(K, 'jackTampa326', ['#dc2626', '#fde68a'], 6, true), mad = K.madeira(0x9a6a3c);
    CC.escalado(P, c, JX.W, JX.H, JX.D, (Q) => {
      Q.caixa(L, e, L, 0, e / 2, 0, mad);
      Q.caixa(L, L - e, e, 0, e + (L - e) / 2, L / 2 - e / 2, lado); Q.caixa(L, L - e, e, 0, e + (L - e) / 2, -L / 2 + e / 2, lado);
      Q.caixa(e, L - e, L - 2 * e, -L / 2 + e / 2, e + (L - e) / 2, 0, lado); Q.caixa(e, L - e, L - 2 * e, L / 2 - e / 2, e + (L - e) / 2, 0, lado);
      /* [327ª] "Detalhe mais o mecanismo de produção da música" — MANIVELA (lado direito) → eixo com PINHÃO de 12 → RODA de 36 no eixo do
         minicilindro (3 voltas da manivela por volta do cilindro; módulo 0,6 mm, dentes que engrenam de verdade, fase calculada). Não há mola
         nem regulador na música: o andamento é o da mão. As pontes de latão seguram os dois eixos; o pente é aparafusado num bloco. */
      const zK = 0.042 - M_CX * (36 + 12) / 2;
      Q.sub(L / 2, 0.06, zK, { parte: 'manivela' }, (S) => { S.cilDeitado(0.0025, 0.03, 'x', 0.012, 0, 0, aco); S.caixa(0.004, 0.035, 0.008, 0.026, 0.016, 0, aco); S.cilDeitado(0.004, 0.018, 'x', 0.036, 0.03, 0, K.madeira(0xb91c1c)); });
      Q.sub(0.036, 0.06, zK, { parte: 'engrenagem' }, (S) => { S.cilDeitado(0.0014, 0.08, 'x', 0.0, 0, 0, aco); S.add(geoEngrX(T, 12, M_CX, 0.004), K.pintado(0xaab2bd), 0, 0, 0); });
      [-0.034, 0.042].forEach((x) => { Q.caixa(0.003, 0.06 - e, 0.034, x, e + (0.06 - e) / 2, (zK + 0.042) / 2, K.pintado(0xc9a24d)); [zK, 0.042].forEach((z) => Q.cil(0.0024, 0.0024, 0.0035, x, 0.06, z, lat, { rz: PI / 2, seg: 10 })); });   /* pontes (mancais) */
      /* minicilindro musical (pinos do "Pop Goes the Weasel") com o RESSALTO EXCÊNTRICO na ponta */
      const Pt = PART_POP, nD = Pt.dentes.length, rc = 0.006, Lc = 0.05, xs = (i) => -Lc / 2 + 0.003 + (Lc - 0.006) * (i + 0.5) / nD;
      Q.sub(0.005, 0.06, 0.042, { parte: 'cilindro' }, (S) => {
        S.cilDeitado(rc, Lc, 'x', 0, 0, 0, lat, { seg: 24 }); S.cilDeitado(0.0012, Lc + 0.04, 'x', 0.006, 0, 0, aco); S.add(geoEngrX(T, 36, M_CX, 0.0018), K.pintado(0xc9a24d), 0.031, 0, 0);
        Pt.notas.forEach((n) => { const th = PI / 2 + n.ini * TAU; S.cil(0.0005, 0.0005, 0.002, xs(n.dente), Math.cos(th) * (rc + 0.0009), Math.sin(th) * (rc + 0.0009), aco, { rx: th, seg: 6 }); });
        /* ressalto (came): disco excêntrico na ponta esquerda, com o bico apontando para a nota do "pop" */
        const thPop = PI / 2 + Pt.notas[Pt.notas.length - 1].ini * TAU; S.cilDeitado(0.008, 0.004, 'x', -Lc / 2 - 0.004, Math.cos(thPop) * 0.003, Math.sin(thPop) * 0.003, K.metal(0x8b5e34, 0.4), { seg: 20 });
        S.caixa(0.004, 0.006, 0.006, -Lc / 2 - 0.004, Math.cos(thPop + PI / 2 - PI / 2) * 0.0105, Math.sin(thPop) * 0.0105, K.metal(0x8b5e34, 0.4), { rx: thPop - PI / 2 });
      });
      const zT = 0.042 + rc + 0.0014;
      /* [327ª] pente encurtado para caber antes da parede da frente (antes a base entrava na parede), num bloco com dois parafusos */
      Pt.dentes.forEach((d, i) => { const Lt = cl(0.016 * Math.sqrt(Pt.dentes[0].f / d.f), 0.008, 0.016); Q.sub(0.005 + xs(i), 0.06, zT, { parte: 'dente' + i }, (S) => S.caixa((Lc - 0.006) / nD * 0.8, 0.0009, Lt, 0, 0, Lt / 2, aco)); Q.caixa((Lc - 0.006) / nD, 0.003, 0.0175 - Lt, 0.005 + xs(i), 0.0603, zT + Lt + (0.0175 - Lt) / 2, aco); });
      Q.caixa(Lc, 0.02, 0.008, 0.005, 0.0603 - 0.0115, zT + 0.0135, K.pintado(0xc9a24d)); [-Lc / 2 + 0.006, Lc / 2 - 0.006].forEach((x) => Q.cil(0.0016, 0.0016, 0.002, 0.005 + x, 0.0625, zT + 0.0145, aco, { seg: 8 }));
      /* TRAVA: alavanca que segura a tampa pela frente (o ressalto a empurra) */
      Q.sub(-0.024, 0.06, 0.046, { parte: 'trava' }, (S) => { S.cilDeitado(0.0015, 0.008, 'x', 0, 0, 0, aco); S.caixa(0.004, 0.09, 0.004, 0, 0.045, 0.012, aco, { rx: -0.14 }); S.caixa(0.008, 0.006, 0.012, 0, 0.088, 0.024, aco); });
      /* o BONECO (o corpo de pano com ossos é montado no "depois") */
      Q.sub(0, e, 0, { parte: 'jack' }, () => {});
      /* TAMPA (dobradiça atrás), com o trinco na frente */
      Q.sub(0, L, -L / 2, { parte: 'tampa' }, (S) => { S.caixa(L + 0.004, 0.008, L + 0.004, 0, 0.004, L / 2, tampa); S.caixa(0.012, 0.012, 0.004, -0.024, -0.004, L - 0.002, aco); });
    });
  }
  /** corpo de pano: SkinnedMesh (cilindro com 7 ossos) + mola helicoidal + cabeça/chapéu/mãos presos aos ossos */
  function montarJack(rt) {
    const T = rt.T, K = rt.K, J = rt.P.jack; if (!J) return;
    const Lb = 0.2, nb = 7, seg = Lb / (nb - 1), geo = proprio(rt, new T.CylinderGeometry(0.024, 0.032, Lb, 18, 24, true)); geo.translate(0, Lb / 2, 0);
    const pos = geo.attributes.position, si = [], sw = [];
    for (let i = 0; i < pos.count; i++) { const f = cl(pos.getY(i) / seg, 0, nb - 1 - 1e-6), a = Math.floor(f), w = f - a; si.push(a, Math.min(nb - 1, a + 1), 0, 0); sw.push(1 - w, w, 0, 0); }
    geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(si, 4)); geo.setAttribute('skinWeight', new T.Float32BufferAttribute(sw, 4));
    const ossos = []; for (let i = 0; i < nb; i++) { const b = new T.Bone(); b.position.y = i ? seg : 0; if (i) ossos[i - 1].add(b); ossos.push(b); }
    const tex = texListras(K, 'jackPano326', ['#16a34a', '#f8fafc', '#dc2626', '#f8fafc'], 8, false).map;
    const mat = proprio(rt, new T.MeshStandardMaterial({ map: tex, roughness: 0.9, metalness: 0, side: T.DoubleSide }));
    const corpo = new T.SkinnedMesh(geo, mat); corpo.add(ossos[0]); corpo.bind(new T.Skeleton(ossos)); corpo.frustumCulled = false; corpo.userData.parte = 'pano'; corpo.userData._instancerEligible = false; corpo.castShadow = true;
    J.add(corpo);
    /* mola helicoidal por dentro */
    const pts = []; for (let i = 0; i <= 220; i++) { const a = i / 220 * 11 * TAU; pts.push(new T.Vector3(Math.cos(a) * 0.019, i / 220 * Lb * 0.9, Math.sin(a) * 0.019)); }
    const mola = new T.Mesh(proprio(rt, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 400, 0.0016, 6, false)), K.metal(0xc0c6ce, 0.25)); mola.userData.parte = 'mola'; J.add(mola);
    /* cabeça (palhaço) no osso do topo */
    const topo = ossos[nb - 1], cab = new T.Group(); cab.userData.parte = 'cabeca'; topo.add(cab);
    const pl = K.plastico(0xf8ead8, 0.5), add = (gg, m, x, y, z) => { const me = new T.Mesh(proprio(rt, gg), m); me.position.set(x, y, z); cab.add(me); return me; };
    add(new T.SphereGeometry(0.032, 24, 16), pl, 0, 0.034, 0);
    add(new T.SphereGeometry(0.0085, 16, 12), K.brilho(0xd11a1a), 0, 0.034, 0.031).userData.parte = 'nariz';
    [-1, 1].forEach((s) => { add(new T.SphereGeometry(0.0055, 12, 8), K.plastico(0xffffff, 0.4), s * 0.012, 0.045, 0.026); add(new T.SphereGeometry(0.0028, 10, 8), K.plastico(0x111111, 0.3), s * 0.012, 0.045, 0.031); add(new T.SphereGeometry(0.012, 12, 8), K.plastico(0xf97316, 0.8), s * 0.03, 0.05, -0.006); });
    add(new T.TorusGeometry(0.012, 0.0028, 8, 20, PI), K.plastico(0xb91c1c, 0.4), 0, 0.022, 0.026).rotation.z = PI;
    add(new T.ConeGeometry(0.022, 0.05, 20), K.plastico(0x7c3aed, 0.5), 0, 0.085, -0.004); add(new T.SphereGeometry(0.007, 10, 8), K.plastico(0xfacc15, 0.5), 0, 0.111, -0.004);
    add(new T.TorusGeometry(0.03, 0.006, 8, 24), K.plastico(0xf8fafc, 0.7), 0, 0.002, 0).rotation.x = PI / 2;
    /* mãos no 4º osso */
    [-1, 1].forEach((s) => { const m = new T.Mesh(proprio(rt, new T.SphereGeometry(0.009, 12, 8)), K.plastico(0xf8fafc, 0.6)); m.position.set(s * 0.036, 0.004, 0.006); ossos[4].add(m); });
    rt.ossos = ossos; rt.seg = seg; rt.mola = mola; rt.Lb = Lb;
  }
  function prepJack(g, c) {
    const rt = novoRT(g, c, 'jack'), o = c.obj || {};
    montarJack(rt);
    rt.estado = o.jackEstado === 'aberta' ? 'aberta' : 'fechada'; rt.fase = 0; rt.ext = rt.estado === 'aberta' ? 1 : 0.32; rt.ang = rt.estado === 'aberta' ? 2.05 : 0; rt.trava = 0; rt.vib = {};
    TICK.jack(rt, 0);
  }
  function girarManivela(rt) { if (!rt || rt.estado !== 'fechada') return; rt.estado = 'tocando'; rt.fase = 0; rt.estadoT = 0; }
  function empurrarJack(rt) {
    if (!rt || rt.estado !== 'aberta') return; rt.estado = 'voltando';
    tween(rt, rt.ext, 0.32, 0.7, 'quadInOut', (v) => { rt.ext = v; }, () => tween(rt, rt.ang, 0, 0.45, 'quadInOut', (v) => { rt.ang = v; }, () => { rt.estado = 'fechada'; rt.trava = 0; gravar(rt.obj, { jackEstado: 'fechada' }); clique(volDe(rt)); }));
  }
  function pop(rt) {
    rt.estado = 'aberta'; boing(volDe(rt));
    tween(rt, rt.ang, 2.05, 0.28, 'backOut', (v) => { rt.ang = v; });
    tween(rt, 0.32, 1, 1.5, 'elasticOut', (v) => { rt.ext = v; });
    gravar(rt.obj, { jackEstado: 'aberta' }); if (rt.aoPop) rt.aoPop();
  }
  TICK.jack = (rt, dt) => {
    const P = rt.P, Pt = PART_POP;
    const dm = rt.dtMus != null ? rt.dtMus : dt;   /* [327ª] tempo real: a música não fica lenta com poucos quadros por segundo */
    if (rt.estado === 'tocando' && dm > 0) {
      const ant = rt.fase; rt.fase = Math.min(1, rt.fase + dm / (rt.durVolta || 11)); const v = volDe(rt);
      if (Math.floor(rt.fase * 60) !== Math.floor(ant * 60)) clique(v * 0.5);
      Pt.notas.forEach((n) => { if (n.ini > ant && n.ini <= rt.fase || (ant === 0 && n.ini === 0)) { beliscar(n.f, v * 0.55, 1.1); rt.vib[n.dente] = 0; if (rt.aoNota) rt.aoNota(n); if (n.marca === 'pop') { rt.trava = 1; pop(rt); } } });
      /* o ressalto chega na alavanca nos últimos instantes antes do "pop" */
      const ultimo = Pt.notas[Pt.notas.length - 1].ini; rt.trava = Math.max(rt.trava, cl((rt.fase - (ultimo - 0.06)) / 0.06, 0, 1));
    }
    if (P.cilindro) P.cilindro.rotation.x = -rt.fase * TAU;
    { const tk = faseCx(-rt.fase * TAU, 36, 12, 0); if (P.engrenagem) P.engrenagem.rotation.x = tk; if (P.manivela) P.manivela.rotation.x = tk; }   /* [327ª] manivela e pinhão: 3 voltas por volta do cilindro (engrenados) */
    if (P.trava) P.trava.rotation.x = -rt.trava * 0.35;
    if (P.tampa) P.tampa.rotation.x = -rt.ang;
    Object.keys(rt.vib).forEach((k) => { rt.vib[k] += dt; const d = P['dente' + k], tt = rt.vib[k]; if (d) d.rotation.x = 0.07 * Math.exp(-tt * 10) * Math.sin(tt * 100); if (tt > 0.7) { if (d) d.rotation.x = 0; delete rt.vib[k]; } });
    if (rt.ossos) {
      const s = rt.ext, bal = rt.estado === 'aberta' ? Math.sin(rt.t * 3.1) * 0.05 * (1 + 2 * Math.exp(-rt.t * 0.2)) : 0;
      rt.ossos.forEach((b, i) => { if (!i) return; b.position.y = rt.seg * s; b.rotation.z = bal * (i / rt.ossos.length) * (s > 0.6 ? 1 : 0); });
      if (rt.mola) rt.mola.scale.y = Math.max(0.05, s);
    }
  };

  /* ═════════════════════════════ 6. ANIMATRÔNICO ═════════════════════════════
     [327ª] pedido verbatim: "Sobre os animatrônicos, as juntas devem ser reais. Os braços não devem ficar flutuando. As formas devem ser mais
     detalhadas. Cada opção de atuador deve ser mais realista, tendo servos ligados às peças e mangueiras dos pneumáticos e hidráulicos devem
     ser flexíveis e não rígidas. Os atuadores devem ficar sempre embaixo das peles, aparecendo apenas quando o raio-x estiver habilitado."
     • Juntas de verdade: garfo (duas orelhas + pino) no cotovelo, joelho e tornozelo; rótula no quadril, ombro e pescoço; cada peça móvel gira
       em volta do próprio pino (o ponto de giro do grupo é o centro da junta).
     • Braços presos: o ombro fica dentro de uma calota da camisa/pele que sai do tronco, e o braço gira dentro dela.
     • Formas: tronco, pernas, mangas e pescoço feitos no torno (perfis de verdade), cabeça com crânio, nariz, orelhas, sobrancelhas, cabelo,
       olhos que giram; mãos com dedos. Dinossauro com corpo, pescoço e cauda em perfil, cauda em 2 segmentos, coxas, pés com garras.
     • Servo: o corpo do servo fica preso na peça de cima e o eixo (com o chifre e o suporte em U) na peça que se move — acionamento direto.
     • Pneumático/hidráulico: cilindros com garfos nas duas pontas, presos numa peça e na outra; o corpo aponta sempre para o ponto da outra
       peça e a haste entra e sai (o comprimento muda de verdade com o movimento). As mangueiras saem das duas portas de cada cilindro e vão até
       o bloco de válvulas: são curvas de Bézier refeitas a cada quadro (dobram e acompanham o movimento, com uma leve barriga pelo peso).
     • Tudo fica por dentro das peles/roupas; os cilindros e mangueiras só são desenhados com o raio-X ligado (e só então são atualizados). */
  const ANI = {
    humanoide: { rotulo: 'Animatrônico humanoide (1,85 m) — endoesqueleto, servos e pele de silicone', w: 0.62, h: 1.86, d: 0.42, pele: 0xd8a98c, roupa: 0x3f5873, calca: 0x2b2f3a, sapato: 0x2a1c14, cabelo: 0x3b2a1a, labio: 0xb06a5c, at: 'servo' },
    dinossauro: { rotulo: 'Animatrônico de dinossauro/réptil (2,2 m × 3,4 m) — pistões hidráulicos', w: 1.0, h: 2.2, d: 3.4, pele: 0x4d6b3c, ventre: 0x8a9a5b, at: 'hidraulico' },
    monstro: { rotulo: 'Animatrônico de monstro estilizado (2,1 m) — cilindros pneumáticos', w: 1.2, h: 2.1, d: 0.9, pele: 0x6b2f6b, labio: 0x3b143b, at: 'pneumatico' },
  };
  const ATS = { servo: 'Servomotores elétricos (pequenos e rápidos)', pneumatico: 'Pneumáticos (ar comprimido)', hidraulico: 'Hidráulicos (pistões pesados, criaturas imensas)' };
  /** cores das cascas (pele, roupa…) de cada forma — o raio-X deixa só essas transparentes */
  const cascasDe = (S0) => [S0.pele, S0.roupa, S0.calca, S0.sapato, S0.cabelo, S0.labio, S0.ventre].filter((x) => x != null);
  /** servo de acionamento direto: corpo preso na peça de cima (Q), eixo no 'eixo' ('x' | 'y') */
  function servoCorpo(Q, K, x, y, z, eixo, k) {
    const s = k || 1, preto = K.plastico(0x111827, 0.5), opc = eixo === 'y' ? {} : { rz: PI / 2 };
    Q.caixa(0.04 * s, 0.02 * s, 0.022 * s, x, y, z, preto, opc); Q.caixa(0.054 * s, 0.003 * s, 0.022 * s, x, y + (eixo === 'y' ? 0.006 * s : 0), z, preto, opc);
    Q.cil(0.004 * s, 0.004 * s, 0.03 * s, x, y, z, K.metal(0x9ca3af, 0.3), Object.assign({ seg: 8 }, eixo === 'y' ? {} : { rz: PI / 2 }));
    Q.tubo([[x, y - 0.008 * s, z - 0.01 * s], [x - (x < 0 ? -0.02 : 0.02) * s, y - 0.05 * s, z - 0.02 * s]], 0.0015 * s, K.plastico(0xdc2626, 0.5), { cabo: 1 });   /* fio — [329ª] sai sempre para o lado de DENTRO (no servo do cotovelo direito ele furava a manga) */
  }
  /** chifre + suporte em U do servo — vai na peça que se move (gira com ela) */
  function servoChifre(Q, K, eixo, k) {
    const s = k || 1, alu = K.metal(0xb7bec7, 0.3), opc = eixo === 'y' ? {} : { rz: PI / 2 };
    Q.cil(0.011 * s, 0.011 * s, 0.004 * s, 0, 0, 0, K.plastico(0xf1f5f9, 0.4), Object.assign({ seg: 12 }, opc));
    if (eixo === 'y') Q.caixa(0.05 * s, 0.003 * s, 0.012 * s, 0, 0.002 * s, 0, alu); else { Q.caixa(0.003 * s, 0.03 * s, 0.026 * s, -0.012 * s, -0.012 * s, 0, alu); Q.caixa(0.003 * s, 0.03 * s, 0.026 * s, 0.012 * s, -0.012 * s, 0, alu); Q.caixa(0.027 * s, 0.003 * s, 0.026 * s, 0, -0.027 * s, 0, alu); }
  }
  /** garfo de junta (duas orelhas + pino no eixo x) */
  function garfo(Q, K, x, y, z, r, k) {
    const s = k || 1, alu = K.metal(0x9aa3ad, 0.35), pino = K.metal(0xe5e7eb, 0.2);
    Q.caixa(0.006 * s, r * 2.4, r * 2, x - r * 1.1, y, z, alu); Q.caixa(0.006 * s, r * 2.4, r * 2, x + r * 1.1, y, z, alu); Q.cil(r * 0.45, r * 0.45, r * 2.6, x, y, z, pino, { rz: PI / 2, seg: 10 });
  }
  /** corpo humanoide (também o monstro, em escala); devolve nada — as partes móveis têm nome (braco, antebraco, pescoco, cabeca, mandibula, olhos) */
  function humanoide(Q, c, S0, tipo, mon) {
    const { K, T } = c, alu = K.metal(0xb7bec7, 0.3), junta = K.metal(0x6b7280, 0.35), cabo = K.metal(0x9ca3af, 0.15);
    const pele = K.plastico(S0.pele, 0.62), roupa = mon ? pele : K.plastico(S0.roupa, 0.9), calca = mon ? pele : K.plastico(S0.calca, 0.9);   /* tecido liso: a cor identifica a casca no raio-X */
    const sapato = mon ? pele : K.plastico(S0.sapato, 0.45), cabelo = mon ? null : K.plastico(S0.cabelo, 0.8), labio = K.plastico(S0.labio, 0.55), olho = K.brilho(0xf8fafc), iris = K.plastico(mon ? 0xb91c1c : 0x2f4f6f, 0.3), garra = K.plastico(0x1c1917, 0.4), dente = K.plastico(0xf5f5f4, 0.4);
    const servo = tipo === 'servo', fixo = !servo;   /* com cilindro, nas juntas ficam só o pino/garfo (o cilindro é montado no runtime) */
    Q.caixa(0.5, 0.04, 0.4, 0, 0.02, 0, K.pintado(0x374151));
    Q.cil(0.02, 0.02, 0.06, 0.1, 0.06, -0.02, alu, { seg: 8 });   /* pino de fixação do pé na base */
    /* pernas: tornozelo (garfo) → canela → joelho (garfo) → coxa → quadril (rótula); calça e sapato por fora */
    [-1, 1].forEach((sx) => {
      const x = sx * 0.1;
      if (mon) { Q.esfera(0.065, x, 0.05, 0.05, sapato, { sx: 0.95, sy: 0.55, sz: 1.9 }); for (let i = -1; i <= 1; i++) Q.add(new T.ConeGeometry(0.012, 0.05, 6), garra, x + i * 0.03, 0.03, 0.17, { rx: PI / 2 }); }
      else { Q.esfera(0.058, x, 0.045, 0.05, sapato, { sx: 0.9, sy: 0.6, sz: 2.1 }); Q.caixa(0.1, 0.012, 0.25, x, 0.008, 0.045, K.plastico(0x111111, 0.6)); }
      garfo(Q, K, x, 0.1, 0, 0.014); Q.cil(0.016, 0.016, 0.38, x, 0.3, 0, alu); garfo(Q, K, x, 0.5, 0, 0.018); Q.cil(0.02, 0.02, 0.4, x, 0.71, 0, alu); Q.esfera(0.03, x, 0.92, 0, junta);
      Q.torno([[0.052, 0.09], [0.054, 0.2], [0.06, 0.42], [0.064, 0.52], [0.074, 0.68], [0.086, 0.85], [0.09, 0.95]], x, 0, 0, calca, { seg: 20 });
    });
    /* quadril, coluna, costelas e barra dos ombros (alumínio aeronáutico); cabos de aço em capas (rosto e sobrancelhas) */
    Q.caixa(0.26, 0.05, 0.12, 0, 0.95, 0, alu, { semArred: true }); Q.cil(0.018, 0.018, 0.56, 0, 1.2, -0.04, alu);
    for (let i = 0; i < 4; i++) Q.toro(0.1 + (i === 2 ? 0.008 : 0), 0.006, 0, 1.08 + i * 0.09, -0.01, alu, { rx: PI / 2, sx: 1.2, sy: 0.62, seg: 20 });   /* costelas (achatadas: cabem na camisa) */
    Q.caixa(0.36, 0.035, 0.05, 0, 1.42, 0, alu, { semArred: true });
    for (let i = -2; i <= 2; i++) Q.tubo([[i * 0.012, 0.98, -0.07], [i * 0.012, 1.3, -0.075], [i * 0.006, 1.47, -0.03]], 0.0025, cabo, { cabo: 1, curvo: true });
    if (servo) Q.caixa(0.09, 0.06, 0.01, 0, 1.2, -0.075, K.plastico(0x166534, 0.4));   /* placa de controle dos servos */
    else { Q.caixa(0.11, 0.06, 0.045, 0, 1.18, -0.07, K.pintado(tipo === 'hidraulico' ? 0x9a3412 : 0x1d4ed8)); for (let i = 0; i < 4; i++) Q.cil(0.005, 0.005, 0.02, -0.04 + i * 0.027, 1.215, -0.07, K.metal(0xd4a84b, 0.3), { seg: 8 }); }   /* bloco de válvulas */
    Q.torno([[0.15, 0.86], [0.168, 0.92], [0.162, 1.0], [0.15, 1.1], [0.166, 1.22], [0.186, 1.33], [0.192, 1.4], [0.165, 1.46], [0.08, 1.5], [0.05, 1.51]], 0, 0, 0, roupa, { seg: 28, sz: 0.62 });
    if (!mon) Q.torno([[0.155, 0.84], [0.168, 0.9], [0.165, 0.96]], 0, 0, 0, calca, { seg: 28, sz: 0.64 });   /* cós da calça */
    /* braços: ombro (rótula dentro da calota) → braço → cotovelo (garfo) → antebraço → mão */
    [['braco', 'antebraco', -1], ['braco_e', 'antebraco_e', 1]].forEach(([kb, ka, sx]) => {
      Q.esfera(0.064, sx * 0.2, 1.405, 0, roupa, { seg: 18 });   /* calota do ombro: o braço sai de dentro dela */
      /* [328ª] "os braços não devem ficar voando, devem ficar ligados ao restante dos corpos" — o deltoide/trapézio (uma casca alongada do
         pescoço até a calota) liga o ombro ao tronco sem vão; a axila fecha com uma casca menor por baixo */
      Q.esfera(0.09, sx * 0.15, 1.395, 0, roupa, { sx: 1.3, sy: 0.72, sz: 0.88, seg: 20 });
      Q.esfera(0.06, sx * 0.165, 1.33, 0, roupa, { sx: 0.8, sy: 1.15, sz: 0.95, seg: 16 });
      Q.caixa(0.05, 0.012, 0.03, sx * 0.13, 1.41, 0, alu, { semArred: true });   /* suporte do ombro (endoesqueleto) até a rótula */
      if (servo) servoCorpo(Q, K, sx * 0.165, 1.41, 0, 'x');
      Q.sub(sx * 0.2, 1.41, 0, { parte: kb }, (S) => {
        S.esfera(0.026, 0, 0, 0, junta); if (servo) servoChifre(S, K, 'x');
        S.cil(0.014, 0.014, 0.27, 0, -0.15, 0, alu); if (fixo) { S.caixa(0.01, 0.05, 0.01, 0, 0.012, -0.026, alu); S.caixa(0.012, 0.02, 0.012, 0, -0.12, -0.022, alu); }   /* [328ª] alavanca do ombro atrás do pino + base do cilindro do cotovelo */
        S.torno([[0.046, -0.3], [0.049, -0.2], [0.055, -0.06], [0.06, 0.0], [0.04, 0.05]], 0, 0, 0, roupa, { seg: 18 });
        garfo(S, K, 0, -0.29, 0, 0.015); if (servo) servoCorpo(S, K, sx * 0.03, -0.29, 0, 'x', 0.8);
        /* [329ª] pendência da 328ª: "cotovelo 100 % por dentro da pele" — a casca do cotovelo é uma esfera centrada no PINO: gira com o antebraço
           e cobre o garfo em qualquer dobra (antes, com o braço dobrado, o garfo aparecia pela fresta entre a manga e o antebraço) */
        S.esfera(0.052, 0, -0.29, 0, mon ? pele : roupa, { sx: servo ? 1.22 : 1, seg: 16 });   /* com servo, um pouco mais larga: o corpo do servo do cotovelo fica de lado */
        S.sub(0, -0.29, 0, { parte: ka }, (A) => {
          if (servo) servoChifre(A, K, 'x', 0.8); else A.caixa(0.01, 0.045, 0.01, 0, 0.008, -0.022, alu);   /* [328ª] alavanca do cotovelo (por trás) */
          A.cil(0.012, 0.012, 0.24, 0, -0.13, 0, alu);
          A.torno([[0.034, -0.25], [0.038, -0.16], [0.045, -0.03], [0.047, 0.02], [0.03, 0.05]], 0, 0, 0, mon ? pele : roupa, { seg: 18 });
          A.esfera(0.036, 0, -0.26, 0, pele, { sx: 1.05, sy: 0.8 });   /* punho — [329ª] um pouco maior: fecha a fresta entre a manga e o punho (via-se o tubo do antebraço por ela) */
          A.caixa(0.07, 0.08, 0.026, 0, -0.31, 0.004, pele, { r: 0.01 });
          /* [328ª] "Detalhe mais os seus mecanismos. Eles devem ser funcionais." — mão de verdade: cada dedo tem 2 falanges com junta (fecha
             e abre), puxado por um CABO (tendão) que sai do banco de servos no antebraço, passa pela palma e prende na ponta do dedo
             (os cabos vivos são desenhados no raio-X e encurtam quando a mão fecha) */
          A.caixa(0.03, 0.05, 0.02, 0, -0.11, 0.0, K.plastico(0x111827, 0.5)); for (let i = 0; i < 4; i++) A.cil(0.004, 0.004, 0.024, -0.009 + i * 0.006, -0.11, 0.012, K.plastico(0xf1f5f9, 0.4), { rx: PI / 2, seg: 8 });   /* banco de 4 microservos e os carretéis */
          const lado = sx < 0 ? 'd' : 'e';
          for (let i = 0; i < 4; i++) {
            const fx = -0.026 + i * 0.0175, Lt = 0.065 - Math.abs(i - 1.5) * 0.008, L1 = Lt * 0.55, L2 = Lt * 0.45;
            A.sub(fx, -0.35, 0.004, { parte: 'dedo_' + lado + i }, (D1) => {
              D1.esfera(0.0079, 0, 0, 0, pele, { seg: 10, segV: 8 }); D1.cil(0.0076, 0.0072, L1, 0, -L1 / 2, 0, pele, { seg: 10 }); D1.cil(0.0012, 0.0012, L1, 0, -L1 / 2, -0.002, alu, { seg: 6 });
              D1.sub(0, -L1, 0, { parte: 'dedo_' + lado + i + 'b' }, (D2) => { D2.esfera(0.0073, 0, 0, 0, pele, { seg: 10, segV: 8 }); D2.cil(0.0071, 0.006, L2, 0, -L2 / 2, 0, pele, { seg: 10 }); D2.esfera(0.006, 0, -L2, 0, pele, { seg: 8, segV: 6 }); if (mon) D2.add(new T.ConeGeometry(0.006, 0.03, 6), garra, 0, -L2 - 0.012, 0, { rx: PI }); });
            });
          }
          A.cil(0.008, 0.0075, 0.05, -sx * 0.042, -0.31, 0.016, pele, { rz: sx * 0.7, seg: 8 });
        });
      });
    });
    /* pescoço (gira em y) → cabeça (inclina em x) → mandíbula (abre) e olhos (giram) */
    if (servo) servoCorpo(Q, K, 0, 1.47, 0, 'y');
    Q.sub(0, 1.49, 0, { parte: 'pescoco' }, (S) => {
      if (servo) servoChifre(S, K, 'y'); S.cil(0.015, 0.015, 0.1, 0, 0.05, 0, alu); S.cil(0.046, 0.054, 0.13, 0, 0.05, 0.004, pele, { seg: 18 });
      if (servo) servoCorpo(S, K, 0.02, 0.1, -0.01, 'x', 0.8); else S.caixa(0.012, 0.02, 0.012, 0, 0.02, -0.032, alu);
      S.esfera(0.052, 0, 0.1, 0, pele, { seg: 16 });   /* [329ª] nuca: casca de pele em volta da junta da cabeça (cobre o servo em qualquer inclinação) */
      S.sub(0, 0.1, 0, { parte: 'cabeca' }, (H) => {
        if (servo) servoChifre(H, K, 'x', 0.8);
        H.caixa(0.09, 0.1, 0.1, 0, 0.11, -0.005, alu, { semArred: true }); H.caixa(0.09, 0.008, 0.02, 0, 0.135, 0.05, alu);   /* [329ª] crânio de alumínio um pouco menor: os cantos de baixo saíam da pele na nuca com a cabeça para trás */
        H.esfera(0.1, 0, 0.125, 0, pele, { sy: 1.18, sz: 1.08, seg: 28, segV: 20 });
        if (cabelo) H.esfera(0.105, 0, 0.14, -0.012, cabelo, { sy: 1.14, sz: 1.08, thetaL: PI * 0.42, rx: -0.35, seg: 24 });
        H.esfera(0.016, 0, 0.115, 0.104, pele, { sy: 1.5, sz: 1.1 }); H.esfera(0.012, 0, 0.098, 0.11, pele, { sx: 1.5 });   /* nariz */
        [-1, 1].forEach((s) => { H.esfera(0.024, s * 0.1, 0.12, -0.005, pele, { sx: 0.4, sy: 1.3 }); H.caixa(0.036, 0.006, 0.01, s * 0.036, 0.165, 0.092, mon ? garra : cabelo, { rz: s * (mon ? 0.35 : -0.08) }); });
        if (mon) [-1, 1].forEach((s) => H.add(new T.ConeGeometry(0.026, 0.13, 10), K.plastico(0xe7e5e4, 0.5), s * 0.07, 0.25, -0.01, { rz: -s * 0.45 }));
        H.caixa(0.05, 0.008, 0.012, 0, 0.068, 0.095, labio);   /* lábio de cima */
        H.caixa(0.06, 0.018, 0.02, 0, 0.055, 0.08, K.plastico(0x2b0b0b, 0.8));   /* boca (fundo escuro) */
        H.caixa(0.004, 0.03, 0.006, 0.012, 0.12, -0.04, cabo); H.tubo([[0.012, 0.135, -0.04], [0.03, 0.16, 0.06]], 0.0018, cabo, { cabo: 1 });   /* cabo da sobrancelha */
        /* [328ª] pálpebras de verdade (piscam), com o servo e a haste de comando; servos dos olhos e da mandíbula presos no crânio */
        H.sub(0, 0.132, 0.093, { parte: 'palpebras' }, (Pp) => { [-1, 1].forEach((s) => Pp.esfera(0.0192, s * 0.035, 0, 0, pele, { thetaL: PI * 0.42, seg: 16, segV: 6, rx: -0.15 })); Pp.cil(0.0012, 0.0012, 0.072, 0, 0.0, -0.012, cabo, { rz: PI / 2, seg: 6 }); });
        servoCorpo(H, K, 0.0, 0.17, 0.03, 'x', 0.5); servoCorpo(H, K, 0.045, 0.12, 0.03, 'y', 0.5); servoCorpo(H, K, 0.0, 0.085, -0.03, 'x', 0.6);
        H.sub(0, 0.132, 0.08, { parte: 'olhos' }, (O) => { [-1, 1].forEach((s) => { O.esfera(0.017, s * 0.035, 0, 0.013, olho); O.esfera(0.0085, s * 0.035, 0, 0.0275, iris); O.esfera(0.004, s * 0.035, 0, 0.032, K.plastico(0x050505, 0.2)); H.esfera(0.02, s * 0.035, 0.148, 0.093, pele, { sy: 0.45, sz: 0.8 }); }); O.cil(0.002, 0.002, 0.07, 0, 0, 0, cabo, { rz: PI / 2, seg: 6 }); });
        H.sub(0, 0.06, 0.0, { parte: 'mandibula' }, (Mj) => {
          Mj.caixa(0.07, 0.01, 0.07, 0, -0.012, 0.03, alu); Mj.esfera(0.068, 0, -0.008, 0.034, pele, { sy: 0.62, sz: 1.08, seg: 20 }); Mj.caixa(0.048, 0.007, 0.01, 0, 0.0, 0.097, labio);
          if (mon) for (let i = 0; i < 6; i++) Mj.add(new T.ConeGeometry(0.006, 0.022, 6), dente, -0.03 + i * 0.012, 0.008, 0.09, {});
        });
        if (mon) for (let i = 0; i < 6; i++) H.add(new T.ConeGeometry(0.006, 0.022, 6), dente, -0.03 + i * 0.012, 0.062, 0.095, { rx: PI });
      });
    });
  }
  function dinossauro(Q, c, S0, tipo) {
    const { K, T } = c, alu = K.metal(0xb7bec7, 0.3), junta = K.metal(0x6b7280, 0.35), cabo = K.metal(0x9ca3af, 0.15), pele = K.plastico(S0.pele, 0.62), ventre = K.plastico(S0.ventre, 0.66);
    const olho = K.plastico(0xd9a514, 0.25), pupila = K.plastico(0x050505, 0.2), garra = K.plastico(0x1c1917, 0.4), dente = K.plastico(0xf5f5f4, 0.4), servo = tipo === 'servo', k = 2.2;
    /* base, poste de apoio (a figura grande fica presa num poste por baixo) e pernas */
    Q.caixa(0.9, 0.06, 1.3, 0, 0.03, -0.15, K.pintado(0x374151)); Q.cil(0.07, 0.09, 1.0, 0, 0.55, -0.25, K.pintado(0x4b5563)); Q.caixa(0.3, 0.05, 0.3, 0, 1.06, -0.25, alu);
    [-1, 1].forEach((s) => {
      const x = s * 0.27;
      Q.esfera(0.06, x, 1.05, -0.2, junta); Q.cil(0.04, 0.04, 0.5, x, 0.82, -0.12, alu, { rx: -0.35 }); garfo(Q, K, x, 0.58, -0.04, 0.035); Q.cil(0.035, 0.035, 0.46, x, 0.35, -0.12, alu, { rx: 0.35 }); garfo(Q, K, x, 0.12, -0.2, 0.03);
      Q.esfera(0.2, x, 0.95, -0.18, pele, { sy: 1.45, sz: 1.15 }); Q.esfera(0.097, x, 0.58, -0.07, pele, { sx: 0.95 }); Q.esfera(0.07, x, 0.13, -0.19, pele, { sy: 0.9 });   /* [329ª] joelho e tornozelo: cascas sobre os garfos (as orelhas saíam pela frente da canela) */ Q.torno([[0.07, 0.1], [0.1, 0.3], [0.13, 0.5], [0.16, 0.62], [0.17, 0.74]], x, 0, -0.16, pele, { seg: 18 });   /* [329ª] a canela sobe até dentro da coxa: fechava-se uma fresta no joelho por onde se via o garfo */
      Q.esfera(0.11, x, 0.07, -0.02, pele, { sy: 0.5, sz: 1.9 }); for (let i = -1; i <= 1; i++) Q.add(new T.ConeGeometry(0.025, 0.1, 8), garra, x + i * 0.06, 0.05, 0.2, { rx: PI / 2 });
    });
    /* tronco: viga em treliça + costelas; pele no torno (do quadril ao peito) com o ventre mais claro */
    Q.tubo([[0, 1.18, -0.85], [0, 1.26, 0], [0, 1.34, 0.5]], 0.04, alu, { curvo: true }); /* [329ª] a última costela (no peito, onde a pele afina) é menor: saía por baixo */ for (let i = 0; i < 6; i++) Q.toro(0.26 - Math.abs(i - 2.5) * 0.03 - (i === 5 ? 0.045 : 0), 0.012, 0, 1.22 + i * 0.015, -0.55 + i * 0.2, alu, { seg: 18 });
    Q.torno([[0.12, -0.82], [0.3, -0.58], [0.41, -0.25], [0.44, 0.05], [0.39, 0.35], [0.28, 0.55], [0.18, 0.64]], 0, 1.24, -0.12, pele, { rx: PI / 2, sx: 0.78, seg: 28 });
    Q.esfera(0.34, 0, 1.08, -0.05, ventre, { sx: 0.6, sy: 0.4, sz: 1.5 });
    /* cristas do dorso — [378ª] seguem o perfil do tronco (ficavam enterradas na pele: só duas apareciam) */
    const pfD = [[-0.82, 0.12], [-0.58, 0.3], [-0.25, 0.41], [0.05, 0.44], [0.35, 0.39], [0.55, 0.28], [0.64, 0.18]], rD = (v) => { let i = 1; while (i < pfD.length - 1 && pfD[i][0] < v) i++; const a = pfD[i - 1], b = pfD[i]; return a[1] + (b[1] - a[1]) * Math.max(0, Math.min(1, (v - a[0]) / (b[0] - a[0]))); };
    for (let i = 0; i < 9; i++) { const z = -0.72 + i * 0.15; Q.add(new T.ConeGeometry(0.03, 0.1, 6), pele, 0, 1.24 + rD(z + 0.12) + 0.03, z, {}); }
    if (servo) servoCorpo(Q, K, 0, 1.35, 0.45, 'x', k); else Q.caixa(0.14, 0.08, 0.1, 0, 1.16, 0.05, K.pintado(tipo === 'hidraulico' ? 0x9a3412 : 0x1d4ed8));   /* bloco de válvulas */
    /* cauda em dois segmentos (balança em y) */
    if (servo) servoCorpo(Q, K, 0, 1.22, -0.82, 'y', k);
    Q.sub(0, 1.2, -0.85, { parte: 'cauda' }, (S) => {
      S.esfera(0.05, 0, 0, 0, junta); if (servo) servoChifre(S, K, 'y', k);
      S.tubo([[0, 0, 0], [0, -0.03, -0.3], [0, -0.06, -0.55]], 0.03, alu, { curvo: true }); S.torno([[0.07, -0.6], [0.14, -0.35], [0.2, -0.05], [0.21, 0.02]], 0, 0, 0, pele, { rx: PI / 2, sx: 0.85, seg: 20 });
      S.tubo([[0.02, 0.02, 0], [0.02, -0.02, -0.5]], 0.004, cabo, { cabo: 1 });
      S.sub(0, -0.06, -0.55, { parte: 'cauda2' }, (S2) => { S2.esfera(0.035, 0, 0, 0, junta); S2.tubo([[0, 0, 0], [0, -0.01, -0.4], [0, -0.012, -0.6]], 0.018, alu, { curvo: true }); /* [329ª] a viga da ponta da cauda segue o eixo da pele (antes descia e furava a pele por baixo) */ S2.torno([[0.01, -0.72], [0.04, -0.5], [0.07, -0.2], [0.075, 0.02]], 0, 0, 0, pele, { rx: PI / 2, sx: 0.85, seg: 16 }); });
    });
    /* pescoço (sobe/desce em x) → cabeça (inclina) → mandíbula */
    if (servo) servoCorpo(Q, K, 0.05, 1.36, 0.52, 'x', k);
    Q.sub(0, 1.38, 0.5, { parte: 'pescoco' }, (S) => {
      S.esfera(0.05, 0, 0, 0, junta); if (servo) servoChifre(S, K, 'x', k);
      S.tubo([[0, 0, 0], [0, 0.18, 0.18], [0, 0.33, 0.37]], 0.035, alu, { curvo: true }); S.torno([[0.24, -0.04], [0.21, 0.15], [0.17, 0.35], [0.15, 0.52]], 0, 0, 0, pele, { rx: 0.85, sx: 0.85, seg: 20 });
      /* [329ª] pendência da 328ª: "pescoço do dinossauro 100 % por dentro da pele" — as duas pontas abertas do torno do pescoço ganham
         tampas de pele: uma na base (centrada na rótula, cobre a junção com o peito em qualquer inclinação) e uma no alto (centrada na
         junta da cabeça); antes, olhando de baixo/lado com a cabeça erguida, via-se a viga do pescoço pela fresta */
      S.esfera(0.2, 0, 0, 0, pele, { sx: 0.85, seg: 20 }); S.esfera(0.13, 0, 0.33, 0.37, pele, { sx: 0.95, seg: 18 });
      if (servo) servoCorpo(S, K, 0.05, 0.33, 0.37, 'x', k * 0.8);
      S.sub(0, 0.33, 0.37, { parte: 'cabeca' }, (H) => {
        if (servo) servoChifre(H, K, 'x', k * 0.8);
        H.caixa(0.08, 0.08, 0.45, 0, 0.02, 0.18, alu, { semArred: true });
        H.esfera(0.19, 0, 0.06, 0.2, pele, { sz: 1.75, sy: 0.72, seg: 28 }); H.esfera(0.12, 0, 0.13, 0.08, pele, { sx: 1.2, sy: 0.7 });   /* focinho e testa */
        [-1, 1].forEach((s) => { H.esfera(0.035, s * 0.13, 0.11, 0.16, olho); H.esfera(0.016, s * 0.158, 0.11, 0.17, pupila, { sz: 0.5, sy: 1.6 }); H.caixa(0.06, 0.02, 0.05, s * 0.12, 0.15, 0.17, pele, { rz: s * 0.4 }); H.esfera(0.012, s * 0.04, 0.1, 0.5, K.plastico(0x111111, 0.6)); });
        for (let i = 0; i < 8; i++) [-1, 1].forEach((s) => H.add(new T.ConeGeometry(0.012, 0.045, 6), dente, s * (0.11 - i * 0.008), -0.01, 0.12 + i * 0.045, { rx: PI }));
        H.tubo([[0, 0.05, -0.02], [0, 0.0, 0.2]], 0.004, cabo, { cabo: 1 });
        H.sub(0, -0.04, 0.06, { parte: 'mandibula' }, (Mj) => {
          Mj.caixa(0.06, 0.03, 0.4, 0, -0.01, 0.17, alu); Mj.esfera(0.16, 0, -0.035, 0.2, pele, { sz: 1.85, sy: 0.38, seg: 24 }); Mj.esfera(0.1, 0, -0.01, 0.18, K.plastico(0x9f1239, 0.6), { sz: 2.0, sy: 0.25 });   /* língua */
          for (let i = 0; i < 7; i++) [-1, 1].forEach((s) => Mj.add(new T.ConeGeometry(0.011, 0.04, 6), dente, s * (0.1 - i * 0.008), 0.02, 0.12 + i * 0.045, {}));
        });
      });
    });
    /* braços curtos (sobem/descem juntos) */
    Q.sub(0, 1.1, 0.42, { parte: 'braco' }, (S) => [-1, 1].forEach((s) => { S.esfera(0.03, s * 0.18, 0, 0, junta); S.tubo([[s * 0.18, 0, 0], [s * 0.19, -0.13, 0.09], [s * 0.19, -0.23, 0.16]], 0.02, alu);   /* [329ª] o osso do braço segue o eixo da pele (antes a ponta saía pela pele) */ S.torno([[0.012, -0.36], [0.035, -0.34], [0.05, -0.16], [0.06, 0.02]], s * 0.19, 0, 0.0, pele, { rx: -0.62, seg: 14 }); for (let i = 0; i < 2; i++) S.add(new T.ConeGeometry(0.012, 0.05, 6), garra, s * 0.19 + i * 0.02 - 0.01, -0.29, 0.215, { rx: 2.2 }); }));
  }
  function animatronico(P, c, S0) {
    const o = c.obj || {}, tipo = o.atuador326 || S0.at, forma = (c.obj && c.obj.modelo) || 'humanoide';
    CC.escalado(P, c, S0.w, S0.h, S0.d, (Q) => {
      if (forma === 'dinossauro') Q.sub(0, 0, 0, { parte: 'corpo' }, (B) => dinossauro(B, c, S0, tipo));
      else { const g = Q.sub(0, 0, 0, { parte: 'corpo' }, (B) => humanoide(B, c, S0, tipo, forma === 'monstro')); if (forma === 'monstro') g.scale.setScalar(1.12); }
    });
  }
  /* ── atuadores lineares vivos (cilindro entre duas peças) e mangueiras flexíveis ── */
  const ATU_LIN = {
    /* [328ª] "Os atuadores, hastes e pistões devem ficar por baixo da pele deles." — pontos de fixação refeitos e conferidos por medição
       (raios em 7 direções a partir de cada vértice do cilindro e da haste, nas poses extremas): o ombro empurra uma ALAVANCA atrás do
       pino (o cilindro fica dentro do peito/deltoide), o cotovelo é acionado por trás (como o tríceps), o pescoço tem o cilindro dentro do
       pescoço, e no dinossauro o do braço fica no peito e o da cauda perto do eixo */
    humano: [['corpo', [-0.06, 1.25, -0.04], 'braco', [0, 0.035, -0.03]], ['braco', [0, -0.12, -0.026], 'antebraco', [0, 0.025, -0.03]], ['corpo', [0.06, 1.25, -0.04], 'braco_e', [0, 0.035, -0.03]], ['braco_e', [0, -0.12, -0.026], 'antebraco_e', [0, 0.025, -0.03]], ['pescoco', [0, 0.03, -0.02], 'cabeca', [0, 0.05, -0.04]], ['cabeca', [0, 0.13, -0.02], 'mandibula', [0, -0.012, 0.05]]],
    dino: [['corpo', [0, 1.3, 0.2], 'pescoco', [0, 0.1, 0.08]], ['pescoco', [0, 0.2, 0.28], 'cabeca', [0, 0.08, 0.14]], ['cabeca', [0, 0.06, 0.02], 'mandibula', [0, -0.02, 0.22]], ['corpo', [0.05, 1.22, -0.5], 'cauda', [0.03, -0.02, -0.4]], ['corpo', [0, 1.16, 0.1], 'braco', [0, -0.06, -0.02]]],
  };
  /** malha de tubo cujo traçado é refeito a cada quadro (anéis perpendiculares ao traçado) */
  function tuboVivo(T, n, r, mat) {
    const s = 6, pos = new Float32Array((n + 1) * (s + 1) * 3), nor = new Float32Array(pos.length), idx = [];
    for (let i = 0; i < n; i++) for (let j = 0; j < s; j++) { const a = i * (s + 1) + j, b = a + s + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setIndex(idx);
    const m = new T.Mesh(g, mat); m.frustumCulled = false; m.userData.naoPick = true; m.userData.semColisao = true;
    const tg = new T.Vector3(), nn = new T.Vector3(), bb = new T.Vector3(), up = new T.Vector3(0, 1, 0), alt = new T.Vector3(1, 0, 0);
    m.userData.set = (pts) => {
      for (let i = 0; i <= n; i++) {
        const p = pts[i], q = pts[Math.min(n, i + 1)], pp = pts[Math.max(0, i - 1)]; tg.subVectors(q, pp).normalize();
        nn.crossVectors(tg, Math.abs(tg.y) > 0.9 ? alt : up).normalize(); bb.crossVectors(tg, nn);
        for (let j = 0; j <= s; j++) { const a = j / s * TAU, ca = Math.cos(a), sa = Math.sin(a), k = (i * (s + 1) + j) * 3; const nx = nn.x * ca + bb.x * sa, ny = nn.y * ca + bb.y * sa, nz = nn.z * ca + bb.z * sa; pos[k] = p.x + nx * r; pos[k + 1] = p.y + ny * r; pos[k + 2] = p.z + nz * r; nor[k] = nx; nor[k + 1] = ny; nor[k + 2] = nz; }
      }
      g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
    };
    return m;
  }
  function montarAtuadores(rt, S0) {
    const T = rt.T, K = rt.K, P = rt.P, corpo = P.corpo; rt.atu = []; if (!corpo || rt.tipoAt === 'servo') return;
    const hid = rt.tipoAt === 'hidraulico', dino = rt.forma === 'dinossauro', esc = dino ? 2.0 : 1;
    const r = (hid ? 0.014 : 0.009) * esc, mCorpo = hid ? K.pintado(0xd4a017) : K.metal(0xe5e7eb, 0.25), mHaste = K.cromo ? K.cromo() : K.metal(0xf8fafc, 0.08), mGarfo = K.metal(0x6b7280, 0.35);
    const mMang = hid ? K.borracha(0x111111) : K.plastico(0x2563eb, 0.5), mConex = K.metal(0xd4a84b, 0.3);
    const cil = (rr, mat) => { const g = new T.CylinderGeometry(rr, rr, 1, 12); g.translate(0, 0.5, 0); proprio(rt, g); const m = new T.Mesh(g, mat); m.userData.naoPick = true; m.userData.semColisao = true; return m; };
    const caixa = (w, h, d, mat) => { const g = proprio(rt, new T.BoxGeometry(w, h, d)); const m = new T.Mesh(g, mat); m.userData.naoPick = true; m.userData.semColisao = true; return m; };
    const val = dino ? new T.Vector3(0, 1.16, 0.05) : new T.Vector3(0, 1.2, -0.07);   /* bloco de válvulas (no corpo) */
    corpo.updateMatrixWorld(true);
    (ATU_LIN[dino ? 'dino' : 'humano'] || []).forEach(([pa, a, fi, b]) => {
      const np = pa === 'corpo' ? corpo : P[pa], nf = P[fi]; if (!np || !nf) return;
      const A = new T.Vector3(...a), B = new T.Vector3(...b), wa = corpo.worldToLocal(np.localToWorld(A.clone())), wb = corpo.worldToLocal(nf.localToWorld(B.clone())), L0 = wa.distanceTo(wb);
      const it = { np, nf, A, B, L0, lb: L0 * 0.62, lr: L0 * 0.62, corpo: cil(r, mCorpo), haste: cil(r * 0.42, mHaste), ga: caixa(r * 1.6, r * 2.4, r * 1.6, mGarfo), gb: caixa(r * 1.4, r * 2.2, r * 1.4, mGarfo), mang: [tuboVivo(T, 14, r * 0.28, mMang), tuboVivo(T, 14, r * 0.28, mMang)], cx: [cil(r * 0.45, mConex), cil(r * 0.45, mConex)] };
      [it.corpo, it.haste, it.ga, it.gb, ...it.mang, ...it.cx].forEach((m) => { corpo.add(m); m.visible = false; m.castShadow = false; });
      it.mang.forEach((m) => { rt.descartar.push(m.geometry); });
      rt.atu.push(it);
    });
    rt.val = val; rt.rMang = r;
  }
  const _v327 = {};
  function atualizarAtuadores(rt, vis) {
    if (!rt.atu || !rt.atu.length) return; const T = rt.T, corpo = rt.P.corpo;
    if (!_v327.a) { _v327.a = new T.Vector3(); _v327.b = new T.Vector3(); _v327.d = new T.Vector3(); _v327.y = new T.Vector3(0, 1, 0); _v327.n = new T.Vector3(); _v327.p = []; for (let i = 0; i <= 14; i++) _v327.p.push(new T.Vector3()); _v327.c1 = new T.Vector3(); _v327.c2 = new T.Vector3(); _v327.q = new T.Vector3(); }
    const V = _v327;
    rt.atu.forEach((it, idx) => {
      [it.corpo, it.haste, it.ga, it.gb, ...it.mang, ...it.cx].forEach((m) => { m.visible = vis; });
      if (!vis) return;
      corpo.updateMatrixWorld(true);
      V.a.copy(it.A); corpo.worldToLocal(it.np.localToWorld(V.a)); V.b.copy(it.B); corpo.worldToLocal(it.nf.localToWorld(V.b));
      V.d.subVectors(V.b, V.a); const L = Math.max(1e-4, V.d.length()); V.d.divideScalar(L);
      it.corpo.position.copy(V.a); it.corpo.quaternion.setFromUnitVectors(V.y, V.d); it.corpo.scale.set(1, it.lb, 1);
      it.haste.position.copy(V.b); it.haste.quaternion.setFromUnitVectors(V.y, V.n.copy(V.d).negate()); it.haste.scale.set(1, Math.min(it.lr, Math.max(0.01, L - 0.02 * it.L0)), 1);
      it.ga.position.copy(V.a); it.ga.quaternion.copy(it.corpo.quaternion); it.gb.position.copy(V.b); it.gb.quaternion.copy(it.corpo.quaternion);
      /* mangueiras: das portas (perto do fundo e perto da saída da haste) até o bloco de válvulas, com barriga para baixo */
      V.n.set(-V.d.z, 0, V.d.x); if (V.n.lengthSq() < 1e-6) V.n.set(1, 0, 0); V.n.normalize();
      [0.14, 0.86].forEach((f, j) => {
        const p0 = V.q.copy(V.a).addScaledVector(V.d, it.lb * f).addScaledVector(V.n, rt.rMang * 1.1);
        it.cx[j].position.copy(p0); it.cx[j].quaternion.setFromUnitVectors(V.y, V.n); it.cx[j].scale.set(1, rt.rMang * 1.6, 1);
        const alvo = rt.val, dist = p0.distanceTo(alvo), sag = Math.min(0.12, dist * 0.35) * (rt.forma === 'dinossauro' ? 1.6 : 1);
        V.c1.copy(p0).addScaledVector(V.n, dist * 0.3).add(V.y.clone().multiplyScalar(-sag * 0.5)); V.c2.copy(alvo).add({ x: (idx - 2) * 0.012 + j * 0.006, y: -sag, z: -0.02 });
        for (let i = 0; i <= 14; i++) { const t = i / 14, u = 1 - t; V.p[i].set(0, 0, 0).addScaledVector(p0, u * u * u).addScaledVector(V.c1, 3 * u * u * t).addScaledVector(V.c2, 3 * u * t * t).addScaledVector(alvo, t * t * t); V.p[i].x += (idx - 2) * 0.012 * t + j * 0.006 * t; }
        it.mang[j].userData.set(V.p);
      });
    });
  }
  /* [328ª] hastes de comando (servo → peça) e cabos dos dedos, VIVOS: os dois pontos de cada haste estão em peças diferentes e a haste é
     refeita a cada quadro (o comprimento é fixo na peça real; aqui o traçado mostra o empurra-puxa). Ficam por dentro da pele (cabeça e
     antebraço) e só são desenhados com o raio-X ligado. */
  const HASTES = [['cabeca', [0, 0.085, -0.012], 'mandibula', [0, -0.006, 0.03], 0.0022], ['cabeca', [0.045, 0.132, 0.05], 'olhos', [0.0, 0.0, -0.012], 0.0016], ['cabeca', [0.0, 0.17, 0.045], 'palpebras', [0.0, 0.0, -0.012], 0.0016]];
  function montarHastes(rt) {
    const T = rt.T, K = rt.K, P = rt.P, corpo = P.corpo; rt.hastes = []; if (!corpo || rt.forma === 'dinossauro') return;
    const mH = K.metal(0xe5e7eb, 0.2), mC = K.metal(0xfbbf24, 0.25);
    HASTES.forEach(([pa, a, pb, b, r]) => { const na = P[pa], nb = P[pb]; if (!na || !nb) return; const m = tuboVivo(T, 6, r, mH); m.visible = false; corpo.add(m); rt.descartar.push(m.geometry); rt.hastes.push({ na, nb, A: new T.Vector3(...a), B: new T.Vector3(...b), m, n: 6 }); });
    /* cabos (tendões) dos dedos: banco de servos no antebraço → palma → ponta da falange de fora */
    (rt.dedos || []).forEach((d) => { const ante = P[d.l === 'd' ? 'antebraco' : 'antebraco_e']; if (!ante) return; const fx = -0.026 + d.i * 0.0175, Lt = 0.065 - Math.abs(d.i - 1.5) * 0.008; const m = tuboVivo(T, 12, 0.0009, mC); m.visible = false; corpo.add(m); rt.descartar.push(m.geometry);
      rt.hastes.push({ cabo: true, ante, d, P0: new T.Vector3(-0.009 + d.i * 0.006, -0.11, 0.008), P1: new T.Vector3(fx, -0.33, 0.006), J1: new T.Vector3(0, 0, 0.0035), PF: new T.Vector3(0, -Lt * 0.4, 0.003), m, n: 12 }); });
  }
  const _h328 = {};
  function atualizarHastes(rt, vis) {
    if (!rt.hastes || !rt.hastes.length) return; const T = rt.T, corpo = rt.P.corpo;
    if (!_h328.p) { _h328.p = []; for (let i = 0; i <= 12; i++) _h328.p.push(new T.Vector3()); _h328.a = new T.Vector3(); _h328.b = new T.Vector3(); _h328.c = new T.Vector3(); _h328.e = new T.Vector3(); }
    const V = _h328; let atual = false;
    rt.hastes.forEach((h) => {
      h.m.visible = vis; if (!vis) return; if (!atual) { corpo.updateMatrixWorld(true); atual = true; }
      const loc = (no, v, out) => corpo.worldToLocal(no.localToWorld(out.copy(v)));
      if (!h.cabo) { loc(h.na, h.A, V.a); loc(h.nb, h.B, V.b); for (let i = 0; i <= h.n; i++) V.p[i].lerpVectors(V.a, V.b, i / h.n); }
      else {
        loc(h.ante, h.P0, V.a); loc(h.ante, h.P1, V.b); loc(h.d.a, h.J1, V.c); loc(h.d.b, h.PF, V.e);
        for (let i = 0; i <= 4; i++) V.p[i].lerpVectors(V.a, V.b, i / 4);
        for (let i = 1; i <= 4; i++) V.p[4 + i].lerpVectors(V.b, V.c, i / 4);
        for (let i = 1; i <= 4; i++) V.p[8 + i].lerpVectors(V.c, V.e, i / 4);
      }
      h.m.userData.set(V.p);
    });
  }
  function prepAnimatronico(g, c) {
    const rt = novoRT(g, c, 'animatronico'), o = c.obj || {}, S0 = ANI[o.modelo] || ANI.humanoide;
    rt.forma = o.modelo || 'humanoide'; rt.tipoAt = o.atuador326 || S0.at; rt.ligado = o.animatronicoLigado !== false; rt.j = Object.assign({ pescoco: 0, cabeca: 0, mandibula: 0, braco: 0, cauda: 0, olhos: 0 }, o.juntas326 || {}); rt.alvo = Object.assign({}, rt.j); rt.manual = false;
    /* peles e roupas: material próprio (raio-X) */
    const cores = new Set(cascasDe(S0)), pm = new Map(); rt.peles = [];
    g.traverse((x) => { if (!x.isMesh || !x.material || Array.isArray(x.material)) return; const c0 = x.material.color && x.material.color.getHex(); if (!cores.has(c0)) return; if (!pm.has(x.material)) { const m = x.material.clone(); pm.set(x.material, proprio(rt, m)); } x.material = pm.get(x.material); x.userData.casca320 = true; x.userData.pele326 = true; rt.peles.push(x); });
    rt.raioX = (on) => { pm.forEach((m) => { m.transparent = !!on; m.opacity = on ? 0.25 : 1; m.depthWrite = !on; m.needsUpdate = true; }); };
    rt.raioX(!!o.raioX326);
    rt.base = {}; ['pescoco', 'cabeca', 'mandibula', 'braco', 'antebraco', 'braco_e', 'antebraco_e', 'cauda', 'cauda2', 'olhos', 'palpebras'].forEach((k) => { if (rt.P[k]) rt.base[k] = rt.P[k].rotation.clone(); });
    /* [328ª] dedos (2 falanges) e pálpebras */
    rt.dedos = []; ['d', 'e'].forEach((l) => { for (let i = 0; i < 4; i++) { const a = rt.P['dedo_' + l + i], b = rt.P['dedo_' + l + i + 'b']; if (a && b) rt.dedos.push({ l, i, a, b, ra: a.rotation.x, rb: b.rotation.x }); } });
    rt.j.mao = rt.j.mao || 0; rt.j.mao_e = rt.j.mao_e || 0; rt.alvo.mao = rt.j.mao; rt.alvo.mao_e = rt.j.mao_e; rt.piscaT = 1.5; rt.pisca = 0;
    montarAtuadores(rt, S0);
    montarHastes(rt);
    TICK.animatronico(rt, 0);
  }
  TICK.animatronico = (rt, dt) => {
    const P = rt.P, t = rt.t, J = rt.j, A = rt.alvo;
    if (rt.ligado && !rt.manual) { A.pescoco = Math.sin(t * 0.45) * 0.7; A.cabeca = Math.sin(t * 0.8 + 1) * 0.35; A.mandibula = Math.max(0, Math.sin(t * 2.2)) * 0.8; A.braco = Math.sin(t * 0.6) * 0.6; A.cauda = Math.sin(t * 0.9) * 0.7; A.olhos = Math.sin(t * 0.37 + 2) * 0.6; }
    /* cada tipo de atuador anda numa velocidade (servo rápido e preciso, pneumático brusco, hidráulico lento e forte) */
    const v = rt.tipoAt === 'servo' ? 6 : rt.tipoAt === 'pneumatico' ? 12 : 2.2, k = 1 - Math.exp(-v * dt);
    let mov = 0; Object.keys(J).forEach((n) => { if (A[n] == null) return; const d = (A[n] - J[n]) * (rt.tipoAt === 'pneumatico' && !rt.manual ? (Math.abs(A[n] - J[n]) > 0.25 ? 1 : 0) * k : k); J[n] += d; mov += Math.abs(d); });
    if (rt.manual && mov > 0.02 && (rt._som || 0) < rt.t - 0.25) { rt._som = rt.t; somAtuador(rt.tipoAt, volDe(rt)); }
    const B = rt.base, set = (k, eixo, v0) => { const p = P[k]; if (!p || !B[k]) return; p.rotation[eixo] = B[k][eixo] + v0; }, dino = rt.forma === 'dinossauro';
    set('pescoco', dino ? 'x' : 'y', dino ? -J.cabeca * 0.25 : J.pescoco * 0.9); set('cabeca', dino ? 'y' : 'x', dino ? J.pescoco * 0.35 : -J.cabeca * 0.5); set('mandibula', 'x', J.mandibula * (dino ? 0.5 : 0.35));
    set('braco', 'x', -J.braco * (dino ? 0.5 : 1.1)); set('antebraco', 'x', -Math.max(0, J.braco) * 0.9);
    set('braco_e', 'x', J.braco * 0.35); set('antebraco_e', 'x', -Math.max(0, -J.braco) * 0.5 - 0.15);
    set('cauda', 'y', J.cauda * 0.45); set('cauda2', 'y', J.cauda * 0.35); set('olhos', 'y', (J.olhos || 0) * 0.45);
    /* [328ª] a mão fecha e abre (as duas falanges dobram para a palma, puxadas pelos cabos) e as pálpebras piscam a cada poucos segundos */
    if (rt.ligado && !rt.manual) { A.mao = Math.max(0, Math.sin(t * 0.7 + 0.5)) * 0.9; A.mao_e = Math.max(0, Math.sin(t * 0.55 + 2.2)) * 0.7; }
    (rt.dedos || []).forEach((d) => { const v = (d.l === 'd' ? J.mao : J.mao_e) || 0, f = 1 - Math.abs(d.i - 1.5) * 0.08; d.a.rotation.x = d.ra - v * 1.25 * f; d.b.rotation.x = d.rb - v * 1.35 * f; });
    if (P.palpebras && B.palpebras) {
      if (rt.ligado) { rt.piscaT -= dt; if (rt.piscaT <= 0) { rt.pisca = 0.16; rt.piscaT = 2.2 + ((rt.t * 7.13) % 1) * 3.5; } }
      if (rt.pisca > 0) rt.pisca = Math.max(0, rt.pisca - dt);
      const fech = rt.pisca > 0 ? Math.sin((1 - rt.pisca / 0.16) * PI) : 0; P.palpebras.rotation.x = B.palpebras.x + fech * 1.05 - (J.olhos ? 0 : 0);
    }
    if (P.peito) P.peito.scale.setScalar(1 + Math.sin(t * 1.6) * 0.012 * (rt.ligado ? 1 : 0));
    /* raio-X ligado (no objeto ou no estudo) → os cilindros e as mangueiras aparecem e acompanham o movimento */
    const vis = !!(rt.peles && rt.peles.some((x) => x.material && x.material.transparent && x.material.opacity < 0.9));
    atualizarAtuadores(rt, vis); atualizarHastes(rt, vis);
  };

  /* ═════════════════════════════ 7. PALHAÇO DE CIRCO ═════════════════════════════ */
  const PALH = {
    augusto: { rotulo: 'Palhaço Augusto — roupa folgada xadrez, sapatos enormes, nariz vermelho grande', w: 0.8, h: 1.82, d: 0.6 },
    branco: { rotulo: 'Palhaço Branco — maquiagem branca, cetim e chapéu pontudo', w: 0.66, h: 2.02, d: 0.44 },
  };
  function palhaco(P, c, S0) {
    const { K, T } = c, aug = (c.obj && c.obj.modelo) !== 'branco';
    /* [378ª] corpo de pele única com ossos (js/objetos/gente-378.js): faz malabarismo, reverência, ri, tropeça. O modelo de cones e cilindros fica só para o desenho em linhas */
    const G8 = window.Gente378 && Gente378.montar(P, c, aug ? 'augusto' : 'branco', c.H || S0.h); if (G8) { const o = G8.A.bn.o, pt = (n, q) => { if (q) q.userData.parte = n; }; pt('cabeca', o.cabeca); pt('braco_d', o.ombroD); pt('pupila_e', o.olhoE); pt('pupila_d', o.olhoD); const nz = new T.Object3D(); nz.position.set(0, 0.071, 0.113); nz.userData.parte = 'nariz'; o.cabeca.add(nz); c._gente378 = G8; const cores = [0xdc2626, 0xf7c81e, 0x2563eb]; G8.bolas = cores.map((q) => { const b = new T.Mesh(palhaco.gb || (palhaco.gb = new T.SphereGeometry(0.034, 12, 9)), K.plastico(q, 0.35)); b.visible = false; b.userData.semAssar = true; b.raycast = () => {}; G8.g.add(b); return b; }); return; }
    const xad = texXadrez(K, 'xadrez326', '#2563eb', '#facc15', 8), lis = texListras(K, 'listras326', ['#dc2626', '#f8fafc'], 8, false), losango = K.textura('cetim326', (g, w, h) => { g.fillStyle = '#f8fafc'; g.fillRect(0, 0, w, h); g.fillStyle = '#e2e8f0'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const x = i * w / 4 + w / 8, y = j * h / 4 + h / 8; g.beginPath(); g.moveTo(x, y - h / 8); g.lineTo(x + w / 8, y); g.lineTo(x, y + h / 8); g.lineTo(x - w / 8, y); g.fill(); } g.fillStyle = '#cbd5e1'; for (let i = 0; i < 16; i++) { g.beginPath(); g.arc((i % 4) * w / 4, Math.floor(i / 4) * h / 4, 3, 0, TAU); g.fill(); } }, 256, 256, { roughness: 0.25, metalness: 0.15 });
    const pele = K.plastico(aug ? 0xf1c27d : 0xfafafa, 0.55), branco = K.plastico(0xfafafa, 0.5), verm = K.plastico(0xc81e1e, 0.45), preto = K.plastico(0x111111, 0.4), nariz = K.brilho(0xd40f0f);
    CC.escalado(P, c, S0.w, S0.h, S0.d, (Q) => {
      /* pernas e sapatos */
      [-1, 1].forEach((s) => {
        if (aug) { Q.cil(0.11, 0.15, 0.8, s * 0.12, 0.48, 0, xad); Q.caixa(0.15, 0.1, 0.44, s * 0.13, 0.05, 0.1, K.plastico(0xb91c1c, 0.35), { r: 0.045 }); Q.esfera(0.06, s * 0.13, 0.09, 0.3, K.plastico(0xb91c1c, 0.35)); }
        else { Q.cil(0.07, 0.085, 0.86, s * 0.09, 0.5, 0, losango); Q.caixa(0.09, 0.06, 0.2, s * 0.09, 0.03, 0.03, K.plastico(0xf8fafc, 0.3), { r: 0.025 }); Q.esfera(0.025, s * 0.09, 0.07, 0.12, preto); }
      });
      /* tronco: Augusto com camisa listrada folgada e suspensórios; Branco com macacão de cetim e pompons */
      if (aug) { Q.cil(0.2, 0.24, 0.62, 0, 1.18, 0, lis); [-1, 1].forEach((s) => Q.caixa(0.035, 0.66, 0.012, s * 0.1, 1.16, 0.205, K.plastico(0x15803d, 0.5), { rx: -0.06 })); Q.add(new T.TorusGeometry(0.06, 0.03, 8, 16), K.plastico(0xa21caf, 0.5), 0, 1.46, 0.12, { rz: PI / 2, sx: 0.6 }); }
      else { Q.cil(0.16, 0.18, 0.64, 0, 1.2, 0, losango); [0, 1, 2].forEach((i) => Q.esfera(0.035, 0, 1.0 + i * 0.16, 0.17, preto)); for (let i = 0; i < 3; i++) Q.toro(0.13 - i * 0.012, 0.03, 0, 1.53 + i * 0.03, 0, branco, { rx: PI / 2, seg: 18 }); }
      Q.cil(0.05, 0.06, 0.08, 0, 1.56, 0, pele);
      /* braço esquerdo parado, braço direito no ombro (acena) */
      Q.cil(aug ? 0.07 : 0.05, aug ? 0.09 : 0.06, 0.56, 0.27, 1.2, 0, aug ? lis : losango, { rz: 0.15 }); Q.esfera(0.05, 0.31, 0.9, 0, K.plastico(0xf8fafc, 0.5));
      Q.sub(-0.24, 1.44, 0, { parte: 'braco_d' }, (S) => { S.cil(aug ? 0.07 : 0.05, aug ? 0.09 : 0.06, 0.56, 0, -0.27, 0, aug ? lis : losango); S.esfera(0.055, 0, -0.58, 0, K.plastico(0xf8fafc, 0.5)); });
      /* CABEÇA com a pintura em camadas (base → brancos → vermelho/preto) e o nariz-âncora */
      Q.sub(0, 1.6, 0, { parte: 'cabeca' }, (H) => {
        H.esfera(0.12, 0, 0.12, 0, pele, { sy: 1.1 });
        if (aug) { H.esfera(0.07, 0, 0.065, 0.075, branco, { sx: 1.25, sy: 0.75, sz: 0.6 }); [-1, 1].forEach((s) => H.esfera(0.034, s * 0.045, 0.165, 0.085, branco, { sz: 0.5 })); H.add(new T.TorusGeometry(0.04, 0.012, 8, 20, PI), verm, 0, 0.07, 0.112, { rz: PI }); }
        else { H.add(new T.TorusGeometry(0.022, 0.008, 8, 16), verm, 0, 0.075, 0.11, { sx: 1.3, sy: 0.6 }); [-1, 1].forEach((s) => { H.add(new T.TorusGeometry(0.026, 0.0035, 6, 16, PI * 0.8), preto, s * 0.045, 0.2, 0.093, { rz: PI * 0.1 }); H.caixa(0.004, 0.022, 0.004, s * 0.045, 0.14, 0.112, preto); }); }
        [-1, 1].forEach((s) => { H.esfera(0.019, s * 0.045, 0.16, 0.098, K.plastico(0xffffff, 0.3)); H.sub(s * 0.045, 0.16, 0.112, { parte: s < 0 ? 'pupila_d' : 'pupila_e' }, (Pp) => Pp.esfera(0.009, 0, 0, 0, preto)); });
        H.sub(0, 0.12, 0.12, { parte: 'nariz' }, (N) => N.esfera(aug ? 0.034 : 0.016, 0, 0, aug ? 0.012 : 0.004, nariz, { seg: 24, segV: 16 }));
        if (aug) { [-1, 1].forEach((s) => H.esfera(0.06, s * 0.11, 0.19, -0.03, K.plastico(0xf97316, 0.9))); H.cil(0.06, 0.07, 0.04, 0, 0.27, 0, preto); H.cil(0.1, 0.1, 0.008, 0, 0.25, 0, preto); }
        else { H.add(new T.ConeGeometry(0.07, 0.3, 24), K.plastico(0xf8fafc, 0.25), 0, 0.36, -0.01, { rx: -0.12 }); H.esfera(0.025, 0, 0.5, -0.03, preto); }
      });
    });
  }
  function prepPalhaco(g, c) {
    const rt = novoRT(g, c, 'palhaco'), o = c.obj || {}; rt.gente = c._gente378 || null;
    rt.aug = o.modelo !== 'branco'; rt.ligado = o.palhacoLigado !== false;
    rt.base = {}; ['cabeca', 'braco_d', 'pupila_d', 'pupila_e'].forEach((k) => { if (rt.P[k]) rt.base[k] = { p: rt.P[k].position.clone(), r: rt.P[k].rotation.clone() }; });
    rt.baseG = { r: g.rotation.clone() };
    TICK.palhaco(rt, 0);
  }
  /** [378ª] rotina do palhaço: intercala números (malabares, aceno, reverência, riso, tropeço) com pausas em que olha para quem está perto */
  const NUM = { augusto: ['acenar', 'malabares', 'rir', 'tropeco', 'cocar', 'reverencia'], branco: ['reverencia', 'malabares', 'acenar', 'alto', 'relogio'] }, DUR = { malabares: 9, acenar: 2.6, rir: 3, tropeco: 1.3, cocar: 2.6, reverencia: 3, alto: 3.2, relogio: 2.8, susto: 1.1, parado: 2.4 };
  function numero(rt, est) { rt.S378 = { est, t: 0, dur: DUR[est] || 2.5, vez: ((rt.S378 && rt.S378.vez) || 0) + (est === 'parado' ? 0 : 1) }; }
  function vidaPalhaco(rt, dt, E) {
    const { g, A, bolas } = rt.gente, T = rt.T, cam = E && (E.camera3 || E.camera), S = rt.S378 || (numero(rt, 'parado'), rt.S378), V = rt._v378 || (rt._v378 = new T.Vector3()), W = rt._w378 || (rt._w378 = new T.Vector3()); let d = 5;
    if (cam) { g.updateWorldMatrix(true, false); g.getWorldPosition(W); d = cam.getWorldPosition(V).distanceTo(W); g.worldToLocal(V); A.olhar = d < 9 ? [V.x, V.y, V.z] : null; }
    const r = Gente378.ritmo(A, d, dt); if (!r) return; S.t += r; if (!rt.ligado && !/susto/.test(S.est)) { if (S.est !== 'parado') numero(rt, 'parado'); } else if (S.t > S.dur) { const L = NUM[rt.aug ? 'augusto' : 'branco']; numero(rt, S.est !== 'parado' ? 'parado' : L[S.vez % L.length]); }
    const s = rt.S378, per = 0.95; if (s.est === 'malabares') A.olhar = null; A.quadro(r, { est: s.est, t: s.t, dur: s.dur, per, abre: rt.aug ? 0.118 : 0.09, boca: s.est === 'rir' ? 0.5 + 0.5 * Math.abs(Math.sin(s.t * 8.5)) : s.est === 'susto' ? 0.9 : 0.12 });
    /* cascata de 3 bolas: cada uma sai de uma mão, sobe em arco e cai na outra; as mãos vêm dos ossos */
    const on = s.est === 'malabares'; bolas.forEach((b, i) => { b.visible = on; if (!on) return; const ciclo = per * 1.5, voo = ciclo - per * 0.42, u = s.t / ciclo + i / 3, n = Math.floor(u), q = (u - n) * ciclo, a = (n + i) % 2 ? 'E' : 'D', z = a === 'E' ? 'D' : 'E', sa = a === 'E' ? 1 : -1, ma = A.ps.ponto('mao' + a, -sa * 0.03, -0.06, 0.035, V), mb = A.ps.ponto('mao' + z, sa * 0.03, -0.06, 0.035, W); const k = Math.max(0, (q - per * 0.42) / voo), h = 0.44 * 4 * k * (1 - k); b.position.set(ma.x + (mb.x - ma.x) * k, ma.y + (mb.y - ma.y) * k + h + 0.03, ma.z + (mb.z - ma.z) * k + 0.02); });
  }
  function buzina(o) { try { UnifiedAudioManager.tocarEm(o.id, (ctx, ds) => { [0, 0.17].forEach((t0, i) => { const t = ctx.currentTime + t0, w = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain(); w.type = 'sawtooth'; w.frequency.setValueAtTime(i ? 285 : 350, t); w.frequency.linearRampToValueAtTime(i ? 245 : 330, t + 0.14); f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 1.4; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.5, t + 0.015); g.gain.exponentialRampToValueAtTime(0.001, t + (i ? 0.3 : 0.15)); w.connect(f).connect(g).connect(ds); w.start(t); w.stop(t + 0.32); }); return 0.6; }, { cat: 'personagens', rotulo: 'buzina do nariz' }); } catch (e) { /* sem som */ } }
  TICK.palhaco = (rt, dt, E) => {
    if (rt.gente) { vidaPalhaco(rt, dt, E); return; }
    const P = rt.P, B = rt.base, t = rt.t, on = rt.ligado;
    if (P.cabeca && B.cabeca) { P.cabeca.rotation.z = B.cabeca.r.z + (on ? Math.sin(t * (rt.aug ? 2.1 : 1.2)) * (rt.aug ? 0.16 : 0.07) : 0); P.cabeca.rotation.x = B.cabeca.r.x + (on && !rt.aug ? Math.max(0, Math.sin(t * 0.5)) * 0.18 : 0); }
    if (P.braco_d && B.braco_d) P.braco_d.rotation.z = B.braco_d.r.z + (on ? -2.3 + Math.sin(t * 5) * 0.35 : 0);
    /* o olhar segue a câmera, com o nariz como âncora: direção nariz → câmera, no espaço da cabeça */
    const cam = E && E.camera3; if (cam && P.nariz && P.cabeca && rt.T) {
      const T = rt.T, n = new T.Vector3(); P.nariz.getWorldPosition(n); const d = cam.position.clone().sub(n).normalize();
      const inv = new T.Quaternion(); P.cabeca.getWorldQuaternion(inv); inv.invert(); d.applyQuaternion(inv);
      ['pupila_d', 'pupila_e'].forEach((k) => { const p = P[k], b = B[k]; if (!p || !b) return; p.position.x = b.p.x + cl(d.x, -1, 1) * 0.007; p.position.y = b.p.y + cl(d.y, -1, 1) * 0.006; });
    }
  };

  /* ═════════════════════════════ 8. REGISTRO NO CATÁLOGO ═════════════════════════════ */
  const botaoEstudo = (id, txt) => '<button type="button" class="btn secondary sm" id="' + id + '" style="margin-top:4px">🔬 ' + esc(txt) + '</button>';
  const rtDe = (obj) => { let r = null; RTS.forEach((x) => { if (!r && !x.estudo && x.obj && x.obj.id === obj.id) r = x; }); return r; };
  CC.reg('caixinha-musica', { rotulo: 'Caixinha de música com bailarina (mola, regulador, cilindro com pinos e pente de aço)', icone: '🎶', cat: 'cultura', semEmpilhar: false,
    modelos: Object.fromEntries(Object.entries(MODELOS_CX).map(([k, m]) => [k, { rotulo: m.rotulo, w: CX.W, d: CX.D, h: CX.H, build: caixinha, depois: prepCaixinha }])),   /* [327ª] + sem bailarina e de luxo */
    painelExtra: (obj) => { const S = cfgCx(obj), sel = (id, rot, tit, ops, v) => '<label class="map-panel-field" title="' + tit + '"><span>' + rot + '</span><select id="' + id + '">' + ops.map(([k, r]) => '<option value="' + k + '"' + (k === v ? ' selected' : '') + '>' + r + '</option>').join('') + '</select></label>', chk = (id, rot, tit, v) => '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="' + tit + '"><input type="checkbox" id="' + id + '" style="width:auto"' + (v ? ' checked' : '') + '><span>' + rot + '</span></label>';
      return '<div class="map-panel-section"><div class="map-panel-section-title">🎶 Caixinha de música</div>'
      + chk('cm-bail', 'Com bailarina', 'Sem a bailarina, o vidro cobre o mecanismo inteiro e sobra um compartimento forrado (porta-joias)', S.bailarina)
      + (S.bailarina ? sel('cm-met', 'Bailarina', 'Magnético: o eixo vertical gira um braço com um ímã por baixo do espelho; a boneca (com um ímã no pé) é arrastada: orbita e gira. Eixo físico: a roda de coroa do cilindro gira um pinhão vertical cujo eixo atravessa o tampo e leva a boneca.', [['magnetico', 'Método magnético (orbita e gira)'], ['eixo', 'Método de eixo físico (coroa + pinhão vertical)']], S.met) : '')
      + sel('cm-corda-pos', 'Dar corda', 'Chave embaixo: um eixo vertical com pinhão engrena numa coroa no eixo do tambor. Manivela na lateral: o eixo do tambor atravessa a parede. Nos dois, catraca e lingueta.', [['chave', 'Chave embaixo (pinhão na coroa do tambor)'], ['manivela', 'Manivela na lateral (eixo do tambor)']], S.corda)
      + sel('cm-estilo', 'Estilo', 'Luxo: madeira escura, marchetaria na tampa, cantoneiras, dobradiças e espelho de fechadura de latão, pés', [['simples', 'Simples'], ['luxo', 'Luxo (marchetaria e latão)']], S.estilo)
      + sel('cm-formato', 'Formato da tampa', '', [['retangular', 'Retangular (plana)'], ['bau', 'Baú (abaulada)'], ['chanfrada', 'Chanfrada (em pirâmide)']], S.formato)
      + chk('cm-bordas', 'Bordas curvas na madeira', 'Quinas arredondadas nas paredes, na tampa e na base', S.bordas) + chk('cm-base', 'Base saliente (moldura)', 'Uma base mais larga em degraus por baixo da caixa', S.base)
      + chk('cm-brilho', 'Acabamento alto brilho (verniz)', 'Verniz brilhante (camada de verniz por cima da madeira)', S.brilho) + chk('cm-fech', 'Fechadura de baú', 'Aldraba na tampa e espelho com o buraco da chave na frente', S.fechadura) + chk('cm-esp', 'Espelho na tampa', 'Espelho por dentro da tampa', S.espelho)
      + '<div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn secondary sm" id="cm-corda">' + (S.corda === 'manivela' ? '⟳ Girar a manivela (dar corda)' : '🔑 Dar corda (chave)') + '</button><button type="button" class="btn secondary sm" id="cm-tampa">' + (obj.tampaCaixinha === 'fechada' ? '📖 Abrir a tampa' : '📕 Fechar a tampa') + '</button></div>'
      + '<div style="font-size:11px;opacity:.75;margin:4px 0">No Ver em 3D: E na caixinha dá corda (a tampa abre e a música toca: "Für Elise"); E na tampa abre/fecha.</div>' + botaoEstudo('cm-estudo', 'Modo estudo da caixinha') + '</div>'; },
    wireExtra: (panel, obj, ctx, salvar) => { const q = (s) => panel.querySelector(s);
      /* [327ª] variações; a seção é refeita depois (campos que aparecem/somem, rótulo do botão de corda) */
      const vivo = () => (((ctx && ctx._map && ctx._map.objects) || []).find((o) => o.id === obj.id) || obj);
      const refazer = () => setTimeout(() => { try { const sec = q('#cm-bail') && q('#cm-bail').closest('.map-panel-section'), D = ObjDet.REG['caixinha-musica']; if (!sec || !D) return; const tmp = document.createElement('div'); tmp.innerHTML = D.painelExtra(vivo()); if (tmp.firstElementChild) { sec.replaceWith(tmp.firstElementChild); D.wireExtra(panel, vivo(), ctx, salvar); } } catch (e) { /* ignora */ } }, 0);
      const liga = (id, campo, ev, conv) => { const el = q('#' + id); if (el) el.addEventListener(ev || 'change', (e) => { const v = conv ? conv(e.target) : e.target.value; salvar({ [campo]: v }); refazer(); }); };
      liga('cm-met', 'bailarinaMetodo'); liga('cm-corda-pos', 'caixinhaCorda'); liga('cm-estilo', 'caixinhaEstilo'); liga('cm-formato', 'caixinhaFormato');
      [['cm-bail', 'caixinhaBailarina'], ['cm-bordas', 'caixinhaBordas'], ['cm-base', 'caixinhaBase'], ['cm-brilho', 'caixinhaBrilho'], ['cm-fech', 'caixinhaFechadura'], ['cm-esp', 'caixinhaEspelho']].forEach(([id, k]) => liga(id, k, 'change', (el) => el.checked));
      if (q('#cm-corda')) q('#cm-corda').onclick = () => { const r = rtDe(obj); if (r) darCordaCaixinha(r); else salvar({ cordaCaixinha: 1, tampaCaixinha: 'aberta' }); }; if (q('#cm-tampa')) q('#cm-tampa').onclick = () => { const r = rtDe(obj), ab = obj.tampaCaixinha === 'fechada'; if (r) abrirTampa(r, ab); salvar({ tampaCaixinha: ab ? 'aberta' : 'fechada' }); }; if (q('#cm-estudo')) q('#cm-estudo').onclick = () => estudo('caixinha', { met: obj.bailarinaMetodo, cfg: cfgCx(obj), modelo: obj.modelo }); },
  });
  CC.reg('caixa-surpresa', { rotulo: 'Caixa surpresa (jack-in-the-box) — manivela, "Pop Goes the Weasel" e o boneco de mola', icone: '🤡', cat: 'cultura',
    modelos: { classica: { rotulo: 'Caixa surpresa clássica de lata/madeira (15 cm)', w: JX.W, d: JX.D, h: JX.H, build: caixaSurpresa, depois: prepJack } },
    painelExtra: (obj) => '<div class="map-panel-section"><div class="map-panel-section-title">🤡 Caixa surpresa</div><div style="display:flex;gap:6px;flex-wrap:wrap"><button type="button" class="btn secondary sm" id="cs-girar">⟳ Girar a manivela</button><button type="button" class="btn secondary sm" id="cs-fechar">⬇ Empurrar o boneco de volta</button></div>'
      + '<div style="font-size:11px;opacity:.75;margin:4px 0">No Ver em 3D: E gira a manivela — a melodia toca e, no "pop", o ressalto do cilindro empurra a trava, a tampa abre e o boneco salta (mola + interpolação elástica). E de novo empurra o boneco para dentro. Estado atual: ' + (obj.jackEstado === 'aberta' ? 'aberta' : 'fechada') + '.</div>' + botaoEstudo('cs-estudo', 'Modo estudo da caixa surpresa') + '</div>',
    wireExtra: (panel, obj) => { const q = (s) => panel.querySelector(s); if (q('#cs-girar')) q('#cs-girar').onclick = () => girarManivela(rtDe(obj)); if (q('#cs-fechar')) q('#cs-fechar').onclick = () => empurrarJack(rtDe(obj)); if (q('#cs-estudo')) q('#cs-estudo').onclick = () => estudo('jack'); },
  });
  CC.reg('animatronico', { rotulo: 'Animatrônico de cinema (humanoide, dinossauro, monstro) — endoesqueleto, cabos e atuadores', icone: '🦖', cat: 'robotica',
    modelos: Object.fromEntries(Object.entries(ANI).map(([k, S0]) => [k, { rotulo: S0.rotulo, w: S0.w, h: S0.h, d: S0.d, build: (P, c) => animatronico(P, c, S0), depois: prepAnimatronico }])),
    painelExtra: (obj) => { const S0 = ANI[obj.modelo] || ANI.humanoide, at = obj.atuador326 || S0.at; return '<div class="map-panel-section"><div class="map-panel-section-title">🦖 Animatrônico</div>'
      + '<label class="map-panel-field"><span>Atuadores</span><select id="an-at">' + Object.entries(ATS).map(([k, t]) => '<option value="' + k + '"' + (k === at ? ' selected' : '') + '>' + esc(t) + '</option>').join('') + '</select></label>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center" title="A pele fica com opacidade 0,25 e mostra o endoesqueleto de alumínio, os cabos de aço e os atuadores"><input type="checkbox" id="an-rx" style="width:auto"' + (obj.raioX326 ? ' checked' : '') + '><span>Raio-X (pele translúcida)</span></label>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="an-on" style="width:auto"' + (obj.animatronicoLigado !== false ? ' checked' : '') + '><span>Movimento ligado (E no 3D também liga/desliga)</span></label>'
      + botaoEstudo('an-estudo', 'Modo estudo do animatrônico') + '</div>'; },
    wireExtra: (panel, obj, ctx, salvar) => { const q = (s) => panel.querySelector(s); if (q('#an-at')) q('#an-at').onchange = (e) => salvar({ atuador326: e.target.value }); if (q('#an-rx')) q('#an-rx').onchange = (e) => { const r = rtDe(obj); if (r) r.raioX(e.target.checked); salvar({ raioX326: e.target.checked }); }; if (q('#an-on')) q('#an-on').onchange = (e) => { const r = rtDe(obj); if (r) r.ligado = e.target.checked; salvar({ animatronicoLigado: e.target.checked }); }; if (q('#an-estudo')) q('#an-estudo').onclick = () => estudo('animatronico', { modelo: obj.modelo, at: obj.atuador326 }); },
  });
  CC.reg('palhaco-circo', { rotulo: 'Palhaço de circo mecânico (Augusto ou Branco) — o olhar segue a câmera', icone: '🎪', cat: 'cultura', padrao: 'augusto',
    modelos: Object.fromEntries(Object.entries(PALH).map(([k, S0]) => [k, { rotulo: S0.rotulo, w: S0.w, h: S0.h, d: S0.d, build: (P, c) => palhaco(P, c, S0), depois: prepPalhaco }])),
    painelExtra: (obj) => '<div class="map-panel-section"><div class="map-panel-section-title">🎪 Palhaço</div><div style="font-size:11px;opacity:.75;margin:2px 0 4px">Troque Augusto ↔ Branco em <b>Modelo</b>. O nariz vermelho é a âncora do olhar: as pupilas seguem a câmera.</div>'
      + '<label class="map-panel-field" style="flex-direction:row;gap:6px;align-items:center"><input type="checkbox" id="pa-on" style="width:auto"' + (obj.palhacoLigado !== false ? ' checked' : '') + '><span>Mecanismo ligado (acena e balança a cabeça; E no 3D)</span></label>' + botaoEstudo('pa-estudo', 'Modo estudo do palhaço') + '</div>',
    wireExtra: (panel, obj, ctx, salvar) => { const q = (s) => panel.querySelector(s); if (q('#pa-on')) q('#pa-on').onchange = (e) => { const r = rtDe(obj); if (r) r.ligado = e.target.checked; salvar({ palhacoLigado: e.target.checked }); }; if (q('#pa-estudo')) q('#pa-estudo').onclick = () => estudo('palhaco', { modelo: obj.modelo }); },
  });

  /* E no Ver em 3D */
  (function interacao() {
    const I = window.Interacao; if (!I || !I.registrar) { setTimeout(interacao, 600); return; } if (I._brinq326) return; I._brinq326 = true;
    const parteDe = (m) => { let n = m.malha; while (n) { const p = n.userData && n.userData.parte; if (p) return p; n = n.parent; } return null; };
    /* [378ª] interações com o palhaço, além de ligar e desligar */
    [['nariz', 26, () => 'apertar o nariz', (rt, o) => { buzina(o); numero(rt, 'susto'); }], ['malabares', 23, (rt) => (rt.S378 && rt.S378.est === 'malabares' ? null : 'pedir malabarismo'), (rt) => numero(rt, 'malabares')], ['palmas', 22, () => 'aplaudir', (rt) => numero(rt, 'reverencia')]].forEach(([id, pr, rot, fz]) => I.registrar({ id: 'palhaco378-' + id, prioridade: pr, alvo(m) { const o = m.obj; if (!o || o.tipo !== 'palhaco-circo' || m.dist > 4) return null; const rt = rtDe(o); if (!rt || !rt.gente || (!rt.ligado && id !== 'nariz')) return null; const r = rot(rt); return r ? { rotulo: r, executar: () => fz(rt, o) } : null; } }));
    I.registrar({ id: 'brinquedos326', prioridade: 20, alvo(m) {
      const o = m.obj; if (!o || m.dist > 4) return null; const rt = rtDe(o); if (!rt) return null;
      if (o.tipo === 'caixinha-musica') { const p = parteDe(m); if (p === 'tampa') return { rotulo: rt.aberta ? 'fechar a tampa' : 'abrir a tampa', executar: () => abrirTampa(rt, !rt.aberta) }; return { rotulo: 'dar corda (' + Math.round(rt.corda * 100) + '%)', executar: () => darCordaCaixinha(rt) }; }
      if (o.tipo === 'caixa-surpresa') { if (rt.estado === 'fechada') return { rotulo: 'girar a manivela', executar: () => girarManivela(rt) }; if (rt.estado === 'aberta') return { rotulo: 'empurrar o boneco de volta', executar: () => empurrarJack(rt) }; return null; }
      if (o.tipo === 'animatronico') return { rotulo: rt.ligado ? 'desligar o animatrônico' : 'ligar o animatrônico', executar: () => { rt.ligado = !rt.ligado; gravar(o, { animatronicoLigado: rt.ligado }); } };
      if (o.tipo === 'palhaco-circo') return { rotulo: rt.ligado ? 'desligar o palhaço mecânico' : 'ligar o palhaço mecânico', executar: () => { rt.ligado = !rt.ligado; gravar(o, { palhacoLigado: rt.ligado }); } };
      return null;
    } });
  })();

  /* ═════════════════════════════ 9. DOSSIÊS (páginas de livro) ═════════════════════════════ */
  const DOSSIE = {
    caixinha: '# Dossiê — a caixinha de música\nOs cilindros com pinos são mais antigos que a caixinha: no século IX, os irmãos Banū Mūsā, em Bagdá, descreveram um órgão hidráulico que tocava cilindros de pinos trocáveis. Na Europa medieval, os carrilhões das torres usavam tambores de pinos para tocar sinos; em 1598 o relojoeiro flamengo Nicholas Vallin fez um relógio de parede com um tambor de pinos e vários sinos, e em 1665 Ahasuerus Fromanteel, em Londres, fez um relógio de mesa com tambores trocáveis.\n'
      + '# Do sino ao pente de aço\nEm 1772 um relógio de bolso de Ransonet, em Nancy, já tocava lâminas de aço afinadas. Em 1796 o relojoeiro de Genebra Antoine Favre-Salomon trocou a pilha de sinos por um PENTE de lâminas de aço pré-afinadas, beliscadas pelos pinos de um cilindro horizontal — o desenho da caixinha de música. As primeiras eram caixas de rapé e selos de relógio; o ofício era dos relojoeiros suíços (Sainte-Croix, Vallée de Joux).\n'
      + '# O motor e o regulador\nA energia vem de uma MOLA espiral de aço enrolada num tambor — a mesma "força motriz" dos relógios. Para a música não acelerar com a mola cheia e arrastar no fim, um REGULADOR de palhetas (o "voador") gira muito rápido num sem-fim: a resistência do ar cresce com a velocidade e segura o conjunto quase constante. Nos relógios, quem segura o ritmo é o escape com o pêndulo ou o balanço; na caixinha basta o ar.\n'
      + '# O atrito nos mecanismos\nOs relojoeiros lutaram contra o atrito com óleos finos (primeiro animais e vegetais, depois minerais e sintéticos) e, a partir de 1704 (Nicolas Fatio de Duillier e os irmãos Debaufre), com mancais de pedras furadas — os "rubis" dos relógios. O MERCÚRIO apareceu de outro jeito: no pêndulo de mercúrio de George Graham (1721) ele compensava a dilatação com o calor, não o atrito. Flutuar peças pesadas em mercúrio para quase eliminar o atrito foi coisa dos faróis: por volta de 1890 as lentes de Fresnel passaram a girar sobre um banho de mercúrio.\n'
      + '# Os pinos e as notas\nCada dente do pente tem a sua nota: em uma lâmina presa numa ponta, a frequência cai com o quadrado do comprimento (f ∝ espessura / L²) — os graves são longos (e muitas vezes ganham chumbo por baixo), os agudos curtos. Cada nota da partitura vira um pino na posição certa: ao longo do cilindro (qual dente) e em volta dele (quando). Uma volta do cilindro é a música inteira.\n'
      + '# Discos, fonógrafo e bailarinas\nEm 1885 a Symphonion lançou as caixas de DISCO de metal (trocar a música ficou fácil); Polyphon e Regina vieram depois. O fonógrafo de Edison (1877) e o gramofone acabaram com a indústria em poucas décadas. No século XX a caixinha virou lembrança e brinquedo: a bailarina que gira sobre um espelho, levada por um ímã por baixo ou por um eixo com engrenagens cônicas.',
    jack: '# Dossiê — a caixa surpresa e o palhaço\nA caixa surpresa se chama em francês "diable en boîte" — o diabo na caixa. Uma das explicações liga o brinquedo a Sir John Schorne, reitor de North Marston (Buckinghamshire) no fim do século XIII e começo do XIV: a lenda diz que ele prendeu o diabo numa bota, e os peregrinos levavam imagens dele com o diabinho saindo da bota.\n'
      + '# A palavra e o brinquedo\n"Jacke of the boxe" aparece em 1547 (crônica dos frades franciscanos de Londres) e, em 1563, nos Atos e Monumentos de John Foxe, como apelido de trapaceiro; o nome para o boneco de mola numa caixa é registrado em 1702. Mecanismos melhores no século XVIII tiraram o brinquedo da corte e o levaram a todas as crianças. Muitas versões tocam "Pop Goes the Weasel" e abrem justamente no "pop".\n'
      + '# O circo moderno\nEm 1768, em Londres, o ex-sargento de cavalaria Philip Astley criou o picadeiro circular de números equestres — o circo moderno. Entre um número e outro, palhaços (herdeiros dos bufões, do Arlequim e do Pierrô da commedia dell\'arte) preenchiam os intervalos com quedas e paródias dos cavaleiros. Joseph Grimaldi ("Joey"), no início do século XIX, fixou o palhaço de cara branca na pantomima inglesa.\n'
      + '# O Augusto e o nariz vermelho\nA lenda conta que, por volta de 1869, em Berlim, o artista Tom Belling tropeçou no picadeiro com roupas folgadas e o público gritou "Auguste!" (bobo) — nascia o Augusto, o desajeitado que apanha do Branco elegante. O nariz vermelho é ligado ao Augusto e à caricatura do bêbado; trios como os Fratellini, no século XX, consagraram os papéis. O diretor Jacques Lecoq costuma ser citado chamando o nariz de "a menor máscara do mundo": ela muda o rosto inteiro e puxa o olhar para o centro. A explicação de que o nariz serviria para enxergar o palhaço em lonas escuras é popular, mas não aparece nas fontes históricas.\n'
      + '# A mecânica da caixa\nGirar a manivela gira uma engrenagem e um pequeno cilindro musical; um ressalto excêntrico no cilindro empurra a alavanca da trava no fim da melodia. Solta, a mola comprimida estende o boneco de uma vez: ela passa da posição de equilíbrio, volta, e o boneco balança até o atrito do pano e do ar dissiparem a energia — o rebote que a curva elástica (Elastic.Out) imita.',
    animatronico: '# Dossiê — animatrônicos\nAutômatos que imitam seres vivos existem desde a Antiguidade (Herão de Alexandria), e os relojoeiros dos séculos XVII e XVIII fizeram escritores e músicos mecânicos. O "animatrônico" moderno nasceu na Disney: as Audio-Animatronics estrearam em 1963 com os pássaros do Enchanted Tiki Room, e em 1964 o Abraham Lincoln da Feira Mundial de Nova York foi a primeira figura humana. No mesmo ano, Mary Poppins usou pássaros animatrônicos no cinema.\n'
      + '# O esqueleto e a pele\nPor dentro: um ENDOESQUELETO de alumínio ou aço, com juntas em mancais. Por fora: a pele. A espuma de látex foi usada já em O Mágico de Oz (1939); hoje a pele é moldada em SILICONE (de platina, de alta fidelidade, translúcido como a pele de verdade) a partir de esculturas em argila, com as cores pintadas em camadas e os pelos implantados fio a fio.\n'
      + '# Os atuadores\nSERVOMOTORES elétricos: pequenos, rápidos e precisos, ótimos para rosto, olhos e lábios. PNEUMÁTICOS (ar comprimido): leves e rápidos, mas de movimento mais brusco (de batente a batente) e força limitada. HIDRÁULICOS (óleo sob pressão): lentos e fortíssimos, para criaturas imensas. Em muitas figuras os músculos do rosto são puxados por CABOS de aço que correm dentro de capas, com os motores fora da cabeça (cable-driven).\n'
      + '# O tiranossauro de 1993\nPara Jurassic Park, o estúdio de Stan Winston construiu um T. rex em tamanho natural: cerca de 6 m de altura, 12 m de comprimento e até 4 toneladas, sobre uma plataforma que simulava o peso do animal. Figuras assim usam hidráulica para os movimentos grandes. Os animadores comandavam o bicho com um "waldo" — um modelo pequeno com sensores: mexer o modelinho mexia o gigante (o nome vem do conto Waldo, de Robert Heinlein, 1942). Trajes e luvas com sensores fazem o mesmo para rostos e mãos.\n'
      + '# Efeitos práticos × computação gráfica\nA computação gráfica tomou o lugar de muitos bonecos desde os anos 1990, mas os efeitos práticos continuam: o ator contracena com algo que está lá, a luz é a do set e a pele reage de verdade. Hoje é comum misturar os dois — o animatrônico na cena e o computador para completar ou apagar o que falta.',
    palhaco: null,
  };
  /* [327ª] pedido verbatim: "Pesquise sobre as peças, tamanhos, limitações e tecnologias da época. Crie um modo estudo para a caixinha de música
     com: como funciona, história, métodos de construção, limitações, tecnologia da primeira caixinha de música e das posteriores, materiais
     usados, métodos de conformação de metais da época." — fontes em assets/pesquisas/caixinha-de-musica-e-caixa-surpresa-detalhes.md */
  DOSSIE.caixinha += '\n# A primeira e as que vieram depois\nA invenção de Favre-Salomon (1796) cabia em relógios de bolso, sinetes e caixas de rapé. Os primeiros pentes eram SECCIONAIS: grupos de uma a cinco lâminas presos separadamente (fim do século XVIII e começo do XIX); depois veio o pente de uma peça só, cortado de um único bloco de aço. As caixas cresceram e foram para a sala: cilindros mais longos, mais dentes, várias músicas no mesmo cilindro — algumas tinham até 12. Nas "changeantes" o cilindro anda um pouco para o lado depois de cada volta e outra fileira de pinos passa a tocar. As antigas davam corda com uma CHAVE solta encaixada no eixo; a partir de meados do século XIX ficou comum a ALAVANCA presa na caixa, com catraca (lever-wind). Por volta de 1800, agricultores das montanhas do Jura faziam peças de relógio no inverno; em 1810 Sainte-Croix já era chamada de capital da caixinha de música (a Reuge abriu ali em 1865).';
  DOSSIE.caixinhaFab = '# Como se faz uma caixinha de música\nUm movimento tem três famílias de peças: o PENTE (as notas), o CILINDRO (a partitura) e o MOTOR (mola, trem de engrenagens e regulador), montados numa PLACA (o bedplate, de latão ou ferro fundido) que também ajuda a ressoar. A caixa de madeira funciona como caixa de ressonância.\n'
    + '# O pente\nÉ de aço. Corta-se o bloco no tamanho, abrem-se as fendas dos dentes com serras finas e dá-se a forma. O aço é aquecido até o vermelho-cereja e mergulhado em óleo (têmpera) e depois reaquecido aos poucos, acompanhando as cores do aço — prata, palha, azul — até a dureza certa (revenido). A nota sai da forma do dente: mais curto = mais agudo; mais pesado depois do ponto de flexão = mais grave. Os graves levam CHUMBO soldado por baixo (hoje, liga Zamak). Afina-se comparando com a nota certa e desbastando o dente com um rebolo. Sob os dentes graves vão amortecedores que cortam o zumbido metálico quando o pino volta a tocar a lâmina ainda vibrando.\n'
    + '# O cilindro\nUma chapa de latão vira um tubo. As posições das notas são marcadas pelo arranjo e furadas num divisor; em cada furo entra um pino de fio de aço, cortado no comprimento. Um cilindro de 72 notas pode ter mais de 1 200 pinos. Por dentro ele é cheio de uma massa de resina (o "cimento"): com ela ainda mole o cilindro gira, a massa se espalha e prende os pinos; depois todos os pinos são retificados na mesma altura.\n'
    + '# Materiais\nAço: pente, pinos, mola (fita), eixos e o sem-fim. Latão: cilindro, rodas, pontes e, em muitas caixas, a placa. Ferro fundido: placas das caixas maiores. Chumbo (ou Zamak): os pesos dos graves. Resina: o cimento do cilindro. Madeira: a caixa — nas de luxo, folhas de madeiras diferentes recortadas e encaixadas (marchetaria), verniz e ferragens de latão.\n'
    + '# Como se trabalhava o metal\nSem máquinas automáticas, o metal era: fundido (latão e ferro em moldes de areia); laminado e martelado em chapas e fitas (a fita da mola); trefilado — puxado por furos cada vez menores numa fieira — para virar fio (os pinos); torneado em tornos de relojoeiro (eixos e pivôs); recortado e limado (as rodas e as pontes); e as rodas tinham os dentes cortados em máquinas de dividir, com uma fresa que passava dente por dente. A têmpera e o revenido davam a dureza ao aço. Hoje uma caixa de luxo ainda leva 16 etapas e quase três meses.';
  DOSSIE.caixinhaLim = '# Limitações da caixinha de música\n# Música curta\nUma volta do cilindro é a música inteira: nas caixas comuns, uns 50 a 60 segundos. Para mais músicas, só deslocando o cilindro de lado (uma fileira de pinos para cada uma) ou trocando o cilindro; os discos de metal (1885) resolveram isso de outro jeito.\n'
    + '# Só as notas do pente\nCada dente é uma nota fixa: pentes de 18, 36, 72 ou 144 dentes. Uma nota que se repete rápido precisa de vários dentes iguais — o dente leva perto de um segundo para poder ser beliscado de novo sem zumbir. Não há como segurar uma nota nem mudar muito a força: o som de cada nota morre sozinho.\n'
    + '# Andamento\nA mola cheia empurra mais que a mola no fim; o regulador de palhetas segura a velocidade, mas não com a precisão do escape de um relógio. No fim da corda a música arrasta.\n'
    + '# Fragilidade\nPinos tortos ou quebrados, dentes partidos, ferrugem no aço. Se o regulador se solta, o cilindro dispara de uma vez e pode arrancar pinos e dentes. A mola de aço, muito tensionada, pode quebrar.\n'
    + '# Custo\nTudo era feito à mão por artesãos especializados — o ofício era um segredo guardado —, por isso as caixas grandes eram objetos de luxo.';
  DOSSIE.jack += '\n# Por que existia\nConta-se que o primeiro teria sido feito por um relojoeiro alemão chamado Claus no começo do século XVI, para o aniversário de cinco anos de um príncipe — a história é contada, mas não tem fonte confiável. O que se sabe é que no começo virou presente para crianças nobres e, no século XVIII, com mecanismos melhores, chegou às outras crianças. A graça é o susto: alguns modelos abrem ao acaso, no meio da música, para surpreender mais. Há séculos os cartunistas usam o boneco para zombar de políticos.\n'
    + '# Tecnologia e materiais\nAs primeiras eram de MADEIRA; depois a impressão em cartão deixou a caixa colorida e barata; por volta dos anos 1930 virou o brinquedo de corda de LATA estampada. O mecanismo é o de uma caixinha de música pequena com manivela: a manivela gira um PINHÃO que engrena numa RODA no eixo do minicilindro; os pinos do cilindro beliscam um pente de aço curto; e um ressalto (came) no mesmo cilindro empurra a trava no fim da volta.\n'
    + '# Como a música sai\nNão há mola nem regulador para a música: quem dá a força e o andamento é a mão. Girar mais depressa acelera a música (e o "pop" chega antes); parar a manivela para a música. Cada volta do cilindro é a melodia inteira e termina sempre no mesmo ponto — por isso o "pop" cai sempre na mesma nota.\n'
    + '# Limitações\nA melodia é curta e simples (poucos dentes no pente, quase sem acordes) e o andamento é irregular. A mola do boneco cansa com o tempo e o boneco sobe menos; a trava e o ressalto se desgastam e a tampa pode abrir antes da hora ou não abrir. O pano do boneco rasga dobrando milhares de vezes.';
  DOSSIE.palhaco = DOSSIE.jack;
  /** livro aberto (2 páginas) com ◀ ▶ e virada de página */
  function abaDossie(api, chave) {
    const L = window.Livro320, txt = DOSSIE[chave] || '';
    if (!L) { api.texto('<b>Dossiê</b><br>' + esc(txt).replace(/\n/g, '<br>')); return; }
    const pags = L.paginar(txt, { larg: 400, linhas: 24 }); let i = 0, vira = null;
    const st = E3().tela2D(api, (g, W, H, t, dt) => {
      g.fillStyle = '#1c1917'; g.fillRect(0, 0, W, H);
      const ph = H - 40, pw = Math.min(W / 2 - 20, ph * 0.72), x0 = W / 2 - pw, y0 = 20;
      const pagina = (k, x, dir) => { const cv = st._cv || (st._cv = document.createElement('canvas')); cv.width = 512; cv.height = Math.round(512 / 0.72); const gg = cv.getContext('2d'); if (k >= 0 && k < pags.length) L.desenharPagina(gg, cv.width, cv.height, pags[k], k + 1, { cab: chave === 'animatronico' ? 'Animatrônicos' : /^caixinha/.test(chave) ? 'Caixinha de música' : 'Caixa surpresa e palhaço', direita: dir, linhasPorPag: 24 }); else { gg.fillStyle = '#e7dcc4'; gg.fillRect(0, 0, cv.width, cv.height); } g.drawImage(cv, x, y0, pw, ph); };
      pagina(i, x0, false); pagina(i + 1, W / 2, true);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(W / 2 - 2, y0, 4, ph);
      if (vira) { vira.t += dt; const k = cl(vira.t / 0.5, 0, 1), larg = pw * Math.abs(Math.cos(k * PI)); g.fillStyle = '#efe5cf'; g.fillRect(vira.d > 0 ? W / 2 + (k < 0.5 ? 0 : -larg) : W / 2 - (k < 0.5 ? larg : 0), y0, larg, ph); if (k >= 1) vira = null; }
      g.fillStyle = '#d6d3d1'; g.font = '12px system-ui'; g.textAlign = 'center'; g.fillText('páginas ' + (i + 1) + '–' + Math.min(pags.length, i + 2) + ' de ' + pags.length, W / 2, H - 6);
    });
    E3().controles(api, [['botao', '◀ página', () => { if (i > 0) { i -= 2; vira = { t: 0, d: -1 }; } }], ['botao', 'página ▶', () => { if (i + 2 < pags.length) { i += 2; vira = { t: 0, d: 1 }; } }], ['botao', '🔊 ler em voz alta', () => { const tx = pags.slice(i, i + 2).flat().map((l) => l.t).join(' '); E3().falar(tx); }]]);
    api.texto('O dossiê em páginas de livro (o mesmo sistema do objeto livro): ◀ ▶ viram as páginas. Fontes no fim da documentação do objeto.');
    void st;
  }

  /* ═════════════════════════════ 10. MODOS ESTUDO ═════════════════════════════ */
  const NOMES_CX = { parada: 'alavanca de parada (freio do regulador)', tampa: 'tampa (espelho opcional)', mola: 'tambor da mola + roda de 60', catraca: 'catraca e lingueta', chave: 'chave/manivela de corda', coroa_chave: 'coroa de 16 (corda pela chave)', cilindro: 'cilindro de latão com pinos (pinhão 10, roda 40)', intermediaria: 'pinhão 8 + roda 30', governador: 'sem-fim e palhetas do regulador', bailarina: 'bailarina', pinhao_v: 'pinhão vertical de 8 (eixo da bailarina)', dente0: 'pente de aço (dente grave, com chumbo)', espelho: 'espelho do palco', movimento: 'placa (bedplate)' };   /* [327ª] */
  const TXT_CX = { parada: 'Arame de aço num pino da placa: com a tampa fechada, a vareta empurra a alavanca e a ponta entra no giro das palhetas do regulador — a música para; abrindo a tampa, a mola a afasta e tudo volta a girar.', mola: 'Fita de aço enrolada no tambor: dar corda aperta a espiral; ela desenrola devagar e gira o tambor.', governador: 'As palhetas giram rápido num sem-fim; o ar as freia (a força cresce com a velocidade) e a música fica com andamento quase constante.', cilindro: 'Cada pino está na posição de uma nota: ao longo do cilindro escolhe o dente, em volta escolhe o momento.', dente0: 'Lâmina de aço presa numa ponta: quanto mais longa, mais grave (f ∝ 1/L²).', bailarina: 'Gira no próprio eixo; no método magnético também orbita, levada pelo ímã que gira por baixo.', ima: 'Braço com um ímã por baixo do espelho; outro ímã no pé da boneca a acompanha.', conica_h: 'Duas engrenagens cônicas a 45° viram o giro de horizontal para vertical.', tampa: 'Com a tampa fechada uma trava segura o regulador e a música para; abrir solta.' };
  const NOMES_JX = { manivela: 'manivela', engrenagem: 'engrenagem', cilindro: 'minicilindro com ressalto', trava: 'trava da tampa', tampa: 'tampa', pano: 'corpo de pano (SkinnedMesh)', mola: 'mola helicoidal', cabeca: 'cabeça do boneco', dente0: 'pente' };
  const TXT_JX = { trava: 'Alavanca de metal que segura a tampa pela frente; o ressalto do cilindro a empurra na última nota.', cilindro: 'Toca "Pop Goes the Weasel" e, na nota do "pop", o ressalto excêntrico chega na trava.', mola: 'Comprimida pela tampa; solta, estica o boneco de uma vez e o faz balançar.', pano: 'Cilindro de pano com 7 ossos: cada osso sobe junto com a mola.' };
  const NOMES_AN = { pescoco: 'pescoço (giro)', cabeca: 'cabeça (inclinação)', mandibula: 'mandíbula', braco: 'braço / ombro', antebraco: 'antebraço', cauda: 'cauda', olhos: 'olhos (giram)', braco_e: 'braço esquerdo', cauda2: 'ponta da cauda', palpebras: 'pálpebras (piscam)', dedo_d1: 'dedos (2 falanges, puxados por cabos)' };   /* [328ª] */
  const NOMES_PA = { cabeca: 'cabeça', nariz: 'nariz vermelho (âncora do olhar)', braco_d: 'braço que acena', pupila_d: 'pupila' };
  const rtDaRaiz = (raiz) => { let r = null; if (raiz) raiz.traverse((x) => { if (!r && x.userData && x.userData.brinq326) r = x.userData.brinq326; }); return r; };
  function cena(api, tipo, modelo, campos, nomes, textos, aoRT) {
    let rt = null;
    return E3().cena3D(api, { tipo, modelo, campos, nomes, textos, hora: 12, afastar: tipo === 'animatronico' || tipo === 'palhaco-circo' ? 1.15 : 1.6,
      porQuadro: (dt, E, raiz) => { const r = rtDaRaiz(raiz); if (r !== rt) { rt = r; if (rt) { rt.estudo = true; rt.estudoVol = 0.5; if (aoRT) aoRT(rt); } } if (rt) tick(rt, dt, E); } }).then((st) => { api._st = st; return st; });   /* [327ª] api._st: a cena do estudo (como no farol) */
  }
  async function estudo(qual, opc) {
    const o = opc || {};
    const ABAS = {
      caixinha: [{ id: 'mec', rotulo: '⚙️ Mecanismo 3D' }, { id: 'pecas', rotulo: '🔩 Peças e encaixes (explodida)' }, { id: 'pente', rotulo: '🎼 Pinos e pente' }, { id: 'regulador', rotulo: '🌀 Regulador de palhetas' }, { id: 'historia', rotulo: '📜 História' }, { id: 'construcao', rotulo: '🏭 Construção e materiais' }, { id: 'limites', rotulo: '⚠️ Limitações' }],   /* [327ª] */
      jack: [{ id: 'mec', rotulo: '🤡 Caixa 3D' }, { id: 'musica', rotulo: '🎵 Como a música sai' }, { id: 'gatilho', rotulo: '🔒 Gatilho (ressalto e trava)' }, { id: 'mola', rotulo: '🌀 Mola e rebote elástico' }, { id: 'dossie', rotulo: '📜 História, motivos e limitações' }],   /* [327ª] */
      animatronico: [{ id: 'mec', rotulo: '🦖 Endoesqueleto 3D' }, { id: 'atuadores', rotulo: '⚙️ Servo × pneumático × hidráulico' }, { id: 'dossie', rotulo: '📜 Dossiê' }],
      palhaco: [{ id: 'mec', rotulo: '🎪 Palhaço 3D' }, { id: 'arquetipos', rotulo: '🎭 Augusto × Branco' }, { id: 'dossie', rotulo: '📜 Dossiê' }],
    };
    const titulos = { caixinha: '🎶 Caixinha de música — modo estudo', jack: '🤡 Caixa surpresa — modo estudo', animatronico: '🦖 Animatrônico — modo estudo', palhaco: '🎪 Palhaço de circo — modo estudo' };
    return E3().janela({ titulo: titulos[qual], abas: ABAS[qual], aba: o.aba, velGlobal: true, aoTrocar: async (id, api) => {
      if (id === 'dossie') return abaDossie(api, qual);
      if (qual === 'caixinha') {
        if (id === 'mec' || id === 'pecas') {
          /* [327ª] "As variações devem estar disponíveis na cena 3D" — as mesmas opções do painel do objeto; na aba "Peças e encaixes" o
             movimento aparece EXPLODIDO (cada peça afastada do seu encaixe, com o controle de quanto). */
          const C = Object.assign({ bailarinaMetodo: o.met || 'magnetico', tampaCaixinha: 'aberta', cordaCaixinha: 1 }, o.campos || {}); if (id === 'pecas') C.explodir327 = o.ex != null ? o.ex : 0.8; else delete C.explodir327;
          const S0 = o.cfg || {}; ['caixinhaBailarina', 'caixinhaCorda', 'caixinhaEstilo', 'caixinhaFormato', 'caixinhaBordas', 'caixinhaBase', 'caixinhaBrilho', 'caixinhaFechadura', 'caixinhaEspelho'].forEach((k) => { if (C[k] == null && S0[k] != null) C[k] = S0[k]; });
          if (o.cfg && C.caixinhaBailarina == null) Object.assign(C, { caixinhaBailarina: o.cfg.bailarina, caixinhaCorda: o.cfg.corda, caixinhaEstilo: o.cfg.estilo, caixinhaFormato: o.cfg.formato, caixinhaBordas: o.cfg.bordas, caixinhaBase: o.cfg.base, caixinhaBrilho: o.cfg.brilho, caixinhaFechadura: o.cfg.fechadura, caixinhaEspelho: o.cfg.espelho });
          let rtC = null; const st = await cena(api, 'caixinha-musica', o.modelo && MODELOS_CX[o.modelo] ? o.modelo : 'madeira', C, NOMES_CX, TXT_CX, (r) => { rtC = r; });
          const muda = (k, v) => { C[k] = v; o.campos = Object.assign({}, o.campos || {}, { [k]: v }); st.montar(C); };
          E3().controles3D(api, st, { raioX: true });
          const ctl = [['botao', '🔑 dar corda', () => rtC && darCordaCaixinha(rtC)], ['botao', '📖 tampa', () => rtC && abrirTampa(rtC, !rtC.aberta)],
            ['check', 'bailarina', C.caixinhaBailarina !== false, (v) => muda('caixinhaBailarina', v)],
            ['select', 'método', [['magnetico', 'Magnético (ímã sob o espelho)'], ['eixo', 'Eixo físico (coroa + pinhão)']], C.bailarinaMetodo || 'magnetico', (v) => { o.met = v; muda('bailarinaMetodo', v); }],
            ['select', 'corda', [['chave', 'Chave embaixo'], ['manivela', 'Manivela na lateral']], C.caixinhaCorda || 'chave', (v) => muda('caixinhaCorda', v)],
            ['select', 'estilo', [['simples', 'Simples'], ['luxo', 'Luxo']], C.caixinhaEstilo || 'simples', (v) => muda('caixinhaEstilo', v)],
            ['select', 'tampa', [['retangular', 'Retangular'], ['bau', 'Baú'], ['chanfrada', 'Chanfrada']], C.caixinhaFormato || 'retangular', (v) => muda('caixinhaFormato', v)],
            ['check', 'bordas curvas', !!C.caixinhaBordas, (v) => muda('caixinhaBordas', v)], ['check', 'base saliente', !!C.caixinhaBase, (v) => muda('caixinhaBase', v)], ['check', 'alto brilho', !!C.caixinhaBrilho, (v) => muda('caixinhaBrilho', v)], ['check', 'fechadura de baú', !!C.caixinhaFechadura, (v) => muda('caixinhaFechadura', v)], ['check', 'espelho na tampa', C.caixinhaEspelho !== false, (v) => muda('caixinhaEspelho', v)]];
          if (id === 'pecas') ctl.push(['range', 'explodir', 0, 1, 0.05, C.explodir327, (v) => { o.ex = v; muda('explodir327', v); }]);
          ctl.push(['botao', '🔍 pente e cilindro', () => st.focar('cilindro', 0.16)], ['botao', '🔍 tambor e catraca', () => st.focar('mola', 0.12)], ['botao', '🔍 regulador (sem-fim)', () => st.focar('governador', 0.1)], ['botao', '🔍 corda', () => st.focar('chave', 0.12)], ['botao', '🔍 bailarina', () => st.focar('pinhao_v', 0.14)]);
          E3().controles(api, ctl);
          if (id === 'mec') api.texto('<b>Como toca</b>: a mola de aço do tambor gira a <b>roda de 60</b>, que engrena no <b>pinhão de 10</b> do cilindro (6 voltas do cilindro por volta do tambor). Cada pino do cilindro belisca um dente do pente — o dente vibra e a nota soa no mesmo instante. Na outra ponta, a <b>roda de 40</b> gira o pinhão de 8 e a roda de 30, que move o <b>sem-fim</b> do regulador: as palhetas giram ~16 voltas/s e o ar as freia — o andamento fica constante. <b>Bailarina</b>: uma <b>roda de coroa</b> (dentes na face) no eixo do cilindro gira um <b>pinhão vertical</b> 3× mais rápido. No <b>eixo físico</b> esse eixo atravessa o tampo e leva a boneca; no <b>magnético</b> ele para embaixo do espelho e gira um braço com um ímã — a boneca, com outro ímã no pé, é arrastada por cima do espelho (orbita e gira). <b>Corda</b>: a <b>chave embaixo</b> gira um pinhão que engrena numa coroa no eixo do tambor; a <b>manivela</b> fica no próprio eixo, do lado de fora. A <b>catraca</b> com a lingueta deixa o eixo girar só para um lado.', 'A mola gira as engrenagens, o cilindro belisca o pente e o regulador de palhetas segura o andamento.');
          else api.texto('<b>Peças e encaixes</b> (vista explodida): a placa de ferro fundido (bedplate) recebe as <b>pontes</b> (mancais) onde giram os eixos; o <b>pente</b> é aparafusado na placa, com a ponta dos dentes rente aos pinos; o <b>cilindro</b> encaixa nas pontes pelas pontas do eixo; o <b>tambor</b> gira no seu eixo com a catraca e a lingueta ao lado; o <b>sem-fim</b> do regulador fica em pé numa ponte própria. Os dentes graves levam <b>chumbo</b> por baixo. Mexa em "explodir" para juntar as peças no lugar.');
        } else if (id === 'historia' || id === 'construcao' || id === 'limites') {
          return abaDossie(api, id === 'historia' ? 'caixinha' : id === 'construcao' ? 'caixinhaFab' : 'caixinhaLim');
        } else if (id === 'pente') {
          const s0 = { fase: 0, vib: {} }, Pt = PART_ELISE, nD = Pt.dentes.length;
          E3().tela2D(api, (g, W, H, t, dt, s) => {
            const D = E3().D, ant = s0.fase; s0.fase += dt / 9.5; const a = ant % 1, b = s0.fase % 1;
            Pt.notas.forEach((n) => { if (a <= b ? n.ini > a && n.ini <= b : n.ini > a || n.ini <= b) { s0.vib[n.dente] = 0; if (dt > 0) beliscar(n.f, 0.25); } });
            g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
            const x0 = 60, x1 = W * 0.62, y0 = 40, y1 = H - 40, lh = (y1 - y0) / nD;
            D.rot(g, 'cilindro "desenrolado" (uma volta = a música toda)', (x0 + x1) / 2, 20, { tam: 12, cor: '#e2e8f0' });
            g.fillStyle = '#7c5c1c'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
            Pt.notas.forEach((n) => { const x = x0 + ((n.ini - b + 1) % 1) * (x1 - x0), y = y1 - (n.dente + 0.5) * lh; g.fillStyle = '#e5e7eb'; g.beginPath(); g.arc(x, y, 3.5, 0, TAU); g.fill(); });
            g.strokeStyle = '#f87171'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0, y1); g.stroke(); D.rot(g, 'linha do pente', x0, y1 + 14, { tam: 11, cor: '#f87171' });
            /* o pente, ao lado */
            const xp = W * 0.7, Lmax = W * 0.26;
            Pt.dentes.forEach((d, i) => { const L = Lmax * cl(Math.sqrt(Pt.dentes[0].f / d.f), 0.35, 1), y = y1 - (i + 0.5) * lh, vt = s0.vib[i]; let off = 0; if (vt != null) { s0.vib[i] += dt; off = 7 * Math.exp(-vt * 8) * Math.sin(vt * 70); if (vt > 0.8) delete s0.vib[i]; } g.fillStyle = vt != null ? '#fde68a' : '#cbd5e1'; g.fillRect(xp, y - lh * 0.3 + off, L, lh * 0.6); D.rot(g, d.n + ' · ' + Math.round(d.f) + ' Hz', xp + L + 8, y, { tam: 11, al: 'left', cor: '#94a3b8' }); });
            D.rot(g, 'pente de aço: f ∝ 1/L² (graves longos)', xp + Lmax / 2, 20, { tam: 12, cor: '#e2e8f0' }); void s;
          });
          api.texto('<b>Pinos e pente</b>: a partitura vira pinos. A <b>altura</b> no desenho é o dente (a nota) e a <b>posição</b> em volta do cilindro é o momento. Quando o pino passa pela linha vermelha, belisca o dente: ele vibra e soa. Melodia: "Für Elise" (Beethoven, 1810 — domínio público).');
        } else if (id === 'regulador') {
          const s0 = { w: 0, mola: 1 };
          E3().controles(api, [['range', 'Palhetas (área)', 0.3, 2, 0.1, 1, (v) => { s0.area = v; }], ['botao', '🔑 dar corda', () => { s0.mola = 1; }]]);
          E3().tela2D(api, (g, W, H, t, dt) => {
            const D = E3().D, area = s0.area || 1, torque = 0.15 + 0.85 * s0.mola, k = 0.02 * area, ant = s0.w;
            s0.w += (torque - k * s0.w * s0.w) * dt * 4; s0.w = Math.max(0, s0.w); s0.mola = Math.max(0, s0.mola - dt / 40); void ant;
            g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H); const cx = W * 0.25, cy = H * 0.5, R = Math.min(W, H) * 0.22;
            g.save(); g.translate(cx, cy); g.rotate(t * s0.w * 0.5); g.fillStyle = '#d4a017'; g.fillRect(-R * area * 0.6, -6, R * area * 1.2, 12); g.restore();
            g.fillStyle = '#94a3b8'; g.beginPath(); g.arc(cx, cy, 6, 0, TAU); g.fill(); D.rot(g, 'palhetas vistas de cima', cx, cy + R + 22, { tam: 12, cor: '#e2e8f0' });
            const gx = W * 0.5, gy = H - 40, gw = W * 0.45, gh = H * 0.7; g.strokeStyle = '#475569'; g.strokeRect(gx, gy - gh, gw, gh);
            g.strokeStyle = '#38bdf8'; g.beginPath(); for (let i = 0; i <= 50; i++) { const w = i / 50 * 12, y = gy - (k * w * w) / 1.2 * gh; if (!i) g.moveTo(gx + w / 12 * gw, y); else g.lineTo(gx + w / 12 * gw, Math.max(gy - gh, y)); } g.stroke();
            g.strokeStyle = '#f97316'; g.beginPath(); g.moveTo(gx, gy - torque / 1.2 * gh); g.lineTo(gx + gw, gy - torque / 1.2 * gh); g.stroke();
            const wx = gx + Math.min(1, s0.w / 12) * gw; g.fillStyle = '#facc15'; g.beginPath(); g.arc(wx, gy - Math.min(1.2, k * s0.w * s0.w) / 1.2 * gh, 5, 0, TAU); g.fill();
            D.rot(g, 'freio do ar ∝ ω²', gx + gw - 60, gy - gh + 14, { tam: 11, cor: '#38bdf8' }); D.rot(g, 'força da mola', gx + 60, gy - torque / 1.2 * gh - 10, { tam: 11, cor: '#f97316' }); D.rot(g, 'velocidade: ' + s0.w.toFixed(1), gx + gw / 2, gy + 16, { tam: 12, cor: '#facc15' });
          });
          api.texto('<b>Regulador de palhetas</b>: o freio do ar cresce com o quadrado da velocidade. A velocidade sobe até o freio igualar a força da mola (ponto amarelo) e fica ali. Quando a mola enfraquece, o equilíbrio desce devagar — por isso o fim da música arrasta. Palhetas maiores = música mais lenta.');
        }
      } else if (qual === 'jack') {
        if (id === 'mec') {
          let rtJ = null; const st = await cena(api, 'caixa-surpresa', 'classica', { jackEstado: 'fechada' }, NOMES_JX, TXT_JX, (r) => { rtJ = r; });
          E3().controles3D(api, st, { raioX: true });
          E3().controles(api, [['botao', '⟳ girar a manivela', () => rtJ && girarManivela(rtJ)], ['botao', '⬇ empurrar de volta', () => rtJ && empurrarJack(rtJ)], ['botao', '🔍 cilindro e trava', () => st.focar('cilindro', 0.18)], ['botao', '🔍 pinhão e roda', () => st.focar('engrenagem', 0.12)], ['botao', '🔍 pente', () => st.focar('dente0', 0.1)]]);
          api.texto('<b>Música</b>: a manivela gira um <b>pinhão de 12</b> que engrena na <b>roda de 36</b> do minicilindro (3 voltas da manivela por volta); os pinos do cilindro beliscam o <b>pente</b> de aço (preso num bloco com dois parafusos). <b>Gatilho</b>: a manivela gira a engrenagem e o minicilindro; na nota do "pop" o ressalto excêntrico empurra a alavanca da trava, a tampa abre e o corpo de pano (SkinnedMesh com 7 ossos) estica com a mola numa curva elástica — passa do ponto, volta e balança.', 'A manivela gira o cilindro. No pop, o ressalto empurra a trava e o boneco salta.');
        } else if (id === 'musica') {
          /* [327ª] "detalhe mais o mecanismo de produção da música" — manivela → pinhão 12 → roda 36 → cilindro com pinos → pente; o andamento
             é o da mão (sem mola nem regulador): o controle de velocidade da manivela muda o andamento e a altura não muda */
          const s0 = { vel: 0.27, fase: 0, vib: {} }, Pt = PART_POP, nD = Pt.dentes.length;
          E3().controles(api, [['range', 'voltas da manivela por segundo', 0, 1.2, 0.01, 0.27, (v) => { s0.vel = v; }, (v) => String(v.toFixed(2)).replace('.', ',')], ['botao', '↺ do começo', () => { s0.fase = 0; }]]);
          E3().tela2D(api, (g, W, H, t, dt) => {
            const D = E3().D, ant = s0.fase; s0.fase = (s0.fase + dt * s0.vel / 3) % 1; const a = ant, b = s0.fase;
            Pt.notas.forEach((n) => { if (a <= b ? n.ini > a && n.ini <= b : n.ini > a || n.ini <= b) { s0.vib[n.dente] = 0; if (dt > 0 && s0.vel > 0.01) beliscar(n.f, 0.25, 1.0); } });
            g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
            const ang = s0.fase * TAU, cx1 = W * 0.16, cy = H * 0.45, R1 = Math.min(W, H) * 0.06, R2 = R1 * 3;
            const engr = (x, y, r, z, an, cor) => { g.save(); g.translate(x, y); g.rotate(an); g.fillStyle = cor; g.beginPath(); for (let k = 0; k < z; k++) { const a0 = k / z * TAU; g.lineTo(Math.cos(a0 - 0.3 / z * TAU) * r, Math.sin(a0 - 0.3 / z * TAU) * r); g.lineTo(Math.cos(a0 - 0.14 / z * TAU) * (r + 6), Math.sin(a0 - 0.14 / z * TAU) * (r + 6)); g.lineTo(Math.cos(a0 + 0.14 / z * TAU) * (r + 6), Math.sin(a0 + 0.14 / z * TAU) * (r + 6)); g.lineTo(Math.cos(a0 + 0.3 / z * TAU) * r, Math.sin(a0 + 0.3 / z * TAU) * r); } g.closePath(); g.fill(); g.fillStyle = '#0b1220'; g.beginPath(); g.arc(0, 0, 4, 0, TAU); g.fill(); g.restore(); };
            const x2 = cx1 + R1 + R2 + 6; engr(cx1, cy, R1, 12, ang * 3, '#94a3b8'); engr(x2, cy, R2, 36, -ang + PI / 36, '#d4a017');
            g.strokeStyle = '#ef4444'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx1, cy); g.lineTo(cx1 + Math.cos(ang * 3) * R1 * 2.4, cy + Math.sin(ang * 3) * R1 * 2.4); g.stroke(); g.fillStyle = '#ef4444'; g.beginPath(); g.arc(cx1 + Math.cos(ang * 3) * R1 * 2.4, cy + Math.sin(ang * 3) * R1 * 2.4, 6, 0, TAU); g.fill();
            D.rot(g, 'manivela + pinhão 12', cx1, cy + R1 * 2.6 + 14, { tam: 11, cor: '#e2e8f0' }); D.rot(g, 'roda 36 (no cilindro)', x2, cy + R2 + 22, { tam: 11, cor: '#fde68a' });
            /* cilindro "desenrolado" e pente */
            const x0 = W * 0.5, x1 = W * 0.8, y0 = 50, y1 = H - 50, lh = (y1 - y0) / nD;
            g.fillStyle = '#7c5c1c'; g.fillRect(x0, y0, x1 - x0, y1 - y0); D.rot(g, 'cilindro desenrolado (uma volta = a melodia)', (x0 + x1) / 2, 30, { tam: 12, cor: '#e2e8f0' });
            Pt.notas.forEach((n) => { const x = x0 + ((n.ini - b + 1) % 1) * (x1 - x0), y = y1 - (n.dente + 0.5) * lh; g.fillStyle = n.marca === 'pop' ? '#f87171' : '#e5e7eb'; g.beginPath(); g.arc(x, y, n.marca === 'pop' ? 5 : 3.5, 0, TAU); g.fill(); });
            g.strokeStyle = '#f87171'; g.lineWidth = 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0, y1); g.stroke();
            Pt.dentes.forEach((d, i) => { const L = (W - x1 - 20) * cl(Math.sqrt(Pt.dentes[0].f / d.f), 0.35, 1), y = y1 - (i + 0.5) * lh, vt = s0.vib[i]; let off = 0; if (vt != null) { s0.vib[i] += dt; off = 6 * Math.exp(-vt * 9) * Math.sin(vt * 70); if (vt > 0.7) delete s0.vib[i]; } g.fillStyle = vt != null ? '#fde68a' : '#cbd5e1'; g.fillRect(x1 + 10, y - lh * 0.3 + off, L, lh * 0.6); D.rot(g, d.n, x1 + 14 + L, y, { tam: 10, cor: '#94a3b8', al: 'left' }); });
            const bpm = Math.round(s0.vel / 3 * PART_POP.total * 60 / 3);   /* 6/8: a pulsação é a semínima pontuada (3 colcheias) */
            D.rot(g, s0.vel > 0.01 ? 'andamento: ' + bpm + ' semínimas pontuadas por minuto — é a mão que manda (sem regulador)' : 'manivela parada: a música para', W / 2, H - 14, { tam: 12.5, peso: 'bold', cor: '#fde68a' });
          });
          api.texto('<b>Como a música sai</b>: a mão gira a manivela; o <b>pinhão de 12</b> gira a <b>roda de 36</b> do minicilindro — 3 voltas da manivela para uma volta do cilindro, que é a melodia inteira. Cada pino belisca um dente do pente (graves longos, agudos curtos). Não há mola nem regulador na música: <b>girar mais depressa acelera a música</b> (a altura das notas não muda — é o tamanho do dente que decide a nota). O pino vermelho é o do "pop": o ressalto do cilindro está alinhado com ele.');
        } else if (id === 'gatilho') {
          const s0 = { fase: 0, on: false, aberta: false, t0: 0 }, Pt = PART_POP;
          E3().controles(api, [['botao', '⟳ girar', () => { if (!s0.aberta) s0.on = true; }], ['botao', '↺ recomeçar', () => { s0.fase = 0; s0.on = false; s0.aberta = false; }]]);
          E3().tela2D(api, (g, W, H, t, dt) => {
            const D = E3().D; const ant = s0.fase; if (s0.on) s0.fase = Math.min(1, s0.fase + dt / 11);
            Pt.notas.forEach((n) => { if (s0.on && n.ini > ant && n.ini <= s0.fase || (s0.on && ant === 0 && n.ini === 0)) { beliscar(n.f, 0.3, 1); if (n.marca === 'pop') { s0.on = false; s0.aberta = true; s0.t0 = t; boing(0.3); } } });
            g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H); const cx = W * 0.3, cy = H * 0.55, R = Math.min(W, H) * 0.18, ult = Pt.notas[Pt.notas.length - 1].ini;
            g.strokeStyle = '#d4a017'; g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.stroke();
            const ang = -s0.fase * TAU, came = ang + PI / 2 + ult * TAU; g.fillStyle = '#8b5e34'; g.beginPath(); g.arc(cx + Math.cos(came - PI / 2 + PI / 2) * 0, cy, R * 0.7, 0, TAU); g.fill();
            const bx = cx + Math.cos(-PI / 2 + (s0.fase - ult) * TAU) * R * 0.95, by = cy + Math.sin(-PI / 2 + (s0.fase - ult) * TAU) * R * 0.95; g.fillStyle = '#f59e0b'; g.beginPath(); g.arc(bx, by, 9, 0, TAU); g.fill(); D.rot(g, 'ressalto', bx, by - 16, { tam: 11, cor: '#f59e0b' });
            const empurra = cl((s0.fase - (ult - 0.06)) / 0.06, 0, 1) || (s0.aberta ? 1 : 0), lx = cx, ly = cy - R - 8;
            g.save(); g.translate(lx, ly); g.rotate(-empurra * 0.4); g.fillStyle = '#cbd5e1'; g.fillRect(-4, -120, 8, 120); g.fillRect(-4, -126, 34, 8); g.restore(); D.rot(g, 'trava', lx + 40, ly - 60, { tam: 11, cor: '#cbd5e1' });
            const tampaAng = s0.aberta ? Math.min(1.9, (t - s0.t0) * 9) : 0, tx = W * 0.62, ty = H * 0.3; g.save(); g.translate(tx, ty); g.rotate(-tampaAng); g.fillStyle = '#dc2626'; g.fillRect(0, -8, W * 0.25, 8); g.restore();
            g.strokeStyle = '#1e40af'; g.lineWidth = 3; g.strokeRect(tx, ty, W * 0.25, H * 0.55);
            const ext = s0.aberta ? EASE.elasticOut(cl((t - s0.t0) / 1.5, 0, 1)) : 0, hj = H * 0.35 * (0.3 + 0.7 * ext); g.strokeStyle = '#94a3b8'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 60; i++) { const y = ty + H * 0.55 - i / 60 * hj, x = tx + W * 0.125 + Math.sin(i / 60 * 12 * PI) * 12; if (!i) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke();
            g.fillStyle = '#fde68a'; g.beginPath(); g.arc(tx + W * 0.125, ty + H * 0.55 - hj - 16, 16, 0, TAU); g.fill(); g.fillStyle = '#dc2626'; g.beginPath(); g.arc(tx + W * 0.125, ty + H * 0.55 - hj - 16, 5, 0, TAU); g.fill();
            D.rot(g, 'melodia: ' + Math.round(s0.fase * 100) + '%' + (s0.aberta ? ' — POP!' : ''), cx, H - 20, { tam: 13, cor: '#e2e8f0' });
          });
          api.texto('<b>O gatilho</b>: o ressalto (laranja) gira com o cilindro e só alcança a alavanca da trava no fim da melodia, na nota do "pop" — a mesma sincronia do brinquedo: a música e o susto saem do mesmo cilindro.');
        } else {
          E3().tela2D(api, (g, W, H, t) => {
            const D = E3().D; g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H); const gx = 50, gy = H - 40, gw = W * 0.55, gh = H - 90, per = 2.4, k = (t % per) / 1.5;
            g.strokeStyle = '#475569'; g.strokeRect(gx, gy - gh, gw, gh); g.strokeStyle = '#38bdf8'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 120; i++) { const kk = i / 120, y = gy - EASE.elasticOut(kk) * gh * 0.7; if (!i) g.moveTo(gx + kk * gw, y); else g.lineTo(gx + kk * gw, y); } g.stroke();
            g.strokeStyle = '#64748b'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(gx, gy - gh * 0.7); g.lineTo(gx + gw, gy - gh * 0.7); g.stroke(); g.setLineDash([]);
            const kk = cl(k, 0, 1), px = gx + kk * gw, py = gy - EASE.elasticOut(kk) * gh * 0.7; g.fillStyle = '#facc15'; g.beginPath(); g.arc(px, py, 6, 0, TAU); g.fill();
            D.rot(g, 'Elastic.Out: 1 + 2^(−10k)·sen((k − 0,1)·5π)', gx + gw / 2, gy - gh - 10, { tam: 12, cor: '#e2e8f0' }); D.rot(g, 'tempo →', gx + gw - 30, gy + 14, { tam: 11, cor: '#94a3b8' }); D.rot(g, 'equilíbrio', gx + 40, gy - gh * 0.7 - 10, { tam: 11, cor: '#94a3b8' });
            const mx = W * 0.8, my = H - 40, ext = EASE.elasticOut(kk), h = 60 + ext * (H * 0.55); g.strokeStyle = '#cbd5e1'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i <= 80; i++) { const y = my - i / 80 * h, x = mx + Math.sin(i / 80 * 14 * PI) * 14; if (!i) g.moveTo(x, y); else g.lineTo(x, y); } g.stroke(); g.fillStyle = '#fde68a'; g.beginPath(); g.arc(mx, my - h - 14, 14, 0, TAU); g.fill();
          });
          api.texto('<b>Mola e rebote</b>: pela lei de Hooke a mola empurra com F = k·x. Solta de repente, ela passa do equilíbrio e volta várias vezes, perdendo energia a cada vez (atrito do pano e do ar). A curva Elastic.Out (a do TweenJS, escrita aqui sem biblioteca) imita esse movimento: sobe rápido, passa, volta e se acomoda.');
        }
      } else if (qual === 'animatronico') {
        if (id === 'mec') {
          let rtA = null; const forma = o.modelo || 'humanoide';
          const st = await cena(api, 'animatronico', forma, { atuador326: o.at || ANI[forma].at, raioX326: true }, NOMES_AN, null, (r) => { rtA = r; r.manual = true; r.raioX(true); });
          const junta = (k) => (v) => { if (rtA) { rtA.manual = true; rtA.alvo[k] = v; } };
          E3().controles3D(api, st, { raioX: false });
          E3().controles(api, [['select', 'formato', Object.keys(ANI).map((k) => [k, k === 'humanoide' ? 'Humanoide' : k === 'dinossauro' ? 'Dinossauro/réptil' : 'Monstro estilizado']), forma, (v) => { o.modelo = v; st.montar({ atuador326: ANI[v].at, raioX326: true }, v); }],
            ['select', 'atuadores', Object.entries(ATS).map(([k, t]) => [k, t.split(' (')[0]]), o.at || ANI[forma].at, (v) => { o.at = v; st.montar({ atuador326: v, raioX326: true }); }],
            ['check', 'raio-X', true, (v) => rtA && rtA.raioX(v)], ['check', 'animação sozinha', false, (v) => { if (rtA) { rtA.manual = !v; rtA.ligado = true; } }],
            ['range', 'pescoço', -1, 1, 0.05, 0, junta('pescoco')], ['range', 'cabeça', -1, 1, 0.05, 0, junta('cabeca')], ['range', 'mandíbula', 0, 1, 0.05, 0, junta('mandibula')], ['range', 'braço', -1, 1, 0.05, 0, junta('braco')], ['range', 'cauda', -1, 1, 0.05, 0, junta('cauda')], ['range', 'mãos (fechar)', 0, 1, 0.05, 0, (v) => { junta('mao')(v); junta('mao_e')(v); }], ['botao', '👁 piscar', () => { if (rtA) rtA.pisca = 0.16; }]]);   /* [328ª] mãos e pálpebras */
          api.texto('<b>Raio-X</b>: a pele de silicone fica com opacidade 0,25 e mostra o endoesqueleto de alumínio, os cabos de aço e os atuadores. Os <b>sliders</b> mexem as juntas; cada tipo de atuador chega lá do seu jeito: <b>servo</b> rápido e preciso, <b>pneumático</b> brusco (de batente a batente), <b>hidráulico</b> lento e forte.');
        } else {
          const s0 = { alvo: 1 };
          E3().controles(api, [['botao', '⇆ mover as três', () => { s0.alvo = s0.alvo > 0.5 ? 0 : 1; }]]);
          const pos = { servo: 0, pneumatico: 0, hidraulico: 0 };
          E3().tela2D(api, (g, W, H, t, dt) => {
            const D = E3().D; g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
            const cols = [['servo', 'Servomotor elétrico', '#38bdf8', 'precisão ●●●●● · força ●○○○○ · velocidade ●●●●○'], ['pneumatico', 'Pneumático (ar)', '#e5e7eb', 'precisão ●●○○○ · força ●●○○○ · velocidade ●●●●●'], ['hidraulico', 'Hidráulico (óleo)', '#eab308', 'precisão ●●●○○ · força ●●●●● · velocidade ●●○○○']];
            cols.forEach(([k, nome, cor, carac], i) => {
              const x = W * (i + 0.5) / 3, y = H * 0.55; if (k === 'servo') pos[k] += (s0.alvo - pos[k]) * (1 - Math.exp(-6 * dt)); else if (k === 'pneumatico') pos[k] += Math.sign(s0.alvo - pos[k]) * Math.min(Math.abs(s0.alvo - pos[k]), dt * 5); else pos[k] += (s0.alvo - pos[k]) * (1 - Math.exp(-1.6 * dt));
              const p = pos[k]; D.rot(g, nome, x, 30, { tam: 13, cor, peso: 'bold' }); D.rot(g, carac, x, H - 24, { tam: 10.5, cor: '#94a3b8' });
              if (k === 'servo') { g.fillStyle = '#111827'; g.fillRect(x - 40, y - 25, 80, 50); g.strokeStyle = cor; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(-PI / 2 + (p - 0.5) * 2.4) * 70, y + Math.sin(-PI / 2 + (p - 0.5) * 2.4) * 70); g.stroke(); }
              else { const L = 140, ext = 20 + p * 70; g.fillStyle = cor; g.fillRect(x - L / 2, y - (k === 'hidraulico' ? 20 : 10), L * 0.55, k === 'hidraulico' ? 40 : 20); g.fillStyle = '#d1d5db'; g.fillRect(x - L / 2 + L * 0.55, y - 4, ext, 8); g.fillRect(x - L / 2 + L * 0.55 + ext, y - 14, 10, 28); }
            });
          });
          api.texto('<b>Atuadores</b>: o servo segue a posição pedida com precisão (um potenciômetro ou encoder fecha o laço). O pneumático vai de um batente ao outro, rápido e com tranco (o ar comprime). O hidráulico é lento e fortíssimo (óleo quase não comprime) — por isso move dinossauros de toneladas.');
        }
      } else if (qual === 'palhaco') {
        if (id === 'mec') {
          const st = await cena(api, 'palhaco-circo', o.modelo || 'augusto', { palhacoLigado: true }, NOMES_PA, { nariz: 'Esfera vermelha de plástico brilhante: o olhar parte dela e segue a câmera.' });
          E3().controles3D(api, st, { raioX: false });
          E3().controles(api, [['select', 'arquétipo', [['augusto', 'Augusto (desajeitado)'], ['branco', 'Branco (elegante)']], o.modelo || 'augusto', (v) => { o.modelo = v; st.montar({ palhacoLigado: true }, v); }], ['botao', '🔍 rosto', () => st.focar('cabeca', 0.7)]]);
          api.texto('<b>Rastreamento do olhar</b>: a cada quadro, a direção do nariz até a câmera é levada para o espaço da cabeça e as pupilas se deslocam para esse lado — gire a câmera e veja os olhos acompanharem. Rosto em camadas: base de pele (ou branca inteira, no Branco), brancos do Augusto em volta da boca e dos olhos, e por cima o vermelho e o preto.');
        } else {
          E3().tela2D(api, (g, W, H) => {
            const D = E3().D; g.fillStyle = '#0b1220'; g.fillRect(0, 0, W, H);
            [['Augusto', W * 0.27, '#f1c27d', true], ['Branco', W * 0.73, '#fafafa', false]].forEach(([n, x, pele, aug]) => {
              const y = H * 0.42, r = H * 0.16; g.fillStyle = pele; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
              if (aug) { g.fillStyle = '#fff'; g.beginPath(); g.ellipse(x, y + r * 0.45, r * 0.55, r * 0.35, 0, 0, TAU); g.fill(); g.strokeStyle = '#c81e1e'; g.lineWidth = 6; g.beginPath(); g.arc(x, y + r * 0.3, r * 0.4, 0.2, PI - 0.2); g.stroke(); g.fillStyle = '#d40f0f'; g.beginPath(); g.arc(x, y + r * 0.1, r * 0.28, 0, TAU); g.fill(); g.fillStyle = '#f97316'; [-1, 1].forEach((s) => { g.beginPath(); g.arc(x + s * r * 1.05, y - r * 0.4, r * 0.45, 0, TAU); g.fill(); }); }
              else { g.fillStyle = '#c81e1e'; g.beginPath(); g.ellipse(x, y + r * 0.45, r * 0.18, r * 0.1, 0, 0, TAU); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 3; [-1, 1].forEach((s) => { g.beginPath(); g.arc(x + s * r * 0.38, y - r * 0.35, r * 0.25, PI * 1.1, PI * 1.9); g.stroke(); }); g.fillStyle = '#f8fafc'; g.beginPath(); g.moveTo(x - r * 0.6, y - r * 0.8); g.lineTo(x, y - r * 2.4); g.lineTo(x + r * 0.6, y - r * 0.8); g.fill(); g.fillStyle = '#d40f0f'; g.beginPath(); g.arc(x, y + r * 0.08, r * 0.1, 0, TAU); g.fill(); }
              g.fillStyle = '#111'; [-1, 1].forEach((s) => { g.beginPath(); g.arc(x + s * r * 0.38, y - r * 0.12, r * 0.08, 0, TAU); g.fill(); });
              D.rot(g, n, x, H * 0.8, { tam: 16, cor: '#e2e8f0', peso: 'bold' }); D.rot(g, aug ? 'roupa folgada, xadrez, sapatos enormes; o que tropeça e apanha' : 'cara branca, cetim e chapéu pontudo; o que manda', x, H * 0.88, { tam: 11.5, cor: '#94a3b8' });
            });
          });
          api.texto('<b>A dupla</b>: o <b>Branco</b> (herdeiro do Pierrô e de Grimaldi) é o elegante, que organiza e manda; o <b>Augusto</b> é o desajeitado, que erra, cai e faz rir. A graça está no contraste — por isso o arquétipo vem em dupla.');
        }
      }
    } });
  }

  /* ═════════════════════════════ 11. DOCUMENTAÇÃO DO OBJETO ═════════════════════════════ */
  function docs() {
    const D = window.ObjDocsDados && window.ObjDocsDados.D; if (!D) return false;
    const FONTES = ['Wikipedia — Music box: https://en.wikipedia.org/wiki/Music_box', 'Wikipedia — Jack-in-the-box: https://en.wikipedia.org/wiki/Jack-in-the-box', 'Wikipedia — John Schorne: https://en.wikipedia.org/wiki/John_Schorne', 'Wikipedia — Philip Astley: https://en.wikipedia.org/wiki/Philip_Astley', 'Mental Floss — Why do clowns wear red noses?: https://www.mentalfloss.com/article/83611/why-do-clowns-wear-red-noses', 'Wikipedia — Animatronics: https://en.wikipedia.org/wiki/Animatronics', 'Wikipedia — Audio-Animatronics: https://en.wikipedia.org/wiki/Audio-Animatronics', 'TechRadar — Jurassic Park T-Rex (40 ft, 9,000 lb): https://www.techradar.com/news/world-of-tech/cgi-pah-watch-how-engineers-built-jurassic-park-s-40-foot-9-000lbs-t-rex-1143024'];
    /* [327ª] textos e fontes atualizados (trem com razões, variações da caixa, corda por chave ou manivela, estudo ampliado) */
    const F327 = ['Reuge — Mouvements à musique mécanique (como se fazem pente e cilindro): https://reuge.com/en/factory/nos-savoirs-faire/mouvements-a-musique-mecanique', 'Reuge — História (Sainte-Croix): https://reuge.com/en/factory/histoire', 'Mechanical Music Digest — construção de caixas de cilindro: https://www.mmdigest.com/Archives/Digests/200206/2002.06.09.06.html', 'MBSI — glossário (lever-wind, sectional comb, second wheel): https://mbsi.org/glossary/?cat_id=49'];
    D['caixinha-musica'] = { r: 'Caixinha de música de madeira: motor de mola no tambor (roda de 60), pinhão de 10 no cilindro de latão com um pino por nota, pente de aço (graves com chumbo), roda de 40 → pinhão 8/roda 30 → sem-fim do regulador de palhetas. Bailarina: roda de coroa no cilindro → pinhão vertical (3×); no eixo físico a boneca fica no eixo, no magnético um braço com ímã a arrasta por cima do espelho. Versões: com bailarina, sem bailarina (mecanismo sob o vidro) e de luxo. Toca "Für Elise" (domínio público).', u: 'No Ver em 3D: E dá corda (a tampa abre e a música toca); E na tampa abre/fecha. Propriedades: bailarina (sim/não e método), dar corda pela chave embaixo ou pela manivela na lateral (o trem de corda muda junto), estilo simples ou de luxo, tampa retangular, de baú ou chanfrada, bordas curvas, base saliente, alto brilho, fechadura de baú e espelho na tampa. Modo estudo: mecanismo 3D com as mesmas opções, peças e encaixes (vista explodida), pinos e pente, regulador, história, construção e materiais e limitações.', m: '20 × 14 cm, 8,8 cm de caixa (24 cm com a tampa aberta); cilindro de 7 cm × Ø 2,2 cm; uma volta ≈ 9,5 s; corda ≈ 70 s; módulo das engrenagens 0,6 mm.', fontes: FONTES.slice(0, 1).concat(F327) };
    D['caixa-surpresa'] = D['caixa-surpresa'] || { r: 'Caixa surpresa (jack-in-the-box): manivela, engrenagem e minicilindro musical ("Pop Goes the Weasel", tradicional) com um ressalto excêntrico que, na nota do "pop", empurra a trava da tampa. O boneco — corpo de pano com 7 ossos (SkinnedMesh) em volta de uma mola helicoidal — salta com interpolação elástica.', u: 'No Ver em 3D: E gira a manivela; E de novo empurra o boneco para dentro. Modo estudo: caixa 3D com raio-X, o gatilho (ressalto e trava) e a mola com a curva elástica, e o dossiê.', m: 'Caixa de 15 cm; boneco de 20 cm de corpo esticado; melodia ≈ 11 s até o "pop".', fontes: FONTES.slice(1, 5) };
    D['caixa-surpresa'] = Object.assign({}, D['caixa-surpresa'], { u: (D['caixa-surpresa'].u || '') + ' Modo estudo ampliado: como a música sai (manivela → pinhão 12 → roda 36 → cilindro → pente, andamento pela mão), história, motivos, tecnologia e limitações.', fontes: ((D['caixa-surpresa'] && D['caixa-surpresa'].fontes) || []).concat(['How does a jack-in-the-box work? (The Kid Should See This): https://thekidshouldseethis.com/post/how-does-a-jack-in-the-box-work-maddie-moate-look-inside']) });
    D.animatronico = D.animatronico || { r: 'Animatrônico de cinema em três formatos (humanoide, dinossauro/réptil, monstro estilizado): endoesqueleto de alumínio, cabos de aço (cable-driven), juntas de pescoço, cabeça, mandíbula, braço e cauda, e atuadores trocáveis — servomotores elétricos, pneumáticos ou hidráulicos. Raio-X deixa a pele de silicone com opacidade 0,25.', u: 'No Ver em 3D: E liga/desliga o movimento. Propriedades: atuadores, raio-X, movimento. Modo estudo: sliders das juntas (cada atuador responde do seu jeito), comparação dos atuadores e o dossiê.', m: 'Humanoide 1,86 m; dinossauro 2,2 m de altura × 3,4 m; monstro 2,1 m.', fontes: FONTES.slice(5) };
    D['palhaco-circo'] = D['palhaco-circo'] || { r: 'Palhaço de circo mecânico em dois arquétipos: Augusto (roupa folgada xadrez, sapatos enormes, desajeitado, nariz vermelho grande) e Branco (maquiagem branca inteira, cetim com losangos, chapéu pontudo). Pintura do rosto em camadas; o nariz vermelho de plástico brilhante é a âncora do olhar, que segue a câmera.', u: 'No Ver em 3D: E liga/desliga o mecanismo (aceno e cabeça). Troque Augusto ↔ Branco no Modelo. Modo estudo: 3D com o rastreamento do olhar, Augusto × Branco e o dossiê.', m: 'Augusto 1,82 m; Branco 2,02 m com o chapéu.', fontes: FONTES.slice(1, 5) };
    window.ObjDocsEstudos = window.ObjDocsEstudos || {};
    window.ObjDocsEstudos['caixinha-musica'] = [{ rotulo: '⚙️ Mecanismo 3D', abrir: () => estudo('caixinha', { aba: 'mec' }) }, { rotulo: '🎼 Pinos e pente', abrir: () => estudo('caixinha', { aba: 'pente' }) }, { rotulo: '🌀 Regulador', abrir: () => estudo('caixinha', { aba: 'regulador' }) }, { rotulo: '🔩 Peças e encaixes', abrir: () => estudo('caixinha', { aba: 'pecas' }) }, { rotulo: '📜 História', abrir: () => estudo('caixinha', { aba: 'historia' }) }, { rotulo: '🏭 Construção e materiais', abrir: () => estudo('caixinha', { aba: 'construcao' }) }, { rotulo: '⚠️ Limitações', abrir: () => estudo('caixinha', { aba: 'limites' }) }];
    window.ObjDocsEstudos['caixa-surpresa'] = [{ rotulo: '🤡 Caixa 3D', abrir: () => estudo('jack', { aba: 'mec' }) }, { rotulo: '🔒 Gatilho', abrir: () => estudo('jack', { aba: 'gatilho' }) }, { rotulo: '🌀 Mola e rebote', abrir: () => estudo('jack', { aba: 'mola' }) }, { rotulo: '🎵 Como a música sai', abrir: () => estudo('jack', { aba: 'musica' }) }, { rotulo: '📜 História e limitações', abrir: () => estudo('jack', { aba: 'dossie' }) }];
    window.ObjDocsEstudos.animatronico = [{ rotulo: '🦖 Endoesqueleto 3D', abrir: () => estudo('animatronico', { aba: 'mec' }) }, { rotulo: '⚙️ Atuadores', abrir: () => estudo('animatronico', { aba: 'atuadores' }) }, { rotulo: '📜 Dossiê', abrir: () => estudo('animatronico', { aba: 'dossie' }) }];
    window.ObjDocsEstudos['palhaco-circo'] = [{ rotulo: '🎪 Palhaço 3D', abrir: () => estudo('palhaco', { aba: 'mec' }) }, { rotulo: '🎭 Augusto × Branco', abrir: () => estudo('palhaco', { aba: 'arquetipos' }) }, { rotulo: '📜 Dossiê', abrir: () => estudo('palhaco', { aba: 'dossie' }) }];
    return true;
  }
  if (!docs()) { const t = setInterval(() => { if (docs()) clearInterval(t); }, 600); setTimeout(() => clearInterval(t), 20000); }

  window.Brinquedos326 = { ATU_LIN, HASTES, RTS, EASE, PART_ELISE, PART_POP, estudo, darCordaCaixinha, abrirTampa, girarManivela, empurrarJack, tick, descartar, DOSSIE };
})();
